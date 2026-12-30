const nz = (() => { const T = new Float32Array(4096), r = mulberry(5); for (let i = 0; i < 4096; i++) T[i] = r(); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x-i, v = y-j, s = u*u*(3-2*u), t = v*v*(3-2*v), h = (a,b) => T[((a*73^b*179)&4095)]; return mix(mix(h(i,j),h(i+1,j),s), mix(h(i,j+1),h(i+1,j+1),s), t); }; })();
function side(s, d, x, z) {                        // cliffs, walls and buttes beyond the edge: beds of hard rock standing out, softer slopes between, gullies washed down the face
  const a = Math.abs(d)-edge(s); if (a <= 0) return 0;
  const S0 = shape(d < 0 ? 2 : 3, s), tall = Math.min(1, Math.abs(S0)/16), drop0 = S0 < 0, run = Math.max(5, Math.abs(S0)*(drop0 ? .42 : .55)), sg = d < 0 ? 71 : 13;
  const flute = Math.abs(nz(s*.16+sg, a*.02)-.5)*2, big = nz(s*.035+sg, 3.3), ga = Math.max(0, a - (1-flute)*(drop0 ? 1.7 : 2.6)*tall*smooth(drop0 ? 2.5 : .3,drop0 ? 9 : 4,a) - (drop0 ? (1-flute)*1.1*smooth(.3,1.6,a)*(1-smooth(5,9,a))*tall : 0) - big*(drop0 ? 3 : 5)*tall*smooth(drop0 ? 5 : 1,drop0 ? 14 : 8,a));
  const f = Math.min(1, ga/run), n = Math.max(2, Math.round(Math.abs(S0)/8)), w = f*n+.28*(nz(s*.05+sg*3,7.7)-.5)*smooth(0,.2,f)*smooth(1,.8,f), b = Math.floor(w), q = w-b, step = b+smooth(.44,.80,q)*.80+q*.20;
  const t = clamp(mix(f, step/n, .78*tall*(drop0 ? smooth(.12,.35,f) : 1)), 0, 1), far = smooth(run*.9, run+50, a);
  const m = nz((K.nx+x)*.011, (K.nz+z)*.011)*.65+nz((K.nz-z)*.029, x*.029)*.35, butte = smooth(.50,.56,m)*15+smooth(.585,.63,m)*17+smooth(.655,.69,m)*13+smooth(.40,.6,m)*5;
  const rough = Math.min(a, 6)/6*((nz(x*.33,z*.33)-.5)*1.5+(nz(x*.09+40,z*.09)-.5)*3*smooth(5,25,a));
  return S0*t + rough*(drop0 ? smooth(0,5,a) : 1) + far*(butte*(drop0 ? .8 : 1) - 3);
}
