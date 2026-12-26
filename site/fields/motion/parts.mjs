// Objects shared by the Motion drawings. 1 unit is 1 cm everywhere, as in free-fall.mjs, so sizes and speeds can be real.
// Two ways to draw. Things on a level track are drawn flat on: x is right, z is up, and depth goes a little up and to the right (`wall`).
// Solid things go in a space() with the same slight view from above: space(g, { ...FRONT, at: [x, y] }).
import { TAU, add, angle, clamp, dist, hash, lerp, mod, perp, rad, range, sub, through, turn, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space, turned } from "../../engine/solid.mjs";

/** The marble's radius. It is a big glass one, 3.5 cm across, and weighs about 56 g. */
export const R = 1.75;
export const G = 981; // gravity in cm per second per second
/** The camera for solid things that stand among beams and marbles: space(g, { ...FRONT, at }). */
export const FRONT = { yaw: 0, pitch: 14 };
const LEAN = [0.36, -0.24];
/** Page point of a spot x to the right, d deep (away from you) and z up, measured from the page point `at`. */
export const wall = (at) => (x, d = 0, z = 0) => [at[0] + x + LEAN[0] * d, at[1] + LEAN[1] * d - z];

// ---- The marble. Turning is a 3 by 3 matrix from the glass to the page (x right, y up, z toward you).
const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const about = { x: (a) => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]], y: (a) => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]], z: (a) => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]] };
export const REST = mul(about.x(-0.62), mul(about.y(0.5), about.z(0.35))); // how the marble lies before it moves
/** The marble after rolling to the right by `a` radians. Rolling without slipping is a = distance / R. */
export const rolled = (a, start = REST) => mul(about.z(-a), start);
// ribbons of color, from pole to pole: where, how wide, how far they wind, which color
const RIBBONS = [[0, 0.44, 2.5, 0], [0.56, 0.09, 2.5, 1], [-0.6, 0.13, 2.4, 2], [2.05, 0.2, 2.7, 2], [2.42, 0.1, 2.7, 0], [3.3, 0.07, 2.4, 0], [4.05, 0.34, 2.6, 1], [4.62, 0.14, 2.6, 0], [5.0, 0.05, 2.5, 1]];
const paths = (n) => RIBBONS.map(([lon, half, wind, c]) => ({ c, pts: range(n + 1, (i) => { const u = i / n, co = 0.05 + u * 3.04, l = lon + wind * (u - 0.5) + 0.12 * Math.sin(u * 8 + lon), e = half * (1 + 0.32 * Math.sin(u * 6.5 + lon * 3)); return [-e, e].map((k) => [Math.sin(co) * Math.cos(l + k), Math.sin(co) * Math.sin(l + k), Math.cos(co)]); }) }));
const FINE = paths(34), ROUGH = paths(14);
function ribbon(pts, M, [x, y], r) {
  const q = pts.map((e) => e.map((p) => { const X = M[0][0] * p[0] + M[0][1] * p[1] + M[0][2] * p[2], Y = M[1][0] * p[0] + M[1][1] * p[1] + M[1][2] * p[2], Z = M[2][0] * p[0] + M[2][1] * p[1] + M[2][2] * p[2], k = Z < 0 ? (r * 1.3) / (Math.hypot(X, Y) || 1) : r; return [x + X * k, y - Y * k, Z]; })), out = [];
  for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i]; if (a[0][2] > 0 || a[1][2] > 0 || b[0][2] > 0 || b[1][2] > 0) out.push([a[0], a[1], b[1], b[0]]); }
  return out;
}
/** A glass marble. at: its center, r, turn: a matrix from rolled(), color: its glass (the hero is always look.marble), alpha. */
export function marble(g, look, { at, r = R, turn: M = REST, color = look.marble, alpha: a = 1 }) {
  const size = r / g.px, dark = mix(shade(color, -0.66), look.edge, 0.4), rim = range(56, (i) => [at[0] + r * Math.cos((i / 56) * TAU), at[1] + r * Math.sin((i / 56) * TAU)]), inks = [look.cream, shade(color, -0.42), mix(color, look.brass, 0.72)], [x, y] = at;
  return g.with({ alpha: a }, () => {
    g.circle(at, r, { fill: color });
    if (size > 5) g.with({ clip: rim }, () => { for (const { c, pts } of size > 26 ? FINE : ROUGH) { const rings = ribbon(pts, M, at, r); if (rings.length) g.poly(rings, { fill: inks[c], alpha: c ? 0.85 : 0.94 }); } });
    // round: light from the upper left, darker toward the far edge, light gathered by the glass at the bottom right
    g.circle(at, r, { fill: g.radial(at, r * 1.02, [[0, alpha(look.glint, 0.3)], [0.45, alpha(look.glint, 0)], [1, alpha(look.glint, 0)]], [x - r * 0.36, y - r * 0.42]) });
    g.circle(at, r, { fill: g.radial(at, r * 1.01, [[0, alpha(dark, 0)], [0.55, alpha(dark, 0.02)], [0.84, alpha(dark, 0.26)], [1, alpha(dark, 0.62)]], [x - r * 0.3, y - r * 0.34]) });
    if (size > 9) g.with({ clip: range(48, (i) => [x + r * 0.95 * Math.cos((i / 48) * TAU), y + r * 0.95 * Math.sin((i / 48) * TAU)]) }, () => { const c = [x + r * 0.46, y + r * 0.56]; g.circle(c, r * 0.62, { fill: g.radial(c, r * 0.62, [[0, alpha(mix(color, look.glint, 0.72), 0.62)], [0.5, alpha(mix(color, look.glint, 0.6), 0.2)], [1, alpha(look.glint, 0)]]) }); });
    // the window, reflected
    if (size > 9) { const on = (u, v) => { const p = rad(u), t = rad(v); return [x + r * Math.sin(p) * Math.cos(t), y - r * Math.sin(t)]; }, pane = (u0, u1, v0, v1) => [...range(7, (i) => on(lerp(u0, u1, i / 6), v1)), ...range(7, (i) => on(lerp(u1, u0, i / 6), v0))]; g.poly([pane(-56, -39, 27, 41), pane(-36.5, -19, 27, 41), pane(-61, -43, 43.5, 57), pane(-40, -21, 43.5, 57)], { fill: look.glint, alpha: 0.9 }); }
    g.circle(at, r, { stroke: look.edge, width: size > 40 ? 1.5 : 1.1 });
  });
}
/** Where a flash of light caught the marble: a pale print of it. o: { r, turn, alpha, color, lit (0 to 1 brightens it) } */
export function print(g, look, at, { r = R, turn: M, alpha: a = 1, color = look.marble, lit = 0 } = {}) {
  if (a < 0.01) return g;
  return g.with({ alpha: a }, () => { g.circle(at, r, { fill: mix(mix(color, look.cream, 0.46), color, lit) }); if (M && r / g.px > 7) g.with({ clip: range(32, (i) => [at[0] + r * Math.cos((i / 32) * TAU), at[1] + r * Math.sin((i / 32) * TAU)]) }, () => { for (const k of [0, 6, 7]) { const q = ribbon(ROUGH[k].pts, M, at, r); if (q.length) g.poly(q, { fill: k === 6 ? shade(color, -0.12) : look.cream, alpha: k === 6 ? 0.42 : 0.8 }); } }); g.circle(at, r, { stroke: shade(color, -0.42), width: 0.9, alpha: 0.75 }); });
}
/** Prints at equal times, oldest first: the gap between two is the speed. spots: [{ at, turn }]. The oldest fade to `from`. */
export const trail = (g, look, spots, { r = R, alpha: a = 1, from = 0.25, color, lit } = {}) => { spots.forEach((s, i) => print(g, look, s.at, { r, turn: s.turn, color: color ?? look.marble, alpha: a * (s.a ?? 1) * lerp(from, 1, spots.length < 2 ? 1 : i / (spots.length - 1)), lit: lit?.(i) ?? 0 })); return g; };
/** A polished steel ball. It reflects the sky above and a dark line where the floor begins. */
export function ball(g, look, { at, r = R, color = look.steel, alpha: a = 1 }) {
  const [x, y] = at, arcs = (dy, s, k) => range(25, (i) => { const t = lerp(-1, 1, i / 24) * k; return [x + r * Math.sin(t * 1.5), y + r * (dy + s * Math.cos(t * 1.5))]; });
  return g.with({ alpha: a }, () => {
    g.circle(at, r, { fill: g.linear([x, y - r], [x, y + r], [[0, shade(color, 0.05)], [0.3, shade(color, 0.72)], [0.52, shade(color, 0.36)], [1, shade(color, -0.12)]]) });
    if (r / g.px > 6) g.with({ clip: range(48, (i) => [x + r * Math.cos((i / 48) * TAU), y + r * Math.sin((i / 48) * TAU)]) }, () => { g.poly([...arcs(-0.02, 0.26, 1), ...arcs(0.12, 0.5, 1).reverse()], { fill: shade(color, -0.66), alpha: 0.8 }).poly([...arcs(0.14, 0.52, 1), ...arcs(0.5, 0.5, 1).reverse()], { fill: shade(color, 0.2), alpha: 0.5 }); g.circle(at, r, { fill: g.radial(at, r, [[0, alpha(look.edge, 0)], [0.72, alpha(look.edge, 0.04)], [1, alpha(look.edge, 0.55)]]) }); });
    g.ellipse([x - r * 0.34, y - r * 0.5], r * 0.26, r * 0.15, { fill: look.glint, alpha: 0.95 }, -0.6).circle(at, r, { stroke: look.edge, width: 1.1 });
  });
}

// ---- Wood
/** Flat shadow on the wall behind, for things that hang on it. shapes: outlines in page units. */
export function cast(g, look, shapes, { off = [2.2, 3], strength = 0.17 } = {}) {
  const same = shapes.map((r) => { let s = 0; for (let k = 0; k < r.length; k++) { const a = r[k], b = r[(k + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return (s > 0 ? r : [...r].reverse()).map((q) => add(q, off)); });
  return g.poly(same, { fill: look.shadow, alpha: strength });
}
/** Wood grain between two lines: L long, H tall, bending around a few knots. Only what is in view is drawn. */
function grain(g, look, L, H, x0, x1, seed, tone) {
  const n = Math.max(4, Math.round(H * 2.2)), a = Math.max(0, x0), b = Math.min(L, x1); if (b <= a) return;
  const step = Math.max(0.35, (b - a) / 150), knots = range(Math.ceil(L / 34) + 1, (k) => [k * 34 + hash(k, seed) * 26 - 6, H * (0.25 + 0.5 * hash(k, seed + 1)), 0.5 + hash(k, seed + 2) * 0.5]);
  const lines = range(n, (i) => { const v = ((i + 0.5) / n) * H, w = hash(i, seed + 7); return range(Math.floor((b - a) / step) + 2, (j) => { const x = Math.min(b, a + j * step); let y = v + 0.16 * wobble(x * 0.09 + i * 0.4, seed) + 0.05 * wobble(x * 0.4 + w * 40, seed + 3); for (const [kx, ky, kr] of knots) { const d = y - ky, near = Math.exp(-(((x - kx) / (4.2 * kr)) ** 2)) * Math.exp(-Math.abs(d) / 1.1); y += (d < 0 ? -1 : 1) * near * kr * 0.72; } return [x, clamp(y, 0.06, H - 0.06)]; }); });
  g.line(lines.filter((_, i) => i % 3), { stroke: tone, width: 0.8, alpha: 0.4 }).line(lines.filter((_, i) => !(i % 3)), { stroke: tone, width: 1.3, alpha: 0.5 });
  for (const [kx, ky, kr] of knots) if (kx > a + 1 && kx < b - 1) for (const k of [1, 0.62, 0.3]) g.ellipse([kx, ky], kr * 1.15 * k, kr * 0.5 * k, { fill: k < 0.5 ? tone : undefined, stroke: tone, width: 0.9, alpha: 0.62 });
}
/** A straight timber for things to roll on, level or sloping. from, to: the line the marble touches, along the middle of its top.
 *  thick, deep: its size. scale: true cuts centimeters into the front edge, starting `zero` cm along, each mark right under the point it measures. pins: brass screws, in cm along. */
export function beam(g, look, { from, to, thick = 4, deep = 6.5, seed = 1, scale = false, zero = 0, pins = [], color = look.wood, alpha: a = 1 }) {
  const L = dist(from, to), th = angle(from, to), e = turn([LEAN[0] * deep, LEAN[1] * deep], -th), f = [-e[0] / 2, -e[1] / 2], v = g.env.view, c = [[v[0], v[1]], [v[2], v[1]], [v[2], v[3]], [v[0], v[3]]].map((q) => turn(sub(q, from), -th)[0]), x0 = Math.min(...c) - 3, x1 = Math.max(...c) + 3;
  return g.with({ at: from, rot: th, alpha: a }, () => g.with({ at: f }, () => {
    const ink = { stroke: look.edge, width: 1.3 }, tone = shade(color, -0.42);
    g.poly([[0, 0], [L, 0], add([L, 0], e), e], { fill: shade(color, 0.42) });
    g.line([0.22, 0.36, 0.66, 0.8].map((k) => [[e[0] * k, e[1] * k], [L + e[0] * k, e[1] * k]]), { stroke: shade(color, -0.1), width: 0.8, alpha: 0.55 });
    g.poly([add([0, 0], e, 0.45), add([L, 0], e, 0.45), add([L, 0], e, 0.58), add([0, 0], e, 0.58)], { fill: shade(color, -0.16) }).line([add([0, 0], e, 0.45), add([L, 0], e, 0.45)], { stroke: shade(color, 0.7), width: 1 });
    const end = [[L, 0], add([L, 0], e), add([L, thick], e), [L, thick]];
    g.poly(end, { fill: shade(color, -0.2) }).with({ clip: end }, () => { for (let i = 1; i < 11; i++) g.ellipse([L + e[0] * 0.7, thick * 1.25 + e[1] * 0.4], i * 0.34 * (1 + 0.08 * hash(i, seed)), i * 0.52, { stroke: tone, width: i % 3 ? 0.7 : 1.2, alpha: 0.7 }); }).poly(end, ink);
    g.poly([[0, 0], [L, 0], [L, thick], [0, thick]], { fill: g.linear([0, 0], [0, thick], [[0, shade(color, 0.16)], [0.5, color], [1, shade(color, -0.14)]]) });
    grain(g, look, L, thick, x0, x1, seed, tone);
    g.line([[0.2, 0.13], [L - 0.1, 0.13]], { stroke: shade(color, 0.75), width: 1.6, alpha: 0.8 }).line([[0.2, thick - 0.12], [L - 0.1, thick - 0.12]], { stroke: shade(color, -0.5), width: 1.4, alpha: 0.5 });
    if (scale) g.with({ at: [e[0] / 2, 0] }, () => { const i0 = Math.max(0, zero, Math.ceil(x0)), i1 = Math.min(Math.floor(L), Math.floor(x1)), at = (m) => range(i1 - i0 + 1, (i) => i + i0).filter((i) => i + e[0] / 2 < L && m(mod(i - zero, 10))); const cut = (list, h, w) => { g.line(list.map((i) => [[i, 0.02], [i, h]]), { stroke: shade(color, 0.62), width: w, alpha: 0.7, cap: "butt" }); g.with({ at: [-1.1 * g.px, 0] }, () => g.line(list.map((i) => [[i, 0.02], [i, h]]), { stroke: look.edge, width: w, cap: "butt" })); }; cut(at((m) => m % 5), 0.42, 1); cut(at((m) => m % 5 === 0), 0.78, 1.5); for (const i of at((m) => m % 5 === 0)) if (i > 0.6 && i < L - 0.6 - e[0] / 2) g.type(String(Math.abs(i - zero)), [i, 1.52], 1.08, { fill: look.edge }); });
    for (const p of pins) screw(g, look, [p, thick * 0.56], Math.min(0.62, thick * 0.17), hash(Math.round(p), 5) * 3);
    g.line([[[0, 0], [L, 0], [L, thick], [0, thick], [0, 0]], [[0, 0], e, add([L, 0], e), [L, 0]]], ink);
  }));
}
/** The outline of a beam, for cast(). */
export const beamShape = ({ from, to, thick = 4, deep = 6.5 }) => { const e = [LEAN[0] * deep * 0.5, LEAN[1] * deep * 0.5], d = perp(unit(sub(to, from))).map((v) => v * thick); return [sub(from, e), add(from, e), add(to, e), add(add(to, e), d), add(sub(to, e), d), add(sub(from, e), d)]; };
/** A slotted screw head. at: its center, r: its radius, rot: which way the slot lies, in radians. */
export const screw = (g, look, at, r = 0.6, rot = 0.6, color = look.brass) => { const d = [Math.cos(rot) * r * 0.72, Math.sin(rot) * r * 0.72]; return g.circle(at, r, { fill: g.linear([at[0] - r, at[1] - r], [at[0] + r, at[1] + r], [[0, shade(color, 0.5)], [1, shade(color, -0.25)]]), stroke: look.edge, width: 1 }).line([sub(at, d), add(at, d)], { stroke: shade(color, -0.65), thick: r * 0.3 }); };
/** A bent wooden track along any curve. points: the line the marble touches, from left to right, at least 40 of them on a bend. */
export function track(g, look, { points: pts, thick = 1.8, deep = 5, color = look.wood, alpha: a = 1 }) {
  const e = [LEAN[0] * deep * 0.5, LEAN[1] * deep * 0.5], n = pts.length, nor = pts.map((_, i) => perp(unit(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])))), F = pts.map((p) => sub(p, e)), B = pts.map((p) => add(p, e)), low = (k) => F.map((p, i) => add(p, nor[i], thick * k)), under = low(1);
  return g.with({ alpha: a }, () => {
    // the top, where it faces you, then the far end, then the laminated front edge
    for (let i = 1; i < n; i++) { const d = sub(pts[i], pts[i - 1]); if (d[0] * e[1] - d[1] * e[0] < 0) { const s = unit(d), c = shade(color, lerp(0.42, 0.02, clamp(s[1] * 0.5 + 0.35 * Math.abs(s[1])))); g.poly([F[i - 1], F[i], B[i], B[i - 1]], { fill: c, stroke: c, width: 0.8 }); } }
    g.line([0.42, 0.56].map((k) => F.map((p, i) => add(p, sub(B[i], p), k))), { stroke: shade(color, -0.25), width: 1, alpha: 0.7 }).line(B, { stroke: look.edge, width: 1.2 }).line([F[0], B[0]], { stroke: look.edge, width: 1.2 });
    const z = add(under[n - 1], e, 2); g.poly([F[n - 1], B[n - 1], z, under[n - 1]], { fill: shade(color, -0.24), stroke: look.edge, width: 1.2 });
    g.poly([...F, ...[...under].reverse()], { fill: color });
    for (let k = 0; k < 5; k += 2) g.poly([...low(k / 5), ...low((k + 1) / 5).reverse()], { fill: shade(color, -0.17) });
    g.line([1, 2, 3, 4].map((k) => low(k / 5)), { stroke: shade(color, -0.5), width: 0.8, alpha: 0.8 }).poly([...F, ...[...under].reverse()], { stroke: look.edge, width: 1.3 });
  });
}
/** The oak floor of free fall. y: the page height where things stand, thick: the board you see from the front. */
export function floor(g, look, { y = 0, thick = 9 } = {}) {
  const [x0, , x1] = g.env.view, w = x1 - x0 + 4, back = y - 7;
  g.rect(x0 - 2, back, w, 16, { fill: g.linear([0, back], [0, y + 9], [[0, shade(look.wood, -0.1)], [1, shade(look.wood, 0.16)]]) }).line([-3.6, 0.4, 4.9].map((d) => [[x0 - 2, y + d], [x1 + 2, y + d]]), { stroke: shade(look.wood, -0.5), width: 1 });
  g.line(range(Math.min(90, w / 3), (i) => { const x = (Math.floor(x0 / 20) + hash(i, 4) * Math.ceil(w / 20 + 1)) * 20, q = back + 0.6 + hash(i, 5) * 15, l = 5 + hash(i, 6) * 16; return [[x, q], [x + l, q + 0.15]]; }), { stroke: shade(look.wood, -0.3), width: 0.7, alpha: 0.6 });
  return g.rect(x0 - 2, y + 9 + thick, w, thick, { fill: g.linear([0, y + 9 + thick], [0, y + 9 + 2 * thick], [[0, alpha(look.shadow, 0.4)], [1, alpha(look.shadow, 0)]]) }).rect(x0 - 2, y + 9, w, thick, { fill: g.linear([0, y + 9], [0, y + 9 + thick], [[0, shade(look.wood, -0.18)], [1, shade(look.wood, -0.36)]]), stroke: look.edge, width: 1.2 }).line([[x0 - 2, back], [x1 + 2, back]], { stroke: look.edge, width: 1.2 });
}
/** A wooden ruler, like the meter stick in free fall. at: its zero, on the edge with the marks. up: true stands it up, otherwise it lies to the right. */
export function ruler(g, look, { at, length = 100, up = true, wide = 6.4, every = 10, alpha: a = 1 }) {
  const c = mix(look.wood, look.cream, 0.35), n = Math.round(length);
  return g.with({ at, alpha: a }, () => {
    const p = up ? (u, v) => [-v, -u] : (u, v) => [u, v], box = [p(-1.5, 0), p(n + 1.5, 0), p(n + 1.5, wide), p(-1.5, wide)], s = [LEAN[0] * 1.6, LEAN[1] * 1.6];
    g.poly(up ? [box[0], box[1], add(box[1], s), add(box[0], s)] : [box[0], box[1], add(box[1], s), add(box[0], s)], { fill: shade(c, up ? -0.34 : 0.3), stroke: look.edge, width: 1.1 }).poly(up ? [box[1], box[2], add(box[2], s), add(box[1], s)] : [box[1], box[2], add(box[2], s), add(box[1], s)], { fill: shade(c, up ? 0.3 : -0.34), stroke: look.edge, width: 1.1 }).poly(box, { fill: c, stroke: look.edge, width: 1.2 });
    g.line(range(4, (i) => range(30, (j) => p(-1.5 + ((n + 3) * j) / 29, wide * (0.3 + i * 0.2) + 0.18 * wobble(j * 0.7 + i * 5, 3)))), { stroke: shade(c, -0.25), width: 0.8, alpha: 0.5 });
    g.line(range(n + 1, (i) => [p(i, 0), p(i, i % 10 ? (i % 5 ? 1 : 1.6) : 2.5)]), { stroke: look.edge, width: 0.9, cap: "butt" });
    for (let i = every; i <= n; i += every) g.type(String(i), up ? p(i, 4.1) : p(i, 4), 2.4, { fill: look.edge });
  });
}

// ---- Metal
/** A round bar between two page points. thick in cm. */
export function rod(g, look, a, b, thick = 0.7, color = look.steel) {
  const n = perp(unit(sub(b, a))), s = n[0] + n[1] < 0 ? 1 : -1, q = (k) => [add(a, n, s * k * thick), add(b, n, s * k * thick)];
  return g.line([a, b], { stroke: look.edge, thick: thick + 2.2 * g.px, cap: "round" }).line([a, b], { stroke: color, thick, cap: "round" }).line(q(-0.3), { stroke: shade(color, -0.45), thick: thick * 0.3, cap: "round", alpha: 0.8 }).line(q(0.2), { stroke: shade(color, 0.7), thick: thick * 0.2, cap: "round" });
}
/** A coil spring in a space, along x, y or z. from, to: space points at its two ends. The coils are real, so it opens as it stretches.
 *  tail: this much of each end is straight wire along the middle, to hang things from (a hooked weight, a beam). */
export function spring(w, look, { from, to, r = 1.5, turns = 8, wire = 0.2, tail = 0, color = look.brass, layer = 0 }) {
  const d = to.map((v, i) => v - from[i]), L = Math.hypot(...d), u = d.map((v) => v / L), k = Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], m = cr(u, k), l = Math.hypot(...m), A = m.map((v) => v / l), B = cr(u, A), N = Math.round(turns * 30), ph = w.depth(A) > w.depth([0, 0, 0]) ? 0 : Math.PI;
  const e0 = tail || wire, along = (c) => e0 + (L - 2 * e0) * clamp((c * turns - 0.7) / (turns - 1.4)), wide = (c) => (tail ? r * Math.sin((clamp((Math.min(c, 1 - c) * turns) / 0.45) * Math.PI) / 2) : r), put = (z, x = 0, y = 0) => [0, 1, 2].map((j) => from[j] + u[j] * z + A[j] * x + B[j] * y);
  const coil = range(N + 1, (i) => { const c = i / N, a = c * turns * TAU + ph; return [put(along(c), Math.cos(a) * wide(c), Math.sin(a) * wide(c)), put(along(c))]; }), ends = tail ? range(6, (i) => (tail * i) / 6) : [], all = [...ends.map((z) => [put(z), put(z)]), ...coil, ...ends.map((z) => [put(L - tail + z + tail / 6), put(0)]).map(([p]) => [p, p])], pts = all.map((q) => q[0]), last = pts.length - 1, mid = w.depth([0, 1, 2].map((j) => (from[j] + to[j]) / 2)), runs = [[], []];
  for (let i = 0, cur = null; i <= last; i++) { const back = w.depth(pts[i]) > w.depth(all[i][1]) + 1e-6 ? 1 : 0; if (!cur || cur.back !== back) { cur = { back, a: i }; runs[back].push(cur); } cur.b = i; }
  const paint = (back) => () => {
    const g = w.g, T = wire * 2, c = back ? shade(color, -0.3) : color;
    for (const q of runs[back]) {
      const l = pts.slice(Math.max(0, q.a - 2), q.b + 3).map((p) => w.p(p)), n = l.map((_, i) => perp(unit(sub(l[Math.min(l.length - 1, i + 1)], l[Math.max(0, i - 1)])))), side = (k, trim) => l.map((p, i) => add(p, n[i], (n[i][0] * -0.62 + n[i][1] * -0.78) * k * T)).slice(trim, -trim);
      const rim = [...l], out = (i, j) => add(l[i], unit(sub(l[i], l[j])), 1.1 * g.px); if (q.a === 0) rim[0] = out(0, 1); if (q.b === last) rim[rim.length - 1] = out(l.length - 1, l.length - 2);
      g.line(rim, { stroke: look.edge, thick: T + 2.2 * g.px, cap: "butt" }).line(l, { stroke: c, thick: T, cap: "butt" }).line(side(-0.36, 2), { stroke: shade(c, -0.38), thick: T * 0.26, cap: "butt", alpha: 0.75 }).line(side(0.26, 3), { stroke: shade(c, back ? 0.3 : 0.75), thick: T * 0.18 });
    }
  };
  w.paint([0, 0, 0], paint(1), { nudge: mid + r - w.depth([0, 0, 0]), layer }); return w.paint([0, 0, 0], paint(0), { nudge: mid - r - w.depth([0, 0, 0]), layer });
}
/** A brass weight with a knob, sized from its mass in kilograms (real brass, 8.5 g per cubic cm). at: the space point under it.
 *  Returns its height, up to the inside of the hook if it has one, so a spring can end there. */
export function weight(w, look, { at = [0, 0, 0], mass = 1, color = look.brass, label = "", layer = 0, hook = false }) {
  const r = Math.cbrt((mass * 1000) / 8.5 / (Math.PI * 1.9)), h = 1.75 * r;
  w.lathe({ at, profile: [[r * 0.96, 0], [r, r * 0.05], [r, h * 0.93], [r * 0.93, h], [r * 0.3, h * 1.03], [r * 0.2, h * 1.12], [r * 0.24, h * 1.2], [r * 0.4, h * 1.27], [r * 0.43, h * 1.35], [r * 0.34, h * 1.44], [r * 0.02, h * 1.48]], n: 44, color, gloss: 0.5, creases: [2, 4], layer });
  if (label) w.paint(add3(at, [0, -r, h * 0.5]), (q = w.p(add3(at, [0, -r, h * 0.48]))) => w.g.type(label, q, r * 0.62, { fill: shade(color, -0.72) }), { layer });
  if (hook) w.line(range(20, (i) => { const a = -0.5 * Math.PI + (i / 19) * 5; return [at[0] + r * 0.26 * Math.cos(a), at[1], at[2] + h * 1.48 + r * 0.26 * (1 + Math.sin(a))]; }), { stroke: look.edge, thick: r * 0.1, layer });
  return h * 1.48 + (hook ? r * 0.47 : 0);
}
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** A second space lined up with w, so one object can be painted in one go. */
const inside = (w) => { const o = w.p([0, 0, 0]), X = w.p([1, 0, 0]), Y = w.p([0, 1, 0]), c = X[0] - o[0], s = o[0] - Y[0]; return space(w.g, { yaw: (Math.atan2(s, c) * 180) / Math.PI, pitch: (Math.asin(w.eye[2]) * 180) / Math.PI, at: o, scale: Math.hypot(c, s) }); };
/** A heavy wheel on an axle, for flywheels and gyroscopes. It lies flat (axle along z) until `turn` tips it. spin: degrees it has turned.
 *  thick: along the axle. rim: how wide the heavy ring is. axle: length each side. holes: 0 makes a solid disc, rim = r makes it solid too. */
export const wheel = (w, look, o = {}) => w.paint(o.at ?? [0, 0, 0], () => { const v = inside(w); rotor(v, look, o); v.done(); }, { layer: o.layer ?? 0 });
function rotor(w, look, { at = [0, 0, 0], r = 10, thick = 2.4, rim = r * 0.2, spin = 0, turn: T = [], color = look.brass, web = look.steel, holes = 6, axle = r * 0.7 }) {
  const layer = 0, all = [["z", spin], ...T], up = turned([0, 0, 1], all), front = up[0] * w.eye[0] + up[1] * w.eye[1] + up[2] * w.eye[2] > 0 ? 1 : -1, d = w.depth(at), put = (z) => add3(at, turned([0, 0, z], all)), circle = (q, n = 72) => range(n, (i) => [q * Math.cos((i / n) * TAU), q * Math.sin((i / n) * TAU)]), i0 = r - rim, hub = Math.max(r * 0.13, 0.5);
  const slots = holes ? range(holes, (k) => { const a = (k / holes) * TAU, h = (TAU / holes) * 0.36, ri = hub * 1.9, ro = i0 * 0.88; return [...range(9, (i) => a - h + (2 * h * i) / 8).map((v) => [ro * Math.cos(v), ro * Math.sin(v)]), ...range(5, (i) => a + h * 0.5 - (h * i) / 4).map((v) => [ri * Math.cos(v), ri * Math.sin(v)])]; }) : [];
  const E = 1e-4, { ctx } = w.g, stub = (s, depth) => axle && w.cylinder({ at: put(s > 0 ? 0 : -axle - thick / 2), turn: all, r: hub * 0.42, h: axle + thick / 2, n: 24, color: look.steel, depth, layer });
  // through the opening of the rim nearest you: the inside of the rim, then the web. Outside it: the rim itself
  const mouth = () => circle(i0).map((q) => w.p(add3(at, turned([...q, (front * thick) / 2], all)))), far = [[-1e4, -1e4], [1e4, -1e4], [1e4, 1e4], [-1e4, 1e4]], clip = (rings, k) => w.paint(at, () => { ctx.save(); w.g._path(rings(), true); ctx.clip("evenodd"); }, { nudge: k * E, layer }), free = (k) => w.paint(at, () => ctx.restore(), { nudge: k * E, layer }), body = { at: put(-thick / 2), turn: all, shape: circle(r), h: thick, smooth: true, color, gloss: 0.4, layer };
  stub(-front, d + 9 * E); clip(() => mouth(), 8); w.extrude({ ...body, holes: [circle(i0)], depth: d + 7 * E }); w.extrude({ at: put(-thick * 0.13), turn: all, shape: circle(i0 + 0.01), holes: slots, h: thick * 0.26, smooth: true, color: web, depth: d + 6 * E, layer }); free(5);
  clip(() => [far, mouth()], 4); w.extrude({ ...body, rim: 0.02, depth: d + 3 * E }); free(2); w.paint(at, () => w.g.poly(mouth(), { stroke: look.edge, width: 1 }), { nudge: 1.5 * E, layer });
  w.cylinder({ at: put(front > 0 ? 0 : -thick * 0.45), turn: all, r: hub, h: thick * 0.45, n: 32, color, depth: d + E, layer }); stub(front, d); return w;
}
/** A low painted cart on steel wheels. at: the page point on the track under its middle. x: how far it has rolled, so its wheels turn. long, high: the bed. Loads stand on cartTop. */
export const cartTop = ({ at, wheel: q = 2.6, high = 2.6 }) => [at[0], at[1] - q * 1.25 - high];
export function cart(g, look, { at, x = 0, long = 24, high = 2.6, wheel: q = 2.6, deep = 11, color = look.sea, alpha: a = 1 }) {
  return g.with({ alpha: a }, () => {
    const w = space(g, { ...FRONT, at }), z = q * 1.25, roll = (x / q) * (180 / Math.PI), holes = (r) => range(5, (k) => range(14, (i) => { const b = (k / 5) * TAU, t = (i / 14) * TAU; return [r * 0.56 * Math.cos(b) + r * 0.17 * Math.cos(t), r * 0.56 * Math.sin(b) + r * 0.17 * Math.sin(t)]; }));
    g.shadow([at[0], at[1] + 0.3], long * 0.62, 1.7, 0.42);
    for (const s of [-1, 1]) for (const [y, l] of [[deep / 2 - 0.9, 0], [-deep / 2 - 0.5, 3]]) { const X = s * long * 0.31; w.extrude({ at: [X, y, q], shape: range(56, (i) => [q * Math.cos((i / 56) * TAU), q * Math.sin((i / 56) * TAU)]), holes: holes(q), axis: "y", h: 1.1, turn: [["y", roll]], smooth: true, color: look.steel, gloss: 0.3, layer: l, rim: 0.09 }); if (l) w.cylinder({ at: [X, y - 0.5, q], axis: "y", r: q * 0.24, h: 0.6, n: 28, color: look.brass, layer: l + 1 }); }
    w.box({ at: [0, 0, z], size: [long, deep, high], color, layer: 1 }).box({ at: [-long * 0.31, -0.2, q - 0.4], size: [2.2, deep - 2.4, z - q + 0.5], color: shade(color, -0.3), layer: 0.5 }).box({ at: [long * 0.31, -0.2, q - 0.4], size: [2.2, deep - 2.4, z - q + 0.5], color: shade(color, -0.3), layer: 0.5 });
    w.paint([0, 0, 0], () => { const c = w.p([-long / 2, -deep / 2, z + high]); g.with({ at: c }, () => { const H = high * w.eye[1] * -1; if (color === look.wood) grain(g, look, long, H, 0, long, 11, shade(color, -0.42)); else g.line([[0.6, H - 0.5], [long - 0.6, H - 0.5], [long - 0.6, 0.5], [0.6, 0.5], [0.6, H - 0.5]], { stroke: look.cream, width: 1.1, alpha: 0.7 }); g.line([[0.1, 0.12], [long - 0.1, 0.12]], { stroke: shade(color, 0.7), width: 1.4, alpha: 0.8 }); for (const p of [1.3, long - 1.3]) screw(g, look, [p, H * 0.5], Math.min(0.42, H * 0.2), p); }); }, { layer: 2 });
    w.done();
  });
}
/** A Newton's cradle, or any row of hanging balls. at: the page point of the first ball's center at rest. swing: one angle per ball, in radians, right is positive.
 *  L: from bar to ball. draw(i, at, angle): how to draw a ball, steel if left out. stand: "base" is a wooden base, "posts" goes down to `drop` below the balls. between(): drawn behind the front posts. */
export const cradleBall = ({ at, r = R, L = 18 }, i, a = 0) => [at[0] + i * 2 * r + L * Math.sin(a), at[1] - L + L * Math.cos(a)];
export function cradle(g, look, o) {
  const { at, r = R, L = 18, swing = [0, 0, 0, 0, 0], deep = 11, gap = 5, stand = "base", drop = r + 1.4, draw, between, alpha: a = 1 } = o, n = swing.length, P = wall([at[0], at[1]]), x0 = -r - gap, x1 = (n - 1) * 2 * r + r + gap, T = 0.72;
  const side = (d) => { const q = 1.8, pts = [P(x0, d, -drop), ...range(9, (i) => { const a = (i / 8) * (Math.PI / 2); return P(x0 + q - q * Math.cos(a), d, L - q + q * Math.sin(a)); }), ...range(9, (i) => { const a = (1 - i / 8) * (Math.PI / 2); return P(x1 - q + q * Math.cos(a), d, L - q + q * Math.sin(a)); }), P(x1, d, -drop)]; g.line(pts, { stroke: look.edge, thick: T + 2.4 * g.px, cap: "butt" }).line(pts, { stroke: look.steel, thick: T, cap: "butt" }).line(pts.map((q) => add(q, [-T * 0.16, -T * 0.16])), { stroke: shade(look.steel, 0.72), thick: T * 0.24, cap: "butt" }); for (const x of [x0, x1]) { const f = P(x, d, -drop); g.ellipse(f, T * 0.95, T * 0.45, { fill: look.brass, stroke: look.edge, width: 1 }); } };
  const cords = (d, k) => g.line(range(n, (i) => [P(i * 2 * r, d, L), add(cradleBall({ at, r, L }, i, swing[i]), [Math.sin(swing[i]) * -r, -Math.cos(swing[i]) * r])]), { stroke: k ? shade(look.cream, 0.1) : mix(look.cream, look.soft, 0.42), width: 1.5 });
  return g.with({ alpha: a }, () => {
    if (stand === "base") { const h = 2.6, m = 2.6, d = deep / 2 + 2, q = P(x0 - m, 0, -drop), e = P(x1 + m, 0, -drop); g.shadow([(q[0] + e[0]) / 2, q[1] + h + d * 0.24], (e[0] - q[0]) * 0.6, 2, 0.4); beam(g, look, { from: q, to: e, thick: h, deep: d * 2, seed: 9 }); }
    side(deep / 2); cords(deep / 2, 0);
    range(n, (i) => i).sort((p, q) => Math.abs(swing[p]) - Math.abs(swing[q])).forEach((i) => { const c = cradleBall({ at, r, L }, i, swing[i]), s = [Math.sin(swing[i]), Math.cos(swing[i])]; draw ? draw(i, c, swing[i]) : ball(g, look, { at: c, r }); const t = [c[0] - s[0] * r, c[1] - s[1] * r]; g.line([add(t, s, 0.12), add(t, s, -0.42)], { stroke: look.edge, thick: 0.62 + 2 * g.px, cap: "butt" }).line([add(t, s, 0.12), add(t, s, -0.42)], { stroke: look.brass, thick: 0.62, cap: "butt" }); });
    cords(-deep / 2, 1); between?.(); side(-deep / 2);
  });
}
/** The hammer from free fall. at: the page point of its balance point, which is where it turns. rot: radians, clockwise. HAMMER.balance is worked out from the steel and wood drawn. */
const HEAD = [[-10, 0], [-10, -5.6], [-5.8, -5.6], [-4.9, -4.9], [3, -4.9], [7.5, -3.6], [11.5, -1.3], [11.5, -0.7], [7, -0.5], [3, -0.4], [-4.9, -0.6], [-5.8, 0]], SHAFT = [[1.6, 8], [1.55, 14], [1.9, 21], [2.25, 27], [2.1, 31], [2.5, 35.5], [2.3, 37.6], [1.2, 38.6], [0.1, 38.8]], COLLAR = [[1.4, 4.6], [2.3, 4.62], [2.2, 8.18], [1.5, 8.2]];
export const HAMMER = (() => {
  let A = 0, X = 0, Z = 0; HEAD.forEach((a, i) => { const b = HEAD[(i + 1) % HEAD.length], c = a[0] * b[1] - b[0] * a[1]; A += c / 2; X += ((a[0] + b[0]) * c) / 6; Z -= ((a[1] + b[1]) * c) / 6; });
  const round = (p, rho) => { let m = 0, z = 0; for (let i = 1; i < p.length; i++) { const v = Math.PI * ((p[i - 1][0] + p[i][0]) / 2) ** 2 * (p[i][1] - p[i - 1][1]) * rho; m += v; z += (v * (p[i - 1][1] + p[i][1])) / 2; } return [m, z]; };
  const s = Math.sign(A), head = Math.abs(A) * 5 * 7.85, [m1, z1] = round(COLLAR, 7.85), [m2, z2] = round(SHAFT, 0.7), M = head + m1 + m2; return { grams: M, balance: [(s * X * 5 * 7.85) / M, 0, (s * Z * 5 * 7.85 + z1 + z2) / M], length: 38.8 };
})();
export function hammer(g, look, { at, rot = 0, yaw = -24, pitch = 12, alpha: a = 1, scale = 1 }) {
  const w = space(g, { yaw, pitch, at, scale }), T = [["y", (rot * 180) / Math.PI]], b = HAMMER.balance, put = (p) => turned([p[0] - b[0], p[1] - b[1], p[2] - b[2]], T);
  return g.with({ alpha: a }, () => { w.extrude({ shape: HEAD, h: 5, axis: "y", turn: T, at: put([0, -2.5, 0]), color: look.steel, gloss: 0.5 }).lathe({ profile: COLLAR, n: 28, turn: T, at: put([0, 0, 0]), color: shade(look.steel, -0.15), creases: [1, 2], layer: Math.cos(rot) > 0 ? 1 : -1 }).lathe({ profile: SHAFT, n: 32, turn: T, at: put([0, 0, 0]), color: look.wood, gloss: 0.35, layer: Math.cos(rot) > 0 ? 2 : -2 }).done(); });
}

// ---- People and pushes
/** Every person in this field is a jointed wooden figure, the kind painters use. at: the space point between its feet. tall: its height in cm.
 *  face: degrees, 0 looks right, -90 looks at you. lean: the body forward. Limbs are { swing (forward from hanging down), out (away from the side), bend } in degrees.
 *  The lower foot always stands at `at`, however the legs bend, so a sitting pose needs nothing more. up: lifts the whole figure, for a jump. Returns the space points { left, right, head, hips } so a hand can hold something. */
export function figure(w, look, { at = [0, 0, 0], tall = 170, face = 0, lean = 0, nod = 0, up = 0, armL = {}, armR = {}, legL = {}, legR = {}, layer = 0, color = mix(look.wood, look.cream, 0.34), n = 30 }) {
  const k = tall / 100, joint = shade(color, -0.2), S = [["z", face]], out = {}, along = (sw, o, s) => [Math.sin(rad(sw)) * Math.cos(rad(o)), s * Math.sin(rad(o)), -Math.cos(rad(sw)) * Math.cos(rad(o))], body = (p) => { const c = Math.cos(rad(lean)), q = Math.sin(rad(lean)); return [p[0] * c + p[2] * q, p[1], -p[0] * q + p[2] * c]; }, go = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l], real = (p) => add3(turned(p, S), at);
  const turnedOn = (a, b, prof, c = color, nn = n) => { const A = real(a), B = real(b), d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(...d) || 1; w.lathe({ at: A, turn: [["y", (Math.acos(clamp(d[2] / L, -1, 1)) * 180) / Math.PI], ["z", (Math.atan2(d[1], d[0]) * 180) / Math.PI]], profile: through(prof, 3).map(([r, z]) => [Math.max(0.02, r) * k, z * L]), n: nn, color: c, gloss: 0.22, layer, width: 0.9 }); };
  const knob = (p, r) => w.sphere({ at: real(p), r: r * k, color: joint, gloss: 0.25, layer, width: 0.9 }), limb = (r) => [[r * 0.35, 0], [r * 0.86, 0.05], [r, 0.2], [r * 0.9, 0.55], [r * 0.66, 0.93], [r * 0.3, 1]];
  const sole = (l) => rad((l.foot ?? 0) - 90), low = (l) => { const a = (l.swing ?? 0), b = a - (l.bend ?? 0), o = l.out ?? 2; return 2 + 22.5 * -along(a, o, 1)[2] + 21.2 * -along(b, o, 1)[2] + 1.4 + Math.max(Math.cos(sole(l)) * 10, -Math.cos(sole(l)) * 3.6); }, hip = Math.max(low(legL), low(legR)) * k + 1.9 * k + up, H = [0, 0, hip];
  const hips = [0, 0, hip + 1 * k], waist = add3(hips, body([0, 0, 8 * k])), neck = add3(hips, body([0, 0, 33 * k])), hd = add3(neck, [Math.sin(rad(lean + nod)) * 1.5 * k, 0, Math.cos(rad(lean + nod)) * 1.5 * k]), top = add3(hd, [Math.sin(rad(lean + nod)) * 13.8 * k, 0, Math.cos(rad(lean + nod)) * 13.8 * k]);
  turnedOn(add3(hips, body([0, 0, -4 * k])), waist, [[2.2, 0], [6.4, 0.12], [7.4, 0.42], [6.2, 0.8], [3.4, 1]]); knob(waist, 3.6); turnedOn(add3(waist, body([0, 0, 1.5 * k])), add3(neck, body([0, 0, -1.4 * k])), [[3.4, 0], [5.8, 0.1], [7.6, 0.5], [8.4, 0.78], [6.4, 0.95], [2.4, 1]]); knob(neck, 2.4); turnedOn(hd, top, [[1.6, 0], [3.9, 0.14], [5.2, 0.42], [5.3, 0.62], [4.2, 0.86], [2.2, 0.97], [0.1, 1]]); out.head = real(top); out.hips = real(H);
  for (const [s, A, Lg, name] of [[1, armL, legL, "left"], [-1, armR, legR, "right"]]) {
    const sh = add3(hips, body([0, s * 10.6 * k, 27.5 * k])), d1 = along(A.swing ?? 4, A.out ?? 8, s), el = go(sh, d1, 16.5 * k), d2 = along((A.swing ?? 4) + (A.bend ?? 8), A.out2 ?? A.out ?? 5, s), wr = go(el, d2, 14.5 * k), tip = go(wr, d2, 9 * k);
    knob(sh, 2.7); turnedOn(sh, el, limb(2.7)); knob(el, 1.9); turnedOn(el, wr, limb(2.2)); turnedOn(wr, tip, [[0.8, 0], [1.6, 0.18], [1.9, 0.5], [1.3, 0.86], [0.2, 1]], color, 14); out[name] = real(go(wr, d2, 5.5 * k));
    const hp = [0, s * 4.6 * k, hip - 2 * k], t1 = along(Lg.swing ?? 0, Lg.out ?? 2, s), kn = go(hp, t1, 22.5 * k), t2 = along((Lg.swing ?? 0) - (Lg.bend ?? 0), Lg.out ?? 2, s), an = go(kn, t2, 21.2 * k), q = sole(Lg), toe = [an[0] + Math.sin(-q) * 10 * k, an[1], an[2] - Math.cos(q) * 10 * k - 1.4 * k], heel = [an[0] - Math.sin(-q) * 3.6 * k, an[1], an[2] + Math.cos(q) * 3.6 * k - 1.4 * k];
    knob(hp, 3.3); turnedOn(hp, kn, limb(4)); knob(kn, 2.5); turnedOn(kn, an, limb(3.1)); turnedOn(heel, toe, [[0.03, 0], [1.1, 0.02], [1.75, 0.1], [2, 0.32], [1.9, 0.6], [1.6, 0.84], [0.95, 0.96], [0.03, 1]], color, 16); knob(an, 1.8);
  }
  return out;
}
/** A push or a pull. size: how strong, in any unit. per: cm drawn for each unit, the same for every arrow you compare. dir: [x, y] on the page.
 *  Weight is look.edge. The push to watch is look.marble. label sits beside the shaft, on `side` 1 or -1. */
export function force(g, look, { at, dir, size, per = 1, color = look.marble, thick = 1.5, label, side = 1, alpha: a = 1 }) {
  const u = unit(dir), L = size * per, b = add(at, u, L), n = perp(u); if (L <= 0) return g;
  L > thick * 1.4 ? g.arrow(at, b, { stroke: color, thick, alpha: a }) : g.line([at, b], { stroke: color, thick, alpha: a, cap: "butt" });
  return label ? g.label(label, add(add(at, u, L * 0.36), n, side * -(thick * 0.9 + 12 * g.px)), { size: 14, alpha: a, anchor: Math.abs(n[0]) < 0.5 ? "middle" : side * n[0] < 0 ? "start" : "end", color: color === look.marble ? shade(look.marble, -0.45) : look.ink }) : g;
}
