// Constantes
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
const ROW_COLORS = [ 'red', 'yellow', 'cyan', 'magenta', 'hotpink', 'green' ];

const PADDLE_W = 120;
const PADDLE_H = 16;
const PADDLE_Y = 560;
const PADDLE_SPEED = 480;         // px/s con teclado

const BALL_SIZE = 12;
const BALL_SPEED = 360;           // px/s, constante toda la partida
const MAX_BOUNCE_ANGLE = Math.PI / 3; // 60° respecto a la vertical en el borde de la paleta

const START_LIVES = 3;
const POINTS_PER_BRICK = 10;

const MAX_DT = 1 / 30;            // límite del delta por fotograma (evita el efecto túnel)

// Estado del juego
const state = {
  phase: 'serve',                 // 'serve' | 'playing' | 'gameover' | 'won'
  score: 0,
  lives: START_LIVES,
  paddle: { x: 340, y: PADDLE_Y, w: PADDLE_W, h: PADDLE_H },
  ball: { x: 0, y: 0, vx: 0, vy: 0, size: BALL_SIZE },
  bricks: [],
  input: { left: false, right: false, mouseX: null },
};

const canvas = document.getElementById( 'game' );
const ctx = canvas.getContext( '2d' );

let lastTime = null;

function createBricks() {
  const bricks = [];
  for ( let row = 0; row < BRICK_ROWS; row++ ) {
    for ( let col = 0; col < BRICK_COLS; col++ ) {
      bricks.push( {
        x: BRICK_OFFSET_X + col * ( BRICK_W + BRICK_GAP ),
        y: BRICK_OFFSET_Y + row * ( BRICK_H + BRICK_GAP ),
        w: BRICK_W,
        h: BRICK_H,
        color: ROW_COLORS[ row ],
        alive: true,
      } );
    }
  }
  return bricks;
}

function update( dt ) {
}

function drawBricks() {
  for ( const b of state.bricks ) {
    if ( !b.alive ) continue;
    drawSprite( ctx, 'block_' + b.color, b.x, b.y, b.w, b.h );
  }
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect( 0, 0, CANVAS_W, CANVAS_H );

  drawBricks();
}

state.bricks = createBricks();

function loop( now ) {
  if ( lastTime === null ) lastTime = now;
  const dt = Math.min( ( now - lastTime ) / 1000, MAX_DT );
  lastTime = now;

  update( dt );
  draw();

  requestAnimationFrame( loop );
}

loadSpritesheet( () => {
  requestAnimationFrame( loop );
} );
