# python3 shackleton/docs/src/build.py : joins base.html and parts/*.js into shackleton/index.html,
# the one file players load. Edit base.html and the parts, never the joined file.
import re,os
H=os.path.dirname(os.path.abspath(__file__)); s=open(H+'/base.html').read()
for k in re.findall(r'/\*@@(\w+)@@\*/',s): s=s.replace('/*@@%s@@*/\n'%k,open('%s/parts/%s.js'%(H,k)).read(),1)
open(H+'/../../index.html','w').write(s.replace('@@THREE@@','https://cdn.jsdelivr.net/npm/three@0.187.0/'))
