// A jug stands on a pile of coins, and the pile is the price. What you should write on your paper depends on whose number sets the height of the pile.
import { hash, lerp, clamp, phase, rad, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { H, R, cam as eyeOf, cast, coin, group, hoop, jug, lying, person, spindle, stack } from "./parts.mjs";

// ---- The numbers, in coins
const WORTH = 20, RIVAL = 16, REST = [11, 6];
/** rule 1: the winner pays the highest number. rule 2: the winner pays the second highest. A tie goes to the others. */
const sale = (mine, rival, rule) => { const all = [mine, rival, ...REST].sort((a, b) => b - a), win = mine > Math.max(rival, ...REST); return { win, pays: all[rule - 1], keep: win ? WORTH - all[rule - 1] : 0 }; };
const is = (m, r, rule, win, pays, keep) => { const s = sale(m, r, rule); if (s.win !== win || s.pays !== pays || s.keep !== keep) throw new Error("The numbers in the words are not the numbers in the drawing"); };
is(20, 16, 1, true, 20, 0); is(17, 16, 1, true, 17, 3); is(17, 18, 1, false, 18, 0); is(20, 16, 2, true, 16, 4); is(24, 22, 2, true, 22, -2); is(14, 16, 2, false, 14, 0);
const told = (s) => { const { win, pays, keep } = sale(Math.round(s.mine), Math.round(s.rival), Math.round(s.rule)); return win ? `You win and pay ${pays}, ${keep > 0 ? `so you are ${keep === 1 ? "one coin" : `${keep} coins`} ahead` : keep < 0 ? `so you lose ${keep === -1 ? "one coin" : `${-keep} coins`}` : "so you gain nothing"}` : `Somebody else gets the jug for ${pays}, and you gain nothing`; };

// ---- Where things stand. ring: around the jug, on the big screen, on the phone, and on the phone when your own pile is away.
// line: beside the post with the papers, on the big screen and on the phone, each when you lost and when you won. fix: they keep their place on the page while the camera turns.
const TALL = 60, WON = -32, K0 = 138, spot = (tall) => (tall ? { own: -75, post: [25, -16], lost: 83 } : { own: -86, post: [46, -21], lost: 122 });
const fix = (y, X0, X1) => (got, yaw) => [(lerp(X0, X1, got) + y * Math.sin(yaw)) / Math.cos(yaw), y];
const FOLK = [
  { limit: WORTH, hat: "scarf", coat: "red", ring: [[-134, -8], [-106, -30], [-88, -52]], line: [() => [-134, 22], fix(-82, -36, -70)], face: -38, look: -72 },
  { limit: RIVAL, hat: "bowler", coat: "blue", ring: [[72, -10], [46, -34], [24, -62]], line: [fix(14, 168, 152), fix(-90, 102, 56)], face: -142, look: -108 },
  { limit: REST[0], hat: "straw", coat: "wood", ring: [[8, 92], [18, 72], [12, 84]], line: [fix(104, 122, 108), () => [175, 90]], face: -118, look: -106 },
  { limit: REST[1], hat: "none", coat: "wheat", ring: [[-88, 88], [-78, 80], [-78, 92]], line: [fix(18, -30, 13), () => [-165, 110]], face: -62, look: -74 },
];
const sight = (s, tall) => (tall ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch }), cam = (yaw, pitch, yawT = yaw, pitchT = pitch) => ({ yaw, pitch, yawT, pitchT });
const box = (c, tall, pts, pad = [0, 0, 0, 0]) => { const w = space({ look: {} }, sight(c, tall)), q = pts.map(w.p), x = q.map((v) => v[0]), y = q.map((v) => v[1]), a = Math.min(...x) - pad[3], b = Math.min(...y) - pad[0]; return [a, b, Math.max(...x) + pad[1] - a, Math.max(...y) + pad[2] - b]; };
const see = (c, pts, pad, ptsT = pts, padT = pad) => ({ frame: box(c, false, pts, pad), tall: box(c, true, ptsT, padT) });
/** From x = a to x = b, up to height z. */
const span = (a, b, z, front = -24) => [[a, front, 0], [b, front, 0], [a, 0, z], [b, 0, z]], NONE = [0, 0, 0, 0];
const LOW = cam(-14, 13, -7, 22), YOU = cam(-20, 24, -26, 24), RING = cam(-4, 40, 8, 44), EYE = cam(24, 15, -10, 15), SECRET = cam(20, 19, 14, 20), SIDE = cam(-9, 15, -8, 20), NEXT = cam(14, 17, 10, 18), SAME = cam(-22, 21, -14, 22), OVERBID = cam(8, 12, 12, 18), BENCH = cam(5, 14, -3, 18), HIGH = cam(-20, 32, -11, 34);
const RINGED = [[-150, -20, 0], [90, -30, 0], [22, 100, 76], [-88, 100, 76]], RINGED_T = [[-100, -52, 0], [38, -66, 0], [18, 82, 74], [-86, 92, 74]];
const WON_T = (z) => [[-98, 0, 0], [66, 0, 0], [-32, 0, z], [0, -102, 0]], LOST_T = [[-56, 0, 0], [120, 0, 0], [83, 0, 150], [0, -96, 0]], BOTH_T = [[-98, 0, 0], [120, 0, 0], [0, 0, 184], [0, -98, 0]];
const SHUT = { open: 0, own: 1, post: 1, line: 1 };

export default {
  ask: "In an auction, should you say what a thing is really worth to you?",
  opening: { ...BENCH, open: 1, n: 0, post: 0, own: 0, mine: WORTH, rival: RIVAL, rule: 1, cards: 0, line: 0 },
  ...see(BENCH, span(-150, 180, 150)),
  title: { set: { ...LOW, n: 10 }, ...see(LOW, [[-142, -20, 0], [92, -30, 0], [-32, 0, 98]], NONE, RINGED_T, [0, 15, 0, 9]), room: [0.06, 0.06, 1, 0.83], tallRoom: [0, 0.08, 1, 0.74] },
  beats: [
    { say: "Four people want this jug. You are the one in red, and to you it is worth 20 coins. Nobody else knows your number.", at: "l", set: { ...YOU, own: 1 }, ...see(YOU, [[-150, -20, 0], [78, -30, 0], [-86, 0, 112]], NONE, [[-122, -40, 0], [0, -24, 0], [-86, 0, 104]]), room: [0.34, 0.06, 1, 1] },
    { say: "In an open auction the price grows coin by coin under the jug. Each hand stays up until the price reaches the most that person would pay.", at: "tl", set: { ...RING, n: 10 }, ...see(RING, RINGED, NONE, RINGED_T), room: [0.14, 0.13, 1, 0.98] },
    { say: "At 16 the last rival gives up. You pay 16 for a jug that is worth 20 to you, so you come out 4 coins ahead.", at: "r", set: { ...EYE, own: 1, n: 16, line: 1 }, ...see(EYE, [[-112, 0, 30], [-4, 0, 30], [-60, 0, 136]], NONE, [[-97, 0, 30], [-8, 0, 30], [-54, 0, 124]]) },
    { say: "Now make it secret. Everyone writes one number on paper. The highest wins, and pays what the paper says. Write 20 and you win the jug, but you gain nothing.", at: "bl", set: { ...SECRET, ...SHUT }, ...see(SECRET, span(-150, 160, 150), NONE, WON_T(158)) },
    { say: "So you write less. At 17 you would keep 3 coins. But you can't see the other numbers, and if someone wants the jug more and writes 18, it is gone. You can only guess how low is safe.", at: "tl", set: { ...SIDE, ...SHUT, mine: 17, rival: 18 }, ...see(SIDE, span(-150, 186, 146), NONE, LOST_T) },
    { say: "Change one rule:\nthe winner pays the\nsecond highest number.", size: "l", at: "tl", set: { ...NEXT, ...SHUT, rule: 2 }, ...see(NEXT, [[-60, -20, 36], [84, -20, 36], [-32, 0, 138]], NONE, [[-62, -20, 24], [66, -20, 24], [-32, 0, 140]]), room: [0.35, 0.11, 1, 1] },
    { say: "You write 20 and the next paper says 16, so you pay 16 and keep 4 coins. It ends the way the open auction did.", at: "tr", set: { ...SAME, ...SHUT, rule: 2 }, ...see(SAME, span(-152, 84, 140), NONE, WON_T(142)), room: [0.04, 0.1, 0.72, 0.97] },
    { say: "Write 24 and you may win, but pay 22 for a jug worth 20 to you. Write 14 and you may lose it to a 16 that your 20 would have beaten.", at: "bl", set: { ...OVERBID, ...SHUT, rule: 2, mine: 24, rival: 22 }, ...see(OVERBID, span(-150, 182, 166), NONE, WON_T(168)) },
    { say: "Under this rule the truth is safe. Your number decides only whether you win. The next one down sets the price. Writing less can lose you the jug, but it can never make it cheaper.", at: "bl", set: { ...HIGH, n: 16, cards: 1 }, ...see(HIGH, RINGED, [-6, 0, -10, 0], RINGED_T, [0, 27, 0, 14]), tallRoom: [0, 0.09, 1, 0.78] },
  ],
  play: { say: "The coins above the gold line are your gain. Under one of the two rules, one number is never a mistake. Find it.", at: "tl", set: { ...BENCH, ...SHUT, mine: 18, rival: 15, n: 0, rule: 1, cards: 0 }, ...see(BENCH, span(-150, 180, 186), NONE, BOTH_T), room: [0, 0.13, 1, 0.91], tallRoom: [0, 0.15, 1, 0.75] },
  choices: true, buttons: [["first", "Pay the highest number", 1], ["second", "Pay the second highest", 2]].map(([name, label, rule]) => ({ name, label, from: 10, lasts: 1, set: { rule }, says: (s) => `${rule === 1 ? "The winner now pays the highest number" : "The winner now pays the second highest number"}. ${told({ ...s, rule })}` })),
  handles: [
    { key: "mine", min: 4, max: 24, step: 1, label: "The number on your paper", from: 10, value: (s) => `You write ${Math.round(s.mine)}. ${told(s)}`, at: (s, env) => pull(s, env, s.mine, -1) },
    { key: "rival", min: 15, max: 24, step: 1, label: "The highest number of the others", from: 10, value: (s) => `The best rival writes ${Math.round(s.rival)}. ${told(s)}`, at: (s, env) => pull(s, env, s.rival, 1) },
  ],
  thumb: 0, strip: [2, 5, 6, 8],
  draw(g, s, env) {
    const { look: K, tall } = env, v = sight(s, tall), w = space(g, v), yaw = rad(v.yaw), flat = !tall && !env.thumb && env.h < 480, sold = 1 - smooth(s.open), post = smooth(s.post);
    // the sale at these numbers, blended while the rule or a paper is changing
    const all = [s.mine, s.rival, ...REST].sort((a, b) => b - a), win = phase(s.mine - Math.max(s.rival, ...REST), 0, 1), pays = lerp(all[0], all[1], smooth(s.rule - 1)), n = lerp(s.n, pays, sold), got = lerp(1, win, sold);
    const { post: POST, lost: LOST, own: OWN } = spot(tall), at = [lerp(LOST, WON, smooth(got)), -46 * Math.sin(Math.PI * got) * sold], z = n * H;
    const slid = 1 - phase(s.own, 0, 0.42); // your first coin slides in across the cloth, and the others pile up on it
    if (s.own > 0.002) pile(w, K, { at: [OWN - 14 * slid, -430 * slid], n: 1 + (WORTH - 1) * phase(s.own, 0.36, 1), seed: 5, metal: (i) => mix(i % 10 === 9 ? K.silver : K.copper, K.edge, 0.2 * s.line * got * clamp(n - i)) });
    pile(w, K, { at, n, seed: 2, metal: (i) => (i % 10 === 9 ? K.copper : K.silver), crown: K.gold }); jug(w, K, { at: [...at, z], k: 1.24, layer: 0.5 });
    // the people. The papers they hold up are the ones that hang on the post
    const show = phase(s.cards, 0.1, 0.5), hands = FOLK.map((f, i) => {
      const a0 = tall ? [0, 1].map((k) => lerp(f.ring[2][k], f.ring[1][k], s.own)) : [f.ring[0][0], f.ring[0][1] - (flat ? [0, 27, 0, 40][i] * (1 - s.cards) : 0)], a1 = f.line[tall ? 1 : 0](got, yaw), p = [lerp(a0[0], a1[0], post) + s.cards * [0, tall ? 8 : 24, tall ? 14 : 26, 0][i], lerp(a0[1], a1[1], post) - (i === 1 && !tall ? 22 * s.cards : 0)];
      const look = lerp(f.face, f.look - v.yaw, tall ? post : 0), a = rad(look), side = [Math.sin(a), -Math.cos(a)], j = side[1] < 0 ? 1 : -1, held = i === 3 ? j : -j; // j: the arm on the reader's side. held: the one that shows a paper
      const bid = (1 - sold) * phase(f.limit - s.n, 0, 0.7) * phase(s.n, 0, 1) * (1 - s.cards), glad = sold * (i === 0 ? win : i === 1 ? 1 - win : 0), near = (k, up) => (k === j ? 5 * (1 - up) : 0), hand = (k, up) => [p[0] + k * side[0] * lerp(11, 19, up) + 3.6 * Math.cos(a) * (1 - up) - near(k, up) * Math.sin(yaw), p[1] + k * side[1] * lerp(11, 19, up) + 3.6 * Math.sin(a) * (1 - up) - near(k, up) * Math.cos(yaw), lerp(19, 66, up)];
      const arms = [-1, 1].map((k) => { return hand(k, Math.max(glad, k === j ? bid : 0, k === held ? show : 0)); });
      person(w, K, { at: p, h: TALL, hat: f.hat, coat: K[f.coat], hatColor: f.hat === "scarf" ? K.paper : undefined, face: look, reach: arms }); return hand(held, show);
    });
    if (post > 0.001 || s.cards > 0.001) {
      const up = 330 * (1 - phase(post, 0, 0.62)), [x, y] = POST; // the post is set down from above, and leaves the same way once the papers are gone
      if (post > 0.001) spindle(w, { at: [x, y, up], layers: [[K.wood, [[12, 0], [12, 3], [4, 6], [3, 10], [3, K0 - 8], [5, K0 - 5], [3, K0 - 1], [0, K0]]]] });
      [s.mine, s.rival, ...REST].forEach((num, i) => { const e = i ? 1 : -1, fly = phase(s.cards, 0.02 + 0.045 * i, 0.32 + 0.045 * i); paper(w, K, { at: [x + e * 3, y, up + num * H], hand: hands[i], fly, text: String(Math.round(num)), size: lerp(i < 2 ? 19 : 14, 16, fly), side: lerp(e, i ? -1 : 1, fly), color: i ? K.paper : mix(K.paper, K.red, 0.4), layer: 6 + [0.3, 0.2, 0, 0][i] }); });
    }
    if (s.line > 0.56) { // the gold line at the height of the price, from the pile to the paper that set it
      const near = (X, more) => X - 21 * Math.sin(yaw) + more / Math.cos(yaw), y = -21 * Math.cos(yaw); // it runs along the side of the piles that faces the reader
      const a = lerp(POST[0], near(OWN, -26), got), b = lerp(near(WON, 22), Math.max(POST[0], near(at[0], 26)), post), pts = [[a, y, z], [lerp(a, b, phase(s.line, 0.55, 1)), y, z]];
      w.line(pts, { stroke: K.edge, thick: 2.6, layer: 4 }).line(pts, { stroke: K.gold, thick: 1.5, layer: 4 });
    }
    w.done();
  },
  notes: {
    answer: "It depends on what the winner pays. If you pay your own number, write less than the thing is worth to you, and guess how much less is safe. If you pay the second highest number, your bid only decides whether you win, so the best bid is the truth.",
    meet: [["A house with many offers", "Each family hands in one sealed offer, and the winner pays what it wrote. So most hold something back, and wonder afterward whether it was too much or too little."], ["Stamps by mail", "In 1893 a stamp dealer in Massachusetts sold to collectors by letter. The highest letter won the stamp, and paid only a few cents more than the second highest had offered."], ["Flowers in the Netherlands", "The price starts high and falls. The first buyer to press a button gets the flowers at that price. Waiting is cheaper, until somebody else presses."]],
    number: ["1961", "The year William Vickrey published the reason why paying the second highest number makes the truth the best bid. It helped win him a Nobel Prize in 1996."],
    wrong: ["Charging only the second highest number loses the seller money.", "Buyers hold back when they pay their own number, and stop holding back when they do not. If they are alike and each knows what the thing is worth to them, in theory the seller earns the same on average."],
    about: { name: "Vickrey auction", wiki: "https://en.wikipedia.org/wiki/Vickrey_auction" }, see: ["economics/supply-and-demand", "economics/elasticity"],
  },
};
const long = (text, s) => s * (0.76 + 0.44 * text.length);
/** Where a paper is held: at its far end, so the number on it stays clear. */
function pull(s, env, v, side) { const [x, y] = spot(env.tall).post, q = space(env, sight(s, env.tall)).p([x, y, v * H]); return [q[0] + side * (6 + long(String(Math.round(v)), 19)), q[1]]; }
/** A pile that grows and shrinks without a coin in the air: the coin on its way thickens in its place. crown: the color of one more coin that always lies on top. */
function pile(w, K, { at: [x, y], n, metal, crown, seed }) {
  if (n <= 0.01) return; const body = crown ? Math.max(0, n - 1) : n, N = Math.floor(body + 1e-4), f = body - N; cast(w, [...hoop([x, y, 0], R), ...hoop([x, y, n * H], R)]);
  group(w, [x, y, n * H * 0.4], (q) => {
    q.casts = [[[0, 0]]]; // its shadow is on the cloth already
    const lay = (i, z, h, color, nudge) => { const l = lying([x + (hash(i, seed + 3) - 0.5) * 3.4, y + (hash(i, seed + 9) - 0.5) * 3.4, 0], (hash(i, seed + 1) - 0.5) * 50); l.at[2] = z + h / 2; coin(q, K, { ...l, h, metal: color, shadow: false, nudge }); };
    if (N === 1) lay(0, 0, H, metal(0), -100); if (N > 1) stack(q, K, { at: [x, y], n: N, seed, metal, turn: (hash(N - 1, seed + 1) - 0.5) * 50 });
    if (f > 0.01) lay(N, N * H, f * H, mix(metal(N - 1), metal(N), phase(f, 0, 0.6)), -300);
    if (crown) lay(77, body * H, Math.min(1, n) * H, crown, -600);
  });
}
/** A paper with a number. On the post its point touches the wood at the height of the number. fly: 0 on the post, 1 on a string in somebody's hand. side runs from 1 to -1 as it turns over. */
function paper(w, K, { at, hand, fly, text, size, side, color, layer }) {
  w.paint(at, () => {
    const g = w.g, k = eyeOf(w).k, s = size * k, W = long(text, s), X = (u) => side * u * s, a = w.p(at), b = w.p(hand), tip = [b[0] + side * s * 0.9, b[1] + s * 0.6], p = [lerp(a[0], tip[0], fly), lerp(a[1], tip[1], fly) - 22 * k * Math.sin(Math.PI * fly)], pts = [[0, 0], [X(0.42), -s / 2], [side * W, -s / 2], [side * W, s / 2], [X(0.42), s / 2]], rot = 0.09 * side * fly;
    g.with({ at: p, rot }, () => {
      g.with({ at: [s * 0.06, s * 0.1] }, () => g.poly(pts, { fill: K.shadow, alpha: 0.4 })); g.poly(pts, { fill: color, stroke: K.edge, width: 1.1 }).ellipse([X(0.28), 0], Math.abs(side) * s * 0.07, s * 0.07, { fill: K.edge });
      g.with({ at: [(X(0.4) + side * W) / 2, s * 0.05], scale: [Math.max(0.02, Math.abs(side)), 1] }, () => g.type(text, [0, 0], s * 0.8, { fill: K.edge, weight: 600 }));
    });
    const tie = phase(fly, 0.8, 1); if (tie > 0.01) { const c = [p[0] + X(0.28), p[1]], m = [lerp(b[0], c[0], 0.35), Math.max(b[1], c[1]) + s * 0.05], d = `M${b[0]} ${b[1]} Q${m[0]} ${m[1]} ${c[0]} ${c[1]}`; g.line(d, { stroke: K.edge, thick: s * 0.035 + 2 * g.px, alpha: tie }).line(d, { stroke: shade(K.wheat, 0.3), thick: s * 0.035, alpha: tie }); }
  }, { layer });
}
