// Two jobs, both listed under run_worker_first in wrangler.jsonc:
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
