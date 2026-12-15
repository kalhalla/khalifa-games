// Scratch level for the life part: sleepers (chair, own seat, standing), walkers of each gait, dogs, pigeons, a gondola. Not part of the game.
VENICE_LEVELS.push({
  id: 'zzlifea', name: 'Life scratch', intro: 'Test only.', sky: 'day',
  bounds: { x0: -12, x1: 12, z0: -8, z1: 8 }, start: { x: 0, z: 7 },
  water: [{ x0: -12, x1: 12, z0: -8, z1: -5 }],
  buildings: [], decor: [],
  movers: [{ id: 'g1', size: [3.4, 0.84], path: [[-6, -6.2], [2, -6.2]], speed: 1.2, pause: 3, rider: 'gondolier' },
           { id: 'g2', size: [0.84, 3.4], path: [[8, -6.4], [8, -6.5]], speed: 0.01, pause: 30, rider: 'gondolier', riderLook: { shirt: '#c2452f' } }],
  props: [{ id: 'ball', kind: 'ball', x: 9, z: 6 }],
  loot: { kind: 'fish', x: 11, z: 7, y: 0 },
  npcs: [
    { id: 's1', kind: 'sleeper', x: -9, z: -2, guards: { x: -9, z: -4 }, guardRadius: 0.1, wakeRadius: 3, touchRadius: 0.7, look: { shirt: '#555', apron: '#444', hat: 'scarf', skirt: true } },
    { id: 's2', kind: 'sleeper', x: -7.5, z: -2, face: 0.6, guards: { x: -7.5, z: -4 }, guardRadius: 0.1, wakeRadius: 3, touchRadius: 0.7, look: { shirt: '#6d4a8a', apron: '#2b2a2e', hat: 'straw', tool: 'brush' } },
    { id: 's3', kind: 'sleeper', x: -6, z: -2, seated: false, guards: { x: -6, z: -4 }, guardRadius: 0.1, wakeRadius: 3, touchRadius: 0.7, look: { shirt: '#2f4f6f', apron: '#22201f', hat: 'cap', tool: 'broom', tash: true } },
    { id: 's4', kind: 'sleeper', x: -4.5, z: -2, guards: { x: -4.5, z: -4 }, guardRadius: 0.1, wakeRadius: 3, touchRadius: 0.7, look: { shirt: '#5a8f4a', apron: '#e8d9b8', hat: 'hair', hair: '#7a4a2a', tool: 'brush', scale: 0.72 } },
    { id: 'w0', kind: 'walker', path: [[-10, 1], [10, 1]], loop: 'pingpong', gait: 'plain', noticeRadius: 0.1, sight: 0.1, look: { shirt: '#b5654a', apron: '#4a4038', hat: 'cap', bib: false } },
    { id: 'w1', kind: 'walker', path: [[-10, 2.2], [10, 2.2]], loop: 'pingpong', gait: 'march', noticeRadius: 0.1, sight: 0.1, look: { shirt: '#2f4f8a', apron: '#f0e6c8', hat: 'bicorne', tool: 'broom' } },
    { id: 'w2', kind: 'walker', path: [[-10, 3.4], [10, 3.4]], loop: 'pingpong', gait: 'stroll', noticeRadius: 0.1, sight: 0.1, look: { shirt: '#3f6f8f', hat: 'straw' } },
    { id: 'w3', kind: 'walker', path: [[-10, 4.6], [10, 4.6]], loop: 'pingpong', gait: 'jaunty', noticeRadius: 0.1, sight: 0.1, look: { shirt: '#3f9a5a', apron: '#d9a93a', hat: 'cap', tool: 'baguette' } },
    { id: 'w4', kind: 'walker', path: [[-10, 5.8], [10, 5.8]], loop: 'pingpong', gait: 'promenade', noticeRadius: 0.1, sight: 0.1, look: { shirt: '#8b2f3a', apron: '#c2452f', hat: 'veil', skirt: true, mask: '#e2b93b', tool: 'none' } },
    { id: 'd1', kind: 'dog', x: 2, z: -2, leash: 2 },
    { id: 'd2', kind: 'dog', x: 9, z: 4, leash: 2.6, look: { color: '#d9c7a0' } },
    { id: 'p1', kind: 'pigeons', x: 6, z: -2, n: 7 }
  ],
  decorate(api) { api.box(-4.8, -4.2, 0, 0.5, -2.65, -2.1, api.M('#7a2f3a')); },
  goal: { x0: 11, x1: 12, z0: 7, z1: 8, minY: 0 }
});
