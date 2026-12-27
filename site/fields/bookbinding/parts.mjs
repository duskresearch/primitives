// Objects shared by the Bookbinding drawings. All of them are solids: make a space first (engine/solid.mjs), then w.done().
//   Sizes      PAGE, PAPER, GATHER
//   Paper      leaf, foldedSheet (with impose and packet), gathering, ream
//   Sewing     block, stitches (with holes and sewing), thread (with slack), needle, staple
//   Covers     book (a case, with or without its pages), weave
//   Tools      rest (the shadow under a thing), boneFolder, cut (for flat drawings of things cut through)
// Directions: y runs along the spine, with the head of the page away from you (+y) and the tail toward you (-y).
// A leaf's angle is measured at the fold: 0 lies to the right, 90 stands straight up, 180 lies to the left.
// Every object takes at: [x, y, z] and turn: [["x", 90], ...], as the solids kit does, and layer (a higher one is painted later).
// A thing that lies on another, such as thread, a needle or a staple on a page, needs layer: 1 or more.
import { P, add, clamp, dist, lerp, perp, rad, range, smooth, sub, unit } from "../../engine/math.mjs";
import { alpha as see, mix, shade } from "../../engine/color.mjs";
import { add3, mid3, turned, unit3 } from "../../engine/solid.mjs";

/** A page is 100 wide and 141 high, so one unit is about 1.5 mm on a paperback. PAPER is one leaf and GATHER is a closed gathering
 *  of eight leaves: both are drawn about ten times too thick, or nobody could see them. */
export const PAGE = [100, 141], PAPER = 1, GATHER = 9;
const [PW, PH] = PAGE, dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const place = ({ at = [0, 0, 0], turn = [] }) => ({ pt: (q) => add3(turned(q, turn), at), dir: (n) => turned(n, turn) });

// ---- Paper. One mesh draws every bent sheet: a grid along the bend (s) and across it (a), one or more layers thick.
// layers: [{ off, color, up, down }], where up and down are { draw(g, box), M: (X, Y) => [s, a] } printing, X right and Y down as you look at that side.
function mesh(w, look, { s, a, at: P3, layers, layer = 0, nudge = 0, alpha = 1, edge = look.edge, width = 1, T, crease = [], ends = [true, true], split = -1, lying = false }) {
  const g = w.g, ni = s.length - 1, nj = a.length - 1, mid = layers.reduce((m, l) => m + l.off, 0) / layers.length;
  const grid = (off) => s.map((q, i) => a.map((v) => T.pt(P3(q, v, off, i)))), G0 = grid(mid);
  const nrm = (G, i, j) => unit3(cross3(sub3(G[i + 1][j], G[i][j]), sub3(G[i][j + 1], G[i][j]))), jm = nj >> 1, sign = range(ni, (i) => (dot3(nrm(G0, i, jm), w.eye) >= 0 ? 1 : -1));
  let i0 = 0;
  for (let i = 1; i <= ni; i++) {
    if (i < ni && sign[i] === sign[i0] && i !== split) continue;
    const A = i0, B = i, up = sign[A] > 0, order = [...layers].sort((p, q) => (up ? p.off - q.off : q.off - p.off)); i0 = i;
    let c; if (!lying) c = mid3(range(B - A + 1, (k) => mid3([G0[A + k][0], G0[A + k][nj]])));
    else { let k = A; const h = (s[A] + s[B]) / 2; while (k < B - 1 && s[k + 1] < h) k++; const t = clamp((h - s[k]) / Math.max(1e-6, s[k + 1] - s[k])), on = (q) => [0, 1, 2].map((d) => lerp(G0[k][q][d], G0[k + 1][q][d], t)); c = mid3([on(0), on(nj)]); } // leaves that lie on one another are sorted by their true middle. The points crowd at the fold, more on one sheet than on another, and their average once put page 7 over page 3
    w.paint(c, () => g.with({ alpha }, () => order.forEach((l, li) => {
      const G = grid(l.off), last = li === order.length - 1, cells = [];
      for (let i = A; i < B; i++) for (let j = 0; j < nj; j++) { const q = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]; cells.push({ i, j, q, d: w.depth(mid3(q)) }); }
      cells.sort((p, q) => q.d - p.d);
      const face = up ? l.up : l.down;
      for (const c of cells) {
        const n = nrm(G, c.i, c.j), f = dot3(n, w.eye) >= 0 ? n : n.map((v) => -v), k = w.tone(f, l.color), q = c.q.map(w.p);
        g.poly(q, { fill: k, stroke: k, width: 0.8 });
        if (!last || !face?.draw) continue;
        // printing: work out where this cell's piece of the flat page lands, and draw only that piece
        const ds = s[c.i + 1] - s[c.i], da = a[c.j + 1] - a[c.j]; if (ds < 1e-6 || da < 1e-6) continue;
        const S = [(q[1][0] - q[0][0] + q[2][0] - q[3][0]) / (2 * ds), (q[1][1] - q[0][1] + q[2][1] - q[3][1]) / (2 * ds)], V = [(q[3][0] - q[0][0] + q[2][0] - q[1][0]) / (2 * da), (q[3][1] - q[0][1] + q[2][1] - q[1][1]) / (2 * da)], m = [(q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4];
        const o = face.M(0, 0), ex = sub(face.M(1, 0), o), ey = sub(face.M(0, 1), o), to = (d) => [S[0] * d[0] + V[0] * d[1], S[1] * d[0] + V[1] * d[1]], X = to(ex), Y = to(ey), O = add(m, to([o[0] - (s[c.i] + s[c.i + 1]) / 2, o[1] - (a[c.j] + a[c.j + 1]) / 2])), area = Math.abs(X[0] * Y[1] - X[1] * Y[0]);
        if (area < 2e-3) continue;
        const inv = (p) => { const d = [p[0] - o[0], p[1] - o[1]], D = ex[0] * ey[1] - ex[1] * ey[0]; return [(d[0] * ey[1] - d[1] * ey[0]) / D, (ex[0] * d[1] - ex[1] * d[0]) / D]; }, k0 = inv([s[c.i], a[c.j]]), k1 = inv([s[c.i + 1], a[c.j + 1]]);
        const e = 1.1 * g.px, us = unit(sub(add(q[1], q[2]), add(q[0], q[3]))), ua = unit(sub(add(q[3], q[2]), add(q[0], q[1]))), wide = q.map((p, k) => add(add(p, us, k === 1 || k === 2 ? e : -e), ua, k > 1 ? e : -e));
        g.with({ clip: wide }, () => { const px = g.px; g.ctx.transform(X[0], X[1], Y[0], Y[1], O[0], O[1]); g.px = px / Math.sqrt(area); face.draw(g, [Math.min(k0[0], k1[0]), Math.min(k0[1], k1[1]), Math.max(k0[0], k1[0]), Math.max(k0[1], k1[1])]); g.px = px; });
      }
      const run = (j) => range(B - A + 1, (k) => w.p(G[A + k][j])), end = (i) => G[i].map(w.p), stroke = edge && (last ? edge : shade(l.color, -0.62));
      if (last) for (const q of crease) { const i = s.findIndex((v) => Math.abs(v - q) < 1e-6); if (i > A && i < B) g.line(end(i), { stroke: shade(l.color, -0.4), width: 0.9, alpha: 0.7 }); }
      if (edge) g.line([run(0), run(nj), ...((A > 0 || ends[0]) && !(A === split && sign[A] === sign[A - 1]) ? [end(A)] : []), ...((B < ni || ends[1]) && !(B === split && sign[B] === sign[B - 1]) ? [end(B)] : [])], { stroke, width: last ? width : 0.7 });
    })), { layer, nudge });
  }
}
/** A curve in the x-z plane that leaves the fold at one angle and reaches its free edge at another, turning mostly near the fold. */
export function bend(L, from, to = from, n = Math.abs(from - to) < 0.5 ? 1 : 12, quick = 3) {
  const s = range(n + 1, (i) => L * (i / n) ** 1.5), dir = (q) => rad(to + (from - to) * (Math.exp((-quick * q) / L) - Math.exp(-quick)) / (1 - Math.exp(-quick))), pts = [[0, 0]], M = 8;
  for (let i = 1; i <= n; i++) { let [x, z] = pts[i - 1]; for (let k = 0; k < M; k++) { const f = dir(lerp(s[i - 1], s[i], (k + 0.5) / M)), h = (s[i] - s[i - 1]) / M; x += Math.cos(f) * h; z += Math.sin(f) * h; } pts.push([x, z]); }
  return { s, pts, dir: s.map(dir) };
}
/** A big page number, set in the middle of a page at [x, y]. */
export const numeral = (g, look, n, [x, y] = [0, 0], o = {}) => g.with({ at: [x, y], rot: o.flip ? Math.PI : 0 }, () => g.type(String(n), [0, (o.size ?? 74) * 0.32], o.size ?? 74, { fill: o.fill ?? look.print, base: "alphabetic", weight: 500, track: String(n).length > 1 ? -2 : 0 }));
const printing = (look, what) => (what == null ? undefined : typeof what === "function" ? what : (g) => numeral(g, look, what));

/** One leaf of paper hinged at a fold. from, to: its angle at the fold and at its free edge, so different numbers bend it.
 *  up, down: a page number or a drawing (g) => {} with [0, 0] in the middle of the page. At angle 0, up faces up.
 *  W, H: its size. Use turn: [["x", 90]] to stand the page on its tail, facing you. */
export function leaf(w, look, { from = 0, to = from, W = PW, H = PH, color = look.paper, up, down, n, quick, ...o }) {
  const c = bend(W, from, to, n, quick), nm = c.dir.map((f) => [-Math.sin(f), Math.cos(f)]);
  mesh(w, look, { ...o, T: place(o), s: c.s, a: [-H / 2, H / 2], at: (_, v, off, i) => [c.pts[i][0] + nm[i][0] * off, v, c.pts[i][1] + nm[i][1] * off], layers: [{ off: 0, color, up: { draw: printing(look, up), M: (X, Y) => [X + W / 2, -Y] }, down: { draw: printing(look, down), M: (X, Y) => [W / 2 - X, -Y] } }] });
  return w;
}

// ---- Folding. A sheet is folded in half `folds` times, always across its long side, and the last fold becomes the spine (on the left).
const axisOf = (n, k) => ((n - 1 - k) % 2 === 0 ? "x" : "y"), wide = (n) => PW * 2 ** Math.ceil(n / 2), high = (n) => PH * 2 ** Math.floor(n / 2);
const over = (p, x, c) => (x ? { ...p, sx: -p.sx, tx: 2 * c - p.tx, front: !p.front } : { ...p, sy: -p.sy, ty: 2 * c - p.ty, front: !p.front });
/** The size of the flat sheet that folds down to one page: 1 fold gives 4 pages, 2 give 8, 3 give 16. */
export const sheetSize = (folds) => [wide(folds), high(folds)];
/** Folds a sheet on paper, for real, and says where every page lands. Returns { front, back }, each a list of { page, x, y, flip },
 *  measured from the middle of the sheet as you look at that side (x right, y down). flip means upside down. */
export function impose(n = 3, first = 1) {
  let box = [-wide(n) / 2, -high(n) / 2, wide(n) / 2, high(n) / 2], ps = [{ sx: 1, sy: 1, tx: 0, ty: 0, front: true }];
  for (let k = 0; k < n; k++) { const x = axisOf(n, k) === "x", c = x ? (box[0] + box[2]) / 2 : (box[1] + box[3]) / 2; ps = [...ps, ...[...ps].reverse().map((p) => over(p, x, c))]; box = x ? [c, box[1], box[2], box[3]] : [box[0], box[1], box[2], c]; }
  const out = { front: [], back: [] }, cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
  ps.reverse().forEach((p, i) => { const u = (cx - p.tx) / p.sx, v = (cy - p.ty) / p.sy; for (const upper of [true, false]) { const front = p.front === upper; out[front ? "front" : "back"].push({ page: first + 2 * i + (upper ? 0 : 1), x: front ? u : -u, y: -v, flip: p.sy < 0 }); } });
  return out;
}
/** Where the folded packet is now: its middle [x, y] and how thick it is. Subtract the middle from `at` to keep it still while it folds. */
export function packet(folds) {
  const n = folds.length; let box = [-wide(n) / 2, -high(n) / 2, wide(n) / 2, high(n) / 2], c = [0, 0], N = 1;
  for (let k = 0; k < n && folds[k] > 0; k++) { const x = axisOf(n, k) === "x", m = x ? (box[0] + box[2]) / 2 : (box[1] + box[3]) / 2; box = x ? [m, box[1], box[2], box[3]] : [box[0], box[1], box[2], m]; c = P(c, [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], smooth(folds[k])); N *= 2; if (folds[k] < 1) break; }
  return { c, z: N * PAPER };
}
/** A sheet lying flat, folded in half again and again. folds: [1, 0.4, 0] means one fold done, the second under way, the third to come.
 *  Do one fold at a time. numbers: true prints the pages where they must go. first: the first page number.
 *  lead (0 to 0.6) lets the near corner run ahead, so the sheet curls. print: (g, side) => {} draws something else on the "front" or "back".
 *  shadow: how dark the curling half makes the paper under it. */
export function foldedSheet(w, look, { folds = [0], first = 1, numbers = true, color = look.sheet, lead = 0, print, shadow = 0.5, layer = 0, size = 74, ...o }) {
  const n = folds.length, T = place(o), art = numbers || print ? impose(n, first) : null, g = w.g;
  const side = (name) => (print ? (g, b) => print(g, name, b) : numbers ? (g, b) => { for (const q of art[name]) if (q.x > b[0] - 48 && q.x < b[2] + 48 && q.y > b[1] - 40 && q.y < b[3] + 40) numeral(g, look, q.page, [q.x, q.y], { flip: q.flip, size }); } : undefined);
  let box = [-wide(n) / 2, -high(n) / 2, wide(n) / 2, high(n) / 2], ps = [{ sx: 1, sy: 1, tx: 0, ty: 0, front: true }];
  const lie = (b, list, at, ends) => { // the part that is lying still
    const N = list.length;
    mesh(w, look, { T, layer: at, ends, s: [b[0], b[2]], a: [b[1], b[3]], at: (s, a, off) => [s, a, off], layers: list.map((p, i) => ({ off: (i + 0.5) * PAPER, color, up: i === N - 1 ? facing(p, true, (x, y) => [x, y]) : null, down: i === 0 ? facing(p, false, (x, y) => [x, y]) : null })) });
  };
  const facing = (p, upper, to) => { const front = p.front === upper, f = front ? 1 : -1; return { draw: side(front ? "front" : "back"), M: (X, Y) => to(p.sx * f * X + p.tx, -p.sy * Y + p.ty) }; };
  for (let k = 0; k < n; k++) {
    const t = clamp(folds[k]); if (t <= 0) break;
    const x = axisOf(n, k) === "x", c = x ? (box[0] + box[2]) / 2 : (box[1] + box[3]) / 2, stay = x ? [c, box[1], box[2], box[3]] : [box[0], box[1], box[2], c], move = x ? [box[0], box[1], c, box[3]] : [box[0], c, box[2], box[3]];
    if (t >= 0.999) { ps = [...ps, ...[...ps].reverse().map((p) => over(p, x, c))]; box = stay; continue; }
    const N = ps.length, L = x ? c - box[0] : box[3] - c, D = x ? [-1, 0] : [0, 1], A = perp(D), C = x ? [c, 0] : [0, c], range2 = x ? [-box[3], -box[1]] : [-box[2], -box[0]], a0 = range2[0], a1 = range2[1];
    const turnBy = (v) => { const u = lead ? ((v - a0) / (a1 - a0)) * (x ? 1 : -1) + (x ? 0 : 1) : 0; return Math.PI * smooth(clamp((t / 0.82) * (1 + lead * u * (1 - t)))); }, loose = L * lerp(0.86, 0.012, smooth(clamp((t - 0.35) / 0.65))), tight = Math.max(loose, N * PAPER * 0.8);
    const curl = (s, v) => { const th = Math.max(1e-4, turnBy(v)), k = th / tight, u = Math.min(s, tight), f = k * u; return { x: Math.sin(f) / k + (s - u) * Math.cos(th), z: (1 - Math.cos(f)) / k + (s - u) * Math.sin(th), f }; };
    const m = Math.max(3, Math.ceil(turnBy(a1) / rad(7))), s = [...range(m + 1, (i) => (tight * i) / m), ...(lead ? [lerp(tight, L, 0.33), lerp(tight, L, 0.67)] : []), L], a = lead ? range(11, (j) => lerp(a0, a1, j / 10)) : [a0, a1];
    const loc = (px, py) => { const d = [px - C[0], py - C[1]]; return [d[0] * D[0] + d[1] * D[1], d[0] * A[0] + d[1] * A[1]]; };
    lie(stay, ps, layer, x ? [false, true] : [true, true]);
    let reach = 0; for (const v of a) for (const q of s) reach = Math.max(reach, -curl(q, v).x);
    if (shadow && reach > 1) { const R = Math.min(L, reach * 1.12), q = (r, v) => w.p(T.pt([C[0] - D[0] * r + A[0] * v, C[1] - D[1] * r + A[1] * v, N * PAPER])), k = shadow * smooth(reach / (L * 0.5)); w.paint(T.pt([C[0], C[1], N]), () => g.poly([q(0, a0), q(0, a1), q(R, a1), q(R, a0)], { fill: g.linear(q(0, 0), add(q(0, 0), perp(unit(sub(q(0, a1), q(0, a0)))), dot2(sub(q(R, 0), q(0, 0)), perp(unit(sub(q(0, a1), q(0, a0)))))), [[0, see(look.shadow, k)], [0.6, see(look.shadow, k * 0.55)], [1, see(look.shadow, 0)]]) }), { layer: layer + 0.01 }); }
    mesh(w, look, { T, layer: layer + 0.02, ends: [false, true], s, a, at: (q, v, off) => { const r = curl(q, v), X = r.x - Math.sin(r.f) * off, Z = r.z + Math.cos(r.f) * off; return [C[0] + D[0] * X + A[0] * v, C[1] + D[1] * X + A[1] * v, N * PAPER + Z]; }, layers: ps.map((p, i) => ({ off: (i + 0.5 - N) * PAPER, color, up: i === N - 1 ? facing(p, true, loc) : null, down: i === 0 ? facing(p, false, loc) : null })) });
    return w;
  }
  lie(box, ps, layer);
  return w;
}
const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];

/** Folded sheets nested one inside the next, with the fold at [0, 0]. sheets: 4 makes 8 leaves and 16 pages.
 *  angles: one per leaf in reading order, each a number or [at the fold, at the free edge]. all 0 is closed and lying with its spine on the left,
 *  all 90 is closed and standing on its fold. Leave angles out and use open (0 to 180): the front half of the leaves turned over.
 *  first: number of the first page, or null for blank. print: (g, page) => {} draws something else on each page. trim: 0 leaves the
 *  inner sheets poking out past the outer ones, as folding makes them, 1 cuts the edge flush. show: how many sheets, from the outside in. */
export function gathering(w, look, { sheets = 4, open = 0, angles, first = 1, print, color = look.sheet, colors, trim = 1, W = PW, H = PH, show = sheets, size, n, quick, gap = 0, ...o }) {
  const T = place(o), N = sheets * 2, ang = (i) => { const q = angles ? angles[i] : i < sheets ? open : 0; return Array.isArray(q) ? q : [q, q]; };
  for (let k = 0; k < Math.min(sheets, show); k++) {
    const j = N - 1 - k, r = (sheets - k - 0.5) * (PAPER + gap), Lk = W + (1 - trim) * Math.PI * 0.5 * k * (PAPER + gap), A = bend(Lk, ...ang(k), n, quick), B = bend(Lk, ...ang(j), n, quick), p = [], s = [];
    const push = (x, z) => { if (p.length) s.push(s.at(-1) + Math.max(1e-3, dist(p.at(-1), [x, z]))); else s.push(0); p.push([x, z]); };
    const nA = A.dir.map((f) => [-Math.sin(f), Math.cos(f)]), nB = B.dir.map((f) => [-Math.sin(f), Math.cos(f)]);
    for (let i = A.pts.length - 1; i >= 0; i--) push(A.pts[i][0] + nA[i][0] * r, A.pts[i][1] + nA[i][1] * r);
    const e0 = s.at(-1), f0 = A.dir[0] + Math.PI / 2, f1 = B.dir[0] + 1.5 * Math.PI; if (f1 - f0 > 0.05) for (let i = 1, m = Math.max(2, Math.ceil((f1 - f0) / 0.4)); i < m; i++) { const f = lerp(f0, f1, i / m); push(r * Math.cos(f), r * Math.sin(f)); }
    const e1i = p.length, split = Math.round((A.pts.length + e1i - 1) / 2); for (let i = 0; i < B.pts.length; i++) push(B.pts[i][0] - nB[i][0] * r, B.pts[i][1] - nB[i][1] * r);
    const e1 = s[e1i], mid = (e0 + e1) / 2, pg = (i, lower) => first + 2 * i + (lower ? 1 : 0), on = print || first != null, put = (g, page, x) => (print ? g.with({ at: [x, 0] }, () => print(g, page)) : numeral(g, look, page, [x, 0], { size }));
    const c0 = Lk / 2 + (e1 - e0) / 2; // middle of a page, measured from the fold
    mesh(w, look, { ...o, T, s, split, a: [-H / 2, H / 2], at: (_, v, __, i) => [p[i][0], v, p[i][1]], layers: [{ off: 0, color: colors?.[k] ?? color, up: on && { draw: (g, b) => { if (b[0] < 0) put(g, pg(k, true), -c0); if (b[2] > 0) put(g, pg(j, false), c0); }, M: (X, Y) => [mid + X, -Y] }, down: on && { draw: (g, b) => { if (b[2] > 0) put(g, pg(k, false), c0); if (b[0] < 0) put(g, pg(j, true), -c0); }, M: (X, Y) => [mid - X, -Y] } }] });
  }
  return w;
}
/** Angles for gathering(): leaves spread evenly like a fan from one angle to another, page 1 first. curl bends their free edges back. */
export const fan = (from, to, curl = 0, leaves = 8) => range(leaves, (i) => { const f = lerp(from, to, i / (leaves - 1)); return [f, f + curl * (i / (leaves - 1) - 0.5)]; });

/** A pile of flat sheets, as they come from the mill. W, D: size. count: how many edges to draw. Its top is at z = count * step. */
export function ream(w, look, { W, D, count = 14, step = 2.2, color = look.paper, loose = 1.6, ...o }) {
  const T = place(o), h = (i, k) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
  for (let i = 0; i < count; i++) w.box({ ...o, at: T.pt([i === count - 1 ? 0 : h(i, 1) * loose, i === count - 1 ? 0 : h(i, 2) * loose, i * step]), size: [W, D, step], color: i % 3 === 1 ? shade(color, -0.07) : color, edge: i === count - 1 || i === 0 ? look.edge : shade(color, -0.5), width: i === count - 1 ? 1 : 0.7, depth: 1e6 - i });
  return w;
}

// ---- Sewing. A block is a stack of closed gatherings lying down: spine at x = 0 facing left, pages out to x = 100, one GATHER of z each.
const HOLES = [-58, -41, -31, -5, 5, 31, 41, 58]; // along the spine: kettle, tape, tape, tape, kettle
/** Where the thread goes through each gathering, as y positions. The first and last are the kettle stitches, the rest sit in pairs beside the tapes. */
export const holes = () => [...HOLES];
/** Closed gatherings piled up. count: how many. mark: which one (from the bottom, 0 up) is the coral sheet, or -1. from: skip the ones below.
 *  drop: (i) => height each one still has to fall. lines: 0 hides the leaves drawn on the cut edges.
 *  page: (i) => the number printed on top of that gathering, or null. */
export function block(w, look, { count = 5, mark = -1, from = 0, drop = () => 0, W = PW, H = PH, lines = 1, page, color = look.paper, ...o }) {
  const T = place(o), g = w.g, r = GATHER / 2 - 0.35, turn = [["x", -90], ...(o.turn ?? [])], N = 14, tail = dot3(T.dir([0, -1, 0]), w.eye) > 0, head = dot3(T.dir([0, 1, 0]), w.eye) > 0, fore = dot3(T.dir([1, 0, 0]), w.eye) > 0;
  const ring = (q) => [...range(N + 1, (i) => { const f = Math.PI / 2 + (Math.PI * i) / N; return [r + q * Math.cos(f), r + 0.35 + q * Math.sin(f)]; }), [W, r + 0.35 - q], [W, r + 0.35 + q]];
  for (let i = from; i < count; i++) {
    const z = i * GATHER + drop(i), c = i === mark ? look.sheet : color, base = T.pt([0, -H / 2, z]), d = w.depth(T.pt([W / 2, 0, z + r]));
    w.extrude({ ...o, at: base, turn, shape: ring(r).map(([x, y]) => [x, -y]), h: H, color: c, smooth: true, depth: d });
    if (lines) w.paint(T.pt([W / 2, 0, z + r]), () => {
      const out = []; for (const y of [tail ? -H / 2 : null, head ? H / 2 : null]) if (y != null) for (let k = 1; k < 4; k++) { const q = ring(r * (1 - k / 4)); out.push([q.at(-1), ...q.slice(0, -1)].map(([x, v]) => w.p(T.pt([x, y, z + v])))); out.at(-1).pop(); out.push([q.at(-2), q.at(-3)].map(([x, v]) => w.p(T.pt([x, y, z + v])))); }
      if (fore) for (let k = 1; k < 8; k++) out.push([[W, -H / 2, z + 0.35 + (2 * r * k) / 8], [W, H / 2, z + 0.35 + (2 * r * k) / 8]].map((q) => w.p(T.pt(q))));
      g.line(out, { stroke: shade(c, -0.45), width: 0.8, alpha: 0.75 * lines });
    }, { layer: o.layer, nudge: d - w.depth(T.pt([W / 2, 0, z + r])) - 0.02 });
    const top = [W / 2, 0, z + 2 * r + 0.35], num = page?.(i);
    if (num != null && dot3(T.dir([0, 0, 1]), w.eye) > 0) w.decal(T.pt(top), T.dir([1, 0, 0]), T.dir([0, -1, 0]), () => numeral(g, look, num), { layer: o.layer, nudge: d - w.depth(T.pt(top)) - 0.03 });
  }
  return w;
}
/** The path of the thread that sews a block, as a list of { pts, out, k } in the order it is pulled. out: true when it runs outside the spine,
 *  where you can see it. k: which gathering. It goes along one gathering, up, and back along the next, hooking the stitch below at each end. */
export function sewing(count = 5) {
  const Y = HOLES, r = 1.1, zc = (k) => (k + 0.5) * GATHER, out = [];
  for (let k = 0; k < count; k++) {
    const ys = k % 2 ? [...Y].reverse() : Y, z = zc(k), sg = k % 2 ? -1 : 1;
    for (let i = 0; i < ys.length - 1; i++) out.push(i % 2 ? { k, out: true, pts: [[0.6, ys[i], z], [-r, ys[i] + sg * 0.8, z], [-r - 1.1, (ys[i] + ys[i + 1]) / 2, z], [-r, ys[i + 1] - sg * 0.8, z], [0.6, ys[i + 1], z]] } : { k, out: false, pts: [[2.5, ys[i], z], [2.5, ys[i + 1], z]] });
    if (k === count - 1) break;
    const y = ys.at(-1), up = zc(k + 1), hook = z - GATHER * 1.45;
    out.push({ k, out: true, kettle: true, pts: k === 0 ? [[0.6, y, z], [-1.6, y + sg * 0.6, z + 1.5], [-1.2, y, z + GATHER / 2], [-1.6, y + sg * 0.6, up - 1.5], [0.6, y, up]]
      : [[0.6, y, z], [-1.8, y - sg * 1.2, z - 1.5], [-0.9, y - sg * 2.6, z - GATHER / 2], [-1.6, y - sg * 2.4, hook + 2], [-1.4, y, hook - 0.4], [-2.6, y + sg * 2.4, hook + 2], [-2, y + sg * 2.6, z - GATHER / 2], [-2.6, y + sg * 1.2, z], [-1.8, y, up - 2], [0.6, y, up]] });
  }
  return out;
}
/** Linen thread through 3D points. r: its half thickness. */
export const thread = (w, look, points, { r = 0.8, color = look.thread, ...o } = {}) => w.tube({ points, r, color, twist: 2, edge: mix(look.edge, look.thread, 0.2), ...o });
/** The thread that has been pulled so far, on the outside of a block. pulled: 0 to 1. tapes: 0 to 1 draws the linen tapes it wraps around. Give it the block's at, turn and layer. */
export function stitches(w, look, { count = 5, pulled = 1, tapes = 1, r = 0.8, rise = 6, ...o }) {
  const T = place(o), path = sewing(count), all = path.length * pulled, seen = dot3(T.dir([-1, 0, 0]), w.eye) > 0, L = (o.layer ?? 0) + (seen ? 0.02 : -0.02);
  if (tapes) for (const y of [-36, 0, 36]) { const x = -0.6, z0 = -rise, z1 = lerp(z0, count * GATHER + rise, tapes); w.face([[x, y - 4.2, z0], [x, y - 4.2, z1], [x, y + 4.2, z1], [x, y + 4.2, z0]].map(T.pt), { color: shade(look.paper, 0.35), normal: T.dir([seen ? -1 : 1, 0, 0]), solid: true, layer: L, depth: 1e5 }); w.line([-3, -1, 1, 3].map((k) => [T.pt([x - 0.05, y + k, z0]), T.pt([x - 0.05, y + k, z1])]), { stroke: shade(look.paper, -0.35), width: 0.7, alpha: 0.6, layer: L, depth: 1e5 - 1 }); }
  path.forEach((q, i) => { const u = clamp(all - i); if (!q.out || u <= 0) return; const p = curve3(q.pts), m = Math.max(2, Math.round(p.length * u)); thread(w, look, p.slice(0, m).map(T.pt), { r, layer: L + 0.01 }); });
  return w;
}
const curve3 = (pts, n = 6) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const t = k / n; out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } out.push(pts.at(-1)); return out; };
/** A smooth thread through a few 3D points. */
export const slack = curve3;
/** A sewing needle. tip: its point, dir: the way the tip points, len: its length. Its eye is at tip minus dir times len (needleEye gives the place). */
export function needle(w, look, { tip, dir, len = 62, r = 1.3, ...o }) {
  const g = w.g, d = unit3(dir), at = (k) => add3(tip, d, -len * k), A = w.p(tip), B = w.p(at(1)), u = unit(sub(B, A)), n = perp(u), s = n[1] > 0 ? -1 : 1, R = [[0, 0.05], [0.12, 0.55], [0.35, 0.95], [0.82, 1], [0.9, 1.25], [0.97, 1.1], [1, 0.5]], side = (k) => R.map(([t, h]) => add(P(A, B, t), n, h * r * k));
  w.paint(at(0.5), () => { g.poly([...side(1), ...side(-1).reverse()], { fill: look.steel, stroke: look.edge, width: 1 }).line(R.slice(1, 5).map(([t, h]) => add(P(A, B, t), n, s * h * r * 0.4)), { stroke: shade(look.steel, 0.7), thick: r * 0.5 }).line([P(A, B, 0.88), P(A, B, 0.95)], { stroke: look.edge, thick: r * 0.8 }); }, o);
  return w;
}
export const needleEye = (tip, dir, len = 62) => add3(tip, unit3(dir), -len * 0.915);
/** A wire staple through a fold at [0, y, 0] running along y. open: 1 straight legs before it closes, 0 legs folded flat inside. up: +1 legs point up. */
export function staple(w, look, { y = 0, len = 13, leg = 7, open = 0, up = 1, r = 0.7, x = 0, z = 0, ...o }) {
  const T = place(o), h = len / 2, f = rad(lerp(4, 90, open)), foot = (s) => [[x, y + s * h, z + up * 1.6], [x, y + s * h - s * Math.cos(f) * leg * 0.92, z + up * (1.6 + Math.sin(f) * leg)]];
  return w.tube({ points: [foot(-1)[1], foot(-1)[0], [x, y - h, z], [x, y + h, z], foot(1)[0], foot(1)[1]].map(T.pt), r, color: look.steel, layer: o.layer });
}

// ---- Covers
const BOARD = 4, JOINT = 9, SQUARE = 4; // how thick a board is, the gap beside the spine, and how far a board reaches past the pages
/** Woven cloth: fine threads both ways over a box [x0, y0, x1, y1]. Lay it over anything painted look.cloth. */
export function weave(g, look, [x0, y0, x1, y1], { gap = 1.5, alpha = 0.3, color = look.cloth } = {}) {
  const v = range(Math.floor((x1 - x0) / gap), (i) => [[x0 + (i + 0.5) * gap, y0], [x0 + (i + 0.5) * gap, y1]]), h = range(Math.floor((y1 - y0) / gap), (i) => [[x0, y0 + (i + 0.5) * gap], [x1, y0 + (i + 0.5) * gap]]);
  return g.line(v, { stroke: shade(color, -0.5), width: 0.7, alpha, cap: "butt" }).line(h, { stroke: shade(color, 0.6), width: 0.7, alpha: alpha * 1.2, cap: "butt" });
}
// A page of a book that is opening: it leaves the spine straight up and settles at angle f. h: how deep it lies in its half of the book.
const settle = (f) => { const M = 60, d = Math.PI / 2 - f; let S = 0; for (let i = 0; i < M; i++) { const u = (i + 0.5) / M; S += Math.sin(d * u) / u / M; } return S > 1e-6 ? (1 - Math.sin(f)) / S : 0; };
function page(h, H, f, L, k = settle(f), n = 14) {
  const lam = Math.max(1e-6, h * k), pts = [[H - h, 0]], s = range(n + 1, (i) => L * (i / n) ** 2);
  for (let i = 1; i <= n; i++) { let [x, z] = pts[i - 1]; for (let j = 0; j < 8; j++) { const q = lerp(s[i - 1], s[i], (j + 0.5) / 8), a = f + (Math.PI / 2 - f) * Math.exp(-q / lam), dq = (s[i] - s[i - 1]) / 8; x += Math.cos(a) * dq; z += Math.sin(a) * dq; } pts.push([x, z]); }
  return { s, pts };
}
/** A whole book, resting on its spine at z = 0, opening in the middle. count gatherings, mark is the coral one (from the front, 0 up).
 *  pages: 90 shut, 0 lying open flat. boards: the same for the covers. Each can be [left, right].
 *  To lay the shut book down with its spine on the left and the front cover on top, add turn: [["y", 90]].
 *  lift: pages held above the cover. inside: false draws the cover alone, cover: false the pages alone. Boards at 0 and inside: false is a case, laid open.
 *  first: number of the first page of the book (printed on the two pages you see), or null. print: (g, side) => {} draws on "left" or "right" instead.
 *  lined: 1 when the inside of the boards is papered over. stamp: (g, side) => {} draws on the outside of the "left" (front) or "right" board, middle at [0, 0]. */
export function book(w, look, { count = 5, mark = 2, pages = 90, boards = pages, lift = 0, inside = true, cover = true, first = 1, print, lined = 0, stamp, cloth = look.cloth, layer = 0, size = 74, ...o }) {
  const g = w.g, T = place(o), H = (count * GATHER) / 2, two = (v) => (Array.isArray(v) ? v : [v, v]), pg = two(pages), bd = two(boards), L = PW, h = PH / 2, bh = h + SQUARE, ex = dot3(T.dir([1, 0, 0]), w.eye), ey = dot3(T.dir([0, 1, 0]), w.eye), ez = dot3(T.dir([0, 0, 1]), w.eye), near = ex > 0 ? 1 : -1;
  for (const sd of [-1, 1]) {
    const base = layer + (sd === near ? 0.3 : 0.1), f = rad(pg[sd < 0 ? 0 : 1]), b = rad(bd[sd < 0 ? 0 : 1]), k = settle(f), X = (x, y, z) => T.pt([sd * x, y, z]);
    const front = Math.sin(b) * sd * ex - Math.cos(b) * ez > 0; // is the outside of this board toward us
    if (cover) {
      const dir = [Math.cos(b), Math.sin(b)], out = [Math.sin(b), -Math.cos(b)], at = (t, q, y) => X(H + dir[0] * t + out[0] * q, y, dir[1] * t + out[1] * q), Lb = front ? base + 0.1 : base, t0 = JOINT, t1 = L + SQUARE, q0 = 0.8, q1 = 0.8 + BOARD, N3 = (a, c) => T.dir([sd * (dir[0] * a + out[0] * c), 0, dir[1] * a + out[1] * c]);
      const quad = (p, n, color, fill) => w.face(p, { color, fill, normal: n, solid: true, layer: Lb, depth: fill ? undefined : w.depth(mid3(p)) });
      // the cloth across the gap, pressed in to make a groove
      const J = range(7, (i) => { const u = i / 6, a = [H + 1.4, -2.2], c = [H + dir[0] * t0 + out[0] * (q1 - 0.4), dir[1] * t0 + out[1] * (q1 - 0.4)], m = [H + dir[0] * t0 * 0.5 + out[0] * 0.2 + (Math.cos(b) > 0.5 ? 0 : 0.4), dir[1] * t0 * 0.5 + out[1] * 0.2 - 0.6]; return [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * m[0] + u * u * c[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * m[1] + u * u * c[1]]; });
      mesh(w, look, { T, s: range(7), a: [-bh, bh], layer: Lb, nudge: front ? -30 : 30, ends: [false, false], at: (_, v, __, i) => [sd * J[i][0], v, J[i][1]], layers: [{ off: 0, color: cloth }] });
      quad([at(t0, q1, -bh), at(t1, q1, -bh), at(t1, q1, bh), at(t0, q1, bh)], N3(0, 1), cloth);
      quad([at(t0, q0, -bh), at(t1, q0, -bh), at(t1, q0, bh), at(t0, q0, bh)], N3(0, -1), cloth);
      quad([at(t1, q0, -bh), at(t1, q0, bh), at(t1, q1, bh), at(t1, q1, -bh)], N3(1, 0), cloth); quad([at(t0, q0, -bh), at(t0, q0, bh), at(t0, q1, bh), at(t0, q1, -bh)], N3(-1, 0), cloth);
      for (const e of [-1, 1]) quad([at(t0, q0, e * bh), at(t1, q0, e * bh), at(t1, q1, e * bh), at(t0, q1, e * bh)], T.dir([0, e, 0]), cloth);
      const flat = (q, fn, up) => { const c = at((t0 + t1) / 2, q, 0), hu = (t1 - t0) / 2, u = N3(sd * (up ? 1 : -1) * 1, 0); return w.decal(c, u, T.dir([0, -1, 0]), () => fn(hu), { layer: Lb + 0.001 }); };
      if (dot3(N3(0, 1), w.eye) > 0) flat(q1, (hu) => { weave(g, look, [-hu, -bh, hu, bh], { color: cloth }); stamp?.(g, sd < 0 ? "left" : "right"); }, false);
      else flat(q0, (hu) => { const m = 11, i = [[-hu + m, -bh + m], [hu - m, -bh + m], [hu - m, bh - m], [-hu + m, bh - m]], c = [[-hu, -bh], [hu, -bh], [hu, bh], [-hu, bh]]; weave(g, look, [-hu, -bh, hu, bh], { color: cloth }); g.poly(i, { fill: shade(look.board, 0.04), stroke: shade(cloth, -0.5), width: 1 }).line(i.map((p, j) => [p, c[j]]), { stroke: shade(cloth, -0.45), width: 0.9 }); if (lined > 0) g.rect(-hu + 3, -bh + 3, 2 * hu - 3, 2 * bh - 6, { fill: shade(look.paper, -0.06), alpha: lined, stroke: shade(look.paper, -0.4), width: 0.8 }); }, true);
    }
    if (!inside) continue;
    const Lp = front ? base : base + 0.1, U = (q, y) => X(q[0], y, q[1] + lift), bands = [];
    for (let i = 0; i < count; i++) { const a = i * GATHER - H, c = a + GATHER, lo = sd > 0 ? a : -c, hi = sd > 0 ? c : -a; if (hi > 0.01) bands.push([Math.max(0, lo), hi, i === mark ? look.sheet : look.paper]); }
    const cu = new Map(), line = (e) => { if (!cu.has(e)) cu.set(e, page(H - e, H, f, L, k)); return cu.get(e); }, top = line(0), bot = line(H), colorAt = (e) => bands.find((q) => e >= q[0] - 1e-6 && e < q[1])?.[2] ?? bands.at(-1)[2];
    const seen = Math.sin(f) * sd * ex - Math.cos(f) * ez > 0, surf = (c, e, out, art) => { const q = c.pts; mesh(w, look, { T, s: c.s, a: [-h, h], layer: Lp, nudge: out === seen ? -40 : 40, at: (_, v, __, i) => [sd * q[i][0], v, q[i][1] + lift], layers: [{ off: 0, color: colorAt(e), ...(sd > 0 ? { up: art } : { down: art }) }] }); };
    const mid = (count * 16) / 2 + first - 1, art = print ? (gg) => print(gg, sd < 0 ? "left" : "right") : first != null ? (gg) => numeral(gg, look, sd < 0 ? mid : mid + 1, [0, 0], { size }) : null;
    surf(bot, H - 1e-3, true); if (pg[0] < 89.5 || pg[1] < 89.5) surf(top, 0, false, art && { draw: art, M: (x, y) => [L / 2 + sd * x, -y] });
    for (const e of [-1, 1]) if (e * ey > 0) w.paint(X(H + 30, e * h, 20), () => { for (const [a, c, color] of bands) { const A = line(a).pts.map((q) => w.p(U(q, e * h))), C = line(c).pts.map((q) => w.p(U(q, e * h))); g.poly([...A, ...C.reverse()], { fill: w.tone(T.dir([0, e, 0]), color), stroke: shade(color, -0.6), width: 0.8 }); const m = Math.round((c - a) / (GATHER / 8)); g.line(range(m - 1, (i) => line(lerp(a, c, (i + 1) / m)).pts.map((q) => w.p(U(q, e * h)))), { stroke: shade(color, -0.45), width: 0.7, alpha: 0.7 }); } g.line([line(0).pts.map((q) => w.p(U(q, e * h))), [...[...line(H).pts].reverse(), line(0).pts[0]].map((q) => w.p(U(q, e * h)))].slice(pg[0] + pg[1] > 179 ? 1 : 0).map((q, i, all) => (all.length === 1 ? q.slice(0, -1) : q)), { stroke: look.edge, width: 1 }); }, { layer: Lp + 0.02 });
    // the front edge of the pages
    const nf = T.dir((() => { const a = top.pts.at(-1), c = bot.pts.at(-1), d = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(...d) || 1; return [(-d[1] / l) * sd * (1), 0, d[0] / l]; })());
    if (dot3(nf, w.eye) > 0) w.paint(X(H + 60, 0, 10), () => { for (const [a, c, color] of bands) { const p = [U(line(a).pts.at(-1), -h), U(line(a).pts.at(-1), h), U(line(c).pts.at(-1), h), U(line(c).pts.at(-1), -h)].map(w.p); g.poly(p, { fill: w.tone(nf, color), stroke: shade(color, -0.6), width: 0.8 }).line([[p[0], p[3]], [p[1], p[2]], ...(c === H ? [[p[2], p[3]]] : []), ...(a === 0 && pg[0] + pg[1] < 179 ? [[p[0], p[1]]] : [])], { stroke: look.edge, width: 1 }); g.line(range(7, (i) => [P(p[0], p[3], (i + 1) / 8), P(p[1], p[2], (i + 1) / 8)]), { stroke: shade(color, -0.45), width: 0.7, alpha: 0.6 }); } }, { layer: Lp + 0.03 });
  }
  if (cover) {
    const x = H + 1.4, z0 = -2.2 - 2.4, down = ez < 0, L0 = layer + (down ? 0.55 : 0.05);
    w.extrude({ at: T.pt([0, -bh, 0]), turn: [["x", -90], ...(o.turn ?? [])], shape: [[-x, -z0], [x, -z0], [x, 1.6], [-x, 1.6]], h: 2 * bh, color: cloth, layer: L0 });
    if (down) w.decal(T.pt([0, 0, z0]), T.dir([0, -1, 0]), T.dir([-1, 0, 0]), () => { weave(g, look, [-bh, -x, bh, x], { color: cloth }); stamp?.(g, "spine"); }, { layer: L0 + 0.01 });
    else if (!inside || lift > 1) w.decal(T.pt([0, 0, -1.6]), T.dir([1, 0, 0]), T.dir([0, -1, 0]), () => { weave(g, look, [-x, -bh, x, bh], { color: cloth }); g.rect(-x + 1, -bh + 11, 2 * x - 2, 2 * bh - 22, { fill: shade(look.board, 0.1), stroke: shade(cloth, -0.5), width: 1 }); }, { layer: L0 + 0.01 });
  }
  return w;
}

// ---- Tools
/** The shadow of something resting on a flat place: a soft-edged rectangle [x0, y0, x1, y1] at height z. Call it before the thing itself. */
export function rest(w, look, [x0, y0, x1, y1], z = 0, { soft = 26, strength = 0.5, shift = [8, -8], layer = -1, ...o } = {}) {
  const g = w.g, T = place(o), N = 9;
  return w.paint(T.pt([(x0 + x1) / 2, (y0 + y1) / 2, z]), () => { for (let i = 0; i < N; i++) { const e = soft * (1 - (2 * i) / (N - 1)) * 0.8, r = Math.max(2, soft * 0.5 + e), a = x0 - e + shift[0], b = x1 + e + shift[0], c = y0 - e + shift[1], d = y1 + e + shift[1], q = []; for (const [cx, cy, f] of [[b - r, d - r, 0], [a + r, d - r, 1], [a + r, c + r, 2], [b - r, c + r, 3]]) for (let k = 0; k <= 5; k++) { const u = (Math.PI / 2) * (f + k / 5); q.push(w.p(T.pt([cx + r * Math.cos(u), cy + r * Math.sin(u), z]))); } g.poly(q, { fill: look.shadow, alpha: 1 - (1 - strength) ** (1 / N) }); } }, { layer });
}
/** The bone folder that presses a crease flat. at: the middle of its underside, dir: degrees, the way it points on the paper, tilt: raises its tail. It draws over the paper (layer 1). */
export function boneFolder(w, look, { at = [0, 0, 0], dir = 0, tilt = 0, len = 120, layer = 1, ...o }) {
  const a = len / 2, shape = [...range(13, (i) => { const f = -Math.PI / 2 + (Math.PI * i) / 12; return [a - 16 + 16 * Math.cos(f), 7.5 * Math.sin(f)]; }), ...range(9, (i) => { const f = Math.PI / 2 + (Math.PI * i) / 8; return [-a + 8 + 8 * Math.cos(f), 8 * Math.sin(f)]; })];
  return w.extrude({ ...o, layer, at, turn: [["y", tilt], ["z", dir], ...(o.turn ?? [])], shape, h: 2.6, color: shade(look.paper, 0.4), smooth: true, rim: 0.12 });
}
/** Flat drawings: paper, board, cloth or tape seen cut through, as a line with real thickness. pts are page points. */
export const cut = (g, look, pts, thick, color = look.paper, o = {}) => g.line(pts, { stroke: look.edge, thick: thick + 2 * g.px, cap: "butt", ...o }).line(pts, { stroke: color, thick, cap: "butt", ...o });
