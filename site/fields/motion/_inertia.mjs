// Helpers for inertia.mjs: a camera that can sit low beside a marble or rise straight above it, and the four floors it rolls on.
// World: x is the way the marble rolls, y is away from you, z is up, all in centimeters. cam(x, y, z) gives the page point.
import { TAU, add, clamp, hash, lerp, mod, noise2, rad, range, remap, smooth, sub, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { R, REST, spring } from "./parts.mjs";

const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const START = mul([[1, 0, 0], [0, 0, 1], [0, -1, 0]], REST); // how the marble lies in the world before it moves
/** pitch: 0 looks along the floor, 90 looks straight down. yaw 90 looks along the lanes, so a marble rolls up the page. */
export function camera(pitch, yaw = 0) {
  const sp = Math.sin(rad(pitch)), cp = Math.cos(rad(pitch)), cy = Math.cos(rad(yaw)), sy = Math.sin(rad(yaw));
  const cam = (x, y = 0, z = 0) => [x * cy - y * sy, -((x * sy + y * cy) * sp + z * cp)];
  Object.assign(cam, { pitch, yaw, sp, cp, cy, sy, depth: (x, y) => x * sy + y * cy });
  /** The spot on the floor that shows at a page point. */
  cam.back = ([X, Y]) => { const D = -Y / Math.max(0.05, sp); return [X * cy + D * sy, -X * sy + D * cy]; };
  /** The marble's turn after it has rolled a radians along x, as this camera sees it. */
  cam.roll = (a) => mul(mul([[cy, -sy, 0], [sy * sp, cy * sp, cp], [-sy * cp, -cy * cp, sp]], [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]]), START);
  return cam;
}
/** The stretch of a lane that is in view, along x. */
function seen(g, cam, x0, x1) { const [a, b, c, d] = g.env.view, xs = [[a, b], [c, b], [c, d], [a, d]].map((q) => cam.back(q)[0]); return [Math.max(x0, Math.min(...xs) - 4), Math.min(x1, Math.max(...xs) + 4)]; }
const quad = (cam, x0, x1, y0, y1, z = 0) => [cam(x0, y0, z), cam(x1, y0, z), cam(x1, y1, z), cam(x0, y1, z)];
/** Soft shadow of a flat thing on the page, falling down and to the right. */
const under = (g, look, cam, x0, x1, y0, y1, far = 1.1) => { for (let k = 10; k > 0; k--) g.poly(quad(cam, x0, x1, y0, y1).map((q) => add(q, [far * 0.08 * k, far * 0.13 * k])), { fill: look.shadow, alpha: 0.045 }); };

// ---- The rug
/** Which wool is knotted at column i, row j. Drawn on squared paper, one square to a knot, as rug makers do. 0 sea, 1 cream, 2 brass, 3 dark. */
function knot(i, j, n) {
  const a = Math.abs(j), u = mod(i - 25 + 10, 20) - 10, d = Math.abs(u) + a;
  if (a === n) return 0; if (a === n - 1) return 3; if (a === n - 2) return mod(i, 4) < 2 ? 1 : 2;
  return d <= 1 ? 3 : d <= 3 ? 2 : d === 4 ? 3 : d <= 6 ? 1 : d === 7 ? 3 : 0;
}
/** One strand of yarn as a filled shape: c its middle line, h half its thickness. lit: only the side that faces the light. */
function strand(c, h, lit) {
  const n = c.length, L = [], Q = [], a = h, b = lit ? h * 0.42 : h; let d = [0, -1];
  for (let k = 0; k < n; k++) { const v = sub(c[Math.min(n - 1, k + 1)], c[Math.max(0, k - 1)]), l = Math.hypot(...v); if (l > h * 0.1) d = [v[0] / l, v[1] / l]; L.push([c[k][0] + d[1] * a, c[k][1] - d[0] * a]); Q.push([c[k][0] - d[1] * b, c[k][1] + d[0] * b]); }
  const e = c[n - 1], cap = [0.35, 0.8, 1.25, 1.7, 2.25, 2.75].map((t) => { const s = Math.cos(t), w = s > 0 ? a : b, up = Math.sin(t) * h * (lit ? 0.72 : 0.95); return [e[0] + d[0] * up + d[1] * w * s, e[1] + d[1] * up - d[0] * w * s]; });
  return [...L, ...cap, ...Q.reverse()];
}
/** Everything about a knot that never changes: where it is tied, how its wool lies, and each of its strands. */
const KNOTS = new Map(), tied = (i, j) => { const id = i * 64 + j; if (KNOTS.has(id)) return KNOTS.get(id); const k = { bx: i + (hash(i, j + 50) - 0.5) * 0.4, by: j + (hash(i, j + 90) - 0.5) * 0.4, z: 0.93 + 0.14 * hash(i, j + 7), lx: 0.15 + 0.5 * noise2(i * 0.16, j * 0.16, 3), ly: -0.2 + 0.4 * noise2(i * 0.16 + 9, j * 0.16, 5), splay: hash(i, 77) - 0.5, yarn: range(5, (s) => { const t = hash(i * 7 + s, j + 31) * TAU, q = 0.5 * Math.sqrt(hash(i * 5 + s, j + 13)); return { x: Math.cos(t) * q, y: Math.sin(t) * q, long: 1 - 0.18 * hash(i + s * 11, j + 3), sway: (hash(i + s, j * 3 + 1) - 0.5) * 0.34, tone: hash(i * 3 + s, j + 17) * 1.8, fat: 0.86 + 0.28 * hash(s, i + j * 3) }; }) }; KNOTS.set(id, k); return k; };
/** A deep rug with a marble in it. m: { x: where the marble is, sink: how deep, from: where it came on }. things: [x, draw] for each thing lying in the wool, so it is drawn at its own depth. */
export function rug(g, look, cam, { half = 7, x0 = -13, x1 = 400, pile = 2.4, m, things = [] }) {
  const cm = 1 / g.px, n = Math.round(half), K = 1 + 4 * clamp(remap(Math.log(cm), Math.log(14), Math.log(66), 0, 1)) ** 1.35, T = lerp(1.06, 0.4, ((K - 1) / 4) ** 0.7), [a, b] = seen(g, cam, x0, x1), near = cm > 14, own = clamp((cm - 14) / 12), twist = clamp((T * cm - 14) / 6);
  if (b <= a) return;
  const [v0, v1, v2, v3] = g.env.view.map((v, i) => v + [-1.6, -1.8, 1.6, 2.4][i]), wool = [look.sea, look.cream, look.brass, mix(look.night, look.sea, 0.16)], deep = wool.map((c) => mix(shade(c, -0.6), look.edge, 0.5)), tones = [0.14, 0, -0.13, -0.27, -0.42];
  under(g, look, cam, a, b, -half - 0.7, half, 1.3); g.poly(quad(cam, a, b, -half - 0.5, half + 0.2), { fill: mix(look.night, look.edge, 0.4) });
  const zc = pile - (m?.sink ?? 0) + R, wide = m ? Math.sqrt(Math.max(0, R * R - (R - m.sink) ** 2)) : 0, bins = new Map(), key = (d) => Math.round(d / (near ? 0.4 : 1)), short = clamp(1 - (1.35 * cam.sp + 0.55) / (pile * cam.cp), 0.03, 0.62);
  for (let i = Math.floor(a); i <= Math.ceil(b); i++) for (let j = -n; j <= n; j++) {
    const q = tied(i, j), { bx, by } = q, spot = cam(bx, by, pile * 0.5); if (spot[0] < v0 || spot[0] > v2 || spot[1] < v1 || spot[1] > v3) continue;
    const c = knot(i, j, n), rim = j < 1 - n;
    let Z = pile * q.z * (rim ? 0.9 : 1), lx = q.lx + (rim ? q.splay * 0.35 : 0), ly = q.ly - (rim ? 0.5 : 0), dark = 0;
    if (m) {
      const dx = bx - m.x, ro = Math.hypot(dx, by), side = Math.abs(by);
      if (dx < 0 && bx > m.from && side < wide * 1.25) { const zs = zc - Math.sqrt(Math.max(0, R * R - side * side)), r = 0.16 + 0.5 * (1 - Math.exp(dx / 8)), v = lerp(zs, Z, Math.max(r, smooth(side / (wide * 1.25)) ** 2)); lx += Math.sqrt(Math.max(0, Z * Z - v * v)) * 0.75; ly += by * 0.18; dark = clamp((Z - v) * 0.75); Z = v; }
      if (ro < R) { const zs = zc - Math.sqrt(R * R - ro * ro) - 0.04; if (zs < Z) { const L = Math.sqrt(Math.max(0, pile * pile - zs * zs)), v = Math.hypot(dx + 0.7, by) || 1; lx = ((dx + 0.7) / v) * L; ly = (by / v) * L; Z = Math.min(Z, zs); dark = 1; } }
      else if (ro < R + 3.4) { const L = (dx > 0 ? 1.15 : 0.35) * Math.exp(-(ro - R) / 0.95); lx += (dx / ro) * L; ly += (by / ro) * L * 0.8; Z += dx > 0 ? 0.16 * Math.exp(-(ro - R) / 0.8) : 0; dark = Math.max(dark, 0.75 * smooth(1 - Math.hypot(dx - 1.5, by + 1.1) / 2.3)); }
    }
    const bend = 1 + Math.hypot(lx, ly) / pile, u0 = rim ? 0.02 : dark ? Math.min(short, 0.2) : short, us = !near ? [rim ? 0.02 : 0.3, 1] : rim ? [0.02, 0.26, 0.48, 0.67, 0.84, 1] : [0, 0.45, 0.78, 1].map((t) => lerp(lerp(0.3, u0, own), 1, t));
    for (let s = 0; s < K; s++) {
      const y = q.yarn[s], ox = y.x * own, oy = y.y * own, tone = clamp(Math.round(y.tone + dark * 2.4), 0, 4), k = key(cam.depth(bx + ox, by + oy)), id = c * 5 + tone;
      const pts = us.map((u) => cam(bx + ox * (0.6 + 0.5 * u) + lx * u * u + own * y.sway * Math.sin(u * 5), by + oy * (0.6 + 0.5 * u) + ly * u * u, Z * lerp(1, y.long, own) * (1 - (1 - u) ** bend)));
      let B = bins.get(k); if (!B) bins.set(k, (B = new Map())); let l = B.get(id); if (!l) B.set(id, (l = [])); l.push([pts, (T / 2) * Math.min(1, K - s) * lerp(1, y.fat, own)]);
      if (!near) break;
    }
  }
  const waiting = things.map(([x, draw]) => [key(cam.depth(x, 0) - 0.05), draw]).sort((p, q) => q[0] - p[0]), due = (k) => { while (waiting.length && k < waiting[0][0]) waiting.shift()[1](); }, rows = [...bins.keys()].sort((p, q) => q - p), hem = [cam(a, -half - 0.35, 0.18), cam(b, -half - 0.35, 0.18)];
  if (!near) { // from far off a knot is one short loop of wool
    for (const k of rows) { due(k); for (const [id, l] of bins.get(k)) { const w = Math.floor(id / 5), c = shade(wool[w], tones[id % 5]), pts = l.map(([p]) => p); g.line(pts, { stroke: deep[w], thick: T + 1.8 * g.px }).with({ at: [-0.15 * T, -0.04 * T] }, () => g.line(pts, { stroke: c, thick: T * 0.71 })); } }
    due(-1e9); g.line(hem, { stroke: look.edge, thick: 0.62 + 2 * g.px }).line(hem, { stroke: shade(look.cream, -0.12), thick: 0.62 }); return fringe(g, look, cam, x0, 0, half);
  }
  for (const k of rows) {
    due(k);
    for (const [id, l] of bins.get(k)) {
      const w = Math.floor(id / 5), c = shade(wool[w], tones[id % 5]);
      g.poly(l.map(([p, h]) => strand(p, h + 0.9 * g.px)), { fill: deep[w] }).poly(l.map(([p, h]) => strand(p, h, true)), { fill: c }); // the dark side and the lit side
      if (twist > 0 && w < 3) g.line(l.flatMap(([p, h]) => { const out = []; for (let e = 0; e < p.length - 1; e++) { const A = p[e], v = sub(p[e + 1], A), len = Math.hypot(...v) || 1, d = [v[0] / len, v[1] / len], q = Math.max(1, Math.round(len / (T * 0.8))); for (let f = 0; f < q; f++) { const o = add(A, v, (f + 0.5) / q); out.push([add(add(o, d, -h * 0.42), [d[1], -d[0]], h * 0.92), add(add(o, d, h * 0.3), [d[1], -d[0]], -h * 0.4)]); } } return out; }), { stroke: deep[w], width: 0.9, alpha: 0.5 * twist, cap: "butt" });
    }
  }
  due(-1e9);
  g.cord(hem, 0.62, shade(look.cream, -0.12), { twist: 0.7, edge: look.edge }); // the long edge, wrapped by hand
  fringe(g, look, cam, x0, 0, half);
}
/** The ends of the long threads, tied in bunches, at the left end of a rug or a mat. */
function fringe(g, look, cam, x0, y, half, z = 0.2) {
  const [a] = seen(g, cam, x0 - 5, 400); if (a > x0) return;
  const n = Math.round(half * 1.6), at = (i) => y - half + 0.5 + (i * (2 * half - 1)) / (n - 1), ends = range(n, (i) => range(4, (k) => { const b = at(i) + (hash(i, 4) - 0.5) * 0.5; return [cam(x0 + 0.3, at(i), z), cam(x0 - 1.1, at(i), z), cam(x0 - 2.4, lerp(at(i), b, 0.5) + (k - 1.5) * 0.17, z * 0.5), cam(x0 - 3.7 - hash(i, k) * 0.6, b + (k - 1.5) * 0.3, 0)]; })).flat();
  g.line(ends.map((l) => l.map((q) => add(q, [0.25, 0.35]))), { stroke: look.shadow, thick: 0.2, alpha: 0.2 }).line(ends, { stroke: mix(look.cream, look.edge, 0.6), thick: 0.17 + 1.6 * g.px }).line(ends, { stroke: shade(look.cream, -0.06), thick: 0.17 });
  for (let i = 0; i < n; i++) g.ellipse(cam(x0 - 1.1, at(i), z), 0.36, 0.3, { fill: look.cream, stroke: mix(look.cream, look.edge, 0.7), width: 1 });
}

// ---- The other three floors. Each is a lane with its middle at y.
/** A flat woven mat. In a kilim each patch of color is woven on its own, so a slit is left where two of them meet side by side. */
export function mat(g, look, cam, { y, half, x0 = -13, x1 = 400 }) {
  const n = Math.round(half - 0.5), [a, b] = seen(g, cam, x0, x1), z = 0.4; if (b <= a) return;
  const ink = [look.cream, look.brass, mix(look.night, look.sea, 0.12), mix(look.sea, look.cream, 0.25)], i0 = Math.max(x0, Math.floor(a)), i1 = Math.ceil(b);
  const tile = (i, j) => { const u = mod(i, 24), v = Math.abs(j), t = Math.abs(u - 12); if (v === n) return 2; if (v === n - 1) return mod(i, 6) < 3 ? 1 : 0; const d = t + v; return d < 2 ? 1 : d < 4 ? 2 : d < 6 ? 0 : d < 7 ? 3 : d < 9 ? 0 : d < 11 ? 1 : d < 12 ? 2 : 0; };
  under(g, look, cam, a, b, y - half, y + half); g.poly(quad(cam, a, b, y - half, y + half, z), { fill: ink[0] }).poly([cam(a, y - half, z), cam(b, y - half, z), cam(b, y - half), cam(a, y - half)], { fill: shade(ink[2], -0.3) });
  const runs = [[], [], [], []], slits = [];
  for (let j = -n; j <= n; j++) for (let i = i0, s = i0; i < i1; i++) if (i === i1 - 1 || tile(i + 1, j) !== tile(i, j)) { runs[tile(i, j)].push(quad(cam, s, i + 1, y + j - 0.5, y + j + 0.52, z)); if (j < n && s > x0) for (let q = s; q <= i; q++) if (tile(q, j) !== tile(q, j + 1)) slits.push([cam(q + 0.1, y + j + 0.5, z), cam(q + 0.9, y + j + 0.5, z)]); s = i + 1; }
  runs.forEach((r, k) => k && g.poly(r, { fill: ink[k] }));
  // the ribs of the weave run the long way, over the long threads inside
  g.line(range(n * 4 + 3, (k) => [cam(a, y - half + (k + 0.5) * 0.5, z), cam(b, y - half + (k + 0.5) * 0.5, z)]), { stroke: look.edge, width: 0.9, alpha: 0.16, cap: "butt" }).line(range(n * 4 + 3, (k) => [cam(a, y - half + (k + 0.74) * 0.5, z), cam(b, y - half + (k + 0.74) * 0.5, z)]), { stroke: look.glint, width: 0.9, alpha: 0.2, cap: "butt" });
  g.line(slits, { stroke: look.edge, width: 1.1, alpha: 0.55 }).poly(quad(cam, Math.max(a, x0), b, y - half, y + half, z), { stroke: look.edge, width: 1.2 });
  fringe(g, look, cam, x0, y, half, z);
}
/** Two oak boards, sawn flat, so the rings show as long arches. */
export function oak(g, look, cam, { y, half, x0 = -13, x1 = 400 }) {
  const [a, b] = seen(g, cam, x0, x1), H = 2, tone = shade(look.wood, -0.42); if (b <= a) return;
  under(g, look, cam, a, b, y - half, y + half, 1.6);
  for (const s of [1, -1]) {
    const y0 = y + (s > 0 ? 0.05 : -half), y1 = y + (s > 0 ? half : -0.05), yc = (y0 + y1) / 2 + s * 0.4, w = (y1 - y0) / 2 + 0.5, c = shade(look.wood, s > 0 ? 0.12 : 0.03), D = (w / 0.42) ** 2, f = Math.floor(a / 5);
    if (cam.cy > 0.02) g.poly([cam(a, y0), cam(b, y0), cam(b, y0, -H), cam(a, y0, -H)], { fill: shade(look.wood, -0.3), stroke: look.edge, width: 1.1 });
    if (cam.sy > 0.02 && a <= x0) g.poly([cam(x0, y0), cam(x0, y1), cam(x0, y1, -H), cam(x0, y0, -H)], { fill: shade(look.wood, -0.3), stroke: look.edge, width: 1.1 });
    const face = quad(cam, a, b, y0, y1); g.poly(face, { fill: c });
    g.with({ clip: face }, () => {
      const arch = (i) => { const X = i * 11 + 7 * hash(i, 31 + s), k = 0.85 + 0.3 * hash(i, 37); return range(35, (q) => { const v = (q / 34) * 2 - 1; return cam(s * (X + D * k * v * v) + 0.5 * wobble(v * 5 + i, 3), yc + v * w + 0.12 * wobble(v * 9 + i * 2, 6)); }); }, i0 = Math.floor((s > 0 ? a - D * 1.2 : -b - D * 1.2) / 11), i1 = Math.ceil((s > 0 ? b : -a) / 11), all = range(i1 - i0 + 1, (i) => arch(i + i0));
      g.line(all.filter((_, i) => (i + i0) % 3), { stroke: tone, width: 0.8, alpha: 0.45 }).line(all.filter((_, i) => (i + i0) % 3 === 0), { stroke: tone, width: 1.5, alpha: 0.45 });
      g.line(range(Math.ceil((b - a) / 5) * 10, (k) => { const i = k + f * 10, x = (f + Math.floor(k / 10) + hash(i, 41)) * 5, v = lerp(y0, y1, hash(i, 42)); return [cam(x, v), cam(x + 0.4 + hash(i, 43) * 1.2, v)]; }), { stroke: tone, width: 0.9, alpha: 0.5 }); // open pores
    });
    g.poly(face, { stroke: look.edge, width: 1.2 }).line([cam(a, y0 + 0.14), cam(b, y0 + 0.14)], { stroke: shade(c, 0.7), width: 1.3, alpha: 0.75 });
  }
}
/** Far out in space: no floor at all, from the line y = edge down to y = low. */
export function sky(g, look, cam, edge, low) {
  const [x0, y0, x1, y1] = g.env.view, L = 4000, area = quad(cam, -L, L, low, edge), C = 26, r = (k) => (0.9 + 1.5 * hash(k, 3) ** 3) * g.px;
  g.poly(area, { fill: look.night }).with({ clip: area }, () => { for (let u = Math.floor(x0 / C); u <= x1 / C; u++) for (let v = Math.floor(y0 / C); v <= y1 / C; v++) for (let i = 0; i < 7; i++) { const k = u * 911 + v * 57 + i * 7.3; g.circle([(u + hash(k, 1)) * C, (v + hash(k, 2)) * C], r(k), { fill: look.cream, alpha: 0.3 + 0.6 * hash(k, 6) }); } });
}
/** A flag on a brass pin, standing where a marble will stop. in: 0 above the page, 1 planted. */
export function flag(g, look, p, show) {
  const top = add(p, [0, -7 - (1 - show) * 5]), foot = add(p, [0, (show - 1) * 5]), tip = [[0, 0.1], [5.6, 1.9], [0, 3.7]].map((q) => add(top, q)), o = { alpha: clamp(show * 2 - 0.6) };
  g.with(o, () => g.line([foot, add(foot, [3, 1.2])], { stroke: look.shadow, thick: 0.4, alpha: 0.35 }).line([foot, top], { stroke: look.edge, thick: 0.4 + 2 * g.px }).line([foot, top], { stroke: shade(look.brass, 0.25), thick: 0.4 }).poly(tip.map((q) => add(q, [0.5, 0.6])), { fill: look.shadow, alpha: 0.3 }).poly(tip, { fill: look.marble, stroke: look.edge, width: 1.4 }).circle(top, 0.5, { fill: shade(look.brass, 0.4), stroke: look.edge, width: 1.1 }));
}
/** Moves everything drawn in fn along the lanes by dx, and keeps track of what is in view. */
export function moved(g, cam, dx, fn) { const o = cam(dx), v = g.env.view; if (!dx) return fn(); g.env.view = [v[0] - o[0], v[1] - o[1], v[2] - o[0], v[3] - o[1]]; g.with({ at: o }, fn); g.env.view = v; }
/** One lane's piece of the bar that starts the marbles, the spring behind it, and the steel rail the spring pushes against. x: where the bar touches the marble. */
export function pusher(g, look, cam, { x: tip, y, wide, from = -26, first, last, strap }) {
  const x = tip - 0.5, T = 2.4, z = 0.5, H = 2.5, wood = shade(look.wood, -0.24), y0 = y - wide / 2, y1 = y + wide / 2, ink = { stroke: look.edge, width: 1.2 }, w = space(g, { yaw: cam.yaw, pitch: cam.pitch, at: [0, 0] });
  const block = (a, b, c, grain) => {
    for (let k = 1; k < 7; k++) g.poly(quad(cam, a, b, y0 + (last ? 1 : 0), y1).map((q) => add(q, [0.24 * k, 0.16 * k])), { fill: look.shadow, alpha: 0.07 });
    const top = quad(cam, a, b, y0, y1, z + H); if (cam.sy > 0.02) g.poly([cam(a, y0, z), cam(a, y1, z), cam(a, y1, z + H), cam(a, y0, z + H)], { fill: shade(c, -0.3), ...ink });
    if (last && cam.cy > 0.02) g.poly([cam(a, y0, z), cam(b, y0, z), cam(b, y0, z + H), cam(a, y0, z + H)], { fill: shade(c, -0.36), ...ink });
    g.poly(top, { fill: c }); if (grain) g.with({ clip: top }, () => g.line(range(6, (i) => range(24, (k) => cam(a + ((b - a) * (i + 0.5)) / 6 + 0.09 * wobble(k * 0.5 + y, i + 4), lerp(y0, y1, k / 23), z + H))), { stroke: shade(c, -0.45), width: 0.9, alpha: 0.5 }));
    g.line([cam(a, y0, z + H), cam(a, y1, z + H), cam(b - 0.12, y1, z + H)], { stroke: shade(c, 0.6), width: 1.2, alpha: 0.5 }).line([[top[0], top[3]], [top[1], top[2]], ...(first ? [[top[2], top[3]]] : []), ...(last ? [[top[0], top[1]]] : [])], ink);
  };
  if (cam(from, y)[0] > g.env.view[0] - 4 || cam.sy > 0.5) { block(from - 3, from, shade(look.steel, 0.12)); for (const e of [-1, 1]) g.circle(cam(from - 1.5, y + e * wide * 0.3, z + H), 0.62, { fill: shade(look.steel, 0.42), ...ink }); }
  spring(w, look, { from: [from, y, z + H / 2], to: [x - T, y, z + H / 2], r: 1.35, turns: 13, wire: 0.21 }).done();
  block(x - T, x, wood, true); space(g, { yaw: cam.yaw, pitch: cam.pitch, at: [0, 0] }).cylinder({ at: [x, y, z + H * 0.5], r: 1, h: 0.5, turn: [["y", 90]], n: 20, color: look.brass }).done();
  // a brass strap where this piece meets the one behind it
  if (strap) { g.poly(quad(cam, x - T - 0.02, x + 0.02, y1 - 0.8, y1 + 0.8, z + H + 0.06), { fill: shade(look.brass, 0.1), ...ink }); for (const q of [0.28, 0.72]) g.circle(cam(x - T * q, y1, z + H), 0.27, { fill: shade(look.brass, 0.45), stroke: look.edge, width: 0.9 }); }
}
