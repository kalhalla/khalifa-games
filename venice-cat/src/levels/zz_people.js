// Gallery: every kind of character in a row, for close-up screenshots. Not part of the game.
//   ./try.sh levels/zz_people.js --nosolve --dist=12 --pitch=25 --view=-6,2 --view=-2,2 --view=2,2 --view=6,2
// Force a state for a pose shot:  --eval="VC.npcs.forEach(n=>{if(n.rig&&n.kind!=='dog'){n.state='shoo';n.t=0}})"
VENICE_LEVELS.push({
  id: 'zzpeople', name: 'People gallery', intro: 'Test only.', sky: 'day',
  bounds: { x0: -10, x1: 10, z0: -6, z1: 6 }, start: { x: 0, z: 4 },
  water: [{ x0: -10, x1: 10, z0: -6, z1: -4 }],
  buildings: [],
  decor: [{ kind: 'cafe', x: 7.5, z: 0 }],
  movers: [{ id: 'g1', size: [3.4, 0.84], path: [[-6, -5], [6, -5]], speed: 1, pause: 2, rider: 'gondolier' }],
  props: [{ id: 'ball', kind: 'ball', x: 4, z: 3 }],
  loot: { kind: 'fish', x: 9, z: 5, y: 0 },
  npcs: [
    { id: 'k1', kind: 'keeper', x: -8, z: 0, guards: { x: -8, z: -3 }, guardRadius: 0.1, noticeRadius: 0.1, deaf: true, look: { shirt: '#3d6f9a', apron: '#f2eee4', hat: 'cap', tash: true, tool: 'broom' } },
    { id: 'k2', kind: 'keeper', x: -6.5, z: 0, guards: { x: -6.5, z: -3 }, guardRadius: 0.1, noticeRadius: 0.1, deaf: true, look: { shirt: '#a8473a', apron: '#f6f3ec', hat: 'chef', tool: 'pan' } },
    { id: 'k3', kind: 'keeper', x: -5, z: 0, guards: { x: -5, z: -3 }, guardRadius: 0.1, noticeRadius: 0.1, deaf: true, look: { shirt: '#6d4a8a', apron: '#3a3440', hat: 'scarf', hatColor: '#c2452f', skirt: true, tool: 'baguette' } },
    { id: 'k4', kind: 'keeper', x: -3.5, z: 0, guards: { x: -3.5, z: -3 }, guardRadius: 0.1, noticeRadius: 0.1, deaf: true, look: { shirt: '#22222a', apron: '#22222a', hat: 'bicorne', bib: false, tool: 'none' } },
    { id: 'k5', kind: 'keeper', x: -2, z: 0, guards: { x: -2, z: -3 }, guardRadius: 0.1, noticeRadius: 0.1, deaf: true, look: { shirt: '#c9a23a', apron: '#7a2f4a', hat: 'veil', skirt: true, mask: '#f2efe8', tool: 'none' } },
    { id: 'k6', kind: 'keeper', x: -0.5, z: 0, guards: { x: -0.5, z: -3 }, guardRadius: 0.1, noticeRadius: 0.1, deaf: true, look: { shirt: '#f4efe6', apron: '#22201f', hat: 'straw', bib: false, tool: 'oar' } },
    { id: 'k7', kind: 'keeper', x: 1, z: 0, guards: { x: 1, z: -3 }, guardRadius: 0.1, noticeRadius: 0.1, deaf: true, look: { shirt: '#5a8f4a', apron: '#e8d9b8', hat: 'hair', hair: '#7a4a2a', tool: 'brush', scale: 0.72 } },
    { id: 's1', kind: 'sleeper', x: 6.4, z: 0, guards: { x: 6.4, z: -3 }, guardRadius: 0.1, wakeRadius: 0.1, touchRadius: 0.1, look: { shirt: '#555', apron: '#444', hat: 'scarf', skirt: true } },
    { id: 'w1', kind: 'walker', path: [[-8, 2.2], [8, 2.2]], loop: 'pingpong', noticeRadius: 0.1, sight: 0.1, look: { shirt: '#b5654a', apron: '#4a4038', hat: 'cap', bib: false } },
    { id: 'd1', kind: 'dog', x: 3.5, z: 0, leash: 0.1 },
    { id: 'p1', kind: 'pigeons', x: 5, z: 0.5 }
  ],
  goal: { x0: 9, x1: 10, z0: 5, z1: 6, minY: 0 }
});
