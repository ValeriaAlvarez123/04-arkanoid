# SPEC 02 — Animación de explosión al romper bloques

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-11-05
> **Objetivo:** Al romper un bloque se reproduce en su lugar la animación de explosión de 4 cuadros de su color durante 150 ms, y el overlay de victoria espera a que termine la última.

---

## Alcance

**Entra:**

- Lista `state.explosions` con las explosiones en curso.
- Crear una explosión en la posición y tamaño del bloque (72×24) cada vez que se rompe uno.
- Animación con `EXPLOSION_FRAMES[color]` (4 cuadros) dibujada con `drawFrame`.
- Duración total de `EXPLOSION_DURATION` (150 ms), es decir 37,5 ms por cuadro.
- Avance de la animación con el mismo delta de tiempo del bucle (`dt`).
- El bloque deja de existir para la física en el mismo instante del golpe (`alive = false`, como ahora).
- Nueva fase `'clearing'`: al romper el último bloque la pelota queda congelada y visible, y al terminar la última explosión se pasa a `'won'`.
- Las explosiones en curso terminan su animación al perder una vida y en Game Over.
- `resetGame()` vacía `state.explosions`.

**Fuera de alcance (para specs futuras):**

- Sonidos (`break-sound.mp3` y `ball-bounce.mp3`), botón de silencio y política de autoplay.
- Partículas, sacudida de pantalla, destellos o textos flotantes de puntos.
- Explosiones más grandes que el bloque o con escalado/desvanecimiento.
- Bloques de varios golpes o bloques `gray`.
- Cualquier cambio en la física, el puntaje o los controles.

---

## Modelo de datos

```js
// Constantes derivadas (game.js)
const EXPLOSION_FRAME_MS = EXPLOSION_DURATION / 4;   // 37,5 ms por cuadro

// Estado del juego (cambios respecto a SPEC 01)
const state = {
  phase: 'serve',                 // 'serve' | 'playing' | 'clearing' | 'gameover' | 'won'
  // ...resto igual que en SPEC 01
  explosions: [ /* { x, y, w, h, color, elapsed } */ ],
};
```

Campos de cada explosión:

- `x`, `y`, `w`, `h`: copiados del bloque roto.
- `color`: el color del bloque; indexa `EXPLOSION_FRAMES`.
- `elapsed`: milisegundos transcurridos desde que se creó.

Convenciones:

- Cuadro a dibujar: `Math.floor(elapsed / EXPLOSION_FRAME_MS)`, limitado a 3.
- Una explosión se elimina de la lista cuando `elapsed >= EXPLOSION_DURATION`.
- `EXPLOSION_DURATION` y `EXPLOSION_FRAMES` son globales de `assets/spritesheet.js`; no se redefinen.

---

## Plan de implementación

1. Añadir `state.explosions = []` y `EXPLOSION_FRAME_MS`. En `collideBallBricks()`, al romper un bloque, añadir una explosión con su `x`, `y`, `w`, `h` y `color`. Vaciar la lista en `resetGame()`. Prueba manual: el juego funciona igual que antes y no hay errores en consola.
2. Añadir `updateExplosions(dt)`, llamada desde `update()` en todas las fases, que suma `dt * 1000` a `elapsed` y elimina las terminadas. Añadir `drawExplosions()`, llamada en `draw()` después de `drawBricks()` y antes de la paleta, que dibuja el cuadro actual con `drawFrame`. Prueba manual: cada bloque golpeado muestra una explosión breve de su color en su sitio.
3. Añadir la fase `'clearing'`: al romper el último bloque, `collideBallBricks()` pasa a `'clearing'` en lugar de `'won'`. En `update()`, en `'clearing'` no se mueve la pelota y, cuando `state.explosions` queda vacía, se pasa a `'won'`. `handleAction()` ignora Espacio y clic en `'clearing'`. Prueba manual: al romper el último bloque la pelota se detiene, se ve la explosión y después aparece "¡Ganaste!".

---

## Criterios de aceptación

- [x] Abrir `index.html` desde la raíz del repositorio carga el juego sin errores en la consola.
- [x] Al romper un bloque se ve en su lugar una animación de 4 cuadros del color de ese bloque.
- [x] La explosión ocupa exactamente el rectángulo del bloque roto (72×24).
- [x] La explosión desaparece por completo unos 150 ms después del golpe.
- [x] Varias explosiones pueden reproducirse a la vez sin interferir entre sí.
- [x] La pelota atraviesa la zona de un bloque que está explotando sin rebotar en ella.
- [x] Romper un bloque sigue sumando exactamente 10 puntos.
- [x] Al romper el último bloque la pelota se queda quieta y visible hasta que termina su explosión.
- [x] El overlay "¡Ganaste!" aparece solo después de que termina la última explosión.
- [x] Espacio y clic no hacen nada mientras se espera el overlay de victoria.
- [x] Si se pierde una vida mientras un bloque explota, su animación termina con normalidad.
- [x] Al reiniciar la partida desde un overlay no queda ninguna explosión en pantalla.
- [x] Al romper un bloque no se reproduce ningún sonido.

---

## Decisiones

- **Sí:** `EXPLOSION_DURATION` (150 ms) como duración total. Es el valor que trae el recurso y da una animación rápida.
- **No:** 150 ms por cuadro (600 ms en total). Reinterpreta la constante y la explosión se siente lenta.
- **No:** una constante propia de duración en `game.js`. Duplicaría un valor que ya define `spritesheet.js`.
- **Sí:** la explosión se dibuja en el mismo rectángulo del bloque. Encaja sin huecos y no tapa a los vecinos.
- **No:** explosión más grande y centrada. Se solapa con los bloques de alrededor.
- **Sí:** el bloque deja de colisionar al instante. La explosión es solo visual y la física no cambia respecto a SPEC 01.
- **No:** bloque sólido mientras explota. Complica la lógica y puede provocar rebotes dobles.
- **Sí:** nueva fase `'clearing'` antes de `'won'`. Hace explícita la espera y evita condiciones escondidas en `draw()`.
- **No:** pasar a `'won'` y retrasar solo el dibujo del overlay. El estado diría "ganado" mientras aún se anima.
- **Sí:** pelota congelada y visible durante `'clearing'`. Se ve dónde se dio el último golpe.
- **Sí:** las explosiones siguen al perder una vida o en Game Over y se borran al reiniciar. No se corta una animación a medias salvo al empezar de cero.
- **Sí:** avance con el `dt` del bucle. Va igual a 60 Hz y a 144 Hz, como el resto del juego.
- **No (por ahora):** sonido de rotura. El audio va en su propia spec.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Con `MAX_DT` de 33 ms un fotograma lento puede saltarse un cuadro de 37,5 ms. | Aceptable: la animación sigue durando 150 ms y se elimina a tiempo. |
| Quedarse atascado en `'clearing'` si la lista de explosiones nunca se vacía. | `updateExplosions(dt)` se ejecuta en todas las fases, así que la última explosión siempre termina. |
| Un color sin entrada en `EXPLOSION_FRAMES` rompería el dibujo. | Todos los colores de `ROW_COLORS` tienen 4 cuadros en `spritesheet.js`. |

---

## Lo que **no** entra en esta spec

- Sonidos y control de volumen o silencio.
- Partículas, sacudida de pantalla o textos flotantes.
- Explosiones escaladas o con desvanecimiento.
- Bloques de varios golpes o `gray`.
- Cambios en física, puntaje o controles.

Cada una de ellas, si llega, irá en su propia spec.
