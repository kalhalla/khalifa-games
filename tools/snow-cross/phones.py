"""Three phone-sized pages racing through a stand-in relay with the real one's rules (600 characters, 8 a room), plus lag.
  python3 tools/snow-cross/phones.py [outdir]     LAG=60 JITTER=40 in ms, one way
Needs: pip playwright; ws from npm (NODE_PATH); Three.js r128 as THREE_JS=/path/three.min.js. Riders are driven by the bot brain."""
import os, sys, subprocess, tempfile, pathlib, time, json, http.server, threading, functools
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/sx'; os.makedirs(OUT,exist_ok=True)
RELAY='''const {WebSocketServer}=require('ws'),LAG=+process.env.LAG||60,J=+process.env.JITTER||40,rooms=new Map(),st={n:0,max:0,drop:0};const w=new WebSocketServer({port:0},()=>console.log(w.address().port));
w.on('connection',(ws,q)=>{const m=q.url.match(/^\\/room\\/([A-Z0-9]{4,8})$/);if(!m)return ws.close();const R=rooms.get(m[1])||rooms.set(m[1],new Set()).get(m[1]);if(R.size>=8)return ws.close();const id=Math.random().toString(16).slice(2,10);let next=0;
const cast=t=>{const at=Math.max(next,Date.now()+LAG+Math.random()*J);next=at;setTimeout(()=>{for(const o of R)if(o!==ws)try{o.send(t)}catch(e){}},at-Date.now())};R.add(ws);cast(JSON.stringify({t:'join',id}));
ws.on('message',d=>{const s=d.toString();st.n++;st.max=Math.max(st.max,s.length);if(s.length>600){st.drop++;return}cast('{"f":"'+id+'","d":'+s+'}')});ws.on('close',()=>{R.delete(ws);cast(JSON.stringify({t:'leave',id}))})});
process.stdin.on('data',()=>console.log(JSON.stringify(st)));'''
f=tempfile.NamedTemporaryFile('w',suffix='.js',delete=False); f.write(RELAY); f.close()
rl=subprocess.Popen(['node',f.name],stdout=subprocess.PIPE,stdin=subprocess.PIPE,text=True); port=rl.stdout.readline().strip()
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('localhost',0),functools.partial(H,directory=str(ROOT))); threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE=f'http://localhost:{srv.server_port}/snow-cross/'; REL=f'relay=ws://localhost:{port}/room/'; errs=[]; bad=[]
def ok(n,v): print('ok  ' if v else 'FAIL',n); v or bad.append(n)
with sync_playwright() as p:
  brs=[]
  def phone(n,url):
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']); brs.append(b)
    c=b.new_context(viewport={'width':300,'height':600},has_touch=True,is_mobile=True,device_scale_factor=1); g=c.new_page()
    g.on('pageerror',lambda e:errs.append(n+': '+str(e))); g.on('console',lambda m:errs.append(n+': '+m.text) if m.type=='error' and 'ERR_' not in m.text and '404' not in m.text else 0)
    g.route('**/cdnjs.cloudflare.com/**',lambda r:r.fulfill(path=os.environ['THREE_JS'],content_type='text/javascript')); g.goto(url); g.wait_for_timeout(1200); return g
  shot=lambda g,n: g.screenshot(path=f'{OUT}/{n}.png',timeout=120000)
  # the page draws a picture only now and then here: software drawing would otherwise starve the clock
  LIGHT="()=>{const r=PD.info;PD.light&&PD.light(true)}"
  A=phone('A',BASE+'?menu&'+REL); A.fill('#name','Khal'); shot(A,'01-menu'); A.tap('#friends'); A.wait_for_timeout(600); shot(A,'02-invite'); code=A.evaluate('PD.NET.code'); link=BASE+'?join='+code+'&'+REL; print('code',code)
  B=phone('B',link); shot(B,'03-invited'); B.fill('#name','Ramsey'); B.tap('#accept'); C=phone('C',link); C.fill('#name','<b>Max'); C.tap('#accept'); C.wait_for_timeout(1500); shot(A,'04-lobby-host'); shot(B,'05-lobby-guest')
  ok('three seats, three colours',A.evaluate('PD.NET.seats.filter(Boolean).length')==3 and sorted(g.evaluate('PD.riders.indexOf(PD.me)') for g in (A,B,C))==[0,1,2])
  ok('odd names are cleaned',A.evaluate('PD.NET.seats[2].name')=='bMax')
  P=[A,B,C]
  for g in P: g.evaluate("()=>{PD.light(true);const T=PD.TYPES;PD.riders.forEach(r=>r.auto=false);window.drive=()=>{PD.riders.forEach(r=>r.auto=r===PD.me)};window.LOG=[];setInterval(()=>{drive();if(PD.race.phase=='race'){const t=PD.NET.off+performance.now()-PD.NET.T0;LOG.push([PD.NET.no,t,PD.riders.map(r=>[+r.s.toFixed(2),+r.d.toFixed(2),r.X.on?1:0,r.time])])}},50)}")
  def gate(ps):
    for g in ps: g.wait_for_function("PD.race.phase=='race'",timeout=30000)
  def ended(ps,t=90):
    for g in ps:
     try: g.wait_for_function("PD.race.order.length==4&&!document.getElementById('card').hidden",timeout=t*1000)
     except Exception:
      for q in ps: print('STUCK',q.evaluate("JSON.stringify([PD.ui,PD.race.phase,PD.race.t,PD.race.over,PD.NET.racing,PD.NET.host,PD.riders.map(r=>[r.i,r.ctl,r.s|0,r.time,r.X.on])])"))
      print(errs[:5]); raise
  def agree(a,b,no):
    la,lb=[[x for x in g.evaluate('LOG') if x[0]==no] for g in (a,b)]; out=[]; j=0
    for n,t,r in la:
      while j<len(lb)-1 and abs(lb[j+1][1]-t)<=abs(lb[j][1]-t): j+=1
      if lb and abs(lb[j][1]-t)<14 and 2000<t<44000:
        for i in range(4):
          if not r[i][2] and not lb[j][2][i][2]: out.append((abs(r[i][0]-lb[j][2][i][0]),abs(r[i][1]-lb[j][2][i][1])))
    if not out: return 'no overlap'
    s=sorted(x[0] for x in out); d=sorted(x[1] for x in out); n=len(s); return dict(samples=n,along_median=round(s[n//2],2),along_95=round(s[int(n*.95)],2),across_median=round(d[n//2],2),across_95=round(d[int(n*.95)],2))
  A.evaluate("document.querySelectorAll('#lobby .runs button')[2].click()"); A.wait_for_timeout(5000); ok('the host picks the hard run and every phone builds it',[g.evaluate('PD.run') for g in P]==[2,2,2]); ok('same course on every phone',len(set(g.evaluate("PD.K().fin.toFixed(3)+' '+PD.H(700).toFixed(4)") for g in P))==1); ok('guests cannot change it',B.evaluate("document.querySelectorAll('#lobby .runs button')[0].disabled"))
  A.evaluate("document.querySelectorAll('#lobby .runs button')[1].click()");      # and changes his mind just before starting
  A.evaluate('PD.tally.m=[3,3,0,0,0,0];PD.S.K=1;PD.NET.seats[0].kit=1'); A.wait_for_timeout(1500);
  A.tap('#begin'); A.wait_for_timeout(2500); ok('everyone is at the gate',all(g.evaluate('PD.ui')=='race' for g in P)); ok('the host\'s kit shows on every phone',[g.evaluate('PD.riders[0].kit') for g in P]==[1,1,1]); gate(P); t=[g.evaluate("PD.race.t-(PD.NET.off+performance.now()-PD.NET.T0)/1000") for g in P]; ok('race clocks follow the shared clock '+str([round(x,3) for x in t]),max(map(abs,t))<.2)
  A.wait_for_timeout(9000); [g.evaluate('PD.light(false)') for g in P]; A.wait_for_timeout(500); [shot(g,'06-race-'+n) for g,n in zip(P,'ABC')]; [g.evaluate('PD.light(true)') for g in P]
  ended(P); A.wait_for_timeout(700); O=[g.evaluate("PD.race.order.map(r=>r.i+':'+r.time.toFixed(2)).join(' ')") for g in P]; print('    ',O[0]); ok('all three show the same result',len(set(O))==1); print('     A v B',agree(A,B,1)); print('     B v C',agree(B,C,1))
  [shot(g,'07-result-'+n) for g,n in zip(P,'ABC')]; ok('win counted once',A.evaluate('PD.NET.wins.reduce((a,b)=>a+b)')==1)
  A.evaluate("document.querySelectorAll('#card .runs button')[3].click()"); A.wait_for_timeout(700); ok('Big Air chosen between races shows on every phone',all(g.evaluate("document.querySelectorAll('#card .runs button')[3].getAttribute('aria-checked')")=='true' for g in P))
  for g in P: g.tap('#again'); g.wait_for_timeout(250)
  gate(P); ok('rematch when all are ready',all(g.evaluate('PD.NET.no')==2 for g in P))
  # C's line dies in the middle of a race and stays dead: a bot must ride for him
  C.wait_for_timeout(8000); C.close(); A.wait_for_timeout(6000); ok('a bot rides for someone who left',A.evaluate("PD.riders[2].ctl")=='bot'); s0=B.evaluate('PD.riders[2].s'); B.wait_for_timeout(1500); ok('and the other phone sees it move',B.evaluate('PD.riders[2].s')>s0+8)
  ended([A,B]); O=[g.evaluate("PD.race.order.map(r=>r.i+':'+r.time.toFixed(2)).join(' ')") for g in (A,B)]; print('     Big Air',A.evaluate("PD.riders.map(r=>[r.pts,r.top.s])")); ok('Big Air scores agree, and the top score wins',A.evaluate("PD.run===3&&JSON.stringify(PD.race.order.map(r=>r.pts))===JSON.stringify(PD.riders.map(r=>r.pts).sort((a,b)=>b-a))") and len(set(g.evaluate("JSON.stringify(PD.riders.map(r=>r.pts))") for g in (A,B)))==1); ok('same result again',O[0]==O[1])
  # the snow park: rails and the half pipe, drawn on someone else's phone
  A.evaluate("document.querySelectorAll('#card .runs button')[4].click()"); A.wait_for_timeout(700)
  for g in (A,B): g.tap('#again'); g.wait_for_timeout(250)
  A.wait_for_timeout(400)
  if A.evaluate('!PD.NET.racing'): A.tap('#again')
  for g in (A,B): g.evaluate("()=>{window.PK=[];setInterval(()=>{const r=PD.riders[1];PK.push([PD.NET.off+performance.now()-PD.NET.T0,r.s,r.y-PD.H(r.s),r.pipe?1:0,r.grind?1:0,r.air?1:0])},50)}")
  gate([A,B]); A.wait_for_timeout(46000); [g.evaluate('PD.light(false)') for g in (A,B)]; A.wait_for_timeout(400); [shot(g,'09-park-'+n) for g,n in zip((A,B),'AB')]; [g.evaluate('PD.light(true)') for g in (A,B)]
  ended([A,B]); a,b=[g.evaluate('PK') for g in (A,B)]; j=0; D=[]
  for q in b:
    while j<len(a)-1 and abs(a[j+1][0]-q[0])<=abs(a[j][0]-q[0]): j+=1
    if abs(a[j][0]-q[0])<14 and q[3] and a[j][3]: D.append((abs(a[j][1]-q[1]),abs(a[j][2]-q[2])))
  h=sorted(x[1] for x in D); s=sorted(x[0] for x in D); print('     in the pipe, A\'s picture of B:',dict(samples=len(D),along_95=s[int(len(s)*.95)] if s else None,height_median=h[len(h)//2] if h else None,height_95=h[int(len(h)*.95)] if h else None)); ok('the other phone draws him in the pipe and on the rails',len(D)>50 and h[len(h)//2]<.8 and any(x[4] for x in a)); print('     park',A.evaluate("PD.riders.map(r=>[r.pts,r.top.s])")); ok('park scores agree',len(set(g.evaluate("JSON.stringify(PD.riders.map(r=>r.pts))") for g in (A,B)))==1)
  # the host vanishes in the middle of the next race: the guest takes over and it still finishes
  for g in (A,B): g.tap('#again'); g.wait_for_timeout(250)
  A.wait_for_timeout(400); 
  if A.evaluate('!PD.NET.racing'): A.tap('#again')
  gate([A,B]); A.wait_for_timeout(9000); A.close(); B.wait_for_timeout(9000); ok('guest becomes host',B.evaluate('PD.NET.host')); ended([B]); ok('race still finishes',True); shot(B,'08-after-host-left')
  B.evaluate("PD.goMenu()"); B.wait_for_timeout(300); ok('back to the menu',B.evaluate("PD.ui")=='menu')
  rl.stdin.write('x\n'); rl.stdin.flush(); st=json.loads(rl.stdout.readline()); print('     relay',st); ok('no message too long',st['drop']==0); ok('no errors',not errs); print('\n'.join(sorted(set(errs))[:8]))
  for b in brs: b.close()
rl.kill(); srv.shutdown(); print('FAILED' if bad else 'ALL OK',bad or ''); sys.exit(bool(bad))
