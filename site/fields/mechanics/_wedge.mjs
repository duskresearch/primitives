// A log on a chopping block, a steel wedge and a sledgehammer, seen from the front and a little from above.
// x is right, y is down the log, v is toward you. 1 unit is 1.5 mm, and a push 1 unit wide is about 2 kilograms of force.
// Each half of the split part bends like a beam held at the end of the crack. That gives the shape of the gap, and shows why the crack is always far ahead of the wedge.
import { clamp, hash, lerp, phase, polar, rad, range, smooth, spread, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { push } from "./parts.mjs";

export const W = 130, H = 420, LONG = 150, THICK = 20;       // half the log, its length, the wedge's length, half its thickness at the head
const LEAN = Math.sin(rad(17)), BARK = 9, BW = 240, BH = 250; // how far down the page a step toward you goes. The block is a wide stump
const RUN = 71.3, RUB = 0.2, OPEN = 2556;                    // crack length over the root of the mouth. Steel rubbing on fresh wood. The work of opening the whole log, about 74 joules
const DEEP = [14, 45, 95, 147], STRIPS = 4;                  // how far in the wedge stands after each blow. The push on its head is drawn as this many strips

/** How deep the wedge is after so many blows. Within one blow the hammer lifts, falls, then drives. */
const depth = (hits) => { const i = clamp(Math.floor(hits), 0, 2), f = hits - i; return lerp(DEEP[i], DEEP[i + 1], phase(f, 0.62, 1)); };
const swing = (hits) => { const f = hits - Math.floor(hits); return f < 0.3 ? 34 * smooth(f / 0.3) : 34 * (1 - clamp((f - 0.3) / 0.32) ** 2); };
/** Everything that follows from the depth and the thickness. */
export function split(s) {
  const d = lerp(depth(s.hits), s.d, s.own), T = s.thick, open = (d * T) / LONG, run = RUN * Math.sqrt(2 * open), a = Math.min(H, run), fall = phase(run / H, 1, 1.065), q = phase(fall, 0, 0.3), gets = T / LONG / (T / LONG + RUB);
  const width = (OPEN * a) / H / gets / Math.max(d, 1), side = (width * gets * d) / 2 / Math.max(open, 0.01); // the push on the head on average so far, and the push on each half
  return { d, T, open, a, fall, q, gets, width, side, gap: (y) => { const t = clamp(y / a); return y >= a ? 0 : open * (1 - 1.5 * t + 0.5 * t ** 3) * (1 - q); }, rot: q * Math.atan(open / H) + fall * rad(25), tip: d + fall * fall * (H + 10 - d), up: swing(s.hits) };
}
export const headOf = (k) => k.tip - LONG;

// ---- Where things are
/** A point of one half of the log on the page. Once the log has split, each half leans out around its outer bottom corner. */
const place = (k, sd) => { const a = sd * k.rot, c = Math.cos(a), s = Math.sin(a); return (x, y, v = 0) => { const u = x - sd * W, w = y - H; return [sd * W + u * c - w * s, H + u * s + w * c + v * LEAN]; }; };
const flat = (x, y, v = 0) => [x, y + v * LEAN];
/** The crack follows the fibers, which wander a little. It runs straight along one fiber, then hops to the next. */
const wander = (x, y) => (2.3 * Math.sin(y / 58 + 1 + x / 80) + 1.2 * Math.exp(-Math.abs(x) / 40) * Math.sin(y / 19 + 2)) * smooth(y / 230);
const hop = (y, seed) => { const i = Math.floor(y), f = y - i; return lerp(spread(i, seed), spread(i + 1, seed), phase(f, 0.72, 1)); };
const jag = (y) => (0.62 * hop(y / 15, 7) + 0.34 * hop(y / 5.3, 8) + 0.1 * wobble(y / 1.3, 9)) * smooth(y / 50);
const wall = (k, sd, y) => sd * k.gap(y) + wander(0, y) + jag(y);
/** Heights from a to b on a fixed grid, so edges don't shiver while the page zooms. */
const grid = (a, b, q) => [a, ...range(Math.max(0, Math.ceil(b / q) - Math.floor(a / q) - 1), (i) => (Math.floor(a / q) + 1 + i) * q), b];
const fineness = (g) => 5 / 2 ** clamp(Math.round(Math.log2(0.9 / g.px)), 0, 3);
// Even turns on the page from the side of a round end to its front, so its tight corners stay smooth.
const TURN = range(37, (i) => Math.atan(LEAN * Math.tan(rad(Math.min(i * 2.5, 89.99)))));
const RINGS = (() => { const out = []; for (let x = 3.6, i = 0; x < W - BARK - 2; i++) { out.push(x); x += lerp(9, 3.6, x / W) * (0.5 + hash(i, 4)); } return out; })();
const tones = (look) => ({ dark: shade(look.wood, -0.74), late: mix(look.cream, look.wood, 0.62), warm: mix(look.cream, look.wood, 0.5), end: mix(look.cream, look.wood, 0.1), rind: shade(look.wood, -0.38) });

// ---- Wood
/** Bark on the front of a round trunk from y0 to y1. sd: one half only, or 0 for a whole trunk. inner: where that half ends. */
function bark(g, look, { r, y0, y1, T = flat, off = () => 0, inner, sd = 0, seed = 1, thin = 1 }) {
  const base = shade(look.wood, -0.3), F = (x) => thin * Math.sqrt(Math.max(0, r * r - x * x)), half = TURN.map((a) => r * Math.cos(a)), xs = sd ? half.map((x) => sd * x) : [...half.map((x) => -x), ...[...half].reverse()], ys = grid(y0, y1, sd ? 5 : 40);
  const rim = (y) => xs.map((x) => T(x + sd * off(y), y, F(x))), side = ys.map((y) => T(xs[0] + sd * off(y), y)), far = ys.map((y) => (sd ? T(inner(y), y, r * thin) : T(xs.at(-1), y)));
  g.poly([...side, ...rim(y1), ...[...far].reverse(), ...rim(y0).reverse()], { fill: g.linear(T(-r, (y0 + y1) / 2), T(r, (y0 + y1) / 2), [[0, shade(base, -0.24)], [0.26, shade(base, 0.22)], [0.55, base], [1, shade(base, -0.52)]]) });
  const deep = [], lit = [], n = Math.round(r / 10);
  for (let i = -n; i <= n; i++) { if (sd && Math.sign(i + 0.5) !== sd) continue; const th = ((i + 0.5 + 0.3 * spread(i, seed)) / n) * 1.5, x = r * Math.sin(th), c = Math.cos(th); if (Math.abs(x) > r * 0.985) continue;
    for (let y = y0 - 70 * hash(i, seed + 3), j = 0; y < y1; j++) { const L = 38 + 70 * hash(i * 31 + j, seed + 5), b = (2 + 2.6 * hash(i * 17 + j, seed + 8)) * c + 0.4, k = b * spread(i * 13 + j, seed + 9) * 1.6, a0 = clamp(y, y0, y1), a1 = clamp(y + L, y0, y1);
      const at = (u, v) => { const yy = lerp(a0, a1, u); let q = x + k * Math.sin(u * 3.1) + v; if (sd) q = sd * Math.max(sd * (inner(yy) - sd * off(yy)) + 1.4, sd * q); return T(q + sd * off(yy), yy, F(x)); };
      if (a1 - a0 > 8) { deep.push([at(0, 0), at(0.3, b), at(0.7, b * 0.8), at(1, 0), at(0.6, -b), at(0.25, -b * 0.7)]); lit.push([at(0.1, b * 0.6 + 0.9), at(0.35, b + 1), at(0.75, b + 0.7), at(0.98, 1)]); } y += L + 5 + 9 * hash(i * 7 + j, seed + 11); } }
  g.poly(deep, { fill: shade(base, -0.5) }).line(lit, { stroke: shade(base, 0.38), width: 1, alpha: 0.6 });
  return g.line([side, rim(y1), ...(sd ? [] : [far])], { stroke: look.edge, width: 1.3 });
}
/** One half of the sawn end at height y: the part behind the middle, the part in front of it, or both. */
function end(g, look, T, { sd, y = 0, dx = 0, edge = sd * dx, back = true, front = true, thin = 1 }) {
  const c = tones(look), turns = [...(back ? TURN.map((a) => -a).reverse() : []), ...(front ? TURN : [])], arc = (r, wave = 0) => turns.map((a) => { const v = Math.sin(a), q = r * (1 + wave * v * v * Math.sin(r / 15 + 2.4 * v)); return T(sd * (q * Math.cos(a) + dx), y, q * v * (v > 0 ? thin : 1)); }), disc = (r) => [T(edge, y, back ? -r : 0), ...arc(r), T(edge, y, front ? r * thin : 0)];
  g.poly(disc(W), { fill: c.rind }).poly(disc(W - BARK), { fill: c.end });
  for (const q of [0.74, 0.62, 0.5, 0.38, 0.27, 0.16]) g.poly(disc(W * q), { fill: c.warm, alpha: 0.055 });
  g.line(RINGS.map((r) => arc(r, 0.03)), { stroke: c.late, width: 1, alpha: 0.72, cap: "butt" });
  const check = range(2, (i) => { const a = [-0.62, 0.8][i] + 0.25 * spread(i, sd + 3), r = 26 + 40 * hash(i, sd + 5), l = 30 + 26 * hash(i, sd + 9); return [0, 0.5, 1].map((q) => T(sd * ((r + l * q) * Math.cos(a + 0.03 * spread(i + 3 * q, 4)) + dx), y, (r + l * q) * Math.sin(a) * (i ? thin : 1))); }).filter((_, i) => (i ? front : back));
  return g.line(check, { stroke: shade(look.wood, -0.3), width: 1.1, alpha: 0.8 }).line(arc(W), { stroke: look.edge, width: 1.3 });
}
/** The block the log stands on, with a few splinters on it once the wedge has gone in. */
export function stump(g, look, k) {
  const c = tones(look), at = [0, H], fall = k.fall;
  g.shadow([14, H + BH + 6], BW * 1.45, BW * 0.5, 0.45); bark(g, look, { r: BW, y0: H, y1: H + BH, seed: 21 });
  g.ellipse(at, BW, BW * LEAN, { fill: c.rind, stroke: look.edge, width: 1.3 }).ellipse(at, BW * 0.955, BW * 0.955 * LEAN, { fill: c.end }).ellipse(at, BW * 0.62, BW * 0.62 * LEAN, { fill: c.warm, alpha: 0.18 });
  for (const i of range(21)) { const r = BW * (0.05 + 0.0425 * (i + 0.55 * spread(i, 12))); g.ellipse([0, H + 1.5 * spread(i, 13)], r, r * LEAN, { stroke: c.late, width: 1, alpha: 0.35 + 0.45 * hash(i, 14) }); }
  g.line(range(6, (i) => { const a = 0.35 + i * 1.07, b = 96 + 60 * hash(i, 3); return [0.35, 0.7, 1].map((q, j) => { const p = polar(b * 0.86 + 74 * q, a + 0.03 * spread(i * 3 + j, 6)); return [p[0], H + p[1] * LEAN]; }); }), { stroke: shade(look.wood, -0.45), width: 1.2 });
  for (const sd of [-1, 1]) g.shadow([sd * (62 + 70 * fall) + 10, H + 4], W * (0.95 - 0.15 * fall), W * 0.95 * LEAN * 1.5, 0.55);
  if (fall > 0) { // splinters, and the wedge standing in the block
    g.shadow([5, H + 9], 26, 7, 0.75 * fall);
    for (const i of range(7)) { const a = [0.5, 1.25, 2.3, 2.85, 3.35, 5.98, 0.05][i], r = 176 + 40 * hash(i, 61), p = [r * Math.cos(a), H + r * Math.sin(a) * LEAN], t = 0.9 * spread(i, 62), l = 15 + 15 * hash(i, 63), m = 1.1 + 1.1 * hash(i, 64), at = (x, y) => [p[0] + x * Math.cos(t) - y * Math.sin(t), p[1] + (x * Math.sin(t) + y * Math.cos(t)) * 0.6 - 1.5 * Math.cos((x / l) * 3)]; g.with({ alpha: fall }, () => g.shadow([p[0] + 2, p[1] + 3], l, 3.2, 0.5).poly([at(-l, 0.3), at(-l * 0.4, -m), at(l * 0.5, -m * 0.7), at(l, 0), at(l * 0.3, m), at(-l * 0.6, m * 0.8)], { fill: shade(look.cream, 0.2), stroke: look.edge, width: 0.9 }).line([at(-l * 0.7, 0), at(l * 0.7, 0)], { stroke: c.late, width: 0.8 })); }
  }
  return g;
}
/** The flat face one half shows when the front of the log is sawn away: growth rings, long fibers, and bark at the side. */
function face(g, look, k, sd) {
  const c = tones(look), T = place(k, sd), free = k.q > 0, [x0, top, x1, low] = g.env.view, a = free ? 0 : clamp(top - 9, 0, H), b = free ? H : clamp(low + 9, 0, H); if (b <= a) return;
  const ys = grid(a, b, fineness(g)), sparse = grid(a, b, clamp((b - a) / 14, 3, 10)), near = phase(g.px, 0.24, 0.15), close = phase(g.px, 0.17, 0.1), // each finer layer comes in only when it can be seen
     seen = (q) => free || (sd * q > x0 - 30 && sd * q < x1 + 30);
  const X = (q, y) => sd * (q + k.gap(y)) + wander(sd * q, y), lane = (q, h = sparse) => h.map((y) => T(X(q, y), y)), inner = ys.map((y) => T(wall(k, sd, y) - (y > k.a ? sd * 0.7 : 0), y)), outer = ys.map((y) => T(sd * (W + k.gap(y)) + 0.7 * hop(y / 11, 3 + sd), y));
  g.poly([...inner, ...[...outer].reverse()], { fill: g.linear(T(0, H / 2), T(sd * W, H / 2), [[0, mix(look.cream, look.wood, 0.07)], [0.5, look.cream], [1, mix(look.cream, look.wood, sd > 0 ? 0.09 : 0.02)]]) });
  const rings = RINGS.map((q, i) => [q, q - (RINGS[i - 1] ?? 0)]).filter(([q]) => seen(q)), band = (f) => rings.map(([q, w]) => [...lane(q - w * f), ...lane(q).reverse()]);
  for (const f of near > 0 ? [0.94, 0.72, 0.52, 0.34, 0.17] : [0.85, 0.5, 0.2]) g.poly(band(f), { fill: c.warm, alpha: near > 0 ? 0.098 : 0.16 });
  g.line(rings.map(([q]) => lane(q)), { stroke: c.late, thick: lerp(0.75, 0.24, near), alpha: 0.85 });
  const sliver = (q, y, l, w) => { const h = grid(clamp(y, a, b), clamp(y + l, a, b), l > 60 ? 22 : 12), half = (v) => w * Math.sqrt(Math.max(0, 1 - ((2 * (v - y)) / l - 1) ** 2)) / 2; return [...h.map((v) => T(X(q - half(v), v), v)), ...h.reverse().map((v) => T(X(q + half(v), v), v))]; };
  const streaks = (n, seed, long, w) => range(n, (i) => { const q = 2 + (W - BARK - 4) * hash(i, seed), y = lerp(-0.2, 1, hash(i, seed + 1)) * H, l = long * (0.4 + hash(i, seed + 2)); return seen(q) && y < b && y + l > a ? sliver(q, y, l, w) : null; }).filter(Boolean);
  g.poly(streaks(130, 30 + sd, 130, 0.6), { fill: c.late, alpha: 0.38 * (1 - 0.5 * near) }).poly(streaks(70, 36 + sd, 90, 1.1), { fill: shade(look.cream, 0.6), alpha: 0.5 });
  if (near > 0.06) { // single fibers
    const hairs = (gap, seed, long, w) => { const out = []; for (let i = 0; i * gap < W - BARK; i++) { const q = (i + 0.8 * hash(i, seed)) * gap + 0.7, x = sd * (q + k.gap(a)); if (x < x0 - 6 || x > x1 + 6) continue; for (let y = -long * hash(i, seed + 1), j = 0; y < b; j++) { const l = long * (0.35 + hash(i * 9 + j, seed + 2)); if (y + l > a) out.push(sliver(q, y, l, w * (0.6 + 0.8 * hash(i * 7 + j, seed + 4)))); y += l + long * 0.25 * hash(i * 5 + j, seed + 3); } } return out; };
    g.poly(hairs(1.7, 44, 46, 0.24), { fill: c.late, alpha: 0.28 * near }).poly(hairs(1.5, 48, 40, 0.34), { fill: shade(look.cream, 0.7), alpha: 0.6 * near }); if (close > 0) g.poly(hairs(0.66, 40, 40, 0.12), { fill: c.late, alpha: 0.5 * close });
  }
  const rind = (y) => T(X(W - BARK, y) + 0.8 * hop(y / 8, 5 + sd) - wander(sd * (W - BARK), y) * 0.4, y);
  if (seen(W - BARK)) g.poly([...ys.map(rind), ...[...outer].reverse()], { fill: g.linear(T(sd * (W - BARK), H / 2), T(sd * W, H / 2), [[0, shade(look.wood, -0.12)], [0.3, shade(look.wood, -0.3)], [1, c.rind]]) }).line(ys.map(rind), { stroke: mix(look.cream, look.wood, 0.85), width: 1.2 }).line(outer, { stroke: look.edge, width: 1.3 });
  if (b >= H) g.line([T(0, H), T(sd * W, H)], { stroke: look.edge, width: 1.3 });
  g.line(ys.filter((y) => y <= k.a).map((y) => T(wall(k, sd, y), y)), { stroke: shade(look.wood, -0.55), width: 1.2 });
}
/** The fresh split face, which you see from above once the halves lean apart. Above y0 the front of the log is gone. */
function fresh(g, look, k, sd, y0, thin = 1) {
  if (k.q <= 0) return; const c = tones(look), T = place(k, sd), ys = grid(0, H, 4), e = (y, v) => wall(k, sd, y) + 0.9 * hop(y / 13 + v, 17) * Math.sin(v / 40), front = (y) => (y < y0 ? 0 : W * thin);
  const lit = phase(k.fall, 0, 0.35), f = ys.flatMap((y, i) => [...(i && front(ys[i - 1]) !== front(y) ? [T(e(y, 0), y, 0)] : []), T(e(y, front(y)), y, front(y))]);
  g.poly([...ys.map((y) => T(e(y, -W), y, -W)), ...f.reverse()], { fill: mix(c.dark, shade(look.cream, sd > 0 ? 0.35 : -0.03), lit), stroke: look.edge, width: 1.2 });
  const lines = (n, seed) => range(n, (i) => { const v = lerp(-W + 5, W - 5, (i + hash(i, seed)) / n), a = Math.max(v > 0 ? y0 : 0, H * (hash(i, seed + 1) * 0.7 - 0.2)), b = Math.min(H, a + H * (0.25 + 0.6 * hash(i, seed + 2))); return b - a > 8 ? grid(a, b, 9).map((y) => T(e(y, v), y, v)) : null; }).filter(Boolean);
  g.line(lines(26, 70), { stroke: c.late, width: 1, alpha: 0.75 * lit }).line(lines(9, 74), { stroke: shade(look.wood, -0.1), width: 1.2, alpha: 0.6 * lit }).line([ys.map((y) => T(e(y, 0), y, 0))], { stroke: look.wood, width: 1.6, alpha: 0.7 * lit }); // the last one is the pith, the heart of the tree
}
/** The dark inside the crack, on the plane v, from y0 down to its end. */
function crack(g, look, k, v, y0) {
  if (k.a <= y0 || k.q >= 1) return []; const [, top, , low] = g.env.view, ys = grid(Math.max(y0, k.q ? 0 : Math.min(top - 9, k.a - 1)), Math.max(y0 + 0.1, k.q ? H : Math.min(k.a, Math.max(low + 9, y0 + 1))), fineness(g)), edge = (sd) => { const T = place(k, sd); return ys.map((y) => T(wall(k, sd, y), y, v)); };
  const l = edge(-1), r = edge(1), hole = [...l, ...[...r].reverse()], { dark } = tones(look);
  g.poly(hole, { fill: dark, stroke: dark, width: 0.8, alpha: 1 - k.q }); if (k.q === 0) g.poly([...r, ...ys.map((y, i) => [r[i][0] - Math.min(0.55, k.gap(y) * 0.4), r[i][1]]).reverse()], { fill: shade(look.wood, -0.34), alpha: 0.9 });
  return hole;
}
/** Close up in the crack: fibers that still hold the halves together, and fibers that have let go. */
function fibers(g, look, k, hole) {
  const al = phase(g.px, 0.3, 0.17), [, top, , low] = g.env.view, gap = 1.7; if (al <= 0 || k.q > 0 || !hole.length) return;
  g.with({ alpha: al, clip: hole }, () => { for (let i = Math.max(0, Math.floor((top - 34) / gap)); i * gap < Math.min(k.a, low + 6); i++) {
    const y = (i + hash(i, 51)) * gap, L = 9 + 19 * hash(i, 52), mid = 2 * k.gap(y + L / 2), snap = 1.1 + 4.2 * hash(i, 53) ** 1.6, sd = hash(i, 54) < 0.5 ? -1 : 1, th = 0.2 + 0.55 * hash(i, 55) ** 1.5; if (y < k.d + 4 || y + L > k.a || mid < 0.2) continue;
    const pale = shade(look.cream, 0.1 + 0.4 * hash(i, 56)), pen = { stroke: shade(look.wood, -0.45), width: 0.9 };
    if (mid < snap) { const t = th * (1 - 0.5 * (mid / snap)), pts = range(11, (j) => [lerp(wall(k, sd, y) + sd * 0.3, wall(k, -sd, y + L) - sd * 0.3, smooth(j / 10)), y + (L * j) / 10]); g.line(pts, { stroke: pen.stroke, thick: t + 1.6 * g.px }).line(pts, { stroke: pale, thick: t }); }
    else if (mid < snap * 2.6) for (const [e, y1, dir] of [[sd, y, 1], [-sd, y + L, -1]]) { const l = L * (0.3 + 0.3 * hash(i, 57 + dir)), o = Math.min(mid * 0.32, 0.5 + 1.5 * hash(i, 59 + dir)), at = (t, w) => [wall(k, e, y1 + dir * l * t) + e * 0.25 - e * (o * t ** 1.7 + 0.25 * t) + w * th * (1 - t) * 0.6, y1 + dir * l * t]; g.poly([...range(8, (j) => at(j / 7, -1)), ...range(8, (j) => at(1 - j / 7, 1))], { fill: pale, ...pen }); }
  } });
}

// ---- Steel
/** The wedge, standing on its edge at y. */
export function steel(g, look, { y, T }) {
  const s = look.steel, top = y - LONG, lip = T + 3, b = Math.min(4, T * 0.25), pen = { stroke: look.edge, width: 1.3 }, body = [[0, y], [-T, top + 9], [-lip, top + 5], [-lip, top], [lip, top], [lip, top + 5], [T, top + 9]], near = phase(g.px, 0.42, 0.2), at = (f, u) => [f * T * u, y - (LONG - 9) * u]; // u: 0 at the edge, 1 under the head
  g.poly(body, { fill: g.linear([0, top], [0, y], [[0, shade(s, -0.12)], [0.12, shade(s, 0.12)], [0.6, s], [1, shade(s, 0.35)]]) });
  if (near > 0) for (const [seed, col, a] of [[0, shade(s, -0.35), 0.4], [30, shade(s, 0.65), 0.6]]) g.line(range(26, (i) => { const f = lerp(-0.8, 0.72, hash(i, 80 + seed)), u = 0.05 + 0.5 * hash(i, 81 + seed); return [at(f, u), at(f, u + 0.05 + 0.2 * hash(i, 82 + seed))]; }), { stroke: col, width: 0.9, alpha: a * near });
  g.poly([[0, y], [-T, top + 9], [-T + b, top + 9], [0, y - 26]], { fill: shade(s, 0.5) }).poly([[0, y], [T, top + 9], [T - b, top + 9], [0, y - 26]], { fill: shade(s, -0.42) }).line([[-T, top + 9], [T, top + 9]], { stroke: shade(s, -0.45), width: 1 }).poly(body, pen);
  return g.poly([[-lip, top], [-lip + 2, top - 17], [lip - 2, top - 17], [lip, top]], { fill: g.linear([-lip, 0], [lip, 0], [[0, shade(s, 0.5)], [0.6, shade(s, 0.2)], [1, shade(s, -0.05)]]), ...pen }).line(range(3, (i) => [[lerp(-T, T, 0.2 + 0.25 * i), top - 5 - 3 * i], [lerp(-T, T, 0.45 + 0.2 * i), top - 6 - 3 * i]]), { stroke: shade(s, -0.35), width: 1 });
}
/** The hammer, its head standing on [0, y] and its handle running off to the right. up: degrees lifted, around the hands. away: 1 takes it off the page. */
export function sledge(g, look, { y, up, away = 0 }) {
  const c = [640 + 900 * away, y - 62 - 200 * away], pen = { stroke: look.edge, width: 1.3 }, round = (col) => g.linear([-27, 0], [27, 0], [[0, shade(col, -0.15)], [0.3, shade(col, 0.32)], [0.55, col], [1, shade(col, -0.5)]]);
  g.with({ at: c, rot: rad(up) }, () => g.with({ at: [-640, 0] }, () => {
    const w = look.wood, grip = [[-35, -11], [40, -14], [300, -11], [560, -12], [690, -17], [712, -13], [712, 13], [690, 17], [560, 12], [300, 11], [40, 14], [-35, 11]];
    g.poly(grip, { fill: g.linear([0, -14], [0, 14], [[0, shade(w, 0.25)], [0.4, w], [1, shade(w, -0.4)]]), ...pen }).line(range(5, (i) => range(14, (j) => [40 + 50 * j, -8 + 4 * i + Math.sin((40 + 50 * j) / 70 + i)])), { stroke: shade(w, -0.4), width: 0.8, alpha: 0.6 });
    g.poly([[-20, -62], [20, -62], [27, -55], [27, 55], [20, 62], [-20, 62], [-27, 55], [-27, -55]], { fill: round(look.iron), ...pen });
    for (const q of [-1, 1]) g.poly([[-20, 62 * q], [20, 62 * q], [27, 55 * q], [27, 40 * q], [-27, 40 * q], [-27, 55 * q]], { fill: round(look.steel), ...pen });
    g.poly([[27, -19], [37, -16], [37, 16], [27, 19]], { fill: shade(look.iron, -0.35), ...pen });
  }));
}

/** The push on the head, as long as the wedge has traveled, and the push on each half, as long as that half has moved. All strips are equally wide, so they can be counted. lost: 1 takes away what rubbing used up, and cuts the rest into pieces as long as the pushes at the sides. */
export function pushes(g, look, k, { show = 1, lost = 0 }) {
  const w = k.width / STRIPS, y0 = -LONG - 9, y1 = y0 + k.d, far = lerp(y1, y0, smooth(show)), cut = Math.max(far, lerp(y0, y1, (1 - k.gets) * lost)), tip = Math.min(w * 0.34, k.open / 2), X = (i) => (i - STRIPS / 2) * w, saw = (y) => range(STRIPS * 2 + 1, (i) => [X(i / 2), y - (i % 2 ? 0 : tip)]);
  if (lost > 0) g.line([X(0), X(STRIPS)].map((x) => [[x, y0 - tip], [x, cut - tip]]).concat([saw(y0)]), { stroke: look.push, width: 1.6, dash: [5, 5], alpha: show * lost });
  for (const i of range(STRIPS)) push(g, look, { from: [X(i + 0.5), cut], to: [X(i + 0.5), y1], width: w });
  if (lost > 0) for (let y = y1 - k.open; y > cut + 0.5; y -= k.open) g.line(saw(y), { stroke: look.edge, width: 1.3, alpha: show * lost, join: "miter" });
  const n = (STRIPS * k.side) / k.width; for (const sd of [-1, 1]) for (let j = 0; j < n - 0.03; j++) { const h = Math.min(1, n - j) * w, y = 5 + j * w + h / 2; push(g, look, { from: [sd * (k.open + 6), y], to: [sd * (k.open * (1 + smooth(show)) + 6), y], width: h }); }
}
/** Close up the grain gets quiet where the words stand, as if the light were stronger there. */
export function calm(g, look, { left, right }) {
  const [x0, , x1] = g.env.view, at = (q) => [lerp(x0, x1, q), 0], u = (x) => (x - x0) / (x1 - x0), c = mix(look.cream, look.wood, 0.05);
  for (const [v, a, b] of [[left, Math.min(0.46, u(-14)), 0.31], [right, Math.max(0.5, u(14)), 0.63]]) if (v > 0.8) g.flood(g.linear(at(a), at(b), [[0, alpha(c, 0)], [0.5, alpha(c, 0.52)], [1, alpha(c, 0.9)]]), { alpha: phase(v, 0.8, 1) });
}
/** The log with the wedge in it. saw: 0 leaves it whole, 1 has taken its front half away, from the top down. */
export function log(g, look, k, saw, heat = 0) {
  const y0 = H * saw, whole = saw < 1, { dark } = tones(look), thin = phase(y0, H, H - 44), [L, R] = [-1, 1].map((sd) => place(k, sd)), o = k.gap(0), v = saw > 0 ? 0 : W, hot = mix(look.push, look.ground, 0.4);
  for (const sd of [-1, 1]) { fresh(g, look, k, sd, y0, thin); if (saw > 0) face(g, look, k, sd); }
  g.poly([L(-o, 0, -W), R(o, 0, -W), R(o, 0, v), L(-o, 0, v)], { fill: dark, alpha: 1 - k.q }); if (saw > 0) fibers(g, look, k, crack(g, look, k, 0, 0));
  for (const sd of [-1, 1]) end(g, look, place(k, sd), { sd, dx: o, front: saw <= 0 });
  if (whole) crack(g, look, k, W * thin, y0); // the last of the front half gets thinner until it is gone
  if (heat > 0 && saw > 0) for (const sd of [-1, 1]) g.with({ at: [sd * (o + 1), 13], rot: sd * 0.12, scale: [0.62, 1], alpha: heat * (1 - k.q) }, () => g.circle([0, 0], 44, { fill: g.radial([0, 0], 44, [[0, alpha(hot, 0.9)], [0.45, alpha(hot, 0.42)], [1, alpha(hot, 0)]]) })); // heat, where the steel rubs
  if (whole) for (const sd of [-1, 1]) { const T = place(k, sd); bark(g, look, { r: W, y0, y1: H, T, sd, off: k.gap, inner: (y) => wall(k, sd, y) - (y > k.a ? sd * 0.7 : 0), seed: 2, thin }); g.line(grid(y0, Math.max(y0 + 0.1, k.a), 3).map((y) => T(wall(k, sd, y), y, W * thin)), { stroke: look.edge, width: 1.3 }); if (saw > 0) end(g, look, T, { sd, y: y0, dx: k.gap(y0), edge: wall(k, sd, y0), back: false, thin }); }
  steel(g, look, { y: k.tip, T: k.T }); // it is never wider than the gap it made, so it can go on last
}
