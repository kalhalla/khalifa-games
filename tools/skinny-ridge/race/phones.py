"""Several phone-sized pages racing through a stand-in relay with the real one's rules (600 characters, 8 a room), plus lag.
  python3 tools/skinny-ridge/race/build.py && python3 tools/skinny-ridge/race/phones.py [outdir]     LAG=60 JITTER=40 in ms, one way
Needs pip playwright, and ws from npm (NODE_PATH). Riders are steered by the bots' own hands. Software drawing is slow, so pictures are off (PD.blind) except for the shots."""
import os, sys, subprocess, tempfile, pathlib, json, http.server, threading, functools, base64
from playwright.sync_api import sync_playwright
HERE=pathlib.Path(__file__).resolve().parent; OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/snr'; os.makedirs(OUT,exist_ok=True)
RELAY='''const {WebSocketServer}=require('ws'),LAG=+process.env.LAG||60,J=+process.env.JITTER||40,rooms=new Map(),st={n:0,max:0,drop:0};const w=new WebSocketServer({port:0},()=>console.log(w.address().port));
w.on('connection',(ws,q)=>{const m=q.url.match(/^\\/room\\/([A-Z0-9]{4,8})$/);if(!m)return ws.close();const R=rooms.get(m[1])||rooms.set(m[1],new Set()).get(m[1]);if(R.size>=8)return ws.close();const id=Math.random().toString(16).slice(2,10);let next=0;
const cast=t=>{const at=Math.max(next,Date.now()+LAG+Math.random()*J);next=at;setTimeout(()=>{for(const o of R)if(o!==ws)try{o.send(t)}catch(e){}},at-Date.now())};R.add(ws);cast(JSON.stringify({t:'join',id}));
ws.on('message',d=>{const s=d.toString();st.n++;st.max=Math.max(st.max,s.length);if(s.length>600){st.drop++;return}cast('{"f":"'+id+'","d":'+s+'}')});ws.on('close',()=>{R.delete(ws);cast(JSON.stringify({t:'leave',id}))})});
process.stdin.on('data',()=>console.log(JSON.stringify(st)));'''
f=tempfile.NamedTemporaryFile('w',suffix='.js',delete=False); f.write(RELAY); f.close()
rl=subprocess.Popen(['node',f.name],stdout=subprocess.PIPE,stdin=subprocess.PIPE,text=True); port=rl.stdout.readline().strip()
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('localhost',0),functools.partial(H,directory=str(HERE/'dist'))); threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE=f'http://localhost:{srv.server_port}/index.html'; REL=f'relay=ws://localhost:{port}/room/'; errs=[]; bad=[]
def ok(n,v): print('ok  ' if v else 'FAIL',n,flush=True); v or bad.append(n)
# a pair of hands on the real controls' variables; steers, jumps, flips and pedals like a middling player
HANDS="""window.HAND={go:.1,off:0};let fl=false;
window.hands=()=>{if(R.mode!=='ride'||RC.done||RC.phase!=='ride')return;const L=nextLip-R.s,pad=padAt(nextLip),thin=smooth(3.9,3,wide(R.s));let go=HAND.go,st=steerTo(HAND.off*(1-thin));if(!R.air&&pad&&L<R.v*1.9){const f=verdict(foresee());go=f==='fast'?-1:f==='slow'?1:HAND.go;if(L<R.v*1.1)st=steerTo(0)}RC.auto={st,go};
if(!R.air){fl=false;held=true;fresh=false;if(L>0&&L<1.5){held=false;hop()}}else if(R.big){const left=R.hit.t-R.airT,a=slope(R.hit.s),need=(2*Math.PI+a)/FLIP+.12;if(!fl&&left<need+.1&&left>need-.25)fl=held=fresh=true;else if(fl&&held&&R.turned>2*Math.PI+a-.26)held=fresh=false;else if(!fl)held=fresh=false}else held=fresh=false}"""
def light(g,v): g.evaluate('v=>{PD.blind=v}',v)
def shot(g,n): light(g,False); g.wait_for_timeout(700); g.screenshot(path=f'{OUT}/{n}.png',timeout=120000)
def race(g,js): return g.evaluate('s=>PD.ev(s)',js)
if __name__=='__main__':
 with sync_playwright() as p:
  brs=[]
  def phone(n,url,w=390,h=844):
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']); brs.append(b)
    c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=1); g=c.new_page()
    g.on('pageerror',lambda e:errs.append(n+': '+str(e))); g.on('console',lambda m:errs.append(n+': '+m.text) if m.type=='error' and 'ERR_' not in m.text and '404' not in m.text else 0)
    g.goto(url); g.wait_for_function("window.PD&&!document.getElementById('go').disabled",timeout=60000); race(g,HANDS)
    return g
  def drive(g,go,off): race(g,f"HAND.go={go};HAND.off={off}"); g.evaluate("()=>{window.LOG=[];setInterval(()=>{PD.ev(`if(RC.phase==='ride'){const t=clock();LOG.push([RC.id,t,[0,1,2,3].map(i=>[far(i),i===NET.my?R.d:RC.others[i]?RC.others[i].d:0,i===NET.my?R.mode==='wreck'||RC.done:!!(RC.others[i]&&(RC.others[i].down||RC.others[i].t))])])}`)},50)}")
  A=phone('A',BASE+'?'+REL); shot(A,'01-menu'); A.tap('[data-m="2"]'); A.tap('#friends'); A.wait_for_timeout(900); shot(A,'02-invite'); A.fill('#name','Khal'); A.press('#name','Enter'); code=race(A,'NET.code'); link=BASE+'?join='+code+'&'+REL; print('code',code)
  B=phone('B',link); shot(B,'03-invited'); B.fill('#name','Ramsey'); B.tap('#accept'); C=phone('C',link); C.fill('#name','<b>Max'); C.tap('#accept'); C.wait_for_timeout(1800); shot(A,'04-lobby-host'); shot(B,'05-lobby-guest'); P=[A,B,C]
  ok('three seats, everyone agrees',all(race(g,'NET.seats.filter(Boolean).length')==3 for g in P) and sorted(race(g,'NET.my') for g in P)==[0,1,2]); ok('odd names are cleaned',race(A,'NET.seats[2].name')=='bMax')
  for g,(go,off) in zip(P,((.35,-1),(.2,1),(.05,.3))): light(g,True); drive(g,go,off)
  def gate(ps):
    for g in ps: g.wait_for_function("PD.RC.phase=='ride'",timeout=30000)
  def ended(ps,t=130):
    for g in ps:
      try: g.wait_for_function("PD.RC.phase=='board'",timeout=t*1000)
      except Exception:
        for q in ps: print('STUCK',race(q,'JSON.stringify([RC.phase,RC.no,clock(),RC.fin,NET.host,R.mode,R.s,RC.FL,RC.others.map(o=>o&&[o.s|0,!!o.gone,o.t])])'))
        print(errs[:5]); raise
  def agree(a,b,n):
    la,lb=[[x for x in g.evaluate('LOG') if x[0]==n] for g in (a,b)]; out=[]; j=0
    for _,t,r in la:
      while j<len(lb)-1 and abs(lb[j+1][1]-t)<=abs(lb[j][1]-t): j+=1
      if lb and abs(lb[j][1]-t)<.03 and t>2:
        for i in range(4):
          if not r[i][2] and not lb[j][2][i][2]: out.append((abs(r[i][0]-lb[j][2][i][0]),abs(r[i][1]-lb[j][2][i][1])))
    s=sorted(x[0] for x in out); d=sorted(x[1] for x in out); n=len(s); return n and dict(samples=n,along_median=round(s[n//2],2),along_95=round(s[int(n*.95)],2),across_median=round(d[n//2],2),across_95=round(d[int(n*.95)],2))
  A.tap('#begin'); A.wait_for_timeout(1500); ok('all on the grid',all(race(g,'RC.phase')=='grid' for g in P)); ok('same track everywhere',len({race(g,'JSON.stringify([K.end,K.lips,RC.FL,RC.others[3].bot.T])') for g in P})==1); [shot(g,'06-grid-'+n) for g,n in zip(P,'AB')]; [light(g,True) for g in P]
  gate(P); A.wait_for_timeout(12000); [shot(g,'07-race-'+n) for g,n in zip(P,'ABC')]; [light(g,True) for g in P]
  ended(P); A.wait_for_timeout(1200); O=[race(g,'JSON.stringify([RC.last.o,RC.pts])') for g in P]; print('    ',O[0]); ok('all three show the same result',len(set(O))==1); print('     A v B',agree(A,B,1)); print('     B v C',agree(B,C,1)); shot(A,'08-result-A'); shot(B,'08-result-B'); [light(g,True) for g in P]
  D=phone('D',link); D.fill('#name','Late'); D.tap('#accept'); D.wait_for_timeout(1500); light(D,True); drive(D,.2,-.4); ok('someone late takes the bot\'s seat',race(D,'NET.my')==3 and race(A,'NET.seats.filter(Boolean).length')==4)
  P=[A,B,C,D]
  for g in (A,B,C): g.tap('#next'); g.wait_for_timeout(200)
  A.wait_for_timeout(700)
  if race(A,'RC.phase')=='board': A.tap('#next')
  gate(P); ok('race two, four people',all(race(g,'RC.no')==1 and race(g,'RC.human.filter(Boolean).length')==4 for g in P)); A.wait_for_timeout(6000); C.close(); A.wait_for_timeout(9000); ok('someone who left is gone',all(race(g,'!!(RC.others[2]||{}).gone') for g in (A,B))); shot(D,'09-dusk-D'); light(D,True)
  P=[A,B,D]; ended(P); O=[race(g,'JSON.stringify([RC.last.o,RC.pts])') for g in P]; ok('same result again '+O[0],len(set(O))==1); print('     A v D',agree(A,D,2))
  for g in P: g.tap('#next'); g.wait_for_timeout(200)
  A.wait_for_timeout(600)
  if race(A,'RC.phase')=='board': A.tap('#next')
  gate(P); ok('the last race',race(A,'RC.no')==2); A.wait_for_timeout(9000); shot(B,'10-night-B'); light(B,True); A.close(); B.wait_for_timeout(9000); ok('one guest, and only one, takes over when the host goes',[race(g,'NET.host') for g in (B,D)]==[True,False])
  ended([B,D]); O=[race(g,'JSON.stringify([RC.last.o,RC.pts])') for g in (B,D)]; ok('the match still ends, the same for both '+O[0],len(set(O))==1); B.wait_for_timeout(1300); shot(B,'11-match-B'); shot(D,'11-match-D'); [light(g,True) for g in (B,D)]
  B.tap('#next'); D.tap('#next'); gate([B,D]); ok('a new match starts from nothing',race(D,'RC.no')==0 and race(D,'RC.pts.join()')=='0,0,0,0')
  D.evaluate("document.getElementById('panel').hidden||0"); race(D,'toMenu()'); D.wait_for_timeout(500); ok('back to the title',race(D,"home&&!$('home').hidden&&!NET.on")); shot(D,'12-title')
  rl.stdin.write('x\n'); rl.stdin.flush(); st=json.loads(rl.stdout.readline()); print('     relay',st); ok('no message too long',st['drop']==0); ok('no errors',not errs); print('\n'.join(sorted(set(errs))[:8]))
  for b in brs: b.close()
 rl.kill(); srv.shutdown(); print('FAILED' if bad else 'ALL OK',bad or ''); sys.exit(bool(bad))
