// Twill: the step from row to row, the same cloth from far away, two cloths cut open, and a pair of jeans.
// Column i is at x = 16i. Rows are counted upward: row r is at y = -16r. Everything has a place of its own on one big page and nothing lies on top of
// anything else: jeans to the right of the first rows, the rows grow into the wide cloth, the cut pieces come out from under its right edge, and more jeans hang above those.
import { clamp, hash, lerp, mod, part, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { R, bend, cloth, cut, dusk, long, yarn, yarns } from "./parts.mjs";

export const G = 16, COLS = 14, ROWS = 9, PIVOT = -36, LAST = 163, RIGHT = (LAST + 0.5) * G, CUT = [RIGHT + 271, 100];
const f = (n) => mod(Math.floor(n + 1e-6), 4) < 2, f31 = (n) => mod(n, 4) === 0;
/** Is the blue yarn on top at column i, row r? Each row starts k threads later than the one below. */
export const over = (i, r, k = 1) => f(i - k * (r - PIVOT));
/** Which way the wide cloth leans at column i: one way for a long stretch, then the other way and back every 16 threads. */
export const lean = (i) => (i < 88 || mod(Math.floor((i - 88) / 16), 2) ? 1 : -1);

// ---- a few rows in thick yarn. Each blue yarn moves the white threads aside as it comes to them
const LIFT = R * 0.9, kept = new Map();
const tail = (x, r, d) => { const h = (n) => hash(r + 200, n), l = d > 0 ? 26 + 30 * h(1) : 14 + 12 * h(0); return bend([[0, 0], [l * 0.5, 3 * (h(5) - 0.4)], [l, 12 * (h(7) - 0.35)]].map(([a, b]) => [x + d * a, b - r * G]), 5); }; // the loose end of row r
const blue = (r) => r * 17;
export function rows(g, look, n) {
  const m = Math.ceil(n - 1e-3), t = m ? n - m + 1 : 1; if (t > 0.999 && !kept.has(m)) kept.set(m, build(look, m, 1));
  const { list, to } = t > 0.999 ? kept.get(m) : build(look, m, t); yarns(g, look, list, { shadow: 6, to });
}
function build(look, m, t) {
  const ease = (x0, y0, a, x1, y1, b) => range(6, (k) => [lerp(x0, x1, (k + 1) / 6), lerp(y0, y1, (k + 1) / 6), lerp(a, b, smooth((k + 1) / 6))]);
  const wefts = range(m, (r) => { const z = range(COLS, (i) => (over(i, r) ? LIFT : -LIFT)), y = -r * G; return [...tail(-G / 2, r, -1).reverse(), ...z.flatMap((q, i) => ease((i - (i ? 1 : 0.5)) * G, y, i ? z[i - 1] : 0, i * G, y, q)), ...tail((COLS - 0.5) * G, r, 1)]; });
  const now = m ? t * long(wefts[m - 1]) : 0, first = m ? long(tail(-G / 2, m - 1, -1)) + G / 2 : 0, aside = (i, r) => (r < m - 1 || t >= 1 ? 1 : smooth(part(now, first + i * G - 40, first + i * G - 6)));
  const warps = range(COLS, (i) => { const z = range(ROWS + 1, (r) => (r < m ? (over(i, r) ? -LIFT : LIFT) * aside(i, r) : 0)); return [[i * G, 420, 0], [i * G, G, 0], ...z.flatMap((q, r) => ease(i * G, (1 - r) * G, r ? z[r - 1] : 0, i * G, -r * G, q)), [i * G, -468, 0]]; });
  return { list: [...warps.map((pts, i) => ({ pts, color: i % 2 ? look.wool : shade(look.wool, -0.02), start: i * 9, fuzz: 0.6 })), ...wefts.map((pts, r) => ({ pts, color: look.yarn, start: blue(r) }))], to: [...warps.map(() => 1e9), ...wefts.map((_, r) => (r === m - 1 && t < 0.999 ? now : 1e9))] };
}
/** The stairs: up beside a float, across to the next one, up again. n: how many rows. */
export const stairs = (n) => { const p = [[-G / 2, G / 2]]; for (let r = 0; r < n; r++) { const t = clamp(n - r), y = (0.5 - r) * G; if (r) p.push([(r - 1.5 + Math.min(1, t * 2)) * G, y]); if (!r || t > 0.5) p.push([(r - 0.5) * G, y - G * (r ? t * 2 - 1 : t)]); } return p; };

// ---- the wide cloth, with loose ends down both sides. It grows out from the thick rows: first up and down along the white threads, then sideways
const PATCH = [-G / 2, (0.5 - ROWS) * G, (COLS - 0.5) * G, G / 2], FULL = [-16.5 * G, -119.5 * G, RIGHT, 70.5 * G], frame = ([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]];
export const grown = (w) => { const up = part(w, 0, 0.5) ** 1.5; return PATCH.map((v, i) => lerp(v, FULL[i], [smooth(part(w, 0.05, 0.5)), up, part(w, 0.05, 0.6) ** 1.6, up][i])); };
/** Everything but the cloth, plus the thick rows: where rows() may draw while the cloth grows around them. */
export const around = (box, left) => [frame([-1e4, -1e4, 1e4, 1e4]), frame(box), ...left];
/** What is left of the thick rows while the fine cloth takes over, one slanted line after another. t: 0 to 1. */
export const still = (t) => { const [a, b, c, d] = PATCH, u = ([x, y]) => x + y - lerp(a + b, c + d, t), P = frame(PATCH), out = []; if (t <= 0) return [P]; P.forEach((p, i) => { const q = P[(i + 1) % 4], m = u(p), n = u(q); if (m >= 0) out.push(p); if (m * n < 0) out.push([lerp(p[0], q[0], m / (m - n)), lerp(p[1], q[1], m / (m - n))]); }); return out.length > 2 ? [out] : []; };
/** detail: 1 draws each thread rounded once it is large enough on the screen. That sweeps across the cloth along its slant. */
export function piece(g, look, box, slant, left, detail) {
  const [x0, y0, x1, y1] = box, v = g.env.view, q = G / g.px, near = clamp((q - 25) / 8) * detail, patch = left.length > 0, ends = [], [, , r0, r1] = cells(box, v);
  g.poly(frame([x0 + 11, y0 + (patch ? 0 : 9), x1 + 11, y1]), { fill: look.shadow, alpha: 0.2 });
  for (let r = r0; r <= r1; r++) for (const d of [-1, 1]) { const x = d < 0 ? x0 : x1, y = -r * G; if (y > y0 && y < y1 && x > v[0] - 60 && x < v[2] + 60 && !(patch && r >= 0 && r < ROWS && Math.abs(x - PATCH[d + 1]) < 0.5)) ends.push([tail(x, r, d), r, d]); }
  if (q > 14) for (const [p, r, d] of ends) yarn(g, look, d < 0 ? [...p].reverse() : p, { color: look.yarn, start: blue(r) + (d < 0 ? 0 : long(tail(0, r, -1)) + COLS * G) }); else g.line(ends.map((e) => e[0]), { stroke: dusk(look, look.yarn, 0.35), thick: 11, cap: "round" }).line(ends.map((e) => e[0]), { stroke: look.yarn, thick: 8.4, cap: "round" });
  const paint = (b) => {
    const [i0, i1, r0, r1] = cells(b, v);
    if (near < 1) { // far away: blue cloth with the white floats laid on it, column by column
      const X0 = (i0 - 0.5) * G, X1 = (i1 + 0.5) * G, runs = [], across = (n, up) => range(n, (j) => [[X0, (up - r0 - j) * G], [X1, (up - r0 - j) * G]]); g.poly(frame(b), { fill: look.yarn }).line(across(r1 - r0 + 2, 0.5), { stroke: dusk(look, look.yarn, 0.5), width: Math.max(1, q * 0.07), alpha: 0.5 }); if (q > 12) g.line(across(r1 - r0 + 1, -0.18), { stroke: shade(look.yarn, 0.5), thick: G * 0.1, alpha: 0.5 * clamp((q - 12) / 8) });
      for (let i = i0; i <= i1; i++) for (let r = r0, from = null, k = slant(i); r <= r1 + 1; r++) { const up = r <= r1 && !over(i, r, k); if (up && from === null) from = r; if (!up && from !== null) { runs.push([[i * G, (0.44 - from) * G], [i * G, (0.56 - r) * G]]); from = null; } }
      g.line(runs.map((l) => l.map(([x, y]) => [x + 1.6, y + 1.6])), { stroke: dusk(look, look.yarn, 0.55), thick: G * 0.9, cap: "butt" }).line(runs, { stroke: look.wool, thick: G * 0.86, cap: "butt" }).line(runs.map((l) => l.map(([x, y]) => [x + G * 0.3, y])), { stroke: dusk(look, look.wool, 0.22), thick: G * 0.22, cap: "butt" });
    }
    const c = lerp(v[0] + v[1], v[2] + v[3], near), L = 1e4; if (near > 0) g.with({ clip: [[c + L, -L], [c - L, L], [c - 3 * L, -L], [c - L, -3 * L]] }, () => cloth(g, look, { cols: i1 - i0 + 1, rows: r1 - r0 + 1, map: (a, b) => [(i0 - 0.5 + a) * G, (b - r1 - 0.5) * G], over: (a, b) => over(i0 + a, r1 - b, slant(i0 + a)), warp: look.wool, weft: look.yarn, detail: -8 }));
  };
  g.with({ clip: [frame(box), ...left], rule: "evenodd" }, () => paint(box));
}
/** The columns and rows of a piece of cloth that can be seen. */
const cells = ([x0, y0, x1, y1], v) => { const at = (x) => Math.floor(x / G + 0.5); return [Math.max(-16, at(Math.max(x0, v[0])) - 1), Math.min(LAST, at(Math.min(x1, v[2])) + 1), Math.max(-70, at(-Math.min(y1, v[3])) - 1), Math.min(119, at(-Math.max(y0, v[1])) + 1)]; };

// ---- cut open: how close threads can lie when a blue yarn has to pass between them. All yarns are as thick as each other and touch. Both pieces are the same length.
const Q = R * 2, SIX = [-60, -36, -12, 12, 36, 60], EIGHT = [-60, -48, -24, -12, 12, 24, 48, 60];
const PASS = [SIX.flatMap((c, k) => arc(c, k % 2 ? -1 : 1, -1, 1)), EIGHT.flatMap((c, k) => arc(c, k % 4 < 2 ? 1 : -1, k % 2 ? 0 : -1, k % 2 ? 1 : 0))].map((mid) => { const end = bend([[72, 0], [75, -5], [83, -8], [95, -6]], 6); return [...end.map(([x, y]) => [-x, -y]).reverse(), ...mid, ...end].filter((p, k, a) => !k || Math.hypot(p[0] - a[k - 1][0], p[1] - a[k - 1][1]) > 0.01); });
function arc(c, up, a, b) { return range(9, (k) => { const t = lerp(a, b, k / 8) * (Math.PI / 2); return [c + Q * Math.sin(t), -up * Q * Math.cos(t)]; }); }
/** Both pieces slide out from under the wide cloth, one after the other. On an upright phone they stand on end, side by side. */
export function pieces(g, look, open, tall) {
  for (const two of [0, 1]) {
    const e = smooth(part(open, 0.12 + two * 0.18, 0.82 + two * 0.18)), c = [lerp(RIGHT - 140, CUT[0] + (tall ? [-31, 27][two] : 0), e), CUT[1] + (tall ? 0 : [-34, 32][two])], at = ([x, y]) => (tall ? [c[0] + y, c[1] + x] : [c[0] + x, c[1] + y]), w = 72 * smooth(part(open, 0.72 + two * 0.12, 0.88 + two * 0.12)), name = ["plain weave", "twill"][two], n = [6, 8][two];
    yarn(g, look, PASS[two].map(at), { color: look.yarn, shadow: 5 }); for (const x of [SIX, EIGHT][two]) cut(g, look, at([x, 0]), R * 0.97, look.wool);
    if (w > 1) { g.dim(at([-w, tall ? 25 : -20]), at([w, tall ? 25 : -20]), tall ? null : `${name}: ${n} threads`, { above: true, size: 15, alpha: w / 72 }); if (tall) g.label(`${name}\n${n} threads`, at([-107, 0]), { size: 14, alpha: w / 72 }); }
  }
}

// ---- jeans: each blue thread runs down the leg, over three white ones and under one. Turned up, the inside shows.
const C = 3.8, LEGS = [{ top: 118, foot: 100, a: 84, b: 73, n: 40, hem: 74, seam: 1 }, { top: 308, foot: 330, a: 84, b: 73, n: 40, hem: 86, seam: -1 }], TOP = -420, CUFF = 57;
const bow = (t) => Math.sin(1.1 * t) / Math.sin(1.1), side = (L, y) => { const u = (y - TOP) / (L.hem - TOP); return [lerp(L.top, L.foot, smooth(u)) + 3 * Math.sin(y / 47 + L.top), lerp(L.a, L.b, u)]; };
export function jeans(g, look, env) {
  const blues = range(5, (k) => shade(look.yarn, [-0.1, 0, 0.05, 0.1, 0.17][k])), blue = (i) => blues[Math.floor(hash(i, 11) * 5)], white = mix(look.wool, look.ground, 0.06);
  for (const [q, L] of LEGS.entries()) {
    const pt = (t, y, o = 0) => { const [c, w] = side(L, y); return [c + (w + o) * bow(t), y + 2.5 * (1 - t * t)]; }, rim = (y0, y1, o) => [...range(13, (k) => pt(k / 6 - 1, y0, o)), ...range(25, (k) => pt(1, lerp(y0, y1, k / 24), o)), ...range(13, (k) => pt(1 - k / 6, y1, o)), ...range(25, (k) => pt(-1, lerp(y1, y0, k / 24), o))], n = L.n, H = Math.round((L.hem - 4 - TOP) / C), h = Math.round(CUFF / C), y1 = L.hem - CUFF;
    const round = (y0, yb, o) => { const [a, b] = [pt(-1, (y0 + yb) / 2, o), pt(1, (y0 + yb) / 2, o)], S = look.shadow; g.poly(rim(y0, yb, o), { fill: g.linear(a, b, [[0, alpha(S, 0.2)], [0.12, alpha(S, 0.03)], [0.35, alpha(S, 0)], [0.72, alpha(S, 0.1)], [1, alpha(S, 0.46)]]) }); };
    g.with({ alpha: 0.16 }, () => g.poly(rim(TOP, L.hem, 3).map(([x, y]) => [x + 13, y + 9]), { fill: look.shadow }));
    cloth(g, look, { cols: n, rows: H, map: (u, v) => pt((2 * u) / n - 1, TOP + v * C), over: (i, j) => f31(i + j), warp: blue, weft: white, detail: -8 });
    // soft folds above the turned-up part
    for (const [y, d, l] of [[y1 - 26, 1, 0.9], [y1 - 52, -1, 0.7], [y1 - 90, 1, 0.55], [y1 - 170, -1, 0.6]]) { const p = range(13, (k) => pt(d * lerp(1, 1 - 2 * l, k / 12), y - 16 * Math.sin((k / 12) * 1.7) * d)); g.with({ clip: rim(TOP, L.hem, 0) }, () => { for (const w of [15, 9, 4]) g.line(p, { stroke: look.shadow, thick: w, alpha: 0.055, cap: "round" }); g.line(p.map(([x, z]) => [x, z - 8]), { stroke: shade(look.yarn, 0.6), thick: 7, alpha: 0.1, cap: "round" }); }); }
    round(TOP, L.hem, 0); g.line([range(60, (k) => pt(-1, lerp(TOP, y1, k / 59))), range(60, (k) => pt(1, lerp(TOP, y1, k / 59)))], { stroke: look.edge, width: 1.3 });
    for (const o of [0.86, 0.79]) g.line(range(80, (k) => pt(L.seam * o, lerp(TOP, y1, k / 79))), { stroke: look.ochre, thick: 1.5, dash: [4.4, 1.7], cap: "butt" });
    // the turned-up part: the inside of the cloth, so mostly white, with its slant the other way
    g.with({ clip: rim(TOP, y1, 0), alpha: 0.4 }, () => g.poly([...range(13, (k) => pt(k / 6 - 1, y1 - 9)), ...range(13, (k) => pt(1 - k / 6, y1 + 9))], { fill: g.linear([0, y1 - 8], [0, y1 + 3], [[0, alpha(look.shadow, 0)], [1, look.shadow]]) }));
    const inside = { cols: n, rows: h, map: (u, v) => pt((2 * u) / n - 1, y1 + v * (CUFF / h), 5), warp: blue, weft: white, detail: -8 };
    cloth(g, look, { ...inside, over: (i, j) => !f31(i - j + 2) });
    // the seam inside, with the finished edges of the cloth and their red thread
    const sx = -L.seam * 0.34, strip = (a, b) => [...range(9, (k) => pt(a, lerp(y1, L.hem, k / 8), 5)), ...range(9, (k) => pt(b, lerp(L.hem, y1, k / 8), 5))];
    for (const d of [-1, 1]) { const e = strip(sx, sx + d * 0.15); g.poly(e, { fill: shade(look.wool, d < 0 ? 0.1 : -0.04), stroke: dusk(look, look.wool, 0.6), width: 0.9 }); g.line(range(13, (k) => pt(sx + d * 0.098, lerp(y1, L.hem, k / 12), 5)), { stroke: look.madder, thick: 1.7, dash: [3.2, 0.8], cap: "butt" }); g.line(range(Math.floor(CUFF / 2.6), (k) => { const y = y1 + 1 + k * 2.6; return [pt(sx + d * 0.012, y, 5), pt(sx + d * 0.075, y, 5)]; }), { stroke: dusk(look, look.wool, 0.5), width: 0.7, alpha: 0.6 }); }
    // its hem: the cloth folded once more, blue side out, and sewn
    const hem = 11.4; cloth(g, look, { ...inside, rows: 3, map: (u, v) => pt((2 * u) / n - 1, y1 + (v * hem) / 3, 5.6), over: (i, j) => f31(i + j) });
    const low = range(25, (k) => pt(k / 12 - 1, y1 + hem, 5.6)); g.line(low.map(([x, y]) => [x, y + 1.2]), { stroke: look.shadow, thick: 2.4, alpha: 0.3, cap: "butt" }).line(low, { stroke: look.edge, width: 1 }).line(range(60, (k) => pt(k / 29.5 - 1, y1 + hem - 3, 5.6)), { stroke: look.ochre, thick: 1.6, dash: [4.4, 1.7], cap: "butt" });
    round(y1, L.hem, 5); g.poly(rim(y1, L.hem, 5), { stroke: look.edge, width: 1.4 });
  }
}
