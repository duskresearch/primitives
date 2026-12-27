// Every coin left in the bank earns one more coin every ten years. A carpet of coins doubles by copying itself, becomes one pile, then a stair of 31 piles.
import { clamp, hash, length, lerp, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { H, R, cam as eyeOf, coin, engrave, lace, lying, stack, tag, tossed } from "./parts.mjs";
import { mint, seat, slip } from "./_compound-interest.mjs";

// ---- The bank's rule. Interest joins the savings every year. When a coin has earned as much as itself, a new coin is laid beside it.
const RATE = 7.2, YEARS = 60, times = (y, rate) => y * Math.log2(1 + rate / 100);
/** Whole coins after y years: the gold one, the silver ones it earned itself, the copper ones that earned coins earned. */
const kinds = (y, rate) => { if (y < 0) return [0, 0, 0]; const k = times(y, rate), d = Math.floor(k + 1e-9); return [1, d, Math.floor(2 ** (k - d) * (2 ** d - 1) - d + 1e-9)]; };
const total = (y, rate) => kinds(y, rate).reduce((a, b) => a + b, 0), metal = (look, silver) => (i) => (i === 0 ? look.gold : i <= silver ? look.silver : look.copper);
if (kinds(YEARS, RATE).join() !== "1,6,57" || total(20, RATE) !== 4 || total(50, RATE) !== 32 || total(YEARS, RATE / 2) !== 8 || total(YEARS, 6) !== total(50, RATE) || range(7).some((d) => total(d * 10, RATE) !== 2 ** d)) throw new Error("The numbers in the words are not the numbers in the drawing");

// ---- The family. In each ten years the whole carpet lays down a copy of itself. Each step is the one before, turned by 45 degrees and √2 as long, so no coin ever lands on another
const S = 42, turned = ([a, b]) => [a - b, a + b], STEPS = range(5).reduce((l) => [...l, turned(l.at(-1))], [[1, 0]]);
const FAMILY = range(64, (k) => {
  const bits = range(6).filter((d) => (k >> d) & 1), p = bits.reduce((q, d) => [q[0] + STEPS[d][0] * S, q[1] + STEPS[d][1] * S], [0, 0]), born = bits.length ? bits.at(-1) + 1 : 0;
  return { k, p, turn: k ? (hash(k, 3) - 0.5) * 60 : seat(0, 30).turn, born, from: born ? k - 2 ** (born - 1) : 0, kind: Math.min(2, bits.length) };
});
const ORDER = [...FAMILY].sort((a, b) => a.kind - b.kind || a.k - b.k).map((c) => c.k), RANK = range(64, (k) => ORDER.indexOf(k)), METAL = ["gold", "silver", "copper"];

// ---- The stair: 31 piles, one for every second year, on a line that winds out from the first coin. The last pile stands where the gold coin of the carpet lies, at [0, 0]
const PILES = 31, GAP = 41.4, TURN = 25.5, T0 = -1.62;
const COIL = (() => { const at = (t) => { const r = 30 + TURN * (t - T0); return [r * Math.cos(t), r * Math.sin(t)]; }, ts = [T0]; while (ts.length < PILES) { let t = ts.at(-1); const a = at(t); while (Math.hypot(at(t)[0] - a[0], at(t)[1] - a[1]) < GAP) t += 0.001; ts.push(t); } const o = at(ts.at(-1)), on = (t) => { const p = at(t); return [p[0] - o[0], p[1] - o[1]]; }; return { pts: ts.map(on), fine: range(440, (i) => on(lerp(T0, ts.at(-1) + 3.7, i / 439))), mid: [-o[0], -o[1]] }; })();

const PATH = length(COIL.fine);
const sight = (s, tall) => (tall ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch }), cam = (yaw, pitch, yawT = yaw, pitchT = pitch) => ({ yaw, pitch, yawT, pitchT });
const box = (c, tall, pts, pad = [0, 0, 0, 0]) => { const w = space({ look: {} }, sight(c, tall)), q = pts.map(w.p), x = q.map((v) => v[0]), y = q.map((v) => v[1]), a = Math.min(...x) - pad[3], b = Math.min(...y) - pad[0]; return [a, b, Math.max(...x) + pad[1] - a, Math.max(...y) + pad[2] - b]; };
const see = (c, pts, pad, ptsT = pts, padT = pad) => ({ frame: box(c, false, pts, pad), tall: box(c, true, ptsT, padT) });
/** The carpet lies wide on a wide page and long on a phone. */
const lay = ([x, y], tall) => (tall ? [-y, x] : [x, y]);
const RUG = (d, tall) => FAMILY.filter((c) => c.born <= d).flatMap((c) => { const [x, y] = lay(c.p, tall); return [[x - R, y - R, 0], [x + R, y + R, 0]]; });
const STAIR = COIL.pts.flatMap(([x, y], i) => [[x - R, y - R, 0], [x + R, y + R, 0], [x, y, total(2 * i, RATE) * H]]), UP = (i) => [...COIL.pts[i], total(2 * i, RATE) * H];

const TITLE = cam(-14, 25, -16, 40), NEAR = cam(-14, 47, -12, 62), RUGS = cam(-8, 54, 0, 74), ALL64 = cam(-8, 54, -44, 74), SEVEN = cam(-20, 23, -14, 34), PILE = cam(-12, 12, -12, 14), WIDE = cam(-10, 32, -14, 44), LOW = cam(16, 9, 14, 13);

export default {
  ask: "How can one coin become 64 if nobody adds another?",
  opening: { ...NEAR, tens: 0, seven: 0, all: 0, past: 0, start: 0, rate: RATE, flag: 0, half: 0, yearly: 0 },
  ...see(NEAR, RUG(1)),
  title: { at: "tl", set: { ...TITLE, past: 1 }, ...see(TITLE, STAIR, [0, 0, 24, 0], STAIR, [0, 26, 26, 22]), room: [0.2, 0.125, 1, 1], tallRoom: [0, 0.2, 1, 1] },
  beats: [
    { say: "A gold coin goes into a bank and stays there. The bank pays a little every year for the use of it. After ten years that has grown into a second coin. The extra is called interest.", at: "l", set: { tens: 1 }, ...see(NEAR, RUG(1), [6, -16, 8, 6], RUG(1, true), [2, -7, 2, -7]), room: [0.34, 0, 1, 1] },
    { say: "Leave both in and both earn. Ten years later there are four. The gold coin earned another silver one, and the silver coin earned the copper one.", at: "l", set: { tens: 2 }, ...see(NEAR, RUG(2), [2, -8, 4, 0], RUG(2, true), [2, -8, 2, -8]), room: [0.32, 0.02, 1, 1] },
    { say: "Every ten years each coin earns one more, so the number doubles. After 50 years there are 32.", at: "r", set: { ...RUGS, tens: 5 }, ...see(RUGS, RUG(5), [0, 0, 0, 0], RUG(5, true), [0, 0, 0, 0]), room: [-0.1, 0.1, 0.64, 1.02] },
    { say: "After 60 years there are 64.", at: "tl", size: "l", set: { ...ALL64, tens: 6 }, ...see(ALL64, RUG(6), [0, 0, 0, 0], RUG(6, true), [-10, -10, -6, -10]), room: [0.07, 0.115, 0.975, 1] },
    { say: "Counted ten years at a time, the gold coin earned only the six silver ones on top of it. Interest earned the other 57.", at: "tl", set: { ...SEVEN, tens: 6, seven: 1 }, ...see(SEVEN, [[-250, -110, 0], [96, 60, 0], [0, 0, 60]], [0, 0, 0, 0], [[-96, -190, 0], [52, 46, 0]]), room: [0, 0.31, 1, 1.1] },
    { say: "Now stack them all. If each new coin had gone into a drawer, you would have the bottom seven. Everything above them is interest on interest.", at: "l", set: { ...PILE, tens: 6, seven: 1, all: 1 }, ...see(PILE, [[-60, 0, 0], [60, 0, 0], [0, 0, 92]], [0, 0, 16, 0], [[-34, 0, 0], [34, 0, 0], [0, 0, 96]], [0, 0, 10, 0]), room: [0.4, 0, 1, 1] },
    { say: "Line up one pile for every second year. The first steps are almost flat. Then they climb, because a bigger pile earns a bigger step. This is compound interest.", at: "tl", set: { ...WIDE, tens: 6, seven: 1, all: 1, past: 1, flag: 1 }, ...see(WIDE, STAIR, [0, 0, 26, 0], STAIR, [0, 26, 26, 22]), room: [0.2, 0.125, 0.99, 1], tallRoom: [0, 0.2, 1, 1] },
    { say: "The first 50 years add 31 coins. The last ten add 32. Interest is a share of what is already there, so the more there is, the faster it grows.", at: "r", set: { ...LOW, tens: 6, seven: 1, all: 1, past: 1, flag: 1, half: 1 }, ...see(LOW, [[0, 0, 0], [0, 0, 330], [...COIL.pts[24], 0]], [0, 0, 0, 40], undefined, [0, 0, 0, 150]), room: [0, 0.09, 0.62, 1] },
  ],
  play: { say: "Slide the gold coin along its path to start ten years late, and half the last pile is gone. Slide it back, then pull the tall pile down to find the yearly rate that costs you as much.", at: "tl", set: { ...WIDE, half: 0, yearly: 1 }, ...see(WIDE, [...STAIR, [0, 0, 390]], [0, 0, 26, 0], [...STAIR, [0, 0, 390]], [0, 26, 26, 22]), room: [0.2, 0.09, 0.99, 1], tallRoom: [0, 0.2, 1, 1] },
  handles: [
    { key: "start", min: 0, max: 50, step: 2, label: "Years before you start saving", value: (s) => `Starting after ${Math.round(s.start)} years, you have ${total(YEARS - s.start, s.rate)} coins in year 60`, from: 9, keeps: true, at: (s, env) => { const i = clamp(s.start / 2, 0, PILES - 1), a = COIL.pts[Math.floor(i)], b = COIL.pts[Math.min(PILES - 1, Math.floor(i) + 1)], f = i % 1; return space(env, sight(s, env.tall)).p([lerp(a[0], b[0], f), lerp(a[1], b[1], f), H]); } },
    { key: "rate", min: 0, max: 7.5, step: 0.1, label: "Interest a year, in percent", value: (s) => `At ${s.rate.toFixed(1)}% a year, you have ${total(YEARS - s.start, s.rate)} coins in year 60`, from: 9, keeps: true, at: (s, env) => space(env, sight(s, env.tall)).p([0, 0, H * 2 ** times(YEARS - s.start, s.rate) + 4]) },
  ],
  thumb: 0, strip: [1, 4, 6, 7],

  draw(g, s, env) {
    const look = env.look, tall = env.tall, w = space(g, sight(s, tall)), eye = eyeOf(w), home = FAMILY.map((c) => lying(lay(c.p, tall), c.turn)), last = total(YEARS - s.start, s.rate), near = R * eye.k / g.px > 62, fast = mint(w, look);
    // the path the piles stand on, which runs on past the last one
    if (s.past > 0.01) {
      const end = (PATH - (tall ? 420 : 0)) * clamp(s.past * 1.5), solid = Math.max(0, end - 260), O = { wide: 11, wave: 74, strands: 5, step: 5 }; // its end fades like a road into the distance
      if (solid > 10) engrave(w, look, lace(COIL.fine, { ...O, to: solid }), { alpha: 0.55 }); range(8, (i) => { const a = lerp(solid, end, i / 8), b = lerp(solid, end, (i + 1) / 8); if (b - a > 6) engrave(w, look, lace(COIL.fine, { ...O, from: a, to: b }), { alpha: 0.55 * (1 - (i + 0.5) / 8) }); });
    }

    // the carpet: a coin splits off from the one that earned it and turns over once on its way. Later each flies to its place in the pile
    const fly = (i) => (i === 0 ? 1 : i < 7 ? clamp((s.seven - ((i - 1) / 5) * 0.5) / 0.5) : s.all >= 1 ? 1 : clamp((s.all - ((i - 7) / 56) * 0.66) / 0.34)), piled = (() => { let n = 0; while (n < 64 && fly(n) >= 1) n++; return n; })();
    for (const c of FAMILY) {
      const f = s.tens - c.born + 1, i = RANK[c.k]; if (i < piled || (c.born && f <= 0)) continue;
      // the first copy waits until the title's stair is out of its way
      const late = c.born === 1 ? 0.5 : hash(c.k, 5) * 0.3, u = clamp((f - late) / (1 - Math.max(0.3, late))), own = look[METAL[c.kind]], v = fly(i), sit = seat(i, 30); if (c.born && u <= 0) continue;
      let pose = u < 1 ? tossed(home[c.from], home[c.k], smooth(u), { high: 26 + 0.12 * Math.hypot(...STEPS[c.born - 1]) * S, flips: 1 }) : home[c.k];
      if (v > 0) pose = tossed(pose, lying([...sit.at, i * H], sit.turn), smooth(v), { high: 60, flips: 1 });
      if (u >= 1 && v <= 0 && !near) fast.lie([pose.at[0], pose.at[1], 0], own, c.turn);
      else coin(w, look, { ...pose, metal: u < 1 ? mix(look[METAL[FAMILY[c.from].kind]], own, smooth(u * 1.6)) : own, nudge: 30 * (1 - u) });
    }

    // the stair, one pile for every second year. Only whole coins are drawn
    COIL.pts.forEach((p, i) => {
      const y = 2 * i - s.start, all = total(y, s.rate), built = all * phase(s.past, (i / 30) * 0.55, (i / 30) * 0.55 + 0.45), end = i === PILES - 1, n = end ? (piled > 63 ? all : Math.max(built, piled)) : built, of = metal(look, end && piled < 64 && s.seven ? 6 : kinds(y, s.rate)[1]);
      if (!near) fast.pile({ at: p, n, of, seed: i }); else if (n > 0.001) { const q = n >= 2 ? slip(0, i) : [0, 0]; stack(w, look, { at: [p[0] - q[0], p[1] - q[1], 0], n, metal: of, seed: i, loose: 0.7 }); }
    });
    // a tag drops onto its pile from off the page, like a ring onto a peg
    const tie = ([x, y], n, a, side, dz, dx) => a > 0.01 && tag(w, look, { at: [x + eye.right[0] * (side * R * 0.9 + dx), y + eye.right[1] * (side * R * 0.9 + dx), n * H - 2 + dz], text: n, size: 30, side }), p60 = w.p([0, 0, last * H]), p50 = w.p([...COIL.pts[25], 32 * H]);
    tie([0, 0], last, s.flag, -1, ((1 - s.flag) ** 2 * (p60[1] - env.view[1] + 60)) / Math.cos(rad(sight(s, tall).pitch)), 0);
    tie(COIL.pts[25], total(50, RATE), s.half, tall ? -1 : 1, 0, ((1 - s.half) ** 2 * (env.view[2] - p50[0] + 90 * eye.k)) / eye.k); // this one slides in from the right, clear of the first
    if (s.yearly > 0.01) g.label(`${s.rate.toFixed(1)}% a year`, [p60[0] - R * eye.k - 12 * g.px, p60[1] - (9 + 15 * clamp(1 - s.rate)) * g.px], { size: 15, bold: true, anchor: "end", alpha: phase(s.yearly, 0.6, 1), halo: true });
    // the years, printed on the cloth beside the piles
    if (s.past > 0.5) for (const [y, out] of [[10, 54], [20, 56], [30, 46], [40, 47], [50, 46], [60, -44]]) { const p = COIL.pts[y / 2], q = [p[0] - COIL.mid[0], p[1] - COIL.mid[1]], l = Math.hypot(...q) / out; w.decal([p[0] + q[0] / l, p[1] + q[1] / l, 0.2], eye.right, eye.away.map((v) => -v), (d) => d.type(String(y), [0, 0], 26, { fill: look.soft, weight: 500, alpha: phase(s.past, 0.5, 1) * (y === 60 ? phase(last, 8, 15) : 1) }), { layer: -3 }); }
    w.done();
  },

  notes: {
    answer: "Interest is paid on everything in the bank, including earlier interest. At about 7.2% a year, one coin earns a second in ten years, and then both earn. The savings double every ten years: 64 coins after 60 years. Counted that way, the first coin earned only six of them. The rest is interest on interest, or compound interest.",
    meet: [
      ["Boston and Philadelphia", "Benjamin Franklin left each city £1,000 in his will, to be lent out for 200 years. After the first 100, three quarters could be spent on public works. In 1990 there was still about $2 million in Philadelphia and about $4.5 million in Boston."],
      ["A credit card", "The same rule works against you when you owe. At 20% a year, a debt nobody pays down doubles in less than four years."],
      ["A yearly fee on savings", "A fee of 1% a year sounds small. If it cuts the growth of your savings from 7.2% to 6.2%, it takes away 43% of what you would have had after 60 years."],
    ],
    number: ["72", "Divide 72 by the yearly interest rate and you get roughly the number of years it takes money to double. At 6% that is 12 years. At 2% it is 36."],
    wrong: ["Half the interest rate gives you half the money in the end.", "Over a long time it gives you far less. In 60 years one coin grows to more than 60 at 7.2% a year, but only to about 8 at 3.6%. The rate works on the savings again every year, so a small difference counts sixty times over."],
    about: { name: "Compound interest", wiki: "https://en.wikipedia.org/wiki/Compound_interest" },
    see: ["economics/inflation", "economics/bank-loan", "cells/cell-division", "computing/growth"],
  },
};
