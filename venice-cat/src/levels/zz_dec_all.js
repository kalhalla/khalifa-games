// Scratch gallery for the decor part: every look and optional field, at dusk. Not part of the game.
VENICE_LEVELS.push({
  id: 'zzdec', name: 'Decor gallery', intro: 'Test only.', sky: 'dusk', outside: 'water',
  bounds: { x0: -10, x1: 10, z0: -8, z1: 9 }, start: { x: 0, z: 2 },
  water: [{ x0: -10, x1: 10, z0: 4, z1: 9 }],
  ground: [{ x0: -9, x1: -6, z0: 0, z1: 3, type: 'grass' }, { x0: 6, x1: 9, z0: 0, z1: 3, type: 'wood' }, { x0: -2, x1: 2, z0: -1, z1: 1, type: 'carpet' }],
  buildings: [{ x0: -10, x1: 10, z0: -8, z1: -6, h: 4, wall: '#cc9282' }],
  solids: [
    { x0: -9, x1: -8, y1: 0.8, z0: -5.5, z1: -4.5, look: 'brick' }, { x0: -7.5, x1: -6.5, y1: 0.8, z0: -5.5, z1: -4.5, look: 'stone' },
    { x0: -6, x1: -5, y1: 0.8, z0: -5.5, z1: -4.5, look: 'marble' }, { x0: -4.5, x1: -3.5, y1: 0.8, z0: -5.5, z1: -4.5, look: 'gold' },
    { x0: -3, x1: -2, y1: 0.8, z0: -5.5, z1: -4.5, look: 'glass' }, { x0: -1.5, x1: -0.5, y1: 0.8, z0: -5.5, z1: -4.5, look: 'tile' },
    { x0: 0, x1: 1, y1: 0.8, z0: -5.5, z1: -4.5, look: 'dark' }, { x0: 1.5, x1: 2.5, y1: 0.8, z0: -5.5, z1: -4.5, look: '#5d6f55' },
    { x0: 3, x1: 4, y1: 0.8, z0: -5.5, z1: -4.5, look: 'wood' }, { x0: 4.5, x1: 6.3, y1: 1.5, z0: -5.5, z1: -4.5, look: 'crate' },
    { x0: 7, x1: 9, y1: 0.9, z0: -5.3, z1: -4.7, look: 'hedge' },
    { x0: -9, x1: -7, y0: 0.2, y1: 1.0, z0: -3, z1: -2.85, look: 'iron' }, { x0: -6, x1: -3, y0: 0.9, y1: 0.96, z0: -3, z1: -2.94, look: 'rope' },
    { x0: -2, x1: 0, y0: 1.2, y1: 1.28, z0: -3.5, z1: -2.7, look: 'awning:purple' }, { x0: 0.5, x1: 2.5, y0: 1.2, y1: 1.28, z0: -3.5, z1: -2.7, look: 'awning:black', bouncy: 2.5 },
    { x0: 3, x1: 5, y0: 0.5, y1: 0.58, z0: -3.5, z1: -2.7, look: 'marble' }, { x0: 5.5, x1: 7.5, y0: 0.5, y1: 0.58, z0: -3.5, z1: -2.7, look: 'glass' },
    { x0: 8, x1: 9.5, y1: 0.6, z0: -3.5, z1: -2.7, look: 'awning:blue', name: 'gate' }
  ],
  decor: [
    { kind: 'well', x: -4, z: 0, arch: true }, { kind: 'lamp', x: -1, z: 3, arms: 3 }, { kind: 'lamp', x: 2, z: 3, arms: 2 }, { kind: 'lamp', x: 4, z: 3, lit: false },
    { kind: 'bench', x: 4, z: 0, look: 'wood' }, { kind: 'bench', x: 7.5, z: -1, axis: 'z', look: 'marble' }, { kind: 'cafe', x: 0.5, z: -1.6, color: '#8a3b2e' },
    { kind: 'boat', x: -6, z: 5.2, axis: 'x', style: 'gondola' }, { kind: 'boat', x: 0, z: 5.2, axis: 'x', style: 'barge' }, { kind: 'boat', x: 6, z: 5.2, axis: 'x', color: '#3b6a9a' },
    { kind: 'post', x: -9, z: 5, color: '#3b6a9a' }, { kind: 'pole', x: 9, z: 5, color: '#2f6b55' }, { kind: 'tree', x: -7.5, z: 1.5 }, { kind: 'barrel', x: 2.5, z: 0, color: '#5a6b4a' },
    { kind: 'stall', x: -7, z: -0.8, w: 3, stripe: 'green', wares: 'veg', cloth: '#f3e3c0' }, { kind: 'stall', x: 6.5, z: 1.6, w: 1.6, stripe: 'black', wares: 'bread', canopy: false },
    { kind: 'washline', a: [-9, 3.4, 2], b: [-2, 3.2, 3.6], n: 9 }, { kind: 'bridge', x0: 8.2, x1: 9.6, z0: 3, z1: 9.5, h: 1.25, axis: 'z', look: 'stone' }
  ],
  movers: [{ id: 'b1', look: 'barge', size: [3.4, 1.6], path: [[-7, 7.6], [5, 7.6]], speed: 1.2, pause: 1 }, { id: 'p1', look: 'plank', size: [1.6, 0.5], path: [[-5, 1.2, -1.5], [-5, 2.2, -1.5]], speed: 0.5, pause: 1, rope: true }, { id: 'c1', look: 'crate', size: [0.8, 0.8], path: [[2, 0.3, 1.5], [2, 1.3, 1.5]], speed: 0.5, pause: 1 }],
  triggers: [{ on: 'start', do: [{ slide: 'gate', by: [0, 0, 0.5], time: 1 }] }],
  loot: { kind: 'fish', x: 9, z: 2, y: 0 }, goal: { x0: 9, x1: 10, z0: 1, z1: 3, minY: 0 }, solution: [{ loot: true }]
});
