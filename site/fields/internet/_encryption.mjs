// What the encryption page is built from: letters laid in tiles that are coral on one side and cream on the other,
// a brass shutter with a door for every tile, and the cipher that says which doors a key opens. The cipher is the real ChaCha20 (RFC 8439).
import { add3, turned } from "../../engine/solid.mjs";
import { hash, lerp, polar, rad, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { CARD, card, facing, key, shadows } from "./parts.mjs";

export const C = 15, R = 19, PITCH = 5.6, TILES = C * R, FIELD = [C * PITCH, R * PITCH];
const ART = {
  h: ["", "", ".#####", "...###", "...###", "...###", "...###", "...###.####", "...####.####", "...###...###", "...###...###", "...###...###", "...###...###", "...###...###", "...###...###", "...###...###", "..#####.#####"],
  e: ["", "", "", "", "", "", "", ".....#####", "...####.####", "..###.....###", "..###.....###", "..###########", "..###", "..###", "..####.....##", "...##########", ".....######"],
  l: ["", "", "....#####", "......###", "......###", "......###", "......###", "......###", "......###", "......###", "......###", "......###", "......###", "......###", "......###", "......###", "....#######"],
  o: ["", "", "", "", "", "", "", ".....#####", "...####.####", "..###.....###", "..###.....###", "..###.....###", "..###.....###", "..###.....###", "..###.....###", "...####.####", ".....#####"],
};
/** A letter as tiles: 1 where the cream side shows. */
export const LETTER = Object.fromEntries(Object.entries(ART).map(([k, rows]) => [k, Uint8Array.from({ length: TILES }, (_, i) => (rows[(i / C) | 0]?.[i % C] === "#" ? 1 : 0))]));

// ---- Which doors open
const rot = (v, n) => (v << n) | (v >>> (32 - n));
/** One block of ChaCha20: 512 bits that look like coin tosses, and always the same ones for the same key and number. */
function chacha(bytes, n) {
  const s = new Uint32Array(16); s.set([0x61707865, 0x3320646e, 0x79622d32, 0x6b206574]); bytes.forEach((b, i) => { s[4 + (i >> 2)] |= b << (8 * (i & 3)); }); s[12] = 1; s[13] = n;
  const x = s.slice(), q = (a, b, c, d) => { x[a] += x[b]; x[d] = rot(x[d] ^ x[a], 16); x[c] += x[d]; x[b] = rot(x[b] ^ x[c], 12); x[a] += x[b]; x[d] = rot(x[d] ^ x[a], 8); x[c] += x[d]; x[b] = rot(x[b] ^ x[c], 7); };
  for (let i = 0; i < 10; i++) { q(0, 4, 8, 12); q(1, 5, 9, 13); q(2, 6, 10, 14); q(3, 7, 11, 15); q(0, 5, 10, 15); q(1, 6, 11, 12); q(2, 7, 8, 13); q(3, 4, 9, 14); }
  return x.map((v, i) => v + s[i]);
}
const made = new Map();
/** The doors a key opens for card number n: a 1 for every open door. */
export function doors(word, n) {
  const name = word + n; if (!made.has(name)) { const b = chacha([...word].map((c) => c.charCodeAt(0)), n); made.set(name, Uint8Array.from({ length: TILES }, (_, i) => (b[i >> 5] >>> (i & 31)) & 1)); }
  return made.get(name);
}
/** A wave over the tiles: how far tile i has got when the whole move has got to t. It starts at the side where the key goes in. */
export const wave = (t, i, side = 0) => { if (t <= 0) return 0; if (t >= 1) return 1; const c = (i % C) / (C - 1), r = ((i / C) | 0) / (R - 1), late = side ? 1 - c : r; return smooth((t * 1.75 - 0.6 * late - 0.15 * hash(i, 7)) / 1); };

// ---- A flat place to build on
const round = (W, H, r, n = 8) => { const x = W / 2, y = H / 2; return [[x - r, y - r, 0], [r - x, y - r, 90], [r - x, r - y, 180], [x - r, r - y, 270]].flatMap(([a, b, d]) => range(n + 1, (i) => polar(r, rad(d + (90 * i) / n), [a, b]))); };
const box = (x, y, a, b = a) => [[x, y], [x + a, y], [x + a, y + b], [x, y + b]];
/** plane(w, at, tilt): p(u, v, n) is a point u to the right, v up and n toward the reader. draw(u, v, n, layer, (g) => ...) draws flat on it, y down. lean is where a point one unit nearer lands, right and down. */
export function plane(w, at, tilt = []) {
  const T = facing(w, tilt), U = turned([1, 0, 0], T), V = turned([0, 1, 0], T), N = turned([0, 0, 1], T), D = V.map((x) => -x);
  const p = (u, v, n = 0) => at.map((a, i) => a + U[i] * u + V[i] * v + N[i] * n), o = w.p(at), [a, b, c] = [U, D, N].map((d) => { const q = w.p(add3(at, d)); return [q[0] - o[0], q[1] - o[1]]; }), det = a[0] * b[1] - a[1] * b[0];
  return { w, at, tilt, T, U, V, N, p, lean: [(c[0] * b[1] - c[1] * b[0]) / det, (a[0] * c[1] - a[1] * c[0]) / det], draw: (u, v, n, layer, fn) => w.decal(p(u, v, n), U, D, fn, { layer }) };
}

// ---- The tiles
/** The writing on a card. bits: the letter. turns: how many times each tile has been turned over, a Float32Array; a fraction is a tile on its way. */
export function mosaic(g, look, { bits, turns, coat = look.coral, seed = 0 }) {
  const [W, H] = FIELD, a = PITCH - 0.62, sets = range(6, () => []), moving = [], fine = PITCH / g.px > 7;
  g.poly(round(W + 2.2, H + 2.2, 1.6), { fill: shade(coat, -0.62) });
  for (let i = 0; i < TILES; i++) {
    const x = (i % C) * PITCH - W / 2 + 0.31, y = ((i / C) | 0) * PITCH - H / 2 + 0.31, t = turns ? turns[i] : 0, whole = Math.round(t);
    if (Math.abs(t - whole) < 0.004) sets[((bits[i] + whole) & 1) * 3 + ((hash(i, seed) * 3) | 0)].push([x, y]); else moving.push([i, x, y, t]);
  }
  sets.forEach((list, k) => {
    if (!list.length) return; const base = k < 3 ? coat : look.paper, tone = shade(base, [-0.05, 0.03, 0.1][k % 3]);
    g.poly(list.map(([x, y]) => box(x, y, a)), { fill: tone });
    if (fine) g.line(list.map(([x, y]) => [[x + 0.22, y + a - 0.3], [x + 0.22, y + 0.22], [x + a - 0.3, y + 0.22]]), { stroke: shade(tone, 0.42), thick: 0.34, alpha: 0.75 }).line(list.map(([x, y]) => [[x + 0.3, y + a - 0.2], [x + a - 0.2, y + a - 0.2], [x + a - 0.2, y + 0.3]]), { stroke: shade(tone, -0.36), thick: 0.34, alpha: 0.6 });
  });
  for (const [i, x, y, t] of moving) {
    const n = Math.floor(t), f = (t - n) * Math.PI, c = Math.cos(f), si = Math.sin(f), cream = (bits[i] + n + (c < 0 ? 1 : 0)) & 1, half = (a / 2) * Math.abs(c), rim = 0.95 * si, m = x + a / 2 - rim / 2;
    g.poly(box(m - half, y, 2 * half + rim, a), { fill: shade(coat, -0.5), stroke: look.edge, thick: 0.3 }).poly(box(m - half + (c < 0 ? rim : 0), y, 2 * half, a), { fill: shade(cream ? look.paper : coat, (c < 0 ? 0.2 : -0.26) * si), stroke: look.edge, thick: 0.2 });
  }
  return g;
}
/** A card whose writing is laid in tiles. The outside shows its number and address, as always. */
export function tileCard(w, look, s) {
  const { at, turn = 1, tilt = [], k = 1, layer, alpha, depth, bits, turns, color = look.coral, coat = color, seed } = s;
  card(w, look, { ...s, letter: "" }); if (turn <= 0.52) return;
  const T = facing(w, [["y", 180 * (1 - turn)], ...tilt]), n = turned([0, 0, 1], T), o = add3(at, n, (CARD.t * k) / 2), D = depth ?? w.depth(at);
  w.decal(o, turned([1, 0, 0], T), turned([0, -1, 0], T), (g) => g.with({ scale: k, alpha }, () => mosaic(g, look, { bits, turns, coat, seed })), { nudge: D - w.depth(o) - 0.6, layer });
}

// ---- The shutter
const LOCK = [{ mid: [0, 24], size: [58, 52], teeth: [27, 42, -6.6, 0], count: [14, 19, 17, 0] }, { mid: [24, 0], size: [52, 58], teeth: [42, 27, 0, -6.6], count: [19, 14, 0, 17] }]; // windows: width, height, and where, right and down
/** shutter(q, look, { u, v: the card it covers, side: 0 the key goes in from the top, 1 from the right, color: whose it is, open: how far each door is open, count: the card number it shows }): a frame of brass doors, one for each tile. */
export function shutter(q, look, { u = 0, v = 0, side = 0, color = look.navy, open, count = 1, layer = 0 }) {
  const { w } = q, [W, H] = FIELD, F = [W + 20, H + 20], brass = look.brass, dark = color === look.navy, deep = 2.6, [lx, ly] = q.lean, L = LOCK[side], mid = [L.mid[0] + (side ? F[0] / 2 : 0), L.mid[1] + (side ? 0 : F[1] / 2)], at = (x, y) => [u + x, v + y];
  const window = ([a, b, x, y], more = 0, r = 3) => round(a + more, b + more, r + more / 2).map((c) => [c[0] + x, c[1] + y]), plate = (more, r) => round(L.size[0] + more, L.size[1] + more, r).map(([x, y]) => [x + mid[0], y - mid[1]]);
  // its shadow on the cards and the bench, but not on the tiles behind the doors
  q.draw(u, v, 12.2, layer, (g) => g.poly([round(F[0], F[1], 9).map(([x, y]) => [x + 8, y + 11]), box(-W / 2, -H / 2, W, H)], { fill: look.shadow, alpha: 0.36, rule: "evenodd" }).poly(plate(0, 7).map(([x, y]) => [x + 9, y + 12]), { fill: look.shadow, alpha: 0.3 }));
  // the sheet, cut through wherever a door is open
  q.draw(u, v, 15.4, layer + 0.02, (g) => {
    const holes = [], shut = [], leaves = [], s = PITCH - 0.8, big = PITCH / g.px, thin = (l, o) => g.line(l, { cap: "butt", ...o });
    for (let i = 0; i < TILES; i++) { const x = (i % C) * PITCH - W / 2 + 0.4, y = ((i / C) | 0) * PITCH - H / 2 + 0.4, a = open ? open[i] : 0; if (a > 0.015) { holes.push([x, y]); leaves.push([x, y, a * 1.5]); } else shut.push([x, y]); }
    g.poly([box(-W / 2 - 1.2, -H / 2 - 1.2, W + 2.4, H + 2.4), ...holes.map(([x, y]) => box(x, y, s))], { fill: brass, rule: "evenodd" });
    if (shut.length) {
      g.poly(shut.map(([x, y]) => box(x, y, s)), { fill: shade(brass, 0.07), stroke: shade(brass, -0.5), thick: 0.3 });
      if (big > 7) { thin(shut.map(([x, y]) => [[x + 0.45, y + s - 0.5], [x + 0.45, y + 0.45], [x + s - 0.5, y + 0.45]]), { stroke: shade(brass, 0.55), thick: 0.3, alpha: 0.8 }); thin(shut.flatMap(([x, y]) => [0.95, s - 0.95].map((h) => [[x - 0.25, y + h], [x + 0.85, y + h]])), { stroke: shade(brass, -0.55), thick: 0.6 }); }
      if (big > 18) thin(shut.map(([x, y]) => [[x + s - 1.15, y + s / 2], [x + s - 0.6, y + s / 2]]), { stroke: shade(brass, -0.6), thick: 0.7, cap: "round" });
    }
    if (holes.length) {
      const wx = deep * Math.abs(lx), wy = deep * Math.abs(ly), X = (x, d) => (lx > 0 ? x + s - d : x), Y = (y, d) => (ly > 0 ? y + s - d : y);
      g.poly(holes.map(([x, y]) => [[x, y], [x + s, y], [x + s, y + wy + 0.8], [x + wx + 0.7, y + wy + 0.8], [x + wx + 0.7, y + s], [x, y + s]]), { fill: look.edge, alpha: 0.42 });
      g.poly(holes.map(([x, y]) => box(X(x, wx), y, wx, s)), { fill: w.tone(q.U.map((c) => (lx > 0 ? -c : c)), shade(brass, -0.28)) }).poly(holes.map(([x, y]) => box(x, Y(y, wy), s, wy)), { fill: w.tone(q.V.map((c) => (ly > 0 ? c : -c)), shade(brass, -0.28)) });
      g.poly(holes.map(([x, y]) => box(x, y, s)), { stroke: look.edge, thick: 0.28, alpha: 0.85 });
      // every open door stands out toward the reader on its hinge
      const leaf = leaves.map(([x, y, a]) => { const dx = s * Math.cos(a) + lx * s * Math.sin(a), dy = ly * s * Math.sin(a); return [[x, y], [x + dx, y + dy], [x + dx, y + dy + s], [x, y + s]]; });
      g.poly(leaf, { fill: shade(brass, -0.2), stroke: look.edge, thick: 0.26 }); thin(leaf.map((l) => [l[1], l[2]]), { stroke: shade(brass, 0.5), thick: 0.5 });
    }
    g.poly([[-W / 2 - 1, -H / 2 - 1], [W / 2 + 1, -H / 2 - 1], [W / 2 + 1, -H / 2 + 2], [-W / 2 + 2, -H / 2 + 2], [-W / 2 + 2, H / 2 + 1], [-W / 2 - 1, H / 2 + 1]], { fill: look.edge, alpha: 0.3 });
  });
  w.extrude({ at: q.p(u, v, 12.6), turn: q.T, shape: round(F[0], F[1], 9, 12), holes: [round(W + 1.6, H + 1.6, 1.5, 3)], h: 9.4, smooth: true, color, gloss: 0.35, layer: layer + 0.04, width: 1.2 });
  q.draw(u, v, 22, layer + 0.05, (g) => { g.poly(round(F[0] - 6, F[1] - 6, 6.4), { stroke: shade(color, dark ? 0.3 : -0.3), thick: 0.7 }); g.type("expand 32-byte k", [0, H / 2 + 5.1], 5.4, { fill: shade(color, dark ? 0.55 : -0.62), italic: true, track: 0.35 }); });
  // the lock: a solid back, then the key (shutterKey), then a front with two windows, one for the teeth and one for the number of the card
  w.extrude({ at: q.p(...at(...mid), 9), turn: q.T, shape: round(...L.size, 7), h: 19, smooth: true, color, gloss: 0.35, layer: layer + 0.06, width: 1.2 });
  const c = side ? [mid[0] + L.size[0] / 2 + 2, 0] : [0, mid[1] + L.size[1] / 2 + 2]; for (const [n, h, l] of [[11, 14, 0.065], [30.5, 4, 0.115]]) w.extrude({ at: q.p(...at(...c), n), turn: q.T, shape: side ? round(7, 42, 2) : round(42, 7, 2), h, smooth: true, color: brass, gloss: 0.5, layer: layer + l });
  q.draw(...at(...mid), 28, layer + 0.07, (g) => { const [a, b, x, y] = L.count, n = Math.round(count); g.poly(window(L.teeth, 1), { fill: shade(color, dark ? -0.75 : -0.7) }).poly(window(L.count, 1), { fill: look.paper }); g.with({ clip: window(L.count, 1) }, () => { for (const k of [n - 1, n, n + 1]) if (k > 0 && Math.abs(k - count) < 0.99) g.type(String(k), [x, y + (k - count) * -20 + 5.6], 18, { fill: look.edge, weight: 600, base: "alphabetic" }); g.poly([[x - a / 2 - 1, y - b / 2 - 1], [x + a / 2 + 1, y - b / 2 - 1], [x + a / 2 + 1, y - b / 2 + 2.6], [x - a / 2 - 1, y - b / 2 + 2.6]], { fill: look.edge, alpha: 0.32 }); }); });
  w.extrude({ at: q.p(...at(...mid), 28), turn: q.T, shape: round(...L.size, 7), holes: [L.teeth, L.count].map((o) => window(o).map(([x, y]) => [x, -y])), h: 4, smooth: true, color, gloss: 0.35, layer: layer + 0.12, width: 1.2 });
  q.draw(...at(...mid), 32, layer + 0.13, (g) => g.poly([window(L.teeth, 2), window(L.count, 2)], { stroke: brass, thick: 1.3 }));
}
export const KK = 0.62;
/** The key that goes with a shutter: all the way in at lift 0, clear of the lock at lift 1. */
export function shutterKey(q, look, { u = 0, v = 0, side = 0, lift = 0, word, color = look.brass, layer = 0 }) {
  const out = 162 * KK + 108 * lift, at = side ? q.p(u + FIELD[0] / 2 + 13 + out, v, 27.5) : q.p(u, v + FIELD[1] / 2 + 13 + out, 27.5);
  key(q.w, look, { at, k: KK, tilt: [["z", side ? 180 : -90], ...q.tilt], color, word, layer: layer + 0.09 });
}

// ---- The bench: places in a row, and a rail on each side for the shutter to run on
export const STEP = [110, 134], HOME = 5.1;
/** Where place i is on the bench, across for a wide page and down for a phone. */
export const placeOf = (side, i) => (side ? [0, (2 - i) * STEP[1]] : [(i - 2) * STEP[0], 0]);
/** bench(q, look, { side, color, tags: what is written under each place, from: the first place, to: where the shutter waits }) */
export function bench(q, look, { side = 0, color = look.navy, tags = "12345", from = 0, to = HOME, layer = 0 }) {
  const { w } = q, S = STEP[side], a0 = (from - 2.7) * S, a1 = (to - 1.38) * S, L = a1 - a0, mid = (a0 + a1) / 2, W = side ? 178 : L, H = side ? L : 196, c = side ? [-10, -mid] : [mid, -8], rail = side ? 62 : 75, pale = color !== look.navy, on = (a, b) => (side ? [b, -a] : [a, b]);
  shadows(w, look, [{ at: q.p(...c, -16), tilt: q.tilt, k: 1.7, outline: round(W, H, 16) }], layer - 0.2);
  w.extrude({ at: q.p(...c, -18), turn: q.T, shape: round(W, H, 16, 16), h: 18, smooth: true, color, gloss: 0.22, layer, width: 1.3 });
  q.draw(...c, 0, layer + 0.01, (g) => {
    g.poly(round(W - 13, H - 13, 10.5), { stroke: pale ? shade(color, -0.42) : look.brass, thick: 1.4 });
    // a hollow for every card, and its tag
    [...tags].forEach((tag, j) => {
      const [u, v] = placeOf(side, from + j), x = u - c[0], y = c[1] - v, t = side ? [x - 80, y] : [x, y + 92], letter = tag > "9"; g.poly(round(CARD.w + 5, CARD.h + 5, 10).map((p) => [p[0] + x, p[1] + y]), { fill: shade(color, pale ? -0.26 : -0.4), stroke: shade(color, -0.6), thick: 0.9 });
      g.poly(round(26, 19, 4).map((p) => [p[0] + t[0], p[1] + t[1]]), { fill: look.paper, stroke: look.edge, width: 0.9 }).type(tag, [t[0], t[1] + (letter ? 4.6 : 5.6)], letter ? 19 : 17, { fill: look.edge, base: "alphabetic", italic: letter });
    });
  });
  for (const b of [-rail, rail]) {
    const A = on(a0 + 15, b), B = on(a1 - 15, b); w.line([q.p(A[0] + 3, A[1] - 4, 0.2), q.p(B[0] + 3, B[1] - 4, 0.2)], { stroke: look.edge, thick: 5, alpha: 0.35, layer: layer + 0.05, cap: "butt" });
    w.tube({ points: [q.p(...A, 5), q.p(...B, 5)], r: 3.1, color: look.brass, layer: layer + 0.06, cap: "butt" });
    for (const e of [A, B]) w.extrude({ at: q.p(...e, 0), turn: q.T, shape: round(13, 13, 3), h: 10, smooth: true, color: shade(look.brass, -0.08), gloss: 0.4, layer: layer + 0.07 });
  }
}

// ---- A wall of keys
const cutKey = (cuts) => { const a0 = Math.asin(9 / 40); return [...range(33, (i) => polar(40, lerp(a0, 2 * Math.PI - a0, i / 32))), [80, -9], [84, -11], ...cuts.flatMap((n, i) => [[88.5 + 13 * i, -28 + 0.68 * n], [99 + 13 * i, -28 + 0.68 * n]]), [154, -9], [162, -4], [162, 4], [156, 9]]; };
/** Rows of hanging keys, no two cut alike. The one at `right` is cut from the word given. sway: degrees they swing. */
export function wall(q, look, { cols, rows, right, word, k = 0.3, sway = 0, layer = 0 }) {
  const { w } = q, X = 90 * k, Y = 262 * k, sets = { sky: [], pale: [], dim: [], brass: [] }, lines = [], drops = [];
  q.draw(0, 0, 0, layer, (g) => {
    for (let r = 0; r < rows; r++) {
      const y0 = (r - (rows - 1) / 2) * Y, x1 = ((cols - 1) / 2) * X + 60 * k;
      g.poly(round(2 * x1, 17 * k, 5 * k).map(([x, y]) => [x + 9 * k, y + y0 + 12 * k]), { fill: look.shadow, alpha: 0.4 }).poly(round(2 * x1, 17 * k, 5 * k).map(([x, y]) => [x, y + y0]), { fill: look.navy, stroke: look.edge, width: 1.1 });
      for (let c = 0; c < cols; c++) {
        const n = r * cols + c, mine = c === right[0] && r === right[1], cuts = mine ? [...word].map((l) => l.charCodeAt(0) - 97) : range(5, (i) => (hash(n * 5 + i, 11) * 26) | 0), a = rad((mine ? 0 : (hash(n, 5) - 0.5) * 3) + sway * (0.6 + 0.8 * hash(n, 6))), co = Math.cos(a), si = Math.sin(a), x0 = (c - (cols - 1) / 2) * X;
        const put = ([x, y]) => { const u = y * k, v = (x + 24) * k; return [x0 + u * co - v * si, y0 + u * si + v * co]; }, ring = range(22, (i) => put(polar(23, -(i / 22) * 2 * Math.PI, [-3, 0]))), shape = cutKey(cuts).map(put);
        drops.push([shape, ring]); sets[mine ? "brass" : ["sky", "pale", "dim"][(hash(n, 9) * 3) | 0]].push([shape, ring]); lines.push([put([44, 0]), put([150, 0])]);
      }
    }
    const off = (l) => l.flatMap((rings) => rings.map((ring) => ring.map(([x, y]) => [x + 11 * k, y + 14 * k])));
    g.poly(off(drops), { fill: look.shadow, alpha: 0.42, rule: "evenodd" });
    for (const [name, color] of [["sky", look.sky], ["pale", shade(look.sky, 0.2)], ["dim", shade(look.sky, -0.16)], ["brass", look.brass]]) { if (!sets[name].length) continue; const all = sets[name].flat(), low = all.map((ring) => ring.map(([x, y]) => [x + 3 * k, y + 4 * k])); g.poly(low, { fill: shade(color, -0.45), stroke: look.edge, width: 0.9, rule: "evenodd" }); g.poly(all, { fill: color, stroke: look.edge, width: 0.9, rule: "evenodd" }); }
    g.line(lines, { stroke: look.edge, thick: 2 * k, alpha: 0.4 });
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = (c - (cols - 1) / 2) * X, y = (r - (rows - 1) / 2) * Y; g.circle([x, y], 5.5 * k, { fill: look.paper, stroke: look.edge, width: 0.9 }); }
  });
}
