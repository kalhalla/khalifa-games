// CrazyGames' own library is loaded only on their site, and never holds the game up for more than three seconds
const cgReady = new Promise(done => {
  if (!/(^|\.)crazygames\.com$/.test(location.hostname) && !/[?&]cg\b/.test(location.search)) return done();
  const s = document.createElement('script'); s.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js'; s.onerror = done; setTimeout(done, 3000);
  s.onload = async () => { try { await window.CrazyGames.SDK.init(); window.CGSDK = window.CrazyGames.SDK; if (window.onCG) window.onCG(); else window.CGSDK.game.loadingStart(); } catch (e) {} done(); }; document.head.append(s);
});
Promise.all([ready, cgReady]).then(boot, boot);
