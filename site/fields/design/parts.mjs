// Objects shared by the Design drawings. Flat things lie on the page, lit from the upper left. Units are world units.
// The dot is red, wet and glossy wherever it is the thing to follow, and flat where it has only left its print.
// Ink multiplies, so always lay a sheet() under a halftone: on the bare page there is nothing for it to multiply with.
import { P, TAU, add, clamp, cubic, dist, hash, lerp, noise2, perp, polar, rad, range, smooth, sub, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SANS } from "../../engine/draw.mjs";
import { space } from "../../engine/solid.mjs";

// ==== THE DOT ====================================================================================================
/** One dot of ink. o: { wet: 1 a glossy bead, 0 flat print; squash: -0.4 stretched tall to 0.6 pressed flat (the area stays the same);
 *  rot: radians, turns the squash; shadow: 0-1; color; alpha }. p is its center. */
export function dot(g, look, p, r, o = {}) {
  const { wet = 1, squash = 0, rot = 0, shadow = 0, color = look.red, alpha: a = 1 } = o, q = r / g.px, sy = 1 - squash, sx = 1 / sy;
  if (a <= 0.003 || r <= 0) return g;
  if (shadow) g.shadow([p[0] + r * 0.12, p[1] + r * sy * 0.97], r * sx * 1.12, r * 0.3, 0.5 * shadow * a);
  return g.with({ at: p, rot, scale: [sx, sy], alpha: a }, () => {
    if (wet > 0 && q > 5) g.circle([r * 0.05, r * 0.07], r * 1.035, { fill: look.shadow, alpha: 0.32 * wet });
    g.circle([0, 0], r, { fill: color });
    if (wet <= 0 || q < 3) return;
    g.with({ alpha: wet }, () => {
      g.circle([0, 0], r, { fill: g.radial([0, 0], r, [[0, shade(color, 0.16)], [0.45, shade(color, 0.03)], [0.8, shade(color, -0.08)], [0.94, shade(color, -0.34)], [1, shade(color, -0.42)]], [-r * 0.3, -r * 0.36]) });
      if (q > 12) g.line(range(25, (i) => polar(r * 0.84, lerp(0.35, 1.35, i / 24))), { stroke: shade(color, 0.42), thick: r * 0.055, alpha: 0.6 });
      if (q > 7) g.line(range(25, (i) => polar(r * 0.68, lerp(-2.72, -1.92, i / 24))), { stroke: "#fff6ea", thick: r * 0.15, alpha: 0.92 });
      if (q > 16) g.circle(polar(r * 0.7, -1.62), r * 0.07, { fill: "#fff6ea", alpha: 0.9 });
      g.circle([0, 0], r, { stroke: look.edge, width: clamp(q / 22, 0.5, 1.2) });
    });
  });
}

// ==== PRINTING ===================================================================================================
/** The four inks in the order they go down, each with the angle its rows of dots are turned to, in degrees. */
export const INKS = [["yellow", 0], ["magenta", 75], ["cyan", 15], ["black", 45]].map(([key, angle]) => ({ key, angle }));
/** Distance between two dots in the shared cherry picture. */
export const PITCH = 8;
// Share of a square cell covered by a dot of radius r (cell = 1). Past r = 0.5 neighbors overlap.
const covered = (r) => Math.PI * r * r - (r > 0.5 ? 4 * (r * r * Math.acos(0.5 / r) - 0.5 * Math.sqrt(r * r - 0.25)) : 0);
const RADII = (() => { const t = range(201, (i) => covered((i / 200) * Math.SQRT1_2)); return range(101, (c) => { let i = 0; while (i < 200 && t[i] < c / 100) i++; return ((i / 200) * Math.SQRT1_2); }); })();
/** Radius of the dot that covers this share of its cell. dotFor(0.5, 8) is the dot for a middle gray at pitch 8. */
export const dotFor = (cover, pitch = PITCH) => { const c = clamp(cover) * 100, i = Math.min(99, Math.floor(c)); return cover <= 0.004 ? 0 : pitch * lerp(RADII[i], RADII[i + 1], c - i); };

/** Turn a tone into dots. tone(x, y) gives 0 (paper) to 1 (solid). Returns [[x, y, r], ...]. Slow: call it once, outside draw.
 *  o: { box: [x0, y0, x1, y1], pitch, angle (degrees), origin: a point where a dot must sit } */
export function screen(tone, { box, pitch = PITCH, angle = 45, origin = [0, 0] }) {
  const u = polar(pitch, rad(angle)), v = perp(u), n = Math.ceil(Math.max(...[[0, 1], [2, 1], [0, 3], [2, 3]].map(([i, j]) => dist([box[i], box[j]], origin))) / pitch) + 1, out = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = origin[0] + u[0] * i + v[0] * j, y = origin[1] + u[1] * i + v[1] * j;
    if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue;
    const r = dotFor(tone(x, y), pitch); if (r > 0.12) out.push([x, y, r]);
  }
  return out;
}
/** Paint a list of dots from screen() in one ink. o: { at, alpha, within: [x0, y0, x1, y1] (only these, for speed), grow: 0-1, blend } */
export function halftone(g, dots, color, o = {}) {
  const { at = [0, 0], grow = 1, within } = o, c = g.ctx, [X, Y] = at, tiny = g.px * 0.9;
  if (grow <= 0 || (o.alpha ?? 1) <= 0.003) return g;
  c.beginPath();
  for (const [x, y, r0] of dots) { const r = r0 * grow; if (within && (x + r < within[0] || x - r > within[2] || y + r < within[1] || y - r > within[3])) continue; if (r < tiny) c.rect(X + x - r * 0.886, Y + y - r * 0.886, r * 1.772, r * 1.772); else { c.moveTo(X + x + r, Y + y); c.arc(X + x, Y + y, r, 0, TAU); } }
  g._paint({ fill: color, alpha: o.alpha, blend: o.blend === undefined ? "multiply" : o.blend });
  return g;
}

// ---- The picture every printing page uses: two cherries, 400 wide and 430 tall, centered on 0,0.
const CH = [[-92, 92, 96], [94, 108, 88]], JOIN = [34, -186], LEAF = [[40, -188], [190, -92], 52];
export const STEMS = [cubic(JOIN, [-26, -120], [-104, -70], [-96, 26], 26), cubic(JOIN, [62, -110], [112, -50], [98, 44], 26)];
const nearLine = (p, line) => { let best = 1e9; for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], ux = b[0] - a[0], uy = b[1] - a[1], t = clamp(((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy)); best = Math.min(best, Math.hypot(p[0] - a[0] - ux * t, p[1] - a[1] - uy * t)); } return best; };
/** Ink needed at a point of the cherry picture, each 0 to 1: [yellow, magenta, cyan, black]. */
export function cherryTone(x, y) {
  for (const [i, [cx, cy, R]] of [...CH.entries()].reverse()) {
    const dx = (x - cx) / R, dy = (y - cy) / R, dent = 0.1 * Math.exp(-((dx / 0.3) ** 2)), d = Math.hypot(dx, dy < 0 ? dy / (1 - dent) : dy);
    if (d > 1) continue;
    const stem = y < cy - R * 0.62 && nearLine([x, y], STEMS[i]) < 4.6; if (stem) return [0.9, 0.35, 0.5, 0.45];
    const nz = Math.sqrt(1 - d * d), lit = clamp(dx * -0.5 + dy * -0.6 + nz * 0.625), gl = smooth((dx * -0.4 + dy * -0.47 + nz * 0.787 - 0.86) / 0.125), rim = smooth((d - 0.8) / 0.2), dark = (1 - lit) ** 2, pit = Math.exp(-((dx / 0.34) ** 2) - (((dy + 0.8) / 0.13) ** 2));
    return [lerp(lerp(0.96, 0.8, lit), 0.02, gl), lerp(lerp(1, 0.78, lit), 0.02, gl), lerp(0.5 * dark, 0, gl) * (1 - 0.4 * rim), clamp(0.58 * dark * (1 - 0.6 * rim) + 0.4 * pit) * (1 - smooth(gl * 3))];
  }
  const [a, b, W] = LEAF, ax = unit(sub(b, a)), L = dist(a, b), px = x - a[0], py = y - a[1], t = (px * ax[0] + py * ax[1]) / L, s = -px * ax[1] + py * ax[0] + 16 * Math.sin(Math.PI * t) ;
  if (t > 0 && t < 1) { const w = W * Math.sin(Math.PI * t ** 0.75) ** 0.9; if (Math.abs(s) < w) { const mid = Math.abs(s) < 2.4 || Math.abs((((t * 7 - Math.abs(s) * 0.028) % 1) + 1) % 1 - 0.5) < 0.06, up = s < 0; return mid ? [0.8, 0.05, 0.42, 0] : up ? [0.95, 0.06, 0.66, 0.04 + 0.1 * (Math.abs(s) / w)] : [0.95, 0.16, 0.86, 0.2 + 0.24 * (Math.abs(s) / w)]; } }
  if (x > -110 && x < 116 && y > -196 && y < 60) { for (const l of STEMS) if (nearLine([x, y], l) < 4.8) return [0.9, 0.3, 0.62, 0.26]; }
  if (Math.hypot(x - JOIN[0], y - JOIN[1]) < 9) return [0.8, 0.5, 0.5, 0.5];
  return [0, 0, 0, 0];
}
/** The one dot the field follows: a magenta dot sits exactly on a yellow one here, in the cherry picture. */
export const HOME = [-109, 72];
const CBOX = [-196, -236, 196, 204];
const CELL = 2.6;
let field, sets4;
// the picture once on a fine grid, then averaged over the area of one dot
const averaged = (k) => (x, y) => { field ??= range(166, (j) => range(152, (i) => cherryTone(CBOX[0] + i * CELL, CBOX[1] + j * CELL))); const i = Math.round((x - CBOX[0]) / CELL), j = Math.round((y - CBOX[1]) / CELL); let v = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) v += field[clamp(j + b, 0, 165)][clamp(i + a, 0, 151)][k]; return v / 9; };
/** The cherry picture as four lists of dots, one for each ink, in the order of INKS. Yellow and magenta both have a dot on HOME, cyan and black miss it. */
export const cherryDots = () => (sets4 ??= INKS.map((ink, k) => screen(averaged(k), { box: CBOX, angle: ink.angle, origin: k < 2 ? HOME : add(HOME, polar(PITCH * Math.SQRT1_2, rad(ink.angle + 45))) })));
/** Print the cherries. o: { at, inks: how much of each ink is down, [y, m, c, k] 0-1; off: how far each ink has slipped, [[x, y], ...]; within } */
export function cherries(g, look, o = {}) {
  const { at = [0, 0], inks = [1, 1, 1, 1], off = [], within } = o, sets = cherryDots();
  INKS.forEach((ink, k) => { const s = off[k] ?? [0, 0]; halftone(g, sets[k], look[ink.key], { at: add(at, s), alpha: inks[k], within: within && [within[0] - s[0], within[1] - s[1], within[2] - s[0], within[3] - s[1]] }); });
  return g;
}

/** A sheet of paper lying on the page. o: { color, lift: 0-1 how far it floats above the page, rot (radians, about its center), r (corner) } */
export function sheet(g, look, x, y, w, h, o = {}, draw) {
  const { color = look.paper, lift = 0.3, rot = 0 } = o, c = [x + w / 2, y + h / 2], k = 3 + lift * 26;
  return g.with({ at: c, rot, alpha: o.alpha }, () => {
    const [a, b] = turn([0.42, 0.9], -rot);
    for (const [m, s] of [[1, 0.09], [0.62, 0.1], [0.28, 0.13]]) g.rect(-w / 2 + a * k * m, -h / 2 + b * k * m, w, h, { fill: look.shadow, alpha: s, r: 1 + k * m * 0.3 });
    g.rect(-w / 2, -h / 2, w, h, { fill: g.linear([-w / 2, -h / 2], [w / 2, h / 2], [[0, shade(color, 0.12)], [0.6, color], [1, shade(color, -0.05)]]), stroke: look.edge, width: 1 });
    if (draw) g.with({ at: [-c[0], -c[1]] }, () => draw(g));
  });
}
/** Registration mark: a ring and a cross. Print it once in each ink, and any slip shows. */
export function target(g, look, c, r = 11, o = {}) {
  const { color = look.black, alpha: a = 1, blend = "multiply", thick = r * 0.09 } = o;
  return g.with({ blend, alpha: a }, () => { g.circle(c, r * 0.62, { stroke: color, thick }).line([[[c[0] - r, c[1]], [c[0] + r, c[1]]], [[c[0], c[1] - r], [c[0], c[1] + r]]], { stroke: color, thick, cap: "butt" }); g.wedge(c, r * 0.62, 0, Math.PI / 2, { fill: color }).wedge(c, r * 0.62, Math.PI, Math.PI * 1.5, { fill: color }); });
}
/** Corner marks that show where to cut. box is the finished picture [x, y, w, h]. */
export function cropMarks(g, look, [x, y, w, h], o = {}) {
  const { gap = 10, long = 26, color = look.black } = o, m = [];
  for (const [cx, sx] of [[x, -1], [x + w, 1]]) for (const [cy, sy] of [[y, -1], [y + h, 1]]) m.push([[cx + sx * gap, cy], [cx + sx * (gap + long), cy]], [[cx, cy + sy * gap], [cx, cy + sy * (gap + long)]]);
  return g.line(m, { stroke: color, width: 1, cap: "butt", alpha: o.alpha });
}
/** The row of ink patches a printer checks: four solids, then the colors two inks make together. (x, y) is the top left, s the size of a patch. */
export function colorBar(g, look, x, y, s = 22, o = {}) {
  const pairs = [["yellow"], ["magenta"], ["cyan"], ["black"], ["yellow", "magenta"], ["yellow", "cyan"], ["magenta", "cyan"], ["yellow", "magenta", "cyan"]];
  return g.with({ alpha: o.alpha, blend: "multiply" }, () => pairs.slice(0, o.n ?? 8).forEach((p, i) => p.forEach((k) => g.rect(x + i * s, y, s, s, { fill: look[k], blend: "multiply" }))));
}

// A turned rod lying on the page. profile is [[along, half width], ...] from its start. Lit across its width.
function turned(g, look, at, rot, profile, color, o = {}) {
  return g.with({ at, rot }, () => {
    const W = Math.max(...profile.map((p) => p[1])), side = clamp(0.5 - 0.36 * (Math.sin(rot) * -0.55 + Math.cos(rot) * 0.8), 0.18, 0.82), y = (t) => lerp(-W, W, t), hi = side;
    const shape = [...profile.map(([a, b]) => [a, -b]), ...[...profile].reverse()];
    g.poly(shape, { fill: g.linear([0, y(0)], [0, y(1)], [[0, shade(color, -0.24)], [hi * 0.55, shade(color, 0.08)], [hi, shade(color, o.gloss ?? 0.5)], [hi + (1 - hi) * 0.3, shade(color, 0.04)], [hi + (1 - hi) * 0.72, shade(color, -0.3)], [1, shade(color, -0.42)]]), stroke: look.edge, width: 1.2 });
    for (const i of o.rings ?? []) g.line([[profile[i][0], -profile[i][1]], [profile[i][0], profile[i][1]]], { stroke: look.edge, width: 0.9, alpha: 0.7 });
  });
}
/** A magnifying glass lying on the page. r is the radius of the glass, angle (degrees) the way the handle points.
 *  through(g) draws what is seen in the glass: it is cut to the circle for you. look through at a print with g.with({ at, scale }). */
export function loupe(g, look, { at, r, angle = 48, long = 1.75, lift = 1 }, through) {
  const a = rad(angle), b = look.brass, from = polar(r * 1.13, a, at), s = [r * 0.11 * lift, r * 0.17 * lift];
  // what it casts on the page
  const c = add(at, s); g.circle(c, r * 1.36, { fill: g.radial(c, r * 1.36, [[0, alpha(look.shadow, 0.34)], [0.8, alpha(look.shadow, 0.34)], [0.9, alpha(look.shadow, 0.16)], [1, alpha(look.shadow, 0)]]) });
  for (const k of [1.6, 1.5, 1.4, 1.3, 1.2, 1.1, 1, 0.9]) g.line([add(polar(r * 1.3, a, at), s), add(polar(r * (1.3 + long), a, at), s)], { stroke: look.shadow, thick: r * 0.27 * k, alpha: 0.044 });
  g.circle(at, r, { fill: look.paper });
  if (through) g.with({ clip: range(96, (i) => polar(r, (i / 96) * TAU, at)) }, () => through(g));
  // the glass
  g.circle(at, r, { fill: g.radial(at, r, [[0, alpha(look.shadow, 0)], [0.8, alpha(look.shadow, 0)], [0.93, alpha(look.shadow, 0.1)], [1, alpha(look.shadow, 0.34)]], add(at, [r * 0.1, r * 0.14])) });
  const moon = (r0, r1, t0, t1, k) => g.poly([...range(31, (i) => polar(r * r0, lerp(t0, t1, i / 30), at)), ...range(31, (i) => { const u = i / 30; return polar(r * lerp(r0, r1, Math.sin(Math.PI * u) ** 0.6), lerp(t1, t0, u), at); })], { fill: "#fff8ee", alpha: k });
  moon(0.93, 0.8, -2.75, -1.75, 0.5); moon(0.93, 0.89, 0.25, 0.95, 0.35);
  // the handle, then the rim over its neck
  turned(g, look, from, a, [[-r * 0.03, r * 0.1], [r * 0.1, r * 0.07], [r * 0.16, r * 0.07], [r * 0.17, r * 0.115], [r * 0.24, r * 0.115], [r * 0.25, r * 0.095], [r * 0.36, r * 0.095]], b, { gloss: 0.7, rings: [3, 4] });
  turned(g, look, polar(r * 0.36, a, from), a, [[0, r * 0.1], ...range(15, (i) => { const u = i / 14; return [r * long * u, r * lerp(0.112, 0.165, Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.02)) ** 1.2 * (0.55 + 0.45 * u))]; }), ...range(9, (i) => { const u = (i / 8) * Math.PI / 2; return [r * long + r * 0.07 * Math.sin(u), r * 0.119 * Math.cos(u)]; })], look.enamel, { gloss: 0.42 });
  const ring = (R0, R1, fill) => g.poly([range(96, (i) => polar(R1, (i / 96) * TAU, at)), range(96, (i) => polar(R0, (-i / 96) * TAU, at))], { fill, rule: "evenodd" }), lin = (stops) => g.linear(add(at, [-r * 0.8, -r * 0.85]), add(at, [r * 0.8, r * 0.85]), stops);
  ring(r * 0.995, r * 1.17, lin([[0, shade(b, 0.62)], [0.28, shade(b, 0.12)], [0.62, shade(b, -0.2)], [1, shade(b, -0.42)]]));
  ring(r * 1.03, r * 1.125, lin([[0, shade(b, 0.1)], [0.35, shade(b, 0.42)], [0.6, b], [1, shade(b, -0.12)]]));
  ring(r * 0.995, r * 1.03, lin([[0, shade(b, -0.5)], [0.5, shade(b, -0.2)], [1, shade(b, 0.5)]]));
  for (const [R, w] of [[1.17, 1.4], [1.125, 0.7], [1.03, 0.7], [0.995, 1.2]]) g.circle(at, r * R, { stroke: look.edge, width: w });
  return g;
}
/** A hand roller, seen from above, rolling along `angle` (degrees). at is the middle of the roller. w: its width, load: 0-1 how far the ink covers it, color. */
export function roller(g, look, { at, w = 150, r = 26, angle = -90, color = look.red, load = 1, roll = 0 }) {
  return g.with({ at, rot: rad(angle) + Math.PI / 2 }, () => {
    const b = look.brass;
    g.shadow([w * 0.05, r * 0.5], w * 0.62, r * 1.5, 0.4);
    // frame and handle trail behind, below the roller in this turned view
    const bar = [[-w / 2 - 13, 0], [-w / 2 - 13, r * 1.7], [-w / 2 - 4, r * 2.05], [0, r * 2.05], [w / 2 + 4, r * 2.05], [w / 2 + 13, r * 1.7], [w / 2 + 13, 0]];
    g.line(bar, { stroke: look.edge, thick: 9 + 2.4 * g.px, join: "round" }).line(bar, { stroke: look.enamel, thick: 9 }).line(bar.map(([x, y]) => [x - 1.6, y - 1.8]), { stroke: shade(look.enamel, 0.5), thick: 2, alpha: 0.8 });
    turned(g, look, [0, r * 1.92], Math.PI / 2, [[0, 9], [20, 9], [22, 12], [30, 12], [31, 9], [40, 9]], b, { gloss: 0.7, rings: [2, 3] });
    turned(g, look, [0, r * 1.92 + 40], Math.PI / 2, [[0, 10], ...range(13, (i) => [i * 9, 11 + 6 * Math.sin(Math.PI * Math.min(1, i / 12.6)) ** 1.3 * (0.6 + 0.4 * (i / 12))]), ...range(8, (i) => { const u = ((i + 1) / 8) * Math.PI / 2; return [108 + 7 * Math.sin(u), 11.6 * Math.cos(u)]; })], look.enamel, { gloss: 0.42 });
    // the roller: dark rubber under a skin of ink
    const drum = (x0, x1, c) => g.rect(x0, -r, x1 - x0, 2 * r, { fill: g.linear([0, -r], [0, r], [[0, shade(c, -0.12)], [0.16, shade(c, 0.12)], [0.3, shade(c, 0.5)], [0.42, shade(c, 0.1)], [0.75, shade(c, -0.24)], [1, shade(c, -0.5)]]) });
    drum(-w / 2, w / 2, look.black); if (load > 0) { drum(-w / 2 + 7, w / 2 - 7, color); if (load < 1) g.with({ alpha: 1 - load }, () => drum(-w / 2 + 7, w / 2 - 7, look.black)); }
    g.rect(-w / 2, -r, w, 2 * r, { stroke: look.edge, width: 1.3 });
    for (const x of [-w / 2 - 9, w / 2]) g.rect(x, -r * 0.42, 9, r * 0.84, { fill: g.linear([0, -r * 0.42], [0, r * 0.42], [[0, shade(b, 0.3)], [0.4, shade(b, 0.6)], [1, shade(b, -0.4)]]), stroke: look.edge, width: 1 });
    // tacky ink catches the light in short dashes that travel as it rolls
    if (load > 0.4) for (let i = 0; i < 26; i++) { const t = (((hash(i, 3) + roll) % 1) + 1) % 1, y = -r * Math.cos(t * Math.PI), x = lerp(-w / 2 + 12, w / 2 - 22, hash(i, 4)); g.line([[x, y], [x + 4 + 8 * hash(i, 5), y]], { stroke: shade(color, 0.6), width: 1, alpha: 0.45 * Math.sin(t * Math.PI) }); }
  });
}

// ==== DRAWING ====================================================================================================
// A point on a curve is { p, out, in }: where it is, and how far each handle reaches from it. A corner has two unrelated handles.
const node = (x, y, out, inn) => ({ p: [x, y], out: out ?? [0, 0], in: inn ?? (out ? [-out[0], -out[1]] : [0, 0]) });
/** Points along the curve through a list of nodes. closed joins the last to the first. */
export function curve(nodes, { closed = false, n = 22 } = {}) {
  const out = [], m = nodes.length;
  for (let i = 0; i < (closed ? m : m - 1); i++) { const a = nodes[i], b = nodes[(i + 1) % m]; out.push(...cubic(a.p, add(a.p, a.out), add(b.p, b.in), b.p, n).slice(0, i === m - 2 && !closed ? n + 1 : n)); }
  return out;
}
/** The same nodes moved and scaled. */
export const placed = (nodes, at = [0, 0], k = 1) => nodes.map((q) => ({ p: [at[0] + q.p[0] * k, at[1] + q.p[1] * k], out: [q.out[0] * k, q.out[1] * k], in: [q.in[0] * k, q.in[1] * k] }));
/** A bird in 520 x 420, facing right. body is closed, wing is closed, legs is an open line. eye is a point. */
export const BIRD = {
  body: [node(392, 40, [30, 0]), node(446, 82, [12, 16], [-8, -22]), node(512, 108, [-26, 9], [-28, -10]), node(450, 130, [14, 30], [20, -3]), node(452, 228, [-14, 44], [4, -36]), node(346, 318, [-40, 22]), node(218, 344, [-54, 8]), node(10, 392, [-10, -14], [62, -14]), node(2, 356, [52, -26], [4, 12]), node(164, 236, [42, -34]), node(304, 112, [26, -40], [-26, 34])],
  wing: [node(344, 186, [22, 44], [-14, -30]), node(292, 288, [-56, 28], [40, -20]), node(84, 332, [40, -40], [56, 2]), node(214, 220, [44, -30])],
  legs: [node(300, 326, [6, 26]), node(304, 404, [0, 0])],
  toes: [[[276, 408], [304, 403], [342, 408]]],
  eye: [424, 84],
};
/** The bird as one solid shape. o: { at: where its feet stand, k: size (1 is 520 wide), color, cut: the color of the wing line and eye } */
export function bird(g, look, { at, k = 1, color = look.black, cut = look.paper }) {
  const o = [at[0] - 304 * k, at[1] - 408 * k], q = (nodes, closed) => curve(placed(nodes, o, k), { closed, n: 14 }), m = ([x, y]) => [o[0] + x * k, o[1] + y * k];
  for (const dx of [6, -40]) g.line([curve(placed(BIRD.legs, [o[0] + dx * k, o[1]], k), { n: 10 }), ...BIRD.toes.map((t) => t.map(([x, y]) => m([x + dx, y])))], { stroke: color, thick: 6.5 * k });
  g.poly(q(BIRD.body, true), { fill: color }).line(q(BIRD.wing, true).slice(4, 42), { stroke: cut, thick: 5 * k }).circle(m(BIRD.eye), 7.5 * k, { fill: cut });
  return g;
}
/** A point on a curve: a square brass stud. o: { s: size, on: true when it is the one to grab } */
export function anchor(g, look, p, o = {}) {
  const { s = 13, color = look.brass, alpha: a = 1 } = o, h = s / 2;
  if (a <= 0.01) return g;
  return g.with({ at: p, alpha: a }, () => { g.rect(-h + s * 0.14, -h + s * 0.2, s, s, { fill: look.shadow, alpha: 0.35, r: s * 0.1 }); g.rect(-h, -h, s, s, { fill: g.linear([-h, -h], [h, h], [[0, shade(color, 0.5)], [0.5, color], [1, shade(color, -0.32)]]), stroke: look.edge, width: 1.1, r: s * 0.08 }); g.rect(-h * 0.52, -h * 0.52, h * 1.04, h * 1.04, { fill: g.linear([-h * 0.5, -h * 0.5], [h * 0.5, h * 0.5], [[0, shade(color, 0.1)], [1, shade(color, 0.42)]]) }); });
}
/** The two handles of a node: thin rods that end in round brass knobs. grow 0-1 slides them out of the point. */
export function handles(g, look, n, o = {}) {
  const { s = 13, grow = 1, alpha: a = 1, color = look.black } = o;
  if (grow <= 0.01 || a <= 0.01) return g;
  for (const v of [n.in, n.out]) { if (Math.hypot(...v) < 1) continue; const e = add(n.p, v, grow), r = s * 0.42; g.line([n.p, e], { stroke: color, thick: s * 0.14, alpha: a }); g.circle(add(e, [r * 0.2, r * 0.3]), r, { fill: look.shadow, alpha: 0.35 * a }).circle(e, r, { fill: g.radial(e, r, [[0, shade(look.brass, 0.6)], [0.5, look.brass], [1, shade(look.brass, -0.35)]], add(e, [-r * 0.35, -r * 0.4])), stroke: look.edge, width: 1, alpha: a }); }
  return anchor(g, look, n.p, o);
}
/** How much of a square is covered, 0 to 1, by counting `n` x `n` sample points. inside(x, y) is true or false. */
export const coverage = (inside, x, y, s, n = 5) => { let k = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (inside(x + ((i + 0.5) / n) * s, y + ((j + 0.5) / n) * s)) k++; return k / (n * n); };
/** A framed screen of square pixels. b: { at: top left, cols, rows, s: size of a pixel }.
 *  inside(x, y) says where the shape is. o: { soft: 1 smooth edges, 0 each pixel is on or off; color, rim: frame thickness, n: samples, frame: false for pixels alone } */
export function pixels(g, look, { at, cols, rows, s }, inside, o = {}) {
  const { soft = 1, color = look.red, rim = s * 0.62, n = 5, gap = 0.03 } = o, [X, Y] = at, W = cols * s, H = rows * s;
  if (o.frame !== false) {
    const f = [X - rim, Y - rim, W + 2 * rim, H + 2 * rim];
    for (const [m, a] of [[1, 0.08], [0.6, 0.1], [0.28, 0.13]]) g.rect(f[0] + rim * 0.4 * m, f[1] + rim * 0.9 * m, f[2], f[3], { fill: look.shadow, alpha: a, r: rim * 0.6 });
    g.rect(...f, { fill: g.linear([f[0], f[1]], [f[0] + f[2] * 0.4, f[1] + f[3]], [[0, shade(look.enamel, 0.24)], [0.3, look.enamel], [1, shade(look.enamel, -0.3)]]), stroke: look.edge, width: 1.3, r: rim * 0.5 });
    g.rect(X - rim * 0.16, Y - rim * 0.16, W + rim * 0.32, H + rim * 0.32, { fill: mix(look.black, look.paper, 0.42), stroke: look.edge, width: 1.4 });
    for (const x of [f[0] + rim * 0.5, f[0] + f[2] - rim * 0.5]) for (const y of [f[1] + rim * 0.5, f[1] + f[3] - rim * 0.5]) g.circle([x, y], rim * 0.17, { fill: look.brass, stroke: look.edge, width: 0.9 }).line([[x - rim * 0.1, y - rim * 0.06], [x + rim * 0.1, y + rim * 0.06]], { stroke: look.edge, width: 1 });
  }
  const e = s * gap;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = X + i * s, y = Y + j * s; if (x > g.env.view[2] || x + s < g.env.view[0] || y > g.env.view[3] || y + s < g.env.view[1]) continue;
    const c = coverage(inside, x, y, s, n), k = lerp(c >= 0.5 ? 1 : 0, c, soft), fill = mix(look.paper, color, k);
    g.rect(x + e, y + e, s - 2 * e, s - 2 * e, { fill });
    if (s / g.px > 20) g.line([[x + e, y + s - e], [x + e, y + e], [x + s - e, y + e]], { stroke: shade(fill, 0.5), width: 1, alpha: 0.6, cap: "butt" });
  }
  return g;
}

// ==== LAYOUT =====================================================================================================
/** Left and right edge of each column. columns(560, 4, 20, 40) is four columns in 560, 20 apart, starting at x = 40. */
export const columns = (w, n, gap, x = 0) => { const c = (w - gap * (n - 1)) / n; return range(n, (i) => [x + i * (c + gap), x + i * (c + gap) + c]); };
/** Pale blue guide lines, the kind printers' cameras could not see. cols from columns(). */
export function guides(g, look, cols, y0, y1, o = {}) {
  const { alpha: a = 1, grow = 1 } = o, y = lerp(y0, y1, grow);
  if (a <= 0.01) return g;
  for (const [l, r] of cols) g.rect(l, y0, r - l, y - y0, { fill: look.cyan, alpha: 0.1 * a });
  return g.line(cols.flatMap(([l, r]) => [[[l, y0], [l, y]], [[r, y0], [r, y]]]), { stroke: look.cyan, width: 1.3, alpha: 0.85 * a, cap: "butt" });
}
/** Set words in a column. at is the top left of the first line. o: { width, size, lead (line height), weight, align: 0 left, 0.5 center, 1 right, rag: slide each line, color } Returns the height. */
export function text(g, look, words, at, o = {}) {
  const { width = 125, size = 13, lead = size * 1.36, weight = 480, align = 0, color = look.black, font = SANS, track = 0 } = o, t = { font, weight, track }, lines = [];
  for (const para of words.split("\n")) { let cur = ""; for (const w of para.split(" ")) { const next = cur ? cur + " " + w : w; if (cur && g.measure(next, size, t) > width) { lines.push(cur); cur = w; } else cur = next; } lines.push(cur); }
  if (g.px * 3.2 > size) lines.forEach((l, i) => { const w = g.measure(l, size, t); g.rect(at[0] + (width - w) * align, at[1] + i * lead + size * 0.3, w, size * 0.5, { fill: color, alpha: 0.55 * (o.alpha ?? 1) }); });
  else lines.forEach((l, i) => g.type(l, [at[0] + (width - g.measure(l, size, t)) * align, at[1] + i * lead + size * 0.86], size, { ...t, fill: color, anchor: "left", base: "alphabetic", alpha: o.alpha }));
  return lines.length * lead;
}
/** The poster every layout page uses: 640 x 905, margins of 40, four columns 20 apart (POSTER.cols), a black bird on the left looking at a red dot that fills columns three and four. */
export const POSTER = { w: 640, h: 905, cols: columns(560, 4, 20, 40), dot: [465, 300], r: 135 };
const PIECES = [
  { at: [40, 52], s: [270, 60], loose: 1.12, draw: (g, l) => text(g, l, "Saturday 12 June\nSeven until noon", [0, 0], { width: 260, size: 21, lead: 28, weight: 620 }) },
  { at: [40, 462], s: [420, 230], loose: 0.52, slip: [96, 26], draw: (g, l) => { for (const [i, w] of ["Cherry", "market"].entries()) g.type(w, [-7, 98 + i * 112], 132, { font: SANS, weight: 780, anchor: "left", base: "alphabetic", fill: l.black, track: -5 }); } },
  { at: [40, 760], s: [125, 100], loose: 1.18, slip: [12, -14], draw: (g, l) => text(g, l, "On the quay, by the green boat.", [0, 0], { weight: 620, size: 15, lead: 20 }) },
  { at: [185, 760], s: [125, 100], loose: 1.18, slip: [4, 30], draw: (g, l) => text(g, l, "Eleven growers bring sweet cherries, sour cherries and jam.", [0, 0], { size: 13.5, lead: 18 }) },
  { at: [330, 760], s: [125, 100], loose: 1.14, slip: [-20, -48], draw: (g, l) => text(g, l, "Taste before you buy. The dark ones are the sweetest.", [0, 0], { size: 13.5, lead: 18 }) },
  { at: [475, 760], s: [125, 100], loose: 1.14, slip: [-13, -2], draw: (g, l) => text(g, l, "Bring a bag. If it rains we move under the bridge.", [0, 0], { size: 13.5, lead: 18 }) },
];
/** o: { at: top left, tidy: 1 everything on the grid and one thing much the biggest, 0 scattered and all about the same size; lines: 0-1 the blue columns; dot: false leaves the dot out; lift } */
export function poster(g, look, o = {}) {
  const { at = [0, 0], tidy = 1, lines = 0, lift = 0.35 } = o, [X, Y] = at, m = 1 - tidy, { w, h, cols } = POSTER;
  sheet(g, look, X, Y, w, h, { lift, color: o.color });
  g.with({ at }, () => {
    if (lines > 0) guides(g, look, cols, 0, h, { alpha: lines });
    PIECES.forEach((q, i) => { const s = q.slip ?? [(hash(i, 31) - 0.42) * 96, (hash(i, 32) - 0.62) * 120], c = [q.at[0] + q.s[0] / 2 + s[0] * m, q.at[1] + q.s[1] / 2 + s[1] * m]; g.with({ at: c, rot: (hash(i, 33) - 0.5) * 0.42 * m, scale: lerp(1, q.loose, m) }, () => g.with({ at: [-q.s[0] / 2, -q.s[1] / 2] }, () => q.draw(g, look))); });
    g.with({ at: [198 + 14 * m, 434 - 24 * m], rot: 0.16 * m, scale: 1 - 0.32 * m }, () => bird(g, look, { at: [0, 0], k: 0.525 }));
    if (o.dot !== false) dot(g, look, POSTER.dot, POSTER.r, { wet: 0 });
  });
  return g;
}

// ==== PERSPECTIVE ================================================================================================
/** An eye looking level across flat ground, so upright things stay upright. x is right, y is away, z is up. The eye is at `eye` in space and
 *  straight ahead of it lands on `at` on the page (that is also the horizon). f sets the zoom, yaw turns the head to the right, in degrees. */
export function view({ at = [0, 0], f = 600, eye = [0, 0, 1], yaw = 0 } = {}) {
  const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), near = 0.02, rel = ([x, y, z = 0]) => { x -= eye[0]; y -= eye[1]; return [x * c - y * s, x * s + y * c, z - eye[2]]; }, put = ([x, y, z]) => [at[0] + (f * x) / y, at[1] - (f * z) / y], cut = (a, b) => { const t = (near - a[1]) / (b[1] - a[1]); return [lerp(a[0], b[0], t), near, lerp(a[2], b[2], t)]; };
  const cam = { at, f, eye, yaw,
    /** Page point of a space point (it must be in front of the eye). */
    p: (q) => put(rel(q)), depth: (q) => rel(q)[1],
    /** How large one unit looks at this point, on the page. */
    size: (q) => f / Math.max(near, rel(q)[1]),
    /** Where every line in this direction ends: its vanishing point, or null if it runs level across the view. */
    vanish: ([x, y, z = 0]) => { const d = [x * c - y * s, x * s + y * c, z]; return Math.abs(d[1]) < 1e-6 ? null : put(d); },
    line: (a, b) => { let A = rel(a), B = rel(b); if (A[1] < near && B[1] < near) return []; if (A[1] < near) A = cut(A, B); else if (B[1] < near) B = cut(B, A); return [put(A), put(B)]; },
    poly: (pts) => { const q = pts.map(rel), out = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (a[1] >= near) out.push(put(a)); if (a[1] >= near !== b[1] >= near) out.push(put(cut(a, b))); }); return out; },
  };
  return cam;
}
/** A box standing in that view. at is its near left bottom corner, size [wide, deep, high]. haze 0-1 fades it into the air. */
export function block(g, look, cam, { at: [x, y, z = 0], size: [w, d, h], color, edge = look.edge, width = 1, haze = 0 }) {
  const [ex, ey, ez] = cam.eye, X = x + w, Y = y + d, Z = z + h, faces = [];
  if (ez > Z) faces.push([[[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], 0.22]); if (ez < z) faces.push([[[x, y, z], [X, y, z], [X, Y, z], [x, Y, z]], -0.5]);
  if (ex < x) faces.push([[[x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]], 0.06]); if (ex > X) faces.push([[[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], -0.36]);
  if (ey < y) faces.push([[[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]], -0.12]); if (ey > Y) faces.push([[[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], -0.12]);
  for (const [q, k] of faces) g.poly(cam.poly(q), { fill: hazed(look, shade(color, k), haze), stroke: edge && hazed(look, edge, haze), width });
  return g;
}
/** A color seen through `d` lengths of air: the air scatters blue light in and takes contrast out. d = 0 is here, 3 is nearly gone. */
export const hazed = (look, color, d, air = mix(look.ground, look.cyan, 0.3)) => mix(color, air, 1 - Math.exp(-d));
/** A ridge of hills across the page. y is its foot, high its height, d how much air is in front of it. */
export function hills(g, look, { x0 = g.env.view[0], x1 = g.env.view[2], y, high = 90, wide = 260, seed = 1, d = 1, color = look.enamel, down = 0 }) {
  const step = Math.max(3, (x1 - x0) / 160), top = []; for (let x = Math.floor(x0 / step) * step - step; x < x1 + step * 2; x += step) { const u = x / wide; top.push([x, y - high * clamp(0.52 + 0.62 * noise2(u, 0, seed) + 0.2 * noise2(u * 2.7, 3, seed) + 0.06 * noise2(u * 8, 7, seed), 0.04, 1.4)]); }
  const c = hazed(look, color, d);
  g.poly([...top, [top.at(-1)[0], y + down], [top[0][0], y + down]], { fill: g.linear([0, y - high], [0, y + down], [[0, c], [1, hazed(look, color, d + 0.7)]]) });
  return g.line(top, { stroke: hazed(look, look.edge, d + 0.35), width: 1 });
}
/** Steel portal over a railway: two posts and a beam. y is how far away it stands, half its half width, high the underside of the beam. */
export function gantry(g, look, cam, { x = 0, y, half = 1, high = 2, t = 0.07, haze = 0, color = look.enamel }) {
  const o = { color, haze }; for (const s of [-1, 1]) block(g, look, cam, { at: [x + s * half - t / 2, y, 0], size: [t, t, high], ...o }); for (const s of [-1, 1]) block(g, look, cam, { at: [x + s * half - t, y - t / 2, 0], size: [2 * t, 2 * t, t * 1.2], ...o });
  return block(g, look, cam, { at: [x - half - t * 1.6, y, high], size: [2 * half + t * 3.2, t, t * 1.5], ...o });
}
/** Railway track running straight away. from and to are distances, half is half the gauge, gap the distance between ties. */
export function track(g, look, cam, { x = 0, from = 1, to = 400, half = 0.3, gap = 0.3, tie = 0.1, haze = () => 0, bed = true }) {
  const near = from + 1e-4, far = Math.min(to, 60 * from); if (bed) g.poly(cam.poly([[x - half * 1.75, near, 0], [x + half * 1.75, near, 0], [x + half * 1.45, to, 0], [x - half * 1.45, to, 0]]), { fill: g.linear(cam.p([x, to, 0]), cam.p([x, near, 0]), [[0, mix(look.ground, look.shadow, 0.1)], [1, mix(look.ground, look.shadow, 0.24)]]) });
  for (let k = Math.floor((far - from) / gap); k >= 0; k--) { const y = from + k * gap + gap * 0.3; const seen = (cam.size([x, y, 0]) * tie) / g.px, wood = mix(look.black, look.brass, 0.34); if (seen < 0.5) continue; block(g, look, cam, { at: [x - half * 1.5, y, 0], size: [half * 3, tie, 0.028], color: wood, haze: haze(y), width: 0.8, edge: seen > 4 ? mix(wood, look.edge, clamp((seen - 4) / 16)) : null }); }
  for (const s of [-1, 1]) block(g, look, cam, { at: [x + s * half - 0.016, near, 0.028], size: [0.032, to - near, 0.05], color: mix(look.enamel, look.paper, 0.45), width: 0.7 });
  return g;
}

// ==== MOTION =====================================================================================================
/** Pictures in one turn of the drum, and slits in its wall. */
export const FRAMES = 12;
/** One bounce, u from 0 to 1 and around again. h is the height of the ball's foot (0 to 1), squash goes straight into dot(). It is on the ground for the first sixth. */
export function hop(u) { u -= Math.floor(u); const w = 1 / 6; if (u < w) return { h: 0, squash: -0.17 + 0.58 * Math.sin((Math.PI * u) / w) }; const v = (u - w) / (1 - w); return { h: 4 * v * (1 - v), squash: -0.17 * (1 - 2 * v) ** 2 }; }
/** Draw picture i of the bounce. map(x, y) turns a place in the picture (x 0 to w, y 0 to h, y down) into a page point, so it can lie on a curved wall. */
export function frameArt(g, look, map, i, { w = 136, h = 100, r = w * 0.125, color = look.red } = {}) {
  const { h: up, squash } = hop(i / FRAMES), sy = 1 - squash, sx = 1 / sy, floor = h * 0.86, y = floor - r * sy - up * (floor - 2 * r - h * 0.1), n = range(72, (k) => (k / 72) * TAU);
  g.line(range(25, (k) => map(w * lerp(0.08, 0.92, k / 24), floor)), { stroke: look.black, thick: h * 0.014 });
  g.poly(n.map((a) => map(w / 2 + r * sx * (1.05 - 0.55 * up) * Math.cos(a), floor + h * 0.045 + h * 0.022 * Math.sin(a))), { fill: look.black, alpha: 0.5 - 0.3 * up });
  g.poly(n.map((a) => map(w / 2 + r * sx * Math.cos(a), y + r * sy * Math.sin(a))), { fill: color });
  return { x: w / 2, y, r, squash };
}
/** The zoetrope: an open drum with twelve slits, a strip of twelve pictures around the inside, on a turned foot.
 *  o: { at: center of the drum's floor on the page, R, tall, pitch: how far above it we look from (degrees), turn: in pictures, 1 is a twelfth of a turn,
 *  step: which picture comes first (add 1 per slit that passes and the pictures stay put and move), veil: 0 a wall with slits, 1 the pale blur of a fast wall,
 *  art(g, look, map, i, size): draws picture i, default the bounce; inside(g): anything between the far and near walls } */
export function zoetrope(g, look, o) {
  const { at, R = 260, tall = 205, pitch = 24, turn: tn = 0, step = 0, veil = 0, art = frameArt, foot = true } = o, S = Math.sin(rad(pitch)), C = Math.cos(rad(pitch)), A = TAU / FRAMES;
  // a: angle around the drum, 0 at the front. z: height
  const pt = (a, z, q = R) => [at[0] + q * Math.sin(a), at[1] + q * Math.cos(a) * S - z * C], H = Math.PI / 2, arcAt = (z, a, b, q) => range(97, (i) => pt(lerp(a, b, i / 96), z, q)), s0 = tall * 0.5, s1 = tall * 0.88, slit = 0.052;
  const across = (stops) => g.linear([at[0] - R, 0], [at[0] + R, 0], stops), E = look.enamel, B = look.brass;
  if (foot) { const w = space(g, { yaw: 0, pitch, at }); w.shadow([R * 0.1, 0, -tall * 0.72], R * 0.95, R * 0.95, 0.5); const z = -tall * 0.72, k = R / 260; w.lathe({ at: [0, 0, z], n: 96, profile: [[0, 0], [R * 0.5, 0], [R * 0.52, 5 * k], [R * 0.52, 17 * k], [R * 0.49, 22 * k], [R * 0.34, 27 * k], [R * 0.2, 36 * k], [R * 0.13, 50 * k]], color: E, gloss: 0.3, creases: [3, 5] });
    w.lathe({ at: [0, 0, z + 50 * k], n: 64, profile: [[R * 0.13, 0], [R * 0.145, 5 * k], [R * 0.13, 11 * k], [R * 0.08, 18 * k], [R * 0.07, 34 * k], [R * 0.1, 40 * k], [R * 0.07, 46 * k], [R * 0.075, 62 * k], [R * 0.2, tall * 0.72 - 50 * k]], color: B, gloss: 0.6, creases: [2, 4, 6] }); w.done(); }
  const holes = (front) => range(FRAMES, (j) => (((j + tn) * A) % TAU + TAU) % TAU).map((a) => (a > Math.PI ? a - TAU : a)).filter((a) => (front ? Math.abs(a) < H - 0.03 : Math.abs(a) > H + 0.03)).map((a) => [pt(a - slit, s0), pt(a + slit, s0), pt(a + slit, s1), pt(a - slit, s1)]);
  const wall = (front) => (front ? [...arcAt(0, -H, H), ...arcAt(tall, H, -H)] : [...arcAt(0, -H, -H - Math.PI), ...arcAt(tall, -H - Math.PI, -H)]);
  const rim = (z, a, b, t, c, q) => g.line(arcAt(z, a, b, q), { stroke: look.edge, thick: t + 2.4 * g.px, cap: "butt" }).line(arcAt(z, a, b, q), { stroke: across([[0, shade(c, -0.1)], [0.25, shade(c, 0.6)], [0.5, c], [1, shade(c, -0.45)]]), thick: t, cap: "butt" });
  g.with({ alpha: 1 - 0.55 * veil }, () => { rim(tall * 0.02, H - 0.02, H + Math.PI + 0.02, 9, B, R + 4.5); });
  g.ellipse(at, R, R * S, { fill: shade(E, -0.55), stroke: look.edge, width: 1 });
  // far wall, seen from inside
  const back = wall(false), dim = across([[0, shade(E, -0.52)], [0.3, shade(E, -0.36)], [0.75, shade(E, -0.12)], [1, shade(E, -0.3)]]);
  g.poly(veil > 0.5 ? [back] : [back, ...holes(false)], { fill: dim, rule: "evenodd" });
  if (veil <= 0.5) g.line(holes(false).map((q) => [...q, q[0]]), { stroke: look.edge, width: 0.8 });
  // the strip of pictures around the lower half
  const z0 = tall * 0.05, z1 = tall * 0.46, w = R * A, h = z1 - z0, band = [...arcAt(z0, -H, -H - Math.PI, R - 1), ...arcAt(z1, -H - Math.PI, -H, R - 1)];
  g.poly(band, { fill: across([[0, shade(look.paper, -0.34)], [0.3, shade(look.paper, -0.12)], [0.75, look.paper], [1, shade(look.paper, -0.2)]]), stroke: look.edge, width: 1 });
  g.with({ clip: band }, () => { for (let j = 0; j < FRAMES; j++) { const a0 = ((((j + tn) * A) % TAU) + TAU) % TAU; if (Math.cos(a0) > 0.24) continue; const map = (x, y) => pt(a0 + Math.PI * 0 - (x / w - 0.5) * A, z1 - y, R - 1); g.line([map(0, 0), map(0, h)], { stroke: look.black, width: 1, alpha: 0.55 }); art(g, look, map, (((j + step) % FRAMES) + FRAMES) % FRAMES, { w, h }); } });
  rim(tall, H, H + Math.PI, 7, B);
  o.inside?.(g);
  // near wall
  const front = wall(true), lit = across([[0, shade(E, -0.12)], [0.2, shade(E, 0.32)], [0.42, shade(E, 0.04)], [0.8, shade(E, -0.34)], [1, shade(E, -0.5)]]), near = holes(true);
  if (veil < 1) g.with({ alpha: 1 - veil }, () => { g.poly([front, ...near], { fill: lit, rule: "evenodd" }); g.line(near.map((q) => [...q, q[0]]), { stroke: look.edge, width: 1 }).line(near.map((q) => [q[0], q[3]]), { stroke: shade(E, 0.5), width: 1.4 }); });
  if (veil > 0) g.poly(front, { fill: lit, alpha: 0.12 * veil });
  g.line([[pt(-H, 0), pt(-H, tall)], [pt(H, 0), pt(H, tall)]], { stroke: look.edge, width: 1.3 });
  g.with({ alpha: 1 - 0.55 * veil }, () => { rim(tall * 0.02, -H, H, 9, B, R + 4.5); }); rim(tall, -H - 0.03, H + 0.03, 7, B);
  return g;
}
