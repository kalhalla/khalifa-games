#!/usr/bin/env python3
"""Build STUNTMANIA '76 for a web portal from the one game file.

    python3 stuntmania/tools/build_portal.py --target crazygames --three path/to/three.min.js --out dist

What it does to stuntmania/index.html, and nothing else:
  * sets PLATFORM_ID to the target, so the game loads that portal's SDK, saves
    through it, keeps links out of the share text and the replay watermark,
    and turns off the backtick dev panel;
  * inlines three.js r128 in place of the cdnjs <script> tag, because a portal
    build should not depend on a third-party CDN;
  * writes <out>/<target>/index.html and <out>/stuntmania-<target>.zip, ready to upload.

The three.js file must be r128 (npm: three@0.128.0, build/three.min.js).
Test any build in a browser with ?platform=<target>&adtest=1 to fake the ads.
"""
import argparse, os, re, sys, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'index.html')
CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
TARGETS = ('crazygames', 'itch')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--target', required=True, choices=TARGETS)
    ap.add_argument('--three', required=True, help='three.min.js from three@0.128.0')
    ap.add_argument('--out', default='dist')
    a = ap.parse_args()

    html = open(SRC, encoding='utf-8').read()
    three = open(a.three, encoding='utf-8').read()
    if not re.search(r'const \w+="128"', three[:3000]):   # the minified build opens with its revision constant
        sys.exit('three.js is not r128: ' + a.three)
    if '</script' in three:
        sys.exit('three.js contains a closing script tag; cannot inline safely')

    if html.count("const PLATFORM_ID = 'web';") != 1:
        sys.exit("expected exactly one const PLATFORM_ID = 'web'; in index.html")
    html = html.replace("const PLATFORM_ID = 'web';", "const PLATFORM_ID = '%s';" % a.target)
    if html.count(CDN) != 1:
        sys.exit('expected exactly one cdnjs three.js tag in index.html')
    html = html.replace(CDN, '<script>/* three.js r128, MIT licence */\n' + three + '\n</script>')
    # itch keeps its links; CrazyGames forbids them, and the game checks PF.links at run time
    ver = re.search(r"const BUILD_VERSION = '([^']+)'", html).group(1)

    d = os.path.join(a.out, a.target)
    os.makedirs(d, exist_ok=True)
    p = os.path.join(d, 'index.html')
    open(p, 'w', encoding='utf-8').write(html)
    z = os.path.join(a.out, 'stuntmania-%s-%s.zip' % (a.target, ver))
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
        f.write(p, 'index.html')
    print('build %s %s: %s (%.1f MB), %s (%.1f MB)' % (a.target, ver, p, os.path.getsize(p) / 1e6, z, os.path.getsize(z) / 1e6))

if __name__ == '__main__':
    main()
