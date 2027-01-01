#!/usr/bin/env python3
"""The CrazyGames build of Snow Cross, made from snow-cross/index.html.
portal.py [OUT.html]  -> one file, library inside, no links out; tools/snow-cross/dist/crazygames/index.html (not committed)"""
import sys,os,re,subprocess,tempfile
D=os.path.dirname(os.path.abspath(__file__)); out=sys.argv[1] if len(sys.argv)>1 else D+'/dist/crazygames/index.html'
h=open(D+'/../../snow-cross/index.html',encoding='utf8').read(); lib=open(D+'/../banger-cross/portal/three.min.js',encoding='utf8').read()
def one(a,b):
  global h; assert h.count(a)==1,(a[:70],h.count(a)); h=h.replace(a,b)
one('false/*@@portal@@*/','true'); one('(khalifa\\.games|crazygames\\.com)','(crazygames\\.com)')
h=re.sub(r'<meta property="og:[^\n]*\n','',h); h=re.sub(r'<link rel="icon"[^\n]*\n','<link rel="icon" href="data:,">\n',h); h=re.sub(r'<meta name="robots"[^\n]*\n','',h); h=h.replace(' Free in your browser. No download.','')
h=h.replace('KHALIFA GAMES  ','').replace('KHALIFA GAMES','SNOW CROSS')      # the signs on the course
i=h.index("<script>\n{\n'use strict';"); j=h.rindex('}\n</script>'); js='const boot = () => {\n'+h[i+len('<script>\n{\n'):j]+'};\n'
pre='''// CrazyGames' own library loads only on their site, and never holds the game up for more than three seconds
const cgReady = new Promise(done => {
  if (!/(^|\\.)crazygames\\.com$/.test(location.hostname) && !/[?&]cg\\b/.test(location.search)) return done();
  const s = document.createElement('script'); s.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js'; s.onerror = done; setTimeout(done, 3000);
  s.onload = async () => { try { await window.CrazyGames.SDK.init(); window.CGSDK = window.CrazyGames.SDK; window.CGSDK.game.loadingStart(); } catch (e) {} done(); }; document.head.append(s);
});
cgReady.then(boot);
'''
with tempfile.NamedTemporaryFile('w',suffix='.js',delete=False) as f: f.write(js+pre)
r=subprocess.run(['node','--check',f.name],capture_output=True,text=True); os.unlink(f.name)
if r.returncode: sys.exit('SYNTAX ERROR\n'+r.stderr[:1500])
h=h[:i]+'<script>\n'+js+pre+h[j+2:]
one('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>','<script>'+lib.replace('</script','<\\/script')+'</script>')
rest=h.replace(lib.replace('</script','<\\/script'),''); q=rest.replace("'https://khalifa.games/__sx'",''); assert 'khalifa' not in q.lower(),q[q.lower().index('khalifa')-80:][:200]
print('outside addresses:',sorted(set(re.findall(r'(?:https?|wss)://[^\s"\'<>)`]+',rest))))
os.makedirs(os.path.dirname(os.path.abspath(out)),exist_ok=True); open(out,'w',encoding='utf8').write(h); print('built',out,len(h.encode())//1024,'KB')
