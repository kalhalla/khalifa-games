#!/usr/bin/env python3
"""Paste the islands into the homepage.
build.py                      -> writes ../../index.html (the lead only)
build.py OUT.html glider ...  -> your live parts plus frozen baseline copies of all the others"""
import re,sys,subprocess,tempfile,os
D=os.path.dirname(os.path.abspath(__file__))
a=sys.argv[1:]; out=a[0] if a else D+'/../../index.html'; live=set(a[1:])
s=open(D+'/src/base.html').read()
def part(m):
    n=m.group(1); d='src/parts' if not a or n in live else 'baseline'
    return open(f'{D}/{d}/{n}.js').read().rstrip('\n')
s=re.sub(r'/\*@@(\w+)@@\*/',part,s)
js=re.search(r'<script type="module">(.*?)</script>',s,re.S).group(1)
with tempfile.NamedTemporaryFile('w',suffix='.mjs',delete=False) as f: f.write(js)
r=subprocess.run(['node','--check',f.name],capture_output=True,text=True); os.unlink(f.name)
if r.returncode: sys.exit('SYNTAX ERROR\n'+r.stderr[:1500])
open(out,'w').write(s); print('built',out,len(s)//1024,'KB')
