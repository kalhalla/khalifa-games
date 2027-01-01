import os,io,base64
from playwright.sync_api import sync_playwright
from PIL import Image
t=open('/home/claude/khalifa-games/tools/skinny-ridge/race/dist/index.html').read()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':800,'height':900}); g.route('**/*',lambda r: r.fulfill(body=t,content_type='text/html') if r.request.url=='http://localhost/' else r.abort()); g.on('pageerror',lambda e:print('ERR',str(e)[:500]))
    g.goto('http://localhost/'); g.wait_for_function("window.PD&&!document.getElementById('go').disabled",timeout=90000); g.wait_for_timeout(1000)
    ev=lambda s:g.evaluate('s=>PD.ev(s)',s); ims=[]
    ev("requestAnimationFrame=()=>0;home=false;TOWN=0;LV=1;buildWorld(77,1);size();1")
    for x,y,z in [(2.1,.5,-2.6),(3.3,.25,.0),(2.0,.7,2.7),(0,.6,3.4)]:
        d=ev(f"""(()=>{{spawn(false);R.mode='ride';for(let i=60;i>=0;i--){{R.s=120-16*i/60;R.v=R.vs=16;R.y=H(R.s);R.a=slopeAt(R.s);view(1/60)}}const keep=new Set([bike,scarf.mesh]);scene.traverse(o=>{{if(o.isMesh||o.isPoints||o.isSprite){{let q=o,k=0;while(q){{if(keep.has(q))k=1;q=q.parent}}if(!k)o.visible=false}}}});scene.background=null;renderer.setClearColor(0xe9e4da,1);
        const hd=place(R.s,R.d).h,c=bike.position;cam.position.set(c.x+{x}*Math.cos(hd)-({z})*Math.sin(hd),c.y+{y},c.z+{x}*Math.sin(hd)+({z})*Math.cos(hd));cam.up.set(0,1,0);cam.lookAt(c.x,c.y+.32,c.z);cam.fov=47;cam.updateProjectionMatrix();cam.updateMatrixWorld();renderer.render(scene,cam);return renderer.domElement.toDataURL('image/png')}})()""")
        ims.append(Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB').resize((800,900)))
    s=Image.new('RGB',(3200,900))
    for i,m in enumerate(ims): s.paste(m,(i*800,0))
    s.save('/tmp/art/rider-views.png')
    # the lettering on nothing
    g=b.new_page(viewport={'width':1400,'height':1200}); import re
    css=re.search(r'<style>(.*?)</style>',t,re.S)[1]; g.set_content('<style>'+css+'html,body{background:transparent!important}h1{font-size:520px!important;display:inline-block;padding:60px 90px;text-align:center}</style><h1><span>Sheer</span><span>Nerve</span></h1>'); g.wait_for_timeout(800); g.query_selector('h1').screenshot(path='/tmp/art/logo.png',omit_background=True); os._exit(0)
