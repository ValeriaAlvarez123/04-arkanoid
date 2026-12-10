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

const GRAY_HITS = 2;
const POINTS_PER_GRAY = 20;            // el resto de bloques sigue dando POINTS_PER_BRICK (10)
const GRAY_DAMAGED_ALPHA = 0.35;       // capa negra sobre el sprite tras el primer golpe

// Carácter de la matriz → color del bloque; '.' = hueco
const BRICK_CHARS = {
  r: 'red', y: 'yellow', c: 'cyan', m: 'magenta',
  p: 'hotpink', g: 'green', x: 'gray',
};

// Cada nivel: hasta BRICK_ROWS filas de BRICK_COLS caracteres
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
];

const PADDLE_W = 120;
const PADDLE_H = 16;
const PADDLE_Y = 560;
const PADDLE_SPEED = 480;         // px/s con teclado

const BALL_SIZE = 12;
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
const HUD_SOUND_ON_TEXT = 'M: Sonido ON';    // indicador del HUD con sonido activo
const HUD_SOUND_OFF_TEXT = 'M: Sonido OFF';  // indicador del HUD con sonido silenciado

// Power-ups: cápsulas que suelta un bloque al romperse y dan puntos al atraparlas
const POWERUP_DROP_CHANCE = 0.15;
const POWERUP_W = 40;
const POWERUP_H = 18;
const POWERUP_TYPES = [                // weight: peso relativo al sortear el tipo (suman 100)
  { points: 25,  color: '#3c3', speed: 150, weight: 60 },
  { points: 50,  color: '#3cc', speed: 200, weight: 30 },
  { points: 100, color: '#fc3', speed: 250, weight: 10 },
];

// Menú de pausa: botones dibujados en el canvas
const PAUSE_PHASES = [ 'serve', 'playing', 'clearing' ];   // fases en las que se puede pausar
const BTN_W = 200;
const BTN_H = 44;
const BTN_GAP = 16;
const LEVEL_BTN_W = 120;
const LEVEL_BTNS_PER_ROW = 3;
const LEVEL_BTNS_Y = 350;              // y de la primera fila de botones de nivel

// Estado del juego
const state = {
  phase: 'serve',                 // 'serve' | 'playing' | 'clearing' | 'levelclear' | 'gameover' | 'won'
  level: 1,                       // 1..LEVELS.length
  score: 0,
  lives: START_LIVES,
  paddle: { x: 340, y: PADDLE_Y, w: PADDLE_W, h: PADDLE_H },
  ball: { x: 0, y: 0, vx: 0, vy: 0, size: BALL_SIZE },
  bricks: [],                     // { x, y, w, h, color, alive, hits }
  input: { left: false, right: false, mouseX: null },
  explosions: [],                 // { x, y, w, h, color, elapsed }
  powerups: [],                   // { x, y, w, h, points, color, vy }
  muted: false,                   // se inicializa desde localStorage al arrancar
  paused: false,                  // congela el juego y muestra el menú de pausa
  hoverButton: null,              // id del botón bajo el cursor en el menú de pausa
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

// Construye el muro del nivel actual a partir de su matriz.
// Se ignoran los '.', los caracteres desconocidos y lo que exceda BRICK_ROWS × BRICK_COLS.
function createBricks() {
  const rows = LEVELS[ state.level - 1 ].rows;
  const bricks = [];
  for ( let row = 0; row < Math.min( rows.length, BRICK_ROWS ); row++ ) {
    for ( let col = 0; col < Math.min( rows[ row ].length, BRICK_COLS ); col++ ) {
      const color = BRICK_CHARS[ rows[ row ][ col ] ];
      if ( !color ) continue;
      bricks.push( {
        x: BRICK_OFFSET_X + col * ( BRICK_W + BRICK_GAP ),
        y: BRICK_OFFSET_Y + row * ( BRICK_H + BRICK_GAP ),
        w: BRICK_W,
        h: BRICK_H,
        color,
        alive: true,
        hits: color === 'gray' ? GRAY_HITS : 1,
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

// Velocidad de la pelota en px/s, fija dentro de cada nivel
function currentBallSpeed() {
  return LEVELS[ state.level - 1 ].ballSpeed;
}

function launchBall() {
  if ( state.phase !== 'serve' ) return;
  state.ball.vx = 0;
  state.ball.vy = -currentBallSpeed();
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
  state.powerups = [];
  state.lives -= 1;
  if ( state.lives <= 0 ) {
    state.phase = 'gameover';
    return;
  }
  state.phase = 'serve';
  stickBallToPaddle();
}

// Carga el nivel n conservando puntaje y vidas
function loadLevel( n ) {
  state.level = n;
  state.bricks = createBricks();
  state.explosions = [];
  state.powerups = [];
  state.phase = 'serve';
  stickBallToPaddle();
}

function resetGame() {
  state.score = 0;
  state.lives = START_LIVES;
  loadLevel( 1 );
}

// Espacio o clic: lanza la pelota en 'serve', pasa al siguiente nivel en 'levelclear'
// y reinicia la partida desde 'gameover' o 'won'. En 'playing' y 'clearing' no hace nada.
function handleAction() {
  if ( state.phase === 'serve' ) {
    launchBall();
  } else if ( state.phase === 'levelclear' ) {
    loadLevel( state.level + 1 );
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

    br.hits -= 1;
    if ( br.hits <= 0 ) {
      br.alive = false;
      state.explosions.push( { x: br.x, y: br.y, w: br.w, h: br.h, color: br.color, elapsed: 0 } );
      state.score += br.color === 'gray' ? POINTS_PER_GRAY : POINTS_PER_BRICK;
      playSound( 'break' );

      if ( state.bricks.every( ( other ) => !other.alive ) ) {
        state.phase = 'clearing';   // se pasa a 'levelclear' o 'won' cuando termine la última explosión
        state.powerups = [];        // las cápsulas que caían se pierden sin dar puntos
        return;
      }
      maybeDropPowerup( br );
    } else {
      // Bloque gray dañado pero en pie: rebota sin sumar puntos
      playSound( 'bounce' );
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

  const speed = currentBallSpeed();
  b.vx = speed * Math.sin( angle );
  b.vy = -speed * Math.cos( angle );
  b.y = p.y - b.size;
  playSound( 'bounce' );
}

// Elige un tipo de POWERUP_TYPES según su peso
function pickPowerupType() {
  const total = POWERUP_TYPES.reduce( ( sum, t ) => sum + t.weight, 0 );
  let r = Math.random() * total;
  for ( const t of POWERUP_TYPES ) {
    r -= t.weight;
    if ( r < 0 ) return t;
  }
  return POWERUP_TYPES[ POWERUP_TYPES.length - 1 ];
}

// Con probabilidad POWERUP_DROP_CHANCE, el bloque roto suelta un power-up centrado sobre él
function maybeDropPowerup( br ) {
  if ( Math.random() >= POWERUP_DROP_CHANCE ) return;
  const type = pickPowerupType();
  state.powerups.push( {
    x: br.x + ( br.w - POWERUP_W ) / 2,
    y: br.y + ( br.h - POWERUP_H ) / 2,
    w: POWERUP_W,
    h: POWERUP_H,
    points: type.points,
    color: type.color,
    vy: type.speed,
  } );
}

// Mueve los power-ups hacia abajo (solo en 'playing'). Si uno se solapa con la paleta,
// suma sus puntos y suena el rebote; los atrapados y los que salen por abajo se borran.
function updatePowerups( dt ) {
  const p = state.paddle;
  state.powerups = state.powerups.filter( ( pu ) => {
    pu.y += pu.vy * dt;

    const caught = pu.x < p.x + p.w && pu.x + pu.w > p.x &&
                   pu.y < p.y + p.h && pu.y + pu.h > p.y;
    if ( caught ) {
      state.score += pu.points;
      playSound( 'bounce' );
      return false;
    }
    return pu.y <= CANVAS_H;
  } );
}

// Avanza las explosiones en curso y elimina las terminadas (se llama en todas las fases)
function updateExplosions( dt ) {
  for ( const ex of state.explosions ) {
    ex.elapsed += dt * 1000;
  }
  state.explosions = state.explosions.filter( ( ex ) => ex.elapsed < EXPLOSION_DURATION );
}

// Pausa
function togglePause() {
  if ( state.paused ) {
    state.paused = false;
  } else if ( PAUSE_PHASES.includes( state.phase ) ) {
    state.paused = true;
    state.input.left = false;
    state.input.right = false;
  }
  state.hoverButton = null;
  canvas.style.cursor = 'default';
}

// Cambia al nivel n desde el menú de pausa, conservando puntaje y vidas
function selectLevel( n ) {
  state.paused = false;
  state.hoverButton = null;
  canvas.style.cursor = 'default';
  loadLevel( n );
}

// Botones del menú de pausa: { id, label, x, y, w, h, level? }
function pauseButtons() {
  const cx = CANVAS_W / 2;
  const buttons = [
    { id: 'resume', label: 'Continuar', x: cx - BTN_W / 2, y: 230, w: BTN_W, h: BTN_H },
  ];

  // Botones de nivel en filas de LEVEL_BTNS_PER_ROW: niveles 1–3 arriba y 4–6 abajo
  for ( let i = 0; i < LEVELS.length; i++ ) {
    const row = Math.floor( i / LEVEL_BTNS_PER_ROW );
    const col = i % LEVEL_BTNS_PER_ROW;
    const inRow = Math.min( LEVEL_BTNS_PER_ROW, LEVELS.length - row * LEVEL_BTNS_PER_ROW );
    const rowW = inRow * LEVEL_BTN_W + ( inRow - 1 ) * BTN_GAP;
    buttons.push( {
      id: 'level-' + ( i + 1 ),
      level: i + 1,
      label: 'Nivel ' + ( i + 1 ),
      x: cx - rowW / 2 + col * ( LEVEL_BTN_W + BTN_GAP ),
      y: LEVEL_BTNS_Y + row * ( BTN_H + BTN_GAP ),
      w: LEVEL_BTN_W,
      h: BTN_H,
    } );
  }
  return buttons;
}

function buttonAt( x, y ) {
  return pauseButtons().find( ( b ) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h ) || null;
}

function pressButton( btn ) {
  if ( btn.id === 'resume' ) {
    togglePause();
  } else if ( btn.level ) {
    selectLevel( btn.level );
  }
}

function update( dt ) {
  if ( state.paused ) return;
  updatePaddle( dt );
  updateExplosions( dt );

  if ( state.phase === 'serve' ) {
    stickBallToPaddle();
  } else if ( state.phase === 'playing' ) {
    updateBall( dt );
    updatePowerups( dt );
  } else if ( state.phase === 'clearing' ) {
    // La pelota queda congelada; se espera a que termine la última explosión
    if ( state.explosions.length === 0 ) {
      state.phase = state.level < LEVELS.length ? 'levelclear' : 'won';
    }
  }
}

function drawBricks() {
  for ( const b of state.bricks ) {
    if ( !b.alive ) continue;
    drawSprite( ctx, 'block_' + b.color, b.x, b.y, b.w, b.h );
    if ( b.color === 'gray' && b.hits === 1 ) {
      ctx.fillStyle = 'rgba(0, 0, 0, ' + GRAY_DAMAGED_ALPHA + ')';
      ctx.fillRect( b.x, b.y, b.w, b.h );
    }
  }
}

function drawExplosions() {
  for ( const ex of state.explosions ) {
    const frame = Math.min( 3, Math.floor( ex.elapsed / EXPLOSION_FRAME_MS ) );
    drawFrame( ctx, EXPLOSION_FRAMES[ ex.color ][ frame ], ex.x, ex.y, ex.w, ex.h );
  }
}

// Cápsula (rectángulo redondeado) del color del tipo con su valor escrito
function drawPowerups() {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 13px monospace';
  for ( const pu of state.powerups ) {
    const r = pu.h / 2;
    ctx.fillStyle = pu.color;
    ctx.beginPath();
    ctx.moveTo( pu.x + r, pu.y );
    ctx.arcTo( pu.x + pu.w, pu.y, pu.x + pu.w, pu.y + pu.h, r );
    ctx.arcTo( pu.x + pu.w, pu.y + pu.h, pu.x, pu.y + pu.h, r );
    ctx.arcTo( pu.x, pu.y + pu.h, pu.x, pu.y, r );
    ctx.arcTo( pu.x, pu.y, pu.x + pu.w, pu.y, r );
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#000';
    ctx.fillText( '+' + pu.points, pu.x + pu.w / 2, pu.y + pu.h / 2 + 1 );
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

  ctx.textAlign = 'center';
  ctx.fillText( 'Nivel ' + state.level, CANVAS_W / 2, HUD_H / 2 );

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

  // Pista de la tecla M siempre visible; cambia según el estado de silencio
  const livesLabelW = ctx.measureText( 'Vidas:' ).width;
  ctx.fillStyle = '#aaa';
  ctx.font = '16px monospace';
  ctx.fillText( state.muted ? HUD_SOUND_OFF_TEXT : HUD_SOUND_ON_TEXT, iconsX - 10 - livesLabelW - 20, HUD_H / 2 );
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect( 0, 0, CANVAS_W, CANVAS_H );

  drawHud();
  drawBricks();
  drawExplosions();
  drawPowerups();
  drawPaddle();
  drawBall();

  const restartHint = 'Pulsa Espacio o haz clic para jugar de nuevo';
  if ( state.phase === 'gameover' ) {
    drawOverlay( 'Game Over', 'Puntaje final: ' + state.score, restartHint );
  } else if ( state.phase === 'won' ) {
    drawOverlay( '¡Ganaste!', 'Puntaje final: ' + state.score, restartHint );
  } else if ( state.phase === 'levelclear' ) {
    drawOverlay(
      'Nivel ' + state.level + ' completado',
      'Puntaje: ' + state.score,
      'Pulsa Espacio o haz clic para continuar'
    );
  }

  if ( state.paused ) drawPauseMenu();
}

function drawPauseMenu() {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.fillRect( 0, 0, CANVAS_W, CANVAS_H );

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 48px monospace';
  ctx.fillText( 'Pausa', CANVAS_W / 2, 170 );

  ctx.fillStyle = '#ccc';
  ctx.font = '20px monospace';
  ctx.fillText( 'Cambiar de nivel:', CANVAS_W / 2, LEVEL_BTNS_Y - 26 );

  for ( const b of pauseButtons() ) {
    const hover = state.hoverButton === b.id;
    const current = b.level === state.level;

    ctx.fillStyle = hover ? '#3a6ea5' : ( current ? '#2a4a2a' : '#222' );
    ctx.fillRect( b.x, b.y, b.w, b.h );
    ctx.strokeStyle = current ? '#6c6' : '#888';
    ctx.lineWidth = 2;
    ctx.strokeRect( b.x + 1, b.y + 1, b.w - 2, b.h - 2 );

    ctx.fillStyle = '#fff';
    ctx.font = '20px monospace';
    ctx.fillText( b.label, b.x + b.w / 2, b.y + b.h / 2 );
  }

  ctx.fillStyle = '#aaa';
  ctx.font = '16px monospace';
  // Textos de ayuda debajo de la última fila de botones de nivel
  const rows = Math.ceil( LEVELS.length / LEVEL_BTNS_PER_ROW );
  const hintY = LEVEL_BTNS_Y + rows * ( BTN_H + BTN_GAP ) + 30;
  ctx.fillText( 'P / Esc / Espacio: continuar   ·   1-' + LEVELS.length + ': elegir nivel   ·   M: sonido', CANVAS_W / 2, hintY );
  ctx.fillText( 'Nivel actual en verde · se conservan puntos y vidas', CANVAS_W / 2, hintY + 28 );
}

function drawOverlay( title, scoreText, hint ) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect( 0, 0, CANVAS_W, CANVAS_H );

  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = 'bold 48px monospace';
  ctx.fillText( title, CANVAS_W / 2, CANVAS_H / 2 - 50 );

  ctx.font = '24px monospace';
  ctx.fillText( scoreText, CANVAS_W / 2, CANVAS_H / 2 + 10 );

  ctx.font = '18px monospace';
  ctx.fillText( hint, CANVAS_W / 2, CANVAS_H / 2 + 60 );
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
  if ( e.code === 'KeyP' || e.code === 'Escape' ) {
    e.preventDefault();
    if ( !e.repeat ) togglePause();
    return;
  }
  if ( state.paused ) {
    // En pausa: Espacio continúa, los dígitos eligen nivel y M sigue silenciando; lo demás se ignora
    if ( e.code === 'Space' ) {
      e.preventDefault();
      if ( !e.repeat ) togglePause();
      return;
    }
    const digit = /^(?:Digit|Numpad)(\d)$/.exec( e.code );
    if ( digit ) {
      const n = Number( digit[ 1 ] );
      if ( n >= 1 && n <= LEVELS.length && !e.repeat ) selectLevel( n );
      return;
    }
    if ( e.code !== 'KeyM' ) return;
  }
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

// Convierte la posición del ratón a coordenadas del canvas (por si se escala con CSS)
function canvasPoint( e ) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ( e.clientX - rect.left ) * ( CANVAS_W / rect.width ),
    y: ( e.clientY - rect.top ) * ( CANVAS_H / rect.height ),
  };
}

canvas.addEventListener( 'mousemove', ( e ) => {
  const pt = canvasPoint( e );
  if ( state.paused ) {
    const btn = buttonAt( pt.x, pt.y );
    state.hoverButton = btn ? btn.id : null;
    canvas.style.cursor = btn ? 'pointer' : 'default';
    return;
  }
  state.input.mouseX = pt.x;
} );

canvas.addEventListener( 'mousedown', ( e ) => {
  if ( state.paused ) {
    const pt = canvasPoint( e );
    const btn = buttonAt( pt.x, pt.y );
    if ( btn ) pressButton( btn );
    return;
  }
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
