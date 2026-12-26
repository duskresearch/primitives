// Objects shared by the Voting drawings. They all live in a space() from engine/solid.mjs: x is right, y is away, z is up.
// A ballot is 110 wide and 132 long (W, H). Counters, tents, steps and chairs are sized to fit it, so use one scale on a page.
import { TAU, add, clamp, hash, lerp, part, phase, polar, rad, range, smooth, through, upto } from "../../engine/math.mjs";
import { SANS } from "../../engine/draw.mjs";
import { add3, mid3, mix, shade, turned, unit3 } from "../../engine/solid.mjs";

export const W = 110, H = 132, COUNTER = 10; // COUNTER is the thickness of one counter
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub3 = (a, b) => add3(a, b, -1);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ---- Counting. A ballot is a list of names, best first. Use these so every page counts the same way.
/** Nine ballots that elect three different winners: Sun by first choices, Fish by ranked choice, Tulip by points.
 *  Head to head they go in a circle: Sun beats Tulip 5 to 4, Tulip beats Fish 6 to 3, Fish beats Sun 5 to 4. The last one is the yellow ballot. */
export const NINE = [...range(4, () => ["sun", "tulip", "fish"]), ["fish", "tulip", "sun"], ["fish", "tulip", "sun"], ["fish", "sun", "tulip"], ["tulip", "fish", "sun"], ["tulip", "fish", "sun"]];
/** Votes for each of `names` when every ballot goes to its best choice still standing: { sun: 4, ... } */
export const firsts = (ballots, names) => Object.fromEntries(names.map((n) => [n, ballots.filter((b) => b.find((x) => names.includes(x)) === n).length]));
/** Ranked choice, round by round: [{ votes, out }], where out is the name dropped after that round (none in the last). */
export function runoff(ballots, names) { const rounds = []; let left = [...names]; for (;;) { const votes = firsts(ballots, left), order = [...left].sort((a, b) => votes[a] - votes[b]); if (left.length <= 2 || votes[order.at(-1)] * 2 > ballots.length) return [...rounds, { votes }]; rounds.push({ votes, out: order[0] }); left = left.filter((n) => n !== order[0]); } }
/** Points for places: with three names a first is worth 2, a second 1, a last 0. */
export const points = (ballots, names) => Object.fromEntries(names.map((n) => [n, ballots.reduce((a, b) => a + names.length - 1 - b.indexOf(n), 0)]));
/** How many ballots put a above b. */
export const prefer = (ballots, a, b) => ballots.filter((x) => x.indexOf(a) < x.indexOf(b)).length;
/** Share seats by votes ({ sun: 4, ... }). rule: "remainder" (largest leftover), "dhondt" or "sainte" (divide by 1, 3, 5...). */
export function seats(votes, total, rule = "remainder") {
  const names = Object.keys(votes), all = names.reduce((a, n) => a + votes[n], 0), got = Object.fromEntries(names.map((n) => [n, rule === "remainder" ? Math.floor((votes[n] * total) / all) : 0]));
  const claim = (n) => (rule === "remainder" ? (votes[n] * total) / all - got[n] : votes[n] / (rule === "dhondt" ? got[n] + 1 : 2 * got[n] + 1));
  while (names.reduce((a, n) => a + got[n], 0) < total) got[names.reduce((a, b) => (claim(b) > claim(a) ? b : a))]++;
  return got;
}
/** What to write in the box beside each printed name, for a ranking: marksOf(["tulip","fish","sun"], ["fish","tulip","sun"]) is [2, 1, 3]. */
export const marksOf = (ranking, names) => names.map((n) => ranking.indexOf(n) + 1 || undefined);

// ---- The five emblems, cut like a woodblock. Each has an outline (used for the print and for the wooden candidate) and cuts that let the paper show.
const curve = (pts, n = 6) => through(pts, n), flip = (pts) => pts.map(([x, y]) => [-x, y]).reverse(), leafy = (s) => [...curve([[0.055 * s, 0.6], [0.2 * s, 0.24], [0.62 * s, -0.02]]), ...curve([[0.62 * s, -0.02], [0.56 * s, 0.5], [0.1 * s, 1]]).slice(1)];
const cup = [...curve([[0, 0.16], [-0.34, 0.06], [-0.5, -0.3], [-0.47, -0.86]]), ...curve([[-0.47, -0.86], [-0.3, -0.74], [-0.2, -0.56]]).slice(1), ...curve([[-0.2, -0.56], [-0.12, -0.8], [0, -1]]).slice(1)], sail = curve([[0.05, -0.9], [0.5, -0.42], [0.8, 0.24]]);
const EMBLEM = {
  sun: { shape: range(48, (i) => polar([1, 0.62, 0.6, 0.62][i % 4] * (i % 8 === 0 ? 0.88 : 1), ((i + [0, 0.3, 0, -0.3][i % 4]) / 48) * TAU - TAU / 4)), cuts: [range(41, (i) => polar(0.52, (i / 40) * TAU)), ...range(3, (i) => range(11, (k) => polar(0.39 - 0.12 * i, 0.1 + 0.05 * i + (k / 10) * (1.7 - 0.25 * i))))] },
  fish: { shape: [...curve([[1, 0.03], [0.72, -0.24], [0.3, -0.43], [0.06, -0.46]]), [-0.04, -0.62], ...curve([[-0.22, -0.42], [-0.5, -0.17], [-0.62, -0.1]]), ...curve([[-0.66, -0.13], [-0.84, -0.42], [-1, -0.52]]), ...curve([[-1, -0.52], [-0.86, 0.02], [-1, 0.54]]).slice(1), ...curve([[-1, 0.54], [-0.82, 0.38], [-0.62, 0.13]]).slice(1), ...curve([[-0.5, 0.18], [-0.2, 0.36], [0.24, 0.42], [0.72, 0.28], [1, 0.03]]).slice(0, -1)], eye: [0.66, -0.07, 0.07], cuts: [curve([[0.44, -0.34], [0.34, -0.02], [0.45, 0.34]]), ...[0.12, -0.12, -0.34].flatMap((x, i) => range(3 - (i > 1), (j) => { const y = (j - (i > 1 ? 0.5 : 1)) * 0.21, r = 0.105; return range(9, (k) => polar(r, Math.PI * (0.5 + k / 8), [x + 0.06, y])); })), [[-0.7, -0.08], [-0.9, -0.32]], [[-0.7, 0.01], [-0.86, 0.01]], [[-0.7, 0.1], [-0.9, 0.34]]] },
  tulip: { shape: [...cup, ...flip(cup).slice(1, -1), [0.055, 0.16], ...leafy(1), ...leafy(-1).reverse(), [-0.055, 0.16]], cuts: [curve([[-0.2, -0.56], [-0.27, -0.28], [-0.16, 0.02]]), curve([[0.2, -0.56], [0.27, -0.28], [0.16, 0.02]]), [[0, -0.72], [0, -0.26]], curve([[0.1, 0.78], [0.3, 0.42], [0.5, 0.16]]), curve([[-0.1, 0.78], [-0.3, 0.42], [-0.5, 0.16]])] },
  tree: { shape: [...range(73, (i) => { const a = Math.PI * 0.5 + 0.13 + (i / 72) * (TAU - 0.26); return polar(0.62 + 0.075 * Math.abs(Math.sin(a * 5)), a, [0, -0.32]); }), [0.08, 0.6], [0.26, 1], [-0.26, 1], [-0.08, 0.6]], cuts: [[[0, 0.62], [0, -0.52]], [[0, 0.1], [0.3, -0.24]], [[0, 0.1], [-0.3, -0.24]], [[0, -0.18], [0.24, -0.48]], [[0, -0.18], [-0.24, -0.48]], [[0.3, 0], [0.42, -0.12]], [[-0.3, 0], [-0.42, -0.12]]] },
  boat: { shape: [[-0.04, 0.4], [-0.04, 0.26], [-0.74, 0.26], ...curve([[-0.74, 0.26], [-0.34, -0.2], [-0.04, -0.76]]).slice(1), [-0.04, -1], [0.04, -1], ...sail, [0.04, 0.26], [0.04, 0.4], [1, 0.36], ...curve([[1, 0.36], [0.8, 0.7], [0.56, 0.86]]).slice(1), [-0.6, 0.86], ...curve([[-0.6, 0.86], [-0.84, 0.7], [-0.98, 0.4]]).slice(1)], cuts: [[[-0.8, 0.56], [0.8, 0.56]], [[0.16, -0.36], [0.4, -0.36]], [[0.16, -0.06], [0.58, -0.06]], [[-0.5, 0.06], [-0.16, 0.06]]] },
};
export const NAMES = Object.keys(EMBLEM);
const scaled = (pts, r, [x, y] = [0, 0]) => pts.map((p) => [x + p[0] * r, y + p[1] * r]);
/** A printed emblem on a flat page. name, center, radius. o: { color (default the candidate's own), cut: the color showing through, alpha } */
export function emblem(g, look, name, at, r, o = {}) {
  const E = EMBLEM[name], q = r / g.px, color = o.color ?? look[name], cut = o.cut ?? look.paper;
  g.poly(scaled(E.shape, r, at), { fill: color, alpha: o.alpha });
  if (q > 7) g.line(E.cuts.slice(0, q > 16 ? 99 : 3).map((c) => scaled(c, r, at)), { stroke: cut, thick: r * 0.055, alpha: (o.alpha ?? 1) * 0.92 });
  if (E.eye && q > 5) g.circle([at[0] + E.eye[0] * r, at[1] + E.eye[1] * r], E.eye[2] * r, { fill: cut, alpha: o.alpha });
  return g;
}

// ---- Handwriting. what: 0 to 5, "x" or "tick". size is the height. t draws it stroke by stroke, 0 to 1.
const HAND = { 0: [curve([[0.06, -0.5], [-0.24, -0.2], [-0.2, 0.3], [0.04, 0.5], [0.26, 0.2], [0.2, -0.32], [0, -0.48]])], 1: [[[-0.17, -0.27], [0.07, -0.5], [0.02, 0.5]]], 2: [[...curve([[-0.27, -0.27], [-0.08, -0.5], [0.2, -0.4], [0.17, -0.08], [-0.08, 0.22], [-0.32, 0.47]]), [0.02, 0.41], [0.33, 0.46]]], 3: [[...curve([[-0.25, -0.42], [0.06, -0.51], [0.25, -0.32], [0.14, -0.12], [-0.06, -0.05]]), ...curve([[-0.06, -0.05], [0.24, 0.06], [0.27, 0.32], [0.02, 0.51], [-0.28, 0.38]]).slice(1)]], 4: [[[0.04, -0.5], [-0.31, 0.14], [0.33, 0.1]], [[0.16, -0.2], [0.1, 0.5]]], 5: [curve([[-0.17, -0.46], [-0.21, -0.05], [0.1, -0.12], [0.28, 0.14], [0.1, 0.45], [-0.26, 0.42]]), [[-0.17, -0.47], [0.26, -0.5]]], x: [curve([[-0.4, -0.42], [0.02, 0.04], [0.42, 0.44]]), curve([[0.4, -0.46], [-0.04, 0.02], [-0.42, 0.42]])], tick: [[...curve([[-0.36, 0], [-0.2, 0.18], [-0.1, 0.42]]), ...curve([[-0.1, 0.42], [0.1, -0.08], [0.46, -0.56]]).slice(1)]] };
export function mark(g, look, what, at, size, o = {}) {
  const S = HAND[what], t = o.t ?? 1; if (!S || t <= 0) return g;
  S.forEach((s, i) => { const k = clamp(t * S.length - i); if (k > 0) g.line(scaled(upto(s, k), size, at), { stroke: o.color ?? look.lead, thick: size * 0.125, alpha: o.alpha }); });
  return g;
}

// ---- The printed side of a ballot, in its own flat units: center 0,0, y down. For a page seen from straight above, draw the paper first (a W by H rectangle around 0,0), then call this. In a space, ballot() does both.
// names: printed order. marks: what is written beside each (numbers, "x", "tick"). pick: { sun: 0-1 } colors that row in from the left, for the choice being counted.
// out: { sun: 0-1 } strikes a row through. head: the instruction. write: 0-1 draws the marks. Leave tone, range, pass and fine to ballot().
const slab = (x, y, w, h, r) => [[x + w - r, y + h - r], [x + r, y + h - r], [x + r, y + r], [x + w - r, y + r]].flatMap((c, q) => range(4, (i) => polar(r, ((q + i / 3) * TAU) / 4, c)));
export function face(g, look, { names = ["fish", "tulip", "sun"], marks = [], pick = {}, out = {}, head = "NUMBER THEM IN ORDER", write = 1, paper = look.paper, tone = (c) => c, range: [y0, y1] = [-H, H], pass = 0, fine = 1 / g.px } = {}) {
  const X = W / 2 - 5, top = -H / 2 + 19, row = (H - 24) / names.length, r = Math.min(13.5, row * 0.4), b = Math.min(23, row * 0.7), bx = X - 4 - b, ink = tone(look.ink), p = tone(paper), big = phase(5.4 * fine, 4.7, 5.7);
  if (pass !== 1 && y0 < top) {
    if (big > 0) { const o = { font: SANS, weight: 600, fill: ink, track: 0.5, alpha: big }, z = 5.4 * Math.min(1, (2 * X) / g.measure(head, 5.4, o)); g.type(head, [0, -H / 2 + 11.6], z, { ...o, track: 0.09 * z }); }
    if (big < 1) g.line([[-34, -H / 2 + 11], [34, -H / 2 + 11]], { stroke: ink, thick: 2, alpha: 0.45 * (1 - big) });
    g.line([[-X, top], [X, top]], { stroke: ink, thick: 1.5, cap: "butt" });
  }
  names.forEach((n, i) => {
    const a = top + i * row, y = a + row / 2, by = y - b / 2; if (a > y1 + 2 || a + row < y0 - 2) return;
    const k = clamp(pick[n] ?? 0), gone = out[n] ?? 0, fade = 1 - 0.66 * gone, c = tone(look[n]), f = lerp(-X, X, k), x = g.ctx;
    const within = (x0, x1, draw) => { if (x1 - x0 < 0.01) return; if (k === 0 || k === 1) return draw(); x.save(); x.beginPath(); x.rect(x0, a, x1 - x0, row); x.clip(); draw(); x.restore(); };
    if (pass !== 2) {
      within(-X, f, () => g.poly([slab(-X, a + 1.6, 2 * X, row - 3.2, 2), slab(bx, by, b, b, 0.1)], { fill: c, rule: "evenodd" }));
      g.rect(bx, by, b, b, { fill: mix(p, tone(shade(look.paper, 0.6)), 0.55), alpha: fade });
    }
    if (pass === 1) return;
    if (i) g.line([[-X, a], [X, a]], { stroke: ink, thick: 0.6, alpha: 0.55, cap: "butt" });
    const name = (color, cut, fill) => { emblem(g, look, n, [-X + 4 + r, y], r, { color, cut, alpha: fade }); g.type(cap(n), [-X + 2 * r + 9, y + 0.6], Math.min(14.6, row * 0.44), { fill, anchor: "left", alpha: fade }); };
    within(f, X, () => name(c, p, ink)); within(-X, f, () => name(p, c, p));
    g.rect(bx, by, b, b, { stroke: ink, thick: 1.4, alpha: fade });
    if (marks[i] != null) mark(g, look, marks[i], [bx + b / 2, y], b * 0.76, { t: write, alpha: fade });
    if (gone > 0) g.line([[-X + 3, y + 1], [lerp(-X + 3, X - 3, gone), y - 1]], { stroke: look.lead, thick: 2.6 });
  });
}

const inSight = (w, at, r) => { const [x, y] = w.p(at), v = w.g.env.view; return x > v[0] - r && x < v[2] + r && y > v[1] - r && y < v[3] + r; };
// ---- A sheet of paper in space, flat, curled or folded. at: where its middle rests. turn: as for any solid (flat and readable from the front by default, ["x", 90] stands it up).
// bend: radians of curl (the ends lift), or a function of t (0 at the top edge, 1 at the bottom) giving the slope. n: strips. k: scale. shade: strength of its shadow on the height `floor`.
// print(g, tone, [y0, y1], pass) paints the front, once for each of `passes`. back(g, tone, half) paints the back. cut: a height; what is above it is painted in layer `above` (a sheet halfway through a slot).
// Sheets lying on each other need nudge: -30 * i, or they may paint in the wrong order. bend 0 is the fastest to draw.
export function sheet(w, look, o) {
  const { at = [0, 0, 0], turn = [], bend = 0, k = 1, paper = look.paper, print, passes = 1, back, cut, layer = 0, above = 3, alpha = 1, anchor = "low" } = o, g = w.g; if (!inSight(w, at, 130 * k)) return w;
  const slope = typeof bend === "function" ? bend : (t) => bend * (t - 0.5), N = o.n ?? (bend === 0 ? 1 : typeof bend === "function" ? 14 : clamp(Math.ceil(Math.abs(bend) * 16), 4, 14)), ds = H / N, R = W / 2, half = N / 2;
  const prof = [[0, 0]], folds = [0]; let was; for (let i = 0; i < N; i++) { const a = slope((i + 0.5) / N), [y, z] = prof[i]; prof.push([y - Math.cos(a) * ds, z + Math.sin(a) * ds]); if (Math.abs(a - (was ??= a)) > 0.004) { folds.push(i); was = a; } } folds.push(N);
  const mid = N % 2 ? [(prof[half - 0.5][0] + prof[half + 0.5][0]) / 2, (prof[half - 0.5][1] + prof[half + 0.5][1]) / 2] : prof[half], z0 = anchor === "mid" ? mid[1] : Math.min(...prof.map((q) => q[1]));
  const pt = (x, q) => add3(turned([x * k, (q[0] - mid[0]) * k, (q[1] - z0) * k], turn), at), u = turned([1, 0, 0], turn), low = [], high = [], put = (A, B, s0, s1) => (cut != null && A[2] + B[2] > 2 * cut ? high : low).push([A, B, s0, s1]);
  folds.slice(1).forEach((i1, j) => {
    const i0 = folds[j], A = pt(0, prof[i0]), B = pt(0, prof[i1]), s0 = i0 * ds, s1 = i1 * ds;
    if (cut != null && (A[2] - cut) * (B[2] - cut) < 0) { const f = (A[2] - cut) / (A[2] - B[2]), M = add3(A, sub3(B, A), f), s = lerp(s0, s1, f); put(A, M, s0, s); put(M, B, s, s1); } else put(A, B, s0, s1);
  });
  for (const [list, lay] of [[low, layer], [high, above]]) if (list.length) w.paint(mid3(list.flatMap(([A, B]) => [A, B])), () => {
    const px = g.px, x = g.ctx, S = list.map(([A, B, s0, s1]) => {
      const v = unit3(sub3(B, A)), n = cross(v, u), front = dot3(n, w.eye) > 0, lit = dot3(n, w.light) * (front ? 1 : -1), dim = lit > 0.5 ? Math.min(0.1, (lit - 0.5) * 0.12) : Math.max(-0.36, (lit - 0.5) * 0.42);
      const a = w.p(A), b = w.p(add3(A, u, k)), c = w.p(add3(A, v, k)), M = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]], y0 = s0 - H / 2;
      return { front, y0, y1: s1 - H / 2, M, a, d: w.depth(mid3([A, B])), area: Math.abs(M[0] * M[3] - M[1] * M[2]), tone: (q) => shade(q, dim), flat: ([X, Y]) => [a[0] + M[0] * X + M[2] * (Y - y0), a[1] + M[1] * X + M[3] * (Y - y0)] };
    });
    // paper first, then the print, then the outline, so no seam shows. A sheet that turns over hides part of itself, so it goes strip by strip.
    const groups = S.every((q) => q.front === S[0].front) ? [S] : [...S].sort((a, b) => b.d - a.d).map((q) => [q]);
    g.with({ alpha }, () => { for (const G of groups) {
      for (const q of G) { const c = q.tone(paper); g.poly([[-R, q.y0], [R, q.y0], [R, q.y1], [-R, q.y1]].map(q.flat), { fill: c, stroke: c, width: 0.7 }); }
      for (let pass = 1; pass <= passes; pass++) for (const q of G) if (q.area > 1e-3) {
        const e = (0.6 * px) / Math.hypot(q.M[2], q.M[3]); x.save(); x.transform(...q.M, q.a[0] - q.M[2] * q.y0, q.a[1] - q.M[3] * q.y0); g.px = px / Math.sqrt(q.area);
        if (q.y1 - q.y0 < H - 0.01) { x.beginPath(); x.rect(-R, q.y0 - e, W, q.y1 - q.y0 + 2 * e); x.clip(); }
        if (q.front) print?.(g, q.tone, [q.y0, q.y1], passes > 1 ? pass : 0); else if (back && pass === 1) { const h = q.y0 + q.y1 < 0 ? 0 : 1; g.with({ scale: h ? [-1, 1] : [1, -1] }, () => back(g, q.tone, h)); }
        x.restore(); g.px = px;
      }
      const end = G.at(-1), side = (X) => [...G.map((q) => q.flat([X, q.y0])), end.flat([X, end.y1])], across = (q, Y) => [q.flat([-R, Y]), q.flat([R, Y])];
      g.line([side(-R), side(R), ...(G[0].y0 < 0.01 - H / 2 ? [across(G[0], G[0].y0)] : []), ...G.filter((q) => q.y1 > H / 2 - 0.01 || N === 2).map((q) => across(q, q.y1))], { stroke: look.edge, width: o.width ?? 1.1 });
    } });
  }, { layer: lay, nudge: o.nudge });
  if (o.shade) cast(w, look, [pt(-R, prof[0]), pt(R, prof[0]), pt(R, prof[N]), pt(-R, prof[N])], { on: o.floor ?? 0, strength: o.shade, layer: o.floor ? -0.4 : -1 });
  return w;
}
const grown = (P, d) => { // a convex outline pushed out by d, with round corners
  const n = P.length, s = Math.sign(P.reduce((a, p, i) => { const q = P[(i + 1) % n]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) || 1, out = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) - (s * TAU) / 4;
  return P.flatMap((p, i) => { const a = out(P[(i + n - 1) % n], p), turn = (((out(p, P[(i + 1) % n]) - a) * s) % TAU + TAU) % TAU; return range(5, (k) => polar(d, a + (s * turn * k) / 4, p)); });
};
/** The shadow of a flat, convex shape in the air, thrown onto the floor (or any height `on`). It softens and fades as the shape rises. */
export function cast(w, look, pts, { on = 0, strength = 1, layer = -1 } = {}) {
  const L = w.light, lift = Math.max(0, mid3(pts)[2] - on), P = pts.map((q) => { const h = Math.max(0, q[2] - on) + 1.5; return w.p([q[0] - (L[0] / L[2]) * h * 0.8, q[1] - (L[1] / L[2]) * h * 0.8, on]); }), soft = 9 + lift * 0.3, c = mid3(P.map(([x, y]) => [x, y, 0])), R = P.reduce((a, q) => a + Math.hypot(q[0] - c[0], q[1] - c[1]), 0) / P.length || 1, f = Math.max(0.35, 1 - (0.5 * soft) / R), core = P.map(([x, y]) => [lerp(c[0], x, f), lerp(c[1], y, f)]);
  return w.paint([0, 0, 0], () => { const m = clamp(Math.round(soft / w.g.px / 3), 4, 14), a = 1 - (1 - Math.min(0.9, (0.33 * strength) / (1 + lift / 130))) ** (1 / m), dark = shade(look.shadow, -0.9); range(m, (i) => w.g.poly(grown(core, (soft * (i + 0.5)) / m), { fill: dark, alpha: a })); }, { layer, nudge: 1e6 });
}

// ---- A ballot. Takes everything sheet() takes and everything face() takes. yellow: true makes it the one to watch. on: the emblem stamped on its back. bare: true leaves the front unprinted.
export function ballot(w, look, o) {
  const paper = o.paper ?? (o.yellow ? look.yellow : look.paper), fine = (o.k ?? 1) / w.g.px;
  return sheet(w, look, { shade: 1, ...o, paper, passes: 2, print: o.bare ? undefined : (g, tone, range, pass) => face(g, look, { ...o, paper, tone, range, pass, fine }), back: o.on && ((g, tone) => emblem(g, look, o.on, [0, H / 4 + 1], 25, { color: tone(look[o.on]), cut: tone(paper) })) });
}
/** A voter: a ballot folded into a tent, standing where that voter lives, with the choice on both sides. at: the ground under it. turn: degrees. open: slope of the sides. */
export const TENT = 52;
export function tent(w, look, { at, turn = 0, open = TENT, k = 1, ...o }) { return ballot(w, look, { ...o, k, at: add3(at, [0, 0, (H / 2) * k * Math.sin(rad(open))]), turn: [["x", 180], ["z", turn]], anchor: "mid", n: 2, bend: (t) => (t < 0.5 ? -1 : 1) * rad(open), floor: at[2], bare: true }); }
/** A pile of n ballots, 1.6 thick each. The top one is printed if you pass its marks. Returns the height of the top. */
export function pile(w, look, { at, n, turn = 0, seed = 0, k = 1, paper = look.paper, ...o }) {
  const m = Math.min(n, 36), t = (n * 1.6) / (m || 1);
  range(m, (i) => w.box({ at: add3(at, [(hash(i, seed) - 0.5) * 4 * k, (hash(i, seed + 5) - 0.5) * 4 * k, i * t]), size: [W * k, H * k, t], turn: [["z", turn + (hash(i, seed + 9) - 0.5) * 3]], color: paper, edge: mix(look.edge, paper, 0.45), width: 0.7 }));
  if (n && o.marks) ballot(w, look, { ...o, paper, k, at: add3(at, [0, 0, m * t + 0.3]), turn: [["z", turn]], shade: 0 });
  return at[2] + m * t;
}

// ---- A candidate: its emblem cut from painted wood, on a round foot. at: the ground under the foot. About 104 high at k 1.
// turn: a list, applied to the whole thing about its foot ([["y", 86]] knocks it over). color overrides the paint.
export function candidate(w, look, { name, at, k = 1, turn = [], color = look[name], alpha }) {
  const E = EMBLEM[name], R = 42 * k, lift = name === "fish" ? 62 : name === "sun" ? 60 : 50, put = (p) => add3(turned(p.map((v) => v * k), turn), at), T = 11;
  w.cylinder({ at, r: 27 * k, h: 7 * k, turn, color: look.wood, n: 44, alpha });
  if (name === "fish" || name === "sun") w.cylinder({ at: put([0, T / 2, 7]), r: 3.4 * k, h: (lift - (name === "sun" ? 24 : 18) - 7) * k, turn, color: look.wood, n: 14, alpha });
  w.extrude({ shape: scaled(E.shape, R), h: T * k, axis: "y", at: put([0, 0, lift]), turn, color, side: shade(color, -0.16), alpha, smooth: name !== "sun" });
  const o = put([0, -0.2, lift]);
  if (alpha == null || alpha > 0.5) w.decal(o, turned([1, 0, 0], turn), turned([0, 0, -1], turn), (g) => { g.line(E.cuts.map((c) => scaled(c, R)), { stroke: shade(color, 0.62), thick: R * 0.045, alpha: 0.85 }); if (E.eye) g.circle([E.eye[0] * R, E.eye[1] * R], E.eye[2] * R, { fill: shade(color, 0.7) }); }, { nudge: -T * k * 0.5 });
  return w;
}
/** One counter: a painted disc, worth one vote or one point. */
export const counter = (w, look, { at, color, r = 36, turn, light = 0, ...o }) => w.cylinder({ at, r, h: COUNTER, turn, color: shade(color, light), n: 48, width: 0.9, ...o });
/** A drum of n counters under a candidate, so the highest candidate is the winner. rise: true pushes it up through the table from below, so n can pass through fractions.
 *  Leave rise out when counters land on top one by one. Returns the height of the top. */
export function drum(w, look, { at, n, color, r = 36, alpha, rise }) {
  const N = Math.ceil(n - 0.02), f = Math.min(1, n - N + 1);
  range(N, (i) => counter(w, look, { at: add3(at, [0, 0, rise ? Math.max(0, i - 1 + f) * COUNTER : i * COUNTER]), color, r, h: COUNTER * (i === (rise ? 0 : N - 1) ? f : 1), light: (rise ? N - 1 - i : i) % 2 ? 0.26 : 0, alpha }));
  return at[2] + n * COUNTER;
}

// ---- The ballot box: glass sides in a wooden frame, with a slot across the lid. at: the floor under its middle. lid: degrees open, hinged at the back.
// Put a ballot in the slot with at: [x, y, BOX.top + up] , turn: [["x", 90]], cut: BOX.top. Anything drawn inside belongs in layer 0.
export const BOX = { w: 172, d: 176, h: 150, top: 178, floor: 14 };
export function box(w, look, { at = [0, 0, 0], lid = 0 } = {}) {
  const [x, y, z] = at, a = BOX.w / 2 - 6, b = BOX.d / 2 - 6, z0 = z + BOX.floor, z1 = z0 + BOX.h, P = (i, j, k) => [x + i * a, y + j * b, k], dark = shade(look.wood, -0.12), glass = (c, layer, fill, bars) => {
    w.face(c, { fill, alpha: layer ? 0.26 : 0.42, edge: null, layer });
    if (bars) w.line(bars.map(([u, v0, v1]) => [add3(add3(c[0], sub3(c[1], c[0]), u), sub3(c[3], c[0]), v0), add3(add3(c[0], sub3(c[1], c[0]), u + 0.16 * (v1 - v0)), sub3(c[3], c[0]), v1)]), { stroke: shade(look.glass, 0.85), thick: 5, alpha: 0.5, layer, cap: "butt" });
  };
  w.box({ at: [x, y, z], size: [BOX.w + 18, BOX.d + 18, BOX.floor], color: look.wood, depth: 900 });
  glass([P(-1, 1, z0), P(1, 1, z0), P(1, 1, z1), P(-1, 1, z1)], 0, shade(look.glass, 0.18)); glass([P(-1, -1, z0), P(-1, 1, z0), P(-1, 1, z1), P(-1, -1, z1)], 0, shade(look.glass, 0.1));
  const side = w.faces([1, 0, 0]) ? 1 : -1; if (side < 0) glass([P(1, -1, z0), P(1, 1, z0), P(1, 1, z1), P(1, -1, z1)], 0, look.glass);
  for (const [i, j] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) w.box({ at: P(i, j, z0), size: [12, 12, BOX.h], color: j < 0 ? look.wood : dark, layer: j < 0 ? 2 : 0, depth: j < 0 ? undefined : 400 });
  glass([P(side, -1, z0), P(side, 1, z0), P(side, 1, z1), P(side, -1, z1)], 1, shade(look.glass, -0.12)); glass([P(-1, -1, z0), P(1, -1, z0), P(1, -1, z1), P(-1, -1, z1)], 1, shade(look.glass, 0.1), [[0.1, 0.9, 0.2], [0.2, 0.9, 0.42]]);
  // the lid turns about its back edge
  const T = [["x", -lid]], h = [x, y + BOX.d / 2 + 9, z1], on = (p) => add3(turned(p, T), h), D = BOX.d + 18, layer = lid > 1 ? -0.5 : 2.5;
  w.extrude({ shape: [[-BOX.w / 2 - 9, -D], [BOX.w / 2 + 9, -D], [BOX.w / 2 + 9, 0], [-BOX.w / 2 - 9, 0]], h: 14, at: h, turn: T, color: look.wood, layer });
  const slot = (g) => { g.line(range(13, (i) => curve([[-94, -90 + i * 15], [-30, -90 + i * 15 + 5 * hash(i, 4)], [30, -90 + i * 15 - 4 * hash(i, 9)], [94, -90 + i * 15 + 3 * hash(i, 2)]])), { stroke: shade(look.wood, -0.3), width: 0.9, alpha: 0.42 }); g.rect(-66, -4.5, 132, 9, { fill: mix(look.edge, look.wood, 0.12), r: 3 }).line([[-64, 5], [64, 5]], { stroke: shade(look.wood, 0.5), thick: 1.4 }); };
  w.decal(on([0, -D / 2, 14]), turned([1, 0, 0], T), turned([0, -1, 0], T), slot, { layer: layer + 0.1 });
  w.decal(on([0, -D - 0.2, 0]), turned([1, 0, 0], T), turned([0, 0, -1], T), (g) => { g.rect(-13, -11, 26, 34, { fill: look.lead, stroke: look.edge, width: 1.1, r: 3 }).circle([0, 6], 3.4, { fill: shade(look.lead, 0.75) }).poly([[-1.6, 7], [1.6, 7], [2.8, 16], [-2.8, 16]], { fill: shade(look.lead, 0.75) }); for (const x of [-8.5, 8.5]) g.circle([x, -6.5], 1.7, { fill: shade(look.lead, 0.5) }); }, { layer: layer + 0.1, nudge: -200 });
  return w;
}

/** Ballot i of a loose heap, 0 the lowest, lying in the box unless you give another floor: ballot(w, look, { ...loose(i), marks }). */
export function loose(i, { at: [x, y] = [0, 0], floor = BOX.floor, seed = 0 } = {}) {
  const h = (k) => hash(i, k + seed) - 0.5, lift = 0.62 + 0.3 * h(21);
  return { at: [x + h(3) * 34, y + h(8) * 24, floor + 1 + i * 7], turn: [["z", h(12) * 26]], bend: (t) => lerp(-lift, 0.12, Math.min(1, t * 1.5)), shade: 0, nudge: -30 * i };
}

// ---- A pencil touching the page at tip. lean: degrees from upright. toward: the direction its far end points, in degrees (0 is right, 90 is away).
export function pencil(w, look, { tip, lean = 38, toward = -40, long = 210, layer }) {
  const T = [["y", lean], ["z", toward]], up = (z) => add3(turned([0, 0, z], T), tip), part = (z, profile, color, gloss, n) => w.lathe({ profile, at: up(z), turn: T, color, gloss, n: n ?? 18, layer });
  part(0, [[0.2, 0], [2.4, 7]], look.lead, 0.2); part(7, [[2.4, 0], [8, 18]], shade(look.wood, 0.45), 0); part(25, [[8, 0], [8, long - 48]], look.boat, 0.5, 6); part(long - 23, [[8, 0], [8, 12]], look.paper, 0.2, 6); return part(long - 11, [[8, 0], [8, 11]], look.boat, 0.5, 6);
}

// ---- A wooden chair, one seat in a parliament. turn: degrees, 0 faces the front of the page. name carves that candidate's emblem in the back.
// A ballot on a chair: ballot(w, look, { ...seated(chair), marks }).
export const SEAT = 74, seated = (c) => ({ at: add3(turned([0, -19, SEAT + 1], [["z", c.turn ?? 0]]), c.at), turn: [["z", c.turn ?? 0]], shade: 0, nudge: -20 });
export function chair(w, look, { at, turn = 0, color = look.wood, name, alpha }) {
  if (!inSight(w, at, 260)) return w;
  const T = [["z", turn]], put = (p) => add3(turned(p, T), at), leg = shade(color, -0.1), panel = [[-58, 0], ...range(17, (i) => polar(1, Math.PI * (1 + i / 16))).map(([a, b]) => [a * 58, -44 + b * 26]), [58, 0]];
  cast(w, look, [[-62, -86, 40], [62, -86, 40], [62, 64, 40], [-62, 64, 40]].map(put), { strength: 0.9 });
  for (const [i, j] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) w.box({ at: put([i * 54, j * 72 - 12, 0]), size: [10, 10, j > 0 ? 122 : SEAT - 8], turn: T, color: leg, alpha, depth: j > 0 ? undefined : w.depth(put([0, -12, SEAT - 4])) + 0.5 });
  w.box({ at: put([0, -12, SEAT - 8]), size: [128, 164, 8], turn: T, color, alpha });
  w.extrude({ shape: panel, h: 8, axis: "y", at: put([0, 60, SEAT + 36]), turn: T, color, alpha });
  if (name && w.faces(turned([0, -1, 0], T))) w.decal(put([0, 59.6, SEAT + 69]), turned([1, 0, 0], T), [0, 0, -1], (g) => emblem(g, look, name, [0, 0], 24, { color: shade(color, 0.66), cut: shade(color, -0.1) }), { nudge: -30 });
  return w;
}

// ---- A map: a slab of land cut into cells, with sticks laid between districts. Cell i is at column i % cols, row floor(i / cols), row 0 at the back.
// district(i) gives the district of a cell. color(d) gives the color of district d (undefined leaves its land plain). cell: [width, depth] of one cell.
// to, colorTo: a second way to cut the same map. As t goes from 0 to 1 the sticks are picked up and turned to their new places, then the new colors sweep in from the left. The easing is inside.
// clear: how high a moving stick is lifted, so that it passes over the tents.
export const cellAt = (m, i) => { const [cw, cd] = m.cell ?? [148, 128]; return [m.at[0] + ((i % m.cols) - (m.cols - 1) / 2) * cw, m.at[1] - (Math.floor(i / m.cols) - (m.rows - 1) / 2) * cd, (m.at[2] ?? 0) + (m.h ?? 16)]; };
export function land(w, look, m) {
  const { cols, rows, district, to = district, t = 0, color = () => undefined, colorTo = color, h = 16, wall = 7 } = m, [cw, cd] = m.cell ?? [148, 128], { clear = cw * 0.45 } = m, [x, y, z = 0] = m.at, X = (cols * cw) / 2, Y = (rows * cd) / 2, soft = 10, base = [], all = range(cols * rows, (i) => i);
  cast(w, look, [[x - X, y - Y, z + h], [x + X, y - Y, z + h], [x + X, y + Y, z + h], [x - X, y + Y, z + h]], { on: z, strength: 1.2 });
  for (const [sx, sy, a] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (const q of range(5, (i) => i)) base.push(add([sx * X, sy * Y], polar(soft, rad(a + q * 22.5))));
  w.extrude({ shape: base, h, at: [x, y, z], color: look.land, smooth: true, layer: -0.6 });
  const wash = (c) => mix(look.land, c ?? look.land, 0.52), front = lerp(x - X, x + X, phase(t, 0.6, 1));
  for (const i of all) {
    const [cx, cy, cz] = cellAt(m, i), l = cx - cw / 2, r = cx + cw / 2, b = cd / 2, was = wash(color(district(i))), next = t > 0 ? wash(colorTo(to(i))) : was, f = was === next ? r : clamp(front, l, r);
    for (const [p, q, fill] of [[l, f, next], [f, r, was]]) if (q > p) w.face([[p, cy - b, cz], [q, cy - b, cz], [q, cy + b, cz], [p, cy + b, cz]], { fill, edge: shade(fill, -0.16), width: 0.8, layer: -0.5 });
  }
  const cuts = (f) => all.flatMap((i) => { const c = i % cols, r = Math.floor(i / cols); return [c < cols - 1 && f(i) !== f(i + 1) && [[c + 1, r], [c + 1, r + 1]], r < rows - 1 && f(i) !== f(i + cols) && [[c, r + 1], [c + 1, r + 1]]].filter(Boolean); });
  const spot = ([a, b]) => [x - X + a * cw, y + Y - b * cd], same = (p, q) => String(p) === String(q), middle = ([p, q]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const stick = (c, len, angle, up = 0) => w.box({ at: [c[0], c[1], z + h + up], size: [len + wall, wall, wall / 2 + 2], turn: [["z", (angle * 180) / Math.PI]], color: look.lead, layer: up > 0 ? 2 : 0 });
  const reach = (p, q) => [Math.hypot(q[0] - p[0], q[1] - p[1]), Math.atan2(q[1] - p[1], q[0] - p[0])], lay = (e, up) => { const l = e.map(spot); stick(middle(l), ...reach(...l), up); };
  const now = cuts(district), then = t > 0 ? cuts(to) : now, fresh = then.filter((q) => !now.some((e) => same(e, q))), gone = now.filter((e) => { const stays = then.some((q) => same(e, q)); if (stays) lay(e); return !stays; });
  const cost = (e, q) => (e.some((p) => q.some((v) => same(p, v))) ? 0 : 9) + Math.hypot(...[0, 1].map((k) => middle(e)[k] - middle(q)[k])), pairs = gone.map((e) => { const q = fresh.reduce((a, b) => (!a || cost(e, b) < cost(e, a) ? b : a), null); if (q) fresh.splice(fresh.indexOf(q), 1); return [e, q]; });
  [...pairs, ...fresh.map((q) => [null, q])].forEach(([e, q], k, list) => {
    const s = smooth(part(t, (0.22 * k) / list.length, 0.44 + (0.22 * k) / list.length)); if (!q) return s < 1 && lay(e, 900 * s * s); if (!e) return s > 0 && lay(q, 900 * (1 - s) ** 2); // one too many goes off the top of the page, one more comes in from there
    const pin = e.find((p) => q.some((v) => same(p, v))), ends = (l) => (pin ? [spot(pin), spot(l.find((p) => !same(p, pin)))] : l.map(spot)), A = ends(e), B = ends(q), [l0, a0] = reach(...A), [l1, a1] = reach(...B), full = pin ? TAU : TAU / 2;
    const angle = a0 + (((((a1 - a0) % full) + 1.5 * full) % full) - full / 2) * s, len = lerp(l0, l1, s); stick(pin ? polar(len / 2, angle, A[0]) : [0, 1].map((k) => lerp(middle(A)[k], middle(B)[k], s)), len, angle, clear * (1 - (2 * s - 1) ** 4));
  });
  return w;
}

// ---- Stairs that only go up and end where they began. They close because this view hides how far apart the two ends are, so they need the pitch and yaw of the space.
// corners: three or more [x, y] places on the page around `at`, in climbing order. flights: how many steps leave each corner. Climb away from the reader on the last flight.
// Returns { corners, steps }: places in space, each step as { at, leg, i, turn, tread }. Stand candidates on corners, and lay a ballot on each step with k: (step.tread - 12) / H.
export function loop({ at, yaw, pitch, corners, flights, rise = 15 }) {
  const ca = Math.cos(rad(yaw)), sa = Math.sin(rad(yaw)), se = Math.sin(rad(pitch)), ce = Math.cos(rad(pitch)), n = flights.reduce((a, f) => a + f + 1, 0);
  const put = ([X, Y], z) => { const a = X, b = (-Y - z * ce) / se; return [at[0] + a * ca + b * sa, at[1] - a * sa + b * ca, (at[2] ?? 0) + z]; }; // the place in space at height z that is seen at X, Y
  const C = [], steps = []; let up = 0; flights.forEach((f, k) => { C.push(put(corners[k], up * rise)); up += f + 1; }); const end = put(corners[0], n * rise);
  flights.forEach((f, k) => { const A = C[k], B = C[k + 1] ?? end, dir = (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI - 90 + yaw, turn = dir - 180 * Math.round(dir / 180) - yaw; for (let i = 1; i <= f; i++) steps.push({ at: add3(A, sub3(B, A), i / (f + 1)), leg: k, i: i - 1, turn, tread: Math.hypot(B[0] - A[0], B[1] - A[1]) / (f + 1) }); });
  return { corners: C, steps, rise };
}
/** One step of the loop: a block with a paper top. s: from loop().steps. side: the paint on its sides, for the candidate who wins this flight. */
export const step = (w, look, s, { color = look.paper, side = shade(color, -0.12), wide = 88, deep = 46, h } = {}) => w.box({ at: add3(s.at, [0, 0, -deep]), size: [wide, h ?? s.tread + 1, deep], turn: [["z", s.turn]], color, side });
