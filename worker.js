// Three jobs, all listed under run_worker_first in wrangler.jsonc:
// 1. /rosso-di-mare: forwards to the game's own deployment.
// 2. Play counting: game pages get a small inline script appended, which posts anonymous play events to /__p (stored in D1 `kg-plays`).
//    It records which game, whether the visitor started playing, how long they actively played, and which tagged link brought them.
//    See claude/WEEKLY_LOOP.md in the GameLab Project. Off switches: ?notrack=1, ?notrack=always, #dev, the button on /privacy/.
const GAME = "https://rosso-di-mare.vercel.app";
const PREFIX = "/rosso-di-mare";

// The script added to game pages. Plain ES5, wrapped in try so it can never break a game.
const BEACON = `<script data-kg-p>(function(){try{
var L=location,q=new URLSearchParams(L.search),S=window.localStorage;
if(q.get('notrack')==='always')S.setItem('kg_nt','1');
if(q.get('notrack')||S.getItem('kg_nt')||/dev/.test(L.hash)||navigator.webdriver)return;
function id(){return Math.random().toString(36).slice(2,10)+Math.random().toString(36).slice(2,6);}
var g=(L.pathname.split('/')[1]||'home').slice(0,24),pid=S.getItem('kg_pid');
if(!pid){pid=id();S.setItem('kg_pid',pid);}
var vk='kg_v_'+g,v=(+S.getItem(vk)||0)+1;S.setItem(vk,String(v));
var clean=function(x){return String(x||'').replace(/[^A-Za-z0-9_.-]/g,'').slice(0,40);};
var r=clean(q.get('src')||q.get('r')||q.get('utm_campaign')),src=clean(q.get('utm_source'));
if(!src&&document.referrer){try{var rh=new URL(document.referrer).hostname.replace(/^www\\./,'');if(!/khalifa\\.games$/.test(rh))src=clean(rh);}catch(e){}}
if(r)S.setItem('kg_fr',S.getItem('kg_fr')||r);
var fr=S.getItem('kg_fr')||'',sid=id(),act=0,played=0,lastIn=-1e9;
function send(ev,x){try{var b=JSON.stringify({ev:ev,g:g,pid:pid,sid:sid,v:v,r:r,fr:fr,src:src,act:Math.round(act),x:x||'',w:innerWidth,h:innerHeight});
if(!(navigator.sendBeacon&&navigator.sendBeacon('/__p',b)))fetch('/__p',{method:'POST',body:b,keepalive:true}).catch(function(){});}catch(e){}}
send('load');
function inp(){lastIn=Date.now();if(!played){played=1;send('play');}}
['pointerdown','keydown','touchstart'].forEach(function(e){addEventListener(e,inp,{capture:true,passive:true});});
setInterval(function(){if(played&&!document.hidden&&Date.now()-lastIn<20000)act+=5;},5000);
setInterval(function(){if(played&&!document.hidden&&Date.now()-lastIn<60000)send('hb');},60000);
document.addEventListener('visibilitychange',function(){if(document.hidden&&played)send('end');});
addEventListener('pagehide',function(){if(played)send('end');});
window.kgEvent=function(n,d){send('ev',String(n).slice(0,24)+(d!=null?':'+String(d).slice(0,24):''));};
}catch(e){}})();</script>`;

// 3. Banger Cross '76: /__bc/day keeps the daily race's leaderboard, /__bc/open and /__bc/find introduce strangers to each other's rooms.
//    Two small tables in the same D1. Scores come from the players' own browsers, so the board is for fun, not proof. Kept for 60 days.
const BC_OK = /^https:\/\/((www\.)?khalifa\.games|([a-z0-9-]+\.)*crazygames\.com)$|^http:\/\/localhost(:\d+)?$/;
const BC_BAD = /f+u+c?k|sh[i1]t|c+u+n+t|n[i1]+g+[ae3]|f[a4]g|b[i1]tch|wank|tw[a4]t|r[e3]t[a4]rd|sp[a4]st|p[a4]k[i1]|n[a4]z[i1]|h[i1]tl|r[a4]p[i1e3]|p[o0]rn|s[e3]x|d[i1]ck|c[o0]ck|pen[i1]s|vag[i1]n|slut|wh[o0]r|p[e3]d[o0]/i;
let bcMade = false;
const bcName = (v) => { const n = String(v || "").replace(/[^\p{L}\p{N} '\-]/gu, "").trim().slice(0, 10); return BC_BAD.test(n.replace(/[ '\-]/g, "")) ? "" : n; };
async function banger(request, env, url) {
  const origin = request.headers.get("origin") || "", head = { "content-type": "application/json", "cache-control": "no-store", vary: "origin" };
  if (origin) { if (!BC_OK.test(origin)) return new Response("{}", { status: 403, headers: head }); head["access-control-allow-origin"] = origin; }
  const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: head }), db = env.PLAYS, now = Date.now(), today = Math.floor(now / 864e5);
  try {
    if (!bcMade) {
      await db.batch([db.prepare("CREATE TABLE IF NOT EXISTS bc_day (d INTEGER, pid TEXT, name TEXT, s INTEGER, ms INTEGER, ts INTEGER, PRIMARY KEY (d, pid))"), db.prepare("CREATE INDEX IF NOT EXISTS bc_day_s ON bc_day (d, s DESC, ms)"),
        db.prepare("CREATE TABLE IF NOT EXISTS bc_open (code TEXT PRIMARY KEY, v INTEGER, n INTEGER, born INTEGER, seen INTEGER)"), db.prepare("DELETE FROM bc_day WHERE d < ?1").bind(today - 60)]); bcMade = true;
    }
    const post = request.method === "POST"; let q = {}; if (post) { const b = await request.text(); if (b.length > 400) return say({}, 413); q = JSON.parse(b) || {}; }
    const what = url.pathname.slice(6);
    if (what === "day") {
      const d = int(post ? q.d : url.searchParams.get("d"), 0, 1e6), pid = txt(post ? q.pid : url.searchParams.get("pid"), 16); if (d === null || d > today + 1 || d < today - 60) return say({}, 400);
      if (post) { if (pid.length < 8 || d < today - 1) return say({}, 400); const s = int(q.s, 0, 9000), ms = int(q.ms, 0, 9e5); if (s === null || ms === null) return say({}, 400); await db.prepare("INSERT OR IGNORE INTO bc_day (d, pid, name, s, ms, ts) VALUES (?1,?2,?3,?4,?5,?6)").bind(d, pid, bcName(q.n), s, ms, now).run(); }
      const [top, all, me] = await db.batch([db.prepare("SELECT name, s, pid = ?2 AS me FROM bc_day WHERE d = ?1 ORDER BY s DESC, ms, ts LIMIT 8").bind(d, pid), db.prepare("SELECT COUNT(*) AS n FROM bc_day WHERE d = ?1").bind(d), db.prepare("SELECT m.s AS s, (SELECT COUNT(*) FROM bc_day o WHERE o.d = m.d AND (o.s > m.s OR (o.s = m.s AND (o.ms < m.ms OR (o.ms = m.ms AND o.ts < m.ts))))) + 1 AS r FROM bc_day m WHERE m.d = ?1 AND m.pid = ?2").bind(d, pid)]);
      return say({ top: top.results.map((x) => [x.name, x.s, x.me ? 1 : 0]), n: all.results[0].n, me: me.results[0] ? [me.results[0].r, me.results[0].s] : null });
    }
    if (!post) return say({}, 405);
    const v = int(q.v, 0, 1000), code = /^DD[A-Z0-9]{6}$/.test(q.c || "") ? q.c : "", pick = (born) => db.prepare("SELECT code FROM bc_open WHERE v = ?1 AND n < 4 AND seen > ?2 AND code <> ?3 AND (born < ?4 OR (born = ?4 AND code < ?3)) ORDER BY n DESC, born LIMIT 1").bind(v, now - 8000, code || "~", born).first();
    if (what === "find") { const r = await pick(now + 1e6); return say({ c: r ? r.code : null }); }
    if (what === "open" && code) {       // the host of an open race says it is still waiting; a host on its own hears of an older race to join instead
      await db.batch([db.prepare("DELETE FROM bc_open WHERE seen < ?1").bind(now - 60000), db.prepare("INSERT INTO bc_open (code, v, n, born, seen) VALUES (?1,?2,?3,?4,?4) ON CONFLICT (code) DO UPDATE SET n = ?3, seen = ?4").bind(code, v, int(q.n, 1, 4) || 1, now)]);
      if (q.n > 1) return say({ c: null }); const me = await db.prepare("SELECT born FROM bc_open WHERE code = ?1").bind(code).first(), r = await pick(me ? me.born : now); return say({ c: r ? r.code : null });
    }
    if (what === "shut" && code) { await db.prepare("DELETE FROM bc_open WHERE code = ?1").bind(code).run(); return say({}); }
    return say({}, 404);
  } catch (e) { return say({}, 500); }
}

// 4. Snow Squad (Snow Cross until 1 Jan 2027): /__sx/day keeps the daily run's table, one best time per browser per day. Same rules as above: for fun, not proof, kept for 60 days.
let sxMade = false;
async function snow(request, env, url) {
  const origin = request.headers.get("origin") || "", head = { "content-type": "application/json", "cache-control": "no-store", vary: "origin" };
  if (origin) { if (!BC_OK.test(origin)) return new Response("{}", { status: 403, headers: head }); head["access-control-allow-origin"] = origin; }
  const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: head }), db = env.PLAYS, now = Date.now(), today = Math.floor(now / 864e5);
  if (url.pathname !== "/__sx/day") return say({}, 404);
  try {
    if (!sxMade) { await db.batch([db.prepare("CREATE TABLE IF NOT EXISTS sx_day (d INTEGER, pid TEXT, name TEXT, ms INTEGER, ts INTEGER, PRIMARY KEY (d, pid))"), db.prepare("CREATE INDEX IF NOT EXISTS sx_day_ms ON sx_day (d, ms)"), db.prepare("DELETE FROM sx_day WHERE d < ?1").bind(today - 60)]); sxMade = true; }
    const post = request.method === "POST"; let q = {}; if (post) { const b = await request.text(); if (b.length > 400) return say({}, 413); try { q = JSON.parse(b) || {}; } catch (e) { return say({}, 400); } }
    const d = int(post ? q.d : url.searchParams.get("d"), 0, 1e6), pid = txt(post ? q.pid : url.searchParams.get("pid"), 16); if (d === null || d > today + 1 || d < today - 60) return say({}, 400);
    if (post) { const ms = int(q.ms, 0, 9e5); if (pid.length < 8 || d < today - 1 || ms === null || ms < 35000) return say({}, 400);
      await db.prepare("INSERT INTO sx_day (d, pid, name, ms, ts) VALUES (?1,?2,?3,?4,?5) ON CONFLICT (d, pid) DO UPDATE SET name = ?3, ms = ?4, ts = ?5 WHERE ?4 < ms").bind(d, pid, bcName(q.n), ms, now).run(); }
    const [top, all, me] = await db.batch([db.prepare("SELECT name, ms, pid = ?2 AS me FROM sx_day WHERE d = ?1 ORDER BY ms, ts LIMIT 8").bind(d, pid), db.prepare("SELECT COUNT(*) AS n FROM sx_day WHERE d = ?1").bind(d), db.prepare("SELECT m.ms AS ms, (SELECT COUNT(*) FROM sx_day o WHERE o.d = m.d AND (o.ms < m.ms OR (o.ms = m.ms AND o.ts < m.ts))) + 1 AS r FROM sx_day m WHERE m.d = ?1 AND m.pid = ?2").bind(d, pid)]);
    return say({ top: top.results.map((x) => [x.name, x.ms, x.me ? 1 : 0]), n: all.results[0].n, me: me.results[0] ? [me.results[0].r, me.results[0].ms] : null });
  } catch (e) { return say({}, 500); }
}

const EVENTS = new Set(["load", "play", "hb", "end", "ev"]);
const txt = (v, n) => String(v == null ? "" : v).replace(/[^A-Za-z0-9_.:-]/g, "").slice(0, n);
const int = (v, lo, hi) => { v = Math.round(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null; };

async function record(request, env) {
  if (request.method !== "POST" || !env.PLAYS) return new Response(null, { status: 204 });
  try {
    const body = await request.text();
    if (body.length > 1500) return new Response(null, { status: 204 });
    const d = JSON.parse(body);
    if (!d || !EVENTS.has(d.ev)) return new Response(null, { status: 204 });
    const ua = request.headers.get("user-agent") || "";
    const os = /iPhone|iPad|iPod/.test(ua) ? "ios" : /Android/.test(ua) ? "android" : /Windows/.test(ua) ? "windows" : /Mac OS X/.test(ua) ? "mac" : /CrOS/.test(ua) ? "chromeos" : /Linux/.test(ua) ? "linux" : "other";
    const dev = /iPad|Tablet/.test(ua) ? "tablet" : /Mobi|iPhone|Android/.test(ua) ? "phone" : "desktop";
    if (/bot|crawl|spider|headless|preview/i.test(ua)) return new Response(null, { status: 204 });
    await env.PLAYS.prepare("INSERT INTO plays (ts, ev, g, pid, sid, v, r, fr, src, act, x, country, dev, os, w, h) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16)")
      .bind(Date.now(), d.ev, txt(d.g, 24) || "home", txt(d.pid, 16), txt(d.sid, 16), int(d.v, 1, 100000), txt(d.r, 40), txt(d.fr, 40), txt(d.src, 40), int(d.act, 0, 86400), txt(d.x, 50), txt(request.cf && request.cf.country, 2), dev, os, int(d.w, 0, 10000), int(d.h, 0, 10000))
      .run();
  } catch (e) {}
  return new Response(null, { status: 204 });
}

// Adds the beacon to a successful HTML page; anything else passes through untouched.
function withBeacon(res) {
  const type = res.headers.get("content-type") || "";
  if (res.status !== 200 || !type.includes("text/html")) return res;
  return new HTMLRewriter().on("body", { element(el) { el.append(BEACON, { html: true }); } }).transform(res);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;

    if (p === "/__p") return record(request, env);
    if (p.startsWith("/__bc/")) return banger(request, env, url);
    if (p.startsWith("/__sx/")) return snow(request, env, url);

    if (p === PREFIX) {
      url.pathname = PREFIX + "/";
      return Response.redirect(url.toString(), 301);
    }

    if (p.startsWith(PREFIX + "/")) {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method not allowed", { status: 405 });
      }
      const target = GAME + p.slice(PREFIX.length) + url.search;
      let upstream;
      try {
        upstream = await fetch(target, {
          method: request.method,
          headers: {
            accept: request.headers.get("accept") || "*/*",
            "accept-language": request.headers.get("accept-language") || "en",
            "user-agent": request.headers.get("user-agent") || "khalifa-games-forwarder",
          },
          redirect: "follow",
        });
      } catch (err) {
        return new Response("The game is not reachable just now. Try again shortly.", {
          status: 502,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }
      const headers = new Headers();
      for (const k of ["content-type", "cache-control", "etag", "last-modified"]) {
        const v = upstream.headers.get(k);
        if (v) headers.set(k, v);
      }
      headers.set("x-forwarded-from", "rosso-di-mare");
      return new Response(upstream.body, { status: upstream.status, headers });
    }

    const res = await env.ASSETS.fetch(request);
    return request.method === "GET" ? withBeacon(res) : res;
  },
};
