import { clamp, hash, lerp, phase, rad, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { H, R, bank, cast, coin, lying, person, print, tossed } from "./parts.mjs";

// Ten real coins go around. The bank keeps one coin for every ten promises, so round after round it owes 10 + 9 + 8.1 + ... = 10 / 0.1 = 100.
// A promise is a paper disc the size of a coin. New ones are pushed up through the roof, so the oldest are at the top.
const COINS = 10, YAW = -13, PITCH = 16, CHIMNEY = [0, 16, 111];
const STEP = 5, HOME = [-104, -34, STEP], HER = [104, -88, 0], HIS = [194, -76, 0]; // where the coins lie: on the bank's own step, with the borrower, with the carpenter
/** On the last screen the camera comes nearer when the tower is short. */
const zoom = (s, tall) => 1 + (tall ? 0.15 : 0.66) * s.near * (1 - clamp((s.sum - COINS) / 90)) ** 1.2;
/** The promises that are kept t seconds after everybody has been sent in: one for every coin. */
const kept = (s, since) => (s.near > 0.5 && Number.isFinite(since?.run) ? phase(since.run, 1.7, 3.9) * COINS : 0);
/** Who comes on the day everybody comes, in the order of the queue. Each of them holds five promises. */
const queue = (i) => { const side = i % 2 ? 1 : -1, row = Math.floor(i / 2); return { side, row, X: side * (72 + (side < 0 ? 62 : 0) + (row % 4) * 62 + (row > 3 ? 30 : 0) + (row > 7 ? -34 : 0) + 8 * hash(i, 1)), Y: -142 - Math.floor(row / 4) * 46 - 14 * hash(i, 4) }; };
const at2 = ([x, y, z]) => { const a = rad(YAW), b = rad(PITCH); return [x * Math.cos(a) - y * Math.sin(a), -(x * Math.sin(a) + y * Math.cos(a)) * Math.sin(b) - z * Math.cos(b)]; };
/** Promises after j loans have come back, when the bank keeps the share k. */
const owed = (j, k = 0.1) => (COINS * (1 - (1 - k) ** (j + 1))) / k;
/** Where every coin is after `laps` trips. A pile that is moved coin by coin arrives upside down, three times a trip. */
function coins(laps) {
  const n = Math.floor(laps + 1e-9), f = laps - n; let pile = range(COINS, (i) => i);
  const lent = (j) => Math.round(COINS * 0.9 ** (j + 1));
  for (let j = 0; j < n; j++) { const k = COINS - lent(j); pile = [...pile.slice(0, k), ...pile.slice(k).reverse()]; }
  const k = lent(n), stay = COINS - k, leg = f < 0.36 ? 0 : f < 0.64 ? 1 : 2, t = [f / 0.34, (f - 0.38) / 0.24, (f - 0.66) / 0.34][leg];
  const up = pile.slice(stay), order = leg === 1 ? [...up].reverse() : up, from = [HOME, HER, HIS][leg], to = [HER, HIS, HOME][leg], z0 = leg === 0 ? stay : 0, z1 = leg === 2 ? stay : 0;
  const lie = ([x, y, z], i, id) => lying([x + (hash(id, 3) - 0.5) * 3, y + (hash(id, 9) - 0.5) * 3, z + i * H], (hash(id, 5) - 0.5) * 50);
  return [...pile.slice(0, stay).map((id, i) => ({ id, ...lie(HOME, i, id) })), ...order.map((id, i) => {
    const turn = k - 1 - i, u = clamp((t - turn * 0.6 / k) / 0.4); return { id, ...tossed(lie(from, z0 + i, id), lie(to, z1 + turn, id), smooth(u), { high: leg === 2 ? 62 : 46, flips: 0 }) };
  })];
}
/** The run: the first two in the queue take five coins each, from the top of the pile. */
function grab(list, t) {
  return list.map((o, i) => { const k = COINS - 1 - i, u = clamp((t - 1.6 - 0.16 * k) / 0.7), { X, Y } = queue(k % 2); return { id: o.id, ...tossed(o, lying([X + (k % 2 ? -38 : 38), Y - 8, Math.floor(k / 2) * H], (hash(k, 5) - 0.5) * 50), smooth(u), { high: 54, flips: 0 }) }; });
}
export default {
  ask: "How can a bank lend out more money than it has?",
  opening: { laps: 0, full: 0, sum: 100, crowd: 0, tell: 0, near: 0 },
  frame: [-190, -205, 320, 235], tall: [-178, -225, 258, 290],
  title: { set: { full: 1 }, frame: [-122, -232, 262, 258], tall: [-178, -330, 320, 370], at: "bl" },
  beats: [
    { say: "Picture a simple bank that deals only in coins. You bring ten, and it writes ten promises on paper. Hand one back, and you get a coin.", at: "r", set: {} },
    { say: "The bank keeps one coin in ten and lends the rest. A woman borrows nine, and will pay them back over the years.", at: "bl", set: { laps: 0.36 }, frame: [-166, -190, 312, 222], tall: [-178, -190, 322, 240] },
    { say: "She gives all nine to a carpenter for mending her roof.", at: "tr", set: { laps: 0.64 }, frame: [72, -94, 200, 140], tall: [76, -120, 176, 172] },
    { say: "He puts them in the same bank, and it writes nine more promises. Still ten coins. Now nineteen promises.", at: "r", set: { laps: 1, tell: 1 }, frame: [-165, -225, 225, 250], tall: [-160, -245, 300, 290] },
    { say: "The coins go out again, and come back again. One in ten stays behind each time, so every loan is smaller. In the end they add up to ninety.", at: "l", set: { laps: 3, tell: 1 }, frame: [-172, -312, 420, 345], tall: [-168, -330, 400, 380] },
    { say: "Ten coins now stand under a hundred promises.", size: "l", at: "l", set: { laps: 3, full: 1, tell: 1 }, frame: [-190, -640, 400, 680], tall: [-190, -640, 420, 690] },
    { say: "Banks today don't wait for the coins. When they agree to a loan, they write new promises into the borrower's account, and note down the same amount as a debt. Here are twenty more of each, and not one coin has moved.", at: "l", set: { laps: 3, full: 1, tell: 1, sum: 120 }, frame: [-190, -735, 440, 775], tall: [-190, -735, 460, 790] },
    { say: "It works because a promise buys as much as a coin, and few people want their coins on the same day. If everyone comes at once, ten coins cannot keep even a hundred promises.", at: "bl", set: { laps: 3, full: 1, crowd: 1 }, frame: [-330, -250, 640, 318], tall: [-190, -300, 352, 400] },
  ],
  play: { say: "Pull the paper tower up or down, then send everyone in at once. Find the tallest tower that keeps every promise.", at: "l", buttons: "left", set: { laps: 3, full: 1, sum: 50, tell: 1, crowd: 0, near: 1 }, frame: [-190, -640, 400, 680], tall: [-176, -640, 420, 690] },
  handles: [{ key: "sum", from: 9, min: 10, max: 100, label: "Promises the bank has written", value: (s) => `${Math.round(s.sum)} promises on ten coins, so the bank keeps ${Math.round(1000 / s.sum)} coins for every hundred promises`, at: (s, env) => at2([CHIMNEY[0], CHIMNEY[1], CHIMNEY[2] + (s.sum - kept(s, env.since)) * H]).map((v) => v * zoom(s, env.tall)) }],
  buttons: [{ name: "run", label: "Send everyone in", from: 9, lasts: 4.2, says: (s) => (Math.round(s.sum) <= COINS ? "Two people come. Both get their coins, and no promise is left" : `The first two people take all ten coins. ${Math.round(s.sum) - COINS} promises are left with no coin behind them`) }],
  thumb: 0, strip: [1, 3, 7, 8],
  draw(g, s, { look, view, since, tall }) {
    const w = space(g, { yaw: YAW, pitch: PITCH, scale: zoom(s, tall) }), t = s.near > 0.5 && Number.isFinite(since?.run) ? since.run : -1, paid = kept(s, since);
    const n = Math.floor(s.laps + 1e-9), grown = lerp(owed(n), owed(n + 1), phase(s.laps - n, 0.7, 1)), T = lerp(grown, s.sum, s.full) - paid, q = 1 - COINS / s.sum;
    // the chimney the promises come out of, and the tower of them, all standing behind the gable
    const [cx, cy, cz] = CHIMNEY, top = cz + T * H, tint = [look.red, look.blue, look.wheat, look.silver, look.copper], round = (m) => (q < 0.01 ? 0 : Math.max(0, Math.floor(Math.log(Math.max(1e-6, 1 - ((m + 0.5) * (1 - q)) / COINS)) / Math.log(q) + 1e-6)));
    // the bottom step of the bank runs on to the left, and the bank's coins lie on it
    const step = [[-131, -62], [-64, -62], [-64, -6], [-131, -6]]; cast(w, step.flatMap(([x, y]) => [[x, y, 0], [x, y, STEP]])).box({ at: [-97.5, -34, 0], size: [67, 56, STEP], color: shade(look.paper, -0.06), layer: -0.5 });
    if (paid < COINS - 0.5) w.paint(HOME, () => { const p = w.p([HOME[0] + 5, HOME[1] - 1, STEP]), k = zoom(s, tall); g.shadow(p, 25 * k, 25 * k * Math.sin(rad(PITCH)), 0.55); }, { layer: -0.4 });
    bank(w, look, { at: [0, 0] });
    w.paint([cx, cy, cz], () => {
      const P = w.p, c = P([cx, cy, cz]), k = Math.hypot(P([1, 0, 0])[0] - P([0, 0, 0])[0], P([0, 1, 0])[0] - P([0, 0, 0])[0]), se = Math.sin(rad(PITCH)), x = g.ctx, e = g.px;
      const tube = (cxp, ya, yb, r, fill, line) => { x.beginPath(); x.ellipse(cxp, ya, r, r * se, 0, 0, Math.PI); x.ellipse(cxp, yb, r, r * se, 0, Math.PI, TAU); x.closePath(); x.fillStyle = fill; x.fill(); if (line) { x.strokeStyle = look.edge; x.lineWidth = line * e; x.stroke(); } };
      const roll = (X, r, col) => g.linear([X - r, 0], [X + r, 0], [[0, shade(col, -0.12)], [0.2, shade(col, 0.14)], [0.36, shade(col, 0.22)], [0.7, shade(col, -0.16)], [1, shade(col, -0.42)]]);
      const gable = [[-70, 84], [0, 112.4], [70, 84]].map(([X, Z]) => P([X, -30, Z])), sky = view[1] - 50;
      g.with({ clip: [gable[0], gable[1], gable[2], [gable[2][0], sky], [gable[0][0], sky]] }, () => {
        const r = 25 * k, base = P([cx, cy, 96])[1]; tube(c[0], base, c[1], r, roll(c[0], r, look.blue), 1.2); g.ellipse(c, r, r * se, { fill: shade(look.blue, 0.3), stroke: look.edge, width: 1 }); g.ellipse(c, 21.8 * k, 21.8 * k * se, { fill: look.edge });
        const N = Math.ceil(T - 1e-6), rr = R * k; x.save(); x.beginPath(); x.ellipse(c[0], c[1], 21.8 * k, 21.8 * k * se, 0, 0, Math.PI); x.lineTo(c[0] - 21.8 * k, sky); x.lineTo(c[0] + 21.8 * k, sky); x.closePath(); x.clip();
        for (let m = N - 1; m >= 0; m--) {
          const z = top - (m + 1) * H, dx = (hash(m, 2) - 0.5) * 2.6, dy = (hash(m, 7) - 0.5) * 2, a = P([cx + dx, cy + dy, z]), b = P([cx + dx, cy + dy, z + H]), y = (u) => lerp(a[1], b[1], u); if (y(1) > view[3] + 40 || y(0) < view[1] - 40) continue;
          tube(a[0], y(0), y(1), rr + e, look.edge); tube(a[0], y(0), y(1), rr, roll(a[0], rr, look.paper)); tube(a[0], y(0.24), y(0.76), rr, roll(a[0], rr, tint[round(m) % 5]));
          g.ellipse(b, rr, rr * se, { fill: shade(look.paper, 0.12), stroke: look.edge, width: 0.7 });
        }
        x.restore();
      });
    }, { layer: 1 });
    if (T > 0.05) w.decal([cx + (hash(0, 2) - 0.5) * 2.6, cy + (hash(0, 7) - 0.5) * 2, top], [1, 0, 0], [0, -1, 0], (h) => print(h, look, { r: R, tint: look.blue }), { layer: 2 });
    // the ten coins. One is gold, so it can be followed.
    for (const { id, ...o } of t > 0 ? grab(coins(s.laps), t) : coins(s.laps)) coin(w, look, { ...o, metal: id === 9 ? look.gold : look.copper });
    // you, the woman who borrows, the carpenter
    person(w, look, { at: [-158, -27], coat: look.red, face: -18, reach: [[-126, -26, 49], [-125, -46, 46]] });
    person(w, look, { at: [140, -64], coat: shade(look.paper, -0.22), hat: "scarf", hatColor: look.copper, face: -140, reach: [[120, -84, 42], [116, -60, 44]] });
    person(w, look, { at: [232, -52], coat: look.blue, hat: "straw", apron: look.wheat, face: -150, reach: [[212, -78, 42], [206, -52, 44]] });
    // the other half of a new loan: what the borrower owes, as many slips as there are new promises
    const debt = s.near > 0.5 ? 0 : clamp(s.sum - 100, 0, 20) * s.full, OWES = [185, -112, 0];
    if (debt > 0.01) {
      cast(w, range(24, (i) => [OWES[0] + R * Math.cos((i / 24) * TAU), OWES[1] + R * Math.sin((i / 24) * TAU), debt * H * (i % 2)]));
      w.paint(OWES, () => {
        const x = g.ctx, e = g.px, k = zoom(s, tall), rr = R * k, ry = rr * Math.sin(rad(PITCH)), N = Math.ceil(debt - 1e-6);
        for (let i = 0; i < N; i++) {
          const dx = (hash(i, 12) - 0.5) * 2.6, a = w.p([OWES[0] + dx, OWES[1], i * H]), b = w.p([OWES[0] + dx, OWES[1], Math.min(debt, i + 1) * H]), body = (q, ya, yb, fill) => { x.beginPath(); x.ellipse(a[0], ya, rr + q, ry, 0, 0, Math.PI); x.ellipse(a[0], yb, rr + q, ry, 0, Math.PI, TAU); x.closePath(); x.fillStyle = fill; x.fill(); }, y = (u) => lerp(a[1], b[1], u), shine = (c) => g.linear([a[0] - rr, 0], [a[0] + rr, 0], [[0, shade(c, -0.12)], [0.3, shade(c, 0.2)], [1, shade(c, -0.42)]]);
          body(e, y(0), y(1), look.edge); body(0, y(0), y(1), shine(look.paper)); body(0, y(0.24), y(0.76), shine(look.red)); g.ellipse(b, rr, ry, { fill: shade(look.paper, 0.12), stroke: look.edge, width: 0.7 });
        }
      });
    }
    // the day everybody comes
    const crowd = t > 0 ? clamp(t / 1.7) : s.crowd;
    if (crowd > 0.001) range(t > 0 ? Math.ceil(Math.round(s.sum) / 5) : 22, (i) => {
      const { side, row, X, Y } = queue(i), k = phase(crowd, 0.02 * row, 0.55 + 0.04 * row), x = X + side * 760 * (1 - k), far = Math.hypot(X, Y + 40);
      const hop = Math.abs(Math.sin((x - X) / 16)) * 3 * (k < 1 ? 1 : 0), f = (Math.atan2(-40 - Y, -X) * 180) / Math.PI, d = [(-X / far) * 26, ((-40 - Y) / far) * 26], up = i % 3 !== 1 ? k : 0, sx = [-d[1] / 2.4, d[0] / 2.4];
      person(w, look, { at: [x, Y, hop], face: f, coat: [look.red, look.blue, look.wheat, shade(look.paper, -0.25), look.copper, shade(look.silver, -0.2)][(i * 5 + row) % 6], hat: ["bowler", "scarf", "none", "straw", "bowler", "none", "scarf"][(i * 3 + 1) % 7], hatColor: i % 7 === 3 ? look.wheat : undefined, h: 76 + 12 * hash(i, 8), reach: [null, up > 0.3 ? [x + d[0] - sx[0], Y + d[1] - sx[1], hop + lerp(34, 74, phase(up, 0.3, 1))] : null] });
    });
    if (s.tell > 0) {
      const o = { alpha: s.tell, size: 16, bold: true, anchor: "start" }, c = w.p([cx, cy, cz + T * H]), h = w.p([HOME[0], -62, 0]);
      g.label(`${Math.round(T)} promises`, [c[0] + 30 * zoom(s, tall), c[1] + 10], o).label("10 coins", [h[0], h[1] + 16 * g.px], { ...o, anchor: "middle", alpha: s.tell * (1 - clamp(crowd * 4)) });
      if (debt > 0.01) { const d = w.p([OWES[0], OWES[1], debt * H]); g.label(`${Math.round(debt)} owed back`, [d[0], d[1] - 20 * g.px], { ...o, anchor: "middle", alpha: s.tell * phase(debt, 1, 6) }); }
    }
    w.done();
  },
  notes: {
    answer: "When a bank agrees to a loan, it writes the money into the borrower's account. That is a new promise, and the borrower owes the same amount back. No coins have to move, so a bank can owe far more than it holds. With one coin for every ten it owes, ten coins stand behind a hundred promises. Rules, and loans that may never be paid back, set the limit.",
    meet: [["Your bank balance", "It is not a pile of cash with your name on it. It is a number the bank has promised to pay you when you ask."], ["A new mortgage", "Today the bank types the loan straight into the borrower's account. The promise comes first, and no coins move at all."], ["Bank runs", "In 1933 so many Americans asked for their money at once that the president closed every bank in the country for a week."], ["Paying a loan back", "It runs the other way. As the debt is paid, the promises it made are crossed out, and there is less money again."]],
    number: ["0%", "The share of deposits that banks in the United States have been required to hold in reserve since March 2020. In the euro area it was 1 percent at the end of 2026. Other rules, and careful bankers, set the real limit."],
    wrong: ["A bank lends out your savings, so somebody else has your money now.", "Your balance stays the same while the loan is out. Both of you can spend, and that is why lending adds to the amount of money."],
    about: { name: "Fractional-reserve banking", wiki: "https://en.wikipedia.org/wiki/Fractional-reserve_banking" }, see: ["economics/bond", "economics/compound-interest", "economics/inflation"],
  },
};
