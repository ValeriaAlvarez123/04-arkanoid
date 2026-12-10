# SPEC 04 — Seis niveles y power-ups de puntos

> **Estado:** Implementado
> **Depende de:** SPEC 02, SPEC 03
> **Fecha:** 2026-12-10
> **Objetivo:** Ampliar el juego a 6 niveles con muros en forma de figura y hacer que algunos bloques rotos suelten power-ups que caen y dan +25, +50 o +100 puntos si la paleta los atrapa.

---

## Alcance

**Entra:**

Niveles:

- 3 niveles nuevos (4, 5 y 6) añadidos a `LEVELS` en `game.js`, con figuras reconocibles: corazón, carita sonriente y diamante.
- Velocidad de la pelota de 540, 600 y 660 px/s en los niveles 4, 5 y 6.
- Los niveles 1 a 5 terminan en el overlay "Nivel N completado". El nivel 6 termina en "¡Ganaste!".
- En el menú de pausa (commit `1481bb9`, hecho sin spec), los botones de nivel pasan a dos filas de 3: niveles 1–3 arriba y 4–6 abajo.
- Las teclas 1–6 eligen nivel en pausa.

Power-ups:

- Al romperse, un bloque de cualquier color (`gray` incluido) suelta un power-up con probabilidad del 15 %.
- Hay 3 tipos con distinta probabilidad, color y velocidad de caída:
  - +25: 60 %, verde, 150 px/s.
  - +50: 30 %, cian, 200 px/s.
  - +100: 10 %, dorado, 250 px/s.
- El power-up aparece centrado sobre el bloque roto y cae en línea recta.
- Se dibuja en el canvas como una cápsula (rectángulo redondeado) de su color, con el texto "+25", "+50" o "+100".
- Si toca la paleta, suma sus puntos, suena `ball-bounce.mp3` (respetando el silencio con M) y desaparece.
- Si sale por el borde inferior, desaparece sin dar puntos.
- Todos los power-ups en pantalla se borran, sin dar puntos, en cuatro casos:
  - al perder una vida;
  - al romper el último bloque (al entrar en `'clearing'`);
  - al cargar un nivel (`loadLevel`), lo que incluye cambiarlo desde la pausa;
  - al reiniciar la partida.
- En pausa, los power-ups se quedan quietos.

**Fuera de alcance (para specs futuras):**

- Power-ups con efectos de juego: paleta más grande, multibola, pelota lenta, láser, vida extra.
- Power-ups que caen del techo al azar, sin venir de un bloque.
- Sprites o imágenes nuevas para los power-ups.
- Sonido propio para atrapar power-ups.
- Textos flotantes de puntos, partículas o destellos al atraparlos.
- Más de 6 niveles, editor de niveles o `levels.js`.
- Récords y guardar el progreso entre sesiones.
- Cambios en la física de la pelota o en los bloques `gray`.

---

## Modelo de datos

```js
// Niveles nuevos, añadidos al final de LEVELS (game.js)
{ ballSpeed: 540, rows: [   // 4: corazón
  '.rrr..rrr.',
  'rrrrrrrrrr',
  'rrrrrrrrrr',
  '.pppppppp.',
  '..pppppp..',
  '....xx....',
] },
{ ballSpeed: 600, rows: [   // 5: carita sonriente
  '..yyyyyy..',
  '.yxyyyyxy.',
  'yyyyyyyyyy',
  'yxyyyyyyxy',
  '.yxxxxxxy.',
  '..yyyyyy..',
] },
{ ballSpeed: 660, rows: [   // 6: diamante
  'x...gg...x',
  '...gccg...',
  '..gcmmcg..',
  '..gcmmcg..',
  '...gccg...',
  'x...gg...x',
] },

// Power-ups (game.js)
const POWERUP_DROP_CHANCE = 0.15;
const POWERUP_W = 40;
const POWERUP_H = 18;
const POWERUP_TYPES = [
  { points: 25,  color: '#3c3', speed: 150, weight: 60 },
  { points: 50,  color: '#3cc', speed: 200, weight: 30 },
  { points: 100, color: '#fc3', speed: 250, weight: 10 },
];

// Estado del juego (cambios respecto a SPEC 03 y a la pausa)
const state = {
  powerups: [ /* { x, y, w, h, points, color, vy } */ ],
  // ...resto igual
};
```

Convenciones:

- `weight` es el peso relativo del tipo al sortear. Los pesos suman 100.
- `vy` está en px/s y se copia de `speed` del tipo. Avanza con el mismo `dt` del bucle.
- La posición inicial es `x = br.x + (br.w - POWERUP_W) / 2` e `y = br.y + (br.h - POWERUP_H) / 2`.
- Un power-up se atrapa cuando su rectángulo se solapa con el de la paleta.
- El último bloque de un nivel no suelta power-up: al pasar a `'clearing'` la lista se vacía.
- Los power-ups solo se mueven en la fase `'playing'`. Como se borran al perder una vida, en `'serve'` no hay ninguno.
- Las matrices de los niveles 4 a 6 son el diseño inicial. Se pueden retocar durante la implementación sin cambiar la estructura.
- Con 660 px/s y `MAX_DT` de 1/30 s, la pelota avanza como máximo 22 px por fotograma. Es menos que los 24 px de alto de un bloque.

---

## Plan de implementación

1. Añadir los niveles 4, 5 y 6 a `LEVELS` con sus matrices y velocidades. Prueba manual: con la pausa y las teclas 4, 5 y 6 se ve cada figura. Al completar el nivel 3 aparece "Nivel 3 completado" en lugar de "¡Ganaste!".
2. Reorganizar `pauseButtons()` en dos filas de 3 botones de nivel bajo "Cambiar de nivel:", y bajar los textos de ayuda para que no se solapen. Prueba manual: al pausar se ven "Continuar" y los 6 botones en dos filas. Cada botón carga su nivel y el nivel actual sale en verde.
3. Añadir `POWERUP_*`, `POWERUP_TYPES` y `state.powerups`. Al romper un bloque que no es el último, sortear con `POWERUP_DROP_CHANCE` y, si toca, elegir el tipo por peso y añadir el power-up. Añadir `updatePowerups(dt)`, que se llama en `'playing'`, mueve cada power-up y borra los que salen por abajo. Añadir `drawPowerups()`, que dibuja la cápsula y el texto después de las explosiones y antes de la paleta. Prueba manual: algunos bloques sueltan cápsulas de los tres colores, que caen a distintas velocidades y desaparecen abajo.
4. En `updatePowerups(dt)`, al solaparse con la paleta, sumar `points` a `state.score`, llamar a `playSound('bounce')` y quitar el power-up. Vaciar `state.powerups` en `loseLife()`, al entrar en `'clearing'` y en `loadLevel()`, que también cubre `resetGame()`. Prueba manual: al atrapar una cápsula sube el puntaje en su valor. Al perder una vida o completar el nivel desaparecen las que caían.

---

## Criterios de aceptación

Niveles:

- [x] Abrir `index.html` desde la raíz del repositorio carga el juego sin errores en la consola.
- [x] El juego tiene 6 niveles y el HUD muestra "Nivel 4", "Nivel 5" y "Nivel 6" al llegar a ellos.
- [x] El nivel 4 forma un corazón, el 5 una carita sonriente y el 6 un diamante.
- [x] Los niveles 1 a 3 siguen igual que en SPEC 03.
- [x] La pelota va a 540 px/s en el nivel 4, a 600 en el 5 y a 660 en el 6.
- [x] Al completar los niveles 1 a 5 aparece "Nivel N completado" y se pasa al siguiente conservando puntaje y vidas.
- [x] Al completar el nivel 6 aparece "¡Ganaste!" con el puntaje final.
- [x] El menú de pausa muestra "Continuar" y 6 botones de nivel en dos filas de 3, sin que se solapen con los textos.
- [x] En pausa, cada botón y cada tecla del 1 al 6 cargan su nivel.

Power-ups:

- [x] Al romper bloques, aproximadamente 1 de cada 7 suelta una cápsula centrada sobre el bloque.
- [x] Hay cápsulas verdes "+25", cian "+50" y doradas "+100", y las doradas son las menos frecuentes.
- [x] La "+100" cae más rápido que la "+50", y esta más rápido que la "+25".
- [x] Los bloques `gray` también pueden soltar cápsulas, pero solo al romperse.
- [x] Atrapar una cápsula con la paleta suma exactamente su valor al puntaje y la cápsula desaparece.
- [x] Al atrapar una cápsula suena `ball-bounce.mp3`, y no suena si el juego está silenciado con M.
- [x] Una cápsula que sale por el borde inferior desaparece, no da puntos y no quita vidas.
- [x] Al perder una vida desaparecen todas las cápsulas en pantalla.
- [x] Al romper el último bloque de un nivel desaparecen todas las cápsulas y no se suman sus puntos.
- [x] Al cambiar de nivel desde la pausa o reiniciar la partida no queda ninguna cápsula en pantalla.
- [x] En pausa las cápsulas se quedan quietas y al continuar siguen cayendo desde donde estaban.
- [x] Romper un bloque sigue sumando 10 puntos (20 si es `gray`), además de lo que den las cápsulas.

---

## Decisiones

- **Sí:** una sola spec para niveles y power-ups. La usuaria los pidió juntos y solo cambian `game.js`.
- **Sí:** figuras de corazón, carita y diamante propuestas por el agente. La usuaria delegó el diseño; se pueden retocar.
- **Sí:** las figuras usan bloques `gray` para detalles (punta, ojos y boca, esquinas). Dan dificultad sin nuevos tipos de bloque.
- **Sí:** velocidad 540/600/660. Sigue la subida de 60 px/s por nivel de SPEC 03 y no provoca efecto túnel.
- **No:** quedarse en 480 o subir más despacio. La progresión de SPEC 03 ya era de 60 en 60.
- **Sí:** los power-ups salen de bloques rotos. La usuaria lo eligió frente a que caigan del techo al azar.
- **No:** power-ups desde el techo en momentos aleatorios. Se descartó al elegir el origen en los bloques.
- **Sí:** 3 tipos (+25, +50, +100) con 60/30/10 % y 15 % de probabilidad de soltar. Salen unos 9 por nivel y los grandes son raros.
- **Sí:** caída más rápida cuanto más valioso (150/200/250 px/s). El premio grande cuesta más atraparlo.
- **Sí:** cápsula dibujada con su valor escrito. El spritesheet no trae sprites de power-up y el valor se lee a simple vista.
- **No:** reutilizar `block_<color>` en pequeño. Sin texto no se distingue el valor.
- **Sí:** reutilizar `ball-bounce.mp3` al atrapar. Da respuesta sonora sin añadir archivos.
- **Sí:** borrar las cápsulas al perder una vida, al terminar el nivel y al cambiar o reiniciar. Evita puntos "gratis" tras ganar y estados raros entre niveles.
- **No:** dejar caer las cápsulas tras perder una vida. Complicaría la fase `'serve'`.
- **Sí:** menú de pausa en dos filas de 3. Seis botones de 120 px con sus huecos ocupan los 800 px del canvas.
- **No:** una fila de botones más estrechos. Queda apretada y obliga a acortar el texto.
- **Sí:** el último bloque no suelta power-up. La lista se vacía al pasar a `'clearing'`, así que soltarlo no serviría de nada.
- **Nota:** la pausa con selector de nivel (commit `1481bb9`) se hizo sin spec, a petición de la usuaria. Esta spec solo modifica su disposición.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Sin sorteo determinista, los criterios de probabilidad son difíciles de comprobar. | Los criterios piden frecuencias aproximadas. Para probar, se puede subir `POWERUP_DROP_CHANCE` a 1 temporalmente. |
| A 660 px/s la pelota es difícil de seguir y la jugadora pierde vidas al ir por una cápsula. | Es parte de la dificultad. Las velocidades son constantes en `LEVELS` y se pueden ajustar. |
| Una cápsula rápida atraviesa la paleta sin solaparse en ningún fotograma. | A 250 px/s y `MAX_DT` de 1/30 s avanza como máximo 8,3 px por fotograma, menos que los 16 px de alto de la paleta. |
| El texto "+100" no cabe en una cápsula de 40 px. | Usar una fuente monoespaciada de 12–13 px. Si no cabe, ajustar `POWERUP_W` en la implementación. |
| Una matriz mal escrita deforma la figura. | `createBricks()` ya ignora caracteres desconocidos y lo que pase de 10×6. Los criterios revisan cada figura. |

---

## Lo que **no** entra en esta spec

- Power-ups con efectos (paleta grande, multibola, láser, vida extra).
- Power-ups que caen del techo al azar.
- Sprites o sonidos nuevos para los power-ups.
- Textos flotantes, partículas o destellos.
- Más de 6 niveles, editor de niveles o `levels.js`.
- Récords y guardar progreso.

Cada una de ellas, si llega, irá en su propia spec.
