// The sea from above, wind blowing toward +x. A course is an angle from the wind's eye: 0 points into the wind, 90 across it, 180 away from it.
// Speed, sail and lean are worked out for every course by balancing the push on the sails against the drag of the water, so the shape of the race is real.
import { boat, even, flow, mixed, near, pose, push, sailAt, stream } from "./parts.mjs";
import { clamp, dist, hash, lerp, part, rad, deg, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { ends, shove } from "./_keel.mjs";

const TW = 12, SECS = 8, KN = 0.5144 * 40, R0 = 300, Z = 170, N = 160, BLUFF = 95; // wind in knots, seconds of racing, page units a second for one knot
// ---- What a cruising boat does on each course (12 knots of wind). Soft sails hang loose until the air meets them at 8 degrees or more.
const AT = [0, 8, 12, 18, 30, 45, 60, 75, 90, 100], CL = [0, 0.1, 0.85, 1.5, 1.35, 1.05, 0.72, 0.36, 0, 0], CD = [0.05, 0.06, 0.1, 0.2, 0.45, 0.8, 1.08, 1.22, 1.28, 1.28];
const table = (T, a) => { let i = 0; while (i < AT.length - 2 && AT[i + 1] < a) i++; return lerp(T[i], T[i + 1], (a - AT[i]) / (AT[i + 1] - AT[i])); };
function trim(b, v) {
  const ax = TW + v * Math.cos(rad(b)), ay = v * Math.sin(rad(b)), V = Math.hypot(ax, ay), from = b - deg(Math.atan2(ay, ax)), s = Math.sin(rad(from - 4)), c = Math.cos(rad(from - 4)); let best = { D: -1, S: 0, sheet: 12, V };
  for (let a = 2; a <= 100; a++) { const sheet = from - 4 * Math.sin(rad(b)) - a; if (sheet < 12 || sheet > 84) continue; const L = table(CL, a) * V * V, D0 = (table(CD, a) + 0.09) * V * V, D = L * s - D0 * c; if (D > best.D) best = { D, S: L * c + D0 * s, sheet, V }; }
  return best;
}
const COURSES = range(61, (i) => { const b = i * 3; let v = 0, k = trim(b, 0); for (; v < 12; v += 0.03) { k = trim(b, v); if (k.D <= 1.6 * v * v * (1 + (v / 6.5) ** 6) + (0.006 * k.S * k.S) / (v * v + 6)) break; } return { ...k, v, S: Math.max(0, k.S), D: Math.max(0, k.D) }; });
/** Everything about a course, for either side of the wind. sheet and heel take the sign of the side. */
function course(b) {
  const side = b > 0 ? 1 : -1, q = clamp(Math.abs(b) / 3, 0, 60), i = Math.min(59, Math.floor(q)), get = (k) => lerp(COURSES[i][k], COURSES[i + 1][k], q - i), v = get("v"), full = smooth(part(Math.abs(b), 24, 40));
  const wind = Math.atan2(-v * Math.sin(rad(b)), TW + v * Math.cos(rad(b)));
  return { side, v, V: Math.hypot(TW + v * Math.cos(rad(b)), v * Math.sin(rad(b))), S: get("S"), D: get("D"), full, wind, nose: [-Math.cos(rad(b)), Math.sin(rad(b))], sheet: side * lerp(clamp(Math.abs(b) / 30) * 9, get("sheet"), full), heel: side * Math.min(20, get("S") * 0.055) };
}
const reach = (b) => R0 + course(b).v * KN * SECS, name = (b) => { const a = Math.abs(b); const v = course(b).v; return v < 0.3 ? "Stopped" : v < 3.2 ? "Barely moving" : a < 60 ? "Close-hauled" : a < 80 ? "Close reach" : a < 101 ? "Beam reach" : a < 166 ? "Broad reach" : "Running"; };
const CURVE = range(121, (i) => { const b = -180 + i * 3, r = reach(b), n = course(b).nose; return [n[0] * r, n[1] * r]; }), FLEET = [180, 150, -150, 120, -120, 95, -95, 70, -70, 45, -45];
const kept = {}, keep = (id, key, make) => { const k = key.join(); if (kept[id]?.k !== k) kept[id] = { k, v: make() }; return kept[id].v; };
const eye = (s, env, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: env?.tall ? s.tp : s.pitch });

/** The state for boat(): where it is, how it is trimmed and which way its flag blows. */
const rig = (b, at, t, k = 0, swing = 1) => { const c = course(b), loose = 1 - c.full; return { at: [...at, 0], heading: b, sheet: c.sheet * swing + loose * 5 * Math.sin(t * 9 + k), belly: 0.11 * c.full + loose * 0.05 * Math.sin(t * 13 + 1 + k), heel: c.heel + 0.9 * Math.sin(t * 1.1 + k), trim: 0.7 * Math.sin(t * 1.4 + k), rudder: -3 * c.side * c.full, wind: deg(c.wind) + 4 * Math.sin(t * 3 + k) }; };

/** The air that reaches the sails on a course, as stripes on the water plane (x, y). It splits around the sail, or bends along it like air along a wing. */
function breeze(b) {
  const c = course(b), ship = { ...rig(b, [0, 0], 0), heel: 0, trim: 0, belly: 0.11, sheet: c.sheet }, B = pose(null0, { yaw: b }), e = sailAt(ship, Z), p = B.pt(e.luff), q = B.pt(e.leech), a = [Math.cos(c.wind), Math.sin(c.wind)], L = [-a[1] * c.side, a[0] * c.side], ch = [q[0] - p[0], q[1] - p[1]], C = Math.hypot(...ch);
  const tilt = deg(Math.atan2(-(ch[0] * L[0] + ch[1] * L[1]), ch[0] * a[0] + ch[1] * a[1])), at = [lerp(p[0], q[0], 0.3), lerp(p[1], q[1], 0.3)], put = ([x, y]) => [at[0] + a[0] * x - L[0] * y, at[1] + a[1] * x - L[1] * y];
  const x0 = -620, x1 = 980, bag = smooth(part(Math.abs(b), 112, 158)), f = flow({ at: [0, 0], chord: C, alpha: clamp(tilt, -2, 22), thick: 0.015, camber: Math.max(0.004, 0.11 * c.full), sep: 0 });
  let air = even(f.bands({ x0, x1, w: 27 }), N).map((s) => ({ a: s.a.map(put), b: s.b.map(put), c: s.c.map(put), T: s.T }));
  if (bag > 0) { // the sail across the wind: the air parts, and leaves a quiet pocket behind it
    const mx = at[0] + 52, my = 78 * -c.side, xs = range(N + 1, (i) => lerp(x0, x1, i / N)), edge = (j, s) => xs.map((x) => { const X = Math.min(0, x - 52 + 0), o = (3 - j) * 27, d = s ?? Math.sign(o); let y = Math.abs(o) + 0.01; for (let i = 0; i < 40; i++) { const r2 = X * X + y * y; y = Math.max(0.01, lerp(y, Math.abs(o) + (BLUFF * BLUFF * y) / r2, 0.5)); } const back = 1 - 0.3 * smooth(part(x, 160, x1)); return [at[0] + x, my + c.side * d * y * (x > 52 ? lerp(1, back, 1) : 1)]; });
    const B2 = even(range(6, (j) => { const A1 = edge(j, j >= 3 ? -1 : 1), B1 = edge(j + 1, j + 1 > 3 ? -1 : j < 3 ? 1 : -1), m = A1.map((v, i) => [(v[0] + B1[i][0]) / 2, (v[1] + B1[i][1]) / 2]), T = [0]; for (let i = 1; i <= N; i++) T.push(T[i - 1] + (dist(m[i], m[i - 1]) * clamp(dist(A1[i], B1[i]) / 27, 0.3, 1.6))); return { a: A1, b: B1, c: m, T }; }), N);
    air = mixed(air, B2, bag);
  }
  // carry the stripes on to beyond the page at both ends
  const far = 3600, ends = (P, T0) => { const d0 = [P[2][0] - P[0][0], P[2][1] - P[0][1]], d1 = [P[N][0] - P[N - 2][0], P[N][1] - P[N - 2][1]], l0 = Math.hypot(...d0), l1 = Math.hypot(...d1); return [[P[0][0] - (d0[0] / l0) * far, P[0][1] - (d0[1] / l0) * far], ...P, [P[N][0] + (d1[0] / l1) * far, P[N][1] + (d1[1] / l1) * far]]; };
  return air.map((s) => ({ a: ends(s.a), b: ends(s.b), c: ends(s.c), T: [-far, ...s.T, s.T[N] + far] }));
}
const null0 = { eye: [0, 0, 1] };

/** Short waves that lie on the water. Bigger and fewer from high up. */
function sea(g, w, look, env, t) {
  g.flood(look.sea); const S = Math.max(1, 2 ** Math.ceil(Math.log2(g.px / 1.1))) , dx = 150 * S, dy = 74 * S, o = w.p([0, 0, 0]), X = w.p([1, 0, 0]), Y = w.p([0, 1, 0]), ux = [X[0] - o[0], X[1] - o[1]], uy = [Y[0] - o[0], Y[1] - o[1]], D = ux[0] * uy[1] - ux[1] * uy[0], back = (p) => [(p[0] * uy[1] - p[1] * uy[0]) / D, (ux[0] * p[1] - ux[1] * p[0]) / D], [a, b, c, d] = env.view, K = [[a, b], [c, b], [a, d], [c, d]].map(back), lines = [[], []];
  const lo = [0, 1].map((k) => Math.min(...K.map((p) => p[k]))), hi = [0, 1].map((k) => Math.max(...K.map((p) => p[k])));
  for (let j = Math.floor(lo[1] / dy); j <= hi[1] / dy; j++) for (let i = Math.floor(lo[0] / dx); i <= hi[0] / dx; i++) { const q = hash(i * 31 + j * 57, 5); if (q < 0.42) continue; const x = (i + hash(i * 13 + j * 7, 2)) * dx + 10 * S * Math.sin(t * 0.5 + q * 30), y = (j + hash(i * 5 + j * 91, 4)) * dy, m = w.p([x, y, 0]); if (m[0] < a - 60 * S || m[0] > c + 60 * S || m[1] < b - 20 || m[1] > d + 20) continue; const l = (16 + 26 * hash(i + j * 3, 9)) * S, h = (4 + 1.4 * Math.sin(t * 1.2 + q * 40)) * S; lines[q > 0.72 ? 1 : 0].push([[m[0] - l / 2, m[1]], [m[0] - l / 4, m[1] - h * 0.8], [m[0], m[1] - h], [m[0] + l / 4, m[1] - h * 0.8], [m[0] + l / 2, m[1]]]); }
  g.line(lines[0], { stroke: shade(look.sea, -0.3), width: 1.1, alpha: 0.6 }).line(lines[1], { stroke: mix(look.sea, look.haze, 0.6), width: 1.1, alpha: 0.75 });
}
/** Foam from `len` behind the boat up to its stern, wider with age, and a bright bar for every second sailed. */
function wake(g, w, look, at, n, len, bars, v) {
  if (len < 30) return; const m = [-n[1], n[0]], P = (d, k) => w.p([at[0] - n[0] * d + m[0] * k, at[1] - n[1] * d + m[1] * k, 0]), s = 120, e = s + len, hub = Math.hypot(...at), W = (d) => (hub > 1 ? Math.min(20 + 0.045 * (d - s), 0.235 * Math.max(0, hub - d)) : 20 + 0.045 * (d - s)), ds = range(13, (i) => lerp(s - 40, e, i / 12)), E = (k) => ds.map((d) => P(d, W(d) * k));
  g.poly([...E(-1), ...E(1).reverse()], { fill: g.linear(P(s, 0), P(e, 0), [[0, mix(look.sea, look.cream, 0.5)], [1, mix(look.sea, look.cream, 0.13)]]) }).line([E(-1), E(1)], { stroke: look.cream, width: 1, alpha: 0.6 });
  if (bars > 0) for (let i = 1; i < SECS; i++) { const d = s + 30 + i * v * KN; if (d < e - 20) g.line([P(d, -W(d) * 0.8), P(d, W(d) * 0.8)], { stroke: look.cream, thick: 13, alpha: bars, cap: "round" }); }
}
/** The dark shape a boat throws on the water, away from the light at the upper left. */
function shade2(g, w, look, st, k = 1) {
  if (k <= 0) return;
  const B = pose(w, { at: st.at, roll: st.heel, pitch: 0, yaw: st.heading }), drop = (p) => { const q = B.pt(p); return w.p([q[0] + q[2] * 0.3, q[1] - q[2] * 0.22, 0]); }, e = sailAt(st, 64);
  g.with({ blend: "multiply" }, () => g.poly([[-174, 0, 0], [-105, 30, 0], [0, 48, 0], [150, 34, 0], [150, -34, 0], [0, -48, 0], [-105, -30, 0]].map(drop), { fill: look.edge, alpha: 0.3 * k }).poly([drop([-36, 0, 60]), drop([-36, 0, 412]), drop(e.leech)], { fill: look.edge, alpha: 0.26 * k }).poly([drop([-164, 0, 40]), drop([-36, 0, 352]), drop([e.leech[0] * 0.2 - 30, e.leech[1] * 0.75, 45])], { fill: look.edge, alpha: 0.22 * k }));
}
/** The wind over the whole race: six stripes that come in from the left and end in points, aimed at the buoy. */
function lane(g, w, look, k, t, near_ = -640) {
  const tip = lerp(-5200, near_, k), x0 = -6200, wide = 62, n = 24, at = (x, y) => w.p([x, y, 2]), drop = (x, y) => w.p([x + 26, y - 34, 0]), piece = range(6, (i) => {
    const y = (2.5 - i) * wide, end = tip - Math.abs(y) * 0.9, xs = [...range(3, (j) => lerp(x0, end - 420, j / 3)), ...range(n + 1, (j) => end - 420 + (420 * j) / n)], half = (x) => (wide / 2) * Math.sqrt(clamp((end - x) / 420)); return { xs, y, half, a: xs.map((x) => at(x, y + half(x))), b: xs.map((x) => at(x, y - half(x))), c: xs.map((x) => at(x, y)), T: xs.map((x) => x - x0) };
  });
  g.poly(piece.map((q) => [...q.xs.map((x) => drop(x, q.y + q.half(x))), ...[...q.xs].reverse().map((x) => drop(x, q.y - q.half(x)))]), { fill: look.edge, alpha: 0.28 }); stream(g, look, piece, { t, speed: 420, gap: 260, long: 120, weight: 3.2 });
}
const hullOf = (P) => { const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), go = (L) => { const o = []; for (const q of L) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; }; return [...go(p), ...go(p.reverse())]; };
/** A point on a sail of the field's boat, in the boat's own frame. u goes up the sail and v from the front edge to the back. */
const onSail = (st, jib) => { const sg = Math.tanh(st.sheet / 5); return (u, v) => { const a = rad(st.sheet * (jib ? 0.95 : 1) + sg * (jib ? 6 : 9) * u), c = jib ? 136 * (1 - u) ** 0.94 + 2 : 160 * (1 - u) ** 0.86 + 7, h = st.belly * c * sg * 4.4 * v ** 0.8 * (1 - v), x = c * v, l = jib ? [lerp(-164, -36, u), lerp(40, 352, u)] : [-33, lerp(62, 412, u)]; return [l[0] + x * Math.cos(a) - h * Math.sin(a), x * Math.sin(a) + h * Math.cos(a), l[1]]; }; };
/** Everything of the boat that stands above the plane of the air (or above another height), as shapes to clip to. */
function crown(w, st, z = Z) {
  const B = pose(w, { at: st.at, roll: st.heel, pitch: st.trim, yaw: st.heading }), P = (p) => w.p(B.pt(p)), sail = (jib) => { const S = onSail(st, jib), u0 = clamp((z - (jib ? 40 : 62)) / (jib ? 312 : 350)); const q = range(7, (i) => range(8, (j) => P(S(lerp(u0, 1, i / 6), j / 7)))); return range(6, (i) => range(7, (j) => [q[i][j], q[i][j + 1], q[i + 1][j + 1], q[i + 1][j]])).flat(); }, a = P([-36, 0, Z]), b = P([-36, 0, 430]), top = B.pt([-36, 0, 424]), F = (d, z) => w.p([top[0] + d * Math.cos(rad(st.wind)), top[1] + d * Math.sin(rad(st.wind)), top[2] + z]), pole = [F(0, -2), F(0, 35)];
  return [...sail(false), ...sail(true), [[a[0] - 5, a[1]], [b[0] - 5, b[1]], [b[0] + 5, b[1]], [a[0] + 5, a[1]]], [F(-1, 35), F(30, 30), F(65, 20), F(30, 12), F(-1, 7)], [[pole[0][0] - 1.5, pole[0][1]], [pole[1][0] - 1.5, pole[1][1]], [pole[1][0] + 1.5, pole[1][1]], [pole[0][0] + 1.5, pole[0][1]]]].map((L) => { let A = 0; L.forEach((p, i) => { const q = L[(i + 1) % L.length]; A += p[0] * q[1] - q[0] * p[1]; }); return A < 0 ? L.reverse() : L; });
}
/** The same boat with fewer lines, for a crowd of them. */
const RIM = [[-174, 1, 37], [-150, 10, 34], [-105, 28, 30], [-45, 43, 27], [15, 48, 25], [75, 44, 25], [122, 36, 26], [152, 30, 27]], both = (L) => [...L, ...[...L].reverse().map(([x, y, z]) => [x, -y, z])];
function skiff(g, w, look, st) {
  const B = pose(w, { at: st.at, roll: st.heel, pitch: st.trim, yaw: st.heading }), P = (p) => w.p(B.pt(p)), e = B.eye, rim = both(RIM).map(P), low = both(RIM.map(([x, y]) => [x * 0.97, y * 0.88, 2])).map(P), tone = (n, c, k = 0) => w.tone(B.dir(n), c, k), o = { stroke: look.edge, width: 1 };
  g.poly(hullOf([...rim, ...low]), { fill: tone([0, e[1] > 0 ? 0.95 : -0.95, 0.2], look.cream), stroke: look.edge, width: 1.3 }).poly(rim, { fill: tone([0, 0, 1], look.wood), ...o }).poly(rim, { stroke: look.dope, width: 1.4 });
  g.poly([[52, -21, 26], [128, -19, 26], [128, 19, 26], [52, 21, 26]].map(P), { fill: shade(look.wood, -0.4), ...o });
  const box = [[-76, 0], [-64, 17], [-30, 24], [20, 25], [46, 24]], cab = (z) => [...box, ...[...box].reverse().map(([x, y]) => [x, -y])].map(([x, y]) => P([x, y * (z > 30 ? 0.86 : 1), z])); g.poly(hullOf([...cab(25), ...cab(41)]), { fill: tone([0, e[1] > 0 ? 1 : -1, 0.3], look.cream), ...o }).poly(cab(41), { fill: tone([0, 0, 1], look.cream), stroke: look.edge, width: 0.6 });
  const cloth = (jib) => { const S = onSail(st, jib), n = 7, us = range(9, (i) => (i / 8) ** 0.85), col = (v0, v1) => [...us.map((u) => P(S(u, v0))), ...[...us].reverse().map((u) => P(S(u, v1)))]; for (let i = 0; i < n; i++) { const a = S(0.3, i / n), b = S(0.3, (i + 1) / n), m = [-(b[1] - a[1]), b[0] - a[0], 0.12 * 20], l = Math.hypot(...m), f = (m[0] * e[0] + m[1] * e[1] + m[2] * e[2] > 0 ? 1 : -1) / l, c = tone(m.map((v) => v * f), jib ? shade(look.cream, 0.25) : look.cream); g.poly(col(i / n, (i + 1) / n), { fill: c, stroke: c, width: 0.8 }); }
    g.line([0.2, 0.42, 0.64].map((u) => range(6, (i) => P(S(u, i / 5)))), { stroke: look.edge, width: 0.6, alpha: 0.32 }).poly([...us.map((u) => P(S(u, 0))), ...[...us].reverse().map((u) => P(S(u, 1))), ...range(5, (i) => P(S(0, 1 - (i + 1) / 5)))], { stroke: look.edge, width: 1.1 }); };
  const a = P([-36, 0, 40]), b = P([-36, 0, 424]), boom = onSail({ ...st, belly: 0 }, false), mast = () => g.line([a, b], { stroke: look.edge, thick: 5.4 + 2 * g.px, cap: "butt" }).line([a, b], { stroke: shade(look.steel, 0.45), thick: 5.4, cap: "butt" }).line([P([-33, 0, 56]), P([...boom(0, 1.03).slice(0, 2), 56])], { stroke: look.edge, thick: 6 });
  g.line([[P([-170, 0, 37]), P([-36, 0, 360])], [P([-36, 0, 420]), P([150, 0, 28])]], { stroke: look.edge, width: 0.8, alpha: 0.7 }); if (e[0] > 0) { cloth(true); mast(); cloth(false); } else { cloth(false); mast(); cloth(true); }
  const m = B.pt([-36, 0, 424]), k = rad(st.wind), F = (d, z) => w.p([m[0] + d * Math.cos(k), m[1] + d * Math.sin(k), m[2] + z]); g.poly([F(0, 33), F(30, 28), F(62, 20), F(30, 14), F(0, 9)], { fill: look.dope, stroke: look.edge, width: 1 });
}
function buoy(g, w, look, t) { const p = w.p([0, 0, 0]), q = w.p([0, 0, 78]), y = q[1] + 1.5 * Math.sin(t * 1.3); g.ellipse([p[0] + 16, p[1] + 9], 44, 26, { fill: look.edge, alpha: 0.3 }).ellipse(p, 34, 24, { fill: shade(look.dope, -0.2), stroke: look.edge, width: 1.3 }).poly([[p[0] - 27, p[1] - 6], [q[0] - 7, y], [q[0] + 7, y], [p[0] + 27, p[1] - 6], [p[0], p[1] + 5]], { fill: look.dope, stroke: look.edge, width: 1.3 }).poly([[q[0] + 1, y], [q[0] + 7, y], [p[0] + 27, p[1] - 6], [p[0] + 6, p[1] + 5]], { fill: shade(look.dope, -0.22) }).circle([q[0], y], 7.5, { fill: look.cream, stroke: look.edge, width: 1.2 }); }

export default {
  live: true, still: 0.9,
  ask: "The wind blows only one way. How can a sailboat go almost any way it likes?",
  opening: { yaw: 0, pitch: 48, tp: 60, b: 0, air: 0, lane: 1, out: 1, buoy: 1, gather: 1, run: 1, bars: 1, feel: 0, curve: 0, split: 0, see: 0, solo: 0 },
  frame: [-1500, -1250, 3000, 2400], tall: [-1500, -1500, 3000, 3000],
  title: { set: { run: 0.1, bars: 0 }, at: "bl", frame: [-815, -630, 1400, 1200], tall: [-706, -690, 1290, 1200], room: [0.19, 0.02, 1.04, 1], tallRoom: [0, 0.1, 1, 0.86], flood: "sea" },
  beats: [
    { say: "With the wind behind it, a boat lets its sail swing right out. The sail stops the air like an open hand, and the boat is pushed along.", at: "tr", flood: "sea",
      set: { yaw: -30, pitch: 34, tp: 40, b: -180, out: 0, buoy: 0, gather: 0, run: 0, bars: 0, air: 1, lane: 0 }, frame: [-330, -440, 800, 560], tall: [-235, -390, 470, 590] },
    { say: "Now it turns across the wind and pulls the sail halfway in. The air slides along both sides of the cloth, and the curve bends it like a wing.", at: "bl", flood: "sea",
      set: { yaw: -40, pitch: 40, tp: 44, b: -90, out: 0, buoy: 0, gather: 0, run: 0, bars: 0, air: 1, lane: 0 }, frame: [-250, -330, 520, 430], tall: [-175, -330, 350, 470], tallRoom: [0, 0.1, 1, 0.86] },
    { say: "The sail bends the wind one way, so the wind pushes the sail the other way. The keel under the boat holds against the sideways part of that push, and the rest drives the boat ahead.", at: "r", flood: "sea",
      set: { yaw: 0, pitch: 62, tp: 62, b: -60, out: 0, buoy: 0, gather: 0, run: 0, bars: 0, air: 1, lane: 0, split: 1, see: 1 }, frame: [-240, -220, 540, 420], tall: [-215, -240, 430, 480] },
    { say: "Pulled in tight, the sail still bends the wind. This boat is sailing toward the wind, about 45 degrees to one side of it.", at: "tr", flood: "sea",
      set: { yaw: -16, pitch: 26, tp: 32, b: -45, out: 0, buoy: 0, gather: 0, run: 0, bars: 0, air: 1, lane: 0 }, frame: [-420, -420, 820, 520], tall: [-225, -430, 450, 600] },
    { say: "Point it straight into the wind, and the air runs down both sides alike. The sail bends nothing, so nothing pushes it, and the boat stops.", at: "bl", flood: "sea",
      set: { yaw: 14, pitch: 40, tp: 44, b: 0, out: 0, buoy: 0, gather: 0, run: 0, bars: 0, air: 1, lane: 0 }, frame: [-400, -350, 760, 460], tall: [-215, -390, 430, 560], tallRoom: [0, 0.1, 1, 0.86] },
    { say: "Let 12 boats go from one buoy, all at once.", at: "r", flood: "sea",
      set: { air: 2, run: 0, bars: 0, pitch: 62 }, tallRoom: [0, 0.08, 1, 0.9], frame: [-820, -620, 1320, 1120], tall: [-500, -660, 1010, 1160] },
    { say: "Eight seconds later, the boats crossing the wind are ahead of the one running with it.", size: "l", at: "r", flood: "sea",
      set: { air: 2, pitch: 50 }, tallRoom: [0, 0.08, 1, 0.8], frame: [-1400, -1480, 3120, 2720], tall: [-1430, -1750, 2860, 3150] },
    { say: "Each arrow is the wind a crew feels. The boat running with the wind moves along with it, so less of it reaches the sail. The boats going across feel it strong the whole way.", at: "r", flood: "sea",
      set: { air: 2, pitch: 50, feel: 1 }, frame: [-430, -330, 1960, 1560], tall: [40, -420, 1450, 1650] },
    { say: "Each of these directions is a point of sail. Whatever catches the wind gets pushed, and a sail can swing to catch it on every course except those too close to it, for most boats within about 45 degrees.", at: "r", flood: "sea",
      set: { air: 2, pitch: 50, curve: 1 }, tallRoom: [0, 0.08, 1, 0.8], frame: [-1400, -1480, 3120, 2720], tall: [-1430, -1750, 2860, 3150] },
  ],
  play: { say: "Drag the boat around the buoy and find its fastest course. The yellow line shows how far each course takes it in eight seconds.", at: "r", flood: "sea",
    set: { air: 2, b: 125, pitch: 56, curve: 1, solo: 1 }, tallRoom: [0, 0.08, 1, 0.78], frame: [-1400, -1560, 3220, 2860], tall: [-1380, -1650, 2760, 3050] },
  handles: [{ key: "b", min: -180, max: 180, label: "Course, in degrees away from the wind", from: 10, value: (s) => `${name(s.b)}, ${Math.round(Math.abs(s.b))} degrees from the wind, ${(course(s.b).v * 1.852).toFixed(1)} kilometers an hour`, at: (s, env) => { const r = reach(s.b), n = course(s.b).nose; return eye(s, env).p([n[0] * r, n[1] * r, 0]); },
    drag: (p, s, env) => { const w = eye(s, env), b = deg(Math.atan2(-p[1] / (Math.abs(w.p([0, 1, 0])[1]) || 1), -p[0])); return Math.abs(b - s.b) > 200 ? 180 * Math.sign(s.b || 1) : b; } }],
  draw(g, s, env) {
    const look = g.look, t = env.t, w = eye(s, env, g), H = course(s.b), far = lerp(0, R0 + H.v * KN * SECS * s.run, s.out), hero = { ...rig(s.b, [H.nose[0] * far, H.nose[1] * far], t), b: s.b, hero: true };
    sea(g, w, look, env, t);
    // boats gather bow first from off the page, turn their backs to the buoy, and race
    // At the end they fold up like a fan: every boat turns to the course of the last one, and those from the other side swing their sails across on the way.
    const fold = smooth(part(s.solo, 0, 0.82)), others = s.gather > 0 && fold < 0.999 ? FLEET.map((b, i) => { const k = part(s.gather, 0.03 * i, 0.03 * i + 0.68), q = lerp(b, b < 0 ? s.b - 360 : s.b, fold), n = q < -180 ? q + 360 : q, c = course(n), come = smooth(part(k, 0, 0.72)), d = R0 + (1 - come) * 2600 + c.v * KN * SECS * s.run, turnIn = 180 * (1 - smooth(part(k, 0.5, 1))) * c.side; return k <= 0 ? null : { ...rig(n, [c.nose[0] * d, c.nose[1] * d], t, i * 1.7, b < 0 && fold > 0 ? lerp(1, smooth(part(180 - Math.abs(n), 0, 26)), part(fold, 0, 0.15)) : 1), heading: n + turnIn, b: n, d }; }).filter(Boolean) : [];
    const all = [...others, hero];
    // the closed wedge, and the line through every boat
    if (s.curve > 0) { const k = 33 * smooth(part(s.curve, 0, 0.5)), W = [[0, 0], ...range(25, (i) => { const b = rad(-k + (2 * k * i) / 24); return [-1420 * Math.cos(b), 1420 * Math.sin(b)]; })].map((p) => w.p([...p, 0])); g.poly(W, { fill: look.edge, alpha: 0.34 * clamp(s.curve * 3) }); const c = CURVE.map((p) => w.p([...p, 0])), u = smooth(part(s.curve, 0.15, 1)), n = Math.round(60 * u), L = c.slice(60 - n, 61 + n); if (n) g.line(L, { stroke: look.edge, thick: 21, alpha: 0.3 }).line(L, { stroke: look.dope, thick: 13 }); }
    for (const q of others) { const v = course(q.b).v, all = v * KN * SECS; wake(g, w, look, q.at, course(q.b).nose, lerp(0, Math.min(q.d - 120, all + R0), smooth(part(s.run, 0, 0.1))) * smooth(part(s.gather, 0.9, 1)), s.bars, v); }
    wake(g, w, look, hero.at, H.nose, H.v * lerp(75, Math.max(0, far - 120) / Math.max(1, H.v), s.out), s.bars * s.out, H.v);
    if (s.buoy > 0) buoy(g, w, look, t);
    for (const q of all) { const away = Math.abs(q.b - s.b); shade2(g, w, look, q, q.hero ? 1 : clamp(Math.min(away, 360 - away) / 14)); } // boats that close up share one shadow
    if (s.lane > 0) lane(g, w, look, s.lane, t, env.tall ? -560 : -640);
    const big = lerp(1, 1.55, smooth(part(s.solo, 0.82, 1)));
    const over = (a) => g.with({ clip: crown(w, hero, 0) }, () => { boat(w, look, { ...hero, show: "all", alpha: a }); w.done(); }); // boat() cuts off a sail that hangs out past the stern, so the sails are drawn once more, whole
    all.sort((p, q) => q.at[1] - p.at[1]).forEach((q) => { const p = w.p(q.at); if (!near(env, p[0] - 420, p[1] - 660, p[0] + 420, p[1] + 260)) return; if (q.hero) { boat(w, look, { ...q, scale: big, show: "above" }); w.done(); if (s.air > 0 && s.air < 1.999) over(1); } else skiff(g, w, look, q); });
    // the air lies in one plane at half the height of the sail, so it covers what is below and the top of the sail covers it
    if (s.air > 0 && s.air < 1.999) {
      const b = Math.round(s.b * 4) / 4, air = keep("air", [b], () => breeze(b)), put = ([x, y]) => w.p([x, y, Z]), come = s.air < 1 ? lerp(-700, 2300, s.air) : Infinity, from = s.air > 1 ? lerp(-900, 2300, s.air - 1) : -Infinity; // the wind arrives from the left, and its tail runs off to the right
      stream(g, look, ends(air, from, come, 420).map((q) => ({ a: q.a.map(put), b: q.b.map(put), c: q.c.map(put), T: q.T })), { t, speed: 150, gap: 92, long: 40 });
      if (s.see > 0) { boat(w, look, { ...hero, show: "above", alpha: 0.9 * s.see }); w.done(); over(0.9 * s.see); }
      g.with({ clip: crown(w, hero) }, () => { boat(w, look, { ...hero, show: "all" }); w.done(); });
    }
    // the wind each crew feels, drawn to one scale: 34 units for a knot
    if (s.feel > 0) all.forEach((q, i) => { const c = course(q.b), k = smooth(part(s.feel, 0.02 * i, 0.02 * i + 0.6)), a = [Math.cos(c.wind), Math.sin(c.wind)], l = c.V * 34, e = [q.at[0] - a[0] * 90, q.at[1] - a[1] * 90, 120], p0 = w.p([e[0] - a[0] * l, e[1] - a[1] * l, 120]), p1 = w.p(e); push(g, look, p0, [(p1[0] - p0[0]) * k, (p1[1] - p0[1]) * k], { thick: 34, color: look.stream }); });
    if (s.split > 0) { // the push on the sail, and its two parts along and across the boat
      const K = 0.74 * s.split, c = H, lee = [-c.nose[1] * c.side * -1, c.nose[0] * c.side * -1], C = [c.nose[0] * -6 + lee[0] * 26, c.nose[1] * -6 + lee[1] * 26, Z], arrow = (from, v, q) => { const a = w.p(from), e = w.p([from[0] + v[0], from[1] + v[1], from[2]]); push(g, look, a, [e[0] - a[0], e[1] - a[1]], { thick: 13, ...q }); };
      const f = [c.nose[0] * c.D + lee[0] * c.S, c.nose[1] * c.D + lee[1] * c.S].map((v) => v * K * 0.55); { const a = w.p(C), e = w.p([C[0] + f[0], C[1] + f[1], C[2]]); shove(g, look, a, [e[0] - a[0], e[1] - a[1]], { thick: 13 }); }
      arrow([0, 1].map((i) => lee[i] * (56 + c.S * K * 0.55) - c.nose[i] * 92).concat(0), lee.map((v) => -v * c.S * K * 0.55), { color: look.dope });
      arrow([c.nose[0] * 180, c.nose[1] * 180, 0], c.nose.map((v) => v * c.D * K * 0.55), { color: look.cream });
    }
    if (s.curve > 0 && !env.thumb) {
      const a = smooth(part(s.curve, 0.6, 1)), say = (b, text, size, al) => { const n = course(b).nose, p = w.p([n[0] * reach(b), n[1] * reach(b), 0]), left = env.tall && n[0] < -0.35, big = s.solo > 0 ? 1.5 : 1, right = p[0] + (env.tall ? 150 : 250) * big, phone = env.tall && n[0] > 0.3; g.label(text, phone ? [env.view[2] - 14 * g.px, p[1] + 150 * big] : left && Math.abs(b) >= 33 ? [env.view[0] + 14 * g.px, p[1] - 400 * big] : env.tall && Math.abs(n[0]) < 0.35 ? [p[0], p[1] - 330 * big] : Math.abs(n[0]) < 0.35 ? [p[0] + 130 * big, p[1] - (n[1] > 0 ? 170 : -40) * big] : Math.abs(b) < 40 ? [w.p([190, 0, 0])[0], w.p([0, 0, 0])[1]] : [n[0] > 0 ? right : p[0] - 190 * big, p[1]], { size, color: look.cream, anchor: phone ? "end" : left && Math.abs(b) >= 33 ? "start" : Math.abs(n[0]) < 0.35 ? (env.tall ? "middle" : "start") : Math.abs(b) < 40 ? "start" : n[0] > 0 ? "start" : "end", bold: true, alpha: al, halo: look.sea }); };
      if (s.solo < 0.17) for (const [b, x] of [[45, "Close-hauled"], [95, "Beam reach"], [env.tall ? -150 : 150, "Broad reach"], [180, "Running"]]) say(b, x, env.tall ? 12 : 15, a * clamp(1 - s.solo * 6));
      const now = [name(s.b), `${(H.v * 1.852).toFixed(1)} km/h`], shown = a * smooth(part(s.solo, 0.84, 1));
      if (s.solo > 0 && !env.tall) say(s.b, now.join("\n"), 17, shown);
      if (s.solo > 0 && env.tall) g.label(now.join(", "), [(env.view[0] + env.view[2]) / 2, w.p([0, -reach(90), 0])[1] + 430], { size: 16, bold: true, anchor: "middle", color: look.cream, alpha: shown, halo: look.sea });
    }
  },
  notes: {
    answer: "A sail turns the wind, and the wind pushes back on the sail. The keel under the boat nearly stops it sliding sideways, so what is left of that push drives it forward. This works on every course except those too close to the wind, for most boats within about 45 degrees. The closer a boat points to the wind, the tighter its sail is pulled in.",
    meet: [
      ["Following the flag", "Sailors let the sail out until its front edge starts to flutter, then pull it in until the flutter stops. That is the right place on every course except downwind, where the sail goes right out."],
      ["Ice boats", "On runners there is so little drag that an ice boat can go several times as fast as the wind that pushes it."],
      ["Old square-riggers", "Big ships with square sails could seldom point closer than about 70 degrees to the wind. Crews could wait weeks in port for the wind to change."],
      ["Windward and leeward", "The side the wind comes from is windward, and the other side is leeward. Boats often anchor on the leeward side of an island, where the land keeps off the wind."],
    ],
    number: ["45°", "About as close to the wind as an ordinary sailboat can go. A racing yacht can get nearer."],
    wrong: ["A sailboat is fastest with the wind straight behind it.", "Most are fastest with the wind from the side, or a little behind. No sail can push a boat straight downwind faster than the wind, and the boat feels less of it the faster it goes."],
    about: { name: "Point of sail", wiki: "https://en.wikipedia.org/wiki/Point_of_sail" }, see: ["flight/tacking", "flight/keel", "flight/airfoil"],
  },
};
