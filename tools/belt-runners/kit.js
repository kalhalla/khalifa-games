// shared by every tool: serves build/, opens the game with its draw loop stopped, one browser at a time across all agents
const http=require('http'),fs=require('fs'),path=require('path'),cp=require('child_process');
let pw;for(const p of ['playwright','/opt/npm-tools/node_modules/playwright'])try{pw=require(p);break;}catch(e){}
const B=path.join(__dirname,'build'),LOCK='/tmp/belt-render.lock';
const T={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png','.json':'application/json'};
function serve(){return new Promise(r=>{const s=http.createServer((q,a)=>{const f=path.join(B,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){a.writeHead(404);a.end();}else{a.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});a.end(d);}});}).listen(0,()=>r({url:'http://localhost:'+s.address().port+'/',close:()=>s.close()}));});}
async function lock(){for(;;){try{fs.writeFileSync(LOCK,''+process.pid,{flag:'wx'});break;}catch(e){let p=0;try{p=+fs.readFileSync(LOCK,'utf8');process.kill(p,0);}catch(x){try{if(x.code==='ESRCH')fs.unlinkSync(LOCK);}catch(y){}}await new Promise(r=>setTimeout(r,400+Math.random()*400));}}process.on('exit',()=>{try{if(+fs.readFileSync(LOCK,'utf8')===process.pid)fs.unlinkSync(LOCK);}catch(e){}});}
async function start(){await lock();const s=await serve(),b=await pw.chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  const errs=[];
  async function open(o={}){const c=await b.newContext({viewport:{width:o.w||390,height:o.h||844},hasTouch:!!o.touch,isMobile:!!o.touch,deviceScaleFactor:1});const p=await c.newPage();
    p.on('pageerror',e=>{errs.push(e.message);console.log('PAGE ERROR',e.message);});p.on('console',m=>{if(m.type()==='error'){errs.push(m.text());console.log('CONSOLE',m.text().slice(0,300));}});
    if(o.init)await p.addInitScript(o.init);if(o.route)await o.route(p);
    if(!o.live)await p.addInitScript(()=>{let s=7;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647;};window.requestAnimationFrame=()=>0;});
    if(o.save)await p.addInitScript(v=>{if(!localStorage.getItem('br3'))localStorage.setItem('br3',JSON.stringify(v));},o.save);
    await p.goto(s.url+(o.q||''));await p.waitForFunction(()=>window.__dbg&&__dbg('!!astro'),null,{timeout:60000});
    p.d=c=>p.evaluate(c=>__dbg(c),c);return p;}
  return {open,errs,url:s.url,browser:b,close:async()=>{await b.close();s.close();}};}
// stand-in players, defined inside the page. mode: idle, casual, good
const BOTS=`(function(){persist=function(){};var S=[{},{},{}],slot=[0,1,-1];window.MODE='good';window.resetPol=function(){S=[{},{},{}];};
window.pol=function(i){if(window.MODE==='idle')return V(0,0);var p=players[i],s=S[i],late=window.MODE==='casual'?3+i:0.8;if(t<late||p.respawn>0)return V(0,0);p.slot=slot[i];var sd=LV.distract;LV.distract=0;p.distract=0;var v=hazAvoid(p,botInput(p,FIXED));LV.distract=sd;if(window.MODE==='good')return v;
s.t=(s.t||0)-FIXED;if(s.t<=0){s.t=0.5;var a=(rnd()-0.5)*1.4;s.h=rnd()<0.7?V(v.x*Math.cos(a)-v.z*Math.sin(a),v.x*Math.sin(a)+v.z*Math.cos(a)):V(0,0);}return s.h||V(0,0);};
readInput=function(){return window.pol(0);};1})()`;
module.exports={start,BOTS,sleep:ms=>new Promise(r=>setTimeout(r,ms))};
