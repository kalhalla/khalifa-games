// Carried over from Red Tonnage's app: storage, sound throttle, touch and mouse, camera, small map
var $ = (q) => document.querySelector(q),
  {
    min: min13,
    max: max13,
    abs: abs10,
    hypot: hypot10,
    floor: floor9,
    ceil: ceil3,
    PI: PI11,
    sin: sin12,
    cos: cos12,
    round: round5,
  } = Math,
  esc = (t) => String(t).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';'),
  store = {
    get(k, d) {
      try {
        return JSON.parse(localStorage.getItem('marswarsbase.' + k)) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('marswarsbase.' + k, JSON.stringify(v));
      } catch {}
    },
  },
  TEAL2 = '#23a895',
  RED3 = '#e2432a',
  CREAM3 = '#f3dfc4',
  INK2 = '#24161c',
  AMBER2 = '#f2a93b',
  bin = Uint8Array.from(atob(window.FLEETB), (c) => c.charCodeAt(0)).buffer;
window.FLEETB = '';
var view = createView($('#gl'), { pack: window.FLEETP, buffer: bin, poses: window.POSES }),
  snd = createSound(),
  music = createMusic(() => snd.ctx());
var ROAM = { yard: 1, pick: 1, play: 1, end: 1, replay: 1 }; // screens where the camera is yours
var lastS = {};
function sfx(n, k, key) {
  let t = performance.now(),
    gap = { rifle: 70, twin: 60, burst: 75, shell: 70 }[key] || 50;
  !n || t - (lastS[key] || 0) < gap || ((lastS[key] = t), snd.play(n, min13(1.2, k)));
}
var ov = $('#ov'),
  P = new Map(),
  drag = null,
  pinch = null,
  lastTap = { t: 0, x: 0, y: 0 },
  fling = null,
  grab = (x, y) => view.pick(x, y);
ov.addEventListener('contextmenu', (e) => e.preventDefault());
ov.addEventListener('pointerdown', (e) => {
  snd.unlock();
  try {
    ov.setPointerCapture(e.pointerId);
  } catch {}
  if (
    ((G.touch = e.pointerType !== 'mouse'),
    P.set(e.pointerId, { x: e.clientX, y: e.clientY }),
    (fling = null),
    !ROAM[G.mode])
  )
    return;
  if (P.size === 2) {
    let [a, b] = [...P.values()];
    ((drag = null), (pinch = { d: hypot10(a.x - b.x, a.y - b.y), z: view.aimAt.d, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }));
    return;
  }
  let g = grab(e.clientX, e.clientY),
    onGhost = G.plan && g && hypot10(g[0] - G.plan.x, g[1] - G.plan.y) < (WORKS[G.plan.k] || { r: 3 }).r + 4;
  drag = {
    id: e.pointerId,
    x0: e.clientX,
    y0: e.clientY,
    x: e.clientX,
    y: e.clientY,
    t: performance.now(),
    b: e.button,
    mode: onGhost && (G.touch || e.button === 0) ? 'ghost' : null,
    off: onGhost ? [G.plan.x - g[0], G.plan.y - g[1]] : null,
    add: e.shiftKey,
  };
});
ov.addEventListener('pointermove', (e) => {
  let q = P.get(e.pointerId);
  if (((G.mouse = [e.clientX, e.clientY]), !q)) {
    if (G.plan && !G.touch) {
      let g = grab(e.clientX, e.clientY);
      g && !G.plan.pin && ((G.plan.x = g[0]), (G.plan.y = g[1]), showPlan());
    }
    return;
  }
  let dx = e.clientX - q.x,
    dy = e.clientY - q.y;
  if (((q.x = e.clientX), (q.y = e.clientY), pinch && P.size >= 2)) {
    let [a, b] = [...P.values()],
      d = hypot10(a.x - b.x, a.y - b.y),
      mx = (a.x + b.x) / 2,
      my = (a.y + b.y) / 2;
    ((view.aimAt.d = (pinch.z * pinch.d) / max13(20, d)),
      slide(mx - pinch.x, my - pinch.y),
      (pinch.x = mx),
      (pinch.y = my),
      view.clamp(),
      (view.look.d = view.aimAt.d));
    return;
  }
  if (!(!drag || drag.id !== e.pointerId)) {
    if (
      (!drag.mode &&
        hypot10(e.clientX - drag.x0, e.clientY - drag.y0) > (G.touch ? 9 : 5) &&
        (drag.mode = drag.b === 1 || drag.b === 2 ? 'pan' : G.touch || G.mode !== 'play' ? (G.box ? 'box' : 'pan') : 'box'),
      (drag.x = e.clientX),
      (drag.y = e.clientY),
      drag.mode === 'pan')
    ) {
      slide(dx, dy);
      let t = performance.now();
      ((fling = { vx: dx, vy: dy, t }), (G.follow = !1));
    } else if (drag.mode === 'ghost') {
      let g = grab(e.clientX, e.clientY);
      g && ((G.plan.x = g[0] + drag.off[0]), (G.plan.y = g[1] + drag.off[1]), showPlan());
    }
  }
});
function slide(dx, dy) {
  let m = (2 * view.look.d * Math.tan(((view.portrait ? 44 : 34) * PI11) / 360)) / view.h,
    v = m / sin12(view.portrait ? 0.96 : 0.92);
  (view.portrait ? ((view.aimAt.x += dy * v), (view.aimAt.y += dx * m)) : ((view.aimAt.y += dy * v), (view.aimAt.x -= dx * m)),
    view.clamp(),
    (view.look.x = view.aimAt.x),
    (view.look.y = view.aimAt.y));
}
ov.addEventListener(
  'wheel',
  (e) => {
    if ((e.preventDefault(), ROAM[G.mode] && (e.ctrlKey || abs10(e.deltaY) >= abs10(e.deltaX)))) {
      let g = grab(e.clientX, e.clientY),
        k = Math.exp(max13(-60, min13(60, e.deltaY)) * 0.0022 * (e.ctrlKey ? 3 : 1)),
        d0 = view.aimAt.d;
      ((view.aimAt.d *= k), view.clamp());
      let r2 = 1 - view.aimAt.d / d0;
      (g && ((view.aimAt.x += (g[0] - view.aimAt.x) * r2), (view.aimAt.y += (g[1] - view.aimAt.y) * r2)), view.clamp());
    }
  },
  { passive: !1 },
);
function setBox(v) {
  ((G.box = v), $('#box')?.classList.toggle('live', v));
}
function steer(dt) {
  let K2 = G.keys,
    x = 0,
    y = 0;
  if (
    ((K2.has('w') || K2.has('ArrowUp')) && (y = 1),
    (K2.has('s') || K2.has('ArrowDown')) && (y = -1),
    (K2.has('a') || K2.has('ArrowLeft')) && (x = -1),
    (K2.has('d') || K2.has('ArrowRight')) && (x = 1),
    !G.touch && G.mouse && document.fullscreenElement)
  ) {
    let [a, b] = G.mouse;
    (a < 4 && (x = -1), a > view.w - 5 && (x = 1), b < 4 && (y = 1), b > view.h - 5 && (y = -1));
  }
  if (x || y) {
    let v = view.look.d * 0.85 * dt;
    (view.portrait ? ((view.aimAt.x += y * v), (view.aimAt.y -= x * v)) : ((view.aimAt.x += x * v), (view.aimAt.y += y * v)), view.clamp());
  }
  fling &&
    !drag &&
    (slide(fling.vx, fling.vy),
    (fling.vx *= Math.exp(-dt * 5)),
    (fling.vy *= Math.exp(-dt * 5)),
    hypot10(fling.vx, fling.vy) < 0.3 && (fling = null));
}
var mp = $('#map'),
  mg = mp.getContext('2d'),
  mw = 0,
  mh = 0,
  upr = !0,
  base2 = null;
function sizeMap() {
  upr = view.portrait;
  let k = upr ? min13(0.52, (view.h * 0.17) / F.W) : min13(1, (view.h < 520 ? 160 : 218) / F.W);
  ((mw = round5((upr ? F.H : F.W) * k)), (mh = round5((upr ? F.W : F.H) * k)));
  let r2 = min13(2, devicePixelRatio || 1);
  ((mp.width = mw * r2),
    (mp.height = mh * r2),
    (mp.style.width = mw + 6 + 'px'),
    (mp.style.height = mh + 6 + 'px'),
    mg.setTransform(r2, 0, 0, r2, 0, 0),
    (base2 = document.createElement('canvas')),
    (base2.width = mw * r2),
    (base2.height = mh * r2));
  // on a laptop-sized window the dock would cover the map, so lift the map above it
  mp.style.bottom = '';
  let dock1 = $('footer').getBoundingClientRect(),
    box1 = mp.getBoundingClientRect();
  !upr && box1.left < dock1.right && box1.bottom > dock1.top && (mp.style.bottom = view.h - dock1.top + 8 + 'px');
  let g = base2.getContext('2d');
  (g.scale(r2, r2), (g.fillStyle = '#c98452'), g.fillRect(0, 0, mw, mh));
  let q = mw / (upr ? F.H : F.W);
  ((g.strokeStyle = 'rgba(255,226,186,.4)'), (g.lineWidth = 1.5));
  for (let R of G.s.P.roads) (g.beginPath(), R.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...M2(...p))), g.stroke());
  for (let [x, y, r3, kd] of G.s.rocks)
    ((g.fillStyle = kd ? '#8a5638' : '#5f3220'), g.beginPath(), g.arc(...M2(x, y), r3 * q + 0.5, 0, 7), g.fill());
}
var M2 = (x, y) =>
  upr ? [((F.H / 2 - y) / F.H) * mw, ((F.W / 2 - x) / F.W) * mh] : [((x + F.W / 2) / F.W) * mw, ((F.H / 2 - y) / F.H) * mh];
var goMap = (e) => {
  let r2 = mp.getBoundingClientRect(),
    a = (e.clientX - r2.left - 3) / mw,
    b = (e.clientY - r2.top - 3) / mh,
    x = upr ? F.W / 2 - b * F.W : a * F.W - F.W / 2,
    y = upr ? F.H / 2 - a * F.H : F.H / 2 - b * F.H;
  if (e.button === 2 && G.sel.size && G.mode === 'play') return command(x, y);
  ((view.aimAt.x = x), (view.aimAt.y = y), view.clamp());
};
mp.addEventListener('contextmenu', (e) => e.preventDefault());
mp.addEventListener('pointerdown', (e) => {
  try {
    mp.setPointerCapture(e.pointerId);
  } catch {}
  ((mp.down = e.button !== 2), goMap(e));
});
mp.addEventListener('pointermove', (e) => {
  mp.down && goMap(e);
});
mp.addEventListener('pointerup', () => (mp.down = !1));
