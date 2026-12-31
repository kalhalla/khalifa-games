// The fields were drawn for a 285 x 160 plot. This stretches them by half each way (2.25 times the ground).
// Everything close to a Keystone keeps its place beside it, so bases build as before; the ground between spreads out,
// and `more` fills it with ore, ridges and ruins of its own. Coordinates in `more` are final ones, and are mirrored.
var GROWN = 1.5;
F.W = 430;
F.H = 240;
var MORE = {
  basin: {
    note: 'Wide open plain. Whoever sees first shoots first.',
    rocks: [[-104, 92, 9, 12], [-93, 101, 7, 9], [-36, -92, 9, 12], [-24, -98, 6.5, 8], [-128, -96, 8, 10], [-62, 14, 5, 7], [-150, 84, 6, 8], [-14, 34, 5, 7], [-96, -30, 5.5, 8], [-20, 104, 7, 9]],
    ore: [[-128, 78, 10, 2800], [-66, -84, 10, 3000], [-46, 28, 8, 2400]],
    craters: [[-120, 40, 8], [-30, 64, 9], [-88, -62, 7], [-150, -60, 6], [-52, -40, 5], [-10, -100, 7]],
    build: [['shack', -110, 60, 40], ['pump', -84, 64, 10], ['turbine', -112, -62, 0], ['relic', -76, -62, 130], ['wall', -58, -20, 70], ['shack', -40, 88, 300], ['statue', -132, 20, 0], ['pipe', -50, 58, 25]],
  },
  narrows: {
    note: 'A wall of rock with three ways through. Hold one, watch the others.',
    rocks: [[-108, 78, 9, 13], [-97, 88, 7, 10], [-84, 8, 6, 9], [-60, -84, 7, 11], [-118, -34, 6, 9], [-128, 96, 8, 12], [-20, 84, 7, 11], [-32, 90, 6, 9]],
    ore: [[-120, 58, 10, 2800], [-104, -80, 10, 3000], [-62, 34, 8, 2200]],
    craters: [[-100, 40, 7], [-88, -52, 6], [-50, 74, 6], [-140, -60, 6]],
    build: [['shack', -104, 40, 120], ['turbine', -86, -30, 0], ['relic', -68, 80, 60], ['pump', -126, -70, 0], ['wall', -100, 10, 100], ['statue', -128, 34, 0]],
  },
  works: {
    note: 'A dead colony. Short sight lines, long arguments.',
    rocks: [[-104, 28, 6, 7], [-116, 88, 8, 9], [-100, -84, 7, 9], [-60, 98, 7, 8], [-134, -92, 7, 8]],
    ore: [[-124, 70, 10, 2800], [-66, -92, 10, 3000], [-92, -46, 8, 2200]],
    craters: [[-110, -24, 6], [-70, 70, 6], [-140, 44, 5], [-34, 104, 6]],
    build: [['block', -84, 40, 90], ['house', -98, 52, 30], ['court', -56, 32, 0], ['shack', -76, 18, 10], ['hall', -20, -82, 90], ['house', -46, -96, 60], ['market', -64, -50, 20], ['stack', -80, 2, 90], ['house', -14, 84, 120], ['shack', -88, -66, 0], ['spire', -112, -62, 0], ['statue', -72, -22, 0], ['wall', -58, 58, 150], ['house', -88, -20, 45]],
  },
};
for (let m of MAPS) {
  let q = MORE[m.id],
    old = m.hq.map((h) => h.slice()),
    hq = old.map(([x, y]) => [x * GROWN, y * GROWN]),
    // t is 0 beside a Keystone and 1 out in the field
    at = (x, y) => {
      let i = x < 0 ? 0 : 1,
        t = min((max(0, Math.hypot(x - old[i][0], y - old[i][1]) - 46)) / 42, 1);
      t = t * t * (3 - 2 * t);
      return [(hq[i][0] + x - old[i][0]) * (1 - t) + x * GROWN * t, (hq[i][1] + y - old[i][1]) * (1 - t) + y * GROWN * t, t];
    },
    go = (x, y) => at(x, y).slice(0, 2);
  m.rocks = m.rocks.map(([x, y, r, h]) => {
    let [a, b, t] = at(x, y);
    return [a, b, r * (1 + 0.42 * t), h == null ? h : h * (1 + 0.22 * t)];
  });
  m.ore = m.ore.map(([x, y, r, n]) => {
    let [a, b, t] = at(x, y);
    return [a, b, r * (1 + 0.15 * t), n * (1 + 0.4 * t)];
  });
  m.craters = m.craters.map(([x, y, r]) => [...go(x, y), r * 1.2]);
  m.roads = m.roads.map((R) => R.map(([x, y]) => (Math.abs(x) > 160 ? [x * GROWN, y * GROWN] : go(x, y))));
  m.roadW = m.roadW.map((w) => w * 1.12);
  m.channels = m.channels.map((c) => ({ w: c.w * 1.3, p: c.p.map(([x, y]) => [x * GROWN, y * GROWN]) }));
  m.build = m.build.map(([k, x, y, rot]) => [k, ...go(x, y), rot]);
  m.hq = hq;
  m.rocks.push(...turn(q.rocks));
  m.ore.push(...turn(q.ore));
  m.craters.push(...turn(q.craters));
  m.build.push(...both(q.build));
  m.note = q.note;
}
BASES[0].x = -168;
BASES[1].x = 168;
