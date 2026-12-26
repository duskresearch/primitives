// For the Equal-area projections page: the globe's skin on its way to being a tube, the solid discs that lie on it, and the glass tube around it.
import { P, TAU, clamp, lerp, mod, phase, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { drawEarth, reach } from "./parts.mjs";

export const R = 200, SIZE = 9, THICK = 0.032, RED = [-40, 60]; // disc radius in degrees, disc thickness in globe radii, where the red one lies
export const wrap = (d) => mod(d + 180, 360) - 180;
export const hull = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); }; return [...half(p), ...half([...p].reverse())]; };

/** Where a point goes: u, the angle from the middle of the paper, a height and a distance from the axis, all in globe radii. */
export const stand = (s) => { const T = rad(s.tilt), ct = Math.cos(T), st = Math.sin(T), c = Math.max(1e-4, s.curl), kx = Math.cos(rad(s.std)); return (u, y, far) => { const a = c * (u - rad(s.lon) * s.curl), x = (far * Math.sin(a) * kx) / c, z = (far * Math.cos(a)) / c - (1 / c - 1), h = y / kx; return [R * x, -R * (h * ct - z * st), h * st + z * ct]; }; };
/** Puts a place on the skin, or h globe radii above it, when the skin is pushed out by k: 0 is the globe, 1 is the tube. */
export const lay = (s, k = s.push) => { const at = stand(s), c = Math.max(1e-4, s.curl); return (l, f, h = 0) => { const F = rad(f), up = Math.sin(F) * (1 - k), out = Math.cos(F), n = Math.hypot(up, out) || 1; return at(rad(l), Math.sin(F) + (h * up) / n, lerp(out, 1, k) + (h * c * out) / n); }; };
/** The skin, in the shape drawEarth understands. only: "front" paints one side. half: only the longitudes 0 to 180. */
export function skin(s, { half, only }) {
  const at = stand(s), relOf = (k) => wrap(k * 30 - 165), goreOf = (l) => mod(Math.floor((wrap(l) + 180) / 30), 12), far = (f) => lerp(Math.cos(rad(f)), 1, s.push);
  const solid = ([l, f], k = goreOf(l)) => at(rad(relOf(k) + wrap(l - (k * 30 - 165))), Math.sin(rad(f)), far(f));
  const front = (q, k = goreOf(q[0])) => { const a = solid(q, k), b = solid([q[0] + 0.01, q[1]], k), e = solid([q[0], q[1] + 0.01], k); return (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) < 0; };
  const middle = ([l, f]) => mod(l, 15) === 7.5 && mod(f, 15) === 7.5; // drawEarth asks about the middle of each tile first
  const p = (q, k) => (middle(q) && ((half && wrap(q[0]) < 0) || (only && front(q, k) !== (only === "front"))) ? [1e7, 1e7] : solid(q, k));
  return { at: [0, 0], r: R, lon: 0, lat: 0, peel: 0.5, stretch: 0, whole: true, p, solid, front, relOf, goreOf, runs: () => [] };
}

const loops = new Map(), loop = (c, r) => { const key = c + "," + r; if (!loops.has(key)) loops.set(key, range(40, (i) => { const q = reach(c, i * 9, r); return [c[0] + wrap(q[0] - c[0]), q[1]]; })); return loops.get(key); };
/** The face of a disc, with the light on it and a line pressed into it. */
function lid(g, look, rim, line, color) {
  const [xs, ys] = [0, 1].map((i) => rim.map((p) => p[i])), a = [Math.min(...xs), Math.min(...ys)], b = [Math.max(...xs), Math.max(...ys)];
  g.poly(rim, { fill: g.linear(a, b, [[0, shade(color, 0.34)], [0.45, color], [1, shade(color, -0.16)]]), stroke: look.edge, width: 1 });
  if (line) g.poly(line.map(([x, y]) => [x + g.px, y + g.px]), { stroke: shade(color, 0.6), width: 1, alpha: 0.8 }).poly(line, { stroke: shade(color, -0.42), width: 1 });
}
/** A solid disc from its lower rim, its upper rim, the swell of its face and the line pressed into it. */
function slab(g, look, { low, top, dome, line, face }, color) {
  g.poly(hull([...low, ...top, ...dome]), { fill: shade(color, -0.28), stroke: look.edge, width: 1.7 });
  if (face > 0.03) lid(g, look, face > 0.6 ? top : hull([...top, ...dome]), face > 0.14 && line, color);
}
/** How squarely a disc at c faces you: 1 straight on, 0 edge on, below 0 turned away. */
export const faces = (put, c) => (put(c[0], c[1], 0.1)[2] - put(c[0], c[1], 0)[2]) * 10;
/** A disc lying on the skin at c. up: how far it still has to fall, in globe radii, straight down to the ground there. */
export function disc(g, look, put, c, color, up = 0) {
  const on = loop(c, SIZE), face = faces(put, c), o = put(...c, 0), n = put(...c, up), go = (q, h) => { const p = put(...q, h); return [p[0] + n[0] - o[0], p[1] + n[1] - o[1]]; }, swell = face > 0.6 ? [] : face > 0.35 ? [0.5] : [0.25, 0.5, 0.75];
  if (face > 0.2 && up < 0.5) g.poly(on.map((q) => { const [x, y] = put(...q, 0); return [x + 4 + up * 60, y + 6 + up * 90]; }), { fill: look.shadow, alpha: 0.27 * Math.min(1, face * 1.6 - 0.3) });
  slab(g, look, { low: on.map((q) => go(q, 0)), top: on.map((q) => go(q, THICK)), face, dome: [...swell.flatMap((k) => loop(c, SIZE * k).map((q) => go(q, THICK))), go(c, THICK)], line: loop(c, SIZE * 0.78).map((q) => go(q, THICK)) }, color);
}
/** The same disc once it is bent around a tube, built wall by wall so it keeps its curve from every side. wide: 1 is all of it, 0 is a slice through its middle. */
export function bent(g, look, put, c, color, wide = 1) {
  const ring = (r, h) => loop(c, r).map(([l, f]) => put(c[0] + (l - c[0]) * Math.max(0.02, wide), f, h)), low = ring(SIZE, 0), top = ring(SIZE, THICK), near = faces(put, c) > 0, all = [near ? low : top, ...low.map((p, i) => { const j = (i + 1) % low.length; return [p, low[j], top[j], top[i]]; }), near ? top : low], side = shade(color, -0.28);
  for (const q of all) g.poly(q, { stroke: look.edge, width: 3.2 }); for (const q of all) g.poly(q, { fill: side, stroke: side, width: 0.7 });
  if (near && faces(put, c) > 0.03 && wide > 0.1) lid(g, look, top, ring(SIZE * 0.78, THICK), color);
}
/** A full-size disc stood upright outside the glass, one end level with the red one's. up: how far above its place it still is. With marks across to the red one. */
export function upright(g, look, s, up) {
  const at = stand(s), u = rad(RED[0]), y0 = Math.sin(rad(51)), y1 = Math.sin(rad(69)), r = Math.sin(rad(SIZE)), F = 1.12, put = (x, y, d) => at(u + Math.atan2(x, d), y + up, Math.hypot(d, x)), ring = (k, d) => range(40, (i) => put(-r * s.top + r * k * Math.cos((i / 40) * TAU), y0 + r + r * k * Math.sin((i / 40) * TAU), d)), face = put(0, 0, F + 1)[2] - put(0, 0, F)[2];
  slab(g, look, { low: ring(1, F), top: ring(1, F + THICK), dome: [], line: ring(0.78, F + THICK), face }, look.straw);
  if (up > 0.002) return; const mark = (a, b) => g.line([a, b], { stroke: look.edge, width: 1.3, dash: [5, 4], cap: "butt" });
  if (s.side > 0.97) for (const y of [y0, y1]) mark(at(u, y, 1), at(u, y, F + THICK)); if (s.top > 0.97) for (const x of [-2 * r, 0]) mark(put(x, 0, F + THICK), put(x, 0, Math.sqrt(1 - x * x)));
}
/** Seen from above: the slice from the axis past the edges of the red disc to the tube, with two equal steps along its middle. k: how far it has opened. */
export function wedge(g, look, s, k) {
  const at = stand(s), u = rad(RED[0]), w = Math.asin(Math.sin(rad(SIZE)) / Math.cos(rad(RED[1]))), y = 1.02, step = (a, b, c) => g.line([at(u, y, a * k), at(u, y, b * k)], { stroke: look.edge, thick: 7, cap: "butt" }).line([at(u, y, a * k + 0.006), at(u, y, b * k - 0.006)], { stroke: c, thick: 4.6, cap: "butt" });
  g.poly([at(0, y, 0), ...range(25, (i) => at(u + lerp(-w, w, i / 24), y, k))], { fill: shade(look.paper, 0.2), stroke: look.edge, width: 1.3 }); step(0, 0.5, look.slate); step(0.5, 1, look.brass);
}
/** A glass tube that fits around the globe. lift: how far it is raised, in globe radii. near: the wall on your side. */
export function glass(g, look, s, lift, near) {
  const T = rad(s.tilt), y = 1.14, IN = 1.036, OUT = 1.084, q = Math.PI / 2, white = shade(look.paper, 0.7), ring = (h, far, a, b) => range(91, (i) => { const u = lerp(a, b, i / 90); return [R * far * Math.sin(u), -R * ((h + lift) * Math.cos(T) - far * Math.cos(u) * Math.sin(T))]; }), [a, b] = near ? [-q, q] : [q, 3 * q];
  const lip = (h, k) => g.poly([...ring(h, OUT, a, b), ...ring(h, IN, b, a)], { fill: alpha(white, 0.72 * k) }).line(ring(h, OUT, a, b), { stroke: look.edge, width: 1.7, alpha: k }).line(ring(h, IN, a, b), { stroke: look.edge, width: 1, alpha: k * 0.8 });
  lip(-y, near ? 0.9 : 0.4);
  g.poly([...ring(y, OUT, a, b), ...ring(-y, OUT, b, a)], { fill: near ? g.linear([-R * OUT, 0], [R * OUT, 0], [[0, alpha(white, 0.5)], [0.022, alpha(white, 0.44)], [0.024, alpha(white, 0.06)], [0.09, alpha(white, 0.1)], [0.1, alpha(white, 0.42)], [0.15, alpha(white, 0.34)], [0.16, alpha(white, 0.05)], [0.8, alpha(white, 0.03)], [0.9, alpha(white, 0.2)], [0.975, alpha(white, 0.08)], [0.978, alpha(white, 0.44)], [1, alpha(white, 0.5)]]) : alpha(white, 0.16) });
  if (near && Math.cos(T) > 0.02) for (const x of [-1, 1]) for (const [f, w, k] of [[OUT, 1.7, 1], [IN, 0.9, 0.6]]) g.line([[x * R * f, -R * (y + lift) * Math.cos(T)], [x * R * f, R * (y - lift) * Math.cos(T)]], { stroke: look.edge, width: w, alpha: k });
  lip(y, 1);
}
/** The brass axis, above and below the globe. out: how far it has been drawn, in globe radii. */
export function rod(g, look, s, sd, out = 0) {
  const at = stand({ ...s, curl: 1, std: 0 }), a = at(0, sd * (0.99 + out), 0), b = at(0, sd * (1.24 + out), 0), up = P(a, b, 1), knob = (p, r) => g.circle(p, r, { fill: g.radial(p, r, [[0, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.35)]], [p[0] - r * 0.3, p[1] - r * 0.4]), stroke: look.edge, width: 1.3 });
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 2) return knob(a, 7.4);
  g.line([a, b], { stroke: look.edge, thick: 9.4, cap: "butt" }).line([a, b], { stroke: look.brass, thick: 7, cap: "butt" }).line([[a[0] - 1.6, a[1]], [b[0] - 1.6, b[1]]], { stroke: shade(look.brass, 0.5), thick: 1.4, cap: "butt" }); return knob(up, 7.4);
}
/** Light on the skin. ball and tube, 0 to 1: how much it is still shaped like each. w: half its width on the page. */
export function shine(g, look, body, ball, tube, w = R) {
  const lit = shade(look.paper, 0.55), dark = (v) => alpha(look.shadow, v * tube), far = Math.min(w, 3.2 * R);
  if (ball > 0) g.with({ clip: body }, () => g.circle([0, 0], R * 1.5, { fill: g.radial([0, 0], R * 1.02, [[0, alpha(lit, 0.3 * ball)], [0.55, alpha(look.shadow, 0)], [0.86, alpha(look.shadow, 0.26 * ball)], [1, alpha(look.shadow, 0.46 * ball)]], [-R * 0.4, -R * 0.45]) }));
  g.poly(body, { fill: g.linear([-far, 0], [far, 0], [[0, dark(0.34)], [0.16, dark(0.08)], [0.3, alpha(lit, 0.22 * tube)], [0.46, dark(0)], [0.78, dark(0.2)], [1, dark(0.52)]]) });
}
/** The whole globe on its way to being a tube: every ring of latitude grows until it is as wide as the equator. */
export function swelling(g, look, s, all) {
  const k = s.push, at = stand(s), ring = (f) => range(48, (i) => at((i / 48) * TAU, Math.sin(rad(f)), lerp(Math.cos(rad(f)), 1, k))), body = hull(range(37, (i) => ring(i * 5 - 90)).flat()), mouth = ring(90), put = lay(s), inner = shade(mix(look.paper, look.straw, 0.3), -0.12);
  rod(g, look, s, -1, k * 2.4); for (const [c, color] of all) if (faces(put, c) <= 0) disc(g, look, put, c, color);
  g.with({ clip: body }, () => drawEarth(g, look, skin(s, { only: "front" }), { shadow: 0, grid: 1.3 })); shine(g, look, body, 1 - k, k); g.poly(body, { stroke: look.edge, width: 1.7 });
  if (k > 0.02) g.poly(mouth, { fill: g.linear([-R * k, 0], [R * k, 0], [[0, shade(inner, 0.2)], [0.35, inner], [1, shade(inner, -0.26)]]), stroke: look.edge, width: 1.3 });
  for (const [c, color] of all) if (faces(put, c) > 0) disc(g, look, put, c, color); if (k < 0.98) rod(g, look, s, 1, phase(k, 0, 0.7) * 2.6);
}
