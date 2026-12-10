# SPEC 05 — Indicador de silencio siempre visible

> **Estado:** Borrador
> **Depende de:** SPEC 03, SPEC 04
> **Fecha:** 2026-12-10
> **Objetivo:** Mostrar siempre en el HUD que la tecla M activa y desactiva el sonido, para que un jugador novato descubra la opción.

---

## Alcance

**Entra:**

- El HUD muestra siempre una pista de la tecla M, tanto con sonido activo como silenciado.
- Con sonido activo el texto es `M: silenciar`; con sonido silenciado sigue siendo `M: sonido off` (sin cambios).
- El texto ocupa la misma posición actual (a la izquierda de "Vidas:") y el mismo estilo (`16px monospace`, `#aaa`).
- La línea de ayuda del menú de pausa añade `M: sonido`.

**Fuera de alcance (para specs futuras):**

- Botón clicable de silencio ni icono de altavoz.
- Cambios en la lógica de `toggleMute()`, en `localStorage` o en los sonidos.
- Pantalla de instrucciones o tutorial con el resto de controles.
- Pista de otros controles (P / Esc, dígitos de nivel) en el HUD.

---

## Modelo de datos

Esta funcionalidad no introduce estructuras de datos nuevas. Reutiliza `state.muted` y `MUTED_KEY` de la SPEC 03.

Constantes de texto nuevas (junto a las demás constantes en MAYÚSCULAS de `game.js`):

```js
const MUTE_HINT_ON  = 'M: silenciar';    // sonido activo
const MUTE_HINT_OFF = 'M: sonido off';   // sonido silenciado
```

---

## Plan de implementación

1. Añadir `MUTE_HINT_ON` y `MUTE_HINT_OFF`. En `drawHud()`, quitar la condición `if ( state.muted )`, dibujando `state.muted ? MUTE_HINT_OFF : MUTE_HINT_ON` en la misma posición. Prueba manual: abrir `index.html`; el HUD muestra `M: silenciar`; pulsar M cambia a `M: sonido off` y de nuevo al pulsarla otra vez.
2. En `drawPauseMenu()`, ampliar la línea de ayuda de `hintY` con `M: sonido`. Prueba manual: pausar con P; la ayuda menciona M y el texto cabe dentro de los 800 px.

---

## Criterios de aceptación

- [ ] Al abrir el juego con sonido activo, el HUD muestra `M: silenciar`.
- [ ] Al pulsar M, el HUD muestra `M: sonido off`; al pulsarla de nuevo vuelve a `M: silenciar`.
- [ ] Con silencio guardado en `localStorage`, al recargar el HUD muestra `M: sonido off`.
- [ ] El texto no se solapa con "Nivel N" ni con "Vidas:" en ninguna fase.
- [ ] El menú de pausa menciona la tecla M.
- [ ] No hay errores en la consola.

---

## Decisiones

- **Sí:** mostrar la pista en el HUD en todo momento. Es lo que pide el issue #1: un novato no puede descubrir la tecla si solo aparece al silenciar.
- **Sí:** conservar `M: sonido off` tal cual. Evita cambiar un comportamiento ya aceptado.
- **No:** botón clicable. Requiere manejo de ratón y estados de hover; va en otra spec.
- **No:** pantalla de instrucciones. Es más grande que lo que pide el issue.

---

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| El texto nuevo, más largo que `M: sonido off`, choca con "Nivel N" en el centro | Comprobar en la prueba manual; si choca, acortar a `M: mute` o reducir la fuente. |

---

## Lo que **no** entra en esta spec

- Botón clicable o icono de altavoz.
- Cambios en la lógica de silencio o en la persistencia.
- Pantalla de instrucciones con todos los controles.
