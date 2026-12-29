function createPlayer(startX, startY) {
  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    radius: 14,
    accel: 520,
    maxSpeed: 340,
    drag: 0.94
  };
}

function updatePlayer(player, keys, currents, canvasWidth, canvasHeight, dt) {
  let ax = 0;
  let ay = 0;

  if (keys["ArrowLeft"] || keys["KeyA"]) ax -= player.accel;
  if (keys["ArrowRight"] || keys["KeyD"]) ax += player.accel;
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
}

function drawPlayer(ctx, player) {
  ctx.save();

  // Outer turquoise aura
  const aura = ctx.createRadialGradient(
    player.x,
    player.y,
    player.radius * 0.3,
    player.x,
    player.y,
    player.radius * 2.1
  );
  aura.addColorStop(0, "rgba(45, 212, 191, 0.55)");
  aura.addColorStop(1, "rgba(45, 212, 191, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Main body
  const bodyGrad = ctx.createRadialGradient(
    player.x - 4,
    player.y - 4,
    2,
    player.x,
    player.y,
    player.radius
  );
  bodyGrad.addColorStop(0, "#fef08a");
  bodyGrad.addColorStop(0.55, "#2dd4bf");
  bodyGrad.addColorStop(1, "#0f766e");

  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Warm golden rim
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#fde68a";
  ctx.stroke();

  ctx.restore();
}
