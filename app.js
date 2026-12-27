// MLBB Counter Build — app.js (Solo Counter a Ítems · Tanque / Soporte Roam)
(() => {
  'use strict';

  const APP_VER = '2.2.38-6';
  const SEL_KEY = 'mlbb-counter.selection.v1';

  const PRESETS = [
    { label: 'Glaiva Divina', items: ['divine-glaive'] },
    { label: 'Trinity MM', items: ['demon-hunter-sword', 'golden-staff', 'corrosion-scythe', 'malefic-gun'] },
    { label: 'Asesino físico', items: ['blade-of-the-heptaseas', 'hunter-strike', 'blade-of-despair', 'malefic-roar', 'sky-piercer'] },
  ];

  const $ = (id) => document.getElementById(id);
  const el = {
    modeTank: $('modeTank'),
    modeSupport: $('modeSupport'),
    themeToggle: $('themeToggle'),
    dataLine: $('dataLine'),
    icSearch: $('icSearch'),
    icSearchClear: $('icSearchClear'),
    icSearchEmpty: $('icSearchEmpty'),
    icPickerCard: $('icPickerCard'),
    icCatTabs: $('icCatTabs'),
    icTabTotalPhys: $('icTabTotalPhys'),
    icTabTotalMagic: $('icTabTotalMagic'),
    icTabTotalDef: $('icTabTotalDef'),
    icTabTotalAll: $('icTabTotalAll'),
    icTabSelPhys: $('icTabSelPhys'),
    icTabSelMagic: $('icTabSelMagic'),
    icTabSelDef: $('icTabSelDef'),
    icTabSelAll: $('icTabSelAll'),
    icSelectedTray: $('icSelectedTray'),
    icTrayTitle: $('icTrayTitle'),
    icTrayClear: $('icTrayClear'),
    icSelectedChips: $('icSelectedChips'),
    icPhysGroup: $('icPhysGroup'),
    icMagicGroup: $('icMagicGroup'),
    icDefenseGroup: $('icDefenseGroup'),
    icPhysicalGrid: $('icPhysicalGrid'),
    icMagicGrid: $('icMagicGrid'),
    icDefenseGrid: $('icDefenseGrid'),
    icBuildCard: $('icBuildCard'),
    icBuildStrip: $('icBuildStrip'),
    icBuildList: $('icBuildList'),
    icMobileBar: $('icMobileBar'),
    icMobileBarCount: $('icMobileBarCount'),
    icMobileBarGold: $('icMobileBarGold'),
    icMobileJump: $('icMobileJump'),
    icTactical: $('icTactical'),
    icTacticalList: $('icTacticalList'),
    icClearBtn: $('icClearBtn'),
    icSelectedCount: $('icSelectedCount'),
    icPhysCount: $('icPhysCount'),
    icMagicCount: $('icMagicCount'),
    icDefCount: $('icDefCount'),
    icBuildSub: $('icBuildSub'),
    icTotalGold: $('icTotalGold'),
    icContextBar: $('icContextBar'),
    icFilterNote: $('icFilterNote'),
    icOverflow: $('icOverflow'),
    icOverflowList: $('icOverflowList'),
  };

  const state = {
    mode: 'tank',
    theme: 'light',
    activeTab: 'physical',
    searchQuery: '',
    items: [],
    itemById: {},
    itemsMeta: null,
    damageItems: [],
    damageItemById: {},
    icMeta: null,
    selectedDamageItems: new Set(),
    icSemiTank: false,
    icSelfSustain: null, // null = automático por modo (tank: false, support: true)
    buildInView: false,
    lastSelCount: 0,
    lastSlotTotal: 0,
    lastTotalGold: 0,
  };

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').trim();
  }
  function gold(n) { return Number(n || 0).toLocaleString('es-PE'); }
  function itemLabel(item) { return `${escapeHtml(item.name_es)} <span class="item-en">· ${escapeHtml(item.name_en)}</span>`; }

  function loadSelection() {
    try {
      const raw = localStorage.getItem(SEL_KEY);
      const p = raw ? JSON.parse(raw) : null;
      if (!p || typeof p !== 'object') return;
      if (p.mode === 'tank' || p.mode === 'support') state.mode = p.mode;
      if (p.theme === 'light' || p.theme === 'dark') state.theme = p.theme;
      if (typeof p.icSemiTank === 'boolean') state.icSemiTank = p.icSemiTank;
      if (typeof p.icSelfSustain === 'boolean' || p.icSelfSustain === null) state.icSelfSustain = p.icSelfSustain;
      if (Array.isArray(p.selectedDamageItems)) {
        state.selectedDamageItems = new Set(p.selectedDamageItems.filter((id) => typeof id === 'string'));
      }
    } catch (_) { /* ignorar */ }
  }

  function saveSelection() {
    try {
      localStorage.setItem(SEL_KEY, JSON.stringify({
        mode: state.mode,
        theme: state.theme,
        icSemiTank: !!state.icSemiTank,
        icSelfSustain: state.icSelfSustain,
        selectedDamageItems: [...state.selectedDamageItems],
      }));
    } catch (_) { /* modo restringido */ }
  }

  function renderTheme() {
    const isDark = state.theme === 'dark';
    if (document.documentElement) document.documentElement.dataset.theme = state.theme;
    document.body.dataset.theme = state.theme;
    const metaTheme = document.querySelector && document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#0b1120' : '#f4f6fa');
    if (el.themeToggle) {
      el.themeToggle.textContent = isDark ? '☀️' : '🌙';
      el.themeToggle.title = isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
      el.themeToggle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    }
  }

  function renderMode() {
    if (document.documentElement) document.documentElement.dataset.mode = state.mode;
    document.body.dataset.mode = state.mode;
    if (el.modeTank) {
      el.modeTank.classList.toggle('active', state.mode === 'tank');
      el.modeTank.setAttribute('aria-checked', state.mode === 'tank' ? 'true' : 'false');
    }
    if (el.modeSupport) {
      el.modeSupport.classList.toggle('active', state.mode === 'support');
      el.modeSupport.setAttribute('aria-checked', state.mode === 'support' ? 'true' : 'false');
    }
  }

  function icInitials(name) {
    const parts = String(name || '').replace(/[^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    const words = parts.filter((p) => p.length > 2).slice(0, 2);
    const src = words.length ? words : parts.slice(0, 2);
    return src.map((p) => p[0]).join('').toUpperCase().slice(0, 2);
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

  function setActiveTab(cat) {
    const valid = ['physical', 'magic', 'defense', 'all'];
    state.activeTab = valid.includes(cat) ? cat : 'physical';
    if (state.searchQuery) {
      state.searchQuery = '';
      if (el.icSearch) el.icSearch.value = '';
    }
    if (el.icPickerCard) el.icPickerCard.dataset.tab = state.activeTab;
    if (el.icCatTabs) {
      const tabs = el.icCatTabs.querySelectorAll('.ic-cat-tab');
      for (const tab of tabs) {
        const isActive = tab.dataset.cat === state.activeTab;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
      }
    }
    renderDamageGrid();
  }

  function renderSelectedTray() {
    if (!el.icSelectedTray || !el.icSelectedChips) return;
    const ids = [...state.selectedDamageItems].filter((id) => !!state.damageItemById[id]);
    const hasSel = ids.length > 0;
    el.icSelectedTray.hidden = !hasSel;
    if (document.body && document.body.classList) {
      document.body.classList.toggle('has-selection', hasSel);
    }
    if (!hasSel) {
      el.icSelectedChips.innerHTML = '';
      if (el.icTrayTitle) el.icTrayTitle.textContent = 'Seleccionados (0)';
      return;
    }
    if (el.icTrayTitle) el.icTrayTitle.textContent = `Seleccionados (${ids.length})`;
    el.icSelectedChips.innerHTML = '';
    for (const id of ids) {
      const item = state.damageItemById[id];
      const catCls = item.category === 'magic' ? 'magic' : item.category === 'defense' ? 'def' : 'phys';
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `ic-sel-chip ${catCls}`;
      chip.title = `Quitar ${item.name_es}`;
      chip.setAttribute('aria-label', `Quitar ${item.name_es}`);
      const icon = makeItemIcon(item, 'icon-chip');
      const label = document.createElement('span');
      label.className = 'ic-sel-chip-name';
      label.textContent = item.name_es;
      const close = document.createElement('span');
      close.className = 'ic-sel-chip-x';
      close.setAttribute('aria-hidden', 'true');
      close.textContent = '×';
      chip.append(icon, label, close);
      chip.addEventListener('click', () => {
        state.selectedDamageItems.delete(id);
        renderDamageGrid();
        renderItemCountersBuild();
        saveSelection();
      });
      el.icSelectedChips.appendChild(chip);
    }
  }

  function renderDamageGrid() {
    if (!el.icPhysicalGrid || !el.icMagicGrid || !el.icDefenseGrid) return;
    const phys = state.damageItems.filter((i) => i.category === 'physical');
    const mag = state.damageItems.filter((i) => i.category === 'magic');
    const def = state.damageItems.filter((i) => i.category === 'defense');
    const q = norm(state.searchQuery);

    const matchesQuery = (id) => {
      if (!q) return true;
      const it = state.damageItemById[id];
      if (!it) return false;
      const hay = norm(`${it.name_es || ''} ${it.name_en || ''}`);
      return hay.includes(q);
    };

    const applyCountsAndFilter = () => {
      const cPhys = phys.filter((i) => state.selectedDamageItems.has(i.id)).length;
      const cMag = mag.filter((i) => state.selectedDamageItems.has(i.id)).length;
      const cDef = def.filter((i) => state.selectedDamageItems.has(i.id)).length;
      const cAll = cPhys + cMag + cDef;

      if (el.icPhysCount) el.icPhysCount.textContent = `${cPhys} seleccionado${cPhys === 1 ? '' : 's'}`;
      if (el.icMagicCount) el.icMagicCount.textContent = `${cMag} seleccionado${cMag === 1 ? '' : 's'}`;
      if (el.icDefCount) el.icDefCount.textContent = `${cDef} seleccionado${cDef === 1 ? '' : 's'}`;

      if (el.icTabTotalPhys) el.icTabTotalPhys.textContent = String(phys.length);
      if (el.icTabTotalMagic) el.icTabTotalMagic.textContent = String(mag.length);
      if (el.icTabTotalDef) el.icTabTotalDef.textContent = String(def.length);
      if (el.icTabTotalAll) el.icTabTotalAll.textContent = String(phys.length + mag.length + def.length);

      const syncTabBadge = (node, count) => {
        if (!node) return;
        node.textContent = String(count);
        node.hidden = count === 0;
      };
      syncTabBadge(el.icTabSelPhys, cPhys);
      syncTabBadge(el.icTabSelMagic, cMag);
      syncTabBadge(el.icTabSelDef, cDef);
      syncTabBadge(el.icTabSelAll, cAll);

      if (el.icSearchClear) el.icSearchClear.hidden = !state.searchQuery;

      const syncGrid = (grid) => {
        let visible = 0;
        for (const btn of grid.children) {
          const sel = state.selectedDamageItems.has(btn.dataset.id);
          const show = matchesQuery(btn.dataset.id);
          btn.hidden = !show;
          if (show) visible++;
          btn.classList.toggle('selected', sel);
          btn.setAttribute('aria-pressed', sel ? 'true' : 'false');
        }
        return visible;
      };
      const vPhys = syncGrid(el.icPhysicalGrid);
      const vMag = syncGrid(el.icMagicGrid);
      const vDef = syncGrid(el.icDefenseGrid);

      if (el.icCatTabs) {
        if (q) el.icCatTabs.dataset.searching = 'true';
        else delete el.icCatTabs.dataset.searching;
      }
      if (el.icPickerCard) {
        el.icPickerCard.dataset.tab = state.activeTab;
        el.icPickerCard.dataset.showHeads = (state.activeTab === 'all' || !!q) ? 'true' : 'false';
      }

      if (q) {
        if (el.icPhysGroup) el.icPhysGroup.hidden = vPhys === 0;
        if (el.icMagicGroup) el.icMagicGroup.hidden = vMag === 0;
        if (el.icDefenseGroup) el.icDefenseGroup.hidden = vDef === 0;
      } else {
        const showAll = state.activeTab === 'all';
        if (el.icPhysGroup) el.icPhysGroup.hidden = !(showAll || state.activeTab === 'physical');
        if (el.icMagicGroup) el.icMagicGroup.hidden = !(showAll || state.activeTab === 'magic');
        if (el.icDefenseGroup) el.icDefenseGroup.hidden = !(showAll || state.activeTab === 'defense');
      }

      if (el.icSearchEmpty) el.icSearchEmpty.hidden = !q || (vPhys + vMag + vDef > 0);
      renderSelectedTray();
    };

    const sameOrder = (grid, list) => grid.children.length === list.length && list.every((it, idx) => grid.children[idx].dataset.id === it.id);
    if (sameOrder(el.icPhysicalGrid, phys) && sameOrder(el.icMagicGrid, mag) && sameOrder(el.icDefenseGrid, def)) {
      applyCountsAndFilter();
      return;
    }

    el.icPhysicalGrid.innerHTML = '';
    el.icMagicGrid.innerHTML = '';
    el.icDefenseGrid.innerHTML = '';
    const makeCard = (item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ic-item' + (state.selectedDamageItems.has(item.id) ? ' selected' : '');
      btn.dataset.id = item.id;
      btn.setAttribute('aria-pressed', state.selectedDamageItems.has(item.id) ? 'true' : 'false');
      btn.title = `${item.name_es} · ${item.name_en}${item.why ? ' — ' + item.why : ''}`;
      const check = document.createElement('span');
      check.className = 'ic-check';
      check.textContent = '✓';
      const icon = icMakeIcon(item);
      const name = document.createElement('span');
      name.className = 'ic-name';
      const nameEs = document.createElement('span');
      nameEs.className = 'ic-name-es';
      nameEs.textContent = item.name_es;
      const nameEn = document.createElement('span');
      nameEn.className = 'ic-name-en';
      nameEn.textContent = item.name_en;
      name.append(nameEs, nameEn);
      btn.append(check, icon, name);
      btn.addEventListener('click', () => {
        if (state.selectedDamageItems.has(item.id)) state.selectedDamageItems.delete(item.id);
        else state.selectedDamageItems.add(item.id);
        renderDamageGrid();
        renderItemCountersBuild();
        saveSelection();
      });
      return btn;
    };
    for (const item of phys) el.icPhysicalGrid.appendChild(makeCard(item));
    for (const item of mag) el.icMagicGrid.appendChild(makeCard(item));
    for (const item of def) el.icDefenseGrid.appendChild(makeCard(item));
    applyCountsAndFilter();
  }

  function getItemCounterContext() {
    const mode = state.mode;
    const semiTank = mode === 'tank' && !!state.icSemiTank;
    const hasSelfSustain = state.icSelfSustain !== null ? !!state.icSelfSustain : (mode === 'support');
    const isRangedSupport = mode === 'support';
    return { mode, semiTank, hasSelfSustain, isRangedSupport };
  }

  function pickItemCounterBoots(selected, explicitBootScores, ctx) {
    if (!selected.length) return null;
    const sample = selected.filter((d) => !d.tactical_only);
    const physCount = sample.filter((d) => d.category === 'physical').length;
    const magicCount = sample.filter((d) => d.category === 'magic' || (d.category === 'defense' && (d.tags || []).includes('sustained_magic'))).length;

    const candidates = [];
    const addCand = (id, score, reason) => {
      const def = state.itemById[id];
      if (!def || def.category !== 'Movement') return;
      candidates.push({ id, def, score, reason });
    };

    const warriorExp = explicitBootScores.get('warrior-boots')?.score || 0;
    const toughExp = explicitBootScores.get('tough-boots')?.score || 0;
    const rapidExp = explicitBootScores.get('rapid-boots')?.score || 0;

    if (physCount === 0 && magicCount === 0 && warriorExp === 0 && toughExp === 0 && rapidExp === 0) {
      const fallbackId = ctx.isRangedSupport ? 'magic-boots' : 'tough-boots';
      const fallbackDef = state.itemById[fallbackId] || state.itemById['tough-boots'] || state.itemById['warrior-boots'];
      if (!fallbackDef) return null;
      return {
        def: fallbackDef,
        score: 0,
        reason: fallbackId === 'magic-boots'
          ? '+10% enfriamiento y movilidad segura para Soporte ante ítems tácticos o defensivos'
          : 'Defensa mágica y -25% duración de CC como opción segura ante ítems tácticos o defensivos',
        covered: [],
        altBoots: [],
      };
    }

    const warriorScore = physCount * 2 + warriorExp * 1.5 + (ctx.mode === 'tank' && physCount > magicCount ? 1 : 0);
    const toughScore = magicCount * 2.2 + toughExp * 2 + (physCount === magicCount && physCount > 0 ? 0.5 : 0);
    addCand(
      'warrior-boots',
      warriorScore,
      `Armadura acumulada frente a ${physCount} ítem${physCount === 1 ? '' : 's'} físico${physCount === 1 ? '' : 's'}`
    );

    let toughReason = 'Defensa mágica y -25% duración de control/ralentización';
    if (toughExp > 0) {
      const names = [...(explicitBootScores.get('tough-boots')?.covers || [])]
        .map((id) => state.damageItemById[id]?.name_es)
        .filter(Boolean);
      toughReason = `Defensa mágica y -25% duración de control/ralentización${names.length ? ` contra ${names.join(', ')}` : ''}`;
    } else if (magicCount > physCount) {
      toughReason = `Defensa mágica frente a ${magicCount} ítem${magicCount === 1 ? '' : 's'} mágico${magicCount === 1 ? '' : 's'} y -25% duración de CC`;
    } else if (physCount === magicCount && physCount > 0) {
      toughReason = 'Daño mixto equilibrado: defensa mágica y -25% duración de CC';
    }
    addCand('tough-boots', toughScore, toughReason);

    if (rapidExp > 0) {
      const rapidNames = [...(explicitBootScores.get('rapid-boots')?.covers || [])]
        .map((id) => state.damageItemById[id]?.name_es)
        .filter(Boolean);
      addCand(
        'rapid-boots',
        rapidExp * 2.5,
        `-35% duración de ralentización${rapidNames.length ? ` contra ${rapidNames.join(', ')}` : ''}`
      );
    }

    if (ctx.isRangedSupport) {
      addCand('magic-boots', 2.5, '+10% enfriamiento y movilidad segura para Soporte');
    }

    candidates.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const expDiff = (explicitBootScores.get(b.id)?.score || 0) - (explicitBootScores.get(a.id)?.score || 0);
      if (expDiff !== 0) return expDiff;
      return (a.def.cost || 0) - (b.def.cost || 0);
    });

    const winner = candidates[0];
    if (!winner) return null;
    const covered = [...(explicitBootScores.get(winner.id)?.covers || [])]
      .map((id) => state.damageItemById[id])
      .filter(Boolean);

    const altBoots = [...explicitBootScores.entries()]
      .filter(([id, rec]) => id !== winner.id && rec.score > 0 && state.itemById[id])
      .map(([id, rec]) => ({
        def: state.itemById[id],
        score: rec.score,
        covered: [...rec.covers].map((cid) => state.damageItemById[cid]).filter(Boolean),
      }));

    return {
      def: winner.def,
      score: Math.round(winner.score * 10) / 10,
      reason: winner.reason,
      covered,
      altBoots,
    };
  }

  function magicDefTieBreak(a, b, hasSustainedMagic) {
    if ((a.def.id === 'athenas-shield' && b.def.id === 'radiant-armor') ||
        (a.def.id === 'radiant-armor' && b.def.id === 'athenas-shield')) {
      const pref = hasSustainedMagic ? 'radiant-armor' : 'athenas-shield';
      if (a.def.id === pref) return -1;
      if (b.def.id === pref) return 1;
    }
    return 0;
  }

  function orderItemCountersBuild(selectedRows, selected) {
    const hasSustainedMagic = (selected || []).some((d) => (d.tags || []).includes('sustained_magic'));
    const maxScore = selectedRows.length ? Math.max(...selectedRows.map((r) => r.score)) : 0;
    const bucket1Ids = selectedRows.filter(
      (r) => !['immortality', 'winter-crown', 'guardian-helmet', 'queens-wings', 'oracle'].includes(r.def.id)
    );
    const maxBucket1Score = bucket1Ids.length ? Math.max(...bucket1Ids.map((r) => r.rankScore)) : -Infinity;

    const withBucket = selectedRows.map((row) => {
      const id = row.def.id;
      let bucket = 1;
      if (id === 'immortality' || id === 'winter-crown') bucket = 3;
      else if (id === 'queens-wings' || id === 'oracle') bucket = 2;
      else if (id === 'guardian-helmet') bucket = (maxBucket1Score === -Infinity || row.rankScore > maxBucket1Score || row.score >= 5) ? 1 : 2;
      else if (maxScore >= 5 && row.score <= 2) bucket = 2;
      else if (row.score === 1 && row.covered.every((d) => d.tactical_only)) bucket = 2;
      return { ...row, bucket };
    });

    withBucket.sort((a, b) => {
      if (a.bucket !== b.bucket) return a.bucket - b.bucket;
      if (b.rankScore !== a.rankScore) return b.rankScore - a.rankScore;
      if (b.coverCount !== a.coverCount) return b.coverCount - a.coverCount;
      const mdTie = magicDefTieBreak(a, b, hasSustainedMagic);
      if (mdTie !== 0) return mdTie;
      return (a.def.cost || 0) - (b.def.cost || 0);
    });

    return withBucket.map((row, idx) => {
      const slotNum = idx + 2; // slot 1 = Botas
      let phase = 'Mid';
      if (row.bucket === 3) phase = 'Late';
      else if (slotNum === 2) phase = row.bucket === 2 ? 'Mid' : 'Early';
      else if (slotNum <= 4) phase = 'Mid';
      else phase = 'Late';
      return { ...row, slotNum, phase };
    });
  }

  function icCounterReason(dmgItem, defId) {
    if (!dmgItem) return '';
    const r = dmgItem.reasons || {};
    if (r[defId]) return r[defId];
    if (defId === 'glowing-wand' && r['dominance-ice']) return r['dominance-ice'];
    return dmgItem.why || dmgItem.note || '';
  }

  function pickItemCounterBlessing(selected, ctx) {
    if (!selected.length) return null;
    const pick = (id, reason) => {
      const def = state.itemById[id];
      return def ? { def, reason } : null;
    };

    const physCount = selected.filter((d) => d.category === 'physical' && !d.tactical_only).length;
    const magicCount = selected.filter((d) => d.category === 'magic' && !d.tactical_only).length;

    if (ctx.mode === 'support' && ctx.hasSelfSustain) {
      return pick('favor', 'Potencia tus curaciones y escudos (+400 HP cada 15s) para sostener al equipo.');
    }
    if (physCount >= 2 && magicCount >= 2) {
      return pick('encourage', '+20 DEF Híbrida para todo tu equipo en peleas grupales frente a daño físico y mágico combinado.');
    }

    const reachOrBurstIds = new Set(['malefic-gun', 'holy-crystal', 'lightning-truncheon', 'wishing-lantern', 'ice-queen-wand']);
    if (selected.some((d) => reachOrBurstIds.has(d.id))) {
      return pick('conceal', 'Camuflaje y +40% Vel. Mov. para cerrar distancia rápido ante ítems de alcance o ráfaga.');
    }

    const sustainTags = new Set(['sustained_phys', 'sustained_magic', 'spell_vamp', 'lifesteal', 'heal']);
    if ((physCount > 0 && magicCount > 0) || selected.some((d) => (d.tags || []).some((t) => sustainTags.has(t)))) {
      return pick('encourage', '+20 DEF Híbrida para todo tu equipo en peleas largas contra daño mixto o sostenido.');
    }

    return pick('conceal', 'Iniciación rápida y reposicionamiento para sorprender al portador enemigo.');
  }

  function computeItemCountersBuild() {
    const ctx = getItemCounterContext();
    const selected = [...state.selectedDamageItems].map((id) => state.damageItemById[id]).filter(Boolean);
    const scores = new Map();
    const explicitBootScores = new Map();
    const tactical = [];
    const filterNotes = [];

    for (const dmg of selected) {
      const counters = dmg.counters || {};
      const entries = Object.entries(counters);
      const isTactical = !!dmg.tactical_only || entries.length === 0;
      if (isTactical) {
        tactical.push({
          id: dmg.id,
          name_es: dmg.name_es,
          name_en: dmg.name_en,
          note: dmg.note || dmg.why || 'Sin counter de defensa directo; juega alrededor de su ventana.',
        });
      }
      for (const [defId, weight] of entries) {
        const def = state.itemById[defId];
        if (!def) continue;
        const targetMap = def.category === 'Movement' ? explicitBootScores : scores;
        if (!targetMap.has(defId)) targetMap.set(defId, { score: 0, covers: new Set() });
        const rec = targetMap.get(defId);
        rec.score += Number(weight) || 0;
        rec.covers.add(dmg.id);
      }
    }

    // 1. Armadura de Cuchillas: omitir en Soporte a distancia o cuando no hay críticos rivales
    const hasCritItem = selected.some((d) => (d.tags || []).includes('crit'));
    const hasGoldenStaff = state.selectedDamageItems.has('golden-staff');
    const hasPhysSkillOrPen = selected.some((d) => (d.tags || []).some((t) => t === 'flat_pen_phys' || t === 'burst_phys' || t === 'sustained_phys'));
    const chastiseScore = scores.get('chastise-pauldron')?.score || 0;
    const bladeScore = scores.get('blade-armor')?.score || 0;
    if (ctx.isRangedSupport && scores.has('blade-armor')) {
      scores.delete('blade-armor');
      filterNotes.push('Armadura de Cuchillas omitida en Soporte a distancia (requiere recibir básicos en primera línea y no aporta HP).');
    } else if (!hasCritItem && bladeScore > 0) {
      if (hasGoldenStaff) {
        scores.delete('blade-armor');
        filterNotes.push('Armadura de Cuchillas omitida (sin críticos rivales; Bastón Dorado anula su pasiva anticrítico).');
      } else if (bladeScore <= 2 && (hasPhysSkillOrPen || chastiseScore >= 2)) {
        scores.delete('blade-armor');
        filterNotes.push('Armadura de Cuchillas omitida (sin críticos rivales; el daño enemigo proviene de habilidades o Vel. Ataque).');
      }
    }

    // 2. Filtro Alas de la Reina (solo Semitanques)
    if (scores.has('queens-wings') && !ctx.semiTank) {
      scores.delete('queens-wings');
      filterNotes.push('Alas de la Reina omitida (solo Semitanques).');
    }

    // 3. Filtro Oráculo (solo si tienes curación o escudo propio)
    if (scores.has('oracle') && !ctx.hasSelfSustain) {
      scores.delete('oracle');
      filterNotes.push('Oráculo omitido (solo si tienes curación o escudo propio).');
    }

    // 4. Modo Soporte a distancia: sustituir Hielo de Dominio por Varita Resplandeciente cuando aplica
    if (ctx.isRangedSupport && scores.has('dominance-ice') && state.itemById['glowing-wand']) {
      const diRec = scores.get('dominance-ice');
      const coveredItems = [...diRec.covers].map((id) => state.damageItemById[id]).filter(Boolean);
      const hasHealOrShield = coveredItems.some((d) => (d.tags || []).some((t) => t === 'lifesteal' || t === 'spell_vamp' || t === 'shield' || t === 'heal'));
      const pureAsCount = coveredItems.filter(
        (d) => (d.tags || []).includes('attack_speed') && !(d.tags || []).some((t) => t === 'lifesteal' || t === 'spell_vamp' || t === 'shield' || t === 'heal')
      ).length;
      const pureAsMajority = coveredItems.length > 0 && pureAsCount > coveredItems.length / 2;
      if (hasHealOrShield && !pureAsMajority) {
        if (!scores.has('glowing-wand')) scores.set('glowing-wand', { score: 0, covers: new Set() });
        const gwRec = scores.get('glowing-wand');
        for (const dmgId of diRec.covers) {
          if (!gwRec.covers.has(dmgId)) {
            gwRec.covers.add(dmgId);
            gwRec.score += Number(state.damageItemById[dmgId]?.counters?.['dominance-ice']) || 0;
          }
        }
        scores.delete('dominance-ice');
        filterNotes.push('Hielo de Dominio sustituido por Varita Resplandeciente (Lifebane seguro a distancia en Soporte).');
      }
    }

    // 5. Máximo 1 Lifebane
    if (scores.has('dominance-ice') && scores.has('glowing-wand')) {
      const diScore = scores.get('dominance-ice').score;
      const gwScore = scores.get('glowing-wand').score;
      if (ctx.isRangedSupport || gwScore > diScore) {
        scores.delete('dominance-ice');
        filterNotes.push('Se mantiene un solo ítem Lifebane (Varita Resplandeciente).');
      } else {
        scores.delete('glowing-wand');
        filterNotes.push('Se mantiene un solo ítem Lifebane (Hielo de Dominio).');
      }
    }

    // 6. Evitar doble defensa mágica redundante
    const demotedIds = new Set();
    const hasSustainedMagic = selected.some((d) => (d.tags || []).includes('sustained_magic'));
    const hasBurstMagic = selected.some((d) => (d.tags || []).some((t) => t === 'burst_magic' || t === 'high_magic'));
    const athenaScore = scores.get('athenas-shield')?.score || 0;
    const radiantScore = scores.get('radiant-armor')?.score || 0;
    if (!hasSustainedMagic && athenaScore >= 5 && radiantScore > 0 && radiantScore <= 2) {
      demotedIds.add('radiant-armor');
      filterNotes.push('Armadura Radiante pasada a otras opciones (sin daño mágico sostenido; basta Escudo de Atenea).');
    }
    if (!hasBurstMagic && radiantScore >= 6 && athenaScore > 0 && athenaScore <= 2) {
      demotedIds.add('athenas-shield');
      filterNotes.push('Escudo de Atenea pasado a otras opciones (daño mágico sostenido; domina Armadura Radiante).');
    }

    const allRows = [...scores.entries()].map(([defId, rec]) => {
      const def = state.itemById[defId];
      const covered = [...rec.covers].map((id) => state.damageItemById[id]).filter(Boolean);
      return {
        def,
        score: rec.score,
        rankScore: rec.score,
        coverCount: rec.covers.size,
        covered,
      };
    });

    const isFullDefense = (def) => def && def.category === 'Defense' && def.full_defense;
    const isSlotEligible = (def) => isFullDefense(def) || (ctx.isRangedSupport && def && (def.id === 'glowing-wand' || def.id === 'winter-crown'));

    const eligibleRows = allRows.filter((r) => isSlotEligible(r.def));
    eligibleRows.sort((a, b) => {
      if (b.rankScore !== a.rankScore) return b.rankScore - a.rankScore;
      if (b.coverCount !== a.coverCount) return b.coverCount - a.coverCount;
      const mdTie = magicDefTieBreak(a, b, hasSustainedMagic);
      if (mdTie !== 0) return mdTie;
      return (a.def.cost || 0) - (b.def.cost || 0);
    });

    // 7. Separar degradados y ruido marginal hacia Otras opciones
    const demotedRows = eligibleRows.filter((r) => demotedIds.has(r.def.id));
    let activeRows = eligibleRows.filter((r) => !demotedIds.has(r.def.id));
    if (activeRows.length > 0) {
      const maxActiveScore = activeRows[0].score;
      const strongCount = activeRows.filter((r) => r.score >= 2).length;
      if (maxActiveScore >= 5 && strongCount >= 3) {
        const noise = activeRows.filter((r) => r.score === 1 && r.coverCount === 1);
        if (noise.length) {
          demotedRows.push(...noise);
          activeRows = activeRows.filter((r) => !(r.score === 1 && r.coverCount === 1));
        }
      }
    }

    const selectedRows = activeRows.slice(0, 5);
    const overflowRows = [...activeRows.slice(5), ...demotedRows].slice(0, 4);
    const orderedRows = orderItemCountersBuild(selectedRows, selected);

    const specialRows = allRows.filter((r) => !isSlotEligible(r.def));
    specialRows.sort((a, b) => {
      if (b.rankScore !== a.rankScore) return b.rankScore - a.rankScore;
      return (a.def.cost || 0) - (b.def.cost || 0);
    });

    const bootRow = pickItemCounterBoots(selected, explicitBootScores, ctx);
    const blessingRow = pickItemCounterBlessing(selected, ctx);
    const totalGold = (bootRow ? (bootRow.def.cost || 0) : 0) + orderedRows.reduce((sum, r) => sum + (r.def.cost || 0), 0);

    return { selected, ctx, bootRow, blessingRow, rows: orderedRows, overflowRows, specialRows, tactical, filterNotes, totalGold };
  }

  function icConditionLabel(defId, ctx) {
    if (defId === 'oracle') return 'Curación/Escudo';
    if (defId === 'queens-wings') return 'Semitanque';
    if (defId === 'glowing-wand' && ctx?.isRangedSupport) return 'Lifebane a distancia';
    if (defId === 'winter-crown' && ctx?.isRangedSupport) return 'Supervivencia';
    return '';
  }

  function focusDetailSlot(slotNum) {
    if (!el.icBuildList || !el.icBuildList.querySelector) return;
    const target = el.icBuildList.querySelector(`.ic-def-card[data-slot="${slotNum}"]`);
    if (!target) return;
    if (target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    target.classList.remove('highlight');
    void target.offsetWidth;
    target.classList.add('highlight');
    setTimeout(() => target.classList.remove('highlight'), 1100);
  }

  function renderBuildStrip(bootRow, blessingRow, rows) {
    if (!el.icBuildStrip) return;
    el.icBuildStrip.innerHTML = '';

    for (let slotNum = 1; slotNum <= 6; slotNum++) {
      let item = null;
      let phase = '';
      if (slotNum === 1 && bootRow) {
        item = bootRow.def;
        phase = 'early';
      } else if (slotNum >= 2) {
        const match = rows.find((r) => r.slotNum === slotNum);
        if (match) {
          item = match.def;
          phase = match.phase.toLowerCase();
        }
      }

      if (!item) {
        const empty = document.createElement('div');
        empty.className = 'ic-strip-slot empty';
        const num = document.createElement('span');
        num.className = 'ic-strip-num';
        num.textContent = String(slotNum);
        const label = document.createElement('span');
        label.className = 'ic-strip-empty-lbl';
        label.textContent = slotNum === 1 ? 'Botas' : 'Libre';
        empty.append(num, label);
        el.icBuildStrip.appendChild(empty);
        continue;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ic-strip-slot filled phase-${phase}`;
      btn.title = `Slot ${slotNum}: ${item.name_es} (${gold(item.cost)} oro) — ver detalle`;
      btn.setAttribute('aria-label', `Ver detalle del slot ${slotNum}: ${item.name_es}`);
      btn.addEventListener('click', () => focusDetailSlot(slotNum));

      const iconWrap = document.createElement('div');
      iconWrap.className = 'ic-strip-icon-wrap';
      const icon = makeItemIcon(item, 'icon-strip');
      iconWrap.appendChild(icon);

      const num = document.createElement('span');
      num.className = 'ic-strip-slot-idx';
      num.textContent = String(slotNum);
      iconWrap.appendChild(num);

      if (slotNum === 1 && blessingRow && blessingRow.def) {
        const bBadge = makeItemIcon(blessingRow.def, 'ic-strip-bless');
        bBadge.title = `Bendición Roam: ${blessingRow.def.name_es}`;
        iconWrap.appendChild(bBadge);
      }

      const name = document.createElement('span');
      name.className = 'ic-strip-name';
      name.textContent = item.name_es;

      const cost = document.createElement('span');
      cost.className = 'ic-strip-cost';
      cost.textContent = gold(item.cost);

      btn.append(iconWrap, name, cost);
      el.icBuildStrip.appendChild(btn);
    }
  }

  function renderItemCountersBuild() {
    if (!el.icBuildList) return;
    const { selected, ctx, bootRow, blessingRow, rows, overflowRows, specialRows, tactical, filterNotes, totalGold } = computeItemCountersBuild();

    const slotTotal = (bootRow ? 1 : 0) + rows.length;
    if (el.icSelectedCount) el.icSelectedCount.textContent = `${selected.length} seleccionado${selected.length === 1 ? '' : 's'}`;
    if (el.icTotalGold) el.icTotalGold.innerHTML = `${gold(totalGold)} <span>oro</span>`;
    if (el.icBuildSub) {
      el.icBuildSub.textContent = selected.length
        ? `Botas + ${rows.length} ítem${rows.length === 1 ? '' : 's'} (${slotTotal}/6 slots) · orden de compra`
        : 'Selecciona ítems enemigos para ver counters automáticos';
    }
    if (el.icMobileBar) {
      state.lastSelCount = selected.length;
      state.lastSlotTotal = slotTotal;
      state.lastTotalGold = totalGold;
      el.icMobileBar.hidden = selected.length === 0 || !!state.buildInView;
      if (el.icMobileBarCount) {
        el.icMobileBarCount.textContent = `${selected.length} ítem${selected.length === 1 ? '' : 's'} · ${slotTotal}/6 slots`;
      }
      if (el.icMobileBarGold) {
        el.icMobileBarGold.textContent = `${gold(totalGold)} oro`;
      }
    }

    // Barra de contexto (rol + toggles rápidos)
    if (el.icContextBar) {
      el.icContextBar.innerHTML = '';
      const modePill = document.createElement('span');
      modePill.className = 'ic-ctx-pill mode';
      modePill.textContent = ctx.mode === 'tank' ? '🛡️ Tanque' : '✨ Soporte';
      el.icContextBar.appendChild(modePill);

      if (ctx.mode === 'tank') {
        const semiBtn = document.createElement('button');
        semiBtn.type = 'button';
        semiBtn.className = 'ic-toggle-chip' + (state.icSemiTank ? ' active' : '');
        semiBtn.setAttribute('aria-pressed', state.icSemiTank ? 'true' : 'false');
        semiBtn.textContent = 'Semitanque';
        semiBtn.title = 'Habilitar Alas de la Reina para tanques de combate o híbridos';
        semiBtn.addEventListener('click', () => {
          state.icSemiTank = !state.icSemiTank;
          saveSelection();
          renderItemCountersBuild();
        });
        el.icContextBar.appendChild(semiBtn);
      }

      const sustainActive = ctx.hasSelfSustain;
      const sustainBtn = document.createElement('button');
      sustainBtn.type = 'button';
      sustainBtn.className = 'ic-toggle-chip' + (sustainActive ? ' active' : '');
      sustainBtn.setAttribute('aria-pressed', sustainActive ? 'true' : 'false');
      sustainBtn.textContent = 'Me curo / escudo';
      sustainBtn.title = 'Habilitar Oráculo cuando tu héroe tiene curación o escudo propio';
      sustainBtn.addEventListener('click', () => {
        const cur = state.icSelfSustain !== null ? !!state.icSelfSustain : (state.mode === 'support');
        state.icSelfSustain = !cur;
        saveSelection();
        renderItemCountersBuild();
      });
      el.icContextBar.appendChild(sustainBtn);

      if (ctx.isRangedSupport) {
        const rangedPill = document.createElement('span');
        rangedPill.className = 'ic-ctx-pill tag';
        rangedPill.textContent = 'Soporte a distancia';
        el.icContextBar.appendChild(rangedPill);
      }
    }

    // Notas de filtros
    if (el.icFilterNote) {
      if (filterNotes.length) {
        el.icFilterNote.hidden = false;
        el.icFilterNote.textContent = filterNotes.join(' · ');
      } else {
        el.icFilterNote.hidden = true;
        el.icFilterNote.textContent = '';
      }
    }

    // Barra visual de 6 slots
    renderBuildStrip(bootRow, blessingRow, rows);

    el.icBuildList.innerHTML = '';
    if (!selected.length) {
      const empty = document.createElement('div');
      empty.className = 'ic-empty';
      const msg = document.createElement('div');
      msg.textContent = 'Elige ítems de daño físico, mágico o defensa rival para generar una build counter automática con orden de compra y motivos.';
      empty.appendChild(msg);

      const presetRow = document.createElement('div');
      presetRow.className = 'ic-preset-row';
      const presetLbl = document.createElement('span');
      presetLbl.className = 'ic-preset-lbl';
      presetLbl.textContent = 'Probar ejemplo:';
      presetRow.appendChild(presetLbl);
      for (const preset of PRESETS) {
        const pBtn = document.createElement('button');
        pBtn.type = 'button';
        pBtn.className = 'ic-preset-btn';
        pBtn.textContent = preset.label;
        pBtn.addEventListener('click', () => {
          state.selectedDamageItems = new Set(preset.items.filter((id) => !!state.damageItemById[id]));
          renderDamageGrid();
          renderItemCountersBuild();
          saveSelection();
        });
        presetRow.appendChild(pBtn);
      }
      empty.appendChild(presetRow);
      el.icBuildList.appendChild(empty);
    } else {
      // Slot 1: Botas automáticas + Bendición Roam
      if (bootRow) {
        const card = document.createElement('div');
        card.className = 'ic-def-card ic-boot-card phase-early';
        card.dataset.slot = '1';

        const rank = document.createElement('div');
        rank.className = 'ic-def-rank';
        rank.textContent = '1';

        const icon = icMakeIcon(bootRow.def);

        const main = document.createElement('div');
        main.className = 'ic-def-main';

        const name = document.createElement('div');
        name.className = 'ic-def-name';
        name.innerHTML = itemLabel(bootRow.def);

        const meta = document.createElement('div');
        meta.className = 'ic-def-meta';
        const phaseTag = document.createElement('span');
        phaseTag.className = 'phase-tag phase-early';
        phaseTag.textContent = 'Early';
        const costTag = document.createElement('span');
        costTag.className = 'item-cost';
        costTag.textContent = `${gold(bootRow.def.cost)} oro`;
        const autoTag = document.createElement('span');
        autoTag.className = 'ic-cond ic-cond-boot';
        autoTag.textContent = 'Botas automáticas';
        meta.append(phaseTag, costTag, autoTag);

        const why = document.createElement('div');
        why.className = 'ic-def-why';
        const p = document.createElement('div');
        p.className = 'ic-why-line';
        p.textContent = bootRow.reason;
        why.appendChild(p);
        if (bootRow.covered && bootRow.covered.length) {
          for (const d of bootRow.covered) {
            const text = icCounterReason(d, bootRow.def.id);
            if (!text) continue;
            const bLine = document.createElement('div');
            bLine.className = 'ic-why-line';
            bLine.innerHTML = `<strong>${escapeHtml(d.name_es)}:</strong> ${escapeHtml(text)}`;
            why.appendChild(bLine);
          }
        }
        if (bootRow.altBoots && bootRow.altBoots.length) {
          const altLine = document.createElement('div');
          altLine.className = 'ic-why-line ic-boot-alt';
          altLine.textContent = `Alternativa situacional: ${bootRow.altBoots.map((a) => `${a.def.name_es} (${gold(a.def.cost)} oro)`).join(', ')}`;
          why.appendChild(altLine);
        }

        main.append(name, meta, why);

        const badge = document.createElement('div');
        badge.className = 'ic-def-score ic-boot-badge';
        badge.textContent = 'Slot 1';

        card.append(rank, icon, main, badge);

        if (blessingRow && blessingRow.def) {
          const bRow = document.createElement('div');
          bRow.className = 'ic-blessing-row';
          const bTop = document.createElement('div');
          bTop.className = 'ic-blessing-top';
          const bLabel = document.createElement('span');
          bLabel.className = 'blessing-label';
          bLabel.textContent = 'Bendición Roam';
          const bIcon = makeItemIcon(blessingRow.def, 'icon-blessing');
          const bName = document.createElement('span');
          bName.className = 'ic-blessing-name';
          bName.innerHTML = itemLabel(blessingRow.def);
          const bCost = document.createElement('span');
          bCost.className = 'blessing-cost';
          bCost.textContent = `${gold(blessingRow.def.cost)} oro`;
          bTop.append(bLabel, bIcon, bName, bCost);
          const bWhy = document.createElement('div');
          bWhy.className = 'ic-blessing-why';
          bWhy.textContent = blessingRow.reason;
          bRow.append(bTop, bWhy);
          card.appendChild(bRow);
        }

        el.icBuildList.appendChild(card);
      }

      if (!rows.length && !specialRows.length) {
        const empty = document.createElement('div');
        empty.className = 'ic-empty';
        empty.textContent = 'Los ítems seleccionados no tienen counter directo por defensa. Revisa los avisos tácticos.';
        el.icBuildList.appendChild(empty);
      }

      const renderDefCard = (row) => {
        const phaseLower = row.phase.toLowerCase();
        const card = document.createElement('div');
        card.className = `ic-def-card phase-${phaseLower}`;
        card.dataset.slot = String(row.slotNum);

        const rank = document.createElement('div');
        rank.className = 'ic-def-rank';
        rank.textContent = String(row.slotNum);

        const icon = icMakeIcon(row.def);

        const main = document.createElement('div');
        main.className = 'ic-def-main';
        const name = document.createElement('div');
        name.className = 'ic-def-name';
        name.innerHTML = itemLabel(row.def);

        const cond = icConditionLabel(row.def.id, ctx);
        if (cond) {
          const badge = document.createElement('span');
          badge.className = 'ic-cond';
          badge.textContent = cond;
          name.appendChild(document.createTextNode(' '));
          name.appendChild(badge);
        }

        const meta = document.createElement('div');
        meta.className = 'ic-def-meta';
        const phaseTag = document.createElement('span');
        phaseTag.className = `phase-tag phase-${phaseLower}`;
        phaseTag.textContent = row.phase;
        const costTag = document.createElement('span');
        costTag.className = 'item-cost';
        costTag.textContent = `${gold(row.def.cost)} oro`;
        meta.append(phaseTag, costTag);

        const coverChips = document.createElement('div');
        coverChips.className = 'ic-cover-chips';
        const coverCount = document.createElement('span');
        coverCount.className = 'ic-cover-lbl';
        coverCount.textContent = `Cubre ${row.coverCount}:`;
        coverChips.appendChild(coverCount);
        for (const d of row.covered) {
          const chip = document.createElement('span');
          const chipCat = d.category === 'magic' ? 'magic' : d.category === 'defense' ? 'def' : 'phys';
          chip.className = `ic-cover-chip ${chipCat}`;
          chip.textContent = d.name_es;
          coverChips.appendChild(chip);
        }

        const whyWrap = document.createElement('div');
        whyWrap.className = 'ic-def-why';
        const lines = row.covered.map((d) => ({ name: d.name_es, text: icCounterReason(d, row.def.id) })).filter((x) => x.text);
        if (lines.length) {
          for (const ln of lines) {
            const p = document.createElement('div');
            p.className = 'ic-why-line';
            p.innerHTML = `<strong>${escapeHtml(ln.name)}:</strong> ${escapeHtml(ln.text)}`;
            whyWrap.appendChild(p);
          }
        } else {
          whyWrap.textContent = 'Defensa recomendada por cobertura compartida.';
        }

        main.append(name, meta, coverChips, whyWrap);

        const score = document.createElement('div');
        score.className = 'ic-def-score';
        score.textContent = `Puntaje ${row.score}`;

        card.append(rank, icon, main, score);
        return card;
      };

      rows.forEach((row) => el.icBuildList.appendChild(renderDefCard(row)));

      if (specialRows.length) {
        const sep = document.createElement('div');
        sep.className = 'ic-boot-sep';
        sep.innerHTML = '<span class="ic-boot-title">Sugerencia especial</span><span class="muted small">(no ocupa slot de defensa)</span>';
        el.icBuildList.appendChild(sep);
        for (const row of specialRows) {
          const line = document.createElement('div');
          line.className = 'ic-boot-row';
          const icon = makeItemIcon(row.def, 'icon-mini');
          const body = document.createElement('div');
          body.className = 'ic-boot-body';
          const coverNames = row.covered.map((d) => d.name_es).join(', ');
          const specReasons = row.covered
            .map((d) => ({ name: d.name_es, text: icCounterReason(d, row.def.id) }))
            .filter((x) => x.text)
            .map((x) => `<div class="ic-why-line"><strong>${escapeHtml(x.name)}:</strong> ${escapeHtml(x.text)}</div>`)
            .join('');
          body.innerHTML = `<div class="ic-boot-top"><span class="ic-boot-name">${escapeHtml(row.def.name_es)} <span class="item-en">· ${escapeHtml(row.def.name_en)}</span></span><span class="item-cost">${gold(row.def.cost)} oro</span><span class="ic-def-score">Puntaje ${row.score}</span></div>`
            + `<div class="ic-boot-covers">Cubre ${row.coverCount}: ${escapeHtml(coverNames)}</div>`
            + (specReasons ? `<div class="ic-def-why">${specReasons}</div>` : '');
          line.append(icon, body);
          el.icBuildList.appendChild(line);
        }
      }
    }

    // Otras opciones de counter
    if (el.icOverflow && el.icOverflowList) {
      el.icOverflowList.innerHTML = '';
      if (overflowRows.length) {
        el.icOverflow.hidden = false;
        for (const row of overflowRows) {
          const pill = document.createElement('span');
          pill.className = 'ic-overflow-pill';
          pill.title = `Cubre ${row.coverCount}: ${row.covered.map((d) => d.name_es).join(', ')}`;
          pill.innerHTML = `${escapeHtml(row.def.name_es)} <span class="ic-ov-meta">Pt. ${row.score} · ${gold(row.def.cost)}</span>`;
          el.icOverflowList.appendChild(pill);
        }
      } else {
        el.icOverflow.hidden = true;
      }
    }

    // Avisos tácticos
    if (el.icTactical && el.icTacticalList) {
      el.icTacticalList.innerHTML = '';
      if (tactical.length) {
        el.icTactical.hidden = false;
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
          el.icTacticalList.appendChild(row);
        }
      } else {
        el.icTactical.hidden = true;
      }
    }
  }

  function renderAll() {
    renderTheme();
    renderMode();
    renderDamageGrid();
    renderItemCountersBuild();
    saveSelection();
  }

  function bind() {
    if (el.modeTank) {
      el.modeTank.addEventListener('click', () => {
        state.mode = 'tank';
        state.icSelfSustain = null;
        renderAll();
      });
    }
    if (el.modeSupport) {
      el.modeSupport.addEventListener('click', () => {
        state.mode = 'support';
        state.icSelfSustain = null;
        state.icSemiTank = false;
        renderAll();
      });
    }
    if (el.themeToggle) {
      el.themeToggle.addEventListener('click', () => {
        const cls = document.body && document.body.classList;
        if (cls) cls.add('theme-switching');
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        renderTheme();
        saveSelection();
        if (cls) {
          void document.body.offsetHeight;
          const done = () => cls.remove('theme-switching');
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(done);
          else setTimeout(done, 0);
        }
      });
    }
    if (el.icSearch) {
      el.icSearch.addEventListener('input', () => {
        state.searchQuery = el.icSearch.value;
        renderDamageGrid();
      });
    }
    if (el.icSearchClear) {
      el.icSearchClear.addEventListener('click', () => {
        state.searchQuery = '';
        if (el.icSearch) {
          el.icSearch.value = '';
          el.icSearch.focus && el.icSearch.focus();
        }
        renderDamageGrid();
      });
    }
    if (el.icCatTabs) {
      el.icCatTabs.addEventListener('click', (e) => {
        const tab = e.target && e.target.closest ? e.target.closest('.ic-cat-tab') : null;
        if (!tab || !tab.dataset.cat) return;
        setActiveTab(tab.dataset.cat);
      });
    }
    const clearAll = () => {
      state.selectedDamageItems.clear();
      renderDamageGrid();
      renderItemCountersBuild();
      saveSelection();
    };
    if (el.icClearBtn) el.icClearBtn.addEventListener('click', clearAll);
    if (el.icTrayClear) el.icTrayClear.addEventListener('click', clearAll);
    if (el.icMobileJump && el.icBuildCard) {
      el.icMobileJump.addEventListener('click', () => {
        if (el.icBuildCard.scrollIntoView) {
          el.icBuildCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
    if (el.icBuildCard && el.icMobileBar && typeof IntersectionObserver === 'function') {
      const obs = new IntersectionObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        state.buildInView = entry.isIntersecting;
        el.icMobileBar.hidden = state.lastSelCount === 0 || !!state.buildInView;
      }, { threshold: 0.12 });
      obs.observe(el.icBuildCard);
    }
    if (el.icSearch) {
      el.icSearch.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (state.searchQuery) {
            state.searchQuery = '';
            el.icSearch.value = '';
            renderDamageGrid();
          } else if (el.icSearch.blur) {
            el.icSearch.blur();
          }
        }
      });
    }
    if (document.addEventListener) {
      document.addEventListener('keydown', (e) => {
        if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
        const t = e.target;
        const tag = t && t.tagName ? t.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || (t && t.isContentEditable)) return;
        if (el.icSearch && el.icSearch.focus) {
          e.preventDefault();
          el.icSearch.focus();
        }
      });
    }
  }

  async function init() {
    loadSelection();
    try {
      const [ir, cr] = await Promise.all([
        fetch(`data/items.json?v=${APP_VER}`, { cache: 'no-cache' }),
        fetch(`data/item-counters.json?v=${APP_VER}`, { cache: 'no-cache' }),
      ]);
      if (!ir.ok || !cr.ok) throw new Error('No se pudieron leer los JSON');
      const [id, cd] = await Promise.all([ir.json(), cr.json()]);
      state.itemsMeta = id.meta;
      state.items = id.items || [];
      state.itemById = Object.fromEntries(state.items.map((i) => [i.id, i]));
      state.icMeta = cd.meta;
      state.damageItems = cd.items || [];
      state.damageItemById = Object.fromEntries(state.damageItems.map((it) => [it.id, it]));
      state.selectedDamageItems = new Set([...state.selectedDamageItems].filter((id) => !!state.damageItemById[id]));

      const shopCount = state.itemsMeta?.count || state.items.length;
      const rivalCount = state.icMeta?.count || state.damageItems.length;
      const patch = state.icMeta?.patch || state.itemsMeta?.patch || '?';
      if (el.dataLine) {
        el.dataLine.textContent = `${rivalCount} ítems rivales · ${shopCount} ítems en tienda · Patch ${patch}`;
      }
    } catch (err) {
      console.error(err);
      if (el.dataLine) {
        el.dataLine.textContent = 'Error cargando datos. Revisa data/items.json y data/item-counters.json.';
      }
    }
    bind();
    renderAll();
  }

  init();

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof location !== 'undefined' && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      const hadController = !!navigator.serviceWorker.controller;
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloaded) return;
        reloaded = true;
        window.location.reload();
      });
      navigator.serviceWorker.register(`./sw.js?v=${APP_VER}`, { updateViaCache: 'none' }).catch(() => { /* ignorar */ });
    });
  }
})();
