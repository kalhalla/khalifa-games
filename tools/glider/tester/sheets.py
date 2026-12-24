import json, os, pathlib
from PIL import Image, ImageDraw
D = pathlib.Path(__file__).parent; O = pathlib.Path(os.environ.get('SUITE_OUT') or D/'out'); X = pathlib.Path(os.environ.get('SUITE_SHEETS') or D/'sheets'); X.mkdir(exist_ok=True)
S = json.loads((O/'flight-data.json').read_text())['sites']; made = []
def grid(rows, name, tw):
    rows = [(l, [f for f in fs if (O/f).exists()]) for l, fs in rows]; rows = [r for r in rows if r[1]]
    if not rows: return
    cells = []
    for l, fs in rows:
        ims = [Image.open(O/f).convert('RGB') for f in fs]; cells.append((l, [i.resize((tw, round(i.height*tw/i.width)), Image.LANCZOS) for i in ims]))
    W = max(len(c) for _, c in cells)*(tw + 6) + 6; H = sum(c[0].height + 24 for _, c in cells) + 6
    im = Image.new('RGB', (W, H), (18, 22, 28)); d = ImageDraw.Draw(im); y = 4
    for l, c in cells:
        d.text((8, y + 4), l, fill=(255, 255, 255)); x = 6
        for i in c: im.paste(i, (x, y + 20)); x += tw + 6
        y += c[0].height + 24
    im.save(X/name); made.append(str(X/name))
for m in dict.fromkeys(s['map'] for s in S):
    q = [s for s in S if s['map'] == m]
    grid([(f"{s['name']} - {s['method']}:  ready | during launch | just after release | approach, 190 m out", [f"{m}_{s['id']}_{i}.png" for i in (1, 2, 3, 4)]) for s in q], f'{m}.png', 640)
    grid([('phone, ready: ' + ', '.join(s['name'] for s in q), [f"touch_{m}_{s['id']}.png" for s in q])], f'{m}-phone.png', 300)
grid([(v, [f'pick_{v}_{m}{x}.png' for m in ('alpine', 'coastal', 'highland') for x in ('', '_scrolled')]) for v in ('desktop', 'landscape', 'portrait')], 'picker.png', 420)
print('\n'.join(made))
