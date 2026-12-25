# AGENTS.md — mlbb-counter

Subproyecto **independiente** de `mlbb-counter/`. Web estática mobile-first (HTML + CSS + JS vanilla, sin build, sin frameworks ni dependencias externas) para generar counter-builds de Mobile Legends: Bang Bang para **Tanques y Soportes (Roam)**.

## Aislamiento (importante)

- **NO heredar ni aplicar las reglas del proyecto raíz** (`farm_bot.py`, ADB, OpenCV, OCR, `templates/`, progresión de cultivos, fail-safe, `--calibrar`/`--run`, ni ninguna otra convención de ese bot). Este directorio no tiene nada que ver con el farmeo.
- No modificar archivos fuera de `mlbb-counter/` salvo petición explícita.
- No instalar paquetes ni añadir librerías externas: todo debe funcionar abriendo `index.html` o sirviendo la carpeta con un servidor estático.

## Estructura

- `index.html`, `styles.css`, `app.js` — interfaz y lógica de counter-builds: **6 slots reales** (Botas + 5 ítems) con la bendición de Roam integrada en el slot 1, sin ocupar slot propio.
- `data/heroes.json` — catálogo completo de héroes (`id`, `name_es`, `name_en`, `roles`, `threats`, `meta`).
- `data/items.json` — catálogo completo de ítems (`id`, `name_es`, `name_en`, `category`, `cost`, `role_fit`, `situational`, `counters`, `stats`, `passive_short`, `meta`). Los **14 ítems completos de Defensa** llevan `full_defense: true` y las **7 Botas completas** (720 oro) llevan `full_boots: true`; ambos usan `stat_tags`, `counters`, `exclude_as_counter` y `synergies` (`self_synergy` marca efecto propio, **no** counter). Las sinergias mecánicas reales son solo: las 4 parejas de Defensa + `Tough Boots ↔ Brute Force Breastplate` (desempate de CC) + `Favor ↔ Flask of the Oasis` (solo Soporte). En `app.js`, modo Tanque usa solo los 14 de Defensa en slots 2–6 (máx. 1 *Lifebane*, cobertura mágica obligatoria) y el slot 1 auto-elige entre las 7 botas completas (excluye Arcanas/Veloces en Tanque) por prioridades CC/magia/físico; el bonus de sinergia es secundario (+3) y nunca desplaza counters obligatorios.
- `data/PATCH_NOTES.md` — historial de ítems eliminados, renombrados o reemplazados y estado vigente.

## Cómo actualizar los datos cuando sale un parche nuevo

1. Consultar la fuente machine-readable vigente: `https://mlbbhub.com/md/heroes` y `https://mlbbhub.com/md/items` (también `https://mlbbhub.com/patch-notes`), y Cross-check con `data/PATCH_NOTES.md` para no reintroducir ítems retirados.
2. En `data/heroes.json`: añadir heroes nuevos con `id` (slug), `name_es`, `name_en`, `roles` y `threats` usando **solo** las etiquetas declaradas en `meta.threat_labels`; actualizar `meta.lastUpdated`, `meta.patch`, `meta.source` y `meta.count`.
3. En `data/items.json`: añadir/corregir ítems con `id`, `name_es`, `name_en`, `category`, `cost`, `role_fit` (`tank`, `support`, `both` o `situational`), `situational`, `counters` (etiquetas de `threats` que neutraliza), `stats` y `passive_short` (una línea en español). Eliminar los ítems retirados de la tienda; actualizar `meta`.
4. Registrar en `data/PATCH_NOTES.md` cualquier ítem eliminado, renombrado o reemplazado, indicando el estado vigente.
5. Verificar que los contadores de la interfaz muestren el total correcto, que no haya errores en consola y que la vista en `390x844` siga ordenada.

## Verificación rápida

- Servir la carpeta con un servidor estático (p. ej. `python -m http.server 8000` dentro de `mlbb-counter/`) y comprobar en navegador a `390x844`: sin errores de consola, contadores de héroes/ítems correctos, búsqueda ES/EN, 5 slots de enemigos, resumen de amenazas, 6 ítems reales + bendición Roam integrada + oro total y persistencia de favoritos en `localStorage`.
