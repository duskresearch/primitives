import { add, clamp, hash, lerp, part, range, smooth, sub, through, turn } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { NAMES, NUT, SADDLE, cast, fretAt, guitar, guitarString, note, pin, ratio, string } from "./parts.mjs";

// All in millimeters, on the guitar's own coordinates: the string is 650 mm, from the nut (y = NUT) to the saddle (y = SADDLE).
export const LONG = 650, COUNT = 18, RED = 3, SLICE = fretAt(1), OPEN = 7; // the red string is a G, 7 semitones above C
/** Height of fret n. even: 0 for real frets, 1 for frets that are all as far apart as the first two. */
export const fretY = (n, even = 0) => NUT + lerp(fretAt(n), SLICE * n, even);
export const fretOf = (y) => -12 * Math.log2(Math.max(0.05, 1 - (y - NUT) / LONG));
const half = (y) => lerp(26, 31.5, (y - NUT) / 430);
/** Where string n of the row stands. The row is closer together on a phone. */
export const rowX = (n, tall, gap = tall ? 25 : 49) => (tall ? 48 : 82) + n * gap;

/** On a wide page the row lies down while it is being measured: lie 1 puts the nut at the left. The shadows still have to fall down and to the right. */
const MID = [guitarString(RED, -156), -156]; export const lying = (lie) => ({ at: sub(MID, turn(MID, -lie * Math.PI / 2)), rot: (-lie * Math.PI) / 2 });
export const placed = (p, lie) => add(MID, turn(sub(p, MID), (-lie * Math.PI) / 2));
const down = (by, lie) => turn(by, (lie * Math.PI) / 2);

/** Where the fingertip sits to hold the red string at fret n: just behind the fret. */
export const tipOf = (n) => { const y = NUT + fretAt(n) - Math.min(10.5, (fretAt(n) - fretAt(n - 1)) * 0.5); return [guitarString(RED, y), y]; };
/** A hand that holds the red string down at fret n with one finger, the others folded. side 1: it comes from the right, -1: from the left. k 0: it is still off the page.
 *  In the hand's own measure b runs from the fingertip back to the wrist and a across it, 0.3 mm to the unit. */
export function press(g, look, n, k, side = 1) {
  if (k <= 0) return; const [x0, y0, x1, y1] = g.env.view, p = tipOf(n), away = (side > 0 ? Math.max(x1, y1 - y0) - p[0] : p[0] - x0) + 24, u = 0.3;
  const M = ([a, b]) => { const w = b < 250 ? a * (1 + 0.08 * Math.exp(-(((b - 150) / 34) ** 2))) : a; return turn([side * b, w], side * 0.2); }, skin = mix(look.spruce, look.rosewood, 0.42), line = shade(skin, -0.42), curve = (l, m = 8, c = false) => through(l, m, c).map(M);
  g.with({ at: [p[0] - side * 5 + side * away * (1 - k), p[1] + 0.2 * away * (1 - k)], scale: u }, () => {
    // three folded fingers, seen from above, come out from under the back of the hand
    for (const [a, b, r] of [[176, 262, 25], [122, 236, 28], [66, 222, 29]]) { const o = curve([[a - r, b + 130], [a - r, b + 24], [a - r * 0.72, b - 4], [a, b - 16], [a + r * 0.72, b - 4], [a + r, b + 24], [a + r, b + 130]]); g.poly(o, { fill: g.linear(M([a - r, b]), M([a + r, b]), [[0, shade(skin, 0.14)], [0.45, shade(skin, -0.03)], [1, shade(skin, -0.3)]]), stroke: look.edge, width: 1.3 }).line(curve([[a - r * 0.6, b + 26], [a, b + 20], [a + r * 0.6, b + 26]], 6), { stroke: line, width: 1, alpha: 0.6 }); }
    // the finger and the back of the hand are one shape
    const out = curve([[-92, 1500], [-92, 900], [-90, 720], [-84, 590], [-70, 470], [-48, 360], [-33, 270], [-29, 200], [-28, 118], [-29, 70], [-26, 26], [-16, -2], [0, -11], [16, -2], [26, 26], [29, 70], [28, 118], [31, 200], [40, 256], [66, 280], [94, 278], [122, 292], [150, 296], [178, 318], [206, 350], [220, 430], [208, 560], [180, 700], [164, 820], [164, 960], [170, 1500]], 8);
    if (g.px * u < 1.2) for (let i = 1; i < 9; i++) g.with({ at: [i * 1.6, i * 2.2] }, () => g.poly(out, { fill: look.shadow, alpha: 0.055 }));
    g.poly(out, { fill: g.linear(M([-60, 300]), M([210, 330]), [[0, shade(skin, 0.24)], [0.32, skin], [0.75, shade(skin, -0.1)], [1, shade(skin, -0.26)]]), stroke: look.edge, width: 1.4 });
    // rounder where it bends: a shade down the far side of the finger, and a soft light on every knuckle
    g.with({ clip: out }, () => { for (const [w, al] of [[17, 0.16], [10, 0.2]]) g.line(curve([[24, 0], [30, 60], [29, 118], [32, 200], [43, 262]]), { stroke: shade(skin, -0.4), thick: w, alpha: al }); for (const [a, b] of [[2, 300], [66, 316], [122, 326], [178, 352]]) for (let i = 5; i > 0; i--) g.ellipse(M([a - 2, b]), 8 * i, 5.4 * i, { fill: shade(skin, 0.4), alpha: 0.07 });
      g.line([[[4, 336], [14, 430], [30, 520]], [[66, 350], [72, 440], [78, 530]], [[122, 360], [124, 450], [122, 540]], [[176, 384], [170, 460], [160, 540]]].map((l) => curve(l)), { stroke: shade(skin, -0.34), thick: 5, alpha: 0.12 }); });
    g.poly(curve([[-15, 44], [-16.5, 22], [-12, 4], [0, -2], [12, 4], [16.5, 22], [15, 44], [0, 49]], 8, true), { fill: g.linear(M([-16, 0]), M([16, 40]), [[0, shade(mix(skin, look.ivory, 0.6), 0.3)], [1, mix(skin, look.ivory, 0.35)]]), stroke: shade(skin, -0.45), width: 1.1 });
    g.line([[72, 20, 5], [80, 16, 5], [142, 21, 6], [151, 25, 7], [160, 20, 6]].map(([b, w, h]) => curve([[-w, b - h * 0.5], [0, b + h * 0.5], [w, b - h * 0.5]], 6)), { stroke: line, width: 1.1, alpha: 0.7 });
  });
}
/** The guitar comes off its neck: the body slides one way and the head the other, by mm. The neck and the red string stay. */
export function apart(g, look, by, lie) {
  const keep = g.env.view, piece = (y0, y1, dy) => g.with({ at: [0, dy] }, () => g.with({ clip: [[-420, y0], [420, y0], [420, y1], [-420, y1]] }, () => guitar(g, look, { red: -1, shadow: 1 - lie })));
  g.env.view = [-900, -900, 900, 900]; piece(NUT - 3, 700, by); if (by < 420) piece(-900, NUT - 3, -by); g.env.view = keep;
}
/** The other five strings, still lying over the neck while the guitar takes them away. */
export function others(g, look, by) {
  const y0 = NUT + by, y1 = Math.min(SADDLE + 4, by - 38); if (y0 >= y1) return;
  for (let i = 0; i < 6; i++) if (i !== RED) { const w = 2.1 - i * 0.19, at = (y) => [guitarString(i, y - by), y]; g.line([at(y0), at(y1)].map((p) => add(p, [3, 0])), { stroke: look.shadow, thick: w, alpha: 0.25, cap: "butt" }).cord([at(y0), at(y1)], w, i < 3 ? look.brass : look.ivory, { outline: 0.8, light: 0.5, twist: i < 3 && w / g.px > 4 ? 2.2 : 0 }); }
}
/** The neck by itself. by: how far the guitar has slid off it. Once that is far enough the neck reaches the saddle. */
export function neck(g, look, { even = 0, lie = 0, by = 1e4 }) {
  const end = range(17, (i) => { const x = lerp(1, -1, i / 16), y = Math.min(SADDLE + 4, by - Math.sqrt(49 * 49 - (31.5 * x) ** 2)); return [half(y) * x, y]; }), B = [[-26, NUT], [26, NUT], ...end];
  cast(g, look, B, down([8, 11], lie), 0.4 * clamp(by / 300));
  g.poly(B, { fill: g.linear([-31, 0], [31, 0], [[0, shade(look.ebony, lerp(0.2, -0.25, lie))], [lerp(0.3, 0.7, lie), look.ebony], [1, shade(look.ebony, lerp(-0.25, 0.2, lie))]]), stroke: look.edge, width: 1.2 });
  for (let n = 1; n <= COUNT; n++) { const y = fretY(n, even), w = half(y); if (y < SADDLE) g.line([[-w, y + 0.9], [w, y + 0.9]], { stroke: look.edge, thick: 2.6, cap: "butt" }).line([[-w, y], [w, y]], { stroke: shade(look.brass, 0.3), thick: 1.9, cap: "butt" }); }
  g.rect(-27, NUT - 3, 54, 5, { fill: look.ivory, stroke: look.edge, width: 1 });
}
/** The wooden rail that holds the lower ends of the row, with the name of each note under its string. */
export function rail(g, look, { x, x1, names, tall, lit, lie = 0 }) {
  const x0 = -44, y0 = SADDLE - 1, h = tall ? 38 : 46, B = [[x0, y0], [x1, y0], [x1, y0 + h], [x0, y0 + h]]; cast(g, look, B, down([8, 11], lie), 0.4);
  g.poly(B, { fill: g.linear([0, y0], [0, y0 + h], [[0, shade(look.spruce, 0.3)], [0.3, look.spruce], [1, shade(look.spruce, -0.14)]]) }).line(range(7, (i) => { const y = y0 + 9 + (i + hash(i, 5) * 0.6) * (h - 12) / 7; return range(9, (j) => [lerp(x0, x1, j / 8), y + (hash(i * 9 + j, 6) - 0.5) * 1.6]); }), { stroke: shade(look.spruce, -0.34), width: 0.8, alpha: 0.35 });
  g.poly(B, { stroke: look.edge, width: 1.3 }).rect(x0, y0 - 1.5, x1 - x0, 5, { fill: look.ivory, stroke: look.edge, width: 1 });
  if (names > 0) for (let n = 0; n <= COUNT; n++) { const name = NAMES[(OPEN + n) % 12], hot = lit(n), by = (m) => m >= 0 && NAMES[(OPEN + m) % 12][1] && lit(m).named >= 0.5; if (tall && hot.named < 0.5 && (name[1] || by(n - 1) || by(n + 1))) continue; note(g, name, [x(n), y0 + h * 0.6], (tall ? 20 : 24) * (1 + (tall ? 0.12 : 0.25) * hot.k), { bold: true, fill: mix(look.ink, hot.color, smooth(hot.k * 1.6)), alpha: names }); }
}
/** One string of the row: its brass rod back to the fret, the amber slice that the fret cut off, and what is left, swinging. */
export function rowString(g, look, n, { x, even, slices, amp, t, color, rod, ghosts, dim = 1, lie = 0 }) {
  const y = fretY(n, even), was = fretY(n - 1, even), thick = 2.6; rod *= clamp((SADDLE - y) / 12); // the last of the equal slices is longer than what is left of the string
  if (rod > 0 && x > half(y)) g.with({ alpha: rod * dim }, () => g.line([[half(y), y + 1.6], [x, y + 1.6]], { stroke: look.shadow, thick: 1.6, alpha: 0.4, cap: "butt" }).line([[half(y), y], [x, y]], { stroke: look.edge, thick: 1.5 + 2 * g.px, cap: "butt" }).line([[half(y), y], [x, y]], { stroke: shade(look.brass, 0.22), thick: 1.5, cap: "butt" }));
  g.with({ alpha: dim }, () => {
    if (slices > 0) g.with({ alpha: slices }, () => g.line([[x, was + 1.5], [x, y - 3]].map((p) => add(p, down([3, 3], lie))), { stroke: look.shadow, thick: 5, alpha: 0.3, cap: "butt" }).line([[x, was + 1.5], [x, y - 3]], { stroke: look.edge, thick: 5 + 2 * g.px, cap: "butt" }).line([[x, was + 1.5 + g.px], [x, y - 3 - g.px]], { stroke: look.amber, thick: 5, cap: "butt" }).line([[x + lerp(-1.2, 1.2, lie), was + 2.5], [x + lerp(-1.2, 1.2, lie), y - 4]], { stroke: shade(look.amber, 0.6), thick: 1, cap: "butt" }));
    if (y < SADDLE - 1) string(g, look, [x, y], [x, SADDLE], { modes: [[1, 1]], amp, t: t * (even > 0 ? LONG / (SADDLE - y) : ratio(n)), thick, color, ghosts, n: 30, shadow: down([3, 3], lie), light: 0.6 * (1 - lie) });
    if (y < SADDLE) g.with({ at: [x, y], rot: (lie * Math.PI) / 2 }, () => pin(g, look, [0, 0], 4)); // turned back, so that its shadow still falls down and to the right
  });
}
/** An ivory strip with eighteen equal parts, the first one amber, lying beside a string from y0 to the saddle. k: how much of it is unrolled. */
export function eighteen(g, look, { x, w, y0, k, lie, size }) {
  if (k <= 0) return; const cell = (SADDLE - y0) / 18, y1 = lerp(y0, SADDLE, k), box = (a, b) => [[x - w, a], [x + w, a], [x + w, b], [x - w, b]], paint = (c, a) => ({ fill: g.linear([x - w, 0], [x + w, 0], [[0, shade(c, lerp(a, -a, lie))], [1, shade(c, lerp(-a, a, lie))]]) });
  cast(g, look, box(y0, y1), down([3, 4.5], lie), 0.42); g.poly(box(y0, y1), paint(look.ivory, 0.14)).poly(box(y0, Math.min(y1, y0 + cell)), paint(look.amber, 0.16));
  g.line(range(17, (i) => y0 + (i + 1) * cell).filter((y) => y < y1).map((y) => [[x - w, y], [x + w, y]]), { stroke: look.edge, width: 1.3, cap: "butt" }).poly(box(y0, y1), { stroke: look.edge, width: 1.2 });
  for (let i = 0; i < 18; i++) if (y0 + (i + 0.9) * cell < y1) g.type(String(i + 1), [x, y0 + (i + 0.5) * cell], size, { rot: (lie * Math.PI) / 2, fill: look.ink, weight: 600 });
  if (k < 1) { const r = 2 + 8 * Math.sqrt(1 - k); g.rect(x - w - 0.6, y1 - r, 2 * w + 1.2, 2 * r, { r: 1, fill: g.linear([0, y1 - r], [0, y1 + r], [[0, shade(look.ivory, 0.3)], [0.45, look.ivory], [1, shade(look.ivory, -0.38)]]), stroke: look.edge, width: 1.2 }); }
}
