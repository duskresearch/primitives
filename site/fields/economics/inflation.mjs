// One loaf, cut into as many slices as there are coins to buy it. The gold coin lies on its own slice like a pat of butter, and the slice gets thinner under it.
import { clamp, lerp, phase, rad, range } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { H, R, cam as eyeOf, coin, lying, tag, tossed } from "./parts.mjs";
import { mint, seat } from "./_compound-interest.mjs";
import { TALL, WIDE, crumbs, slicer } from "./_inflation.mjs";

// ---- The market: every coin is spent, every slice is sold, so a slice is the loaf divided by the coins
const LOAF = 400, PILES = 10, ROW = -114, APART = 46, slice = (s) => s.bread / s.n;
// ---- The years: what one coin buys every five years when prices rise 2% a year. Together these 22 slices are about one loaf
const RISE = 0.02, STEP = 5, THIN = range(22, (k) => LOAF / PILES / (1 + RISE) ** (STEP * k)), CUT = THIN.reduce((l, t) => [...l, l.at(-1) + t], [0]), AIR = THIN.map((t) => 9 + 0.32 * t), END = CUT.at(-1) + AIR.slice(0, -1).reduce((a, b) => a + b, 0);
if (LOAF / PILES !== 2 * R || LOAF / 80 !== H || Math.abs(THIN[7] - THIN[0] / 2) > 0.01 || Math.abs(THIN[21] - H) > 0.01) throw new Error("The numbers in the words are not the numbers in the drawing");

/** Every slice from the near end: where it stands and how thick it is. fan sets them out by the year, split draws the fifth portion apart. */
function slices(s) {
  const t = slice(s), n = Math.max(Math.ceil(s.n - 1e-6), s.fan > 0 ? 22 : 0), cut = (j) => lerp(Math.min(j * t, s.bread), CUT[Math.min(j, 22)], s.fan); let air = 0;
  return range(n, (j) => { const a = cut(j), x = a + air * s.fan + s.split * (j < 8 ? -APART : j > 9 ? APART : 0); air += AIR[Math.min(j, 21)] * (j < 21 ? 1 : 0); return { j, x, t: cut(j + 1) - a }; });
}
const spot = (i, s) => (i + 0.5) * Math.max(2 * R, s.bread / PILES) + s.split * (i < 4 ? -APART : i > 4 ? APART : 0);

const cam = (yaw, pitch, yawT, pitchT) => ({ yaw, pitch, yawT, pitchT }), sight = (s, tall) => (tall ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch });
const box = (c, tall, pts, pad = [0, 0, 0, 0]) => { const w = space({ look: {} }, sight(c, tall)), q = pts.map(w.p), x = q.map((v) => v[0]), y = q.map((v) => v[1]), a = Math.min(...x) - pad[3], b = Math.min(...y) - pad[0]; return [a, b, Math.max(...x) + pad[1] - a, Math.max(...y) + pad[2] - b]; };
const see = (c, pts, pad, ptsT = pts, padT = pad) => ({ frame: box(c, false, pts, pad), tall: box(c, true, ptsT, padT) });
const block = (x0, x1, y0, y1, h) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [[x, y, 0], [x, y, h]]));
const GAP = 24, LAID = (t) => block(-GAP - TALL, -GAP, -WIDE, WIDE, t + H), BODY = (a, b) => block(a, b, -WIDE * 0.8, WIDE * 0.8, TALL), COINS = (a, b, h = H) => block(a, b, ROW - R, ROW + R, h);

const TITLE = cam(33, 25, 50, 34), WIDEC = cam(27, 33, 73, 46), MACRO = cam(40, 24, 66, 38), ABOVE = cam(11, 45, 80, 54), PRICE = cam(30, 27, 62, 40), LONG = cam(21, 29, 72, 44), THINC = cam(29, 17, 64, 28), YEARSC = cam(9, 50, 82, 56);

const told = (s) => { const n = Math.round(s.n / PILES), k = slice(s) / (LOAF / PILES); return `${n} ${n > 1 ? "coins" : "coin"} each for a loaf ${Math.round((100 * s.bread) / LOAF)}% as long as the first. One coin buys a slice ${Math.abs(k - 1) < 0.01 ? "as thick as the first" : `${Math.round(100 * k)}% as thick as the first`}`; };

export default {
  ask: "Why does the same coin buy less bread as the years go by?",
  opening: { ...WIDEC, n: 10, bread: LOAF, row: 1, fall: 1, fan: 0, year: 0, split: 0, price: 0 },
  ...see(WIDEC, [...LAID(40), ...BODY(0, 400), ...COINS(0, 400)]),
  title: { at: "tl", set: { ...TITLE, row: 0, fall: 0, fan: 1 }, ...see(TITLE, [...BODY(0, END), ...COINS(0, 40)], [0, 0, 0, 0], [...BODY(0, 210), ...COINS(0, 40)]), room: [0.03, 0.1, 1.08, 0.96], tallRoom: [0.02, 0.27, 1, 0.98] },
  beats: [
    { say: "Ten people bring a baker one coin each. His one loaf stands for everything there is to buy. It is cut into ten slices, and every coin buys one.", at: "br", set: { fall: 0 }, ...see(WIDEC, [...BODY(0, 400), ...COINS(0, 400)]), room: [0.04, 0.1, 0.97, 0.77] },
    { say: "The gold coin buys the slice it lies on. The slice is as thick as the coin is wide.", at: "l", set: { ...MACRO }, ...see(MACRO, LAID(40), [0, 0, 0, 0], LAID(40), [0, -8, 4, -8]), room: [0.37, 0.1, 1.02, 0.96], tallRoom: [0, 0.2, 1, 1] },
    { say: "Now everyone is paid twice as much and brings two coins. There is still one loaf, so it is cut into twenty thinner slices.", at: "tl", set: { ...ABOVE, n: 20 }, ...see(ABOVE, [...LAID(20), ...BODY(0, 400), ...COINS(0, 400)]), room: [0.02, 0.26, 0.98, 0.99] },
    { say: "Bread that cost one coin now costs two. Nothing happened to the bread. Each coin buys less of it, so the price goes up. When prices in general rise like this, it is called inflation.", at: "tl", set: { ...PRICE, n: 20, split: 1, price: 1 }, ...see(PRICE, [...BODY(126, 234), ...COINS(140, 220)], [0, 0, 26, 0], undefined, [0, 54, 6, 0]), room: [0.18, 0.15, 0.98, 0.99], tallRoom: [0, 0.2, 1, 1] },
    { say: "Less bread does the same. After a bad harvest there is half a loaf for ten coins, and every slice is again half as thick.", at: "tr", set: { bread: 200 }, ...see(WIDEC, [...LAID(20), ...BODY(0, 200), ...COINS(0, 400)]), room: [0.03, 0.12, 0.97, 0.98], tallRoom: [0, 0.2, 1, 1] },
    { say: "Another year there is more bread, but even more coins. Each coin still buys less than it did at the start.", at: "br", set: { ...LONG, n: 20, bread: 600 }, ...see(LONG, [...LAID(30), ...BODY(0, 600), ...COINS(0, 600)]), room: [0.02, 0.05, 1.1, 0.83] },
    { say: "Eight coins each, and the slice is as thin as the coin.", at: "tl", size: "l", set: { ...THINC, n: 80 }, ...see(THINC, [...LAID(5), ...BODY(5, 90), ...COINS(0, 80, 40)], [0, 0, 0, 0], LAID(5)), room: [0.02, 0.14, 1, 1], tallRoom: [0, 0.2, 1, 1.06] },
    { say: "If the pile of coins grows a little faster than the bread every year, each coin keeps buying a little less. At 2% a year, its slice is half as thick after 35 years.", at: "tl", set: { ...YEARSC, row: 0, fall: 0, fan: 1, year: 7 }, ...see(YEARSC, [...BODY(0, END), ...COINS(0, END)], [0, 34, 10, 0], [...BODY(0, END), ...COINS(0, END)], [0, 0, 0, 0]), room: [0.02, 0.24, 0.98, 0.98] },
  ],
  play: { say: "Pull the coins up or down, and pull the loaf longer or shorter. Make the gold coin buy a thicker slice than it did at the start.", at: "tl", set: { ...LONG, n: 40, row: 1, fall: 1, fan: 0, year: 0 }, ...see(LONG, [...LAID(30), ...BODY(0, 600), ...COINS(0, 600)]), room: [0.02, 0.1, 1, 1] },
  handles: [
    { key: "n", min: 10, max: 120, step: 10, label: "Coins to spend", from: 9, value: told, keeps: true, at: (s, env) => space(env, sight(s, env.tall)).p([spot(5, s), ROW, (s.n / PILES) * H]) },
    { key: "bread", min: 200, max: 600, step: 20, label: "Length of the loaf", from: 9, value: told, keeps: true, at: (s, env) => space(env, sight(s, env.tall)).p([s.bread, 0, TALL]) },
  ],
  thumb: 0, strip: [1, 2, 4, 7],

  draw(g, s, env) {
    const look = env.look, w = space(g, sight(s, env.tall)), list = slices(s), stand = slicer(w, look), tip = phase(s.fall, 0, 0.6) ** 2, lean = 90 * tip, first = slicer(w, look, lean), hop = clamp((s.fall - 0.42) / 0.58), one = list[0], foot = one.x - GAP * tip, over = (p) => ((p[1] - env.view[1]) + 80) / Math.cos(rad(sight(s, env.tall).pitch));
    crumbs(w, look, 640);

    // the loaf, painted from the far end to the near one. A slice stands in the light of the one before it
    let from = null; list.forEach((c, i) => { if (!i) return; from ??= c.x; const next = list[i + 1]; if (!next || next.x - c.x - c.t > 0.5) { stand.shade([from, 0, 0], c.x + c.t - from); from = null; } }); first.shade([foot, 0, 0], one.t);
    const mid = lying([foot - (TALL / 2) * Math.sin(rad(lean)), 0, one.t], -34), laid = 1 - clamp((1 - hop) * 5);
    w.paint([200, 0, 60], () => {
      for (let i = list.length - 1; i > 0; i--) { const c = list[i], b = list[i - 1], air = i === 1 ? c.x - one.x - one.t + GAP * tip * 4 : c.x - b.x - b.t; stand.slab([c.x, 0, 0], c.t - Math.min(0.8, c.t * 0.12), { seed: c.j, cap: air > 0.6 || i === 1 ? 2 : 1, dark: Math.max(0.8, i === 1 ? c.x - one.x - one.t + 0.8 : air), dim: i === 1 ? 1 - tip : 1 }); }
      first.slab([foot, 0, 0], one.t - 0.8 * (1 - tip) * (1 - s.fan), { seed: 0, holes: tip * phase(one.t, 11, 5), on: laid > 0 ? [0, TALL / 2] : null, press: laid });
    });

    // the coins, one pile in front of each tenth of the loaf. New ones drop from off the page
    const till = mint(w, look), m = s.n / PILES, a = Math.floor(m + 1e-6), f = m - a;
    range(PILES, (i) => {
      const x = spot(i, s), gone = i ? 0 : 1, N = a - gone, u = clamp(s.row * 1.7 - (9 - i) * 0.07), v = clamp(f * 1.5 - i * 0.055), low = seat(0, i), at = w.p([x, ROW, 0])[0], far = 4 * R * eyeOf(w).k; if (u >= 1 && (at < env.view[0] - far || at > env.view[2] + far)) return;
      if (u < 1) { if (N > 0 && u > 0) coin(w, look, { ...tossed(lying([x - 260, ROW - 760], 0), lying([x, ROW], low.turn), u, { high: 150, flips: 2 }), metal: look.copper, layer: 1 }); return; }
      if (N > 0) till.pile({ at: [x, ROW], n: N, of: () => look.copper, seed: i, layer: 1 });
      if (v > 0) { const c = seat(Math.max(0, N), i), z = N * H; coin(w, look, { ...lying([x + c.at[0], ROW + c.at[1], z + over(w.p([x, ROW, z])) * (1 - v * v)], c.turn), metal: look.copper, layer: 1 }); }
    });

    // the gold coin: in the row, on its slice, or beside the slice it buys in a later year
    const y0 = Math.floor(s.year), y1 = Math.min(21, y0 + 1), by = (i) => list[Math.min(i, list.length - 1)].x + list[Math.min(i, list.length - 1)].t / 2, floor = lying([lerp(by(y0), by(y1), s.year - y0), ROW], -24);
    coin(w, look, { ...tossed(floor, mid, hop, { high: 90, flips: 1 }), layer: 2, shadow: hop < 1 });
    if (s.price > 0.01) { const x = spot(4, s), z = 2 * H - 2, p = [x + R * 0.35, ROW - R * 0.9]; tag(w, look, { at: [...p, z + over(w.p([...p, z])) * (1 - phase(s.price, 0.4, 1)) ** 2], text: "2", size: 26, side: 1 }); }
    // the years, printed on the cloth: the slice halves every 35
    const eye = eyeOf(w), a1 = s.fan * clamp(s.year / 7); if (a1 > 0.01) for (const k of [0, 7, 14, 21]) w.decal([by(k), ROW - (k === 7 ? 46 : 26), 0.2], eye.right, eye.away.map((v) => -v), (d) => d.type(String(k * STEP), [0, 0], 27, { fill: look.soft, weight: 500, alpha: a1 }), { layer: -2 });
    w.done();
  },

  notes: {
    answer: "A price is the number of coins it takes to get a share of what is for sale. When more coins are spent on the same amount of bread, each coin gets a smaller share, so prices rise. When prices in general go up like this, it is called inflation. At 2% a year, prices double in 35 years.",
    meet: [
      ["Berlin, 1923", "At the end of 1922 a loaf of bread in Berlin cost about 160 marks. By late 1923 it cost 200 billion."],
      ["Europe after 1500", "Prices in Western Europe rose about six times over in 150 years. That was the work of only 1.2% a year."],
      ["A chocolate bar", "Prices can rise without the number changing. In 2016 the 400 g Toblerone sold in Britain shrank to 360 g, with wider gaps between its peaks, at the same price."],
    ],
    number: ["35 years", "How long it takes prices to double when they rise 2% a year. Something that costs 1 today then costs 2."],
    wrong: ["When inflation comes down, prices come down.", "Prices still go up, only more slowly. If a loaf that costs 1.00 goes up 8% one year and 2% the next, it costs 1.08 and then about 1.10. Prices fall only when inflation is below zero."],
    about: { name: "Inflation", wiki: "https://en.wikipedia.org/wiki/Inflation" },
    see: ["economics/compound-interest", "economics/bank-loan", "economics/supply-and-demand"],
  },
};
