const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const timeEl = document.getElementById('time');
const startBtn = document.getElementById('start-btn');
const messageBox = document.getElementById('message');
const qrImage = document.getElementById('game-qr');

if (qrImage && window.location.protocol.startsWith('http')) {
  const gameUrl = encodeURIComponent(window.location.href);
  qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${gameUrl}`;
}

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;
const GAME_TIME = 30;

const keys = {
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false,
  w: false,
  a: false,
  s: false,
  d: false,
};

let player;
let collectibles = [];
let enemies = [];
let score = 0;
let lives = 3;
let timeLeft = GAME_TIME;
let gameRunning = false;
let animationId = null;
let lastTimestamp = 0;

function resetGame() {
  player = {
    x: GAME_WIDTH / 2,
    y: GAME_HEIGHT / 2,
    radius: 18,
    speed: 260,
    color: '#7c3aed',
  };

  collectibles = [];
  enemies = [];
  score = 0;
  lives = 3;
  timeLeft = GAME_TIME;

  for (let i = 0; i < 8; i += 1) {
    spawnCollectible();
  }

  for (let i = 0; i < 5; i += 1) {
    spawnEnemy();
  }

  updateHud();
}

function startGame() {
  resetGame();
  gameRunning = true;
  messageBox.classList.remove('visible');
  startBtn.textContent = 'Qayta boshlash';
  if (animationId) cancelAnimationFrame(animationId);
  lastTimestamp = 0;
  animationId = requestAnimationFrame(gameLoop);
}

function endGame() {
  gameRunning = false;
  cancelAnimationFrame(animationId);
  messageBox.classList.add('visible');
  const winner = score >= 12;
  messageBox.innerHTML = winner
    ? "<h2>Nodir Loli: Yutdingiz!</h2><p>Maydonni yutib chiqdingiz. Yana bir urinish qiling.</p>"
    : "<h2>Nodir Loli tugadi</h2><p>Qayta urinib ko'ring. Yana boshlang.</p>";
}

function updateHud() {
  scoreEl.textContent = String(score);
  livesEl.textContent = String(lives);
  timeEl.textContent = String(Math.max(0, Math.ceil(timeLeft)));
}

function spawnCollectible() {
  const radius = 8 + Math.random() * 6;
  collectibles.push({
    x: 40 + Math.random() * (GAME_WIDTH - 80),
    y: 40 + Math.random() * (GAME_HEIGHT - 80),
    radius,
    color: '#34d399',
  });
}

function spawnEnemy() {
  const radius = 16 + Math.random() * 16;
  const angle = Math.random() * Math.PI * 2;
  const speed = 50 + Math.random() * 70;

  enemies.push({
    x: Math.random() * (GAME_WIDTH - 80) + 40,
    y: Math.random() * (GAME_HEIGHT - 80) + 40,
    radius,
    color: '#ef4444',
    angle,
    speed,
  });
}

function handleInput() {
  let dx = 0;
  let dy = 0;

  if (keys.ArrowLeft || keys.a) dx -= 1;
  if (keys.ArrowRight || keys.d) dx += 1;
  if (keys.ArrowUp || keys.w) dy -= 1;
  if (keys.s || keys.ArrowDown) dy += 1;

  const magnitude = Math.hypot(dx, dy) || 1;
  const moveX = (dx / magnitude) * player.speed;
  const moveY = (dy / magnitude) * player.speed;

  player.x += moveX * (1 / 60);
  player.y += moveY * (1 / 60);

  player.x = Math.min(Math.max(player.x, player.radius), GAME_WIDTH - player.radius);
  player.y = Math.min(Math.max(player.y, player.radius), GAME_HEIGHT - player.radius);
}

function updateCollectibles() {
  for (let i = collectibles.length - 1; i >= 0; i -= 1) {
    const orb = collectibles[i];
    const hit = Math.hypot(player.x - orb.x, player.y - orb.y) < player.radius + orb.radius;

    if (hit) {
      score += 1;
      collectibles.splice(i, 1);
      spawnCollectible();
      if (score >= 12) {
        endGame();
        return;
      }
    }
  }
}

function updateEnemies(delta) {
  for (const enemy of enemies) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy) || 1;

    const directionX = dx / distance;
    const directionY = dy / distance;

    enemy.x += directionX * enemy.speed * delta;
    enemy.y += directionY * enemy.speed * delta;

    const touching = Math.hypot(player.x - enemy.x, player.y - enemy.y) < player.radius + enemy.radius;
    if (touching) {
      lives -= 1;
      updateHud();
      player.x = GAME_WIDTH / 2;
      player.y = GAME_HEIGHT / 2;
      if (lives <= 0) {
        endGame();
        return;
      }
    }
  }
}

function updateTimer(delta) {
  timeLeft -= delta;
  if (timeLeft <= 0) {
    timeLeft = 0;
    endGame();
  }
  updateHud();
}

function drawBackground() {
  ctx.fillStyle = '#030712';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  for (let i = 0; i < 60; i += 1) {
    const x = (i * 79) % GAME_WIDTH;
    const y = (i * 37) % GAME_HEIGHT;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.fillRect(x, y, 2, 2);
  }
}

function drawPlayer() {
  ctx.beginPath();
  ctx.fillStyle = player.color;
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.arc(player.x - 5, player.y - 5, 4, 0, Math.PI * 2);
  ctx.arc(player.x + 5, player.y - 5, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawCollectibles() {
  for (const orb of collectibles) {
    ctx.beginPath();
    ctx.fillStyle = orb.color;
    ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEnemies() {
  for (const enemy of enemies) {
    ctx.beginPath();
    ctx.fillStyle = enemy.color;
    ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.arc(enemy.x - 5, enemy.y - 5, 3, 0, Math.PI * 2);
    ctx.arc(enemy.x + 5, enemy.y - 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function draw() {
  drawBackground();
  drawCollectibles();
  drawEnemies();
  drawPlayer();
}

function gameLoop(timestamp) {
  if (!gameRunning) return;

  if (!lastTimestamp) lastTimestamp = timestamp;
  const delta = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;

  handleInput();
  updateCollectibles();
  updateEnemies(delta);
  updateTimer(delta);
  draw();

  if (gameRunning) {
    animationId = requestAnimationFrame(gameLoop);
  }
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key in keys) {
    keys[key] = true;
  }
  if (key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright') {
    keys[event.key] = true;
  }
});

window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  if (key in keys) {
    keys[key] = false;
  }
  if (key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright') {
    keys[event.key] = false;
  }
});

startBtn.addEventListener('click', startGame);
resetGame();
draw();
