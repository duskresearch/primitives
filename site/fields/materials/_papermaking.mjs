// The numbers and the objects of Papermaking. World units: the frame is 1,600 wide inside, the screen lies at y = 0, and up is negative.
import { TAU, clamp, hash, lerp, phase, polar, range, smooth, spread, through, wobble } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

// ---- What the water does. 160 places in a row. Through each runs 1 / (screen + fibers that already lie there), and the next fiber goes where the water goes.
const N = 160, W = 10, HALF = N * W / 2, SCREEN = 1.5, COUNT = 253, TH = 5, FIRST = 0.03, SPAN = 0.955, LAND = 0.02, RATE = 0.25, OUT = 1.3; // OUT: seconds until the finger is out of the water again. Until then the water waits
export const DEEP = 170, POOL = 380, HOLE = [-6, 84], PILE = 3700, TOP = 150, PANE = [PILE, -1560], RISE = 340;
const LUMPS = [[-92, 38, 4.2], [-420, 70, 1.6], [-640, 40, 2], [230, 60, 1.7], [520, 48, 2.6], [700, 40, 1.2], [-250, 40, 1]], GAPS = [[40, 48], [-335, 34], [-540, 40], [370, 52], [620, 34], [130, 20]];
const mid = (i) => (i + 0.5) * W - HALF, place = (x) => clamp(Math.floor((x + HALF) / W), 0, N - 1);
// Fibers clump in the water, so the first fifth of them comes down unevenly, wherever it happens to be.
const clump = range(N, (i) => GAPS.reduce((w, [a, b]) => w * (1 - 0.97 * Math.exp(-(((mid(i) - a) / b) ** 4))), LUMPS.reduce((w, [a, b, k]) => w + k * Math.exp(-(((mid(i) - a) / b) ** 2)), 0.55)));
export const flow = (m) => 1 / (SCREEN + m), pileUp = (m) => 3 + m * TH;
/** What one fiber is like, wherever it is drawn. long: in places of the row. w: how thick, 1 on average. sag and hook: how it curves. */
const kind = (id) => ({ long: 6 + 7 * hash(id, 1), w: 0.6 + 0.88 * hash(id, 21) ** 1.2, sag: 0.17 * spread(id, 8), hook: 0.5 * spread(id, 22) });
const curve = (k, v) => k.sag * (0.4 - v * v + k.hook * v * v * v);
/** When each fiber lands, as a share of the time. Most come evenly. They sink a little faster than the water runs out, so there are few of them in the last third of it. */
const WHEN = (() => { const n = 400, c = [0]; for (let i = 0; i < n; i++) c.push(c[i] + lerp(1, 0.05, clamp(((i + 0.5) / n - 0.6) / 0.15))); return range(COUNT, (j) => { const q = ((j + 1) / COUNT) * c[n], i = c.findIndex((v) => v >= q - 1e-9); return (i - 1 + (q - c[i - 1]) / (c[i] - c[i - 1])) / n; }); })();
const pours = new Map(), inHole = (i) => mid(i) > HOLE[0] && mid(i) < HOLE[1], WIDE = (HOLE[1] - HOLE[0]) / 2, MID = (HOLE[0] + HOLE[1]) / 2;
/** Every fiber of one sheet, in the order they land: where it comes from, where it comes to rest, and what lies under it. cuts: for each poke, the first fiber that lands after it. */
function pour(cuts = []) {
  const key = cuts.join(); if (pours.has(key)) return pours.get(key); if (pours.size > 60) pours.clear();
  const m = new Array(N).fill(0), F = range(COUNT, (j) => {
    if (cuts.includes(j)) for (let i = 0; i < N; i++) if (inHole(i)) m[i] = 0;
    const k = kind(j), L = k.long, early = j < COUNT * 0.2, cum = []; let sum = 0; for (let i = 0; i < N; i++) cum.push(sum += early ? clump[i] : flow(m[i]));
    const u = (j * 0.618034 + 0.2) % 1, c = clamp(cum.findIndex((v) => v >= u * sum) + 0.5, L / 2, N - L / 2), a = c - L / 2, b = c + L / 2;
    const base = range(8, (s) => { const p = a + (L * s) / 7, at = (d) => m[clamp(Math.floor(p + d), 0, N - 1)]; return (at(-2) + 2 * at(-1) + 3 * at(0) + 2 * at(1) + at(2)) / 9; });
    for (let i = Math.floor(a); i < b && i < N; i++) m[i] += k.w * (Math.min(i + 1, b) - Math.max(i, a));
    return { ...k, j, a: a * W - HALF, b: b * W - HALF, c: c * W - HALF, from: early ? c * W - HALF : u * 2 * HALF - HALF, base, low: base.reduce((s, v) => s + v / 8, 0), v: FIRST + SPAN * WHEN[j] };
  });
  pours.set(key, F); return F;
}
const landed = (f, T) => clamp((T - f.v) / LAND + 1);
/** Where the water stands, up to the top of the sheet. */
const levelAt = (T) => -(3 + DEEP * (1 - T) + (TH * pour().reduce((s, f) => s + f.w * f.long * landed(f, T), 0)) / N);
/** The red float rides on the water, and in the end it lies on the sheet. floatTo is the way back: how much water has run out when it is that low. */
export const floatAt = (T) => levelAt(T) - 11 * phase(T, 0.85, 1);
export const floatTo = (y) => { let a = 0, b = 1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (floatAt(m) < y) a = m; else b = m; } return a; };

// ---- What the finger has done. A second poke goes into the sheet as it is by then, so the pokes of one visit are remembered from picture to picture.
let run = null, gone, lift = null, seen = null;
const TOP_OF_FINGER = -224, touch = (top) => { let a = 0, b = 0.55; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (lerp(TOP_OF_FINGER, -4, down(m)) < -top) a = m; else b = m; } return a; }, down = (u) => phase(u, 0, 0.55) * (1 - phase(u, 0.65, OUT)), drained = (P) => Math.min(1, P.T0 + Math.max(0, P.u - OUT) * RATE), firstAfter = (T) => { const i = pour().findIndex((f) => landed(f, T) === 0); return i < 0 ? COUNT : i; };
/** Called once for every picture of the page itself. Previews and tests have no since.beat, and there every poke is the first one. */
export function follow(s, env) {
  const q = env.since; if (!q || q.beat === undefined) return; const u = q.poke ?? Infinity;
  if (lift && (s.T !== lift.was || u < Infinity || s.play < 0.5)) lift = null;
  if (s.play < 0.5) { gone = q.presses; run = null; return; } // the reader has left, and next time there is a new sheet
  if (u === Infinity || (!run && (u > q.beat + 0.01 || (q.presses != null && q.presses === gone)))) { run = null; return; } // no poke, or one from an earlier visit
  const again = run && (q.presses != null ? q.presses !== run.press : u < run.last), P = again && { ...run, u: run.last + run.skip };
  if (again) run = P.u < OUT ? { ...run, skip: P.u } : { T0: drained(P), cuts: [...run.cuts, firstAfter(drained(P))], skip: 0 }; // a finger that is still in the water goes on with what it does
  run ??= { T0: s.T, cuts: [firstAfter(s.T)], skip: 0 }; run.last = u; run.press = q.presses;
}
/** A hand takes the float while the water runs or is gone: from there it gets a new sheet, with the water where the hand found it. */
export const taken = (s) => { if (seen) lift = { was: s.T, T: seen.T }; };
function poked(s, env) {
  const q = env?.since, u = q?.poke ?? Infinity; if (u === Infinity || (q.presses != null && q.presses === gone)) return null;
  if (q.beat !== undefined) return run && s.play >= 0.5 ? { ...run, u: u + run.skip } : null; return { T0: s.T, cuts: [firstAfter(s.T)], u };
}
/** The one state that the drawing, the float and the spoken sentence share. T: how much of the water has run out, 0 to 1. While the finger goes in the water waits, and then it runs on. */
export function now(s, env, P = poked(s, env)) {
  const here = phase(s.play, 0.55, 0.95), on = !!P && here > 0, still = lift && s.T === lift.was ? lift.T : s.T, T = on ? lerp(still, drained(P), here) : still, reach = on ? down(P.u) * here : 0, tip = lerp(TOP_OF_FINGER, -4, reach);
  const old = on ? P.cuts.slice(0, -1) : [], k = on ? P.cuts.at(-1) : -1, A = pour(old), top = on ? pileUp(A.slice(0, k).reduce((s2, f) => s2 + (f.a < MID && f.b > MID && !old.some((c) => f.j < c) ? f.w : 0), 0)) : 0, deep = !on ? 0 : P.u > 0.55 ? here : clamp((tip + top) / Math.max(1, top - 4)); // how far the tip is through the sheet
  const half = WIDE * Math.sqrt(1 - (1 - deep) ** 2), go = on && deep > 0 ? here * phase(P.u, touch(top), OUT) : 0, B = go > 0 ? pour(P.cuts) : A;
  // The fibers still in the water are led somewhere else as the hole opens, never before
  const F = go <= 0 ? A : go >= 1 ? B : A.map((f, j) => { const n = B[j]; return j < k ? f : { ...f, a: lerp(f.a, n.a, go), b: lerp(f.b, n.b, go), c: lerp(f.c, n.c, go), low: lerp(f.low, n.low, go), base: f.base.map((v, i) => lerp(v, n.base[i], go)), go }; });
  const cut = (j) => (old.some((c) => j < c) ? WIDE : j < k ? half : 0), left = (f) => { const h = cut(f.j); return h > 0 ? [[f.a, Math.min(f.b, MID - h)], [Math.max(f.a, MID + h), f.b]].filter(([a, b]) => b - a > 0.5) : [[f.a, f.b]]; };
  const m = new Array(N).fill(0), whole = new Array(N).fill(0), over = []; for (const f of F) { const g = landed(f, T); if (!g) break; if (go < 1 && on) for (let i = place(f.a); i <= place(f.b - 0.01); i++) if (!old.some((c) => f.j < c) || !inHole(i)) whole[i] += (g * f.w * Math.max(0, Math.min(f.b, (i + 1) * W - HALF) - Math.max(f.a, i * W - HALF))) / W; for (const [a, b] of left(f)) { for (let i = place(a); i <= place(b - 0.01); i++) m[i] += (g * f.w * Math.max(0, Math.min(b, (i + 1) * W - HALF) - Math.max(a, i * W - HALF))) / W; if (g === 1 && b > HOLE[0] && a < HOLE[1]) over.push([a - 1, b + 1]); } }
  let bare = 0, x = HOLE[0]; for (const [a, b] of over.sort((p, q) => p[0] - q[0])) { bare += Math.max(0, a - x); x = Math.max(x, b); } bare += Math.max(0, HOLE[1] - x); // how much of the opening has no fiber over it
  const mean = m.reduce((a, b) => a + b, 0) / N, part = (a, b) => { const l = m.filter((_, i) => mid(i) > a && mid(i) < b); return l.reduce((p, q) => p + q, 0) / l.length; }, near = (part(HOLE[0] - 120, HOLE[0]) + part(HOLE[1], HOLE[1] + 120)) / 2, done = on ? OUT + (1 - P.T0) / RATE : 0;
  return { T, on, P, F, m, whole, mean, left, bare, half, deep, tip, knot: s.knot ?? 0, rim: (part(HOLE[0] - 40, HOLE[0]) + part(HOLE[1], HOLE[1] + 40)) / 2, came: F.filter((f) => f.j >= k && f.v <= T && f.b > HOLE[0] && f.a < HOLE[1]).length, fill: part(...HOLE) / Math.max(0.5, near), level: levelAt(T), done: on ? here * phase(P.u, done, done + 0.4) : 0 };
}
/** How the last poke ends, once the water is out. It is read from the fibers that are drawn: an opening that is not covered all the way is a hole. */
export function ending(s, env) {
  const P = poked(s, env), S = now({ ...s, play: 1 }, env, { ...(P ?? { T0: s.T, cuts: [firstAfter(s.T)] }), u: 99 }), p = Math.round(S.fill * 100);
  if (S.bare > 1) return { S, kind: "hole", word: "a hole", said: `Too late, a hole stays. ${S.came ? "Too few fibers reached it" : "No fibers reached it"}` };
  return S.fill > 0.65 ? { S, kind: "mended", word: "mended", said: `The hole has closed. The sheet is ${p > 96 ? "" : `${p} percent `}as thick there as around it` } : { S, kind: "thin", word: "a thin spot", said: `The hole has closed, but the sheet is thin there, only ${p} percent as thick as around it` };
}
/** Remembers what is on the page now, for the hand that takes the float next. */
export const show = (S) => { seen = S; };

// ---- Paint
export const brass = (look) => mix(look.resin, look.cream, 0.28), pulp = (look, j, milk = 0) => mix(look.cream, look.wood, 0.1 + 0.3 * Math.floor(hash(j, 5) * 3) / 2 + 0.16 * milk);
const move = (p, { at = [0, 0], rot = 0 }) => [at[0] + p[0] * Math.cos(rot) - p[1] * Math.sin(rot), at[1] + p[0] * Math.sin(rot) + p[1] * Math.cos(rot)], by = (p, D, k = 1) => [p[0] + D[0] * k, p[1] + D[1] * k], box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A straight piece of wood or felt: its front end, and the sides that go back from there. */
export function prism(g, look, pts, D, c, grain = 0) {
  const o = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]), pen = { stroke: look.edge, width: 1.3, join: "round" };
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; let n = [b[1] - a[1], a[0] - b[0]]; const l = Math.hypot(...n), s = Math.sign((a[0] - o[0]) * n[0] + (a[1] - o[1]) * n[1]); n = [(n[0] * s) / l, (n[1] * s) / l]; if (n[0] * D[0] + n[1] * D[1] > 0.01) g.poly([a, b, by(b, D), by(a, D)], { fill: shade(c, -0.12 - 0.3 * n[1] - 0.26 * n[0]), ...pen }); });
  g.poly(pts, { fill: g.linear(pts[0], pts[2], [[0, shade(c, 0.12)], [1, shade(c, -0.1)]]), ...pen });
  if (grain) g.with({ clip: pts }, () => g.line(range(7, (i) => range(9, (k) => { const a = (k / 8) * Math.PI, r = grain * (i + 1) * 0.3; return [pts[3][0] + grain * 0.3 + r * 1.3 * Math.cos(a), pts[3][1] + grain * 0.2 - r * Math.sin(a)]; })), { stroke: shade(c, -0.3), width: 1, alpha: 0.7 }));
}
const IN = 0.86, FAR = [0.182, -0.06];
/** How the frame is held. tip: its far side comes up, in radians, and the screen faces us. high: we look from higher up. */
export const held = (at, { rot = 0, tip = 0, high = 0 } = {}) => { const d = [lerp(FAR[0], 0.15, high), lerp(FAR[1], -0.3, high)], c = Math.cos(tip), s = Math.sin(tip), D = [1100 * c * d[0], 1100 * (c * d[1] - s)]; return { at, rot, D, to: ([x, y]) => move([x + y * s * d[0], y * c + y * s * d[1]], { at, rot }) }; };
/** The frame: a wooden rim (deckle) on a wooden frame (mould) with the brass screen between them. rim: 1 when the rim has been lifted off. inside: paints what lies on the screen. bare: false when water hides the mesh. */
export function frame(g, look, X, rim = 0, inside, bare = true) {
  const c = look.wood, q = (b) => b.map(X.to), up = -1000 * rim * rim, D = by([0, 0], X.D, IN), F = by([0, 0], X.D, 1 - IN), bars = [...(rim < 1 ? [[-DEEP - 26 + up, -5 + up, shade(c, 0.08)]] : []), [5, 74, shade(c, -0.14)]], flip = Math.cos(X.rot) < 0, far = flip ? bars : [...bars].reverse(), rows = Math.max(7, Math.round(-D[1] / 11)), fine = clamp(1.6 - g.px / 2);
  for (const [a, b, k] of far) prism(g, look, q(box(-880, a, 880, b)).map((p) => by(p, D)), F, k);
  const net = q([[-HALF, 0], [HALF, 0]]), B = brass(look); g.poly([...net, by(net[1], D), by(net[0], D)], { fill: g.linear(net[0], by(net[1], D), [[0, shade(B, -0.3)], [0.5, shade(B, -0.02)], [1, shade(B, -0.3)]]) });
  if (bare) g.line([...range(107, (i) => { const p = X.to([lerp(-HALF, HALF, i / 106), 0]); return [p, by(p, D)]; }), ...range(rows, (i) => net.map((p) => by(p, D, i / (rows - 1))))], { stroke: shade(B, -0.5), width: 0.9, alpha: 0.55 * fine });
  const end = (s) => { for (const [a, b, k] of far) prism(g, look, q(s < 0 ? box(-880, a, -HALF, b) : box(HALF, a, 880, b)), D, k, 60); };
  end(flip ? 1 : -1); inside?.(D); end(flip ? -1 : 1);
}
/** The top of the mat, going back from its cut edge, with the round hole a finger left in it. */
export function felt(g, look, S, X, a = 1) {
  if (a <= 0 || Math.sin(X.rot) * X.D[0] - Math.cos(X.rot) * X.D[1] <= 0) return; const D = by([0, 0], X.D, IN), c = mix(look.cream, look.wood, 0.24), flat = S.half > 0 ? S.m.map((m, i) => (inHole(i) ? S.rim : m)) : S.m, avg = (i, w = 7, m = flat) => { let s = 0, n = 0; for (let k = Math.max(0, i - w); k <= Math.min(N - 1, i + w); k++) { s += m[k]; n++; } return pileUp(s / n); }; // the hole is round, so the far edge knows nothing of it
  const front = S.m.map((_, i) => X.to([mid(i), -avg(i, 2, S.m)])), back = S.m.map((_, i) => by(X.to([mid(i), -avg(i)]), D)), foot = [X.to([HALF, 0]), X.to([-HALF, 0])]; g.with({ alpha: a }, () => {
    g.poly([...front, ...foot], { fill: shade(look.wood, -0.42) }).poly([...front, ...back.reverse()], { fill: g.linear(front[80], [front[80][0], front[80][1] + D[1]], [[0, shade(c, 0.12)], [1, shade(c, -0.12)]]), stroke: shade(look.wood, -0.45), width: 1 });
    g.line(range(420, (k) => { const i = Math.floor(hash(k, 91) * (N - 8)) + 4, v = 0.04 + 0.92 * hash(k, 92), l = 22 + 22 * hash(k, 93), w = spread(k, 94), p = by(X.to([mid(i), -avg(i)]), D, v); return [[p[0] - l, p[1] - 5 * w], [p[0], p[1] + 2 * spread(k, 95)], [p[0] + l, p[1] + 5 * w]]; }), { stroke: shade(c, -0.3), width: 1.1, alpha: 0.5 });
    const r = S.half, dent = 1 - phase(S.fill, 0.35, 1), dark = phase(S.bare / (2 * WIDE), 0, 0.12); if (r > 2 && dent > 0) { // where nothing covers the opening one looks down to the screen. A thin spot is a dent with its far side in shadow
      const y = -pileUp(S.rim), arch = range(19, (n) => { const w = Math.PI * (1 + n / 18); return [MID + r * Math.cos(w), y + r * 0.3 * Math.sin(w)]; }), floor = range(10, (n) => { const x = MID + r - (2 * r * n) / 9; return [x, -(3 + thick(S.m, x) * TH)]; }), far = mix(shade(mix(look.cream, look.wood, 0.75), -0.04), shade(look.wood, -0.55), dark);
      g.poly([...arch, ...(dark > 0 ? [[MID + r, 0], [MID - r, 0]] : floor)].map(X.to), { fill: dark > 0 ? far : g.linear([0, y - r * 0.3], [0, -10], [[0, mix(far, c, 0.55)], [1, shade(far, -0.3)]]), alpha: dent });
    }
  });
}
/** The brass screen, cut across: wires coming toward us, and one wire going over and under them. */
export function screen(g, look, view, X = {}) {
  const B = brass(look), a = Math.max(0, Math.floor((view[0] + HALF) / W)), b = Math.min(N, Math.ceil((view[2] + HALF) / W)), fine = g.px < 1.1; if (a > b) return;
  g.with(X, () => { const wave = range((b - a) * (fine ? 6 : 2) + 1, (i) => { const x = a * W - HALF + (i * W) / (fine ? 6 : 2); return [x, 3.1 * Math.cos((Math.PI * (x + HALF)) / W)]; });
    g.line(wave, { stroke: shade(B, -0.62), thick: 3.8 }).line(wave, { stroke: shade(B, 0.1), thick: 2.2 }); const dots = (d) => range(b - a + 1, (i) => [[(a + i) * W - HALF + d, d], [(a + i) * W - HALF + d + 0.01, d]]);
    g.line(dots(0), { stroke: shade(B, -0.62), thick: 6, cap: "round" }).line(dots(0), { stroke: B, thick: 4.6, cap: "round" }); if (fine) g.line(dots(-0.7), { stroke: shade(B, 0.55), thick: 1.6, cap: "round" }); });
}
/** A fiber along its middle line: thickest in the middle, thinner toward both ends. from and to: the part of it that is left, where a finger cut it. more: a dark rim around it. */
function ribbon(p, w, more = 0, from = 0, to = 1) {
  const n = p.length - 1, L = [], R = [], dir = (i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, half = (i) => (w * (1 - 0.62 * Math.abs(2 * lerp(from, to, i / n) - 1) ** 2.4) + more) / 2;
  p.forEach((q, i) => { const d = dir(i), h = half(i); L.push([q[0] - d[1] * h, q[1] + d[0] * h]); R.push([q[0] + d[1] * h, q[1] - d[0] * h]); }); const tip = (i, s) => { const d = dir(i), h = half(i) * s; return [p[i][0] + d[0] * h, p[i][1] + d[1] * h]; };
  return [tip(0, -0.9), ...L, tip(n, 0.9), ...R.reverse()];
}
const gleam = (p, w) => p.slice(1, -1).map(([x, y]) => [x, y - w * 0.2]);
// One clump that is still in the water when the frame comes up. knot 1: tangled. The shake pulls it apart
const KNOT = new Set(pour().filter((f) => f.v > 0.33 && f.v < 0.62 && Math.abs(f.from - 60) < 230).map((f) => f.j)), tangle = (f, T) => { const a = hash(f.j, 95) * TAU, r = 25 * Math.sqrt(hash(f.j, 96)); return [66 + r * 1.3 * Math.cos(a), -104 + DEEP * (T - 0.07) + r * Math.sin(a), 1.5 * spread(f.j, 97)]; };
const thick = (m, x) => { const p = clamp((x + HALF) / W - 0.5, 0, N - 1.001), i = Math.floor(p); return lerp(m[i], m[i + 1], p - i); };
/** The middle line of one fiber. It rides down with the water, turns with the stream near the mat, and lies down over what is there. */
export function thread(f, S, t, fine, a = f.a, b = f.b) {
  const h = Math.max(0, DEEP * (f.v - S.T)), far = smooth(clamp(h / 46)), over = lerp(f.low, f.go < 1 ? lerp(thick(S.whole, f.c), thick(S.m, f.c), f.go) : thick(S.m, f.c), clamp(h / 40)), knot = S.knot > 0 && KNOT.has(f.j) ? phase(S.knot, 0.1, 0.9) : 0, tie = tangle(f, S.T), cx = lerp(lerp(f.c, f.from, smooth(clamp(h / 105))), tie[0], knot), long = f.b - f.a, half = long / 2, cy = Math.max(S.level + 7, lerp(-3 - (over + 0.5) * TH - h, tie[1], knot)) + far * 2 * (1 + Math.sin(t * 0.6 + f.j)), free = clamp((cy - S.level - 8) / half, 0, 1), lean = 1.25 * spread(f.j, 7) + 0.1 * Math.sin(t * 0.4 + f.j * 2), turn = lerp(far * Math.sign(lean) * Math.min(Math.abs(lean), Math.asin(free)), tie[2], knot), n = Math.max(3, Math.round((8 * (b - a)) / long));
  return through(range(n, (s) => { const x = lerp(a, b, s / (n - 1)), p = ((x - f.a) / long) * 7, i = Math.min(6, Math.floor(p)), e = curve(f, (x - f.c) / half) * long, rest = -3 - (lerp(f.base[i], f.base[i + 1], p - i) + 0.5 * f.w) * TH + 0.2 * e - h; if (!far) return [x, rest]; const l = x - f.c, q = e * lerp(Math.min(1, free * 1.6), 1.7, knot); return [lerp(x, cx + l * Math.cos(turn) - q * Math.sin(turn), far), lerp(rest, Math.max(S.level + 4, cy + l * Math.sin(turn) + q * Math.cos(turn)), far)]; }), fine);
}
/** The mat, and the fibers on their way to it. show: how clearly single fibers stand out in the water. */
export function mat(g, look, S, view, { t = 0, show = 1, milk = 0 } = {}) {
  const see = (f) => f.b > view[0] - 140 && f.a < view[2] + 140, down = S.F.filter((f) => f.v <= S.T && see(f)), ink = shade(look.wood, -0.58), rim = 0.5 + 1.76 * TH * clamp(g.px / TH, 0.16, 0.5), fine = g.px < 0.9, smoothly = g.px < 0.45 ? 3 : 2, tone = (f) => Math.floor(hash(f.j, 5) * 3);
  const parts = (f) => S.left(f).filter(([a, b]) => b - a > 3).map(([a, b]) => ({ f, p: thread(f, S, t, smoothly, a, b), u: [(a - f.a) / (f.b - f.a), (b - f.a) / (f.b - f.a)] }));
  const draw = (list, light) => { if (light) g.poly(list.map(({ f, p, u }) => ribbon(p, f.w * TH * 0.92, rim, ...u)), { fill: ink }); for (const n of [0, 1, 2]) { const l = list.filter(({ f }) => tone(f) === n); if (l.length) g.poly(l.map(({ f, p, u }) => ribbon(p, f.w * TH * 0.92, 0, ...u)), { fill: pulp(look, l[0].f.j, milk) }); } if (light && fine) g.line(list.map(({ f, p }) => gleam(p, f.w * TH)), { stroke: look.spark, thick: 0.8, alpha: 0.75 }); };
  for (let i = 0; i < down.length; i += 12) { const l = down.slice(i, i + 12).flatMap(parts); if (l.length) draw(l, true); }
  const faint = [], late = []; for (const f of S.F) { if (f.v <= S.T || !see(f)) continue; const near = 1 - phase(DEEP * (f.v - S.T), 0, 14), tied = KNOT.has(f.j) ? S.knot : 0, clear = tied > 0 || hash(f.j, 9) < 0.4, it = { f, p: thread(f, S, t, smoothly), u: [0, 1] }; if (near || clear) late.push([it, lerp(show * (hash(f.j, 9) < 0.4 ? 0.9 : lerp(0.2, 0.95, tied)), 1, near)]); else faint.push(it); }
  if (faint.length && show > 0.05) g.with({ alpha: show * 0.24 }, () => { for (let i = 0; i < faint.length; i += 16) draw(faint.slice(i, i + 16), false); }); for (const [it, a] of late) if (a > 0.02) g.with({ alpha: a }, () => draw([it], true));
}
/** Where the water goes on its way down: every line carries the same share, so where they crowd it runs fast. */
export function stream(g, look, S, view, t, a) {
  const q = S.m.map(flow), sum = q.reduce((x, y) => x + y), cum = []; let c = 0; for (const v of q) cum.push(c += v);
  const lines = range(Math.ceil((view[2] - view[0]) / 15) + 14, (i) => { const X = Math.ceil(view[0] / 15) * 15 - 105 + i * 15, u = clamp((X + HALF) / (2 * HALF)) * sum, k = Math.max(0, cum.findIndex((v) => v >= u)), x = mid(k) - W / 2 + (W * (u - (cum[k - 1] ?? 0))) / q[k], out = []; for (let n = 0; n <= 14; n++) { const y = lerp(S.level, -4, n / 14), p = lerp(x, X, smooth(clamp((-y - 12) / 125))); if (n > 1 && -y < pileUp(S.m[place(p)])) break; out.push([p, y]); } return out; }); // at one height every line is bent by the same share, so no two of them cross
  g.line(lines, { stroke: mix(look.glass, look.water, 0.15), width: 2, alpha: 0.8 * a, dash: [16, 9], dashAt: -t * 26, cap: "round" });
}
const ROUND = range(5, (i) => { const a = ((i + 1) / 6) * Math.PI; return [Math.cos(a), Math.sin(a)]; });
/** The rain under the screen. As much falls below a place as runs through it: thick threads where a lot does, thinner ones that break into drops where little does. */
export function rain(g, look, S, view, { t = 0, a = 1, top = 6, bottom = POOL } = {}) {
  const push = (0.5 + 0.5 * (1 - S.T)) * (1 - phase(S.T, 0.95, 1)) * a, pale = mix(look.glass, look.cream, 0.45), dim = mix(look.water, look.glass, 0.35), seen = Math.min(bottom, view[3] + 60); if (push < 0.004 || seen - top < 8) return;
  for (const back of [1, 0]) { const glint = [], body = []; for (let i = 0; i < N; i++) {
    const x = mid(i) + back * 74, q = flow(S.m[i]) * SCREEN * push, whole = clamp((q / 0.55) ** 0.55), d = W * 1.05 * Math.sqrt(q / whole) * (back ? 0.7 : 1), fall = 420 + 90 * hash(i, 2), P = 78 + 74 * hash(i, 23); if (x < view[0] - 12 || x > view[2] + 12 || x > HALF) continue;
    const y0 = back ? top + 30 : top, y1 = seen - (back ? 46 : 0) - 3 * hash(i, 4), bend = (y) => x + 0.9 * wobble((y - y0 - t * fall) / 60, i) * clamp((y - y0) / 120), lit = (p, k) => { if (!back && g.px < 1.1) (glint[Math.round(k)] ??= []).push(p.map(([u, w]) => [u, w, k])); };
    if (whole > 0.999) { const m = back ? 3 : 7, ys = range(m, (k) => lerp(y0, y1, k / (m - 1))), w = (y) => d * 0.5 * (1 + 0.1 * wobble((y - y0 - t * fall) / 34, i + 200)), side = (s) => ys.map((y) => [bend(y) + s * w(y), y]); body.push([...side(-1), ...side(1).reverse()]); lit(ys.map((y) => [bend(y), y]), d); continue; }
    const at = (t * fall) / P + hash(i, 3) + hash(i * 5 + 1, 17), turns = Math.floor(at), loose = 1 - whole ** 4;
    for (let n = -1; n < (y1 - y0) / P + 1; n++) { // a drop keeps its size while it falls: a thin tail above, a round head below
      const id = i * 31 + n - turns, l = P * whole * (1 + 0.5 * loose * spread(id, 24)), k = d * (1 + 0.22 * loose * spread(id, 25)), head = y0 + (n + at - turns + 0.2 * loose * spread(id, 26)) * P + l, h1 = Math.min(head, y1), h0 = Math.max(head - l, y0); if (h1 - h0 < 0.6) continue;
      const w = (y) => (k / 2) * lerp(1, 0.22 + 0.78 * clamp(1 - (head - y) / l) ** 0.7, loose), r = Math.min(w(h1) * 1.1, h1 - h0), ys = back ? [h0, h1 - r] : [h0, lerp(h0, h1 - r, 0.35), lerp(h0, h1 - r, 0.7), h1 - r]; body.push([...(h0 > y0 && !back ? [[bend(h0) + w(h0) * 0.7, h0 - w(h0) * 0.6], [bend(h0), h0 - w(h0) * 0.85], [bend(h0) - w(h0) * 0.7, h0 - w(h0) * 0.6]] : []), ...ys.map((y) => [bend(y) - w(y), y]), ...ROUND.map(([c, s]) => [bend(h1) - w(h1) * c, h1 - r + r * s]), ...ys.reverse().map((y) => [bend(y) + w(y), y])]); if (h1 - h0 > 9) lit([lerp(h0, h1, 0.3), lerp(h0, h1, 0.65), h1 - r * 0.7].map((y) => [bend(y), y]), k * 0.86);
    }
  }
  for (let i = 0; i < body.length; i += 4) g.poly(body.slice(i, i + 4), { fill: back ? dim : pale, alpha: back ? 0.3 : 1 }); // a few at a time: one path of them all takes twice as long
  glint.forEach((l, k) => g.line(l.map((p) => p.map(([x, y, w]) => [x + w * 0.27, y])), { stroke: mix(pale, look.water, 0.32), thick: k * 0.17 }).line(l.map((p) => p.map(([x, y, w]) => [x - w * 0.2, y])), { stroke: look.spark, thick: k * 0.17 })); }
  if (seen === bottom) for (let i = 0; i < N; i += 2) { const x = mid(i), q = flow((S.m[i] + S.m[i + 1]) / 2) * SCREEN * push, u = (t * 0.9 + hash(i, 6)) % 1; if (x > view[0] - 40 && x < view[2] + 40) g.ellipse([x, bottom - 2], 5 + 26 * u * Math.sqrt(q), (5 + 26 * u * Math.sqrt(q)) * 0.22, { stroke: look.spark, width: 1.3, alpha: (1 - u) * 0.9 * Math.min(1, q * 3) }); }
}
/** Fibers adrift in the tub: the same ones, near and far. */
export function adrift(g, look, view, t, a) {
  if (a < 0.01) return; const ink = shade(look.wood, -0.58), rim = 0.5 + 1.76 * TH * clamp(g.px / TH, 0.16, 0.5);
  for (const [n, size, k, z] of [[144, 0.6, 0.66, 0], [82, 0.86, 0.34, 1], [31, 1.3, 0, 2]]) for (let i = 0; i < n; i++) { const id = i + z * 300 + 1000, f = kind(id), l = f.long * W * size, w = f.w * TH * 0.92 * size, p = [lerp(-820, 740, (i * 0.618 + 0.2 * hash(id, 81)) % 1) + 9 * Math.sin(t * 0.23 + id), lerp(POOL + 26, POOL + 400, hash(id, 82)) + 6 * Math.sin(t * 0.31 + id * 2)], r = 3 * spread(id, 83) + 0.16 * Math.sin(t * 0.27 + id), dip = Math.min(1, (p[1] - POOL - 8) / (l / 2)), s = Math.sin(r) * dip;
    if (p[0] < view[0] - 100 || p[0] > view[2] + 100) continue; const q = through(range(8, (m) => { const v = m / 3.5 - 1, e = curve(f, v) * l * dip; return [p[0] + (v * l * Math.cos(r)) / 2 - e * s, p[1] + (v * l * s) / 2 + e * Math.cos(r)]; }), 2), c = mix(pulp(look, id), look.water, k); g.with({ alpha: a }, () => { g.poly(ribbon(q, w, rim * size), { fill: mix(ink, look.night, k) }).poly(ribbon(q, w), { fill: c }).line(gleam(q, w), { stroke: shade(c, 0.5), thick: 0.8 * size, alpha: 0.75 }); }); }
}
/** Cloudy water, cut. milk 1: from afar it is a cloud. milk 0: close up it is clear water with fibers in it. */
export const cloud = (g, look, y0, y1, milk) => { const deep = [shade(look.water, 0.02), mix(look.water, look.night, 0.35), mix(look.water, look.night, 0.72)], pale = [mix(look.cream, look.water, 0.24), mix(look.cream, look.water, 0.1), look.cream]; return g.linear([0, y0], [0, y1], [0, 1, 2].map((i) => [i / 2, mix(deep[i], pale[i], milk)])); };
const TUB = [290, -96], skin = (g, look, milk) => g.linear([0, POOL], [0, POOL + TUB[1]], [[0, mix(look.cream, look.water, 0.1 + 0.08 * (1 - milk))], [0.592, mix(look.cream, look.water, 0.24)], [1, mix(look.cream, look.water, 0.42)]]);
/** The surface of the tub again, over a frame that lies under it. */
export const under = (g, look, milk, a) => g.poly([[-882, POOL], [882, POOL], by([882, POOL], TUB, 0.592), by([-882, POOL], TUB, 0.592)], { fill: skin(g, look, milk), alpha: a });
export function tub(g, look, view, milk) {
  const c = shade(look.wood, -0.34), dark = mix(look.night, look.wood, 0.16), wall = by([-960, 40], TUB), pool = [[-960, POOL], [960, POOL], by([960, POOL], TUB), by([-960, POOL], TUB)];
  prism(g, look, box(wall[0] - 90, wall[1], wall[0] + 2010, POOL), [30, -10], c); g.poly([[-960, 40], wall, [wall[0] + 1920, wall[1]], [960 + TUB[0], POOL], [-960, POOL]], { fill: g.linear([0, -60], [0, POOL], [[0, shade(look.night, -0.18)], [0.5, dark], [1, mix(dark, look.water, 0.16)]]) });
  g.line(range(21, (i) => [[wall[0] + i * 96, wall[1]], [wall[0] + i * 96, POOL + TUB[1]]]), { stroke: shade(look.night, -0.35), width: 1.6, alpha: 0.8 }).poly([[-960, 40], wall, by([-960, POOL], TUB), [-960, POOL]], { fill: shade(c, -0.42) });
  g.poly(pool, { fill: skin(g, look, milk) }).with({ clip: pool }, () => g.line(range(26, (i) => { const x = lerp(-960, 1100, hash(i, 31)), z = hash(i, 32), p = by([x, POOL], TUB, z), l = 40 + 90 * hash(i, 33); return through([p, [p[0] + l / 2, p[1] + 3 * spread(i, 34)], [p[0] + l, p[1]]], 5); }), { stroke: look.spark, width: 1.5, alpha: 0.75 }));
  for (const s of [-1, 1]) prism(g, look, s < 0 ? box(-1050, 40, -960, 2700) : box(960, 40, 1050, 2700), TUB, c, 80);
}
export function water(g, look, milk, a = 1) { g.poly(box(-960, POOL, 960, 2700), { fill: cloud(g, look, POOL, POOL + 330, milk), alpha: a }).line([[-960, POOL], [960, POOL]], { stroke: look.spark, width: 2, alpha: a }); }
/** Wet sheets between felts, the top one still bare. */
const RAISED = [0.15 * 1100 * IN, -0.3 * 1100 * IN];
export function pile(g, look) {
  const felt = mix(look.rubber, look.clay, 0.3), y = (i) => TOP + i * 54; for (let i = 19; i >= 0; i--) { const c = shade(felt, 0.09 * spread(i, 3)), dx = 9 * spread(i, 6); prism(g, look, box(PILE - 905 + dx, y(i), PILE + 905 + dx, y(i) + 36), by([0, 0], RAISED, 1.12), c);
    g.line(range(170, (k) => { const x = PILE - 900 + dx + k * 10.6 + 5 * spread(k, i), z = y(i) + 4 + 28 * hash(k, i + 20); return [[x, z], [x + 7 * spread(k, i + 40), z + 6]]; }), { stroke: shade(c, -0.35), width: 1, alpha: 0.5 }); if (i) prism(g, look, box(PILE - 800, y(i) - 18, PILE + 800, y(i)), RAISED, mix(look.cream, look.wood, 0.14)); }
  g.line(range(300, (k) => { const u = hash(k, 71), v = hash(k, 72), p = [PILE - 905 + 1810 * u + RAISED[0] * 1.12 * v, TOP + RAISED[1] * 1.12 * v]; return [p, [p[0] + 9 * spread(k, 73), p[1] + 5 * spread(k, 74)]]; }), { stroke: shade(felt, 0.3), width: 1, alpha: 0.5 });
}
/** The finished sheet. up: 0 lies on the pile, 1 stands in front of the window, lit from behind. Its clouds are lumps of the first fibers after the same mending. */
export function sheet(g, look, up, Y) {
  const e = smooth(up), ang = lerp(Math.atan2(RAISED[1], RAISED[0]), -Math.PI / 2, e), l = lerp(Math.hypot(...RAISED), 1100, e), V = [l * Math.cos(ang), l * Math.sin(ang)], A = [PILE - 800, lerp(TOP - 24, Y + 560, e)], q = (u, v) => [A[0] + 1600 * u + V[0] * v, A[1] + V[1] * v], c = mix(mix(look.cream, look.wood, 0.16), look.chain, 0.24 * e), rough = lerp(4, 7, e);
  const edge = [...range(60, (i) => { const p = q(i / 60, 0); return [p[0], p[1] + rough * wobble(i * 1.7, 1)]; }), ...range(40, (i) => { const p = q(1, i / 40); return [p[0] + rough * wobble(i * 1.7, 2), p[1]]; }), ...range(60, (i) => { const p = q(1 - i / 60, 1); return [p[0], p[1] + rough * wobble(i * 1.7, 3)]; }), ...range(40, (i) => { const p = q(0, 1 - i / 40); return [p[0] + rough * wobble(i * 1.7, 4), p[1]]; })];
  g.poly(edge.map(([x, y]) => [x, y + lerp(24, 3, e)]), { fill: shade(c, -0.24), stroke: look.edge, width: 1.3 }).poly(edge, { fill: e > 0.02 ? g.radial(q(0.42, 0.62), 1150, [[0, mix(c, look.spark, 0.62 * e)], [0.55, mix(c, look.spark, 0.3 * e)], [1, c]]) : c, stroke: shade(look.wood, -0.4), width: 1.2 });
  g.with({ clip: edge }, () => {
    if (e > 0.05) g.with({ alpha: phase(e, 0.05, 0.9) }, () => {
    for (const [x, w] of [[-350, 44], [350, 44]]) for (const k of [2.2, 1.5, 0.9]) g.poly(box(PILE + x - (w * k) / 2, Y - 900, PILE + x + (w * k) / 2, Y + 900), { fill: shade(look.wood, -0.3), alpha: 0.075 }); for (const k of [2.2, 1.5, 0.9]) g.poly(box(PILE - 1200, Y - 22 * k, PILE + 1200, Y + 22 * k), { fill: shade(look.wood, -0.3), alpha: 0.075 });
    const mend = (m) => Math.sqrt((SCREEN + m) ** 2 + 250) - SCREEN, even = mend(3); for (let i = 0; i < 230; i++) { const a = mend(clamp(3 + 5 * spread(i, 51), 0, 8)) - even, r = 60 + 110 * hash(i, 52), p = q(hash(i, 53), hash(i, 54)), k = a > 0 ? shade(look.wood, -0.1) : look.spark; g.ellipse(p, r, (r * -V[1]) / 1100, { fill: g.radial(p, r, [[0, k], [1, mix(k, c, 1)]]), alpha: 0.11 * Math.abs(a) }); }
    });
    g.line(range(520, (i) => { const p = q(hash(i, 61), hash(i, 62)), a = hash(i, 63) * TAU, l = 26 + 22 * hash(i, 64), b = 7 * spread(i, 65), v = -V[1] / 1100; return [[p[0] - l * Math.cos(a), p[1] - l * v * Math.sin(a)], [p[0] + b * Math.sin(a), p[1] - b * v * Math.cos(a)], [p[0] + l * Math.cos(a), p[1] + l * v * Math.sin(a)]]; }), { stroke: shade(look.wood, -0.15), width: 1, alpha: 0.32 });
  });
}
export function pane(g, look, up, Y) {
  const x = PILE, y = Y - 560 * (1 - phase(up, 0, 0.7)), c = shade(look.wood, -0.45); g.glow([x, y], 1700, look.cream, 0.5); prism(g, look, box(x - 1110, y - 800, x + 1110, y + 800), [30, -10], c); for (const i of [0, 1, 2]) for (const j of [0, 1]) { const a = x - 1050 + i * 700 + 22 * (i > 0), b = x - 350 + i * 700 - 22 * (i < 2), u = y - 740 + j * 740 + 22 * j, v = y + j * 740 - 22 * (1 - j); g.poly(box(a, u, b, v), { fill: g.linear([x - 700, y - 740], [x + 500, y + 740], [[0, look.spark], [0.5, mix(look.spark, look.glass, 0.5)], [1, mix(look.glass, look.ground, 0.35)]]), stroke: look.edge, width: 1.6 }).line([[a + 3, v - 2], [a + 3, u + 3], [b - 2, u + 3]], { stroke: shade(c, -0.3), width: 3, alpha: 0.6 }); }
}
/** A finger from above. tip: how low it reaches. */
export function finger(g, look, x, tip) {
  const c = look.skin, w = 42, y = (h) => tip - h, L = [[x - w * 0.62, y(9)], [x - w * 0.98, y(40)], [x - w, y(110)], [x - w * 1.08, y(150)], [x - w * 1.02, y(210)], [x - w * 1.14, y(330)], [x - w * 1.5, y(420)], [x - w * 3, y(560)], [x - w * 3.4, y(1100)]], R = L.map(([a, b], i) => [2 * x - a + (i > 5 ? (i - 5) * 34 : 0), b]), out = through([...[...L].reverse(), [x, tip], ...R], 6);
  g.poly(out, { fill: g.linear([x - w * 1.2, 0], [x + w * 1.3, 0], [[0, shade(c, 0.1)], [0.35, shade(c, 0.2)], [0.7, c], [1, shade(c, -0.28)]]), stroke: look.edge, width: 1.5 });
  const nail = through([[x - 17, y(62)], [x - 18, y(30)], [x - 9, y(12)], [x + 9, y(12)], [x + 18, y(30)], [x + 17, y(62)], [x, y(70)]], 5, true); g.poly(nail, { fill: shade(c, 0.42), stroke: shade(c, -0.45), width: 1.1 }).line([[x - 11, y(56)], [x - 12, y(26)]], { stroke: look.spark, width: 2, alpha: 0.8 }).line([[[x - 20, y(142)], [x, y(147)], [x + 20, y(142)]], [[x - 22, y(153)], [x, y(158)], [x + 21, y(153)]], [[x - 24, y(300)], [x, y(306)], [x + 24, y(300)]]].map((p) => through(p, 5)), { stroke: shade(c, -0.42), width: 1.1 });
}
/** The red float: half of it in the water, or all of it on the sheet. */
export function float(g, look, [x, y], T) {
  const on = phase(T, 0.85, 1), red = look.squeeze, body = through([[0, -19], [5, -17], [10, -8], [13, 3], [10, 12], [0, 16], [-10, 12], [-13, 3], [-10, -8], [-5, -17]].map(([a, b]) => [x + a, y + b]), 5, true), stem = [[x, y - 31], [x, y - 17]];
  if (on > 0) g.with({ alpha: on }, () => g.shadow([x + 4, y + 15], 14, 3.5, 0.55));
  g.line(stem, { stroke: look.edge, thick: 5.4, cap: "round" }).line(stem, { stroke: look.cream, thick: 2.8, cap: "round" }).poly(body, { fill: g.linear([x - 12, y], [x + 13, y], [[0, shade(red, 0.28)], [0.35, red], [1, shade(red, -0.38)]]) });
  g.with({ clip: body }, () => { g.poly(box(x - 16, y - 12, x + 16, y - 6), { fill: g.linear([x - 12, y], [x + 13, y], [[0, look.cream], [1, shade(look.cream, -0.28)]]) }); if (on < 1) g.poly(box(x - 16, y, x + 16, y + 20), { fill: look.water, alpha: 0.5 * (1 - on) }); g.line([[x - 6, y - 3], [x - 7, y + 5]], { stroke: look.spark, thick: 2.2, cap: "round", alpha: 0.7 }); });
  g.poly(body, { stroke: look.edge, width: 1.6, join: "round" });
}
