  // ---- the town, the rocks and everything else you can hit. All of it is boxes (and a few boulders), drawn a stretch at a time.
  // paint(list, geometry, a, b) is the page's own: this file is shared by two pages that light things differently
  if (K.town || K.blocks.length) {
    const rn = mulberry(K.seed*17+K.planet), rf = (a, b) => a+(b-a)*rn(), pk = a => a[rn()*a.length|0], bins = new Map(), STEP = 60;
    const put = (geo, e) => { const k = geo+Math.floor(e.s/STEP); if (!bins.has(k)) bins.set(k, { geo, i:Math.floor(e.s/STEP), l:[] }); bins.get(k).l.push(e); };
    // a box: middle at (s along, d across, y up), sized across, up, along
    const box = (s, d, y, w, h, l, c, o) => put('b', { s, d, y, w, h, l, c, ...o });
    // a thing standing at (s0,d0), turned by ry, made of boxes in its own space
    const thing = (s0, d0, y0, ry, k) => { const cs = Math.cos(ry), sn = Math.sin(ry); return (x, y, z, w, h, l, c, o = {}) => box(s0-(z*cs-x*sn)*k, d0+(x*cs+z*sn)*k, y0+y*k, w*k, h*k, l*k, c, { ...o, ry:ry+(o.ry||0) }); };
    const WALLS = [0xf3e9d8,0xefe0c6,0xf6efe4,0xe2b27a,0xd98e63,0xc96f52,0x7fb3b0,0x5f93b5,0xe3a6a0,0xe8c56e,0xb9c79a], DOOR = [0x2f6f78,0x8c3b2a,0x35507a,0x6b4427,0x3f6b45,0xb5702c], CLOTH = [0xe4572e,0xf3c13a,0x2e86ab,0x54a24b,0xd64a7b,0xf4efe6], WOOD = 0x8a6238, GLOW = 0xffc46a;
    const kinds = ['street','stairs','market','alley'], walled = s => kinds.includes(kindAt(s));
    const drawBlock = b => {
      const y = H(b.s)+berm(b.s,b.d), q = b.r;
      if (b.kind === 'rock') { put('r', { s:b.s, d:b.d, y:y+.28, w:b.w*1.08, h:1.05, l:.95, c:-1, ry:q*6 }); put('r', { s:b.s+.7, d:b.d+(q-.5)*1.1, y:y+.05, w:b.w*.62, h:.55, l:.6, c:-1, ry:q*9 }); return; }
      const t = thing(b.s, b.d, y, b.kind === 'car' ? (q-.5)*.25 : (q-.5)*.7, 1);
      if (b.kind === 'crates') { const c = [0xb98549,0xa87440,0xc89a5c]; [[-.36,.36,0],[.38,.33,.12],[-.02,1.06,.04]].forEach(([x,yy,z],i) => { t(x,yy,z,.7,.7,.7,c[i],{ ry:(q*7+i)%1*.5 }); t(x,yy,z,.74,.09,.74,WOOD,{ ry:(q*7+i)%1*.5 }); }); }
      else if (b.kind === 'barrel') { for (let i = 0; i < 4; i++) { t(0,.52,0,.78,1.04,.323,0x2e74a8,{ ry:i*.785 }); for (const h of [.22,.82]) t(0,h,0,.84,.08,.348,0xe8e4da,{ ry:i*.785 }); } }
      else if (b.kind === 'pot') { t(0,.3,0,.66,.6,.66,0xc4633c); t(0,.62,0,.8,.12,.8,0xd6764c); for (let i = 0; i < 6; i++) t(Math.cos(i)*.2,.95+.12*(i%3),Math.sin(i*1.7)*.2,.38,.38,.38,i%3 ? 0x4e8a3e : 0xe0447a,{ ry:i }); }
      else if (b.kind === 'cart') { t(0,.75,0,1.35,.5,2.1,0xb8402e); t(0,1.02,0,1.45,.08,2.2,0xf3c13a); for (const x of [-.72,.72]) { t(x,.42,.3,.1,.84,.84,0x3a2a1c); t(x,.42,.3,.12,.84,.84,0x3a2a1c,{ rx:.785 }); } for (let i = 0; i < 7; i++) t(-.45+.15*(i*37%7),1.2,-.8+.26*i,.36,.3,.34,[0xe8842a,0xd8362a,0x7fae3a][i%3],{ ry:i }); }
      else if (b.kind === 'stall') { for (const x of [-.8,.8]) for (const z of [-1,1]) t(x,1.15,z,.09,2.3,.09,WOOD); t(0,.5,0,1.7,1,2.1,0xa87440); t(0,1.03,0,1.8,.08,2.3,0xd9b27a); const c = CLOTH[q*5|0]; for (let i = 0; i < 5; i++) t(0,2.36,-1.04+.52*i,2.1,.07,.5,i%2 ? 0xf6efe4 : c); for (let i = 0; i < 6; i++) t(-.5+.5*(i%3),1.2,i < 3 ? -.5 : .5,.4,.28,.6,[0xe8842a,0xd8362a,0x7fae3a,0xf3c13a][(i+(q*9|0))%4]); }
      else { const c = [0x4fa3a5,0xe0b53c,0xc4472f,0xe9e2d2][q*4|0]; t(0,.62,0,1.75,.55,3.9,c); t(0,1.12,.25,1.5,.55,2.0,c); t(0,1.13,.25,1.54,.36,1.7,0x1d2730); t(0,1.42,.25,1.48,.08,1.96,0xf4efe6); for (const x of [-.8,.8]) for (const z of [-1.25,1.25]) { t(x,.36,z,.24,.68,.68,0x1c1b1b); t(x,.36,z,.25,.68,.68,0x1c1b1b,{ rx:.785 }); t(x,.36,z,.28,.3,.3,0xd8d8d4); } for (const x of [-.6,.6]) { t(x,.68,1.97,.3,.2,.06,0xd23a22,{ glow:1.6 }); t(x,.7,-1.97,.32,.22,.06,0xfff1c8,{ glow:2 }); } t(0,.42,1.98,1.7,.14,.08,0xb9bdc2); }
    };
    K.blocks.forEach(drawBlock);
    if (K.town) {
      const T = K.town, dusk = 1;
      const window1 = (s, d, y, sg, lit, wide1, sh) => { box(s,d-sg*.03,y,.1,1.25,wide1+.22,0xf7f1e6); box(s,d-sg*.07,y,.1,1.05,wide1,lit ? GLOW : 0x24323c,lit ? { glow:2.6 } : 0); box(s,d-sg*.1,y,.09,1.05,.07,0xf7f1e6); if (sh) for (const e of [-1,1]) box(s+e*(wide1*.5+.34),d-sg*.08,y,.07,1.2,.46,sh); };
      // one house: its front stands at |d| = f, on the side sg
      const houseAt = (s, len, f, sg, base, floors, front) => {
        const h = floors*2.75+rf(.3,.9), dep = rf(5,6.5), c = pk(WALLS), trim = pk(DOOR), D = sg*(f+dep/2), y0 = H(s)+base, low = 3; box(s,D,y0+(h-low)/2,dep,h+low,len,c); box(s,D,y0+h+.12,dep+.3,.26,len+.24,0xf4ead9); const F = sg*f;
        if (rn() < .35) box(s+rf(-1,1),D+sg*.5,y0+h+.9,1.5,1.5,1.6,rn() < .5 ? 0x9fa7a4 : c); else if (rn() < .4) { box(s,D,y0+h+1.4,dep*.6,2.4,len*.55,pk(WALLS)); box(s,D,y0+h+2.65,dep*.6+.2,.2,len*.55+.2,0xf4ead9); }
        if (!front) { for (let i = 0; i < floors; i++) box(s,F-sg*.04,y0+1.5+i*2.75,.1,1.1,1,rn() < .4 ? GLOW : 0x24323c,rn() < .4 ? { glow:2.2 } : 0); return; }
        for (let x = -len/2+.7; x < len/2-.4; x += 1.1) box(s+x,F-sg*.16,y0+h-.45,.42,.17,.17,WOOD);
        const slope0 = slopeAt(s), at0 = z => (H(s+z)-H(s)), dz = rf(-.5,.5)*(len-2.4); box(s+dz,F-sg*.05,y0+at0(dz)+1.0,.14,2.35,1.35,0xf7f1e6); box(s+dz,F-sg*.1,y0+at0(dz)+.95,.14,2.15,1.1,trim); if (kindAt(s) !== 'alley') box(s+dz,F-sg*.35,y0+at0(dz)+.02,.7,.22,1.5,0xcdbfa6);
        const n = len > 6.4 ? 2 : 1, sh = rn() < .6 ? trim : 0; for (let i = 0; i < floors; i++) for (let j = 0; j < n; j++) { const z = n > 1 ? (j-.5)*len*.5 : (i ? 0 : dz > 0 ? -len*.27 : len*.27); if (!i && Math.abs(z-dz) < 1.7) continue; window1(s+z,F,y0+1.75+i*2.75,sg,rn() < .55*dusk,1.0,sh); if (i && rn() < .3) { box(s+z,F-sg*.4,y0+.95+i*2.75,.85,.12,1.9,0xcdbfa6); box(s+z,F-sg*.8,y0+1.4+i*2.75,.06,.07,1.9,0x2b2b2b); for (const e of [-.9,-.45,0,.45,.9]) box(s+z+e,F-sg*.8,y0+1.18+i*2.75,.05,.45,.05,0x2b2b2b); if (rn() < .6) box(s+z+rf(-.5,.5),F-sg*.55,y0+1.25+i*2.75,.35,.4,.7,rn() < .5 ? 0xe0447a : 0x4e8a3e); } }
        if (rn() < .38 && kindAt(s) !== 'alley') { const a = pk(CLOTH), z = -dz*.6; for (let i = 0; i < 6; i++) box(s+z-1.25+i*.5,F-sg*.62,y0+at0(z)+2.62,1.35,.07,.5,i%2 ? 0xf6efe4 : a,{ rz:sg*.42 }); }
        if (rn() < .3) { box(s-dz*.8,F-sg*.24,y0+at0(-dz*.8)+3.0,.5,.07,.07,0x2b2b2b); box(s-dz*.8,F-sg*.5,y0+at0(-dz*.8)+2.82,.24,.34,.24,GLOW,{ glow:5 }); }
      };
      for (const sg of [-1,1]) {
        for (let s = T.a+2; s < T.b-3;) { const len = rf(5.2,8), m = s+len/2, k = kindAt(m), f = Math.max(edge(s),edge(m),edge(s+len)); let ok = !K.tunnels.some(t => t.house && s < t.b+1 && s+len > t.a-1);
          if (ok) walled(m) && walled(s) && walled(s+len) ? houseAt(m,len-.12,f-.05,sg,Math.min(0,H(m+len/2)-H(m)),k === 'alley' ? 2+(rn()*2|0) : 1+(rn()*2.4|0),true) : houseAt(m,len-.12,Math.max(f,4.4)+2.6,sg,-9,2+(rn()*2.2|0),true);
          s += len+(rn() < .16 ? 1.4 : 0); }
        // more of the town behind, thinning out
        for (const [d0,every] of [[12.5,7.5],[20,9.5],[30,15]]) for (let s = T.a+4+rf(0,5); s < T.b-4; s += every*rf(.85,1.5)) { const p = place(s,sg*(d0+6)), y = hAt(p.x,p.z,s)-H(s); if (Math.abs(y) < 40) houseAt(s,rf(5,7.5),d0+rf(0,2),sg,y-1.2,1+(rn()*2.6|0),false); }
      }
      // flags across the street, high enough for the camera
      for (let s = T.a+8; s < T.b-6; s += rf(13,22)) { if (!walled(s) || kindAt(s) === 'alley') continue; const w = edge(s), y = H(s)+7.3; for (let i = 0; i <= 10; i++) { const u = i/10*2-1, yy = y+.75*u*u; box(s,u*w,yy,w*.21,.03,.03,0x2b2b2b); if (i < 10) box(s,(u+.1)*w,yy-.28,.4,.42,.02,CLOTH[(i+(s|0))%6],{ rz:.785 }); } }
      // stairs
      for (const q of K.stairs) for (let s = q.a; s < q.b; s += .72) { const w = edge(s)+.1; box(s+.36,0,H(s+.36)-.24,w*2,.55,.74,0xcdb994); box(s+.62,0,H(s+.36)+.005,w*2,.08,.24,0x7a5a44); }
      // rooftops you ride on: walls and a coping under the trail
      for (const q of K.roofs) for (let s = q.a; s < q.b; s += 2.4) { const e = Math.min(q.b,s+2.4), m = (s+e)/2; if (K.gaps.some(g => e > g.a-.01 && s < g.b+.01 && !(e <= g.a+.4 || s >= g.b-.4)) || shape(2,m) > -2) continue; const w = edge(m)+.12, th = -slopeAt(m), c = [0xe2b27a,0x7fb3b0,0xd98e63][K.gaps.filter(g => g.b < m).length%3]; for (const sg of [-1,1]) { box(m,sg*w,H(m)-4.6,.5,9.1,2.44,c,{ rx:0 }); box(m,sg*(w+.02),H(m)+.03,.62,.2,2.5,0xf4ead9,{ rx:th }); if ((s*7|0)%3 === 0) box(m,sg*(w+.27),H(m)-2.2,.06,1.1,.9,rn() < .5 ? GLOW : 0x24323c,rn() < .5 ? { glow:2.4 } : 0); } }
      for (const g of K.gaps) if (inTown(g.a)) for (const [s,sg] of [[g.a+.16,1],[g.b-.16,-1]]) { const w = edge(s-sg)+.3, y = H(s-sg*.6); box(s,0,y-4.7,w*2,9,.36,0xd98e63); box(s,0,y-.12,w*2+.1,.2,.44,0xf4ead9); for (const x of [-1.5,1.5]) box(s+sg*.2,x,y-2.4,.95,1.15,.08,GLOW,{ glow:2.2 }); }
      // the open house: hall, ceiling, a floor above, and somebody's things
      for (const t of K.tunnels) if (t.house) { const m = (t.a+t.b)/2, L = t.b-t.a, w = 3.35, c = 0xe8c56e, inC = 0x8fb0a2; for (let s = t.a; s < t.b-.1; s += L/6) { const q = s+L/12, y = H(q), dim = { v:0, k:.62 }; for (const sg of [-1,1]) { box(q,sg*(w+.15),y+2,.3,4.6,L/6+.02,inC,dim); box(q,sg*(w-.02),y+.35,.08,.7,L/6+.02,0x6f4a2c,dim); box(q,sg*(w+3.6),y+3.2,6.6,9.4,L/6+.02,c); } box(q,0,y+4.45,w*2+.4,.5,L/6+.02,0xe9dcc4,dim); box(q,0,y+6.2,w*2+1,3.3,L/6+.02,c); box(q,0,y+7.95,w*2+14,.3,L/6+.2,0xf4ead9); box(q,0,y+4.1,w*2,.24,.24,0x6f4a2c,dim); }
        for (const [s,e] of [[t.a,-1],[t.b,1]]) { const y = H(s-e*.3); for (const sg of [-1,1]) { box(s+e*.1,sg*(w-.12),y+1.9,.5,4.2,.4,0xf7f1e6); for (const x of [5.2,8]) for (const h of [1.9,5.6]) { box(s+e*.1,sg*x,y+h,1.35,1.5,.14,0xf7f1e6); box(s+e*.16,sg*x,y+h,1.1,1.25,.14,GLOW,{ glow:2.4 }); } } box(s+e*.1,0,y+4.05,w*2+.3,.5,.4,0xf7f1e6); for (const x of [-1.6,1.6]) { box(s+e*.1,x,y+6.2,1.35,1.5,.14,0xf7f1e6); box(s+e*.16,x,y+6.2,1.1,1.25,.14,GLOW,{ glow:2.4 }); } }
        for (let i = 0, s = t.a+3; s < t.b-2; s += 3.6, i++) { const y = H(s), sg = i%2 ? 1 : -1, dim = { v:0, k:.8 }; box(s,sg*(w-.06),y+2.2,.08,.9,.7,0x3a2a1c,dim); box(s,sg*(w-.11),y+2.2,.06,.72,.54,pk(CLOTH),dim); if (i%3 === 0) { box(s,-sg*(w-.32),y+.5,.55,1.0,1.5,0x6f4a2c,dim); box(s,-sg*(w-.32),y+1.15,.22,.3,.22,GLOW,{ glow:5, v:0 }); } else if (i%3 === 1) { box(s,-sg*(w-.35),y+.35,.6,.5,1.9,0xb8402e,dim); box(s,-sg*(w-.12),y+.75,.16,.7,1.9,0xb8402e,dim); } box(s+1.8,sg*2.2,y+3.8,.04,.4,.04,0x1c1b1b,dim); box(s+1.8,sg*2.2,y+3.52,.3,.2,.3,GLOW,{ glow:5, v:0 }); }
        for (let s = t.a+2; s < t.b-1; s += 1) box(s+.5,0,H(s+.5)+.015,2.2,.03,1.01,s-t.a < 3 || s > t.b-3 ? 0xf3c13a : 0xa8342c,{ v:0, k:.8, rx:-slopeAt(s+.5) }); }
      // a church tower to steer by
      { const s = T.a+(T.b-T.a)*rf(.4,.6), sg = pk([-1,1]), d = sg*17, p = place(s,d), y = Math.max(hAt(p.x,p.z,s),H(s))-2; box(s,d,y+8,4.4,18,4.4,0xf6efe4); box(s,d,y+17.2,5,.5,5,0xd98e63); for (const x of [-1.6,1.6]) for (const z of [-1.6,1.6]) box(s+z,d+x,y+19,.8,3.2,.8,0xf6efe4); box(s,d,y+20.8,4.8,.5,4.8,0xd98e63); box(s,d,y+19,1.1,1.3,1.1,0xb98a3a); box(s,d,y+21.9,2.6,1.8,2.6,0xc96f52); box(s,d,y+24,.22,2.6,.22,0x3a2a1c); box(s,d,y+24.3,1.3,.22,.22,0x3a2a1c); }
      // the way in
      { const s = T.a+3, w = edge(s)+.3, y = H(s); for (const sg of [-1,1]) { box(s,sg*w,y+3.6,1.1,8.4,1.1,0xf6efe4); box(s,sg*w,y+7.95,1.5,.35,1.5,0xd98e63); } box(s,0,y+8.4,w*2+1.2,1.3,.8,0xf6efe4); box(s,0,y+9.2,w*2+1.6,.3,1.1,0xd98e63); for (let i = 0; i < 9; i++) box(s-.45,-w+.7+(w*2-1.4)*i/8,y+8.4,.5,.5,.06,CLOTH[i%5],{ rz:.785 }); }
    }
    const q0 = new THREE.Quaternion(), e0 = new THREE.Euler(), P0 = new THREE.Vector3(), S0 = new THREE.Vector3();
    for (const { geo, i, l } of bins.values()) paint(l.map(e => { const p = place(e.s,e.d); e.p = [p.x,e.y,p.z]; e.m = new THREE.Matrix4().compose(P0.set(p.x,e.y,p.z), q0.setFromEuler(e0.set(e.rx||0,-p.h-(e.ry||0),e.rz||0,'YXZ')), S0.set(e.w,e.h,e.l)); return e; }), geo, i*STEP-8, (i+1)*STEP+8);
  }
