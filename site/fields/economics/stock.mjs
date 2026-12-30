import { clamp, hash, lerp, part, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { H, coin, lying, person, stack, tossed } from "./parts.mjs";
import { HOUSE, SHARES, bakery, faceNow, farHouse, newspaper, roofShadow, share, slot, worth } from "./_stock.mjs";

// A sale happens where the best offer meets the lowest price anybody will take. Its price is then the price of all 1,000 shares.
// bid: where the front buyer stands, ask: where the first owner stands. Both walk on a tape with one square for every coin.
const LINE = -58, PILE = -104, TAPE = [-128, -176], LOW = 5, HIGH = 12;
const pitchOf = (tall) => (tall ? 46 : 64), X = (n, tall) => (n - 9.5) * pitchOf(tall), aside = (tall) => (tall ? 21 : 26);
const flat = (yaw, pitch) => { const a = rad(yaw), b = rad(pitch); return ([x, y, z]) => [x * Math.cos(a) - y * Math.sin(a), -(x * Math.sin(a) + y * Math.cos(a)) * Math.sin(b) - z * Math.cos(b)]; };
const fit = (yaw, pitch, pts, [l, t, r, b] = [0, 0, 0, 0]) => { const q = pts.map(flat(yaw, pitch)), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys); return [x - l, y - t, Math.max(...xs) - x + l + r, Math.max(...ys) - y + t + b]; };
// a frame for a phone: as wide as those points, and tall enough to fill the space above the words
const high = (yaw, pitch, pts, pad, ratio = 1.6) => { const [x, y, a, b] = fit(yaw, pitch, pts, pad), h = Math.max(b, a * ratio); return [x, y + b - h, a, h]; };
const crowd = (a, b, tall, top = 104) => [a, b].flatMap((n) => [[X(n, tall), LINE, 0], [X(n, tall), TAPE[1], 0], [X(n, tall), LINE, top]]);

// How the front pair stands. m: 0 apart, 1 on the same number. Until then nothing is sold, whatever anybody offers.
const state = (s) => { const b = s.bid, a = Math.max(s.ask, b), m = clamp(1 - (a - b)); return { a, b, m, deal: lerp(s.deal * smooth(m), m, s.auto), wave: lerp(s.wave, part(m, 0.3, 1), s.auto) }; };
const shown = (s) => { const q = state(s); return Math.round(q.m > 0.5 ? q.b : s.last); };
const said = (s) => { const q = state(s), p = shown(s); return q.m > 0.5 ? `A share is sold for ${p}. All ${SHARES.toLocaleString("en-US")} prices now say ${p}, and the bakery is worth ${worth(p)} coins` : `The two have not met, so every price still says ${p}, and the bakery is worth ${worth(p)} coins`; };
const grip = (s, env, n, k) => space(env, { yaw: s.yaw, pitch: s.pitch }).p([X(n, env.tall) + k * aside(env.tall) * state(s).m + (k > 0 ? 9 : 0), LINE - 14, 42]);
const along = (p, s, env, k) => { const a = grip(s, env, LOW, k), b = grip(s, env, HIGH, k), d = [b[0] - a[0], b[1] - a[1]]; return clamp(LOW + ((HIGH - LOW) * ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1])) / (d[0] ** 2 + d[1] ** 2), LOW, HIGH); };
const keep = (s) => { const q = state(s); return q.m > 0.95 ? Math.round(q.b) : s.last; }; // once a sale is made, its price stays when the two walk apart

const OPEN = { lift: 1, mkt: 1 }, SOLD = { ...OPEN, deal1: 1, next: 1, tags: 1, sum: 1 }, FELL = { ...SOLD, bid: 8, ask: 8, deal: 1 };
const peak = [12, 12, 276 + 54];

export default {
  ask: "How can a company lose billions in one day?",
  opening: { yaw: -31, pitch: 23, lift: 0, tags: 0, sum: 0, mkt: 0, deal1: 0, next: 0, bid: 10, ask: 11, last: 10, deal: 0, wave: 0, news: 0, city: 0, auto: 0 },
  frame: fit(-31, 23, [...HOUSE, [0, 0, 352]], [16, 6, 16, 16]), tall: high(-31, 23, [...HOUSE, [0, 0, 352]], [6, 6, 6, 10], 1.22),
  title: { set: { tags: 1, wave: 0.55, bid: 8, lift: 0.9 }, at: "bl", room: [0, 0, 1, 1], frame: [-352, -380, 576, 360], tall: [-113, -372, 272, 416] },
  beats: [
    { say: `This bakery is cut into ${SHARES.toLocaleString("en-US")} equal pieces, 100 in front and ten deep. Each piece is called a share.`, at: "r", set: { lift: 1 } },
    { say: "Whichever piece you hold, it is a thousandth of the whole bakery, and of all it earns.", at: "l", set: { lift: 1, yaw: -20, pitch: 18 }, frame: fit(-20, 18, [peak], [27, 27, 38, 36]), tall: high(-20, 18, [peak], [24, 0, 26, 38]) },
    { say: "On the left are people who want a share, each standing at the most coins they would pay. On the right are owners, each at the fewest they would take.", at: "bl", set: { ...OPEN, yaw: -9, pitch: 30 }, frame: fit(-9, 30, crowd(4.6, 15.4, false, 210), [0, 0, 0, 6]), tall: high(-9, 30, crowd(6.4, 13.6, true), [0, 0, 0, 14]) },
    { say: "One buyer steps up to 10, and one owner comes down to meet him. Ten coins go to the owner, and none to the bakery.", at: "bl", set: { ...OPEN, deal1: 0.836, yaw: -17, pitch: 24 }, frame: fit(-17, 24, crowd(8.6, 11.8, false, 166), [0, 0, 0, 0]), tall: high(-17, 24, crowd(8, 12, true), [0, 0, 0, 12]) },
    { say: `Every share now shows that price. ${SHARES.toLocaleString("en-US")} shares at 10 coins each make the bakery worth ${worth(10)}. That total is called its market capitalization, or market cap.`, at: "l", set: { ...SOLD, yaw: -24, pitch: 15 }, frame: fit(-24, 15, [[-120, 0, 72], [120, 0, 72], [120, 200, 192], [0, 24, 288]], [8, 10, 0, 0]), tall: high(-24, 15, [[-120, 0, 0], [120, 0, 0]], [4, 0, 26, 24]) },
    { say: "Then the paper says a second bakery will open next door. Buyers expect this one to earn less, so they all step back.", at: "bl", room: [0, 0, 1, 1], set: { ...SOLD, news: 1, bid: 8, yaw: 9, pitch: 36 }, frame: fit(9, 36, crowd(3.8, 14.8, false, 180), [0, 0, 0, 128]), tall: high(9, 36, crowd(6, 13, true), [0, 0, 0, 92]) },
    { say: "The prices still say 10. Then one worried owner wants out today. She walks down to the best offer and sells for 8.", at: "br", set: { ...SOLD, bid: 8, ask: 8, deal: 0.795, yaw: 16, pitch: 25 }, frame: fit(16, 25, crowd(5.9, 10.4, false, 164)), tall: high(16, 25, crowd(6, 10.2, true), [0, 0, 0, 12]) },
    { say: "One share sells for 8,\nand the other\n999 follow.", size: "l", at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { ...FELL, wave: 0.57, yaw: -13, pitch: 11 }, frame: [-210, -327, 262, 164], tall: [-124, -291, 228, 330] },
    { say: `The bakery is worth ${worth(8)} now. Eight coins changed hands and ${(worth(10).replace(",", "") - worth(8).replace(",", "")).toLocaleString("en-US")} are gone, though nobody took them.`, at: "br", set: { ...FELL, wave: 1, yaw: -7, pitch: 20 }, frame: fit(-7, 20, [...crowd(6.6, 10.6, false), [120, 0, 176], [-120, 0, 176]], [0, 0, 14, 14]), tall: high(-7, 20, crowd(6.2, 11.8, true), [0, 0, 0, 14]) },
    { say: "All shares of this bakery are alike, so each is worth what the last one sold for. A giant has billions of them. One sale at two coins less, and billions are gone.", at: "bl", set: { ...FELL, wave: 1, city: 1, yaw: -27, pitch: 33 }, frame: [-820, -692, 1700, 1010], room: [0, 0, 1, 1], tall: [-370, -1110, 780, 1290] },
  ],
  play: { say: "Walk the two people in front.\nWith a single sale, cut what\nthe bakery is worth in half.", at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { ...SOLD, bid: 10, ask: 11, auto: 1, deal: 0, wave: 0, city: 0, news: 0, yaw: -8, pitch: 27 }, frame: fit(-8, 27, [...crowd(4.4, 14.6, false), [0, 240, 288]], [0, 24, 0, 20]), tall: high(-8, 27, crowd(4.25, 12.95, true), [0, 0, 0, 20], 1.6) },
  handles: [
    { keys: ["bid", "ask", "last"], ranges: [[LOW, HIGH], [LOW, HIGH], [LOW, HIGH]], step: 1, glide: true, from: 11, label: ["The most anybody offers for a share, in coins", null, null], value: (s) => `The best offer is ${Math.round(state(s).b)}. ${said(s)}`, at: (s, env) => grip(s, env, state(s).b, -1), drag: (p, s, env) => { const n = along(p, s, env, -1); return { bid: n, ask: Math.max(s.ask, n), last: keep(s) }; } },
    { keys: ["ask", "last"], ranges: [[LOW, HIGH], [LOW, HIGH]], step: 1, glide: true, from: 11, label: ["The least the first owner will take, in coins", null], value: (s) => `The first owner asks ${Math.round(state(s).a)}. ${said(s)}`, at: (s, env) => grip(s, env, state(s).a, 1), drag: (p, s, env) => ({ ask: Math.max(along(p, s, env, 1), s.bid), last: keep(s) }) },
  ],
  thumb: 0, strip: [1, 3, 6, 8],
  draw(g, s, env) {
    const { look, tall } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), q = state(s), step = smooth(part(s.deal1, 0, 0.36)), d1 = part(lerp(s.deal1, 1, part(s.next, 0, 0.32)), 0.3, 1), carry = smooth(part(s.next, 0.24, 0.44)), off = aside(tall), at = (n) => X(n, tall), from = Math.round(s.last), st = { tags: s.tags, wave: q.wave, from, to: q.b, sum: s.sum, spot: at(q.b) };
    bakery(w, look, st);
    if (s.city > 0.001) for (let j = 0; j < 5; j++) for (let i = -5; i <= 5; i++) { if (!i && !j) continue; const u = 1 - smooth(part(s.city, 0.04 * Math.abs(i) + 0.05 * j, 0.7 + 0.03 * Math.abs(i) + 0.03 * j)), x = i * 340 + (j % 2) * 170 + Math.sign(i || 0) * 2600 * u, y = j * 430 + (i ? 0 : 4200 * u), p = w.p([x, y + 120, 140]); if (p[0] > env.view[0] - 330 && p[0] < env.view[2] + 330 && p[1] > env.view[1] - 330 && p[1] < env.view[3] + 330) farHouse(w, look, [x, y]); }
    tape(w, look, s, tall, lerp(from, q.b, smooth(part(q.wave, 0, 0.5))));
    if (s.news > 0.001) { const u = smooth(s.news); newspaper(w, look, [lerp(640, tall ? 24 : 176, u), lerp(-1100, -290, u), 0], lerp(70, -7, u)); }
    // the two lines. Everybody hops from number to number. Pair 0 makes the first sale and walks off, pair 1 makes the second.
    const F = (a) => [Math.cos(rad(a)), Math.sin(rad(a))], hop = (n) => 8 * Math.abs(Math.sin(Math.PI * n)), away = smooth(part(s.next, 0.3, 1)), FACE = { b: -52, s: -128 };
    const place = (side, i, n, shift) => { const k = side === "b" ? -1 : 1, come = 14 * (1 - smooth(part(s.mkt, 0.08 + i * 0.05, 0.72 + i * 0.05))), v = n + k * come, gone = i ? 0 : away; return [at(v) + k * shift + k * 700 * gone ** 2, LINE - 1500 * gone, hop(v) * (come > 0.001 || !Number.isInteger(n) ? 1 : 0) + (gone ? 7 * Math.abs(Math.sin(gone * 34)) : 0)]; };
    const nb = (i) => (i ? lerp(9 - i, q.b - (i - 1), s.next) : lerp(9, 10, step)), ns = (i) => (i ? lerp(11 + i, i === 1 ? q.a : Math.max(10, q.a) + i, s.next) : lerp(11, 10, step)), ease = [1, 0.55, 0.25, 0.08];
    const seen = (p) => { const v = w.p([p[0], p[1], 40]); return v[0] > env.view[0] - 90 && v[0] < env.view[2] + 90 && v[1] > env.view[1] - 120 && v[1] < env.view[3] + 120; };
    const hands = (p, a, h) => { const f = F(a), S = [f[1], -f[0]], one = (k) => { const x = lerp(k * 15.4, k * 14.6, h), y = lerp(5, 25, h); return [p[0] + S[0] * x + f[0] * y, p[1] + S[1] * x + f[1] * y, p[2] + lerp(27, 38, h)]; }; return [one(-1), one(1)]; }, held = (p, a) => { const f = F(a); return { at: [p[0] + f[0] * 25, p[1] + f[1] * 25, p[2] + 38], spin: a + 90 }; };
    const BUY = [{ coat: look.copper }, { coat: look.blue, hat: "straw" }, { coat: shade(look.wood, 0.08) }, { coat: look.wheat, hat: "bowler" }, { coat: look.red }], OWN = [{ coat: look.blue, hat: "bowler" }, { coat: look.red, hat: "scarf", hatColor: shade(look.paper, 0.1) }, { coat: look.wheat, hat: "straw" }, { coat: look.copper }, { coat: shade(look.wood, 0.08), hat: "straw" }];
    const now = (base, p) => faceNow(look, base, st, p);
    range(5, (i) => {
      const d = i === 0 ? d1 : i === 1 ? q.deal : 0, wide = i === 0 ? off * step : off * q.m * (ease[i - 1] ?? 0), b = place("b", i, nb(i), wide), o = place("s", i, ns(i), i === 1 ? wide : i ? 0 : wide), fly = smooth(part(s.mkt, i * 0.05, 0.8 + i * 0.05)), take = smooth(part(d, 0, 0.42)), A = held(o, FACE.s), B = held(b, FACE.b);
      if (seen(b)) person(w, look, { ...BUY[i], at: b, face: FACE.b, reach: hands(b, FACE.b, smooth(part(d, 0.16, 0.4))) });
      if (seen(o)) person(w, look, { ...OWN[i], at: o, face: FACE.s, reach: hands(o, FACE.s, Math.max(i ? 0 : carry, smooth(part(fly, 0.6, 1)) * (1 - smooth(part(d, 0.02, 0.26))))) });
      // the share: on top of the bakery, lifted off, in the owner's hands, in the buyer's hands
      const up = i ? 0 : smooth(s.lift), p0 = slot(i), p1 = [p0[0], p0[1], p0[2] + 54 * up], c = [lerp(p1[0], A.at[0], 0.4), -150, p1[2] + 70], bez = (u) => p1.map((v, j) => v * (1 - u) ** 2 + 2 * c[j] * u * (1 - u) + A.at[j] * u * u);
      const pos = take > 0 ? A.at.map((v, j) => lerp(v, B.at[j], take) + Math.sin(Math.PI * take) * [0, -16, 44][j]) : bez(fly), spin = take > 0 ? lerp(A.spin, B.spin, take) : lerp(-9 * up, A.spin, fly), tip = Math.sin(Math.PI * fly) * 24 + Math.sin(Math.PI * take) * -16;
      if (!i && up > 0 && fly < 0.3) roofShadow(w, look, p1, spin, up * (1 - smooth(part(fly, 0, 0.3))));
      if (fly < 1 || seen(pos)) share(w, look, i, { at: pos, spin, tip, open: Math.max(smooth(part(s.lift, 0.35, 0.95)) * (i ? 0 : 1), smooth(part(fly, 0.1, 0.6))), now });
      // the price, coin by coin, out of the buyer's pocket
      if (d > 0.3) {
        const n = i ? Math.round(q.b) : 10, seed = 11 + i * 7, up = i ? 0 : carry, foot = [o[0] + lerp(3, -17, up), o[1] + lerp(PILE - LINE, -26, up), up * (o[2] + 40)], to = (k) => lying([foot[0] + (k ? (hash(k, seed + 3) - 0.5) * 2.38 : 0), foot[1] + (k ? (hash(k, seed + 9) - 0.5) * 2.38 : 0), foot[2] + k * H], (hash(k + 1, seed) - 0.5) * 50), start = { at: [b[0] - 1, b[1] + 11, 34], axis: [1, 0, 0], up: [0, 0, 1] }, u = (k) => part(d, 0.3 + (0.58 * k) / n, 0.42 + (0.58 * k) / n), down = range(n, u).filter((v) => v >= 0.999).length;
        if (down) stack(w, look, { at: foot, n: down, metal: look.copper, seed, loose: 0.7 }); for (let k = down; k < n; k++) if (u(k) > 0) coin(w, look, { ...tossed(start, to(k), u(k), { high: 84, flips: 1 }), metal: look.copper });
      }
    });
    w.done();
  },
  notes: {
    answer: "A company's stock is the company cut into shares. When they are all alike, the company is worth the last price paid for one share, times all the shares there are. When bad news makes buyers offer less, the next sale changes the price of every share, even those nobody sold. With billions of shares, that can be billions in a day.",
    meet: [
      ["The evening news", "On 27 January 2025 the chip maker Nvidia lost nearly 600 billion dollars of its worth. News of a cheap Chinese AI made buyers think fewer of its chips would be needed, and each share sold for about 17 percent less."],
      ["Your street", "When one house sells for less than expected, every house like it is said to be worth less, though nobody else has moved."],
      ["Amsterdam, 1602", "Anyone living in the Dutch Republic could buy shares in its East India Company, and soon people were selling them to each other in the open air. The year is on the gable of the bakery."],
      ["Stock splits", "A company can cut each share in two. There are twice as many, each at half the price, and the company is worth what it was before."],
    ],
    number: ["999", "How many shares changed price without being sold, when one out of a thousand went for less."],
    wrong: ["When a company loses billions on the stock market, that money has left the company.", "Shares are traded between their owners, so the company's bank account is untouched. What fell is the price people will pay for a piece of it."],
    about: { name: "Stock", wiki: "https://en.wikipedia.org/wiki/Stock" }, see: ["economics/supply-and-demand", "economics/bond", "mathematics/expected-value"],
  },
};

// The tape of prices rolls out in front of both lines. The gold frame lies around the last price paid.
function tape(w, look, s, tall, price) {
  const L0 = X(0.5, tall), end = lerp(L0 - 1000, X(26.5, tall), smooth(s.mkt)), U = pitchOf(tall), [ya, yb] = TAPE, ink = mix(look.edge, look.wood, 0.1), mid = (ya + yb) / 2;
  if (s.mkt < 0.001) return; const r = lerp(17, 7, s.mkt);
  if (end > L0) {
    w.paint([0, mid, 0], () => { w.g.poly([[L0, yb - 3], [end, yb - 3], [end, ya], [L0 + 3, ya]].map(([x, y]) => w.p([x + 3, y, 0])), { fill: look.shadow, alpha: 0.4 }).poly([[L0, yb], [end, yb], [end, ya], [L0, ya]].map(([x, y]) => w.p([x, y, 1])), { fill: shade(look.paper, 0.04), stroke: look.edge, width: 1.1 }); }, { layer: -2.6 });
    w.decal([0, mid, 1], [1, 0, 0], [0, -1, 0], (h) => { const D = (ya - yb) / 2, n = Math.min(26, Math.floor((end - L0) / U)); h.line([[[L0, -D + 3.4], [end, -D + 3.4]], [[L0, D - 3.4], [end, D - 3.4]]], { stroke: ink, thick: 0.8 }).line(range(n, (i) => { const x = X(i + 1.5, tall); return [[x, -D + 3.4], [x, D - 3.4]]; }), { stroke: ink, thick: 0.9 }).line(range(n * 4, (i) => { const x = L0 + ((i + 1) * U) / 4; return [[x, -D + 3.4], [x, -D + (i % 4 === 1 ? 9 : 7)]]; }), { stroke: ink, thick: 0.6, alpha: 0.8 }); range(n, (i) => h.type(String(i + 1), [X(i + 1, tall), 3.4], 31, { fill: ink, weight: 600 })); }, { layer: -2.5 });
  }
  if (s.mkt < 0.999) w.cylinder({ at: [end, yb, r], axis: "y", r, h: ya - yb, color: look.paper, layer: -0.8 });
  const u = smooth(part(s.deal1, 0.25, 0.7)); if (u > 0.001) w.decal([X(price, tall), mid - 700 * (1 - u), 2], [1, 0, 0], [0, -1, 0], (h) => { const a = U / 2 - 1, b = (ya - yb) / 2 + 3; h.with({ at: [2.4, 2.6] }, () => h.rect(-a, -b, a * 2, b * 2, { r: 3, stroke: look.shadow, thick: 5, alpha: 0.4 })); h.rect(-a, -b, a * 2, b * 2, { r: 3, stroke: look.edge, thick: 6.4 }).rect(-a, -b, a * 2, b * 2, { r: 3, stroke: look.gold, thick: 4.8 }).line([[-a - 1.4, b], [-a - 1.4, -b - 1.4], [a, -b - 1.4]], { stroke: shade(look.gold, 0.5), thick: 0.9 }); }, { layer: -2.4 });
}
