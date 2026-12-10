# SPEC 05 — Indicador de silencio visible

> **Estado:** Implementado
> **Depende de:** SPEC 03, SPEC 04
> **Fecha:** 2026-12-10
> **Objetivo:** Mostrar siempre en pantalla que la tecla M silencia el juego, para que un jugador novato la descubra.

---

## Alcance

**Entra:**

- El HUD (`drawHud()`) dibuja siempre una pista de la tecla M: `M: silenciar` con sonido activo y `M: sonido off` con sonido silenciado.
- La línea de ayuda del menú de pausa añade `M: sonido`.

**Fuera de alcance (para specs futuras):**

- Botón de silencio clicable.
- Pantalla de instrucciones o tutorial.
- Cambios en la lógica de silencio o en `localStorage['arkanoid:muted']`.

## Modelo de datos

Esta spec no introduce estructuras de datos nuevas. Reutiliza `state.muted` de la SPEC 03.

## Plan de implementación

1. En `drawHud()` (`game.js`), dibujar siempre la pista de M en la posición actual de `M: sonido off`; elegir el texto según `state.muted`. Prueba manual: abrir el juego sin silenciar y ver `M: silenciar`; pulsar M y ver `M: sonido off`.
2. En `drawPauseMenu` (línea de ayuda, `game.js:651`), añadir `·   M: sonido` al texto. Prueba manual: pausar con P y ver la pista, sin que el texto se salga del canvas.

## Criterios de aceptación

- [x] Con sonido activo, el HUD muestra `M: silenciar`.
- [x] Con sonido silenciado, el HUD muestra `M: sonido off`.
- [x] El menú de pausa menciona la tecla M.
- [x] El texto no se solapa con vidas ni puntaje.
- [x] Silenciar y recargar la página conserva el estado.

## Decisiones

- **Sí:** texto fijo en el HUD, porque el novato debe verlo sin buscarlo.
- **No:** botón clicable; es otra spec.

## Lo que **no** entra en esta spec

- Botón clicable, tutorial o cambios en la persistencia.
