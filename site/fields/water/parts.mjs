// Objects shared by the Water drawings. All of them are cut open or seen square from the side, lit from the upper left. y grows down.
// One world unit is one centimeter in spirit: a pipe has a bore of 30 and a wall of 5, and the red drop has a radius of 9.5.
//   1. Water          depth, water, wave, jet, splash, rings, bubbles, smell        2. The red drop   drop, hanging, pendant
//   3. Pipes          bend, offset, outline, pipe, collar, turned, tube, tap              4. Valves         floatValve, flap
//   5. Vessels        pan, jar, vat, hoops, weight, gauge                           6. Machines       piston, screw
//   7. Floating       immersed, floatAt, pushes, boat                               8. Building       wall, floor, earth
// A helper that works out a place (tapMouth, jetPath, floatPose, pocket, immersed) draws nothing and may be called anywhere.
import { P, TAU, add, along, clamp, cubic, dist, hash, lerp, length, part, perp, polar, range, smooth, solve, sub, through, unit, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

const boxOf = (pts) => { const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
/** A round metal or timber thing seen from the side: a paint that runs across it from a to b. */
export const round = (g, a, b, color, k = 1) => g.linear(a, b, [[0, shade(color, -0.42 * k)], [0.14, shade(color, 0.12 * k)], [0.27, shade(color, 0.5 * k)], [0.4, shade(color, 0.1 * k)], [0.68, shade(color, -0.16 * k)], [0.9, shade(color, -0.46 * k)], [1, shade(color, -0.3 * k)]]);

/** A bent round tube seen from the side: a spout, a rail, a rod. Every part of it is shaded by the way it faces. pts from bend(). */
export function tube(g, look, pts, thick, color, o = {}) {
  const N = pts.map((p, i) => { const a = i ? unit(sub(p, pts[i - 1])) : null, b = i < pts.length - 1 ? unit(sub(pts[i + 1], p)) : null; return perp(a && b ? unit(add(a, b)) : a ?? b); }), at = (i, s) => add(pts[i], N[i], (s * thick) / 2);
  for (let i = 1; i < pts.length; i++) {
    const m = unit(add(N[i - 1], N[i])), q = -0.56 * m[0] - 0.5 * m[1], tone = (s) => { const b = (q * s + 0.66 * Math.sqrt(1 - s * s)) / Math.hypot(q, 0.66); return shade(color, lerp(-0.56, 0.14, clamp((b + 0.3) / 1.25)) + 0.46 * Math.max(0, b) ** 22 - 0.13 * Math.exp(-(((b - 0.72) / 0.09) ** 2))); };
    const c = P(pts[i - 1], pts[i], 0.5), paint = g.linear(add(c, m, -thick / 2), add(c, m, thick / 2), range(25, (k) => [k / 24, tone((k / 24) * 2 - 1)])); const j = Math.min(i + 1, pts.length - 1); g.poly([at(i - 1, -1), at(i, -1), at(j, -1), at(j, 1), at(i, 1), at(i - 1, 1)], { fill: paint }); // each step runs under the next, so no seams show
  }
  return g.line([pts.map((_, i) => at(i, -1)), pts.map((_, i) => at(i, 1))], { stroke: look.edge, width: o.width ?? 1.3 });
}

// ---- 1. Water
/** Water's color is its depth below the free surface at y, everywhere in the field, so deep water always looks deep. over: how far down it is fully dark. */
export const depth = (g, look, y, over = 420, a = 1) => g.linear([0, y], [0, y + over], [[0, alpha(shade(look.water, 0.2), a)], [0.16, alpha(look.water, a)], [0.55, alpha(mix(look.water, look.deep, 0.62), a)], [1, alpha(look.deep, a)]]);
/** Height of the ripples at x. Use it to float things on a surface: y = level + wave(x, t). */
export const wave = (x, t = 0, amp = 2) => amp * (0.62 * Math.sin(x * 0.043 + t * 1.15) + 0.38 * Math.sin(x * 0.091 - t * 1.7 + 1.3));
/** A body of water inside a closed outline, up to `level`. shape: points, or a box [x0, y0, x1, y1].
 *  { level, t, amp: ripple height, over: depth scale, from: y of the free surface that sets the color (if it is elsewhere), alpha, line: false hides the surface, glints } */
export function water(g, look, shape, o = {}) {
  const box = typeof shape[0] === "number" ? shape : boxOf(shape), pts = box === shape ? [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]] : shape;
  const { level = box[1], t = 0, amp = 1.6, over = 420, alpha: a = 1, line = true, glints = 1 } = o, [vx0, vy0, vx1, vy1] = g.env.view, x0 = Math.max(box[0], vx0 - 20), x1 = Math.min(box[2], vx1 + 20);
  if (level >= box[3] || x1 <= x0 || level > vy1 + 20 || box[3] < vy0) return g;
  const n = clamp(Math.ceil((x1 - x0) / 7), 8, 260), top = range(n + 1, (i) => { const x = lerp(x0, x1, i / n); return [x, level + wave(x, t, amp)]; });
  return g.with({ clip: pts, alpha: a }, () => {
    g.poly([...top, [x1, box[3] + 1], [x0, box[3] + 1]], { fill: depth(g, look, o.from ?? level, over) });
    if (glints) { const w = x1 - x0, c = Math.min(26, Math.round((w / 60) * glints * 3)), i0 = Math.floor(x0 / 60); for (let i = 0; i < c * 2; i++) { const d = 7 + hash(i, 3) ** 1.6 * Math.min(110, (box[3] - level) * 0.6), x = (i0 + (i / 3) + hash(i, 5)) * 60 + Math.sin(t * 0.35 + i) * 9, l = (9 + hash(i, 7) * 26) * (1 - d / 170); if (x - l > x1 || d < amp + 4) continue; g.line(range(9, (k) => [x + (k / 8 - 0.5) * 2 * l, level + d + Math.sin(k * 0.8 + t * 0.9 + i) * 1.5]), { stroke: look.foam, width: 1.1, alpha: 0.34 * (1 - d / 125) }); } }
    if (line) g.line(top.map(([x, y]) => [x, y + 3.2]), { stroke: look.foam, thick: 5, alpha: 0.28, cap: "butt" }).line(top, { stroke: look.foam, thick: 1.9, cap: "butt" });
  });
}
/** How fast water leaves a hole `head` units below the surface, in units per second (Torricelli), and the arc it follows. to: y where it lands. */
export const GRAV = 981, speedAt = (head) => Math.sqrt(2 * GRAV * Math.max(0, head));
export const jetPath = (from, v, to, side = 1, n = 40) => { const T = Math.sqrt((2 * Math.max(0.01, to - from[1])) / GRAV); return range(n + 1, (i) => { const s = (i / n) * T; return [from[0] + side * v * s, from[1] + (GRAV * s * s) / 2]; }); };
/** A stream in the air along a path that starts at speed v. It thins as it speeds up, because the same water passes every point each second.
 *  { thick, v, t, until: 0-1, cut: where it starts breaking into drops 0-1 } */
export function jet(g, look, pts, o = {}) {
  const { thick = 12, v = 300, t = 0, until = 1, alpha: a = 1, broken = 0.72 } = o; if (until <= 0) return g; const L = length(pts), p = upto(pts, until); if (p.length < 2) return g;
  const v2 = v * v, wide = (q, u) => thick * (v2 / (v2 + 2 * GRAV * Math.max(0, q[1] - pts[0][1]))) ** 0.25 * (1 + 0.1 * Math.sin(u * L * 0.11 - t * 16) * part(u, 0.1, 0.6)), side = (s) => p.map((q, i) => { const d = unit(sub(p[Math.min(i + 1, p.length - 1)], p[Math.max(i - 1, 0)])), u = i / (pts.length - 1); return add(q, perp(d), s * wide(q, u) / 2); });
  const A = side(-1), B = side(1), b = boxOf(p);
  g.poly([...A, ...[...B].reverse()], { fill: mix(look.water, look.foam, 0.3), stroke: look.edge, width: 1, alpha: a });
  g.line(A.map((q, i) => P(q, B[i], 0.26)), { stroke: look.foam, thick: thick * 0.16, alpha: 0.95 * a }).line(A.map((q, i) => P(q, B[i], 0.72)), { stroke: look.deep, thick: thick * 0.14, alpha: 0.5 * a, dash: [26, 15, 9, 13], dashAt: -t * 210 });
  if (L > 90) for (let i = 0; i < 12; i++) { const u = broken + (1 - broken) * ((hash(i, 2) + t * 1.4) % 1); if (u > until) continue; const q = along(pts, u), k = part(u, broken, 1); g.circle(add(q.p, perp(q.dir), (hash(i, 5) - 0.5) * thick * (1 + 2.4 * k)), thick * (0.1 + 0.13 * hash(i, 8)), { fill: look.foam, alpha: a * 0.9 }); }
  return g;
}
/** Where falling water meets a surface: drops thrown up on real arcs, over and over, and foam. size about 10 to 40. */
export function splash(g, look, at, o = {}) {
  const { size = 20, t = 0, alpha: a = 1, n = 16 } = o; if (a <= 0) return g;
  g.with({ at, alpha: a }, () => { for (let i = 0; i < 9; i++) { const x = (i / 4 - 1) * size * 0.75, r = size * (0.13 + 0.13 * Math.abs(Math.sin(i * 2.1 + t * 7))); g.ellipse([x, 0], r * 1.7, r, { fill: look.foam, alpha: 0.8 }); }
    for (let i = 0; i < n; i++) { const T = 0.42 + hash(i, 4) * 0.3, u = ((t + hash(i, 9)) % T) / T, vx = (hash(i, 6) - 0.5) * size * 4.4, h = size * (0.7 + 1.5 * hash(i, 7)); g.circle([vx * u, -4 * h * u * (1 - u)], size * (0.045 + 0.05 * hash(i, 8)), { fill: look.foam, alpha: 0.95 }); } });
  return g;
}
/** Rings running out from where a drop fell. u: 0 at the moment it lands, 1 when they are gone. flat: height over width of the surface as seen. */
export function rings(g, look, at, r, u, flat = 0.16) { if (u > 0 && u < 1) for (let k = 0; k < 3; k++) { const v = clamp(u * 1.25 - k * 0.12); if (v > 0) g.ellipse(at, r * v, r * v * flat, { stroke: look.foam, thick: 2.4 * (1 - v) + 0.6, alpha: (1 - v) * 0.95 }); } return g; }
/** Air rising through water inside a box [x0, y0, x1, y1]. */
export function bubbles(g, look, [x0, y0, x1, y1], o = {}) { const { n = 14, t = 0, r = 3, alpha: a = 0.8 } = o; for (let i = 0; i < n; i++) { const u = (hash(i, 1) + t * (0.09 + 0.09 * hash(i, 2))) % 1, k = r * (0.45 + 0.9 * hash(i, 3)), q = [lerp(x0 + k, x1 - k, hash(i, 4)) + Math.sin(u * 14 + i) * 2.4, lerp(y1, y0, u)]; g.circle(q, k, { fill: alpha(look.foam, 0.25), stroke: look.foam, width: 0.9, alpha: a * Math.min(1, u * 8, (1 - u) * 8) }).circle(add(q, [-0.3 * k, -0.35 * k]), k * 0.24, { fill: look.foam, alpha: a }); } return g; }
/** Drain smell drifting along a path and fading out at its end. */
export function smell(g, look, pts, o = {}) {
  const { t = 0, n = 4, size = 13, alpha: a = 0.8 } = o, L = length(pts), c = mix(look.brass, look.ink, 0.45), half = (size * 1.7) / L, smoothed = range(80, (i) => along(pts, i / 79).p).map((p, i, q) => [0, 1].map((k) => { let m = 0; for (let j = -4; j <= 4; j++) m += q[clamp(i + j, 0, 79)][k]; return m / 9; }));
  for (let i = 0; i < n; i++) { const u = lerp(half, 1 - half, (i / n + t * 0.05) % 1), wisp = (f) => range(25, (k) => { const w = u + (k / 12 - 1) * half * f, p = along(smoothed, w); return add(p.p, perp(p.dir), Math.sin((w * L * TAU) / (size * 2.2)) * size * 0.3); }); for (const [k, b, f] of [[0.7, 0.1, 0.9], [0.4, 0.18, 0.95], [0.15, 0.9, 1]]) g.line(wisp(f), { stroke: c, thick: size * k, alpha: a * b * Math.min(1, u * 6, (1 - u) * 6), cap: "round" }); }
  return g;
}

// ---- 2. The red drop
/** The drop to follow, once the dye has mixed all the way through it. It stays round, because falling drops are. r: 9.5 at full scale; pass Math.max(9.5, 7 * g.px) in wide views. */
export function drop(g, look, at, r = 9.5, o = {}) {
  const { alpha: a = 1, glow = 1 } = o; if (a <= 0) return g;
  if (glow) g.glow(at, r * 3.6, look.dye, 0.4 * glow * a);
  return g.with({ at, alpha: a }, () => g.circle([0, 0], r, { fill: g.radial([0, 0], r * 1.02, [[0, shade(look.dye, 0.36)], [0.42, look.dye], [0.84, shade(look.dye, -0.22)], [1, shade(look.dye, -0.3)]], [r * 0.3, r * 0.34]), stroke: look.edge, width: 1.2 }).ellipse([-r * 0.36, -r * 0.42], r * 0.27, r * 0.17, { fill: look.foam, alpha: 0.95 }, -0.7));
}
/** Outline of a drop hanging from a round mouth, from the balance of its weight against its skin (the Young-Laplace equation).
 *  Returns half of it as [half-width, height below the mouth], from the mouth down to the tip. weigh: 0.25 a thin neck, 0.42 a thick one. Scaled so its widest half-width is 1. */
const memo = new Map();
export function pendant(weigh = 0.36) {
  const key = Math.round(clamp(weigh, 0.22, 0.42) * 200); if (memo.has(key)) return memo.get(key);
  let x = 0, z = 0, f = 0, wide = 0, neck = 0; const pts = [[0, 0]], ds = 0.004, bo = key / 200;
  for (let i = 1; i < 2400; i++) { const k = 2 - bo * z - (x > 1e-6 ? Math.sin(f) / x : 1); f += k * ds; x += Math.cos(f) * ds; z += Math.sin(f) * ds; if (i % 14 === 0) pts.push([x, z]); if (x > wide) wide = x; else if (!neck && f < Math.PI / 2) neck = x; if (neck && x > neck * 1.12) break; }
  const top = z, out = pts.map(([a, b]) => [a / wide, (top - b) / wide]).reverse(); memo.set(key, out); return out;
}
/** A curl of dye let into still water: a small disk of dye carried by a sinking pair of eddies. Computed once. Units: the drop's radius is 1, center 0,0. */
let PLUME;
function plume() {
  if (PLUME) return PLUME;
  const eddies = [[-0.24, -0.72, -0.8], [0.25, -0.78, 1.08], [-0.1, -1.9, -0.27], [0.1, -1.9, 0.3]], S = 0.2, core = 0.12, vel = (p) => { let u = 0, v = 0; for (const e of eddies) { const x = p[0] - e[0], y = p[1] - e[1], k = (e[2] * S) / (x * x + y * y + core * core); u += y * k; v -= x * k; } return [u, v]; };
  const disk = (r, c, n, ry = r) => range(n, (i) => [c[0] + r * Math.cos((i / n) * TAU), c[1] + ry * Math.sin((i / n) * TAU)]), loops = [disk(0.33, [0, -0.86], 900), disk(0.22, [0.01, -0.86], 560), disk(0.11, [0, -0.86], 320), disk(0.075, [0, -1.95], 460, 1.3)], keep = [];
  for (let step = 0; step <= 100; step++) {
    if (step % 5 === 0) keep.push(loops.map((l) => l.slice()));
    const dt = 0.035, move = (p) => { const a = vel(p), b = vel(add(p, a, dt / 2)); return add(p, b, dt); };
    for (let i = 0; i < loops.length; i++) loops[i] = loops[i].map(move);
    const ve = eddies.map((e, i) => { let u = 0, v = 0; eddies.forEach((f, j) => { if (i === j) return; const x = e[0] - f[0], y = e[1] - f[1], k = (f[2] * S) / (x * x + y * y + core * core); u += y * k; v -= x * k; }); return [u, v]; }); eddies.forEach((e, i) => { e[0] += ve[i][0] * dt; e[1] += ve[i][1] * dt; });
  }
  return (PLUME = keep);
}
/** A clear drop with a curl of dye inside it, for looking at from very close. at: the middle of the ball. r: its radius.
 *  { free: 0 hanging, 0.5 about to let go, on a thin neck that reaches 2.3 r above the middle, 1 a falling ball; mixed: 0 a curl, 1 red all through; age: how far the curl has grown (0.15 to 0.7 looks best); t } */
const NECK = through([[0.84, -2.32], [0.72, -2.2], [0.5, -2.02], [0.3, -1.82], [0.165, -1.6], [0.12, -1.42], [0.14, -1.27], [0.25, -1.1], [0.44, -0.93], [0.66, -0.75], [0.86, -0.5], [0.975, -0.2], [0.995, 0.08], [0.93, 0.38], [0.76, 0.66], [0.5, 0.87], [0.25, 0.97], [0, 1]], 6);
export function hanging(g, look, at, r, o = {}) {
  const { free = 0, mixed = 0, age = 0.7, t = 0, weigh = 0.36 } = o, n = 110, base = pendant(weigh), body = base.reduce((m, p) => (p[0] > m[0] ? p : m), [0, 0]), first = base.map(([x, y]) => [x, y - body[1]]), ball = range(n + 1, (i) => { const a = -Math.PI / 2 + (i / n) * Math.PI; return [Math.cos(a), Math.sin(a)]; });
  const even = (h) => range(n + 1, (i) => along(h, i / n).p), A = free < 0.5 ? even(first) : even(NECK), B = free < 0.5 ? even(NECK) : ball, f = smooth(free < 0.5 ? free * 2 : free * 2 - 1), q = 0.008 * Math.sin(t * 1.9), H = A.map((p, i) => [lerp(p[0], B[i][0], f) * (1 + q), lerp(p[1], B[i][1], f) * (1 - q)]);
  const put = ([x, y]) => [at[0] + x * r, at[1] + y * r], shape = [...H.map(put), ...H.slice(0, -1).reverse().map(([x, y]) => put([-x, y]))];
  g.glow(add(at, [0, r * 0.1]), r * 2.3, look.water, 0.3);
  g.poly(shape, { fill: g.linear(put([-0.8, -1.1]), put([0.75, 0.95]), [[0, shade(look.deep, -0.34)], [0.42, look.deep], [0.8, look.water], [1, shade(look.water, 0.55)]]) });
  g.with({ clip: shape }, () => {
    // light gathers on the side away from the lamp
    g.circle(put([0.34, 0.42]), r * 0.95, { fill: g.radial(put([0.34, 0.42]), r * 0.95, [[0, alpha(look.foam, 0.5)], [0.4, alpha(look.water, 0.4)], [1, alpha(look.water, 0)]]) });
    const all = plume(), q = clamp(age) * (all.length - 1), i = Math.min(all.length - 2, Math.floor(q)), u = q - i, curl = (l) => all[i][l].map((p, k) => P(p, all[i + 1][l][k], u));
    [[3, 0.55, -0.06], [0, 0.5, 0], [1, 0.62, 0], [2, 0.85, 0.16]].forEach(([l, a, k]) => g.poly(curl(l).map(put), { fill: shade(look.dye, k), alpha: a * (1 - 0.5 * mixed), stroke: shade(look.dye, 0.36), width: 0.8 }));
    if (mixed > 0) g.poly(shape, { fill: g.radial(at, r * 1.2, [[0, shade(look.dye, 0.3)], [0.5, look.dye], [1, shade(look.dye, -0.26)]], put([0.32, 0.36])), alpha: mixed });
    // the skin: it darkens toward the rim, and light collects in a crescent at the bottom
    for (let i = 0; i < 14; i++) g.poly(shape, { stroke: shade(look.deep, -0.6), thick: r * lerp(0.05, 0.46, (i / 13) ** 1.3), alpha: 0.05 });
    const rim = [...H, ...H.slice(0, -1).reverse().map(([x, y]) => [-x, y])], m = 41, low = range(m, (i) => rim[Math.round(lerp(n * 0.7, n * 1.12, i / (m - 1)))]); g.poly([...low.map((p) => put([p[0] * 0.94, p[1] * 0.94])), ...low.map((p, i) => { const w = 0.07 * Math.sin((i / (m - 1)) * Math.PI) ** 0.8; return put([p[0] * (0.94 - w), p[1] * (0.94 - w)]); }).reverse()], { fill: look.foam, alpha: 0.75 });
    // the window it reflects
    const pane = (a, b, c, d) => [...range(9, (k) => put(polar(c, lerp(a, b, k / 8)))), ...range(9, (k) => put(polar(d, lerp(b, a, k / 8))))]; const shine = g.linear(put([-0.8, -0.3]), put([-0.3, -0.7]), [[0, alpha(look.foam, 0.95)], [1, alpha(look.foam, 0.7)]]); g.poly(pane(3.42, 3.76, 0.82, 0.64), { fill: shine }).poly(pane(3.82, 4.12, 0.82, 0.64), { fill: shine });
  });
  return g.poly(shape, { stroke: mix(look.water, look.foam, 0.55), width: 1.4 });
}

// ---- 3. Pipes
/** Rounds the corners of a path, so a pipe can be written as a few points. */
export function bend(pts, r = 34, n = 10) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) { const a = unit(sub(pts[i - 1], pts[i])), b = unit(sub(pts[i + 1], pts[i])), h = Math.acos(clamp(a[0] * b[0] + a[1] * b[1], -1, 1)) / 2, k = Math.min(r / Math.tan(h), dist(pts[i - 1], pts[i]) * 0.5, dist(pts[i + 1], pts[i]) * 0.5), A = add(pts[i], a, k), B = add(pts[i], b, k), R = k * Math.tan(h), c = add(pts[i], unit(add(a, b)), R / Math.sin(h)); if (h > 1.55) { out.push(pts[i]); continue; } let a0 = Math.atan2(A[1] - c[1], A[0] - c[0]), a1 = Math.atan2(B[1] - c[1], B[0] - c[0]); if (a1 - a0 > Math.PI) a1 -= TAU; if (a0 - a1 > Math.PI) a1 += TAU; for (let j = 0; j <= n; j++) out.push(polar(R, lerp(a0, a1, j / n), c)); }
  out.push(pts.at(-1)); return out.filter((p, i) => !i || dist(p, out[i - 1]) > 0.01);
}
/** The same path moved sideways by d (to its left when d < 0). */
export const offset = (pts, d) => pts.map((p, i) => { const a = i ? unit(sub(p, pts[i - 1])) : null, b = i < pts.length - 1 ? unit(sub(pts[i + 1], p)) : null, u = a && b ? unit(add(a, b)) : a ?? b, k = a && b ? Math.max(0.35, u[0] * a[0] + u[1] * a[1]) : 1; return add(p, perp(u), d / k); });
/** The closed outline of a path with a width: the inside of a pipe, for clipping. */
export const outline = (pts, wide) => [...offset(pts, -wide / 2), ...offset(pts, wide / 2).reverse()];
/** A pipe cut open along its length, so the water in it shows. pts from bend().
 *  { bore: 30, wall: 5, from: y of the free surface feeding it (sets the color), level: fill only up to this y, between: [from, to] along its length, 0-1 (a trap, a siphon losing its prime), full: 0-1 how much of its length is wet, flow: speed of the streaks, t, color } */
export function pipe(g, look, pts, o = {}) {
  const { bore = 30, wall = 5, color = look.iron, from = pts[0][1], over = 420, level, between, full = 1, flow = 0, t = 0, cap = "butt" } = o, W = bore + 2 * wall;
  g.line(pts, { stroke: look.edge, thick: W + 2.4 * g.px, cap }).line(pts, { stroke: color, thick: W, cap });
  const lit = pts.length > 1 && (() => { const d = unit(sub(pts.at(-1), pts[0])); return perp(d)[0] + perp(d)[1] > 0 ? -1 : 1; })(), s = bore / 2 + wall / 2;
  g.line(offset(pts, lit * s), { stroke: shade(color, 0.42), thick: wall * 0.42, cap }).line(offset(pts, -lit * s), { stroke: shade(color, -0.3), thick: wall * 0.5, cap });
  g.line(pts, { stroke: look.edge, thick: bore + 2 * g.px, cap }).line(pts, { stroke: mix(look.ground, look.edge, 0.55), thick: bore, cap });
  if (full > 0) {
    const wet = full < 1 ? upto(pts, full) : pts, paint = depth(g, look, from, over), fill = () => g.line(wet, { stroke: paint, thick: bore, cap });
    if (level != null) { const b = boxOf(pts); g.with({ clip: outline(between ? upto(pts, between[1]).slice(between[0] > 0 ? along(pts, between[0]).i : 0) : pts, bore) }, () => water(g, look, [b[0] - bore, level - 4, b[2] + bore, b[3] + bore], { level, from: o.from ?? level, over, t, amp: 0.7, glints: 0 })); }
    else fill();
    if (level == null) g.line(offset(wet, lit * bore * 0.3), { stroke: look.foam, thick: bore * 0.07, alpha: 0.32, cap });
    if (flow) for (const [k, d, a] of [[-0.24, [22, 40, 9, 31], 0.5], [0.06, [34, 52, 12, 27], 0.6], [0.3, [15, 33, 26, 48], 0.4]]) g.line(offset(wet, k * bore), { stroke: look.foam, thick: bore * 0.045, alpha: a, dash: d, dashAt: -t * flow * (1 - k * k * 2) - k * 90 });
  }
  return g;
}
/** Anything turned on a lathe, seen from the side. profile: [[radius, distance along the axis], ...]. at: where the axis starts. rot 0 runs down the page. */
export function turned(g, look, profile, color, o = {}) {
  const { at = [0, 0], rot = 0, shine = 1 } = o;
  return g.with({ at, rot, alpha: o.alpha }, () => {
    for (let i = 1; i < profile.length; i++) { const [r0, a] = profile[i - 1], [r1, b] = profile[i]; if (Math.abs(b - a) < 0.01) continue; const m = Math.max(r0, r1), k = clamp((r1 - r0) / Math.abs(b - a), -1, 1) * Math.sign(b - a) * 0.16; g.poly([[-r0, a - 0.05], [r0, a - 0.05], [r1, b + 0.05], [-r1, b + 0.05]], { fill: round(g, [-m, 0], [m, 0], shade(color, k), shine) }); }
    g.line(profile.slice(1, -1).filter(([r, a], i) => { const p = unit(sub(profile[i + 1], profile[i])), q = unit(sub(profile[i + 2], profile[i + 1])); return p[0] * q[0] + p[1] * q[1] < 0.93 && r > 0.3; }).map(([r, a]) => [[-r, a], [r, a]]), { stroke: look.edge, width: 0.9, alpha: 0.75, cap: "butt" });
    g.poly([...profile.map(([r, a]) => [-r, a]), ...[...profile].reverse()], { stroke: look.edge, width: o.width ?? 1.2 });
  });
}
/** A brass joint around a pipe. dir: the way the pipe runs. */
export const collar = (g, look, at, dir = [0, 1], o = {}) => { const { r = 27, long = 20, color = look.brass } = o; return turned(g, look, [[r - 5, -long / 2 - 5], [r - 5, -long / 2], [r, -long / 2], [r, long / 2], [r - 5, long / 2], [r - 5, long / 2 + 5]], color, { at, rot: Math.atan2(dir[1], dir[0]) - Math.PI / 2 }); };
/** A tap on the side of a pipe. at: a point on the pipe's center line. side: 1 to the right. kind "out" sends the water level, "down" has a bent spout.
 *  open: 0-1 raises the handle. tapMouth gives the middle of its mouth. */
export const tapMouth = (at, side = 1, kind = "out") => (kind === "out" ? [at[0] + side * 82, at[1]] : [at[0] + side * 87, at[1] + 34]);
export function tap(g, look, at, o = {}) {
  const { side = 1, kind = "out", open = 1 } = o;
  return g.with({ at, scale: [side, 1] }, () => {
    if (kind === "down") { const s = bend([[50, 0], [87, 0], [87, 32]], 26); tube(g, look, s, 21, look.brass); turned(g, look, [[10.5, 0], [13, 0], [13, 6], [11, 8]], look.brass, { at: [87, 27] }); }
    else turned(g, look, [[10, 0], [10, 16], [12.5, 17], [12.5, 22], [9, 23], [8, 30]], look.brass, { at: [52, 0], rot: -Math.PI / 2 });
    turned(g, look, [[13, 0], [13, 5], [9.5, 6], [9.5, 16]], look.brass, { at: [18, 0], rot: -Math.PI / 2 });
    const lift = 5 * open; turned(g, look, [[2.6, 0], [2.6, 20 + lift]], look.iron, { at: [45, -36 - lift] });
    turned(g, look, [[7, -20], [8, -19], [8, -14], [12, -13], [15, -6], [16, 0], [15, 7], [11, 13], [5, 15]], look.brass, { at: [45, 0] });
    g.rect(27, -40 - lift, 36, 6.4, { r: 3.2, fill: round(g, [0, -40 - lift], [0, -33.6 - lift], look.brass), stroke: look.edge, width: 1.1 }); for (const x of [27, 63]) g.circle([x, -36.8 - lift], 4.8, { fill: g.radial([x, -36.8 - lift], 5, [[0, shade(look.brass, 0.6)], [0.5, look.brass], [1, shade(look.brass, -0.4)]], [x - 1.6, -38.6 - lift]), stroke: look.edge, width: 1.1 });
  });
}

// ---- 4. Valves
/** A float valve. Water comes down a pipe and out of its mouth. A brass ball rides on the water in the tank, and as it rises its arm lifts a plug against the mouth.
 *  at: the middle of the pipe's mouth. side: 1 puts the ball to the right. arm: from pivot to ball. level: y of the water. shut: the level that closes it (default: when the arm lies flat).
 *  floatPose(o) gives { open: 0-1, a: angle of the arm, ball: [x, y], pivot } without drawing. floatValve draws it, with the water it lets through, and returns the same. */
const BALL = 34, RIDE = 7, SHORT = 30; // the ball's radius, how far its center rides above the water, and where on the arm the plug sits
export const floatPose = ({ at, side = 1, arm = 215, level, shut }) => { const pivot = [at[0] - side * SHORT, at[1] + 36], full = shut ?? pivot[1] + RIDE, ang = (y) => Math.asin(clamp((y - RIDE - pivot[1]) / arm, -0.95, 0.95)), a0 = ang(full), a = Math.max(a0, ang(level)); return { a, a0, open: clamp((a - a0) / 0.4), pivot, ball: [pivot[0] + side * arm * Math.cos(a), pivot[1] + arm * Math.sin(a)] }; };
export function floatValve(g, look, o) {
  const { at, side = 1, t = 0 } = o, q = floatPose({ ...o, level: o.level + wave(o.at[0] + side * 185, t, 1.2) }), { pivot: v, ball: b, a } = q, drops = SHORT * (Math.sin(a) - Math.sin(q.a0)), plug = [at[0], at[1] + 2 + drops], dir = [side * Math.cos(a), Math.sin(a)], open = floatPose(o).open;
  // water squeezing out around the plug
  if (open > 0.02) for (const s of [-1, 1]) jet(g, look, jetPath([at[0] + s * 15, at[1] + 4 + drops * 0.4], 34 + 40 * open, o.level, s), { v: 170, thick: 2 + 8 * open, t: t + s, broken: 0.8 });
  // the strap that carries the pivot
  g.poly([[v[0] - 6, at[1] - 26], [v[0] + 6, at[1] - 26], [v[0] + 7, v[1] + 4], [v[0] - 7, v[1] + 4]], { fill: shade(look.iron, 0.05), stroke: look.edge, width: 1.2 });
  // the plug stands on the arm
  turned(g, look, [[4, 12], [4, 34]], look.iron, { at: plug }); turned(g, look, [[14, 0], [17, 3], [17, 7], [11, 13]], shade(look.timber, -0.5), { at: plug, shine: 0.6 });
  const rod = [add(v, dir, -12), add(b, dir, -BALL * 0.9)]; g.line(rod, { stroke: look.edge, thick: 9 + 2.4 * g.px }).line(rod, { stroke: shade(look.brass, -0.2), thick: 9 }).line(offset(rod, -side * 1.8), { stroke: shade(look.brass, 0.5), thick: 2.4 });
  g.circle(v, 8.5, { fill: look.iron, stroke: look.edge, width: 1.2 }).circle(v, 3, { fill: shade(look.iron, -0.6) });
  turned(g, look, [[5, 0], [9, 2], [9, 12], [6, 15]], look.brass, { at: add(b, dir, -BALL - 10), rot: Math.atan2(dir[1], dir[0]) - Math.PI / 2 });
  g.circle(b, BALL, { fill: g.radial(b, BALL * 1.02, [[0, shade(look.brass, 0.82)], [0.16, shade(look.brass, 0.42)], [0.55, look.brass], [0.86, shade(look.brass, -0.38)], [1, shade(look.brass, -0.2)]], [b[0] - 12, b[1] - 14]), stroke: look.edge, width: 1.3 });
  g.with({ at: b, rot: Math.atan2(dir[1], dir[0]) }, () => g.line(range(21, (i) => { const u = -Math.PI / 2 + (i / 20) * Math.PI; return [4.5 * Math.cos(u), BALL * Math.sin(u)]; }), { stroke: look.edge, width: 1, alpha: 0.6 }));
  return q;
}
/** A hinged flap, the moving part of a check valve. hinge: where it swings. long: its length. a: its angle in radians when shut (0 points right, PI/2 points down). open: 0-1, swinging by `swing` (use a negative number to swing the other way). */
export const flapTip = (hinge, long, a, open, swing = 1) => polar(long, a + open * swing, hinge);
export function flap(g, look, hinge, long, a, open, o = {}) {
  const { swing = 1, thick = 7, color = look.brass, face = 1 } = o;
  g.with({ at: hinge, rot: a + open * swing }, () => { g.rect(0, -thick / 2, long, thick, { r: 2, fill: g.linear([0, -thick / 2], [0, thick / 2], [[0, shade(color, 0.45)], [0.4, color], [1, shade(color, -0.35)]]), stroke: look.edge, width: 1.2 }); g.rect(long * 0.16, face * thick / 2 - (face < 0 ? 4 : 0), long * 0.8, 4, { r: 1.5, fill: shade(look.timber, -0.42), stroke: look.edge, width: 0.9 }); g.rect(long * 0.44, face > 0 ? -thick / 2 - 4.5 : thick / 2, long * 0.2, 4.5, { fill: shade(color, -0.12), stroke: look.edge, width: 0.9 }); });
  return g.circle(hinge, thick * 0.95, { fill: g.radial(hinge, thick, [[0, shade(color, 0.5)], [0.6, color], [1, shade(color, -0.4)]], add(hinge, [-2, -2.4])), stroke: look.edge, width: 1.2 }).circle(hinge, thick * 0.32, { fill: look.edge });
}

// ---- 5. Vessels
/** An open vessel cut through the middle: a basin, a tank, a tub, a pair of joined tubes. inside: the inner surface as a path from one rim, down and around, to the other.
 *  { level, t, amp, wall: 12, color, from, over, lip: rolled rims, back: tint of the empty inside }. Draw what floats in it afterwards. */
export function pan(g, look, inside, o = {}) {
  const { wall = 12, color = look.porcelain, level, t = 0, amp = 1.4, lip = true, back = true } = o, m = inside.reduce((a, p) => add(a, p, 1 / inside.length), [0, 0]), out = (s) => offset(inside, s), s = (() => { const i = inside.length >> 1, a = out(1)[i]; return dist(a, m) > dist(inside[i], m) ? 1 : -1; })(), mid = out(s * wall / 2);
  if (back) g.poly(inside, { fill: mix(look.ground, look.edge, 0.42) });
  if (level != null) water(g, look, [...inside], { level, t, amp, from: o.from, over: o.over, glints: o.glints });
  g.line(mid, { stroke: look.edge, thick: wall + 2.4 * g.px, cap: "butt" }).line(mid, { stroke: color, thick: wall, cap: "butt" }).line(out(s * wall * 0.2), { stroke: shade(color, 0.5), thick: wall * 0.16, cap: "butt", alpha: 0.8 }).line(out(s * wall * 0.84), { stroke: shade(color, -0.3), thick: wall * 0.3, cap: "butt" });
  if (lip) for (const p of [mid[0], mid.at(-1)]) g.circle(p, wall * 0.78, { fill: g.radial(p, wall * 0.8, [[0, shade(color, 0.6)], [0.5, color], [1, shade(color, -0.26)]], add(p, [-wall * 0.24, -wall * 0.3])), stroke: look.edge, width: 1.2 });
  return g;
}
/** A round glass vessel seen from slightly above. at: the middle of its base. profile: [[half-width, height], ...] from base to rim, or { r, h } for a plain cylinder. Its corners stay sharp, so pass through(profile, 8) for a round-bellied vase.
 *  { level: height of the water above the base, t, part: "back" | "front" }. Draw the back, then what is inside, then the front. */
const FLAT = 0.13;
export function jar(g, look, at, o = {}) {
  const prof = o.profile ?? [[o.r ?? 60, 0], [o.r ?? 60, o.h ?? 160]], { level = 0, t = 0, part: which } = o, top = prof.at(-1), base = prof[0], rAt = (h) => { for (let i = 1; i < prof.length; i++) if (h <= prof[i][1]) return lerp(prof[i - 1][0], prof[i][0], clamp((h - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1] || 1))); return top[0]; };
  const cup = (r, y, a, b, n = 40) => range(n + 1, (i) => [r * Math.cos(lerp(a, b, i / n)), y + r * FLAT * Math.sin(lerp(a, b, i / n))]), side = (h0, h1) => { const hs = [h0, ...prof.map((q) => q[1]).filter((h) => h > h0 && h < h1), h1]; return hs.map((h) => [rAt(h), -h]); };
  const body = (h) => { const R = side(0, h); return [...cup(base[0], 0, Math.PI, 0), ...R, ...cup(rAt(h), -h, 0, Math.PI), ...R.map(([x, y]) => [-x, y]).reverse()]; }, edge = mix(look.water, look.foam, 0.5), r = rAt(level);
  return g.with({ at }, () => {
    if (which !== "front") {
      g.shadow([base[0] * 0.2, base[0] * 0.05], base[0] * 1.5, base[0] * 0.26, 0.5); g.poly(body(top[1]), { fill: alpha(look.water, 0.1) }).ellipse([0, -top[1]], top[0], top[0] * FLAT, { stroke: edge, width: 1.1, alpha: 0.7 });
      if (level > 1) { const R = side(0, level); g.poly([...cup(base[0], 0, Math.PI, 0), ...R, ...R.map(([x, y]) => [-x, y]).reverse()], { fill: depth(g, look, -level, o.over ?? 420, 0.94) }); g.ellipse([0, -level], r, r * FLAT, { fill: mix(shade(look.water, 0.35), look.foam, 0.25), stroke: look.foam, width: 1.3 }); }
      g.ellipse([0, 0], base[0], base[0] * FLAT, { stroke: edge, width: 1, alpha: 0.45 });
    }
    if (which !== "back") {
      const R = side(0, top[1]), at2 = (k) => R.map(([x, y]) => [x * k, y - (base[0] - Math.abs(x * k)) * 0]);
      g.poly([...at2(-0.86), ...at2(-0.68).reverse()], { fill: look.foam, alpha: 0.2 }).line(at2(0.86), { stroke: look.foam, width: 1.4, alpha: 0.4 });
      g.line([...R.map(([x, y]) => [-x, y]).reverse(), ...cup(base[0], 0, Math.PI, 0), ...R], { stroke: edge, width: 1.8 }).line(cup(top[0], -top[1], 0, Math.PI), { stroke: look.foam, width: 1.8 }).line(cup(r, -level, 0, Math.PI), { stroke: look.foam, width: 1.2, alpha: level > 1 ? 0.6 : 0 });
    }
  });
}
/** Heights of the hoops on a timber tank, as depths below the water, so that every hoop holds back the same share of the push. That is why they crowd together at the bottom. */
export const hoops = (deep, n = 9) => range(n, (i) => { const a = Math.sqrt(i / n), b = Math.sqrt((i + 1) / n); return (deep * (2 / 3) * (b ** 3 - a ** 3)) / (b * b - a * a); });
/** A round timber tank bound with iron hoops, seen from slightly above. at: the middle of its floor. r, h. level: depth of the water.
 *  cut: [from, to] in parts of the half-width (-1 to 1) opens the front, or null for a whole tank. n: number of hoops. The hoops are placed by hoops(level).
 *  part "back" paints everything behind and in the water. Draw what is inside, then part "front". */
export function vat(g, look, at, o = {}) {
  const { r = 175, h = 310, level = 265, cut = null, n = 9, t = 0, part: which, staves = 26 } = o, wall = o.wall ?? 11, flat = o.flat ?? 0.12, cyl = (rr, y, a, b, m = 40) => range(m + 1, (i) => { const q = lerp(a, b, i / m); return [rr * Math.cos(q), y + rr * flat * Math.sin(q)]; }), ang = (k) => Math.acos(clamp(k, -1, 1)), W = look.timber, ri = r - wall, bands = o.bands ?? hoops(level, n).map((d) => level - d), hw = o.band ?? 7;
  const plank = (a0, a1, y0, y1, rr, tone) => g.poly([...cyl(rr, y0, a0, a1, 3), ...cyl(rr, y1, a0, a1, 3).reverse()], { fill: tone, stroke: tone, width: 0.6 });
  return g.with({ at }, () => {
    if (which !== "front") {
      g.shadow([r * 0.12, r * flat * 0.6], r * 1.25, r * 0.2, 0.5);
      if (cut) {
        const a0 = ang(cut[0]), a1 = ang(cut[1]);
        g.poly([...cyl(ri, -h, Math.PI, TAU), ...cyl(ri, 0, 0, Math.PI)], { fill: shade(W, -0.5) });
        for (let i = 0; i < staves; i++) { const p = Math.PI + (i / staves) * Math.PI, q = Math.PI + ((i + 1) / staves) * Math.PI, k = Math.sin((p + q) / 2 - Math.PI) * 0.1 + (hash(i, 3) - 0.5) * 0.09 - 0.36; plank(p, q, -h, 0, ri, shade(W, k)); }
        g.line(range(staves + 1, (i) => { const p = Math.PI + (i / staves) * Math.PI; return [[ri * Math.cos(p), -h + ri * flat * Math.sin(p)], [ri * Math.cos(p), ri * flat * Math.sin(p)]]; }), { stroke: look.edge, width: 0.8, alpha: 0.5 });
        g.ellipse([0, 0], ri, ri * flat, { fill: shade(W, -0.42), stroke: look.edge, width: 1 });
        // the water, with its flat top and its body in front of the back wall
        g.poly([...cyl(ri, -level, Math.PI, 0), ...cyl(ri, 0, 0, Math.PI)], { fill: depth(g, look, -level, o.over ?? 420, 0.93) }).ellipse([0, -level], ri, ri * flat, { fill: g.linear([-ri, 0], [ri, 0], [[0, shade(look.water, 0.62)], [0.5, shade(look.water, 0.34)], [1, shade(look.water, 0.5)]]), stroke: look.foam, width: 1.6 });
        for (let i = 0; i < 9; i++) { const y = -level + (hash(i, 2) - 0.5) * ri * flat * 1.4, x = (hash(i, 4) - 0.5) * ri * 1.2 + Math.sin(t * 0.4 + i) * 8, l = 14 + hash(i, 5) * 30; g.line(range(7, (k) => [x + (k / 6 - 0.5) * 2 * l, y + Math.sin(k + t + i) * 0.9]), { stroke: look.foam, width: 1.1, alpha: 0.55 }); }
      } else if (level > 0 && !o.lid) { g.ellipse([0, -h], r, r * flat, { fill: shade(W, -0.5), stroke: look.edge, width: 1.2 }); g.with({ clip: cyl(ri, -h, 0, TAU, 60) }, () => { g.ellipse([0, -level], ri, ri * flat, { fill: shade(look.water, 0.36), stroke: look.foam, width: 1.4 }); }); }
    }
    if (which !== "back") {
      const spans = cut ? [[ang(cut[0]), Math.PI], [0, ang(cut[1])]] : [[0, Math.PI]];
      for (const [a, b] of spans) {
        if (b - a < 0.02) continue; const m = Math.max(1, Math.round((staves * (b - a)) / Math.PI));
        for (let i = 0; i < m; i++) { const p = lerp(a, b, i / m), q = lerp(a, b, (i + 1) / m), c = (p + q) / 2, k = 0.16 * Math.cos(c - 2.2) ** 3 - 0.32 * Math.max(0, Math.cos(c)) - 0.05 + (hash(i, 6) - 0.5) * 0.12; plank(p, q, -h, 0, r, shade(W, k)); }
        g.line(range(m + 1, (i) => { const p = lerp(a, b, i / m); return [[r * Math.cos(p), -h + r * flat * Math.sin(p)], [r * Math.cos(p), r * flat * Math.sin(p)]]; }), { stroke: look.edge, width: 0.9, alpha: 0.6 });
        g.line(range(m * 2, (i) => { const p = lerp(a, b, (i + 0.35 + hash(i, 7) * 0.3) / (m * 2)), x = r * Math.cos(p), y = r * flat * Math.sin(p), s = hash(i, 8) * 0.6; return [[x, -h * (0.96 - s * 0.6) + y], [x, -h * (0.96 - s * 0.6) + y + h * (0.12 + 0.3 * hash(i, 9))]]; }), { stroke: shade(W, -0.45), width: 0.8, alpha: 0.4 });
        for (const y of bands) { const R = r + 1.6, band = (d0, d1) => [...cyl(R, -y + d0, a, b, 30), ...cyl(R, -y + d1, a, b, 30).reverse()]; g.poly(band(hw * 0.4, hw * 1.15), { fill: look.shadow, alpha: 0.4 }).poly(band(-hw / 2, hw / 2), { fill: g.linear([-r, 0], [r, 0], [[0, shade(look.iron, -0.4)], [0.2, shade(look.iron, 0.46)], [0.5, look.iron], [1, shade(look.iron, -0.55)]]), stroke: look.edge, width: 1.1 }); }
        g.line([cyl(r, -h, a, b), cyl(r, 0, a, b)], { stroke: look.edge, width: 1.3, cap: "butt" });
      }
      // the rim, and the sawn faces where the front has been cut away
      const rim = (a, b) => g.poly([...cyl(r, -h, a, b), ...cyl(ri, -h, a, b).reverse()], { fill: shade(W, 0.3), stroke: look.edge, width: 1.1 });
      if (cut) { rim(ang(cut[0]), TAU + ang(cut[1])); for (const k of cut) { const a = ang(k), s = Math.sign(k) || -1, x0 = ri * Math.cos(a), x1 = r * Math.cos(a), y0 = ri * flat * Math.sin(a), y1 = r * flat * Math.sin(a), w = Math.max(wall * 0.8, Math.abs(x1 - x0)), f = [[x0, -h + y0], [x0 + s * w, -h + y1], [x0 + s * w, y1], [x0, y0]]; g.poly(f, { fill: shade(W, 0.22), stroke: look.edge, width: 1.2 }).hatch(f, { stroke: shade(W, -0.4), gap: 6, alpha: 0.7 }); if (s > 0) for (const y of bands) g.rect(x0 + w, -y + y1 - hw / 2, 5, hw, { fill: shade(look.iron, 0.2), stroke: look.edge, width: 1 }); } }
      else rim(0, TAU);
      g.line(cut ? [cyl(ri, 0, ang(cut[1]), ang(cut[0]))] : [], { stroke: look.edge, width: 1.1, alpha: 0.6 });
    }
  });
}
/** A cast iron weight standing on something. at: the middle of its base. size: its width. The number is cast into it. */
export function weight(g, look, at, size = 60, text = "", o = {}) {
  const s = size / 60, c = o.color ?? look.iron;
  return g.with({ at, scale: s }, () => { g.shadow([4, 1], 40, 6, 0.45); g.line(range(21, (i) => polar(13, Math.PI + (i / 20) * Math.PI, [0, -50])), { stroke: look.edge, thick: 8 + 2.4 * g.px }).line(range(21, (i) => polar(13, Math.PI + (i / 20) * Math.PI, [0, -50])), { stroke: shade(c, 0.1), thick: 8 }); g.poly([[-30, 0], [-30, -5], [-25, -40], [-21, -46], [21, -46], [25, -40], [30, -5], [30, 0]], { fill: round(g, [-30, 0], [30, 0], c, 0.8), stroke: look.edge, width: 1.3 }).line([[-29, -7], [29, -7]], { stroke: look.edge, width: 0.9, alpha: 0.6 }).line([[-25, -40], [25, -40]], { stroke: shade(c, 0.6), width: 1, alpha: 0.7 }); if (text) g.type(String(text), [0, -23], 17, { fill: shade(c, -0.62), weight: 600 }).type(String(text), [0.5, -22.3], 17, { fill: shade(c, 0.5), weight: 600, alpha: 0.35 }); });
}
/** A pressure gauge on a short stem. at: the bottom of the stem. value and max set the needle. */
export function gauge(g, look, at, o = {}) {
  const { r = 40, value = 0, max = 10, unit: u = "", marks = 5 } = o, c = [at[0], at[1] - r - 16], a = (v) => lerp(-225, 45, clamp(v / max)) * (Math.PI / 180);
  turned(g, look, [[6, 0], [6, 12], [8, 13], [8, 20]].map(([x, y]) => [x, y]), look.brass, { at: [at[0], at[1] - 20] });
  g.circle(c, r + 6, { fill: g.linear(add(c, [-r, -r]), add(c, [r, r]), [[0, shade(look.brass, 0.6)], [0.45, look.brass], [1, shade(look.brass, -0.42)]]), stroke: look.edge, width: 1.3 }).circle(c, r, { fill: g.radial(c, r, [[0, shade(look.porcelain, 0.35)], [0.8, look.porcelain], [1, shade(look.porcelain, -0.22)]]), stroke: look.edge, width: 1.1 });
  g.line(range(marks * 5 + 1, (i) => { const q = a((i / (marks * 5)) * max); return [polar(r * 0.88, q, c), polar(r * (i % 5 ? 0.8 : 0.72), q, c)]; }), { stroke: look.edge, width: 1.1, cap: "butt" }); for (let i = 0; i <= marks; i++) g.type(String(Math.round((i / marks) * max * 10) / 10), polar(r * 0.54, a((i / marks) * max), c), r * 0.21, { fill: look.edge, weight: 600 }); if (u) g.type(u, add(c, [0, r * 0.66]), r * 0.18, { fill: look.edge });
  const q = a(value), d = [Math.cos(q), Math.sin(q)], n = perp(d); return g.poly([add(add(c, d, -r * 0.2), n, r * 0.05), add(c, d, r * 0.8), add(add(c, d, -r * 0.2), n, -r * 0.05)], { fill: look.edge }).circle(c, r * 0.1, { fill: look.brass, stroke: look.edge, width: 1 });
}

// ---- 6. Machines
/** A piston in a cylinder, cut open. at: the middle of the cylinder's lower end. r: inside radius. h: its height. y: distance of the piston's underside above the lower end.
 *  Water fills it below the piston (below: false leaves it dry) and, with above: height, on top of the piston. up: length of the rod above the piston. Leave gaps for pipes with open: [[side, from, to], ...]. */
export function piston(g, look, at, o = {}) {
  const { r = 60, h = 220, y = 100, wall = 11, thick = 26, up = 200, below = true, above = 0, color = look.iron, t = 0, from, rod = Math.max(6, r * 0.12), open = [] } = o;
  return g.with({ at }, () => {
    g.rect(-r, -h, 2 * r, h, { fill: mix(look.ground, look.edge, 0.45) });
    if (below) g.rect(-r, -y, 2 * r, y + 1, { fill: depth(g, look, from != null ? from - at[1] : -y, o.over ?? 420) }); if (above > 0) water(g, look, [-r, -y - thick - above, r, -y - thick], { level: -y - thick - above, t, amp: 1, glints: 0 });
    for (const s of [-1, 1]) { const cuts = open.filter((q) => q[0] === s).sort((a, b) => a[1] - b[1]); let z = 0; for (const [, a, b] of [...cuts, [s, h, h]]) { if (a > z) { const q = [[s * r, -z], [s * (r + wall), -z], [s * (r + wall), -a], [s * r, -a]]; g.poly(q, { fill: shade(color, s < 0 ? 0.12 : -0.06), stroke: look.edge, width: 1.2 }).hatch(q, { stroke: shade(color, -0.45), gap: 7, alpha: 0.6 }); } z = b; } g.rect(s < 0 ? -r - wall - 6 : r, -h - 7, wall + 6, 9, { fill: shade(color, 0.2), stroke: look.edge, width: 1.1 }); }
    if (up) turned(g, look, [[rod, 0], [rod, up]], shade(look.iron, 0.15), { at: [0, -y - thick - up] });
    const q = -y - thick; g.rect(-r, q, 2 * r, thick, { fill: round(g, [-r, 0], [r, 0], look.brass, 0.9), stroke: look.edge, width: 1.3 }); for (const k of [0.26, 0.62]) g.rect(-r, q + thick * k, 2 * r, thick * 0.14, { fill: shade(look.timber, -0.5), stroke: look.edge, width: 0.8 }); turned(g, look, [[rod * 1.4, 0], [rod * 2.1, 9]], look.brass, { at: [0, q - 9] });
  });
}
/** An Archimedes screw cut open along its length: a brass blade wound around a shaft, turning in a timber tube. at: the middle of its lower end. a: its slope in radians.
 *  { long, r: 74 radius of the blade, core: 20 radius of the shaft, pitch: 128, turn: how many turns it has made, wet: 0-1 how full the pockets are, from and to: which part of its length carries water, front: 0-1 shows the near half of the blade too, pool: y of the water its foot stands in }
 *  Each turn moves every pocket up by one pitch. pocket(at, o, k) gives { along, rest: the place where a drop lies in pocket k, line: the ends of its water surface, shape }. */
const SCREW = { a: 0.52, long: 860, r: 74, core: 20, pitch: 128, turn: 0, wall: 13 };
export function pocket(at, o, k) {
  const { a, r, core, pitch, turn: n } = { ...SCREW, ...o }, u = (k + n) * pitch, tan = Math.tan(a), hi = o.fill ?? core + 3, w = (x, v) => [at[0] + x * Math.cos(a) + v * Math.sin(a), at[1] - x * Math.sin(a) + v * Math.cos(a)], end = Math.min(pitch, (r - hi) / tan), v1 = Math.min(r, hi + end * tan);
  return { along: u, flat: [[u, hi], [u, r], [u + end, r], [u + end, v1]], shape: [w(u, hi), w(u, r), w(u + end, r), w(u + end, v1)], line: [w(u, hi), w(u + end, v1)], rest: w(u + 13, r - 12), world: w };
}
export function screw(g, look, at, o = {}) {
  const S = { ...SCREW, ...o }, { a, long, r, core, pitch, turn: n, wall, wet = 1, front = 0, t = 0 } = S, from = S.from ?? 0, to = S.to ?? long, k0 = Math.floor(-n) - 1, k1 = Math.ceil(long / pitch - n) + 1, W = look.timber;
  return g.with({ at, rot: -a }, () => {
    // the far wall of the tube
    g.rect(0, -r, long, 2 * r, { fill: g.linear([0, -r], [0, r], [[0, shade(W, -0.72)], [0.5, shade(W, -0.5)], [1, shade(W, -0.66)]]) }); g.line(range(8, (i) => { const v = r * Math.cos(((i + 0.5) / 8) * Math.PI); return [[0, v], [long, v]]; }), { stroke: look.edge, width: 0.9, alpha: 0.55 });
    const ribbon = (k, s) => range(25, (i) => { const f = (i / 24) * Math.PI; return [(k + n + (s * f) / TAU) * pitch, f]; });
    const blade = (k, s) => { const q = ribbon(k, s), out = q.map(([u, f]) => [u, r * Math.cos(f)]), inn = q.map(([u, f]) => [u, core * Math.cos(f)]), c = (d) => shade(look.brass, d + (s < 0 ? 0.08 : -0.1)); g.poly([...out, ...inn.reverse()], { fill: g.linear([0, r], [0, -r], [[0, c(-0.4)], [0.25, c(-0.02)], [0.5, c(0.3)], [0.72, c(-0.05)], [1, c(-0.34)]]), stroke: look.edge, width: 1 }).line(out, { stroke: shade(look.brass, 0.6), width: 1.4, alpha: 0.85 }); };
    g.with({ clip: [[0, -r], [long, -r], [long, r], [0, r]] }, () => {
      for (let k = k0; k <= k1; k++) blade(k, 1);
      const vl = (u) => ((S.pool ?? 1e6) - at[1] + u * Math.sin(a)) / Math.cos(a), dry = (r * Math.cos(a) + at[1] - (S.pool ?? 1e6)) / Math.sin(a), flood = [[-2, vl(-2)], [dry, r], [-2, r]]; // the foot of the tube is flooded up to the pool's own level
      if (dry > 0) g.poly(flood, { fill: look.water, alpha: 0.8 });
      g.rect(0, -core, long, core * 2, { fill: round(g, [0, -core], [0, core], look.iron), stroke: look.edge, width: 1.1 });
      if (wet > 0) for (let k = k0; k <= k1; k++) {
        const u = (k + n) * pitch; if (u < from - pitch * 0.5 || u > to) continue; const q = pocket([0, 0], { ...S, fill: lerp(r, S.fill ?? core + 3, wet) }, k), tilt = Math.sin(t * 1.3 + k * 2) * 1.2, f = q.flat; if (vl(f[0][0]) < f[0][1]) continue; const top = [f[0], f[3]], d = [Math.sin(a), Math.cos(a)];
        g.poly([[f[0][0], f[0][1] + tilt], f[1], f[2], [f[3][0], f[3][1] - tilt]], { fill: g.linear([u, f[0][1]], add([u, f[0][1]], d, 60), [[0, alpha(shade(look.water, 0.24), 0.94)], [1, alpha(mix(look.water, look.deep, 0.5), 0.94)]]) }).line([[top[0][0], top[0][1] + tilt], [top[1][0], top[1][1] - tilt]], { stroke: look.foam, thick: 2, cap: "butt" });
      }
      // where the cut passes through the blade
      for (let k = k0; k <= k1; k++) for (const [u, v0, v1] of [[k + n, core, r], [k + n + 0.5, -r, -core]]) g.rect(u * pitch - 3, v0, 6, v1 - v0, { fill: shade(look.brass, 0.4), stroke: look.edge, width: 1.1 });
      if (dry > 0) g.poly(flood, { fill: look.water, alpha: 0.34 }).line([flood[0], flood[1]], { stroke: look.foam, thick: 2, cap: "butt" });
      if (front > 0) g.with({ alpha: front }, () => { for (let k = k0; k <= k1; k++) blade(k, -1); });
    });
    // the tube, sawn through, with its hoops
    for (const s of [-1, 1]) { const q = [[0, s * r], [long, s * r], [long, s * (r + wall)], [0, s * (r + wall)]]; g.poly(q, { fill: shade(W, s < 0 ? 0.24 : 0.06), stroke: look.edge, width: 1.2 }).line(range(3, (i) => range(40, (j) => [(j / 39) * long, s * (r + wall * (0.25 + i * 0.25)) + Math.sin(j * 0.9 + i) * 0.8])), { stroke: shade(W, -0.4), width: 0.8, alpha: 0.5 }); for (let u = 40; u < long; u += (long - 80) / Math.round((long - 80) / 195)) g.rect(u - 8, s > 0 ? r + wall : -r - wall - 6, 16, 6, { fill: shade(look.iron, 0.2), stroke: look.edge, width: 1.1 }); }
    g.line([[0, -r - wall], [0, r + wall]], { stroke: look.edge, width: 1 });
    // the shaft runs on at both ends, and a crank turns it
    turned(g, look, [[core * 0.62, 0], [core * 0.62, 26], [core * 1.25, 26], [core * 1.25, 44], [core * 0.6, 45], [core * 0.6, 84]], look.iron, { at: [long, 0], rot: -Math.PI / 2 }); turned(g, look, [[core * 0.6, 0], [core * 0.6, 24], [core, 24], [core, 34]], look.iron, { at: [0, 0], rot: Math.PI / 2 });
    if (S.crank !== false) { const y = -62 * Math.cos(n * TAU), z = Math.sin(n * TAU), arm = () => { g.poly([[long + 84, -9], [long + 98, -9], [long + 98, 9], [long + 84, 9]], { fill: look.iron, stroke: look.edge, width: 1.1 }); g.rect(long + 85, Math.min(0, y) - 7, 12, Math.abs(y) + 14, { r: 5, fill: shade(look.iron, 0.18), stroke: look.edge, width: 1.2 }); }, grip = () => turned(g, look, [[5, 0], [8, 3], [8, 40], [5, 44]], look.timber, { at: [long + 97, y], rot: -Math.PI / 2 }); if (z < 0) { grip(); arm(); } else { arm(); grip(); } }
  });
}

// ---- 7. Floating
/** The part of a closed outline that lies below `level`: { shape, area, center }. Its center is the center of buoyancy. */
export function immersed(shape, level) {
  const q = []; shape.forEach((a, i) => { const b = shape[(i + 1) % shape.length], A = a[1] >= level, B = b[1] >= level; if (A) q.push(a); if (A !== B) q.push(P(a, b, (level - a[1]) / (b[1] - a[1]))); });
  let A = 0, x = 0, y = 0; q.forEach((a, i) => { const b = q[(i + 1) % q.length], k = a[0] * b[1] - b[0] * a[1]; A += k; x += (a[0] + b[0]) * k; y += (a[1] + b[1]) * k; });
  return { shape: q, area: Math.abs(A) / 2, center: Math.abs(A) < 1e-6 ? [0, level] : [x / (3 * A), y / (3 * A)] };
}
/** How far down an outline must move to push aside `area` of water: add this to its y and it floats with the surface at `level`. */
export const floatAt = (shape, area, level) => { const b = boxOf(shape), f = (d) => immersed(shape.map(([x, y]) => [x, y + d]), level).area - area; return solve(f, level - b[3] - 1, level - b[1] + 1); };
/** The push of the water on every part of an outline, as arrows. Each one is as long as the water there is deep (long: units of arrow per unit of depth), and square to the surface. */
export function pushes(g, look, shape, level, o = {}) {
  const { long = 0.5, gap = 40, thick = 4, stroke = look.foam, alpha: a = 1, off = 5, least = 9 } = o, closed = [...shape, shape[0]], L = length(closed), n = Math.round(L / gap); let area = 0; shape.forEach((p, i) => { const b = shape[(i + 1) % shape.length]; area += p[0] * b[1] - b[0] * p[1]; });
  for (let i = 0; i < n; i++) { const q = along(closed, (i + 0.5) / n), h = q.p[1] - level, l = h * long; if (l < least) continue; const inn = perp(q.dir).map((v) => v * Math.sign(area)), tip = add(q.p, inn, -off); g.arrow(add(tip, inn, -l), tip, { stroke, thick, alpha: a }); }
  return g;
}
/** A steel canal boat seen from the side, afloat. at: the middle of its waterline. BOAT is its hull outline around that point, 640 long.
 *  { tilt, k: scale, cut: 0-1 opens the hull to show that it is mostly air, smoke: t or null } */
export const BOAT = [...cubic([-312, -62], [-318, -20], [-300, 40], [-262, 74], 14), ...cubic([-262, 74], [-250, 84], [-240, 88], [-220, 88], 8).slice(1), ...cubic([210, 88], [262, 86], [292, 20], [330, -104], 22), ...cubic([330, -104], [200, -70], [0, -56], [-312, -62], 26).slice(1, -1)];
export function boat(g, look, at, o = {}) {
  const { tilt = 0, k = 1, cut = 0, smoke = null } = o, steel = look.iron, hull = look.porcelain;
  return g.with({ at, rot: tilt, scale: k }, () => {
    // everything above the deck
    turned(g, look, [[3.4, 0], [4.4, 190]], look.timber, { at: [196, -272] }); g.line([[[196, -262], [318, -108]], [[196, -262], [70, -150]]], { stroke: look.edge, width: 1.1, alpha: 0.8 }).poly([[196, -268], [152, -258], [196, -248]], { fill: look.porcelain, stroke: look.edge, width: 1 });
    turned(g, look, [[25, 0], [25, 9], [20, 10], [21, 34], [21, 35], [21, 50], [22, 120]], steel, { at: [-46, -262] }); g.rect(-67.5, -226, 43, 17, { fill: round(g, [-67, 0], [-25, 0], look.brass), stroke: look.edge, width: 1.1 });
    if (smoke != null) for (let i = 0; i < 7; i++) { const u = (i / 7 + smoke * 0.05) % 1; g.circle([-46 - u * 120 - Math.sin(u * 6 + i) * 8, -270 - u * 130], 9 + u * 34, { fill: mix(look.ground, look.porcelain, 0.42), alpha: 0.42 * (1 - u) * Math.min(1, u * 9) }); }
    g.poly([[-206, -58], [-206, -146], [92, -146], [106, -60]], { fill: g.linear([0, -146], [0, -58], [[0, shade(look.timber, 0.2)], [1, shade(look.timber, -0.12)]]), stroke: look.edge, width: 1.3 }).line(range(5, (i) => [[-205, -132 + i * 15], [94 + i * 2.3, -132 + i * 15]]), { stroke: shade(look.timber, -0.4), width: 0.9, alpha: 0.6 });
    g.poly([[-220, -146], [-216, -156], [98, -156], [104, -146]], { fill: hull, stroke: look.edge, width: 1.2 }); for (const x of [-164, -100, -36, 28]) g.circle([x, -104], 17, { fill: look.brass, stroke: look.edge, width: 1.2 }).circle([x, -104], 12, { fill: g.linear([x - 10, -114], [x + 10, -94], [[0, shade(look.water, 0.35)], [0.5, look.deep], [1, shade(look.deep, -0.3)]]), stroke: look.edge, width: 1 }).line(range(8, (i) => polar(8, 3.4 + i * 0.16, [x, -104])), { stroke: look.foam, width: 1.4, alpha: 0.8 });
    // the hull: painted above the waterline, bare plates below it
    g.poly(BOAT, { fill: g.linear([0, -100], [0, 88], [[0, shade(hull, 0.24)], [0.4, hull], [0.56, shade(hull, -0.14)]]) });
    g.with({ clip: BOAT }, () => {
      g.rect(-340, 6, 700, 100, { fill: g.linear([0, 6], [0, 90], [[0, shade(steel, 0.1)], [1, shade(steel, -0.4)]]) }).rect(-340, -4, 700, 11, { fill: look.brass }).line([[-340, -4], [360, -4]], { stroke: look.edge, width: 0.9 }).line([[-340, 7], [360, 7]], { stroke: look.edge, width: 0.9 });
      g.line(range(9, (i) => { const x = -250 + i * 66; return [[x, -110], [x + 4, 100]]; }), { stroke: look.edge, width: 0.8, alpha: 0.34 }).line([[-340, 48], [360, 48]], { stroke: look.edge, width: 0.8, alpha: 0.34 }); for (let i = 0; i < 60; i++) g.circle([-300 + i * 10.4, 52.5], 1.3, { fill: shade(steel, 0.5), alpha: 0.6 });
      g.line(range(30, (i) => { const u = i / 29; return [lerp(-312, 330, u), lerp(-42, -46, u) - 38 * u ** 3]; }), { stroke: look.edge, thick: 11 }).line(range(30, (i) => { const u = i / 29; return [lerp(-312, 330, u), lerp(-42, -46, u) - 38 * u ** 3]; }), { stroke: shade(look.timber, 0.05), thick: 9 });
    });
    if (cut > 0) { const c = BOAT.reduce((s, p) => add(s, p, 1 / BOAT.length), [0, 0]), inn = BOAT.map((p) => { const d = sub(p, c); return [p[0] - Math.sign(d[0]) * Math.min(11, Math.abs(d[0])), p[1] - Math.sign(d[1]) * Math.min(10, Math.abs(d[1]))]; }); g.with({ alpha: cut }, () => { g.poly(inn, { fill: g.linear([0, -90], [0, 90], [[0, mix(look.ground, look.edge, 0.2)], [1, mix(look.ground, look.edge, 0.6)]]), stroke: look.edge, width: 1.2 }); g.with({ clip: inn }, () => { g.line(range(12, (i) => [[-290 + i * 54, -110], [-290 + i * 54, 90]]), { stroke: look.edge, thick: 7 }).line(range(12, (i) => [[-290 + i * 54, -110], [-290 + i * 54, 90]]), { stroke: shade(steel, -0.3), thick: 5 }); g.rect(-120, 30, 150, 60, { fill: round(g, [0, 30], [0, 90], look.brass, 0.7), stroke: look.edge, width: 1.2 }); }); }); }
    g.poly(BOAT, { stroke: look.edge, width: 1.5 });
  });
}

// ---- 8. Building
/** Masonry cut through: a wall, a quay, a roof slab. box: [x0, y0, x1, y1]. */
export function wall(g, look, [x0, y0, x1, y1], o = {}) { const c = o.color ?? shade(look.porcelain, -0.16), q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], v = g.env.view; if (x1 < v[0] || x0 > v[2] || y1 < v[1] || y0 > v[3]) return g; return g.poly(q, { fill: c, stroke: look.edge, width: 1.3 }).hatch(q, { stroke: shade(c, -0.5), gap: o.gap ?? 13, alpha: 0.55, width: 0.9 }); }
/** A timber floor cut through: boards on top, the ends of the joists under them. */
export function floor(g, look, x0, x1, y, o = {}) {
  const { deep = 26, gap = 74 } = o, W = look.timber, v = g.env.view; if (y > v[3] || y + deep + 14 < v[1]) return g;
  for (let x = x0 + gap * 0.5; x < x1 - 10; x += gap) { const q = [[x - 9, y + 12], [x + 9, y + 12], [x + 9, y + 12 + deep], [x - 9, y + 12 + deep]]; g.poly(q, { fill: shade(W, -0.1), stroke: look.edge, width: 1.1 }).line([[[x - 9, y + 12], [x + 9, y + 12 + deep]], [[x + 9, y + 12], [x - 9, y + 12 + deep]]], { stroke: shade(W, -0.5), width: 0.8, alpha: 0.7 }); }
  return g.rect(x0, y, x1 - x0, 12, { fill: g.linear([0, y], [0, y + 12], [[0, shade(W, 0.36)], [0.3, shade(W, 0.06)], [1, shade(W, -0.2)]]), stroke: look.edge, width: 1.2 });
}
/** Ground cut through: a dark body with a crust along its top and stones in it. shape: an outline. */
export function earth(g, look, shape, o = {}) { const c = mix(look.ground, look.edge, o.dark ?? 0.5), b = boxOf(shape), v = g.env.view, n = o.stones ?? 60; g.poly(shape, { fill: c }); return g.with({ clip: shape }, () => { for (let i = 0; i < n; i++) { const q = [lerp(b[0], b[2], hash(i, 1)), lerp(b[1], b[3], hash(i, 2))], r = 4 + hash(i, 3) * 13; if (q[0] < v[0] - 20 || q[0] > v[2] + 20 || q[1] < v[1] - 20 || q[1] > v[3] + 20) continue; g.poly(range(7, (k) => { const a = (k / 7) * TAU; return [q[0] + Math.cos(a) * r * (0.8 + 0.4 * hash(i * 9 + k, 4)), q[1] + Math.sin(a) * r * 0.62 * (0.8 + 0.4 * hash(i * 9 + k, 5))]; }), { stroke: shade(look.ground, 0.16), width: 0.9, alpha: 0.6 }); } }); }
