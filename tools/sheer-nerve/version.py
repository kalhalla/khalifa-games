"""The version on the title screen. write() raises the number by itself whenever a published page really changes, so nobody has to remember.
The page asks for version.txt beside it (never cached, see /_headers) and offers a reload if a newer one is live."""
import datetime, re, zoneinfo
OLD = '<button id="opts">Options</button></div>'
CSS = "#ver{padding:0 6px!important;min-height:44px;flex:1;justify-content:center;text-align:center;font:500 12px/1.3 system-ui,sans-serif;white-space:pre;box-shadow:none;cursor:default}#ver.new{background:#ff7903!important;color:#26100a!important;text-shadow:none;font-weight:700;cursor:pointer}@media(max-width:350px){#home .foot{gap:6px;font-size:13px}#home .foot button,#home .foot span{padding:0 8px}#ver{font-size:11px;padding:0 3px!important}}\n"
JS = """
/* is this the newest one? Asked when the title screen opens and whenever you come back to it */
{ const v = $('ver'), mine = v.dataset.v; let at = -1e9; const ask = async () => { if (document.hidden || performance.now()-at < 15000) return; at = performance.now(); try { const r = await fetch('version.txt', { cache:'no-store' }), n = r.ok ? (await r.text()).trim() : ''; if (/^\\d+$/.test(n) && +n > +mine) { v.textContent = 'v'+n+' is out\\nTap to update'; v.className = 'new'; } } catch (e) {} };
  v.onclick = () => { if (v.className) location.reload(); else { at = -1e9; ask(); } }; ask(); document.addEventListener('visibilitychange', ask); window.addEventListener('pageshow', ask); }
"""
def write(t, out, hook):
    page, mark = out/'index.html', 'data-v="'
    for a in (OLD, '</style>\n</head>', hook): assert t.count(a) == 1, f'version: {t.count(a)} matches for {a[:60]}'
    t = t.replace(OLD, '<button id="ver" data-v="@V@">v@V@\n@D@</button>'+OLD).replace('</style>\n</head>', CSS+'</style>\n</head>').replace(hook, hook+JS)
    n, d = 1, ''
    if page.exists():
        old = page.read_text(); m = re.search(r'<button id="ver" data-v="(\d+)">v\1\n([^<]*)</button>', old)
        if m: n, d = int(m[1]), m[2]; n, d = (n, d) if old == t.replace('@V@', m[1]).replace('@D@', d) else (n+1, '')
    now = datetime.datetime.now(zoneinfo.ZoneInfo('Europe/London')); d = d or f'{now.day} {now:%b %H:%M}'
    out.mkdir(parents=True, exist_ok=True); page.write_text(t.replace('@V@', str(n)).replace('@D@', d)); (out/'version.txt').write_text(f'{n}\n'); print(page, f'v{n}, {d}', len(t)//1024, 'KB')
