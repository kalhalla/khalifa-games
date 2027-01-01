#!/usr/bin/env python3
"""Silent preview clips for CrazyGames, drawn frame by frame from the real game.  THREE_JS=three.min.js film.py land|port OUT.mp4 [sheet]
Opens on the cover. You are ridden by the game's own bot, set to its best. "sheet" makes a quick contact sheet instead of a film."""
import sys,os,base64,subprocess
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); mode,out=sys.argv[1:3]; quick=len(sys.argv)>3; W,H=(1080,1620) if mode=='port' else (1920,1080); FPS=30
# run, seed, from, to (seconds after Hold)
CUTS=[(1,11,1.6,3.0),(1,11,8.7,11.6),(1,8,30.2,32.7),(3,3,11.1,14.2),(4,5,25.3,27.6),(4,5,54.2,57.4)]
SET='''([lv,seed])=>{const P=PD;let x=seed;Math.random=()=>{x=(x*16807)%2147483647;return x/2147483647};P.light(true);P.setRun(lv);P.S.J=9;P.goRace();Object.assign(P.TYPES[0],{sd:.02,miss:0,inside:.9,react:.1});P.me.auto=true;P.newRace();P.race.ready=true;window.fr=0;document.querySelectorAll('.view').forEach(e=>e.style.display='none');document.querySelectorAll('body>*:not(canvas):not(script)').forEach(e=>e.style.visibility='hidden')}'''
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':W,'height':H}); pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
  pg.route('**/cdnjs.cloudflare.com/**',lambda r:r.fulfill(path=os.environ['THREE_JS'],content_type='text/javascript')); pg.goto('file://'+D+'/../../snow-squad/index.html?menu'); pg.wait_for_timeout(4000); pg.evaluate('PD.manual(true)')
  ff=None if quick else subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-','-vf',f'scale={W}:{H}','-c:v','libx264','-pix_fmt','yuv420p','-b:v','19M','-maxrate','23M','-bufsize','38M','-preset','medium','-movflags','+faststart',out],stdin=subprocess.PIPE); shots=[]
  if ff:
    import io; from PIL import Image
    B=io.BytesIO(); Image.open(D+('/art/cover-clip.png' if mode=='port' else '/art/cover-landscape.png')).convert('RGB').save(B,'JPEG',quality=96,subsampling=0)      # every frame must be the same file type, or ffmpeg drops the rest
    for i in range(21): ff.stdin.write(B.getvalue())
  was=None; n=0
  for lv,seed,a,z in CUTS:
    if was!=(lv,seed): pg.evaluate(SET,[lv,seed]); was=(lv,seed)
    pg.evaluate("a=>{while(fr<a*60){PD.tick(1/60);fr++}}",a); t=a; step=.55 if quick else 1/FPS
    while t<z:
      d=pg.evaluate("s=>{for(let i=0;i<s;i++){PD.tick(1/60);fr++}PD.draw();return document.getElementById('c').toDataURL('image/jpeg',.94)}",round(step*60)); d=base64.b64decode(d.split(',')[1]); t+=step; n+=1
      if ff: ff.stdin.write(d)
      else: shots.append(d)
  if ff: ff.stdin.close(); ff.wait()
  else:
    import io; from PIL import Image
    im=[Image.open(io.BytesIO(d)) for d in shots]; h=270; w=W*h//H; c=max(1,1900//w); S=Image.new('RGB',(w*c,h*(-(-len(im)//c))))
    for i,q in enumerate(im): S.paste(q.resize((w,h)),(i%c*w,i//c*h))
    S.save(out)
  print(mode,n,'frames'); b.close()
