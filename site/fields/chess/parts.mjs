// Objects and rules shared by the Chess drawings. One unit is one millimeter on a tournament set: a square is 60 wide, a pawn 50 tall, a king 99.
// In space, x runs from the a-file to the h-file, y from White's side (near you) to Black's, z is up. The middle of the board is [0, 0, 0].
//
//   const w = table(g, look, { yaw: 20, pitch: 38, focus: "e4" });          // e4 lands on the page point [0, 0]
//   board(w, look, { tiles: { d5: 1, f5: 1 } });                            // squares set in red
//   pieces(w, look, { e4: "n*", d5: "Q", g8: "k" });                        // capitals are White, small letters Black, * paints it red
//   w.done();
import { add3, space, turned as spun, unit3 } from "../../engine/solid.mjs";
import { TAU, add, clamp, hash, lerp, phase, polar, rad, range, smooth, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

export const S = 60, FRAME = 26, THICK = 18;
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---- The rules. A position is { e4: "N", e8: "k" }: capitals are White, small letters Black. Squares are names such as "e4".
export const squares = range(64, (i) => "abcdefgh"[i % 8] + (Math.floor(i / 8) + 1));
export const fileRank = (sq) => [sq.charCodeAt(0) - 97, +sq[1] - 1];
export const square = (f, r) => (f >= 0 && f < 8 && r >= 0 && r < 8 ? "abcdefgh"[f] + (r + 1) : null);
export const sideOf = (p) => (p[0] < "a" ? "white" : "black");
export const other = (side) => (side === "white" ? "black" : "white");
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], LINE = [[1, 0], [-1, 0], [0, 1], [0, -1]], HOP = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const WAYS = { n: HOP, k: [...DIAG, ...LINE], b: DIAG, r: LINE, q: [...DIAG, ...LINE] };
/** Position from the first part of a FEN: fen("8/8/4k3/8/4K3/8/8/8"). */
export const fen = (text) => { const pos = {}; text.split(" ")[0].split("/").forEach((row, i) => { let f = 0; for (const c of row) if (+c) f += +c; else pos[square(f++, 7 - i)] = c; }); return pos; };
export const START = fen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR");
/** Squares the piece on `from` controls: it could capture there. Lines stop at the first piece, that square included. */
export function controls(pos, from) {
  const p = pos[from], t = p[0].toLowerCase(), [f, r] = fileRank(from), out = [];
  if (t === "p") return [-1, 1].map((d) => square(f + d, r + (sideOf(p) === "white" ? 1 : -1))).filter(Boolean);
  for (const [a, b] of WAYS[t]) for (let k = 1; k < 8; k++) { const q = square(f + a * k, r + b * k); if (!q) break; out.push(q); if (pos[q] || t === "n" || t === "k") break; }
  return out;
}
/** Every square a side controls, with how many of its pieces control it: { d5: 2 }. */
export const controlled = (pos, side) => { const n = {}; for (const q in pos) if (sideOf(pos[q]) === side) for (const t of controls(pos, q)) n[t] = (n[t] ?? 0) + 1; return n; };
/** The same while one piece is on its way: `at` is its [column, row] and may lie between squares, which then share. Gives { square: 0 to 1 }, so the color flows along with the piece. */
export function reach(pos, piece, [f, r], side) {
  const F = Math.floor(f + 1e-6), R = Math.floor(r + 1e-6), a = Math.max(0, f - F), b = Math.max(0, r - R), out = {}; let sum = 0;
  for (const [i, j, k] of [[0, 0, (1 - a) * (1 - b)], [1, 0, a * (1 - b)], [0, 1, (1 - a) * b], [1, 1, a * b]]) { const q = square(F + i, R + j); if (k < 1e-4 || !q || pos[q]) continue; sum += k; for (const t in controlled({ ...pos, [q]: piece }, side)) out[t] = (out[t] ?? 0) + k; }
  for (const t in out) out[t] = Math.min(1, out[t] / sum);
  return out;
}
export const play = (pos, from, to, becomes) => { const next = { ...pos, [to]: becomes ?? pos[from] }; delete next[from]; return next; };
export const kingOf = (pos, side) => Object.keys(pos).find((q) => pos[q][0] === (side === "white" ? "K" : "k"));
export const inCheck = (pos, side) => { const k = kingOf(pos, side); return !!k && k in controlled(pos, other(side)); };
/** Legal destinations of the piece on `from`. Castling and en passant are left out. */
export function moves(pos, from) {
  const p = pos[from], me = sideOf(p), foe = (q) => pos[q] && sideOf(pos[q]) !== me; let to;
  if (p[0].toLowerCase() === "p") { const [f, r] = fileRank(from), d = me === "white" ? 1 : -1, a = square(f, r + d), b = square(f, r + 2 * d); to = [...controls(pos, from).filter(foe), ...(a && !pos[a] ? [a, ...(r === (d > 0 ? 1 : 6) && !pos[b] ? [b] : [])] : [])]; }
  else to = controls(pos, from).filter((q) => !pos[q] || foe(q));
  return to.filter((q) => !inCheck(play(pos, from, q), me));
}
export const stuck = (pos, side) => !Object.keys(pos).some((q) => sideOf(pos[q]) === side && moves(pos, q).length);
export const checkmate = (pos, side) => inCheck(pos, side) && stuck(pos, side);
export const stalemate = (pos, side) => !inCheck(pos, side) && stuck(pos, side);

// ---- Places
/** Middle of a square in space. Takes "e4" or [file, rank] with fractions, 0 to 7. */
export const at = (sq, z = 0) => { const [f, r] = typeof sq === "string" ? fileRank(sq) : sq; return [(f - 3.5) * S, (r - 3.5) * S, z]; };
/** A piece on its way: straight from a to b as t goes 0 to 1, rising `lift` in the middle. Knights need about 90 to clear the others. */
export const glide = (a, b, t, lift = 0) => { const A = at(a), B = at(b), u = smooth(t); return [lerp(A[0], B[0], u), lerp(A[1], B[1], u), lift * Math.sin(Math.PI * u)]; };
/** Where captured pieces stand, on the table beside the board: number i, White's on the right, Black's on the left. */
export const beside = (i, side) => { const k = side === "white" ? 1 : -1; return [k * (4 * S + FRAME + 44 + 46 * (i % 2)), k * (-190 + 50 * Math.floor(i / 2) + 25 * (i % 2)), -THICK]; };
/** The space everything stands in. o: { yaw, pitch (30 to 62 reads best), focus: square or [x, y, z] that lands on the page point `at` }. g may be null, to place a handle. */
export function table(g, look, o = {}) {
  const { yaw = 20, pitch = 38, focus = [0, 0, 0], at: page = [0, 0] } = o, G = g ?? { look, px: 1 }, f = typeof focus === "string" ? at(focus) : focus;
  const c = space(G, { yaw, pitch }).p(f), origin = [page[0] - c[0], page[1] - c[1]], w = space(G, { yaw, pitch, at: origin });
  return Object.assign(w, { yaw, pitch, again: () => space(G, { yaw, pitch, at: origin }), night: () => 0 });
}
/** Draw flat on the board with ordinary 2D calls, x to the right and y toward you. */
export const flat = (w, draw, o = {}) => w.decal([0, 0, o.z ?? 0], [1, 0, 0], [0, -1, 0], draw, { layer: -2, ...o });

// ---- The board. o: { from: "a1", to: "h8" (show only a part), names: letters and numbers 0-1,
//   tiles: { e5: 1 } squares set in color, each 0-1 as it grows (or a list of names), color (red), more: [{ tiles, color }] for a second color. A square in both is split in two,
//   lamp: [x, y, radius, strength] a pool of light. Outside it the board and the pieces sink into the dark. Call board before pieces. }
export function board(w, look, o = {}) {
  const { from = "a1", to = "h8", names = 1, lamp } = o, [f0, r0] = fileRank(from), [f1, r1] = fileRank(to), x0 = (f0 - 4) * S, x1 = (f1 - 3) * S, y0 = -(r1 - 3) * S, y1 = -(r0 - 4) * S, W = x1 - x0, H = y1 - y0, F = FRAME;
  const sets = [{ tiles: o.tiles ?? {}, color: o.color ?? look.red }, ...(o.more ?? [])].map((s) => ({ ...s, tiles: Array.isArray(s.tiles) ? Object.fromEntries(s.tiles.map((q) => [q, 1])) : s.tiles }));
  if (lamp) w.night = (x, y) => (lamp[3] ?? 1) * smooth((Math.hypot(x - lamp[0], y - lamp[1]) / lamp[2] - 0.45) / 0.75);
  w.area = [[x0 - F, y0 - F], [x1 + F, y0 - F], [x1 + F, y1 + F], [x0 - F, y1 + F]]; const dark = (x, y) => w.night(clamp(x, x0, x1), clamp(y, -y1, -y0));
  flat(w, (g) => { const lit = 1 - dark(lamp?.[0] ?? 0, -y1); for (const [e, a] of [[-4, 0.5], [6, 0.34]]) g.rect(x0 - F - e + 16, y0 - F - e - 6, W + 2 * (F + e), H + 2 * (F + e), { fill: look.shadow, alpha: a * lit, r: 10 }); }, { z: -THICK, layer: -5 });
  if (lamp) flat(w, (g) => { const [lx, ly, R, k = 1] = lamp; g.rect(x0 - F - 1, y0 - F - 1, W + 2 * F + 2, H + 2 * F + 2, { fill: g.radial([lx, -ly], R * 1.2, range(13, (i) => [i / 12, alpha(look.ground, k * smooth(((i / 12) * 1.2 - 0.45) / 0.75))])) }); }, { layer: -0.9, z: 0.1 });
  // the frame, side by side so that light falls off along it
  const corner = [[x0 - F, -y1 - F], [x1 + F, -y1 - F], [x1 + F, -y0 + F], [x0 - F, -y0 + F]];
  w.paint([0, 0, -THICK], () => { for (let k = 0; k < 4; k++) {
    const a = corner[k], b = corner[(k + 1) % 4], n = unit3([b[1] - a[1], a[0] - b[0], 0]); if (!w.faces(n)) continue;
    const base = w.tone(n, look.rosewood, 0.2), pa = w.p([...a, 0]), pb = w.p([...b, 0]), fill = lamp ? w.g.linear([pa[0], 0], [pb[0], 0], range(17, (i) => [i / 16, mix(base, look.ground, dark(lerp(a[0], b[0], i / 16), lerp(a[1], b[1], i / 16)))])) : base;
    w.g.poly([[...a, -THICK], [...b, -THICK], [...b, 0], [...a, 0]].map(w.p), { fill, stroke: lamp ? undefined : look.edge, width: 1.2 });
  } }, { layer: -3 });
  return flat(w, (g) => {
    const near = S / g.px > 90, [vx0, vy0, vx1, vy1] = g.env?.view ?? [-1e9, -1e9, 1e9, 1e9], off = (x, y) => { const q = [[x, y], [x + S, y], [x, y + S], [x + S, y + S]].map((v) => w.p([v[0], -v[1], 0])); return q.every((v) => v[0] < vx0) || q.every((v) => v[0] > vx1) || q.every((v) => v[1] < vy0) || q.every((v) => v[1] > vy1); };
    g.rect(x0 - F, y0 - F, W + 2 * F, H + 2 * F, { fill: shade(look.rosewood, 0.05), stroke: look.edge, width: 1.2 });
    g.line(range(4 * 9, (i) => { const k = i % 4, u = 3 + hash(i, 3) * (F - 6), s = hash(i, 4), e = Math.min(1, s + 0.12 + hash(i, 5) * 0.3), h = k < 2, L = h ? W : H; const q = (v, j) => (h ? [x0 - F + v * (L + 2 * F), (k ? y1 : y0 - F) + u + j] : [(k === 3 ? x1 : x0 - F) + u + j, y0 - F + v * (L + 2 * F)]); return [q(s, 0), q((s + e) / 2, 0.8), q(e, 0)]; }), { stroke: shade(look.rosewood, -0.4), width: 0.9, alpha: 0.5 });
    g.line([[[x0 - F, y0 - F], [x0, y0]], [[x1 + F, y0 - F], [x1, y0]], [[x0 - F, y1 + F], [x0, y1]], [[x1 + F, y1 + F], [x1, y1]]], { stroke: look.edge, width: 0.9, alpha: 0.7 });
    g.rect(x0 - 3.4, y0 - 3.4, W + 6.8, H + 6.8, { fill: look.brass, stroke: look.edge, width: 0.9 });
    const veins = { fine: [], pale: [], deep: [] }, marks = [];
    for (let r = r0; r <= r1; r++) for (let f = f0; f <= f1; f++) {
      const pale = (f + r) % 2, x = (f - 4) * S, y = -(r - 3) * S, i = f + r * 8, base = shade(pale ? look.oak : look.walnut, 0.1 * hash(i, 7) - 0.05 + 0.05 * (3.5 - f + (3.5 - r) * 0.4) / 3.5), sq = square(f, r);
      if (off(x, y)) continue;
      g.rect(x, y, S, S, { fill: base, stroke: base, width: 0.6 });
      const grain = (n, seed, short) => range(n, (j) => { const u = x + 1 + ((j + 0.1 + 0.8 * hash(i * 31 + j, seed)) / n) * (S - 2), bend = 1.5 + 3 * hash(i, seed + 4), a = short * hash(i * 17 + j, seed + 1), b = 1 - short * hash(i * 13 + j, seed + 2), k = hash(i, 9) * 5; return range(5, (m) => { const v = lerp(a, b, m / 4); return [clamp(u + bend * Math.sin(v * 2.6 + k + j * 0.12), x + 0.5, x + S - 0.5), y + v * S]; }); });
      if (S / g.px > 26) veins.fine.push(...grain(near ? 12 : 5, 11, near ? 0.25 : 0.1)); if (near) { veins.pale.push(...grain(7, 21, 0.7)); veins.deep.push(...grain(5, 31, 0.9)); }
      const on = sets.filter((s) => (s.tiles[sq] ?? 0) > 0.01);
      on.forEach((s, j) => marks.push(() => {
        const h = (S / 2 - 3.2) * Math.min(1, s.tiles[sq]), m = [x + S / 2, y + S / 2], box = [[-h, -h], [h, -h], [h, h], [-h, h]].map((q) => add(m, q)), shape = on.length < 2 ? box : j ? [box[1], box[2], box[3]] : [box[0], box[1], box[3]];
        g.poly(shape, { fill: shade(s.color, pale ? 0.08 : -0.1), stroke: look.edge, width: 1 });
        if (!j) g.line([add(box[3], [1.6, -1.6]), add(box[0], [1.6, 1.6]), add(box[1], [-1.6, 1.6])], { stroke: shade(s.color, 0.45), width: 1, alpha: 0.55 });
      }));
    }
    g.line(veins.fine, { stroke: look.rosewood, width: 0.8, alpha: near ? 0.3 : 0.26 }).line(veins.pale, { stroke: look.boxwood, width: 0.8, alpha: 0.13 }).line(veins.deep, { stroke: look.edge, width: 1.1, alpha: 0.2 });
    for (const m of marks) m();
    g.line([...range(f1 - f0 + 2, (i) => [[x0 + i * S, y0], [x0 + i * S, y1]]), ...range(r1 - r0 + 2, (i) => [[x0, y0 + i * S], [x1, y0 + i * S]])], { stroke: look.edge, width: 0.8, alpha: 0.6 });
    if (names) g.with({ alpha: names }, () => { const t = { fill: look.brass, weight: 500 }; for (let f = f0; f <= f1; f++) g.type("abcdefgh"[f], [(f - 3.5) * S, y1 + F / 2 + 1], 17, t); for (let r = r0; r <= r1; r++) g.type(String(r + 1), [x0 - F / 2 - 1.5, -(r - 3.5) * S + 1], 16, t); });
  });
}

// ---- Shapes of the pieces, as [radius, height] in millimeters. Each list is one turned part. `c` rounds it off.
const c = (...pts) => ({ c: pts }), foot = (R) => [[[R * 0.95, 0], [R, 1], [R, 4.6], [R * 0.95, 5.6]], c([R * 0.86, 5.6], [R * 0.93, 7.4], [R * 0.89, 9.6], [R * 0.77, 10.8])];
const ball = (r, z, a = -1.2, n = 10) => c(...range(n + 1, (i) => { const u = lerp(a, Math.PI / 2, i / n); return [Math.max(0.02, r * Math.cos(u)), z + r * Math.sin(u)]; }));
const collar = (r, z, t = 3.4, inner = r * 0.62) => c([inner, z], [r * 0.94, z + t * 0.32], [r, z + t * 0.52], [r * 0.93, z + t * 0.72], [inner, z + t]);
const SHAPE = {
  p: [...foot(15.4), c([11.2, 10.8], [8.8, 13.4], [6.7, 18], [5.5, 24], [5.2, 28], [5.7, 31]), collar(9.8, 31, 3.4), c([5, 34.2], [5.2, 34.4], [5, 34.6]), ball(8.7, 41.6, -1.05), c([0.02, 49.6], [0.02, 49.8]), c([0.02, 49.8], [0.02, 50])],
  r: [...foot(18.4), c([13.8, 10.8], [11.6, 14], [10, 21], [9.5, 30], [10, 37]), collar(13.8, 37, 3.6), [[11.4, 40.6], [11.7, 45]], c([12.2, 45], [13.6, 47.4], [13.9, 48.6]), [[13.9, 48.6], [13.9, 52.4]]],
  b: [...foot(17.6), c([12.6, 10.8], [9.6, 14.4], [7.2, 22], [6, 32], [5.7, 40], [6.4, 45]), collar(11, 45, 3.6), collar(8.2, 48.8, 2.6), c([4.8, 51], [8, 54.4], [9, 59], [7.7, 64.4], [4.4, 69.4], [2.1, 71.6]), ball(2.9, 74, -1)],
  q: [...foot(20), c([14.6, 10.8], [11, 15], [8.2, 24], [6.6, 38], [6.2, 50], [6.9, 57]), collar(12.6, 57, 3.8), collar(9.4, 61, 2.8), c([5.6, 63.6], [6.6, 68], [9, 74.6], [11.2, 80]), c([9.4, 80.4], [7.6, 83], [4.2, 84.8], [1.9, 85.4]), ball(3.3, 88.2, -1)],
  k: [...foot(20.6), c([15, 10.8], [11.4, 15.2], [8.6, 25], [7, 40], [6.7, 53], [7.4, 60]), collar(13, 60, 3.8), collar(9.8, 64, 2.8), c([6, 66.6], [7, 71], [9.4, 78], [11, 82.4]), c([11.4, 82.4], [11.6, 83.4], [9.2, 85.6], [4.4, 87.4], [2.6, 87.8])],
  n: [...foot(17.8), c([14, 10.8], [13.2, 12.4], [11.6, 13.6])],
};
export const HEIGHT = { p: 50, r: 58, n: 68, b: 77, q: 91, k: 99 };
const cache = {}, shapeOf = (t, n) => (cache[t + n] ??= SHAPE[t].map((s) => (s.c ? through(s.c, n) : s)));
/** Keep only the points of a profile that make a difference at this size. */
const thin = (pts, px) => { const out = [pts[0]]; let bend = 0, len = 0; for (let i = 1; i < pts.length - 1; i++) { const a = sub(pts[i], pts[i - 1]), b = sub(pts[i + 1], pts[i]); len += Math.hypot(...a); bend += Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])); if ((bend > 0.03 && len > 3.2 * px) || (bend > 0.3 && len > 1.3 * px) || bend > 1) { out.push(pts[i]); bend = len = 0; } } out.push(pts.at(-1)); return out; };
const thinned = (t, px) => { const k = Math.round(Math.log2(px) * 3); return (cache[t + "~" + k] ??= shapeOf(t, 8).map((s) => thin(s, 2 ** (k / 3)))); };
const spaced = (pts, n) => range(n, (i) => { const u = (i / (n - 1)) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)); return [lerp(pts[k][0], pts[k + 1][0], u - k), lerp(pts[k][1], pts[k + 1][1], u - k)]; });
/** A pawn turning into a queen, t from 0 to 1. */
const between = (t, px) => shapeOf("p", 8).map((s, i) => { const a = spaced(s, 40), b = spaced(shapeOf("q", 8)[i], 40); return thin(a.map((q, j) => [lerp(q[0], b[j][0], t), lerp(q[1], b[j][1], t)]), px); });
const FINISH = { white: [-0.62, 0.14, 0.4, 26, 0], black: [-0.52, 0.08, 0.62, 30, 0.2], red: [-0.52, 0.06, 0.6, 30, 0.04] }; // darkest, lightest, shine, its sharpness, light on the far edge
/** Lit or shaded wood. Boxwood goes amber in the shade. */
const tints = new Map(), wood = (look, color, warm) => { const key = color + warm; if (tints.size > 600) tints.clear(); let t = tints.get(key); if (!t) tints.set(key, (t = [])); return (v) => { const i = Math.round((clamp(v, -0.9, 0.9) + 0.9) * 90), k = i / 90 - 0.9; return (t[i] ??= warm && k < 0 ? mix(color, look.rosewood, -k) : shade(color, k)); }; };

/** Outline of two stacked rings seen at a slant: angles are in the plane of the ring. */
const hull = (c1, r1, c2, r2, q, n) => { const v = (c2 - c1) / q, k = v ? (r1 - r2) / v : 2; if (Math.abs(k) >= 1) { const [cc, r] = r1 > r2 ? [c1, r1] : [c2, r2]; return range(2 * n, (i) => { const a = (i / (2 * n)) * TAU; return [r * Math.cos(a), cc + r * q * Math.sin(a)]; }); } const b = Math.asin(k); return [...range(n + 1, (i) => { const a = lerp(-Math.PI - b, b, i / n); return [r1 * Math.cos(a), c1 + r1 * q * Math.sin(a)]; }), ...range(n + 1, (i) => { const a = lerp(b, Math.PI - b, i / n); return [r2 * Math.cos(a), c2 + r2 * q * Math.sin(a)]; })]; };

/** A turned object at any angle, shaded from its true surface. base: its foot in space, turn: [["x", 90]...], parts: lists of [radius, height]. */
function lathe(w, look, parts, { base, turn, color, finish, ghost, tint }) {
  const { g, eye, light } = w, A = spun([0, 0, 1], turn), s = dot3(A, eye), q = Math.max(0.03, Math.abs(s)), o = w.p(base), a2 = sub(w.p(add3(base, A)), o), L = Math.hypot(...a2), E2 = L > 1e-3 ? unit(a2) : [0, -1], E1 = [-E2[1], E2[0]];
  let X = L > 1e-3 ? unit3(cross(A, eye)) : unit3(cross(A, Math.abs(A[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])); const px = sub(w.p(add3(base, X)), o); if (px[0] * E1[0] + px[1] * E1[1] < 0) X = X.map((v) => -v);
  const Y = cross(A, X), on = (v) => [dot3(v, X), dot3(v, Y), dot3(v, A)], l = on(light), h = on(unit3(add3(light, eye))), e = on(eye), front = e[1] < 0 ? -1 : 1, put = (u, v) => [o[0] + E1[0] * u + E2[0] * v, o[1] + E1[1] * u + E2[1] * v];
  const [lo, hi, shine, sharp, rim] = finish, tone = (x, y, z) => { const d = x * l[0] + y * l[1] + z * l[2], sp = Math.max(0, x * h[0] + y * h[1] + z * h[2]), f = 1 - Math.abs(x * e[0] + y * e[1] + z * e[2]); return tint(lerp(lo, hi, clamp((d + 0.4) / 1.4)) + shine * sp ** sharp + rim * f * f); };
  const py = sub(w.p(add3(base, Y)), o), pX = sub(w.p(add3(base, X)), o), th = Math.atan2(l[1], l[0]), ct = Math.cos(th), st = Math.sin(th), iso = [py[0] * ct - pX[0] * st, py[1] * ct - pX[1] * st], il = Math.hypot(...iso) || 1, toL = [pX[0] * ct + py[0] * st, pX[1] * ct + py[1] * st], k0 = (toL[0] * iso[0] + toL[1] * iso[1]) / il / il, G = [toL[0] - iso[0] * k0, toL[1] - iso[1] * k0];
  // rings are always cut at the same angles, so neighboring strips share their corners
  const ring = (r, z, a, b, n, slip = 0) => { const d = TAU / n, lo2 = Math.ceil(Math.min(a, b) / d + 0.01), hi2 = Math.floor(Math.max(a, b) / d - 0.01), ts = [Math.min(a, b), ...range(Math.max(0, hi2 - lo2 + 1), (i) => (lo2 + i) * d), Math.max(a, b)]; return (a < b ? ts : ts.reverse()).map((t) => { const k = Math.sin(t); return put(r * Math.cos(t), z * L + r * q * k - slip * k); }); }, up = s >= 0, H = Math.PI / 2;
  for (const pts of up ? parts : [...parts].reverse()) {
    if (!pts.some((v) => v[0] > 0.3)) continue;
    const bands = range(pts.length - 1, (i) => { const a = pts[i], z = pts[i + 1], v = ((z[1] - a[1]) * L) / q; return { a, z, b: Math.asin(clamp(Math.abs(v) > 1e-6 ? (a[0] - z[0]) / v : Math.sign(a[0] - z[0]) * 2, -1, 1)) }; });
    // half the outline, turning around each ring from one tangent to the next, then its mirror image
    const side = pts.flatMap(([r, z], i) => { const a = i ? bands[i - 1].b : -H, b = i < bands.length ? bands[i].b : H, n = b > a ? Math.ceil((b - a) / clamp(1.45 / Math.sqrt(r / g.px + 1), 0.08, 0.5)) : 0; return n ? range(n + 1, (k) => { const t = lerp(a, b, k / n); return [r * Math.cos(t), z * L + r * q * Math.sin(t)]; }) : [[r * Math.cos(b), z * L + r * q * Math.sin(b)]]; }), skin = [...side.map((v) => put(v[0], v[1])), ...side.reverse().map((v) => put(-v[0], v[1]))];
    if (ghost) { ghost.push(skin); continue; }
    const wide = Math.max(...pts.map((v) => v[0])), cuts = clamp(Math.round(8 + (wide / g.px) * 0.24), 10, 38), m0 = put(0, 0), under = g.linear([m0[0] - E1[0] * wide, m0[1] - E1[1] * wide], [m0[0] + E1[0] * wide, m0[1] + E1[1] * wide], range(7, (i) => { const x = -Math.cos((i / 6) * Math.PI); return [(1 + x) / 2, tone(x, front * Math.sqrt(1 - x * x), 0)]; }));
    g.poly(skin, { stroke: look.edge, width: 2.1 }).poly(skin, { fill: under });
    for (const { a, z, b } of up ? bands : bands.reverse()) {
      if (up ? b < -1.55 : b > 1.55) continue;
      const dr = z[0] - a[0], dz = z[1] - a[1], m = Math.hypot(dr, dz) || 1, C = dz / m, N = -dr / m, r = Math.max(a[0], z[0]), R = r / g.px, cc = put(0, (r === a[0] ? a[1] : z[1]) * L), n = cuts;
      let fill;
      if (R < 2.2) fill = tone(C * -0.3, C * front * 0.95, N);
      else if (Math.abs(dz) * L >= Math.abs(dr) * q) { const K = R > 45 ? 9 : R > 14 ? 7 : 5; fill = g.linear([cc[0] - E1[0] * r, cc[1] - E1[1] * r], [cc[0] + E1[0] * r, cc[1] + E1[1] * r], range(K + 1, (i) => { const x = -Math.cos((i / K) * Math.PI); return [(1 + x) / 2, tone(C * x, C * front * Math.sqrt(1 - x * x), N)]; })); }
      else fill = g.linear([cc[0] - G[0] * r, cc[1] - G[1] * r], [cc[0] + G[0] * r, cc[1] + G[1] * r], range(6, (i) => { const x = i / 2.5 - 1; return [i / 5, tone(C * x * ct, C * x * st, N)]; }));
      const t0 = (up ? -Math.PI - b : b) - 0.05, t1 = (up ? b : Math.PI - b) + 0.05, slip = 0.9 * g.px; // the next strip laps over this one, so no seam shows
      g.poly([...ring(a[0], a[1], t0, t1, n, up ? 0 : slip), ...ring(z[0], z[1], t1, t0, n, up ? slip : 0)], { fill });
    }
    const end = up ? pts.at(-1) : pts[0]; if (end[0] > 0.6) g.poly(ring(end[0], end[1], 0, TAU, cuts), { fill: tone(0, 0, up ? 1 : -1) });
  }
}

// The knight's head and neck: cross sections from the base up to the nose, as [front x, front z, back x, back z, half thickness].
const HORSE = [[12.4, 11, -12.6, 11, 11.4], [11.4, 15, -13, 16, 9.6], [9, 20, -14.2, 23, 8], [6.8, 26, -14.6, 31, 7], [5.6, 32, -13.4, 40, 6.6], [5.2, 37, -10.6, 48.4, 6.5], [6, 41, -6, 55.6, 6.6], [8, 43, -0.4, 60, 6.7], [11, 43.4, 6, 60, 6.2], [14.4, 42.2, 11.4, 56, 5.2], [17.6, 40.2, 16.2, 51, 4.5], [20, 38.4, 20.4, 47, 4.2], [21.4, 38, 22.8, 44, 3.5], [21.9, 39.4, 22.7, 42, 1.4]];
const RIB = through(HORSE, 8), skin = (u, a) => { const i = clamp(u * 8, 0, RIB.length - 1.001), k = Math.floor(i), v = RIB[k].map((x, j) => lerp(x, RIB[k + 1][j], i - k)), co = Math.cos(a), si = Math.sin(a), mane = u > 0.5 && u < 7 ? 1.9 * Math.max(0, -co) ** 8 * (0.35 + Math.abs(Math.sin(u * 3.3))) : 0, m = [(v[0] - v[2]) / 2, (v[1] - v[3]) / 2], M = Math.hypot(...m); return [(v[0] + v[2]) / 2 + m[0] * co * (1 + mane / M), v[4] * Math.sign(si) * Math.abs(si) ** 0.8, (v[1] + v[3]) / 2 + m[1] * co * (1 + mane / M)]; };
const outward = (u, a) => { u = Math.min(u, HORSE.length - 1.1); const p = skin(u, a), q = unit3(cross(add3(skin(u + 0.08, a), p, -1), add3(skin(u, a + 0.08), p, -1))), mid = add3(skin(u, 0), skin(u, Math.PI)).map((v) => v / 2); return dot3(q, add3(p, mid, -1)) < 0 ? q.map((v) => -v) : q; };
const mesh = (u0, u1, n, K) => (cache[`mesh${u0}/${n}/${K}`] ??= (() => { const N = Math.round((u1 - u0) * n); return { N, K, grid: range(N + 1, (i) => range(K, (k) => skin(u0 + i / n, (k / K) * TAU))), face: range(N, (i) => range(K, (k) => outward(u0 + (i + 0.5) / n, ((k + 0.5) / K) * TAU))), side: range(N, (i) => range(K, (k) => outward(u0 + (i + 0.5) / n, (k / K) * TAU))) }; })());
const spots = (pts) => pts.map(([u, a]) => ({ p: skin(u, a), m: outward(u, a) }));
const CARVE = [1, -1].flatMap((s) => [...range(9, (i) => ({ mane: 1, thick: 0.8, alpha: 0.85, pts: spots(range(8, (k) => [0.9 + i * 0.68 - 0.055 * k, s * (Math.PI - 0.1 - 0.115 * k)])) })), { thick: 0.6, alpha: 0.55, pts: spots(range(9, (k) => [7.4 + 1.5 * Math.sin((k / 8) * 2.4), s * (0.5 + 1.15 * (k / 8))])) }, { thick: 0.8, pts: spots(range(6, (k) => [10.6 + k * 0.36, s * (0.86 - k * 0.03)])) }]);
const EYES = [1, -1].flatMap((s) => [[8.7, 2.05, 1.5], [11.5, 1.9, 0.9]].map(([u, a, r]) => ({ ...spots([[u, s * a]])[0], r })));
function horse(w, look, { base, turn, color, finish, ghost, fine, tint }) {
  const { g, eye, light } = w, [n, K] = fine > 7 ? [4, 20] : fine > 4 ? [3, 16] : fine > 1.5 ? [2, 18] : [2, 12], soft = fine > 4, [lo, hi, shine, sharp, rim] = finish, half = unit3(add3(light, eye)), [I, J, Q] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => spun(v, turn));
  const way = (v) => [I[0] * v[0] + J[0] * v[1] + Q[0] * v[2], I[1] * v[0] + J[1] * v[1] + Q[1] * v[2], I[2] * v[0] + J[2] * v[1] + Q[2] * v[2]], out = (v) => add3(way(v), base);
  const tone = (m) => { const f = 1 - Math.abs(dot3(m, eye)); return tint(lerp(lo, hi, clamp((dot3(m, light) + 0.4) / 1.4)) + shine * Math.max(0, dot3(m, half)) ** sharp + rim * f * f); };
  const part = (u0, u1) => { const M = mesh(u0, u1, n, K), grid = M.grid.map((row) => row.map((v) => { const q = out(v); return { p: w.p(q), d: w.depth(q) }; })), quads = [], rimmed = (quads.rim = []), show = M.face.map((row) => row.map((f) => dot3(way(f), eye) > -0.02)); M.face.forEach((row, i) => row.forEach((f, k) => { const m = way(f); if (!show[i][k]) return; const j = (k + 1) % K, q = [grid[i][k], grid[i][j], grid[i + 1][j], grid[i + 1][k]]; for (const [a, b, there] of [[0, 1, i > 0 && show[i - 1][k]], [1, 2, show[i][j]], [3, 2, i < M.N - 1 && show[i + 1][k]], [0, 3, show[i][(k + K - 1) % K]]]) if (!there) rimmed.push([q[a].p, q[b].p]); quads.push({ d: q[0].d + q[2].d, p: q.map((v) => v.p), m, ...(soft && { s: [way(M.side[i][k]), way(M.side[i][j])] }) }); })); if (u1 > 12 && dot3(I, eye) > 0) quads.push({ d: -1e9, p: grid[M.N].map((v) => v.p), m: I }); return quads.sort((a, b) => b.d - a.d); };
  const draw = (quads) => { if (ghost) return ghost.push(...quads.map((q) => q.p)); g.line(quads.rim, { stroke: look.edge, width: 2.4 }).poly(quads.map((q) => q.p), { fill: tint(-0.2) }); for (const { p, m, s } of quads) { const x = (p[0][0] + p[2][0]) / 2, y = (p[0][1] + p[2][1]) / 2, e = 0.75 * g.px; g.poly(p.length > 4 ? p : p.map((v) => { const a = v[0] - x, b = v[1] - y, k = 1 + e / (Math.hypot(a, b) || 1); return [x + a * k, y + b * k]; }), { fill: s ? g.linear([(p[0][0] + p[3][0]) / 2, (p[0][1] + p[3][1]) / 2], [(p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2], [[0, tone(s[0])], [1, tone(s[1])]]) : tone(m) }); } };
  const neck = part(0, 7), head = part(6, HORSE.length - 1), dark = tint(-0.72), ears = () => { for (const y of [3.4, -3.4]) lathe(w, look, [[[2.7, 0], [3, 2.6], [2.2, 6], [0.1, 9.6]]], { base: out([1.4, y, 57.4]), turn: [["x", -y * 3], ["y", -8], ...turn], color, finish, ghost, tint }); };
  if (dot3(I, eye) > 0) { draw(neck); ears(); draw(head); } else { ears(); draw(head); draw(neck); } // a head that comes toward you goes over the neck
  if (ghost || fine < 1.4) return;
  for (const c of CARVE) { if (c.mane && fine < 2) continue; let run = []; for (const v of [...c.pts, null]) if (v && dot3(way(v.m), eye) > 0.05) run.push(w.p(out(v.p))); else { if (run.length > 1) g.line(run, { stroke: dark, thick: c.thick, alpha: c.alpha }); run = []; } }
  for (const v of EYES) if (dot3(way(v.m), eye) > 0.15) { const q = w.p(out(v.p)); g.circle(q, v.r, { fill: dark }); if (v.r > 1) g.circle([q[0] - 0.45, q[1] - 0.5], 0.4, { fill: look.ink }); }
}

// ---- One piece, without a shadow: use pieces() for anything standing on a board, even a single piece. p: "p r n b q k" in small letters for Black and capitals for White, with * to paint it red. o:
//   at: "e4" or a point in space, turn: degrees (a knight looks along it, 180 is toward the a-file), queen: 0-1 a pawn growing into a queen,
//   tip: degrees it has fallen over (96 lies flat) toward: the way it falls (degrees, 270 is toward you), ghost: 0-1 a flat see-through piece, color, night: 0-1 sunk in the dark }
export function piece(w, look, p, o = {}) {
  const t = p[0].toLowerCase(), side = p.includes("*") ? "red" : sideOf(p), foot0 = typeof o.at === "string" || o.at.length < 3 ? at(o.at) : o.at, grow = t === "p" ? clamp(o.queen ?? 0) : 0;
  const R = SHAPE[t][0][1][0], tip = o.tip ?? 0, way = rad(o.toward ?? 270), cs = Math.cos(rad(tip)), sn = Math.sin(rad(tip)), spin = o.turn ?? (t === "n" ? (sideOf(p) === "black" ? 203 : 188) : t === "b" ? 26 : 0);
  const base = tip ? [foot0[0] + R * (1 - cs) * Math.cos(way), foot0[1] + R * (1 - cs) * Math.sin(way), foot0[2] + R * sn] : foot0, turn = [["z", spin - (tip ? (o.toward ?? 270) + 90 : 0)], ...(tip ? [["x", tip], ["z", (o.toward ?? 270) + 90]] : [])];
  const deep = clamp(o.night ?? w.night(foot0[0], foot0[1])), dusk = Math.round(deep * 32) / 32, veil = 1 - phase(deep, 0.88, 0.985); if (veil < 0.005) return w; /* Safari on an iPhone paints a gradient at almost no strength as solid white */ // it melts into the dark before it is left out
  const view = w.g.env?.view, m = 120; if (view && t && !o.keep) { const a = w.p(foot0), b = w.p([foot0[0], foot0[1], foot0[2] + 100]); if (Math.max(a[0], b[0]) < view[0] - (tip ? m : 24) || Math.min(a[0], b[0]) > view[2] + (tip ? m : 24) || a[1] < view[1] - (tip ? m : 24) || b[1] > view[3] + (tip ? m : 24)) return w; }
  const color = mix(o.color ?? look[{ white: "boxwood", black: "ebony", red: "red" }[side]], look.ground, dusk), f0 = FINISH[side], finish = [f0[0] * (1 - 0.6 * dusk), f0[1], f0[2] * (1 - dusk), f0[3], f0[4]], ghost = o.ghost != null ? [] : null; // a ghost gathers its outlines and is filled once, so nothing overlaps
  return w.paint(foot0, (g = w.g) => {
    if (veil < 1) { g.ctx.save(); g.ctx.globalAlpha *= veil; }
    const fine = (1.5 / g.px) * (1 - 0.6 * dusk), tint = wood(look, color, side === "white"), q = { base, turn, color, finish, ghost, fine, tint }, up = (z, x = 0, y = 0) => add3(base, spun([x, y, z], turn));
    // small cut blocks: battlements and the cross. loop: corners in the piece's own space, along: how far it is pushed
    const [lo, hi, shine, sharp] = finish, half = unit3(add3(w.light, w.eye)), lit = (m) => tint(clamp(lerp(lo, hi, clamp((dot3(m, w.light) + 0.4) / 1.4)) + 0.6 * shine * Math.max(0, dot3(m, half)) ** sharp, -0.85, 0.9));
    const block = (loop, along) => {
      const A = loop.map((v) => add3(base, spun(v, turn))), push = spun(along, turn), B = A.map((v) => add3(v, push)), mid = add3(A.reduce((s, v) => add3(s, v, 1 / A.length), [0, 0, 0]), push, 0.5), faces = [A, B, ...A.map((v, i) => { const j = (i + 1) % A.length; return [v, A[j], B[j], B[i]]; })].map((f, i) => { let m = unit3(cross(add3(f[1], f[0], -1), add3(f[2], f[1], -1))); if (i < 2) m = unit3(i ? push : push.map((x) => -x)); else if (dot3(m, add3(f[0], mid, -1)) + dot3(m, add3(f[1], mid, -1)) < 0 && loop.length < 11) m = m.map((x) => -x); return { p: f.map(w.p), m, d: w.depth(f[0]) + w.depth(f[2]) }; });
      if (loop.length > 10) { let area = 0; loop.forEach((v, i) => { const n2 = loop[(i + 1) % loop.length]; area += v[0] * n2[2] - n2[0] * v[2]; }); if (area > 0) faces.slice(2).forEach((f) => (f.m = f.m.map((x) => -x))); }
      const vis = faces.filter((f) => dot3(f.m, w.eye) > 0.001).sort((a, b) => b.d - a.d); if (ghost) return ghost.push(...vis.map((f) => f.p));
      g.poly(vis.map((f) => f.p), { fill: look.edge, stroke: look.edge, width: fine < 1 ? 1.2 : 2 }); for (const f of vis) { const k = lit(f.m); g.poly(f.p, { fill: k, stroke: k, width: 0.4 }); }
      if (fine > 1.5) for (const f of vis) if (f.p.length > 4) g.poly(f.p, { stroke: look.edge, width: 0.8, alpha: 0.8 });
    };
    const J = fine > 2 ? 4 : 2, merlons = () => range(6, (i) => { const a = ((i + 0.5) / 6) * TAU; return { a, d: w.depth(up(0, 10 * Math.cos(a), 10 * Math.sin(a))) }; }).sort((a, b) => b.d - a.d).forEach(({ a }) => block([...range(J + 1, (j) => polar(13.9, a + lerp(-0.345, 0.345, j / J))), ...range(J + 1, (j) => polar(9.6, a + lerp(0.345, -0.345, j / J)))].map((v) => [...v, 52.4]), [0, 0, 5.6]));
    const parts = grow ? between(grow, g.px) : thinned(t, g.px * (1 + 2 * dusk));
    if (t === "q" || grow) {
      // a queen wears nine beads around her crown
      const k = grow ? smooth((grow - 0.6) / 0.4) : 1, top = parts[5].at(-1), beads = (far) => { if (k < 0.02) return; const v = w.again(); for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * TAU, d = spun([Math.cos(a), Math.sin(a), 0], turn); if ((dot3(d, w.eye) < 0) !== far) continue; ghost ? ghost.push(range(12, (j) => add(w.p(up(top[1] + 1.2, (top[0] - 0.9) * Math.cos(a), (top[0] - 0.9) * Math.sin(a))), polar(2.3 * k, (j / 12) * TAU)))) : v.sphere({ at: up(top[1] + 1.2, (top[0] - 0.9) * Math.cos(a), (top[0] - 0.9) * Math.sin(a)), r: 2.3 * k, color, width: fine < 1 ? 0.5 : 0.9, gloss: finish[2] * 0.8 }); } v.done(); };
      lathe(w, look, parts.slice(0, 6), q); beads(true); lathe(w, look, parts.slice(6), q); beads(false);
    } else lathe(w, look, parts, q);
    if (t === "r") { if (!ghost) g.poly(range(30, (i) => w.p(up(52.5, ...polar(9.6, (i / 30) * TAU)))), { fill: tint(-0.6), stroke: look.edge, width: 0.7 }); merlons(); }
    if (t === "k") block([[-2.4, 0], [-1.3, 4.6], [-5.4, 3.6], [-5.4, 9], [-1.3, 8], [-2.7, 12.4], [2.7, 12.4], [1.3, 8], [5.4, 9], [5.4, 3.6], [1.3, 4.6], [2.4, 0]].map(([x, z]) => [x, -1.6, 87.2 + z]), [0, 3.2, 0]);
    if (t === "n") horse(w, look, q);
    if (t === "b" && !ghost && fine > 0.8) { const pts = range(25, (i) => { const a = lerp(-1.75, 1.75, i / 24) - 1.05; let z = 62; for (let k = 0; k < 8; k++) { const u = clamp((z - 51) / 20.6), r = 9 * Math.sin(Math.PI * (0.18 + 0.82 * u) ** 0.92) ** 0.8; z = 57.5 + 0.95 * r * Math.cos(a + 1.05); } const s = parts[4], j = Math.max(1, s.findIndex((v) => v[1] >= z)), r = lerp(s[j - 1][0], s[j][0], clamp((z - s[j - 1][1]) / (s[j][1] - s[j - 1][1] || 1))); return { p: w.p(up(z, r * Math.cos(a), r * Math.sin(a))), see: dot3(spun([Math.cos(a), Math.sin(a), 0.25], turn), w.eye) > 0.08 }; }).filter((v) => v.see).map((v) => v.p); if (pts.length > 2) g.line(pts.slice(1, -1).map((v) => [v[0], v[1] + 0.8]), { stroke: tint(0.4), thick: 1, alpha: 0.7, cap: "butt" }).line(pts, { stroke: tint(-0.85), thick: 1.7 }); }
    if (ghost) g.poly(ghost.map((v) => (v.reduce((n, a, i) => { const b = v[(i + 1) % v.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0) < 0 ? [...v].reverse() : v)), { fill: color, alpha: o.ghost });
    if (veil < 1) g.ctx.restore();
  });
}
// what each piece blocks of the light: circles from foot to tip
const BULK = { p: [[15.4, 3], [6, 18], [9.6, 33], [8.4, 42], [3, 48]], r: [[18.4, 3], [10, 22], [13.8, 40], [13.9, 57]], b: [[17.6, 3], [7.2, 22], [10.6, 47], [8.8, 60], [2.6, 75]], q: [[20, 3], [8.2, 24], [12, 59], [7, 67], [11.4, 81], [3, 90]], k: [[20.6, 3], [8.6, 25], [12.4, 62], [7.4, 70], [11, 83], [4.6, 97]], n: [[17.8, 3], [12, 16], [11, 38], [10.5, 52], [4, 66]] };
/** All the pieces with their shadows. list: a position, or [{ p: "n*", at, ...options of piece }]. */
export function pieces(w, look, list, o = {}) {
  const all = (Array.isArray(list) ? list : Object.entries(list).map(([q, p]) => ({ p, at: q, ...(o[q] ?? {}) }))).map((e) => ({ ...e, at: typeof e.at === "string" || e.at.length < 3 ? at(e.at, e.z ?? 0) : e.at }));
  const close = S / w.g.px > 90, k = [-w.light[0] / w.light[2], -w.light[1] / w.light[2]], cast = (e, plane, soft) => {
    const tip = e.tip ?? 0, A = tip ? spun([0, 0, 1], [["x", tip], ["z", (e.toward ?? 270) + 90]]) : [0, 0, 1], tall = e.queen ? lerp(1, 1.8, e.queen) : 1, lift = e.at[2] - plane + (tip ? 14 * Math.sin(rad(tip)) : 0);
    const spots = BULK[e.p[0].toLowerCase()].map(([r, z]) => { const h = lift + A[2] * z * tall; return [e.at[0] + A[0] * z + k[0] * h, -(e.at[1] + A[1] * z + k[1] * h), r + soft * (1 + h * 0.022)]; });
    return range(spots.length - 1, (i) => { const [a, b, r1] = spots[i], [d, f, r2] = spots[i + 1], L = Math.hypot(d - a, f - b), v = L > 1e-3 ? [(d - a) / L, (f - b) / L] : [0, 1], u = [v[1], -v[0]]; return hull(0, r1, Math.max(L, 1e-3), r2, 1, close ? 8 : 5).map(([x, y]) => [a + u[0] * x + v[0] * y, b + u[1] * x + v[1] * y]); });
  };
  const v = w.g.env?.view, seen = (e) => { if (!v) return true; const p = w.p(e.at), m = 130; return p[0] > v[0] - m && p[0] < v[2] + m && p[1] > v[1] - m && p[1] < v[3] + m; };
  for (const [plane, set] of [[0, all.filter((e) => e.at[2] > -1)], [-THICK, all.filter((e) => e.at[2] <= -1)]]) { const solid = set.filter((e) => e.ghost == null && seen(e) && (!plane || w.night(e.at[0], e.at[1]) < 0.5)); if (solid.length) flat(w, (g) => { const clip = plane ? null : w.area; g.with(clip ? { clip } : {}, () => { for (const [soft, a] of close ? [[1.5, 0.2], [0.9, 0.24], [0.3, 0.28], [-0.3, 0.3]] : [[1.8, 0.3], [0.2, 0.5]]) g.poly(solid.flatMap((e) => cast(e, plane, soft)), { fill: plane ? look.shadow : mix(look.rosewood, look.walnut, 0.25), alpha: a, blend: "multiply" }); }); }, { z: plane, layer: plane ? -4 : -1 }); }
  for (const e of all) piece(w, look, e.p, e);
  return w;
}

// ---- Marks on the board
/** A painted arrow lying on the board through a list of squares. o: { t: 0-1 how much is drawn, color, wide, start and end: gaps in millimeters } */
export function trail(w, look, list, o = {}) {
  const { t = 1, color = look.ink, wide = 9, start = 20, end = 6 } = o; if (t <= 0.01) return w;
  let pts = list.map((q) => { const v = typeof q === "string" || q.length < 3 ? at(q) : q; return [v[0], -v[1]]; }); const a = unit(sub(pts[1], pts[0])), z = unit(sub(pts.at(-1), pts.at(-2))); pts = [add(pts[0], a, start), ...pts.slice(1, -1), add(pts.at(-1), z, -end)];
  let left = pts.reduce((s, p, i) => (i ? s + Math.hypot(...sub(p, pts[i - 1])) : 0), 0) * smooth(t); const run = [pts[0]]; let d = a; for (let i = 1; i < pts.length && left > 0; i++) { const e = sub(pts[i], pts[i - 1]), L = Math.hypot(...e), k = Math.min(1, left / L); d = unit(e); run.push(add(pts[i - 1], d, L * k)); left -= L; }
  return flat(w, (g) => { const tip = run.at(-1), H = wide * 2.1, neck = add(tip, d, -H), n = [-d[1], d[0]], body = [...run.slice(0, -1), Math.hypot(...sub(tip, run.at(-2))) > H ? neck : run.at(-2)], head = [tip, add(neck, n, wide * 1.35), add(neck, n, -wide * 1.35)];
    g.line(body, { stroke: look.edge, thick: wide + 2.4 * g.px, cap: "butt", join: "miter" }).poly(head, { fill: look.edge, stroke: look.edge, width: 2.4 }).line(body, { stroke: color, thick: wide, cap: "butt", join: "miter" }).poly(head, { fill: color }).line([add(body.at(-1), d, -1), add(body.at(-1), d, 2)], { stroke: color, thick: wide, cap: "butt" }); }, { layer: -0.5, z: 0.4 });
}
/** A strip of inlay around a block of squares, such as rim(w, look, "e4", "h8"). o: { color, wide, alpha } */
export function rim(w, look, a, b = a, o = {}) {
  const [f, r] = fileRank(a), [h, k] = fileRank(b), x0 = (Math.min(f, h) - 4) * S, x1 = (Math.max(f, h) - 3) * S, y0 = -(Math.max(r, k) - 3) * S, y1 = -(Math.min(r, k) - 4) * S, box = (m) => [[x0 + m, y0 + m], [x1 - m, y0 + m], [x1 - m, y1 - m], [x0 + m, y1 - m]], q = o.wide ?? 5;
  return flat(w, (g) => g.poly([box(-q / 2), box(q / 2)], { fill: o.color ?? look.brass, stroke: look.edge, width: 1, rule: "evenodd", alpha: o.alpha }), { layer: -1.5, z: 0.3 });
}
/** A brass stud set in the middle of a square: the piece may go there. o: { color, r } */
export const stud = (w, look, sq, o = {}) => w.cylinder({ at: at(sq), r: o.r ?? 8, h: 2.6, color: o.color ?? look.brass, gloss: 0.5, rim: 0.2, n: 36, depth: w.depth(at(sq)) + 1, alpha: o.alpha });
/** A chess clock. o: { at: middle of its foot, turn: degrees, move: "white" or "black" (whose move it is: that button is up and that dial is lit), white, black: minutes gone, 0 to 60 } */
export function clock(w, look, o = {}) {
  const { at: p = [0, -340, -THICK], turn = 0, move = "white", white = 20, black = 34 } = o, T = [["z", turn]], q = (v) => add3(p, spun(v, T)), layer = o.layer ?? 0, k = w.depth(p);
  w.paint(p, () => { const q0 = w.p([p[0] + 14, p[1] + 12, p[2]]); w.g.shadow(q0, 98, 50, 0.7); }, { layer: -4 });
  w.box({ at: q([0, 0, 0]), size: [142, 44, 8], turn: T, color: shade(look.rosewood, -0.1), layer, depth: k + 3 }).box({ at: q([0, 0, 8]), size: [132, 36, 64], turn: T, color: look.rosewood, gloss: 0.2, layer, depth: k + 2 });
  for (const [x, who, min] of [[-32, "white", white], [32, "black", black]]) {
    const on = move === who;
    w.cylinder({ at: q([x, 0, 72]), r: 7, h: on ? 11 : 4, color: look.brass, gloss: 0.5, rim: 0.2, layer, depth: k + 1 });
    if (w.faces(spun([0, -1, 0], T))) w.decal(q([x, -18.2, 39]), spun([1, 0, 0], T), [0, 0, -1], (g) => {
      const hand = (a, r, wide) => g.line([polar(-4, a), polar(r, a)], { stroke: look.edge, thick: wide });
      g.circle([0, 0], 27, { fill: look.brass, stroke: look.edge, width: 1 }).circle([0, 0], 24, { fill: on ? look.ink : mix(look.ink, look.rosewood, 0.35), stroke: look.edge, width: 0.9 });
      g.line(range(12, (i) => [polar(22, (i / 12) * TAU), polar(i % 3 ? 19.5 : 17.5, (i / 12) * TAU)]), { stroke: look.edge, thick: 1.1, cap: "butt" }).poly([[-1.2, -21.5], [6, -19], [-0.4, -16.6]], { fill: look.red });
      hand((min / 60) * TAU - Math.PI / 2, 19, 1.7); hand(((1 + min / 60) / 12) * TAU - Math.PI / 2, 12, 2.5); g.circle([0, 0], 2.2, { fill: look.brass, stroke: look.edge, width: 0.8 });
    }, { layer, nudge: -900 });
  }
  return w;
}
