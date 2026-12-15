// Scratch gallery for the rig: every look used by the six districts, in one row. Not part of the game.
(function () {
  const looks = [
    { shirt: '#3d6f9a', apron: '#f2eee4', hat: 'cap', tash: true, tool: 'broom' },                       // 0 fishmonger
    { shirt: '#8e3b2a', apron: '#f2eee4', hat: 'chef', tash: true, tool: 'pan' },                        // 1 butcher
    { shirt: '#3f6f8f', hat: 'cap', hatColor: '#2c3e50', tool: 'baguette' },                             // 2 boy
    { shirt: '#6a4c7a', apron: '#e8dcc0', skin: '#e3b596', hair: '#e6e2da', hat: 'scarf', hatColor: '#a8433a', skirt: true, tool: 'brush' }, // 3 old lady
    { shirt: '#2f4f6f', apron: '#22201f', hat: 'straw', hatColor: '#e6cf8a', tash: true, tool: 'oar' },  // 4 gondolier keeper
    { shirt: '#d9773a', hat: 'cap', hatColor: '#3b6a9a', skin: '#f0c9a8' },                              // 5
    { shirt: '#5b3f7a', apron: '#2b2b33', hat: 'hair', hair: '#b9b4ac', tash: true, tool: 'brush' },     // 6 jeweller
    { shirt: '#c2452f', apron: '#f2e6c4', hat: 'scarf', hatColor: '#3f7a5a', skirt: true, tool: 'broom' }, // 7
    { shirt: '#4a6a4a', apron: '#6b5a3a', hat: 'straw', tool: 'baguette' },                              // 8
    { shirt: '#22222a', apron: '#22222a', hat: 'hair', hair: '#d8d4cc', tool: 'brush', tash: true },     // 9 majordomo
    { shirt: '#6d4a8a', apron: '#4b2f66', hat: 'veil', hatColor: '#2a2030', skirt: true, tool: 'none', skin: '#e8c4b0' }, // 10 contessa
    { shirt: '#2f4f8a', apron: '#f0e6c8', hat: 'bicorne', tool: 'broom' },                               // 11 footman
    { shirt: '#2f4f8a', apron: '#f0e6c8', hat: 'bicorne', tool: 'broom', tash: true },                   // 12 footman
    { shirt: '#2f2f66', apron: '#1b1b30', hat: 'bicorne', hatColor: '#15151f', tash: true, tool: 'broom' }, // 13 capitano
    { shirt: '#5a2440', apron: '#1b1b30', hat: 'bicorne', hatColor: '#15151f', hair: '#b0b0b0', tash: true, tool: 'broom' }, // 14 sordo
    { shirt: '#6d4a8a', apron: '#2b2a2e', hat: 'straw', hatColor: '#2b2a2e', mask: '#f2efe8', tool: 'brush' }, // 15 fiddler
    { shirt: '#8b2f3a', apron: '#c2452f', hat: 'veil', hatColor: '#2b2a2e', skirt: true, mask: '#e2b93b', tool: 'none' }, // 16 dama
    { shirt: '#3f9a5a', apron: '#d9a93a', hat: 'bicorne', hatColor: '#c2452f', mask: '#c2452f', tool: 'baguette' }, // 17 arlecchino
    { shirt: '#f4efe6', apron: '#3b6a9a', hat: 'straw', mask: '#3b6a9a', tool: 'oar' },                  // 18 marinaio
    { shirt: '#6d4a8a', apron: '#4a2f6a', hat: 'veil', hatColor: '#6d4a8a', skirt: true, mask: '#f2efe8', tool: 'none' }, // 19 contessa
    { shirt: '#2b2a2e', apron: '#2f6b55', hat: 'bicorne', hatColor: '#2f6b55', mask: '#8fc7e8', tool: 'baguette' }, // 20 dottore
    { shirt: '#f4efe6', apron: '#22201f', hat: 'straw', tool: 'oar' },                                   // 21 engine gondolier
    { shirt: '#5a8f4a', apron: '#e8d9b8', hat: 'hair', hair: '#7a4a2a', tool: 'brush', scale: 0.72 },    // 22 child
    { shirt: '#c9a23a', apron: '#7a2f4a', hat: 'veil', skirt: true, mask: '#f2efe8', tool: 'none' },     // 23
    { shirt: '#b5654a', apron: '#4a4038', hat: 'cap', bib: false },                                      // 24
    { shirt: '#555', apron: '#444', hat: 'scarf', skirt: true },                                         // 25
    { shirt: '#d98aa0', apron: '#f2eee4', hat: 'hair', hair: '#c98a3a', skirt: true, scale: 0.7, tool: 'none' }, // 26 girl
    { shirt: '#7a8a5a', hat: 'none', bib: false, beard: true, tool: 'none' }                             // 27
  ];
  const npcs = looks.map((look, i) => ({ id: 'k' + i, kind: 'keeper', x: -20.25 + i * 1.5, z: 0, guards: { x: -20.25 + i * 1.5, z: 3 }, guardRadius: 0.1, noticeRadius: 0.1, deaf: true, showTool: (typeof RIG_TOOLS !== 'undefined'), look }));
  npcs.push({ id: 'd1', kind: 'dog', x: -3, z: 2.5, leash: 0.1 }, { id: 'd2', kind: 'dog', x: -1.5, z: 2.5, leash: 0.1, look: { color: '#d9c7a0' } }, { id: 'd3', kind: 'dog', x: 0, z: 2.5, leash: 0.1, look: { color: '#8a6a4a' } }, { id: 'p1', kind: 'pigeons', x: 2, z: 2.5 });
  VENICE_LEVELS.push({
    id: 'zzrigall', name: 'Rig gallery', intro: 'Test only.', sky: 'day',
    bounds: { x0: -23, x1: 23, z0: -6, z1: 6 }, start: { x: 0, z: 5 },
    water: [{ x0: -23, x1: 23, z0: -6, z1: -4 }], buildings: [], decor: [],
    movers: [{ id: 'g1', size: [3.4, 0.84], path: [[-6, -5], [6, -5]], speed: 1, pause: 2, rider: 'gondolier' }],
    props: [], loot: { kind: 'fish', x: 22, z: 5, y: 0 }, npcs,
    goal: { x0: 22, x1: 23, z0: 5, z1: 6, minY: 0 }
  });
})();
