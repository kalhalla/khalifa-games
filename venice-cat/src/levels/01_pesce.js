// District 1: the tutorial heist. One keeper, one distraction, one climb.
VENICE_LEVELS.push({
  id: 'pesce', name: 'Campo del Pesce', intro: 'Steal the big fish. Carry it to the rooftop.',
  sky: 'day',
  bounds: { x0: -10, x1: 10, z0: -11, z1: 6.4 },
  start: { x: 0.5, z: 4.2 },
  cam: { xMin: -3.6, xMax: 3.6, zMin: -4.6, zMax: 3.4 },
  water: [{ x0: -10, x1: -5.5, z0: -11, z1: 6.4 }],
  ground: [{ x0: -5.5, x1: 10, z0: 6.4, z1: 20, type: 'grass' }],
  buildings: [
    { x0: -5.5, x1: -0.5, z0: -11, z1: -6, h: 6.0, wall: '#cc9282', name: 'tall', windows: [{ x: 1.2, y: 1.1, w: .6, h: 1 }, { x: 3.7, y: 1.1, w: .6, h: 1 }, { x: 1.2, y: 3.3, w: .6, h: 1.1 }, { x: 3.7, y: 3.3, w: .6, h: 1.1 }] },
    { x0: -0.5, x1: 5.5, z0: -11, z1: -6, h: 3.5, wall: '#dcb36c', name: 'roof', shutter: '#7a3b2e', windows: [{ x: 1.0, y: 1.15, w: .6, h: 1 }, { x: 5.25, y: 2.0, w: .5, h: .8 }], doors: [{ x: 3.1, w: 0.9, h: 1.7 }] },
    { x0: 5.5, x1: 10, z0: -6, z1: 6.4, h: 5.0, wall: '#c9a184', name: 'east' }
  ],
  solids: [
    { x0: 1.6, x1: 3.6, y0: 2.02, y1: 2.1, z0: -6, z1: -5.0, look: 'awning:green', name: 'awning' },
    { x0: 3.7, x1: 4.6, y1: 0.55, z0: -5.95, z1: -5.05, look: 'crate', name: 'crate' },
    { x0: 4.6, x1: 5.4, y1: 1.1, z0: -5.95, z1: -5.1, look: 'crate', name: 'crate' },
    { x0: 2.9, x1: 3.7, y1: 0.5, z0: -1.4, z1: -0.6, look: 'crate', name: 'stand' },
    { x0: -5.5, x1: 5.5, y1: 0.6, z0: 6.0, z1: 6.4, look: 'stone', name: 'wall' }
  ],
  decor: [
    { kind: 'stall', x: -1.6, z: -1.75, w: 2, stripe: 'red', wares: 'fish', name: 'table' },
    { kind: 'well', x: 1.2, z: 1.5 },
    { kind: 'barrel', x: 0.6, z: -1.75 },
    { kind: 'lamp', x: -4.7, z: 3.6 },
    { kind: 'chimney', x: 1.2, y: 3.5, z: -9.2 },
    { kind: 'pole', x: -6.4, z: -2.2, h: 2.6 }, { kind: 'pole', x: -6.7, z: 2.6, h: 2.3 }, { kind: 'pole', x: -6.2, z: 5.6, h: 2.8 },
    { kind: 'boat', x: -7.3, z: 0.6 },
    { kind: 'tree', x: -3.6, z: 8.2, h: 3.6 }, { kind: 'tree', x: 0.6, z: 9.0, h: 4.2 }, { kind: 'tree', x: 3.9, z: 7.9, h: 3.2 },
    { kind: 'washline', a: [5.5, 3.6, 3.9], b: [-4.7, 3.15, 3.6], n: 5 },
    { kind: 'washline', a: [-5.3, 4.6, -5.95], b: [5.5, 4.4, -1.6], n: 5 }
  ],
  props: [
    { id: 'bottle', kind: 'bottle', x: 0.6, z: -1.75, y: 0.8 },
    { id: 'bucket', kind: 'bucket', x: -4.5, z: 0.8 },
    { id: 'pot', kind: 'pot', x: 1.52, z: 1.82, y: 0.85 },
    { id: 'lemons', kind: 'lemons', x: 3.3, z: -1.0, y: 0.5 }
  ],
  loot: { kind: 'fish', x: -1.6, z: -1.5, y: 0.84, label: 'the big fish' },
  npcs: [
    { id: 'fishmonger', kind: 'keeper', x: -1.6, z: -2.8, face: 0, look: { shirt: '#3d6f9a', apron: '#f2eee4', hat: 'cap', tash: true, tool: 'broom' }, lines: { loot: 'My fish!' } }
  ],
  goal: { x0: -0.5, x1: 5.5, z0: -11, z1: -6, minY: 3.4 },
  mouse: {
    start: 'Psst. That big fish. Make a racket first.',
    gone: 'He’s off! Nab the fish!',
    loot: 'Crates, awning, roof. Go!',
    shooed: 'Told you. Distract him first.',
    win: 'Ha! Supper. Tomorrow, something shinier.'
  },
  solution: [
    { prop: 'pot' },
    { waitFor: 'npcFar:fishmonger:2.5', timeout: 10 },
    { pounce: [-0.3, 0.4] }, { pounce: [-1.5, -0.7] },
    { loot: true },
    { pounce: [0.8, -3.0] }, { pounce: [3.0, -3.9] }, { pounce: [4.6, -4.4] },
    { pounce: [5.0, -5.5], expect: { y: 1.1 } },
    { pounce: [3.2, -5.5], expect: { y: 2.1 } },
    { pounce: [2.8, -6.6], expect: { y: 3.5 } }
  ]
});
