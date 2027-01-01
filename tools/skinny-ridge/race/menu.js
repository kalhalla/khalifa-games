/* ---------- title screen and garage ----------
   Three picture cards and today's track: pick one, then one big button. Tapping the picked card again rides too. The pick is remembered. */
const MODES = [
  { n:'Canyon', go:'Ride the canyon', m:() => medalOf(stats.best||0), sub:() => stats.best ? 'Best '+stats.best+' m' : 'Endless. How far can you get?' },
  { n:'Town', go:'Ride the town', m:() => medalOf(stats.bestT||0), sub:() => stats.bestT ? 'Best '+stats.bestT+' m' : 'Endless, rooftops to the beach' },
  { n:'Race', go:'Race three bots', m:() => stats.rp < 4 ? 4-stats.rp : 0, sub:() => 'Three races, three tracks' },
  { n:'Today\u2019s track', go:'Ride today\u2019s track', m:() => today1().medal, sub:() => today1().best ? 'Best today '+today1().best+' m' : 'The same for everyone, until midnight' } ];
let pick = clamp(stats.pick|0, 0, 3);
const target = i => { const m = MODES[i].m(); return disc(m)+'<span>'+(m > 2 ? 'Gold' : i === 2 ? 'Win for gold' : Metal(m+1)+' '+MEDAL[m+1]+' m')+'</span>'; };
function pickMode(i) {
  if (!stats.school && i === 3) i = 0; pick = i; if (stats.pick !== i) { stats.pick = i; keep(); } const M = MODES[i], g = $('go'), two = i === 2 && !$('friends').hidden;
  for (const b of document.querySelectorAll('[data-m]')) { const on = +b.dataset.m === i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } $('home').classList.toggle('two', two);
  if (!g.disabled) { g.innerHTML = '<span></span><small></small>'; g.firstChild.textContent = two ? 'Race bots' : M.go; g.lastChild.textContent = two ? 'Start now' : M.sub(); }
}
function ride1() { if (!home || $('go').disabled) return; $('go').blur(); if (pick === 2) practise(); else start(pick === 3 ? 2 : pick); }
for (const b of document.querySelectorAll('[data-m]')) b.onclick = () => { const i = +b.dataset.m; if (i === pick) return ride1(); audio(); pickMode(i); tone(520,.07,.05); };
function titleGoals() {
  const L = level(); $('home').classList.toggle('rode', !!stats.school);
  for (let i = 0; i < 4; i++) document.querySelector(`[data-m="${i}"] .aim`).innerHTML = target(i); $('dwhere').textContent = dayNo()%2 ? 'Town' : 'Canyon';
  $('goals').innerHTML = `<b>Garage</b>${L ? '<span>'+L.map(g => `<i class="${met(g) ? 'on' : ''}"></i>`).join('')+'</span>' : ''}${(stats.fresh||[]).length ? '<em>New</em>' : ''}`; $('goals').setAttribute('aria-label', L ? 'Garage. Level '+(stats.g.lv+1)+', '+L.filter(met).length+' of 3 goals done' : 'Garage. Every goal done'); pickMode(pick);
}
const hint = q => q.lv ? 'Finish level '+q.lv+' to unlock the '+q.n.toLowerCase()+'.' : 'Ride on '+q.day+' different days to unlock the '+q.n.toLowerCase()+'.';
const TICK = '<svg class="mk" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3.2" d="M5 12.5l5 5L19.5 7"/></svg>', LOCK = '<svg class="mk" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 10V8a6 6 0 0 1 12 0v2h1.5v11h-15V10zm3 0h6V8a3 3 0 0 0-6 0z"/></svg>';
let tab = 'kit';
function garage(x) {
  const L = level(), n = nextDay(), all = Object.values(GEAR).flat(); $('gcount').textContent = all.filter(open1).length+' of '+all.length+' unlocked'; $('gh').textContent = L ? 'Level '+(stats.g.lv+1) : 'Every goal done'; $('grows').innerHTML = goalRows(L);
  $('gnext').textContent = x || (L ? 'Do all three to unlock the '+unlockOf('lv',stats.g.lv+1).n.toLowerCase()+'.' : n ? 'Day '+n.d+' of riding unlocks the '+n.n.toLowerCase()+'.' : 'You have everything.');
  for (const b of $('tabs').children) { b.classList.toggle('on', b.dataset.t === tab); b.setAttribute('aria-pressed', b.dataset.t === tab); }
  const box = $('gear'); box.textContent = ''; GEAR[tab].forEach((q,i) => { const b = document.createElement('button'), ok = open1(q), on = stats.wear[tab] === i; b.className = on ? 'on' : ok ? '' : 'lock'; b.setAttribute('aria-pressed', on);
    b.innerHTML = '<i></i><span>'+q.n.replace(/ (jersey|scarf|bike)$/,'')+'<small>'+(on ? 'On' : ok ? 'Yours' : q.lv ? 'Level '+q.lv : q.day+' days')+'</small></span>'+(on ? TICK : ok ? '' : LOCK); b.firstChild.style.background = q.c || `url(${clothFor(q.p).image.toDataURL()}) center ${q.p === 'sun' ? 74 : 12}%/36px auto`;
    b.onclick = () => { if (ok) { stats.wear[tab] = i; (stats.chose = stats.chose||{})[tab] = 1; keep(); wear(); garage(); $('gear').children[i].focus({ preventScroll:true }); } else garage(hint(q)); }; box.append(b); });
}
for (const b of $('tabs').children) b.onclick = () => { tab = b.dataset.t; garage(); };
$('goals').onclick = () => { audio(); screen('garage'); if ((stats.fresh||[])[0]) tab = stats.fresh[0].replace(/\d+$/,''); garage(); stats.fresh = []; keep(); }; $('gback').onclick = () => { screen('home'); titleGoals(); $('gback').blur(); }; $('cmenu').onclick = () => { $('cmenu').blur(); toMenu(); };
