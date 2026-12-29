const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const levelDisplay = document.getElementById("level-display");
const scoreDisplay = document.getElementById("score-display");
const objectiveDisplay = document.getElementById("objective-display");
const timerDisplay = document.getElementById("timer-display");
const timerItem = document.getElementById("timer-item");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayMessage = document.getElementById("overlay-message");
const actionBtn = document.getElementById("action-btn");
const controlsBtn = document.getElementById("controls-btn");
const controlsPanel = document.getElementById("controls-panel");
const levelSelect = document.getElementById("level-select");
const level1Btn = document.getElementById("level-1-btn");
const level2Btn = document.getElementById("level-2-btn");

const gameState = {
  status: "menu", // "menu" | "playing" | "won" | "gameover"
  currentLevelIndex: 0,
  unlockedLevel: Number(localStorage.getItem("airCurrent_unlockedLevel")) || 1,
  score: 0,
  timeLeft: 0,
  elapsed: 0,
  player: null,
  level: null,
  orbs: [],
  collectEffects: [],
  keys: {},
  lastTime: 0
};

const STARS = Array.from({ length: 42 }, (_, i) => ({
  x: ((i * 197) % 780) + 10,
  y: ((i * 113) % 260) + 10,
  r: (i % 3) * 0.6 + 0.8,
  phase: i * 0.7
}));

const CLOUDS = [
  { x: 90, y: 85, scale: 1.0, speed: 10 },
  { x: 340, y: 140, scale: 0.8, speed: 7 },
  { x: 610, y: 70, scale: 1.15, speed: 12 },
  { x: 210, y: 390, scale: 0.9, speed: 8 },
  { x: 560, y: 420, scale: 1.05, speed: 9 }
];

const WIND_PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  x: (i * 97) % 800,
  y: (i * 61) % 500,
  speed: 24 + (i % 5) * 10,
  size: 1.2 + (i % 3) * 0.6,
  alpha: 0.25 + (i % 4) * 0.1
}));

function loadLevel(index) {
  const template = LEVELS[index];
  gameState.currentLevelIndex = index;
  gameState.level = template;
  gameState.timeLeft = template.timeLimit;
  gameState.player = createPlayer(template.start.x, template.start.y);
  gameState.orbs = template.orbs.map((orb) => ({ ...orb, collected: false }));
  gameState.collectEffects = [];
  updateHUD();
}

function updateLevelSelectUI() {
  const level2Unlocked = gameState.unlockedLevel >= 2;
  level2Btn.disabled = !level2Unlocked;
  level2Btn.classList.toggle("locked", !level2Unlocked);
  level2Btn.classList.toggle("unlocked", level2Unlocked);
  level2Btn.querySelector(".level-num").textContent = level2Unlocked ? "Level 2" : "Level 2 🔒";
}

function startGame(levelIndex = 0) {
  gameState.score = 0;
  loadLevel(levelIndex);
  gameState.status = "playing";
  overlay.classList.add("hidden");
  controlsPanel.classList.add("hidden");
}

function restartGame() {
  if (gameState.status === "won" || gameState.status === "gameover") {
    startGame(0);
    return;
  }
  loadLevel(gameState.currentLevelIndex);
  gameState.status = "playing";
  overlay.classList.add("hidden");
}

function showOverlay(title, message, buttonText, isMenu = false, theme = "") {
  overlayTitle.textContent = title;
  overlayMessage.textContent = message;
  actionBtn.textContent = buttonText;
  overlay.classList.remove("win", "lose");
  if (theme) {
    overlay.classList.add(theme);
  }
  levelSelect.classList.toggle("hidden", !isMenu);
  controlsBtn.classList.toggle("hidden", !isMenu);
  if (!isMenu) {
    controlsPanel.classList.add("hidden");
  }
  overlay.classList.remove("hidden");
}

function updateHUD() {
  levelDisplay.textContent = gameState.level ? gameState.level.id : 1;
  scoreDisplay.textContent = gameState.score;

  const collected = gameState.orbs.filter((o) => o.collected).length;
  const total = gameState.orbs.length;
  objectiveDisplay.textContent = `${collected}/${total} Orbs → Portal`;

  const timeLeft = Math.max(0, gameState.timeLeft);
  timerDisplay.textContent = `${timeLeft.toFixed(1)}s`;
  timerItem.classList.toggle("low-time", gameState.status === "playing" && timeLeft <= 10);
}

function getHazardPosition(hazard, time) {
  if (hazard.type === "orbit") {
    const angle = time * hazard.speed;
    return {
      x: hazard.centerX + Math.cos(angle) * hazard.orbitRadius,
      y: hazard.centerY + Math.sin(angle) * hazard.orbitRadius
    };
  }
  return {
    x: hazard.baseX + Math.sin(time * hazard.speed) * hazard.rangeX,
    y: hazard.baseY + Math.sin(time * hazard.speed) * hazard.rangeY
  };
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
    showOverlay("Time's Up!", `Final Score: ${gameState.score}`, "Restart", false, "lose");
    return;
  }

  const { player, level } = gameState;
  updatePlayer(player, gameState.keys, level.currents, level.obstacles, canvas.width, canvas.height, dt);

  // Check if player fell off the bottom of the sky
  if (player.y - player.radius > canvas.height) {
    gameState.status = "gameover";
    showOverlay("Fell Into the Sky!", `Final Score: ${gameState.score}`, "Restart", false, "lose");
    return;
  }

  // Check moving hazard collisions
  if (level.hazards) {
    for (const h of level.hazards) {
      const pos = getHazardPosition(h, gameState.elapsed);
      const dist = Math.hypot(player.x - pos.x, player.y - pos.y);
      if (dist < player.radius + h.radius - 2) {
        gameState.status = "gameover";
        showOverlay("Struck a Sky Hazard!", `Final Score: ${gameState.score}`, "Restart", false, "lose");
        return;
      }
    }
  }

  // Check orb collection
  for (let i = 0; i < gameState.orbs.length; i++) {
    const orb = gameState.orbs[i];
    if (!orb.collected) {
      const bobY = orb.y + Math.sin(gameState.elapsed * 3.2 + i * 1.4) * 5;
      const dist = Math.hypot(player.x - orb.x, player.y - bobY);
      if (dist < player.radius + orb.radius) {
        orb.collected = true;
        gameState.score += orb.value;
        gameState.collectEffects.push({
          x: orb.x,
          y: bobY,
          value: orb.value,
          age: 0,
          duration: 0.55
        });
        updateHUD();
      }
    }
  }

  // Update collection visual effects
  for (let i = gameState.collectEffects.length - 1; i >= 0; i--) {
    gameState.collectEffects[i].age += dt;
    if (gameState.collectEffects[i].age >= gameState.collectEffects[i].duration) {
      gameState.collectEffects.splice(i, 1);
    }
  }

  // Check goal reached
  const goalDist = Math.hypot(player.x - level.goal.x, player.y - level.goal.y);
  if (goalDist < player.radius + level.goal.radius) {
    const timeBonus = Math.round(gameState.timeLeft * 10);
    gameState.score += timeBonus;

    if (gameState.currentLevelIndex + 1 < LEVELS.length) {
      if (gameState.unlockedLevel < 2) {
        gameState.unlockedLevel = 2;
        localStorage.setItem("airCurrent_unlockedLevel", "2");
        updateLevelSelectUI();
      }
      gameState.status = "level_complete";
      updateHUD();
      showOverlay(
        `Level ${level.id} Complete!`,
        `You reached the Sky Portal! Current Score: ${gameState.score}`,
        "Continue to Level 2",
        false,
        "win"
      );
    } else {
      gameState.status = "won";
      showOverlay("You Win!", `All levels cleared! Final Score: ${gameState.score}`, "Play Again", false, "win");
    }
  }

  updateHUD();
}

function drawDistantMountains() {
  ctx.save();

  // Far mountain range
  ctx.fillStyle = "rgba(8, 22, 48, 0.75)";
  ctx.beginPath();
  ctx.moveTo(0, canvas.height);
  ctx.lineTo(0, 380);
  ctx.lineTo(110, 315);
  ctx.lineTo(230, 365);
  ctx.lineTo(360, 290);
  ctx.lineTo(490, 355);
  ctx.lineTo(630, 300);
  ctx.lineTo(750, 350);
  ctx.lineTo(canvas.width, 325);
  ctx.lineTo(canvas.width, canvas.height);
  ctx.closePath();
  ctx.fill();

  // Closer misty mountain range
  ctx.fillStyle = "rgba(14, 36, 72, 0.65)";
  ctx.beginPath();
  ctx.moveTo(0, canvas.height);
  ctx.lineTo(0, 420);
  ctx.lineTo(150, 365);
  ctx.lineTo(280, 405);
  ctx.lineTo(420, 350);
  ctx.lineTo(560, 395);
  ctx.lineTo(700, 355);
  ctx.lineTo(canvas.width, 395);
  ctx.lineTo(canvas.width, canvas.height);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawAmbientWindTrails(time) {
  ctx.save();
  ctx.lineCap = "round";

  for (let i = 0; i < 4; i++) {
    const baseY = 75 + i * 110;
    const speed = 35 + i * 12;
    const startX = ((time * speed + i * 210) % (canvas.width + 260)) - 180;

    const grad = ctx.createLinearGradient(startX, baseY, startX + 160, baseY);
    grad.addColorStop(0, "rgba(45, 212, 191, 0)");
    grad.addColorStop(0.5, "rgba(153, 246, 228, 0.16)");
    grad.addColorStop(1, "rgba(45, 212, 191, 0)");

    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.bezierCurveTo(
      startX + 55,
      baseY - 12,
      startX + 105,
      baseY + 12,
      startX + 160,
      baseY
    );
    ctx.stroke();
  }

  ctx.restore();
}

function drawSkyAndClouds(time) {
  // Deep blue fantasy sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  skyGrad.addColorStop(0, "#050d1f");
  skyGrad.addColorStop(0.55, "#0c2147");
  skyGrad.addColorStop(1, "#163b6e");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle twinkling stars
  for (const s of STARS) {
    const alpha = 0.25 + 0.35 * Math.sin(time * 2 + s.phase);
    ctx.fillStyle = `rgba(253, 230, 138, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  drawDistantMountains();
  drawAmbientWindTrails(time);

  // Subtle drifting wind particles
  ctx.save();
  for (const p of WIND_PARTICLES) {
    const px = (p.x + time * p.speed) % canvas.width;
    const py = p.y + Math.sin(time * 2 + p.x * 0.02) * 4;
    ctx.fillStyle = `rgba(153, 246, 228, ${p.alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Layered drifting clouds
  for (const c of CLOUDS) {
    const cx = ((c.x + time * c.speed) % (canvas.width + 180)) - 90;
    const cy = c.y;
    const s = c.scale;

    ctx.save();
    // Soft shadow base
    ctx.fillStyle = "rgba(125, 211, 252, 0.06)";
    ctx.beginPath();
    ctx.arc(cx, cy + 4 * s, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 24 * s, cy - 4 * s, 30 * s, 0, Math.PI * 2);
    ctx.arc(cx + 52 * s, cy + 4 * s, 24 * s, 0, Math.PI * 2);
    ctx.fill();

    // Brighter upper cloud layer
    ctx.fillStyle = "rgba(224, 242, 254, 0.1)";
    ctx.beginPath();
    ctx.arc(cx + 4 * s, cy, 22 * s, 0, Math.PI * 2);
    ctx.arc(cx + 26 * s, cy - 8 * s, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 48 * s, cy, 20 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Clear direction indicator badge so players can plan before entering
    ctx.save();
    const badgeX = c.x + c.width / 2;
    const badgeY = c.y + 22;

    ctx.fillStyle = "rgba(8, 19, 39, 0.85)";
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.translate(badgeX, badgeY);
    ctx.rotate(angle);
    ctx.strokeStyle = "#5eead4";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.lineTo(2, -4);
    ctx.moveTo(6, 0);
    ctx.lineTo(2, 4);
    ctx.stroke();
    ctx.restore();
  }
}

function drawCurrents(currents, time) {
  for (const c of currents) {
    ctx.save();

    // Glowing turquoise wind zone
    const zoneGrad = ctx.createLinearGradient(c.x, c.y, c.x + c.width, c.y + c.height);
    zoneGrad.addColorStop(0, "rgba(20, 184, 166, 0.12)");
    zoneGrad.addColorStop(0.5, "rgba(45, 212, 191, 0.22)");
    zoneGrad.addColorStop(1, "rgba(20, 184, 166, 0.10)");

    ctx.fillStyle = zoneGrad;
    ctx.strokeStyle = "rgba(94, 234, 212, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.fillRect(c.x, c.y, c.width, c.height);
    ctx.strokeRect(c.x, c.y, c.width, c.height);

    // Clip animated wind trails & arrows inside zone
    ctx.beginPath();
    ctx.rect(c.x, c.y, c.width, c.height);
    ctx.clip();

    const angle = Math.atan2(c.vy, c.vx);
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    const cx = c.x + c.width / 2;
    const cy = c.y + c.height / 2;
    const span = Math.hypot(c.width, c.height);

    // Glowing wind trails moving in the exact current direction
    ctx.lineCap = "round";
    ctx.shadowColor = "#2dd4bf";
    ctx.shadowBlur = 8;
    for (let i = -2; i <= 2; i++) {
      const perpX = -dirY * i * 24;
      const perpY = dirX * i * 24;
      const progress = ((time * 1.1 + (i + 2) * 0.23) % 1);
      const travel = (progress - 0.5) * span;
      const tx = cx + perpX + dirX * travel;
      const ty = cy + perpY + dirY * travel;

      ctx.strokeStyle = `rgba(153, 246, 228, ${(0.25 + 0.35 * Math.sin(progress * Math.PI)).toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tx - dirX * 18, ty - dirY * 18);
      ctx.lineTo(tx + dirX * 18, ty + dirY * 18);
      ctx.stroke();
    }

    // Animated directional arrows moving along the current
    for (let i = 0; i < 3; i++) {
      const progress = ((time * 0.75 + i / 3) % 1);
      const travel = (progress - 0.5) * (span * 0.75);
      const ax = cx + dirX * travel;
      const ay = cy + dirY * travel;
      const alpha = Math.sin(progress * Math.PI);

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(angle);
      ctx.strokeStyle = `rgba(254, 240, 138, ${(alpha * 0.9).toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.lineTo(3, -6);
      ctx.moveTo(10, 0);
      ctx.lineTo(3, 6);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Clear direction indicator badge so players can plan before entering
    ctx.save();
    const badgeX = c.x + c.width / 2;
    const badgeY = c.y + 22;

    ctx.fillStyle = "rgba(8, 19, 39, 0.85)";
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.translate(badgeX, badgeY);
    ctx.rotate(angle);
    ctx.strokeStyle = "#5eead4";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.lineTo(2, -4);
    ctx.moveTo(6, 0);
    ctx.lineTo(2, 4);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFloatingIslands(obstacles) {
  for (const obs of obstacles) {
    ctx.save();

    // Stone/earth body
    const rockGrad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.height);
    rockGrad.addColorStop(0, "#1e293b");
    rockGrad.addColorStop(1, "#090f1d");
    ctx.fillStyle = rockGrad;
    ctx.fillRect(obs.x, obs.y, obs.width, obs.height);

    // Subtle stone facet highlight
    ctx.fillStyle = "rgba(148, 163, 184, 0.08)";
    ctx.fillRect(obs.x + 3, obs.y + 8, Math.max(4, obs.width * 0.35), obs.height - 12);

    // Emerald-teal top cap
    const capHeight = Math.min(10, obs.height * 0.25);
    ctx.fillStyle = "#0d9488";
    ctx.fillRect(obs.x, obs.y, obs.width, capHeight);

    // Clear, high-contrast platform edges for judging landings/collisions
    ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
    ctx.lineWidth = 2;
    ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);

    // Bright top rim highlight
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(obs.x, obs.y + 1);
    ctx.lineTo(obs.x + obs.width, obs.y + 1);
    ctx.stroke();

    ctx.restore();

    // Clear direction indicator badge so players can plan before entering
    ctx.save();
    const badgeX = c.x + c.width / 2;
    const badgeY = c.y + 22;

    ctx.fillStyle = "rgba(8, 19, 39, 0.85)";
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.translate(badgeX, badgeY);
    ctx.rotate(angle);
    ctx.strokeStyle = "#5eead4";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.lineTo(2, -4);
    ctx.moveTo(6, 0);
    ctx.lineTo(2, 4);
    ctx.stroke();
    ctx.restore();
  }
}

function drawTutorialHints(player, level, time) {
  if (level.id !== 1 || gameState.status !== "playing" || !player) return;

  let hintText = "";
  let targetPlatform = null;

  if (player.y > 300 && player.x < 195) {
    hintText = "1. Run (A/D or Arrows) & Jump (Space) into the rightward wind →";
    targetPlatform = level.obstacles[1];
  } else if (player.y > 300 && player.x < 350) {
    hintText = "2. Ride the RIGHTWARD current → to land safely!";
    targetPlatform = level.obstacles[1];
  } else if (player.y > 220 && player.x >= 340) {
    hintText = "3. Jump into the UPWARD current ↑ to reach the high platform!";
    targetPlatform = level.obstacles[2];
  } else {
    hintText = "4. Ride the LEFTWARD current ← to land at the Sky Portal!";
    targetPlatform = level.obstacles[3];
  }

  // Highlight next safe landing point
  if (targetPlatform) {
    const lx = targetPlatform.x + targetPlatform.width / 2;
    const ly = targetPlatform.y;
    const pulse = 0.65 + 0.35 * Math.sin(time * 5);

    ctx.save();
    ctx.strokeStyle = `rgba(94, 234, 212, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(targetPlatform.x + 8, ly - 2);
    ctx.lineTo(targetPlatform.x + targetPlatform.width - 8, ly - 2);
    ctx.stroke();

    // Small downward landing arrow above the safe platform
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = `rgba(253, 224, 71, ${pulse.toFixed(2)})`;
    ctx.font = "bold 11px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SAFE LANDING ▼", lx, ly - 10 + bob);
    ctx.restore();
  }

  // Draw short instruction banner at top-center of canvas
  ctx.save();
  ctx.font = "600 13px 'Plus Jakarta Sans', sans-serif";
  const textWidth = ctx.measureText(hintText).width;
  const boxW = textWidth + 28;
  const boxX = (canvas.width - boxW) / 2;
  const boxY = 12;

  ctx.fillStyle = "rgba(8, 19, 39, 0.85)";
  ctx.strokeStyle = "rgba(251, 191, 36, 0.65)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, 28, 999);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fef08a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(hintText, canvas.width / 2, boxY + 14);
  ctx.restore();
}

function drawHazards(hazards, time) {
  if (!hazards || hazards.length === 0) return;

  for (const h of hazards) {
    const pos = getHazardPosition(h, time);

    ctx.save();
    // Visible warning label near dangerous area
    const warnAlpha = 0.55 + 0.45 * Math.sin(time * 6);
    ctx.save();
    ctx.fillStyle = `rgba(252, 165, 165, ${warnAlpha.toFixed(2)})`;
    ctx.font = "bold 10px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    const warnX = h.type === "orbit" ? h.centerX : h.baseX;
    const warnY = h.type === "orbit" ? h.centerY - h.orbitRadius - 10 : h.baseY - h.rangeY - 12;
    ctx.fillText("⚠ DANGER", warnX, warnY);
    ctx.restore();

    // Draw movement path clearly
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = "rgba(248, 113, 113, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (h.type === "orbit") {
      ctx.arc(h.centerX, h.centerY, h.orbitRadius, 0, Math.PI * 2);
    } else {
      ctx.moveTo(h.baseX - h.rangeX, h.baseY - h.rangeY);
      ctx.lineTo(h.baseX + h.rangeX, h.baseY + h.rangeY);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw glowing crimson-amber hazard core
    const glow = ctx.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, h.radius * 2);
    glow.addColorStop(0, "rgba(248, 113, 113, 0.85)");
    glow.addColorStop(0.6, "rgba(220, 38, 38, 0.35)");
    glow.addColorStop(1, "rgba(220, 38, 38, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, h.radius * 2, 0, Math.PI * 2);
    ctx.fill();

    // Rotating spikes
    ctx.translate(pos.x, pos.y);
    ctx.rotate(time * 4);
    ctx.strokeStyle = "#fca5a5";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(-h.radius - 3, 0);
      ctx.lineTo(h.radius + 3, 0);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0, 0, h.radius * 0.75, 0, Math.PI * 2);
    ctx.fillStyle = "#ef4444";
    ctx.fill();
    ctx.strokeStyle = "#fef2f2";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

function render() {
  const time = gameState.elapsed;
  drawSkyAndClouds(time);

  if (!gameState.level) return;

  const { level, orbs, player } = gameState;

  drawCurrents(level.currents, time);
  drawFloatingIslands(level.obstacles);
  drawHazards(level.hazards, time);

  // Draw floating golden orbs with warm glow
  for (let i = 0; i < orbs.length; i++) {
    const orb = orbs[i];
    if (orb.collected) continue;
    const bobY = orb.y + Math.sin(time * 3.2 + i * 1.4) * 5;

    ctx.save();
    const glow = ctx.createRadialGradient(orb.x, bobY, 2, orb.x, bobY, orb.radius * 2.2);
    glow.addColorStop(0, "rgba(253, 224, 71, 0.9)");
    glow.addColorStop(0.5, "rgba(251, 191, 36, 0.35)");
    glow.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(orb.x, bobY, orb.radius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(orb.x, bobY, orb.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#fde047";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#fef9c3";
    ctx.stroke();
    ctx.restore();
  }

  // Draw collection burst & floating score text
  for (const fx of gameState.collectEffects) {
    const p = fx.age / fx.duration;
    const alpha = Math.max(0, 1 - p);
    ctx.save();
    ctx.strokeStyle = `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, 10 + p * 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
    ctx.font = "bold 14px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`+${fx.value}`, fx.x, fx.y - 10 - p * 18);
    ctx.restore();
  }

  // Draw goal portal with pulsing golden-emerald ring and clear label
  const pulse = 1 + 0.08 * Math.sin(time * 4);
  ctx.save();
  ctx.beginPath();
  ctx.arc(level.goal.x, level.goal.y, level.goal.radius * pulse, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(45, 212, 191, 0.28)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#fbbf24";
  ctx.stroke();

  ctx.fillStyle = "#fef08a";
  ctx.font = "bold 11px 'Plus Jakarta Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GOAL", level.goal.x, level.goal.y - level.goal.radius - 8);
  ctx.restore();

  if (player) {
    drawPlayer(ctx, player, time);
  }

  drawTutorialHints(player, level, time);
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - gameState.lastTime) / 1000, 0.05);
  gameState.lastTime = timestamp;
  gameState.elapsed += dt;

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
    startGame(0);
  } else if (gameState.status === "level_complete") {
    loadLevel(gameState.currentLevelIndex + 1);
    gameState.status = "playing";
    overlay.classList.add("hidden");
  } else {
    restartGame();
  }
});

controlsBtn.addEventListener("click", () => {
  controlsPanel.classList.toggle("hidden");
});

level1Btn.addEventListener("click", () => {
  startGame(0);
});

level2Btn.addEventListener("click", () => {
  if (gameState.unlockedLevel >= 2) {
    startGame(1);
  }
});

// Initialize first level preview, level lock state, and start loop
updateLevelSelectUI();
loadLevel(0);
requestAnimationFrame((ts) => {
  gameState.lastTime = ts;
  requestAnimationFrame(gameLoop);
});
