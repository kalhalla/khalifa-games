function createSound() {
  let ctx = null,
    master = null,
    noise2 = null,
    muted = !1,
    wind2 = null;
  function unlock() {
    if (ctx) {
      ctx.resume && ctx.resume();
      return;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return;
    }
    ((master = ctx.createGain()),
      (master.gain.value = muted ? 0 : 0.8),
      master.connect(ctx.destination),
      (noise2 = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)));
    let ch = noise2.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    let src = ctx.createBufferSource();
    ((src.buffer = noise2), (src.loop = !0));
    let f2 = ctx.createBiquadFilter();
    ((f2.type = 'bandpass'), (f2.frequency.value = 320), (f2.Q.value = 0.6));
    let g = ctx.createGain();
    ((g.gain.value = 0.05), src.connect(f2), f2.connect(g), g.connect(master), src.start());
    let lfo = ctx.createOscillator(),
      lg = ctx.createGain();
    ((lfo.frequency.value = 0.11), (lg.gain.value = 170), lfo.connect(lg), lg.connect(f2.frequency), lfo.start(), (wind2 = g));
  }
  function tone(type, f0, f1, dur, vol, delay = 0) {
    if (!ctx) return;
    let a = ctx.currentTime + delay,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    ((o.type = type),
      o.frequency.setValueAtTime(f0, a),
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), a + dur),
      g.gain.setValueAtTime(1e-4, a),
      g.gain.linearRampToValueAtTime(vol, a + 0.006),
      g.gain.exponentialRampToValueAtTime(1e-4, a + dur),
      o.connect(g),
      g.connect(master),
      o.start(a),
      o.stop(a + dur + 0.02));
  }
  function burst2(f0, f1, dur, vol, delay = 0, type = 'lowpass') {
    if (!ctx) return;
    let a = ctx.currentTime + delay,
      s = ctx.createBufferSource(),
      fl = ctx.createBiquadFilter(),
      g = ctx.createGain();
    ((s.buffer = noise2),
      (s.loop = !0),
      (fl.type = type),
      fl.frequency.setValueAtTime(f0, a),
      fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), a + dur),
      g.gain.setValueAtTime(1e-4, a),
      g.gain.linearRampToValueAtTime(vol, a + 0.004),
      g.gain.exponentialRampToValueAtTime(1e-4, a + dur),
      s.connect(fl),
      fl.connect(g),
      g.connect(master),
      s.start(a, Math.random()),
      s.stop(a + dur + 0.02));
  }
  let S = {
    fire(k = 1) {
      (tone('triangle', 150 / k, 36, 0.3, 0.32 * Math.min(1.4, k)), burst2(5700, 212, 0.5, 0.3 * Math.min(1.4, k)));
    },
    hit() {
      (tone('square', 420, 90, 0.12, 0.1), burst2(2600, 300, 0.22, 0.24));
    },
    boom(k = 1) {
      (tone('sine', 90, 28, 0.9, 0.5 * k), burst2(1800, 90, 1.1, 0.5 * k), burst2(900, 60, 1.5, 0.25 * k, 0.12));
    },
    wall() {
      burst2(1400, 200, 0.18, 0.1);
    },
    crate() {
      (tone('square', 220, 70, 0.1, 0.08), burst2(3e3, 400, 0.16, 0.18));
    },
    step(k = 1) {
      (tone('sine', 70 / k, 34, 0.12, 0.05 * k * k), burst2(500, 90, 0.1, 0.035 * k * k));
    },
    dash() {
      burst2(400, 3600, 0.24, 0.14, 0, 'bandpass');
    },
    pack() {
      (tone('sine', 660, 660, 0.12, 0.12), tone('sine', 990, 990, 0.2, 0.12, 0.09), tone('sine', 1320, 1320, 0.3, 0.1, 0.18));
    },
    revive() {
      (tone('triangle', 330, 660, 0.35, 0.16), tone('sine', 880, 880, 0.4, 0.1, 0.2));
    },
    mark() {
      (tone('sawtooth', 880, 620, 0.16, 0.05), tone('sawtooth', 880, 620, 0.16, 0.05, 0.22));
    },
    whistle() {
      tone('sine', 1900, 500, 0.5, 0.05);
    },
    go() {
      (tone('square', 523, 523, 0.1, 0.09), tone('square', 784, 784, 0.28, 0.09, 0.1));
    },
    tick() {
      tone('square', 392, 392, 0.07, 0.06);
    },
    win() {
      [523, 659, 784, 1047].forEach((f2, i) => tone('triangle', f2, f2, 0.32, 0.13, i * 0.13));
    },
    lose() {
      [392, 330, 262, 196].forEach((f2, i) => tone('triangle', f2, f2 * 0.97, 0.4, 0.13, i * 0.17));
    },
    ui() {
      tone('triangle', 620, 760, 0.05, 0.09);
    },
    no() {
      tone('square', 170, 140, 0.13, 0.07);
    },
    sel(k = 1) {
      (tone('triangle', 340 * k, 420 * k, 0.05, 0.08), burst2(2600, 1800, 0.03, 0.03, 0.01, 'bandpass'));
    },
    move(k = 1) {
      (tone('triangle', 300 * k, 250 * k, 0.06, 0.09), tone('triangle', 380 * k, 330 * k, 0.07, 0.08, 0.07));
    },
    attack(k = 1) {
      (tone('sawtooth', 210 * k, 150 * k, 0.09, 0.07), tone('sawtooth', 250 * k, 170 * k, 0.12, 0.07, 0.08));
    },
    rifle() {
      burst2(4200, 900, 0.07, 0.05);
    },
    gun(k = 1) {
      (tone('triangle', 190 / k, 50, 0.14, 0.11 * k), burst2(3800, 400, 0.16, 0.13 * k));
    },
    rotary() {
      (burst2(3e3, 700, 0.05, 0.06), tone('square', 130, 80, 0.04, 0.03));
    },
    rail() {
      (tone('sawtooth', 1500, 90, 0.32, 0.1), burst2(7e3, 500, 0.35, 0.14));
    },
    rocket() {
      burst2(900, 3600, 0.5, 0.12, 0, 'bandpass');
    },
    cannon(k = 1) {
      (tone('sine', 120, 34, 0.4, 0.3 * k), burst2(2400, 140, 0.45, 0.24 * k));
    },
    claw() {
      (burst2(5200, 1100, 0.12, 0.13, 0, 'bandpass'), tone('square', 240, 90, 0.1, 0.05));
    },
    shell(k = 1) {
      (tone('sine', 88, 30, 0.5, 0.26 * k), burst2(1700, 90, 0.65, 0.26 * k));
    },
    place() {
      (tone('sine', 150, 60, 0.2, 0.2), burst2(1300, 200, 0.3, 0.14));
    },
    done() {
      (tone('triangle', 392, 392, 0.1, 0.11), tone('triangle', 587, 587, 0.2, 0.11, 0.1));
    },
    made() {
      (tone('triangle', 494, 494, 0.07, 0.08), tone('triangle', 659, 659, 0.12, 0.08, 0.08));
    },
    alarm() {
      for (let i = 0; i < 3; i++) tone('square', i % 2 ? 440 : 587, i % 2 ? 440 : 587, 0.12, 0.055, i * 0.15);
    },
    coin() {
      (tone('sine', 880, 900, 0.05, 0.04), tone('sine', 1174, 1174, 0.09, 0.035, 0.05));
    },
    storm() {
      burst2(300, 900, 3.2, 0.2, 0, 'bandpass');
    },
    slug() {
      tone('sine', 60, 1200, 3.1, 0.09);
      for (let i = 0; i < 6; i++) tone('square', 740, 740, 0.06, 0.05, i * 0.5);
    },
    impact() {
      (tone('sine', 70, 18, 2.6, 0.7), burst2(2600, 40, 3, 0.6), burst2(500, 40, 3.6, 0.4, 0.15));
    },
  };
  return {
    unlock,
    ctx: () => ctx,
    play(n, ...a) {
      ctx && !muted && S[n] && S[n](...a);
    },
    get muted() {
      return muted;
    },
    toggle() {
      return ((muted = !muted), master && (master.gain.value = muted ? 0 : 0.8), muted);
    },
  };
}
function createMusic(ctxOf) {
  let on = !0,
    heat = 0,
    want = 0,
    next = 0,
    stepN = 0,
    bus = null,
    ctx = null,
    seed = 9,
    bar = 0,
    line = [0, 0, 7, 0, 3, 0, 5, 0],
    r2 = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    SCALE = [0, 1, 3, 5, 7, 8, 10],
    hz = (n) => 36.71 * 2 ** (n / 12);
  function set3() {
    let c = ctxOf();
    if (!c || bus) return !!bus;
    ((ctx = c), (bus = c.createGain()), (bus.gain.value = 1e-4));
    let cmp = c.createDynamicsCompressor();
    return (
      (cmp.threshold.value = -20),
      bus.connect(cmp),
      cmp.connect(c.destination),
      bus.gain.linearRampToValueAtTime(0.34, c.currentTime + 4),
      (next = c.currentTime + 0.2),
      !0
    );
  }
  function tone(type, f2, t, d, v, cut = 900, det = 0) {
    let o = ctx.createOscillator(),
      g = ctx.createGain(),
      l = ctx.createBiquadFilter();
    ((o.type = type),
      (o.frequency.value = f2),
      (o.detune.value = det),
      (l.type = 'lowpass'),
      l.frequency.setValueAtTime(cut, t),
      l.frequency.exponentialRampToValueAtTime(Math.max(60, cut * 0.3), t + d),
      g.gain.setValueAtTime(1e-4, t),
      g.gain.linearRampToValueAtTime(v, t + Math.min(0.04, d * 0.2)),
      g.gain.exponentialRampToValueAtTime(1e-4, t + d),
      o.connect(l),
      l.connect(g),
      g.connect(bus),
      o.start(t),
      o.stop(t + d + 0.05));
  }
  function iron(f2, t, v, d = 0.5) {
    for (let [k, q] of [
      [1, 1],
      [1.483, 0.6],
      [2.71, 0.4],
      [4.17, 0.2],
    ]) {
      let o = ctx.createOscillator(),
        g = ctx.createGain();
      ((o.type = 'triangle'),
        (o.frequency.value = f2 * k),
        g.gain.setValueAtTime(v * q, t),
        g.gain.exponentialRampToValueAtTime(1e-4, t + d / k ** 0.6),
        o.connect(g),
        g.connect(bus),
        o.start(t),
        o.stop(t + d + 0.1));
    }
  }
  function thud(t, v) {
    let o = ctx.createOscillator(),
      g = ctx.createGain();
    (o.frequency.setValueAtTime(104, t),
      o.frequency.exponentialRampToValueAtTime(34, t + 0.16),
      g.gain.setValueAtTime(v, t),
      g.gain.exponentialRampToValueAtTime(1e-4, t + 0.34),
      o.connect(g),
      g.connect(bus),
      o.start(t),
      o.stop(t + 0.4));
  }
  function pad(t) {
    let root = [0, 0, -2, 1][bar % 4] + 12;
    for (let n of [0, 7, 12, [15, 14, 15, 13][bar % 4]]) {
      let f2 = hz(root + n + (n > 12, 0));
      for (let d of [-7, 6]) {
        let o = ctx.createOscillator(),
          g = ctx.createGain(),
          l = ctx.createBiquadFilter();
        ((o.type = 'sawtooth'),
          (o.frequency.value = f2),
          (o.detune.value = d),
          (l.type = 'lowpass'),
          l.frequency.setValueAtTime(180, t),
          l.frequency.linearRampToValueAtTime(340 + heat * 500, t + 2.4),
          l.frequency.linearRampToValueAtTime(170, t + 5.4),
          g.gain.setValueAtTime(1e-4, t),
          g.gain.linearRampToValueAtTime(0.055, t + 1.6),
          g.gain.linearRampToValueAtTime(1e-4, t + 6.2),
          o.connect(l),
          l.connect(g),
          g.connect(bus),
          o.start(t),
          o.stop(t + 6.3));
      }
    }
  }
  return {
    heat(v) {
      want = Math.min(1, v);
    },
    get on() {
      return on;
    },
    toggle() {
      return ((on = !on), bus && bus.gain.linearRampToValueAtTime(on ? 0.34 : 1e-4, ctx.currentTime + 0.4), on);
    },
    tick() {
      if (!set3() || ctx.state !== 'running') return;
      let S = 60 / 92 / 4;
      for (next < ctx.currentTime - 0.5 && (next = ctx.currentTime + 0.05); next < ctx.currentTime + 0.22;) {
        let t = next,
          i = stepN % 16;
        if (((heat += (want - heat) * 0.02), i === 0 && (bar % 2 === 0 && pad(t), bar % 4 === 3)))
          for (let k = 0; k < 8; k++) r2() < 0.45 && (line[k] = r2() < 0.35 ? 0 : SCALE[Math.floor(r2() * 7)]);
        if (on) {
          let L = line[(stepN >> 1) % 8],
            root = [0, 0, -2, 1][bar % 4];
          (i % 2 === 0 && (heat > 0.16 || i % 8 === 0) && tone('sawtooth', hz(12 + root + L), t, 0.2, 0.1 + 0.07 * heat, 240 + 800 * heat),
            (i === 0 || (i === 10 && heat > 0.3) || (heat > 0.6 && i % 4 === 0)) && thud(t, 0.34 + 0.3 * heat),
            i === 8 && iron(196 * (r2() < 0.5 ? 1 : 0.89), t, 0.032 + 0.03 * heat, 0.9),
            heat > 0.4 && i % 4 === 2 && iron(820 + r2() * 90, t, 0.012 * heat, 0.09),
            i === 13 && r2() < 0.4 && iron(294, t, 0.018, 0.6),
            bar % 8 > 3 && i % 6 === 0 && r2() < 0.5 && tone('triangle', hz(36 + SCALE[Math.floor(r2() * 7)]), t, 1.1, 0.035, 1500));
        }
        ((next += S), stepN++, stepN % 16 === 0 && bar++);
      }
    },
  };
}
