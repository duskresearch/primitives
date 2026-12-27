// One pen with a flat edge 96 units wide. Every mark on this page is that edge, carried along a path without turning it.
// So the width of a stroke is the edge times the sine of the angle between the edge and the way the pen moves.
import { clamp, lerp, range, smooth } from "../../engine/math.mjs";
import { pen, pencil, print, setLine, ribs } from "./parts.mjs";

const W = 96, RX = 178, RY = 192, NIB = 9, rad = Math.PI / 180;
/** The middle of the pen's edge on its way around the o. */
const ring = (t) => [RX * Math.cos(t), -RY * Math.sin(t)];
/** Where the path runs along the edge itself: the upper of the two thin places. */
const thin = (a) => Math.PI - Math.atan2(RY * Math.cos(a * rad), RX * Math.sin(a * rad));
const half = (a, side, u) => range(Math.max(2, Math.ceil(64 * u) + 1), (i, n) => ring(thin(a) + side * Math.PI * u * (i / (Math.max(2, Math.ceil(64 * u) + 1) - 1))));
/** Which way the pen's handle points from its edge. */
const back = (a) => [Math.sin(a * rad), Math.cos(a * rad)];

// ---- the first two strokes, and the star of twelve
const FIRST = [-1200, 0], DOWN = [[-60, -250], [-60, 190]], UP = [[-60, 190], [-60 + 470 * Math.cos(30 * rad), 190 - 470 * Math.sin(30 * rad)]];
const STAR = [-1300, 775], LOWER = 200 /* a phone sees more above and below, so the star stands farther down */, IN = 74, OUT = 372, WAYS = [270, 240, 210, 180, 150, 120, 90, 60, 30, 0, 330, 300];
const spoke = (d, u = 1) => { const c = Math.cos(d * rad), n = -Math.sin(d * rad); return [[STAR[0] + IN * c, STAR[1] + IN * n], [STAR[0] + lerp(IN, OUT, u) * c, STAR[1] + lerp(IN, OUT, u) * n]]; };
const PART = 0.72; // each spoke takes this share of its turn, and the rest carries the pen to the next
const pt = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** Where the pen is on the o. */
const onRing = (s) => {
  const u = s.turn, a = s.angle, two = smooth((u - 0.46) / 0.08);
  const ringAt = u < 0.46 ? ring(thin(a) + Math.PI * (u / 0.46)) : u < 0.54 ? pt(ring(thin(a) + Math.PI), ring(thin(a)), two) : ring(thin(a) - Math.PI * ((u - 0.54) / 0.46));
  return ringAt;
};
/** One pen goes from place to place: the o (0), the first strokes (1), the star (2) and the o again (3). It arrives, and only then draws. */
const story = (s, tall) => {
  const f = s.where - Math.floor(s.where), late = (v, from) => (f === 0 ? v : v * clamp((f - from) / (1 - from)));
  const pull = s.where < 1 ? late(s.pull, 0.8) : s.pull, star = s.where < 2 ? (s.where > 1 ? late(s.star, 0.78) : 0) : s.star, turn = s.where > 2 && s.where < 3 ? late(s.turn, 0.8) : s.turn;
  const spots = [onRing({ ...s, turn }), firstAt(pull), starAt(star, tall), onRing({ ...s, turn })], k = Math.floor(s.where), go = smooth(clamp(f / [0.8, 0.78, 0.8, 1][k]));
  return { pull, star, turn, tip: f ? pt(spots[k], spots[k + 1], go) : spots[k] };
};
const grip = (s) => { const [x, y] = onRing(s), b = back(s.angle); return [x + b[0] * W * 2.45, y + b[1] * W * 2.45]; };

export default {
  ask: "Why are some parts of a letter thick and others thin?",
  opening: { angle: 30, where: 0, pull: 0, star: 0, turn: 0, marks: 1, lean: 0, word: 0, off: 0 },
  frame: [-300, -280, 800, 560], tall: [-290, -300, 590, 760],
  title: { set: { turn: 0.85 }, frame: [-245, -250, 640, 500], tall: [-262, -290, 540, 760], room: [0.4, 0.09, 1, 0.75] },
  beats: [
    { say: "This pen ends in a flat edge, shown in red. Pull it down the paper and it leaves a stroke nearly as wide as the edge.", at: "l", set: { where: 1, turn: 0.85, pull: 1 }, frame: [FIRST[0] - 210, -340, 460, 610], tall: [FIRST[0] - 210, -330, 440, 690] },
    { say: "Without turning it, slide it up along its own edge. It leaves a thin line. Each red mark is a place the edge has been.", at: "l", set: { where: 1, turn: 0.85, pull: 2 }, frame: [FIRST[0] - 150, -350, 700, 640], tall: [FIRST[0] - 170, -340, 620, 700] },
    { say: "With this pen, only the direction makes a stroke thick or thin.", size: "l", at: "r", set: { where: 2, pull: 2, star: 1 }, frame: [STAR[0] - 430, STAR[1] - 430, 870, 880], tall: [STAR[0] - 410, STAR[1] + LOWER - 430, 830, 1200], room: [0.02, 0.08, 0.64, 1] },
    { say: "An o goes through every direction, so it swells and thins on its own. The pen makes it in two pulls, each from one thin place to the other.", at: "l", set: { where: 3, pull: 2, star: 1, turn: 0.46 }, frame: [-330, -270, 700, 590], tall: [-290, -300, 590, 760] },
    { say: "At the thin place the pen moves along its own edge, so the red marks lie end to end. The edge is held at a slope, which puts that place a little to one side of the top.", at: "l", set: { where: 3, pull: 2, star: 1, turn: 1, lean: 1, off: 1 }, frame: [-262, -262, 330, 250], tall: [-250, -290, 290, 370], room: [0.3, 0, 1, 1] },
    { say: "The first printers in Europe copied letters made with a pen like this. The o is from the pen. The n is from metal type that no pen ever touched, and it kept the thick and thin.", at: "bl", set: { where: 3, pull: 2, star: 1, turn: 1, marks: 0, word: 1, off: 1 }, frame: [-260, -235, 1060, 465], tall: [-270, -250, 540, 1010], room: [0.03, 0.09, 0.97, 0.79] },
  ],
  play: { say: "Turn the pen by its brass collar until the blue line lies flat. Old Wild West posters have letters like that.", at: "l", set: { where: 3, pull: 2, star: 1, turn: 1, angle: 12, lean: 1, marks: 1, word: 0, off: 0 }, frame: [-250, -300, 740, 790], tall: [-235, -330, 700, 830] },
  handles: [{ key: "angle", min: 0, max: 90, label: "Angle of the pen's edge, in degrees", value: (s) => `The edge is turned ${Math.round(s.angle)} degrees. The thin places are ${s.angle < 8 ? "at the very top and bottom" : s.angle < 38 ? "a little off the top and bottom" : s.angle < 80 ? "well around toward the sides" : "at the sides, and the top and bottom are thick"}`, from: 7, at: grip }],
  thumb: 0, strip: [2, 3, 5, 7],
  draw(g, s, env) {
    const { look, view } = env, sees = (x0, y0, x1, y1) => x1 > view[0] && x0 < view[2] && y1 > view[1] && y0 < view[3], now = story(s, env.tall), low = env.tall ? LOWER : 0;
    if (now.pull > 0 && s.where < 3 && sees(FIRST[0] - 200, -400, FIRST[0] + 500, 300)) first(g, look, now.pull);
    if (now.star > 0 && s.where < 3 && sees(STAR[0] - 450, STAR[1] + low - 450, STAR[0] + 450, STAR[1] + low + 450)) g.with({ at: [0, low] }, () => star(g, look, now.star));
    // the o: down the left side, then back to the start and down the right side
    const a = s.angle, L = clamp(now.turn / 0.46), R = clamp((now.turn - 0.54) / 0.46);
    for (const [side, u] of [[1, L], [-1, R]]) if (u > 0) stroke(g, look, half(a, side, u), a, s.marks);
    if (s.word > 0) word(g, look, s.word, env.tall);
    if (s.lean > 0.01) { const p = ring(thin(a)), k = 1.7; pencil(g, look, [-p[0] * k, -p[1] * k], pt([-p[0] * k, -p[1] * k], [p[0] * k, p[1] * k], s.lean), { width: 2.4 }); }
    const [x, y] = now.tip, b = back(a), go = s.off ** 1.6 * 1500;
    if (s.off < 0.999) pen(g, look, [x + b[0] * go, y + b[1] * go], { width: W + NIB, angle: a, long: 1500 });
  },
  notes: {
    answer: "Most book letters got their thick and thin parts from a pen with a flat edge. Pulled across its edge, the pen leaves a wide stroke. Moved along its edge, it leaves a thin one. The writer holds it at about one angle and need not press harder. Europe's first type copied that writing. Many fonts still have this stroke contrast.",
    meet: [
      ["A highlighter", "Most have a slanted flat tip. Draw a circle without turning your hand and it comes out thick on two sides and thin on the other two."],
      ["Fashion magazines", "The title of Vogue has heavy uprights and hairlines, with the thin places at the very top and bottom. That look comes from a later pen, with a pointed tip that opens when the writer presses."],
      ["Wild West posters", "Letters with thick tops and bottoms and thin sides came from a London type foundry around 1821. Turn the pen on this page as far as it goes to see why they look back to front."],
      ["An old book", "Look for the thinnest parts of an o. In fonts modeled on the 1500s, such as the one in the titles here, they sit a little off the top and bottom."],
    ],
    number: ["30°", "About how far the edge of the pen is turned from the line of writing in the round hands that calligraphers learn first."],
    wrong: ["The writer pressed harder to make the thick strokes.", "This pen makes them by direction alone. Pressing works with a different pen, a pointed one whose tip opens."],
    about: { name: "Stress (font)", wiki: "https://en.wikipedia.org/wiki/Stress_(font)" }, see: ["typography/serif", "typography/x-height", "objects/ballpoint-pen"],
  },
};

/** What the edge leaves along a path: ink, a sheen where it is still wet, and one red line for each place the edge has been. */
function stroke(g, look, path, angle, marks, every = W * 0.145) {
  if (path.length < 2 || Math.hypot(path.at(-1)[0] - path[0][0], path.at(-1)[1] - path[0][1]) < 0.5) return;
  const r = ribs(path, W, angle, every);
  g.poly(r.body, { fill: look.ink, stroke: look.ink, thick: NIB, join: "round" });
  if (marks > 0.01) g.line(r.marks, { stroke: look.vermilion, width: 1.6, alpha: marks, cap: "butt" });
}
/** Straight down, then up along the edge. */
function first(g, look, k) {
  const at = ([x, y]) => [x + FIRST[0], y + FIRST[1]], a = clamp(k), b = clamp(k - 1), down = pt(DOWN[0], DOWN[1], a), up = pt(UP[0], UP[1], b);
  stroke(g, look, [DOWN[0], down].map(at), 30, 1); if (b > 0) stroke(g, look, [UP[0], up].map(at), 30, 1);
}
/** Twelve strokes out from the middle, one after another. */
const turnOf = (k) => { const n = Math.min(WAYS.length - 1, Math.floor(k * WAYS.length)), t = clamp(k * WAYS.length - n), last = n === WAYS.length - 1; return { n, u: clamp(t / (last ? 1 : PART)), hop: last ? 0 : smooth((t - PART) / (1 - PART)) }; };
function star(g, look, k) { const { n, u } = turnOf(k); for (let i = 0; i <= n; i++) stroke(g, look, spoke(WAYS[i], i < n ? 1 : u), 30, 1, W * 0.2); }
function starAt(k, tall) { const { n, u, hop } = turnOf(k), end = spoke(WAYS[n], u)[1], p = hop ? pt(end, spoke(WAYS[n + 1])[0], hop) : end; return [p[0], p[1] + (tall ? LOWER : 0)]; }
function firstAt(k) { const p = k > 1 ? pt(UP[0], UP[1], clamp(k - 1)) : pt(DOWN[0], DOWN[1], clamp(k)); return [p[0] + FIRST[0], p[1] + FIRST[1]]; }
/** The n, printed from type at the size that matches the o. It comes in from the right. A phone sets it under the o. */
function word(g, look, k, tall) {
  const q = setLine("on", { size: 1000 }).glyphs[1], u = smooth(k); print(g, look, "n", [(tall ? -268 : -249 + q.x) + 1500 * (1 - u), tall ? 730 : 212], 1000, { fill: look.ink });
}
