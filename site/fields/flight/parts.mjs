// Objects shared by the Flight drawings. M units are 1 meter for everything that flies or sails; use `scale` to draw it bigger.
//
// One rule holds everywhere: the air moves to the right, so every nose, bow and leading edge points left.
// In space (engine/solid.mjs) a craft has x toward its tail, y toward its right wing, z up. yaw -28, pitch 26 is the field's usual view.
// Air is drawn as six stripes. The edges of a stripe are paths the air follows, so where a stripe is thin the air is fast.
// Stripe 2 is vermilion, and it always runs right against the curved side of the wing, blade or sail.
import { TAU, add, clamp, cubic, dist, hash, lerp, part, perp, polar, rad, range, smooth, spread, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space, turned, unit3 } from "../../engine/solid.mjs";

export const M = 40, HOT = 2;
/** True when the page box [x0, y0, x1, y1] can be seen. Use it to skip what is off the screen. */
export const near = (env, x0, y0, x1, y1) => env.view[0] < x1 && env.view[2] > x0 && env.view[1] < y1 && env.view[3] > y0;

// ---- Air past a wing ---------------------------------------------------------------------------------------------------------
/** Lift of a wing at an angle in degrees, as a lift coefficient. It climbs steadily, peaks near 15 degrees, then falls: the stall. */
export const stalled = (deg) => smooth(part(deg, 13, 21));
export const liftAt = (deg, camber = 0.045) => 0.09 * (deg + 89 * camber) * (1 - 0.55 * stalled(deg));

const circle = (thick, camber) => { const e = thick / 1.3, m = [-e, camber * 2], R = Math.hypot(1 + e, m[1]); return { m, R, be: Math.asin(m[1] / R) }; };
const joukowski = ([x, y]) => { const q = x * x + y * y; return [x + x / q, y - y / q]; };
const loop = (thick, camber, n) => { const { m, R, be } = circle(thick, camber); return range(n, (i) => joukowski(polar(R, -be + (TAU * i) / (n - 1), m))); };
const outline = (thick, camber, n = 121) => { const z = loop(thick, camber, n), x0 = Math.min(...z.map((p) => p[0])), c = 2 - x0; return z.map((p) => [(p[0] - x0) / c, p[1] / c]); };
/** A wing section as [x, z], x from 0 (front) to 1 (back): from the back over the top to the front, and back underneath. */
export const section = (thick = 0.13, camber = 0.045, n = 121) => outline(thick, camber, n);

/** The real flow around a wing section (a Joukowski airfoil), solved again for any shape and tilt.
 *  flow({ at, chord, alpha (degrees, nose up), thick, camber, flap (degrees, back edge down), hingeAt (where the flap is hinged, 0.74), sep (0 to 1 forces a stall; leave it out and it follows alpha) })
 *  Gives: shape (page points), put([x, z]) section to page, v(p) speed at a page point as a fraction of the wind, trace(p, x1) one path { pts, T },
 *  split(x0) the height at which the air divides, bands({ x0, x1, w }) six stripes of width w ready for stream(), cl, and wake for stalled air. */
export function flow({ at = [0, 0], chord = 400, alpha: tilt = 6, thick = 0.13, camber = 0.045, flap = 0, hingeAt = 0.74, sep, wash = 1, pivot = 0.3 } = {}) {
  const { m, R, be } = circle(thick, camber), a = rad(tilt), ca = Math.cos(a), sa = Math.sin(a), G = 2 * R * Math.sin(a + be), z = loop(thick, camber, 161), x0 = Math.min(...z.map((p) => p[0])), c0 = 2 - x0, k = chord / c0, px = x0 + pivot * c0;
  const toPage = ([x, y]) => { const u = x - px; return [at[0] + k * (u * ca + y * sa), at[1] - k * (y * ca - u * sa)]; };
  const toWing = (p) => { const X = (p[0] - at[0]) / k, Y = (at[1] - p[1]) / k; return [X * ca - Y * sa + px, X * sa + Y * ca]; };
  const cl = liftAt(tilt, camber) + 0.055 * flap, bare = z.map(toPage), TE = bare[0], stall = sep ?? stalled(tilt), sink = clamp(cl, -2, 2) * 0.085 * wash;
  const v = (p) => {
    const [x, y] = toWing(p); // solve for the point outside the circle that maps here
    const A = x * x - y * y - 4, B = 2 * x * y, r = Math.hypot(A, B), s = [Math.sqrt((r + A) / 2), (B < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (r - A) / 2))];
    let q = [(x + s[0]) / 2, (y + s[1]) / 2], q2 = [(x - s[0]) / 2, (y - s[1]) / 2]; if (dist(q2, m) > dist(q, m)) q = q2;
    const d = sub(q, m), D = d[0] * d[0] + d[1] * d[1], i1 = [d[0] / D, -d[1] / D], i2 = [i1[0] * i1[0] - i1[1] * i1[1], 2 * i1[0] * i1[1]], R2 = R * R;
    const w = [ca - R2 * (ca * i2[0] - sa * i2[1]) - G * i1[1], -sa - R2 * (ca * i2[1] + sa * i2[0]) + G * i1[0]];
    const Q = (q[0] * q[0] + q[1] * q[1]) ** 2, e = [1 - (q[0] * q[0] - q[1] * q[1]) / Q, (2 * q[0] * q[1]) / Q], E = Math.max(1e-4, e[0] * e[0] + e[1] * e[1]);
    const ux = (w[0] * e[0] + w[1] * e[1]) / E, uy = -(w[1] * e[0] - w[0] * e[1]) / E;
    return [ux * ca + uy * sa, -(uy * ca - ux * sa) + sink * smooth((p[0] - TE[0]) / (chord * 1.1))];
  };
  const trace = (p, x1, o = {}) => {
    const dir = o.back ? -1 : 1, pts = [p], T = [0]; let q = p;
    for (let i = 0; i < 1400; i++) {
      if (dir > 0 ? q[0] >= x1 : q[0] <= x1) break;
      const h = chord * (Math.abs(q[0] - at[0]) < 0.95 * chord && Math.abs(q[1] - at[1]) < 0.6 * chord ? 0.011 : 0.035), v1 = v(q), s1 = Math.hypot(...v1) || 1e-6, v2 = v(add(q, v1, (dir * h * 0.5) / s1)), s2 = Math.hypot(...v2) || 1e-6;
      q = add(q, v2, (dir * h) / s2); pts.push(q); T.push(T.at(-1) + h / Math.max(0.12, s2));
    }
    return { pts, T };
  };
  // what a flap or a stall does to the paths: the same bend is applied to the wing and to the air, so they can never cross
  const hinge = toPage([x0 + hingeAt * c0, 0]), top = bare.slice(0, 81), under = [...bare].reverse().slice(0, 81), S = stall > 0.001 ? top[Math.round(lerp(0, 66, stall ** 0.7))] : null, kf = Math.tan(rad(flap));
  let after = null; // the path of the air that leaves the back edge
  const skin = (x) => { if (x >= TE[0]) { after ??= trace(add(TE, [chord * 0.004, 0]), TE[0] + chord * 2.4).pts; const i = clamp(Math.floor((x - TE[0]) / (chord * 0.035)), 0, after.length - 2); let j = i; while (j < after.length - 2 && after[j + 1][0] < x) j++; const A = after[j], B = after[j + 1]; return lerp(A[1], B[1], clamp((x - A[0]) / (B[0] - A[0] || 1))); } for (let i = 1; i < top.length; i++) if (top[i][0] <= x) return lerp(top[i][1], top[i - 1][1], (x - top[i][0]) / (top[i - 1][0] - top[i][0] || 1)); return top.at(-1)[1]; };
  const s0 = S ? (skin(S[0] + chord * 0.012) - S[1]) / (chord * 0.012) : 0, lam = 0.22 * chord;
  const deadAir = smooth(part(stall, 0.05, 0.3)), gap = (x) => (S && x > S[0] ? deadAir * Math.max(0, skin(x) - S[1] - s0 * lam * (1 - Math.exp((S[0] - x) / lam)) - sink * 0.4 * Math.max(0, x - TE[0])) : 0); // depth of the dead air
  const flapAt = (p) => { if (!kf) return 0; const d = p[0] - hinge[0], h = Math.max(0, Math.abs(p[1] - hinge[1]) - 0.04 * chord), r = 0.006 * chord + h * 0.9; return (kf * 0.5 * (d + Math.sqrt(d * d + r * r))) / (1 + (h / (0.8 * chord + 1.2 * Math.max(0, d))) ** 2) * smooth(1 + (d + 0.3 * chord) / (0.3 * chord)); };
  const lift = (p) => { const h = Math.max(0, skin(p[0]) - p[1]); return ([-2, -1, 0, 1, 2].reduce((q, i) => q + gap(p[0] + i * h * 0.45), 0) / 5) * Math.exp(-h / (0.85 * chord)); };
  const bend = (p, over) => [p[0], p[1] + flapAt(p) - (over && S ? lift(p) : 0)];
  // the path that meets the wing head on. It splits there and runs along both sides
  const th = Math.PI + 2 * a + be, nose = toPage(joukowski(polar(R, th, m))), ahead = (x) => trace(add(nose, unit(sub(nose, toPage([px, 0.1]))), chord * 0.006), x, { back: true }), split = (x) => ahead(x).pts.at(-1)[1];
  const bands = ({ x0: xa = at[0] - chord, x1 = at[0] + chord * 1.5, w = chord * 0.055 } = {}) => {
    after = trace(add(TE, [chord * 0.004, 0]), Math.max(TE[0] + chord * 2.4, x1 + chord * 0.1)).pts;
    const lead = ahead(xa).pts.reverse(), y = lead[0][1], path = (d) => { const r = trace([xa, y + d], x1); return { pts: r.pts.map((p) => bend(p, d < 0)), T: r.T }; }; skin(TE[0] + 1);
    const side = (over) => [...lead, ...range(70, (i) => toPage(joukowski(polar(R, lerp(th, over ? -be : TAU - be, i / 69), m)))), ...after.filter((p) => p[0] < x1), [x1, skin(x1)]].map((p) => bend(p, over));
    const edges = [...[-3, -2, -1].map((j) => path(j * w).pts), side(true), side(false), ...[1, 2, 3].map((j) => path(j * w).pts)];
    return range(6, (i) => { const c = path((i - 2.5) * w), s = i < 3 ? i : i + 1; return { a: edges[s], b: edges[s + 1], c: c.pts, T: c.T }; });
  };
  const wake = S && { from: S, depth: gap, curls: (t) => { const L = TE[0] + chord * 1.5 - S[0], n = 9; return range(n, (i) => { const u = (((i + t * 0.7) % n) + n) % n / n, x = S[0] + u * L, d = gap(x), up = i % 2; return { p: [x, skin(x) - d * (up ? 0.66 : 0.24)], r: d * (up ? 0.33 : 0.24), turn: up ? 1 : -1, a: smooth(u * 6) * smooth((1 - u) * 3.5) }; }); } };
  return { at, chord, tilt, thick, camber, cl, stall, nose, tail: bend(TE, false), shape: bare.map((p) => bend(p, false)), flap, hinge, hingeAt, put: ([x, h]) => bend(toPage([x0 + x * c0, h * c0]), false), v, trace, split, bands, wake, skin, top, under };
}

/** The six stripes. piece comes from flow().bands, sheet() or join(). t moves the marks: they are puffs let go at the same moment, long where the air is fast.
 *  o: hot (which stripe is vermilion, -1 for none), alpha, marks (0 to 1), speed (units a second), gap (between puffs), tint (color, mixed by heat 0 to 1), colors (for water). */
export function stream(g, look, piece, o = {}) {
  const { t = 0, hot = HOT, alpha: A = 1, marks = 1, speed = 170, gap = 74, heat = 0, tint = look.dope, long = 30, colors = [look.haze, look.cream] } = o, [vx0, vy0, vx1, vy1] = g.env.view;
  if (A <= 0.003) return;
  piece.forEach((s, i) => {
    let c = i === hot ? look.stream : colors[i % 2]; if (heat) c = mix(c, tint, heat * (i === hot ? 0.35 : 0.85));
    g.poly([...s.a, ...[...s.b].reverse()], { fill: c, alpha: A, ...(A > 0.99 ? { stroke: c, width: 0.8 } : {}) }).line([s.a, s.b], { stroke: shade(c, -0.5), width: 0.7, alpha: 0.55 * A });
    if (!marks) return;
    const T = s.T, p = s.c, n = Math.min(p.length, T.length), run = t * speed, lines = []; let j = 0;
    const at = (q) => { while (j < n - 2 && T[j + 1] < q) j++; const u = clamp((q - T[j]) / (T[j + 1] - T[j] || 1)); return [lerp(p[j][0], p[j + 1][0], u), lerp(p[j][1], p[j + 1][1], u)]; };
    for (let k = Math.floor((T[0] - run) / gap); k * gap + run < T[n - 1]; k++) {
      const q0 = Math.max(T[0], k * gap + run), q1 = Math.min(T[n - 1], k * gap + run + long); if (q1 - q0 < 1) continue;
      j = Math.max(0, j - 12); while (j > 0 && T[j] > q0) j--; const a = at(q0); if (a[0] < vx0 - 80 || a[0] > vx1 + 80 || a[1] < vy0 - 80 || a[1] > vy1 + 80) continue;
      const l = [a]; for (let m = 1; m < 5; m++) l.push(at(lerp(q0, q1, m / 4))); lines.push(l);
    }
    if (lines.length) g.line(lines, { stroke: i === hot ? look.cream : shade(c, i % 2 ? -0.24 : 0.75), thick: 2.6 * (o.weight ?? 1), alpha: A * marks * 0.9 });
  });
}
/** Six stripes between two edges, each a list of page points of the same length. Speeds follow the width. order -1 lists them from the other side. */
export function sheet(e0, e1, o = {}) {
  const at = (u) => e0.map((p, i) => [lerp(p[0], e1[i][0], u), lerp(p[1], e1[i][1], u)]), w0 = o.w ?? dist(e0[0], e1[0]), f = (i) => (o.order === -1 ? 1 - i / 6 : i / 6);
  return range(6, (i) => { const c = at((f(i) + f(i + 1)) / 2), T = [0]; for (let k = 1; k < c.length; k++) T.push(T[k - 1] + (dist(c[k], c[k - 1]) * clamp(dist(e0[k], e1[k]) / (w0 || 1), 0.25, 2.2)) / (o.pace?.(k / (c.length - 1)) ?? 1)); return { a: at(f(i)), b: at(f(i + 1)), c, T }; });
}
/** A free bend of air from the end of one piece to the start of the next. pull is how far it keeps its direction (0 to 1). */
export function join(A, B, { n = 26, pull = 0.42 } = {}) {
  const go = (p, q) => { const d = dist(p.at(-1), q[0]) * pull, u = unit(sub(p.at(-1), p.at(-3) ?? p[0])), v = unit(sub(q[2] ?? q[1], q[0])); return cubic(p.at(-1), add(p.at(-1), u, d), add(q[0], v, -d), q[0], n); };
  return A.map((s, i) => { const r = B[i], a = go(s.a, r.a), b = go(s.b, r.b), c = go(s.c, r.c), w = dist(a[0], b[0]) || 1, T = [0]; for (let k = 1; k < c.length; k++) T.push(T[k - 1] + dist(c[k], c[k - 1]) * clamp(dist(a[k], b[k]) / w, 0.5, 1.8)); return { a, b, c, T }; });
}
/** The same piece put somewhere else: fn takes each point to a page point. Good for laying air on a plane in space. */
export const lay = (piece, fn) => piece.map((s) => ({ a: s.a.map(fn), b: s.b.map(fn), c: s.c.map(fn), T: s.T }));
/** The same piece with n even steps, so two pieces can be blended point by point with mixed(). */
export const even = (piece, n = 90) => piece.map((s) => { const go = (L) => { const d = [0]; for (let i = 1; i < L.length; i++) d.push(d[i - 1] + dist(L[i], L[i - 1])); let j = 0; return range(n + 1, (i) => { const q = (d.at(-1) * i) / n; while (j < L.length - 2 && d[j + 1] < q) j++; return { j, u: clamp((q - d[j]) / (d[j + 1] - d[j] || 1)) }; }); }, at = (L, k) => k.map(({ j, u }) => L[j].map((v, i) => lerp(v, L[j + 1][i], u))), kc = go(s.c); return { a: at(s.a, go(s.a)), b: at(s.b, go(s.b)), c: at(s.c, kc), T: kc.map(({ j, u }) => lerp(s.T[j], s.T[j + 1], u)) }; });
export const mixed = (A, B, k) => (k <= 0 ? A : k >= 1 ? B : A.map((s, i) => { const r = B[i], go = (p, q) => p.map((v, j) => v.map((x, m) => lerp(x, q[j][m], k))); return { a: go(s.a, r.a), b: go(s.b, r.b), c: go(s.c, r.c), T: s.T.map((x, j) => lerp(x, r.T[j], k)) }; }));
/** Part of a piece, from step i to step j. Use it to draw some of a stream behind a thing and the rest in front. */
export const bit = (piece, i, j) => piece.map((s) => ({ a: s.a.slice(i, j + 1), b: s.b.slice(i, j + 1), c: s.c.slice(i, j + 1), T: s.T.slice(i, j + 1) }));
/** Lets the puffs run on from piece to piece without a jump. */
export const chain = (pieces) => { const end = Array(6).fill(0); return pieces.map((p) => p.map((s, i) => { const o = end[i], T = s.T.map((v) => v + o); end[i] = T.at(-1); return { ...s, T }; })); };
/** Stalled air: slow curls rolling over the back of the wing. f is a flow(). */
export function wake(g, look, f, t = 0, a = 1) {
  if (!f.wake || f.stall < 0.02) return;
  const x0 = f.wake.from[0], x1 = f.tail[0] + f.chord * 1.5, xs = range(61, (i) => lerp(x0, x1, i / 60)), k = a * clamp(f.stall * 3);
  g.poly([...xs.map((x) => [x, f.skin(x) - f.wake.depth(x)]), ...[...xs].reverse().map((x) => [x, f.skin(x)])], { fill: g.linear([f.tail[0], 0], [x1, 0], [[0, alpha(look.haze, 0.75)], [1, alpha(look.haze, 0)]]), alpha: k });
  for (const c of f.wake.curls(t)) { if (c.r < f.chord * 0.008) continue; const w = t * 2.2 * c.turn; for (const arm of [0, Math.PI]) g.line(range(26, (i) => polar(c.r * (1 - i / 30) ** 0.8, c.turn * i * 0.17 + w + arm, c.p)), { stroke: look.cream, thick: Math.max(1.3, c.r * 0.075), alpha: k * c.a }); }
}
/** A wing sliced open: varnished cloth over a wooden rib. f is a flow(), so the slice always fits its air. */
export function slice(g, look, f, o = {}) {
  const c = f.chord, S = f.shape, H = f.hingeAt / 0.74, topAt = (x) => edgeAt(f, x, true), lowAt = (x) => edgeAt(f, x, false), P = (x, u) => { const a = topAt(x), b = lowAt(x); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; };
  g.poly(S, { fill: g.linear(topAt(0.3), lowAt(0.3), [[0, shade(look.wood, -0.34)], [1, shade(look.wood, -0.52)]]) });
  g.with({ clip: S }, () => {
    const bar = (a, b, th) => g.line([a, b], { stroke: look.edge, thick: th + 2.4 * g.px, cap: "butt" }).line([a, b], { stroke: shade(look.wood, 0.3), thick: th, cap: "butt" }), xs = [0.2, 0.27, 0.34, 0.41, 0.48, 0.55, 0.62, 0.68].map((x) => 0.2 + (x - 0.2) * (0.7 * H - 0.2) / 0.5);
    // the open web of the rib, then the two spars and the solid nose
    for (let i = 1; i < xs.length; i++) bar(P(xs[i - 1], i % 2 ? 1 : 0), P(xs[i], i % 2 ? 0 : 1), c * 0.011);
    for (const [x, w] of [[0.18, 0.028], [0.7 * H, 0.02]]) { const q = [P(x - w / 2, 0), P(x + w / 2, 0), P(x + w / 2, 1), P(x - w / 2, 1)]; g.poly(q, { fill: look.wood, stroke: look.edge, width: 1 }).hatch(q, { stroke: shade(look.wood, -0.55), gap: c * 0.008, alpha: 0.7, width: 0.7 }); }
    const nose = [...range(14, (i) => P(0.13 * (1 - i / 13), 0)), ...range(14, (i) => P(0.13 * (i / 13), 1))]; g.poly(nose, { fill: shade(look.wood, 0.3), stroke: look.edge, width: 1 }).circle(P(0.085, 0.5), c * 0.02, { fill: shade(look.wood, -0.45), stroke: look.edge, width: 1 });
    const back = [...range(12, (i) => P(lerp(0.74 * H, 1, i / 11), 0)), ...range(12, (i) => P(lerp(1, 0.74 * H, i / 11), 1))]; g.poly(back, { fill: shade(look.wood, 0.3), stroke: look.edge, width: 1 });
    for (const [x, r] of [[0.785, 0.011], [0.83, 0.0075]].map(([x, r]) => [H < 0.95 ? x - 0.11 : x, r])) g.circle(P(x, 0.5), c * r, { fill: shade(look.wood, -0.45), stroke: look.edge, width: 0.9 });
    // cap strips under the cloth, then the cloth
    g.poly(S, { stroke: look.edge, thick: c * 0.036 }).poly(S, { stroke: shade(look.wood, 0.42), thick: c * 0.036 - 2 * g.px }).poly(S, { stroke: look.edge, thick: c * 0.02 }).poly(S, { stroke: look.dope, thick: c * 0.02 - 2 * g.px }).line(range(40, (i) => P(0.01 + i / 41, 0)).map((p) => [p[0], p[1] + c * 0.0035]), { stroke: shade(look.dope, 0.6), thick: c * 0.003, alpha: 0.9 });
  });
  g.poly(S, { stroke: look.edge, width: 1.5 });
  if (f.flap || o.hinge) { const h = P(f.hingeAt, 0.5); g.line([topAt(f.hingeAt - 0.005), h, lowAt(f.hingeAt - 0.005)], { stroke: look.edge, thick: c * 0.008 }).circle(h, c * 0.013, { fill: look.cream, stroke: look.edge, width: 1.2 }); }
  if (o.pivot) g.circle(f.at, c * 0.012, { fill: look.cream, stroke: look.edge, width: 1.2 });
}
function edgeAt(f, x, top) { const L = (f._e ??= section(f.thick, f.camber, f.shape.length)), n = L.length - 1, mid = n >> 1; let best = top ? 0 : n; const step = top ? 1 : -1; while (best !== mid && L[best][0] > x) best += step; const a = L[best], b = L[best - step] ?? a, u = b[0] === a[0] ? 0 : clamp((x - a[0]) / (b[0] - a[0])), A = f.shape[best], B = f.shape[best - step] ?? A; return [lerp(A[0], B[0], u), lerp(A[1], B[1], u)]; }
/** A push, as a solid arrow. vec is [right, down] and its length is the size of the push, so work it out: never pick it by eye. */
export function push(g, look, from, vec, o = {}) {
  const { color = look.steel, thick = 15, alpha: a = 1 } = o, L = Math.hypot(...vec); if (L < 2 || a <= 0) return;
  const d = unit(vec), n = perp(d), h = Math.min(thick * 1.7, L * 0.7), k = Math.min(1, L / (thick * 2)), T = (u, v) => add(add(from, d, u), n, v * k), q = [T(0, thick / 2), T(L - h, thick / 2), T(L - h, thick * 1.15), T(L, 0), T(L - h, -thick * 1.15), T(L - h, -thick / 2), T(0, -thick / 2)];
  g.with({ at: [thick * 0.22, thick * 0.3] }, () => g.poly(q, { fill: look.shadow, alpha: 0.22 * a })).poly(q, { fill: color, stroke: look.edge, width: 1.2, alpha: a });
}

// ---- Solid shapes ------------------------------------------------------------------------------------------------------------
// A craft is a list of skins. A skin is a surface S(u, v) -> [x, y, z] sampled on a grid, drawn with a smooth tone and one clean outline.
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Where a craft is and how it is turned. roll: right wing down. pitch: nose up. yaw: nose right. Degrees. pt() takes a point on the craft to space. */
export function pose(w, { at = [0, 0, 0], roll = 0, pitch = 0, yaw = 0, scale = 1 } = {}) {
  const turn = [["x", -roll], ["y", pitch], ["z", -yaw]], [X, Y, Z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((q) => turned(q, turn)), back = (d) => [dot3(d, X), dot3(d, Y), dot3(d, Z)];
  return { w, scale, at, eye: back(w.eye), dir: ([a, b, c]) => [a * X[0] + b * Y[0] + c * Z[0], a * X[1] + b * Y[1] + c * Z[1], a * X[2] + b * Y[2] + c * Z[2]], pt: ([a, b, c]) => [at[0] + scale * (a * X[0] + b * Y[0] + c * Z[0]), at[1] + scale * (a * X[1] + b * Y[1] + c * Z[1]), at[2] + scale * (a * X[2] + b * Y[2] + c * Z[2])] };
}
/** Light from the upper left in even steps, like printed tints. */
const tone = (w, n, color, gloss, steps = 30) => { const L = w.light, e = w.eye, h = unit3([L[0] + e[0], L[1] + e[1], L[2] + e[2]]); return shade(color, Math.round((lerp(-0.46, 0.2, clamp((dot3(n, L) + 0.35) / 1.35)) + gloss * Math.max(0, dot3(n, h)) ** 18) * steps) / steps); };
const KEPT = new Map(); // grids that never change, by name
/** Paint one skin now. { S, us, vs, color (or (u, v) => color), gloss, both (a thin sheet, seen from both sides), bent (it folds in front of itself), inside (cells with u up to this are the inside: painted first, no shine), marks: [{ uv: [[u, v]...], width, color, alpha }] } */
export function skin(g, look, Q, s) {
  const { w } = Q, us = Array.isArray(s.us) ? s.us : range(s.us + 1, (i) => i / s.us), vs = Array.isArray(s.vs) ? s.vs : range(s.vs + 1, (i) => i / s.vs);
  const key = s.key, grid = (key && KEPT.get(key)) ?? us.map((u) => vs.map((v) => s.S(u, v))); if (key) KEPT.set(key, grid);
  const P = grid.map((r) => r.map(Q.pt)), X = P.map((r) => r.map(w.p)), N = us.length * vs.length, mean = [0, 0, 0], see = g.env.view;
  let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9; for (const r of X) for (const p of r) { if (p[0] < bx0) bx0 = p[0]; if (p[0] > bx1) bx1 = p[0]; if (p[1] < by0) by0 = p[1]; if (p[1] > by1) by1 = p[1]; } if (see && (bx1 < see[0] || bx0 > see[2] || by1 < see[1] || by0 > see[3])) return;
  for (const r of P) for (const p of r) { mean[0] += p[0] / N; mean[1] += p[1] / N; mean[2] += p[2] / N; }
  const cells = [], eye = w.eye; let sum = 0;
  for (let i = 1; i < us.length; i++) for (let j = 1; j < vs.length; j++) {
    const a = P[i - 1][j - 1], b = P[i][j - 1], c = P[i][j], d = P[i - 1][j], n = cross3(less(c, a), less(d, b)), l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-7) continue;
    sum += n[0] * ((a[0] + c[0]) / 2 - mean[0]) + n[1] * ((a[1] + c[1]) / 2 - mean[1]) + n[2] * ((a[2] + c[2]) / 2 - mean[2]); n[0] /= l; n[1] /= l; n[2] /= l; cells.push({ i, j, n, f: dot3(n, eye) });
  }
  const out = sum >= 0 ? 1 : -1, sorted = s.both || s.bent, tones = new Map(), seen = [], all = [];
  for (const { i, j, n, f } of cells) {
    let k = out; if (f * out <= 0) { if (!s.both) continue; k = -out; }
    const q = [X[i - 1][j - 1], X[i][j - 1], X[i][j], X[i - 1][j]], c = tone(w, k > 0 ? n : [-n[0], -n[1], -n[2]], typeof s.color === "function" ? s.color((us[i] + us[i - 1]) / 2, (vs[j] + vs[j - 1]) / 2) : s.color, us[i] <= s.inside ? 0 : s.gloss ?? 0.18, s.steps ?? (s.both ? 160 : 30)); all.push(q);
    if (sorted) seen.push({ q, c, d: w.depth(P[i][j]) + w.depth(P[i - 1][j - 1]) + (us[i] <= s.inside ? 1e5 : 0) }); else tones.has(c) ? tones.get(c).push(q) : tones.set(c, [q]);
  }
  if (!all.length) return;
  if (s.edge !== null) g.poly(all, { stroke: look.edge, width: 2 * (s.width ?? 1.15), alpha: s.alpha });
  if (sorted) { seen.sort((a, b) => b.d - a.d); g.poly(all, { fill: seen[0].c, stroke: seen[0].c, width: 0.8, alpha: s.alpha }); for (const c of seen) g.poly(c.q, { fill: c.c, stroke: c.c, width: 0.8, alpha: s.alpha }); }
  else { const base = [...tones.entries()].reduce((a, b) => (b[1].length > a[1].length ? b : a))[0]; g.poly(all, { fill: base, stroke: base, width: 0.8, alpha: s.alpha }); for (const [c, q] of tones) if (c !== base) g.poly(q, { fill: c, stroke: c, width: 0.8, alpha: s.alpha }); }
  for (const m of s.marks ?? []) {
    const h = 1e-3, runs = []; let cur = [];
    for (const [u, v] of m.uv) { const p = Q.pt(s.S(u, v)), a = less(Q.pt(s.S(Math.min(1, u + h), v)), Q.pt(s.S(Math.max(0, u - h), v))), b = less(Q.pt(s.S(u, Math.min(1, v + h))), Q.pt(s.S(u, Math.max(0, v - h)))); if (s.both || dot3(cross3(a, b), w.eye) * out > 0) cur.push(w.p(p)); else if (cur.length) { runs.push(cur); cur = []; } }
    if (cur.length > 1) runs.push(cur); if (runs.length) g.line(runs.filter((r) => r.length > 1), { stroke: m.color ?? look.edge, width: m.width ?? 0.8, alpha: m.alpha ?? 0.6 });
  }
}
/** Paints parts from the back to the front. front(a, b, eye) says whether a covers b (1), b covers a (-1), or neither (0). */
export function stack(parts, front, eye) {
  const left = parts.filter(Boolean); while (left.length) { let i = left.findIndex((a) => !left.some((b) => a !== b && front(a.name, b.name, eye) > 0)); if (i < 0) i = 0; left.splice(i, 1)[0].draw(); }
}
const UP = section(0.13, 0.04, 61), THIN = section(0.1, 0, 61), pick = (L, v) => { const k = clamp(v) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(k)); return [lerp(L[i][0], L[i + 1][0], k - i), lerp(L[i][1], L[i + 1][1], k - i)]; };
const VS = range(27, (i) => i / 26), hingeV = (L, h) => [L.findIndex((p) => p[0] < h) / (L.length - 1), 1 - [...L].reverse().findIndex((p) => p[0] < h) / (L.length - 1)];
/** A wing, tailplane, fin, keel or rudder. o: { root, tip (chords), span, x (front edge at the root), sweep (how far back the tip's front edge sits), z, y0, rise (dihedral, degrees),
 *  side 1 or -1, to: draw it only this far out, 0 to 1 (a cut wing), up: true for a fin (span goes along z), hinge: [u0, u1, chord fraction], turn (degrees, back edge down or right), flat (no camber), color, move (color of the hinged part) } */
export function wing(look, o) {
  const { root, tip, span, x = 0, sweep = 0, z = 0, y0 = 0, rise = 0, side = 1, up = false, hinge, turn: de = 0, flat = up, thick = 1, twist = 0, round = 0.1, to = 1 } = o, L = flat ? THIN : UP, ri = Math.tan(rad(rise)), [hv0, hv1] = hinge ? hingeV(L, hinge[2]) : [];
  const hz = hinge ? (pick(L, hv0)[1] + pick(L, hv1)[1]) / 2 : 0, cd = Math.cos(rad(de)), sd = Math.sin(rad(de)), hinged = (u, px) => hinge && u >= hinge[0] - 1e-9 && u <= hinge[1] + 1e-9 && px > hinge[2] - 1e-6;
  const S = (u, v) => {
    const c = lerp(root, tip, u), k = u > 1 - round ? Math.sqrt(Math.max(0, 1 - ((u - 1 + round) / round) ** 2)) : 1, cc = c * lerp(0.34, 1, k); let [px, pz] = pick(L, v); pz *= thick * (k ** 0.7);
    if (hinged(u, px)) { const dx = px - hinge[2], dz = pz - hz; px = hinge[2] + dx * cd + dz * sd; pz = hz - dx * sd + dz * cd; }
    const X = x + sweep * u + (c - cc) * 0.42 + px * cc, h = pz * cc - twist * u * (px - 0.3) * cc; return up ? [X, y0 * side - h, z + u * span] : [X, side * (y0 + u * span), z + ri * u * span + h];
  };
  const E = 0.004, us = [...range(9, (i) => (i / 8) * (1 - round)), ...range(6, (i) => 1 - round + round * Math.sin(((i + 1) / 6) * Math.PI / 2)), ...(hinge ? [hinge[0] - E, hinge[0], hinge[1], hinge[1] + E] : []), ...(to < 1 ? [to] : [])].filter((u) => u >= 0 && u <= to).sort((a, b) => a - b), vs = [...VS, ...(hinge ? [hv0, hv1] : [])].sort((a, b) => a - b);
  const color = (u, v) => (hinge && u > hinge[0] && u < hinge[1] && (v < hv0 || v > hv1) ? o.move ?? look.cream : typeof o.color === "function" ? o.color(u, v) : o.color ?? look.dope), marks = [];
  for (const u of o.ribs ?? []) if (u < to) marks.push({ uv: range(41, (i) => [u, i / 40]), width: 0.7, alpha: 0.3 });
  if (hinge && hinge[0] < to) marks.push(...[hv0, hv1].map((v) => ({ uv: range(20, (i) => [lerp(hinge[0], Math.min(to, hinge[1]), i / 19), v]), width: 1, alpha: 0.95 })), ...[hinge[0] + 0.002, hinge[1] - 0.002].filter((u) => u < to).flatMap((u) => [range(12, (i) => [u, (hv0 * i) / 11]), range(12, (i) => [u, lerp(hv1, 1, i / 11)])].map((uv) => ({ uv, width: 1, alpha: 0.95 }))));
  return { S, us, vs, color, marks, key: de ? null : ["wing", root, tip, span, x, z, y0, side, up, to].join(), bent: !!de, gloss: o.gloss ?? 0.15 };
}
/** A body of oval rings along x. rings: [[x, half width, top, bottom], ...]. */
export function hull(look, rings, o = {}) {
  const n = rings.length - 1, at = (u) => { const k = clamp(u) * n, i = Math.min(n - 1, Math.floor(k)), f = k - i, a = rings[Math.max(0, i - 1)], b = rings[i], c = rings[i + 1], d = rings[Math.min(n, i + 2)]; return b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f ** 3)); }, p = o.square ?? 0.86;
  const S = (u, v) => { const [x, hw, t, b] = at(u), a = v * TAU, c = Math.cos(a), s = Math.sin(a), m = (t + b) / 2, h = (t - b) / 2; return [x, Math.max(0, hw) * Math.sign(c) * Math.abs(c) ** p, m + Math.max(0, h) * Math.sign(s) * Math.abs(s) ** p]; };
  return { S, at, us: o.nu ?? Math.max(18, n * 3), vs: o.nv ?? 26, key: o.key, color: o.color ?? look.cream, gloss: o.gloss ?? 0.25, marks: o.marks ?? [], both: o.both };
}
/** A turned body around the x axis. rings: [[x, radius], ...], straight between them. */
export const round = (rings, color, o = {}) => ({ S: (u, v) => { const k = clamp(u) * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(k)), f = k - i, r = lerp(rings[i][1], rings[i + 1][1], f), a = v * TAU; return [lerp(rings[i][0], rings[i + 1][0], f), (o.y ?? 0) + r * Math.cos(a), (o.z ?? 0) + r * Math.sin(a)]; }, us: range(rings.length, (i) => i / (rings.length - 1)), vs: 26, color, gloss: 0.4, ...o });
/** One propeller or rotor blade, pointing along z before it is turned about x by `spin` degrees. r0 to r, chord c at its widest, pitch: how far it would screw forward in one turn. */
export function blade(look, { r0 = 5, r = 44, c = 8, pitch: pi = 60, spin = 0, color = look.wood, tipColor = look.dope, thick = 1, x = 0 } = {}) {
  const a = rad(spin), ca = Math.cos(a), sa = Math.sin(a), wide = (u) => c * (0.45 + 0.55 * Math.sin(Math.PI * clamp(u * 0.86 + 0.12))) * (u > 0.9 ? Math.sqrt(Math.max(0, 1 - ((u - 0.9) / 0.1) ** 2)) * 0.8 + 0.2 : 1);
  const S = (u, v) => { const R = lerp(r0, r, u), f = Math.atan2(pi, TAU * R), k = wide(u), [px, pz] = pick(UP, v), q = (px - 0.35) * k, h = pz * k * lerp(2.4, 0.9, Math.sqrt(u)) * thick, X = q * Math.sin(f) - h * Math.cos(f), Y = q * Math.cos(f) + h * Math.sin(f); return [x + X, R * sa - Y * ca, Y * sa + R * ca]; }; // seen from behind it turns clockwise, as most airplane propellers do
  return { S, us: [...range(11, (i) => (i / 10) * 0.86), 0.872, 0.9, 0.925, 0.95, 0.97, 0.985, 0.995, 1], vs: range(19, (i) => i / 18), color: (u) => (u > 0.87 ? tipColor : color), gloss: 0.45, marks: color === look.wood ? [0.16, 0.24, 0.32, 0.68, 0.78].map((v) => ({ uv: range(20, (i) => [i / 23, v]), width: 0.7, alpha: 0.45 })) : [] };
}

// ---- Things that fly and sail ------------------------------------------------------------------------------------------------
const PLANE = {
  body: [[-60, 23.5, 24, -25], [-28, 24, 26, -28], [20, 22, 26, -26], [70, 16.5, 22, -20], [120, 10.5, 18, -12], [165, 6, 14.5, -4], [200, 2, 12, 3], [207, 0.1, 8.5, 6]],
  wing: { root: 68, tip: 42, span: 180, y0: 18, x: -24, sweep: 12, z: -13, rise: 5, hinge: [0.5, 0.92, 0.75], ribs: range(12, (i) => 0.08 + i * 0.075) },
  tail: { root: 44, tip: 27, span: 70, y0: 2, x: 154, sweep: 12, z: 10, hinge: [0.06, 0.95, 0.58], ribs: [0.25, 0.5, 0.75] }, fin: { root: 52, tip: 26, span: 56, x: 150, sweep: 26, z: 11, hinge: [0.02, 0.95, 0.56], ribs: [0.33, 0.66], round: 0.16 },
  glass: [-30, 58, 12, 25, 18],
};
const GLIDER = {
  body: [[-80, 0.4, -2, -4], [-68, 8, 6, -11], [-44, 12, 13, -15], [-10, 12.5, 16.5, -15], [30, 9.5, 13, -10], [80, 5, 8.5, -4], [140, 3.4, 7, -1], [192, 2.4, 6.5, 0.5], [199, 0.1, 4, 3]],
  wing: { root: 37, tip: 14, span: 290, y0: 9, x: -14, sweep: 8, z: 11, rise: 3, hinge: [0.6, 0.94, 0.74], round: 0.05, ribs: [] }, high: true,
  tail: { root: 25, tip: 15, span: 52, y0: 0, x: 172, sweep: 6, z: 54, hinge: [0.04, 0.95, 0.62], ribs: [] }, fin: { root: 38, tip: 26, span: 49, x: 158, sweep: 12, z: 5, hinge: [0.02, 0.98, 0.62], ribs: [], round: 0.03 },
  glass: [-66, -8, 10, 9, 11],
};
const sideOf = (n) => (/R$/.test(n) ? 1 : /L$/.test(n) ? -1 : 0), ALONG = { hub: -3, blade: -3, disc: -3, cowl: -2, wing: 0, gear: 0, glass: 0.3, fin: 2, tail: 2 }, kind = (n) => n.replace(/[LR]$|\d+$/, "");
const covers = (high) => (a, b, e) => {
  const A = kind(a), B = kind(b); if (B === "body") return A === "body" ? 0 : A === "gear" ? -e[2] : A === "glass" ? e[2] + 0.4 : A === "fin" ? e[2] : A === "tail" && high ? e[2] : sideOf(a) ? sideOf(a) * e[1] : -e[0]; if (A === "body") return -covers(high)(b, a, e);
  if (A === B) return (sideOf(a) - sideOf(b)) * e[1]; if (ALONG[A] !== ALONG[B] && A !== "glass" && B !== "glass") return (ALONG[A] - ALONG[B]) * e[0];
  if (A === "gear" || B === "gear") return (A === "gear" ? -1 : 1) * e[2]; if (A === "hub" || B === "hub") return (A === "hub" ? -1 : 1) * e[0]; if (A === "tail" || B === "tail") return high ? (A === "tail" ? 1 : -1) * e[2] : (sideOf(a) - sideOf(b)) * e[1];
  return (sideOf(a) - sideOf(b)) * e[1];
};
function craft(w, look, spec, st) {
  const { at = [0, 0, 0], aileron = 0, elevator = 0, rudder = 0, prop, spin = 20, blur = 0, gear = spec === PLANE, cut = 1, cutTail = 1, only, alpha: A = 1 } = st, Q = pose(w, st), plane = spec === PLANE, paint = plane ? look.dope : look.cream, move = plane ? look.cream : look.dope, stripe = plane ? look.steel : look.dope;
  return w.paint(at, (g = w.g) => w.g.with({ alpha: A }, () => {
    const G = w.g, one = (name, ...list) => ({ name, draw: () => list.forEach((s) => skin(G, look, Q, s)) }), [gx0, gx1, gw, gz, gh] = spec.glass, bodyVs = [...range(25, (i) => i / 24), ...(plane ? [0.035, 0.465, 0.535, 0.965] : [])].sort((a, b) => a - b);
    const body = hull(look, spec.body, { nu: 22, key: "body" + plane }), dome = { S: (u, v) => { const k = Math.sin(Math.PI * clamp(u) ** 0.8) ** 0.62; return [lerp(gx0, gx1, u), -gw * Math.cos(Math.PI * v) * k, gz - 5 + (gh + 5) * Math.sin(Math.PI * v) * k]; }, us: 20, vs: 20, steps: 90, color: mix(look.haze, look.cream, 0.3), gloss: 0.9, marks: [...[0.3, 0.52, 0.74].map((u) => ({ uv: range(15, (i) => [u, i / 14]), width: 1.6, color: look.steel, alpha: 1 })), { uv: range(25, (i) => [i / 24, 0.5]), width: plane ? 1.6 : 0.01, color: look.steel, alpha: 1 }] };
    const parts = [
      one("body", { ...body, vs: bodyVs, color: (u, v) => (plane && (v < 0.036 || v > 0.964 || (v > 0.464 && v < 0.536)) ? stripe : look.cream), marks: plane ? [0.34, 0.5, 0.66, 0.82].map((u) => ({ uv: range(41, (i) => [u, i / 40]), width: 0.7, alpha: 0.35 })) : [] }), one("glass", dome),
      ...[-1, 1].flatMap((sd) => [
        one("wing" + (sd < 0 ? "L" : "R"), wing(look, { ...spec.wing, side: sd, to: sd < 0 ? cut : 1, turn: aileron * sd, color: plane ? paint : (u) => (u > 0.9 ? look.dope : look.cream), move })), one("tail" + (sd < 0 ? "L" : "R"), wing(look, { ...spec.tail, side: sd, to: sd < 0 ? cutTail : 1, turn: elevator, flat: true, color: paint, move })),
        gear && plane && one("gear" + (sd < 0 ? "L" : "R"), wing(look, { up: true, root: 16, tip: 11, span: -34, x: -14, z: -14, y0: 47, side: sd, round: 0.01, color: look.steel }), ...[[[[-27, 0.2, -61, -63], [-22, 4, -57, -68], [-11, 4.6, -55, -72.5], [0, 4, -57, -68], [5, 0.2, -61, -63]], look.edge], [[[-32, 0.4, -54, -55], [-24, 6, -46, -61], [-8, 8, -42, -64], [12, 5.6, -46, -60], [34, 0.5, -53, -54]], look.cream]].map(([r, c]) => { const h = hull(look, r, { nv: 18, color: c }); return { ...h, S: (u, v) => { const p = h.S(u, v); return [p[0], p[1] + 47 * sd, p[2]]; } }; })),
      ]),
      one("fin", wing(look, { ...spec.fin, up: true, turn: rudder, color: paint, move })),
    ];
    if (plane) {
      const X = -108, B = [0, 180];
      parts.push(one("cowl", round([[-90, 0], [-94, 15], [-98, 21], [-97, 26], [-90, 29.5], [-68, 30.5], [-55, 28], [-54, 23]], (u) => (u < 0.16 ? look.edge : look.steel), { marks: [{ uv: range(41, (i) => [0.715, i / 40]), width: 0.8, alpha: 0.6 }], vs: 40, bent: true, inside: 0.29 })), one("hub", round([[-120, 0.1], [-118, 4], [-112, 7.6], [-102, 9], [-98, 9]], look.dope)));
      if (blur < 1) B.forEach((b, i) => parts.push({ name: "blade" + i, draw: () => skin(G, look, Q, { ...blade(look, { r0: 5, r: 50, c: 10, pitch: 90, spin: (prop ?? spin) + b, x: X }), alpha: 1 - blur }) }));
      if (blur > 0) parts.push({ name: "disc", draw: () => { const c = (r) => range(61, (i) => w.p(Q.pt([X, r * Math.cos((i / 60) * TAU), r * Math.sin((i / 60) * TAU)]))); G.poly(c(50), { fill: look.cream, alpha: 0.34 * blur, stroke: look.edge, width: 0.8 }).line([c(47), c(43)], { stroke: look.dope, width: 2, alpha: 0.7 * blur }); for (const k of [0, 0.5]) G.poly([w.p(Q.pt([X, 0, 0])), ...range(9, (i) => { const a = rad(prop ?? spin) + (k + (i / 8) * 0.09) * TAU; return w.p(Q.pt([X, 49 * Math.sin(a), 49 * Math.cos(a)])); })], { fill: look.wood, alpha: 0.4 * blur }); } });
    }
    stack(only ? parts.filter((p) => p && only(kind(p.name))) : parts, covers(spec.high), Q.eye);
  }));
}
/** The field's airplane: yellow cloth wings, cream moving parts. 300 long, 400 across, nose toward -x, balanced on `at`.
 *  { at, roll (right wing down), pitch (nose up), yaw (nose right), scale, aileron (right one down), elevator (back edge down), rudder (back edge right), prop (turn of the propeller), blur (0 to 1), gear, alpha }, all in degrees.
 *  cut and cutTail (0 to 1) saw the left wing or tailplane off that far out: put a slice() there, at cutAt(). only: (name) => true picks parts to draw: body, glass, wing, tail, fin, gear, cowl, hub, blade, disc. */
export const airplane = (w, look, st = {}) => craft(w, look, PLANE, st);
/** The field's glider: 280 long, 600 across. Same controls as the airplane; its moving parts are yellow. */
export const glider = (w, look, st = {}) => craft(w, look, GLIDER, st);
/** The size of a craft, if you need to hang air or arrows on it. wing.x, wing.root and so on are in craft units. */
export const SIZE = { plane: PLANE, glider: GLIDER };

/** The section of a craft's left wing (or "tail"), `u` of the way out. Q is its pose(): { at (the point the wing turns about, in space), chord }. Give both to flow() and draw its slice in w.decal(at, [1, 0, 0], [0, 0, -1], ...). */
export const cutAt = (Q, u, part = "wing", spec = PLANE) => { const o = spec[part], c = lerp(o.root, o.tip, u); return { at: Q.pt([o.x + o.sweep * u + 0.3 * c, -(o.y0 + u * o.span), o.z + Math.tan(rad(o.rise ?? 0)) * u * o.span + (part === "wing" ? 0.02 * c : 0)]), chord: c * Q.scale }; };

/** A propeller (or a rotor: more blades, longer, thinner) turning about the x axis. { at, r, c (blade width), blades, pitch, spin, roll, pitchUp, yaw, scale, blur, hub, color } */
export function propeller(w, look, o = {}) {
  const { at = [0, 0, 0], r = 160, c = 34, blades = 2, pitch = 300, spin = 0, blur = 0, hub = true, color = look.wood, k = r / 160 } = o, Q = pose(w, { at, roll: 0, pitch: o.pitchUp ?? 0, yaw: o.yaw ?? 0, scale: o.scale ?? 1 });
  return w.paint(at, () => {
    const G = w.g, parts = range(blades, (i) => { const a = spin + (360 * i) / blades; return { z: Math.cos(rad(a)) * Q.eye[2] + Math.sin(rad(a)) * Q.eye[1], draw: () => skin(G, look, Q, { ...blade(look, { r0: 19 * k, r, c, pitch, spin: a, color }), alpha: 1 - blur * 0.7 }) }; }).sort((a, b) => a.z - b.z);
    if (blur) { const c = (q) => range(73, (i) => w.p(Q.pt([0, q * Math.cos((i / 72) * TAU), q * Math.sin((i / 72) * TAU)]))); G.poly(c(r), { fill: look.cream, alpha: 0.3 * blur, stroke: look.edge, width: 0.8 }); }
    parts.filter((p) => p.z < 0).forEach((p) => p.draw());
    if (hub) skin(G, look, Q, round([[-46, 0.1], [-45, 5], [-42, 10], [-36, 15.5], [-28, 19.5], [-18, 22], [14, 23], [16, 20], [17, 0.1]].map(([x, y]) => [x * k, y * k]), o.hubColor ?? look.steel, { marks: [{ uv: range(41, (i) => [0.63, i / 40]), width: 0.9 }] }));
    parts.filter((p) => p.z >= 0).forEach((p) => p.draw());
  });
}

// The boat: 320 long, with its bow toward -x and the water at z = 0.
const HULL = [[-174, 0.6, 37, 30], [-150, 10, 34, 3], [-105, 28, 30, -11], [-45, 43, 27, -18], [15, 48, 25, -19], [75, 44, 25, -14], [122, 36, 26, -5], [152, 30, 27, 5]], MAST = [-36, 26, 424];
const shell = (u, v) => { const n = HULL.length - 1, k = clamp(u) * n, i = Math.min(n - 1, Math.floor(k)), f = k - i, r = [0, 1, 2, 3].map((j) => { const q = (m) => HULL[clamp(m, 0, n)][j]; return 0.5 * (2 * q(i) + (q(i + 1) - q(i - 1)) * f + (2 * q(i - 1) - 5 * q(i) + 4 * q(i + 1) - q(i + 2)) * f * f + (3 * q(i) - q(i - 1) - 3 * q(i + 1) + q(i + 2)) * f ** 3); }); const s = v < 0.5 ? -1 : 1, d = Math.abs(v - 0.5) * 2, [x, hw, t, b] = r, wl = Math.max(b, 0), z = d > 0.5 ? lerp(wl, t, (d - 0.5) * 2) : lerp(b, wl, d * 2), q = clamp((z - b) / (t - b || 1)); return [x, s * Math.max(0, hw) * (1 - (1 - q) ** 2.4) ** 0.62, z]; };
/** A cruising sailboat. { at, heading (yaw), heel (right side down), trim, scale, sheet (boom out to the right, degrees; negative is left), belly (depth of the sails, 0.1), jib, rudder (back edge right),
 *  wind (which way the air blows, for the flag at the top: 0 is toward +x, 90 toward +y),
 *  show: "all", "below" (keel and hull, draw it before the water) or "above" (everything over the water, draw it after) } */
export function boat(w, look, st = {}) {
  const { at = [0, 0, 0], heading = 0, heel = 0, trim = 0, scale = 1, sheet: out = 16, belly = 0.11, jib = true, rudder = 0, wind = 0, show = "all", alpha: A = 1 } = st, Q = pose(w, { at, roll: heel, pitch: trim, yaw: heading, scale }), sg = Math.tanh(out / 5);
  const cloth = (luff, chord, twist, bow = 1) => (u, v) => { const a = rad(out * bow + sg * twist * u), l = luff(u), c = chord(u), h = belly * c * sg * 4.4 * (v ** 0.8) * (1 - v), x = c * v; return [l[0] + x * Math.cos(a) - h * Math.sin(a), l[1] + x * Math.sin(a) + h * Math.cos(a), l[2]]; };
  const seams = (list) => list.map((u) => ({ uv: range(21, (i) => [u, i / 20]), width: 0.8, alpha: 0.32 }));
  return w.paint(at, () => w.g.with({ alpha: A }, () => {
    const G = w.g, e = Q.eye, P = (p) => w.p(Q.pt(p)), one = (name, ...l) => ({ name, draw: () => l.forEach((s) => (typeof s === "function" ? s() : skin(G, look, Q, s))) }), low = show !== "above", high = show !== "below";
    const deck = () => { if (e[2] <= 0) return; const rim = [...range(31, (i) => shell(i / 30, 0)), ...range(31, (i) => shell(1 - i / 30, 1))].map(P), well = [[52, -21], [128, -19], [128, 19], [52, 21]].map(([x, y]) => P([x, y, 26])), in1 = [[52, -21], [128, -19], [128, 19], [52, 21]].map(([x, y]) => P([x * 0.985 + 1, y * 0.86, 12])); G.poly(rim, { fill: w.tone(Q.dir([0, 0, 1]), look.wood), stroke: look.edge, width: 1.3 }); G.with({ clip: rim }, () => G.line(range(17, (i) => [P([-174, (i - 8) * 5.6, 27]), P([152, (i - 8) * 5.6, 26])]), { stroke: look.edge, width: 0.7, alpha: 0.4 })); G.poly(well, { fill: shade(look.wood, -0.42), stroke: look.edge, width: 1 }); G.with({ clip: well }, () => G.poly(in1, { fill: shade(look.wood, -0.18), stroke: look.edge, width: 0.8 })); G.line([...rim, rim[0]], { stroke: look.edge, width: 1.2 }); };
    const stern = () => { if (e[0] > 0) { const q = range(31, (i) => P(shell(1, i / 30))); G.poly(q, { fill: w.tone(Q.dir([1, 0, 0]), look.cream), stroke: look.edge, width: 1.2 }); } };
    const cabin = hull(look, [[-78, 9, 27, 24], [-70, 17, 36, 22], [-30, 25, 42, 22], [20, 26, 42, 22], [44, 25, 41, 22], [48, 24, 38, 22]], { square: 0.42, nv: 28, nu: 20 }), mast = () => { const a = P([MAST[0], 0, MAST[1]]), b = P([MAST[0], 0, MAST[2]]); G.line([a, b], { stroke: look.edge, thick: 5.4 * scale + 2.2 * G.px, cap: "butt" }).line([a, b], { stroke: shade(look.steel, 0.45), thick: 5.4 * scale, cap: "butt" }); };
    const flag = () => { const m = Q.pt([MAST[0], 0, MAST[2]]), a = rad(wind), F = (d, z) => w.p([m[0] + d * Math.cos(a) * scale, m[1] + d * Math.sin(a) * scale, m[2] + z * scale]); G.line([F(0, -2), F(0, 34)], { stroke: look.edge, width: 1.6 }).poly([F(0, 33), F(30, 28), F(62, 20), F(30, 14), F(0, 9)], { fill: look.dope, stroke: look.edge, width: 1 }); };
    const boomEnd = (k) => { const a = rad(out); return P([MAST[0] + 172 * k * Math.cos(a), 172 * k * Math.sin(a), 56]); }, boom = () => G.line([boomEnd(0), boomEnd(1)], { stroke: look.edge, thick: 5 * scale + 2 * G.px }).line([boomEnd(0), boomEnd(1)], { stroke: shade(look.steel, 0.45), thick: 5 * scale });
    const parts = [
      low && one("keel", wing(look, { up: true, root: 82, tip: 58, span: -84, x: -34, sweep: 22, z: -14, round: 0.02, color: look.dope, thick: 1.2 })), low && one("bulb", (() => { const h = hull(look, [[-46, 0.4, -98, -99], [-34, 7, -91, -107], [-6, 10.5, -88, -110], [30, 8, -90, -107], [62, 0.5, -98, -99]], { nv: 18 }); return { ...h, color: shade(look.steel, -0.2), gloss: 0.5 }; })()),
      low && one("rudder", wing(look, { up: true, root: 32, tip: 22, span: -70, x: 112, sweep: 8, z: 2, hinge: [0, 1, 0.24], turn: rudder, move: look.cream, color: look.dope, round: 0.04 })),
      one("hull", { S: shell, us: 30, vs: [0, 0.03, 0.09, 0.17, 0.25, 0.32, 0.4, 0.5, 0.6, 0.68, 0.75, 0.83, 0.91, 0.97, 1], key: "hull", color: (u, v) => { const d = Math.abs(v - 0.5) * 2; return d < 0.5 ? look.steel : d > 0.94 ? look.dope : look.cream; }, gloss: 0.3 }, stern, high ? deck : () => {}), high && one("cabin", { ...cabin, color: look.cream, marks: [-1, 1].flatMap((sd) => [0.42, 0.56, 0.7].map((u) => ({ uv: range(7, (i) => [u + i * 0.012, sd > 0 ? 0.045 : 0.455]), width: 4.5 * scale / G.px * 0.55, color: look.steel, alpha: 1 }))) }),
      high && one("main", { S: cloth((u) => [MAST[0] + 3, 0, lerp(62, 412, u)], (u) => 160 * (1 - u) ** 0.86 + 7, 9), us: 16, vs: 9, both: true, color: look.cream, gloss: 0.1, marks: seams([0.16, 0.32, 0.48, 0.64, 0.8]) }, boom), high && one("mast", mast),
      high && jib && one("jib", { S: cloth((u) => [lerp(-164, MAST[0], u), 0, lerp(40, 352, u)], (u) => 136 * (1 - u) ** 0.94 + 2, 6, 0.95), us: 14, vs: 8, both: true, color: shade(look.cream, 0.25), gloss: 0.1, marks: seams([0.22, 0.45, 0.68]) }),
    ], Z = { keel: -1, rudder: -1, bulb: -2, hull: 0, cabin: 1, mast: 2, main: 2, jib: 2 }, X = { jib: 0, mast: 1, main: 2, keel: 1, rudder: 2, bulb: 1 };
    const all = () => { if (high) G.line([[P([-170, 0, 37]), P([MAST[0], 0, 360])], [P([MAST[0], 0, 420]), P([150, 0, 28])]], { stroke: look.edge, width: 0.8, alpha: 0.7 }); stack(parts, (a, b, q) => (Z[a] !== Z[b] ? (Z[a] - Z[b]) * (q[2] + (Math.max(Z[a], Z[b]) > 0 ? 0.35 : 0)) : (X[a] - X[b]) * q[0]), e); if (high) flag(); };
    if (show !== "above") return all();
    const line = waterline(w, st); if (!line.length) return all();
    G.with({ clip: [[line[0][0] - 9e3, line[0][1]], ...line, [line.at(-1)[0] + 9e3, line.at(-1)[1]], [line.at(-1)[0] + 9e3, line[0][1] - 9e3], [line[0][0] - 9e3, line[0][1] - 9e3]] }, all); G.line(line, { stroke: look.cream, thick: 4 * scale, alpha: 0.9 });
  }));
}
/** The front and back edges of the sails at a height, in the boat's own frame, and how far they reach. The two sails work as one wing. */
export function sailAt(st = {}, z = 170) {
  const { sheet: out = 16, jib = true } = st, sg = Math.tanh(out / 5), u = clamp((z - 62) / 350), v = clamp((z - 40) / 312), a = rad(out + sg * 9 * u), c = 160 * (1 - u) ** 0.86 + 7;
  return { luff: jib && z < 352 ? [lerp(-164, MAST[0], v), 0, z] : [MAST[0], 0, z], leech: [MAST[0] + 3 + c * Math.cos(a), c * Math.sin(a), z] };
}
/** Where the water meets the near side of the boat, as page points from left to right. Takes the same state as boat(). */
export function waterline(w, st = {}) {
  const Q = pose(w, { at: st.at, roll: st.heel ?? 0, pitch: st.trim ?? 0, yaw: st.heading ?? 0, scale: st.scale ?? 1 }), z0 = (st.at ?? [0, 0, 0])[2], pts = [];
  for (const sd of [0, 1]) for (let i = 0; i <= 40; i++) { let a = Q.pt(shell(i / 40, sd)); for (let j = 1; j <= 16; j++) { const b = Q.pt(shell(i / 40, lerp(sd, 0.5, j / 16))); if (a[2] > z0 && b[2] <= z0) { const u = (a[2] - z0) / (a[2] - b[2]); pts.push(w.p([0, 1, 2].map((k) => lerp(a[k], b[k], u)))); break; } a = b; } }
  if (pts.length < 3) return []; const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), n = 28, low = Array(n + 1).fill(null);
  for (const p of pts) { const i = Math.round(((p[0] - x0) / (x1 - x0 || 1)) * n); if (!low[i] || p[1] > low[i][1]) low[i] = p; }
  const hullLine = []; for (const p of low.filter(Boolean)) { while (hullLine.length > 1) { const [a, b] = hullLine.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) hullLine.pop(); else break; } hullLine.push(p); }
  return hullLine;
}

// ---- Country ------------------------------------------------------------------------------------------------------------------
/** Wind over a hill, solved exactly: the hill is a shape the wind flows around without its paths ever crossing. h is its height, wide the distance from the crest to where it is half as high (at least 0.9 h).
 *  at is the plain right under the crest, on the page. top(x): the ground. z(x, up): height above the plain, at x, of the air that came in `up` above the plain.
 *  rise(x, up): how fast that air climbs there, as a fraction of the wind. bands({ x0, x1, low, w }): six stripes over the ground, thinnest over the crest, where the wind is fastest. */
export function ridge({ at = [0, 0], h = 300, wide = 340 } = {}) {
  const a = Math.max(1, -h + Math.sqrt(0.25 * h * h + wide * wide)), m = h * (a + h), q = (x, up) => { let lo = up, hi = up + h + 1; for (let i = 0; i < 34; i++) { const c = (lo + hi) / 2; c - (m * (a + c)) / (x * x + (a + c) ** 2) < up ? (lo = c) : (hi = c); } return (lo + hi) / 2; };
  const z = (x, up) => q(x - at[0], up), top = (x) => at[1] - z(x, 0), rise = (x, up) => { const X = x - at[0], c = a + q(X, up); return (-2 * m * X * c) / (X * X + c * c) ** 2; };
  const bands = ({ x0 = at[0] - 2 * wide, x1 = at[0] + 2 * wide, low = 14, w = 26, n = 90 } = {}) => { const e = range(7, (j) => range(n + 1, (i) => { const x = lerp(x0, x1, i / n); return [x, at[1] - z(x, low + (6 - j) * w)]; })); return range(6, (i) => { const c = e[i].map((p, k) => [p[0], (p[1] + e[i + 1][k][1]) / 2]), T = [0]; for (let k = 1; k < c.length; k++) T.push(T[k - 1] + (dist(c[k], c[k - 1]) * (e[i + 1][k][1] - e[i][k][1])) / w); return { a: e[i], b: e[i + 1], c, T }; }); };
  return { at, h, wide, top, z, rise, bands };
}
/** Land cut to a printed shape: fields in bands under a surface line. line is the surface, left to right; deep is how far down the page it goes. o: { bands (how many), color, seed, step (thickness of the first band) } */
export function land(g, look, line, deep, o = {}) {
  const { bands = 5, color = look.grass, seed = 1, step = 26, alpha: A = 1 } = o, x0 = line[0][0], x1 = line.at(-1)[0], tints = [mix(color, look.dope, 0.34), color, shade(color, -0.13), ...[0.18, 0.32, 0.44, 0.53, 0.6, 0.66].map((k, i) => mix(shade(color, -0.2 - i * 0.045), look.steel, k))];
  const under = (k) => line.map(([x, y]) => [x, y + step * k ** 1.55 * (1 + 0.3 * Math.sin(x * 0.0042 + k * 1.9 + seed) + 0.16 * Math.sin(x * 0.0117 + k * 3.1 + seed * 2))]);
  g.with({ alpha: A }, () => { for (let k = 0; k < bands; k++) { const l = k ? under(k) : line; g.poly([...l, [x1, deep], [x0, deep]], { fill: tints[Math.min(k, tints.length - 1)] }).line([0.25, 0.5, 0.75].map((f) => { const m = under(k + 1); return l.map((p, i) => [p[0], lerp(p[1], Math.max(p[1], m[i][1]), f)]); }), { stroke: look.edge, width: 0.5, alpha: k ? 0.2 : 0 }).line(l, { stroke: look.edge, width: k ? 0.6 : 1.3, alpha: k ? 0.35 : 0.9 }); } });
}
/** A tree, `at` the foot of its trunk. kind 0 is tall and narrow, 1 is round. lean pushes the top to the right, for wind. */
export function tree(g, look, at, h = 60, { kind = 0, lean = 0, tint = 0 } = {}) {
  const w = h * (kind ? 0.36 : 0.17), y0 = -h * (kind ? 0.3 : 0.12), c = shade(mix(look.grass, look.steel, 0.5 + tint * 0.2), -0.12 + tint * 0.12), P = (x, y) => [at[0] + x + lean * h * (-y / h) ** 1.6 * 0.35, at[1] + y];
  const crown = (k0, k1) => range(25, (i) => { const u = i / 24, a = Math.PI * u, q = kind ? Math.sin(a) ** 0.72 : Math.sin(a ** 1 * 1) ** 0.8 * (1.25 - u * 0.62); return [k1 * w * q, lerp(y0, -h, kind ? (1 - Math.cos(a)) / 2 : u)]; }), L = crown(0, -1).map((p) => P(...p)), R = crown(0, 1).map((p) => P(...p)), M = crown(0, 0.22).map((p) => P(...p));
  g.line([P(0, 0), P(0, y0 * 1.6)], { stroke: look.edge, thick: h * 0.05 + 1.4 * g.px, cap: "butt" }).line([P(0, 0), P(0, y0 * 1.6)], { stroke: look.wood, thick: h * 0.05, cap: "butt" });
  g.poly([...L, ...[...R].reverse()], { fill: c, stroke: look.edge, width: 1.1 }).poly([...M, ...[...R].reverse()], { fill: shade(c, -0.22) });
}
/** A fair-weather cloud with a flat base. at is the middle of the base, w its width. alpha fades it into the sky. */
export function cloud(g, look, at, w = 300, { seed = 1, alpha: A = 1 } = {}) {
  const n = 6, balls = range(n, (i) => { const u = (i + 0.5) / n, up = Math.sin(Math.PI * u) ** 0.9, r = w * (0.075 + 0.07 * up + 0.03 * hash(seed * 7 + i)); return [at[0] + (u - 0.5) * w * 0.86, at[1] - r * 0.55 - up * w * (0.02 + 0.06 * hash(seed + i * 3)), r]; }), base = at[1];
  const puff = (dx, dy) => [...balls.map(([x, y, r]) => range(44, (i) => { const p = polar(r, (i / 44) * TAU, [x + dx, y + dy]); return [p[0], Math.min(p[1], base + dy)]; })), [[balls[0][0] + dx, balls[0][1] + dy], [balls[n - 1][0] + dx, balls[n - 1][1] + dy], [balls[n - 1][0] + dx, base + dy], [balls[0][0] + dx, base + dy]]], rings = puff(0, 0);
  if (A <= 0.003) return; const f = (c) => mix(look.ground, c, A);
  g.poly(rings, { stroke: f(mix(look.steel, look.haze, 0.45)), width: 2.4 }).poly(rings, { fill: f(mix(look.cream, look.haze, 0.42)) }); g.with({ clip: rings }, () => g.poly(puff(-w * 0.018, -w * 0.034), { fill: f(look.cream) }));
}
/** Water with a boat in it. w is a space, at a point on the surface (the boat's `at`). behind: how far the surface goes back. front: how far it comes toward you before it is cut open;
 *  bring it down to 90 and the reader sees the keel through the cut face. x0, x1: left and right edges, from `at`. under: a function that draws what is in the water (the boat with show "below", water stripes).
 *  Draw boat({ show: "above" }) afterward. Nothing is sorted: this paints now. */
export function water(w, look, o = {}) {
  const { at = [0, 0, 0], behind = 900, front = 900, x0 = -900, x1 = 900, deep = 700, t = 0, under, alpha: A = 1, veil = 0.5 } = o, g = w.g, top = w.p(at), k = w.p([at[0], at[1], at[2] + 1]), up = top[1] - k[1], flat = Math.sqrt(Math.max(0, 1 - Math.min(1, up / (w.unit ?? 1)) ** 2)), S = o.pitch != null ? Math.sin(rad(o.pitch)) : flat, yb = top[1] - behind * S, yf = top[1] + front * S, L = top[0] + x0, R = top[0] + x1, yd = yf + deep;
  const wave = (x) => yf + 2.6 * Math.sin(x * 0.034 + t * 1.5) + 1.7 * Math.sin(x * 0.071 - t * 1.1), edge = range(121, (i) => { const x = lerp(L, R, i / 120); return [x, wave(x)]; }), sky = mix(look.sea, look.haze, 0.42), near_ = look.sea, deepC = mix(look.sea, look.edge, 0.55);
  const face = [...edge, [R, yd], [L, yd]], skinPoly = [[L, yb], [R, yb], ...[...edge].reverse()], paint = (a) => { g.poly(skinPoly, { fill: g.linear([0, yb], [0, yf], [[0, sky], [1, mix(sky, near_, 0.75)]]), alpha: a }); g.poly(face, { fill: g.linear([0, yf], [0, yd], [[0, mix(near_, look.haze, 0.16)], [0.5, near_], [1, deepC]]), alpha: a * (a < 1 ? 0.62 : 1) }); };
  g.with({ alpha: A }, () => {
    paint(1); if (under) { under(); paint(veil); }
    // ripples lie on the surface, so they flatten as you look along it
    const [vx0, vy0, vx1, vy1] = g.env.view, dx = 118, dy = 46, few = 0.25 + 0.5 * clamp((g.px - 1.2) / 2), lines = [[], []];
    for (let j = Math.floor(-front / dy); j < behind / dy; j++) { const y = top[1] - (j + 0.5) * dy * S; if (y < Math.max(vy0 - 4, yb + 7 * S + 3) || y > Math.min(vy1, yf - 4) + 4) continue; for (let i = Math.floor((Math.max(vx0, L) - top[0]) / dx) - 1; i <= (Math.min(vx1, R) - top[0]) / dx + 1; i++) { const q = hash(i * 31 + j * 57), x = top[0] + (i + q + 0.12 * Math.sin(t * 0.6 + q * 9)) * dx, l = 14 + 30 * hash(i * 13 + j * 91); if (x < L + 30 || x + l > R - 6 || hash(i * 47 + j * 19) < few) continue; const b = 5 * S + 0.6; lines[q > 0.6 ? 1 : 0].push(range(7, (m) => [x + (l * m) / 6, y - b * Math.sin((Math.PI * m) / 6) * (1 + 0.3 * Math.sin(t * 1.3 + q * 20))])); } }
    if (lines[0].length) g.line(lines[0], { stroke: shade(near_, -0.3), width: 1.1, alpha: 0.45 }); if (lines[1].length) g.line(lines[1], { stroke: look.cream, width: 1.2, alpha: 0.6 });
    g.line([[L, yb], [R, yb]], { stroke: look.edge, width: 0.9, alpha: 0.5 }); if (yf < vy1) g.line(edge, { stroke: look.edge, width: 2.6, alpha: 0.8 }).line(edge, { stroke: look.cream, width: 1.2 });
  });
}
