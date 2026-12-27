// Feet are taken from the real letters: the part of an outline below 0.05 of the size. Outside the stroke that stands on it, a foot
// can be stretched by k (0 is no foot, 1 is as drawn). The Roman letters are cut as real V-shaped grooves, lit from the upper left.
import { clamp, hash, lerp, phase, range, smooth, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { glyph, ink, outline, setBlock, setLine } from "./parts.mjs";

// ---- feet
const FB = 0.05, TOPS = { I: [0.5, 0.4], l: [0.55, 0.45], h: [0.55, 0.45], k: [0.55, 0.45], i: [0.29, 0.25], n: [0.29, 0.25], m: [0.29, 0.25], r: [0.29, 0.25] }, UPRIGHT = "fhilmnrIHTPF", STAND = "fhiklmnrxAHIKMNRTPF";
const spans = (ch, y) => { const xs = []; for (const r of glyph(ch).rings) r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }); xs.sort((a, b) => a - b); return range(xs.length / 2, (i) => [xs[2 * i], xs[2 * i + 1]]); };
const STEMS = {}, stems = (ch) => (STEMS[ch] ??= { low: spans(ch, UPRIGHT.includes(ch) ? -0.15 : -FB), at: spans(ch, -FB), top: TOPS[ch] ? spans(ch, -TOPS[ch][1]) : [] });
const pull = (x, list, k) => { let best = list[0], d = Infinity; for (const s of list) { const e = Math.max(s[0] - x, x - s[1], 0); if (e < d) { d = e; best = s; } } return x < best[0] ? best[0] + (x - best[0]) * k : x > best[1] ? best[1] + (x - best[1]) * k : x; };
/** A letter whose feet are k times as wide as drawn, and the small flags at its top f times. */
const shaped = (ch, k, f = Math.min(k, 1)) => {
  const { low, top } = stems(ch), stand = STAND.includes(ch), cut = TOPS[ch]?.[0], from = UPRIGHT.includes(ch) ? 0.15 : FB;
  return glyph(ch).rings.map((r) => r.map(([x, y]) => (stand && y > -from ? [pull(x, low, k), y] : cut && y < -cut && y > -cut - 0.17 && (ch === "I" || x < top[0][0]) ? [pull(x, top.slice(0, 1), f), y] : [x, y])));
};
const below = (ring, h) => { const out = []; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], A = a[1] >= h, B = b[1] >= h; if (A) out.push(a); if (A !== B) out.push([a[0] + ((h - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), h]); }); return out; };
const above = (ring, h) => below(ring.map(([x, y]) => [x, -y]), -h).map(([x, y]) => [x, -y]);
/** The feet of a letter, one shape for each stroke that stands on the line. */
const feet = (ch, k = 1) => { const { low, at } = stems(ch), all = shaped(ch, k).map((r) => below(r, -FB)).filter((r) => r.length > 2); return low.map((s, i) => { const l = i ? (low[i - 1][1] + s[0]) / 2 : -9, r = i < low.length - 1 ? (s[1] + low[i + 1][0]) / 2 : 9; const x0 = pull(at[i][0], low, k), x1 = pull(at[i][1], low, k); return all.map((q) => side(side(q, l, 1), r, -1).map(([x, y]) => (y < -FB + 1e-5 ? [clamp(x, x0, x1), y] : [x, y]))).filter((q) => q.length > 2); }); };
const side = (q, x, d) => below(q.map(([a, b]) => [b, a * d]), x * d).map(([a, b]) => [b * d, a]);
const FEET = {}, feet1 = (ch) => (FEET[ch] ??= STAND.includes(ch) ? feet(ch) : []);
const put = (rings, [x, y], z) => rings.map((r) => r.map((p) => [x + p[0] * z, y + p[1] * z]));

// ---- the big n
const N = 1000, nFeet = feet("n"), nBare = shaped("n", 0, 1);

// ---- the Roman stone, with lines from the foot of Trajan's Column
const Z = 700, ROCK = [1000, 0], ROW = 700, STONE = ["SENATVS·POPVLVSQVE", "IMP·CAESARI·DIVI", "TRAIANO·AVG"];
const CARVED = STONE.map((t, n) => { let x = n === 1 ? 0 : 10; const out = []; for (const ch of t) { if (ch === "·") { out.push({ dot: [ROCK[0] + x + 30, ROCK[1] + (n - 1) * ROW - 0.33 * Z] }); x += 95; continue; } out.push({ ch, n, x, rings: put(glyph(ch).rings, [ROCK[0] + x, ROCK[1] + (n - 1) * ROW], Z) }); x += (glyph(ch).adv + 0.035) * Z; if (x > 1650) break; } return out; }).flat();
const THE_I = CARVED.find((q) => q.ch === "I" && q.n === 1), LIGHT = unit([-0.62, -0.78]), TONES = 14;
/** The walls of a V-shaped groove. From every point on the edge a wall runs down to the middle line: as far as the largest circle that touches the edge there and still fits inside. Gives the walls grouped by how much light they catch, -1 to 1. */
const groove = ({ rings, ch }) => {
  const sense = glyph(ch).sense, R = rings.map((r) => r.flatMap((a, i) => { const b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 7)); return range(n, (k) => [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); })), all = R.flat(), out = {};
  const deep = (p, n) => { let best = 60; for (const q of all) { const x = q[0] - p[0], y = q[1] - p[1], d = x * n[0] + y * n[1], h = x * x + y * y; if (d > 0.04 * Math.sqrt(h) && h > 1e-6 && h / (2 * d) < best) best = h / (2 * d); } return [p[0] + n[0] * best, p[1] + n[1] * best]; };
  const wall = (shape, n) => (out[Math.round((n[0] * LIGHT[0] + n[1] * LIGHT[1]) * TONES)] ??= []).push(shape), mid = (a, b) => unit([a[0] + b[0], a[1] + b[1]]);
  for (const r of R) {
    const N = r.length, face = r.map((p, i) => { const q = r[(i + 1) % N], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(-(q[1] - p[1]) / L) * sense, ((q[0] - p[0]) / L) * sense]; });
    const node = r.map((p, i) => { const a = face[(i + N - 1) % N], b = face[i], c = a[0] * b[0] + a[1] * b[1]; if (c > 0.88) { const m = deep(p, mid(a, b)); return [m, m]; } const inside = (a[0] * b[1] - a[1] * b[0]) * sense > 0; if (inside) return [p, p]; const fan = range(7, (k) => { const v = unit([lerp(a[0], b[0], k / 6), lerp(a[1], b[1], k / 6)]); return [deep(p, v), v]; }); for (let k = 0; k < 6; k++) wall([p, fan[k][0], fan[k + 1][0]], mid(fan[k][1], fan[k + 1][1])); return [fan[0][0], fan[6][0]]; });
    r.forEach((p, i) => { const j = (i + 1) % N; wall([p, r[j], node[j][0], node[i][1]], face[i]); });
  }
  return Object.entries(out).map(([v, shapes]) => [v / TONES, shapes]);
};
const cuts = new Map(), cutOf = (q) => cuts.get(q) ?? cuts.set(q, groove(q)).get(q), LETTERS = CARVED.filter((q) => q.ch).map((q) => { const xs = q.rings[0].map((p) => p[0]), ys = q.rings[0].map((p) => p[1]); return Object.assign(q, { box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }); });

// ---- a paragraph, and the words where a foot settles an argument
const TEXT = "In the still of the mill the printer fills his stick, letter by letter, until the line is full. He inks it, lays a sheet of thin white paper on the metal, and pulls. There is no ruled line under the print, and still all the letters stand in a row.";
const PAGE = [1450, 1320], BLOCK = setBlock(TEXT, { measure: 1560, size: 100, lead: 150 }), TREAD = BLOCK.map((l) => l.glyphs.flatMap((q) => feet1(q.ch).flatMap((f) => put(f, [PAGE[0] + q.x, PAGE[1] + l.y], 100))));
const ILL = [3260, 1700], E = 400, ILLS = ["Ill in", "Illinois"].map((t, n) => ({ line: setLine(t, { size: E, pairs: 0 }), y: n * 470 }));

const LATE = { off: 1, down: 1, sweep: 1, cut: 1, brush: 0 }, ONE = "The first foot, from no foot at all to one that meets its neighbor";
const gripX = (k) => ILL[0] + pull(glyph("I").box[2], stems("I").low, k) * E;

export default {
  ask: "Why do the letters in a book stand on little feet?",
  opening: { off: 0, down: 0, sweep: 0, cut: 0, brush: 1, tread: 0, bare: 0, k: 1, red: 1, shed: 0, more: 0 },
  frame: [-60, -480, 680, 540], tall: [-30, -470, 610, 760],
  title: { set: {}, frame: [0, -446, 560, 476], tall: [-14, -470, 570, 640], room: [0.38, 0.05, 1, 0.97], at: "bl" },
  beats: [
    { say: "The two feet drop off this n, and it is still an n. Each foot is called a serif.", at: "l", set: { off: 1 }, frame: [-20, -470, 590, 650], tall: [-14, -470, 570, 690] },
    { say: "Roman letters in stone probably began as paint. A flat brush pulled down makes a good stroke, but it leaves a ragged end.", at: "r", set: { off: 1, down: 1 }, frame: [ROCK[0] - 170, -520, 640, 590], tall: [ROCK[0] - 170, -540, 500, 700] },
    { say: "So the painter swept the brush once across each end. The end came out clean, and wider than the stroke.", at: "tr", set: { off: 1, down: 1, sweep: 1 }, frame: [ROCK[0] - 45, -190, 440, 260], tall: [ROCK[0] - 50, -190, 340, 330], room: [0, 0, 1, 1] },
    { say: "A carver cut along the paint with a chisel, and the feet went into the stone. These letters have stood in Rome since the year 113.", at: "l", set: { off: 1, down: 1, sweep: 1, cut: 1, brush: 0 }, frame: [ROCK[0] - 116, -1310, 1500, 1560], tall: [ROCK[0] - 110, -1290, 1220, 1550], room: [0.33, 0, 1, 1] },
    { say: "Early printers in Italy copied Roman capitals, and the neatest handwriting of their day. Both had feet, and print has had them ever since.", at: "tl", set: { ...LATE, tread: 1 }, frame: [PAGE[0] - 20, PAGE[1] - 85, 640, 290], tall: [PAGE[0] - 20, PAGE[1] - 95, 480, 720], room: [0.02, 0.27, 1, 1] },
    { say: "Take the letters away and their feet still draw the line.", size: "l", at: "l", set: { ...LATE, tread: 1, bare: 1 }, frame: [PAGE[0] - 20, PAGE[1] - 95, 980, 150 * BLOCK.length - 20], tall: [PAGE[0] - 30, PAGE[1] - 110, 700, 150 * BLOCK.length], room: [0.36, 0.12, 1, 0.97] },
    { say: "Without feet, a capital I and a small l look almost the same, so feet are some help. But books have them because printers copied the old letters, feet and all, and readers grew used to them.", at: "l", set: { ...LATE, tread: 1, bare: 1, shed: 1 }, frame: [ILL[0] + 20, ILL[1] - 310, 400, 350], tall: [ILL[0] + 34, ILL[1] - 310, 292, 350], room: [0.34, 0.04, 1, 1] },
  ],
  play: { say: "Drag the end of the first foot. Push it all the way in and try to read the words. Then pull until the feet make one line.", at: "bl", set: { ...LATE, tread: 1, bare: 1, shed: 0, more: 1 }, frame: [ILL[0] - 40, ILL[1] - 300, 1240, 800], room: [0.02, 0.1, 0.98, 0.79], tall: [ILL[0] - 60, ILL[1] - 330, 1240, 860] },
  handles: [{ key: "k", min: 0, max: 2.6, label: ONE, value: (s) => (s.k < 0.06 ? "No feet. A capital I and a small l look almost the same" : s.k > 1.85 ? "The feet have joined into one line under the letters" : `Feet ${Math.round(s.k * 100)} percent as wide as the printer drew them`), from: 8, at: (s) => [gripX(s.k), ILL[1] - 3] }],
  thumb: 0, strip: [0, 3, 4, 6],
  draw(g, s, env) {
    const { look, view } = env, sees = (x0, y0, x1, y1) => x1 > view[0] && x0 < view[2] && y1 > view[1] && y0 < view[3];
    if (s.cut < 0.001 && sees(-100, -600, 700, 500)) bigN(g, look, s);
    if (sees(ROCK[0] - 200, -1500, ROCK[0] + 1700, 900)) stone(g, look, s, view);
    if (sees(PAGE[0] - 60, PAGE[1] - 100, PAGE[0] + 1700, PAGE[1] + 150 * BLOCK.length) && s.shed < 0.97 && s.more < 0.4) page(g, look, s);
    if (sees(ILL[0] - 60, ILL[1] - 340, ILL[0] + 1300, ILL[1] + 700)) { // the feet draw in under the letters once they stand on the screen, and the second word comes up from below
      const k = s.k * (1 - phase(s.shed, 0.52, 0.96)), red = mix(look.vermilion, look.ink, phase(s.shed, 0.9, 1)), low = 900 * (1 - phase(s.more, 0, 0.9));
      ILLS.forEach(({ line, y }, n) => { for (const q of line.glyphs) if (q.ch !== " ") {
        const at = [ILL[0] + q.x, ILL[1] + y + n * low]; if (at[1] - 300 > view[3] || at[0] > view[2] + 60 || at[0] + 400 < view[0]) continue;
        press(g, look, put(shaped(q.ch, k), at, E), E / 100, look.ink, q.i);
        if (s.shed < 0.999 && STAND.includes(q.ch)) for (const f of feet(q.ch, k)) g.poly(put(f, at, E), { fill: red, stroke: red, width: 0.8 });
      } });
    }
  },
  notes: {
    answer: "The feet are called serifs. They probably came from the flat brushes that Roman sign painters used to lay out letters for carving, where a last short sweep tidied the end of each stroke. Early printers in Italy copied the old letters, feet and all, and readers grew used to them. Feet also help tell a capital I from a small l.",
    meet: [
      ["Passwords", "In many plain fonts a capital I and a small l look the same. That is why a printed password often leaves both out."],
      ["Code", "Programmers often use fonts with bare strokes that still give feet to i, l and 1, because mixing up two of them breaks the program."],
      ["Sans serif", "Sans is French for without. Phones and road signs mostly use letters with no feet."],
      ["Trajan's Column", "The stone in this story is above the door at the foot of the column. A font called Trajan, drawn from it, is a favorite for movie posters."],
    ],
    number: ["113", "The year Trajan's Column was finished in Rome. The feet on its letters are still copied today."],
    wrong: ["The feet guide your eye along the line.", "The eye hops from word to word and does not follow a line. No test has shown that feet steer it, and most find that people read letters with feet and letters without them about equally fast."],
    about: { name: "Serif", wiki: "https://en.wikipedia.org/wiki/Serif" }, see: ["typography/stroke-contrast", "typography/kerning"],
  },
};

/** Ink pressed into paper, for a letter that has been reshaped. */
function press(g, look, rings, u, fill, seed = 0, specks = 60) {
  g.with({ at: [0.2 * u, 0.25 * u] }, () => g.poly(rings, { stroke: look.paper, thick: 0.6 * u })).with({ at: [-0.2 * u, -0.25 * u] }, () => g.poly(rings, { stroke: look.shadow, thick: 0.4 * u, alpha: 0.24 }));
  g.poly(rings, { fill }); const xs = rings[0].map((p) => p[0]), ys = rings[0].map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  g.with({ clip: rings }, () => { g.poly(rings, { stroke: shade(fill, -0.3), thick: 1.1 * u, alpha: 0.4 }); for (let i = 0; i < specks; i++) g.circle([lerp(x0, x1, hash(i, seed + 1)), lerp(y0, y1, hash(i, seed + 2))], (0.05 + 0.18 * hash(i, 3) ** 4) * u, { fill: i % 3 ? shade(fill, 0.45) : look.paper, alpha: 0.35 + 0.4 * hash(i, 4) }); });
}
/** The n, and its two feet in red. off slides them down and away, the left one first. */
function bigN(g, look, s) {
  press(g, look, put(nBare, [0, 0], N), N / 100, look.ink, 3, 200);
  nFeet.forEach((f, i) => { const u = smooth(clamp(s.off * 1.5 - i * 0.5)), shape = put(f, [0, 0], N), cx = i ? 412 : 132; g.with({ at: [cx + (i ? 14 : -6) * u, 108 * u], rot: (i ? 0.09 : -0.07) * u }, () => { const local = shape.map((r) => r.map(([x, y]) => [x - cx, y])); press(g, look, local, N / 100, look.vermilion, 9 + i, 40); }); });
}
/** The slab, the painted I, the brush, and the grooves. */
function stone(g, look, s, view) {
  const rock = mix(look.rule, look.lead, 0.22), [X, Y] = ROCK, x0 = X - 110, y0 = -1330, x1 = X + 1650, y1 = 800, P = (x, y) => [X + x, Y + y];
  g.rect(x0 - 26, y0 + 30, x1 - x0, y1 - y0 + 30, { fill: look.shadow, alpha: 0.2, r: 8 }).rect(x0, y0, x1 - x0, y1 - y0, { fill: rock, stroke: look.edge, width: 1.3 });
  g.poly([[x0, y0], [x1, y0], [x1, y0 + 26], [x0 + 26, y0 + 26]], { fill: shade(rock, 0.45) }).poly([[x0, y0], [x0 + 26, y0 + 26], [x0 + 26, y1], [x0, y1]], { fill: shade(rock, 0.28) });
  g.with({ clip: [[x0 + 28, y0 + 28], [x1, y0 + 28], [x1, y1], [x0 + 28, y1]] }, () => g.line(range(7, (i) => range(16, (k) => [x0 + 40 + (i * 330 - 400) + k * 60 + 34 * Math.sin(k * 0.8 + i * 2.1), y0 + 30 + k * 150 + 26 * Math.sin(k * 1.7 + i)].map((v, j) => (j ? v : Math.max(x0 + 28, v))))), { stroke: shade(rock, -0.14), width: 1.1, alpha: 0.45 }));
  for (let i = 0; i < 420; i++) { const x = lerp(x0 + 30, x1, hash(i, 21)), y = lerp(y0 + 30, y1, hash(i, 22)); if (x > view[0] && x < view[2] && y > view[1] && y < view[3]) g.ellipse([x, y], 1.5 + 5 * hash(i, 23) ** 3, 1.2 + 2.5 * hash(i, 24) ** 2, { fill: shade(rock, i % 3 ? -0.2 : 0.35), alpha: 0.5 }); }
  // paint: the stroke down, then one sweep across each end
  const wide = [0.121 * Z, 0.227 * Z], rag = (i, seed) => 11 * (hash(i, seed) - 0.5) + 6 * Math.sin(i * 0.45 + seed), front = lerp(-0.66 * Z, -0.034 * Z, s.down), red = look.vermilion, n = 27, X13 = (i) => lerp(wide[0], wide[1], i / n);
  if (s.down > 0.001 && s.cut < 1) g.with({}, () => {
    const body = [...range(n + 1, (i) => P(X13(i), -0.638 * Z + rag(i, 5))), ...range(n + 1, (i) => P(X13(n - i), Math.max(-0.63 * Z, front + rag(n - i, 6) + 14 * (1 - i / n))))];
    g.poly(body, { fill: red });
    g.line(range(n, (i) => [P(X13(i + 0.5), -0.62 * Z + rag(i, 7)), P(X13(i + 0.5), Math.max(-0.62 * Z, front - 8 + rag(i, 6)))]), { stroke: shade(red, 0.3), width: 1.2, alpha: 0.4 });
    const I = glyph("I").rings[0], top = above(I, -0.5), foot = below(I, -0.15), sweep = (q, u) => u > 0.001 && g.with({ clip: [P(-20, -900), P(lerp(5, 0.34 * Z, u), -900), P(lerp(5, 0.34 * Z, u) - 12, 200), P(-20, 200)] }, () => { const shape = put([q], P(0, 0), Z); g.poly(shape, { fill: red }); g.with({ clip: shape }, () => g.line(range(5, (i) => { const y = (q === top ? -0.655 : -0.045) * Z + i * 8; return [P(12 + 30 * hash(i, 8), y), P(150 + 70 * hash(i, 9), y + 2)]; }), { stroke: shade(red, 0.3), width: 1.2, alpha: 0.45 })); });
    sweep(top, clamp(s.sweep / 0.42)); sweep(foot, clamp((s.sweep - 0.55) / 0.4));
  });
  // grooves, opening from left to right as the carver works along
  if (s.cut > 0.001) {
    const edge = X - 30 + 1680 * s.cut, tones = (c) => (t) => (t >= 0 ? mix(c, shade(c, 0.6), t) : mix(c, shade(c, -0.62), -t)), plain = tones(shade(rock, -0.14)), paint = tones(red);
    const carve = (q, tone) => { for (const [v, shapes] of cutOf(q)) g.poly(shapes, { fill: tone(v), stroke: tone(v), width: 0.7 }); g.poly(q.rings, { stroke: shade(rock, -0.5), width: 1.1 }); };
    g.with({ clip: [[X - 60, -1500], [edge, -1500], [edge, 1300], [X - 60, 1300]] }, () => {
      for (const q of LETTERS) if (q.box[2] > view[0] && q.box[0] < Math.min(view[2], edge) && q.box[3] > view[1] && q.box[1] < view[3]) carve(q, q === THE_I ? paint : plain);
      for (const { dot } of CARVED) if (dot) { const c = [dot[0] + 14, dot[1]], T = [[dot[0], dot[1] - 14], [dot[0] + 34, dot[1] - 10], [dot[0] + 12, dot[1] + 22]]; T.forEach((p, i) => g.poly([p, T[(i + 1) % 3], c], { fill: plain([-0.8, 0.8, 0.1][i]) })); g.poly(T, { stroke: shade(rock, -0.5), width: 1 }); }
    });
  }
  // the brush
  if (s.brush > 0.01 && s.down > 0.001) {
    const w = 0.106 * Z, u = clamp(s.sweep / 0.42), v = clamp((s.sweep - 0.55) / 0.4), hop = smooth(clamp((s.sweep - 0.42) / 0.13)), mid = 0.174 * Z, yTop = -0.625 * Z, yLow = -0.02 * Z, rise = smooth(clamp(s.sweep / 0.06));
    const run = (t) => lerp(0.05 * Z, 0.31 * Z, t), at = s.sweep <= 0 ? [mid, front - 6] : hop < 1 && v === 0 ? [lerp(lerp(mid, run(u), rise), run(0), hop), lerp(lerp(front - 6, yTop, rise), yLow, hop)] : [run(v), yLow], away = (1 - s.brush) * 1500;
    brush(g, look, P(at[0] + away * 0.7, at[1] + away), w, lerp(-0.42, -1.12, rise));
  }
}
/** A sign painter's flat brush seen from above, its bristles on the stone at `at`. rot is 0 when the handle points straight down. */
function brush(g, look, at, w, rot) {
  const h = w / 2, body = (dark) => {
    const across = (c, k) => g.linear([-h * k, 0], [h * k, 0], [[0, shade(c, -0.18)], [0.25, shade(c, 0.35)], [0.5, c], [1, shade(c, -0.36)]]), hair = [...range(12, (i) => [lerp(-h, h, i / 11), -5 + 9 * hash(i, 31)]), [h * 0.92, h * 2.3], [-h * 0.92, h * 2.3]], tin = [[-h * 0.95, h * 2.2], [h * 0.95, h * 2.2], [h * 0.62, h * 4.6], [-h * 0.62, h * 4.6]], wood = [[-h * 0.6, h * 4.5], [h * 0.6, h * 4.5], [h * 0.78, h * 7], [h * 0.4, h * 15], [h * 0.3, h * 34], [-h * 0.3, h * 34], [-h * 0.4, h * 15], [-h * 0.78, h * 7]];
    if (dark) { for (const q of [hair, tin, wood]) g.poly(q, { fill: look.shadow }); return; }
    g.poly(wood, { fill: across(look.wood, 0.8), stroke: look.edge, width: 1.3 }).poly(hair, { fill: g.linear([0, 0], [0, h * 2.3], [[0, look.vermilion], [0.42, look.vermilion], [0.7, shade(look.wood, -0.45)], [1, shade(look.wood, -0.6)]]), stroke: look.edge, width: 1.1 });
    g.line(range(9, (i) => [[lerp(-h * 0.85, h * 0.85, i / 8), 4 + 10 * hash(i, 33)], [lerp(-h * 0.8, h * 0.8, i / 8), h * 2.2]]), { stroke: look.edge, width: 0.8, alpha: 0.4 }).poly(tin, { fill: across(look.steel, 1), stroke: look.edge, width: 1.2 });
    for (const y of [2.7, 3.1]) g.line([[-h * 0.9, h * y], [h * 0.9, h * y]], { stroke: shade(look.steel, -0.45), width: 1.2 });
  };
  g.with({ at: [at[0] + w * 0.22, at[1] + w * 0.28], rot, alpha: 0.24 }, () => body(true)); g.with({ at, rot }, () => body(false));
}
/** The paragraph. tread turns the feet red from left to right, bare takes the letters away the same way. */
function page(g, look, s) {
  const pale = mix(look.ink, look.ground, 0.94);
  BLOCK.forEach((l, n) => ink(g, look, l, [PAGE[0], PAGE[1] + l.y], { fill: (w) => mix(look.ink, pale, smooth(clamp(s.bare * 2.2 - (w.x / 1560) * 0.9 - n * 0.04))) }));
  const x = PAGE[0] - 20 + 1620 * s.tread; if (s.tread > 0.001) g.with({ clip: [[PAGE[0] - 30, PAGE[1] - 200], [x, PAGE[1] - 200], [x, PAGE[1] + 2000], [PAGE[0] - 30, PAGE[1] + 2000]] }, () => TREAD.forEach((f) => g.poly(f, { fill: look.vermilion, stroke: look.vermilion, width: 0.6 })));
}
