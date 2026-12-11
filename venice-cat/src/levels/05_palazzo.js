// District 5: Palazzo Contarini. HARD. The rooftop road, cat-only gaps, and a two-step chain (latch, then bell) before the drop.
VENICE_LEVELS.push({
  id: 'palazzo', name: 'Palazzo Contarini', intro: 'Steal the jewel casket. Get away by boat.',
  sky: 'gold',
  bounds: { x0: -12, x1: 12, z0: -11, z1: 11 },
  start: { x: 2.9, z: 7.3 },
  cam: { xMin: -8.5, xMax: 8.5, zMin: -7.5, zMax: 7.6 },
  water: [{ x0: -12, x1: 12, z0: 8, z1: 11 }],
  ground: [
    { x0: -12, x1: 12, z0: 11, z1: 24, color: '#5f9a94' },
    { x0: -6.5, x1: 6.5, z0: -4.6, z1: 6.0, type: 'grass' },
    { x0: -6.5, x1: 6.5, z0: -7.5, z1: -4.6, type: 'stone' },
    { x0: -0.7, x1: 0.7, z0: -4.6, z1: -1.7, type: 'sand' },          // path, terrace to fountain
    { x0: -2.1, x1: 2.1, z0: -2.7, z1: 1.5, type: 'sand' },           // round the fountain
    { x0: -6.5, x1: -2.1, z0: -1.1, z1: -0.3, type: 'sand' }, { x0: 2.1, x1: 6.5, z0: -1.1, z1: -0.3, type: 'sand' },
    { x0: -3.4, x1: 6.0, z0: 2.0, z1: 2.8, type: 'sand' }, { x0: 3.9, x1: 4.7, z0: 2.8, z1: 6.0, type: 'sand' },
    { x0: -6.5, x1: -4.4, z0: 2.9, z1: 6.0, type: 'dark' }             // the gardener's nook
  ],
  buildings: [
    { x0: -8, x1: 8, z0: -11, z1: -7.5, h: 6.0, wall: '#e0c9a6', name: 'north', shutter: '#5d6f55',
      windows: [{ x: 1.0, y: 1.1, w: .7, h: 1.3 }, { x: 3.0, y: 1.1, w: .7, h: 1.3 }, { x: 5.0, y: 1.1, w: .7, h: 1.3 }, { x: 10.3, y: 1.1, w: .7, h: 1.3 }, { x: 12.3, y: 1.1, w: .7, h: 1.3 }, { x: 14.3, y: 1.1, w: .7, h: 1.3 },
        { x: 7.6, y: 2.15, w: .8, h: .7 },
        { x: 1.6, y: 4.3, w: .7, h: 1.1 }, { x: 4.4, y: 4.3, w: .7, h: 1.1 }, { x: 7.65, y: 4.3, w: .7, h: 1.1 }, { x: 10.9, y: 4.3, w: .7, h: 1.1 }, { x: 13.7, y: 4.3, w: .7, h: 1.1 }],
      doors: [{ x: 7.45, w: 1.1, h: 1.9 }] },
    { x0: -12, x1: -6.5, z0: -7.5, z1: 1.6, h: 5.0, wall: '#cc9282', name: 'west', windows: [{ x: 1.4, y: 3.1, w: .6, h: 1 }, { x: 3.6, y: 3.1, w: .6, h: 1 }] },
    { x0: 6.5, x1: 12, z0: -7.5, z1: 1.0, h: 3.7, wall: '#dcb36c', name: 'east', windows: [{ x: 1.6, y: 2.3, w: .6, h: .8 }, { x: 3.6, y: 2.3, w: .6, h: .8 }] },
    { x0: -12, x1: -6.5, z0: 1.6, z1: 6.4, h: 2.2, wall: '#d9b98c', name: 'orangery', shutter: '#7a3b2e', windows: [{ x: 0.9, y: 0.7, w: .8, h: 1.1 }, { x: 2.4, y: 0.7, w: .8, h: 1.1 }, { x: 3.9, y: 0.7, w: .8, h: 1.1 }] },
    { x0: 6.5, x1: 12, z0: 1.0, z1: 6.4, h: 2.1, wall: '#c9a184', name: 'shed', doors: [{ x: 2.2, w: 1.0, h: 1.6 }], windows: [{ x: 4.2, y: 0.9, w: .6, h: .7 }] },
    { x0: -12, x1: -8, z0: -11, z1: -7.5, h: 5.6, wall: '#c7a0a0' },
    { x0: 8, x1: 12, z0: -11, z1: -7.5, h: 4.8, wall: '#b9785a' }
  ],
  solids: [
    // south garden wall with the water gate: a cat-sized gap under the iron
    { x0: -6.5, x1: 3.6, y1: 1.6, z0: 6.0, z1: 6.4, look: 'brick', name: 'wall' },
    { x0: 5.0, x1: 6.5, y1: 1.6, z0: 6.0, z1: 6.4, look: 'brick', name: 'wall' },
    { x0: 3.6, x1: 5.0, y0: 1.3, y1: 1.6, z0: 6.0, z1: 6.4, look: 'stone', name: 'wall' },
    { x0: 3.6, x1: 5.0, y0: 0.65, y1: 1.3, z0: 6.12, z1: 6.28, look: 'iron', name: 'gate', tap: false },
    // the gardener's nook: hedged in, with a hole only a cat fits through
    { x0: -6.5, x1: -3.8, y1: 2.1, z0: 2.3, z1: 2.9, look: 'hedge', name: 'hedge' },
    { x0: -4.4, x1: -3.8, y1: 2.1, z0: 2.9, z1: 4.0, look: 'hedge', name: 'hedge' },
    { x0: -4.4, x1: -3.8, y0: 0.7, y1: 2.1, z0: 4.0, z1: 4.8, look: 'hedge', name: 'hedgeHole' },
    { x0: -4.4, x1: -3.8, y1: 2.1, z0: 4.8, z1: 6.0, look: 'hedge', name: 'hedge' },
    { x0: -6.5, x1: -5.7, y1: 0.55, z0: 4.7, z1: 5.5, look: 'crate', name: 'crateA' },
    { x0: -6.5, x1: -5.7, y1: 1.1, z0: 3.7, z1: 4.6, look: 'crate', name: 'crateB' },
    // the washing line from the orangery roof to the west balcony
    { x0: -6.5, x1: -6.0, y0: 2.12, y1: 2.2, z0: -2.0, z1: 2.6, look: 'none', name: 'rope' },
    { x0: -6.5, x1: -5.3, y0: 2.08, y1: 2.2, z0: -3.6, z1: -2.0, look: 'stone', name: 'wbalcony' },
    // north front: the door balcony, the pediment above it, and the cornice either side
    { x0: -0.7, x1: 0.7, y0: 1.98, y1: 2.1, z0: -7.5, z1: -6.5, look: 'stone', name: 'nbalcony' },
    { x0: -0.6, x1: 0.6, y0: 2.88, y1: 3.0, z0: -7.5, z1: -7.05, look: 'marble', name: 'pediment' },
    { x0: -4.6, x1: -0.9, y0: 3.76, y1: 3.9, z0: -7.5, z1: -6.95, look: 'marble', name: 'corniceW' },
    { x0: 0.9, x1: 5.0, y0: 3.76, y1: 3.9, z0: -7.5, z1: -6.95, look: 'marble', name: 'corniceE' },
    // the terrace
    { x0: -0.6, x1: 0.6, y1: 0.84, z0: -6.1, z1: -5.3, look: 'marble', name: 'table' },
    { x0: -4.55, x1: -4.05, y1: 0.5, z0: -4.85, z1: -4.35, look: 'marble', name: 'pier' },
    { x0: -1.85, x1: -1.35, y1: 0.5, z0: -4.85, z1: -4.35, look: 'marble', name: 'pier' },
    { x0: 1.35, x1: 1.85, y1: 0.5, z0: -4.85, z1: -4.35, look: 'marble', name: 'pier' },
    { x0: 4.05, x1: 4.55, y1: 0.5, z0: -4.85, z1: -4.35, look: 'marble', name: 'pier' },
    // parterre beds
    { x0: -4.9, x1: -2.5, y1: 0.5, z0: -3.2, z1: -1.5, look: 'hedge', name: 'bed' },
    { x0: 2.5, x1: 4.9, y1: 0.5, z0: -3.2, z1: -1.5, look: 'hedge', name: 'bed' },
    { x0: -4.9, x1: -2.5, y1: 0.5, z0: 0.1, z1: 1.4, look: 'hedge', name: 'bed' },
    { x0: 2.5, x1: 4.9, y1: 0.5, z0: 0.1, z1: 1.4, look: 'hedge', name: 'bed' }
  ],
  decor: [
    { kind: 'fountain', x: 0, z: -0.6 },
    { kind: 'bench', x: -5.9, z: -2.7, axis: 'z' }, { kind: 'bench', x: 5.9, z: 0.3, axis: 'z' }, { kind: 'bench', x: 3.7, z: 1.72 },
    { kind: 'boat', x: 4.3, z: 8.6, axis: 'x', name: 'boat' },
    { kind: 'pole', x: 1.6, z: 8.5, h: 2.6 }, { kind: 'pole', x: 7.0, z: 8.6, h: 2.3 }, { kind: 'pole', x: -4.5, z: 9.2, h: 2.8 }, { kind: 'pole', x: -9.5, z: 8.7, h: 2.4 },
    { kind: 'boat', x: -7.4, z: 9.3, axis: 'x', name: 'skiff' },
    { kind: 'lamp', x: -1.2, z: 7.6 }, { kind: 'lamp', x: 9.6, z: 7.6 },
    { kind: 'chimney', x: -9.6, y: 5.0, z: -4.5 }, { kind: 'chimney', x: -8.6, y: 5.0, z: -0.6 },
    { kind: 'chimney', x: 10.4, y: 3.7, z: -5.2 }, { kind: 'chimney', x: 10.6, y: 3.7, z: -1.2 },
    { kind: 'chimney', x: -10.2, y: 2.2, z: 3.4 }, { kind: 'chimney', x: 10.6, y: 2.1, z: 3.0 },
    { kind: 'chimney', x: -4.4, y: 6.0, z: -9.6 }, { kind: 'chimney', x: 4.6, y: 6.0, z: -9.4 },
    { kind: 'washline', a: [6.5, 3.2, 0.4], b: [-4.1, 2.3, 2.6], n: 6 },
    { kind: 'tree', x: 5.6, z: 3.6, h: 3.0 }
  ],
  props: [
    { id: 'latch', kind: 'latch', x: -5.7, z: -3.25, y: 2.2 },
    { id: 'bell', kind: 'bell', x: 8.0, z: 0.4, y: 3.7 },
    { id: 'ball', kind: 'ball', x: 3.1, z: 4.3 },
    { id: 'vaseW', kind: 'vase', x: -4.3, z: -4.6, y: 0.5 },
    { id: 'vaseE', kind: 'vase', x: 4.3, z: -4.6, y: 0.5 },
    { id: 'potW', kind: 'pot', x: -1.6, z: -4.6, y: 0.5 },
    { id: 'potE', kind: 'pot', x: 1.6, z: -4.6, y: 0.5 },
    { id: 'can', kind: 'bucket', x: -4.9, z: 5.5 },
    { id: 'potRoof', kind: 'pot', x: -8.2, z: 5.6, y: 2.2 }
  ],
  loot: { kind: 'jewels', x: 0, z: -5.7, y: 0.84, label: 'the jewel casket' },
  npcs: [
    { id: 'butler', kind: 'keeper', x: 1.08, z: -5.8, face: 0, deaf: true, giveUp: 2.6, lookTime: 10,
      look: { shirt: '#22222a', apron: '#22222a', hat: 'hair', hair: '#d8d4cc', tool: 'brush', tash: true }, lines: { shoo: 'Scat!', loot: 'The casket!', hm: 'Nobody?', up: 'Down, pest!' } },
    { id: 'contessa', kind: 'sleeper', x: -1.9, z: -5.9, face: 0, wakeRadius: 5,
      look: { shirt: '#6d4a8a', apron: '#4b2f66', hat: 'veil', hatColor: '#2a2030', skirt: true, tool: 'none', skin: '#e8c4b0' }, lines: { shoo: 'My jewels!', loot: 'My jewels!', whack: 'Out!' } },
    { id: 'footA', kind: 'walker', x: 5.6, z: 2.4, path: [[5.6, 2.4], [-2.6, 2.4], [-2.6, 4.7], [5.6, 4.7]], loop: 'loop', walk: 1.5, pause: 1.0,
      look: { shirt: '#2f4f8a', apron: '#f0e6c8', hat: 'bicorne', tool: 'broom' }, lines: { shoo: 'A cat!' } },
    { id: 'footB', kind: 'walker', x: -1.75, z: 1.3, path: [[-1.75, 1.3], [-1.75, -2.4], [1.75, -2.4], [1.75, 1.3]], loop: 'loop', walk: 1.3, pause: 1.4, sight: 3.0,
      look: { shirt: '#2f4f8a', apron: '#f0e6c8', hat: 'bicorne', tool: 'broom', tash: true }, lines: { shoo: 'Shoo, you!' } },
    { id: 'dog', kind: 'dog', x: 0.6, z: 4.0, leash: 1.6, look: { color: '#d9c7a0' } },
    { id: 'birds', kind: 'pigeons', x: 2.4, z: -7.22, y: 3.9, n: 5, r: 0.5, returnAfter: 8 }
  ],
  goal: { x0: 2.5, x1: 6.1, z0: 8.1, z1: 9.1, minY: -0.3 },
  zones: {
    garden: { x0: -3.6, x1: 6.5, z0: 2.0, z1: 5.9, y1: 0.4 },
    nook: { x0: -6.5, x1: -4.5, z0: 2.9, z1: 6.0, y1: 0.4 },
    eastRoof: { x0: 6.5, x1: 12, z0: -7.5, z1: 1.0, y0: 3.6 },
    highWest: { x0: -6.5, x1: -4.0, z0: -7.5, z1: -5.0, y0: 3.2 }
  },
  triggers: [
    { on: 'enter:garden', do: [{ say: 'Footman! Hole in the hedge, west. He can’t follow.' }] },
    { on: 'enter:nook', do: [{ say: 'Safe. Crates, then the roof. We travel high now.' }] },
    { on: 'land:orangery', do: [{ say: 'The rooftop road. Along the washing line!' }] },
    { on: 'land:wbalcony', if: '!shutter', do: [{ say: 'Too far up. Bat that latch, see what opens.' }] },
    { on: 'knock:latch', do: [
      { add: { x0: -6.5, x1: -5.6, y0: 3.2, y1: 3.3, z0: -6.6, z1: -5.4, look: '#5d6f55', name: 'shutter' } },
      { sfx: 'creak' }, { flag: 'shutter' }, { say: 'A shutter swings out. That’s our ledge!' }] },
    { on: 'enter:highWest', do: [{ say: 'Step one done. Hush now, she dozes below.' }] },
    { on: 'land:corniceE', do: [{ say: 'Hop OVER the pigeons, or they wake her.' }] },
    { on: 'scatter:birds', do: [{ say: 'Tsk. Now she’s awake. Wait till she nods off.' }] },
    { on: 'enter:eastRoof', if: '!rung', do: [{ say: 'He only answers the service bell. Ring it!' }] },
    { on: 'knock:bell', once: false, do: [{ npcGo: 'butler', x: 5.7, z: -3.4 }, { flag: 'rung' }] },
    { on: 'knock:bell', do: [{ say: 'Off he trots. Back along and drop on the table!' }] },
    { on: 'land:shed', if: '!gotIt', do: [{ say: 'No way back up from here. Downhill only.' }] },
    { on: 'loot', do: [{ flag: 'gotIt' }] }
  ],
  mouse: {
    start: 'Walled in. But that gate has a gap. Slip under!',
    gone: 'The butler’s gone! Now, from above!',
    loot: 'Balcony, quick! Roofs, shed, wall, then the boat.',
    shooed: 'Not on foot. Think higher. Think sneakier.',
    win: 'Jewels for a cat. One job left, the big one.'
  },
  solution: [
    // a) under the water gate, past the footman and the dog, through the hedge hole
    { go: [4.3, 7.2] }, { go: [4.3, 5.5], expect: { near: [4.3, 5.5, 0.5] } },
    { prop: 'ball' }, { waitFor: 'npc:dog:fetch', timeout: 4 },
    { go: [3.6, 3.3] }, { go: [-3.3, 3.3], timeout: 8 }, { go: [-3.3, 4.4] }, { go: [-5.0, 4.4], expect: { near: [-5.0, 4.4, 0.5] } },
    // b) crates, orangery roof, washing line, west balcony
    { pounce: [-6.1, 5.1], expect: { y: 0.55 } }, { pounce: [-6.1, 4.15], expect: { y: 1.1 } }, { pounce: [-7.0, 4.0], expect: { y: 2.2 } },
    { go: [-7.0, 2.1] }, { go: [-6.25, 2.1] }, { go: [-6.25, -2.4], expect: { y: 2.2 } }, { go: [-5.9, -2.6] },
    // c) step one: the latch opens the shutter
    { prop: 'latch', expect: { flag: 'shutter' } },
    { go: [-5.9, -3.4] }, { pounce: [-6.0, -5.7], expect: { y: 3.3 } }, { go: [-6.0, -6.3] },
    { pounce: [-4.3, -7.2], expect: { y: 3.9 } }, { go: [-1.2, -7.2] },
    { pounce: [1.2, -7.2], expect: { y: 3.9 } }, { pounce: [3.9, -7.2], expect: { y: 3.9 } }, { go: [4.8, -7.2] },
    { pounce: [6.8, -7.1], expect: { y: 3.7 } },
    // step two: the service bell sends the butler to the east door
    { go: [8.0, -0.5] }, { prop: 'bell', expect: { flag: 'rung' } },
    { go: [6.8, -7.0], timeout: 6 }, { pounce: [4.7, -7.2], expect: { y: 3.9 } }, { go: [3.9, -7.2] }, { pounce: [1.2, -7.2], expect: { y: 3.9 } },
    { waitFor: 'npcFar:butler:4', timeout: 8 },
    // the drop, the grab, and straight back up
    { loot: true },
    { pounce: [-0.25, -6.85], expect: { y: 2.1, carrying: true } }, { pounce: [0.3, -7.27], expect: { y: 3.0 } },
    { pounce: [1.2, -7.2], expect: { y: 3.9 } }, { pounce: [3.9, -7.2] }, { go: [4.8, -7.2] }, { pounce: [6.8, -7.1], expect: { y: 3.7 } },
    // getaway: downhill over the shed, along the wall top, into the boat
    { go: [7.0, 0.6] }, { go: [7.0, 6.2], expect: { y: 2.1 } }, { go: [4.3, 6.2], expect: { y: 1.6, carrying: true } },
    { pounce: [4.3, 8.6] }
  ],
  decorate(api) {
    const { box, cyl, M, lookMat, blob, group } = api;
    const marble = lookMat('marble'), iron = lookMat('iron'), dark = M('#2a241f'), rope = lookMat('rope');
    // loggia columns under the cornice
    for (const x of [-4.4, -3.0, 3.0, 4.4]) { cyl(x, 0, -7.28, 0.13, 0.16, 3.76, 8, marble); box(x - 0.22, x + 0.22, 0, 0.14, -7.5, -7.06, marble, { cast: false }); }
    // balcony rail and brackets
    box(-0.7, -0.64, 2.1, 2.42, -7.5, -6.5, iron, { cast: false }); box(0.64, 0.7, 2.1, 2.42, -7.5, -6.5, iron, { cast: false });
    box(-6.5, -5.3, 2.2, 2.5, -2.06, -2.0, iron, { cast: false }); box(-5.36, -5.3, 2.2, 2.5, -3.6, -3.0, iron, { cast: false });
    // the washing line itself, with a few things pegged out
    box(-6.29, -6.21, 2.13, 2.2, -2.0, 2.6, rope, { cast: false });
    cyl(-6.25, 2.2, 2.75, 0.05, 0.05, 0.5, 5, iron);
    const cols = ['#f4efe6', '#d9604a', '#e9c46a', '#5c8fb3', '#8fb38a'];
    for (let i = 0; i < 5; i++) { const z = -1.4 + i * 0.75; box(-6.27, -6.23, 1.55 + (i % 2) * 0.12, 2.13, z - 0.22, z + 0.22, M(cols[i]), { cast: false }); }
    // the contessa's chair and footstool
    box(-2.3, -1.5, 0, 0.42, -6.5, -6.05, M('#7a2f3a')); box(-2.3, -1.5, 0.42, 1.5, -6.6, -6.45, M('#7a2f3a')); box(-2.2, -1.6, 0, 0.2, -5.45, -5.15, M('#c9a44a'));
    // marble table legs read as a pedestal: a gold cloth on top
    box(-0.45, 0.45, 0.84, 0.86, -5.95, -5.45, M('#8a2f3a'), { cast: false });
    // the service door on the east wing, with its bell pull
    box(6.44, 6.5, 0, 1.75, -3.95, -2.95, M('#5a3b2a'), { cast: false }); box(6.4, 6.5, 1.75, 1.9, -4.05, -2.85, marble, { cast: false });
    // bell bracket on the east roof
    cyl(8.0, 3.7, 0.72, 0.04, 0.05, 0.75, 5, iron); box(7.97, 8.03, 4.38, 4.44, 0.36, 0.76, iron, { cast: false });
    // gate bars and the dark of the hedge hole
    for (let i = 0; i < 6; i++) { const x = 3.72 + i * 0.23; box(x, x + 0.05, 0.65, 1.3, 6.17, 6.23, iron, { cast: false }); }
    box(-4.42, -3.78, 0, 0.7, 4.02, 4.06, dark, { cast: false }); box(-4.42, -3.78, 0, 0.7, 4.74, 4.78, dark, { cast: false });
    // quay steps down to the boat
    box(3.5, 5.1, -0.3, -0.02, 7.7, 8.0, lookMat('stone'), { cast: false });
    // topiary balls on the nook hedge corners and roses in the beds
    for (const [x, z] of [[-4.1, 2.6], [-4.1, 5.7]]) { const b = blob(0.36, 0.36, 0.36, lookMat('hedge'), 1); b.position.set(x, 2.35, z); group.add(b); }
    const rc = ['#e2557a', '#f4efe6', '#e9c46a'];
    for (const [bx, bz] of [[-3.7, -2.35], [3.7, -2.35], [-3.7, 0.75], [3.7, 0.75]]) for (let i = 0; i < 5; i++) { const f = blob(0.09, 0.09, 0.09, M(rc[i % 3]), 0); f.position.set(bx - 0.9 + i * 0.45, 0.56, bz + (i % 2 ? 0.3 : -0.3)); group.add(f); }
  }
});
