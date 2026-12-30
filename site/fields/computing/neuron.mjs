import { clamp, lerp, part, phase, polar, rad, range, smooth } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { shade } from "../../engine/color.mjs";
import { bit, fork, rail, tile } from "./parts.mjs";
import { ANIMALS, NAMES } from "./_neuron.mjs";

// The neuron is a balance. Every disc is equally heavy, so its pull is its distance from the middle: that distance is its weight.
// The beam therefore adds up the clues by itself, and it can only stop in one of two places.
const TIP = 7; // how far the beam tips, in degrees
const CLUES = [{ key: "flies", name: "Flies", w: 1, step: 0 }, { key: "beak", name: "Beak", w: 2, step: 1 }, { key: "feathers", name: "Feathers", w: 3, step: 2 }, { key: "fur", name: "Fur", w: -2, step: 0 }];
const ORDER = ["Robin", "Turtle", "Penguin", "Bat", "Turtle"]; // the cards in the story. The last one is where the reader takes over.
const OWL = { who: 0, flies: 1, beak: 1, feathers: 1, fur: 0, bar: 3, top: 1 }, NEXT = [1060, 860]; // a second machine beside the first one, and how far away it stands (desktop, phone)
// U is one step along the beam and r a clue. A wide page rests the discs side by side on a long bench.
// A tall page hangs them like stairs, each above a stand of its own, so that they can be larger. `drop` is one stair.
const WIDE = { U: 140, r: 56, red: 88, hub: 42, half: 21, foot: 43, drop: 0, base: -350, away: 560, card: [230, 254], cardAt: [-68, -220], cardUp: [68, 16], big: 1 };
const TALL = { U: 110, r: 88, red: 150, hub: 60, half: 27, foot: 62, drop: 200, base: -814, away: 1200, card: [270, 360], cardAt: [-245, -590], cardUp: [0, 320], big: 1.35 };
const size = (tall, s) => { const S = tall ? TALL : WIDE, ro = S.red * 1.36, rack = -ro - 24; return { ...S, R: S.r * 1.15, L: 3.36 * S.U, top: S.hub + 36 + ro, rack, pinion: (2 * -rack * Math.sin(rad(TIP))) / Math.PI, floor: S.base - S.away * s.deep }; }; // the rod turns the red disc half way around
const held = (v) => part(v, 0.86, 1), lift = (v) => smooth(part(v, 0, 0.86)), up = (v) => v > 0.8;

/** What the beam feels, and how far it has tipped. `shown` is the number on the dial. */
export const sums = (s) => { const add = (f) => CLUES.reduce((a, c) => a + c.w * f(s[c.key]), 0), tilt = TIP * clamp((add(held) - s.bar - 0.4) / 0.4, -1, 1); return { shown: add(up), tilt, out: part(Math.sin(rad(tilt)) / Math.sin(rad(TIP)), -1, 1) }; };
const beamAt = (tilt, x, dz = 0) => [x * Math.cos(rad(tilt)) + dz * Math.sin(rad(tilt)), 0, -x * Math.sin(rad(tilt)) + dz * Math.cos(rad(tilt))];
const halfAt = (S, x) => lerp(S.half, S.half * 0.62, clamp(Math.abs(x) / S.L)); // the beam is thinner toward its ends
const eyeAt = (S, tilt, c) => { const q = beamAt(tilt, c.w * S.U, -halfAt(S, c.w * S.U)); return [q[0], -4, q[2] - 14 - S.drop * c.step]; }; // the hook that a clue hangs from
const restAt = (S, c) => (S.drop ? S.floor - S.base - (halfAt(S, c.w * S.U) + 65 + S.drop * c.step + S.R + Math.abs(c.w) * S.U * Math.sin(rad(TIP))) : S.floor + 8 + S.r);
const discAt = (s, c, tall) => { const S = size(tall, s), q = eyeAt(S, sums(s).tilt, c), u = lift(s[c.key]); return [lerp(c.w * S.U, q[0], u), -4, lerp(restAt(S, c), q[2] - 5 - S.R * 1.02, u)]; };
const gripAt = (s, c, tall) => { const q = discAt(s, c, tall); return [q[0], q[1], q[2] + size(tall, s).R]; }; // take a clue by its handle
const view = (s, g, x = 0) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: 18, at: [x, 0] });
const yes = (s) => sums(s).shown > s.bar, told = (s) => `the total is ${sums(s).shown}, the threshold is ${Math.round(s.bar)}, and the answer is ${yes(s) ? "yes" : "no"}`;

// Framing: how many pixels a unit gets on a 1440 by 900 page or a 390 by 844 phone, and where the pivot of the beam sits on it.
const wide = (k, x, y) => [-x / k, -y / k, 1440 / k, 900 / k], tall = (k, x, y) => [-x / k, -y / k, 390 / k, 844 / k], page = { room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] };
const WHOLE = { ...page, at: "tl", frame: wide(1.1, 864, 422), tall: tall(0.46, 181, 408) };

export default {
  ask: "How can adding up a few numbers make a decision?",
  opening: { yaw: 0, who: 0, flies: 0, beak: 0, feathers: 0, fur: 0, bar: 3, deep: 0, show: 0, top: 1, sum: 0, pair: 0 }, // pair brings in the second machine, deep sinks the bench out of sight, show holds the card up, top is the answer above the beam
  frame: WHOLE.frame, tall: WHOLE.tall,
  title: { ...page, set: { yaw: -24, who: 2, beak: 1, feathers: 1, deep: 1, show: 1 }, frame: wide(1.25, 850, 455), tall: tall(0.46, 181, 290) },
  beats: [
    { ...WHOLE, say: "This machine decides whether an animal is a bird. The red disc shows 0 for no and 1 for yes.", set: {} },
    { ...WHOLE, say: "A robin can fly, so that clue goes up on the beam.", set: { flies: 1 } },
    { ...page, at: "br", say: "All the discs are equally heavy, but one hung farther out tips the beam harder. Flying counts 1, a beak counts 2 and feathers count 3. That number is the clue's weight.", set: { flies: 1, beak: 1, feathers: 1, deep: 1, top: 0 }, frame: wide(2.6, -150, 162), tall: tall(0.72, 56, 150) },
    { ...page, at: "tl", say: "The dark block pulls the other way, toward no. It sits at 3, and that is the threshold: the number to beat. A turtle has only a beak, and 2 is not enough.", set: { who: 1, beak: 1 }, frame: wide(2, 1060, 704), tall: WHOLE.tall },
    { ...WHOLE, say: "A penguin has a beak, which adds 2. Its feathers are on their way up, and they add 3 more.", set: { who: 2, beak: 1, feathers: 0.55 } },
    { ...page, at: "tl", size: "l", say: "Five beats three.\nThe beam tips, and its\nrod turns the disc to 1.", set: { who: 2, beak: 1, feathers: 1, deep: 1 }, frame: wide(2.35, 888, 756), tall: tall(0.95, 228, 700) },
    { ...WHOLE, say: "A bat flies, which adds 1. But it has fur, and fur hangs on the other arm, so it takes 2 away. The answer is no.", set: { who: 3, flies: 1, fur: 1, sum: 1 } },
    { ...page, at: "tl", say: "The total can be any number, but the beam can only end on one side or the other. That turns adding into a yes or a no. This is a neuron, and a computer makes one out of numbers.", set: { who: 3, flies: 1, fur: 1, sum: 1, pair: 1 }, frame: wide(0.68, 349, 520), tall: tall(0.46, 181 - 0.46 * NEXT[1], 430) },
  ],
  play: { ...WHOLE, say: "Slide the dark block in until this turtle counts as a bird. Then find another animal that fools the machine.", set: { who: 4, beak: 1, flies: 0, fur: 0, pair: 0 } },
  thumb: 6, strip: [2, 3, 6, 8],
  handles: [
    ...CLUES.map((c) => ({ key: c.key, min: 0, max: 1, label: `${c.name}: 0 is no, 1 is yes`, value: (s) => `${up(s[c.key]) ? "On" : "Off"} the beam: ${told(s)}`, from: 9, at: (s, env) => view(s).p(gripAt(s, c, env.tall)), drag: (p, s, env) => { const a = view(s).p(gripAt({ ...s, [c.key]: 0 }, c, env.tall))[1], b = view(s).p(gripAt({ ...s, [c.key]: 1 }, c, env.tall))[1], v = clamp((p[1] - a) / (b - a)); return v < 0.5 ? v * 0.2 : 1 - (1 - v) * 0.2; } })),
    { key: "bar", min: 1, max: 3, step: 1, label: "Threshold", value: (s) => told(s)[0].toUpperCase() + told(s).slice(1), from: 9, at: (s, env) => { const S = size(env.tall, s); return view(s).p(beamAt(sums(s).tilt, -s.bar * S.U, 66 * S.big)); }, drag: (p, s, env) => -p[0] / size(env.tall, s).U },
  ],
  draw(g, s, env) { machine(g, s, env); if (s.pair > 0) machine(g, { ...s, ...OWL }, env, NEXT[+env.tall], "Owl"); },
  notes: {
    answer: "Each fact counts for a certain amount, called its weight. A simple artificial neuron adds the weights of the facts that are true and compares the total with a threshold. Past the threshold it answers yes, and otherwise no. The sum can be any number, but it lands on one side or the other, and that is the decision.",
    meet: [
      ["Mail filters", "SpamAssassin gives points for every suspicious sign in a message. With its usual settings, 5 points mark the message as spam."],
      ["A machine from 1959", "The Mark I Perceptron looked through 400 light sensors. Its weights were dials, and small electric motors turned them as it learned."],
      ["Your brain", "A nerve cell adds up the signals that reach it. Past a certain level it sends a pulse of its own. Computer neurons are named after it."],
      ["Chatbots", "The large ones hold billions of weights, added up in the same way and then passed through a softer kind of threshold."],
    ],
    number: ["1943", "The year Warren McCulloch and Walter Pitts first described a nerve cell as a sum and a threshold."],
    wrong: ["An artificial neuron is a copy of a brain cell.", "It is a sum and a comparison. It borrows one idea from nerve cells, which also add up signals before they fire. A living cell does far more than that."],
    about: { name: "Artificial neuron", wiki: "https://en.wikipedia.org/wiki/Artificial_neuron" }, see: ["computing/neural-network", "body/nerve-impulse", "mechanics/leverage", "ai/loss"],
  },
};
/** The whole balance with its animal and its clues, standing `x` to the right on the page. The first one brings the bench. */
function machine(g, s, env, x0 = 0, animal) {
  const { look } = env, S = size(env.tall, s), { U, r, R, L, half, hub, floor, big } = S, w = view(s, g, x0), { tilt, out, shown } = sums(s), T = [["y", tilt]], on = (x, dz, y = 0) => { const q = beamAt(tilt, x, dz); return [q[0], y, q[2]]; };
  const along = [Math.cos(rad(tilt)), 0, -Math.sin(rad(tilt))], down = [-Math.sin(rad(tilt)), 0, -Math.cos(rad(tilt))], print = (at, u, v, depth, fn) => w.decal(at, u, v, fn, { nudge: depth - w.depth(at) });
  // ---- the bench, the column and the resting place of each clue
  const soft = (x, y, rx, k) => w.paint([x, y, floor], () => g.shadow(w.p([x, y, floor]), rx, rx * 0.3, k), { nudge: 350 - w.depth([x, y, floor]) });
  if (!x0) w.box({ at: [0, 40, floor - 900], size: [6000, 190, 900], color: look.plum, depth: 400, width: 1.3 }).line([[-3000, -55, floor - 9], [3000, -55, floor - 9]], { stroke: shade(look.plum, 0.4), width: 1.2, depth: 399 }).line([[-3000, -55, floor - 16], [3000, -55, floor - 16]], { stroke: look.copper, width: 1.6, depth: 399 });
  soft(0, 40, 100 * big, 0.5);
  w.lathe({ at: [0, 40, floor], profile: [[S.foot, 0], [S.foot, 10], [S.foot * 0.8, 18], [32, 34], [27, 60], [23, -floor * 0.5], [25, hub - floor - 90], [32, hub - floor - 70], [32, hub - floor - 4], [28, hub - floor + 2], [0.1, hub - floor + 2]].map(([a, z]) => [a * big, z]), creases: [1, 7, 8], color: look.plum, depth: 300 });
  for (const c of CLUES) {
    const x = c.w * U, foot = restAt(S, c) - r - 8, hw = S.drop ? (c.step > 1 ? 72 : 56) : 52, a = Math.acos(hw / (r + 2)), low = S.drop ? -52 : 0, side = S.drop && c.w > 0 ? [36, 36, 0][c.step] : 0, left = [hw, 74][+(side > 0)]; // on a phone the next disc hangs over the right half of a stand, so the name keeps to the left
    if (S.drop) { rail(w, look, [[x, 15, foot + low], [x, 15, floor]], { r: 7, depth: 90 }).cylinder({ at: [x, 15, floor], r: 30, h: 9, color: look.copper, depth: 89 }); } else soft(x, 0, 92, 0.42);
    w.extrude({ shape: [[-left, low], [hw, low], ...range(17, (i) => polar(r + 2, -a - ((Math.PI - 2 * a) * i) / 16, [0, r + 8])), ...(side ? [[-left, 24]] : [])], h: 34, at: [x, 18, foot], turn: [["x", 90]], color: look.plum, depth: 60 });
    w.paint([0, 0, 0], () => g.label(c.name, w.p(S.drop ? [x - side, -16, foot - 26] : [x, -55, floor - 44 - (c.key === "beak" && 25 / g.px < 12 ? 14 * g.px : 0)]), { size: (S.drop ? 27 : 25) / g.px, color: look.cream, alpha: S.drop ? 1 : clamp(1 + s.yaw / 14) }), { layer: S.drop ? 0 : 4, nudge: S.drop ? 59 : 0 });
  }
  const terms = CLUES.filter((c) => up(s[c.key])).map((c) => c.w), minus = "\u2212", num = (v) => (v < 0 ? minus : "") + Math.abs(v), line = terms.map((v, i) => (i ? (v < 0 ? ` ${minus} ` : " + ") : v < 0 ? minus : "") + Math.abs(v)).join("") + (terms.length > 1 ? ` = ${num(shown)}` : "");
  if (s.sum > 0) print([S.drop ? -350 : S.cardAt[0], -55, floor - (S.drop ? 66 : 47)], [1, 0, 0], [0, 0, -1], 398, () => g.type(line || "0", [0, 0], S.drop ? 62 : 42, { fill: look.amber, weight: 600, anchor: S.drop ? "start" : "middle", alpha: s.sum }));
  // ---- the card
  const hands = env.hands && s.who > 3.99, k = animal ?? (hands ? NAMES[CLUES.map((c) => Math.round(s[c.key])).join("")] ?? "?" : ORDER[Math.round(s.who)]), f = hands ? 0 : s.who - Math.round(s.who), [a, b] = S.card, face = [S.cardAt[0] + S.cardUp[0] * s.show, -46, S.cardAt[1] + S.cardUp[1] * s.show];
  if (S.drop) rail(w, look, [[face[0], 0, face[2]], [face[0], 0, floor]], { r: 8, depth: 22 }).cylinder({ at: [face[0], 0, floor], r: 34, h: 9, color: look.copper, depth: 21 }); else soft(face[0], -40, a * 0.62, 0.5);
  tile(w, look, { at: [face[0], -46, face[2]], size: S.card, h: 14, turn: [["z", f * 180]], depth: 20, cast: 0.8 });
  print([face[0], -53.5, face[2]], [Math.cos(rad(f * 180)), Math.sin(rad(f * 180)), 0], [0, 0, -1], 19, () => {
    const q = a / 172, m = (Math.min(a, b - 62) / 200) * 0.86; g.rect(-a / 2 + 9 * q, -b / 2 + 9 * q, a - 18 * q, b - 18 * q, { stroke: look.plum, width: 1.2, r: 7 * q });
    if (k === "?") g.type("?", [0, -14 * q], 130 * q, { fill: look.plum }); else g.with({ at: [0, -b / 2 + 20 * q + 100 * m], scale: (k === "Turtle" ? 0.9 : 1) * m }, () => ANIMALS[k](g, look));
    g.type(k === "?" ? "Unknown" : k, [0, b / 2 - 27 * q], 26 * q, { fill: look.ink });
  });
  // ---- the beam with its marks, the dial that shows the total, and the threshold riding on the left arm
  const Rb = hub + 13, p0 = Math.asin(half / Rb), e = half * 0.62, turnAt = (from, to, q, at) => range(29, (i) => polar(q, lerp(from, to, i / 28), at));
  w.extrude({ shape: [...turnAt(-Math.PI / 2, Math.PI / 2, e, [L, 0]), ...turnAt(p0, Math.PI - p0, Rb, [0, 0]), ...turnAt(Math.PI / 2, Math.PI * 1.5, e, [-L, 0]), ...turnAt(Math.PI + p0, Math.PI * 2 - p0, Rb, [0, 0])], h: 24, at: [0, 12, 0], turn: [["x", 90], ...T], color: look.copper, gloss: 0.15, depth: 0, width: 1.3 });
  print(on(0, 0, -12.5), along, down, -0.1, () => {
    for (const d of [-1, 1]) for (const n of [1, 2, 3]) { const h = halfAt(S, n * U); if (!CLUES.some((c) => c.w === d * n)) g.line([[d * n * U, h - 9 * big], [d * n * U, h]], { stroke: look.edge, width: 1.4 }); if (n < 3) g.line([[d * (n + 0.5) * U, h - 5 * big], [d * (n + 0.5) * U, h - 1]], { stroke: look.edge, width: 0.9, alpha: 0.7 }); g.type(String(n), [d * n * U, -5 * big], 21.5 * big, { fill: look.edge, weight: 600 }); }
  });
  w.cylinder({ at: [0, -12, 0], axis: "y", turn: [["z", 180]], r: hub + 4, h: 7, color: shade(look.copper, -0.12), depth: -2 }).cylinder({ at: [0, -19, 0], axis: "y", turn: [["z", 180]], r: hub - 3, h: 3, color: look.cream, depth: -2.1 });
  print([0, -22.5, 0], [1, 0, 0], [0, 0, -1], -2.2, () => { g.circle([0, 0], hub - 10, { stroke: shade(look.cream, -0.3), width: 1 }); g.type(num(shown), [shown < 0 ? -hub * 0.06 : 0, hub * 0.05], hub * 1.36, { fill: look.ink, weight: 600 }); });
  const bx = -s.bar * U; w.box({ at: on(bx, -29 * big, -16), size: [66 * big, 40, 58 * big], turn: T, color: look.plum, depth: -4 });
  print(on(bx, 0, -36.5), along, down, -4.05, () => g.type(String(Math.round(s.bar)), [0, 2 * big], 46 * big, { fill: look.cream, weight: 600 }));
  w.lathe({ at: on(bx, 29 * big, -16), turn: T, profile: [[20, 0], [20, 5], [9, 10], [9, 20], [20, 30], [23, 42], [18, 54], [0.1, 60]].map((q) => q.map((v) => v * big)), creases: [1], color: look.plum, depth: -4.1 });
  // ---- the clues
  for (const c of CLUES) {
    const at = discAt(s, c, env.tall), v = s[c.key], q = eyeAt(S, tilt, c), beam = q[2] + 14 + S.drop * c.step, y = -4;
    rail(w, look, [[q[0], y, beam + 5], [q[0], y, q[2] + 12], ...range(16, (i) => { const o = polar(8, rad(90 + i * 17), [q[0], q[2]]); return [o[0], y, o[1]]; })], { r: S.drop ? 3 : 2.4, depth: -3 });
    rail(w, look, range(29, (i) => { const o = polar(R, rad(180 * (i / 28))); return [at[0] + o[0], y, at[2] + o[1] * 1.02]; }), { r: r * 0.055, depth: 14 });
    bit(w, look, { at, on: phase(v, 0.15, 0.7), r, color: c.w < 0 ? look.blue : undefined, depth: 40 - lift(v) * 30 });
    for (const d of [-1, 1]) w.cylinder({ at: [at[0] + (d > 0 ? r - 3 : -R - 3), y, at[2]], axis: "x", r: r * 0.085, h: R - r + 6, n: 14, color: look.cream, depth: 13 });
  }
  // ---- the answer, and the toothed rod that turns it
  const C = [0, 0, S.top], foot = beamAt(tilt, S.rack)[2], tip = S.top + 31 * big, alpha = env.tall ? phase(s.top, 0, 0.3) : 1; // on a phone it would stand behind the header in the close-up
  if (alpha < 0.01) return w.done();
  fork(w, look, { at: C, r: S.red, stem: 34, alpha }); bit(w, look, { at: C, on: out, hot: true, r: S.red, alpha });
  w.box({ at: [S.rack, 17, foot - 4], size: [13, 6, tip + 4], color: shade(look.copper, 0.12), depth: 3, alpha });
  print([S.rack, 13.5, foot], [1, 0, 0], [0, 0, -1], 2.9, () => g.line(range(26, (i) => [[-6.5, -tip + 6 + i * 5], [6.5, -tip + 6 + i * 5]]), { stroke: look.edge, width: 1, alpha }));
  w.cylinder({ at: [S.rack - 9, 0, S.top], axis: "x", r: S.pinion, h: 22, n: 24, lines: 2, color: look.cream, depth: 2, alpha });
  w.done();
}
