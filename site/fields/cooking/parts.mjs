import { P, TAU, add, along, angle, clamp, cubic, dist, dot, hash, lerp, noise2, part, perp, polar, rad, range, smooth, spread, sub, through, turn, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";

// Shared objects for the Cooking field. All flat drawings on g, in world units, with y growing down the page and light from the upper left.
//   Heat     thermometer, probe, burner, flames, currents, bubbles, steam       Ramps    whiteAt, yolkAt, browned, caramel, warm, inside, boiled
//   Egg      egg, eggShape, eggDepth, eggOutline, eggcup, shards                 Vessels  vessel (POT, SAUCEPAN, PAN, BOWL, TIN), onHandle, liquid, jar, shelf, cast
//   Tools    whisk, spoon                                                        Food     dough, slice, cucumber, dill, crystal
//   Small    droplet, keeper, protein, web, proteins, grain, helix, cells, microbe
// Sizes: the egg is 200 wide and 264 tall (4.5 units to the millimeter), and the pots, pans, jars and tools are drawn to the same scale.
// The small things have their own scale: give them a radius. Moving things take t, the clock in seconds.
// Things with an inside take part: "back" (paint it, then what is in it) and part: "front".
// To keep one thing's shadow off its neighbor, draw part: "shadow" of everything first, then the things without `shadow`.

const LIT = unit([-0.55, -0.84]), glint = (look) => shade(look.white, 0.7);
/** Light across a round thing from its left edge to its right, as stops for g.linear. */
export const roundStops = (c) => [[0, shade(c, -0.08)], [0.2, shade(c, 0.26)], [0.4, shade(c, 0.05)], [0.66, shade(c, -0.1)], [0.9, shade(c, -0.32)], [1, shade(c, -0.24)]];
/** Light inside a hollow thing: the left wall is in shade and the right wall catches the light. */
const hollowStops = (c) => [[0, shade(c, -0.52)], [0.35, shade(c, -0.36)], [0.8, shade(c, -0.12)], [1, shade(c, -0.26)]];
/** One flat shadow on the wall behind things. shapes: lists of points. by: how far it falls. If the page is another color, set env.wall to it at the top of draw and every shadow in this file follows. */
export const cast = (g, look, shapes, { by = [16, 20], alpha: a = 1, on = g.env.wall ?? look.ground } = {}) => { const c = mix(on, look.shadow, 0.27); return g.with({ at: by, alpha: a }, () => { for (const s of shapes) g.poly(s, { fill: c }); }); };
const band = (outer, inner) => [outer, [...inner].reverse()];

// ---- What heat does, as colors. T is in degrees Celsius.
/** Egg white: clear until about 61, milky by 66, firm by 80. */
export const setting = (T) => 0.86 * smooth(part(T, 60, 66)) + 0.14 * smooth(part(T, 66, 82));
export const whiteAt = (look, T) => mix(look.clear, look.white, setting(T));
/** Egg yolk: runs until about 64, soft as jam at 68, firm and pale by 78. */
export const yolkAt = (look, T) => ramp([look.yolk, mix(look.yolk, look.butter, 0.42), mix(look.butter, look.white, 0.18)], part(T, 63, 79));
/** Bread, meat, egg or batter in dry heat: pale below 120, golden at 145, brown at 165, black past 220. */
export const browned = (look, T, from = look.white) => ramp([from, mix(from, look.butter, 0.6), mix(look.yolk, look.crust, 0.45), look.crust, shade(look.crust, -0.45), look.edge], part(T, 112, 226));
/** Melted sugar: clear at 155, gold at 170, amber at 180, dark at 195, burnt at 215. */
export const caramel = (look, T) => ramp([mix(look.white, look.clear, 0.5), look.butter, look.yolk, mix(look.yolk, look.crust, 0.7), shade(look.crust, -0.4), look.edge], part(T, 150, 216));
/** Cool to hot, for anything that carries heat. u from 0 to 1. */
export const warm = (look, u) => ramp([look.water, mix(look.water, look.white, 0.55), look.butter, look.yolk, look.heat], u);
/** The temperature inside something round while heat walks in: skin outside, core in the middle. Gives a function of depth, 1 at the skin and 0 at the center.
 *  This is the shape the heat equation settles into. */
export const inside = (skin, core) => (q) => { const x = Math.PI * clamp(q); return skin - (skin - core) * (x < 1e-3 ? 1 : Math.sin(x) / x); };
/** The same, worked out from the clock: an egg (or any ball of radius r meters) from `start` degrees, put into `water` degrees for so many minutes. */
export function boiled(minutes, { water = 100, start = 20, r = 0.0215, spreads = 1.4e-7 } = {}) {
  const k = (spreads * Math.max(minutes, 0.02) * 60) / (r * r), waves = range(40, (i) => i + 1).map((n) => [n, 2 * (n % 2 ? 1 : -1) * Math.exp(-n * n * Math.PI ** 2 * k)]).filter((w) => Math.abs(w[1]) > 1e-5);
  return (q) => { const x = Math.PI * clamp(q, 1e-4, 1); let s = 0; for (const [n, a] of waves) s += (a * Math.sin(n * x)) / (n * x); return water - (water - start) * clamp(s); };
}

// ---- The egg. Standing up, pointed end at the top, centered on [0, 0].
export const EGG = { a: 100, b: 132, k: 0.13, mid: [0, 8], yolk: 66, yolkAt: [0, 13], rim: 0.95 };
const eggPoint = (a, q = 1) => { const p = [EGG.a * Math.sin(a) * (1 - EGG.k * Math.cos(a)), -EGG.b * Math.cos(a)]; return [lerp(EGG.mid[0], p[0], q), lerp(EGG.mid[1], p[1], q)]; };
/** The outline, or a smaller egg inside it: every point at depth q lies on eggShape(q). */
export const eggShape = (q = 1, n = 84) => range(n, (i) => eggPoint((i / n) * TAU, q));
const REACH = (() => { const t = Array(361).fill(0), pts = range(1441, (i) => eggPoint((i / 1440) * TAU)); for (const p of pts) t[Math.round((angle(EGG.mid, p) / TAU + 0.5) * 360)] = dist(p, EGG.mid); for (let i = 0; i < 361; i++) t[i] ||= t[i - 1] ?? EGG.a; return t; })();
/** How deep a point is: 1 on the shell, 0 at the center. Use it with inside() or boiled() to know how hot the egg is there. */
export const eggDepth = (p) => dist(p, EGG.mid) / REACH[Math.round((angle(EGG.mid, p) / TAU + 0.5) * 360)];
const WINDOW = range(27, (i) => (i % 2 ? 0.5 : -0.5) * (0.5 + 0.7 * hash(i, 5)) + 0.45 * spread(i, 9));
const hole = (open, edge) => range(108, (i) => { const u = i / 4, j = Math.floor(u), jag = lerp(WINDOW[j % 27], WINDOW[(j + 1) % 27], u - j); return eggPoint((i / 108) * TAU, open * edge * (1 + jag * 0.19 * smooth((1 - open) * 4.5))); });
const eggLight = (g, look, c, lit, [x, y] = [0, 0]) => g.radial([-x, -y], 176, [[0, shade(c, 0.5)], [0.3, shade(c, 0.2)], [0.62, c], [0.86, shade(c, -0.2)], [1, shade(c, -0.36)]], [lit[0] * 56 - x, lit[1] * 70 - y]);

/** The outline of the egg on the page, for shadows: takes at, rot, s and turn, as egg() does. */
export const eggOutline = ({ at = [0, 0], rot = 0, s = 1, turn: turned = 0 } = {}) => { const c = Math.abs(Math.cos(rad(turned))); return eggShape().map((p) => add(at, turn(p[0] > 0 ? [p[0] * c, p[1]] : p, rot), s)); };
/** The egg, in every state it can be in.
 *  { at, rot (radians), s: size,
 *    open: 0 a whole egg, 0.7 a window broken in the shell, 1 cut clean in half so you see the face
 *    turn: degrees, turns a halved egg about its long axis: 0 shows the face, 20 some of the round back as well, 180 only the back
 *    heat: degrees, or a function of depth such as inside(100, 62) or boiled(7)
 *    peeled: true once the shell is off     brown: degrees the bare white was fried at (150 is golden brown), or nothing
 *    soak: 0 to 1, how far a dye has got in   dye: its color     shadow: [dx, dy] on the wall, or nothing }  */
export function egg(g, look, o = {}) {
  const { at = [0, 0], rot = 0, s = 1, open = 0, turn: turned = 0, heat = 20, peeled = false, brown = 0, soak = 0, dye = look.beet, shadow } = o;
  const T = typeof heat === "function" ? heat : () => heat, lit = turn(LIT, -rot), c = Math.cos(rad(turned)), squash = (p) => (p[0] > 0 ? [p[0] * Math.abs(c), p[1]] : p), body = eggShape().map(squash);
  if (shadow) cast(g, look, [eggOutline(o)], { by: shadow });
  g.with({ at, rot, scale: s }, () => {
    // the outside
    const skin = peeled ? mix(mix(whiteAt(look, T(1)), dye, 0.9 * smooth(soak * 2.4)), browned(look, brown), brown ? 1 - 0.35 * smooth(soak * 2) : 0) : look.shell;
    if (open < 0.93 || turned) {
      g.poly(body, { fill: eggLight(g, look, skin, lit), stroke: look.edge, width: 1.3 });
      g.with({ clip: body }, () => (peeled ? blisters(g, look, brown) : speckles(g, look)));
      if (peeled) g.ellipse([lit[0] * 58, lit[1] * 74], 15, 27, { fill: look.white, alpha: lerp(0.75, 0.3, smooth(part(brown, 112, 140))) }, 0.42);
    }
    // the inside
    if (open > 0.02 && c > 0.02) g.with({ scale: [c, 1] }, () => {
      const edge = peeled ? 0.985 : EGG.rim, gap = hole(open, edge), lip = 5 * (1 - smooth(part(open, 0.86, 1)));
      if (open >= 0.93) g.poly(eggShape(), { fill: peeled ? mix(skin, look.white, 0.15) : shade(look.shell, 0.12), stroke: look.edge, width: 1.3 });
      g.with({ clip: gap }, () => eggInside(g, look, T, { soak, dye, lit, peeled, shade: () => { if (lip > 0.2) for (const d of [16, 8]) g.poly([[[-200, -200], [200, -200], [200, 200], [-200, 200]], gap.map((p) => add(p, lit, -d))], { fill: look.edge, alpha: (0.17 * lip) / 5, rule: "evenodd" }); } }));
      if (lip > 0.2) { const outer = gap.map((p) => add(p, unit(sub(p, EGG.mid)), lip)); g.poly(band(outer, gap), { fill: shade(look.shell, 0.62), stroke: look.edge, width: 1, rule: "evenodd" }); }
      else g.poly(gap, { stroke: look.edge, width: 0.9 });
    });
  });
}
function eggInside(g, look, T, { soak, dye, lit, peeled, shade: dim }) {
  const stain = (q, k) => (soak > 0 ? k * smooth(1 - (1 - q) / Math.max(1e-3, soak * 0.95)) * Math.min(1, soak * 20) : 0), raw = 1 - setting(T(0.8)), tint = peeled ? 0 : 0.5 * (1 - setting(T(1))), run = 1 - smooth(part(T(0.3), 60, 69)), Y = EGG.yolkAt, r = EGG.yolk;
  const far = g.px > 2.6, close = g.px < 0.62, rings = far ? 9 : close ? 80 : 26, sides = close ? 160 : 60; // fewer steps when it is small, finer ones up close
  let was; const ring = (q, sides, fill) => { if (fill !== was) g.poly(eggShape(q, sides), { fill }); was = fill; }; // a ring the same color as the last one is skipped
  for (let i = 0; i < rings; i++) { const q = 1 - (i * 0.676) / rings; ring(q, sides, mix(mix(mix(look.clear, look.shell, tint * smooth(part(q, 0.58, 1.08))), look.white, setting(T(q))), dye, stain(q, 0.88))); }
  if (raw > 0.02) g.with({ alpha: raw }, () => { // raw white is clear and catches the light
    g.ellipse(add(Y, [3, -4]), 83, 94, { fill: alpha(look.white, 0.16), stroke: look.white, width: 1.1, alpha: 0.75 });
    for (const e of [-1, 1]) { const y0 = Y[1] + e * (r - 3), rope = range(33, (i) => [Math.sin(i * 0.95) * 3.4 * (1 - i / 60) + i * 0.16 * e, y0 + e * i * 1.05]); g.line(rope, { stroke: shade(look.clear, -0.3), thick: 6.4 }).line(rope, { stroke: look.white, thick: 4.6 }); }
    g.line(range(15, (i) => { const a = lerp(3.5, 4.35, i / 14); return [Y[0] + 82 * Math.cos(a), Y[1] + 98 * Math.sin(a)]; }), { stroke: look.white, thick: 5, alpha: 0.9 });
  });
  if (!peeled) { const top = eggPoint(Math.PI, EGG.rim)[1]; g.ellipse([0, top + 4], 44, 15, { fill: mix(look.white, look.shell, 0.3), stroke: mix(look.shell, look.white, 0.2), width: 0.9 }); } // the pocket of air at the blunt end
  dim();
  g.circle(add(Y, lit, -5), r + 3, { fill: look.crust, alpha: 0.22 + 0.16 * run });
  g.with({ clip: ringOf(Y, r) }, () => {
    const steps = far ? 7 : close ? 60 : 22; was = ""; for (let i = 0; i < steps; i++) { const q = 0.69 * (1 - i / steps); ring(q, close ? 120 : 48, mix(yolkAt(look, T(q)), dye, stain(q, 0.5))); }
    if (run < 0.98 && !far) g.with({ alpha: 1 - run }, () => { for (let i = 0; i < 240; i++) { const p = add(Y, polar(r * Math.sqrt(hash(i, 1)), TAU * hash(i, 2))), k = setting(T(eggDepth(p)) + 2); if (k > 0.2) g.circle(p, 0.7 + 1.1 * hash(i, 3), { fill: hash(i, 4) > 0.5 ? look.white : look.yolk, alpha: 0.4 * k }); } });
    if (run > 0.02) g.with({ alpha: run }, () => {
      g.circle(Y, r, { fill: g.radial(Y, r, [[0, alpha(look.butter, 0.75)], [0.4, alpha(look.butter, 0.16)], [0.74, alpha(look.heat, 0)], [1, alpha(look.heat, 0.5)]], add(Y, lit, r * 0.44)) });
      const a = Math.atan2(lit[1], lit[0]), pane = (d0, d1, r0, r1) => [...range(9, (i) => add(Y, polar(r * r0, a + lerp(d0, d1, i / 8)))), ...range(9, (i) => add(Y, polar(r * r1, a + lerp(d1, d0, i / 8))))];
      g.poly(pane(-0.46, 0.02, 0.8, 0.54), { fill: look.white, alpha: 0.95 }).poly(pane(0.1, 0.36, 0.8, 0.58), { fill: look.white, alpha: 0.85 });
      g.line(range(15, (i) => add(Y, polar(r * 0.88, a + Math.PI + lerp(-0.55, 0.55, i / 14)))), { stroke: look.butter, thick: 3, alpha: 0.7 });
    });
  });
  g.circle(Y, r, { stroke: shade(look.yolk, -0.42), width: 1.1, alpha: 0.85 });
}
const ringOf = (c, r, n = 72) => range(n, (i) => polar(r, (i / n) * TAU, c));
const SPECKS = range(150, (i) => [eggPoint(TAU * hash(i, 11), 0.99 * Math.sqrt(hash(i, 12))), 0.6 + 2 * hash(i, 13) ** 3, TAU * hash(i, 14)]);
const speckles = (g, look, list = SPECKS, from = [0, 0]) => { if (g.px < 2.6) for (const [p, r, a] of list) g.ellipse(sub(p, from), r * 1.3, r, { fill: shade(look.shell, -0.42), alpha: 0.5 }, a); };
/** The wrinkled skin of a fried egg: darker where it touched the pan. */
function blisters(g, look, T) {
  if (T < 116 || g.px > 5) return; const k = smooth(part(T, 116, 150)), dark = browned(look, T + 34);
  for (let i = 0; i < 90; i++) { const p = eggPoint(TAU * hash(i, 21), Math.sqrt(hash(i, 22))), r = 12 + 26 * hash(i, 23); const c = i % 4 ? dark : look.butter; g.with({ at: p }, () => g.circle([0, 0], r, { fill: g.radial([0, 0], r, [[0, alpha(c, 0.5)], [0.6, alpha(c, 0.28)], [1, alpha(c, 0)]]), alpha: k })); }
  if (g.px < 2) for (let i = 0; i < 96; i++) { const p = eggPoint(TAU * hash(i, 31), Math.sqrt(hash(i, 32))), a = 3 * noise2(p[0] * 0.012 + 5, p[1] * 0.012, 36), L = 12 + 20 * hash(i, 34), w = range(8, (j) => add(add(p, polar(1, a), (j - 3.5) * L * 0.15), polar(1, a + 1.57), 2.6 * wobble(j * 0.7 + i * 7, 35))); g.line(w, { stroke: shade(dark, -0.2), width: 1, alpha: 0.5 * k }).line(w.map((q) => add(q, [-0.8, -1.4])), { stroke: look.butter, width: 1, alpha: 0.6 * k }); }
}
const holds = (poly, [x, y]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
const BITS = (() => { // three rings of nine, with every speckle on the piece it belongs to
  const a = (i, j) => (i / 9 + 0.05 * spread((i % 9) * 3 + j, 41)) * TAU, q = (i, j) => j / 3 + (j % 3 ? 0.07 * spread((i % 9) * 5 + j, 42) : 0), at = (i, j) => eggPoint(a(i, j), q(i, j));
  return range(27, (n) => { const i = n % 9, j = (n / 9) | 0, f = [at(i, j), at(i + 1, j), ...(j < 2 ? [at(i + 1, j + 1), at(i, j + 1)] : range(9, (k) => eggPoint(lerp(a(i + 1, 3), a(i, 3), k / 8))))], m = [0, 1, 2, 3].reduce((c, k) => add(c, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)][k], 0.25), [0, 0]); return { i, j, f, m, dots: SPECKS.filter(([p]) => holds(f, p)) }; });
})();
/** The shell cracking and coming off in pieces. u: 0 whole, 0.12 cracked all over, 1 gone. Draw it over a peeled egg with the same at, rot and s, from the moment u leaves 0. */
export function shards(g, look, { at = [0, 0], rot = 0, s = 1, u = 0 } = {}) {
  if (u <= 0 || u >= 1) return; const lit = turn(LIT, -rot), fall = turn([0, 1], -rot), split = 0.12;
  if (u < split) return g.with({ at, rot, scale: s }, () => { // cracks run out from where it was hit
    const all = eggShape(), pen = { stroke: look.edge, width: 1 }; g.poly(all, { fill: eggLight(g, look, look.shell, lit), stroke: look.edge, width: 1.3 }).with({ clip: all }, () => speckles(g, look));
    g.with({ clip: ringOf(EGG.mid, 2 + 150 * (u / split)) }, () => { for (const { f } of BITS) g.poly(f, pen); });
  });
  g.with({ at, rot, scale: s, alpha: 1 - smooth(part(u, 0.72, 1)) }, () => { for (const { i, j, f, m, dots } of BITS) {
    const away = unit(add(sub(m, EGG.mid), [spread(i, 43) * 20, spread(j, 44) * 20])), late = clamp(((u - split) * 1.3) / (1 - split) - 0.3 * hash(i * 3 + j, 45)), q = add(add(m, away, late * (90 + 120 * hash(i + j * 9, 46))), fall, 260 * late * late), k = Math.cos(late * 4 * spread(i + j * 9, 48));
    g.with({ at: q, rot: late * 3.4 * spread(i + j * 9, 47), scale: [1, Math.max(Math.abs(k), 0.08)] }, () => { g.poly(f.map((p) => sub(p, m)), { fill: k > 0 ? eggLight(g, look, look.shell, lit, m) : shade(look.shell, 0.6), stroke: look.edge, width: 1 }); if (k > 0) speckles(g, look, dots, m); });
  } });
}

/** A porcelain egg cup. at: the middle of the egg standing in it. { part: "back" or "front", stripe: a color } */
export function eggcup(g, look, { at = [0, 0], part: which, stripe = look.water, shadow } = {}) {
  const Y = 57, R = 99, tilt = 0.13, side = [...cubic([R, Y], [R - 2, 112], [60, 138], [21, 151], 18), ...cubic([21, 151], [14, 168], [20, 178], [46, 188], 12), ...cubic([46, 188], [66, 195], [70, 200], [70, 208], 8)], foot = side.at(-1)[1];
  const shape = [...side, ...range(17, (i) => [70 * Math.cos((i / 16) * Math.PI), foot + 9 * Math.sin((i / 16) * Math.PI)]).slice(1, -1), ...[...side].reverse().map(([x, y]) => [-x, y])];
  if (which !== "front") { if (shadow || which === "shadow") cast(g, look, [shape.map((p) => add(p, at))], { by: shadow || undefined }); if (which === "shadow") return; g.with({ at }, () => g.ellipse([0, Y], R, R * tilt, { fill: g.linear([-R, 0], [R, 0], hollowStops(look.white)), stroke: look.edge, width: 1.2 })); }
  if (which !== "back") g.with({ at }, () => {
    const lip = range(25, (i) => [R * Math.cos((i / 24) * Math.PI), Y + R * tilt * Math.sin((i / 24) * Math.PI)]);
    const face = [...lip, ...[...side].reverse().map(([x, y]) => [-x, y]).reverse().slice(1), ...range(17, (i) => [-70 * Math.cos((i / 16) * Math.PI), foot + 9 * Math.sin((i / 16) * Math.PI)]), ...[...side].reverse()];
    g.poly(face, { fill: g.linear([-R, 0], [R, 0], roundStops(look.white)), stroke: look.edge, width: 1.3 });
    g.with({ clip: face }, () => { for (const [y, w] of [[21, 7], [31, 2.4]]) g.line(lip.map(([x, v]) => [x * 1.02, v + y]), { stroke: stripe, thick: w }); g.line([[-30, 156], [30, 156]], { stroke: look.edge, thick: 5, alpha: 0.12 }); });
    g.line(lip.map(([x, y]) => [x * 0.985, y + 2.5]), { stroke: glint(look), thick: 2, alpha: 0.8 }).line(range(12, (i) => { const k = i / 11; return P([-82, 88], [-52, 128], k).map((v, j) => v + (j ? 0 : -8 * Math.sin(k * Math.PI))); }), { stroke: glint(look), thick: 5, alpha: 0.75 });
  });
}

// ---- Thermometers
/** A tall wall thermometer: an enamel board, a glass tube, a red column. at: the point that reads 0 degrees C.
 *  { value: what it reads, per: units to a degree, from, to: the ends of the scale, half: half its width, shadow }. Celsius on the left, Fahrenheit on the right. The height of a value is at[1] - value * per. */
export function thermometer(g, look, { at = [0, 0], value = 20, per = 16, from = -4, to = 184, half = 84, shadow = [18, 22], fahrenheit = true, part: which } = {}) {
  const [x, y0] = at, Y = (T) => y0 - T * per, top = Y(to) - 60, low = Y(from) + 92, k = half / 84, [, v0, , v1] = g.env.view, seen = (y) => y > v0 - 60 && y < v1 + 60, big = per * 10 / k > 90;
  if (low < v0 - 40 || top > v1 + 40) return;
  const board = (d, r) => { const c = (cx, cy, a) => range(9, (i) => polar(r, a + (i / 8) * (Math.PI / 2), [cx, cy])), [l, t, R, b] = [x - half + d, top + d, x + half - d, low - d]; return [...c(R - r, t + r, -Math.PI / 2), ...c(R - r, b - r, 0), ...c(l + r, b - r, Math.PI / 2), ...c(l + r, t + r, Math.PI)]; };
  if (shadow || which === "shadow") cast(g, look, [board(0, 26 * k)], { by: shadow || undefined }); if (which === "shadow") return;
  const readable = (size) => size / g.px > 9.5;
  g.poly(board(0, 26 * k), { fill: g.linear([x - half, 0], [x + half, 0], [[0, shade(look.white, 0.2)], [0.5, look.white], [1, shade(look.white, -0.1)]]), stroke: look.edge, width: 1.4 }).poly(board(7 * k, 20 * k), { stroke: look.copper, width: 1.3 });
  for (const y of [top + 30 * k, low - 24 * k]) if (seen(y)) g.circle([x, y], 8 * k, { fill: g.radial([x, y], 8 * k, [[0, shade(look.butter, 0.5)], [1, shade(look.butter, -0.35)]], [x - 3, y - 3]), stroke: look.edge, width: 1 }).line([[x - 5 * k, y + 3 * k], [x + 5 * k, y - 3 * k]], { stroke: look.edge, width: 1.4 });
  // the scales
  const t0 = Math.max(from, Math.floor((y0 - v1) / per) - 2), t1 = Math.min(to, Math.ceil((y0 - v0) / per) + 2), fine = [], mid = [], long = [], step = big ? 10 : 20;
  for (let T = Math.ceil(t0); T <= t1; T++) { const y = Y(T), row = T % 10 === 0 ? long : T % 5 === 0 ? mid : fine; row.push([[x - 17 * k, y], [x - (T % 10 === 0 ? 37 : T % 5 === 0 ? 30 : 25) * k, y]]); if (T % step === 0 && readable(28 * k)) g.type(String(T), [x - 41 * k, y + 1], (T > 99 ? 23 : 28) * k, { fill: look.ink, anchor: "end" }); }
  if (fahrenheit) for (let F = Math.ceil((t0 * 1.8 + 32) / 2) * 2; F <= t1 * 1.8 + 32; F += 2) { const y = Y((F - 32) / 1.8), ten = F % 10 === 0; (ten ? long : fine).push([[x + 17 * k, y], [x + (ten ? 33 : 24) * k, y]]); if (F % (big ? 20 : 40) === 0 && readable(19 * k)) g.type(String(F), [x + 38 * k, y + 1], 19 * k, { fill: look.soft, anchor: "start" }); }
  if (per / g.px > 3.4) g.line(fine, { stroke: look.ink, width: 0.9, cap: "butt" }); if (per / g.px > 1) g.line(mid, { stroke: look.ink, width: 1.1, cap: "butt" }); g.line(long, { stroke: look.ink, width: 1.5, cap: "butt" });
  if (seen(low - 70 * k) && readable(20 * k)) { g.type("\u00b0C", [x - 42 * k, low - 66 * k], 24 * k, { fill: look.ink }); if (fahrenheit) g.type("\u00b0F", [x + 46 * k, low - 66 * k], 19 * k, { fill: look.soft }); }
  // glass and column
  const bulb = [x, Y(from) + 26 * k], tip = Y(clamp(value, from, to)), tubeTop = Y(to) - 14 * k, r = 11 * k;
  g.rect(x - r, tubeTop, r * 2, bulb[1] - tubeTop, { r, fill: g.linear([x - r, 0], [x + r, 0], [[0, mix(look.water, look.white, 0.35)], [0.35, look.white], [1, mix(look.water, look.white, 0.5)]]), stroke: look.edge, width: 1.1 });
  g.circle(bulb, 25 * k, { fill: g.radial(bulb, 25 * k, [[0, shade(look.heat, 0.45)], [0.5, look.heat], [1, shade(look.heat, -0.4)]], add(bulb, LIT, 11 * k)), stroke: look.edge, width: 1.2 });
  g.rect(x - 4.8 * k, tip, 9.6 * k, bulb[1] - tip, { r: [4.8 * k, 4.8 * k, 0, 0], fill: g.linear([x - 5 * k, 0], [x + 5 * k, 0], [[0, shade(look.heat, -0.1)], [0.35, shade(look.heat, 0.22)], [1, shade(look.heat, -0.25)]]) });
  g.line([[x - r * 0.55, tubeTop + 12 * k], [x - r * 0.55, bulb[1] - 30 * k]], { stroke: glint(look), thick: 2.2 * k, alpha: 0.75 }).ellipse(add(bulb, LIT, 13 * k), 6 * k, 4 * k, { fill: glint(look), alpha: 0.8 }, -0.7);
}
/** A glass kitchen thermometer to stand in a pot. at: the tip of its bulb. { rot, long, value, from, to, numerals: true, s } */
export function probe(g, look, { at = [0, 0], rot = 0, long = 420, value = 20, from = 0, to = 200, step = 20, s = 1, numerals = true } = {}) {
  g.with({ at, rot, scale: s }, () => {
    const Y = (T) => -70 - ((T - from) / (to - from)) * (long - 120), r = 15;
    g.rect(-r, -long, 2 * r, long - 14, { r, fill: g.linear([-r, 0], [r, 0], [[0, mix(look.water, look.white, 0.4)], [0.35, look.white], [1, mix(look.water, look.white, 0.45)]]), stroke: look.edge, width: 1.2 }).circle([0, -long - 7], 9, { stroke: look.edge, thick: 5 }).circle([0, -long - 7], 9, { stroke: look.water, thick: 3 });
    g.rect(-9, -44, 18, 44, { r: 9, fill: g.linear([-9, 0], [9, 0], roundStops(look.heat)), stroke: look.edge, width: 1.1 }).rect(-2.6, Y(value), 5.2, -30 - Y(value), { fill: look.heat });
    for (let T = from; T <= to; T += step / 4) { const big = (T - from) % step === 0; g.line([[r - 1, Y(T)], [r - (big ? 9 : 5), Y(T)]], { stroke: look.ink, width: big ? 1.3 : 0.8, cap: "butt" }); if (big && numerals) g.type(String(T), [r + 7, Y(T) + 1], 19, { fill: look.ink, anchor: "start" }); }
    g.line([[-8, -long + 16], [-8, -60]], { stroke: glint(look), thick: 2.4, alpha: 0.7 });
  });
}

// ---- Fire
/** One gas flame, its foot at `at`. { h, w, lean } */
export const flameShape = ([x, y], h, w, lean = 0) => [...cubic([x - w * 0.42, y], [x - w * 0.75, y - h * 0.35], [x - w * 0.12 + lean * 0.4, y - h * 0.62], [x + lean, y - h], 14), ...cubic([x + lean, y - h], [x + w * 0.2 + lean * 0.4, y - h * 0.6], [x + w * 0.75, y - h * 0.35], [x + w * 0.42, y], 14)];
export function flames(g, look, { x0, x1, y, h = 40, n = 9, t = 0, on = 1 } = {}) {
  if (on <= 0.02) return; const w = ((x1 - x0) / n) * 1.05;
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n), k = on * (0.86 + 0.16 * wobble(t * 7 + i * 5.3, i)), lean = 4 * wobble(t * 4 + i * 3.1, i + 40), out = (i - (n - 1) / 2) / n * h * 0.5; g.poly(flameShape([x, y], h * k, w, lean + out), { fill: g.linear([0, y], [0, y - h * k], [[0, look.flame], [0.6, mix(look.flame, look.water, 0.4)], [1, alpha(look.water, 0.25)]]), stroke: look.flame, width: 0.9 }).poly(flameShape([x, y], h * k * 0.52, w * 0.52, (lean + out) * 0.4), { fill: mix(look.water, look.white, 0.75), alpha: 0.95 }); }
}
/** A gas ring with an iron stand. at: the middle of the top of the stand, where a pot sits. It is 92 tall. { r: half its width, on: 0 to 1, t } */
export function burner(g, look, { at = [0, 0], r = 190, on = 1, t = 0, shadow, part: which } = {}) {
  const H = 92, leg = (e) => [[e * r, 0], [e * r, 12], [e * (r - 16), 12], [e * (r - 4), H], [e * (r + 12), H], [e * (r + 4), 10], [e * (r + 4), 0]];
  if (shadow || which === "shadow") cast(g, look, [leg(-1), leg(1), [[-r, 0], [r, 0], [r, 12], [-r, 12]], [[-r * 0.56, 52], [r * 0.56, 52], [r * 0.56, 70], [-r * 0.56, 70]], [[-20, 66], [20, 66], [20, H], [-20, H]]].map((s) => s.map((p) => add(p, at))), { by: shadow || [10, 12] });
  if (which === "shadow") return;
  g.with({ at }, () => {
    const c = r * 0.56, pipe = (x, y, w, h, col, rr = 0) => g.rect(x, y, w, h, { r: rr, fill: g.linear([0, y], [0, y + h], [[0, shade(col, 0.3)], [0.35, col], [1, shade(col, -0.35)]]), stroke: look.edge, width: 1.1 });
    pipe(-20, 66, 40, H - 66, look.iron); pipe(-c, 52, c * 2, 18, look.butter, 6);
    flames(g, look, { x0: -c * 0.96, x1: c * 0.96, y: 53, h: 44, n: 11, t, on });
    for (const e of [-1, 1]) g.poly(leg(e), { fill: g.linear([e * r - 14, 0], [e * r + 14, 0], roundStops(look.iron)), stroke: look.edge, width: 1.1 });
    pipe(-r - 14, 0, r * 2 + 28, 12, look.iron, 4);
  });
}
/** Water or air going round: warm up the middle, cool down the sides. box: [x0, y0, x1, y1]. { turns: rolls side by side (2), loops: one inside another, n: arrows on each, speed, thick, hot, cold: colors }
 *  Or give `paths`, closed loops of points in the order the water runs, each starting where it is warmest, to send it round something. */
export function currents(g, look, { box, paths, t = 0, turns = 2, speed = 0.12, loops = 3, n = 6, thick = 8, hot = look.heat, cold = shade(look.water, -0.5), alpha: a = 1 } = {}) {
  const lanes = [];
  if (paths) for (const p of paths) { const ring = [...p, p[0]]; lanes.push({ pt: (u) => along(ring, ((u % 1) + 1) % 1).p, heat: (u) => (u < 0.85 ? 1 - smooth(part(u, 0.22, 0.5)) : smooth(part(u, 0.85, 1))), k: 0.75 }); }
  else { const [x0, y0, x1, y1] = box, W = (x1 - x0) / turns, H = y1 - y0; for (let r = 0; r < turns; r++) for (let j = 0; j < loops; j++) {
    const k = 0.9 - j * 0.25, c = [x0 + W * (r + 0.5), y0 + H / 2], up = r % 2 ? -1 : 1, sq = (v) => Math.sign(v) * Math.abs(v) ** 0.72; // warm water rises on the side toward the middle of the pair
    lanes.push({ pt: (u) => add(c, [up * sq(Math.sin(u * TAU)) * (W / 2) * k, sq(Math.cos(u * TAU)) * (H / 2) * k]), heat: (u) => smooth(part(0.5 + 0.5 * Math.sin(u * TAU + 0.5), 0.25, 0.85)), k });
  } }
  lanes.forEach(({ pt, heat, k }, j) => {
    const round = range(41, (i) => pt(i / 40)), L = round.reduce((a, p, i) => a + (i ? dist(p, round[i - 1]) : 0), 0), tip = (thick * 2) / L, hue = (u) => mix(cold, hot, heat(((u % 1) + 1) % 1));
    for (let i = 0; i < n; i++) {
      const u0 = (((i + hash(j, 3)) / n + t * speed * (1.6 - 0.6 * k)) % 1 + 1) % 1, len = Math.max(tip * 1.6, (0.55 + 0.2 * hash(i + j * 7, 5)) / n), N = 22, pts = range(N + 1, (m) => pt(u0 - tip - (len - tip) * (1 - m / N))), n1 = (m) => perp(unit(sub(pts[Math.min(N, m + 1)], pts[Math.max(0, m - 1)])));
      const edge = (e) => pts.map((p, m) => add(p, n1(m), e * thick * 0.3 * (m / N) ** 0.6)), head = pt(u0), wing = perp(unit(sub(head, pts[N]))), barb = (e) => add(pts[N], wing, e * thick * 0.92);
      g.poly([...edge(1), barb(1), head, barb(-1), ...edge(-1).reverse()], { fill: g.linear(pts[0], pts[N], [[0, alpha(hue(u0 - len), 0)], [0.4, alpha(hue(u0 - len * 0.6), 0.8)], [1, hue(u0)]]), alpha: a });
    }
  });
}
/** Bubbles rising through box: [x0, y0, x1, y1]. { n, r: the largest, t, speed } */
export function bubbles(g, look, { box, n = 24, r = 8, t = 0, speed = 0.5, alpha: a = 1, color = look.white } = {}) {
  const [x0, y0, x1, y1] = box;
  for (let i = 0; i < n; i++) { const u = (hash(i, 61) + t * speed * (0.7 + 0.6 * hash(i, 62))) % 1, p = [lerp(x0, x1, hash(i, 63)) + 6 * Math.sin(u * 14 + i), lerp(y1, y0, u)], q = r * (0.35 + 0.65 * hash(i, 64)) * (0.55 + 0.45 * u), k = a * smooth(part(u, 0, 0.08)) * smooth(part(u, 1, 0.94)); g.circle(p, q, { fill: alpha(color, 0.4), stroke: color, width: 1.2, alpha: k }).circle(add(p, LIT, q * 0.45), q * 0.22, { fill: color, alpha: k }); }
}
/** Steam rising from at. { h: how high, w: how wide the pot is, n: wisps } */
export function steam(g, look, { at = [0, 0], w = 200, h = 260, n = 4, t = 0, alpha: a = 1, color = look.white } = {}) {
  for (let i = 0; i < n; i++) {
    const x = at[0] + ((i + 0.5) / n - 0.5) * w, ph = i * 1.9, H = h * (0.7 + 0.3 * hash(i, 71)), line = range(25, (j) => { const u = j / 24; return [x + Math.sin(u * 5.2 - t * 1.3 + ph) * 26 * u + 10 * u * spread(i, 72), at[1] - u * H]; });
    const wide = (u) => 15 * Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.7 * (1 - 0.3 * u), side = (e) => line.map((p, j) => add(p, perp(unit(sub(line[Math.min(24, j + 1)], line[Math.max(0, j - 1)]))), e * wide(j / 24)));
    g.poly([...side(1), ...side(-1).reverse()], { fill: g.linear([0, at[1]], [0, at[1] - H], [[0, alpha(color, 0)], [0.25, alpha(color, 0.75)], [1, alpha(color, 0)]]), alpha: a });
  }
}

// ---- Vessels, seen from the side and a little from above. Usually cut in half so you can see in.
const wallOf = (r0, r1, h, c) => [[r0, -h], ...range(5, (i) => [lerp(r0, r1 + ((r0 - r1) * c) / h, (i + 1) / 6), lerp(-h, -c, (i + 1) / 6)]), ...cubic([r1 + ((r0 - r1) * c) / h, -c], [r1, -c * 0.4], [r1 - c * 0.4, 0], [r1 - c, 0], 12), [0, 0]];
/** Ready shapes for vessel(). side: half the outline, from the rim [r, -h] down to the middle of the base [0, 0]. */
export const POT = { side: wallOf(232, 226, 306, 34), wall: 9, metal: "copper", handle: 0, ears: true }, SAUCEPAN = { side: wallOf(190, 172, 190, 40), wall: 8, metal: "copper", handle: 300 }, PAN = { side: wallOf(286, 236, 74, 26), wall: 12, metal: "iron", handle: 340 };
export const BOWL = { side: [...range(22, (i) => { const a = (i / 21) * Math.PI * 0.43; return [232 * Math.cos(a) ** 0.8, -176 + 173 * Math.sin(a)]; }), [62, 0], [0, 0]], wall: 8, metal: "copper", handle: 0 }, TIN = { side: wallOf(214, 190, 150, 8), wall: 5, metal: "iron", handle: 0 };
const TILT = 0.1, both = (h) => [...h, ...[...h].reverse().slice(1).map(([x, y]) => [-x, y])];
const inset = (side, w) => side.map((p, i) => { if (!i) return [p[0] - w, p[1]]; if (i === side.length - 1) return [0, p[1] - w]; const d = unit(sub(side[i + 1], side[i - 1])), n = [d[1], -d[0]]; return add(p, n[0] > 0 ? n.map((v) => -v) : n, w); }).map((p) => [Math.max(0, p[0]), p[1]]);
const over = (r, y, ry, n = 32) => range(n + 1, (i) => [r * Math.cos((i / n) * Math.PI), y - ry * Math.sin((i / n) * Math.PI)]); // the far half of a rim, right to left
const armAt = ({ side, handle }, u) => [side[0][0] - 44 + u * (handle + 30), side[0][1] + 40 - 46 * smooth(u * 0.5) - 10 * u];
/** A point on top of a vessel's long handle, for standing things on it. u: 0 at the pan to 1 at the tip. Takes the same at, shape and flip as vessel(). */
export const onHandle = ({ at = [0, 0], shape = PAN, flip = false } = {}, u) => { const p = armAt(shape, lerp(0.16, 1, u)); return add(at, [flip ? -p[0] : p[0], p[1] - 13 + 5 * Math.sin(lerp(0.16, 1, u) * Math.PI)]); };
/** A pot, pan or bowl. at: the middle of its base. shape: POT, SAUCEPAN, PAN, BOWL, TIN or your own { side, wall, metal, handle }.
 *  { part, cut: true for a section or false for the whole outside, color, flip: true puts the handle on the left, shadow,
 *    warmth: 0 to 1 shows heat coming up through the base     grip: (u) => a color, to show how hot the handle is from the pan (0) to its tip (1) } */
export function vessel(g, look, { at = [0, 0], shape = POT, part: which, cut = true, color = look[shape.metal] ?? look.copper, flip = false, shadow, warmth = 0, grip: tint } = {}) {
  const { side, wall, handle, ears } = shape, [R, top] = side[0], inner = inset(side, wall), e = flip ? -1 : 1, ry = R * TILT, arm = range(25, (i) => [armAt(shape, i / 24), 13 - 5 * Math.sin((i / 24) * Math.PI) + i / 12]), tip = arm.at(-1), ear = (d) => [[R - 14, 25], ...range(11, (i) => polar(10, -Math.PI / 2 + (i / 10) * Math.PI, [R + 27, 35])), [R - 14, 45]].map(([x, y]) => [d * x, top + y]), grip = [...arm.map(([p, w]) => [p[0], p[1] - w]), ...range(9, (i) => add(tip[0], polar(tip[1], -Math.PI / 2 + (i / 8) * Math.PI))), ...[...arm].reverse().map(([p, w]) => [p[0], p[1] + w])].map(([x, y]) => [e * x, y]);
  if (which !== "front") {
    if (shadow || which === "shadow") cast(g, look, [[...both(side), ...over(R, top, ry).reverse()], ...(handle ? [grip] : []), ...(ears ? [ear(1), ear(-1)] : [])].map((s) => s.map((p) => add(p, at))), { by: shadow || undefined });
    if (which === "shadow") return;
    g.with({ at }, () => {
      if (ears) for (const d of [-1, 1]) g.poly(ear(d), { fill: g.linear([0, top + 24], [0, top + 46], [[0, shade(look.iron, 0.4)], [0.45, look.iron], [1, shade(look.iron, -0.35)]]), stroke: look.edge, width: 1.2 });
      if (handle) { const iron = g.linear([0, top - 8], [0, top + 48], [[0, shade(look.iron, 0.32)], [0.45, look.iron], [1, shade(look.iron, -0.35)]]); g.poly(grip, { fill: tint ? g.linear([e * (R - 14), 0], [e * tip[0][0], 0], range(9, (i) => [i / 8, tint(i / 8)])) : iron, stroke: look.edge, width: 1.2 }).ellipse([e * (tip[0][0] - 8), tip[0][1]], 9, 5.5, { fill: look.ground, stroke: look.edge, width: 1 }); }
      if (!cut) return;
      const lining = shape.metal === "copper" ? mix(color, look.white, 0.42) : color;
      g.poly([...over(R, top, ry), ...both(side).reverse().slice(1, -1)], { fill: g.linear([-R, 0], [R, 0], hollowStops(lining)) });
      g.poly(band(over(R, top, ry), over(R - wall, top, ry * (1 - wall / R))), { fill: shade(color, 0.3), stroke: look.edge, width: 1.1 });
      g.line([over(R * 0.985, top + 42, ry), over(R * 0.98, top + 46, ry)].slice(0, side[0][1] < -120 ? 1 : 0), { stroke: look.edge, width: 0.8, alpha: 0.25 });
    });
  }
  if (which !== "back") g.with({ at }, () => {
    if (cut) {
      const ring = [...both(side), ...both(inner).reverse()], c = shade(color, color === look.iron ? 0.22 : 0.18);
      g.poly(ring, { fill: warmth > 0 ? g.linear([0, 0], [0, top], [[0, mix(c, look.heat, warmth * 0.85)], [0.5 * Math.min(1, 90 / -top), mix(c, look.yolk, warmth * 0.4)], [Math.min(1, 160 / -top), c]]) : c }).hatch(ring, { stroke: shade(color, -0.5), gap: 9, width: 0.8, alpha: 0.6 }).poly(ring, { stroke: look.edge, width: 1.3 });
      if (handle) for (const y of [32, 47]) g.circle([e * lerp(R, side.find((p) => p[1] > top + 40)[0], 0.8), top + y], 4.2, { fill: look.butter, stroke: look.edge, width: 0.9 });
    } else {
      const low = side.findIndex((p) => p[1] > -1), base = side[low][0], body = [...both(side.slice(0, low + 1)).slice(0, low + 1), ...over(base, 0, -base * TILT * 0.6).slice(1, -1), ...side.slice(0, low + 1).reverse().map(([x, y]) => [-x, y])];
      g.poly([...body, ...over(R, top, -ry).reverse()], { fill: g.linear([-R, 0], [R, 0], roundStops(color)), stroke: look.edge, width: 1.3 });
      g.ellipse([0, top], R, ry, { fill: shade(color, 0.32), stroke: look.edge, width: 1.2 }).ellipse([0, top], R - wall, ry * (1 - wall / R), { fill: g.linear([-R, 0], [R, 0], hollowStops(mix(color, look.white, 0.3))), stroke: look.edge, width: 1 });
      if (handle) for (const x of [-9, 9]) g.circle([e * (R - 26) + x, top + 40], 4.6, { fill: look.butter, stroke: look.edge, width: 0.9 });
    }
  });
}
/** What is in a cut vessel. level: how far up from the base. Draw it after part "back". `veil` alone tints things lying in it: draw that after them. */
export function liquid(g, look, { at = [0, 0], shape = POT, level = 200, color = look.water, alpha: a = 0.92, veil = 0, t = 0, still = false } = {}) {
  const inner = inset(shape.side, shape.wall), i = inner.findIndex((p) => p[1] > -level), k = i > 0 ? part(-level, inner[i - 1][1], inner[i][1]) : 0, r = i > 0 ? lerp(inner[i - 1][0], inner[i][0], k) : inner[0][0], ry = r * TILT, below = [[r, -level], ...inner.slice(Math.max(1, i))];
  g.with({ at }, () => {
    const top = range(41, (j) => { const x = lerp(-r, r, j / 40); return [x, -level + (still ? 0 : 2.2 * Math.sin(x * 0.045 + t * 2.4) * Math.sin(x * 0.017 - t * 1.3))]; }), face = [...both(below), ...top.slice(1, -1)];
    if (veil) return g.poly(face, { fill: color, alpha: veil });
    g.ellipse([0, -level], r, ry, { fill: mix(color, look.white, 0.45), alpha: a }).line(over(r, -level, ry), { stroke: shade(color, -0.35), width: 1 });
    g.poly(face, { fill: g.linear([0, -level], [0, 0], [[0, shade(color, 0.16)], [1, shade(color, -0.16)]]), alpha: a }).line(top, { stroke: glint(look), width: 1.8, alpha: 0.9 });
  });
}
/** A glass jar. at: the middle of its base. 280 wide and 400 tall, open at the top, with a neck that lets an egg through. { part, level, color: what fills it, lid: 0 off to 1 on, shadow, t } */
export const JAR = { r: 140, h: 400, neck: 116, lip: 34 };
export function jar(g, look, { at = [0, 0], part: which, level = 300, color = look.clear, fill: a = 0.8, lid = 0, shadow, t = 0, s = 1 } = {}) {
  const { r, h, neck, lip } = JAR, out = [[neck, -h], [neck, -h + lip], ...cubic([neck, -h + lip], [neck + 4, -h + 58], [r, -h + 58], [r, -h + 104], 12), ...cubic([r, -30], [r, -6], [r - 8, 0], [r - 34, 0], 10), [0, 0]], inn = inset(out, 9), shape = { side: out, wall: 9 };
  if (which !== "front") {
    if (shadow || which === "shadow") { const all = [...over(neck, -h, neck * TILT), ...both(out).reverse()].map((p) => add(at, p, s)); cast(g, look, [all], { by: shadow || undefined }); g.poly(all, { fill: g.env.wall ?? look.ground }); } if (which === "shadow") return;
    g.with({ at, scale: s }, () => { g.poly([...over(neck, -h, neck * TILT), ...both(out).reverse()], { fill: g.linear([-r, 0], [r, 0], [[0, mix(look.water, look.white, 0.2)], [0.3, mix(look.water, look.white, 0.72)], [1, mix(look.water, look.white, 0.4)]]), alpha: 0.62 }); if (level > 0) liquid(g, look, { shape, level, color, alpha: a, t }); });
  }
  if (which !== "back") g.with({ at, scale: s }, () => {
    const glass = mix(look.water, look.white, 0.62);
    g.poly([...both(out), ...both(inn).reverse()], { fill: glass, alpha: 0.75 }).line([...over(neck, -h, neck * TILT), ...[...both(out)].reverse(), [neck, -h]], { stroke: look.edge, width: 1.3 }).line(both(inn), { stroke: look.edge, width: 0.8, alpha: 0.55 });
    g.ellipse([0, -h], neck, neck * TILT, { stroke: look.edge, width: 1.2 }).ellipse([0, -h], neck - 9, (neck - 9) * TILT, { stroke: look.edge, width: 0.9, alpha: 0.6 });
    g.line([[-r + 24, -h + 122], [-r + 24, -70]], { stroke: glint(look), thick: 9, alpha: 0.75 }).line([[-r + 24, -52], [-r + 24, -44]], { stroke: glint(look), thick: 9, alpha: 0.75 }).line([[r - 20, -h + 140], [r - 20, -120]], { stroke: glint(look), thick: 4, alpha: 0.5 });
    if (lid > 0) { const y = -h - 24 - (1 - lid) * 260; g.with({ alpha: smooth(lid * 2.4) }, () => { g.rect(-neck - 7, y, neck * 2 + 14, 42, { r: [9, 9, 3, 3], fill: g.linear([-neck, 0], [neck, 0], roundStops(look.butter)), stroke: look.edge, width: 1.3 }); g.line(range(31, (i) => { const x = (neck + 3) * Math.sin(((i / 30) * 2 - 1) * 1.5); return [[x, y + 13], [x, y + 37]]; }), { stroke: shade(look.butter, -0.5), width: 0.8, alpha: 0.6 }).line([[-neck - 4, y + 9], [neck + 4, y + 9]], { stroke: shade(look.butter, 0.6), width: 1.4 }); }); }
  });
}
/** A wooden shelf on the wall, seen from the front. Its top is at y. { x0, x1, y, brackets: how many } */
export function shelf(g, look, { x0, x1, y, thick = 24, brackets = 2, shadow = [14, 22], part: which } = {}) {
  const B = range(brackets, (i) => lerp(x0, x1, brackets > 1 ? 0.16 + (0.68 * i) / (brackets - 1) : 0.5)), slab = [[x0, y], [x1, y], [x1, y + thick], [x0, y + thick]], arm = (x) => [[x - 9, y + thick], [x + 9, y + thick], [x + 9, y + thick + 50], [x, y + thick + 62], [x - 9, y + thick + 50]];
  if (shadow || which === "shadow") cast(g, look, [slab, ...B.map(arm)], { by: shadow || undefined }); if (which === "shadow") return;
  for (const x of B) g.poly(arm(x), { fill: g.linear([x - 9, 0], [x + 9, 0], roundStops(look.iron)), stroke: look.edge, width: 1.1 }).circle([x, y + thick + 42], 3, { fill: look.butter, stroke: look.edge, width: 0.8 });
  g.poly(slab, { fill: g.linear([0, y], [0, y + thick], [[0, shade(look.wood, 0.26)], [0.2, look.wood], [1, shade(look.wood, -0.24)]]) });
  g.with({ clip: slab }, () => { for (let i = 0; i < 5; i++) g.line(range(40, (j) => { const x = lerp(x0, x1, j / 39); return [x, y + thick * (0.24 + i * 0.16) + 1.6 * wobble(x * 0.013 + i * 9, i)]; }), { stroke: shade(look.wood, -0.45), width: 0.8, alpha: 0.45 }); });
  g.poly(slab, { stroke: look.edge, width: 1.3 });
}

// ---- Tools
/** A balloon whisk. at: the tip of its wires. It points down at rot 0 and is 520 long. { spin: turns it about its handle, in radians } */
export function whisk(g, look, { at = [0, 0], rot = 0, s = 1, spin = 0, color = look.copper, shadow } = {}) {
  const loop = (a) => { const c = Math.sin(a), w = 78; return [...cubic([5 * c, -250], [w * 0.5 * c, -190], [w * c, -130], [w * c, -72], 14), ...cubic([w * c, -72], [w * c, -20], [w * 0.5 * c, 0], [0, 0], 14)]; }, wires = range(8, (i) => (i / 8) * TAU + spin), hand = [[-15, -262], [15, -262], [20, -330], [22, -430], [17, -500], [8, -516], [-8, -516], [-17, -500], [-22, -430], [-20, -330]];
  if (shadow) { const put = (p) => add(at, turn(p, rot), s), k = mix(g.env.wall ?? look.ground, look.shadow, 0.27); g.with({ at: shadow }, () => { for (const a of wires) g.line(loop(a).map(put), { stroke: k, thick: 4.4 * s }); g.poly(hand.map(put), { fill: k }); }); }
  g.with({ at, rot, scale: s }, () => {
    for (const a of wires.filter((q) => Math.cos(q) < 0)) g.line(loop(a), { stroke: look.edge, thick: 5.4 }).line(loop(a), { stroke: shade(color, -0.25), thick: 3.6 });
    for (const a of wires.filter((q) => Math.cos(q) >= 0)) g.line(loop(a), { stroke: look.edge, thick: 6 }).line(loop(a), { stroke: shade(color, 0.08), thick: 4.2 }).line(loop(a).map((p) => add(p, [-0.9, 0])), { stroke: shade(color, 0.6), thick: 1.2 });
    g.poly(through(hand, 5, true), { fill: g.linear([-22, 0], [22, 0], roundStops(look.wood)), stroke: look.edge, width: 1.2 }).rect(-14, -270, 28, 26, { r: 4, fill: g.linear([-14, 0], [14, 0], roundStops(color)), stroke: look.edge, width: 1.1 });
  });
}
/** A wooden spoon. at: the tip of its bowl. Points down at rot 0, 520 long. { side: true to see it edge on } */
export function spoon(g, look, { at = [0, 0], rot = 0, s = 1, side = false, color = look.wood, shadow } = {}) {
  const w = side ? 13 : 44, head = [...cubic([0, 0], [w * 0.8, 0], [w, -34], [w, -62], 12), ...cubic([w, -62], [w, -100], [12, -122], [9, -150], 12), [8, -330], [11, -500], [6, -516], [-6, -516], [-11, -500], [-8, -330], ...cubic([-9, -150], [-12, -122], [-w, -100], [-w, -62], 12), ...cubic([-w, -62], [-w, -34], [-w * 0.8, 0], [0, 0], 12)];
  if (shadow) cast(g, look, [head.map((p) => add(at, turn(p, rot), s))], { by: shadow });
  g.with({ at, rot, scale: s }, () => { g.poly(head, { fill: g.linear([-w, 0], [w, 0], roundStops(color)), stroke: look.edge, width: 1.3 }); if (!side) g.ellipse([0, -62], w * 0.72, 46, { fill: g.linear([-w, 0], [w, 0], hollowStops(color)), stroke: look.edge, width: 0.8, alpha: 0.75 }); g.line([[[-3, -170], [-2, -480]], [[3, -150], [4, -440]]], { stroke: shade(color, -0.45), width: 0.8, alpha: 0.5 }); });
}

// ---- Food
/** Rounded cells that fill box and touch along thin walls: bubbles in foam or dough, or the cells of a vegetable. Gives a list of { at, shape }.
 *  { gap: about how far apart, wall: thickness between them, uneven: 0 to 1, round: 0 packed tight to 1 all circles, seed, size: (p) => 0 to 1 to shrink some } */
export function cells([x0, y0, x1, y1], { gap = 40, wall = 4, uneven = 0.6, round = 0, seed = 1, size } = {}) {
  const key = [x0, y0, x1, y1, gap, wall, uneven, round, seed].join(); if (!size && kept.has(key)) return kept.get(key);
  const nx = Math.ceil((x1 - x0) / gap) + 2, ny = Math.ceil((y1 - y0) / (gap * 0.87)) + 2, site = (i, j) => [x0 + (i - 0.5 + (j % 2 ? 0.5 : 0) + 0.42 * uneven * spread(i + j * 97, seed)) * gap, y0 + (j - 0.5) * gap * 0.87 + 0.42 * uneven * spread(i + j * 97, seed + 1) * gap], out = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = site(i, j); let poly = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((d) => add(c, d, gap));
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) if (di || dj) { const q = site(i + di, j + dj), m = P(c, q, 0.5), n = unit(sub(q, c)), lim = dot(sub(m, c), n) - wall / 2, next = []; poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length], da = dot(sub(a, c), n) - lim, db = dot(sub(b, c), n) - lim; if (da <= 0) next.push(a); if (da * db < 0) next.push(P(a, b, da / (da - db))); }); poly = next; if (!poly.length) break; }
    if (poly.length > 2) { const mids = poly.flatMap((a, k) => { const b = poly[(k + 1) % poly.length]; return [P(a, b, 0.25), P(a, b, 0.75)]; }), z = size ? size(c) : 1, curve = through(mids, 4, true), m = curve.reduce((a, p) => a + dist(c, p), 0) / curve.length; out.push({ at: c, shape: curve.map((p) => P(c, p, z * lerp(1, m / dist(c, p), round))) }); }
  }
  if (!size) { if (kept.size > 60) kept.clear(); kept.set(key, out); } return out;
}
const kept = new Map();
/** A round of dough on a board. at: the middle of its base. { r, h, puff: 0 flat to 1 risen, cut: true shows the bubbles inside } */
export function dough(g, look, { at = [0, 0], r = 190, h = 150, puff = 0, cut = false, color = look.dough, shadow } = {}) {
  const H = h * (0.78 + 0.66 * puff), W = r * (0.9 + 0.14 * puff), shape = [...cubic([-W * 0.84, 0], [-W * 1.18, -H * 0.1], [-W * 0.98, -H], [0, -H], 22), ...cubic([0, -H], [W * 0.98, -H], [W * 1.18, -H * 0.1], [W * 0.84, 0], 22)];
  if (shadow) cast(g, look, [shape.map((p) => add(p, at))], { by: shadow });
  g.with({ at }, () => {
    g.poly(shape, { fill: g.radial([0, -H * 0.4], W * 1.15, [[0, shade(color, 0.45)], [0.5, color], [1, shade(color, -0.26)]], [-W * 0.35, -H * 0.75]), stroke: look.edge, width: 1.3 });
    g.with({ clip: shape }, () => {
      if (cut) { const skin = shape.map((p) => [p[0] * 0.955, p[1] * 0.955 - H * 0.012]); g.poly(skin, { fill: shade(color, 0.3) });
        g.with({ clip: skin }, () => { for (const c of cells([-W, -H, W, 0], { gap: 22 + 18 * puff, wall: 6 - 3 * puff, uneven: 0.95, round: 0.62, size: (p) => 0.14 + 0.9 * puff ** 0.7 * (0.42 + 0.58 * hash(Math.round(p[0] * 3 + p[1] * 7), 3)) })) g.poly(c.shape, { fill: shade(color, -0.3) }).with({ clip: c.shape }, () => g.poly(c.shape.map((p) => add(p, [4, 6])), { fill: shade(color, -0.08) })).poly(c.shape, { stroke: shade(color, -0.45), width: 0.8, alpha: 0.8 }); });
        g.poly(skin, { stroke: shade(color, -0.35), width: 0.8, alpha: 0.6 }); }
      else { g.line(cubic([-W * 0.62, -H * 0.5], [-W * 0.3, -H * 0.86], [W * 0.1, -H * 0.84], [W * 0.34, -H * 0.6], 20), { stroke: shade(color, 0.7), thick: 7, alpha: 0.5 }); for (let i = 0; i < 90; i++) g.circle([W * spread(i, 81), -H * hash(i, 82) ** 0.6], 0.8 + 2 * hash(i, 83), { fill: look.white, alpha: 0.75 }); g.line([cubic([-W * 0.2, -H * 0.3], [0, -H * 0.42], [W * 0.3, -H * 0.4], [W * 0.56, -H * 0.2], 20), cubic([W * 0.1, -H * 0.2], [W * 0.2, -H * 0.26], [W * 0.3, -H * 0.24], [W * 0.4, -H * 0.14], 12)], { stroke: shade(color, -0.4), width: 1.2, alpha: 0.5 }); }
    });
  });
}
/** A slice of bread. at: its middle. About 300 wide. { s, rot, toast: degrees its face has reached (20 is plain bread) } */
export function slice(g, look, { at = [0, 0], s = 1, rot = 0, toast = 20, shadow } = {}) {
  const half = [[0, -122], [70, -128], [126, -118], [146, -78], [128, -36], [120, 20], [122, 96], [110, 120], [0, 122]], out = through([...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])], 8, true), crumb = out.map((p) => [p[0] * 0.93, p[1] * 0.92 + 1]);
  if (shadow) cast(g, look, [out.map((p) => add(at, turn(p, rot), s))], { by: shadow });
  g.with({ at, rot, scale: s }, () => {
    const face = browned(look, toast, mix(look.dough, look.white, 0.5)); g.poly(out, { fill: g.linear([-150, -130], [150, 130], [[0, shade(look.crust, 0.3)], [1, look.crust]]), stroke: look.edge, width: 1.3 }).poly(crumb, { fill: face });
    g.with({ clip: crumb }, () => { for (let i = 0; i < 170; i++) { const p = [140 * spread(i, 91), 125 * spread(i, 92)], r = 1.4 + 6.5 * hash(i, 93) ** 3; g.ellipse(p, r * 1.35, r, { fill: shade(face, -0.24), alpha: 0.75 }, 3 * hash(i, 94)); } }); g.poly(crumb, { stroke: shade(look.crust, 0.2), width: 1, alpha: 0.7 });
  });
}
/** A small cucumber lying along x. at: its middle. { long, r, cut: 0 whole to 1 its near end sliced off, soak: 0 fresh to 1 pickled } */
export function cucumber(g, look, { at = [0, 0], rot = 0, s = 1, long = 260, r = 40, cut = 1, soak = 0, shadow } = {}) {
  const L = long / 2, skin = mix(look.leaf, mix(look.leaf, look.butter, 0.45), soak), flesh = mix(mix(look.leaf, look.white, 0.72), mix(look.leaf, look.butter, 0.55), soak), end = L - r * 0.3, shape = [...cubic([end, -r], [L * 0.3, -r * 1.12], [-L * 0.6, -r * 1.05], [-L, -r * 0.2], 20), ...cubic([-L, -r * 0.2], [-L * 1.06, r * 0.5], [-L * 0.7, r], [end, r], 20), ...range(13, (i) => [end + r * 0.42 * Math.sin((i / 12) * Math.PI), r * Math.cos((i / 12) * Math.PI)])];
  if (shadow) cast(g, look, [shape.map((p) => add(at, turn(p, rot), s))], { by: shadow });
  g.with({ at, rot, scale: s }, () => {
    g.poly(shape, { fill: g.linear([0, -r], [0, r], [[0, shade(skin, 0.1)], [0.25, shade(skin, 0.35)], [0.55, skin], [1, shade(skin, -0.38)]]), stroke: look.edge, width: 1.3 });
    g.with({ clip: shape }, () => { for (let i = 0; i < 6; i++) g.line(range(20, (j) => [lerp(-L, end, j / 19), r * (-0.75 + i * 0.3) * (1 - (1 - j / 19) ** 4 * 0.8)]), { stroke: shade(skin, 0.4), thick: 2.4, alpha: 0.35, dash: [30, 9, 12, 9] }); for (let i = 0; i < 34; i++) g.circle([lerp(-L * 0.9, end * 0.9, hash(i, 96)), r * 0.85 * spread(i, 97)], 2.4, { fill: shade(skin, 0.5), stroke: shade(skin, -0.4), width: 0.7 }); });
    if (cut) { g.ellipse([end, 0], r * 0.42, r, { fill: flesh, stroke: look.edge, width: 1.2 }).ellipse([end, 0], r * 0.36, r * 0.88, { stroke: shade(flesh, -0.25), width: 1 }); for (let i = 0; i < 10; i++) { const p = [end + r * 0.2 * Math.cos((i / 10) * TAU), r * 0.5 * Math.sin((i / 10) * TAU)]; g.ellipse(p, 2.6, 4.4, { fill: mix(flesh, look.white, 0.7), stroke: shade(flesh, -0.35), width: 0.7 }); } }
  });
}
/** A sprig of dill. at: the foot of its stem. { h, rot, s } */
export function dill(g, look, { at = [0, 0], h = 200, rot = 0, s = 1, color = look.leaf } = {}) {
  g.with({ at, rot, scale: s }, () => { const stem = range(21, (i) => [9 * Math.sin(i * 0.16), (-h * i) / 20]), hair = []; for (let i = 5; i < 21; i++) for (const e of [-1, 1]) { const L = 46 * Math.sin(Math.PI * (0.25 + (i / 20) * 0.7)), a = -Math.PI / 2 + e * (0.95 - i * 0.018), tip = add(stem[i], polar(L, a)); hair.push([stem[i], tip]); for (let j = 1; j < 5; j++) for (const f of [-1, 1]) { const m = P(stem[i], tip, j / 5); hair.push([m, add(m, polar(L * 0.3, a + f * 0.6))]); } } g.line(hair, { stroke: shade(color, -0.1), thick: 2 }).line(stem, { stroke: shade(color, -0.25), thick: 4 }).line(hair.filter((_, i) => i % 3 === 0), { stroke: shade(color, 0.3), thick: 1.2 }); });
}
/** A crystal of salt or sugar: a small cube. r: half its width. { rot, color } */
export function crystal(g, look, { at = [0, 0], r = 10, rot = 0, color = look.white, alpha: a = 1 } = {}) {
  const q = (d) => polar(r, rad(d) + rot, at), c = at, tone = [0.3, -0.06, -0.2]; [[210, 270, 330], [330, 30, 90], [90, 150, 210]].forEach((d, i) => g.poly([c, ...d.map(q)], { fill: i ? mix(color, look.water, i * 0.22) : shade(color, tone[0]), stroke: look.edge, width: 0.9, alpha: a }));
  return g.poly([P(c, q(270), 0.35), P(c, q(240), 0.62), P(c, q(270), 0.82), P(c, q(300), 0.62)], { stroke: shade(color, -0.2), width: 0.8, alpha: 0.6 * a });
}

// ---- Too small to see. These have no fixed scale: pass a radius.
const tails = (near, t) => [-1, 1].map((e) => (near < 6.2 ? [[e * 3.2, 0], [e * 3.2, 27]] : range(near > 14 ? 40 : 12, (j) => { const v = near > 14 ? (j * 11) / 39 : j; return [e * 3.2 + 1.7 * Math.sin(v * 1.05 + t * 2 + e), -1 + v * 2.6]; })));
const hang = (g, look, lines, thick, near, color) => { if (near > 14) g.line(lines, { stroke: look.edge, thick: thick + 2.2 * g.px }); g.line(lines, { stroke: color, thick, alpha: smooth(part(near, 3, 6)) }); };
/** A ball of fat or oil in water. { r, coat: how much of it is covered with keepers, 0 to 1, n: how many would cover it, t } */
export function droplet(g, look, { at = [0, 0], r = 40, coat = 1, n = Math.round(r * 0.62), size = 7, color = look.butter, t = 0, seed = 1 } = {}) {
  const near = size / g.px, on = range(n, (i) => i).filter((i) => hash(i, seed) < coat), a0 = (i) => (i / n) * TAU + 0.02 * Math.sin(t * 1.7 + i * 2.1), rot = (i) => (i / n) * TAU + Math.PI / 2 + 0.12 * Math.sin(t * 2.3 + i);
  const wide = r + size * 0.875, beads = [size * 0.001, (wide * TAU) / n - size * 0.001];
  if (near < 7 && coat >= 1) g.circle(at, wide, { stroke: look.edge, thick: size * 2 + 1.1 * g.px, dash: beads }).circle(at, wide, { stroke: look.white, thick: size * 2 - 1.1 * g.px, dash: beads }); // small and many: one dotted ring
  else for (const i of on) near > 7 ? keeper(g, look, { at: polar(r, a0(i), at), rot: rot(i), size, part: "head" }) : g.circle(add(polar(r, a0(i), at), turn([0, -0.875], rot(i)), size), size, { fill: look.white, stroke: look.edge, width: 1.1 });
  g.circle(at, r, { fill: g.radial(at, r, [[0, shade(color, 0.55)], [0.35, shade(color, 0.18)], [0.75, color], [1, shade(color, -0.24)]], add(at, LIT, r * 0.42)), stroke: shade(color, -0.5), width: 1.1 });
  if (near > 3) hang(g, look, on.flatMap((i) => tails(near, t + i).map((line) => line.map(([x, y]) => add(polar(r, a0(i), at), turn([x, y + 2.2], rot(i)), size / 8)))), 0.29 * size, near, look.copper);
  const a = Math.atan2(LIT[1], LIT[0]); g.line(range(13, (i) => polar(r * 0.7, a + lerp(-0.42, 0.42, i / 12), at)), { stroke: look.white, thick: r * 0.09, alpha: 0.9 });
}
/** The molecule that keeps oil and water together: a head that likes water and two tails that like fat. at: where head and tails meet. rot 0: head up, tails down. size: radius of the head */
export function keeper(g, look, { at = [0, 0], rot = 0, size = 8, part: which, t = 0, head = look.white, tail = look.copper } = {}) {
  const near = size / g.px; g.with({ at, rot, scale: size / 8 }, () => {
    if (which !== "head") hang(g, look, tails(Math.max(near, 6.2), t), 2.3, Math.max(near, 6.2), tail);
    if (which !== "tails") g.circle([0, -7], 8, { fill: g.radial([0, -7], 8, [[0, glint(look)], [0.6, head], [1, shade(head, -0.22)]], [-3, -10]), stroke: look.edge, width: 1.1 });
  });
}
/** One protein: a long chain, wound into a ball when it is raw, pulled out when it is heated, beaten or kneaded. The orange spots are its sticky parts, tucked inside until it opens.
 *  { at, r: size of the ball, open: 0 wound to 1 unwound, path: the points it takes when open (or give angle and long), sticky: where along the chain the spots sit, seed, t, shake } */
export function protein(g, look, { at = [0, 0], r = 20, open = 0, path, angle: a = 0, long = r * 7, sticky = [0.12, 0.5, 0.88], seed = 1, t = 0, shake = 0, thick = r * 0.2, color = look.white, spot = look.yolk, part: which } = {}) {
  const near = thick / g.px > 8, L = near ? 30 : 13, N = L * 4, k1 = TAU * (3.1 + 0.5 * hash(seed, 1)), k2 = Math.PI * (0.8 + 0.7 * hash(seed, 2)), hand = hash(seed, 5) > 0.5 ? 1 : -1, f1 = TAU * hash(seed, 3), J = [shake * Math.sin(t * 9 + seed * 4), shake * Math.cos(t * 8.1 + seed * 7)];
  const wound = (u) => { const [x, y] = turn([r * 0.98 * Math.cos(u * k1), r * 0.5 * Math.sin(u * k1 + 0.4)], u * k2); return add(add(at, J), turn([x, y * hand], f1)); }; // loops laid one over the next, like a ball of yarn, some wound left and some right
  const free = path ? (u) => { const q = u * (path.length - 1), i = Math.min(path.length - 2, Math.floor(q)); return P(path[i], path[i + 1], q - i); } : (u) => add(add(at, polar(1, a), (u - 0.5) * long), polar(1, a + Math.PI / 2), r * 0.42 * Math.sin(u * 17 + seed));
  const pt = (u) => { const k = smooth(clamp(open * 1.7 - 0.7 * (1 - Math.abs(2 * u - 1)))); return P(wound(u), free(u), k); }; // the ends come loose first
  const pts = range(N + 1, (i) => pt(i / N)), wide = thick + 2.2 * g.px, fine = thick / g.px < 1.2, cuts = open > 0.9 || fine ? 1 : 4, lengths = range(cuts, (i) => [(i * N) / cuts, ((i + 1) * N) / cuts]); // a wound chain is drawn in four lengths, so it passes over itself
  const cap = (p) => { if (!fine) g.circle(p, wide / 2, { fill: look.edge }).circle(p, thick / 2, { fill: color }); };
  if (which !== "front" && which !== "spots") { if (open < 0.5) g.circle(at, r * 1.02, { fill: look.shadow, alpha: 0.2 * (1 - open * 2) }); cap(pts[0]); cap(pts[N]); }
  if (which === "back") return;
  if (which === "spots") { for (const u of sticky) g.circle(pt(u), thick * lerp(0.5, 0.86, smooth(open)), { fill: spot, stroke: look.edge, width: 1 }); return; }
  for (const [i, j] of lengths) { // each length runs on a little way under the next
    const seg = pts.slice(i, j + 1), out = (p, q) => add(p, unit(sub(p, q)), thick * 0.25), a = i ? pts[i - 1] : out(pts[0], pts[1]), b = j < N ? pts[j + 1] : out(pts[N], pts[N - 1]), pen = { cap: "butt", join: near ? "round" : "miter" };
    if (j === N && open < 0.9) cap(pts[N]);
    g.line([...(i ? [P(pts[i], a, 0.5)] : []), ...seg, ...(j < N ? [P(pts[j], b, 0.5)] : [])], { stroke: look.edge, thick: wide, alpha: lerp(0.6, 1, part(thick / g.px, 1.2, 2.6)), ...pen }).line([a, ...seg, b], { stroke: color, thick, ...pen });
    if (thick / g.px > 9) g.line(seg.map((p) => add(p, LIT, thick * 0.22)), { stroke: glint(look), thick: thick * 0.2, alpha: 0.8, ...pen });
  }
  if (!which) for (const u of sticky) g.circle(pt(u), thick * lerp(0.5, 0.86, smooth(open)), { fill: spot, stroke: look.edge, width: 1 });
}
/** Where a crowd of proteins stands, and the net it makes once every one is open. Each chain runs through three knots, and each knot holds two chains.
 *  Gives a list of { at, path, sticky, seed } for protein() or proteins(). { gap: distance between knots, uneven, seed, warp: (p) => p to stretch the whole net } */
export function web([x0, y0, x1, y1], { gap = 60, uneven = 0.5, seed = 1, warp = (p) => p } = {}) {
  const knot = (i, j) => warp([x0 + (i + 0.5 * (j & 1)) * gap + uneven * 0.5 * gap * spread(i + j * 61, seed), y0 + j * gap * 0.8 + uneven * 0.42 * gap * spread(i + j * 61, seed + 1)]), out = [], nx = Math.ceil((x1 - x0) / gap) + 1, ny = Math.ceil((y1 - y0) / (gap * 0.8)) + 1;
  for (let j = -1; j <= ny; j++) for (let i = -1; i <= nx; i++) for (const e of [-1, 1]) {
    if (((j % 3) + 3) % 3 !== (e > 0 ? 0 : 1)) continue; // one chain for every three rows, in each direction
    const side = (k) => { let a = i, b = j; for (let n = 0; n < Math.abs(k); n++) { const d = Math.sign(k), odd = b & 1; a += d * e > 0 ? odd : odd - 1; b += d; } return knot(a, b); }, K = [side(-1), side(0), side(1)], ends = [P(K[0], side(-2), 0.502), P(K[2], side(2), 0.502)], bow = (a, b, k) => add(P(a, b, 0.5), perp(sub(b, a)), 0.16 * k);
    const pts = [ends[0], K[0], bow(K[0], K[1], spread(i * 7 + j, seed + 3)), K[1], bow(K[1], K[2], spread(i * 5 + j, seed + 4)), K[2], ends[1]], path = through(pts, 8);
    out.push({ at: add(K[1], [gap * 0.2 * e, -gap * 0.2 * e]), path, sticky: [1 / 6, 3 / 6, 5 / 6], seed: Math.abs(i * 31 + j * 17 + e * 5 + seed), knots: K });
  }
  return out;
}
/** Draws a web. { open: a number or (p) => 0 to 1, r: size of a wound ball, thick, t, shake, view: what can be seen, if you draw it inside g.with() } */
export function proteins(g, look, list, { open = 0, r = 18, thick, t = 0, shake = 0, color, spot, view: v = g.env.view } = {}) {
  const m = r * 6, all = list.filter(({ at: [x, y] }) => x > v[0] - m && x < v[2] + m && y > v[1] - m && y < v[3] + m).map((q) => { const o = typeof open === "function" ? open(q.at) : open; return { ...q, r, open: o, thick, t, shake: shake * (1 - 0.8 * o), color, spot }; });
  for (const layer of ["back", "front", "spots"]) for (const q of all) protein(g, look, { ...q, part: layer });
}
/** A grain of starch in water. r: its size when dry. { swell: 0 dry to 1 full of water, leak: 0 to 1, threads that have come out of it, seed, t } */
export function grain(g, look, { at = [0, 0], r = 24, swell = 0, leak = 0, color = look.dough, seed = 1, t = 0 } = {}) {
  const R = r * (1 + 1.25 * swell), a0 = TAU * hash(seed, 1), eye = add(at, polar(R * 0.34, a0 + Math.PI)), rim = (a) => R * (1 + 0.15 * Math.cos(a) + 0.05 * Math.sin(2 * a + seed) + 0.018 * swell * Math.sin(4 * a + seed * 3)), shape = range(56, (i) => polar(rim((i / 56) * TAU), (i / 56) * TAU + a0, at)), body = mix(color, look.white, 0.55 * swell);
  if (leak > 0) for (let i = 0; i < 9; i++) { const a = ((i + 0.5 * hash(i, seed)) / 9) * TAU, L = r * (0.9 + 1.5 * hash(i, seed + 2)) * leak, line = range(18, (j) => { const u = j / 17; return add(polar(rim(a) + u * L, a + a0, at), polar(r * 0.2 * u * Math.sin(u * 9 + i * 2 + t * 0.9), a + a0 + Math.PI / 2)); }); g.line(line, { stroke: look.edge, thick: r * 0.1 + 2 * g.px }).line(line, { stroke: body, thick: r * 0.1 }); } // the body goes over their feet
  g.poly(shape, { fill: g.radial(at, R * 1.15, [[0, shade(body, 0.5)], [0.55, body], [1, shade(body, -0.24)]], add(at, LIT, R * 0.45)), stroke: look.edge, width: 1.2 });
  for (let j = 1; j < 6; j++) g.poly(shape.map((p) => P(eye, p, j / 6)), { stroke: shade(color, -0.34), width: 0.9, alpha: 0.75 * (1 - swell) * (0.4 + 0.12 * j) });
  g.circle(eye, r * 0.07, { fill: shade(color, -0.5), alpha: 1 - swell }).line(range(9, (i) => polar(R * 0.72, Math.atan2(LIT[1], LIT[0]) + lerp(-0.4, 0.4, i / 8), at)), { stroke: glint(look), thick: R * 0.08, alpha: 0.7 });
}
/** Three chains wound into one rope, as in skin and bone (collagen, which cooks into gelatin). from, to: its ends.
 *  { loose: 0 wound tight to 1 three free chains, or a function of how far along it is, r: how fat the rope is, turns, thick, t, seed } */
export function helix(g, look, { from, to, loose = 0, r = 10, turns, thick = r * 0.6, t = 0, seed = 1, colors = [look.white, mix(look.white, look.dough, 0.55), look.dough] } = {}) {
  const L = dist(from, to), d = unit(sub(to, from)), n = perp(d), N = Math.max(24, Math.round((L / r) * 3.4)), k = turns ?? L / (r * 6.5), free = typeof loose === "function" ? loose : () => loose, bits = [];
  for (let s = 0; s < 3; s++) {
    const pts = range(N + 1, (i) => { const u = i / N, w = u * k * TAU + (s * TAU) / 3, f = smooth(clamp(free(u))), x = (u * L) / (r * 8); return { p: add(add(from, d, u * L), n, lerp(r * 0.64 * Math.sin(w), r * ((s - 1) * 2 + 2 * wobble(x + s * 17 + t * 0.25, seed + s)), f)), z: Math.cos(w) * (1 - f) + s * 0.01 }; });
    for (let i = 0; i < N; i += 3) bits.push({ s, z: pts[Math.min(N, i + 1)].z, core: pts.slice(i, i + 4).map((q) => q.p), long: pts.slice(Math.max(0, i - 1), i + 5).map((q) => q.p) });
  }
  for (const b of bits.sort((p, q) => p.z - q.z)) if (b.core.length > 1) g.line(b.core, { stroke: look.edge, thick: thick + 2.2 * g.px, cap: "butt" }).line(b.long, { stroke: colors[b.s], thick, cap: "butt" }).line(b.long.map((p) => add(p, LIT, thick * 0.2)), { stroke: glint(look), thick: thick * 0.2, alpha: 0.7, cap: "butt" });
}
/** A microbe. kind: "rod", "round" (they grow in chains) or "yeast" (with a bud). r: half its width. { life: 1 plump to 0 dried out and still, color, t } */
export function microbe(g, look, { at = [0, 0], r = 14, rot = 0, kind = "rod", life = 1, color = look.leaf, t = 0, seed = 1, hairs = true } = {}) {
  const sway = 0.12 * life * Math.sin(t * 3 + seed), L = kind === "rod" ? r * 1.7 : 0, dent = (p, i) => { const k = 1 - life, w = 0.5 + 0.5 * Math.sin(i * 0.785 + seed); return [p[0] * (1 - k * (0.06 + 0.1 * w)), p[1] * (1 - k * (0.2 + 0.3 * w))]; };
  const outline = kind === "yeast" ? range(40, (i) => polar(r * (1 + 0.06 * Math.cos((i / 40) * TAU * 2)), (i / 40) * TAU)) : range(40, (i) => { const a = (i / 40) * TAU, p = polar(r, a); return [p[0] + Math.sign(Math.cos(a)) * L, p[1]]; });
  g.with({ at, rot: rot + sway }, () => {
    if (kind === "rod" && hairs) for (const e of [-0.5, 0, 0.5]) g.line(range(16, (i) => [-L - r - i * r * 0.17, e * r + r * 0.26 * Math.sin(i * 0.9 - t * 7 * life + e * 3) * Math.min(1, i / 4)]), { stroke: shade(color, -0.35), width: 1.2, alpha: 0.8 });
    if (kind === "yeast") g.circle([r * 1.12, -r * 0.62], r * 0.52, { fill: g.radial([r * 1.12, -r * 0.62], r * 0.52, [[0, shade(color, 0.4)], [1, shade(color, -0.2)]], [r, -r * 0.8]), stroke: look.edge, width: 1.1 });
    const body = kind === "round" ? [0, 1, 2].map((k) => outline.map((p, i) => add(dent(p, i), [(k - 1) * r * 1.8, 0]))) : [outline.map(dent)];
    for (const [k, s] of body.entries()) { const x = kind === "round" ? (k - 1) * r * 1.8 : 0; g.poly(s, { fill: g.radial([x, 0], L + r * 1.1, [[0, shade(color, 0.42)], [0.55, color], [1, shade(color, -0.3)]], [x - r * 0.3 - L * 0.3, -r * 0.45]), stroke: look.edge, width: 1.2 }); g.line([[x - L * 0.8 - r * 0.2, -r * 0.5], [x + L * 0.1, -r * 0.55]], { stroke: glint(look), thick: r * 0.17, alpha: 0.7 * life }); }
  });
}
