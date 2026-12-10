# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Responde siempre en español.

## Estado del proyecto

Juego estilo Arkanoid/Breakout para navegador ("Juego de Arkanoid"), en HTML/JS puro dibujado en un `<canvas>` de 800×600. Se abre `index.html` directamente en el navegador (o con cualquier servidor estático). No hay sistema de compilación, gestor de paquetes, linter ni pruebas automáticas: la verificación es manual, siguiendo las pruebas de cada paso y los criterios de aceptación de las specs.

Specs implementadas (todas en `specs/`, estado `Implementado`):

| Spec | Qué añadió |
| ---- | ---------- |
| `01-mvp-jugable` | Paleta, pelota, muro de 10×6, 3 vidas, puntaje, overlay de fin de partida. |
| `02-explosion-bloques` | Animación de explosión de 4 cuadros al romper bloques; la victoria espera a la última. |
| `03-sonidos-y-niveles` | Sonidos con silencio persistente (tecla M), 3 niveles, bloques `gray` de 2 golpes. |
| `04-niveles-y-power-ups` | 6 niveles con figuras, menú de pausa con selector de nivel, cápsulas de +25/+50/+100. |
| `05-indicador-silencio-visible` | Pista `M: silenciar` / `M: sonido off` siempre visible en el HUD y `M: sonido` en la ayuda de pausa. |
| `06-homologar-texto-sonido` | El HUD muestra `M: Sonido ON` / `M: Sonido OFF` según el estado de silencio. |

Al cerrar una spec nueva, añade su fila a esta tabla.

## Flujo de trabajo: basado en especificaciones (specs)

Todo cambio de funcionalidad pasa por una spec. No se escribe código improvisado fuera de una spec aprobada.

1. **`/spec <descripción>`**: conversación guiada (preguntas primero, luego la spec sección por sección). Escribe `specs/NN-slug.md` con el siguiente número correlativo de dos dígitos. No escribe código. La deja en `Borrador`.
2. **Aprobación humana**: la usuaria cambia `**Estado:**` a `Aprobado`. **El agente nunca hace este cambio.**
3. **`/spec-impl NN-slug`**: rechaza cualquier spec que no esté `Aprobado`. Crea y se cambia a la rama `spec-NN-slug` (según `AutoCreateBranch` en `specs/.spec-config.yml`, hoy `true`). Implementa **un paso del plan a la vez** y se detiene para que la usuaria revise el diff.
4. **Cierre**: se marcan los criterios de aceptación con `[x]`, el estado pasa a `Implementado` y se fusiona a `master`.

Reglas del flujo:

- **Nunca hagas commit automáticamente**, ni por paso ni al final. Solo si la usuaria lo pide explícitamente.
- No metas en una spec cosas de su bloque "Fuera de alcance", aunque parezcan triviales: van en otra spec.
- Si durante la implementación aparece algo que la spec no decidió, detente y pregunta; no lo inventes.
- Una spec puede depender de otras (`**Depende de:** SPEC 02, SPEC 03`); verifica que existan.
- Estados válidos (en español, consistentes en todo el repo): `Borrador`, `En revisión`, `Aprobado`, `Implementado`, `Obsoleto`.

### Estructura de una spec

Sigue `.claude/skills/spec/template.md` (forma, no texto a copiar). Todas las specs del repo están en español y usan estas secciones, en este orden:

```markdown
# SPEC NN — Título corto

> **Estado:** Borrador
> **Depende de:** SPEC 01 | Ninguna
> **Fecha:** YYYY-MM-DD
> **Objetivo:** Una sola frase.

---

## Alcance            (**Entra:** / **Fuera de alcance (para specs futuras):**, ambos obligatorios)
## Modelo de datos    (constantes y campos de `state` nuevos, con código real)
## Plan de implementación  (pasos numerados; cada uno deja el juego funcionando e incluye "Prueba manual: …")
## Criterios de aceptación (checklist booleano `- [ ]`, agrupado por tema si hace falta)
## Decisiones         (**Sí:** / **No:** con su motivo)
## Riesgos            (opcional, tabla Riesgo | Mitigación)
## Lo que **no** entra en esta spec  (repetición deliberada del "Fuera de alcance")
```

Convenciones de redacción: una idea por frase, nombres concretos (funciones, constantes y claves exactas de `game.js`), sin TODOs, sin funciones completas dentro de la spec. Cada paso del plan debe caber en ~30–50 líneas de código.

### Skills

- `spec` y `spec-impl`: instaladas desde `Klerith/fernando-skills` (versiones fijadas en `skills-lock.json`). Hay copia en `.agents/skills/` y en `.claude/skills/`. Solo las invoca la usuaria (`disable-model-invocation: true`). **No las edites a mano.**
- `gato` (`.claude/skills/gato/`): skill local, modo de respuesta "gato". No forma parte del flujo de specs.

## Arquitectura del código

- `index.html` (raíz): solo el `<canvas id="game">` y dos `<script>` clásicos, en este orden: `assets/spritesheet.js` y `game.js`.
- `game.js`: script clásico (sin módulos ES) con todo el juego. Organización:
  - **Constantes** en MAYÚSCULAS al inicio (`BRICK_*`, `PADDLE_*`, `LEVELS`, `POWERUP_TYPES`, `SOUND_FILES`, `MUTED_KEY`…). Los valores ajustables van aquí, no como números sueltos.
  - **Un único objeto `state`** con todo el estado mutable. Campo `phase`: `'serve' | 'playing' | 'clearing' | 'levelclear' | 'gameover' | 'won'`, además de `paused`.
  - Funciones `updateX(dt)` (lógica) y `drawX()` (render), orquestadas por `update(dt)` y `draw()` dentro de `loop()` con `requestAnimationFrame`.
  - Tiempo en segundos con `dt` limitado por `MAX_DT`; velocidades en px/s.
  - Niveles definidos como matrices de caracteres en `LEVELS`, traducidos por `BRICK_CHARS` a colores. `loadLevel(n)` y `resetGame()` reinician las listas (`bricks`, `explosions`, `powerups`).
  - Persistencia: solo `localStorage['arkanoid:muted']`.
- Estilo: espacios dentro de paréntesis (`fn( a, b )`), comillas simples, comentarios en español.

## Recursos (assets)

- `assets/spritesheet.js` es un script clásico. Define globales: `SPRITES`, `EXPLOSION_FRAMES`, `EXPLOSION_DURATION` (150 ms), `loadSpritesheet(cb)`, `drawSprite(ctx, name, x, y, w, h)` y `drawFrame(ctx, frame, x, y, w, h)`.
  - Sprites: `paddle`, `ball` y `block_<color>`, con color `gray`, `red`, `yellow`, `cyan`, `magenta`, `hotpink` o `green`.
  - `EXPLOSION_FRAMES[color]` es un arreglo de 4 cuadros; se dibuja con `drawFrame`.
  - Carga `assets/spritesheet-breakout.png` por ruta relativa, así que la página HTML debe estar en la **raíz del repositorio**. Hay que llamar a `loadSpritesheet` antes de dibujar.
- `assets/sounds/ball-bounce.mp3` y `assets/sounds/break-sound.mp3`: efectos de sonido (se usan vía `playSound()`, que respeta `state.muted`).
