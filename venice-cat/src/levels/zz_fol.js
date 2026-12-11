// Gallery: every tree species, hedge shapes, a lawn and climbers, for close-up screenshots. Not part of the game.
//   TAG=fol ./try.sh levels/zz_fol.js --nosolve --view=-6,3 --view=4,3 --view=0,-3
//   TAG=folc ./try.sh levels/zz_fol.js --nosolve --dist=16 --pitch=30 --view=-7,1 --view=-1,1 --view=5,1
VENICE_LEVELS.push({
  id: 'zzfol', name: 'Foliage gallery', intro: 'Test only.', sky: 'day',
  bounds: { x0: -12, x1: 12, z0: -10, z1: 8 }, start: { x: 0, z: 3 },
  ground: [{ x0: -12, x1: 12, z0: -1.5, z1: 8, type: 'grass' }, { x0: -1, x1: 1, z0: -1.5, z1: 8, type: 'sand' }],
  buildings: [
    { x0: -12, x1: -6, z0: -10, z1: -7, h: 5, wall: '#cc9282', creeper: 'ivy', windows: [{ x: 3.4, y: 1.2, w: .7, h: 1.1 }, { x: 5, y: 1.2, w: .7, h: 1.1 }], auto: false },
    { x0: -6, x1: 0, z0: -10, z1: -7, h: 4, wall: '#dcb36c', creeper: 'wisteria', creeperAt: [0.2, 3.2], doors: [{ x: 4.6, w: 1, h: 1.8 }], auto: false },
    { x0: 0, x1: 6, z0: -10, z1: -7, h: 6, wall: '#e0c9a6', creeper: 'vine', creeperAt: [3.6, 5.9], windows: [{ x: 1.5, y: 1.2, w: .7, h: 1.1 }], auto: false },
    { x0: 6, x1: 12, z0: -10, z1: -7, h: 3.5, wall: '#c9a184' }
  ],
  solids: [
    { x0: -11, x1: -8, y1: 0.5, z0: -5.5, z1: -4, look: 'hedge' },                        // a low bed
    { x0: -7, x1: -4.2, y1: 2.1, z0: -5.2, z1: -4.6, look: 'hedge' },                     // a tall hedge wall
    { x0: -3.4, x1: -2.8, y0: 0.7, y1: 2.1, z0: -5.6, z1: -4.2, look: 'hedge' },           // raised: the cat crawls under
    { x0: -1.6, x1: -0.4, y1: 1.2, z0: -5.4, z1: -4.2, look: 'hedge', batch: false },      // a cube with its own mesh
    { x0: 0.8, x1: 4.4, y1: 0.9, z0: -5.0, z1: -4.6, look: 'hedge' },                      // a thin low hedge
    { x0: 5.4, x1: 6.4, y1: 1.5, z0: -5.4, z1: -4.4, look: 'hedge', leaf: '#6b8a3a' },      // a lighter green
    { x0: 7.4, x1: 11, y1: 0.35, z0: -6, z1: -3.6, look: 'hedge' }                         // a wide flat top
  ],
  decor: [
    { kind: 'tree', x: -10, z: 1.5, h: 4.2, species: 'plane' }, { kind: 'tree', x: -7, z: 1.5, h: 3.8, species: 'lime' },
    { kind: 'tree', x: -4.2, z: 1.5, h: 4.4, species: 'cypress' }, { kind: 'tree', x: -1.8, z: 1.5, h: 4.2, species: 'pine' },
    { kind: 'tree', x: 2, z: 1.5, h: 3.4, species: 'olive' }, { kind: 'tree', x: 5, z: 1.5, h: 3.2, species: 'oleander' },
    { kind: 'tree', x: 8, z: 1.5, h: 3.4, species: 'fig' }, { kind: 'tree', x: 10.6, z: 1.2, h: 3.6 },
    { kind: 'tree', x: -9, z: -2.6, h: 3.0, species: 'oleander', flowers: '#f3ecea' }, { kind: 'tree', x: 4, z: -2.4, h: 3.6, species: 'cypress' }
  ],
  loot: { kind: 'fish', x: 11, z: 6, y: 0 },
  goal: { x0: 10, x1: 12, z0: 6.5, z1: 8, minY: 0 }
});
