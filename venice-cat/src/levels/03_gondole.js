// District 3: the quiet heist. Moving gondolas, a sleeper, and a latch that opens the way up.
// Layout: a wide canal (z 0..5.6) with the start bank south of it; north of it two side canals cut the land
// into a west bank (getaway), an island quay (the mask-maker) and an east block reached by the bridge.
VENICE_LEVELS.push({
  id: 'gondole', name: 'Rio dei Gondolieri', intro: 'Steal the carnival mask. Quietly. Reach the west rooftop.',
  sky: 'dusk',
  bounds: { x0: -10, x1: 10, z0: -11, z1: 9.6 },
  start: { x: -6.5, z: 7.9 },
  water: [
    { x0: -10, x1: 10, z0: 0, z1: 5.6 },        // the wide canal
    { x0: -5.6, x1: -2, z0: -11, z1: 0 },       // west side canal
    { x0: 3.5, x1: 7, z0: -11, z1: 0 }          // east side canal
  ],
  ground: [
    { x0: -10, x1: 10, z0: 9.6, z1: 22, type: 'grass' },
    { x0: -2, x1: 3.5, z0: -6, z1: 0, type: 'terracotta' },
    { x0: -10, x1: -5.6, z0: -6, z1: 0, type: 'stone' },
    { x0: 7, x1: 10, z0: -1.4, z1: 0, type: 'stone' }
  ],
  buildings: [
    { x0: -10, x1: -8.6, z0: -11, z1: -6, h: 5.4, wall: '#c7a0a0', shutter: '#4f6b58', windows: [{ x: 0.45, y: 3.3, w: .55, h: 1.0 }] },
    { x0: -8.6, x1: -5.6, z0: -11, z1: -6, h: 3.6, wall: '#dcb36c', name: 'roof', windows: [{ x: 1.5, y: 1.62, w: .9, h: .82 }], doors: [{ x: 0.25, w: 0.8, h: 1.7 }] },
    { x0: -2, x1: 1.0, z0: -11, z1: -6, h: 4.8, wall: '#cc9282', name: 'bottega', shutter: '#5a3d6b', windows: [{ x: 0.5, y: 2.9, w: .6, h: 1 }, { x: 1.9, y: 2.9, w: .6, h: 1 }], doors: [{ x: 0.55, w: 0.9, h: 1.75 }] },
    { x0: 1.0, x1: 3.5, z0: -11, z1: -6, h: 3.9, wall: '#d9b98c', shutter: '#7a3b2e', windows: [{ x: 0.95, y: 2.3, w: .6, h: .9 }] },
    { x0: 7, x1: 10, z0: -11, z1: -6.4, h: 6.2, wall: '#c9a184', shutter: '#4f6b58', windows: [{ x: 0.6, y: 4.6, w: .6, h: 1 }, { x: 1.9, y: 4.6, w: .6, h: 1 }] },
    { x0: 7, x1: 10, z0: -6.4, z1: -1.4, h: 4.4, wall: '#e0c9a6', shutter: '#7a3b2e', windows: [{ x: 0.45, y: 2.6, w: .55, h: .9 }, { x: 2.0, y: 2.6, w: .55, h: .9 }, { x: 2.0, y: 1.0, w: .55, h: .9 }], doors: [{ x: 0.3, w: 0.85, h: 1.7 }] }
  ],
  solids: [
    // south bank: low wall
    { x0: -10, x1: 10, y1: 0.6, z0: 9.2, z1: 9.6, look: 'stone', name: 'wall' },
    // island: the mask-maker's packing crates wall off the west edge (too high from a gondola, fine from the post)
    { x0: -2, x1: -1.3, y1: 1.5, z0: -3.7, z1: -2.6, look: 'crate', name: 'stack' },
    { x0: -2, x1: -1.3, y1: 1.5, z0: -2.6, z1: -1.45, look: 'crate', name: 'stack' },
    { x0: -2, x1: -1.3, y1: 1.5, z0: -1.45, z1: -0.3, look: 'crate', name: 'stack' },
    // west bank: the climb. Crate, (shutter appears), awning, roof.
    { x0: -6.2, x1: -5.6, y1: 0.7, z0: -5.0, z1: -4.3, look: 'crate', name: 'step' },
    { x0: -8.5, x1: -7.4, y0: 2.42, y1: 2.5, z0: -6, z1: -5.2, look: 'awning:green', name: 'awning' },
    { x0: -7.1, x1: -6.2, y0: 1.66, y1: 2.46, z0: -6.0, z1: -5.94, look: '#4f6b58', name: 'shutterUp', tap: false, npcPass: true }
  ],
  decor: [
    { kind: 'bridge', x0: 7.5, x1: 8.9, z0: -1, z1: 6.6, h: 1.0, axis: 'z', name: 'bridge' },
    { kind: 'stall', x: 1.2, z: -3.7, w: 2, stripe: 'purple', wares: 'masks', name: 'table' },
    { kind: 'post', x: -2.9, z: 0.45, h: 0.9, name: 'post' },
    // west bank: the gondoliers' corner
    { kind: 'cafe', x: -7.5, z: -2.7 },
    { kind: 'barrel', x: -9.45, z: -2.3, name: 'wbarrel' },
    { kind: 'lamp', x: -9.65, z: -4.0, h: 3.0 },
    // island
    { kind: 'lamp', x: 3.15, z: -5.6, h: 3.0 },
    { kind: 'barrel', x: 2.95, z: -4.3, name: 'ibarrel' },
    // east landing
    { kind: 'barrel', x: 9.5, z: -0.9 },
    { kind: 'lamp', x: 7.25, z: -1.1, h: 2.8 },
    // south bank
    { kind: 'bench', x: -3.2, z: 8.95, axis: 'x' }, { kind: 'bench', x: 3.4, z: 8.95, axis: 'x' },
    { kind: 'lamp', x: -8.9, z: 9.0 }, { kind: 'lamp', x: 0.1, z: 9.0 }, { kind: 'lamp', x: 6.6, z: 9.0 },
    { kind: 'barrel', x: 9.5, z: 6.2 },
    { kind: 'tree', x: -9.0, z: 12.2, h: 4.0 }, { kind: 'tree', x: -2.6, z: 12.6, h: 3.4 }, { kind: 'tree', x: 3.6, z: 12.4, h: 3.8 }, { kind: 'tree', x: 9.2, z: 12.2, h: 3.3 },
    // water dressing
    { kind: 'pole', x: -9.2, z: 0.5, h: 2.6 }, { kind: 'pole', x: -6.0, z: 5.2, h: 2.4 }, { kind: 'pole', x: 0.8, z: 5.1, h: 2.7 },
    { kind: 'pole', x: 3.9, z: -0.4, h: 2.5 }, { kind: 'pole', x: 6.6, z: -3.2, h: 2.7 }, { kind: 'pole', x: -5.2, z: -7.0, h: 2.4 },
    { kind: 'pole', x: 9.6, z: 0.5, h: 2.4 }, { kind: 'pole', x: 3.9, z: -8.2, h: 2.3 },
    { kind: 'boat', x: 6.45, z: -4.6, axis: 'z', len: 3.6 },
    { kind: 'boat', x: -2.5, z: -8.6, axis: 'z', len: 3.4 },
    { kind: 'boat', x: 9.45, z: 3.0, axis: 'z', len: 3.6 },
    { kind: 'boat', x: -8.2, z: 5.1, axis: 'x', len: 3.2 },
    { kind: 'washline', a: [-5.6, 3.3, -6.6], b: [-2, 4.3, -6.6], n: 4 },
    { kind: 'washline', a: [3.5, 3.6, -6.5], b: [7, 4.2, -6.5], n: 4 },
    { kind: 'washline', a: [3.5, 3.7, -9.0], b: [7, 5.4, -9.0], n: 3 },
    { kind: 'chimney', x: -7.0, y: 3.6, z: -9.3 }, { kind: 'chimney', x: -0.6, y: 4.8, z: -8.8 }, { kind: 'chimney', x: 2.4, y: 3.9, z: -9.4 }, { kind: 'chimney', x: 8.6, y: 6.2, z: -9.0 }, { kind: 'chimney', x: 8.2, y: 4.4, z: -4.4 }
  ],
  movers: [
    // A plies the wide canal between the bridge (stop 0) and the mouth of the west canal (stop 1)
    { id: 'gondolaA', look: 'gondola', size: [3.4, 0.84], path: [[5.4, 1.5], [-3.6, 1.5]], speed: 1.3, pause: 3.4, rider: 'gondolier', startPause: 3 },
    // B shuttles up the west canal: south stop beside the crates, north stop (1) beside the clear corner and the climb
    { id: 'gondolaB', look: 'gondola', size: [0.84, 3.4], path: [[-3.8, -1.85], [-3.8, -5.5]], speed: 1.0, pause: 3.2, rider: 'gondolier', riderLook: { shirt: '#2f4f6f', hatColor: '#b33' }, startPause: 1.5 }
  ],
  props: [
    // west bank: safe noise, far from the sleeper
    { id: 'bucket', kind: 'bucket', x: -9.3, z: -0.9 },
    { id: 'wbottle', kind: 'bottle', x: -9.45, z: -2.3, y: 0.8 },
    { id: 'latch', kind: 'latch', x: -9.2, z: -5.8 },
    // island: clutter along the water's edge. Landing on it wakes the old man. One clear pocket near (2.6, -0.5).
    { id: 'l1', kind: 'bottle', x: -0.8, z: -0.5 }, { id: 'l2', kind: 'can', x: 0.3, z: -0.55 }, { id: 'l3', kind: 'bottle', x: 1.4, z: -0.45 },
    { id: 'l4', kind: 'can', x: -0.25, z: -1.45 }, { id: 'l5', kind: 'bucket', x: 0.85, z: -1.5 }, { id: 'l6', kind: 'bottle', x: 1.95, z: -1.4 }, { id: 'l7', kind: 'can', x: 3.05, z: -1.5 },
    { id: 'l8', kind: 'bottle', x: -0.8, z: -2.3 }, { id: 'l9', kind: 'can', x: 2.5, z: -2.4 },
    { id: 'l10', kind: 'bottle', x: 2.95, z: -4.3, y: 0.8 }
  ],
  loot: { kind: 'mask', x: 1.0, z: -3.5, y: 0.84, label: 'the carnival mask' },
  npcs: [
    { id: 'maskmaker', kind: 'sleeper', x: 1.2, z: -4.75, face: 0, wakeRadius: 5.5, guardRadius: 4.2, giveUp: 5.6,
      look: { shirt: '#6a4c7a', apron: '#e8dcc0', skin: '#e3b596', hair: '#e6e2da', hat: 'scarf', hatColor: '#a8433a', skirt: true, tool: 'brush' },
      lines: { shoo: 'Shoo, gatto!', loot: 'My mask!', whack: 'Out!', gone: 'Bah.', up: 'Down from there!' } },
    { id: 'oarsman', kind: 'keeper', x: -8.0, z: -4.9, face: 0, guards: { x: -9.2, z: -5.5 }, guardRadius: 1.6, hear: 6,
      look: { shirt: '#2f4f6f', apron: '#22201f', hat: 'straw', hatColor: '#e6cf8a', tash: true, tool: 'oar' },
      lines: { shoo: 'Paws off that!', hm: 'Who kicked that?', whack: 'Hop it!' } },
    { id: 'tourist', kind: 'walker', x: 5, z: 6.4, path: [[5, 6.5], [-1, 6.3], [-7.5, 6.5]], loop: 'pingpong', pause: 1.8, walk: 1.4,
      look: { shirt: '#d9773a', hat: 'cap', hatColor: '#3b6a9a', skin: '#f0c9a8' }, lines: { shoo: 'Aww. Shoo!', loot: 'Hey, a mask!' } },
    { id: 'birds', kind: 'pigeons', x: 2.6, z: 7.3, n: 5 }
  ],
  zones: {
    deck: { x0: 7.5, x1: 8.9, z0: 0.2, z1: 5.4, y0: 0.9, y1: 2 },
    westbank: { x0: -10, x1: -5.6, z0: -6, z1: 0, y0: -0.1, y1: 0.5 },
    quay: { x0: -2, x1: 3.5, z0: -6, z1: 0 }
  },
  triggers: [
    { on: 'enter:deck', do: [{ say: 'Wait till the gondola stops below. Then hop on.' }] },
    { on: 'land:gondolaA', do: [{ say: 'We ride! Hop off when it stops again.' }] },
    { on: 'enter:westbank', if: '!shutter', do: [{ say: 'That lever drops the shutter. Lure him off it.' }] },
    { on: 'land:gondolaB', if: '!hushed', do: [{ flag: 'hushed' }, { say: 'Shh. He dozes. Land clear of the clutter.' }] },
    { on: 'enter:quay', if: '!hushed', do: [{ flag: 'hushed' }, { say: 'Shh. He dozes. Mind the bottles.' }] },
    { on: 'npc:maskmaker:wake', do: [{ say: 'You woke him! Off the quay till he nods off.' }] },
    { on: 'knock:latch', do: [
      { remove: 'shutterUp' },
      { add: { x0: -7.1, x1: -6.2, y0: 1.53, y1: 1.6, z0: -6, z1: -5.25, look: '#4f6b58', name: 'shutter' } },
      { sfx: 'creak' }, { flag: 'shutter' },
      { say: 'Shutter’s down! Crate, shutter, awning, roof.' }
    ] },
    { on: 'loot', if: '!shutter', delay: 4.5, do: [{ say: 'No way up yet. Bat the lever on the west bank.' }] }
  ],
  goal: { x0: -8.6, x1: -5.6, z0: -11, z1: -6, minY: 3.5 },
  mouse: {
    start: 'The mask is on that island. Find the bridge.',
    gone: 'He’s up! Keep well back.',
    loot: 'Got it! Gondola to the west bank, then up!',
    shooed: 'Ouch. Softer. Mind where you land.',
    win: 'A mask! Nobody will know us now.'
  },
  solution: [
    // along the bank, behind the tourist, to the bridge
    { go: [7.0, 8.3], timeout: 10 }, { go: [8.2, 7.0] }, { go: [8.2, 2.0], timeout: 6, expect: { y: 1.0 } },
    { waitFor: 'moverStopped:gondolaA:0', timeout: 30 },
    { pounce: [6.3, 1.5], expect: { near: [6.3, 1.5, 0.6] } },
    { waitFor: 'moverStopped:gondolaA:1', timeout: 30 },
    // west bank: lure the oarsman with the bucket, bat the lever
    { go: [-4.5, 1.5], timeout: 4 }, { pounce: [-6.1, -0.5], expect: { y: 0 } },
    { go: [-8.3, -1.0], timeout: 4 }, { prop: 'bucket' },
    { go: [-6.1, -2.0], timeout: 4 },
    { waitFor: 'npcFar:oarsman:2.5', timeout: 10 },
    { go: [-6.1, -3.8], timeout: 4 }, { go: [-8.6, -5.1], timeout: 4 },
    { prop: 'latch', expect: { flag: 'shutter' } },
    // gondola B to the clear corner of the island
    { go: [-6.0, -3.9], timeout: 5 },
    { waitFor: 'moverStopped:gondolaB:1', timeout: 30 },
    { pounce: [-3.8, -4.7], expect: { near: [-3.8, -4.7, 0.6] } },
    { pounce: [-1.6, -5.0], expect: { y: 0, near: [-1.6, -5.0, 0.5] } },
    // creep round the west end of the table
    { go: [-0.4, -4.8], timeout: 4 }, { go: [-0.4, -2.9], timeout: 4 }, { go: [0.9, -2.85], timeout: 4 },
    { loot: true, expect: { carrying: true } },
    { go: [-0.4, -2.9], timeout: 4 }, { go: [-0.5, -4.9], timeout: 4 }, { go: [-1.7, -4.9], timeout: 4 },
    { waitFor: 'moverStopped:gondolaB:1', timeout: 30 },
    { pounce: [-3.8, -4.7], expect: { near: [-3.8, -4.7, 0.6] } },
    { pounce: [-5.9, -4.65], expect: { y: 0.7 } },
    { pounce: [-6.65, -5.65], expect: { y: 1.6 } },
    { pounce: [-7.95, -5.6], expect: { y: 2.5 } },
    { pounce: [-7.6, -6.8], expect: { y: 3.6 } }
  ],
  decorate(api) {
    const { THREE, group, M, box, rod, blob } = api;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    // the rope from the lever up to the shutter
    const rope = M('#b89b6a');
    rod(V(-9.2, 0.3, -5.9), V(-9.2, 2.9, -5.96), 0.02, rope);
    rod(V(-9.2, 2.9, -5.96), V(-6.65, 2.6, -5.96), 0.02, rope);
    rod(V(-6.65, 2.6, -5.96), V(-6.65, 2.46, -5.96), 0.02, rope);
    // masks hung on the workshop wall
    const cols = ['#f2efe8', '#c2452f', '#e2b93b', '#3b6a9a', '#3f9a5a', '#7a4c8a'];
    for (let i = 0; i < 6; i++) {
      const m = blob(0.13, 0.17, 0.04, M(cols[i], { shininess: 40 }), 1);
      m.position.set(0.15 + (i % 3) * 0.42, 1.25 + Math.floor(i / 3) * 0.5, -5.95); group.add(m);
      for (const s of [-1, 1]) { const e = blob(0.03, 0.02, 0.02, M('#1c1a20'), 0); e.position.set(0.15 + (i % 3) * 0.42 + s * 0.05, 1.29 + Math.floor(i / 3) * 0.5, -5.91); group.add(e); }
    }
    // shop sign over the workshop door
    box(-1.75, -0.45, 2.05, 2.4, -5.99, -5.93, M('#3a2a3f'), { cast: false });
    box(-1.65, -0.55, 2.13, 2.32, -5.94, -5.92, M('#e2b93b'), { cast: false });
    // flower boxes
    const fb = (x0, x1, y, z) => { box(x0, x1, y, y + 0.16, z, z + 0.2, M('#8a5d3a')); for (let x = x0 + 0.12; x < x1; x += 0.22) { const f = blob(0.09, 0.09, 0.09, M(['#e2557a', '#f2d13c', '#e8e2d2'][Math.round(x * 9) % 3 < 0 ? 0 : Math.abs(Math.round(x * 9)) % 3]), 0); f.position.set(x, y + 0.24, z + 0.1); group.add(f); } };
    fb(1.85, 2.65, 2.14, -5.98); fb(8.95, 9.6, 2.44, -1.38); fb(7.4, 8.05, 2.44, -1.38);
    // a stool and paint pots by the stall
    box(2.45, 2.8, 0, 0.42, -3.95, -3.6, M('#8a5d3a'));
    // striped gondola-station poles at the two stops
    const st = (x, z) => { for (let i = 0; i < 6; i++) api.cyl(x, -0.6 + i * 0.5, z, 0.07, 0.07, 0.5, 7, M(i % 2 ? '#f2efe8' : '#b33a3a')); const k = blob(0.11, 0.11, 0.11, M('#e2b93b'), 0); k.position.set(x, 2.5, z); group.add(k); };
    st(7.2, 0.45); st(-5.3, 0.4); st(-2.3, -5.9);
  }
});
