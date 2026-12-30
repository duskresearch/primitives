// Eight waits for a bus. Each distance from the middle becomes a square of tiles. The tiles are shared out evenly, and the side of the even square is the standard deviation.
import { clamp, hash, lerp, phase, range } from "../../engine/math.mjs";
import { mix, ramp, shade } from "../../engine/color.mjs";
import { STEP as U, beam, caliper, dot, levels, mean, onBeam, pin, sd } from "./parts.mjs";

const RED = [4, 5, 8, 9, 11, 13, 14, 16], BLUE = [8, 9, 10, 10, 10, 11, 11, 11], UP = levels(BLUE);
const RAIL = { at: [0, 0], pivot: 10, from: 2, to: 18, every: 0 }, lowRail = (env) => ({ ...RAIL, at: [0, env.tall ? 236 : 152] }), WALL = -28; // WALL: where squares stand on the plank
// ---- The squares at rest: side of each, its place on the two shelves, and its place once they are even
const SIDE = RED.map((v) => Math.abs(v - 10));
const WIDE = { n: 19, per: 4, spot: [0, 8, 15, 18, 0, 2, 7, 13], even: [0, 5, 10, 15, 0, 5, 10, 15], y: [420, 612] };
const NARROW = { n: 13, per: 2, spot: [0, 8, 2, 10, 2, 9, 0, 7], even: [1, 8, 1, 8, 1, 8, 1, 8], y: [420, 550, 680, 854] }; // a phone gets four short shelves
/** 128 tiles. home: the dot it comes from. a, b: its column (counted from the middle) and row. to: the square it is given to, when the tiles are shared out. */
const TILES = SIDE.flatMap((n, i) => range(n * n, (k) => ({ i, a: k % n, b: Math.floor(k / n) })));
{ const spare = TILES.filter((t) => t.a > 3 || t.b > 3), need = SIDE.flatMap((n, i) => range(16, (k) => ({ i, a: k % 4, b: Math.floor(k / 4) })).filter((q) => q.a >= n || q.b >= n)); spare.forEach((t, k) => (t.to = need[k])); }

const shadeOf = (look, side) => ramp([shade(look.cream, 0.1), mix(look.red, look.cream, 0.62), mix(look.red, look.cream, 0.34), shade(look.red, 0.12), mix(look.red, look.edge, 0.14), mix(shade(look.red, -0.1), look.edge, 0.27)], clamp((side - 1) / 5));
/** One glazed tile, standing up. x, y is its lower left corner, w and h its size (cut tiles are smaller). */
function tile(g, look, x, y, w, h, color, seed = 0) {
  if (w < 0.6 || h < 0.6) return;
  const c = shade(color, (hash(seed, 3) - 0.5) * 0.13), q = U / g.px;
  g.rect(x, y - h - 3.6, w, 4.2, { fill: shade(c, 0.42), stroke: look.edge, width: 0.9 }).rect(x, y - h, w, h, { fill: c, stroke: look.edge, width: 0.9 });
  if (q > 12 && w > 6 && h > 6) g.line([[x + 2.6, y - 2.6], [x + 2.6, y - h + 2.6], [x + w - 2.6, y - h + 2.6]], { stroke: shade(c, 0.5), thick: 1.1, alpha: 0.55 }).line([[x + 3.4, y - 2], [x + w - 2, y - 2], [x + w - 2, y - h + 3.4]], { stroke: shade(c, -0.3), thick: 1.1, alpha: 0.3 });
}
/** A square of side d (in steps) on the plank, with one corner at the middle. grow lifts it off the ground. */
function square(g, look, x0, y, d, grow, i) {
  const n = Math.abs(d), dir = Math.sign(d) || 1, c = shadeOf(look, n), high = n * grow;
  for (let b = 0; b < high; b++) for (let a = 0; a < n; a++) { const w = Math.min(1, n - a) * U, h = Math.min(1, high - b) * U; tile(g, look, x0 + (dir > 0 ? a * U : -a * U - w), y - b * U, w, h, c, i * 97 + a * 7 + b * 31); }
  if (high > 0.05) g.line([[x0 + dir * n * U, y], [x0 + dir * n * U, y - high * U - 3.6], [x0, y - high * U - 3.6]], { stroke: look.edge, width: 1.8 });
}
/** The brass square: its side is the standard deviation. */
function brass(g, look, x, y, side, a = 1) {
  const w = 3, out = [[x - w, y - side - w], [x + side + w, y - side - w], [x + side + w, y + w], [x - w, y + w]], inn = [[x + w, y - side + w], [x + side - w, y - side + w], [x + side - w, y - w], [x + w, y - w]];
  if (side > 2 * w) g.with({ alpha: a }, () => { g.poly([out.map(([u, v]) => [u + 3, v + 4]), inn.map(([u, v]) => [u + 3, v + 4])], { fill: look.shadow, rule: "evenodd", alpha: 0.35 }); [0.5, -0.16, -0.24, 0.28].forEach((k, i) => g.poly([out[i], out[(i + 1) % 4], inn[(i + 1) % 4], inn[i]], { fill: shade(look.brass, k), stroke: look.edge, width: 1.1 })); });
}

export default {
  ask: "Two buses take ten minutes to come, on average. Why can you trust only one of them?",
  opening: { last: 16, rods: 0, grow: 0, shelf: 0, even: 0, brass: 0, jaws: 0, pin: 1, blue: 1 },
  frame: [-206, -100, 412, 272], tall: [-150, -128, 300, 420],
  title: { set: { grow: 1, brass: 1, blue: 0 }, frame: [-170, -210, 370, 216], tall: [-148, -230, 296, 260] },
  beats: [
    { say: "Eight mornings at two bus stops. Each dot is one wait, in minutes. At both stops the average is ten.", set: {}, frame: [-206, -126, 412, 300], tall: [-150, -128, 300, 420] },
    { say: "A red wait can be four minutes or sixteen. So measure how far each red dot lies from the middle.", at: "tl", set: { rods: 1, blue: 0 }, frame: [-156, -136, 312, 152], tall: [-146, -190, 292, 300] },
    { say: "Turn each distance into a square. A dot twice as far away gets a square four times as big, so far dots count for more.", at: "l", set: { grow: 1, blue: 0 }, frame: [-142, -208, 290, 226], tall: [-142, -250, 284, 320] },
    { say: "Every square is made of tiles. The farthest dots bring 36 each and the nearest bring one. Together that is 128 tiles.", at: "r", set: { grow: 1, shelf: 1, blue: 0 }, frame: [-242, 240, 484, 400], tall: [-168, 222, 336, 660] },
    { say: "Share the tiles out evenly, and every dot gets sixteen.", at: "l", set: { grow: 1, shelf: 1, even: 1, blue: 0 }, frame: [-242, 288, 484, 350], tall: [-168, 222, 336, 660] },
    { say: "Sixteen tiles make a square four tiles wide. A tile is one minute across, so the usual distance is four minutes. That is the standard deviation.", at: "r", set: { grow: 1, shelf: 1, even: 1, brass: 1, blue: 0 }, frame: [88, 266, 156, 166], tall: [14, 380, 122, 200] },
    { say: "The red bus takes ten minutes, give or take four. The blue, give or take one.", size: "l", at: "l", set: { jaws: 1, pin: 0 }, frame: [-206, -96, 412, 280], tall: [-150, -128, 300, 420] },
  ],
  play: { say: "The brass square is the average of all eight squares. Drag the last dot and make the brass one as small as you can.", at: "l", set: { grow: 1, brass: 1, blue: 0, jaws: 0, pin: 1 }, frame: [-150, -246, 356, 276], tall: [-146, -262, 332, 330] },
  handles: [{ key: "last", min: 6, max: 18, label: "The last wait, in minutes", value: (s) => { const w = [...RED.slice(0, 7), s.last], r = (v) => Math.round(v * 10) / 10; return `The last wait is ${r(s.last)} minutes. All eight average ${r(mean(w))}, give or take ${r(sd(w))}`; }, from: 8, at: (s) => onBeam(RAIL, s.last) }],
  draw(g, s, env) {
    // on the way back up from the shelves the tiles stay where they are, and the view leaves them behind
    const leave = s.jaws > 0 && s.shelf > 0 ? phase(s.jaws, 0.5, 0.68) : 0; if (s.jaws > 0 && s.shelf > 0) s = { ...s, shelf: 1, even: 1, brass: 1, grow: 1, pin: 0, blue: phase(s.jaws, 0.1, 0.4) };
    const { look, view } = env, LOW = lowRail(env), near = (y0, y1) => view[1] < y1 && view[3] > y0, waits = [...RED.slice(0, 7), s.last], m = mean(waits), dev = sd(waits), X = (v) => (v - 10) * U;
    // ---- the planks
    for (const [b, on] of [[RAIL, 1], [LOW, s.blue]]) if (on > 0 && near(b.at[1] - 120, b.at[1] + 30)) g.with({ alpha: on }, () => { g.shadow([b.at[0] + 8, b.at[1] + 5], 216, 12, 0.5); beam(g, look, b); for (const v of [5, 10, 15]) g.line([[X(v), b.at[1] - 18], [X(v), b.at[1] - 12.5]], { stroke: look.edge, width: 1.6 }).type(String(v), [X(v), b.at[1] - 5.6], 12, { fill: look.edge, weight: 600 }); });
    if (s.jaws > 0) for (const [b, v, h] of [[RAIL, sd(RED), 62], [LOW, sd(BLUE), 98]]) { const w = v * U * s.jaws; caliper(g, look, [-w, b.at[1] - 24], [w, b.at[1] - 24], { drop: h - 24, alpha: clamp(s.jaws * 4) }); }
    if (s.pin > 0) { pin(g, look, [X(m), -25], { h: lerp(58, 40 + U * Math.max(...waits.map((v) => Math.abs(v - m))), Math.max(s.grow * (1 - s.shelf), s.rods * (env.tall ? 0.8 : 0.3))), text: Math.round(m * 10) / 10, alpha: s.pin }); if (s.blue > 0) pin(g, look, [0, LOW.at[1] - 25], { h: 92, text: 10, alpha: s.pin * s.blue }); }
    // ---- distances, then squares
    const far = waits.map((v, i) => ({ i, d: v - m })).sort((p, q) => Math.abs(q.d) - Math.abs(p.d));
    if (s.rods > 0) far.forEach(({ i, d }, k) => { // each distance is a painted rod, its end above its dot
      const y = lerp(-54 - (3 - Math.floor(k / 2)) * (env.tall ? 24 : 13), WALL - 3, phase(s.grow, 0, 0.4)), x = X(m) + d * U * s.rods; if (Math.abs(x - X(m)) < 3) return;
      g.line([[x, y], [x, -34]], { stroke: look.edge, width: 1, alpha: 0.45 * s.rods, dash: [2, 4] }).with({ alpha: 1 - phase(s.grow, 0.2, 0.6) }, () => { g.cord([[X(m), y], [x, y]], 7, shadeOf(look, SIDE[i]), { light: 0.5 }); dot(g, look, [x, y], { r: 5, color: look.brass }); });
    });
    if (s.shelf <= 0) { for (const { i, d } of far) square(g, look, X(m), WALL, d, s.grow, i); if (s.brass > 0) brass(g, look, X(m), WALL, dev * U, s.brass * phase(s.grow, 0.7, 1)); }
    if (near(-90, 30)) waits.forEach((v) => dot(g, look, onBeam(RAIL, v), { color: look.red, shadow: 1 }));
    if (s.blue > 0 && near(60, 180)) BLUE.forEach((v, i) => dot(g, look, onBeam(LOW, v, UP[i]), { color: look.blue, shadow: UP[i] ? 0 : 1, alpha: s.blue }));
    // ---- the shelves
    if (s.shelf > 0) g.with({ alpha: phase(s.grow, 0.25, 0.8) * (1 - leave) }, () => shelves(g, look, s, near, env.tall));
  },
  notes: {
    answer: "The standard deviation says how far single waits typically stray from the average. Take each distance from the average, square it, average the squares, and take the square root. For the red bus the squares average 16, which gives 4 minutes. For the blue bus they average 1, which gives 1 minute, so its waits stay closer to ten.",
    meet: [
      ["Investing", "When a fund is called volatile, the number behind the word is usually the standard deviation of its returns."],
      ["IQ scores", "The tests are scaled so that the average is 100 and one standard deviation is 15 points on most of them."],
      ["Factories", "Six Sigma is named after it. Sigma is the Greek letter used for the standard deviation, and the goal is to fit six of them between the middle and the first bad part."],
    ],
    number: ["68%", "The share of values within one standard deviation of the middle, when the values pile up in the shape of a bell."],
    wrong: ["It is the plain average of the distances.", "Close, but far values count for more. The plain average of these eight distances is 3.5 minutes. Squaring first, then going back to a side, gives 4."],
    about: { name: "Standard deviation", wiki: "https://en.wikipedia.org/wiki/Standard_deviation" }, see: ["statistics/mean-and-median", "statistics/normal-distribution", "statistics/margin-of-error"],
  },
};
/** Shelves of squares. The tiles fly here from the plank, then trade places until every square has sixteen. */
function shelves(g, look, s, near, tall) {
  const L = tall ? NARROW : WIDE, X0 = (-L.n / 2) * U, row = (i) => Math.floor(i / L.per), spot = (i, a, b, even) => [X0 + (lerp(L.spot[i], L.even[i], even) + a) * U, L.y[row(i)] - 24 - b * U];
  const lone = (r) => (tall && r !== 1 ? 1 - phase(s.brass, 0, 0.7) : 1); // on a phone the framed square stands alone
  L.y.forEach((y, r) => near(y - 40, y + 40) && g.with({ alpha: phase(s.shelf, 0.1, 0.5) * lone(r) }, () => {
    g.shadow([8, y + 6], (L.n / 2) * U + 40, 12, 0.5); beam(g, look, { at: [0, y], pivot: L.n / 2, from: 0, to: L.n, every: 0 });
    for (const i of range(L.per, (k) => k + r * L.per)) { const n = SIDE[i], mid = (a, w) => [X0 + (a + w / 2) * U, y - 5.6]; g.type(String(n * n), mid(L.spot[i], n), 13, { fill: look.edge, weight: 600, alpha: 1 - phase(s.even, 0.1, 0.4) }).type("16", mid(L.even[i], 4), 13, { fill: look.edge, weight: 600, alpha: phase(s.even, 0.6, 0.9) }); }
  }));
  const fly = [];
  for (const [k, t] of TILES.entries()) {
    const side = SIDE[t.i], c = shadeOf(look, side), left = RED[t.i] < 10, u = phase(s.shelf, 0.02 + 0.4 * hash(k, 1), 0.55 + 0.45 * hash(k, 1)), from = [left ? -(t.a + 1) * U : t.a * U, WALL - t.b * U];
    // columns run away from the middle on the plank, and left to right on the shelf
    const a = left ? side - 1 - t.a : t.a, v = phase(s.even, 0.02 + 0.4 * hash(k, 2), 0.6 + 0.4 * hash(k, 2)), home = spot(t.i, a, t.b, 0);
    const given = t.to ? spot(t.to.i, t.to.a, t.to.b, 1) : spot(t.i, left ? a - (side - Math.min(4, side)) : a, t.b, 1), at = [lerp(home[0], given[0], v), lerp(home[1], given[1], v) - (t.to ? 26 * Math.sin(Math.PI * v) : 0)];
    fly.push([lerp(from[0], at[0], u), lerp(from[1], at[1], u), c, k, (t.to && v > 0 && v < 1) || (u > 0 && u < 1) ? 1 : 0, side, lone(row(t.to && v > 0.5 ? t.to.i : t.i))]);
  }
  fly.sort((p, q) => p[4] - q[4] || (p[4] ? 0 : q[1] - p[1]) || q[5] - p[5]);
  for (const [x, y, c, k, , , a] of fly) a < 1 ? g.with({ alpha: a }, () => tile(g, look, x, y, U, U, c, k)) : tile(g, look, x, y, U, U, c, k);
  if (s.brass > 0) { const [x, y] = spot(3, 0, 0, 1), w = 4 * U; brass(g, look, x, y, w, s.brass); caliper(g, look, [x, y - w - 6], [x + w, y - w - 6], { drop: 20, alpha: s.brass }); }
}
