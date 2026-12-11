// District 2: water, a dog on a rope, and pigeons. One keeper, one walker.
VENICE_LEVELS.push({
  id: 'salumi', name: 'Calle dei Salumi', intro: 'Steal the sausages. Carry them to the boathouse roof.',
  sky: 'gold',
  bounds: { x0: -10, x1: 10, z0: -9, z1: 8 },
  start: { x: -5.4, z: 6.3 },
  cam: { xMin: -7.6, xMax: 7.6, zMin: -4.4, zMax: 5.6 },
  water: [{ x0: -10, x1: 10, z0: -0.5, z1: 4.4 }],
  ground: [{ x0: -10, x1: 10, z0: 8, z1: 22, type: 'grass' }, { x0: 3.5, x1: 10, z0: 4.4, z1: 8, type: 'terracotta' }],
  buildings: [
    { x0: -10, x1: -6.2, z0: -9, z1: -5, h: 5.6, wall: '#c7a0a0', shutter: '#4f6b58', windows: [{ x: 0.9, y: 1.2, w: .6, h: 1 }, { x: 2.5, y: 1.2, w: .6, h: 1 }, { x: 0.9, y: 3.4, w: .6, h: 1.1 }, { x: 2.5, y: 3.4, w: .6, h: 1.1 }] },
    { x0: -6.2, x1: -0.4, z0: -9, z1: -5, h: 3.8, wall: '#dcb36c', shutter: '#7a3b2e', windows: [{ x: 1.0, y: 2.5, w: .55, h: .8 }, { x: 4.6, y: 2.5, w: .55, h: .8 }], doors: [{ x: 2.6, w: 0.9, h: 1.7 }] },
    { x0: -0.4, x1: 3.0, z0: -9, z1: -5, h: 6.3, wall: '#b9785a', shutter: '#e0c9a6', windows: [{ x: 0.7, y: 1.2, w: .6, h: 1 }, { x: 2.1, y: 1.2, w: .6, h: 1 }, { x: 0.7, y: 3.6, w: .6, h: 1.1 }, { x: 2.1, y: 3.6, w: .6, h: 1.1 }] },
    { x0: 3.0, x1: 7.2, z0: -9, z1: -5, h: 4.3, wall: '#e0c9a6', shutter: '#7a3b2e', windows: [{ x: 0.7, y: 2.6, w: .6, h: .9 }, { x: 2.9, y: 2.6, w: .6, h: .9 }], doors: [{ x: 1.7, w: 0.9, h: 1.7 }] },
    { x0: 7.2, x1: 10, z0: -9, z1: -5, h: 5.4, wall: '#cc9282', shutter: '#4f6b58', windows: [{ x: 1.1, y: 1.2, w: .6, h: 1 }, { x: 1.1, y: 3.3, w: .6, h: 1.1 }] },
    { x0: -0.5, x1: 3.5, z0: 4.4, z1: 8, h: 2.6, wall: '#c9a184', name: 'boathouse', shutter: '#3f6f8f', doors: [{ x: 1.3, w: 1.4, h: 1.8 }], windows: [{ x: 0.3, y: 1.0, w: .5, h: .8 }, { x: 3.2, y: 1.0, w: .5, h: .8 }] }
  ],
  solids: [
    // over the dog: two crates and a long awning
    { x0: -6.1, x1: -5.3, y1: 0.55, z0: -4.95, z1: -4.15, look: 'crate', name: 'step1' },
    { x0: -5.3, x1: -4.5, y1: 1.1, z0: -4.95, z1: -4.15, look: 'crate', name: 'step2' },
    { x0: -4.5, x1: -0.5, y0: 2.02, y1: 2.1, z0: -5, z1: -4.0, look: 'awning:green', name: 'awning' },
    // boathouse steps (east side, in the yard)
    { x0: 3.5, x1: 4.3, y1: 0.65, z0: 5.4, z1: 6.2, look: 'crate', name: 'yard1' },
    { x0: 3.5, x1: 4.3, y1: 1.3, z0: 6.2, z1: 7.0, look: 'crate', name: 'yard2' },
    // low walls on the south edge
    { x0: -10, x1: -0.5, y1: 0.6, z0: 7.6, z1: 8, look: 'stone', name: 'wall' },
    { x0: 3.5, x1: 10, y1: 0.6, z0: 7.6, z1: 8, look: 'stone', name: 'wall' },
    { x0: 9.1, x1: 9.8, y1: 0.55, z0: 6.3, z1: 7.0, look: 'crate', name: 'yardcrate' }
  ],
  decor: [
    { kind: 'bridge', x0: -7.7, x1: -6.3, z0: -1.5, z1: 5.4, h: 1.0, axis: 'z', name: 'bridge' },
    { kind: 'stall', x: 5.0, z: -3.0, w: 2, stripe: 'red', wares: 'cheese', name: 'table' },
    { kind: 'boat', x: 7.2, z: 0.5, axis: 'x', len: 4.2, name: 'boat' },
    { kind: 'post', x: 6.6, z: 1.9, h: 0.8, name: 'postA' },
    { kind: 'post', x: 5.9, z: 3.15, h: 0.6, name: 'postB' },
    { kind: 'barrel', x: 8.7, z: -4.2 },
    { kind: 'barrel', x: -8.9, z: -4.3 },
    { kind: 'bench', x: -3.9, z: 7.0, axis: 'x' },
    { kind: 'cafe', x: -2.0, z: 5.7 },
    { kind: 'well', x: 7.0, z: 5.9 },
    { kind: 'barrel', x: -9.2, z: 6.9 },
    { kind: 'lamp', x: -8.8, z: 5.1 }, { kind: 'lamp', x: 2.6, z: -1.0 }, { kind: 'lamp', x: 9.3, z: 5.0 },
    { kind: 'pole', x: -9.0, z: 0.4, h: 2.6 }, { kind: 'pole', x: -4.6, z: 3.7, h: 2.3 }, { kind: 'pole', x: -1.2, z: 0.1, h: 2.8 },
    { kind: 'pole', x: 1.6, z: 3.7, h: 2.4 }, { kind: 'pole', x: 9.4, z: 3.6, h: 2.5 },
    { kind: 'boat', x: 1.4, z: 0.05, axis: 'x', len: 3.6 },
    { kind: 'tree', x: -7.2, z: 9.6, h: 4.0 }, { kind: 'tree', x: -1.8, z: 10.2, h: 3.4 }, { kind: 'tree', x: 6.6, z: 9.8, h: 3.8 },
    { kind: 'chimney', x: -3.0, y: 3.8, z: -7.6 }, { kind: 'chimney', x: 5.6, y: 4.3, z: -7.8 }, { kind: 'chimney', x: 1.3, y: 6.3, z: -7.2 },
    { kind: 'washline', a: [-6.2, 4.9, -4.95], b: [-0.4, 4.6, -4.95], n: 5 },
    { kind: 'washline', a: [3.0, 5.6, -4.95], b: [7.2, 5.0, -4.95], n: 4 }
  ],
  props: [
    { id: 'ball', kind: 'ball', x: -5.6, z: -2.5 },
    { id: 'bucket', kind: 'bucket', x: 1.7, z: -1.5 },
    { id: 'bottle', kind: 'bottle', x: 8.7, z: -4.2, y: 0.8 },
    { id: 'pot', kind: 'pot', x: -8.9, z: -4.3, y: 0.8 }
  ],
  loot: { kind: 'sausages', x: 5.0, z: -2.8, y: 0.84, label: 'the sausages' },
  npcs: [
    { id: 'butcher', kind: 'keeper', x: 5.0, z: -4.05, face: 0, hear: 7.5, look: { shirt: '#8e3b2a', apron: '#f2eee4', hat: 'chef', tash: true, tool: 'pan' }, lines: { loot: 'My sausages!', shoo: 'Scat!', hm: 'Blasted birds.' } },
    { id: 'dog', kind: 'dog', x: -2.6, z: -2.75, leash: 2.6 },
    { id: 'birds', kind: 'pigeons', x: 1.2, z: -3.8, n: 6 },
    { id: 'boy', kind: 'walker', x: 8.6, z: 5.3, path: [[8.6, 5.3], [8.6, 7.0], [5.6, 7.0]], loop: 'pingpong', pause: 1.6, look: { shirt: '#3f6f8f', hat: 'cap', hatColor: '#2c3e50', tool: 'baguette' }, lines: { shoo: 'Oi, cat!' } }
  ],
  goal: { x0: -0.5, x1: 3.5, z0: 4.4, z1: 8, minY: 2.5 },
  zones: {
    dogside: { x0: -10, x1: -5.4, z0: -5, z1: -0.6 },
    birdside: { x0: 0.3, x1: 3.2, z0: -5, z1: -0.5 },
    yard: { x0: 3.5, x1: 10, z0: 4.4, z1: 8 }
  },
  triggers: [
    { on: 'enter:dogside', do: [{ say: 'A dog on a rope. Bat the ball. He’ll chase it.' }] },
    { on: 'enter:birdside', do: [{ say: 'Pigeons! Barge in. The butcher will come to look.' }] },
    { on: 'land:step2', do: [{ say: 'Or go over him. Up here he can’t reach.' }] },
    { on: 'loot', once: false, do: [{ flag: 'got' }] },
    { on: 'lootLost', once: false, do: [{ unflag: 'got' }] },
    { on: 'enter:yard', if: 'got', do: [{ say: 'Mind the delivery boy. Crates, then the roof!' }] }
  ],
  mouse: {
    start: 'Sausages, over the canal. We don’t swim. Bridge!',
    gone: 'Off he trots. Round the stall and grab them!',
    loot: 'Not the bridge! Boat, posts, far bank.',
    shooed: 'Too keen. Get him looking elsewhere first.',
    win: 'A whole string! He can count them tomorrow.'
  },
  decorate(api) {
    // a rail of hanging salami by the butcher's door, and window boxes
    const dark = api.M('#3a2a1e'), meat = api.M('#8a2f24'), pale = api.M('#b5533c'), green = api.M('#4f7a3a'), terra = api.M('#b5653f');
    api.box(5.9, 7.0, 2.0, 2.06, -4.98, -4.9, dark);
    for (let i = 0; i < 5; i++) api.cyl(6.05 + i * 0.2, 1.42 + (i % 2) * 0.12, -4.9, 0.055, 0.07, 0.56 - (i % 2) * 0.12, 7, i % 2 ? pale : meat);
    for (const [x, y] of [[-8.8, 3.3], [-7.2, 3.3], [0.6, 3.5], [2.0, 3.5], [8.6, 3.2]]) { api.box(x - 0.4, x + 0.4, y, y + 0.14, -5.0, -4.84, terra); api.box(x - 0.36, x + 0.36, y + 0.14, y + 0.3, -4.98, -4.86, green); }
  },
  solution: [
    { go: [-7.0, 5.8] }, { go: [-7.0, -1.9], timeout: 10 },
    { prop: 'ball' }, { waitFor: 'npc:dog:fetch', timeout: 5 },
    { go: [-5.0, -1.2] }, { go: [0.6, -1.2], timeout: 6 },
    { pounce: [1.2, -3.7] },
    { waitFor: 'npcFar:butcher:2', timeout: 8 },
    { go: [3.0, -1.4] }, { go: [5.0, -1.8] },
    { loot: true },
    { pounce: [6.4, 0.5], expect: { carrying: true } },
    { pounce: [6.6, 1.9], expect: { y: 0.8 } },
    { pounce: [5.9, 3.15], expect: { y: 0.6 } },
    { pounce: [5.4, 5.0] },
    { pounce: [3.9, 5.8], expect: { y: 0.65 } },
    { pounce: [3.9, 6.6], expect: { y: 1.3 } },
    { pounce: [2.6, 6.6], expect: { y: 2.6 } }
  ]
});
