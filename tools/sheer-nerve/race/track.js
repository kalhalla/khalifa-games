  // ---- pieces the race page adds: spines, esses, drop-offs, tunnels
  // a straight blade of rock, much thinner than the ridges that bend. The blur in the shape narrows you in and lets you out again
  const spineW = Math.max(.85, 1.2-.12*(planet-1))*S.R/100;
  const spine = L => { const a = s; to(L*.5, -.05*L*.5, -.03); to(L*.5, -.07*L*.5, -.06); K.zones.push({ kind:'ridge', a, b:s, w:spineW, E:spineW+.55, L:-R(36,54), R:-R(36,54) }); K.plan.push('spine'); };
  // left, right, left, right, with no time to sit up
  const esses = n => { const a = s; let h = 0; for (let i = 0; i <= n; i++) { side = -side; const h1 = i === n ? 0 : side*R(28,44)*clamp(20/v,.55,1), d = Math.abs(h1-h)*DEG, L = Math.max(26, 1.5*d*v*v/((.51+hard)*R(.85,1)*26)); heads.push([s, s+L, h1*DEG*S.T/100]); to(L, (m-.055)/2*L, -.055); h = h1; } K.twists.push([a, s-12]); mark('bench', a, s); K.plan.push('esses'); };
  // a drop-off: planks to the edge, then nothing. No strip, no jump: you just roll off and land on the slope below
  const ledge = (h, last) => { const a = s; to(30, -.9, 0); K.decks.push({ s, h }); const vv = clamp(v,12,30), D = vv*Math.sqrt(2*h/S.G); m = -.3; to(.35, -h*.82, -.3, 1); const run = Math.max(16, D*1.25); to(run, -.2*run-h*.18, -.16); to(last ? 26 : 12, last ? -1.6 : -.8, last ? -.05 : 0); mark('open', a, s); };
  const ledges = () => { const n = 2+(rnd()*2|0); for (let i = 0; i < n; i++) ledge(1.9+1*i+R(0,.5), i === n-1); K.plan.push('ledges'+n); };
  // a tunnel through a spur of rock. Curved: you cannot see the far end. Straight: it spits you out on a spine
  const tunnel = curved => {
    const z0 = s; to(26, -1.5, -.05); const a = s;
    if (curved) { side = -side; const h = side*R(26,38)*clamp(20/v,.5,1); for (const g of [h,0]) { const L = Math.max(34, 1.5*Math.abs(h)*DEG*v*v/((.42+hard)*26)); heads.push([s, s+L, g*DEG*S.T/100]); to(L, (m-.06)/2*L, -.06); } } else to(R(44,58), -2.8, -.05);
    const b = s; K.tunnels.push({ a, b }); K.zones.push({ kind:'tunnel', a:a-13, b:b+(curved ? 13 : 6), w:3.9, E:5.2, L:R(23,29), R:R(23,29) }); if (!curved) { to(16, -.9, -.05); spine(R(58,76)); } to(24, -1.2, -.05); K.zones.unshift({ kind:'open', a:z0, b:s, w:4.5, E:9.5, L:-R(12,24), R:-R(12,24) }); K.plan.push(curved ? 'tunnel~' : 'tunnel');
  };
