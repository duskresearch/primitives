// Objects shared by the Materials drawings. All of them are flat, drawn with g. x is right, y is down.
//   1. A block, cut    DEEP, slab                              a true front face, its thickness going up and to the right
//   2. The crack       crackPath, cut, lips, ribbon, gash      cream, always
//   3. Pull, squeeze   oval, pullLines, force                  blue is a pull, red a squeeze
//   4. Atoms           ball, bond, rows, wrinkle, creep        rows that slip
//   5. Long chains     chain, chainPull, strand                crumpled, or pulled straight
//   6. Mixtures        stones, stone, rebar, fiber             gravel, ribbed bars, glass threads
//   7. Tempered glass  temper, crumbs, crumb                   its squeezed skin, and its gravel
//   8. Small things    wire, clip, drop, hot, hand             paper clip, water, red heat, fingers
// SCALE. The block of the field page is 800 wide, 300 deep and 1,840 high. On it an atom has radius 9, a chain is 7 thick, a thread 11, a bar 38, a stone 10 to 90 across. Atoms, chains and
// threads are drawn far too large, so the words must say so once. On a page of its own a part can be any size, but keep these proportions within one drawing.
import { P, TAU, add, along, clamp, cubic, dist, dot, hash, len, length, lerp, perp, polar, rad, range, smooth, spread, sub, through, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";

const memo = new Map(), keep = (key, make) => { if (!memo.has(key)) { if (memo.size > 400) memo.clear(); memo.set(key, make()); } return memo.get(key); };

// ---- 1. A block, cut
/** Where one unit of depth goes on the page: a block 300 deep has its back edge 180 to the right and 114 higher. Things drawn on a front face keep their true shape. */
export const DEEP = [0.6, -0.38];
const BODY = { glass: "glass", steel: "steel", copper: "copper", rubber: "rubber", concrete: "concrete", resin: "resin", clay: "clay", wood: "wood", paper: "cream" };
/** A block of one material seen from the front, with its top and its right side. In a stack, draw the lowest first.
 *  at: [x, y] upper left corner of the front. size: [width, height, depth]. kind: glass, steel, copper, rubber, concrete, resin, clay, wood or paper.
 *  lips: a crack from lips(). It splits the block, and the wall inside the gap is cream. out: (y) => how far the outer sides have moved apart, each.
 *  draw: paints what the front face shows, clipped to it. side: (S) => paints the right side, where S(z 0-1, y) is a point on it. top: false leaves the top away. bare: true leaves the front open, for a layer you fill yourself.
 *  wall: color of the wall in the gap. Returns { front, D }: the outlines of the front (one piece, or two when the crack is through) and the step to the back. */
export function slab(g, look, { at: [x0, y0], size: [w, h, deep = 300], kind = "glass", lips: K, out = () => 0, draw, side, top = true, wall, tint, bare = false } = {}) {
  const D = [DEEP[0] * deep, DEEP[1] * deep], y1 = y0 + h, x1 = x0 + w, c = tint ?? look[BODY[kind]], clear = kind === "glass", back = (p) => add(p, D), pen = { stroke: look.edge, width: 1.3 };
  const TL = [x0 - out(y0), y0], TR = [x1 + out(y0), y0], BL = [x0 - out(y1), y1], BR = [x1 + out(y1), y1], S = (z, y) => [x1 + out(y) + D[0] * z, y + D[1] * z];
  const front = !K ? [[TL, TR, BR, BL]] : K.through ? [[TL, ...K.L, BL], [...K.R, BR, TR]] : [[TL, ...K.L, ...[...K.R].reverse(), TR, BR, BL]];
  if (clear) { // what lies behind the pane: its back edges, and the crack going through its thickness
    g.poly([back(TL), back(TR), back(BR), back(BL)], { fill: look.bottle, alpha: 0.1 }).line([back(TL), back(BL), back(BR)], { stroke: look.bottle, width: 1.4, alpha: 0.55 }).line([BL, back(BL)], { stroke: look.bottle, width: 1.2, alpha: 0.5 });
    if (K) ribbon(g, look, K.L, { deep, open: K.through });
  } else if (K && K.L.length > 1) {
    const fresh = wall ?? mix(c, look.spark, 0.72), run = K.through ? K.L : [...K.L, K.R.at(-2)], W = [...run, ...run.map(back).reverse()];
    g.poly(W, { fill: g.linear(K.L[0], add(K.L[0], [D[0] * 0.75, 0]), [[0, shade(fresh, 0.12)], [0.3, fresh], [1, shade(fresh, -0.42)]]) }); g.with({ clip: W }, () => g.line(range(Math.ceil(h / 9), (i) => { const p = [K.L[0][0] - 60, y0 + i * 9 + 3 * spread(i, 5)]; return [p, add(p, [300, 0])]; }), { stroke: shade(fresh, -0.3), width: 0.8, alpha: 0.5 }));
  }
  const tops = K ? [[TL, K.L[0], back(K.L[0]), back(TL)], [K.R[0], TR, back(TR), back(K.R[0])]] : [[TL, TR, back(TR), back(TL)]], cheek = [TR, back(TR), back(BR), BR];
  if (clear) {
    const e = look.bottle;
    if (top) { for (const t of tops) g.poly(t, { fill: g.linear(TL, back(TL), [[0, shade(e, -0.28)], [0.35, e], [0.8, mix(e, look.glass, 0.35)], [1, mix(e, look.glass, 0.6)]]), alpha: 0.94, ...pen }); for (const t of tops) g.line([P(t[0], t[3], 0.62), P(t[1], t[2], 0.62)], { stroke: look.glass, width: 1.2, alpha: 0.55 }); }
    for (const f of front) g.poly(f, { fill: g.linear([x0, y0], [x0 + w * 0.7, y1 + h * 0.4], [[0, alpha(look.glass, 0.62)], [0.42, alpha(look.glass, 0.3)], [0.58, alpha(look.glass, 0.4)], [1, alpha(look.glass, 0.16)]]) });
    g.with({ clip: front }, () => { for (const [u, k, a] of [[0.1, 0.09, 0.2], [0.215, 0.022, 0.24], [0.8, 0.05, 0.13]]) g.poly([[x0 + w * u + h * 0.42, y0], [x0 + w * (u + k) + h * 0.42, y0], [x0 + w * (u + k) - h * 0.1, y1], [x0 + w * u - h * 0.1, y1]], { fill: look.spark, alpha: a }); draw?.(); });
    g.poly(cheek, { fill: g.linear(TR, back(TR), [[0, shade(e, -0.42)], [0.3, shade(e, -0.12)], [0.62, mix(e, look.glass, 0.22)], [0.7, shade(e, -0.1)], [1, shade(e, -0.34)]]), alpha: 0.95, ...pen });
    g.with({ clip: cheek }, () => { g.line([[0.16, 0.5], [0.66, 0.8]].map(([z, a]) => [S(z, y0), S(z, y1)]), { stroke: look.glass, width: 1.1, alpha: 0.45 }); side?.(S); });
    for (const f of front) g.poly(f, pen); g.line(K ? [[add(TL, [2, 2.4]), add(K.L[0], [-2, 2.4])], [add(K.R[0], [2, 2.4]), add(TR, [-2, 2.4])]] : [[add(TL, [2, 2.4]), add(TR, [-2, 2.4])]], { stroke: look.spark, width: 1.6, alpha: 0.85 }).line([add(TL, [2.4, 3]), add(BL, [2.4, -3])], { stroke: look.spark, width: 1.3, alpha: 0.7 });
  } else {
    const lit = shade(c, 0.24), dark = shade(c, -0.36);
    if (top) for (const t of tops) { g.poly(t, { fill: g.linear(TL, back(TL), [[0, lit], [1, shade(c, 0.1)]]), ...pen }); grain(g, look, kind, t, c, 1); }
    if (!bare) for (const f of front) g.poly(f, { fill: g.linear([x0, y0], [x1, y1], [[0, shade(c, 0.07)], [0.5, c], [1, shade(c, -0.1)]]) });
    if (draw) g.with({ clip: front }, draw);
    g.poly(cheek, { fill: g.linear(TR, back(TR), [[0, shade(c, -0.26)], [1, dark]]), ...pen }); grain(g, look, kind, cheek, c, 2);
    if (side) g.with({ clip: cheek }, () => side(S));
    if (!bare) for (const f of front) g.poly(f, pen); if (!bare) g.line([add(TL, [1, 1.6]), K ? add(K.L[0], [-1, 1.6]) : add(TR, [-1, 1.6])], { stroke: shade(c, 0.5), width: 1, alpha: 0.7 });
  }
  return { front, D };
}
const grain = (g, look, kind, q, c, seed) => { // brushed lines on metal and wood, specks on concrete and clay
  const at = (u, v) => P(P(q[0], q[1], u), P(q[3], q[2], u), v);
  if (kind === "concrete" || kind === "clay") for (let i = 0; i < 90; i++) { const p = at(hash(i, seed), hash(i, seed + 7)), r = 1 + 3.4 * hash(i, 9) ** 3; if (r > g.px * 0.5) g.ellipse(p, r * 1.2, r * 0.8, { fill: shade(c, hash(i, 4) < 0.6 ? -0.42 : 0.3), alpha: 0.55 }); }
  if (kind === "steel" || kind === "copper" || kind === "wood") g.line(range(16, (i) => { const v = (i + 0.3 + 0.5 * hash(i, seed)) / 16, a = hash(i, seed + 3) * 0.4; return seed === 1 ? [at(a, v), at(a + 0.3 + 0.3 * hash(i, 5), v)] : [at(a, v), at(Math.min(1, a + 0.6), v)]; }), { stroke: shade(c, seed === 1 ? 0.45 : -0.55), width: 0.8, alpha: 0.5 });
};

// ---- 2. The crack
/** The way a crack goes from one point to another: a list of points, never quite straight. rough: how far it strays. step: length of its facets. Glass is smooth (rough 8), stone is not (rough 20). */
export const crackPath = (from, to, { seed = 1, rough = 8, step = 14 } = {}) => { const L = dist(from, to), n = Math.max(2, Math.round(L / step)), d = unit(sub(to, from)), m = perp(d); return range(n + 1, (i) => { const u = i / n, s = u * L; return add(add(from, d, s), m, rough * Math.min(1, u * 8, (1 - u) * 8) * (wobble(s / 90, seed) + 0.45 * wobble(s / 31, seed + 1) + 0.18 * spread(i, seed + 2))); }); };
/** The part of a downward path between two heights, with its ends cut exactly there. */
export const cut = (path, y0, y1) => { const at = (y) => { const i = path.findIndex((p, k) => k && p[1] >= y); if (i < 0) return path.at(-1); const a = path[i - 1], b = path[i]; return P(a, b, clamp((y - a[1]) / (b[1] - a[1] || 1))); }; const a = Math.max(y0, path[0][1]), b = Math.min(y1, path.at(-1)[1]); return b <= a ? [] : [at(a), ...path.filter((p) => p[1] > a + 0.01 && p[1] < b - 0.01), at(b)]; };
/** The two edges of a crack that runs down through a block between y0 and y1, for slab(). path: from crackPath. tip: height it has reached. open: (y) => how wide it gapes there. */
export const lips = (path, { tip, open, y0, y1 }) => { const p = cut(path, y0, Math.min(tip, y1)); return p.length < 2 ? null : { L: p.map(([x, y]) => [x - open(y) / 2, y]), R: p.map(([x, y]) => [x + open(y) / 2, y]), through: tip >= y1 - 0.01 }; };
/** The wall of a crack inside clear glass, going back through its thickness. Each facet takes the light its own way, and faint ripples show how the crack ran.
 *  front: points along its front edge, the tip last. deep: thickness of the glass. open: true when it ends at the far side, not at a tip. slab() calls this for you. */
export function ribbon(g, look, front, { deep = 300, open = false } = {}) {
  const D = [DEEP[0] * deep, DEEP[1] * deep], n = front.length, B = front.map((p, i) => add(add(p, D), [13 * wobble(p[1] / 60, 41) * Math.min(1, i / 3), 0])), sag = open ? 0 : 30 * clamp(length(front) / 160);
  const across = (i, s) => { const a = front[i], b = B[i]; return cubic(a, add(P(a, b, 0.22), [0, s * 1.2]), add(P(a, b, 0.7), [0, s * 1.1]), b, 14); }, bow = across(n - 1, sag);
  g.poly([...front, ...bow, ...[...B].reverse()], { fill: mix(look.glass, look.spark, 0.45), alpha: 0.9 });
  for (let i = 1; i < n; i++) { const a = front[i - 1], b = front[i], k = clamp(0.5 + 1.5 * ((b[0] - a[0] + B[i][0] - B[i - 1][0]) / (2 * (b[1] - a[1] || 1))) + 0.22 * spread(i, 8)), m = [P(a, B[i - 1], 0.4 + 0.25 * hash(i, 3)), P(b, B[i], 0.4 + 0.25 * hash(i + 1, 3))], c = ramp([mix(look.bottle, look.glass, 0.62), look.glass, look.spark, look.spark], k);
    g.poly([a, b, m[1], m[0]], { fill: c, alpha: 0.92 }).poly([m[0], m[1], B[i], B[i - 1]], { fill: ramp([mix(look.bottle, look.glass, 0.48), look.glass, look.spark], 1 - k * 0.8), alpha: 0.88 }); }
  if (sag) g.poly([...bow, front.at(-1)], { fill: look.spark, alpha: 0.75 });
  const every = Math.max(1, Math.ceil((g.px * 5) / 14)); g.line(range(n, (i) => i).filter((i) => i > 1 && i % every === 0).map((i) => across(i, 30)), { stroke: look.bottle, width: 0.9, alpha: 0.34 });
  g.line(B, { stroke: look.bottle, width: 1.1, alpha: 0.75 }).line(bow, { stroke: look.edge, width: 1.1, alpha: 0.8 }).line(front, { stroke: look.edge, thick: 3.4 }).line(front, { stroke: look.spark, thick: 2.2 });
}
/** A thin crack on any face: dark edges, a cream wall, narrowing to nothing at its tip. pts: any points, sharp turns too, the tip last. open: how wide it gapes at its start, or (point) => width for a crack that gapes where it runs across the pull and stays shut where it runs along it.
 *  taper: how far from the tip it is half open (small is blunt, large is sharp). rough 0-1: how ragged its edges are. glow 0-1: how hard the pull crowds at the tip. */
export function gash(g, look, pts, { open = 8, taper = 90, glow = 0, rough = 0.5, color = look.spark } = {}) {
  if (pts.length < 2) return g; const n = pts.length, d = Array(n).fill(0); for (let i = n - 2; i >= 0; i--) d[i] = d[i + 1] + dist(pts[i], pts[i + 1]);
  const full = d[0] / (d[0] + taper), nor = pts.map((p, i) => { const a = unit(sub(p, pts[Math.max(0, i - 1)])), b = unit(sub(pts[Math.min(n - 1, i + 1)], p)), u = i === 0 ? b : i === n - 1 ? a : unit(add(a, b)), k = i && i < n - 1 ? 1 / Math.max(0.75, dot(u, b)) : 1; return perp(u).map((v) => v * k); }), wide = (i) => ((typeof open === "function" ? open(pts[i], i) : open) * d[i]) / (d[i] + taper) / full;
  const rag = (i, k) => 1 + rough * 0.7 * spread(i, k), band = (a, b) => [...pts.map((p, i) => add(p, nor[i], a * wide(i) * rag(i, 3))), ...pts.map((p, i) => add(p, nor[i], b * wide(i) * rag(i, 4))).reverse()];
  if (glow > 0) g.glow(pts.at(-1), 46, color, 0.75 * glow);
  return g.line(pts, { stroke: look.edge, width: 2.6, join: "round" }).poly(band(0.5, -0.5), { fill: look.edge, stroke: look.edge, width: 1.6, join: "round" }).line(pts, { stroke: color, width: 1.1 }).poly(band(0.42, -0.3), { fill: color });
}

// ---- 3. Pull and squeeze
const cx = { add: (a, b) => [a[0] + b[0], a[1] + b[1]], mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div: (a, b) => { const q = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; }, k: (a, s) => [a[0] * s, a[1] * s], root: (a) => { const r = Math.hypot(...a), x = Math.sqrt((r + a[0]) / 2), y = Math.sqrt((r - a[0]) / 2); return [x, a[1] < 0 ? -y : y]; } };
/** The exact solution for an oval hole in a wide sheet pulled from left and right (Inglis, 1913). half: its half height, or the length of a crack from the edge. r: how round its tip is.
 *  Gives { crowd, flow }: crowd is how many times the pull is multiplied at the tip, 1 + 2 √(half ÷ r). flow(x, y), measured from the middle of the hole, counts the pull that passes between there and its middle line. */
export function oval(half, r = 0.5) {
  const a = Math.max(half, 1e-3), b = Math.sqrt(a * Math.max(r, 1e-4)), m = (b - a) / (a + b), R = (a + b) / 2;
  const flow = (x, y) => { const z = [x, y], q = cx.k(z, 1 / R), s = cx.root(cx.add(cx.mul(q, q), [-4 * m, 0])), z1 = cx.k(cx.add(q, s), 0.5), z2 = cx.k(cx.add(q, cx.k(s, -1)), 0.5), t = len(z1) > len(z2) ? z1 : z2, t2 = cx.mul(t, t), inv = cx.div([1, 0], t), inv2 = cx.div([1, 0], t2);
    const phi = cx.k(cx.add(t, cx.k(inv, 2 - m)), R / 4), dphi = cx.div(cx.k(cx.add([1, 0], cx.k(inv2, m - 2)), 0.25), cx.add([1, 0], cx.k(inv2, -m))), psi = cx.k(cx.add(t, cx.div(cx.add(cx.k(t2, 1 - m + m * m), [-1, 0]), cx.mul(t, cx.add(t2, [-m, 0])))), -R / 2);
    return phi[1] + cx.mul(z, [dphi[0], -dphi[1]])[1] - psi[1]; };
  return { crowd: 1 + 2 * Math.sqrt(a / Math.max(r, 1e-4)), flow, half: a, wide: b };
}
/** Lines of pull through a sheet with a crack in its top edge. Every line carries the same share, so where they crowd the pull is strong. They can't cross the crack.
 *  at: where the crack starts. half: how long it is. r: roundness of its tip. reach: how far the sheet goes to each side. gap: between lines far away. n: how many.
 *  Returns lists of points, left to right, the one nearest the edge first. Draw them with g.line(..., { stroke: look.pull, thick: 2 }). */
export const pullLines = ({ at = [0, 0], half = 200, r = 0.5, reach = 450, gap = 30, n = 12, fine = 40 } = {}) => keep(["pl", ...at, half.toFixed(1), r.toFixed(2), reach, gap, n, fine].join(), () => {
  const O = oval(half, r); return range(n, (i) => { const c = gap * (i + 0.5); let y = Math.sqrt(c * c + O.half ** 2);
    const wing = range(fine + 1, (k) => { const x = reach * (k / fine) ** 1.8; for (let j = 0; j < 7; j++) { const f = O.flow(x, y) - c, d = (O.flow(x, y + 0.05) - f - c) / 0.05; const s = clamp(f / (Math.abs(d) < 0.05 ? 0.05 : d), -14, 14); y = Math.max(x < O.wide ? O.half * Math.sqrt(1 - (x / O.wide) ** 2) + 1e-4 : 0.01, y - s); if (Math.abs(s) < 0.01) break; } return [x, y]; });
    return [...wing.slice(1).reverse().map(([x, y]) => add(at, [-x, y])), ...wing.map((p) => add(at, p))]; });
});
/** One broad arrow for a force. at: where it starts. dir: [x, y]. size: the force itself, 1 is 100 long, so draw every force on a page from its number. kind: "pull" or "squeeze". wide: its thickness. */
export function force(g, look, { at, dir = [1, 0], size = 1, kind = "pull", wide = 18, alpha: a = 1 }) {
  const L = 100 * size, u = unit(dir), m = perp(u), c = look[kind], hw = wide * 1.15, hl = Math.min(L, wide * 1.7), q = (s, v) => add(add(at, u, s), m, v); if (L < 1) return g;
  const shape = [q(0, -wide / 2), q(L - hl, -wide / 2), q(L - hl, -hw), q(L, 0), q(L - hl, hw), q(L - hl, wide / 2), q(0, wide / 2)];
  return g.poly(shape, { fill: c, stroke: look.edge, width: 1.3, alpha: a, join: "round" }).line([q(2, -wide * 0.3 * (m[1] > 0 ? 1 : -1)), q(L - hl, -wide * 0.3 * (m[1] > 0 ? 1 : -1))], { stroke: shade(c, 0.45), width: 1.3, alpha: 0.8 * a });
}

// ---- 4. Atoms
/** One atom: a ball with a lit side. c: its color (look.steel for iron, copper, tin, carbon). lit: a little brighter, for the ones to watch. */
export function ball(g, look, p, r, c = look.steel, { lit = 0, alpha: a = 1 } = {}) {
  const k = lit ? mix(c, look.spark, 0.55 * lit) : c, big = r / g.px; g.circle(p, r, { fill: shade(k, -0.3), stroke: look.edge, width: big > 6 ? 1.1 : 0.6, alpha: a });
  if (big > 2) g.circle([p[0] - r * 0.1, p[1] - r * 0.12], r * 0.8, { fill: k, alpha: a }); if (big > 5) g.ellipse([p[0] - r * 0.34, p[1] - r * 0.4], r * 0.27, r * 0.18, { fill: shade(k, 0.62), alpha: 0.95 * a }, -0.7);
  return g;
}
/** The hold between two atoms, a short dark stick with a lit side. whole: 1 holds, less has snapped and shrinks back to both ends. r: radius of the atoms. */
export function bond(g, look, a, b, { r = 9, whole = 1, color = look.cream } = {}) {
  const parts = whole > 0.99 ? [[a, b]] : [[a, P(a, b, 0.5 * whole)], [b, P(b, a, 0.5 * whole)]]; for (const [p, q] of parts) g.line([p, q], { stroke: look.edge, thick: r * 0.62 + 2.4 * g.px }).line([p, q], { stroke: shade(color, -0.12), thick: r * 0.62 }).line([p, q].map((v) => add(v, [-r * 0.08, -r * 0.1])), { stroke: shade(color, 0.4), thick: r * 0.18 }); return g;
}
/** Atoms packed as close as they go: [{ p, i, j }], i along a row and j from row to row, each row half a step over. at: the first. Rows lie flat, or stand up with standing: true. b (one step) is 2 r. */
export const rows = ({ at = [0, 0], n = 12, m = 8, r = 9, standing = false } = {}) => range(m, (j) => range(n, (i) => { const u = (i + (Math.abs(j) % 2) / 2) * 2 * r, v = j * r * Math.sqrt(3); return { p: add(at, standing ? [v, u] : [u, v]), i, j }; })).flat();
/** Where an atom goes when a wrinkle (a dislocation) sits at `at` between two flat rows. Behind it, to its left, the upper rows are already one step farther on. Ahead of it they haven't moved, and the lower rows never do.
 *  b: one step, 2 r. Slide at[0] from well past the left edge to well past the right one (8 steps) and the whole top moves over by b, one line of atoms at a time. Returns the new point. */
export function wrinkle(p, { at, b }) {
  const x = p[0] - at[0], y = at[1] - p[1], hump = Math.exp(-(x * x) / (5 * b * b)); if (y <= 0) return [p[0], p[1] - 0.05 * b * hump * Math.exp(y / (2 * b))];
  return [p[0] + 0.5 * b * (1 - Math.tanh(x / (2.5 * b + 0.15 * y))), p[1] - 0.24 * b * hump * Math.exp(-y / (9 * b))];
}
const EA = [Math.cos(rad(30)), 0.5];
/** How a crack gets through metal: rows slip away from its tip, first to the right and then to the left, so the tip opens wide and moves on by one atom each time.
 *  p: an atom of rows({ standing: true }). tip: where the crack began, midway between two standing rows. r: radius of an atom. n: slips so far, whole or not (two slips move the tip down by one atom).
 *  last: how many of them stay open. reach: how far a slip runs, in atoms. Returns { p, slid }: where the atom is now, and 0 to 1 when it lies along a row that has slipped. creepTip(...) gives the tip. */
export function creep(p, { tip, r = 9, n = 4, last = 4, reach = 15 }) {
  const b = 2 * r; let q = p, slid = 0; for (let k = Math.max(1, Math.ceil(n) - Math.ceil(last)); k <= Math.ceil(n); k++) {
    const f = clamp(n - k + 1), hold = clamp((last - (n - k)) / 2) * clamp(last), s = k % 2 ? 1 : -1, T = creepTip({ tip, r, n: k - 1 }), v = sub(q, T); if (v[0] * s < -0.2 * r || (s < 0 && p[0] > tip[0] && p[1] < tip[1] + (k - 2) * r)) continue;
    const ra = v[0] * s * EA[0] + v[1] * EA[1], up = v[0] * s * EA[1] - v[1] * EA[0]; if (up < -1e-6) continue;
    const far = b * (reach + 5 * hash(k, 6)), soft = 0.8 * far, a = hold * smooth((f * (far + soft) - Math.max(0, ra)) / soft), ride = 0.12 * b * Math.sin(Math.PI * a) ** 2; if (a <= 0) continue;
    q = [q[0] + s * (a * b * EA[0] + ride * EA[1]), q[1] + a * b * EA[1] - ride * EA[0]]; if (up < 1.1 * b) slid = Math.max(slid, a * (1 - up / (1.1 * b)) * 1.4); }
  return { p: q, slid: Math.min(1, slid) };
}
/** Where the tip of that crack is after n slips. Give it the same tip, r and n. */
export const creepTip = ({ tip, r = 9, n = 4 }) => { const w = Math.floor(n), f = n - w, at = (k) => [tip[0] + (k % 2 ? 2 * r * EA[0] : 0), tip[1] + k * r]; return P(at(w), at(w + 1), smooth(f)); };

// ---- 5. Long chains
/** A long molecule from a to b: a list of points. long: its true length, which never changes, so the closer its ends the more it crumples. seed: another chain. t: seconds, to make it jiggle. n: points to draw it with, 80 for a close view. */
export function chain(a, b, { long = 200, seed = 1, t = 0, n = 34, jiggle = 1 } = {}) {
  const D = dist(a, b), d = unit(sub(b, a)), m = perp(d); if (D >= long * 0.995) return [a, b];
  const form = (m) => keep(`ch${seed},${m}`, () => { const w = (s, k0) => range(m + 1, (i) => { const u = i / m; return range(5, (k) => (spread(k, seed * 7 + s) * Math.sin((k + k0) * Math.PI * u)) / (k + k0) ** 0.55).reduce((x, y) => x + y, 0) * Math.min(1, u * 6, (1 - u) * 6); }); return [w(1, 2), w(2, 1), w(3, 3), w(4, 2)]; });
  const s = 0.24 * jiggle * Math.sin(t * 2.6 + seed), c = 0.24 * jiggle * Math.cos(t * 2.1 + seed * 1.7), at = (A, k) => { const F = form(k); return range(k + 1, (i) => { const x = (i / k) * D + A * (F[0][i] + s * F[2][i]) * 0.8, y = A * (F[1][i] + c * F[3][i]); return [a[0] + d[0] * x + m[0] * y, a[1] + d[1] * x + m[1] * y]; }); };
  let lo = 0, hi = long; for (let k = 0; k < 11; k++) { const A = (lo + hi) / 2; if (length(at(A, 36)) > long) hi = A; else lo = A; } return at(lo, n);
}
/** How hard the ends of a chain pull on each other. u: distance between its ends ÷ its length, 0 to 1. Slack chains pull like a weak spring, and near 1 the pull shoots up. */
export const chainPull = (u) => { const x = clamp(u, 0, 0.985); return (x * (3 - x * x)) / (1 - x * x); };
/** Paints a chain, or any cord: a dark edge, the color, a lit line. thick: in drawing units. links: true shows it as beads on a string, for close views. */
export function strand(g, look, pts, { thick = 7, color = look.chain, links = false, alpha: a = 1 } = {}) {
  const L = [-0.17 * thick, -0.2 * thick]; g.line(pts, { stroke: look.edge, thick: thick + 2.2 * g.px, alpha: a, join: "round" }).line(pts, { stroke: shade(color, -0.2), thick, alpha: a, join: "round" }).line(pts.map((p) => add(p, L, 0.5)), { stroke: color, thick: thick * 0.62, alpha: a, join: "round" });
  if (thick / g.px > 4) g.line(pts.map((p) => add(p, L)), { stroke: shade(color, 0.5), thick: thick * 0.16, alpha: 0.8 * a, join: "round" });
  if (links) { const T = length(pts), k = Math.floor(T / (thick * 1.25)); for (let i = 0; i <= k; i++) ball(g, look, along(pts, i / k).p, thick * 0.72, color, { alpha: a }); } return g;
}

// ---- 6. Mixtures
/** Gravel for a piece of concrete: [{ p, r, i }], large ones first, none touching. box: [x, y, w, h]. big and small: largest and smallest radius. avoid: [[x, y, w, h], ...] to keep clear, such as a bar. */
export const stones = ({ box: [x, y, w, h], seed = 1, big = 44, small = 6, n = 150, avoid = [] }) => keep(["st", x, y, w, h, seed, big, small, n, avoid.flat()].join(), () => {
  const S = []; for (let i = 0; i < 6000 && S.length < n; i++) { const r = Math.max(small, big * Math.max(0, 1 - i / 3000) ** 1.6 * (0.7 + 0.3 * hash(i, seed + 5))), p = [x + hash(i, seed) * w, y + hash(i, seed + 1) * h]; if (S.some((s) => dist(s.p, p) < s.r + r + 5) || avoid.some(([a, b, c, d]) => p[0] > a - r && p[0] < a + c + r && p[1] > b - r && p[1] < b + d + r)) continue; S.push({ p, r, i }); } return S; });
/** One stone from stones(), cut flat. Each has its own shape and color. */
export function stone(g, look, { p, r, i }, { at = p, alpha: a = 1 } = {}) {
  const c = ramp([mix(look.concrete, look.carbon, 0.45), mix(look.concrete, look.wood, 0.55), mix(look.concrete, look.steel, 0.5), mix(look.concrete, look.clay, 0.5), mix(look.concrete, look.cream, 0.5)], hash(i, 21)), k = 7 + (i % 3), shape = through(range(k, (j) => polar(r * (0.84 + 0.18 * hash(i * 9 + j, 22)), ((j + 0.5 * hash(i * 9 + j, 23)) / k) * TAU, at)), r / g.px > 7 ? 4 : 2, true);
  g.poly(shape, { fill: c, stroke: mix(look.edge, look.concrete, 0.12), width: r / g.px > 8 ? 1.1 : 0.7, alpha: a });
  if (r / g.px > 7) g.with({ clip: shape, alpha: a }, () => { g.circle(add(at, [r * 0.34, r * 0.4]), r, { stroke: shade(c, -0.24), thick: r * 0.34, alpha: 0.55 }); for (let j = 0; j < 7; j++) g.circle(add(at, [spread(i * 7 + j, 31) * r * 0.7, spread(i * 7 + j, 32) * r * 0.7]), r * 0.05 * (0.6 + hash(j, i)), { fill: shade(c, j % 2 ? 0.4 : -0.4), alpha: 0.8 }); }); return g;
}
/** A ribbed steel bar lying from a to b. r: its radius. rust: 0 new, 1 brown. The ribs keep it from sliding out of the concrete. */
export function rebar(g, look, { a, b, r = 19, rust = 0.2 }) {
  const c = mix(look.steel, look.rust, rust), L = dist(a, b), t = Math.atan2(b[1] - a[1], b[0] - a[0]), gap = r * 1.25; return g.with({ at: a, rot: t }, () => {
    g.poly([[0, -r], [L, -r], [L, r], [0, r]], { fill: g.linear([0, -r], [0, r], [[0, shade(c, -0.1)], [0.22, shade(c, 0.36)], [0.45, c], [0.8, shade(c, -0.36)], [1, shade(c, -0.5)]]), stroke: look.edge, width: 1.3 });
    const ribs = range(Math.floor((L - r) / gap), (i) => { const x = r * 0.4 + i * gap; return cubic([x + r * 0.55, -r * 1.12], [x + r * 0.3, -r * 0.5], [x + r * 0.1, r * 0.5], [x - r * 0.1, r * 1.12], 8); }); g.line(ribs, { stroke: look.edge, thick: r * 0.36 }).line(ribs, { stroke: shade(c, 0.12), thick: r * 0.24 }).line(ribs.map((q) => q.slice(1, 5).map((p) => add(p, [-r * 0.05, 0]))), { stroke: shade(c, 0.6), thick: r * 0.08 }); });
}
/** A glass thread lying from a to b in the glue. r: radius. gaps: [[from, to], ...] distances along it where it is broken. back: 0 at the front, 1 deep in the glue. */
export function fiber(g, look, { a, b, r = 5.4, gaps = [], back = 0 }) {
  const L = dist(a, b), d = unit(sub(b, a)), c = mix(mix(look.glass, look.spark, 0.42), look.resin, 0.72 * back), runs = []; let s = 0; for (const [p, q] of [...gaps].sort((x, y) => x[0] - y[0])) { if (p > s) runs.push([s, p]); s = Math.max(s, q); } if (s < L) runs.push([s, L]);
  const m = perp(d), up = m[1] < 0 ? 1 : -1, at = (u, v) => add(add(a, d, u), m, v * up), dark = mix(look.bottle, look.resin, 0.15 + 0.7 * back), bar = (p, q, v, w, stroke) => g.line([at(p + g.px, r * v), at(q - g.px, r * v)], { stroke, thick: r * w, cap: "butt" });
  for (const [p, q] of runs) { g.line([at(p, 0), at(q, 0)], { stroke: back ? mix(look.edge, look.resin, 0.6 * back) : look.edge, thick: 2 * r + 2 * g.px, cap: "butt" }); bar(p, q, 0, 2, mix(c, dark, 0.62)); bar(p, q, 0.16, 1.62, mix(c, dark, 0.26)); bar(p, q, 0.3, 1.05, c); if (r / g.px > 2.5 && back < 0.7) bar(p, q, 0.5, 0.3, look.spark); } return g;
}

// ---- 7. Tempered glass
/** What tempered glass feels at a depth z, 0 at one face and 1 at the other: 1 is the full squeeze of its skin, 0 is reached 21 percent of the way in, and the middle is pulled half as hard, -0.5. */
export const temper = (z) => 6 * z * z - 6 * z + 1;
/** The gravel a tempered layer breaks into: [{ p, shape, i }], its cells filling box [x, y, w, h] exactly. size: across one crumb. */
export const crumbs = ({ box: [x, y, w, h], size = 28, seed = 1 }) => keep(["cr", x, y, w, h, size, seed].join(), () => {
  const nx = Math.round(w / size), ny = Math.max(2, Math.round(h / size)), sx = w / nx, sy = h / ny, c = (i, j) => [x + (i + 0.5 + 0.36 * spread(i + j * 97, seed)) * sx, y + (j + 0.5 + 0.36 * spread(i + j * 97, seed + 1)) * sy];
  return range(nx * ny, (k) => { const i = k % nx, j = Math.floor(k / nx), p = c(i, j); let s = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { if ((!a && !b) || i + a < 0 || i + a >= nx || j + b < 0 || j + b >= ny) continue; const q = c(i + a, j + b), m = P(p, q, 0.5), n = sub(q, p), f = (v) => dot(sub(v, m), n); s = s.flatMap((v, e) => { const u = s[(e + 1) % s.length], fv = f(v), fu = f(u); return [...(fv <= 0 ? [v] : []), ...(fv < 0 !== fu < 0 ? [P(v, u, fv / (fv - fu))] : [])]; }); }
    return { p, shape: s, i: k }; }); });
/** One crumb of glass: blunt, thick, dark green at its edges. free 0-1: 0 still fits its neighbors, 1 stands clear of them. at and rot move it away from its place. */
export function crumb(g, look, { p, shape, i }, { free = 1, at = p, rot = 0, alpha: a = 1 } = {}) {
  const k = 1 - 0.1 * free, s = shape.map((v) => sub(v, p).map((q) => q * k)), top = s.map((v) => [v[0] * 0.66 - 1.2, v[1] * 0.66 - 1.6]); return g.with({ at, rot, alpha: a }, () => { const l = hash(i, 51), sun = [Math.cos(-2.3 - rot), Math.sin(-2.3 - rot)];
    g.poly(s, { fill: mix(look.bottle, look.glass, 0.5 + 0.25 * l), stroke: look.edge, width: 1.1 }); if (Math.abs(s[0][0] - s[1][0]) + Math.abs(s[0][1] - s[1][1]) > 5 * g.px || s.length > 3) for (let e = 0; e < s.length; e++) { const u = s[e], v = s[(e + 1) % s.length], m = unit(P(u, v, 0.5)); g.poly([u, v, top[(e + 1) % s.length], top[e]], { fill: ramp([mix(look.bottle, look.glass, 0.25), mix(look.bottle, look.glass, 0.7), look.spark], clamp(0.5 + 0.55 * dot(m, sun))) }); }
    g.poly(top, { fill: mix(look.glass, look.spark, 0.25 + 0.5 * l), alpha: 0.95 }); });
}

// ---- 8. Small things
/** Steel wire along any points. thick: its real thickness. color: look.copper for copper. */
export const wire = (g, look, pts, { thick = 12, color = look.steel } = {}) => g.line(pts, { stroke: look.edge, thick: thick + 2.6 * g.px, join: "round" }).line(pts, { stroke: shade(color, -0.36), thick, join: "round" }).line(pts.map((p) => add(p, [-thick * 0.09, -thick * 0.1])), { stroke: color, thick: thick * 0.66, join: "round" }).line(pts.map((p) => add(p, [-thick * 0.19, -thick * 0.22])), { stroke: shade(color, 0.6), thick: thick * 0.2, join: "round" });
/** The path of a paper clip, about 48 wide and 170 high, its top bend at the origin: points for wire(). open: degrees its inner loop has been bent out of the way at that top bend, 0 to 180. thick 5 suits it at this size.
 *  size: scale. The top bend is where it bends, and where it breaks. */
export function clip({ at = [0, 0], size = 1, open = 0, rot = 0 } = {}) {
  let p = [24, 34], h = Math.PI / 2; const out = [p], go = (L) => { p = polar(L, h, p); out.push(p); }, bend = (r, deg) => { const n = Math.max(2, Math.round(Math.abs(deg) / 8)), a = rad(deg) / n; for (let i = 0; i < n; i++) { h += a / 2; p = polar(2 * r * Math.sin(Math.abs(a) / 2), h, p); h += a / 2; out.push(p); } };
  go(106); bend(24, 180); go(121); bend(19, 180 - open); go(100); bend(14, 180); go(74); const c = [-5, 0]; return out.map((q) => { const v = sub(q, c), k = Math.cos(rot), s = Math.sin(rot); return [at[0] + size * (v[0] * k - v[1] * s), at[1] + size * (v[0] * s + v[1] * k)]; });
}
/** Water. r: radius. sit 0-1: 0 is a falling drop with its point up, 1 lies on something flat with its foot at `at`. wide: stretches a lying drop. */
export function drop(g, look, { at = [0, 0], r = 20, sit = 0, wide = 1, alpha: a = 1 }) {
  const shape = sit ? through([[-r * 1.25 * wide, 0], [-r * 1.18 * wide, -r * 0.34], [-r * 0.62 * wide, -r * 0.84], [0, -r * 0.98], [r * 0.62 * wide, -r * 0.84], [r * 1.18 * wide, -r * 0.34], [r * 1.25 * wide, 0]], 8) : [...cubic([0, -r * 1.75], [r * 0.2, -r * 1.1], [r * 0.99, -r * 0.62], [r, 0], 12), ...range(17, (i) => polar(r, (Math.PI * i) / 16)), ...cubic([-r, 0], [-r * 0.99, -r * 0.62], [-r * 0.2, -r * 1.1], [0, -r * 1.75], 12)], c = look.water;
  return g.with({ at, alpha: a }, () => { g.poly(shape, { fill: g.linear([-r, -r], [r, r * 0.8], [[0, alpha(shade(c, 0.12), 0.9)], [0.6, alpha(shade(c, 0.35), 0.75)], [1, alpha(shade(c, 0.7), 0.85)]]), stroke: look.edge, width: 1.2 }); g.line(sit ? cubic([-r * 0.95 * wide, -r * 0.36], [-r * 0.8 * wide, -r * 0.6], [-r * 0.5 * wide, -r * 0.76], [-r * 0.2 * wide, -r * 0.82], 10) : range(9, (i) => polar(r * 0.72, Math.PI * (0.86 + i * 0.045))), { stroke: look.spark, thick: r * 0.13, alpha: 0.95 }); });
}
/** The color of something hot, from the color it has when cold. celsius: under 500 it doesn't glow, 700 is dark red, 900 orange, 1,200 pale yellow. Returns { color, glow }: give glow (0 to 1) to g.glow with look.fire. */
export const hot = (look, color, celsius) => { const k = clamp((celsius - 480) / 720), red = mix(look.squeeze, look.carbon, 0.42), full = ramp([red, red, mix(look.squeeze, look.fire, 0.12), look.fire, mix(look.fire, look.spark, 0.55), look.spark], k); return { color: mix(color, full, smooth(k / 0.22)), glow: k }; };

const POSE = {
  press: { wrist: [-128, -100], arm: [-0.79, -0.61], wide: [31, 40], back: [[[18, -52], [52, -53], [84, -42], [110, -21], [126, -5], [122, 2], [110, 1], [96, -8], [70, -20], [30, -20]]],
    body: [[-210, -125], [-134, -68], [-108, -48], [-93, -28], [-78, -8], [-52, 0], [-14, 1], [14, 0], [30, -9], [46, -17], [64, -15], [82, -6], [98, 1], [110, 1], [116, -5], [110, -15], [94, -28], [74, -41], [48, -49], [18, -56], [-22, -68], [-62, -84], [-92, -102], [-122, -126], [-172, -173]],
    front: [{ fill: [[-72, -44], [-44, -38], [-16, -20], [8, 0], [26, 16], [31, 26], [22, 31], [6, 26], [-20, 12], [-46, 2], [-70, -10], [-82, -28]], line: [[-60, -47], [-44, -38], [-16, -20], [8, 0], [26, 16], [31, 26], [22, 31], [6, 26], [-20, 12], [-46, 2], [-64, -5]] }],
    nails: [[[17, 14], [25, 19], [28, 25]], [[99, -21], [107, -14], [111, -8]]], marks: [[[66, -39], [70, -33], [69, -27]], [[-14, -8], [-8, -12], [-4, -16]], [[-96, -86], [-90, -76], [-88, -66]], [[-20, -60], [6, -54], [24, -50]]], shade: [[-210, -125], [-108, -48], [-78, -8], [-14, 1], [30, -9], [30, -20], [-10, -14], [-56, -18], [-88, -52], [-190, -132]] },
  pinch: { wrist: [172, 8], arm: [0.95, 0.31], wide: [31, 40], back: [[[96, 34], [70, 26], [50, 30], [44, 42], [54, 52], [84, 56], [112, 52]], [[92, 14], [58, 8], [40, 14], [34, 27], [44, 38], [72, 41], [104, 40]]],
    body: [[238, 62], [150, 38], [122, 42], [96, 38], [74, 14], [60, -18], [46, -34], [34, -30], [22, -14], [12, -2], [1, -1], [-3, -9], [4, -26], [18, -50], [34, -62], [56, -64], [86, -60], [116, -48], [150, -34], [258, 3]],
    front: [{ fill: [[122, -2], [96, 2], [66, 4], [38, 1], [14, 0], [0, 4], [-3, 11], [6, 17], [30, 21], [58, 28], [88, 34], [116, 34]], line: [[108, 0], [96, 2], [66, 4], [38, 1], [14, 0], [0, 4], [-3, 11], [6, 17], [30, 21], [58, 28], [88, 34], [106, 36]] }],
    nails: [[[2, -18], [-1, -11], [2, -5]], [[2, 7], [10, 5], [18, 7]]], marks: [[[22, -44], [26, -36], [24, -30]], [[38, 8], [42, 13], [41, 18]], [[84, -52], [98, -46], [108, -38]]], shade: [[238, 62], [150, 38], [122, 42], [96, 38], [110, 24], [150, 22], [244, 44]] },
};
/** A hand with a cream sleeve, about 130 from fingertips to wrist, the same one Mechanics uses. pose "pinch": finger and thumb close on something thin at `at`, the arm comes from the right.
 *  pose "press": palm down, thumb and fingers resting at `at`, the arm comes from the upper left. flip: mirror it, for the other hand. scale, rot, sleeve (its length). Draw what it holds first. */
export function hand(g, look, { at, pose = "pinch", rot = 0, scale = 1, flip = false, sleeve: long = 420, alpha: al = 1, color = look.skin }) {
  const H = POSE[pose], curve = (p, closed) => through(p, 7, closed), pen = { stroke: look.edge, width: 1.4 }, dark = shade(color, -0.2), n = perp(H.arm), out = (d, v) => add(add(H.wrist, H.arm, d), n, v), end = Math.max(110, long), cloth = look.cream, dim = shade(cloth, -0.24);
  return g.with({ at, rot, scale: [flip ? -scale : scale, scale], alpha: al }, () => {
    for (const b of H.back) g.poly(curve(b, true), { fill: dark, ...pen }); const body = curve(H.body, true); g.poly(body, { fill: color, ...pen }); g.with({ clip: body }, () => g.poly(curve(H.shade, true), { fill: dark, alpha: 0.75 }));
    for (const f of H.front) g.poly(curve(f.fill, true), { fill: color }).line(curve(f.line), pen);
    g.line(H.nails.map((l) => curve(l)), { stroke: shade(color, 0.55), width: 2.2 }).line([...H.nails, ...H.marks].map((l) => curve(l)), { stroke: shade(color, -0.5), width: 0.9 });
    const e = 46, c = H.wide[1], low = n[1] > 0 ? 1 : -1, hem = (d, a, b) => range(7, (i) => out(d - 5 * Math.sin((Math.PI * i) / 6), lerp(a, b, i / 6))), cuff = [out(e, -c - 5), ...hem(e, -c - 5, c + 5), out(e + 44, c + 6), ...hem(e + 44, c + 6, -c - 6)];
    g.poly([out(e + 20, -c), out(end, -c * 1.45), out(end, c * 1.45), out(e + 20, c)], { fill: cloth, ...pen }).poly([out(e + 20, low * c), out(end, low * c * 1.45), out(end, low * c * 0.5), out(e + 20, low * c * 0.3)], { fill: dim });
    g.line(range(clamp(Math.floor((end - e - 60) / 70), 0, 4), (i) => { const d = e + 70 + i * 70, k = i % 2 ? 1 : -1; return curve([out(d, k * c * 1.02), out(d + 22, k * c * 0.5), out(d + 54, k * c * 0.1)]); }), { stroke: shade(cloth, -0.5), width: 1 });
    g.poly(cuff, { fill: cloth, ...pen }); g.with({ clip: cuff }, () => g.poly([out(e - 9, low * c * 0.35), out(e + 50, low * c * 0.35), out(e + 50, low * (c + 9)), out(e - 9, low * (c + 9))], { fill: dim }).line([[out(e + 1, -c), out(e + 1, c)], [out(e + 36, -c), out(e + 36, c)]], { stroke: shade(cloth, -0.5), width: 0.9, dash: [4, 3] })); g.poly(cuff, pen);
  });
}
