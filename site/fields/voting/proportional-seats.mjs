// A hundred votes, ten chairs. A chair costs ten votes, so every stack of ten counters sits down, and the bits that are left add up to one more chair.
// Every vote is a counter with a place of its own at every price. Lower the price by one and each full stack gives up its top counter.
import { clamp, lerp, phase, range, rad } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space, add3 } from "../../engine/solid.mjs";
import { SEAT, COUNTER, candidate, cast, chair, counter, emblem, seats } from "./parts.mjs";

const VOTES = { sun: 54, fish: 25, tulip: 21 }, WHO = Object.keys(VOTES), TOTAL = 10, FAIR = 10, DEAR = 12, CHEAP = 8;
/** Where each vote lies, [stack, level], at every whole price from DEAR down to CHEAP. */
const LAY = WHO.map((n) => {
  const v = VOTES[n], at = { [DEAR]: range(v, (j) => [Math.floor(j / DEAR), j % DEAR]) };
  for (let p = DEAR - 1; p >= CHEAP; p--) { const full = Math.floor(v / (p + 1)); let left = v - full * (p + 1); at[p] = at[p + 1].map(([c, l]) => (c < full && l === p ? [full + Math.floor(left / p), left++ % p] : [c, l])); }
  return at;
});
/** The chairs in the order they sell as the price comes down, each with the price that sells it. */
const SALE = WHO.flatMap((n, r) => range(9, (c) => ({ r, c, price: VOTES[n] / (c + 1) }))).sort((a, b) => b.price - a.price).slice(0, TOTAL);
const WON = seats(VOTES, TOTAL), LUCKY = WHO.findIndex((n) => WON[n] > Math.floor(VOTES[n] / FAIR)); // the party with the largest leftover
const REST = WHO.map((n) => VOTES[n] % FAIR), FULL = WHO.map((n) => Math.floor(VOTES[n] / FAIR));

// ---- The floor. On a wide screen each party has a row running right. On a phone each has a column running away.
const slot = (r, c, tall) => (tall ? [(r - 1) * 205, -560 + c * 184] : [-400 + c * 158, 290 - r * 290]);
const queue = (k, tall) => (tall ? [[62, 212, 212][k], -560 + [4.5, 4.5, 3.3][k] * 184] : slot(1.62, [4.7, 3.5, 5.9][k])); // chairs nobody has paid for
const tower = (r, tall) => (tall ? [(r - 1) * 150, 640] : [-220 + r * 150, 560]);
const DECK = SEAT + 1, SIT = -19;
// ---- The tenth chair, sawn in proportion to the leftovers. Tulip's slice comes out of the middle, so that the other two keep their legs.
const CUTS = [0, 2, 1].reduce((a, r) => [...a, { r, x0: a.at(-1)?.x1 ?? -64, x1: (a.at(-1)?.x1 ?? -64) + 12.8 * REST[r] }], []), GAP = { 0: -50, 2: 0, 1: 62 };
const cutOf = (r) => { const q = CUTS.find((c) => c.r === r); return (q.x0 + q.x1) / 2 + GAP[r]; };

/** A slab of chair from x0 to x1. raw: which sides are fresh cuts, showing bare wood. */
function slab(w, look, at, x0, x1, color, name) {
  if (x1 - x0 < 0.3) return;
  const put = (p) => add3(at, p), leg = shade(color, -0.1), top = (x) => -44 - 26 * Math.sqrt(Math.max(0, 1 - (x / 58) ** 2)), a = Math.max(x0, -58), b = Math.min(x1, 58), bare = shade(look.wood, 0.42);
  for (const i of [-1, 1]) { const l = Math.max(x0, i * 54 - 5), r = Math.min(x1, i * 54 + 5); if (r - l > 0.5) for (const j of [1, -1]) w.box({ at: put([(l + r) / 2, j * 72 - 12, 0]), size: [r - l, 10, j > 0 ? 122 : SEAT - 8], turn: [], color: leg, depth: j > 0 ? undefined : w.depth(put([(x0 + x1) / 2, -12, SEAT - 4])) + 0.5 }); }
  w.box({ at: put([(x0 + x1) / 2, -12, SEAT - 8]), size: [x1 - x0, 164, 8], color });
  if (b > a) w.extrude({ shape: [[a, 0], ...range(13, (i) => { const x = lerp(a, b, i / 12); return [x, top(x)]; }), [b, 0]], h: 8, axis: "y", at: put([0, 60, SEAT + 36]), color });
  for (const [x, n] of [[x0, -1], [x1, 1]]) if (Math.abs(x) < 57 && w.faces([n, 0, 0])) { // sawn faces, with two lines of grain
    const f = [[x, -94, SEAT - 8], [x, 70, SEAT - 8], [x, 70, SEAT], [x, -94, SEAT]], h = SEAT + 36 - top(x), g = [[x, 60, SEAT + 36], [x, 68, SEAT + 36], [x, 68, h], [x, 60, h]], up = w.depth(put([(x0 + x1) / 2, -12, SEAT - 4]));
    w.face(f.map(put), { fill: bare, depth: up - 0.2 }); w.line([[x, -90, SEAT - 5], [x, 66, SEAT - 5]].map(put), { stroke: shade(look.wood, -0.1), width: 0.7, depth: up - 0.3 });
    w.face(g.map(put), { fill: bare, depth: Math.min(w.depth(put([0, 60, SEAT + 36])), w.depth(put([(a + b) / 2, 60, SEAT + 70]))) - 10 });
  }
  if (name && b - a > 30) w.decal(put([(a + b) / 2, 59.6, SEAT + 66]), [1, 0, 0], [0, 0, -1], (g) => emblem(g, look, name, [0, 0], 19, { color: shade(color, 0.7), cut: color }), { nudge: -30 });
  cast(w, look, [[x0, -86, 40], [x1, -86, 40], [x1, 64, 40], [x0, 64, 40]].map(put), { strength: 0.9 });
}

// ---- Cameras. fit() measures what a box in the room takes up on the page, for a given turn and tilt.
const TALL = 0.35, LEAN = 7, page = (yaw, pitch, [x, y, z]) => { const a = rad(yaw), b = rad(pitch); return [x * Math.cos(a) - y * Math.sin(a), -(x * Math.sin(a) + y * Math.cos(a)) * Math.sin(b) - z * Math.cos(b)]; };
const fit = (yaw, pitch, [x0, y0, z0, x1, y1, z1], pad = 20) => { const q = [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => page(yaw, pitch, [x, y, z])))), X = q.map((p) => p[0]), Y = q.map((p) => p[1]), l = Math.min(...X) - pad, t = Math.min(...Y) - pad; return [l, t, Math.max(...X) + pad - l, Math.max(...Y) + pad - t]; };
const near = (tall, [x, y], [a, b, c, d, e, f]) => [x + a, y + b, c, x + d, y + e, f];
const Q = queue(0), QT = queue(0, true), S0 = slot(0, 0), S0T = slot(0, 0, true);
const shot = (yaw, pitch, wide, tall, pad, padT = pad, pitchT = pitch) => ({ frame: fit(yaw, pitch, wide, pad), tall: fit(yaw * TALL, pitchT + LEAN, tall, padT) });
const ALL = [-590, -330, 0, 480, 340, 130], ALLT = [-275, -780, 0, 275, 460, 130], BELOW = [0, 0.085, 1, 0.82], WHOLE = [0, 0.085, 1, 0.96];

export default {
  ask: "A hundred votes rarely divide neatly into ten seats. Who gets the last one?",
  opening: { yaw: 14, pitch: 40, on: 1, last: 1, fill: 2, p: FAIR, rule: 0, saw: 0, gather: 0, tally: 0, up: 0 },
  title: { set: { yaw: 27, pitch: 25, on: 0, fill: 0, saw: 1, gather: 1, up: 1 }, ...shot(27, 25, near(0, Q, [-128, -200, 0, 142, 80, 212]), near(1, QT, [-124, -200, 0, 140, 80, 222]), 16, 2), at: "bl", room: [0.37, 0.06, 1.02, 1] },
  beats: [
    { say: "A hundred people vote. Sun gets 54 votes, Fish gets 25 and Tulip 21.", at: "r", set: { yaw: 0, pitch: 12, on: 0, last: 0, fill: 0 }, ...shot(0, 12, [-280, 520, 0, 140, 600, 640], [-210, 600, 0, 210, 680, 640], 24) },
    { say: "There are ten seats for a hundred votes, so a seat costs ten votes. Every stack of ten sits down.", at: "l", set: { yaw: -24, pitch: 30, fill: 1 }, ...shot(-24, 30, near(0, S0, [-90, -120, 0, 90, 80, 185]), near(1, S0T, [-80, -110, 0, 80, 70, 185]), 26) },
    { say: "Nine seats fill this way. Sun pays for five, Fish for two and Tulip for two. A few votes are left at the end of each row, and one seat is empty.", at: "br", set: {}, room: BELOW, ...shot(14, 40, ALL, ALLT, 8) },
    { say: "Cut the last seat by what is left. Sun is owed four tenths, Fish five tenths and Tulip one tenth. The pieces add up to one whole seat, but nobody can sit on a piece.", at: "l", room: undefined, set: { yaw: -23, pitch: 33, saw: 1, gather: 1 }, ...shot(-23, 33, near(0, Q, [-126, -200, 0, 138, 80, 196]), near(1, QT, [-126, -200, 0, 138, 80, 410]), 10) },
    { say: "One rule gives the whole seat to the largest leftover. Fish has five votes left, so Fish takes it. Sun won more than half of the votes, but gets only half of the seats.", at: "bl", set: { yaw: -12, pitch: 46, rule: 1, tally: 1 }, ...shot(-12, 46, ALL, ALLT, 14) },
    { say: "Another rule lowers the price until the last seat sells. At nine votes a seat, every full stack gives one vote back.", at: "tl", set: { yaw: 18, pitch: 20, p: 9.68 }, ...shot(18, 20, [S0[0] - 60, S0[1] - 110, 0, S0[0] + 590, S0[1] + 40, 225], [S0T[0] - 90, S0T[1] - 80, 20, S0T[0] + 90, S0T[1] + 560, 330], 10, 10, 34) },
    { say: "Sun has the most stacks, so it gets the most votes back, five. With the four it had left, that makes nine, and nine buys the tenth seat.", at: "bl", set: { yaw: -20, pitch: 34, p: 9 }, ...shot(-20, 34, [S0[0] + 400, S0[1] - 110, 0, S0[0] + 870, S0[1] + 80, 185], [S0T[0] - 80, S0T[1] + 820, 0, S0T[0] + 90, S0T[1] + 1000, 185], 30) },
    { say: "Same votes, another rule, and the last seat goes to Sun.", size: "l", at: "r", room: WHOLE, set: { p: 9, tally: 1, yaw: 15, pitch: 41 }, ...shot(15, 41, ALL, ALLT, 6) },
  ],
  play: { say: "At eleven votes a seat, three chairs stay empty. Push the stack down until all ten are sold. Then go one lower.", at: "br", room: BELOW, set: { p: 11, tally: 1, yaw: 10, pitch: 37 }, ...shot(10, 37, [-590, -330, 0, 600, 340, 130], [-275, -900, 0, 275, 530, 130], 8) },
  handles: [{ key: "p", min: CHEAP, max: DEAR, step: 1, glide: true, label: "Price of a seat, in votes", from: 9,
    value: (s) => { const p = Math.round(s.p), n = WHO.map((k) => Math.floor(VOTES[k] / p)), all = n.reduce((a, b) => a + b); return `${p} votes a seat. Sun pays for ${n[0]}, Fish for ${n[1]} and Tulip for ${n[2]}. ${all < TOTAL ? `${["One chair stays", "Two chairs stay", "Three chairs stay"][TOTAL - all - 1]} empty` : all > TOTAL ? "One stack has no chair" : "All ten chairs are sold"}`; },
    at: (s, env) => { const [x, y] = slot(0, 0, env.tall); return page(s.yaw * (env.tall ? TALL : 1), s.pitch + (env.tall ? LEAN : 0), [x, y + SIT, DECK + s.p * COUNTER]); },
    drag: ([, y], s, env) => { const [a, b] = slot(0, 0, env.tall), t = page(s.yaw * (env.tall ? TALL : 1), s.pitch + (env.tall ? LEAN : 0), [a, b + SIT, DECK + 9 * COUNTER])[1]; return clamp(9 + (t - y) / Math.max(8, 24 * env.px), CHEAP, DEAR); } }],
  strip: [1, 3, 4, 8],
  draw(g, s, env) {
    const { look, tall } = env, w = space(g, { yaw: s.yaw * (tall ? TALL : 1), pitch: s.pitch + (tall ? LEAN : 0) }), lean = Math.tan(rad(s.yaw * (tall ? TALL : 1))), hi = Math.ceil(s.p - 1e-6), lo = Math.floor(s.p + 1e-6), u = hi - s.p;
    // ---- chairs. Each one goes to its place when the price reaches what its party can pay. It swings wide, so its back never meets the stack.
    const paid = (k, p) => SALE[k].price >= p - 1e-6, held = {}, key = (r, c) => r * 20 + c, sit = (r, c, was, will, t) => { held[key(r, c)] = was === will ? DECK * was : was ? DECK : 84 * phase(t, 0.2, 0.42) - (84 - DECK) * phase(t, 0.88, 1); };
    const sold = SALE.map((q, k) => {
      const spare = queue(clamp(TOTAL - 1 - k, 0, 2), tall), home = slot(q.r, q.c, tall), was = +paid(k, hi), will = +paid(k, lo); sit(q.r, q.c, was, will, u);
      const go = (from, to, t) => [lerp(from[0], to[0], phase(t, 0.1, 1)) + 170 * Math.sin(Math.PI * phase(t, 0, 1)), lerp(from[1], to[1], phase(t, 0, 0.6))], t = was ? 1 : will ? phase(u, 0.36, 0.92) : 0;
      if (k === TOTAL - 1 && s.rule > 0 && t === 0) { sit(LUCKY, FULL[LUCKY], 0, 1, s.rule); return go(spare, slot(LUCKY, FULL[LUCKY], tall), phase(s.rule, 0.34, 0.92)); }
      return go(spare, home, t);
    });
    sold.forEach(([x, y], k) => {
      const end = k === TOTAL - 1, here = end ? 1 - (1 - s.last) ** 3.4 : phase(s.on, 0.05 * SALE[k].c, 0.55 + 0.05 * SALE[k].c), at = [x + (1 - here) * 1900, y, 0]; if (here <= 0) return;
      if (!end || s.saw <= 0) return chair(w, look, { at });
      const open = phase(s.saw, 0.3, 1), paint = lerp(-64, 64, phase(s.saw, 0, 0.55));
      for (const { r, x0, x1 } of CUTS) { const n = WHO[r], q = add3(at, [GAP[r] * open, 0, r === 2 ? 46 * open : 0]), m = clamp(paint, x0, x1); slab(w, look, q, x0, m, look[n], m === x1 && n); slab(w, look, q, m, x1, look.wood); }
    });
    // ---- votes. First in a tower for each party, then stack by stack on the chairs, then moving as the price moves.
    WHO.forEach((n, r) => {
      const [tx, ty] = tower(r, tall), base = {}, L = REST[r], together = phase(s.gather, 0.1 * r, 0.7 + 0.1 * r), floor = {}, high = 900 * (1 - phase(1 - s.up, 0.02, 0.5 + 0.08 * r)) + 110 * phase(together, 0, 0.4); // the towers come down and wait a hand above the floor until the leftovers have slid under them
      LAY[r][hi].forEach(([c0, l0], j) => {
        const [c1, l1] = LAY[r][lo][j], b0 = held[key(r, c0)] ?? 0, b1 = held[key(r, c1)] ?? 0, A = slot(r, c0, tall), B = slot(r, c1, tall);
        const back = (b) => SIT + (tall ? 88 * Math.max(0, 1 - b / DECK) : 0); // on a phone a pile on the floor stands clear of the chair in front of it
        let at = [A[0], A[1] + back(b0), b0 + l0 * COUNTER], level = l0;
        if (c0 !== c1 || l0 !== l1) { const up = Math.max(at[2], b1 + l1 * COUNTER) + 40, k = phase(u, 0.36 + 0.02 * c0, 0.74 + 0.02 * c0); at = [lerp(A[0], B[0], k), lerp(A[1] + back(b0), B[1] + back(b1), k), lerp(lerp(at[2], up, phase(u, 0, 0.3)), b1 + l1 * COUNTER, phase(u, 0.74, 1))]; level = k > 0.5 ? l1 : l0; }
        const [c, l] = LAY[r][FAIR][j], left = c >= FULL[r];
        if (left && together > 0) { const H = queue(0, tall), to = [H[0] + cutOf(r) * 1.02, H[1] - 158, l * COUNTER]; at = range(3, (i) => lerp(at[i], to[i], together) + (i === 2 ? 70 * Math.sin(Math.PI * together) : 0)); }
        if (s.fill < 2) {
          const from = [tx, ty, left ? l * COUNTER : high + (L * (1 - together) + (FULL[r] - 1 - c) * FAIR + l) * COUNTER], t = left ? Math.max(together, phase(s.fill, 1.68, 2)) : c === 0 ? phase(s.fill, 0.3 + 0.08 * r, 0.84 + 0.08 * r) : phase(s.fill, 0.98 + 0.12 * c, 1.44 + 0.12 * c);
          at = range(3, (i) => lerp(from[i], at[i], t) + (i === 2 && !(left && together > 0) ? 150 * Math.sin(Math.PI * t) : 0)); level = l;
        }
        counter(w, look, { at, color: look[n], light: level % 2 ? 0.24 : 0, n: 36 });
        if (l0 === 0 && at[2] < 60) w.shadow([at[0] + 5, at[1] - 5, 0], 48, 48, 0.5 * (1 - at[2] / 60));
        if (l0 === 0 && at[2] >= DECK - 1 && at[2] < DECK + 1) w.paint([at[0], at[1], DECK], () => g.shadow(w.p([at[0] + 4, at[1] - 4, DECK]), 44, 44 * Math.sin(rad(s.pitch)), 0.5), { nudge: 6 });
      });
      // ---- the party itself, on top of its tower and then at the head of its row
      const h = slot(r, -1, tall), t = phase(s.fill, 0.04 * r, 0.42 + 0.04 * r), z = high + (VOTES[n] - L * together) * COUNTER, at = [lerp(tx, h[0], t), lerp(ty, h[1], t), lerp(z, 0, t) + 60 * Math.sin(Math.PI * t)];
      if (at[2] < 60) w.shadow([at[0] + 4, at[1] - 4, 0], 40, 40, 0.5 * (1 - at[2] / 60));
      candidate(w, look, { name: n, at, k: 1.15 });
      if (s.fill < 1) w.label(String(VOTES[n]), [tx, ty - 38, 0], { shift: [0, 20], size: 26, bold: true, serif: true, alpha: phase(1 - s.fill, 0.7, 1) * phase(1 - s.gather, 0.72, 1) });
      if (s.tally > 0) { const p = Math.round(s.p), many = SALE.filter((q) => q.r === r && q.price >= p - 1e-6).length + (s.rule > 0.5 && r === LUCKY ? 1 : 0); w.label(`${many} seat${many === 1 ? "" : "s"}`, [h[0] - 34 * lean, h[1] - 34, 0], { shift: [0, env.low ? 11 : 16], size: tall || env.low ? 13 : 16, bold: true, alpha: phase(s.tally, 0.6, 1) }); }
    });
    if (env.hands) { const [x, y] = tall ? slot(1, -1, true) : slot(0, 0); w.label(`${Math.round(s.p)} votes a seat`, tall ? [x - 34 * lean, y - 34, 0] : [x, y + 60, 200], { shift: [0, tall ? 48 : env.low ? -16 : 0], size: tall || env.low ? 15 : 17, bold: true }); }
    w.done();
  },
  notes: {
    answer: "It depends on the rule. Dividing the votes by the price of a seat fills most seats at once, but leaves small remainders. One rule gives the last seat to the largest remainder. Another lowers the price until every seat is sold, which tends to help the biggest party. Both are used for proportional representation, which gives parties seats in step with their votes.",
    meet: [
      ["Spain and the Netherlands", "Both share seats by lowering the price until all are sold. It is called the D'Hondt method, after a Belgian lawyer who described it in 1878. Thomas Jefferson had proposed the same idea for the United States Congress in 1792."],
      ["Washington's first veto", "In 1792 Congress voted to share its seats by largest remainder, Alexander Hamilton's plan. George Washington refused to sign. It was the first veto by an American president."],
      ["Alabama, 1880", "Clerks found that Alabama would get 8 seats in a House of 299, but only 7 in a House of 300. Sharing by largest remainder can take a seat away when you add one."],
      ["Sweden and Norway", "They use a rule in between, which treats large and small parties more evenly. With the votes on this page, it would give the last seat to Fish."],
    ],
    number: ["9", "Votes a seat. At this price Sun, with 54 votes, can pay for exactly six."],
    wrong: ["Proportional voting gives every party exactly its share.", "Seats come whole, so shares have to be rounded, and every country needs a rule for that. Here 54 percent of the votes is worth five seats of ten under one rule and six under another. Five is half. Six is a majority."],
    about: { name: "Mathematics of apportionment", wiki: "https://en.wikipedia.org/wiki/Mathematics_of_apportionment" }, see: ["voting/electoral-college", "voting/gerrymandering", "voting/borda-count"],
  },
};
