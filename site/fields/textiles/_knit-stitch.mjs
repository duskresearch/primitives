// The knitting on the knit stitch page. Cream loops wait on the left needle, a stitch is made where the needles meet, and the new blue row collects on the right needle.
// The meeting place stays at [0, 0] and the cloth moves past it. T counts moves: 4 to a stitch (in, around, through, off), 40 to the row. From 40 to 44 the needles are drawn out to the sides. undo counts the blue loops pulled out again.
import { TAU, add, clamp, dot, lerp, range, smooth, sub, through } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { R, ball, rod } from "./parts.mjs";
import { strands } from "./_knitting.mjs";
import { ropes } from "./_rope.mjs";

export const W = 48, UP = 35, RN = 8.5, COLS = 10, ROWS = 10, LONG = 520; // one stitch across and up, half a needle, stitches in a row, rows of cream, a needle
const H = 30.1, D = 5.4, TALL = 66, REACH = 40, REST = [22, -35, 20], SL = Math.tan((REST[2] * Math.PI) / 180); // half a loop's height, its depth, how far a loop hangs below its needle, how far the left point sticks out, where the right needle rests
// The ball of yarn. It turns by the length of yarn the stitches take, and its yarn runs off at a tangent. On a phone it lies above the needles, or up and to the side (s.side 1) where the words need the room.
export const SIZE = 92, TURN = 159 / 4 / SIZE, hub = (s, tall) => (tall ? [lerp(78, 168, s.side ?? 0), lerp(-236, -312, s.side ?? 0)] : [226, lerp(-152, -350, s.side ?? 0)]);
/** Where the pin in the ball is: its angle, and the place. */
export const pinAt = (s) => 5.3 - TURN * (Math.min(s.T, 40) - (s.undo ?? 0) * 4), crank = (s, tall) => { const c = hub(s, tall), a = pinAt(s); return [c[0] + SIZE * 0.66 * Math.cos(a), c[1] + SIZE * 0.66 * Math.sin(a)]; };
/** A value that runs through keys [t, list, stop]. It comes to rest at the keys marked stop. */
const keys = (V) => { const n = V.length, m = V.map(([t, v, s], i) => v.map((_, d) => (s || !i || i === n - 1 ? 0 : (V[i + 1][1][d] - V[i - 1][1][d]) / (V[i + 1][0] - V[i - 1][0]))));
  return (t) => { t = clamp(t, V[0][0], V[n - 1][0]); let i = 0; while (i < n - 2 && t > V[i + 1][0]) i++; const [a, A] = V[i], [b, B] = V[i + 1], h = b - a, u = (t - a) / h, u2 = u * u, u3 = u2 * u; return A.map((p, d) => (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * h * m[i][d] + (3 * u2 - 2 * u3) * B[d] + (u3 - u2) * h * m[i + 1][d]); }; };
const lift = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z], mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), rest = [REST[0], REST[1] + SL * REST[0], REST[2]];
// The right needle's point and how it leans, through the four moves. The first stitch of a row has room for a steep needle. Later ones carry the new row along, so the more there is on it the less it tips.
const pose = (inn, wrap, pull) => keys([[0, rest, 1], [0.25, [44, 11, lerp(REST[2], inn[2], 0.6)]], [0.5, [3, 19, lerp(REST[2], inn[2], 0.9)]], [1, inn, 1], [2, wrap, 1], [2.5, [-5, 15, wrap[2] * 0.89]], [2.75, [-8, -15, wrap[2] * 0.8]], [3, pull, 1], [3.5, [2, -35, lerp(REST[2], pull[2], 0.4)]], [4, rest, 1]]);
const FIRST = pose([-62, -54, 49], [-62, -53, 49], [-34, -34, 32]), NEXT = pose([-84, -43, 36], [-84, -42, 36], [-36, -38, 24]), FULL = pose([-92, -38, 31], [-92, -37, 31], [-36, -37, 22]);
const free = (u) => ({ x: (u - 0.5) * W + (Math.abs(u - 0.5) > 0.25 ? 12.8 : 11) * Math.sin(2 * u * TAU), k: (1 - Math.cos(u * TAU)) / 2, z: -D * Math.cos(2 * u * TAU) - 2.6 * Math.sin(u * TAU) }); // a loop from its left foot (u 0) to its right foot (u 1). k is 1 at its head

// A loop is sampled from its left foot to its right foot, with points where it passes behind other yarn or in front of it. Its feet and head lie behind (0), the bottoms of its legs in front of them (1 left, 2 right), the rest of the legs on top (3). Loose yarn that runs behind the cloth lies under all of them (-1).
export const U = [0, 0.05, 0.1, 0.13, 0.165, 0.2, 0.235, 0.275, 0.315, 0.36, 0.4, 0.45, 0.5, 0.55, 0.6, 0.64, 0.685, 0.725, 0.765, 0.8, 0.835, 0.87, 0.9, 0.95, 1];
const LAST = U.length - 1, layerAt = (u) => (u < 0.1 || u > 0.9 || (u > 0.36 && u < 0.64) ? 0 : u < 0.2 ? 1 : u > 0.8 ? 2 : 3);
/** Everything in its place, for s: { T, undo } */
export function work(s, tall) {
  const out = clamp((s.T - 40) / 4), n = clamp(Math.min(s.T, 40) / 4 - (s.undo ?? 0), 0, COLS), gone = smooth(out), bare = out > 0.999, a = Math.min(COLS, Math.floor(n + 1e-6)), t = a < COLS ? (n - a) * 4 * (1 - clamp(out * 3)) : 0, slide = smooth((t - 3.1) / 0.8), p = lerp(a + slide, COLS, gone), lean = (1 - smooth((n - 9.4) / 0.6)) * (1 - gone), late = a > 0;
  const X = (c) => W * (p - c), many = clamp((a - 1) / 5), [tx, ty, deg] = late ? mix3(NEXT(t), FULL(t), many) : FIRST(t), ease = Math.max(1 - t / 0.45, (t - 3.2) / 0.8, 0), tip = [tx + gone * 900, ty - ease * SL * REST[0] * (1 - lean)], ang = ((deg - ease * REST[2] * (1 - lean)) * Math.PI) / 180, d = [Math.cos(ang), Math.sin(ang)], up = [d[1], -d[0]]; // d runs from the point to the knob
  const L = REACH - gone * 800 - 70 * smooth(p - COLS + 1), yL = (x) => -0.1 * lean * x, yR = (x) => tip[1] + (d[1] / d[0]) * (x - tip[0]);
  const open = smooth((t - 0.35) / 0.5) * (1 - smooth((t - 3) / 0.8)), dip = (x) => (late ? Math.max(0, yR(x) - REST[1] - SL * lean * x) * (1 - gone) : 0); // how far the right needle is below the place where it rests
  const drop = (x, r) => { const e = 16 + r * 9, q = Math.sqrt(x * x + e * e) - e; return lean * q * (x > 0 ? SL : 0.1) + dip(x) * 0.92 * smooth((x + 11 * r) / (76 + 22 * r)) + 7 * open * Math.exp(-((x / 38) ** 2)) * Math.exp(-r * 0.35); };
  const away = (x, r) => { const v = -x / W; return -(late ? 32 : 26) * open * Math.exp(-((v - 0.62) ** 2) / 5) * smooth((v - 0.35) / 0.5) * Math.exp(-r * 0.6); };
  /** One loop of row r around x0. hold: 0 free, 1 hanging on a needle whose middle line is y(x) at depth z0, right leg in front, left leg behind. wide: pushed open. slack: its left foot is not pulled out yet. */
  const loop = (x0, u, r, hold, y, z0, wide = 0, slack = 0) => {
    const f = free(u), flat = x0 + (u - 0.5) * W, x = x0 + f.x + away(flat, r) + Math.sign(u - 0.5) * wide * 8 * Math.sin(Math.PI * clamp((f.k - 0.2) / 0.8)) ** 1.3 + (u < 0.5 ? slack * (1 - smooth(f.k * 2.2)) : 0), feet = TALL + r * UP + drop(flat, Math.max(0, r));
    const axis = y(x0 + away(x0, r)), more = (feet - axis + RN + R - 2 * H) * hold, at = feet - 2 * H * f.k - more * smooth((f.k - 0.25) / 0.75); // a loop that is pulled up stretches above its foot
    return [x, at, lerp(f.z, z0 + Math.sin(clamp((u - 0.5) * 8, -1.571, 1.571)) * 9, hold * smooth((axis + RN + 20 - at) / 14)) - (u < 0.5 ? slack * 0.8 * (1 - smooth((f.k - 0.06) * 6)) : 0)];
  };
  const cream = [];
  for (let r = ROWS - 1; r >= 0; r--) {
    const right = (ROWS - 1 - r) % 2 === 1, row = [];
    for (let c = COLS - 1; c >= 0; c--) { const hold = r || c < a ? 0 : smooth((L - X(c) - 4) / 16), over = r || c < a ? 1 : c === a ? smooth(t - 2.6) : 0; for (let k = c === COLS - 1 ? 0 : 1; k <= LAST; k++) row.push([...loop(X(c), U[k], r, hold, yL, 0, !r && c === a ? open : 0), U[k], over]); } if (!right) row.reverse();
    if (cream.length) { const q = cream.at(-1), b = row[0], e = right ? -1 : 1; for (let k = 1; k < 6; k++) { const u = k / 6; cream.push([lerp(q[0], b[0], u) + e * W * 0.3 * Math.sin(u * Math.PI), lerp(q[1], b[1], u), lerp(q[2], b[2], u)]); } }
    cream.push(...row);
  }
  const e = cream.at(-1); cream.push(...through([e.slice(0, 3), lift(e, 14, 3, -1), lift(e, 27, 12, 2), lift(e, 34, 30, 3), lift(e, 35, 52, 3)], 6).slice(1));
  // The blue yarn: its loose end, the loops already made, the one being made, and the way back to the ball
  const C = hub(s, tall), by = [0.05 + (tall ? 0.45 * (s.side ?? 0) : 0), -1], blue = [], made = (c, u) => loop(X(c), u, -1, smooth((X(c) - tip[0] - 4) / 16), yR, 30, 0, c === a - 1 && !bare ? 9 * (1 - smooth(t)) * (1 - gone) : c === a ? (bare ? 22 * (1 - n + a) : lerp(22, 9, slide)) : 0), F = made(Math.min(a, COLS - 1), 1), start = made(0, 1);
  blue.push(...through([lift(start, 40, 190, -36), lift(start, 26, 130, -36), lift(start, 25, 74, -36), lift(start, 15, 26, -34), start], 8)); for (let c = 0; c < a; c++) for (let k = LAST - 1; k >= 0; k--) blue.push([...made(c, U[k]), U[k]]);
  /** From q, setting off along v, to the ball: points at the shares ks of the way, then where it touches the ball, then under its edge. slack: how far it hangs loose. */
  const reel = (q, v, ks, slack = 1) => { const m = [q[0] - C[0], q[1] - C[1]], r = SIZE - 4, far = Math.hypot(...m), th = Math.atan2(m[1], m[0]) + Math.acos(clamp(r / far)), E = [C[0] + r * Math.cos(th), C[1] + r * Math.sin(th)], l = Math.hypot(E[0] - q[0], E[1] - q[1]), e = [-Math.sin(th) * l * 0.9, Math.cos(th) * l * 0.9], w = [lerp(E[0] - q[0], v[0] * l * 1.3, slack), lerp(E[1] - q[1], v[1] * l * 1.3, slack)];
    return [...ks.map((k) => { const k2 = k * k, k3 = k2 * k; return [0, 1].map((i) => (2 * k3 - 3 * k2 + 1) * q[i] + (k3 - 2 * k2 + k) * w[i] + (3 * k2 - 2 * k3) * E[i] + (k3 - k2) * e[i]).concat(q[2] * (1 - smooth((k - 0.2) / 0.5))); }), [...E, 0], [C[0] + (r - 16) * Math.cos(th + 0.42), C[1] + (r - 16) * Math.sin(th + 0.42), 0]]; };
  const Q = [50, -62, -26], thirds = [0.25, 0.5, 0.75];
  const lead = (f) => { const wait = [f, [lerp(f[0], Q[0], 0.3), lerp(f[1], Q[1], 0.28), -28], [lerp(f[0], Q[0], 0.66), lerp(f[1], Q[1], 0.62), -34], Q, ...reel(Q, by, thirds)]; if (!gone) return wait; const q = lift(f, -9, -30, -36), pull = [f, lift(f, -3, -10, -22), lift(f, -6, -20, -34), q, ...reel(q, [0, -1], thirds, 0)]; return wait.map((w, i) => mix3(w, pull[i], gone)); };
  const at = (l, m, z) => [...add(add(tip, d, l), up, m), z], T0 = [...tip, 0];
  if (a === COLS) blue.push(...through(lead(made(a - 1, 0)), 10).slice(1));
  else if (bare) { const f = n - a; if (f > 0.01) for (let k = 1; k <= 16; k++) { const q = made(a, 1 - k / 16); blue.push([lerp(F[0], q[0], f), lerp(F[1], q[1], f), lerp(-9, q[2], smooth(f * 2))]); } blue.push(...through(lead(blue.at(-1).slice(0, 3)), 10).slice(1)); } // the last loop slips back out
  else {
    const curve = (list) => keys(list.map(([j, q]) => [j, q])), wait = () => curve(lead(F).map((q, i) => [i * 3, q])), on = (j, q, v, ks, js) => [[j, q], ...reel(q, v, ks).map((w, i) => [[...js, 21, 24][i], w])]; // 25 points along the yarn, in the shapes it passes through
    const shapes = [[0, wait], [1, wait, 1],
      [1.5, () => curve([[0, F], [3, [14, 26, -32]], [6, at(26, -2, -47)], [7.5, at(14, -12, -44)], [8.5, at(5, -20, -40)], [10, at(-12, -26, -34)], ...on(12, lift(T0, -14, -64, -20), [0.4, -0.9], [0.3, 0.64], [15, 18])])],
      [2, () => curve([[0, F], [3, [16, 28, -30]], [6, at(34, -2, -47)], [7.2, at(27, -13, -40)], [8, at(22, -15.5, -30)], [9, at(19.5, -5, -16)], [10.5, at(17, 10, -15)], ...on(13, at(10, 40, -18), [0.3, -0.95], [0.32, 0.66], [15.5, 18])]), 1],
      [2.5, () => curve([[0, F], [2.5, [20, 42, -16]], [4.5, [8, 34, -20]], [6, at(17, -11, 16)], [8, at(15, 0, 44)], [10, at(13.5, 11, 18)], [11.5, [12, 6, -20]], [13.5, [24, -26, -32]], ...on(15.5, [48, -64, -26], by, [0.33, 0.66], [17.5, 19.3])])],
      [3, () => { const m = range(17, (k) => made(a, 1 - k / 16)), l = lead(m[16]); return (j) => (j <= 16 ? m[j] : l[j - 16]); }, 1]];
    let i = 0; while (i < 5 && t > shapes[Math.min(5, i + 1)][0]) i++;
    if (i === 5) { const f = shapes[5][1](); blue.push(...range(24, (j) => f(j + 1))); }
    else { const near = [i - 1, i, i + 1, i + 2].map((k) => (k < 0 || k > 5 ? null : shapes[k][1]())), t0 = shapes[i][0], h = shapes[i + 1][0] - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u, slope = (k, l, r) => (shapes[k][2] || !l || !r || !k ? [0, 0, 0] : [0, 1, 2].map((z) => (r[z] - l[z]) / (shapes[k + 1][0] - shapes[k - 1][0])));
      blue.push(...range(24, (j) => { const q = near.map((f) => f && f(j + 1)), m0 = slope(i, q[0], q[2]), m1 = slope(i + 1, q[1], q[3]); return [0, 1, 2].map((z) => (2 * u3 - 3 * u2 + 1) * q[1][z] + (u3 - 2 * u2 + u) * h * m0[z] + (3 * u2 - 2 * u3) * q[2][z] + (u3 - u2) * h * m1[z]); })); }
  }
  const pass = t > 0.5 && t < 2.42 ? Math.max(0, dot(sub([0, 19], tip), d)) : 0; // how much of the needle's point is behind the cloth
  return { cream, blue, right: { tip, knob: add(tip, d, LONG), d, up, pass }, left: { tip: [L, yL(L)], knob: [L - LONG, yL(L - LONG)] } };
}

/** A knitting needle: a knob at a, and a point at b that has been sanded round. */
function pin(g, look, a, b, r, { shadow }) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = d[0] > 0 ? [d[1], -d[0]] : [-d[1], d[0]], long = r * 6.4, t = add(b, d, -long), c = look.wood, m = look.madder, up = [-0.5, -0.866]; // n points to the light
  const wide = (u) => r * (1 - smooth(u) ** 1.35 * 0.76) * Math.sqrt(clamp((1 - u) * 14 + 0.004)), side = (k) => range(23, (i) => { const u = i / 22; return add(add(t, d, u * long), n, k * Math.min(r, wide(u))); }), tip = [add(add(t, d, -0.6), n, r), ...side(1), ...side(-1).reverse(), add(add(t, d, -0.6), n, -r)];
  g.with({ at: [shadow * 0.55, shadow * 0.85] }, () => g.poly([add(a, n, r), ...tip, add(a, n, -r)], { fill: look.shadow, alpha: 0.2 }).circle(a, r * 1.9, { fill: look.shadow, alpha: 0.2 }));
  rod(g, look, a, t, r, { ends: false });
  g.poly(tip, { fill: g.linear(add(t, n, r), add(t, n, -r), [[0, shade(c, 0.02)], [0.22, shade(c, 0.24)], [0.5, c], [0.84, shade(c, -0.32)], [1, shade(c, -0.24)]]) }).line([[-0.42, 0.62], [0.12, 0.8], [0.6, 0.5]].map(([k, e]) => range(9, (i) => { const u = (i / 8) * e - 0.02; return add(add(t, d, u * long), n, k * wide(Math.max(0, u))); })), { stroke: shade(c, -0.45), width: 0.8, alpha: 0.42 }).line(tip, { stroke: look.edge, width: 1.2 });
  g.circle(a, r * 1.9, { fill: g.radial(add(a, up, r * 0.4), r * 2.6, [[0, shade(m, 0.36)], [0.45, m], [1, shade(m, -0.45)]], add(a, up, r * 0.8)), stroke: look.edge, width: 1.2 });
}
// ---- Painting. From a little way off, every yarn is cut where it goes under or over another one, and beside the left needle. Each piece lies in one layer, with the needles between them.
const light = (z, dark) => clamp(-0.03 + z * 0.0185, dark, 0.1), deep = (u, cover) => { const k = Math.abs(u - 0.5); return -0.24 * cover * (1 - smooth((k - 0.065) / 0.04)) - 0.16 * smooth((k - 0.3) / 0.13); }; // yarn is darker where it lies behind other yarn
function split(pts, color, dark, near, out) {
  const n = pts.length - 1, len = [0], layer = []; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1], z = (a[2] + b[2]) / 2; len.push(len[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    const u = a[3] === undefined || b[3] === undefined || Math.abs(a[3] - b[3]) > 0.5 ? (z > 1 ? 0.3 : 0) : (a[3] + b[3]) / 2; layer.push(1 + (z < -12 ? -1 : layerAt(u)) + (z > 12 ? 4 : 0) + 16 * (z > 30 ? 3 : z < -30 ? 0 : z > 0 && near((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) ? 2 : 1)); }
  for (let i = 0; i < n;) { let j = i; while (j < n && layer[j] === layer[i]) j++; if (len[j] - len[i] < 9 && (i || j < n)) layer.fill(i && j < n ? Math.max(layer[i - 1], layer[j]) : i ? layer[i - 1] : layer[j], i, j); i = j; }
  for (let i = 0; i < n;) { const k = layer[i]; let j = i; while (j < n && layer[j] === k) j++;
    const lo = i && layer[i - 1] > k ? Math.max(0, i - 2) : i, hi = j < n && layer[j] > k ? Math.min(n, j + 2) : j, P = pts.slice(lo, hi + 1); // a piece runs on a little under the next one
    out[k >> 4].push({ pts: P.map((q) => [q[0], q[1], (k & 15) * 10]), color, start: len[lo], tone: (f) => { const e = Math.min(P.length - 2, Math.floor(f)); const u = P[e][3] === undefined || P[e + 1][3] === undefined ? 0.3 : lerp(P[e][3], P[e + 1][3], f - e); return clamp(light(lerp(P[e][2], P[e + 1][2], f - e), dark) + deep(u, P[e][4] ?? 0), -0.5, 0.1); } }); i = j; }
}
/** The fast painter, asked for fine work whatever the distance. Outlines stop a hair before the end of a piece, so no line shows where two pieces join. */
const short = (l) => { const n = l.length - 1, on = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(0.4, 0.9 / (d || 1)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }; return n < 1 ? l : [on(l[0], l[1]), ...l.slice(1, n), on(l[n], l[n - 1])]; };
export function cloth(g, look, list, o) {
  if (list.length) strands(Object.create(g, { px: { value: Math.min(g.px, R / 12.5) }, line: { value: (p, l) => g.line(l.thick > 2 * R + 0.1 ? p.map(short) : p, l) } }), look, list, { plain: true, soft: false, ...o });
}
/** Close up, the stretches of yarn on the page are drawn round, slice by slice, with the needles at their own depths. */
function round(g, look, list, between) {
  const v = g.env.view, m = R * 3, out = [], on = (p) => p[0] > v[0] - m && p[0] < v[2] + m && p[1] > v[1] - m && p[1] < v[3] + m;
  for (const { pts: P, color, dark } of list) {
    let f = [0, 0, 1], len = 0; const n = P.length, see = P.map(on), run = [0], F = P.map((p, i) => { // the winding turns along the whole yarn, so it stays put when the page moves
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1, k = (f[0] * t[0] + f[1] * t[1] + f[2] * t[2]) / l, q = f.map((e, d) => e - (k * t[d]) / l), w = Math.hypot(...q) || 1; if (i) run.push((len += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]))); return (f = q.map((e) => e / w)); });
    for (let i = 0; i < n - 1; i++) { if (!see[i] && !see[i + 1]) continue; let j = i; while (j < n - 1 && (see[j] || see[j + 1])) j++;
      const part = P.slice(i, j + 1), pts = part.length > 2 ? through(part, 3) : part, at = [0]; for (let k = 1; k < pts.length; k++) at.push(at[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1], pts[k][2] - pts[k - 1][2])); let q = 0;
      out.push({ pts, color, first: F[i], start: run[i], tone: (s) => { if (at[q] > s) q = 0; while (q < at.length - 2 && at[q + 1] < s) q++; return light(pts[q][2], dark); } }); i = j; }
  }
  ropes(g, look, out, { between, many: true });
}
export function paint(g, look, s) {
  const tall = g.env.tall, K = work(s, tall), C = hub(s, tall), { right, left } = K, far = 1200, cast = (l) => l.map((q) => [q[0] + 3.4, q[1] + 5.2]), loose = Math.max(0, K.blue.length - 26);
  g.line([cast(K.cream), cast([...K.blue.slice(0, loose), ...through(K.blue.slice(loose), 5)])], { stroke: look.shadow, thick: R * 2.5, alpha: 0.2, cap: "butt", join: "bevel" });
  const half = (front) => { const c = add(right.tip, right.d, right.pass - (front ? 0.5 : 0)), e = front ? 1 : -1; return [add(c, right.up, far), add(c, right.up, -far), add(add(c, right.up, -far), right.d, e * far), add(add(c, right.up, far), right.d, e * far)]; };
  const needle = (front) => { if (!right.pass) { if (front) pin(g, look, right.knob, right.tip, RN, { shadow: 10 }); } else g.with({ clip: half(front) }, () => pin(g, look, right.knob, right.tip, RN, { shadow: front ? 10 : 5 })); }, bar = () => pin(g, look, left.knob, left.tip, RN, { shadow: 5 });
  const v = g.env.view; if (((v[2] - v[0]) * (v[3] - v[1])) / (W * UP) < 64) round(g, look, [{ pts: K.cream, color: look.wool, dark: -0.3 }, { pts: K.blue, color: look.yarn, dark: -0.24 }], [{ z: -30, draw: () => needle(false) }, { z: 0, draw: bar }, { z: 30, draw: () => needle(true) }]);
  else { const [x, y] = left.tip, m = (left.knob[1] - y) / (left.knob[0] - x), near = (a, b) => a < x + 8 && Math.abs(b - y - m * (a - x)) < 20, parts = [[], [], [], []], layer = (k) => cloth(g, look, parts[k]); split(K.cream, look.wool, -0.3, near, parts); split(K.blue, look.yarn, -0.24, near, parts); layer(0); needle(false); layer(1); bar(); layer(2); needle(true); layer(3); }
  g.circle(add(C, [9, 14]), SIZE, { fill: look.shadow, alpha: 0.2 }); ball(g, look, C, SIZE, { spin: (pinAt(s) - pinAt({ T: 0 })) * 57.296 }); // a pin sticks in the ball and turns with it
  const c = crank(s, tall), m = look.madder; g.circle(add(c, [5, 8]), 9.5, { fill: look.edge, alpha: 0.4 }).circle(c, 10, { fill: g.radial(add(c, [-2.4, -3.2]), 24, [[0, shade(m, 0.36)], [0.45, m], [1, shade(m, -0.45)]], add(c, [-4.8, -6.4])), stroke: look.edge, width: 1.2 }); return K;
}
