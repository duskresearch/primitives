import { clamp, hash, lerp, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { H, coin, lying, note, sheet, stack, tag, tossed } from "./parts.mjs";

// A bond is a strip of paper: today at one end, one coupon for every year, and the 100 coins that come back at the other end.
// The price of the old one is what its payments are worth when new bonds pay `rate`: the sum of 3 / (1 + r)^year, plus 100 / (1 + r)^years.
const COUPON = 54, WIDE = 100, BACK = 98, NEW = 128, OLD = 3;
const worth = (r, n) => { let v = 100 / (1 + r / 100) ** n; for (let i = 1; i <= n; i++) v += OLD / (1 + r / 100) ** i; return Math.round(v); };
const price = (r, n) => { const a = Math.floor(r), b = Math.floor(n), x = r - a, y = n - b; return lerp(lerp(worth(a, b), worth(a + 1, b), x), lerp(worth(a, b + 1), worth(a + 1, b + 1), x), y); };
const cert = (tall) => (tall ? 76 : 150), paySpot = (tall) => (tall ? -130 : -66); // how long the bond's own face is, and where its price stands in front of it
const sold = (s) => `the old one sells for ${worth(Math.round(s.rate), Math.round(s.years))}`;
// On a wide screen the years run to the right. On a phone they run up the page, away from the reader.
const spot = (tall, u, v, z = 0) => (tall ? [v, u, z] : [u, v, z]);
const flat = (s, [x, y, z]) => { const a = rad(s.yaw), b = rad(s.pitch); return [x * Math.cos(a) - y * Math.sin(a), -(x * Math.sin(a) + y * Math.cos(a)) * Math.sin(b) - z * Math.cos(b)]; };
const mast = (tall) => spot(tall, tall ? 40 : 66, NEW + 74), flagZ = (r) => 26 + 17 * r;

export default {
  ask: "Why is an old bond worth less when interest rates go up?",
  opening: { yaw: -5, pitch: 50, rate: 3, years: 5, fresh: 0, deal: 0, cut: 0, snip: 0 },
  frame: [-170, -135, 700, 195], tall: [-150, -424, 300, 562],
  title: { set: { yaw: 14, pitch: 43, snip: 0.72, cut: 0.35 }, frame: [4, -212, 440, 270], tall: [-128, -236, 262, 346], at: "bl" },
  beats: [
    { say: "Pay 100 coins and you get this paper, a bond. It pays you three coins every year. After five years the 100 coins come back.", at: "bl", set: {} },
    { say: "Each year you cut off one coupon and trade it for three coins. The three is printed on the paper, so it can never change.", at: "tr", set: { cut: 1, snip: 1 }, frame: [70, -66, 270, 200], tall: [-134, -262, 252, 300] },
    { say: "Then interest rates go up. New bonds also cost 100 coins, and they pay five coins a year.", at: "tr", set: { fresh: 1, rate: 5 }, frame: [-170, -225, 700, 290], tall: [-122, -430, 384, 570] },
    { say: "Every year the old bond is two silver coins behind the new one. Over five years that makes ten.", at: "bl", set: { fresh: 1, rate: 5 }, frame: [128, -160, 330, 220], tall: [-56, -322, 240, 262] },
    { say: "So nobody pays 100 for the old one. A buyer pays 91 and keeps nine. Those nine can earn interest from today, which makes up for the ten missing later.", at: "br", set: { fresh: 1, rate: 5, deal: 1 }, frame: [-190, -212, 350, 300], tall: [-134, -186, 330, 306] },
    { say: "If rates fall to one instead, the old bond is the better paper. It pays two coins more every year, so buyers offer 110.", at: "bl", set: { fresh: 1, rate: 1, deal: 1 }, frame: [-185, -215, 520, 280], tall: [-134, -320, 396, 470] },
    { say: "When rates go to five, a bond with ten years left is twenty coins behind. Its price drops all the way to 85.", at: "tl", set: { fresh: 1, rate: 5, deal: 1, years: 10 }, frame: [-185, -225, 1000, 320], tall: [-130, -640, 400, 790] },
    { say: "The old bond can't pay more, so it has to cost less.", size: "l", at: "l", set: { fresh: 1, rate: 8, deal: 1, years: 10, yaw: 16, pitch: 34 }, frame: [-196, -282, 430, 372], tall: [-104, -300, 352, 420] },
  ],
  play: { say: "Move the flag to set the new rate, and pull the end of the old bond to change the years. Find the rate where the years stop mattering.", at: "bl", set: { fresh: 1, rate: 6, deal: 1, years: 7, yaw: 8, pitch: 44 }, frame: [-184, -288, 972, 380], tall: [-142, -580, 400, 720] },
  handles: [
    { key: "rate", from: 9, min: 0, max: 8, step: 1, glide: true, label: "Coins a new bond pays each year", value: (s) => `New bonds pay ${Math.round(s.rate)} a year, and ${sold(s)}`, at: (s, env) => { const [x, y] = mast(env.tall); return flat(s, [x, y, flagZ(s.rate)]); } },
    { key: "years", from: 9, min: 1, max: 10, step: 1, glide: true, label: "Years left on both bonds", value: (s) => `With ${Math.round(s.years)} year${Math.round(s.years) === 1 ? "" : "s"} left, ${sold(s)}`, at: (s, env) => flat(s, spot(env.tall, cert(env.tall) + COUPON * s.years + (env.tall ? BACK / 2 : BACK), -WIDE / 2 + (env.tall ? 0 : 12), 1)) },
  ],
  thumb: 0, strip: [1, 4, 5, 7],
  draw(g, s, { look, tall }) {
    const w = space(g, { yaw: s.yaw, pitch: s.pitch }), C = cert(tall), end = C + COUPON * s.years, tenth = (c) => (i) => (i % 10 === 9 ? shade(c, -0.34) : c), copper = tenth(look.copper);
    const at = (u, v, z) => spot(tall, u, v, z), size = (a, b) => (tall ? [b, a] : [a, b]);
    // coins in four piles of 25: whatever is more or less than 100 shows on the last pile
    const pile = (u, v, n, seed, metal = copper) => { for (const [i, [a, b]] of [[-21, 21], [21, 21], [-21, -21], [21, -21]].entries()) { const k = i < 3 ? clamp(n - 25 * i, 0, 25) : Math.max(0, n - 75), m = Math.floor(k + 1e-6); if (m) stack(w, look, { at: at(u + a, v + (tall ? -b : b)), n: m, metal, seed: seed + i, loose: 0.8 }); } };
    const lastTop = (u, v, n) => { const i = n >= 75 ? 3 : Math.max(0, Math.ceil(n / 25) - 1), [a, b] = [[-21, 21], [21, 21], [-21, -21], [21, -21]][i]; return lying(at(u + a, v + (tall ? -b : b), (n - 25 * i) * H), 20); };
    // one bond, lying at v. Its coupons say `pays`.
    const bond = (v, tint, pays, years, serial) => {
      const ink = mix(tint, look.edge, 0.3), e = C + COUPON * years;
      sheet(w, look, { at: at(C / 2, v), size: size(C, WIDE) }, (h) => { note(h, look, { w: size(C, WIDE)[0], h: size(C, WIDE)[1], value: "100", title: "BOND", tint }); if (!tall) h.type(`No. ${serial}`, [45, 5.5], 5.4, { fill: ink, weight: 600, track: 0.6 }); });
      const from = v === 0 ? 1 : 0;
      const coupon = (i, u, vv, turn, clip) => sheet(w, look, { at: at(u, vv), size: size(COUPON * clip, WIDE), turn }, (h) => h.with({ clip: [[-size(COUPON * clip, WIDE)[0] / 2, -60], [size(COUPON * clip, WIDE)[0] / 2, -60], [size(COUPON * clip, WIDE)[0] / 2, 60], [-size(COUPON * clip, WIDE)[0] / 2, 60]] }, () => {
        const [W, D] = size(COUPON, WIDE), c = tall ? [27, 1] : [0, 25], r = tall ? [-22, 0] : [0, -21];
        h.rect(-W / 2, -D / 2, W, D, { fill: tint, alpha: 0.1 }).rect(-W / 2 + 3, -D / 2 + 3, W - 6, D - 6, { stroke: ink, thick: 0.8 }).rect(-W / 2 + 4.6, -D / 2 + 4.6, W - 9.2, D - 9.2, { stroke: ink, thick: 0.35 });
        h.circle(r, 21, { stroke: ink, thick: 0.5, dash: [1.2, 1.6] }); h.type(String(Math.round(pays)), [c[0], c[1] - 1], 27, { fill: ink, weight: 600 }).type(`YEAR ${i + 1}`, [c[0], c[1] + 17], 5.6, { fill: ink, weight: 600, track: 0.7 });
        const cut = tall ? [[-W / 2, D / 2], [W / 2, D / 2]] : [[-W / 2, -D / 2], [-W / 2, D / 2]]; h.line(cut, { stroke: look.edge, thick: 0.9, dash: [3, 2.4] });
      }));
      for (let i = 0; i < years - 1e-6; i++) {
        const off = i === 0 && from ? smooth(s.cut) : 0, clip = clamp(years - i), u = C + COUPON * (i + clip / 2), vv = v - 40 * off, turn = -9 * off; coupon(i, u, vv, turn, clip);
        const both = Math.min(OLD, s.rate), n = pays * phase(years - i, 0.62, 1), m = Math.floor(n + 1e-6), mine = v === 0, metal = (k) => mix(look.silver, look.copper, clamp((mine ? s.rate : OLD) - k)), spotAt = at(u + 3.4 * off, vv + (tall ? -22 : 21), 0.8);
        if (m) stack(w, look, { at: spotAt, n: m, metal: v === 0 && s.fresh < 0.01 ? look.copper : metal, seed: i * 7 + v, loose: 0.7, turn: (hash(i, m) - 0.5) * 50 });
        if (n - m > 0.03) coin(w, look, { ...lying([spotAt[0] + (m ? (hash(m, i * 7 + v + 3) - 0.5) * 2.38 : 0), spotAt[1] + (m ? (hash(m, i * 7 + v + 9) - 0.5) * 2.38 : 0), spotAt[2] + m * H - (H * (1 - (n - m))) / 2], (hash(i, m + 1) - 0.5) * 50), h: H * (n - m), metal: mix(m ? metal(m - 1) : metal(m), metal(m), phase(n - m, 0.03, 0.4)), nudge: -6 });
      }
      sheet(w, look, { at: at(e + BACK / 2, v), size: size(BACK, WIDE) }, (h) => { const [W, D] = size(BACK, WIDE); h.rect(-W / 2, -D / 2, W, D, { fill: tint, alpha: 0.2 }).rect(-W / 2 + 3, -D / 2 + 3, W - 6, D - 6, { stroke: ink, thick: 0.8 }); });
      pile(e + BACK / 2, v, 100, 40 + v);
    };
    // the old bond and its price
    bond(0, look.blue, OLD, s.years, 1776);
    const P = lerp(100, price(s.rate, s.years), s.deal), less = Math.max(0, 100 - P), more = Math.max(0, P - 100), hop = less ? less : more, whole = Math.floor(hop + 1e-6), f = hop - whole, PAY = paySpot(tall), KEEP = [PAY - (tall ? 0 : 21), -86];
    if (P <= 100) {
      pile(PAY, 0, 100 - Math.ceil(hop - 1e-6), 3); if (whole) stack(w, look, { at: at(...KEEP), n: whole, metal: look.silver, seed: 5 });
      if (f > 0.001) coin(w, look, { ...tossed(lastTop(PAY, 0, 100 - whole - 1), lying(at(KEEP[0], KEEP[1], whole * H), -10), smooth(f), { high: 34, flips: 0 }), metal: mix(look.copper, look.silver, smooth(f)), nudge: -8 });
    } else { pile(PAY, 0, 100 + whole, 3, (i) => (i >= 25 ? look.silver : copper(i))); if (f > 0.001) coin(w, look, { ...tossed(lying(at(KEEP[0], -520), 0), lastTop(PAY, 0, 100 + whole), smooth(f), { high: 60, flips: 0 }), metal: look.silver, nudge: -20 }); }
    const hang = (v, n, text) => tag(w, look, { at: at(PAY + (tall ? 21 : -21), v + (tall ? -21 : 21), 25 * H + 2), text, size: 27, side: -1 });
    hang(0, P, String(Math.round(P)));
    // the new bond slides in from the far side, with the flag that shows the rate
    if (s.fresh > 0.001) {
      const v = NEW + 1100 * (1 - s.fresh); bond(v, look.red, s.rate, s.years, 1777); pile(PAY, v, 100, 60); hang(v, 100, "100");
      const [x0, y0] = mast(tall), o = at(0, v - NEW), x = x0 + o[0], y = y0 + o[1], z = flagZ(s.rate);
      w.cylinder({ at: [x, y, 0], r: 13, h: 5, color: look.wood }).cylinder({ at: [x, y, 5], r: 2.2, h: 180, color: look.wood, layer: 1 }).sphere({ at: [x, y, 187], r: 4.4, color: look.wood, layer: 1 });
      w.paint([x, y, z], () => { const a = w.p([x, y, z]), k = Math.max(1, 0.85 * g.px), q = [[0, -17], [70, -17], [59, 0], [70, 17], [0, 17]].map(([i, j]) => [a[0] + i * k, a[1] + j * k + i * 0.05]); g.with({ at: [3, 4] }, () => g.poly(q, { fill: look.shadow, alpha: 0.4 })); g.poly(q, { fill: g.linear([a[0], 0], [a[0] + 70 * k, 0], [[0, shade(look.red, -0.2)], [0.3, shade(look.red, 0.1)], [0.65, look.red], [1, shade(look.red, -0.22)]]), stroke: look.edge, width: 1.2 }); g.type(`${Math.round(s.rate)}%`, [a[0] + 39 * k, a[1] + 2.4 * k], 21 * k, { fill: look.ink, weight: 600 }); }, { layer: 2 });
    }
    // the scissors
    if (s.snip > 0.001) {
      const k = smooth(s.snip), u = C + COUPON + 1, v = -118 - (tall ? 1100 : 420) * (1 - k), [x, y] = at(u, v), open = 0.16 + 0.16 * Math.sin(k * Math.PI * 3) ** 2;
      w.decal([x, y, 3], tall ? [0, 1, 0] : [1, 0, 0], tall ? [-1, 0, 0] : [0, -1, 0], (h) => {
        const half = (m) => h.with({ rot: -m * open, scale: [m, 1] }, () => {
          h.with({ at: [3, 5] }, () => h.poly([[-1, -92], [6, -60], [7, 0], [-4, 6]], { fill: look.shadow, alpha: 0.35 }));
          h.poly([[-1.5, -92], [7, -58], [7.5, 4], [3, 26], [-4, 24], [-4, 0]], { fill: h.linear([-4, 0], [8, 0], [[0, shade(look.silver, 0.4)], [0.4, look.silver], [1, shade(look.silver, -0.4)]]), stroke: look.edge, width: 1.1 }).line([[-0.6, -84], [0.4, -4]], { stroke: shade(look.silver, 0.7), thick: 0.9 });
          h.ellipse([15, 44], 12, 20, { stroke: look.edge, thick: 9.4 }, -0.3).ellipse([15, 44], 12, 20, { stroke: look.red, thick: 7.2 }, -0.3).ellipse([14, 43], 12.6, 20.6, { stroke: shade(look.red, 0.3), thick: 1.3, alpha: 0.7 }, -0.3);
        });
        half(-1); half(1); h.circle([0, 0], 4, { fill: shade(look.silver, -0.1), stroke: look.edge, width: 1 }).line([[-2.4, -1.4], [2.4, 1.4]], { stroke: look.edge, thick: 0.9 });
      }, { layer: 4 });
    }
    w.done();
  },
  notes: {
    answer: "Most bonds pay the same printed amount every year. When interest rates go up, new bonds pay more for the same money, so nobody will give full price for an old one. Its price falls until the discount makes up for the smaller payments. The more years are left, the bigger the discount.",
    meet: [["Cutting coupons", "Paper bonds had a coupon for every payment, and owners cut them off with scissors. The yearly payment is still called the coupon."], ["Silicon Valley Bank", "In March 2023 it sold 21 billion dollars of bonds bought when rates were low. It lost 1.8 billion, and two days later the bank was closed."], ["Pension funds", "They hold bonds that run for 30 years or more, and the longer a bond runs, the more its price usually moves."], ["The news", "When a report says bond yields rose today, it means bond prices fell. It is one fact told two ways."]],
    number: ["−15%", "What a bond that pays 3 percent and has ten years left loses in price when new ones pay 5 percent."],
    wrong: ["When interest rates rise, an old bond pays its owner less.", "It still pays every coin printed on it, and the 100 at the end, unless the borrower runs out of money. Only the price you would get by selling it early has changed."],
    about: { name: "Bond", wiki: "https://en.wikipedia.org/wiki/Bond_(finance)" }, see: ["economics/compound-interest", "economics/bank-loan", "economics/inflation"],
  },
};
