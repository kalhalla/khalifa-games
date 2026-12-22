"""Paints the renders from bake-map.js into the chart: teal river ice with white swirls, blue-shadowed snow, golden rock."""
import sys, json, numpy as np, cv2
d, out = sys.argv[1], sys.argv[2]
I = json.load(open(f'{d}/info.json')); W = int((I['x1'] - I['x0']) * I['S']); H = int((I['z1'] - I['z0']) * I['S'])
def load(k):
    a = np.vstack([cv2.imread(f'{d}/{k}{i}.png')[:, :, :3] for i in range(I['n'])])[:H * 2]
    return a
key, shade = load('key'), load('shade')
m = ((key[:, :, 0] > 190) & (key[:, :, 2] > 190) & (key[:, :, 1] < 90)).astype(np.float32)
sz = (W, H); ice = cv2.resize(m, sz, interpolation=cv2.INTER_AREA)[..., None]
solid = key.astype(np.float32) * (1 - m[..., None]); solid = cv2.resize(solid, sz, interpolation=cv2.INTER_AREA) / np.maximum(1 - ice, 1e-3) / 255
sh = cv2.resize(shade, sz, interpolation=cv2.INTER_AREA).astype(np.float32).mean(2) / 255; ref = np.percentile(sh[ice[..., 0] > .9], 80); sh = np.clip(sh / ref, 0.35, 1.05)
dist = (128 - np.fromfile(f'{d}/dist.bin', np.uint8).reshape(I['dh'], I['dw']).astype(np.float32)) / 6; dist = cv2.resize(dist, sz, interpolation=cv2.INTER_CUBIC)
rng = np.random.default_rng(7)
def noise(sx, sy, o=4):
    t = np.zeros((H, W), np.float32); a = 1; s = 0
    for k in range(o):
        g = rng.random((max(2, int(H / sy * 2 ** k) + 2), max(2, int(W / sx * 2 ** k) + 2))).astype(np.float32); t += a * cv2.resize(g, sz, interpolation=cv2.INTER_CUBIC); s += a; a *= .5
    return t / s
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); wx, wy = noise(90, 90, 3), noise(90, 90, 3)
def warp(a, k): return cv2.remap(a, xx + (wx - .5) * k, yy + (wy - .5) * k, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
C = lambda h: np.array([int(h[i:i + 2], 16) for i in (4, 2, 0)], np.float32) / 255
depth = np.clip(-dist / 9 + (noise(70, 90) - .5) * .9, 0, 1)[..., None]
teal = C('8fe0d2') * (1 - depth) + C('1f8d92') * depth; deep = np.clip((noise(150, 150, 3) - .5) * 3, 0, 1)[..., None]; teal = teal * (1 - .5 * deep) + C('0f5a6c') * .5 * deep
r = warp(noise(34, 34, 4), 150); ridge = np.clip(1 - np.abs(r - .5) * 15, 0, 1) ** 1.5; r2 = warp(noise(14, 14, 3), 90); ridge2 = np.clip(1 - np.abs(r2 - .5) * 11, 0, 1) ** 2; brk = np.clip((noise(60, 60, 3) - .46) * 6, 0, 1)
foam = np.clip(ridge * brk * .85 + ridge2 * brk * .45 + np.clip(1 - np.abs(dist + .7) / 1.0, 0, 1) * .75, 0, .92)[..., None]
water = teal * (1 - foam) + C('f4fdfb') * foam; water *= (.45 + .55 * sh)[..., None] * np.array([1.06, 1, .95], np.float32)
L = solid.mean(2, keepdims=True); sat = solid.max(2, keepdims=True) - solid.min(2, keepdims=True); snow = np.clip(1 - sat * 4.2, 0, 1)   # snow is what has no colour of its own
# mountains: ridged noise, shaded by a low sun in the north-west, dying away towards the water and the towns
amp = np.clip((dist - 7) / 30, 0, 1) ** 1.1; base = warp(noise(330, 330, 5), 260); ridgeL = 1 - np.abs(2 * base - 1) * 1.9; ridgeL = np.clip(ridgeL, 0, 1) ** 1.25
hgt = cv2.GaussianBlur((ridgeL * 74 + noise(70, 70, 4) * 24 + warp(noise(26, 26, 3), 60) * 6) * amp + noise(30, 24, 3) * 3, (0, 0), 1.2)
gx, gy = np.gradient(hgt)[1], np.gradient(hgt)[0]; nl = (gx * .62 + gy * .5) * 1.0 + .6; nl = nl / np.sqrt(1 + gx * gx * 1.2 + gy * gy * 1.2); lit = np.clip(nl / .6, .1, 1.45)[..., None]
Ls = np.clip(L / .86, 0, 1.02) * (.42 + .52 * lit); t = np.clip((Ls - .3) / .84, 0, 1)
def ramp(t, stops):
    o = np.zeros(t.shape[:2] + (3,), np.float32); p, c = stops[0]; o[:] = C(c)
    for q, c2 in stops[1:]:
        k = np.clip((t - p) / (q - p), 0, 1); k = k * k * (3 - 2 * k); o = o * (1 - k) + C(c2) * k; p = q
    return o
cold = ramp(t, [(0, '1f465f'), (.28, '4d7f9c'), (.52, '9dbfd1'), (.76, 'e6f0f4'), (1, 'ffffff')])
warm = np.clip((solid - L) * 1.55 + L * 1.12, 0, 1); land = cold * snow + warm * (1 - snow)
slope = np.hypot(gx, gy); streak = warp(noise(9, 9, 3), 26); g = np.clip((ridgeL - .4) * 4, 0, 1) * np.clip((amp - .3) * 4, 0, 1) * np.clip((noise(170, 170, 3) - .47) * 9, 0, 1) * np.clip((streak - .4) * 7, 0, 1) * np.clip(slope * 1.6, .45, 1)
g = (g * np.clip((lit[..., 0] - .1) * 2.2, .45, 1))[..., None] * snow; rust = C('6e3c14') * (1 - t) + C('cf7f1e') * t; land = land * (1 - .94 * g) + rust * .94 * g   # golden scree on the high ground
far = np.clip((dist - 60) / 60, 0, 1)[..., None]; land = land * (1 - .22 * far) + C('5b86a2') * .22 * far
# frosted woods in the hollows
wood = np.clip((noise(110, 110, 3) - .5) * 7, 0, 1) * np.clip((dist - 13) / 9, 0, 1) * (1 - np.clip((ridgeL - .45) * 4, 0, 1)); land = np.clip(land, 0, 1).copy(); pts = rng.random((26000, 2)) * [W, H]; pts = pts[np.argsort(pts[:, 1])]
for x, y in pts:
    x, y = int(x), int(y)
    if rng.random() > wood[y, x] * .62: continue
    r = rng.uniform(2.6, 5.2); cv2.ellipse(land, (int(x + r * .9), int(y + r * .7)), (int(r * 1.15), int(r * .8)), 0, 0, 360, tuple(float(v) for v in C('2c5570')), -1, cv2.LINE_AA); k = rng.uniform(.85, 1.1); cv2.circle(land, (x, y), int(round(r)), tuple(float(v) for v in C('5f8296') * k), -1, cv2.LINE_AA)
    for _ in range(int(r * 3.2)):
        a, q = rng.random() * 6.283, r * .85 * rng.random() ** .5; px, py = int(x + np.cos(a) * q - .6), int(y + np.sin(a) * q - .8)
        if 0 <= px < W and 0 <= py < H: land[py, px] = C('e8f2f6') if rng.random() < .6 else C('a9c3d0')
img = water * ice + land * (1 - ice); blur = cv2.GaussianBlur(img, (0, 0), 2.2); img = np.clip(img + (img - blur) * .45, 0, 1); img = np.clip((img - .5) * 1.06 + .5, 0, 1)
cv2.imwrite(out, (img * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 78]); print(out, W, H)
