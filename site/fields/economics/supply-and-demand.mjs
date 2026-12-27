// Five shoppers and five bakers. Sort one row by the most each would pay and the other by the least each would take, and the famous crossed lines are the tops of the piles.
import { clamp, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { H, cam as eyeOf, coin, loaf, lying, person, spindle, stack, tag } from "./parts.mjs";

// ---- The market, counted in coins. These are the numbers of the bread scene on the field page
const PAY = [22, 18, 14, 10, 6], ASK = [6, 10, 14, 18, 22], N = PAY.length, LIFT = 8, HIGH = 18, LOW = 10;
const buyers = (p) => PAY.filter((v) => v >= p).length, bakers = (p, lift = 0) => ASK.filter((v) => v + lift <= p).length;
/** The price at which as many loaves are baked as bought. */
const meets = (lift) => 14 + lift / 2, DEAR = meets(LIFT);
if (buyers(HIGH) !== 2 || bakers(HIGH) !== 4 || buyers(LOW) !== 4 || bakers(LOW) !== 2 || buyers(14) !== 3 || bakers(14) !== 3 || DEAR !== 18 || buyers(DEAR) !== 2 || bakers(DEAR, LIFT) !== 2) throw new Error("The numbers in the words are not the numbers in the drawing");
for (let l = 0; l <= LIFT; l++) if (buyers(meets(l)) !== bakers(meets(l), l)) throw new Error("The price does not settle at lift " + l);

// ---- Where they stand
const GAP = 110, SIDE = 22.5, BACK = 78, xOf = (i, tall) => (i - (N - 1) / 2) * (tall ? 94 : GAP), // the phone gets a tighter row
  CAME = [3, 0, 2, 4, 1]; // CAME: the place each shopper had before the line was sorted
const WHO = [["straw", "blue"], ["none", "wood"], ["scarf", "red"], ["bowler", "blue"], ["straw", "copper"]];
const FRONT = -SIDE, end = (tall) => xOf(N - 1, tall) + (tall ? 74 : 116), grip = (tall) => (tall ? -end(tall) : xOf(0, tall) - 50);
const sight = (s, tall) => (tall ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch });
const cam = (yaw, pitch, yawT = -51, pitchT = 32) => ({ yaw, pitch, yawT, pitchT });
/** The page box that holds these points of the scene. pad: top, right, bottom, left. */
const box = (c, tall, pts, pad = [0, 0, 0, 0]) => { const w = space({ look: {} }, sight(c, tall)), q = pts.map(w.p), x = q.map((v) => v[0]), y = q.map((v) => v[1]), a = Math.min(...x) - pad[3], b = Math.min(...y) - pad[0]; return [a, b, Math.max(...x) + pad[1] - a, Math.max(...y) + pad[2] - b]; };
const around = (from, to, high) => (tall) => { const a = xOf(from, tall), b = xOf(to, tall); return [[a - 45, -52, 0], [b + 45, -52, 0], [a - 30, BACK, 98], [b + 30, BACK, 98], [a, 0, high], [b, 0, high]]; };
const see = (c, pts, pad, ptsT = pts, padT = pad) => ({ frame: box(c, false, typeof pts === "function" ? pts(false) : pts, pad), tall: box(c, true, typeof ptsT === "function" ? ptsT(true) : ptsT, padT) });
const ALL = around(0, 4, 112), FALL = cam(-24, 26, -68, 31), FLAT = cam(0, 24, 60, 36), CROSS = cam(-20, 17, -24, 25), MEET = cam(-27, 19, 27, 24), ONE = cam(-16, 21, -16, 26), OVER = cam(-15, 25, 55, 35), UNDER = cam(15, 23, 38, 27), DEARER = cam(-22, 25, 60, 36), END_VIEW = cam(0, 5, 0, 7);

export default {
  ask: "Who decides what a loaf of bread costs?",
  opening: { ...FLAT, p: 14, rope: 0, sort: 1, want: 0, sell: 0, lines: 0, lift: 0, mark: 52 }, // mark: where the paper tag hangs on the phone
  ...see(FLAT, ALL, [-4, -12, 0, -12], ALL, [0, 0, 0, 0]),
  title: { set: { ...CROSS, sell: 1, lines: 1, rope: 1 }, ...see(CROSS, around(1, 3, 96), [0, -31, -4, -57], around(1.75, 2.75, 90), [0, -14, 0, -18]), room: [0.16, 0.095, 1, 0.775], tallRoom: [0, 0.09, 1, 0.76] },
  beats: [
    { say: "This shopper would pay up to 14 coins for a loaf. Ask her for 15, and she goes home without one.", at: "l", set: { ...ONE, sort: 0, want: 1 }, ...see(ONE, [[-52, 0, 0], [62, -40, 0], [0, BACK, 92]], [4, 0, 16, 0]) },
    { say: "Some want bread more than she does, and some want it less. Line them up, the most eager first, and their copper piles make stairs going down.", at: "bl", set: { ...FALL, lines: 0.5 }, ...see(FALL, ALL, [0, 0, -10, 0]), tallRoom: [0.04, 0.12, 0.96, 0.78] },
    { say: "Each baker has a number too: the least he will take for a loaf. Line them up, the cheapest first, and their silver piles make stairs going up.", at: "bl", set: { sell: 1, lines: 1 }, ...see(FLAT, ALL, [10, -12, 0, -12], around(0, 3.5, 112), [0, 0, 0, 0]) },
    { say: "The gold line is the price. At 18 coins four bakers will bake, but only two shoppers will buy. Two loaves are left over, so the bakers ask for less.", at: "tl", set: { ...OVER, sell: 1, rope: 1, p: HIGH }, ...see(OVER, around(0.1, 3.35, 108), [0, 0, 0, 0], around(0.05, 3.2, 108), [0, 0, 0, 0]) },
    { say: "At 10 coins four shoppers want a loaf, but only two bakers will bake. Two go home with empty hands, so shoppers offer more.", at: "tl", set: { ...UNDER, sell: 1, rope: 1, p: LOW }, ...see(UNDER, around(0.1, 3.5, 108), [0, 0, 0, 0], around(1.2, 3, 108), [0, 0, 0, 0]) },
    { say: "At 14, every loaf finds a buyer and every buyer a loaf.", at: "bl", size: "l", set: { ...MEET, sell: 1, rope: 1, lines: 1, mark: -10 }, ...see(MEET, [[-44, 0, 88], [66, 0, 88], [-44, -40, 10], [66, -40, 10]], [14, 0, 0, 0], [[-44, 0, 88], [48, 0, 88], [-44, -40, 14], [48, -40, 14]], [30, 0, 20, 0]), room: [0.2, 0, 1, 0.755] },
    { say: "Then the harvest fails, and flour costs every baker 8 more coins. The silver stairs rise and cross the copper ones higher up. Bread costs 18, and only two loaves are sold.", at: "bl", set: { ...DEARER, sell: 1, rope: 1, lines: 1, lift: LIFT, p: DEAR }, ...see(DEARER, around(0, 4, 150), [-30, 0, 0, 0], around(0, 3.2, 150), [-30, 0, 0, 0]) },
    { say: "Nobody picked that price. Bread left over pushes it down, and empty hands push it up. It rests where the stairs cross: nothing is left over, and everyone who will pay the price gets a loaf.", at: "tl", set: { ...END_VIEW, sell: 1, rope: 1, lines: 1, lift: LIFT, p: DEAR, mark: -58 }, ...see(END_VIEW, around(0, 4, 150), [0, 8, 10, 8], around(0.4, 1.7, 118), [30, 0, 10, 0]), room: [0, 0.3, 1, 1] },
  ],
  play: { say: "Drag the gold line. Count the loaves nobody buys, or the shoppers with empty hands, then let go of it. Pull up the last silver pile to make flour cost more.", at: "tl", set: { ...FLAT, sell: 1, rope: 1, lines: 1, lift: 0, p: 19, mark: 52 }, ...see(FLAT, around(0, 4, 150), [0, -8, 0, 4], around(0, 4, 150), [0, 4, 0, 4]), tallRoom: [0, 0.285, 1, 0.705] },
  buttons: [{ name: "free", label: "Let go of the price", from: 9, lasts: 2.6, says: (s) => `The gold line comes to rest at ${meets(s.lift)} coins. ${buyers(meets(s.lift))} loaves are baked and ${buyers(meets(s.lift))} are bought` }],
  handles: [
    { key: "p", min: 4, max: 26, step: 1, glide: true, label: "Price of a loaf, in coins", from: 9, value: (s, env) => { const p = price(s, env); return `${Math.round(p * 2) / 2} coins. Loaves baked: ${bakers(p, s.lift)}. Shoppers who would buy: ${buyers(p)}`; }, at: (s, env) => space(env, sight(s, env.tall)).p([grip(env.tall), FRONT, price(s, env) * H]) },
    { key: "lift", min: 0, max: LIFT, step: 1, label: "Extra coins each baker needs for flour", from: 9, keeps: true, value: (s, env) => `Every baker needs ${s.lift} more ${Math.round(s.lift) === 1 ? "coin" : "coins"}. At this price ${bakers(price(s, env), s.lift)} of them will bake`, at: (s, env) => space(env, sight(s, env.tall)).p([xOf(N - 1, env.tall) + SIDE, 0, (ASK[N - 1] + s.lift) * H]) },
  ],
  thumb: 6, strip: [2, 3, 6, 7],
  draw(g, s, env) {
    const { look: K, tall } = env, w = space(g, sight(s, tall)), p = price(s, env), on = smooth(s.rope), seen = (x) => { const a = w.p([x, 0, 0])[0], b = w.p([x, BACK, 0])[0]; return Math.max(a, b) > env.view[0] - 40 && Math.min(a, b) < env.view[2] + 60; };
    range(N, (i) => {
      const u = phase(s.sort, 0.03 * i, 0.42 + 0.04 * i), x = lerp(xOf(CAME[i]) * 3.4, xOf(i, tall), u), y = 34 * Math.sin(Math.PI * u) * (i % 2 ? 1 : -1) * (i === 2 ? 0 : 1), c = x - SIDE;
      // does she want it at this price, does he bake at this price? A loaf that finds a shopper goes to her side
      const wants = phase(PAY[i] - p, -0.45, 0), bakes = phase(p - ASK[i] - s.lift, -0.45, 0) * phase(s.rope, 0.09 * i, 0.55 + 0.1 * i), [hat, coat] = WHO[i], none = on * wants * (1 - bakes), at = [c - 3, BACK + y];
      if (seen(c)) stack(w, K, { at: [c, y, 0], n: PAY[i], seed: i * 3 }), person(w, K, { at, hat, coat: K[coat], hatColor: hat === "scarf" ? K.paper : undefined, face: lerp(-90, 40, on * (1 - wants)), reach: none > 0.02 ? [1, -1].map((k) => [at[0] + k * lerp(15.4, 21, none), at[1] - lerp(5, 9, none), lerp(27, 82, none)]) : [] });
      const come = phase(s.sell, 0.4 + 0.04 * i, 0.8 + 0.05 * i); if (come <= 0.001) return;
      const X = x + SIDE, Y = (1 - come) * 820, q = w.p([X, Y, 0]), V = env.view; if (q[0] < V[0] - 90 || q[0] > V[2] + 90 || q[1] < V[1] - 40 || q[1] > V[3] + 190) return;
      const high = ASK[i] + s.lift, whole = Math.floor(high + 1e-4), more = high - whole; // the pile grows one coin at a time, each thickening on top
      stack(w, K, { at: [X, Y, 0], n: whole, metal: K.silver, seed: i * 3 + 1 }); if (more > 0.01) coin(w, K, { ...lying([X, Y, (whole + more / 2) * H], 8), h: more * H, metal: K.silver, shadow: false, nudge: -(whole * H * 0.6 + 12) * 0.4 - 2 });
      person(w, K, { at: [X + 3, BACK + Y], hat: "toque", coat: K.paper, apron: K.blue });
      if (bakes > 0.002) { const over = Math.max(150, (Math.max(ASK[i] + s.lift, PAY[i] * wants) * H + 10) / 0.72); const [ax, ay] = eyeOf(w).away, n = 24 / Math.hypot(ax, ay); loaf(w, K, { at: [lerp(X + 3 + ax * n, lerp(X, c, wants * phase(bakes, 0.3, 1)), phase(bakes, 0, 0.5)), lerp(BACK + ay * n, -SIDE - 25, bakes), bakes < 1 ? over * (1 - Math.abs(2 * bakes - 1) ** 3.2) : 0], k: lerp(0.78, 1, phase(bakes, 0, 0.3)) }); }
    });
    if (s.want > 0.01) loaf(w, K, { at: [xOf(2) + 34 + 560 * (1 - s.want), -14 - 110 * Math.sin((1 - s.want) * Math.PI * 0.5)], k: 1.15 });
    if (s.lines > 0) { // the two lines of the famous drawing: thread from top to top
      const tops = (v, dx, lift) => range(N, (i) => [xOf(i, tall) + dx, -15, (v[i] + lift) * H]), cut = (pts, u) => { const n = clamp(u) * (N - 1), k = Math.floor(n), f = n - k; return k >= N - 1 ? pts : [...pts.slice(0, k + 1), pts[k].map((v, j) => lerp(v, pts[k + 1][j], f))]; };
      for (const [pts, c] of [[cut(tops(PAY, -9, 0), part(s.lines, 0.34, 0.5)), K.copper], [cut(tops(ASK, 9, s.lift), part(s.lines, 0.88, 1)), K.silver]]) if (s.lines > (c === K.copper ? 0.34 : 0.88)) w.line(pts, { stroke: K.edge, thick: 3.2, layer: 1 }).line(pts, { stroke: shade(c, 0.4), thick: 1.9, layer: 1 });
    }
    if (on > 0) rope(w, K, p * H, on, tall, tall ? s.mark : 52);
    w.done();
  },
  notes: {
    answer: "In an open market nobody decides it alone. If the price is high, bakers make more bread than shoppers will buy, and the loaves left over push it down. If it is low, shoppers want more than bakers will make, and they bid it up. It rests where the two amounts match. What bakers will make is called supply, and what shoppers will buy is demand.",
    meet: [["A rainy street", "When a downpour starts, many people want a ride at once and few drivers are out. Ride apps raise the fare until the two numbers match again."], ["Strawberries", "In early summer every grower picks at the same time, so the price drops. In winter few are for sale, and they cost far more."], ["Concert tickets", "When a band prices its tickets too low, they sell out in minutes. The higher price that would have matched seats to fans turns up later, with resellers."]],
    number: ["2", "Lines on the best known drawing in economics. One slopes down because fewer people buy as the price rises. The other slopes up because more people sell."],
    wrong: ["A thing costs what it cost to make.", "Costs move only the sellers' line. A jug that took a month to make still sells for what the next shopper will pay for it, and if that is too little, nobody makes another."],
    about: { name: "Supply and demand", wiki: "https://en.wikipedia.org/wiki/Supply_and_demand" }, see: ["economics/price-floor", "economics/elasticity"],
  },
};
/** The price now. Once the reader lets go, unsold bread or empty hands push it to where the two rows meet, quickly at first. */
function price(s, env) { const t = env.since?.free ?? Infinity; return t === Infinity ? s.p : lerp(s.p, meets(s.lift), 1 - Math.exp(-2.2 * t) * (1 - phase(t, 1.8, 2.6))); }
/** The gold line between two turned posts, and its paper tag. */
function rope(w, K, z, u, tall, mark) {
  const y = FRONT, out = 420 * (1 - phase(u, 0, 0.35)), END = end(tall) + out, to = -END + 2 * END * phase(u, 0.1, 1), high = Math.max(z, 60) + 14;
  for (const x of [-END, END]) spindle(w, { at: [x, y], layers: [[K.wood, [[9, 0], [9, 3], [3.4, 5.4], [2.8, high - 6], [5, high], [2.8, high + 5], [0, high + 6]]]] });
  w.line([[-END, y, z], [to, y, z]], { stroke: K.edge, thick: 3.6, layer: 2 }).line([[-END, y, z], [to, y, z]], { stroke: K.gold, thick: 2.2, layer: 2 });
  for (const x of [-END, to]) w.sphere({ at: [x, y, z], r: 4.6, color: K.gold, layer: 3 });
  if (w.g.env.hands) w.sphere({ at: [grip(tall), y, z], r: 5.4, color: K.gold, layer: 3 });
  tag(w, K, { at: [Math.min(mark, to), y, z], text: String(Math.round(z / H)), size: 19, side: 1, layer: 4 });
}
