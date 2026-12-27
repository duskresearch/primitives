// A gold coin rests on a pile until a law slides a shelf under it. The price stays up, four sacks a week find no buyer, and a year of them is a hill.
import { clamp, hash, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { H, R, cam as eyeOf, cast, coin, group, hoop, lying, person, stack, tag } from "./parts.mjs";

// ---- The market, in coins and sacks. Two coins more bring one more sack and lose one buyer
const FAIR = 14, LAW = 18, YEAR = 52, WAIT = 10, brought = (p) => p / 2 - 1, bought = (p) => 13 - p / 2, left = (p) => brought(p) - bought(p);
if (brought(FAIR) !== 6 || bought(FAIR) !== 6 || brought(LAW) !== 8 || bought(LAW) !== 4 || left(LAW) * 5 !== 20 || left(LAW) * YEAR !== 208 || left(LAW) * LAW !== 72) throw new Error("The numbers in the words are not the numbers in the drawing");
/** The shelf rests on even numbers of coins, and slides quickly between them. */
const notch = (f) => { const F = 2 * Math.floor(f / 2 + 1e-6); return F + 2 * smooth(phase((f - F) / 2, 0.15, 0.85)); };

// ---- The heap: sacks laid like cannonballs, each in the hollow of four others. It grows by one shell at a time, from the ground up
const D = 33, UP = 23.5, id = (l, i, j) => l * 10000 + i * 100 + j;
const CELLS = range(11).flatMap((s) => range(s + 1).flatMap((l) => range(s - l + 1).flatMap((i) => range(s - l + 1).filter((j) => Math.max(i, j) === s - l).map((j) => [l, i, j]))).sort((a, b) => a[0] - b[0] || a[2] - b[2] || b[1] - a[1]));

// ---- Where things stand. A wide page has one long row of sacks. The phone has three short rows in front of the shelf
const BOARD = (tall) => (tall ? [-56, 0] : [-190, 0]), HEAP = (tall) => (tall ? [-30, 104] : [-20, 178]);
const spot = (i, tall) => { const x = tall ? -76 + 76 * (i % 3) : -84 + 40 * i, y = tall ? -90 - 74 * Math.floor(i / 3) : 0; return tall ? { sack: [x + 19, y - 4], buyer: [x - 17, y + 6] } : { sack: [x, y], buyer: [x, y + 27] }; };
const TILL = (tall) => (tall ? { man: [58, -20], pile: (k) => [116 + 62 * (k % 2), 40 - 74 * (k >> 1)], farmer: [242, -20] } : { man: [-4, 30], pile: (k) => [56 + 58 * k, 54], farmer: [298, 30] });
const WHO = [["none", "wood"], ["scarf", "red"], ["bowler", "copper"], ["none", "red"], ["scarf", "wood"], ["bowler", "red"]];
const sight = (s, tall) => (tall ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch }), cam = (yaw, pitch, yawT = yaw, pitchT = pitch) => ({ yaw, pitch, yawT, pitchT });
const box = (c, tall, pts, pad = [0, 0, 0, 0]) => { const w = space({ look: {} }, sight(c, tall)), q = pts.map(w.p), x = q.map((v) => v[0]), y = q.map((v) => v[1]), a = Math.min(...x) - pad[3], b = Math.min(...y) - pad[0]; return [a, b, Math.max(...x) + pad[1] - a, Math.max(...y) + pad[2] - b]; };
const see = (c, pts, pad, ptsT = pts, padT = pad) => ({ frame: box(c, false, pts, pad), tall: box(c, true, ptsT, padT) });
const hill = (tall, m = 8) => { const [x, y] = HEAP(tall), a = x - 17, b = y - 17, e = m * D; return [[a, b, 0], [a + e, b, 0], [a + e, b + e, 0], [a, b + e, 0], [a + e / 2, b + e / 2, m * UP + 16]]; };
const ROW = [[-290, 0, 0], [278, 0, 0], [-250, 41, 126]], SIX = [[-290, 0, 0], [200, 0, 0], [-250, 41, 126]], NINE = [[-290, 0, 0], [330, 0, 0], [-250, 41, 126]], ROW_T = [[-142, 0, 0], [114, -168, 0], [-56, 0, 124]], ROWS_T = [...ROW_T, [-100, -242, 0]];
const STREET = cam(-8, 17, -10, 38), LEAN = cam(-18, 8, -16, 11), WEEKS = cam(-13, 27, -10, 38), HILL = cam(-27, 21, -28, 28), PAY = cam(-16, 17, -20, 24), LAST = cam(24, 12, 24, 18), TITLE = cam(12, 12, 14, 27);

export default {
  ask: "What happens when a law keeps a price from falling?",
  opening: { ...STREET, floor: 0, row: 1, weeks: 0, pay: 0, flag: 0 },
  ...see(STREET, ROW, [0, 0, 0, 0], ROW_T),
  title: { set: { ...TITLE, floor: LAW, row: 0, weeks: YEAR }, ...see(TITLE, [[-288, -10, 0], [-190, -26, 0], [-20, 178, 0], [112, 310, 206]], [34, 74, 20, 0], [[-152, -40, 0], [68, 0, 0], [85, 219, 205]]), at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.23, 1, 0.99] },
  beats: [
    { say: "Left alone, a price settles where everything for sale finds a buyer. Here that is 14 coins a sack. Farmers bring six sacks of grain, and six people take them home.", at: "bl", set: {}, ...see(STREET, SIX, [0, 0, 0, 0], ROW_T) },
    { say: "The farmers want more, and a new law says no sack may be sold for less than 18 coins. The law works like a shelf under the price. This is called a price floor.", at: "l", set: { ...LEAN, floor: LAW, row: 0 }, ...see(LEAN, [[-290, 0, 24], [-112, 0, 24], [-190, 0, 130]], [0, 0, 0, 0], [[-146, 0, 0], [16, 0, 0], [-56, 0, 128]]), room: [0.37, 0, 1, 1] },
    { say: "At 18 coins, farmers bring eight sacks, but only four people still buy one. Four sacks are left on the ground.", at: "tl", set: { floor: LAW }, ...see(STREET, ROW, [0, 0, 0, 0], ROWS_T) },
    { say: "Without the law the price would now fall. The shelf stops it, so the same thing happens next week. After five weeks, 20 sacks have found no buyer.", at: "tl", set: { ...WEEKS, floor: LAW, weeks: 5, flag: 1 }, ...see(WEEKS, [...ROW, ...hill(false, 3)], [30, 0, 0, 0], [...ROWS_T, ...hill(true, 4)], [10, 0, 0, 0]) },
    { say: "After a year there are 208.", at: "tl", size: "l", set: { ...HILL, floor: LAW, row: 0, weeks: YEAR, flag: 1 }, ...see(HILL, hill(false), [40, 0, 0, 0], [[66, 42, 0], [230, 160, 0], [85, 219, 244]]), room: [0.09, 0.11, 1, 0.98] },
    { say: "One way to hold the price there is to buy what is left over. Often the government does. Four sacks at 18 coins each cost it 72 coins of tax money every week.", at: "bl", set: { ...PAY, floor: LAW, row: 0, weeks: YEAR, pay: 1 }, ...see(PAY, [[-26, 20, 0], [320, 20, 0], [48, 54, 140]], [0, 0, 6, 0], [[38, -20, 0], [264, -20, 0], [110, 62, 160]]) },
    { say: "A falling price tells farmers to bring less and buyers to take more. The shelf holds the price still, so nobody gets the message, and the heap grows.", at: "bl", set: { ...LAST, floor: LAW, row: 0, weeks: YEAR }, ...see(LAST, [[-288, -10, 0], [227, 161, 0], [-190, 0, 180]], [0, 0, 6, 0], [[-142, 0, 0], [30, -25, 0], [-56, 0, 140], [60, 134, 170]]) },
  ],
  play: { say: "Slide the shelf, then let ten weeks go by. Look for the heights where no heap grows.", at: "tl", set: { ...WEEKS, floor: 16, row: 1, weeks: 0, pay: 0, flag: 1 }, ...see(WEEKS, [...NINE, ...hill(false, 5)], [40, 0, 0, 0], [...ROWS_T, ...hill(true, 5)], [30, 0, 0, 0]), room: [0, 0.12, 1, 0.885], tallRoom: [0, 0.16, 1, 0.82] },
  buttons: [{ name: "weeks", label: "Let ten weeks go by", from: 8, lasts: 4, says: (s) => `After ten weeks ${Math.round(left(Math.max(FAIR, notch(s.floor))) * WAIT)} sacks have found no buyer` }],
  handles: [{ key: "floor", min: 10, max: 20, step: 2, glide: true, label: "Lowest price the law allows, in coins", from: 8, value: (s) => { const f = Math.round(notch(s.floor)), p = Math.max(FAIR, f); return f <= FAIR ? `The shelf hangs at ${f} coins, and the price rests at 14 without it` : `The shelf holds the price at ${f} coins, and ${Math.round(left(p))} sacks a week find no buyer`; }, at: (s, env) => { const [x, y] = BOARD(env.tall); return space(env, sight(s, env.tall)).p([x - 45, y - 14, notch(s.floor) * H - 2]); } }],
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look: K, tall, view: V } = env, c = sight(s, tall), w = space(g, c), slid = env.hands ? 1 : smooth(phase(s.floor, 0, 12)), floor = env.hands ? notch(s.floor) : s.floor > 16 ? s.floor : lerp(FAIR + 1, 16, phase(s.floor, 12, 16)), row = smooth(s.row), pay = smooth(s.pay), t = env.since?.weeks ?? Infinity, weeks = t === Infinity ? s.weeks : WAIT * phase(t, 0.1, 3.8), one = bag(w, K);
    const seen = (x, y, z = 30) => { const q = w.p([x, y, z]); return q[0] > V[0] - 60 && q[0] < V[2] + 60 && q[1] > V[1] - 60 && q[1] < V[3] + 60; }, [bx, by] = BOARD(tall), [hx, hy] = HEAP(tall), till = TILL(tall), far = tall ? 260 : 520;
    // the law slides its shelf in under the coin and lifts it. In your hands the shelf goes up and down the pile
    const off = -far * (1 - slid), p = Math.max(FAIR, lerp(FAIR, floor, phase(off, -96, -72)));
    shelf(w, K, [bx, by], floor, p, off);
    // the market: a sack for every farmer who comes at this price, and a buyer beside every sack that is sold
    range(9, (i) => {
      const at = spot(i, tall), come = clamp(brought(p) - i) * phase(row, 0.05 * i, 0.55 + 0.05 * i), stay = clamp(bought(p) - i) * phase(row, 0.05 * i, 0.55 + 0.05 * i), X = lerp(at.sack[0] + far, at.sack[0], smooth(come));
      if (come > 0.01 && seen(X, at.sack[1])) one([X, at.sack[1], 0], i, 0, true);
      if (i > 5 || stay < 0.01) return;
      const u = smooth(stay), q = [lerp(at.buyer[0] + far, at.buyer[0], u), at.buyer[1] + 40 * Math.sin(Math.PI * u)], [hat, coat] = WHO[i];
      if (seen(...q)) person(w, K, { at: q, hat, coat: K[coat], hatColor: hat === "scarf" ? K.paper : undefined, face: tall ? -70 : -90 });
    });
    const wait = [lerp(hx + 128, tall ? 74 : spot(brought(p) - 1, false).sack[0] + 60, row), lerp(hy - 62, tall ? 6 : 34, row)], f = wait.map((v, i) => lerp(v, till.farmer[i], pay)), look = lerp(lerp(-70, -120, row), -130, pay), n = left(p) * weeks, holds = row * smooth(s.flag) * (1 - phase(n, 0, 5));
    heap(w, K, [hx, hy], n, one, seen, s.flag, [f[0] - 23, f[1] - 13]);
    // the official holds the shelf in place, or pays for this week's four sacks. The farmer waits where the sacks are left
    const man = [lerp(bx - (tall ? 66 : 76) + off, till.man[0], pay), lerp(by - 10, till.man[1], pay)], hold = pay < 0.05;
    if (seen(...man)) person(w, K, { at: man, hat: "bowler", coat: K.blue, face: lerp(-60, -50, pay), reach: hold ? [[bx - 45 + off, by - 14, floor * H - 2], null] : pay > 0.95 ? [[man[0] + 27, man[1] - 12, 62], null] : [] });
    if (pay > 0.01) range(4, (k) => { const [x, y] = till.pile(k); stack(w, K, { at: [x, y, 0], n: LAW * phase(s.pay, 0.1 * k + 0.1, 0.1 * k + 0.7), seed: 7 + k, metal: (i) => (i % 10 === 9 ? K.silver : K.copper) }); const u = phase(s.pay, 0.1 * k, 0.1 * k + 0.5); if (u > 0.01) one([x + 27, y - 27, 90 * (1 - u) ** 2], 20 + k, 0, true); });
    const F = [Math.cos((look * Math.PI) / 180), Math.sin((look * Math.PI) / 180)], hang = [f[0] + F[1] * 15.4 + F[0] * 5, f[1] - F[0] * 15.4 + F[1] * 5, 27], grab = [f[0] - 23, f[1] - 13, 52];
    if (seen(...f)) person(w, K, { at: f, hat: "straw", coat: K.wheat, face: look, reach: pay > 0.95 ? [null, [f[0] - 27, f[1] - 14, 56]] : holds > 0.001 ? [null, hang.map((v, i) => lerp(v, grab[i], holds))] : [] });
    w.done();
  },
  notes: {
    answer: "If the floor is above the price where things settle, unsold goods pile up. At the higher price sellers bring more and buyers take less, so some of the goods find no buyer. Normally the price would fall until that stopped. The law blocks the fall, so the heap grows until somebody pays to take it away.",
    meet: [["The butter mountain", "From the late 1960s Europe kept the price of butter up by buying what nobody else bought. It filled so many cold stores that people called it the butter mountain."], ["Your first job", "A minimum wage is a floor under the price of an hour's work. Economists still argue over how many jobs it costs, and [many studies](https://www.gov.uk/government/publications/impacts-of-minimum-wages-review-of-the-international-evidence) find that modest ones cost few."], ["Airline seats", "Until 1978, regulators in the United States set the fares and kept them high. Airlines competed with food and extra flights instead, and in the early 1970s about half the seats flew empty."]],
    number: ["560", "million pounds of cheese, about 254,000 metric tons, belonged to the United States government at the end of 1981. It had bought the cheese to hold up the price of milk, and it gave a lot of it away."],
    wrong: ["Any floor under a price makes things pile up.", "A floor below the price that people already agree on does nothing at all. The shelf hangs there and the coin never touches it. It matters only when it holds the price above the place where it would rest."],
    about: { name: "Price floor", wiki: "https://en.wikipedia.org/wiki/Price_floor" }, see: ["economics/supply-and-demand", "economics/elasticity"],
  },
};
/** One tied linen sack, worked out once for this view and then drawn wherever it is wanted: one(at, seed, light, shadow). Hundreds of them cost little. */
function bag(w, K) {
  const g = w.g, o = w.p([0, 0, 0]), edge = (rings) => outline(rings.flatMap(([r, z]) => hoop([0, 0, z], r, 20).map((q) => { const v = w.p(q); return [v[0] - o[0], v[1] - o[1]]; }))), up = (z) => w.p([0, 0, z])[1] - o[1], paints = {};
  const body = edge([[13, 0], [16.4, 3], [17, 10], [15.6, 19], [11.4, 26], [5.4, 30]]), tie = edge([[5.6, 29.4], [5.6, 32.4]]), tuft = edge([[4.8, 32], [7.4, 36.5], [8.4, 38]]), linen = shade(K.paper, -0.12);
  const paint = (kind, light) => (paints[kind + "," + light] ??= (() => { const c = shade(linen, [-0.05, 0, 0.06][kind] + light); return { body: g.radial([-2, up(12)], 25, [[0, shade(c, 0.3)], [0.42, c], [1, mix(shade(c, -0.5), K.shadow, 0.25)]], [-8, up(21)]), tuft: shade(c, 0.14), tie: shade(K.red, light) }; })());
  return (at, seed, light = 0, shadow) => {
    if (shadow) cast(w, [...hoop(at, 15, 12), ...hoop([at[0], at[1], at[2] + 20], 15, 12), [at[0], at[1], at[2] + 38]]);
    w.paint([at[0], at[1], at[2] + 14], () => g.with({ at: w.p(at), rot: (hash(seed, 5) - 0.5) * 0.12 }, () => {
      const c = paint(Math.floor(hash(seed, 3) * 3), light), a = (hash(seed, 4) - 0.5) * 6;
      g.poly(body, { fill: c.body, stroke: K.edge, width: 1.1 });
      g.line([[[-3, up(28)], [-6 + a * 0.4, up(20)], [-8 + a, up(12)]], [[2.5, up(28)], [4 + a * 0.4, up(21)], [4.5 + a, up(15)]]], { stroke: shade(linen, -0.55), width: 0.9, alpha: 0.7 });
      g.poly(tuft, { fill: c.tuft, stroke: K.edge, width: 0.9 }).poly(tie, { fill: c.tie, stroke: K.edge, width: 0.8 });
    }));
  };
}
/** The first n sacks of the heap, with a flag on top that counts them. The flag stands on the ground beside the farmer until there is a heap, and comes in from above. Sacks walled in on every side that faces the reader are left out. */
function heap(w, K, [x0, y0], n, one, seen, flag, home) {
  const N = Math.min(CELLS.length, Math.floor(n + 1e-6)), f = n - N, list = CELLS.slice(0, N), all = new Set(list.map((c) => id(...c))), has = (l, i, j) => i >= 0 && j >= 0 && all.has(id(l, i, j)), rim = [];
  const where = ([l, i, j]) => [x0 + (i + l / 2) * D, y0 + (j + l / 2) * D, l * UP], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const flanks = [[0, -1], [1, 0], [-1, 0]].map(([i, j]) => { const v = [0.8 * i, 0.8 * j, 0.6]; return { i, j, see: Math.max(0, dot(v, w.eye)), light: (dot(v, w.light) - 0.8) * 0.42 }; });
  list.forEach((q, k) => {
    const [l, i, j] = q, at = where(q), open = flanks.filter((e) => e.see > 0.02 && !has(l, i + e.i, j + e.j)), sum = open.reduce((a, e) => a + e.see, 0), top = !has(l + 1, i - 1, j - 1) || !has(l + 1, i, j - 1);
    if (l === 0 || top) rim.push(...hoop([at[0], at[1], at[2] + (top ? 30 : 0)], 15, 6));
    if ((sum || top) && seen(...at)) one(at, k, sum ? open.reduce((a, e) => a + e.see * e.light, 0) / sum : -0.1);
  });
  if (rim.length) cast(w, rim);
  if (f > 0.02 && CELLS[N]) { const at = where(CELLS[N]); one([at[0], at[1], at[2] + 70 * (1 - f) ** 2], N, flanks[0].light); }
  if (flag < 0.02) return;
  const peak = where(list.reduce((a, b) => (b[0] > a[0] ? b : a), [0, 0, 0])), up = smooth(phase(n, 0, 6)), foot = [...peak.slice(0, 2), peak[2] + 36].map((v, i) => lerp([...home, 82][i], v, up) + (i === 2 ? 380 * (1 - smooth(flag)) : 0)), count = Math.round(n);
  w.paint([foot[0], foot[1], foot[2] - 50 * (1 - up)], () => {
    const g = w.g, k = eyeOf(w).k, h = 40 * k, low = lerp(82 * Math.sqrt(1 - eyeOf(w).se ** 2) * k, 0, up), s = 21 * k, W = s * (0.75 + 0.5 * String(count).length), pts = [[0, -h], [W, -h], [W - s * 0.28, -h + s / 2], [W, -h + s], [0, -h + s]];
    g.with({ at: w.p(foot) }, () => g.line([[0, low + 2], [0, -h - 3 * k]], { stroke: K.edge, thick: 3.4 * k }).line([[0, low + 1], [0, -h - 2 * k]], { stroke: K.wood, thick: 1.8 * k }).poly(pts, { fill: K.paper, stroke: K.edge, width: 1.1 }).type(String(count), [W * 0.46, -h + s * 0.54], s * 0.84, { fill: K.edge, weight: 600 }));
  }, { nudge: -8 - 52 * up });
}
/** The price: a pile of coins in front of a measuring board, the big gold coin on top, and the red shelf of the law. The pile fits through a hole in the shelf. The gold coin does not. */
function shelf(w, K, [x, y], floor, p, off) {
  w.box({ at: [x - 6, y + 38, 0], size: [116, 7, 124], color: K.wood });
  w.decal([x - 6, y + 34.4, 62], [1, 0, 0], [0, 0, -1], (g) => {
    g.line(range(24, (i) => [[-56, 62 - i * H], [i % 2 ? -52 : -48, 62 - i * H]]).slice(1), { stroke: K.paper, width: 1, alpha: 0.8 });
    for (let c = 2; c <= 22; c += 4) g.type(String(c), [-40, 62 - c * H], 9, { fill: K.paper, weight: 600 });
  });
  const cut = Math.min(FAIR, Math.floor(floor)), metal = (i) => (i % 10 === 9 ? K.silver : K.copper), z = floor * H - 5;
  cast(w, [...hoop([x, y, 0], R), ...hoop([x, y, FAIR * H], R)]); cast(w, hoop([x, y, p * H], 31)); if (off > -200) cast(w, [-46, 46].flatMap((a) => [-25, 25].map((b) => [x + off + a, y + b, z])));
  group(w, [x, y, 30], (q) => { // from the bottom up: the pile, the shelf, whatever part of the pile sticks out above it, the gold coin
    q.casts = [[]]; // the shadows are on the cloth already
    stack(q, K, { at: [x, y, 0], n: cut, seed: 4, metal });
    q.box({ at: [x + off, y, z], size: [92, 50, 5], color: K.red, layer: 1 });
    if (cut < FAIR) group(q, [x, y, 0], (u) => { u.casts = [[]]; stack(u, K, { at: [x, y, cut * H], n: FAIR - cut, seed: 9, metal: (i) => metal(i + cut) }); }, { layer: 2 });
    coin(q, K, { ...lying([x, y, p * H], 0), r: 31, h: 6, layer: 3 });
  });
  tag(w, K, { at: [x + 24, y - 25, p * H - 1], text: String(Math.round(p)), size: 18, side: 1, layer: 3 });
}
/** The outline around a cloud of points on the page. */
function outline(pts) {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const o = []; for (const q of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; };
  return [...half(s), ...half(s.reverse())];
}
