// Two walls with a gap between them, and beside them the great tomb at Mycenae. One side of the roof is ten rows of stone that step out over the gap.
// It tips when the balance point of everything above a joint passes the edge below. The camera walks from one place to the other, nothing is swapped.
// Units: 100 to a meter. The rows are a meter and a half deep into the page, and stone weighs 2.6 tons for each cubic meter.
import { clamp, lerp, part, phase, polar, range, spread, turn } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { force, near, page, person, stone, wall, yard } from "./parts.mjs";
import { land, mound, place, tomb } from "./_corbelling.mjs";

const N = 10, H = 30, GAP = 220, D = 150, FIRST = 120, BACK = 140, LONG = range(N, (k) => 96 + 34 * Math.abs(spread(k, 3)));
const NEAR = 2560, FAR = 3600, FULL = [0, 0, 1, 1];                                 // where the middle of the tomb stands. Every frame is the whole screen
const foot = (env) => (env.tall ? 400 : 190);                                       // how high the two walls are. A phone has room for more
/** The weight of a piece of wall in tons, from its area on the page. */
const TONS = (area) => (area / 1e4) * (D / 100) * 2.6;
/** The rows of one side: where each one's nose is, and where its front stone ends. */
const rows = (s, back = s.back) => range(N, (k) => { const nose = k ? s.lean * (k + 1) : lerp(s.out, s.lean, s.whole), tail = nose - (k ? LONG[k] : FIRST); return { k, nose, z: k * H, tail: tail < 14 - back ? -back : tail }; });
/** How far row k still hangs above its place. A group comes down from off the page together and lands one after another. i: its turn, q: 0-1 how far the group has come, lands: when it is down */
const hang = (env, k, i, q, lands) => (q >= lands ? 0 : (40 - env.view[1] + i * 70 - k * H) * (1 - clamp(q / lands)) ** 1.8);
const above = (s, env, k) => { if (!k) return 0; const late = k > 5, i = late ? k - 6 : k - 1; return hang(env, k, i, late ? (s.n - 6) / 4 : (s.n - 1) / 5, lerp(0.5, 1, i / (late ? 3 : 4))); };
/** The balance point of a set of blocks [left, right, bottom, top, how much of its weight counts], and what they weigh. */
const balance = (q) => { let m = 1e-9, x = 0, z = 0; for (const [a, b, c, d, u = 1] of q) { const w = (b - a) * (d - c) * u; m += w; x += (w * (a + b)) / 2; z += (w * (c + d)) / 2; } return { x: x / m, z: z / m, tons: TONS(m) }; };
/** What tips first, how far it has turned (a, in radians) and the edge it turns on: the joint where the balance point of all that sits above it is furthest past the edge. */
function weigh(s, env) {
  const cs = rows(s).map((c) => ({ ...c, up: above(s, env, c.k), on: phase(above(s, env, c.k), 14, 0) })), [c0, c1] = cs, u = phase(s.whole, 0.3, 0.7);
  const solo = balance([[c0.tail, c0.nose, 0, H], ...cs.slice(1).map((c) => [c0.tail, Math.max(c0.tail, Math.min(0, c.nose)), c.z, c.z + H, c.on])]);
  const all = cs.map((c) => { const b = balance(cs.slice(c.k).map((v) => [-s.back, v.nose, v.z, v.z + H, v.on])), edge = c.k ? cs[c.k - 1].nose : 0; return { ...b, joint: c.k, edge, over: b.tons > 0.01 ? b.x - edge : -1e3 }; }), worst = all.reduce((a, b) => (b.over > a.over ? b : a)), most = worst.over > 0 ? worst : all[0];
  if (u >= 1) return { ...most, cs, a: 0.62 * (1 - Math.exp(-Math.max(0, most.over) / 26)), loose: (k) => k >= most.joint };
  // a stone landing on the tail pushes it down, and the nose comes up
  const a = Math.min(0.62 * (1 - Math.exp(-Math.max(0, solo.x) / 18)), Math.asin(clamp(c1.up / Math.max(1, -c0.tail))));
  return { x: lerp(solo.x, most.x, u), z: lerp(solo.z, most.z, u), tons: solo.tons, joint: 0, edge: 0, cs, a: a * (1 - u), loose: (k, front) => !k && front };
}
const stands = (s, env) => (weigh(s, env).a > 0 ? "The wall falls in" : "The wall stands");
const turned = (b, p) => turn(p, b.a, [b.edge, -b.joint * H]);

export default {
  ask: "How do you roof a gap with stones too short to cross it?",
  live: true, still: 0.6,
  opening: { n: 1, out: 40, lean: 0, back: 110, whole: 0, bob: 1, far: 0, push: 0, down: 0, walk: 0, away: NEAR, hill: 1750, rings: 26, deep: 1530 },
  frame: [-165, -185, 626, 391], tall: [-115, -289, 355, 768],
  title: { set: { out: 11, away: FAR, hill: 2200, rings: 36, deep: 620 }, at: "tl", frame: [FAR - 2440, -1600, 3000, 1875], tall: [FAR - 591, -1780, 1182, 2557], room: FULL, tallRoom: FULL },
  beats: [
    { say: "Slide a stone out over a gap. The string hangs from the stone's balance point. While that point is over the wall, the stone stays put.", at: "tr", room: FULL, tallRoom: FULL, set: { away: FAR, hill: 2900, rings: 36 } },
    { say: "Push the balance point past the edge and the stone tips in.", at: "tr", room: FULL, tallRoom: FULL, set: { out: 72 } },
    { say: "So pile more wall on its tail, the end that stays behind. The weight holds the tail down and pulls the balance point back over the wall.", at: "tr", room: FULL, tallRoom: FULL, set: { out: 72, n: 6, push: 1 }, frame: [-178, -270, 758, 474], tall: [-115, -396, 390, 844] },
    { say: "Now give every row a small step of its own. Each one reaches a little past the one below, and weighs down the tails of all the rows under it. This is corbeling.", at: "tl", room: FULL, tallRoom: FULL, set: { lean: 10, n: N, whole: 1 }, frame: [-548, -386, 820, 512.5], tall: [-122, -515, 336, 727] },
    { say: "Build the same from the other side, until one flat stone covers the gap.", size: "l", at: "tc", room: FULL, tallRoom: FULL, set: { lean: 10, n: N, whole: 1, bob: 0, far: 1 }, frame: [-510, -606, 1320, 825], tall: [-122, -700, 540, 1169] },
    { say: "Take the right side away. The left side still stands, because it is balanced on its own. Its weight goes straight down. Take away half an arch and the rest falls.", at: "l", room: FULL, tallRoom: FULL, set: { lean: 10, n: N, whole: 1, down: 1 }, frame: [-571, -447, 1125, 703], tall: [-127, -482, 540, 1169] },
    { say: "Lay the stones in rings and they roof a room. Each ring steps in a little, and the weight on its tail holds it there, until one stone can close the top.", at: "tl", room: [0.4, 0, 1.02, 1], tallRoom: FULL, set: { lean: 10, n: N, whole: 1, walk: 1, rings: 36 }, frame: [NEAR - 900, -1450, 1800, 1760], tall: [NEAR - 745, -2176, 1490, 3225] },
  ],
  play: { say: "Drag the top stone out over the gap until the wall falls in. Then drag the back of the wall and give the tails more weight.", at: "r", room: FULL, tallRoom: FULL, set: { lean: 14, n: N, whole: 1, walk: 1, rings: 36 }, frame: [-264, -408, 1056, 660], tall: [-212, -472, 564, 1220] },
  handles: [
    { key: "lean", min: 3, max: 21, label: "How far each row steps out, in centimeters", value: (s, env) => `${Math.round(s.lean)} centimeters. ${stands(s, env)}`, from: 8, at: (s, env) => turned(weigh(s, env), [s.lean * N, -(N - 0.5) * H]) },
    { key: "back", min: 60, max: 180, label: "How far the wall goes back, in centimeters", value: (s, env) => `${Math.round(s.back)} centimeters. ${stands(s, env)}`, from: 8, at: (s) => [-s.back, 60], drag: (p) => -p[0] },
  ],
  draw(g, s, env) {
    const { look } = env, F = foot(env);
    place(g, env, [s.away, F], () => { land(g, look, s, s.away + 3000); if (near(env, -1200, -4000, 1200, 60)) tomb(g, look, env, s); });
    if (near(env, -260, -4000, 460, F + 20)) passage(g, s, env, F);
    // the person in the passage walks off to the tomb, up over the mound
    const x = 122 + s.walk * 1512, y = lerp(F - 8, F + 2, clamp(s.walk * 12)) - mound(x - s.away, s); if (near(env, x - 60, y - 190, x + 60, y + 20)) person(g, look, [x, y], { face: lerp(-1, 1, phase(s.walk, 0, 0.05)) || 0.01, step: (0.13 + s.walk * 1512 / 108) % 1 });
  },
  notes: {
    answer: "Let each stone stick out a little past the one below, from both sides, until they meet. A stone over a gap tips in once its balance point passes the edge. The wall stacked on its tail pulls that point back, so the stone stays put and the next one can step further.",
    meet: [["Treasury of Atreus, Greece", "A round tomb at Mycenae, built about 1300 BC. Its corbeled dome is still the largest of its kind."], ["Newgrange, Ireland", "Its corbeled stone roof is about 5,000 years old, older than the pyramids at Giza, and it still stands."], ["The Great Pyramid", "The walls of its Grand Gallery step inward seven times on the way up, so the ceiling is half as wide as the floor."], ["Brick chimneys", "Many old ones grow wider near the top. Each row of bricks sticks out a little past the row below."]],
    number: ["14.5 m", "The width of the Treasury of Atreus. No dome in the world was wider for more than a thousand years, until the Romans built theirs."],
    wrong: ["A corbeled roof is a kind of arch.", "It has the outline of one. In an arch the stones lean on each other and push outward. In a corbeled roof every stone lies flat, and weight on its tail holds it."],
    about: { name: "Corbel arch", wiki: "https://en.wikipedia.org/wiki/Corbel_arch" }, see: ["architecture/arch", "motion/center-of-mass", "architecture/dome"],
  },
};

function passage(g, s, env, F) {
  const { look, t } = env, b = weigh(s, env), cs = b.cs, w = yard(g), rock = look.stone, dark = look.edge, tint = (k) => mix(rock, look.slate, k % 3 === 1 ? 0.07 : 0), top = -env.view[1];
  const far = part(s.far, 0.22, 1), other = (k) => hang(env, k, k, far, lerp(0.4, 0.92, k / N)), M = Math.round(F / H), deep = F / M;
  // ---- the end of the passage: a wall in the shade that goes up with the right side
  const back = (x, z, y = D) => page([x, y, z]), end = [...range(M, (i) => ({ x: 0, z: -F + i * deep, h: deep, up: 0 })), ...(far > 0 ? cs.map((c) => ({ x: c.nose, z: c.z, h: H, up: other(c.k) })) : [])].filter((q) => q.z + q.up < top), gloom = g.linear([0, F], [0, -N * H], [[0, mix(rock, dark, 0.72)], [0.45, mix(rock, dark, 0.56)], [1, mix(rock, dark, 0.5)]]);
  g.poly([page([0, 0, -F]), page([GAP, 0, -F]), page([GAP, D, -F]), page([0, D, -F])], { fill: mix(rock, dark, 0.34), stroke: dark, width: 1 });
  for (const q of end) { const z = q.z + q.up, u = z + q.h; g.poly([back(q.x, u), back(GAP, u), back(GAP, u, D + 26), back(q.x, u, D + 26)], { fill: shade(rock, -0.06), stroke: dark, width: 0.9 }).poly([back(q.x, z), back(GAP, z), back(GAP, u), back(q.x, u)], { fill: q.up < 1 ? gloom : mix(mix(rock, dark, 0.52), mix(rock, dark, 0.26), phase(q.up, 0, 70)) }); }
  // daylight comes in over the left side, from the upper left, and falls on what the stones leave uncovered
  const corners = [[0, 0, 1], ...cs.map((c) => { const p = b.loose(c.k, 1) ? turned(b, [c.nose, -c.z - H]) : [c.nose, -c.z - H]; return [p[0], c.up - p[1], c.k ? c.on : 1]; })], sun = (x) => corners.reduce((z, [cx, cz, on]) => Math.max(z, lerp(z, x < cx ? cz : cz - (x - cx) * 1.15, on)), -F), high = Math.max(...end.map((q) => (q.up < 4 ? q.z + q.h : -F))), xs = range(111, (i) => i * 2);
  g.with({ clip: end.filter((q) => q.up < 4).map((q) => [back(q.x, q.z), back(GAP, q.z), back(GAP, q.z + q.h), back(q.x, q.z + q.h)]) }, () => g.poly([...xs.map((x) => back(x, Math.min(high, sun(x)))), back(GAP, high), back(0, high)], { fill: mix(rock, dark, 0.2) }));
  g.line(end.flatMap((q, i) => [[back(q.x, q.z + q.up), back(GAP, q.z + q.up)], ...range(3, (j) => 26 + j * 78 + (i % 2) * 34 + spread(i * 3 + j, 6) * 12).filter((x) => x > q.x && x < GAP).map((x) => [back(x, q.z + q.up), back(x, q.z + q.up + q.h)])]), { stroke: dark, width: 0.9, alpha: 0.45 });
  // ---- one row of a side: its front stone and what lies behind it. m: 0 left, 1 right
  const row = (m, c, from, up) => {
    if (c.z + up > top + 4) return;
    for (const [front, x0, x1] of [[0, -from, c.tail], [1, c.tail, c.nose]]) {
      if (x1 - x0 < 6) continue; const q = [[x0, c.z], [x1, c.z], [x1, c.z + H], [x0, c.z + H]].map(([x, z]) => { const p = m ? [GAP - x, -z] : b.loose(c.k, front) ? turned(b, [x, -z]) : [x, -z]; return [p[0], up - p[1]]; });
      stone(w, look, { shape: m ? q.reverse() : q, y: [0, D], seed: c.k * 5 + m + 1 + 2 * front, color: tint(c.k), depth: 40 - c.k + (m === front ? 0.4 : 0) });
    }
  };
  const pier = (x0, x1, seed) => wall(w, look, { foot: [x0, x1], z: [-F, 0], y: [0, D], course: H * 1.05, long: 92, seed, depth: 50 });
  pier(-s.back, 0, 5); for (const c of cs) row(0, c, s.back, c.up); w.done();
  pier(GAP, GAP + BACK, 6); if (far > 0) { for (const c of rows(s, BACK)) row(1, c, BACK, other(c.k)); const z = N * H + hang(env, N, N, far, 1); if (z < top) stone(w, look, { shape: [[38, z], [182, z], [182, z + 34], [38, z + 34]], y: [0, D], seed: 71, depth: 0 }); } w.done();
  // ---- weight on the tail, and the weight of the whole side
  const [c0] = cs; if (s.push > 0.7 && c0.tail < -12) force(g, look, [[c0.tail / 2, -6 * H], [c0.tail / 2, -H]], { tons: TONS(-c0.tail * 5 * H), to: part(s.push, 0.7, 1), t });
  if (s.down > 0) force(g, look, [[b.x, -b.z], [b.x, F]], { tons: b.tons, to: s.down, t });
  if (s.bob > 0) bob(g, look, turned(b, [b.x, -b.z]), lerp(42, 72, phase(s.whole, 0.3, 0.7)), s.bob, 1 - phase(s.down, 0.1, 0.5));
}
/** The balance point, with a plumb line hanging from it. */
function bob(g, look, p, y, k, line) {
  const r = 7 * Math.max(1, g.px * 1.1), B = look.iron, at = (q) => q.map(([x, v]) => [p[0] + x, y + v]);
  if (line > 0) g.with({ alpha: k * line }, () => g.line([p, [p[0], y]], { stroke: look.linen, width: 4.4, alpha: 0.7 }).line([p, [p[0], y]], { stroke: look.edge, width: 1.8 }).poly(at([[-5, 0], [5, 0], [8, 7], [0, 31], [-8, 7]]), { fill: B, stroke: look.edge, width: 1 }).poly(at([[-3, 2], [0, 2], [0, 24], [-5, 8]]), { fill: shade(B, 0.4) }).ellipse([p[0], y - 2], 3.4, 3.4, { fill: B, stroke: look.edge, width: 1 }));
  g.circle(p, r, { fill: look.linen, alpha: k }); for (const q of [0, 180]) g.poly([p, ...range(9, (i) => polar(r, ((q + (i / 8) * 90) * Math.PI) / 180, p))], { fill: look.edge, alpha: k }); g.circle(p, r, { stroke: look.edge, width: 1.8, alpha: k });
}
