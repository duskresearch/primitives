import { clamp, hash, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { person } from "./parts.mjs";

// 100 people. Person i is ill when i < n. The test catches everyone who is ill. FALSE are the healthy people it gets wrong: one in every 20.
// The same people get a wrong result every time, so when more of the crowd is ill, some of them turn out to be right. These five keep the count at one in 20, rounded, for any n from 1 to 50.
const N = 100, COL = 31, FALSE = [10, 30, 51, 68, 97], H = 60, AWAY = 380;
// The crowd stands 20 wide and 5 deep, or 10 by 10 on a phone. People are numbered from the right, front to back.
const shape = (tall) => (tall ? { deep: 10, row: 43, right: 155 } : { deep: 5, row: 36, right: 310 });
const slot = (i, S) => { const r = i % S.deep; return [S.right - (Math.floor(i / S.deep) + 0.5) * COL + (r % 2 ? 7 : -7) + (hash(i, 2) - 0.5) * 6, -r * S.row + (hash(i, 3) - 0.5) * 8]; };
const MIDDLE = 57; // where the ill person stands at first, lost in the crowd. Whoever belongs there swaps places with them.
const SIX = [97, 68, 51, 0, 30, 10];
/** The rope leans by one column over the depth of the crowd, so it passes the people one at a time. Row 0 is the front. */
const rope = (n, row, S) => S.right - ((n - row - 0.5) / S.deep + 0.5) * COL;
const flagged = (i, n) => i < n || FALSE.includes(i);
export const count = (n) => { const right = Math.max(1, Math.round(n)); return { right, all: right + FALSE.filter((i) => i >= right).length }; };

function place(i, s, tall, S) {
  const home = slot(i, S), ill = i < s.n - 0.5, side = ill ? 1 : -1;
  // people step aside for the rope, and the ones behind them shuffle along
  const d = side * (home[0] - rope(s.n, i % S.deep, S)), by = 9 + 17 * Math.exp(-Math.max(0, d) / 38), sorted = [home[0] + s.rope * side * by + (ill ? s.apart * (tall ? 20 : 46) : 0), home[1]];
  const other = i === 0 ? slot(MIDDLE, S) : i === MIDDLE ? slot(0, S) : home;
  let p = [lerp(sorted[0], other[0], s.mix), lerp(sorted[1], other[1], s.mix)], hop = 0;
  const go = (to, u) => { p = [lerp(p[0], to[0], u), lerp(p[1], to[1], u)]; hop += Math.abs(Math.sin(u * 5 * Math.PI)) * 7; };
  const t = i - 80, k = SIX.indexOf(i);
  if (t >= 0 && s.twenty > 0) { const c = tall ? 5 : 10, r = Math.floor(t / c); go([((t % c) - (c - 1) / 2) * COL + (r % 2 ? 7 : -7), AWAY - r * (tall ? 52 : 38)], smooth(s.twenty)); }
  if (k >= 0 && s.six > 0) { const c = tall ? 3 : 6; go([((k % c) - (c - 1) / 2) * 48, AWAY - (tall && k < 3 ? 122 : 0)], smooth(clamp(s.six * 1.3 - 0.3 * hash(k, 9)))); }
  return [p[0], p[1] - hop];
}
const coat = (look, i) => { const k = hash(i, 5); return i === 0 || k < 0.4 ? look.cream : k < 0.56 ? mix(look.glass, look.cream, 0.4) : k < 0.72 ? mix(look.wood, look.cream, 0.5) : k < 0.86 ? mix(look.ochre, look.cream, 0.62) : mix(look.blue, look.cream, 0.68); };
/** A pennant on a brass stick, planted at the heel. up is 0 (hidden) to 1. tip is how high it reaches: high enough to clear the heads in the next row back. */
function flag(g, look, [x, y], up, i, tip) {
  if (up <= 0) return; const X = x + 8, top = y - lerp(tip - 60, tip, up), wave = (u) => Math.sin(u * 5 + i) * 1.7 * u;
  g.line([[X, y - 1], [X, top]], { stroke: look.edge, thick: 2.4 + 1.6 * g.px, cap: "butt" }).line([[X, y - 1], [X, top]], { stroke: shade(look.brass, 0.25), thick: 2.4, cap: "butt" });
  const edge = (v) => range(9, (j) => { const u = j / 8; return [X + 1 + u * 26, top + 2 + (v ? lerp(17, 9.4, u) : lerp(0, 8, u)) + wave(u)]; }), cloth = [...edge(0), ...edge(1).reverse()];
  g.poly(cloth, { fill: g.linear([X, 0], [X + 27, 0], [[0, shade(look.ochre, 0.05)], [0.4, shade(look.ochre, 0.3)], [0.75, look.ochre], [1, shade(look.ochre, -0.15)]]), stroke: look.edge, width: 1.1 });
  g.circle([X, top - 1], 2.3, { fill: shade(look.brass, 0.3), stroke: look.edge, width: 0.9 });
}
function post(g, look, [x, y], a) {
  g.with({ alpha: a }, () => {
    g.shadow([x + 4, y + 1], 17, 6, 0.45).ellipse([x, y], 11, 4.6, { fill: shade(look.iron, -0.1), stroke: look.edge, width: 1.1 }).ellipse([x, y - 2.5], 11, 4.6, { fill: shade(look.iron, 0.25), stroke: look.edge, width: 1.1 });
    g.rect(x - 2.6, y - 47, 5.2, 45, { fill: g.linear([x - 2.6, 0], [x + 2.6, 0], [[0, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1 });
    g.circle([x, y - 50], 6, { fill: g.radial([x, y - 50], 6.4, [[0, shade(look.brass, 0.8)], [0.45, look.brass], [1, shade(look.brass, -0.4)]], [x - 2, y - 52.4]), stroke: look.edge, width: 1.1 });
  });
}
/** A card on a stand that counts the flags. */
function sign(g, look, at, scale, n, a) {
  const { right, all } = count(n);
  g.with({ alpha: a, at, scale }, () => {
    const x = 0, y = 0;
    g.shadow([x + 6, y + 2], 44, 9, 0.42).ellipse([x, y], 20, 7, { fill: shade(look.iron, 0.12), stroke: look.edge, width: 1.1 }).rect(x - 2.4, y - 30, 4.8, 30, { fill: look.brass, stroke: look.edge, width: 1 });
    g.rect(x - 61, y - 73, 122, 48, { r: 4, fill: look.wood, stroke: look.edge, width: 1.2 }).rect(x - 56, y - 68, 112, 38, { r: 2, fill: look.cream, stroke: look.edge, width: 0.9 });
    g.type(`${right} of ${all}`, [x, y - 55], 21, { fill: look.ink, weight: 600 }).type(right === 1 ? "flags is right" : "flags are right", [x, y - 38.5], 12.5, { fill: look.ink, italic: true });
  });
}
const WIDE = [-326, -272, 652, 300], DEEP = [-166, -506, 332, 540];

export default {
  ask: "If a good test says you are ill, how worried should you be?",
  opening: { n: 1, mix: 1, flags: 0, twenty: 0, six: 0, again: 0, rope: 0, apart: 0, sign: 0 },
  frame: WIDE, tall: DEEP, thumb: 4, strip: [1, 3, 4, 6],
  title: { set: { flags: 1 }, room: [0, 0.035, 1, 0.68], frame: [-280, -262, 560, 272], tall: [-112, -492, 224, 290] },
  beats: [
    { say: "Here are 100 people, and one of them is ill. That head is painted red for us. Nobody in the crowd can tell.", at: "tl", set: {}, tallRoom: [0.03, 0.2, 0.97, 0.96] },
    { say: "There is a test, and a flag goes up when it says ill. It never misses anyone who is ill. With healthy people it makes one mistake in 20.", at: "bl", set: { twenty: 1, flags: 1 }, frame: [-160, AWAY - 160, 320, 178], tall: [-86, AWAY - 284, 176, 306] },
    { say: "Test all 100 people, and six flags go up.", at: "bl", set: { flags: 1 }, frame: [-326, -272, 652, 326], tall: DEEP },
    { say: "The test says you are ill.\nFive times in six, you are fine.", size: "l", at: "tl", set: { flags: 1, six: 1 }, frame: [-146, AWAY - 146, 304, 168], tall: [-72, AWAY - 256, 164, 282] },
    { say: "The five wrong flags are false positives. Put a rope between the healthy and the ill. One mistake in 20 sounds rare, but 99 people are healthy, and that makes about five.", at: "tl", set: { flags: 1, mix: 0, rope: 1, apart: 1 }, frame: [-326, -272, 730, 310], tall: [-170, -506, 402, 540], tallRoom: [0.03, 0.23, 0.97, 0.96] },
    { say: "Now let 20 of the 100 be ill. The test has not changed, but 20 flags are true and only four are false. The rarer the illness, the less a flag can tell you.", at: "bl", set: { flags: 1, mix: 0, rope: 1, n: 20 }, frame: [-324, -280, 676, 328], tall: [-176, -500, 366, 536] },
    { say: "When an illness is rare, a flag is a reason to test again, in another way. If that test is as good and errs for its own reasons, it catches the one who is ill again. Each of the others has one chance in 20 of a second mistake.", at: "bl", set: { flags: 1, six: 1, again: 1 }, frame: [-90, AWAY - 122, 190, 140], tall: [-72, AWAY - 256, 164, 282] },
  ],
  play: { say: "Drag the rope to make more people ill. Find how many it takes before half of the flags are right. Then try for nine in ten.", at: "tl", set: { six: 0, again: 0, flags: 1, mix: 0, rope: 1, n: 3, sign: 1 }, frame: [-336, -272, 700, 378], tall: [-172, -506, 396, 656], tallRoom: [0.02, 0.15, 0.98, 0.985] },
  handles: [{ key: "n", min: 1, max: 50, step: 1, label: "How many of the 100 people are ill", value: (s) => { const { right, all } = count(s.n), k = right / all; return `${right} of the 100 ${right === 1 ? "is" : "are"} ill, and ${right} of the ${all} flags ${right === 1 ? "is" : "are"} right${k === 0.5 ? ", which is half" : k >= 0.9 ? ", more than nine in ten" : k > 0.5 ? ", more than half" : ""}`; }, from: 8, at: (s, { tall }) => { const S = shape(tall); return [rope(s.n, -0.7, S), 0.7 * S.row - 50]; } }],
  draw(g, s, { look, tall, view }) {
    const S = shape(tall), list = range(N, (i) => ({ i, p: place(i, s, tall, S) }));
    const items = list.map(({ i, p }) => ({ y: p[1], draw: () => {
      if (p[0] < view[0] - 40 || p[0] > view[2] + 40 || p[1] < view[1] - 5 || p[1] - 110 > view[3]) return;
      const wait = 0.55 * hash(i, 7), up = flagged(i, s.n - 0.5) ? phase(s.flags, wait, wait + 0.4) * (i ? 1 - phase(s.again, 0.1 + wait * 0.8, 0.5 + wait * 0.8) : 1) : 0;
      flag(g, look, p, up, i, S.row + 78); person(g, look, p, { h: H, color: i < s.n - 0.5 ? look.red : look.blue, body: coat(look, i) });
    } }));
    if (s.rope > 0) {
      const at = (row) => [rope(s.n, row, S), -row * S.row], ends = [-0.7, S.deep / 2 - 0.5, S.deep - 0.4];
      for (const r of ends) items.push({ y: at(r)[1] + 0.5, draw: () => post(g, look, at(r), s.rope) });
      for (let k = 0; k < 2; k++) { const line = range(17, (j) => { const u = j / 16, q = at(lerp(ends[k], ends[k + 1], u)); return { y: q[1], p: [q[0], q[1] - 41 + 15 * 4 * u * (1 - u)] }; }); for (let j = 1; j < 17; j++) items.push({ y: (line[j].y + line[j - 1].y) / 2, draw: () => g.line([line[j - 1].p, line[j].p], { stroke: look.edge, thick: 4.6 + 2 * g.px, alpha: s.rope }).line([line[j - 1].p, line[j].p], { stroke: shade(look.wood, -0.15), thick: 4.6, alpha: s.rope }) }); }
    }
    items.sort((a, b) => a.y - b.y).forEach((q) => q.draw());
    if (s.sign > 0) sign(g, look, tall ? [-80, 140] : [-236, 100], tall ? 1.35 : 1.2, s.n, s.sign);
  },
  notes: {
    answer: "It depends on how common the illness is among people like you. Symptoms that fit it raise the chance. If one person in 100 is ill, a test that misses nobody but is wrong for one healthy person in 20 raises about five false alarms for every true one. A positive result then means about one chance in six. A second, different test usually settles it.",
    meet: [
      ["Harvard hospitals, 1978", "Sixty doctors and students were asked about an illness that one person in 1,000 has and a test that is wrong for one healthy person in 20. Eleven gave the right chance, about two percent."],
      ["[Smoke alarms](/objects/smoke-alarm)", "Toast and steam set them off far more often than fires do, because there is toast on most mornings and almost never a fire. When one sounds, go outside all the same, and leave the battery in."],
      ["Airport gates", "Nearly everyone who walks through is carrying nothing dangerous, so nearly every beep is a belt or a set of keys."],
    ],
    number: ["1 in 6", "The chance that a flag is right when one person in 100 is ill and the test misses nobody but is wrong for one healthy person in 20."],
    wrong: ["A test that is 95 percent right means you are 95 percent likely to be ill.", "This test clears 95 of every 100 healthy people. That is a different question. What a flag means also depends on how many people have the illness."],
    about: { name: "Base rate fallacy", wiki: "https://en.wikipedia.org/wiki/Base_rate_fallacy" }, see: ["statistics/bayes-theorem", "statistics/p-value"],
  },
};
