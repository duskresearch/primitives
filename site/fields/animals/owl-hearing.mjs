// A barn owl and a mouse in the dark, in one space of three directions, so the page can look at the owl's face and then down on her head.
// 1 unit is 1 cm. A point is [right, away from the reader, up], and the middle of her head is [0, 0, 0]. She faces the reader, so her left is on our right.
// The gap between her ears comes from the two real distances. In life her left ear is the high one and it faces down, her right ear is the low one and it faces up.
import { clamp, hash, lerp, mod, phase, polar, rad, range, spread, through, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { mark, skin } from "./parts.mjs";

const EAR = 2.9, GAP = 8, PACE = 0.42, LOW = -130; // GAP: cm between two rings. PACE: rings each second. LOW: the ground.
const cam = (pitch) => { const c = Math.cos(rad(pitch)), s = Math.sin(rad(pitch)), p = ([x, y, z]) => [x, -z * c - y * s]; return { c, s, p, deep: ([, y, z]) => y * c - z * s }; };
const mouseAt = (s, x = s.mx, z = s.mz) => [x, -Math.sqrt(Math.max(1, s.D * s.D - x * x - z * z)), z];
const gone = (M, side) => Math.hypot(M[0] - EAR * side, M[1], M[2]); // how far the sound goes to reach an ear. side: 1 her left, -1 her right
/** How well each ear hears a sound from height z on a ball of radius D. Turned down, it hears best below. */
const loud = (s, side) => { const el = (Math.asin(clamp(s.mz / s.D, -1, 1)) * 180) / Math.PI, d = el + side * 32 * (1 - s.even); return Math.exp(-((d / 48) ** 2)); };
/** What each ear hears, in words. side: 1 her left, -1 her right. */
const hears = (s, side) => { const M = mouseAt(s), L1 = gone(M, 1), L2 = gone(M, -1), r = loud(s, 1) / loud(s, -1), first = side > 0 === L1 < L2, more = side > 0 === r > 1; return [Math.abs(L2 - L1) < 0.25 ? "same time" : first ? "first" : "later", Math.abs(Math.log(r)) < 0.09 ? "as loud" : more ? "louder" : "quieter"]; };

// ---- The face: a heart, and a shallow dish inside it
const HALF = [[0, 3.5], [1.3, 4.7], [2.9, 4.85], [4.3, 3.7], [4.95, 1.5], [4.7, -1], [3.8, -3.1], [2.2, -4.7], [0, -5.5]];
const RIM = through([...HALF, ...HALF.slice(1, -1).reverse().map(([x, z]) => [-x, z])], 7, true), EYES = [[-1.62, 0.55], [1.62, 0.55]];
const onFace = (v, k) => { const p = ([x, z]) => { const rho = clamp(Math.hypot(x / 4.9, z / 5.2)), y = -3.9 + 0.075 * x * x + 1.4 * v.c * (1 - rho * rho); return v.p([x, y, z]); }; return k ? k.map(p) : p; };

function feather(g, a, ang, len, wide, color, o = {}) {
  const b = polar(len, ang, a), S = skin(range(15, (i) => { const t = i / 14; return [lerp(a[0], b[0], t) - Math.sin(ang) * (o.bend ?? 0) * Math.sin(Math.PI * t), lerp(a[1], b[1], t) + Math.cos(ang) * (o.bend ?? 0) * Math.sin(Math.PI * t)]; }), (t) => wide * (0.42 + 0.58 * Math.min(1, t * 2.4)) * Math.sqrt(Math.min(1, 0.03 + t * 8)) * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (t - 0.78) / 0.225) ** 2)));
  g.poly(S.outline, { fill: color, stroke: o.edge, width: 0.9 });
  if (o.bars) g.line(range(o.bars, (i) => { const t = 0.4 + (i / o.bars) * 0.55; return [S.at(t, -0.92), S.at(t + 0.015, 0), S.at(t, 0.92)]; }), { stroke: o.bar, thick: wide * 0.34, alpha: o.barAlpha, cap: "butt" });
  g.line([S.at(0, 0), S.at(0.95, 0)], { stroke: o.edge, width: 0.7, alpha: 0.5 });
}
/** One wing, from the front. fly: 0 folded along her side, 1 wide open. */
function wing(g, look, v, s, fly, beat) {
  const D = Math.PI / 180, under = mix(look.bone, look.tawny, 0.1), color = mix(mix(look.tawny, look.honey, 0.3), under, phase(fly, 0.1, 0.8)), edge = look.edge, bar = mix(look.tawny, look.coal, 0.25);
  if (v.c < 0.04) return; g.with({ scale: [s, v.c] }, () => {
    const lift = beat * fly, a1 = lerp(76, -30 + lift, fly) * D, a2 = lerp(-84, -22 + lift * 1.3, fly) * D, a3 = lerp(80, -16 + lift * 1.7, fly) * D, S = [lerp(4.4, 5.4, fly), lerp(6.4, 5.2, fly)], E = polar(7.4, a1, S), W = polar(8.8, a2, E), H = polar(lerp(2, 6.4, fly), a3, W);
    const F = (a, ang, len, w) => feather(g, a, ang, len, w, color, { edge, bars: 4, bar, barAlpha: 0.4, bend: 0.8 });
    range(10, (i) => { const u = i / 9; F([lerp(H[0], W[0], u), lerp(H[1], W[1], u)], lerp(lerp(86, -13 + lift * 1.9, fly), lerp(90, 60 + lift * 0.6, fly), u ** 0.92) * D, lerp(21, 17.6, u) - 3 * (i === 0) * fly, 1.75); });
    range(10, (i) => { const u = i / 9; F([lerp(W[0], E[0], u), lerp(W[1], E[1], u)], lerp(90, lerp(64, 86, u), fly) * D, lerp(16.6, 13.4, u), 1.65); });
    const arm = through([H, W, E, S], 7), row = (len, w, n, c) => range(n, (i) => { const u = i / (n - 1), a = arm[Math.round(u * (arm.length - 1))]; feather(g, a, lerp(90, lerp(26, 90, u ** 0.8), fly) * D, len * (0.75 + 0.25 * Math.sin(Math.PI * u)), w, c, { edge: alpha(edge, 0.55) }); });
    row(9.6, 1.35, 17, mix(color, look.bone, 0.25 * fly)); row(5.6, 1.15, 21, mix(color, look.bone, 0.5 * fly));
    const T = (i) => lerp(lerp(1.5, 0.7, fly), lerp(1.9, 3, fly), i / (arm.length - 1)), edges = [[2.4 * g.px, edge], [0, mix(color, look.bone, 0.6 * fly)]];
    for (const [o, c] of edges) arm.slice(1).forEach((q, i) => g.line([arm[i], q], { stroke: c, thick: T(i) + o, cap: "round" }));
    row(2.7, 0.85, 26, mix(color, look.bone, 0.55 * fly));
  });
}
/** Feathers on a rounded back or crown: small pale drops with a dark tip, on the side that shows. */
function speckle(g, look, v, c, r, n, seed) {
  const dark = [], pale = [];
  for (let i = 0; i < n; i++) { const u = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, q = Math.sqrt(1 - u * u), d = [q * Math.cos(a), q * Math.sin(a), u], see = -d[1] * v.c + d[2] * v.s; if (see < 0.34) continue; const p = v.p(d.map((k, j) => c[j] + k * r[j])), l = 0.42 * (0.6 + 0.6 * hash(i, seed)); dark.push(mark([[p[0], p[1] - l], [p[0], p[1] + l]], 0.17, 2)); pale.push(mark([[p[0], p[1] + l * 0.7], [p[0], p[1] + l * 1.5]], 0.13, 2)); }
  g.poly(dark, { fill: look.coal, alpha: 0.55 }).poly(pale, { fill: look.bone, alpha: 0.85 });
}
function blob(g, v, c, r, fill, o) { const m = v.p(c); g.ellipse(m, r[0], Math.hypot(r[2] * v.c, r[1] * v.s), { fill: typeof fill === "function" ? fill(m) : fill, ...o }); return m; }

function owl(g, look, v, s, t) {
  const O = { stroke: look.edge, width: 1.3 }, gold = mix(look.tawny, look.honey, 0.35), gray = mix(gold, look.coal, 0.16), front = clamp(v.c * 1.6), fly = s.fly, white = look.bone, beat = 9 * Math.sin(t * 5.2);
  const shaded = (c, r) => (m) => g.radial([m[0], m[1]], r * 1.25, [[0, shade(c, 0.12)], [0.6, c], [1, shade(c, -0.42)]], [m[0] - r * 0.4, m[1] - r * 0.4]);
  range(7, (i) => { const k = [0, 6, 1, 5, 2, 4, 3][i] - 3, p = v.p([k * 0.75, lerp(11, 5, fly), -20]), q = v.p([k * lerp(1.05, 3.3, fly), lerp(19, 3, fly), lerp(-34, -37, fly) + 0.35 * k * k]); feather(g, p, Math.atan2(q[1] - p[1], q[0] - p[0]), Math.hypot(q[0] - p[0], q[1] - p[1]), 1.5, mix(gold, white, 0.3 + 0.4 * fly), { edge: look.edge, bars: 4, bar: look.coal, barAlpha: 0.35 }); });
  wing(g, look, v, -1, fly, beat); wing(g, look, v, 1, fly, beat);
  const BACK = [[0, 5, -15], [6.9, 9.5, 9.5]]; blob(g, v, ...BACK, shaded(gray, 9), O); speckle(g, look, v, ...BACK, 420, 4);
  if (v.s > 0.3) g.line([-1, 1].map((k) => through([[6.2, 1, -11], [5.4, 7, -9], [2.6, 12, -12], [0.6, 15, -17]].map(([x, y, z]) => v.p([x * k, y, z])), 6)), { stroke: look.edge, width: 1.4, alpha: 0.75 * phase(v.s, 0.3, 0.8) });
  // legs, then the pale breast with its scatter of spots
  if (v.c > 0.02) g.with({ scale: [1, v.c] }, () => {
    for (const k of [-1, 1]) {
      const hip = [2.6 * k, 21], foot = [lerp(2.3, 4.6, fly) * k, lerp(30.2, 36.5, fly)], toe = mix(look.bone, look.tawny, 0.45);
      g.poly(skin(range(6, (i) => [lerp(hip[0], foot[0], i / 5), lerp(hip[1], foot[1], i / 5)]), (u) => lerp(1.9, 0.72, u ** 0.7)).outline, { fill: shade(white, -0.08), ...O });
      for (const q of [-1.1, -0.35, 0.4, 1.15]) { const a = Math.PI / 2 - q * lerp(0.62, 0.95, fly), l = lerp(1.5, 3.1, fly), e = polar(l, a, foot), c = polar(lerp(0.9, 1.7, fly), a + q * 0.5, e); g.line([foot, e], { stroke: look.edge, thick: 0.86, cap: "round" }).line([foot, e], { stroke: toe, thick: 0.64, cap: "round" }).poly(mark([e, [(e[0] + c[0]) / 2 + q * 0.12, (e[1] + c[1]) / 2], c], (u) => 0.27 * (1 - u) + 0.03, 3), { fill: look.edge }); }
    }
    const B = through([[-5.8, 2], [-6.9, 8], [-6.5, 15], [-4.6, 21], [-2.4, 25], [0, 24.4], [2.4, 25], [4.6, 21], [6.5, 15], [6.9, 8], [5.8, 2], [0, -1]], 6, true);
    g.poly(B, { fill: g.linear([-7, 4], [8, 16], [[0, shade(white, 0.3)], [0.5, white], [1, mix(shade(white, -0.3), look.tawny, 0.25)]]), ...O });
    g.with({ clip: B }, () => { g.poly(range(70, (i) => { const x = spread(i, 11) * 6.4, y = 5 + 19 * hash(i, 12), l = 0.24 + 0.16 * hash(i, 13); return mark([[x, y - l], [x, y + l]], 0.16, 2); }), { fill: look.coal, alpha: 0.75 }).ellipse([0, 4.2], 7.4, 4.2, { fill: look.shadow, alpha: 0.35 }); });
  });
  // ---- the head
  const H = [0, 2.4, 0], hr = [5.75, 4.9, 5.7]; blob(g, v, H, hr, shaded(gold, 5.7), { ...O, width: 1.5 }); speckle(g, look, v, H, hr, 300, 9);
  const face = onFace(v), ruff = RIM.map(([x, z], i) => v.p([x * 1.1, -3.2 + 0.075 * x * x, z * 1.1 + 0.05])), n = RIM.length;
  g.poly(ruff, { fill: mix(gold, look.coal, 0.12), stroke: look.edge, width: 1.3 });
  g.poly(range(n, (i) => { const [x, z] = RIM[i], a = face([x * 0.985, z * 0.985]), b = v.p([x * 1.1, -3.2 + 0.075 * x * x, z * 1.1 + 0.05]); return mark([a, b], 0.17, 2); }), { fill: look.coal, alpha: 0.8 });
  const heart = onFace(v, RIM); g.poly(heart, { fill: g.radial(face([-0.8, 1]), 7, [[0, shade(white, 0.45)], [0.55, white], [1, mix(white, look.tawny, 0.42)]]), stroke: look.edge, width: 1.1 });
  if (front > 0.05) g.with({ alpha: clamp(front * 1.4 - 0.1) }, () => {
    const q = (list) => list.map(face);
    g.with({ clip: heart }, () => {
      for (const [ex, ez] of EYES) g.poly(through(q([[ex * 0.35, -1.5], [ex * 0.42, 0.1], [ex * 0.9, 0.3], [ex * 1.1, -0.1], [ex * 0.8, -0.8]]), 5, true), { fill: mix(look.tawny, look.shadow, 0.35), alpha: 0.75 });
      g.line(range(n * 2, (i) => { const [x, z] = RIM[Math.floor(i / 2)], [x2, z2] = RIM[(Math.floor(i / 2) + 1) % n], X = i % 2 ? (x + x2) / 2 : x, Z = i % 2 ? (z + z2) / 2 : z, e = EYES[X < 0 ? 0 : 1], a = 0.42 + 0.2 * hash(i, 3), b = 0.86 + 0.1 * hash(i, 5), at = (k) => face([lerp(e[0], X, k), lerp(e[1], Z, k) + 0.18 * Math.sin(Math.PI * k)]); return [at(a), at((a + b) / 2), at(b)]; }), { stroke: mix(look.tawny, look.shadow, 0.3), width: 0.9, alpha: 0.6 });
    });
    if (s.part > 0) ears(g, look, v, s);
    // the ridge between the eyes, and the bill almost buried in it
    g.poly(through(q([[0, 3.5], [0.42, 2.2], [0.46, 0.6], [0.72, -0.9], [0.55, -1.9], [0, -2.1], [-0.55, -1.9], [-0.72, -0.9], [-0.46, 0.6], [-0.42, 2.2]]), 5, true), { fill: g.linear(face([-0.7, 0]), face([0.7, 0]), [[0, shade(white, 0.6)], [0.5, white], [1, shade(white, -0.24)]]), stroke: look.edge, width: 0.8 });
    g.line([-0.24, 0, 0.24].map((x) => q([[x * 0.6, 2.7], [x, 1], [x * 1.4, -0.9]])), { stroke: look.shadow, width: 0.8, alpha: 0.45 });
    for (const [ex, ez] of EYES) { const m = face([ex, ez]), k = Math.sign(ex); g.with({ at: m, rot: 0.32 * k, scale: [1, v.c] }, () => { g.ellipse([0, 0], 0.78, 0.66, { fill: mix(look.shadow, look.coal, 0.5) }).ellipse([0, 0], 0.64, 0.55, { fill: look.coal, stroke: look.edge, width: 1.2 }); }); g.ellipse([m[0] - 0.2, m[1] - 0.2 * v.c], 0.13, 0.1 * v.c, { fill: look.bone }); }
  });
  const tip = v.p([0, -5.6, -2.5]), root = v.p([0, -4.4, -1.0]); g.poly(through([[root[0] - 0.42, root[1]], [root[0] + 0.42, root[1]], [tip[0] + 0.2, tip[1] - 0.3], tip, [tip[0] - 0.2, tip[1] - 0.3]], 4, true), { fill: g.linear([-0.4, 0], [0.4, 0], [[0, shade(white, 0.3)], [1, mix(white, look.tawny, 0.6)]]), stroke: look.edge, width: 1 });
}
const earSpot = (s, side) => [EAR * side, 0.95 * side * (1 - s.even) - 0.1];
/** The feathers part, and there is a slit with a flap of skin. Hers do not match. */
function ears(g, look, v, s) {
  for (const side of [-1, 1]) {
    const [x, z] = earSpot(s, side), k = s.part, w = 0.72 * k, tilt = side * (1 - s.even), face = onFace(v), slit = (kx, kz) => through([[0, 1.9], [0.75, 1.1], [1, 0], [0.75, -1.1], [0, -1.9], [-0.75, -1.1], [-1, 0], [-0.75, 1.1]].map(([a, b]) => face([x + a * w * kx * (1 - 0.3 * tilt * Math.sign(b)), z + b * kz])), 5, true);
    g.poly(slit(1.45, 1.16), { fill: mix(look.tawny, look.coal, 0.15), stroke: look.edge, width: 1 });
    g.poly(slit(1.05, 0.98), { fill: mix(look.carmine, look.bone, 0.55) }).poly(slit(0.62, 0.72), { fill: look.edge });
    const flap = [[-0.9, 0.95], [0, 1.25], [0.9, 0.95], [0.62, 0.5], [0, 0.35], [-0.62, 0.5]].map(([a, b]) => face([x + a * w, z + (b + 0.25) * (tilt >= 0 ? 1 : -1) * 1.1])); g.with({ alpha: clamp(Math.abs(tilt) * 1.4) }, () => g.poly(through(flap, 5, true), { fill: mix(look.carmine, look.bone, 0.7), stroke: look.edge, width: 1 }));
    g.line(range(9, (i) => { const b = (i / 8 - 0.5) * 3.7, o = Math.sqrt(1 - (b / 2.1) ** 2) * 1.42 * w; return [face([x + side * o, z + b]), face([x + side * (o + 0.5 * k), z + b * 1.12])]; }), { stroke: look.edge, width: 0.9, alpha: 0.7 * k });
  }
}

// ---- The mouse and its stalk, both in the plane that runs across the page. climb: 0 walks along it, 1 goes straight up it.
const LOFT = [[-4.3, 0.3, 1], [-3.7, 1.45, 1.7], [-2, 2.15, 2.25], [0.2, 1.9, 2.15], [1.9, 1.45, 2.35], [3.1, 1.3, 2.5], [4.3, 0.75, 2.2], [5, 0.22, 2]];
function mouse(g, look, v, M, climb, { size = 0.85, dim = 0, alpha: al = 1, t = 0 } = {}) {
  const th = rad(lerp(12, 90, climb)), f = [-Math.cos(th), Math.sin(th)], n = [Math.sin(th), Math.cos(th)], c = (k) => (dim ? mix(k, look.night, dim) : k), fur = c(mix(look.tawny, look.ember, 0.3)), pale = c(mix(look.bone, look.tawny, 0.12)), pink = c(mix(look.carmine, look.bone, 0.62)), O = { stroke: c(look.edge), width: 1.1 };
  const pt = (u, w, h) => v.p([M[0] + (f[0] * u + n[0] * h) * size, M[1] - w * size, M[2] + (f[1] * u + n[1] * h) * size]);
  g.with({ alpha: al }, () => {
    const tail = through(range(8, (i) => pt(-4 - i * 1.15, 0.7 * Math.cos(i * 1.9), 1 * (i ? 0.2 : 1) + 0.75 * Math.sin(i * 1.9) * (i ? 1 : 0))), 5);
    const side = (k) => LOFT.map(([u, r, h]) => { const a = pt(u - 0.05, 0, h), b = pt(u + 0.05, 0, h), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], o = pt(u, 0, h), up = pt(u, 0, h + 1), ac = pt(u, 1, h), R = r * Math.hypot((up[0] - o[0]) * m[0] + (up[1] - o[1]) * m[1], (ac[0] - o[0]) * m[0] + (ac[1] - o[1]) * m[1]); return [o[0] + m[0] * R * k, o[1] + m[1] * R * k]; });
    const body = through([...side(1), ...side(-1).reverse()], 6, true), ear = (w) => { const p = pt(1.9, w, 3.75), r = 1.05 * size; g.circle(p, r, { fill: fur, ...O }).circle([p[0], p[1] + 0.06], r * 0.66, { fill: pink }); };
    g.line([[2.3, -0.9], [-2.2, -1.1]].map(([u, w]) => [pt(u, w, 1.4), pt(u + 0.5, w * 0.6, 0.1)]), { stroke: pink, thick: 0.5 * size });
    g.line(tail, { stroke: c(look.edge), thick: 0.4 * size + 2.2 * g.px, cap: "round" }).line(tail, { stroke: pink, thick: 0.4 * size, cap: "round" }); ear(-1.05);
    g.poly(body, { fill: fur, ...O }); g.with({ clip: body }, () => g.poly(through([[-4.4, -0.6], [-2, 1.1], [1.6, 1.3], [3.4, 1.7], [5.2, 1.7], [5.2, -1], [-4.4, -1.4]].map(([u, h]) => pt(u, 1.2, h)), 5, true), { fill: pale, alpha: clamp(v.c * 1.5) }).poly(mark([[-3, 3.5], [-1.2, 4], [1.2, 3.5]].map(([u, h]) => pt(u, 0.4, h)), 0.22 * size), { fill: c(look.bone), alpha: 0.4 })); ear(1.05);
    const e = pt(3.5, 0.95, 2.9); g.circle(e, 0.36 * size, { fill: c(look.coal) }).circle([e[0] - 0.1, e[1] - 0.12], 0.11 * size, { fill: c(look.bone) }).circle(pt(5, 0, 2.05), 0.28 * size, { fill: pink });
    g.line([[6.3, 1.7, 2.9], [6.5, 1.9, 2], [6.2, 1.7, 1.2], [6.3, -1.7, 2.9]].map((q) => [pt(4.6, 0, 2.1), pt(...q)]), { stroke: c(look.bone), width: 0.8, alpha: 0.6 });
    // the near arm and leg, with three toes closed around the stalk
    const near = [[2.7, 0.9], [-1.8, 1.2]].map(([u, w]) => [u, w, u + 0.6 + 0.2 * Math.sin(t * 3)]), limbs = near.map(([u, w, e]) => [pt(u, w, 1.3), pt(e, w * 0.4, 0)]), show = clamp(v.c * 3);
    if (show > 0) g.with({ alpha: show }, () => { g.line(limbs, { stroke: c(look.edge), thick: 0.5 * size + 2.4 * g.px, cap: "round" }); for (const [, w, e] of near) for (const k of [-1, 0, 1]) g.circle(pt(e + k * 0.36, w * 0.4, -0.26), 0.2 * size, { fill: pink, stroke: c(look.edge), width: 1 }); g.line(limbs, { stroke: pink, thick: 0.5 * size, cap: "round" }); });
  });
}
/** A stalk of wheat through a point: up from the ground, past M, and on for `over` cm to its ear. */
function stalk(g, look, v, M, climb, over, dim, sway = 0) {
  const th = rad(lerp(12, 90, climb)), c = (k) => mix(k, look.night, dim), at = (x, z) => v.p([x, M[1], z]), down = [[M[0], M[2]]], up = [[M[0], M[2]]];
  for (let i = 0; i < 60 && down.at(-1)[1] > LOW; i++) { const a = lerp(th, Math.PI / 2, clamp((i * 1.5) / 12)), [x, z] = down.at(-1), k = i < 10 ? 1.5 : 4; down.push([x + Math.cos(a) * k, z - Math.sin(a) * k]); }
  for (let i = 0; i < 12; i++) { const a = th - (i / 12) * 0.34 * (climb < 0.5 ? 1 : -1) * 0.8 - sway * i * 0.01, [x, z] = up.at(-1); up.push([x - (Math.cos(a) * over) / 12, z + (Math.sin(a) * over) / 12]); }
  const L = [...down.reverse(), ...up.slice(1)].map(([x, z]) => at(x, z)), tip = up.map(([x, z]) => at(x, z)); g.line(L, { stroke: c(look.edge), thick: 0.42 + 2.2 * g.px }).line(L, { stroke: c(mix(look.honey, look.tawny, 0.3)), thick: 0.42 });
  const n = 7, a = tip[6], b = tip[12], d = Math.atan2(b[1] - a[1], b[0] - a[0]), hairs = [], grains = [];
  for (let i = n - 1; i >= 0; i--) for (const s of [-1, 1]) { const q = tip[Math.min(12, 6 + i)], e = polar(1.5, d + s * 0.42, q); grains.push(mark([q, [(q[0] + e[0]) / 2 + Math.cos(d + s * 1.57) * 0.25, (q[1] + e[1]) / 2 + Math.sin(d + s * 1.57) * 0.25], e], 0.42, 6)); hairs.push([e, polar(3.6, d + s * 0.2, e)]); }
  g.line(hairs, { stroke: c(mix(look.honey, look.bone, 0.3)), width: 0.9, alpha: 0.8 });
  // from the top down, so each grain lies over the foot of the one above it
  grains.forEach((p, i) => g.poly(p, { fill: c(shade(look.honey, i % 2 ? -0.14 : 0.08)), stroke: c(look.edge), width: 0.8 }));
}

const NEAR = { mx: -17, mz: -11, D: 34 }, CLOSE = { mx: -12, mz: -7.8, D: 24 }, flood = "night";
export default {
  ask: "How does an owl catch a mouse it can't see?",
  live: true, still: 2.68,
  opening: { pitch: 0, ...NEAR, climb: 1, rings: 1, dish: 0, time: 0, column: 0, part: 0, fans: 0, row: 0, net: 0, cross: 0, fly: 0, even: 0, field: 1, left: 1, right: 1, over: 12, hushL: 0, hushR: 0 },
  frame: [-9, -8, 32, 25], tall: [-10, -9, 31, 34],
  title: { flood, set: { mz: -14, left: 0.6, over: 8.4, hushL: 0.5 }, at: "tl", frame: [-26, -7.3, 35, 21.8], tall: [-21, -19, 30, 47], room: [0, 0, 1, 1] },
  beats: [
    { say: "A mouse climbs a dry stalk of wheat, and it rustles. The night is too dark for the owl to see it. She can hear it.", at: "l", flood, set: { mx: -34, mz: -22, D: 68, pitch: 6, left: 0.45, hushL: 0.36 }, frame: [-46, -13, 64, 54], tall: [-48, -16, 66, 74] },
    { say: "Her face is a dish. Its stiff feathers catch the sound and steer it to two ears hidden behind them.", at: "r", flood, set: { dish: 1, right: 0.3, hushR: 0.38 }, frame: [-5.2, -5.2, 11.9, 9.4], tall: [-6, -7, 12, 14] },
    { say: "Look down on her head. The mouse is to her right, so each sound gets to her right ear first. The red bit is the extra way to the left ear.", at: "r", flood, set: { pitch: 90, climb: 0, time: 1, right: 0, hushR: 0.38 }, frame: [-27, -17.5, 38, 45.5], tall: [-27, -18, 38, 50] },
    { say: "Her left ear hears it less than a ten-thousandth of a second later. That gap tells her how far to the right the mouse is, but not how high. All four of these mice give the same gap.", at: "l", flood, set: { pitch: 8, column: 1, left: 0.5, hushL: 0.36 }, frame: [-26, -23, 37, 46], tall: [-26, -24, 38, 48] },
    { size: "l", say: "Under the feathers,\nher two ears don't match.", at: "tr", room: [0, 0, 0.62, 1], flood, set: { part: 1, rings: 0, right: 0.3 }, frame: [-4.3, -4.1, 10.8, 7.2], tall: [-5, -5, 10, 11] },
    { say: "Her left ear, on your right, sits higher and faces down, so a sound from below is louder in it. Her right ear faces up. The difference tells her how high the mouse is.", at: "r", flood, set: { part: 1, fans: 1, row: 1, right: 0.45, hushR: 0.38 }, frame: [-25, -15, 44, 33], tall: [-23, -19, 36, 42] },
    { say: "Time gives her one line, and loudness gives her another. The mouse is where they cross.", at: "l", flood, set: { ...CLOSE, part: 1, column: 1, row: 1, net: 1, cross: 1, pitch: 14, left: 0.5, hushL: 0.36 }, frame: [-25, -24, 50, 50], tall: [-25, -28, 50, 62] },
    { say: "She turns until the rustle reaches both ears together, and equally loud. Now the mouse is straight ahead, and she drops on it without seeing it.", at: "bl", flood, set: { mx: 0, mz: 0, D: 61, pitch: 38, fly: 1, column: 1, row: 1, cross: 1, field: 0 }, frame: [-41, -17.5, 82, 63], tall: [-28, -22, 56, 66] },
  ],
  play: { say: "Find the one place where both ears hear the same. Then level her ears, and you can find many.", at: "l", buttons: "left", flood, set: { ...CLOSE, fly: 0, field: 1, part: 1, column: 1, row: 1, net: 1, cross: 1, pitch: 10, even: 0, left: 0.15, right: 1, hushL: 0.34 }, frame: [-25, -25, 50, 51], tall: [-25, -30, 50, 64] },
  handles: [{ key: "mx", keys: ["mx", "mz"], ranges: [[-17, 17], [-14, 14]], keeps: true, from: 9, label: ["The mouse, left and right", "The mouse, up and down"], value: (s) => `Her right ear: ${hears(s, -1).join(", ")}. Her left ear: ${hears(s, 1).join(", ")}`, at: (s) => cam(s.pitch).p(mouseAt(s)),
    drag: ([x, y], s) => { const v = cam(s.pitch), mx = clamp(x, -17, 17); let a = -14, b = 14; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; v.p(mouseAt(s, mx, m))[1] > y ? (a = m) : (b = m); } return { mx, mz: (a + b) / 2 }; } }],
  buttons: [{ name: "level", label: "Level her ears", from: 9, lasts: 1.2, set: { even: 1 } }, { name: "own", label: "Give her own ears back", from: 9, lasts: 1.2, set: { even: 0 }, says: "Her ears are uneven again, one higher than the other" }],
  thumb: 0, strip: [2, 3, 5, 7],
  draw(g, s, env) {
    const { look } = env, v = cam(s.pitch), t = env.t ?? 2.68, M = mouseAt(s), m = v.p(M), T = t * PACE, warm = look.honey, teal = mix(look.river, look.bone, 0.42), hot = shade(look.carmine, 0.16);
    g.flood(look.night);
    // ---- the wheat, dim, behind and beside her
    if (s.field > 0) range(17, (i) => { const x0 = -56 + i * 7.4 + 3.4 * spread(i, 2), x = x0 + (x0 < 0 ? -110 : 110) * phase(s.pitch, 14, 62), h = -26 + 13 * hash(i, 3) + (Math.abs(x) < 16 ? -26 : 0); if (Math.abs(x + 34) > 5) stalk(g, look, v, [x, 26 + 14 * hash(i, 6), h - 60 * (1 - s.field) - 60 * (x < -10 ? 1 - s.left : x > 10 ? 1 - s.right : 0)], 1, 22, 0.68 + 0.14 * hash(i, 4), Math.sin(t * 0.7 + i) + spread(i, 8) * 3); });
    // ---- sound, as it passes the plane through her head. It goes behind her, unless we look from above. It fades where the words are.
    const [vx0, , vx1] = env.view, hl = env.tall ? 0 : s.hushL, hr = env.tall ? 0 : s.hushR, still = (k) => alpha(warm, 1 - clamp(k * 12)), ink = g.linear([vx0, 0], [vx1, 0], [[0, still(hl)], [hl, still(hl)], [hl + 0.1, warm], [0.9 - hr, warm], [1 - hr, still(hr)], [1, still(hr)]]);
    const waves = (k) => { if (s.rings * k <= 0.01) return; const h = Math.abs(v.deep(M)), far = 1.75 * s.D; for (let i = 0; i < 26; i++) { const r = (mod(T, 1) + i) * GAP; if (r <= h) continue; const q = Math.sqrt(r * r - h * h); if (q < far) g.circle(m, q, { stroke: ink, width: lerp(2.4, 1.1, q / far), alpha: k * s.rings * 0.8 * (1 - q / far) ** 1.2 * clamp(q / 5) }); } }, above = phase(s.pitch, 40, 78);
    waves(1 - above);
    const E = [-1, 1].map((k) => { const [x, z] = earSpot(s, k); return v.p([x, 0, s.pitch > 60 ? 0 : z]); }), arrive = (k) => Math.exp(-5.5 * mod(T - gone(M, k) / GAP, 1));
    // ---- where each ear hears best: behind her, and a breath of it in front
    const fans = (R, full) => { if (s.fans > 0) [-1, 1].forEach((k, i) => { const a = (k > 0 ? 1 : -1) * Math.PI / 2, h = 1.22 * phase(s.fans, 0.1, 0.7), r = R * phase(s.fans, k > 0 ? 0 : 0.3, k > 0 ? 0.7 : 1), c = k > 0 ? warm : teal; g.wedge(E[i], r, a - h, a + h, { fill: g.radial(E[i], R, [[0, alpha(c, 0.7 * full)], [0.5, alpha(c, 0.32 * full)], [1, alpha(c, 0)]]) }); if (full === 1) g.line(range(15, (j) => { const q = a - h + (j / 14) * 2 * h; return [polar(1.6, q, E[i]), polar(r * 0.92, q, E[i])]; }), { stroke: c, width: 0.9, alpha: 0.4 }); }); };
    fans(25, 1);
    // the post she sits on
    const top = v.p([0, 0, -31.4 - 70 * phase(s.fly, 0, 0.6)]), wood = mix(look.tawny, look.night, 0.42);
    if (v.c > 0.03) { g.rect(-4.6, top[1], 9.2, 130 * v.c, { fill: g.linear([-4.6, 0], [4.6, 0], [[0, shade(wood, 0.16)], [0.45, wood], [1, shade(wood, -0.45)]]), stroke: look.edge, width: 1.3 }); g.line([-2.9, -1, 1.3, 3.2].map((x, i) => range(19, (k) => [x + 0.25 * spread(k, i), top[1] + 1.4 + k * 7 * v.c])), { stroke: look.edge, width: 0.9, alpha: 0.6 }).ellipse(top, 4.6, Math.max(0.5, 4.6 * v.s), { fill: shade(wood, 0.2), stroke: look.edge, width: 1.3 }); }
    owl(g, look, v, s, t);
    fans(9, 0.62); waves(above);
    // ---- the net of directions around her head
    const arcX = (x, k = 1) => { const r = Math.sqrt(s.D * s.D - x * x); return range(81, (i) => { const b = rad(-80 * k + (i / 80) * 160 * k); return v.p([x, -r * Math.cos(b), r * Math.sin(b)]); }); }, arcZ = (z, k = 1) => { const r = Math.sqrt(s.D * s.D - z * z); return range(81, (i) => { const b = rad(-80 * k + (i / 80) * 160 * k); return v.p([r * Math.sin(b), -r * Math.cos(b), z]); }); };
    if (s.net > 0) range(13, (i) => { const u = i - 6, q = s.D * Math.sin(rad(u * 13)), k = phase(s.net, 0.05 * Math.abs(u), 0.5 + 0.08 * Math.abs(u)); if (k > 0.01) g.line([arcX(q, k), arcZ(q, k)], { stroke: look.bone, width: 0.9, alpha: 0.36 * Math.min(1, k * 2) }); });
    if (s.dish > 0) { // her mouse's rings spread and fade. In the dish they are turned around: they close on each ear, louder and louder
      const f = onFace(v), on = phase(s.dish, 0.35, 0.95), arcs = 6, step = 0.66;
      g.with({ clip: onFace(v, RIM) }, () => { for (const [i, k] of [-1, 1].entries()) for (let n = 0; n < arcs; n++) { const [ex, ez] = earSpot(s, k), r = 0.34 + (n + 1 - mod(t * 0.62, 1)) * step, far = r / (arcs * step), a = lerp(1.35, 2.05, clamp(far * 1.5)), mid = k > 0 ? 0 : Math.PI, K = clamp((arcs + 1) * on - (arcs - n)); if (K <= 0) continue;
        g.line(range(29, (q) => { const b = mid + lerp(-a, a, q / 28); return f([ex + r * Math.cos(b), ez + 1.25 * r * Math.sin(b)]); }), { stroke: mix(look.ember, look.honey, clamp(far * 1.2)), width: lerp(6, 1.8, clamp(far * 1.15)), alpha: K * lerp(1, 0.3, far ** 0.8) * clamp((1.06 - far) * 5), cap: "round" }); } });
    }
    // ---- which ear is first, and by how much
    const L1 = gone(M, 1), L2 = gone(M, -1), way = (e, u) => [lerp(m[0], e[0], u), lerp(m[1], e[1], u)];
    if (s.time > 0) {
      const first = L1 < L2 ? 1 : 0, lag = Math.min(L1, L2) / Math.max(L1, L2), far = E[1 - first], a = phase(s.time, 0.6, 0.9), z = phase(s.time, 0.85, 1); g.line([[m, way(E[first], a)], [m, way(far, a * lag)]], { stroke: look.bone, width: 1.6, alpha: 0.85 * a });
      if (z > 0) g.line([way(far, lag), way(far, lerp(lag, 1, z))], { stroke: look.edge, thick: 1.15, cap: "round" }).line([way(far, lag), way(far, lerp(lag, 1, z))], { stroke: hot, thick: 0.8, cap: "round" });
    }
    const show = clamp(Math.max(s.time, s.fans, s.part * 0.9)); if (s.dish > 0) E.forEach((e) => g.glow(e, 2.6, look.honey, 0.42 * phase(s.dish, 0.4, 1))); // the ears light up as each ring arrives, wider when it is louder
    if (show > 0.02 && s.rings > 0) [-1, 1].forEach((k, i) => { const l = lerp(0.6, loud(s, k), Math.max(s.fans, s.row)), a = arrive(k); g.glow(E[i], (1.4 + 4.6 * l) * (0.55 + 0.45 * a), warm, show * s.rings * (0.25 + 0.75 * a) * (0.35 + 0.65 * l)); const top = phase(v.s, 0.86, 1); if (top > 0) g.circle(E[i], 0.7 * top, { fill: mix(look.edge, look.bone, a), stroke: look.bone, width: 1.8 }); });
    if (s.time > 0.5) g.label("right ear", [-7.6, 0.4], { size: 17, serif: true, anchor: "end", color: look.bone, alpha: phase(s.time, 0.7, 1) }).label("left ear", [7.6, 0.4], { size: 17, serif: true, anchor: "start", color: look.bone, alpha: phase(s.time, 0.7, 1) });
    // ---- the mouse, its stalk, and the two lines that find it
    stalk(g, look, v, M, s.climb, lerp(lerp(s.over, 7, s.fly), Math.max(s.over, 30 - M[2]), s.column * s.climb * (1 - s.net) * (1 - s.fly)), 0.12, Math.sin(t * 1.4) * 0.6);
    if (s.row > 0) range(5, (i) => { const u = i - 2, e = s.even, z = clamp(M[2] + u * 6.5 * e, -30, 30); if (u && e < 0.02) return; g.line(arcZ(z, phase(s.row, 0.25, 1) * lerp(1, 0.3, s.fly)), { stroke: look.ember, width: lerp(4, 1.8, e), alpha: u ? 0.42 * e : 1 - 0.58 * e, dash: e > 0.5 ? [0.8, 0.8] : undefined }); });
    if (s.column > 0) g.line(arcX(M[0], phase(s.column, 0.25, 1) * lerp(1, 0.22, s.fly)), { stroke: teal, width: 4, alpha: 1 - 0.35 * s.fly });
    const ghosts = s.column * (1 - s.net) * (1 - s.fly) * (1 - s.row); if (ghosts > 0) [21, 10.5, 0].forEach((z, i) => { const k = phase(ghosts, 0.35 + 0.15 * (2 - i), 0.7 + 0.15 * (2 - i)); if (k > 0) mouse(g, look, v, mouseAt(s, M[0], lerp(M[2], z, k)), s.climb, { dim: 0.45 }); });
    mouse(g, look, v, M, s.climb, { t });
    if (s.cross > 0) { const k = phase(s.cross, 0.6, 1); g.circle(m, lerp(16, 5.4, k), { stroke: hot, width: 3, alpha: k * (1 - 0.6 * s.even) }); }
    if (env.hands) { // the two things she compares, in words
      const size = env.tall ? 16 : 21, say = (k) => hears(s, k).join("\n");
      g.label(say(-1), [-6.8, -5.4], { size, anchor: "end", color: look.bone, serif: true, halo: look.night }).label(say(1), [6.8, -5.4], { size, anchor: "start", color: look.bone, serif: true, halo: look.night });
    }
  },
  notes: {
    answer: "By sound alone. A noise from the left reaches a barn owl's left ear a tiny moment sooner, which tells her how far to turn. Her ears also sit at different heights, one facing down and one facing up, so a noise from below is louder in one of them. Together that marks one exact spot.",
    meet: [
      ["In a dark room", "In the 1950s Roger Payne let a barn owl hunt in a room with no light at all. It still caught mice, and it also struck a wad of paper pulled through dry leaves."],
      ["Your own ears", "You use the same time gap to tell left from right. Up and down is harder for you, and you do it by how the folds of your ears change a sound."],
      ["Quiet wings", "The front edge of a barn owl's wing has a comb and the back edge has a fringe. They hush the air, so she can listen while she flies."],
      ["The skull", "In a few other owls, such as the boreal owl, the skull itself is lopsided. In a barn owl the skull is even, and only the soft parts are uneven."],
    ],
    number: ["0.0001 s", "How much sooner a sound from 40 degrees to one side reaches a barn owl's nearer ear."],
    wrong: ["Owls hunt at night by eyesight alone.", "A barn owl sees well in dim light, but it can strike a mouse in a completely dark room if the mouse makes a noise."],
    about: { name: "Sound localization in owls", wiki: "https://en.wikipedia.org/wiki/Sound_localization_in_owls" }, see: ["animals/echolocation", "music/sound-wave", "cartography/triangulation"],
  },
};
