// Scratch gallery for the decor part, round 6: bridges side-on, wares, bricole, leaves, in daylight. Not part of the game.
VENICE_LEVELS.push({
  id: 'zzdecb', name: 'Decor gallery 6', intro: 'Test only.', sky: 'day', outside: 'water',
  bounds: { x0: -11, x1: 12, z0: -9, z1: 9 }, start: { x: -6, z: 2 },
  water: [{ x0: -2, x1: 2, z0: -9, z1: 9 }, { x0: 5.5, x1: 12, z0: -9, z1: 9 }],
  ground: [{ x0: -10.5, x1: -8, z0: 4, z1: 8, type: 'terracotta' }, { x0: -8, x1: -5.5, z0: 4, z1: 8, type: 'dark' }, { x0: -5.5, x1: -3, z0: 6, z1: 8, type: 'sand' }],
  buildings: [{ x0: -11, x1: -2.5, z0: -9, z1: -7, h: 4, wall: '#cc9282' }],
  solids: [{ x0: 2.6, x1: 5, y1: 0.6, z0: -8, z1: -7.7, look: 'brick' }, { x0: 2.6, x1: 2.9, y1: 0.6, z0: -7.7, z1: -5.5, look: 'brick' }, { x0: -5, x1: -3, y1: 2.4, z0: -6.6, z1: -6.2, look: 'stone' },
    { x0: 3, x1: 4, y0: 0.9, y1: 0.98, z0: 5, z1: 6.4, look: 'plank' }, { x0: 2.8, x1: 3.7, y1: 0.75, z0: 7, z1: 7.9, look: 'crate' }],
  decor: [
    { kind: 'bridge', x0: -3, x1: 3, z0: -4.2, z1: -2.8, h: 1.25, axis: 'x' }, { kind: 'bridge', x0: -3, x1: 3, z0: 0.6, z1: 2, h: 1.0, axis: 'x', look: 'stone' }, { kind: 'bridge', x0: -3, x1: 3, z0: 5.6, z1: 7, h: 1.5, axis: 'x', look: 'marble' },
    { kind: 'stall', x: -8, z: -4, w: 2.4, stripe: 'red', wares: 'meat' }, { kind: 'stall', x: -5, z: -1, w: 2, stripe: 'yellow', wares: 'cheese' }, { kind: 'stall', x: -8.5, z: 1, w: 2, stripe: 'blue', wares: 'fruit' }, { kind: 'stall', x: 3.9, z: -4.5, w: 2, stripe: 'green', wares: 'fish' },
    { kind: 'tree', x: -6, z: 4.5 }, { kind: 'barrel', x: -4, z: 3.6 }, { kind: 'well', x: 3.8, z: 2.4 }, { kind: 'lamp', x: -3.2, z: 4.2 }, { kind: 'cafe', x: -9, z: 6 }, { kind: 'bench', x: -7, z: 7.2 },
    { kind: 'boat', x: 6.4, z: 3, axis: 'z', style: 'gondola' }, { kind: 'boat', x: 6.4, z: -3, axis: 'z' }, { kind: 'post', x: 6.2, z: 0 }, { kind: 'pole', x: 0, z: 4 },
    { kind: 'washline', a: [-10, 3.2, -6.5], b: [-4, 3.0, -6.5], n: 8 }
  ],
  loot: { kind: 'fish', x: -6, z: 3, y: 0 }, goal: { x0: -7, x1: -5, z0: 2, z1: 4, minY: 0 }, solution: [{ loot: true }]
});
