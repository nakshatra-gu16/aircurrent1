function createPlayer(startX, startY) {
  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    radius: 14,
    accel: 1200,
    airAccel: 850,
    maxSpeed: 260,
    maxFallSpeed: 520,
    gravity: 980,
    jumpForce: -430,
    groundFriction: 0.82,
    airDrag: 0.96,
    onGround: false,
    coyoteTimer: 0,
    windVx: 0,
    windVy: 0,
    facing: 1,
    animState: "idle" // "idle" | "running" | "jumping" | "falling"
  };
}

function updatePlayer(player, keys, currents, obstacles, canvasWidth, canvasHeight, dt) {
  const moveLeft = keys["ArrowLeft"] || keys["KeyA"];
  const moveRight = keys["ArrowRight"] || keys["KeyD"];
  const jumpPressed = keys["Space"] || keys["ArrowUp"] || keys["KeyW"];

  const currentAccel = player.onGround ? player.accel : player.airAccel;

  if (moveLeft) {
    player.vx -= currentAccel * dt;
    player.facing = -1;
  }
  if (moveRight) {
    player.vx += currentAccel * dt;
    player.facing = 1;
  }

  // Smooth deceleration when no horizontal input
  if (!moveLeft && !moveRight) {
    const damping = player.onGround
      ? Math.pow(player.groundFriction, dt * 60)
      : Math.pow(player.airDrag, dt * 60);
    player.vx *= damping;
    if (Math.abs(player.vx) < 4) player.vx = 0;
  }

  // Clamp horizontal speed
  if (player.vx > player.maxSpeed) player.vx = player.maxSpeed;
  if (player.vx < -player.maxSpeed) player.vx = -player.maxSpeed;

  // Coyote time & jump
  if (player.onGround) {
    player.coyoteTimer = 0.1;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (jumpPressed && player.coyoteTimer > 0) {
    player.vy = player.jumpForce;
    player.onGround = false;
    player.coyoteTimer = 0;
  }

  // Compute target wind from any current zones the player is inside
  let targetWindVx = 0;
  let targetWindVy = 0;
  for (const current of currents) {
    if (
      player.x >= current.x &&
      player.x <= current.x + current.width &&
      player.y >= current.y &&
      player.y <= current.y + current.height
    ) {
      targetWindVx += current.vx * 1.4;
      targetWindVy += current.vy * 2.2;
    }
  }

  // Smoothly transition wind forces when entering, leaving, or switching zones
  const windLerp = 1 - Math.exp(-8 * dt);
  player.windVx += (targetWindVx - player.windVx) * windLerp;
  player.windVy += (targetWindVy - player.windVy) * windLerp;

  // Reduce gravity inside upward currents so the player can rise to higher platforms
  const effectiveGravity = targetWindVy < -50 ? player.gravity * 0.45 : player.gravity;
  player.vy += effectiveGravity * dt;

  // Apply wind push while keeping normal player steering active
  player.vx += player.windVx * dt;
  player.vy += player.windVy * dt;

  // Allow higher combined speed when riding a horizontal current across gaps
  const combinedMaxVx = player.maxSpeed + Math.abs(player.windVx) * 0.55;
  if (player.vx > combinedMaxVx) player.vx = combinedMaxVx;
  if (player.vx < -combinedMaxVx) player.vx = -combinedMaxVx;

  // Clamp fall speed
  if (player.vy > player.maxFallSpeed) {
    player.vy = player.maxFallSpeed;
  }

  // Move horizontally and resolve X collisions
  player.x += player.vx * dt;
  if (player.x - player.radius < 0) {
    player.x = player.radius;
    player.vx = 0;
  } else if (player.x + player.radius > canvasWidth) {
    player.x = canvasWidth - player.radius;
    player.vx = 0;
  }

  for (const obs of obstacles) {
    if (
      player.x + player.radius > obs.x &&
      player.x - player.radius < obs.x + obs.width &&
      player.y + player.radius > obs.y &&
      player.y - player.radius < obs.y + obs.height
    ) {
      if (player.vx > 0) {
        player.x = obs.x - player.radius;
      } else if (player.vx < 0) {
        player.x = obs.x + obs.width + player.radius;
      }
      player.vx = 0;
    }
  }

  // Move vertically and resolve Y collisions (controlled landing)
  const prevBottom = player.y + player.radius;
  player.y += player.vy * dt;
  player.onGround = false;

  if (player.y - player.radius < 0) {
    player.y = player.radius;
    player.vy = 0;
  }

  for (const obs of obstacles) {
    if (
      player.x + player.radius > obs.x &&
      player.x - player.radius < obs.x + obs.width &&
      player.y + player.radius > obs.y &&
      player.y - player.radius < obs.y + obs.height
    ) {
      if (player.vy >= 0 && prevBottom <= obs.y + 12) {
        player.y = obs.y - player.radius;
        player.vy = 0;
        player.onGround = true;
      } else if (player.vy < 0) {
        player.y = obs.y + obs.height + player.radius;
        player.vy = 0;
      }
    }
  }

  // Determine animation state
  if (!player.onGround) {
    player.animState = player.vy < 0 ? "jumping" : "falling";
  } else if (Math.abs(player.vx) > 20) {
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
