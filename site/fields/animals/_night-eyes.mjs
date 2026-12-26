// A house cat's face at night, drawn hair by hair. The middle between the eyes is [0, 0] and each pupil is 205 to the side.
// Every hair knows how much of the flashlight reaches it and how much of the moon, so putting out the light changes the fur and not only the eyes.
import { TAU, add, clamp, hash, lerp, polar, range, smooth, spread, through, unit } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { skin } from "./parts.mjs";

const both = (half) => [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])], flip = (pts, s) => pts.map(([x, y]) => [x * s, y]);
const HEAD = through(both([[0, -318], [100, -326], [200, -318], [330, -262], [436, -150], [492, -10], [498, 110], [452, 236], [352, 336], [236, 396], [120, 446], [0, 458]]), 5, true);
const EAR = through([[96, -290], [150, -400], [236, -520], [340, -606], [384, -616], [420, -560], [452, -420], [468, -270], [452, -140], [300, -180]], 5, true);
const HOLLOW = through([[190, -300], [238, -420], [312, -520], [366, -552], [396, -500], [416, -390], [416, -270], [330, -230]], 5, true);
const EYE = [[-106, 46], [-74, -26], [-22, -74], [42, -84], [90, -54], [112, -14], [90, 36], [40, 68], [-20, 76], [-70, 68]], RIM = [[-158, 104], [-114, 34], [-82, -40], [-26, -92], [46, -102], [104, -70], [146, -30], [108, 46], [48, 84], [-22, 94], [-86, 88]];
const eye = (pts, s) => through(pts.map(([x, y]) => [s * (205 + x), y]), 6, true);
const inside = (poly, [x, y]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [p, q] = poly[j]; if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };
const bump = (x, y, a, b) => Math.exp(-((x / a) ** 2) - (y / b) ** 2);

/** The coat, from 0 (a black stripe) to 1 (white): lines up the forehead, bars across the cheeks, a pale muzzle and spectacles. */
function coat(X, Y) {
  const x = Math.abs(X); let q = 0.5;
  const a = Math.atan2(x, 150 - Y), brow = clamp((-34 - Y) / 80); q -= 0.62 * brow * clamp(-Math.cos((a * TAU) / 0.205) * 1.6) - 0.1 * brow;
  const b = Math.atan2(Y + 70, x - 90), side = clamp((x - 300) / 60) * clamp((Y + 90) / 60) * clamp((350 - Y) / 60); q -= 0.6 * side * clamp(-Math.cos(((b - 0.02) * TAU) / 0.34) * 1.7);
  const ring = Math.hypot((x - 205) / 158, (Y - 2) / 116); q += 0.42 * Math.exp(-(((ring - 1.08) / 0.2) ** 2));
  q = lerp(q, 0.97, clamp(1.5 * bump(x - 78, Y - 268, 96, 74) + 1.3 * bump(x, Y - 400, 170, 74)));
  return clamp(lerp(q, 0.62, 0.8 * bump(x, Y - 90, 46, 110)));
}
/** How much of the flashlight a hair gets. It is held near the reader's eyes, a little to the left. */
function lamp(X, Y) {
  const x = Math.abs(X), far = Math.hypot((X + 70) / 620, (Y - 10) / (Y < 0 ? 760 : 540)); let l = 1 - smooth(clamp((far - 0.16) / 0.92));
  l += 0.2 * bump(X + 16, Y - 70, 40, 130) + 0.12 * bump(x - 80, Y - 246, 80, 50) - 0.24 * bump(x - 88, Y - 44, 40, 80) - 0.3 * bump(x, Y - 350, 160, 34) - 0.16 * clamp(X / 460);
  return clamp(l);
}
/** And of the moon, high on the left, which only finds the edges. */
const moon = (X, Y) => { const r = Math.hypot(X / 500, (Y - 40) / 395), n = unit([X, Y - 40 || 1]); return clamp(smooth(clamp((r - 0.5) / 0.46)) * clamp(0.18 - 0.7 * n[0] - 0.72 * n[1]) + 0.07 * clamp(1 - r)); };

const LL = 8, MM = 5, QQ = 5; let fur;
/** Some five thousand hairs, combed back from the nose. Those nearer the nose lie on top of those behind them. */
function comb() {
  const rows = [], put = (ring, X, Y, dir, len, wide, q, l, m, i) => {
    const n = [-dir[1], dir[0]], k = spread(i, 5) * 0.16, tip = [X + dir[0] * len + n[0] * k * len, Y + dir[1] * len + n[1] * k * len], mid = [X + dir[0] * len * 0.36 + n[0] * k * len * 0.12, Y + dir[1] * len * 0.36 + n[1] * k * len * 0.12], L = Math.round(clamp(l * (0.86 + 0.34 * hash(i, 7))) * LL), M = Math.round(clamp(m * (0.6 + 0.8 * hash(i, 8)) + 0.3 * m ** 0.4 * spread(i, 10)) * MM), Q = Math.round(clamp(q + 0.13 * spread(i, 9)) * QQ);
    const row = (rows[ring] ??= new Map()), key = Q * 10000 + L * 100 + M; if (!row.has(key)) row.set(key, []); row.get(key).push([[X - n[0] * wide * 0.3, Y - n[1] * wide * 0.3], [mid[0] - n[0] * wide * 0.8, mid[1] - n[1] * wide * 0.8], tip, [mid[0] + n[0] * wide * 0.8, mid[1] + n[1] * wide * 0.8], [X + n[0] * wide * 0.3, Y + n[1] * wide * 0.3]]);
  };
  let i = 0;
  for (let y = -640; y < 470; y += 12.5) for (let x = -500; x < 500; x += 12) {
    i++; const X = x + 9 * spread(i, 1), Y = y + 9 * spread(i, 2), s = Math.sign(X) || 1;
    if (inside(HEAD, [X, Y])) {
      const w = clamp((Math.abs(X) - 170) / 240), v = [X, Y - 176], r = Math.hypot(...v), up = clamp((-50 - Y) / 130); let d = unit(v); d = unit([lerp(d[0], X / 420, up), lerp(d[1] + 0.8 * w, -1 + 0.5 * w, up)]);
      const pad = bump(Math.abs(X) - 78, Y - 268, 90, 60), len = lerp(22 + 40 * smooth(clamp((r - 60) / 380)), 20, pad) * (0.8 + 0.5 * hash(i, 3)); put(2 + Math.max(0, 7 - Math.floor(r / 78)), X, Y, d, len, lerp(3.2, 5.2, clamp(r / 420)), coat(X, Y), lamp(X, Y), moon(X, Y), i);
    } else if (inside(EAR, [Math.abs(X), Y]) && !inside(HOLLOW, [Math.abs(X), Y])) {
      const rim = Math.abs(X) < 300 && Y < -300 ? 0.3 : 0; put(1, X, Y, unit([s * 0.42, -1]), 34 * (0.7 + 0.5 * hash(i, 3)), 3.6, 0.36 + rim, 0.9 * lamp(X, Y) + 0.04, (s < 0 ? 0.8 : 0.5) * clamp(rim * 3), i);
    }
  }
  return rows;
}
/** lit: 1 in the beam of a flashlight, 0 with nothing but the moon. */
export function catFace(g, look, { at = [0, 0], lit = 1, breath = 1, alpha: al = 1 } = {}) {
  fur ??= comb(); const night = shade(look.night, -0.16), silver = mix(look.river, look.bone, 0.44), coats = [mix(look.coal, look.tawny, 0.12), mix(look.coal, look.tawny, 0.55), mix(look.tawny, look.honey, 0.2), mix(look.tawny, look.bone, 0.34), mix(look.tawny, look.bone, 0.66), shade(look.bone, 0.2)];
  const tone = (Q, l, m) => mix(mix(night, silver, (0.3 + 0.34 * Q) * m), mix(mix(night, look.coal, 0.4), ramp(coats, Q), 0.1 + 0.9 * l), lit), dim = (c, l = 1, m = 0.12) => mix(mix(night, mix(c, silver, 0.4), m), mix(night, c, l), lit);
  g.with({ at, alpha: al }, () => {
    for (const s of [-1, 1]) {
      g.poly(flip(EAR, s), { fill: tone(0.4, 0.2, 0.05) }); const deep = [s * 330, -300];
      g.poly(flip(HOLLOW, s), { fill: g.radial(deep, 280, [[0, dim(look.coal, 0.6, 0.03)], [0.6, dim(mix(look.coal, look.carmine, 0.3), 0.7, 0.04)], [1, dim(mix(look.tawny, look.carmine, 0.4), 0.6, 0.1)]]) });
    }
    const paint = (row) => { for (const [key, list] of row) { const Q = Math.floor(key / 10000), L = Math.floor((key % 10000) / 100), M = key % 100; g.poly(list, { fill: tone(Q / QQ, L / LL, M / MM) }); } };
    if (fur[1]) paint(fur[1]);
    for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { // the long pale hairs that guard the ear
      const u = i / 25, a = [lerp(184, 330, u) + 6 * spread(i, 21), lerp(-262, -540, u)], len = lerp(150, 60, u) * (0.75 + 0.5 * hash(i, 22)), e = add(a, unit([1, lerp(-0.55, 0.1, hash(i, 23))]), len); g.poly(skin(through([a, add([(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], [0, -14]), e], 5), (t) => 3.6 * (1 - t) + 0.4).outline.map(([x, y]) => [x * s, y]), { fill: tone(0.9, 0.75 * lamp(a[0] * s, a[1]) + 0.12, s < 0 ? 0.42 : 0.2) }); }
    g.poly(HEAD, { fill: g.radial([-70, 20], 520, [[0, tone(0.45, 0.8, 0.02)], [0.5, tone(0.36, 0.5, 0.04)], [1, tone(0.3, 0.06, 0.08)]]) });
    for (let k = 2; k < fur.length; k++) if (fur[k]) paint(fur[k]);
    // nose and mouth
    const leather = mix(mix(look.carmine, look.tawny, 0.45), look.bone, 0.26), ink = dim(look.edge, 0.95, 0.02);
    g.line([[[0, 246], [0, 286]], ...[-1, 1].map((s) => through([[0, 286], [30 * s, 312], [76 * s, 318], [124 * s, 298]], 7))], { stroke: ink, thick: 5, cap: "round" });
    g.poly(through([[-60, 190], [-34, 176], [0, 182], [34, 176], [60, 190], [54, 214], [26, 238], [0, 250], [-26, 238], [-54, 214]], 6, true), { fill: g.linear([-40, 176], [30, 250], [[0, dim(shade(leather, 0.2), 1, 0.3)], [0.5, dim(leather, 0.95, 0.14)], [1, dim(shade(leather, -0.4), 0.9, 0.06)]]), stroke: ink, thick: 3 });
    for (const s of [-1, 1]) g.poly(through([[16, 214], [30, 206], [48, 208], [50, 218], [36, 222], [26, 230]].map(([x, y]) => [x * s, y]), 5, true), { fill: ink });
    // the eyes: a wide ring of color, and a pupil opened as far as it goes
    for (const s of [-1, 1]) {
      const c = [s * 205, 0], almond = eye(EYE, s), gold = mix(look.honey, look.bone, 0.3), hot = shade(look.bone, 0.5);
      g.poly(eye(RIM, s), { fill: dim(look.edge, 0.9, 0.02) });
      g.with({ clip: almond }, () => {
        g.circle(c, 124, { fill: g.radial(c, 118, [[0.55, dim(mix(look.tawny, look.honey, 0.3), 1, 0.5)], [0.8, dim(look.tawny, 1, 0.42)], [1, dim(shade(look.tawny, -0.35), 1, 0.25)]]) });
        g.line(range(64, (i) => { const a = ((i + 0.4 * spread(i, 31)) / 64) * TAU; return [polar(76, a, c), polar(92 + 20 * hash(i, 32), a, c)]; }), { stroke: dim(shade(look.tawny, -0.3), 1, 0.2), thick: 1.8, alpha: 0.5 });
        g.circle(c, 77, { fill: g.radial([c[0] - 20, -26], 110, [[0, dim(look.edge, 1, 0.05)], [1, shade(look.night, -0.55)]]) });
        g.poly([...through([[-130, 60], [-86, -20], [-24, -62], [42, -70], [96, -40], [130, 6]].map(([x, y]) => [s * (205 + x), y]), 6), [s * 340, -140], [s * 60, -140]], { fill: look.edge, alpha: 0.42 });
      });
      g.line([...almond, almond[0]], { stroke: dim(look.edge, 1, 0), thick: 5 });
      if (lit < 1) g.ellipse([c[0] - 32, -34], 15, 9, { fill: silver, alpha: 0.7 * (1 - lit) }, -0.6);
      if (lit > 0) { // the light that comes back out fills the pupil and nothing else, and spills over the fur
        g.glow(c, 440, look.honey, 0.3 * lit * breath); g.with({ clip: almond }, () => g.circle(c, 78, { fill: g.radial(c, 78, [[0, hot], [0.3, shade(look.bone, 0.3)], [0.62, mix(look.bone, look.honey, 0.4)], [0.88, look.honey], [1, mix(look.honey, look.river, 0.34)]]), alpha: smooth(lit) * breath })); g.glow(c, 210, mix(look.honey, look.bone, 0.4), 0.42 * lit * breath);
      }
    }
    // whiskers, with the dots they grow from
    const roots = (s) => range(11, (i) => { const r = i % 3, k = Math.floor(i / 3); return [s * (58 + k * 27 + r * 5), 250 + r * 21 + k * 3]; });
    g.poly([-1, 1].flatMap((s) => roots(s).map((q) => range(9, (k) => polar(4.4, (k / 9) * TAU, q)))), { fill: dim(look.coal, 1, 0.02), alpha: 0.8 });
    for (const s of [-1, 1]) {
      roots(s).slice(3).forEach((q, i) => { const r = (i + 3) % 3, len = 300 + 150 * hash(i, 41) + (s > 0 ? 20 : 0), a = [-0.22, 0.04, 0.3][r] + 0.07 * spread(i, 42), e = [q[0] + s * len * Math.cos(a), q[1] + len * Math.sin(a) + 40]; hair(q, [(q[0] * 0.55 + e[0] * 0.45), q[1] + len * Math.sin(a) * 0.36 - 18], e, 2.7); });
      for (let i = 0; i < 3; i++) hair([s * (176 + i * 26), -128 + i * 6], [s * (206 + i * 46), -236 + i * 14], [s * (286 + i * 74), -330 + i * 44], 2);
    }
    function hair(a, b, c, w) { const S = skin(through([a, b, c], 12), (t) => w * (1 - t) * Math.min(1, 0.25 + t * 9) + 0.35), side = a[0] < 0; g.poly(S.outline, { fill: g.linear(a, c, [[0, dim(look.bone, 1, side ? 0.5 : 0.28)], [0.45, alpha(dim(look.bone, 0.9, side ? 0.5 : 0.28), 0.85)], [1, alpha(dim(look.bone, 0.7, 0.3), 0.15)]]) }); }
  });
}
