import os,sys,time
from playwright.sync_api import sync_playwright
import http.server,threading,functools
from PIL import Image
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='/home/claude/khalifa-games/tools/skinny-ridge/race')); threading.Thread(target=s.serve_forever,daemon=True).start()
CHK="""()=>{const o=new Set();for(const e of document.querySelectorAll('body *')){if(e.closest('#tags,#road,#inks'))continue;const r=e.getBoundingClientRect();if(!r.width||getComputedStyle(e).visibility==='hidden')continue;if(e.scrollWidth>e.clientWidth+1&&e.clientWidth&&/hidden|auto/.test(getComputedStyle(e).overflow))o.add('CUT '+(e.id||e.className));if(e.scrollHeight>e.clientHeight+1&&/auto/.test(getComputedStyle(e).overflowY))o.add('SCROLL '+e.scrollHeight+'>'+e.clientHeight);for(const n of e.childNodes)if(n.nodeType===3&&n.textContent.trim()){const g=document.createRange();g.selectNode(n);const q=g.getBoundingClientRect(),b=e.closest('button');const f=parseFloat(getComputedStyle(e).fontSize);if(f<11)o.add(f+':'+n.textContent.trim().slice(0,30));if(q.right>innerWidth+1||q.bottom>innerHeight+1||q.left<-1||q.top<-1)o.add('OFF '+n.textContent.trim().slice(0,30));if(b){const c=b.getBoundingClientRect();if(q.right>c.right+1||q.left<c.left-1||q.bottom>c.bottom+1)o.add('SPILL '+n.textContent.trim().slice(0,30))}}}return [...o]}"""
V=[('portal',800,450,0),('portal',390,664,1),('dist',390,664,1),('dist',390,844,1),('dist',320,568,1),('portal',907,510,0),('dist',844,390,1)]
if len(sys.argv)>1: V=[V[int(i)] for i in sys.argv[1].split(',')]
d=int(time.time()//86400)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for w,wd,h,t in V:
    c=b.new_context(viewport={'width':wd,'height':h},has_touch=bool(t),is_mobile=bool(t)); g=c.new_page(); g.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    k='sn-cg-best' if w=='portal' else 'sn-best'
    g.add_init_script("if(!localStorage.getItem('%s'))localStorage.setItem('%s',JSON.stringify({best:1240,bestT:268,runs:31,school:1,days:4,dd:%d,g:{lv:3,m:{flip:1,run_u:1,run_t:210}},dy:{d:%d,best:0,medal:0},wear:{kit:1,scarf:1,bike:1}}))"%(k,k,d,d))
    g.goto(f'http://127.0.0.1:{s.server_port}/{w}/index.html'); g.wait_for_function("window.PD&&!document.getElementById('go').disabled",timeout=60000); g.wait_for_timeout(1500)
    S=[]
    def s1(n):
      f=f'/tmp/mt/{w}{wd}-{n}.png'; g.screenshot(path=f); S.append(f); print(w,wd,h,n,g.evaluate(CHK),flush=True)
    s1('title'); g.click('[data-m="2"]'); g.wait_for_timeout(200); s1('title-race'); g.click('#opts'); g.wait_for_timeout(200); s1('options'); g.click('#done')
    g.click('#goals'); g.wait_for_timeout(700); s1('garage'); g.click('#tabs [data-t=scarf]'); g.click('#gear button:last-child'); g.wait_for_timeout(200); s1('garage2'); g.click('#gback')
    die="PD.manual(true);PD.blind=1;{let i=0;while(PD.R.mode==='ride'&&i++<9000)PD.tick(1/60);for(i=0;i<60;i++)PD.tick(1/60)}PD.blind=0;PD.tick(1/60)"
    g.click('[data-m="1"]'); g.click('#go'); g.wait_for_timeout(300); g.evaluate(die); g.wait_for_timeout(1300); s1('crash')
    g.click('#cmenu',force=True); g.wait_for_timeout(300); print('  menu from crash',g.evaluate("PD.home()"))
    g.evaluate("PD.manual(false)"); g.click('[data-m="2"]'); g.click('#go'); g.wait_for_timeout(5500); print('  race phase',g.evaluate("PD.RC.phase"))
    g.evaluate("(()=>{PD.blind=1;PD.RC.fin={1:74.31,0:78.17,2:82.96,3:85.4}})()")
    for _ in range(40):
      g.wait_for_timeout(400)
      if g.evaluate("PD.RC.phase")=='board': break
      g.evaluate("PD.RC.first=PD.RC.first||1;PD.RC.T0-=30000")
    g.evaluate("PD.blind=0"); g.wait_for_timeout(1300); s1('board'); c.close()
    I=[Image.open(f).convert('RGB') for f in S]; n=4 if wd>h else 7; W=Image.new('RGB',(n*(wd+8),((len(I)+n-1)//n)*(h+8)))
    for i,a in enumerate(I): W.paste(a,(i%n*(wd+8),i//n*(h+8)))
    W.save(f'/tmp/mt/sheet-{w}{wd}x{h}.png')
  os._exit(0)
