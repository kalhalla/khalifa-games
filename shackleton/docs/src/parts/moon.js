  // ============================================================
  // OUTER TERRAIN — heightfielded plain covered with hundreds of
  // procedural craters of varied size and depth. Three zones:
  //   r=25 .. r=180   heightfielded, populated with craters
  //   r=180 .. r=350  flat far ring, fills the horizon
  // The crater field is generated deterministically (rng-seeded)
  // so the layout is reproducible. outerHeight(x,z) is the
  // single source of truth for terrain elevation outside the
  // main crater — getGroundY queries it, boulders sit on it,
  // the heightfield mesh's vertices sample it.
  // ============================================================
  const OUTER_INNER_R = 240.0;   // matches CRATER_RIM exactly — meshes share boundary
  const OUTER_FIELD_R = 320.0;
  const OUTER_FAR_R   = 400.0;

  // ============================================================
  // INNER/RIM SHARED CONFIG
  // These values describe the inner-mesh's outermost ring AND the
  // outer-mesh's innermost ring. They MUST match because the two
  // meshes share their boundary vertices. Hoisted here so
  // buildOuterTerrain (defined below) can read them — it executes
  // at module init before the inner-mesh code runs.
  // ============================================================
  const INNER_SEGS = 384;        // angular segments — both meshes use this at the boundary (v0.26.0: was 192)

  // Rim height profile at a given angle. The sum of three angular
  // frequencies gives a silhouette with broad asymmetry (low freq),
  // shoulder-scale peaks (mid), and sharp tips against the sky
  // (high). Same function used by both inner-mesh's rim ring and
  // outer-mesh's ring 0 — guarantees seam continuity.
  function rimHeight(angle) {
    return Math.sin(angle * 3.0  + 0.4) * 4.0
         + Math.sin(angle * 7.3  + 1.1) * 2.5
         + Math.sin(angle * 17.0 - 2.4) * 1.5
         + Math.sin(angle * 31.0 + 0.8) * 0.8;
  }

  // Deterministic crater field beyond the rim. Sizes biased small
  // with a long tail of large impacts. Depths are 9–22% of radius,
  // varying by crater so fresh-vs-eroded reads differently. Fewer
  // than the old field because the player is now confined inside
  // the rim — these craters are horizon dressing, not a place to
  // walk through.
  const OUTER_CRATERS = [];
  for (let i = 0; i < 120; i++) {
    const a = rng(i + 9000) * Math.PI * 2;
    const dist = OUTER_INNER_R + 8 + rng(i + 9100) * (OUTER_FIELD_R - OUTER_INNER_R - 16);
    const sizeRoll = rng(i + 9200);
    let r;
    if (sizeRoll < 0.55)      r = 0.8 + sizeRoll * 5.5;                 // 55% small  (0.8–4.2 m)
    else if (sizeRoll < 0.85) r = 4.2 + (sizeRoll - 0.55) * 18;          // 30% medium (4.2–9.6 m)
    else if (sizeRoll < 0.97) r = 9.6 + (sizeRoll - 0.85) * 75;          // 12% large  (9.6–18.6 m)
    else                      r = 18.6 + (sizeRoll - 0.97) * 220;        //  3% huge   (18.6–25.2 m)
    const dr = 0.09 + rng(i + 9300) * 0.13;
    const d = r * dr;
    OUTER_CRATERS.push({
      x: Math.cos(a) * dist,
      z: Math.sin(a) * dist,
      r,
      d,
      rim: 0.14 + rng(i + 9400) * 0.10,    // rim raise factor (×depth)
    });
  }

  // Single-crater contribution at horizontal distance d from the
  // crater centre. Inside r: parabolic bowl. r..1.18r: small rim
  // raise (a soft positive bump). Beyond: zero contribution.
  function craterContrib(d, c) {
    if (d >= c.r * 1.18) return 0;
    if (d <= c.r) {
      const t = d / c.r;
      return -c.d * (1 - t * t);
    }
    const rt = (d - c.r) / (c.r * 0.18);
    return c.d * c.rim * (1 - rt) * (1 - rt);
  }

  // Terrain height outside the main crater, at world (x, z).
  // Sums all crater contributions + low-frequency rolling noise.
  // Tapers smoothly to 0 inside r=OUTER_INNER_R+1 and outside
  // r=OUTER_FIELD_R−10 so the mesh boundaries blend cleanly.
  function outerHeight(x, z) {
    const r = Math.hypot(x, z);
    if (r >= OUTER_FIELD_R || r <= OUTER_INNER_R - 0.5) return 0;
    let h = 0;
    // Gentle rolling baseline — large slow swells, sub-metre amp
    h += Math.sin(x * 0.041 + z * 0.033 + 0.7) * 0.20;
    h += Math.sin(x * 0.073 - z * 0.061 + 1.9) * 0.13;
    h += Math.sin(x * 0.118 + z * 0.097 + 3.1) * 0.08;
    // Crater contributions — bbox-filtered for speed
    for (let i = 0; i < OUTER_CRATERS.length; i++) {
      const c = OUTER_CRATERS[i];
      const dx = x - c.x;
      if (Math.abs(dx) > c.r * 1.18) continue;
      const dz = z - c.z;
      if (Math.abs(dz) > c.r * 1.18) continue;
      const d = Math.sqrt(dx * dx + dz * dz);
      h += craterContrib(d, c);
    }
    // Edge tapers — soft vanish toward both boundaries so the
    // heightfield mesh seats flush against the crater rim and
    // the flat far ring without a step.
    const innerTaper = Math.min(1, (r - OUTER_INNER_R) / 1.5);
    const outerTaper = Math.min(1, (OUTER_FIELD_R - r) / 10);
    return h * Math.max(0, Math.min(innerTaper, outerTaper));
  }

  // Heightfielded outer mesh — concentric polar grid with the
  // radial distribution biased toward the inner edge so detail
  // resolution scales with how close the player can get.
  //
  // SEGMENT COUNT: must equal INNER_SEGS so the outer mesh's
  // innermost ring shares vertex angles with the inner mesh's
  // outermost ring. Combined with OUTER_INNER_R == CRATER_RIM and
  // ring-0 Y from rimHeight, this gives a zero-seam join.
  function buildOuterTerrain() {
    const SEGS = INNER_SEGS;     // matches inner mesh exactly
    const RINGS = 34;            // v0.26.0: was 64 at half the segments; same triangle count
    const positions = [];
    const indices = [];
    for (let ring = 0; ring <= RINGS; ring++) {
      const rt = ring / RINGS;
      // Quadratic bias: more rings near OUTER_INNER_R
      const r = OUTER_INNER_R + (OUTER_FIELD_R - OUTER_INNER_R) * (rt * 0.45 + rt * rt * 0.55);
      for (let i = 0; i < SEGS; i++) {
        const a = (i / SEGS) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        // Ring 0 sits exactly on the rim. Use rimHeight(angle) so
        // each vertex matches the inner mesh's corresponding rim
        // vertex bit-for-bit. Beyond ring 0, normal outerHeight.
        const y = (ring === 0) ? rimHeight(a) : outerHeight(x, z);
        positions.push(x, y, z);
      }
    }
    for (let ring = 0; ring < RINGS; ring++) {
      for (let i = 0; i < SEGS; i++) {
        const a = ring * SEGS + i;
        const b = ring * SEGS + ((i + 1) % SEGS);
        const c = (ring + 1) * SEGS + i;
        const d = (ring + 1) * SEGS + ((i + 1) % SEGS);
        // Wind so computeVertexNormals produces +Y face normals
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  // v0.26.0: where the rim dips, the first ring stands up behind it like a
  // kerb. Give it the wall's tone and a leaning normal so it reads as the
  // top of the same slope, then ease into open ground over a few rings.
  const mn_wallMat = mn_dustMat('wall', { MN_WALL: '' });
  mn_wallMat.side = THREE.DoubleSide;        // back-face visible during exit/entry near rim
  const mn_outerGeo = (function () {
    const g = buildOuterTerrain(), P = g.attributes.position, N = g.attributes.normal, n = P.count, col = new Float32Array(n * 3), surf = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const ring = Math.floor(i / INNER_SEGS), k = Math.max(0, 1 - ring / 4), x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z);
      if (k > 0) { const a = -0.45 * k, nx = x / r * a + N.getX(i) * (1 - k), ny = N.getY(i) * (1 - k) + k, nz = z / r * a + N.getZ(i) * (1 - k), l = Math.hypot(nx, ny, nz); N.setXYZ(i, nx / l, ny / l, nz / l); }
      const v = 0.90 - 0.31 * k; col[i * 3] = v; col[i * 3 + 1] = v * 0.995; col[i * 3 + 2] = v * 0.99; surf[i * 2 + 1] = 0.4; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('surf', new THREE.BufferAttribute(surf, 2)); return g;
  })();
  const outerSurface = new THREE.Mesh(mn_outerGeo, mn_wallMat);
  outerSurface.receiveShadow = true;
  outerSurface.castShadow = false;
  root.add(outerSurface);

  // Flat far ring — fills the horizon beyond the heightfield so
  // the player sees ground continuing to the moonscape edge.
  const outerFarRing = new THREE.Mesh(
    new THREE.RingGeometry(OUTER_FIELD_R, OUTER_FAR_R, 96, 1),
    regolith
  );
  outerFarRing.rotation.x = -Math.PI / 2;
  outerFarRing.position.y = 0.005;
  outerFarRing.receiveShadow = true;
  root.add(outerFarRing);

  // ============================================================
  // CRATER — the world. Scaled to fill the playable envelope: rim
  // at r=240m sits just inside the shadow camera (±260m) and the
  // soft fence (FLYER_MAX_RADIUS=250). Floor at r=200m gives a 40m
  // wall transition zone. Depth 35m matches a wide-and-shallow
  // simple lunar crater (real diameter:depth is 7..15:1; we are at
  // 480:35 ≈ 14:1 which is geologically plausible and visually
  // generous). The whole game lives inside this bowl. There is no
  // exterior, no second scene; the rim is the threshold and the
  // ending. The earlier 25.6m hand-tuned crater was a level; this
  // one is a place.
  // ============================================================
  const CRATER_FLOOR = 200;
  const CRATER_RIM = 240;
  const CRATER_DEPTH = 35.0;

  // ============================================================
  // INNER SURFACE — single heightfield mesh covering r=0..CRATER_RIM.
  // Replaces the old floor-disk + cone-wall pair. Geometry:
  //
  //   r=0..CRATER_FLOOR       : floor zone, low-amplitude noise
  //   CRATER_FLOOR..CRATER_RIM: rim transition, smoothstep slope
  //                              from floor up to rim height
  //
  // The wall is now real geometry, dense vertex spacing in the
  // transition zone so the steep slope reads cleanly. Per-vertex
  // angular noise on the rim gives an irregular silhouette.
  // ============================================================
  // FACETED FLOOR TUNING — the floor undulation drives both the
  // rendered mesh and getGroundY physics (single floorHeight source),
  // so these numbers are always self-consistent. Raised from 0.03m
  // (visually flat) to metre-scale so the flat-shaded mesh reads as
  // faceted low-poly terrain, per reference images. Frequencies are
  // kept LOW (longest wavelength ~140m, shortest ~33m) so no
  // component aliases against the ~8m floor-ring vertex spacing.
  // Safe to tune from screenshots: AMP is the single knob for
  // "how lumpy"; pull it toward 0.6 if objects with hardcoded Y
  // heights start floating or sinking.
  const FLOOR_NOISE_AMP   = 0.6;    // metres, primary component (v0.7.1: 1.1 → 0.6, MASCON detail adds the rest)
  const FLOOR_FREQ_A      = 0.045;  // rad/m — broad rolling swells (~140m)
  const FLOOR_FREQ_B      = 0.11;   // rad/m — mid detail (~57m)
  const FLOOR_FREQ_C      = 0.19;   // rad/m — fine facets (~33m)
  const FLOOR_EDGE_TAPER  = 40.0;
  const WALL_RIM_NOISE    = 6.0;    // rim radial jitter amplitude (m)
  const WALL_HEIGHT_NOISE = 4.5;    // mid-wall vertical jitter amplitude (m)

  // Surface elevation on the floor of the crater, relative to the
  // crater floor datum (y = -CRATER_DEPTH world). Returns 0 at the
  // floor edge (r >= CRATER_FLOOR) and small noise elsewhere.
  // Tapered near the edge so the floor seats flush against the
  // wall transition without a visible step.
  // ── LUNAR FLOOR DETAIL (v0.7.1) — MASCON's generator ──
  // Real crater geometry (bowl, raised rim, ejecta; fresh / mature /
  // degraded), rock fields, settled dust patches and albedo, from the
  // shared lunar-terrain.js. Shackleton-specific settings: no maria
  // (south-polar highlands), no map-edge craters (they'd land in the
  // walls), broad rolling ground scaled down (the floor keeps its own
  // swells), hand-placed landmark craters clear of every work site.
  const LUNAR_FLOOR_OPTS = {
    seed: 0, size: 408, cacheRes: 408, cacheBound: 204,
    pad: { radius: 0, blend: 1 },          // Shackleton applies its own pads below
    maria: [], rim: [], backdrop: false, baseScale: 0.35,
    landmarks: [[95, -60, 22, 'mature'], [-120, -70, 16, 'fresh'], [60, 120, 26, 'degraded'], [135, 55, 12, 'fresh']],
    craters: [
      { count: 22,  spread: 390, clear: 0, rMin: 5,   rMax: 16,  fresh: 0.22, mature: 0.43 },
      { count: 90,  spread: 395, clear: 0, rMin: 1.6, rMax: 5.2, fresh: 0.25, mature: 0.40 },
      { count: 160, spread: 395, clear: 0, rMin: 0.7, rMax: 1.7, fresh: 0.12, mature: 0.38 },
    ],
    dust: { first: null, count: 14, rMin: 20, rMax: 180, sizeMin: 8, sizeMax: 24 },
  };
  const lunarFloor = window.ShackletonLunar.createHeightfield(LUNAR_FLOOR_OPTS);
  // Level work sites: noise AND craters fade to zero inside r, back to
  // full over `blend`. Literal coordinates — the peak/ice constants are
  // declared further down the file (TDZ at mesh-build time).
  const FLOOR_PADS = [
    { x: 8,   z: -2, r: 30, blend: 20 },     // wreck / wake site / Flyer / refill panel (the v0.4 apron)
    { x: -75, z: 80, r: 10, blend: 10 },     // ice pocket (ICE_POCKET)
    { x: -60, z: 30, r: 14, blend: 8 },      // central peak foot (PEAK_CENTER, bounding r 11 + 3)
  ];
  function floorPadMask(x, z) {
    let m = 1;
    for (const p of FLOOR_PADS) {
      const d = Math.hypot(x - p.x, z - p.z);
      m = Math.min(m, d < p.r ? 0 : Math.min(1, (d - p.r) / p.blend));
    }
    return m * m * (3 - 2 * m);
  }

  function floorHeight(x, z) {
    const r = Math.hypot(x, z);
    if (r >= CRATER_FLOOR) return 0;
    const tEdge = Math.min(1, (CRATER_FLOOR - r) / FLOOR_EDGE_TAPER);
    const noise =
      Math.sin(x * FLOOR_FREQ_A + z * FLOOR_FREQ_A * 1.31 + 1.10) * FLOOR_NOISE_AMP +
      Math.sin(x * FLOOR_FREQ_B - z * FLOOR_FREQ_B * 0.73 + 2.30) * FLOOR_NOISE_AMP * 0.5 +
      Math.sin(x * FLOOR_FREQ_C + z * FLOOR_FREQ_C * 0.87 + 0.70) * FLOOR_NOISE_AMP * 0.25;
    // Flatten a working apron around the wreck / wake site / rebuild
    // area so the opening, refill panel, and Flyer assembly sit on
    // near-level ground regardless of AMP tuning. Radius 30m around
    // the wreck at (8,-2); smooth ramp out over a further 20m.
    // (v0.7.1: the wreck apron is now FLOOR_PADS[0]; same 30m + 20m ramp.)
    return (noise + lunarFloor.heightAt(x, z)) * tEdge * floorPadMask(x, z) + wreckImprint(x, z);
  }
  // v0.18.1: the toppled hull pressed into the regolith. Pushed-up
  // berms along both flanks (crest ~4.6 m off the hull axis, just
  // outside where the hull meets the ground), a ploughed mound ahead of
  // the nose, a dip under the hull, and a cleared, level patch in front
  // of the hatch so the doorway sits at ground level. Hull axis: z = -2,
  // tail x ≈ 8, nose tip x ≈ 45 (STARSHIP_X / WRECK_SCALE are declared later).
  function wreckImprint(x, z) {
    if (/[?&]oldwreck\b/.test(location.search)) return 0;
    const d = Math.abs(z + 2), ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const along = ss(5, 10, x) * (1 - ss(41, 46, x));
    const wob = 1 + 0.25 * Math.sin(x * 0.9 + (z > -2 ? 0 : 2)) + 0.15 * Math.sin(x * 2.3 + 1);
    let h = along * 0.8 * wob * Math.exp(-Math.pow((d - 4.7) / 1.5, 2));
    h -= along * 0.35 * (1 - ss(2.5, 3.8, d));                      // dip under the hull
    h += 1.0 * Math.exp(-(Math.pow((x - 47.5) / 2.6, 2) + Math.pow(d / 3.6, 2)));   // ploughed mound at the nose
    // cleared in front of the hatch (world x ≈ 20.5–23.6 on the +z flank)
    if (z > -2) h *= 1 - ss(0, 1, 1 - Math.abs(x - 22) / 3.6) * (1 - ss(6.5, 8.5, d));
    return h;
  }

  const craterContents = new THREE.Group();
  craterContents.position.y = -CRATER_DEPTH;
  root.add(craterContents);

  // ============================================================
  // INNER SURFACE — geometry
  //
  // Single polar heightfield from r=0 to r=CRATER_RIM, replacing
  // the old floor disk + cone wall pair. 192 angular segments
  // matching the outer mesh's inner ring at the boundary so the
  // two meshes share their rim vertices exactly (zero seam).
  //
  // Ring distribution is deliberately non-uniform: sparse rings
  // through the floor zone (where the surface is nearly flat),
  // dense rings through the rim transition (where slope is steep
  // and detail matters). About 30 rings × 192 segments = ~12,000
  // triangles total.
  //
  // Vertex Y at radius r:
  //
  //   r <= CRATER_FLOOR     :  -CRATER_DEPTH + floorHeight(x, z)
  //   CRATER_FLOOR < r < CRATER_RIM :
  //     smoothstep slope between floor edge and rim, with
  //     per-vertex angular noise for irregular wall texture
  //   r == CRATER_RIM       :  rimHeight(angle), tiny noise
  //                            for irregular silhouette against sky
  // ============================================================
  // Polar heightfield mesh covering r=0..CRATER_RIM. Replaces the
  // old floor disk + cone wall pair. INNER_SEGS and rimHeight are
  // declared near the top of the file (hoisted so the outer mesh
  // can reference them at construction time). Wall ring count is
  // local to this block — only the rim ring needs cross-mesh sync.
  const INNER_FLOOR_RINGS = 3;   // v0.7.1: wall-foot collar only (r = FLOOR-6 .. FLOOR)
  const INNER_WALL_RINGS = 40;   // dense rings through wall transition

  // Wall surface elevation in the rim transition zone.
  // r in [CRATER_FLOOR..CRATER_RIM], angle in [0..2π).
  // Returns the world Y at that point.
  function wallY(r, angle) {
    const t = (r - CRATER_FLOOR) / (CRATER_RIM - CRATER_FLOOR);   // 0 at floor edge, 1 at rim
    // Smoothstep gives a curve that's flat at both ends and
    // steep in the middle — reads as natural wall slope rather
    // than a straight cone.
    const tSmooth = t * t * (3 - 2 * t);
    const baseY = -CRATER_DEPTH + (CRATER_DEPTH + rimHeight(angle)) * tSmooth;
    // Per-vertex vertical noise — bumps the wall surface in/out
    // for a weathered look. Noise modulated by t*(1-t) so it
    // tapers to zero at the floor and rim, keeping the seam clean.
    const noiseGate = t * (1 - t) * 4;   // peaks at t=0.5
    const wn =
      Math.sin(angle * 19.0 + r * 0.7) * 0.5 +
      Math.sin(angle * 31.0 - r * 1.3) * 0.3;
    return baseY + wn * WALL_HEIGHT_NOISE * noiseGate;
  }

  // Wall radial jitter: pulls each wall vertex in/out radially by
  // a small amount, on top of its base radius. This is what makes
  // the wall not look like a perfect circle when seen from above.
  function wallRJitter(angle, t) {
    const noiseGate = t * (1 - t) * 4;
    return (Math.sin(angle * 23.0 + 0.5) * 0.6 + Math.sin(angle * 11.0 - 1.2) * 0.4)
         * WALL_RIM_NOISE * noiseGate;
  }

  // ── WALL SHADING (v0.26.0) ── the geometry stays on wallY(), which is
  // what he walks and lands on. Its ripples used to be lit facet by facet
  // and read as folded paper. The normals now come from a calmer version
  // of the same slope: a quarter of the ripple, plus broad spurs and
  // gullies, slides and a few broken ledges. Light sees dust; boots see wallY.
  const mn_h2 = (x, z) => { const H = lunarFloor.hash, i = Math.floor(x), j = Math.floor(z); let f = x - i, g = z - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    const a = H(i + 900, j + 900), b = H(i + 901, j + 900), c = H(i + 900, j + 901), d = H(i + 901, j + 901); return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g; };
  const mn_wrap = (a, n, k) => { const g = ((a / (Math.PI * 2)) % 1 + 1) % 1 * n, i = Math.floor(g), H = lunarFloor.hash; let f = g - i; f = f * f * (3 - 2 * f);
    const p = H(i + 50, k + 700), q = H((i + 1) % n + 50, k + 700); return p + (q - p) * f; };          // 1D noise round the rim, closes on itself
  // how much bare rock shows at a point on the wall, 0…1
  function mn_outcrop(r, a) {
    const t = (r - CRATER_FLOOR) / (CRATER_RIM - CRATER_FLOOR); if (t < 0.3 || t > 0.985) return 0;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, band = Math.exp(-Math.pow((t - (0.72 + 0.16 * (mn_wrap(a, 26, 1) - 0.5))) / 0.11, 2)) + 0.55 * Math.exp(-Math.pow((t - 0.93) / 0.05, 2));
    const k = (mn_h2(x / 17, z / 17) * 0.65 + mn_h2(x / 6, z / 6) * 0.35) * 0.75 + band * 0.27 - 0.57;
    return Math.max(0, Math.min(1, k * 7));
  }
  // v0.27.0: round 1 cut gullies and dust slides that were functions of
  // bearing alone, so each ran dead straight from foot to rim: curtains.
  // Everything on the slope is now a function of place on the slope
  // (mn_slope: distance along the ground, same stretch as the shader's),
  // so nothing lines up with the fall line.
  const mn_slope = (r, a) => { const t = Math.max(0, Math.min(1, (r - CRATER_FLOOR) / (CRATER_RIM - CRATER_FLOOR))), q = r + 24.5 * t * t * (3 - 2 * t); return [Math.cos(a) * q, Math.sin(a) * q]; };
  const mn_wallPits = (() => { const R = mn_dice(3301), S = Array.from({ length: 64 }, () => []);
    for (let i = 0; i < 80; i++) { const a = R() * 6.28318, rr = 208 + 50 * R(), k = R(), c = [Math.cos(a) * rr, Math.sin(a) * rr, 4.2 + 9 * k * k * k, 0.10 + 0.14 * R(), R()];
      const w = Math.ceil(c[2] * 1.7 / 20), b = Math.floor(a / 6.28318 * 64); for (let j = -w; j <= w; j++) S[(b + j + 64) % 64].push(c); }
    return S; })();
  function mn_wallPit(p, a) {                              // [height, freshness] of the craters on the slope
    let h = 0, f = 0; for (const c of mn_wallPits[Math.floor(((a / 6.28318) % 1 + 1) % 1 * 64) % 64]) { const d = Math.hypot(p[0] - c[0], p[1] - c[1]) / c[2]; if (d > 1.7) continue;
      if (d < 1) h += c[2] * c[3] * (d * d * 1.35 - 1); else { const k = 1 - (d - 1) / 0.7; h += c[2] * c[3] * 0.35 * k * k; }
      if (c[4] > 0.6) f = Math.max(f, c[3] * 5 * (1 - Math.abs(d - 0.85) / 0.85)); }
    return [h, f]; }
  // coarse, dark, blocky ground lying in patches across the smooth dust
  const mn_rough = (p, t) => _ss(0.56, 0.70, mn_h2(p[0] / 41 + 3, p[1] / 41) * 0.66 + mn_h2(p[0] / 13, p[1] / 13 + 5) * 0.34) * _ss(0.05, 0.25, t);
  // three broad, soft, darker fields on the sunlit wall, and a few elsewhere: [bearing, up the slope 0-1, length m, height m, lean]
  const mn_FIELDS = [[2.72, 0.60, 34, 13, 0.35], [3.32, 0.42, 26, 10, -0.30], [3.86, 0.66, 40, 14, 0.22], [1.75, 0.5, 34, 12, 0.3], [4.75, 0.55, 30, 12, -0.3], [0.7, 0.5, 34, 13, 0.3]];
  function mn_field(p, a, t) { let k = 0; const w = (mn_h2(p[0] / 17 + 2, p[1] / 17) - 0.5) * 1.5 + (mn_h2(p[0] / 6, p[1] / 6 + 8) - 0.5) * 0.9; for (const f of mn_FIELDS) { const u = Math.atan2(Math.sin(a - f[0]), Math.cos(a - f[0])) * 220, v = (t - f[1]) * 52 - u * f[4];
      k = Math.max(k, 1 - _ss(0.45, 1.15, Math.hypot(u / f[2], v / f[3]) + w)); } return k; }
  // The rim is the horizon, and its height is what the Flyer lands on, so the
  // outline is broken with light instead: scallops where the crest has slumped
  // and lies in its own shadow. Black against a black sky, each is a notch.
  const mn_SCARS = (() => { const R = mn_dice(4411), L = []; for (let i = 0; i < 30; i++) L.push([(i + 0.9 * R()) / 30 * 6.28318, 2.5 + 9 * R() * R(), 0.9 + 1.9 * R(), R() - 0.5]); return L; })();
  function mn_scar(r, a) { let k = 0; if (r < CRATER_RIM - 5 || rimHeight(a) < 0.6) return 0; /* where the rim dips the plain shows behind it */ for (const s of mn_SCARS) { const u = Math.atan2(Math.sin(a - s[0]), Math.cos(a - s[0])) * 240 / s[1]; if (Math.abs(u) > 1.1) continue;
      const d = s[2] * (1 - Math.pow(Math.abs(u + s[3] * 0.4 * (1 - u * u)), 1.7)) * (0.7 + 0.6 * mn_h2(a * 240 / 2.6, 7)); k = Math.max(k, _ss(-0.35, 0.35, d - (CRATER_RIM - r))); } return k; }
  function mn_wallLook(r, a) {
    const t = Math.max(0, Math.min(1, (r - CRATER_FLOOR) / (CRATER_RIM - CRATER_FLOOR))), gate = _ss(0, 0.16, t) * (1 - 0.6 * _ss(0.85, 1, t)), p = mn_slope(r, a);
    const y0 = -CRATER_DEPTH + (CRATER_DEPTH + rimHeight(a)) * t * t * (3 - 2 * t);
    let y = y0 + (wallY(r, a) - y0) * 0.10;
    y += gate * (13 * (mn_h2(p[0] / 47, p[1] / 47) - 0.5) + 6 * (mn_h2(p[0] / 20 + 9, p[1] / 20) - 0.5) + mn_wallPit(p, a)[0] + mn_rough(p, t) * 2.2 * (mn_h2(p[0] / 5, p[1] / 5) - 0.5));
    const o = mn_outcrop(r, a); if (o > 0) y += o * (1.5 * mn_h2(p[0] / 4.2, p[1] / 4.2) + 0.6);
    return y;
  }
  function mn_dressWall(geom, first) {
    const P = geom.attributes.position, N = geom.attributes.normal, n = P.count, col = new Float32Array(n * 3).fill(0.93), surf = new Float32Array(n * 2);
    const HG = new Float32Array(41 * INNER_SEGS); for (let j = 0; j <= 40; j++) for (let i = 0; i < INNER_SEGS; i++) HG[j * INNER_SEGS + i] = mn_wallLook(CRATER_FLOOR + j, i / INNER_SEGS * 6.28318530718);
    const hAt = (j, i) => HG[Math.min(40, j) * INNER_SEGS + (i % INNER_SEGS)];
    for (let i = first; i < n; i++) {
      const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), a = (Math.atan2(z, x) + Math.PI * 2) % (Math.PI * 2), t = (r - CRATER_FLOOR) / (CRATER_RIM - CRATER_FLOOR);   // 0…2π, as the mesh was built: rimHeight() does not repeat every turn
      if (t < -0.001) continue;
      const gr = Math.max(0, Math.min(39.999, r - CRATER_FLOOR)), ga = a / 6.28318530718 * INNER_SEGS, j = Math.floor(gr), q = Math.floor(ga), f = gr - j, e = ga - q, hr = (hAt(j + 1, q) - hAt(j, q)) * (1 - e) + (hAt(j + 1, q + 1) - hAt(j, q + 1)) * e, ha = ((hAt(j, q + 1) - hAt(j, q)) * (1 - f) + (hAt(j + 1, q + 1) - hAt(j + 1, q)) * f) / (r * 6.28318530718 / INNER_SEGS);
      const c = Math.cos(a), s = Math.sin(a), nx = -hr * c + ha * s, nz = -hr * s - ha * c, l = Math.hypot(nx, 1, nz); N.setXYZ(i, nx / l, 1 / l, nz / l);
      const o = mn_outcrop(r, a), k = Math.max(0, Math.min(1, t * 4));
      const p = mn_slope(r, a), rough = Math.max(mn_rough(p, t) * 0.8, mn_field(p, a, t)), fresh = mn_wallPit(p, a)[1], bed = mn_h2(a * r / 11 + 40, P.getY(i) / 1.5 + 90) - 0.5;      // ledges run level
      const v = 0.93 + k * (-0.33 + 0.44 * (mn_h2(p[0] / 58, p[1] / 58) - 0.5) + 0.30 * (mn_h2(p[0] / 15 + 7, p[1] / 15) - 0.5) + 0.30 * fresh - 0.24 * rough - o * (0.10 - 0.3 * bed));   // it faces the sun squarely on the west side: darker soil keeps it off the clip
      const lum = v * (1 - 0.95 * mn_scar(r, a)); col[i * 3] = lum; col[i * 3 + 1] = lum * 0.995; col[i * 3 + 2] = lum * 0.99; surf[i * 2] = Math.max(o * 0.6, rough * 0.38); surf[i * 2 + 1] = k * (1 - o) * (1 - rough) * 0.7;
    }
    geom.setAttribute('color', new THREE.BufferAttribute(col, 3)); geom.setAttribute('surf', new THREE.BufferAttribute(surf, 2));
    return geom;
  }

  function buildInnerSurface() {
    const positions = [];
    const indices = [];

    // Vertex 0: crater centre.
    positions.push(0, -CRATER_DEPTH + floorHeight(0, 0), 0);

    // Floor rings — packed tighter near the edge where the wall
    // transition begins. Range: r=0 (excluded — that's the centre
    // vertex) to r=CRATER_FLOOR.
    // v0.7.1: the floor itself is now the 1.5m grid (buildFloorGrid).
    // These rings only form a narrow 6m collar at the foot of the wall,
    // 8cm below the true surface so the grid draws over it with no seam.
    // (The centre vertex above stays in the buffer, unreferenced.)
    for (let ring = 1; ring <= INNER_FLOOR_RINGS; ring++) {
      const t = ring / INNER_FLOOR_RINGS;
      const r = (CRATER_FLOOR - 6) + 6 * t;
      for (let i = 0; i < INNER_SEGS; i++) {
        const a = (i / INNER_SEGS) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        positions.push(x, -CRATER_DEPTH + floorHeight(x, z) - (ring < INNER_FLOOR_RINGS ? 0.08 : 0), z);
      }
    }

    // Wall rings — dense, evenly distributed through the
    // CRATER_FLOOR..CRATER_RIM transition zone.
    for (let ring = 1; ring <= INNER_WALL_RINGS; ring++) {
      const t = ring / INNER_WALL_RINGS;
      // Linear spacing through the wall — slope is steep, every
      // ring matters
      const baseR = CRATER_FLOOR + (CRATER_RIM - CRATER_FLOOR) * t;
      for (let i = 0; i < INNER_SEGS; i++) {
        const a = (i / INNER_SEGS) * Math.PI * 2;
        const r = baseR + wallRJitter(a, t);
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        positions.push(x, wallY(r, a), z);
      }
    }

    // Triangle indices. (v0.7.1: no centre fan — the grid owns the floor.)
    // Ring quads — wound for outward-facing normals.
    const totalRings = INNER_FLOOR_RINGS + INNER_WALL_RINGS;
    for (let ring = 1; ring < totalRings; ring++) {
      for (let i = 0; i < INNER_SEGS; i++) {
        const a = 1 + (ring - 1) * INNER_SEGS + i;
        const b = 1 + (ring - 1) * INNER_SEGS + ((i + 1) % INNER_SEGS);
        const c = 1 + ring * INNER_SEGS + i;
        const d = 1 + ring * INNER_SEGS + ((i + 1) % INNER_SEGS);
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  // Inner surface uses the shared regolith material — same colour,
  // same noise shader, same lighting as the outer terrain. Result
  // is one continuous regolith surface from crater centre to the
  // horizon. No seam, no material discontinuity.
  const innerSurfaceMat = mn_wallMat;
  const innerSurface = new THREE.Mesh(mn_dressWall(buildInnerSurface(), 1), innerSurfaceMat);
  // castShadow = false — deliberate. Under the grazing sun (~20°
  // elevation) the near-flat floor self-shadows its own undulation,
  // producing parallel furrow bands and per-frame shimmer at the
  // shadow boundary (bias is 0 by design, see sun setup). The floor
  // still RECEIVES shadows from boulders, wreck, robots, astronaut —
  // it just doesn't cast onto itself. This also makes the larger
  // faceted undulation (FLOOR_NOISE_AMP) safe: facet contrast comes
  // from flat-shaded diffuse, not cast shadows, matching the
  // reference-image look.
  innerSurface.castShadow = false;
  innerSurface.receiveShadow = true;
  root.add(innerSurface);

  // ============================================================
  // FLOOR GRID (v0.7.1) — the crater floor at ~1.5m, MASCON-style.
  // The old polar floor ran 8m triangles at the edge: too coarse to
  // hold a crater. This square grid (jittered so it never reads as a
  // grid) covers r ≤ 204 and is clipped to the circle; past the floor
  // edge it follows the wall 6cm low, so the wall mesh hides the seam.
  // Per vertex, from lunarFloor:
  //   color  albedo (0.22–0.86, normalised to the regolith base)
  //   surf   x = rockiness (crater rims, boulder fields, steep faces)
  //          y = fine dust (smooth, settled patches)
  // Height comes from floorHeight → the same function getGroundY uses,
  // so what you see is what you walk on.
  // ============================================================
  const FLOOR_GRID_CELL = 1.5, FLOOR_GRID_HALF = 204;
  function buildFloorGrid() {
    const N = Math.ceil((FLOOR_GRID_HALF * 2) / FLOOR_GRID_CELL);
    const g = new THREE.PlaneGeometry(FLOOR_GRID_HALF * 2, FLOOR_GRID_HALF * 2, N, N);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const hsh = lunarFloor.hash;
    const cols = new Float32Array(pos.count * 3), surfA = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), z = pos.getZ(i);
      if (Math.abs(x) < FLOOR_GRID_HALF - 0.5 && Math.abs(z) < FLOOR_GRID_HALF - 0.5) {
        x += (hsh(Math.round(x * 7 + 1000), Math.round(z * 7 + 3000)) - 0.5) * 0.9;
        z += (hsh(Math.round(x * 5 + 2000), Math.round(z * 11 + 4000)) - 0.5) * 0.9;
      }
      const r = Math.hypot(x, z);
      const y = r < CRATER_FLOOR ? -CRATER_DEPTH + floorHeight(x, z) : getGroundYNoPeak(x, z) - 0.06;
      pos.setXYZ(i, x, y, z);
      const pad = r < CRATER_FLOOR ? floorPadMask(x, z) : 0;
      const edge = Math.min(1, Math.max(0, (CRATER_FLOOR - r) / 40));
      const a = 0.6 + (lunarFloor.albedoAt(x, z) - 0.6) * edge * (0.35 + 0.65 * pad);
      const c = Math.min(1.25, a / 0.66);      // 0.6 normalisation ran hot on fresh ejecta
      cols[i * 3] = c; cols[i * 3 + 1] = c * 0.995; cols[i * 3 + 2] = c * 0.99;
      const dust = lunarFloor.dustAt(x, z) * edge;
      surfA[i * 2] = lunarFloor.rockAt(x, z) * (1 - dust) * edge * pad;
      surfA[i * 2 + 1] = dust;
    }
    // Clip to the circle: keep triangles with every vertex inside r 204.
    const idx = g.index.array, keep = [];
    const inside = (k) => Math.hypot(pos.getX(k), pos.getZ(k)) < FLOOR_GRID_HALF;
    for (let t = 0; t < idx.length; t += 3) {
      if (inside(idx[t]) && inside(idx[t + 1]) && inside(idx[t + 2])) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    }
    g.setIndex(keep);
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setAttribute('surf', new THREE.Float32BufferAttribute(surfA, 2));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
  // Wall height without the central peak (getGroundY is defined later).
  function getGroundYNoPeak(x, z) {
    const r = Math.hypot(x, z);
    if (r <= CRATER_FLOOR) return -CRATER_DEPTH + floorHeight(x, z);
    return wallY(r, Math.atan2(z, x));
  }
  const floorGridMat = mn_dustMat('grid');
  const floorGrid = new THREE.Mesh(buildFloorGrid(), floorGridMat);
  floorGrid.name = 'crater-floor';
  // Craters' rims now cast into their own bowls (MASCON does the same);
  // a small normal bias keeps the flat stretches clean.
  floorGrid.castShadow = true;
  floorGrid.receiveShadow = true;
  root.add(floorGrid);

  // ============================================================
  // CENTRAL PEAK — a wide chunky pyramid with a three-turn spiral
  // path cut into its surface and a flat summit platform. The cone
  // proper is too steep to walk straight up (~61° slope; player
  // physics' 50° cutoff blocks it); the path is the only practical
  // route to the summit. Reference: Oricut-style low-poly mountain
  // with visible polygon facets and a switchback trail.
  //
  // The peak is real ground: getGroundY() consults peakHeight(x,z)
  // and returns the higher of the floor heightfield or the peak
  // surface, so the player walks on the cone (where slope allows)
  // and along the path (where they have to). peakHeight() itself
  // is smooth — the visible chunky low-poly silhouette comes from
  // per-vertex mesh noise, not from the underlying height function.
  // Keeping peakHeight smooth keeps walking and the slope cutoff
  // predictable.
  // ============================================================
  const PEAK_CENTER_X    = -60;
  const PEAK_CENTER_Z    = 30;
  // ── v0.8.0: THE PEAK IS ONE ROCK ──
  // Rebuilt at Khal's direction: smaller, irregular, a single mesh with
  // nothing stuck to it, and one clear path up and round. Everything
  // comes from ONE height function, peakHeight(): the mesh samples it
  // and the player walks on it, so they cannot disagree. (The v0.4–0.7
  // peak was a cone + a separate path ribbon + ~170 loose stones.)
  //   outline   not a circle: the base radius varies with bearing
  //             (PEAK_R0 × 0.68…1.32), so it reads as a lumpy outcrop
  //   path      a spiral ramp at a steady ~12° grade, cut into the
  //             rock as a level shelf with a bank above and a drop below
  //   faces     craggy noise everywhere except on the path
  //   summit    a small level top where the path arrives
  const PEAK_R0          = 8.5;     // mean base radius (was 12.5)
  const PEAK_BASE_R      = 11.3;    // bounding radius — nothing of the peak lies beyond it
  const PEAK_HEIGHT      = 9.0;     // summit height (was 14.4)
  const SUMMIT_H         = PEAK_HEIGHT;
  const PEAK_US          = 0.28;    // summit edge, as a fraction of the local base radius
  const SUMMIT_R         = PEAK_R0 * PEAK_US;
  const PATH_TURNS       = 1.1;
  const PATH_WIDTH       = 2.4;     // walkable width
  // Path entry bearing (peak-local). Points roughly toward the wreck so
  // the path mouth is visible from the spawn: atan2(-32, 68) ≈ -0.44.
  const PATH_ENTRY_ANGLE = -0.44;

  function peakOutlineR(theta) {
    return PEAK_R0 * (1 + 0.17 * Math.sin(2 * theta + 0.7) + 0.10 * Math.sin(3 * theta + 2.1)
                        + 0.05 * Math.sin(5 * theta + 4.0));
  }
  // Nearest path winding at (u, θ): distance in metres, and the path's
  // height there. u = r / outline radius (0 centre … 1 base edge).
  const _pq = { dist: Infinity, h: 0 };
  function peakPathAt(u, theta, R) {
    const shifted  = theta - PATH_ENTRY_ANGLE;
    const thetaN   = ((shifted % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const totalAng = Math.PI * 2 * PATH_TURNS;
    _pq.dist = Infinity; _pq.h = 0;
    for (let k = 0; k < 3; k++) {
      const a = thetaN + Math.PI * 2 * k;
      if (a > totalAng + 1e-6) break;
      const f = a / totalAng;
      const d = Math.abs(u - (1 - (1 - PEAK_US) * f)) * R;
      if (d < _pq.dist) { _pq.dist = d; _pq.h = PEAK_HEIGHT * f; }
    }
    return _pq;
  }
  // Compatibility shim for older callers: (r, θ) → { dist, rP }.
  function peakPathQuery(r, theta) {
    const R = peakOutlineR(theta), q = peakPathAt(r / R, theta, R);
    return { dist: q.dist, rP: r };
  }
  function _ss(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  function _facetNoise(x, z, cell) {
    const gx = x / cell, gz = z / cell, i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
    const H = lunarFloor.hash, a = H(i, j), b = H(i + 1, j), c = H(i, j + 1), d = H(i + 1, j + 1);
    return (fx + fz < 1) ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }
  // Height above the crater-floor datum; 0 outside the peak.
  function peakHeight(x, z) {
    const dx = x - PEAK_CENTER_X, dz = z - PEAK_CENTER_Z;
    const r  = Math.sqrt(dx * dx + dz * dz);
    if (r >= PEAK_BASE_R) return 0;
    const theta = Math.atan2(dz, dx), R = peakOutlineR(theta), u = r / R;
    if (u >= 1) return 0;
    if (u <= PEAK_US * 0.92) return SUMMIT_H;
    // Natural rock: a straight flank in u, so it meets the path's steady
    // ramp along the whole spiral, roughened by crags.
    const flank = Math.min(SUMMIT_H, PEAK_HEIGHT * (1 - u) / (1 - PEAK_US));
    // Crags are FACETED noise (flat triangles between lattice points,
    // not smooth interpolation): big angular planes with hard creases,
    // so it reads as broken rock. Smooth noise gave a melted-wax blob.
    const crag = (_facetNoise(x + 40, z - 12, 2.6) - 0.5) * 3.4 + (_facetNoise(x - 7, z + 31, 1.1) - 0.5) * 1.1;
    const edge = _ss(1.0, 0.95, u) * _ss(PEAK_US * 0.92, PEAK_US * 1.2, u);   // calm only at the very foot and the top
    const q = peakPathAt(u, theta, R);
    const off = _ss(PATH_WIDTH * 0.5, PATH_WIDTH * 0.5 + 0.55, q.dist);       // 0 on the path → 1 on rock
    const rock = Math.max(0, flank + crag * edge * off);
    return q.h * (1 - off) + rock * off;
  }

  // One BufferGeometry, sampled straight from peakHeight on a polar
  // grid that follows the irregular outline (so the base edge is clean).
  // Vertex colour marks the path as pale trodden dust against dark rock.
  function buildCentralPeak() {
    const SEGS = 128, RINGS = 46;
    const pos = [], col = [], idx = [];
    pos.push(0, SUMMIT_H, 0); col.push(1, 1, 1);
    for (let j = 1; j <= RINGS; j++) {
      const u = j / RINGS;
      for (let i = 0; i < SEGS; i++) {
        const th = (i / SEGS) * Math.PI * 2;
        const R = peakOutlineR(th);
        // Slight stagger so facets don't line up in spokes.
        const uu = (j < RINGS) ? u + (rng(i * 7.3 + j * 131.7) - 0.5) * 0.35 / RINGS : 1;
        const lx = Math.cos(th) * R * uu, lz = Math.sin(th) * R * uu;
        const h = (j === RINGS) ? 0 : peakHeight(PEAK_CENTER_X + lx, PEAK_CENTER_Z + lz);
        pos.push(lx, h, lz);
        const q = peakPathAt(uu, th, R);
        const onPath = 1 - _ss(PATH_WIDTH * 0.5 - 0.2, PATH_WIDTH * 0.5 + 0.4, q.dist);
        const top = uu <= PEAK_US ? 1 : 0;
        const c = 1 + 0.9 * Math.max(onPath, top);
        col.push(c, c * 0.99, c * 0.97);
      }
    }
    for (let i = 0; i < SEGS; i++) idx.push(0, 1 + ((i + 1) % SEGS), 1 + i);
    for (let j = 0; j < RINGS - 1; j++) for (let i = 0; i < SEGS; i++) {
      const a = 1 + j * SEGS + i, b = 1 + j * SEGS + ((i + 1) % SEGS);
      const c = a + SEGS, d = b + SEGS;
      idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // Peak material — a couple shades darker than rockMid, so the
  // cone reads as the darkest mass against the path (rockMid),
  // which in turn is darker than the lightest boulders (rockLight).
  // Three-tone palette: peak → path → boulders, dark to light.
  const peakMat = rockify(new THREE.MeshPhongMaterial({
    shininess: 0,
    color: 0x292827,
    vertexColors: true,          // v0.8.0: pale path / dark rock
    flatShading: true
  }), 0.8, true);
  const centralPeak = new THREE.Mesh(buildCentralPeak(), peakMat);
  centralPeak.position.set(PEAK_CENTER_X, -CRATER_DEPTH, PEAK_CENTER_Z);
  centralPeak.castShadow = true;
  centralPeak.receiveShadow = true;
  root.add(centralPeak);
  cameraOccluders.push(centralPeak);   // pull cam in when peak blocks the shot

  // (v0.8.0: the path ribbon, path-edge stones, slope/apron rubble and
  // base boulders are gone — the peak is one mesh. See peakHeight.)

  // ============================================================
  // BOULDER GENERATOR
  //
  // One generator function used for both wall debris and floor
  // scatter. Each boulder is a low-poly icosahedron, scaled
  // independently per-axis for shape variety, rotated randomly,
  // placed on the inner surface.
  //
  // Material: a single mid-grey, slightly darker than the regolith
  // surface so boulders pop subtly without becoming visually loud.
  // Flat-shaded; shares geometry across all instances (the same
  // IcosahedronGeometry is reused, only the mesh's transform is
  // unique). Cheap to scale to hundreds of boulders.
  // ============================================================
  const boulderGeom = new THREE.IcosahedronGeometry(1, 0);
  // ── ROCK SHAPES (v0.26.0) ── a block of stone broken the way stone
  // breaks: start from a cube, split it along a dozen planes, then knock
  // chips off whatever corners are left. Some have also cracked right
  // through and one half has slipped. Every one fits the old boulder's
  // unit radius, and collision is still cast from the mesh he sees.
  function mn_rockGeo(seed, planes, chips, crack) {
    const r = mn_dice(seed), dir = () => { const z = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), z, q * Math.sin(a)]; };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cut = (F, n, d) => {                                    // keep dot(p, n) <= d
      const out = [], rim = [];
      for (const f of F) { const g = [];
        for (let i = 0; i < f.length; i++) { const p = f[i], q = f[(i + 1) % f.length], a = dot(p, n) - d, b = dot(q, n) - d;
          if (a <= 0) g.push(p);
          if (a < 0 !== b < 0 && a !== b) { const k = a / (a - b), m = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]; g.push(m); rim.push(m); } }
        if (g.length > 2) out.push(g); }
      if (rim.length > 2) { const c = [0, 1, 2].map(i => rim.reduce((s, p) => s + p[i], 0) / rim.length), u = Math.abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [0, -n[2], n[1]], ul = Math.hypot(...u); u.forEach((_, i) => u[i] /= ul);
        const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
        const L = rim.map(p => { const e = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; return [Math.atan2(dot(e, v), dot(e, u)), p]; }).sort((a, b) => a[0] - b[0]), cap = [];
        L.forEach((e, i) => { const q = L[(i + L.length - 1) % L.length][1]; if (i === 0 || Math.hypot(e[1][0] - q[0], e[1][1] - q[1], e[1][2] - q[2]) > 1e-4) cap.push(e[1]); });
        if (cap.length > 2) out.push(cap); }
      return out; };
    const reach = (F, n) => { let m = -9; for (const f of F) for (const p of f) m = Math.max(m, dot(p, n)); return m; };
    const S = 1.3, V = (x, y, z) => [x * S, y * S, z * S];
    let F = [[V(1,-1,-1),V(1,1,-1),V(1,1,1),V(1,-1,1)],[V(-1,-1,1),V(-1,1,1),V(-1,1,-1),V(-1,-1,-1)],[V(-1,1,-1),V(-1,1,1),V(1,1,1),V(1,1,-1)],[V(-1,-1,1),V(-1,-1,-1),V(1,-1,-1),V(1,-1,1)],[V(-1,-1,1),V(1,-1,1),V(1,1,1),V(-1,1,1)],[V(1,-1,-1),V(-1,-1,-1),V(-1,1,-1),V(1,1,-1)]];
    const o = r() * 6.28;
    for (let i = 0; i < planes; i++) { const z = 1 - 2 * (i + 0.5) / planes + (r() - 0.5) * 0.25, zz = Math.max(-0.98, Math.min(0.98, z)), a = o + i * 2.39996 + (r() - 0.5) * 0.7, q = Math.sqrt(1 - zz * zz); F = cut(F, [q * Math.cos(a), zz, q * Math.sin(a)], 0.78 + r() * 0.12); }
    for (let i = 0; i < chips; i++) { let far = [0, 0, 0], fl = 0; for (const f of F) for (const p of f) { const l = Math.hypot(...p) + r() * 0.12; if (l > fl) { fl = l; far = p; } }
      const l = Math.hypot(...far), j = dir(), n = [far[0] / l + j[0] * 0.5, far[1] / l + j[1] * 0.5, far[2] / l + j[2] * 0.5], nl = Math.hypot(...n); n.forEach((_, k) => n[k] /= nl); F = cut(F, n, reach(F, n) - 0.04 - 0.09 * r()); }
    let parts = [F];
    if (crack) { const n = dir(), d = 0.15 + r() * 0.2, s = dir(), m = n.map(v => -v), k = dot(s, n); s.forEach((_, i) => s[i] -= n[i] * k);
      parts = [cut(F, n, d), cut(F, m, -d - 0.025).map(f => f.map(p => p.map((v, i) => v * 0.97 + s[i] * 0.075)))]; }
    const P = []; let R = 0; for (const G of parts) for (const f of G) for (const p of f) R = Math.max(R, Math.hypot(...p));
    for (const G of parts) for (const f of G) for (let i = 1; i < f.length - 1; i++) { const a = f[0], b = f[i], c = f[i + 1], u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k]);
      if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) < 1e-6) continue; P.push(...a, ...b, ...c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.map(v => v / R), 3)); g.computeVertexNormals(); return g;
  }
  const mn_rocks = []; for (let i = 0; i < 12; i++) mn_rocks.push(mn_rockGeo(500 + i * 37, 11 + i % 4, 9 + (i * 5) % 6, i % 3 === 2));
  const mn_pebbleGeo = mn_rockGeo(61, 4, 0), mn_stoneGeo = mn_rockGeo(83, 7, 2);
  // Boulders never move, so they are merged into one mesh per 60 m square
  // instead of one draw call (and one shadow draw) each.
  const MN_CELL = 60, mn_bins = new Map();
  function mn_merge(mesh, groundY) {
    const k = Math.floor(mesh.position.x / MN_CELL) + ',' + Math.floor(mesh.position.z / MN_CELL); if (!mn_bins.has(k)) mn_bins.set(k, []);
    mesh.updateMatrixWorld(true); mn_bins.get(k).push([mesh, groundY]);
  }
  function mn_buildBoulders() {
    const v = new THREE.Vector3(), nm = new THREE.Matrix3();
    for (const L of mn_bins.values()) {
      let n = 0; for (const [m] of L) n += m.geometry.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), B = new Float32Array(n * 2); let o = 0;
      for (const [m, gy] of L) { const p = m.geometry.attributes.position, q = m.geometry.attributes.normal; nm.getNormalMatrix(m.matrixWorld);
        for (let i = 0; i < p.count; i++, o++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); v.toArray(P, o * 3); B[o * 2] = v.y - gy; B[o * 2 + 1] = Math.min(m.scale.y, m.scale.x) * 2; v.fromBufferAttribute(q, i).applyNormalMatrix(nm); v.toArray(N, o * 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aBaseH', new THREE.BufferAttribute(B, 2));
      const me = new THREE.Mesh(g, boulderFloorMat); me.castShadow = me.receiveShadow = true; me.name = 'boulders'; root.add(me);
    }
    mn_bins.clear();
  }
  // v0.23.4: CONTACT SHADOWS. The sun's shadow map is 4.4 cm a texel and
  // soft-filtered, so right at a boulder's foot the cast shadow fades and a
  // pale sliver shows (Khal: "around the bottom of the boulders"). Burying
  // them deeper wouldn't help — they're already a third under. A soft dark
  // ring on the ground at each foot (fake ambient occlusion) closes it and
  // seats them. One InstancedMesh for all of them: one draw call.
  const boulderContacts = [];
  function buildBoulderContacts() {
    if (!boulderContacts.length) return;
    // Radial falloff as a DataTexture (a canvas gradient sampled as empty
    // in testing). Dark core under the rock, soft edge out to 1.0.
    // Dark core (hidden under the rock), soft fade beyond its foot.
    const makeTex = () => {
      const N = 64, d = new Uint8Array(N * N * 4);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const r = Math.hypot(i + 0.5 - N / 2, j + 0.5 - N / 2) / (N / 2);
        const a = r >= 1 ? 0 : r < 0.45 ? 0.58 : 0.58 * Math.pow(1 - (r - 0.45) / 0.55, 1.4);
        d[(j * N + i) * 4 + 3] = Math.round(a * 255);
      }
      const t = new THREE.DataTexture(d, N, N); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
    };
    const mat = new THREE.MeshBasicMaterial({ color: 0x000000, map: makeTex(), transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: true });
    const geo = new THREE.PlaneGeometry(2, 2); geo.rotateX(-Math.PI / 2);
    const im = new THREE.InstancedMesh(geo, mat, boulderContacts.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    boulderContacts.forEach((b, i) => { q.setFromAxisAngle(up, b.yaw); sc.set(b.r, 1, b.r); ps.set(b.x, b.y + 0.1, b.z); im.setMatrixAt(i, m4.compose(ps, q, sc)); });   // +0.1: ground mesh sits up to ~4 cm off the analytic height
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.renderOrder = 1; im.name = 'boulderContacts';
    root.add(im);
  }
  // v0.27.0: dust that has crept up the foot of a rock. foot = height above the soil / bank height.
  const mn_bank = (foot) => `{ float f = ${foot}; rkBank = (1.0 - smoothstep(0.2, 1.0, f + (rkB.b - 0.5) * 1.4 + (rkA.b - 0.5) * 2.2)) * smoothstep(0.0, 0.3, dot(wn, vec3(0.9563, 0.2924, 0.0))) * 0.85; rkDust = max(rkDust, rkBank); }`;
  const boulderMat = rockify(new THREE.MeshPhongMaterial({
    shininess: 0,
    color: 0x2b2a29,           // v0.7.3: darker, warmer — boulders read as rock against dust
    flatShading: true
  }));
  // The rescue stack is the only thing that wears boulderMat. Its tops are
  // landings, so they carry the palest dust; its feet are banked with soil
  // (ground there is a gentle plane, fitted once).
  { const rk = boulderMat.onBeforeCompile, h = (x, z) => -CRATER_DEPTH + floorHeight(x, z), g = h(-35, 5), gx = (h(-26, 5) - h(-44, 5)) / 18, gz = (h(-35, 14) - h(-35, -4)) / 18, F = v => v.toFixed(4);
    boulderMat.defines = { RK_TOP: '1.22' }; boulderMat.customProgramCacheKey = () => 'lunar-rock-stack-v1';
    boulderMat.onBeforeCompile = (sh) => { rk(sh); sh.fragmentShader = sh.fragmentShader.replace('/*foot*/', mn_bank(`(rkB.b - 0.5) * 3.5 + 0.25 + (vRockPos.y - (${F(g)} + ${F(gx)} * (vRockPos.x + 35.0) + ${F(gz)} * (vRockPos.z - 5.0))) / 0.22`)); }; }
  // v0.23.4: floor boulders get a base-occlusion band. The pale sliver at a
  // boulder's foot is on the ROCK: the bottom few cm of a sunlit face sit
  // inside the shadow bias, so they read lit right where they meet the
  // ground. Darken the rock as it nears the ground line (aBaseH: height
  // above the ground at that boulder, stored when they are merged).
  const boulderFloorMat = rockify(new THREE.MeshPhongMaterial({ shininess: 0, color: 0x2b2a29, flatShading: true }));
  boulderFloorMat.customProgramCacheKey = () => 'lunar-rock-floor-v3';   // own key: sharing one gave plain rocks this shader, and no aBaseH
  { const rk = boulderFloorMat.onBeforeCompile;
    boulderFloorMat.onBeforeCompile = (sh) => { rk(sh);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aBaseH;\nvarying vec2 vBaseH;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvBaseH = aBaseH;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBaseH;')
        .replace('/*foot*/', mn_bank('vBaseH.x / clamp(vBaseH.y * 0.17, 0.03, 0.38)'))
        .replace('#include <opaque_fragment>', 'outgoingLight *= mix(mix(0.32, 0.75, rkBank), 1.0, smoothstep(-0.08, 0.24, vBaseH.x));\n#include <opaque_fragment>');
    }; }

  // Place a boulder at world (x, surfaceY, z) with the given
  // diameter. Diameter ~= the boulder's largest dimension; we
  // jitter (sx, sy, sz) around it for irregular shapes.
  // To take a boulder out of the world (picture, contact shadow, collision and
  // camera block together), put its seed here. Seeds are the mesh names: 'boulder <seed>'.
  const MN_CLEARED = [8602.8,8603.8,8604.8,9600.8,9601.8,9602.8,9603.8,9604.8,9605.8,9606.8,9607.8,9608.8,9900.8,9901.8,9902.8,9903.8];
  function placeBoulder(x, surfaceY, z, diameter, seed, collide) {
    if (MN_CLEARED.includes(+seed.toFixed(1))) return null;
    const sx = diameter * (0.5 + rng(seed + 0.1) * 0.5);
    const sy = diameter * (0.4 + rng(seed + 0.2) * 0.5);
    const sz = diameter * (0.5 + rng(seed + 0.3) * 0.5);
    const m = new THREE.Mesh(mn_rocks[Math.floor(rng(seed + 0.77) * 11.99)], boulderFloorMat);   // never added to the scene: collision and camera use it, mn_merge draws it
    m.scale.set(sx, sy, sz);
    m.rotation.set(
      rng(seed + 0.4) * Math.PI * 2,
      rng(seed + 0.5) * Math.PI * 2,
      rng(seed + 0.6) * Math.PI * 2
    );
    m.name = 'boulder ' + seed.toFixed(1);
    // Sit the boulder so most of its mass is above the surface,
    // with the bottom 20–30% buried. Looks settled, not floating.
    m.position.set(x, surfaceY + sy * 0.3, z);
    mn_merge(m, surfaceY);
    if (sy >= 0.15 && collide !== false) boulderContacts.push({ x, y: surfaceY, z, r: Math.max(sx, sz) * 1.4, yaw: rng(seed + 0.7) * Math.PI });
    // Collider — gated by sy threshold so tiny pebbles don't block.
    // Caller can pass collide=false to opt out entirely (wall boulders).
    if (collide !== false && sy >= 0.2) {
      // Collider radius hugs the silhouette closer than before (0.55
      // factor instead of 0.7) so the player can squeeze between
      // boulders that visibly have a gap. The +0.4 player radius is
      // applied at check time in updatePlayer.
      const cR = Math.max(sx, sz) * 0.55;
      const cH = surfaceY + sy * 0.3 + sy * 0.5;   // boulder top, world Y
      const col = addCollider(x, z, cR, cH);
      // v0.14.0: big boulders collide with the player as their real shape
      // (rock field); the round collider stays for anything else that reads it.
      // v0.24.3: every colliding floor boulder gets a rock field now, not
      // only the big ones (sy >= 0.5). The 336 medium ones were round
      // colliders at 0.55 of their width; turned on edge some stand over a
      // metre tall, and he could push a shoulder well into them. They keep
      // the round collider as well: with the field alone he climbed onto
      // their low edges and stood against the steep facets, which measured
      // worse (81 clipped runs in 3,162 against 34 before).
      addRockField(m, Math.max(sx, sy, sz) * 1.05); if (sy >= 0.5) col.rock = true;
      // Larger boulders also act as camera occluders so the chase cam
      // pulls in when the player walks behind one. Threshold higher
      // than collide threshold — small rocks block feet but not view.
      if (sy >= 0.5) {
        cameraOccluders.push(m);
      }
    }
    return m;
  }

  // ============================================================
  // WALL BOULDERS — debris on the crater wall.
  //
  // Distribution biased toward the floor: 60% in the lower third
  // of the wall, 30% in the middle third, 10% in the upper third.
  // Size also biased — bigger boulders settle near the bottom.
  // ============================================================
  const WALL_BOULDER_COUNT = 250;
  for (let i = 0; i < WALL_BOULDER_COUNT; i++) {
    // Vertical band roll: biased toward bottom
    const bandRoll = rng(i + 21000);
    let t;   // 0 = floor edge, 1 = rim
    if (bandRoll < 0.60)      t = rng(i + 21100) * 0.33;            // lower third
    else if (bandRoll < 0.90) t = 0.33 + rng(i + 21200) * 0.33;     // middle third
    else                       t = 0.66 + rng(i + 21300) * 0.34;     // upper third
    const angle = rng(i + 21400) * Math.PI * 2;
    // Boulder diameter biased larger at the bottom
    const sizeRoll = rng(i + 21500);
    const sizeBias = 1 - t * 0.6;        // 1.0 at floor, 0.4 at rim
    const diameter = (0.20 + sizeRoll * sizeRoll * 1.8) * sizeBias;
    // Place on the wall surface
    const r = CRATER_FLOOR + (CRATER_RIM - CRATER_FLOOR) * t + wallRJitter(angle, t);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const y = wallY(r, angle);
    placeBoulder(x, y, z, diameter, i + 0.7, false);
  }

  // ============================================================
  // FLOOR-WALL RUBBLE BAND — dense ring of debris at the base of
  // the wall.
  //
  // Placed primarily for visual impact: real lunar craters have
  // rockfall debris piled at the foot of their walls, accumulated
  // over millions of years. A side-effect of the band is that
  // it covers the sub-texel shadow artifact at the floor-wall
  // mesh seam — boulders' own cast shadows fill the area with
  // genuine darkness, making the seam invisible.
  //
  // 80 boulders distributed angularly around the full crater
  // perimeter (with random jitter), all sitting in the lowest
  // 5% of the wall transition zone. Sizes biased medium-large.
  // ============================================================
  const FLOOR_RIM_BOULDER_COUNT = 80;
  for (let i = 0; i < FLOOR_RIM_BOULDER_COUNT; i++) {
    // Even angular spacing with jitter, so the band doesn't
    // have visible repetition or gaps.
    const angle = (i / FLOOR_RIM_BOULDER_COUNT) * Math.PI * 2
                + (rng(i + 24000) - 0.5) * (Math.PI * 2 / FLOOR_RIM_BOULDER_COUNT);
    // t in [0, 0.06] — right at the floor edge of the wall
    const t = rng(i + 24100) * 0.06;
    const r = CRATER_FLOOR + (CRATER_RIM - CRATER_FLOOR) * t + wallRJitter(angle, t);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const y = wallY(r, angle);
    // Sizes biased medium-large — these are the chunky base
    // debris. Long-tail distribution so a few are notably bigger
    // than the rest, breaking the band's visual rhythm.
    const sizeRoll = rng(i + 24200);
    const diameter = 0.45 + sizeRoll * sizeRoll * 1.5;
    placeBoulder(x, y, z, diameter, i + 0.4);
  }

  // ============================================================
  // FLOOR SCATTER — debris and stones across the crater floor.
  //
  // At the new world-size scale, the floor is 200m radius — about
  // 125,000 m². The earlier 22 clusters of 3-5 small pebbles read
  // as effectively empty. Now ~100 clusters spread across the
  // floor with realistic 4-5m cluster footprints, varied sizes,
  // and exclusion zones around the central peak and wreck.
  // ============================================================
  // Helper predicates — keep boulders out of gameplay-critical zones.
  // Wreck footprint covers the full 14m hull (X=4..24, Z=-5.5..1.5),
  // wider than the 5m circle around just the engine end. Flyer zone
  // is a 7m circle around the assembled position so the rebuild site
  // reads as worked-clear ground.
  function inWreckZone(x, z) {
    return x >= 4 && x <= 24 && z >= -5.5 && z <= 1.5;
  }
  function inFlyerZone(x, z) {
    return Math.hypot(x - 11.5, z - 7.0) < 7.0;
  }

  const FLOOR_CLUSTER_COUNT = 100;
  for (let c = 0; c < FLOOR_CLUSTER_COUNT; c++) {
    const ca = rng(c + 22000) * Math.PI * 2;
    const cr = 6 + rng(c + 22100) * (CRATER_FLOOR - 12);   // stay well clear of wall transition
    const cx = Math.cos(ca) * cr;
    const cz = Math.sin(ca) * cr;
    // Exclusion: skip clusters that fall inside the central peak's
    // footprint (rocks sitting on the slope would z-fight or look
    // out of place — rocks belong on the floor, not climbing a
    // mountain). Also skip clusters near the wreck and the Flyer
    // rebuild site so those locations read as deliberately worked.
    const dPeak = Math.hypot(cx - PEAK_CENTER_X, cz - PEAK_CENTER_Z);
    if (dPeak < PEAK_BASE_R + 6) continue;
    if (inWreckZone(cx, cz)) continue;
    if (inFlyerZone(cx, cz)) continue;
    const stonesInCluster = 4 + Math.floor(rng(c + 22200) * 6);   // 4..9
    for (let s = 0; s < stonesInCluster; s++) {
      const seed = c * 100 + s;
      const sa = rng(seed + 22300) * Math.PI * 2;
      const sr = rng(seed + 22400) * 5.0;        // cluster spread up from 1.6m to 5m
      const x = cx + Math.cos(sa) * sr;
      const z = cz + Math.sin(sa) * sr;
      // Per-stone exclusion checks — a cluster center outside a zone
      // can still scatter individual stones into it.
      const sdPeak = Math.hypot(x - PEAK_CENTER_X, z - PEAK_CENTER_Z);
      if (sdPeak < PEAK_BASE_R + 1.5) continue;
      if (Math.hypot(x, z) > CRATER_FLOOR - 1.0) continue;
      if (inWreckZone(x, z)) continue;
      if (inFlyerZone(x, z)) continue;
      // Diameters scale up to read at the new viewing distances.
      // Long-tail roll so most are mid-size with occasional bigger
      // chunks breaking the rhythm.
      const sizeRoll = rng(seed + 22500);
      const diameter = 0.4 + sizeRoll * sizeRoll * 1.6;
      const y = -CRATER_DEPTH + floorHeight(x, z);
      placeBoulder(x, y, z, diameter, seed + 0.8);
    }
  }
  // Larger isolated lumps — punctuation across the floor. Bigger
  // and more numerous than before so the field has visible 1-3m
  // boulders the player can use as landmarks.
  for (let i = 0; i < 40; i++) {
    const a = rng(i + 23000) * Math.PI * 2;
    const r = 8 + rng(i + 23100) * (CRATER_FLOOR - 16);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const dPeak = Math.hypot(x - PEAK_CENTER_X, z - PEAK_CENTER_Z);
    if (dPeak < PEAK_BASE_R + 2) continue;
    if (inWreckZone(x, z)) continue;
    if (inFlyerZone(x, z)) continue;
    const diameter = 1.2 + rng(i + 23200) * 2.5;
    const y = -CRATER_DEPTH + floorHeight(x, z);
    placeBoulder(x, y, z, diameter, i + 0.9);
  }
  // Bigger blocks shed from the ledges (v0.26.0), high on the wall where the
  // slope is too steep to walk: dressing only.
  for (let i = 0; i < 90; i++) {
    const a = rng(i + 26000) * Math.PI * 2, t = 0.42 + 0.5 * rng(i + 26100), r = CRATER_FLOOR + (CRATER_RIM - CRATER_FLOOR) * t;
    if (mn_outcrop(r, a) + mn_outcrop(r + 4, a) + mn_outcrop(r + 8, a) < 0.25) continue;
    placeBoulder(Math.cos(a) * r, wallY(r, a), Math.sin(a) * r, 1.4 + 2.6 * Math.pow(rng(i + 26200), 2), i + 0.3, false);
  }
  // Scattered dots (v0.27.0): small stones in loose families down the slopes and
  // along the crest, so the wall has scale. High ground only, dressing only.
  { const R = mn_dice(5150); for (let f = 0; f < 26; f++) { const a = R() * 6.28318, t = 0.45 + 0.5 * R(), n = 3 + (R() * 9 | 0);
      for (let i = 0; i < n; i++) { const b = a + (R() + R() - 1) * 0.09, u = Math.max(0.42, Math.min(0.985, t + (R() - 0.7) * 0.4)), r = CRATER_FLOOR + (CRATER_RIM - CRATER_FLOOR) * u, d = 0.45 + 1.5 * Math.pow(R(), 3), m = new THREE.Mesh(mn_pebbleGeo, boulderFloorMat), y = wallY(r, b);
        m.scale.set(d * (0.6 + 0.4 * R()), d * (0.5 + 0.3 * R()), d * (0.6 + 0.4 * R())); m.rotation.set(R() * 6, R() * 6, R() * 6); m.position.set(Math.cos(b) * r, y + d * 0.15, Math.sin(b) * r); mn_merge(m, y); } } }
  // blocks along the crest, in twos and threes, standing against the sky
  { const R = mn_dice(6161); for (let f = 0; f < 24; f++) { const a = (f + R()) / 24 * 6.28318, n = 1 + (R() * 3.4 | 0); for (let i = 0; i < n; i++) { const b = a + (R() - 0.5) * 0.045, r = CRATER_RIM - 0.4 - 2.2 * R(), d = 0.7 + 1.9 * Math.pow(R(), 2), y = wallY(r, b), m = new THREE.Mesh(mn_stoneGeo, boulderFloorMat);
        m.scale.set(d * (0.7 + 0.5 * R()), d * (0.5 + 0.35 * R()), d * (0.7 + 0.5 * R())); m.rotation.set((R() - 0.5) * 0.7, R() * 6, (R() - 0.5) * 0.7); m.position.set(Math.cos(b) * r, y + d * 0.2, Math.sin(b) * r); mn_merge(m, y); } } }
  buildBoulderContacts();   // v0.23.4
  mn_buildBoulders();

  // ============================================================
  // STONES AND PEBBLES (v0.26.0) — replaces the single 9,000-rock litter
  // mesh, which was drawn whole, twice, wherever he looked. Two sizes in
  // chunks: stones (7–22 cm) drawn within 95 m, pebbles (2–7 cm) within
  // 26 m. Thicker round the places he works. No collision: all under 25 cm.
  // ============================================================
  const mn_chunks = [], mn_stoneMat = rockify(new THREE.MeshPhongMaterial({ shininess: 0, color: 0x31302f, flatShading: true }));
  (function () {
    const clear = (x, z) => (x > 4 && x < 47 && z > -8.5 && z < 4.5)                        // hull
      || (x > 18 && x < 26 && z > 0 && z < 15)                                              // hatch path
      || Math.hypot(x - 11.5, z - 7) < 4.4 || Math.hypot(x - 4, z - 4) < 3.4               // Flyer, tanks
      || Math.hypot(x - PEAK_CENTER_X, z - PEAK_CENTER_Z) < PEAK_BASE_R + 0.2
      || [[-44.6, 5, 4.6], [-39.2, 10.6, 4.6], [-32, 9.2, 4.9], [-29.4, 1.8, 4.8]].some(b => Math.abs(x - b[0]) < b[2] && Math.abs(z - b[1]) < b[2]);   // rescue stack
    const SITES = [[8, 3, 34], [-35, 5, 24], [-60, 30, 24], [-75, 80, 16], [-10, -8, 16]];
    const near = (x, z) => { let k = 0; for (const s of SITES) k = Math.max(k, 1 - Math.hypot(x - s[0], z - s[1]) / s[2]); return Math.max(0, Math.min(1, k * 2)); };
    const d = new THREE.Object3D(), R = mn_dice(2027);
    const scatter = (cell, far, geo, count, size) => {
      const bins = new Map();
      for (let k = 0, n = 0; n < count && k < count * 9; k++) {
        // a third of them are dealt straight to the work sites
        let x, z; if (k % 3 === 0) { const s = SITES[Math.floor(R() * SITES.length)], a = R() * 6.2832, q = Math.sqrt(R()) * s[2]; x = s[0] + Math.cos(a) * q; z = s[1] + Math.sin(a) * q; }
        else { const a = R() * 6.2832, q = Math.sqrt(R()) * (CRATER_FLOOR - 3); x = Math.cos(a) * q; z = Math.sin(a) * q; }
        if (far > 50 && k % 11 === 1) { const u = Math.sqrt(R()), s = R() < 0.5 ? -1 : 1; x = -44 + 50 * u; z = -2 - 0.0085 * (x - 8) * (x - 8) + s * (2.6 + 3.2 * R() * R() + u); }                 // turned out by the scar
        else if (far > 50 && k % 29 === 2) { const a = R() * 6.2832, q = 2.3 + 5 * R() * R(); x = -17.5 + Math.cos(a) * q; z = -21 + Math.sin(a) * q; }            // thrown from the fresh crater
        const roll = far > 50 && (k % 11 === 1 || k % 29 === 2) ? R() * 0.15 : R(), rs = R();
        if (clear(x, z)) continue;
        const need = roll - 0.16 - 0.35 * near(x, z) - 0.5 * Math.pow(mn_h2(x / 9, z / 9), 3);
        if (need > 0.7 || (need > 0 && need > 0.7 * lunarFloor.rockAt(x, z))) continue;
        const s = size(rs) * 0.5, key = Math.floor(x / cell) + ',' + Math.floor(z / cell);
        d.position.set(x, -CRATER_DEPTH + floorHeight(x, z) + s * 0.12, z); d.rotation.set(R() * 6.28, R() * 6.28, R() * 6.28);
        d.scale.set(s * (0.8 + R() * 0.45), s * (0.6 + R() * 0.4), s * (0.8 + R() * 0.45)); d.updateMatrix();
        if (!bins.has(key)) bins.set(key, []); bins.get(key).push(...d.matrix.elements); n++;
      }
      for (const L of bins.values()) { const im = new THREE.InstancedMesh(geo, mn_stoneMat, L.length / 16); im.instanceMatrix.array.set(L); im.computeBoundingSphere();
        im.castShadow = im.receiveShadow = true; im.name = 'stones'; root.add(im); mn_chunks.push([im, far + im.boundingSphere.radius]); }
    };
    scatter(42, 54, mn_stoneGeo, 4300, u => 0.07 + 0.15 * u * u * u);
    scatter(16, 22, mn_pebbleGeo, 15000, u => 0.022 + 0.05 * u * u);
  })();
  let mn_oldLitter = true;
  floorGrid.onBeforeRender = (rn, sc, cam) => {              // once a frame, from the ground's own draw
    const p = cam.position; for (const c of mn_chunks) c[0].visible = c[0].boundingSphere.center.distanceTo(p) < c[1];
    if (mn_oldLitter) { mn_oldLitter = false; const o = scene.getObjectByName('surface-litter'); if (o) { o.visible = false; o.count = 0; } }   // superseded by the chunks above
  };

  // ============================================================
  // MARKS (v0.27.0) — what happened here, written on the ground: the
  // wreck's skid scar and thrown soil, swept ground under the Flyer, the
  // paths the robots have worn, one fresh crater with bright rays.
  // The sun never moves, so the light on every groove is baked: the texture
  // holds "how much brighter or darker than flat ground" (0.5 = no change)
  // and is multiplied onto the soil. In shadow it all but vanishes, as real
  // prints do. The mesh borrows the floor grid's own vertices, so it lies
  // exactly on the ground. Two draw calls: the marks, and the old prints.
  // ============================================================
  const mn_CR = { x: -17.5, z: -21, r: 2.3 };                                    // the fresh crater
  const mn_PATHS = [ [[3.2, 5.0], [5.0, 8.6], [10, 9.6], [16, 9.2], [21.5, 8.2], [22, 5.2]],          // tanks to the hatch
                     [[2.6, 5.2], [1.6, 9.0], [1.2, 12.4]],                                          // tanks to the Flyer
                     [[20.6, 8.8], [14, 11.4], [7, 12.6], [2.2, 12.8]] ];                            // hatch to the Flyer
  (function () {
    const N = 1024, SPAN = 96, X0 = -58, Z0 = -46, T = N / SPAN, R = mn_dice(727), H = new Float32Array(N * N), K = new Float32Array(N * N);
    const each = (x0, z0, x1, z1, f) => { const i0 = Math.max(0, Math.floor((x0 - X0) * T)), i1 = Math.min(N - 1, Math.ceil((x1 - X0) * T)), j0 = Math.max(0, Math.floor((z0 - Z0) * T)), j1 = Math.min(N - 1, Math.ceil((z1 - Z0) * T));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(X0 + (i + 0.5) / T, Z0 + (j + 0.5) / T, j * N + i); };
    const n1 = (v, s) => { const i = Math.floor(v), f = v - i, h = lunarFloor.hash; return h(i + 400, s + 300) * (1 - f) + h(i + 401, s + 300) * f; }, n2 = mn_h2;
    // the scar: she came in from -x, touched, bounced, and ploughed to a stop
    const cz = (x) => -2 - 0.0085 * (x - 8) * (x - 8);
    each(-56, -42, 9, 8, (x, z, o) => { const u = _ss(-56, -22, x), d = (z - cz(x)) / Math.sqrt(1 + Math.pow(0.017 * (x - 8), 2)), hit = 0.35 + 0.65 * _ss(0.30, 0.55, n1(x / 6.5 + 3, 1) + u * 0.35), w = (2.0 + 1.9 * u) * (0.85 + 0.3 * n1(x / 3, 2)), k = Math.abs(d) / w;
      if (k > 2.6) return; const a = u * hit;
      if (k < 1.15) { const b = 1 - _ss(0.8, 1.15, k); K[o] -= a * b * (0.30 + 0.34 * (n1(d / 0.33 + n1(x / 9, 4) * 2, 3) - 0.35)); H[o] += a * b * (0.10 * (n1(x / 0.9 + d * 0.25, 5) - 0.5) + 0.16 * (n2(x / 1.9, z / 1.1) - 0.5)); }      // grooves run with her, chatter runs across
      const e = Math.exp(-Math.pow((k - 1.28) / 0.22, 2)); H[o] += a * e * (0.10 + 0.36 * n2(x / 1.3 + 30, z / 1.3) + 0.14 * n2(x / 0.45, z / 0.45 + 9)); K[o] += a * e * 0.06; });                                          // lumpy berms
    const ray = (x, z, ang, len, wid, amt, r0) => { const c = Math.cos(ang), s = Math.sin(ang), L = len + 1; each(Math.min(x, x + c * L) - 1, Math.min(z, z + s * L) - 1, Math.max(x, x + c * L) + 1, Math.max(z, z + s * L) + 1, (px, pz, o) => {
      const l = (px - x) * c + (pz - z) * s, q = (pz - z) * c - (px - x) * s, f = l / len; if (f < 0 || f > 1) return; const w = wid * (0.5 + 0.9 * f), k = Math.exp(-q * q / (w * w)) * (1 - f) * _ss(0, r0 / len, l / len) * (0.35 + 0.9 * n2(px / 0.8 + x, pz / 0.8)); K[o] += amt * k; }); };
    for (let i = 0; i < 38; i++) { const x = -42 + 48 * Math.sqrt(R()), s = R() < 0.5 ? -1 : 1, z = cz(x) + s * 3.6; ray(x, z, s * (0.45 + 0.8 * R()), 3 + 8 * R() * R(), 0.22 + 0.4 * R(), (R() < 0.75 ? 0.34 : -0.26), 0.4); }
    // under the Flyer: dust blown off in streaks, packed soil left behind
    each(-13, 7, 7, 27, (x, z, o) => { const dx = x + 3, dz = z - 17, d = Math.hypot(dx, dz), g = Math.atan2(dz, dx) / 6.28318 * 72 + 72; if (d > 9.5) return;
      const st = n1(g, 11) * 0.65 + n1(g * 3.1, 12) * 0.35, f = _ss(1.2, 3, d) * (1 - _ss(4.2 + 4.5 * n1(g * 0.5, 13), 9.5, d)); K[o] += f * (st - 0.45) * 0.75 + 0.14 * (1 - _ss(1.5, 3.4, d)); H[o] += f * (st - 0.5) * 0.10; });
    // trodden paths: darker, dished, scuffed
    for (const P of mn_PATHS) for (let k = 0; k < P.length - 1; k++) { const [ax, az] = P[k], [bx, bz] = P[k + 1], l = Math.hypot(bx - ax, bz - az), c = (bx - ax) / l, s = (bz - az) / l;
      each(Math.min(ax, bx) - 1.6, Math.min(az, bz) - 1.6, Math.max(ax, bx) + 1.6, Math.max(az, bz) + 1.6, (x, z, o) => { const t = Math.max(0, Math.min(l, (x - ax) * c + (z - az) * s)), d = Math.hypot(x - ax - c * t, z - az - s * t) + (n2(x / 1.4, z / 1.4) - 0.5) * 0.7;
        const f = 1 - _ss(0.25, 1.15, d); if (f > 0) K[o] = Math.min(K[o], -f * (0.20 + 0.30 * n2(x / 0.6, z / 0.6))); }); }
    // the fresh crater: sharp bowl, blocky lip, uneven rays
    const C = mn_CR; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + (R() - 0.5) * 0.35; ray(C.x + Math.cos(a) * C.r * 0.9, C.z + Math.sin(a) * C.r * 0.9, a + (R() - 0.5) * 0.12, C.r * (2 + 6 * Math.pow(R(), 1.6)), 0.14 + 0.30 * R(), 0.70, 1.6); }
    each(C.x - 8, C.z - 8, C.x + 8, C.z + 8, (x, z, o) => { const a = Math.atan2(z - C.z, x - C.x), d = Math.hypot(x - C.x, z - C.z) / C.r / (1 + 0.07 * Math.sin(3 * a + 1) + 0.04 * Math.sin(7 * a)); if (d > 3) return;
      if (d < 1) H[o] += C.r * 0.24 * (d * d * 1.3 - 1) + (n2(x / 0.5, z / 0.5) - 0.5) * 0.12; else { const k = Math.max(0, 1 - (d - 1) / 0.9); H[o] += C.r * 0.24 * 0.3 * k * k + k * (n2(x / 0.4, z / 0.4) - 0.5) * 0.16; }
      K[o] += 0.20 * Math.exp(-Math.pow(d / 1.35, 4)); });
    // bake: slope toward the sun, own shadow, tone
    const D = new Uint8Array(N * N), used = new Uint8Array(N * N >> 6), M = N >> 3, tan = Math.tan(17 * Math.PI / 180) / T;
    for (let j = 0, o = 0; j < N; j++) { let sh = -9; for (let i = N - 1; i >= 0; i--) { o = j * N + i; const h = H[o]; sh -= tan; let lit = 1; if (h >= sh) sh = h; else lit = Math.max(0, 1 - (sh - h) * 14);
        const sx = (H[Math.min(N - 1, i + 1) + j * N] - H[Math.max(0, i - 1) + j * N]) * T / 2, k = K[o]; let v = 0.5;
        if (sx || k || lit < 1) v = 0.5 * Math.pow(Math.max(0.03, (1 - 3.27 * sx) / Math.sqrt(1 + sx * sx)) * (0.12 + 0.88 * lit), 0.42) * (1 + k * 0.55);
        const q = Math.max(22, Math.min(164, Math.round(v * 255))); D[o] = q; if (q < 124 || q > 131) used[(j >> 3) * M + (i >> 3)] = 1; } }
    const tex = new THREE.DataTexture(D, N, N, THREE.RedFormat); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
    // only the ground triangles that carry a mark
    const g = new THREE.BufferGeometry(), P = floorGrid.geometry.attributes.position, src = floorGrid.geometry.index.array, I = [], near = new Map(); g.setAttribute('position', P); g.setAttribute('normal', floorGrid.geometry.attributes.normal);      // borrowed, not copied
    const hit = (x0, z0, x1, z1) => { const a = Math.floor((x0 - X0) * T) >> 3, b = Math.floor((x1 - X0) * T) >> 3, c = Math.floor((z0 - Z0) * T) >> 3, d = Math.floor((z1 - Z0) * T) >> 3; if (a < 0 || c < 0 || b >= M || d >= M) return false; for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if (used[j * M + i]) return true; return false; };
    for (let t = 0; t < src.length; t += 3) { const a = src[t], b = src[t + 1], c = src[t + 2], x = P.getX(a), z = P.getZ(a); if (x < X0 || x > X0 + SPAN || z < Z0 || z > Z0 + SPAN) continue;
      const x1 = P.getX(b), x2 = P.getX(c), z1 = P.getZ(b), z2 = P.getZ(c); if (hit(Math.min(x, x1, x2), Math.min(z, z1, z2), Math.max(x, x1, x2), Math.max(z, z1, z2))) { I.push(a, b, c); const k = Math.floor((x + x1 + x2) / 4.5) + ',' + Math.floor((z + z1 + z2) / 4.5); if (!near.has(k)) near.set(k, []); near.get(k).push([a, b, c]); } }
    g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(X0 + SPAN / 2, -CRATER_DEPTH, Z0 + SPAN / 2), SPAN * 0.71);
    const stamp = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
    const marks = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({ uniforms: { t: { value: tex } }, vertexShader: `varying vec2 q; void main(){ q = (position.xz - vec2(${X0}.0, ${Z0}.0)) / ${SPAN}.0; vec4 mvPosition = vec4(position, 1.0); mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition; }`,
      fragmentShader: `uniform sampler2D t; varying vec2 q; void main(){ gl_FragColor = vec4(vec3(texture2D(t, q).r), 1.0); }` }, stamp)));
    marks.name = 'ground-marks'; marks.renderOrder = -0.6; root.add(marks);
    // old robot prints, worn soft: a pressed cross with its sun side dark and its far lip bright
    const n = 32, pd = new Uint8Array(n * n), hp = new Float32Array(n * n), arm = (a, b) => _ss(0.80, 0.62, Math.abs(a)) * _ss(0.36, 0.20, Math.abs(b));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1; hp[j * n + i] = -Math.max(arm(u, v), arm(v, u)); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, sx = (i > 0 && i < n - 1) ? hp[o + 1] - hp[o - 1] : 0; pd[o] = Math.max(34, Math.min(178, 127.5 - sx * 230 + hp[o] * 44)); }
    const pt = new THREE.DataTexture(pd, n, n, THREE.RedFormat); pt.magFilter = THREE.LinearFilter; pt.minFilter = THREE.LinearMipmapLinearFilter; pt.generateMipmaps = true; pt.needsUpdate = true;
    const A = [], pg = new THREE.PlaneGeometry(0.29, 0.29); pg.rotateX(-Math.PI / 2);
    for (const Q of mn_PATHS) for (let pass = 0; pass < 7; pass++) { const side = (R() - 0.5) * 0.9; let foot = 1, carry = R() * 0.4;
      for (let k = 0; k < Q.length - 1; k++) { const [ax, az] = Q[k], [bx, bz] = Q[k + 1], l = Math.hypot(bx - ax, bz - az), c = (bx - ax) / l, s = (bz - az) / l; let t = carry;
        for (; t < l; t += 0.42 + R() * 0.05) { foot = -foot; const w = side + 0.28 * Math.sin(t * 0.5 + pass * 2) + foot * 0.16; if (R() < 0.28) continue; A.push(ax + c * t - s * w, az + s * t + c * w); } carry = t - l; } }
    const im = new THREE.InstancedMesh(pg, new THREE.ShaderMaterial(Object.assign({ uniforms: { t: { value: pt } }, vertexShader: 'varying vec2 q; void main(){ q = uv; vec4 w = instanceMatrix * vec4(position, 1.0); q.y = 1.0 - q.y; gl_Position = projectionMatrix * modelViewMatrix * w; }',
      fragmentShader: 'uniform sampler2D t; varying vec2 q; void main(){ gl_FragColor = vec4(vec3(texture2D(t, q).r), 1.0); }' }, stamp, { polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), A.length / 2), m4 = new THREE.Matrix4();
    // each print lies in the plane of the very triangle under it, and is never turned: its light is baked
    let live = 0; const lay = (x, z) => { const i0 = Math.floor(x / 1.5), j0 = Math.floor(z / 1.5); for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) for (const [a, b, c] of near.get(i + ',' + j) || []) {
        const ax = P.getX(a), az = P.getZ(a), ux = P.getX(b) - ax, uz = P.getZ(b) - az, vx = P.getX(c) - ax, vz = P.getZ(c) - az, D = ux * vz - vx * uz, s = ((x - ax) * vz - vx * (z - az)) / D, t = (ux * (z - az) - (x - ax) * uz) / D; if (s < 0 || t < 0 || s + t > 1) continue;
        const y0 = P.getY(a), uy = P.getY(b) - y0, vy = P.getY(c) - y0, gx = (uy * vz - vy * uz) / D, gz = (ux * vy - vx * uy) / D; m4.set(1, 0, 0, x, gx, 1, gz, y0 + s * uy + t * vy + 0.004, 0, 0, 1, z, 0, 0, 0, 1); im.setMatrixAt(live++, m4); return; } };
    for (let i = 0; i < A.length; i += 2) lay(A[i], A[i + 1]); im.count = live;
    im.computeBoundingSphere(); im.name = 'old-robot-prints'; im.renderOrder = -0.5; root.add(im);
  })();

  // Outer-zone boulder helper retained for the outer plain.
  function bigRock(x, z, sx, sy, sz, ry, mat, shadow) {
    const SCALE = 0.7;
    sx *= SCALE; sy *= SCALE; sz *= SCALE;
    const r = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), mat);
    r.position.set(x, outerHeight(x, z) + sy * 0.2 - 0.18, z);
    r.scale.set(sx, sy, sz);
    r.rotation.set(rng(x*z+1)*0.3, ry, rng(x+z+2)*0.3);
    if (shadow !== false) { r.castShadow = true; r.receiveShadow = true; }
    root.add(r);
  }


  // Outer plain boulders (with colliders for the larger ones, so player can't run through them)
  for (let i = 0; i < 50; i++) {
    const a = rng(i + 1000) * Math.PI * 2;
    const r = 30 + rng(i + 1100) * 80;
    const sy = 0.4 + rng(i + 1200) * 1.4;
    const xPos = Math.cos(a)*r, zPos = Math.sin(a)*r;
    if (r < CRATER_RIM + 2.5) continue;
    const sx = 0.5 + rng(i + 1300) * 0.7;
    const sz = 0.5 + rng(i + 1400) * 0.7;
    const mat = r > 60 ? M.outerRock : (rng(i + 1600) < 0.5 ? M.rockMid : M.rockLight);
    bigRock(xPos, zPos, sx, sy, sz, rng(i + 1500)*6.28, mat, false);
    if (sy > 1.0 && r < 55) addCollider(xPos, zPos, Math.max(sx, sz) * 0.75, sy * 1.1);
  }
  // (Surface stippling stones removed — 200 small bumps at radii
  // 28–128m were left over from the old smaller-crater scale. Placed
  // via outerHeight(x,z) which returns 0 inside the rim, they ended
  // up floating at y=0 — exactly 35m above the new crater floor.
  // Outer plain texture comes from the heightfield itself plus the
  // hand-placed boulders above; this loop is no longer needed.)

  // (Hand-placed secondary craters removed — the outer heightfield
  // now carries hundreds of crater depressions baked into vertex
  // elevation. See OUTER_CRATERS / outerHeight earlier in the file.)

  // ============================================================
  // LAVA TUBE TUNNEL — a dark opening in the inner wall of the main
  // crater. Lava tubes are real on the moon, formed by ancient flows
  // draining and leaving hollow conduits. We pick a position partway
  // up the inner crater wall and embed a black aperture flush with
  // the slope, framed by a thicker stone lip so it reads as a hole
  // rather than a flat decal.
  // ============================================================
  const TUNNEL_ANGLE = -Math.PI * 0.45;   // bearing in radians (south-west of crater centre)
  const TUNNEL_WALL_T = 0.45;             // 0=at floor, 1=at rim. Halfway up the wall.
  const TUNNEL_WIDTH = 2.4;               // metres
  const TUNNEL_HEIGHT = 1.8;              // metres
  const tunnelGroup = new THREE.Group();
  {
    // Position on the wall: use wallY for the same elevation the
    // wall surface itself produces, so the decal sits flush.
    const r_at = CRATER_FLOOR + (CRATER_RIM - CRATER_FLOOR) * (1 - TUNNEL_WALL_T);
    const y_at = wallY(r_at, TUNNEL_ANGLE);
    const tx = Math.cos(TUNNEL_ANGLE) * r_at;
    const tz = Math.sin(TUNNEL_ANGLE) * r_at;
    // Outward-facing normal of the wall is the inverse radial vector
    // (because we're inside looking out at the wall). Aperture sits a
    // hair off the wall surface so it doesn't z-fight.
    // Black aperture — slight elliptical shape, very dark
    const apGeo = new THREE.CircleGeometry(1, 18);
    const apPos = apGeo.attributes.position;
    for (let i = 0; i < apPos.count; i++) {
      const xV = apPos.getX(i), yV = apPos.getY(i);
      apPos.setX(i, xV * (TUNNEL_WIDTH / 2));
      apPos.setY(i, yV * (TUNNEL_HEIGHT / 2));
    }
    const aperture = new THREE.Mesh(
      apGeo,
      new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide })
    );
    aperture.position.set(tx, y_at + TUNNEL_HEIGHT * 0.45, tz);
    // Face inward (toward crater centre) so the dark side is visible
    aperture.lookAt(0, y_at + TUNNEL_HEIGHT * 0.45, 0);
    tunnelGroup.add(aperture);
    // Stone frame — slightly larger ring, lighter than the wall, gives
    // the entrance a chunky "framed" look like a tube collapse
    const frameGeo = new THREE.RingGeometry(1.0, 1.35, 18, 1);
    const fpos = frameGeo.attributes.position;
    for (let i = 0; i < fpos.count; i++) {
      const xV = fpos.getX(i), yV = fpos.getY(i);
      const r = Math.hypot(xV, yV);
      const a = Math.atan2(yV, xV);
      // Stretch into ellipse + lump it
      const targetR = r;
      const ex = Math.cos(a) * targetR * (TUNNEL_WIDTH / 2);
      const ey = Math.sin(a) * targetR * (TUNNEL_HEIGHT / 2);
      const lump = (rng(i * 13 + 99) - 0.5) * 0.15;
      fpos.setX(i, ex + Math.cos(a) * lump);
      fpos.setY(i, ey + Math.sin(a) * lump);
    }
    const frame = new THREE.Mesh(
      frameGeo,
      new THREE.MeshPhongMaterial({
        shininess: 0, color: 0x4a4540, flatShading: true, side: THREE.DoubleSide
      })
    );
    frame.position.copy(aperture.position);
    frame.lookAt(0, y_at + TUNNEL_HEIGHT * 0.45, 0);
    // Pull frame slightly outward (toward wall) so it sits behind the aperture
    const outDir = new THREE.Vector3(tx, 0, tz).normalize();
    frame.position.add(outDir.multiplyScalar(0.02));
    tunnelGroup.add(frame);
  }
  craterContents.add(tunnelGroup);
  // Expose tunnel position globally for robot AI
  const TUNNEL_POS = {
    x: Math.cos(TUNNEL_ANGLE) * CRATER_FLOOR,
    z: Math.sin(TUNNEL_ANGLE) * CRATER_FLOOR,
  };
  // Position on the crater floor about 3m inside the tunnel — robot 1
  // walks here to "investigate" and stands looking outward at the
  // dark aperture above
  const TUNNEL_APPROACH = {
    x: Math.cos(TUNNEL_ANGLE) * (CRATER_FLOOR - 3.0),
    z: Math.sin(TUNNEL_ANGLE) * (CRATER_FLOOR - 3.0),
  };

  // ============================================================
  // STUDY ROCK — a distinctive boulder robot 0 returns to and
  // studies. Slightly larger and lighter than the surrounding rocks
  // so the player can pick it out as "the one the robot keeps
  // looking at". Marker boulder + position record.
  // ============================================================
  const STUDY_ROCK_POS = { x: -10.5, z: -7.5 };
  {
    const matStudy = rockify(new THREE.MeshPhongMaterial({
      shininess: 0, color: 0xa89888, flatShading: true
    }));
    const stoneGeo = mn_rocks[2];
    const stone = new THREE.Mesh(stoneGeo, matStudy);
    const baseFloorY = -CRATER_DEPTH + floorHeight(STUDY_ROCK_POS.x, STUDY_ROCK_POS.z);
    stone.position.set(STUDY_ROCK_POS.x, baseFloorY + 0.45, STUDY_ROCK_POS.z);
    stone.scale.set(0.95, 0.62, 0.85);
    stone.rotation.set(0.18, 0.6, 0.1);
    stone.castShadow = true;
    stone.receiveShadow = true;
    root.add(stone);
    addRockField(stone, 1.3);                  // v0.24.3: it had no collision at all — a metre-high rock he walked through
    // Small companion fragment so it reads as an "interesting outcrop"
    const frag = new THREE.Mesh(stoneGeo, matStudy);
    const fragX = STUDY_ROCK_POS.x + 0.7, fragZ = STUDY_ROCK_POS.z + 0.4;
    const fragFloorY = -CRATER_DEPTH + floorHeight(fragX, fragZ);
    frag.position.set(fragX, fragFloorY + 0.20, fragZ);
    frag.scale.set(0.30, 0.20, 0.35);
    frag.rotation.set(0.4, 1.2, 0.2);
    frag.castShadow = true;
    root.add(frag);
  }
  // Approach point — robot stands ~1.2m back from the rock so its
  // arms can reach forward without clipping into the boulder
  const STUDY_APPROACH = {
    x: STUDY_ROCK_POS.x + 1.2,
    z: STUDY_ROCK_POS.z + 0.6,
  };

