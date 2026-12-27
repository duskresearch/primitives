// Twelve children stand in a measuring frame. Where a child stands is one number, how tall it is is another,
// so the heads are the dots. The rod is the line that fits them, and the disc shows how tightly they follow it.
import { P, clamp, hash, lerp, part, phase, range, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { R, beam, caliper, dot, fit, mean, pin, rod } from "./parts.mjs";

// foot length and height in centimeters, and the day of the month each child was born
const FEET = [15.6, 16.8, 17.9, 19.1, 20.2, 21.3, 22.5, 23.6, 24.8, 25.9, 27.1, 28.4], TALL = [104, 96, 126, 111, 141, 119, 156, 134, 149, 181, 164, 172], DAY = [25, 7, 2, 12, 14, 30, 19, 22, 17, 27, 9, 4];
const N = 12, RAIL = 200, ONE = 7, STAND = 24.1; // ONE is the child the reader can move. STAND is how far the feet are above the foot of the plank
const FOOT = (v) => (v - 15) / 15, BORN = (v) => v / 30, GAP = (h) => (RAIL - h) / 110; // places along the plank, 0 to 1

/** The frame's measurements. On a phone the children stand closer and are drawn taller. */
const size = (s, tall) => { const more = Math.max(0, s.wide - 1), wide = tall ? lerp(300, 460, Math.min(1, s.wide)) + 200 * more : 390 + 250 * s.wide, up = tall ? 2.25 : 1.3; return { wide, up, half: wide / 2, x: (u) => (u - 0.5) * wide, y: (cm) => -STAND - cm * up, post: wide / 2 + 18 }; };
/** Where child i stands (0 to 1) and how tall it is. Children lift, slide past one another and set down again. */
function child(s, i) {
  const h = i === ONE ? s.high : TALL[i], own = i === ONE ? s.spot - FOOT(FEET[ONE]) : 0, late = hash(i, 3) * 0.35;
  const day = phase(s.day, late, late + 0.65), gap = phase(s.gap, late, late + 0.65), u = clamp(lerp(lerp(FOOT(FEET[i]), BORN(DAY[i]), day), GAP(h), gap) + own), go = Math.sin(Math.PI * day) + Math.sin(Math.PI * gap);
  return { i, u, h, lift: go * 13, back: go * (i % 2 ? 1 : -1) * 9 };
}

/** A pair of shoes, toes toward us. foot is their length in centimeters. */
function shoes(g, look, x, y, foot) {
  for (const k of [-1, 1]) { const m = x + k * 5.2, toe = 2.5 + foot * 0.24, L = shade(look.wood, -0.5), out = range(17, (i) => { const t = (i / 16) * Math.PI; return [m + k * 1.2 - 4.1 * Math.cos(t), y + toe - 3.4 + 3.4 * Math.sin(t)]; }); g.poly([[m - 3, y - 4], ...out, [m + 3, y - 4]], { fill: L, stroke: look.edge, width: 0.9 }).line([[m + k * 0.6 - 2.2, y + 0.8], [m + k * 0.6 + 2.2, y + 0.8]], { stroke: shade(L, 0.45), thick: 0.9 }); }
}
/** A turned wooden child without its head: x is the middle, y the ground, h the height in units. foot is the length of the shoes. */
function body(g, look, x, y, h, foot, coat) {
  const q = 10 / g.px, w0 = 8.6 + h * 0.012, W = through([[w0 - 0.6, 3], [w0, 5], [w0 * 0.97, 14], [w0 * 0.86, h * 0.3], [w0 * 0.8, h * 0.55], [w0 * 0.84, h - 36], [w0 * 0.84, h - 27], [w0 * 0.7, h - 22], [5, h - 19.6], [3.6, h - 17]], q > 14 ? 8 : 4), side = (k) => W.map(([w, z]) => [x + k * w, y - z]), shape = [...side(-1), ...side(1).reverse()];
  shoes(g, look, x, y, foot);
  g.poly(shape, { fill: g.linear([x - w0, 0], [x + w0, 0], [[0, shade(coat, -0.08)], [0.16, shade(coat, 0.35)], [0.38, coat], [0.7, shade(coat, -0.14)], [1, shade(coat, -0.36)]]) });
  // collar, buttons, hem
  g.with({ clip: shape }, () => { g.line([[x - 12, y - h + 23.5], [x, y - h + 26], [x + 12, y - h + 23.5]], { stroke: shade(look.cream, 0.2), thick: 4.6, cap: "butt" }).line([[x - 12, y - h + 26.2], [x, y - h + 28.7], [x + 12, y - h + 26.2]], { stroke: look.edge, width: 0.9 }); g.line([[x - 12, y - 8.4], [x + 12, y - 8.4]], { stroke: shade(coat, -0.4), width: 1 }); });
  for (const z of [36, 47, 58]) g.circle([x, y - h + z], 1.5, { fill: shade(look.cream, 0.1), stroke: look.edge, width: 0.8 });
  g.poly(shape, { stroke: look.edge, width: 1.1 });
}

/** The frame: two brass posts, a wooden rail 200 centimeters up, and iron feet under the plank. */
function posts(g, look, z) {
  const top = z.y(RAIL), y0 = -20;
  for (const k of [-1, 1]) {
    const x = k * (z.half + 4); g.shadow([x + 6, 17], 44, 11, 0.55);
    g.poly([[x - 22, 16], [x + 22, 16], [x + 15, 0], [x - 15, 0]], { fill: g.linear([x - 22, 0], [x + 22, 0], [[0, shade(look.iron, 0.1)], [0.3, shade(look.iron, 0.32)], [1, shade(look.iron, -0.35)]]), stroke: look.edge, width: 1.2 });
    g.line([[k * z.post, y0], [k * z.post, top]], { stroke: look.edge, thick: 8 + 2.4 * g.px, cap: "butt" }).line([[k * z.post, y0], [k * z.post, top]], { stroke: shade(look.brass, -0.08), thick: 8, cap: "butt" }).line([[k * z.post - 1.7, y0], [k * z.post - 1.7, top]], { stroke: shade(look.brass, 0.6), thick: 1.8, cap: "butt" });
  }
}
function rail(g, look, z) {
  const top = z.y(RAIL), a = -z.post - 15, b = z.post + 15;
  g.poly([[a, top - 11], [b, top - 11], [b, top - 18], [a, top - 18]], { fill: shade(look.wood, 0.34), stroke: look.edge, width: 1.2 }).rect(a, top - 11, b - a, 11, { fill: look.wood, stroke: look.edge, width: 1.2 });
  g.line([4, 8].map((h, j) => range(41, (i) => [lerp(a + 2, b - 2, i / 40), top - 11 + h + Math.sin(i * 0.6 + j * 2) * 0.9])), { stroke: shade(look.wood, -0.28), width: 0.8, alpha: 0.5 });
}
const say = (r) => (Math.abs(r) < 0.005 ? "0" : (r < 0 ? "\u2212" : "") + (Math.abs(r) > 0.995 ? "1" : Math.abs(r).toFixed(2)));

export default {
  ask: "How can one number say how closely two things go together?",
  opening: { rod: 0, gaps: 0, num: 0, tint: 0, day: 0, gap: 0, wide: 0, guess: 0, spot: FOOT(FEET[ONE]), high: TALL[ONE] },
  frame: [-240, -312, 480, 340], tall: [-176, -500, 352, 536],
  title: { set: { rod: 1 }, room: [0.475, 0.075, 1.3, 0.905], frame: [-232, -316, 430, 330], tall: [-172, -512, 344, 548], tallRoom: [0, 0.085, 1, 0.66], at: "bl" },
  beats: [
    { say: "Twelve children stand in line. Each stands at the mark for the length of their own feet, in centimeters.", at: "l", set: {} },
    { say: "Bigger feet mostly come with a taller child, so the heads climb. A rod laid through them climbs too.", at: "tl", room: [0, 0.09, 1, 0.89], set: { rod: 1 }, frame: [-214, -261, 428, 215], tall: [-176, -498, 352, 530] },
    { say: "Up close, no head sits right on the rod. One is above it, the next is below.", at: "tl", room: [0, 0.14, 1, 1], set: { rod: 1, gaps: 1 }, frame: [-164, -217, 196, 105], tall: [-62, -434, 150, 240] },
    { say: "How tightly the heads follow the rod is called their correlation. If every head sat on it, the number would be 1. These children score 0.89.", at: "l", set: { rod: 1, num: 1 }, frame: [-240, -366, 480, 392], tall: [-176, -560, 352, 592] },
    { say: "The strings mark the average height and the average foot. Red is above average on both, or below on both, and pushes the number up. Blue is above on one and below on the other, and pulls it down.", at: "l", set: { rod: 1, num: 1, tint: 1 } },
    { say: "Line them up by birthday, and the number drops to 0.", size: "l", at: "r", room: [0.02, 0.08, 0.61, 0.96], set: { rod: 1, num: 1, tint: 1, day: 1 } },
    { say: "The day of the month a child was born says nothing about height, so the heads follow no line. What the reds push up, the blues pull back down.", at: "l", room: [0.385, 0, 1.04, 1], set: { rod: 1, num: 1, tint: 1, day: 1 }, frame: [-224, -300, 305, 270], tall: [-160, -480, 210, 330], tallRoom: [0, 0.08, 1, 0.86] },
    { say: "A steep rod does not score more. Spread the line out and the rod lies flatter, but the heads keep as close to it as before. Still 0.89.", at: "tl", set: { rod: 1, num: 1, wide: 1 }, frame: [-364, -366, 728, 392], tall: [-256, -566, 512, 604], tallRoom: [0.06, 0.21, 0.94, 0.9] },
    { say: "Now stand them by the gap above their heads. The taller the child, the smaller the gap. Every head is on the rod, and the rod falls, so the number is minus 1.", at: "l", set: { rod: 1, num: 1, gap: 1, gaps: 1 }, frame: [-240, -366, 480, 392], tall: [-176, -560, 352, 592] },
    { say: "This is what the number is for. A new child has feet 26.5 centimeters long. The heads keep close to the rod, so the rod can guess the height: 165, give or take 12.", at: "r", set: { rod: 1, guess: 1, wide: 5.2 }, frame: [344, -272, 330, 306], tall: [200, -474, 310, 506] },
  ],
  play: { say: "Drag the child with the ring. That one child can pull the number below 0.4. Find the spot.", at: "r", set: { rod: 1, num: 1, tint: 1, guess: 0, gaps: 0, wide: 0 }, frame: [-240, -366, 480, 392], tall: [-173, -560, 352, 592], tallRoom: [0, 0.065, 1, 0.765] },
  handles: [{ keys: ["spot", "high"], ranges: [[0, 1], [70, 196]], label: ["Length of the child's feet", "Height of the child, in centimeters"], from: 11, keeps: true,
    value: (s) => { const all = range(N, (i) => child(s, i)), c = all[ONE], r = say(fit(all.map((k) => [k.u, k.h])).r).replace("\u2212", "minus "); return `${Math.round(c.h)} centimeters tall, ${s.day > 0.5 ? `standing at day ${Math.round(c.u * 30)}` : `with feet of ${(15 + 15 * c.u).toFixed(1)} centimeters`}, and the number is ${r}`; },
    at: (s, env) => { const z = size(s, env.tall), c = child(s, ONE); return [z.x(c.u), z.y(c.h) + R - c.lift]; },
    drag: (p, s, env) => { const z = size(s, env.tall), rest = child({ ...s, spot: FOOT(FEET[ONE]) }, ONE).u; return { spot: p[0] / z.wide + 0.5 - rest + FOOT(FEET[ONE]), high: (-STAND - (p[1] - R)) / z.up }; } }],
  choices: true, buttons: [{ name: "feet", label: "Line up by feet", from: 11, lasts: 1, set: { day: 0 } }, { name: "born", label: "Line up by birthday", from: 11, lasts: 1, set: { day: 1 } }],
  thumb: 2, strip: [2, 3, 5, 6],
  draw(g, s, env) {
    const { look, tall } = env, z = size(s, tall), all = range(N, (i) => child(s, i)), at = (c) => [z.x(c.u), z.y(c.h) + R - c.lift - c.back * 0.4], heads = all.map(at);
    const line = fit(all.map((c, i) => [heads[i][0], c.h])), cm = (x) => line.y(x), on = (x) => [x, z.y(cm(x)) + R], agree = (c, i) => (heads[i][0] - line.mid[0]) * (c.h - line.mid[1]) >= 0;
    posts(g, look, z);
    // the plank is a ruler: centimeters of foot, days of the month, or the gap overhead
    const plank = { at: [0, 0], tilt: 0, pad: 30 }; beam(g, look, { ...plank, from: 15, to: 30, pivot: 22.5, step: z.wide / 15, every: 5 });
    for (const [a, o] of [[phase(s.wide, 4, 5), { from: 15, to: 30, pivot: 22.5, step: z.wide / 15, every: 1 }], [phase(s.day, 0.35, 0.65), { from: 0, to: 30, pivot: 15, step: z.wide / 30, every: 10 }], [phase(s.gap, 0.35, 0.65), { from: 0, to: 110, pivot: 55, step: z.wide / 110, every: 50 }]]) if (a > 0) g.with({ alpha: a }, () => beam(g, look, { ...plank, ...o }));
    // the average child: a string across, and a plumb line down
    if (s.tint > 0) g.with({ alpha: s.tint }, () => { const y = on(line.mid[0])[1], x = line.mid[0]; g.line([[-z.post, y], [z.post, y]], { stroke: look.iron, thick: 1.6 }).line([[x, z.y(RAIL)], [x, -STAND - 13]], { stroke: look.iron, thick: 1.6 }).poly([[x - 4.5, -STAND - 16], [x + 4.5, -STAND - 16], [x + 3.4, -STAND - 9], [x, -STAND], [x - 3.4, -STAND - 9]], { fill: look.brass, stroke: look.edge, width: 1 }); });
    const order = [...all].sort((a, b) => b.back - a.back || a.u - b.u);
    for (const c of order) { const [x] = heads[c.i], y = -STAND - c.back * 0.4; g.shadow([x + 3, y], 15, 4.6, 0.5 * (1 - c.lift / 40)); }
    const coats = [look.cream, mix(look.glass, look.cream, 0.35), mix(look.ochre, look.cream, 0.6), mix(look.wood, look.cream, 0.55)], show = (c) => { const [x, y] = heads[c.i]; body(g, look, x, y - R + c.h * z.up, c.h * z.up, FEET[c.i], coats[c.i % 4]); };
    order.forEach(show);
    // a child who has not been measured yet: feet known, height guessed from the rod
    const newX = z.x(FOOT(26.5)), newP = on(newX), miss = Math.sqrt(mean(all.map((c, i) => (c.h - cm(heads[i][0])) ** 2))) * z.up;
    if (s.guess > 0) { const w = (k) => [[newX + k * 11, -STAND], [newX + k * 9, -STAND - 50], [newX + k * 9, newP[1] + 26], [newX + k * 8, newP[1] + 13], [newX + k * 3.6, newP[1] + 9]]; g.with({ alpha: s.guess }, () => { shoes(g, look, newX, -STAND, 26.5); g.poly([...w(-1), ...w(1).reverse()], { fill: alpha(look.cream, 0.6), stroke: look.edge, width: 1.4, dash: [4, 5] }); }); }
    if (s.rod > 0) { const X = z.post, a = clampTo(on(-X), on(X), z), b = clampTo(on(X), on(-X), z), e = [lerp(a[0], b[0], s.rod), lerp(a[1], b[1], s.rod)]; rod(g, look, a, e); }
    if (s.gaps > 0) for (const c of all) { const p = heads[c.i], q = s.gap > 0.5 ? [p[0], z.y(RAIL)] : on(p[0]), len = Math.abs(p[1] - q[1]); if (len > 3) g.line([p, [q[0], lerp(p[1], q[1], s.gaps)]], { stroke: look.edge, thick: 1.5, alpha: s.gaps * 0.85, dash: s.gap > 0.5 ? [1, 5] : undefined }); }
    for (const c of order) dot(g, look, heads[c.i], { color: mix(look.red, agree(c, c.i) ? look.red : look.blue, s.tint) });
    if (s.guess > 0) { dot(g, look, newP, { ghost: true, alpha: s.guess }); g.with({ at: [newX + 14, newP[1]], rot: Math.PI / 2 }, () => caliper(g, look, [-miss, 0], [miss, 0], { drop: 12, alpha: s.guess })); }
    rail(g, look, z);
    if (s.num > 0) { const p = [z.post, z.y(RAIL) - 17], h = 32; pin(g, look, p, { h, r: 25, alpha: s.num }); g.type(say(line.r), [p[0], p[1] - h + 1], 18, { weight: 600, fill: look.edge, alpha: s.num }); }
  },
  notes: {
    answer: "Correlation is a number from minus 1 to 1 that says how tightly dots follow a straight line. Dots that are above average on both measurements, or below on both, push it up. Dots that are above on one and below on the other pull it down. When the two cancel, it is 0.",
    meet: [["Weather forecasts", "A forecast is scored by how closely it followed the weather that came. Correlation is one of the usual scores."], ["Twins", "Researchers compare how alike identical twins and other twins are, using correlation, to judge how much of a trait is inherited."], ["Old instruments", "When a new thermometer replaces an old one, both run side by side. A correlation close to 1 says that they rise and fall together, even if one always reads 2 degrees too high."]],
    number: ["0", "A correlation of 0 rules out a straight line and nothing else. Dots in a ring or a deep U have a clear pattern and can still score 0."],
    wrong: ["A strong correlation means a steep line.", "It means a tight one. Measure the feet in inches and the rod tilts differently, but the number stays the same."],
    about: { name: "Correlation", wiki: "https://en.wikipedia.org/wiki/Correlation" }, see: ["statistics/confounding", "statistics/simpsons-paradox"],
  },
};
/** Keep the end of the rod inside the frame, sliding it along the rod if it would poke through. */
function clampTo(a, b, z) {
  const y = clamp(a[1], z.y(RAIL) + 6, -STAND - 6); if (y === a[1] || a[1] === b[1]) return a;
  return P(a, b, part(y, a[1], b[1]));
}
