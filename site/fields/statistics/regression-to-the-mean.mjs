// Twelve paper planes on a deck of twelve planks. Every flight is part folds, which come back, and part luck, which does not.
// The longest and shortest flights are painted red and blue, and thrown again.
import { TAU, clamp, gauss, hash, lerp, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space, turned } from "../../engine/solid.mjs";
import { dot, mean, sd } from "./parts.mjs";

const N = 12, GAP = 30, BACK = -62, HALF = N * GAP / 2, RAIL = HALF + 19;
const meter = (tall) => (tall ? 34 : 26); // one meter in units. On a phone the planks are longer and seen from higher up, so that they fill the screen
const sight = (s, tall) => ({ yaw: tall ? s.yaw - s.stand : s.yaw, pitch: tall ? lerp(s.tilt, 80, s.steep) : s.tilt });
const even = (v) => { const m = mean(v), s = sd(v); return v.map((x) => (x - m) / s); }, draws = (seed) => range(N, (i) => gauss(i, seed));
// How good each plane's folds are, and its luck on the first and second throw. In spreads from the average.
const FOLDS = even(draws(20866)), LUCK1 = even(draws(17303)), LUCK2 = even(draws(2183)), AVERAGE = 9, SPREAD = 2.1;
const usual = (i, share) => AVERAGE + SPREAD * Math.sqrt(1 - share) * FOLDS[i];
/** Where every plane lands, in meters. share is how much of the difference between flights is luck, from 0 to 1. */
const landings = (luck, share) => range(N, (i) => usual(i, share) + SPREAD * Math.sqrt(share) * luck[i]);
const ranked = (far) => [...far.keys()].sort((a, b) => far[b] - far[a]);
const lane = (i) => (i - (N - 1) / 2) * GAP;
const FIRST = landings(LUCK1, 0.55), SECOND = landings(LUCK2, 0.55), STAR = ranked(FIRST)[0], BEST = ranked(FOLDS)[0], MANY = range(20, (i) => usual(STAR, 0.55) + SPREAD * Math.sqrt(0.55) * clamp(gauss(i, 77), -2.1, 2.1));
/** A camera frame centered on a point of the deck. */
const around = (yaw, tilt, at, width, height) => { const [x, y] = space({ look: {} }, { yaw, pitch: tilt }).p(at); return [x - width / 2, y - height / 2, width, height]; };

const PARTS = [["keel", [0, 0, 0], [0, -33, -8], [0, -39, 2]], ["left", [0, 0, 0], [-2, -39, 2], [-14.5, -36, 5]], ["right", [0, 0, 0], [14.5, -36, 5], [2, -39, 2]]];
/** A paper dart. nose is where its tip is, dive its angle to the ground, head the way it points, roll its lean. */
function plane(g, look, w, nose, { dive = 0, head = 0, roll = 0, color, alpha = 1, ghost = false }) {
  if (alpha < 0.01) return;
  const spin = (p) => { const q = turned(p, [["y", roll], ["x", dive], ["z", head]]); return [q[0] + nose[0], q[1] + nose[1], q[2] + nose[2]]; }, flat = (p) => w.p([p[0] + p[2] * 0.35, p[1] - p[2] * 0.18, 0.5]);
  const pts = PARTS.map(([name, ...t]) => [name, t.map(spin)]), rim = [[0, 0, 0], [-14.5, -36, 5], [0, -39, 2], [14.5, -36, 5]].map(spin);
  if (ghost) return void g.poly(rim.map(w.p), { fill: mix(look.cream, color, 0.2), alpha: alpha * 0.55 }).poly(rim.map(w.p), { stroke: look.edge, width: 1.3, dash: [4, 4], alpha });
  g.poly(rim.map(flat), { fill: look.shadow, alpha: 0.32 * alpha * clamp(1.15 - nose[2] / 260) });
  g.with({ alpha }, () => {
    for (const [name, t] of pts) { const c = name === "keel" ? shade(color, -0.35) : name === "left" ? shade(color, 0.12) : shade(color, -0.12); g.poly(t.map(w.p), { fill: c, stroke: look.edge, width: 1.1 }); }
    for (const [, [a, b, c]] of pts.slice(1)) g.line([w.p(a), w.p([(b[0] + c[0]) / 2, (b[1] + c[1]) / 2, (b[2] + c[2]) / 2])], { stroke: shade(color, -0.4), width: 0.9, alpha: 0.7 });
  });
}

const TOP = [-200, -515, 420, 590], DOWN = { yaw: 0, tilt: 50, steep: 1, stand: 0 };
export default {
  ask: "Why does a record day so often come before an ordinary one?",
  opening: { ...DOWN, go: 1, again: 0, tint: 0, marks: 0, luck: 0, pins: 0, many: 0, share: 0.55 },
  frame: [-188, -322, 400, 372], tall: TOP,
  title: { set: { yaw: -34, tilt: 27, steep: 0.3, go: 0.4 }, room: [0, 0, 1, 1], frame: [-372, -196, 500, 312], tall: around(-34, 43, [-20, 250, 0], 380, 470), at: "bl" },
  beats: [
    { say: "Twelve children each fold a paper plane and throw it.", at: "l", set: { yaw: 26, tilt: 40, steep: 0.6 }, frame: around(26, 40, [-30, 185, 0], 470, 350), tall: around(26, 64, [10, 240, 0], 440, 640) },
    { say: "The three longest flights get a cheer. We paint those planes red. The three shortest get a scolding. We paint those blue.", at: "l", set: { tint: 1 }, frame: [-188, -322, 400, 372], tall: TOP },
    { say: "Everyone throws again. All three red planes land shorter, as if the cheer had spoiled them. All three blue ones fly farther, as if the scolding had helped.", at: "r", set: { tint: 1, again: 1 }, frame: [-206, -334, 446, 396], tall: TOP },
    { say: "The planes heard neither the cheer nor the scolding. They are paper.", size: "l", at: "bl", set: { yaw: 58, tilt: 15, steep: 0.25, tint: 1, again: 1 }, room: [0, 0, 1, 0.68], frame: around(58, 15, [lane(1), 9.2 * 26 - 20, 6], 190, 86), tall: around(58, 31, [lane(1.4), 9.2 * 34 + 2, 0], 124, 200) },
    { say: "Throw the longest flyer twenty times and mark each landing with a bead. Its folds set the usual distance, the brass bar. Luck does the rest: a puff of air, a slip of the hand.", at: "tr", set: { yaw: 58, tilt: 50, steep: 0.4, stand: 32, tint: 1, again: 1, many: 1, marks: 1 }, room: [0, 0, 1, 1], frame: around(58, 50, [lane(STAR), 6.8 * 26, 0], 400, 250), tall: around(26, 62, [lane(STAR), 7.4 * 34, 0], 290, 500) },
    { say: "Give every plane its own brass bar and look at the first throw again. The yellow ribbon is its luck. The three longest flights had good folds, and good luck on top.", at: "l", set: { yaw: 12, tilt: 46, tint: 1, marks: 1, luck: 1 }, frame: around(12, 46, [-34, 240, 0], 392, 262), tall: TOP },
    { say: "On the next throw the folds come back. The luck starts over. So the planes at the two ends, sent there partly by luck, land closer to the middle.", at: "r", set: { yaw: -18, tilt: 44, steep: 0.8, tint: 1, marks: 1, luck: 1, again: 1 }, frame: [-184, -348, 540, 404], tall: around(-18, 73, [10, 240, 0], 430, 640) },
    { say: "Nothing pulled them there. The twelve flights are as scattered as before, with other planes in front. That is regression to the mean: an extreme is part luck, and luck rarely repeats.", at: "l", set: { yaw: 40, tilt: 32, steep: 0.44, tint: 1, again: 1 }, frame: around(40, 32, [-60, 235, 0], 425, 262), tall: around(40, 53, [10, 240, 0], 430, 600) },
  ],
  play: { say: "The red bead marks the average of the red planes, and the dotted circle is where it was. Throw again, and it falls short nearly every time. Drag the ringed brass bar to find the one setting where it never does.", at: "l", set: { ...DOWN, tint: 1, marks: 1, luck: 1, again: 1, pins: 1 }, frame: [-196, -322, 420, 414], tall: [-200, -540, 420, 612] },
  handles: [{ key: "share", min: 0, max: 1, step: 0.01, label: "How much of the difference between flights is luck", value: (s) => { const one = landings(LUCK1, s.share), two = landings(LUCK2, s.share), top = ranked(one).slice(0, 3), m = (far) => mean(top.map((i) => far[i])).toFixed(1); return s.share < 0.005 ? `No luck at all, so the red planes average ${m(one)} meters on every throw` : `Luck makes ${Math.round(100 * s.share)} percent of the difference. The red planes average ${m(one)} meters, then ${m(two)}`; }, from: 9, at: (s, env) => space(env, sight(s, env.tall)).p([lane(BEST), usual(BEST, s.share) * meter(env.tall), 7]) }],
  buttons: [{ name: "toss", label: "Throw again", from: 9, lasts: 3 }],
  thumb: 3, strip: [2, 3, 5, 7],
  draw(g, s, env) {
    const { look, tall } = env, M = meter(tall), END = 15.2 * M, w = space(g, sight(s, tall)), tossed = Number.isFinite(env.since.toss ?? Infinity), first = landings(LUCK1, s.share), order = ranked(first), top = order.slice(0, 3), low = order.slice(-3);
    const next = landings(tossed ? draws(Math.round((env.t - env.since.toss) * 1000)).map((v) => clamp(v, -2.2, 2.2)) : LUCK2, s.share);
    const paint = (i) => mix(look.cream, top.includes(i) ? look.red : low.includes(i) ? look.blue : look.cream, s.tint);
    // ---- the deck. When one plane is thrown many times, the other planks slide away
    const many = s.many, X = (i) => lane(i) + (i - STAR) * 640 * many, edgeOf = (x, y, z = 0) => w.p([x, y, z]), slab = (x0, x1, y0, y1, z = 0) => [edgeOf(x0, y0, z), edgeOf(x1, y0, z), edgeOf(x1, y1, z), edgeOf(x0, y1, z)], L = lane(STAR), wide = lerp(HALF + 31, 46, many), solo = clamp(1 - many * 12);
    g.poly(slab(-HALF + 12, RAIL + 34, BACK - 16, END - 18, -40), { fill: look.shadow, alpha: 0.2 * clamp(1 - many * 3) }); g.with({ alpha: 0.2 * many }, () => g.poly(slab(L + 6, L + 40, BACK + 16, END + 26, -40), { fill: look.shadow }));
    for (const y of [30, END - 55]) w.box({ at: [lerp(6, L, many), y, -30], size: [2 * wide, 20, 20], color: look.iron, layer: -3 });
    if (solo > 0) w.face([[-HALF + 2, BACK + 1, -1], [HALF - 2, BACK + 1, -1], [HALF - 2, END - 1, -1], [-HALF + 2, END - 1, -1]], { fill: shade(look.wood, -0.66), layer: -2.5, alpha: solo, edge: null });
    range(N, (i) => w.box({ at: [X(i), (END + BACK) / 2, -10], size: [GAP - 2, END - BACK, 10], color: shade(look.wood, 0.1 + 0.13 * (hash(i, 5) - 0.5)), layer: -2 }));
    const rail = RAIL + 1600 * many; w.box({ at: [rail, (END + BACK) / 2, -10], size: [28, END - BACK, 13], color: look.cream, layer: -2 });
    w.done();
    w.decal([0, 0, 0], [1, 0, 0], [0, -1, 0], () => {
      for (let i = 0; i < N; i++) {
        const x = X(i); g.line(range(3, (k) => range(9, (j) => [x - 8 + k * 8 + Math.sin(j * 1.3 + i * 2 + k) * 1.1, -lerp(BACK + 5, END - 5, j / 8)])), { stroke: shade(look.wood, -0.22), width: 0.8, alpha: 0.35 });
        for (const y of [BACK + 7, END - 7]) for (const k of [-8, 8]) g.dot([x + k, -y], 1.3, shade(look.iron, -0.1));
        for (const m of [0, 5, 10]) g.rect(x - GAP / 2 + 1, -m * M - (m ? 0.8 : 1.6), GAP - 2, m ? 1.6 : 3.2, { fill: look.cream, alpha: m ? 0.8 : 1 });
      }
      for (const m of [5, 10]) g.type(String(m), [L + 8, -m * M - 8], 10, { fill: look.cream, weight: 600, alpha: many });
    }).done();
    w.decal([rail, 0, 3], [1, 0, 0], [0, -1, 0], () => {
      for (let m = 0; m <= 15; m++) g.line([[-14, -m * M], [m % 5 ? -8 : -3, -m * M]], { stroke: look.edge, width: m % 5 ? 0.9 : 1.5 });
      for (const m of [5, 10, 15]) g.type(String(m), [5, -m * M + (m === 15 ? 5 : 0)], 13, { fill: look.edge, weight: 600 }); g.type("METERS", [5, -2.4 * M], 7.5, { fill: look.edge, weight: 600, track: 1.2, rot: -Math.PI / 2 });
    }).done();
    // ---- flights
    const toss = tossed ? env.since.toss : 0, a = tossed ? 1 : s.again, turn2 = tossed ? clamp(toss / 2) : clamp((s.again - 0.12) / 0.88);
    const rows = range(N, (i) => {
      const late = 0.22 * hash(i, 9), u1 = clamp((s.go * 1.22 - late)), u2 = clamp(turn2 * 1.22 - late), second = a > 0.001;
      const fly = (u, far, k) => { const e = u * (1.35 - 0.35 * u), y = lerp(-6, far * M, e), H = 74 + 34 * hash(i, 11 + k), h = H * Math.sin(Math.PI * u ** 0.8), dh = (H * (Math.sin(Math.PI * Math.min(1, u + 0.01) ** 0.8) - Math.sin(Math.PI * u ** 0.8))) / 0.01 / (far * M); return { nose: [X(i), y, 3 + h], dive: u >= 1 ? -3 : clamp(Math.atan(dh) * 57, -38, 42), head: (hash(i, 13 + k) - 0.5) * 16 * u, roll: u >= 1 ? 0 : Math.sin(u * TAU + i) * 9 }; };
      return { i, second, one: fly(u1, first[i], 0), two: fly(u2, next[i], 1), far: second ? next[i] : first[i], u2 };
    });
    for (const r of [...rows].sort((p, q) => q.two.nose[1] - p.two.nose[1])) if (r.second) plane(g, look, w, r.one.nose, { ...r.one, color: paint(r.i), ghost: true, alpha: clamp(a * 8) * (top.includes(r.i) || low.includes(r.i) ? 0.9 : 0) * clamp(s.tint) * clamp(1 - many * 2) });
    if (many > 0.01) MANY.forEach((far, k) => { const p = clamp((many - 0.5) * 44 - k); if (p > 0) { const q = edgeOf(L + (hash(k, 21) - 0.5) * 17, far * M, 4); g.shadow([q[0] + 1.5, q[1] + 2.5], 6, 4, 0.5 * p); dot(g, look, [q[0], q[1] - 60 * (1 - p) ** 2], { r: tall ? 6.5 : 5.5, color: look.red, alpha: p }); } });
    const order2 = [...rows].sort((p, q) => w.depth((q.second ? q.two : q.one).nose) - w.depth((p.second ? p.two : p.one).nose));
    const show = (r) => {
      const f = r.second ? r.two : r.one, fade = r.i === STAR ? clamp(1 - many * 2) : 1; if (r.second && a < 0.12) plane(g, look, w, r.one.nose, { ...r.one, color: paint(r.i), alpha: (1 - a / 0.12) * fade });
      plane(g, look, w, f.nose, { ...f, color: paint(r.i), alpha: (r.second ? (tossed ? clamp(toss * 5) : clamp((a - 0.02) / 0.1)) : 1) * fade });
    }, high = (r) => (r.second ? r.two : r.one).nose[2] > 12;
    order2.filter((r) => !high(r)).forEach(show);
    // ---- the brass bar over each plank: where the folds alone would take that plane. A lucky one slides out under it
    if (s.marks > 0.01) for (let i = 0; i < N; i++) { const y = usual(i, s.share) * M; for (const k of [-1, 1]) w.box({ at: [X(i) + k * (GAP / 2 - 3), y, 0], size: [3, 5, 5], color: shade(look.brass, -0.2), alpha: s.marks, layer: -1 }); w.box({ at: [X(i), y, 5], size: [GAP - 3, 4.5, 2], color: look.brass, alpha: s.marks }); }
    w.done();
    order2.filter(high).forEach(show);
    // ---- the luck of the throw that is showing: a ribbon from the brass bar to the nose
    if (s.luck > 0.01) for (const r of rows) {
      const y0 = usual(r.i, s.share) * M, y1 = lerp(first[r.i], next[r.i], r.second ? clamp((r.u2 - 0.85) / 0.15) : 0) * M, k = s.luck * (r.second ? Math.max(clamp(1 - a * 8), clamp((r.u2 - 0.85) / 0.15)) : 1), up = y1 > y0, z = 8;
      const seen = clamp((Math.abs(y1 - y0) - 7) / 5); if (seen > 0) g.poly([edgeOf(X(r.i) - 3, y0 + (up ? 2 : -2), z), edgeOf(X(r.i) + 3, y0 + (up ? 2 : -2), z), edgeOf(X(r.i) + 3, y1 + (up ? -5 : 5), up ? 5 : z), edgeOf(X(r.i), y1, up ? 4 : z), edgeOf(X(r.i) - 3, y1 + (up ? -5 : 5), up ? 5 : z)], { fill: shade(look.ochre, 0.22), stroke: look.edge, width: 1, alpha: k * seen });
    }
    // ---- beads on the cream rail: the average of the red three and of the blue three
    if (s.pins > 0.01) for (const [list, color] of [[top, look.red], [low, look.blue]]) {
      const was = mean(list.map((i) => first[i])), now = mean(list.map((i) => next[i])), k = clamp((turn2 - 0.8) / 0.2), at = (m) => edgeOf(RAIL - 9, m * M, 10);
      dot(g, look, at(was), { r: 6.5, ghost: true, alpha: s.pins * k }); dot(g, look, at(lerp(was, now, k)), { r: 6.5, color, alpha: s.pins, shadow: 1 });
    }
  },
  notes: {
    answer: "A record takes skill and good luck on the same day. The skill is still there the next day, but the luck starts over, and it is rarely that good twice. So the day after a record usually lands closer to the average, without anything having gone wrong.",
    meet: [["Flying school", "An instructor told the psychologist Daniel Kahneman that praise made his pilots worse and shouting made them better. He saw that very good and very bad flights are both usually followed by ordinary ones."], ["Second seasons", "The best new player of the year often has a more ordinary second season. Fans call it a slump. Part of that first season was luck."], ["Feeling better", "People see a doctor when they feel their worst. Many would feel better the next week with no treatment, so a fair test compares them with people who got none."]],
    number: ["1886", "The year Francis Galton published what he found in the heights of 928 grown children and their parents, sent in by their families. He called it regression towards mediocrity."],
    wrong: ["After a run of good luck, bad luck is due.", "Luck keeps no score. The next throw is as likely to be lucky as any other. It looks like a fall only because the last one was so unusually high."],
    about: { name: "Regression toward the mean", wiki: "https://en.wikipedia.org/wiki/Regression_toward_the_mean" }, see: ["statistics/correlation", "statistics/confounding"],
  },
};
