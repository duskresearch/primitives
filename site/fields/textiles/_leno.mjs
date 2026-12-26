// The open cloth on the leno page, plain or twisted, flat or wrapped around a heap of onions, and the onions themselves.
// Every thread is drawn whole. Where one thread passes over another, it is drawn once more inside the outline of the thread below, so an over or an under holds at any slope.
import { TAU, clamp, hash, lerp, range, smooth, spread } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R, dusk, yarn } from "./parts.mjs";

export const GX = 66, GY = 52, PAIRS = 9, ROWS = 12; // from pair to pair, from row to row
const D = R, BLUE = 2, side = (j) => (j % 2 ? 1 : -1), px = (i) => (i - BLUE) * GX;
export const ry = (j) => -j * GY; // the blue pair stands at x = 0, row 0 is the lowest
const LEFT = px(0) - 40, RIGHT = px(PAIRS - 1) + 40, TOP = ry(ROWS - 1) - 46;

// ---- The onion that leans on row 5, in the hole to the right of the blue pair
export const RO = GY / 2 - R - 0.5, ROW = 5, OX = GX / 2, OY = ry(ROW) - R - RO;
/** A taut string held at -L and L, y = 0, with a disk of radius p pushing down on it, its middle at height c. Returns y at x. */
function string(x, L, c, p) {
  x = Math.abs(x); if (x >= L || c + p <= 0) return 0;
  const d = Math.hypot(L, c), a = Math.atan2(c, L) + Math.asin(clamp(p / d)), t = Math.sqrt(Math.max(0, d * d - p * p)), xt = L - t * Math.cos(a);
  return x > xt ? (L - x) * Math.tan(a) : c + Math.sqrt(Math.max(0, p * p - x * x));
}
/** Height of row j at x once the onion has come down by c. Plain rows slide until they pile up on each other. Twisted ones move with the whole net. */
function plainY(j, x, c) {
  const y0 = ry(j), u = x - OX; if (c < 0.01) return y0;
  if (j > ROW) return y0 + 0.05 * c * Math.exp(-(u * u) / (2 * GX * GX)) * Math.exp((ROW + 1 - j) * 0.9);
  let y = ry(ROW) + string(u, GX * 1.35 + c * 0.95, c - R - RO, R + RO); for (let k = ROW - 1; k >= j; k--) y = Math.max(ry(k), y + 2 * R + 0.4); return y;
}
function lenoY(j, x, c) {
  const y0 = ry(j), u = x - OX; if (c < 0.01) return y0;
  const give = c * 0.62 * Math.exp(-(u * u + (y0 - ry(ROW)) ** 2) / (2 * (GX * 1.5) ** 2)); return y0 + give + (j === ROW ? string(u, GX / 2 - 9, c - give * 0.95 - R - RO, R + RO) : 0);
}

// ---- The sack: the same net, wrapped around a heap of onions
const SK = 0.62, MX = (px(0) + px(PAIRS - 1)) / 2, SPAN = px(PAIRS - 1) - px(0), HIGH = 30 - TOP; // how much smaller its threads are, the middle and the size of the flat net
const wide = (t) => (t < 0.36 ? 1 - 0.3 * (1 - t / 0.36) ** 2.6 : t < 0.6 ? 1 : t < 0.93 ? lerp(1, 0.1, smooth((t - 0.6) / 0.33) ** 0.92) : lerp(0.1, 0.2, (t - 0.93) / 0.07)) * 134; // half as wide as the sack at height t
export const SH = 392, onSack = (u, t) => { const w = wide(t); return [w * Math.sin(u), -t * SH + 17 * Math.cos(u) * (1 - t * 0.7)]; };
export const HEAP = [[-66, -42, 42, -30], [4, -34, 46, 14], [72, -44, 41, 160], [-40, -108, 46, 200], [46, -112, 48, -60], [-90, -160, 38, 70], [4, -182, 45, 20], [88, -176, 39, -20], [-44, -238, 37, -50], [44, -240, 36, 130], [2, -282, 26, 10]]; // x, y, size, lean
const FIRST = 7, LOWER = HEAP.map((_, i) => i).sort((a, b) => HEAP[b][1] - HEAP[a][1]), ORDER = HEAP.map((h, i) => [h, i]).sort(([p], [q]) => ((p[3] * 7) % 5) - ((q[3] * 7) % 5)); // FIRST is the onion the reader pushes
const bulge = ([x, y]) => { let dx = 0, dy = 0; for (const [cx, cy, r] of HEAP) { const u = x - cx, v = y - cy, k = 0.12 * Math.exp(-(u * u + v * v) / (r * r * 0.7)); dx += u * k; dy += v * k; } return [x + dx, y + dy]; };
/** A place on the net, u across and t up, when it is wrapped by k. The sides fold in first, the neck gathers last. */
const fold = (u, t, k, tight = true) => { const f = smooth(clamp(k * 1.9 - 0.25 * (1 - Math.abs(u) / 1.5) - 0.65 * t)), q = onSack(u, t), b = tight ? bulge(q) : q; return [lerp(MX + (u / 2.62) * SPAN, b[0], f), lerp(40 - t * HIGH, b[1], f), f]; };
const wrap = (k) => (p) => { const u = clamp(((p[0] - MX) / SPAN) * 2.62, -1.5, 1.5), t = clamp((40 - p[1]) / HIGH), q = fold(u, t, k); return [q[0], q[1], lerp(p[2], p[2] * SK + 9 * Math.cos(u), q[2])]; };

const nets = new Map();
/** Every thread. plain: 1 the ordinary weave, 0 leno. In between, the threads laid across slide out to the right and the new ones follow them in from the left.
 *  laid: how many rows of leno are in, 2.5 is halfway through row 3. tight: 0 to 1. c: how far the onion has come down. k: 0 flat, 1 a sack. */
export function net(plain, laid, tight, c, k) {
  const key = [plain, laid, tight, c, k].join(), old = nets.get(key); if (old) return old;
  const front = lerp(RIGHT + 110, LEFT - 110, plain), n = Math.min(ROWS, Math.floor(laid)), part = laid - n, foot = lerp(260, 58, smooth(k * 3)), at = k > 0 ? wrap(k) : (p) => p, r = R * lerp(1, SK, smooth(k)), here = [-1], turn = range(ROWS, (j) => (j < n - 1 ? 1 : j === n - 1 && n < ROWS ? smooth(part / 0.5) : 0));
  for (let j = 0; j < ROWS; j++) here.push(lerp(here[j], -here[j], turn[j]));
  const warps = [], wefts = [];
  for (let i = 0; i < PAIRS; i++) for (const m of [0, 1]) { // m 0: the thread that ducks behind its partner
    const cx = px(i), L = smooth(clamp((front - cx) / 90 + 0.5)), a = lerp(8, lerp(11.5, 6.7, tight) * (m ? lerp(0.72, 1, tight) : 1), L), sg = m ? -1 : 1, X = (h) => cx + sg * a * lerp(-1, h, L), Y = (j) => lerp(plainY(j, cx, c), lenoY(j, cx, c), L), z = (j) => lerp(D * side(j + m), sg * D, L), p = [[X(-1), foot, 0], [X(-1), 14, z(0) * 0.5]], row = [];
    for (let j = 0; j < ROWS; j++) {
      row.push(p.length); const ya = Y(j); if (j === ROWS - 1) { p.push([X(here[j]), ya, z(j)]); break; } const yb = Y(j + 1);
      for (let e = 0; e < 16; e++) { const f = e / 16; p.push([X(lerp(here[j], here[j + 1], smooth((f - 0.2) / 0.6))), lerp(ya, yb, f), lerp(lerp(D * side(j + m), D * side(j + 1 + m), smooth(f)), sg * D * (Math.cos(TAU * f) * turn[j] + 1 - turn[j]), L)]); }
    }
    p.push([X(here[ROWS - 1]), ry(ROWS - 1) - 14, z(ROWS - 1) * 0.5], [X(here[ROWS - 1]), TOP, 0]);
    const pts = p.map(at), run = [0]; for (let e = 1; e < pts.length; e++) run.push(run[e - 1] + Math.hypot(pts[e][0] - pts[e - 1][0], pts[e][1] - pts[e - 1][1]));
    warps.push({ pts, row, s: row.map((e) => run[e]), start: hash(i, m) * 60 - foot, m, L, kind: m ? "partner" : i === BLUE ? "blue" : "duck", x0: Math.min(...pts.map((q) => q[0])) - 24, x1: Math.max(...pts.map((q) => q[0])) + 24 });
  }
  const across = (j, x0, x1, y, start, over) => { const e = Math.max(2, Math.ceil((x1 - x0) / 7)), pts = range(e + 1, (q) => { const x = lerp(x0, x1, q / e); return at([x, y(j, x, c), 0]); }).filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.8); if (pts.length > 1) wefts.push({ pts, start, j, over, kind: "across", y0: Math.min(...pts.map((q) => q[1])) - 24, y1: Math.max(...pts.map((q) => q[1])) + 24 }); };
  for (let j = 0; j < ROWS; j++) {
    const S = LEFT - 5 * Math.sin(j * 1.7), E = RIGHT + 5 * Math.sin(j * 2.2), F = front + 14 * Math.sin(j * 2.6), gap = j === ROW ? 2 : 34; // under the onion the new thread follows right behind the old one, so it is never without support
    let more = 0; if (c > 1 && j <= ROW) for (let x = S + 7; x < OX + GX * 3; x += 7) more += Math.hypot(7, plainY(j, x, c) - plainY(j, x - 7, c)) - 7; // a thread pulled into a dip draws in its end
    const a = Math.max(S + more / 2, F + gap); if (a < E) across(j, a, E + Math.max(0, a - S) * (plain < 1 ? 1 : 0) + 1, plainY, j * 17, (w) => side(j + w.m) > 0);
    if (j < Math.ceil(laid)) { const b = Math.min(E, F - gap, S + (E - S) * (j === n && n < ROWS ? clamp((part - 0.5) / 0.5) : 1)); if (b > S + 3) across(j, S, b, lenoY, j * 17 - (b - S), (w) => !w.m); }
  }
  const N = { warps, wefts, r }; if (nets.size > 60) nets.clear(); nets.set(key, N); return N;
}

const band = (P, w) => { const A = [], B = [], n = P.length - 1; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; A.push([p[0] - (dy / l) * w, p[1] + (dx / l) * w]); B.push([p[0] + (dy / l) * w, p[1] - (dx / l) * w]); }); return [...A, ...B.reverse()]; };
/** view: what the reader can see, in the units of the net. */
export function drawNet(g, look, N, dye, view, shadow = 7) {
  const { r } = N, near = r / g.px, W = N.warps.filter((w) => w.x1 > view[0] && w.x0 < view[2]), T = N.wefts.filter((t) => t.y1 > view[1] && t.y0 < view[3] && t.pts[0][0] < view[2] + 20 && t.pts.at(-1)[0] > view[0] - 20), cast = (P) => { for (const [w, a] of [[3.4, 0.13], [2.6, 0.2]]) g.line(P, { stroke: look.shadow, thick: r * w, alpha: a, cap: "butt" }); }, all = [...W, ...T].map((y) => y.pts.filter((_, i) => i % 2 === 0 || i === y.pts.length - 1).map((p) => [p[0] + shadow * 0.55, p[1] + shadow * 0.85]));
  for (const [w, a] of [[2.8, 0.1], [2, 0.14]]) g.line(all, { stroke: look.shadow, thick: r * w, alpha: a, cap: "butt" });
  for (const w of W) if (!w.m) yarn(g, look, w.pts, { r, color: dye[w.kind], start: w.start });
  for (const w of W) if (w.m) {
    const duck = W.find((q) => !q.m && q.start !== w.start && q.L === w.L && Math.abs(q.x0 - w.x0) < 40); // its partner crosses over it between the rows
    if (duck && w.L > 0.05 && near > 1.5) g.with({ clip: band(duck.pts, r) }, () => cast(range(ROWS - 1, (j) => w.pts.slice(w.row[j] + 5, w.row[j] + 12))));
    yarn(g, look, w.pts, { r, color: dye.partner, start: w.start });
  }
  for (const t of T) {
    const cut = (w, e) => w.pts.slice(Math.max(0, w.row[t.j] - e), w.row[t.j] + e + 1), under = W.filter((w) => !t.over(w)), over = W.filter(t.over);
    if (under.length && near > 1.5) g.with({ clip: under.map((w) => band(cut(w, 7), r)) }, () => cast(t.pts));
    yarn(g, look, t.pts, { r, color: dye.across, start: t.start });
    if (over.length) g.with({ clip: band(t.pts, r * 1.1 + (clamp(near * 0.3, 1.6, 3) * 0.5 + 0.4) * g.px) }, () => { if (near > 1.5) cast(over.map((w) => cut(w, 7))); for (const w of over) yarn(g, look, w.pts, { r, color: dye[w.kind], start: w.start, from: w.s[t.j] - r * 3.4, to: w.s[t.j] + r * 3.4 }); });
  }
}

/** The net, and whatever is in it. s: { k, heap (0 above the page, 1 in the sack, 2 fallen out below), first: { x, y, r, lean } } */
export function sack(g, look, N, dye, view, { k, heap, first }) {
  const skin = (i) => (i % 4 === 1 ? 0.62 : 0.24 + (i % 3) * 0.08), rim = [...range(33, (e) => fold(-1.5, e / 32, k, false)), ...range(33, (e) => fold(1.5, 1 - e / 32, k, false)), ...range(29, (e) => fold(lerp(1.5, -1.5, e / 28), 0, k, false))], full = smooth((k - 0.45) / 0.55);
  if (full > 0) g.poly(rim.map(([x, y]) => [x + 16 * full, y + 22 * full]), { fill: look.shadow, alpha: 0.14 * full }).poly(rim, { fill: mix(look.shadow, look.edge, 0.3), alpha: 0.62 * full });
  for (const [[x, y, r, lean], i] of ORDER) {
    if (i === FIRST && first) { if (first.o > 0 && first.y > view[1] - 60 && first.y < view[3] + 60) onion(g, look, [first.x, first.y], first.r, first.lean, { red: skin(i), shadow: 6 }); continue; }
    if (heap <= 0) continue; const rank = LOWER.indexOf(i), fall = clamp((heap - 0.04 - rank * 0.03) / 0.3) ** 2, out = clamp((heap - 1 - (10 - rank) * 0.03) / 0.55), yy = y - (1 - fall) * 860 + out * out * 1300, xx = x * lerp(0.2, 1, smooth((fall - 0.55) / 0.4)); // they are poured in through the neck
    if (yy > view[1] - r * 1.5 && yy < view[3] + r * 1.5) onion(g, look, [xx, yy], r, lean, { red: skin(i), shadow: 7 });
  }
  drawNet(g, look, N, dye, view); if (k <= 0) return;
  const up = 420 * (1 - smooth(k * 4)), arc = (t, n = 28) => range(n + 1, (e) => fold(lerp(-1.5, 1.5, e / n), t, k, false)).map(([x, y]) => [x, y + up]), edge = [...arc(0.045), ...arc(0).reverse().map(([x, y]) => [x, y + 8])], H = dye.across; // the hem at the bottom, folded over the ends and stitched
  g.poly(edge.map(([x, y]) => [x + 4, y + 6]), { fill: look.shadow, alpha: 0.22 }).poly(edge, { fill: g.linear([-100, 0], [100, 0], [[0, dusk(look, H, 0.3)], [0.3, shade(H, 0.25)], [0.65, H], [1, dusk(look, H, 0.45)]]), stroke: look.edge, width: 1.3 });
  for (const [t, d] of [[0.032, 0], [0, 2.4]]) { const p = arc(t, 60).slice(2, 59).map(([x, y]) => [x, y + d]), l = range(19, (e) => p.slice(e * 3, e * 3 + 3)); g.line(l, { stroke: look.wool, thick: 2.4 }).line(l.map((q) => q.map(([x, y]) => [x + 0.4, y + 1.5])), { stroke: look.edge, thick: 0.7, alpha: 0.5 }); }
  const w = { r: 4, color: look.wool }, neck = onSack(0, 0.93)[1], drop = -620 * (1 - smooth((k - 0.5) / 0.36)), nail = [0, -SH - 52 + drop], foot = neck + drop; // hung on a nail, and tied at the neck
  g.circle([nail[0] + 5, nail[1] + 8], 11, { fill: look.shadow, alpha: 0.2 }); yarn(g, look, [...range(7, (e) => [-9 - 2 * Math.sin(e), lerp(foot, nail[1] + 12, e / 6)]), ...range(13, (e) => [-11 * Math.cos((e / 12) * TAU / 2), nail[1] - 11 * Math.sin((e / 12) * TAU / 2)]), ...range(7, (e) => [10 + 2 * Math.sin(e), lerp(nail[1] + 12, foot, e / 6)])], { ...w, shadow: 6 });
  [-1.5, -0.5, 0.5, 1.5].forEach((e, i) => { const wound = clamp((k - 0.86) / 0.13 * 4 - i); if (wound > 0.01) yarn(g, look, range(9, (q) => { const a = lerp(-1.35, lerp(-1.3, 1.35, wound), q / 8); return [18.5 * Math.sin(a), neck + e * 7.6 + 4 * Math.cos(a) + a * 1.6]; }), { ...w, start: e * 20 }); });
  g.circle(nail, 7, { fill: look.ochre, stroke: look.edge, width: 1.2 }).circle([nail[0] - 2, nail[1] - 2.4], 2.3, { fill: shade(look.ochre, 0.7) });
}
/** Where that onion lies when it is one of the heap. */
export const HOME = { x: HEAP[FIRST][0], y: HEAP[FIRST][1], r: HEAP[FIRST][2], lean: HEAP[FIRST][3] };
/** An onion. lean: degrees its neck points away from straight up. */
export function onion(g, look, c, r, lean = 0, o = {}) {
  const skin = mix(look.ochre, look.madder, o.red ?? 0.3), dark = shade(skin, -0.34), turn = (lean * Math.PI) / 180, L = [Math.cos(-2.09 - turn), Math.sin(-2.09 - turn)];
  const rim = range(72, (k) => { const a = (k / 72) * TAU, n = Math.atan2(Math.sin(a + TAU / 4), Math.cos(a + TAU / 4)), e = 1 + 0.3 * Math.exp(-((n / 0.2) ** 2)) - 0.03 * Math.exp(-(((Math.abs(n) - Math.PI) / 0.3) ** 2)); return [r * e * Math.cos(a) * 1.02, r * e * Math.sin(a) * 0.96]; });
  const half = (k, m) => range(25, (q) => { const lat = lerp(-1, 1, q / 24) * 1.5; return [r * m * k * Math.cos(lat) * (1 + 0.03 * Math.sin(lat * 5 + k * 9)), r * 0.96 * Math.sin(lat) - (lat < -1.35 ? r * 0.12 : 0)]; });
  if (o.shadow) g.poly(rim.map(([x, y]) => [c[0] + x + o.shadow * 0.55, c[1] + y + o.shadow * 0.85]), { fill: look.shadow, alpha: 0.2 });
  g.with({ at: c, rot: turn }, () => {
    g.line(range(9, (k) => { const x = (k - 4) * r * 0.045; return [[x, r * 0.88], [x * 1.9 + spread(k, 4) * r * 0.05, r * (1.04 + 0.1 * hash(k, 7))]]; }), { stroke: dusk(look, look.linen, 0.45), thick: r * 0.03 }); // roots
    g.poly(rim, { fill: g.radial([L[0] * r * 0.36, L[1] * r * 0.36], r * 1.5, [[0, shade(skin, 0.36)], [0.34, skin], [0.72, dark], [1, shade(skin, -0.6)]]) });
    g.with({ clip: rim }, () => {
      for (const [k, w] of [[0.16, 0.05], [0.42, 0.07], [0.66, 0.05], [0.84, 0.04]]) for (const m of [-1, 1]) g.line(half(k, m), { stroke: shade(skin, -0.5), thick: r * 0.022, alpha: 0.55 }).line(half(k + 0.05, m), { stroke: shade(skin, 0.42), thick: r * w, alpha: 0.17 });
      g.line(range(5, (k) => half(-0.7 + k * 0.33, 1)), { stroke: shade(skin, -0.45), thick: r * 0.012, alpha: 0.5 });
      g.ellipse([L[0] * r * 0.5, L[1] * r * 0.5], r * 0.26, r * 0.12, { fill: shade(skin, 0.75), alpha: 0.42, rot: Math.atan2(L[1], L[0]) + TAU / 4 });
    });
    g.poly(rim, { stroke: look.edge, width: 1.3 });
  });
  return g;
}
