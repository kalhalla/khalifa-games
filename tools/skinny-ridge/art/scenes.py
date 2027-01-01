"""Clean in-engine pictures. out name w h scene"""
import os,io,base64,sys
from playwright.sync_api import sync_playwright
from PIL import Image
D='/home/claude/khalifa-games/tools/skinny-ridge/'; t=open(D+'race/dist/index.html').read()
# name: town?,seed,planet,s,d,height above ground,pitch,lean, flip; cam in rider axes x,y,z ; look x,y,z ; fov
SH=eval(open(D+'art/shots.txt').read())
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for q in SH:
        n,w,h=q['n'],q['w'],q['h']; g=b.new_page(viewport={'width':w,'height':h}); g.route('**/*',lambda r: r.fulfill(body=t,content_type='text/html') if r.request.url=='http://localhost/' else r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:500]))
        g.goto('http://localhost/'); g.wait_for_function("window.PD&&!document.getElementById('go').disabled",timeout=90000); g.wait_for_timeout(1000)
        d=g.evaluate('s=>PD.ev(s)',f"""(()=>{{requestAnimationFrame=()=>0;home=false;TOWN={q.get('town',0)};LV=1;buildWorld({q['seed']},{q.get('pl',1)});F.pr=1;renderer.setPixelRatio(1);size();spawn(false);const s1={q['s']},v={q.get('v',20)};R.mode='ride';R.v=R.vs=v;held=true;V.y=V.h=null;const up={q.get('up',0)};
          for(let i=70;i>=0;i--){{R.s=s1-v*i/60;R.d={q.get('d',0)};R.p={q.get('yaw',0)};R.st={q.get('st',0)};R.go={q.get('go',.3)};R.air=up>0&&i<45;R.airT=.3+(45-i)/60;R.big={str(q.get('big',0)).lower()}&&R.air;R.hit=R.big?{{t:3,s:s1+30,d:0}}:R.hit;fresh={str(bool(q.get('a',0))).lower()};R.flip=fresh;R.y=H(R.s)+(R.air?up:0);if({q.get('abs',0)}&&R.air)R.y=H({q.get('lip',0)})+{q.get('abs',0)};R.a=R.air?{q.get('a',-.05)}:slopeAt(R.s);view(1/60)}}
          const W=place(R.s,R.d),hd=W.h,c=bike.position,f=(a)=>v3(c.x+a[0]*Math.cos(hd)-a[2]*Math.sin(hd),c.y+a[1],c.z+a[0]*Math.sin(hd)+a[2]*Math.cos(hd));if({q.get('nodust',0)})dust.visible=false;if(typeof mark!=='undefined')mark.visible=false;cam.position.copy(f({q['cam']}));cam.up.set({q.get('roll',0)},1,0);cam.lookAt(f({q['look']}));cam.fov={q.get('fov',45)};cam.updateProjectionMatrix();cam.updateMatrixWorld();U.uEye.value.copy(cam.position);try{{buttes()}}catch(e){{}}renderer.render(scene,cam);return renderer.domElement.toDataURL('image/png')}})()""")
        Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB').save(f'/tmp/art/{n}.png'); g.close(); print(n,flush=True)
    os._exit(0)
