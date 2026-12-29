function createPlayer(startX, startY) {
  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    radius: 14,
    accel: 520,
    maxSpeed: 340,
    drag: 0.94,
    facing: 1,
    animState: "idle" // "idle" | "running" | "jumping" | "falling"
  };
}

function updatePlayer(player, keys, currents, canvasWidth, canvasHeight, dt) {
  let ax = 0;
  let ay = 0;

  if (keys["ArrowLeft"] || keys["KeyA"]) {
    ax -= player.accel;
    player.facing = -1;
  }
  if (keys["ArrowRight"] || keys["KeyD"]) {
    ax += player.accel;
    player.facing = 1;
  }
  if (keys["ArrowUp"] || keys["KeyW"]) ay -= player.accel;
  if (keys["ArrowDown"] || keys["KeyS"]) ay += player.accel;

  player.vx += ax * dt;
  player.vy += ay * dt;

  // Apply air current forces when inside a wind zone
  for (const current of currents) {
    if (
      player.x >= current.x &&
      player.x <= current.x + current.width &&
      player.y >= current.y &&
      player.y <= current.y + current.height
    ) {
      player.vx += current.vx * dt;
      player.vy += current.vy * dt;
    }
  }

  // Apply drag
  const frameDrag = Math.pow(player.drag, dt * 60);
  player.vx *= frameDrag;
  player.vy *= frameDrag;

  // Clamp max speed
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > player.maxSpeed) {
    const scale = player.maxSpeed / speed;
    player.vx *= scale;
    player.vy *= scale;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Keep player inside canvas bounds
  if (player.x - player.radius < 0) {
    player.x = player.radius;
    player.vx = 0;
  } else if (player.x + player.radius > canvasWidth) {
    player.x = canvasWidth - player.radius;
    player.vx = 0;
  }

  if (player.y - player.radius < 0) {
    player.y = player.radius;
    player.vy = 0;
  } else if (player.y + player.radius > canvasHeight) {
    player.y = canvasHeight - player.radius;
    player.vy = 0;
  }

  // Determine animation state
  if (player.vy < -35) {
    player.animState = "jumping";
  } else if (player.vy > 35) {
    player.animState = "falling";
  } else if (Math.abs(player.vx) > 25) {
    player.animState = "running";
  } else {
    player.animState = "idle";
  }
}

function drawPlayer(ctx, player, time = 0) {
  ctx.save();
  ctx.translate(player.x, player.y);

  // Outer contrast aura so character stands out against sky and platforms
  const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, player.radius * 2.3);
  aura.addColorStop(0, "rgba(253, 224, 71, 0.45)");
  aura.addColorStop(0.5, "rgba(45, 212, 191, 0.25)");
  aura.addColorStop(1, "rgba(45, 212, 191, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius * 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(player.facing, 1);

  const state = player.animState;
  let bobY = 0;
  let lean = 0;
  let legSwing = 0;
  let armAngle = 0;
  let scarfWave = Math.sin(time * 5) * 3;

  if (state === "idle") {
    bobY = Math.sin(time * 4) * 2;
    armAngle = 0.2 + Math.sin(time * 4) * 0.08;
  } else if (state === "running") {
    bobY = Math.abs(Math.sin(time * 14)) * -2.5;
    lean = 0.16;
    legSwing = Math.sin(time * 14) * 6;
    armAngle = -0.3 + Math.sin(time * 14) * 0.35;
    scarfWave = Math.sin(time * 14) * 4;
  } else if (state === "jumping") {
    lean = 0.08;
    armAngle = -0.85;
    scarfWave = 5;
  } else if (state === "falling") {
    lean = -0.08;
    armAngle = -0.35 + Math.sin(time * 10) * 0.15;
    scarfWave = -6;
  }

  ctx.translate(0, bobY);
  ctx.rotate(lean);

  // Flowing turquoise-gold wind scarf behind character
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.quadraticCurveTo(-14, -4 + scarfWave, -22, 2 + scarfWave * 0.8);
  ctx.quadraticCurveTo(-14, 5 + scarfWave * 0.5, -4, 3);
  ctx.closePath();
  ctx.fillStyle = "#2dd4bf";
  ctx.fill();
  ctx.strokeStyle = "#fef08a";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Legs
  ctx.strokeStyle = "#fde68a";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-3, 7);
  ctx.lineTo(-4 - legSwing * 0.7, 13);
  ctx.moveTo(3, 7);
  ctx.lineTo(4 + legSwing * 0.7, 13);
  ctx.stroke();

  // Torso / Cloak
  ctx.beginPath();
  ctx.roundRect(-8, -6, 16, 14, 6);
  ctx.fillStyle = "#0f766e";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#fef08a";
  ctx.stroke();

  // Glider Arm / Wing
  ctx.save();
  ctx.translate(2, -1);
  ctx.rotate(armAngle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(9, 2);
  ctx.strokeStyle = "#5eead4";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Head / Hood
  ctx.beginPath();
  ctx.arc(0, -8, 8, 0, Math.PI * 2);
  ctx.fillStyle = "#fde047";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  // Expressive eye/visor
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(3.5, -8.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
