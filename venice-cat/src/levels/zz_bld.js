// Gallery of building styles for close-ups of the buildings part. Not part of the game.
//   TAG=b ./try.sh levels/zz_bld.js --nosolve --dist=22 --pitch=30 --view=-8,-2 --view=0,-2 --view=8,-2
VENICE_LEVELS.push({
  id: 'zzbld', name: 'Buildings gallery', intro: 'Test only.', sky: 'day',
  bounds: { x0: -16, x1: 16, z0: -12, z1: 12 }, start: { x: 0, z: 0 },
  water: [{ x0: -16, x1: 16, z0: 4, z1: 7 }, { x0: 6.5, x1: 8.5, z0: -12, z1: 4 }],
  buildings: [
    { x0: -16, x1: -6, z0: -12, z1: -6, h: 7, wall: '#e0c9a6', windows: [
      { x: 1.2, y: 1.2, w: .7, h: 1 }, { x: 3, y: 1.2, w: .7, h: 1 }, { x: 7, y: 1.2, w: .7, h: 1 }, { x: 8.8, y: 1.2, w: .7, h: 1 },
      { x: 1.2, y: 3.1, w: .7, h: 1.1 }, { x: 3, y: 3.1, w: .7, h: 1.1 }, { x: 5, y: 3.1, w: .7, h: 1.1 }, { x: 7, y: 3.1, w: .7, h: 1.1 }, { x: 8.8, y: 3.1, w: .7, h: 1.1 },
      { x: 1.2, y: 5.1, w: .7, h: 1 }, { x: 3, y: 5.1, w: .7, h: 1 }, { x: 4.2, y: 5.1, w: .7, h: 1 }, { x: 5, y: 5.1, w: .7, h: 1 }, { x: 5.8, y: 5.1, w: .7, h: 1 }, { x: 7, y: 5.1, w: .7, h: 1 }, { x: 8.8, y: 5.1, w: .7, h: 1 }],
      doors: [{ x: 5, w: 1.2, h: 2 }] },
    { x0: -6, x1: -1.5, z0: -12, z1: -6, h: 4.2, wall: '#dcb36c', shutter: '#7a3b2e', windows: [{ x: 0.9, y: 0.9, w: 1.2, h: 1 }, { x: 3.6, y: 0.9, w: 1.2, h: 1 }, { x: 0.9, y: 2.7, w: .6, h: 1 }, { x: 3.6, y: 2.7, w: .6, h: 1 }], doors: [{ x: 2.25, w: 0.9, h: 1.8 }] },
    { x0: -1.5, x1: 2.5, z0: -12, z1: -6, h: 5.6, wall: '#cc9282', windows: [{ x: 1, y: 1.2, w: .6, h: 1 }, { x: 3, y: 1.2, w: .6, h: 1 }, { x: 1, y: 3.4, w: .6, h: 1.1 }, { x: 3, y: 3.4, w: .6, h: 1.1 }] },
    { x0: 2.5, x1: 6.5, z0: -12, z1: -7, h: 7.6, wall: '#b9785a', roof: 'flat', doors: [{ x: 2, w: 1, h: 2 }] },
    { x0: 8.5, x1: 12.5, z0: -12, z1: -6, h: 4.6, wall: '#c7a0a0', seed: 4, windows: [{ x: 1, y: 1.2, w: .6, h: 1 }, { x: 3, y: 1.2, w: .6, h: 1 }, { x: 1, y: 3, w: .6, h: 1 }, { x: 3, y: 3, w: .6, h: 1 }], doors: [{ x: 2, w: .8, h: 1.7 }] },
    { x0: 12.5, x1: 16, z0: -12, z1: -3, h: 3.4, wall: '#c9a184' },
    { x0: -16, x1: -12, z0: -2, z1: 4, h: 3.6, wall: '#d9b98c', windows: [{ x: 3, y: 1.2, w: .6, h: 1 }], doors: [{ x: 1.2, w: 1, h: 1.8 }] },
    { x0: 10, x1: 14, z0: 0, z1: 4, h: 2.6, wall: '#c9a184', doors: [{ x: 2, w: 1.5, h: 1.9 }] }
  ],
  solids: [{ x0: -4, x1: -2, y0: 2.02, y1: 2.1, z0: -6, z1: -5, look: 'awning:green', name: 'awning' }],
  decor: [{ kind: 'lamp', x: -9, z: 3.3 }, { kind: 'well', x: 3, z: 0 }, { kind: 'bridge', x0: 5.5, x1: 9.5, z0: -3, z1: -1.6, h: 1.0, axis: 'x' }],
  loot: { kind: 'fish', x: 15, z: 3, y: 0 }, goal: { x0: 14.5, x1: 16, z0: 2, z1: 4, minY: 0 }
});
