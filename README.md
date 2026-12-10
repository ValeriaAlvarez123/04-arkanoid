# Juego de Arkanoid

Juego estilo Arkanoid/Breakout para navegador, hecho en HTML y JavaScript puro sobre un `<canvas>` de 800×600. No necesita instalación, compilación ni dependencias.

## Cómo jugar

Abre `index.html` directamente en el navegador. También puedes servir la carpeta con cualquier servidor estático, por ejemplo:

```bash
npx serve .
```

La página tiene que estar en la raíz del repositorio, porque los recursos se cargan con rutas relativas (`assets/...`).

### Controles

| Acción | Teclado | Ratón |
| ------ | ------- | ----- |
| Mover la paleta | `←` / `→` o `A` / `D` | Mover el cursor |
| Lanzar la pelota / continuar / reiniciar | `Espacio` | Clic |
| Pausar / reanudar | `P` o `Esc` (`Espacio` también reanuda) | — |
| Elegir nivel (en pausa) | `1` a `6` | Botones del menú de pausa |
| Silenciar / activar sonido | `M` (se recuerda entre partidas) | — |

### Reglas

- Empiezas con **3 vidas**. Pierdes una cada vez que la pelota cae por abajo.
- Cada bloque roto da **10 puntos**. Los bloques grises necesitan **2 golpes** y dan **20**.
- Al romper un bloque, a veces cae una **cápsula** de puntos. Atrápala con la paleta para sumar sus puntos:
  - Verde: **+25** (la más común y la más lenta).
  - Cian: **+50**.
  - Dorada: **+100** (la más rara y la más rápida).
- Las cápsulas que caen por abajo se pierden, pero no te quitan vidas.
- Al completar un nivel pasas al siguiente con el mismo puntaje y las mismas vidas. Ganas al terminar el nivel 6.

### Niveles

| Nivel | Muro | Velocidad de la pelota |
| ----- | ---- | ---------------------- |
| 1 | Muro completo de 6 filas de colores | 360 px/s |
| 2 | Pirámide con punta gris | 420 px/s |
| 3 | Muro con esquinas y centro grises, y huecos abajo | 480 px/s |
| 4 | Corazón | 540 px/s |
| 5 | Carita sonriente | 600 px/s |
| 6 | Diamante | 660 px/s |

## Estructura del proyecto

```
index.html              Página con el canvas; carga los dos scripts
game.js                 Toda la lógica del juego (script clásico, sin módulos)
assets/
  spritesheet.js        Sprites, animaciones de explosión y funciones de dibujo
  spritesheet-breakout.png
  sounds/               ball-bounce.mp3, break-sound.mp3
specs/                  Especificaciones de cada funcionalidad (01 a 04)
.claude/skills/         Skills de Claude Code (spec, spec-impl, gato)
.agents/skills/         Copia de las skills spec y spec-impl
skills-lock.json        Versiones fijadas de las skills instaladas
CLAUDE.md               Guía para Claude Code
```

## Desarrollo basado en specs

Cada funcionalidad se define primero en una spec (`specs/NN-slug.md`) y después se implementa:

1. `/spec <descripción>`: Claude hace preguntas y redacta la spec en estado `Borrador`. No escribe código.
2. Una persona la revisa y cambia su estado a `Aprobado`.
3. `/spec-impl NN-slug`: Claude crea la rama `spec-NN-slug` e implementa el plan paso a paso, con pausas para revisar cada diff.
4. Al verificar los criterios de aceptación, la spec pasa a `Implementado` y la rama se fusiona.

| Spec | Contenido |
| ---- | --------- |
| [01 — MVP jugable](specs/01-mvp-jugable.md) | Paleta, pelota, muro, vidas, puntaje y fin de partida |
| [02 — Explosión de bloques](specs/02-explosion-bloques.md) | Animación al romper bloques |
| [03 — Sonidos y niveles](specs/03-sonidos-y-niveles.md) | Efectos de sonido, silencio con M, 3 niveles y bloques grises |
| [04 — Niveles y power-ups](specs/04-niveles-y-power-ups.md) | 6 niveles con figuras, selector de nivel en pausa y cápsulas de puntos |

Las skills `spec` y `spec-impl` vienen de [Klerith/fernando-skills](https://github.com/Klerith/fernando-skills).
