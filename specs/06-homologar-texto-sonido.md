# SPEC 06 — Homologar el texto del indicador de sonido

> **Estado:** Implementado
> **Depende de:** SPEC 05
> **Fecha:** 2026-12-10
> **Objetivo:** Que el HUD muestre `M: Sonido ON` con sonido activo y `M: Sonido OFF` con sonido silenciado, con un formato homogéneo.

---

## Alcance

**Entra:**

- El HUD (`drawHud()`) muestra `M: Sonido ON` cuando `state.muted` es `false`, en lugar de `M: silenciar`.
- El HUD muestra `M: Sonido OFF` cuando `state.muted` es `true`, en lugar de `M: sonido off`.
- Los dos textos pasan a constantes con nombre en la sección de constantes de `game.js`.

**Fuera de alcance (para specs futuras):**

- Botón de silencio clicable.
- Cambios en la línea de ayuda del menú de pausa (`M: sonido`).
- Cambios en la lógica de silencio o en `localStorage['arkanoid:muted']`.
- Cambios de color, tamaño o posición del indicador.

## Modelo de datos

Constantes nuevas, junto a `MUTED_KEY`:

```js
const HUD_SOUND_ON_TEXT = 'M: Sonido ON';
const HUD_SOUND_OFF_TEXT = 'M: Sonido OFF';
```

No hay campos nuevos en `state`. Se reutiliza `state.muted`.

## Plan de implementación

1. Añadir `HUD_SOUND_ON_TEXT` y `HUD_SOUND_OFF_TEXT` junto a `MUTED_KEY` y usarlas en `drawHud()` (`game.js:585`) en lugar de los literales `'M: silenciar'` y `'M: sonido off'`. Prueba manual: abrir el juego sin silenciar y ver `M: Sonido ON`; pulsar M y ver `M: Sonido OFF`; pulsar M otra vez y volver a ver `M: Sonido ON`.
2. Revisar que el texto más largo (`M: Sonido OFF`, 13 caracteres) no se solape con `Vidas:` ni con el puntaje, ya que la posición se calcula hacia la izquierda de `Vidas:`. Prueba manual: ver el HUD con 3 vidas y con 1 vida, con sonido activo y silenciado.

## Criterios de aceptación

- [x] Con sonido activo, el HUD muestra `M: Sonido ON`.
- [x] Con sonido silenciado, el HUD muestra `M: Sonido OFF`.
- [x] Ya no aparece `M: silenciar` ni `M: sonido off` en el juego.
- [x] El texto no se solapa con vidas ni puntaje.
- [x] Silenciar y recargar la página conserva el estado y el texto correcto.

## Decisiones

- **Sí:** mostrar el estado actual (ON/OFF) en vez de la acción (`silenciar`), porque así ambos textos tienen el mismo formato y el jugador ve el estado de un vistazo.
- **Sí:** mayúsculas en `Sonido`, `ON` y `OFF`, tal como se pidió en el issue #5.
- **No:** tocar el texto de la ayuda de pausa; el issue solo menciona el HUD. Si se quiere homologar también, va en otra spec.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| `M: Sonido OFF` es más largo que `M: silenciar` y podría acercarse al puntaje | Paso 2: verificación visual; `M: sonido off` ya tenía casi la misma longitud. |

## Lo que **no** entra en esta spec

- Botón clicable, tutorial, cambios en la ayuda de pausa o en la persistencia.
