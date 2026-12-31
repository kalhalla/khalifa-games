#!/usr/bin/env python3
"""Paste the parts into one file.
build.py            -> demolition-derby/index.html
build.py OUT.html   -> a test build that also exposes the game's insides as window.DD"""
import sys,subprocess,tempfile,os,glob,re
D=os.path.dirname(os.path.abspath(__file__)); S=D+'/src/'; out=sys.argv[1] if len(sys.argv)>1 else D+'/../../demolition-derby/index.html'
rd=lambda n:open(S+n,encoding='utf8').read()
js=''.join(rd(n) for n in ['10-helpers.js','20-game.js','30-net.js','40-main.js'])
with tempfile.NamedTemporaryFile('w',suffix='.js',delete=False) as f: f.write('const boot=()=>{'+js+'}')
r=subprocess.run(['node','--check',f.name],capture_output=True,text=True); os.unlink(f.name)
if r.returncode: sys.exit('SYNTAX ERROR\n'+r.stderr[:1500])
probe='window.DD = { ev: s => eval(s) };' if len(sys.argv)>1 else ''
h=rd('00-page.html').replace('/*@@models@@*/',rd('05-models.js')).replace('/*@@game@@*/',js).replace('/*@@probe@@*/',probe)
open(out,'w',encoding='utf8').write(h); print('built',out,len(h)//1024,'KB')
