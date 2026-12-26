// Corn, for the page on pollination: an ear with its silks, the husk, the tassel, the inside of one silk and one kernel cut open.
// One unit on the page is half a millimeter, so the ear is 17 centimeters long. Inside the silk one unit is a thousandth of a millimeter.
import { TAU, add, along, arc, clamp, hash, length, lerp, mod, phase, polar, rad, range, smooth, spread, sub, through, turn, unit, upto, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { stem, viewOf } from "./parts.mjs";

// ---- 1. The ear. a runs from its foot (0) to its tip (1), x across it. Sixteen rows go round it, and nine can be seen: the outer two in profile.
export const LEAN = rad(28), LONG = 340, PER = 22;
const U = [Math.sin(LEAN), -Math.cos(LEAN)], N = [Math.cos(LEAN), Math.sin(LEAN)], LIT = unit([-0.8, -0.6]), UP = -Math.PI / 2 + LEAN;
export const on = (a, x = 0) => [U[0] * a * LONG + N[0] * x, U[1] * a * LONG + N[1] * x];
const prof = (a) => (a < 0.22 ? lerp(0.84, 1, smooth(a / 0.22)) : a < 0.5 ? 1 : 1 - 0.54 * ((clamp(a, 0, 1.04) - 0.5) / 0.5) ** 2.1);
export const KERNELS = [4, 3, 2, 1, 0].flatMap((q) => (q ? [-q, q] : [0])).flatMap((j) => range(PER - (j & 1), (i) => ({ j, i, a: (i + 0.5 + (j & 1) / 2) / PER, phi: (j * Math.PI) / 8 }))).map((k, n) => ({ ...k, n }));
export const kernelAt = (j, i) => KERNELS.find((k) => k.j === j && k.i === i).n;
export const HERO = kernelAt(4, 9);
/** Where a kernel sits and how big it looks. f: 0 a pale pearl, 1 full of food. */
export function sizeOf(k, f) {
  const P = prof(k.a), s = Math.sin(k.phi), c = Math.cos(k.phi);
  return { at: on(k.a, lerp(34, 39, f) * P * s), hx: Math.hypot(lerp(5.9, 9.3, f) * P * c, lerp(6, 11.5, f) * P * s), hy: lerp(5.3, 7.75, f) * lerp(0.72, 1, P) };
}
const boxy = (n, m) => range(m, (i) => { const c = Math.cos((i / m) * TAU), d = Math.sin((i / m) * TAU), r = (Math.abs(c) ** n + Math.abs(d) ** n) ** (-1 / n); return [c * r, d * r]; });
const ROUND = boxy(2, 26), SQUARE = boxy(3.1, 26), ROUND_UP = boxy(2, 90), SQUARE_UP = boxy(3.1, 90); // the finer pair is for close-ups
const seenBox = (V, p, m) => p[0] > V[0] - m && p[0] < V[2] + m && p[1] > V[1] - m && p[1] < V[3] + m;

export function cob(g, look, ripe = 0) {
  const side = (d) => range(23, (i) => on(-0.03 + (i / 22) * 1.06, d * 33 * prof(clamp(-0.03 + (i / 22) * 1.06)) * (i > 20 ? (i > 21 ? 0.3 : 0.75) : 1)));
  const c = mix(mix(look.ground, look.stem, 0.42), mix(look.soil, look.stem, 0.24), ripe); g.poly([...side(-1), ...side(1).reverse()], { fill: g.linear(on(0.5, -36), on(0.5, 36), [[0, shade(c, 0.05)], [0.5, shade(c, -0.25)], [1, shade(c, -0.6)]]), stroke: look.edge, width: 1.3 });
}
export function kernel(g, look, k, f, V, { fade = 0, lit = 0 } = {}) {
  const { at, hx, hy } = sizeOf(k, f); if (!seenBox(V, at, 14)) return;
  const s = Math.sin(k.phi), young = mix(look.root, look.stem, 0.22 + 0.16 * hash(k.n, 2)), ripe = shade(mix(look.petal, look.root, 0.12 * hash(k.n, 3)), 0.1 * spread(k.n, 4));
  let c = shade(mix(young, ripe, smooth(f * 1.4)), 0.07 - 0.19 * (s + 0.55) - 0.05 * Math.abs(s)); if (fade) c = mix(c, mix(mix(look.ground, look.leaf, 0.3), mix(look.soil, look.petal, 0.12), f), fade); if (lit) c = mix(c, shade(look.root, 0.3), 0.85 * lit);
  const [A, B] = hy > 40 * g.px ? [ROUND_UP, SQUARE_UP] : [ROUND, SQUARE];
  g.with({ at, rot: LEAN }, () => {
    g.poly(A.map(([x, y], i) => [lerp(x, B[i][0], f) * hx, lerp(y, B[i][1], f) * hy]), { fill: g.radial([-hx * 0.34, -hy * 0.3], Math.max(hx, hy) * 1.5, [[0, shade(c, 0.34)], [0.42, c], [1, shade(c, -0.42)]]), stroke: look.edge, width: 1.1 });
    if (Math.abs(k.j) < 4) g.ellipse([-hx * 0.36, -hy * 0.4], hx * 0.25, hy * 0.15, { fill: shade(c, 0.72), alpha: lerp(0.55, 0.75, f) * (1 - fade) }, -0.1);
    if (f > 0.5 && Math.abs(k.j) < 4) g.line(arc([hx * 0.06, hy * 0.5], hy * 0.6, -2.3, -0.85, 7).map(([x, y]) => [x * (hx / hy) * 0.9, y]), { stroke: shade(c, -0.35), width: 1, alpha: (f - 0.5) * 0.9 });
  });
}

// ---- 2. The silks: every kernel has one. It runs up the ear, out at the tip, and falls over.
const RANK = KERNELS.map((k) => (k.n === HERO ? 0.12 : clamp((0.6 * k.j) / 4 + 0.46 * spread(k.n, 11), -1, 1)));
const NECK = 1.13;
/** The part in the air, from the tip of the ear to its free end. sway: 0 to 1. */
const hang = (n, t = 0, sway = 0, dry = 0) => {
  const hero = n === HERO, rk = RANK[n], m = hero ? 24 : 12; let h = hero ? rad(-80) : UP + rad(6) + rk * rad(74), L = hero ? 178 : 112 + 92 * hash(n, 12), p = on(NECK, rk * 12);
  const near = !hero && Math.abs(h - rad(-66)) < rad(13); if (near) L = Math.min(L, 78 + 50 * hash(n, 24)); L *= 1 - 0.3 * dry;
  const g = hero ? 0.42 : (0.75 + 1.1 * hash(n, 13)) * (1 + 0.5 * dry), out = [p], ds = L / m;
  for (let i = 0; i < m; i++) { const u = i / m; h += (g * Math.cos(h) * ds * (0.5 + 1.5 * u)) / 100 + (hero ? 0 : 0.05 * spread(n * 13 + i, 14)); p = add(p, [Math.cos(h), Math.sin(h)], ds); const w = hero ? 0 : sway * 5 * ((i + 1) / m) ** 1.6 * Math.sin(t * (0.7 + 0.5 * hash(n, 15)) + rk * 3 + 4 * hash(n, 16)); out.push([p[0] - Math.sin(h) * w, p[1] + Math.cos(h) * w]); }
  return out;
};
/** The part on the ear, from the kernel to the tip. row: how full its row is, so the silk lies on top of the kernels. */
const lie = (k, f, row) => {
  const { at, hx, hy } = sizeOf(k, f), s = Math.sin(k.phi), off = 8 * spread(k.n, 17), first = add(add(at, N, 0.68 * hx * s), U, 0.7 * hy), a0 = k.a + 0.045, m = Math.max(2, Math.ceil((1 - a0) / 0.06)), out = [first];
  if (a0 < 0.99) for (let i = 0; i <= m; i++) { const u = i / m, b = lerp(a0, 1, u), P = prof(b), ph = k.phi * (1 - 0.2 * u); out.push(on(b, lerp((lerp(34, 39, f) + 0.68 * lerp(6, 11.5, f)) * P, lerp(41, 51.5, row) * P + 1.2, smooth((b - k.a) / 0.2)) * Math.sin(ph) + off * smooth((b - k.a) / 0.16) * P * Math.cos(ph) + 1.1 * wobble(b * 9, k.n))); }
  const e = out[out.length - 1], x = (e[0] - U[0] * LONG) * N[0] + (e[1] - U[1] * LONG) * N[1]; out.push(on(1.065, lerp(clamp(x, -22, 22), RANK[k.n] * 12, 0.62)));
  return out;
};
export const silkOf = (k, { f = 0, row = 0, t = 0, sway = 0, dry = 0, fine = 4 } = {}) => { const i = lie(k, f, row), outer = hang(k.n, t, sway, dry), all = through([...i, ...outer.slice(0, 2)], fine); return { inner: all.slice(0, (i.length - 1) * fine + 1), outer }; };
export const REST = KERNELS.map((k) => hang(k.n)); // for the hand: where each silk hangs when the air is still
const E = REST[HERO], LANDS = 21;
/** Where the grain lands on the one silk we follow, and the way from there toward the kernel. */
export const SPOT = add(E[LANDS - 1], sub(E[LANDS], E[LANDS - 1]), 0.86), WAY = Math.atan2(E[LANDS - 1][1] - E[LANDS][1], E[LANDS - 1][0] - E[LANDS][0]);
/** The whole way of the tube, from the grain to the kernel. */
export const route = (S) => [SPOT, ...S.outer.slice(0, LANDS).reverse(), ...[...S.inner].reverse()];
export const CENTIMETERS = Math.round(length(route(silkOf(KERNELS[HERO]))) / 20);
const ORDER = KERNELS.map((k) => k.n).filter((n) => n !== HERO).sort((a, b) => hash(a, 18) - hash(b, 18));

/** All silks but the one we follow. of(n) returns { f, row, dry, held, run }. */
export function silks(g, look, of, { t, sway, solo, bare = 0, V, px }) {
  const thick = Math.max(0.48, 1.65 * px), dim = 0.7 * solo, brown = mix(look.soil, look.petal, 0.2), live = [];
  for (const n of ORDER) {
    const o = of(n), S = silkOf(KERNELS[n], { ...o, t, sway }), free = through([S.inner[S.inner.length - 1], ...S.outer], 5), all = [...S.inner, ...free]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of all) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (x1 < V[0] || x0 > V[2] || y1 < V[1] || y0 > V[3]) continue;
    const rk = RANK[n], base = shade(mix(mix(look.petal, look.root, 0.16 + 0.56 * hash(n, 19)), look.stem, 0.16 * hash(n, 20)), 0.2 - 0.24 * (rk + 0.7) + 0.13 * spread(n, 21)), c = mix(mix(base, brown, o.dry), look.ground, dim), on = (1 - (o.held ? 0 : o.dry)) * (1 - solo) * (1 - bare);
    const draw = (pts, a) => { if (a > 0.01) g.line(pts, { stroke: look.edge, thick: thick + 1.7 * px, alpha: 0.6 * a }).line(pts, { stroke: c, thick, alpha: a }); };
    if (on > 0.99) draw(all, 1); else { const cut = S.inner.length - 1 - Math.min(S.inner.length - 1, Math.floor(Math.max(26 * hash(n, 23) ** 2 * o.dry, 9 * hash(n, 25)))); draw([...S.inner.slice(cut), ...free], 1); draw(S.inner.slice(0, cut + 1), on); }
    if (o.run > 0 && o.dry < 1) live.push([[...all].reverse().slice(8 + Math.floor(20 * hash(n, 22))), o]);
  }
  for (const [pts, o] of live) { const q = upto(pts, o.run), a = 1 - o.dry; g.line(q, { stroke: shade(look.petal, 0.12), thick: 1.9 * px, alpha: a }).dot(pts[0], 2.6, look.petal, { alpha: a }); if (o.run < 1) g.glow(q[q.length - 1], 9, look.petal, 0.8).dot(q[q.length - 1], 2.6, look.ink); }
}

// ---- 3. The husk: long leaves with veins side by side
export function husk(g, look, line, wide, c, { inner = 0, from = 0.62, calm = 0, tone = null } = {}) { // calm: 0 to 1, its lines and shades give way to one flat tone, for words that stand on it
  if (tone) c = mix(c, tone, calm); const loud = 1 - calm;
  const pts = through(line, 7), n = pts.length - 1, W = (u) => wide * (u < 0.3 ? lerp(from, 1, smooth(u / 0.3)) : Math.max(0, 1 - ((u - 0.3) / 0.7) ** 2.2)), row = (v) => pts.map((p, i) => { const d = unit(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])); return add(p, [d[1], -d[0]], v * W(i / n)); });
  const a = row(1), b = row(-1), mid = row(0.06); g.poly([...a, ...[...b].reverse()], { fill: c }).poly([...mid, ...[...(a[n >> 1][0] > b[n >> 1][0] ? a : b)].reverse()], { fill: shade(c, -0.34), alpha: tone ? 0.75 * loud : 0.75 });
  g.line(range(15, (i) => row(-0.9 + (i / 14) * 1.8)), { stroke: shade(c, 0.24 + inner), width: 0.8, alpha: 0.5 * loud }).line(mid, { stroke: shade(c, -0.45), width: 1.1, alpha: 0.7 * loud }).line([a, b], { stroke: look.edge, width: 1.4, alpha: loud });
}
export function huskBehind(g, look, calm = 0) {
  const c = mix(look.leaf, look.stem, 0.35), deep = mix(c, look.ground, 0.72), tone = mix(deep, shade(deep, -0.34), 0.75); stem(g, look, [on(-0.02), on(-0.2, 3), on(-0.5, -6), on(-0.9, -30)], { r: 13, color: shade(c, -0.12) });
  husk(g, look, [on(-0.04, -8), on(0.25, -40), on(0.6, -44), on(0.92, -44), on(1.2, -78)], 44, mix(c, look.ground, 0.38)); husk(g, look, [on(-0.04, 8), on(0.25, 34), on(0.6, 38), on(0.9, 40), on(1.13, 66)], 46, mix(c, look.ground, 0.6), { calm, tone }); husk(g, look, [on(-0.04), on(0.3, 0), on(0.7, 2), on(1.02, 0), on(1.24, 8)], 62, deep, { calm, tone });
}
export function huskFront(g, look) {
  const c = mix(look.leaf, look.stem, 0.5);
  husk(g, look, [on(-0.03, 12), on(0.03, 52), on(-0.02, 104), on(-0.16, 146), on(-0.36, 162)], 30, shade(c, -0.22), { inner: 0.05, from: 0.8 });
  husk(g, look, [on(-0.03, -12), on(0.07, -54), on(0.06, -108), on(-0.08, -154), on(-0.28, -172)], 32, shade(c, 0.06), { inner: 0.1, from: 0.8 });
  const top = through([on(0.075, -47), on(0.035, -26), on(0.02, 0), on(0.035, 26), on(0.07, 47)], 6), foot = (v) => on(-0.13, v * 13), side = (d) => through([on(0.07, d * 47), on(0.0, d * 45), on(-0.08, d * 27), foot(d)], 5);
  g.poly([...top, ...side(1), ...side(-1).reverse()], { fill: g.linear(on(0, -46), on(0, 46), [[0, shade(c, 0.22)], [0.45, shade(c, -0.08)], [1, shade(c, -0.5)]]) });
  g.line(range(13, (i) => { const v = -0.92 + (i / 12) * 1.84, p = top[Math.round(((v + 1) / 2) * (top.length - 1))]; return through([p, on(-0.05, v * 37), foot(v)], 5); }), { stroke: shade(c, 0.34), width: 0.8, alpha: 0.5 }).line([top, side(1), side(-1)], { stroke: look.edge, width: 1.4 });
}

// ---- 4. The tassel, one branch of it: the flowers that make the pollen
const BRANCH = through([[0, 0], [5, -34], [20, -84], [52, -142], [104, -208], [184, -292], [330, -430]], 6), BL = length(BRANCH), SPIKES = range(52, (i) => { const q = along(BRANCH, (4 + i * 10.5) / BL), d = i % 2 ? 1 : -1; return { p: q.p, dir: turn([-q.dir[0], -q.dir[1]], d * lerp(0.35, 0.62, hash(i, 51))), i }; });
export function tassel(g, look, at, t, { shake = 0 } = {}) {
  const swing = (i, k) => 0.1 * Math.sin(t * 1.3 + i * 0.7 + k) + shake * 0.5 * Math.sin(t * 15 + i * 1.9 + k), glume = mix(mix(look.leaf, look.hull, 0.25), look.stem, 0.3);
  g.with({ at, rot: 0.02 * Math.sin(t * 0.8) + shake * 0.05 * Math.sin(t * 13) }, () => {
    const V = viewOf(g); stem(g, look, BRANCH, { r: [1.1, 4], color: shade(look.stem, -0.1) });
    for (const { p, dir, i } of [...SPIKES].reverse()) { if (!seenBox(V, p, 40)) continue;
      const L = 19, e = add(p, dir, L * 0.72), v = [-dir[1], dir[0]];
      range(3, (k) => { const a = swing(i, k * 1.7), f = add(e, dir, k * 2 - 2), l = 5 + 6 * hash(i * 3 + k, 52), b = add(f, turn([0, 1], a), l), z = add(b, turn([0, 1], a * 1.8), 10.5); g.line([f, b], { stroke: look.root, width: 0.9 }).line([b, z], { stroke: look.edge, thick: 3.6 }).line([b, z], { stroke: shade(look.petal, k ? -0.08 : 0.08), thick: 2.7 }).line([add(b, [-0.6, 1]), add(z, [-0.6, -1])], { stroke: shade(look.petal, 0.55), thick: 0.6 }); });
      const lens = (q) => [[0, 0], [0.22, -1], [0.55, -0.95], [0.82, -0.5], [1, 0], [0.82, 0.5], [0.55, 0.95], [0.22, 1]].map(([x, y]) => add(add(p, dir, x * L), v, y * 3.3 * q)); g.poly(lens(1), { fill: glume, stroke: look.edge, width: 1.1 }).line([-0.45, 0, 0.45].map((q) => [add(add(p, dir, 2), v, q * 2), add(add(p, dir, L * 0.5), v, q * 5.4), add(p, dir, L * 0.95)]), { stroke: shade(glume, 0.4), width: 0.8, alpha: 0.8 });
    }
  });
}
/** Where the pollen under the tassel comes down when it is held close: the middle and the half width and height of the shower, from its lowest point. */
export const SHOWER = { x: 17, y: 42, rx: 23, ry: 52 };
/** Pollen falling out of the tassel (held: 0 from all of it, 1 only from its tip and only as far as it counts), and pollen that drifts in the air. */
export function dust(g, look, at, t, k, air, held = 0) {
  if (k > 0) range(Math.round(lerp(210, 130, held)), (i) => { const u = mod(t * 0.17 * (0.8 + 0.4 * hash(i, 61)) + hash(i, 62), 1), q = along(BRANCH, hash(i, 63) * lerp(0.36, 0.09, held)).p; g.dot([at[0] + q[0] + 30 * u + 4 * Math.sin(t + i), at[1] + q[1] + 20 + lerp(165, 78, held) * u ** 1.2], lerp(1.7, 1.2, held) + lerp(1.7, 1.1, held) * hash(i, 64), mix(look.petal, look.ink, 0.3 * hash(i, 65)), { alpha: k * Math.sin(Math.PI * u) }); });
  if (air > 0) range(90, (i) => { const u = mod(t * 0.03 * (0.7 + 0.6 * hash(i, 66)) + hash(i, 67), 1); g.dot([-160 + 640 * hash(i, 68) + 80 * u, -680 + 560 * hash(i, 69) + 130 * u], 0.9 + 1.2 * hash(i, 70), look.petal, { alpha: air * 0.75 * Math.sin(Math.PI * u) }); });
}
