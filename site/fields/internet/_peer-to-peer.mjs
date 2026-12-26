// A crowd of phones around the one that has the picture, and who sends which piece to whom, second by second.
import { TAU, hash, lerp, polar, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
export const PIECES = 16, STEP = 510, INNER = 360, SPIN = (40 * Math.PI) / 180; // pieces in the picture, from ring to ring, where the first ring starts, and how far the rings are turned
/** Where n phones lie: ring after ring, each with its foot toward the middle. The last ring shares out the room it has. Number 0 is the first phone, in the middle. */
export function places(n) {
  const out = [{ x: 0, y: 0, a: Math.PI / 2, r: 0 }]; let left = n;
  for (let k = 0; left > 0; k++) { const inner = INNER + k * STEP, room = Math.floor((TAU * inner) / 248), m = Math.min(room, left), r = inner + 240; for (let i = 0; i < m; i++) { const a = Math.PI / 2 + SPIN + (TAU * (i + (k % 2) * 0.5)) / m; out.push({ x: r * Math.cos(a), y: r * Math.sin(a), a, r }); } left -= m; }
  return out;
}
const memo = new Map();
/** The whole sending. One phone can send one piece and take in one piece each second. Everybody asks for the piece the fewest phones have, and takes it from the nearest phone that is free.
 *  The first phone switches off after `off` seconds. Gives { at: at[phone][piece] = the second it arrived, 0 if it was there from the start, sends: sends[second] = [{ from, to, piece }], done: seconds until everybody has everything }. */
export function crowd(n, off = Infinity) {
  const key = n + "/" + off; if (memo.has(key)) return memo.get(key);
  const P = places(n), at = P.map((_, p) => range(PIECES, () => (p ? Infinity : 0))), sends = []; let missing = n * PIECES;
  for (let t = 0; missing > 0 && t < 400; t++) {
    const busy = new Set(), now = [], count = range(PIECES, (k) => at.reduce((s, a, p) => s + (a[k] <= t && (p || t < off) ? 1 : 0), 0)), given = range(PIECES, () => 0);
    const order = range(n, (i) => i + 1).sort((a, b) => at[a].filter((v) => v <= t).length - at[b].filter((v) => v <= t).length || hash(a, t) - hash(b, t));
    for (const p of order) {
      let best = null;
      for (let q = 0; q <= n; q++) { if (q === p || busy.has(q) || (!q && t >= off)) continue; const d = Math.hypot(P[p].x - P[q].x, P[p].y - P[q].y); for (let k = 0; k < PIECES; k++) if (at[p][k] === Infinity && at[q][k] <= t) { const cost = (count[k] + given[k]) * 1e4 + d + hash(k * 31 + p, t) * 300; if (!best || cost < best.cost) best = { cost, from: q, to: p, piece: k }; } }
      if (best) { busy.add(best.from); given[best.piece]++; now.push(best); }
    }
    for (const s of now) { at[s.to][s.piece] = t + 1; missing--; } sends.push(now);
  }
  const out = { P, at, sends, done: sends.length }; memo.set(key, out); return out;
}

/** How many friends there are with one, two, three or four full rings. */
export const RINGS = [9, 30, 64, 110];
// ---- the picture everybody wants: a big coral flower, 216 wide and 456 high, cut four by four
export const WIDE = 216, HIGH = 456, PW = WIDE / 4, PH = HIGH / 4;
export const spot = (k) => [((k % 4) - 1.5) * PW, (Math.floor(k / 4) - 1.5) * PH]; // the middle of piece k
export const block = (k, m = 0) => { const [x, y] = spot(k), a = PW / 2 - m, b = PH / 2 - m; return [[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]]; };
const BLOOM = [0, -92];
/** One ring of n petals in a single outline, from `low` where they part to `tip`. */
const petals = (n, low, tip, turn) => range(n, (i) => range(9, (j) => { const f = j / 9, a = (TAU * (i + f)) / n + turn; return polar(low + (tip - low) * Math.sin(Math.PI * f) ** 0.62, a, BLOOM); })).flat();
const folds = (n, low, tip, turn) => range(n, (i) => { const a = (TAU * i) / n + turn; return [polar(low * 0.55, a, BLOOM), polar(low, a, BLOOM)]; });
const ALL = range(PIECES), SIZES = [[13, 66, 126, 0.1], [11, 44, 88, 0.35], [8, 24, 52, 0.1]], RINGS3 = SIZES.map((r) => ({ out: petals(...r), folds: folds(...r) })); // petals, where they part, how far they reach, and a turn
const leaf = (side, y, w, h) => { const a = [0, y], b = [side * w, y - h]; return [...range(9, (i) => { const f = i / 8, q = Math.sin(Math.PI * f) * 30; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f) - q]; }), ...range(8, (i) => { const f = 1 - (i + 1) / 8, q = Math.sin(Math.PI * f) * 26; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f) + q]; })]; };
const LEAVES = [leaf(-1, 176, 104, 88), leaf(1, 150, 104, 74)], HILL = [[-108, 190], [-60, 176], [0, 170], [60, 174], [108, 186], [108, 228], [-108, 228]], SEEDS = range(8, (i) => range(6, (j) => polar(2.5, (TAU * j) / 6, polar(13, (TAU * i) / 8, BLOOM))));
/** What has to be drawn for piece k: the light behind the flower, each ring of petals and its folds, the heart, the stem with its leaves, and the hill. */
const NEEDS = range(PIECES, (k) => { const [x, y] = spot(k), dx = Math.abs(x - BLOOM[0]), dy = Math.abs(y - BLOOM[1]), near = Math.hypot(Math.max(0, dx - PW / 2), Math.max(0, dy - PH / 2)), far = Math.hypot(dx + PW / 2, dy + PH / 2); return { light: near < 150, rings: SIZES.map(([, , tip], i) => near < tip + 1 && far > (SIZES[i + 1]?.[1] ?? 0)), folds: SIZES.map(([, low]) => near < low), heart: near < 20, green: k > 7, hill: k > 11 }; });
/** Draw it, or only what shows in the pieces listed. Seen from far away the smallest lines are left out. */
export function flower(g, look, ks = ALL) {
  const stem = shade(look.mint, -0.42), ink = { stroke: look.edge, thick: 1.2 }, far = g.px > 2.2, need = (f) => ks.some((k) => f(NEEDS[k]));
  g.rect(-WIDE / 2, -HIGH / 2, WIDE, HIGH, { fill: look.paper }); if (need((n) => n.light)) g.circle(BLOOM, 150, { fill: mix(look.paper, look.flash, 0.55) });
  if (need((n) => n.hill)) g.poly(HILL, { fill: shade(look.mint, -0.12) });
  if (need((n) => n.green)) { g.line([[0, 0], [0, 190]], { stroke: stem, thick: 11 }); g.poly(LEAVES, { fill: stem, ...ink }); }
  RINGS3.forEach((r, i) => { if (!need((n) => n.rings[i])) return; const c = shade(look.coral, [-0.2, 0, 0.22][i]); g.poly(r.out, { fill: c, ...ink }); if (!far && need((n) => n.rings[i] && n.folds[i])) g.line(r.folds, { stroke: mix(c, look.edge, 0.5), thick: 1.2 }); });
  if (need((n) => n.heart)) { g.circle(BLOOM, 19, { fill: look.brass, ...ink }); if (!far) g.poly(SEEDS, { fill: look.edge }); }
}
