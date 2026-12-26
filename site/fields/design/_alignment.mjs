// Six printed labels from a market stall and a brass ruler. Five units are one millimeter.
import { clamp, hash, lerp, polar, range, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { SANS } from "../../engine/draw.mjs";

export const TALL = 92, STEP = 108;
export const LABELS = [{ word: "Cherries", w: 450 }, { word: "Herring", w: 505, fish: true }, { word: "Plums", w: 365 }, { word: "Cod", w: 400, fish: true }, { word: "Pears", w: 345 }, { word: "Flounder", w: 478, fish: true }];

const shine = (g, c, r, look, a = 0.85) => g.line(range(10, (i) => polar(r, lerp(-2.75, -1.95, i / 9), c)), { stroke: look.paper, thick: r * 0.2, alpha: a });
/** The dark side of a round fruit: a crescent on the lower right. */
const dark = (g, c, r, color) => { const T = 1.5, q = Math.cos(0.8), n = Math.sin(0.8), at = (x, y) => [c[0] + r * (x * q - y * n), c[1] + r * (x * n + y * q)], t = range(21, (i) => lerp(-T, T, i / 20)); g.poly([...t.map((v) => at(Math.cos(v), Math.sin(v))), ...t.reverse().map((v) => at(Math.cos(T) + (Math.cos(v) - Math.cos(T)) * 0.42, Math.sin(v)))], { fill: color, alpha: 0.6 }); };
const leaf = (g, p, rot, L, look) => g.with({ at: p, rot }, () => { const e = range(13, (i) => [(L * i) / 12, -L * 0.24 * Math.sin((Math.PI * i) / 12)]); g.poly([...e, ...e.map(([x, y]) => [x, -y]).reverse()], { fill: look.enamel }).line([[0, 0], [L * 0.92, 0]], { stroke: shade(look.enamel, 0.45), thick: 1 }); });
/** A fish body from nose (left) to tail root, L long, with the given depths. */
const body = (L, up, down, power = 0.75) => { const t = range(25, (i) => i / 24), f = (u) => Math.sin(Math.PI * u ** power) ** 0.8 * (1 - u * 0.25) + 0.1 * u; return { top: t.map((u) => [L * u, -up * f(u)]), low: t.map((u) => [L * u, down * f(u)]) }; };
const DRAW = {
  Cherries(g, look) {
    const j = [6, -34]; leaf(g, j, 0.25, 38, look);
    for (const [x, y, r] of [[-25, 14, 21], [19, 18, 20]]) g.line([[x, y - r * 0.8], [lerp(x, j[0], 0.4), -14], j], { stroke: look.enamel, thick: 2.4 }).circle([x, y], r, { fill: look.red }), dark(g, [x, y], r, shade(look.red, -0.24)), shine(g, [x, y], r * 0.66, look);
  },
  Plums(g, look) {
    const c = mix(look.magenta, look.black, 0.62); leaf(g, [0, -26], -0.35, 36, look); g.line([[0, -24], [-2, -36]], { stroke: look.black, thick: 3 });
    g.ellipse([0, 5], 33, 29, { fill: c }).line(range(12, (i) => [-2 + 13 * Math.sin((Math.PI * i) / 11), -23 + (i / 11) * 56]), { stroke: shade(c, -0.4), thick: 2 }); g.ellipse([-14, -4], 11, 9, { fill: mix(c, look.cyan, 0.45), alpha: 0.55 }, -0.5); shine(g, [0, 5], 23, look, 0.6);
  },
  Pears(g, look) {
    const c = mix(look.yellow, look.enamel, 0.22), e = range(40, (i) => { const t = (i / 40) * TAU, y = -Math.cos(t); return [Math.sin(t) * (y < 0 ? lerp(24, 13, (-y) ** 0.8) : lerp(24, 28, Math.sin(Math.PI * y))), y * 36 + 3]; });
    leaf(g, [2, -34], 0.15, 30, look); g.poly(e, { fill: c }).line([[0, -32], [-3, -43]], { stroke: look.black, thick: 3.2 }).poly(e.slice(8, 24).concat([[4, 32], [14, 12]]), { fill: shade(c, -0.2), alpha: 0.6 });
    for (const i of range(16)) g.circle([(hash(i, 2) - 0.55) * 34, 6 + hash(i, 3) * 24], 0.9, { fill: look.black, alpha: 0.5 }); g.line([[-4, 38], [4, 38]], { stroke: look.black, thick: 3 });
  },
  Herring(g, look) {
    const { top, low } = body(142, 18, 21), back = mix(look.cyan, look.black, 0.45), side = mix(look.cyan, look.paper, 0.62);
    g.with({ at: [-82, 0] }, () => { g.poly([[136, -3], [168, -21], [160, 0], [168, 21], [136, 4]], { fill: back }).poly([[72, -15], [84, -29], [94, -14]], { fill: back }).poly([[66, 17], [76, 27], [80, 17]], { fill: back }).poly([[106, 14], [122, 20], [124, 8]], { fill: back }); g.poly([...top, ...[...low].reverse()], { fill: side }).poly([...top, ...top.map(([x, y]) => [x, y * 0.3]).reverse()], { fill: back });
      for (const r of [0.3, 0.75]) g.line(range(12, (i) => [40 + i * 7.6, 17 * r * (1 - i * 0.05)]), { stroke: back, thick: 1, dash: [4, 3], alpha: 0.7 }); g.line(range(9, (i) => [30 - 5 * Math.sin((Math.PI * i) / 8), -12 + i * 3.2]), { stroke: look.black, thick: 1.4 }).circle([14, -2], 4.2, { fill: look.paper }).circle([14, -2], 2.4, { fill: look.black }); });
  },
  Cod(g, look) { // three fins on the back, two below, and a barbel on the chin
    const { top, low } = body(146, 21, 23, 0.62), c = mix(look.brass, look.enamel, 0.48), fin = shade(c, -0.25);
    g.with({ at: [-84, -1] }, () => { g.poly([[140, -4], [164, -17], [163, 17], [140, 4]], { fill: fin }); for (const [x, w, y] of [[36, 22, -20], [68, 28, -18], [103, 24, -10]]) g.poly([[x, y + 5], [x + 7, y - 13], [x + w, y + 7]], { fill: fin }); for (const [x, w, y] of [[70, 28, 17], [104, 22, 9]]) g.poly([[x, y - 5], [x + 9, y + 12], [x + w, y - 5]], { fill: fin });
      g.line([[13, 12], [11, 23]], { stroke: fin, thick: 2 }); g.poly([...top, ...[...low].reverse()], { fill: c }).poly([...low, ...low.map(([x, y]) => [x, y * 0.42]).reverse()], { fill: mix(c, look.paper, 0.6) });
      for (const i of range(26)) g.circle([26 + hash(i, 12) * 86, -15 + hash(i, 13) * 15], 1 + hash(i, 14) * 1.6, { fill: fin, alpha: 0.8 }); g.line(range(14, (i) => { const u = i / 13; return [32 + u * 108, -5 - 6 * Math.sin(Math.PI * Math.min(1, u * 1.5)) * (u < 0.67 ? 1 : 0) + 3 * u]; }), { stroke: look.paper, thick: 2 }).circle([17, -4], 4.4, { fill: look.paper }).circle([17, -4], 2.6, { fill: look.black }).poly([[42, 4], [58, 13], [44, 13]], { fill: fin }); });
  },
  Flounder(g, look) { // both eyes on one side, and orange spots
    const c = mix(look.brass, look.black, 0.5), fin = mix(c, look.brass, 0.4), oval = (a, b) => range(40, (i) => { const t = (i / 40) * TAU; return [Math.cos(t) * a, Math.sin(t) * b * (1 + 0.1 * Math.cos(t))]; });
    g.poly([[52, -6], [74, -17], [78, 0], [74, 17], [52, 6]], { fill: fin }).poly(oval(56, 38), { fill: fin }); for (const i of range(34)) { const t = 0.5 + (i / 33) * (TAU - 1), o = [Math.cos(t), Math.sin(t)]; if (Math.abs(o[0]) < 0.92) g.line([[o[0] * 50, o[1] * 29], [o[0] * 55, o[1] * 37]], { stroke: c, thick: 1.1 }); }
    g.poly(oval(57, 29), { fill: c }).line([[-32, 2], [-20, -5], [54, 0]], { stroke: shade(c, -0.35), thick: 1.3 }); for (const [x, y, r] of [[-8, -15, 4], [12, -17, 3.4], [30, -11, 3], [-4, 13, 3.8], [16, 11, 4.2], [36, 8, 2.8], [6, -6, 2.8], [44, -4, 2.2]]) g.circle([x, y], r, { fill: mix(look.red, look.yellow, 0.42) });
    for (const p of [[-40, -9], [-33, 6]]) g.circle(p, 4.6, { fill: fin }).circle(p, 2.5, { fill: look.edge });
  },
};
/** One label. at: the middle of its left end. The left end is cut straight, the right end is torn off the roll. */
export function label(g, look, i, { at, rot = 0, lift = 0 }) {
  const { word, w } = LABELS[i], t = TALL / 2, torn = (amp, seed) => range(19, (j) => [w + (hash(j, seed + i) - 0.5) * amp + 4 * Math.sin(j * 0.55 + i * 2), -t + (j / 18) * TALL]), edge = torn(7, 70), fibre = torn(6, 90).map(([x, y]) => [x + 5, y]);
  g.with({ at, rot }, () => {
    const c = Math.cos(-rot), n = Math.sin(-rot), k = 4 + lift * 34, all = [[0, -t], ...fibre, [0, t]];
    const soft = clamp(Math.round(k / g.px / 2.6), 3, 12); for (let q = soft; q > 0; q--) { const m = q / soft, d = [0.55 * k * m, 0.85 * k * m]; g.with({ at: [d[0] * c - d[1] * n, d[0] * n + d[1] * c] }, () => g.poly(all, { fill: look.shadow, alpha: 0.38 / soft })); }
    g.poly(all, { fill: shade(look.paper, 0.6), stroke: look.edge, width: 0.6 }).poly([[0, -t], ...edge, [0, t]], { fill: g.linear([0, -t], [w, t], [[0, shade(look.paper, 0.1)], [1, shade(look.paper, -0.05)]]) });
    g.line([[edge[0][0], -t], [0, -t], [0, t], [edge[18][0], t]], { stroke: look.edge, width: 1.2 });
    const near = clamp((0.36 - g.px) / 0.12); // close up you see the fibers in the paper
    if (near > 0.01) for (const j of range(46)) { const x = 5 + hash(j, 200 + i) * (w - 20), y = (hash(j, 230 + i) - 0.5) * (TALL - 10), r = hash(j, 260 + i) * TAU, L = 1.2 + hash(j, 290 + i) * 3, bend = 0.7 * (hash(j, 320 + i) - 0.5); g.line(range(7, (q) => { const u = q / 6 - 0.5, v = bend * (1 - 4 * u * u); return [x + Math.cos(r) * L * u - Math.sin(r) * v, y + Math.sin(r) * L * u + Math.cos(r) * v]; }), { stroke: shade(look.paper, j % 3 ? -0.16 : 0.6), thick: 0.36, alpha: (j % 3 ? 0.5 : 0.9) * near }); }
    g.type(word, [26, 19], 54, { font: SANS, weight: 740, track: -1.4, fill: look.black, anchor: "left", base: "alphabetic" });
    g.with({ at: [w - (LABELS[i].fish ? (word === "Flounder" ? 98 : 112) : 82), 0] }, () => DRAW[word](g, look));
  });
}
/** A human hair, 0.07 mm thick, to the same scale as the labels. */
export const hair = (g, look, at, a = 1) => g.with({ at, alpha: a }, () => g.line(range(60, (i) => { const u = i / 59; return [u * 215 - 16 * Math.sin(u * 5.2) * u, 6 * Math.sin(u * 6.5) - 24 * u - 26 * Math.max(0, u - 0.6) ** 2 * 6]; }), { stroke: look.black, thick: 0.35 }));
/** The brass ruler. Its straight edge runs through the page points a and b, and the metal lies to the left. */
export const WIDE = 68;
export function ruler(g, look, a, b, slide = 0) {
  const rot = -Math.atan2(b[0] - a[0], b[1] - a[1]), at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], y0 = -400, y1 = 400, fine = 5 / g.px > 2.6;
  g.with({ at, rot }, () => g.with({ at: [0, slide] }, () => {
    const c = Math.cos(-rot), n = Math.sin(-rot);
    for (const [m, al] of [[9, 0.12], [5, 0.16], [2, 0.2]]) { const d = [m * 0.75, m]; g.rect(-WIDE + d[0] * c - d[1] * n, y0 + d[0] * n + d[1] * c, WIDE, y1 - y0, { fill: look.shadow, alpha: al }); }
    g.rect(-WIDE, y0, WIDE, y1 - y0, { fill: g.linear([-WIDE, 0], [0, 0], [[0, shade(look.brass, 0.3)], [0.06, shade(look.brass, 0.08)], [0.5, look.brass], [0.68, shade(look.brass, -0.08)], [0.7, shade(look.brass, 0.26)], [0.95, shade(look.brass, 0.12)], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.3 });
    const ticks = [[], [], []]; for (let i = 2; i < 158; i++) { const k = i % 10 === 0 ? 2 : i % 5 === 0 ? 1 : 0; if (k || fine) ticks[k].push([[0, y0 + i * 5], [-[9, 14, 20][k], y0 + i * 5]]); }
    ticks.forEach((t, k) => t.length && g.line(t, { stroke: look.edge, width: k ? 1.1 : 0.7, alpha: k ? 0.9 : 0.7, cap: "butt" }));
    for (const i of range(15, (q) => q + 1)) g.type(String(i), [-31, y0 + i * 50], 17, { font: SANS, weight: 600, fill: look.edge, rot: -Math.PI / 2 });
    g.type("cm", [-31, y0 + 24], 10, { font: SANS, weight: 600, fill: look.edge, rot: -Math.PI / 2 });
    for (const y of [y0 + 26, y1 - 26]) g.circle([-52, y], 7.5, { fill: shade(look.ground, -0.3), stroke: look.edge, width: 1 }).line(range(12, (i) => polar(7.5, lerp(0.3, 2.4, i / 11), [-52, y])), { stroke: shade(look.brass, 0.5), width: 1.4 });
  }));
}
