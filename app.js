
// MLBB Counter Build — app.js (Tanque / Soporte Roam)
(() => {
  'use strict';

  const FAV_KEY = 'mlbb-counter.favorites.v1';
  const SEL_KEY = 'mlbb-counter.selection.v1';

  const THREAT_ORDER = ['burst_phys','burst_magic','sustained_magic','phys_dps','true_damage','attack_speed','crit','heal','shield','cc','mobility','poke','phys_skill','iniciacion'];
  const THREAT_LABEL = {
    burst_phys:'Ráfaga física', burst_magic:'Ráfaga mágica', sustained_magic:'Daño mágico sostenido',
    phys_dps:'DPS físico', true_damage:'Daño verdadero', attack_speed:'Vel. ataque', crit:'Críticos',
    heal:'Curación', shield:'Escudos', cc:'Control de masas', mobility:'Movilidad', poke:'Pokeo',
    phys_skill:'Daño físico por habilidades', iniciacion:'Iniciación'
  };

  const PURE_INITIATOR_TANKS = new Set(['tigreal','atlas','khufra','akai','franco','lolita','johnson','minotaur']);
  const SUSTAIN_TANKS = new Set(['terizla','fredrinn','gloo','alice','esmeralda']);
  const SEMI_TANK_TAGS = new Set(['hybrid_tank', 'basic_weaver', 'hp_scaler', 'self_heal', 'self_shield']);

  function isSemiTankHero(hero) {
    if (!hero) return false;
    const p = hero.build_profile || {};
    const tags = p.self_tags || [];
    if (tags.includes('hybrid_tank') || tags.includes('basic_weaver') || tags.includes('hp_scaler')) return true;
    if (SUSTAIN_TANKS.has(hero.id)) return true;
    // Combat/sustain tanks (e.g. Uranus/Hilda/Gloo/Terizla) cuentan como semitanque.
    if ((tags.includes('self_heal') || tags.includes('self_shield')) && !PURE_INITIATOR_TANKS.has(hero.id)) return true;
    // Roles mixtos (Fighter/Mage/Marksman + Tank) suelen jugarse como semitanque.
    const roles = hero.roles || [];
    if (roles.includes('Tank') && roles.some(r => r === 'Fighter' || r === 'Mage' || r === 'Marksman')) return true;
    return false;
  }

  const $ = (id) => document.getElementById(id);
  const el = {
    modeTank: $('modeTank'), modeSupport: $('modeSupport'), dataLine: $('dataLine'),
    myHeroSearch: $('myHeroSearch'), mySuggestions: $('mySuggestions'), myHeroCard: $('myHeroCard'), clearMyHeroBtn: $('clearMyHeroBtn'),
    heroSearch: $('heroSearch'), suggestions: $('suggestions'), slots: $('slots'), slotCount: $('slotCount'),
    threats: $('threats'), buildSub: $('buildSub'), totalGold: $('totalGold'), hybridNote: $('hybridNote'),
    buildList: $('buildList'), altBlock: $('altBlock'), alternatives: $('alternatives'),
    saveBtn: $('saveBtn'), clearBtn: $('clearBtn'), favCount: $('favCount'), favorites: $('favorites'),
    picker: $('picker'), pickerBackdrop: $('pickerBackdrop'), pickerClose: $('pickerClose'), pickerGroups: $('pickerGroups'), pickerTitle: $('pickerTitle'),
  };

  const state = {
    mode: 'tank',
    heroes: [], items: [], heroById: {}, itemById: {},
    heroesMeta: null, itemsMeta: null,
    myHero: null,
    enemies: [null,null,null,null,null],
    starred: [false,false,false,false,false],
    rivalBuild: ['auto','auto','auto','auto','auto'], // auto|dps|crit
    blessing: 'conceal',
    overrides: {}, // slotIdx -> itemId
    favorites: [],
    lastResult: null,
    // Counter a Ítems (independiente)
    activeView: 'heroes',
    damageItems: [],
    damageItemById: {},
    selectedDamageItems: new Set(),
  };

  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function norm(s) { return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').trim(); }
  function gold(n) { return Number(n||0).toLocaleString('es-PE'); }
  function itemLabel(item) { return `${escapeHtml(item.name_es)} <span class="item-en">· ${escapeHtml(item.name_en)}</span>`; }
  function threatLabel(t) { return THREAT_LABEL[t] || t; }
  function formatDate(iso) { try { return new Date(iso).toLocaleDateString('es-PE'); } catch(_) { return ''; } }

  function isFastAttacker(hero) {
    if (!hero) return false;
    const p = (hero.primary_threats||[]);
    const s = (hero.secondary_threats||[]);
    return p.includes('attack_speed') || p.includes('crit') || p.includes('phys_dps') || s.includes('attack_speed') || s.includes('crit');
  }

  function effectiveThreats(hero, idx) {
    const primary = new Set(hero.primary_threats || []);
    const secondary = new Set(hero.secondary_threats || []);
    const mode = state.rivalBuild[idx] || 'auto';
    if (isFastAttacker(hero) && mode === 'dps') { primary.delete('crit'); secondary.delete('crit'); primary.add('attack_speed'); primary.add('phys_dps'); }
    if (isFastAttacker(hero) && mode === 'crit') { primary.delete('attack_speed'); secondary.delete('attack_speed'); primary.add('crit'); }
    return { primary: [...primary], secondary: [...secondary] };
  }

  function getSelectedEnemies() { return state.enemies.map((h,i)=>h?{hero:h,idx:i}:null).filter(Boolean); }

  function magicPrimaryCount() {
    let c = 0;
    for (const {hero, idx} of getSelectedEnemies()) {
      const {primary} = effectiveThreats(hero, idx);
      if (primary.includes('burst_magic') || primary.includes('sustained_magic')) c++;
    }
    return c;
  }

  function trueDamageContext(scores) {
    const selected = getSelectedEnemies().map(x=>x.hero);
    const hasKarrie = selected.some(h => h.id === 'karrie');
    const tdScore = (scores.true_damage || 0);
    // high: true damage relevante (Karrie/X.Borg primary etc.)
    const high = tdScore >= 3 || (hasKarrie && tdScore >= 3);
    return { hasKarrie, high, tdScore };
  }

  function fastAttackerInfo() {
    const selected = getSelectedEnemies();
    const fast = selected.filter(({hero}) => isFastAttacker(hero));
    const starredFast = fast.filter(({idx}) => state.starred[idx]);
    return { count: fast.length, starredCount: starredFast.length, onlyOneUnstarred: fast.length === 1 && starredFast.length === 0 };
  }

  function scoreThreats() {
    const scores = {};
    for (const t of THREAT_ORDER) scores[t] = 0;
    for (const {hero, idx} of getSelectedEnemies()) {
      const {primary, secondary} = effectiveThreats(hero, idx);
      const star = state.starred[idx];
      const pW = star ? 6 : 3;
      const sW = star ? 1.5 : 1;
      for (const t of primary) if (t in scores) scores[t] += pW;
      for (const t of secondary) if (t in scores) scores[t] += sW;
    }
    return scores;
  }

  function isCoreItem(item) {
    const profile = state.myHero?.build_profile;
    if (!profile) return false;
    return (profile.core_items || []).includes(item.id);
  }


  function threatContributors(threatKey) {
    const out = [];
    for (const {hero, idx} of getSelectedEnemies()) {
      const {primary, secondary} = effectiveThreats(hero, idx);
      if (primary.includes(threatKey) || secondary.includes(threatKey)) out.push({hero, idx, primary: primary.includes(threatKey)});
    }
    return out;
  }

  function explain(item, used, buildIds) {
    const scores = used.scores;
    const reasons = [];
    const profile = state.myHero?.build_profile;
    const hasTB = threatContributors('true_damage').length > 0;
    const td = trueDamageContext(scores);
    const fa = fastAttackerInfo();

    // Prioridad marcada
    for (const {hero, idx} of getSelectedEnemies()) {
      if (!state.starred[idx]) continue;
      const {primary} = effectiveThreats(hero, idx);
      const hit = (item.counters||[]).some(c => primary.includes(c));
      if (hit) { reasons.push(`Prioridad ★ contra ${hero.name_es || hero.name_en}`); break; }
    }

    // Counters por amenaza
    const counterMap = {
      heal:'curación', shield:'escudo', burst_magic:'ráfaga mágica', sustained_magic:'daño mágico sostenido',
      burst_phys:'ráfaga física', phys_skill:'daño físico por habilidades', attack_speed:'vel. ataque', crit:'críticos',
      true_damage:'daño verdadero', cc:'control de masas', mobility:'movilidad', poke:'resistencia al pokeo',
      phys_dps:'DPS físico sostenido', iniciacion:'iniciación'
    };
    const added = new Set();
    for (const t of (item.counters||[])) {
      const contrib = threatContributors(t);
      if (!contrib.length) continue;
      const names = contrib.slice(0,2).map(c=>c.hero.name_es || c.hero.name_en);
      let label = counterMap[t] || threatLabel(t);
      if (t === 'crit') label = 'críticos';
      if (t === 'attack_speed') {
        const hasDpsMode = contrib.some(c => state.rivalBuild[c.idx] === 'dps');
        if (hasDpsMode || (scores.attack_speed||0) >= (scores.crit||0)) label = 'velocidad de ataque';
      }
      if (t === 'heal') label = 'curación';
      const key = t + ':' + names.join(',');
      if (added.has(key)) continue;
      added.add(key);
      reasons.push(`Contra ${names.join(', ')} (${label})`);
      if (reasons.length >= 2) break;
    }

    // Sinergias de perfil
    if (profile) {
      const tags = profile.self_tags || [];
      if (item.id === 'oracle' && tags.includes('self_heal')) reasons.push(`Potencia la curación propia de ${state.myHero.name_es||state.myHero.name_en}`);
      if (item.id === 'thunder-belt' && (tags.includes('hp_scaler')||tags.includes('basic_weaver')||tags.includes('hybrid_tank'))) reasons.push(`Núcleo de ${state.myHero.name_es||state.myHero.name_en}: escala con HP máx.`);
      if (item.id === 'guardian-helmet' && (tags.includes('hp_scaler')||tags.includes('self_heal'))) reasons.push(`Núcleo de ${state.myHero.name_es||state.myHero.name_en}: escala con HP máx.`);
      if (item.id === 'blade-armor' && (tags.includes('hp_scaler')||tags.includes('basic_weaver'))) reasons.push(`Núcleo de ${state.myHero.name_es||state.myHero.name_en}`);
      if (item.id === 'fleeting-time' && tags.includes('ulti_reliant')) reasons.push(`Núcleo de ${state.myHero.name_es||state.myHero.name_en}: reduce CD de la definitiva`);
      if (item.id === 'dominance-ice' && (profile.core_items||[]).includes('dominance-ice')) reasons.push(`Núcleo de ${state.myHero.name_es||state.myHero.name_en}`);
      if (item.id === 'warrior-boots' && (scores.phys_skill||0) + (scores.burst_phys||0) > 0) reasons.push('Más armadura contra daño físico por habilidades');
      if (item.id === 'tough-boots' && (scores.burst_magic||0) + (scores.sustained_magic||0) > 0 && (scores.cc||0) > 0) reasons.push('Resistencia mágica y reducción de CC');
    }

    // Caso Karrie / daño verdadero
    if (item.id === 'blade-armor' && td.hasKarrie) reasons.push('Respuesta sólida al daño verdadero (%HP) de Karrie');
    if (item.id === 'dominance-ice' && td.hasKarrie) reasons.push('Ralentiza el ataque de Karrie (no corta su daño verdadero)');

    if (!reasons.length) {
      const tags = item.stat_tags || [];
      if (tags.includes('anti_heal')) reasons.push('Reduce curación enemiga');
      if (tags.includes('magic_def')) reasons.push('Defensa mágica de utilidad general');
      if (tags.includes('phys_def')) reasons.push('Defensa física de utilidad general');
      if (tags.includes('hp') || tags.includes('regen')) reasons.push('Más aguante en peleas largas');
    }

    const uniq = [];
    for (const r of reasons) { if (!uniq.includes(r)) uniq.push(r); }
    return uniq.slice(0,3).map(escapeHtml).join(' · ') || 'Opción sólida para este draft.';
  }

  function scoreItem(item, scores, context) {
    const {presentIds} = context;
    let s = 0;
    const mCount = magicPrimaryCount();
    const td = trueDamageContext(scores);
    const profile = state.myHero?.build_profile;
    const tags = profile?.self_tags || [];
    const selected = getSelectedEnemies();

    for (const {hero, idx} of selected) {
      const {primary, secondary} = effectiveThreats(hero, idx);
      const star = state.starred[idx];
      const pW = star ? 6 : 3;
      const sW = star ? 1.5 : 1;
      for (const c of (item.counters||[])) {
        if (primary.includes(c)) s += pW * 2;
        else if (secondary.includes(c)) s += sW * 2;
      }
    }

    for (const c of (item.counters||[])) s += (scores[c] || 0) * 0.6;

    // Anti-heal: solo 1 Lifebane
    const LIFEBANE = new Set(['dominance-ice','glowing-wand','sea-halberd']);
    if (LIFEBANE.has(item.id) && (scores.heal||0) > 0) {
      const hasLifebane = [...presentIds].some(id => LIFEBANE.has(id));
      if (hasLifebane) s -= 200;
    }

    // Penalizar defense mágica si no hay magia primaria (Tanque)
    if (state.mode === 'tank' && mCount === 0 && (item.id === 'athenas-shield' || item.id === 'radiant-armor')) s -= 120;
    if (item.id === 'radiant-armor' && mCount > 0 && (scores.sustained_magic||0) === 0 && (scores.burst_magic||0) > 0) s -= 25;

    // Brute Force Breastplate y Queen's Wings: exclusivos para semitanques.
    if ((item.id === 'brute-force-breastplate' || item.id === 'queens-wings')) {
      const semiTank = isSemiTankHero(state.myHero);
      if (!semiTank) s -= 200;
    }

    // Prioridad Antique Cuirass: no dejar que DPS/CC alto la expulse si hay burst_phys/phys_skill primario.
    if (item.id === 'antique-cuirass') {
      const hasPrimaryPhysSkillBurst = state.enemies.some((h, idx) => {
        if (!h) return false;
        const { primary } = effectiveThreats(h, idx);
        return primary.includes('burst_phys') || primary.includes('phys_skill');
      });
      if (hasPrimaryPhysSkillBurst) s += 45;
    }

    // Anti-exceso de físico: 1 solo atacante rápido no marcado con ★ => basta Dominance Ice.
    const fa = fastAttackerInfo();
    if (fa.onlyOneUnstarred && (scores.attack_speed||0) <= 3 && (scores.crit||0) <= 3) {
      if (['chastise-pauldron','blade-armor'].includes(item.id)) s -= 10;
    }

    // Karrie / true damage
    if (td.hasKarrie) {
      if (item.id === 'blade-armor') s += 20;
      if (item.id === 'twilight-armor') s += 10;
      if (item.id === 'antique-cuirass' && (scores.phys_skill||0) === 0 && (scores.burst_phys||0) <= 3) s -= 8;
    }

    // Sinergias núcleo propio (secundario)
    if (profile) {
      const core = profile.core_items || [];
      if (core.includes(item.id)) s += 6;
      if (item.id === 'oracle' && tags.includes('self_heal')) s += 8;
      if (item.id === 'thunder-belt' && (tags.includes('hp_scaler')||tags.includes('basic_weaver')||tags.includes('hybrid_tank'))) s += 8;
      if (item.id === 'guardian-helmet' && (tags.includes('hp_scaler')||tags.includes('self_heal'))) s += 6;
      if (item.id === 'fleeting-time' && tags.includes('ulti_reliant')) s += 10;
      if (item.id === 'blade-armor' && (tags.includes('hp_scaler')||tags.includes('basic_weaver'))) s += 6;
    }

    // Toggle de build rival (DPS/CRIT) para tiradores rápidos.
    const dpsMode = state.enemies.some((h, idx) => h && state.rivalBuild[idx] === 'dps' && isFastAttacker(h));
    const critMode = state.enemies.some((h, idx) => h && state.rivalBuild[idx] === 'crit' && isFastAttacker(h));
    const critDom = (scores.crit || 0) > (scores.phys_dps || 0);
    const bladePref = (critMode && !dpsMode) || (critDom && !dpsMode);
    const chastisePref = dpsMode && !critMode && !critDom;
    if (chastisePref && item.id === 'chastise-pauldron') s += 15;
    if (chastisePref && item.id === 'blade-armor') s -= 15;
    if (bladePref && item.id === 'blade-armor') s += 15;
    if (bladePref && item.id === 'chastise-pauldron') s -= 15;

    // Sinergias con ítems ya presentes
    const present = [...presentIds];
    for (const pid of present) {
      const p = state.itemById[pid];
      if (p && (p.synergies||[]).includes(item.id)) s += 4;
      if ((item.synergies||[]).includes(pid)) s += 4;
    }
    if (item.id === 'tough-boots' && presentIds.has('brute-force-breastplate')) s += 4;

    s += Math.min(item.cost || 0, 2500) / 2500;
    return s;
  }


  function pickBoots(scores) {
    const boots = state.items.filter(i => i.category === 'Movement' && (i.full_boots || i.tier === 'boots' || (i.tags||[]).includes('boots')));
    const mCount = magicPrimaryCount();
    const physThreat = (scores.phys_skill||0) + (scores.burst_phys||0) + (scores.attack_speed||0) + (scores.phys_dps||0) + (scores.crit||0);
    const magicThreat = (scores.burst_magic||0) + (scores.sustained_magic||0);
    const cc = (scores.cc||0);

    let best = boots.find(b=>b.id==='warrior-boots') || boots[0];
    let bestScore = -999;
    for (const b of boots) {
      let s = 0;
      if (b.id === 'tough-boots') { s += cc * 1.5 + magicThreat * 0.8; if (mCount>=1) s += 4; }
      if (b.id === 'warrior-boots') { s += physThreat * 1.0; if ((scores.phys_skill||0)+(scores.burst_phys||0) > 0) s += 5; }
      if (b.id === 'magic-boots') { s += magicThreat * 0.3; }
      if (b.id === 'arcane-boots') { s += 0; } // support-ish
      if (b.id === 'rapid-boots') { s += 0.5; }
      if (b.id === 'swift-boots') { s += (scores.attack_speed||0) * 0.2; }
      if (b.id === 'demon-boots') { s += 0.5; }
      // Tank default preference: tough vs warrior
      if (state.mode === 'tank') {
        if (b.id === 'tough-boots' && (cc>=3 || mCount>=1)) s += 3;
        if (b.id === 'warrior-boots' && mCount===0 && physThreat>0) s += 3;
      }
      if (s > bestScore) { bestScore = s; best = b; }
    }
    return best;
  }

  function pickBlessing() {
    // Manual override persists
    if (state.blessing && state.itemById[state.blessing] && state.itemById[state.blessing].category === 'Roaming') {
      return state.itemById[state.blessing];
    }
    const profile = state.myHero?.build_profile;
    const rec = profile?.roam_blessing;
    if (rec && state.itemById[rec]) return state.itemById[rec];
    return state.itemById['conceal'] || state.items.find(i=>i.category==='Roaming');
  }

  function chooseTankItems(scores) {
    const poolBase = state.items.filter(i => i.category === 'Defense' && i.full_defense);
    let pool = poolBase.slice();
    const presentIds = new Set();
    const build = [];

    const LIFEBANE = new Set(['dominance-ice','glowing-wand','sea-halberd']);
    const mCount = magicPrimaryCount();
    const td = trueDamageContext(scores);
    const profile = state.myHero?.build_profile;
    const tags = profile?.self_tags || [];
    const secondaryMagic = (scores.sustained_magic||0) > 0 && mCount < 2;
    const muchCC = (scores.cc||0) >= 6;

    let requiredMagicDef = 0;
    let toughBootsCoversSecond = false;
    if (mCount === 0) requiredMagicDef = 0;
    else if (mCount === 1) requiredMagicDef = 1;
    else {
      // Con 3+ magos primarios, exigir 2 defensas mágicas completas.
      if (mCount >= 3) { requiredMagicDef = 2; toughBootsCoversSecond = false; }
      else if (secondaryMagic || muchCC) { requiredMagicDef = 1; toughBootsCoversSecond = true; }
      else { requiredMagicDef = 2; }
    }

    // Filtrado de pool
    if (mCount === 0) pool = pool.filter(i => i.id !== 'athenas-shield' && i.id !== 'radiant-armor');

    // Toggle rival DPS/CRIT: evitar el ítem opuesto cuando el modo está activo.
    const dpsModeActive = state.enemies.some((h, idx) => h && state.rivalBuild[idx] === 'dps' && isFastAttacker(h));
    const critModeActive = state.enemies.some((h, idx) => h && state.rivalBuild[idx] === 'crit' && isFastAttacker(h));
    const critDominant = (scores.crit || 0) > (scores.phys_dps || 0);
    const preferBladeArmor = (critModeActive && !dpsModeActive) || (critDominant && !dpsModeActive);
    const preferChastise = dpsModeActive && !critModeActive && !critDominant;
    if (preferChastise) pool = pool.filter((i) => i.id !== 'blade-armor');
    if (preferBladeArmor) pool = pool.filter((i) => i.id !== 'chastise-pauldron');

    // Brute Force / Queen's Wings exclusivos para semitanques.
    if (!isSemiTankHero(state.myHero)) {
      pool = pool.filter((i) => i.id !== 'brute-force-breastplate' && i.id !== 'queens-wings');
    }

    function addItem(item) {
      if (!item || presentIds.has(item.id)) return false;
      build.push(item);
      presentIds.add(item.id);
      pool = pool.filter(x => x.id !== item.id);
      if (LIFEBANE.has(item.id)) pool = pool.filter(x => !LIFEBANE.has(x.id));
      return true;
    }

    // Forced counters
    // Anti-heal
    if ((scores.heal||0) > 0) {
      const antiHeal = pool
        .filter(i => (i.counters||[]).includes('heal') && LIFEBANE.has(i.id))
        .sort((a,b)=>scoreItem(b,scores,{presentIds,buildIds:build.map(x=>x.id)})-scoreItem(a,scores,{presentIds,buildIds:build.map(x=>x.id)}))[0];
      if (antiHeal) addItem(antiHeal);
    }

    // Magic defense coverage
    const magicDefIds = ['athenas-shield','radiant-armor'];
    function magicDefCount() { return build.filter(i=>magicDefIds.includes(i.id)).length; }
    while (magicDefCount() < requiredMagicDef) {
      const need = pool
        .filter(i => magicDefIds.includes(i.id))
        .sort((a,b)=>scoreItem(b,scores,{presentIds,buildIds:build.map(x=>x.id)})-scoreItem(a,scores,{presentIds,buildIds:build.map(x=>x.id)}))[0];
      if (!need) break;
      addItem(need);
    }

    // Fill remaining up to 5
    while (build.length < 5) {
      const scored = pool
        .filter(i => !presentIds.has(i.id))
        .map(i => ({item:i, s: scoreItem(i, scores, {presentIds, buildIds: build.map(x=>x.id)})}))
        .sort((a,b)=>b.s-a.s);
      if (!scored.length) break;
      addItem(scored[0].item);
    }

    // Ensure at least something
    while (build.length < 5) {
      const any = state.items.find(i => i.category==='Defense' && i.full_defense && !presentIds.has(i.id));
      if (!any) break;
      addItem(any);
    }

    // Post-pass: ensure 2nd magic def when required and missing
    if (magicDefCount() < requiredMagicDef) {
      for (let idx = build.length-1; idx>=0 && magicDefCount() < requiredMagicDef; idx--) {
        const cand = state.items.filter(i=>magicDefIds.includes(i.id) && !presentIds.has(i.id))
          .sort((a,b)=>scoreItem(b,scores,{presentIds,buildIds:build.map(x=>x.id)})-scoreItem(a,scores,{presentIds,buildIds:build.map(x=>x.id)}))[0];
        if (!cand) break;
        // replace least relevant non-magic-def, non-lifebane
        const replaceIdx = build.findIndex((it,ix)=> ix>0 && !magicDefIds.includes(it.id) && !LIFEBANE.has(it.id) && it.id!=='immortality');
        if (replaceIdx === -1) break;
        const removed = build[replaceIdx];
        presentIds.delete(removed.id);
        build[replaceIdx] = cand;
        presentIds.add(cand.id);
      }
    }

    return build.slice(0,5);
  }

  function orderBuild(items, scores) {
    const ordered = items.slice();
    const profile = state.myHero?.build_profile;
    const td = trueDamageContext(scores);
    const mCount = magicPrimaryCount();

    function idxOf(id){ return ordered.findIndex(i=>i.id===id); }
    function moveTo(id, to){
      const from = idxOf(id); if (from===-1) return;
      const [it]=ordered.splice(from,1);
      ordered.splice(Math.max(0, Math.min(to, ordered.length)),0,it);
    }

    // Immortality late unless urgent burst
    const immIdx = idxOf('immortality');
    if (immIdx !== -1) {
      const urgent = (scores.burst_phys||0) >= 6 || (scores.burst_magic||0) >= 6;
      if (!urgent) moveTo('immortality', ordered.length-1);
    }

    // Dominance Ice early when heal primary strong / karrie
    const diIdx = idxOf('dominance-ice');
    if (diIdx !== -1) {
      const healPrimaryStrong = getSelectedEnemies().some(({hero,idx}) => (effectiveThreats(hero,idx).primary||[]).includes('heal'));
      if (healPrimaryStrong || td.hasKarrie) {
        const [di] = ordered.splice(diIdx,1);
        ordered.splice(Math.min(1, ordered.length),0,di);
      }
    }

    // Thunder Belt early for HP scalers
    const tbIdx = idxOf('thunder-belt');
    if (tbIdx !== -1) {
      const tagsP = profile?.self_tags||[];
      if (tagsP.includes('hp_scaler') || tagsP.includes('basic_weaver') || tagsP.includes('hybrid_tank')) moveTo('thunder-belt', Math.min(1, ordered.length-1));
    }

    // Oracle después del ítem con el que hace sinergia, salvo core de sustento inmediato (Uranus)
    const oracleIdx = ordered.findIndex(i => i.id === 'oracle');
    if (oracleIdx !== -1) {
      const oracleCoreSustain = (profile?.core_items||[]).includes('oracle') && (profile?.self_tags||[]).includes('self_heal');
      const isUranus = state.myHero && state.myHero.name_en === 'Uranus';
      const minotaurOrFavorSustain = state.myHero && (state.myHero.id === 'minotaur' || ((profile?.self_tags||[]).includes('self_heal') && state.blessing === 'favor'));
      if (minotaurOrFavorSustain) {
        // Mantener Oracle en Mid (slot 3-4 => índices 1-2) para no dejarlo caer a Late.
        const [oracle] = ordered.splice(oracleIdx, 1);
        const target = Math.min(Math.max(oracleIdx, 1), 2, ordered.length);
        ordered.splice(target, 0, oracle);
      } else if (!(oracleCoreSustain && isUranus)) {
        const partnerIdx = ordered.findIndex(i => i.id === 'guardian-helmet' || i.id === 'queens-wings');
        if (partnerIdx !== -1 && oracleIdx < partnerIdx) {
          const [oracle] = ordered.splice(oracleIdx, 1);
          const p2 = ordered.findIndex(i => i.id === 'guardian-helmet' || i.id === 'queens-wings');
          ordered.splice(p2 + 1, 0, oracle);
        }
      }
    }

    // Fleeting Time later if only core reason (not anti-initiation)
    const ftIdx = idxOf('fleeting-time');
    if (ftIdx !== -1) {
      const tagsP = profile?.self_tags||[];
      if (tagsP.includes('ulti_reliant') && (scores.iniciacion||0) === 0) moveTo('fleeting-time', Math.max(ftIdx, 3));
    }

    // Anti-heal early when heal primary
    const ahIdx = ordered.findIndex(i => ['dominance-ice','glowing-wand','sea-halberd'].includes(i.id));
    if (ahIdx !== -1) {
      const healPrimaryStrong = getSelectedEnemies().some(({hero,idx}) => (effectiveThreats(hero,idx).primary||[]).includes('heal'));
      const karrie = td.hasKarrie;
      if (healPrimaryStrong && !karrie) {
        // keep DI early (slot 2 ish)
        const [ah]=ordered.splice(ahIdx,1);
        ordered.splice(Math.min(1, ordered.length),0,ah);
      } else if (karrie) {
        // DI should be early-mid (slot 2-3) to handle Karrie
        const [ah]=ordered.splice(ahIdx,1);
        ordered.splice(Math.min(2, ordered.length),0,ah);
      }
    }

    // Magic defense earlier when many magic primaries
    if (mCount >= 2) {
      const magIdx = ordered.findIndex(i=>['athenas-shield','radiant-armor'].includes(i.id));
      if (magIdx > 2) {
        const [it]=ordered.splice(magIdx,1);
        ordered.splice(2,0,it);
      }
    }

    return ordered.slice(0,5);
  }


  function buildResult() {
    const scores = scoreThreats();
    let boots = pickBoots(scores);
    // Boots override
    if (state.overrides['boots'] && state.itemById[state.overrides['boots']]) {
      const b = state.itemById[state.overrides['boots']];
      if (b.category === 'Movement') boots = b;
    }
    const blessing = pickBlessing();

    let defense = [];
    if (state.mode === 'tank') {
      defense = chooseTankItems(scores);
    } else {
      defense = chooseTankItems(scores);
    }

    // Apply overrides (defense slots: UI slotIdx 1..5 => defense index 0..4)
    for (let i=0;i<defense.length;i++) {
      const ov = state.overrides[i+1];
      if (ov && state.itemById[ov]) {
        const cand = state.itemById[ov];
        if (cand.category !== 'Roaming' && cand.category !== 'Movement') {
          if (!defense.some((x,ix)=>ix!==i && x.id===cand.id) && cand.id !== boots.id) {
            defense[i] = cand;
          }
        }
      }
    }

    const orderedDefense = orderBuild(defense, scores);
    const build = [boots, ...orderedDefense];

    // Compute alternatives for 6th slot (last defense slot)
    const presentIds = new Set(build.map(i=>i.id));
    const altPool = state.items.filter(i => i.category === 'Defense' && i.full_defense && !presentIds.has(i.id));
    // Apply same exclusions for alts
    let alts = altPool;
    const mCount = magicPrimaryCount();
    if (mCount === 0) alts = alts.filter(i => i.id !== 'athenas-shield' && i.id !== 'radiant-armor');
    if (!isSemiTankHero(state.myHero)) alts = alts.filter(i => i.id !== 'brute-force-breastplate' && i.id !== 'queens-wings');
    const critDom = (scores.crit || 0) > (scores.phys_dps || 0);
    const dpsModeActive = state.enemies.some((h, idx) => h && state.rivalBuild[idx] === 'dps' && isFastAttacker(h));
    const critModeActive = state.enemies.some((h, idx) => h && state.rivalBuild[idx] === 'crit' && isFastAttacker(h));
    const preferBladeArmor = (critModeActive && !dpsModeActive) || (critDom && !dpsModeActive);
    const preferChastise = dpsModeActive && !critModeActive && !critDom;
    if (preferChastise) alts = alts.filter(i => i.id !== 'blade-armor');
    if (preferBladeArmor) alts = alts.filter(i => i.id !== 'chastise-pauldron');

    const alternatives = alts
      .map(i => ({item:i, s: scoreItem(i, scores, {presentIds, buildIds: build.map(x=>x.id)})}))
      .sort((a,b)=>b.s-a.s)
      .slice(0,4)
      .map(x=>x.item);

    return { boots, blessing, build, scores, alternatives };
  }

  function phaseForSlot(idx, item, scores) {
    // idx 0 boots always Early
    if (idx === 0) return 'Early';
    // heuristic based on order position
    if (idx <= 1) return 'Early';
    if (idx <= 3) return 'Mid';
    return 'Late';
  }

  function renderMode() {
    document.body.dataset.mode = state.mode;
    el.modeTank.classList.toggle('active', state.mode==='tank');
    el.modeTank.setAttribute('aria-checked', state.mode==='tank' ? 'true':'false');
    el.modeSupport.classList.toggle('active', state.mode==='support');
    el.modeSupport.setAttribute('aria-checked', state.mode==='support' ? 'true':'false');
  }

  function renderMyHero() {
    const card = el.myHeroCard;
    card.innerHTML = '';
    if (!state.myHero) {
      card.hidden = true;
      el.clearMyHeroBtn.hidden = true;
      return;
    }
    const h = state.myHero;
    card.hidden = false;
    el.clearMyHeroBtn.hidden = false;
    const top = document.createElement('div'); top.className='my-hero-top';
    const name = document.createElement('div'); name.className='my-hero-name'; name.textContent = `${h.name_es || h.name_en} · ${h.name_en}`;
    const role = document.createElement('div'); role.className='my-hero-role'; role.textContent = (h.roles||[]).join(' / ');
    top.append(name, role);
    card.appendChild(top);
    const notes = document.createElement('div'); notes.className='my-hero-notes';
    const profile = h.build_profile;
    if (profile) {
      if ((profile.self_tags||[]).includes('self_heal')) { const s=document.createElement('span'); s.className='my-note'; s.textContent='Tiene curación propia'; notes.appendChild(s); }
      if ((profile.self_tags||[]).includes('ulti_reliant')) { const s=document.createElement('span'); s.className='my-note'; s.textContent='Depende de ulti'; notes.appendChild(s); }
      if ((profile.self_tags||[]).includes('hp_scaler')) { const s=document.createElement('span'); s.className='my-note'; s.textContent='Escala con HP'; notes.appendChild(s); }
      if (profile.roam_blessing) { const b = state.itemById[profile.roam_blessing]; const s=document.createElement('span'); s.className='my-note'; s.textContent=`Bendición sugerida: ${b?b.name_es:profile.roam_blessing}`; notes.appendChild(s); }
    }
    if (notes.children.length) card.appendChild(notes);
  }

  function renderSlots() {
    el.slots.innerHTML = '';
    let count = 0;
    for (let i=0;i<5;i++) {
      const hero = state.enemies[i];
      const slot = document.createElement('div');
      slot.className = 'slot' + (hero ? ' filled' : ' empty');
      const num = document.createElement('span'); num.className='slot-num'; num.textContent = String(i+1);
      slot.appendChild(num);
      if (hero) {
        count++;
        const name = document.createElement('div'); name.className='slot-name'; name.textContent = `${hero.name_es || hero.name_en}`;
        name.title = `${hero.name_es} · ${hero.name_en}`;
        const role = document.createElement('div'); role.className='slot-role'; role.textContent = (hero.roles||[])[0] || '';
        slot.append(name, role);

        // star toggle
        const star = document.createElement('button');
        star.type='button'; star.className='slot-btn star' + (state.starred[i] ? ' active':'');
        star.textContent = state.starred[i] ? '★' : '☆';
        star.title = state.starred[i] ? 'Quitar prioridad' : 'Marcar como amenaza principal (★)';
        star.setAttribute('aria-label', `Prioridad ${hero.name_en}`);
        star.addEventListener('click', () => { state.starred[i] = !state.starred[i]; renderAll(); });
        slot.appendChild(star);

        // build mode for fast attackers
        if (isFastAttacker(hero)) {
          const modeBtn = document.createElement('button');
          modeBtn.type='button';
          const m = state.rivalBuild[i] || 'auto';
          modeBtn.className = 'build-mode-btn' + (m==='dps' ? ' dps' : m==='crit' ? ' crit' : '');
          modeBtn.textContent = m.toUpperCase();
          modeBtn.title = 'Cambiar modo: Auto / DPS / CRIT';
          modeBtn.addEventListener('click', () => {
            const cur = state.rivalBuild[i] || 'auto';
            state.rivalBuild[i] = cur==='auto' ? 'dps' : cur==='dps' ? 'crit' : 'auto';
            renderAll();
          });
          slot.appendChild(modeBtn);
        }

        const del = document.createElement('button');
        del.type='button'; del.className='slot-btn'; del.textContent='✕';
        del.title='Quitar';
        del.addEventListener('click', () => { state.enemies[i]=null; state.starred[i]=false; state.rivalBuild[i]='auto'; state.overrides={}; renderAll(); });
        slot.appendChild(del);
      } else {
        const hint = document.createElement('div'); hint.className='slot-name'; hint.textContent = 'Vacío — elige un héroe';
        slot.appendChild(hint);
      }
      el.slots.appendChild(slot);
    }
    el.slotCount.textContent = `${count}/5`;
  }

  function renderThreats(scores) {
    el.threats.innerHTML = '';
    const entries = Object.entries(scores).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
    if (!entries.length) {
      const empty = document.createElement('span'); empty.className='muted small'; empty.textContent='Selecciona rivales para ver amenazas.';
      el.threats.appendChild(empty); return;
    }
    entries.slice(0,8).forEach(([k,v],i) => {
      const chip = document.createElement('span');
      chip.className = 'chip' + (i===0 ? ' top':'');
      chip.textContent = `${threatLabel(k)} ${v%1===0?v:v.toFixed(1)}`;
      el.threats.appendChild(chip);
    });
  }


  function renderBuild(result) {
    el.buildList.innerHTML = '';
    el.alternatives.innerHTML = '';
    const scores = result.scores;
    let total = 0;

    result.build.forEach((item, idx) => {
      total += item.cost;
      const li = document.createElement('li');
      const phase = phaseForSlot(idx, item, scores);
      li.className = `item-card phase-${phase.toLowerCase()}`;
      const num = document.createElement('span'); num.className = 'item-idx'; num.textContent = idx + 1;
      const icon = makeItemIcon(item, 'icon-slot');
      const reasonHtml = explain(item, {scores}, result.build.map(x=>x.id));
      const phaseEl = document.createElement('span');
      phaseEl.className = `phase-tag phase-${phase.toLowerCase()}`;
      phaseEl.textContent = phase;
      const main = document.createElement('div'); main.className = 'item-main';
      const name = document.createElement('div'); name.className = 'item-name';
      name.innerHTML = itemLabel(item);
      name.title = `${item.name_es} · ${item.name_en} — ${item.passive_short || ''}`;
      const cost = document.createElement('div'); cost.className = 'item-cost'; cost.textContent = `${gold(item.cost)} oro`;
      main.append(name, phaseEl, cost);
      const why = document.createElement('div'); why.className = 'item-why';
      why.innerHTML = reasonHtml;
      why.title = why.textContent.replace(/<[^>]+>/g,'');
      const swap = document.createElement('button');
      swap.type = 'button'; swap.className = 'swap-btn'; swap.textContent = 'Cambiar';
      swap.setAttribute('aria-label', `Cambiar ítem del slot ${idx + 1}`);
      swap.addEventListener('click', () => openPicker('item', idx));
      li.append(num, icon, main, swap, why);

      // Bendición de Roam integrada en el slot 1 (no ocupa slot de ítem).
      if (idx === 0) {
        const b = result.blessing;
        const row = document.createElement('div'); row.className = 'blessing-row';
        const label = document.createElement('span'); label.className = 'blessing-label'; label.textContent = 'Bendición Roam';
          const bIcon = makeItemIcon(b, 'icon-blessing');
        const bBtn = document.createElement('button'); bBtn.type = 'button'; bBtn.id = 'blessingBtn'; bBtn.className = 'blessing-btn';
        bBtn.innerHTML = itemLabel(b);
        bBtn.title = `${b.name_es} · ${b.name_en} — ${b.passive_short || ''}`;
        bBtn.setAttribute('aria-label', `Cambiar bendición de Roam, actual: ${b.name_es}`);
        bBtn.addEventListener('click', () => openPicker('blessing', 0));
        const bCost = document.createElement('span'); bCost.className = 'blessing-cost'; bCost.textContent = `${gold(b.cost)} oro`;
        row.append(label, bIcon, bBtn, bCost);
        li.appendChild(row);
      }

      el.buildList.appendChild(li);
    });

    el.totalGold.innerHTML = `${gold(total)} <span>oro</span>`;

    // Hybrid note
    const mCount = magicPrimaryCount();
    if (mCount >= 1 && mCount <= 2) {
      el.hybridNote.hidden = false;
      el.hybridNote.textContent = `Daño mixto detectado (${mCount} amenaza(s) mágica(s) primaria(s)): la build equilibra defensa física y mágica.`;
    } else if (mCount === 0 && getSelectedEnemies().length) {
      el.hybridNote.hidden = false;
      el.hybridNote.textContent = 'Sin magia primaria detectada: se prioriza defensa física (sin Athena/Radiant).';
    } else if (mCount >= 3) {
      el.hybridNote.hidden = false;
      el.hybridNote.textContent = `Alto daño mágico (${mCount} primarios): se fuerzan 2 defensas mágicas completas.`;
    } else {
      el.hybridNote.hidden = true;
    }

    // Alternatives
    el.alternatives.innerHTML = '';
    if (result.alternatives && result.alternatives.length) {
      el.altBlock.hidden = false;
      for (const it of result.alternatives) {
        const btn = document.createElement('button');
        btn.type='button'; btn.className='alt-btn';
        btn.innerHTML = `${escapeHtml(it.name_es)} <span>${gold(it.cost)}</span>`;
        btn.title = it.passive_short || '';
        btn.addEventListener('click', () => {
          // replace last defense slot (index 5 in build => defense index 4)
          state.overrides[5] = it.id;
          renderAll();
        });
        el.alternatives.appendChild(btn);
      }
    } else {
      el.altBlock.hidden = true;
    }
  }

  function openPicker(kind, slotIdx) {
    const scores = (state.lastResult && state.lastResult.scores) || scoreThreats();
    const current = kind === 'blessing' ? state.blessing : (state.lastResult?.build?.[slotIdx]?.id);
    el.pickerTitle.textContent = kind === 'blessing' ? 'Cambiar bendición' : `Cambiar ítem (slot ${slotIdx+1})`;
    el.pickerGroups.innerHTML = '';

    let groups = [];
    if (kind === 'blessing') {
      groups = [{ title: 'Bendiciones de Roam', items: state.items.filter(i=>i.category==='Roaming') }];
    } else {
      const boots = state.items.filter(i => i.category === 'Movement' && (i.full_boots || i.tier==='boots' || (i.tags||[]).includes('boots')));
      let defense = state.items.filter(i => i.category === 'Defense' && i.full_defense);
      // filter by same rules
      const mCount = magicPrimaryCount();
      if (mCount === 0) defense = defense.filter(i => i.id !== 'athenas-shield' && i.id !== 'radiant-armor');
      if (state.mode === 'tank' && !isSemiTankHero(state.myHero)) defense = defense.filter(i => i.id !== 'brute-force-breastplate' && i.id !== 'queens-wings');
      groups = [
        { title: 'Botas', items: boots },
        { title: 'Defensa / Tanque', items: defense },
      ];
    }

    const presentIds = new Set((state.lastResult?.build||[]).map(i=>i.id));

    for (const g of groups) {
      const wrap = document.createElement('div'); wrap.className='picker-group';
      const title = document.createElement('div'); title.className='picker-group-title'; title.textContent = g.title;
      wrap.appendChild(title);
      const sorted = g.items.slice().sort((a,b)=>scoreItem(b,scores,{presentIds,buildIds:[]})-scoreItem(a,scores,{presentIds,buildIds:[]}));
      for (const it of sorted) {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'picker-row' + (it.id === current ? ' current' : '');
        row.title = it.passive_short || '';
        const main = document.createElement('span'); main.className='pick-main';
        const icon = makeItemIcon(it, 'icon-picker');
        const text = document.createElement('span'); text.className='pick-text';
        const reason = explain(it, {scores}, (state.lastResult?.build||[]).map(x=>x.id));
        text.innerHTML = `<span class="pick-name">${escapeHtml(it.name_es)} <span class="pick-en">· ${escapeHtml(it.name_en)}</span><span class="pick-reason">${reason}</span></span>`;
        const cost = document.createElement('span'); cost.className='pick-cost'; cost.textContent = gold(it.cost);
        main.append(icon, text);
        row.append(main, cost);
        row.addEventListener('click', () => {
          if (kind === 'blessing') {
            state.blessing = it.id;
          } else {
            if (slotIdx === 0) {
              // boots slot override: replace boots by swapping in build via override special handling
              // easiest: store as override index -1? handle specially
              state.overrides['boots'] = it.id;
            } else {
              state.overrides[slotIdx] = it.id;
            }
          }
          closePicker();
          renderAll();
        });
        wrap.appendChild(row);
      }
      el.pickerGroups.appendChild(wrap);
    }

    el.picker.hidden = false;
  }

  function closePicker() { el.picker.hidden = true; }


  function loadSelection() {
    try {
      const raw = localStorage.getItem(SEL_KEY);
      const p = raw ? JSON.parse(raw) : null;
      if (!p || typeof p !== 'object') return;
      if (p.mode === 'tank' || p.mode === 'support') state.mode = p.mode;
      if (typeof p.myHero === 'string') state.myHero = p.myHero;
      if (Array.isArray(p.enemies)) state.enemies = [0,1,2,3,4].map((i) => p.enemies[i] || null);
      if (Array.isArray(p.starred)) state.starred = [0,1,2,3,4].map((i) => !!p.starred[i]);
      if (Array.isArray(p.rivalBuild)) state.rivalBuild = [0,1,2,3,4].map((i) => (['auto','dps','crit'].includes(p.rivalBuild[i]) ? p.rivalBuild[i] : 'auto'));
      if (p.blessing && typeof p.blessing === 'string') state.blessing = p.blessing;
    } catch (_) { /* ignorar */ }
  }
  function saveSelection() {
    try {
      localStorage.setItem(SEL_KEY, JSON.stringify({
        mode: state.mode,
        myHero: state.myHero ? state.myHero.id : null,
        enemies: state.enemies.map((h) => h ? h.id : null),
        starred: state.starred.map(Boolean),
        rivalBuild: state.rivalBuild.slice(0,5),
        blessing: state.blessing,
      }));
    } catch (_) { /* modo restringido */ }
  }

  function loadFavorites() {
    try {
      const raw = localStorage.getItem(FAV_KEY);
      const list = raw ? JSON.parse(raw) : [];
      state.favorites = Array.isArray(list) ? list : [];
    } catch (_) { state.favorites = []; }
  }
  function saveFavorites() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(state.favorites)); } catch (_) { /* modo restringido */ }
  }

  function renderFavorites() {
    el.favorites.innerHTML = '';
    el.favCount.textContent = `${state.favorites.length} guardada${state.favorites.length===1?'':'s'}`;
    if (!state.favorites.length) {
      const empty = document.createElement('div'); empty.className='empty-fav'; empty.textContent='Aún no guardas builds.';
      el.favorites.appendChild(empty); return;
    }
    for (const fav of state.favorites) {
      const row = document.createElement('div'); row.className='fav-row';
      const info = document.createElement('div'); info.className='fav-info';
      const name = document.createElement('div'); name.className='fav-name'; name.textContent = fav.name;
      const meta = document.createElement('div'); meta.className='fav-meta';
      meta.textContent = `${fav.mode==='tank'?'Tanque':'Soporte'} · ${gold(fav.total)} oro · ${fav.items?.length||0} ítems`;
      info.append(name, meta);
      const load = document.createElement('button'); load.type='button'; load.className='fav-load'; load.textContent='Cargar';
      load.addEventListener('click', () => {
        state.mode = fav.mode || state.mode;
        state.enemies = [0,1,2,3,4].map(i => fav.enemies?.[i] ? (state.heroById[fav.enemies[i]]||null) : null);
        state.starred = [false,false,false,false,false];
        state.rivalBuild = ['auto','auto','auto','auto','auto'];
        state.blessing = fav.blessing || state.blessing;
        // apply saved items as overrides by slot
        state.overrides = {};
        if (Array.isArray(fav.items)) {
          fav.items.forEach((id, idx) => { if (idx===0) state.overrides['boots']=id; else state.overrides[idx]=id; });
        }
        renderAll();
      });
      const del = document.createElement('button'); del.type='button'; del.className='fav-del'; del.textContent='Borrar';
      del.addEventListener('click', () => {
        state.favorites = state.favorites.filter(f=>f.id!==fav.id);
        saveFavorites();
        renderFavorites();
      });
      row.append(info, load, del);
      el.favorites.appendChild(row);
    }
  }

  function renderAll() {
    const result = buildResult();
    state.lastResult = result;
    // persist blessing auto-pick when none/manual? keep current
    renderMode();
    renderMyHero();
    renderSlots();
    renderThreats(result.scores);
    renderBuild(result);
    renderFavorites();
    saveSelection();
  }


  // ===== Counter a Ítems (pestaña independiente) =====
  function icEls() {
    return {
      tabHeroes: document.getElementById('tabHeroes'),
      tabItemCounters: document.getElementById('tabItemCounters'),
      viewHeroes: document.getElementById('viewHeroes'),
      viewItemCounters: document.getElementById('viewItemCounters'),
      icPhysicalGrid: document.getElementById('icPhysicalGrid'),
      icMagicGrid: document.getElementById('icMagicGrid'),
      icBuildList: document.getElementById('icBuildList'),
      icTactical: document.getElementById('icTactical'),
      icTacticalList: document.getElementById('icTacticalList'),
      icClearBtn: document.getElementById('icClearBtn'),
      icSelectedCount: document.getElementById('icSelectedCount'),
      icPhysCount: document.getElementById('icPhysCount'),
      icMagicCount: document.getElementById('icMagicCount'),
      icBuildSub: document.getElementById('icBuildSub'),
    };
  }

  function setActiveView(view) {
    state.activeView = view;
    const e = icEls();
    const heroes = view === 'heroes';
    if (e.tabHeroes) { e.tabHeroes.classList.toggle('active', heroes); e.tabHeroes.setAttribute('aria-selected', heroes ? 'true' : 'false'); }
    if (e.tabItemCounters) { e.tabItemCounters.classList.toggle('active', !heroes); e.tabItemCounters.setAttribute('aria-selected', !heroes ? 'true' : 'false'); }
    if (e.viewHeroes) e.viewHeroes.hidden = !heroes;
    if (e.viewItemCounters) e.viewItemCounters.hidden = heroes;
  }

  function icInitials(name) {
    const parts = String(name || '').replace(/[^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    const words = parts.filter(p => p.length > 2).slice(0, 2);
    const src = words.length ? words : parts.slice(0, 2);
    return src.map(p => p[0]).join('').toUpperCase().slice(0, 2);
  }

  function iconBadgeColor(item) {
    const cat = (item && (item.category || '')).toLowerCase();
    if (cat === 'defense') return '#1b2a41';
    if (cat === 'movement') return '#172e2c';
    if (cat === 'roaming') return '#2f2716';
    if (cat === 'physical' || cat === 'attack') return '#3a1f1f';
    if (cat === 'magic') return '#261e38';
    return '#1b2433';
  }

  function makeItemIcon(item, sizeClass) {
    const wrap = document.createElement('div');
    wrap.className = 'item-icon' + (sizeClass ? ' ' + sizeClass : '');
    const badge = document.createElement('span');
    badge.className = 'item-icon-badge';
    badge.style.background = iconBadgeColor(item);
    badge.textContent = icInitials(item.name_es || item.name_en);
    wrap.appendChild(badge);

    const img = document.createElement('img');
    img.alt = '';
    img.className = 'item-icon-img';
    let triedWebp = false;
    img.onerror = () => {
      if (!triedWebp) { triedWebp = true; img.src = `assets/items/${item.id}.webp`; return; }
      img.remove();
    };
    img.onload = () => { badge.hidden = true; };
    img.src = `assets/items/${item.id}.png`;
    if (img.complete && img.naturalWidth > 0) badge.hidden = true;
    wrap.appendChild(img);
    return wrap;
  }

  function icMakeIcon(item) {
    return makeItemIcon(item, 'ic-icon-wrap');
  }

  function renderDamageGrid() {
    const e = icEls();
    if (!e.icPhysicalGrid || !e.icMagicGrid) return;
    const phys = state.damageItems.filter(i => i.category === 'physical');
    const mag = state.damageItems.filter(i => i.category === 'magic');
    const updateCounts = () => {
      if (e.icPhysCount) e.icPhysCount.textContent = `${phys.filter(i=>state.selectedDamageItems.has(i.id)).length} seleccionados`;
      if (e.icMagicCount) e.icMagicCount.textContent = `${mag.filter(i=>state.selectedDamageItems.has(i.id)).length} seleccionados`;
    };
    const sameOrder = (grid, list) => grid.children.length === list.length && list.every((it, idx) => grid.children[idx].dataset.id === it.id);
    if (sameOrder(e.icPhysicalGrid, phys) && sameOrder(e.icMagicGrid, mag)) {
      const syncGrid = (grid) => {
        for (const btn of grid.children) {
          const sel = state.selectedDamageItems.has(btn.dataset.id);
          btn.classList.toggle('selected', sel);
          btn.setAttribute('aria-pressed', sel ? 'true' : 'false');
        }
      };
      syncGrid(e.icPhysicalGrid);
      syncGrid(e.icMagicGrid);
      updateCounts();
      return;
    }
    e.icPhysicalGrid.innerHTML = '';
    e.icMagicGrid.innerHTML = '';
    const makeCard = (item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ic-item' + (state.selectedDamageItems.has(item.id) ? ' selected' : '');
      btn.dataset.id = item.id;
      btn.setAttribute('aria-pressed', state.selectedDamageItems.has(item.id) ? 'true' : 'false');
      btn.title = `${item.name_es} · ${item.name_en}`;
      const check = document.createElement('span');
      check.className = 'ic-check';
      check.textContent = '✓';
      const icon = icMakeIcon(item);
      const name = document.createElement('span');
      name.className = 'ic-name';
      name.innerHTML = `${escapeHtml(item.name_es)}<span class="ic-name-en">${escapeHtml(item.name_en)}</span>`;
      btn.append(check, icon, name);
      btn.addEventListener('click', () => {
        if (state.selectedDamageItems.has(item.id)) state.selectedDamageItems.delete(item.id);
        else state.selectedDamageItems.add(item.id);
        renderDamageGrid();
        renderItemCountersBuild();
      });
      return btn;
    };
    for (const item of phys) e.icPhysicalGrid.appendChild(makeCard(item));
    for (const item of mag) e.icMagicGrid.appendChild(makeCard(item));
    updateCounts();
  }

  function computeItemCountersBuild() {
    const selected = [...state.selectedDamageItems].map(id => state.damageItemById[id]).filter(Boolean);
    const scores = new Map(); // defId -> {score, covers:Set}
    const tactical = [];

    for (const dmg of selected) {
      const counters = dmg.counters || {};
      const entries = Object.entries(counters);
      const isTactical = !!dmg.tactical_only || entries.length === 0;
      if (isTactical) {
        tactical.push({ id: dmg.id, name_es: dmg.name_es, name_en: dmg.name_en, note: dmg.note || dmg.why || 'Sin counter de defensa directo; juega alrededor de su ventana.' });
      }
      for (const [defId, weight] of entries) {
        if (!state.itemById[defId]) continue;
        if (!scores.has(defId)) scores.set(defId, { score: 0, covers: new Set() });
        const rec = scores.get(defId);
        rec.score += Number(weight) || 0;
        rec.covers.add(dmg.id);
      }
    }

    const allRows = [...scores.entries()].map(([defId, rec]) => {
      const def = state.itemById[defId];
      const covered = [...rec.covers].map(id => state.damageItemById[id]).filter(Boolean);
      return {
        def,
        score: rec.score,
        coverCount: rec.covers.size,
        covered,
      };
    });

    allRows.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.coverCount !== a.coverCount) return b.coverCount - a.coverCount;
      return (a.def.cost || 0) - (b.def.cost || 0);
    });

    const isBoot = (def) => def && def.category === 'Movement';
    const isFullDefense = (def) => def && def.category === 'Defense' && def.full_defense;
    const defenseRows = allRows.filter(r => isFullDefense(r.def)).slice(0, 6);
    const bootRows = allRows.filter(r => isBoot(r.def));
    const specialRows = allRows.filter(r => !isFullDefense(r.def) && !isBoot(r.def));

    return { selected, rows: defenseRows, bootRows, specialRows, tactical };
  }

  function icConditionLabel(defId) {
    if (defId === 'oracle') return 'Solo si te curas/escudas';
    if (defId === 'queens-wings') return 'Semitanques';
    return '';
  }

  function renderItemCountersBuild() {
    const e = icEls();
    if (!e.icBuildList) return;
    const { selected, rows, bootRows, specialRows, tactical } = computeItemCountersBuild();

    if (e.icSelectedCount) e.icSelectedCount.textContent = `${selected.length} seleccionado${selected.length === 1 ? '' : 's'}`;
    if (e.icBuildSub) {
      e.icBuildSub.textContent = selected.length
        ? `Counters sugeridos para ${selected.length} ítem${selected.length === 1 ? '' : 's'} enemigo${selected.length === 1 ? '' : 's'}`
        : 'Selecciona ítems enemigos para ver counters automáticos';
    }

    e.icBuildList.innerHTML = '';
    if (!selected.length) {
      const empty = document.createElement('div');
      empty.className = 'ic-empty';
      empty.textContent = 'Elige ítems de daño físico o mágico para generar una build counter automática.';
      e.icBuildList.appendChild(empty);
    } else if (!rows.length && !bootRows.length && !specialRows.length) {
      const empty = document.createElement('div');
      empty.className = 'ic-empty';
      empty.textContent = 'Los ítems seleccionados no tienen counter directo por defensa. Revisa los avisos tácticos.';
      e.icBuildList.appendChild(empty);
    } else {
      const renderDefCard = (row, idx) => {
        const card = document.createElement('div');
        card.className = 'ic-def-card';

        const rank = document.createElement('div');
        rank.className = 'ic-def-rank';
        rank.textContent = String(idx + 1);

        const icon = icMakeIcon(row.def);

        const main = document.createElement('div');
        main.className = 'ic-def-main';
        const name = document.createElement('div');
        name.className = 'ic-def-name';
        name.innerHTML = itemLabel(row.def);

        const cond = icConditionLabel(row.def.id);
        if (cond) {
          const badge = document.createElement('span');
          badge.className = 'ic-cond';
          badge.textContent = cond;
          name.appendChild(document.createTextNode(' '));
          name.appendChild(badge);
        }

        const covers = document.createElement('div');
        covers.className = 'ic-def-covers';
        const coverNames = row.covered.map(d => d.name_es).join(', ');
        covers.textContent = `Cubre ${row.coverCount}: ${coverNames}`;

        const whyWrap = document.createElement('div');
        whyWrap.className = 'ic-def-why';
        const lines = row.covered.map(d => ({ name: d.name_es, text: d.why || d.note || '' })).filter(x => x.text);
        if (lines.length) {
          for (const ln of lines) {
            const p = document.createElement('div');
            p.className = 'ic-why-line';
            p.textContent = `• ${ln.name}: ${ln.text}`;
            whyWrap.appendChild(p);
          }
        } else {
          whyWrap.textContent = 'Defensa recomendada por cobertura compartida.';
        }

        main.append(name, covers, whyWrap);

        const score = document.createElement('div');
        score.className = 'ic-def-score';
        score.textContent = `Puntaje ${row.score}`;

        card.append(rank, icon, main, score);
        return card;
      };

      rows.forEach((row, idx) => e.icBuildList.appendChild(renderDefCard(row, idx)));

      if (bootRows.length) {
        const sep = document.createElement('div');
        sep.className = 'ic-boot-sep';
        sep.innerHTML = '<span class="ic-boot-title">Sugerencia de botas</span><span class="muted small">(aparte de los 5–6 slots de defensa)</span>';
        e.icBuildList.appendChild(sep);
        for (const row of bootRows) {
          const line = document.createElement('div');
          line.className = 'ic-boot-row';
          const icon = makeItemIcon(row.def, 'icon-mini');
          const body = document.createElement('div');
          body.className = 'ic-boot-body';
          const coverNames = row.covered.map(d => d.name_es).join(', ');
          body.innerHTML = `<div class="ic-boot-top"><span class="ic-boot-name">${escapeHtml(row.def.name_es)} <span class="item-en">· ${escapeHtml(row.def.name_en)}</span></span><span class="ic-def-score">Puntaje ${row.score}</span></div>`
            + `<div class="ic-boot-covers">Cubre ${row.coverCount}: ${escapeHtml(coverNames)}</div>`;
          line.append(icon, body);
          e.icBuildList.appendChild(line);
        }
      }

      if (specialRows.length) {
        const sep = document.createElement('div');
        sep.className = 'ic-boot-sep';
        sep.innerHTML = '<span class="ic-boot-title">Sugerencia especial</span><span class="muted small">(no ocupa slot de defensa)</span>';
        e.icBuildList.appendChild(sep);
        for (const row of specialRows) {
          const line = document.createElement('div');
          line.className = 'ic-boot-row';
          const icon = makeItemIcon(row.def, 'icon-mini');
          const body = document.createElement('div');
          body.className = 'ic-boot-body';
          const coverNames = row.covered.map(d => d.name_es).join(', ');
          body.innerHTML = `<div class="ic-boot-top"><span class="ic-boot-name">${escapeHtml(row.def.name_es)} <span class="item-en">· ${escapeHtml(row.def.name_en)}</span></span><span class="ic-def-score">Puntaje ${row.score}</span></div>`
            + `<div class="ic-boot-covers">Cubre ${row.coverCount}: ${escapeHtml(coverNames)}</div>`;
          line.append(icon, body);
          e.icBuildList.appendChild(line);
        }
      }
    }

    // Tactical warnings
    if (e.icTactical && e.icTacticalList) {
      e.icTacticalList.innerHTML = '';
      if (tactical.length) {
        e.icTactical.hidden = false;
        for (const t of tactical) {
          const row = document.createElement('div');
          row.className = 'ic-tac-item';
          const dmgItem = state.damageItemById[t.id] || state.itemById[t.id] || t;
          const icon = makeItemIcon(dmgItem, 'icon-mini');
          const body = document.createElement('div');
          body.className = 'ic-tac-body';
          const nm = document.createElement('span');
          nm.className = 'ic-tac-name';
          nm.textContent = t.name_es;
          const note = document.createElement('span');
          note.className = 'ic-tac-note';
          note.textContent = t.note || t.why || '';
          body.append(nm, document.createTextNode(' '), note);
          row.append(icon, body);
          e.icTacticalList.appendChild(row);
        }
      } else {
        e.icTactical.hidden = true;
      }
    }
  }

  function bindItemCounters() {
    const e = icEls();
    if (e.tabHeroes) e.tabHeroes.addEventListener('click', () => setActiveView('heroes'));
    if (e.tabItemCounters) e.tabItemCounters.addEventListener('click', () => setActiveView('items'));
    if (e.icClearBtn) e.icClearBtn.addEventListener('click', () => {
      state.selectedDamageItems.clear();
      renderDamageGrid();
      renderItemCountersBuild();
    });
  }

  function bind() {
    bindItemCounters();
    el.modeTank.addEventListener('click', () => { state.mode = 'tank'; state.overrides = {}; renderAll(); });
    el.modeSupport.addEventListener('click', () => { state.mode = 'support'; state.overrides = {}; renderAll(); });

    el.heroSearch.addEventListener('input', () => renderEnemySuggestions(el.heroSearch.value));
    el.heroSearch.addEventListener('focus', () => renderEnemySuggestions(el.heroSearch.value));
    el.heroSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { el.suggestions.hidden = true; return; }
      const items = [...el.suggestions.querySelectorAll('li[role="option"]')];
      if (!items.length) return;
      const active = el.suggestions.querySelector('li.active');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const i = items.indexOf(active);
        const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        items.forEach(li => li.classList.remove('active'));
        items[next].classList.add('active');
        items[next].scrollIntoView({block:'nearest'});
      } else if (e.key === 'Enter') {
        const pick = active || items[0];
        if (pick) { e.preventDefault(); pick.click(); }
      }
    });

    el.myHeroSearch.addEventListener('input', () => renderMySuggestions(el.myHeroSearch.value));
    el.myHeroSearch.addEventListener('focus', () => renderMySuggestions(el.myHeroSearch.value));
    el.myHeroSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { el.mySuggestions.hidden = true; return; }
      const items = [...el.mySuggestions.querySelectorAll('li[role="option"]')];
      if (!items.length) return;
      const active = el.mySuggestions.querySelector('li.active');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const i = items.indexOf(active);
        const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        items.forEach(li => li.classList.remove('active'));
        items[next].classList.add('active');
        items[next].scrollIntoView({block:'nearest'});
      } else if (e.key === 'Enter') {
        const pick = active || items[0];
        if (pick) { e.preventDefault(); pick.click(); }
      }
    });

    el.clearMyHeroBtn.addEventListener('click', () => {
      state.myHero = null;
      el.myHeroSearch.value = '';
      // clear manual blessing? keep; but user asked earlier to clear on remove
      state.blessing = 'conceal';
      state.overrides = {};
      renderAll();
    });

    document.addEventListener('click', (e) => {
      if (!el.heroSearch.parentElement.contains(e.target)) el.suggestions.hidden = true;
      if (!el.myHeroSearch.parentElement.contains(e.target)) el.mySuggestions.hidden = true;
    });

    el.clearBtn.addEventListener('click', () => {
      state.enemies = [null,null,null,null,null];
      state.starred = [false,false,false,false,false];
      state.rivalBuild = ['auto','auto','auto','auto','auto'];
      state.overrides = {};
      renderAll();
    });

    el.saveBtn.addEventListener('click', () => {
      if (!state.lastResult) return;
      const names = state.enemies.filter(Boolean).map(h=>h.name_es||h.name_en);
      const build = state.lastResult.build;
      const fav = {
        id: Date.now(),
        name: `${state.mode === 'tank' ? 'Tanque' : 'Soporte'} vs ${names.length ? names.join(', ') : 'base'}`,
        mode: state.mode,
        enemies: state.enemies.map((h) => h ? h.id : null),
        blessing: state.lastResult.blessing.id,
        items: build.map((i) => i.id),
        total: build.reduce((a, i) => a + i.cost, 0),
      };
      state.favorites.unshift(fav);
      saveFavorites();
      renderFavorites();
    });

    el.pickerBackdrop.addEventListener('click', closePicker);
    el.pickerClose.addEventListener('click', closePicker);
  }


  function renderEnemySuggestions(query) {
    const q = norm(query);
    el.suggestions.innerHTML = '';
    if (!q) { el.suggestions.hidden = true; return; }
    const matches = state.heroes.filter(h => {
      const hay = norm((h.name_es||'') + ' ' + (h.name_en||''));
      return hay.includes(q);
    }).slice(0, 8);
    if (!matches.length) { el.suggestions.hidden = true; return; }
    for (const h of matches) {
      const li = document.createElement('li');
      li.setAttribute('role','option');
      li.innerHTML = `<span>${escapeHtml(h.name_es||h.name_en)} <span class="muted">· ${escapeHtml(h.name_en)}</span></span><span class="roles">${escapeHtml((h.roles||[]).join('/'))}</span>`;
      li.addEventListener('mousedown', (e) => { e.preventDefault(); selectEnemy(h); });
      li.addEventListener('click', () => selectEnemy(h));
      el.suggestions.appendChild(li);
    }
    el.suggestions.hidden = false;
  }

  function selectEnemy(hero) {
    const empty = state.enemies.findIndex(x => !x);
    if (empty === -1) { el.suggestions.hidden = true; el.heroSearch.value=''; return; }
    if (state.enemies.some(h => h && h.id === hero.id)) { el.suggestions.hidden = true; el.heroSearch.value=''; return; }
    state.enemies[empty] = hero;
    state.overrides = {};
    el.heroSearch.value = '';
    el.suggestions.hidden = true;
    renderAll();
  }

  function renderMySuggestions(query) {
    const q = norm(query);
    el.mySuggestions.innerHTML = '';
    if (!q) { el.mySuggestions.hidden = true; return; }
    // Prefer tanks/supports but allow all
    const matches = state.heroes.filter(h => {
      const hay = norm((h.name_es||'') + ' ' + (h.name_en||''));
      return hay.includes(q);
    }).slice(0, 8);
    if (!matches.length) { el.mySuggestions.hidden = true; return; }
    for (const h of matches) {
      const li = document.createElement('li');
      li.setAttribute('role','option');
      li.innerHTML = `<span>${escapeHtml(h.name_es||h.name_en)} <span class="muted">· ${escapeHtml(h.name_en)}</span></span><span class="roles">${escapeHtml((h.roles||[]).join('/'))}</span>`;
      li.addEventListener('mousedown', (e) => { e.preventDefault(); selectMyHero(h); });
      li.addEventListener('click', () => selectMyHero(h));
      el.mySuggestions.appendChild(li);
    }
    el.mySuggestions.hidden = false;
  }

  function selectMyHero(hero) {
    state.myHero = hero;
    el.myHeroSearch.value = '';
    el.mySuggestions.hidden = true;
    // Auto blessing from profile (manual persists only if same? we set to profile default on pick)
    const rec = hero.build_profile?.roam_blessing;
    if (rec && state.itemById[rec]) state.blessing = rec;
    state.overrides = {};
    renderAll();
  }

  async function init() {
    loadFavorites();
    loadSelection();
    try {
      const [hr, ir, cr] = await Promise.all([fetch('data/heroes.json'), fetch('data/items.json'), fetch('data/item-counters.json')]);
      if (!hr.ok || !ir.ok) throw new Error('No se pudieron leer los JSON');
      const [hd, id] = await Promise.all([hr.json(), ir.json()]);
      if (cr && cr.ok) {
        const cd = await cr.json();
        state.damageItems = cd.items || [];
        state.damageItemById = Object.fromEntries(state.damageItems.map(it => [it.id, it]));
      }
      state.heroesMeta = hd.meta;
      state.itemsMeta = id.meta;
      state.heroes = hd.heroes || [];
      state.items = id.items || [];
      state.heroById = Object.fromEntries(state.heroes.map((h) => [h.id, h]));
      state.itemById = Object.fromEntries(state.items.map((i) => [i.id, i]));

      // Restaurar selección persistida (IDs -> objetos).
      if (typeof state.myHero === 'string') state.myHero = state.heroById[state.myHero] || null;
      state.enemies = [0,1,2,3,4].map((i) => {
        const v = state.enemies[i];
        if (!v) return null;
        if (typeof v === 'string') return state.heroById[v] || null;
        if (v && v.id) return state.heroById[v.id] || null;
        return null;
      });
      // Validar blessing
      if (!state.blessing || !state.itemById[state.blessing] || state.itemById[state.blessing].category !== 'Roaming') {
        state.blessing = state.myHero?.build_profile?.roam_blessing || 'conceal';
      }

      const hc = state.heroesMeta?.heroCount || state.heroes.length;
      const ic = state.itemsMeta?.itemCount || state.items.length;
      el.dataLine.textContent = `${hc} héroes · ${ic} ítems · Patch ${state.heroesMeta?.patch || '?'} · ${state.heroesMeta?.generatedAt || ''}`;
    } catch (err) {
      console.error(err);
      el.dataLine.textContent = 'Error cargando datos. Revisa data/heroes.json y data/items.json.';
    }
    bind();
    renderAll();
    renderDamageGrid();
    renderItemCountersBuild();
    setActiveView('heroes');
  }

  init();
})();
