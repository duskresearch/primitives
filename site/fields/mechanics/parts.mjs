// Objects shared by the Mechanics drawings.
//
// THE PUSH. Red is the push and nothing else is red. A push is a flat red band: its WIDTH is how hard, its LENGTH is how far the pushed
// thing has moved. So its area is the work, and a machine can change the shape of a band but never its area. One hand's push is PUSH (35) wide.
// SCALE. A hand is 130 units long, wrist to fingertip, so 1 unit is about 1.5 mm. Teeth are M = 12 (teeth * 6 is the radius where wheels touch).
// VIEW. Solids: space(g, { ...VIEW }). x is right, y is away, z is up. Wheels turn in the x-z plane and face you, their shafts run along y.
// ANGLES are radians, clockwise on the page, 0 pointing right, for flat and solid parts alike. `at` of a wheel is the middle of its front face.
// LAYERS. Later layers paint over earlier ones. Give each object its own whole number; a part uses up to 0.5 on either side of it.
import { P, TAU, add, clamp, dist, gear as outline, hash, lerp, perp, polar, range, sub, through, unit } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { add3, unit3 } from "../../engine/solid.mjs";

export const VIEW = { yaw: -22, pitch: 17 }, M = 12, PUSH = 35;
/** The radius where a wheel with this many teeth touches its neighbor. */
export const pitch = (teeth, m = M) => (teeth * m) / 2;
/** A page angle and radius to a point in space, on the plane y. Use it for ropes, grips and labels on wheels. */
export const spot = ([x, y, z], r, a, dy = 0) => [x + r * Math.cos(a), y + dy, z - r * Math.sin(a)];

// ---- The push
// Straight: { from: [x, y], to: [x, y], width }. Curved: { at: [x, y], r (middle of the band), a0, a1, width }.
// The pointed end is `to` or `a1`. The area is exactly width times length. ghost: true draws only a dashed outline (what has been lost).
function band(o) {
  const w = o.width, arc = o.r != null, L = arc ? Math.abs(o.a1 - o.a0) * o.r : dist(o.from, o.to), tip = Math.min(w * 0.34, L * 0.5);
  if (L < 0.4 || w <= 0) return [];
  const s = arc ? Math.sign(o.a1 - o.a0) : 1, d = arc ? null : unit(sub(o.to, o.from)), n = arc ? null : perp(d), c = o.at ?? [0, 0];
  const put = (l, v) => (arc ? polar(o.r + v, o.a0 + (s * l) / o.r, c) : add(add(o.from, d, l), n, v)), m = arc ? clamp(Math.ceil(L / 7), 3, 150) : 1;
  return [...range(m + 1, (i) => put(-tip + (L * i) / m, -w / 2)), put(L, 0), ...range(m + 1, (i) => put(L - tip - (L * i) / m, w / 2)), put(0, 0)];
}
export function push(g, look, o) {
  const b = band(o), a = o.alpha ?? 1; if (!b.length || a <= 0) return g;
  if (o.ghost) return g.poly(b, { stroke: look.push, width: 1.6, dash: [5, 5], alpha: a });
  g.poly(b, { fill: look.push, stroke: look.edge, width: 1.3, alpha: a });
  const e = Math.min(o.width * 0.13, 5), h = (b.length - 2) / 2; if (e / g.px > 1.6) g.line(b.slice(1, h).map((p, i) => P(p, b[b.length - 2 - (i + 1)], e / o.width)), { stroke: shade(look.push, 0.4), width: 1.1, alpha: 0.75 * a });
  return g;
}
/** The same band on a plane in space: origin, then the directions of its x and y (unit vectors). The usual plane, facing you: pushOn(w, look, [0, y, 0], o) */
export const pushOn = (w, look, origin, o, u = [1, 0, 0], v = [0, 0, -1]) => w.decal(origin, u, v, () => push(w.g, look, o), { layer: o.layer ?? 0 });
/** The same band wrapped around a shaft that runs along y. at: a point on the axis (middle of the band), r: radius, width: along the shaft, a0 to a1. ghost: outline only. The side that faces you is around angle -0.3 when the view has turned to yaw -66. */
export function pushAround(w, look, { at, r, width, a0, a1, ghost, layer = 0, alpha: al = 1, color = look.push }) {
  const L = Math.abs(a1 - a0) * r, s = Math.sign(a1 - a0) || 1, tip = Math.min(width * 0.3, L * 0.6, r * 0.9), n = Math.max(4, Math.ceil((L + tip) / (r * 0.09)));
  if (L < 0.4) return w;
  const pt = (l, v) => { const a = a0 + (s * l) / r; return { p: [at[0] + r * Math.cos(a), at[1] + v, at[2] - r * Math.sin(a)], n: [Math.cos(a), 0, -Math.sin(a)] }; };
  return w.paint(at, () => w.g.with({ alpha: al }, () => {
    const rim = [[], []];
    for (let i = 0; i < n; i++) { const l0 = lerp(-tip, L, i / n), l1 = lerp(-tip, L, (i + 1) / n), lo = (l) => clamp(-l / tip) * width / 2, hi = (l) => clamp((L - l) / tip) * width / 2; if (!w.faces(pt((l0 + l1) / 2, 0).n)) continue;
      for (const k of [-1, 1]) { const q = [pt(l0, k * lo(l0)), pt(l1, k * lo(l1)), pt(l1, k * hi(l1)), pt(l0, k * hi(l0))].map((c) => w.p(c.p)), c = w.tone(pt((l0 + l1) / 2, 0).n, color, 0.25); if (!ghost) w.g.poly(q, { fill: c, stroke: c, width: 0.7 }); rim[0].push([q[3], q[2]]); if (lo(l0) > 0) rim[0].push([q[0], q[1]]); } }
    w.g.line(rim[0], ghost ? { stroke: color, width: 1.6, dash: [5, 5] } : { stroke: look.edge, width: 1.3 });
  }), { layer });
}

// ---- Dead weight
const rocks = new Map(), dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function rockFaces(size, seed) { // a lump cut by flat planes, so every face is truly flat
  const key = size.join() + seed; if (rocks.has(key)) return rocks.get(key);
  const N = 30, cut = [{ n: [0, 0, -1], d: 0.8 }, ...range(N, (i) => { const z = 1 - (2 * (i + 0.5)) / N, a = i * 2.39996 + hash(i, seed) * 0.7, r = Math.sqrt(1 - z * z); return { n: unit3([r * Math.cos(a), r * Math.sin(a), z + (hash(i, seed + 1) - 0.5) * 0.3]), d: 0.84 + 0.15 * hash(i, seed + 2) }; })], h = size.map((v) => v / 2);
  const faces = cut.map(({ n, d }, i) => {
    const u = unit3(Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [-n[1], n[0], 0]), v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], o = n.map((q) => q * d);
    const uu = unit3(add3(u, n, -dot3(u, n))); let poly = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => add3(add3(o, uu, a), v, b));
    cut.forEach((c, j) => { if (j === i) return; const out = []; poly.forEach((p, k) => { const q = poly[(k + 1) % poly.length], a = dot3(p, c.n) - c.d, b = dot3(q, c.n) - c.d; if (a <= 0) out.push(p); if (a < 0 !== b < 0) out.push(add3(p, add3(q, p, -1), a / (a - b))); }); poly = out; });
    return { pts: poly.map((p) => [p[0] * h[0], p[1] * h[1], (p[2] + 0.8) * h[2]]), n: unit3([n[0] / h[0], n[1] / h[1], n[2] / h[2]]) };
  }).filter((f) => f.pts.length > 2);
  rocks.set(key, faces); return faces;
}
/** A granite boulder, cut by flat faces. at: the middle of its flat base. size: [across, deep, high]. seed changes its shape. */
export function boulder(w, look, { at = [0, 0, 0], size = [300, 240, 230], seed = 4, layer = 0, color = look.stone }) {
  const faces = rockFaces(size, seed).filter((f) => w.faces(f.n)), { g } = w;
  return w.paint(at, () => {
    const page = faces.map((f) => f.pts.map((q) => w.p(add3(at, q))));
    for (const q of page) g.poly(q, { stroke: look.edge, width: 3.2 });
    faces.forEach((f, i) => { const q = page[i], c = w.tone(f.n, color), m = [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length], R = Math.max(...q.map((p) => dist(p, m)));
      g.poly(q, { fill: c, stroke: c, width: 0.6 });
      if (R / g.px > 14) g.with({ clip: q }, () => { for (let k = 0; k < Math.min(46, R * R / 150); k++) { const s = polar(R * Math.sqrt(hash(k, i + 40)), hash(k, i + 41) * TAU, m), t = hash(k, i + 42); g.ellipse(s, 0.8 + 2.2 * t, 0.7 + 1.2 * t, { fill: shade(c, k % 3 ? -0.3 : 0.45), alpha: 0.55 }, t * 3); } });
      g.line([...q, q[0]], { stroke: shade(c, -0.42), width: 0.9, alpha: 0.8 }).line(q.map((p) => P(p, m, 0.035)).slice(0, 3), { stroke: shade(c, 0.5), width: 1, alpha: 0.7 }); });
  }, { layer });
}
/** An iron shop weight with a ring on top. at: the middle of its base. Its size follows its mass, so 20 kg really is twice the iron of 10. */
export const weightSize = (kg) => { const k = Math.cbrt(kg / 10); return { r: 43 * k, h: 71 * k, top: 71 * k + 31 * k }; }; // top: where a rope or hook takes hold
export function weight(w, look, { at = [0, 0, 0], kg = 10, layer = 0, color = look.iron, ring = true, text = true }) {
  const k = Math.cbrt(kg / 10), r = 43 * k, h = 71 * k, [x, y, z] = at;
  if (ring) hose(w, look, range(25, (i) => { const a = lerp(-0.35, Math.PI + 0.35, i / 24); return [x + 17 * k * Math.cos(a), y, z + h + 11 * k + 17 * k * Math.sin(a)]; }), { r: 4 * k, color: look.steel, layer: layer - 0.1 });
  w.lathe({ at, profile: [[r * 0.94, 0], [r, r * 0.07], [r, h * 0.78], [r * 0.93, h * 0.86], [0.1, h * 0.9]], n: 56, color, gloss: 0.3, creases: [2, 3], layer });
  w.lathe({ at: [x, y, z + h * 0.89], profile: [[r * 0.5, 0], [r * 0.42, h * 0.11], [r * 0.3, h * 0.15], [0.1, h * 0.15]], n: 40, color, gloss: 0.3, layer: layer + 0.05 });
  if (text) w.decal([x + 0.1 * r, y - r, z + h * 0.42], [1, 0, 0], [0, 0, -1], () => w.g.type(String(kg), [0, 0], 34 * k, { fill: look.cream, weight: 600 }).type("kg", [0, 19 * k], 13 * k, { fill: look.cream, weight: 500 }), { layer: layer + 0.1 });
  return w;
}

// ---- Wood and frames
/** A wooden beam that can tilt. at: the point it turns on (middle of the wood). left, right: length on each side. tilt: radians, clockwise. */
export function beam(w, look, { at = [0, 0, 0], left = 300, right = 300, tilt = 0, h = 44, depth = 60, layer = 0, straps = true }) {
  const c = Math.cos(tilt), s = Math.sin(tilt), turn = [["y", (tilt * 180) / Math.PI]], box = (x0, x1, e) => ({ at: [at[0], at[1] - depth / 2 - e, at[2]], axis: "y", turn, shape: [[x0, -h / 2 - e], [x1, -h / 2 - e], [x1, h / 2 + e], [x0, h / 2 + e]], h: depth + 2 * e });
  w.extrude({ ...box(-left, right, 0), color: look.wood, layer });
  w.decal([at[0], at[1] - depth / 2, at[2]], [c, 0, -s], [-s, 0, -c], () => w.g.with({ clip: [[-left, -h / 2], [right, -h / 2], [right, h / 2], [-left, h / 2]] }, () => {
    const L = left + right, knot = [[-left + L * 0.27, -3], [-left + L * 0.71, 6]], n = Math.ceil(L / 16);
    w.g.line(range(7, (i) => { const y0 = (i - 3) * h * 0.145; return range(n + 1, (k) => { const x = -left + (L * k) / n; let y = y0 + Math.sin(x * 0.011 + i * 1.9) * 1.6; for (const q of knot) { const e = Math.exp(-(((x - q[0]) / 26) ** 2)); y += e * (y0 >= q[1] ? 1 : -1) * Math.max(0, 8 - Math.abs(y0 - q[1]) * 0.35); } return [x, y]; }); }), { stroke: shade(look.wood, -0.38), width: 0.9, alpha: 0.6 });
    for (const q of knot) w.g.ellipse(q, 9, 4.4, { fill: shade(look.wood, -0.36) }).ellipse(q, 14, 6.6, { stroke: shade(look.wood, -0.42), width: 0.8, alpha: 0.7 });
  }), { layer: layer + 0.02 });
  if (straps) for (const e of [-1, 1]) { // an iron cap at each end: front, top or bottom, and the end itself
    const x0 = e < 0 ? -left - 2 : right - 24, x1 = x0 + 26, H = h / 2 + 2, D = depth / 2 + 2, q = (d, up, dy) => onBeam({ at, tilt }, d, up, dy), o = { solid: true, color: look.iron, layer: layer + 0.05 }, end = e < 0 ? x0 : x1;
    w.face([q(x0, -H, -D), q(x1, -H, -D), q(x1, H, -D), q(x0, H, -D)], { ...o, normal: [0, -1, 0] }).face([q(x0, H, -D), q(x1, H, -D), q(x1, H, D), q(x0, H, D)], { ...o, normal: [s, 0, c] }).face([q(x0, -H, -D), q(x1, -H, -D), q(x1, -H, D), q(x0, -H, D)], { ...o, normal: [-s, 0, -c] }).face([q(end, -H, -D), q(end, H, -D), q(end, H, D), q(end, -H, D)], { ...o, normal: [e * c, 0, -e * s] });
    w.decal([at[0], at[1] - D, at[2]], [c, 0, -s], [-s, 0, -c], () => { for (const y of [-h * 0.27, h * 0.27]) w.g.circle([(x0 + x1) / 2, y], 3.6, { fill: shade(look.iron, 0.3), stroke: look.edge, width: 0.8 }); }, { layer: layer + 0.06 });
  }
  return w;
}
/** A point on a tilted beam: d along it from the turning point (left is negative), up above its middle line. */
export const onBeam = ({ at = [0, 0, 0], tilt = 0 }, d, up = 0, dy = 0) => [at[0] + d * Math.cos(tilt) + up * Math.sin(tilt), at[1] + dy, at[2] - d * Math.sin(tilt) + up * Math.cos(tilt)];
/** The iron bracket a beam turns on. at: the turning point. h: from there down to the floor. depth: of the beam between its cheeks. */
export function pivot(w, look, { at = [0, 0, 0], h = 110, depth = 60, layer = 0, foot = h * 0.62 }) {
  const cheek = [...range(13, (i) => polar(21, Math.PI * (1 + i / 12))), [foot * 0.72, h - 16], [foot, h - 16], [foot, h], [-foot, h], [-foot, h - 16], [-foot * 0.72, h - 16]], [x, y, z] = at, t = 13;
  w.extrude({ at: [x, y + depth / 2 + 2, z], axis: "y", shape: cheek, h: t, color: look.iron, layer: layer - 0.4 });
  w.extrude({ at: [x, y - depth / 2 - 2 - t, z], axis: "y", shape: cheek, h: t, color: look.iron, layer: layer + 0.3 });
  for (const k of [-1, 1]) w.cylinder({ at: [x + k * foot * 0.86, y - depth / 2 - 8, z - h + 16], r: 5, h: 5, n: 6, color: look.steel, layer: layer + 0.34 });
  return w.cylinder({ at: [x, y - depth / 2 - t - 9, z], axis: "y", r: 12, h: 8, n: 32, color: look.steel, layer: layer + 0.36 }).decal([x, y - depth / 2 - t - 9, z], [1, 0, 0], [0, 0, -1], () => w.g.circle([0, 0], 7.5, { stroke: shade(look.steel, -0.4), width: 0.9 }), { layer: layer + 0.37 });
}
/** A thick floor or shelf of planks. x: [from, to], y: [front, back], z: the height of its top. */
export function floor(w, look, { x = [-300, 300], y = [-110, 110], z = 0, h = 26, planks = 4, layer = 0, color = shade(look.wood, -0.16) }) {
  const mid = [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, z - h], { g } = w;
  w.box({ at: mid, size: [x[1] - x[0], y[1] - y[0], h], color, layer });
  w.paint([mid[0], mid[1], z], () => {
    const rows = range(planks + 1, (i) => lerp(y[0], y[1], i / planks)), dark = { stroke: shade(color, -0.5), width: 0.9 };
    g.line(rows.slice(1, -1).map((v) => [w.p([x[0], v, z]), w.p([x[1], v, z])]), dark);
    g.line(range(planks * 3, (i) => { const v = lerp(y[0], y[1], (i + 0.3 + hash(i, 5) * 0.4) / (planks * 3)), a = lerp(x[0], x[1], hash(i, 6) * 0.5), b = a + (x[1] - x[0]) * (0.2 + 0.3 * hash(i, 7)); return [w.p([a, v, z]), w.p([b, v, z])]; }), { stroke: shade(color, -0.3), width: 0.8, alpha: 0.6 });
    g.line(range(3, (i) => range(30, (k) => w.p([lerp(x[0], x[1], k / 29), y[0], z - h * (0.27 + 0.23 * i) + Math.sin(k * 0.7 + i) * 0.8]))), { stroke: shade(color, -0.55), width: 0.8, alpha: 0.55 });
  }, { layer: layer + 0.02 });
  return w;
}

// ---- Wheels. All face you: at is the middle of the front face, the thickness runs away along y.
const pane = (r0, r1, a0, a1, bend) => {
  const m = 13, c = Math.min(0.13 * (r1 - r0), 0.32 * r0 * (a1 - a0)), side = (a, dir) => range(m, (i) => { const k = 0.5 - 0.5 * Math.cos((Math.PI * i) / (m - 1)), q = dir > 0 ? k : 1 - k, r = lerp(r0, r1, q), e = Math.max(0, 1 - Math.min(r - r0, r1 - r) / c); return polar(r, a + bend * Math.sin(Math.PI * q * 0.5) + (dir * c * (1 - Math.sqrt(1 - e * e))) / r); });
  const arc = (r, a, b, n) => range(n, (i) => polar(r, lerp(a, b, (i + 0.5) / n)));
  return [...side(a0, 1), ...arc(r1, a0 + bend + c / r1, a1 + bend - c / r1, 10), ...side(a1, -1), ...arc(r0, a1 - c / r0, a0 + c / r0, 5)];
};
/** The gaps between spokes, as outlines you can pass to `holes`. r0 to r1, n spokes, thick: width of a spoke. bend curves them. */
export const windows = (r0, r1, n, thick, angle = 0, bend = 0) => range(n, (i) => { const a = angle + (i * TAU) / n; return pane(r0, r1, a + thick / 2 / r0 * 0.8, a + TAU / n - thick / 2 / r0 * 0.8, bend); });
const hub = (w, look, { at: [x, y, z], r, bore, angle, layer, color, alpha: al }) => {
  w.cylinder({ at: [x, y - r * 0.2, z], axis: "y", r, h: r * 0.2, n: 40, color, alpha: al, layer: layer + 0.1 });
  return w.cylinder({ at: [x, y - r * 0.32, z], axis: "y", r: bore, h: r * 0.14, n: 32, color: look.steel, alpha: al, layer: layer + 0.12 }).decal([x, y - r * 0.32, z], [Math.cos(angle), 0, -Math.sin(angle)], [-Math.sin(angle), 0, -Math.cos(angle)], () => w.g.rect(bore * 0.55, -bore * 0.2, bore * 0.75, bore * 0.4, { fill: shade(look.steel, -0.35), stroke: look.edge, width: 0.9, alpha: al }).circle([0, 0], bore * 0.18, { fill: shade(look.steel, -0.6), alpha: al }), { layer: layer + 0.13 });
};
/** A toothed wheel. angle turns it (a tooth points right at 0). Use mesh() from math.mjs for the angle of its neighbor.
 *  spokes: 0 for a solid wheel. Two wheels mesh when their centers are pitch(a) + pitch(b) apart. */
export function cog(w, look, { at = [0, 0, 0], teeth = 24, m = M, angle = 0, depth = 32, spokes = 6, bore = 24, boss, rim, color = look.iron, layer = 0, alpha: a }) {
  const r = pitch(teeth, m), hb = boss ?? Math.min(r * 0.5, bore * 2), r1 = r - m * 1.15 - (rim ?? r * 0.17), open = spokes && r1 - hb > 26;
  w.extrude({ at, axis: "y", shape: outline(teeth, m, { phase: angle }), holes: open ? windows(hb * 1.12, r1, spokes, r * 0.15, angle) : [], h: depth, color, layer, alpha: a });
  w.decal(at, [1, 0, 0], [0, 0, -1], () => { w.g.circle([0, 0], r - m * 1.9, { stroke: shade(color, 0.42), width: 1, alpha: a }); if (open) w.g.circle([0, 0], r1 + m * 0.7, { stroke: shade(color, -0.4), width: 1, alpha: a }); }, { layer: layer + 0.05 });
  return hub(w, look, { alpha: a, at, r: hb, bore, angle, layer, color });
}
/** A heavy wheel: flywheel, hand wheel, belt wheel. rim: how thick the rim is. bend curves the spokes, 0 is straight. */
export function wheel(w, look, { at = [0, 0, 0], r = 200, rim = r * 0.22, spokes = 6, angle = 0, depth = 60, bore = 24, bend = 0.55, thick = r * 0.11, color = look.iron, layer = 0, alpha: a }) {
  const hb = Math.max(bore * 1.9, r * 0.2), ri = r - rim, [x, y, z] = at, e = depth * 0.22, lip = shade(color, 0.42);
  w.cylinder({ at, axis: "y", r, inner: ri, h: depth, n: 120, color, layer, alpha: a });
  w.cylinder({ at: [x, y + e, z], axis: "y", r: ri + 1, h: depth - 2 * e, n: 96, holes: windows(hb * 1.1, ri - r * 0.045, spokes, thick, angle, bend), color, layer: layer + 0.02, alpha: a });
  w.decal(at, [1, 0, 0], [0, 0, -1], () => { const c = range(120, (i) => polar(r, (i / 120) * TAU)), d = range(120, (i) => polar(ri, (i / 120) * TAU)); w.g.poly([c, d], { rule: "evenodd", fill: w.tone([0, -1, 0], color), stroke: look.edge, width: 1.1, alpha: a }).circle([0, 0], r - rim * 0.1, { stroke: lip, width: 1, alpha: a }).circle([0, 0], ri + rim * 0.1, { stroke: lip, width: 1, alpha: a }); }, { layer: layer + 0.04 });
  return hub(w, look, { alpha: a, at: [x, y + e * 0.4, z], r: hb, bore, angle, layer: layer + 0.05, color });
}
/** A steel post with teeth, sliding up or down. x: the line where its teeth touch a wheel, z: [bottom, top], side: -1 has teeth on its left, 1 on its right.
 *  tooth: the height of any gap. A wheel with angle 0 has a tooth pointing right, so give it the height of the wheel's center, then subtract how far the post has gone down. */
export function rack(w, look, { x = 0, y = 0, z = [0, 300], side = -1, tooth = 0, m = M, wide = 30, depth = 32, layer = 0, color = look.steel }) {
  const step = Math.PI * m, k0 = Math.ceil((z[0] - tooth) / step), k1 = Math.floor((z[1] - tooth) / step), pts = [], out = (q) => side * q;
  for (let k = k1; k > k0; k--) { const c = tooth + (k - 0.5) * step; for (const [h, f] of [[-1.15 * m, 0.31], [0, 0.245], [0.95 * m, 0.115], [0.95 * m, -0.115], [0, -0.245], [-1.15 * m, -0.31]]) pts.push([out(h), -(c + f * step)]); }
  const shape = [[out(-1.15 * m), -z[1]], ...pts, [out(-1.15 * m), -z[0]], [out(-1.15 * m - wide), -z[0]], [out(-1.15 * m - wide), -z[1]]];
  return w.extrude({ at: [x, y - depth / 2, 0], axis: "y", shape, h: depth, color, layer });
}
/** A steel shaft along y. at: its front end. */
export const shaft = (w, look, { at = [0, 0, 0], r = 24, length = 200, layer = 0, color = look.steel, ...o }) => w.lathe({ at, axis: "y", profile: [[0.1, 0], [r - 3, 0], [r, 3], [r, length]], n: 40, gloss: 0.5, color, layer, creases: [1, 2], ...o });
/** A crank arm with a wooden handle toward you. at: the center it turns on, r: arm, angle. The grip is at spot(at, r, angle, -60). */
export function crank(w, look, { at = [0, 0, 0], r = 120, angle = 0, bore = 22, layer = 0, color = look.iron, handle = 84 }) {
  const c = Math.cos(angle), s = Math.sin(angle), [x, y, z] = at, a = bore * 1.45, b = 17, arm = [...range(15, (i) => polar(a, Math.PI / 2 + (Math.PI * i) / 14)), ...range(15, (i) => add([r, 0], polar(b, -Math.PI / 2 + (Math.PI * i) / 14)))].map(([u, v]) => [u * c - v * s, u * s + v * c]), [hx, , hz] = spot(at, r, angle);
  w.extrude({ at, axis: "y", shape: arm, h: 16, smooth: true, color, layer }).cylinder({ at: [x, y - 5, z], axis: "y", r: bore, h: 5, n: 36, color: look.steel, layer: layer + 0.05 });
  return w.lathe({ at: [hx, y - handle, hz], axis: "y", profile: [[0.1, 0], [11, 1], [14.5, 8], [15.5, 24], [13, handle * 0.62], [13.5, handle * 0.86], [9, handle * 0.93], [8, handle]], n: 30, color: look.wood, creases: [5], layer: layer + 0.1 });
}
/** Ball bearing. at: middle of the front face, bore: the shaft's radius, r: outside. turn: the shaft's angle. The balls roll and lag behind it, as real ones do. */
export const cageTurn = (turn, { bore = 24, r = 110 } = {}) => { const ri = lerp(bore, r, 0.27), ro = lerp(bore, r, 0.7); return (turn * ri) / (ri + ro); };
export function bearing(w, look, { at = [0, 0, 0], bore = 24, r = 110, balls = 9, turn = 0, depth = 44, layer = 0, outer = 1 }) {
  const ri = lerp(bore, r, 0.27), ro = lerp(bore, r, 0.7), rp = (ri + ro) / 2, rb = (ro - ri) / 2, [x, y, z] = at, cage = cageTurn(turn, { bore, r }), roll = (-cage * rp) / rb, { g } = w, mid = [x, y + depth / 2, z];
  if (outer > 0) w.cylinder({ at, axis: "y", r, inner: ro - 1, h: depth, n: 96, color: look.steel, layer, alpha: outer }).decal(at, [1, 0, 0], [0, 0, -1], () => g.circle([0, 0], lerp(ro, r, 0.18), { stroke: shade(look.steel, -0.3), width: 0.9, alpha: outer }).circle([0, 0], lerp(ro, r, 0.86), { stroke: shade(look.steel, 0.6), width: 1, alpha: outer }), { layer: layer + 0.02 });
  w.cylinder({ at: [x, y + depth * 0.4, z], axis: "y", r: ro - 1, inner: ri, h: depth * 0.5, n: 72, color: shade(look.steel, -0.55), edge: null, layer: layer + 0.04 }); // the dark of the groove
  w.decal(mid, [1, 0, 0], [0, 0, -1], () => { const gap = Math.asin(clamp((rb * 1.12) / rp)), a0 = (i) => cage + (i * TAU) / balls; for (let i = 0; i < balls; i++) g.arc([0, 0], rp, a0(i) + gap, a0(i + 1) - gap, { stroke: look.edge, thick: rb * 0.62 + 2 * g.px, cap: "butt" }).arc([0, 0], rp, a0(i) + gap, a0(i + 1) - gap, { stroke: look.bronze, thick: rb * 0.62, cap: "butt" }); }, { layer: layer + 0.06 });
  range(balls, (i) => { const a = cage + (i * TAU) / balls, c = spot(mid, rp, a); w.sphere({ at: c, r: rb, color: look.steel, gloss: 0.9, layer: layer + 0.08 }); w.decal(c, [1, 0, 0], [0, 0, -1], () => g.arc([0, 0], rb * 0.58, roll + i, roll + i + 1.1, { stroke: shade(look.steel, -0.42), width: 1.2, alpha: 0.8 }), { layer: layer + 0.09 }); });
  return w.cylinder({ at, axis: "y", r: ri + 1, inner: bore, h: depth, n: 72, color: look.steel, layer: layer + 0.12 }).decal(at, [1, 0, 0], [0, 0, -1], () => g.circle([0, 0], lerp(bore, ri, 0.8), { stroke: shade(look.steel, -0.3), width: 0.9 }), { layer: layer + 0.13 });
}

/** An iron holder standing on its foot, with a round hole for a bearing or a shaft. at: front middle of the hole, r: the hole, h: from the middle of the hole down to the floor. */
export function stand(w, look, { at = [0, 0, 0], r = 110, h = 190, depth = 56, layer = 0, color = look.iron }) {
  const R = r + 20, b = R + 44, ring = (q) => range(72, (i) => polar(q, (i / 72) * TAU)), a0 = 0.5, shape = [...range(41, (i) => polar(R, Math.PI - a0 + ((Math.PI + 2 * a0) * i) / 40)), [R * 0.94, h - 34], [b, h - 24], [b, h], [-b, h], [-b, h - 24], [-R * 0.94, h - 34]];
  w.extrude({ at, axis: "y", shape, holes: [ring(r)], h: depth, color, smooth: true, layer });
  w.decal(at, [1, 0, 0], [0, 0, -1], () => w.g.circle([0, 0], r + 5, { stroke: shade(color, 0.42), width: 1 }).circle([0, 0], R - 4, { stroke: shade(color, -0.4), width: 0.9 }), { layer: layer + 0.02 });
  for (const e of [-1, 1]) w.cylinder({ at: [at[0] + e * (b - 17), at[1] + depth / 2, at[2] - h + 24], r: 8, h: 7, n: 6, color: look.steel, layer: layer + 0.04 });
  return w;
}

// ---- Rope
/** A round thing through points in space: rope, wire, a ring. Drawn in short runs that sort by depth, so coils cross correctly. run: points in each. twist: a rope mark every so many points, 0 for wire. first: number of the first point, so marks line up when a rope is drawn in pieces. */
export function hose(w, look, points, { r = 8, layer = 0, color = look.cream, twist = 0, run = points.length, first = 0 } = {}) {
  const q = points.map(w.p), n = q.length, lit = q.map((p, i) => { const d = perp(unit(sub(q[Math.min(n - 1, i + 1)], q[Math.max(0, i - 1)]))), c = -0.55 * d[0] - 0.835 * d[1]; return { d: c < 0 ? [-d[0], -d[1]] : d, c: Math.abs(c) }; }); // d points at the light
  for (let i = 0; i < n - 1; i += run) {
    const j = Math.min(n - 1, i + run), i0 = Math.max(0, i - 1), more = q.slice(i0, Math.min(n, j + 2)), body = q.slice(i, j + 1), mid = points[(i + j) >> 1], marks = [], strip = (a, b) => [...more.map((p, k) => add(p, lit[i0 + k].d, r * a(lit[i0 + k].c))), ...more.map((p, k) => add(p, lit[i0 + k].d, r * b(lit[i0 + k].c))).reverse()];
    if (twist) for (let k = i; k < j; k++) if ((k + first) % twist === 0) { const d = unit(sub(q[k + 1], q[k])), m = P(q[k], q[k + 1], 0.5), s = perp(d); marks.push([add(add(m, s, r * 0.9), d, r * 0.55), add(add(m, s, -r * 0.9), d, -r * 0.55)]); }
    w.paint(mid, () => w.g.line(body, { stroke: look.edge, thick: 2 * r + 2 * w.g.px, cap: "butt" }).line(more, { stroke: color, thick: 2 * r, cap: "butt" }).poly(strip(() => -1, (c) => -1 + 0.95 * c), { fill: shade(color, -0.22) }).poly(strip((c) => 0.55 + 0.2 * c, (c) => 0.55 - 0.25 * c), { fill: shade(color, 0.6), alpha: 0.9 }).line(marks, { stroke: look.edge, width: 0.9, alpha: 0.5, cap: "butt" }), { layer });
  }
  return w;
}
/** Rope through points in space. */
export const rope = (w, look, points, o = {}) => hose(w, look, points, { twist: 2, ...o });
/** Points for a rope lying on a wheel that faces you: center, radius to the middle of the rope, from angle a0 to a1. */
export const ropeArc = (c, r, a0, a1) => range(Math.max(3, Math.ceil(Math.abs(a1 - a0) * r / 9)) + 1, (i, n = Math.max(3, Math.ceil(Math.abs(a1 - a0) * r / 9))) => spot(c, r, lerp(a0, a1, i / n)));
/** Points along a straight piece, short enough to carry the twist. */
export const ropeLine = (a, b, gap = 9) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / gap)); return range(n + 1, (i) => a.map((v, k) => lerp(v, b[k], i / n))); };
/** Rope wound around a shaft that runs along y. at: where the first turn sits on the axis. a0: the angle where it arrives, turns: how many (negative winds the other way).
 *  tails: [[...points before], [...points after]] in space, joined on. Draw the shaft on the same layer number: half of the rope goes behind it. */
export function wound(w, look, { at = [0, 0, 0], r = 24, rope: q = 8, turns = 3, a0 = 0, gap = 2.15, tails = [[], []], layer = 0, color = look.cream }) {
  const n = Math.ceil(Math.abs(turns) * 34), pts = range(n + 1, (i) => { const a = a0 + (turns * TAU * i) / n; return { p: [at[0] + (r + q) * Math.cos(a), at[1] + (Math.abs(turns) * gap * q * i) / n, at[2] - (r + q) * Math.sin(a)], front: w.faces([Math.cos(a), 0, -Math.sin(a)]) }; });
  const all = [...tails[0].map((p) => ({ p })), ...pts, ...tails[1].map((p) => ({ p }))]; all.forEach((c, i) => { c.front ??= i < tails[0].length ? pts[0].front : pts.at(-1).front; });
  for (let i = 0; i < all.length;) { let j = i; while (j + 1 < all.length && all[j + 1].front === all[i].front) j++; rope(w, look, all.slice(Math.max(0, i - 2), j + 3).map((c) => c.p), { r: q, color, first: Math.max(0, i - 2), layer: layer + (all[i].front ? 0.3 : -0.3) }); i = j + 1; } // neighbors overlap a little, so no gap shows
  return pts.map((c) => c.p);
}
/** A pulley block: a grooved wheel between two cheeks. at: the center of the wheel, r: to the middle of the rope, angle turns the wheel, hook: 1 hangs from above, -1 carries from below, 0 none.
 *  wrap: [a0, a1] lays rope in the groove. Start the straight pieces at spot(at, r, a0) and spot(at, r, a1), on layer + 0.05. */
export function block(w, look, { at = [0, 0, 0], r = 60, angle = 0, hook = 1, wrap, rope: q = 8, layer = 0, color = look.iron }) {
  const [x, y, z] = at, R = r + q * 0.7, cheek = (k) => [...range(17, (i) => add([0, -k * (R + 16)], polar(17, (k > 0 ? Math.PI : 0) + (Math.PI * i) / 16))), ...range(17, (i) => polar(r * 0.52, (k > 0 ? 0 : Math.PI) + (Math.PI * i) / 16))], shape = cheek(hook || 1), { g } = w;
  w.extrude({ at: [x, y + q + 7, z], axis: "y", shape, h: 7, color, layer: layer - 0.2 });
  if (hook) hose(w, look, hook > 0 ? range(22, (i) => { const a = lerp(-0.5 * Math.PI, 0.86 * Math.PI, i / 21); return [x + 14 * Math.cos(a), y, z + R + 44 + 14 * Math.sin(a)]; }) : [[x, y, z - R - 16], ...range(22, (i) => { const a = lerp(0.5 * Math.PI, -0.92 * Math.PI, i / 21); return [x + 15 * Math.cos(a), y, z - R - 48 + 15 * Math.sin(a)]; })], { r: 5, color: look.steel, layer: layer - 0.1 });
  w.cylinder({ at: [x, y + 1, z], axis: "y", r: R, h: q + 4, n: 72, color: look.bronze, layer }).cylinder({ at: [x, y - 2, z], axis: "y", r: r - q, h: 4, n: 60, color: shade(look.bronze, -0.3), layer: layer + 0.02 });
  if (wrap) rope(w, look, ropeArc(at, r, ...wrap), { r: q, layer: layer + 0.05 });
  w.cylinder({ at: [x, y - q - 3, z], axis: "y", r: r - q * 0.35, h: 5, n: 72, color: look.bronze, holes: windows(r * 0.3, r * 0.72, 5, r * 0.16, angle), layer: layer + 0.1 });
  w.extrude({ at: [x, y - q - 14, z], axis: "y", shape: shape.map(([a, b]) => [a * 0.62, b < -r * 0.4 || b > r * 0.4 ? b : b * 0.62]), h: 7, color, layer: layer + 0.2 });
  return w.cylinder({ at: [x, y - q - 19, z], axis: "y", r: r * 0.16 + 3, h: 5, n: 28, color: look.steel, layer: layer + 0.22 });
}

// ---- Springs
/** A steel coil spring standing up from at. h: its length now, r: coil radius, turns, wire: thickness of the wire (radius). */
export function coil(w, look, { at = [0, 0, 0], h = 160, r = 36, turns = 7, wire = 5, layer = 0, color = look.steel }) {
  const n = Math.round(turns * 26), flat = 0.8, pts = range(n + 1, (i) => { const t = (i / n) * turns, k = t < flat ? 0 : t > turns - flat ? 1 : (t - flat) / (turns - 2 * flat), a = t * TAU; return add3(at, [r * Math.cos(a), r * Math.sin(a), wire + (t < flat ? t * wire * 0.5 : t > turns - flat ? h - 2 * wire - (turns - t) * wire * 0.5 : lerp(flat * wire * 0.5, h - 2 * wire - flat * wire * 0.5, k))]); });
  return hose(w, look, pts, { r: wire, color, layer, run: 6 });
}

// ---- Hands, life size beside the other parts. at: the point that touches. scale, rot and flip (left for right) change the pose. sleeve: how far it runs from the wrist, 110 at least.
// press: palm down on something whose top is at, forearm from the upper left. grip: a fist around a rope or bar that runs up and down through at, forearm from the right (draw the rope first).
// pinch: finger and thumb closing on something thin at at, forearm from the right (draw the thing first, it shows between the tips).
const curve = (p, closed) => through(p, 7, closed);
const POSE = {
  press: { wrist: [-128, -100], arm: [-0.79, -0.61], wide: [31, 40],
    back: [[[18, -52], [52, -53], [84, -42], [110, -21], [126, -5], [122, 2], [110, 1], [96, -8], [70, -20], [30, -20]]],
    body: [[-210, -125], [-134, -68], [-108, -48], [-93, -28], [-78, -8], [-52, 0], [-14, 1], [14, 0], [30, -9], [46, -17], [64, -15], [82, -6], [98, 1], [110, 1], [116, -5], [110, -15], [94, -28], [74, -41], [48, -49], [18, -56], [-22, -68], [-62, -84], [-92, -102], [-122, -126], [-172, -173]],
    front: [{ fill: [[-72, -44], [-44, -38], [-16, -20], [8, 0], [26, 16], [31, 26], [22, 31], [6, 26], [-20, 12], [-46, 2], [-70, -10], [-82, -28]], line: [[-60, -47], [-44, -38], [-16, -20], [8, 0], [26, 16], [31, 26], [22, 31], [6, 26], [-20, 12], [-46, 2], [-64, -5]] }],
    nails: [[[17, 14], [25, 19], [28, 25]], [[99, -21], [107, -14], [111, -8]]], marks: [[[66, -39], [70, -33], [69, -27]], [[-14, -8], [-8, -12], [-4, -16]], [[-96, -86], [-90, -76], [-88, -66]], [[-20, -60], [6, -54], [24, -50]]], shade: [[-210, -125], [-108, -48], [-78, -8], [-14, 1], [30, -9], [30, -20], [-10, -14], [-56, -18], [-88, -52], [-190, -132]] },
  grip: { wrist: [150, 6], arm: [0.97, 0.24], wide: [32, 40],
    back: [[[-8, -44], [-30, -54], [-42, -48], [-44, -34], [-34, -24], [0, -22]]],
    fingers: [[34, 34, -21, 11.5], [40, 13, -30, 13], [44, -11, -33, 13.5], [42, -36, -29, 13.5]],
    body: [[30, 45], [58, 47], [92, 40], [126, 34], [220, 56], [235, -6], [140, -28], [106, -42], [74, -55], [44, -52], [28, -46], [38, -30], [32, -23], [42, -8], [33, 1], [40, 16], [29, 23], [32, 34]], open: true,
    front: [], nails: [], marks: [[[44, -47], [56, -42], [60, -32]], [[33, -23], [50, -23], [66, -20]], [[33, 1], [52, 1], [68, 0]], [[29, 23], [48, 22], [62, 19]], [[128, -20], [132, -8], [131, 4]]], shade: [[30, 45], [58, 47], [92, 40], [126, 34], [220, 56], [226, 36], [126, 18], [88, 24], [30, 30]] },
  pinch: { wrist: [172, 8], arm: [0.95, 0.31], wide: [31, 40],
    back: [[[96, 34], [70, 26], [50, 30], [44, 42], [54, 52], [84, 56], [112, 52]], [[92, 14], [58, 8], [40, 14], [34, 27], [44, 38], [72, 41], [104, 40]]],
    body: [[238, 62], [150, 38], [122, 42], [96, 38], [74, 14], [60, -18], [46, -34], [34, -30], [22, -14], [12, -2], [1, -1], [-3, -9], [4, -26], [18, -50], [34, -62], [56, -64], [86, -60], [116, -48], [150, -34], [258, 3]],
    front: [{ fill: [[122, -2], [96, 2], [66, 4], [38, 1], [14, 0], [0, 4], [-3, 11], [6, 17], [30, 21], [58, 28], [88, 34], [116, 34]], line: [[108, 0], [96, 2], [66, 4], [38, 1], [14, 0], [0, 4], [-3, 11], [6, 17], [30, 21], [58, 28], [88, 34], [106, 36]] }],
    nails: [[[2, -18], [-1, -11], [2, -5]], [[2, 7], [10, 5], [18, 7]]], marks: [[[22, -44], [26, -36], [24, -30]], [[38, 8], [42, 13], [41, 18]], [[84, -52], [98, -46], [108, -38]]], shade: [[238, 62], [150, 38], [122, 42], [96, 38], [110, 24], [150, 22], [244, 44]] },
};
export function hand(g, look, o) {
  const { at, pose = "press", rot = 0, scale = 1, flip = false, sleeve: long = 420, alpha: al = 1, color = look.skin } = o, H = POSE[pose], pen = { stroke: look.edge, width: 1.4 }, dark = shade(color, -0.2), n = perp(H.arm), s0 = H.wrist, out = (d, v) => add(add(s0, H.arm, d), n, v), sleeve = Math.max(110, long);
  return g.with({ at, rot, scale: [flip ? -scale : scale, scale], alpha: al }, () => {
    for (const b of H.back) g.poly(curve(b, true), { fill: dark, ...pen });
    const body = H.open ? [...curve(H.body.slice(0, 11)), ...H.body.slice(11)] : curve(H.body, true);
    g.poly(body, { fill: color, ...pen });
    g.with({ clip: body }, () => g.poly(curve(H.shade, true), { fill: dark, alpha: 0.75 }));
    for (const [x1, y, x0, r] of H.fingers ?? []) { const roll = [[x1, y - r], ...range(11, (i) => polar(r, -Math.PI / 2 - (Math.PI * i) / 10, [x0 + r, y])), [x1, y + r]]; g.poly([...roll, [x1 + 14, y + r * 0.8], [x1 + 14, y - r * 0.8]], { fill: color }).poly([[x1, y + r * 0.25], [x0 + 4, y + r * 0.25], ...range(6, (i) => polar(r, Math.PI * (0.92 - i * 0.084), [x0 + r, y])), [x1, y + r]], { fill: dark, alpha: 0.7 }).line(roll, pen); }
    for (const f of H.front) g.poly(curve(f.fill, true), { fill: color }).line(curve(f.line), pen);
    g.line(H.nails.map((l) => curve(l)), { stroke: shade(color, 0.55), width: 2.2 }).line([...H.nails, ...H.marks].map((l) => curve(l)), { stroke: shade(color, -0.5), width: 0.9 });
    const e = 46, c0 = H.wide[1], cloth = [out(e + 20, -c0), out(sleeve, -c0 * 1.45), out(sleeve, c0 * 1.45), out(e + 20, c0)], cuff = [out(e, -c0 - 5), ...range(7, (i) => out(e - 5 * Math.sin((Math.PI * i) / 6), lerp(-c0 - 5, c0 + 5, i / 6))), out(e, c0 + 5), out(e + 44, c0 + 6), ...range(7, (i) => out(e + 44 - 5 * Math.sin((Math.PI * i) / 6), lerp(c0 + 6, -c0 - 6, i / 6))), out(e + 44, -c0 - 6)], low = n[1] > 0 ? 1 : -1;
    g.poly(cloth, { fill: look.cream, ...pen }).poly([out(e + 20, low * c0), out(sleeve, low * c0 * 1.45), out(sleeve, low * c0 * 0.5), out(e + 20, low * c0 * 0.3)], { fill: shade(look.cream, -0.24) }).line(range(Math.min(4, Math.max(0, Math.floor((sleeve - e - 60) / 70))), (i) => { const d = e + 70 + i * 70, k = i % 2 ? 1 : -1; return curve([out(d, k * c0 * 1.02), out(d + 22, k * c0 * 0.5), out(d + 54, k * c0 * 0.1)]); }), { stroke: shade(look.cream, -0.5), width: 1 });
    g.poly(cuff, { fill: look.cream, ...pen }); g.with({ clip: cuff }, () => g.poly([out(e - 9, low * c0 * 0.35), out(e + 50, low * c0 * 0.35), out(e + 50, low * (c0 + 9)), out(e - 9, low * (c0 + 9))], { fill: shade(look.cream, -0.24) }).line([[out(e + 1, -c0), out(e + 1, c0)], [out(e + 36, -c0), out(e + 36, c0)]], { stroke: shade(look.cream, -0.5), width: 0.9, dash: [4, 3] })); g.poly(cuff, pen);
  });
}

// ---- Locks. Flat section drawings: x runs into the lock from its front face, y is down, and 0 is the shear line, where the turning plug meets the body.
// The plug is 100 across (its axis is at y = 50). `cuts` are the heights of the key's cuts below the shear line, 26 (high) to 64 (deep), and also the lengths of the pins that fit them.
export const LOCK = { first: 52, gap: 44, blade: 262, rest: 78, axis: 50, r: 11, driver: 52, top: -130, cuts: [46, 34, 58, 40, 62] };
/** Height of the key's edge, k units from its shoulder toward the tip. */
export const keyEdge = (k, cuts = LOCK.cuts) => (k > LOCK.blade || k < -30 ? Infinity : Math.max(22, ...cuts.map((c, i) => c - Math.max(0, Math.abs(k - LOCK.first - i * LOCK.gap) - 7) * 0.95), 22 + (k - LOCK.blade + 44) * 1.2));
/** Where the point of pin i rests when the key's shoulder is `out` units short of home. Its top is this minus its length: 0 means it is on the shear line. */
export const pinTip = (i, out = 0, cuts = LOCK.cuts) => Math.min(LOCK.rest, ...range(13, (j) => { const d = (j - 6) * 1.8; return keyEdge(LOCK.first + i * LOCK.gap + out + d, cuts) + 0.8 * Math.max(0, Math.abs(d) - 3); }));
const tilted = (g, turn, fn) => { const c = Math.cos(turn); return Math.abs(c) < 0.03 ? g : g.with({ at: [0, LOCK.axis * (1 - c)], scale: [1, c] }, fn); }; // edge on: nothing to see
/** A key. at: its shoulder on the shear line, tip to the right. turn: radians about its own axis. bow: "ring", "square" or none. */
export function key(g, look, { at = [0, 0], cuts = LOCK.cuts, turn = 0, bow = "ring", color = look.steel, blank = 0 }) {
  const B = LOCK.blade, edge = range(132, (i) => { const k = (i / 131) * B; return [k, lerp(keyEdge(k, cuts), Math.max(22, 22 + (k - B + 44) * 1.2), blank)]; }), stem = [[-31, 22], ...edge, [B - 10, 84], [B - 20, 88], [-31, 88]], ring = (r, ry) => range(48, (i) => [-84 + r * Math.cos((i / 48) * TAU), 55 + ry * Math.sin((i / 48) * TAU)]), square = (e) => curve([[-30 - e, 6 + e], [-120 + e, 0 + e], [-132 + e, 14 + e], [-132 + e, 96 - e], [-120 + e, 110 - e], [-30 - e, 104 - e]], true);
  const head = bow === "ring" ? [ring(64, 60), ring(33, 29)] : bow ? [square(0), range(28, (i) => polar(15, (i / 28) * TAU, [-104, 55]))] : null, th = 13 * Math.sin(Math.abs(turn));
  return g.with({ at }, () => {
    for (let i = 0; i < (th > 0.5 ? 6 : 1); i++) { const last = th <= 0.5 || i === 5, dy = th > 0.5 ? lerp(-th / 2, th / 2, i / 5) : 0, o = { fill: last ? color : shade(color, -0.35), stroke: look.edge, width: 1.3, alpha: 1 };
      g.with({ at: [0, dy] }, () => tilted(g, turn, () => { if (head) g.poly(head, { ...o, rule: "evenodd" }); g.poly(stem, o); if (last) { g.poly([[-28, 22.7], [-28, 87.3], [-38, 87.3], [-38, 22.7]], { fill: color }).poly([[-26, 70], [B - 22, 70], [B - 16, 77], [-26, 77]], { fill: shade(color, -0.24) }).line([[-26, 70], [B - 22, 70]], { stroke: shade(color, -0.5), width: 0.9 }).line([[-26, 77], [B - 17, 77]], { stroke: shade(color, 0.6), width: 1 }).line([[-6, 23], [-6, 87]], { stroke: shade(color, -0.4), width: 1 }); if (head) g.line([...head[0], head[0][0]].map(([x, y]) => [-84 + (x + 84) * 0.9, 55 + (y - 55) * 0.9]), { stroke: shade(color, 0.55), width: 1 }); } })); }
  });
}
/** A round pin seen from the side, from y0 (top) to y1. tip: true gives it a blunt point. */
export function pin(g, look, x, y0, y1, { r = LOCK.r, color = look.cream, tip = false } = {}) {
  const e = tip ? r * 0.58 : 1.5; return g.poly([[x - r + 1.5, y0], [x + r - 1.5, y0], [x + r, y0 + 1.5], [x + r, y1 - e], [x + (tip ? 3 : r - 1.5), y1], [x - (tip ? 3 : r - 1.5), y1], [x - r, y1 - e], [x - r, y0 + 1.5]], { fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(color, -0.12)], [0.28, shade(color, 0.4)], [0.55, color], [1, shade(color, -0.42)]]), stroke: look.edge, width: 1.1 });
}
/** The pin tumbler lock, cut open along its length. out: how far the key is from home (null: no key), turn: the plug, radians (only when the pins allow it), cuts: the lock's pins,
 *  keyCuts: the key's own cuts if it is another key, line: 0 to 1 shows the shear line, body: false leaves out the casing. */
export function lock(g, look, { out = null, turn = 0, cuts = LOCK.cuts, keyCuts = cuts, line = 0, bow = "ring", body = true, showKey = true }) {
  const n = cuts.length, L = LOCK.first + (n - 1) * LOCK.gap + 42, X = (i) => LOCK.first + i * LOCK.gap, dark = shade(look.iron, -0.62), tips = cuts.map((_, i) => (out == null ? LOCK.rest : pinTip(i, out, keyCuts))), tops = tips.map((t, i) => t - cuts[i]), w = LOCK.r + 1.5;
  if (body) { const shell = [[0, -146], [L + 16, -146], [L + 16, 122], [0, 122]]; g.poly(shell, { fill: shade(look.iron, 0.1), stroke: look.edge, width: 1.5 }).hatch(shell, { gap: 9, stroke: shade(look.iron, -0.45), width: 1, alpha: 0.75 }); }
  g.poly([[0, 0], [L, 0], [L, 100], [0, 100]], { fill: g.linear([0, 0], [0, 100], [[0, shade(look.bronze, -0.3)], [0.35, shade(look.bronze, 0.22)], [1, shade(look.bronze, -0.42)]]), stroke: look.edge, width: 1.3 });
  for (let i = 0; i < n; i++) g.rect(X(i) - w, LOCK.top, 2 * w, -LOCK.top + 0.6, { fill: dark, stroke: look.edge, width: 1 });
  tilted(g, turn, () => {
    const face = [[0, 0], [L, 0], [L, 100], [0, 100]]; g.poly(face, { fill: shade(look.bronze, 0.12), stroke: look.edge, width: 1.3 }).hatch(face, { gap: 9, slope: Math.PI / 4, stroke: shade(look.bronze, -0.45), width: 1, alpha: 0.6 });
    for (let i = 0; i < n; i++) g.rect(X(i) - w, 0, 2 * w, 50, { fill: shade(look.bronze, -0.62) });
    g.poly([[0, 18], [L - 8, 18], [L - 8, 92], [0, 92]], { fill: shade(look.bronze, -0.62), stroke: look.edge, width: 1 }).line(cuts.flatMap((_, i) => [[[X(i) - w, 0], [X(i) - w, 18]], [[X(i) + w, 0], [X(i) + w, 18]]]), { stroke: look.edge, width: 1 });
  });
  if (out != null && showKey) key(g, look, { at: [-out, 0], cuts: keyCuts, turn, bow });
  tilted(g, turn, () => cuts.forEach((c, i) => pin(g, look, X(i), tops[i], tips[i], { tip: true })));
  cuts.forEach((c, i) => { const b = Math.min(tops[i], turn > 0.02 ? 0 : 99), t = b - LOCK.driver; g.spring([X(i), LOCK.top], [X(i), t], { turns: 7, r: 8, thick: 2, color: look.steel }); pin(g, look, X(i), t, b, { color: shade(look.steel, -0.18) }); });
  if (body) g.line([[-0.1, -146], [-0.1, 0]], { stroke: look.edge, width: 1.4 });
  if (line > 0) g.line([[-26, 0], [L + 34, 0]], { stroke: look.cream, width: 4.5, alpha: line, cap: "butt" }).line([[-26, 0], [L + 34, 0]], { stroke: look.edge, width: 1.4, alpha: line, dash: [7, 5], cap: "butt" });
  return { length: L, tops, tips };
}
/** The front of a cylinder lock: a round face with a keyhole that turns. */
export function lockFace(g, look, { at = [0, 0], r = 50, turn = 0 }) {
  const slot = [[-3, -0.68], [3, -0.68], [3, -0.2], [7, -0.12], [7, 0.12], [-1, 0.2], [-1, 0.36], [6, 0.44], [6, 0.7], [-6, 0.7], [-6, 0.02], [-3, -0.04]].map(([x, y]) => [(x * r) / 50, y * r]);
  g.circle(at, r * 1.62, { fill: look.iron, stroke: look.edge, width: 1.4 }).circle(at, r * 1.5, { stroke: shade(look.iron, 0.45), width: 1 }).circle(at, r * 1.06, { fill: shade(look.iron, -0.5) });
  return g.with({ at, rot: turn }, () => g.circle([0, 0], r, { fill: look.bronze, stroke: look.edge, width: 1.3 }).circle([0, 0], r * 0.92, { stroke: shade(look.bronze, 0.5), width: 1 }).poly(slot, { fill: shade(look.bronze, -0.75), stroke: look.edge, width: 1 }));
}
/** A flat steel bolt seen from the side, with the slot that a turning pin pushes in. at: the middle of the slot. up: how far it reaches above that, down: below. */
export function bolt(g, look, { at = [0, 0], up = 190, down = 44, wide = 54, slot = 30, color = look.steel }) {
  const [x, y] = at, h = wide / 2; return g.poly([[x - h, y - up + 7], [x - h + 7, y - up], [x + h - 7, y - up], [x + h, y - up + 7], [x + h, y + down], [x - h, y + down]], { fill: g.linear([x - h, 0], [x + h, 0], [[0, shade(color, 0.3)], [0.5, color], [1, shade(color, -0.3)]]), stroke: look.edge, width: 1.4 }).line([[x - h + 6, y - up + 8], [x - h + 6, y + down - 3]], { stroke: shade(color, 0.65), width: 1.1 }).rect(x - h + 7, y - slot / 2, wide - 14, slot, { fill: shade(color, -0.72), stroke: look.edge, width: 1.1 });
}
