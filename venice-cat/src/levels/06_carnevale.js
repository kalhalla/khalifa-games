// District 6, the finale: Piazza della Luna on carnival night.
// The crowd owns the ground, so the cat lives on awnings, roofs, a wire and the water.
// Chain: (1) off the ground: cafe tables -> springy awnings -> north roofs (or: ball, dog, lever, lift on the east side)
//        (2) bell tower: a bell draws the guard with ears; the lever sends the Angel down her wire and the deaf guard goes to watch her
//        (3) ride the Angel to the quay mast, hop to the step, the plinth, the lion
//        (4) getaway: dash to the quay, inner gondola west, post, outer gondola east, post, the lantern boat.
VENICE_LEVELS.push({
  id: 'carnevale', name: 'Piazza della Luna', intro: 'Carnival night. Steal the golden lion. Reach the lantern boat.',
  sky: 'night', outside: 'water',
  bounds: { x0: -13, x1: 13, z0: -12, z1: 13 },
  start: { x: -2.8, z: 6.2 },
  water: [{ x0: -13, x1: 13, z0: 7.5, z1: 13 }],
  ground: [
    { x0: -9.5, x1: 13, z0: -7.5, z1: 7.5, type: 'stone' },
    { x0: -13, x1: -9.5, z0: 4.6, z1: 7.5, type: 'stone' }
  ],
  buildings: [
    { x0: -13, x1: -8, z0: -12, z1: -7.5, h: 4.4, wall: '#c7a0a0', name: 'roofNW', shutter: '#5a3b4e', windows: [{ x: 0.9, y: 1.2, w: .6, h: 1 }, { x: 2.2, y: 1.2, w: .6, h: 1 }, { x: 0.9, y: 2.9, w: .6, h: 1 }, { x: 2.2, y: 2.9, w: .6, h: 1 }, { x: 3.6, y: 2.9, w: .6, h: 1 }], doors: [{ x: 3.5, w: 0.9, h: 1.8 }] },
    { x0: -8, x1: -2.5, z0: -12, z1: -7.5, h: 5.2, wall: '#dcb36c', name: 'roofN2', shutter: '#7a3b2e', windows: [{ x: 0.7, y: 3.3, w: .6, h: 1.1 }, { x: 2.4, y: 3.3, w: .6, h: 1.1 }, { x: 4.1, y: 3.3, w: .6, h: 1.1 }], doors: [{ x: 0.6, w: 1.0, h: 2.1 }, { x: 2.25, w: 1.0, h: 2.1 }, { x: 3.9, w: 1.0, h: 2.1 }] },
    { x0: -2.5, x1: 4, z0: -12, z1: -7.5, h: 4.2, wall: '#e0c9a6', name: 'roofN3', shutter: '#3f5f6a', windows: [{ x: 0.8, y: 2.6, w: .6, h: 1 }, { x: 2.3, y: 2.6, w: .6, h: 1 }, { x: 3.8, y: 2.6, w: .6, h: 1 }, { x: 5.3, y: 2.6, w: .6, h: 1 }], doors: [{ x: 0.6, w: 1.0, h: 2.0 }, { x: 2.1, w: 1.0, h: 2.0 }, { x: 3.6, w: 1.0, h: 2.0 }, { x: 5.1, w: 1.0, h: 2.0 }] },
    { x0: 4, x1: 7.5, z0: -12, z1: -8, h: 7.5, wall: '#b9785a', name: 'tower', roof: 'flat', windows: [{ x: 1.45, y: 2.6, w: .6, h: 1.2 }], doors: [{ x: 1.25, w: 1.0, h: 2.0 }] },
    { x0: 7.5, x1: 13, z0: -12, z1: -7.5, h: 4.0, wall: '#d9b98c', name: 'roofN4', shutter: '#7a3b2e', windows: [{ x: 0.7, y: 2.4, w: .6, h: 1 }, { x: 3.4, y: 2.4, w: .6, h: 1 }, { x: 4.6, y: 2.4, w: .6, h: 1 }, { x: 3.4, y: 0.9, w: .6, h: 1 }], doors: [{ x: 0.6, w: 0.9, h: 1.8 }] },
    { x0: -13, x1: -9.5, z0: -7.5, z1: 4.6, h: 5.2, wall: '#cc9282', name: 'roofW', windows: [{ x: 0.6, y: 1.2, w: .6, h: 1 }, { x: 2.2, y: 1.2, w: .6, h: 1 }, { x: 0.6, y: 3.2, w: .6, h: 1 }, { x: 2.2, y: 3.2, w: .6, h: 1 }] },
    { x0: 10.2, x1: 13, z0: -2, z1: 4.2, h: 3.4, wall: '#c9a184', name: 'roofE', shutter: '#3f5f6a', windows: [{ x: 0.5, y: 1.3, w: .6, h: 1 }, { x: 1.7, y: 1.3, w: .6, h: 1 }] }
  ],
  solids: [
    // the prize stands here: too tall to pounce from the ground, so the cat needs the step
    { x0: -0.7, x1: 0.7, y1: 2.0, z0: -0.7, z1: 0.7, look: 'marble', name: 'plinth' },
    { x0: -0.25, x1: 0.25, y1: 0.7, z0: 0.7, z1: 1.1, look: 'gold', name: 'step' },
    // cafe awnings along the west side: springy
    { x0: -9.5, x1: -8.3, y0: 1.92, y1: 2.0, z0: 2.4, z1: 4.0, look: 'awning:red', name: 'awning1', bouncy: 2.8 },
    { x0: -9.5, x1: -8.3, y0: 1.92, y1: 2.0, z0: -0.2, z1: 1.4, look: 'awning:yellow', name: 'awning2', bouncy: 2.8 },
    { x0: -9.5, x1: -8.3, y0: 1.92, y1: 2.0, z0: -2.8, z1: -1.2, look: 'awning:green', name: 'awning3', bouncy: 2.8 },
    { x0: -9.5, x1: -8.3, y0: 1.92, y1: 2.0, z0: -5.8, z1: -4.2, look: 'awning:purple', name: 'awning4', bouncy: 2.8 },
    // bell tower ledges on its south face
    { x0: 4.0, x1: 5.1, y0: 5.15, y1: 5.3, z0: -8, z1: -7.25, look: 'marble', name: 'ledge1' },
    { x0: 5.2, x1: 6.3, y0: 6.25, y1: 6.4, z0: -8, z1: -7.25, look: 'marble', name: 'ledge2' },
    { x0: 6.4, x1: 7.5, y0: 5.05, y1: 5.2, z0: -8, z1: -7.25, look: 'marble', name: 'ledge3' },
    // the mast on the quay where the Angel lands
    { x0: 8.72, x1: 9.0, y1: 4.4, z0: 6.46, z1: 6.74, look: 'none', name: 'mast', tap: false },
    { x0: 7.5, x1: 8.7, y0: 2.4, y1: 2.5, z0: 6.0, z1: 7.2, look: 'plank', name: 'mastTop' },
    // a stack of crates on the quay: a safe perch for watching the gondola
    { x0: -1.1, x1: -0.3, y1: 1.1, z0: 6.1, z1: 6.9, look: 'crate', name: 'perch' },
    { x0: -0.3, x1: 0.35, y1: 0.5, z0: 6.2, z1: 6.85, look: 'crate', name: 'crate' },
    // dressing
    { x0: -12.6, x1: -11.7, y1: 0.55, z0: 5.0, z1: 5.9, look: 'crate', name: 'crate' },
    { x0: -11.6, x1: -10.9, y1: 0.5, z0: 5.1, z1: 5.8, look: 'crate', name: 'crate' },
    { x0: 11.9, x1: 12.7, y1: 0.55, z0: 4.5, z1: 5.3, look: 'crate', name: 'crate' }
  ],
  decor: [
    { kind: 'cafe', x: -7.4, z: 3.4, name: 'cafe1' },
    { kind: 'cafe', x: -7.4, z: 0.6, name: 'cafe2' },
    { kind: 'cafe', x: -7.4, z: -2.2, name: 'cafe3' },
    { kind: 'fountain', x: -6.0, z: -5.0 },
    { kind: 'stall', x: 6.0, z: -2.2, w: 2, stripe: 'purple', wares: 'masks', name: 'maskStall' },
    { kind: 'bench', x: 3.4, z: 5.6 }, { kind: 'bench', x: -4.4, z: 0.2, axis: 'z' }, { kind: 'bench', x: 9.4, z: 1.0, axis: 'z' },
    { kind: 'barrel', x: 11.3, z: 5.0 },
    { kind: 'well', x: 6.5, z: 3.0 },
    // lamps: around the plinth, along the arcade, along the quay
    { kind: 'lamp', x: -3.6, z: -3.6, h: 3.0 }, { kind: 'lamp', x: 3.6, z: -3.6, h: 3.0 }, { kind: 'lamp', x: -3.6, z: 3.6, h: 3.0 }, { kind: 'lamp', x: 3.6, z: 3.6, h: 3.0 },
    { kind: 'lamp', x: -8.0, z: -7.0, h: 3.2 }, { kind: 'lamp', x: -2.5, z: -7.0, h: 3.2 }, { kind: 'lamp', x: 3.4, z: -7.0, h: 3.2 }, { kind: 'lamp', x: 8.6, z: -6.0, h: 3.2 }, { kind: 'lamp', x: 12.4, z: -3.0, h: 3.0 },
    { kind: 'lamp', x: -10.4, z: 6.9, h: 3.2 }, { kind: 'lamp', x: -5.2, z: 7.0, h: 3.2 }, { kind: 'lamp', x: 4.6, z: 7.0, h: 3.2 }, { kind: 'lamp', x: 11.8, z: 6.9, h: 3.2 },
    { kind: 'lamp', x: -6.3, z: -0.9, h: 2.8 }, { kind: 'lamp', x: 9.4, z: -1.2, h: 3.0 },
    // the lagoon
    { kind: 'boat', x: -12.1, z: 9.6, axis: 'z', len: 3.4, name: 'mooredW' },
    { kind: 'post', x: -10.6, z: 9.9, h: 1.0, name: 'postW' },
    { kind: 'post', x: 7.0, z: 11.8, h: 1.0, name: 'postE' },
    { kind: 'boat', x: 10.6, z: 12.1, axis: 'x', len: 4.6, name: 'lanternBoat', color: '#5a2f2a' },
    { kind: 'pole', x: -6.0, z: 8.0, h: 2.4 }, { kind: 'pole', x: 2.4, z: 7.95, h: 2.7 }, { kind: 'pole', x: 6.2, z: 8.0, h: 2.3 }, { kind: 'pole', x: 10.4, z: 8.1, h: 2.6 }, { kind: 'pole', x: 12.5, z: 9.4, h: 2.2 },
    { kind: 'pole', x: -3.4, z: 10.25, h: 2.0 }, { kind: 'pole', x: 3.2, z: 10.25, h: 2.2 }, { kind: 'pole', x: 12.7, z: 11.3, h: 2.4 },
    // roofs
    { kind: 'chimney', x: -11.4, y: 4.4, z: -10.4 }, { kind: 'chimney', x: -4.2, y: 5.2, z: -10.8 }, { kind: 'chimney', x: 1.8, y: 4.2, z: -10.6 }, { kind: 'chimney', x: 11.6, y: 4.0, z: -10.2 }, { kind: 'chimney', x: -11.8, y: 5.2, z: -1.0 }, { kind: 'chimney', x: 12.0, y: 3.4, z: 2.6 }
  ],
  movers: [
    { id: 'g1', look: 'gondola', size: [3.4, 0.84], path: [[-1.2, 8.9], [-8.2, 8.9]], speed: 1.3, pause: 5, rider: 'gondolier' },
    { id: 'g2', look: 'gondola', size: [3.4, 0.84], path: [[-8.5, 11.6], [4.0, 11.6]], speed: 2.0, pause: 4.5, rider: 'gondolier', startPause: 3, riderLook: { shirt: '#c2452f' } },
    { id: 'lift', look: 'basket', size: [1.0, 1.0], path: [[9.6, 0.4, -7.0], [9.6, 4.0, -7.0]], speed: 1.2, pause: 2.5, active: false },
    { id: 'angel', look: 'gold', size: [1.0, 1.0], path: [[8.0, 7.3, -9.2], [8.0, 2.7, 5.4]], speed: 2.3, pause: 4.5, active: false }
  ],
  props: [
    { id: 'bellTop', kind: 'bell', x: 4.85, z: -9.0, y: 7.5 },
    { id: 'bellLow', kind: 'bell', x: 4.3, z: -7.6, y: 6.05 },
    { id: 'bellQuay', kind: 'bell', x: 8.5, z: 6.6, y: 3.25 },
    { id: 'angelLatch', kind: 'latch', x: 7.0, z: -9.2, y: 7.5 },
    { id: 'liftLatch', kind: 'latch', x: 12.4, z: -6.9 },
    { id: 'ball', kind: 'ball', x: 9.9, z: -4.0 },
    { id: 'bottle', kind: 'bottle', x: -7.4, z: 3.4, y: 0.75 },
    { id: 'vase', kind: 'vase', x: -7.4, z: -2.2, y: 0.75 },
    { id: 'pot', kind: 'pot', x: -0.4, z: -7.75, y: 4.2 },
    { id: 'can', kind: 'can', x: 3.4, z: 5.6, y: 0.45 },
    { id: 'bucket', kind: 'bucket', x: -11.2, z: 6.4 }
  ],
  loot: { kind: 'lion', x: 0, z: 0.05, y: 2.0, label: 'the golden lion' },
  npcs: [
    { id: 'capitano', kind: 'keeper', x: -0.62, z: 1.14, face: 0, lookTime: 12, look: { shirt: '#2f2f66', apron: '#1b1b30', hat: 'bicorne', hatColor: '#15151f', tash: true, tool: 'broom' }, lines: { shoo: 'Halt!', loot: 'The lion!', whack: 'Off with you!', hm: 'Who rang that?', up: 'Down, you!', gone: 'Hmph.' } },
    { id: 'sordo', kind: 'keeper', x: 0.62, z: 1.14, face: 0, deaf: true, lookTime: 900, look: { shirt: '#5a2440', apron: '#1b1b30', hat: 'bicorne', hatColor: '#15151f', hair: '#b0b0b0', tash: true, tool: 'broom' }, lines: { shoo: 'Eh? Cat!', loot: 'The lion!', whack: 'Shoo!', hm: 'Bellissima!', up: 'Eh?', gone: 'Eh.' } },
    { id: 'fiddler', kind: 'sleeper', x: -6.0, z: 0.9, face: Math.PI / 2, guards: { x: -6.0, z: 0.9 }, guardRadius: 2.9, look: { shirt: '#6d4a8a', apron: '#2b2a2e', hat: 'straw', hatColor: '#2b2a2e', mask: '#f2efe8', tool: 'brush' }, lines: { shoo: 'My nap!', whack: 'Scat!' } },
    { id: 'cane', kind: 'dog', x: 11.6, z: -5.8, leash: 1.9, busyTime: 9, look: { color: '#8a6a4a' } },
    { id: 'piccioni', kind: 'pigeons', x: -2.6, z: -5.2, n: 6 },
    { id: 'dama', kind: 'walker', path: [[-4.3, -4.0], [4.3, -4.0], [4.3, 4.3], [-4.3, 4.3]], pause: 1.2, look: { shirt: '#8b2f3a', apron: '#c2452f', hat: 'veil', hatColor: '#2b2a2e', skirt: true, mask: '#e2b93b', tool: 'none' }, lines: { shoo: 'A cat! Shoo!', loot: 'Thief! Thief!' } },
    { id: 'arlecchino', kind: 'walker', path: [[-5.0, -3.0], [-5.0, 5.2]], loop: 'pingpong', pause: 1.5, look: { shirt: '#3f9a5a', apron: '#d9a93a', hat: 'bicorne', hatColor: '#c2452f', mask: '#c2452f', tool: 'baguette' }, lines: { shoo: 'Ha! Puss!', loot: 'Stop, thief!' } },
    { id: 'marinaio', kind: 'walker', path: [[10.6, 6.2], [-8.6, 6.2]], loop: 'pingpong', pause: 2, walk: 1.5, look: { shirt: '#f4efe6', apron: '#3b6a9a', hat: 'straw', mask: '#3b6a9a', tool: 'oar' }, lines: { shoo: 'Scram!', loot: 'Thief!' } },
    { id: 'contessa', kind: 'walker', path: [[-7.2, -6.6], [8.2, -6.6]], loop: 'pingpong', pause: 2, walk: 1.4, look: { shirt: '#6d4a8a', apron: '#4a2f6a', hat: 'veil', hatColor: '#6d4a8a', skirt: true, mask: '#f2efe8', tool: 'none' }, lines: { shoo: 'Eek! Away!', loot: 'Guards!' } },
    { id: 'dottore', kind: 'walker', path: [[8.9, -4.6], [8.9, 3.0], [6.4, 0.4]], pause: 1.5, look: { shirt: '#2b2a2e', apron: '#2f6b55', hat: 'bicorne', hatColor: '#2f6b55', mask: '#8fc7e8', tool: 'baguette' }, lines: { shoo: 'Begone!', loot: 'Thief!' } }
  ],
  goal: { x0: 8.6, x1: 12.6, z0: 11.6, z1: 12.6, minY: -0.3 },
  zones: {
    cafes: { x0: -9.5, x1: -6.4, z0: -6, z1: 5 },
    east: { x0: 8.6, x1: 13, z0: -7.5, z1: -2.5 }
  },
  triggers: [
    { on: 'enter:cafes', do: [{ say: 'Table, then awning. Hush past the fiddler.' }] },
    { on: 'enter:east', if: '!lift', do: [{ say: 'A lift! Lever’s by the dog. Dogs like a ball.' }] },
    { on: 'knock:liftLatch', do: [{ mover: 'lift', active: true }, { flag: 'lift' }, { sfx: 'creak' }, { say: 'The lift’s running. It stays on.' }] },
    { on: 'land:roofNW', if: '!upHint', do: [{ flag: 'upHint' }, { say: 'Along the roofs. To the bell tower!' }] },
    { on: 'land:roofN4', if: '!upHint', do: [{ flag: 'upHint' }, { say: 'Up the tower ledges. To the top!' }] },
    { on: 'land:tower', do: [{ say: 'Bell for the one with ears. Lever for the deaf one.' }] },
    // the deaf guard cannot hear a bell, but he never misses the Angel's flight: he goes to the quay and stays
    { on: 'knock:angelLatch', do: [{ flag: 'angel' }, { sfx: 'creak' }, { npcGo: 'sordo', x: 9.7, z: 5.6 }, { npcSay: 'sordo', text: 'The Angel flies!' }, { say: 'The Angel flies! Hop on, cat!' }] },
    { on: 'knock:angelLatch', delay: 1.8, do: [{ mover: 'angel', active: true }] },
    { on: 'knock:angelLatch', delay: 9, do: [{ npcGo: 'sordo', x: 9.7, z: 5.6 }] },
    { on: 'npc:sordo:home', if: 'angel', once: false, do: [{ npcGo: 'sordo', x: 9.7, z: 5.6 }] },
    { on: 'npc:capitano:distract', if: '!angel', do: [{ say: 'One’s off. The other is deaf as a post.' }] },
    { on: 'npc:capitano:distract', if: 'angel', do: [{ say: 'Both gone! The step, the plinth, the lion!' }] },
    { on: 'land:mastTop', do: [{ say: 'A bell here too, if the captain’s home.' }] },
    { on: 'loot', do: [{ flag: 'got' }] },
    { on: 'land:g1', if: 'got', do: [{ say: 'Now the far gondola. It runs east.' }] },
    { on: 'land:g2', if: 'got', do: [{ say: 'The lantern boat! Nearly home, cat.' }] }
  ],
  mouse: {
    start: 'The golden lion, cat. Stay off the ground tonight.',
    gone: 'He’s left his post!',
    loot: 'Crates on the quay! Gondola west, far gondola east.',
    shooed: 'Too many feet down there. Go high.',
    win: 'We did it, cat. Why the lion? Ask me another night.'
  },
  solution: [
    // 1. west along the quay, under the awnings, the quiet table, up and along the awnings to the roofs
    { go: [-8.9, 5.3], timeout: 9 }, { go: [-8.9, 1.9], timeout: 6 },
    { pounce: [-7.45, 0.6], expect: { y: 0.75 } },
    { pounce: [-8.9, 0.6], expect: { y: 2.0 } },
    { pounce: [-8.9, -2.3], expect: { y: 2.0 } },
    { pounce: [-8.9, -5.2], expect: { y: 2.0 } },
    { pounce: [-8.9, -7.9], expect: { y: 4.4 } },
    { pounce: [-7.4, -9.0], expect: { y: 5.2 } },
    { go: [-3.1, -9.0], timeout: 6 }, { pounce: [-1.6, -9.0], expect: { y: 4.2 } },
    { go: [3.5, -8.1], timeout: 6 },
    // 2. the bell tower
    { pounce: [4.6, -7.6], expect: { y: 5.3 } },
    { pounce: [5.7, -7.6], expect: { y: 6.4 } },
    { pounce: [5.9, -8.7], expect: { y: 7.5 } },
    { prop: 'bellTop' },
    { prop: 'angelLatch', expect: { flag: 'angel' } },
    { pounce: [8.0, -9.2], expect: { y: 7.3 } },
    // 3. ride the Angel down to the quay, then the step, the plinth, the lion
    { waitFor: 'moverStopped:angel:1', timeout: 15 },
    { pounce: [4.9, 4.3], expect: { y: 0 } },
    { go: [2.5, 2.5], timeout: 4 },
    { pounce: [0, 0.9], expect: { y: 0.7 } },
    { pounce: [0, 0], expect: { y: 2.0 } },
    { loot: true },
    // 4. the getaway: quay, inner gondola west, post, outer gondola east, post, lantern boat
    { pounce: [-0.3, 3.4], expect: { y: 0 } },
    { pounce: [-0.7, 6.5], expect: { y: 1.1, carrying: true } },
    { waitFor: 'moverStopped:g1:0', timeout: 30 },
    { pounce: [-1.2, 8.9], expect: { y: -0.22, carrying: true } },
    { waitFor: 'moverStopped:g1:1', timeout: 20 },
    { pounce: [-10.6, 9.9], expect: { y: 1.0 } },
    { waitFor: 'moverStopped:g2:0', timeout: 30 },
    { pounce: [-9.4, 11.6], expect: { y: -0.22 } },
    { waitFor: 'moverStopped:g2:1', timeout: 20 },
    { go: [5.3, 11.6], timeout: 4 },
    { pounce: [7.0, 11.8], expect: { y: 1.0 } },
    { pounce: [9.2, 12.1], expect: { y: -0.22 } }
  ],
  decorate(api) {
    const T3 = api.THREE, V = (x, y, z) => new T3.Vector3(x, y, z);
    const gold = api.M('#e2b93b', { emissive: '#8a6200', emissiveIntensity: 0.9, shininess: 80 });
    const glow = c => api.M(c, { emissive: c, emissiveIntensity: 0.85 });
    const cols = ['#ffd98a', '#ff9d6b', '#8fe0c0', '#ffd98a', '#f08fb0', '#9fc0ff'].map(glow);
    const wire = api.M('#2b2a2e');
    // a string of paper lanterns between two points
    const lanterns = (a, b, n, sag = 0.45) => {
      let prev = a.clone();
      for (let i = 1; i <= n + 1; i++) {
        const k = i / (n + 1), p = a.clone().lerp(b, k); p.y -= Math.sin(k * Math.PI) * sag;
        api.rod(prev, p, 0.012, wire); prev = p;
        if (i <= n) { const l = api.blob(0.11, 0.14, 0.11, cols[i % cols.length], 1); l.position.copy(p); l.position.y -= 0.14; l.castShadow = false; api.group.add(l); }
      }
    };
    lanterns(V(-3.6, 3.3, -3.6), V(3.6, 3.3, -3.6), 7);
    lanterns(V(-3.6, 3.3, -3.6), V(-3.6, 3.3, 3.6), 7); lanterns(V(3.6, 3.3, -3.6), V(3.6, 3.3, 3.6), 7);
    // flat patterns in the paving (thin slabs, so they never fight the ground)
    api.box(-2.7, 2.7, 0, 0.012, -2.7, 2.7, api.lookMat('#efe6cf'), { cast: false });
    api.box(-0.55, 0.55, 0, 0.022, 1.1, 5.2, api.lookMat('#8b2f3a'), { cast: false });
    api.box(-9.5, -6.2, 0, 0.012, -6.0, 4.4, api.lookMat('#b98a6a'), { cast: false });
    api.box(7.0, 9.4, 0, 0.014, 4.4, 7.5, api.lookMat('plank'), { cast: false });
    lanterns(V(-8.0, 3.5, -7.0), V(-2.5, 3.5, -7.0), 5); lanterns(V(-2.5, 3.5, -7.0), V(3.4, 3.5, -7.0), 5);
    lanterns(V(-10.4, 3.5, 6.9), V(-5.2, 3.5, 7.0), 5); lanterns(V(-5.2, 3.5, 7.0), V(4.6, 3.5, 7.0), 8, 0.6); lanterns(V(4.6, 3.5, 7.0), V(8.86, 4.4, 6.6), 3, 0.3);
    lanterns(V(-9.5, 4.6, 4.4), V(-6.3, 3.1, -0.9), 5); lanterns(V(10.2, 3.2, -1.8), V(9.4, 3.3, -1.2), 1, 0.1); lanterns(V(10.2, 3.2, 4.0), V(11.8, 3.5, 6.9), 3, 0.3);
    // the plinth: base, gold bands, a little moon
    api.box(-0.85, 0.85, 0, 0.14, -0.85, 0.7, api.lookMat('stone'), { cast: false });
    api.box(-0.74, 0.74, 1.62, 1.74, -0.74, 0.74, gold, { cast: false }); api.box(-0.74, 0.74, 0.3, 0.38, -0.74, 0.74, gold, { cast: false });
    const moon = api.cyl(0, 0.95, 0.71, 0.3, 0.3, 0.04, 14, gold); moon.rotation.x = Math.PI / 2;
    // the belfry on top of the tower, with the big bell
    const dark = api.lookMat('#7a4a36'), pm = api.lookMat('marble');
    for (const [px, pz] of [[4.2, -9.7], [5.5, -9.7], [4.2, -8.3], [5.5, -8.3]]) api.box(px - 0.08, px + 0.08, 7.5, 9.0, pz - 0.08, pz + 0.08, pm);
    api.box(4.0, 5.7, 9.0, 9.15, -9.9, -8.1, dark);
    const cap = new T3.Mesh(new T3.ConeGeometry(1.25, 1.0, 4), api.lookMat('#9c4a30')); cap.position.set(4.85, 9.65, -9.0); cap.rotation.y = Math.PI / 4; api.group.add(cap);
    const knob = api.blob(0.13, 0.13, 0.13, gold, 0); knob.position.set(4.85, 10.2, -9.0); api.group.add(knob);
    api.cyl(4.85, 8.3, -9.0, 0.16, 0.42, 0.6, 10, gold);
    api.box(4.0, 7.5, 7.5, 7.62, -8.12, -8.0, pm, { cast: false }); api.box(4.0, 7.5, 3.9, 4.0, -8.0, -7.9, pm, { cast: false });
    for (let i = 0; i < 6; i++) api.box(4.05 + i * 0.62, 4.4 + i * 0.62, 7.62, 7.86, -8.12, -8.0, pm, { cast: false });
    // the Angel's wire, from a jib on the tower to the mast on the quay
    api.box(7.38, 7.46, 7.5, 8.75, -9.24, -9.16, dark); api.rod(V(7.42, 8.7, -9.2), V(8.0, 8.62, -9.2), 0.03, dark);
    api.rod(V(8.0, 8.62, -9.2), V(8.0, 4.02, 5.4), 0.02, wire); api.rod(V(8.0, 4.02, 5.4), V(8.86, 4.4, 6.6), 0.02, wire);
    const st = api.stripeTex('#e2b93b', '#8b2f3a'); st.wrapS = st.wrapT = T3.RepeatWrapping; st.repeat.set(1, 4); st.rotation = 0.6;
    api.cyl(8.86, 0, 6.6, 0.09, 0.12, 4.4, 8, api.M('#ffffff', { map: st, flatShading: false }));
    const mk = api.blob(0.16, 0.16, 0.16, gold, 0); mk.position.set(8.86, 4.5, 6.6); api.group.add(mk);
    // brackets for the two small bells
    api.box(4.05, 4.55, 5.97, 6.05, -8.0, -7.4, dark, { cast: false }); api.box(8.3, 8.8, 3.17, 3.25, 6.52, 6.68, dark, { cast: false });
    // the Angel herself rides on the gold platform (decoration hung on the mover)
    try {
      const m = window.VC && window.VC.movers.find(m => m.id === 'angel');
      if (m && m.s.mesh) {
        const g = new T3.Group(), white = api.M('#f6f1e6', { emissive: '#6a6250', emissiveIntensity: 0.6 });
        for (const sx of [-0.42, 0.42]) { const r = new T3.Mesh(new T3.CylinderGeometry(0.012, 0.012, 1.3, 4), wire); r.position.set(sx, 0.65, 0); g.add(r); }
        const bar = new T3.Mesh(new T3.BoxGeometry(0.9, 0.04, 0.04), wire); bar.position.y = 1.3; g.add(bar);
        const body = new T3.Mesh(new T3.ConeGeometry(0.14, 0.42, 6), white); body.position.set(0, 1.02, 0); g.add(body);
        const head = api.blob(0.08, 0.08, 0.08, gold, 0); head.position.set(0, 1.28, 0); g.add(head);
        for (const s of [-1, 1]) { const w = new T3.Mesh(new T3.ConeGeometry(0.1, 0.5, 3), gold); w.position.set(s * 0.26, 1.12, -0.03); w.rotation.z = -s * 1.1; w.scale.z = 0.3; g.add(w); }
        m.s.mesh.add(g);
      }
    } catch (e) {}
    // the lantern boat: the mouse's getaway
    api.box(10.55, 10.65, -0.2, 1.5, 12.05, 12.15, dark);
    const lb = api.blob(0.2, 0.24, 0.2, glow('#ffd98a'), 1); lb.position.set(10.6, 1.55, 12.1); lb.castShadow = false; api.group.add(lb);
    lanterns(V(10.6, 1.5, 12.1), V(12.4, 0.3, 12.1), 2, 0.1); lanterns(V(10.6, 1.5, 12.1), V(8.8, 0.3, 12.1), 2, 0.1);
    // shutters and banners on the plain side walls
    for (const z of [3.2, 0.6, -2.0, -5.0]) { api.box(-9.52, -9.46, 3.0, 4.1, z - 0.3, z + 0.3, api.lookMat('#5a3b4e'), { cast: false }); api.box(-9.56, -9.5, 2.9, 3.0, z - 0.4, z + 0.4, pm, { cast: false }); }
    for (const [z, c] of [[-1.0, '#8b2f3a'], [1.1, '#e2b93b'], [3.2, '#8b2f3a']]) api.box(10.14, 10.2, 1.5, 3.0, z - 0.3, z + 0.3, api.lookMat(c), { cast: false });
  }
});
