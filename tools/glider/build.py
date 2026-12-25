#!/usr/bin/env python3
"""build.py [outdir]  joins src/* in name order into one index.html and checks the syntax."""
import sys, pathlib, re, subprocess, shutil
D = pathlib.Path(__file__).parent; out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else D/'out'); out.mkdir(parents=True, exist_ok=True)
h = ''.join(p.read_text(encoding='utf-8') for p in sorted((D/'src').iterdir()) if p.suffix in ('.js', '.html'))
import base64
def thumb(m):                                   # menu pictures: src/thumbs/<world>.jpg, embedded
    f = D/'src/thumbs'/(m.group(1) + '.jpg'); return 'data:image/jpeg;base64,' + base64.b64encode(f.read_bytes()).decode() if f.exists() else 'data:,'
h = re.sub(r'THUMB:(\w+)', thumb, h)
(out/'index.html').write_text(h, encoding='utf-8')
for lib in (D/'three.module.min.js', D.parents[1]/'glider/three.module.min.js'):
    if lib.exists(): shutil.copy(lib, out); break
js = re.search(r'<script type="module">(.*?)</script>', h, re.S).group(1); t = out/'.check.mjs'; t.write_text(js, encoding='utf-8')
subprocess.run(['node', '--check', str(t)], check=True); t.unlink(); print('built', len(h))
