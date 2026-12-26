// "boxy hut" printed at one size, 400 units, with its x-height line free to move from 0.24 to 0.66 of that size.
// The tall letters and the tails never move. Two metal blocks stand above the print, two set pages lie to its right.
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, phase } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { METRICS, bracket, glyph, ink, outline, pencil, print, setLine, sheet, sort } from "./parts.mjs";

const S = 400, LOW = 0.4, HIGH = 0.53, PEAK = 0.655, ASC = METRICS.garamond.asc, DESC = METRICS.garamond.desc, lead = (tall) => (tall ? 760 : 480);
const METAL = [485, -750], METAL_TALL = [485, -980], PAGES = [2080, -260], FAR = 2050, SIDE = 1200;
/** Where every letter of the two words stands. On a phone the second word stands well to the side, for a screen of its own. */
const words = (xh, tall) => {
  const a = setLine("boxy", { size: S, xh }), b = setLine("hut", { size: S, xh }), gap = glyph(" ").adv * S * 1.15;
  return { boxy: a.glyphs, hut: b.glyphs.map((q) => ({ ...q, x: q.x + (tall ? SIDE : a.w + gap) })), end: tall ? a.w : a.w + gap + b.w };
};

// ---- the two set pages: one text, one size, two x-heights
const T = 64, WIDE = 800, STEP = 84, PAD = 84, TEXT = "A boxy hut stands on the hill above the town. From far away the sign on its roof still looks large, because most of every word sits between two lines. The tall letters rise above them, the tails hang below, and the eye uses both to tell one word from the next.";
const wrap = (xh) => { const out = []; let line = ""; for (const w of TEXT.split(" ")) { const next = line ? line + " " + w : w; if (setLine(next, { size: T, xh }).w > WIDE) { out.push(line); line = w; } else line = next; } return [...out, line].map((t) => setLine(t, { size: T, xh })); };
const SET = [LOW, HIGH].map((xh) => ({ xh, lines: wrap(xh) })), ROWS = SET[1].lines.length, HIGHT = PAD * 2 + STEP * (ROWS - 1) + 20;
const pageAt = (i, tall) => [PAGES[0] + (tall ? 0 : i * (WIDE + PAD * 2 + 60)), PAGES[1] + (tall ? i * (HIGHT + 60) : 0)];
const SMALL = [["The size of these", "letters never changes."], ["Only the line along", "their tops can move."]];
const reds = (look, line) => Object.fromEntries([...line.text].flatMap((c, i) => (c === "x" ? [[i, look.vermilion]] : [])));

const grip = (s, env) => { const W = words(s.xh, env?.tall); return [W.end + (env?.tall ? 34 : 60), -s.xh * S]; };

export default {
  ask: "Two words are printed at the same size. Why does one of them look a third bigger?",
  opening: { xh: LOW, lines: 1, tip: 0, twin: 0, two: 1, cap: 0, out: 0, away: 0, body: 0, band: 0, small: 0 },
  frame: [-10, -296, 1776, 416], tall: [-20, -312, 935, 1190],
  title: { set: { twin: 1, two: 0 }, at: "bl", room: [0.025, 0.1, 0.975, 0.68] },
  beats: [
    { say: "Two pencil lines hold the letter x, one under its feet and one along its top. The gap between them is the x-height.", at: "tl", set: {}, frame: [250, -196, 470, 226], tall: [345, -250, 290, 400], room: [0, 0.2, 1, 1] },
    { say: "Type is sold by the size of its metal block, measured from front to back. These two blocks are the same size, but one x is a third taller.", at: "l", set: { tip: 1 }, frame: [METAL[0] - 330, METAL[1] - 455, 720, 730], room: [0.4, 0.09, 1, 0.99], tall: [METAL_TALL[0] - 310, METAL_TALL[1] - 440, 640, 760] },
    { say: "Printed, the second looks bigger. Its tall letters and tails reach no farther. Only the gap between the blue lines grew.", at: "tl", set: { body: 1 }, frame: [-20, -300, 1700, 900], tall: [-20, -320, 935, 1200], room: [0.02, 0.23, 0.98, 0.98] },
    { say: "Push the line up too far, and hut turns into nut.", size: "l", at: "bl", set: { cap: 1, two: 0, body: 1 }, frame: [1052, -310, 870, 330], tall: [1162, -320, 840, 1200], room: [0, 0.08, 1, 0.72] },
    { say: "The gap matters because most of a page lives in it. About six letters in every ten never leave it, and all the others pass through it.", at: "l", room: [0.4, 0, 1, 1], set: { band: 1, cap: 1, two: 0, out: 1, lines: 0 }, frame: [PAGES[0], PAGES[1] - 20, 560, 440], tall: [PAGES[0] + 95, PAGES[1] + 40, 420, 460] },
    { say: "One text, set twice at one size. The second looks larger because most letters are small ones, and there they stand taller.", at: "bl", set: { cap: 1, two: 0, out: 1, lines: 0 }, frame: [PAGES[0] - 10, PAGES[1] - 10, (WIDE + PAD * 2) * 2 + 80, HIGHT + 20], room: [0.03, 0.09, 0.97, 0.785], tall: [PAGES[0] - 30, PAGES[1] - 30, WIDE + PAD * 2 + 60, HIGHT * 2 + 130] },
  ],
  play: { say: "Drag the blue line. Make the words look as large as you can while hut still reads as hut.", at: "bl", set: { xh: 0.45, cap: 0, out: 0, away: 1, lines: 1, body: 1, small: 1 }, frame: [-40, -330, 2010, 880], tall: [-40, -330, 1140, 1760], room: [0.02, 0.1, 0.99, 0.84] },
  handles: [{ key: "xh", min: 0.24, max: 0.66, label: "X-height, as a share of the type size", value: (s) => `The small letters are ${Math.round(s.xh * 100)} percent of the type size. ${s.xh < 0.33 ? "The words look small" : s.xh < 0.5 ? "The words look middling" : s.xh < 0.61 ? "The words look large" : "The tall letters are lost, and hut reads as nut"}`, from: 7, at: grip }],
  thumb: 1, strip: [1, 2, 3, 6],
  draw(g, s, env) {
    const { look, view, tall } = env, sees = (x0, y0, x1, y1) => x1 > view[0] && x0 < view[2] && y1 > view[1] && y0 < view[3];
    if (sees(-700, -500, 2600, 1700)) words2(g, look, s, tall);
    const [mx, my] = tall ? METAL_TALL : METAL, M = [mx, my - 160 * (1 - s.tip)]; if (sees(M[0] - 700, M[1] - 900, M[0] + 900, M[1] + 700)) blocks(g, look, s, M);
    SET.forEach((p, i) => { const [x, y] = pageAt(i, tall); if (sees(x - 60, y - 60, x + WIDE + PAD * 2 + 60, y + HIGHT + 60)) page(g, look, p, x, y, s, i); });
  },
  notes: {
    answer: "The size of type is the size of its metal block, measured from front to back. It says nothing about how tall the small letters are. That height is the x-height. Most letters on a page are small ones, so a font with a taller x-height looks bigger at the same size.",
    meet: [
      ["The font menu", "Change a page from Garamond to Verdana and leave the size at 12. The text grows and runs onto more lines, though the number in the menu stays put."],
      ["Early screens", "Verdana was drawn for Microsoft in 1996, when screens were coarse. Its x is more than half the type size, which gives each small letter more dots to be made of."],
      ["Web pages", "Browsers have a unit named ex. One ex is the x-height of whatever font is in use."],
      ["This website", "The titles are in a font with a low x-height and the small text is in one with a high x-height, so that it stays easy to read when it is small."],
    ],
    number: ["33%", "How much taller the small letters of this site's plain font are than those of its title font, at the same size."],
    wrong: ["Two fonts at 12 points are equally big.", "12 points measures the metal block from front to back, or on a screen the invisible box around the letters. The letters inside can differ by a third or more."],
    about: { name: "X-height", wiki: "https://en.wikipedia.org/wiki/X-height" }, see: ["typography/leading", "perception/ebbinghaus-illusion"],
  },
};

/** The words and the lines that hold them. The second row has taller small letters. On the title the same word stands twice on one line. */
function words2(g, look, s, tall) {
  const low = tall ? s.xh : lerp(s.xh, PEAK, s.cap), high = tall ? lerp(lerp(HIGH, PEAK, s.cap), s.xh, s.away) : HIGH, A = words(low, tall), B = words(high, tall), y = lead(tall);
  const put = (list, dx, xh) => list.forEach((q) => print(g, look, q.ch, [q.x + dx, 0], S, { xh, fill: q.ch === "x" ? look.vermilion : look.ink }));
  const rails = (xh, x0, x1) => { // drawn from left to right, and back
    const end = lerp(x0, x1, s.lines); if (end - x0 < 1) return; for (const v of [0, -xh * S]) pencil(g, look, [x0, v], [end, v], { width: 1.9 });
    const far = lerp(x0, x1, Math.min(s.body, s.lines)); if (far - x0 > 1) for (const v of [-ASC - 0.006, DESC]) if (v < 0 || tall || s.cap < 1) pencil(g, look, [x0, v * S], [v < 0 || tall ? far : lerp(far, x0, s.cap), v * S], { width: 1, alpha: 0.75, dash: [7, 6] });
  };
  const gone = -330 * s.out; // both rows step aside while the two pages are on
  g.with({ at: [gone, 0] }, () => { rails(low, -700, FAR); put(A.boxy, 0, low); put(A.hut, tall ? 0 : 2600 * s.twin, low); });
  if (!tall && s.twin > 0.001) g.with({ at: [A.hut[0].x + 2600 * (1 - s.twin), 0] }, () => { pencil(g, look, [-52, -HIGH * S], [1100, -HIGH * S], { width: 1.9 }); put(B.boxy, 0, HIGH); });
  g.with({ at: [gone + (tall ? -SIDE * s.away : -2900 * (1 - s.two)), y] }, () => { rails(high, -700, FAR + (tall ? SIDE : 0)); put([...B.boxy, ...B.hut], 0, high); });
  // the same letters at a size for reading, coming in from the left on the last screen
  if (s.small > 0.001) (tall ? SMALL.flat() : SMALL.map((t) => t.join(" "))).forEach((t, n) => ink(g, look, setLine(t, { size: 92, xh: s.xh }), [4 - (2100 + 300 * n) * (1 - s.small), (tall ? y + 255 : 325) + n * (tall ? 128 : 140)]));
}

/** Two blocks of type of one size. Seen from straight above until tip turns them. */
function blocks(g, look, s, M) {
  const t = s.tip, w = space(g, { yaw: lerp(0, -27, t), pitch: lerp(90, 47, t), at: M }), H = 0.92 * S, Z = H - 0.085 * S, X = [-160, 165];
  X.forEach((x, i) => sort(w, look, { ch: "x", size: S, mid: [x, 0, H / 2], xh: i ? HIGH : LOW, face: look.vermilion }));
  w.done();
  const a = phase(t, 0.45, 0.95); if (a < 0.01) return;
  for (const y of [-S / 2, S / 2]) for (const [x0, x1] of [[-330, X[0] - 92], [X[0] + 92, X[1] - 98], [X[1] + 98, 400]]) { const p = w.p([x0, y, Z]), q = w.p([lerp(x0, x1, a), y, Z]); pencil(g, look, p, q, { width: 2.2, alpha: clamp(a * 4) }); }
  bracket(g, look, w.p([-290, -S / 2, Z]), w.p([-290, lerp(-S / 2, S / 2, a), Z]), { alpha: a, tick: 8, width: 2.4 });
}

/** One set page. band leaves only what lies between the two lines in black. */
function page(g, look, { xh, lines }, x, y, s, i) {
  sheet(g, look, x, y, WIDE + PAD * 2, HIGHT, { lift: 0.2 });
  const at = (n) => [x + PAD, y + PAD + 30 + n * STEP], b = i ? 0 : s.band, pale = mix(look.ink, look.paper, 0.8 * b), out = (r) => (b > 0 ? Object.fromEntries(Object.keys(r).map((k) => [k, mix(look.vermilion, look.paper, 0.72 * b)])) : r);
  lines.forEach((l, n) => ink(g, look, l, at(n), { fill: pale, hot: out(reds(look, l)) }));
  if (b < 0.01) return;
  lines.forEach((l, n) => { const [px, py] = at(n), top = py - xh * T, h = xh * T;
    g.with({ clip: [[px - 20, top - 1.2], [px + WIDE + 20, top - 1.2], [px + WIDE + 20, py + 1.2], [px - 20, py + 1.2]] }, () => ink(g, look, l, [px, py], { hot: reds(look, l) }));
    const reach = clamp(b * 1.5 - n * 0.06); for (const v of [top, top + h]) pencil(g, look, [x + 30, v], [lerp(x + 30, x + WIDE + PAD * 2 - 30, reach), v], { width: 1.4, alpha: 0.9 * clamp(b * 6) });
  });
}
