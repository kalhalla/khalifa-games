// EXACT MATHS. Browsers may round sin, cos, atan2, hypot and powers differently, and one different last digit is enough
// to make a replay wander off. Adding, multiplying, dividing and square roots are the same everywhere, so the rules use
// these versions, built from nothing else. Drawing still uses the ordinary ones.
var XM = (() => {
  let P = 3.141592653589793, sq = Math.sqrt, fl = Math.floor,
    // sine for |x| <= pi/4, cosine for the same
    s0 = (x) => { let z = x * x; return x * (1 + z * (-0.16666666666666666 + z * (0.008333333333333333 + z * (-0.0001984126984126984 + z * (0.0000027557319223985893 + z * -2.505210838544172e-8))))); },
    c0 = (x) => { let z = x * x; return 1 + z * (-0.5 + z * (0.041666666666666664 + z * (-0.001388888888888889 + z * (0.0000248015873015873 + z * (-2.755731922398589e-7 + z * 2.08767569878681e-9))))); },
    sin = (x) => { let k = fl(x / (P / 2) + 0.5), r = x - k * (P / 2), q = ((k % 4) + 4) % 4; return q === 0 ? s0(r) : q === 1 ? c0(r) : q === 2 ? -s0(r) : -c0(r); },
    cos = (x) => { let k = fl(x / (P / 2) + 0.5), r = x - k * (P / 2), q = ((k % 4) + 4) % 4; return q === 0 ? c0(r) : q === 1 ? -s0(r) : q === 2 ? -c0(r) : s0(r); },
    // halve the angle twice, then a short series
    at = (t) => { t = t / (1 + sq(1 + t * t)); t = t / (1 + sq(1 + t * t)); let z = t * t; return 4 * t * (1 + z * (-1 / 3 + z * (1 / 5 + z * (-1 / 7 + z * (1 / 9 + z * (-1 / 11 + z * (1 / 13 - z / 15))))))); },
    atan2 = (y, x) => {
      if (x === 0 && y === 0) return 0;
      let a = Math.abs(x), b = Math.abs(y), r = b <= a ? at(b / a) : P / 2 - at(a / b);
      if (x < 0) r = P - r;
      return y < 0 ? -r : r;
    };
  return { sin, cos, atan2, hypot: (x, y) => sq(x * x + y * y) };
})();
