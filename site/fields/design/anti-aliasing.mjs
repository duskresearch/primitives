// The word "arc" on the screen of a reader. The letters are real outlines, and every square's gray is the share of it the outline covers, counted in _anti-aliasing.mjs.
import { clamp, hash, lerp, part, range, smooth, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cover, set } from "./_anti-aliasing.mjs";

const S = 28, WORD = [0, -18, 46, 21], ARC = set("arc", [0, 0], 1000), ALL = ARC.flat(), CX = Math.min(...ARC[2].flat().map((p) => p[0])), FULL = [0, 0, 1, 1], LEVELS = 15; // a reader's screen shows 16 shades, white to black
/** The same outline with three points more on every stretch, so that it stays round close up. Corners stay corners. */
const fine = (c) => c.flatMap((p, i) => {
  const at = (k) => c[(k + c.length) % c.length], way = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d, d]; };
  const q = at(i + 1), u = way(at(i - 1), p), v = way(p, q), w = way(q, at(i + 2)), L = v[2], lean = (a, b, own) => { if (a[0] * b[0] + a[1] * b[1] < 0.8) return own; const x = a[0] * a[2] + b[0] * b[2], y = a[1] * a[2] + b[1] * b[2], d = Math.hypot(x, y) || 1; return [x / d, y / d]; };
  const m = lean(u, v, v), n = lean(v, w, v); return [0, 0.25, 0.5, 0.75].map((t) => { const t2 = t * t, t3 = t2 * t; return [0, 1].map((k) => (2 * t3 - 3 * t2 + 1) * p[k] + (t3 - 2 * t2 + t) * L * m[k] + (3 * t2 - 2 * t3) * q[k] + (t3 - t2) * L * n[k]); });
});
const ROUND = ARC.map((l) => l.map(fine)), ALL_ROUND = ROUND.flat();
const SCREEN = [-30 * S, -40 * S, 134 * S, 132 * S], RIM = 230, ONE = [5, -15]; // ONE is the square to watch
/** Where the second reader lies, the one without grays: to the left, or above on a phone. */
const away = (tall) => (tall ? [0, -(SCREEN[3] + 2 * RIM + 330 + 420)] : [-(SCREEN[2] + 2 * RIM + 420), 0]);
const LINES = [["part of a curve,", 22], ["like the edge", 42], ["of a circle", 62]];
/** Squares of a word as [column, row, share]. Worked out once. */
const list = (a, [i0, j0, cols]) => { const out = []; a.forEach((c, k) => c > 0.02 && out.push([i0 + (k % cols), j0 + Math.floor(k / cols), Math.min(1, c)])); return out; };
let text; const small = () => (text ??= LINES.flatMap(([t, row]) => { const box = [0, row - 12, 96, 17]; return list(cover(set(t, [1.2 * S, row * S], 14 * S).flat(), S, box, [0, 0], 8), box); }));
// ---- for the squares on the edge: how far every point of the square is from the letter, so the black can spread out and keep its amount
const toEdge = (x, y, outlines) => { let best = 1e9; for (const c of outlines) for (let i = 0, k = c.length - 1; i < c.length; k = i++) { const a = c[k], b = c[i], ux = b[0] - a[0], uy = b[1] - a[1], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1)), d = (x - a[0] - ux * t) ** 2 + (y - a[1] - uy * t) ** 2; if (d < best) best = d; } return Math.sqrt(best); };
const within = (x, y, outlines) => { let w = 0; for (const c of outlines) for (let i = 0, k = c.length - 1; i < c.length; k = i++) { const a = c[k], b = c[i]; if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) w += b[1] > a[1] ? 1 : -1; } return w !== 0; };
let cells; const edges = () => (cells ??= list(cover(ALL, S, WORD), WORD).map(([i, j, c]) => {
  if (c > 0.996) return { i, j, c, solid: true };
  const x = i * S, y = j * S, which = x < 428 ? 0 : x < 800 ? 1 : 2, letter = ARC[which], out = []; let depth = 0;
  for (let m = 0; m < 9; m++) for (let n = 0; n < 9; n++) { const p = [x + (m / 8) * S, y + (n / 8) * S], d = toEdge(...p, letter); if (within(...p, letter)) { out.push(0); depth = Math.max(depth, d); } else out.push(d); }
  return { i, j, c, letter, round: ROUND[which], far: out.sort((a, b) => a - b), depth };
}));

/** Paint squares, one path for each shade. */
function tiles(g, look, squares, tone, [X, Y] = [0, 0]) {
  const [x0, y0, x1, y1] = g.env.view, by = new Map(), e = g.px * 0.3, c = g.ctx;
  for (const q of squares) { const x = X + q[0] * S, y = Y + q[1] * S; if (x > x1 || x + S < x0 || y > y1 || y + S < y0) continue; const k = Math.round(tone(q[2]) * LEVELS); if (k) (by.get(k) ?? by.set(k, []).get(k)).push(x, y); }
  for (const [k, p] of [...by].sort((a, b) => a[0] - b[0])) { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.rect(p[i] - e, p[i + 1] - e, S + 2 * e, S + 2 * e); g._paint({ fill: mix(look.paper, look.black, k / LEVELS) }); }
}
const hard = (c) => (c >= 0.5 ? 1 : 0), same = (c) => c;

export default {
  ask: "A screen is made of square dots. How can it show a letter with smooth curves?",
  opening: { stairs: 0, gray: 0, line: 0, mark: 0, ox: 0, oy: 0, bw: 0, tiny: 0, hush: 0 },
  frame: [20, -460, 520, 500], tall: [10, -470, 430, 500],
  title: { set: { gray: 1, line: 1, mark: 1 }, frame: [14, -450, 560, 480], tall: [16, -484, 416, 510], room: [0.505, 0.08, 1.12, 0.96], tallRoom: [0.02, 0.1, 0.98, 0.72], at: "bl", flood: "paper" },
  beats: [
    { say: "The edge of this letter is one smooth curve. The screen under it is a grid of squares, and each square can show only one shade at a time.", at: "l", flood: "paper", set: {}, frame: [14, -450, 440, 480], tall: [16, -490, 416, 510] },
    { say: "Turn every square black that is at least half covered, and leave the others white. The curve comes out as a staircase.", at: "tl", flood: "paper", set: { stairs: 1, line: 1, hush: 1 }, frame: [20, -455, 400, 200], tall: [20, -465, 320, 330], room: [0, 0.2, 1, 1] },
    { say: "Go back to the curve and look at one square. The letter covers about a quarter of it.", at: "tl", flood: "paper", set: { mark: 1, hush: 1 }, frame: [99, -449, 112, 70], tall: [112, -450, 80, 139], room: FULL, tallRoom: FULL },
    { say: "Let the black soak through the square, and it turns light gray.", size: "l", at: "tl", flood: "paper", set: { mark: 1, gray: 1, hush: 2 }, frame: [70, -486, 158, 99], tall: [98, -464, 104, 181], room: FULL, tallRoom: FULL },
    { say: "Every square along the edge gets its own gray this way. The more of it the letter covers, the darker it turns.", at: "tl", flood: "paper", set: { gray: 1, line: 1, hush: 1 }, frame: [0, -462, 1222, 500], tall: [CX - 30, -480, 440, 510] },
    { say: "Now slide the letter half a square to the right. The squares stay put. Down its left side they turn paler, and you see the edge pull back.", at: "l", flood: "paper", set: { gray: 1, line: 1, ox: 14 }, frame: [-128, -214, 310, 194], tall: [-14, -240, 200, 260], room: FULL },
    { say: "The first reader has only black and white. The second has grays. At this size your eye can't tell a light gray square from one that is a quarter black, so the curve looks smooth.", at: "bl", set: { gray: 1 }, frame: [-5750, -1400, 8930, 4560], room: [0, 0.075, 1, 0.735], tall: [-1110, -6300, 4300, 9500], tallRoom: [0, 0.075, 1, 0.76] },
  ],
  play: { say: "Nudge the letter by less than a square, and the squares along its edge change shade. Then take the grays away and try to move it smoothly.", at: "l", flood: "paper", set: { gray: 1, line: 1, ox: 9, oy: -6, tiny: 1 }, frame: [-30, -466, 520, 510], tall: [-10, -640, 470, 690] },
  handles: [{ keys: ["ox", "oy"], ranges: [[-42, 42], [-28, 28]], label: ["Letter, left and right", "Letter, up and down"], from: 8, keeps: true, value: (s) => { const q = (v, a, b) => (Math.abs(v) < 1.4 ? "" : `${(Math.abs(v) / S).toFixed(1)} of a square ${v > 0 ? a : b}`), m = [q(s.ox, "to the right", "to the left"), q(s.oy, "down", "up")].filter(Boolean); return m.length ? `The letter has moved ${m.join(" and ")}` : "The letter is where it started"; }, at: (s) => [272 + s.ox, -196 + s.oy], drag: (p) => ({ ox: p[0] - 272, oy: p[1] + 196 }) }],
  choices: true, buttons: [{ name: "two", label: "Black and white only", from: 8, lasts: 1, says: "Every square is black or white. The curves are staircases, and moving the letter makes whole squares flip", set: { bw: 1 } }, { name: "grays", label: "With grays", from: 8, lasts: 1, says: "The squares along the edge are gray again, and the letters on the small reader look smooth", set: { bw: 0 } }],
  thumb: 0, strip: [1, 2, 4, 7],
  draw(g, s, env) {
    const { look, view, px } = env, wide = view[0] < SCREEN[0] || view[1] < SCREEN[1] || view[2] > SCREEN[0] + SCREEN[2];
    g.flood(wide ? look.ground : look.paper);
    if (wide) { reader(g, look, SCREEN); const a = away(env.tall); g.with({ at: a }, () => reader(g, look, SCREEN)); tiles(g, look, list1(), hard, a); tiles(g, look, small(), hard, a); }
    if (view[3] > 10 * S) tiles(g, look, small(), same);
    // the squares of the screen, faint, only while they are big enough to see
    const show = clamp((S / px - 9) / 14); if (show > 0) {
      const a = Math.max(SCREEN[0], view[0]), b = Math.min(SCREEN[0] + SCREEN[2], view[2]), c = Math.max(SCREEN[1], view[1]), d = Math.min(SCREEN[1] + SCREEN[3], view[3]), i0 = Math.ceil(a / S), j0 = Math.ceil(c / S);
      g.line([...range(Math.max(0, Math.floor(b / S) - i0 + 1), (i) => [[(i0 + i) * S, c], [(i0 + i) * S, d]]), ...range(Math.max(0, Math.floor(d / S) - j0 + 1), (j) => [[a, (j0 + j) * S], [b, (j0 + j) * S]])], { stroke: look.black, width: 1, alpha: (0.13 + 0.16 * clamp((S / px - 60) / 200)) * show, cap: "butt" });
    }
    if (s.hush > 0.01) { const h = (view[3] - view[1]) * (0.2 + 0.11 * s.hush); g.rect(view[0], view[1], view[2] - view[0], h, { fill: g.linear([0, view[1]], [0, view[1] + h], [[0, look.paper], [0.72, look.paper], [1, alpha(look.paper, 0)]]), alpha: clamp(s.hush) }); } // clear paper under words at the top
    // the letters: whole, turning into squares, or squares
    const melt = Math.max(s.stairs, s.gray), fresh = s.ox || s.oy ? list(cover(ALL, S, WORD, [s.ox, s.oy]), WORD) : list1();
    if (melt < 0.002) g.poly(ALL_ROUND, { fill: look.black });
    else if (melt > 0.998) { const tone = s.stairs > s.gray ? hard : (c) => lerp(c, hard(c), s.bw); tiles(g, look, fresh, tone); if (s.tiny > 0.7) copy(g, look, fresh, tone, smooth(part(s.tiny, 0.7, 1)), env.tall); }
    else spread(g, look, melt, s.stairs > s.gray);
    // the squares again on top of the black, as thin pale joints
    if (show > 0 && melt > 0.5) g.with({ alpha: show * (melt - 0.5) * 2 }, () => { const m = []; for (const [i, j, c] of fresh) if (c > 0.6) m.push([[i * S, (j + 1) * S], [i * S, j * S], [(i + 1) * S, j * S]]); if (m.length) g.line(m, { stroke: look.paper, width: 0.8, alpha: 0.2, cap: "butt" }); });
    if (s.line > 0.01) g.with({ at: [s.ox, s.oy] }, () => ALL_ROUND.forEach((c) => { const ring = [...c, c[0]]; g.line(s.line > 0.995 ? ring : upto(ring, smooth(s.line)), { stroke: look.cyan, width: 2 }); }));
    if (s.mark > 0.01) { const [x, y] = [ONE[0] * S, ONE[1] * S], o = 0.75, dx = (view[2] + 8 - x) * smooth(clamp((1 - s.mark) / 0.62)); g.rect(x - o + dx, y - o, S + 2 * o, S + 2 * o, { stroke: look.red, thick: 1.5 }); } // a red frame that slides in along the row from outside the page
  },
  notes: {
    answer: "It uses gray. Where the letter's edge crosses a square dot, called a pixel, the pixel takes a shade that matches how much of it the letter covers. A quarter covered means a quarter black. The pixels are too small to see one by one, so the eye reads the grays as a smooth edge. This is called anti-aliasing.",
    meet: [
      ["This page", "The letters you are reading have soft edges, in shades between the color of the ink and the color of the page. Take a screenshot, enlarge it a lot, and you can count them."],
      ["Electronic paper", "Many e-readers can show 16 shades from white to black. The big letters drawn on this page use the same 16."],
      ["Video games", "Fences, wires and roof edges crawl and flicker when each pixel is all or nothing. Most games have a setting that smooths them."],
      ["Pixel art", "Artists who draw games in the old style turn it off. They want every square to stay sharp."],
    ],
    number: ["16", "Shades on a typical e-reader, from white to black. That is enough to make small letters look smooth."],
    wrong: ["Gray edges make letters blurry, so sharp black and white is easier to read.", "Tests found that people read about as fast either way. What the grays save is the shape. Without them, thin strokes break up and round letters turn lumpy."],
    about: { name: "Spatial anti-aliasing", wiki: "https://en.wikipedia.org/wiki/Spatial_anti-aliasing" }, see: ["design/vector-and-pixel", "design/halftone", "typography/x-height", "optics/cone-cells"],
  },
};
let first; const list1 = () => (first ??= list(cover(ALL, S, WORD), WORD));
/** Letters on their way to squares. For grays the black spreads out and pales, so the amount in a square stays the same. For stairs it fills the square or draws back out of it. */
function spread(g, look, melt, stairs) {
  const [x0, y0, x1, y1] = g.env.view, e = g.px * 0.3, near = g.px < 0.4;
  for (const q of edges()) {
    const x = q.i * S, y = q.j * S; if (x > x1 || x + S < x0 || y > y1 || y + S < y0) continue;
    if (q.solid) { g.rect(x - e, y - e, S + 2 * e, S + 2 * e, { fill: look.black }); continue; }
    const t = 0.5 * clamp((q.i + q.j + 16) / 32) + 0.1 * hash(q.i, q.j + 40), u = smooth(part(melt, t, t + 0.4)), box = [[x, y], [x + S, y], [x + S, y + S], [x, y + S]];
    if (u >= 1) { const k = stairs ? hard(q.c) : Math.round(q.c * LEVELS) / LEVELS; if (k) g.rect(x - e, y - e, S + 2 * e, S + 2 * e, { fill: mix(look.paper, look.black, k) }); continue; }
    g.with({ clip: box }, () => {
      const grow = !stairs || q.c >= 0.5, d = u * (grow ? q.far[80] : q.depth) * 1.06, area = q.far.filter((f) => f <= d).length / 81, fill = stairs ? look.black : mix(look.paper, look.black, clamp(q.c / Math.max(area, q.c))), letter = near ? q.round : q.letter;
      g.poly(letter, { fill }); if (d > 0.05) letter.forEach((c) => g.poly(c, { stroke: grow ? fill : look.paper, thick: 2 * d, join: "round" }));
    });
  }
}
/** The same squares, much smaller, on a small reader that slides in from the left. */
function copy(g, look, squares, tone, a, tall) {
  const k = 0.1, [x, y] = tall ? [28, -536] : [-361, -340];
  g.with({ at: [x - 900 * (1 - a), y], scale: k }, () => { const c = g.ctx; reader(g, look, [-10 * S, -29 * S, 64 * S, 40 * S], 0.42); for (const [i, j, v] of squares) { const t = Math.round(tone(v) * LEVELS) / LEVELS; if (t) { c.beginPath(); c.rect(i * S - 4, j * S - 4, S + 8, S + 8); g._paint({ fill: mix(look.paper, look.black, t) }); } } });
}
/** An electronic reader, lying on the page. */
function reader(g, look, [x, y, w, h], q = 1) {
  const R = RIM * q, b = [x - R, y - R, w + 2 * R, h + 2 * R + 330 * q], [bx, by, bw, bh] = b;
  for (let i = 9; i > 0; i--) { const k = (230 * q * i) / 9; g.rect(bx + k * 0.42, by + k * 0.9, bw, bh, { fill: look.shadow, alpha: 0.04, r: 190 * q }); }
  g.rect(...b, { fill: g.linear([bx, by], [bx + bw * 0.5, by + bh], [[0, shade(look.enamel, 0.2)], [0.35, look.enamel], [1, shade(look.enamel, -0.28)]]), stroke: look.edge, width: 1.4, r: 190 * q });
  g.rect(bx + 34 * q, by + 34 * q, bw - 68 * q, bh - 68 * q, { stroke: shade(look.enamel, 0.36), width: 1, alpha: 0.6, r: 160 * q });
  g.rect(x - 26, y - 26, w + 52, h + 52, { fill: shade(look.enamel, -0.5), r: 20 }).rect(x, y, w, h, { fill: look.paper, stroke: look.edge, width: 1 });
  g.poly([[x, y], [x + w, y], [x + w, y + 34], [x + 34, y + 34], [x + 34, y + h], [x, y + h]], { fill: look.shadow, alpha: 0.16 });
  const c = [x + w / 2, y + h + R / 2 + 165 * q]; g.circle(c, 120 * q, { fill: shade(look.enamel, -0.18), stroke: look.edge, width: 1 }).arc(c, 104 * q, 3.5, 5.2, { stroke: shade(look.enamel, 0.5), width: 1.2, alpha: 0.7 });
}
