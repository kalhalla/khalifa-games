#!/usr/bin/env python3
"""Paste the parts into one file.
build.py            -> banger-cross/index.html (khalifa.games)
build.py OUT.html   -> a test build that also exposes the game's insides as window.DD
build.py --portal [OUT.html]  -> the CrazyGames build: one file, library and font inside, no address; dist/crazygames/index.html (not committed)
                       a second argument makes the test version of it"""
import sys,subprocess,tempfile,os,re,base64
D=os.path.dirname(os.path.abspath(__file__)); S=D+'/src/'; a=sys.argv[1:]; portal='--portal' in a; a=[x for x in a if x!='--portal']; probe=bool(a)
out=a[0] if a else D+('/dist/crazygames/index.html' if portal else '/../../banger-cross/index.html')
rd=lambda n:open(n if '/' in n else S+n,encoding='utf8').read()
js=''.join(rd(n) for n in ['10-helpers.js','15-track.js','20-game.js','25-garage.js','30-net.js','40-main.js'])
if portal:
  for x,y in [("false/*@@portal@@*/","true"),("(khalifa\\.games|crazygames\\.com)","(crazygames\\.com)")]: assert js.count(x)==1,x; js=js.replace(x,y)
with tempfile.NamedTemporaryFile('w',suffix='.js',delete=False) as f: f.write('const boot=()=>{'+js+'}')
r=subprocess.run(['node','--check',f.name],capture_output=True,text=True); os.unlink(f.name)
if r.returncode: sys.exit('SYNTAX ERROR\n'+r.stderr[:1500])
h=rd('00-page.html')
A=D+'/../../banger-cross/art/'
if portal or probe:   # one file: pictures and lettering go inside
  for n in set(re.findall(r'url\("art/([^"]+)"\)',h)):
    assert h.count('art/'+n)==1,n; h=h.replace('"art/'+n+'"','data:'+('font/woff2' if n.endswith('woff2') else 'image/webp')+';base64,'+base64.b64encode(open(A+n,'rb').read()).decode())
if portal:
  h=re.sub(r'<meta (property="og:|name="twitter:)[^>]*>(?:<meta property="og:[^>]*>)?\n','',h); h=re.sub(r'<link rel="(canonical|icon|apple-touch-icon|preconnect|stylesheet)"[^>]*>(<link[^>]*>)?\n','',h).replace(' Free in your browser.','')
  h=h.replace('<style>','<link rel="icon" href="data:,">\n<style>',1)
  lib='<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'; assert lib in h; h=h.replace(lib,'<script>'+rd(D+'/portal/three.min.js').replace('</script','<\\/script')+'</script>')
  h=h.replace('/*@@pre@@*/ready.then(boot, boot);',rd(D+'/portal/pre.js'))
h=h.replace('/*@@pre@@*/','').replace('/*@@models@@*/',rd('05-models.js')).replace('/*@@game@@*/',js).replace('/*@@probe@@*/','window.DD = { ev: s => eval(s) };' if probe else '')
if portal: q=h.replace("'https://khalifa.games/__bc'",''); assert 'khalifa' not in q.lower(),q[q.lower().index('khalifa')-80:][:200]; print('outside addresses:',sorted(set(re.findall(r'(?:https?|wss)://[^\s"\'<>)`]+',h.replace(rd(D+'/portal/three.min.js'),'')))))
os.makedirs(os.path.dirname(os.path.abspath(out)),exist_ok=True); open(out,'w',encoding='utf8').write(h); print('built',out,len(h)//1024,'KB')
