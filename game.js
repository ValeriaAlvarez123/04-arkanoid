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

const EXPLOSION_FRAME_MS = EXPLOSION_DURATION / 4;   // 37,5 ms por cuadro

const SOUND_FILES = {
  bounce: 'assets/sounds/ball-bounce.mp3',
  break: 'assets/sounds/break-sound.mp3',
};
const MUTED_KEY = 'arkanoid:muted';    // valor guardado: 'true' | 'false'

// Estado del juego
const state = {
  phase: 'serve',                 // 'serve' | 'playing' | 'clearing' | 'gameover' | 'won'
  score: 0,
  lives: START_LIVES,
  paddle: { x: 340, y: PADDLE_Y, w: PADDLE_W, h: PADDLE_H },
  ball: { x: 0, y: 0, vx: 0, vy: 0, size: BALL_SIZE },
  bricks: [],
  input: { left: false, right: false, mouseX: null },
  explosions: [],                 // { x, y, w, h, color, elapsed }
  muted: false,                   // se inicializa desde localStorage al arrancar
};

const canvas = document.getElementById( 'game' );
const ctx = canvas.getContext( '2d' );

let lastTime = null;

// Un Audio por archivo; cada reproducción usa un clon para que los sonidos se puedan solapar
const sounds = {};
for ( const name in SOUND_FILES ) {
  sounds[ name ] = new Audio( SOUND_FILES[ name ] );
}

function playSound( name ) {
  if ( state.muted ) return;
  const base = sounds[ name ];
  if ( !base ) return;
  // Si el navegador bloquea el audio o el archivo no existe, se ignora y el juego sigue sin sonido
  base.cloneNode().play().catch( () => {} );
}

// Si localStorage no está disponible, el sonido empieza activo y la preferencia no se guarda
function loadMuted() {
  try {
    return localStorage.getItem( MUTED_KEY ) === 'true';
  } catch ( e ) {
    return false;
  }
}

function toggleMute() {
  state.muted = !state.muted;
  try {
    localStorage.setItem( MUTED_KEY, String( state.muted ) );
  } catch ( e ) {
    // Sin persistencia: el cambio solo dura hasta recargar la página
  }
}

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

function updatePaddle( dt ) {
  const p = state.paddle;
  const input = state.input;

  if ( input.mouseX !== null ) {
    // El ratón coloca la paleta centrada en el cursor; se consume para que el teclado siga funcionando
    p.x = input.mouseX - p.w / 2;
    input.mouseX = null;
  }

  let dir = 0;
  if ( input.left ) dir -= 1;
  if ( input.right ) dir += 1;
  p.x += dir * PADDLE_SPEED * dt;

  p.x = Math.max( 0, Math.min( CANVAS_W - p.w, p.x ) );
}

function stickBallToPaddle() {
  const b = state.ball;
  const p = state.paddle;
  b.x = p.x + p.w / 2 - b.size / 2;
  b.y = p.y - b.size;
  b.vx = 0;
  b.vy = 0;
}

function launchBall() {
  if ( state.phase !== 'serve' ) return;
  state.ball.vx = 0;
  state.ball.vy = -BALL_SPEED;
  state.phase = 'playing';
}

function updateBall( dt ) {
  const b = state.ball;

  b.x += b.vx * dt;
  b.y += b.vy * dt;

  // Paredes izquierda, derecha y superior (el techo es el borde inferior del HUD)
  if ( b.x < 0 ) {
    b.x = 0;
    b.vx = Math.abs( b.vx );
    playSound( 'bounce' );
  } else if ( b.x + b.size > CANVAS_W ) {
    b.x = CANVAS_W - b.size;
    b.vx = -Math.abs( b.vx );
    playSound( 'bounce' );
  }
  if ( b.y < HUD_H ) {
    b.y = HUD_H;
    b.vy = Math.abs( b.vy );
    playSound( 'bounce' );
  }

  collideBallBricks();
  if ( state.phase !== 'playing' ) return;
  collideBallPaddle();

  if ( b.y > CANVAS_H ) {
    loseLife();
  }
}

function loseLife() {
  state.lives -= 1;
  if ( state.lives <= 0 ) {
    state.phase = 'gameover';
    return;
  }
  state.phase = 'serve';
  stickBallToPaddle();
}

function resetGame() {
  state.score = 0;
  state.lives = START_LIVES;
  state.bricks = createBricks();
  state.explosions = [];
  state.phase = 'serve';
  stickBallToPaddle();
}

// Espacio o clic: lanza la pelota en 'serve' y reinicia la partida desde un overlay.
// En 'playing' y 'clearing' no hace nada.
function handleAction() {
  if ( state.phase === 'serve' ) {
    launchBall();
  } else if ( state.phase === 'gameover' || state.phase === 'won' ) {
    resetGame();
  }
}

function collideBallBricks() {
  const b = state.ball;

  for ( const br of state.bricks ) {
    if ( !br.alive ) continue;
    if ( b.x + b.size <= br.x || b.x >= br.x + br.w ) continue;
    if ( b.y + b.size <= br.y || b.y >= br.y + br.h ) continue;

    br.alive = false;
    state.explosions.push( { x: br.x, y: br.y, w: br.w, h: br.h, color: br.color, elapsed: 0 } );
    state.score += POINTS_PER_BRICK;
    playSound( 'break' );

    if ( state.bricks.every( ( other ) => !other.alive ) ) {
      state.phase = 'clearing';   // se pasa a 'won' cuando termine la última explosión
      return;
    }

    // Rebota en el eje con menor solapamiento (lateral u horizontal)
    const overlapX = Math.min( b.x + b.size - br.x, br.x + br.w - b.x );
    const overlapY = Math.min( b.y + b.size - br.y, br.y + br.h - b.y );

    if ( overlapX < overlapY ) {
      if ( b.vx > 0 ) {
        b.x = br.x - b.size;
      } else {
        b.x = br.x + br.w;
      }
      b.vx = -b.vx;
    } else {
      if ( b.vy > 0 ) {
        b.y = br.y - b.size;
      } else {
        b.y = br.y + br.h;
      }
      b.vy = -b.vy;
    }

    // Como máximo un rebote contra bloques por fotograma
    return;
  }
}

function collideBallPaddle() {
  const b = state.ball;
  const p = state.paddle;

  if ( b.vy <= 0 ) return;
  if ( b.x + b.size < p.x || b.x > p.x + p.w ) return;
  if ( b.y + b.size < p.y || b.y > p.y + p.h ) return;

  // -1 en el borde izquierdo, 0 en el centro, 1 en el borde derecho
  const hit = ( ( b.x + b.size / 2 ) - ( p.x + p.w / 2 ) ) / ( p.w / 2 );
  const angle = Math.max( -1, Math.min( 1, hit ) ) * MAX_BOUNCE_ANGLE;

  b.vx = BALL_SPEED * Math.sin( angle );
  b.vy = -BALL_SPEED * Math.cos( angle );
  b.y = p.y - b.size;
  playSound( 'bounce' );
}

// Avanza las explosiones en curso y elimina las terminadas (se llama en todas las fases)
function updateExplosions( dt ) {
  for ( const ex of state.explosions ) {
    ex.elapsed += dt * 1000;
  }
  state.explosions = state.explosions.filter( ( ex ) => ex.elapsed < EXPLOSION_DURATION );
}

function update( dt ) {
  updatePaddle( dt );
  updateExplosions( dt );

  if ( state.phase === 'serve' ) {
    stickBallToPaddle();
  } else if ( state.phase === 'playing' ) {
    updateBall( dt );
  } else if ( state.phase === 'clearing' ) {
    // La pelota queda congelada; se espera a que termine la última explosión
    if ( state.explosions.length === 0 ) {
      state.phase = 'won';
    }
  }
}

function drawBricks() {
  for ( const b of state.bricks ) {
    if ( !b.alive ) continue;
    drawSprite( ctx, 'block_' + b.color, b.x, b.y, b.w, b.h );
  }
}

function drawExplosions() {
  for ( const ex of state.explosions ) {
    const frame = Math.min( 3, Math.floor( ex.elapsed / EXPLOSION_FRAME_MS ) );
    drawFrame( ctx, EXPLOSION_FRAMES[ ex.color ][ frame ], ex.x, ex.y, ex.w, ex.h );
  }
}

function drawPaddle() {
  const p = state.paddle;
  drawSprite( ctx, 'paddle', p.x, p.y, p.w, p.h );
}

function drawBall() {
  const b = state.ball;
  drawSprite( ctx, 'ball', b.x, b.y, b.size, b.size );
}

function drawHud() {
  ctx.strokeStyle = '#444';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo( 0, HUD_H - 0.5 );
  ctx.lineTo( CANVAS_W, HUD_H - 0.5 );
  ctx.stroke();

  ctx.fillStyle = '#fff';
  ctx.font = '20px monospace';
  ctx.textBaseline = 'middle';

  ctx.textAlign = 'left';
  ctx.fillText( 'Puntos: ' + state.score, 16, HUD_H / 2 );

  // Vidas como pelotitas, alineadas a la derecha
  const size = 16;
  const gap = 6;
  const iconsW = state.lives * size + Math.max( 0, state.lives - 1 ) * gap;
  const iconsX = CANVAS_W - 16 - iconsW;
  for ( let i = 0; i < state.lives; i++ ) {
    drawSprite( ctx, 'ball', iconsX + i * ( size + gap ), ( HUD_H - size ) / 2, size, size );
  }

  ctx.textAlign = 'right';
  ctx.fillText( 'Vidas:', iconsX - 10, HUD_H / 2 );

  if ( state.muted ) {
    const livesLabelW = ctx.measureText( 'Vidas:' ).width;
    ctx.fillStyle = '#aaa';
    ctx.font = '16px monospace';
    ctx.fillText( 'M: sonido off', iconsX - 10 - livesLabelW - 20, HUD_H / 2 );
  }
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect( 0, 0, CANVAS_W, CANVAS_H );

  drawHud();
  drawBricks();
  drawExplosions();
  drawPaddle();
  drawBall();

  if ( state.phase === 'gameover' ) {
    drawOverlay( 'Game Over' );
  } else if ( state.phase === 'won' ) {
    drawOverlay( '¡Ganaste!' );
  }
}

function drawOverlay( title ) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect( 0, 0, CANVAS_W, CANVAS_H );

  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = 'bold 48px monospace';
  ctx.fillText( title, CANVAS_W / 2, CANVAS_H / 2 - 50 );

  ctx.font = '24px monospace';
  ctx.fillText( 'Puntaje final: ' + state.score, CANVAS_W / 2, CANVAS_H / 2 + 10 );

  ctx.font = '18px monospace';
  ctx.fillText( 'Pulsa Espacio o haz clic para jugar de nuevo', CANVAS_W / 2, CANVAS_H / 2 + 60 );
}

// Entrada
function setKey( code, pressed ) {
  if ( code === 'ArrowLeft' || code === 'KeyA' ) {
    state.input.left = pressed;
    return true;
  }
  if ( code === 'ArrowRight' || code === 'KeyD' ) {
    state.input.right = pressed;
    return true;
  }
  return false;
}

window.addEventListener( 'keydown', ( e ) => {
  if ( e.code === 'Space' ) {
    e.preventDefault();
    if ( !e.repeat ) handleAction();
    return;
  }
  if ( e.code === 'KeyM' ) {
    if ( !e.repeat ) toggleMute();
    return;
  }
  if ( setKey( e.code, true ) ) e.preventDefault();
} );

window.addEventListener( 'keyup', ( e ) => {
  if ( setKey( e.code, false ) ) e.preventDefault();
} );

canvas.addEventListener( 'mousemove', ( e ) => {
  const rect = canvas.getBoundingClientRect();
  state.input.mouseX = ( e.clientX - rect.left ) * ( CANVAS_W / rect.width );
} );

canvas.addEventListener( 'mousedown', () => {
  handleAction();
} );

state.muted = loadMuted();
state.bricks = createBricks();
stickBallToPaddle();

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
