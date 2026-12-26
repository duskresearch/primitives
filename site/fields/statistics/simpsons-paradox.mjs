// Twelve beads that make one rising cloud from the front. Walk around, and they sit on two sheets of glass,
// a cold in front and the flu behind, and on each sheet the beads fall.
import { add, clamp, lerp, rad } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { R, dot, fit, mean } from "./parts.mjs";

// One person each: [spoonfuls of medicine, days in bed]
const COLD = [[3, 7], [4, 6], [4, 4], [5, 5], [6, 2]], FLU = [[12, 16], [13, 15], [13, 13], [14, 14], [14, 11], [15, 12], [17, 9]];
const U = 17, D = 92, BASE = 38, LIP = 9, WIDE = 164, HALF = 186, DEEP = D + 36; // one spoonful and one day are both 17 units long
const X = (dose) => (dose - 10) * U, rise = (tall) => (tall ? 24.5 : U), height = (tall) => (days) => BASE + LIP + days * rise(tall); // on a phone a day is drawn taller
const midOf = (list) => [mean(list.map((p) => p[0])), mean(list.map((p) => p[1]))], A = midOf(COLD), B = midOf(FLU);
/** The flu group, moved part of the way (0 to 1) to where the cold group is. */
const flu = (slide) => FLU.map(([x, y]) => [x - slide * (B[0] - A[0]), y - slide * (B[1] - A[1])]);
const lean = (s) => Math.min(s.tip, s.yaw * 0.68), view = (s) => ({ yaw: s.yaw, pitch: lean(s) }); // straight in front, you also look straight on
/** The ends of a rod that follows the best line through a list, a little past its beads and never under the board. */
function ends(list, pad) { const f = fit(list), xs = list.map((p) => p[0]), cut = (x) => { const y = f.y(x); return y < 0.7 ? [(0.7 - f.c) / f.k, 0.7] : [x, y]; }; return [cut(Math.min(...xs) - pad), cut(Math.max(...xs) + pad)]; }

function rod(g, look, a, b, color, r, grow = 1) {
  if (grow < 0.01) return; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], p = add(m, [a[0] - m[0], a[1] - m[1]], grow), q = add(m, [b[0] - m[0], b[1] - m[1]], grow);
  g.line([p, q], { stroke: look.edge, thick: 2 * r + 2.4 * g.px, cap: "round" }).line([p, q], { stroke: color, thick: 2 * r, cap: "round" }).line([add(p, [0, -r * 0.4]), add(q, [0, -r * 0.4])], { stroke: shade(color, 0.5), thick: r * 0.45, cap: "round" });
  for (const e of [p, q]) g.circle(e, r * 1.55, { fill: shade(color, 0.1), stroke: look.edge, width: 1.1 });
}

/** One sheet of glass standing at depth y. */
function sheet(g, look, w, y, z1, extra) {
  const T = 2.5, z0 = BASE + 2, slant = (z1 - z0) * 0.41, q = (x, z, d = -T) => w.p([x, y + d, z]), face = [q(-WIDE, z0), q(WIDE, z0), q(WIDE, z1), q(-WIDE, z1)], side = [q(WIDE, z0), q(WIDE, z0, T), q(WIDE, z1, T), q(WIDE, z1)], left = side.map((_, i) => q(-WIDE, i < 2 ? z0 : z1, i % 3 ? T : -T)), top = [q(-WIDE, z1), q(WIDE, z1), q(WIDE, z1, T), q(-WIDE, z1, T)];
  g.poly(face, { fill: alpha(look.glass, 0.17) }).poly(left, { fill: shade(look.glass, -0.25) }).poly(top, { fill: shade(look.glass, 0.35), stroke: look.edge, width: 0.8 });
  g.with({ clip: face }, () => { for (const [x, d] of [[-96, 34], [-48, 9], [96, 15]]) g.poly([q(x, z0), q(x + d, z0), q(x + d + slant, z1), q(x + slant, z1)], { fill: shade(look.cream, 0.6), alpha: 0.2 }); });
  g.poly(face, { stroke: shade(look.glass, -0.5), width: 1.3 });
  w.decal([0, y - T, 0], [1, 0, 0], [0, 0, -1], extra).done();
}
const beads = (g, look, w, Z, list, y, color) => { for (const [x, d] of list) { const p = w.p([X(x), y, Z(d)]); g.shadow(add(p, [3, 4]), R * 1.15, R * 1.1, 0.4); dot(g, look, p, { color }); } };

const FRONT = { yaw: 0, tip: 0 }, ROUND = { yaw: 66, tip: 19, tint: 1 };
export default {
  ask: "How can a medicine help every group and still look harmful overall?",
  opening: { yaw: 0, tip: 0, tint: 0, all: 0, part: 0, tag: 0, mids: 0, slide: 0, solo: 0 },
  frame: [-200, -384, 400, 410], tall: [-192, -520, 392, 540],
  title: { set: { ...ROUND, yaw: 38, all: 1, part: 0 }, room: [0.455, 0, 1.3, 1], frame: [-250, -410, 500, 496], tall: [-232, -556, 478, 640], tallRoom: [0, 0.07, 1, 0.8], at: "bl" },
  beats: [
    { say: "Twelve people were ill. Each bead is one of them. Farther right means more medicine. Higher up means more days in bed.", at: "l" },
    { say: "The beads climb. On the whole, people who took more medicine stayed in bed longer. It looks as if the medicine makes them worse.", at: "l", set: { all: 1 } },
    { say: "Now walk around to the side. The beads sit on two sheets of glass.", at: "l", set: { ...ROUND, all: 1 }, frame: [-226, -414, 452, 496], tall: [-196, -560, 392, 640] },
    { say: "The people in front had a cold. The people behind had the flu.", at: "l", set: { ...ROUND, yaw: 34, tag: 1 }, room: [0.33, 0, 1.12, 1.1], frame: [-215, -396, 430, 400], tall: [-224, -556, 448, 640] },
    { say: "Look at the flu alone. The more medicine they took, the sooner they got up.", at: "l", set: { ...FRONT, tint: 1, part: 1, tag: 1, solo: 1 }, room: [0, 0, 1, 1], frame: [-94, -360, 260, 162], tall: [-122, -524, 250, 400] },
    { say: "The cold alone does the same.", at: "r", set: { ...FRONT, tint: 1, part: 1, tag: 1, solo: -1 }, room: [0, 0, 1, 1], frame: [-175, -212, 260, 162], tall: [-176, -414, 262, 440] },
    { say: "The medicine helps with flu and with colds. Mix the two, and it looks harmful.", size: "l", at: "l", set: { ...FRONT, tint: 1, part: 1, all: 1 }, frame: [-200, -384, 400, 410], tall: [-192, -520, 392, 540] },
    { say: "The flu is worse. It keeps people in bed longer, and they are given more medicine for it. So the red group sits farther right and higher up.", at: "r", set: { ...FRONT, tint: 1, part: 1, all: 1, mids: 1 } },
    { say: "Pretend the flu were as mild as a cold, with the same small doses. Slide the red group over. The rising rod tips and falls.", at: "r", set: { ...ROUND, yaw: 28, part: 1, all: 1, slide: 1 }, room: [0, 0, 0.64, 1], frame: [-236, -408, 472, 482], tall: [-224, -556, 448, 640] },
    { say: "When the whole and its parts disagree this way, it is called Simpson's paradox. The rising rod was comparing flu with colds. The falling rods compare like with like.", at: "l", set: { ...ROUND, yaw: 40, part: 1, all: 1 }, frame: [-226, -414, 452, 496], tall: [-224, -556, 448, 640] },
  ],
  play: { say: "Turn the glass by its brass knob. Then slide the red group and find the place where the long rod lies flat.", at: "l", set: { ...ROUND, yaw: 30, part: 1, all: 1 }, frame: [-226, -408, 460, 490], tall: [-238, -556, 508, 640], tallRoom: [0, 0.065, 1, 0.8] },
  handles: [
    { key: "yaw", min: 0, max: 72, label: "How far around you stand, in degrees", value: (s) => (s.yaw < 4 ? "Straight in front, where the two sheets of glass look like one" : `${Math.round(s.yaw)} degrees around, with the cold in front and the flu behind`), from: 11, keeps: true, at: (s, env) => space(env, view(s)).p([HALF + 13, -DEEP, BASE / 2]) },
    { key: "slide", min: 0, max: 1, step: 0.01, label: "How far the flu group is moved toward the cold group", value: (s) => { const k = fit([...COLD, ...flu(s.slide)]).k; return `The flu group is ${Math.round(100 * s.slide)} percent of the way to the cold group, and the long rod ${Math.abs(k) < 0.07 ? "lies flat" : k > 0 ? "climbs" : "falls"}`; }, from: 11, keeps: true, at: (s, env) => { const [x, y] = midOf(flu(s.slide)); return space(env, view(s)).p([X(x), D, height(env.tall)(y)]); } },
  ],
  thumb: 10, strip: [2, 3, 7, 10],
  draw(g, s, env) {
    const { look } = env, w = space(g, view(s)), red = flu(s.slide), all = [...COLD, ...red], tone = (c) => mix(look.wood, c, clamp(s.tint)), blueInk = shade(look.blue, 0.05), top = BASE, Z = height(env.tall), tip = Z(18.4), here = (k) => clamp(1 + k * s.solo), ink = { fill: look.edge, weight: 600, alpha: clamp((64 - s.yaw) / 10) }; // here: a group is hidden while the other is looked at alone. ink: the lettering goes when it is seen too much from the side
    // ---- the board
    g.shadow(add(w.p([0, 0, 0]), [14, 6]), lerp(250, 270, s.yaw / 60), 14 + 130 * Math.sin(rad(lean(s))), 0.5);
    w.box({ size: [2 * HALF, 2 * DEEP, BASE], color: look.wood });
    w.cylinder({ at: [HALF, -DEEP, BASE / 2], r: 9, h: 13, axis: "x", color: look.brass, layer: 1 });
    w.decal([0, -DEEP, 0], [1, 0, 0], [0, 0, -1], () => {
      for (let i = 1; i < 20; i++) g.line([[X(i), -BASE], [X(i), -BASE + (i % 5 ? 5 : 9)]], { stroke: look.edge, width: i % 5 ? 0.9 : 1.4 });
      for (const n of [5, 10, 15]) g.type(String(n), [X(n), -BASE + 16], 12, ink);
      g.type("SPOONFULS OF MEDICINE", [0, -7.5], 10, { ...ink, track: 1.2 });
    }, { layer: 1 });
    w.done();
    for (const y of [D, 0, -D]) w.box({ at: [0, y, top], size: [2 * WIDE + 12, y ? 15 : 7, y ? LIP : 1.5], color: y ? look.brass : shade(look.wood, -0.5) });
    w.done();
    // ---- the flu, behind
    sheet(g, look, w, D, tip, () => g.type("FLU", [X(env.tall ? 4.7 : 7.4), -Z(15.4)], 30, { fill: look.red, weight: 600, track: 2, alpha: s.tag * here(1) }));
    const line = (list, y, pad) => ends(list, pad).map(([a, b]) => w.p([X(a), y, Z(b)]));
    if (here(1) > 0) g.with({ alpha: here(1) }, () => { rod(g, look, ...line(red, D - 3, 1), tone(look.red), 2.6, s.part); beads(g, look, w, Z, red, D, tone(look.red)); });
    if (s.mids > 0.01) g.ellipse(w.p([X(B[0] - s.slide * (B[0] - A[0])), D, Z(B[1] - s.slide * (B[1] - A[1]))]), 62, (62 * rise(env.tall)) / U, { stroke: look.red, width: 1.6, dash: [5, 6], alpha: s.mids });
    // ---- the rod through all twelve: it turns on a post at their average, which every best line passes through
    if (s.all > 0.01) {
      const [mx, my] = midOf(all), foot = w.p([X(mx), 0, top]), head = w.p([X(mx), 0, Z(my)]), [a, b] = line(all, 0, 1.6), near = (q) => [lerp(head[0], q[0], s.all), lerp(head[1], q[1], s.all)];
      g.with({ alpha: clamp(s.all * 3) }, () => {
        g.line([foot, head], { stroke: look.edge, thick: 5 + 2 * g.px, cap: "butt" }).line([foot, head], { stroke: look.iron, thick: 5, cap: "butt" }).ellipse(foot, 11, 2 + 11 * Math.sin(rad(lean(s))), { fill: look.iron, stroke: look.edge, width: 1 });
        rod(g, look, near(a), near(b), look.brass, 4.4); g.circle(head, 8, { fill: shade(look.brass, 0.25), stroke: look.edge, width: 1.2 }).circle(head, 2.6, { fill: look.iron });
      });
    }
    // ---- the cold, in front
    sheet(g, look, w, -D, tip, () => {
      for (let i = 1; i < 18; i++) g.line([[-WIDE, -Z(i)], [-WIDE + (i % 5 ? 5 : 10), -Z(i)]], { stroke: look.edge, width: i % 5 ? 0.8 : 1.3, alpha: 0.8 });
      for (const n of [5, 10, 15]) g.type(String(n), [-WIDE + 18, -Z(n)], 12, ink);
      g.type("DAYS IN BED", [-WIDE + 14, -Z(12.5)], env.tall ? 11 : 9.2, { ...ink, track: env.tall ? 1.2 : 0.7, rot: -Math.PI / 2 });
      g.type("COLD", [X(11.6), -Z(7.4)], 30, { fill: blueInk, weight: 600, track: 2, alpha: s.tag * here(-1) });
    });
    if (here(-1) > 0) g.with({ alpha: here(-1) }, () => { rod(g, look, ...line(COLD, -D - 3, 1), tone(look.blue), 2.6, s.part); beads(g, look, w, Z, COLD, -D, tone(look.blue)); });
    if (s.mids > 0.01) g.ellipse(w.p([X(A[0]), -D, Z(A[1])]), 54, (54 * rise(env.tall)) / U, { stroke: look.blue, width: 1.6, dash: [5, 6], alpha: s.mids });
  },
  notes: {
    answer: "The two groups started from different places. The flu patients were sicker, so they stayed in bed longer and were given more medicine. Mixing them with the cold patients made more medicine line up with more days in bed. Inside each group, more medicine went with fewer days.",
    meet: [["Baseball", "David Justice had a better batting average than Derek Jeter in 1995, and again in 1996. Over both years together Jeter did better, because he came to bat mostly in the year when both hit well."], ["Kidney stones", "One treatment did better on small stones and better on large ones, yet worse overall. Doctors had used it mostly on the large, difficult stones."], ["Penguin beaks", "Across three species in Antarctica, longer beaks seem to be shallower. Within each species, longer beaks are deeper."]],
    number: ["44 to 35", "Of every 100 men and 100 women who applied to graduate school at Berkeley in 1973, this many got in. Inside most departments the gap was small or favored women, who had applied more often to the departments that turned most people away."],
    wrong: ["Splitting the data into groups always gives the truer answer.", "It depends on what the groups are. Split by something that came first, such as the illness. Splitting by something the medicine itself changed can mislead you as badly."],
    about: { name: "Simpson's paradox", wiki: "https://en.wikipedia.org/wiki/Simpson%27s_paradox" }, see: ["statistics/confounding", "statistics/correlation"],
  },
};
