// Swallows cross the moon, all cut from one flat gray. Tones run from 0 (night) to 1 (moon), and every bird is exactly 0.5.
// Then the picture is cut along one line. The cut edge shines on a row of spots at the back of the eye, and what they send on is painted on
// the half below. One spot stands for several layers of cells. The moon slides, the birds fly off, and the cut opens and shuts like a lid.
import { TAU, add, clamp, cubic, hash, lerp, mod, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

const GRAY = 0.5, tone = (look, t) => mix(mix(look.ground, look.shadow, 0.25), shade(look.bone, 0.42), clamp(t));

// ---- A swallow seen from below, flying left. One side is drawn and the other mirrors it. span: 1 is wings wide open, 0.6 is halfway through a beat.
const SIDE = [
  [[-75, 0], [-67, 2.6]], cubic([-67, 2.6], [-63, 11], [-51, 14], [-41, 14], 12), cubic([-41, 14], [-35, 14], [-31, 15.5], [-28, 19], 8), cubic([-28, 19], [-42, 36], [-48, 56], [-35, 78], 22), cubic([-35, 78], [-16, 114], [34, 160], [94, 190], 24),
  cubic([94, 190], [56, 154], [30, 118], [21, 86], 22), cubic([21, 86], [14, 58], [14, 26], [48, 14], 24), cubic([48, 14], [62, 9], [74, 9], [88, 14], 8), cubic([88, 14], [112, 23], [142, 34], [176, 40], 12), cubic([176, 40], [140, 27], [112, 12], [92, 0], 14),
].flat();
const half = (up, span) => SIDE.map(([x, y]) => [x + Math.max(0, y - 18) * (1 - span) * 0.35, up * (y <= 18 || x > 45 && y < 45 ? y : 18 + (y - 18) * span)]);
const swallow = (span = 1) => [...half(-1, span), ...half(1, span).reverse()];
const put = (l, at, size, rot = 0) => { const c = Math.cos(rot) * size, s = Math.sin(rot) * size; return l.map(([x, y]) => [at[0] + x * c - y * s, at[1] + x * s + y * c]); };

// ---- The picture. The two birds on the line y = 0 are the ones that get cut.
const R = 215, SIZE = 0.98, NIGHT = -290, MOON = 150, ENDS = [-75 * SIZE, 92 * SIZE];
const FLOCK = [[-56, -140, 0.62, 0.3], [322, -204, 0.44, -0.12], [300, 176, 0.66, 0.2], [-112, 96, 0.4, 0.12], [-190, -226, 0.4, 0.16], [462, -84, 0.52, 0.1], [62, 262, 0.46, 0.26], [-452, -176, 0.5, 0.05], [508, 296, 0.44, 0.2], [30, -300, 0.4, 0.2], [236, -336, 0.5, 0.1], [-486, 82, 0.34, 0.2], [322, 356, 0.52, 0.15], [176, 372, 0.4, 0.05]];
const beat = (t, i) => { const c = mod(t * 0.16 + hash(i, 3), 1); return c > 0.45 ? 1 : lerp(1, 0.62, Math.sin((c / 0.45) * 3 * Math.PI) ** 2 * Math.sin((c / 0.45) * Math.PI)); }; // three quick wingbeats, then a glide
function moon(g, look, x, paint) {
  g.circle([x, 0], R, { fill: paint });
  g.with({ clip: range(90, (i) => [x + R * Math.cos((i / 90) * TAU), R * Math.sin((i / 90) * TAU)]) }, () => { for (const [u, v, r] of [[-96, -92, 92], [-14, -132, 70], [66, -76, 66], [-122, 26, 78], [-62, 104, 62], [100, 18, 56], [36, 150, 44], [150, -40, 50]]) g.circle([x + u, v], r, { fill: g.radial([x + u, v], r, [[0, alpha(look.iron, 0.13)], [0.55, alpha(look.iron, 0.09)], [1, alpha(look.iron, 0)]]) }); });
}

// ---- The row of cells. Numbers are light: how much a cell gets, and how much it sends on.
const STEP = 50, COUNT = 18, REACH = [1, 0.8, 0.5], ALL = REACH.reduce((a, b) => a + b) * 2, HOLD = 0.5, SAG = [16, 34, 52], ONE = 9, CELL = 58, DROP = 140, light = (t) => 0.04 + 0.96 * t;
const on = (x, bird) => x > bird + ENDS[0] && x < bird + ENDS[1];
function cells(s, birds) {
  const at = range(COUNT + 6, (i) => (i - 3 - (COUNT - 1) / 2) * STEP);
  const got = at.map((x) => range(5, (k) => { const q = x + (k - 2) * 9; return light(birds.some((b) => on(q, b)) ? GRAY : Math.abs(q - s.moon) < R ? 1 : 0); }).reduce((a, b) => a + b) / 5);
  return range(COUNT, (i) => { const j = i + 3, held = REACH.reduce((m, w, d) => m + w * (got[j - d - 1] + got[j + d + 1]), 0) / ALL; return { x: at[j], got: got[j], sent: Math.max(0, got[j] - HOLD * s.hold * held) }; });
}
/** The tone that a bird's own cells report, set so that plain moonlight comes out as 1. */
const told = (row, bird, s) => { const q = row.filter((c) => on(c.x - 14, bird) && on(c.x + 14, bird)); if (!q.length) return GRAY; return (q.reduce((m, c) => m + c.sent, 0) / q.length / (1 - HOLD * s.hold) - 0.04) / 0.96; };

function wiring(g, s, env, row, end) {
  const { look, t } = env, line = mix(look.bone, look.iron, 0.6), white = tone(look, 1);
  row.forEach(({ x, got }) => g.poly([[x - 23, 0], [x - 9, CELL - 8], [x + 9, CELL - 8], [x + 23, 0]], { fill: g.linear([0, 0], [0, CELL], [[0, alpha(white, 0.95 * got ** 1.4)], [1, alpha(white, 0.3 * got ** 1.4)]]) }));
  g.line(row.map((c) => [[c.x, CELL], [c.x, end]]), { stroke: g.linear([0, end - 60], [0, end], [[0, line], [1, alpha(line, 0)]]), width: 1.2, alpha: 0.8 });
  // each cell reaches out to its neighbors on both sides, and the arms that arrive press a pair of pads on the line
  if (s.hold > 0) g.with({ alpha: s.hold }, () => {
    const hue = (v) => mix(mix(look.enamel, look.ground, 0.8), look.enamel, clamp(v)), pads = CELL + 60, open = (h) => lerp(8, 1.2, clamp(h * 1.1));
    const press = row.map((_, i) => [-1, 1].map((way) => REACH.reduce((m, w, d) => m + w * (row[i + way * (d + 1)]?.got ?? 0), 0) / (ALL / 2)));
    const arms = (cells) => [2, 1, 0].forEach((d) => cells.forEach((i) => [-1, 1].forEach((way) => {
      const c = row[i], o = row[i + way * (d + 1)]; if (!o) return;
      const pull = c.got * REACH[d], gap = open(press[i + way * (d + 1)][way > 0 ? 0 : 1]) + 9;
      g.line(cubic([c.x + way * 9, CELL + 14], [c.x + way * 16, pads - 14 + SAG[d] * 0.5], [o.x - way * (gap + 20 + d * 8), pads + SAG[d] * 0.7 - 8], [o.x - way * gap, pads], 18), { stroke: hue(pull * 1.2), thick: 0.9 + 3 * pull, cap: "round" });
    })));
    g.with({ alpha: 1 - 0.84 * s.one }, () => arms(range(COUNT)));
    row.forEach((c, i) => press[i].forEach((h, k) => { const way = k ? 1 : -1, x = c.x + way * (open(h) + 4.5); g.poly([[x - 4, pads - 10], [x + 4, pads - 10], [x + 4, pads + 10], [x - 4, pads + 10]], { fill: hue(0.12 + h), stroke: look.edge, width: 1 }); }));
    if (s.one > 0) g.with({ alpha: s.one }, () => arms([ONE]));
  });
  // pulses run down every line, and the more a cell sends, the closer together they come
  const long = end - DROP, gap = 15, run = 60;
  row.forEach((c, i) => { for (let n = Math.ceil((run * t - long) / gap); n <= (run * t) / gap; n++) { if (DROP + run * t - n * gap > env.view[3] + 12) continue; const a = smooth((c.sent - mod(n * 0.618034 + i * 0.37, 1)) * 14); if (a < 0.02) continue; const y = DROP + run * t - n * gap, e = Math.max(0, Math.min(1, (y - DROP) / 10, (end - y) / 30)); g.circle([c.x, y], 10, { fill: look.light, alpha: 0.16 * a * e }).circle([c.x, y], 5, { fill: look.light, alpha: a * e }); } });
  row.forEach(({ x, got }) => { const p = [x, CELL], b = mix(mix(look.iron, look.ground, 0.4), look.bone, clamp(got)); if (got > 0.3) g.glow(p, 42, look.light, 0.45 * (got - 0.3)); g.circle(p, 18, { fill: g.radial(p, 19, [[0, shade(b, 0.3)], [0.6, b], [1, shade(b, -0.35)]], [x - 6, CELL - 6]), stroke: look.edge, width: 1.3 }).circle(p, 6.5, { fill: mix(look.iron, look.edge, 0.35), stroke: shade(b, -0.5), width: 0.8 }); });
}

const OPEN = { moon: MOON, gone: 0, cut: 0, hold: 0, one: 0, told: 0, lean: 0 }, WIDE = { frame: [-530, -232, 1040, 650], tall: [-96, -306, 492, 580], room: [0, 0, 1, 1] };
const BOTH = { frame: [-440, -248, 880, 850], tall: [-430, -262, 860, 1477] }, drop = (env) => (env.tall ? 1000 : 372);
export default {
  ask: "Why does the same gray look pale in one place and dark in another?",
  live: true, still: 3,
  opening: OPEN, frame: WIDE.frame, tall: WIDE.tall, title: { ...WIDE },
  beats: [
    { say: "Against the night the birds look pale. Against the moon they look dark. Yet every bird here is the same gray, even the one crossing the edge.", at: "r", set: {}, frame: [95, 25, 340, 270], tall: [110, 20, 330, 420] },
    { say: "Take the moon away,\nand they all match.", at: "bl", size: "l", set: { moon: 860 }, ...WIDE },
    { say: "The change starts in your eye. Cut the picture along one line, and let that line shine on the back of the eye. The more light a spot there gets, the more pulses leave it for the brain.", at: "r", set: { gone: 1, cut: 1 }, frame: [-440, -215, 880, 640], tall: [-430, -215, 860, 1200] },
    { say: "Each spot also reaches out to its neighbors and holds them back. The more light it gets, the harder it holds.", at: "bl", set: { gone: 1, cut: 1, hold: 1, one: 1 }, frame: [-150, -24, 380, 200], tall: [-140, -60, 250, 330] },
    { say: "The bird on the moon has busy spots beside it. They hold its signal down, and few pulses get past.", at: "r", set: { gone: 1, cut: 1, hold: 1 }, frame: [-20, -190, 440, 500], tall: [-35, -195, 370, 520] },
    { say: "The bird in the night has quiet spots beside it. They leave its signal alone, and many more pulses get past.", at: "l", set: { gone: 1, cut: 1, hold: 1 }, frame: [-430, -190, 330, 500], tall: [-430, -195, 330, 520] },
    { say: "The same gray goes in at the top, and different pulses come out below. So your brain gets a dark bird on the moon and a pale bird in the night.", at: "l", set: { gone: 1, cut: 1, hold: 1, told: 1 }, ...BOTH },
    { say: "Bright neighbors hold a gray down, and dark neighbors let it through. One bird can look dark on one side and pale on the other.", at: "tl", set: { gone: 1, hold: 1, told: 1, lean: 1 }, frame: [-76, -183, 504, 360], tall: [46, -226, 288, 461] },
  ],
  play: { say: "Slide the moon until the other bird turns dark below. On top, neither bird has changed.", at: "r", set: { ...OPEN, gone: 1, cut: 1, hold: 1, told: 1 }, ...BOTH },
  handles: [{ key: "moon", min: -290, max: 210, label: "Position of the moon", value: (s) => { const row = cells(s, [NIGHT, MOON]), [a, b] = [NIGHT, MOON].map((x) => { const v = told(row, x, s); return v < 0.36 ? "dark" : v < 0.56 ? "medium gray" : "pale"; }); return `Below, the left bird looks ${a} and the right bird ${b}. On top, both are the same gray`; }, from: 9, at: (s) => [s.moon - 158, -146] }],
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look, t } = env, cut = smooth((s.cut - 0.2) / 0.8), gray = tone(look, GRAY), up = [[-3000, -3000], [3000, -3000], [3000, 0], [-3000, 0]], low = up.map(([x, y]) => [x, -y]);
    // the night bird flies off when one bird is enough, and once the cut is shut the moon slides on and the other bird leans into its turn
    const birds = [NIGHT - 640 * smooth(s.lean), MOON], last = smooth((s.lean - 0.5) / 0.5), lean = 0.3 * last, at = s.moon + 246 * last, gone = clamp(s.gone * 1.9) ** 1.4, row = cells({ ...s, moon: at }, birds);
    // how far down the lower half has slid: out of sight, or back up under the lines when it shows what came through
    const lid = cut * lerp(env.tall ? 2400 : 1400, drop(env), smooth(s.told)), end = Math.min(lid - 6, 1200);
    g.flood(look.ground);
    for (const i of range(110)) { const p = [lerp(-1000, 1000, hash(i, 11)), lerp(-700, 700, hash(i, 12))]; g.circle(p, lerp(0.5, 1.5, hash(i, 13) ** 3), { fill: look.ink, alpha: (0.2 + 0.4 * hash(i, 14)) * (1 - cut) }); }
    const sky = (paint) => { moon(g, look, at, tone(look, 1)); birds.forEach((x, i) => g.poly(put(swallow(lerp(beat(t, 40 + i), 1, smooth(cut * 6))), [x, 0], SIZE, i * lean), { fill: paint[i] })); };
    if (lid < 1) sky([gray, gray]);
    else {
      g.with({ clip: up }, () => sky([gray, gray]));
      g.with({ clip: [[-3000, 0], [3000, 0], [3000, lid], [-3000, lid]] }, () => wiring(g, s, env, row, Math.max(end, DROP + 1)));
      // both halves are one gray until the picture is open. Then the lower one takes the tone its spots report
      if (lid < env.view[3]) g.with({ at: [0, lid] }, () => g.with({ clip: low }, () => sky(birds.map((b) => tone(look, lerp(GRAY, told(row, b, s), smooth(s.told) * smooth(cut * 1.8 - 0.8)))))));
    }
    if (gone < 1) FLOCK.forEach(([x, y, size, rot], i) => g.poly(put(swallow(beat(t, i)), [x - gone * (1300 + 700 * hash(i, 21)) + 9 * Math.sin(t * 0.31 + hash(i, 6) * TAU), y - gone * 160 * hash(i, 22) + 6 * Math.sin(t * 0.43 + hash(i, 7) * TAU)], size, rot), { fill: gray }));
  },
  notes: {
    answer: "Spots at the back of your eye hold their neighbors back, and the more light a spot gets, the harder it holds. Gray surrounded by white has busy neighbors, so its signal is pushed down and it looks dark. Surrounded by black, the same gray keeps its signal and looks pale. This is called simultaneous contrast.",
    meet: [["The Moon", "Its ground is about as dark as a worn road. It looks white because there is nothing around it but black sky."], ["At the movies", "A projector cannot throw black. The black in a film is bare white screen with no light on it, held down by the bright parts beside it."], ["Paint", "A gray wall looks darker next to white trim than it does next to a black door, though the paint came from one can."]],
    number: ["1,000", "years ago, more or less, Ibn al-Haytham wrote about this in his great book on optics. The same spots of paint looked almost black to him on white, and much paler on black."],
    wrong: ["The eye measures how bright each spot is, like a light meter.", "It mostly reports differences between neighbors. The eye seems to start the work, and the brain carries it further. This drawing turns the effect up so you can see it, and it folds several layers of cells into one row."],
    about: { name: "The contrast effect", wiki: "https://en.wikipedia.org/wiki/Contrast_effect" }, see: ["perception/mach-bands", "perception/checker-shadow", "color/simultaneous-contrast", "optics/afterimage"],
  },
};
