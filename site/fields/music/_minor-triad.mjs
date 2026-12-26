// A small harp with one string for every note from C up to G. All strings have the same thickness and pull, so length alone sets the pitch.
import { TAU, add, clamp, lerp, mod, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cast, note, pin, ratio, string, swing } from "./parts.mjs";

export const GAP = 64, LONG = 560, X = (n) => (n - 3.5) * GAP, LEN = (n) => LONG / ratio(n);
const NAMES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G"], W = 346, GROOVE = 118, top = (x) => -LEN(x / GAP + 3.5);
const xs = range(41, (i) => lerp(-316, 316, i / 40)), upper = (x) => top(x) - 74 - 10 * Math.sin(((x + 300) / 600) * TAU), lower = (x) => top(x) + 24;
const NECK = [...xs.map((x) => [x, upper(x)]), ...[...xs].reverse().map((x) => [x, lower(x)])];

/** All three strings are plucked again every EVERY seconds, red first, blue last. late(i): how many seconds after the red one. */
export const EVERY = 3.8, late = (i) => i * 0.13;
export const ebb = (i, t) => { const q = mod(t - late(i), EVERY); return (0.42 + 0.58 * Math.exp(-q * 0.8)) * clamp(0.42 + q * 9); };
/** How far each string swings from end to end, from 0 to 1. amber: how much of the middle note sounds at all. */
export const loudness = (s) => { const u = clamp(4 - s.mid), part = Math.max(s.parts, s.outer), E = 1 - smooth(u * 2.4), Eb = smooth((u - 0.58) * 2.4), mid = (1 - s.parts) * (1 - 0.5 * s.outer); return { 0: 1 - part, 4: E * mid, 3: Eb * mid, 7: (1 - s.outer) * (1 - 0.65 * s.parts), amber: Math.max(E, Eb) }; };

/** s: { mid: where the middle note stands (4 or 3, or between while it moves), ring, blocks, parts, dusk, t } */
export function harp(g, look, s) {
  const night = s.dusk, L = { ...look, shadow: mix(look.shadow, shade(look.ebony, -0.55), night) }, wood = look.rosewood, lit = (c) => mix(c, shade(c, 0.28), night);
  const u = clamp(4 - s.mid), red = lit(look.string), blue = mix(look.cobalt, shade(look.cobalt, 0.5), night), gold = look.amber;
  // the shadow of the whole frame, then the posts, the neck and the box
  const box = [[-W, -16], [W, -16], [W, 166], [-W, 166]]; for (const q of [NECK, box]) cast(g, L, q, [15, 21], 0.36);
  post(g, L, -286, upper(-286) - 12, -16, 21, wood); post(g, L, 286, upper(286) - 12, -16, 18, wood);
  g.poly(NECK, { fill: g.linear([-300, -640], [300, -340], [[0, shade(wood, 0.2)], [0.45, wood], [1, shade(wood, -0.22)]]) });
  g.with({ clip: NECK }, () => g.line(range(15, (i) => xs.map((x) => [x, lerp(upper(x), lower(x), (i + 0.5) / 15) + Math.sin(x * 0.03 + i * 1.7) * 1.6])), { stroke: shade(wood, -0.42), width: 0.8, alpha: 0.42 }).line(xs.map((x) => [x, upper(x) + 5]), { stroke: shade(wood, 0.6), thick: 2.6, alpha: 0.75 }));
  g.poly(NECK, { stroke: look.edge, width: 1.4 }).line(xs.map((x) => [x, upper(x) + 15]), { stroke: look.brass, thick: 2.2 });
  for (const e of [-1, 1]) cap(g, L, e * 286, upper(e * 286) - 12, e < 0 ? 30 : 26);
  soundBox(g, L, box, wood);
  // the strings: first the idle ones, then the three that sound
  // threads tied level across the harp at the still points, with the mismatch between them filled in
  const level = (y, to, c, a) => g.line([[X(0) - 34, y + 3], [X(to) + 34, y + 3]], { stroke: L.shadow, thick: 2, alpha: 0.2 * a, cap: "butt" }).line([[X(0) - 34, y], [X(to) + 34, y]], { stroke: c, thick: 2.2, alpha: a, cap: "butt" }), P5 = s.parts, P3 = s.outer;
  if (P5 > 0) { for (let k = 1; k < 5; k++) { const y0 = (-k * LONG) / 5, y1 = (-k * LEN(s.mid)) / 4; g.rect(X(0) - 34, Math.min(y0, y1), X(s.mid) - X(0) + 68, Math.abs(y1 - y0), { fill: gold, alpha: 0.3 * P5 }); level(y0, s.mid, red, P5); level(y1, s.mid, gold, P5); } }
  if (P3 > 0) for (const k of [1, 2]) { level((-k * LONG) / 3, 7, red, P3); level((-k * LEN(7)) / 2, 7, blue, P3); }
  const loud = [[0, red, 1, [[5, P5], [3, P3]]], [4, gold, 1 - smooth(u * 2.4), [[4, P5]]], [3, gold, smooth((u - 0.58) * 2.4), [[4, P5]]], [7, blue, 1, [[2, P3]]]], quiet = (n) => 1 - (loud.find((q) => q[0] === n)?.[2] ?? 0);
  for (let n = 0; n < 8; n++) {
    const [, color = look.ivory, k = 0, modes = []] = loud.find((q) => q[0] === n) ?? [], x = X(n), y = -LEN(n), c = mix(look.ivory, color, k), th = lerp(3, 5, k), a = [x, 0], b = [x, y], tune = [x + 9, y - 36], amp = 17 * s.ring * (loudness(s)[n] ?? 0) * ebb(n === 0 ? 0 : n === 7 ? 2 : 1, s.t), P = 15 * k * s.ring, parted = modes.some((q) => q[1] > 0.004);
    g.line([[x + 6, 24], [x + 6, y + 8]], { stroke: L.shadow, thick: th, alpha: 0.2 });
    pin(g, L, tune, 9.5); g.cord([b, tune], th, c, { light: 0.4 }).cord([a, [x, 26]], th, c, { light: 0.4 });
    string(g, L, a, b, { shape: (v, q) => amp * swing(v, q, [[1, 1], [2, 0.24], [3, 0.1]]) + P * modes.reduce((y, [m, a]) => y + a * Math.sin(m * Math.PI * v) * Math.cos(TAU * m * q * 0.3), 0), amp: amp > 0.05 || (parted && k > 0) ? 1 : 0, t: s.t * 0.5 * ratio(n), thick: th, color: c, ghosts: k > 0.05 ? 21 : 0, shadow: k ? [7, 9] : 0, n: 90 });
    g.circle(add(b, [1.5, 2.5]), 6, { fill: L.shadow, alpha: 0.3 }).circle(b, 5, { fill: shade(look.brass, 0.25), stroke: look.edge, width: 1 });
    pin(g, L, [x, 28], 6.5, quiet(n) < 0.5 ? c : look.brass);
    note(g, NAMES[n], [x, 65], n === 1 || n === 3 || n === 6 ? 25 : 29, { fill: mix(look.ivory, shade(color, 0.3), k), alpha: lerp(0.72, 1, k) });
  }
  blocks(g, L, s, u, red, gold, blue);
}
function post(g, L, x, y0, y1, r, wood) {
  const paint = g.linear([x - r, 0], [x + r, 0], [[0, shade(wood, 0.05)], [0.28, shade(wood, 0.34)], [0.55, wood], [1, shade(wood, -0.36)]]), H = y1 - y0, side = (e) => through([[r * 0.98, 0], [r * 0.98, 0.1], [r * 0.66, 0.15], [r * 0.6, 0.3], [r * 0.74, 0.55], [r * 0.92, 0.8], [r * 0.7, 0.87], [r * 1.15, 0.91], [r * 1.15, 1]], 6).map(([w, v]) => [x + e * w, y0 + v * H]), shape = [...side(-1), ...side(1).reverse()];
  cast(g, L, shape, [15, 21], 0.36); g.poly(shape, { fill: paint, stroke: L.edge, width: 1.3 });
  for (const [v, w] of [[0.135, 0.8], [0.845, 0.86], [0.885, 1.02]]) { const y = y0 + v * H, q = r * w; g.rect(x - q, y - 4, q * 2, 8, { r: 3, fill: g.linear([x - q, 0], [x + q, 0], [[0, shade(L.brass, 0.1)], [0.3, shade(L.brass, 0.55)], [0.6, L.brass], [1, shade(L.brass, -0.35)]]), stroke: L.edge, width: 1 }); }
}
function cap(g, L, x, y, r) {
  g.rect(x - r, y + 2, r * 2, 14, { r: 4, fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(L.brass, 0.1)], [0.3, shade(L.brass, 0.55)], [0.6, L.brass], [1, shade(L.brass, -0.35)]]), stroke: L.edge, width: 1.1 }).circle([x, y - r * 0.6], r * 0.74, { fill: g.radial([x, y - r * 0.6], r * 0.78, [[0, shade(L.ivory, 0.6)], [0.5, L.ivory], [1, shade(L.ivory, -0.34)]], [x - r * 0.28, y - r * 0.9]), stroke: L.edge, width: 1.2 });
}
function soundBox(g, L, box, wood) {
  const [[x0, y0], , [x1, y1]] = box; g.rect(x0, y0, x1 - x0, y1 - y0, { r: 9, fill: g.linear([0, y0], [0, y1], [[0, shade(wood, 0.24)], [0.12, wood], [1, shade(wood, -0.26)]]) });
  g.with({ clip: box }, () => g.line(range(24, (i) => { const y = y0 + (i + 0.5) * 7.6; return range(30, (j) => [lerp(x0, x1, j / 29), y + Math.sin(j * 0.5 + i * 1.3) * 1.4]); }), { stroke: shade(wood, -0.42), width: 0.8, alpha: 0.4 }));
  g.rect(x0, y0, x1 - x0, y1 - y0, { r: 9, stroke: L.edge, width: 1.4 }).line([[x0 + 9, y0 + 2.5], [x1 - 9, y0 + 2.5]], { stroke: shade(wood, 0.6), thick: 2.2, alpha: 0.7 });
  g.rect(-268, -5, 536, 9, { r: 3, fill: g.linear([0, -5], [0, 4], [[0, shade(L.ivory, 0.4)], [1, shade(L.ivory, -0.25)]]), stroke: L.edge, width: 1.1 }).rect(-268, 42, 536, 46, { r: 23, fill: L.ebony, stroke: L.brass, thick: 2 });
  g.rect(-268, GROOVE - 23, 536, 46, { r: 23, fill: shade(wood, -0.55), stroke: L.edge, width: 1.1 }).line([[-246, GROOVE - 21], [246, GROOVE - 21]], { stroke: shade(wood, -0.8), thick: 4, alpha: 0.8 }).line([[-246, GROOVE + 23.5], [246, GROOVE + 23.5]], { stroke: shade(wood, 0.5), thick: 1.6, alpha: 0.7 });
}
/** Two blocks fill the gaps between the three notes: four steps long and three steps long. They trade places in one move. */
function blocks(g, L, s, u, red, gold, blue) {
  // off the harp they lie below the page: they come up over its edge and drop into the groove, the long one first
  const go = smooth(u), arc = Math.sin(Math.PI * clamp(u)), out = 1 - s.blocks, one = (steps, mid, lift, c, ink) => {
    const w = steps * GAP - 38, h = 38, k = 1 + lift * 0.1; if (s.blocks <= 0.01) return;
    const away = clamp(out * 1.4 - (steps === 4 ? 0.4 : 0.15)); g.with({ at: [mid, GROOVE - lift * 30 + 700 * away * away], scale: k }, () => {
      const f = lift * 24 + 3, q = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; cast(g, L, q, [f * 0.8, f * 1.3], 0.5); g.rect(-w / 2, -h / 2, w, h, { r: 6, fill: g.linear([0, -h / 2], [0, h / 2], [[0, shade(c, 0.32)], [0.25, c], [1, shade(c, -0.18)]]), stroke: L.edge, width: 1.3 });
      for (let i = 1; i < steps; i++) { const x = -w / 2 + (i * w) / steps; if (Math.abs(x) > 14) g.line([[x, -h / 2 + 2], [x, h / 2 - 2]], { stroke: ink, width: 1.2, alpha: 0.55 }); }
      if (steps % 2 === 0) g.line([[[0, -h / 2 + 2], [0, -h / 2 + 6]], [[0, h / 2 - 6], [0, h / 2 - 2]]], { stroke: ink, width: 1.2, alpha: 0.55 }); g.type(steps === 4 ? "4" : "3", [0, 1.5], 31, { fill: ink });
    });
  };
  one(3, lerp(X(5.5), X(1.5), go), Math.min(1, out * 3), L.ebony, L.ivory); one(4, lerp(X(2), X(5), go), arc * 1.7 + Math.min(1, out * 3), L.ivory, L.ink);
  for (const [x, c] of [[X(0), red], [X(7), blue], [X(4 - go), gold]]) pin(g, L, [x, GROOVE], 14, c);
}
