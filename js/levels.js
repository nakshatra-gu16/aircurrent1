const LEVELS = [
  {
    id: 1,
    name: "Gentle Breeze",
    timeLimit: 45,
    start: { x: 70, y: 360 },
    goal: { x: 730, y: 140, radius: 22 },
    currents: [
      // Rightward current
      { x: 120, y: 300, width: 200, height: 120, vx: 210, vy: 0 },
      // Upward current
      { x: 350, y: 130, width: 120, height: 290, vx: 0, vy: -540 },
      // Rightward upper current
      { x: 500, y: 100, width: 180, height: 130, vx: 220, vy: 0 }
    ],
    obstacles: [
      { x: 20, y: 420, width: 140, height: 30 },
      { x: 340, y: 420, width: 140, height: 30 },
      { x: 650, y: 200, width: 130, height: 30 }
    ],
    orbs: [
      { x: 220, y: 350, radius: 10, value: 100 },
      { x: 410, y: 240, radius: 10, value: 100 },
      { x: 590, y: 150, radius: 10, value: 100 }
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
