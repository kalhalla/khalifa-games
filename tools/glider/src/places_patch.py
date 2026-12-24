# owned by the places agent: exact replacements inside createWorld / createStrips / ground code.
# rep(old, new, count=1) edits the page with an asserted match count; page() returns the current text
def apply(rep, page):
    # --- highland ground: hand-placed pads join the generator's own airfield flattening, so height, info,
    #     colours, mid/far rings, water, trees and scatter all follow from the one weight
    rep("function createHighlandGen(noise, seed) {", "function createHighlandGen(noise, seed, sites = null) {")
    rep("const hgen = isHigh ? createHighlandGen(noise, seed) : null;",
        "const sites = placeGround(opts.map || 'alpine', seed);     // hand-picked launch sites (places.js), null for every other seed\n  const hgen = isHigh ? createHighlandGen(noise, seed, sites) : null;")
    rep("  function afWeight(x, z) {\n", "  function afWeight(x, z) {\n    if (sites !== null) { const w = sites.weight(x, z); if (w > 0) { AF_cur = sites.cur; return w; } }\n")
    rep("    out.h = h; out.water = land ? 0 : 1; out.kind = kind;",
        "    out.mown = -1;\n    if (w > 0 && AF_cur.hw) {                       // a hand-placed pad: hill or beach right up to the runway, no lawn round it\n      rock *= 1 - w; wet *= 1 - w; if (AF_cur.sand) field *= 1 - w;\n      out.mown = sites.runway(AF_cur, x, z) ? 1 : AF_cur.sand ? 0 : 0.25 * w;\n    }\n    out.h = h; out.water = land ? 0 : 1; out.kind = kind;")
    rep("cliff: 0, mtn: 0, sea: 0, side: 1 };\n  }\n", "cliff: 0, mtn: 0, sea: 0, side: 1, mown: -1 };\n  }\n")
    rep("out[o + 6] = 255 * sstep(0.02, 0.9, c.airfield);", "out[o + 6] = 255 * (c.mown >= 0 ? c.mown : sstep(0.02, 0.9, c.airfield));")
    # --- trees: approach and departure fans, seen (forest byte) and solid (scatter lists)
    rep("      hlook.classify(hCell, wood, out, o);\n", "      hlook.classify(hCell, wood, out, o);\n      if (sites !== null && out[o + 5] > 0 && sites.fan(gx, gz, h)) out[o + 5] = 0;\n")
    rep("    out[o + 6] = h > 1 && treeMask ?", "    if (sites !== null && out[o + 5] > 0 && sites.fan(gx, gz, h)) out[o + 5] = 0;\n    out[o + 6] = h > 1 && treeMask ?")
    rep("      if (treeMask && treeMask(x, z)) { rng();", "      if ((treeMask && treeMask(x, z)) || (sites !== null && sites.fan(x, z, h))) { rng();")
    rep("|| (treeMask && treeMask(x0 + x, z0 + z))) continue;", "|| (treeMask && treeMask(x0 + x, z0 + z)) || (sites !== null && sites.fan(x0 + x, z0 + z, h))) continue;")
    rep("createHighlandScatter(THREE, hgen, opts.props, noise, seed) : null;", "createHighlandScatter(THREE, hgen, opts.props, noise, seed, sites) : null;")
    rep("function createHighlandScatter(THREE, gen, props, noise, seed) {", "function createHighlandScatter(THREE, gen, props, noise, seed, sites = null) {")
    rep("    if (!g || nv + g.n0 > CAP) return false;\n", "    if (!g || nv + g.n0 > CAP) return false;\n    if (sites !== null && blocks(name, x, z, y)) return false;      // out of a launch site's way (all draws made, nothing else moves)\n")
    rep("  let P, C, N, T, X, n, nv;                                    // write cursors for the chunk being built\n",
        "  let P, C, N, T, X, n, nv;                                    // write cursors for the chunk being built\n"
        "  let bx0 = 0, bz0 = 0;                                        // corner of that chunk\n"
        "  const blocks = (name, x, z, y) => SOLID_PROP[name] === 1 ? sites.weight(bx0 + x, bz0 + z) > 0 || sites.fan(bx0 + x, bz0 + z, y) : sites.weight(bx0 + x, bz0 + z) > 0.02;\n")
    rep("    const rng = mulberry32((Math.imul(ix, 40503)", "    bx0 = x0; bz0 = z0;\n    const rng = mulberry32((Math.imul(ix, 40503)")
    # --- water: depth and shoreline follow the levelled ground (alpine/coastal; highland already does)
    rep("wind: wind || { x: 8, z: 0 }, far, genH,", "wind: wind || { x: 8, z: 0 }, far, genH: sites !== null && !isHigh ? (x, z) => sites.level(x, z, genH(x, z)) : genH,")
    # --- runway surfaces: the kind rides on the width attribute (hundreds), so there is still one material and one program
    rep("aS[q] = a * L; aS[q + 1] = b * W; aS[q + 2] = L; aS[q + 3] = W;", "aS[q] = a * L; aS[q + 1] = b * W; aS[q + 2] = L; aS[q + 3] = W + surf * 100;")
    rep("    const L = s.len, W = s.wid;\n", "    const L = s.len, W = s.wid, at = typeof s.k === 'string' ? places.find(p => 'p:' + p.id === s.k) : null, surf = at ? PLACE_SURF[at.surface] || 0 : 0;\n")
    rep("L = vS.z * 0.5, W = vS.w * 0.5, fa = fwidth(a)", "sf = floor(vS.w / 100.0 + 0.001), L = vS.z * 0.5, W = (vS.w - sf * 100.0) * 0.5, fa = fwidth(a)")
    rep("/ 1920.0 * P.xz * 1.5, 0.0));\n    if (e < 0.35", "/ 1920.0 * P.xz * 1.5, sf < 0.5 ? 0.0 : sf + 2.0));\n    if (e < 0.35")
    rep("    c = mix(c, ${v3(0x9b8a5e)} * (0.7 + 0.6 * d.a), wear * 0.62);\n", """    c = mix(c, ${v3(0x9b8a5e)} * (0.7 + 0.6 * d.a), wear * 0.62);
    vec3 paint = vec3(0.62, 0.63, 0.58);
    if (sf > 0.5) {
      // wheel or ski tracks: a few long, wandering pairs, strongest where everyone touches down
      float b1 = b + 1.6 * sin(a * 0.021 + 1.0) + 2.0 * m1.a, tk = abs(abs(b1) - 1.1), t2 = abs(abs(b - 0.22 * W - 2.4 * sin(a * 0.016)) - 1.0);
      float track = max(bx1(tk, 0.28, fb), 0.7 * bx1(t2, 0.22, fb)) * smoothstep(-0.35, 0.10, m2.r + 0.5 * td);
      float q = 1.0 + 0.30 * m1.a + 0.28 * m2.g;
      if (sf < 1.5) {            // rolled gravel: pale fines on the crown, grass creeping in at the sides
        c = mix(${v3(0x8f897c)}, ${v3(0xa39b8a)}, smoothstep(W, 0.0, abs(b))) * q * mix(1.0, 0.45 + 1.1 * d.a, near) * (1.0 - 0.22 * track);
        c = mix(c, ${v3(0x6c7a49)}, 0.75 * smoothstep(W - 4.5, W - 0.5, abs(b) + 7.0 * (m2.a + 0.5 * m2.b)));
      } else if (sf < 2.5) {     // beach: raked and rolled while damp, so darker and flatter than the sand around it
        c = ${v3(0xb8a680)} * q * mix(1.0, 0.75 + 0.5 * d.a, near) * (1.0 - 0.30 * track);
        c *= 1.0 - 0.20 * smoothstep(0.02, 0.30, m2.b + 0.5 * m1.a);
      } else {                   // piste-bashed snow: greyer than fresh, ribbed along its length
        c = vec3(0.40, 0.47, 0.57) * (1.0 + 0.12 * m1.a + 0.12 * m2.g) * (1.0 - 0.16 * track);
        c *= 1.0 + 0.10 * sin(b * 12.566) * smoothstep(0.30, 0.10, fb);
        c *= 0.94 + 0.06 * k;
        paint = ${v3(0xa82a10)};
      }
      wear *= 0.35;
    }
""")
    rep("    gAlb = mix(c, vec3(0.62, 0.63, 0.58), w);\n    gVeg = 1.0 - w;", "    gAlb = mix(c, paint, w);\n    gVeg = sf > 0.5 ? 0.0 : 1.0 - w;")
    # --- no lighthouse on a levelled pad
    rep("        if (h < 30) continue;                                        // summits only\n", "        if (h < 30 || (sites !== null && sites.weight(x, z) > 0)) continue;   // summits only, never on a launch site\n")
    # --- thermals start above the grass: over a hand-placed pad the last 40 m calm down, so the strip can be landed on
    rep("    setTreeMask(fn) { treeMask = fn; }, setPads(fn)", "    stillAir: sites === null ? null : p => sites.still(p.x + originX, p.y, p.z + originZ),\n    setTreeMask(fn) { treeMask = fn; }, setPads(fn)")
    rep("      vy += th.strength * falloff * ceiling;\n    }\n", "      vy += th.strength * falloff * ceiling;\n    }\n    if (vy > 0 && world.stillAir) vy *= world.stillAir(p);\n")
