// A stone hall roofed with a barrel vault, cut open at the front and seen in perspective.
// The cut is the plane y = 0 and is drawn at true size, so page point [x, -z] lies on it, as in the rest of the field. Everything behind it shrinks toward the eye point.
// The hall is a row of arches, each 100 units deep, standing on walls of cut stone.
import { add, clamp, cubic, hash, lerp, mod, phase, rad, range, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { blocks, HS, r, R, RHO, STONES } from "./_vault-fall.mjs";
import { person } from "./parts.mjs";

export { HS, r, R };
export const ONE = 100, ROWS = 18;                      // depth of one arch, and how many the whole hall has
const CENTER = [0, HS], SUN = [1, 0.04, -0.5];           // the way the sunlight falls: to the right, a little away, and down

// ---- The push ----------------------------------------------------------------------------------------------------------------
/** The push at the crown (tons for each meter of roof) and its height above the feet of the arch. This is the least push the roof can stand with, which it settles to when its walls give a little. */
export const H = 3.91, Z0 = 467;
const slice = (th) => { const W = ((R * R - r * r) / 2) * th * RHO, x = (((2 / 3) * (R ** 3 - r ** 3)) / (R * R - r * r)) * (th > 1e-6 ? (1 - Math.cos(th)) / th : 0); return [W, x]; };
export const V = slice(Math.PI / 2)[0];                 // weight of half the roof, per meter
/** The line of push through the right half of the hall, from the crown to the ground: [x, z, tons]. T: how thick the wall is. */
export function push(T) {
  const roof = range(31, (i) => { const th = rad(3 * i), [W, x] = slice(th), s = Math.sin(th), c = Math.cos(th), q = (H * Z0 + W * x) / (W * s + H * c); return [q * s, HS + q * c, Math.hypot(H, W)]; }), foot = roof.at(-1)[0] - r;
  const line = [...roof, ...range(24, (i) => { const down = (HS * (i + 1)) / 24, W = T * down * RHO; return [r + (V * foot + H * down + (W * T) / 2) / (V + W), HS - down, Math.hypot(H, V + W)]; })];
  return line.map((q, i) => (Math.abs(i - 30) < 4 ? [0, 1, 2].map((n) => [-2, -1, 0, 1, 2].reduce((s, m) => s + line[i + m][n] / 5, 0)) : q)); // no corner where it enters the wall
}
/** Below the ground the push fans out: equal shares, together as wide as the band, which fade as the earth takes them up. k: 1 for the right wall, -1 for the left. */
export function roots(g, look, path, k, F, a) {
  if (a <= 0) return; const [x, , tons] = path.at(-1), q = path.at(-4), aim = Math.atan2(x - q[0], q[1] - path.at(-1)[1]), n = g.env.tall ? 5 : 9, wide = (tons * F) / Math.cos(aim), thick = Math.max(wide / n, 1.4 * g.px), go = (v) => [k * Math.sin(v), Math.cos(v)];
  const lines = range(n, (i) => { const v = (i - (n - 1) / 2) / (n / 2), p = [k * (x + v * wide * 0.5), -4], b = add(p, go(aim), 40), u = aim * 0.85 + v * 0.62; return [...cubic(p, add(p, go(aim), 26), add(b, go(u), 20), add(b, go(u), 90), 9), add(b, go(u), 620)]; }), fade = (c, o) => g.linear([0, 100], [0, 430], [[0, alpha(c, o * a)], [1, alpha(c, 0)]]);
  g.with({ clip: [[-6000, 0], [6000, 0], [6000, 3000], [-6000, 3000]] }, () => g.line(lines, { stroke: fade(look.linen, 0.85), thick: thick + 3 * g.px, cap: "butt" }).line(lines, { stroke: fade(look.load, 1), thick, cap: "butt" }));
}
/** Where the push meets the ground, measured from the inside face of the wall. Past T it is outside, and the wall goes over. */
export const lands = (T) => push(T).at(-1)[0] - r;

// ---- The eye -----------------------------------------------------------------------------------------------------------------
/** eye: { x, z, d }: where you stand in front of the cut. Returns the page point of a space point [x, y, z]. */
export const seen = (eye) => ([x, y, z = 0]) => { const k = eye.d / (eye.d + y); return [eye.x + (x - eye.x) * k, -(eye.z + (z - eye.z) * k)]; };
const LIGHT = [-0.5, 0.86];
const tone = (n, color, more = 0) => shade(color, lerp(-0.4, 0.12, clamp((n[0] * LIGHT[0] + n[1] * LIGHT[1] + 0.7) / 1.7)) + more);
/** How dark it is inside, a distance y from the front of a hall that is `long` deep: light comes in at both ends. */
const gloom = (y, long) => -0.36 * phase(y, 0, 520) * (1 - 0.8 * phase(y, long - 420, long));

const arcs = (q, a, b, n) => range(n + 1, (i) => [q * Math.cos(lerp(a, b, i / n)), HS + q * Math.sin(lerp(a, b, i / n))]);
/** The fronts to draw: like blocks(), with rounder curves. kind: 1 is the inside of the roof, 2 its outside, 0 a joint. */
const RING = range(STONES, (i) => { const a = Math.PI - (i * Math.PI) / STONES, b = a - Math.PI / STONES; return { pts: [...arcs(r, b, a, 4), ...arcs(R, a, b, 4)], kinds: [1, 1, 1, 1, 0, 2, 2, 2, 2, 0], i }; });
const moved = (f) => { if (!f) return (p) => p; const c = Math.cos(f.turn), s = Math.sin(f.turn); return ([x, z]) => [f.to[0] + (x - f.c[0]) * c - (z - f.c[1]) * s, f.to[1] + (x - f.c[0]) * s + (z - f.c[1]) * c]; };

/** One long block: a front shape [[x, z]...] (clockwise or not) pulled back from y0 to y1. */
function prism(g, look, S, o) {
  const { pts, y: [y0, y1], color, dark = 0, front = true, kinds, joint = 0.5, ghost = 0 } = o, { eye, p } = S, n = pts.length; let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const w = area < 0 ? -1 : 1, base = ghost ? mix(color, look.ground, ghost) : color, lines = [], near = pts.map(([x, z]) => p([x, y0, z])), far = pts.map(([x, z]) => p([x, y1, z]));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = pts[i], b = pts[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = [((b[1] - a[1]) / l) * w, ((a[0] - b[0]) / l) * w], k = kinds ? kinds[i] : 3; if (k === 0 && !o.loose) continue;
    if ((eye.x - a[0]) * m[0] + (eye.z - a[1]) * m[1] <= 0) continue;
    const c = tone(m, base, k === 1 || k === 4 ? dark : 0); g.poly([near[i], near[j], far[j], far[i]], { fill: c, stroke: c, width: 0.7 });
    if (kinds) { if (kinds[(i + n - 1) % n] !== k) lines.push([near[i], far[i]]); if (kinds[j] !== k) lines.push([near[j], far[j]]); } else lines.push([near[i], far[i]], [near[j], far[j]]);
    lines.push([near[i], near[j]], [far[i], far[j]]);
  }
  // the courses of a block of wall, so that it looks the same when it starts to move
  if (o.course) { const at = (u, v) => add(add(pts[0], [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]], u), [pts[3][0] - pts[0][0], pts[3][1] - pts[0][1]], v), row = (u, v, d = 0) => [p([...at(u, v)].toSpliced(1, 0, y0 + d)), p([...at(u, v)].toSpliced(1, 0, y1))], sees = (u, m) => (eye.x - at(u, 0.5)[0]) * m[0] + (eye.z - at(u, 0.5)[1]) * m[1] > 0, e = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), m = [(pts[0][0] - pts[1][0]) / e, (pts[0][1] - pts[1][1]) / e], u = sees(0, m) ? 0 : sees(1, [-m[0], -m[1]]) ? 1 : -1, thin = [];
    if (u === 0 && o.course === 3) { const c = tone(m, mix(look.slate, look.ground, ghost), dark), b = [row(0, 1 - 32 / 150), row(0, 1)]; g.poly([b[0][0], b[0][1], b[1][1], b[1][0]], { fill: c, stroke: c, width: 0.5 }); thin.push(b[0]); }
    if (u >= 0) thin.push(row(u, 1 / 3), ...(u === 0 && o.course === 3 ? [] : [row(u, 2 / 3)])); if (thin.length) g.line(thin, { stroke: look.edge, width: 0.7, alpha: 0.42 }); }
  if (lines.length) g.line(lines, { stroke: look.edge, width: 0.8, alpha: joint });
  if (front) { g.poly(near, { fill: shade(base, 0.03), stroke: look.edge, width: 1.1 }); if (!o.plain && y0 < 150) pecks(g, near, base, o.seed ?? 0);
    if (o.course) { const at = (u, v) => p([...add(add(pts[0], [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]], u), [pts[3][0] - pts[0][0], pts[3][1] - pts[0][1]], v)].toSpliced(1, 0, y0)), n = Math.max(1, Math.round(Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) / 90)); g.line([[at(0, 1 / 3), at(1, 1 / 3)], [at(0, 2 / 3), at(1, 2 / 3)], ...range(3).flatMap((c) => { const odd = (c + o.course - 1) % 2; return range(n - (odd ? 0 : 1), (q) => { const u = (q + (odd ? 0.5 : 1)) / n; return [at(u, c / 3), at(u, (c + 1) / 3)]; }); })], { stroke: look.edge, width: 0.8, alpha: 0.55 }); }
  }
}
/** Chisel marks on a cut face. */
function pecks(g, pts, color, seed) {
  const c = pts.reduce((a, p) => add(a, p, 1 / pts.length), [0, 0]), size = Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]))) / g.px; if (size < 26) return;
  const n = clamp(Math.round(size / 4), 6, 60), dark = [], pale = [];
  for (let i = 0; i < n; i++) { const a = pts[Math.floor(hash(i, seed) * pts.length)], b = pts[Math.floor(hash(i, seed + 5) * pts.length)], u = hash(i, seed + 1), v = 0.9 * Math.sqrt(hash(i, seed + 2)), e = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], q = [lerp(c[0], e[0], v), lerp(c[1], e[1], v)], l = 1 + 3 * hash(i, seed + 3), t = -0.9 + 0.4 * spread(i, seed + 4); (i % 4 ? dark : pale).push([q, [q[0] + l * Math.cos(t), q[1] + l * Math.sin(t)]]); }
  g.line(dark, { stroke: shade(color, -0.45), width: 1, alpha: 0.4 }).line(pale, { stroke: shade(color, 0.7), width: 1.2, alpha: 0.8 });
}

// ---- The hall ----------------------------------------------------------------------------------------------------------------
const WIN = { every: 4, first: 1, half: 21, low: 190, top: 350 }; // narrow windows: one in every fourth arch
/** What is left of the sunlight once it has come through a wall this thick: the wall cuts off the top of it. */
const ray = (y, wide, T) => { const h = WIN.half * wide, top = WIN.top + h + T * SUN[2], q = 8; return [[y - h + T * SUN[1], WIN.low], [y + h, WIN.low], [y + h, top - q], [y + h - q, top], [y - h + T * SUN[1] + q, top], [y - h + T * SUN[1], top - q]]; };
const opening = (y, wide = 1) => { const h = WIN.half * wide, a = [[-h, WIN.low], [h, WIN.low], ...range(9, (i) => [h * Math.cos((i / 8) * Math.PI), WIN.top + h * Math.sin((i / 8) * Math.PI)])]; return a.map(([q, z]) => [y + q, z]); };
/** Draw it.
 *  o: { eye, long: how many arches stand, T: thickness of the walls, windows: 0-1 how far they are open, sun: 0-1, fall: (row) => blocks from fallen() or null, raise: (row, stone) => how far a stone hangs above its place (stone 0 is the foot, 6 the top),
 *       gap: 0-1 a wide window at the front, cut through its middle,
 *       extra: [{ pts, y, color }] other blocks, or [{ pts, y, draw }] things that draw themselves once what is behind them is there, walk: { x, y, h, step } a person, floor: 0-1, dim: 0-1 how dark it gets inside } */
export function hall(g, look, o) {
  const { eye, T = 200, windows = 0, sun = 0, raise = () => 0, gap = 0, extra = [], dim = 1, floor = 1 } = o, p = seen(eye), S = { eye, p }, long = Math.max(1, o.long), rows = Math.ceil(long - 0.001), deep = rows * ONE, inside = (1 - phase(Math.abs(eye.x), 220, r)) * (1 - phase(eye.z, HS + 60, HS + r)); // 1 when you look straight in, 0 from outside or above
  const dark = (y) => gloom(y, deep) * dim * phase(long, 2, 8);
  // the ground around it, which pales with distance
  const g0 = p([0, 0, 0])[1], g1 = p([0, 2600, 0])[1], X = 6000; if (g0 - g1 > 1) g.poly([[-X, g0], [X, g0], [X, g1], [-X, g1]], { fill: g.linear([0, g0], [0, g1], [[0, mix(look.earth, look.ground, 0.45)], [0.45, mix(look.earth, look.ground, 0.8)], [1, look.ground]]) });
  const hole = [[-r, 0], [r, 0], ...arcs(r, 0, Math.PI, 24)];
  const light = (o.light ?? 1) * inside * phase(long, 3, 6); if (light > 0) { const q = hole.map(([x, z]) => p([x, deep, z])), mid = p([0, deep, 0]); g.poly(q, { fill: g.linear([0, mid[1] - 2 * r * (eye.d / (eye.d + deep))], mid, [[0, mix(look.linen, look.ground, 0.25)], [0.62, look.linen], [1, mix(look.linen, look.earth, 0.35)]]), alpha: light }); }
  // paving
  if (floor > 0.01) for (let j = rows - 1; j >= 0; j--) { const joints = [], y0 = j * ONE, y1 = y0 + ONE * clamp(long - j, 0.01, 1); for (let i = 0; i < 8; i++) { const x0 = -r + i * 100, q = [[x0, y0], [x0 + 100, y0], [x0 + 100, y1], [x0, y1]].map(([x, y]) => p([x, y, 0])), c = shade(mix((i + j) % 2 ? look.stone : look.slate, look.earth, 0.18), 0.05 * spread(i * 31 + j, 2) + dark(y0) * 0.9); g.poly(q, { fill: c, stroke: c, width: 0.6, alpha: floor }); joints.push([q[0], q[1]], [q[1], q[2]]); } g.line(joints, { stroke: look.edge, width: 0.7, alpha: 0.4 * floor }); }
  const lit = range(rows).filter((j) => mod(j - WIN.first, WIN.every) === 0);
  if (sun > 0.01 && windows > 0.01) for (const j of lit) { const q = ray(j * ONE + 50, windows, T).map(([y, z]) => { const k = z / -SUN[2]; return p([-r + SUN[0] * k, y + SUN[1] * k, 0]); }); g.poly(q, { fill: look.linen, alpha: 0.82 * sun }); }
  g.line([p([-r, 0, 0]), p([r, 0, 0])], { stroke: look.edge, width: 1.2 });
  const bins = range(rows, () => []); for (const e of extra) bins[clamp(Math.floor(e.y[0] / ONE), 0, rows - 1)].push(e);
  for (let j = rows - 1; j >= 0; j--) {
    const a = clamp(long - j), y0 = j * ONE + (1 - phase(a, 0, 1)) * 260, y1 = y0 + ONE, d = dark(y0), fell = o.fall?.(j), loose = !!fell, cut = loose || j === 0 || a < 1, off0 = (i) => raise(i, 0) + raise(i, 6) > 0.5, front = cut || off0(j) || off0(j - 1), list = [], ghost = 1 - phase(a, 0, 0.7), color = j % 2 ? look.slate : look.stone;
    if (o.walk && Math.floor(o.walk.y / ONE) === j) { const w = o.walk, at = p([w.x, w.y, 0]), k = eye.d / (eye.d + w.y); if (w.shadow) g.poly([[w.x - 16, w.y], [w.x + 16, w.y], [w.x + 30, w.y - w.shadow], [w.x - 30, w.y - w.shadow]].map(([x, y]) => p([x, Math.max(y, 2), 0])), { fill: g.linear(at, p([w.x, w.y - w.shadow, 0]), [[0, alpha(look.shadow, 0.6)], [1, alpha(look.shadow, 0)]]) }); person(g, look, at, { h: 172 * k, step: w.step, face: w.face ?? 1, coat: w.coat }); }
    for (const s of RING) { const h = raise(j, Math.min(s.i, STONES - 1 - s.i)); if (h > 1900) continue; const f = moved(fell?.[s.i]); list.push({ pts: s.pts.map((q) => { const v = f(q); return [v[0], v[1] + h]; }), kinds: s.kinds, color: shade(color, 0.05 * spread(s.i * 7 + j * 31, 4)), dark: h > 60 ? 0 : d, front, loose: loose || off0(j), seed: s.i + j * 20 }); }
    for (const k of [-1, 1]) if (loose) for (let i = 0; i < 3; i++) list.push({ pts: [[k * r, i * 150], [k * (r + T), i * 150], [k * (r + T), i * 150 + 150], [k * r, i * 150 + 150]].map(moved(fell[STONES + (k > 0 ? 3 : 0) + i])), color: shade(look.stone, 0.05 * spread(i + j * 9, 8)), front: true, seed: 40 + i + j * 20, kinds: [5, 6, 7, 4], dark: d, loose: true, course: i + 1 });
    else list.push({ wall: k, bare: raise(j, 0) > 1 });
    for (const e of bins[j]) list.push({ ...e, plain: true });
    // far from your line of sight first, so that what stands in front covers what is behind it
    const row = () => {
    const off = (e) => { if (e.off != null) return e.off; const c = e.wall ? [e.wall * (r + T / 2), HS / 2] : e.pts.reduce((m, q) => add(m, q, 1 / e.pts.length), [0, 0]); return Math.hypot(c[0] - eye.x, c[1] - eye.z); };
    for (const e of list.map((e) => [off(e), e]).sort((m, n) => n[0] - m[0]).map((m) => m[1])) {
      if (e.draw) { e.draw(p); continue; }
      if (!e.wall) { prism(g, look, S, { y: [y0, y1], ghost, ...e }); continue; }
      const w = () => wall(g, look, S, { k: e.wall, T, j, y0, y1, d, front: cut, bare: e.bare, ghost, windows: mod(j - WIN.first, WIN.every) === 0 ? windows * (1 - clamp(gap * 9)) : 0 }), q = gap > 0.01 && j < 2 ? gapAt(S, e.wall, T, gap) : null;
      if (q) g.with({ clip: [[[-9000, -9000], [9000, -9000], [9000, 9000], [-9000, 9000]], ...q.holes], rule: "evenodd" }, w); else w();
    }
    };
    if (ghost > 0) g.with({ alpha: 1 - ghost }, row); else row(); // the arch at the far end comes out of the haze
  }
  if (gap > 0.01) for (const k of [-1, 1]) reveal(g, look, S, k, T, gap);
  // one clean outline where the roof turns out of sight
  const D = Math.hypot(eye.x, eye.z - HS), from = o.raise ? 7 : 0, to = Math.floor(long); if (D > R && !o.fall && to > from) for (const k of [-1, 1]) { const u = Math.atan2(eye.z - HS, eye.x) + k * Math.acos(R / D); if (u > 0 && u < Math.PI) g.line([from, to].map((j) => p([R * Math.cos(u), j * ONE, HS + R * Math.sin(u)])), { stroke: look.edge, width: 1.1 }); }
  // shafts of sunlight, strongest where they come in and near to you
  if (sun > 0.01 && windows > 0.01 && inside) for (const j of [...lit].reverse()) { const w = ray(j * ONE + 50, windows, T), far = w.map(([y, z]) => { const k = z / -SUN[2]; return p([-r + SUN[0] * k, y + SUN[1] * k, 0]); }), near = w.map(([y, z]) => p([-r, y, z])), a = sun * inside * lerp(0.5, 0.12, phase(j, 0, 9)), mid = (l) => l.reduce((m, q) => add(m, q, 1 / l.length), [0, 0]); g.poly(hull([...near, ...far]), { fill: g.linear(mid(near), mid(far), [[0, alpha(look.linen, a)], [1, alpha(look.linen, a * 0.25)]]) }); }
  return p;
}
/** Top of the wide window when it is open. */
export const HEAD = 400;
/** The wide window: where its hole shows, in the cut face and in the inside face of the wall. [y, z] along its head, which is a low arch. */
function gapAt({ p }, k, T, u) {
  const lo = lerp(250, 100, u), hi = lerp(250, HEAD, u), deep = 150 * u, a = k * r, b = k * (r + T), head = range(9, (i) => { const v = (i / 16) * Math.PI; return [deep * Math.sin(v), hi - 70 * u * (1 - Math.cos(v))]; });
  return { lo, hi, deep, a, b, head, holes: [[[a, 0, lo], [b + k * 9, 0, lo], [b + k * 9, 0, hi], [a, 0, hi]].map(p), [[a, 0, lo], [a, deep, lo], ...[...head].reverse().map(([y, z]) => [a, y, z])].map(p)] };
}
/** What you see through it: the sill, the far side of the hole and the underside of its head. */
function reveal(g, look, S, k, T, u) {
  const { eye, p } = S, { lo, deep, a, b, head, holes } = gapAt(S, k, T, u), far = head.at(-1)[1], h = HS / 9, lines = [], seam = { stroke: look.edge, width: 0.8, alpha: 0.5 };
  g.with({ clip: holes }, () => {
    if (eye.z > lo) g.poly([[a, 0, lo], [b, 0, lo], [b, deep, lo], [a, deep, lo]].map(p), { fill: shade(look.stone, 0.12) });
    g.poly([[a, deep, lo], [b, deep, lo], [b, deep, far], [a, deep, far]].map(p), { fill: shade(look.stone, -0.16) });
    for (let z = Math.ceil(lo / h) * h; z < far; z += h) lines.push([p([a, deep, z]), p([b, deep, z])], ...(Math.round(z / h) % 2 ? [0.5] : [0.25, 0.75]).map((v) => [p([lerp(a, b, v), deep, z]), p([lerp(a, b, v), deep, Math.min(z + h, far)])]));
    g.line(lines, seam);
    if (eye.z < head[0][1]) for (let i = 1; i < head.length; i++) { const [m, n] = [head[i - 1], head[i]], c = shade(look.stone, -0.34 + 0.02 * i); g.poly([[a, ...m], [b, ...m], [b, ...n], [a, ...n]].map(p), { fill: c, stroke: c, width: 0.6 }); }
    g.line([[p([a, deep, lo]), p([b, deep, lo])], [p([a, deep, far]), p([b, deep, far])], [p([a, deep, lo]), p([a, deep, far])], ], { ...seam, alpha: 0.8 });
  });
  g.line([[[a, 0, lo], [b, 0, lo]], [[a, 0, head[0][1]], [b, 0, head[0][1]]], [[a, 0, lo], [a, deep, lo], ...[...head].reverse().map((q) => [a, ...q])], [[b, 0, lo], [b, deep, lo], [b, deep, far]], head.map((q) => [b, ...q])].map((l) => l.map(p)), { stroke: look.edge, width: 1.2 });
}
/** One stretch of wall, 100 long: nine courses of stone, and perhaps a window. bare: nothing stands on it yet. */
function wall(g, look, S, { k, T, j, y0, y1, d, front, bare, ghost, windows }) {
  const { eye, p } = S, base = ghost ? mix(look.stone, look.ground, ghost) : look.stone, inner = k * r, outer = k * (r + T), rows = 9, h = HS / rows, seeIn = (eye.x - inner) * -k > 0, seeOut = (eye.x - outer) * k > 0;
  const quad = (x, a, b, z0, z1) => [[x, a, z0], [x, b, z0], [x, b, z1], [x, a, z1]].map(p);
  if (eye.z > HS) { const c = tone([0, 1], base); const from = bare ? inner : k * R; g.poly([[from, y0, HS], [outer, y0, HS], [outer, y1, HS], [from, y1, HS]].map(p), { fill: c, stroke: look.edge, width: 0.7 }); }
  for (const [see, x, n] of [[seeOut, outer, [k, 0]], [seeIn, inner, [-k, 0]]]) if (see) {
    const more = x === inner ? d : 0, lines = [], full = quad(x, y0, y1, 0, HS), c0 = tone(n, base, more); g.poly(full, { fill: c0, stroke: c0, width: 0.7 });
    for (let i = 0; i < rows; i++) { const z = i * h, half = i % 2 ? 50 : 0, c = shade(c0, 0.06 * spread(i * 13 + j * 7, 6)); if (x === inner && i === rows - 1) { const cc = tone(n, mix(look.slate, look.ground, ghost), more); g.poly(quad(x, y0, y1, z + 18, HS), { fill: cc, stroke: cc, width: 0.5 }); lines.push([p([x, y0, z + 18]), p([x, y1, z + 18])]); } else g.poly(quad(x, y0 + half, y1, z, z + h), { fill: c }); lines.push([p([x, y0, z]), p([x, y1, z])], [p([x, y0 + half, z]), p([x, y0 + half, z + (i === rows - 1 && x === inner ? 18 : h)])]); }
    lines.push([full[2], full[3]]); g.line(lines, { stroke: look.edge, width: 0.7, alpha: 0.42 });
    if (windows > 0.02) {
      const w = opening((y0 + y1) / 2, windows), near = w.map(([y, z]) => p([x, y, z])), far = w.map(([y, z]) => p([x === inner ? outer : inner, y, z]));
      g.with({ clip: near }, () => { g.poly(near, { fill: x === inner ? mix(tone([0, 1], base), look.linen, 0.35) : shade(look.slate, -0.6) }); if (x === inner) g.poly(far, { fill: shade(look.linen, 0.4) }).line([[near[0], far[0]], [near[1], far[1]], [...far, far[0]]], { stroke: look.edge, width: 0.8, alpha: 0.6 }); });
      g.poly(near, { stroke: look.edge, width: 1 });
    }
  }
  if (front) {
    const x0 = Math.min(inner, outer), x1 = Math.max(inner, outer), n = Math.max(1, Math.round(T / 90)), lines = [];
    g.poly([[x0, y0, 0], [x1, y0, 0], [x1, y0, HS], [x0, y0, HS]].map(p), { fill: shade(base, 0.03) });
    for (let i = 0; i < rows; i++) { const z = i * h, cuts = [x0, ...range(n - (i % 2 ? 0 : 1), (m) => lerp(x0, x1, (m + (i % 2 ? 0.5 : 1)) / n)), x1]; for (let m = 1; m < cuts.length; m++) { const q = [[cuts[m - 1], y0, z], [cuts[m], y0, z], [cuts[m], y0, z + h], [cuts[m - 1], y0, z + h]].map(p), c = shade(base, 0.03 + 0.06 * spread(m * 17 + i * 5 + k, 3)); g.poly(q, { fill: c }); pecks(g, q, c, m + i * 9 + (k > 0 ? 200 : 0)); if (m > 1) lines.push([q[0], q[3]]); } if (i) lines.push([p([x0, y0, z]), p([x1, y0, z])]); }
    g.line(lines, { stroke: look.edge, width: 0.8, alpha: 0.55 }).poly([[x0, y0, 0], [x1, y0, 0], [x1, y0, HS], [x0, y0, HS]].map(p), { stroke: look.edge, width: 1.2 });
  }
}
function hull(pts) { const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && c(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(s), ...half([...s].reverse())]; }

// ---- Timber ------------------------------------------------------------------------------------------------------------------
const plank = (a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(-(b[1] - a[1]) / l) * w / 2, ((b[0] - a[0]) / l) * w / 2]; return [[a[0] - m[0], a[1] - m[1]], [b[0] - m[0], b[1] - m[1]], [b[0] + m[0], b[1] + m[1]], [a[0] + m[0], a[1] + m[1]]]; };
/** The frame the stones are laid on: four arches of timber on posts, and boards across them. y: where it starts, n: how many arches deep. */
export function centering(look, y, eye, n = 3) {
  // it stands inside the arch: behind the stones whose outside you see, and in front of the rest
  const out = [], wood = (i) => shade(look.timber, 0.07 * spread(i, 3)), q = r - 24, D = Math.hypot(eye.x, eye.z - HS), base = D > r ? Math.sqrt(D * D - r * r) : 1, over = (u) => (eye.x - r * Math.cos(u)) * Math.cos(u) + (eye.z - HS - r * Math.sin(u)) * Math.sin(u) > 0;
  for (let m = 0; m <= n; m++) {
    const a = y + m * ONE - (m === n ? 22 : 0), Y = [a, a + 20], add1 = (pts, i, off) => out.push({ pts, y: Y, color: wood(i + m * 9), off: base + off / 1e5 });
    add1(plank([-r + 14, HS - 16], [r - 14, HS - 16], 30), 1, 900); add1(plank([0, HS], [0, HS + q - 26], 24), 2, 890);
    for (const k of [-1, 1]) { add1(plank([k * 14, HS + 8], [k * q * 0.68, HS + q * 0.68], 20), 3, 880); add1(plank([k * (r - 40), 0], [k * (r - 40), HS - 31], 28), 4, 870); add1(plank([k * 130, 0], [k * 130, HS - 31], 24), 5, 870); }
    range(6, (i) => add1([...arcs(q, ((i + 1) * Math.PI) / 6, (i * Math.PI) / 6, 5), ...arcs(q - 30, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6, 5)].map((v) => v), 6 + i, 860));
    if (m < n) range(26, (i) => { const u0 = (i * Math.PI) / 26, u1 = ((i + 0.94) * Math.PI) / 26; out.push({ pts: [...arcs(r - 3, u0, u1, 1), ...arcs(q, u1, u0, 1)], y: [a + 1, a + ONE], color: wood(i * 3 + m), off: base + (over((u0 + u1) / 2) ? 0.001 : 0.02), joint: 0.35 }); });
  }
  return out;
}
/** Timber props leaning against both walls, one for every third arch. a: 1 in place, 0 fallen flat on the ground. far: how far off they still are, on their way in. */
export const props = (look, T, rows, a, far = 0) => range(Math.ceil(rows / 3)).flatMap((i) => [-1, 1].flatMap((k) => {
  const x = k * (r + T + far * (1 + i * 0.35)), y = i * 3 * ONE + 30, foot = [x + k * 250, 16], top = [-242 * k, 368], turn = -k * (1 - a) * rad(121), c = Math.cos(turn), s = Math.sin(turn), tip = [foot[0] + top[0] * c - top[1] * s, foot[1] + top[0] * s + top[1] * c];
  return [{ pts: plank(foot, tip, 26), y: [y, y + 30], color: shade(look.timber, 0.06 * spread(i, k + 4)) }, { pts: [[x + k * 205, 0], [x + k * 295, 0], [x + k * 295, 14], [x + k * 205, 14]], y: [y - 14, y + 44], color: shade(look.timber, -0.12) }];
}));
