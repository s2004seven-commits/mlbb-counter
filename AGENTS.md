# AGENTS.md — mlbb-counter

Subproyecto **independiente** de `mlbb-counter/`. Web estática PWA (HTML + CSS + JS vanilla, sin build, sin frameworks ni dependencias externas) enfocada exclusivamente en **Counter a Ítems** de Mobile Legends: Bang Bang para **Tanques y Soportes (Roam)**.

Publicado en GitHub Pages: `https://s2004seven-commits.github.io/mlbb-counter/`

## Aislamiento (importante)

- **NO heredar ni aplicar reglas de proyectos externos** (`farm_bot.py`, ADB, OpenCV, OCR, etc.).
- No modificar archivos fuera de `mlbb-counter/` salvo petición explícita.
- No instalar paquetes ni añadir librerías externas: todo debe funcionar sirviendo la carpeta con un servidor estático (con rutas relativas `./...` para compatibilidad con subdirectorios de GitHub Pages).

## Estructura

- `index.html`, `styles.css`, `app.js` — interfaz y motor de **Counter a Ítems**:
  - **6 slots reales** (Botas automáticas + Bendición Roam integrada en el Slot 1 + hasta 5 ítems counter ordenados en `Early` / `Mid` / `Late`).
  - Barra visual de 6 slots (`#icBuildStrip`) con salto/resaltado a la tarjeta detallada, píldoras de cobertura, **razones específicas por cada counter**, buscador rápido ES/EN sin recrear sprites DOM, presets de ejemplo, notas de filtros, `Otras opciones de counter` y `Avisos tácticos`.
  - Selector de rol (`Tanque` / `Soporte`), toggles `Semitanque` y `Me curo / escudo`, y tema **Claro / Oscuro** persistido en `localStorage`.
- `manifest.json`, `sw.js`, `assets/icon.svg` — soporte **PWA offline**:
  - `assets/items/` se sirve con estrategia *cache-first*.
  - HTML, CSS, JS y JSON se sirven con estrategia *network-first* y fallback a caché.
  - Al publicar un parche o cambio de caché nuevo, incrementar `CACHE_NAME` en `sw.js`.
- `data/items.json` — catálogo completo de la tienda (**104 ítems**, Patch 2.2.38), incluyendo los **14 ítems completos de Defensa** (`full_defense: true`, con `Guardian Helmet` actualizado con pasiva *Defender*), las **7 Botas completas** (`full_boots: true`, 720 oro) y las **4 Bendiciones de Roam** (0 oro).
- `data/item-counters.json` — matriz de **47 ítems rivales** (18 físicos + 15 mágicos + 14 defensa) con `counters` ponderados, `tags` y mapa `reasons[counterId]` explicando por qué cada counter frena al ítem rival (los ítems de Defensa sin counter defensivo directo usan `counters: {}` y no suman puntaje).
- `data/PATCH_NOTES.md` — historial de ítems eliminados, renombrados o ajustados y estado vigente.
- `data/heroes.json` — referencia archivada del roster (ya **no** se carga ni se usa en la app).

## Reglas mecánicas vigentes (Patch 2.2.38)

- **Dominance Ice**: solo aplica `Lifebane` (curación, robo de vida, vampirismo y escudos) + `Fortress Shield`. **NO** reduce velocidad de ataque.
- **Chastise Pauldron**: único counter real de velocidad de ataque (reduce AS y tope al 80% por 2s).
- **Guardian Helmet**: suma `Defender` (recupera HP en golpes individuales >500) + gran colchón de HP contra Daño Verdadero (`Berserker's Fury`, `War Axe`, `Endless Battle`, `Starlium Scythe`) y penetración %.
- **Soporte a distancia**: omite `Blade Armor`, sustituye `Dominance Ice` por `Glowing Wand` (máx. 1 *Lifebane*), permite `Winter Crown` en los 5 slots principales y prioriza bendición `Favor`.
- **Anti-redundancia**: omite `Blade Armor` sin críticos rivales (`Golden Staff`, habilidades o AS), filtra `Queen's Wings` (solo Semitanques) y `Oracle` (solo con curación/escudo propio), degrada doble defensa mágica redundante y ruido marginal (`pt = 1`, `cubre = 1`) a `Otras opciones de counter`.

## Cómo actualizar los datos cuando sale un parche nuevo

1. Consultar `https://mlbbhub.com/md/items` y `https://mlbbhub.com/patch-notes`, y contrastar con `data/PATCH_NOTES.md` para no reintroducir ítems retirados.
2. Actualizar costes, estadísticas y `passive_short` en `data/items.json` (y su `meta`).
3. Ajustar `data/item-counters.json` (`counters`, `tags`, `reasons`, `why`, `note`, `meta.count` y `meta.patch`).
4. Registrar los cambios en `data/PATCH_NOTES.md` y subir la versión de `CACHE_NAME` en `sw.js`.
5. Verificar sintaxis (`node --check app.js` y `node --check sw.js`) y probar en navegador.

## Verificación rápida

- Servir la carpeta con un servidor estático (p. ej. `python -m http.server 8089 --bind 127.0.0.1`).
- Comprobar en Desktop (`1280x800`, tema claro y oscuro) y Móvil (`390x844`): **0 errores de consola**, `47 ítems rivales · 104 ítems en tienda`, `47/47` sprites PNG, barra visual de 6 slots + Bendición Roam, buscador ES/EN, `manifest.json` + `sw.js` con HTTP 200 y persistencia en `localStorage`.
