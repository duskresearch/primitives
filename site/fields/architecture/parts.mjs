// Objects shared by the Architecture drawings. 100 units are 1 meter.
//
// The view: build with yard(g). It is a solid space in which x runs right and z runs up at true size, and depth (y) slides up and to the right.
// Put the FRONT of everything on y = 0. Then a flat drawing made with g at the page point [x, -z] lies exactly on that front:
//   const w = yard(g); column(w, look, {...}); w.done(); force(g, look, [[0, -400], [0, 0]], { tons: 10, t });
// Order: the solids, w.done(), then force(), then plate() over the joints, so that the lines run into the iron.
// Force: red is a push, blue is a pull, and the width of the line is F units for every ton. Nothing else shows force.
import { TAU, add, along, clamp, dist, hash, length, lerp, perp, polar, rad, range, spread, sub, through, unit, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";

export const M = 100, F = 2.2;                 // units in a meter, and units of line width for one ton of force
export const DEPTH = [0.24, -0.14];            // where one unit of depth goes on the page

// ---- The view ----------------------------------------------------------------------------------------------------------------
const TY = Math.atan(DEPTH[0]), TP = Math.atan(-DEPTH[1] * Math.cos(TY));
const AF = [1 / Math.cos(TY), (-Math.sin(TY) * Math.tan(TP)) / Math.cos(TY), 0, 1 / Math.cos(TP)];
/** The page point of a space point [right, away, up]. The front plane y = 0 is true: page([x, 0, z]) is [x, -z]. */
export const page = ([x, y, z = 0]) => [x + y * DEPTH[0], -z + y * DEPTH[1]];
/** A solid space (see engine/solid.mjs) seen from the front, a little from above and from the right. Finish with .done(). */
export function yard(g) {
  const w = space(g, { yaw: -TY * 180 / Math.PI, pitch: TP * 180 / Math.PI }), done = w.done;
  w.page = page;
  w.done = () => { const c = g.ctx; c.save(); c.transform(AF[0], AF[1], AF[2], AF[3], 0, 0); done(); c.restore(); return w; };
  return w;
}
/** True when page box [x0, y0, x1, y1] can be seen. Use it to skip what is off the screen. */
export const near = (env, x0, y0, x1, y1) => env.view[0] < x1 && env.view[2] > x0 && env.view[1] < y1 && env.view[3] > y0;

// ---- Numbers -----------------------------------------------------------------------------------------------------------------
/** Solve n equations. A is a list of rows, b the right side. */
export function linear(A, b) {
  const n = b.length, m = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; const d = m[c][c] || 1e-12; for (let r = 0; r < n; r++) if (r !== c) { const k = m[r][c] / d; if (k) for (let q = c; q <= n; q++) m[r][q] -= k * m[c][q]; } }
  return m.map((r, i) => r[n] / (r[i] || 1e-12));
}
/** Forces in a pin-jointed frame. nodes [[x, z]], bars [[i, j]], loads { node: [right, up] } in tons, held [[node, "x" or "z"]] (three of them).
 *  bars + held must equal 2 x nodes. Returns { bars: [tons, + is pull, - is push], held: [tons] }. */
export function frame({ nodes, bars, loads, held }) {
  const n = nodes.length * 2, A = range(n, () => Array(n).fill(0)), b = Array(n).fill(0);
  bars.forEach(([i, j], k) => { const u = unit(sub(nodes[j], nodes[i])); A[2 * i][k] = u[0]; A[2 * i + 1][k] = u[1]; A[2 * j][k] = -u[0]; A[2 * j + 1][k] = -u[1]; });
  held.forEach(([i, ax], k) => { A[2 * i + (ax === "z" ? 1 : 0)][bars.length + k] = 1; });
  for (const i in loads) { b[2 * i] -= loads[i][0]; b[2 * i + 1] -= loads[i][1]; }
  const f = linear(A, b); return { bars: f.slice(0, bars.length), held: f.slice(bars.length) };
}
/** A chain or cable of a given length hanging between two page points, as page points. If it is too short it is drawn tight. */
export function hang(a, b, L, n = 60) {
  const flip = a[0] > b[0], [p, q] = flip ? [b, a] : [a, b], h = q[0] - p[0], v = q[1] - p[1], D = Math.sqrt(Math.max(1e-9, L * L - v * v));
  let pts;
  if (h < 1e-6 || D <= h * 1.0001) pts = range(n + 1, (i) => [lerp(p[0], q[0], i / n), lerp(p[1], q[1], i / n)]);
  else {
    let lo = 1e-6, hi = 60; for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; Math.sinh(m) / m < D / h ? (lo = m) : (hi = m); }
    const c = h / (2 * lo), mid = (p[0] + q[0]) / 2 + c * Math.asinh(v / (2 * c * Math.sinh(lo))), y0 = p[1] + c * Math.cosh((p[0] - mid) / c);
    pts = range(n + 1, (i) => { const x = lerp(p[0], q[0], i / n); return [x, y0 - c * Math.cosh((x - mid) / c)]; });
  }
  return flip ? pts.reverse() : pts;
}
/** A weight of P tons on the crown of a round arch: how hard each foot pushes out, down, and along the stones, in tons. */
export const crown = (P) => { const out = P / Math.PI, down = P / 2; return { out, down, along: Math.hypot(out, down) }; };

// ---- Force -------------------------------------------------------------------------------------------------------------------
/** The path a force takes: a band F units wide for every ton. pts are page points in the direction the force is passed on.
 *  o: { tons: number, or one per point; pull: true for blue; to: 0-1 how much of it is drawn; t: clock, makes the marks travel; alpha; scale; min: thinnest line in pixels } */
export function force(g, look, pts, o = {}) {
  const { tons = 10, pull = false, to = 1, t = 0, scale = 1, min = 1.4, marks = true } = o, a = o.alpha ?? 1; if (to <= 0 || a <= 0.003) return g;
  const L = length(pts), run = upto(pts, to), n = run.length, color = pull ? look.pull : look.load, at = (i) => Math.max(Math.abs(Array.isArray(tons) ? tons[Math.min(i, tons.length - 1)] : tons) * F * scale, min * g.px) / 2;
  if (n < 2 || L < 1e-6) return g;
  const side = (s, more) => run.map((p, i) => { const u = i ? unit(sub(p, run[i - 1])) : unit(sub(run[1], p)), v = i < n - 1 ? unit(sub(run[i + 1], p)) : u, m = perp(unit(add(u, v))), k = Math.min(2, 1 / Math.max(0.5, Math.hypot(...add(u, v)) / 2)); return add(p, m, s * (at(i) + more) * k); });
  const tip = to < 1 && o.tip !== false, d1 = unit(sub(run[n - 1], run[n - 2])), band = (more) => [...side(1, more), ...(tip ? [add(run[n - 1], d1, at(n - 1) * 1.1 + more)] : []), ...side(-1, more).reverse()];
  return g.with({ alpha: a }, () => {
    g.poly(band(1.5 * g.px), { fill: alpha(look.linen, 0.85) }).poly(band(0), { fill: color });
    const w = at(0) * 2, q = w / g.px; if (!marks || q < 5) return;
    const gap = Math.max(w * 2.1, 26), arrows = [], len = length(run);
    for (let s = (((t * 34) % gap) + gap) % gap; s < len - w * 0.4; s += gap) { const { p, dir, i } = along(run, s / len), h = at(i) * 0.56, m = perp(dir); if (s < w * 0.4) continue; arrows.push([add(add(p, m, h), dir, -h * 0.55), add(p, dir, h * 0.55), add(add(p, m, -h), dir, -h * 0.55)]); }
    g.line(arrows, { stroke: look.linen, thick: w * 0.13, alpha: 0.9, cap: "butt", join: "miter" });
  });
}
/** A single force as an arrow: its length is k units for every ton, its body is as wide as the band. at is its tail, or its tip with into: true. dir is a page direction. */
export function shove(g, look, at, dir, tons, o = {}) {
  const { pull = false, k = 12, into = false } = o, a = o.alpha ?? 1, u = unit(dir), L = Math.abs(tons) * k, W = Math.max(Math.abs(tons) * F, 3 * g.px), H = Math.min(W * 2, L * 0.7), m = perp(u), A = into ? add(at, u, -L) : at, B = add(A, u, L), N = add(B, u, -H); if (L < 1 || a <= 0.003) return g;
  return g.poly([add(A, m, W / 2), add(N, m, W / 2), add(N, m, W * 1.35), B, add(N, m, -W * 1.35), add(N, m, -W / 2), add(A, m, -W / 2)], { fill: pull ? look.pull : look.load, stroke: look.linen, width: 1.6, alpha: a });
}

// ---- The load ----------------------------------------------------------------------------------------------------------------
/** The red iron weight. at: middle of its base [x, y, z] (y is its middle, so use y = 62 to put the front on 0). Cast iron at true size: 10 tons is 1.24 m wide.
 *  o: { at, tons, mark: what is cast on it (default the tons), ring: 0 leaves the ring off, lean: degrees the ring has tipped }. Width of its base: weightSize(tons). */
export const weightSize = (tons = 10) => 124 * Math.cbrt(tons / 10);
/** Top of the ring above the base, for hooks and handles. */
export const weightTop = (tons = 10) => 1.28 * weightSize(tons);
export function weight(w, look, o = {}) {
  const { g } = w, { at = [0, 62, 0], tons = 10, mark = String(+tons.toFixed(1)), unit: u = "TONS", ring = 1, lean = 0, color = look.load } = o, k = weightSize(tons) / 124, [X, Y, Z] = at;
  const q = (r, z) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => [X + x * k, Y + y * k, Z + z * k]), L = [q(62, 0), q(54, 92), q(47, 104)], d = w.depth([X, Y, Z + 50 * k]);
  const side = (A, B, i, j) => [A[i], A[j], B[j], B[i]];
  if (o.shadow !== 0) w.face([[62, -58], [70, -48], [70, 60], [-40, 60]].map(([x, y]) => [X + x * k, Y + y * k, Z + 0.2]), { fill: alpha(look.shadow, 0.42), edge: null, depth: d + 0.01 });
  for (const [A, B, e] of [[L[0], L[1], 0], [L[1], L[2], -0.001]]) for (const [i, j] of [[1, 2], [0, 1]]) w.face(side(A, B, i, j), { fill: i ? mix(color, look.edge, e ? 0.2 : 0.36) : shade(color, e ? 0.17 : 0.02), depth: d + e - (i ? 0 : 0.0005) });
  w.face(L[2], { fill: shade(color, 0.08), depth: d - 0.002 });
  w.paint(at, () => {
    // worn edges catch the light
    const p = (v) => w.p(v), hi = shade(color, 0.5), lo = shade(color, -0.5), f = (x, z) => { const r = lerp(62, 54, z / 92); return p([X + x * r / 58 * k, Y - r * k, Z + z * k]); };
    g.line([[p(L[1][0]), p(L[1][1])], [p(L[2][0]), p(L[2][1])], [f(-57, 2), f(-57, 91)], [p(L[1][1]), p(L[1][2])]], { stroke: hi, width: 1.1, alpha: 0.75 });
    // a sunk panel with the number standing up out of it
    const box = (m) => { const a = 45 - m, b = 11 + m, c = 82 - m, r = 7; return [[-a + r, b], [a - r, b], [a, b + r], [a, c - r], [a - r, c], [-a + r, c], [-a, c - r], [-a, b + r]].map(([x, z]) => f(x, z)); };
    g.poly(box(0), { fill: shade(color, -0.17), stroke: lo, width: 1 }); const e = box(1.6); g.line([[e[7], e[0], e[1], e[2]]], { stroke: hi, width: 1.2, alpha: 0.7 }).line([[e[3], e[4], e[5], e[6]]], { stroke: shade(color, -0.6), width: 1.6, alpha: 0.7 });
  }, { nudge: d - w.depth(at) - 0.003 });
  w.decal([X, Y - 58 * k, Z + 46 * k], [1, 0, 0], [0, -0.087, -1], () => {
    const word = (s, y, size, track) => { for (const [dx, dy, c] of [[1.2, 1.4, mix(color, look.edge, 0.55)], [-0.6, -0.7, shade(color, 0.6)], [0, 0, shade(color, 0.2)]]) g.type(s, [dx * k + track * k / 2, (y + dy) * k], size * k, { fill: c, weight: 600, track: track * k }); };
    const n = String(mark).length, big = n > 3 ? 34 : n > 2 ? 44 : 54; word(mark, u ? -5 : 3, big, 0); if (u) word(u, 25, 12.5, 2.2);
  }, { nudge: d - w.depth([X, Y - 58 * k, Z + 46 * k]) - 0.004 });
  if (ring) {
    const zt = Z + 104 * k, tip = rad(lean), R = 24 * k, T = 9.5 * k, iron = look.iron;
    w.box({ at: [X, Y, zt], size: [42 * k, 28 * k, 5 * k], color: iron, depth: d - 0.02, layer: o.layer });
    // the ring stands in the front plane and turns about its lowest point when it leans
    w.decal([X, Y, zt + 7 * k], [1, 0, 0], [0, Math.sin(tip), -Math.cos(tip)], () => {
      const c = [0, -R]; g.circle(c, R, { stroke: look.edge, thick: T + 2.4 * g.px }).circle(c, R, { stroke: iron, thick: T });
      g.arc(c, R + T * 0.24, 3.3, 5.2, { stroke: shade(iron, 0.6), thick: T * 0.2 }).arc(c, R - T * 0.2, 0.2, 1.9, { stroke: shade(iron, 0.45), thick: T * 0.14, alpha: 0.8 }).arc(c, R + T * 0.3, 0.1, 1.8, { stroke: shade(iron, -0.45), thick: T * 0.24 }).arc(c, R - T * 0.3, 3.4, 5.4, { stroke: shade(iron, -0.45), thick: T * 0.24 });
    }, { nudge: d - 0.03 - w.depth([X, Y, zt + 7 * k]), layer: o.layer });
    // the staple that holds it
    w.decal([X, Y - 9 * k, zt + 5 * k], [1, 0, 0], [0, 0, -1], () => { const q = [[0, 0], [0, -15 * k]]; g.line(q, { stroke: look.edge, thick: 10 * k + 2.4 * g.px }).line(q, { stroke: iron, thick: 10 * k }).line([[-2 * k, -1 * k], [-2 * k, -15 * k]], { stroke: shade(iron, 0.55), thick: 1.8 * k }); }, { nudge: d - 0.04 - w.depth([X, Y - 9 * k, zt + 5 * k]), layer: o.layer });
  }
  return w;
}

// ---- Stone -------------------------------------------------------------------------------------------------------------------
const warm = (look, c) => mix(c, look.timber, 0.13); // light bounced from the ground warms the shaded sides
/** Chisel marks on a front face given as page or view points: a smooth margin around a pecked middle. */
function dress(g, look, pts, color, seed) {
  const c = pts.reduce((a, p) => add(a, p, 1 / pts.length), [0, 0]), R = Math.max(...pts.map((p) => dist(p, c))), q = R / g.px; if (q < 14) return;
  const inner = pts.map((p) => add(p, unit(sub(c, p)), Math.min(R * 0.16, 7)));
  g.poly(inner, { stroke: shade(color, -0.35), width: 0.6, alpha: 0.4 });
  if (q < 34) return;
  const n = clamp(Math.round(q / 3), 8, 70), pecks = [], lights = [];
  for (let i = 0; i < n; i++) { const a = i % pts.length, b = (a + 1) % pts.length, u = hash(i, seed), v = Math.sqrt(hash(i, seed + 7)) * 0.92, e = add(inner[a], sub(inner[b], inner[a]), u), p = add(c, sub(e, c), v), l = 0.5 + 1.6 * hash(i, seed + 3) ** 2, t = spread(i, seed + 4) * 0.5 - 0.9; (i % 4 ? pecks : lights).push([p, add(p, [l * Math.cos(t), l * Math.sin(t)])]); }
  g.line(pecks, { stroke: shade(color, -0.45), width: 1.1, alpha: 0.4 }).line(lights, { stroke: shade(color, 0.7), width: 1.3, alpha: 0.8 });
}
/** One cut stone. shape: its front as [[x, z], ...]. o: { shape, y: [front, back], color, seed, tint: false keeps the color exact, plain: true leaves out the chisel marks, alpha, width, lift } */
export function stone(w, look, o) {
  const { shape, y = [0, 100], seed = 0, plain = false } = o, base = o.color ?? look.stone, color = o.tint === false ? base : shade(base, spread(seed, 5) * 0.075), n = shape.length, cx = shape.reduce((a, p) => a + p[0], 0) / n, cz = shape.reduce((a, p) => a + p[1], 0) / n, d = o.depth ?? w.depth([cx, (y[0] + y[1]) / 2, cz]);
  w.extrude({ shape: shape.map(([x, z]) => [x, -z]), at: [0, y[0], 0], h: y[1] - y[0], axis: "y", color, side: warm(look, color), depth: d, alpha: o.alpha, width: o.width ?? 1, layer: o.layer });
  if (!plain) w.paint([cx, y[0], cz], () => w.g.with({ alpha: o.alpha }, () => dress(w.g, look, shape.map(([x, z]) => w.p([x, y[0], z])), color, seed * 13 + 1)), { nudge: d - w.depth([cx, y[0], cz]) - 0.0001, layer: o.layer });
  return w;
}
/** A square stone. at: [middle x, front y, bottom z], size: [wide, deep, high]. */
export const block = (w, look, { at: [x, y, z], size: [a, b, c], ...o }) => stone(w, look, { shape: [[x - a / 2, z], [x + a / 2, z], [x + a / 2, z + c], [x - a / 2, z + c]], y: [y, y + b], ...o });
/** A wall, pier or tower of coursed stone. foot and top are [left x, right x], z: [bottom, top]. The sides may slope. o: { course: height of a course, long: length of a stone, color, brick: true } */
export function wall(w, look, o) {
  const { foot, top = o.foot, z: [z0, z1], y = [0, 100], seed = 0 } = o, { g } = w, brick = o.brick, course = o.course ?? (brick ? 14 : 40), long = o.long ?? (brick ? 40 : 84), base = o.color ?? (brick ? look.brick : look.stone), X = (s, z) => lerp(foot[s], top[s], (z - z0) / (z1 - z0)), d = o.depth ?? w.depth([(foot[0] + foot[1]) / 2, (y[0] + y[1]) / 2, (z0 + z1) / 2]);
  const rows = Math.max(1, Math.round((z1 - z0) / course)), H = (z1 - z0) / rows;
  w.extrude({ shape: [[foot[0], -z0], [foot[1], -z0], [top[1], -z1], [top[0], -z1]], at: [0, y[0], 0], h: y[1] - y[0], axis: "y", color: base, side: warm(look, base), depth: d, layer: o.layer });
  w.paint([0, 0, 0], () => {
    const joint = shade(base, -0.55), lines = [], [vx0, vy0, vx1, vy1] = g.env.view, sc = H / g.px;
    for (let r = 0; r < rows; r++) {
      const a = z0 + r * H, b = a + H, top0 = w.p([X(0, a), y[0], a]); if (-b > vy1 + 60 || -a < vy0 - 60) continue;
      const cuts = [X(0, (a + b) / 2)]; let x = X(0, a) + long * (r % 2 ? 0.5 : 1) * (brick ? 1 : 0.85 + 0.3 * hash(r, seed)); while (x < X(1, a) - long * 0.3) { cuts.push(x); x += long * (brick ? 1 : 0.8 + 0.4 * hash(r * 31 + cuts.length, seed)); } cuts.push(X(1, (a + b) / 2));
      for (let i = 1; i < cuts.length; i++) {
        const l = i === 1, e = i === cuts.length - 1, sh = [[l ? X(0, a) : cuts[i - 1], a], [e ? X(1, a) : cuts[i], a], [e ? X(1, b) : cuts[i], b], [l ? X(0, b) : cuts[i - 1], b]].map(([px, pz]) => w.p([px, y[0], pz])), s = seed * 100 + r * 17 + i, c = shade(w.tone([0, -1, 0], base), spread(s, 9) * (brick ? 0.16 : 0.08));
        g.poly(sh, { fill: c }); if (!brick && sc > 14) dress(g, look, sh, c, s); if (!e) lines.push([sh[1], sh[2]]);
      }
      if (r) lines.push([top0, w.p([X(1, a), y[0], a])], [w.p([X(1, a), y[0], a]), w.p([X(1, a), y[1], a])]);
    }
    if (sc > 3) g.line(lines, { stroke: joint, width: sc > 12 ? 0.9 : 0.6, alpha: 0.8 });
    g.poly([w.p([foot[0], y[0], z0]), w.p([foot[1], y[0], z0]), w.p([top[1], y[0], z1]), w.p([top[0], y[0], z1])], { stroke: look.edge, width: 1.1 });
  }, { nudge: d - w.depth([0, 0, 0]) - 0.0001, layer: o.layer });
  return w;
}

/** A Doric column of stacked drums, fluted, with its capital. at: middle of its foot [x, y, z]. h: full height with the capital. r: radius at the foot (54). o: { drums, cap: false for a bare shaft, y of the front face is at y - r } */
export const COLUMN = { r: 54, abacus: 142, cap: 62 };
export const columnRadius = (o, u) => (o.r ?? 54) * (1 - 0.2 * clamp(u) ** 1.35);
export function column(w, look, o) {
  const { g } = w, { at: [X, Y, Z], h = 600, r = 54, drums = 5, cap = true, color = look.stone, seed = 0 } = o, k = r / 54, top = h - (cap ? 62 * k : 0), N = 20, fine = r / g.px, S = fine > 60 ? 9 : fine > 18 ? 6 : 3, rows = 10;
  const R = (u) => columnRadius({ r }, u), groove = (j, deep = 0.066) => 1 - deep * Math.sin((Math.PI * j) / S), pt = (a, m, u) => w.p([X + Math.cos(a) * R(u) * m, Y + Math.sin(a) * R(u) * m, Z + top * u]);
  w.paint([X, Y, Z + top / 2], () => {
    const strips = [], [, vy0, , vy1] = g.env.view, us = range(rows + 1, (i) => i / rows), u0 = clamp((-vy1 - Z - 80) / top), u1 = clamp((-vy0 - Z + 80) / top); if (u1 <= u0) return;
    const span = us.map((u) => lerp(u0, u1, u));
    for (let f = 0; f < N; f++) for (let j = 0; j < S; j++) {
      const a0 = ((f + j / S) / N) * TAU + TAU / 4 + TAU / 40, a1 = ((f + (j + 1) / S) / N) * TAU + TAU / 4 + TAU / 40, m0 = groove(j), m1 = groove(j + 1), turn = (d) => { const e0 = groove(j, d), e1 = groove(j + 1, d), dx = Math.cos(a1) * e1 - Math.cos(a0) * e0, dy = Math.sin(a1) * e1 - Math.sin(a0) * e0, l = Math.hypot(dx, dy); return [dy / l, -dx / l, 0]; }, n = turn(0.066);
      if (n[0] * w.eye[0] + n[1] * w.eye[1] <= 0.02) continue;
      strips.push({ a0, a1, m0, m1, j, d: w.depth([Math.cos(a0), Math.sin(a0), 0]), c: shade(mix(w.tone(turn(0.1), color), look.timber, 0.07), -0.13 * Math.sin((Math.PI * (j + 0.5)) / S)) });
    }
    strips.sort((p, q) => q.d - p.d);
    for (const s of strips) { const q = [...span.map((u) => pt(s.a0, s.m0, u)), ...span.map((u) => pt(s.a1, s.m1, u)).reverse()]; g.poly(q, { fill: s.c, stroke: s.c, width: 0.7 }); }
    if (fine > 14) for (const s of strips) if (s.j === 0) { const e = span.map((u) => pt(s.a0, 1, u)); g.line(e, { stroke: shade(color, -0.6), width: 0.8, alpha: 0.6 }); if (fine > 40) g.line(e.map((p) => [p[0] + 1.3 * g.px, p[1]]), { stroke: shade(color, 0.8), width: 1, alpha: 0.8 }); }
    // joints between the drums, following the flutes
    const eyeA = Math.atan2(w.eye[1], w.eye[0]), ringAt = (u) => range(121, (i) => { const a = eyeA + (i / 60 - 1) * 1.42, p = ((((a - TAU / 4 - TAU / 40) / TAU) * N) % 1 + 1) % 1; return pt(a, groove(p * S), u); }).filter((p, i, all) => all.every((q, j) => (j < i ? q[0] < p[0] : j > i ? q[0] > p[0] : true)));
    for (let i = 1; i < drums; i++) { const u = i / drums + spread(i, seed + 3) * 0.018; if (u < u0 || u > u1) continue; const q = ringAt(u); g.line(q, { stroke: look.edge, width: 1.2, alpha: 0.85 }); if (fine > 30) g.line(q.map((p) => [p[0], p[1] + 1.5 * g.px]), { stroke: shade(color, 0.75), width: 1, alpha: 0.8 }); }
    const edge = (s) => span.map((u) => { const a = eyeA + s * Math.PI / 2; return pt(a, 1, u); }); g.line([edge(-1), edge(1)], { stroke: look.edge, width: 1.2 }); if (u0 <= 0.001) g.line(ringAt(0), { stroke: look.edge, width: 1.1 });
  }, { layer: o.layer });
  if (cap) {
    const z = Z + top, t = R(1);
    w.lathe({ at: [X, Y, z - 1], profile: [[t, 0], [t + 1.5 * k, 3 * k], [t + 0.5 * k, 5 * k], [t + 3 * k, 8 * k], [t + 2 * k, 10 * k], [t + 5 * k, 13 * k], [t + 17 * k, 25 * k], [t + 21 * k, 30 * k]], color, n: 64, gloss: 0, creases: [2, 4], depth: w.depth([X, Y, z + 18 * k]), layer: o.layer });
    w.lathe({ at: [X, Y, z - 1], profile: [[t + 21 * k, 30 * k], [t + 23.5 * k, 34 * k], [t + 23.5 * k, 38 * k]], color: shade(color, -0.4), n: 64, gloss: 0, depth: w.depth([X, Y, z + 19 * k]), layer: o.layer }); // in the shadow of the square slab above
    block(w, look, { at: [X, Y - 71 * k, z + 36 * k], size: [142 * k, 142 * k, 26 * k], color, seed: seed + 2, tint: false, layer: o.layer });
  }
  return w;
}

// ---- Arches ------------------------------------------------------------------------------------------------------------------
/** The wedge stones of an arch, as front shapes [[x, z], ...] from the left foot to the right. The middle one is the keystone.
 *  o: { at: [x, z] of the center of the circle, r: inside radius, R: outside radius, n: an odd number of stones, from, to: degrees above the ground on the right and left (0, 180), key: how much wider the keystone is, crest: how far it stands up } */
export function wedges({ at = [0, 0], r = 200, R = 280, n = 11, from = 0, to = 180, key = 1.3, crest = 22 }) {
  const tot = rad(to - from), one = tot / (n - 1 + key), mid = (n - 1) / 2; let a = rad(to); const P = (rr, t) => [at[0] + rr * Math.cos(t), at[1] + rr * Math.sin(t)];
  return range(n, (i) => {
    const w = one * (i === mid ? key : 1), b = a - w, m = 7, inn = range(m + 1, (j) => P(r, lerp(b, a, j / m))), out = i === mid && crest ? (() => { const z = at[1] + R + crest, s = (t) => { const c = Math.cos(t), v = Math.sin(t); return [at[0] + ((R + crest) * c) / v, z]; }; return [s(a), s(b)]; })() : range(m + 1, (j) => P(R, lerp(a, b, j / m)));
    const shape = [...inn, ...out], c = P((r + R) / 2, (a + b) / 2); a = b; return { shape, c, angle: a + w / 2, key: i === mid };
  });
}
/** Draws them. o: the same as wedges, and { y, colors: [one, other] for a striped arch, shown: 0-1 how far it is built from both feet, gap: units each stone slides outward, seed } */
export function arch(w, look, o) {
  const list = wedges(o), n = list.length, mid = (n - 1) / 2, { colors = [look.stone], y = [0, 100], gap = 0, shown = 1 } = o;
  list.forEach((s, i) => {
    const from = Math.min(i, n - 1 - i), a = clamp(shown * (mid + 1) - from); if (a <= 0) return;
    const out = [Math.cos(s.angle) * gap, Math.sin(s.angle) * gap + (1 - a) * 40];
    stone(w, look, { shape: s.shape.map((p) => add(p, out)), y, color: colors[from % colors.length], seed: (o.seed ?? 3) + i, alpha: a, layer: o.layer });
  });
  return w;
}
/** The path a push takes through the middle of the ring: half an arch as page points, from the crown to one foot. side: -1 left, 1 right. */
export const archPath = ({ at = [0, 0], r = 200, R = 280, from = 0 }, side = 1, n = 40) => range(n + 1, (i) => { const t = lerp(Math.PI / 2, rad(from), i / n), q = (r + R) / 2; return [at[0] + side * q * Math.cos(t), -at[1] - q * Math.sin(t)]; });

// ---- Timber and iron ---------------------------------------------------------------------------------------------------------
/** A straight bar between two points [x, z] on the front plane. o: { a, b, thick (22), y: [front, back], color (timber), past: units it runs on beyond each end, seed, alpha, depth } Timber gets grain. */
export function bar(w, look, o) {
  const { a, b, thick = 22, y = [0, 20], color = look.timber, past = 0, seed = 0 } = o, u = unit(sub(b, a)), m = perp(u), A = add(a, u, -past), B = add(b, u, past), q = [add(A, m, -thick / 2), add(B, m, -thick / 2), add(B, m, thick / 2), add(A, m, thick / 2)], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = o.depth ?? w.depth([c[0], (y[0] + y[1]) / 2, c[1]]);
  w.extrude({ shape: q.map(([x, z]) => [x, -z]), at: [0, y[0], 0], h: y[1] - y[0], axis: "y", color, depth: d, alpha: o.alpha, layer: o.layer });
  if (color === look.timber) w.paint([c[0], y[0], c[1]], () => {
    const { g } = w, L = dist(A, B), n = thick / g.px > 14 ? 5 : thick / g.px > 6 ? 2 : 0; if (!n) return;
    g.with({ alpha: o.alpha }, () => { g.line(range(n, (i) => { const s = ((i + 0.6) / n - 0.5) * thick * 0.86; return range(13, (j) => { const v = add(add(A, u, (L * j) / 12), m, s + Math.sin(j * 0.9 + i * 2 + seed) * thick * 0.035); return w.p([v[0], y[0], v[1]]); }); }), { stroke: shade(color, -0.42), width: 0.8, alpha: 0.5 }); });
  }, { nudge: d - w.depth([c[0], y[0], c[1]]) - 0.0001, layer: o.layer });
  return w;
}
/** An iron plate with bolts over a joint, or a single pin. at: page point. o: { r, sides (8), bolts (4), turn, color } r under 8 draws a plain round pin. */
export function plate(g, look, at, o = {}) {
  const { r = 22, sides = 8, bolts = 4, turn = 0, color = look.iron } = o, a = o.alpha ?? 1, bolt = (p, s) => g.circle([p[0] + s * 0.12, p[1] + s * 0.16], s, { fill: alpha(look.shadow, 0.5) }).circle(p, s, { fill: shade(color, 0.12), stroke: look.edge, width: 0.9 }).arc(p, s * 0.6, 3.3, 5, { stroke: shade(color, 0.65), width: 1 }); if (a <= 0.003) return g;
  return g.with({ alpha: a }, () => {
    if (r < 8) return bolt(at, r);
    const q = range(sides, (i) => polar(r, ((i + 0.5) / sides) * TAU + turn, at)); g.poly(q.map((p) => add(p, [r * 0.06, r * 0.09])), { fill: alpha(look.shadow, 0.35) }).poly(q, { fill: color, stroke: look.edge, width: 1.1 }).line(range(sides, (i) => polar(r * 0.9, ((i + 0.5) / sides) * TAU + turn, at)).slice(Math.floor(sides * 0.45), Math.floor(sides * 0.95)), { stroke: shade(color, 0.5), width: 1, alpha: 0.8 });
    if (r / g.px > 7) for (let i = 0; i < bolts; i++) bolt(polar(r * 0.62, (i / bolts) * TAU + turn + TAU / 8, at), r * 0.13);
  });
}
/** Twisted iron cable through page points. thick in units. */
export const cable = (g, look, pts, thick = 16, o = {}) => g.cord(pts, thick, o.color ?? look.iron, { twist: thick / g.px > 5 ? thick * 0.8 : 0, light: 0.4, ...o });
/** A chain through page points: links seen flat and on edge in turn. link: length of one link. at each link you can hang something: returns the middle of every link. */
export function chain(g, look, pts, link = 22, o = {}) {
  const L = length(pts), n = Math.max(1, Math.round(L / link)), color = o.color ?? look.iron, out = [], s = link * 0.2;
  const one = (i) => { const { p } = along(pts, (i + 0.5) / n), a = along(pts, i / n).p, b = along(pts, (i + 1) / n).p, u = unit(sub(b, a)); out[i] = p; g.with({ at: p, rot: Math.atan2(u[1], u[0]) }, () => { const l = link * 0.74, h = link * 0.36; if (i % 2) g.line([[-l + s, 0], [l - s, 0]], { stroke: look.edge, thick: s + 2 * g.px }).line([[-l + s, 0], [l - s, 0]], { stroke: shade(color, 0.05), thick: s }).line([[-l + s, -s * 0.22], [l - s, -s * 0.22]], { stroke: shade(color, 0.6), thick: s * 0.22, alpha: 0.7 }); else { const box = [-l + s / 2, -h + s / 2, 2 * l - s, 2 * h - s, { r: h - s / 2 }], put = (o2) => g.rect(...box.slice(0, 4), { ...box[4], ...o2 }); put({ stroke: look.edge, thick: s + 2 * g.px }); put({ stroke: color, thick: s }); g.line([[-l + h, -h + s * 0.36], [l - h, -h + s * 0.36]], { stroke: shade(color, 0.6), thick: s * 0.22, alpha: 0.7 }); } }); };
  for (let i = 0; i < n; i += 2) one(i); for (let i = 1; i < n; i += 2) one(i); return out;
}
/** A steel I-section running away from you or across the page. o: { at: [x, y, z] middle of its underside, h, b: flange width, tf, tw, long, axis: "x" across, "y" away, turn, color } */
export const ibeam = (w, look, { at, h = 60, b = 40, tf = 6, tw = 4.4, long = 400, axis = "x", color = look.iron, ...o }) => { const s = [[-b / 2, 0], [b / 2, 0], [b / 2, tf], [tw / 2, tf], [tw / 2, h - tf], [b / 2, h - tf], [b / 2, h], [-b / 2, h], [-b / 2, h - tf], [-tw / 2, h - tf], [-tw / 2, tf], [-b / 2, tf]]; return axis === "y" ? w.extrude({ shape: s.map(([x, z]) => [x, -z]), h: long, axis: "y", at: [at[0], at[1], at[2]], color, ...o }) : w.extrude({ shape: s.map(([y, z]) => [-z, y]), h: long, axis: "x", at: [at[0] - long / 2, at[1], at[2]], color, ...o }); };

// ---- Ground and people -------------------------------------------------------------------------------------------------------
/** Earth cut open. line: its surface as page points from left to right. down: how far it goes. */
export function earth(g, look, line, down = 300, o = {}) {
  const c = o.color ?? look.earth, [x0, y0] = line[0], x1 = line.at(-1)[0], base = Math.max(...line.map((p) => p[1])) + down, shape = [...line, [x1, base], [x0, base]], top = Math.min(...line.map((p) => p[1])), v = g.env.view, a = Math.max(x0, v[0] - 40), b = Math.min(x1, v[2] + 40); if (b <= a) return g;
  const yAt = (x) => { for (let i = 1; i < line.length; i++) if (x <= line[i][0]) return lerp(line[i - 1][1], line[i][1], (x - line[i - 1][0]) / (line[i][0] - line[i - 1][0] || 1)); return line.at(-1)[1]; };
  g.poly(shape, { fill: g.linear([0, top], [0, base], [[0, shade(c, 0.1)], [0.5, c], [1, mix(c, look.ground, o.fade ?? 0.9)]]) });
  g.with({ clip: shape }, () => {
    const step = 46, i0 = Math.floor(a / step), i1 = Math.ceil(b / step), dashes = [], rows = Math.ceil((base - top) / 30);
    for (let i = i0; i <= i1; i++) for (let j = 0; j < rows; j++) { const s = i * 977 + j, x = (i + hash(s, 1)) * step, y = yAt(x) + 14 + (j + hash(s, 2) * 0.8) * 30, k = 1 - (y - top) / (base - top); if (k <= 0.05 || y < v[1] - 20 || y > v[3] + 20) continue; if (hash(s, 3) > 0.86) { const r = 4 + hash(s, 4) * 9; g.ellipse([x, y], r, r * 0.66, { fill: shade(c, 0.22), stroke: shade(c, -0.5), width: 0.8, alpha: k }, spread(s, 5) * 0.5); } else if (hash(s, 3) > 0.3) dashes.push([[x, y], [x + 9 + hash(s, 6) * 20, y - 2]]); }
    g.line(dashes, { stroke: shade(c, -0.42), width: 0.8, alpha: 0.42 });
  });
  g.line(line, { stroke: look.edge, width: 1.5 });
  if (o.grass !== false) { const blades = []; for (let i = Math.floor(a / 9); i < b / 9; i++) { if (hash(i, 8) < 0.45) continue; const x = i * 9 + hash(i, 9) * 8; if (x < x0 || x > x1) continue; const y = yAt(x), h = 5 + hash(i, 10) * 8; blades.push([[x, y], [x + spread(i, 11) * 4, y - h]]); } g.line(blades, { stroke: look.edge, width: 0.9, alpha: 0.7 }); }
  return g;
}
/** A person walking past, for scale: 1.7 m tall. at: page point under the feet. o: { h, face: 1 right or -1 left, step: 0-1 through the stride, coat, alpha } */
export function person(g, look, at, o = {}) {
  const { h = 170, face = 1, step = 0.15, coat = look.slate } = o, k = h / 170, s = Math.sin(step * TAU);
  return g.with({ at, scale: [k * face, k], alpha: o.alpha ?? 1 }, () => {
    const E = look.edge, dark = mix(E, coat, 0.18), sm = (p, n = 5) => through(p, n, true);
    const leg = (q, c) => { const kn = [1 + q * 13 + (q < 0 ? 4 : 1), -45], ft = [q * 26, q < 0 ? -6 : 0]; g.poly(sm([[-7, -84], [8, -84], [kn[0] + 6, kn[1]], [ft[0] + 3.6, ft[1] - 9], [ft[0] + 13, ft[1] - 3], [ft[0] + 13, ft[1]], [ft[0] - 4.5, ft[1]], [ft[0] - 4, ft[1] - 9], [kn[0] - 6, kn[1]]], 4), { fill: c }); };
    const arm = (q, c) => g.poly(sm([[-4, -139], [4, -138], [4 + q * 9, -114], [8 + q * 20, -92], [4 + q * 20, -87], [-1 + q * 17, -91], [-4 + q * 8, -112]], 4), { fill: c });
    g.ellipse([2, 1], 32, 4, { fill: alpha(look.shadow, 0.24) }); arm(s, dark); leg(-s, mix(E, coat, 0.12)); leg(s, E);
    g.poly(sm([[-3, -147], [4, -147], [10, -138], [11, -116], [13, -88], [16, -62], [0, -59], [-14, -62], [-11, -90], [-10, -118], [-9, -138]]), { fill: coat, stroke: E, width: 0.8 });
    g.poly([[-2.6, -152], [3.6, -152], [3.6, -145], [-2.6, -145]], { fill: mix(look.timber, look.brick, 0.4) }).ellipse([1.6, -157], 6.4, 8, { fill: mix(look.timber, look.linen, 0.3) }, 0.1);
    g.poly(sm([[-6, -161], [-4.6, -169], [2, -171.5], [7.4, -168], [8.4, -162]]), { fill: E }).line([[-7.5, -161.5], [13, -160.6]], { stroke: E, thick: 2.4 }); arm(-s, shade(coat, -0.22));
  });
}
