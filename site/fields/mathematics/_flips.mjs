// The long run of coin flips on the independence page: the flips themselves, the flat coins on the table, and the plaster tray that holds them in stacks of ten.
import { hash, lerp, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { add3, turned } from "../../engine/solid.mjs";
import { SUN, coin } from "./parts.mjs";

export const N = 2400, FIRST = 10, S = 40, COIN = 17, H = 5;
const kept = new Map(), sorted = new Map();
/** 1 is heads, 0 is tails. The first ten are heads because the page starts from ten heads in a row. Every flip after that is left to chance. */
export function flips(seed) { if (!kept.has(seed)) { const f = range(N, (i) => (i < FIRST || hash(i, seed) < 0.5 ? 1 : 0)), sum = [0]; f.forEach((x, i) => sum.push(sum[i] + x)); kept.set(seed, { f, sum }); } return kept.get(seed); }
/** How many of the first n flips were heads. */
export const heads = (seed, n) => flips(seed).sum[n];
/** Every flip that came right after k heads in a row. The ten placed by hand never count towards a run. */
export function after(seed, k) {
  const id = `${seed}/${k}`; if (sorted.has(id)) return sorted.get(id);
  const { f } = flips(seed), out = { heads: [], tails: [], run: new Set() };
  for (let i = FIRST + k, n = 0; i < N; i++) { if (i === FIRST + k) for (n = 0; n < k && f[i - 1 - n]; ) n++; if (n >= k) { (f[i] ? out.heads : out.tails).push(i); for (let j = 1; j <= k; j++) out.run.add(i - j); } n = f[i] ? n + 1 : 0; }
  sorted.set(id, out); return out;
}

/** Many flat coins at once, all of one color. */
export function beads(g, at, look, color, o = {}) {
  if (!at.length) return g; const { r = COIN, alpha = 1, ring = true } = o, px = r / g.px, move = (dx, dy) => at.map(([x, y]) => [[x + dx, y + dy], [x + dx + 0.01, y + dy]]), all = move(0, 0);
  return g.with({ alpha }, () => {
    if (px > 3 && !o.top) g.line(move(r * 0.22, r * 0.16), { stroke: look.shadow, thick: 2 * r, alpha: 0.4 });
    g.line(all, { stroke: look.edge, thick: 2 * r }).line(all, { stroke: color, thick: 2 * r - 2.2 * Math.min(g.px, r * 0.12) });
    if (ring && px > 5) g.line(all, { stroke: shade(color, -0.3), thick: r * 1.62 }).line(all, { stroke: color, thick: r * 1.62 - 2 * g.px }).line(move(-r * 0.12, -r * 0.14), { stroke: shade(color, 0.22), thick: r * 1.05 });
  });
}
/** One real coin: gold with a head on one face, blue with a 1 on the other. */
export function toss(w, look, o) {
  const { at, r = COIN, h = H, turn = [] } = o, g = w.g, up = turned([0, 0, 1], turn); coin(w, look, { ...o, r, h });
  if (up[0] * w.eye[0] + up[1] * w.eye[1] + up[2] * w.eye[2] >= 0) return w;
  const n = up.map((k) => -k), c = look.indigo;
  return w.decal(add3(at, n, h / 2), turned([1, 0, 0], turn), turned([0, 1, 0], turn), () => { g.circle([0, 0], r * 0.84, { fill: c, stroke: look.edge, width: 1 }).circle([0, 0], r * 0.76, { stroke: shade(c, 0.3), width: 1 }); if (r / g.px > 12) g.type("1", [0, r * 0.06], r * 1.2, { fill: look.brass, weight: 600 }); }, { nudge: -h - r * 0.04, layer: o.layer });
}

// ------------------------------------------------------------- the tray
// Measured from the middle of its front row: x to the right, y towards the reader, both flat on its top face. Heads go left of the groove, tails go right.
const GROOVE = 27, RIM = 24, DEEP = 26, ROW = 50;
export const tray = (tall) => { const cols = tall ? 6 : 9, rows = tall ? 21 : 14; return { cols, rows, half: GROOVE + cols * S + RIM, back: rows * ROW + RIM, front: tall ? 204 : 122, big: tall ? 82 : 68, small: tall ? 37 : 26, mid: tall ? 128 : GROOVE + (cols * S) / 2, lines: tall ? [66, 116, 168] : [52, 98, 98] }; };
/** The middle of well q on one side. */
export const well = (T, side, q) => [(side ? -1 : 1) * (GROOVE + S / 2 + (q % T.cols) * S), -(Math.floor(q / T.cols) + 0.5) * ROW];
/** Where the ball is in the groove when a share v (0 to 1) of the flips has been stacked. */
export const along = (T, v) => lerp(30, -T.rows * ROW + 18, v);

export function drawTray(g, look, T) { // called on the plane of the top face. lift() turns a height into a step up the page.
  const { half, back, front, rows, cols } = T, c = look.plaster, box = [-half, -back, 2 * half, back + front], up = T.up;
  const shape = (dx, dy) => [[-half + dx, -back + dy], [half + dx, -back + dy], [half + dx, front + dy], [-half + dx, front + dy]], low = DEEP * up;
  g.poly([[half - 6, -back + low + 8], [half + DEEP * SUN * 1.6, -back + low + 8], [half + DEEP * SUN * 1.6, front + low], [-half + DEEP * SUN * 1.6, front + low], [-half + 8, front + low - 8]], { fill: look.shadow, alpha: 0.4 });
  g.rect(-half, -back + low, 2 * half, back + front, { r: 15, fill: shade(c, -0.3), stroke: look.edge, width: 1.2 }).rect(-half, front - 16, 2 * half, low + 1, { fill: shade(c, -0.3) }).line([[[-half, front - 16], [-half, front + low - 14]], [[half, front - 16], [half, front + low - 14]]], { stroke: look.edge, width: 1.2 });
  g.rect(...box, { r: 15, fill: g.linear([-half, -back], [half, front], [[0, shade(c, 0.35)], [0.55, c], [1, shade(c, -0.09)]]), stroke: look.edge, width: 1.2 }).rect(-half + 5, -back + 5, 2 * half - 10, back + front - 10, { r: 11, stroke: shade(c, 0.7), width: 1.4 });
  const pits = [1, 0].flatMap((side) => range(rows * cols, (q) => well(T, side, q))), dots = (dx, dy) => pits.map(([x, y]) => [[x + dx, y + dy], [x + dx + 0.01, y + dy]]);
  g.line(dots(1, 1.2), { stroke: shade(c, 0.8), thick: 37.5 }).line(dots(0, 0), { stroke: shade(c, -0.4), thick: 36.5 }).line(dots(2.2, 0.9), { stroke: shade(c, -0.13), thick: 32 });
  const run = [[[0, along(T, 0) + 4], [0, along(T, 1) - 4]]]; g.line(run.map((l) => l.map(([x, y]) => [x + 1, y + 1.2])), { stroke: shade(c, 0.8), thick: 31.5 }).line(run, { stroke: shade(c, -0.4), thick: 30.5 }).line(run.map((l) => l.map(([x, y]) => [x + 2.2, y + 0.9])), { stroke: shade(c, -0.15), thick: 26 });
}
/** Stacks of ten, back row first. count is [tails, heads]. The first stack of heads is pink when pink is set. */
export function drawStacks(g, look, T, count, o = {}) {
  const { up, cols } = T, tall = (side, q) => Math.min(10, Math.max(0, count[side] - q * 10)), last = Math.max(...count) - 1, wob = (side, q, j) => [(hash(q * 10 + j, 5 + side) - 0.5) * 2.4, (hash(q * 10 + j, 8 + side) - 0.5) * 2];
  const tones = [look.indigo, look.brass, look.rose], list = [1, 0].flatMap((side) => range(Math.ceil(count[side] / 10), (q) => ({ side, q, n: tall(side, q), at: well(T, side, q), c: side ? (q === 0 && o.pink ? 2 : 1) : 0, lit: side ? q % cols === cols - 1 || q === Math.ceil(count[1] / 10) - 1 : q % cols === 0 }))).filter((k) => k.n > 0);
  if (last < 0) return;
  g.with({ clip: [[-T.half, -T.back], [T.half, -T.back], [T.half, T.front], [-T.half, T.front]] }, () => g.line(list.map(({ at: [x, y], n }) => [[x, y], [x + SUN * n * H, y]]), { stroke: look.shadow, thick: 2 * COIN, alpha: 0.42 }));
  for (let row = Math.floor((Math.ceil(Math.max(...count) / 10) - 1) / cols); row >= 0; row--) {
    const here = list.filter((k) => Math.floor(k.q / cols) === row);
    for (let c = 0; c < 3; c++) {
      const mine = here.filter((k) => k.c === c), tone = tones[c]; if (!mine.length) continue;
      const pill = (j, dx = 0) => (k) => { const [a, b] = wob(k.side, k.q, j), x = k.at[0] + a + dx, y = k.at[1] + b; return [[x, y - j * H * up], [x, y - (j + 1) * H * up]]; };
      const hid = mine.filter((k) => k.n === 10 && count[k.side] >= 10 * (k.q + 1) && row > 0); // behind a full stack only the top coins show, so the rest is one shape
      if (hid.length) g.line(hid.map((k) => [pill(0)(k)[0], pill(4)(k)[1]]), { stroke: look.edge, thick: 2 * COIN + 1 }).line(hid.map((k) => [pill(0)(k)[0], pill(4)(k)[1]]), { stroke: shade(tone, -0.36), thick: 2 * COIN - 1.9 * g.px });
      for (let j = 0; j < 10; j++) { const on = mine.filter((k) => k.n > j && (j > 4 || !hid.includes(k))); if (!on.length) continue; const sun = on.filter((k) => k.lit || k.n - j < 3), shy = on.filter((k) => !(k.lit || k.n - j < 3));
        g.line(on.map(pill(j)), { stroke: look.edge, thick: 2 * COIN }).line(on.map(pill(j)), { stroke: shade(tone, -0.38), thick: 2 * COIN - 1.9 * g.px });
        if (sun.length) g.line(sun.map(pill(j, -3.4)), { stroke: shade(tone, -0.06), thick: 2 * COIN - 8.6 }); if (shy.length) g.line(shy.map(pill(j, -2.6)), { stroke: shade(tone, -0.17), thick: 2 * COIN - 8 }); }
      beads(g, mine.map((k) => { const [a, b] = wob(k.side, k.q, k.n - 1); return [k.at[0] + a, k.at[1] + b - k.n * H * up]; }), look, mix(tone, shade(tone, 0.3), 0.4), { top: true });
    }
  }
}
/** Lettering cut into the plaster. */
export const engrave = (g, look, text, at, size, o = {}) => g.type(text, [at[0] + size * 0.018, at[1] + size * 0.024], size, { ...o, fill: shade(look.plaster, 0.9) }).type(text, at, size, { fill: look.ink, ...o });
/** How far along coin m of a list is, when the list flies off in order: 0 has not left, 1 has landed. */
export const flight = (v, m, L, D = 0.45) => part(v, (m / L) * (1 - D), (m / L) * (1 - D) + D);
export const landed = (v, L, D = 0.45) => (v >= 1 ? L : Math.max(0, Math.min(L, Math.floor(((v - D) / (1 - D)) * L + 1))));
/** A point on the way from a to b, thrown up by `high`. */
export const thrown = (a, b, u, high, up) => { const e = smooth(u); return [lerp(a[0], b[0], e), lerp(a[1], b[1], e) - Math.sin(Math.PI * u) * high * up]; };
