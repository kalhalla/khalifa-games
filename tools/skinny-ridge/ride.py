"""Simulated riders for Skinny Ridge BMX. They prove a track can be ridden, not that it is fun.
  python3 tools/skinny-ridge/ride.py                       cruise, then riders who watch the strip
  python3 tools/skinny-ridge/ride.py ride 1-30 1,2,3 go=.6 read=.3 aim=1
  python3 tools/skinny-ridge/ride.py run my-check.py       your own script, with `pg`, `batch` and BOT3 in scope
town 1 rides the town; lv 1 is the difficulty for anyone who has passed 300 m.
Options: go throttle -1..1; read reaction time to the red strip in seconds; aim 1 lines up; lag steering delay; early metres; flip 1.
Needs: pip playwright, and Three.js r128 as three.min.js beside this file or in THREE_JS (npm three@0.128.0, build/three.min.js).
Software drawing makes screenshots slow; pg.evaluate("PD.draw()") then canvas.toDataURL() is reliable."""
import collections, os, pathlib, sys
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; PAGE = pathlib.Path(os.environ.get('PAGE', HERE.parents[1] / 'skinny-ridge' / 'index.html')).resolve()   # PAGE=... rides another build
THREE = os.environ.get('THREE_JS', str(HERE / 'three.min.js'))
BOT3='''(o)=>{const P=PD,R=P.R,S=P.S;P.manual(true);if(R.mode=='ride'&&0)0;P.release();P.where&&P.where(o.town||0,o.lv||0);const gen=P.load(o.seed,o.p);let K=P.K();P.thumb(200);let h=false,t=0,mx=0,rough=0,sat=0,lag=[],fl=false,drops=[],lw=P.tally.wrecks,run0=P.run();
 window.botstep=()=>{K=P.K();const L=P.lip(),e=o.crouch?-9:(o.early||1.5);
  if(!R.air||R.burst){fl=false; if(!h&&!(L-R.s<e)){P.thumb(200);P.thumbY(400);P.press();h=true} if(h&&!R.air&&L-R.s<e){P.release();h=false}}
  else if(R.big){const left=R.hit.t-R.airT;if(h&&!fl){P.release();h=false} const a=P.slope(R.hit.s); const need=(2*Math.PI+a)/(235*Math.PI/180)+.12;
    if(o.flip&&!fl&&left<need+.1&&left>need-.25){P.press();h=true;fl=true} if(fl&&h&&R.turned>2*Math.PI+a-.26){P.release();h=false}}
  else if(h){P.release();h=false}
  let st=0; if(!o.dumb){const k=P.at(R.s+R.v*.25).k,hp=S.A/100; const yaw=(R.v*k-3*R.p-(R.d-(P.line?P.line(R.s):0))*6.6/Math.max(R.v,8))-hp*(R.v*P.at(R.s).k-2.2*R.p); st=Math.max(-1,Math.min(1,yaw*Math.max(R.v,9)/S.L)); st=Math.sign(st)*Math.pow(Math.abs(st),.8)}
  let go=o.go||0;if(o.read&&!R.air){const q=P.padAt(L);if(q&&L-R.s<R.v*1.9){const f=P.foresee(),v=P.verdict(f);window.gl=window.gl||[];if(window.ll!=L){ll=L;lt=null} if(v=='fast'||v=='slow')lt=0; gl.push(v=='fast'?-1:v=='slow'?1:lt===0?0:go);go=gl.length>o.read*120?gl.shift():go;if(L-R.s<R.v*1.1){const u=(-f.d*o.aim/Math.max(8,L-R.s+30)*3)-(S.A/100)*(R.v*P.at(R.s).k-2.2*R.p);st=Math.max(-1,Math.min(1,u*Math.max(R.v,9)/S.L));}}else window.gl=[];}
  lag.push(st); st=lag.length>(o.lag||0)*120?lag.shift():0; if(h&&!R.air) P.thumb(200+st*S.M*.99); P.gas(go);if(o.crouch){const L=P.lip()-R.s;P.thumbY(L<26&&L>2?400+S.M*.62:L<=2?400-20:400)} };
 if(o.ret)return K.plan.join(' '); const b0=P.run().base;let vs=[],lands=[];
 while(t<200&&R.mode=='ride'&&P.run().planet==o.p){botstep();const a=R.air,at=R.airT,pd=R.pad,bg=R.big&&!R.burst,zk=P.kindAt(R.s);P.step(1/120);t+=1/120;mx=Math.max(mx,Math.abs(R.d));if(R.rough&&!R.air)rough+=1/120;if(Math.abs(R.st)>.95)sat+=1/120;if(a&&!R.air&&!bg&&at>.35&&zk!='open')lands.push([+at.toFixed(1),'STRAY '+zk]);if(a&&!R.air&&pd&&pd.slam<99&&window.LG)LG.push([o.p,o.go||0,+pd.v.toFixed(1),+R.vs.toFixed(1),+(R.s-pd.a).toFixed(1),+(pd.b-pd.a).toFixed(1),R.mode=='ride'?+R.d.toFixed(1):document.getElementById('why').textContent]);if(a&&!R.air&&bg){lands.push([+at.toFixed(1),document.getElementById('msg').textContent.slice(0,26)])}}
 const ok=R.mode=='ride';const why=ok?'':document.getElementById('why').textContent+' @'+(R.s|0)+' '+P.kindAt(R.s)+' '+((K.pads.findIndex(q=>q.lip>R.s)+K.pads.length+1)%(K.pads.length+1))+'/'+K.pads.length;if(h)P.release();
 return {seed:o.seed,p:o.p,ok,why,t:+t.toFixed(1),len:K.end|0,mx:+mx.toFixed(1),rough:+rough.toFixed(1),sat:+sat.toFixed(1),lands,gen:gen|0,plan:P.run().planet==o.p?K.plan.join(' '):'' ,d:K.drops.map(g=>Math.round(g.H)+g.kind)}}'''
def batch(name,seeds,planets,**k):
  for p in planets:
    rs=[pg.evaluate(BOT3,dict(seed=s,p=p,**k)) for s in seeds]
    bad=[r for r in rs if not r['ok']]; T=[r['t'] for r in rs if r['ok']] or [0]
    C=collections.Counter(l[1].split(':')[0].split(',')[0] for r in rs for l in r['lands']); air=[l[0] for r in rs for l in r['lands']] or [0]
    print(name,'planet',p,'ok',len(rs)-len(bad),'/',len(rs),'time',min(T),'-',max(T),'avg',round(sum(T)/len(T)),'maxd',max(r['mx'] for r in rs),'sat',max(r['sat'] for r in rs),'rough',max(r['rough'] for r in rs),'air',min(air),max(air),dict(C),'gen ms',max(r['gen'] for r in rs))
    print('    ',dict(collections.Counter(r['why'].split(' @')[0] for r in bad)),[r['why'].split(' @')[1] for r in bad][:8])

with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  pg=b.new_page(viewport={'width':390,'height':780},has_touch=True)
  pg.on('pageerror',lambda e:print('ERR',e))
  pg.route('**/cdnjs.cloudflare.com/**',lambda r:r.fulfill(path=THREE,content_type='text/javascript'))
  pg.goto(PAGE.as_uri()); pg.wait_for_timeout(1500); a=sys.argv[1:]
  if a[:1]==['run']: exec(open(a[1]).read())
  elif a[:1]==['ride']:
    lo,hi=map(int,a[1].split('-')); batch('ride',range(lo,hi+1),[int(x) for x in a[2].split(',')],**{k:float(v) for k,v in (x.split('=') for x in a[3:])})
  else:
    batch('cruise',range(1,11),[1]); batch('watching the strip',range(1,11),[2,3],go=.6,read=.3,aim=1)
  b.close()
