"""Checks for the CrazyGames build:  python3 tools/sheer-nerve/crazygames/check.py [pictures folder]
Riders on the first ride (nothing, late, muddled, good), the same planets as the live game, and the same ride at 60, 144 and 165 Hz.
Everything runs in software-drawn desktop Chromium. It says nothing about real phones."""
import json, pathlib, sys, time
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; PAGE = (HERE/'dist'/'index.html').as_uri(); THREE = str(HERE/'three.min.js')
SIDE = """(o)=>{const P=PD,R=P.R;P.manual(true);P.blind=1;P.firstRide();let t=0,log=[],held=false,why='',dropAt=0,maxd=0,min=99,seen={},q=[];
 const K=P.K(),sch=K.school,ev=(at,f)=>q.push([at,f]);
 while(t<120&&R.mode=='ride'&&!P.waiting()){
  const S=P.inSchool(),L=P.lip()-R.s; if(R.big&&!dropAt)dropAt=t; if(S){maxd=Math.max(maxd,Math.abs(R.d));min=Math.min(min,R.v)}
  const cue=(k,c,f)=>{if(c&&!seen[k]){seen[k]=1;ev(t+o.lag,f)}};
  if(o.kind=='late'){P.useInput('touch');
   if(S){cue('lean',R.s>10,()=>{P.thumb(200);P.press();held=true;P.thumb(260)});cue('back',R.s>45,()=>P.thumb(170));cue('mid',R.s>75,()=>P.thumb(200));
    cue('j1',L<7&&R.s<K.L2,()=>{if(held){P.release();held=false}});cue('flip',R.big,()=>{P.press();held=true});cue('land',seen.flip&&!R.big&&!R.air,()=>{P.release();held=false});cue('gas',R.s>K.L3&&!R.air,()=>P.gas(1));}
   else break}
  if(o.kind=='mash'){P.useInput('touch');if(!S)break;if((t*120|0)%37==0){if(held)P.release();else{P.thumb(200);P.press()}held=!held}P.thumb(200+70*Math.sin(t*3.1));P.gas(Math.sin(t)>0?1:-1)}
  for(let i=q.length-1;i>=0;i--)if(t>=q[i][0]){q[i][1]();q.splice(i,1)}
  P.tick(1/60);t+=1/60;
  if(R.mode!='ride')why=document.getElementById('why').textContent;
 }
 if(held)P.release();P.gas(0);
 return {kind:o.kind,lag:o.lag,left:R.mode!='ride'?'CRASHED '+why+' at '+(R.s|0):P.waiting()?'waiting for the player':'through the lessons',school:sch|0,t:+t.toFixed(1),drop_at:+dropAt.toFixed(1),maxd:+maxd.toFixed(1),slowest:+min.toFixed(1),learnt:P.done()}}"""
RATE = """(hz)=>{const P=PD,R=P.R;P.manual(true);P.blind=1;P.useInput('touch');P.firstRide();const out=[];let f=0;const plan=[[1,()=>{P.thumb(200);P.thumbY(400);P.press()}],[2,()=>P.thumb(225)],[6,()=>P.thumb(190)],[10,()=>P.thumb(200)],[12,()=>P.gas(1)],[20,()=>P.gas(0)],[40,()=>P.release()],[58,()=>P.press()],[62,()=>P.release()]];
 // inputs land on whole thirds of a second, which are whole frames at every rate; only the size of the drawn frame changes
 let i=0;while(f<27*hz){while(i<plan.length&&plan[i][0]*hz/3<=f)plan[i++][1]();P.tick(1/hz);f++}
 P.gas(0);P.release();return [hz,f,R.mode,R.s,R.d,R.v]}"""
def live():  # the live game with only the shuffle mended, to compare tracks with
  s = (HERE/'build.py').read_text(); g = {}; exec('\n'.join(l for l in s.splitlines() if l.startswith(('SORT =','SHUFFLE ='))), g)
  t = (HERE.parents[2]/'sheer-nerve'/'index.html').read_text(); assert g['SORT'] in t
  f = HERE/'dist'/'live-check.html'; f.write_text(t.replace(g['SORT'], g['SHUFFLE'])); return f.as_uri()
def main(shots):
  with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def page(url, **k):
      c = b.new_context(**k); g = c.new_page(); g.asked = []
      g.on('request', lambda q: g.asked.append(q.url) if q.url.startswith('http') else None); g.on('pageerror', lambda e: print('ERR', e)); g.on('console', lambda m: print('CON', m.text[:300]) if m.type == 'error' else None)
      g.route('**/cdnjs.cloudflare.com/**', lambda r: r.fulfill(path=THREE, content_type='text/javascript')); g.goto(url); g.wait_for_timeout(1500); return g
    g = page(PAGE, viewport={'width':390,'height':780}, has_touch=True)
    print('first visit:', g.evaluate("[PD.home()?'title screen':'riding',PD.inSchool()]"), 'outside requests:', g.asked)
    print(g.evaluate(SIDE, dict(kind='nothing', lag=0)))
    for lag in (.4, .8, 1.2, 1.6, 2.5): print(g.evaluate(SIDE, dict(kind='late', lag=lag)))
    print(g.evaluate(SIDE, dict(kind='mash', lag=0)))
    same = "()=>{const o=[];for(let p=1;p<5;p++)for(let s=1;s<9;s++){PD.load(s*31,p);let h=0;for(let x=0;x<PD.K().end;x+=3){h=(h*31+Math.round(1e4*(PD.H(x)+PD.at(x).x+PD.wide(x)*7+PD.edge(x)*3)))|0}o.push(h+':'+PD.K().posts.length)}return o.join()}"
    l = page(live(), viewport={'width':390,'height':780}, has_touch=True); first = g.evaluate(same); print('same track every time (32 tracks, 6 builds each):', all(g.evaluate(same) == first for _ in range(5)), '| same planets as live:', first == l.evaluate(same))
    for hz in (60, 144, 165, 30): print('ride at', *g.evaluate(RATE, hz))
    b.close(); (HERE/'dist'/'live-check.html').unlink()
if __name__ == '__main__': main(sys.argv[1:] and sys.argv[1])
