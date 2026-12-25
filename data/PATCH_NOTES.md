# Notas de parche y estado vigente del catálogo

**Catálogo vigente:** Season 43, Patch 2.2.38 (16 Dic 2026) · **134 héroes** · **104 ítems**
**Fuentes consultadas:** `https://mlbbhub.com/md/heroes`, `https://mlbbhub.com/md/items`, `https://mlbbhub.com/patch-notes/original/2.2.38`, `https://mlbbhub.com/patch-notes/original/2.2.23`, `https://mlbbcore.com/items/`, `https://timesaver.gg/blog/mobile-legends-anti-heal-items`

Los dos JSON de este directorio reflejan **solo el estado actual de la tienda y el roster**. Los cambios de abajo se documentan para no reintroducir ítems o héroes retirados al actualizar los datos.

## Héroes

| Parche | Cambio | Estado en `heroes.json` |
| --- | --- | --- |
| 2.2.38 (16 Dic 2026) | **Dori** (Mage, Mid) nuevo héroe; el parche trae 1 héroe nuevo, 27 buffs, 7 nerfs y 6 ajustes. | Incluida (`id: dori`), total 134 héroes. |
| 2.2.38 | Sin cambios de equipamiento. | `items.json` sin variación por equipo. |

> Nota sobre conteos: `mlbbcore.com` publica 133 héroes para la misma versión de parche, cifra rezagada respecto al catálogo de `mlbbhub.com` (incluye Dori). Las listas de mediados de 2026 también quedaron atrás.

## Ítems retirados (Removed) — NO están en `items.json`

Confirmados como `Removed` en el catálogo vigente de `mlbbcore.com` y ausentes del catálogo de `mlbbhub.com`:

| Ítem | Categoría | Nota |
| --- | --- | --- |
| **Necklace of Durance** | Magic | Eliminado en Patch 1.8.92 (19 Jun 2024, "Equipment Evolution"). Su anti-curación **Lifebane** pasó a **Glowing Wand**; tampoco debe usarse como referencia de counter-build. |
| **Scarlet Phantom** | Attack | Retirado; no confundir con los ítems de crítico vigentes. |
| **Shadow Twinblades** | Magic | Retirado. |
| **Shimmering Lantern** | Magic | Retirado. |
| **Bloodlust Axe** | Attack | Retirado. |
| **Bud of Hope** | Magic | Retirado. |
| **Calamity Reaper** | Magic | Retirado. |
| **Twilight Armor** | Defense | Retirado; no sustituir por un ítem inventado. |

### Anti-curación vigente (Lifebane, 60% por 3s / 1s en aura)

- **Dominance Ice** (2010 oro, Defense): aura `Lifebane` de 1s a enemigos a ≤5 unidades + `Fortress Shield` (+8 DEF Física y Mágica por enemigo cercano, hasta +40).
- **Glowing Wand** (2050 oro, Magic): `Scorch` + `Lifebane` por 3s al infligir daño mágico; es el reemplazo directo de Necklace of Durance.
- **Sea Halberd** (2050 oro, Attack): `Lifebane` por 3s + `Punish` (+8% de daño contra héroes con más HP extra).

## Ítems renombrados o reemplazados — estado cautelar

- **Athena's Shield** (2150 oro, +900 HP, +48 DEF Mágica, -25% daño mágico por 3s): sigue listado con ese nombre en el catálogo machine-readable vigente de `mlbbhub.com` (Patch 2.2.38). Circulan referencias en redes (sep 2026) a un presunto cambio de nombre a *Valkyrie's Shield*, **sin confirmación en las notas de parche ni en los catálogos consultados**; no renombrarlo hasta que aparezca en una fuente oficial o en el catálogo de la tienda.

## Auditoría de bendiciones de Roam (Patch 2.2.38)

Verificadas contra `https://mlbbhub.com/md/items` (sección `Roaming`, 4 ítems, costo 0, sin cambios de equipamiento en 2.2.38):

| Bendición | Stats / coste | Efecto vigente confirmado |
| --- | --- | --- |
| **Encourage** (`Estímulo`) | Ninguna / 0 | +20 DEF Híbrida para ti y aliados cercanos; `Thriving` (+30% oro y EXP cerca de aliados), desbloqueable al acumular **1000 oro** de Thriving. |
| **Favor** | Ninguna / 0 | Cada 15s, tu próxima cura o escudo recupera **+400 HP** al aliado con menos vida a ≤5 unidades (incluido tú); las habilidades que solo te afectan a ti no lo activan; mismo `Thriving`. |
| **Conceal** (`Ocultamiento`) | Ninguna / 0 | Activa: oculta a ti y aliados cercanos por **5s** (+40% Vel. Mov. hasta recibir/infligir daño, CD 60s); mismo `Thriving`. |
| **Dire Hit** (`Golpe Certero`) | Ninguna / 0 | Apila `Force` al moverte (hasta +40 Vel. Mov.); a **20 pilas**, el siguiente golpe libera Daño Verdadero extra; mismo `Thriving`. |

Resultado: costes, stats y efectos coinciden con el parche; se afinaron las `passive_short` en español para reflejar el umbral de 1000 oro de `Thriving` y el alcance de `Favor`. No se requirió corregir valores. También se retiró el prefijo suelto «Valor:» de `Warrior Boots` (`Botas Guerreras`) en `passive_short`.

## Ajustes recientes de equipamiento (Patch 2.2.23)

| Ítem | Ajuste | Valor vigente en `items.json` |
| --- | --- | --- |
| **Chastise Pauldron** | Nerf: reduces su velocidad de ataque y el tope de Vel. Ataque del atacante al **80%** (antes 75%). | 2100 oro, `Chastise` al 80% por 2s + `Redemption` (20% HP bajo 30%, CD 60s). |
| **Antique Cuirass** | Buff: `Deter` pasa de 6% a **8%** de reducción del daño físico del atacante (hasta 3 acumulaciones). | 2170 oro, `Deter` al 8%. |

## Cómo verificar tras un parche nuevo

1. Descargar `https://mlbbhub.com/md/heroes` y `https://mlbbhub.com/md/items` y comparar el número de héroes/ítems y sus costos con `heroes.json` / `items.json`.
2. Revisar `https://mlbbhub.com/patch-notes` (versión original) por si hay ítems nuevos, eliminados o renombrados, y actualizar esta tabla antes de tocar los JSON.
3. Si un ítem desaparece del catálogo, **quitarlo** de `items.json`; si aparece uno nuevo, añadirlo con `role_fit`, `counters`, `stats` y `passive_short` en español.
