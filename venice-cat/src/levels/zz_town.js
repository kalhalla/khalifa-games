// Gallery: buildings, a bridge, boats, stalls and street furniture, for close-up screenshots. Not part of the game.
//   ./try.sh levels/zz_town.js --nosolve --dist=30 --pitch=35 --view=-6,2 --view=0,2 --view=6,2
VENICE_LEVELS.push({
  id: 'zztown', name: 'Town gallery', intro: 'Test only.', sky: 'day',
  bounds: { x0: -14, x1: 14, z0: -12, z1: 10 }, start: { x: 0, z: 3 },
  water: [{ x0: -14, x1: 14, z0: 5, z1: 8.5 }, { x0: 9, x1: 11, z0: -12, z1: 5 }],
  buildings: [
    { x0: -14, x1: -10, z0: -12, z1: -6, h: 6.5, wall: '#cc9282', windows: [{ x: 1, y: 1.2, w: .6, h: 1 }, { x: 3, y: 1.2, w: .6, h: 1 }, { x: 1, y: 3.6, w: .6, h: 1.2 }, { x: 3, y: 3.6, w: .6, h: 1.2 }] },
    { x0: -10, x1: -5, z0: -12, z1: -6, h: 3.5, wall: '#dcb36c', name: 'low', shutter: '#7a3b2e', windows: [{ x: 1.0, y: 1.2, w: .6, h: 1 }, { x: 4, y: 1.2, w: .6, h: 1 }], doors: [{ x: 2.5, w: 0.9, h: 1.7 }] },
    { x0: -5, x1: 0, z0: -12, z1: -6, h: 5, wall: '#c9a184', windows: [{ x: 1.2, y: 1.1, w: .7, h: 1.1 }, { x: 3.8, y: 1.1, w: .7, h: 1.1 }, { x: 2.5, y: 3.2, w: .9, h: 1.2 }], doors: [{ x: 2.5, w: 1, h: 1.8 }] },
    { x0: 0, x1: 4, z0: -12, z1: -6, h: 7.5, wall: '#b9785a' },
    { x0: 4, x1: 9, z0: -12, z1: -6, h: 4.2, wall: '#e0c9a6', roof: 'flat', windows: [{ x: 1.2, y: 1.2, w: .6, h: 1 }, { x: 3.8, y: 1.2, w: .6, h: 1 }] },
    { x0: 11, x1: 14, z0: -12, z1: 0, h: 5.5, wall: '#c7a0a0', windows: [{ x: 1.5, y: 1.2, w: .7, h: 1.1 }] },
    { x0: -14, x1: -11, z0: -2, z1: 3, h: 3.2, wall: '#d9b98c', windows: [{ x: 1.5, y: 1.2, w: .6, h: 1 }], doors: [{ x: 0.7, w: 0.8, h: 1.7 }] }
  ],
  solids: [
    { x0: -9, x1: -7, y0: 2.02, y1: 2.1, z0: -6, z1: -5, look: 'awning:green', name: 'awning', bouncy: 2.8 },
    { x0: -6, x1: -5.2, y1: 0.55, z0: -5.9, z1: -5.1, look: 'crate' }, { x0: -5.2, x1: -4.4, y1: 1.1, z0: -5.9, z1: -5.1, look: 'crate' },
    { x0: 5, x1: 8, y1: 0.6, z0: 2, z1: 2.3, look: 'stone' }, { x0: 1, x1: 3, y1: 0.9, z0: -5.9, z1: -5.5, look: 'hedge' },
    { x0: -3, x1: -1, y0: 1.4, y1: 1.5, z0: -6, z1: -5.3, look: 'plank' }, { x0: 6, x1: 7, y1: 0.5, z0: -3, z1: -2, look: 'marble' }
  ],
  decor: [
    { kind: 'bridge', x0: 8, x1: 12, z0: 1, z1: 2.4, h: 1.0, axis: 'x' }, { kind: 'bridge', x0: -2, x1: 0, z0: 4, z1: 9.5, h: 1.0, axis: 'z' },
    { kind: 'stall', x: -7, z: -1, stripe: 'red', wares: 'fish' }, { kind: 'stall', x: -3.5, z: -1, stripe: 'yellow', wares: 'fruit', bouncy: 2.6 }, { kind: 'stall', x: 0, z: -1, stripe: 'blue', wares: 'masks', canopy: false },
    { kind: 'well', x: 3.5, z: 0 }, { kind: 'barrel', x: 5.5, z: -0.5 }, { kind: 'cafe', x: 6.5, z: 3.5 }, { kind: 'bench', x: -9, z: 3.5 }, { kind: 'fountain', x: -5, z: 2.5 },
    { kind: 'lamp', x: -11, z: 4.3 }, { kind: 'lamp', x: 3, z: 4.3 }, { kind: 'tree', x: -8, z: 9.3, h: 3.6 }, { kind: 'tree', x: 5, z: 9.4, h: 4 },
    { kind: 'post', x: 3, z: 6.2 }, { kind: 'post', x: 4.6, z: 7.2, h: 0.5 }, { kind: 'pole', x: -9, z: 6, h: 2.6 }, { kind: 'pole', x: 7, z: 7.6, h: 2.2 },
    { kind: 'boat', x: -5, z: 6.6, axis: 'x' }, { kind: 'boat', x: 10, z: -4 },
    { kind: 'washline', a: [-10, 4.2, -6], b: [-11, 3.4, -2], n: 4 }, { kind: 'chimney', x: -8, y: 3.5, z: -9 }
  ],
  movers: [{ id: 'g1', size: [3.4, 0.84], path: [[-11, 7.6], [6, 7.6]], speed: 1, pause: 2, rider: 'gondolier' }, { id: 'lift', look: 'basket', size: [0.8, 0.8], path: [[8.4, 0.3, -5.4], [8.4, 2.4, -5.4]], speed: 0.8, pause: 2 }],
  props: [{ id: 'bell', kind: 'bell', x: 1.5, z: 2 }],
  loot: { kind: 'fish', x: 13, z: 4, y: 0 },
  npcs: [{ id: 'k1', kind: 'keeper', x: -7, z: -2.05, look: { hat: 'cap', tash: true } }],
  goal: { x0: 13, x1: 14, z0: 3, z1: 5, minY: 0 }
});
