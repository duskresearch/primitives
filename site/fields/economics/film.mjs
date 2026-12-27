// The Economics page: one gold coin rolls, flips and falls across a green cloth, from the first bargain to the top of the tallest pile.
// Everything stands in one space. The camera moves by moving the point it looks at, and d says how far the coin has come.
import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, hash, length, lerp, noise2, part, phase, polar, rad, range, smooth, through } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { H, R, apples, bank, bankSlot, cloth, coin, engrave, jug, lace, loaf, lying, meadow, person, print, rolling, rosette, sheep, sheet, spindle, stack, tag, tossed } from "./parts.mjs";

// ---- Where everything stands: x is right, y is away, z is up
const ROW = -560, PAIR = 94, PAY = [22, 18, 14, 10, 6], ASK = [6, 10, 14, 18, 22], MID = 2, DEAL = 14, pairX = (i) => (i - MID) * PAIR;
const BANK = [300, -930], BOOK = { x: 300, top: -990, line: 54, w: 156 }, NAMES = ["Ann", "Ben", "Cora", "Dan", "Eve", ""], lineAt = (i) => [BOOK.x - 42, BOOK.top - 58 - i * BOOK.line, 0.8];
const RING = [240, -1830], LANE = 84, onRing = (r, deg) => polar(r, rad(deg), RING);
const LAND = [600, -2530], LW = 235, LD = 150;
const LAST = [260, -3450];

// ---- The way the coin goes
const IN = through([[-900, 90], [-600, 40], [-300, 6], [0, 0], [24, -9], [32, -36], [24, -84], [6, -142], [-18, -206], [-46, -276], [-76, -332], [-104, -372]], 14);
const lap = range(16, (i) => onRing(LANE, 180 + i * 30));
const OUT = through([[260, -1372], [258, -1420], [290, -1490], [296, -1560], [230, -1610], [166, -1680], [146, -1750], ...lap, [320, -1932], [400, -1990], [440, -2080], [412, -2180], [376, -2270], [372, -2400], [416, -2590], [520, -2702], [640, -2740], [700, -2810], [650, -2890], [520, -2950], [390, -3030], [290, -3150], [262, -3290], [260, -3346]], 14);
const LI = length(IN), LO = length(OUT), near = (path, p) => { let run = 0, best = [Infinity, 0]; path.forEach((q, i) => { if (i) run += Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]); const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < best[0]) best = [d, run]; }); return best[1]; };
const START = near(IN, [0, 0]), RIN = near(OUT.slice(0, OUT.findIndex((p) => p[1] < RING[1] - 40)), onRing(LANE, 180)), TURN = LANE * TAU;
const stand = (at) => ({ at, axis: [0, -1, 0], up: [0, 0, 1] }), slot = bankSlot(BANK), TOP1 = lying([pairX(MID) - 21, ROW, (DEAL - 1) * H], 8), TOP2 = lying([...LAST, 74 * H], 8);
const LEGS = [
  { len: LI, go: (u) => rolling(IN, u * LI, { start: -START / R }) },
  { len: 170, go: (u) => tossed(rolling(IN, LI, { start: -START / R }), TOP1, u, { high: 42, flips: 0 }) },
  { len: 50, go: () => TOP1 },
  { len: 260, go: (u) => tossed(TOP1, stand([slot[0], slot[1], slot[2] + 24]), u, { high: 18, flips: 1 }) },
  { len: 60, go: (u) => ({ ...stand([slot[0], slot[1], slot[2] + lerp(24, -22, u)]), above: slot[2] }) },
  { len: 30, go: () => null },
  { len: 110, go: (u) => tossed(stand([BANK[0], BANK[1] - 16, 30]), lying(lineAt(1)), u, { high: 24, flips: 0 }) },
  ...range(4, (i) => ({ len: 120, go: (u) => tossed(lying(lineAt(i + 1)), lying(lineAt(i + 2)), part(u, 0.2, 1), { high: 44, flips: 1 }) })),
  { len: 130, go: (u) => tossed(lying(lineAt(5)), rolling(OUT, 0), part(u, 0.15, 1), { high: 34, flips: 0 }) },
  { len: LO, go: (u) => rolling(OUT, u * LO) },
  { len: 220, go: (u) => tossed(rolling(OUT, LO), TOP2, u, { high: 90, flips: 1 }) },
];
const FROM = LEGS.reduce((o, l) => [...o, o.at(-1) + l.len], [0]), at = (leg, u = 0) => FROM[leg] + u * LEGS[leg].len, ROLL = 12;
const ride = (d) => { const i = d >= FROM.at(-1) ? LEGS.length - 1 : clamp(FROM.findIndex((f) => d < f) - 1, 0, LEGS.length - 1); return LEGS[i].go(clamp((d - FROM[i]) / LEGS[i].len)); };
const ringD = (deg) => at(ROLL) + RIN + ((deg - 180) / 360) * TURN, BUY = at(ROLL) + near(OUT, [520, -2702]);

/** On the way to the first scene the coin keeps step with the camera, so it never rolls off the page. */
const together = (s) => { const to = at(1, 0.72), y = -s.fy; return y >= -ROW || s.d >= to ? s.d : y < 372 ? lerp(START, LI, y / 372) : lerp(LI, to, (y - 372) / (-ROW - 372)); };
/** A camera that swings a little to one side between two scenes keeps what it finds there out of the words. */
const swerve = (y, from, to, by, turns = 1) => { const u = (y - from) / (to - from); return u > 0 && u < 1 ? by * Math.sin(Math.PI * turns * u) : 0; };

// ---- Looking. Every frame is measured from the point being looked at.
const look = (x, y, z, yaw, pitch) => ({ fx: x, fy: y, fz: z, yaw, pitch }), box = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];

export default {
  flow: true, live: true, still: 1.2, cover: 0, thumb: 0,
  ask: "When the price of bread goes up, some people stop buying it and somebody else starts baking it.",
  opening: { ...look(0, 0, 20, -26, 15), d: START, swing: 0 },
  frame: box(60, 50), tall: box(50, 60),
  title: { at: "l", set: { swing: 1 }, room: [0.31, 0.03, 1, 0.97], tallRoom: [0, 0.06, 1, 0.68], frame: box(46, 45, -5.4, 0), tall: box(46, 60, 0, 0) },
  stops: [
    { stop: "Price", say: "Each copper pile is the most a shopper would pay for a loaf. Each silver pile is the least a baker would take. Bread is sold until the two meet.", go: 0, set: { ...look(0, ROW, 50, -10, 17), d: at(1, 0.72) }, frame: box(470, 200, 0, -34), tall: box(204, 250, -42, -22), at: "tl" },
    { say: "Here both say 14, so 14 is the price. Ask for more and bread is left over. Ask for less and shoppers go without.", set: { ...look(0, ROW, 62, 24, 21), d: at(2, 0.4) }, frame: box(172, 128, 10, 5), tall: box(150, 190, 24, -4), at: "tl", room: [0.1, 0.12, 1, 1] },
    { stop: "Money", say: "Put the coin in a simple bank, and it writes down that it owes you one. Then it lends the same coin to someone else.", go: 1, set: { ...look(BANK[0], BANK[1] - 30, 64, -17, 32), d: at(4, 0.42) }, frame: box(210, 210, 0, 26), tall: box(190, 260, 0, 20), at: "r" },
    { say: "It is spent, paid back in and lent again. There is one coin, and five people each have one in the book. A real bank skips the coin. It writes the loan straight into the book, and that is new money.", set: { ...look(BOOK.x - 4, lineAt(3)[1] - 8, 6, 9, 58), d: at(10, 0.62) }, frame: box(200, 196), tall: box(172, 250), at: "l" },
    { stop: "Trading", say: "Each of them makes one thing well and wants another. The coin goes around one way, and the goods go the other.", go: 2, set: { ...look(...RING, 20, -8, 52), d: ringD(292) }, frame: box(326, 262, 10, -20), tall: box(300, 400, 0, -40), at: "r" },
    { say: "One lap, and the coin is back where it began. Nobody has less money, and everybody has something they wanted more.", set: { ...look(RING[0] - 92, RING[1] + 50, 34, -25, 25), d: ringD(476) }, frame: box(186, 146, -9, -7), tall: box(136, 176, 5, -6), at: "l" },
    { stop: "Sharing", say: "The coin buys one more sheep. Its owner keeps all the wool, and everyone loses the grass it eats. If nobody agrees on a limit, everyone keeps adding, until the grass is thin and all of them earn less.", go: 3, set: { ...look(LAND[0], LAND[1] - 20, 8, -10, 42), d: BUY }, frame: box(372, 270, -46, -42), tall: box(286, 400, -8, -22), at: "l" },
    { say: "Ten people share 100 coins the way the world shares its wealth. The five on the left have two coins between them. The one in the bowler hat has 75.", set: { ...look(LAST[0], LAST[1], 178, -12, 17), d: FROM.at(-1) }, frame: box(420, 446, -20, 8), tall: box(400, 540, -6, 0), at: "tl", room: [0.12, 0.1, 1, 0.98] },
  ],
  draw(g, s, { look: K, t, tall }) {
    const D = together(s), a = { yaw: s.yaw, pitch: s.pitch }, y = s.fy, fx = s.fx + (tall ? swerve(y, ROW, BANK[1] - 30, 24) + swerve(y, LAND[1] - 20, LAST[1], -60) : swerve(y, ROW, BANK[1] - 30, 90) + swerve(y, RING[1], RING[1] + 50, 42, 2) + swerve(y, RING[1], RING[1] + 26, 26) + swerve(y, LAND[1] - 20, LAST[1], -150)), q = space(g, a).p([fx, s.fy, s.fz]), lift = tall ? swerve(y, 0, -400, 26) : 0, late = tall ? 190 * (1 - phase(-y, 120, 370)) : 0, open = (dy = 0) => space(g, { ...a, at: [-q[0], -q[1] - lift + dy] }), c = ride(D); // on a phone the coin keeps above the title, and the first piles come up after the title has gone
    const front = [], scenes = [[ROW, price], ...(D > at(2, 0.5) ? [[BANK[1] - 150, money]] : []), [RING[1], trade], [LAND[1], share], [LAST[1], people]];
    for (const [y, draw] of scenes) { // what lies far behind sinks into the cloth
      const f = phase(y - s.fy, 420, 760); if (f >= 1 || y - s.fy < -1200) continue;
      if (f > 0.01) { const w = open(); draw(w, K, D, t); w.done(); g.flood(K.ground, { alpha: f }); } else if (draw !== price || late < 0.5) front.push(draw);
    }
    const w = open(); track(w, K, s.fy, D); for (const draw of front) draw(w, K, D, t);
    if (c) { // on the first screen it turns a little in the light
      const b = rad(9 * s.swing * Math.sin(t * 0.7)), spun = ([x, y, z]) => [x * Math.cos(b) - y * Math.sin(b), x * Math.sin(b) + y * Math.cos(b), z];
      coin(w, K, { ...c, axis: spun(c.axis), up: spun(c.up), nudge: D > at(1, 0.9) && D < at(3) ? -30 : D > at(13, 0.9) ? -200 : c.above ? -60 : 0 });
    }
    w.done();
    if (late >= 0.5) { const v = open(late * Math.sin(rad(s.pitch)) * Math.cos(rad(s.yaw))); price(v, K, D); v.done(); }
  },
};

// The woven line, only where the coin has rolled. It thins out in the distance. Whole pieces are worked out once.
const PIECE = 72, weave = (path, from, to) => lace(path, { from, to, wide: 12, wave: 88, step: path === IN ? 2 : 5 }), WOVEN = [[IN, 0, LI], [OUT, FROM[ROLL], LO]].map(([path, from, all]) => ({ path, from, pieces: range(Math.ceil(all / PIECE), (i) => ({ a: i * PIECE, b: Math.min(all, (i + 1) * PIECE), lines: weave(path, i * PIECE, Math.min(all, (i + 1) * PIECE)) })) }));
function track(w, K, y, D) {
  for (const { path, from, pieces } of WOVEN) for (const { a, b, lines } of pieces) {
    const gone = D - from, far = lines[0][0][1] - y, k = 1 - phase(far, 220, 540); if (gone <= a + 0.5 || k <= 0.02 || far < -700) continue;
    engrave(w, K, gone >= b ? lines : weave(path, a, gone), { alpha: 0.7 * k, width: 1, cap: "butt" });
  }
}

// Five shoppers, five bakers. The gold line is the price: a copper pile that reaches it and a silver pile that stays under it can trade.
function price(w, K, D) {
  const z = DEAL * H, y = ROW - 23, end = pairX(4) + 62;
  for (let i = 0; i < PAY.length; i++) {
    stack(w, K, { at: [pairX(i) - 21, ROW, 0], n: PAY[i] - (i === MID ? 1 : 0), seed: i * 3 }); stack(w, K, { at: [pairX(i) + 21, ROW, 0], n: ASK[i], metal: K.silver, seed: i * 3 + 1 });
    if (PAY[i] >= ASK[i]) loaf(w, K, { at: [pairX(i), ROW - 46] });
  }
  for (const x of [-end, end]) spindle(w, { at: [x, y], layers: [[K.wood, [[8, 0], [8, 3], [3, 5], [2.6, z - 4], [4.4, z], [2.4, z + 5], [0, z + 6]]]] });
  w.line([[-end, y, z], [end, y, z]], { stroke: K.edge, thick: 2.6, layer: 1 }).line([[-end, y, z], [end, y, z]], { stroke: K.gold, thick: 1.6, layer: 1 });
  if (D > at(1, 0.95) && D < at(3, 0.35)) tag(w, K, { at: [pairX(MID) + 44, y, z], text: "14", size: 16, layer: 2 });
}

// The bank writes the coin down, then lends it. Each line in the book is a print of the same coin.
function money(w, K, D) {
  bank(w, K, { at: BANK });
  const long = 6 * BOOK.line + 48, wet = (i) => (i ? phase(D, at(5 + i, 0.98), at(5 + i, 0.98) + 14) : phase(D, at(4, 0), at(4, 0.3)));
  sheet(w, K, { at: [BOOK.x, BOOK.top - long / 2], size: [BOOK.w, long] }, (g) => {
    const X = -BOOK.w / 2, Y = -long / 2, ink = mix(K.blue, K.edge, 0.45);
    g.type("THE BANK OWES", [X + 14, Y + 17], 10.5, { fill: ink, weight: 600, anchor: "left", track: 1.4 }).line([[[X + 10, Y + 27], [-X - 10, Y + 27]], [[X + 10, Y + 29.4], [-X - 10, Y + 29.4]]], { stroke: ink, width: 0.9 });
    NAMES.forEach((name, i) => {
      const y = Y + 58 + i * BOOK.line, k = wet(i); g.line([[X + 10, y + BOOK.line / 2], [-X - 10, y + BOOK.line / 2]], { stroke: K.red, width: 0.8, alpha: 0.55 });
      if (k > 0) { print(g, K, { at: [-42, y], alpha: k }); g.type(name, [-8, y + 1], 25, { fill: ink, italic: true, anchor: "left", alpha: k }); }
    });
  });
}

// Four makers. While the coin rolls from one to the next, what it paid for slides back the other way.
const MAKERS = [[142, "toque", "paper", loaf], [212, "scarf", "blue", jug], [328, "straw", "wood", apples], [398, "none", "red", cloth]], OFF = 10.5;
function trade(w, K, D) {
  const turn = 180 + ((D - ringD(180)) / TURN) * 360, put = (i, deg, r = 120) => MAKERS[i][3](w, K, { at: onRing(r, deg), k: MAKERS[i][3] === cloth ? 0.85 : 1 });
  engrave(w, K, rosette(16, 68, { petals: 14, strands: 9 }).map((l) => l.map((p) => add(RING, p))), { alpha: 0.55 });
  MAKERS.forEach(([deg, hat, coat], i) => {
    const hand = (side) => [...add(onRing(139, deg), polar(8 * side, rad(deg + 90))), 34];
    person(w, K, { at: onRing(161, deg), hat, coat: K[coat], hatColor: hat === "scarf" ? K.paper : undefined, apron: i ? K.paper : K.blue, face: deg + 180, reach: [hand(-1), hand(1)] });
    put(i, deg + OFF); // one to keep making, and one that is sold to the maker before
    const buyer = i ? MAKERS[i - 1][0] : 398, u = smooth(part(turn, Math.max(184, i ? buyer + 8 : 412), i ? deg - 4 : 468));
    put(i, lerp(deg - OFF, (i ? buyer : 38) - OFF, u), 120 - 5 * Math.sin(Math.PI * u));
  });
}

// The meadow. Each new sheep walks in from the right and eats the same share of the grass.
const FLOCK = [[-150, 44], [-74, -28], [20, 66], [100, -4], [-30, 104], [150, 64], [-120, -72], [60, -72], [-184, -16], [-16, 18], [60, -118], [128, -72], [72, 26], [-92, 92], [-44, -108], [184, 14], [10, -50]], FIRST = 6, BELL = 10;
function share(w, K, D, t) {
  const step = 62, come = (i) => (i < FIRST ? 1 : clamp((D - BUY) / step + BELL - i + 0.62)), flock = FLOCK.reduce((n, _, i) => n + come(i), 0), gone = 0.62 * (1 - (1 - clamp((flock - FIRST) / (FLOCK.length - FIRST))) ** 1.8); // it wears thin and stays thin: past that, one more sheep no longer pays its owner
  meadow(w, K, { at: LAND, r: LW, deep: LD, sway: t, bare: (x, y) => clamp((gone - (0.5 + 0.5 * noise2(x / 46 + 3, y / 40 + 7, 4)) * 0.95) * 5 + 0.3) });
  FLOCK.forEach(([x, y], i) => { const u = come(i); if (u) sheep(w, K, { at: [LAND[0] + lerp(LW + 60, x, u), LAND[1] + lerp(y - 20, y, u)], face: u < 1 ? 180 : hash(i, 2) * 360, graze: u < 1 ? 0.05 : clamp(0.9 + 0.35 * Math.sin(t * 0.6 + i * 2.1)), bell: i === BELL ? K.gold : undefined }); });
  [[-190, 128, "straw", "red"], [36, 178, "bowler", "blue"], [228, 122, "scarf", "copper"]].forEach(([x, y, hat, coat]) => person(w, K, { at: [LAND[0] + x, LAND[1] + y], hat, coat: K[coat], face: (Math.atan2(-y, -x) * 180) / Math.PI, hatColor: hat === "scarf" ? K.paper : undefined }));
}

// Ten people and 100 coins. World Inequality Report 2026: the poorer half of the world has 2 percent of the wealth, the next four tenths 23, the richest tenth 75.
const CROWD = [[-190, -34, 0, "scarf", "wood"], [-162, 24, 0, "none", "blue"], [-131, 62, 0, "straw", "red"], [-99, 88, 1, "none", "copper"], [-67, 102, 1, "scarf", "blue"], [62, 102, 3, "straw", "wood"], [100, 82, 4, "none", "red"], [140, 42, 6, "scarf", "copper"], [176, -18, 10, "none", "blue"]];
function people(w, K) {
  const tens = (k) => (k % 10 === 9 ? K.silver : K.copper), [X, Y] = LAST;
  CROWD.forEach(([x, y, n, hat, coat], i) => {
    person(w, K, { at: [X + x, Y + y], hat, coat: K[coat], hatColor: hat === "scarf" ? K.paper : undefined, face: (Math.atan2(-y - 60, -x) * 180) / Math.PI });
    if (n) stack(w, K, { at: [X + x * 0.76 + (x < 0 ? -6 : 6), Y + y * 0.7 - 24, 0], n, seed: i + 40, metal: tens });
  });
  stack(w, K, { at: [...LAST, 0], n: 74, seed: 9, loose: 0.7, metal: tens }); person(w, K, { at: [X + 44, Y - 44], hat: "bowler", coat: K.paper });
}
