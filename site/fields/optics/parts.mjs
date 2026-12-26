// Objects shared by the Optics drawings.
//   1. The iris            iris(w, look, s)                                       a solid, needs a space
//   2. Glass               glass, block                                           flat, lit through
//   3. Light, computed     trace, parallel, fan and the faces they meet           no drawing, only geometry
//   4. Light, drawn        light, crests, ray, dust, spectrum, band, halo
//   5. Things in its way   lens, flatMirror, curvedMirror, screen, card, lamp, candle, flame, eye, cone; blur
// Every thing in 5 comes as a pair: lensAt({...}) works out where it is and what light does there, lens(g, look, L) draws it.
// Give the first one to trace(), the second to the reader. Things with an inside take part: "back" (paint it before the light)
// and part: "front" (after it). Angles are in radians unless a name says otherwise, and y grows down the page.
// Sizes: 10 units are 1 mm in the iris and the eye (at k 1). The rest is drawn to fill a page about 600 units wide.
import { P, TAU, add, along, clamp, cubic, dist, dot, hash, hit, len, lerp, mirror, perp, polar, rad, range, refract, smooth, sub, through, turn, unit, upto } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { BASE, EDGE, LEAVES, PIN, PIVOT, UNIT, irisRadius, leafPin, leafPivot, leafShape, put, swing } from "../../engine/iris.mjs";

// ---- The iris: twelve leaves, each on a fixed pin, each with a second pin in a slot of the drive ring.
// Ten drawing units are about 1 mm. `open` is the diameter of the hole in millimeters, 1 to 15.6 (at 20 the leaves are tucked fully away).
export { irisRadius, leafPin, leafPivot, leafShape };
/** A closed outline pushed outward by d. */
const grow = (pts, d) => { let area = 0; const N = pts.length; pts.forEach((a, i) => { const b = pts[(i + 1) % N]; area += a[0] * b[1] - b[0] * a[1]; }); const s = area > 0 ? d : -d; return pts.map((q, i) => { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] + ((b[1] - a[1]) / l) * s, q[1] - ((b[0] - a[0]) / l) * s]; }); };
/** The part of a leaf that lies within `far` degrees of its fixed pin, measured around the middle of the hole. */
const leafUpTo = (k, open, far) => {
  const pts = leafShape(k, open), from = BASE + (k * TAU) / LEAVES, u = pts.map(([x, y]) => (((((Math.atan2(y, x) - from) * 180) / Math.PI + 90) % 360) + 360) % 360 - 90), out = [];
  pts.forEach((q, i) => { const j = (i + 1) % pts.length; if (u[i] <= far) out.push(q); if (u[i] <= far !== u[j] <= far) out.push(P(q, pts[j], (far - u[i]) / (u[j] - u[i]))); });
  return out;
};
/** Angle of the lever on the drive ring for a given opening. */
export const irisLever = (open) => { const q = leafPin(0, open); return Math.atan2(q[1], q[0]) + rad(118); };

/** Adds the iris to a space. s: { open, leaves (0-12), lift: [leaves, ring, cover] 0-1, ring, cover (visibility 0-1), light 0-1, mark } */
export function iris(w, look, s) {
  const { g } = w, { open = 12, leaves = 12, ring = 1, cover = 1, light = 0, mark = 0, housing = 1 } = s, lift = s.lift ?? [0, 0, 0];
  const zL = 2 + 62 * lift[0], zR = 9 + 128 * lift[1], zC = 20 + 196 * lift[2], R = irisRadius(open);
  // fewer than twelve leaves lie fanned out from the first one, so a new leaf always slides off the leaf before it
  const count = Math.min(LEAVES, Math.ceil(leaves - 1e-6)), place = range(count, (k) => Math.max(0, Math.min(k, leaves - 1))), any = leaves > 0.02;
  if (light > 0) {
    // the lamp behind, seen through whatever gap the leaves leave
    w.paint([0, 0, -400], () => { const c = w.p([0, 0, -24]), e = w.p([82, 0, -24]), r = Math.abs(e[0] - c[0]) || 82; g.glow(c, r * 2.1, look.light, 0.32 * light); }, { layer: -2 });
    w.extrude({ at: [0, 0, -26], shape: range(72, (i) => polar(81, (i / 72) * TAU)), h: 1, color: look.light, top: alpha(look.light, clamp(light * 1.3)), edge: null, layer: -1 });
  }
  if (housing > 0) {
    w.cylinder({ at: [0, 0, -24], r: 168, inner: 80, h: 24, n: 128, color: look.iron, lines: 2, alpha: housing, rim: 0.02 });
    range(LEAVES, (k) => { const [x, y] = leafPivot(k); w.cylinder({ at: [x, y, 0], r: 4.2, h: zL < 6 ? 2 : 5, n: 16, color: look.bone, alpha: housing, depth: w.depth([0, 0, zL < 6 ? 1.4 : 3]) }); });
  }
  if (any) {
    const shapes = place.map((k) => leafShape(k, open).map(([x, y]) => w.p([x, y, zL])));
    w.paint([0, 0, zL], () => {
      const [x0, y0, x1, y1] = g.env.view, all = [[x0 - 900, y0 - 900], [x1 + 900, y0 - 900], [x1 + 900, y1 + 900], [x0 - 900, y1 + 900]];
      place.forEach((k, i) => {
        const grain = [0.2, 0.4, 0.6, 0.8].map((u) => range(24, (q) => { const [x, y] = put(polar(EDGE + 54 * u, rad(3 + q * 4)), k, swing(open)); return w.p([x, y, zL]); }));
        const tint = shade(look.brass, 0.05 + 0.2 * Math.cos((k / LEAVES) * TAU + 1));
        let paint = () => {
          g.poly(shapes[i], { fill: tint, stroke: look.edge, width: 1 }).line(grain, { stroke: shade(tint, 0.4), width: 0.8, alpha: 0.5 });
          const q = w.p([...leafPin(k, open), zL]), v = w.p([...leafPivot(k), zL]), r = Math.abs(w.p([1, 0, 0])[0] - w.p([0, 0, 0])[0]) || 1, sq = Math.max(0.2, w.eye[2]);
          g.ellipse(q, 3.4, 3.4 * sq, { fill: shade(look.iron, -0.2), stroke: look.edge, width: 0.9 }).ellipse(v, 3.6, 3.6 * sq, { fill: look.bone, stroke: look.edge, width: 0.9 });
        };
        // each leaf lies on the one before it, all the way around: the pin ends of the first ones cover the tips of the last ones
        place.forEach((m, n) => { const inner = paint, ahead = m + LEAVES - k; if (n < i && ahead < 9.6) { const over = grow(leafUpTo(m, open, 288 - 30 * ahead).map(([x, y]) => w.p([x, y, zL])), 0.5 * g.px); paint = () => g.with({ clip: [all, over], rule: "evenodd" }, inner); } });
        g.with({ alpha: clamp(leaves) }, paint);
      });
    });
  }
  if (light > 0 && any) {
    // light that got through, rising from the hole
    w.paint([0, 0, zL + 1], () => { const c = w.p([0, 0, zL]), sq = w.eye[2]; g.glow(c, R * 2.6, look.light, 0.5 * light); }, { layer: 0.5 });
  }
  if (ring > 0) {
    const q0 = leafPin(0, open), a0 = Math.atan2(q0[1], q0[0]), lv = irisLever(open);
    const tab = [...[-3.6, -1.8, 0, 1.8, 3.6].map((d) => polar(188, lv + rad(d))), ...[3.6, -3.6].map((d) => polar(152, lv + rad(d)))];
    w.extrude({ at: [0, 0, zR - 7], shape: tab, h: 7, color: look.bone, alpha: ring, depth: w.depth([0, 0, zR - 6]) });
    w.cylinder({ at: [0, 0, zR - 7], r: 164, inner: 90, h: 7, n: 128, color: look.bone, alpha: ring });
    w.paint([0, 0, zR + 0.5], () => g.with({ alpha: ring }, () => range(LEAVES, (k) => {
      const a = a0 + (k * TAU) / LEAVES, slot = [w.p([...polar(113, a), zR]), w.p([...polar(131, a), zR])], q = w.p([...leafPin(k, open), zR]), sq = Math.max(0.2, w.eye[2]);
      g.line(slot, { stroke: look.edge, thick: 9.5 * lerp(0.6, 1, sq) }).line(slot, { stroke: shade(look.bone, -0.5), thick: 7 * lerp(0.6, 1, sq) }).ellipse(q, 3, 3 * sq, { fill: look.iron, stroke: look.edge, width: 0.9 });
    })));
  }
  if (cover > 0) {
    w.cylinder({ at: [0, 0, zC - 17], r: 168, inner: 84, h: 17, n: 128, color: look.enamel, lines: 2, alpha: cover, rim: 0.02 });
    w.paint([0, 0, zC + 0.5], () => g.with({ alpha: cover }, () => { const t = (n, r0, m) => range(60, (i) => i).filter((i) => (i % 5 === 0) === m).map((i) => { const a = (i / 60) * TAU; return [w.p([...polar(161, a), zC]), w.p([...polar(r0, a), zC])]; }); g.line(t(60, 155, false), { stroke: shade(look.enamel, -0.55), width: 1 }).line(t(12, 148, true), { stroke: shade(look.enamel, -0.65), width: 1.8 }); }));
  }
  if (mark > 0) { const [x, y] = leafPivot(0); w.line(range(41, (i) => { const [a, b] = polar(13, (i / 40) * TAU, [x, y]); return [a, b, zL + 1]; }), { stroke: look.ink, width: 1.4, dash: [3, 4], alpha: mark, layer: 5 }); }
  return w;
}

// ---- Glass seen from the side: a block, a lens or a prism, lit through.
export function glass(g, look, shape, o = {}) {
  const ys = shape.map((p) => p[1]), xs = shape.map((p) => p[0]), a = [Math.min(...xs), Math.min(...ys)], b = [Math.max(...xs), Math.max(...ys)];
  g.poly(shape, { fill: g.linear(a, b, [[0, alpha(look.glass, 0.34)], [0.45, alpha(look.glass, 0.14)], [1, alpha(look.glass, 0.26)]]), alpha: o.alpha });
  g.poly(shape, { stroke: mix(look.glass, look.ink, 0.35), width: 1.4, alpha: o.alpha });
  return g;
}

// ---- 3. Light, computed. A ray meets faces; real reflection and refraction (Snell's law) send it on.
/** Index of ordinary crown glass for a color in nanometers. spread 1 is real glass. Real glass parts the colors by only a degree or
 *  two, so a drawing may use 6 to 9 to show it across a page: say so in the words. waterIndex is the same for water. */
export const glassIndex = (spread = 1) => (nm) => 1.5168 + spread * 0.0042 * ((1000 / nm) ** 2 - 2.8963);
export const waterIndex = (spread = 1) => (nm) => 1.333 + spread * 0.0031 * ((1000 / nm) ** 2 - 2.8963);
/** What the red to violet of a spectrum is made of, in nanometers. */
export const COLORS = range(40, (i) => 1000 / Math.sqrt(lerp(2.1, 5.95, i / 39)));

// A face knows how to meet a ray: meet(o, d) gives { t, p, n } with n on its outer side. `index: [outside, inside]` makes it glass
// (numbers, or functions of the wavelength), does: "mirror" | "stop" | "screen" makes it something else.
/** A straight face from a to b. Walking from a to b, the outer side is on the left hand (up, when b is to the right). */
export const wall = (a, b, o = {}) => ({ does: "mirror", ...o, a, b, meet(p, d) { const h = hit(p, d, a, b), e = unit(perp(sub(a, b))); return h && { t: h.t, p: h.p, n: e }; } });
/** A curved face around an axis, met exactly. at: its middle. dir: the way the axis points, with the light. r: radius of curvature,
 *  positive when the middle bulges toward the light. q: 0 circle, -1 parabola, below -1 hyperbola. half: how far it reaches either side.
 *  Its outer side is the side the light comes from. */
export function dome({ at, dir = 0, r, q = 0, half, ...o }) {
  const u = [Math.cos(dir), Math.sin(dir)], v = perp(u), k = 1 + q, sag = (y) => (y * y) / (r * (1 + Math.sqrt(Math.max(0, 1 - (k * y * y) / (r * r)))));
  const out = (z, y) => add(add(at, u, z), v, y);
  return { does: "mirror", ...o, at, dir, r, q, half, sag, point: (y) => out(sag(y), y), pts: (n = 48, a = -half, b = half) => range(n + 1, (i) => { const y = lerp(a, b, i / n); return out(sag(y), y); }),
    meet(p, d) {
      const w = sub(p, at), z0 = dot(w, u), y0 = dot(w, v), dz = dot(d, u), dy = dot(d, v), A = dy * dy + k * dz * dz, B = y0 * dy + k * z0 * dz - r * dz, C = y0 * y0 + k * z0 * z0 - 2 * r * z0, D = B * B - A * C;
      if (D < 0) return null;
      const m = -(B + (B < 0 ? -1 : 1) * Math.sqrt(D)), ts = [Math.abs(A) > 1e-12 ? m / A : Infinity, Math.abs(m) > 1e-12 ? C / m : Infinity].sort((a, b) => a - b);
      for (const t of ts) {
        if (!(t > 1e-4) || !Number.isFinite(t)) continue;
        const z = z0 + dz * t, y = y0 + dy * t; if (Math.abs(y) > half || Math.abs(z - sag(y)) > 1e-3 * (1 + Math.abs(r))) continue;
        let n = [k * z - r, y]; const l = Math.hypot(n[0], n[1]) * (n[0] > 0 ? -1 : 1); n = [n[0] / l, n[1] / l];
        return { t, p: add(p, d, t), n: [u[0] * n[0] + v[0] * n[1], u[1] * n[0] + v[1] * n[1]] };
      }
      return null;
    } };
}
/** A round face: a raindrop, a glass ball, or part of one from angle a to b. Its outer side is outside. */
export const ball = (c, r, o = {}) => ({ does: "mirror", ...o, c, r, meet(p, d) {
  const w = sub(p, c), B = dot(w, d), D = B * B - dot(w, w) + r * r; if (D < 0) return null;
  for (const t of [-B - Math.sqrt(D), -B + Math.sqrt(D)]) { if (t < 1e-4) continue; const q = add(p, d, t), n = unit(sub(q, c)); if (o.a != null && ((((Math.atan2(n[1], n[0]) - o.a) % TAU) + TAU) % TAU) > o.b - o.a) continue; return { t, p: q, n }; }
  return null;
} });
/** The faces of a solid piece of glass from its outline (either way round): a block, a prism, half a coin. index may be a function. */
export function solid(shape, index = 1.52, outside = 1) {
  let area = 0; shape.forEach((a, i) => { const b = shape[(i + 1) % shape.length]; area += a[0] * b[1] - b[0] * a[1]; });
  const s = area > 0 ? shape : [...shape].reverse(); return s.map((a, i) => wall(a, s[(i + 1) % s.length], { does: "glass", index: [outside, index] }));
}
/** Sends one ray from o along d through things (faces, lists of faces, or anything made by an ...At function) and returns its path:
 *  a list of points you can draw, with path.index (the index along each piece), path.on (the face at each bend), path.face (its
 *  outer side) and path.end ("screen", "stop" or "far"). Past the critical angle light stays in the glass, as it should.
 *  plan: ["through", "bounce", "through"] follows the part of the light that reflects at a glass face, as inside a raindrop. */
export function trace(o, d, things, { nm = 560, far = 900, max = 32, index = 1, plan = [] } = {}) {
  const list = [things].flat(5).flatMap((s) => s.faces ?? s), val = (v) => (typeof v === "function" ? v(nm) : v), path = Object.assign([o], { index: [], on: [], face: [], end: "far", nm }); let now = index;
  d = unit(d);
  for (let k = 0; k < max; k++) {
    let best = null, who = null; for (const s of list) { const h = s.meet(o, d); if (h && (!best || h.t < best.t)) { best = h; who = s; } }
    if (!best) break;
    const into = dot(d, best.n) < 0, two = who.index?.map(val), from = two ? two[into ? 0 : 1] : now, to = two ? two[into ? 1 : 0] : now;
    path.push(best.p); path.index.push(from); path.on.push(who); path.face.push(best.n); o = best.p; now = from;
    if (who.does === "stop" || who.does === "screen") { path.end = who.does; return path; }
    if (who.does === "mirror" || plan[k] === "bounce") d = mirror(d, best.n);
    else { const e = refract(d, best.n, from / to); if (e) { d = e; now = to; } else d = mirror(d, best.n); }
  }
  path.push(add(o, d, far)); path.index.push(now); return path;
}
/** n parallel rays, evenly spaced from a to b, all heading along dir (an angle). Returns n paths, in order. */
export const parallel = (a, b, dir, n, things = [], o = {}) => range(n, (i) => trace(P(a, b, n > 1 ? i / (n - 1) : 0.5), [Math.cos(dir), Math.sin(dir)], things, o));
/** n rays from one point, evenly fanned from angle a to angle b. */
export const fan = (p, a, b, n, things = [], o = {}) => range(n, (i) => { const k = lerp(a, b, n > 1 ? i / (n - 1) : 0.5); return trace(p, [Math.cos(k), Math.sin(k)], things, o); });
/** Where two rays cross after their last bend: how to find an image. Gives null when they run side by side. */
export function crossing(p, q) { const a = p.at(-2), b = q.at(-2), d = unit(sub(p.at(-1), a)), e = unit(sub(q.at(-1), b)), k = d[0] * e[1] - d[1] * e[0]; return Math.abs(k) < 1e-6 ? null : add(a, d, ((b[0] - a[0]) * e[1] - (b[1] - a[1]) * e[0]) / k); }

// ---- 4. Light, drawn. Order in a scene: backs, screens and cards, then light, then glass and metal.
const paler = (look, c = look.light) => mix(c, look.ink, 0.45);
/** A beam: the paths from parallel() or fan(), in order. It is brighter where the rays crowd together, because the same light passes
 *  through less room. reach: how far the light has come, in units along the path. soft: length of its fading front end.
 *  strength 0-1. color. lines 0-1: how plainly single rays show. halo: width of the glow around it (0 for none). from: where it starts. */
export function light(g, look, paths, { reach = Infinity, from = 0, soft = 90, strength = 1, color = look.light, lines = 0.4, halo: wide = 0, only } = {}) {
  const [x0, y0, x1, y1] = g.env.view, N = paths.length - 1, seen = (a, b, c, d) => Math.max(a[0], b[0], c[0], d[0]) > x0 && Math.min(a[0], b[0], c[0], d[0]) < x1 && Math.max(a[1], b[1], c[1], d[1]) > y0 && Math.min(a[1], b[1], c[1], d[1]) < y1;
  if (paths[N >> 1].end !== "screen" && paths[N >> 1].end !== "stop") reach = Math.min(reach, total(paths[N >> 1])); // light that runs on fades out at the end of its path
  const front = (s) => (reach === Infinity ? 1 : clamp((reach - s) / soft)) * (from > 0 ? clamp((s - from) / soft) : 1);
  if (wide) halo(g, look, paths[N >> 1], { wide, reach, from, color, strength: 0.34 * strength });
  // on a small screen neighboring ribbons are joined, as long as every ray meets the same things
  const same = N > 8 && paths.every((q) => q.length === paths[0].length && q.on.every((o, j) => o === paths[0].on[j])), step = same ? clamp(Math.ceil((5 * g.px) / (dist(paths[0][1], paths[1][1]) || 1)), 1, 4) : 1;
  g.with({ blend: look.dark ? "screen" : undefined }, () => {
    for (let i = 0; i < N; i += step) {
      const A = paths[i], B = paths[Math.min(N, i + step)], full = dist(A[1], B[1]) || 1, body = 0.78 * strength * (0.5 + 0.5 * Math.sin((Math.PI * (i + step / 2)) / N)); let s = 0;
      for (let j = 1; j < Math.min(A.length, B.length) && s < reach; j++) {
        const a = A[j - 1], b = B[j - 1], split = A.on[j - 1] !== B.on[j - 1]; let c = A[j], d = B[j]; const La = dist(a, c), Lb = dist(b, d);
        if (split) { const L = Math.min(La, Lb); c = P(a, c, L / (La || 1)); d = P(b, d, L / (Lb || 1)); }
        const L = split ? Math.min(La, Lb) : (La + Lb) / 2; if (L < 1e-6) continue;
        if ((only == null || only(j)) && s + L > from && seen(a, b, c, d)) {
          const across = perp(unit(add(sub(c, a), sub(d, b)))), wa = dot(sub(b, a), across), wb = dot(sub(d, c), across), swap = wa * wb < 0 ? wa / (wa - wb) : -1;
          const ts = [0, 0.25, 0.5, 0.75, 1, ...(swap > 0 ? [swap - 0.12, swap - 0.03, swap, swap + 0.03, swap + 0.12] : []), ...(reach < s + L ? [(reach - s) / L, (reach - soft - s) / L] : []), ...(from > s ? [(from - s) / L, (from + soft - s) / L] : [])].filter((t) => t >= 0 && t <= 1).sort((p, q) => p - q);
          const q0 = P(a, b, 0.5), q1 = P(c, d, 0.5);
          const fill = g.linear(q0, q1, ts.map((t) => [t, alpha(color, Math.min(0.96, body * clamp((full / Math.max(1e-3, Math.abs(lerp(wa, wb, t)))) ** 0.62, 0.16, 2.4)) * front(s + L * t))])); g.poly([a, c, d, b], { fill, stroke: fill, width: 0.55 });
        }
        s += L; if (split) break;
      }
    }
    // single rays, fading where they crowd so they never knot
    if (lines) paths.forEach((r, i) => { const m = paths[i ? i - 1 : 1] ?? r, full = dist(r[1], m[1] ?? r[1]) || 1, fine = N > 1 ? clamp((full / g.px - 1.6) / 3) : 1; let s = 0; if (!fine) return; for (let j = 1; j < r.length && s < reach; j++) {
      const p = r[j - 1], q = r[j], L = dist(p, q), u = clamp((reach - soft * 0.72 - s) / (L || 1)), v = clamp((from + soft * 0.72 * (from > 0) - s) / (L || 1)); s += L; if (u <= v || (only && !only(j)) || !seen(p, q, p, q)) continue;
      const n = perp(unit(sub(q, p))), wa = m[j - 1] ? dot(sub(m[j - 1], p), n) : full, wb = m[j] ? dot(sub(m[j], q), n) : full, k = (w) => clamp((Math.abs(w) / full) * 1.5 - 0.1), x = wa * wb < 0 ? wa / (wa - wb) : 0.5;
      g.line([P(p, q, v), P(p, q, u)], { stroke: N > 1 ? g.linear(p, q, [0, 0.25, 0.5, 0.75, 1, x].sort((a, b) => a - b).map((t) => [t, alpha(paler(look, color), k(lerp(wa, wb, t)))])) : paler(look, color), width: 0.9, alpha: lines * strength * fine, cap: "butt" });
    } });
  });
  return g;
}
/** The soft glow around a beam, following one path. wide: how far it reaches to each side. */
export function halo(g, look, path, { wide = 160, reach = Infinity, from = 0, strength = 0.34, color = look.light } = {}) {
  const [x0, y0, x1, y1] = g.env.view, whole = total(path), end = Math.min(reach, whole), gap = wide * 0.5, fade = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1].map((k) => [k, k === 1 ? 0 : Math.exp(-((k * 2.6) ** 2) / 2)]);
  g.with({ blend: look.dark ? "screen" : undefined }, () => { let s = 0, next = from; for (let j = 1; j < path.length && s < end; j++) {
    const a = path[j - 1], b = path[j], L = dist(a, b); for (; next <= Math.min(end, s + L); next += gap) {
      const p = P(a, b, (next - s) / (L || 1)); if (p[0] < x0 - wide || p[0] > x1 + wide || p[1] < y0 - wide || p[1] > y1 + wide) continue;
      const k = 0.52 * strength * smooth(clamp((next - from + gap * 0.5) / wide)) * (reach < Infinity || path.end === "far" ? smooth(clamp((end - next) / wide)) : 1);
      if (k > 0.003) g.circle(p, wide, { fill: g.radial(p, wide, fade.map(([t, v]) => [t, alpha(color, v * k)])) });
    } s += L;
  } });
  return g;
}
/** Wave crests across a beam, drawn at equal travel times, so they bunch up in glass and bend into arcs behind a lens. t: seconds.
 *  gap: distance between crests in air. speed: units a second in air. show(p): 0-1, to fade them in one part of the page only. */
export function crests(g, look, paths, { gap = 26, speed = 34, t = 0, reach = Infinity, strength = 1, color = look.light, thick, show = () => 1 } = {}) {
  const [x0, y0, x1, y1] = g.env.view, sums = paths.map((r) => { let s = 0; return [0, ...r.index.map((n, j) => (s += n * dist(r[j], r[j + 1])))]; }), S0 = ((t * speed) % gap), end = Math.min(reach, Math.max(...sums.map((q) => q.at(-1))));
  const at = (r, q, S) => { if (S > q.at(-1)) return null; let j = 1; while (j < q.length - 1 && q[j] < S) j++; return P(r[j - 1], r[j], (S - q[j - 1]) / (q[j] - q[j - 1] || 1)); }, m = paths.length >> 1;
  for (let S = S0; S < end; S += gap) {
    const c = at(paths[m], sums[m], S); if (!c || c[0] < x0 - 200 || c[0] > x1 + 200 || c[1] < y0 - 200 || c[1] > y1 + 200) continue;
    const a = show(c) * strength * (reach === Infinity ? 1 : clamp((reach - S) / 90)); if (a <= 0.01) continue;
    for (const [k, c1] of [[0.5, look.ground], [0, paler(look, color)]]) { const line = paths.map((r, i) => at(r, sums[i], S + k * gap)).filter(Boolean); if (line.length < 2) continue; let j = 1; while (j < sums[m].length - 1 && sums[m][j] < S + k * gap) j++; g.line(line, { stroke: c1, thick: thick ?? (0.34 * gap) / (paths[m].index[j - 1] ?? 1), alpha: a * (k ? 0.55 : 0.8), cap: "butt" }); }
  }
  return g;
}
/** One ray: a bright thread with a small arrowhead in the middle of each long stretch. */
export function ray(g, look, path, { reach = Infinity, color = look.light, width = 2, heads = true, strength = 1, glow = 1 } = {}) {
  const cut = reach === Infinity ? path : upto(path, reach / total(path)); if (cut.length < 2) return g;
  g.beam(cut, color, { thick: width * g.px, glow: glow * 1.6, alpha: strength });
  if (heads) for (let j = 1; j < cut.length; j++) { const a = cut[j - 1], b = cut[j], L = dist(a, b), h = (6 + width * 1.8) * g.px; if (L < h * 5) continue; const d = unit(sub(b, a)), n = perp(d), m = P(a, b, 0.5), k = add(m, d, h * 0.6); g.poly([k, add(add(k, d, -h * 1.5), n, h * 0.6), add(k, d, -h * 1.1), add(add(k, d, -h * 1.5), n, -h * 0.6)], { fill: paler(look, color), alpha: strength }); }
  return g;
}
const total = (r) => { let s = 0; for (let i = 1; i < r.length; i++) s += dist(r[i - 1], r[i]); return s; };
/** Dust, bright only where the beam crosses it. Pass the same paths and the clock. */
export function dust(g, look, paths, { t = 0, n = 160, reach = Infinity, until = Infinity, size = 1.5 } = {}) {
  const A = paths[0], B = paths.at(-1), L = Math.min(total(A), total(B), until), [x0, y0, x1, y1] = g.env.view;
  for (let i = 0; i < n; i++) {
    const s = hash(i, 1) * L + Math.sin(t * 0.23 + i * 1.7) * 12; if (s < 0 || s > Math.min(reach - 30, L)) continue;
    const p = P(along(A, s / total(A)).p, along(B, s / total(B)).p, clamp(0.06 + 0.88 * hash(i, 2) + 0.05 * Math.sin(t * 0.3 + i), 0.03, 0.97)); if (p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1) continue;
    g.circle(p, size * (0.4 + hash(i, 3) * 0.8), { fill: look.ink, alpha: (0.2 + 0.6 * hash(i, 4)) * (0.6 + 0.4 * Math.sin(t * 0.9 + i * 2.1)) });
  }
  return g;
}
/** White light parted into colors. make(nm) returns two paths, the edges of the beam in that color; call it once and keep the result:
 *  const S = spectrumOf((nm) => parallel(a, b, dir, 2, [prism, card], { nm })). Then spectrum(g, look, S). skip: pieces to leave out
 *  at the start (the white beam before the prism). Where all the colors overlap the light is white again. */
export const spectrumOf = (make, colors = COLORS) => colors.map((nm) => ({ nm, c: wavelength(nm), rays: make(nm) }));
export function spectrum(g, look, S, { reach = Infinity, skip = 1, strength = 1, soft = 60 } = {}) {
  const mid = (x, j) => P(x.rays[0][j], x.rays[1][j], 0.5), one = S[0], last = S.at(-1), n = S.length;
  // the more the colors have parted, the fewer lie on top of each other, so each one is painted more strongly
  const each = range(Math.min(one.rays[0].length, last.rays[0].length), (j) => { const w = dist(one.rays[0][j], one.rays[1][j]) || 1, over = clamp((n * w) / (w + dist(mid(one, j), mid(last, j))), 1.6, n); return [1 - 0.1 ** (1 / over), clamp((over / n - 0.35) / 0.6)]; });
  g.with({ blend: look.dark ? "screen" : undefined }, () => { for (const x of S) {
    const [A, B] = x.rays; let s = 0; for (let j = 1; j < Math.min(A.length, B.length) && s < reach; j++) {
      const L = (dist(A[j - 1], A[j]) + dist(B[j - 1], B[j])) / 2, lo = each[Math.min(j - 1, each.length - 1)], hi = each[Math.min(j, each.length - 1)], ts = [0, 0.2, 0.45, 0.7, 1, (reach - s) / L, (reach - soft - s) / L].filter((t) => t >= 0 && t <= 1).sort((p, q) => p - q);
      if (j > skip) g.poly([A[j - 1], A[j], B[j], B[j - 1]], { fill: g.linear(P(A[j - 1], B[j - 1], 0.5), P(A[j], B[j], 0.5), ts.map((t) => [t, alpha(mix(x.c, look.light, 0.85 * lerp(lo[1], hi[1], t)), strength * lerp(lo[0], hi[0], t) * (reach === Infinity ? 1 : clamp((reach - s - t * L) / soft)))])) }); s += L;
    } } });
  return g;
}
/** The band a spectrum leaves on a card, for show() in screen(). wide: how far it runs across the card from where the rays end. */
export function band(g, look, S, Sc, { wide = Sc.wide * 0.72, strength = 1 } = {}) {
  const m = P(Sc.a, Sc.b, 0.5), d = unit(sub(Sc.b, Sc.a)), ys = S.map((x) => dot(sub(P(x.rays[0].at(-1), x.rays[1].at(-1), 0.5), m), d)), half = dist(S[0].rays[0].at(-1), S[0].rays[1].at(-1)) / 2, a = Math.min(...ys) - half, b = Math.max(...ys) + half, x1 = Sc.near === 1 ? Sc.wide / 2 + 1 : (Sc.near - 0.5) * Sc.wide + wide / 2, x0 = Sc.near === 1 ? Sc.wide / 2 - wide : x1 - wide;
  const stops = S.map((x, i) => [(ys[i] - a) / (b - a), x.c]).sort((p, q) => p[0] - q[0]), r = Math.min(half, wide / 2), ends = [[0, stops[0][1]], ...stops, [1, stops.at(-1)[1]]];
  return g.poly([[x1, a], [x1, b], ...range(9, (i) => polar(r, Math.PI / 2 + (i / 8) * (Math.PI / 2), [x0 + r, b - r])), ...range(9, (i) => polar(r, Math.PI + (i / 8) * (Math.PI / 2), [x0 + r, a + r]))], { fill: g.linear([0, a], [0, b], ends), alpha: 0.94 * strength });
}

// ---- 5. Things in the way of light, cut open along the rays and seen from the side. Light falls on them from the upper left.
/** The tone of a face with outward normal (x right, y down, z toward the reader), the same as on the solids. rot: how far g is turned. */
export const lit = (color, x, y, z, rot = 0) => { const n = turn([x, y], rot), k = (n[0] * -0.55 + n[1] * -0.85 + z * 0.5) / 1.13; return shade(color, lerp(-0.46, 0.2, clamp((k + 0.35) / 1.35))); };
/** A step into the page: depth d drawn as a short slant to the upper right (lean: 1) or the upper left (lean: -1). One lean per scene. */
export const into = (d, lean = 1) => [0.52 * d * lean, -0.32 * d];
/** A flat cut face with depth behind it, in any material. paint(i, quad, normal) may color the side on edge i of the outline. */
export function slab(g, look, shape, color, { deep = 44, lean = 1, hatch = 0, side = color, paint, alpha: a = 1, face = lit(color, 0, 0, 1) } = {}) {
  let area = 0; shape.forEach((p, i) => { const q = shape[(i + 1) % shape.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const e = into(deep, lean), s = area > 0 ? shape : [...shape].reverse(), id = (i) => (area > 0 ? i : (shape.length * 2 - 2 - i) % shape.length);
  const sides = s.map((p, i) => { const q = s[(i + 1) % s.length], n = unit(perp(sub(p, q))); return { p, q, n, i, f: dot(n, e) }; }).filter((m) => m.f > 0.01 * deep).sort((m, k) => m.f - k.f);
  g.with({ alpha: a }, () => {
    for (const m of sides) { const quad = [m.p, m.q, add(m.q, e), add(m.p, e)]; g.poly(quad, { fill: paint?.(id(m.i), quad, m.n) ?? lit(side, m.n[0], m.n[1], 0.1), stroke: look.edge, width: 1 }); }
    g.poly(s, { fill: face, stroke: look.edge, width: 1.2 }); if (hatch) g.hatch(s, { stroke: look.edge, gap: hatch, alpha: 0.42 });
  });
  return g;
}
/** Clear glass with depth: a block, a prism, half a coin. Same outline as solid(). */
export function block(g, look, shape, { deep = 50, lean = 1 } = {}) {
  let area = 0; shape.forEach((p, i) => { const q = shape[(i + 1) % shape.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const s = area > 0 ? shape : [...shape].reverse(), e = into(deep, lean), line = mix(look.glass, look.ink, 0.2);
  g.line(s.map((p, i) => [add(p, e), add(s[(i + 1) % s.length], e)]), { stroke: look.glass, width: 0.8, alpha: 0.28 });
  s.forEach((p, i) => { const q = s[(i + 1) % s.length], n = unit(perp(sub(p, q))); if (dot(n, e) > 0.01 * deep) g.poly([p, q, add(q, e), add(p, e)], { fill: alpha(look.glass, 0.1 + 0.12 * clamp(n[1] * -0.85 - n[0] * 0.55 + 0.3)), stroke: line, width: 1 }); });
  glass(g, look, s);
  // the polished edges catch the lamp
  s.forEach((p, i) => { const q = s[(i + 1) % s.length], n = unit(perp(sub(p, q))), k = clamp(-0.55 * n[0] - 0.85 * n[1]), L = dist(p, q); if (k > 0.05 && L > 20) { const d = unit(sub(q, p)), a = add(add(p, n, -1.8), d, 5), b = add(add(q, n, -1.8), d, -5); g.line([a, b], { stroke: mix(look.glass, look.light, 0.6), thick: 1.6, alpha: 0.7 * k }); } });
  return g;
}
/** A turned thing seen from the side: a post, a barrel, wax. profile is [[along, radius], ...] on the x axis of g. rot: how far g is turned,
 *  so the light still comes from the upper left. creases: profile numbers that get a line. */
export function turned(g, look, profile, color, { rot = 0, creases = [], edge = look.edge, gloss = 0.18 } = {}) {
  for (let i = 1; i < profile.length; i++) {
    const [x0, r0] = profile[i - 1], [x1, r1] = profile[i], R = Math.max(r0, r1), l = Math.hypot(x1 - x0, r1 - r0) || 1, k = (x1 - x0) / l; if (Math.abs(x1 - x0) < 0.01) continue;
    const c = g.linear([0, -R], [0, R], range(13, (j) => { const v = -1 + j / 6, w = Math.sqrt(Math.max(0, 1 - v * v)), base = lit(color, -(r1 - r0) / l, v * k, w * k, rot), n = turn([0, v], rot), h = Math.max(0, (n[0] * -0.4 + n[1] * -0.62 + w * 0.68) / 1) ** 14; return [j / 12, gloss ? shade(base, gloss * h) : base]; }));
    const x2 = i < profile.length - 1 ? x1 + Math.sign(x1 - x0) * 0.8 * g.px : x1; g.poly([[x0, -r0], [x2, -r1], [x2, r1], [x0, r0]], { fill: c });
  }
  const up = profile.map(([x, r]) => [x, -r]), dn = profile.map(([x, r]) => [x, r]), a = profile[0], b = profile.at(-1);
  g.line([up, dn, ...(a[1] ? [[[a[0], -a[1]], [a[0], a[1]]]] : []), ...(b[1] ? [[[b[0], -b[1]], [b[0], b[1]]]] : [])], { stroke: edge, width: 1.1 });
  if (creases.length) g.line(creases.map((i) => [[profile[i][0], -profile[i][1]], [profile[i][0], profile[i][1]]]), { stroke: edge, width: 0.9, alpha: 0.75 });
  return g;
}

/** A lens. f: focal length, measured from its middle (negative for a lens that opens the beam out). half: how far the glass reaches
 *  from the axis. dir: the way light goes through. Both faces are shaped so that rays arriving side by side meet at f, within about
 *  half a percent even at the rim.
 *  Gives faces (for trace), outline, focus (behind) and front (the focus on the other side). Pass thick for a heavier lens. */
export function lensAt({ at = [0, 0], dir = 0, f = 240, half = 100, index = 1.52, rim = 5 } = {}) {
  const n0 = typeof index === "function" ? index(560) : index, key = [f, half, n0, rim].join(), make = (r, q, c = [0, 0], a = 0, ix = n0) => {
    const probe = dome({ at: [0, 0], r, q, half }), t = Math.abs(probe.sag(half)), T = f > 0 ? 2 * t + rim : rim, u = [Math.cos(a), Math.sin(a)];
    return { T, A: dome({ at: add(c, u, -T / 2), dir: a, r, q, half, does: "glass", index: [1, ix] }), B: dome({ at: add(c, u, T / 2), dir: a, r: -r, q, half, does: "glass", index: [ix, 1] }) };
  };
  if (!SHAPES.has(key)) {
    const meets = (r, q, y) => { const m = make(r, q), p = trace([-9 * Math.abs(f), y], [1, 0], [m.A, m.B], { far: 1 }); if (p.length < 4) return NaN; const a = p.at(-2), b = p.at(-1); return a[0] - (a[1] * (b[0] - a[0])) / (b[1] - a[1] || 1e-12); };
    let r = 2 * (n0 - 1) * f, q = -1;
    for (let i = 0; i < 40; i++) { // aim the rays near the axis with the curvature, and the outer ones with the shape
      const x = meets(r, q, half * 0.12); r *= f / x;
      const g0 = meets(r, q, half * 0.9), g1 = meets(r, q + 0.02, half * 0.9), step = (f - g0) / ((g1 - g0) / 0.02 || 1e9); if (Number.isFinite(step)) q = clamp(q + clamp(step, -0.6, 0.6), -14, 0.9);
      if (Math.abs(x - f) + Math.abs(g0 - f) < 1e-4) break;
    }
    SHAPES.set(key, [r, q]);
  }
  const [r, q] = SHAPES.get(key), { A, B, T } = make(r, q, at, dir, index), u = [Math.cos(dir), Math.sin(dir)], edge = Math.abs(A.sag(half));
  const mount = [-1, 1].map((s) => { const c = add(at, perp(u), s * (half + 14)), w = Math.max(edge * 0.6, rim) + 12; return wall(add(add(c, u, -w), perp(u), -s * 16), add(add(c, u, -w), perp(u), s * 26), { does: "stop" }); });
  return { at, dir, f, half, thick: T, edge: f > 0 ? rim : T + 2 * edge, outline: [...A.pts(40), ...B.pts(40).reverse()], faces: [A, B], mount, focus: add(at, u, f), front: add(at, u, -f) };
}
const SHAPES = new Map();
/** Draws the lens. mount 0-1: its brass cell, cut open, with the far wall behind the glass. handle: length of a handle, for a hand lens. */
export function lens(g, look, L, { part, mount = 1, handle = 0, alpha: a = 1 } = {}) {
  const w = Math.max(L.edge / 2 + 9, 15), H = L.half;
  if (part !== "front" && mount > 0) g.with({ at: L.at, rot: L.dir, alpha: mount * a }, () => {
    // the far half of the cell, seen past the cut
    const c = g.linear([0, -H], [0, H], range(9, (i) => { const v = -1 + i / 4; return [i / 8, mix(look.ground, lit(look.brass, 0, -v, 0.5, L.dir), 0.3 + 0.16 * v * v)]; }));
    g.rect(-w, -H, 2 * w, 2 * H, { fill: c, stroke: look.edge, width: 1 }).line([[[-w + 4, -H], [-w + 4, H]], [[w - 4, -H], [w - 4, H]]], { stroke: look.edge, width: 0.8, alpha: 0.6 });
  });
  if (part === "back") return g;
  g.with({ alpha: a }, () => {
    const o = L.outline, u = [Math.cos(L.dir), Math.sin(L.dir)], v = perp(u), at = (x, y) => add(add(L.at, u, x), v, y);
    glass(g, look, o);
    // thick glass is greener toward its rim, and the near face carries a slim reflection
    g.poly(o, { fill: g.linear(at(0, -H), at(0, H), [[0, alpha(look.glass, 0.5)], [0.16, alpha(look.glass, 0.1)], [0.5, alpha(look.glass, 0)], [0.84, alpha(look.glass, 0.1)], [1, alpha(look.glass, 0.5)]]) });
    const F = L.faces[0], gl = (k0, k1, d, th, al) => g.line(range(25, (i) => add(F.point(lerp(k0, k1, i / 24) * H), u, d)), { stroke: look.ink, thick: th, alpha: al, cap: "round" }), near = -v[0] * 0.55 - v[1] * 0.85 > 0 ? 1 : -1;
    gl(0.16 * near, 0.74 * near, 5.5, 3.4, 0.4);
  });
  if (mount > 0) g.with({ at: L.at, rot: L.dir, alpha: mount * a }, () => { for (const s of [-1, 1]) {
    const box = [[-w, s * (H - 5)], [-L.edge / 2 - 1, s * (H - 5)], [-L.edge / 2 - 1, s * (H + 1)], [L.edge / 2 + 1, s * (H + 1)], [L.edge / 2 + 1, s * (H - 5)], [w, s * (H - 5)], [w, s * (H + 20)], [-w, s * (H + 20)]];
    g.poly(box, { fill: lit(look.brass, 0, 0, 1), stroke: look.edge, width: 1.2 }).hatch(box, { stroke: look.edge, gap: 5.5, alpha: 0.42, slope: -Math.PI / 4 - L.dir });
    g.rect(-w - 7, Math.min(s * (H - 9), s * (H + 26)), 7, 35, { fill: lit(look.enamel, 0, 0, 1), stroke: look.edge, width: 1.2 }); // the painted ring that holds the glass in
  }
  if (handle > 0) g.with({ at: [0, H + 20], rot: Math.PI / 2 }, () => { turned(g, look, [[0, 7], [12, 7], [14, 11], [22, 11]], look.brass, { rot: L.dir + Math.PI / 2, creases: [2] }); turned(g, look, [[22, 9], [34, 13], [handle * 0.6, 15], [handle - 10, 12], [handle, 6]], look.enamel, { rot: L.dir + Math.PI / 2 }); }); });
  return g;
}

/** A flat mirror. at: the middle of its silver. face: the angle it looks toward. Or give in and out (angles of travel) and it turns
 *  itself to send light from one into the other. glass > 0 puts that much clear glass in front of the silver, as on a wall mirror. */
export function mirrorAt({ at = [0, 0], face, in: a, out: b, half = 110, glass: sheet = 0 } = {}) {
  if (face == null) { const n = sub([Math.cos(b), Math.sin(b)], [Math.cos(a), Math.sin(a)]); face = Math.atan2(n[1], n[0]); }
  const n = [Math.cos(face), Math.sin(face)], t = perp(n), ends = [add(at, t, -half), add(at, t, half)];
  const front = sheet ? [wall(add(ends[0], n, sheet), add(ends[1], n, sheet), { does: "glass", index: [1, 1.52] })] : [];
  return { at, face, half, sheet, n, t, ends, faces: [...front, wall(ends[0], ends[1])], back: wall(add(ends[0], n, -1), add(ends[1], n, -1), { does: "stop" }) };
}
/** Draws it: a bright silver film on a cut brass back, with a stud to hold it. glow 0-1: how much light it is catching. */
export function flatMirror(g, look, M, { deep = 44, lean = 1, glow = 0, stud = 1, wide = 90 } = {}) {
  const { n, t, half: H, ends: [a, b] } = M, S = 4, B = 15, q = (x, y) => add(add(M.at, t, x), n, y), seen = dot(n, into(deep, lean)) > 0;
  if (stud) { const post = [q(-15, -B), q(15, -B), q(9, -B - 30), q(-9, -B - 30)]; slab(g, look, post, look.iron, { deep: 20, lean }); }
  slab(g, look, [q(-H, -S), q(H, -S), q(H, -B), q(-H, -B)], look.brass, { deep, lean, hatch: 5.5 });
  const e = into(deep, lean), quad = [a, b, add(b, e), add(a, e)];
  if (seen) { // we look into the silver
    const c = lit(look.silver, n[0], n[1], 0.3);
    g.poly(quad, { fill: g.linear(a, b, [[0, shade(c, 0.1)], [0.34, shade(c, -0.12)], [0.5, shade(c, 0.24)], [0.62, shade(c, -0.05)], [1, shade(c, -0.22)]]), stroke: look.edge, width: 1.1 });
    if (glow > 0) g.with({ clip: quad, blend: look.dark ? "screen" : undefined }, () => { const m0 = q(-wide / 2, 0), m1 = q(wide / 2, 0); g.poly([m0, m1, add(m1, e), add(m0, e)], { fill: look.light, alpha: 0.55 * glow }); });
  }
  slab(g, look, [a, b, q(H, -S), q(-H, -S)], look.silver, { deep: 0.01, lean, face: g.linear(a, b, [[0, shade(look.silver, 0.45)], [0.5, look.silver], [1, shade(look.silver, 0.3)]]) });
  if (M.sheet) { const s = [q(-H, M.sheet), q(H, M.sheet), b, a]; block(g, look, s, { deep, lean }); }
  g.line([a, b], { stroke: mix(look.ink, look.light, 0.3), width: 2.2 });
  if (glow > 0) g.glow(M.at, wide * 1.5, look.light, 0.32 * glow);
  return g;
}

/** A curved mirror. at: the middle of the bowl. face: the angle it looks toward. f: focal length (negative for a mirror that bulges out).
 *  q: -1 is a parabola, which sends side by side rays to one point; 0 is part of a sphere, whose outer rays miss it. */
export function curvedAt({ at = [0, 0], face = 0, f = 150, half = 120, q = -1, thick = 16 } = {}) {
  const u = [Math.cos(face), Math.sin(face)], F = dome({ at, dir: face + Math.PI, r: -2 * f, q, half }), front = F.pts(60), away = (i) => { const a = front[Math.max(0, i - 1)], b = front[Math.min(60, i + 1)], n = unit(perp(sub(b, a))); return dot(n, u) > 0 ? [-n[0], -n[1]] : n; };
  const shell = (d) => front.map((p, i) => add(p, away(i), d));
  return { at, face, f, half, thick, faces: [F], front, shell, focus: add(at, u, f), center: add(at, u, 2 * f), back: ball(add(at, u, -9e5), 9e5 - 3, { does: "stop" }) };
}
/** Draws it cut in half: silver film, hatched brass back, and the far half of the bowl behind the light. */
export function curvedMirror(g, look, C, { part, glow = 0, stud = 1 } = {}) {
  const u = [Math.cos(C.face), Math.sin(C.face)], v = perp(u), a = C.front[0], b = C.front.at(-1), m = P(a, b, 0.5);
  if (part !== "front" && C.f > 0) {
    const s = look.silver, bowl = [...C.front];
    g.poly(bowl, { fill: g.linear(a, b, range(9, (i) => { const k = i / 8; return [k, mix(look.ground, s, 0.2 + 0.22 * Math.abs(k - 0.5) + (Math.abs(k - 0.3) < 0.07 ? 0.2 : 0))]; })) });
    g.poly(bowl, { fill: g.linear(C.at, m, [[0, alpha(look.shadow, 0.5)], [0.5, alpha(look.shadow, 0.08)], [1, alpha(look.ink, 0.1)]]) }).line([a, b], { stroke: mix(s, look.ground, 0.25), width: 1.2, alpha: 0.8 });
    if (glow > 0) g.with({ clip: bowl, blend: "screen" }, () => g.glow(P(C.at, m, 0.3), C.half * 1.1, look.light, 0.45 * glow));
  }
  if (part === "back") return g;
  if (stud) { const o = C.shell(C.thick)[30], rot = C.face + Math.PI; g.with({ at: o, rot }, () => { turned(g, look, [[-4, 24], [7, 24], [10, 21]], look.iron, { rot }); turned(g, look, [[10, 10], [34, 10]], look.iron, { rot }); turned(g, look, [[34, 15], [44, 15], [47, 12]], look.brass, { rot }); }); }
  const s0 = C.shell(4), s1 = C.shell(C.thick), body = [...s0, ...[...s1].reverse()], film = [...C.front, ...[...s0].reverse()];
  g.poly(body, { fill: lit(look.brass, 0, 0, 1), stroke: look.edge, width: 1.2 }).hatch(body, { stroke: look.edge, gap: 5.5, alpha: 0.42 });
  g.poly(film, { fill: g.linear(a, b, [[0, shade(look.silver, 0.45)], [0.5, look.silver], [1, shade(look.silver, 0.25)]]), stroke: look.edge, width: 1 }).line(C.front, { stroke: mix(look.ink, look.light, 0.3), width: 2.2 });
  return g;
}

/** A pale card that catches light, its face through a and b. wide: how far it runs across the page's depth. near: how much of that is on
 *  the reader's side of the rays; at 1 the rays end on its far edge and what they paint runs toward you, at 0.5 they end in its middle.
 *  side: where its light comes from, -1 the left, 1 the right. Paint it before the light. */
export function screenAt({ a = [0, -120], b = [0, 120], wide = 120, side = -1, near = 1 } = {}) { const m = unit(perp(sub(a, b))), n = m[0] * side < 0 ? [-m[0], -m[1]] : m, F = wall(a, b, { does: "screen" }); return { a, b, wide, side, near, n, faces: [F], at: (t) => P(a, b, t) }; }
/** Draws the card. To see the picture on it, its face must turn toward the reader: its lean is side, so give glass in the
 *  same scene that lean too. show(g, { w, h, x }) then draws on the face in true size: x runs into the page and y from a to b, both measured from the middle. The rays end at that x. */
export function screen(g, look, S, { lean = S.side, thick = 9, foot = 0, show, color = look.bone } = {}) {
  const { a, b, n } = S, L = dist(a, b), d = unit(sub(b, a)), e = into(S.wide, lean), A = add(a, e, -S.near), B = add(b, e, -S.near), seen = dot(n, e) > 0;
  if (foot) { const c = add(b, e, 0.5 - S.near); g.shadow(add(c, d, foot), S.wide * 0.5, 9, 0.5); slab(g, look, [add(add(c, n, 24), d, foot - 12), add(add(c, n, -34), d, foot - 12), add(add(c, n, -34), d, foot), add(add(c, n, 24), d, foot)], look.iron, { deep: 40, lean }); slab(g, look, [add(c, n, 3), add(c, n, -8), add(add(c, n, -8), d, foot - 10), add(add(c, n, 3), d, foot - 10)], look.iron, { deep: 14, lean }); }
  slab(g, look, [A, B, add(B, n, -thick), add(A, n, -thick)], color, { deep: S.wide, lean, face: shade(color, -0.2), paint: (i, quad, m) => (seen && dot(m, n) > 0.9 ? g.linear(A, B, [[0, shade(color, 0.02)], [1, shade(color, -0.14)]]) : undefined) });
  if (show && seen) { const m = add(P(a, b, 0.5), e, 0.5 - S.near), px = g.px, c = g.ctx, x = [e[0] / S.wide, e[1] / S.wide], area = Math.abs(x[0] * d[1] - x[1] * d[0]); g.with({ clip: [A, B, add(B, e), add(A, e)] }, () => { c.save(); c.transform(x[0], x[1], d[0], d[1], m[0], m[1]); g.px = px / Math.sqrt(area || 1); show(g, { w: S.wide, h: L, x: (S.near - 0.5) * S.wide }); c.restore(); g.px = px; }); }
  return g;
}
/** A dark card that blocks light except at its gaps. gaps: [[middle, width], ...] along it, measured from its middle. side: where its
 *  light comes from, -1 the left. The rays run along its near edge. Paint it before the light. */
export function cardAt({ a = [0, -140], b = [0, 140], gaps = [[0, 10]], side = -1 } = {}) {
  const m = P(a, b, 0.5), d = unit(sub(b, a)), L = dist(a, b), cuts = [-L / 2, ...[...gaps].sort((p, q) => p[0] - q[0]).flatMap(([c, w]) => [c - w / 2, c + w / 2]), L / 2], bars = range(cuts.length / 2, (i) => [add(m, d, cuts[2 * i]), add(m, d, cuts[2 * i + 1])]).filter(([p, q]) => dot(sub(q, p), d) > 0.01);
  return { a, b, d, side, bars, gaps: gaps.map(([c]) => add(m, d, c)), faces: bars.map(([p, q]) => wall(p, q, { does: "stop" })) };
}
export function card(g, look, C, { thick = 7, deep = 90, lean = C.side, color = look.iron } = {}) {
  const m = unit(perp(sub(C.a, C.b))), n = m[0] * C.side < 0 ? [-m[0], -m[1]] : m;
  const wash = g.linear(C.a, C.b, [[0, shade(color, 0.1)], [0.5, shade(color, -0.12)], [1, shade(color, -0.34)]]);
  for (const [p, q] of C.bars) slab(g, look, [p, q, add(q, n, -thick), add(p, n, -thick)], color, { deep, lean, face: shade(color, -0.3), paint: (i, quad, m) => (dot(m, n) > 0.9 ? wash : undefined) });
  return g;
}

/** A lamp that sends out side by side rays. at: the middle of its mouth. dir: where it points. wide: the width of the beam.
 *  rays(n, things, o) gives n paths, starting at the glowing wire and bent straight by the lamp's own lens (inside: false starts them at
 *  the mouth). wire: where the light is made. */
export function lampAt({ at = [0, 0], dir = 0, wide = 110 } = {}) {
  const s = wide / 110, u = [Math.cos(dir), Math.sin(dir)], v = perp(u), pt = (x, y) => add(add(at, u, x * s), v, y * s), wire = pt(-133, 0);
  const A = dome({ at: pt(-58, 0), dir, r: 39 * s, q: -(1.52 ** 2), half: 62 * s, does: "glass", index: [1, 1.52] }), B = wall(pt(-20, -64), pt(-20, 64), { does: "glass", index: [1, 1.52] });
  const rays = (n, things = [], { inside = true, ...o } = {}) => range(n, (i) => { const y = (n > 1 ? lerp(-0.5, 0.5, i / (n - 1)) : 0) * wide; return inside ? trace(wire, unit(sub(A.point(y), wire)), [A, B, things], o) : trace(add(at, v, y), u, things, o); });
  return { at, dir, s, wide, wire, pt, faces: [A, B], rays };
}
/** Draws the lamp. cut 0-1: opened up to show the wire, the bowl behind it and the lens in front; 0 leaves it shut. on 0-1.
 *  stand: length of its post, straight down the page (0 for none). */
export function lamp(g, look, L, { part, cut = 0, on = 1, stand = 150, t = 0 } = {}) {
  const S = L.s, hum = on * (0.96 + 0.04 * Math.sin(t * 2.1)), inn = [[-228, 40], [-228, 84], [-70, 84], [-48, 69], [0, 69]], out = [[-238, 60], [-236, 78], [-226, 92], [-74, 92], [-44, 77], [0, 77]];
  if (part !== "front") {
    if (stand) {
      const c = L.pt(-140, 0), h = stand + 92 * S, w = space(g, { yaw: 0, pitch: 15, at: [c[0], c[1] + h] });
      g.shadow([c[0], c[1] + h + 8], 104 * S, 20 * S, 0.7);
      w.cylinder({ at: [0, 0, 0], r: 66 * S, h: 13 * S, color: look.iron, lines: 2, rim: 0.03 }).cylinder({ at: [0, 0, 13 * S], r: 19 * S, h: 9 * S, color: look.brass }).done();
      g.with({ at: [c[0], c[1] + h - 20 * S], rot: -Math.PI / 2 }, () => turned(g, look, [[0, 8 * S], [stand - 18 * S, 8 * S]], look.brass, { rot: -Math.PI / 2 }));
    }
    if (cut > 0) g.with({ at: L.at, rot: L.dir, scale: S, alpha: cut }, () => {
      const room = [...inn, ...[...inn].reverse().map(([x, y]) => [x, -y])];
      g.poly(room, { fill: g.radial([-133, 0], 150, [[0, mix(shade(look.enamel, -0.5), look.light, 0.55 * hum)], [0.32, mix(shade(look.enamel, -0.55), look.light, 0.24 * hum)], [0.75, shade(look.enamel, -0.62)], [1, shade(look.enamel, -0.78)]]) });
      g.line([[[-70, -84], [-70, 84]], [[-48, -69], [-48, 69]]], { stroke: look.edge, width: 0.9, alpha: 0.6 });
      // the bowl behind the wire sends light back the way it came
      const bowl = range(41, (i) => polar(66, rad(118 + (124 * i) / 40), [-133, 0]));
      g.poly(bowl, { fill: g.linear([-133, -58], [-133, 58], [[0, mix(look.silver, look.edge, 0.55)], [0.28, mix(look.silver, look.light, 0.5 * hum)], [0.5, mix(look.silver, look.edge, 0.35)], [1, mix(look.silver, look.edge, 0.7)]]), stroke: look.edge, width: 1 });
      if (on) g.glow([-133, 0], 120, look.light, 0.85 * hum);
    });
  }
  if (part === "back") return g;
  if (cut < 1) g.with({ at: L.at, rot: L.dir, scale: S, alpha: 1 - cut }, () => {
    turned(g, look, [[-252, 14], [-238, 16]], look.brass, { rot: L.dir });
    turned(g, look, out, look.enamel, { rot: L.dir, creases: [2, 3, 4] });
    for (const x of [-212, -200, -188]) turned(g, look, [[x, 97], [x + 5, 97]], look.enamel, { rot: L.dir });
    turned(g, look, [[-16, 84], [0, 84]], look.brass, { rot: L.dir }); turned(g, look, [[0, 60], [5, 52], [8, 34], [9, 1]], mix(look.glass, look.light, 0.75 * on), { rot: L.dir });
    if (on) g.glow([4, 0], 150, look.light, 0.55 * hum);
  });
  if (cut > 0) g.with({ at: L.at, rot: L.dir, scale: S, alpha: cut }, () => {
    // the bulb: thin glass, a brass cap, a coil held between two wires
    const glassy = mix(look.glass, look.ink, 0.5), neck = through([[-146, 27], [-143, 38], [-145, 46]], 6), env = [...range(41, (i) => polar(30, rad(116 + (308 * i) / 40), [-133, 0])), [-121, 38], [-121, 47], [-145, 47], [-145, 38]];
    g.poly(env, { fill: g.radial([-133, 0], 34, [[0, alpha(look.light, 0.5 * hum)], [0.7, alpha(look.light, 0.16 * hum)], [1, alpha(look.glass, 0.35)]]), stroke: glassy, width: 1.3 });
    g.with({ at: [-133, 46], rot: Math.PI / 2 }, () => { turned(g, look, [[0, 14], [20, 14], [25, 9]], look.brass, { rot: L.dir + Math.PI / 2 }); g.line([4, 9, 14].map((x) => [[x, -14], [x + 3, 14]]), { stroke: look.edge, width: 0.9, alpha: 0.7 }); turned(g, look, [[25, 19], [38, 19]], look.bone, { rot: L.dir + Math.PI / 2 }); });
    g.line([[[-139, 46], [-144.5, 1]], [[-127, 46], [-121.5, 1]]], { stroke: glassy, width: 1.1 });
    const coil = range(121, (i) => { const k = i / 120, a = k * 6 * TAU; return [-144 + 22 * k + 1.6 * Math.cos(a), 5.5 * Math.sin(a) + 1]; });
    if (on) g.glow([-133, 0], 58, look.light, 0.85 * hum);
    g.line(coil, { stroke: mix(look.edge, look.enamel, on), thick: 4 }).line(coil, { stroke: mix(look.iron, mix(look.light, look.ink, 0.6), on), thick: 2.2 });
    if (on) g.glow([-133, 0], 20, look.ink, 0.7 * hum);
    g.line(range(33, (i) => polar(25, rad(196 + i * 2), [-133, 0])), { stroke: look.ink, thick: 2.2, alpha: 0.5 });
    // silver bowl, cut, on its bracket
    g.poly([[-230, -7], [-203, -5], [-203, 5], [-230, 7]], { fill: lit(look.brass, 0, 0, 1), stroke: look.edge, width: 1 });
    const rim = [...range(41, (i) => polar(66, rad(118 + (124 * i) / 40), [-133, 0])), ...range(41, (i) => polar(72, rad(242 - (124 * i) / 40), [-133, 0]))];
    g.poly(rim, { fill: look.silver, stroke: look.edge, width: 1.1 });
    // the lens that sets the rays side by side
    const face = range(33, (i) => { const y = lerp(-62, 62, i / 32); return [-58 + (y * y) / (39 * (1 + Math.sqrt(1 + (1.52 ** 2 - 1) * (y * y) / 1521))), y]; });
    glass(g, look, [...face, [-20, 62], [-20, -62]]); g.line(face.slice(6, 14).map(([x, y]) => [x + 4.5, y]), { stroke: look.ink, thick: 2.6, alpha: 0.4 });
    // the painted shell, cut through
    for (const k of [-1, 1]) {
      const f = (r) => r.map(([x, y]) => [x, k * y]), wallCut = f([...out, ...[...inn].reverse()]);
      g.poly(wallCut, { fill: lit(look.enamel, 0, 0, 1), stroke: look.edge, width: 1.3 }).hatch(wallCut, { stroke: look.edge, gap: 5.5, alpha: 0.4 });
      g.poly(f([[-27, 60], [-4, 60], [-4, 69], [-27, 69]]), { fill: lit(look.brass, 0, 0, 1), stroke: look.edge, width: 1 }).poly(f([[-14, 77], [2, 77], [2, 85], [-14, 85]]), { fill: lit(look.brass, 0, 0, 1), stroke: look.edge, width: 1 });
      for (const x of [-212, -196, -180]) g.poly(f([[x, 92], [x + 7, 92], [x + 7, 100], [x, 100]]), { fill: lit(look.enamel, 0, 0, 1), stroke: look.edge, width: 1.1 });
      g.poly(f([[-86, 92], [-76, 92], [-76, 97], [-86, 97]]), { fill: lit(look.brass, 0, 0, 1), stroke: look.edge, width: 1 });
    }
    g.poly([[-250, -18], [-228, -18], [-228, 18], [-250, 18]], { fill: lit(look.brass, 0, 0, 1), stroke: look.edge, width: 1.1 }).hatch([[-250, -18], [-228, -18], [-228, 18], [-250, 18]], { stroke: look.edge, gap: 5.5, alpha: 0.4 });
    g.poly([[-238, -60], [-228, -60], [-228, 60], [-238, 60]], { fill: lit(look.enamel, 0, 0, 1), stroke: look.edge, width: 1.2 }).hatch([[-238, -60], [-228, -60], [-228, 60], [-238, 60]], { stroke: look.edge, gap: 5.5, alpha: 0.4 });
    if (on) g.glow([-133, 0], 210, look.light, 0.3 * hum);
  });
  return g;
}

/** A candle standing at `at` (the middle of its foot). h: height of the wax. Gives the wick, the middle of the flame and its tip. */
export const candleAt = ({ at = [0, 0], h = 130, k = 1 } = {}) => ({ at, h, k, wick: [at[0], at[1] - (h + 24) * k], flame: [at[0], at[1] - (h + 50) * k], tip: [at[0], at[1] - (h + 86) * k] });
/** lit 0-1. t: seconds, so the flame moves. glow 0-1: the light it throws around itself (0 for the image of a candle). */
export function candle(g, look, C, { lit: on = 1, t = 0, glow = 1, stick = 1 } = {}) {
  const up = -Math.PI / 2, { h } = C;
  g.with({ at: C.at, scale: C.k }, () => {
    if (stick) {
      g.shadow([0, 2], 86, 9, 0.6); g.circle([66, -18], 15, { stroke: look.edge, thick: 8 }).circle([66, -18], 15, { stroke: look.brass, thick: 6 }).arc([66, -18], 16, rad(190), rad(300), { stroke: shade(look.brass, 0.5), thick: 1.4 });
      g.with({ rot: up }, () => { turned(g, look, [[0, 40], [3, 44], [6, 52], [12, 58], [15, 58]], look.brass, { rot: up, creases: [3] }); turned(g, look, [[15, 30], [19, 23], [30, 22], [34, 25], [38, 25]], look.brass, { rot: up, creases: [3] }); });
    }
    g.with({ rot: up }, () => turned(g, look, [[stick ? 38 : 0, 17], [h + 8, 17], [h + 13, 15.5]], look.bone, { rot: up, gloss: 0.1 }));
    // wax that ran and set
    for (const [x, l, r] of [[-12, 34, 4.2], [-5, 17, 3.4], [10, 52, 4.6]]) { const y = -(h + 11), d = [[x - r, y], [x - r * 0.8, y + l * 0.6], [x - r, y + l], [x, y + l + r * 1.3], [x + r, y + l], [x + r * 0.8, y + l * 0.6], [x + r, y]]; g.poly(through(d, 6), { fill: shade(look.bone, x < 0 ? 0.3 : 0.04), stroke: shade(look.bone, -0.4), width: 0.8 }); }
    if (on) g.poly([[-17, -(h + 12)], [17, -(h + 12)], [17, -(h - 58)], [-17, -(h - 58)]], { fill: g.linear([0, -(h + 12)], [0, -(h - 58)], [[0, alpha(look.light, 0.75 * on)], [1, alpha(look.light, 0)]]) });
    g.line(cubic([0, -(h + 11)], [0, -(h + 17)], [1, -(h + 21)], [3.5, -(h + 26)], 10), { stroke: mix(look.edge, look.enamel, 0.2 * on), thick: 2.6 });
    if (on) flame(g, look, { at: [1, -(h + 19)], h: 66 * on, t, glow });
  });
  return g;
}
/** A flame alone. at: its root. h: its height. */
export function flame(g, look, { at = [0, 0], h = 66, t = 0, glow = 1 } = {}) {
  const H = h * (1 + 0.03 * Math.sin(t * 5.3) + 0.02 * Math.sin(t * 8.9 + 1)), sway = h * (0.05 * Math.sin(t * 2.3) + 0.025 * Math.sin(t * 6.1 + 2)), W = h * 0.185;
  const form = (k, y0, y1, w) => { const p = [[0, 0.02], [0.05, 0.42], [0.16, 0.84], [0.3, 1], [0.48, 0.86], [0.68, 0.5], [0.86, 0.17], [1, 0]].map(([v, x]) => [v, x * w]), side = (s) => p.map(([v, x]) => { const y = lerp(y0, y1, v); return [s * x * W + sway * y * y, -y * H]; }); return through([...side(-1), ...side(1).reverse()], 5); };
  if (glow) g.glow([at[0] + sway * 0.3, at[1] - H * 0.42], h * 3.4, look.light, 0.42 * glow).glow([at[0], at[1] - H * 0.4], h * 1.1, look.light, 0.5 * glow);
  g.with({ at }, () => {
    g.poly(form(1, 0, 1, 1), { fill: g.linear([0, 0], [0, -H], [[0, alpha(wavelength(462), 0.55)], [0.13, alpha(mix(look.enamel, look.light, 0.35), 0.75)], [0.35, mix(look.enamel, look.light, 0.72)], [0.75, mix(look.enamel, look.light, 0.6)], [1, alpha(mix(look.enamel, look.light, 0.35), 0.75)]]) });
    g.poly(form(1, 0.1, 0.86, 0.72), { fill: g.linear([0, -H * 0.1], [0, -H * 0.86], [[0, alpha(look.light, 0.1)], [0.25, alpha(look.light, 0.95)], [1, look.light]]) });
    g.poly(form(1, 0.2, 0.66, 0.44), { fill: g.linear([0, -H * 0.2], [0, -H * 0.66], [[0, alpha(paler(look), 0.2)], [0.4, look.ink], [1, paler(look)]]) });
    g.with({ at: [0, -H * 0.12], scale: [0.42, 1.25] }, () => g.circle([0, 0], H * 0.11, { fill: g.radial([0, 0], H * 0.11, [[0, alpha(mix(look.enamel, look.edge, 0.45), 0.6)], [0.5, alpha(mix(look.enamel, look.edge, 0.4), 0.34)], [1, alpha(look.enamel, 0)]]) }));
  });
  return g;
}
/** Draws something out of focus: r is the radius of the blur in world units. blur(g, 9, () => candle(g, look, C, { glow: 0 })).
 *  It draws the thing n times, so keep the thing small and leave its glow out. */
export function blur(g, r, draw, n = 24) {
  if (r < g.px * 0.6) { draw(); return g; }
  const a = 1 - 0.05 ** (1.5 / n), px = g.px, inner = draw; draw = () => { g.px = px * 1e-4; inner(); }; // no pen lines: a blur has no outline
  for (let i = 0; i < n; i++) g.with({ at: polar(r * Math.sqrt((i + 0.5) / n), i * 2.39996), alpha: a }, draw); g.px = px; return g;
}

/** An eye cut open. Real measurements, 10 units to a millimeter times k, so the ball is about 244 k across. The faces are those of
 *  Navarro's model eye, and the lens changes shape as his does, so light traced through it truly lands in focus on the retina.
 *  at: the middle of the ball. dir: where it looks. sees: distance from the front of the eye to what it is focused on, in page units
 *  (Infinity: far away). pupil: its width in millimeters, 2 to 8. nerve: 1 or -1, the side the nerve leaves on.
 *  Gives pupil, lens, node, fovea, disc (the blind spot), mm(x, y) for any other place, on(degrees) for the spot on the retina that
 *  sees that far from straight ahead, and look(point, n) for n rays from a point through the pupil to the retina. */
export function eyeAt({ at = [0, 0], dir = 0, k = 1, sees = Infinity, power, pupil = 4, nerve = 1 } = {}) {
  const U = 10 * k, u = [Math.cos(dir), Math.sin(dir)], v = perp(u), mm = (x, y) => add(add(at, u, x * U), v, y * U), D = power ?? eyePower(sees / U), E = eyeFaces(D, pupil, mm, dir, U);
  const disc = Math.PI - nerve * rad(23.5), node = mm(E.node, 0);
  const on = (a) => { const s = rad(a), dx = -Math.cos(s), dy = Math.sin(s), b = E.node * dx, c = E.node ** 2 - RETINA ** 2, q = -b + Math.sqrt(b * b - c); return mm(E.node + dx * q, dy * q); };
  const see = (p, n = 3, o = {}) => range(n, (i) => { const y = n > 1 ? lerp(-1, 1, i / (n - 1)) : 0; return trace(p, sub(mm(APEX - 3.05, y * pupil * 0.53), p), E.faces, o); });
  return { ...E, at, dir, k, U, D, pupilWide: pupil, side: nerve, mm, node, apex: mm(APEX, 0), pupil: mm(E.irisX, 0), lens: mm(E.lensX, 0), fovea: mm(-RETINA, 0), discAngle: disc, disc: mm(RETINA * Math.cos(disc), RETINA * Math.sin(disc)), on, look: see };
}
const APEX = 13.22, RETINA = 10.7, POWERS = new Map();
function eyeFaces(D, pupil, mm, dir, U) {
  const l = Math.log(D + 1), rf = Math.max(3.4, 10.2 - 1.75 * l), rb = -6 + 0.2294 * l, deep = 3.05 - 0.05 * l, T = 4 + 0.1 * l, n = 1.42 + 9e-5 * (10 * D + D * D), half = 4.6 - 0.12 * l, back = dir + Math.PI, xl = APEX - 0.55 - deep, irisX = xl + 0.02;
  const f = (x, r, q, h, a, b) => dome({ at: mm(x, 0), dir: back, r: r * U, q, half: h * U, does: "glass", index: [a, b] });
  const parts = { front: f(APEX, 7.72, -0.26, 5.7, 1, 1.376), inner: f(APEX - 0.55, 6.5, 0, 5.3, 1.376, 1.3374), lensFront: f(xl, rf, -3.1316 - 0.34 * l, half, 1.3374, n), lensBack: f(xl - T, rb, -1 - 0.125 * l, half, n, 1.336) };
  const stops = [-1, 1].map((s) => wall(mm(irisX, s * pupil / 2), mm(irisX, s * 6.4), { does: "stop" })), retina = ball(mm(0, 0), RETINA * U, { does: "screen", a: dir + rad(60), b: dir + rad(300) }), skin = ball(mm(0, 0), 12.2 * U, { does: "stop", a: dir + rad(29), b: dir + rad(331) });
  return { ...parts, retina, faces: [parts.front, parts.inner, ...stops, parts.lensFront, parts.lensBack, retina, skin], irisX, lensX: xl - T / 2, lensT: T, lensHalf: half, xl, node: APEX - 7.2 };
}
/** How strongly the lens must work, in diopters, to focus something `far` millimeters from the front of the eye. */
export function eyePower(far) {
  if (!(far < 6000)) return 0; const key = Math.round(far * 2); if (POWERS.has(key)) return POWERS.get(key);
  const id = (x, y) => [x, y], miss = (D) => { const E = eyeFaces(D, 7, id, 0, 1), p = trace([APEX + far, 0], [-far - 1, 0.9], E.faces.filter((q) => q.does === "glass"), { far: 40 }), a = p.at(-2), b = p.at(-1); return a[0] - (a[1] * (b[0] - a[0])) / (b[1] - a[1] || 1e-9) + RETINA; };
  let lo = 0, hi = 60; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2, x = miss(m); if (x < 0 || x > 40) lo = m; else hi = m; }
  POWERS.set(key, (lo + hi) / 2); return (lo + hi) / 2;
}
/** Draws the eye. iris: its color (a key of look or any color). */
export function eye(g, look, E, { part, iris: tint = mix(look.glass, look.iron, 0.35), vessels = 1, alpha: a = 1 } = {}) {
  const ground = look.ground, flesh = look.enamel, dk = E.discAngle, gap = rad(4.9), R = RETINA, sector = (r0, r1, a0, a1, n = 80) => [...range(n + 1, (i) => polar(r1, lerp(a0, a1, i / n))), ...range(n + 1, (i) => polar(r0, lerp(a1, a0, i / n)))];
  const rings = (r0, r1, from, out = gap) => { const cuts = [[from, dk - out], [dk + out, TAU - from]]; return cuts.map(([p, q]) => sector(r0, r1, p, q)); };
  const loc = (F, n, h) => F.pts(n, -h * E.U, h * E.U).map((p) => { const w = sub(p, E.at); return [(w[0] * Math.cos(E.dir) + w[1] * Math.sin(E.dir)) / E.U, (-w[0] * Math.sin(E.dir) + w[1] * Math.cos(E.dir)) / E.U]; });
  g.with({ at: E.at, rot: E.dir, scale: E.U, alpha: a }, () => {
    const front = loc(E.front, 40, 5.62), inner = loc(E.inner, 40, 5.22);
    if (part !== "front") {
      // the far half of the ball, seen through its clear filling
      g.circle([0, 0], 11.2, { fill: g.radial([-1, 0], 12, [[0, mix(ground, flesh, 0.3)], [0.55, mix(ground, flesh, 0.22)], [0.9, mix(look.shadow, flesh, 0.12)], [1, mix(look.shadow, flesh, 0.08)]], [-4.5, 0]) });
      if (vessels) { const d = polar(R - 0.1, dk), c = shade(flesh, -0.08), s = E.side, veins = [[[-7, 7.6 * s], [-2, 8.8 * s], [4.4, 7.6 * s]], [[-7.5, -1.6 * s], [-5.5, -7.8 * s], [3.8, -7.9 * s]], [[-8.2, 6 * s], [-4, 5.2 * s], [1.6, 5.6 * s]], [[-7.4, 0.6 * s], [-5.6, -4.6 * s], [0.6, -5.4 * s]]].map(([p, q, r]) => cubic(d, p, q, r, 24));
        veins.forEach((l, i) => { g.line(l, { stroke: c, thick: i < 2 ? 0.2 : 0.13, alpha: 0.42 * vessels }); for (const [at, len, turnBy] of [[9, 3.4, -0.7], [14, 3, 0.65], [19, 2.4, -0.55]]) { const p = l[at], q = l[at + 1], w = turn(unit(sub(q, p)), turnBy * (i % 2 ? -1 : 1)); g.line(cubic(p, add(p, w, len * 0.4), add(add(p, w, len * 0.7), perp(w), 0.4 * (i % 2 ? 1 : -1)), add(p, w, len), 10), { stroke: c, thick: 0.09, alpha: 0.36 * vessels }); } }); }
      g.poly([...front, [E.irisX, Math.sign(front[40][1]) * 5.7], [E.irisX, Math.sign(front[0][1]) * 5.7]], { fill: mix(ground, look.glass, 0.2) });
    }
    if (part === "back") return;
    // the colored iris, a thin curtain, its root held under the wall
    for (const s of [-1, 1]) {
      const h = E.pupilWide / 2, x = E.irisX, leaf = through([[10.5, 5.62], [x + 0.8, 4.5], [x + 0.78, h + 1], [x + 0.42, h + 0.1], [x + 0.08, h + 0.08], [x + 0.06, h + 1], [x + 0.14, 4.6], [10.02, 5.5]], 8);
      g.poly(leaf.map(([p, q]) => [p, s * q]), { fill: g.linear([x, 0], [x + 0.8, 0], [[0, shade(tint, -0.62)], [0.34, shade(tint, -0.4)], [0.42, tint], [1, shade(tint, 0.22)]]), stroke: look.edge, width: 1 });
    }
    // wall: white of the eye, the dark layer that feeds it, the retina
    const open = rad(27.4), T = 0.7 / E.U;
    for (const [r0, r1, from, c] of [[11.4, 12.2, open, look.bone], [11.02, 11.42, rad(40), shade(flesh, -0.42)], [R, 11.04, rad(51), shade(flesh, 0.2)]]) for (const q of rings(r0, r1, from, r0 > 11.3 ? rad(6.5) : gap)) g.poly(q, { fill: c, stroke: look.edge, width: 0.9 });
    g.line(range(61, (i) => polar(12.02, lerp(rad(200), rad(300), i / 60) - E.dir)), { stroke: look.ink, thick: 0.13, alpha: 0.55 });
    // the nerve, leaving through the back
    const o = polar(1, dk), n0 = polar(R - 0.15, dk), n3 = add(polar(12, dk), [-8.6, 2.2 * E.side]), mid = cubic(n0, add(n0, o, 3), add(n3, [4.4, -0.9 * E.side]), n3, 30), wide = (i) => lerp(0.92, 1.85, smooth((i / 30 - 0.08) / 0.34)), off = (i, w) => { const p = mid[Math.max(0, i - 1)], q = mid[Math.min(30, i + 1)]; return add(mid[i], perp(unit(sub(q, p))), w); };
    const tube = (w) => [...range(31, (i) => off(i, wide(i) + w)), ...range(31, (i) => off(30 - i, -wide(30 - i) - w))];
    g.poly(range(62, (i) => { const j = i < 31 ? i : 61 - i, w = wide(j) + 0.55 * smooth((j - 2) / 9); return off(j, i < 31 ? w : -w); }), { fill: look.bone, stroke: look.edge, width: 1.1 }).poly(tube(0), { fill: mix(look.bone, look.light, 0.45), stroke: shade(look.bone, -0.5), width: 0.8 });
    g.line([-0.72, -0.36, 0, 0.36, 0.72].map((w) => range(29, (i) => off(i + 1, wide(i + 1) * w))), { stroke: shade(look.bone, -0.42), width: 0.9, alpha: 0.8 });
    // where the world lands sharpest: a small pit in the retina
    g.ellipse([-R + 0.02, 0], 0.13, 0.6, { fill: mix(look.shadow, flesh, 0.42) });
    // the ring of muscle, and the threads that hold the lens
    const work = clamp(E.D / 12), eq = [E.xl - E.lensT * 0.42, E.lensHalf + 0.22];
    for (const s of [-1, 1]) {
      const m = through([[10.13, 5.23], [9.75, 5.33], [9.15, 6.05 - 0.5 * work], [8.35, 6.35 - 0.5 * work], [7.5, 7.35 - 0.2 * work], [6.95, 8.35], [6.6, 9.05]], 8), wallIn = range(16, (i) => polar(11.42, lerp(Math.atan2(9.05, 6.6), Math.atan2(5.23, 10.13) + 0.004, i / 15)));
      const threads = range(7, (i) => { const k = i / 6, a = [eq[0] + lerp(-0.75, 0.6, k), eq[1] - 0.16 - 0.3 * (2 * k - 1) ** 2], b = m[Math.round(lerp(34, 14, k))], c = P(a, b, 0.5); return cubic(a, add(P(a, c, 0.6), [0, 0.28 * work]), add(P(c, b, 0.4), [0, 0.34 * work]), b, 10).map(([x, y]) => [x, s * y]); });
      g.line(threads, { stroke: look.bone, width: 1, alpha: 0.75 });
      g.poly([...m, ...wallIn].map(([x, y]) => [x, s * y]), { fill: shade(flesh, -0.22), stroke: look.edge, width: 1 }).line(range(5, (i) => { const p = m[14 + i * 5], q = polar(11.2, Math.atan2(p[1], p[0]) + 0.02); return [P(p, q, 0.12), P(p, q, 0.62)].map(([x, y]) => [x, s * y]); }), { stroke: shade(flesh, 0.25), width: 0.9, alpha: 0.55 });
    }
    // the lens, soft and layered
    const lf = loc(E.lensFront, 30, E.lensHalf), lb = loc(E.lensBack, 30, E.lensHalf), cap = (p, q, s) => cubic(p, [lerp(p[0], q[0], 0.12), p[1] + 0.34 * s], [lerp(p[0], q[0], 0.88), q[1] + 0.34 * s], q, 8), up = lf[0][1] < 0 ? 0 : 30, L = [...(up ? [...lf].reverse() : lf), ...cap(lf[30 - up], lb.reduce((m, p) => (Math.abs(p[1] - lf[30 - up][1]) < Math.abs(m[1] - lf[30 - up][1]) ? p : m)), 1), ...(lb[0][1] > 0 ? lb : [...lb].reverse()), ...cap(lf[up], lb.reduce((m, p) => (Math.abs(p[1] - lf[up][1]) < Math.abs(m[1] - lf[up][1]) ? p : m)), -1).reverse()], c = [E.lensX, 0];
    g.poly(L, { fill: g.radial(c, 5, [[0, alpha(look.glass, 0.5)], [0.5, alpha(look.glass, 0.34)], [1, alpha(look.glass, 0.52)]]), stroke: mix(look.glass, look.ink, 0.5), width: 1.4 });
    for (const q of [0.45, 0.72]) g.with({ at: c, scale: q }, () => g.poly(L.map((p) => sub(p, c)), { stroke: look.ink, width: 0.8, alpha: 0.26 }));
    // the clear window at the front
    const cor = [...front, ...[...inner].reverse()]; g.poly(cor, { fill: alpha(look.glass, 0.4), stroke: mix(look.glass, look.ink, 0.45), width: 1.3 });
    g.line(front.slice(9, 18).map(([x, y]) => [x - 0.27, Math.abs(y) * (Math.cos(E.dir) < 0 ? 1 : -1)]), { stroke: look.ink, thick: 0.2, alpha: 0.75 });
  });
  return g;
}

/** How strongly each kind of cone answers a wavelength, 0-1 (Govardovskii's curve for cone pigments). kind: "L", "M", "S" or "rod". */
const PEAK = { L: 560, M: 530, S: 420, rod: 498 }, SHOWN = { L: 632, M: 534, S: 458 };
export function coneCatch(kind, nm) { const p = PEAK[kind], x = p / nm, a = 0.8795 + 0.0459 * Math.exp(-((p - 300) ** 2) / 11940); return 1 / (Math.exp(69.7 * (a - x)) + Math.exp(28 * (0.922 - x)) + Math.exp(-14.9 * (1.104 - x)) + 0.674); }
/** The color a cone is painted: L red, M green, S blue. */
export const coneColor = (look, kind) => (kind === "rod" ? mix(look.silver, look.iron, 0.4) : wavelength(SHOWN[kind]));
/** One light-catching cell. Light comes in at the foot (at) and is caught at the far tip. rot: the way the light goes. len: its length.
 *  kind: "L", "M", "S" or "rod". fire 0-1: how strongly it is answering. tired 0-1: how far its pigment has bleached. */
export function cone(g, look, { at = [0, 0], rot = Math.PI, len: size = 150, kind = "L", fire = 0, tired = 0, alpha: a = 1 } = {}) {
  const c = coneColor(look, kind), pig = mix(c, look.bone, tired * 0.78), flesh = mix(look.bone, look.glass, 0.4), rod = kind === "rod", body = (pts) => through(pts, 5);
  g.with({ at, rot, scale: size / 150, alpha: a }, () => {
    if (fire > 0) g.glow([136, 0], 46, c, 0.75 * fire).glow([6, 0], 30, c, 0.5 * fire);
    turned(g, look, body([[0, 8.5], [3, 9.5], [8, 8], [15, 3], [24, 2.3], [40, 2.3], [50, 6], [58, 9.6], [67, 10.4], [76, 8.4], [84, 5.4], [92, rod ? 5 : 7.6], [102, rod ? 5.4 : 9], [112, rod ? 5 : 7.8], [119, 4]]), mix(flesh, c, 0.16 + 0.3 * fire), { rot });
    g.ellipse([66, 0], 8, 6.6, { fill: mix(look.iron, c, 0.25), stroke: look.edge, width: 0.9 }).circle([63.5, -1.6], 1.9, { fill: shade(mix(look.iron, c, 0.25), -0.35) });
    g.line(range(4, (i) => [[95 + i * 5.4, -3 - (i % 2)], [98 + i * 5.4, 3 + (i % 2)]]), { stroke: shade(flesh, -0.45), width: 1.1, alpha: 0.7 });
    turned(g, look, [[118.5, 2], [124.5, 2]], flesh, { rot });
    const tip = rod ? [[124, 4.4], [125, 5], [160, 5], [163, 4.3], [165, 2.9], [166, 0.6]] : [[124, 6.8], [125, 7.6], [128, 7.5], [143, 4.6], [146.5, 3.6], [149, 2.1], [150, 0.5]], r = (x) => { for (let i = 1; i < tip.length; i++) if (x <= tip[i][0]) return lerp(tip[i - 1][1], tip[i][1], (x - tip[i - 1][0]) / (tip[i][0] - tip[i - 1][0])); return 0; };
    turned(g, look, tip, mix(pig, look.ink, 0.25 * fire), { rot, gloss: 0.3 }); g.line(range(rod ? 19 : 11, (i) => { const x = 126 + i * 2; return [[x, -r(x)], [x, r(x)]]; }), { stroke: shade(pig, -0.5), width: 0.8, alpha: 0.6, cap: "butt" });
  });
  return g;
}
