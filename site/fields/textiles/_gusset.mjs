// Drawings for the gusset page: a wooden artist's figure in a linen shirt, built in space so that it can turn.
// x right, y down, z toward us, from the middle of the shoulders. The lifted arm turns about J, the middle of its shoulder joint.
import { TAU, clamp, lerp, rad, range, smooth, smoother, through } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { dusk, needle, yarn } from "./parts.mjs";

export const J = [112, 0], REST = 14, SIDE = 92.2; // the joint. A hanging arm, in degrees from straight down. One side of the gusset
const R = 38, Z = 45, OUT = 71, HEM = 252, LEN = 272, DEEP = 60; // sleeve: half its width and depth at the top, how far down the arm the seams meet, its length. The shirt: its lower edge, half its depth
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a, k = 1) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [(a[0] / l) * k, (a[1] / l) * k, (a[2] / l) * k]; };
const LIGHT = unit([-0.52, -0.6, 0.62]), LEVELS = 50, once = (f, n = 24) => { const m = new Map(); return (...k) => { const key = k.join(); if (!m.has(key)) { if (m.size > n) m.clear(); m.set(key, f(...k)); } return m.get(key); }; };
/** Turn a point of the figure into a page point. yaw brings the lifted arm toward us. The third number is how near it is. */
export const eye = (yaw, down = 9) => { const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), C = Math.cos(rad(down)), D = Math.sin(rad(down)); return (p) => { const x = p[0] * c - p[2] * s, z = p[0] * s + p[2] * c; return [x, p[1] * C + z * D, z * C - p[1] * D]; }; };

// ---- Any curved sheet, given as rows of points in space: which way it faces, how light it is, and where its outline runs.
const grid = (n, m, f) => range(n + 1, (i) => range(m + 1, (j) => f(i, j)));
function mesh(P, flip = 1, closed = false) {
  const n = P.length - 1, m = P[0].length - 1, wrap = (i) => (closed ? (i + n) % n : clamp(i, 0, n)), tiny = (a) => Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2]) < 0.02;
  const N = P.map((row, i) => row.map((_, j) => { const A = P[wrap(i - 1)], B = P[wrap(i + 1)], a = Math.max(0, j - 1), b = Math.min(m, j + 1); let u = sub(B[j], A[j]), w = sub(row[b], row[a]); if (tiny(u)) { const k = j < m / 2 ? j + 1 : j - 1; u = sub(B[k], A[k]); } if (tiny(w)) { const q = P[wrap(i < n / 2 ? i + 1 : i - 1)]; w = sub(q[b], q[a]); } return unit(cross(u, w), flip); }));
  return { P, N, n, m, ring: P.ring };
}
const crossing = (p, v, at) => { const cut = []; for (let k = 0; k < 4; k++) { const e = (k + 1) % 4; if (v[k] > at !== v[e] > at) { const t = (at - v[k]) / (v[e] - v[k]); cut.push([p[k][0] + (p[e][0] - p[k][0]) * t, p[k][1] + (p[e][1] - p[k][1]) * t]); } } return cut.length === 2 ? cut : null; }; // where a value passes a level inside one small patch
function skin(view, M, [x0, y0, x1, y1]) { // the box is the part of the world on the page. What lies outside it is left out
  const { n, m } = M, V = M.P.map((r) => r.map(view)), front = [], back = [], up = range(n, () => new Array(m).fill(false)), sk = { ...M, V, front, back, up, last: n - 1 }, off = (k, at, way) => V.every((r) => r.every((p) => (p[k] - at) * way > 0));
  if (off(0, x0, -1) || off(0, x1, 1) || off(1, y0, -1) || off(1, y1, 1)) return sk;
  const N = M.N.map((r) => r.map(view));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const p = [V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]]; if (Math.max(p[0][0], p[1][0], p[2][0], p[3][0]) < x0 || Math.min(p[0][0], p[1][0], p[2][0], p[3][0]) > x1 || Math.max(p[0][1], p[1][1], p[2][1], p[3][1]) < y0 || Math.min(p[0][1], p[1][1], p[2][1], p[3][1]) > y1) continue;
    const q = [N[i][j], N[i + 1][j], N[i + 1][j + 1], N[i][j + 1]], z = [q[0][2], q[1][2], q[2][2], q[3][2]], f = z[0] > 0 || z[1] > 0 || z[2] > 0 || z[3] > 0;
    const lit = q.map((a) => 0.5 + (f ? 0.55 : -0.55) * (a[0] * LIGHT[0] + a[1] * LIGHT[1] + a[2] * LIGHT[2])), turn = f && !(z[0] > 0 && z[1] > 0 && z[2] > 0 && z[3] > 0); up[i][j] = z[0] + z[1] + z[2] + z[3] > 0;
    if (!turn) { (f ? front : back).push({ p, z, lit, l: (lit[0] + lit[1] + lit[2] + lit[3]) / 4, i, j }); continue; }
    const seen = []; let l = 0; // the sheet turns away inside this patch: keep the part that faces us, so the outline runs smoothly from patch to patch
    for (let k = 0; k < 4; k++) { const e = (k + 1) % 4; if (z[k] > 0) { seen.push(p[k]); l += lit[k]; } if (z[k] > 0 !== z[e] > 0) { const t = z[k] / (z[k] - z[e]); seen.push([lerp(p[k][0], p[e][0], t), lerp(p[k][1], p[e][1], t)]); l += lerp(lit[k], lit[e], t); } }
    front.push({ p, z, lit, seen, l: l / seen.length, i, j, turn });
  }
  return sk;
}
/** Ink around some sheets. It goes down before the sheets do, so only the outer half of the line is left.
 *  ends(patch, side) says which free edges get a line: 0 the first column, 1 the last, 2 the first row, 3 the last. round(patch) says where the sheet may be outlined as it turns away. */
function rim(g, look, sheets, ends = () => false, width = 4.2, round = () => true) {
  const P = [], L = [], edge = ({ p, z }, a, b) => { if (z[a] <= 0 && z[b] <= 0) return; const t = z[a] / (z[a] - z[b]), m = [lerp(p[a][0], p[b][0], t), lerp(p[a][1], p[b][1], t)]; L.push([z[a] > 0 ? p[a] : m, z[b] > 0 ? p[b] : m]); };
  for (const sk of sheets) for (const q of sk.front) { if (q.turn && round(q)) P.push(q.seen); if (q.i === 0 && ends(q, 0)) edge(q, 0, 3); if (q.i === sk.last && ends(q, 1)) edge(q, 1, 2); if (q.j === 0 && ends(q, 2)) edge(q, 0, 1); if (q.j === sk.m - 1 && ends(q, 3)) edge(q, 3, 2); }
  g.poly(P, { stroke: look.edge, width }).line(L, { stroke: look.edge, width, cap: "butt" });
}
/** Some of the columns of a sheet. */
const slice = (sk, a, b) => ({ ...sk, V: sk.V.slice(a, b + 1), up: sk.up.slice(a, b), n: b - a, front: sk.front.filter((q) => q.i >= a && q.i < b) });
const tones = new WeakMap(), tone = (look, name) => { let T = tones.get(look); if (!T) tones.set(look, (T = {})); return (T[name] ??= range(LEVELS + 1, (i) => { const l = i / LEVELS, c = look[name]; return name === "inside" ? dusk(look, look.linen, clamp(0.88 - l * 0.46)) : name === "linen" ? (l > 0.72 ? shade(c, (l - 0.72) * 1.5) : dusk(look, c, (0.72 - l) * 0.78)) : l > 0.66 ? shade(c, (l - 0.66) * 1.15) : shade(c, (l - 0.66) * (name === "yarn" ? 0.62 : 0.82)); })); };
/** Every patch in its own light. Where the light changes across a large one it is cut into smaller ones, so the shading runs smoothly. */
function fill(g, look, name, quads) { const T = tone(look, name), B = [], S = [], put = (l, p, to = B) => (to[Math.round(clamp(l) * LEVELS)] ??= []).push(p);
  for (const { p, l, lit, seen, turn } of quads) {
    const n = turn ? 1 : Math.min(6, Math.ceil(Math.max(Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]), Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1])) / g.px / 13), Math.ceil((Math.max(...lit) - Math.min(...lit)) * LEVELS)); put(l, seen ?? p); if (n < 2) continue;
    const at = (u, v) => [0, 1].map((k) => (p[0][k] * (1 - u) + p[1][k] * u) * (1 - v) + (p[3][k] * (1 - u) + p[2][k] * u) * v), G = range(n + 1, (a) => range(n + 1, (b) => at(a / n, b / n)));
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const u = (a + 0.5) / n, v = (b + 0.5) / n; put((lit[0] * (1 - u) + lit[1] * u) * (1 - v) + (lit[3] * (1 - u) + lit[2] * u) * v, [G[a][b], G[a + 1][b], G[a + 1][b + 1], G[a][b + 1]], S); }
  }
  B.forEach((ps, k) => g.poly(ps, { fill: T[k], stroke: T[k], width: 0.8 })); S.forEach((ps, k) => g.poly(ps, { fill: T[k] })); }
/** The threads of the cloth. Closer up, more of them show. */
function threads(g, look, name, sk, size) {
  const c = name === "linen" ? dusk(look, look.linen, 0.42) : shade(look[name], -0.45), at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], { V, up, n, m } = sk;
  for (const k of [2, 4, 8]) {
    const a = clamp(size / k / g.px / 2.6 - 0.9) * 0.3, L = []; if (a <= 0) break;
    const run = (N, M, up, pt) => { for (let i = 0; i < N; i++) for (let h = k === 2 ? 0 : 1; h < k; h += k === 2 ? 1 : 2) { let l = null; for (let j = 0; j < M; j++) { if (!up(i, j)) { l = null; continue; } if (!l) L.push((l = [pt(i, j, h / k)])); l.push(pt(i, j + 1, h / k)); } } };
    run(n, m, (i, j) => up[i][j], (i, j, t) => at(V[i][j], V[i + 1][j], t)); run(m, n, (j, i) => up[i][j], (j, i, t) => at(V[i][j], V[i][j + 1], t)); g.line(L, { stroke: c, width: 0.7, alpha: a, cap: "butt" });
  }
}

// ---- The arm: straight to the elbow, with a small bend there. Two directions for every point along it: down the arm (d) and toward its underside (n).
const dirs = (q) => ({ d: [Math.sin(q), Math.cos(q)], n: [-Math.cos(q), Math.sin(q)] });
const arm = once((deg) => {
  const q = rad(deg), k = rad(15) * smooth((deg - 30) / 70), turn = (a) => q + k * smooth((a - 118) / 56), pts = [[J[0] + 118 * Math.sin(q), J[1] + 118 * Math.cos(q)]];
  for (let i = 0; i < 8; i++) { const w = turn(121.5 + i * 7); pts.push([pts[i][0] + 7 * Math.sin(w), pts[i][1] + 7 * Math.cos(w)]); }
  return (a) => { const D = dirs(turn(a)); if (a <= 118) return { c: [J[0] + a * D.d[0], J[1] + a * D.d[1]], ...D }; const u = (a - 118) / 7, i = Math.min(8, Math.floor(u)), w = i < 8 ? dirs(turn(121.5 + i * 7)) : D; return { c: [pts[i][0] + (u - i) * 7 * w.d[0], pts[i][1] + (u - i) * 7 * w.d[1]], ...D }; };
});
/** How far the side of the shirt has gone up, in cm, with the arm raised so far. */
export const bared = (lift, open) => Math.round((-0.9 * edges(lift, 1 - smooth(clamp(open * 20))).up[1] * 15) / SIDE);
/** Where the elbow is on the page. */
export const elbow = (s) => { const { c } = arm(s.lift)(150); return eye(s.yaw, s.down)([c[0], c[1], 0]).slice(0, 2); };
const LOW = (() => { const { d, n } = dirs(rad(REST)); return [J[0] + OUT * d[0] + R * n[0], J[1] + OUT * d[1] + R * n[1]]; })(); // where the side seam of the shirt meets the seam of the sleeve
/** The ends of the two seams under the arm: the shirt's (body) and the sleeve's. Sewn to each other (shut 1), both have to give way when the arm goes up. */
function edges(lift, shut) {
  const { d, n } = dirs(rad(lift)), B = [J[0] + OUT * d[0] + R * n[0], J[1] + OUT * d[1] + R * n[1]], gap = [B[0] - LOW[0], B[1] - LOW[1]], up = gap.map((v) => v * 0.55 * shut), down = gap.map((v) => v * -0.45 * shut);
  return { up, down, body: [LOW[0] + up[0], LOW[1] + up[1]], sleeve: [B[0] + down[0], B[1] + down[1]], pull: Math.hypot(...up) };
}

// ---- The shirt
const TOP = 7, ROWS = [-1, -0.86, -0.71, -0.55, -0.38, -0.22, -0.1, 0, 10, 20, 30, 40, 50, 60, 69, LOW[1], ...range(18, (i) => lerp(LOW[1], HEM, (i + 1) / 18))], SEAM = ROWS.indexOf(LOW[1]), COLS = 38;
const hole = (x, side) => -58 + (side > 0 ? 27 : 7) * Math.sqrt(Math.max(0, 1 - (x / 38) ** 2)), slope = (x) => (Math.abs(x) < 38 ? -58 - 5 * (1 - (x / 38) ** 2) : lerp(-58, -R, ((Math.abs(x) - 38) / (J[0] - 38)) ** 1.25));
function body(side, E) { // side: 1 the front, -1 the back. The first column runs down the side under the lifted arm
  const Q = E.body, strain = E.pull / 80;
  return mesh(grid(COLS, ROWS.length - 1, (i, j) => {
    const y = ROWS[j], t = clamp(y / LOW[1]), ze = y < LOW[1] ? Z * (1 - t) : 0, xe = y < LOW[1] ? lerp(J[0], LOW[0], t) : LOW[0] + 9 * ((y - LOW[1]) / (HEM - LOW[1])), ae = Math.acos(ze / DEEP), al = lerp(ae, -ae, i / COLS), w = side > 0 ? al : Math.PI - al;
    const flute = 1 + 0.028 * smooth((y - 120) / 130) * Math.cos(7 * w + 0.8) + 0.012 * smooth((y - 90) / 60) * Math.cos(12 * w + 2); let x = (xe / Math.sin(ae)) * Math.sin(al) * flute, z = side * DEEP * Math.cos(al) * flute;
    if (y < 0) { const top = slope(x), a = Math.min((-y * Math.PI) / 2, Math.abs(x) < 38 ? Math.asin(hole(x, side) / top) : 9); return [x, top * Math.sin(a), z * Math.cos(a)]; }
    if (!strain) return [x, y, z];
    const near = ((al / ae + 1) / 2) ** 1.7, u = clamp((y - LOW[1]) / (HEM - LOW[1])), low = y < LOW[1]; // the side is hauled up, the far side hardly moves
    x += (low ? E.up[0] * t : lerp(E.up[0], E.up[0] * 0.1, u)) * near; const Y = y + (low ? E.up[1] * t : lerp(E.up[1], E.up[1] * 0.9, u)) * near, r = Math.hypot(x - Q[0], Y - Q[1]);
    return [x, Y, z + side * strain * 9 * Math.cos(13 * Math.atan2(Y - Q[1], Q[0] - x) + 0.6) * Math.exp(-r / 120) * smooth((r - 6) / 40) * Math.abs(Math.cos(al)) ** 0.7 * smooth((1 - al / ae) * 5)]; // creases run out from the point that is pulled
  }), -side);
}
const ALONG = [0, 9, 18, 27, 37, 48, 59, OUT, ...range(23, (i) => lerp(OUT, LEN, (i + 1) / 23))], CAP = 6, ROUND = 30, OUTER = ALONG.indexOf(OUT);
function sleeve(lift, E) { // columns run around the arm from the seam underneath, at the back, over the top, to the seam again. Rows: first over the shoulder, then down the arm
  const A = arm(lift), over = rad(90 - lift), bunch = clamp(-over / rad(70)), pull = Math.hypot(...E.down), cap = over > 0 ? CAP : 0, rows = [...range(cap, (k) => ({ arc: (over * k) / CAP })), ...ALONG.map((a) => ({ a, ...A(a) }))], far = A(OUT);
  const M = mesh(grid(ROUND, rows.length - 1, (i, j) => {
    const r = rows[j], u = (i / ROUND) * 2 - 1;
    if (r.a == null) { const f = (u * Math.PI) / 2, c = R * Math.cos(f); return [J[0] + c * Math.sin(r.arc), J[1] - c * Math.cos(r.arc), Z * Math.sin(f)]; }
    const t = clamp(r.a / OUT), f = u * (t < 1 ? Math.acos(-Math.sqrt(t)) : Math.PI), c = Math.cos(f), s = Math.sin(f), p = c < 0 ? 2 / lerp(1, 2, smooth((r.a - OUT) / 70)) : 1;
    const wide = lerp(R, 23, smooth((r.a - 60) / (LEN - 70))), thick = lerp(Z, 23, smooth((r.a - OUT) / 150)), fold = 1 + 0.03 * Math.sin(r.a / 9 + 2 * f) * Math.exp(-(((r.a - 146) / 34) ** 2)) + 0.025 * Math.sin(r.a / 7 + f) * smooth((r.a - 215) / 40);
    const w = -Math.sign(c) * Math.abs(c) ** p * wide * fold, z = Math.sign(s) * Math.abs(s) ** p * thick * fold; let x = r.c[0] + r.n[0] * w, y = r.c[1] + r.n[1] * w;
    if (over < 0 && c > 0 && t < 1) { const X = far.c[0] + far.n[0] * w, Y = far.c[1] + far.n[1] * w, k = t * t * (t - 1); x = lerp(J[0], X, t) + k * (OUT * far.d[0] - X + J[0]); y = lerp(J[1] - R * c, Y, t) + k * (OUT * far.d[1] - Y + J[1] - R * c); const b = 6 * bunch * c * Math.sin(t * 13) * Math.sin(t * Math.PI) ** 2; x -= r.n[0] * b; y -= r.n[1] * b; } // arm above the shoulder: the cloth on top is squeezed into folds
    if (pull > 0.1) { const m = lerp(0.75 * smooth(r.a / 120), 1, smooth(Math.abs(u))), v = clamp((r.a - OUT) / (LEN - OUT)), D = t < 1 ? [E.down[0] * t, E.down[1] * t] : [lerp(E.down[0], -r.d[0] * pull * 0.92, v), lerp(E.down[1], -r.d[1] * pull * 0.92, v)]; x += D[0] * m; y += D[1] * m; }
    return [x, y, z];
  }), -1);
  M.cap = cap; return M;
}
/** The gusset: a square of cloth set on its corner. Its corners are at the front and back of the shoulder, on the shirt and on the sleeve, and its threads run along its sides.
 *  The sides and the threads keep their length. Whatever is not needed to reach across hangs down as a fold. */
function gusset(E) {
  const S = [...E.body, 0], T = [...E.sleeve, 0], F = [...J, Z], K = [...J, -Z], n = 16, p = 0.8, mid = unit([(S[0] + T[0]) / 2 - J[0], (S[1] + T[1]) / 2 - J[1], 0]), dir = unit([mid[0] * 0.6, mid[1] * 0.6 + 0.4, 0]);
  const at = (u, v, h) => { const s = h * (16 * u * (1 - u) * v * (1 - v)) ** p; return [0, 1, 2].map((k) => S[k] + u * (F[k] - S[k]) + v * (K[k] - S[k]) + u * v * (T[k] - F[k] - K[k] + S[k]) + dir[k] * s); };
  const long = (h) => { let L = 0, a = at(0, 0.5, h); for (let i = 1; i <= 20; i++) { const b = at(i / 20, 0.5, h); L += Math.hypot(...sub(b, a)); a = b; } return L; };
  let lo = 0, hi = 80; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (long(m) < SIDE) lo = m; else hi = m; } // how deep the middle thread sags
  return mesh(grid(n, n, (i, j) => at(i / n, j / n, lo)));
}

// ---- The wooden figure
const curve = (list, k) => { const at = (i, m) => { const p = list[clamp(i, 0, list.length - 1)]; return m === 2 ? p[2] ?? p[1] : p[m]; }, out = []; for (let i = 0; i < list.length - 1; i++) for (let u = 0; u < k; u++) { const t = u / k; out.push([0, 1, 2].map((m) => { const [a, b, c, d] = [-1, 0, 1, 2].map((o) => at(i + o, m)); return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); })); } out.push([0, 1, 2].map((m) => at(list.length - 1, m))); return out; };
/** A turned piece of wood. Each point remembers which growth ring of the tree it was cut from. */
const turned = (c, d, e, f, profile, n = 20, seed = 0, flip = -1) => { const P = [], ring = []; for (let i = 0; i <= n; i++) { const w = (i / n) * TAU, C = Math.cos(w), S = Math.sin(w); P.push([]); ring.push([]); for (const [a, r, q] of profile) { const x = r * C, y = q * S; P[i].push([0, 1, 2].map((k) => c[k] + a * d[k] + x * e[k] + y * f[k])); ring[i].push(Math.hypot(x + 34 + seed * 9 + 5 * Math.sin(a / 46 + seed), y - 52) / 5.2); } } P.ring = ring; return mesh(P, flip, true); };
const upright = (x, profile, n, seed) => turned([x, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1], profile, n, seed);
const CHEST = upright(0, curve([[-46, 24, 18], [-40, 60, 34], [-12, 84, 44], [30, 82, 48], [80, 76, 46], [125, 60, 38], [142, 42, 28], [146, 14, 10]], 3), 56, 2), HIPS = upright(0, curve([[196, 16, 12], [200, 50, 34], [222, 70, 44], [262, 78, 48], [288, 72, 46], [304, 50, 36], [308, 14, 12]], 3), 36, 3), NECK = upright(0, curve([[-103, 15], [-90, 15.5], [-66, 17], [-50, 21], [-44, 23], [-40, 21], [-38, 12]], 2), 20), HEAD = upright(0, curve([[-209, 0.5, 0.5], [-207, 12, 14], [-197, 27, 31], [-180, 37, 42], [-160, 41, 47], [-138, 38, 44], [-118, 29, 35], [-104, 18, 23], [-97, 6, 8]], 3), 40, 1), THIGHS = [-42, 42].map((x, i) => upright(x, curve([[322, 12], [330, 27], [360, 33], [420, 31], [480, 25], [500, 14]], 2), 20, 2 - i));
function wood(g, look, sk) {
  const L = [], T = sk.ring; rim(g, look, [sk], sk.open ? (q, e) => e === 2 : undefined, 3.6); fill(g, look, "wood", sk.front);
  for (const { p, i, j } of sk.front) { const r = [T[i][j], T[i + 1][j], T[i + 1][j + 1], T[i][j + 1]], hi = Math.floor(Math.max(...r)); for (let v = Math.ceil(Math.min(...r)); v <= hi; v++) { const c = crossing(p, r, v); if (c) L.push(c); } }
  g.line(L, { stroke: shade(look.wood, -0.55), width: 0.9, alpha: 0.3 });
}
const ball = (g, look, p, r) => { g.circle(p, r, { fill: g.radial([p[0] - r * 0.3, p[1] - r * 0.36], r * 1.5, [[0, shade(look.wood, 0.42)], [0.4, shade(look.wood, 0.06)], [0.8, shade(look.wood, -0.34)], [1, shade(look.wood, -0.44)]]), stroke: look.edge, width: 1.3 }); };
const FINGER = (n) => [[0, 3.6], [2, 5], [n * 0.44, 4.7], [n * 0.5, 3.7], [n * 0.56, 4.6], [n - 5, 3.9], [n - 1, 2.2], [n, 0.4]].map(([a, r]) => [a, r, r]), UPPER = curve([[22, 12], [28, 23], [60, 26], [100, 21], [126, 16], [133, 8]], 3), FORE = curve([[157, 8], [163, 17], [188, 20], [230, 15], [262, 11], [271, 6]], 3), PALM = curve([[-2, 5, 4], [4, 11, 7], [20, 18, 8], [38, 19, 7.5], [45, 16, 6], [47, 6, 3]], 2);
const limb = once((lift) => { // every part of an arm, from the shoulder to the fingers
  const A = arm(lift), at = (a) => { const { c, d, n } = A(a); return [[...c, 0], [...d, 0], [...n, 0]]; }, F = [0, 0, 1], part = (a, list, seed) => { const [c, d, e] = at(a); return turned(c, d, e, F, list.map(([x, r, q]) => [x - a, r, q]), 28, seed, 1); };
  const [c, d, n] = at(288), put = (b, s) => c.map((v, k) => v + b * d[k] + s * n[k]), digit = (b, s, deg, len) => { const q = rad(deg), C = Math.cos(q), S = Math.sin(q); return turned(put(b, s), d.map((v, k) => v * C + n[k] * S), n.map((v, k) => v * C - d[k] * S), F, FINGER(len), 10, 0, 1); };
  return [[at(0)[0], 29], part(76, UPPER, 1), [at(145)[0], 17], part(215, FORE, 2), [at(279)[0], 10], digit(10, -13, -42, 34), turned(c, d, n, F, PALM, 16, 0, 1), digit(44, -13.5, -8, 37), digit(44, -4.6, -2.5, 43), digit(44, 4.6, 3, 40), digit(44, 13.4, 9, 31)];
}, 6);
const pose = (parts, view, box) => parts.map((p) => (Array.isArray(p) ? [view(p[0]), p[1]] : skin(view, p, box))), bare = (g, look, posed) => { for (const p of posed) Array.isArray(p) ? ball(g, look, p[0], p[1]) : wood(g, look, p); };

const SPLIT = 10, REPOSE = edges(REST, 0), still = once((side) => body(side, REPOSE)), sleeved = once((lift, shut) => sleeve(lift, edges(lift, shut)), 4), pulled = once((side, lift, shut) => body(side, edges(lift, shut)), 4), hanging = once(() => sleeve(REST, REPOSE)), ROWX = still(1).P.map((c) => c[0][0]), COLLAR = (i) => Math.abs(ROWX[i]) <= 39;
const turns = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Everything that stays still while the arm moves, seen from one side. */
const standing = once((yaw, down, ...box) => {
  const view = eye(yaw, down), mirror = (p) => view([-p[0], p[1], p[2]]);
  return { F: skin(view, still(1), box), K: skin(view, still(-1), box), sleeve: skin(mirror, hanging(), box), arm: pose(limb(REST), mirror, box), legs: pose([[[-42, 312, 0], 24], [[42, 312, 0], 24], ...THIGHS], view, box), trunk: pose([[[0, 171, 0], 36], HIPS, CHEST, ...(down < 0 ? [HEAD, { ...NECK, open: true }] : [NECK, HEAD])], view, box) }; // from below, the neck stands in front of the head
}, 2);
const hull = (pts) => { const P = pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && turns(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(P), ...half(P.reverse())]; };
/** The shadow of the whole figure on the paper behind it. Every part is a row of rings, and the shadow of two neighboring rings is the shape stretched around both. */
function cast(g, look, list) {
  const P = []; for (const V of list) { const m = V[0].length - 1; for (let j = 0; j < m; j += 2) { const pts = []; for (const r of V) pts.push(r[j], r[Math.min(m, j + 2)]); P.push(hull(pts)); } }
  g.with({ at: [13, 17] }, () => g.poly(P, { fill: look.shadow, alpha: 0.15 }));
}
// ---- Sewing the gusset in: a line of stitches just inside its four sides
const EACH = 11, IN = 0.075, track = (q) => { const k = Math.min(3, Math.floor(q)), a = lerp(IN, 1 - IN, q - k); return [[a, IN], [1 - IN, a], [1 - a, 1 - IN], [IN, 1 - a]][k]; };
const spot = (sk, [u, v]) => { const x = u * sk.n, y = v * sk.m, i = Math.min(sk.n - 1, Math.floor(x)), j = Math.min(sk.m - 1, Math.floor(y)), a = x - i, b = y - j, V = sk.V; return [0, 1].map((k) => lerp(lerp(V[i][j][k], V[i + 1][j][k], a), lerp(V[i][j + 1][k], V[i + 1][j + 1][k], a), b)); };
function patch(g, look, sk, sewn, loose) {
  rim(g, look, [sk], () => loose); fill(g, look, "yarn", sk.front); threads(g, look, "yarn", sk, 9); const L = [], end = sewn * 4;
  for (let i = 0; i < 4 * EACH && i / EACH < end; i++) { const a = (i + 0.2) / EACH, b = Math.min((i + 0.8) / EACH, end), [u, v] = track((a + b) / 2); if (b > a && sk.up[Math.min(sk.n - 1, Math.floor(u * sk.n))][Math.min(sk.m - 1, Math.floor(v * sk.m))]) L.push([spot(sk, track(a)), spot(sk, track(b))]); }
  g.line(L.map((l) => l.map(([x, y]) => [x + 0.5, y + 0.9])), { stroke: shade(look.yarn, -0.5), thick: 2.3 }).line(L, { stroke: look.wool, thick: 2 });
}
const rimOf = (sk) => { const { V, n, m } = sk; return [...range(n, (i) => V[i][0]), ...range(m, (j) => V[n][j]), ...range(n, (i) => V[n - i][m]), ...range(m, (j) => V[0][m - j])]; };

/** The seams around the point that is pulled. They gape, and the thread is stretched across. cut: how many of the stitches have been cut, 0 to 1. */
function strained(g, look, runs, k, cut) {
  const FAR = 46, hole = [], thread = [];
  for (const pts of runs) {
    const at = []; let s = 0, want = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (; want <= s + l && want <= FAR; want += 2) at.push({ s: want, p: [a[0] + d[0] * (want - s), a[1] + d[1] * (want - s)], d, h: 1.7 * k * (1 - want / FAR) ** 1.3 }); s += l; }
    const off = ({ p, d }, n, t = 0) => [p[0] - d[1] * n + d[0] * t, p[1] + d[0] * n + d[1] * t]; if (at.length > 2) hole.push([...at.map((q) => off(q, q.h)), ...at.reverse().map((q) => off(q, -q.h))]);
    for (const q of at) if (q.s % 4 === 2 && q.s > 4) { const e = q.h + 1.7; q.s < cut * FAR ? thread.push([off(q, e), off(q, q.h, 1.4)], [off(q, -e), off(q, -q.h, -1.4)]) : thread.push([off(q, e, 0.5), off(q, -e, -0.5)]); }
  }
  g.poly(hole, { fill: look.edge }).line(thread, { stroke: dusk(look, look.linen, 0.8), thick: 1.5 }).line(thread, { stroke: look.wool, thick: 0.95 });
}

/** s: { lift: angle of the arm, open: 0 (sleeve and shirt sewn to each other) to 1, gus: 0 (no gusset), then it flies in, is sewn, and at 1 it is done, yaw and down: how the figure is turned, hem: 1 marks where the lower edge was, arc: 1 marks the swing }. page: the part of the world in view */
export function figure(g, look, s, page) {
  const view = eye(s.yaw, s.down), shut = 1 - smooth(clamp(s.open * 20)), E = edges(s.lift, shut), free = edges(s.lift, 0), box = [page[0] - 30, page[1] - 30, page[2] + 30, page[3] + 30], on = (M) => skin(view, M, box), at = standing(s.yaw, s.down, ...box), laid = s.gus >= 0.4 && shut < 0.5, sewn = shut === 1 || laid;
  // the gap, front half and back half. The top of the shoulder may not show through a half that faces us
  const gap = [[...J, Z], [...E.body, 0], [...J, -Z], [...E.sleeve, 0]].map(view), halves = shut < 1 ? [[gap[0], gap[1], gap[3]], [gap[2], gap[3], gap[1]]].filter((t) => turns(...t) < 0) : [];
  const clear = (sk) => (halves.length ? { ...sk, front: sk.front.filter(({ p, j }) => j >= TOP || !p.some((c) => halves.some(([a, b, d]) => turns(a, b, c) < -9 && turns(b, d, c) < -9 && turns(d, a, c) < -9))) } : sk);
  const [F, K] = (E.pull > 0.05 ? [on(pulled(1, s.lift, shut)), on(pulled(-1, s.lift, shut))] : [at.F, at.K]).map(clear), near = on(sleeved(s.lift, shut)), arm = pose(limb(s.lift), view, box);
  const ink = { stroke: look.edge, width: 1.5 }, seam = { stroke: dusk(look, look.linen, 0.62), width: 1 };
  const down = (sk, i, a, b, want) => { const L = []; for (let j = a; j < b; j++) if (want(j)) L.push([sk.V[i][j], sk.V[i][j + 1]]); g.line(L, seam); }, around = (sk, j, o, all) => { const L = [], r = Math.min(j, sk.m - 1); for (let i = 0; i < sk.n; i++) if (all ? all(i) : sk.up[i][r]) L.push([sk.V[i][j], sk.V[i + 1][j]]); g.line(L, o); }, whole = () => true;
  const cloth = (sk) => { fill(g, look, "linen", sk.front); threads(g, look, "linen", sk, 9); };
  const tube = (sk, done) => { const c = sk.cap, f = (j) => sk.up[sk.n - 1][j], k = (j) => sk.up[0][j]; rim(g, look, [sk], (q, e) => e === 3 || (e < 2 && (q.j >= c + 7 || !done)), undefined, (q) => q.j > 0 || !c); cloth(sk); down(sk, 0, c + 7, sk.m, (j) => f(j) && k(j)); if (done) { down(sk, 0, c, c + 7, k); down(sk, sk.n, c, c + 7, f); } around(sk, 0, seam); around(sk, sk.m - 1, seam); };
  const solid = (l) => l.filter((p) => !Array.isArray(p)).map((p) => p.V);
  cast(g, look, [[...F.V, ...K.V], near.V, at.sleeve.V, ...[at.arm, at.legs, at.trunk, arm].flatMap(solid)]);
  // the far arm, then the inside of the shirt, then the wood, then the shirt over it, then the gusset and the sleeve that is nearest
  fill(g, look, "inside", at.sleeve.back); around(at.sleeve, at.sleeve.m, ink, whole); bare(g, look, at.arm); tube(at.sleeve, true);
  if (shut < 1) g.poly(gap, { fill: dusk(look, look.linen, 0.85) });
  for (const sk of [K, F, near]) fill(g, look, "inside", sk.back); around(K, 0, ink, COLLAR); around(K, K.m, ink, whole); around(near, near.m, ink, whole);
  bare(g, look, at.legs); bare(g, look, at.trunk);
  rim(g, look, [K, F], (q, e) => e > 1 || q.j >= SEAM); for (const sk of [K, F]) cloth(slice(sk, SPLIT, COLS));
  bare(g, look, arm); if (!sewn) rim(g, look, [K, F], (q, e) => e === 0 && q.j >= TOP && q.j < SEAM, undefined, () => false); for (const sk of [K, F]) { cloth(slice(sk, 0, SPLIT)); const L = []; for (let j = 0; j < sk.m; j++) if (sk.up[SPLIT][j]) L.push([sk.V[SPLIT][j], sk.V[SPLIT][j + 1]]); g.line(L, { stroke: dusk(look, look.linen, 0.42), width: 1, alpha: clamp(9 / 2 / g.px / 2.6 - 0.9) * 0.3, cap: "butt" }); } // the last line is the thread the two halves share
  for (const i of [0, COLS]) { const c = Math.min(i, COLS - 1), f = (j) => F.up[c][j], b = (j) => K.up[c][j]; down(F, i, SEAM, F.m, (j) => f(j) && b(j)); for (const [sk, u] of [[F, f], [K, b]]) down(sk, i, 0, i || sewn ? SEAM : TOP, u); }
  for (const sk of [F, K]) around(sk, sk.m - 1, seam);
  const G = s.gus > 0 ? on(gusset(free)) : null, along = clamp((s.gus - 0.5) / 0.38);
  if (laid) patch(g, look, G, along);
  tube(near, sewn);
  if (shut > 0.8 && E.pull > 6) { const a = near.cap + OUTER, run = (sk, j, step, n) => range(n, (k) => sk.V[0][j + k * step]); strained(g, look, [F.up[0][SEAM - 2] && run(F, SEAM, -1, 9), K.up[0][SEAM - 2] && run(K, SEAM, -1, 9), (F.up[0][SEAM + 1] || K.up[0][SEAM + 1]) && run(F, SEAM, 1, 6), (near.up[0][a + 1] || near.up[near.n - 1][a + 1]) && run(near, a, 1, 6)].filter(Boolean), smooth((E.pull - 6) / 50) * clamp((shut - 0.8) / 0.12), s.open * 90); }
  if (G && !laid && s.gus < 0.4) { // on its way in from beside the page
    const e = 1 - smoother(clamp(s.gus / 0.4)), c = view([(free.body[0] + free.sleeve[0]) / 2, (free.body[1] + free.sleeve[1]) / 2, 0]), away = page[2] - c[0] + 110, put = (o, f) => g.with({ at: [c[0] + away * e + o, c[1] - 50 * Math.sin(Math.PI * e) + 70 * e + o * 1.3], rot: 1.5 * e }, () => g.with({ at: [-c[0], -c[1]] }, f));
    put(3 + 22 * smooth(e * 4), () => g.poly(rimOf(G), { fill: look.shadow, alpha: 0.2 })); put(0, () => patch(g, look, G, 0, true));
  }
  if (laid && s.gus < 1) { // the needle comes in, sews all the way around, and leaves
    const q = along * 4, p = spot(G, track(q)), a = spot(G, track(Math.max(0, q - 0.16))), b = spot(G, track(Math.min(4, q + 0.16))), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [d[1], -d[0]], go = 1 - smooth((s.gus - 0.4) / 0.1) + smooth((s.gus - 0.88) / 0.12) ** 2, away = go * (page[2] - p[0] + 80);
    const eyeAt = [p[0] + d[0] * 27 + n[0] * 10, p[1] + d[1] * 27 + n[1] * 10], tail = through([p, [p[0] + d[0] * 9 + n[0] * 6, p[1] + d[1] * 9 + n[1] * 6], [eyeAt[0] - d[0], eyeAt[1] - d[1]]], 8);
    g.with({ at: [away, -away * 0.3] }, () => { yarn(g, look, tail, { r: 1.2, color: look.wool, shadow: 3 }); needle(g, look, eyeAt, [d[0] + n[0] * 0.12, d[1] + n[1] * 0.12], { size: 0.5, shadow: 5 }); });
  }
  if (s.hem > 0 && E.pull > 1) { // where the lower edge was, and how far it has gone up
    const O = at.F, k = s.hem * smooth(E.pull / 30), a = O.V[0][O.m], b = F.V[0][F.m], L = []; for (let i = 0; i < O.n; i++) if (O.up[i][O.m - 1]) L.push(O.V[i][O.m]); g.line(L, { stroke: look.ink, width: 1.5, dash: [5, 5], alpha: k });
    if (a[1] - b[1] > 16) g.with({ alpha: k }, () => g.arrow([a[0] + 16, a[1]], [a[0] + 16, b[1] + 3], { thick: 4, stroke: look.madder }));
  }
  if (s.arc > 0) { // the pin the arm turns on, and the path of the seam around it
    const c = view([...J, 0]), t = clamp(s.arc * 1.6 - 0.6), S = [free.body[0] - J[0], free.body[1] - J[1]], T = [free.sleeve[0] - J[0], free.sleeve[1] - J[1]], r = Math.hypot(...S), a0 = Math.atan2(S[1], S[0]), a1 = Math.atan2(T[1], T[0]), at = (a, k = r) => view([J[0] + k * Math.cos(a), J[1] + k * Math.sin(a), 0]).slice(0, 2), to = lerp(a0, a1, t), away = 1 - smoother(clamp(s.arc * 2));
    if (t > 0) { g.line([[c.slice(0, 2), at(a0)], [c.slice(0, 2), at(to)]], { stroke: look.ink, width: 1.4, dash: [4, 4] }).line(range(41, (i) => at(lerp(a0, to, i / 40), r + 9)), { stroke: look.madder, thick: 2.4, cap: "butt" }); const e = at(to, r + 9), q = at(to + 0.06, r + 9), l = Math.hypot(e[0] - q[0], e[1] - q[1]), d = [(e[0] - q[0]) / l, (e[1] - q[1]) / l]; g.poly([[e[0] + d[0] * 11, e[1] + d[1] * 11], [e[0] - d[1] * 5.5, e[1] + d[0] * 5.5], [e[0] + d[1] * 5.5, e[1] - d[0] * 5.5]], { fill: look.madder }); }
    const h = [c[0] + away * 46, c[1] - away * (c[1] - page[1] + 40)], big = 8, up = 3 + 26 * away; g.circle([h[0] + up * 0.55, h[1] + up * 0.85], big, { fill: look.shadow, alpha: 0.3 }).circle(h, big, { fill: g.radial([h[0] - big * 0.3, h[1] - big * 0.36], big * 1.5, [[0, shade(look.madder, 0.5)], [0.35, shade(look.madder, 0.05)], [0.85, shade(look.madder, -0.35)], [1, shade(look.madder, -0.45)]]), stroke: look.edge, width: 1.4 });
  }
}
