import { P, TAU, add, clamp, cubic, dist, dot, hash, lerp, part, perp, polar, rad, range, solve, smooth, sub, through, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, turned } from "../../engine/solid.mjs";

// Shared objects for the Objects field. All in world units, drawn with colors from look.mjs.
//   Shadows  dropColor, cast                     Wire      wire, coil, helix, worm, zigzag, current, contacts
//   Cloth    cloth, paper, tag                   Metal     round, roundStops, cut, screw, rivet, shelf
//   Pin      pinShape, safetyPin, pucker         Clock     clock, dial, clockShadow, clockHandle
//   Pen      penShape, pen, finger               Bottle    cork, bottle
//   Kitchen  toast, toaster, toasterShape, kettle, water, bubbles, steam
//   Outside  umbrellaRig, umbrella, rain         Light     bulb, flame
// g is the page. w is a space from engine/solid.mjs. Moving effects take t, the clock in seconds.

const LIT = unit([-0.5, -0.86]); // where the light comes from on the page
/** Points moved sideways toward the light by k, for highlights that stay on the lit side around every bend. */
const lean = (pts, k) => pts.map((p, i) => { const n = perp(unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]))); return add(p, n, dot(n, LIT) * k); });

// ---- Shadows. Everything hangs in front of the page and drops one flat shadow, down and to the right.
/** The color of a shadow on `ground`. ground "any" gives a see-through one. */
export const dropColor = (ground, look) => (ground === "any" ? alpha(look.shadow, 0.26) : shade(ground, -0.17));
/** cast(g, look, shapes, { by: [dx, dy], on }): shapes are lists of points. `on` is the color under the shadow (default the page), or "any" when it falls across several things. */
export function cast(g, look, shapes, o = {}) {
  const { by = [16, 20], on = look.ground, alpha: a = 1 } = o, c = dropColor(on, look);
  return g.with({ alpha: a, at: by }, () => { for (const s of shapes) g.poly(s, { fill: c, stroke: c, width: 0.5 }); });
}

// ---- Wire and coils
/** Bent wire. pts: page points. { thick: 9, color, cast: [dx, dy] or nothing, on, heat: 0 to 1, alpha } */
export function wire(g, look, pts, o = {}) {
  const { thick = 9, color = look.blue, cast: by, on = look.ground, cap = "butt", heat = 0, alpha: a, edge = look.edge } = o;
  if (pts.length < 2 || a === 0) return;
  if (by) g.line(pts.map((p) => add(p, by)), { stroke: dropColor(on, look), thick, cap, alpha: a });
  if (heat > 0.02) {
    const c = heat < 0.5 ? mix(color, look.hot, heat * 2) : mix(look.hot, look.glow, (heat * 2 - 1) * 0.55);
    for (const [k, s] of [[4.6, 0.16], [3, 0.26], [1.9, 0.5]]) g.line(pts, { stroke: look.hot, thick: thick * k, alpha: s * heat, cap });
    g.line(pts, { stroke: c, thick: thick * 1.1, cap }); g.line(pts, { stroke: mix(c, look.cream, 0.85 * heat), thick: thick * 0.42, cap });
    return;
  }
  g.line(pts, { stroke: edge, thick: thick + 2.4 * g.px, cap, alpha: a }).line(pts, { stroke: shade(color, -0.12), thick, cap, alpha: a });
  g.line(lean(pts, thick * 0.12), { stroke: shade(color, 0.1), thick: thick * 0.56, cap, alpha: a }).line(lean(pts, thick * 0.22), { stroke: shade(color, 0.62), thick: thick * 0.13, cap, alpha: (a ?? 1) * 0.9 });
}
/** A coil seen from the side, from a to b. { r, turns, thick, color, tilt: how far you see into the loops, hand: 1 or -1, part: "back" or "front" }
 *  Draw part "back", then whatever runs through the middle, then part "front". Leave part out for the whole coil.
 *  Both ends lie at the front, on the axis, heading sideways, so a straight wire can run into them: hand 1 comes in from the left when a is above b. */
export function coil(g, look, { a, b, r = 40, turns = 7, thick = 9, color, tilt = 0.16, wide = false, hand = 1, part: which, heat, on, cast: by, ...o }) {
  const d = unit(sub(b, a)), n = perp(d).map((v) => v * -hand), L = dist(a, b), M = 48, N = Math.round(turns * M), deep = wide ? r * tilt : Math.min(r * tilt, (0.6 * L) / (turns * TAU)), pt = (i) => { const w = (i / N) * turns * TAU; return add(add(a, d, (L * i) / N + (Math.cos(w) - 1) * deep), n, Math.sin(w) * r); };
  const back = [], front = [];
  for (let h = -1; h < turns * 2; h++) { const i0 = Math.max(0, (h + 0.5) * (M / 2) - 1), i1 = Math.min(N, (h + 1.5) * (M / 2) + 1); if (i1 > i0 + 1) (h % 2 === 0 ? back : front).push(range(i1 - i0 + 1, (k) => pt(i0 + k))); }
  if (by) wireShadow(g, look, range(N + 1, pt), thick, by, on);
  if (which !== "front") for (const p of back) wire(g, look, p, { thick, color: shade(color ?? look.blue, -0.32), heat: heat ? heat * 0.8 : 0, ...o });
  if (which !== "back") for (const p of front) wire(g, look, p, { thick, color, heat, ...o });
}
const wireShadow = (g, look, pts, thick, by, on = look.ground) => g.line(pts.map((p) => add(p, by)), { stroke: dropColor(on, look), thick, cap: "round" });
/** Points of a screw or worm lying along x in a space: { from, to, r, pitch, lead: the length over which it opens out from its axis, at: [y, z] of the axis } */
export const helix = ({ from, to, r, pitch, lead = 0, at = [0, 0] }) => { const N = Math.ceil((Math.abs(to - from) / pitch) * 40); return range(N + 1, (i) => { const x = lerp(from, to, i / N), k = lead ? smooth(Math.min(x - from, to - x) / lead) : 1, a = (x / pitch) * TAU; return [x, at[0] - Math.cos(a) * r * k, at[1] + Math.sin(a) * r * k]; }); };
/** Draws a helix in a space with its far half behind its near half. Takes what helix takes, and { thick, color, span: [x0, x1] to draw only a stretch of it, layer, heat, cast, on, ghost: 0 to 1 for a faint view of a hidden stretch }.
 *  To run it through something solid, draw one stretch on a lower layer and the stretch that comes out toward you on a higher one. */
export function worm(w, look, { ghost, thick = 9, color = look.blue, span, layer = 0, heat, cast: by, on, alpha: a, ...h }) {
  const pts = helix(h).filter((p) => !span || (p[0] >= span[0] && p[0] <= span[1])), near = (p) => p[1] <= (h.at?.[0] ?? 0), runs = [];
  pts.forEach((p, i) => { const f = near(p); if (!runs.length || runs.at(-1).f !== f) { const last = runs.at(-1)?.p.slice(-2) ?? []; runs.at(-1)?.p.push(p); runs.push({ f, p: [...last] }); } runs.at(-1).p.push(p); });
  if (ghost) return w.paint([0, 0, 0], () => w.g.line(pts.map(w.p), { stroke: color, thick, alpha: ghost, cap: "butt" }), { layer });
  if (by) w.paint([0, 1e4, 0], () => wireShadow(w.g, look, pts.map(w.p), thick, by, on), { layer: -1 });
  for (const r of runs) if (r.p.length > 1) w.paint([0, r.f ? -1 : 1, 0], () => wire(w.g, look, r.p.map(w.p), { thick, color: r.f ? color : shade(color, -0.3), heat, alpha: a }), { layer: layer + (r.f ? 0.05 : 0) });
}

// ---- A paper tag on a string. { at: the point it hangs from, text, note, swing: degrees }
export function tag(g, look, { at, text, note, swing = 0, s = 1, cast: by = [9, 12], on }) {
  const w = 58, top = 34, shape = [[-w + 20, top], [w - 20, top], [w, top + 20], [w, top + 98], [-w, top + 98], [-w, top + 20]];
  g.with({ at, rot: rad(swing), scale: s }, () => {
    if (by) cast(g, look, [shape], { by, on });
    g.line([[0, 0], [-5, top * 0.6], [0, top + 17], [5, top * 0.6], [0, 0]], { stroke: look.edge, thick: 3.4 }).line([[0, 0], [-5, top * 0.6], [0, top + 17], [5, top * 0.6], [0, 0]], { stroke: look.cream, thick: 1.8 });
    g.poly(shape, { fill: look.cream, stroke: look.edge, width: 1.1 }).poly(shape.map(([x, y]) => [x * 0.9, top + 49 + (y - top - 49) * 0.88]), { stroke: look.rule, width: 0.9 });
    g.circle([0, top + 17], 8.5, { fill: look.plum, stroke: look.edge, width: 0.8 }).circle([0, top + 17], 3.8, { fill: on ?? look.ground }).line([[0, 0], [0, top + 17]], { stroke: look.cream, thick: 1.8 });
    g.type(text, [0, top + (note ? 57 : 64)], note ? 41 : 44, { fill: look.ink, weight: 500 }); if (note) g.type(note, [0, top + 82], 13.5, { fill: look.ink, italic: true, track: 0.4 });
  });
}

// ---- Safety pin: one wire, a coil and a cap. Its coil is centered on [0, 0] and it lies along x. open: 0 shut, 1 free.
const PIN = { L: 520, r: 27, free: 27, gap: 5 };
/** Where everything on the pin is: { still, coil, arm, tip, on(d): point on the moving arm d units from the coil, cap, out: where a wire can carry on from the cap } */
export function pinShape(open = 0) {
  const { L, r: r0, gap } = PIN, th = rad(PIN.free * open), sweep = 3 * Math.PI - th, r = (r0 * 3 * Math.PI) / sweep, n = 72;
  const loops = range(n + 1, (i) => polar(r + lerp(gap, -gap, i / n), -Math.PI / 2 - (sweep * i) / n)), a0 = loops.at(-1), dir = [Math.cos(th), Math.sin(th)], down = perp(dir), bow = 13 * (1 - open) ** 3;
  const on = (d) => add(add(a0, dir, d), down, bow * Math.sin((Math.PI * d) / (L - 4))), arm = range(41, (i) => on(((L - 6) * i) / 40));
  return { still: [[L + 18, loops[0][1]], loops[0]], coil: loops, arm, tip: arm.at(-1), on, dir, r, cap: [L - 6, 0], in: [L + 40, loops[0][1]], out: [L + 40, r0 - gap] };
}
/** Draws the pin. { open, color, part: "wire" or "cap" for one layer at a time, between: (S) => things drawn over the moving arm, behind: [from, to] the stretch of that arm hidden in cloth, which is left out } */
export function safetyPin(g, look, { open = 0, color = look.blue, thick = 9, cast: by, on, between, behind, part: which, point = true } = {}) {
  const S = pinShape(open), { L } = PIN, H = PIN.r + 21, cap = [...cubic([L - 34, -H + 6], [L - 10, -H - 6], [L + 44, -H - 2], [L + 44, 0], 18), ...cubic([L + 44, 0], [L + 44, H + 2], [L - 10, H + 6], [L - 34, H - 6], 18), ...cubic([L - 34, H - 6], [L - 20, H * 0.4], [L - 20, -H * 0.4], [L - 34, -H + 6], 12)];
  const body = S.arm.slice(0, point ? 38 : 41), needle = () => { const a = S.arm[37], b = S.tip, d = unit(sub(b, a)), n = perp(d), t = thick / 2; g.poly([add(a, n, t), b, add(a, n, -t)], { fill: shade(color, 0.05), stroke: look.edge, width: 1.2 }).line([add(a, n, -t * 0.4), P(a, b, 0.8)], { stroke: shade(color, 0.6), thick: thick * 0.13 }); };
  if (by) { cast(g, look, [cap], { by, on }); const [d0, d1] = behind ?? [0, 0], arm = (a, b) => range(13, (i) => S.on(lerp(a, b, i / 12))); for (const p of [[...S.still, ...S.coil], ...(behind ? [arm(0, d0), arm(d1, L - 40)] : [body])]) wireShadow(g, look, p, thick, by, on); }
  if (which !== "cap") {
    wire(g, look, [S.still[0], ...S.coil.slice(0, 40)], { thick, color }); wire(g, look, [...S.coil.slice(36), ...(behind ? range(13, (i) => S.on(lerp(0, behind[0], i / 12))) : body).slice(1)], { thick, color }); if (behind) wire(g, look, [...range(8, (i) => S.on(lerp(behind[1], 460, i / 8))), ...body.slice(-3)], { thick, color }); if (point) needle();
    between?.(S);
  }
  if (which !== "wire") {
    const lip = cubic([L - 34, -H + 6], [L - 20, -H * 0.4], [L - 20, H * 0.4], [L - 34, H - 6], 12);
    g.poly(cap, { fill: g.linear([0, -H], [0, H], [[0, shade(look.brass, 0.35)], [0.3, look.brass], [0.75, shade(look.brass, -0.16)], [1, shade(look.brass, -0.34)]]), stroke: look.edge, width: 1.3 });
    g.line(lip.map((p) => add(p, [8, 0])), { stroke: shade(look.brass, -0.4), width: 0.9 }).line([cubic([L - 2, -24], [L + 24, -20], [L + 24, 20], [L - 2, 24], 16)], { stroke: shade(look.brass, -0.45), width: 1 }).line([cubic([L + 1, -24], [L + 27, -20], [L + 27, 20], [L + 1, 24], 16)], { stroke: shade(look.brass, 0.6), width: 0.9 });
    const lead = smooth(part(open, 0, 0.09)); if (lead > 0 && which !== "cap") g.with({ alpha: lead }, () => { wire(g, look, body.slice(-9), { thick, color }); needle(); }); // the point comes out in front of the cap
  }
  return S;
}

// ---- Cloth and paper
/** A piece of cloth. shape: its outline. { color, stripe: a second color or nothing, gap, weave: spacing of the threads, dir: angle of the stripes } */
export function cloth(g, look, shape, o = {}) {
  const { color = look.cream, stripe = look.plum, gap = 34, weave = 5, dir = Math.PI / 2, folds = [], cast: by, on } = o;
  if (by) cast(g, look, [shape], { by, on });
  g.poly(shape, { fill: color });
  const xs = shape.map((p) => p[0]), ys = shape.map((p) => p[1]), c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], R = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2, d = [Math.cos(dir), Math.sin(dir)], n = perp(d);
  const rows = (q, step, k0 = 0) => { const out = []; for (let k = -Math.ceil(R / step); k * step < R; k++) { const m = add(c, q, (k + k0) * step); out.push([add(m, perp(q), -R), add(m, perp(q), R)]); } return out; };
  g.with({ clip: shape }, () => {
    if (stripe) g.line(rows(n, gap), { stroke: stripe, thick: gap * 0.3, cap: "butt" }).line(rows(n, gap, 0.5), { stroke: stripe, thick: gap * 0.06, cap: "butt" });
    if (weave / g.px > 2.4) { const k = clamp((weave / g.px - 2.4) / 3); g.line(rows(d, weave), { stroke: look.edge, thick: weave * 0.16, alpha: 0.055 * k, cap: "butt" }).line(rows(n, weave), { stroke: look.edge, thick: weave * 0.16, alpha: 0.04 * k, cap: "butt" }); }
    for (const f of folds) g.poly(f, { fill: look.edge, alpha: 0.13 });
  });
  g.poly(shape, { stroke: look.edge, width: 1.2 });
}
/** A sheet of paper lying on the page. { at: its top left corner, w, h, rot, rules: spacing of ruled lines or 0, draw: (g) => things written on it, in its own coordinates } */
export function paper(g, look, { at = [0, 0], w = 400, h = 520, rot = 0, rules = 0, color = look.cream, cast: by = [14, 18], on, holes = 0, draw } = {}) {
  g.with({ at, rot }, () => {
    const s = [[0, 0], [w, 0], [w, h], [0, h]]; if (by) cast(g, look, [s], { by, on });
    g.poly(s, { fill: color, stroke: look.edge, width: 1.1 });
    if (rules) g.line(range(Math.floor((h - rules * 1.6) / rules), (i) => [[w * 0.06, rules * 2 + i * rules], [w * 0.94, rules * 2 + i * rules]]), { stroke: look.water, width: 1.1 });
    for (let i = 0; i < holes; i++) g.circle([w * ((i + 0.5) / holes), 22], 7.5, { fill: on ?? look.ground, stroke: look.edge, width: 0.9 });
    draw?.(g);
  });
}

// ---- Small hardware and side views
/** Side view of something round, such as a rod, tube or barrel: light on one side, shade on the other. { x, y, w, h, color, across: "x" when it stands up, "y" when it lies down, r } */
export function round(g, look, { x, y, w, h, color, across = "x", r = 0, stroke = look.edge, width = 1.2 }) {
  const a = across === "x" ? [[x, 0], [x + w, 0]] : [[0, y], [0, y + h]];
  return g.rect(x, y, w, h, { r, fill: g.linear(a[0], a[1], roundStops(color)), stroke, width });
}
/** The light across a round thing from its left edge to its right, as stops for g.linear: roundStops(color) */
export const roundStops = (c) => [[0, shade(c, -0.1)], [0.2, shade(c, 0.28)], [0.36, shade(c, 0.06)], [0.62, shade(c, -0.08)], [0.88, shade(c, -0.34)], [1, shade(c, -0.28)]];
/** A cut face: wherever a drawing slices through something solid. Pale, with fine section lines. */
export function cut(g, look, shape, color, o = {}) { return g.poly(shape, { fill: shade(color, 0.3), stroke: look.edge, width: 1.3, rule: o.rule }).hatch(shape, { stroke: shade(color, -0.55), gap: o.gap ?? 9, width: 0.8, alpha: 0.6, rule: o.rule, slope: o.slope }); }
/** The head of a screw, seen from the front. */
export function screw(g, look, at, r = 12, turned = 25, color = look.steel) {
  const a = rad(turned), d = [Math.cos(a), Math.sin(a)], n = perp(d), k = r * 0.8, h = r * 0.13;
  g.circle(add(at, [r * 0.12, r * 0.18]), r * 1.03, { fill: look.edge, alpha: 0.35 }).circle(at, r, { fill: g.linear(add(at, LIT, r), add(at, LIT, -r), [[0, shade(color, 0.5)], [0.5, color], [1, shade(color, -0.3)]]), stroke: look.edge, width: 1.1 });
  return g.poly([add(add(at, d, -k), n, -h), add(add(at, d, k), n, -h), add(add(at, d, k), n, h), add(add(at, d, -k), n, h)], { fill: shade(color, -0.6) }).line([add(add(at, d, -k), n, h), add(add(at, d, k), n, h)], { stroke: shade(color, 0.7), width: 0.8 });
}
/** A rivet or pivot pin, seen from the front. */
export const rivet = (g, look, at, r = 10, color = look.steel) => g.circle(at, r, { fill: g.radial(at, r, [[0, shade(color, 0.6)], [0.5, color], [1, shade(color, -0.35)]], add(at, LIT, r * 0.4)), stroke: look.edge, width: 1.1 }).circle(at, r * 0.45, { stroke: shade(color, -0.45), width: 0.8, alpha: 0.7 });

// ---- Alarm clock, a solid for a space. Its dial is centered on `at`, 300 across, and its feet stand 196 below. The bells swing with `ring`.
// { hour, minute, alarm: the hour it is set for, ring: 0 to 1 with t in seconds, body, glow: 0 to 1 for the luminous paint }
export function clock(w, look, { at = [0, 0, 0], hour = 7, minute = 0, alarm = 7, ring = 0, t = 0, body = look.mint, handle = true } = {}) {
  const q = (x, y, z) => [at[0] + x, at[1] + y, at[2] + z], shake = ring * Math.sin(t * 43), k = ring * 0.8 * Math.sin(t * 61);
  for (const sx of [-1, 1]) w.lathe({ at: q(sx * 92, 0, -196), turn: [["y", sx * -24]], profile: [[9, 0], [15, 5], [15, 16], [8, 24], [10, 60], [15, 92]], color: look.brass, gloss: 0.6, n: 28, creases: [2, 3], layer: 0 });
  w.lathe({ at: q(0, 0, 0), axis: "y", profile: [[20, 68], [104, 62], [140, 46], [150, 30], [150, -34], [146, -46], [132, -52]].reverse().map(([r, z]) => [r, z]), color: body, gloss: 0.35, n: 96, layer: 1 });
  // bells on their posts, with the hammer between them
  for (const sx of [-1, 1]) {
    const lean = sx * 24 + sx * k, T = [["y", lean]], base = q(sx * 78, 0, 138), up = turned([0, 0, 1], T);
    w.cylinder({ at: base, turn: T, r: 6, h: 40, color: look.steel, n: 20, layer: 0 });
    w.lathe({ at: add3(base, up, 26), turn: T, profile: [[69, 0], [72, 4], ...through([[71.5, 6], [69, 20], [61, 37], [47, 51], [27, 62], [8, 66]], 3)], color: look.brass, gloss: 0.75, n: 72, creases: [1, 2], layer: 2 });
    w.lathe({ at: add3(base, up, 90), turn: T, profile: [[9, 0], [12, 5], [11, 14], [4, 19], [0.1, 20]], color: look.steel, gloss: 0.7, n: 24, layer: 3 });
  }
  for (const [e, a] of ring > 0.02 ? [[-1, 0.3], [1, 0.3], [shake, 1]] : [[0, 1]]) { const tip = q(e * 13 * ring, 0, 226); w.tube({ points: [q(0, 0, 140), tip], r: 3.6, color: look.steel, alpha: a, layer: 1 }).cylinder({ at: [tip[0] - 17, tip[1], tip[2]], axis: "x", r: 13, h: 34, color: look.plum, n: 28, alpha: a, layer: 1, gloss: 0.3 }); }
  w.decal(q(0, -53, 0), [1, 0, 0], [0, 0, -1], (g) => dial(g, look, { hour, minute, alarm }), { layer: 2 });
  w.lathe({ at: q(0, 0, 0), axis: "y", profile: [[127, -53], [134, -63], [146, -64], [154, -56], [154, -44]], color: look.brass, gloss: 0.7, n: 96, creases: [1, 3], open: false, layer: 3 });
  w.lathe({ at: q(0, 0, 0), axis: "y", profile: [[10, -58], [9, -66], [0.1, -68]].reverse(), color: look.brass, n: 24, layer: 3 });
}
/** The clock's face, flat, 254 across, centered on [0, 0]. */
export function dial(g, look, { hour = 7, minute = 0, alarm = 7, glow = 0, paper: face = look.cream } = {}) {
  const ink = glow ? mix(look.mint, look.glow, 0.35) : look.ink, hand = glow ? ink : look.plum;
  if (!glow) { g.circle([0, 0], 129, { fill: face }).circle([0, 0], 111, { stroke: look.rule, width: 0.8 }); g.line(range(60, (i) => [polar(i % 5 ? 114 : 111, (i / 60) * TAU), polar(121, (i / 60) * TAU)]), { stroke: ink, thick: 1.3 }); }
  if (glow) for (let i = 0; i < 12; i++) g.circle(polar(116, (i / 12) * TAU), i % 3 ? 3 : 4.5, { fill: ink, alpha: glow });
  for (let i = 1; i <= 12; i++) g.type(String(i), add(polar(92, (i / 12) * TAU - Math.PI / 2), [0, 2]), 34, { fill: ink, alpha: glow || 1 });
  if (!glow && alarm != null) { const a = (alarm / 12) * TAU - Math.PI / 2; g.line([[0, 0], polar(66, a)], { stroke: look.blue, thick: 3.2 }).poly([polar(80, a), polar(64, a - 0.1), polar(64, a + 0.1)], { fill: look.blue }); }
  if (glow && alarm != null) { const a = (alarm / 12) * TAU - Math.PI / 2; g.line([[0, 0], polar(66, a)], { stroke: shade(look.blue, 0.3), thick: 3.2, alpha: glow }).poly([polar(80, a), polar(64, a - 0.1), polar(64, a + 0.1)], { fill: shade(look.blue, 0.3), alpha: glow }); }
  const pointer = (a, l, k) => { const d = polar(1, a), n = perp(d); const s = [add(polar(-24, a), n, k * 0.45), add(polar(-10, a), n, k * 0.4), add(polar(l * 0.55, a), n, k * 0.55), add(polar(l * 0.72, a), n, k), polar(l, a), add(polar(l * 0.72, a), n, -k), add(polar(l * 0.55, a), n, -k * 0.55), add(polar(-10, a), n, -k * 0.4), add(polar(-24, a), n, -k * 0.45)]; if (!glow) g.poly(s.map((p) => add(p, [3, 5])), { fill: look.edge, alpha: 0.18 }); g.poly(s, { fill: hand, stroke: glow ? undefined : look.edge, width: 0.8, alpha: glow || 1 }); };
  pointer((((hour % 12) + minute / 60) / 12) * TAU - Math.PI / 2, 68, 8); pointer((minute / 60) * TAU - Math.PI / 2, 102, 6.5);
}
/** Outlines of the clock on the page, for cast(). w: its space */
export const clockShadow = (w, at = [0, 0, 0]) => {
  const c = (x, y, z, r, tilt = 0) => range(40, (i) => { const a = (i / 40) * TAU, v = turned([r * Math.cos(a), 0, r * Math.sin(a)], [["y", tilt]]); return w.p([at[0] + x + v[0], at[1] + y + v[1], at[2] + z + v[2]]); });
  const bell = (sx) => { const T = [["y", sx * 24]], up = turned([0, 0, 1], T), o = add3([at[0] + sx * 78, at[1], at[2] + 138], up, 26); return through([[-72, 0], [-69, 20], [-61, 37], [-47, 51], [-27, 62], [0, 70], [27, 62], [47, 51], [61, 37], [69, 20], [72, 0]], 4).map(([x, z]) => w.p(add3(o, turned([x, 0, z], T)))); };
  return [c(0, -50, 0, 153), c(0, 40, 0, 148), bell(-1), bell(1), ...[-1, 1].map((sx) => [[sx * 48, -104], [sx * 100, -196], [sx * 72, -196], [sx * 30, -110]].map(([x, z]) => w.p([at[0] + x, at[1], at[2] + z])))];
};
/** The bent-wire handle over the bells, as page points, from the left bell to the right one. */
export const clockHandle = (w, at = [0, 0, 0]) => { const f = [Math.sin(rad(24)), Math.cos(rad(24))], b = [78 + f[0] * 108, 138 + f[1] * 108], top = 312; return cubic([-b[0], b[1]], [-b[0] + 6, top + 10], [-62, top + 22], [0, top + 22], 20).concat(cubic([0, top + 22], [62, top + 22], [b[0] - 6, top + 10], [b[0], b[1]], 20).slice(1)).map(([x, z]) => w.p([at[0] + x, at[1], at[2] + z])); };

// ---- Click pen, cut open. The nose opening is at [0, 0] and the pen stands on it, 1126 tall and 168 wide (about 15 units to the millimeter).
const PEN = { R: 84, Ri: 62, joint: -560, top: -1040, seat: -64, collar: -304, reach: 46, wind: 42 };
/** Where things are: { ball, coil: [top, bottom] centers of the spring's ends, button: [x, y] top of the button } */
export const penShape = ({ out = 0, button = out * 0.4 } = {}) => ({ ball: [0, -15 + PEN.reach * out], coil: [[0, PEN.collar + 8 + PEN.reach * out], [0, PEN.seat - 6]], button: [0, PEN.top - 88 + 46 * button], ...PEN });
/** { out: how far the point is out (0 to 1, a little over 1 while pressing), button: 0 up to 1 pressed, cut: how high the front is cut away, spring: a color, or false to leave it out,
 *  inside: () => drawn over the spring but under the cut walls, ink, color, cast } */
export function pen(g, look, { out = 0, button = out * 0.4, cut: open = 560, spring = look.blue, inside, ink = look.ink, color = look.mint, level = 0.7, cast: by, on, clip = true } = {}) {
  const S = penShape({ out, button }), { R, Ri, joint, top, seat, collar } = PEN, e = PEN.reach * out, half = [[R, -200], [82, -166], [76, -128], [66, -92], [54, -60], [40, -30], [28, -8], [24, 0]], bore = [[Ri, -200], [59, -150], [54, -100], [50, seat], [19, seat], [19, 0]];
  const sides = (h) => [...h, ...[...h].reverse().map(([x, y]) => [-x, y])], y1 = -open, btn = top + 46 * button;
  if (by) cast(g, look, [sides([[R, top], ...half]), [[-40, btn - 88], [40, btn - 88], [40, top], [-40, top]], [[-17, 0], [17, 0], [6, S.ball[1]], [-6, S.ball[1]]], ...(clip ? [[[84, top + 20], [116, top + 26], [116, top + 420], [92, top + 420]]] : [])], { by, on });
  // the button, behind the barrel
  round(g, look, { x: -40, y: btn - 88, w: 80, h: 140, color: look.brass, r: 9 });
  // inside: the far wall, darker on the side the light comes from
  const well = sides([[Ri, y1], ...bore]); if (open >= 200) g.poly(well, { fill: g.linear([-Ri, 0], [Ri, 0], [[0, shade(color, -0.62)], [0.55, shade(color, -0.42)], [1, shade(color, -0.3)]]) });
  if (open < 200) spring = false; if (spring) coil(g, look, { a: S.coil[0], b: S.coil[1], r: PEN.wind, turns: 7, hand: -1, color: spring, part: "back" });
  // refill: tube, collar, metal point, ball
  g.circle(S.ball, 7.5, { fill: look.steel, stroke: look.edge, width: 1 });
  round(g, look, { x: -24, y: Math.max(y1 - 200, top + 100) + e, w: 48, h: collar + e - (Math.max(y1 - 200, top + 100) + e), color: look.cream });
  const ink0 = lerp(collar, top + 100, level) + e; g.rect(-15, ink0, 30, collar + e - ink0, { fill: g.linear([-15, 0], [15, 0], roundStops(shade(ink, 0.12))) });
  g.poly([[-17, collar + e], [17, collar + e], [17, -58 + e], [7.5, -20 + e], [-7.5, -20 + e], [-17, -58 + e]], { fill: g.linear([-17, 0], [17, 0], roundStops(look.brass)), stroke: look.edge, width: 1.1 });
  round(g, look, { x: -46, y: collar - 12 + e, w: 92, h: 15, color: look.brass, r: 3 });
  if (spring) coil(g, look, { a: S.coil[0], b: S.coil[1], r: PEN.wind, turns: 7, hand: -1, color: spring, part: "front" });
  // the walls, cut clean through
  for (const sx of [-1, 1]) { cut(g, look, [[R * sx, joint + 14], [Ri * sx, joint + 14], ...bore.map(([x, y]) => [x * sx, y]), ...[...half].reverse().map(([x, y]) => [x * sx, y])], color, { slope: sx * Math.PI / 4 }); if (y1 < joint) cut(g, look, [[R * sx, y1], [Ri * sx, y1], [Ri * sx, joint], [R * sx, joint]], look.plum, { slope: sx * Math.PI / 4 }); }
  if (y1 <= joint + 14) for (const sx of [-1, 1]) cut(g, look, [[R * sx, joint - 1], [Ri * sx, joint - 1], [Ri * sx, joint + 14], [R * sx, joint + 14]], look.brass, { gap: 6 });
  inside?.(S);
  // the part of the barrel left whole
  if (y1 > joint) { const y2 = Math.min(y1, -200), lip = range(13, (i) => [lerp(R, -R, i / 12), y2 + 9 * Math.sin((Math.PI * i) / 12)]); if (open < 200) g.poly(sides(half), { fill: g.linear([-R, 0], [R, 0], roundStops(look.steel)), stroke: look.edge, width: 1.3 }); g.poly([[-R, joint + 14], [R, joint + 14], ...lip], { fill: g.linear([-R, 0], [R, 0], roundStops(color)), stroke: look.edge, width: 1.3 }); round(g, look, { x: -R - 3, y: joint - 1, w: 2 * R + 6, h: 15, color: look.brass }); }
  const u0 = Math.min(joint - 1, y1); if (u0 > top) { const lip = y1 < joint ? range(13, (i) => [lerp(R, -R, i / 12), y1 + 9 * Math.sin((Math.PI * i) / 12)]) : [[R, u0], [-R, u0]]; g.poly([[-R, top + 12], [-R + 12, top], [R - 12, top], [R, top + 12], ...lip], { fill: g.linear([-R, 0], [R, 0], roundStops(look.plum)), stroke: look.edge, width: 1.3 }); g.line([[-R, top + 26], [R, top + 26]], { stroke: shade(look.plum, -0.5), width: 1 }); }
  if (clip) { const c = [[70, top + 34], [108, top + 34], [116, top + 44], [116, top + 392], [110, top + 416], [98, top + 424], [92, top + 410], [100, top + 388], [100, top + 60], [70, top + 60]]; g.poly(c, { fill: g.linear([92, 0], [116, 0], [[0, shade(look.steel, -0.2)], [0.5, shade(look.steel, 0.4)], [1, shade(look.steel, -0.25)]]), stroke: look.edge, width: 1.2 }); }
  return S;
}

// ---- A finger, seen from the back, pointing down. Its tip is at `at`. 104 wide. { rot: degrees, s, long }
export function finger(g, look, { at = [0, 0], rot = 0, s = 1, long = 420, color = look.hand, cast: by, on } = {}) {
  const half = through([[0, 0], [24, -5], [42, -26], [50, -60], [50, -110], [47, -160], [54, -205], [52, -260], [58, -long]], 6), all = [...half, ...[...half].reverse().map(([x, y]) => [-x, y])];
  g.with({ at, rot: rad(rot), scale: s }, () => {
    if (by) cast(g, look, [all], { by: turn(by, -rad(rot)), on });
    g.poly(all, { fill: g.linear([-56, 0], [56, 0], [[0, shade(color, -0.12)], [0.24, shade(color, 0.2)], [0.55, color], [1, shade(color, -0.36)]]), stroke: look.edge, width: 1.3 });
    const nail = [...cubic([-27, -70], [-30, -30], [-22, -12], [0, -11], 10), ...cubic([0, -11], [22, -12], [30, -30], [27, -70], 10), ...cubic([27, -70], [16, -80], [-16, -80], [-27, -70], 10)];
    g.poly(nail, { fill: shade(color, 0.5), stroke: shade(color, -0.45), width: 1 }).line([cubic([-19, -62], [-21, -40], [-17, -26], [-9, -20], 10)], { stroke: shade(color, 0.85), width: 1.6 });
    for (const [y, k] of [[-176, 1], [-188, 0.8], [-198, 0.55]]) g.line(cubic([-30 * k, y], [-12 * k, y - 7], [12 * k, y - 7], [30 * k, y], 12), { stroke: shade(color, -0.5), width: 1.1 });
  });
}

// ---- A cork, a solid for a space, lying along x with its middle at `at`. { len: 300, r: 80, turn: degrees, layer }
export function cork(w, look, { at = [0, 0, 0], len = 300, r = 80, turn: q = 0, layer = 1, alpha: a } = {}) {
  w.lathe({ at: [at[0] - len / 2, at[1], at[2]], axis: "x", turn: [], profile: [[r - 9, 0], [r, 8], [r + 1, len * 0.3], [r + 1, len * 0.7], [r, len - 8], [r - 9, len]], color: look.cork, gloss: 0.08, n: 72, creases: [1, 4], layer, alpha: a });
  const seen = (ang) => [0, -Math.cos(ang), Math.sin(ang)];
  w.paint([at[0], at[1], at[2]], () => {
    const g = w.g;
    for (let i = 0; i < 90; i++) { const ang = hash(i, 3) * TAU + rad(q), n = seen(ang), f = n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2]; if (f < 0.08) continue; const x = at[0] - len / 2 + 12 + hash(i, 4) * (len - 24), s = 2 + 7 * hash(i, 5) ** 2, flat = 0.35 + 0.65 * hash(i, 6); g.poly(range(9, (k) => { const b = (k / 9) * TAU, dx = Math.cos(b) * s, da = (Math.sin(b) * s * flat * 1.6) / r, m = seen(ang + da); return w.p([x + dx, at[1] + m[1] * (r + 1), at[2] + m[2] * (r + 1)]); }), { fill: shade(look.cork, -0.42), alpha: 0.35 + 0.5 * hash(i, 7) }); }
  }, { layer: layer + 0.1 });
  // the end that faces you
  const right = w.eye[0] > 0 ? 1 : -1, end = (k, m = 48) => range(m, (i) => w.p([at[0] + (right * len) / 2, at[1] - Math.cos((i / m) * TAU) * k, at[2] + Math.sin((i / m) * TAU) * k]));
  if (Math.abs(w.eye[0]) > 0.02) w.paint(at, () => { const g = w.g; g.poly(end(r - 9), { fill: shade(look.cork, right > 0 ? -0.16 : 0.22), stroke: look.edge, width: 1.2 }); for (const k of [0.72, 0.45]) g.poly(end((r - 9) * k), { stroke: shade(look.cork, -0.4), width: 0.8, alpha: 0.7 }); }, { layer: layer + 0.2 });
}
/** The neck of a glass bottle, side view. The mouth is at [0, 0], 120 across inside, and it runs down to y = long. */
export function bottle(g, look, { long = 1200, cast: by, on, color = shade(look.mint, -0.62), wine = 420 } = {}) {
  const h = through([[62, 0], [78, 4], [80, 20], [78, 44], [70, 54], [70, 90], [72, 240], [84, 330], [130, 430], [168, 520], [176, 600], [176, long - 22]], 6).concat([[172, long - 8], [160, long]]), all = [...h, ...[...h].reverse().map(([x, y]) => [-x, y])];
  if (by) cast(g, look, [all], { by, on });
  g.poly(all, { fill: g.linear([-176, 0], [176, 0], [[0, shade(color, -0.2)], [0.3, shade(color, 0.16)], [0.55, color], [1, shade(color, -0.42)]]), stroke: look.edge, width: 1.3 });
  g.with({ clip: all }, () => { g.rect(-200, wine, 400, long, { fill: look.plum, alpha: 0.75 }).ellipse([0, wine], 128, 12, { fill: shade(look.plum, 0.18), alpha: 0.9 }); g.poly([[-52, 60], [-40, 60], [-38, 250], [-66, 420], [-120, 540], [-124, long], [-150, long], [-148, 530], [-96, 400], [-54, 250]], { fill: look.cream, alpha: 0.28 }); });
  g.poly([[-72, 92], [72, 92], [74, 262], [-74, 262]], { fill: g.linear([-74, 0], [74, 0], roundStops(look.brass)), stroke: look.edge, width: 1.1 }).line([[-74, 108], [74, 108]], { stroke: shade(look.brass, -0.45), width: 1 });
  g.ellipse([0, 3], 61, 9, { fill: shade(color, -0.55), stroke: look.edge, width: 1.1 }).line([[-79, 26], [79, 26]], { stroke: shade(color, 0.45), width: 1, alpha: 0.6 });
}

// ---- Heat: bread, the toaster and its glowing wire
/** A slice of bread, flat. Its bottom edge is centered on [0, 0]. { w, h, brown: 0 fresh to 1 toasted, bars: x positions the hot wires have printed on it } */
export function toast(g, look, { w = 300, h = 262, brown = 0, bars = [] } = {}) {
  const shape = (k) => { const x = w / 2 - k, neck = x - 13, t = -h + k, b = -k; return [...cubic([-x + 12, b], [-x, b], [-x + 6, b - 10], [-neck, -h * 0.36], 8), ...cubic([-neck, -h * 0.52], [-x - 16, -h * 0.6], [-x - 10, t + 6], [-x * 0.62, t + 2], 12), ...cubic([-x * 0.3, t - 1], [0, t - 3], [0, t - 3], [x * 0.3, t - 1], 6), ...cubic([x * 0.62, t + 2], [x + 10, t + 6], [x + 16, -h * 0.6], [neck, -h * 0.52], 12), ...cubic([neck, -h * 0.36], [x - 6, b - 10], [x, b], [x - 12, b], 8)]; };
  const crumb = mix(look.cream, mix(shade(look.cork, -0.12), look.hot, 0.24), brown * 0.8), inner = shape(13);
  g.poly(shape(0), { fill: mix(shade(look.cork, lerp(-0.12, -0.36, brown)), look.hot, 0.2), stroke: look.edge, width: 1.3 }).poly(inner, { fill: crumb, stroke: shade(look.cork, -0.4), width: 0.8 });
  g.with({ clip: inner }, () => {
    if (brown > 0.02) g.line(bars.map((x) => [[x, -h + 30], [x, -22]]), { stroke: shade(look.cork, -0.42), thick: 11, alpha: 0.55 * brown, cap: "round" });
    for (let i = 0; i < 90; i++) { const x = (hash(i, 11) - 0.5) * w, y = -hash(i, 12) * h, r = 1.2 + 4 * hash(i, 13) ** 2; g.ellipse([x, y], r * 1.4, r, { fill: shade(crumb, -0.2), alpha: 0.65 }, hash(i, 14) * 3); }
  });
}
/** The zigzag of a heating wire: up and down between y0 (top) and y1 (bottom) from x0 to x1. runs must be even, so that both ends come out at the bottom. */
export const zigzag = ({ x0, x1, y0, y1, runs = 12 }) => { const k = (x1 - x0) / (runs - 1), r = k / 2, out = [[x0, y1]]; for (let i = 0; i < runs; i++) { const x = x0 + i * k, up = i % 2 === 0; if (i === runs - 1) { out.push([x, y1]); break; } const y = up ? y0 + r : y1 - r; for (let j = 0; j <= 12; j++) { const a = Math.PI - (Math.PI * j) / 12; out.push([x + r + r * Math.cos(a), up ? y - r * Math.sin(a) : y + r * Math.sin(a)]); } } return out; };
const TOAST = { W: 560, H: 336, D: 214, pane: [-214, 62, 196, 262], slot: -44 };
/** Where the wire goes in and out, as page points: { in, out, path: the zigzag, foot } for a toaster standing at `at` in space w */
export function toasterShape(w, at = [0, 0, 0]) {
  const f = (x, z, y = -TOAST.D / 2) => w.p([at[0] + x, at[1] + y, at[2] + z]), [x0, z0, x1, z1] = TOAST.pane, a = f(x0 + 26, z1 - 18), b = f(x1 - 26, z0 + 2);
  return { f, in: f(-TOAST.W / 2, 34, 0), out: f(TOAST.W / 2, 34, 0), path: zigzag({ x0: a[0], x1: b[0], y0: a[1], y1: b[1] + 24, runs: 12 }) };
}
/** Toaster with a hole cut in its front, 560 wide, standing on `at`. Use a space with yaw 0 and pitch 14.
 *  { down: 1 pushed down, 0 up, lift: how far the bread stands above its lowest place (default from down), heat: 0 to 1, brown, wire: false hides the zigzag, color, cast, on } */
export function toaster(w, look, { at = [0, 0, 0], down = 1, lift = (1 - down) * 128, heat = 0, brown = 0, wire: show = true, color = look.mint, cast: by, on } = {}) {
  const g = w.g, { W, H, D, pane: [x0, z0, x1, z1], slot } = TOAST, S = toasterShape(w, at), f = S.f, R = 86, h = W / 2;
  const front = (k = 0) => [[-h + k, 0], ...range(13, (i) => [-h + R + (R - k) * Math.cos(Math.PI + (i / 12) * (Math.PI / 2)), H - R - (R - k) * Math.sin(Math.PI + (i / 12) * (Math.PI / 2))]), ...range(13, (i) => [h - R + (R - k) * Math.cos(-Math.PI / 2 + (i / 12) * (Math.PI / 2)), H - R - (R - k) * Math.sin(-Math.PI / 2 + (i / 12) * (Math.PI / 2))]), [h - k, 0]];
  const box = (a, b, c, d, r = 26) => [[a + r, b + r, 180], [a + r, d - r, 90], [c - r, d - r, 0], [c - r, b + r, -90]].flatMap(([x, z, q]) => range(7, (i) => { const t = rad(q - (i / 6) * 90 + (q === 180 ? 90 : 90)); return [x + r * Math.cos(t), z + r * Math.sin(t)]; }));
  if (by) w.paint(at, () => cast(g, look, [[...front().map(([x, z]) => f(x, z)), f(h, -18), f(-h, -18)], front().map(([x, z]) => f(x, z, D / 2))], { by, on }), { layer: -2 });
  w.extrude({ at: [at[0], at[1] - D / 2 + 8, at[2] - 20], axis: "y", shape: [[-h + 14, 0], [h - 14, 0], [h - 14, -34], [-h + 14, -34]], h: D - 16, color: look.plum, layer: 0 });
  w.extrude({ at: [at[0], at[1] - D / 2, at[2]], axis: "y", shape: front().map(([x, z]) => [x, -z]), h: D, smooth: true, color, gloss: 0.4, layer: 1 });
  w.paint(at, () => {
    const slice = (y, up) => { const o = w.p([at[0] - 8, at[1] + y, at[2] + 62 + up]), k = Math.cos(rad(14)); g.with({ at: o, scale: [1, k] }, () => toast(g, look, { brown, bars: S.path.length ? range(12, (i) => lerp(S.path[0][0], S.path.at(-1)[0], i / 11) - o[0]) : [] })); };
    // slots in the top, and the bread standing in them
    for (const y of [slot + 92, slot]) { const q = [[-190, y - 20], [176, y - 20], [176, y + 20], [-190, y + 20]].map(([x, yy]) => f(x, H, yy)), hot = heat * 0.7; g.poly(q, { fill: mix(look.night, look.hot, hot * 0.6), stroke: look.edge, width: 1.2 }); if (lift > 4) { const edge = f(0, H, y - 20)[1]; g.with({ clip: [[q[0][0] - 60, edge - 900], [q[1][0] + 60, edge - 900], [q[1][0] + 60, edge], [q[0][0] - 60, edge]] }, () => slice(y, lift)); g.line([q[0], q[1]], { stroke: look.edge, width: 1.3 }); } }
    // the hole in the front
    const rim = box(x0 - 11, z0 - 11, x1 + 11, z1 + 11, 34).map(([x, z]) => f(x, z)), pane = box(x0, z0, x1, z1).map(([x, z]) => f(x, z));
    g.poly(rim, { fill: shade(color, 0.42), stroke: look.edge, width: 1.2 }).poly(pane, { fill: mix(look.night, look.hot, 0.1 * heat) });
    g.with({ clip: pane }, () => { slice(slot, lift); if (heat > 0.02) g.poly(pane, { fill: look.hot, alpha: 0.42 * heat }); g.poly([f(x0, z1), f(x1, z1), f(x1, z1 - 12), f(x0, z1 - 12)], { fill: look.edge, alpha: 0.45 }); if (show) wire(g, look, S.path, { heat }); });
    g.poly(pane, { stroke: look.edge, width: 1.3 });
    // lever and knob
    const lz = lerp(250, 92, down), a = f(238, 262), b = f(238, 84); g.line([a, b], { stroke: look.edge, thick: 9, cap: "round" }); round(g, look, { x: f(212, 0)[0], y: f(0, lz + 11)[1], w: 52, h: 22, color: look.plum, across: "y", r: 9 });
    g.circle(f(238, 44), 17, { fill: g.linear(f(226, 56), f(250, 32), [[0, shade(look.brass, 0.4)], [1, shade(look.brass, -0.25)]]), stroke: look.edge, width: 1.2 }).line([f(238, 44), f(247, 54)], { stroke: look.edge, width: 1.6 });
    for (const [x, y] of [S.in, S.out]) g.rect(x - 9, y - 12, 18, 24, { r: 4, fill: look.plum, stroke: look.edge, width: 1.1 });
  }, { layer: 2 });
  return S;
}

// ---- Water, steam and rain
/** Water inside a shape, up to y = level. rx is the half width of its surface when you look slightly down on it. */
export function water(g, look, shape, level, { rx = 0, cx = 0, color = look.water, deep = 0.78 } = {}) {
  g.with({ clip: shape }, () => { const ys = shape.map((p) => p[1]), bottom = Math.max(...ys); if (level > bottom) return; g.rect(cx - 3000, level, 6000, bottom - level + 1, { fill: g.linear([0, level], [0, bottom], [[0, alpha(color, deep * 0.72)], [1, alpha(shade(color, -0.28), deep)]]) }); if (rx) g.ellipse([cx, level], rx, rx * 0.13, { fill: shade(color, 0.25), stroke: shade(color, -0.35), width: 1 }); else g.line([[cx - 3000, level], [cx + 3000, level]], { stroke: shade(color, 0.7), width: 1.6 }); });
}
/** Bubbles climbing from a list of points to y = level. Runs on the clock, t in seconds. amount 0 to 1 */
export function bubbles(g, look, { from, level, t = 0, amount = 1, n = 70, size = 9, speed = 1 }) {
  for (let i = 0; i < n * amount; i++) { const q = from[Math.floor(hash(i, 21) * from.length)], rate = (0.5 + 0.7 * hash(i, 22)) * speed, u = (t * rate + hash(i, 23)) % 1, y = lerp(q[1], level, u ** 1.25), r = size * (0.35 + 0.65 * hash(i, 24)) * (0.4 + 0.6 * u); g.circle([q[0] + Math.sin(u * 9 + i) * 7 * u + (hash(i, 25) - 0.5) * 60 * u, Math.max(y, level + r)], r, { fill: alpha(look.cream, 0.5), stroke: shade(look.water, -0.45), width: 0.9, alpha: Math.min(1, u * 8) }); }
}
/** Steam, smoke or mist: soft puffs leaving `from` along `dir`, growing as they go. Loops on the clock. { reach, size, amount, color, lift: how much it bends upward } */
export function steam(g, look, { from, dir = [-0.6, -0.8], t = 0, reach = 320, size = 60, amount = 1, color = look.cream, lift = 90, n = 26, speed = 0.32, strength = 0.42 }) {
  if (amount <= 0.01) return; const n2 = perp(dir);
  for (let i = 0; i < n; i++) { const u = (t * speed + i / n) % 1, wob = (hash(i, 31) - 0.5) * 2, p = add(add(from, dir, reach * u * (0.8 + 0.3 * hash(i, 32))), n2, wob * size * 0.75 * u + Math.sin(u * 5 + i) * 9 * u), r = size * (0.16 + 0.9 * u ** 0.8) * (0.7 + 0.5 * hash(i, 33)); g.circle([p[0], p[1] - lift * u * u], r, { fill: g.radial([p[0], p[1] - lift * u * u], r, [[0, alpha(color, strength)], [0.55, alpha(color, strength * 0.7)], [1, alpha(color, 0)]]), alpha: amount * Math.min(1, u * 7) * (1 - u) ** 0.9 }); }
}
/** Rain falling straight down inside box [x0, y0, x1, y1], and stopped by top(x), the height of whatever is in its way at x. Loops on the clock. */
export function rain(g, look, { box: [x0, y0, x1, y1], top = () => Infinity, t = 0, n = 150, color = look.water, amount = 1, len: L = 46 }) {
  const H = y1 - y0 + 200, lines = [], drops = [];
  for (let i = 0; i < n * amount; i++) { const x = lerp(x0, x1, hash(i, 41)), v = 1.5 + 0.5 * hash(i, 42), y = y0 - 100 + ((t * v * 520 + hash(i, 43) * H * 7) % H), end = top(x, i); if (y - L < end) lines.push([[x, y - L], [x, Math.min(y, end)]]); const since = y - end; if (since > 0 && since < 130) { const k = since / 130; for (const s of [-1, 0.4, 1]) drops.push([[x + s * 30 * k, end - 26 * k * (1 - k) * 4 * (0.6 + 0.4 * hash(i, 44)) - 2], 3.2 * (1 - k) * Math.min(1, k * 7)]); } }
  g.line(lines, { stroke: color, thick: 2.6, alpha: 0.85 }); for (const [p, r] of drops) g.circle(p, r, { fill: color });
}

/** An enamel kettle cut down the middle, 372 wide and 430 tall, standing on [0, 0]. Its element is the wire: straight in from the left wall, three loops under water, out through the right.
 *  { level: 0 to 1 full, heat, boil: 0 to 1, t, snap: 0 before the disc in the handle bends over, 1 after, wire: false hides the element, cast, on }. Returns { in, out, spout, disc } */
export function kettle(g, look, { level = 0.72, heat = 0, boil = 0, t = 0, snap = 0, wire: show = true, color = look.mint, cast: by, on } = {}) {
  const half = [...cubic([176, -30], [190, -46], [190, -90], [184, -150], 10), ...cubic([184, -150], [176, -230], [156, -300], [128, -352], 14).slice(1)], inner = half.map(([x, y], i) => [x - 13, i ? y : y - 12]), body = [...half, ...[...half].reverse().map(([x, y]) => [-x, y])], room = [...inner, ...[...inner].reverse().map(([x, y]) => [-x, y])];
  const spout = [...cubic([-180, -176], [-226, -196], [-222, -290], [-276, -330], 14), [-252, -350], ...cubic([-252, -350], [-196, -318], [-196, -262], [-165, -258], 14)], lid = [[-130, -352], ...cubic([-122, -360], [-110, -396], [-40, -404], [0, -404], 12), ...cubic([0, -404], [40, -404], [110, -396], [122, -360], 12), [130, -352]];
  const grip = [...cubic([112, -372], [210, -424], [318, -372], [300, -250], 20), ...cubic([300, -250], [290, -170], [238, -112], [184, -96], 16), ...cubic([182, -132], [224, -146], [256, -190], [264, -252], 16), ...cubic([264, -252], [272, -338], [212, -372], [128, -338], 20)];
  const y0 = -48, top = lerp(y0, -330, level), out = { in: [-178, -112], out: [178, -72], spout: [-266, -344], disc: [228, -372], top };
  if (by) cast(g, look, [body, spout, lid, grip.slice(0, 38).concat([[184, -96], [150, -240]]), [[-186, 0], [186, 0], [180, -34], [-180, -34]], range(20, (i) => polar(17, (i / 20) * TAU, [0, -420]))], { by, on });
  g.poly(grip, { fill: g.linear([200, -400], [300, -140], [[0, shade(look.plum, 0.28)], [0.35, look.plum], [1, shade(look.plum, -0.3)]]), stroke: look.edge, width: 1.3 });
  // steam slips into the handle and warms a small bent disc there. Hot enough, it snaps over and lifts the rod
  { const c = out.disc, bow = lerp(9, -9, snap), w = [[c[0] - 34, c[1] - 14], [c[0] + 34, c[1] - 14], [c[0] + 34, c[1] + 20], [c[0] - 34, c[1] + 20]]; g.poly(w, { fill: look.night, stroke: look.edge, width: 1.1 }); const arc = (k) => range(17, (i) => [c[0] - 27 + (54 * i) / 16, c[1] + 6 + k - bow * Math.sin((Math.PI * i) / 16)]); g.line(arc(1.8), { stroke: look.steel, thick: 3.6 }).line(arc(-1.8), { stroke: look.brass, thick: 3.6 }); const y = c[1] + 2 - bow; g.poly([[c[0] - 4, y], [c[0] + 4, y], [c[0] + 4, c[1] - 26 - bow], [c[0] - 4, c[1] - 26 - bow]], { fill: look.cream, stroke: look.edge, width: 1 }).rect(c[0] - 15, c[1] - 34 - bow, 30, 10, { r: 4, fill: look.brass, stroke: look.edge, width: 1.1 }); }
  g.poly(spout, { fill: g.linear([-276, -200], [-170, -260], roundStops(color)), stroke: look.edge, width: 1.3 });
  g.poly(room, { fill: g.linear([-186, 0], [186, 0], [[0, shade(color, -0.6)], [0.3, shade(color, -0.42)], [0.75, shade(color, -0.24)], [1, shade(color, -0.4)]]), stroke: look.edge, width: 1 });
  const E = { a: [0, out.in[1]], b: [0, out.out[1]], r: 122, turns: 3, thick: 9, tilt: 0.2, wide: true, heat }, path = (x0, x1, y) => [[x0, y], [x1, y]];
  if (show) coil(g, look, { ...E, part: "back" });
  const rx = lerp(172, 128, clamp((-top - 150) / 200)) - 3; water(g, look, room, top, { rx, deep: 0.62 });
  if (heat > 0.05) g.with({ clip: room }, () => g.circle([0, -96], 200, { fill: g.radial([0, -96], 200, [[0, alpha(look.hot, 0.42 * heat)], [1, alpha(look.hot, 0)]]) }));
  const from = range(24, (i) => [122 * Math.sin((i / 24) * TAU), -96 + 22 * Math.cos((i / 24) * TAU) - 20]); g.with({ clip: room }, () => bubbles(g, look, { from, level: top, t, amount: boil, n: 90, size: 12, speed: 1.1 }));
  if (show) { coil(g, look, { ...E, part: "front" }); wire(g, look, path(-190, 0, out.in[1]), { heat }); wire(g, look, path(0, 190, out.out[1]), { heat }); }
  for (const sx of [-1, 1]) cut(g, look, [...half.map(([x, y]) => [x * sx, y]), ...[...inner].reverse().map(([x, y]) => [x * sx, y])], color, { slope: (sx * Math.PI) / 4, gap: 7 });
  cut(g, look, [[-176, -30], [176, -30], [174, -44], [-174, -44]], color, { gap: 7 });
  g.poly(lid, { fill: g.linear([-130, 0], [130, 0], roundStops(color)), stroke: look.edge, width: 1.3 }).rect(-134, -356, 268, 9, { r: 4, fill: look.brass, stroke: look.edge, width: 1.1 }); round(g, look, { x: -9, y: -416, w: 18, h: 14, color: look.brass }); g.circle([0, -424], 15, { fill: g.radial([0, -424], 15, [[0, shade(look.plum, 0.5)], [0.6, look.plum], [1, shade(look.plum, -0.3)]], [-5, -430]), stroke: look.edge, width: 1.2 });
  round(g, look, { x: -186, y: -32, w: 372, h: 32, color: look.plum, r: 5 });
  for (const [x, y] of [out.in, out.out]) g.rect(x + (x < 0 ? -14 : -4), y - 13, 18, 26, { r: 4, fill: look.plum, stroke: look.edge, width: 1.1 });
  return out;
}

// ---- Umbrella, for a space. Eight ribs hang from the crown at `at` = [0, 0, 0]; the pole runs down from it. 470 from crown to rim along a rib.
const UMB = { R: 470, a: 178, b: 196, hub: 13, ribs: 8, shut: 5, open: 76, bend: 26 };
/** open is how far the ring has slid up its travel, 0 to 1. Returns { angle: the ribs' lean from the pole in degrees, ring: z of the ring, rib(k): 3D points of rib k from crown to tip, joint(k), arm(k) } */
export function umbrellaRig(open = 1) {
  const { R, a, b, hub, ribs, shut, open: full, bend } = UMB, at = (q) => { const th = rad(q), x = hub + a * Math.sin(th), z = -a * Math.cos(th); return z - Math.sqrt(Math.max(0, b * b - (x - hub * 1.6) ** 2)); };
  const lo = at(shut), hi = at(full), ring = lerp(lo, hi, clamp(open, 0, 1.02)), q = open <= 0 ? shut : open >= 1 ? full : solve((v) => at(v) - ring, shut, full, 40), th = rad(q), curl = rad(bend) * clamp((q - 30) / 46);
  const flat = (() => { const out = [[hub, 0]]; let x = hub, z = 0; const n = 24; for (let i = 1; i <= n; i++) { const s = i / n, f = th + curl * 0.42 - curl * 1.25 * s; x += Math.sin(clamp(f, 0.02, 1.9)) * (R / n); z -= Math.cos(clamp(f, 0.02, 1.9)) * (R / n); out.push([x, z]); } return out; })();
  const az = (k) => (k / ribs) * TAU, put = (k, [x, z]) => [x * Math.cos(az(k)), x * Math.sin(az(k)), z], j = flat[Math.round((a / R) * 24)];
  return { angle: q, ring, flat, az, rib: (k) => flat.map((p) => put(k, p)), joint: (k) => put(k, j), arm: (k) => [put(k, [hub * 1.6, ring]), put(k, j)], travel: [lo, hi] };
}
/** Draws it. { open, colors: two cloth colors, lead: ribs drawn in the accent, as a list of numbers, pole: length, handle: true } Look at it with pitch below 0 to see the ribs. */
export function umbrella(w, look, { open = 1, colors = [look.cream, look.mint], lead = [], pole = 640, handle = true, cloth: a = 1 } = {}) {
  const U = umbrellaRig(open), n = UMB.ribs, rows = 8, cols = 10, idx = (r) => Math.round((r / rows) * 24), g = w.g, tight = clamp((U.angle - 8) / 60);
  for (let k = 0; k < n; k++) {
    const A = U.az(k), B = U.az(k + 1), at = (r, c) => { const [x, z] = U.flat[idx(r)], u = c / cols, s = (r / rows) ** 1.6, mid = Math.sin(Math.PI * u), sag = lerp(0.5, 0.085, tight) * mid * s, an = lerp(A, B, u), chord = Math.cos((B - A) / 2) / Math.cos(an - (A + B) / 2), k2 = lerp(1, chord, 0.75) * (1 - sag); return [x * k2 * Math.cos(an), x * k2 * Math.sin(an), z + 26 * mid * s * tight * 0.6]; };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const q = [at(r, c), at(r, c + 1), at(r + 1, c + 1), at(r + 1, c)], u = [0, 1, 2].map((i) => q[2][i] - q[0][i]), v = [0, 1, 2].map((i) => q[3][i] - q[1][i]); let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...m) || 1; m = m.map((x) => x / l); if (m[2] < 0) m = m.map((x) => -x);
      const outer = m[0] * w.eye[0] + m[1] * w.eye[1] + m[2] * w.eye[2] > 0, col = colors[k % colors.length], fill = outer ? w.tone(m, col) : shade(col, -0.05 - 0.2 * clamp(0.5 - (m[0] * w.light[0] + m[1] * w.light[1]) * 0.9));
      w.face(q, { fill, edge: fill, width: 0.8, layer: outer ? 6 : 0, alpha: a < 1 ? a : undefined });
      if (r === rows - 1) w.line([q[2], q[3]], { stroke: look.edge, width: 1.4, layer: outer ? 6.1 : 0.1 });
    }
    w.line(U.rib(k), { stroke: look.edge, width: 0.9, alpha: 0.6, layer: 0.1 });
  }
  const seen = (pts, r, color, layer) => w.paint([0, 0, 0], () => wire(g, look, pts.map(w.p), { thick: r * 2, color, cap: "round" }), { layer });
  for (let k = 0; k < n; k++) { const on = lead.includes(k); seen(U.arm(k), 2.6, look.steel, 1); seen(U.rib(k), on ? 4.5 : 3, on ? look.blue : look.steel, on ? 1.4 : 1.2); w.paint(U.joint(k), () => rivet(g, look, w.p(U.joint(k)), 5), { layer: 1.5 }); w.paint(U.rib(k).at(-1), () => g.circle(w.p(U.rib(k).at(-1)), 7, { fill: look.brass, stroke: look.edge, width: 1.1 }), { layer: 6.5 }); }
  w.cylinder({ at: [0, 0, -pole], r: 8.5, h: pole + 6, color: look.steel, n: 24, layer: 2 }).cylinder({ at: [0, 0, U.ring - 30], r: 21, h: 38, color: look.plum, n: 40, layer: 2.2 }).cylinder({ at: [0, 0, -12], r: 20, h: 14, color: look.plum, n: 40, layer: 2.1 }).cone({ at: [0, 0, 8], r: 9, top: 3, h: 46, color: look.brass, n: 20, layer: -1 });
  if (handle) { const z = -pole - 70, bend = [[0, 0, -pole + 40], [0, 0, z], ...range(23, (i) => { const f = Math.PI + (Math.PI * (i + 1)) / 23; return [60 + 60 * Math.cos(f), 0, z + 60 * Math.sin(f)]; }), [120, 0, z + 34]]; w.paint([0, 0, z], () => { wire(g, look, bend.map(w.p), { thick: 34, color: look.cork, cap: "round" }); }, { layer: 2.4 }); }
  return U;
}

// ---- A light bulb, 268 wide. The bottom of its brass screw base is at [0, 0]. The wire comes in on the left, makes the filament and goes out on the right.
// { heat: 0 to 1, wire: false to leave the wire out, thick, dark: true on a night ground, hang: true to hang it upside down from its base }. Returns { in, out, center }
export function bulb(g, look, { heat = 0, wire: show = true, thick = 9, dark = false, hang = false } = {}) {
  if (hang) { g.with({ scale: [1, -1] }, () => bulb(g, look, { heat, wire: show, thick, dark, hang: 0 })); g.line([cubic([-112, 318], [-116, 262], [-94, 222], [-72, 186], 14)], { stroke: look.cream, thick: 7, alpha: 0.7 }).line([[-107, 346], [-103, 356]], { stroke: look.cream, thick: 7, alpha: 0.7 }); return { in: [-10, 0], out: [10, 0], center: [0, 300] }; }
  const half = [...cubic([42, -96], [46, -150], [134, -196], [134, -300], 24), ...cubic([134, -300], [134, -378], [74, -432], [0, -432], 24).slice(1)], glass = [...half, ...[...half].reverse().map(([x, y]) => [-x, y])], c = [0, -300];
  if (heat > 0) g.circle(c, 520, { fill: g.radial(c, 520, [[0, alpha(look.glow, 0.7 * heat)], [0.27, alpha(mix(look.glow, look.hot, 0.3), 0.42 * heat)], [0.55, alpha(mix(look.glow, look.hot, 0.75), 0.15 * heat)], [1, alpha(look.hot, 0)]]) });
  g.poly(glass, { fill: g.radial(c, 190, [[0, alpha(look.cream, 0.1 + 0.62 * heat)], [0.75, alpha(mix(look.water, look.glow, heat), 0.2 + 0.3 * heat)], [1, alpha(mix(look.water, look.glow, heat), 0.36 + 0.3 * heat)]]) });
  // the glass stem that holds the two legs apart
  g.poly([[-30, -96], ...cubic([-26, -130], [-16, -150], [-13, -176], [-13, -196], 10), [13, -196], ...cubic([13, -196], [13, -176], [16, -150], [26, -130], 10), [30, -96]], { fill: alpha(look.water, 0.5), stroke: look.edge, width: 1 });
  const w = 74, y = -306, legs = [[-10, -100], [-10, -190], [-w, y]], n = 9, fil = range(n * 24 + 1, (i) => { const u = i / (n * 24); return [lerp(-w, w, u) - Math.sin(u * n * TAU) * 7, y + (1 - Math.cos(u * n * TAU)) * -13 - 16 * Math.sin(Math.PI * u)]; });
  if (show) { wire(g, look, through([[-10, 0], ...legs], 8), { thick }); wire(g, look, through([[10, 0], ...legs.map(([a, b]) => [-a, b])], 8), { thick }); wire(g, look, fil, { thick: thick * 0.62, heat }); for (const s of [-1, 1]) g.circle([s * w, y], 7, { fill: look.steel, stroke: look.edge, width: 1.1 }); }
  if (heat > 0.05) g.circle([0, y - 14], 120, { fill: g.radial([0, y - 14], 120, [[0, alpha(look.glow, 0.75 * heat)], [0.4, alpha(look.glow, 0.32 * heat)], [1, alpha(look.glow, 0)]]) });
  g.poly(glass, { stroke: dark ? shade(look.water, -0.2) : look.edge, width: 1.4 }); if (hang !== 0) g.line([cubic([-104, -340], [-92, -390], [-62, -412], [-34, -418], 14)], { stroke: look.cream, thick: 7, alpha: 0.75 }).line([[-112, -306], [-111, -316]], { stroke: look.cream, thick: 7, alpha: 0.75 });
  const base = [[-42, -100], [42, -100], [42, -22], [24, -6], [-24, -6], [-42, -22]]; g.poly(base, { fill: g.linear([-42, 0], [42, 0], roundStops(look.brass)), stroke: look.edge, width: 1.3 });
  for (let i = 0; i < 4; i++) { const q = -88 + i * 18; g.line([cubic([-45, q], [-20, q + 11], [20, q + 13], [45, q + 5], 14)], { stroke: shade(look.brass, -0.5), thick: 4.5 }).line([cubic([-45, q - 3], [-20, q + 8], [20, q + 10], [45, q + 2], 14)], { stroke: shade(look.brass, 0.6), thick: 1.8 }); }
  return { in: [-10, 0], out: [10, 0], center: c };
}

/** A wooden shelf. at: the middle of its top edge. { w, h } */
export function shelf(g, look, { at, w = 1600, h = 34, cast: by, on } = {}) {
  const [x, y] = at, x0 = x - w / 2; if (by) cast(g, look, [[[x0, y], [x0 + w, y], [x0 + w, y + h], [x0, y + h]]], { by, on });
  g.rect(x0, y, w, h, { r: 3, fill: g.linear([0, y], [0, y + h], [[0, shade(look.cork, 0.2)], [0.16, look.cork], [1, shade(look.cork, -0.26)]]), stroke: look.edge, width: 1.2 });
  for (let i = 0; i < w / 60; i++) { const a = x0 + hash(i, 51) * w * 0.94, q = y + h * (0.28 + 0.56 * hash(i, 52)), l = 40 + 150 * hash(i, 53); g.line([[a, q], [Math.min(a + l, x0 + w - 8), q + 1.5]], { stroke: shade(look.cork, -0.42), width: 0.8, alpha: 0.6 }); }
}
/** Marks where the arm of a pin dips behind cloth and comes back: two small puckered holes and the ridge between them. on: the pin's on(d), from and to: distances from the coil. Give safetyPin the same stretch as `behind`. */
export function pucker(g, look, { on, from, to, thick = 9 }) {
  const mid = range(25, (i) => on(lerp(from, to, i / 24))), n = perp(unit(sub(on(to), on(from)))), k = thick * 1.6;
  g.line(mid.map((p) => add(p, n, thick * 0.55)), { stroke: look.edge, thick: thick * 0.8, alpha: 0.13, cap: "round" }).line(mid.map((p) => add(p, n, -thick * 0.45)), { stroke: look.cream, thick: thick * 0.5, alpha: 0.4, cap: "round" });
  for (const [d, s] of [[from, 1], [to, -1]]) { const p = on(d), v = unit(sub(on(d + 4), on(d - 4))); g.line(cubic(add(add(p, n, -k * 0.8), v, s * 5), add(add(p, n, -k * 0.45), v, -s * 3), add(add(p, n, k * 0.45), v, -s * 3), add(add(p, n, k * 0.8), v, s * 5), 14), { stroke: look.edge, thick: 2.2, cap: "round" }); for (const q of [-2.1, -1.2, 1.2, 2.1]) g.line([add(add(p, n, q * 6), v, s * 5), add(add(p, n, q * 10), v, s * (24 - Math.abs(q) * 5))], { stroke: look.edge, width: 0.9, alpha: 0.45 }); }
}

// ---- Electricity and fire
/** Two spring blades that touch or don't. at: the left end of the lower blade, len: their length, gap: space between the tips, 0 when they touch. The tips meet at [at.x + len - 12, at.y]. */
export function contacts(g, look, { at = [0, 0], len = 150, gap = 0, thick = 6, color = look.brass, spark = 0 } = {}) {
  const [x, y] = at, tip = x + len - 12, up = -34 - gap, bend = cubic([x, y - 40], [x + len * 0.4, y - 40], [x + len * 0.6, y - 15 + up + 34 - 0], [tip + 12, y - 15 + up + 34], 20);
  wire(g, look, [[x, y], [tip + 12, y]], { thick, color }); wire(g, look, bend, { thick, color });
  for (const [cy, k] of [[y - thick / 2, -1], [y - 15 - gap + thick / 2, 1]]) g.rect(tip - 9, k < 0 ? cy - 4.5 : cy, 18, 4.5, { r: 1.5, fill: look.steel, stroke: look.edge, width: 1 });
  if (spark > 0) { const c = [tip, y - 7 - gap / 2]; g.circle(c, 26, { fill: g.radial(c, 26, [[0, alpha(look.glow, spark)], [1, alpha(look.hot, 0)]]) }); }
  for (const cy of [y, y - 40]) g.rect(x - 12, cy - 9, 20, 18, { r: 3, fill: look.plum, stroke: look.edge, width: 1.1 });
}
/** Current in a wire: bright beads moving along pts. on: 0 to 1. Runs on the clock. */
export function current(g, look, pts, { t = 0, on = 1, gap = 44, speed = 90, size = 3.2, color = look.glow } = {}) {
  if (on <= 0.01) return; let run = 0, next = (t * speed) % gap; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = dist(a, b); while (next <= run + l && l > 0) { g.circle(P(a, b, (next - run) / l), size, { fill: color, stroke: look.edge, width: 0.8, alpha: on }); next += gap; } run += l; }
}
/** A flame standing on `at`, about h tall. It flickers on the clock. */
export function flame(g, look, { at = [0, 0], h = 150, t = 0, on = 1, blow = 0 } = {}) {
  if (on <= 0.01) return; const tongue = (k, w) => { const H = h * k * on * (1 + 0.05 * Math.sin(t * 11) + 0.03 * Math.sin(t * 23 + 1)), W = h * 0.2 * w * (0.6 + 0.4 * on), x = blow * H * 0.6 + H * 0.05 * Math.sin(t * 7), r = [...cubic([0, 0], [W * 1.15, -H * 0.02], [W * 1.25, -H * 0.42], [x, -H], 22), ...cubic([x, -H], [-W * 1.05 + x * 0.3, -H * 0.42], [-W * 1.15, -H * 0.02], [0, 0], 22)]; return r.map((p) => add(at, p)); }, c = add(at, [0, -h * 0.4]);
  g.circle(c, h * 1.3, { fill: g.radial(c, h * 1.3, [[0, alpha(look.glow, 0.4 * on)], [0.5, alpha(look.hot, 0.1 * on)], [1, alpha(look.hot, 0)]]) });
  g.poly(tongue(1, 1), { fill: look.hot }).poly(tongue(0.82, 0.76), { fill: mix(look.hot, look.glow, 0.6) }).poly(tongue(0.55, 0.5), { fill: look.glow }).poly(tongue(0.2, 0.62), { fill: alpha(look.blue, 0.55) });
}
