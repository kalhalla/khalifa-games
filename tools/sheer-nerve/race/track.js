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
  // ---- a town on the hill: streets, stairs, an alley, a market, rooftops, and one house whose front door is open
  const street = (n, load, grade) => { const a = s; bends(n, load+hard, grade, 24, 46, 'street'); K.twists.pop(); weave(a+16, s-14, Math.round((s-a)/30), 3.5, ['crates','barrel','pot','car','cart']); };
  const lane = L => { const a = s; to(L, -.05*L, -.05); mark('street', a, s); };
  const stairs = () => { const a = s, n = 2+(rnd()*2|0); to(14, -.7, -.05); for (let i = 0; i < n; i++) { const st = R(.42,.54), L = R(11,17), b = s; to(3, -st*2, -st); to(L, -st*L, -st); K.stairs.push({ a:b+.6, b:s+.9 }); to(5, -st*2, -.04); to(R(8,14), -.6, -.03); } mark('stairs', a, s); K.plan.push('stairs'+n); };
  const alley = () => { const a = s; side = -side; const h = side*R(10,18); for (const g of [h, -h*.8, 0]) { heads.push([s, s+30, g*DEG]); to(30, -1.6, -.05); } mark('alley', a+8, s-4); K.zones.splice(K.zones.length-1, 0, { kind:'street', a, b:s, w:3.7, E:4.7, L:6, R:6 }); K.plan.push('alley'); };
  const market = () => { const a = s, L = R(105,130); to(L, -.055*L, -.05); mark('market', a, s); weave(a+16, s-10, Math.round(L/17), 3.9, ['stall','cart','crates','barrel','stall']); K.plan.push('market'); };
  const roofs = () => { const a = s, z = K.zones.length; to(16, 2.2, .2); to(8, 1.1, 0); const b = s; roofy = true; links(Math.min(3, Math.floor(planet)), R(30,38)); roofy = false; for (const q of K.zones.slice(z)) { if (q.kind === 'open') Object.assign(q, q.b >= s-1 ? { kind:'street', w:3.7, E:4.7, L:6, R:6 } : { kind:'roof', w:3.1, E:3.6, L:-8, R:-8 }); else if (q.kind === 'pad') q.L = q.R = -8; } K.zones.splice(z, 0, { kind:'street', a, b:s, w:3.7, E:4.7, L:6, R:6 }); const p = K.pads[K.pads.length-1]; K.roofs.push({ a:b-2, b:s-26 }); K.plan.push('roofs'); };
  const house = () => { const a = s; to(22, -1, -.03); const h0 = s; to(34, -.5, 0); K.tunnels.push({ a:h0, b:s, house:1 }); const h1 = s; rollOff(R(2.2,3.2), true); mark('street', a, s); K.zones.push({ kind:'house', a:h0-4, b:h1-2, w:2.3, E:3.3, L:8, R:8 }); K.plan.push('house'); };
  const town = () => {
    lane(24); const t0 = s-24, p = ['stairs','alley','market','roofs','house','stairs']; for (let i = p.length-1; i > 0; i--) { const j = rnd()*(i+1)|0; [p[i], p[j]] = [p[j], p[i]]; } { const i = p.indexOf('stairs'), j = p.lastIndexOf('stairs'); if (j-i === 1) { const k = (j+2)%6; [p[j], p[k]] = [p[k], p[j]]; } }
    street(2, .40, -.06); p.forEach(q => { ({ stairs, alley, market, roofs, house })[q](); street(1+(rnd() < .4 ? 1 : 0), .44, -R(.05,.09)); }); lane(18); K.town = { a:t0, b:s }; };
