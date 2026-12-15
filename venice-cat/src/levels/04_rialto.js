// District 4: Mercato di Rialto. New ideas: springy awnings (a high road), two keepers watching one
// prize (a bell shifts the deaf one), and a basket lift.
//
// How the puzzle is sealed (keep these numbers if you edit):
// - The necklace hangs at y 1.14 on a bust. The tall market awnings are at 2.42: a cat on the jeweller's
//   awning can hook it from above (1.28 down), where nobody can reach.
// - Awnings at 2.42 cannot be reached from a stall table (0.84), barrel or well. The only step tall enough
//   is the 'ladder' crate (0.95), at the fruit lady's elbow and outside the jeweller's 1.4 watch. So the high road needs her gone.
// - The goal roof (2.9) and the lift balcony (2.0) are more than 3.4 from every awning, and the green shop
//   awning (4.6) is too high to climb back onto, so the lift cannot be used to sneak onto the high road.
VENICE_LEVELS.push({
  id: 'rialto', name: 'Mercato di Rialto', intro: 'Steal the gold necklace. Reach the low rooftop.',
  sky: 'gold',
  bounds: { x0: -11, x1: 11, z0: -10, z1: 10 },
  start: { x: -8.2, z: 3.8 },
  cam: { xMin: -8.6, xMax: 8.6, zMin: -6.5, zMax: 4.6 },
  water: [{ x0: -11, x1: 11, z0: 6, z1: 10 }],
  ground: [
    { x0: -5.6, x1: 7.3, z0: -3.5, z1: 0.3, type: 'terracotta' },
    { x0: -11, x1: 11, z0: 5.2, z1: 6, type: 'stone' },
    { x0: -30, x1: 30, z0: 10, z1: 22, type: 'stone' },
    { x0: -24, x1: -11, z0: -12, z1: 10, type: 'stone' },
    { x0: 11, x1: 24, z0: -12, z1: 10, type: 'stone' }
  ],
  buildings: [
    { x0: -11, x1: -7.5, z0: -10, z1: -6, h: 2.9, wall: '#dcb36c', name: 'lowroof', shutter: '#7a3b2e', windows: [{ x: 0.5, y: 0.7, w: 0.55, h: 0.9 }], doors: [{ x: 2.3, w: 0.8, h: 1.6 }] },
    { x0: -7.5, x1: -2, z0: -10, z1: -6, h: 6.0, wall: '#cc9282', name: 'tall', shutter: '#3f5d4a', windows: [{ x: 0.9, y: 1.2, w: 0.7, h: 1.2 }, { x: 4.0, y: 1.2, w: 0.7, h: 1.2 }, { x: 0.9, y: 4.75, w: 0.6, h: 0.9 }, { x: 2.45, y: 4.75, w: 0.6, h: 0.9 }, { x: 4.0, y: 4.75, w: 0.6, h: 0.9 }], doors: [{ x: 2.3, w: 1.0, h: 1.9 }] },
    { x0: -2, x1: 3.5, z0: -10, z1: -6, h: 4.4, wall: '#e0c9a6', name: 'mid', shutter: '#7a3b2e', windows: [{ x: 0.8, y: 1.1, w: 0.6, h: 1.0 }, { x: 4.1, y: 1.1, w: 0.6, h: 1.0 }, { x: 0.8, y: 2.9, w: 0.6, h: 1.0 }, { x: 2.45, y: 2.9, w: 0.6, h: 1.0 }, { x: 4.1, y: 2.9, w: 0.6, h: 1.0 }], doors: [{ x: 2.3, w: 0.9, h: 1.7 }] },
    { x0: 3.5, x1: 8.5, z0: -10, z1: -6, h: 5.2, wall: '#c7a0a0', name: 'rose', shutter: '#4a5a7a', windows: [{ x: 0.8, y: 1.2, w: 0.6, h: 1.0 }, { x: 3.6, y: 1.2, w: 0.6, h: 1.0 }, { x: 0.8, y: 3.4, w: 0.6, h: 1.1 }, { x: 2.2, y: 3.4, w: 0.6, h: 1.1 }, { x: 3.6, y: 3.4, w: 0.6, h: 1.1 }], doors: [{ x: 2.1, w: 0.9, h: 1.8 }] },
    { x0: 8.5, x1: 11, z0: -10, z1: -1, h: 5.6, wall: '#c9a184', name: 'east', shutter: '#7a3b2e', windows: [{ x: 0.95, y: 1.2, w: 0.6, h: 1.0 }, { x: 0.95, y: 3.5, w: 0.6, h: 1.0 }] }
  ],
  solids: [
    // the high road: tall springy market awnings, one over each stall
    { x0: -4.9, x1: -2.3, y0: 2.34, y1: 2.42, z0: -3.0, z1: -1.75, look: 'awning:purple', name: 'awnJ', bouncy: 2.8 },
    { x0: -1.9, x1: 0.7, y0: 2.34, y1: 2.42, z0: -3.0, z1: -1.75, look: 'awning:yellow', name: 'awnN', bouncy: 2.8 },
    { x0: 1.1, x1: 3.7, y0: 2.34, y1: 2.42, z0: -3.0, z1: -1.75, look: 'awning:red', name: 'awnE', bouncy: 2.8 },
    { x0: 4.1, x1: 6.7, y0: 2.34, y1: 2.42, z0: -3.0, z1: -1.75, look: 'awning:blue', name: 'awnF', bouncy: 2.8 },
    // the shop awning high on the tall house: the springboard to the getaway
    { x0: -8.0, x1: -3.4, y0: 4.5, y1: 4.6, z0: -6, z1: -4.9, look: 'awning:green', name: 'shopAwning', bouncy: 2.8 },
    // the only step tall enough to reach an awning, right under the fruit lady's nose
    { x0: -1.75, x1: -1.0, y1: 0.95, z0: -0.5, z1: 0.25, look: 'crate', name: 'ladder' },
    // lift balcony on the low house
    { x0: -10.7, x1: -8.3, y0: 1.9, y1: 2.0, z0: -6, z1: -5.1, look: 'stone', name: 'balcony' },
    // dressing: lemon stand, bell bollard, crates by the east house, quay kerb
    { x0: -6.8, x1: -6.0, y1: 0.5, z0: -1.4, z1: -0.6, look: 'crate', name: 'stand' },
    { x0: 8.95, x1: 9.45, y1: 0.7, z0: 1.35, z1: 1.85, look: 'stone', name: 'bollard' },
    { x0: 7.5, x1: 8.4, y1: 0.55, z0: -5.9, z1: -5.0, look: 'crate', name: 'crates' },
    { x0: 6.7, x1: 7.5, y1: 0.4, z0: -5.9, z1: -5.2, look: 'crate', name: 'crates' },
    { x0: 9.3, x1: 10.2, y1: 0.55, z0: -0.9, z1: 0.0, look: 'crate', name: 'crates' },
    { x0: -10.8, x1: -10.1, y1: 0.5, z0: 0.2, z1: 0.9, look: 'crate', name: 'crates' }
  ],
  decor: [
    { kind: 'stall', x: -3.6, z: -1.0, w: 2, stripe: 'purple', name: 'jTable', canopy: false },
    { kind: 'stall', x: -0.6, z: -1.0, w: 2, stripe: 'yellow', wares: 'fruit', name: 'nTable', canopy: false },
    { kind: 'stall', x: 2.4, z: -1.0, w: 2, stripe: 'red', wares: 'bread', name: 'eTable', canopy: false },
    { kind: 'stall', x: 5.4, z: -1.0, w: 2, stripe: 'blue', wares: 'fish', name: 'fTable', canopy: false },
    { kind: 'well', x: -7.8, z: 1.5 },
    { kind: 'barrel', x: -5.4, z: 0.5 },
    { kind: 'barrel', x: 10.2, z: 0.6 },
    { kind: 'barrel', x: -10.4, z: -2.4 },
    { kind: 'cafe', x: 6.0, z: 4.75 },
    { kind: 'bench', x: 1.8, z: 4.85, axis: 'x' },
    { kind: 'lamp', x: -10.3, z: 5.0 }, { kind: 'lamp', x: -0.4, z: 5.4 }, { kind: 'lamp', x: 10.2, z: 5.1 },
    { kind: 'boat', x: -4.2, z: 6.75, axis: 'x', len: 5.2, name: 'barge', color: '#5a4632' },
    { kind: 'boat', x: 7.2, z: 6.6, axis: 'x', len: 3.6 },
    { kind: 'pole', x: -8.2, z: 6.5, h: 2.6 }, { kind: 'pole', x: -0.6, z: 6.6, h: 2.2 }, { kind: 'pole', x: 3.6, z: 6.5, h: 2.8 }, { kind: 'pole', x: 10.0, z: 6.6, h: 2.4 },
    { kind: 'chimney', x: -9.6, y: 2.9, z: -8.8 }, { kind: 'chimney', x: -5.6, y: 6.0, z: -8.6 }, { kind: 'chimney', x: 1.8, y: 4.4, z: -8.4 }, { kind: 'chimney', x: 5.0, y: 5.2, z: -8.8 }, { kind: 'chimney', x: 9.8, y: 5.6, z: -5.0 },
    { kind: 'washline', a: [-1.9, 3.9, -5.95], b: [3.4, 3.6, -5.95], n: 5 },
    { kind: 'washline', a: [4.0, 4.7, -5.95], b: [8.5, 4.4, -3.2], n: 4 },
    { kind: 'washline', a: [-10.3, 3.3, 5.0], b: [-0.4, 3.3, 5.4], n: 6 },
    { kind: 'tree', x: -13.0, z: 1.0, h: 4.0 }, { kind: 'tree', x: -12.6, z: -4.6, h: 3.4 }, { kind: 'tree', x: 12.8, z: 3.2, h: 3.8 },
    { kind: 'tree', x: -6.0, z: 12.0, h: 4.2 }, { kind: 'tree', x: 1.0, z: 12.6, h: 3.6 }, { kind: 'tree', x: 7.4, z: 11.8, h: 4.4 }
  ],
  props: [
    { id: 'bell', kind: 'bell', x: 9.2, z: 1.6, y: 0.7 },
    { id: 'lemons', kind: 'lemons', x: -6.4, z: -1.0, y: 0.5 },
    { id: 'bottle', kind: 'bottle', x: -5.4, z: 0.5, y: 0.8 },
    { id: 'bucket', kind: 'bucket', x: -6.5, z: 2.2 },
    { id: 'can', kind: 'can', x: -4.6, z: 3.0 },
    { id: 'melon', kind: 'melon', x: 0.1, z: -0.85, y: 0.84 },
    { id: 'melon2', kind: 'melon', x: -0.35, z: -1.15, y: 0.84 },
    { id: 'pot', kind: 'pot', x: 3.1, z: -0.9, y: 0.84 },
    { id: 'bottle2', kind: 'bottle', x: 6.1, z: -0.85, y: 0.84 },
    { id: 'can2', kind: 'can', x: 7.6, z: 0.4 },
    { id: 'vase', kind: 'vase', x: 6.0, z: 4.75, y: 0.75 },
    { id: 'bottle3', kind: 'bottle', x: 10.2, z: 0.6, y: 0.8 }
  ],
  loot: { kind: 'necklace', x: -3.3, z: -1.0, y: 1.14, label: 'the gold necklace' },
  npcs: [
    { id: 'jeweller', kind: 'keeper', x: -3.6, z: -2.05, face: 0, hear: 5.5, guardRadius: 1.4, lookTime: 6,
      look: { shirt: '#5b3f7a', apron: '#2b2b33', hat: 'hair', hair: '#b9b4ac', tash: true, tool: 'brush' }, lines: { loot: 'My necklace!', shoo: 'Paws off!', up: 'Get down!' } },
    { id: 'fruitLady', kind: 'keeper', x: -2.1, z: -0.65, face: 0, deaf: true, guards: { x: -2.2, z: -0.6 }, guardRadius: 2.6, lookTime: 10,
      look: { shirt: '#c2452f', apron: '#f2e6c4', hat: 'scarf', hatColor: '#3f7a5a', skirt: true, tool: 'broom' }, lines: { shoo: 'I see you!', whack: 'Scat!', hm: 'Who rang?', up: 'Off my awning!' } },
    { id: 'porter', kind: 'walker', path: [[-6.0, 1.25], [7.6, 1.25], [7.6, -4.2], [-6.0, -4.2]], loop: 'loop', walk: 1.4, pause: 0.7,
      look: { shirt: '#4a6a4a', apron: '#6b5a3a', hat: 'straw', tool: 'baguette' }, lines: { shoo: 'Mind out!', loot: 'Stop, thief!' } },
    { id: 'birds', kind: 'pigeons', x: -5.5, z: 2.3, n: 6 },
    { id: 'birds2', kind: 'pigeons', x: 3.8, z: 3.4, n: 5 }
  ],
  movers: [
    { id: 'lift', look: 'basket', size: [1.0, 1.0], path: [[-9.7, 0.3, -4.6], [-9.7, 2.0, -4.6]], speed: 1.1, pause: 2.5, loop: 'pingpong', active: false },
    { id: 'gondola', size: [3.4, 0.84], path: [[-9.0, 8.7], [9.0, 8.7]], speed: 0.9, pause: 2, rider: 'gondolier' }
  ],
  zones: {
    liftZone: { x0: -11, x1: -8.2, z0: -6, z1: -2.6 },
    shopEnd: { x0: -8.0, x1: -3.4, z0: -6, z1: -4.9, y0: 4.4 }
  },
  triggers: [
    // the bell is the only thing the fruit lady hears
    { on: 'knock:bell', once: false, do: [{ npcGo: 'fruitLady', x: 8.3, z: 2.4 }, { flag: 'belled' }] },
    { on: 'knock:bell', do: [{ say: 'Ding! Off she trots. Her crate is our ladder.' }] },
    { on: 'npc:fruitLady:home', once: false, do: [{ unflag: 'belled' }] },
    { on: 'npc:jeweller:distract', if: '!belled', do: [{ say: 'She never heard it. Deaf as a post! Try a bell.' }] },
    // springy awnings, taught on the first one landed on
    { on: 'land:ladder', do: [{ say: 'Now hop up onto her awning!' }] },
    { on: 'land:awnN', if: '!sprung', do: [{ flag: 'sprung' }, { say: 'Springy! Awnings fling you twice as high.' }] },
    { on: 'land:awnJ', if: '!sprung', do: [{ flag: 'sprung' }, { say: 'Springy! Awnings fling you twice as high.' }] },
    { on: 'land:awnE', if: '!sprung', do: [{ flag: 'sprung' }, { say: 'Springy! Awnings fling you twice as high.' }] },
    { on: 'land:awnF', if: '!sprung', do: [{ flag: 'sprung' }, { say: 'Springy! Awnings fling you twice as high.' }] },
    { on: 'land:awnJ', if: 'sprung', delay: 0.1, do: [{ flag: 'overLoot' }] },
    { on: 'flag:overLoot', if: '!gotIt', delay: 2.2, do: [{ say: 'Lean over the edge and hook it from up here.' }] },
    { on: 'loot', do: [{ flag: 'gotIt' }] },
    { on: 'enter:shopEnd', if: 'gotIt', do: [{ say: 'West end, then drop onto the little roof.' }] },
    // the lift
    { on: 'enter:liftZone', do: [{ say: 'A basket on a rope. Hop in for a ride.' }] },
    { on: 'land:lift', do: [{ mover: 'lift', active: true }, { sfx: 'creak' }, { say: 'Going up! Then the roof above.' }] }
  ],
  goal: { x0: -11, x1: -7.5, z0: -10, z1: -6, minY: 2.8 },
  mouse: {
    start: 'A gold necklace! Two of them guarding it, mind.',
    gone: 'He’s off! But is she still watching?',
    loot: 'Bounce to the green awning, or run for the basket!',
    shooed: 'Two watchers. Shift BOTH, or go over the top.',
    win: 'Gold! We shall dine like doges tonight.'
  },
  solution: [
    // ring the bell for the deaf fruit lady, then go over the top
    { go: [0.0, 4.3], timeout: 8 }, { go: [8.3, 2.7], timeout: 8 },
    { prop: 'bell', expect: { flag: 'belled' } },
    { waitFor: 'npcFar:fruitLady:3', timeout: 10 },
    { go: [3.0, 3.4], timeout: 8 }, { go: [-0.6, 1.8], timeout: 8 },
    { pounce: [-1.4, -0.15], expect: { y: 0.95 } },
    { pounce: [-1.2, -2.3], expect: { y: 2.42 } },
    { pounce: [-3.3, -2.3], expect: { y: 2.42 } },
    { go: [-3.3, -1.8], timeout: 3, within: 0.3 },
    { loot: true, expect: { y: 2.42 } },
    { go: [-3.9, -2.8], timeout: 3, within: 0.3 },
    { pounce: [-4.5, -5.4], expect: { y: 4.6 } },
    { go: [-7.8, -5.45], timeout: 5 },
    { pounce: [-8.0, -7.3], expect: { y: 2.9 } }
  ],
  decorate(api) {
    const { THREE, group, M, lookMat, box, cyl, blob, rod, makeHuman } = api;
    const wood = lookMat('#6b4a30'), gold = lookMat('gold'), velvet = M('#2a2233');
    // tall poles under each market awning
    for (const cx of [-3.6, -0.6, 2.4, 5.4]) for (const px of [-1.25, 1.25]) for (const pz of [-2.95, -1.8]) cyl(cx + px, 0, pz, 0.04, 0.04, 2.34, 5, wood);
    // scalloped front edge on each awning
    const cols = ['#7a4f9a', '#e0b23a', '#c2452f', '#3d6f9a'];
    [-3.6, -0.6, 2.4, 5.4].forEach((cx, i) => box(cx - 1.3, cx + 1.3, 2.16, 2.34, -1.78, -1.75, M(cols[i]), { cast: false }));
    // brackets under the green shop awning and the lift balcony
    for (const bx of [-7.3, -5.5, -3.6]) rod(new THREE.Vector3(bx, 4.5, -4.95), new THREE.Vector3(bx, 3.7, -5.98), 0.03, lookMat('iron'));
    for (const bx of [-10.5, -8.5]) rod(new THREE.Vector3(bx, 1.9, -5.15), new THREE.Vector3(bx, 1.2, -5.98), 0.03, lookMat('iron'));
    box(-10.7, -8.3, 2.0, 2.5, -5.14, -5.1, lookMat('iron'), { cast: false });
    box(-10.7, -10.66, 2.0, 2.5, -6, -5.1, lookMat('iron'), { cast: false });
    // the lift's beam and pulley
    box(-9.76, -9.64, 3.9, 4.0, -6.0, -4.4, wood); cyl(-9.7, 3.72, -4.6, 0.12, 0.12, 0.16, 8, lookMat('iron'));
    // the jeweller's table: velvet cloth, a bust for the necklace, trinkets
    box(-4.55, -2.65, 0.84, 0.86, -1.4, -0.6, velvet, { cast: false });
    cyl(-3.3, 0.86, -1.0, 0.07, 0.13, 0.3, 8, velvet);
    for (const [gx, gz, s] of [[-4.2, -0.85, 0.06], [-3.85, -1.2, 0.05], [-2.9, -0.8, 0.07], [-2.85, -1.2, 0.05], [-4.3, -1.2, 0.04]]) { const b = blob(s, s, s, gold, 0); b.position.set(gx, 0.86 + s, gz); group.add(b); }
    box(-4.05, -3.7, 0.86, 0.98, -1.05, -0.8, lookMat('#7a2f3a'));
    // two stallholders who are busy with their own stalls (scenery)
    const baker = makeHuman({ shirt: '#e8e0d0', apron: '#f6f3ec', hat: 'chef', tool: 'none' }); baker.root.position.set(2.4, 0, -2.05); group.add(baker.root);
    const fisher = makeHuman({ shirt: '#3d6f9a', apron: '#d8d2c0', hat: 'cap', tash: true, tool: 'none' }); fisher.root.position.set(5.6, 0, -2.05); fisher.root.rotation.y = -0.4; group.add(fisher.root);
    // the bell's little gallows on its bollard
    cyl(9.4, 0.7, 1.6, 0.03, 0.03, 0.55, 5, wood);
    // flower boxes under the first-floor windows of the middle house
    for (const fx of [-1.2, 0.45, 2.1]) { box(fx, fx + 0.6, 2.72, 2.88, -6.0, -5.86, lookMat('#8a5d3a')); const f = blob(0.26, 0.1, 0.08, M('#d2567a'), 0); f.position.set(fx + 0.3, 2.94, -5.92); group.add(f); }
    // sacks beside the well
    for (const [sx, sz] of [[-9.0, 2.4], [-9.4, 2.9]]) { const s = blob(0.3, 0.22, 0.24, M('#b9a27a'), 1); s.position.set(sx, 0.2, sz); group.add(s); }
  }
});
