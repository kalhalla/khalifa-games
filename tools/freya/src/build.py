# python3 tools/freya/src/build.py : joins base.html and parts/*.js into freya/index.html, the one file players load. Edit the parts, not the joined file.
import re,os
H=os.path.dirname(os.path.abspath(__file__)); s=open(H+'/base.html').read()
for k in re.findall(r'/\*@@(\w+)@@\*/',s): s=s.replace(f'/*@@{k}@@*/\n',open(f'{H}/parts/{k}.js').read(),1)
open(H+'/../../../freya/index.html','w').write(s)
