const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const levelDisplay = document.getElementById("level-display");
const scoreDisplay = document.getElementById("score-display");
const timerDisplay = document.getElementById("timer-display");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayMessage = document.getElementById("overlay-message");
const actionBtn = document.getElementById("action-btn");

const gameState = {
  status: "menu", // "menu" | "playing" | "won" | "gameover"
  currentLevelIndex: 0,
  score: 0,
  timeLeft: 0,
  player: null,
  level: null,
  orbs: [],
  keys: {},
  lastTime: 0
};

function loadLevel(index) {
  const template = LEVELS[index];
  gameState.currentLevelIndex = index;
  gameState.level = template;
  gameState.timeLeft = template.timeLimit;
  gameState.player = createPlayer(template.start.x, template.start.y);
  gameState.orbs = template.orbs.map((orb) => ({ ...orb, collected: false }));
  updateHUD();
}

function startGame() {
  gameState.score = 0;
  loadLevel(0);
  gameState.status = "playing";
  overlay.classList.add("hidden");
}

function restartGame() {
  if (gameState.status === "won" || gameState.status === "gameover") {
    startGame();
    return;
  }
  loadLevel(gameState.currentLevelIndex);
  gameState.status = "playing";
  overlay.classList.add("hidden");
}

function showOverlay(title, message, buttonText) {
  overlayTitle.textContent = title;
  overlayMessage.textContent = message;
  actionBtn.textContent = buttonText;
  overlay.classList.remove("hidden");
}

function updateHUD() {
  levelDisplay.textContent = gameState.level ? gameState.level.id : 1;
  scoreDisplay.textContent = gameState.score;
  timerDisplay.textContent = `${Math.max(0, gameState.timeLeft).toFixed(1)}s`;
}

function circleRectCollides(cx, cy, cr, rx, ry, rw, rh) {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < cr * cr;
}

function update(dt) {
  if (gameState.status !== "playing") return;

  gameState.timeLeft -= dt;
  if (gameState.timeLeft <= 0) {
    gameState.timeLeft = 0;
    gameState.status = "gameover";
    updateHUD();
    showOverlay("Time's Up!", `Final Score: ${gameState.score}`, "Restart");
    return;
  }

  const { player, level } = gameState;
  updatePlayer(player, gameState.keys, level.currents, canvas.width, canvas.height, dt);

  // Check obstacle collisions
  for (const obs of level.obstacles) {
    if (circleRectCollides(player.x, player.y, player.radius, obs.x, obs.y, obs.width, obs.height)) {
      gameState.status = "gameover";
      showOverlay("Crashed!", `You hit an obstacle. Final Score: ${gameState.score}`, "Restart");
      return;
    }
  }

  // Check orb collection
  for (const orb of gameState.orbs) {
    if (!orb.collected) {
      const dist = Math.hypot(player.x - orb.x, player.y - orb.y);
      if (dist < player.radius + orb.radius) {
        orb.collected = true;
        gameState.score += orb.value;
      }
    }
  }

  // Check goal reached
  const goalDist = Math.hypot(player.x - level.goal.x, player.y - level.goal.y);
  if (goalDist < player.radius + level.goal.radius) {
    const timeBonus = Math.round(gameState.timeLeft * 10);
    gameState.score += timeBonus;

    if (gameState.currentLevelIndex + 1 < LEVELS.length) {
      loadLevel(gameState.currentLevelIndex + 1);
    } else {
      gameState.status = "won";
      showOverlay("You Win!", `All levels cleared! Final Score: ${gameState.score}`, "Play Again");
    }
  }

  updateHUD();
}

function drawCurrents(currents) {
  for (const c of currents) {
    ctx.save();
    ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 1;
    ctx.fillRect(c.x, c.y, c.width, c.height);
    ctx.strokeRect(c.x, c.y, c.width, c.height);

    // Draw wind direction indicator at center
    const cx = c.x + c.width / 2;
    const cy = c.y + c.height / 2;
    const angle = Math.atan2(c.vy, c.vx);
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.strokeStyle = "rgba(125, 211, 252, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(6, -6);
    ctx.moveTo(14, 0);
    ctx.lineTo(6, 6);
    ctx.stroke();
    ctx.restore();
  }
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!gameState.level) return;

  const { level, orbs, player } = gameState;

  drawCurrents(level.currents);

  // Draw obstacles
  ctx.fillStyle = "#475569";
  for (const obs of level.obstacles) {
    ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
  }

  // Draw orbs
  for (const orb of orbs) {
    if (orb.collected) continue;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#facc15";
    ctx.fill();
  }

  // Draw goal
  ctx.beginPath();
  ctx.arc(level.goal.x, level.goal.y, level.goal.radius, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(34, 197, 94, 0.25)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#4ade80";
  ctx.stroke();

  if (player) {
    drawPlayer(ctx, player);
  }
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - gameState.lastTime) / 1000, 0.05);
  gameState.lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

window.addEventListener("keydown", (e) => {
  gameState.keys[e.code] = true;
  if (e.code === "KeyR" && gameState.status !== "menu") {
    restartGame();
  }
});

window.addEventListener("keyup", (e) => {
  gameState.keys[e.code] = false;
});

actionBtn.addEventListener("click", () => {
  if (gameState.status === "menu") {
    startGame();
  } else {
    restartGame();
  }
});

// Initialize first level preview and start loop
loadLevel(0);
requestAnimationFrame((ts) => {
  gameState.lastTime = ts;
  requestAnimationFrame(gameLoop);
});
