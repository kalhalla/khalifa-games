// ---------- launch site picker: second step of the menu ----------
const METHOD_LABEL = { winch: 'WINCH', catapult: 'CATAPULT', tow: 'AEROTOW', air: 'AIR START' };
const METHOD_ICON = {
  winch: '<path d="M3 20h18M4 20 18 5"/><circle cx="19" cy="4" r="1.6"/><path d="M3 17a3 3 0 0 1 5 0"/>',
  catapult: '<path d="M2 19h20M3 19l17-6"/><path d="m13 9 7-2-3 6M8 14l3-1"/>',
  tow: '<path d="M14 7h8M18 4v6M21 5.5v3M2 16h8M6 14.5v3"/><path d="M10 15.5 14 8" stroke-dasharray="2 2"/>',
  air: '<path d="M2 11h20M12 6v11M9 17h6"/>',
};
let sitesFor = null, siteList = [];
const lastSite = {};
function openSites(id) {
  sitesFor = id;
  siteList = PLACES[id].map(p => ({ k: p.k !== undefined ? p.k : 'p:' + p.id, name: p.name, blurb: p.blurb, method: p.method }));
  if (id !== 'highland') siteList.push({ k: null, name: 'In the air', blurb: 'straight into the glide, as before', method: 'air' });
  $('sitesTitle').textContent = MAP_NAMES[id];
  $('siteCards').innerHTML = siteList.map((s, i) => `<button class="siteCard" data-i="${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${METHOD_ICON[s.method]}</svg><b>${s.name}</b><i>${METHOD_LABEL[s.method]}</i><span>${s.blurb}</span></button>`).join('');
  document.body.classList.add('sites');
}
function closeSites() { sitesFor = null; document.body.classList.remove('sites'); }
function pickSite(i) { const s = siteList[i], id = sitesFor; if (!s) return; closeSites(); startGame(id, false, false, s.k); }
$('siteCards').addEventListener('click', e => { const b = e.target.closest('.siteCard'); if (b) { startAudio(); pickSite(+b.dataset.i); } });
$('sitesBack').addEventListener('click', closeSites);
