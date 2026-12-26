// The strand as geometry, the light traced through it bounce by bounce with Snell and Fresnel, the message as flashes, and the sea floor the cable lies on.
import { TAU, add, clamp, dist, dot, hash, hit, lerp, mirror, mod, rad, range, smooth, sub, unit, wobble } from "../../engine/math.mjs";
import { add3, turned } from "../../engine/solid.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { MESSAGE, bitsOf } from "./parts.mjs";

export const H = 40, ALL = 84, STEP = 10, X0 = -70, STEEP = 30, RATIO = Math.cos(rad(STEEP)); // half the core, half the strand, and how much slower light is in the core: steeper than 30 degrees gets out
/** How long the strand is before, along and after its bend, and the way it sets off: level on a wide page, uphill on a phone. */
export const GEO = { wide: { A: 620, L: 940, B: 200, turn: 0 }, tall: { A: 410, L: 900, B: 200, turn: rad(-32) } };
/** The middle of the strand: straight, then bent evenly by `bend` degrees over a length L, then straight. */
export function strandAt(bend, { A, L, B, turn }) {
  const n = Math.round((A + L + B - X0) / STEP), out = []; let p = [X0 * Math.cos(turn), X0 * Math.sin(turn)], a = turn;
  for (let i = 0; i <= n; i++) { out.push({ p, a }); const s = X0 + i * STEP, k = s >= A && s < A + L ? rad(bend) / L : 0; a -= (k * STEP) / 2; p = [p[0] + STEP * Math.cos(a), p[1] + STEP * Math.sin(a)]; a -= (k * STEP) / 2; }
  return out;
}
export const side = (path, d) => path.map(({ p, a }) => [p[0] + Math.sin(a) * d, p[1] - Math.cos(a) * d]);
/** Follow the light. Gives the pieces it travels, u the way behind it and i its place along the strand, and every place where some gets out. */
export function trace(path, from, slant, turn) {
  const walls = [side(path, H), side(path, -H)], end = path.at(-1), out = [Math.cos(end.a), Math.sin(end.a)], runs = [], leaks = [];
  let o = from, d = [Math.cos(turn - rad(slant)), Math.sin(turn - rad(slant))], power = 1, near = 0, u = 0, i0 = dist(from, path[0].p) / STEP;
  for (let n = 0; n < 60 && power > 0.004; n++) {
    let best = null;
    for (let i = Math.max(0, near - 3); i < Math.min(path.length - 1, near + 90); i++) for (const q of walls) { const h = hit(o, d, q[i], q[i + 1]); if (h && h.t > 0.5 && (!best || h.t < best.t)) best = { ...h, i, f: dist(h.p, q[i]) / STEP, up: q === walls[0] }; }
    if (!best) { const t = dot(sub(end.p, o), out) / dot(d, out); runs.push({ a: o, b: add(o, d, t), u, power, i0, i1: path.length - 1 }); return { runs, leaks, power, exit: add(o, d, t), total: u + t }; }
    const i1 = Math.min(path.length - 1, best.i + best.f); runs.push({ a: o, b: best.p, u, power, i0, i1 }); u += best.t; i0 = i1;
    const a = lerp(path[best.i].a, path[best.i + 1].a, best.f), along = [Math.cos(a), Math.sin(a)], nor = best.up ? [Math.sin(a), -Math.cos(a)] : [-Math.sin(a), Math.cos(a)];
    const ci = Math.abs(dot(d, nor)), st = Math.sqrt(1 - ci * ci) / RATIO; let R = 1;
    if (st < 1) { const ct = Math.sqrt(1 - st * st), rs = (ci - RATIO * ct) / (ci + RATIO * ct), rp = (RATIO * ci - ct) / (RATIO * ci + ct); R = (rs * rs + rp * rp) / 2; leaks.push({ p: best.p, u, d: unit([along[0] * st + nor[0] * ct, along[1] * st + nor[1] * ct]), power: power * (1 - R) }); }
    d = unit(mirror(d, nor)); o = best.p; power *= R; near = best.i;
  }
  return { runs, leaks, power: 0, exit: null, total: u };
}
/** The light between a and b of its way, in pieces that are equally bright. */
export function between(runs, a, b) {
  const out = [];
  for (const r of runs) { const len = dist(r.a, r.b), x0 = Math.max(0, a - r.u), x1 = Math.min(len, b - r.u); if (x1 - x0 < 0.5) continue; const d = unit(sub(r.b, r.a)), p = add(r.a, d, x0), q = add(r.a, d, x1), e = out.at(-1); if (e && dist(e.pts.at(-1), p) < 0.6 && Math.abs(e.m - r.power) < 0.02) e.pts.push(q); else out.push({ pts: [p, q], m: r.power }); }
  return out;
}
// ---- the message as flashes: eight to a letter, then a pause
export const BIT = 104, TRAIN = [...MESSAGE].flatMap((c) => [...bitsOf(c), 0, 0, 0]), SPEED = 84;
export const lit = (x, t) => TRAIN[mod(Math.floor((t * SPEED - x) / BIT), TRAIN.length)];

// ---- the glass itself
const bump = (d, at, w) => Math.exp(-(((d - at) / w) ** 2));
// how pale the glass is across the strand, from its upper edge to its lower one: a round rod in the light from the upper left, and the denser core inside it
const bands = (n) => [...range(n, (i) => lerp(ALL, H, (i + 0.5) / n)), ...range(n, (i) => lerp(H, -H, (i + 0.5) / n)), ...range(n, (i) => lerp(-H, -ALL, (i + 0.5) / n))].map((d) => (Math.abs(d) > H ? [d, (ALL - H) / n, 0.15 + 0.34 * bump(d, 83, 7) + 0.2 * bump(d, 60, 11) + 0.26 * bump(d, -78, 8)] : [d, (2 * H) / n, 0.47 + 0.17 * bump(d, 27, 13) + 0.1 * bump(d, -34, 9)]));
/** The strand, from edge to edge, in n steps of tone for each part of it. */
export function body(g, look, way, n) { for (const [d, h, k] of bands(n)) g.line(side(way, d), { stroke: mix(look.deep, look.sky, k), thick: h + 0.9, cap: "butt" }); }
/** What the light from outside draws on it: a long highlight, and the lines where one kind of glass ends. */
export function gleam(g, look, way, thin) {
  g.line(side(way, 63), { stroke: look.paper, thick: 3.4, alpha: 0.6, cap: "butt" }).line(side(way, -74), { stroke: look.paper, thick: 1.6, alpha: 0.28, cap: "butt" });
  g.line([side(way, ALL), side(way, -ALL)], { stroke: mix(look.sky, look.paper, 0.25), width: thin }).line([side(way, H), side(way, -H)], { stroke: mix(look.sky, look.paper, 0.75), width: thin });
}

// ---- the cable, cut back layer by layer: sleeve, steel, a hard lining, copper, jelly, and eight strands of glass
const LONG = [1, 0.8, 0.95, 0.84, 0.92, 0.8, 0.7, 0.6];
/** The middle of strand i, u from the jelly to its tip. r: the radius of the cable, b: how much of it is bared. Strand 0 is the one the page follows. */
export const strandIn = (i, u, r, b) => { const x3 = r * 4.5 * b, a = (i / 8) * TAU + 0.3, k = r * (0.13 + 0.62 * Math.max(0, u) ** 1.7); return [x3 + r * 4.2 * b * LONG[i] * u, Math.cos(a) * k * 1.25, Math.sin(a) * k * 0.9]; };
export function cutCable(w, look, { at, spin, r, b, t }) {
  const turn = [["z", spin]], on = (p) => add3(turned(p, turn), at), P = (p) => w.p(on(p)), g = w.g, ax = turned([1, 0, 0], turn), mu = Math.abs(ax[0] * w.eye[0] + ax[1] * w.eye[1] + ax[2] * w.eye[2]);
  const o = P([0, 0, 0]), d = unit(sub(P([r, 0, 0]), o)), up = [d[1], -d[0]], x1 = 1.65 * r * b, x2 = 2.25 * r * b, x3 = 3.5 * r * b, x4 = 4.5 * r * b;
  // every layer is round, so its end is an ellipse: q wide across the cable, q times mu along it
  const arc = (x, q, a0, a1, bulge = mu, n = 40) => { const c = P([x, 0, 0]); return range(n + 1, (i) => { const a = lerp(a0, a1, i / n); return add(add(c, d, q * bulge * Math.cos(a)), up, q * Math.sin(a)); }); };
  const disc = (x, q) => arc(x, q, 0, TAU, mu, 72), shell = (x, y, q, bulge = mu) => [...arc(x, q, TAU / 4, 0.75 * TAU), ...arc(y, q, -TAU / 4, TAU / 4, bulge)];
  const round = (c, q, k = 1) => g.linear(add(o, up, q), add(o, up, -q), [[0, shade(c, -0.1)], [0.12, shade(c, 0.24 * k)], [0.25, shade(c, 0.66 * k)], [0.36, shade(c, 0.26 * k)], [0.58, c], [0.88, shade(c, -0.46)], [1, shade(c, -0.26)]]), cut = (c, q) => g.linear(add(o, up, q), add(o, up, -q), [[0, shade(c, 0.45)], [1, shade(c, -0.12)]]);
  const steel = mix(look.sky, look.paper, 0.55), lining = mix(look.navy, look.paper, 0.42), copper = look.brass, jelly = mix(look.mint, look.paper, 0.15), tube = (x, y, q, wall, c, inside) => { g.poly(shell(x, y, q), { fill: round(c, q), stroke: look.edge, width: 1.2 }).poly([disc(y, q), disc(y, wall)], { rule: "evenodd", fill: cut(c, q) }).poly(disc(y, wall), { fill: inside, stroke: look.edge, width: 0.9 }).poly(disc(y, q), { stroke: look.edge, width: 1 }); };
  w.paint(at, () => {
    g.poly(shell(-7000, 0, r), { fill: round(mix(look.navy, look.sky, 0.12), r, 0.55), stroke: look.edge, width: 1.5 });
    g.poly([disc(0, r), disc(0, 0.84 * r)], { rule: "evenodd", fill: g.linear(add(o, up, r), add(o, up, -r), [[0, mix(look.navy, look.sky, 0.62)], [1, mix(look.navy, look.sky, 0.2)]]), stroke: look.edge, width: 1.2 }).poly(disc(0, 0.84 * r), { fill: look.edge });
    // eighteen steel wires, laid with a twist. They come out of the sleeve, so its edge cuts them off
    const N = 18, R1 = 0.705 * r, rw = 0.119 * r, wire = (i, x) => { const a = (i / N) * TAU + (0.62 * x) / r + 0.1; return [x, Math.cos(a) * R1, Math.sin(a) * R1]; }, near = (i) => { const v = wire(i, x1 / 2), n = turned([0, v[1], v[2]], turn); return n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2]; };
    g.with({ clip: shell(0, x1 + r, 0.845 * r) }, () => { for (const i of range(N, (i) => i).sort((a, b) => near(a) - near(b))) {
      const q = range(15, (j) => P(wire(i, lerp(-0.5 * r, x1, j / 14)))), off = (k) => q.map((p) => add(p, up, k * rw)), e = q.at(-1), cap = range(24, (j) => { const a = (j / 24) * TAU; return add(add(e, d, rw * mu * Math.cos(a)), up, rw * Math.sin(a)); });
      g.line(q, { stroke: look.edge, thick: 2 * rw + 2.4 * g.px, cap: "butt" }).line(q, { stroke: round(steel, 0.86 * r, 0.5), thick: 2 * rw, cap: "butt" }).line(off(-0.66), { stroke: shade(steel, -0.62), thick: 0.6 * rw, alpha: 0.42, cap: "butt" }).line(off(0.4), { stroke: look.paper, thick: 0.4 * rw, alpha: 0.62, cap: "butt" }).poly(cap, { fill: g.linear(add(e, up, rw), add(e, up, -rw), [[0, mix(steel, look.paper, 0.7)], [1, shade(steel, -0.12)]]), stroke: look.edge, width: 1.1 });
    } });
    g.poly(disc(x1, 0.6 * r), { fill: look.edge }); tube(x1, x2, 0.575 * r, 0.46 * r, lining, look.edge); tube(x2, x3, 0.45 * r, 0.35 * r, copper, shade(jelly, -0.55));
    const soft = shell(x3, x4, 0.335 * r, mu + 0.42); g.poly(soft, { fill: round(jelly, 0.335 * r, 0.7), stroke: look.edge, width: 1.1 });
    // the strands, the far ones first. Where they are still in the jelly it lies over them
    const lines = range(8, (i) => { const p = range(31, (j) => P(strandIn(i, lerp(-0.42, 1, j / 30), r, b))), s = [0]; for (let j = 1; j < 31; j++) s.push(s[j - 1] + dist(p[j], p[j - 1])); return { i, s: s.map((v) => v - s[30]), path: p.map((q, j) => { const [u, v] = [p[Math.max(0, j - 1)], p[Math.min(30, j + 1)]]; return { p: q, a: Math.atan2(v[1] - u[1], v[0] - u[0]) }; }), far: w.depth(on(strandIn(i, 0.7, r, b))) }; }).sort((a, b) => b.far - a.far);
    const root = arc(x3, 0.335 * r, TAU / 4, 0.75 * TAU), wide = [[root.at(-1), 1.2, -5], [root.at(-1), 14, -5], [root[0], 14, 5], [root[0], 1.2, 5]].map(([p, k, v]) => add(add(p, d, k * r), up, v * r));
    g.with({ clip: [...root, ...wide] }, () => { for (const l of lines) thread(g, look, l, t); });
    g.with({ clip: soft }, () => g.poly(soft, { fill: jelly, alpha: 0.6 }));
  }, { layer: -1 });
}
/** One closed strand with its light: the same zigzag as in the strand that lies open, and the same flashes, so the two join. s runs up to 0 at its tip. */
function thread(g, look, { i, path, s }, t) {
  const spot = (v) => { let j = s.findIndex((x) => x > v); j = j < 1 ? (j < 0 ? s.length - 1 : 1) : j; const u = (v - s[j - 1]) / (s[j] - s[j - 1]); return { p: [lerp(path[j - 1].p[0], path[j].p[0], u), lerp(path[j - 1].p[1], path[j].p[1], u)], a: lerp(path[j - 1].a, path[j].a, u) }; };
  g.line(path.map((q) => q.p), { stroke: look.edge, thick: 2 * ALL + 4 * g.px, cap: "butt" }); body(g, look, path, 6);
  const color = i ? look.flash : look.coral, size = i ? 190 : BIT, on = (n) => (i ? hash(mod(n, 997) + i * 131, 3) > 0.7 : TRAIN[mod(n, TRAIN.length)]), runs = [], n0 = Math.floor((t * SPEED) / size), n1 = Math.ceil((t * SPEED - s[0]) / size);
  for (let n = n0; n <= n1; n++) if (on(n)) { const a = Math.max(s[0], t * SPEED - (n + 1) * size), e = Math.min(0, t * SPEED - n * size), last = runs.at(-1); if (e - a < 2) continue; if (last && Math.abs(last[0] - e) < 1) last[0] = a; else runs.push([a, e]); }
  for (const [a, e] of runs) {
    const S = 27.5, vs = [a, ...range(Math.max(0, Math.ceil(e / S) - Math.floor(a / S) - 1), (k) => (Math.floor(a / S) + 1 + k) * S), e], part = vs.map(spot), zig = part.map((q, k) => side([q], (2 * H / Math.PI) * Math.asin(Math.sin((Math.PI / 2) * (vs[k] / 110))))[0]);
    g.glow(spot((a + e) / 2).p, Math.min(420, 120 + (e - a)), color, 0.34).poly([...side(part, H), ...side(part, -H).reverse()], { fill: i ? mix(look.brass, look.flash, 0.6) : color, alpha: i ? 0.9 : 0.85 }).line(zig, { stroke: mix(color, look.paper, 0.3), thick: 17 }).line(zig, { stroke: mix(color, look.paper, 0.88), thick: 8 });
  }
  gleam(g, look, path, 0.8);
  if (i) { const e = path.at(-1), lit = runs.some(([, b]) => b > -3); if (lit) g.glow(e.p, 420, color, 0.62); g.ellipse(e.p, ALL * 0.3, ALL, { fill: mix(look.deep, look.sky, 0.5), stroke: mix(look.sky, look.paper, 0.6), width: 1 }, e.a).ellipse(e.p, H * 0.3, H, { fill: lit ? mix(color, look.paper, 0.6) : mix(look.deep, look.sky, 0.85), stroke: mix(look.sky, look.paper, 0.8), width: 0.8 }, e.a); }
}

// ---- the sea floor
export const SEA = 3500;
const GAP = 2250, lie = (x) => SEA + 900 + 210 * Math.sin(x / 1500 + 1) + 95 * Math.sin(x / 610 + 2.1), bed = (x) => lie(x) + 24 * wobble(x / 190, 9) + 9 * wobble(x / 60, 5);
const rest = (x) => lie(x) - 34; // the cable is stiff, so it lies over the small dips
/** The cable at the bottom of the sea, seen from the side. Not to scale: the boxes stand 80 kilometers apart. */
export function seabed(g, look, view, t) {
  const x0 = view[0] - 300, x1 = view[2] + 300, xs = range(180, (i) => lerp(x0, x1, i / 179)), floorAt = xs.map((x) => [x, bed(x)]), low = view[3] + 400;
  for (let k = 0; k < 4; k++) { const y = SEA - 1500 + k * 520; g.poly([...xs.map((x) => [x, y + 60 * wobble(x / 900 + k * 7, 20 + k)]), [x1, low], [x0, low]], { fill: mix(look.ground, look.deep, [0.86, 0.76, 0.66, 0.56][k]) }); }
  for (const [d, c, h] of [[0.8, 0.3, 700], [0.4, 0.14, 330]]) g.poly([...xs.map((x) => [x, bed(x * d + 5000 * d) - h]), [x1, low], [x0, low]], { fill: mix(look.deep, look.ground, c), stroke: look.sky, width: 0.6 });
  g.poly([...floorAt, [x1, low], [x0, low]], { fill: g.linear([0, SEA + 700], [0, SEA + 2600], [[0, mix(look.navy, look.sky, 0.16)], [1, look.deep]]), stroke: mix(look.navy, look.sky, 0.5), width: 1.2 });
  for (const [x, h, lean] of [[-1050, 380, 0.08], [-880, 280, -0.05], [1130, 400, 0.05], [1340, 300, -0.07]]) g.with({ alpha: 0.42 }, () => sponge(g, look, [x, bed(x * 0.4 + 2000) - 300], h, lean));
  for (let k = 1; k < 9; k++) g.line(xs.map((x) => [x, lie(x) * (1 - k * 0.08) + (SEA + 900) * k * 0.08 + k * 150 + k * 16 * wobble(x / 500 + k * 5, 31)]), { stroke: look.sky, width: 0.9, alpha: 0.34 - k * 0.03 });
  const wire = xs.map((x) => [x, rest(x)]), r = 40; g.line(wire.map((p) => [p[0] + 14, p[1] + 34]), { stroke: look.shadow, thick: 2 * r, alpha: 0.5 }).line(wire, { stroke: look.edge, thick: 2 * r + 24 }).line(wire, { stroke: look.navy, thick: 2 * r }).line(wire.map((p) => [p[0], p[1] - 14]), { stroke: mix(look.navy, look.sky, 0.6), thick: 14 });
  // flashes fade as they go. Each box makes them as bright as they were
  const speed = 420, slot = 96, n0 = Math.floor((t * speed - x1) / slot), n1 = Math.ceil((t * speed - x0) / slot);
  for (let n = n0; n <= n1; n++) { if (!TRAIN[mod(n, TRAIN.length)]) continue; const q = t * speed - (n + 0.5) * slot, u = clamp((mod(q - GAP / 2, GAP) - 440) / (GAP - 880)), e = Math.exp(-2.3 * u), k = [q - slot * 0.3, q, q + slot * 0.3].map((x) => [x, rest(x) - 3]); g.glow(k[1], 300, look.coral, 0.85 * e).line(k, { stroke: mix(look.navy, look.coral, 0.2 + 0.8 * e ** 0.7), thick: 50 }).line(k, { stroke: mix(look.coral, look.paper, 0.7), thick: 22, alpha: e ** 0.8 }); }
  for (let k = Math.floor(x0 / GAP); k <= x1 / GAP; k++) box(g, look, (k + 0.5) * GAP);
  // these stand on this side of it, and the glass lets the flashes through
  for (const [x, y, h, lean] of [[-2010, 210, 820, -0.06], [1830, 200, 900, 0.07], [270, 170, 700, -0.08], [-90, 270, 1120, 0.07]]) { g.shadow([x + 30, bed(x) + y + 14], h * 0.13, h * 0.03, 0.8); sponge(g, look, [x, bed(x) + y], h, lean, 0.5); }
}
function box(g, look, x) {
  const p = [x, rest(x)], a = Math.atan2(rest(x + 200) - rest(x - 200), 400), W = 420, r = 118;
  g.with({ at: p, rot: a }, () => {
    const tone = (c) => g.linear([0, -r], [0, r], [[0, shade(c, 0.12)], [0.24, shade(c, 0.5)], [0.6, c], [1, shade(c, -0.45)]]);
    for (const m of [-1, 1]) { g.poly([[m * (W / 2 + 250), -46], [m * W / 2, -r * 0.8], [m * W / 2, r * 0.8], [m * (W / 2 + 250), 46]], { fill: tone(look.navy), stroke: look.edge, width: 1.2 }); range(5, (i) => { const u = (i + 0.6) / 5.4, h = lerp(r * 0.8, 46, u), v = m * (W / 2 + 250 * u); g.line([[v, -h], [v, h]], { stroke: look.edge, width: 1, alpha: 0.7 }); }); }
    g.rect(-W / 2, -r, W, 2 * r, { r: 40, fill: tone(look.brass), stroke: look.edge, width: 1.4 }); for (const m of [-1, 1]) g.line([[m * (W / 2 - 60), -r], [m * (W / 2 - 60), r]], { stroke: shade(look.brass, -0.45), width: 1.4 });
    g.glow([0, 0], 330, look.flash, 0.4).circle([0, 0], 56, { fill: look.flash, stroke: look.edge, width: 1.4 }).circle([-12, -14], 20, { fill: look.paper, alpha: 0.9 });
  });
}
/** A Venus' flower basket: a sponge of the deep sea that builds its house from strands of glass, and they guide light too. */
function sponge(g, look, [x, y], h, lean, solid = 1) {
  const half = (v) => h * (0.04 + 0.085 * smooth(clamp(v * 1.15)) - 0.012 * v), at = (v, th) => [x + lean * h * v * v + half(v) * Math.cos(th), y - h * v + half(v) * 0.24 * Math.sin(th)], N = 24, vs = range(N + 1, (i) => i / N), pale = mix(look.sky, look.paper, 0.7);
  const wall = [...vs.map((v) => at(v, Math.PI)), ...range(11, (i) => { const c = Math.PI - (Math.PI * i) / 10, p = at(1, 0), q = at(1, Math.PI), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r = half(1); return [m[0] + r * Math.cos(c), m[1] - r * 0.42 * Math.sin(c)]; }), ...[...vs].reverse().map((v) => at(v, 0))];
  g.poly(wall, { fill: g.linear(at(0.5, Math.PI), at(0.5, 0), [[0, mix(look.deep, look.sky, 0.62)], [0.35, mix(look.deep, look.sky, 0.46)], [1, mix(look.deep, look.sky, 0.2)]]), alpha: solid });
  g.with({ clip: wall }, () => {
    for (const d of [-1, 1]) range(9, (k) => g.line(range(41, (i) => at(i / 40, (k / 9) * Math.PI * 2 + d * (i / 40) * 5.2)).filter((_, i) => Math.sin((k / 9) * Math.PI * 2 + d * (i / 40) * 5.2) > -0.12), { stroke: pale, thick: h * 0.0032, alpha: 0.34 }));
    range(17, (i) => g.line(range(13, (j) => at((i + 0.6) / 17, (Math.PI * j) / 12)), { stroke: pale, thick: h * 0.0052, alpha: 0.75 }));
    range(8, (i) => g.line(vs.map((v) => at(v, (Math.PI * (i + 0.5)) / 8)), { stroke: pale, thick: h * 0.0062, alpha: 0.85 }));
  });
  g.line(range(13, (j) => at(1, (Math.PI * j) / 12)), { stroke: look.paper, thick: h * 0.012 }).poly(wall, { stroke: pale, width: 1.1 });
  range(13, (i) => { const u = i / 6 - 1; g.line([at(0.03, Math.PI / 2 - u), [x + u * h * 0.085, y + h * (0.05 - 0.018 * u * u)]], { stroke: look.paper, thick: h * 0.0036, alpha: 0.6 }); });
}
