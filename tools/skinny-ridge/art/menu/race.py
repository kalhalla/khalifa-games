import os,io,base64
from playwright.sync_api import sync_playwright
from PIL import Image
t=open('/home/claude/khalifa-games/tools/skinny-ridge/race/dist/index.html').read()
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':600,'height':600})
  g.route('**/*',lambda r: r.fulfill(body=t,content_type='text/html') if r.request.url=='http://localhost/' else r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:400]))
  g.add_init_script("localStorage.setItem('sn-best',JSON.stringify({best:900,runs:9,school:1}))"); g.goto('http://localhost/'); g.wait_for_function("window.PD&&!document.getElementById('go').disabled"); g.click('[data-m="2"]'); g.click('#go'); g.wait_for_timeout(600)
  print(g.evaluate("PD.ev('RC.phase+JSON.stringify(RC.others.map(o=>o&&[o.s,o.d]))')"))
  for i,(cam,look,f) in enumerate([([-1.9,1.5,-4.4],[0,.5,.6],52),([2.4,1.0,-4.2],[-.2,.55,.6],50),([-2.6,.9,-3.6],[.3,.6,.5],56)]):
    d=g.evaluate('s=>PD.ev(s)',f"""(()=>{{requestAnimationFrame=()=>0;const L=[[1.4,-1.5],[-1.2,1.3],[-2.6,-.6]];let n=0;R.s=90;R.d=0;R.v=R.vs=16;R.y=H(90);R.a=slopeAt(90);R.mode='ride';R.st=.2;R.go=.6;RC.others.forEach((o,i)=>{{if(!o)return;const q=L[n++];Object.assign(o,{{s:90+q[0],d:q[1],y:H(90+q[0]),a:slopeAt(90+q[0]),p:0,st:.15,go:.7,v:16,still:true,air:false}})}});RC.phase='grid';V.h=V.y=null;for(let i=0;i<30;i++)view(1/60);document.querySelectorAll('.tag').forEach(e=>e.hidden=true);const W=place(R.s,R.d),hd=W.h,c=bike.position,f=a=>v3(c.x+a[0]*Math.cos(hd)-a[2]*Math.sin(hd),c.y+a[1],c.z+a[0]*Math.sin(hd)+a[2]*Math.cos(hd));if(typeof mark!=='undefined')mark.visible=false;cam.position.copy(f({cam}));cam.up.set(0,1,0);cam.lookAt(f({look}));cam.fov={f};cam.updateProjectionMatrix();cam.updateMatrixWorld();U.uEye.value.copy(cam.position);renderer.render(scene,cam);return renderer.domElement.toDataURL('image/png')}})()""")
    Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB').save(f'/tmp/art/m-race{i+1}.png')
  os._exit(0)
