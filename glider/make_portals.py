#!/usr/bin/env python3
"""make_portals.py — emit per-portal deploy folders from the web build.

Usage:  python3 make_portals.py [source_dir]   (default: current directory)

Reads source_dir/index.html plus every sibling asset (three.module.min.js,
images) and writes dist/web, dist/poki, dist/crazygames. The portal variants
get the portal's SDK script tag in <head> and the PORTAL constant rewritten,
which strips external share links (portal policy) and arms the Phase-2 SDK
hooks. The web variant is byte-identical to the source.
"""
import pathlib, re, shutil, sys

SDK_TAGS = {
    'poki': '<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>',
    # Basic Launch doesn't need the SDK and the game doesn't call it yet; add the tag
    # with real portalHooks when CrazyGames asks for Full Launch
    'crazygames': '',
}
PORTAL_LINE = "const PORTAL = 'web';"

def build(src: pathlib.Path):
    html = (src / 'index.html').read_text(encoding='utf-8')
    if PORTAL_LINE not in html:
        sys.exit('PORTAL constant not found — is this the right index.html?')
    dist = src / 'dist'
    if dist.exists():
        shutil.rmtree(dist)
    assets = [p for p in src.iterdir()
              if p.is_file() and p.name not in ('index.html', 'index-old.html', 'make_portals.py')]
    for target in ('web', 'poki', 'crazygames'):
        out = dist / target
        out.mkdir(parents=True)
        text = html
        if target != 'web':
            text = text.replace(PORTAL_LINE, f"const PORTAL = '{target}';")
            text = text.replace('</head>', SDK_TAGS[target] + '\n</head>')
            # structural guard: exactly one PORTAL line, one SDK tag
            assert text.count(f"const PORTAL = '{target}';") == 1
            assert not SDK_TAGS[target] or text.count(SDK_TAGS[target]) == 1
            # link previews point at khalifa.games and their pictures are never shown in a portal
            text = re.sub(r'<link rel="canonical"[^>]*>\n?|<meta (?:property="og:|name="twitter:)[^>]*>\n?', '', text)
        (out / 'index.html').write_text(text, encoding='utf-8')
        for a in assets:
            if target != 'web' and a.suffix == '.png':
                continue
            shutil.copy2(a, out / a.name)
        print(f'  dist/{target}: index.html + {len(list(out.iterdir())) - 1} assets')

if __name__ == '__main__':
    build(pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.'))
