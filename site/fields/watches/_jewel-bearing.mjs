// The parts of the jewel bearing page: one bearing at true size (20 units are 1 mm), whole or cut open, in ruby or in plain brass, and the watch it sits in.
// The view is from the back of the watch. z = 0 is the top of the bars that hold the wheels, and every rod comes up from below.
import { TAU, clamp, hash, lerp, mesh, part, polar, rad, range, smoother, sub, through, turn } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { ESC, TRAIN as T, balance, barrel, circle, escapeWheel, hairspring, jewel, onPlane, palletFork, push, rounded, screw, slab, watchCase, wheel } from "./parts.mjs";

// ---- Where the wheels stand. The escape wheel's rod is at 0,0, and three straight bars carry the upper ends of all the rods.
const D4 = rad(-65), BEND = rad(20), far = (c, r, y) => [c[0] + Math.sqrt(r * r - (y - c[1]) ** 2), y];
export const DW = rad(-73), DB = rad(-107), A = [0, 0], W = polar(-74.8, DW), THIRD = far(W, 85, W[1]), CENTER = far(THIRD, 108, 0), DRUM = far(CENTER, 135, W[1]);
const P = polar(ESC.d, D4), B = polar(ESC.D, D4 + BEND, P), mirror = ([x, y]) => [-x, y], DIR = Math.PI - D4;
export const BRASS = polar(74.8, DB, W); // a second rod on the same wheel, in a plain brass bar

/** The same space with everything in it moved. flip: seen in a mirror, because the escapement in parts.mjs is drawn from the dial side. */
export const moved = (w, dx = 0, dy = 0, dz = 0, flip = 1) => { const q = (a) => [flip * a[0] + dx, a[1] + dy, (a[2] ?? 0) + dz], n = (v) => [flip * v[0], v[1], v[2]]; return { ...w, eye: n(w.eye), light: n(w.light), p: (a) => w.p(q(a)), depth: (a) => w.depth(q(a)), tone: (m, c, k) => w.tone(n(m), c, k), paint: (at, fn, o = {}) => w.paint(q(at), fn, { ...o, layer: (o.layer ?? 0) + dz }) }; };

// ---- One bearing, as outlines of [radius, height]
const R = 2.6, r = 2.42, H = 14; // the hole, the end of the rod that runs in it, and how thick a bar is
const bowl = (q) => -6.2 + 3.6 * ((q - 3) / 5.2) ** 2; // the hollow in the top of the stone
const WALL = through([[2.98, -6.2], [2.7, -6.75], [R, -7.5], [R, -8.3], [2.7, -9], [2.96, -9.6]], 4); // the hole is a little narrower halfway down, so the rod touches in one place
const BOWL = range(20, (i) => { const q = lerp(8.2, 2.98, i / 19); return [q, bowl(q)]; }), STONE = [[9, -3], [8.65, -2.62], ...BOWL, ...WALL.slice(1)], STONE_CUT = [...STONE, [8.6, -9.6], [9, -9.2]], DRY = STONE.slice(0, STONE.findIndex(([q]) => q < 5.4)); // the oil hides the rest of the stone
const RING = [[12.6, 0.1], [12.1, 0.55], [10.6, 0.5], ...through([[10.2, 0.4], [9.62, -0.1], [9.24, -0.85], [8.98, -1.7], [8.8, -2.55]], 3)], RING_CUT = [[12.6, -11.4], ...RING, [9, -3], [9, -9.6], [9.5, -11.4]];
// The surface of the oil. A drop this small is shaped by its own skin and not by its weight, so it bends by the same amount everywhere: r sin(slope) = k r r + c.
const EDGE = 5.7, WET = rad(12), OIL = (() => {
  const s = Math.sin(Math.atan((7.2 / 27.04) * (EDGE - 3)) - WET), k = (EDGE * s + r * Math.cos(WET)) / (EDGE ** 2 - r ** 2), c = EDGE * s - k * EDGE ** 2, n = 160, out = [[EDGE, bowl(EDGE)]];
  for (let i = 1, z = bowl(EDGE); i <= n; i++) { const q = lerp(EDGE, r, (i - 0.5) / n), v = (k * q * q + c) / q; z -= (v / Math.sqrt(1 - v * v)) * ((EDGE - r) / n); if (i % 10 === 0 || i > n - 5) out.push([lerp(EDGE, r, i / n), z]); }
  return out;
})(), WETLINE = OIL.at(-1)[1];
const DRIP = through([[r, -9.75], [2.62, -10.02], [2.95, -9.98], [3.2, -9.6]], 5), OIL_CUT = [...OIL, ...DRIP, ...[...WALL].reverse(), ...[...BOWL].reverse().filter(([q]) => q < EDGE)];
const ROD = [[4.6, -18], [4.6, -11.2], [4.35, -10.6], [3.3, -10.35], [2.62, -10.1], [r, -9.4], [r, -4.05], [2.3, -3.6], [1.75, -3.2], [0.9, -3], [0.01, -2.95]];

// ---- Light on polished things: a level from 0 to 1 looked up in a ladder of colors
const LADDER = {}, ladder = (name, colors) => (LADDER[name] ??= range(97, (i) => ramp(colors(), i / 96))), pick = (l, v) => l[Math.round(96 * clamp(v))];
const inks = (K) => ({
  red: ladder("red", () => [shade(K.ruby, -0.74), shade(K.ruby, -0.5), shade(K.ruby, -0.24), K.ruby, shade(K.ruby, 0.2), mix(shade(K.ruby, 0.48), K.gold, 0.12), shade(K.gold, 0.8)]),
  oil: ladder("oil", () => { const honey = (k) => mix(K.ruby, K.brass, k); return [shade(honey(0.5), -0.55), shade(honey(0.62), -0.16), honey(0.74), mix(honey(0.84), K.gold, 0.4), shade(K.gold, 0.3), shade(K.gold, 0.7), shade(K.enamel, 0.8)]; }),
  gold: ladder("gold", () => [shade(K.gold, -0.66), shade(K.gold, -0.42), shade(K.gold, -0.18), K.gold, shade(K.gold, 0.35), shade(K.gold, 0.8)]),
});
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Three surfaces: stone glows on the side away from the lamp, oil mirrors it, gold does a little of each. */
const looks = (w, K) => {
  const { light: L, eye: E } = w, h = [L[0] + E[0], L[1] + E[1], L[2] + E[2]], l = Math.hypot(...h), S = h.map((v) => v / l), lamp = Math.atan2(L[1], L[0]), ink = inks(K), lit = (n) => Math.max(0, dot(n, L)), shine = (n, k) => Math.max(0, dot(n, S)) ** k, past = (a) => Math.max(0, -Math.cos(a - lamp)) ** 1.6;
  return { red: (n, a) => pick(ink.red, 0.12 + 0.24 * lit(n) + 0.36 * past(a) + 0.5 * shine(n, 70)), oil: (n, a) => pick(ink.oil, 0.2 + 0.2 * lit(n) + 0.2 * past(a) + 0.8 * shine(n, 34)), gold: (n) => pick(ink.gold, 0.1 + 0.52 * lit(n) + 0.5 * shine(n, 22)), brass: (n) => shade(K.brass, -0.42 + 0.62 * lit(n) + 0.6 * shine(n, 22)) };
};

/** Paint a turned surface ring by ring, from a0 to a1, outer rings first. The light is worked out all the way around each ring: paint(n, a) is the color of a spot facing n at angle a. */
function turned(w, [x, y], profile, a0, a1, paint, lines = []) {
  const { g } = w, c = g.ctx, fine = g.px < 0.2, N = Math.round((fine ? 120 : 30) * ((a1 - a0) / TAU)), J = fine ? 32 : 14, m = profile.length, pt = (a, [q, z]) => w.p([x + q * Math.cos(a), y + q * Math.sin(a), z]);
  for (let i = 1; i < m; i++) {
    const p0 = profile[i - 1], p1 = profile[i], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, nr = (p1[1] - p0[1]) / l, nz = (p0[0] - p1[0]) / l, on = (k) => { const a = lerp(a0, a1, clamp((k + 0.5) / N)); return nr * (Math.cos(a) * w.eye[0] + Math.sin(a) * w.eye[1]) + nz * w.eye[2] > 0; };
    const O = w.p([x, y, (p0[1] + p1[1]) / 2]), X = sub(w.p([x + 1, y, (p0[1] + p1[1]) / 2]), O), Y = sub(w.p([x, y + 1, (p0[1] + p1[1]) / 2]), O), q = c.createConicGradient?.(0, 0, 0), p2 = profile[Math.min(m - 1, i + 1)], over = clamp((2 * g.px) / (Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1)), under = [lerp(p1[0], p2[0], over), lerp(p1[1], p2[1], over)]; // each ring runs a little way under the next, so no seam shows
    if (q) for (let j = 0; j <= J; j++) { const a = (j / J) * TAU; q.addColorStop(j / J, paint([nr * Math.cos(a), nr * Math.sin(a), nz], a)); }
    let run = []; const flush = () => { if (run.length > 1) { c.beginPath(); for (const p of [...run.map((a) => pt(a, p0)), ...run.map((a) => pt(a, p1)).reverse()]) c.lineTo(p[0], p[1]); if (nz > 0.05 && i < m - 1) { c.moveTo(...pt(run[0], p1)); for (const p of [...run.map((a) => pt(a, p1)), ...run.map((a) => pt(a, under)).reverse()]) c.lineTo(p[0], p[1]); } c.save(); c.transform(X[0], X[1], Y[0], Y[1], O[0], O[1]); c.fillStyle = q ?? paint([0, 0, 1], 0); c.fill(); c.restore(); } run = []; };
    for (let k = 0; k <= N; k++) if (on(k) || on(k - 1)) run.push(lerp(a0, a1, k / N)); else flush();
    flush();
  }
  for (const [q, z, o] of lines) g.line(range(N + 1, (k) => pt(lerp(a0, a1, k / N), [q, z])), o);
}
/** An outline on the cut face, on the right (k = 1) or left (k = -1) of the rod. */
const cutting = (w, [x, y], outline, k) => outline.map(([q, z]) => w.p([x + k * q, y, z]));
/** Cut metal is flat, with the marks of the saw. */
const sawn = (g, q, color, K) => { g.poly(q, { fill: color }); g.hatch(q, { gap: 0.62, slope: -0.9, stroke: shade(color, -0.45), width: 0.7, alpha: 0.45 }); g.poly(q, { stroke: K.edge, width: 1.1 }); };
/** A line of light inside something clear: no edge of its own. */
const soft = (g, pts, color, thick, a) => { for (let i = 1; i <= 9; i++) g.line(pts, { stroke: color, thick: (thick * i) / 9, alpha: a * 0.11 }); };
function stoneCut(w, K, at, k) {
  const { g } = w, q = cutting(w, at, STONE_CUT, k), right = k > 0, pt = (x, z) => w.p([at[0] + k * x, at[1], z]), hot = shade(K.ruby, 0.24), on = (pts) => cutting(w, at, pts, k), near = clamp((0.045 - g.px) / 0.025);
  g.poly(q, { fill: g.linear(pt(2.6, -3), pt(9, -9.6), right ? [[0, shade(K.ruby, -0.62)], [0.4, shade(K.ruby, -0.3)], [0.74, shade(K.ruby, -0.02)], [1, hot]] : [[0, shade(K.ruby, -0.14)], [0.4, shade(K.ruby, -0.44)], [1, shade(K.ruby, -0.7)]]) });
  g.with({ clip: q }, () => {
    g.glow(pt(right ? 7.4 : 3.8, -9), right ? 5.4 : 3.4, right ? shade(hot, 0.4) : hot, right ? 0.75 : 0.5);
    soft(g, on(BOWL.map(([x, z]) => [x + 0.5, z - 1.7])), hot, 1.7, right ? 0.6 : 0.42); // the far side of the hollow, seen through the stone
    if (near > 0) { // ruby made in a flame grows in curved layers and traps a few round bubbles. A jeweler tells it from a mined stone by those
      for (let i = 0; i < 26; i++) { const c = 40 + i * 0.36 + 0.12 * hash(i, 1); g.line(on(range(13, (j) => { const a = lerp(0.02, 0.24, j / 12); return [c * Math.sin(a), c * Math.cos(a) - 51]; })), { stroke: shade(K.ruby, i % 2 ? 0.5 : -0.5), thick: 0.05 + 0.09 * hash(i, 2), alpha: 0.2 * near }); }
      for (let i = 0; i < 9; i++) { const p = pt(lerp(3.6, 8.4, hash(i, k + 5)), lerp(-9, -6.8, hash(i, k + 8))), u = 0.05 + 0.07 * hash(i, 11); g.circle(p, u, { stroke: shade(hot, 0.6), width: 1, alpha: 0.6 * near }).circle([p[0] - u * 0.3, p[1] - u * 0.3], u * 0.3, { fill: shade(hot, 0.9), alpha: 0.8 * near }); }
    }
    soft(g, on([...BOWL, ...WALL]), shade(K.ruby, -0.78), 1.3, 0.9); soft(g, on([[9, -3], [9, -9.2], [8.6, -9.6], [2.9, -9.6]]), shade(K.ruby, -0.6), 0.7, 0.7);
  });
  g.poly(q, { stroke: K.edge, width: 1.2 }).line(on(STONE.slice(1, 22)), { stroke: shade(hot, 0.7), width: 1.5, alpha: 0.9 });
}
/** The gold setting, the ruby in it and the oil in the ruby's hollow. side: 0 whole, 1 the far half, -1 the near half. bare: how much of the ruby's outer wall stands clear of the setting. */
function seated(w, K, { at, side = 0, ring = true, gem = true, oil = true, bare = 0, layer = 0 }) {
  const { g } = w, look = looks(w, K), one = (a0, a1, l) => w.paint([...at, 0], () => {
    if (ring) turned(w, at, RING, a0, a1, look.gold, [[12.6, 0.1, { stroke: K.edge, width: 1.1 }], [12.1, 0.55, { stroke: shade(K.gold, 0.7), width: 1, alpha: 0.8 }], [8.8, -2.55, { stroke: K.edge, width: 0.9, alpha: 0.7 }]]);
    if (gem) turned(w, at, bare > 0.01 ? [...(bare > 6.2 ? [[8.6, -9.6]] : []), [9, -3 - Math.min(6.2, bare)], ...(oil ? DRY : STONE)] : oil ? DRY : STONE, a0, a1, look.red, [...(bare > 0.01 ? [[9, -3, { stroke: K.edge, width: 0.9, alpha: 0.6 }]] : []), [8.2, bowl(8.2), { stroke: mix(K.ruby, K.enamel, 0.6), width: 1, alpha: 0.75 }]]);
    if (gem && oil) turned(w, at, OIL, a0, a1, look.oil, [[EDGE, bowl(EDGE), { stroke: shade(K.gold, 0.75), width: 1.1, alpha: 0.9 }]]);
  }, { layer: l });
  if (side) one(side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : TAU, layer); else one(0, TAU, layer);
  if (side > 0) w.paint([...at, 0], () => { for (const k of [-1, 1]) {
    if (ring) sawn(g, cutting(w, at, RING_CUT, k), shade(K.gold, k > 0 ? -0.02 : -0.2), K); if (!gem) continue; stoneCut(w, K, at, k);
    const ink = inks(K).oil; g.poly(cutting(w, at, OIL_CUT, k), { fill: g.linear(w.p([at[0] + k * 4, at[1], -4.6]), w.p([at[0] + k * 3, at[1], -10]), [[0, pick(ink, 0.62)], [0.35, pick(ink, 0.42)], [1, pick(ink, 0.24)]]) }).line(cutting(w, at, OIL, k), { stroke: pick(ink, 0.9), width: 1.8 });
  } }, { layer: layer + 0.1 });
}

/** A steel rod, turned and polished. profile from the bottom up. lean(z) moves it sideways. red: how much of the ruby's color it picks up. inside: draw only what shows through this outline (page points). */
const POLISH = [[0, -0.55], [0.07, -0.2], [0.2, 0.62], [0.28, 0.75], [0.36, 0.2], [0.5, -0.16], [0.68, -0.5], [0.84, -0.64], [0.93, -0.34], [1, -0.58]];
export function rod(w, K, { at, profile = ROD, lean = () => [0, 0], spin, red = 0, layer = 0.3, inside, wet = 0 }) {
  const { g } = w, k = w.eye[2], C = (z) => { const s = lean(z); return w.p([at[0] + s[0], at[1] + s[1], z]); }, arcs = (c, q, up) => range(25, (i) => { const t = Math.PI * (i / 24); return [c[0] - q * Math.cos(t), c[1] + (up ? -1 : 1) * q * k * Math.sin(t)]; });
  w.paint([...at, profile[0][1]], () => g.with(inside ? { clip: inside() } : {}, () => {
    const all = range(profile.length - 1, (i) => { const [r0, z0] = profile[i], [r1, z1] = profile[i + 1]; return { r0, z0, r1, z1, a: C(z0), b: C(z1) }; });
    for (const { r0, r1, a, b } of all) g.line([[[a[0] - r0, a[1]], [b[0] - r1, b[1]]], [[a[0] + r0, a[1]], [b[0] + r1, b[1]]], arcs(a, r0, true), arcs(b, r1, true)], { stroke: K.edge, width: 2.4 }); // first the outline, then the metal over it, so that a line stays on the outside only
    for (const { r0, z0, r1, z1, a, b } of all) {
      const m = Math.max(r0, r1), q = [...arcs(a, r0), ...arcs(b, r1, true).reverse()], flat = r0 - r1 > (z1 - z0) * 0.8 ? 0.16 : 0, across = (stops) => g.linear([a[0] - m, 0], [a[0] + m, 0], stops);
      const body = r0 > r1 + 0.05 ? [q, [...arcs(a, r0), ...arcs(a, r0, true).reverse()]] : q; g.poly(body, { fill: across(POLISH.map(([t, s]) => [t, shade(K.steel, s + flat)])) }); // a shoulder shows behind the thinner part that rises from it
      if (red && z1 < -2.9 && z0 > -14) g.poly(body, { fill: across([[0, alpha(K.ruby, 0.8)], [0.24, alpha(K.ruby, 0.04)], [0.6, alpha(K.ruby, 0.12)], [1, alpha(shade(K.ruby, 0.2), 0.85)]]), alpha: red });
      if (r0 - r1 > 0.9) g.line(arcs(a, r0), { stroke: K.edge, width: 0.8, alpha: 0.3 });
    }
    if (wet > 0) g.line(arcs(all[0].a, all[0].r0), { stroke: K.edge, width: 1.3, alpha: 0.75 * wet }); // the dark line where the oil meets the steel
    if (spin != null) { const z = profile.at(-1)[1], s = lean(z); onPlane(w, [at[0] + s[0], at[1] + s[1], z], () => g.circle([0, 0], 1.55, { fill: g.radial([0, 0], 1.55, [[0, shade(K.steel, 0.8)], [0.5, shade(K.steel, 0.45)], [1, alpha(shade(K.steel, 0.1), 0)]], [-0.5, 0.6]) }).line([polar(0.4, spin), polar(1.4, spin)], { stroke: K.edge, thick: 0.17, alpha: 0.7, cap: "round" })); } // a scratch on the end, to see it turn
  }), { layer });
}

// ---- The bars: a round nose around the bearing, then a straight arm to the right (dir 1) or the left (-1)
const NOSE = 19, ARM = 14.5, SEAT = circle(12.6, 96), SHAPE = {}, tint = (K) => mix(K.nickel, K.ground, 0.3);
const shape = (long, dir) => (SHAPE[long * dir] ??= (() => { const q = Math.asin(ARM / NOSE), x = NOSE * Math.cos(q) + 5, n = rounded([[long, -ARM], [long, ARM], [x, ARM], ...range(65, (i) => polar(NOSE, lerp(q, TAU - q, i / 64))), [x, -ARM]], 5); return dir > 0 ? n : n.map(([p, s]) => [-p, s]).reverse(); })());
/** One half of a bar (side 1: y above 0) with half of the hole bitten out of it. Both outlines go around 0,0. */
function half(outline, hole, side) {
  const q = (p) => Math.atan2(p[1] * side, p[0]), some = (ring, k) => ring.filter((p) => p[1] * side > 0.01).sort((a, b) => k * (q(a) - q(b))), xs = outline.map((p) => p[0]), hs = hole.map((p) => p[0]);
  const out = [[Math.max(...xs), 0], ...some(outline, 1), [Math.min(...xs), 0], [Math.min(...hs), 0], ...some(hole, -1), [Math.max(...hs), 0]];
  return side > 0 ? out : out.reverse();
}
/** Slanted stripes, cut into the top with a grinding wheel, the fine lines it leaves up close, and a polished edge. Up close only the stripes on the page are worked out. */
function finish(w, at, rings, outline, color, layer, long, dir, stripes) {
  const { g } = w, close = g.px < 0.12, n = close ? 26 : Math.ceil(long / 9) + 5, near = clamp((0.12 - g.px) / 0.06); w.paint([...at, 0], () => onPlane(w, [...at, 0], () => g.with({ clip: close && rings.length > 1 ? [rings[0]] : rings, rule: "evenodd" }, () => {
    const d = [dir * 0.966, -0.259], e = [0.259 * dir, 0.966], stops = []; for (let i = 0; i < n; i++) stops.push([i / n, alpha(shade(color, 0.5), 0.36)], [(i + 0.5) / n, alpha(color, 0)], [(i + 0.999) / n, alpha(shade(color, -0.5), 0.4)]);
    if (stripes) g.poly(outline, { fill: g.linear([-d[0] * 27, -d[1] * 27], [d[0] * (n * 9 - 27), d[1] * (n * 9 - 27)], stops) });
    if (near > 0) for (const s of [-1, 1]) g.line(range(90, (i) => { const u = -30 + 72 * hash(i, 3 + s), a = 40 * hash(i, 9) - 20, l = 8 + 26 * hash(i, 5); return stripes ? [[d[0] * u + e[0] * (a - l), d[1] * u + e[1] * (a - l)], [d[0] * u + e[0] * (a + l), d[1] * u + e[1] * (a + l)]] : [[u * dir - l, a], [u * dir + l, a]]; }), { stroke: shade(color, 0.5 * s), width: 0.7, alpha: 0.13 * near });
    g.poly(outline, { stroke: shade(color, 0.75), thick: 2.6, alpha: 0.9 });
  })), { layer: layer + 0.01 });
}
function arm(w, K, { at, dir, long, side = 0, bite, color, stripes = true, layer = 0 }) {
  const outline = shape(long, dir), rings = side ? [half(outline, bite, side)] : [outline, ...(bite ? [[...bite].reverse()] : [])];
  slab(w, K, rings, { at: [...at, -H], h: H, color, shine: 0.3, layer, cast: 6 });
  finish(w, at, rings, outline, color, layer, long, dir, stripes);
}
const rim = (w, [x, y], pts, z) => () => pts.map((p) => w.p([x + p[0], y + p[1], z]));

/** For the count the bars go and every ruby slides out along its rod: how far, out of far, when long is 0 to 1. */
const drawn = (long, far) => far * smoother(part(long, 0.15, 0.8));
/** The ruby bearing in its bar. cut: 0 whole, 1 with the near half slid away. long: 0 in the watch, 1 with the bar gone and the stone drawn up along its rod. */
export function rubyBearing(w, K, { cut = 0, spin = 0, long = 0, far = 62, press = 0 }) {
  const gone = smoother(part(cut, 0.3, 1)), open = gone > 0.00002, side = open ? 1 : 0, up = drawn(long, far), off = 460 * smoother(part(long, 0.4, 1)), color = tint(K), o = { at: A, dir: 1, long: 384, bite: SEAT, color };
  const b = moved(w, 0, 0, off), s = moved(w, 0, 0, up), nb = moved(w, 0, -240 * gone, off), ns = moved(w, 0, -240 * gone, up), lay = open ? up - off : 0, big = [...CENTER, -3.4], lean = () => [0.17 * press, 0.015 * press], tall = ROD.map(([q, z], i) => [q, i ? z + up : z]), tip = [[r, WETLINE], ...ROD.filter(([, z]) => z > WETLINE)].map(([q, z]) => [q, z + up]);
  if (off < 459) {
    arm(b, K, { ...o, side, layer: lay }); seated(b, K, { at: A, side, gem: false, layer: lay + 0.02 });
    if (open) b.paint([...A, 0], () => { for (const [x0, x1] of [[12.6, 384], [-12.6, -NOSE]]) sawn(w.g, [[x0, 0], [x1, 0], [x1, -H], [x0, -H]].map(([x, z]) => b.p([x, 0, z])), shade(color, 0.14), K); }, { layer: lay + 0.1 });
    jewel(b, K, { at: big, r: 11, hole: 4.4 }); b.paint(big, () => onPlane(b, [...CENTER, 0.6], () => w.g.circle([0, 0], 3.9, { fill: shade(K.steel, 0.35) })), { layer: 1 }); screw(b, K, { at: [CENTER[0] + 223, 0, 0], r: 8, color: K.blue, turn: 0.9 });
  }
  rod(w, K, { at: A, profile: tall, spin, red: 1, lean, layer: open ? up + 0.3 : -14.5 }); seated(s, K, { at: A, side, ring: false, bare: up, layer: 0.05 });
  if (!open) rod(w, K, { at: A, profile: tip, spin, red: 1, lean, layer: up + 0.3, wet: 1 - part(cut, 0.1, 0.3) });
  if (open && gone < 0.9995) { arm(nb, K, { ...o, side: -1, layer: lay + 0.5 }); seated(nb, K, { at: A, side: -1, gem: false, layer: lay + 0.51 }); seated(ns, K, { at: A, side: -1, ring: false, bare: up, layer: 0.52 }); }
}

/** The hole a rod grinds into brass: the round hole it started in, stretched as far as the rod has moved (d) in the direction q. */
const worn = (d, q, n = 144) => range(n, (i) => { const a = -Math.PI + (i / n) * TAU, s = Math.abs(d * Math.sin(a)), c = d * Math.cos(a) + Math.sqrt(Math.max(0, r * r - s * s)), end = s < r && c * Math.cos(a) >= d; return polar(Math.max(R, end ? c : Math.cos(a) > 0 && d > 0.2 ? Math.min(d + r, r / Math.max(1e-6, Math.abs(Math.sin(a)))) : 0), a + q); });
/** Where the worn rod stands at height z. The gear sits near the top end, so the top hole takes three times the push of the bottom one and wears three times as far. */
export const leaning = (d, q) => (z) => polar(d * lerp(1, 0.33, clamp((-z - 7) / 81)), q);
/** The same rod in a plain hole in a brass bar, at the bottom of a polished dish. d: how far it has ground its way into the wall, in the direction q. */
const DISH = [[7.6, 0], [7.2, -0.12], [6, -0.42], [4.8, -0.68], [3.6, -0.9], [2.4, -1.06]], END = [[r, -4.2], [r, -1.9], [2.3, -1.45], [1.75, -1.05], [0.9, -0.85], [0.01, -0.8]];
export function brassBearing(w, K, { d = 0, q = 0, spin = 0 }) {
  const { g } = w; if (w.p([BRASS[0] + NOSE + 4, 0, 0])[0] < g.env.view[0]) return;
  const at = BRASS, slot = worn(d, q), c = K.brass, paste = mix(K.edge, K.brass, 0.1), t = clamp(d / 0.6), edge = rim(w, at, slot, -1);
  arm(w, K, { at, dir: -1, long: 300, color: c, stripes: false });
  w.paint([...at, 0], () => {
    turned(w, at, DISH, 0, TAU, looks(w, K).brass, [[7.6, 0, { stroke: K.edge, width: 1, alpha: 0.7 }], [7.2, -0.12, { stroke: shade(c, 0.8), width: 1, alpha: 0.7 }]]);
    g.with({ clip: edge() }, () => { // the wall of the hole, and what the rod has ground off, turned to black paste by the old oil
      const top = w.p([...at, 0]); g.poly(edge(), { fill: g.linear([top[0] - 4, top[1] - 4], [top[0] + 4, top[1] + 4], [[0, shade(c, -0.62)], [1, shade(c, -0.2)]]) }).poly(rim(w, at, slot, -4.2)(), { fill: paste });
      onPlane(w, [...at, -4.2], () => { for (let i = 0; i < 240; i++) { const u = hash(i, 1) ** 0.6, p = polar(2.3 * Math.sqrt(hash(i, 2)), TAU * hash(i, 4), polar(d * u, q)); g.circle(p, 0.02 + 0.045 * hash(i, 6), { fill: shade(c, 0.6 * hash(i, 7) - 0.1), alpha: (0.25 + 0.6 * hash(i, 8)) * t }); } });
    });
    g.poly(edge(), { stroke: K.edge, width: 1.1 }).poly(rim(w, at, slot, -0.96)(), { stroke: shade(c, 0.85), width: 1.2, alpha: 0.8 });
    onPlane(w, [...at, -1], () => g.line(range(33, (i) => polar(R, q - Math.PI / 2 + (i / 32) * Math.PI)), { stroke: shade(c, 0.5), width: 1.4, dash: [5, 5], alpha: 0.8 * t })); // where the hole used to end
  }, { layer: 0.06 });
  rod(w, K, { at, profile: END, spin, lean: leaning(d, q), inside: edge });
}

/** The small gear on the rod, and the rest of the rod down to z = foot. wheelAt: height of the escape wheel, which slides up along the rod, so the rod is drawn in two pieces, under the wheel and over it. */
const LEAF = through([[-1.5, 0.17], [-0.4, 0.185], [0.25, 0.175], [0.6, 0.12], [0.75, 0.05], [0.79, 0]], 4), GEAR = range(8).flatMap((i) => [...LEAF.map(([d, k]) => [d, -k]), ...LEAF.slice(0, -1).reverse()].map(([d, k]) => polar(6.8 + d * 1.7, ((i + k) / 8) * TAU)));
export function lower(w, K, { at = A, spin = 0, lean = () => [0, 0], foot = -230, wheelAt = -999 }) {
  const c = lean(-28), top = clamp(wheelAt + 3, foot + 0.6, -35);
  if (top > foot + 1) rod(w, K, { at, lean, profile: [[2.4, foot - 7], [2.4, foot], [4.2, foot + 0.6], [4.2, top]], layer: foot + 3 });
  if (top < -36) rod(w, K, { at, lean, profile: [[4.2, top], [4.2, -35]], layer: -40 });
  slab(w, K, [GEAR], { at: [at[0] + c[0], at[1] + c[1], -36], h: 18, angle: spin, color: K.steel, shine: 0.7 });
}
/** The push that comes along the big wheel's edge and leans on the rod. a: how much of it has arrived. */
export function pressing(w, K, { t, a = 1 }) {
  if (a < 0.004) return; const { g } = w, run = smoother(part(a, 0.1, 0.8)), on = smoother(part(a, 0.75, 1));
  push(w, K, range(60, (i) => { const u = i / 59; return [...polar(lerp(60, 66, u), lerp(DW - 2.4, lerp(DW - 2.4, DW - 0.03, run), u), W), -22.4]; }), { thick: 2.4, run: t, gap: 34, alpha: clamp(a * 8), layer: -22 });
  if (on > 0) w.paint([0, 0, 0], () => g.with({ alpha: on }, () => g.glow(w.p([2.6, 0, -7.9]), 4.4, K.wind, 0.95).line(cutting(w, A, WALL.slice(3, -3), 1), { stroke: shade(K.wind, 0.7), thick: 0.34 })), { layer: 0.4 });
}

// ---- The whole watch, from the back
export const dimmed = (K, k) => (k < 0.004 ? K : { ...K, ...Object.fromEntries([["brass", 0.55], ["gold", 0.55], ["steel", 0.45]].map(([n, d]) => [n, mix(K[n], K.ground, k * d)])) });
/** How far along a part is on its way to its place, for turn u (0 the first part, 1 the last). */
export const arrived = (k, u) => smoother(part(k, 0.12 + 0.44 * u, 0.56 + 0.44 * u));
/** e: escapement at this moment. a4: angle of the wheel that drives the escape wheel. shell: 1 with case and bars. long: 1 with every rod drawn out and a ruby at each end. In between, every part travels: low ones from below, bars from above, the balance from the front. */
export function watch(w, K0, { a4, e, shell = 0, long = 0, far = 62 }) {
  const on = Math.max(shell, long), K = dimmed(K0, long), { g } = w, a3 = mesh(a4, 10, 75, 0), a2 = mesh(a3, 10, 80, Math.atan2(CENTER[1] - THIRD[1], CENTER[0] - THIRD[0])), cast = 14 * shell, flip = (v) => moved(v, 0, 0, 0, -1);
  const come = (k, u, [dy, dz], draw) => { const t = arrived(k, u); if (t > 0.002) draw(moved(w, 0, dy * (1 - t), dz * (1 - t)), clamp(t * 12)); };
  come(shell, 1, [0, -700], (v, a) => { watchCase(v, K, { at: [...CENTER, -118], r: 262, h: 128, alpha: a }); slab(v, K, [circle(262, 120)], { at: [...CENTER, -104], h: 6, color: mix(K.nickel, K.ground, 0.45), shine: 0.7, alpha: a, grooves: range(9, (i) => 40 + i * 26) }); });
  const low = (u) => (long > 0 ? 0.15 : u); // what comes from below keeps its order: the highest part goes first, and for the count they all rise as one
  come(shell, 0.3, [0, -460], (v, a) => barrel(v, K, { at: [...DRUM, -62], angle: 0.2, lid: 1, post: 0, alpha: a, cast: 20 }));
  come(on, low(0.1), [0, -460], (v, a) => wheel(v, K, { at: [...CENTER, -54], teeth: 80, m: T.center.m, angle: a2, cast, alpha: a }));
  come(on, low(0), [0, -460], (v, a) => wheel(v, K, { at: [...THIRD, -42], teeth: 75, m: T.third.m, angle: a3, cast, alpha: a }));
  come(on, low(0.2), [0, -460], (v, a) => escapeWheel(flip(v), K, { at: [0, 0, -58], angle: e.wheel + DIR - Math.PI / 2, h: 6, alpha: a }));
  come(on, low(0.4), [0, -460], (v, a) => palletFork(flip(v), K, { at: [...mirror(P), -58], dir: DIR, lever: e.lever, bend: -BEND, alpha: a }));
  come(on, 0.5, [-460, 0], (v, a) => balance(flip(v), K, { at: [...mirror(B), -32], angle: e.balance, dir: DIR - BEND + Math.PI, rollerZ: -22.9, roller: false, cast: 16 * shell, alpha: a }));
  come(long, 0.5, [-460, 0], (v, a) => { slab(v, K, [circle(17.5, 56)], { at: [...B, -57], h: 4, color: K.steel, alpha: a, grooves: [8] }); const c = mirror(polar(ESC.pin, DIR - BEND + Math.PI + e.balance, mirror(B))); slab(v, K0, [circle(3, 20)], { at: [...c, -53], h: 8, color: K0.ruby, alpha: a, shine: 0.4 }); });
  come(shell, 0.5, [-460, 0], (v, a) => hairspring(flip(v), K, { at: [...mirror(B), -21], angle: e.balance, stud: Math.PI, alpha: a }));
  const color = tint(K), set = (v, at) => { jewel(v, K, { at: [...at, -3.4] }); v.paint([...at, 1], () => onPlane(v, [...at, 0.6], () => g.circle([0, 0], 2.5, { fill: shade(K.steel, 0.35) })), { layer: 1 }); }, end = (v, at, x) => { arm(v, K, { at, dir: 1, long: x - at[0], color }); screw(v, K, { at: [x - 17, at[1], 0], r: 8, color: K.blue, turn: at[1] }); };
  come(shell, 0.6, [0, 460], (v) => { end(v, W, 372); set(v, W); set(v, THIRD); v.paint([...DRUM, 1], () => onPlane(v, [...DRUM, 0.3], () => g.circle([0, 0], 6.4, { fill: K.edge }).circle([0, 0], 5.6, { fill: g.linear([-5, 5], [5, -5], [[0, shade(K.steel, 0.5)], [1, shade(K.steel, -0.4)]]) })), { layer: 1 }); });
  come(shell, 0.8, [0, 460], (v) => { end(v, B, 362); v.paint([...B, 0.2], () => {
    onPlane(v, [B[0] + 148, B[1], 0], () => { for (const [d, c] of [[0, K.edge], [0.6, shade(K.gold, 0.3)]]) g.type("SEVENTEEN JEWELS", [d, 1.2 + d], 17, { track: 2.4, weight: 600, fill: c }); }, true);
    onPlane(v, [...B, 0.4], () => g.circle([0, 0], 12.6, { fill: g.linear([-9, 9], [9, -9], [[0, shade(K.gold, 0.5)], [1, shade(K.gold, -0.4)]]), stroke: K.edge, width: 1 }).circle([0, 0], 9, { fill: g.radial([0, 0], 9, [[0, shade(K.ruby, 0.25)], [0.6, K.ruby], [1, shade(K.ruby, -0.4)]], [3, -3]), stroke: K.edge, width: 0.8 }).circle([0, 0], 2.2, { fill: shade(K.ruby, 0.5), alpha: 0.7 })); // a flat ruby closes the balance's hole
  }, { layer: 0.03 }); });
  if (long < 0.12) return;
  // drawn out: a ruby at each end of every rod. Each rod and its two rubies come in with their wheel
  const up = drawn(long, far), halo = smoother(part(long, 0.5, 1)), below = [0, -460];
  const gem = (v, at, z, flat) => { v.paint([...at, z], () => g.glow(v.p([...at, z - 5]), 30, K0.ruby, 0.5 * halo), { layer: z - 9 }); if (flat) slab(v, K0, [circle(9, 40)], { at: [...at, z - 9], h: 5, color: K0.ruby, shine: 0.6 }); else seated(moved(v, ...at, z), K0, { at: [0, 0], ring: false, oil: false, bare: 9 }); };
  const shaft = (v, at, z, q, lo, hi) => { const cuts = [lo - 2, z, -36, -24, -14, hi - 10.4].filter((c, i, all) => !i || c > Math.max(...all.slice(0, i))), one = (profile, layer) => rod(v, K, { at, profile, layer }); cuts.slice(1).forEach((c, i) => one([[q, cuts[i]], [q, c]], c - 0.5)); one([[q, hi - 10.4], [2.2, hi - 9.6], [2.2, hi - 6]], hi - 1); one([[2.2, hi - 5.2], [2.2, hi - 3.4], [1.5, hi - 3], [0.01, hi - 2.8]], hi + 0.4); gem(v, at, hi); gem(v, at, lo); };
  for (const [at, z, q] of [[CENTER, -47, 4.6], [THIRD, -35, 4], [W, -23, 3.6]]) come(long, low(0), below, (v) => shaft(v, at, z, q, -104 - up, up));
  come(long, low(0), below, (v) => gem(v, A, -104 - up)); come(long, low(0), below, (v) => shaft(v, P, -52, 3, -62 - up * 0.45, -34 + up * 0.45));
  come(long, 0.5, [-460, 0], (v) => { shaft(v, B, -23, 3.6, -104 - up, up); gem(v, B, up + 15, true); gem(v, B, -119 - up, true); });
}
/** Where the seventeen are, in the order they are counted: two for each of four wheels, four for the fork, five for the balance. */
export const COUNT = (e, up) => { const tip = (p) => mirror(turn(p, DIR - Math.PI / 2 + e.lever, [0, 0]).map((v, i) => v + mirror(P)[i])); return [...[CENTER, THIRD, W, A].flatMap((at) => [[...at, up], [...at, -104 - up]]), [...P, -34 + up * 0.45], [...P, -62 - up * 0.45], [...tip([20.9, -12.1]), -52], [...tip([-25, -14.5]), -52], [...mirror(polar(ESC.pin, DIR - BEND + Math.PI + e.balance, mirror(B))), -45], [...B, up], [...B, up + 15], [...B, -104 - up], [...B, -119 - up]]; };
