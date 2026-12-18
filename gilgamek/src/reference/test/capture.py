from playwright.sync_api import sync_playwright
import base64,sys,time,os,json
from pathlib import Path
def launch(w):
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'])
 return b
def setup(b,name,w,h,query='?capture=1'):
 p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
 p.on('pageerror',lambda err:print('JS ERROR',err))
 p.on('console',lambda e:print(e.type,e.text[:1800]) if e.type in ('error','warning') else None)
 p.goto((Path('out')/(name+'.html')).absolute().as_uri()+query);p.wait_for_function('window.ready===1',timeout=12000)
 return p
if __name__=='__main__':
 with sync_playwright() as w:
  b=launch(w);p=setup(b,sys.argv[1],int(sys.argv[2]),int(sys.argv[3]))
  for tm in sys.argv[4:]:
   st=time.time()
   data=p.evaluate('(t)=>{window.draw(t);return document.querySelector("canvas").toDataURL("image/png").split(",")[1]}',float(tm))
   Path('test/im'+tm+'.png').write_bytes(base64.b64decode(data))
   print(tm,time.time()-st)
  b.close()
