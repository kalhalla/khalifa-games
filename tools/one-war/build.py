#!/usr/bin/env python3
"""Glue src/* into /one-war/index.html, with a syntax check. Usage: python3 tools/one-war/build.py
The Mars renderer and models are in one-war/mars.js, made by tools/one-war/mars/build.mjs."""
import glob,os,re,shutil,subprocess,sys
H=os.path.dirname(os.path.abspath(__file__));OUT=H+'/../../one-war';os.makedirs(OUT,exist_ok=True)
js=''.join(open(f,encoding='utf-8').read() for f in sorted(glob.glob(H+'/src/*.js')))
js=re.sub(r"^if\(typeof module!=='undefined'\).*\n",'',js,flags=re.M)
page=open(H+'/src/00-page.html',encoding='utf-8').read()
t='/tmp/one-war-check.js';open(t,'w').write(js);e=subprocess.run(['node','--check',t],capture_output=True,text=True).stderr
if e:sys.exit('SYNTAX ERROR\n'+e)
names=re.findall(r'^(?:var|function) ([A-Za-z_$][\w$]*)',js,re.M);dup={n for n in names if names.count(n)>1}
ids=set(re.findall(r'id="([^"]+)"',page));miss={i for i in re.findall(r"(?:\$|txt)\('([^']+)'",js) if i not in ids}
if dup:sys.exit('DEFINED TWICE: %s'%dup)
if miss:sys.exit('NO ELEMENT WITH ID: %s'%miss)
open(OUT+'/index.html','w',encoding='utf-8').write(page.replace('/*@@JS@@*/',js))
print('built one-war/index.html',(len(page)+len(js))//1024,'KB')
import base64
def pics(h):
    return re.sub(r'src="(guide-\d\.jpg)"',lambda m:'src="data:image/jpeg;base64,'+base64.b64encode(open(OUT+'/'+m[1],'rb').read()).decode()+'"',h)
if '--single' in sys.argv: # one file with Three.js inside, playable offline against the stand-in
    o=sys.argv[sys.argv.index('--single')+1];h=open(OUT+'/index.html',encoding='utf-8').read();t=open(OUT+'/mars.js',encoding='utf-8').read().replace('</script','<\\/script')
    open(o,'w',encoding='utf-8').write(pics(h.replace('<script src="mars.js"></script>','<script>'+t+'</script>')));print('wrote',o)
