# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Responde siempre en español.

## Estado del proyecto

Juego estilo Arkanoid/Breakout para navegador ("Juego de Arkanoid"). El juego **todavía no está escrito**. Por ahora el repositorio solo contiene los recursos (assets) y las skills del flujo de trabajo basado en especificaciones. No hay sistema de compilación, gestor de paquetes, linter ni pruebas. El proyecto es HTML/JS puro dibujado en un `<canvas>`, que se abre directamente en el navegador (o con cualquier servidor estático).

La carpeta **todavía no es un repositorio git**. `/spec-impl` necesita git, así que hay que ejecutar `git init` antes de usarlo.

## Flujo de trabajo: basado en especificaciones (specs)

El trabajo debe pasar por specs, no por código improvisado:

1. `/spec <descripción de la funcionalidad>`: una conversación guiada que escribe `specs/NN-slug.md` a partir de `.agents/skills/spec/template.md`. No escribe código. Las specs se numeran en orden (`01-`, `02-`, …). La primera vez también crea `specs/.spec-config.yml` (`AutoCreateBranch: true` por defecto).
2. Una persona cambia la línea `**Estado:**`/`**Status:**` de la spec a Aprobado/Approved. El agente nunca hace este cambio.
3. `/spec-impl NN-slug`: rechaza cualquier spec que no esté aprobada. Si está aprobada, crea la rama `spec-NN-slug`, se cambia a ella e implementa paso a paso, con pausas para que la usuaria revise los diffs.

Estas skills están en `.agents/skills/` (instaladas desde `Klerith/fernando-skills`, versiones fijadas en `skills-lock.json`) y solo las invoca la usuaria (`disable-model-invocation: true`). No las edites a mano.

## Recursos (assets)

- `assets/spritesheet.js` es un script clásico, no un módulo ES. Define variables globales: `SPRITES`, `EXPLOSION_FRAMES`, `EXPLOSION_DURATION` (150 ms), `loadSpritesheet(cb)`, `drawSprite(ctx, name, x, y, w, h)` y `drawFrame(ctx, frame, x, y, w, h)`.
  - Nombres de sprites: `paddle`, `ball` y `block_<color>`, donde el color es `gray`, `red`, `yellow`, `cyan`, `magenta`, `hotpink` o `green`.
  - `EXPLOSION_FRAMES[color]` es un arreglo de 4 cuadros para la animación al romper un bloque. Se dibuja con `drawFrame`.
  - Carga la imagen desde la ruta relativa `assets/spritesheet-breakout.png`, así que la página HTML que lo incluya debe estar en la **raíz del repositorio**. Llama a `loadSpritesheet` antes de dibujar: las funciones de dibujo no hacen nada hasta que la imagen termina de cargar.
- `assets/sounds/ball-bounce.mp3` y `assets/sounds/break-sound.mp3` son los efectos de sonido.
