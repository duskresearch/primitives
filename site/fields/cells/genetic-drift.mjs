import { clamp, hash, lerp, phase, range, through, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { snail, wax } from "./parts.mjs";

// Every row is one year. Each young snail draws its parent by chance. Sorted by parent, the lines never cross,
// so the snails stand in two camps and the border between them wanders with luck alone.
const YEARS = 16, P = 90, N = 8, draw = (n, seed) => range(YEARS, (g) => range(n, (i) => Math.floor(hash(i + g * 131, seed) * n)).sort((a, b) => a - b));
const HOME = 3, ISLES = [14, 19, 28, 1200, 44, 10, 36, 15].map((seed) => draw(N, seed)), ONE = draw(64, 12), LAST = 10;
const kinds = (tree, start) => { const out = [start]; for (const row of tree) out.push(row.map((p) => out[out.length - 1][p])); return out; };
const STRIPED = ISLES.map((t) => kinds(t, range(N, (i) => (i >= N / 2 ? 1 : 0)))), STRIPED1 = kinds(ONE, range(64, (i) => (i >= 32 ? 1 : 0)));
/** Which snails in each year have a line down to the last row. */
const back = (tree, last) => { const out = Array(last + 1); out[last] = new Set(range(tree[0].length)); for (let g = last; g > 0; g--) out[g - 1] = new Set([...out[g]].map((i) => tree[g - 1][i])); return out; };
const ROOTS = back(ISLES[HOME], LAST), GAP = 210, memo = new Map(), pick = (n, luck) => { const key = n * 10 + luck; if (!memo.has(key)) { const tree = draw(n, luck + 1 + n * 7); memo.set(key, { tree, roots: back(tree, YEARS) }); } return memo.get(key); };
const tally = (end, n) => (end === n ? "All striped" : end === 0 ? "All plain" : `${end} striped, ${n - end} plain`);
/** How the reader's island ends, in words, on its first run. */
const ending = (s) => { const n = Math.round(s.many); return tally(kinds(pick(n, 0).tree, range(n, (i) => (i + 0.5 > s.start * n ? 1 : 0)))[YEARS].reduce((a, b) => a + b, 0), n).toLowerCase(); };
const line = (a, b, n = 12) => range(n + 1, (i) => { const t = i / n, u = t * t * (3 - 2 * t); return [lerp(a[0], b[0], u), lerp(a[1], b[1], t)]; });

/** Lay a set of threads, many at once, in the colors of plain and striped. list: [{ pts, kind: 0 to 1, set: which group it is painted with }] */
function weave(g, look, list, thick, cap = "butt") {
  if (!list.length) return; const px = g.px, bins = new Map(); for (const q of list) { const k = q.set ?? q.kind; if (!bins.has(k)) bins.set(k, { kind: q.kind, pts: [] }); bins.get(k).pts.push(q.pts); }
  g.line(list.map((q) => q.pts), { stroke: look.edge, thick: thick + 1.8 * px, cap });
  for (const [, { kind, pts }] of [...bins].sort((a, b) => a[0] - b[0])) { const c = mix(look.cream, look.stain, kind); g.line(pts, { stroke: c, thick, cap }); if (thick > 3.5 * px) g.line(pts.map((l) => l.map(([x, y]) => [x - thick * 0.24, y])), { stroke: shade(c, 0.4), thick: thick * 0.16, alpha: 0.55 }).line(pts.map((l) => l.map(([x, y]) => [x + thick * 0.3, y])), { stroke: shade(c, -0.4), thick: thick * 0.22, alpha: 0.25 }); }
}
const red = (g, look, lines, thick) => { if (!lines.length) return; g.line(lines, { stroke: look.edge, thick: thick + 2 * g.px, cap: "round" }).line(lines, { stroke: look.line, thick, cap: "round" }).line(lines.map((l) => l.map(([x, y]) => [x - thick * 0.22, y])), { stroke: shade(look.line, 0.5), thick: thick * 0.18, alpha: 0.7 }); };

// The snail of parts.mjs with fewer strokes, for when there are dozens of them. Same shape, same place.
const TURN = Math.PI * 2, coil = (u, a, b, n = 40) => range(n + 1, (i) => { const th = lerp(a, b, i / n), o = 34 * Math.exp(-0.2 * th), r = lerp(o * Math.exp(-0.2 * TURN), o, u), t = 0.72 + th; return [-6 + r * Math.cos(t) * 1.04, -29 + r * Math.sin(t) * 0.94]; });
const WHORL = [...coil(1, 0, TURN), ...coil(0, 0, TURN).reverse()], INNER = coil(1, TURN, TURN * 2, 26), LIP = coil(1, TURN, TURN * 2.8, 46), STRIPES = range(4, (i) => coil((i + 0.8) / 4.6, 0, TURN, 34)), STRIPES2 = range(2, (i) => coil((i * 2 + 1.3) / 4.6, TURN, TURN * 2, 18)), RIBS = range(24, (i) => { const th = i * 0.26, c = coil(0.94, th, th + 0.01, 1)[0], m = coil(0.5, th - 0.07, th, 1)[0], e = coil(0.06, th, th + 0.01, 1)[0]; return [c, m, e]; }), SHINE = coil(0.84, 2.7, 4, 12);
const FOOT = through([[-46, 5], [-30, -3], [0, -9], [24, -13], [40, -17], [47, -11], [46, -3], [40, 4], [10, 6], [-20, 6.5]].map(([x, y]) => [x > 20 ? x - 26 * 0.38 : lerp(x * 0.5, x, 0.62), y]), 6, true), HORNS = [[[30, -12], [36, -23]], [[30, -12], [40, -20]]];
function small(g, look, { at, size, color, bands }) {
  const flesh = mix(look.skin, look.bark, 0.45), dark = mix(look.edge, look.bark, 0.25);
  g.with({ at, scale: size / 60 }, () => {
    g.ellipse([2, 6], 40, 5, { fill: look.shadow, alpha: 0.28 }); g.line(HORNS, { stroke: look.edge, thick: 1.8 + g.px, cap: "round" }); for (const h of HORNS) g.circle(h[1], 1.8, { fill: look.edge });
    g.poly(FOOT, { fill: g.linear([0, -14], [0, 6], [[0, shade(flesh, 0.18)], [1, shade(flesh, -0.24)]]), stroke: look.edge, width: 1.1 });
    g.poly(WHORL, { fill: g.linear([-28, -52], [20, -4], [[0, shade(color, 0.24)], [0.5, color], [1, shade(color, -0.24)]]), stroke: look.edge, width: 1 }).poly(INNER, { fill: shade(color, 0.05) });
    if (bands) g.line(STRIPES, { stroke: dark, thick: 1.76, alpha: 0.88, cap: "butt" }).line(STRIPES2, { stroke: dark, thick: 1.1, alpha: 0.8, cap: "butt" });
    g.line(RIBS, { stroke: look.edge, thick: 0.4, alpha: 0.35 }).line(LIP, { stroke: look.edge, width: 0.9 }).line(SHINE, { stroke: look.cream, thick: 2.2, alpha: 0.55 });
  });
}
/** The island the first eight live on, in its sea. k: 0 to 1, it rises from below the page. */
function island(g, look, view, k, px) {
  const drop = (1 - k) * (Math.max(view[3], 200) + 120), y = 52 + drop, land = through([[-420, 60], [-404, 26], [-376, 10], [-300, 6.5], [0, 7], [300, 6.5], [372, 9], [402, 24], [424, 62], [470, 150], [620, 500], [900, 1500], [-900, 1500], [-616, 500], [-466, 150]], 8, true).map((p) => [p[0], p[1] + drop]), soil = mix(look.bark, look.soot, 0.12), sea = mix(look.teal, look.ground, 0.14), wave = (y0, a, q) => range(61, (i) => { const x = lerp(view[0] - 20, view[2] + 20, i / 60); return [x, y0 + a * Math.sin(x * 0.021 + q) + a * 0.5 * Math.sin(x * 0.047 + q * 3)]; });
  wax(g, look, land, soil, { deep: 16, width: 1.3 });
  g.line(range(110, (i) => { const x = lerp(-388, 388, hash(i, 91)), h = 5 + 8 * hash(i, 92), l = 5 * (hash(i, 93) - 0.5), top = 8.5 + 26 * Math.max(0, (Math.abs(x) - 360) / 45) + drop; return [[x, top + 1], [x + l * 0.4, top - h * 0.6], [x + l, top - h]]; }), { stroke: mix(look.ground, look.ink, 0.5), thick: 1.6, cap: "round" }).line(range(27, (i) => [[lerp(-370, 370, i / 27), 7.5 + drop], [lerp(-370, 370, (i + 1.1) / 27), 7.5 + drop]]), { stroke: mix(look.ground, look.ink, 0.38), thick: 5, cap: "round" });
  for (let i = 0; i < 34; i++) { const x = lerp(-380, 380, hash(i, 95)), yy = 24 + 26 * hash(i, 96) + drop; g.ellipse([x, yy], 3 + 5 * hash(i, 97), 1.6 + 2 * hash(i, 98), { fill: shade(soil, hash(i, 99) < 0.5 ? 0.25 : -0.3), alpha: 0.7 }); }
  const top = wave(y, 2.6, 0.4); g.poly([...top, [view[2] + 20, Math.max(view[3], y) + 40], [view[0] - 20, Math.max(view[3], y) + 40]], { fill: g.linear([0, y], [0, y + 300], [[0, mix(sea, look.cream, 0.12)], [0.3, sea], [1, shade(sea, -0.22)]]), alpha: 0.9 });
  g.line(top, { stroke: look.cream, thick: 2.4, alpha: 0.85 }); for (const [d, q, a] of [[22, 1.7, 0.4], [50, 3.1, 0.28], [92, 0.9, 0.2], [148, 2.2, 0.14]]) g.line(wave(y + d, 3, q), { stroke: look.cream, thick: 1.6, alpha: a, dash: [70 + d, 46 + d * 0.6] });
}

export default {
  ask: "How can every snail on an island end up striped, if stripes make no difference?",
  opening: { year: 0, trace: 0, cloth: 0, isles: 0, join: 0, hand: 0, sea: 0, many: 14, start: 0.5 },
  frame: [-400, -80, 800, 700], tall: [-385, -90, 770, 900],
  title: { set: { year: 8 }, frame: [-625, -64, 985, 545], tall: [-370, -80, 740, 1010], tallRoom: [0, 0.07, 1, 0.8] },
  beats: [
    { say: "Eight snails live on a tiny island. Four are plain and four are striped. Nothing there cares about stripes, so they don't help and they don't hurt.", at: "tl", set: { sea: 1 }, frame: [-430, -105, 860, 250], tall: [-385, -120, 770, 620] },
    { say: "A year later there are eight new ones. Each line runs up to the parent a snail got its shell from. One parent has three young here, and three have none. That was luck.", at: "bl", set: { year: 1 }, frame: [-375, -72, 750, 286], tall: [-375, -75, 750, 580] },
    { say: "Every year deals out new luck. The striped snails drop to three, then climb to seven.", at: "r", set: { year: 4 }, frame: [-375, 50, 750, 420], tall: [-375, -75, 750, 900] },
    { say: "In the ninth year all eight are striped. The last plain snail left no young, so plain is gone, and luck can't bring it back.", at: "l", set: { year: 10 }, frame: [-375, 470, 750, 640], tall: [-375, -60, 750, 1150] },
    { say: "All eight come from one lucky snail.", size: "l", at: "l", set: { year: 10, trace: 1 }, frame: [-400, -60, 800, 1140], tall: [-375, -60, 750, 1150], room: [0.42, 0.03, 0.97, 0.98] },
    { say: "Eight islands, all with the same start, for 16 years. Purple lines are striped snails, pale lines are plain ones. Some islands end up all striped, some all plain. Luck decides which.", at: "bl", set: { year: 16, cloth: 1, isles: 1 }, frame: [-3180, -160, 7280, 3000], tall: [-3180, -200, 7280, 9100] },
    { say: "Put all 64 on one island, and both kinds are still there. Among 64, one lucky snail hardly counts. Among eight, a few lucky years are enough to give everyone its shell.", at: "bl", set: { year: 16, cloth: 1, isles: 1, join: 1 }, frame: [-2560, -160, 6040, 3000], tall: [-2560, -200, 6040, 9100], room: [0.01, 0.08, 0.99, 0.8] },
  ],
  play: { say: "Pull the side of the cloth to add or take away snails. Slide the top border to change the start. Try to keep both kinds to the last row with as few snails as you can.", at: "l", set: { year: 16, cloth: 1, isles: 1, join: 1, hand: 1 }, frame: [-1480, -420, 2960, 2680], tall: [-1500, -480, 3000, 5000] },
  handles: [
    { key: "many", min: 4, max: 32, step: 1, label: "Number of snails on the island", keeps: true, from: 8, value: (s) => `${Math.round(s.many)} snails. After 16 years: ${ending(s)}`, at: (s, env) => [s.many * P * 0.5 + 60, (env.tall ? 270 : 130) * 6] },
    { key: "start", min: 0, max: 1, label: "The border between plain and striped at the start", keeps: true, from: 8, value: (s) => { const n = Math.round(s.many), p = range(n, (i) => (i + 0.5 > s.start * n ? 0 : 1)).reduce((a, b) => a + b, 0); return `${p} plain and ${n - p} striped at the start. After 16 years: ${ending(s)}`; }, at: (s) => [(s.start - 0.5) * s.many * P, -120] },
  ],
  buttons: [{ name: "again", label: "Run it again", from: 8, lasts: 8 }],
  draw(g, s, { look, view, px, tall, since }) {
    // the snails go before the sea comes, and the sea before the young. Rows stand further apart while there are few of them
    const year = s.year * (1 - phase(s.sea, 0, 0.45)), H = lerp(clamp((tall ? 1000 : 380) / (year + 1), 108, tall ? 440 : 184), tall ? 540 : 175, phase(s.cloth, 0, 1)), thick = lerp(7, 83, phase(s.cloth, 0.12, 1)), mid = 0.5 * (N * P + GAP), see = (x0, x1, y0, y1) => x1 > view[0] - 80 && x0 < view[2] + 80 && y1 > view[1] - 80 && y0 < view[3] + 80;
    const hold = -4600 * phase(s.hand, 0, 1) - 4400 * phase(s.hand, 0.55, 1), threads = [], loose = [], reds = [], snails = [], size = 60 * (1 - phase(s.cloth, 0, 0.45));
    if (hold > -8999) ISLES.forEach((tree, j) => {
      if (j !== HOME && s.isles <= 0) return;
      if (s.join >= 1) return;
      // eight cloths unravel to their first row, the 64 loose threads sort themselves into two camps, and one wide cloth is woven from them
      const come = j === HOME ? 1 : phase(s.isles, 0, 0.5), grown = (j === HOME ? year : YEARS * phase(s.isles, 0.3, 1)) * (1 - phase(s.join, 0.01 * j, 0.36 + 0.01 * j)), off = (j - HOME) * (N * P + GAP) + (j < HOME ? -1 : 1) * (1 - come) * 6000, X = (i) => off + (i - 3.5) * P + hold;
      range(N, (i) => { const n = i < 4 ? j * 4 + i : 28 + j * 4 + i, x = lerp(X(i), mid + (n - 31.5) * P + hold, phase(s.join, 0.36 + 0.1 * hash(j * N + i, 5), 0.66 + 0.1 * hash(j * N + i, 5))), hang = H * (4.6 + 2 * hash(j * N + i, 7)) * phase(s.join, 0.12, 0.42) * (1 - phase(s.join, 0.74, 0.94)); if (s.cloth > 0) loose.push({ pts: [[x, -60 * s.cloth], [x, 1 + hang]], kind: STRIPED[j][0][i] }); if (size > 1 && see(x - 40, x + 40, -50, 10)) snails.push({ at: [x, 0], kind: STRIPED[j][0][i], z: 0, k: 1 }); });
      for (let y = 1; y <= Math.min(YEARS, Math.ceil(grown)); y++) range(N, (i) => {
        const k = phase(grown - (y - 1), 0.05 * i, 0.62 + 0.05 * i); if (k < 0.004) return;
        const a = [X(tree[y - 1][i]), (y - 1) * H], b = [X(i), y * H]; if (!see(Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1])) return;
        const full = line(a, b, size > 1 ? 30 : H > 400 ? 16 : 12), pts = k < 1 ? upto(full, k) : full; if (pts.length < 2) return;
        threads.push({ pts, kind: STRIPED[j][y][i] });
        if (size > 1) snails.push({ at: pts[pts.length - 1], kind: STRIPED[j][y][i], z: y, k: lerp(0.72, 1, k) });
        if (j === HOME && s.trace > 0 && y <= LAST && ROOTS[y].has(i)) { const t = clamp(s.trace * (LAST + 0.6) - (LAST - y)); if (t > 0.01) reds.push(t < 1 ? upto(full.slice().reverse(), t) : full); }
      });
    });
    if (hold > -8999 && s.join > 0.6) { // the wide cloth
      const X1 = (n) => mid + (n - 31.5) * P + hold, grown = YEARS * phase(s.join, 0.66, 1);
      if (s.join >= 1) range(64, (n) => loose.push({ pts: [[X1(n), -60], [X1(n), 1]], kind: STRIPED1[0][n] }));
      for (let y = 1; y <= Math.ceil(grown); y++) range(64, (n) => { const k = clamp((grown - y + 1) * 1.5 - 0.5 * (n / 63)), a = [X1(ONE[y - 1][n]), (y - 1) * H], b = [X1(n), y * H]; if (k < 0.004 || !see(Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1])) return; const full = line(a, b, H > 400 ? 16 : 12), pts = k < 1 ? upto(full, k) : full; if (pts.length > 1) threads.push({ pts, kind: STRIPED1[y][n] }); });
    }
    if (s.sea > 0) island(g, look, view, phase(s.sea, 0.36, 1), px);
    weave(g, look, loose, thick); weave(g, look, threads, thick);
    red(g, look, reds.filter((l) => l.length > 1), 13);
    snails.sort((a, b) => b.z - a.z);
    for (const q of snails) if (size * q.k > 5 * px) (size > 92 * px ? snail : small)(g, look, { at: [q.at[0] - 2, q.at[1] + 2], size: size * q.k, color: q.kind ? mix(look.wheat, look.bark, 0.18) : mix(look.cream, look.wheat, 0.3), bands: q.kind ? 4 : 0, out: 0.62 });
    // the reader's own island
    if (s.hand > 0) {
      const slide = 4600 * (1 - phase(s.hand, 0, 1)), n = clamp(Math.round(s.many), 4, 32), t = since.again, on = Number.isFinite(t), luck = on ? Math.min(4, 1 + Math.floor(t / 2)) : 0, grown = on ? YEARS * phase(t - (luck - 1) * 2, 0, 1.6) : YEARS, h = tall ? 270 : 130;
      const { tree, roots } = pick(n, luck), first = range(n, (i) => (i + 0.5 > s.start * n ? 1 : 0)), K = kinds(tree, first), X = (i) => (i - (n - 1) / 2) * P + slide, mine = range(n, (i) => ({ pts: [[X(i), -60], [X(i), 1]], kind: first[i] })), own = [], one = roots[0].size === 1, last = luck > 0 ? pick(n, luck - 1).tree : null, L = last && kinds(last, first), old = [];
      if (last) for (let y = Math.max(1, Math.floor(grown) + 1); y <= YEARS; y++) range(n, (i) => old.push({ pts: line([X(last[y - 1][i]), (y - 1) * h], [X(i), y * h]), kind: L[y][i] })); // the run before, until the new one has covered it
      for (let y = 1; y <= Math.ceil(grown); y++) range(n, (i) => { const k = clamp(grown - y + 1); if (k < 0.01) return; const full = line([X(tree[y - 1][i]), (y - 1) * h], [X(i), y * h]), pts = k < 1 ? upto(full, k) : full; mine.push({ pts, kind: K[y][i] }); if (one && roots[y].has(i)) own.push(pts); });
      weave(g, look, old, 83); weave(g, look, mine, 83); red(g, look, own, 22);
      const end = K[YEARS].reduce((a, b) => a + b, 0), done = !on || t > (luck - 1) * 2 + 1.6;
      g.label(`${n} snails`, [slide, tall ? -330 : -250], { size: 17, serif: true, alpha: s.hand });
      g.label(tally(end, n), [slide, YEARS * h + 130], { size: 17, serif: true, alpha: s.hand * (done ? 1 : 0) });
    }
  },
  notes: {
    answer: "By luck. Some snails leave more young than others for no reason at all, and the young get their parents' shells. In a small group a few lucky years can leave every snail descended from one. Whatever that snail had, striped or plain, they all have now. In a large group luck mostly evens out. Change by luck alone is called genetic drift.",
    meet: [["Pingelap", "A typhoon around 1775 left about 20 people alive on this Pacific island. One is thought to have carried a gene for seeing no color at all. Today between 1 in 20 and 1 in 10 islanders see the world in grays."], ["Last names", "In a small village, a last name ends when the last family that has it leaves no children to carry it. After enough years many neighbors share the same few names."], ["Cheetahs", "They came so close to dying out, thousands of years ago, that cheetahs today are nearly as alike as close relatives."], ["Zoos", "Keepers swap animals between zoos, because a small herd kept apart loses more of its variety every year."]],
    number: ["1 in 8", "Pick one of the eight snails. This is the chance that it will be the ancestor of them all. Being striped doesn't change it."],
    wrong: ["If a whole kind of animal has something, it must be useful.", "Some of it is there by luck. The smaller the group, the more luck decides."],
    about: { name: "Genetic drift", wiki: "https://en.wikipedia.org/wiki/Genetic_drift" }, see: ["cells/natural-selection", "mathematics/galton-board", "mathematics/independence"],
  },
};
