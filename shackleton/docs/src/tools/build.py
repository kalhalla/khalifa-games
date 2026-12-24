# build.py <who> [part ...] : base.html + YOUR live parts + frozen copies of the rest -> site/<who>/shackleton/index.html
# who=repo writes the real game file. who=all uses every live part.
import re,os,sys,subprocess,shutil
T='/home/claude/team'; R='/home/claude/khalifa-games'; who=sys.argv[1]; mine=set(sys.argv[2:])
s=open(T+'/base.html').read()
names=re.findall(r'/\*@@(\w+)@@\*/',s)
bad=mine-set(names)
if bad: sys.exit('no such part: %s. parts: %s'%(bad,names))
for k in names:
    d='parts' if (who in('all','repo') or k in mine) else 'frozen'
    s=s.replace('/*@@%s@@*/\n'%k,open('%s/%s/%s.js'%(T,d,k)).read(),1)
if who=='repo':
    open(R+'/shackleton/index.html','w').write(s.replace('@@THREE@@','https://cdn.jsdelivr.net/npm/three@0.187.0/')); out=R+'/shackleton/index.html'
else:
    D='%s/site/%s'%(T,who); g=D+'/shackleton'; os.makedirs(g,exist_ok=True)
    for f in ['lunar-terrain.js','o2-panel.js','title.png']:
        if not os.path.exists(g+'/'+f): os.symlink(R+'/shackleton/'+f,g+'/'+f)
    if not os.path.exists(D+'/assets'): os.symlink(R+'/assets',D+'/assets')
    if not os.path.exists(D+'/three'): os.symlink('/home/claude/h/node_modules/three',D+'/three')
    if os.path.lexists(g+'/assets') : os.remove(g+'/assets') if os.path.islink(g+'/assets') else shutil.rmtree(g+'/assets')
    a=T+'/assets_live' if True else R+'/shackleton/assets'
    os.symlink(a,g+'/assets')
    out=g+'/index.html'; open(out,'w').write(s.replace('@@THREE@@','/three/'))
js=re.findall(r'<script type="module">\n(.*?)\n</script>',open(out).read(),re.S)
big=max(js,key=len); open('/tmp/chk_%s.mjs'%who,'w').write(big)
r=subprocess.run(['node','--check','/tmp/chk_%s.mjs'%who],capture_output=True,text=True)
print('SYNTAX ERROR\n'+r.stderr[:1500] if r.returncode else 'built '+out); sys.exit(r.returncode)
