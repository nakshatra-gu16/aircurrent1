const LEVELS = [
  {
    id: 1,
    name: "Gentle Breeze",
    timeLimit: 60,
    start: { x: 85, y: 390 },
    goal: { x: 250, y: 125, radius: 22 },
    currents: [
      // 1. Rightward current across first small gap
      { x: 190, y: 330, width: 160, height: 100, vx: 200, vy: 0 },
      // 2. Upward current to reach the upper platform
      { x: 490, y: 150, width: 120, height: 280, vx: 0, vy: -540 },
      // 3. Leftward current to glide to the goal platform
      { x: 360, y: 90, width: 220, height: 110, vx: -200, vy: 0 }
    ],
    obstacles: [
      // Safe starting platform
      { x: 20, y: 420, width: 170, height: 32 },
      // Safe mid landing area
      { x: 340, y: 420, width: 160, height: 32 },
      // Safe upper landing area
      { x: 590, y: 200, width: 170, height: 32 },
      // Goal platform
      { x: 190, y: 160, width: 150, height: 32 }
    ],
    orbs: [
      { x: 270, y: 375, radius: 10, value: 100 },
      { x: 550, y: 280, radius: 10, value: 100 },
      { x: 460, y: 135, radius: 10, value: 100 }
    ],
    hazards: []
  },
  {
    id: 2,
    name: "Crosswinds",
    timeLimit: 55,
    start: { x: 75, y: 390 },
    goal: { x: 65, y: 68, radius: 22 },
    currents: [
      // 1. Rightward current across first wide gap
      { x: 150, y: 320, width: 170, height: 100, vx: 230, vy: 0 },
      // 2. Upward current to lift to the high-right platform
      { x: 470, y: 160, width: 110, height: 250, vx: 0, vy: -560 },
      // 3. Leftward crosswind across the upper sky gap
      { x: 340, y: 80, width: 250, height: 100, vx: -240, vy: 0 },
      // 4. Final upward-left boost to the goal platform
      { x: 80, y: 50, width: 100, height: 120, vx: -120, vy: -420 }
    ],
    obstacles: [
      // Start platform
      { x: 20, y: 420, width: 120, height: 30 },
      // Mid-low landing platform
      { x: 330, y: 390, width: 110, height: 30 },
      // High-right landing platform
      { x: 610, y: 200, width: 120, height: 30 },
      // Upper-mid stepping platform
      { x: 190, y: 150, width: 110, height: 30 },
      // Final goal platform
      { x: 20, y: 100, width: 100, height: 28 }
    ],
    orbs: [
      { x: 235, y: 360, radius: 10, value: 100 },
      { x: 525, y: 265, radius: 10, value: 100 },
      { x: 465, y: 125, radius: 10, value: 100 },
      { x: 130, y: 105, radius: 10, value: 100 }
    ],
    hazards: [
      {
        type: "patrol",
        baseX: 455,
        baseY: 265,
        rangeX: 0,
        rangeY: 75,
        speed: 2.2,
        radius: 14
      },
      {
        type: "orbit",
        centerX: 335,
        centerY: 135,
        orbitRadius: 42,
        speed: 2.4,
        radius: 13
      }
    ]
  }
];
