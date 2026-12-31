// ONE SMALL FIELD. x runs from the attacker (-) to the base (+); on an upright phone that is bottom to top.
// Half the length of a Red Tonnage field each way. No ore: both sides have a fixed budget instead.
// Changing anything here changes old battles, so raise VERSION in 17-war.js if you do.
F.W = 220;
F.H = 140;
var ZONE = -4, // a base may be built from here to the far edge
  MAPS = [
    {
      id: 'claim',
      name: 'The Claim',
      note: '',
      rim: 9,
      rimH: 9,
      look: { dune: 0.7, dir: 0.5, wash: [0.7, 0.42, 0.28], stone: 1 },
      rocks: [
        [-30, 12, 7.5, 11], [-22, 20, 6, 9], [-37, 5, 4.8, 7],
        [-38, -36, 7, 10], [-29, -43, 5.6, 8],
        [-66, 52, 8, 10], [-76, 59, 7, 9], [-70, -58, 8.5, 11], [-58, -64, 6, 8],
        [12, 47, 7, 11], [20, 54, 6, 9], [5, -19, 5.6, 9], [12, -25, 4.4, 6],
        [40, -56, 7, 10], [50, -62, 6, 9], [98, 58, 8, 11], [100, -52, 7, 10], [40, 26, 4.6, 7],
      ],
      ore: [],
      craters: [[-56, 24, 6], [-14, -6, 5], [30, -40, 5], [58, 48, 5.5], [-84, -34, 6]],
      roads: [
        [[-130, -3], [-92, 0], [-58, -8], [-22, -10], [10, 6], [40, 6], [70, 0]],
        [[-58, -8], [-44, 34], [-10, 44], [28, 38], [60, 30], [70, 0]],
        [[70, 0], [84, -20], [92, -40], [130, -46]],
      ],
      roadW: [6.6, 4.4, 4.4],
      pads: [],
      yards: [],
      channels: [],
      build: [
        ['hulk', -46, 58, 20], ['relic', -12, -58, 60], ['wall', -52, -22, 80], ['wall', -8, 30, 110],
        ['shack', -64, 34, 40], ['statue', -18, -30, 0], ['turbine', -46, -56, 0], ['pipe', -2, 62, 10],
      ],
      hq: [[-92, 0], [70, 0]],
    },
  ];
BASES[0].x = -92; BASES[0].y = 0; BASES[1].x = 70; BASES[1].y = 0;
