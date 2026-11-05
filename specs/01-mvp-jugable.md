# SPEC 01 — MVP jugable de Arkanoid

> **Estado:** Implementado
> **Depende de:** Ninguna
> **Fecha:** 2026-10-29
> **Objetivo:** Una partida jugable de un solo nivel en un canvas de 800×600, con paleta, pelota, un muro de 10×6 bloques, 3 vidas, puntaje y un overlay de fin de partida.

---

## Alcance

**Entra:**

- `index.html` en la raíz del repositorio con un `<canvas>` de 800×600 px.
- `game.js` como script clásico (sin módulos ES) con toda la lógica del juego.
- Carga de `assets/spritesheet.js` y uso de `loadSpritesheet`, `drawSprite` y `drawFrame`.
- Un único nivel: muro de 10 columnas × 6 filas, con un color por fila.
- Paleta controlada con teclado (flechas ← → y A/D) y ratón a la vez.
- Pelota pegada a la paleta al inicio y tras perder una vida; se lanza con Espacio o clic.
- Rebote en la paleta según el punto de impacto (centro = vertical, bordes = más inclinado).
- Rebote en las paredes izquierda, derecha y superior.
- Colisión pelota–bloque: el bloque se rompe con un golpe, suma 10 puntos y la pelota rebota.
- 3 vidas: si la pelota sale por abajo se pierde una vida.
- HUD dibujado en la franja superior del canvas: puntaje a la izquierda y vidas a la derecha.
- Overlay sobre el propio canvas para "Game Over" (0 vidas) y "¡Ganaste!" (sin bloques), con el puntaje final.
- Reinicio desde el overlay con Espacio o clic: restablece vidas, puntaje y muro.

**Fuera de alcance (para specs futuras):**

- Animación de explosión al romper un bloque (`EXPLOSION_FRAMES`).
- Sonidos (`ball-bounce.mp3` y `break-sound.mp3`).
- Varios niveles o avance de nivel.
- Pantallas separadas de inicio, victoria o Game Over (solo overlay).
- Pausa.
- Aumento de velocidad de la pelota.
- Puntaje distinto por color, combos o multiplicadores.
- Récords o cualquier persistencia (localStorage, etc.).
- Power-ups, bloques irrompibles o de varios golpes (el color `gray` queda reservado).
- Controles táctiles y diseño responsive.
- Botón para silenciar el audio.

---

## Modelo de datos

```js
// Constantes (game.js)
const CANVAS_W = 800;
const CANVAS_H = 600;
const HUD_H = 40;                 // franja superior para puntaje y vidas

const BRICK_COLS = 10;
const BRICK_ROWS = 6;
const BRICK_W = 72;
const BRICK_H = 24;
const BRICK_GAP = 4;
const BRICK_OFFSET_X = 22;        // (800 - (10*72 + 9*4)) / 2
const BRICK_OFFSET_Y = 60;
const ROW_COLORS = ['red', 'yellow', 'cyan', 'magenta', 'hotpink', 'green'];

const PADDLE_W = 120;
const PADDLE_H = 16;
const PADDLE_Y = 560;
const PADDLE_SPEED = 480;         // px/s con teclado

const BALL_SIZE = 12;
const BALL_SPEED = 360;           // px/s, constante toda la partida
const MAX_BOUNCE_ANGLE = Math.PI / 3; // 60° respecto a la vertical en el borde de la paleta

const START_LIVES = 3;
const POINTS_PER_BRICK = 10;

// Estado del juego
const state = {
  phase: 'serve',                 // 'serve' | 'playing' | 'gameover' | 'won'
  score: 0,
  lives: START_LIVES,
  paddle: { x: 340, y: PADDLE_Y, w: PADDLE_W, h: PADDLE_H },
  ball: { x: 0, y: 0, vx: 0, vy: 0, size: BALL_SIZE },
  bricks: [ /* { x, y, w, h, color, alive: true } */ ],
  input: { left: false, right: false, mouseX: null },
};
```

Convenciones:

- Coordenadas con origen arriba a la izquierda.
- Velocidades en píxeles por segundo; el bucle usa `requestAnimationFrame` con delta de tiempo.
- En la fase `serve` la pelota se mantiene centrada sobre la paleta.
- Los valores numéricos de tamaño y velocidad son los iniciales; se pueden ajustar durante la implementación si el juego no se siente bien, sin cambiar la estructura.

---

## Plan de implementación

Requisito previo: el repositorio necesita `git init` antes de ejecutar `/spec-impl`.

1. Crear `index.html` con el `<canvas id="game">` de 800×600 y la carga de `assets/spritesheet.js` y `game.js`. Crear `game.js` con las constantes, `state`, el bucle `requestAnimationFrame` y un fondo dibujado tras `loadSpritesheet`. Prueba manual: abrir `index.html` y ver el canvas sin errores en consola.
2. Generar el muro de 10×6 bloques con un color por fila y dibujarlo con `drawSprite('block_<color>', …)`. Prueba manual: se ven 60 bloques en 6 filas de colores.
3. Dibujar la paleta y moverla con flechas/A-D y con el ratón, limitada a los bordes del canvas. Prueba manual: ambos controles mueven la paleta y no sale de la pantalla.
4. Dibujar la pelota en fase `serve`, pegada a la paleta, y lanzarla con Espacio o clic. Añadir el movimiento y el rebote en las paredes izquierda, derecha y superior. Prueba manual: la pelota sale hacia arriba y rebota en las paredes.
5. Añadir la colisión pelota–paleta con ángulo según el punto de impacto. Prueba manual: golpear con el borde inclina más la salida que golpear con el centro.
6. Añadir la colisión pelota–bloque: marcar `alive = false`, rebotar y sumar 10 puntos. Prueba manual: los bloques desaparecen al golpearlos.
7. Dibujar el HUD con puntaje y vidas en la franja superior. Implementar la pérdida de vida al salir la pelota por abajo y el regreso a la fase `serve`. Prueba manual: el contador de vidas baja y la pelota vuelve a la paleta.
8. Implementar las fases `gameover` y `won` con su overlay y el reinicio con Espacio o clic. Prueba manual: perder 3 vidas muestra "Game Over" y romper todo muestra "¡Ganaste!"; ambos reinician la partida.

---

## Criterios de aceptación

- [x] Abrir `index.html` desde la raíz del repositorio carga el juego sin errores en la consola.
- [x] El canvas mide exactamente 800×600 px.
- [x] Al iniciar se muestran 60 bloques en 10 columnas y 6 filas, con los colores red, yellow, cyan, magenta, hotpink y green de arriba a abajo.
- [x] La paleta se mueve con las flechas ← →, con A/D y con el ratón, y nunca sale del canvas.
- [x] Al inicio la pelota está sobre la paleta y la acompaña hasta pulsar Espacio o hacer clic.
- [x] La pelota rebota en las paredes izquierda, derecha y superior.
- [x] Golpear la paleta cerca del borde produce un ángulo de salida mayor que golpearla en el centro.
- [x] Cada bloque golpeado desaparece al primer golpe y suma exactamente 10 puntos.
- [x] Al romper un bloque no se reproduce ninguna animación ni sonido.
- [x] El HUD muestra el puntaje a la izquierda y las vidas a la derecha, y ambos se actualizan al momento.
- [x] La partida empieza con 3 vidas.
- [x] Si la pelota sale por abajo se resta una vida y la pelota vuelve a quedar pegada a la paleta.
- [x] Con 0 vidas aparece un overlay de "Game Over" con el puntaje final.
- [x] Al romper los 60 bloques aparece un overlay de "¡Ganaste!" con el puntaje final (600).
- [x] Desde cualquiera de los dos overlays, Espacio o clic reinician la partida con 3 vidas, 0 puntos y el muro completo.
- [x] La velocidad de la pelota es la misma al principio y al final de la partida.

---

## Decisiones

- **Sí:** `index.html` + `game.js` como script clásico. Separa marcado y lógica y es coherente con `spritesheet.js`, que también es un script clásico con globales.
- **No:** todo el JS inline en `index.html`. Dificulta leer y revisar los diffs.
- **No:** módulos ES. Exigirían servidor por CORS al abrir con `file://` y no aportan nada con un solo archivo de lógica.
- **Sí:** un solo nivel de 10×6 bloques. Basta para validar el juego; los niveles van en otra spec.
- **Sí:** teclado y ratón a la vez. Coste mínimo y cada jugadora usa el que prefiera.
- **Sí:** pelota pegada a la paleta hasta Espacio/clic. Da tiempo a prepararse tras perder una vida.
- **No:** saque automático. Quita control a la jugadora.
- **Sí:** ángulo de rebote según el punto de impacto en la paleta. Es lo que permite apuntar.
- **No:** reflexión simple. Las trayectorias se vuelven repetitivas y el juego se atasca.
- **Sí:** puntaje plano de 10 puntos por bloque. Suficiente para el MVP.
- **Sí:** overlay sobre el canvas para Game Over y Victoria. Evita gestionar pantallas separadas.
- **No:** pantallas dedicadas de inicio/fin. Se dejan para una spec futura.
- **Sí:** reinicio con Espacio o clic desde el overlay, sin recargar la página.
- **Sí:** velocidad constante de la pelota. Simple y predecible.
- **No:** pausa. Fuera del MVP.
- **Sí:** HUD dibujado dentro del canvas, en una franja superior de 40 px.
- **Sí:** colores sin `gray`. Queda reservado para futuros bloques especiales, y su explosión reutiliza los cuadros de la roja.
- **No (por ahora):** explosiones y sonidos. Se decidió dejarlos fuera del MVP para centrarse en la jugabilidad; irán en una spec posterior.
- **Sí:** velocidades en px/s con delta de tiempo. El juego va igual en pantallas de 60 Hz y de 144 Hz.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| La pelota atraviesa bloques o la paleta si un fotograma tarda mucho (efecto túnel). | Limitar el delta de tiempo por fotograma (p. ej. máximo 1/30 s). |
| Rebote casi horizontal que deja la pelota rebotando de lado a lado sin fin. | `MAX_BOUNCE_ANGLE` limita el ángulo a 60° respecto a la vertical. |
| Doble colisión con dos bloques en el mismo fotograma invierte dos veces la dirección. | Procesar como máximo un rebote contra bloques por fotograma. |
| Abrir el HTML fuera de la raíz rompe la ruta relativa del spritesheet. | `index.html` vive en la raíz del repositorio, como exige `spritesheet.js`. |

---

## Lo que **no** entra en esta spec

- Animación de explosión al romper bloques.
- Sonidos.
- Varios niveles.
- Pantallas separadas de inicio, victoria o derrota.
- Pausa.
- Aumento de velocidad.
- Récords y persistencia.
- Power-ups y bloques especiales.
- Controles táctiles.
- Control de volumen o silencio.

Cada una de ellas, si llega, irá en su propia spec.
