// Plain weave in space. x runs along the rows, y along the white threads, z up from the cloth.
// Every thread is a tube with three plies wound around it. It is cut halfway between crossings, and the pieces are painted
// from the back to the front, so every over and under is right from any side.
import { TAU, clamp, hash, lerp, mod, phase, rad, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { R, dusk } from "./parts.mjs";
import { bend } from "./_plain-weave-sail.mjs";

export const N = 12, M = 11, G = 24, BLUE = 5;            // white threads, rows, from one to the next, the blue row
const RHO = 2 * R, PULL = 15, END = 30, AWAY = 560, TURN = R * 9, FLOOR = -RHO - 26;
export const X = (i) => (i - (N - 1) / 2) * G, Y = (j) => (j - (M - 1) / 2) * G, NECK = X(N - 1) + 50; // where the head of the pull sits on the blue thread

// ---- The shape of plain cloth (Peirce, 1937): around one thread, straight on, around the next.
const known = new Map(), kept = (h, make) => { const k = Math.round(h * 100); let v = known.get(k); if (v === undefined) known.set(k, (v = make(k / 100))); return v; };
/** How steeply a thread climbs if it changes height by h from one crossing to the next. */
export const slope = (h) => (h < 0.01 ? 0 : kept(h, (h) => Math.asin(clamp((2 * RHO) / Math.hypot(G, 2 * RHO - h))) - Math.atan2(2 * RHO - h, G)));
const arc = (v) => RHO - Math.sqrt(Math.max(0, RHO * RHO - v * v));
function between(u, z0, z1) { const h = Math.abs(z1 - z0), a = slope(h), b = RHO * Math.sin(a), up = u <= b ? arc(u) : u >= G - b ? h - arc(G - u) : arc(b) + (u - b) * Math.tan(a); return z0 + Math.sign(z1 - z0) * up; }
const long = (h) => { const a = slope(h); return 2 * RHO * a + (G - 2 * RHO * Math.sin(a)) / Math.cos(a); }; // thread used from one crossing to the next
/** How much of a pull is left after each crossing: a thread that bends by an angle, rubbing as wool does (Euler's rope around a post). */
export const LEFT = Math.exp(-0.3 * 2 * slope(RHO));

const bump = (t) => smooth(phase(t, 0, 0.4)) * (1 - smooth(phase(t, 0.6, 1))), swap = (t) => smooth(phase(t, 0.4, 0.6)), bell = (v) => Math.exp((0.39 - Math.sqrt(v * v + 0.152)) / 1.15);
/** Where every thread is. s: { laid (1: one layer on the other), lift, same (1: every row takes the same path), open (three layers apart),
 *  wavy (how much of the bending the rows do), others (1: the other rows are there), pull, tail (blue thread past the edge) } */
export function weave(s) {
  const odd = (j) => mod(j - BLUE, 2) === 1, L = swap(s.laid), S = swap(s.same), held = (1 - Math.exp(-s.pull / 50)) * (1 - S) * (1 - L), apart = s.open * phase(s.same, 0.6, 1);
  const side = (i, j) => (mod(i + BLUE, 2) ? -1 : 1) * (odd(j) ? lerp(-1, 1, S) : 1), left = (i) => held * LEFT ** (N - 1 - i); // side 1: the row goes over
  const share = (i, j) => clamp(s.wavy - (j === BLUE ? 0.4 * left(i) : 0));
  const row = (i, j) => lerp(side(i, j) * RHO * share(i, j), R + s.lift, L), white = (i, j) => lerp(-side(i, j) * (RHO * (1 - share(i, j)) + apart), -R, L);
  const slack = range(N - 1, (i) => long(RHO) - long(Math.abs(row(i, BLUE) - row(i + 1, BLUE)))).reduce((a, b) => a + b, 0) * (1 - S) * (1 - L) * phase(s.pull, 0, 30);
  const drag = (i, v) => (held < 1e-3 ? 0 : PULL * left(clamp(i, 0, N - 1)) * bell(v)), out = held * PULL + Math.max(0, slack);
  const off = (j) => (odd(j) ? -1 : 1) * AWAY * Math.max(bump(s.laid), j === BLUE ? 0 : 1 - s.others, odd(j) ? bump(s.same) : 0) + (j === BLUE ? lerp(out, s.pull, S) : 0);
  const at = (f, n, u) => { const q = clamp(u, 0, n - 1), a = Math.min(n - 2, Math.floor(q)); return between((q - a) * G, f(a), f(a + 1)); };
  const index = (x) => x / G + (N - 1) / 2, jndex = (y) => y / G + (M - 1) / 2;
  return { row, white, held, left, drag, index, jndex, off,
    span: (j) => [X(0) - END + off(j) - hash(j, 1) * 6, X(N - 1) + END + off(j) + (j === BLUE ? s.tail : hash(j, 2) * 6)],
    rowZ: (j, x) => at((a) => row(a, j), N, index(x)), whiteZ: (i, y) => at((a) => white(i, a), M, jndex(y)) };
}

/** A camera. yaw and pitch as in a map seen from above: pitch 90 looks straight down. Low cameras get their light more from the front. */
export function camera(s) {
  const [ca, sa, ce, se] = [s.yaw, s.pitch].flatMap((d) => [Math.cos(rad(d)), Math.sin(rad(d))]), l = [-0.42, lerp(-0.5, 0.36, phase(s.pitch, 0, 62)), 0.83];
  return { p: ([x, y, z]) => [x * ca - y * sa, -((x * sa + y * ca) * se + z * ce)], eye: [-sa * ce, -ca * ce, se], light: [l[0] * ca + l[1] * sa, l[1] * ca - l[0] * sa, l[2]], flat: se };
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const tones = new Map();
function palette(look, c) { let t = tones.get(c); if (!t) tones.set(c, (t = new Map())); return (k) => { const q = Math.round(clamp(k, -0.95, 0.7) * 72); if (!t.has(q)) t.set(q, q < 0 ? dusk(look, c, -q / 72) : shade(c, q / 72)); return t.get(q); }; }
const wrap = (a) => mod(a + Math.PI, TAU) - Math.PI, onto = (q, f, a, r) => { const c = Math.cos(a) * r, d = Math.sin(a) * r; return [q[0] + f.pO[0] * c + f.pB[0] * d, q[1] + f.pO[1] * c + f.pB[1] * d]; };

/** Cuts a thread into pieces for the painter. t: { u0, u1, cuts, path(u) => [x, y, z], dark(u): how much shade another thread throws on it, color, seed } */
function strand(g, look, cam, out, t) {
  const { path, dark, color, seed = 0, u0, u1 } = t, { p, eye, light } = cam, [x0, y0, x1, y1] = g.env.view, px = g.px, q = R / px, m = 3 * R, tone = palette(look, color), edge = mix(look.edge, color, 0.12);
  const half = [light[0] + eye[0], light[1] + eye[1], light[2] + eye[2]], cuts = [u0]; // where a shine shows: halfway between the eye and the light
  for (const c of t.cuts) { while (Math.min(c, u1) - cuts.at(-1) > 40) cuts.push(cuts.at(-1) + 32); if (c > cuts.at(-1) + 1 && c < u1 - 1) cuts.push(c); } while (u1 - cuts.at(-1) > 40) cuts.push(cuts.at(-1) + 32); cuts.push(u1);
  for (let r = 0; r + 1 < cuts.length; r++) {
    const a = cuts[r], b = cuts[r + 1], mid = p(path((a + b) / 2)), far = (b - a) / 2 + m; if (mid[0] < x0 - far || mid[0] > x1 + far || mid[1] < y0 - far || mid[1] > y1 + far) continue;
    const n = clamp(Math.ceil((b - a) / px / 10), 4, 24), C = [], F = []; for (let k = -1; k <= n + 1; k++) C.push(path(lerp(a, b, k / n)));
    for (let k = 0; k <= n; k++) {
      const c = C[k + 1], d = C[k], e = C[k + 2]; let T = [e[0] - d[0], e[1] - d[1], e[2] - d[2]]; const l = Math.hypot(...T) || 1; T = [T[0] / l, T[1] / l, T[2] / l];
      const h = Math.hypot(T[0], T[1]) || 1, B = [-T[1] / h, T[0] / h, 0], O = [-T[2] * B[1], T[2] * B[0], h], eb = dot(eye, B), eo = dot(eye, O), u = lerp(a, b, k / n), lam = (eb * dot(light, B) + eo * dot(light, O)) / (Math.hypot(eb, eo) || 1);
      F.push({ u, q: p(c), pO: p(O), pB: p(B), et: dot(eye, T), face: Math.atan2(eb, eo), turn: ((u - u0 + seed * 17) / TURN) * TAU, k: lerp(-0.26, 0.2, clamp((lam - 0.1) / 0.85)) - 0.46 * dark(u), hot: Math.atan2(dot(half, B), dot(half, O)), tilt: Math.sin(Math.atan2(dot(light, B), dot(light, O)) - Math.atan2(eb, eo)) });
    }
    out.push({ d: dot(path((a + b) / 2), eye), draw: () => { piece(g, F, { n, tone, edge, q, color, look, seed: seed * 31 + r, first: r === 0, last: r + 2 === cuts.length, laps: [r - 1, r + 1].map((k) => t.over((a + b) / 2) > 0.6 && k >= 0 && k + 1 < cuts.length && t.over((cuts[k] + cuts[k + 1]) / 2) < -0.6) }); if (t.band) stripe(g, F, t.band, look.madder); } });
    for (const [on, f, w] of [[r === 0, F[0], -1], [r + 2 === cuts.length, F[n], 1]]) if (on && f.et * w > 0.03) out.push({ d: dot(path(w < 0 ? u0 : u1), eye) + 1.5, draw: () => butt(g, f, { tone, edge, q }) });
  }
}

const rim = (f, a, r) => onto(f.q, f, a, R * r * (1.03 - 0.12 * (1 - Math.abs(Math.sin(1.5 * (a - f.turn)))) ** 2));
function piece(g, F, { n, tone, edge, q, color, seed, first, last, laps }) {
  const A = F.map((f) => rim(f, f.face + Math.PI / 2, 1)), Z = F.map((f) => rim(f, f.face - Math.PI / 2, 1)), a = F[0], b = F[n], ax = [b.q[0] - a.q[0], b.q[1] - a.q[1]], l = Math.hypot(...ax), m = F[n >> 1], pen = clamp(q * 0.1, 0.9, 2) * 2;
  const cap = (f, s) => range(9, (i) => rim(f, f.face + s * (Math.PI / 2 - (i / 8) * Math.PI), 1)), tail = b.et < -0.03 ? cap(b, 1) : [], head = a.et > 0.03 ? cap(a, -1) : [], T = last ? tail : [], H = first ? head : [], lap = laps[0] ? phase(a.et, 0.76, 0.86) : laps[1] ? phase(-b.et, 0.76, 0.86) : 0; // seen nearly end on, a thread that comes up over another shows its own edge
  const tight = F.filter((f, k) => { if (!k || k === n) return false; const u = [f.q[0] - F[k - 1].q[0], f.q[1] - F[k - 1].q[1]], v = [F[k + 1].q[0] - f.q[0], F[k + 1].q[1] - f.q[1]]; return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) * R > 0.9 * Math.min(Math.hypot(...u), Math.hypot(...v)); });
  if (F.every((f) => Math.abs(f.et) > 0.72) && l < R * 1.2) { const deep = a.et > 0 ? F : [...F].reverse(); for (const f of deep) g.circle(f.q, 0.9 * R + (pen / 2) * g.px, { fill: edge }); for (const f of deep) g.circle(f.q, 0.9 * R, { fill: tone(f.k - 0.1) }); return; }
  g.line(T.length ? [[...A, ...T, ...[...Z].reverse()]] : H.length ? [[...[...A].reverse(), ...[...H].reverse(), ...Z]] : [A, Z], { stroke: edge, width: pen, cap: "butt" });
  if (lap > 0) g.line(laps[0] ? [A[0], ...[...head].reverse(), Z[0]] : [A[n], ...tail, Z[n]], { stroke: edge, width: pen * lap, cap: "round" });
  for (const f of tight) g.circle(f.q, R + (pen / 2) * g.px, { fill: edge });
  for (const f of tight) g.circle(f.q, R, { fill: tone(f.k) });
  const even = phase(l, R, R * 2), all = F.reduce((t, f) => t + f.k, 0) / F.length, fill = !even || q < 1.5 ? tone(lerp(all, m.k, clamp(l / R - 0.4))) : g.linear(a.q, b.q, [[0, 0], [0.2, 0], [0.35, 0.35], [0.5, 0.5], [0.65, 0.65], [0.8, 1], [1, 1]].map(([at, k]) => [at, tone(lerp(lerp(all, m.k, clamp(l / R - 0.4)), F[Math.round(k * n)].k, even))])); // seen end on, a thread has one tone
  const e = l > 1 ? [(ax[0] / l) * 1.2 * g.px, (ax[1] / l) * 1.2 * g.px] : [0, 0], grow = (S) => S.map((p, i) => (i === 0 && !first ? [p[0] - e[0], p[1] - e[1]] : i === n && !last ? [p[0] + e[0], p[1] + e[1]] : p)), GA = grow(A), GZ = grow(Z), GQ = grow(F.map((f) => f.q)); // a pixel longer, so no gap shows where two pieces meet
  g.poly([...GA, ...tail, ...[...GZ].reverse(), ...head], { fill });
  if (q > 2) { // the side away from the light, in two steps
    const dark = m.tilt > 0 ? -1 : 1, w = Math.abs(m.tilt), S = dark > 0 ? GA : GZ, band = (t) => [...S, ...GQ.map((p, i) => [lerp(p[0], S[i][0], t), lerp(p[1], S[i][1], t)]).reverse()], ink = tone(-0.9);
    g.poly(band(0.1), { fill: alpha(ink, 0.17 * w) }).poly(band(0.55), { fill: alpha(ink, 0.24 * w) });
  }
  const seams = [], shine = [], hairs = [], fine = clamp((q - 20) / 8);
  for (let j = 0; j < 3; j++) {
    const o = (j * TAU) / 3, trace = (o, into) => { let l = []; for (const f of F) { const w = f.turn + o; if (Math.cos(w - f.face) > 0.04) l.push(rim(f, w, 0.985)); else if (l.length) { if (l.length > 1) into.push(l); l = []; } } if (l.length > 1) into.push(l); };
    trace(o, seams); if (fine > 0) for (const h of [0.36, 0.72, 1.36, 1.72]) trace(o + h + 0.1 * spread(seed + j * 7 + h * 10, 4), hairs);
    if (q > 2.5) { // a shine on each ply, where it faces halfway between the eye and the light
      const V = F.map((f, k) => { const w = f.turn + o + Math.PI / 3, z = wrap(w - f.hot) / 0.72, p = onto(f.q, f, w, R * 0.98); return { z, on: Math.abs(z) < 1 && Math.cos(w - f.face) > 0.1, p, t: 0.17 * Math.sqrt(Math.max(0, (1 - z * z) * Math.sin((Math.PI * k) / n))), f, w }; }), U = [], D = [];
      V.forEach((v, k) => { if (!v.on) return; const tip = (e) => { if (!e || e.on || Math.abs(e.z) > 3) return; const s = clamp((1 - Math.abs(v.z)) / (Math.abs(e.z) - Math.abs(v.z) || 1)); return [lerp(v.p[0], e.p[0], s), lerp(v.p[1], e.p[1], s)]; }, p = !U.length && tip(V[k - 1]); if (p) U.push(p); U.push(onto(v.f.q, v.f, v.w - v.t, R * 0.98)); D.push(onto(v.f.q, v.f, v.w + v.t, R * 0.98)); const e = tip(V[k + 1]); if (e) U.push(e); }); if (U.length > 2) shine.push([...U, ...D.reverse()]); }
  }
  if (hairs.length) g.line(hairs, { stroke: alpha(tone(m.k - 0.5), 0.45 * fine), thick: R * 0.045, cap: "butt" });
  if (seams.length) g.line(seams, { stroke: tone(m.k - 0.6), thick: Math.max(R * 0.1, 0.8 * g.px), cap: "butt" });
  if (shine.length) g.poly(shine, { fill: tone(Math.max(m.k, -0.5) + 0.36) });
}
/** A stripe painted on the side of a thread that faces us, as wide as wide(u). */
function stripe(g, F, wide, color) {
  const n = F.length - 1, l = Math.hypot(F[n].q[0] - F[0].q[0], F[n].q[1] - F[0].q[1]) || 1, e = [((F[n].q[0] - F[0].q[0]) / l) * 1.6 * g.px, ((F[n].q[1] - F[0].q[1]) / l) * 1.6 * g.px];
  const side = (k) => F.map((f, i) => { const d = i ? (i < n ? 0 : 1) : -1; return onto([f.q[0] + e[0] * d, f.q[1] + e[1] * d], f, f.face + k * Math.asin(clamp(wide(f.u) / 2 / R)), R); }); if (F.some((f) => wide(f.u) > 0.1)) g.poly([...side(1), ...side(-1).reverse()], { fill: color });
}
/** The cut end of a thread: three plies that touch, and the hairs in each. */
function butt(g, f, { tone, edge, q }) {
  const disc = (c, d, r, n) => range(n, (i) => { const a = (i / n) * TAU, x = c + r * Math.cos(a), y = d + r * Math.sin(a); return onto(f.q, f, Math.atan2(y, x), Math.hypot(x, y)); }), at = range(3, (i) => { const a = f.turn + ((i + 0.5) * TAU) / 3; return [Math.cos(a) * R * 0.52, Math.sin(a) * R * 0.52]; }), hairs = Math.round(lerp(9, 34, phase(q, 26, 70)));
  g.poly(range(36, (i) => rim(f, (i / 36) * TAU, 1.02)), { fill: tone(-0.5), stroke: edge, width: clamp(q * 0.1, 0.9, 2) }).poly(at.map(([c, d]) => disc(c, d, R * 0.45, 20)), { fill: tone(0.06), stroke: tone(-0.62), width: clamp(q * 0.04, 0.5, 1.4) });
  if (q > 7) g.poly(at.flatMap(([c, d]) => range(hairs, (k) => { const r = R * 0.38 * Math.sqrt((k + 0.4) / hairs); return disc(c + Math.cos(k * 2.4) * r, d + Math.sin(k * 2.4) * r, R * 0.13 / Math.sqrt(hairs), 6); })), { fill: tone(-0.45) });
}

/** Everything drawn in here lies flat on the cloth: x along the white threads, y along the rows. */
export function flat(g, s, fn) { const y = rad(s.yaw); return g.with({ scale: [1, Math.sin(rad(s.pitch))] }, () => g.with({ rot: Math.atan2(-Math.cos(y), -Math.sin(y)) }, () => fn(g))); }
const over = (i, j) => mod(i + BLUE, 2) === mod(j - BLUE, 2); // in plain cloth: is row j on top at white thread i
/** The same cloth seen from straight above, drawn all at once, so it can be as large as a sail. The rows follow the sail's curve.
 *  grow: how far it goes on past the threads that cloth3 draws. see: 0 to 1. */
export function bolt(g, look, s, grow, see) {
  if (see <= 0) return; const flax = mix(look.linen, look.wood, 0.2), px = g.px;
  flat(g, s, () => {
    const [vx0, vy0, vx1, vy1] = g.env.view, se = Math.sin(rad(s.pitch)), th = Math.atan2(-Math.cos(rad(s.yaw)), -Math.sin(rad(s.yaw))), P = [[vx0, vy0], [vx1, vy0], [vx0, vy1], [vx1, vy1]].map(([x, y]) => [x * Math.cos(th) + (y / se) * Math.sin(th), -x * Math.sin(th) + (y / se) * Math.cos(th)]);
    const lo = (k) => Math.min(...P.map((p) => p[k])) - G, hi = (k) => Math.max(...P.map((p) => p[k])) + G, a0 = lo(0) - Math.max(bend(lo(1))[0], bend(hi(1))[0]), a1 = hi(0), b0 = lo(1) - 2 * G, b1 = hi(1) + 2 * G; // the part of it on the page
    const seen = (at, n, from, to) => { const e = at(n - 1) + grow + 1, i = Math.ceil((Math.max(-e, from) - at(0)) / G); return range(Math.max(0, Math.floor((Math.min(e, to) - at(0)) / G) - i + 1), (k) => k + i); }, I = seen(X, N, b0, b1), J = seen(Y, M, a0, a1); if (I.length < 2 || J.length < 2) return;
    const T = lerp(2 * R, 17, phase(px, 0.7, 1.8)), e = 1.2 * px, pen = see * (1 - phase(px, 1.1, 2)), fine = see * (1 - phase(px, 1, 1.5)), L = (c, k = 1) => alpha(c, see * k), past = (n, k) => END + (k === 2 && n === BLUE ? 0 : hash(n, k) * 6);
    const along = (j, u0, u1) => { const n = Math.max(1, Math.ceil((u1 - u0) / 90)); return range(n + 1, (k) => { const [x, y] = bend(lerp(u0, u1, k / n)); return [Y(j) + x, y]; }); }, across = (i, u0, u1) => { const [x, y] = bend(X(i)); return [[u0 + x, y], [u1 + x, y]]; };
    const row = (j, m) => along(j, Math.max(b0, X(0) - past(j, 1) - grow - m), Math.min(b1, X(N - 1) + past(j, 2) + grow + m)), white = (i, m) => across(i, Math.max(a0, Y(0) - past(i, 3) - grow - m), Math.min(a1, Y(M - 1) + past(i, 4) + grow + m));
    const rowAt = (j, len, on) => along(j, X(over(I[0], j) === on ? I[0] : I[1]) - len / 2, X(I.at(-1)) + len / 2), whiteAt = (i, len, on) => across(i, Y(over(i, J[0]) === on ? J[1] : J[0]) - len / 2, Y(J.at(-1)) + len / 2); // only where they are on top, or only where they are not
    const draw = (l, c, o, side, rimmed, ro = o) => { if (pen > 0) g.line(rimmed, { stroke: alpha(look.edge, pen), thick: T + 2 * e, cap: "butt", ...ro }); g.line(l, { stroke: L(dusk(look, c, 0.2)), thick: T, cap: "butt", ...o }).line(l.map((q) => q.map(([x, y]) => [x - side[0] * T * 0.15, y - side[1] * T * 0.15])), { stroke: L(c), thick: T * 0.62, cap: "butt", ...o }); }, dash = (len) => ({ dash: [len, 2 * G - len] });
    const dive = (at, c) => { for (const len of px < 2 ? [T + 10, T + 5] : [T + 7]) g.line(at(len), { stroke: L(dusk(look, c, 0.6), px < 2 ? 0.3 : 0.5), thick: T, cap: "butt", ...dash(len) }); }, rim = range(25, (k) => bend(lerp(Math.max(b0, X(0) - grow), Math.min(b1, X(N - 1) + grow), k / 24))), c0 = Math.max(a0, Y(0) - grow), c1 = Math.min(a1, Y(M - 1) + grow);
    g.poly([...rim.map(([x, y]) => [c0 + x, y]), ...rim.map(([x, y]) => [c1 + x, y]).reverse()], { fill: L(mix(mix(look.ground, look.shadow, 0.26 * phase(px, 0.9, 1.2)), dusk(look, flax, 0.5), phase(px, 1, 1.7))) });
    draw(I.map((i) => white(i, 0)), look.wool, {}, [0, 1], I.map((i) => white(i, e))); dive((len) => I.map((i) => whiteAt(i, len, false)), look.wool);
    for (const [js, c] of [[J.filter((j) => j !== BLUE), flax], [J.filter((j) => j === BLUE), look.yarn]]) if (js.length) { draw(js.map((j) => row(j, 0)), c, {}, [1, 0], js.map((j) => row(j, e))); dive((len) => js.map((j) => rowAt(j, len, false)), c); }
    draw(I.map((i) => whiteAt(i, G, true)), look.wool, dash(G), [0, 1], I.map((i) => whiteAt(i, G - 2 * e, true)), dash(G - 2 * e));
    if (fine > 0) { // the lines between the plies, where cloth3 has them
      const S = [[], [], []], lag = (u0, seed) => u0 - seed * 17, side = (v) => (T / 2) * Math.sin((v / TURN) * TAU), rows = J.map((j) => lag(X(0) - past(j, 1), 40 + j));
      for (const i of I) { const [bx, by] = bend(X(i)), w = lag(Y(0) - past(i, 3), i); J.forEach((j, k) => { const top = over(i, j), c = top ? X(i) : Y(j), o = top ? rows[k] : w; for (let u = o + Math.ceil((c - 24 - o) / 18) * 18; u < c + 24; u += 18) { const p = Math.max(c - 12, u - 13.2), q = Math.min(c + 12, u + 13.2); if (q - p > 3) S[top ? (j === BLUE ? 2 : 1) : 0].push(range(5, (m) => { const v = lerp(p, q, m / 4); return top ? [Y(j) + bx + side(v - u), by + v - c] : [v + bx, by - side(v - u)]; })); } }); }
      S.forEach((l, k) => { if (l.length) g.line(l, { stroke: alpha(dusk(look, [look.wool, flax, look.yarn][k], 0.62), fine), width: 0.9, cap: "butt" }); });
    }
  });
}

/** Row j from end to end. The blue one's loose end hangs to the floor until somebody pulls it. */
function row(s, W, j) {
  const blue = j === BLUE, [u0, u1] = W.span(j), end = X(N - 1) + END, slack = blue ? 1 - clamp(s.pull / 30) : 0;
  return { u0, u1, path: (x) => { const d = Math.max(0, x - end), q = W.index(x), a = Math.floor(q); return [x + lerp(W.drag(a, j - BLUE), W.drag(a + 1, j - BLUE), q - a), Y(j) - 0.0016 * d * d * slack, lerp(W.rowZ(j, x), FLOOR + R, smooth(d / 110) * slack)]; } };
}
/** Where the end of the blue thread is on the page. */
export const tip = (s) => { const r = row(s, weave(s), BLUE); return camera(s).p(r.path(r.u1)); };
/** Which way a pull goes on the page, per unit of thread. */
export const along = (s) => camera(s).p([1, 0, 0]);

/** The pull in the blue thread at x, from 0 to 1. Each white thread it rubs on takes about a third of what reaches it. */
const strain = (W, x) => { const i = clamp(Math.ceil((x - X(0) - 6) / G), 0, N), k = clamp((x - X(i) + 6) / 12); return W.held * LEFT ** (N - i - (i < N ? k : 0)); };
/** The head of that pull, where the blue thread leaves the cloth. */
export function head(g, look, s) {
  const W = weave(s), r = row(s, W, BLUE), { p, eye } = camera(s), w = 7 * W.held; if (W.held < 0.03) return;
  const on = (u) => { const c = r.path(u), d = r.path(u + 1), l = Math.hypot(d[0] - c[0], d[1] - c[1], d[2] - c[2]), T = c.map((v, i) => (d[i] - v) / l), k = dot(eye, T), e = eye.map((v, i) => v - k * T[i]), m = R / (Math.hypot(...e) || 1); return p(c.map((v, i) => v + e[i] * m)); };
  const a = on(NECK), b = on(NECK + 2.6 * w), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [((b[1] - a[1]) / l) * 1.45 * w, ((a[0] - b[0]) / l) * 1.45 * w]; g.poly([[a[0] + n[0], a[1] + n[1]], b, [a[0] - n[0], a[1] - n[1]]], { fill: look.madder });
}
/** From the edge: the white threads press on the blue row from above and below. Twice the sine of the slope, times how tight they are. */
export function pinch(g, look, s, k) {
  const { p } = camera(s), l = 11 * 2 * Math.sin(slope(RHO)) * k; if (l < 1) return;
  for (const d of [1, -1]) g.arrow(p([X(N - 1), 0, d * (RHO + 1.6 + l)]), p([X(N - 1), 0, d * (RHO + 1.6)]), { stroke: look.madder, thick: 2.6 * Math.min(1, k) });
}

/** The cloth. o: { floor: false for no shadow, with(cam, W) => more things to sort among the threads } */
export function cloth3(g, look, s, o = {}) {
  const cam = camera(s), W = weave(s), out = [], list = [], spans = range(M, W.span), l = cam.light, flax = mix(look.linen, look.wood, 0.2);
  const tuck = 1.5, up = (i, j) => clamp((W.row(i, j) - W.white(i, j)) / RHO, -1, 1); // 1 where the row is over, -1 where the white thread is
  const under = (gap, v) => (gap > 0 ? clamp((10 - Math.abs(v)) / 5) * Math.exp(-Math.max(0, gap - RHO) / 9) : 0), lean = [clamp(-l[0] / l[2], -1, 1) * 1.8, clamp(-l[1] / l[2], -1, 1) * 1.8];
  for (let i = 0; i < N; i++) list.push({ u0: Y(0) - END - hash(i, 3) * 6, u1: Y(M - 1) + END + hash(i, 4) * 6, seed: i, color: look.wool, over: (y) => -up(i, clamp(Math.round(W.jndex(y)), 0, M - 1)), cuts: range(M + 1, (j) => Y(j) - G / 2 + (j && j < M ? tuck * (up(i, j - 1) - up(i, j)) : 0)), path: (y) => [X(i) + W.drag(i, W.jndex(y) - BLUE), y, W.whiteZ(i, y)],
    dark: (y) => { const j = clamp(Math.round(W.jndex(y - lean[1])), 0, M - 1); return X(i) > spans[j][0] && X(i) < spans[j][1] ? under(W.row(i, j) - W.white(i, j), y - lean[1] - Y(j)) : 0; } });
  for (let j = 0; j < M; j++) {
    const t = row(s, W, j); if (t.u1 < X(0) - AWAY * 0.98 || t.u0 > X(N - 1) + AWAY * 0.98) continue;
    list.push({ ...t, band: j === BLUE && W.held > 0.03 ? (x) => (x > NECK + 0.01 ? 0 : 7 * strain(W, x)) : null, seed: 40 + j, color: j === BLUE ? look.yarn : flax, over: (x) => (x > X(N - 1) + G / 2 || x < X(0) - G / 2 ? 0 : up(clamp(Math.round(W.index(x)), 0, N - 1), j)), cuts: [...range(N + 1, (i) => X(i) - G / 2 + (i && i < N ? tuck * (up(i, j) - up(i - 1, j)) : 0)), NECK],
      dark: (x) => { const i = clamp(Math.round(W.index(x - lean[0])), 0, N - 1); return under(W.white(i, j) - W.row(i, j), x - lean[0] - X(i)); } });
  }
  if (o.floor !== false && cam.flat > 0.04) { // its shadow on the page
    const fall = (q) => { const t = (q[2] - FLOOR) / l[2]; return cam.p([q[0] - l[0] * t, q[1] - l[1] * t, FLOOR]); }, lines = list.map((t) => range(29, (k) => fall(t.path(lerp(t.u0, t.u1, k / 28)))));
    for (const [w, a] of [[2.7, 0.1], [2.2, 0.17], [1.7, 0.24]]) g.line(lines, { stroke: mix(look.ground, look.shadow, a * (o.dim ?? 1) * smooth(cam.flat / 0.2)), thick: R * w * lerp(0.55, 1, cam.flat), cap: "butt" });
  }
  for (const t of list) strand(g, look, cam, out, t);
  out.push(...(o.with?.(cam, W) ?? [])); out.sort((a, b) => a.d - b.d); for (const q of out) q.draw();
  return { cam, W };
}
