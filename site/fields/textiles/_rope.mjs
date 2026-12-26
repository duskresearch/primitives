// A rope drawn round, for knots seen close up: it can turn toward the reader and away again. Used by the overhand knot and the reef knot.
// Every rope is cut into short slices, sorted by depth and painted from the back. The three strands really wind around it, so the grooves follow every bend.
import { TAU, clamp } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R, dusk } from "./parts.mjs";

const H = 1.2, WIND = TAU / (R * 9), L = [-0.42, -0.62, 0.66]; // sample length, how fast the strands wind, where the light is
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const kept = new WeakMap(), tones = new Map();
/** Points H apart along the rope, with the frame its strands wind in. */
function track(pts, first, H0 = H) {
  let K = kept.get(pts); if (K) return K; const run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const long = run.at(-1), n = Math.max(2, Math.round(long / H0)), h = long / n, C = []; for (let i = 0, k = 1; i <= n; i++) { const s = i * h; while (k < pts.length - 1 && run[k] < s) k++; const u = clamp((s - run[k - 1]) / (run[k] - run[k - 1] || 1)), a = pts[k - 1], b = pts[k]; C.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]); }
  const T = C.map((_, i) => { const a = C[Math.max(0, i - 2)], b = C[Math.min(n, i + 2)]; return norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); }), side = [], N = [], B = []; let was = [0, 1], f = first ?? norm(cross(T[0], [0, 0, 1]));
  for (const t of T) { const l = Math.hypot(t[0], t[1]); if (l > 0.02) was = [-t[1] / l, t[0] / l]; side.push(was); const d = dot(f, t); f = norm([f[0] - d * t[0], f[1] - d * t[1], f[2] - d * t[2]]); N.push(f); B.push(cross(t, f)); }
  K = { C, T, side, N, B, n, h, long }; kept.set(pts, K); return K;
}
export const long = (pts) => track(pts).long;
/** The point s along the rope: { p, dir, z } */
export const along = (pts, s) => { const K = track(pts), f = clamp(s / K.h, 0, K.n), i = Math.min(K.n - 1, Math.floor(f)), u = f - i, a = K.C[i], b = K.C[i + 1], t = K.T[i], l = Math.hypot(t[0], t[1]) || 1; return { p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], dir: [t[0] / l, t[1] / l], z: a[2] + (b[2] - a[2]) * u }; };
/** How much each point lies in the shade of rope above it, and how near it is to being squeezed. Kept with the list. */
const shades = new WeakMap();
function under(list, Ks, H0) {
  let W = shades.get(list); if (W) return W; const cell = R * 3.3, gap = (R * 3.4) / H0, X = [], Y = [], Z = [], K0 = [], J = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  Ks.forEach((K, k) => { for (let i = 0; i <= K.n; i += 3) { const p = K.C[i]; X.push(p[0]); Y.push(p[1]); Z.push(p[2]); K0.push(k); J.push(i); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } });
  if (!X.length) return { out: [], near: [], by: [] }; // nothing in view
  const w = Math.floor((x1 - x0) / cell) + 3, h = Math.floor((y1 - y0) / cell) + 3, head = new Int32Array(w * h).fill(-1), next = new Int32Array(X.length); for (let e = 0; e < X.length; e++) { const c = (Math.floor((Y[e] - y0) / cell) + 1) * w + Math.floor((X[e] - x0) / cell) + 1; next[e] = head[c]; head[c] = e; }
  const out = Ks.map((K) => new Float32Array(K.n + 4)), by = Ks.map((K) => new Int32Array(K.n + 4).fill(-1)), near = Ks.map((K) => new Uint8Array(K.n + 4));
  for (let e = 0; e < X.length; e++) { const k = K0[e], i = J[e], c = (Math.floor((Y[e] - y0) / cell) + 1) * w + Math.floor((X[e] - x0) / cell) + 1; let m = 0, who = -1, close = 0;
    for (let b = -w; b <= w; b += w) for (let a = -1; a < 2; a++) for (let q = head[c + a + b]; q >= 0; q = next[q]) { if (K0[q] === k && Math.abs(J[q] - i) < gap) continue; const dx = X[q] - X[e], dy = Y[q] - Y[e], dd = dx * dx + dy * dy; if (dd > cell * cell) continue; close = 1; const dz = Z[q] - Z[e]; if (dz <= 2) continue; const v = clamp(1.25 - Math.sqrt(dd) / (R * 2.5)) * clamp(dz / 8); if (v > m) { m = v; who = K0[q] * 1e6 + J[q]; } }
    out[k][i] = m ** 1.3; by[k][i] = who; near[k][i] = close; }
  Ks.forEach((K, k) => { for (let i = 0; i <= K.n; i++) { const e = i % 3; if (!e) continue; const a = i - e, b = a + 3 <= K.n ? a + 3 : a; out[k][i] = out[k][a] + ((out[k][b] - out[k][a]) * e) / 3; by[k][i] = by[k][e === 1 ? a : b] < 0 ? Math.max(by[k][a], by[k][b]) : by[k][e === 1 ? a : b]; near[k][i] = near[k][a] | near[k][b]; } });
  W = { out, near, by }; shades.set(list, W); return W;
}
const tone = (look, color, tint, k) => { const a = Math.round(clamp(tint) * 48), b = Math.round(clamp(k, -1, 1) * 40), key = `${color}${a}/${b}`; let c = tones.get(key); if (!c) { const base = a ? mix(color, look.madder, a / 48) : color; tones.set(key, (c = b < 0 ? dusk(look, base, -b / 40) : shade(base, b / 40))); } return c; };
const toned = (look, color, t) => { const k = Math.round(clamp(t, -1, 1) * 30), key = `${color}:${k}`; let c = tones.get(key); if (!c) tones.set(key, (c = k < 0 ? dusk(look, color, -k / 30) : shade(color, k / 30))); return c; };
/** list: [{ pts, color, start (length of rope before it, so the winding stays put), from, to (the lengths to draw it between), press(s) -> 0-1 (how red it is s along the rope), tone(s) -> -1 to 1 (darker or lighter there), first (the way its winding starts), whip (color of the thread around its end) }].
 *  o: { shadow (height above the page), between: [{ z, draw }], many: true (a whole cloth of them: longer slices) } */
export function ropes(g, look, list, o = {}) {
  const px = g.px, q = R / px, v = g.env.view, m = R * 3, out = (p) => p[0] < v[0] - m || p[0] > v[2] + m || p[1] < v[1] - m || p[1] > v[3] + m, H0 = o.many ? 2.4 : H, Ks = list.map((y) => track(y.pts, y.first, H0)), W = under(list, Ks, H0), rim = clamp(q * 0.16, 1.1, 2.8) * px, jobs = [...(o.between ?? [])];
  if (o.shadow) list.forEach((y, k) => { const K = Ks[k], end = Math.min(K.n, Math.round((y.to ?? K.long) / K.h)), P = []; for (let i = Math.round((y.from ?? 0) / K.h); i <= end; i += q > 9 ? 1 : 3) P.push([K.C[i][0] + o.shadow * 0.5, K.C[i][1] + o.shadow * 0.8]); if (P.length > 1) for (const [w, a] of [[2.7, 0.1], [2.1, 0.16]]) g.line(P, { stroke: look.shadow, thick: R * w, alpha: a, cap: "round", join: "round" }); });
  const ends = Ks.map((K, k) => Math.min(K.n, Math.round((list[k].to ?? K.long) / K.h)));
  list.forEach((y, k) => {
    const K = Ks[k], { C, T, side, N, B, h } = K, near = W.near[k], stop = ends[k], end = y.whip ? Math.max(0, stop - Math.round(4 / h)) : stop, dim = (i) => (W.by[k][i] >= 0 && W.by[k][i] % 1e6 > ends[Math.floor(W.by[k][i] / 1e6)] ? 0 : W.out[k][i]), base = y.start ?? 0, phi = (i) => (base + i * h) * WIND;
    const at = (i, a, r) => { const c = Math.cos(a) * r, s = Math.sin(a) * r; return [C[i][0] + N[i][0] * c + B[i][0] * s, C[i][1] + N[i][1] * c + B[i][1] * s, (N[i][2] * c + B[i][2] * s) / r]; };
    const wide = (i, sd) => { const n = side[i], a = Math.atan2(n[0] * B[i][0] + n[1] * B[i][1], n[0] * N[i][0] + n[1] * N[i][1]) + (sd < 0 ? Math.PI : 0); return R * (0.95 + 0.075 * Math.abs(Math.sin(1.5 * (a - phi(i))))); };
    for (let i = Math.round((y.from ?? 0) / h); i < end;) { let j = i + 1; const most = near[i] || (y.press && y.press((i + 8) * h) > 0) ? (o.many ? 3 : q > 18 ? 1 : 3) : o.many ? 4 : 8; while (j < end && j - i < most && (most < 4 || !near[j]) && side[j][0] * side[i][0] + side[j][1] * side[i][1] > (o.many ? 0.96 : 0.985)) j++; if (!out(C[i])) { const a = i, b = j; jobs.push({ z: (C[a][2] + C[b][2]) / 2, K, a, b, draw: () => slice(a, b) }); } i = j; }
    if (y.whip && stop > 9 && !out(C[stop])) jobs.push({ z: Math.max(...[0, 3, 6, 9].map((e) => C[stop - e][2])) + 0.5, draw: () => whip(g, look, C[stop], T[stop], y.whip, y.color, rim) });
    const slice = (a, b) => {
      const mid = (a + b) >> 1, n = side[mid], t = T[mid], front = cross([t[0], t[1], t[2]], [n[0], n[1], 0]), M = front[2] < 0 ? front.map((e) => -e) : front, tint = y.press ? y.press(mid * h) : 0, color = y.tone ? toned(look, y.color, y.tone(mid * h)) : y.color, low = dim(mid), stops = [];
      for (let e = 0; e <= 6; e++) { const u = -1 + e / 3, w = Math.sqrt(Math.max(0, 1 - u * u)), I = (n[0] * u + M[0] * w) * L[0] + (n[1] * u + M[1] * w) * L[1] + M[2] * w * L[2]; stops.push([e / 6, tone(look, color, tint, (I > 0.62 ? (I - 0.62) * 0.5 : (I - 0.62) * 0.36) - low * 0.55)]); }
      const A = [], Z = [], A1 = [], Z1 = []; for (let i = a; i <= Math.min(b + 1, end); i++) { const p = C[i], s = side[i], wa = wide(i, 1), wz = wide(i, -1); A.push([p[0] + s[0] * wa, p[1] + s[1] * wa]); Z.push([p[0] - s[0] * wz, p[1] - s[1] * wz]); if (i <= b) A1.push([p[0] + s[0] * (wa + rim / 2), p[1] + s[1] * (wa + rim / 2)]); if (i <= b) Z1.push([p[0] - s[0] * (wz + rim / 2), p[1] - s[1] * (wz + rim / 2)]); }
      const c = C[mid], fill = g.linear([c[0] - n[0] * R, c[1] - n[1] * R], [c[0] + n[0] * R, c[1] + n[1] * R], stops), flat = Math.hypot(t[0], t[1]);
      g.line([A1, Z1], { stroke: look.edge, thick: rim, cap: "round" });
      if (flat < 0.8) g.circle(C[a], R * 0.96, { fill }).circle(C[b], R * 0.96, { fill });
      g.poly([...A, ...Z.reverse()], { fill });
      const seam = [], shine = [], hair = [], add = (to, ang, r, ok) => { let l = null; const more = flat > 0.9 ? 2 : o.many ? 3 : 5; for (let i = Math.max(0, a - more); i <= Math.min(K.n, b + more - 1); i++) { const p = at(i, phi(i) + ang, r); if (!ok(p, i)) { l = null; continue; } if (!l) to.push((l = [])); l.push(p); } };
      const lit = (i, ang) => { const e = phi(i) + ang, cs = Math.cos(e), sn = Math.sin(e); return (N[i][0] * cs + B[i][0] * sn) * L[0] + (N[i][1] * cs + B[i][1] * sn) * L[1] + (N[i][2] * cs + B[i][2] * sn) * L[2]; };
      for (let e = 0; e < 3; e++) { const g0 = (e * TAU) / 3; add(seam, g0, R * 0.97, (p) => p[2] > 0.03); if (q > 3) add(shine, g0 + 1.05, R * 0.9, (p, i) => lit(i, g0 + 1.05) > 0.8); if (q > 15 && low < 0.6) for (const f of o.many ? [0.5, 1.6] : [0.35, 0.7, 1.4, 1.75]) add(hair, g0 + f, R * 0.95, (p) => p[2] > 0.12); }
      const ok = (l) => l.filter((e) => e.length > 1), S = ok(seam), D = ok(hair), G = ok(shine);
      if (D.length) g.line(D, { stroke: tone(look, color, tint, -0.24 - low * 0.5), thick: R * 0.05 });
      if (S.length) g.line(S, { stroke: tone(look, color, tint, -0.66), thick: Math.max(R * 0.1, px * 0.8) });
      if (G.length) g.line(G, { stroke: tone(look, color, tint, 0.3 - low * 0.7), thick: R * 0.2, cap: "round" });
    };
  });
  jobs.sort((a, b) => a.z - b.z); if (o.many) hide(jobs, v, m); for (const j of jobs) if (!j.gone) j.draw();
  return g;
}
/** From the front to the back: drops every slice that nearer rope covers. */
function hide(jobs, v, m) {
  const cell = R * 0.42, x0 = v[0] - m, y0 = v[1] - m, w = Math.ceil((v[2] - v[0] + 2 * m) / cell) + 1, h = Math.ceil((v[3] - v[1] + 2 * m) / cell) + 1, grid = new Uint8Array(w * h), reach = (0.74 * R) / cell, wait = []; let next = 0;
  const cover = (p) => { const x = (p[0] - x0) / cell, y = (p[1] - y0) / cell; for (let i = Math.max(0, Math.floor(x - reach)); i <= x + reach && i < w; i++) for (let j = Math.max(0, Math.floor(y - reach)); j <= y + reach && j < h; j++) if ((i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2 < reach * reach) grid[j * w + i] = 1; };
  const seen = ({ C, side }, i) => [-1.1, -0.4, 0.4, 1.1].some((k) => { const x = Math.floor((C[i][0] + side[i][0] * k * R - x0) / cell), y = Math.floor((C[i][1] + side[i][1] * k * R - y0) / cell); return x >= 0 && y >= 0 && x < w && y < h && !grid[y * w + x]; });
  for (let e = jobs.length - 1; e >= 0; e--) { const J = jobs[e]; if (!J.K) continue; while (next < wait.length && wait[next].z > J.z + R * 0.9) { const { K, a, b } = wait[next++]; for (let i = a; i <= b; i++) cover(K.C[i]); } if (seen(J.K, J.a) || seen(J.K, J.b)) wait.push(J); else J.gone = true; }
}
/** The end of a rope, wound with thread so it can't untwist. */
function whip(g, look, c, t, color, rope, rim) {
  const l = Math.hypot(t[0], t[1]) || 1, d = [t[0] / l, t[1] / l], n = [-d[1], d[0]], at = (u, w) => [c[0] + d[0] * u + n[0] * w, c[1] + d[1] * u + n[1] * w], w = R * 1.08, up = n[0] * L[0] + n[1] * L[1] > 0 ? 1 : -1;
  g.poly([at(0, -w * 0.92), at(2.6, -w * 0.8), at(3.6, -w * 0.3), at(3.6, w * 0.3), at(2.6, w * 0.8), at(0, w * 0.92)], { fill: shade(rope, 0.18), stroke: look.edge, thick: rim });
  g.poly([at(-10, -w), at(0.6, -w), at(0.6, w), at(-10, w)], { fill: g.linear(at(0, w * up), at(0, -w * up), [[0, shade(color, 0.2)], [0.35, color], [1, dusk(look, color, 0.5)]]), stroke: look.edge, thick: rim });
  g.line([0, 1, 2, 3, 4].map((i) => [at(-8.6 + i * 1.9, -w), at(-8 + i * 1.9, w)]), { stroke: dusk(look, color, 0.6), thick: Math.max(R * 0.07, g.px * 0.7), alpha: 0.8 });
}
