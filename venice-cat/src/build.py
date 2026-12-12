#!/usr/bin/env python3
"""Assemble the playable game from the engine, the cat model and the district files.

  python3 build.py                  -> ../index.html with every levels/NN_*.js, in order
  OUT=tmp python3 build.py levels/03_gondole.js   -> tmp/index.html with only that district

engine.src.html is the engine core. engine/*.js are its replaceable parts (looks and animation),
inlined at /*PART:name*/. /*CAT_MODEL*/ and /*LEVELS*/ are filled from model/ and levels/.
"""
import glob, os, re, sys
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'engine.src.html'), encoding='utf-8').read()
# the engine's replaceable parts: engine/<name>.js is inlined at /*PART:<name>*/
for part in ('lighting', 'cat_fur', 'decor', 'foliage', 'water', 'buildings', 'people_rig', 'people_life'):
    mark = '/*PART:%s*/' % part
    assert src.count(mark) == 1, mark
    src = src.replace(mark, open(os.path.join(here, 'engine', part + '.js'), encoding='utf-8').read())
names = sys.argv[1:] or sorted(glob.glob(os.path.join(here, 'levels', '[0-9]*.js')))
levels = '\n'.join(open(n, encoding='utf-8').read() for n in names)
assert '</script' not in levels.lower(), 'a level file contains </script'
model = open(os.path.join(here, 'model', 'cat_model.js'), encoding='utf-8').read()
assert src.count('/*CAT_MODEL*/') == 1 and src.count('/*LEVELS*/') == 1
html = src.replace('/*CAT_MODEL*/', model).replace('/*LEVELS*/', levels)
out = os.environ.get('OUT')
target = os.path.join(here, out, 'index.html') if out else os.path.join(here, '..', 'index.html')
os.makedirs(os.path.dirname(target), exist_ok=True)
open(target, 'w', encoding='utf-8').write(html)
# the module script on its own, with a bare import, so `node --check` can syntax-check it
mod = re.findall(r'<script type="module">(.*?)</script>', src, re.S)[0]
chk = os.path.join(here, out or '.tmp', 'engine.check.mjs'); os.makedirs(os.path.dirname(chk), exist_ok=True)
open(chk, 'w', encoding='utf-8').write(re.sub(r"from 'https://cdn\.jsdelivr\.net/npm/three@[^']+'", "from 'three'", mod))
print('built', os.path.relpath(target, here), len(html), 'bytes; districts:', [os.path.basename(n) for n in names])
