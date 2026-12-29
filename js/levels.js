const LEVELS = [
  {
    id: 1,
    name: "Gentle Breeze",
    timeLimit: 45,
    start: { x: 70, y: 250 },
    goal: { x: 730, y: 250, radius: 22 },
    currents: [
      { x: 140, y: 160, width: 220, height: 180, vx: 190, vy: -40 },
      { x: 420, y: 120, width: 220, height: 260, vx: 180, vy: 50 }
    ],
    obstacles: [
      { x: 375, y: 0, width: 30, height: 150 },
      { x: 375, y: 350, width: 30, height: 150 }
    ],
    orbs: [
      { x: 240, y: 220, radius: 10, value: 100 },
      { x: 490, y: 190, radius: 10, value: 100 },
      { x: 600, y: 290, radius: 10, value: 100 }
    ]
  },
  {
    id: 2,
    name: "Crosswinds",
    timeLimit: 50,
    start: { x: 70, y: 420 },
    goal: { x: 720, y: 80, radius: 22 },
    currents: [
      { x: 120, y: 300, width: 180, height: 160, vx: 160, vy: -180 },
      { x: 330, y: 140, width: 160, height: 220, vx: 40, vy: -220 },
      { x: 520, y: 40, width: 170, height: 180, vx: 210, vy: 20 }
    ],
    obstacles: [
      { x: 290, y: 0, width: 28, height: 240 },
      { x: 500, y: 240, width: 28, height: 260 }
    ],
    orbs: [
      { x: 210, y: 360, radius: 10, value: 100 },
      { x: 410, y: 240, radius: 10, value: 100 },
      { x: 410, y: 120, radius: 10, value: 100 },
      { x: 610, y: 110, radius: 10, value: 100 }
    ]
  }
];
