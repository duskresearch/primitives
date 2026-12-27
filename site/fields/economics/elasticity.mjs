// Eight shoppers, one table seen from above. The coins make a shape: one side is the price, the other is how many people stay. How fast it shrinks depends on how far away the next seller is.
import { clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { R, coin, group, jug, lying, person, sheet, tag } from "./parts.mjs";

// ---- Who leaves. A shopper goes to the second seller when the coins saved are more than the walk is worth to that person
const N = 8, FAIR = 2, FAR = 9, MOST = 5, EFFORT = [2.6, 2.3, 1.7, 1.5, 1.25, 0.75, 0.45, 0.15]; // coins a step of distance costs each of them
const leaves = (i, p, d) => p - FAIR > EFFORT[i] * d, stay = (p, d) => range(N, (i) => i).filter((i) => !leaves(i, p, d)).length, takes = (p, d) => p * stay(p, d);
if (takes(2, FAR) !== 16 || stay(4, FAR) !== 7 || takes(4, FAR) !== 28 || takes(2, 1) !== 16 || stay(4, 1) !== 2 || takes(4, 1) !== 8 || stay(4, 3) !== 6) throw new Error("The numbers in the words are not the numbers in the drawing");
/** Between whole coins and whole steps, how far along the walk each one is. Whole numbers give 0 or 1. */
const walked = (i, p, d) => { const P = Math.floor(p), D = Math.floor(d), f = (a, b) => +leaves(i, a, b), u = lerp(lerp(f(P, D), f(P + 1, D), p - P), lerp(f(P, D + 1), f(P + 1, D + 1), p - P), d - D), k = 0.055 * (N - 1 - i); return phase(u, k, k + lerp(0.34, 0.6, (N - 1 - i) / (N - 1))); };
/** The second table counts only once it stands there (open). Until then the next well is a day away. */
const gone = (i, s) => { const u = phase(s.open, 0.88, 1); return u >= 1 ? walked(i, s.p, s.d) : u <= 0 ? walked(i, s.p, FAR) : lerp(walked(i, s.p, FAR), walked(i, s.p, s.d), u); };
/** A price rests on whole coins, and slides quickly between them. */
const notch = (p) => { const P = Math.floor(p + 1e-6); return P + smooth(phase(p - P, 0.2, 0.8)); };

// ---- The two tables, side by side along x. y runs from the shoppers to the seller
const STEP = 41, LEFT = 46, W = LEFT + N * STEP + 12, DEEP = 282, T = 32, WAY = 55, ROW = -27;
const colX = (i) => -W / 2 + LEFT + STEP * (i + 0.5), railY = (p) => 21 + STEP * p + 4, other = (d) => W + WAY * d; // other: how far along the second table stands
const FOLK = [["straw", "blue"], ["none", "wood"], ["scarf", "wheat"], ["bowler", "blue"], ["straw", "copper"], ["none", "blue"], ["bowler", "wood"], ["scarf", "copper"]];
const sight = (s, tall) => (tall ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch }), cam = (yaw, pitch, yawT = 84, pitchT = 55) => ({ yaw, pitch, yawT, pitchT });
const box = (c, tall, pts, pad = [0, 0, 0, 0]) => { const w = space({ look: {} }, sight(c, tall)), q = pts.map(w.p), x = q.map((v) => v[0]), y = q.map((v) => v[1]), a = Math.min(...x) - pad[3], b = Math.min(...y) - pad[0]; return [a, b, Math.max(...x) + pad[1] - a, Math.max(...y) + pad[2] - b]; };
const see = (c, pts, pad, ptsT = pts, padT = pad) => ({ frame: box(c, false, pts, pad), tall: box(c, true, ptsT, padT) });
/** The table from column a to column b (it may run on into the second table), with people on both sides. */
const span = (a, b) => [a, b].flatMap((x) => [[x, ROW - 22, 0], [x, DEEP + 34, 70]]);
const L = -W / 2 - 112, ONE = span(L, W / 2 + 30), BOTH = span(L, other(1) + W / 2 + 6), ROOM = [0.012, 0.09, 0.985, 0.82];
const OVER = cam(-9, 56), TURN = cam(15, 50), CLOSE = cam(-7, 63, 66, 58), PAIR = cam(-6, 54), CROWD = cam(27, 30, 74, 40), TITLE = cam(-25, 44, 70, 49);

const told = (s) => { const p = Math.round(notch(s.p)), d = Math.round(notch(s.d)), n = stay(p, d); return `${p} ${p > 1 ? "coins" : "coin"} a jug, the second seller ${d} ${d > 1 ? "steps" : "step"} away: ${n} of 8 people stay, and ${n * p} coins lie on the first table`; };

export default {
  ask: "Why can one shop double its price and keep its shoppers, while another loses them?",
  opening: { ...OVER, p: 2, d: FAR, was: 0, sum: 1, open: 0 },
  ...see(OVER, ONE, [0, 0, 0, 0]),
  title: { set: { ...TITLE, p: 4, sum: 0 }, ...see(TITLE, [[colX(1), 0, 0], [colX(7), DEEP, 60], [colX(7), 0, 0], [colX(1), DEEP, 60]], [0, 0, 0, 0], [[-W / 2 - 50, railY(4), T], [colX(7) + 18, ROW - 16, 0], [colX(0), ROW - 16, 0], [-W / 2 + 30, DEEP, 0], [W / 2, DEEP, 30], [-W / 2, 0, 0]]), room: [0.17, 0.085, 1.02, 0.825], tallRoom: [0, 0.07, 1, 0.78] },
  beats: [
    { say: "This seller has the only well within a day's walk. Eight people each pay 2 coins for a jug of water, so 16 coins lie on her table.", at: "l", set: {}, ...see(OVER, ONE, [0, 0, 0, 0], ONE, [0, 0, 0, 0]), room: [0.29, 0.02, 1, 0.98] },
    { say: "She doubles the price. The next well is a day away, so only one person sets off for it. Seven pay 4 coins each, and she takes 28.", at: "tl", set: { ...TURN, p: 4, was: 1 }, ...see(TURN, ONE, [0, 0, 0, 0]), room: [0.1, 0.13, 1, 1] },
    { say: "The coins make a shape. One side counts the shoppers, and the other counts the price. The rise made it twice as deep and took one shopper off the end.", at: "r", set: { ...CLOSE, p: 4, was: 1, sum: 0 }, ...see(CLOSE, [[colX(3), 24, T], [W / 2, 200, T]], [0, 0, 0, 0], [[colX(4), 20, T], [colX(7), 190, T]]), room: [0, 0, 0.64, 1] },
    { say: "Go back to 2 coins, and let a second seller set up a few steps away. She asks 2 as well, so nobody moves.", at: "bl", set: { ...PAIR, d: 1, open: 1 }, ...see(PAIR, BOTH, [0, 0, 0, 22]), room: ROOM },
    { say: "The first seller doubles her price again, and six people walk away.", at: "bl", size: "l", set: { ...PAIR, d: 1, open: 1, p: 4, was: 1 }, room: ROOM },
    { say: "Two stay, and she takes 8 coins where she had 16. It is the same water and the same rise. Only the next choice is closer.", at: "tl", set: { ...CROWD, d: 1, open: 1, p: 4, sum: 0 }, ...see(CROWD, span(colX(3), other(1) + 100), [0, 0, 16, 0], [[colX(0), ROW - 10, 0], [other(1) + 150, ROW - 10, 60], [colX(2), DEEP, 0]], [0, 0, 0, 0]) },
    { say: "Move the second seller farther off, and only two leave. How strongly buying answers a price is called elasticity. People pay the higher price when going elsewhere would cost them more.", at: "bl", set: { ...PAIR, d: 3, open: 1, p: 4 }, ...see(PAIR, span(L, other(3) + W / 2 + 6), [0, 0, 0, 22], span(L, other(3) + W / 2 - 6)), room: ROOM },
  ],
  play: { say: "Slide the gold coin to set the price, and slide the second seller nearer or farther. Find the price that puts the most coins on the first table.", at: "bl", set: { ...PAIR, d: 2, open: 1, p: 3 }, ...see(PAIR, span(L, other(4) + W / 2 + 6), [0, 0, 0, 22], span(L, other(4) + 176)), room: ROOM },
  handles: [
    { key: "p", min: 1, max: MOST, step: 0.05, label: "Price of a jug, in coins", from: 8, value: told, at: (s, env) => space(env, sight(s, env.tall)).p([-W / 2 + 22, railY(notch(s.p)), T + 8]) },
    { key: "d", min: 1, max: 4, step: 0.05, label: "Distance to the second seller, in steps", from: 8, value: told, at: (s, env) => space(env, sight(s, env.tall)).p([other(notch(s.d)) - W / 2, 0, T]) },
  ],
  thumb: 3, strip: [1, 2, 5, 6],
  draw(g, s, env) {
    const { look: K, tall } = env, w = space(g, sight(s, tall)), p = notch(s.p), d = notch(s.d), X2 = other(d), [vx0, , vx1] = env.view, vy0 = env.view[1], vy1 = env.view[3];
    const seen = (x, y = 0, z = 40, m = 60) => { const q = w.p([x, y, z]); return q[0] > vx0 - m && q[0] < vx1 + m && q[1] > vy0 - m && q[1] < vy1 + m; };
    const walk = range(N, (i) => gone(i, s)), all = Math.round(p) * walk.filter((u) => u < 0.1).length;
    table(w, K, s, 0, p, seen, range(N, (i) => [colX(i), 1 - phase(walk[i], 0, 0.2)]), "red", "scarf", s.was);
    if (X2 - W / 2 < 2000) table(w, K, s, X2, FAIR, seen, range(N, (i) => [X2 + colX(N - 1 - i), phase(walk[i], 0.82, 1)]), "blue", "straw", 0);
    range(N, (i) => {
      const u = walk[i], a = colX(i), b = X2 + colX(N - 1 - i), x = lerp(a, b, smooth(u)), y = ROW - 46 * Math.sin(Math.PI * u) * (0.6 + 0.1 * i), go = Math.min(1, 4 * Math.min(u, 1 - u)), [hat, coat] = FOLK[i];
      if (seen(x, y)) person(w, K, { at: [x, y], hat, coat: K[coat], hatColor: hat === "scarf" ? K.paper : undefined, face: lerp(90, 0, go), reach: go < 0.05 ? [null, [x + 9, 11, T + 4]] : [] });
    });
    // the seller's slip: how many coins are on her table
    const shown = phase(s.sum, 0.78, 1), slip = tall ? [-W / 2 - 46, 28 - 50 * (1 - shown)] : [-W / 2 - 66 - 40 * (1 - shown), 6];
    if (shown > 0 && seen(...slip, 0, 160)) w.g.with({ alpha: shown }, () => sheet(w, K, { at: slip, size: [104, 56], turn: -sight(s, tall).yaw, layer: -0.9 }, (g) => g.rect(-46, -22, 92, 44, { stroke: K.blue, width: 1.1 }).type(String(all), [-18, 1], 40, { fill: K.edge, weight: 600 }).type("coins", [25, 6], 15, { fill: K.edge, italic: true })));
    w.done();
  },
  notes: {
    answer: "It depends mostly on where else people can go. If the next choice is far away, or there is none, they pay the higher price and buy almost as much. If something as good is close by, a small rise sends them there. Elasticity measures how strongly buying answers a price.",
    meet: [["Two gas stations", "Stations on the same corner watch each other's signs. A few cents more, and drivers turn in across the street."], ["Salt", "It costs little, a bag lasts for months, and nothing else does its job. If the price doubles, people keep buying about as much."], ["Popcorn at the movies", "Once you are inside, no other shop is selling popcorn. The theater can ask for far more than the store down the street."]],
    number: ["6%", "Roughly how much less fuel people use in the long run after its price goes up 10% and stays there. Within the first year it is about 2.5%. Time lets them move, or buy a different car."],
    wrong: ["Raise the price and you earn more.", "You earn more from each buyer, but you have fewer of them. When buyers can easily go elsewhere, the ones you lose cost you more than the higher price brings in."],
    about: { name: "Price elasticity of demand", wiki: "https://en.wikipedia.org/wiki/Price_elasticity_of_demand" }, see: ["economics/supply-and-demand", "economics/auction"],
  },
};
/** A linen table with a seller behind it, her jugs, the gold or wooden rail of the price, and each shopper's coins pushed up against it. */
function table(w, K, s, X, p, seen, cols, coat, hat, was) {
  const first = X === 0, l = X - W / 2, r = X + W / 2, y0 = railY(p), linen = K.paper, thread = shade(K.paper, -0.3);
  if (![l, X - W / 4, X, X + W / 4, r].some((x) => seen(x, 0, T, 240) || seen(x, DEEP, T, 240))) return;
  if (seen(X + 20, DEEP + 24)) person(w, K, { at: [X + 20, DEEP + 24], coat: K[coat], apron: K.paper, hat, hatColor: hat === "scarf" ? K.blue : undefined, layer: -0.7 });
  w.box({ at: [X, DEEP / 2, 0], size: [W, DEEP, T], color: linen, layer: -0.6 });
  const line = (pts, o = {}) => w.line(pts, { stroke: thread, width: 0.9, layer: -0.55, ...o });
  for (const z of [4, 7]) line([[l, 0, z], [r, 0, z]], { stroke: K.blue, width: 1.4 });
  line([[l + 7, 7, T], [r - 7, 7, T], [r - 7, DEEP - 7, T], [l + 7, DEEP - 7, T], [l + 7, 7, T]], { stroke: K.blue, width: 1.6 });
  for (let j = 0; j <= MOST; j++) line([[l + LEFT, 21 + STEP * j, T], [r - 12, 21 + STEP * j, T]], { alpha: 0.55 });
  group(w, [X, DEEP / 2, T], (q) => {
    if (was > 0.01) q.line([[colX(0) - 20, 21, T], [colX(N - 1) + 20.5, 21, T], [colX(N - 1) + 20.5, railY(FAIR) - 4, T], [colX(0) - 20, railY(FAIR) - 4, T], [colX(0) - 20, 21, T]], { stroke: K.blue, thick: 2.4, alpha: was, layer: -3 });
    for (const [x, k] of cols) for (let j = 0; j < Math.ceil(p - 0.02); j++) { const y = y0 - 4 - STEP * (j + 0.5) - (1 - k) * STEP * p; const out = clamp((y + 6) / 28); if (out > 0.03 && k > 0.02 && seen(x, y, T, 40)) coin(q, K, { ...lying([x, y, T], ((x * 7 + j * 31) % 50) - 25), r: R * out, metal: K.copper }); } // near the edge it slips into a hand
    for (const [x] of cols) if (seen(x, 262, T)) jug(q, K, { at: [x, 262, T], k: 0.82, color: K.blue });
    q.line([[l - 5, y0, T + 4], [r + 5, y0, T + 4]], { stroke: K.edge, thick: 5.4, layer: 1 }).line([[l - 5, y0, T + 4], [r + 5, y0, T + 4]], { stroke: first ? K.gold : K.wood, thick: 3.8, layer: 1 });
    if (first) coin(q, K, { ...lying([l + 22, y0, T + 6], 0), r: 15, layer: 1 });
  }, { layer: -0.5, ground: T });
  tag(w, K, { at: [l - 5, y0, T + 4], text: String(Math.round(p)), size: 24, side: -1, layer: 2 });
}
