// A plank over the edge of a quay. Weights are in kilograms and distances in centimeters, which are also page units. The plank is laid with its middle on the edge, so its own weight cancels out.
// It holds while (weight on the tail) x (its distance from the edge) is at least (person) x (their distance from the edge).
// The house and the crane stand on the same quay, further along. The camera walks from one to the next.
import { clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { page, person, weight, yard } from "./parts.mjs";
import { SEA, boat, crane, house, place, quay, water } from "./_cantilever.mjs";

const YOU = 80, HALF = 320, TOP = 8, MIDY = 62, EDGE = page([0, MIDY, 0]), FULL = [0, 0, 1, 1];
// The outer face of the house stands this far from the edge of the quay, further on a wide screen. The crane stands behind it, and its hook hangs over the boat.
const away = (tall) => (tall ? -740 : -900), BOAT = [1241, -SEA - 6], home = (tall, [x, y, w, h]) => [away(tall) + 14 + x, y - 308, w, h];
// Three frames, each for a desktop and for a phone: the balcony from close by, the whole harbor, and the plank.
const NEAR = [home(0, [-50, -78, 272, 170]), home(1, [-67, -211, 218, 472])], PORT = [[-3330, -3964, 7200, 4500], [-3230, -5840, 4430, 9587]], PLANK = [[-410, -334, 870, 545], [-335, -640, 678, 1467]];
/** Between them the scale changes up to 27 times, and a camera that only slides would cross an empty page. So the page moves its own: v of the way from frame A to frame B, with one spot always in view. u is where the reader has scrolled to. */
const travel = (g, env, A, B, spot, u, v, fn) => {
  const { w, h, view } = env, fit = (f) => ({ k: Math.min(w / f[2], h / f[3]), at: [f[0] + f[2] / 2, f[1] + f[3] / 2] }), a = fit(A), b = fit(B), scaleAt = (q) => Math.exp(lerp(Math.log(a.k), Math.log(b.k), q)), k = scaleAt(v), scale = k / scaleAt(u);
  const c = spot.map((x, i) => x - lerp((x - a.at[i]) * a.k, (x - b.at[i]) * b.k, v) / k);
  env.view = [c[0] - w / 2 / k, c[1] - h / 2 / k, c[0] + w / 2 / k, c[1] + h / 2 / k]; g.with({ at: c.map((x, i) => lerp(a.at[i], b.at[i], u) - scale * x), scale }, fn); env.view = view;
};
/** The weight on the tail. A new one comes down from off the page and counts once it has landed. */
const landed = (s) => { const n = Math.floor(s.kilos / 100 + 1e-6); return (n + phase(s.kilos / 100 - n, 0.72, 1)) * 100; };
/** How far the plank has turned, in radians: nothing while it holds, then more the further it is out of balance. */
const lean = (s) => 0.27 * (1 - Math.exp(-Math.max(0, YOU * s.walk - landed(s) * s.tail - 1) / 5200));
/** How far the plank bends at x, at its true size: pine, 8 centimeters thick and 44 wide, with one person on it and its own weight. */
const EI = (1.1e6 * 44 * TOP ** 3) / 12, OWN = 1.73;
const dip = (s, x) => {
  const a = s.walk, T = s.tail, P = YOU * 9.81, M = P * a, k = 1 - phase(lean(s), 0, 0.05), u = -x;
  if (x <= 0) return u < T ? (-k * M * u * (T - u) * (2 * T - u)) / (6 * EI * T) : 0;
  return k * ((x < a ? P * x * x * (3 * a - x) : P * a * a * (3 * x - a)) / (6 * EI) + (M * T * x) / (3 * EI) + (OWN * x * x * (6 * HALF ** 2 - 4 * HALF * x + x * x)) / (24 * EI));
};
const swing = (s, [x, y]) => { const a = lean(s), c = Math.cos(a), k = Math.sin(a), dx = x - EDGE[0], dy = y - EDGE[1]; return [EDGE[0] + dx * c - dy * k, EDGE[1] + dx * k + dy * c]; };
/** The page point x along the plank and h above it. */
const flat = (s, x, h, y = MIDY) => page([x, y, TOP + h - dip(s, x)]), on = (s, [x, h]) => swing(s, flat(s, x, h));
/** What the two grips have done, for somebody who can't see the drawing: the squares in the two boxes. */
const told = (s) => { const n = (kg, x) => ((kg * x) / 600).toFixed(1); return `You stand ${(s.walk / 100).toFixed(1)} m out: ${n(YOU, s.walk)} squares. The weight sits ${(s.tail / 100).toFixed(1)} m back: ${n(landed(s), s.tail)} squares. The plank ${lean(s) > 0 ? "tips" : "holds"}`; };

export default {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "What holds up a beam with nothing under its far end?",
  live: true, still: 0.8,
  opening: { walk: 150, tail: 230, kilos: 100, box: 0, bend: 0, tint: 0, bars: 0, press: 0, push: 0, low: 0 },
  frame: PLANK[0], tall: [-335, -690, 678, 1467], room: FULL, tallRoom: FULL,
  title: { at: "tl", set: { walk: 286, tail: 300 }, frame: [-215, -255, 680, 425], tall: [-28, -485, 375, 811], room: FULL, tallRoom: FULL },
  beats: [
    { say: "Lay a plank on the edge of a wall and walk out along it. There is nothing under the far end. The plank tips like a seesaw.", at: "tl", room: FULL, tallRoom: FULL, set: { walk: 170, kilos: 0 } },
    { say: "Put a heavy weight on the tail, the end that stays on the wall. Now the plank holds, even with somebody out over the water.", at: "tl", room: FULL, tallRoom: FULL, set: { walk: 210 } },
    { say: "Draw a box on each side, as wide as the distance from the edge and as tall as the weight. While the left box has at least as many squares as the right, the plank holds.", at: "tl", tallRoom: FULL, set: { walk: 150, tail: 120, box: 1 }, frame: [-230, -205, 560, 300], tall: [-175, -480, 390, 844] },
    { say: "Walk twice as far out, and your box has twice as many squares. The tail needs twice the weight.", at: "tl", tallRoom: FULL, set: { walk: 300, tail: 120, kilos: 200, box: 1 }, frame: [-230, -252, 640, 338], tall: [-165, -640, 510, 1104] },
    { say: "A balcony has a tail too, and the house sits on it.", size: "l", at: "tr", room: FULL, tallRoom: FULL, set: { press: 1 }, frame: home(0, [-158, -313, 758, 474]), tall: home(1, [-112, -379, 325, 703]) },
    { say: "It bends most at the wall (drawn far too big here). The top is stretched, in blue, and the underside is squeezed, in red. Stretched concrete cracks, so steel bars run through the top.", at: "br", room: FULL, tallRoom: FULL, set: { bend: 1, tint: 1, bars: 1 }, frame: NEAR[0], tall: NEAR[1] },
    { say: "A tower crane does it in the open. Blocks of concrete on the short arm hold the long arm out over the water. The weight on one end holds up the other.", at: "r", room: FULL, tallRoom: FULL, set: { push: 1 }, frame: PORT[0], tall: PORT[1] },
  ],
  play: { say: "Walk out along the plank until it tips. Then slide the weight along the tail to win it back.", at: "tl", room: FULL, tallRoom: FULL, set: { push: 0, low: 1, walk: 150, tail: 170, box: 1 }, frame: PLANK[0], tall: PLANK[1] },
  handles: [
    { key: "walk", min: 20, max: 300, label: "How far out you stand, in centimeters", from: 8, value: (s) => told(s), at: (s) => on(s, [s.walk, 100]) },
    { key: "tail", min: 20, max: 300, label: "How far back the weight sits, in centimeters", from: 8, value: (s) => told(s), at: (s, env) => on(s, [-s.tail, env?.tall ? 56 : 14]) },
  ],
  draw(g, s, env) {
    const i = env.tall ? 1 : 0, all = () => harbor(g, s, env);
    // on the way out the camera is there before the words are, and on the way back it leaves after them
    if (s.low > 0 && s.low < 1) travel(g, env, PORT[i], PLANK[i], [0, 0], s.low, smooth(s.low), all); else if (s.push > 0 && s.push < 1) travel(g, env, NEAR[i], PORT[i], [away(env.tall) + 90, -308], s.push, 1 - (1 - s.push) ** 2.2, all); else all();
  },
  notes: {
    answer: "The end you can see is held up by the end you can't. A beam over an edge wants to tip like a seesaw. A weight on its tail stops it, or a wall built on top of it. The further out the beam reaches, the more weight the tail needs. A beam held at one end like this is called a cantilever.",
    meet: [["A tree branch", "The trunk holds one end and the rest hangs in the air. The branch is thickest at the trunk, where it bends the most."], ["A diving board", "One end is bolted down. The board pulls up on those bolts every time someone stands on the tip."], ["The wings of a jet", "Each one is held only where it meets the body of the plane."], ["The Forth Bridge, Scotland", "In 1887 its engineers showed the idea with two men in chairs, arms out, holding up a third man between them."]],
    number: ["549 m", "The longest cantilever bridge span in the world, at the Quebec Bridge in Canada."],
    about: { name: "Cantilever", wiki: "https://en.wikipedia.org/wiki/Cantilever" }, see: ["mechanics/leverage", "architecture/i-beam", "architecture/suspension-bridge"],
  },
};
/** Everything there is: the quay and its water, the house, the boat, the crane and the plank. */
function harbor(g, s, env) {
  const { look, t } = env, end = on(s, [HALF, 0]), h = -end[1] - 0.14 * MIDY, foot = on(s, [s.walk, 0]);
  // the plank and the person throw their shadows on the water, further out than they are
  water(g, look, env, t, [[0, end[0] - 0.24 * MIDY + h / 1.2, 40, 84], [foot[0] - 15 - foot[1] / 1.2 - 10, foot[0] - 15 + (170 - foot[1]) / 1.2, 54, 72]]);
  quay(g, look, env); const x = away(env.tall); place(g, env, [x + 14, -308], () => house(g, look, env, s, t));
  if (env.view[2] > 540) place(g, env, BOAT, () => boat(g, look, t));
  if (env.view[0] < x - 660 || env.view[1] < -2300 || env.view[2] > 550) place(g, env, [x - 1009, -18], () => crane(g, look, 2090 - x, s, t));
  plank(g, s, look, env);
}
function plank(g, s, look, env) {
  const a = lean(s), n = 32, xs = range(n + 1, (i) => lerp(-HALF, HALF, i / n)), wood = look.timber; if (env.view[0] > 420 || env.view[2] < -420) return;
  if (a < 0.02) g.poly([page([-HALF, 34, 0]), page([0, 34, 0]), page([0, 26, 0]), page([-HALF, 26, 0])], { fill: alpha(look.shadow, 0.3) });
  g.with({ at: EDGE, rot: a }, () => g.with({ at: [-EDGE[0], -EDGE[1]] }, () => {
    const v = yard(g); v.extrude({ shape: [...xs.map((x) => [x, dip(s, x)]), ...xs.map((x) => [x, dip(s, x) - TOP]).reverse()], at: [0, 40, 0], h: 44, axis: "y", color: wood }); v.done();
    g.line([...[0.25, 0.5, 0.76].map((q, i) => xs.map((x) => flat(s, x, TOP * (q - 1) + Math.sin(x * 0.017 + i * 2) * 0.5, 40))), ...[51, 62, 74].map((y, i) => xs.map((x) => flat(s, x, 0, y + Math.sin(x * 0.012 + i * 3) * 2)))], { stroke: shade(wood, -0.42), width: 0.8, alpha: 0.4 });
    if (s.box > 0) { box(g, look, s, 0, s.walk, YOU, s.box); box(g, look, s, -s.tail, 0, landed(s), s.box); }
    person(g, look, flat(s, s.walk, 0), { face: 1, step: (((s.walk + 20) / 108) % 1 + 1) % 1 });
  }));
  // the weights: each one hangs level while it comes down, then turns with the plank
  const count = s.kilos / 100, all = Math.ceil(count - 1e-6); for (const i of range(all)) {
    const k = clamp((count - i - 0.3) / 0.45), p = on(s, [-s.tail, i * 21.6]), up = k < 1 ? (p[1] - env.view[1] + 60) * (1 - k) ** 1.7 : 0;
    g.with({ at: [p[0], p[1] - up], rot: a * phase(k, 0.9, 1) }, () => { const u = yard(g); weight(u, look, { at: [0, 0, 0], tons: 0.1, mark: "100", unit: "KG", ring: i === all - 1 || k < 1 ? 1 : 0, shadow: a > 0.01 || i || up ? 0 : 1 }); u.done(); });
  }
}
/** One side's box: as wide as the distance, as tall as the weight. A small square is 30 centimeters by 20 kilograms. */
function box(g, look, s, x0, x1, kg, k) {
  if (x1 - x0 < 1 || kg < 1) return; const P = (x, h) => flat(s, x, h), run = (h) => range(13, (i) => P(lerp(x0, x1, i / 12), h)), q = [...run(0), ...run(kg).reverse()], c = look.load, foot = x0 < 0 ? -1 : 1, top = P((x0 + x1) / 2, kg), mid = P((x0 + x1) / 2, kg * 0.7), far = clamp((2.4 - g.px) / 0.4); // no lettering while the camera is far away
  g.with({ alpha: k }, () => {
    g.poly(q, { fill: alpha(c, 0.26) }); g.with({ clip: q }, () => g.line([...range(12, (i) => [P(foot * i * 30, 0), P(foot * i * 30, 260)]), ...range(12, (i) => run(i * 20))], { stroke: c, width: 1, alpha: 0.5 })); g.poly(q, { stroke: c, width: 2 });
    g.label(`${((x1 - x0) / 100).toFixed(1)} m`, [top[0], top[1] - 12 * g.px], { size: 15, alpha: far }); g.label(`${Math.round(kg)} kg`, mid, { size: 15, alpha: far * clamp((x1 - x0 - 40) / 25) });
  });
}
