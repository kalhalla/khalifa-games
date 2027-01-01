import os,sys
from playwright.sync_api import sync_playwright
U='file:///home/claude/khalifa-games/tools/skinny-ridge/race/portal/index.html'; O='/tmp/art/screens'; os.makedirs(O,exist_ok=True)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for tag,w,h,t in (('phone',390,700,1),('desktop',960,540,0)):
    def page(st):
      c=b.new_context(viewport={'width':w,'height':h},has_touch=bool(t),is_mobile=bool(t),device_scale_factor=2)
      if st: c.add_init_script("localStorage.setItem('sn-cg-best',JSON.stringify(%s))"%st)
      g=c.new_page(); g.on('pageerror',lambda e:print('ERR',str(e)[:300])); g.goto(U); g.wait_for_function("window.PD",timeout=60000); g.wait_for_timeout(2500); return g
    def s(g,n): g.screenshot(path=f'{O}/{tag}-{n}.png',timeout=90000); print(tag,n,flush=True)
    g=page(''); s(g,'1-first-ride-lesson'); g.context.close()
    import time; d=int(time.time()//86400)
    g=page("{best:1240,bestT:868,runs:31,school:1,days:4,dd:%d,g:{lv:3,m:{flip:1,run_u:1,run_t:210}},dy:{d:%d,best:412,medal:1},wear:{kit:1,scarf:1,bike:1}}"%(d,d)); s(g,'2-title')
    g.click('#opts'); g.wait_for_timeout(500); s(g,'3-options'); g.click('#done'); g.click('#goals'); g.wait_for_timeout(900); s(g,'4-goals-and-garage'); g.click('#gback'); g.click('#go')
    g.wait_for_timeout(300); g.evaluate("PD.manual(true);PD.blind=1;for(let i=0;i<330&&PD.R.mode==='ride';i++)PD.tick(1/60);document.getElementById('toast').hidden=false;document.getElementById('toast').lastChild.textContent='Ride 2 tunnels in one run';document.getElementById('msg').style.opacity=0;PD.blind=0;PD.tick(1/60)"); s(g,'5-riding-and-goal-done')
    g.evaluate("document.getElementById('toast').hidden=true;PD.blind=1;PD.gas(1);{let i=0;PD.press();PD.thumb(300);while(PD.R.mode==='ride'&&i++<4000)PD.tick(1/60);for(i=0;i<50;i++)PD.tick(1/60)}PD.blind=0;PD.tick(1/60)"); g.wait_for_timeout(600); s(g,'6-crash-card')
    g.evaluate("PD.gas(0);PD.release();PD.manual(false);PD.goHome()"); g.wait_for_timeout(600); g.click('[data-m="2"]'); g.click('#go'); g.wait_for_timeout(8500); s(g,'7-race')
    g.evaluate("""(()=>{PD.blind=1;const R=PD.RC;R.fin={1:74.31,0:78.17,2:82.96,3:85.4};document.getElementById('msg').style.opacity=0})()"""); 
    for _ in range(40):
      g.wait_for_timeout(500)
      if g.evaluate("PD.RC.phase")=='board': break
      g.evaluate("PD.RC.first=PD.RC.first||1;PD.RC.T0-=30000")
    g.evaluate("PD.blind=0"); g.wait_for_timeout(1500); s(g,'8-race-result'); g.context.close()
  os._exit(0)
