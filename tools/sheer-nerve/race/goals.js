/* ---------- a reason to come back: goals, gear and today's track ----------
   Three goals at a time. Finish all three and the next level opens with something to wear. Counts start again with each level.
   Kept in the same place as the best distances: stats.g { lv, m }, stats.dy { d, best, medal }, stats.days, stats.wear. Nothing leaves the phone. */
const GOALS = [
  [['run_m',200,'Ride 200 m in one go'],['all_j',3,'Land 3 jumps'],['all_m',800,'Ride 800 m in all']],
  [['run_t',150,'Ride 150 m of the Town'],['all_b',8,'Get past 8 obstacles'],['daily',1,'Ride today\u2019s track']],
  [['run_m',500,'Ride 500 m in one go'],['clean',1,'Land a big drop clean'],['race',1,'Finish a race']],
  [['flip',1,'Flip a big drop, land it clean'],['run_u',2,'Ride 2 tunnels in one run'],['run_t',400,'Ride 400 m of the Town']],
  [['planet',2,'Reach planet 2'],['top2',1,'Finish a race in the top two'],['run_j',5,'Land 5 jumps in one run']],
  [['clean',3,'Land 3 big drops clean'],['beach',1,'Reach the beach'],['run_b',10,'Get past 10 obstacles in one run']],
  [['win',1,'Win a race'],['all_m',10000,'Ride 10 km in all'],['medal',2,'Win silver on today\u2019s track']],
  [['wave',1,'Ride through the wave'],['flip',4,'Land 4 clean flips'],['run_m',3500,'Ride 3.5 km in one go']],
  [['match',1,'Win a match'],['planet',3,'Reach planet 3'],['all_b',80,'Get past 80 obstacles']],
  [['medal',3,'Win gold on today\u2019s track'],['win',5,'Win 5 races'],['run_m',5000,'Ride 5 km in one go']] ];
const GEAR = {
  kit: [{ n:'Blue jersey', c:'#1f52d8' },{ n:'Yellow jersey', c:'#ffc400', lv:1 },{ n:'Pink jersey', c:'#ff2f94', lv:4 },{ n:'Black jersey', c:'#3a3d46', lv:7 },{ n:'White jersey', c:'#f2f5fa', day:7 },{ n:'Gold jersey', c:'#e0a11c', lv:10 }],
  scarf: [{ n:'Striped scarf', p:'stripe' },{ n:'Checked scarf', p:'check', lv:2 },{ n:'Sunrise scarf', p:'sun', day:2 },{ n:'Tartan scarf', p:'tartan', lv:5 },{ n:'Lightning scarf', p:'bolt', lv:8 }],
  bike: [{ n:'Orange bike', c:'#f2542d' },{ n:'Blue bike', c:'#1477ff', lv:3 },{ n:'Chrome bike', c:'#9db0c6', day:4 },{ n:'Lime bike', c:'#9be01e', lv:6 },{ n:'White bike', c:'#ffffff', lv:9 },{ n:'Gold bike', c:'#ffb81c', day:14 }] };
const MEDAL = [0,300,900,2000], METAL = ['','bronze','silver','gold'], dayNo = () => Math.floor(Date.now()/864e5), dailySeed = d => 1+(Math.imul(d*3+7, 2654435761)>>>0)%99998;
stats.g = stats.g || { lv:0, m:{} }; stats.wear = stats.wear || { kit:0, scarf:0, bike:0 }; stats.days = stats.days || 0;
const level = () => GOALS[stats.g.lv], got = g => Math.min(g[1], Math.floor(stats.g.m[g[0]]||0)), met = g => got(g) >= g[1], open1 = q => !q.lv && !q.day || q.lv && stats.g.lv >= q.lv || q.day && stats.days >= q.day;
const unlockOf = (k, v) => { for (const t in GEAR) { const i = GEAR[t].findIndex(q => q[k] === v); if (i > 0) return { t, i, n:GEAR[t][i].n }; } };
const today1 = () => { const d = dayNo(); if (!stats.dy || stats.dy.d !== d) stats.dy = { d, best:0, medal:0 }; return stats.dy; };
let RN = { j:0, b:0, u:0 }, GK = null, GS = 0, tq = [], tqT = 0, won = '';
function toast(x) { tq.push(x); }
function bump(k, v, peak) {                        // count something; say so the moment a goal is done
  const L = level(); if (!L || S.N !== 1) return; const m = stats.g.m, g = L.find(q => q[0] === k); if (!g) return; const was = met(g); m[k] = peak ? Math.max(m[k]||0, v) : (m[k]||0)+v;
  if (!was && met(g)) { toast(g[2]); note('goal', stats.g.lv+1+'-'+(L.indexOf(g)+1)); keep(); }
}
const counting = () => !home && !waiting && !RC.sim && !RC.done && !inSchool() && R.mode === 'ride';
function goalTick(dt) {                            // once a picture
  if (tqT > 0 && (tqT -= dt) <= 0) $('toast').hidden = true; if (tqT <= 0 && tq.length) { $('toast').lastChild.textContent = tq.shift(); $('toast').hidden = false; tqT = 2.4; tone(740,.16,.12); setTimeout(() => tone(1110,.34,.12), 110); }
  if (!counting()) return; if (GK !== K) { GK = K; GS = R.s; } const a = GS, b = R.s; GS = b; if (b <= a || b-a > 30) return; bump('all_m', b-a);
  for (const q of K.blocks) if (q.s > a && q.s <= b) { RN.b++; bump('all_b',1); bump('run_b',RN.b,1); } for (const t of K.tunnels) if (!t.house && t.b > a && t.b <= b) { RN.u++; bump('run_u',RN.u,1); } if (K.town && K.town.wall > a && K.town.wall <= b) bump('beach',1);
  if (RC.on) return; const d = run.base+b; bump('run_m',d,1); if (TOWN) bump('run_t',d,1);
  if (DAILY && S.N === 1) { const t = today1(); if (t.d !== DAILY) return; t.best = Math.max(t.best, Math.round(d)); for (let i = t.medal+1; i < 4; i++) if (d >= MEDAL[i]) { t.medal = i; toast(METAL[i][0].toUpperCase()+METAL[i].slice(1)+' on today\u2019s track'); note('medal', i); keep(); } bump('medal',t.medal,1); }
}
function landed(big, q, flips) {                   // from touch(), every landing that stays up
  if (!counting()) return; if (R.pop > 0 && R.airT > .45) { RN.j++; bump('all_j',1); bump('run_j',RN.j,1); } if (big && q === 1) { bump('clean',1); if (flips) bump('flip',flips); }
}
const raced = p => { bump('race',1); if (p < 3) bump('top2',1); if (p === 1) bump('win',1); };
function dayIn() { const d = dayNo(); if (stats.dd === d) return; stats.dd = d; stats.days++; note('day', stats.days); const u = unlockOf('day', stats.days); if (u) { give(u); toast('Day '+stats.days+': '+u.n); } }
function give(u) { if (!(stats.chose||{})[u.t]) stats.wear[u.t] = u.i; (stats.fresh = stats.fresh||[]).push(u.t+u.i); }
function claim() {                                 // all three done? The next level opens, and its prize goes on for the next ride
  const L = level(); if (!L || !L.every(met)) return ''; stats.g.lv++; stats.g.m = {}; const u = unlockOf('lv', stats.g.lv); give(u); note('level', stats.g.lv); keep(); tone(520,.3,.12); [660,780,1040].forEach((f,i) => setTimeout(() => tone(f,.45,.12), 150+i*130)); return u.n+' unlocked';
}
const amount = g => g[1] === 1 || g[0] === 'planet' || g[0] === 'medal' ? '' : got(g)+'/'+g[1];
const goalRows = L => (L||[]).map(g => `<li class="${met(g) ? 'done' : ''}"><i></i><span>${g[2]}</span>${met(g) ? '' : '<small>'+amount(g)+'</small>'}</li>`).join('');
const nextDay = () => { for (const d of [2,4,7,14]) if (stats.days < d) return { d, n:unlockOf('day',d).n }; };
function goalsCard() {                             // on the crash card, under the distance
  const L = level(), rows = goalRows(L), lv = stats.g.lv+1; won = claim(); $('cgoals').innerHTML = rows; $('cwon').textContent = won || (L ? '' : 'Every goal done'); $('cwon').hidden = !$('cwon').textContent;
  if (DAILY) { const t = today1(), m = t.medal; if (t.d === DAILY) t.best = Math.max(t.best, run.dist); $('extra').textContent = 'Best today '+t.best+' m. '+(m < 3 ? METAL[m+1][0].toUpperCase()+METAL[m+1].slice(1)+' at '+MEDAL[m+1]+' m.' : 'Gold is yours.'); }
}
function boardGoals() { const u = claim(), L = level(); $('bgoal').textContent = u || (L ? 'Level '+(stats.g.lv+1)+': '+L.filter(met).length+' of 3 goals done' : ''); $('bgoal').classList.toggle('won', !!u); }
/* ---------- what he wears ---------- */
const KITOF = [SK.mesh.material], WOOLOF = { stripe:scarf.mesh.material.map }, FRAME = body.children.find(q => q.isMesh && q.geometry && q.geometry.attributes.color); FRAME.geometry = FRAME.geometry.clone(); const FC = FRAME.geometry.attributes.color, F0 = [FC.getX(0),FC.getY(0),FC.getZ(0)], FIX = []; for (let i = 0; i < FC.count; i++) if (Math.abs(FC.getX(i)-F0[0])+Math.abs(FC.getY(i)-F0[1])+Math.abs(FC.getZ(i)-F0[2]) < .004) FIX.push(i);
function clothFor(p) {                             // the same wool, other patterns
  if (WOOLOF[p]) return WOOLOF[p]; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 512; const c = cv.getContext('2d'), box = (x,y,w,h,f) => { c.fillStyle = f; c.fillRect(x,y,w,h); }; let fr = ['#fff1de','#17181c'];
  if (p === 'check') for (let y = 0; y < 478; y += 32) for (let x = 0; x < 64; x += 32) box(x,y,32,32,(x+y)/32%2 ? '#17181c' : '#fff1de');
  if (p === 'sun') { const g = c.createLinearGradient(0,0,0,478); [[0,'#3b1d6e'],[.3,'#c2307a'],[.6,'#ff6a2b'],[.85,'#ffc23d'],[1,'#fff0b0']].forEach(q => g.addColorStop(...q)); c.fillStyle = g; c.fillRect(0,0,64,478); fr = ['#fff0b0','#ffc23d']; }
  if (p === 'tartan') { box(0,0,64,478,'#12633f'); for (let y = 0; y < 478; y += 64) { box(0,y,64,22,'#0b2c4aa8'); box(0,y+40,64,5,'#ffd21f'); box(0,y+10,64,2,'#e4441c'); } box(6,0,18,478,'#0b2c4aa8'); box(42,0,4,478,'#ffd21f'); box(14,0,2,478,'#e4441c'); fr = ['#12633f','#ffd21f']; }
  if (p === 'bolt') { box(0,0,64,478,'#131a4a'); c.fillStyle = '#ffe14a'; for (let y = 24; y < 470; y += 76) { c.beginPath(); [[38,0],[16,30],[30,30],[22,58],[50,22],[35,22],[46,0]].forEach(([a,b],i) => i ? c.lineTo(a,y+b) : c.moveTo(a,y+b)); c.fill(); } fr = ['#131a4a','#ffe14a']; }
  for (let y = 0; y < 478; y += 4) { c.fillStyle = `rgba(${y%8 ? '0,0,0' : '255,255,255'},.07)`; c.fillRect(0,y,64,2); } for (let x = 0; x < 64; x += 8) { c.fillStyle = fr[x/8%2]; c.fillRect(x+1,478,4,26+(x*7%9)); }
  const x = new THREE.CanvasTexture(cv); x.encoding = KITENC; x.anisotropy = 4; return WOOLOF[p] = x;
}
function wear() {
  const w = stats.wear, q = GEAR.kit[w.kit] || GEAR.kit[0]; if (!KITOF[w.kit]) KITOF[w.kit] = KIT(parseInt(q.c.slice(1),16)); TINT[0] = RC.on ? BLUE : KITOF[w.kit]; SK.mesh.material = RC.on ? TINT[NET.my] : KITOF[w.kit];
  scarf.mesh.material.map = clothFor((GEAR.scarf[w.scarf] || GEAR.scarf[0]).p); const c = new THREE.Color((GEAR.bike[w.bike] || GEAR.bike[0]).c); if (w.bike) { const g = v => Math.pow(v, KITENC === THREE.LinearEncoding ? 1 : 2.2); c.setRGB(g(c.r),g(c.g),g(c.b)); } else c.setRGB(...F0); for (const i of FIX) FC.setXYZ(i,c.r,c.g,c.b); FC.needsUpdate = true;
}
const BLUE = SK.mesh.material;
/* ---------- title screen and garage ---------- */
const hint = q => q.lv ? 'Finish level '+q.lv+' to unlock the '+q.n.toLowerCase()+'.' : 'Ride on '+q.day+' different days to unlock the '+q.n.toLowerCase()+'.';
function titleGoals() {
  const L = level(), t = today1(), m = t.medal, town = dayNo()%2; $('home').classList.toggle('rode', !!stats.school);
  $('goals').innerHTML = `<span><b>${L ? 'Level '+(stats.g.lv+1) : 'All done'}</b>${L ? L.map(g => `<i class="${met(g) ? 'on' : ''}"></i>`).join('') : ''}</span><span>Goals and garage${(stats.fresh||[]).length ? '<em>New</em>' : ''}</span>`;
  $('daily').innerHTML = 'Today\u2019s track<small>'+(t.best ? t.best+' m'+(m ? ', '+METAL[m] : '')+(m < 3 ? '. '+METAL[m+1][0].toUpperCase()+METAL[m+1].slice(1)+' at '+MEDAL[m+1]+' m' : '') : (town ? 'Town' : 'Canyon')+'. New every day')+'</small>';
}
function garage(x) {
  const L = level(), n = nextDay(); $('gh').textContent = L ? 'Level '+(stats.g.lv+1) : 'Every goal done'; $('grows').innerHTML = goalRows(L); $('gnext').textContent = x || (L ? 'Do all three to unlock the '+unlockOf('lv',stats.g.lv+1).n.toLowerCase()+'.' : n ? 'Day '+n.d+' of riding unlocks the '+n.n.toLowerCase()+'.' : 'You have everything.');
  for (const t in GEAR) { const box = $('g-'+t); box.textContent = ''; GEAR[t].forEach((q,i) => { const b = document.createElement('button'), ok = open1(q); b.setAttribute('aria-label', q.n+(ok ? '' : ', locked')); b.className = (stats.wear[t] === i ? 'on ' : '')+(ok ? '' : 'lock'); b.style.background = q.c || `url(${clothFor(q.p).image.toDataURL()}) center ${q.p === 'sun' ? 74 : 12}%/48px auto`; if (!ok) b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="#fff1de" d="M6 10V8a6 6 0 0 1 12 0v2h1.5v11h-15V10zm3 0h6V8a3 3 0 0 0-6 0z"/></svg>';
    b.onclick = () => { if (ok) { stats.wear[t] = i; (stats.chose = stats.chose||{})[t] = 1; keep(); wear(); garage(q.n+'.'); $('g-'+t).children[i].focus({ preventScroll:true }); } else garage(hint(q)); }; box.append(b); }); }
}
$('goals').onclick = () => { audio(); screen('garage'); garage(); stats.fresh = []; keep(); }; $('gback').onclick = () => { screen('home'); titleGoals(); $('gback').blur(); }; $('daily').onclick = () => { $('daily').blur(); start(2); };
