# SPEC 03 — Sonidos y niveles

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-09
> **Objetivo:** Añadir efectos de sonido con silencio persistente (tecla M) y una progresión de 3 niveles con muros distintos, velocidad creciente y bloques `gray` de 2 golpes.

---

## Alcance

**Entra:**

Sonidos:

- Carga de `assets/sounds/ball-bounce.mp3` y `assets/sounds/break-sound.mp3` con un objeto `Audio` por archivo.
- Reproducción con `cloneNode().play()` en cada evento, para que varios sonidos se puedan solapar.
- `ball-bounce.mp3` suena al rebotar en la paleta, en las paredes izquierda, derecha y superior, y al golpear un bloque `gray` sin romperlo.
- `break-sound.mp3` suena al romper cualquier bloque.
- Si la reproducción falla (autoplay bloqueado, archivo no encontrado), se ignora el error: el juego sigue sin sonido y sin errores en la consola.
- La tecla M activa y desactiva el silencio en cualquier fase.
- La preferencia de silencio se guarda en `localStorage` con la clave `arkanoid:muted`.
- Indicador "M: sonido off" en el HUD, junto a las vidas, cuando el sonido está silenciado.

Niveles:

- 3 niveles definidos como matrices de caracteres en `game.js` (constante `LEVELS`).
- Velocidad de la pelota fija por nivel: 360, 420 y 480 px/s.
- Bloques `gray` que aguantan 2 golpes, dan 20 puntos al romperse y se dibujan oscurecidos tras el primer golpe.
- Texto "Nivel N" centrado en el HUD.
- Nueva fase `'levelclear'`: tras la explosión del último bloque de los niveles 1 y 2 aparece el overlay "Nivel N completado".
- Desde ese overlay, Espacio o clic cargan el siguiente nivel con la pelota pegada a la paleta, y se conservan el puntaje y las vidas.
- Al terminar el nivel 3 aparece "¡Ganaste!".
- Reiniciar desde "¡Ganaste!" o desde "Game Over" vuelve al nivel 1 con 0 puntos y 3 vidas.

**Fuera de alcance (para specs futuras):**

- Música de fondo y sonidos nuevos: perder una vida, completar un nivel, Game Over.
- Control de volumen (solo hay silencio sí/no).
- Web Audio API.
- Bloques irrompibles, power-ups o bloques de más de 2 golpes.
- Más de 3 niveles, editor de niveles o niveles en un archivo aparte.
- Vidas extra al pasar de nivel.
- Selección de nivel, reintentar el mismo nivel tras Game Over o guardar el progreso entre sesiones.
- Aumento de velocidad dentro de un mismo nivel.
- Récords y pausa.
- Icono de altavoz dibujado en el canvas.

---

## Modelo de datos

```js
// Constantes (game.js)
const SOUND_FILES = {
  bounce: 'assets/sounds/ball-bounce.mp3',
  break: 'assets/sounds/break-sound.mp3',
};
const MUTED_KEY = 'arkanoid:muted';    // valor guardado: 'true' | 'false'

const GRAY_HITS = 2;
const POINTS_PER_GRAY = 20;            // el resto de bloques sigue dando POINTS_PER_BRICK (10)
const GRAY_DAMAGED_ALPHA = 0.35;       // capa negra sobre el sprite tras el primer golpe

// Carácter de la matriz → color del bloque; '.' = hueco
const BRICK_CHARS = {
  r: 'red', y: 'yellow', c: 'cyan', m: 'magenta',
  p: 'hotpink', g: 'green', x: 'gray',
};

const LEVELS = [
  { ballSpeed: 360, rows: [
    'rrrrrrrrrr',
    'yyyyyyyyyy',
    'cccccccccc',
    'mmmmmmmmmm',
    'pppppppppp',
    'gggggggggg',
  ] },
  { ballSpeed: 420, rows: [
    '....xx....',
    '...rrrr...',
    '..yyyyyy..',
    '.cccccccc.',
    'mmmmmmmmmm',
    'pppppppppp',
  ] },
  { ballSpeed: 480, rows: [
    'xxrrrrrrxx',
    'rryyyyyyrr',
    'cccxxxxccc',
    'mmmmmmmmmm',
    'pp..pp..pp',
    'gggggggggg',
  ] },
];

// Estado del juego (cambios respecto a SPEC 02)
const state = {
  phase: 'serve',   // 'serve' | 'playing' | 'clearing' | 'levelclear' | 'gameover' | 'won'
  level: 1,         // 1..LEVELS.length
  muted: false,     // se inicializa desde localStorage al arrancar
  bricks: [ /* { x, y, w, h, color, alive, hits } */ ],
  // ...resto igual que en SPEC 02
};
```

Convenciones:

- `hits` son los golpes que le quedan al bloque: `GRAY_HITS` (2) para `gray` y 1 para el resto.
- Cada matriz tiene como máximo `BRICK_ROWS` (6) filas de `BRICK_COLS` (10) caracteres. Se mantienen `BRICK_W`, `BRICK_H`, `BRICK_GAP`, `BRICK_OFFSET_X` y `BRICK_OFFSET_Y`.
- La velocidad actual es `LEVELS[state.level - 1].ballSpeed`. Sustituye a `BALL_SPEED` en el saque y en el rebote con la paleta. Los rebotes en paredes y bloques conservan la magnitud.
- Un nivel está completo cuando todos sus bloques tienen `alive = false`; los `gray` cuentan.
- El bloque `gray` usa el sprite `block_gray` y `EXPLOSION_FRAMES.gray`, que ya existen en `spritesheet.js`.
- Las matrices son el diseño inicial y se pueden retocar durante la implementación sin cambiar la estructura.
- Todo acceso a `localStorage` va en `try/catch`. Si falla, `muted` vale `false` y no se guarda.

---

## Plan de implementación

1. Añadir `SOUND_FILES`, crear un `Audio` por archivo al cargar y añadir `playSound(name)`. Esta función no hace nada si `state.muted` es `true`; si no, clona el audio, llama a `play()` y captura la promesa rechazada. Llamarla con `bounce` en los rebotes de paredes y paleta, y con `break` al romper un bloque. Prueba manual: se oyen ambos sonidos y no hay errores en la consola.
2. Añadir el silencio. Leer `arkanoid:muted` al arrancar y guardarlo en `state.muted`. La tecla M (sin `e.repeat`) lo alterna y lo guarda. Dibujar "M: sonido off" en el HUD, junto a las vidas, cuando esté activo. Prueba manual: M silencia el juego y, al recargar la página, sigue silenciado.
3. Añadir `BRICK_CHARS`, `LEVELS` y `state.level`. Reescribir `createBricks()` para que construya el muro desde `LEVELS[state.level - 1].rows`, saltando los `.` y asignando `hits`. Dibujar "Nivel N" centrado en el HUD. Prueba manual: el nivel 1 se ve igual que antes y el HUD muestra "Nivel 1".
4. Usar `LEVELS[state.level - 1].ballSpeed` en `launchBall()` y `collideBallPaddle()`. Añadir la fase `'levelclear'`: al vaciarse las explosiones en `'clearing'` se pasa a `'levelclear'` si quedan niveles, o a `'won'` si era el último. Añadir `loadLevel(n)`, que fija el nivel, crea el muro, vacía las explosiones y vuelve a `'serve'` con la pelota pegada a la paleta, conservando puntaje y vidas. `handleAction()` llama a `loadLevel(state.level + 1)` en `'levelclear'`. Dibujar el overlay "Nivel N completado" con el puntaje y "Pulsa Espacio o haz clic para continuar". `resetGame()` vuelve al nivel 1. Prueba manual: al completar un nivel aparece el overlay y se pasa al siguiente con una pelota más rápida.
5. Añadir los bloques `gray`. En `collideBallBricks()`, cada golpe resta 1 a `hits` y la pelota rebota siempre. Si `hits` llega a 0, el bloque se rompe con explosión, `break` y `POINTS_PER_GRAY` puntos; si no, suena `bounce` y no suma puntos. En `drawBricks()`, un `gray` con `hits === 1` se dibuja con una capa negra de opacidad `GRAY_DAMAGED_ALPHA`. Prueba manual: en el nivel 2 el bloque gris se oscurece al primer golpe y se rompe al segundo, sumando 20.

---

## Criterios de aceptación

Sonidos:

- [x] Abrir `index.html` desde la raíz del repositorio carga el juego sin errores en la consola.
- [x] Al rebotar en la paleta suena `ball-bounce.mp3`.
- [x] Al rebotar en las paredes izquierda, derecha y superior suena `ball-bounce.mp3`.
- [x] Al romper un bloque suena `break-sound.mp3`.
- [x] Al golpear un bloque `gray` sin romperlo suena `ball-bounce.mp3` y no suena `break-sound.mp3`.
- [x] Si se rompen dos bloques muy seguidos, el segundo sonido no corta al primero.
- [x] Si se renombra un archivo de sonido, el juego sigue funcionando sin errores en la consola.
- [x] Pulsar M silencia todos los sonidos y en el HUD aparece "M: sonido off".
- [x] Volver a pulsar M reactiva el sonido y el indicador desaparece.
- [x] Al recargar la página se conserva la preferencia de silencio.
- [x] M funciona en cualquier fase, también en los overlays.

Niveles:

- [x] El HUD muestra "Nivel N" centrado y el número se actualiza al cambiar de nivel.
- [x] El nivel 1 tiene 60 bloques en 6 filas de colores, igual que en SPEC 01.
- [x] Los niveles 2 y 3 muestran muros distintos al del nivel 1 y entre sí, e incluyen bloques `gray`.
- [x] La pelota va a 360 px/s en el nivel 1, a 420 en el 2 y a 480 en el 3.
- [x] Un bloque `gray` sigue en pie tras el primer golpe y se dibuja más oscuro.
- [x] Un bloque `gray` se rompe al segundo golpe, explota y suma exactamente 20 puntos.
- [x] El resto de bloques sigue rompiéndose al primer golpe y sumando 10 puntos.
- [x] Al completar los niveles 1 y 2 aparece "Nivel N completado" solo después de que termina la última explosión.
- [x] Desde ese overlay, Espacio o clic cargan el siguiente nivel con la pelota pegada a la paleta.
- [x] Al pasar de nivel se conservan el puntaje y las vidas.
- [x] Al completar el nivel 3 aparece "¡Ganaste!" con el puntaje final.
- [x] Reiniciar desde "¡Ganaste!" o desde "Game Over" vuelve al nivel 1 con 0 puntos, 3 vidas y el muro del nivel 1.
- [x] Espacio y clic no hacen nada durante `'clearing'`.

---

## Decisiones

- **Sí:** una sola spec para sonidos y niveles. La usuaria quiso hacerlos a la vez, aunque se propuso dividirlos.
- **Sí:** `cloneNode().play()` sobre un `Audio` por archivo. Permite solapar sonidos y funciona con `file://`.
- **No:** Web Audio API. Cargar los buffers con `fetch` falla con `file://` y obligaría a usar un servidor.
- **No:** un solo `Audio` que vuelve a empezar. Cada sonido cortaría al anterior.
- **Sí:** el rebote suena en la paleta, en las paredes y en los `gray` sin romper, y la rotura suena al romper. Cada golpe tiene un único sonido.
- **No:** sonar los dos efectos al romper un bloque. Ensucia el audio.
- **Sí:** ignorar los errores de audio en silencio. El sonido es un extra y no debe romper el juego; el primer sonido llega después de Espacio o clic, así que el navegador no debería bloquearlo.
- **Sí:** silencio con la tecla M, guardado en `localStorage` (`arkanoid:muted`). Es la única preferencia que tiene sentido recordar.
- **No:** control de volumen. Basta con silencio sí/no.
- **Sí:** indicador de texto en el HUD. Es más simple que dibujar un icono.
- **Sí:** 3 niveles. Bastan para probar el avance sin diseñar demasiado.
- **Sí:** matrices de caracteres en `game.js`. Se leen y se editan fácilmente, y no hace falta otro archivo.
- **No:** `levels.js` aparte o niveles generados por código. No aportan nada con 3 niveles.
- **Sí:** velocidad fija por nivel (360/420/480). Es predecible. Sustituye la regla de SPEC 01 de velocidad constante en toda la partida por velocidad constante dentro de cada nivel.
- **No:** subir la velocidad un porcentaje por nivel. Con valores explícitos se ajusta mejor.
- **Sí:** `gray` de 2 golpes con 20 puntos y sprite oscurecido. Es el uso para el que SPEC 01 reservó ese color.
- **No:** `gray` irrompible. Obligaría a excluirlo de la condición de nivel completado.
- **Sí:** nueva fase `'levelclear'` con overlay y continuar con Espacio o clic. Sigue el patrón de fases explícitas de SPEC 02.
- **No:** pasar de nivel automáticamente tras un tiempo. Quita control a la jugadora.
- **No:** vida extra por nivel.
- **Sí:** reiniciar siempre desde el nivel 1, también tras Game Over. Es simple y no necesita guardar progreso.
- **Sí:** las matrices de los niveles 2 y 3 las propone el agente y se pueden retocar. La usuaria no definió su forma exacta.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `localStorage` deshabilitado o con error (modo privado, `file://` en algunos navegadores). | Acceso en `try/catch`; si falla, `muted` vale `false` y no se guarda. |
| El navegador rechaza `play()` y aparece "Uncaught (in promise)" en la consola. | Capturar siempre la promesa de `play()` con `.catch(() => {})`. |
| Muchos clones de `Audio` seguidos consumen memoria. | Los clones sin referencia los libera el recolector al terminar; los efectos son cortos. |
| A 480 px/s la pelota atraviesa bloques de 24 px de alto (efecto túnel). | Con `MAX_DT` de 1/30 s avanza como máximo 16 px por fotograma, menos que la altura de un bloque. |
| Doble golpe a un `gray` en fotogramas seguidos le resta las 2 vidas de golpe. | La pelota se recoloca fuera del bloque al rebotar, como en SPEC 01, y se procesa un solo rebote por fotograma. |
| Una matriz mal escrita (fila de más de 10 caracteres o carácter desconocido). | `createBricks()` ignora los caracteres que no están en `BRICK_CHARS` y los criterios de aceptación revisan los 3 muros. |

---

## Lo que **no** entra en esta spec

- Música y sonidos nuevos (vida perdida, nivel completado, Game Over).
- Control de volumen y Web Audio API.
- Bloques irrompibles, power-ups o de más de 2 golpes.
- Más de 3 niveles, editor de niveles o `levels.js`.
- Vidas extra, selección de nivel o guardar el progreso.
- Aumento de velocidad dentro de un nivel.
- Récords y pausa.

Cada una de ellas, si llega, irá en su propia spec.
