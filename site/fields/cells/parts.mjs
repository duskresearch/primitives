// Objects shared by the drawings of Cells. Flat drawing (g), lit from the upper left, with a fine dark outline.
//
// Scales. Molecules: 24 units = 1 nanometer (NM), so DNA, the cell's skin, gates, proteins and water fit together at true size.
// Cells: r 150 is a cell that fills a page. Animals are drawn in their own size, given as `size`, the length or wingspan in units.
// Points are [x, y], y runs down. Every part takes `at` and most take `rot` (radians) and `alpha`.
import { TAU, add, clamp, cubic, dist, hash, lerp, mod, noise2, perp, phase, polar, range, ring, smooth, spread, sub, through, unit } from "../../engine/math.mjs";
import { alpha as see, mix, shade } from "../../engine/color.mjs";

export const NM = 24;

// ---- Tools -------------------------------------------------------------------------------------------------------------------
/** True when page box [x0, y0, x1, y1] can be seen. Use it to skip what is off the screen. */
export const near = (env, x0, y0, x1, y1) => env.view[0] < x1 && env.view[2] > x0 && env.view[1] < y1 && env.view[3] > y0;
/** True when a point is inside a closed shape. Cheaper than a clip when you only need to leave some things out. */
export const within = (pts, p) => { const x = p[0], y = p[1]; let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const A = pts[i], B = pts[j]; if (A[1] > y !== B[1] > y && x < ((B[0] - A[0]) * (y - A[1])) / (B[1] - A[1]) + A[0]) on = !on; } return on; };
/** A line you can travel along: { pts, L: its length, at(d): { p, dir } }. Give it points; use through() first for a smooth one. */
export function track(pts) {
  const run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + dist(pts[i - 1], pts[i]));
  return { pts, L: run.at(-1), at(d) { let a = 0, b = pts.length - 1; while (b - a > 1) { const m = (a + b) >> 1; run[m] <= d ? (a = m) : (b = m); } const u = (d - run[a]) / (run[b] - run[a] || 1), p = pts[a], q = pts[b]; return { p: [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], dir: unit(sub(q, p)) }; } };
}
/** A smooth line down from a to b that leaves and arrives upright, the way a line of descent runs. */
export const fall = (a, b, bend = 0.5, n = 40) => cubic(a, [a[0], lerp(a[1], b[1], bend)], [b[0], lerp(b[1], a[1], bend)], b, n);
// where the light comes from, in the coordinates being drawn in now, so turned objects are still lit from the upper left
const sun = (g) => { const M = g.ctx.getTransform(), k = Math.hypot(M.a, M.b) || 1, d = Math.sign(M.a * M.d - M.b * M.c) || 1; const x = -0.6, y = -0.8; return [(x * M.a + y * M.b) / k, ((-x * M.b + y * M.a) / k) * d]; };
const bounds = (pts) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return [a, b, c, d]; };
/** Any closed shape as a rounded soft solid: light at the upper left, shade at the lower right, a dark outline. deep: width of the shading, 0 for none. */
export function wax(g, look, pts, color, o = {}) {
  const { edge = look.edge, width = 1.1, gloss = 1, alpha: a = 1 } = o, [x0, y0, x1, y1] = bounds(pts), S = Math.min(x1 - x0, y1 - y0), deep = o.deep ?? S * 0.16, L = sun(g), m = [(x0 + x1) / 2, (y0 + y1) / 2], R = Math.hypot(x1 - x0, y1 - y0) / 2, off = (k) => pts.map((p) => add(p, L, k));
  return g.with({ alpha: a }, () => {
    g.poly(pts, { fill: g.linear(add(m, L, R), add(m, L, -R), [[0, shade(color, 0.22 * gloss)], [0.45, color], [1, shade(color, -0.2)]]) });
    if (deep && S > 11 * g.px) g.with({ clip: pts }, () => {
      const c = off(deep * 0.55); g.line([...c, c[0]], { stroke: shade(color, -0.42), thick: deep * 1.5, alpha: 0.26 }); const e = off(deep * 0.2); g.line([...e, e[0]], { stroke: shade(color, -0.5), thick: deep * 0.6, alpha: 0.2 });
      const h = off(-deep * 0.75); g.line([...h, h[0]], { stroke: shade(color, 0.7), thick: deep * 0.8, alpha: 0.42 * gloss });
    });
    if (edge) g.poly(pts, { stroke: edge, width });
  });
}
/** A soft round tube along points: chromosomes, stems, fingers. thick is its full width. bands: spacing of darker stripes across it. */
export function tube(g, look, pts, thick, color, o = {}) {
  const { edge = look.edge, width = 1.1, bands = 0, seed = 0, cap = "round", alpha: a = 1 } = o, L = sun(g), off = (k) => pts.map((p) => add(p, L, thick * k));
  if (pts.length < 2) return g;
  return g.with({ alpha: a }, () => {
    if (edge) g.line(pts, { stroke: edge, thick: thick + 2 * width * g.px, cap });
    g.line(pts, { stroke: shade(color, -0.26), thick, cap }); g.line(off(0.07), { stroke: color, thick: thick * 0.8, cap });
    if (bands) { const T = track(pts), m = []; for (let d = bands * 0.6, i = 0; d < T.L; d += bands * (0.7 + 0.9 * hash(i, seed)), i++) { const q = T.at(d), n = perp(q.dir), w = thick * 0.47; m.push([add(q.p, n, -w), add(add(q.p, q.dir, bands * 0.12), n, 0), add(q.p, n, w)]); } g.line(m, { stroke: shade(color, -0.45), thick: bands * 0.3, alpha: 0.42, cap: "butt" }); }
    if (thick > 4 * g.px) { g.line(off(0.2), { stroke: shade(color, 0.38), thick: thick * 0.28, alpha: 0.62, cap }); g.line(off(0.27), { stroke: shade(color, 0.85), thick: thick * 0.09, alpha: 0.7, cap }); }
  });
}
/** Balls packed into one lumpy body with a single outline, the way proteins are drawn. list: [[x, y, r, color?], ...], back to front. */
export function lumps(g, look, list, color, o = {}) {
  const { edge = look.edge, width = 1.1, alpha: a = 1 } = o, L = sun(g);
  return g.with({ alpha: a }, () => {
    if (edge) for (const [x, y, r] of list) g.circle([x, y], r + width * g.px, { fill: edge });
    for (const [x, y, r, c = color] of list) g.circle([x, y], r, { fill: r < 3 * g.px ? c : g.radial([x, y], r * 1.05, [[0, shade(c, 0.34)], [0.4, shade(c, 0.1)], [0.75, c], [1, shade(c, -0.3)]], [x + L[0] * r * 0.42, y + L[1] * r * 0.42]) });
  });
}
const blob = (r, seed, k = 0.08, n = 26) => range(n, (i) => polar(r * (1 + k * noise2(Math.cos((i / n) * TAU) * 1.4 + 9, Math.sin((i / n) * TAU) * 1.4 + 9, seed)), (i / n) * TAU));

// ---- DNA ---------------------------------------------------------------------------------------------------------------------
/** Real proportions: half a width of 1 nm, one letter every 0.34 nm, 10.5 letters to a turn. */
export const DNA = { r: NM, rise: 0.34 * NM, turn: 10.5, pitch: 0.34 * NM * 10.5 };
export const PAIR = { A: "T", T: "A", G: "C", C: "G" };
/** The four letters always have these colors. A fits T with a point, G fits C with a round knob. */
export const baseColor = (look, b) => ({ A: look.wheat, T: look.teal, G: mix(look.stain, look.cream, 0.34), C: look.cream })[b];
export const SEQ = "ATGCCTAGGATCTTACGGACTGCATTCAGGCTAACGTTGACCTAGCATGGTCAATCGTACTTGCAGATCCGATAGCTTGACGTCAGG";
/** The letter at place i. */
export const letterAt = (i, seq = SEQ) => seq[mod(i, seq.length)];
/** One letter as a key: a at the strand, b where it meets its partner, h half its height. The end of each letter fits only its partner. */
export function letterKey(g, look, base, a, b, h, o = {}) {
  const { dim = 0, color = baseColor(look, base), text = false, alpha: al = 1, width = 0.9 } = o, L = dist(a, b); if (L < 0.3) return g;
  const u = unit(sub(b, a)), n = perp(u), q = (x, y) => add(add(a, u, x), n, y), d = Math.min(h * 1.05, L * 0.45), e = L - h * 0.1;
  const end = base === "A" ? [q(e, -h), q(e + d, 0), q(e, h)] : base === "T" ? [q(e, -h), q(e - d, 0), q(e, h)] : range(9, (i) => { const t = -Math.PI / 2 + (i / 8) * Math.PI, s = base === "G" ? 1 : -1; return q(e + s * d * 0.8 * Math.cos(t), h * 0.86 * Math.sin(t)); });
  const c = dim ? mix(color, look.edge, dim) : color, body = base === "A" || base === "T" ? [q(0, -h), ...end, q(0, h)] : [q(0, -h), q(e, -h), ...end, q(e, h), q(0, h)];
  g.poly(body, { fill: c, stroke: look.edge, width, alpha: al });
  if (h > 2.4 * g.px) g.line([q(1, -h * 0.55), q(L * 0.72, -h * 0.55)].map((p) => p), { stroke: shade(c, 0.6), thick: h * 0.34, alpha: 0.55 * al, cap: "butt" });
  if (text && h > 4.6 * g.px) g.type(base, q(L * 0.42, 0), h * 1.55, { fill: base === "C" || base === "A" ? look.edge : look.cream, weight: 600, font: '"Libre Franklin", Arial, sans-serif', alpha: al });
  return g;
}
/** DNA along a line, a right-handed double helix in true proportion. line: a track.
 *  r: half its width, a number or a function of distance (it can swell from a hair to a rope). from, to: which stretch to draw.
 *  flat(d): 0 twisted, 1 unrolled into a ladder so the letters can be read. side: 1 puts strand a on the left of a line that runs down, -1 on the right.
 *  a, b: colors of the two strands. aFrom, bFrom: distance where each begins, so a strand can stand alone until its partner is built.
 *  seq and start: the letters, and which one comes first. wrong: { i: letter } puts a letter that doesn't fit into strand b, painted soot.
 *  text: print the letters when they are big enough. wire: up to this distance both strands are drawn as one line. It gets simpler by itself when it is small. */
export function duplex(g, look, o) {
  const { line, from = 0, a = look.line, b = mix(look.line, look.cream, 0.5), aFrom = -1, bFrom = -1, aTo = 1e9, bTo = 1e9, side = 1, phase: ph = 0, seq = SEQ, start = 0, wrong = {}, text = true, wire: single = -1, alpha: al = 1, keys = true } = o;
  const to = o.to ?? line.L, R = typeof o.r === "function" ? o.r : () => o.r ?? DNA.r, F = o.flat ?? (() => 0), view = g.env.view, home = side > 0 ? 0 : Math.PI, rungs = [], pts = [], M = 3;
  for (let d = 0, w = ph, i = 0; d <= to + 1 && i < 4000; i++) {
    const r = Math.max(0.15, R(d)), step = r * 0.34;
    for (let k = 0; k < M; k++) {
      const D = d + (step * k) / M, f = F(D), W = w + ((TAU / DNA.turn) * (1 - f) * k) / M;
      if (D < from - step || D > to) continue;
      const { p, dir } = line.at(D); if (o.cull !== false && (p[0] < view[0] - r * 4 || p[0] > view[2] + r * 4 || p[1] < view[1] - r * 4 || p[1] > view[3] + r * 4)) { if (pts.length && pts.at(-1)) pts.push(null); continue; }
      const goal = Math.round((W - home) / TAU) * TAU + home, A = lerp(W, goal, smooth(f)), B = A + lerp(2.5, Math.PI, smooth(f)), n = perp(dir), q = { d: D, r, i, f, p, a: add(p, n, r * Math.cos(A)), b: add(p, n, r * Math.cos(B)), za: -Math.sin(A), zb: -Math.sin(B) };
      pts.push(q); if (k === 1) rungs.push(q);
    }
    w += (TAU / DNA.turn) * (1 - F(d)); d += step;
  }
  if (!pts.length) return g;
  const px = g.px, size = Math.max(...pts.map((q) => (q ? q.r : 0))) / px, thin = (q) => q.r < 2.4 * px || q.d < single;
  return g.with({ alpha: al }, () => {
    // no thicker than a hair: one line in the color of strand a
    let run = []; const hair = [], stop = () => { if (run.length > 1) hair.push(run); run = []; };
    for (const q of pts) { if (q && thin(q)) run.push(q); else { if (q && run.length) run.push(q); stop(); } } stop();
    const wire = hair.flatMap((h) => { const k = Math.abs(h[0].r - h.at(-1).r) < 0.1 * h[0].r ? h.length : 6; return range(Math.ceil((h.length - 1) / k), (j) => [h.slice(j * k, j * k + k + 1).map((q) => q.p), Math.max(1.5 * px, 1.7 * h[Math.min(h.length - 1, j * k)].r)]); });
    for (const [q, w] of wire) g.line(q, { stroke: look.edge, thick: w + 1.3 * px }); for (const [q, w] of wire) g.line(q, { stroke: a, thick: w });
    if (size < 2.4) return;
    // a strand is painted in runs, those behind first, then the letters, then those in front
    const strand = (key, z, lo, hi, color, front) => {
      const runs = []; let cur = [];
      const cut = () => { if (cur.length > 1) runs.push(cur); cur = []; };
      pts.forEach((q) => { if (!q || q.d < lo || q.d > hi || thin(q)) return cut(); const on = front ? q[z] > -0.05 : q[z] <= 0.12; if (on) cur.push(q); else { if (cur.length && front) cur.push(q); cut(); } }); cut();
      for (const run of runs) {
        const c = front ? color : mix(color, look.edge, 0.22), P = run.map((q) => q[key]), even = Math.abs(run[0].r - run.at(-1).r) < run[0].r * 0.04, step = even ? P.length : 4, L = sun(g), segs = [];
        for (let j = 0; j < P.length - 1; j += step) { const R = run[Math.min(run.length - 1, j + (even ? 0 : 2))].r; segs.push([P.slice(j, j + step + 1), Math.max(R * 0.3, Math.min(R * 0.46, 1.7 * px)), 2 * px * Math.min(1, R / px / 9)]); }
        for (const [q, w, o] of segs) g.line(q, { stroke: look.edge, thick: w + o });
        for (const [q, w] of segs) g.line(q, { stroke: shade(c, -0.12), thick: w });
        if (size > 9) { for (const [q, w] of segs) g.line(q.map((p) => add(p, L, w * 0.12)), { stroke: shade(c, front ? 0.12 : 0), thick: w * 0.62 }); if (front) for (const [q, w] of segs) g.line(q.map((p) => add(p, L, w * 0.24)), { stroke: shade(c, 0.6), thick: w * 0.16 }); }
      }
    };
    strand("a", "za", aFrom, aTo, a, false); strand("b", "zb", bFrom, bTo, b, false);
    if (keys && size > 4) for (const q of rungs) { if (q.r < 4 * px) continue;
      const hasA = q.d >= aFrom && q.d <= aTo, hasB = q.d >= bFrom && q.d <= bTo, x = letterAt(q.i + start, seq), bad = wrong[q.i], y = bad ?? PAIR[x], fa = x === "A" || x === "G" ? 0.56 : 0.44, j = add(q.a, sub(q.b, q.a), fa), h = q.r * 0.34 * 0.37, dimA = q.za < 0 ? 0.24 : 0.02, dimB = q.zb < 0 ? 0.24 : 0.02;
      if (q.r < 9 * px) { if (hasA) g.line([q.a, j], { stroke: mix(baseColor(look, x), look.edge, dimA), thick: h * 1.9, cap: "butt" }); if (hasB) g.line([q.b, j], { stroke: bad ? look.soot : mix(baseColor(look, y), look.edge, dimB), thick: h * 1.9, cap: "butt" }); continue; }
      const A = () => hasA && letterKey(g, look, x, q.a, j, h, { dim: dimA, text: text && q.f > 0.9 }), B = () => hasB && letterKey(g, look, y, q.b, bad ? add(j, sub(q.b, q.a), 0.1) : j, h, { dim: bad ? 0 : dimB, color: bad ? look.soot : undefined, text: text && q.f > 0.9 });
      q.za > q.zb ? (B(), A()) : (A(), B());
    }
    strand("a", "za", aFrom, aTo, a, true); strand("b", "zb", bFrom, bTo, b, true);
  });
}
/** Three lines for a fork at `at`: the old double strand comes down to it, and two new ones leave. All three start at the fork.
 *  up: length above. down: how far below. spread: how far the two end up from the middle. Draw them with duplex(); see forked(). */
export function forkLines({ at, up = 500, down = 600, spread: s = 150 }) {
  const leg = (k) => track([...cubic(at, add(at, [0, down * 0.21]), add(at, [k * s, down * 0.19]), add(at, [k * s, down * 0.52]), 48), add(at, [k * s, down])]);
  return { at, up: track([add(at, [0, -up]), at]), left: leg(-1), right: leg(1) };
}
/** DNA being copied, drawn from forkLines(). The left copy keeps the red strand, the right copy keeps the plum one, and each gets a pale new partner.
 *  gap: how far from the fork the new partners stop (110 when copying is under way, more when it has only begun). to: how far down the copies are drawn.
 *  r: half the width of the copies, a number or a function of distance. parent: false leaves out the uncopied part, so you can draw your own.
 *  ladder: how far down the copies stay unrolled. calm: the same, above the fork. wrong: { 20: "G" } puts a letter that doesn't fit into the left copy. */
export function forked(g, look, { lines, r = DNA.r, gap = 110, to, ladder = 190, calm = 190, wrong, start = 0, parent = true, alpha: a = 1, text = true }) {
  const R = typeof r === "number" ? r : DNA.r, top = parent ? Math.round(lines.up.L / (R * 0.34)) : 0, light = (c) => mix(c, look.cream, 0.5), child = { r, to, start: start + top, flat: (d) => 1 - phase(d, ladder, ladder + 120), bFrom: gap, alpha: a, text };
  duplex(g, look, { ...child, line: lines.right, side: -1, a: look.stain, b: light(look.stain), seq: [...SEQ].map((c) => PAIR[c]).join("") });
  duplex(g, look, { ...child, line: lines.left, side: 1, a: look.line, b: light(look.line), wrong });
  return parent ? duplex(g, look, { line: lines.up, r: R, start, side: 1, a: look.line, b: look.stain, flat: (d) => phase(d, lines.up.L - calm, lines.up.L - calm * 0.45), alpha: a, text }) : g;
}
/** A single strand with its letters sticking out to one side: a message copied off the DNA. side as in duplex. color defaults to a pale red. */
export const strand = (g, look, o) => duplex(g, look, { a: mix(look.line, look.cream, 0.42), flat: () => 1, bFrom: 1e9, ...o });
/** A line of descent from a to b, parent to child. on: true is the line we follow (red), false is any other (plum). wide: its width in units. */
export function descent(g, look, a, b, { on = false, wide = 5, bend = 0.5, alpha: al = 1, color = on ? look.line : look.stain, pts = fall(a, b, bend) } = {}) {
  return g.with({ alpha: al }, () => { g.line(pts, { stroke: look.edge, thick: wide + 1.6 * g.px }); g.line(pts, { stroke: color, thick: wide }); if (wide > 3 * g.px) g.line(pts.map((p) => add(p, [-0.22, -0.1], wide)), { stroke: shade(color, 0.5), thick: wide * 0.2, alpha: 0.7 }); });
}

// ---- Cells -------------------------------------------------------------------------------------------------------------------
/** The outline of a cell as it divides along x. neck: 1 a round cell, 0 two cells touching. Volume stays the same.
 *  Returns { r: radius of each lobe, c: the lobes sit at [-c, 0] and [c, 0], w: half the width of the neck, shape: outline points }. */
export function dividing(R, neck = 1, wob = 0.012, seed = 3) {
  const W = clamp(neck, 0.0, 0.9995), r = R * lerp(1, 0.794, smooth(1 - W)), P = lerp(0.13, 1.1, W ** 1.5), c = r * Math.sqrt(1 - W * W + 2 * P * (1 - W)), w = W * r, q = P * r, h = w + q, al = Math.atan2(h, -c), b = Math.atan2(-h, c), out = [];
  for (let i = 0; i <= 48; i++) out.push(add([c, 0], polar(r, lerp(-al, al, i / 48))));
  for (let i = 1; i < 24; i++) out.push(add([0, h], polar(q, lerp(b, -Math.PI - b, i / 24))));
  for (let i = 0; i <= 48; i++) out.push(add([-c, 0], polar(r, lerp(Math.PI - al, Math.PI + al, i / 48))));
  for (let i = 1; i < 24; i++) out.push(add([0, -h], polar(q, lerp(Math.PI + b, -b, i / 24))));
  return { r, c, w, shape: out.map(([x, y]) => { const k = 1 + wob * noise2(x / R * 2.2 + 5, y / R * 2.2 + 5, seed); return [x * k, y * k]; }) };
}
/** The jelly and skin of a cell, any outline. r: its rough radius, for the weight of the skin. inside(g): draw what it holds, clipped to it.
 *  mark: 0 to 1 fills it with dark pigment, for a cell that carries the change. Below about 40 pixels it draws itself more simply, so you can show dozens. */
export function cellBody(g, look, shape, { r, color = look.jelly, inside, seed = 0, shadow = true, grain = 1, mark = 0, rim = 0.05 } = {}) {
  const [x0, y0, x1, y1] = bounds(shape), m = [(x0 + x1) / 2, (y0 + y1) / 2], L = sun(g), R = Math.hypot(x1 - x0, y1 - y0) / 2, base = mark ? mix(color, mix(look.bark, look.stain, 0.3), mark * 0.62) : color, wall = mark ? mix(look.skin, look.soot, mark * 0.62) : look.skin, t = r * rim, loop = [...shape, shape[0]], small = r < 42 * g.px;
  if (shadow) for (const [k, a] of small ? [[0.1, 0.18]] : [[0.13, 0.07], [0.09, 0.09], [0.05, 0.12]]) g.poly(shape.map((p) => add(p, L, -r * k)), { fill: look.shadow, alpha: a });
  g.poly(shape, { fill: g.linear(add(m, L, R), add(m, L, -R), [[0, shade(base, 0.42)], [0.5, base], [1, shade(base, -0.13)]]) });
  g.with({ clip: shape }, () => {
    for (const [k, a] of small ? [[0.26, 0.2]] : [[0.34, 0.07], [0.22, 0.1], [0.12, 0.16]]) g.line(loop, { stroke: wall, thick: r * k * 2, alpha: a });
    if (grain && r > 60 * g.px) { const n = Math.min(520, (r / g.px) * 1.6), dots = [], pale = []; for (let i = 0; i < n; i++) { const p = [lerp(x0, x1, hash(i, seed + 40)), lerp(y0, y1, hash(i, seed + 41))]; (i % 3 ? dots : pale).push([p, add(p, [0.01, 0])]); } g.line(dots, { stroke: wall, thick: r * 0.013, alpha: 0.5 * grain }); g.line(pale, { stroke: look.cream, thick: r * 0.02, alpha: 0.7 * grain }); }
    if (mark && r > 12 * g.px) { const n = 90 * mark; for (let i = 0; i < n; i++) g.circle([lerp(x0, x1, hash(i, seed + 50)), lerp(y0, y1, hash(i, seed + 51))], r * lerp(0.018, 0.045, hash(i, seed + 52)), { fill: look.soot, alpha: 0.75 }); }
    inside?.(g); if (small) return g.line(loop, { stroke: wall, thick: t * 2.2 });
    const hi = shape.map((p) => add(p, L, -t * 1.7)); g.line([...hi, hi[0]], { stroke: look.cream, thick: t * 0.8, alpha: 0.5 }); const lo = shape.map((p) => add(p, L, t * 1.2)); g.line([...lo, lo[0]], { stroke: shade(wall, -0.3), thick: t * 1.4, alpha: 0.28 });
    g.line(loop, { stroke: wall, thick: t * 2 }); g.line(loop, { stroke: shade(wall, 0.4), thick: t * 0.9, alpha: 0.6 });
  });
  return g.poly(shape, { stroke: look.edge, width: r > 90 * g.px ? 1.4 : 1 });
}
/** The control room: a plum ball that holds the DNA. open: 0 to 1 fades its wall away, as happens before a cell divides.
 *  threads: false leaves out the faint DNA inside, for when you draw your own. */
export function nucleus(g, look, { at = [0, 0], r = 40, open = 0, seed = 1, threads = true } = {}) {
  if (open >= 0.99) return g; const c = mix(look.stain, look.jelly, 0.5);
  return g.with({ at, alpha: 1 - open }, () => {
    const s = blob(r, seed, 0.05, 40); wax(g, look, through(s, 3, true), c, { deep: r > 16 * g.px ? r * 0.3 : 0, gloss: 0.8, width: 1 });
    if (threads && r > 14 * g.px) g.with({ clip: s }, () => { for (let k = 0; k < 5; k++) g.line(through(range(9, (i) => polar(r * 0.86 * hash(i, seed + k * 7), TAU * hash(i, seed + 3 + k * 7))), 8), { stroke: look.stain, thick: r * 0.045, alpha: 0.45 }); });
    g.circle([r * 0.24, r * 0.2], r * 0.24, { fill: look.stain, alpha: 0.85 });
    if (r > 30 * g.px) g.poly(ring([0, 0], r * 0.9, 60), { stroke: look.cream, width: 1, alpha: 0.35 });
  });
}
const bean = (size) => { const L = size / 2, h = size * 0.23; return [...range(13, (i) => add([L - h, 0], polar(h, -Math.PI / 2 + (i / 12) * Math.PI))), ...range(13, (i) => add([-L + h, 0], polar(h, Math.PI / 2 + (i / 12) * Math.PI)))].map(([x, y]) => [x, y + (x * x) / size * 0.35 - h * 0.2]); };
/** A power station: a bean with a folded lining. size: its length. */
export function mitochondrion(g, look, { at, size = 30, rot = 0, color = look.wheat }) {
  return g.with({ at, rot }, () => {
    const L = size / 2, h = size * 0.23; wax(g, look, bean(size), color, { deep: h * 0.7, width: 0.9 });
    if (size > 16 * g.px) g.line(range(5, (i) => { const x = lerp(-L * 0.68, L * 0.68, i / 4), k = i % 2 ? 1 : -1, y = (x * x) / size * 0.35 - h * 0.2; return through([[x - size * 0.02, y + k * h * 0.86], [x - size * 0.03, y - k * h * 0.2], [x + size * 0.03, y - k * h * 0.2], [x + size * 0.02, y + k * h * 0.86]], 5); }), { stroke: shade(color, -0.42), thick: size * 0.028, alpha: 0.9 });
  });
}
/** Everything small that floats in a cell: n power stations and twice as many bubbles, kept between radius `inner` (a share of r) and `r`. at: middle. */
export function organelles(g, look, { at = [0, 0], r = 100, inner = 0.45, n = 7, seed = 0, from = 0, arc = TAU, scale = 1 }) {
  const small = r < 42 * g.px, beans = [], drops = [[], []], green = mix(look.teal, look.cream, 0.45); // small ones are drawn all at once
  for (let i = 0; i < n; i++) { const a = from + ((i + 0.5 + 0.5 * spread(i, seed)) / n) * arc, d = r * lerp(inner, 0.84, hash(i, seed + 1)), p = polar(d, a, at), size = r * 0.21 * scale * (0.8 + 0.4 * hash(i, seed + 2)), rot = a + 1.2 + spread(i, seed + 3) * 0.8, C = Math.cos(rot), S = Math.sin(rot); if (small) beans.push(bean(size).filter((_, j) => j % 2 === 0).map(([x, y]) => [p[0] + x * C - y * S, p[1] + x * S + y * C])); else mitochondrion(g, look, { at: p, size, rot }); }
  for (let i = 0; i < n * 2; i++) { const p = polar(r * lerp(inner, 0.88, hash(i, seed + 11)), from + hash(i, seed + 12) * arc, at), q = r * 0.028 * scale * (0.7 + hash(i, seed + 13)); if (small) drops[i % 3 ? 0 : 1].push(range(8, (j) => polar(q, (j / 8) * TAU, p))); else lumps(g, look, [[...p, q]], i % 3 ? green : look.cream, { width: 0.8 }); }
  if (small) g.poly(beans, { fill: look.wheat, stroke: look.edge, width: 0.8 }).poly(drops[0], { fill: green, stroke: look.edge, width: 0.6 }).poly(drops[1], { fill: look.cream, stroke: look.edge, width: 0.6 });
  return g;
}
/** The fibers that pull chromosomes apart. poles: [a, b]. to: [[point, which pole 0 or 1], ...] fibers that hold something.
 *  loose: how many long fibers cross between the poles, bowed out to `belly`. rays: the short ones around each pole. */
export function spindle(g, look, { poles: [a, b], to = [], loose = 14, belly = 70, rays = 26, reach = 34, color = look.cream, alpha: al = 1, wide = 1.5 }) {
  const d = unit(sub(b, a)), n = perp(d), m = add(a, sub(b, a), 0.5), L = dist(a, b), bow = (p, q, k, u = 14) => range(u + 1, (i) => { const t = i / u; return add(add(p, sub(q, p), t), n, k * Math.sin(Math.PI * t)); });
  const lines = range(loose, (i) => bow(a, b, belly * lerp(-1, 1, (i + 0.5) / loose), 24)), hold = to.flatMap(([p, k]) => { const s = k ? b : a, e = ((p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1]) * 0.12; return [-1.4, 0, 1.4].map((j) => bow(s, add(p, n, j * wide), e)); });
  const star = [a, b].flatMap((p, k) => range(rays, (i) => { const t = (i / rays) * TAU + k; return [p, polar(reach * (0.7 + 0.5 * hash(i, 60 + k)), t, p)]; }));
  return g.with({ alpha: al }, () => {
    g.line([...lines, ...star], { stroke: mix(look.wheat, look.skin, 0.4), thick: wide * 1.5, alpha: 0.5 }); g.line([...lines, ...star], { stroke: color, thick: wide * 0.75, alpha: 0.95 });
    if (hold.length) { g.line(hold, { stroke: mix(look.wheat, look.edge, 0.35), thick: wide * 1.7, alpha: 0.7 }); g.line(hold, { stroke: shade(look.wheat, 0.35), thick: wide }); }
    for (const p of [a, b]) lumps(g, look, [[p[0] - wide * 1.5, p[1], wide * 2.6], [p[0] + wide * 1.5, p[1] + wide, wide * 2.6]], look.wheat, { width: 0.9 });
  });
}
/** A chromosome lying across x. size: its length. open: 0 the two copies joined as an X, more than 0 pulls them apart by that many units to each side.
 *  trail: 0 straight arms, 1 arms dragged behind as it is pulled. half: -1 or 1 draws only one copy. color: look.stain, or look.line for the one we follow. */
export function chromosome(g, look, { at = [0, 0], size = 60, rot = 0, open = 0, trail = 0, half = 0, color = look.stain, seed = 0, thick = size * 0.19, waist = 0.42, alpha: a = 1 }) {
  const arm = (s) => range(25, (i) => { const y = i / 24 - waist, u = Math.hypot(y, 0.09) - 0.09; return [s * (open + thick * 0.46 + (1 - trail) * size * (0.5 * u ** 1.7) - trail * size * 0.75 * u), y * size * lerp(1, 0.8, trail)]; });
  return g.with({ at, rot, alpha: a }, () => {
    for (const s of half ? [half] : [-1, 1]) { const p = arm(s); tube(g, look, p, thick, color, { bands: thick * 0.62, seed: seed + 9 }); if (thick > 5 * g.px) g.circle([s * (open + thick * 0.46), 0], thick * 0.3, { fill: shade(color, 0.45), stroke: look.edge, width: 0.8 }); }
  });
}

// ---- Proteins ----------------------------------------------------------------------------------------------------------------
/** The colors of the links in a chain. "in" links hate water and end up inside, "out" links like it. "bad" is a link a mistake has changed. */
export const linkColor = (look, k) => ({ in: look.wheat, out: look.teal, bad: look.soot })[k] ?? look.wheat;
/** A chain of links. pts: where each link is. r: size of a link (a true one is 8). kinds: a list or function of i: "in", "out" or "bad". */
export function chain(g, look, { pts, r = 8, kinds = () => "in", color, alpha: a = 1 }) {
  const K = typeof kinds === "function" ? kinds : (i) => kinds[i]; if (!pts.length) return g;
  return g.with({ alpha: a }, () => { if (pts.length > 1) { g.line(pts, { stroke: look.edge, thick: r * 0.62 + 2 * g.px }); g.line(pts, { stroke: mix(look.wheat, look.cream, 0.4), thick: r * 0.62 }); } pts.forEach((p, i) => lumps(g, look, [[...p, r]], color ?? linkColor(look, K(i)), { width: 1 })); });
}
/** Places for a chain folded into a tight ball, row by row, each link next to the one before. rows: how many links in each row. bite: how many
 *  links are left out at the right end of each row, which makes a pocket. Unit spacing: multiply by the spacing you want. */
export function foldSpots(rows = [4, 5, 6, 7, 6, 5, 4], bite = []) {
  const out = []; rows.forEach((n, j) => { const y = (j - (rows.length - 1) / 2) * 0.87, row = range(n - (bite[j] ?? 0), (i) => [i - (n - 1) / 2 + spread(i + j * 20, 5) * 0.15, y + spread(i + j * 20, 6) * 0.15]); out.push(...(j % 2 ? row.reverse() : row)); });
  return out;
}
/** The chain on its way from a loose line to its folded shape. spots: from foldSpots(). from: list of the same length. k: 0 loose, 1 folded. The middle folds first. */
export const folding = (spots, from, k, { at = [0, 0], gap = 15 } = {}) => spots.map((q, i) => { const late = Math.abs(i / (spots.length - 1) - 0.5) * 0.9, u = phase(k, late, late + 0.55), b = [at[0] + q[0] * gap, at[1] + q[1] * gap], p = from[i]; return [lerp(p[0], b[0], u), lerp(p[1], b[1], u)]; });
/** The enzyme's own fold: 62 links with a pocket on the right. */
export const ENZYME = foldSpots([5, 6, 7, 8, 9, 8, 7, 6, 5], [0, 0, 0, 2, 4, 2, 0, 0, 0]);
/** An enzyme: a protein with a pocket on its right side. size: how wide it is (120 is true). grip: 0 open, 1 closed around what it holds.
 *  Whatever fits goes at enzymePocket(). bad: numbers of the links that a mistake has changed. */
export function enzyme(g, look, { at = [0, 0], size = 120, rot = 0, grip = 0, color = look.wheat, bad = [], alpha: a = 1 } = {}) {
  const s = size / 8.4, list = ENZYME.map(([x, y], i) => { const t = Math.sign(y) * lerp(-0.1, 0.1, grip) * -1, X = x + 3.4, c = Math.cos(t), q = Math.sin(t); return [(X * c - y * q - 3.4) * s, (X * q + y * c) * s, s * (0.57 + 0.2 * hash(i, 8)), bad.includes(i) ? look.soot : [shade(color, -0.16), color, mix(color, look.skin, 0.3), shade(color, 0.2), color][Math.floor(hash(i, 9) * 5)]]; });
  return g.with({ at, rot, alpha: a }, () => { g.shadow([s * 0.4, s * 0.6], size * 0.66, size * 0.62, 0.22); lumps(g, look, list, color); });
}
/** Where the pocket is: the middle of whatever the enzyme holds. */
export const enzymePocket = ({ at = [0, 0], size = 120, rot = 0 } = {}) => add(at, polar((size / 8.4) * 2.35, rot));
/** A small ring-shaped molecule, such as a sugar. r: 12 is about true next to an enzyme of 120. two: true joins a second ring to it. dark: 0 to 1. */
export function ringlet(g, look, { at = [0, 0], r = 12, rot = 0, color = look.cream, two = false, second = color, dark = 0, alpha: a = 1 }) {
  const c = mix(color, look.soot, dark), hex = (x) => range(6, (i) => polar(r, (i / 6) * TAU + Math.PI / 6, [x, 0])), one = (x, k) => { const s = hex(x); g.poly(s, { stroke: look.edge, thick: r * 0.42 + 2 * g.px }).poly(s, { stroke: shade(k, -0.12), thick: r * 0.42 }).poly(s, { fill: mix(k, look.jelly, 0.4), stroke: shade(k, 0.2), thick: r * 0.18 }); };
  return g.with({ at, rot, alpha: a }, () => { if (two) { g.line([[-r, 0], [r, 0]], { stroke: look.edge, thick: r * 0.42 + 2 * g.px }).line([[-r, 0], [r, 0]], { stroke: look.skin, thick: r * 0.42 }); one(-r * 1.25, c); one(r * 1.25, second); lumps(g, look, [[0, 0, r * 0.32]], look.skin); } else one(0, c); });
}
/** A grain of dark pigment. */
export const grain = (g, look, { at, r = 12, seed = 0 }) => lumps(g, look, [...range(7, (i) => { const p = polar(r * 0.52, (i / 7) * TAU + seed, at); return [...p, r * 0.5]; }), [...at, r * 0.62]], look.soot, { width: 0.8 });
const RIBO = { big: range(46, (i) => { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 46); return [Math.cos(a) * d * 62, -50 + Math.sin(a) * d * 46, 13 + 3 * hash(i, 3)]; }).filter(([, y]) => y < -8).reverse(), small: range(28, (i) => { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 28); return [Math.cos(a) * d * 54, 34 + Math.sin(a) * d * 24, 11 + 3 * hash(i, 4)]; }).reverse() };
/** The machine that reads a message and builds a chain. The message runs along y 0 from left to right, the chain leaves at [0, -110] times scale.
 *  part: "back" (draw it first), "front" (a see-through half over the message), or both. */
export function ribosome(g, look, { at = [0, 0], scale = 1, rot = 0, part = "both", alpha: a = 1 } = {}) {
  const c = mix(look.stain, look.cream, 0.46), d = mix(look.stain, look.cream, 0.26);
  return g.with({ at, scale, rot, alpha: a }, () => { if (part !== "front") { g.shadow([10, 12], 84, 84, 0.22); lumps(g, look, RIBO.big, c); lumps(g, look, RIBO.small, d); } if (part !== "back") g.with({ alpha: 0.55 }, () => lumps(g, look, RIBO.small.map(([x, y, r]) => [x, y + 10, r]).filter(([, y]) => y > 24), d)); });
}

// ---- The skin of a cell ------------------------------------------------------------------------------------------------------
/** Half the thickness of the cell's skin, to the outside of the heads. */
export const SKIN = 55;
/** The skin of a cell in close-up: two layers of fat molecules, heads out, tails in. line: a track along its middle. The left side of the line is the
 *  outside. holes: [[distance, half width], ...] leaves room for gates. t: seconds, makes it stir. */
export function skin(g, look, { line, from = 0, to = line.L, holes = [], t = 0, color = look.skin, tails = look.wheat }) {
  const gap = 18.6, v = g.env.view, r = 8.6, heads = [], hairs = [], bands = [], small = r < 1.6 * g.px; let band = null;
  for (let i = Math.ceil(from / gap); i * gap <= to; i++) {
    const d = i * gap, { p, dir } = line.at(d); if (p[0] < v[0] - 90 || p[0] > v[2] + 90 || p[1] < v[1] - 90 || p[1] > v[3] + 90) { band = null; continue; } const n = perp(dir), empty = holes.some(([h, w]) => Math.abs(h - d) < w + r * 0.6);
    if (!band) bands.push((band = [[], []])); band[0].push(add(p, n, 46)); band[1].unshift(add(p, n, -46)); if (empty) continue;
    for (const s of [1, -1]) { const j = 1.6 * Math.sin(t * 1.7 + i * 2.1 + s) + 1.4 * spread(i, s + 5), h = add(add(p, n, s * (46 + j)), dir, s * 3); heads.push([...h, r]); if (small) continue; for (const q of [-4.2, 4.2]) hairs.push(range(8, (k) => { const u = k / 7; return add(add(h, n, -s * (r * 0.6 + u * 35)), dir, q + 1.7 * Math.sin(u * 9 + i * 1.3 + q + t * 1.3) * u); })); }
  }
  for (const [a, b] of bands) { if (a.length > 1) g.poly([...a, ...b], { fill: mix(look.cream, tails, 0.22) }); if (small) g.line([a, b], { stroke: color, thick: r * 2 }); }
  if (small || !heads.length) return g;
  g.line(hairs, { stroke: shade(tails, -0.3), thick: 3.6 }).line(hairs, { stroke: shade(tails, 0.25), thick: 2.1 });
  for (const h of heads) lumps(g, look, [h], color); return g;
}
/** A gate through the skin, the outside at the top. open: 0 shut, 1 open wide enough for one small molecule at a time. Leave a hole of 34 in skin(). */
export function gate(g, look, { at, rot = 0, open = 1, color = look.teal, alpha: a = 1 }) {
  const c = lerp(0.6, 9, open), half = (s) => through([[c + 13, -66], [c + 5, -40], [c, -14], [c, 14], [c + 5, 40], [c + 13, 66], [26, 74], [37, 62], [34, 30], [31, 0], [34, -30], [37, -62], [26, -74]].map(([x, y]) => [s * x, y]), 6, true);
  return g.with({ at, rot, alpha: a }, () => { g.poly([[-24, -56], [24, -56], [24, 56], [-24, 56]], { fill: shade(color, -0.55) }); g.poly([[-c, -66], [c, -66], [c, 66], [-c, 66]], { fill: shade(color, -0.4) }); for (const s of [-1, 1]) wax(g, look, half(s), color, { deep: 9 }); });
}
/** One molecule of water at true size: one large ball and two small ones. */
export const water = (g, look, { at, rot = 0, scale = 1 }) => lumps(g, look, [[...polar(4.4 * scale, rot + 0.91, at), 2.6 * scale], [...polar(4.4 * scale, rot - 0.91, at), 2.6 * scale], [...at, 4.6 * scale]].map((q, i) => (i < 2 ? [...q, look.cream] : q)), look.teal, { width: 0.8 });
/** One charged atom, such as sodium or potassium. */
export const ion = (g, look, { at, r = 5, color = look.stain }) => lumps(g, look, [[...at, r]], color, { width: 0.9 });
/** The crowd a cell is packed with: faint flat proteins, for the empty parts inside a cell. box: [x0, y0, x1, y1]. gap: how far apart they sit. ground: the color behind them.
 *  keep(p): return false to leave a place empty, such as outside a round cell. */
export function crowd(g, look, { box: [x0, y0, x1, y1], gap = 42, seed = 0, ground = look.jelly, keep }) {
  const v = g.env.view, sets = range(6, () => []); for (let i = Math.floor(Math.max(x0, v[0] - gap) / gap); i * gap < Math.min(x1, v[2] + gap); i++) for (let j = Math.floor(Math.max(y0, v[1] - gap) / gap); j * gap < Math.min(y1, v[3] + gap); j++) {
    const id = i * 73 + j * 191 + seed, c = [(i + 0.5 + 0.3 * spread(id, 2)) * gap, (j + 0.5 + 0.3 * spread(id, 3)) * gap]; if (keep && !keep(c)) continue; const big = hash(id, 5) < 0.4 ? 1 : 0, r = gap * (big ? 0.2 : 0.13), set = sets[Math.floor(hash(id, 6) * 3) * 2 + big];
    for (let k = 0, n = 2 + Math.floor(hash(id, 4) * 4); k < n; k++) { const q = polar(r * (0.45 + 0.75 * hash(id + k * 7, 8)), hash(id, 7) * TAU + k * 2.3, c); set.push([q, [q[0] + 0.01, q[1]]]); }
  }
  sets.forEach((d, i) => { const c = [look.skin, look.wheat, look.cream][i >> 1], w = gap * (i % 2 ? 0.44 : 0.3); g.line(d, { stroke: mix(ground, i > 3 ? look.skin : c, 0.3), thick: w + 1.6 * g.px }).line(d, { stroke: mix(ground, c, i > 3 ? 0.4 : 0.13), thick: w }); }); return g;
}

// ---- Moths, trees and birds --------------------------------------------------------------------------------------------------
// A peppered moth from above, wings flat, as it rests on bark. Drawn for a wingspan of 100 and scaled. Right side only; the left is its mirror.
const FORE = through([[2.5, -12], [14, -16.5], [30, -21], [44, -24.5], [49.5, -23.5], [49, -18], [45.5, -8], [40, 1.5], [33.5, 7.5], [27, 7], [15, 3], [4, 0]], 5, true), HIND = through([[3, -2], [14, 1], [27, 4.5], [36, 8.5], [38, 15], [35, 23], [29, 28.5], [21, 30], [13, 26.5], [7, 18], [3.5, 8]], 5, true);
const flecks = (poly, n, seed, root) => { const [x0, y0, x1, y1] = bounds(poly), out = []; for (let i = 0; out.length < n && i < n * 6; i++) { const p = [lerp(x0, x1, hash(i, seed)), lerp(y0, y1, hash(i, seed + 1))]; if (within(poly, p)) { const u = unit(sub(p, root)), k = 0.25 + 1.1 * hash(i, seed + 2) ** 2, w = add(u, perp(u), spread(i, seed + 3) * 1.6); out.push([p, add(p, w, k)]); } } return out; };
const ROOT = [3, -8]; let FF, HF; // the flecks on the wings, worked out when the first moth is drawn
const cross = (a, b, k, seed) => through(range(11, (i) => { const t = i / 10, n = perp(unit(sub(b, a))), z = (i % 2 ? 1 : -1) * 0.9 + spread(i, seed) * 0.7; return add(add(a, sub(b, a), t), n, k * Math.sin(Math.PI * t) + z); }), 5);
const FL = [cross([11, -15], [9, 2], -2, 1), cross([21, -18.3], [17, 4], -3, 2), cross([33, -21.6], [27, 7], -4, 3), cross([43, -24], [35, 6], -3, 4)], HL = [cross([13, 1], [8, 15], -3, 5), cross([25, 4], [15, 26], -5, 6), cross([33, 7], [24, 29], -4, 7)];
// the lines on small moths, worked out once as filled shapes: a page of moths draws a third faster than with strokes
const band = (l, w) => { const n = l.map((_, i) => perp(unit(sub(l[Math.min(i + 1, l.length - 1)], l[Math.max(i - 1, 0)])))); return [...l.map((p, i) => add(p, n[i], w / 2)), ...l.map((p, i) => add(p, n[i], -w / 2)).reverse()]; };
const bands = (list) => [list.map((l) => band(l, 1.05)), list.map((l) => band(l.slice(0, 14), 2.2))], hem = (W) => { const T = track([...W, W[0]]); return range(Math.floor(T.L / 2.4), (i) => band([T.at(i * 2.4).p, T.at(i * 2.4 + 0.9).p], 0.9)); };
const FB = bands(FL), HB = bands(HL), FE = hem(FORE), HE = hem(HIND);
const veins = (root, ends) => ends.map((e, i) => through([root, add(add(root, sub(e, root), 0.5), [1.5 - i * 0.25, -1.2]), e], 6)), FV = veins(ROOT, [[46, -24], [48.5, -19], [47, -12], [43.5, -4], [39, 2.5], [33, 7], [25, 6]]), HV = veins([3, 0], [[37, 10], [37, 18], [32, 26], [24, 29.5], [15, 27], [8, 20]]);
const BELLY = through([[0, -7], [3.4, -4], [3.7, 4], [3, 14], [1.4, 21], [0, 22.6], [-1.4, 21], [-3, 14], [-3.7, 4], [-3.4, -4]], 5, true), CHEST = through([[0, -17], [4.6, -14], [5.6, -8], [4.2, -2], [0, 0], [-4.2, -2], [-5.6, -8], [-4.6, -14]], 6, true), HEAD = through([[0, -21], [2.4, -19.6], [2.6, -16.6], [0, -15], [-2.6, -16.6], [-2.4, -19.6]], 5, true);
const FEELER = cubic([1.2, -17.5], [5, -23], [13, -25], [19, -23], 16), COMB = range(13, (i) => { const q = FEELER[i + 2]; return [[q[0] - 0.4, q[1] - 1.7], q, [q[0] - 0.4, q[1] + 1.7]]; }), BELTS = range(7, (i) => { const y = 0.5 + i * 3, h = 3.5 - (i > 3 ? (i - 3) * 0.6 : 0); return [[-h, y], [0, y + 1], [h, y]]; }), FUR = range(46, (i) => { const p = polar(4.6 * Math.sqrt(hash(i, 70)), TAU * hash(i, 71), [0, -8.5]); p[1] += (p[1] + 8.5) * 0.5; return [p, add(p, [p[0] * 0.12, 1.7])]; });
// the body of a moth seen from close by: hair and tufts laid from the tail to the head, like thatch
function pelt(g, look, base, dark) {
  const lit = (x, k = 0) => shade(base, lerp(0.3, dark > 0.5 ? -0.42 : -0.3, clamp(x)) + k), line = { stroke: look.edge, width: 0.8, alpha: 0.85 }, belly = (y) => 3.8 * Math.sqrt(Math.max(0, 1 - ((y - 2) / 20.6) ** 2));
  const tuft = (b, turn, len, w, id, k = 0) => { const u = [Math.sin(turn), Math.cos(turn)], n = [u[1], -u[0]], q = (x, y) => add(add(b, n, x * w), u, y * len), c = lit((b[0] + 6) / 12, k + 0.1 * spread(id, 40)); g.poly([q(-0.62, 0), q(-0.8, 0.45), q(-0.62, 0.84), q(-0.4, 0.8), q(-0.24, 0.97), q(-0.02, 0.86), q(0.2, 1), q(0.38, 0.8), q(0.64, 0.85), q(0.8, 0.45), q(0.62, 0)], { fill: c, ...line }).line([[q(-0.3, 0.2), q(-0.36, 0.72)], [q(0.05, 0.25), q(0.04, 0.8)], [q(0.36, 0.2), q(0.42, 0.7)]], { stroke: shade(c, 0.45), thick: 0.13, alpha: 0.7 }); };
  for (let k = 6; k >= 0; k--) {
    const y0 = -3 + k * 3.35, y1 = y0 + 4.4, a = belly(y0), b = belly(Math.min(y1, 21.6)), hem = range(23, (i) => { const x = 1 - i / 11; return [x * b, y1 + 0.7 * (1 - x * x) + (i % 2 ? 0.75 : 0) * (0.7 + 0.6 * hash(i, k + 50))]; });
    g.poly([[-a, y0], [a, y0], ...hem], { fill: g.linear([-3.8, 0], [3.8, 0], [[0, lit(0.05)], [0.4, lit(0.4)], [1, lit(1)]]), ...line });
    g.line(range(26, (i) => { const x = spread(i, k + 60) * (k > 4 ? 0.6 : 0.92), t = hash(i, k + 70); return [[x * a, y0 + 1 + t * 1.6], [x * b, y0 + 2.6 + t * 1.9]]; }), { stroke: shade(base, 0.4), thick: 0.14, alpha: 0.5 });
  }
  for (const s of [-1, 1]) {
    const f = cubic([s * 1.3, -19.4], [s * 5, -25.5], [s * 13, -28.5], [s * 20.5, -25.5], 40), T = track(f), comb = range(38, (i) => { const u = (i + 2) / 41, q = T.at(u * T.L), n = perp(q.dir), h = 2.5 * Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.1)) ** 0.8; return [1, -1].map((k) => [q.p, add(add(q.p, q.dir, h * 0.55), n, k * h * 0.4), add(add(q.p, q.dir, h * 1.05), n, k * h * 0.6)]); }).flat();
    g.line(comb, { stroke: look.edge, thick: 0.15 }).line(f, { stroke: look.edge, thick: 0.6 }).line(f, { stroke: shade(base, 0.3), thick: 0.2 });
    g.circle([s * 2.5, -18.5], 1.25, { fill: g.radial([s * 2.5, -18.5], 1.25, [[0, mix(look.soot, look.cream, 0.3)], [0.5, look.soot], [1, look.edge]], [s * 2.5 - 0.45, -18.95]), stroke: look.edge, width: 0.9 }).circle([s * 2.5 - (s > 0 ? 0.1 : 0.42), -18.98], 0.24, { fill: look.cream });
  }
  g.ellipse([0, -17.4], 2, 2.9, { fill: lit(0.4), ...line }).ellipse([0, -9.4], 5.2, 7.4, { fill: lit(0.6), ...line });
  for (let j = 0; j < 5; j++) { const n = [5, 5, 4, 3, 3][j]; for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * [4.2, 3.9, 3.3, 2.4, 0.9][j]; tuft([x, -16.4 - j * 1.05], x * (j > 3 ? 1.6 : 0.16), 2.5, j > 3 ? 0.5 : 0.7, i + j * 17 + 300, 0.05); } }
  for (const s of [-1, 1]) for (let i = 5; i >= 0; i--) tuft([s * (3 + 0.2 * i), -13.2 + i * 1.35], s * (1.2 - i * 0.17), 6.2 - i * 0.62, 1.05, i + s * 9, -0.05);
  for (let j = 0; j < 7; j++) { const y = -3.6 - j * 1.95, w = 5.1 * Math.sqrt(Math.max(0.1, 1 - ((y + 8.8) / 8.4) ** 2)), n = Math.max(3, Math.round(w * 1.7)); for (let i = 0; i < n; i++) { const x = ((i + (j % 2 ? 0.5 : 0.18)) / n) * 2 * w - w; tuft([x, y - (j > 4 ? 0.09 * (w * w - x * x) * (j - 4) * 0.5 : 0)], x * (j > 4 ? 0.2 : 0.1), 3.3 + 0.7 * hash(i, j + 80), 0.95, i + j * 31, j === 6 ? 0.16 : 0); } }
}
/** A peppered moth. size: wingspan. dark: 0 pale and speckled, 1 black. lift: 0 wings flat, up to 1 folded up (use a small wave of it to flutter).
 *  shadow: how far it stands off what it rests on, 0 to 1. detail: scales the number of speckles. part: "wings" or "body" draws only that, so wingScales can go between.
 *  Once it is more than 300 pixels wide it gets hair and feathered antennae by itself. */
export function moth(g, look, { at = [0, 0], size = 100, rot = 0, dark = 0, lift = 0, shadow = 0.5, part: which = "all", detail = 1, alpha: a = 1 }) {
  FF ??= flecks(FORE, 760, 11, ROOT); HF ??= flecks(HIND, 480, 21, [3, 0]);
  const k = size / 100, S = size / g.px, base = mix(look.cream, look.soot, dark * 0.94), mark = dark < 0.5 ? mix(look.soot, look.bark, 0.12) : mix(look.soot, look.cream, 0.26), n = clamp((S / 520) * detail, 0.1, 1), w = Math.cos(lift * 1.45);
  return g.with({ at, rot, scale: k, alpha: a }, () => {
    const L = sun(g), both = (fn) => { for (const s of [1, -1]) g.with({ scale: [s * w, 1] }, () => fn(s)); }, off = (p, d) => p.map((q) => add(q, L, -d));
    if (shadow && which !== "body") for (const [d, al] of S > 90 ? [[1.2, 0.2], [2.6, 0.14], [4.4, 0.08]] : [[2.4, 0.26]]) g.poly([1, -1].flatMap((s) => [HIND, FORE].map((W) => { const q = off(W.map(([x, y]) => [x * s * w, y]), d * shadow * 2); return s < 0 ? q.reverse() : q; })), { fill: look.edge, alpha: al }); // one shape for each layer, so where two wings overlap the shadow stays even
    const wing = (W, F, X, V, E, tone) => {
      const c = shade(base, tone); g.poly(W, { fill: g.linear([2, -10], [44, 14], [[0, shade(c, dark > 0.5 ? 0.1 : -0.1)], [0.35, c], [1, shade(c, dark > 0.5 ? -0.12 : 0.1)]]) });
      if (S > 26) g.with(S > 240 ? { clip: W } : {}, () => {
        if (S > 120) g.line(V, { stroke: mark, thick: 0.32, alpha: 0.4 });
        const m = Math.round(F.length * n), F1 = F.slice(0, m), a1 = dark < 0.5 ? 0.9 : 0.7; g.line(F1.filter((_, i) => i % 3 === 0), { stroke: mark, thick: 0.55 / Math.sqrt(n) ** 0.7, alpha: a1, cap: "butt" }); g.line(F1.filter((_, i) => i % 3), { stroke: mark, thick: 0.3 / Math.sqrt(n) ** 0.7, alpha: a1, cap: "butt" });
        g.poly(X[0], { fill: mark, alpha: dark < 0.5 ? 0.8 : 0.45 }).poly(X[1], { fill: mark, alpha: dark < 0.5 ? 0.75 : 0.4 });
        const rim = dark < 0.5 ? mark : mix(look.soot, look.cream, 0.4); if (S > 240) g.line([...W, W[0]], { stroke: rim, thick: 1.5, dash: [0.9, 1.5], alpha: 0.75, cap: "butt" }); else g.poly(E, { fill: rim, alpha: 0.75 });
      });
      g.poly(W, { stroke: look.edge, width: S > 200 ? 1.2 : 0.8 });
    };
    if (which !== "body") both(() => { wing(HIND, HF, HB, HV, HE, dark > 0.5 ? 0.06 : -0.02); }); if (which !== "body") both(() => { if (S > 60) g.poly(off(FORE, 1.4), { fill: look.edge, alpha: 0.16 }); wing(FORE, FF, FB, FV, FE, 0); if (dark > 0.5 && S > 60) g.circle([8, -10.5], 0.9, { fill: look.cream, alpha: 0.85 }); });
    if (which === "wings") return; if (S > 300) return pelt(g, look, base, dark);
    if (S > 40) both(() => { g.line(FEELER, { stroke: look.edge, thick: 0.75 }); if (S > 130) g.line(COMB, { stroke: look.edge, thick: 0.22 }); });
    const fur = shade(base, dark > 0.5 ? 0.07 : -0.05);
    const deep = S > 200 ? 1 : 0; wax(g, look, BELLY, fur, { deep: 2.6 * deep, width: 0.9 }); if (S > 70) g.line(BELTS, { stroke: mark, thick: 0.7, alpha: 0.6 });
    wax(g, look, HEAD, fur, { deep: 1.6 * deep, width: 0.9 }); if (S > 70) for (const s of [-1, 1]) g.circle([s * 2.1, -18.8], 0.95, { fill: look.soot, stroke: look.edge, width: 0.7 });
    wax(g, look, CHEST, fur, { deep: 3.6 * deep, width: 0.9 }); if (S > 110) g.line(FUR, { stroke: mark, thick: 0.3, alpha: 0.75 });
  });
}
const TILES = new WeakMap(); // where every scale of a wing goes, worked out once for each outline
function tiles(clip, root, size) {
  const old = TILES.get(clip); if (old && old.size === size && dist(old.root, root) < 0.01) return old;
  const [x0, y0, x1, y1] = bounds(clip), step = size * 0.56, wide = size * 0.5, mid = Math.atan2((y0 + y1) / 2 - root[1], (x0 + x1) / 2 - root[0]), turn = clip.map((c) => mod(Math.atan2(c[1] - root[1], c[0] - root[0]) - mid + Math.PI, TAU) - Math.PI + mid), a0 = Math.min(...turn), a1 = Math.max(...turn), rows = [];
  const scale = (X, Y, cos, sin, id) => { const z = 1 + 0.09 * spread(id, 3), q = (x, y) => [X + cos * x * size - sin * y * wide, Y + sin * x * size + cos * y * wide], tip = [q(0.06, -0.55), q(0.42 * z, -0.5), q(0.54 * z, -0.34), q(0.45 * z, -0.18), q(0.58 * z, 0), q(0.45 * z, 0.18), q(0.54 * z, 0.34), q(0.42 * z, 0.5), q(0.06, 0.55)]; return { p: [X, Y], id, tip, body: [q(-0.5, -0.5), ...tip, q(-0.5, 0.5)], ribs: [-0.28, -0.05, 0.2].map((y) => [q(0, y), q(0.42, y)]), lip: [q(0, -0.47), q(0.3, -0.47)] }; };
  // a fringe around the edge, under all the others
  const rim = track([...clip, clip[0]]), way = within(clip, add(rim.at(1).p, perp(rim.at(1).dir), 0.5)) ? -1 : 1; rows.push(range(Math.round(rim.L / (wide * 0.94)), (i) => { const { p, dir } = rim.at((i + 0.5) * wide * 0.94), n = perp(dir), out = [n[0] * way, n[1] * way], u = unit(add(unit(sub(p, root)), out, 0.75)), c = add(p, out, -size * 0.12); return scale(c[0], c[1], u[0], u[1], i + 9000); }));
  for (let j = Math.ceil(Math.max(...clip.map((c) => dist(c, root))) / step); j > 0; j--) {
    const d = j * step, da = wide / d, row = []; for (let i = Math.floor(a0 / da) - 1; i <= a1 / da + 1; i++) {
      const t = (i + (j % 2) * 0.5) * da, cos = Math.cos(t), sin = Math.sin(t), X = root[0] + d * cos, Y = root[1] + d * sin; if (within(clip, [X + cos * size * 0.4, Y + sin * size * 0.4]) && within(clip, [X - sin * wide * 0.4, Y + cos * wide * 0.4]) && within(clip, [X + sin * wide * 0.4, Y - cos * wide * 0.4])) row.push(scale(X, Y, cos, sin, i * 131 + j * 7));
    }
    rows.push(row);
  }
  const T = { size, root, rows }; TILES.set(clip, T); return T;
}
/** Wing scales in close-up, laid like roof tiles. clip: the outline to fill, from wingShape. Keep that array and pass the same one on every frame, so the scales are placed only once.
 *  root: where the wing joins, the scales point away from it. size: the length of a scale. color(p, i) gives each one its color. Each scale is made by one cell. */
export function wingScales(g, look, { clip, root = [0, 0], size = 10, color, alpha: a = 1 }) {
  const v = g.env.view, far = size * 1.2; g.with({ alpha: a }, () => {
    g.poly(clip, { fill: look.edge });
    for (const row of tiles(clip, root, size).rows) {
      const by = new Map(), seen = row.filter(({ p }) => p[0] > v[0] - far && p[0] < v[2] + far && p[1] > v[1] - far && p[1] < v[3] + far); if (!seen.length) continue;
      for (const s of seen) { const c = shade(color(s.p, s.id), (Math.floor(hash(s.id, 4) * 3) - 1) * 0.06); by.has(c) ? by.get(c).push(s.body) : by.set(c, [s.body]); }
      for (const [c, list] of by) g.poly(list, { fill: c });
      g.line(seen.map((s) => s.tip), { stroke: look.edge, width: 0.8, cap: "butt" });
      if (size > 22 * g.px) g.line(seen.flatMap((s) => s.ribs), { stroke: look.cream, width: 0.7, alpha: 0.13, cap: "butt" }).line(seen.map((s) => s.lip), { stroke: look.cream, width: 1.2, alpha: 0.25, cap: "butt" });
    }
  });
  return g;
}
/** How dark the pattern of a peppered moth's wing is at page point p, from 0 to 1. Use it to color wingScales, so the wavy bands show. */
export function wingMark(p, { at = [0, 0], size = 100, hind = false } = {}) {
  const x = (Math.abs(p[0] - at[0]) * 100) / size, y = ((p[1] - at[1]) * 100) / size, i = Math.round(x), j = Math.round(y) + 28; if (i < 0 || i > 52 || j < 0 || j > 60) return 0;
  const M = (MARKS[+hind] ??= range(61, (b) => range(53, (a) => { let d = 99; for (const l of hind ? HL : FL) for (const q of l) d = Math.min(d, dist(q, [a, b - 28])); return clamp(1.25 - d / 2.4); }))); return M[j][i];
}
const MARKS = [];
/** The outline of a moth's right front wing in page coordinates, for wingScales. flip: the left one. hind: the back wing. */
export const wingShape = ({ at = [0, 0], size = 100, flip = false, hind = false }) => (hind ? HIND : FORE).map(([x, y]) => [at[0] + ((flip ? -x : x) * size) / 100, at[1] + (y * size) / 100]);
let CRUST; const crusts = () => range(16, (m) => ({ rim: through(range(26, (k) => { const t = (k / 26) * TAU, r = 1 + 0.4 * noise2(Math.cos(t) * 1.7 + m * 7.3, Math.sin(t) * 1.7, 6) + 0.1 * spread(k + m * 40, 10); return [r * Math.cos(t), 1.22 * r * Math.sin(t)]; }), 3, true), dots: range(60, (k) => { const p = polar(0.93 * Math.sqrt(hash(k, m + 12)), TAU * hash(k, m + 33)); p[1] *= 1.2; return [p, add(p, polar(0.03 + 0.09 * hash(k, m + 54), TAU * hash(k, m + 75)))]; }) }));
/** The trunk of a tree, straight up the page. x: [left, right]. y: [top, bottom]. soot(y): 0 clean with pale lichen on it, 1 black from smoke. size: how coarse the bark is.
 *  lichen: how much of it the pale patches cover, 0 to 1. Drawing a whole screen of it is the slowest thing here, so use one bark and nothing else as heavy beside it. */
export function bark(g, look, { x: [x0, x1], y: [y0, y1], soot = () => 0, size = 100, seed = 0, lichen = 0.62 }) {
  const v = g.env.view, px = g.px, top = Math.max(y0, v[1] - size * 0.4), bot = Math.min(y1, v[3] + size * 0.4); if (top >= bot || x0 > v[2] || x1 < v[0]) return g; CRUST ??= crusts();
  const step = size * 0.3, edge = (x, s) => { const out = []; for (let j = Math.floor(top / step); j <= Math.ceil(bot / step); j++) out.push([x + s * size * 0.09 * noise2(j * 0.45, 3, seed + s), clamp(j * step, y0, y1)]); return out; }, left = edge(x0, -1), right = edge(x1, 1), shape = [...left, ...right.reverse()], pale = mix(look.bark, look.cream, 0.6), black = mix(look.soot, look.bark, 0.14);
  const tone = (k) => mix(pale, black, k), stops = range(13, (i) => [i / 12, tone(soot(lerp(top, bot, i / 12)))]), put = (pts, { c, r }, k = 1, dx = 0, dy = 0) => pts.map((p) => [c[0] + p[0] * r * k + dx, c[1] + p[1] * r * k + dy]);
  const bin = new Map(), into = (k, v) => { const q = Math.round(k * 10) / 10; if (!bin.has(q)) bin.set(q, []); bin.get(q).push(v); };
  g.poly(shape, { fill: g.linear([0, top], [0, bot], stops) });
  const lip = size * 0.12, inside = (x, y, w, h) => x - w > x0 + lip && x + w < x1 - lip && y - h > y0 && y + h < y1; // nothing crosses the edge, so there is no need to clip
  {
    // furrows
    const cw = size * 0.36, ch = size * 1.5; for (let i = Math.floor(x0 / cw); i <= x1 / cw; i++) for (let j = Math.floor(top / ch) - 1; j <= bot / ch; j++) {
      const id = i * 57 + j * 991 + seed, cx = (i + 0.5 + 0.35 * spread(id, 1)) * cw, cy = (j + 0.5 * mod(i, 2) + 0.3 * hash(id, 2)) * ch, h = ch * (0.35 + 0.3 * hash(id, 3)), w = cw * (0.09 + 0.17 * hash(id, 4)); if (cx < v[0] - cw || cx > v[2] + cw || cy + h < v[1] || cy - h > v[3] || !inside(cx, cy, cw * 0.3, h)) continue;
      const pts = range(9, (k) => { const u = k / 8; return [cx + noise2(u * 2.4, id % 97, 4) * cw * 0.5, cy + (u - 0.5) * 2 * h]; }), wid = (k) => w * Math.sin((k / 8) * Math.PI) ** 0.7;
      into(soot(cy), [[...pts.map((p, k) => [p[0] - wid(k), p[1]]), ...pts.map((p, k) => [p[0] + wid(k), p[1]]).reverse()], pts.map((p, k) => [p[0] + wid(k) + size * 0.012, p[1]])]);
    }
    for (const [k, list] of bin) g.poly(list.map((q) => q[0]), { fill: shade(tone(k), -0.42), alpha: 0.75 }).line(list.map((q) => q[1]), { stroke: shade(tone(k), 0.5), thick: size * 0.018, alpha: 0.5 });
    // the grain of clean bark: dark flecks, like those on a pale moth
    bin.clear(); if (size > 40 * px) for (let i = Math.floor(Math.max(x0, v[0]) / size); i <= Math.min(x1, v[2]) / size; i++) for (let j = Math.floor(top / size); j <= bot / size; j++) { const id = i * 37 + j * 211 + seed, k = smooth(soot((j + 0.5) * size) * 1.4); if (k < 0.97) into(k, CRUST[Math.floor(hash(id, 17) * 16)].dots.slice(0, 42).map((d) => put(d, { c: [(i + 0.5) * size, (j + 0.5) * size], r: size * 0.6 })).filter(([p]) => inside(p[0], p[1], 0, 0))); }
    for (const [k, list] of bin) g.line(list.flat(), { stroke: shade(look.bark, -0.5), thick: size * 0.012, alpha: 0.5 * (1 - k), cap: "butt" });
    // lichen, which soot kills: pale crusts with dark flecks, close to the coat of a pale moth
    bin.clear(); const q = size * 0.8; for (let i = Math.floor(x0 / q) - 1; i <= x1 / q; i++) for (let j = Math.floor(top / q) - 1; j <= bot / q + 1; j++) for (const m of [0, 1]) {
      const id = i * 71 + j * 613 + m * 37 + seed; if (hash(id, 5) > lichen) continue; const c = [(i + hash(id, 6)) * q, (j + hash(id, 7)) * q], r = size * (0.1 + 0.33 * hash(id, 8) ** 1.6), k = smooth(soot(c[1]) * 1.7); if (k > 0.97 || c[0] < v[0] - r * 1.6 || c[0] > v[2] + r * 1.6 || c[1] < v[1] - r * 2 || c[1] > v[3] + r * 2 || !inside(c[0], c[1], r * 0.9, r * 1.1)) continue;
      into(k + Math.floor(hash(id, 10) * 3) * 2, { c, r, K: CRUST[Math.floor(hash(id, 9) * 16)] });
    }
    for (const [key, list] of [...bin].sort((a, b) => a[0] - b[0])) {
      const n = Math.floor(key / 2), a = 1 - (key - n * 2), col = mix(look.cream, [look.ground, look.teal, look.bark][n], [0.3, 0.13, 0.12][n]), rims = list.map((o) => [o, o.r > 26 * px ? o.K.rim : o.K.rim.filter((_, i) => i % 3 === 0)]), big = list.filter((o) => o.r > 6 * px), wide = rims.filter(([o]) => o.r > 13 * px);
      g.poly(wide.map(([o, R]) => put(R, o, 1, size * 0.01, size * 0.013)), { fill: look.edge, alpha: 0.28 * a }).poly(rims.map(([o, R]) => put(R, o)), { fill: col, stroke: shade(col, -0.35), width: 0.5, alpha: a });
      g.poly(wide.map(([o, R]) => put(R, o, 0.7, -0.05 * o.r, -0.06 * o.r)), { fill: shade(col, 0.35), alpha: 0.45 * a }).line(big.flatMap((o) => o.K.dots.slice(0, Math.round(clamp((o.r / size) * 170, 6, 60))).map((d) => put(d, o))), { stroke: look.soot, thick: size * 0.011, alpha: 0.8 * a, cap: "butt" });
    }
    g.poly(shape, { fill: g.linear([x0, 0], [x1, 0], [[0, see(look.cream, 0.2)], [0.25, see(look.cream, 0)], [0.55, see(look.edge, 0)], [1, see(look.edge, 0.42)]]) });
  }
  return g.line([left, right], { stroke: look.edge, width: 1.3 });
}
const BIRD = through([[37, -63], [33, -71], [24, -77], [13, -76], [4, -68], [-5, -55], [-16, -39], [-28, -22], [-35, -12], [-24, -5], [-8, -1], [8, -4], [21, -13], [30, -28], [35, -44], [37, -55]], 6, true), WING = through([[9, -57], [13, -44], [8, -29], [-6, -16], [-24, -5], [-48, 7], [-44, -2], [-30, -20], [-16, -38], [-3, -54]], 6, true);
/** A small songbird on its perch, facing right (flip: true for left). size: beak to tail. Its feet are at `at`. coat: "tit", a great tit, or "finch", plain brown.
 *  beak: 0 thin to 1 deep and strong. gape: 0 to 1 opens it. hold: a function that draws something at the tip of the beak. lean: turns the bird, in radians. */
export function bird(g, look, { at = [0, 0], size = 100, flip = false, coat = "tit", beak = 0.25, gape = 0, hold, lean = 0, color, alpha: a = 1 }) {
  const tit = coat === "tit", back = color ?? (tit ? mix(look.teal, look.wheat, 0.42) : look.bark), front = tit ? mix(look.wheat, look.cream, 0.36) : mix(look.bark, look.cream, 0.72), wing = tit ? mix(look.teal, look.stain, 0.35) : shade(look.bark, -0.18), k = size / 100;
  return g.with({ at, scale: [flip ? -k : k, k], rot: lean, alpha: a }, () => {
    const toes = [[-3, -4], [6, -5]]; for (const [x, y] of toes) { g.line([[x - 2, y - 6], [x, y + 3], [x + 1, 5]], { stroke: look.edge, thick: 2.6 }); g.line([[[x + 1, 5], [x + 9, 6]], [[x + 1, 5], [x + 7, 9]], [[x + 1, 5], [x - 6, 7]]], { stroke: look.edge, thick: 2.2 }); g.line([[x - 2, y - 6], [x, y + 3], [x + 1, 5]], { stroke: mix(look.edge, look.bark, 0.5), thick: 1.3 }); }
    for (const [d, c] of [[4, shade(wing, -0.25)], [0, wing]]) wax(g, look, [[-22, -20 + d], [-68, 13 + d], [-74, 22 + d], [-64, 24 + d], [-18, -6 + d]], c, { deep: 5 }); g.line([[[-26, -13], [-67, 17]], [[-24, -9], [-66, 21]]], { stroke: shade(wing, -0.4), width: 0.9 });
    wax(g, look, BIRD, front, { deep: 11 });
    g.with({ clip: BIRD }, () => {
      g.poly(through([[12, -82], [-10, -70], [-40, -30], [-44, -8], [-28, -8], [-14, -28], [0, -50], [10, -60], [20, -64]], 6, true), { fill: back });
      if (tit) { g.poly(through([[42, -66], [30, -84], [6, -84], [2, -68], [4, -55], [14, -47], [30, -46], [40, -56]], 6, true), { fill: look.soot }); g.poly(through([[29, -60], [20, -63], [10, -61], [9, -54], [16, -50], [26, -51], [30, -55]], 6, true), { fill: look.cream }); g.poly(through([[40, -52], [28, -48], [27, -38], [24, -24], [14, -10], [6, 2], [16, 2], [30, -14], [38, -34]], 6, true), { fill: look.soot, alpha: 0.95 }); }
      else { g.line(range(70, (i) => { const p = [lerp(4, 36, hash(i, 31)), lerp(-46, -6, hash(i, 32))]; return [p, add(p, [-1.6, 3])]; }), { stroke: shade(look.bark, -0.3), thick: 1, alpha: 0.7 }); g.line([[38, -62], [24, -66], [10, -62]], { stroke: shade(look.bark, -0.4), thick: 3, alpha: 0.6 }); }
      const L = sun(g); g.line(BIRD.map((p) => add(p, L, 4)), { stroke: look.edge, thick: 9, alpha: 0.18 }); g.line(range(60, (i) => { const p = [lerp(-20, 34, hash(i, 34)), lerp(-74, -6, hash(i, 35))]; return [p, add(p, [-1.3, 1.7])]; }), { stroke: look.cream, thick: 0.45, alpha: 0.3 });
    });
    g.poly(BIRD, { stroke: look.edge, width: 1.2 });
    wax(g, look, WING, wing, { deep: 8 }); g.with({ clip: WING }, () => { if (tit) g.line([[14, -44], [4, -32], [-10, -27]], { stroke: look.cream, thick: 3.6 }); g.line(range(6, (i) => [[2 - i * 3, -38 + i * 5], [-20 - i * 2, -16 + i * 2.6], [-50, 6 + i * 0.6]]).map((l) => through(l, 8)), { stroke: shade(wing, -0.45), thick: 1.1 }); g.line(range(5, (i) => [[1 - i * 3, -36 + i * 5], [-20 - i * 2, -14.6 + i * 2.6], [-50, 7 + i * 0.6]]).map((l) => through(l, 8)), { stroke: shade(wing, 0.55), thick: 0.6, alpha: 0.8 }); });
    // beak: the deeper it is, the harder it can press
    const h = lerp(3, 11.5, beak), n = lerp(13, 17, beak), o = gape * 5, c = tit ? look.soot : mix(look.soot, look.bark, 0.35), B = [35.5, -59.5];
    wax(g, look, through([B, add(B, [n * 0.55, 0.6 - o * 0.2]), add(B, [n, 3 - o * 0.5]), add(B, [n * 0.72, -h * 0.42 - o * 0.4]), add(B, [n * 0.3, -h * 0.86]), add(B, [-1.5, -h])], 5, true), c, { deep: 2, width: 1 }); hold?.(add(B, [n - 1, 3])); wax(g, look, through([B, add(B, [n * 0.55, 1.2 + o * 0.5]), add(B, [n * 0.9, 3.2 + o]), add(B, [n * 0.45, h * 0.55 + 1 + o * 0.7]), add(B, [-1, h * 0.6])], 5, true), shade(c, 0.1), { deep: 1.6, width: 1 });
    g.circle([28.5, -65], 2.9, { fill: look.edge, stroke: tit ? shade(look.soot, 0.35) : look.cream, width: 1 }); g.circle([27.6, -66], 0.85, { fill: look.cream });
  });
}
/** A garden snail with a coiled, banded shell, facing right. size: length of the shell. color: the shell, bands: 0 to 5 dark stripes. out: 0 hidden in its shell, 1 out and crawling. */
export function snail(g, look, { at = [0, 0], size = 60, rot = 0, flip = false, color = look.wheat, bands = 3, out = 1, alpha: a = 1 }) {
  const k = size / 60, turns = 3.1, R = (th) => 34 * Math.exp(-0.2 * th), C = [-6, -29], pt = (th, u) => { const o = R(th), i = R(th + TAU), r = lerp(i, o, u), t = 0.72 + th; return [C[0] + r * Math.cos(t) * 1.04, C[1] + r * Math.sin(t) * 0.94]; };
  return g.with({ at, rot, scale: [flip ? -k : k, k], alpha: a }, () => {
    g.shadow([4, 6], 54, 9, 0.3); const flesh = mix(look.skin, look.bark, 0.45);
    if (out > 0.02) { const e = lerp(-6, 0, out); for (const [x, y, t] of [[49, -29, 1.8], [56, -25, 1.8], [54, -4, 1.2], [58, -6, 1.2]]) { const b = [40 - 26 * (1 - out), y < -10 ? -12 : -5], q = [lerp(b[0], x, out), lerp(b[1], y, out)]; g.line([b, q], { stroke: look.edge, thick: t + 2 * g.px }).line([b, q], { stroke: flesh, thick: t }); g.circle(q, t * 0.95, { fill: look.edge }); }
      wax(g, look, through([[-46, 5], [-30, -3], [0, -9], [24 + e, -13], [40 + e, -17], [47 + e, -11], [46 + e, -3], [40 + e, 4], [10, 6], [-20, 6.5]].map(([x, y]) => [x > 20 ? x - 26 * (1 - out) : lerp(x * 0.5, x, out), y]), 6, true), flesh, { deep: 6 }); }
    const N = 90; for (let j = 0; j < Math.ceil(turns); j++) { const a0 = j * TAU, b0 = Math.min(turns, j + 1) * TAU, w = [...range(N / (j + 1) + 1, (i, n = Math.round(N / (j + 1))) => pt(lerp(a0, b0, i / n), 1)), ...range(N / (j + 1) + 1, (i, n = Math.round(N / (j + 1))) => pt(lerp(b0, a0, i / n), 0))];
      wax(g, look, w, shade(color, 0.05 * j), { deep: 5 / (j + 1), width: 1 });
      if (bands) g.line(range(bands, (i) => { const u = (i + 0.8) / (bands + 0.6); return range(N / (j + 1) + 1, (q, n = Math.round(N / (j + 1))) => pt(lerp(a0, b0, q / n), u)); }), { stroke: mix(look.edge, look.bark, 0.25), thick: 9.5 / (bands + 1.4) / (1 + j * 1.6), alpha: 0.88, cap: "butt" }); }
    g.line(range(34, (i) => { const th = i * 0.24; return [pt(th, 0.94), pt(th - 0.07, 0.5), pt(th, 0.06)]; }), { stroke: look.edge, thick: 0.35, alpha: 0.35 }); g.line(range(26, (i) => pt(2.7 + i * 0.05, 0.84)), { stroke: look.cream, thick: 2.2, alpha: 0.55 });
  });
}
/** An open human hand, palm toward us, fingers up. The wrist is at `at`. size: wrist to fingertip. color: its skin. */
export function hand(g, look, { at = [0, 0], size = 100, rot = 0, flip = false, color = mix(look.bark, look.jelly, 0.45), alpha: a = 1 }) {
  const k = size / 104, F = [[[[-13, -30], [-26, -44], [-37, -60]], 13], [[[-13.5, -50], [-17, -72], [-19.5, -90]], 11.4], [[[-3.5, -52], [-4.5, -78], [-5, -98]], 12], [[[6.5, -50], [8.5, -74], [9.5, -92]], 11.4], [[[15.5, -46], [19.5, -64], [22.5, -77]], 9.8], [[[0, -4], [0, 20]], 25]], palm = through([[-19, -53], [-8, -57], [8, -57], [19, -51], [21, -34], [14, -6], [0, 0], [-12, -5], [-19, -22]], 6, true);
  return g.with({ at, rot, scale: [flip ? -k : k, k], alpha: a }, () => {
    const all = (o, c) => { for (const [p, t] of F) g.line(through(p, 8), { stroke: c, thick: t + o }); g.poly(palm, { fill: c, stroke: c, thick: o || 0.1 }); }; all(2.6 * g.px, look.edge); all(0, shade(color, -0.1)); const L = sun(g);
    for (const [p, t] of F) g.line(through(p, 8).map((q) => add(q, L, t * 0.08)), { stroke: color, thick: t * 0.78 }); g.with({ clip: palm }, () => { g.poly(palm.map((q) => add(q, L, 2.5)), { fill: color }); g.ellipse([-10, -24], 8, 14, { fill: shade(color, 0.22), alpha: 0.5 }, -0.3); g.ellipse([10, -20], 7, 15, { fill: shade(color, 0.22), alpha: 0.4 }, 0.15); });
    if (size > 40 * g.px) { g.line([through([[-17, -40], [-6, -44], [8, -40], [19, -44]], 6), through([[-18, -36], [-4, -34], [10, -26]], 6), through([[-10, -44], [-5, -30], [-6, -12]], 6)], { stroke: shade(color, -0.42), width: 1, alpha: 0.75 }); for (const [p, t] of F.slice(0, 5)) for (const u of [0.42, 0.68]) { const q = track(through(p, 8)), m = q.at(q.L * u), n = perp(m.dir); g.line([add(m.p, n, -t * 0.32), add(m.p, n, t * 0.32)], { stroke: shade(color, -0.42), width: 0.9, alpha: 0.7 }); } }
  });
}
// ---- Other living things, small, for the ends of a family tree --------------------------------------------------------------------
const KIND = {
  bacterium(g, look) { g.line(range(4, (k) => range(26, (i) => [-30 - i * 1.7, (k - 1.5) * 6 + Math.sin(i * 0.55 + k) * (3 + i * 0.12) + (k - 1.5) * i * 0.35])), { stroke: look.edge, thick: 1.5 }); const s = [...range(17, (i) => polar(17, -Math.PI / 2 + (i / 16) * Math.PI, [24, 0])), ...range(17, (i) => polar(17, Math.PI / 2 + (i / 16) * Math.PI, [-20, 0]))]; wax(g, look, s, look.teal, { deep: 9 }); g.line(through(range(14, (i) => [-22 + i * 3.6, 7 * Math.sin(i * 2.3)]), 6), { stroke: look.cream, thick: 2, alpha: 0.8 }); g.line(range(22, (i) => { const t = (i / 22) * TAU, p = Math.cos(t) > 0 ? [24 + 17 * Math.cos(t), 17 * Math.sin(t)] : [-20 + 17 * Math.cos(t), 17 * Math.sin(t)]; return [p, add(p, polar(6, t))]; }), { stroke: look.edge, thick: 0.9 }); },
  archaeon(g, look) { const s = blob(27, 5, 0.32, 30); g.line(range(9, (i) => { const t = (i / 9) * TAU; return through([polar(24, t), polar(36, t + 0.2), polar(46, t - 0.05)], 6); }), { stroke: look.edge, thick: 1.4 }); wax(g, look, through(s, 3, true), look.stain, { deep: 9 }); lumps(g, look, [[-6, -4, 5], [7, 5, 4], [6, -9, 3]], mix(look.stain, look.cream, 0.5), { width: 0.8 }); },
  slipper(g, look) { const s = through([[-42, 6], [-34, -10], [-12, -17], [18, -15], [38, -4], [42, 6], [30, 13], [8, 10], [-10, 17], [-32, 16]], 6, true); g.line(s.filter((_, i) => i % 2).map((p) => { const u = unit(p); return [p, add(p, [u[0] * 4 + 1.5, u[1] * 6])]; }), { stroke: look.edge, thick: 0.9 }); cellBody(g, look, s, { r: 24, shadow: false, grain: 0, rim: 0.09 }); g.ellipse([-6, 0], 11, 7, { fill: look.stain, stroke: look.edge, width: 0.8 }, 0.3); lumps(g, look, [[-28, 4, 4.5], [22, -3, 5], [12, 4, 3]], look.wheat, { width: 0.8 }); },
  seaweed(g, look) { const c = mix(look.teal, look.wheat, 0.35); for (const [x, h, s] of [[-14, 66, 1], [12, 74, -1], [0, 92, 1]]) { const p = range(20, (i) => [x * (i / 19) * 1.3 + s * 6 * Math.sin(i * 0.5), 44 - (i / 19) * h]), T = track(p), L = [], R = []; p.forEach((_, i) => { const q = T.at((T.L * i) / 19), n = perp(q.dir), w = 8.5 * Math.sin(Math.PI * clamp(0.1 + (i / 19) * 0.9)) ** 0.8 + 1.4 * Math.sin(i * 1.9); L.push(add(q.p, n, w)); R.unshift(add(q.p, n, -w)); }); wax(g, look, [...L, ...R], c, { deep: 5 }); g.line(p, { stroke: shade(c, -0.4), thick: 1.4 }); } },
  fern(g, look) { const c = mix(look.teal, look.wheat, 0.45), p = cubic([-6, 48], [-8, 10], [2, -20], [30, -44], 40), T = track(p); g.line(p, { stroke: look.edge, thick: 3 }); for (let i = 21; i >= 1; i--) for (const s of [-1, 1]) { const u = i / 22, q = T.at(T.L * lerp(0.12, 1, u)), n = perp(q.dir), l = 27 * (1 - u) ** 0.75 + 2, d = unit(add(q.dir, n, s * 1.5)), m = perp(d), w = 2.7 * (1 - u * 0.5); wax(g, look, through([q.p, add(add(q.p, d, l * 0.45), m, w), add(q.p, d, l), add(add(q.p, d, l * 0.45), m, -w)], 5, true), shade(c, s > 0 ? -0.1 : 0.08), { deep: 2, width: 0.7 }); } g.line(p, { stroke: shade(c, 0.35), thick: 1.1 }); },
  daisy(g, look) { g.line(cubic([4, 50], [6, 30], [0, 10], [0, -14], 20), { stroke: look.edge, thick: 4.2 }); g.line(cubic([4, 50], [6, 30], [0, 10], [0, -14], 20), { stroke: mix(look.teal, look.wheat, 0.45), thick: 2.6 }); for (let i = 0; i < 15; i++) { const t = (i / 15) * TAU, d = polar(1, t), n = perp(d), o = [0, -16]; wax(g, look, through([add(o, d, 6), add(add(o, d, 20), n, 4.6), add(o, d, 31), add(add(o, d, 20), n, -4.6)], 5, true), look.cream, { deep: 3, width: 0.8 }); } lumps(g, look, [[0, -16, 9.5]], look.wheat); g.line(range(24, (i) => { const p = polar(8 * Math.sqrt(i / 24), i * 2.4, [0, -16]); return [p, [p[0] + 0.01, p[1]]]; }), { stroke: shade(look.wheat, -0.4), thick: 1.4 }); },
  mushroom(g, look) { wax(g, look, through([[-8, -6], [-7, 20], [-12, 42], [0, 47], [12, 42], [7, 20], [8, -6]], 6, true), look.cream, { deep: 6 }); wax(g, look, through([[-40, -2], [-20, 5], [0, 7], [20, 5], [40, -2], [20, -8], [-20, -8]], 6, true), shade(look.jelly, -0.1), { deep: 4 }); g.line(range(17, (i) => { const x = -36 + i * 4.5; return [[x * 0.25, -3], [x, 3 - (x * x) / 420]]; }), { stroke: look.edge, thick: 0.7, alpha: 0.6 }); wax(g, look, through([[-41, -2], [-36, -22], [-16, -40], [12, -41], [34, -24], [41, -2], [20, -7], [-20, -7]], 6, true), look.skin, { deep: 13 }); for (const [x, y, r] of [[-20, -22, 5], [-2, -31, 4.4], [16, -24, 5.6], [4, -15, 3.6], [29, -12, 3.4], [-31, -10, 3.2]]) g.ellipse([x, y], r, r * 0.8, { fill: look.cream, stroke: look.edge, width: 0.8 }); },
  jellyfish(g, look) { const c = mix(look.stain, look.jelly, 0.55); g.line(range(9, (k) => range(24, (i) => [(-24 + k * 6) * (1 - i * 0.008) + Math.sin(i * 0.42 + k * 1.3) * (1 + i * 0.13), -4 + i * (2 + 0.3 * hash(k, 3))])), { stroke: look.edge, thick: 1.3, alpha: 0.8 }); for (const k of [-1, 0, 1]) { const p = range(16, (i) => [k * 9 + Math.sin(i * 0.9 + k) * 3.4, -6 + i * 2.8]); g.line(p, { stroke: look.edge, thick: 6.4 }).line(p, { stroke: look.jelly, thick: 4.8 }); } wax(g, look, through([[-35, -4], [-33, -24], [-16, -42], [16, -42], [33, -24], [35, -4], [22, -8], [11, -3], [0, -8], [-11, -3], [-22, -8]], 6, true), c, { deep: 12 }); g.line(range(5, (i) => cubic([0, -40], [(i - 2) * 9, -38], [(i - 2) * 14, -24], [(i - 2) * 13.5, -9], 12)), { stroke: look.cream, thick: 1.2, alpha: 0.6 }); },
  fish(g, look) { const c = mix(look.teal, look.cream, 0.25), s = through([[42, 0], [30, -11], [8, -18], [-14, -11], [-28, -4], [-28, 4], [-14, 11], [8, 17], [30, 10]], 7, true); wax(g, look, through([[-24, 0], [-36, -8], [-48, -18], [-43, 0], [-48, 18], [-36, 8]], 5, true), look.wheat, { deep: 5 }); wax(g, look, through([[14, -14], [2, -29], [-16, -22], [-12, -9]], 5, true), look.wheat, { deep: 4 }); wax(g, look, through([[4, 13], [-4, 26], [-13, 20], [-8, 8]], 5, true), look.wheat, { deep: 4 }); wax(g, look, s, c, { deep: 9 }); g.with({ clip: s }, () => { for (let j = -4; j <= 4; j++) for (let i = -4; i < 3; i++) g.arc([i * 7 + (j % 2 ? 3.5 : 0) - 2, j * 4.4], 4.4, -1.4, 1.4, { stroke: shade(c, -0.4), width: 0.8, alpha: 0.7 }); }); g.line(range(9, (i) => polar(14, -0.8 + (i / 8) * 1.6, [10, 0])), { stroke: look.edge, width: 1.1 }); g.circle([32, -3], 3.1, { fill: look.cream, stroke: look.edge, width: 1 }).circle([32.6, -3], 1.6, { fill: look.edge }); },
};
/** Any living thing as a small drawing about 100 units across, its middle at `at`: bacterium, archaeon, slipper, seaweed, fern, daisy, mushroom, jellyfish, fish,
 *  snail, moth, bird or hand. For the ends of a family tree. dark: for the moth, 0 pale, 1 black. */
export function living(g, look, kind, { at = [0, 0], size = 100, flip = false, rot = 0, dark = 0 } = {}) {
  const k = size / 100, [x, y] = at;
  if (kind === "moth") return moth(g, look, { at: [x, y - 2 * k], size: size * 1.02, dark, rot, shadow: 0.3 }); if (kind === "snail") return snail(g, look, { at: [x - 4 * k * (flip ? -1 : 1), y + 24 * k], size: size * 0.62, flip });
  if (kind === "bird") return bird(g, look, { at: [x + (flip ? -10 : 10) * k, y + 32 * k], size: size * 0.88, flip }); if (kind === "hand") return hand(g, look, { at: [x, y + 42 * k], size: size * 0.98, flip, rot });
  return g.with({ at, rot, scale: [flip ? -k : k, k] }, () => KIND[kind](g, look));
}
