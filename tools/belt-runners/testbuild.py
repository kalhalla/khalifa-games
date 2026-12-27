#!/usr/bin/env python3
"""The private two-player test: python3 testbuild.py. Builds normally, then writes test/index.html with its own address, its own relay,
levels 1 to 5 open and nothing after them. It is served by the Worker heavy-carat-test, never by khalifa.games."""
import os,subprocess,sys,re
H=os.path.dirname(os.path.abspath(__file__));HOST='heavy-carat-test.calhalla.workers.dev'
subprocess.run([sys.executable,H+'/build.py'],check=True);s=open(H+'/build/index.html',encoding='utf-8').read()
for a,b in [("/*JT*/0/*JT*/","5"),("wss://belt-relay.calhalla.workers.dev/room/","wss://"+HOST+"/room/"),("var SITE='https://khalifa.games/heavy-carat/'","var SITE='https://"+HOST+"/'"),
  ('<span class="tag">v6.0</span>','<span class="tag">Jobs test 1</span>'),('</title>','</title>\n<meta name="robots" content="noindex,nofollow">')]:
    assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b)
os.makedirs(H+'/test',exist_ok=True);open(H+'/test/index.html','w',encoding='utf-8').write(s);print('wrote test/index.html')
