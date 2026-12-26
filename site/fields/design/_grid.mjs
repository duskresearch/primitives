// One magazine, four pages, one set of columns. A page is 600 x 800 with its corner at 0,0. Every piece is [first column, columns, first row, rows].
import { clamp, hash, lerp, part, polar, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { SANS } from "../../engine/draw.mjs";
import { bird, columns, dot, hills } from "./parts.mjs";

export const W = 600, H = 800, M = 36, TOP = 40, GUT = 16, N = 6, ROWS = 8, COL = (W - 2 * M - GUT * (N - 1)) / N, ROW = (H - 2 * TOP - GUT * (ROWS - 1)) / ROWS;
export const COLS = columns(W - 2 * M, N, GUT, M);
export const cell = (c, span, r, rows) => [M + c * (COL + GUT), TOP + r * (ROW + GUT), span * COL + (span - 1) * GUT, rows * ROW + (rows - 1) * GUT];
/** kind, place on the grid, where someone dropped it by eye [x, y, w, h], and the words or the picture. */
const piece = (kind, at, what, loose) => ({ kind, on: at, box: cell(...at), what, loose });
export const PAGES = [
  [piece("head", [0, 6, 0, 1], ["Birds eat first"], [64, 30, 424, 66]), piece("art", [0, 4, 1, 4], "bird", [22, 122, 322, 330]), piece("words", [4, 2, 1, 4], 0, [396, 142, 148, 330]), piece("words", [0, 2, 5, 3], 118, [80, 486, 178, 246]), piece("words", [2, 2, 5, 3], 176, [290, 512, 128, 246]), piece("art", [4, 2, 5, 3], "cherries", [446, 500, 126, 206])],
  [piece("head", [0, 2, 0, 3], ["Four", "blue", "eggs"]), piece("words", [2, 2, 0, 3], 180), piece("words", [4, 2, 0, 3], 60), piece("words", [0, 2, 3, 5], 130), piece("art", [2, 4, 3, 5], "eggs")],
  [piece("head", [0, 6, 0, 1], ["Up at first light"]), piece("words", [0, 2, 1, 3], 96), piece("words", [2, 2, 1, 3], 150), piece("words", [4, 2, 1, 3], 20), piece("art", [0, 6, 4, 4], "sun")],
  [piece("head", [0, 4, 0, 2], ["Gone by", "noon"]), piece("words", [4, 2, 0, 4], 140), piece("words", [0, 2, 2, 2], 40), piece("words", [2, 2, 2, 2], 80), piece("art", [0, 4, 4, 4], "boat"), piece("art", [4, 2, 4, 4], "leaves")],
];
const STORY = "The birds know first. A day or two before the pickers climb their ladders, the blackbirds are already in the top of the tree, taking the dark fruit and leaving the pale. They swallow a cherry whole or peck it open on the branch. The stones drop by a wall or under a hedge, and some of them grow. The wild sweet cherry is called Prunus avium, the cherry of the birds, and they have earned the name. Growers hang nets, bang pans and tie strips of foil to the branches. The birds wait in the hedge until the noise stops. A cherry does not ripen once it is picked, so nobody can take the crop early and beat them to it. The only way is to be up sooner. The pickers start at first light, while the fruit is cool and firm, and hold each one by the stem. By eight the first boxes are on the quay. By noon they are gone, and so are the boats. What is left at the top of the tree belongs to the birds. In spring the same hedge holds a nest of grass and mud, and in it four eggs, pale blue with brown freckles. Both parents bring worms. The young leave after two weeks, before they can fly well, and hide on the ground. By the time the fruit is red they are up on the branches with the rest.".split(" ");
const LEAD = (ROW + GUT) / 6, SIZE = 11.7, BODY = { font: SANS, weight: 470 }, HEAD = { font: SANS, weight: 790, track: -2.2 };

/** The story, turned by a hair too small to see. The browser moves level lettering only in whole pixels, so during a zoom the lines would jump. */
export const words = (g, ...rest) => g.with({ rot: 1e-4 }, () => setWords(g, ...rest));
/** Set the story in a list of boxes, one after another, both sides straight. Six lines stand in every row, so lines match across the page. */
function setWords(g, look, boxes, from, a = 1) {
  if (a < 0.02) return;
  let i = from; const next = () => STORY[i % STORY.length], space = g.measure("a b", SIZE, BODY) - g.measure("ab", SIZE, BODY), bars = g.px * 2.6 > SIZE;
  for (const [x, y, w, h] of boxes) for (let l = 0; l < Math.floor((h + LEAD * 0.4) / LEAD); l++) {
    const line = []; let used = 0, base = y + SIZE * 0.74 + l * LEAD;
    for (;;) { const m = g.measure(next(), SIZE, BODY); if (line.length && used + m + space * line.length > w) break; line.push([next(), m]); used += m; i++; }
    if (bars) { g.rect(x, base - SIZE * 0.5, w, SIZE * 0.48, { fill: look.black, alpha: 0.5 * a }); continue; }
    // a loose line is let out a little between its letters too, the way a typesetter would, so that both sides stay straight
    const holes = Math.max(1, line.length - 1), n = line.reduce((v, [t]) => v + t.length, 0), track = clamp((w - used - holes * space * 2) / n, 0, SIZE * 0.06), full = (w - used - track * (n - 1)) / holes, gap = full > space * 6 ? space : full; let at = x;
    for (const [t, m] of line) { g.type(t, [at, base], SIZE, { ...BODY, track, fill: look.black, anchor: "left", base: "alphabetic", alpha: a }); at += m + t.length * track + gap; }
  }
}
/** A headline as wide as its box. */
export function head(g, look, lines, [x, y, w, h], a = 1) {
  const size = Math.min(w / Math.max(...lines.map((l) => (g.measure(l, 100, { ...HEAD, track: 0 }) - l.length * 3.2) / 100)), (h / lines.length) * 1.22);
  lines.forEach((l, i) => g.type(l, [x - size * 0.05, y + size * 0.72 + i * size * 0.86], size, { ...HEAD, track: -size * 0.032, fill: look.black, anchor: "left", base: "alphabetic", alpha: a }));
}
/** The flat ink a piece leaves when the page is see-through: a picture its own main color, words next to nothing. */
export const tint = (look, p) => p.kind === "art" ? { bird: [look.yellow, 0.95], cherries: [look.cyan, 0.3], eggs: [look.cyan, 0.8], sun: [look.magenta, 0.8], boat: [look.yellow, 0.85], leaves: [look.cyan, 0.35] }[p.what] : [look.cyan, p.kind === "head" ? 0.15 : 0.06];
/** A gap between two columns is open in a row when no piece lies across it. */
const open = (gap, r) => !PAGES[0].some(({ on: [c, n, r0, rows] }) => r >= r0 && r < r0 + rows && c <= gap && c + n > gap + 1);
/** The column lines of a page, drawn down from the top edge as grow goes from 0 to 1. gaps fills the spaces between columns. */
export function rule(g, look, { grow = 1, a = 1, fill = 0.07, gaps = 0 }) {
  if (grow < 0.002 || a < 0.01) return;
  const line = []; COLS.forEach(([l, r], i) => {
    const y = H * smooth(part(grow, i * 0.08, i * 0.08 + 0.6)); g.rect(l, 0, r - l, y, { fill: look.cyan, alpha: fill * a }); line.push([[l, 0], [l, y]], [[r, 0], [r, y]]);
    if (gaps > 0.01 && i < N - 1) for (let q = 0; q < ROWS; q++) if (open(i, q)) { let e = q; while (e < ROWS && open(i, e)) e++; const y0 = q ? TOP + q * (ROW + GUT) - GUT : 0, y1 = e < ROWS ? TOP + e * (ROW + GUT) : H; g.rect(r, y0, GUT, (y1 - y0) * smooth(part(gaps, 0.35 + i * 0.05, 0.75 + i * 0.05)), { fill: look.magenta, alpha: 0.6 }); q = e; }
  });
  g.line(line, { stroke: look.cyan, width: 1.3, alpha: 0.85 * a, cap: "butt" });
}

const cherry = (g, look, c, r, joint) => { g.line([[c[0], c[1] - r * 0.72], [lerp(c[0], joint[0], 0.35) + r * 0.05, lerp(c[1], joint[1], 0.55)], joint], { stroke: look.enamel, thick: r * 0.11 }).circle(c, r, { fill: look.red }).wedge(c, r, 0.1, 2.3, { fill: shade(look.red, -0.2), alpha: 0.55 }).line(range(12, (i) => polar(r * 0.66, lerp(-2.8, -1.9, i / 11), c)), { stroke: look.paper, thick: r * 0.13, alpha: 0.9 }); };
const leaf = (g, a, rot, L, fill, vein) => g.with({ at: a, rot }, () => { const e = range(17, (i) => [L * (i / 16), -L * 0.23 * Math.sin(Math.PI * (i / 16) ** 0.8)]); g.poly([...e, ...e.map(([x, y]) => [x, -y]).reverse()], { fill }).line([[0, 0], [L * 0.94, 0]], { stroke: vein, thick: L * 0.02 }); for (const i of range(5)) for (const s of [-1, 1]) g.line([[L * (0.14 + i * 0.15), 0], [L * (0.25 + i * 0.15), s * L * 0.15 * Math.sin(Math.PI * (0.28 + i * 0.13))]], { stroke: vein, thick: L * 0.012 }); });
/** A printed picture that fills any box: the ground stretches, the subject keeps its shape. */
export function art(g, look, what, [x, y, w, h], a = 1) {
  if (a < 0.01) return;
  const cx = x + w / 2, cy = y + h / 2, frame = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], ground = (c) => g.poly(frame, { fill: c });
  g.with({ alpha: a, clip: frame }, () => {
    if (what === "bird") {
      ground(look.yellow); const nx = Math.max(1, Math.floor(w / (h * 1.25) + 0.25)), ny = Math.max(1, Math.floor(h / (w * 0.95) + 0.25)), ww = w / nx, hh = h / ny, k = Math.min(ww / 470, hh / 400) * 0.88; // a long box gets more birds
      for (const j of range(ny)) { const mx = x + w / 2, fy = y + (j + 0.5) * hh + 168 * k, at = (u) => fy + 9 * k + 30 * k * ((mx - u) / w);
        g.line(range(9, (i) => { const u = x - 9 + (i / 8) * (w + 18); return [u, at(u) + 5 * k * Math.sin(i * 1.4)]; }), { stroke: look.enamel, thick: 13 * k });
        for (const i of range(nx)) { const fx = x + (i + 0.5) * ww + 34 * k; leaf(g, [fx + 116 * k, at(fx + 116 * k)], 0.5, 120 * k, look.enamel, shade(look.enamel, 0.35)); leaf(g, [fx - 184 * k, at(fx - 184 * k)], 2.5, 105 * k, look.enamel, shade(look.enamel, 0.35)); bird(g, look, { at: [fx, at(fx) - 5 * k], k, cut: look.yellow }); } }
    } else if (what === "cherries") {
      ground(mix(look.cyan, look.paper, 0.62)); const k = Math.min(w / 165, h / 200), j = [cx + 12 * k, cy - 82 * k];
      leaf(g, j, 2.75, 78 * k, look.enamel, shade(look.enamel, 0.35)); cherry(g, look, [cx + 38 * k, cy + 28 * k], 34 * k, j); cherry(g, look, [cx - 34 * k, cy + 46 * k], 36 * k, j);
    } else if (what === "eggs") {
      ground(look.enamel); const k = Math.min(w / 346, h / 444), dark = shade(look.enamel, -0.42);
      g.ellipse([cx, cy], 170 * k, 158 * k, { fill: dark });
      for (const i of range(120)) { const t = hash(i, 5) * TAU, r = lerp(118, 176, hash(i, 6)) * k, d = 0.55 + hash(i, 8) * 0.5; g.line(range(7, (q) => { const u = t + (q / 6) * d, e = r * (1 + 0.05 * Math.sin(q + i)); return [cx + Math.cos(u) * e, cy + Math.sin(u) * e * 0.93]; }), { stroke: [look.brass, shade(look.brass, -0.3), shade(look.brass, 0.25)][i % 3], thick: (3 + hash(i, 9) * 3.5) * k }); }
      for (const [i, [ex, ey, rot]] of [[-44, -34, 0.5], [44, -38, -0.6], [-40, 46, 2.4], [48, 42, -2.2]].entries()) g.with({ at: [cx + ex * k, cy + ey * k], rot, scale: k }, () => {
        const e = range(48, (q) => { const t = (q / 48) * TAU; return [Math.sin(t) * (33 - 5 * Math.cos(t)), -Math.cos(t) * 45]; }), blue = mix(look.cyan, look.paper, 0.52);
        g.with({ at: [4, 5] }, () => g.poly(e, { fill: shade(dark, -0.3), alpha: 0.6 })); g.poly(e, { fill: blue });
        for (const q of range(34)) { const t = hash(q, 40 + i) * TAU, r = Math.sqrt(hash(q, 50 + i)); g.ellipse([Math.sin(t) * 26 * r, Math.cos(t) * 38 * r - 3], 1 + 2 * hash(q, 60 + i), 0.9 + 1.2 * hash(q, 61 + i), { fill: shade(look.brass, -0.45) }, t); }
      });
    } else if (what === "sun") {
      ground(mix(look.magenta, look.paper, 0.58)); const k = Math.min(w / 528, h / 352);
      dot(g, look, [cx + w * 0.2, y + h * 0.5], 92 * k, { wet: 0 });
      for (const [i, d] of [1.1, 0.5, 0].entries()) hills(g, look, { x0: x - 5, x1: x + w + 5, y: y + h * (0.78 + i * 0.13), high: 78 * k, wide: 210 * k, seed: 4 + i, d, down: h });
    } else if (what === "boat") {
      ground(look.yellow); const k = Math.min(w / 346, h / 352), sea = y + h * 0.7;
      g.poly([[cx - 6 * k, sea - 205 * k], [cx - 6 * k, sea - 34 * k], [cx - 112 * k, sea - 34 * k]], { fill: look.paper }).poly([[cx + 6 * k, sea - 180 * k], [cx + 6 * k, sea - 34 * k], [cx + 82 * k, sea - 34 * k]], { fill: look.paper }).line([[cx, sea - 214 * k], [cx, sea]], { stroke: look.black, thick: 5 * k });
      g.poly([[cx - 118 * k, sea - 22 * k], [cx + 122 * k, sea - 26 * k], [cx + 84 * k, sea + 34 * k], [cx - 88 * k, sea + 34 * k]], { fill: look.enamel });
      for (const i of range(5)) g.poly([...range(41, (q) => { const u = x - 6 + (q / 40) * (w + 12); return [u, sea + 12 * k + i * 21 * k + 5 * k * Math.sin(u / (17 * k) + i * 1.9)]; }), [x + w + 6, y + h + 6], [x - 6, y + h + 6]], { fill: mix(look.cyan, look.black, i * 0.1) });
    } else {
      ground(mix(look.cyan, look.black, 0.12)); const k = w / 165;
      g.line([[cx, y - 5], [cx, y + h + 5]], { stroke: look.paper, thick: 4 * k });
      for (const i of range(Math.ceil(h / (58 * k)) + 1)) for (const s of [0, 1]) leaf(g, [cx, y + (i * 58 + s * 29) * k], s ? 0.62 : Math.PI - 0.62, 82 * k, look.paper, mix(look.cyan, look.black, 0.12));
    }
  });
  if (a > 0.5) g.poly(frame, { stroke: look.edge, width: 0.7, alpha: 0.5 * a });
}
/** Free places for words around a picture that covers columns c0 to c1 and rows r0 to r1. Pairs of columns take the story, a lone column the caption. */
export function around(c0, c1, r0, r1, cherries) {
  const taken = (c, r) => r === 0 || (c >= c0 && c < c1 && r >= r0 && r < r1) || (cherries && c > 3 && r > 4);
  const runs = range(N, (c) => { const out = []; let s = -1; for (let r = 0; r <= ROWS; r++) { const free = r < ROWS && !taken(c, r); if (free && s < 0) s = r; if (!free && s >= 0) { out.push(`${s},${r - s}`); s = -1; } } return out; });
  const boxes = [], lone = [];
  for (const key of new Set(runs.flat())) { const [r, n] = key.split(",").map(Number); let c = 0; while (c < N) { if (!runs[c].includes(key)) { c++; continue; } let e = c; while (e < N && runs[e].includes(key)) e++; if ((e - c) % 2) lone.push([c++, r, n]); for (; c < e; c += 2) boxes.push([c, r, n]); } }
  return { boxes: boxes.sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(([c, r, n]) => cell(c, 2, r, n)), lone: lone.map(([c, r, n]) => cell(c, 1, r, n)) };
}
export const mid = (v) => 1 - clamp(Math.abs(v - Math.round(v)) * 2.4);
