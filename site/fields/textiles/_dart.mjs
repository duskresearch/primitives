// Drawings for the dart page: a square of cloth that is folded, never stretched, seen from above and to one side.
import { TAU, add, clamp, hash, lerp, phase, rad, range, smooth, sub, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { FORM, dusk, form, long, needle, stitch, yarn } from "./parts.mjs";

export const HALF = 150, WEDGE = 56; // half the side of the cloth, and the wedge that is marked on it, in degrees
const BALL = 128, PITCH = 7.5, LIGHT = (() => { const v = [-0.55, -0.42, 0.95], l = Math.hypot(...v); return v.map((x) => x / l); })();
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit3 = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, mix3 = (a, ka, b, kb) => a.map((x, i) => x * ka + b[i] * kb);
const reach = (a) => HALF / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); // from the middle of the square to its edge
const memo = (f, n = 60) => { const m = new Map(); return (...k) => { const key = k.join(); if (!m.has(key)) { if (m.size > n) m.clear(); m.set(key, f(...k)); } return m.get(key); }; };
/** Turn a point in space into a point on the page. x right, y away from us, z up. */
export const view = (yaw, down = 32) => { const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), C = Math.cos(rad(down)), S = Math.sin(rad(down)); // down: how far down we look, in degrees
  const spin = ([x, y, z]) => [x * c - y * s, x * s + y * c, z]; return { C, S, spin, to: (p) => { const [x, y, z] = spin(p); return [x, -(z * C + y * S)]; }, far: (p) => { const q = spin(p); return q[1] * C - q[2] * S; }, eye: [0, -C, S] }; };

/** Where a point of the flat cloth goes. r: from the middle. a: angle from the seam. A wedge of w radians has been folded out, so what is left of every circle must close up again: that makes a cone. */
export function peak(w, lay, ball) {
  const k = 1 - w / TAU, sin = k, cos = Math.sqrt(Math.max(0, 1 - k * k)), top = lerp(HALF * Math.SQRT2 * cos, BALL * 2, ball);
  if (lay > 0.001) { const Re = BALL / lay; return { top, at: (r, a) => { const th = r / Re, q = Re + ripple(Math.round(r * 2) / 2, Math.round(lay * 50) / 50) * wave(a); return [q * Math.sin(th) * Math.sin(a), -q * Math.sin(th) * Math.cos(a), top - Re + q * Math.cos(th)]; } }; }
  return { top, k, sin, cos, at: (r, a) => { const f = (a - w / 2) / k; return [r * sin * Math.sin(f), -r * sin * Math.cos(f), top - r * cos]; }, d: [0, -sin, -cos], n: [0, -cos, sin], t: [1, 0, 0] };
}
// On the ball a circle of cloth is longer than the ball is around. The extra length has to go into ripples: find how high they must be.
const wave = (a) => (1 - Math.cos(9 * a + 0.55 * Math.sin(2 * a + 1))) * (1 + 0.22 * Math.sin(3 * a + 0.6));
const ripple = memo((r, lay) => {
  if (!lay || r < 6) return 0; const Re = BALL / lay, sin = Math.sin(r / Re), n = 240, wv = range(n + 1, (i) => wave((i / n) * TAU));
  const len = (A) => { let L = 0; for (let i = 0; i < n; i++) L += Math.hypot((Re + A * wv[i]) * sin * (TAU / n), A * (wv[i + 1] - wv[i])); return L; };
  let lo = 0, hi = 60; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (len(m) < TAU * r) lo = m; else hi = m; } return lo;
}, 4000);

// ---- The cloth as small flat pieces, each with the threads that cross it.
const clipLine = (Q, axis, c) => { const out = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], u = a[axis] - c, v = b[axis] - c; if (u * v < 0) out.push([i, u / (u - v)]); } return out.length === 2 ? out : null; };
const pieces = memo((w10, fine) => {
  const w = rad(w10 / 10), q = Math.PI / 4, stops = [[w / 2, q, 7], [q, 3 * q, 18], [3 * q, 5 * q, 18], [5 * q, 7 * q, 18], [7 * q, TAU - w / 2, 7]], as = [w / 2], k = fine ? 2 : 1;
  for (const [a, b, n] of stops) for (let i = 1; i <= n * k; i++) as.push(lerp(a, b, i / (n * k)));
  return { as, cells: threads(as, 12, reach) };
}, 80);
function threads(as, rings, reach) {
  const cells = [];
  for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < rings; j++) {
    const t0 = j / rings, t1 = (j + 1) / rings, c = [[t0 * reach(as[i]), as[i]], [t1 * reach(as[i]), as[i]], [t1 * reach(as[i + 1]), as[i + 1]], [t0 * reach(as[i + 1]), as[i + 1]]], Q = c.map(([r, a]) => [r * Math.sin(a), r * Math.cos(a)]), lines = [[], []];
    for (const axis of [0, 1]) { const v = Q.map((p) => p[axis]), lo = Math.ceil(Math.min(...v) / PITCH - 0.5), hi = Math.floor(Math.max(...v) / PITCH - 0.5); for (let m = lo; m <= hi; m++) { const s = clipLine(Q, axis, (m + 0.5) * PITCH + 1e-4); if (s) lines[(((m - 1) % 4) + 4) % 4 === 0 ? 1 : 0].push(s); } }
    cells.push({ i, j, c, Q, lines });
  }
  return cells;
}
const tones = new WeakMap(), tone = (look, l) => { let T = tones.get(look); if (!T) tones.set(look, (T = range(33, (i) => { const k = i / 32, f = (c, hi, lo) => (k > 0.7 ? shade(c, ((k - 0.7) / 0.3) * hi) : dusk(look, c, ((0.7 - k) / 0.7) * lo)); return { base: f(look.linen, 0.5, 0.62), thin: dusk(look, f(look.linen, 0.3, 0.62), 0.3), red: k > 0.7 ? shade(look.madder, (k - 0.7) * 0.5) : mix(look.madder, look.edge, ((0.7 - k) / 0.7) * 0.5) }; }))); return T[Math.round(clamp(l) * 32)]; };
function paint(g, look, V, list, flat, within) { // within: the outline of the cloth, so that no thread sticks out past its edge. list: { p: 4 corners in space, Q: the same corners in the flat cloth, lines, rim }. flat: nothing hides anything, so all the threads can go on last
  const fine = clamp(PITCH / g.px / 9 - 0.35), area = (q) => Math.abs((q[2][0] - q[0][0]) * (q[3][1] - q[1][1]) - (q[2][1] - q[0][1]) * (q[3][0] - q[1][0])) / 2, on = (q, [i, u]) => lerp2(q[i], q[(i + 1) % 4], u), len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const all = list.map((c) => ({ c, s: c.p.map(V.to), T: tone(look, c.light) })), under = ({ s, T }) => g.poly(s, { fill: T.base, stroke: T.base, width: 0.8 });
  const thin = ({ c, s, T }) => { if (fine > 0 && c.lines[0].length) g.line(c.lines[0].map(([a, b]) => [on(s, a), on(s, b)]), { stroke: T.thin, width: Math.max(0.7, 0.5 / g.px), alpha: fine, cap: "butt" }); if (c.rim) g.line([s[1], s[2]], { stroke: look.edge, width: 1.3 }); };
  const red = ({ c, s, T }) => { const k = area(s) / (area(c.Q) || 1); for (const [m, n] of c.lines[1]) { const a = on(s, m), b = on(s, n), d = unit2(sub(b, a)), long = len(a, b) / len(on(c.Q, m), on(c.Q, n)); g.line([add(a, d, -0.35), add(b, d, 0.35)], { stroke: T.red, thick: 2.9 * clamp(k / long, 0.12, 1), cap: "butt" }); } }; // a thread looks thinner where the cloth turns away from us
  if (flat) { all.forEach(under); all.forEach(thin); const threads = () => all.forEach(red); within?.length ? g.with({ clip: within }, threads) : threads(); } else all.forEach((c) => { under(c); thin(c); red(c); });
}
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const lit = (V, p) => { let n = unit3(cross3(sub3(V.spin(p[2]), V.spin(p[0])), sub3(V.spin(p[3]), V.spin(p[1])))); const front = dot3(n, V.eye) > 0 ? 1 : -1; if (n[2] < 0 && front < 0) n = n.map((x) => -x); return { up: front, light: 0.36 + 0.66 * Math.max(-0.4, dot3(n[2] < 0 ? n.map((x) => -x) : n, LIGHT)) }; };

/** s: { w: wedge folded out (degrees), lean: 0 the fold stands up, 90 it lies flat, sew: 0..1, mark, extra (the wedge in blue), yaw, pins,
 *  lay, ball: 0 the cloth lies on the table, 1 it lies on a ball. In between it is held up while the ball rolls in under it } */
export function sheet(g, look, s) {
  const w = rad(s.w), lay = s.lay * phase(s.ball, 0.6, 1), away = 660 * (1 - phase(s.ball, 0.42, 0.9)), V = view(s.yaw, s.down), S = peak(w, lay, phase(s.ball, 0, 0.66) + 0.07 * Math.sin(Math.PI * clamp(s.ball))), { as, cells } = pieces(Math.round(s.w * 10), lay > 0.001), pos = as.map((a) => range(13, (j) => S.at((j / 12) * reach(a), a)));
  const list = cells.map(({ i, j, Q, lines }) => { const p = [pos[i][j], pos[i][j + 1], pos[i + 1][j + 1], pos[i + 1][j]], L = lit(V, j ? p : [p[0], p[1], p[2], p[0]].map((q, k) => (k === 3 ? pos[i + 1][1] : q))); return { p, Q, lines, i, rim: j === 11, ...L, far: V.far(mix3(p[0], 0.5, p[2], 0.5)) }; }).sort((a, b) => b.far - a.far);
  const rim = as.map((_, i) => pos[i][12]), foot = rim.map((p) => V.to([p[0], p[1], 0])).map(([x, y]) => [x + 10 + S.top * 0.06, y + 6]);
  g.with({ alpha: 1 - phase(s.ball, 0.45, 0.9) }, () => { g.poly(foot, { fill: look.shadow, alpha: 0.16 }).poly(foot.map((p) => add(p, [-5, -3])), { fill: look.shadow, alpha: 0.12 }); });
  // on the open cone all of a straight line from the middle to the edge is seen, or none of it
  const outline = (l) => { const see = new Set(l.filter((c) => c.up > 0).map((c) => c.i)), out = []; for (let i = 0; i < as.length - 1; i++) if (see.has(i)) { if (!see.has(i - 1)) out.push([V.to(pos[i][0]), V.to(rim[i])]); out.at(-1).push(V.to(rim[i + 1])); } return out; };
  const ballAt = add(V.to([0, 0, BALL]), [away, 0]), wood = s.ball > 0.43;
  if (wood) g.shadow([26 + away, 6], BALL * 1.25, BALL * 0.6, 0.6);
  const back = lay > 0.3 ? list.filter((c) => c.up < 0) : []; paint(g, look, V, back);
  if (wood) ball(g, look, ballAt, V, away / BALL);
  const bare = lay <= 0.001; paint(g, look, V, back.length || bare ? list.filter((c) => c.up > 0) : list, bare, bare ? outline(list) : null);
  if (lay > 0.001) return { V, S };
  const seam = (r) => mix3([0, 0, S.top], 1, S.d, r), up = (() => { const c = Math.cos(rad(s.lean)), k = Math.sin(rad(s.lean)); return mix3(S.n, c, S.t, k); })(), fold = (r, a) => mix3(seam(r * Math.cos(a)), 1, up, r * Math.sin(a)); // a: angle from the seam, within the fold
  const end = HALF / Math.cos(w / 2);
  if (s.extra * s.mark > 0 && s.w < WEDGE - 0.1) { const rim = range(9, (i) => lerp(w / 2, rad(WEDGE / 2), i / 8)), at = (a) => S.at(HALF / Math.cos(a), a < 0 ? TAU + a : a); g.poly([S.at(0, w / 2), ...[...rim].reverse().map((a) => at(-a)), ...rim.map(at)].map(V.to), { fill: look.yarn, alpha: 0.3 * s.extra * s.mark }); }
  const marks = () => { if (s.mark > 0) for (const m of [-1, 1]) { const a = rad(WEDGE / 2), L = HALF / Math.cos(a), P = (r) => V.to(a >= w / 2 - 0.001 ? S.at(r, m > 0 ? a : TAU - a) : fold(r, w / 2 - a)); g.line([P(4), P(L)], { stroke: look.ink, thick: 2.2, dash: [8, 5], alpha: s.mark, cap: "butt" }); } };
  if (s.w <= WEDGE - 0.1) marks();
  if (s.w > 0.5) {
    g.poly([seam(0), seam(end), mix3(seam(HALF * Math.cos(w / 2)), 1, S.t, HALF * Math.sin(w / 2) * lerp(0.55, 1.12, clamp(s.lean / 90)))].map(V.to), { fill: look.shadow, alpha: 0.2 });
    const line = range(13, (i) => V.to(seam((end * i) / 12))); g.line(line, { stroke: look.edge, width: 1.3, alpha: 0.8 });
    const n = 4, F = threads(range(n + 1, (i) => (w / 2) * (i / n)), 12, (a) => HALF / Math.cos(a));
    paint(g, look, V, F.map(({ c, Q, lines }) => { const p = c.map(([r, a]) => fold(r, w / 2 - a)); return { p, Q, lines, light: lit(V, c.map(([r, a]) => fold(r + 1, w / 2 - a)).map((q, k) => (c[0][0] < 1 && k === 3 ? fold(c[2][0], w / 2 - c[2][1]) : q))).light }; }), true, [[seam(0), fold(HALF, w / 2), seam(end)].map(V.to)]);
    const tip = fold(HALF, w / 2), out = [seam(0), tip, seam(end)].map(V.to); if (s.extra > 0) g.poly(out, { fill: look.yarn, alpha: 0.3 * s.extra }); g.line(out, { stroke: look.edge, width: 1.4 }).line([out[0], out[1]].map((p) => add(p, [-1.6, -0.6])), { stroke: shade(look.linen, 0.5), width: 1.2 });
  }
  if (rad(WEDGE / 2) < w / 2 - 0.001 || s.w > WEDGE - 0.1) marks();
  { // pins, then stitches along the line where the two sides meet
    const side = (r, h) => V.to(mix3(seam(r), 1, up, h));
    [142, 98, 40].forEach((r, i) => { // a pin drops in from above, and is pulled out again before the needle gets to it
      const t = (1 - phase(s.sew, 0.02 + 0.13 * i, 0.16 + 0.13 * i)) * phase(s.pins, 0.13 * i, 0.72 + 0.13 * i); if (t < 0.002) return;
      const d = unit2(sub(side(r, 13), side(r - 5, -9))), a = add(side(r, 13), d, 1150 * (1 - t)), b = add(side(r - 5, -9), d, 1150 * (1 - t));
      g.line([a, b], { stroke: look.edge, thick: 2.4 }).line([a, b], { stroke: look.steel, thick: 1.5 }).circle(add(a, [-1, -2]), 5, { fill: g.radial(add(a, [-3, -4]), 7, [[0, shade(look.wool, 0.8)], [0.5, look.wool], [1, dusk(look, look.wool, 0.5)]]), stroke: look.edge, width: 1.1 });
    });
    const N = 12, step = end / N, done = s.sew * N; for (let i = 0; i < done; i++) { const r = end - 3 - i * step, k = clamp(done - i), a = side(r, 4), b = side(r - step * 0.66 * k, 4); if (k > 0.15) stitch(g, look, a, b, { r: 2.1 }); }
    if (s.sew > 0 && s.sew < 1) { // the needle flies in from off the page, and out again with its thread
      const r = end - 3 - done * step, p = side(r + step * 0.2, 4), d = unit2(sub(side(r - 40, 4), p)), n = [d[1], -d[0]], dir = unit2(add(d, n, 0.12)), eye = add(add(add(p, d, 34), n, 10), dir, 560 * (1 - phase(s.sew, 0, 0.09) * phase(s.pins, 0, 0.95))), path = through([add(eye, d, -1), add(add(p, d, 12), n, 7), p], 8);
      yarn(g, look, path, { r: 1.7, shadow: 3, to: long(path) * phase(s.sew, 0.05, 0.13) * phase(s.pins, 0.5, 0.95) }); needle(g, look, eye, dir, { size: 0.62, shadow: 5 });
    }
  }
  return { V, S, crease: () => V.to(fold(HALF, w / 2)) };
}
const unit2 = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
/** The outer end of the fold: what you hold on the last pose. */
export const crease = (deg, yaw, down) => { const w = rad(deg), S = peak(w, 0, 0), r = HALF * Math.cos(w / 2); return view(yaw, down).to(mix3(mix3([0, 0, S.top], 1, S.d, r), 1, S.n, HALF * Math.sin(w / 2))); };
function ball(g, look, c, { C, S }, turned = 0) {
  const W = look.wood; g.circle(c, BALL - 1, { fill: g.radial(add(c, [-44, -52]), BALL * 1.7, [[0, shade(W, 0.5)], [0.35, shade(W, 0.08)], [0.75, shade(W, -0.36)], [1, shade(W, -0.5)]]), stroke: look.edge, width: 1.3 });
  for (let i = 1; i < 12; i++) { const la = rad(-78 + i * 13 + 3 * hash(i, 5)), r = (BALL - 2) * Math.cos(la), z = (BALL - 2) * Math.sin(la), pts = range(49, (k) => { const f = lerp(-Math.PI, Math.PI, k / 48), y = -r * Math.cos(f), Z = z + 1.6 * Math.sin(f * 3 + i); return [c[0] + r * Math.sin(f), c[1] - (Z * C + y * S), y * C - Z * S]; }).filter((p) => p[2] < 0); g.with({ at: c, rot: turned }, () => g.line(pts.map((p) => [p[0] - c[0], p[1] - c[1]]), { stroke: shade(W, -0.5), width: 1, alpha: 0.35 })); }
}

// ---- On a body. The cloth is cut to go around the chest. Below it the body is smaller, and the difference goes into two darts and the side seams.
const ARC = 1.34, CHEST = -222, POINT = -176, LINE = 88, HEM = 8, SHARE = 0.72, edgeAt = (y) => { let i = 1; while (i < FORM.length - 1 && FORM[i][1] < y) i++; const [a, b] = [FORM[i - 1], FORM[i]]; return lerp(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1] || 1))); };
export function bodice(g, look, at, fit) {
  form(g, look, at, { drop: 720 });
  const wide = (y) => (y < CHEST ? edgeAt(Math.max(-385, y)) + 5 : lerp(187, edgeAt(y) + 5, fit)), full = 187 * ARC, inn = (y) => (y < POINT ? 0 : ((full - (edgeAt(y) + 5) * ARC) * SHARE * fit * (y - POINT)) / (HEM - POINT) * ((HEM - POINT) / (y - POINT + 1e-6)) * smooth((y - POINT) / (HEM - POINT)) ** 0.7);
  const across = (u, y) => { const m = Math.sign(u) || 1, q = Math.abs(u), t = inn(y), s = q < LINE - t / 2 ? q : q > LINE + t / 2 ? q - t : LINE - t / 2, b = wide(y); return m * b * Math.sin((Math.PI / 2) * clamp(s / (b * ARC))); };
  const tilt = (u, y) => Math.max(0, Math.abs(u) - LINE) * 0.2 * fit * smooth((y - POINT) / 70), put = (u, y) => [across(u, y), y + tilt(u, y)];
  const ys = range(64, (i) => lerp(-452, HEM + 34, i / 63)), side = (m) => ys.filter((y) => y > -286 && y < HEM).map((y) => [m * wide(y), y]), hem = range(41, (i) => { const x = lerp(1, -1, i / 40) * wide(HEM); return [x, HEM + 9 * Math.sqrt(Math.max(0, 1 - (x / wide(HEM)) ** 2))]; });
  const right = through([[0, -366], [40, -374], [68, -404], [80, -446]], 8), arm = through([[131, -425], [124, -382], [130, -336], [149, -304], [171, -290]], 8), mir = (l) => l.map(([x, y]) => [-x, y]).reverse(), ring = [...mir(arm).slice(0), ...mir(right), ...right, ...arm, ...side(1), ...hem, ...side(-1).reverse()];
  g.with({ at }, () => {
    g.poly(ring.map((p) => add(p, [6, 9])), { fill: look.shadow, alpha: 0.16 }).poly(ring, { fill: shade(look.linen, 0.12) });
    g.with({ clip: ring }, () => {
      const U = [], T = [], P = 10; for (let u = -250; u <= 250; u += P) (Math.round((u + 250) / P) % 4 === 1 ? U : T).push(ys.filter((y) => Math.abs(Math.abs(u) - LINE) >= inn(y) / 2 - 0.5).map((y) => put(u, y)));
      for (let y = -450; y <= HEM + 60; y += P) { const row = [[], [], []]; for (const u of [...range(121, (i) => lerp(-full, full, i / 120)), ...[-1, 1].flatMap((m) => [-1, 1].map((n) => m * LINE + n * (inn(y) / 2 + 0.01)))].sort((a, b) => a - b)) { const t = inn(y) / 2; if (Math.abs(Math.abs(u) - LINE) >= t) row[u < -LINE ? 0 : u > LINE ? 2 : 1].push(put(u, y)); } (Math.round((y + 450) / P) % 4 === 1 ? U : T).push(...row.filter((r) => r.length > 1)); }
      g.line(T.filter((l) => l.length > 1), { stroke: dusk(look, look.linen, 0.5), width: 0.8, alpha: 0.55 }).line(U.filter((l) => l.length > 1), { stroke: look.madder, thick: 3.2, cap: "butt" });
      g.poly(ring, { fill: g.linear([-195, 0], [195, 0], [[0, alpha(look.shadow, 0.3)], [0.2, alpha(look.shadow, 0.04)], [0.42, alpha(look.shadow, 0)], [0.7, alpha(look.shadow, 0.1)], [1, alpha(look.shadow, 0.46)]]) });
      g.poly(ring, { fill: g.linear([0, CHEST - 30], [0, HEM], [[0, alpha(look.shadow, 0)], [0.35, alpha(look.shadow, 0.16)], [1, alpha(look.shadow, 0.06)]]) });
      if (fit < 1) for (const x of [-150, -96, -30, 44, 108, 156]) g.poly([[x - 3, CHEST + 20], [x + 9, HEM], [x - 14, HEM]], { fill: look.shadow, alpha: 0.13 * (1 - fit) });
    });
    if (fit > 0.02) for (const m of [-1, 1]) { const l = range(20, (i) => { const y = lerp(POINT, HEM + 7, i / 19); return put(m * (LINE - inn(y) / 2), y); }); g.poly([...l, ...l.map((p, i) => add(p, [m * (1 + i * 0.5), 0])).reverse()], { fill: look.shadow, alpha: 0.3 * fit }).line(l, { stroke: look.edge, width: 1.3, alpha: fit }); for (let i = 1; i < 18; i += 2) stitch(g, look, add(l[i + 1], [-m * 6, 0]), add(l[i], [-m * 6, 0]), { r: 2.2, to: clamp(phase(fit, 0.5, 1) * 9 - (17 - i) / 2) }); }
    g.poly(ring, { stroke: look.edge, width: 1.4 });
  });
}
