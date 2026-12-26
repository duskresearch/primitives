// Objects shared by the Joinery drawings. Wood here is a real solid: a piece is a list of blocks, cut with carve(), and the growth
// rings of the tree run through it, so every face, end and cut shows the grain that would really be there.
//   Units      1 unit is 1 millimeter. In a piece's own space x runs along the grain, y across the width, z through the thickness.
//   Shapes     box, prism, rod, turning, block (each gives one block)    carve, section, sliced (cut blocks)    a list of touching blocks is one piece
//   Joints     dovetails, fingers (what to cut away from each board)
//   Tree       tree (the rings), log, TREE (the rings of that log), ringLine
//   Wood       timbers (draw pieces: give everything that touches to ONE call, it sorts them), timber (one piece)    warm (get later pieces ready)
//   Weather    moved (how a piece swells, shrinks and cups when its moisture changes), MOVES (by how much)
//   Close up   straws
//   Tools      chisel, saw, barClamp, mallet: lists of pieces, spread into a timbers call: timbers(w, look, [board, ...saw({ at, turn })])
//   Metal      sheen (light on a flat polished face)
//   Fixings    screw, glueLine: they draw at once. To let wood hide them, wrap them in a piece: { blocks: [box(...)], draw: (v, look) => screw(v, look, {...}) }
//   Blue       chalk (filled strips), chalkArrow, trace (an outline): only for what moves, how far, and the room left
//   Shadow     cast (call it before timbers, with the same list)
// Work out blocks once, outside draw(): carve is slow, and the edges and grain are remembered for each list of blocks.
// Draw order: timbers() is sorted inside itself. Against other solids it counts as one thing, so draw in steps: timbers(w, ...); w.done(); w.box(...); w.done().
import { P, TAU, add, clamp, dist, hash, lerp, range, smooth, spread, sub, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { add3, mid3, space, turned, unit3 } from "../../engine/solid.mjs";

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], neg = (a) => [-a[0], -a[1], -a[2]];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const EPS = 1e-4;

// ---------------------------------------------------------------- Blocks: convex solids, given by their faces
const normalOf = (p) => { let x = 0, y = 0, z = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } return unit3([x, y, z]); };
/** Any convex solid from its faces: a list of polygons in space. */
export const block = (polys) => { const c = mid3(polys.flat()); return { faces: polys.map((q) => { let pts = q, n = normalOf(q); if (dot3(n, sub3(mid3(q), c)) < 0) { pts = [...q].reverse(); n = neg(n); } return { pts, n, d: dot3(n, pts[0]) }; }) }; };
/** A convex outline pushed from a to b along an axis. The outline is [y, z] for axis "x", [x, z] for "y" and [x, y] for "z". */
export const prism = (shape, axis, a, b) => {
  const at = { x: (q, t) => [t, q[0], q[1]], y: (q, t) => [q[0], t, q[1]], z: (q, t) => [q[0], q[1], t] }[axis], N = shape.length;
  return block([shape.map((q) => at(q, a)), shape.map((q) => at(q, b)), ...shape.map((q, i) => { const r = shape[(i + 1) % N]; return [at(q, a), at(r, a), at(r, b), at(q, b)]; })]);
};
/** box(x0, x1, y0, y1, z0, z1) */
export const box = (x0, x1, y0, y1, z0, z1) => prism([[y0, z0], [y1, z0], [y1, z1], [y0, z1]], "x", x0, x1);
/** A turned shape along x: profile is [[x, radius], ...] and must never dip inward. n is the number of flats. at: [y, z] of its middle. */
export const turning = (profile, n = 24, at = [0, 0]) => {
  const ring = ([x, r]) => range(n, (i) => [x, at[0] + r * Math.cos((i / n) * TAU), at[1] + r * Math.sin((i / n) * TAU)]), rows = profile.map(ring);
  return block([rows[0], rows.at(-1), ...rows.slice(1).flatMap((row, k) => row.map((_, i) => [rows[k][i], rows[k][(i + 1) % n], row[(i + 1) % n], row[i]]))]);
};
/** A round peg or dowel along x, from x0 to x1, with its ends eased. Also the cutter for a round hole (ease: 0). */
export const rod = (x0, x1, r, { at = [0, 0], ease = r * 0.18, n = 24 } = {}) => turning(ease ? [[x0, r - ease], [x0 + ease, r], [x1 - ease, r], [x1, r - ease]] : [[x0, r], [x1, r]], n, at);

const order = (pts, n) => { const c = mid3(pts), u = unit3(sub3(pts.reduce((a, b) => (dot3(sub3(b, c), sub3(b, c)) > dot3(sub3(a, c), sub3(a, c)) ? b : a)), c)), v = cross3(n, u); return pts.map((p) => [Math.atan2(dot3(sub3(p, c), v), dot3(sub3(p, c), u)), p]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); };
/** Cut a block with a plane. Gives [the part below, the part above]; either can be null. */
function split(b, n, d, tag) {
  let lo = false, hi = false; for (const f of b.faces) for (const p of f.pts) { const h = dot3(n, p) - d; if (h < -EPS) lo = true; else if (h > EPS) hi = true; }
  if (!hi) return [b, null]; if (!lo) return [null, b];
  const A = [], B = [], cap = [];
  for (const f of b.faces) {
    const a = [], c = [], hs = f.pts.map((p) => dot3(n, p) - d); let isA = false, isB = false;
    f.pts.forEach((p, i) => {
      const j = (i + 1) % f.pts.length, h = hs[i], k = hs[j]; if (h < -EPS) isA = true; if (h > EPS) isB = true;
      if (h <= EPS) a.push(p); if (h >= -EPS) c.push(p); if (Math.abs(h) <= EPS) cap.push(p);
      if ((h < -EPS && k > EPS) || (h > EPS && k < -EPS)) { const x = lerp3(p, f.pts[j], h / (h - k)); a.push(x); c.push(x); cap.push(x); }
    });
    if (isA) A.push(isB ? { ...f, pts: a } : f); if (isB) B.push(isA ? { ...f, pts: c } : f);
  }
  const uniq = []; for (const p of cap) if (!uniq.some((q) => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) + Math.abs(q[2] - p[2]) < 1e-3)) uniq.push(p);
  if (uniq.length < 3) return [b, null];
  const loop = order(uniq, n);
  A.push({ ...tag, pts: loop, n, d }); B.push({ ...tag, pts: [...loop].reverse(), n: neg(n), d: -d });
  return [{ faces: A }, { faces: B }];
}
const reach = (b) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const f of b.faces) for (const p of f.pts) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); } return (hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2]); };
/** Take cutters out of a piece: carve(blocks, cutter, [cutter, cutter], ...). Mortises, sockets, grooves, laps and holes are all this. Cut once, outside draw(), and keep the result. */
export function carve(blocks, ...cutters) {
  let out = [blocks].flat(9);
  for (const c of cutters.flat(9)) out = out.flatMap((b) => {
    if (c.faces.some((f) => b.faces.every((q) => q.pts.every((p) => dot3(f.n, p) >= f.d - EPS)))) return [b];
    const off = [], left = [...c.faces]; let rest = b;
    while (left.length) {
      let best = 0, got = null; // take the biggest piece off first, so boards stay whole
      if (left.length <= 8) { let big = -1; left.forEach((f, i) => { const s = split(rest, f.n, f.d, { inner: true }), v = s[1] ? reach(s[1]) : 0; if (v > big) { big = v; best = i; got = s; } }); }
      const f = left.splice(best, 1)[0], [inside, outside] = got ?? split(rest, f.n, f.d, { inner: true });
      if (!inside) return [b]; if (outside) off.push(outside); rest = inside;
    }
    return off;
  });
  return out;
}
/** Cut a piece open to look inside: section(blocks, "x", 40) keeps everything below x = 40, and { keep: 1 } keeps everything above. */
export const section = (blocks, axis, at, { keep = -1 } = {}) => { const n = [0, 0, 0]; n["xyz".indexOf(axis)] = -keep; return [blocks].flat(9).map((b) => split(b, n, -keep * at, { cut: true })[0]).filter(Boolean); };
/** Divide a piece into n strips so that it can bend. Seams don't show. A board that cups needs sliced(blocks, "y", 12) or more. */
export const sliced = (blocks, axis, n) => { const i = "xyz".indexOf(axis), all = [blocks].flat(9), vs = all.flatMap((b) => b.faces.flatMap((f) => f.pts.map((p) => p[i]))), lo = Math.min(...vs), hi = Math.max(...vs), N = [0, 0, 0]; N[i] = 1; return range(n - 1, (k) => lerp(lo, hi, (k + 1) / n)).reduce((list, at) => list.flatMap((b) => split(b, N, at, {}).filter(Boolean)), all); };

// ---------------------------------------------------------------- Flat outlines
/** A convex outline pushed out by e on every side, so that neighbors overlap a hair and no seam shows. Sides marked in thin get only a third of it. */
const grown = (q, e, thin) => { const N = q.length; let area = 0; for (let i = 0; i < N; i++) { const a = q[i], b = q[(i + 1) % N]; area += a[0] * b[1] - b[0] * a[1]; } const s = area > 0 ? 1 : -1, n = q.map((p, i) => { const b = q[(i + 1) % N], l = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1; return [(s * (b[1] - p[1])) / l, (s * (p[0] - b[0])) / l]; }); return q.map((p, i) => { const j = (i + N - 1) % N, a = n[j], b = n[i], k = e / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]), s = thin?.[j] ? k / 3 : k, t = thin?.[i] ? k / 3 : k; return [p[0] + a[0] * s + b[0] * t, p[1] + a[1] * s + b[1] * t]; }); };
const areaOf = (q) => { let a = 0; for (let i = 0; i < q.length; i++) { const r = q[(i + 1) % q.length]; a += q[i][0] * r[1] - r[0] * q[i][1]; } return a / 2; };
/** The straight sides of a convex outline, as [x, y, d]: a point is inside where x * px + y * py <= d. */
const sidesOf = (q) => { const s = areaOf(q) > 0 ? 1 : -1; return q.flatMap((a, i) => { const b = q[(i + 1) % q.length], x = s * (b[1] - a[1]), y = s * (a[0] - b[0]), l = Math.hypot(x, y); return l < 1e-6 ? [] : [[x / l, y / l, (x * a[0] + y * a[1]) / l]]; }); };
/** The part of any outline that lies inside those sides. */
const cropped = (q, K) => { let out = q; for (const [x, y, d] of K) { const from = out, hs = from.map((p) => x * p[0] + y * p[1] - d); if (!hs.some((h) => h > 0)) continue; out = []; for (let i = 0; i < from.length; i++) { const j = (i + 1) % from.length, h = hs[i], k = hs[j]; if (h <= 0) out.push(from[i]); if (h > 0 !== k > 0) { const t = h / (h - k); out.push([lerp(from[i][0], from[j][0], t), lerp(from[i][1], from[j][1], t)]); } } if (out.length < 3) return []; } return out; };
/** The parts of a line that lie inside those sides. */
const trimmed = (q, K, close) => { const out = []; let run = null; for (let i = 0; i < q.length - (close ? 0 : 1); i++) { const a = q[i], b = q[(i + 1) % q.length]; let s = 0, e = 1; for (const [x, y, d] of K) { const h = x * a[0] + y * a[1] - d, k = x * b[0] + y * b[1] - d; if (h > 0 && k > 0) { s = 1; e = 0; break; } if (h > 0) s = Math.max(s, h / (h - k)); else if (k > 0) e = Math.min(e, h / (h - k)); } if (s >= e) { run = null; continue; } const p = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; if (!run || s > 0) out.push((run = [p(s)])); run.push(p(e)); if (e < 1) run = null; } return out; };

// ---------------------------------------------------------------- Which edges to draw: real corners, and never the seams between blocks of one piece
const inside = (b, p, q) => { let a = 0, z = 1; for (const f of b.faces) { const h = dot3(f.n, p) - f.d, k = dot3(f.n, q) - f.d; if (h > 0 && k > 0) return null; if (h > 0) a = Math.max(a, h / (h - k)); else if (k > 0) z = Math.min(z, h / (h - k)); if (a >= z) return null; } return [a, z]; };
const minus = (from, take) => { let out = from; for (const [a, b] of take) out = out.flatMap(([c, d]) => (b <= c || a >= d ? [[c, d]] : [[c, a], [b, d]].filter(([p, q]) => q - p > 1e-3))); return out; };
const edgesOf = new WeakMap();
function edges(blocks) {
  let all = edgesOf.get(blocks); if (all) return all;
  const e = 0.03, k = e * 0.5;
  const span = blocks.map((b) => { const p = b.faces.flatMap((f) => f.pts); return [0, 1, 2].map((i) => [Math.min(...p.map((q) => q[i])) - 0.1, Math.max(...p.map((q) => q[i])) + 0.1]); }), touch = blocks.map((_, i) => blocks.map((_, j) => j).filter((j) => [0, 1, 2].every((a) => span[i][a][0] <= span[j][a][1] && span[j][a][0] <= span[i][a][1])));
  const buried = (f, bi) => { const u = unit3(sub3(f.pts[1], f.pts[0])), v = cross3(f.n, u), flat = (p) => { const d = sub3(p, f.pts[0]); return [dot3(d, u), dot3(d, v)]; }, q = f.pts.map(flat), whole = Math.abs(areaOf(q)), K = sidesOf(q); let left = whole; for (const j of touch[bi]) if (j !== bi) for (const o of blocks[j].faces) if (dot3(o.n, f.n) < -0.9999 && Math.abs(o.d + f.d) < 0.01) { const c = cropped(o.pts.map(flat), K); if (c.length > 2) left -= Math.abs(areaOf(c)); } return left < whole * 1e-3 + 1e-3; };
  all = blocks.map((b, bi) => b.faces.map((f) => {
    const hard = [], soft = [], inked = [];
    f.pts.forEach((p, i) => {
      const q = f.pts[(i + 1) % f.pts.length], out = unit3(cross3(sub3(q, p), f.n)), at = (s, t) => [add3(add3(p, out, s), f.n, t), add3(add3(q, out, s), f.n, t)];
      const covered = [], flat = [], above = [], near = [];
      for (const j of touch[bi]) { const o = blocks[j]; if (j !== bi) { const c = inside(o, ...at(-e, k)); if (c) covered.push(c); } const lo = inside(o, ...at(e, -k)); if (lo) { flat.push(lo); near.push([lo, j]); } const hi = inside(o, ...at(e, k)); if (hi) above.push(hi); }
      const hide = flat.flatMap((r) => minus([r], above)); // the surface runs on
      const real = minus(minus([[0, 1]], covered), hide); for (const [a, z] of real) hard.push([lerp3(p, q, a), lerp3(p, q, z)]); inked[i] = real.reduce((l, [a, z]) => l + z - a, 0) > 0.99;
      for (const [[a, z], j] of near) { const m = lerp3(p, q, (a + z) / 2); let nb = -1, top = 0.85; blocks[j].faces.forEach((x, xi) => { const v = dot3(x.n, f.n); if (x !== f && v > top && Math.abs(dot3(x.n, m) - x.d) < 0.06) { top = v; nb = xi; } }); if (nb >= 0) for (const [c, d] of minus(minus([[a, z]], covered), above)) soft.push({ a: lerp3(p, q, c), b: lerp3(p, q, d), j, nb, i }); }
    });
    return { hard, soft, inked, whole: inked.every(Boolean), buried: buried(f, bi) };
  }));
  edgesOf.set(blocks, all);
  return all;
}

// ---------------------------------------------------------------- The tree: growth rings as a solid pattern
/** The rings that run through a piece. at: [y, z] of the middle of the tree, in the piece's own space, so a board cut near the bark has at: [0, -60] and a
 *  quartersawn one has at: [-90, 0]. gap: thickness of a year. heart, wood, bark: radius of the red heart, of the wood, and of the bark (leave them out for a plain board).
 *  drift: how far the rings sit off center. sway: how far the trunk wanders, which makes the flame shapes on a face. taper: how fast it thins, per meter. */
export const tree = (o = {}) => ({ at: [0, -70], gap: 6, heart: Infinity, wood: Infinity, bark: Infinity, drift: [0.04, 0.03], sway: 7, taper: 0.05, rough: 1, seed: 1, ...o });
const swayAt = (t, x, i) => t.sway * (Math.sin(x / 173 + t.seed * 2.1 + i * 1.7) + 0.55 * Math.sin(x / 71 + t.seed * 1.3 + i * 2.9)), hub = (t, R, x) => { const k = 1 - Math.min(1, R / (t.bark < 1e6 ? t.bark : 150)) * 0.85; return [t.at[0] + t.drift[0] * R + swayAt(t, x, 0) * k, t.at[1] + t.drift[1] * R + swayAt(t, x, 1) * k]; };
const lumps = (t, a, R) => 1 + t.rough * (0.013 * Math.sin(2 * a + t.seed) + 0.01 * Math.sin(3 * a + 2.1 * t.seed) + 0.004 * Math.sin(7 * a + R * 0.03)), size = (t, R, x) => R * (1 - (t.taper * x) / 1000);
const ringAt = (t, p) => { let R = Math.hypot(p[1] - t.at[0], p[2] - t.at[1]); for (let i = 0; i < 4; i++) { const c = hub(t, R, p[0]), y = p[1] - c[0], z = p[2] - c[1]; R = Math.hypot(y, z) / lumps(t, Math.atan2(z, y), R) / (1 - (t.taper * p[0]) / 1000); } return R; };
const year = (t, k) => t.gap * (k + 0.34 * spread(k, t.seed)), late = (t, k) => t.gap * (0.24 + 0.24 * hash(k, t.seed + 5));
/** The outline of a ring: [y, z] points. Use it to cut a log the shape it grew. */
export const ringLine = (t, R, x = 0, n = 48) => { const c = hub(t, R, x), r = size(t, R, x); return range(n, (i) => { const a = (i / n) * TAU, q = r * lumps(t, a, R); return [c[0] + q * Math.cos(a), c[1] + q * Math.sin(a)]; }); };

const grainOf = [new WeakMap(), new WeakMap()], adder = (path) => (pts, close) => { pts.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1]))); if (close) path.closePath(); };
/** What the grain looks like on one flat face, worked out once: paths in the face's own flat coordinates. whole: the face has an inked edge all around, so its grain can stop right there. */
function grain(f, t, whole) {
  const store = grainOf[whole ? 1 : 0]; let mine = store.get(f); if (!mine) store.set(f, (mine = new Map())); if (mine.has(t)) return mine.get(t);
  const end = Math.abs(f.n[0]) > 0.9, O = f.pts[0], ax = end ? [0, 1, 0] : [1, 0, 0], u = unit3(add3(ax, f.n, -dot3(ax, f.n))), v = cross3(f.n, u), flat = (p) => { const d = sub3(p, O); return [dot3(d, u), dot3(d, v)]; };
  const q = f.pts.map(flat), a0 = Math.min(...q.map((p) => p[0])), a1 = Math.max(...q.map((p) => p[0])), b0 = Math.min(...q.map((p) => p[1])), b1 = Math.max(...q.map((p) => p[1])), space = (a, b) => add3(add3(O, u, a), v, b);
  let lo = 1e9, hi = 0; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 5; j++) { const R = ringAt(t, space(lerp(a0, a1, i / 12), lerp(b0, b1, j / 5))); lo = Math.min(lo, R); hi = Math.max(hi, R); }
  const is = lo > t.wood ? "bark" : hi < t.heart ? "heart" : lo >= t.heart && hi < t.wood ? "sap" : "mixed", M = Math.max(4, Math.min(64, Math.ceil((a1 - a0 + 60) / 14)));
  // the part of the face that lies inside ring R
  const loops = (R) => {
    if (end) { const c = hub(t, R, O[0]), r = size(t, R, O[0]); return [range(84, (i) => { const a = (i / 84) * TAU, k = r * lumps(t, a, R); return flat([O[0], c[0] + k * Math.cos(a), c[1] + k * Math.sin(a)]); })]; }
    const at = (a) => { const p = space(a, 0), c = hub(t, R, p[0]), y = p[1] - c[0], z = p[2] - c[1], m = -(y * v[1] + z * v[2]), fy = y + m * v[1], fz = z + m * v[2], r = size(t, R, p[0]), h = (r * lumps(t, Math.atan2(fz, fy), R)) ** 2 - fy * fy - fz * fz; return { a, m, fy, fz, r, h }; };
    const side = (s, k) => { const b = k * Math.sqrt(Math.max(0, s.h)), far = smooth(Math.abs(b) / (s.r * 0.35)), r = s.r * lerp(lumps(t, Math.atan2(s.fz, s.fy), R), lumps(t, Math.atan2(s.fz + b * v[2], s.fy + b * v[1]), R), far); return [s.a, s.m + k * Math.sqrt(Math.max(0, s.h <= 1e-9 ? 0 : r * r - s.fy * s.fy - s.fz * s.fz))]; };
    const st = range(M + 1, (i) => at(lerp(a0 - 30, a1 + 30, i / M))), out = [], root = (p, q) => { let x = p.a, y = q.a; for (let i = 0; i < 14; i++) { const m = (x + y) / 2; if (at(m).h > 0 === p.h > 0) x = m; else y = m; } return p.h > 0 ? x : y; };
    for (let i = 0; i <= M; i++) if (st[i].h > 0 && (i === 0 || st[i - 1].h <= 0)) {
      let j = i; while (j < M && st[j + 1].h > 0) j++;
      const x0 = i ? root(st[i - 1], st[i]) : st[0].a, x1 = j < M ? root(st[j], st[j + 1]) : st[M].a, n = Math.max(8, j - i + 8), row = range(n + 1, (k) => { const w = k / n, e = i && j < M ? (1 - Math.cos(Math.PI * w)) / 2 : i ? w * w : j < M ? 1 - (1 - w) ** 2 : w; return at(lerp(x0, x1, e)); });
      out.push([...row.map((s) => side(s, 1)), ...row.reverse().map((s) => side(s, -1))]);
    }
    return out;
  };
  const K = sidesOf(is === "bark" || (whole && is !== "mixed") ? q : grown(q, 2)), mk = () => { const p = new Path2D(), add = adder(p); return { p, fill: (l) => { const c = cropped(l, K); if (c.length > 2) add(c, true); }, line: (l, close) => { for (const r of trimmed(l, K, close)) add(r); } }; }, dark = mk(), lines = mk(), wood = mk(), heart = mk(), sap = mk(), bark = mk(), hairs = mk(), rays = mk(), K0 = Math.max(1, Math.floor(lo / t.gap) - 1), K1 = Math.min(K0 + 90, Math.ceil(hi / t.gap) + 1, Math.floor(t.wood / t.gap)), all = is === "bark";
  if (!all) for (let k = K0; k <= K1; k++) { const R = year(t, k); for (const l of loops(R)) { dark.fill(l); lines.line(l, end); } const S = R - late(t, k); if (S > 0) for (const l of loops(S)) dark.fill(l); }
  if (!all && hi > t.heart) { // red heart, pale sapwood and bark each get their own area, side by side
    const L = grown(q, 2), W = hi > t.wood ? loops(t.wood) : [L], H = lo < t.heart ? loops(t.heart) : [];
    if (hi > t.wood) { bark.fill(L); for (const l of W) { bark.fill(l); wood.line(l, end); } } for (const l of W) sap.fill(l); for (const l of H) { sap.fill(l); heart.fill(l); }
  }
  if (all) { // cherry bark: the level marks that run around the trunk are the pores it breathes through
    const c = hub(t, hi, O[0]), mid = Math.atan2(f.n[2], f.n[1]), rows = [O[0] + a0 * u[0], O[0] + a1 * u[0]].sort((x, y) => x - y);
    for (let k = Math.floor(rows[0] / 19); k <= Math.ceil(rows[1] / 19); k++) for (let j = 0; j < 9; j++) { const i = k * 9 + j, a = ((j + 0.7 * hash(i, 61)) / 9 + 0.37 * k) * TAU, half = (6 + 17 * hash(i, 62) ** 1.6) / hi, d = Math.atan2(Math.sin(a - mid), Math.cos(a - mid)); if (Math.abs(d) > half + 0.12) continue; const x = 19 * (k + 0.45 * hash(i, 63)), pore = range(16, (m) => { const b = a - half * Math.cos((m / 16) * TAU), r = hi * lumps(t, b, hi); return flat([x + (1.1 + 0.8 * hash(i, 64)) * Math.sin((m / 16) * TAU) + 0.5 * Math.sin(b * 60 + i), c[0] + r * Math.cos(b), c[1] + r * Math.sin(b)]); }); rays.fill(pore); hairs.line(pore, true); }
  }
  else if (end) { const c = hub(t, 0, O[0]); for (let i = 0; i < 260; i++) { const a = hash(i, 71) * TAU, r0 = Math.max(lo, 4) + (hi - lo) * hash(i, 72) * 0.94, r1 = r0 + t.gap * (0.8 + 2.4 * hash(i, 73)), y = c[0] + t.drift[0] * r0, z = c[1] + t.drift[1] * r0; if (r1 < t.wood) rays.line([flat([O[0], y + r0 * Math.cos(a), z + r0 * Math.sin(a)]), flat([O[0], y + r1 * Math.cos(a), z + r1 * Math.sin(a)])]); } }
  else { // short dark pores, one to each patch of 50 by 8 mm. They belong to the board, not to the face, so they run on across a seam
    const A = dot3(O, u), B = dot3(O, v), seed = Math.round(Math.abs(f.n[1] * 50 + f.n[2] * 90 + f.d * 7.7)) % 9973;
    for (let i = Math.floor((A + a0) / 50) - 1; i <= (A + a1) / 50; i++) for (let j = Math.floor((B + b0) / 8); j <= (B + b1) / 8; j++) { const k = i * 311 + j, a = (i + hash(k, seed)) * 50 - A, b = (j + hash(k, seed + 1)) * 8 - B, L = 6 + 30 * hash(k, seed + 2) ** 2; hairs.line([[a, b], [a + L, b + 0.5 * spread(k, seed + 3)]]); }
  }
  const got = { u, v, O, flat, end, dark: dark.p, lines: lines.p, wood: wood.p, heart: heart.p, sap: sap.p, bark: bark.p, hairs: hairs.p, rays: rays.p, is, lo, hi };
  mine.set(t, got);
  return got;
}

// ---------------------------------------------------------------- Weather
/** How much wider a board gets for each point of moisture it takes up: t along the rings, r across them (USDA Wood Handbook). Lengthwise it is close to nothing. */
export const MOVES = { cherry: { t: 0.00248, r: 0.00126 }, maple: { t: 0.00353, r: 0.00165 }, walnut: { t: 0.00274, r: 0.0019 } };
/** The warp for a piece whose moisture has changed by this many points (indoors, winter to summer is about +4). Along the rings wood moves about twice as much as across them,
 *  so flat boards widen and cup, square posts turn into diamonds, and quartersawn boards stay flat. hold: the [y, z] that stays put. times: exaggeration, and the words must say so. */
export function moved(points, { wood = "cherry", rings = PLAIN[wood], hold = [0, 0], times = 1 } = {}) {
  const m = MOVES[wood], c = rings.at, er = m.r * points * times, et = m.t * points * times, k = (1 + et) / (1 + er), dy = hold[0] - c[0], dz = hold[1] - c[1], a0 = Math.atan2(dz, dy), R0 = Math.hypot(dy, dz);
  if (Math.abs(points * times) < 1e-9) return (p) => p;
  return ([x, y, z]) => { const a = Math.atan2(z - c[1], y - c[0]), d = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)) * k, r = Math.hypot(y - c[0], z - c[1]) * (1 + er); return [x, hold[0] + r * Math.cos(a0 + d) - R0 * (1 + er) * Math.cos(a0), hold[1] + r * Math.sin(a0 + d) - R0 * (1 + er) * Math.sin(a0)]; };
}

// ---------------------------------------------------------------- Drawing wood
const KIND = { cherry: { late: 0.24, line: 0.55, hairs: 0.34 }, maple: { late: 0.2, line: 0.5, hairs: 0.34 }, walnut: { late: 0.32, line: 0.5, hairs: 0.4 } }, PLAIN = { cherry: tree(), maple: tree({ at: [30, -95], gap: 9, seed: 3 }), walnut: tree({ at: [-24, -80], gap: 7, seed: 5 }) };
const listOf = (t) => (Array.isArray(t.blocks) ? t.blocks : (t.blocks = [t.blocks])), putter = (t) => { const turn = t.turn ?? [], at = t.at ?? [0, 0, 0]; return (p) => add3(turned(t.warp ? t.warp(p) : p, turn), at); };
const hullOf = (pts) => { const q = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 1e-9) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(q), ...half(q.reverse())]; };
/** True if one side of outline A has all of B beyond it, so the two don't overlap on the page. */
const clear = (A, B) => A.some((p, i) => { const q = A[(i + 1) % A.length], x = q[1] - p[1], y = p[0] - q[0], l = Math.hypot(x, y); return l > 1e-6 && B.every((r) => ((r[0] - p[0]) * x + (r[1] - p[1]) * y) / l > -0.03); });
/** Can block B hide block A, going by the flat sides that separate them? 1: A goes first. -1: B goes first. 0: it doesn't matter. */
function first(A, B, eye) {
  if (A.box[0] >= B.box[2] || B.box[0] >= A.box[2] || A.box[1] >= B.box[3] || B.box[1] >= A.box[3] || clear(A.hull, B.hull) || clear(B.hull, A.hull)) return 0;
  let say = 0;
  for (const [X, Y, s] of [[A, B, 1], [B, A, -1]]) for (const f of X.cell) { const e = dot3(f.n, eye); if ((say && Math.abs(e) > 1e-3) || Y.pts.some((p) => dot3(f.n, p) < f.d - 0.02)) continue; if (Math.abs(e) <= 1e-3) return 0; say = e > 0 ? s : -s; }
  return say || (A.depth > B.depth ? 1 : -1);
}
/** Wood in the light and in the shade: pale woods go amber in shadow, never gray. */
const lit = (w, look, n, c, pale, more) => { const k = lerp(-0.46, 0.2, clamp((dot3(n, w.light) + 0.35) / 1.35)) + 0.12 * Math.max(0, dot3(n, unit3(add3(w.light, w.eye)))) ** 18 + more; return k >= 0 ? shade(c, k) : pale ? mix(shade(c, k * 0.35), mix(look.walnut, look.brass, 0.45), -k * 0.85) : shade(c, k); };
/** Back to front. Pieces that grip each other can hide one another in a ring, so that no order is right: then one of them is cut in two along a side of its neighbor and drawn in two goes. */
function sorted(w, show) {
  const behind = new Map(show.map((a) => [a, new Set()])), rule = (a, b) => { const s = a.t.over?.includes(b.t) ? -1 : b.t.over?.includes(a.t) ? 1 : first(a, b, w.eye); if (s > 0) behind.get(b).add(a); else if (s < 0) behind.get(a).add(b); };
  for (let i = 0; i < show.length; i++) for (let j = i + 1; j < show.length; j++) rule(show[i], show[j]);
  for (let tries = 0; ; tries++) {
    const state = new Map(), out = [], path = []; let ring = null;
    const visit = (a) => { state.set(a, 1); path.push(a); for (const b of behind.get(a)) { if (state.get(b) === 1) ring ??= path.slice(path.indexOf(b)); else if (!state.has(b)) visit(b); if (ring && tries < 40) return; } path.pop(); state.set(a, 2); out.push(a); };
    for (const a of show) if (!state.has(a)) { visit(a); if (ring && tries < 40) break; }
    if (!ring || tries >= 40) return out;
    let best = null;
    ring.forEach((x, i) => { const after = ring[(i + ring.length - 1) % ring.length], before = ring[(i + 1) % ring.length]; for (const y of ring) if (y !== x) for (const f of y.cell) { const two = split({ faces: x.cell }, f.n, f.d, {}); if (!two[0] || !two[1]) continue; const parts = two.map((q) => part2(w, x, q.faces)), bad = parts.filter((q) => first(before, q, w.eye) > 0 && first(q, after, w.eye) > 0).length, size = Math.min(...two.map(reach)); if (size > 1e-3 && (!best || bad < best.bad || (bad === best.bad && size > best.size))) best = { x, parts, bad, size }; } });
    if (!best) return [...show].sort((a, b) => b.depth - a.depth);
    show = show.filter((a) => a !== best.x); behind.delete(best.x); for (const l of behind.values()) l.delete(best.x);
    for (const q of best.parts) { behind.set(q, new Set()); for (const a of show) rule(a, q); show.push(q); }
  }
}
/** The same camera again, for something painted in the middle of a sorted drawing. */
const twin = (w) => { const o = w.p([0, 0, 0]), X = sub(w.p([1, 0, 0]), o), Y = sub(w.p([0, 1, 0]), o), Z = sub(w.p([0, 0, 1]), o), scale = Math.hypot(X[0], Y[0]), c = X[0] / scale, s = -Y[0] / scale, L = w.light, deg = 180 / Math.PI; return space(w.g, { at: o, scale, yaw: Math.atan2(s, c) * deg, pitch: Math.atan2(Math.abs(s) > Math.abs(c) ? -X[1] / s : -Y[1] / c, -Z[1]) * deg, light: [L[0] * c - L[1] * s, L[0] * s + L[1] * c, L[2]] }); };
const part2 = (w, a, cell) => { const pts = cell.flatMap((f) => f.pts), xy = pts.map(w.p), xs = xy.map((p) => p[0]), ys = xy.map((p) => p[1]), hull = hullOf(xy); return { ...a, cell, pts, hull, clip: hull, depth: w.depth(mid3(pts)), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; };
/** Faces that lie flat against another piece can't be seen, so they need no drawing: a closed joint has dozens. */
function hideContacts(list, w) {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const A = list[i], B = list[j]; if (A.t === B.t || A.box[0] >= B.box[2] || B.box[0] >= A.box[2] || A.box[1] >= B.box[3] || B.box[1] >= A.box[3]) continue;
    for (const [X, Y] of [[A, B], [B, A]]) for (const f of X.faces) if (f.on && !f.shut) for (const o of Y.faces) if (!o.on && dot3(f.n, o.n) < -0.9999 && Math.abs(f.d + o.d) < 0.02) { const q = f.pts.map(w.p), c = cropped(q, sidesOf(o.pts.map(w.p))); if (c.length > 2) { f.hid = (f.hid ?? 0) + Math.abs(areaOf(c)); f.shut = f.hid > 0.998 * Math.abs(areaOf(q)); } }
  }
}
/** Draw pieces of wood together. Each piece is { blocks, wood ("cherry", "maple", "walnut"), rings (from tree), at, turn, warp (from moved), alpha, color, edge }.
 *  A piece can also be { blocks, at, turn, draw: (v, look) => ... }: then the blocks only mark the room it takes, and draw paints it at the right moment, on v, a space with
 *  the same camera: draw: (v, look) => v.box({ ... }), or (v, look) => screw(v, look, { ... }). If it must cover another piece whatever the angle, name that one: over: [piece].
 *  Anything false in the list is skipped. o: { layer, depth } */
export function timbers(w, look, list, o = {}) {
  const g = w.g, all = [];
  for (const t of list) {
    if (!t || (t.alpha ?? 1) <= 0.003) continue;
    const blocks = listOf(t), put = putter(t), E = t.draw ? null : edges(blocks), from = all.length;
    blocks.forEach((b, i) => {
      const faces = b.faces.map((f) => { const pts = f.pts.map(put), n = t.warp || t.turn ? normalOf(pts) : f.n; return { f, pts, n, d: dot3(n, pts[0]), on: dot3(n, w.eye) > 1e-4 }; }), pts = faces.flatMap((f) => f.pts), xy = pts.map(w.p), xs = xy.map((p) => p[0]), ys = xy.map((p) => p[1]);
      all.push({ t, put, E: E?.[i], from, i, faces, cell: faces, pts, hull: hullOf(xy), depth: w.depth(mid3(pts)), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
    });
  }
  if (!all.length) return w;
  hideContacts(all.filter((a) => !a.t.draw && (a.t.alpha ?? 1) > 0.99), w);
  const view = g.env?.view, show = all.filter((a) => !view || (a.box[2] > view[0] && a.box[0] < view[2] && a.box[3] > view[1] && a.box[1] < view[3])).sort((a, b) => b.depth - a.depth), out = sorted(w, show);
  return w.paint([0, 0, 0], () => { const solid = out.filter((a) => !a.t.draw && (a.t.alpha ?? 1) > 0.99); if (solid.length) g.poly(solid.map((a) => a.hull), { stroke: look.edge, width: 2.6 }); // seen only around the outside
    for (const a of out) if (a.t.draw) g.with({ clip: a.clip && grown(a.clip, 0.8 * g.px) }, () => { const v = twin(w); a.t.draw(v, look); v.done(); }); else wooden(w, look, a, all); }, { layer: o.layer, nudge: (o.depth ?? Math.max(...all.map((a) => a.depth))) - w.depth([0, 0, 0]) });
}
/** Work out the edges and grain of pieces that come later in the story, about n faces per frame, so that their first frame is not slow: call it at the top of draw(). list holds pieces as for timbers, made once outside draw(). */
export function warm(list, n = 30) { let i = warmed.get(list) ?? 0; if (i < 0) return; let left = n; for (; i < list.length && left > 0; i++) { const t = list[i], R = t.rings ?? PLAIN[t.wood ?? "cherry"], E = edges(listOf(t)); t.blocks.forEach((b, k) => b.faces.forEach((f, j) => { if (!E[k][j].buried) { grain(f, R, E[k][j].whole); left--; } })); } warmed.set(list, i >= list.length ? -1 : i); }
const warmed = new WeakMap();
/** One piece of wood on its own. */
export const timber = (w, look, t, o) => timbers(w, look, [t], o);

function wooden(w, look, a, all) {
  const { t } = a, g = w.g, wood = t.wood ?? "cherry", R = t.rings ?? PLAIN[wood], K = KIND[wood], C = t.color ?? look[wood], sap = wood === "cherry" ? look.sapwood : mix(C, look.sapwood, 0.6), ink = t.edge ?? look.edge, lines = [], full = (t.alpha ?? 1) > 0.99;
  const cut = a.clip && grown(a.clip, 0.8 * g.px), Kc = cut && sidesOf(cut), here = (q) => (Kc ? cropped(q, Kc) : q); // a block drawn in two goes paints only its own part each time
  g.with({ alpha: t.alpha }, () => {
    const on = []; for (const [fi, F] of a.faces.entries()) {
      if (!F.on || F.shut || a.E[fi].buried) continue;
      const G = grain(F.f, R, a.E[fi].whole), k = (G.end ? -0.1 : 0) + (F.f.inner ? -0.17 : 0), tone = (c) => lit(w, look, F.n, c, c === look.maple || c === sap, k), base = { bark: tone(look.bark), heart: tone(C), sap: tone(sap), mixed: tone(R.bark < 1e6 ? look.bark : sap) }[G.is];
      const E = a.E[fi], q = F.pts.map(w.p), wide = here(grown(q, 0.6 * g.px, E.soft.length ? E.inked.map((v, i) => v || E.soft.some((e) => e.i === i && !all[a.from + e.j].faces[e.nb].on)) : E.inked)); if (!wide.length) continue; on.push({ fi, F, G, E, tone, base, q, wide }); if (full && G.is !== "mixed") g.poly(wide, { fill: base });
    }
    for (const { fi, F, G, E, tone, base, q, wide } of on) {
      // where the flat grain lands on the page: from three corners of the face
      const f0 = F.f.pts.map(G.flat); let i1 = 1, i2 = 2, top = 0; for (let i = 1; i < f0.length; i++) for (let j = i + 1; j < f0.length; j++) { const s = Math.abs((f0[i][0] - f0[0][0]) * (f0[j][1] - f0[0][1]) - (f0[j][0] - f0[0][0]) * (f0[i][1] - f0[0][1])); if (s > top) { top = s; i1 = i; i2 = j; } }
      const A = sub(f0[i1], f0[0]), B = sub(f0[i2], f0[0]), X = sub(q[i1], q[0]), Y = sub(q[i2], q[0]), D = A[0] * B[1] - A[1] * B[0]; if (Math.abs(D) < 1e-6) continue;
      const m = [(X[0] * B[1] - Y[0] * A[1]) / D, (X[1] * B[1] - Y[1] * A[1]) / D, (Y[0] * A[0] - X[0] * B[0]) / D, (Y[1] * A[0] - X[1] * B[0]) / D], area = Math.abs(m[0] * m[3] - m[1] * m[2]);
      if (G.is !== "mixed") g.poly(full ? here(q) : wide, { fill: base }); else if (Math.abs(areaOf(q)) > 40 * g.px * g.px) g.poly(here(grown(q, -1.5 * g.px)), { fill: tone(sap) });
      const e = q[0][0] - m[0] * f0[0][0] - m[2] * f0[0][1], f = q[0][1] - m[1] * f0[0][0] - m[3] * f0[0][1], bent = t.warp && f0.some(([x, y], i) => Math.abs(m[0] * x + m[2] * y + e - q[i][0]) + Math.abs(m[1] * x + m[3] * y + f - q[i][1]) > 0.6 * g.px);
      if (area > 1e-3) g.with({ clip: cut || (G.is !== "bark" && (!E.whole || G.is === "mixed" || bent)) ? wide : undefined }, () => {
        const px = g.px, gap = (R.gap * Math.sqrt(area)) / px, fine = clamp((gap - 1.4) / 3), dark = G.is === "sap" || C === look.maple ? mix(base, look.walnut, 0.8) : shade(base, -0.62); g.ctx.transform(...m, e, f); g.px = px / Math.sqrt(area);
        if (G.is === "bark") { g._paint({ fill: mix(base, look.sapwood, 0.2) }, G.rays); g._paint({ stroke: shade(base, -0.45), thick: 0.6 }, G.hairs); }
        else {
          if (G.is === "mixed") { if (G.hi > R.wood) g._paint({ fill: base, rule: "evenodd" }, G.bark); g._paint({ fill: tone(sap), rule: "evenodd" }, G.sap); g._paint({ fill: tone(C) }, G.heart); if (G.hi > R.wood) g._paint({ stroke: ink, width: 0.8, alpha: 0.6 }, G.wood); }
          g._paint({ fill: dark, rule: "evenodd", alpha: K.late * (0.55 + 0.45 * fine) }, G.dark);
          if (fine > 0) { g._paint({ stroke: dark, width: 0.8, alpha: K.line * fine }, G.lines); if (G.end) g._paint({ stroke: dark, width: 0.7, alpha: 0.3 * fine }, G.rays); else g._paint({ stroke: dark, width: 0.7, alpha: K.hairs * fine }, G.hairs); }
        }
        g.px = px;
      });
      for (const e of E.hard) lines.push(e.map((p) => w.p(a.put(p))));
      for (const e of E.soft) { const o = all[a.from + e.j]; if (!o.faces[e.nb].on) lines.push([e.a, e.b].map((p) => w.p(a.put(p)))); }
    }
    if (lines.length) g.with({ clip: cut }, () => g.line(lines, { stroke: ink, width: t.width ?? 1.2, cap: "square" })); // square ends, so that a line runs on without a nick from one block to the next
  });
}

// ---------------------------------------------------------------- Joints: cutters to give to carve()
/** A dovetailed corner. width: of both boards, thick: [tail board, pin board], count: how many tails. slope: how far a tail flares, 1 in 7 or so.
 *  Gives { tails(x, dir), pins(x, dir) }: the wood to cut away at an end that sits at x, where dir is +1 if the board runs toward +x and -1 if it runs back. y from -width/2.
 *  The pin board's outer face is z = its thickness. */
export function dovetails({ width, thick = [22, 22], count = 4, slope = 1 / 6.5, pin = 9 }) {
  const [tt, tp] = thick, step = width / count, flare = tp * slope, lo = -width / 2, gaps = range(count + 1, (i) => lo + i * step);
  return {
    step, gaps,
    tails: (x, dir) => gaps.map((y) => prism([[x - dir, y - pin / 2 + flare / tp], [x - dir, y + pin / 2 - flare / tp], [x + dir * tp, y + pin / 2 + flare], [x + dir * tp, y - pin / 2 - flare]], "z", -1, tt + 1)),
    pins: (x, dir) => range(count, (i) => { const a = gaps[i] + pin / 2, b = gaps[i + 1] - pin / 2, e = flare / tp; return prism([[a - e, tp + 1], [b + e, tp + 1], [b - flare - e, -1], [a + flare + e, -1]], "x", x - dir, x + dir * tt); }),
  };
}
/** A finger joint. Gives { a(x, dir), b(x, dir) }: the wood to cut away on each board. count: fingers and gaps together. */
export function fingers({ width, thick = [22, 22], count = 7 }) {
  const step = width / count, lo = -width / 2, cut = (odd, T) => (x, dir) => range(count).filter((i) => i % 2 === odd).map((i) => box(Math.min(x - dir, x + dir * T), Math.max(x - dir, x + dir * T), lo + i * step - (i ? 0 : 1), lo + (i + 1) * step + (i === count - 1 ? 1 : 0), -1, 400));
  return { step, a: cut(1, thick[1]), b: cut(0, thick[0]) };
}
/** A log lying along x with its near end at x = 0. Its rings are TREE unless you pass your own; cut it with carve and box, give the pieces the same rings, and the boards keep its grain. */
export const TREE = tree({ at: [0, 0], gap: 5, heart: 97, wood: 117, bark: 125, drift: [0.05, 0.04], sway: 8, taper: 0.03 });
export const log = ({ length = 1200, rings = TREE, n = 60 } = {}) => [prism(ringLine(rings, rings.bark, 0, n), "x", 0, length)];

// ---------------------------------------------------------------- Shadows and chalk
const flatHull = (w, t, z) => { const put = putter(t), L = w.light; return hullOf(listOf(t).flatMap((b) => b.faces.flatMap((f) => f.pts.map((p) => { const q = put(p), k = (q[2] - z) / L[2]; return [q[0] - L[0] * k, q[1] - L[1] * k]; })))); };
/** The shadow that pieces throw on a floor at height z. Call it before timbers, with the same list. soft: how far the edge fades, in mm. */
export function cast(w, look, list, z, { soft = 14, strength = 0.34 } = {}) {
  const hulls = list.filter((t) => t && (t.alpha ?? 1) > 0.2).map((t) => flatHull(w, t, z).map((p) => w.p([p[0], p[1], z]))); if (!hulls.length) return w;
  return w.paint([0, 0, z], () => { // the shapes themselves are drawn far off the page: only their blurred shadow lands on it
    const g = w.g, c = g.ctx, m = c.getTransform(), k = Math.hypot(m.a, m.b) || 1, far = 20000;
    c.save(); c.shadowColor = look.shadow + Math.round(strength * 255).toString(16).padStart(2, "0"); c.shadowBlur = Math.min(160, soft * k * 0.8); c.shadowOffsetX = far; g.with({ at: [-far / k, 0] }, () => g.poly(hulls.map((h) => (areaOf(h) < 0 ? [...h].reverse() : h)), { fill: look.shadow })); c.restore();
  }, { layer: -1 });
}
/** The outline of a piece in blue chalk: where it was, or where it will be. back: also draw the hidden edges, dashed. */
export function trace(w, look, t, { layer = 2, width = 1.6, back = false, alpha = 1 } = {}) {
  const put = putter(t), blocks = listOf(t), E = edges(blocks), on = [], off = [];
  blocks.forEach((b, i) => b.faces.forEach((f, j) => (dot3(normalOf(f.pts.map(put)), w.eye) > 0 ? on : off).push(...E[i][j].hard.map((e) => e.map((p) => w.p(put(p)))))));
  return w.paint([0, 0, 0], () => { if (back && off.length) w.g.line(off, { stroke: look.chalk, width: width * 0.7, alpha: alpha * 0.7, dash: [4, 4] }); if (on.length) w.g.line(on, { stroke: look.chalk, width, alpha }); }, { layer });
}
/** Fill flat shapes in blue chalk: how far wood has moved, or the room it has left. shapes: a list of polygons in space, painted on top of the wood they lie on. */
export const chalk = (w, look, shapes, { alpha = 1, layer = 2 } = {}) => w.paint([0, 0, 0], () => { for (const q of shapes) w.g.poly(q.map(w.p), { fill: look.chalk, alpha: 0.86 * alpha, stroke: look.edge, width: 0.8 }); }, { layer });
/** A chalk arrow from a to b in space. thick is in mm: draw its length from the real amount, or say that it is drawn larger. */
export const chalkArrow = (w, look, a, b, { thick = 3, layer = 3, alpha = 1, both = false, color = look.chalk } = {}) => w.paint(a, () => { const p = w.p(a), q = w.p(b); if (dist(p, q) > thick * 1.2) w.g.arrow(p, q, { stroke: color, thick, alpha, both }); }, { layer });
/** Beads of glue squeezed out along lines in space: lines is [[from, to], ...]. amount runs from 0 to 1. */
export function glueLine(w, look, lines, { r = 1.3, amount = 1, layer = 1, seed = 0 } = {}) {
  return w.paint(lines[0][0], () => { const g = w.g; lines.forEach(([a, b], k) => { const A = w.p(a), B = w.p(b), n = Math.max(2, Math.round(dist(a, b) * 0.55 / r)), bead = (i) => { const u = (i + 0.5 + 0.5 * spread(i, seed + k)) / n, q = r * (0.35 + 1.1 * hash(i, seed + k + 9) ** 2) * amount; return [add(P(A, B, u), [0, q * 0.35]), q]; };
    for (const [c, f, e] of [[look.edge, 1, 0.7 * g.px], [look.glue, 1, 0]]) { g.line([A, B], { stroke: c, thick: r * 0.6 * amount * f + 2 * e }); for (let i = 0; i < n; i++) { const [p, q] = bead(i); g.ellipse(p, q + e, q * 1.12 + e, { fill: c }); } }
    for (let i = 0; i < n; i++) { const [p, q] = bead(i); if (q > r * 0.6) g.circle(add(p, [q * 0.25, q * 0.35]), q * 0.55, { fill: shade(look.glue, -0.14), alpha: 0.55 }).circle(add(p, [-q * 0.3, -q * 0.35]), q * 0.26, { fill: shade(look.glue, 1) }); }
  }); }, { layer });
}

// ---------------------------------------------------------------- Wood up close
/** The hollow straws that wood is made of, as the corner of a board. at: the corner where the end (facing -x), the top and the near side (-y) meet. The straws run along +x.
 *  cols, rows: how many. cell: their width (true size is about 0.03, so say it is enlarged). wet: 0 dry to 1 damp: the walls take up water, thicken and turn blue, and every straw gets fatter. long: how far the outer straws are drawn.
 *  within: [y, z, r] draws only the straws within r of that point of the end. Let r grow and the end of a board comes apart into straws, in a wave. */
export function straws(w, look, { at = [0, 0, 0], cols = 30, rows = 22, cell = 1, wet = 0, long = 60, seed = 0, alpha = 1, layer = 1, within }) {
  const g = w.g, s = cell * (1 + 0.08 * wet), H = s * 0.866, big = new Set(), gone = new Set(), key = (i, j) => i + j * 1000;
  for (let j = 3; j < rows; j += 1) for (let i = 2; i < cols; i++) if (hash(i * 7 + j * 131, seed) < 0.045) { const near = range(49, (k) => [i - 3 + (k % 7), j - 3 + Math.floor(k / 7)]).some(([a, b]) => big.has(key(a, b))); if (near) continue; big.add(key(i, j)); const o = j % 2; for (const [a, b] of [[i - 1, j], [i + 1, j], [i - 1 + o, j - 1], [i + o, j - 1], [i - 1 + o, j + 1], [i + o, j + 1]]) gone.add(key(a, b)); }
  const shape = (R, soft) => range(18, (k) => { const a = (k / 18) * TAU, d = (((a - TAU / 12) % (TAU / 6)) + TAU / 6) % (TAU / 6) - TAU / 12, hex = R / Math.cos(d); return [Math.cos(a) * lerp(hex, R * 1.03, soft), Math.sin(a) * lerp(hex, R * 1.03, soft)]; }), one = shape(s * 0.5, 0.12), wide = shape(s * 1.42, 0.7);
  const list = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (!gone.has(key(i, j))) { const B = big.has(key(i, j)), y = at[1] + (i + 0.5 + (j % 2) * 0.5) * s, z = at[2] - (j + 0.5) * H, far = within ? within[2] - Math.hypot(y - within[0], z - within[1]) : 0, off = s * (within ? clamp(far / (5 * s)) : 1) * (B ? 0.12 : 0.55 * hash(i * 13 + j * 7, seed + 1) ** 2); if (far >= 0) list.push({ i, j, B, y, z, x: at[0] - off, edge: j === 0 || (i === 0 && (!within || within[0] < at[1] + s)), run: !within ? 0 : j === 0 ? s + 2 * far : off + 0.02 * s }); }
  list.sort((a, b) => w.depth([0, b.y, b.z]) - w.depth([0, a.y, a.z]));
  const cut = mix(look.cherry, look.sapwood, 0.42), wall = cut, damp = shade(look.chalk, 0.22), skin = mix(look.cherry, look.chalk, 0.1 * wet), hole = mix(look.cherry, look.edge, 0.62), deep = mix(look.cherry, look.edge, 0.88), v = w.g.env.view, thick = lerp(0.24, 0.42, wet);
  return w.paint(at, () => g.with({ alpha }, () => {
    const c0 = w.p([0, 0, 0]), ax = sub(w.p([1, 0, 0]), c0), ay = sub(w.p([0, 1, 0]), c0), az = sub(w.p([0, 0, 1]), c0), flat = (pts, o, k = 1, dx = 0) => pts.map(([y, z]) => [o[0] + (ay[0] * y + az[0] * z) * k + ax[0] * dx, o[1] + (ay[1] * y + az[1] * z) * k + ax[1] * dx]);
    for (const t of list) {
      const o = w.p([t.x, t.y, t.z]), m = Math.min(s * (t.edge ? long : 5), t.run || Infinity); if (!t.edge && (o[0] < v[0] - 3 * s || o[0] > v[2] + 3 * s || o[1] < v[1] - 3 * s || o[1] > v[3] + 3 * s)) continue;
      const S = t.B ? wide : one, E = flat(S, o), tone = 0.07 * spread(t.i * 5 + t.j * 17, seed + 3), T = t.B ? thick * 0.45 : thick * (1 + 0.25 * Math.sin(t.j * 0.55 + 1));
      g.poly(hullOf([...E, ...flat(S, o, 1, m)]), { fill: shade(skin, (t.j === 0 ? 0.1 : t.i === 0 ? -0.22 : -0.3) + tone), stroke: look.edge, width: 0.9 });
      if (t.edge) for (const [y, z, c, a, k] of [[-0.1, 0.44, 0.55, 0.6, 0.07], [0.3, 0.3, -0.4, 0.4, 0.05]]) { const p = flat([[y * s, z * s], [y * s, z * s]], o), q = flat([[y * s, z * s]], o, 1, m)[0]; g.line([p[0], q], { stroke: shade(skin, c), thick: s * k, alpha: a * (t.i === 0 && t.j ? 0.3 : 1) }); }
      g.poly(E, { fill: shade(wall, tone * 1.4), stroke: look.edge, width: 1 }).poly(flat(S, o, 1 - T * (1 - 0.86 * wet)), { fill: damp, alpha: clamp(wet * 8) }).poly(flat(S, o, 1 - T), { fill: hole, stroke: shade(wall, -0.45), width: 0.9 }).poly(flat(S, o, (1 - T) * 0.78, s * 0.16), { fill: deep });
    }
  }), { layer });
}

// ---------------------------------------------------------------- Metal
/** Light on polished metal: a soft band across a flat face, and a bright line just inside its edge a-b. Paint it straight after v.done().
 *  face: [a, b, c, d], its corners in space, going round. n: the way it faces. at: where the band crosses, 0 to 1 from a to b. */
export function sheen(v, color, [a, b, c, d], n, at = 0.3) {
  if (dot3(n, v.eye) < 0.03) return;
  const g = v.g, on = (t, k) => v.p(lerp3(lerp3(a, b, clamp(t)), lerp3(d, c, clamp(t)), k)), [A, B, D] = [a, b, d].map(v.p), deep = 1.7 * g.px / (Math.abs(areaOf([A, B, D])) * 2 / (dist(A, B) || 1) || 1);
  for (const [t, wide, k] of [[at, 0.15, 0.3], [at + 0.21, 0.045, 0.24]]) g.poly([on(t, 0), on(t + wide, 0), on(t + wide - 0.11, 1), on(t - 0.11, 1)], { fill: shade(color, 0.62), alpha: k });
  g.line([on(0.004, deep), on(0.996, deep)], { stroke: shade(color, 0.72), width: 1.1, alpha: 0.75 });
}
/** A wood screw, computed as a real spiral. at: the middle of the top of its head, pointing down -z before turn. len, r (shank radius), pitch, head (radius).
 *  thread: how much of the length is cut, from the tip. spin: degrees turned: one full turn drives it down by one pitch, so move at by -pitch * spin / 360 as you turn it.
 *  above: draw only the part above this height on the screw (0 is the top of the head), to put a head back on top of the brass it goes through. */
export function screw(w, look, { at = [0, 0, 0], turn = [], len = 40, r = 2.6, pitch = 3, head = r * 2, thread = 0.68, spin = 0, color = look.steel, slot = "cross", above, alpha, layer = 0, depth }) {
  const g = w.g, N = 28, put = (p) => add3(turned(p, turn), at), dir = (n) => turned(n, turn), core = r * 0.66, zt = -len * (1 - thread), tip = -len, rootAt = (z) => (z > zt ? r : z > zt - pitch * 0.6 ? lerp(core, r, 1 - (zt - z) / (pitch * 0.6)) : core * Math.min(1, (Math.max(0, z - tip) / (r * 3.4)) ** 0.8)), crest = (z) => Math.max(rootAt(z), Math.min(r * 1.06, rootAt(z) + (r * 1.06 - core) * Math.min(1, (z - tip) / (r * 1.6)))), quads = [];
  const pt = (R, a, z) => put([R * Math.cos(a), R * Math.sin(a), z]), quad = (p, c, mark) => { let n = normalOf(p); const m = mid3(p), axis = put([0, 0, 0]), down = dir([0, 0, 1]), k = dot3(sub3(m, axis), down), out = sub3(m, add3(axis, down, k)); if (dot3(n, out) < 0) n = neg(n); if (dot3(n, w.eye) <= 0) return; const rl = Math.hypot(...out) || 1; quads.push({ q: p.map(w.p), d: w.depth(m) - (mark ? 1.5 * r * dot3(out, w.eye) / rl : 0), c: w.tone(n, c, 0.55) }); };
  const hs = (head - r) * 0.95, rows = [[head, 0], [head, -r * 0.22], [r, -hs - r * 0.22], ...range(26, (i) => { const z = lerp(-hs - r * 0.22, tip, (i + 1) / 26); return [rootAt(z), z]; })];
  for (let i = 1; i < rows.length; i++) for (let k = 0; k < N; k++) { const a = (k / N) * TAU, b = ((k + 1) / N) * TAU; quad([pt(rows[i - 1][0], a, rows[i - 1][1]), pt(rows[i - 1][0], b, rows[i - 1][1]), pt(rows[i][0], b, rows[i][1]), pt(rows[i][0], a, rows[i][1])], shade(color, rows[i][1] < zt ? -0.16 : 0)); }
  const S = 26, turns = (zt - tip) / pitch, s0 = (spin / 360) * TAU, ridge = [];
  for (let i = 0; i < turns * S; i++) { const [a, b] = [i, i + 1].map((q) => -(q / S) * TAU - s0), [z, y] = [i, i + 1].map((q) => zt - (q / S) * pitch), w0 = pitch * 0.2; if (y < tip + 0.2) break; const top = [pt(crest(z), a, z), pt(crest(y), b, y)];
    quad([pt(rootAt(z + w0), a, z + w0), pt(rootAt(y + w0), b, y + w0), top[1], top[0]], shade(color, 0.16), 1); quad([top[0], top[1], pt(rootAt(y - w0), b, y - w0), pt(rootAt(z - w0 * 1.6), a, z - w0 * 1.6)], shade(color, -0.12), 1); ridge.push({ p: top.map(w.p), d: w.depth(top[0]), on: dot3(dir([Math.cos(a), Math.sin(a), 0]), w.eye) > -0.12 }); if (ridge.at(-1).on) ridge.at(-1).d -= 1.5 * r * dot3(dir([Math.cos(a), Math.sin(a), 0]), w.eye); }
  for (const e of ridge) if (e.on) quads.push({ line: e.p, d: e.d - 0.05 });
  const cap = dir([0, 0, 1]), rim = range(41, (k) => w.p(pt(head, (k / 40) * TAU, 0))), up = dot3(cap, w.eye) > 0;
  const far = (p) => add(p, unit(sub(w.p(put([0, 0, 1])), w.p(put([0, 0, 0])))), 1e3), round = (R, z) => range(28, (k) => w.p(pt(R, (k / 28) * TAU, z))), ring = above != null && [...round(above > -hs ? head + 1.2 * g.px : r + 1.2 * g.px, above), ...round(head + 1.2 * g.px, Math.max(above, -hs * 0.7))];
  return w.paint(at, () => g.with({ alpha, clip: ring ? hullOf([...ring, ...ring.map(far)]) : undefined }, () => {
    quads.sort((a, b) => b.d - a.d); const all = quads.filter((q) => q.q).flatMap((q) => q.q); if (!all.length) return;
    for (const q of quads) q.line ? g.line(q.line, { stroke: look.edge, width: 0.9, alpha: 0.85 }) : g.poly(q.q, { fill: q.c, stroke: q.c, width: 0.6 });
    const ax = unit(sub(w.p(put([0, 0, 1])), w.p(put([0, 0, 0])))), nx = [-ax[1], ax[0]], fore = Math.hypot(...sub(w.p(put([0, 0, 1])), w.p(put([0, 0, 0])))); // outline of the plain parts
    if (fore > 0.05) for (const k of [-1, 1]) g.line([[head, -r * 0.22], [r, -hs - r * 0.22], [r, zt]].map(([R, z]) => add(w.p(put([0, 0, z])), nx, k * R)), { stroke: look.edge, width: 1.1 });
    if (up) { g.line(range(41, (k) => w.p(pt(head, (k / 40) * TAU, -r * 0.22))), { stroke: look.edge, width: 1.1 }).poly(rim, { fill: w.tone(cap, color, 0.5), stroke: look.edge, width: 1.1 }); const o = w.p(put([0, 0, 0])), u = sub(w.p(put([1, 0, 0])), o), v = sub(w.p(put([0, 1, 0])), o), q = -s0, c = Math.cos(q), d = Math.sin(q), at2 = ([x, y]) => [o[0] + u[0] * (x * c - y * d) + v[0] * (x * d + y * c), o[1] + u[1] * (x * c - y * d) + v[1] * (x * d + y * c)], h = head * 0.62, t = head * 0.13;
      g.poly((slot === "cross" ? [[-h, -t], [-t, -t], [-t, -h], [t, -h], [t, -t], [h, -t], [h, t], [t, t], [t, h], [-t, h], [-t, t], [-h, t]] : [[-head * 0.97, -t], [head * 0.97, -t], [head * 0.97, t], [-head * 0.97, t]]).map(at2), { fill: look.edge }); } else g.line(rim, { stroke: look.edge, width: 1.1 });
  }), { layer, nudge: depth != null ? depth - w.depth(at) : 0 });
}
// The tools are lists of pieces for timbers(), so that wood can hide them and they can hide wood: timbers(w, look, [board, ...chisel({ at, turn })]). cast() takes them too.
const jig = ({ at = [0, 0, 0], turn = [] }) => (off) => add3(at, turned(off, turn));
/** A bench chisel. at: the middle of its cutting edge; it stands up along +z before turn, flat back toward +x. width: of the blade. */
export function chisel({ at = [0, 0, 0], turn = [], width = 20, length = 118 } = {}) {
  const q = jig({ at, turn }), h = width / 2;
  return [
    { blocks: [box(-4.8, 0, -h, h, 0, length)], at, turn, draw: (v, look) => v.extrude({ shape: [[0, 0], [4.2, 0], [4.2, -length], [-0.6, -length], [-0.6, -length * 0.5], [-1.6, -13]].map(([x, y]) => [x - 4.2, y]), h: width, axis: "y", at: q([0, -h, 0]), color: look.steel, gloss: 0.5, turn }).done() && [[0, 1, 2], [-4.8, -1, length * 0.5]].forEach(([x, n, z]) => sheen(v, look.steel, [[x, -h, length], [x, -h, z], [x, h, z], [x, h, length]].map(q), turned([n, 0, 0], turn), 0.42)) },
    { blocks: [box(-16, 13, -15, 15, length, length + 137)], at, turn, draw: (v, look) => { const o = { turn, n: 30 };
      v.lathe({ profile: [[width * 0.28, 0], [3.6, 10], [3.8, 18], [9, 20], [9.5, 23]], at: q([-1.8, 0, length]), color: look.steel, ...o }).lathe({ profile: [[9.6, 0], [11.4, 14]], at: q([-1.8, 0, length + 23]), color: look.brass, ...o });
      v.lathe({ profile: [[11, 0], [12.6, 12], [15, 40], [14.4, 66], [13, 82], [14, 92], [12.4, 98], [0.1, 100]], at: q([-1.8, 0, length + 37]), color: shade(look.walnut, 0.08), gloss: 0.3, ...o }); } },
  ];
}
/** A joiner's mallet. at: the middle of the striking face, which looks along -x; the handle hangs toward -z before turn. head: its length, width and height. */
export function mallet({ at = [0, 0, 0], turn = [], head = [118, 58, 84] } = {}) {
  const [L, W, H] = head, [top, grip] = (MALLET[head] ??= [[prism([[0, -H / 2], [L, -H / 2], [L - 7, H / 2], [7, H / 2]], "y", -W / 2, W / 2)], [prism([[-11, -11], [-5, -14], [5, -14], [11, -11], [11, 11], [5, 14], [-5, 14], [-11, 11]], "x", H / 2, 250), box(-H / 2 - 9, -H / 2, -9, 9, -12, 12)]]);
  return [{ blocks: top, wood: "maple", at, turn }, { blocks: grip, wood: "walnut", at: add3(at, turned([L / 2, 0, 0], turn)), turn: [["y", 90], ...turn] }];
}
const MALLET = {};
/** A backsaw for joints. at: the front end of its line of teeth. The blade runs back along +x to the handle, and stands up along +z. For a saw in its cut, carve a slot 1.6 wide for the blade. */
export function saw({ at = [0, 0, 0], turn = [], length = 250, tall = 62, tooth = 5 } = {}) {
  const q = jig({ at, turn }), n = Math.floor(length / tooth), teeth = range(n, (i) => [[length - i * tooth, 0], [length - i * tooth - tooth * 0.75, -2.6]]).flat(), line = (pts) => through(pts, 5, true).map(([x, z]) => [length + x, -z]);
  const grip = line([[-16, 8], [-14, 40], [-2, 58], [22, 70], [50, 80], [66, 72], [58, 60], [70, 40], [84, 14], [98, -8], [92, -24], [74, -24], [66, -14], [46, -12], [22, -6], [2, -4]]), hole = line([[24, 14], [22, 34], [34, 50], [46, 50], [54, 36], [62, 14], [58, 4], [38, 6]]);
  const blade = { blocks: [box(0, length, -0.6, 0.6, -2.6, tall - 11)], at, turn, draw: (v, look) => v.extrude({ shape: [[0, -tall], [0, 0], ...teeth.reverse(), [length, 0], [length + 8, -tall]], h: 1.2, axis: "y", at: q([0, -0.6, 0]), color: look.steel, gloss: 0.4, turn }).done() && [-0.6, 0.6].forEach((y) => sheen(v, look.steel, [[0, y, 1], [length, y, 1], [length, y, tall - 11], [0, y, tall - 11]].map(q), turned([0, y, 0], turn), 0.34)) };
  const back = { blocks: [box(-4, length, -3, 3, tall - 11, tall + 1)], at, turn, over: [blade], draw: (v, look) => v.box({ at: q([length / 2 - 2, 0, tall - 11]), size: [length + 4, 6, 12], color: look.brass, gloss: 0.4, turn }) };
  return [blade, back, { blocks: [box(length - 15, length + 98, -10, 10, -24, 80)], at, turn, over: [blade, back], draw: (v, look) => { v.extrude({ shape: grip, holes: [hole], h: 20, axis: "y", at: q([0, -10, 0]), color: look.walnut, turn }); v.done(); for (const y of [-10.4, 9.8]) for (const [x, z] of [[2, 24], [12, 46]]) v.cylinder({ at: q([length + x, y, z]), r: 4.2, h: 0.6, axis: "y", color: look.brass, gloss: 0.4, turn }); } }];
}
/** A bar clamp that squeezes along z. at: the middle of the lower jaw's face. open: distance between the jaws, reach: from there back to the bar along +x. */
export function barClamp({ at = [0, 0, 0], turn = [], open = 100, reach = 74 } = {}) {
  const q = jig({ at, turn }), top = open + 34, piece = (x0, x1, y, z0, z1, draw) => ({ blocks: [box(x0, x1, -y, y, z0, z1)], at, turn, draw });
  const arm = (z, up) => (v, look) => v.extrude({ shape: [[-13, 0], [13, 0], [reach + 12, 6], [reach + 12, 36], [reach - 6, 36], [10, 17], [-13, 15]].map(([x, y]) => [x, up ? -y : y]), h: 18, axis: "y", at: q([0, -9, z]), color: shade(look.steel, -0.34), turn }), bar = (z, h) => (v, look) => v.box({ at: q([reach + 3, 0, z]), size: [8, 14, h], color: look.steel, gloss: 0.4, turn });
  const post = (z, h) => (v, look) => v.cylinder({ r: 5.5, h, at: q([0, 0, z]), color: look.steel, lines: 3, turn });
  return [
    piece(-13, reach + 12, 9, -36, 0, arm(0, false)), piece(reach - 1, reach + 7, 7, 0, top, bar(-5.4, top + 11)), piece(reach - 1, reach + 7, 7, top + 36, top + 74, bar(top + 36, 38)),
    piece(-13, 13, 13, open, open + 7, (v, look) => v.cylinder({ r: 13, h: 7, at: q([0, 0, open]), color: look.steel, turn })), piece(-5.5, 5.5, 5.5, open + 7, top, post(open + 7, top - open - 7)),
    piece(-13, reach + 12, 9, top, top + 36, arm(top, true)), piece(-5.5, 5.5, 5.5, top + 36, top + 56, post(top + 15, 41)),
    piece(-13.5, 13.5, 13.5, top + 56, top + 144, (v, look) => v.lathe({ profile: [[7, 0], [12.5, 8], [13.5, 40], [12, 78], [9, 86], [0.1, 88]], at: q([0, 0, top + 56]), color: look.walnut, n: 30, gloss: 0.3, turn })),
  ];
}
