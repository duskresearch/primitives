// How does a snake move without legs?  It pushes against whatever stands beside it. Here that is the letters: it goes behind one, over the next, and each gives way a little as it passes.
import look from "@fields/animals/look.mjs"; import { skin, snake } from "@fields/animals/parts.mjs"; import { alpha, mix, shade } from "@engine/color.mjs"; import { TAU, clamp, hash, lerp, part, phase, range, smooth, through } from "@engine/math.mjs";
import { shape } from "../type.mjs"; import * as zipper from "./zipper.mjs";
export { look }; export const still = 0.4;
const near = new Map();
/** The way it takes through the lines, as points an even step apart: along each line and back along the next, and at last straight along the foot of the page. */
function track(S) {
  const key = S.tall + "|" + S.H + "|" + Math.round(S.W); if (near.has(key)) return near.get(key); near.clear();
  const L = S.letters("snake"), rows = [...new Set(L.map((l) => l.row))].map((r) => { const q = L.filter((l) => l.row === r); return { a: q[0].x, b: q.at(-1).x + q.at(-1).w, y: q[0].y - q[0].s * 0.2, s: q[0].s }; }), s = rows[0].s, amp = s * 0.27, wave = s * (S.tall ? 1.35 : 1.3), P = [], n = rows.length;
  let dir = 1; const from = S.x0 - s * 1.2, foot = S.y1 - s * (S.tall ? 0.24 : 0.13);
  for (let r = 0; r < n; r++) { const R = rows[r], a = r === 0 ? from : dir > 0 ? R.a + s * 0.1 : Math.min(S.x1 - s * 0.62, R.b), b = dir > 0 ? Math.min(S.x1 - s * 0.62, Math.max(R.b, rows[r + 1]?.b ?? 0)) : rows[r + 1].a + s * 0.1, m = Math.max(2, Math.round(Math.abs(b - a) / 7)); for (let i = 0; i <= m; i++) { const x = lerp(a, b, i / m), edge = Math.min(1, (i * 7) / (s * 0.5), ((m - i) * 7) / (s * 0.5)); P.push([x, R.y + amp * smooth(r === 0 && x < R.a ? 1 : edge) * Math.sin(((x - R.a) / wave) * TAU + r * 1.9 + (r === 1 ? 0.6 : 0))]); }
    const next = r < n - 1 ? rows[r + 1].y : foot, h = (next - R.y) / 2; for (let i = 1; i < 26; i++) { const q = (i / 26) * Math.PI; P.push([b + dir * Math.min(h * 0.82, S.x1 - b - s * 0.2) * Math.sin(q) + (S.tall && r === n - 1 ? s * 0.42 * (1 - Math.cos(q)) : 0), R.y + h - h * Math.cos(q)]); // on a phone it keeps right of the caption
    } dir = -dir; }
  // the last stretch is straight: the line under the question
  const x0 = P.at(-1)[0], x1 = dir > 0 ? S.x1 - s * 0.2 : S.tall ? S.x0 + s * 0.2 : S.cx - 150; // on a wide page it stops short of the caption
  for (let i = 1; i <= 160; i++) P.push([lerp(x0, x1, i / 160), foot]);
  const even = [P[0]], step = s * 0.0166; let left = step; for (let i = 1; i < P.length; i++) { let a = P[i - 1]; const b = P[i]; let d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (d >= left) { a = [a[0] + ((b[0] - a[0]) * left) / d, a[1] + ((b[1] - a[1]) * left) / d]; even.push(a); d -= left; left = step; } left -= d; }
  const mid = Math.floor((n - 1) / 2), my = rows[mid].y, start = even.reduce((q, v, i) => (Math.abs(v[1] - my) < s * 0.3 && i > q ? i : q), 0), out = { P: even, step, s, start: start - Math.round((s * 0.3) / step), end: even.length }, last = even.at(-1), more = Math.ceil((last[0] - S.x0 + s * 0.4 + (LONG * s) / 24) / step); for (let i = 1; i <= more; i++) even.push([last[0] - i * step, last[1]]); near.set(key, out); return out;
}
const WIDE = 2.5, LONG = 112;
/** Corn snake, head and all, along a line of points in centimeters, 0.4 apart, nose first. */
export function corn(g, spine, tongue) {
  const color = mix(look.tawny, look.ember, 0.42), step = 0.4, dark = mix(color, look.coal, 0.66), pale = mix(color, look.bone, 0.5), H = through(spine.slice(0, 37), 2), n = H.length - 1, long = 36 * step, w = (c) => (c < 2.2 ? 1.55 * Math.sqrt(1 - (1 - c / 2.2) ** 2) : c < 7.4 ? lerp(1.55, 2.78, smooth((c - 1.6) / 5.4)) : lerp(2.78, 1.84, smooth((c - 8.6) / 5.6)));
  if (tongue > 0) { const [a, b] = [H[0], H[2]], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, u = [(a[0] - b[0]) / d, (a[1] - b[1]) / d], q = (l, k) => [a[0] + u[0] * l - u[1] * k, a[1] + u[1] * l + u[0] * k], T = 3.4 * tongue; g.line([[q(-0.3, 0), q(T, 0)], through([q(T, 0), q(T * 1.25, 0.3), q(T * 1.5, 0.95 * tongue)], 5), through([q(T, 0), q(T * 1.25, -0.3), q(T * 1.5, -0.95 * tongue)], 5)], { stroke: look.carmine, thick: 0.3, cap: "round" }); }
  const S = snake(g, look, spine.slice(12), { wide: WIDE, marks: 23, color }), D = skin(H, (t) => w(t * long)), at = (c, k) => D.at(c / long, k), n1 = S.spine.length - 1, [e, f] = [S.spine[n1], S.spine[n1 - 4]], end = [S.left[n1], [e[0] + (e[0] - f[0]) * 1.1, e[1] + (e[1] - f[1]) * 1.1], S.right[n1]]; g.poly(end, { fill: color }).line(end, { stroke: look.edge, width: 1.4 });
  g.poly(D.outline, { fill: color }); const side = (q, a = 0, b = long) => range(40, (i) => at(lerp(a, b, i / 39), q)); for (const q of [-1, 1]) g.poly([...side(q * 0.7), ...side(q * 0.99).reverse()], { fill: pale, alpha: 0.6 });
  g.poly([at(3.2, 0), at(5.2, 0.42), at(8, 0.56), at(12.6, 0.62), at(12.2, 0.2), at(8.4, 0.12), at(7.4, 0), at(8.4, -0.12), at(12.2, -0.2), at(12.6, -0.62), at(8, -0.56), at(5.2, -0.42)], { fill: dark }).line([side(0.5, 1.2, 3.4), side(-0.5, 1.2, 3.4), [at(3.4, 0.5), at(3.4, -0.5)]], { stroke: dark, width: 0.8, alpha: 0.6 });
  for (const q of [-1, 1]) { g.poly([at(3.4, q * 0.8), at(4.6, q * 0.95), at(8.6, q * 0.96), at(8.4, q * 0.8), at(4.8, q * 0.66)], { fill: dark }).line([H[0], ...side(q)], { stroke: look.edge, width: 1.5 }).circle(at(3.9, q * 0.74), 0.5, { fill: look.ember, stroke: look.edge, width: 1 }).circle(at(3.9, q * 0.76), 0.27, { fill: look.coal }).circle(at(0.8, q * 0.5), 0.12, { fill: look.coal }); }
  g.line(range(60, (i) => S.at(0.06 + (i / 59) * 0.8, -0.42)), { stroke: look.bone, thick: 0.34, alpha: 0.35 });
}
export function sand(S) { S.fill(look.ground); const g = S.g(look), u = S.tall ? 0.55 : 1, sets = [[], [], []]; for (let i = 0; i < 900; i++) { const p = [S.x0 + hash(i, 1) * S.W, S.y0 + hash(i, 2) * (S.y1 - S.y0)], r = (0.9 + 2.3 * hash(i, 3) ** 3) * u; sets[i % 5 === 0 ? 1 : i % 41 === 0 ? 2 : 0].push(range(6, (k) => [p[0] + r * (i % 41 ? 1 : 3) * Math.cos(k * 1.047 + i), p[1] + r * (i % 41 ? 1 : 2.4) * Math.sin(k * 1.047 + i)])); } g.poly(sets[0], { fill: shade(look.ground, -0.3), alpha: 0.5 }).poly(sets[1], { fill: shade(look.ground, 0.5), alpha: 0.8 }).poly(sets[2], { fill: mix(look.tawny, look.bone, 0.35), stroke: look.edge, width: 0.7 }); }
/** How far along its way the nose is, in steps. While its question is on the page it creeps on by itself, up to a point. */
let crawl = 0; export const live = true;
const nose = (S, a, T) => lerp(T.start, T.end - 1 - 42, smooth(clamp(a / 0.92)) * 0.5 + clamp(a / 0.92) * 0.5) + crawl;
const creep = (S, on) => { if (!S.calm) crawl += ((on ? 42 : 0) - crawl) * (1 - Math.exp(-(S.dt ?? 0.016) / (on ? 7 : 0.25))); };
export function body(S, T, at) { const K = T.s / 24, n = Math.round(LONG / 0.4), out = []; for (let i = 0; i <= n; i++) { const q = clamp(at - i * ((0.4 * K) / T.step), -400, T.P.length - 1.001), j = Math.floor(q); if (q < 0) { out.push([T.P[0][0] + q * T.step, T.P[0][1]]); continue; } const a = T.P[j], b = T.P[j + 1], u = q - j; out.push([(a[0] + (b[0] - a[0]) * u) , (a[1] + (b[1] - a[1]) * u)]); } return { K, spine: out }; }
/** Letters move over where the body lies against them. */
const pressed = (S, T, at) => { const tail = at - (LONG * T.s) / 24 / T.step; return S.letters("snake").map((l) => { const mx = l.x + l.w / 2, my = l.y - l.s * 0.2; let d = 1e9, j = 0; for (let i = 0; i < T.end; i += 3) { const e = Math.hypot(T.P[i][0] - mx, T.P[i][1] - my); if (e < d) { d = e; j = i; } } const on = smooth((at - j) / 16 + 0.5) * smooth((j - tail) / 30), p = T.P[j], q = T.P[Math.min(T.P.length - 1, j + 1)], v = Math.sign(my - p[1]) || 1, lean = Math.atan2(q[1] - p[1], Math.abs(q[0] - p[0]) + 1e-6); return { ...l, y: l.y + v * on * l.s * 0.035 * (1 - clamp(d / (l.s * 0.4)) * 0.4), rot: on * lean * 5.5, on }; }); };
export function draw(S, a, { words = true, act = true } = {}) {
  if (act && words) creep(S, true); else if (!words) creep(S, false);
  const T = track(S); paint(S, T, nose(S, a, T), words);
}
/** The sand with the snake on it, its nose at `at`. ink: how much is still to be seen of the letters and the track */
function paint(S, T, at, words = true, ink = 1) {
  const g = S.g(look), { K, spine } = body(S, T, at), L = words && ink > 0 ? pressed(S, T, at) : [], under = L.filter((l) => (l.i + l.row) % 3 === 1), over = L.filter((l) => (l.i + l.row) % 3 !== 1), tail = Math.max(1, Math.round(at - (LONG * K) / T.step)), c = S.ctx;
  sand(S); if (tail > 3 && ink > 0) { const gone = T.P.slice(0, tail); g.line(gone.map(([x, y]) => [x + 3, y + 4]), { stroke: mix(look.ground, shade(look.ground, 0.4), ink), thick: 3.5 * K, cap: "round" }).line(gone, { stroke: mix(look.ground, shade(look.ground, -0.14), ink), thick: 3.3 * K, cap: "round" }); }
  const cast = (l, d, o) => { c.save(); c.translate(d, d * 1.25); S.ink(shape(l), alpha(look.shadow, o * ink)); c.restore(); }, letters = alpha(look.ink, ink), u = T.s / 252;
  cast(L, 5 * u, 0.2); S.ink(shape(under), letters);
  const shadow = skin(spine, (t) => WIDE * K * (t < 0.12 ? 0.95 : 1 - 0.85 * smooth((t - 0.62) / 0.38))).outline; g.poly(shadow.map(([x, y]) => [x + 9 * u, y + 12 * u]), { fill: look.shadow, alpha: 0.34 }).poly(shadow.map(([x, y]) => [x + 4 * u, y + 6 * u]), { fill: look.shadow, alpha: 0.24 });
  const cm = spine.map(([x, y]) => [x / K, y / K]); g.with({ scale: K }, () => corn(g, cm, S.calm ? 1 : clamp(Math.sin(S.t * 2.2) * 3 - 1.4)));
  const flat = new Path2D(); shadow.forEach(([x, y], i) => (i ? flat.lineTo(x, y) : flat.moveTo(x, y))); flat.closePath(); S.in(flat, () => { for (const [d, o] of [[4, 0.16], [8, 0.14], [12, 0.1]]) cast(over, d * u, o); });
  S.ink(shape(over), letters);
}
const inside = (S) => { draw(S, 0, { words: false }); };
/** From the zipper: the slider runs back, the page comes open along its teeth, and what was inside slides out. */
export function enter(S, b) {
  const z = zipper.lie(S), s = lerp(z.to, z.from - 260 / z.k, phase(b, 0, 0.5)), lift = S.H * 0.62 * phase(b, 0.42, 1) ** 1.5; zipper.show(inside); creep(S, false); if (lift > 0) draw(S, 0, { act: false }); zipper.paint(S, s, { tab: 1 - phase(b, 0, 0.08), lift });
}
/** To the books: it goes its way, off the page, and the sand closes over what was written in it. */
export function leave(S, b) { creep(S, b < 0.4); const T = track(S), u = part(b, 0, 0.56); paint(S, T, lerp(nose(S, 1, T), T.P.length - 2, lerp(u, smooth(u), 0.6)), true, 1 - phase(b, 0.24, 0.5)); }
