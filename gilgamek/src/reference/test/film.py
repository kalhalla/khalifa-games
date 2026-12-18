from capture import *
import subprocess
with sync_playwright() as w:
 b=launch(w);p=setup(b,'Gilgamek-Uruk',1920,1080)
 Path('test/events.json').write_text(json.dumps(p.evaluate("window.data"),indent=2))
 Path('test/frames').mkdir(exist_ok=True)
 st=time.time()
 for i in range(24*27):
  dest=Path(f'test/frames/{i:04}.jpg')
  if dest.exists():continue
  data=p.evaluate('t=>{window.draw(t);return document.querySelector("canvas").toDataURL("image/jpeg",.968).split(",")[1]}',i/24)
  dest.write_bytes(base64.b64decode(data))
  if i%40==0:print(i,round(time.time()-st,1),flush=True)
 b.close()
