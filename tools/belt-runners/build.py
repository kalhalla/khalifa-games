#!/usr/bin/env python3
"""Glue src/* into one index.html and check it. Usage: build.py [outdir]   (default: build/)
build.py --site also writes heavy-carat/index.html for khalifa.games, with link-preview tags the portal build must not carry."""
import glob,os,re,shutil,subprocess,sys
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);import title;SITE='--site' in sys.argv;args=[a for a in sys.argv[1:] if a!='--site'];out=args[0] if args else H+'/build'
os.makedirs(out,exist_ok=True)
s=''.join(open(f,encoding='utf-8').read() for f in sorted(glob.glob(H+'/src/*')))
s=s.replace('{{WORDMARK}}',title.wordmark()).replace('{{TITLE}}',title.TITLE)
js=max(re.findall(r'<script>(.*?)</script>',s,re.S),key=len);t=out+'/.check.js';open(t,'w').write(js)
e=subprocess.run(['node','--check',t],capture_output=True,text=True).stderr;os.remove(t)
if e:sys.exit('SYNTAX ERROR\n'+e)
names=re.findall(r'^(?:var|function) ([A-Za-z_$][\w$]*)',js,re.M);dup={n for n in names if names.count(n)>1}
ids=set(re.findall(r'id="([^"]+)"',s));miss={i for i in re.findall(r"\$\('([^']+)'\)",js) if i not in ids}
if dup:sys.exit('TOP-LEVEL NAME DEFINED TWICE: %s'%dup)
if miss:sys.exit('NO ELEMENT WITH ID: %s'%miss)
open(out+'/index.html','w',encoding='utf-8').write(s)
A=H+'/assets' if os.path.isdir(H+'/assets') else H+'/../../heavy-carat'
for f in ['three.min.js','GLTFLoader.js','SkeletonUtils.js','astro.glb']:
    if os.path.realpath(A)!=os.path.realpath(out) and not os.path.exists(out+'/'+f):shutil.copy(A+'/'+f,out)
print('built',out,len(s)//1024,'KB')
if SITE:
    d='Drill a giant diamond out of an asteroid, harpoon it and haul it home in almost no gravity. Solo or with up to two friends, free in your browser.'
    u='https://khalifa.games/heavy-carat/'
    m='<meta name="description" content="%s">\n<link rel="canonical" href="%s">\n<meta property="og:type" content="website">\n<meta property="og:title" content="%s">\n<meta property="og:description" content="%s">\n<meta property="og:url" content="%s">\n<meta property="og:image" content="%stitle.png">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">\n'%(d,u,title.TITLE,d,u,u)
    assert s.count('</title>')==1
    open(H+'/../../heavy-carat/index.html','w',encoding='utf-8').write(s.replace('</title>','</title>\n'+m));print('wrote heavy-carat/index.html')
