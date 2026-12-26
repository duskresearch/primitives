// Paper lanterns on a rope at night: how a camera sees them, and how they hang in front of it.
import { TAU, add, clamp, dist, hash, lerp, perp, polar, range, smooth, sub, through, turn, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { blur } from "./parts.mjs";

// ---- The photo. Distances in meters, the hole in millimeters. One radian of view is F units.
export const F = 1000, MAX = 48;
/** Radius of the disc that a point z meters away makes in the photo, when the lens is set for `focus` and its hole is `hole` mm wide. */
export const discOf = (z, focus, hole) => ((F * hole) / 2000) * Math.abs(1 / z - 1 / focus);
/** The lanterns are 15 centimeters wide and hang below one straight rope, which starts near your left ear and runs off to the right. */
export const RED = 0.575, YELLOW = 1.2, rope = (z) => [F * (-0.27 / z + 0.32), F * (-0.0633 / z + 0.012)], size = (z) => (0.075 * F) / z;
export const hangs = (z) => { const R = size(z); return add(rope(z), [0, 1.5 * R]); };
export const ROW = [[8.6, 5], [5.6, 4], [3.6, 3], [2.3, 2], [YELLOW, 1], [RED, 0]];
export const paper = (look, i) => [look.enamel, mix(look.light, look.brass, 0.12), look.glass, mix(look.enamel, look.light, 0.5), look.glass, look.light][i];

/** The hole in the lens as the iris leaves it: twelve sides, rounder when it is wide open. */
export const iris12 = (c, r, open) => range(36, (i) => { const a = (i / 36) * TAU, k = Math.cos(Math.PI / 12) / Math.cos((a % (TAU / 12)) - Math.PI / 12); return polar(r * lerp(k, 1, 0.75 * open), a + 0.5 * (1 - open), c); });

/** One paper lantern. b is the radius of the disc each of its points makes. */
export function lantern(g, look, { at, R, color, b = 0, i = 0, t = 0, glow = 1, motif = true }) {
  const px = g.px, H = 1.12, far = smooth((b / R - 0.03) / 0.05), near = 1 - far, crisp = 1 - smooth((b / px - 0.6) / 3), k = b / R, w = clamp(k * 2.4), sway = 0.012 * Math.sin(t * 0.7 + i * 2), hot = mix(color, look.ink, 0.62), deep = shade(color, -0.38), even = mix(mix(color, hot, 0.25), deep, 0.1);
  if (glow) g.glow(at, R * (R > 100 ? 2 : 2.9), color, 0.42 * glow);
  g.with({ at, rot: sway }, () => {
    const flat = (c) => mix(c, even, w), rim = flat(deep), inner = (s) => [[0, flat(hot)], [0.3 * s, flat(mix(hot, color, 0.45))], [0.68 * s, flat(color)], [s, rim]], wood = shade(look.brass, -0.72);
    const caps = (o = {}) => { g.line([[0, -1.5 * R], [0, -1.1 * R]], { stroke: wood, thick: R * 0.03 }); g.rect(-R * 0.46, -R * 1.2, R * 0.92, R * 0.15, { fill: wood, ...o }).rect(-R * 0.4, R * 1.06, R * 0.8, R * 0.13, { fill: wood, ...o }); g.poly([[-R * 0.03, R * 1.19], [R * 0.03, R * 1.19], [R * 0.045, R * 1.42], [R * 0.09, R * 1.78], [-R * 0.09, R * 1.78], [-R * 0.045, R * 1.42]], { fill: look.enamel, ...o }); };
    if (crisp < 1) {
      if (near > 0) g.with({ alpha: near }, () => blur(g, b, () => caps(), 9));
      if (far > 0) { smear(g, CAPS.map(([x, y, r]) => [x * R, y * R, r * R]), b, wood, far); smear(g, TASSEL.map(([x, y, r]) => [x * R, y * R, r * R]), b, look.enamel, far); }
      const E = 1 + k, s = clamp(Math.abs(1 - k) / E, 0.03, 1), pale = Math.min(1, 1 / k ** 2); g.with({ scale: [1, H] }, () => g.circle([0, 0], R * E, { fill: g.radial([0, 0], R * E, [...inner(s), ...[[0.3, 0.8], [0.6, 0.34], [0.85, 0.06], [1, 0]].map(([q, a]) => [lerp(s, 1, q), alpha(rim, a)])]), alpha: pale }));
    }
    const pen = { stroke: look.edge, width: 1 }, ribs = clamp(1 - b / (R * 0.17)) ** 1.5;
    if (crisp > 0) g.with({ alpha: crisp }, () => { caps(pen); g.ellipse([0, 0], R, R * H, { fill: g.radial([0, 0], R * H, inner(1)), ...pen }); });
    if (ribs > 0) { const l = range(13, (j) => { const v = -0.94 + (j / 12) * 1.88, w = R * Math.sqrt(1 - v * v); return range(13, (q) => { const u = 0.97 * (-1 + q / 6); return [u * w, v * R * H + 0.05 * R * v * (1 - u * u)]; }); }); g.line(l, { stroke: deep, thick: Math.max(R * 0.016 + b * 0.9, px * 0.9), alpha: ribs * (0.75 / (1 + (b * 30) / R)) }).line(l.map((m) => m.map(([x, y]) => [x * 0.985, y + R * 0.03])), { stroke: hot, thick: Math.max(R * 0.02 + b * 0.6, px * 0.8), alpha: ribs * (0.4 / (1 + (b * 30) / R)) }); }
    if (motif) { if (near > 0) g.with({ alpha: near }, () => blur(g, b, () => branch(g, look, R, i), 9)); if (far > 0) smear(g, dotsOf(R, i), b, mix(look.edge, look.enamel, 0.28), far); }
  });
}
// The same things as rows of dots, for when they are too blurred to have an outline: [x, y, radius], in lantern radii.
const CAPS = [...range(7, (i) => [-0.39 + i * 0.13, -1.12, 0.074]), ...range(6, (i) => [-0.33 + i * 0.132, 1.12, 0.068]), [0, -1.3, 0.04], [0, -1.42, 0.04]], TASSEL = [[0, 1.3, 0.04], [0, 1.44, 0.06], [0, 1.56, 0.07], [0, 1.69, 0.08]];
/** Blurs dots by turning each into the disc a lens would make of it: wider, and paler by as much. */
function smear(g, dots, b, color, a) { for (const [x, y, r] of dots) { const E = b + r, peak = Math.min(1, (r / b) ** 2), q = clamp(Math.abs(b - r) / E, 0.02, 0.94); g.circle([x, y], E, { fill: g.radial([x, y], E, [[0, alpha(color, peak * a)], [q * 0.7, alpha(color, peak * a)], [lerp(q, 1, 0.35), alpha(color, peak * a * 0.45)], [1, alpha(color, 0)]]) }); } }
/** A painted branch with leaves. */
const twig = (R, i) => {
  const f = i % 2 ? 1 : -1, stem = through([[-0.62 * f, 0.5], [-0.3 * f, 0.18], [0.1 * f, 0.02], [0.42 * f, -0.34]].map(([x, y]) => [x * R, y * R]), 8), leaf = (p, a, l) => { const q = (u, v) => add(p, [R * (u * Math.cos(a) - v * Math.sin(a)), R * (u * Math.sin(a) + v * Math.cos(a))]); return [...range(9, (k) => q((k / 8) * l, -0.075 * Math.sin((k / 8) * Math.PI))), ...range(9, (k) => q((1 - k / 8) * l, 0.075 * Math.sin((k / 8) * Math.PI)))]; };
  const at = [[4, -1], [8, 1], [12, -1], [15, 1], [19, -1], [22, 1]].map(([k, s]) => { const p = stem[Math.min(k, stem.length - 2)], n = stem[Math.min(k + 1, stem.length - 1)]; return [p, Math.atan2(n[1] - p[1], n[0] - p[0]) + s * 0.85]; });
  return { stem, leaves: [...at, [stem.at(-1), Math.atan2(-0.6, f)]].map(([p, a]) => ({ shape: leaf(p, a, 0.3), dots: [[0.05, 0.045], [0.14, 0.066], [0.24, 0.05]].map(([l, r]) => [...polar(l * R, a, p), r * R]) })) };
};
function branch(g, look, R, i) { const c = mix(look.edge, look.enamel, 0.28), { stem, leaves } = twig(R, i); g.line(stem, { stroke: c, thick: R * 0.035 }).poly(leaves.map((l) => l.shape), { fill: c }); }
const dotsOf = (R, i) => { const { stem, leaves } = twig(R, i); return [...stem.filter((_, k) => k % 2 === 0).map((p) => [...p, R * 0.042]), ...leaves.flatMap((l) => l.dots)]; };
/** A moth resting on the paper. s: half its wingspan. */
export function moth(g, look, at, s, b, t) {
  const pale = mix(look.bone, look.ink, 0.4), dark = shade(look.brass, -0.66), fan = 0.05 * Math.sin(t * 2.3), far = smooth((b / s - 0.1) / 0.16);
  if (far > 0) { const spots = (l) => l.flatMap(([x, y, r]) => (x ? [[-x, y, r], [x, y, r]] : [[x, y, r]])).map(([x, y, r]) => [...add(at, turn([x * s, y * s], -0.5)), r * s]); smear(g, spots([[0.42, 0.4, 0.24], [0.3, -0.16, 0.26], [0.72, -0.32, 0.26]]), b, pale, far); smear(g, spots([[0, -0.1, 0.12], [0, 0.12, 0.12], [0, 0.34, 0.11]]), b, dark, far); }
  if (far < 1) blur(g, b, () => g.with({ at, rot: -0.5, scale: s, alpha: 1 - far }, () => {
    const pen = { stroke: look.edge, width: 1 };
    for (const f of [-1, 1]) g.with({ scale: [f * (1 - fan), 1] }, () => {
      g.poly(through([[0.06, 0.05], [0.5, 0.16], [0.7, 0.46], [0.46, 0.74], [0.16, 0.6]], 7, true), { fill: shade(pale, -0.3), ...pen });
      g.poly([[0.04, -0.2], ...through([[0.5, -0.52], [0.98, -0.6], [1, -0.36], [0.74, 0.12], [0.42, 0.24], [0.05, 0.1]], 6)], { fill: pale, ...pen });
      g.line([through([[0.16, 0.06], [0.42, -0.02], [0.66, -0.5]], 6), through([[0.52, 0.18], [0.72, -0.04], [0.92, -0.5]], 6)], { stroke: dark, width: 1.1 }).circle([0.62, -0.2], 0.1, { fill: look.enamel, ...pen }).circle([0.62, -0.2], 0.04, { fill: look.edge }).circle([0.44, 0.46], 0.07, { fill: look.enamel, stroke: look.edge, width: 0.8 });
      g.line(through([[0.03, -0.34], [0.16, -0.56], [0.34, -0.7]], 6), { stroke: look.edge, width: 1.4 });
    });
    g.ellipse([0, 0.12], 0.12, 0.44, { fill: g.linear([0, -0.3], [0, 0.56], [[0, shade(look.brass, -0.2)], [1, dark]]), ...pen }).line(range(4, (i) => [[-0.1, 0.12 + i * 0.11], [0.1, 0.12 + i * 0.11]]), { stroke: look.edge, width: 0.8 }).circle([0, -0.32], 0.1, { fill: dark, ...pen });
  }), 9);
}

// ---- Far lights, all more than six meters away
const LIGHTS = range(86, (i) => { const u = hash(i, 1), x = lerp(-470, 470, u); return { x, y: 6 - 104 * hash(i, 2) ** 1.8 * (0.55 + 0.45 * Math.sin(x / 90 + 1) ** 2), z: 7 + 40 * hash(i, 3), c: i % 7, k: 0.5 + 0.5 * hash(i, 4) }; });
export const HANDLE = { x: 52, y: -112, z: 30, c: 0, k: 1 };
export function night(g, look, focus, hole, t) {
  const open = clamp(hole / MAX), X = 1500;
  g.rect(-X, -420, X * 2, 470, { fill: g.linear([0, -300], [0, 20], [[0, look.ground], [0.55, mix(look.ground, look.iron, 0.12)], [1, mix(look.ground, look.iron, 0.4)]]) });
  // trees, their edges as soft as anything else that far away
  for (const [seed, h, tone, z] of [[3, 104, 0.24, 26], [8, 58, 0.6, 11]]) { const r = discOf(z, focus, hole), l = (d) => [[-X, 60], ...range(121, (i) => { const x = lerp(-760, 760, i / 120); return [x, -h * (0.55 + 0.45 * Math.abs(wobble(x / 47, seed)) + 0.24 * wobble(x / 15, seed + 1)) - d]; }), [X, 60]]; for (const d of [-0.7, 0, 0.7]) g.poly(l(d * r), { fill: mix(mix(look.ground, look.iron, 0.3), look.edge, tone + 0.3), alpha: 0.5 }); }
  g.rect(-X, 6, X * 2, 420, { fill: g.linear([0, 6], [0, 150], [[0, mix(look.ground, look.edge, 0.7)], [1, look.ground]]) });
  const colors = [look.light, look.brass, look.light, look.enamel, look.glass, mix(look.light, look.enamel, 0.5), look.light];
  g.with({ blend: "screen" }, () => { for (const [i, p] of [HANDLE, ...LIGHTS].entries()) { const r = Math.max(0.55, discOf(p.z, focus, hole)), c = colors[p.c], a = clamp(0.3 + 1.5 / r) * p.k * (0.9 + 0.1 * Math.sin(t * 1.3 + i)), s = iris12([p.x, p.y], r, open); g.poly(s, { fill: mix(c, look.ink, 0.04 + 0.5 * clamp(1.6 / r)), alpha: a }); if (r > 3) g.line([...s, s[0]], { stroke: mix(c, look.ink, 0.25), width: 1.4, alpha: a * 1.2 }); if (r < 9) g.glow([p.x, p.y], r + 7, c, 0.22 * p.k * clamp((9 - r) / 3)); } });
  // their shine on the wet path
  g.with({ blend: "screen" }, () => { for (const p of LIGHTS) if (p.c % 2 === 0) { const r = discOf(p.z, focus, hole), y = 12 - p.y * 0.72 + 6, c = colors[p.c]; g.ellipse([p.x, y], 2.4 + r * 0.9, 9 + r, { fill: g.radial([p.x, y], 9 + r, [[0, alpha(c, 0.17 * p.k)], [1, alpha(c, 0)]]) }); } });
}
/** The whole photo. */
export function photo(g, look, focus, hole, t) {
  const at = (z) => discOf(z, focus, hole); night(g, look, focus, hole, t);
  // the rope: one ribbon, wider and paler wherever it is out of focus
  const zs = range(60, (i) => 1 / lerp(1 / 24, 1 / 0.33, i / 59)), col = mix(look.brass, look.edge, 0.35), pts = zs.map(rope), n = unit(perp(sub(pts[59], pts[0]))), half = (z, k) => Math.max(1.7 / z + (2 * k - 1) * at(z), 1.7 / z / 4, g.px / 2);
  for (const k of [1, 0.86, 0.72, 0.58, 0.42]) g.poly([...zs.map((z, i) => add(pts[i], n, half(z, k))), ...zs.map((z, i) => add(pts[i], n, -half(z, k))).reverse()], { fill: g.linear(pts[0], pts[59], zs.filter((_, i) => i % 6 === 0 || i === 59).map((z) => { const i = zs.indexOf(z), c = Math.min(1, 1.7 / z / (1.7 / z + at(z))); return [dist(pts[0], pts[i]) / dist(pts[0], pts[59]), alpha(col, c > 0.8 ? 0.9 : c * 0.4)]; })) });
  for (const [z, i] of ROW) { const c = hangs(z), R = size(z); lantern(g, look, { at: c, R, color: paper(look, i), b: at(z), i, t, motif: i < 4 }); if (i === 1) moth(g, look, add(c, [R * 0.42, R * 0.36]), R * 0.33, at(z), t); }
}

/** The camera, cut open along its middle. x = 0 is the middle of the lens, film is where the film stands. a: half the width of the hole. */
export function camera(g, look, film, a, part) {
  const pen = { stroke: look.edge, width: 1.1 }, metal = look.iron, skin = mix(look.deep, look.edge, 0.35), cut = (p, c) => { g.poly(p, { fill: c, ...pen }); g.hatch(p, { stroke: look.edge, gap: 7, alpha: 0.4 }); };
  if (part === "back") {
    g.poly([[60, -92], [84, -92], [96, -122], [140, -122], [152, -92], [film + 56, -92], [film + 56, 100], [60, 100]], { fill: skin, ...pen });
    g.rect(24, -46, 40, 92, { fill: g.linear([0, -46], [0, 46], [[0, shade(metal, -0.72)], [0.5, shade(metal, -0.5)], [1, shade(metal, -0.78)]]) });
    g.rect(64, -58, film - 22, 116, { fill: g.linear([64, 0], [film, 0], [[0, mix(look.edge, look.ground, 0.4)], [1, look.edge]]), ...pen });
    return;
  }
  for (const s of [-1, 1]) {
    cut([[-22, s * 41], [-16, s * 50], [64, s * 50], [64, s * 60], [86, s * 60], [86, s * 48], [30, s * 48], [24, s * 41]], look.brass);
    for (let i = 0; i < 9; i++) g.line([[30 + i * 3.4, s * 50], [30 + i * 3.4, s * 53.5]], { stroke: look.brass, width: 2 });
    // the leaves of the iris, seen edge on
    g.poly([[25, s * 47], [31, s * 47], [30, s * Math.min(46, a + 0.4)], [27, s * Math.min(46, a)]], { fill: look.silver, ...pen });
  }
  cut([[60, -92], [84, -92], [96, -122], [140, -122], [152, -92], [film + 56, -92], [film + 56, -58], [86, -58], [86, -60], [60, -60]], metal); cut([[60, 100], [film + 56, 100], [film + 56, 58], [86, 58], [86, 60], [60, 60]], metal);
  cut([[film + 42, -58], [film + 56, -58], [film + 56, 58], [film + 42, 58]], metal);
  g.rect(film + 8, -101, 24, 9, { fill: look.silver, r: 2, ...pen });
}
