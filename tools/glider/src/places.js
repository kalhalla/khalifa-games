// ---------- launch sites: hand-picked places in the three free-flight worlds (seed 7) ----------
// Generation-space x/z of the strip CENTRE; heading as everywhere else (0 = +Z, the way you fly).
// The ground is levelled to h under the runway and `apron` metres either side, blending over 60 m.
// { id, name, blurb, method: 'catapult'|'tow'|'winch', x, z, h, heading, len, wid, apron, style, surface }
// surface: 'grass' (default) | 'gravel' | 'sand' | 'snow'.  A highland entry with `k` points at an
// airfield the generator already planned. Every number is checked by work/places/check.mjs.
const PLACES = {
  alpine: [
    { id: 'varnegg', name: 'Varnegg Shoulder', blurb: 'snow ledge 150 m above the lake', method: 'catapult', x: -637, z: 202, h: 154, heading: 0.62, len: 180, wid: 28, apron: 18, style: 'alpine', surface: 'snow' },
    { id: 'ellenau', name: 'Ellenau Meadow', blurb: 'river meadow under the big walls', method: 'tow', x: 25, z: 3047, h: 26, heading: 0.14, len: 260, wid: 28, apron: 16, style: 'alpine' },
    { id: 'gruvenhorn', name: 'Gruvenhorn Ledge', blurb: 'high snow, and nothing below your feet', method: 'catapult', x: -594, z: 5796, h: 170, heading: 0.81, len: 180, wid: 28, apron: 18, style: 'alpine', surface: 'snow' },
    { id: 'tiefmatt', name: 'Tiefmatt Gravel', blurb: 'gravel terrace at the head of the lake', method: 'tow', x: -20, z: 9652, h: 28, heading: -0.09, len: 270, wid: 30, apron: 24, style: 'alpine', surface: 'gravel' },
  ],
  coastal: [
    { id: 'skarfa', name: 'Skarfa Head', blurb: 'off the clifftop and out over the sea', method: 'catapult', x: 354, z: 751, h: 37.7, heading: -0.06, len: 200, wid: 32, apron: 28, style: 'coastal' },
    { id: 'vorran', name: 'Isle of Vorran', blurb: 'island aerodrome, sea at both ends', method: 'tow', x: -316, z: 3029, h: 28.8, heading: -0.38, len: 280, wid: 34, apron: 34, style: 'coastal' },
    { id: 'longholm', name: 'Lang Skerrow', blurb: 'shell-gravel strip on a long thin island', method: 'tow', x: -378, z: 5903, h: 29.5, heading: 0.05, len: 280, wid: 34, apron: 34, style: 'coastal', surface: 'gravel' },
    { id: 'ronsgarth', name: 'Ronsgarth Cliff', blurb: 'rim of a great horseshoe bay', method: 'catapult', x: -456, z: 9013, h: 39.7, heading: -0.47, len: 200, wid: 32, apron: 26, style: 'coastal' },
  ],
  highland: [
    { id: 'corvie', k: 0, name: 'Strath Corvie', blurb: 'winch to 190 m beside the river', method: 'winch' },
    { id: 'sorran', name: 'Sorran Sands', blurb: 'tow off the beach at low tide', method: 'tow', x: -895, z: 2280, h: 2.7, heading: -0.2, len: 270, wid: 30, apron: 18, style: 'highland', surface: 'sand' },
    { id: 'skarnish', name: 'Skarnish Point', blurb: 'hundred-metre sea cliff, straight off it', method: 'catapult', x: -759, z: 3520, h: 100, heading: -0.32, len: 200, wid: 30, apron: 26, style: 'highland' },
    { id: 'balnaferrin', k: 2, name: 'Balnaferrin', blurb: 'quiet grass between loch and hill', method: 'tow' },
    { id: 'vane', name: 'Bealach Vane', blurb: 'mountain shoulder high above the loch', method: 'catapult', x: 591, z: 9200, h: 170.7, heading: -1.43, len: 200, wid: 30, apron: 24, style: 'highland', surface: 'gravel' },
  ],
};
// The hand-placed sites a world has to make room for, or null (school, daily, any other seed).
// One evaluation for everyone who asks about the ground: world, water, trees, highland generator.
const PLACE_SURF = { grass: 0, gravel: 1, sand: 2, snow: 3 };
function placeGround(map, seed) {
  const list = seed === 7 && PLACES[map] ? PLACES[map].filter(p => p.k === undefined).map(p => ({ h: p.h, sand: p.surface === 'sand' ? 1 : 0, tow: p.method !== 'catapult', x: p.x, z: p.z, len: p.len, wid: p.wid, sin: Math.sin(p.heading), cos: Math.cos(p.heading), hl: p.len / 2 + 8, hw: p.wid / 2 + (p.apron || 34), reach: p.len / 2 + 700 })) : [];
  if (!list.length) return null;
  let farZ = NaN;
  const G = {
    cur: null,                                       // the site weight() last found
    // levelling weight at a point: 1 on the pad, 0 from 60 m outside it (the same blend as strips.pad)
    weight(x, z) {
      if (z === farZ) return 0;                      // rows of a chunk share z, and most rows are nowhere near a site
      let near = false;
      for (let i = 0; i < list.length; i++) {
        const p = list[i], rz = z - p.z; if (rz > 260 || rz < -260) continue;
        near = true;
        const rx = x - p.x; if (rx > 260 || rx < -260) continue;
        const u = Math.abs(rx * p.sin + rz * p.cos) - p.hl, w = Math.abs(rx * p.cos - rz * p.sin) - p.hw;
        const d = u > 0 ? (w > 0 ? Math.sqrt(u * u + w * w) : u) : w > 0 ? w : 0;
        if (d < 60) { G.cur = p; const t = d / 60; return 1 - t * t * (3 - 2 * t); }
      }
      if (!near) farZ = z;
      return 0;
    },
    runway(p, x, z) { const rx = x - p.x, rz = z - p.z; return Math.abs(rx * p.sin + rz * p.cos) < p.len / 2 + 3 && Math.abs(rx * p.cos - rz * p.sin) < p.wid / 2 + 3; },
    level(x, z, h) { const w = G.weight(x, z); return w > 0 ? h + (G.cur.h - h) * w : h; },
    // share of a thermal's lift felt at height y: none on the ground at a site, all of it from 45 m up
    still(x, y, z) { const w = G.weight(x, z); if (w === 0) return 1; const t = Math.max(0, Math.min(1, (y - G.cur.h - 6) / 39)); return 1 - w * (1 - t * t * (3 - 2 * t)); },
    // would a tree rooted at height h stand in the way? Approach and departure fans, 700 m each.
    fan(x, z, h) {
      for (let i = 0; i < list.length; i++) {
        const p = list[i], rz = z - p.z; if (rz > p.reach || rz < -p.reach) continue;
        const rx = x - p.x, u = rx * p.sin + rz * p.cos, d = Math.abs(u) - p.len / 2;
        if (d > 700) continue;
        const w = Math.abs(rx * p.cos - rz * p.sin);
        if (d <= 0) { if (w < p.hw + 6) return true; continue; }
        if (w > p.wid / 2 + 10 + d * 0.12) continue;
        const free = u < 0 ? d / 12 : p.tow ? Math.max(0, d + p.len - 230) / 12 : -Math.min(22, d * 0.16);
        if (h + 17 > p.h + free - 2) return true;       // 17 m: the tallest thing that grows here
      }
      return false;
    },
  };
  return G;
}
