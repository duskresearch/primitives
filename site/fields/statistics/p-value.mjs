import { hash, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { rod } from "./parts.mjs";
import { MILK, TRAY, WAYS, atLeast, cup, saucer, spoon, tray } from "./_p-value.mjs";

// The cups stand four by two, or two by four on a phone. The 70 trays lie 7 by 10, or 5 by 14, and then go into five stacks by how many picks are right.
const cupAt = (i, tall) => (tall ? [((i % 2) - 0.5) * 132, (Math.floor(i / 2) - 1.5) * 116] : [((i % 4) - 1.5) * 134, (Math.floor(i / 4) - 0.5) * 118]);
const HERS = WAYS.findIndex((w) => w.right === 4), GAP = 136;
const order = WAYS.map((_, i) => i).sort((a, b) => hash(a, 4) - hash(b, 4));
{ const a = order.indexOf(HERS), b = 34; [order[a], order[b]] = [order[b], order[a]]; } // hers lies at the right edge, where the camera finds it
const flat = (k, tall) => { const c = tall ? 5 : 7, rows = 70 / c; return [((k % c) - (c - 1) / 2) * 128, (Math.floor(k / c) - (rows - 1) / 2) * 76 + 30]; };
const FOUND = flat(34, false), FOUND_TALL = flat(34, true);
const heights = [0, 0, 0, 0, 0], LIST = WAYS.map((way, i) => ({ way, i, k: order.indexOf(i), level: heights[way.right]++ })).sort((a, b) => a.level - b.level);
const FLOOR = 250, thick = (tall) => (tall ? 24 : TRAY.rim), tower = (n) => (n - 2) * GAP;
const lineX = (at) => tower(at) - GAP / 2;

function fence(g, look, s, tall) {
  // while it fades in or out it stays by the third stack, so it never sweeps across the trays
  const right = lerp(3, s.fence, phase(s.show, 0.9, 1)), x = lineX(right), high = FLOOR - 36 * thick(tall) - TRAY.h - 26, n = atLeast(Math.round(right)), p = n / 70;
  g.with({ alpha: phase(s.show, 0.6, 1) }, () => {
    g.shadow([x + 5, FLOOR + 22], 22, 7, 0.5).ellipse([x, FLOOR + 20], 16, 6.5, { fill: look.iron, stroke: look.edge, width: 1.2 });
    rod(g, look, [x, FLOOR + 17], [x, high]);
    const k = tall ? 2.1 : 1.3, c = [Math.min(x + 60 * k, 350 - 80 * k), high - 28 * k];
    g.with({ at: c, scale: k }, () => {
      g.shadow([4, 31], 70, 9, 0.3).rect(-74, -30, 148, 60, { r: 4, fill: look.wood, stroke: look.edge, width: 1.2 }).rect(-68, -24, 136, 48, { r: 2, fill: look.cream, stroke: look.edge, width: 0.9 });
      g.type(`${n} of 70`, [0, -7], 25, { fill: look.ink, weight: 600 }).type(`p = ${p < 0.1 ? p.toFixed(3) : p.toFixed(2)}`, [0, 14], 16, { fill: look.ink, italic: true });
    });
  });
}

const TABLE = [-290, -140, 580, 210], TALL = [-150, -250, 300, 460], ALL = [-456, -424, 912, 824], ALL_TALL = [-330, -640, 660, 1210];

export default {
  ask: "How can you tell skill from a lucky guess?",
  opening: { spoons: 0, lift: 0, trays: 0, stack: 0, dim: 0, fence: 4, show: 0 },
  frame: TABLE, tall: TALL, thumb: 2, strip: [2, 3, 4, 6],
  title: { set: { spoons: 1 }, room: [0.42, 0, 1, 1], frame: [-262, -147, 240, 258], tall: [-144, -238, 288, 452], tallRoom: [0, 0.075, 1, 0.8] },
  beats: [
    { say: "A woman says she can taste whether the milk or the tea went into a cup first. Here are eight cups of tea. Four had the milk first, and she has to find them.", at: "tl", set: {}, tallRoom: [0.04, 0.19, 0.96, 0.97] },
    { say: "She tastes all eight and lays a spoon by each cup she picks.", at: "r", set: { spoons: 1 }, frame: [10, -132, 276, 214], tall: [-86, -152, 214, 260] },
    { say: "Lift the cups. A red spot means the milk went in first. She has found all four.", at: "bl", set: { spoons: 1, lift: 1 }, frame: [-290, -206, 580, 330], tall: [-150, -372, 300, 618], tallRoom: [0.04, 0.052, 0.96, 0.836] },
    { say: "A lucky guess could do that too. There are 70 ways to pick four cups from eight, and here they are, one to a tray. Red beads are right picks, blue ones are wrong. If she only guessed, every tray would be equally likely.", at: "l", set: { trays: 1 }, frame: ALL, tall: ALL_TALL, tallRoom: [0.04, 0.075, 0.96, 0.8] },
    { say: "Of all 70 ways to guess, only one finds all four.", size: "l", at: "r", set: { trays: 1, dim: 1 }, frame: [FOUND[0] - 246, FOUND[1] - 142, 342, 220], tall: [FOUND_TALL[0] - 196, FOUND_TALL[1] - 200, 270, 330] },
    { say: "How often luck alone would do at least this well is called the p-value. Hers is one in 70. Now stack the trays by how many picks are right. Had she found only three, it would be 17 in 70, about one in four.", at: "l", set: { trays: 1, stack: 1, fence: 3, show: 1, dim: 1 }, frame: [-350, -246, 710, 564], tall: [-346, -830, 700, 1150], tallRoom: [0.03, 0.065, 0.97, 0.785] },
    { say: "Ask how often luck would do as well. Four right is one guess in 70, so luck is a poor explanation. It is still a possible one, and a small p-value can't tell you what the real one is.", at: "r", set: { trays: 1, stack: 1, fence: 4, dim: 1 }, frame: [50, 26, 292, 268], tall: [74, -210, 288, 510] },
  ],
  play: { say: "Slide the brass rod to change how many cups she gets right. Many scientists want luck to do that well or better less than one time in 20. Find which scores pass.", at: "l", set: { fence: 3, show: 1 }, frame: [-350, -246, 710, 564], tall: [-346, -830, 700, 1150], tallRoom: [0.03, 0.08, 0.97, 0.79] },
  handles: [{ key: "fence", min: 1, max: 4, step: 1, label: "How many cups she gets right", value: (s) => { const k = Math.round(s.fence), n = atLeast(k); return `${k} right. ${n} of the 70 guesses ${n === 1 ? "does" : "do"} that well or better, ${n / 70 < 0.05 ? "less" : "more"} than one in 20`; }, from: 8, at: (s) => [lineX(s.fence), FLOOR - 40] }],
  draw(g, s, { look, tall, view }) {
    const gone = s.trays;
    if (gone < 1) for (let i = 0; i < 8; i++) {
      const u = phase(gone, 0.05 * (7 - i) * 0.5, 0.5 + 0.05 * (7 - i) * 0.5), [x, y0] = cupAt(i, tall), y = y0 * (1 + 0.32 * s.lift) - smooth(u) * 760;
      if (u >= 1) continue;
      const up = smooth(phase(s.lift, i * 0.06, 0.55 + i * 0.06));
      saucer(g, look, [x, y], MILK[i] ? look.red : look.blue);
      cup(g, look, [x + up * 10, y], up * 52);
      if (MILK[i]) spoon(g, look, [x, y], smooth(phase(s.spoons, i * 0.08, 0.4 + i * 0.08)));
    }
    if (s.trays > 0) {
      const T = thick(tall), full = [1, 16, 36, 16, 1];
      for (const { way, k, level } of LIST) {
        const come = smooth(phase(s.trays, 0.2 + 0.4 * (k / 70), 0.6 + 0.4 * (k / 70))), a = flat(k, tall), b = [tower(way.right), FLOOR - level * T], v = smooth(phase(s.stack, 0.5 * (level / 36), 0.5 + 0.5 * (level / 36)));
        const p = [lerp(a[0], b[0], v), lerp(a[1] + (1 - come) * 1100, b[1], v) - Math.sin(v * Math.PI) * 40];
        if (come <= 0 || p[1] < view[1] - 10 || p[1] - TRAY.h - T > view[3] || p[0] + 60 < view[0] || p[0] - 60 > view[2]) continue;
        const covered = s.stack >= 1 && level < full[way.right] - 1;
        tray(g, look, p, way, { rim: lerp(TRAY.rim, T, v), pale: s.dim * (1 - (1 - s.stack) * (way.right === 4) - s.stack * phase(way.right - s.fence, -1, 0)), bare: covered, shadow: v > 0.5 && level ? 0 : 1 });
      }
      if (s.stack > 0) g.with({ alpha: phase(s.stack, 0.7, 1) }, () => range(5, (n) => g.type(`${n} right`, [tower(n), FLOOR + (tall ? 50 : 40)], tall ? 32 : 21, { fill: look.ink, italic: true })));
      if (s.show > 0) fence(g, look, s, tall);
    }
  },
  notes: {
    answer: "Suppose that only luck is at work, and count how often luck would do at least as well as the result in front of you. That share is the p-value. Guessing at the eight cups finds all four about once in 70 tries, so a perfect score is hard to put down to luck.",
    meet: [
      ["The tea test itself", "Ronald Fisher described it in 1935 in The Design of Experiments. It became one of the best known examples of how to give a claim a fair test."],
      ["The Higgs boson, 2012", "Physicists waited for a bump in their data that luck alone would make about once in 3.5 million tries."],
      ["New medicines", "A trial asks how often a drug that does nothing would look this good. One time in 20 is a common line to draw, but it is a habit and not a law of nature."],
    ],
    number: ["1 in 70", "How often pure guessing finds all four cups. That is 1.4 percent."],
    wrong: ["A p-value is the chance that the result was luck.", "It starts by supposing that luck is all there is, then says how often luck would do this well. How likely it is that luck was the cause is a different question."],
    about: { name: "Lady tasting tea", wiki: "https://en.wikipedia.org/wiki/Lady_tasting_tea" }, see: ["statistics/false-positives", "statistics/bayes-theorem"],
  },
};
