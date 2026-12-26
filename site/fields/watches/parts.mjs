// Objects shared by the Watches drawings. 20 units are 1 mm, the same on every page.
// All of them stand in a space from engine/solid.mjs: z is up, wheels lie flat, and the view looks at the dial side.
// Seen from there the barrel turns counterclockwise, the center wheel clockwise, and so on down the train.
// Angles are radians, counterclockwise, except clock hands, which count clockwise from 12.
// Everything is painted by height: a part's layer is its top z. Give your own solids `layer: z` as well and they stack correctly.
import { TAU, add, clamp, lerp, mod, perp, polar, rad, range, smooth, smoother, solve, sub, through, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

const memo = new Map(), keep = (key, make) => { let v = memo.get(key); if (v === undefined) memo.set(key, (v = make())); return v; };
export const circle = (r, n = 72, a0 = 0) => range(n, (i) => polar(r, a0 + (i / n) * TAU));
const back = (r) => [...r].reverse();
/** Round the sharp corners of an outline by about `by` units. */
export function rounded(pts, by = 3) {
  const n = pts.length, out = [];
  pts.forEach((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], u = unit(sub(a, p)), v = unit(sub(b, p)), c = u[0] * v[0] + u[1] * v[1];
    if (c < -0.8) return out.push(p);
    const k = Math.min(by, Math.hypot(...sub(a, p)) * 0.48, Math.hypot(...sub(b, p)) * 0.48), A = add(p, u, k), B = add(p, v, k);
    for (let j = 0; j <= 5; j++) { const t = j / 5; out.push([(1 - t) ** 2 * A[0] + 2 * t * (1 - t) * p[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * p[1] + t * t * B[1]]); }
  });
  return out;
}

// ---- Ground work
/** The page directions of x, y and z at a point of the space. */
const axes = (w, at) => { const O = w.p(at), d = (v) => sub(w.p([at[0] + v[0], at[1] + v[1], at[2] + v[2]]), O); return { O, X: d([1, 0, 0]), Y: d([0, 1, 0]), Z: d([0, 0, 1]) }; };
const away = (g, [x, y], r) => { const v = g.env.view; return x + r < v[0] || x - r > v[2] || y + r < v[1] || y - r > v[3]; };
/** Draw on a level plane at height z right now, in its own x and y (y points away from the reader). Use inside w.paint. For lettering pass flip: true, then y points toward the reader. */
export function onPlane(w, at, draw, flip) {
  const { g } = w, { O, X, Y } = axes(w, at), k = flip ? -1 : 1, area = Math.abs(X[0] * Y[1] - X[1] * Y[0]), px = g.px;
  if (area < 1e-3) return;
  g.ctx.save(); g.ctx.transform(X[0], X[1], k * Y[0], k * Y[1], O[0], O[1]); g.px = px / Math.sqrt(area); draw(g); g.ctx.restore(); g.px = px;
}
/** Brushed metal: two soft bands of light that stay put while the wheel turns under them. */
function sheen(g, color, k = 1) {
  const q = g.ctx.createConicGradient?.(rad(38), 0, 0); if (!q) return color;
  const hi = shade(color, 0.3 * k), lo = shade(color, -0.13 * k);
  [[0, color], [0.1, hi], [0.14, hi], [0.27, color], [0.37, lo], [0.5, color], [0.6, hi], [0.64, hi], [0.77, color], [0.87, lo], [1, color]].forEach(([t, c]) => q.addColorStop(t, c));
  return q;
}

/** Paint side walls from far to near. Walls at nearly the same depth and in the same color are painted together, which keeps frames fast. walls: [{ y: depth down the page, q: [top, top, bottom, bottom], c: color }] */
function flanks(g, walls, step, edge) {
  walls.sort((a, b) => a.y - b.y);
  for (let i = 0; i < walls.length; ) {
    const y0 = walls[i].y, by = new Map(), low = [];
    for (; i < walls.length && walls[i].y - y0 <= step; i++) { const { c, q } = walls[i]; by.get(c)?.push(q) ?? by.set(c, [q]); if (edge) low.push([q[3], q[2]]); }
    for (const [c, qs] of by) g.poly(qs, { fill: c, stroke: c, width: 0.6 });
    if (edge) g.line(low, { stroke: edge, width: 0.9 });
  }
}
/** Tone of a wall facing n, in steps, so that neighboring walls can share a color. */
const facing = (w, n, color, gloss) => { const a = Math.round(Math.atan2(n[1], n[0]) * 9) / 9; return w.tone([Math.cos(a), Math.sin(a), 0], color, gloss); };

/** A flat piece of metal of any outline. rings: [outline, ...holes], around 0,0.
 *  o: { at: [x, y, z of its underside], h, color, angle, shine (0-1), cast: how far below its shadow lands, grooves: [radii], sides: "all" | "in" | "out", top, alpha, layer, light: false for no bright edge } */
export function slab(w, look, rings, o) {
  const { at: [x, y, z], h = 6, color = look.brass, angle = 0, shine = 1, cast = 0, grooves, sides = "all", top = true, light = true } = o, { g } = w;
  if ((o.alpha ?? 1) < 0.004) return w;
  return w.paint([x, y, z + h], () => {
    const { O, X, Y, Z } = axes(w, [x, y, z + h]), k = Math.hypot(...X), R = keepR(rings[0]);
    if (away(g, O, R * k + (h + cast) * Math.hypot(...Z))) return;
    const c = Math.cos(angle), s = Math.sin(angle), at = ([a, b]) => { const u = a * c - b * s, v = a * s + b * c; return [O[0] + u * X[0] + v * Y[0], O[1] + u * X[1] + v * Y[1]]; };
    const P = rings.map((r) => r.map(at)), D = [-Z[0] * h, -Z[1] * h], deep = Math.hypot(...D) / g.px;
    const paint = () => {
      if (cast && top) { const S = [0.42 * cast * k, -Z[1] * cast * 0.55 + 0.3 * cast * k]; g.poly(P.map((r) => r.map((p) => add(p, S))), { fill: look.shadow, alpha: 0.3, rule: "evenodd" }); }
      if (deep > 0.4) {
        const walls = [], dim = shade(color, -0.1);
        rings.forEach((r, i) => {
          if ((i ? "out" : "in") === sides) return;
          for (let j = 0; j < r.length; j++) {
            const q = (j + 1) % r.length, dx = r[q][0] - r[j][0], dy = r[q][1] - r[j][1], l = Math.hypot(dx, dy) || 1, e = i ? -1 : 1, a = (e * dy) / l, b = (-e * dx) / l, n = [a * c - b * s, a * s + b * c, 0];
            if (n[0] * w.eye[0] + n[1] * w.eye[1] <= 0.001) continue;
            const A = P[i][j], B = P[i][q]; walls.push({ y: A[1] + B[1], q: [A, B, add(B, D), add(A, D)], c: facing(w, n, dim, 0.2) });
          }
        });
        flanks(g, walls, Math.abs(D[1]) * 0.5, deep > 2 && look.edge);
      }
      if (!top) return;
      const x2 = g.ctx; x2.beginPath(); for (const r of P) { r.forEach((p, i) => (i ? x2.lineTo(p[0], p[1]) : x2.moveTo(p[0], p[1]))); x2.closePath(); }
      x2.save(); x2.transform(X[0], X[1], Y[0], Y[1], O[0], O[1]); x2.fillStyle = o.fill ?? (shine ? sheen(g, color, shine) : color); x2.fill("evenodd"); x2.restore();
      g.poly(P, { stroke: look.edge, width: o.width ?? 1.1 });
      if (light) g.poly(P, { stroke: shade(color, 0.6), width: 0.55, alpha: 0.6 });
      if (grooves) onPlane(w, [x, y, z + h], () => { for (const q of grooves) g.circle([0, 0], q, { stroke: shade(color, -0.42), width: 0.8, alpha: 0.6 }).circle([0, 0], q - 1.4 * g.px, { stroke: shade(color, 0.5), width: 0.6, alpha: 0.5 }); });
    };
    o.alpha < 1 ? g.with({ alpha: o.alpha }, paint) : paint();
  }, { layer: o.layer ?? z + h, nudge: o.nudge });
}
const sizes = new WeakMap(), keepR = (r) => { let v = sizes.get(r); if (!v) sizes.set(r, (v = Math.max(...r.map((p) => Math.hypot(p[0], p[1]))))); return v; };

/** A round bar between two points of the space: arbors, stems, posts, pins. o: { color, alpha, layer (default: its lowest z), cap: false } */
export function bar(w, look, a, b, r, o = {}) {
  const { g } = w, color = o.color ?? look.steel; if ((o.alpha ?? 1) < 0.004) return w;
  if (a[2] > b[2]) [a, b] = [b, a];
  return w.paint([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], () => {
    const { X } = axes(w, a), k = Math.hypot(...X), R = r * k, A = w.p(a), B = w.p(b); if (away(g, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], Math.hypot(...sub(A, B)) / 2 + R)) return;
    const d3 = sub3(b, a), l = Math.hypot(...d3) || 1, end = (d3[0] * w.eye[0] + d3[1] * w.eye[1] + d3[2] * w.eye[2]) / l, u = Math.hypot(...sub(B, A)) > 1e-6 ? unit(sub(B, A)) : [0, -1], n = perp(u), s = n[0] * -0.7 + n[1] * -0.7 > 0 ? 1 : -1, m = Math.abs(end) * R, rot = Math.atan2(n[1], n[0]);
    const tube = g.linear(add(A, n, s * R), add(A, n, -s * R), [[0, shade(color, -0.3)], [0.2, shade(color, 0.12)], [0.34, shade(color, 0.6)], [0.46, color], [0.8, shade(color, -0.48)], [1, shade(color, -0.36)]]);
    g.with({ alpha: o.alpha }, () => {
      const far = end >= 0 ? A : B, near = end >= 0 ? B : A;
      g.ellipse(far, R, m, { fill: shade(color, -0.4), stroke: look.edge, width: 1 }, rot).poly([add(A, n, R), add(B, n, R), add(B, n, -R), add(A, n, -R)], { fill: tube }).line([[add(A, n, R), add(B, n, R)], [add(A, n, -R), add(B, n, -R)]], { stroke: look.edge, width: 1, cap: "butt" });
      if (o.cap !== false) g.ellipse(near, R, m, { fill: shade(color, 0.18), stroke: look.edge, width: 1 }, rot);
    });
  }, { layer: o.layer ?? Math.min(a[2], b[2]) + 0.5 });
}
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// ---- The push of the spring: a line of light with brighter pulses running along it. pts are points of the space (or of the page, with w = g).
// Make it thinner and quicker as the force falls and the speed rises. o: { thick, run: how far the pulses have moved, gap: distance between them, alpha, layer, glow }
const LONG = (look) => [[0.56, 0.8, look.wind, 0.7], [0.28, 0.6, shade(look.wind, 0.8), 0.95]];
const FINE = (look) => keep("fine", () => range(10, (i) => [lerp(0.74, 0.1, i / 9), lerp(0.86, 0.5, i / 9), mix(look.wind, "#ffffff", clamp(i / 9 - 0.35)), 0.3])); // up close a pulse fades in more steps
export function push(w, look, pts, o = {}) {
  if (pts.length < 2 || (o.alpha ?? 1) < 0.004) return w;
  const g = w.g ?? w, { thick = 3, run = 0, gap = 60, alpha: a = 1, glow = 1 } = o, q = w.g ? pts.map((p) => w.p(p)) : pts, v = g.env.view, far = thick * 5;
  if (q.every((p) => p[0] < v[0] - far) || q.every((p) => p[0] > v[2] + far) || q.every((p) => p[1] < v[1] - far) || q.every((p) => p[1] > v[3] + far)) return w;
  const draw = () => {
    const long = q.length > 300; if (glow) for (const [k, s] of long ? [[3, 0.2]] : [[6.4, 0.05], [3.8, 0.1], [2.1, 0.2]]) g.line(q, { stroke: look.blue, thick: thick * k, alpha: s * glow * a, blend: "screen", join: "bevel", cap: q.length > 40 ? "round" : "butt" });
    g.line(q, { stroke: shade(look.blue, 0.14), thick, alpha: a, join: "bevel", cap: o.cap ?? "round" });
    for (const [L, k, c, s] of long ? LONG(look) : thick / g.px > 5 ? FINE(look) : [[0.62, 0.8, look.wind, 0.45], [0.44, 0.72, look.wind, 0.7], [0.24, 0.6, shade(look.wind, 0.8), 0.95]]) g.line(q, { stroke: c, thick: thick * k, dash: [gap * L, gap * (1 - L)], dashAt: gap * L * 0.5 - run, alpha: s * a, cap: "butt", join: "bevel" });
  };
  if (!w.g) { draw(); return w; }
  return w.paint(pts[Math.floor(pts.length / 2)], draw, { layer: o.layer ?? Math.max(...pts.map((p) => p[2])) + 0.6 });
}

// ---- Wheels. TRAIN holds the real counts of an 18,000 beat watch: one turn of the barrel takes 8 hours, the center wheel 1 hour, the fourth wheel 1 minute, the escape wheel 6 seconds.
// m is the size of the teeth (a wheel's radius is teeth * m / 2). leaves and lm are the pinion on the same arbor, which meshes with the wheel before it.
export const TRAIN = {
  barrel: { teeth: 80, m: 3 }, center: { teeth: 80, m: 2.4, leaves: 10, lm: 3 }, third: { teeth: 75, m: 2, leaves: 10, lm: 2.4 },
  fourth: { teeth: 80, m: 1.7, leaves: 10, lm: 2 }, escape: { teeth: 15, r: 46, leaves: 8, lm: 1.7 },
};
export const BEATS = 5; // a second
/** Distance between a wheel and the pinion it drives. */
export const reach = (wheel, next) => (wheel.teeth * wheel.m + next.leaves * next.lm) / 2;
const TOOTH = [[-1.35, 0.3], [-0.1, 0.265], [0.45, 0.225], [0.85, 0.14], [1.1, 0.04]], LEAF = [[-1.5, 0.17], [-0.4, 0.185], [0.25, 0.175], [0.6, 0.12], [0.78, 0.04]];
const toothed = (n, m, form, fine) => keep(`t${n},${m},${form.length},${form[0][0]},${fine}`, () => { const F = fine ? form : [form[0], form[1], form[4]], r = (n * m) / 2, out = []; for (let i = 0; i < n; i++) { for (const [d, k] of F) out.push(polar(r + d * m, ((i - k) / n) * TAU)); for (const [d, k] of back(F)) out.push(polar(r + d * m, ((i + k) / n) * TAU)); } return out; });
/** Openings between the spokes of a wheel. */
export const crossings = (n, hub, rim, wide) => keep(`c${n},${hub},${rim},${wide}`, () => range(n, (i) => { const a = (i / n) * TAU, b = a + TAU / n, o = Math.asin(wide / 2 / rim), q = Math.asin(Math.min(0.9, (wide * 1.35) / 2 / hub)); return rounded([...range(29, (j) => polar(rim, lerp(a + o, b - o, j / 28))), ...range(7, (j) => polar(hub, lerp(b - q, a + q, j / 6)))], rim * 0.05); }));
/** A toothed wheel. o: { at: [x, y, z of its underside], teeth, m, angle, h, spokes (0 for a solid disc), color, bore, alpha, cast, layer } */
export function wheel(w, look, o) {
  const { teeth, m, spokes = 5, h = 7, bore = 3 } = o, r = (teeth * m) / 2, rim = r - 1.35 * m - 2 - r * 0.075, hub = r * 0.2 + 2, k = m / w.g.px;
  const rings = keep(`w${teeth},${m},${spokes},${bore},${k > 2.4}`, () => [toothed(teeth, m, TOOTH, k > 2.4), ...(spokes ? crossings(spokes, hub, rim, r * 0.085 + 1) : []), ...(bore ? [circle(bore, bore > 20 ? 72 : 20)] : [])]);
  return slab(w, look, rings, { color: look.brass, grooves: spokes ? [hub * 0.66] : [rim, r * 0.42], ...o, h });
}
/** A pinion: a small steel gear with long leaves. o: { at, leaves, m, angle, h, alpha } */
export const pinion = (w, look, o) => slab(w, look, keep(`p${o.leaves},${o.m}`, () => [toothed(o.leaves, o.m, LEAF, true)]), { color: look.steel, h: 16, shine: 0.7, ...o });
/** A whole arbor: pinion on top, wheel below, a pivot at each end. o: { at: [x, y], top: z of the pinion's underside, z: underside of the wheel, part: TRAIN.third, angle, pinionAngle, jewels: true, alpha, cast } */
export function arbor(w, look, o) {
  const { at: [x, y], top, z, part: t, angle = 0, alpha: a = 1 } = o, r = o.r ?? clamp(t.lm * t.leaves * 0.17, 2.4, 5), pz = top + 16;
  if (o.jewels) jewel(w, look, { at: [x, y, z - 26], alpha: a });
  bar(w, look, [x, y, z - 22], [x, y, z], r * 0.62, { alpha: a, layer: z - 20 });
  if (t.teeth && t.m) wheel(w, look, { at: [x, y, z], teeth: t.teeth, m: t.m, angle, alpha: a, cast: o.cast });
  bar(w, look, [x, y, z + 7], [x, y, z + 13], r * 2, { alpha: a, layer: z + 7.2 }); bar(w, look, [x, y, z + 13], [x, y, top], r, { alpha: a, layer: z + 7.4 });
  pinion(w, look, { at: [x, y, top], leaves: t.leaves, m: t.lm, angle: o.pinionAngle ?? angle, alpha: a });
  if (o.pivot !== false) bar(w, look, [x, y, pz], [x, y, pz + 12], r * 0.62, { alpha: a, layer: pz + 0.2 });
  return w;
}

// ---- A jewel: a ruby ring in a gold setting, with a hollow that holds the oil. o: { at: [x, y, z], r, hole, setting: false, h, alpha }
export function jewel(w, look, o) {
  const { at: [x, y, z], r = 9, hole = 2.6, h = 4, alpha: a = 1 } = o, { g } = w;
  if (o.setting !== false) slab(w, look, keep(`js${r}`, () => [circle(r * 1.42, 48), back(circle(r, 48))]), { at: [x, y, z], h, color: look.gold, alpha: a });
  slab(w, look, keep(`j${r}`, () => [circle(r, 48)]), { at: [x, y, z - 0.4], h, color: look.ruby, shine: 0, alpha: a, light: false });
  return w.paint([x, y, z + h], () => g.with({ alpha: a }, () => onPlane(w, [x, y, z + h - 0.4], () => {
    g.circle([0, 0], r, { fill: g.radial([0, 0], r, [[0, shade(look.ruby, -0.5)], [0.55, shade(look.ruby, -0.18)], [0.8, look.ruby], [1, shade(look.ruby, 0.22)]]) });
    g.arc([0, 0], r * 0.8, rad(105), rad(190), { stroke: shade(look.ruby, 0.7), thick: r * 0.1, alpha: 0.8 }).circle([0, 0], r * 0.56, { stroke: shade(look.ruby, 0.4), width: 0.9, alpha: 0.8 }).arc([0, 0], r * 0.42, rad(-70), rad(20), { stroke: shade(look.ruby, 0.55), thick: r * 0.08, alpha: 0.7 });
    g.circle([0, 0], hole, { fill: look.edge });
  })), { layer: z + h + 0.1 });
}
/** A slotted screw head. o: { at: [x, y, z], r, turn, color (blue for a polished one), h } */
export function screw(w, look, o) {
  const { at: [x, y, z], r = 7, h = 3, turn: a = 0.5, color = look.steel } = o, { g } = w;
  slab(w, look, keep(`s${r}`, () => [circle(r, 40)]), { at: [x, y, z], h, color, alpha: o.alpha, cast: 2, layer: o.layer });
  return w.paint([x, y, z + h], () => g.with({ alpha: o.alpha ?? 1 }, () => onPlane(w, [x, y, z + h], () => g.circle([0, 0], r * 0.86, { stroke: shade(color, 0.6), width: 0.7, alpha: 0.7 }).line([polar(r * 0.95, a), polar(-r * 0.95, a)], { stroke: look.edge, thick: r * 0.27, cap: "butt" }))), { layer: (o.layer ?? z + h) + 0.1 });
}
/** A bridge: a nickel slab with a polished edge and stripes. o: { shape: outline, holes, at, h, stripes: width of a stripe or 0, alpha } */
export function bridge(w, look, o) {
  const { shape, holes = [], at = [0, 0, 0], h = 14, stripes = 16 } = o, { g } = w, color = o.color ?? look.nickel, top = [at[0], at[1], at[2] + h];
  slab(w, look, [shape, ...holes], { shine: 0.3, ...o, at, h, color });
  return w.paint(top, () => g.with({ alpha: o.alpha ?? 1 }, () => onPlane(w, top, () => {
    const xs = shape.map((p) => p[0] + p[1]), lo = Math.floor(Math.min(...xs) / 1.414 / (stripes || 1)), hi = Math.ceil(Math.max(...xs) / 1.414 / (stripes || 1)), R = keepR(shape) * 1.1;
    if (stripes) g.with({ clip: [shape, ...holes], rule: "evenodd" }, () => { for (let i = lo; i < hi; i++) { const c = [(i * stripes) / 1.414, (i * stripes) / 1.414], n = [0.7071, 0.7071], d = [-0.7071, 0.7071]; g.poly([add(c, d, -R), add(c, d, R), add(add(c, n, stripes), d, R), add(add(c, n, stripes), d, -R)], { fill: g.linear(c, add(c, n, stripes), [[0, alpha(shade(color, 0.5), 0.32)], [0.55, alpha(color, 0)], [1, alpha(shade(color, -0.5), 0.4)]]) }); } });
    g.poly([shape, ...holes], { stroke: shade(color, 0.65), thick: 1.6, alpha: 0.75 });
  })), { layer: at[2] + h + 0.05 });
}

// ---- The mainspring: one steel ribbon in an open drum. Its length never changes, so winding it packs the coils from the wall onto the post.
export const SPRING = { post: 26, wall: 104, coil: 4, thick: 2.9, long: 4500, high: 26 };
const coilR = (f, N, s) => { const { post: a, wall: b, coil: h } = SPRING, W = 1.1 + 2.6 * Math.sin(Math.PI * s), c = lerp(W / 2, N - W / 2, s); return a + 2 + h * f + (b - a - 2 - h * N) * smoother((f - c) / W + 0.5); };
const longOf = (N, s) => { let l = 0; for (let i = 0; i < 160; i++) l += coilR(((i + 0.5) / 160) * N, N, s); return (l / 160) * N * TAU; };
const TURNS = range(49, (i) => solve((N) => longOf(N, i / 48) - SPRING.long, 3, (SPRING.wall - SPRING.post - 2) / SPRING.coil));
/** Coils in the drum for wind 0 (run down) to 1 (fully wound). The difference is how many turns the watch can run. */
export const springTurns = (wind) => lerp(TURNS[0], TURNS[48], wind);
/** Where the post has turned to, for a given wind. The outer end is hooked to the drum at angle `drum`. */
export const postAngle = (wind, drum = 0) => drum + TAU * springTurns(wind);
/** Points [x, y] along the ribbon from the post to the wall. */
export function springPath(wind, drum = 0, per = 44) {
  const N = springTurns(wind), at = TURNS.findIndex((t) => t >= N - 1e-9), i = at < 0 ? 48 : at, s = i ? (i - 1 + (N - TURNS[i - 1]) / (TURNS[i] - TURNS[i - 1] || 1)) / 48 : 0, n = Math.ceil(N * per);
  return range(n + 1, (k) => { const f = (k / n) * N; return polar(coilR(f, N, clamp(s)), drum + TAU * (N - f)); });
}
/** The ribbon standing on its edge. o: { at: [x, y, z], wind, angle (of the drum), high, alpha, path: your own points } */
export function mainspring(w, look, o) {
  const { at: [x, y, z], wind = 0.6, angle = 0, high = SPRING.high, color = look.blue } = o, { g } = w, top = z + high;
  return w.paint([x, y, top], () => {
    const { O, X, Y, Z } = axes(w, [x, y, top]); if (away(g, O, SPRING.wall * Math.hypot(...X) + high)) return;
    const pts = o.path ?? springPath(wind, angle, clamp(Math.round(20 / g.px), 30, 80)), P = pts.map(([a, b]) => [O[0] + a * X[0] + b * Y[0], O[1] + a * X[1] + b * Y[1]]), D = [-Z[0] * high, -Z[1] * high];
    g.with({ alpha: o.alpha ?? 1 }, () => {
      if (Math.hypot(...D) / g.px > 1) {
        const walls = [], dark = shade(color, -0.2), turn1 = Math.round(P.length / Math.max(1, springTurns(wind))), far = pts.map((p) => Math.hypot(...p));
        for (let i = 1; i < P.length; i++) {
          const d = unit(sub(pts[i], pts[i - 1])), e = -d[1] * w.eye[0] + d[0] * w.eye[1] > 0 ? 1 : -1, n = [-d[1] * e, d[0] * e], next = far[i + (n[0] * pts[i][0] + n[1] * pts[i][1] > 0 ? turn1 : -turn1)];
          if (next !== undefined && Math.abs(next - far[i]) < SPRING.coil + 0.2) continue; // packed coils hide each other's sides
          walls.push({ y: P[i - 1][1] + P[i][1], q: [P[i - 1], P[i], add(P[i], D), add(P[i - 1], D)], c: facing(w, n, dark, 0.3) });
        }
        flanks(g, walls, Math.abs(D[1]) * 0.3);
      }
      onPlane(w, [x, y, top], () => g.line(pts, { stroke: look.edge, thick: SPRING.thick + 1.1, cap: "butt", join: "bevel" }).line(pts, { stroke: shade(color, 0.16), thick: SPRING.thick, cap: "butt", join: "bevel" }).line(pts, { stroke: shade(color, 0.72), thick: SPRING.thick * 0.26, alpha: 0.75, cap: "butt", join: "bevel" }));
    });
  }, { layer: o.layer ?? top });
}
/** The barrel: a drum with teeth around its foot. o: { at: [x, y, z], angle, wind, lid: 0-1 (closed), lift: how far the lid has risen, post: height of the square on top of the post, spring: false, alpha }. It stands 40 high. */
export const BARREL = { r: 120, drum: 113, inner: 107, high: 40, post: 26 };
export function barrel(w, look, o) {
  const { at: [x, y, z], angle = 0, wind = 0.6, lid = 0, lift = 0, post = 24, alpha: a = 1 } = o, B = BARREL, H = B.high, P = o.postAngle ?? postAngle(wind, angle);
  wheel(w, look, { at: [x, y, z], teeth: 80, m: 3, spokes: 0, bore: lid < 1 ? B.inner - 1 : 0, h: 9, angle, alpha: a, cast: o.cast, grooves: [B.drum + 1.5] });
  if (lid < 1) {
    const cup = keep("cup", () => [circle(B.drum, 120), circle(B.inner, 120)]);
    slab(w, look, keep("floor", () => [circle(B.inner, 96)]), { at: [x, y, z + 3], h: 6.2, color: mix(look.brass, look.edge, 0.56), shine: 0.8, alpha: a, light: false });
    slab(w, look, cup, { at: [x, y, z + 9], h: H - 9, sides: "in", top: false, layer: z + 9.6, alpha: a });
    if (o.spring !== false) mainspring(w, look, { at: [x, y, z + 10], wind, angle, alpha: a });
    bar(w, look, [x, y, z + 35.6], [x, y, z + 37], B.post, { alpha: a, layer: z + 36.1 }); // its side is hidden by the first coil
    slab(w, look, cup, { at: [x, y, z + 9], h: H - 9, sides: "out", angle, alpha: a, grooves: [110] });
  }
  if (lid > 0) slab(w, look, keep("lid", () => [circle(B.drum, 120)]), { at: [x, y, lid < 1 ? z + H + lift : z + 9], h: lid < 1 ? 4 : H - 9 + lift, angle, alpha: a * clamp(lid * 1.0001), grooves: [104, 100, 38, 30] });
  if (post) { const s = lid > 0 ? H + lift + 1 : 37; slab(w, look, keep("square", () => [rounded([[-10, -10], [10, -10], [10, 10], [-10, 10]], 2)]), { at: [x, y, z + s], h: Math.max(4, post + H - s), color: look.steel, angle: P, alpha: a, layer: z + Math.max(s, H) + 0.6 }); }
  return w;
}

// ---- Winding: the crown turns a 12-leaf pinion, a 30-tooth wheel and the 48-tooth ratchet, so one turn of the crown is a quarter turn of the post, or 2 hours of running.
export const RATCHET = { teeth: 48, r: 62.4, crown: 30, crownR: 39, leaves: 12, deep: 3.4 };
const wolf = (n, r) => keep(`wolf${n}`, () => range(n * 8, (i) => { const u = (i % 8) / 7; return polar(r + RATCHET.deep * (1 - 2 * u ** 1.25), ((Math.floor(i / 8) + u * 0.985) / n) * TAU); }));
const STEP = TAU / RATCHET.teeth;
/** The nearest angle at or before `a` where a tooth of the ratchet rests against the click at angle `click`. */
export const seated = (a, click = CLICK) => { const q = (a - click) / STEP; return click + (Math.floor(q - 0.08) + 0.08) * STEP; };
export const CLICK = rad(205);
/** The ratchet wheel and the click that stops it. It winds counterclockwise. o: { at: [x, y, z], angle, click: angle where the beak sits (false for none), h, alpha, spokes } */
export function ratchet(w, look, o) {
  const { at: [x, y, z], angle = 0, h = 8, click = CLICK, alpha: a = 1 } = o, { r, teeth, deep } = RATCHET;
  slab(w, look, keep(`ratchet${o.spokes ?? 6}`, () => [wolf(teeth, r), ...(o.spokes === 0 ? [] : crossings(o.spokes ?? 6, 22, 47, 8)), rounded([[-9, -9], [9, -9], [9, 9], [-9, 9]], 2)]), { at: [x, y, z], h, color: look.steel, angle, alpha: a, cast: o.cast, grooves: [53, 18] });
  if (click === false) return w;
  const u = mod((click - angle) / STEP, 1), lift = 2 * deep * (1 - u ** 1.25), tip = polar(r - deep, click), t = [-Math.sin(click), Math.cos(click)], n = polar(1, click), Q = add(add(tip, t, -46), n, 27), open = -lift / 46, base = Math.atan2(tip[1] - Q[1], tip[0] - Q[0]), L = Math.hypot(...sub(tip, Q));
  const beak = keep("beak", () => [[...range(17, (i) => polar(10.5, rad(62 + i * 14.75))), ...through([[7, -9.8], [18, -10], [L - 20, -10], [L - 9, -7.6], [L - 1.2, -2.2]], 6), [L, 0], ...through([[L - 4, -1.2], [L - 9.5, -2.9], [L - 13.5, -1.4], [L - 19, 2.8], [L - 27, 7.2], [18, 9.4]], 6)]]);
  const at = add([x, y], Q);
  slab(w, look, beak, { at: [...at, z], h, color: look.gold, angle: base + open, alpha: a, cast: o.cast });
  screw(w, look, { at: [...at, z + h], r: 6.4, turn: 0.9, alpha: a });
  // the wire that keeps pressing the beak into the teeth
  const T = base + open, hit = add(at, turn([L - 20, -10], T)), wire = through([add(hit, t, 5), add(hit, t, -3), add(add(at, n, 20), t, 4), add(add(at, n, 24), t, -14), add(add(at, n, 17), t, -34)], 14);
  w.paint([...hit, z + h], () => onPlane(w, [0, 0, z + h * 0.6], (g) => g.with({ alpha: a }, () => g.line(wire, { stroke: look.edge, thick: 4 }).line(wire, { stroke: look.blue, thick: 2.6 }).line(wire, { stroke: shade(look.blue, 0.6), thick: 0.7, alpha: 0.7 }))), { layer: z + h + 0.2 });
  return screw(w, look, { at: [...add(add(at, n, 17), t, -34), z], r: 5, h: h, turn: 2.2, alpha: a, layer: z + h + 0.3 });
}
/** The wheel between the stem and the ratchet. dir is the direction from the ratchet to it, angle the ratchet's. */
export const crownWheelAt = (dir) => polar(RATCHET.r + RATCHET.crownR, dir);
export const crownWheel = (w, look, o) => { const { at: [x, y, z], dir = 0, angle = 0, h = 8 } = o; slab(w, look, keep("cw", () => [wolf(RATCHET.crown, RATCHET.crownR), circle(8, 28)]), { at: [x, y, z], h, color: look.steel, angle: dir + Math.PI - ((angle - dir) * RATCHET.teeth) / RATCHET.crown, alpha: o.alpha, cast: o.cast, grooves: [31, 14] }); return screw(w, look, { at: [x, y, z + h], r: 11, turn: 2.6, alpha: o.alpha }); };
/** A bar with any outline (fluted, toothed) lying along x. shape is in [y, z]. o: { at: [x, y, z], long, shape, color, angle, alpha, layer, face: false to leave the outer end open } */
export function fluted(w, look, o) {
  const { at: [x, y, z], long = 20, shape, color = look.steel, angle = 0 } = o, { g } = w;
  return w.paint([x + long / 2, y, z], () => g.with({ alpha: o.alpha ?? 1 }, () => {
    const q = shape.map((p) => turn(p, angle)), A = q.map(([a, b]) => w.p([x, y + a, z + b])), B = q.map(([a, b]) => w.p([x + long, y + a, z + b])), walls = [];
    const vis = q.map((p, i) => { const e = q[(i + 1) % q.length], n = unit([e[1] - p[1], p[0] - e[0]]); return { n, on: n[0] * w.eye[1] + n[1] * w.eye[2] > 0 }; });
    vis.forEach((v, i) => { const j = (i + 1) % q.length, b = vis[(i + q.length - 1) % q.length]; if (v.on) walls.push({ d: w.depth([0, q[i][0], q[i][1]]), q: [A[i], A[j], B[j], B[i]], c: w.tone([0, ...v.n], color, 0.35), line: v.n[0] * b.n[0] + v.n[1] * b.n[1] < 0.6 }); });
    if (w.eye[0] < 0) g.poly(B, { fill: shade(color, -0.4) }); else g.poly(A, { fill: shade(color, -0.4), stroke: look.edge, width: 1.2 });
    for (const m of walls.sort((a, b) => b.d - a.d)) { g.poly(m.q, { fill: m.c, stroke: m.c, width: 0.6 }); if (m.line) g.line([m.q[0], m.q[3]], { stroke: look.edge, width: 0.9, alpha: 0.75, cap: "butt" }); }
    if (o.face !== false) g.poly(w.eye[0] < 0 ? A : B, { fill: w.tone([Math.sign(w.eye[0]) || 1, 0, 0], color), stroke: look.edge, width: 1 });
  }), { layer: o.layer ?? z });
}
/** The crown and its stem, lying along x. o: { at: [x, y, z] the inner end of the stem, stem: its length, angle, r, alpha }. Its angle is 4 times the ratchet's. */
export function crown(w, look, o) {
  const { at: [x, y, z], stem = 60, angle = 0, r = 36, alpha: a = 1 } = o, X = x + stem, L = o.layer ?? z, color = look.gold, flutes = keep(`crown${r}`, () => range(30 * 8, (i) => polar(r - 3.4 * (1 - Math.abs(Math.sin((Math.PI * (i % 8)) / 8)) ** 0.6), (i / 240) * TAU)));
  if (o.pinion !== false) fluted(w, look, { at: [x - 4, y, z], long: 16, shape: toothed(RATCHET.leaves, 2.6, LEAF, true), angle, alpha: a, layer: L - 0.4 });
  bar(w, look, [x + 12, y, z], [X, y, z], 5.5, { alpha: a, layer: L - 0.2 });
  bar(w, look, [X - 6, y, z], [X, y, z], r * 0.55, { color, alpha: a, layer: L - 0.1 });
  fluted(w, look, { at: [X, y, z], long: 34, shape: flutes, color, angle, alpha: a, layer: L + 0.1 });
  return w.lathe({ at: [X + 34, y, z], axis: "x", profile: [[r * 0.84, 0], [r * 0.8, 3], [r * 0.62, 5.6], [r * 0.34, 7.2], [0.4, 7.8]], color, alpha: a, layer: L + 0.2, gloss: 0.3, n: 60 });
}

// ---- The dial and hands. 12 is away from the reader. o: { at: [x, y, z], r, inner: radius of an opening in the middle, h, alpha, numerals: false, cast, seconds: true for a track of 60 }
export function dial(w, look, o) {
  const { at: [x, y, z], r = 118, inner = 0, h = 5, alpha: a = 1 } = o, { g } = w, ink = mix(look.edge, look.nickel, 0.18), top = [x, y, z + h];
  slab(w, look, keep(`d${r},${inner}`, () => [circle(r, 120), ...(inner ? [circle(inner, 96)] : [])]), { at: [x, y, z], h, color: look.enamel, shine: 0.16, alpha: a, cast: o.cast });
  return w.paint(top, () => { if (away(g, w.p(top), r * 2)) return; g.with({ alpha: a }, () => onPlane(w, top, () => {
    const R = r * 0.955, q = r * 0.915, tick = (n, r0, r1) => range(n, (i) => [polar(r0, (i / n) * TAU), polar(r1, (i / n) * TAU)]);
    g.circle([0, 0], R, { stroke: ink, width: 0.9 }).circle([0, 0], q, { stroke: ink, width: 0.9 }).line(tick(60, q, R), { stroke: ink, width: 0.9, cap: "butt" }).line(tick(12, r * 0.885, R), { stroke: ink, thick: r * 0.014, cap: "butt" });
    if (inner) g.circle([0, 0], inner * 1.035, { stroke: ink, width: 0.8 });
    if (o.numerals !== false) range(12, (i) => g.type(String(i || 12), polar(inner ? (inner + r * 0.885) / 2 : r * 0.765, rad(i * 30 - 90)), inner ? Math.min(r * 0.2, (r * 0.885 - inner) * 0.86) : r * 0.2, { italic: true, weight: 500, fill: ink }));
  }, true)); }, { layer: z + h + 0.1 });
}
const handShape = (L, wide) => keep(`h${L},${wide}`, () => { const m = L * 0.71, q = wide * 1.5, hub = wide * 1.55; return [rounded([...range(15, (i) => polar(hub, rad(24 + (i * 312) / 14))), [m - q, -wide * 0.36], ...range(13, (i) => polar(q, rad(-166 + (i * 146) / 12), [m, 0])), [m + q + 2, -wide * 0.42], [L, 0], [m + q + 2, wide * 0.42], ...range(13, (i) => polar(q, rad(20 + (i * 146) / 12), [m, 0])), [m - q, wide * 0.36]], 0.8), circle(q * 0.64, 24).map((p) => add(p, [m + q * 0.12, 0]))]; });
/** Blue steel hands with an open ring near the tip. Angles in turns, clockwise from 12: minute 0.25 is a quarter past. o: { at: [x, y, z of the dial's face], r, hour, minute, second, alpha } */
export function hands(w, look, o) {
  const { at: [x, y, z], r = 118, alpha: a = 1 } = o, put = (rings, v, up, color = look.blue) => slab(w, look, rings, { at: [x, y, z + up], h: 2, color, angle: TAU * (0.25 - v), alpha: a, cast: up * 0.8, shine: 0.7 });
  if (o.hour != null) put(handShape(r * 0.56, r * 0.042), o.hour, 5);
  if (o.minute != null) put(handShape(r * 0.87, r * 0.036), o.minute, 10);
  if (o.second != null) put(keep(`sec${r}`, () => [rounded([[-r * 0.24, -r * 0.022], [-r * 0.1, -r * 0.012], [0, -r * 0.03], [r * 0.04, -r * 0.009], [r * 0.92, -r * 0.004], [r * 0.92, r * 0.004], [r * 0.04, r * 0.009], [0, r * 0.03], [-r * 0.1, r * 0.012], [-r * 0.24, r * 0.022]], 1)]), o.second, 15);
  return slab(w, look, keep(`cap${r}`, () => [circle(r * 0.036, 28)]), { at: [x, y, z + 11], h: o.second != null ? 8 : 4, color: look.gold, alpha: a });
}

/** A wristwatch around it all: a gold case with four lugs, and a leather strap running off toward 12 and 6. o: { at: [x, y, z of the back], r: the opening, h, strap: its length or 0, alpha } */
export function watchCase(w, look, o) {
  const { at: [x, y, z], r = 268, h = 120, strap = 620, alpha: a = 1 } = o, { g } = w, R = r + 26;
  for (const s of strap ? [1, -1] : []) {
    const W = r * 0.6, y0 = R * 0.86, y1 = R * 0.86 + strap, side = (k) => range(25, (i) => { const u = i / 24; return [k * lerp(W, W * 0.86, u), s * lerp(y0, y1, u)]; }), edge = [...side(-1), ...back(side(1))], top = z + h * 0.42;
    slab(w, look, [s > 0 ? back(edge) : edge], { at: [x, y, z + h * 0.18], h: h * 0.24, color: look.leather, shine: 0, light: false, alpha: a, layer: top - 1 });
    w.paint([x, y, top], () => g.with({ alpha: a }, () => onPlane(w, [x, y, top], () => {
      g.poly(edge, { fill: g.linear([-W, 0], [W, 0], [[0, alpha(shade(look.leather, -0.5), 0.75)], [0.13, alpha(shade(look.leather, 0.25), 0.5)], [0.4, alpha(shade(look.leather, 0.3), 0.35)], [0.8, alpha(look.leather, 0)], [1, alpha(shade(look.leather, -0.6), 0.75)]]) });
      for (const k of [-1, 1]) g.line(side(k).map(([p, q]) => [p - k * 13, q]), { stroke: shade(look.leather, -0.55), thick: 5, dash: [13, 8], alpha: 0.6, cap: "butt" }).line(side(k).map(([p, q]) => [p - k * 13, q]), { stroke: look.enamel, thick: 2.6, dash: [12, 9], alpha: 0.9, cap: "round" });
    })), { layer: top - 0.9 });
  }
  const lug = keep(`lug${r}`, () => range(4, (i) => { const k = i % 2 ? 1 : -1, m = i > 1 ? 1 : -1, p = through([[r * 0.63, R * 0.7], [r * 0.635, R * 0.92], [r * 0.65, R * 1.1], [r * 0.69, R * 1.135], [r * 0.745, R * 1.1], [r * 0.84, R * 0.88], [r * 0.93, R * 0.6]], 6).map(([a, b]) => [k * a, m * b]); return k * m > 0 ? back(p) : p; }));
  lug.forEach((l, i) => { const k = i % 2 ? r : -r; slab(w, look, [l], { at: [x, y, z + h * 0.2], h: h * 0.5, color: look.gold, alpha: a, layer: z + h * 0.7, fill: g.linear([k * 0.62, 0], [k * 0.9, 0], [[0, shade(look.gold, -0.3)], [0.22, shade(look.gold, 0.35)], [0.5, look.gold], [1, shade(look.gold, -0.35)]]) }); });
  slab(w, look, keep(`case${r}`, () => [circle(R, 160), circle(r + 9, 160)]), { at: [x, y, z], h: h * 0.86, color: look.gold, shine: 0, alpha: a });
  return slab(w, look, keep(`bezel${r}`, () => [circle(R - 6, 160), circle(r, 160)]), { at: [x, y, z + h * 0.86], h: h * 0.14, color: look.gold, alpha: a, grooves: [r + 13] });
}

// ---- The escapement, solved from its geometry. Escape wheel at 0,0; pallet center `d` away; balance `D` further on. lever is the swing of the fork, 6 degrees each way.
export const ESC = { r: 46, d: 46 / Math.cos(rad(30)), D: 75, pin: 14, lift: 28, swing: 6 };
/** Everything the escapement does at n beats (any real number; a beat falls on each whole one). amp: how far the balance swings each way, in degrees.
 *  Returns angles in radians: { wheel, lever, balance, beat (whole beats so far), hit: 0-1 while the wheel is pushing } */
export function escapement(n, amp = 270) {
  const k = Math.round(n), s = Math.abs(k % 2) ? -1 : 1, th = rad(amp) * Math.sin(Math.PI * (n - k)), L = Math.abs(th) > Math.PI / 2 ? Math.sign(th) * ESC.swing : clamp((Math.atan((ESC.pin * Math.sin(th)) / (ESC.D - ESC.pin * Math.cos(th))) * 180) / Math.PI, -ESC.swing, ESC.swing);
  const a = L < -3.5 ? 0 : L < 1.5 ? ((L + 3.5) / 5) * 6 : L < 4.6 ? 6 + ((L - 1.5) / 3.1) * 4.5 : Math.min(12, 10.5 + ((L - 4.6) / 0.4) * 1.5);
  return { wheel: rad(12 * k + a), lever: rad(s * L), balance: -s * th, beat: k + (n >= k ? 1 : 0), hit: L > -3.5 && L < 4.6 ? 1 : 0 };
}
/** Page-independent places, for wheel center E and the direction `dir` from it to the fork: { P: pallet center, B: balance center }. bend turns the balance away from the straight line. */
export const escPlaces = ([x, y], dir, bend = 0) => { const P = polar(ESC.d, dir, [x, y]); return { P, B: polar(ESC.D, dir + bend, P) }; };
/** The escape wheel: 15 hooked steel teeth. Pass angle: escapement(n).wheel + dir - 90 degrees (dir as in escPlaces). o: { at: [x, y, z], angle, h, alpha } */
export const escapeWheel = (w, look, o) => slab(w, look, keep("ew", () => { const out = []; for (let i = 0; i < 15; i++) for (const [r, a] of [[33.2, -13.4], [33.7, -10], [34.9, -7.8], [37, -6.4], [40, -5.8], [43, -5.9], [45.4, -6.2], [47.44, -4.5], [46, 0], [44.6, -1.4], [42.4, -2.3], [39.6, -2.9], [37, -2.9], [34.9, -1.9], [33.6, 0.6], [33.1, 4]]) out.push(polar(r, rad(60 + i * 24 + a))); return [out, ...crossings(4, 11, 28.5, 5), circle(2.4, 20)]; }), { color: look.steel, h: 5, grooves: [7], ...o });
/** The pallet fork with its two ruby stones. at is the pallet center P. dir: from the escape wheel to P. lever: escapement(n).lever. bend as in escPlaces. */
export function palletFork(w, look, o) {
  const { at: [x, y, z], dir = Math.PI / 2, lever = 0, bend = 0, h = 6, alpha: a = 1 } = o, E = [0, -ESC.d], T = dir - Math.PI / 2 + lever;
  const stone = (L, D, u) => { const U = polar(1, rad(u)); return [polar(ESC.r + 1.62, rad(L), E), polar(ESC.r - 0.7, rad(D), E)].flatMap((p, i, all) => (i ? [p, add(all[0], U, 10.5)] : [add(all[1], U, 10.5), p])).map((p, i, q) => [q[1], q[2], q[0], q[3]][i]); };
  const S = keep("stones", () => [stone(60, 66, 48), stone(120, 126, 108)]);
  const body = keep(`fork${bend}`, () => {
    const F = (p) => turn(p, bend * smooth((p[1] - 3) / 18)), band = (r, a, b, n) => range(n + 1, (i) => polar(r, rad(lerp(a, b, i / n)), E)), fork = [...through([[12.6, 7.6], [7.4, 12.6], [4.4, 19], [2.8, 28], [2.3, 38], [2.4, 48], [4.6, 53.4], [10.4, 57], [13.2, 61], [13, 66.5]], 5), [10.4, 67.4], [7.6, 65], [3.3, 64.6], [3.1, 56.5]];
    return [rounded([...band(50.6, 131.5, 98, 9), ...band(47.8, 95, 85, 3), ...band(50.6, 82, 49.5, 9), ...band(60, 48.5, 72, 7), ...[...fork, ...back(fork).map(([p, q]) => [-p, q])].map(F), ...band(60, 108, 132.5, 7)], 2.4), circle(2.2, 16)];
  });
  const at = [x, y, z];
  slab(w, look, body, { at, h, color: look.steel, angle: T, alpha: a, cast: o.cast });
  S.forEach((s) => { slab(w, look, [s], { at: [x, y, z + 0.4], h, color: look.ruby, angle: T, alpha: a, shine: 0.3 }); const m = (i, j, u) => [lerp(s[i][0], s[j][0], u), lerp(s[i][1], s[j][1], u)], lit = [m(0, 3, 0.2), m(1, 2, 0.2), m(1, 2, 0.42), m(0, 3, 0.42)]; w.paint([x, y, z + h], (g) => onPlane(w, [x, y, z + h + 0.4], () => w.g.poly(lit.map((p) => turn(p, T)), { fill: shade(look.ruby, 0.55), alpha: 0.55 * a })), { layer: z + h + 0.45 }); });
  bar(w, look, [x, y, z + h], [x, y, z + h + 10], 2.4, { alpha: a, layer: z + h + 0.4 });
  return w;
}
/** The balance: a gold rim with screws, on a staff that also carries the roller with its ruby pin. o: { at: [x, y, z], angle: escapement(n).balance, dir: from the balance back to the pallet center, rollerZ: underside of the roller (level with the fork), r, screws, arms, alpha } */
export const BALANCE = { r: 98, inner: 85 };
export function balance(w, look, o) {
  const { at: [x, y, z], angle = 0, dir = -Math.PI / 2, r = BALANCE.r, screws = 14, arms = 3, h = 9, alpha: a = 1, rollerZ = z + 60 } = o, T = dir + angle, k = r / 98, { g } = w;
  range(screws, (i) => { const q = T + ((i + 0.5) / screws) * TAU, at = (d) => [...add([x, y], polar(d, q)), z + h / 2], far = 0.01 * w.depth(at(r)); bar(w, look, at(r - 1), at(r + 4 * k), 2.4 * k, { color: look.brass, alpha: a, layer: z + h - 0.6 - far * 1e-3 }); bar(w, look, at(r + 3 * k), at(r + 11 * k), 5 * k, { color: look.brass, alpha: a, layer: z + h - 0.5 }); });
  slab(w, look, keep(`bal${r},${arms}`, () => [circle(r, 120), ...crossings(arms, 15 * k, r * 0.867, 9 * k), circle(3, 20)]), { at: [x, y, z], h, angle: T, color: look.gold, alpha: a, cast: o.cast, grooves: [r * 0.93, 9] });
  bar(w, look, [x, y, z - 34], [x, y, z], 3, { alpha: a, layer: z - 30 }); bar(w, look, [x, y, z + h], [x, y, rollerZ], 3.6, { alpha: a, layer: z + h + 0.3 });
  if (o.roller !== false) {
    slab(w, look, keep("roll", () => [circle(17.5, 56), circle(3, 20)]), { at: [x, y, rollerZ - 5], h: 4, color: look.steel, angle: T, alpha: a, grooves: [8] });
    slab(w, look, keep("pin", () => [range(17, (i) => polar(2.7, rad(-100 + i * 12.5))).map((p) => add(p, [ESC.pin, 0]))]), { at: [x, y, rollerZ - 1], h: 8, color: look.ruby, angle: T, alpha: a, shine: 0.4 });
    bar(w, look, [x, y, rollerZ - 1], [x, y, rollerZ + 16], 2.2, { alpha: a, layer: rollerZ - 0.4 });
  }
  return w;
}
/** The hairspring. Its inner end turns with the balance and its outer end is pinned, so the coils close up and open out as it swings. Its length stays the same.
 *  o: { at: [x, y, z], angle: escapement(n).balance, stud: angle of the pinned end, r: [inner, outer], turns, high, thick, alpha }. hairspringPath gives the points alone. */
export function hairspringPath(angle = 0, { r = [13, 56], turns = 11, stud = rad(60), per = 80 } = {}) {
  const [a, b] = r, N = turns - angle / TAU, mean = ((a + b) / 2) * (turns / N), p = clamp((b - a) / Math.max(1, mean - a) - 1, 0.3, 3), n = Math.ceil(N * per);
  return range(n + 1, (i) => { const u = i / n; return polar(a + (b - a) * u ** p, stud - TAU * N * (1 - u)); });
}
export function hairspring(w, look, o) {
  const { at: [x, y, z], angle = 0, high = 5, thick = 1.15, alpha: a = 1, color = look.blue } = o, { g } = w, b = (o.r ?? [13, 56])[1], stud = o.stud ?? rad(60), S = polar(b, stud);
  slab(w, look, keep("collet", () => [circle(12.4, 40)]), { at: [x, y, z - 1], h: high, color: look.gold, angle, alpha: a, grooves: [8] });
  w.paint([x, y, z + high], () => {
    if (away(g, w.p([x, y, z]), b * 1.6)) return;
    const pts = hairspringPath(angle, { r: o.r, turns: o.turns, stud, per: clamp(Math.round(16 / g.px), 36, 90) }), put = (dz, c, t, al) => onPlane(w, [x, y, z + dz], () => g.line(pts, { stroke: c, thick: t, alpha: al, join: "bevel" }));
    g.with({ alpha: a }, () => { const deep = clamp(Math.ceil((high * w.eye.slice(0, 2).reduce((m, v) => Math.hypot(m, v), 0)) / thick), 1, 3); for (let i = 0; i < deep; i++) put((high * i) / deep, shade(color, -0.5), thick); put(high, look.edge, thick + 0.7, 0.7); put(high, shade(color, 0.25), thick); put(high, shade(color, 0.8), thick * 0.35, 0.8); });
  }, { layer: z + high });
  return slab(w, look, keep("stud", () => [rounded([[-4, -4], [6, -4], [6, 4], [-4, 4]], 1.5)]), { at: [x + S[0], y + S[1], z - 1], h: high + 5, color: look.steel, angle: stud, alpha: a });
}
