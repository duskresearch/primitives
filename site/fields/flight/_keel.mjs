import { clamp, lerp, part, rad, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { pose, push } from "./parts.mjs";

/** Air that has only come so far, or whose last breath has passed: the six stripes between two moments, each ending in a point. */
export function ends(piece, from = -Infinity, to = Infinity, taper = 260) {
  if (from === -Infinity && to === Infinity) return piece;
  return piece.map((s, i) => {
    const late = [0.5, 0.18, 0, 0.1, 0.32, 0.62][i % 6] * taper, n = Math.min(s.T.length, s.a.length, s.b.length, s.c.length), T0 = s.T[0], T1 = s.T[n - 1], A = Math.max(T0, from + late), B = Math.min(T1, to - late), none = [s.c[0], s.c[0]];
    if (B - A < 2) return { a: none, b: none, c: none, T: [0, 1] };
    const ts = [A, B, ...s.T.filter((v) => v > A && v < B), ...range(11, (j) => ((j + 1) / 12) ** 2 * taper).flatMap((d) => [from > -Infinity ? A + d : A, to < Infinity ? B - d : B])].filter((v) => v >= A && v <= B).sort((p, q) => p - q);
    const out = { a: [], b: [], c: [], T: [] }; let j = 0, last = -Infinity;
    for (const v of ts) {
      if (v - last < 0.01) continue; last = v; while (j < n - 2 && s.T[j + 1] < v) j++;
      const u = clamp((v - s.T[j]) / (s.T[j + 1] - s.T[j] || 1)), P = (L) => [lerp(L[j][0], L[j + 1][0], u), lerp(L[j][1], L[j + 1][1], u)], f = Math.sqrt((from > -Infinity ? clamp((v - A) / taper) : 1) * (to < Infinity ? clamp((B - v) / taper) : 1)), c = P(s.c), thin = (p) => [lerp(c[0], p[0], f), lerp(c[1], p[1], f)];
      out.a.push(thin(P(s.a))); out.b.push(thin(P(s.b))); out.c.push(c); out.T.push(v);
    }
    return out;
  });
}
/** A push that crosses sails, deck and water: the field's arrow with a pale rim, so it reads on all of them. */
export function shove(g, look, from, vec, o = {}) {
  const { thick = 15 } = o, L = Math.hypot(...vec); if (L < 2) return; const d = [vec[0] / L, vec[1] / L], h = Math.min(thick * 1.7, L * 0.7), k = Math.min(1, L / (thick * 2)), T = (u, v) => [from[0] + d[0] * u - d[1] * v * k, from[1] + d[1] * u + d[0] * v * k];
  g.poly([T(0, thick / 2), T(L - h, thick / 2), T(L - h, thick * 1.15), T(L, 0), T(L - h, -thick * 1.15), T(L - h, -thick / 2), T(0, -thick / 2)], { stroke: look.cream, width: 6, join: "round" }); push(g, look, from, vec, { ...o, color: o.color ?? shade(look.steel, -0.22) });
}
// ---- The sails of the field's boat, as points in the boat's own frame. u goes up the sail, v from its front edge to its back edge.
export const cloth = (st, jib) => { const sg = Math.tanh(st.sheet / 5), belly = st.belly ?? 0.11; return (u, v) => { const a = rad(st.sheet * (jib ? 0.95 : 1) + sg * (jib ? 6 : 9) * u), c = chord(jib)(u), h = belly * c * sg * 4.4 * v ** 0.8 * (1 - v), x = c * v, l = jib ? [lerp(-164, -36, u), lerp(40, 352, u)] : [-33, lerp(62, 412, u)]; return [l[0] + x * Math.cos(a) - h * Math.sin(a), x * Math.sin(a) + h * Math.cos(a), l[1]]; }; };
const chord = (jib) => (u) => (jib ? 136 * (1 - u) ** 0.94 + 2 : 160 * (1 - u) ** 0.86 + 7), HIGH = [350, 312];
/** The blade of the keel that shows under the hull, p from front to back and q from top to bottom. */
const BLADE = (p, q) => { const z = lerp(-19, -98, q), k = (-14 - z) / 84; return [lerp(-34 + 22 * k, 48 - 2 * k, p), 0, z]; };
/** Cuts both sails into patches that each have the area of that blade: 6 for the mainsail and 4 for the jib, true to 3 percent. */
const PATCHES = [[0, 6], [1, 4]].flatMap(([jib, n]) => {
  const N = 600, sum = [0]; for (let i = 0; i < N; i++) sum.push(sum[i] + (chord(jib)((i + 0.5) / N) * HIGH[jib]) / N);
  const at = (a) => { let i = 0; while (i < N && sum[i + 1] < a) i++; return Math.min(1, (i + (a - sum[i]) / (sum[i + 1] - sum[i] || 1)) / N); };
  return range(n, (i) => ({ jib: !!jib, u0: at((sum[N] * i) / n), u1: at((sum[N] * (i + 1)) / n) }));
});
const EDGE = [...range(7, (i) => [0, i / 6]), ...range(9, (i) => [(i + 1) / 9, 1]), ...range(6, (i) => [1, 1 - (i + 1) / 6]), ...range(8, (i) => [1 - (i + 1) / 9, 0])];
/** Ten keels rise out of the water one after another and are sewn over the sails. k runs from 0 to 1. */
export function patches(g, w, look, st, k) {
  const Q = pose(w, { at: st.at, roll: st.heel }), P = (p) => w.p(Q.pt(p));
  PATCHES.forEach((m, i) => {
    const e = smooth(part(k, 0.02 + 0.06 * i, 0.44 + 0.06 * i)); if (e <= 0) return;
    const S = cloth(st, m.jib), side = m.jib ? -1 : 1, bow = Math.sin(Math.PI * e), at = ([p, q]) => { const a = P(BLADE(p, q)), b = P(S(lerp(m.u1, m.u0, q), p)); return [lerp(a[0], b[0], e) + side * bow * (70 + 6 * i), lerp(a[1], b[1], e)]; };
    const L = EDGE.map(at), a = at([0, 0.7]), b = at([1, 0.7]), tint = i % 2 ? mix(look.dope, look.cream, 0.3) : look.dope;
    const seen = clamp(e * 9); // it leaves the keel as a tint of the keel, then as cloth of its own
    if (e < 1) g.with({ at: [5 * bow, 7 * bow] }, () => g.poly(L, { fill: look.shadow, alpha: 0.25 * bow }));
    g.with({ alpha: seen }, () => { g.poly(L, { fill: g.linear(a, b, [[0, shade(tint, 0.1)], [0.35, tint], [1, shade(tint, -0.13)]]), stroke: look.edge, width: 1.1 });
    g.line(range(9, (j) => at([lerp(0.03, 0.97, j / 8), 0.93])), { stroke: shade(look.dope, -0.5), width: 1, dash: [4, 3], alpha: 0.8 });
    const c = at([m.u1 === 1 ? 0.36 : 0.45, m.u1 === 1 ? 0.8 : 0.52]), tall = Math.abs(at([0.5, 1])[1] - at([0.5, 0])[1]); g.type(String(i + 1), c, Math.min(25, tall * 0.62), { weight: 600, fill: shade(look.steel, -0.2), anchor: "middle", base: "middle" }); });
  });
}
/** The outline of mast, boom, sails and flag, to clip to: the rig without its hull. */
export function rig(w, st) {
  const Q = pose(w, { at: st.at, roll: st.heel }), P = (p) => w.p(Q.pt(p)), bar = (a, b, r) => { const p = P(a), q = P(b), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(-(q[1] - p[1]) / l) * r, ((q[0] - p[0]) / l) * r]; return [[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]], [p[0] - n[0], p[1] - n[1]]]; };
  const cells = [false, true].flatMap((jib) => { const S = cloth(st, jib), q = range(9, (i) => range(8, (j) => P(S(i / 8, j / 7)))); return range(8, (i) => range(7, (j) => [q[i][j], q[i][j + 1], q[i + 1][j + 1], q[i + 1][j]])).flat(); }), a = rad(st.sheet), f = P([-36, 0, 424]);
  return [...cells, bar([-36, 0, 42], [-36, 0, 430], 5), bar([-36, 0, 56], [-36 + 174 * Math.cos(a), 174 * Math.sin(a), 56], 5), [[f[0] - 75, f[1] - 60], [f[0] + 75, f[1] - 60], [f[0] + 75, f[1] + 30], [f[0] - 75, f[1] + 30]]].map((L) => { let A = 0; L.forEach((p, i) => { const q = L[(i + 1) % L.length]; A += p[0] * q[1] - q[0] * p[1]; }); return A < 0 ? L.reverse() : L; });
}
