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
    ]
  },
  {
    id: 2,
    name: "Crosswinds",
    timeLimit: 50,
    start: { x: 70, y: 400 },
    goal: { x: 110, y: 80, radius: 22 },
    currents: [
      // Rightward current
      { x: 140, y: 340, width: 220, height: 110, vx: 220, vy: 0 },
      // Upward current
      { x: 540, y: 150, width: 120, height: 280, vx: 0, vy: -560 },
      // Leftward current
      { x: 180, y: 60, width: 320, height: 110, vx: -230, vy: 0 }
    ],
    obstacles: [
      { x: 20, y: 440, width: 150, height: 30 },
      { x: 400, y: 390, width: 130, height: 30 },
      { x: 520, y: 430, width: 160, height: 30 },
      { x: 60, y: 140, width: 130, height: 30 }
    ],
    orbs: [
      { x: 250, y: 380, radius: 10, value: 100 },
      { x: 600, y: 280, radius: 10, value: 100 },
      { x: 350, y: 110, radius: 10, value: 100 },
      { x: 220, y: 110, radius: 10, value: 100 }
    ]
  }
];
