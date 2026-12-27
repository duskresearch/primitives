// The AI page: one word, "silver", goes in at the top. The lamp inside it runs down the whole page as one thread, and "moon" comes out.
import { space } from "../../engine/solid.mjs";
import { add, clamp, dist, hash, lerp, phase, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { AFTER, CHOICES, ODDS, ROW, SENTENCE, STACK, WEIGHTS, HUNG, attend, bench, blend, block, board, cells, chime, dial, dials, features, floor, hang, missBar, moonrise, mosaic, numbers, rod, strand, totem } from "./parts.mjs";
import look from "./look.mjs";

// ---- The path, in page units. The thread runs straight down x = 0, along the bar, and down again under the word that was picked.
const N = SENTENCE.length, FLOORS = [520, 930, 1340], BAR = 1690, PICK = CHOICES.indexOf("moon"), GAP = 134;
const X = 268, MID = X - (PICK - (CHOICES.length - 1) / 2) * GAP, HANG = hang({ at: [MID, BAR], odds: ODDS, gap: GAP }), FOOT = HANG[PICK].foot;
// Each word after 0, 1, 2 and 3 floors. A word can only look at itself and the ones before it.
const settled = SENTENCE.map((w, i) => (i === N - 1 ? AFTER : blend(w, SENTENCE.slice(0, i + 1), attend(SENTENCE.slice(0, i + 1)), 0.7)));
const after = range(4, (k) => SENTENCE.map((w, i) => numbers(features(w).map((v, j) => lerp(v, settled[i][j], [0.18, 0.45, 0.72, 1][k])))));
const before = SENTENCE.map(numbers), NEXT = attend([...SENTENCE, "moon"]); // what moon looks back at when the whole thing runs again
// Learning: every try lands on the other side of the mark and misses by 72% as much. The thread bends around one knob per try.
const TRIES = 10, TRY0 = FOOT + 620, DOWN = 158, KNOB = 44, off = range(TRIES, (i) => -340 * (-0.72) ** i);
const pegs = off.map((a, i) => ({ a, y: TRY0 + i * DOWN, s: Math.sign(a), c: [X + a - Math.sign(a) * (KNOB + 3), TRY0 + i * DOWN] })), LAST = pegs.at(-1).y, RING = TRY0 - 176, BOARD = [X - 480, TRY0 - 200, 960, LAST - TRY0 + 330];
const wound = (() => { // a belt around knobs, first one side and then the other: straight between them, round where it touches
  const R = KNOB + 3, pts = [[X, FOOT + 6], [X, RING]]; let from = null;
  pegs.forEach((p, i) => {
    const q = pegs[i + 1], touch = (A, B, sa) => { const d = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(...d), th = Math.atan2(d[1], d[0]), k = Math.acos(clamp((2 * R) / L)); return { out: th - sa * k, inn: th - sa * k + Math.PI }; };
    const lead = i ? from : (() => { const o = [X, RING], d = [p.c[0] - o[0], p.c[1] - o[1]], L = Math.hypot(...d); return Math.atan2(d[1], d[0]) + Math.PI + p.s * Math.acos(clamp(R / L)); })();
    const t = q ? touch(p.c, q.c, p.s) : { out: p.s > 0 ? 0 : Math.PI }; let a = lead, b = t.out; while (b - a > Math.PI) b -= Math.PI * 2; while (a - b > Math.PI) b += Math.PI * 2;
    for (let j = 0; j <= 14; j++) { const u = lerp(a, b, j / 14); pts.push([p.c[0] + R * Math.cos(u), p.c[1] + R * Math.sin(u)]); }
    from = t.inn;
  });
  return pts;
})();
// The picture. Its moon hangs on the end of the thread.
const UNIT = 172, TILE = 19, TOP = LAST + 260, MOON = [X, TOP + 800], BOX = [-1330 / UNIT, (TOP - MOON[1]) / UNIT, 2660 / UNIT, 1710 / UNIT];
const pic = cells(moonrise(look), BOX, Math.round(2660 / TILE), Math.round(1710 / TILE)), END = MOON[1] - UNIT;
const cut = (pts, y) => { const out = []; for (let i = 0; i < pts.length; i++) { if (pts[i][1] <= y) { out.push(pts[i]); continue; } const a = pts[i - 1]; if (a && a[1] < y) { const u = (y - a[1]) / (pts[i][1] - a[1]); out.push([lerp(a[0], pts[i][0], u), y]); } break; } return out; };
export const spots = { FLOORS, BAR, FOOT, TRY0, LAST, TOP, MOON, END };

export default {
  flow: true, live: true, still: 2, cover: 0, thumb: 0, strip: [2, 4, 7, 9],
  ask: "A language model guesses the next word. Then it does it again.",
  opening: { d: -900 },
  frame: [-150, -262, 330, 330], tall: [-150, -262, 330, 400],
  title: { set: { d: -900 }, frame: [-150, -262, 330, 326], tall: [-128, -258, 256, 320], room: [0.55, 0.035, 1.03, 0.775], tallRoom: [0, 0.07, 1, 0.76] },
  stops: [
    { stop: "Reading", say: "Each piece of a sentence becomes a stack of numbers. Here every word is one piece, every number is a disc, and a wide disc is a large number.", go: 0, set: { d: -640 }, frame: [-860, -440, 1010, 560], tall: [-385, -400, 490, 440], at: "tr", room: [0.01, 0.2, 0.98, 1.06], tallRoom: [0, 0.29, 1, 0.92] },
    { say: "Silver alone could be a coin or a spoon. So it looks back at sea and rose, and takes on some of what they mean.", set: { d: -100 }, frame: [-540, -520, 650, 540], tall: [-430, -520, 540, 600], at: "r" },
    { say: "This happens again on every layer below. Each time, the numbers of silver lean further toward the word that should come next.", set: { d: FLOORS[2] - 60 }, frame: [-470, 270, 620, 700], tall: [-420, 300, 540, 700], at: "r" },
    { stop: "Writing", say: "The last numbers turn into odds. A longer thread means a likelier word, and moon hangs lowest.", go: 1, set: { d: FOOT - 20 }, frame: [X - 520, BAR - 60, 1040, 560], tall: [X - 290, BAR - 60, 580, 560], at: "l", room: [0, 0.055, 1, 0.965] },
    { say: "One word is picked and joins the sentence. Then moon looks back too, and the whole thing runs again for the next word.", set: { d: FOOT + 24 }, frame: [X - 814, FOOT - 130, 1020, 220], tall: [X - 186, FOOT - 130, 300, 160], at: "bl", room: [0, 0.28, 1, 0.86], tallRoom: [0, 0.31, 1, 0.6] },
    { stop: "Learning", say: "It learned this by missing. The dotted line is the right answer, and the red bar measures how far off a guess was.", go: 2, set: { d: TRY0 + 40 }, frame: [X - 428, TRY0 - 212, 856, 360], tall: [X - 400, TRY0 - 215, 480, 480], at: "tl", room: [0, 0.36, 1, 1] },
    { say: "The miss is sent back to every knob in the model, and each turns a little. Then it guesses again, and usually misses by less.", set: { d: LAST + 30 }, frame: [X - 490, TRY0 - 215, 980, 1040], tall: [X - 370, TRY0 + 20, 740, 1000], at: "l" },
    { stop: "Seeing and making", say: "The same trick works on pictures. Start with noise, guess which part of it does not belong, and take a little away.", go: 3, set: { d: TOP + 330 }, frame: [X - 560, TOP - 80, 1120, 620], tall: [X - 300, TOP - 80, 600, 760], at: "bl" },
    { say: "Do that many times and a picture is left. A sentence or a picture, it is made of small guesses, each built on the last.", set: { d: END + 200 }, frame: [X - 800, MOON[1] - 330, 1600, 1000], tall: [X - 330, MOON[1] - 520, 660, 1060], at: "bl", room: [0, 0, 1, 1] },
  ],
  draw(g, s, env) {
    const { view, t, tall } = env, D = s.d, near = (y0, y1) => view[3] > y0 && view[1] < y1, yaw = tall ? -44 : -30, pitch = 24, S = N - 1;
    const row = (y) => space(g, { yaw, pitch, at: [0, y] }), down = Math.cos((pitch * Math.PI) / 180), foot = (i) => [(i - S) * ROW, 0, 0];
    const top = (w, i, z = 0) => w.p([(i - S) * ROW, 0, z + STACK + 11]);
    const onPage = (w, i) => { const x = w.p(foot(i))[0]; return x > view[0] - 150 && x < view[2] + 150; };
    // ---- the picture, under everything
    if (near(TOP - 40, TOP + 1720)) {
      const n = clamp(1 - (D - TOP - 40) / (END + 120 - TOP - 40)) ** 1.4;
      mosaic(g, look, pic, { at: [X - 1330, TOP], size: TILE, noise: n, bed: false, show: (i, c, r) => clamp((r + 1.5 - hash(i, 77) * 9) * 1.2) });
      const k = 1 - n; g.glow(MOON, UNIT * 3.4, look.spark, 0.34 * k * k);
    }
    // ---- the wall of knobs, and the tries
    if (near(TRY0 - 260, LAST + 200)) {
      const gap = 92, x0 = X - 4.5 * gap, y0 = TRY0 - 118; board(g, look, BOARD); // each row turns a little when the miss reaches it
      dials(g, look, { at: [x0, y0], cols: 10, rows: 18, gap, r: 25, dim: 0.72, turn: (i, j) => spread(i + j * 97, 3) * 150 + spread(i + j * 31, 8) * 38 * phase(D, y0 + j * gap - 20, y0 + j * gap + 200), skip: (i, j) => { const q = [x0 + i * gap, y0 + j * gap]; return q[1] > LAST + 90 || pegs.some((p) => dist(q, p.c) < KNOB + 32 || (Math.abs(q[1] - p.y) < 38 && (q[0] - X) * p.s > -20 && Math.abs(q[0] - X) < Math.abs(p.a))); } });
      g.line([[X, RING + 20], [X, LAST + 118]], { stroke: look.bone, width: 1.6, dash: [2, 7], alpha: 0.7 });
      for (const p of pegs) missBar(g, look, [X, p.y], [X + p.a, p.y], { grow: phase(D, p.y - 20, p.y + 40) });
    }
    if (D > FOOT + 24) { const path = [...wound, [X, LAST + 130], [X, END - 14]], c = cut(path, D); rod(g, look, c, { t, tip: D < END - 14 }); }
    if (near(TRY0 - 260, LAST + 200)) pegs.forEach((p, i) => { const k = phase(D, p.y + 10, p.y + 90), was = spread(i, 12) * 60; dial(g, look, p.c, KNOB, was - p.a * 0.22 * k, { was, hot: 0.9 * k * clamp(Math.abs(p.a) / 120, 0.25, 1), dim: 0.45 * (1 - phase(D, p.y - 60, p.y)) }); });
    if (near(RING - 30, RING + 30)) g.circle([X, RING], 13, { stroke: look.edge, thick: 10 }).circle([X, RING], 13, { stroke: look.brass, thick: 7 }).arc([X, RING], 13, 3.5, 4.9, { stroke: shade(look.brass, 0.6), thick: 2 });
    if (D > END - 60 && near(END - 100, END + 100)) { const k = phase(D, END - 60, END); g.circle([X, END - 9], 11, { stroke: look.edge, thick: 9, alpha: k }).circle([X, END - 9], 11, { stroke: look.brass, thick: 6, alpha: k }); }
    // ---- the chime
    if (near(BAR - 80, FOOT + 60)) {
      const k = smooth((D - BAR) / (FOOT - BAR - 60)), odds = ODDS.map((p) => p * k), on = phase(D, BAR - 20, BAR + 40);
      const joined = phase(D, FOOT - 18, FOOT + 20), w = space(g, { yaw: 0, pitch: 12, at: [X, FOOT] }), slot = 122, slide = (1 - joined) * -1100; // the sentence slides in from off the page, and the new word comes down at the end of it
      if (joined > 0) { bench(w, look, { at: [slide - 2.5 * slot, 0, -14], size: [8 * slot + 26, 70, 14] }); w.done(); }
      chime(g, look, { at: [MID, BAR], words: CHOICES, odds, gap: GAP, extra: 9, pick: PICK, lit: phase(D, FOOT - 90, FOOT - 10), light: on, t, others: 1 - phase(D, FOOT - 6, FOOT + 22) });
      if (joined > 0) { const again = phase(D, FOOT + 2, FOOT + 24), roof = FOOT - HUNG[2] - 4; NEXT.forEach((v, i) => i < N && again > 0 && strand(g, look, [X, roof], [X - (N - i) * slot, roof], v, { grow: again, rise: 0.34, t })); SENTENCE.forEach((word, i) => block(w, look, { at: [slide - (N - i) * slot, 0, 0], text: word, size: HUNG, type: 33, dim: 0.3 })); w.done(); g.rect(X + slot - 57, FOOT - 41, 114, 40, { stroke: look.soft, width: 1.4, dash: [5, 5], r: 2, alpha: phase(joined, 0.7, 1) }); }
    }
    // ---- the floors, the lowest first, and the rod between them
    const lit = (a, b) => D > a && rod(g, look, [[0, a], [0, Math.min(D, b)]], { t, tip: D < b });
    if (near(FLOORS[2], BAR)) lit(FLOORS[2] + 20, BAR - 20);
    for (let k = 2; k >= 0; k--) {
      const y = FLOORS[k], w = row(y), len = N * ROW + 60; const seen = phase(D, y - 1150, y - 760); if (!near(y - 480, y + 80) || seen <= 0) continue;
      const on = clamp((D - (y - 190)) / 150);
      floor(w, look, { at: [-S * ROW / 2, 0, 0], size: [len, 200, 16], holes: range(N, (i) => [(i - S / 2) * ROW, 0]), lit: on > 0.9 ? S : -1 }); g.with({ alpha: seen }, () => w.done());
      SENTENCE.forEach((_, i) => onPage(w, i) && totem(w, look, { at: foot(i), nums: after[k + 1][i], lit: i === S ? on : 0, dim: i === S ? 0 : 0.62 })); g.with({ alpha: seen }, () => w.done());
      const reach = phase(D, y - 90, y + 160); if (reach > 0) WEIGHTS.forEach((v, i) => i < S && strand(g, look, top(w, S), top(w, i), v, { grow: reach, t, alpha: 0.85 }));
      lit(k ? FLOORS[k - 1] + 20 : 40, y - (STACK + 14) * down);
    }
    // ---- the sentence on its bench
    if (near(-560, 120)) {
      const w = row(0), look1 = phase(D, -520, -160), change = phase(D, -260, -90), z = 46, n = before[S].map((v, i) => lerp(v, after[0][S][i], change)), back = 5;
      bench(w, look, { at: [-(S + back) * ROW / 2, 0, -26], size: [(S + back + 1) * ROW + 14, 150, 26] }); w.done();
      SENTENCE.forEach((word, i) => { if (!onPage(w, i)) return; const me = i === S, dim = me ? 0 : lerp(0.5, i === 2 || i === 3 ? 0.12 : 0.55, look1); block(w, look, { at: foot(i), text: word, lit: me ? 1 : 0, dim }); totem(w, look, { at: [foot(i)[0], 0, z], nums: me ? n : before[i], lit: me ? 0.94 + 0.06 * Math.sin(t * 1.3) : 0, dim }); }); w.done();
      if (look1 > 0) WEIGHTS.forEach((v, i) => i < S && strand(g, look, top(w, S, z), top(w, i, z), v, { grow: look1, t }));
    }
  },
};
