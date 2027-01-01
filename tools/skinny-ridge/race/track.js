  // ---- pieces the race page adds: spines, esses, drop-offs, tunnels
  // a straight blade of rock, much thinner than the ridges that bend. The blur in the shape narrows you in and lets you out again
  const spineW = Math.max(.85, 1.2-.12*(planet-1))*S.R/100;
  const spine = L => { const a = s; to(L*.5, -.05*L*.5, -.03); to(L*.5, -.07*L*.5, -.06); K.zones.push({ kind:'ridge', a, b:s, w:spineW, E:spineW+.55, L:-R(36,54), R:-R(36,54) }); K.plan.push('spine'); };
  // left, right, left, right, with no time to sit up
  const esses = n => { const a = s; let h = 0; for (let i = 0; i <= n; i++) { side = -side; const h1 = i === n ? 0 : side*R(28,44)*clamp(20/v,.55,1), d = Math.abs(h1-h)*DEG, L = Math.max(26, 1.5*d*v*v/((.51+hard)*R(.85,1)*26)); heads.push([s, s+L, h1*DEG*S.T/100]); to(L, (m-.055)/2*L, -.055); h = h1; } K.twists.push([a, s-12]); mark('bench', a, s); K.plan.push('esses'); };
  // a drop-off: planks to the edge, then nothing. No strip, no jump: you just roll off and land on the slope below
  const rollOff = (h, last) => { K.decks.push({ s, h }); const vv = clamp(v,12,30), D = vv*Math.sqrt(2*h/S.G); m = -.3; to(.35, -h*.82, -.3, 1); const run = Math.max(16, D*1.25); to(run, -.2*run-h*.18, -.16); to(last ? 26 : 12, last ? -1.6 : -.8, last ? -.05 : 0); };
  const ledge = (h, last) => { const a = s; to(30, -.9, 0); rollOff(h, last); mark('open', a, s); };
  const ledges = () => { const n = 2+(rnd()*2|0); for (let i = 0; i < n; i++) ledge(1.9+1*i+R(0,.5), i === n-1); K.plan.push('ledges'+n); };
  // a tunnel through a spur of rock. Curved: you cannot see the far end. Straight: it spits you out on a spine
  const tunnel = curved => {
    const z0 = s; to(26, -1.5, -.05); const a = s;
    if (curved) { side = -side; const h = side*R(26,38)*clamp(20/v,.5,1); for (const g of [h,0]) { const L = Math.max(34, 1.5*Math.abs(h)*DEG*v*v/((.42+hard)*26)); heads.push([s, s+L, g*DEG*S.T/100]); to(L, (m-.06)/2*L, -.06); } } else to(R(44,58), -2.8, -.05);
    const b = s; K.tunnels.push({ a, b }); K.zones.push({ kind:'tunnel', a:a-13, b:b+(curved ? 13 : 6), w:3.9, E:5.2, L:R(23,29), R:R(23,29) }); if (!curved) { to(16, -.9, -.05); spine(R(58,76)); } to(24, -1.2, -.05); K.zones.unshift({ kind:'open', a:z0, b:s, w:4.5, E:9.5, L:-R(12,24), R:-R(12,24) }); K.plan.push(curved ? 'tunnel~' : 'tunnel');
  };
  // ---- things in the way. d is across, w half the width, l half the length, h how tall. go is the clear line past it
  const block = (kind, at0, d, side1) => { const [w, l, h] = { rock:[R(.7,1.05),.8,1.3], crates:[.75,.6,1.5], barrel:[.42,.42,1.1], pot:[.45,.45,1.2], cart:[.75,1.2,1.5], car:[.95,2,1.5], stall:[.9,1.2,2.4] }[kind]; K.blocks.push({ kind, s:at0, d, w, l, h, r:rnd(), go:side1 ? d+side1*(w+1.15) : d > 0 ? d-w-1.15 : d+w+1.15 }); };
  // n of them between a and b, left then right, so there is always a line and never a straight one
  const weave = (a, b, n, wd, kinds) => { let q = rnd() < .5 ? -1 : 1; const gap = (b-a)/n, room = v*1.22; if (gap < room) n = Math.max(1, Math.floor((b-a)/room)); for (let i = 0; i < n; i++, q = -q) block(pick(kinds), a+(b-a)*(i+.5)/n, q*R(.15,.45)*wd); };
  // ---- a race down through a town: painted stairs, alleys, rooftops, somebody's house, a shipping container, and the square at the bottom
  const street = (n, load, grade) => { const a = s; bends(n, load+hard, grade, 24, 46, 'street'); K.twists.pop(); weave(a+16, s-14, Math.round((s-a)/30), 3.5, ['crates','barrel','pot','car','cart']); };
  const lane = L => { const a = s; to(L, -.05*L, -.05); mark('street', a, s); };
  const asStreet = (a, z, w = 3.7) => { for (const q of K.zones.slice(z)) Object.assign(q, { kind:'street', w, E:w+1, L:UP*16, R:-UP*14 }); };
  const UP = rnd() < .5 ? 1 : -1;
  const stairs = n => { const a = s; to(16, -.8, -.05); for (let i = 0; i < n; i++) { const st = R(.44,.56), L = R(13,20), b = s; to(3, -st*2, -st); to(L, -st*L, -st); K.stairs.push({ a:b+.6, b:s+.9 }); to(5, -st*2, -.04); to(R(8,13), -.6, -.03); } mark('stairs', a, s); K.plan.push('stairs'+n); };
  const alley = () => { const a = s; side = -side; const h = side*R(12,20); for (const g of [h, -h*.8, h*.5, 0]) { heads.push([s, s+28, g*DEG]); to(28, -2.0, -.07); } mark('street', a, s); mark('alley', a+8, s-4); K.plan.push('alley'); };
  const market = () => { const a = s, L = R(100,125); to(L, -.055*L, -.05); mark('market', a, s); weave(a+16, s-10, Math.round(L/17), 3.9, ['stall','cart','crates','barrel','stall']); K.plan.push('market'); };
  // steps between the houses, wide enough for one bike, turning hard at every landing. The rattle holds your speed down
  const snicket = n => { const a = s; rattle = true; to(20, -1.0, -.05); let sg = rnd() < .5 ? -1 : 1, h = 0; const b = s;
    for (let i = 0; i <= n; i++) { const st = R(.36,.46), L = R(7,11), c = s; to(2, -st, -st); to(L, -st*L, -st); K.stairs.push({ a:c+.3, b:s+.5, tight:1 }); if (i === n) { to(3, -st*1.2, -.05); break; }
      const h1 = i === n-1 ? 0 : sg*R(27,38), d = Math.abs(h1-h)*DEG, T = Math.max(9, 1.5*d*v*v/((.50+hard*.5)*26)); sg = -sg; to(1.5, -st*.9, -.12); heads.push([s-1, s-1+T, h1*DEG]); to(T, -.12*T, -.10); h = h1; }
    K.slow.push({ a:a+2, b:s }); rattle = false; const e = s; to(10, -.6, -.05); mark('street', a, s); mark('snicket', b-5, e); K.plan.push('steps'+n); };
  // a ramp standing in the street. kick: it throws you on to the roof behind it, no button needed. Otherwise it eases you on to a wall top
  const ramp = (h, w, E, kick, from, w1, E1) => { const a = s, y0 = from === undefined ? y : from, [w0, E0] = from === undefined ? [3.7,4.7] : [w,E]; to(5, .7, .3); if (kick) to((h-.7)/.33, h-.7, .34); else { to((h-1.5)/.3, h-1.5, .3); to(7, .8, 0); } K.zones.push({ kind:'ramp', a, b:s, w, E, L:-8, R:-8 }); const q = { a, b:s, w, E, w0, E0, w1, E1, y0, h, kick }; K.ramps.push(q); K.roofs.push({ a, b:s+(kick ? .3 : 0), sa:.3, sb:.3, ramp:q, y0 }); if (kick) to(.35, -.6, -.02, 1); return q; };
  const onRoof = (a, b, w, E) => K.zones.push({ kind:'roof', a, b, w, E, L:-8, R:-8 });
  // the first taste: up the ramp, along a roof, down on to the next one, off the end into the street. Nothing to get wrong but the edges
  const hop = () => { const z0 = s; to(30, -1.2, -.03); mark('street', z0, s); ramp(R(4.3,4.8), 1.9, 2.4, 1, undefined, 3.8, 4.3); const a = s; to(R(40,46), -1, -.03); rollOff(R(1.3,1.7)); K.decks[K.decks.length-1].roof = 1; to(8, -.3, -.03); const b = s; onRoof(a, b+10, 3.8, 4.3); rollOff(R(3.1,3.7), true); K.decks[K.decks.length-1].roof = 1; K.roofs.push({ a:a-.05, b, sa:.3, sb:.3 }); mark('street', b+.5, s); K.plan.push('hop'); };
  // along the top of a wall: the street on one side, nothing on the other. on: it runs straight into a ramp for the rooftops
  const wallTop = (L, w, turn, on) => { const z0 = s; to(18, -.9, -.03); mark('street', z0, s); ramp(3, w+.75, w+1.05, 0, undefined, w, w+.32); const a = s, E = w+.32; if (turn) { const g = (rnd() < .5 ? -1 : 1)*turn*DEG; heads.push([s+8, s+L*.5, g], [s+L*.5, s+L-8, 0]); } to(L*.5, -.03*L*.5, -.03); to(L*.5, -.03*L*.5, on ? 0 : -.03); const b = s; K.zones.push({ kind:'wall', a, b:b+(on ? 0 : 9), w, E, L:-8, R:-8 }); K.roofs.push({ a, b, sa:.3, sb:.3, wall:1, w, E, on }); K.plan.push('wall'); if (on) return; rollOff(R(2.0,2.5), true); K.decks[K.decks.length-1].roof = 2; mark('street', b+.5, s); };
  // up on to the roofs, roof to roof, then down to the road
  const roofs = low => { ramp(low === undefined ? R(4.4,4.8) : 2.4, 1.9, 2.4, 1, low, 3.1, 3.6); const z = K.zones.length, b = s, n = Math.min(4, Math.max(3, Math.floor(planet))); to(30, -.9, -.03); onRoof(b, s, 3.1, 3.6); roofy = true; links(n, R(20,26)); roofy = false; const g = K.gaps[K.gaps.length-1];
    for (const q of K.zones.slice(z)) { if (q.a > g.a-1) Object.assign(q, { kind:'street', w:3.7, E:4.7, L:6, R:6 }); else if (q.kind === 'open') Object.assign(q, { kind:'roof', w:3.1, E:3.6, L:-8, R:-8 }); else if (q.kind === 'pad') q.L = q.R = -8; } K.roofs.push({ a:b-.05, b:(g.a+g.b)/2, sa:.3 }); K.plan.push('roofs'+n); };
  const through = (what, L, w, h) => { const a = s; if (what === 2) { to(20, -.9, 0); to(9, 1.0, .1); to(5, .25, 0); } else to(22, -1, -.03); const h0 = s; to(L, what === 2 ? -.1 : -.5, 0); K.tunnels.push({ a:h0, b:s, house:what }); const h1 = s; rollOff(h, true); mark('street', a, s); K.zones.push({ kind:'house', a:h0-4, b:h1-1, w, E:w+(what === 2 ? .35 : .9), L:8, R:8 }); K.plan.push(what === 2 ? 'container' : 'house'); };
  const town = () => {
    K.zones.length = 0; K.twists.length = 0; mark('street', -200, s); K.town = { a:-60, b:0, up:UP }; const p = ['alley','market','house','container']; for (let i = p.length-1; i > 0; i--) { const j = rnd()*(i+1)|0; [p[i], p[j]] = [p[j], p[i]]; }
    const go = { alley, market, house:() => through(1, 30, 2.1, R(2.2,3.2)), container:() => through(2, 12.2, 1.55, R(1.6,2.2)) }, road = () => street(1, .44, -R(.06,.10));
    const thin = Math.max(.7, .95-.06*(planet-1));
    stairs(2); hop(); road(); snicket(3); wallTop(R(38,46), 1.1, 0); go[p[0]](); wallTop(R(46,56), thin+.1, 0, 1); roofs(y-3); stairs(2); go[p[1]](); snicket(4); wallTop(R(54,66), thin, R(7,11)); go[p[2]](); road();
    // the last jump, off a ramp as high as a house, down into the square
    const z = K.zones.length; drop(R(3,4.5), R(15,19), R(30,36), 'slope'); asStreet(0, z, 4.1); const q0 = s; to(62, -2.0, -.02); mark('plaza', q0-8, s); K.town.sq = { a:q0-8, b:s }; lane(18);
    // off the sea wall, down the beach and into the barrel of a breaking wave
    const w0 = s; rollOff(2.3, true); to(92, -2.2, -.02); mark('beach', w0+1, s+24); Object.assign(K.town, { wall:w0, fl:w0+66, sea:s+24, b:s+24 }); K.plan.push('beach'); };
