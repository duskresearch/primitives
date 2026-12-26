// The Moon of the lunar phases page: real craters and dark plains, each with the shadow the Sun would throw at that spot.
// And the dial it rolls around on: an enamel disc with the days of a month and the names of the phases engraved around it.
import { TAU, add, clamp, hash, lerp, polar, rad, range, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, unit3 } from "../../engine/solid.mjs";
import { dir } from "./parts.mjs";

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// two directions along the ground at a spot: east and north
const ground = (v) => { const e = unit3([-v[1], v[0], 1e-6]); return [e, cross(v, e)]; };
const walk = (v, [e, n], a, d) => unit3(add3(add3(v.map((x) => x * Math.cos(d)), e, Math.sin(d) * Math.cos(a)), n, Math.sin(d) * Math.sin(a)));

// ---- The dark plains: latitude, longitude, half height, half width, in degrees. Their shores wander the way old lava flows do.
const SEAS = [[33, -17, 17, 18], [28, 17, 10, 11], [9, 31, 11, 13.5], [17, 59, 6.5, 8.5], [-6, 51, 12.5, 8], [-15, 35, 5.5, 5.5], [22, -55, 21, 13], [1, -46, 17, 16], [-20, -16, 9, 12], [-24, -39, 6.5, 6.5], [-9, -25, 6.5, 8], [58, -32, 3.6, 7], [58, -17, 3, 8], [57, -2, 3.6, 8], [55, 13, 3.4, 8], [53, 27, 3, 7], [18, 23, 4, 5], [-5, 27, 5.5, 3.6], [3, 43, 5, 5.5], [27, -38, 9, 10], [51, -56, 6, 8], [-13, -34, 6, 8], [-26, -29, 4, 5], [13, 4, 4, 5], [8, -30, 7, 9], [2, 0, 3, 4.5], [57, 81, 4, 4], [13, 86, 4, 5], [1, 87, 6, 5], [-39, 92, 9, 9], [27, 148, 4.5, 4.5], [-19, -93, 5, 5], [-34, 164, 4, 5], [-20, 129, 2.6, 2.6], [44, -31, 4, 5]];
const shore = ([la, lo, h, wd], seed, k = 1, n = 96) => { const v = dir(la, lo), b = ground(v); return range(n, (i) => { const a = (i / n) * TAU, r = k * (1 + range(9, (j) => ((0.2 / (j + 2) ** 0.8) * spread(seed * 31 + j, 5)) * Math.sin((j + 2) * a + TAU * hash(seed * 31 + j, 6))).reduce((p, q) => p + q, 0)); return walk(v, b, Math.atan2(h * Math.sin(a), wd * Math.cos(a)), rad(r * Math.hypot(h * Math.sin(a), wd * Math.cos(a)))); }); };
const PLAINS = SEAS.map((s, i) => shore(s, i + 1)), DEEPS = SEAS.filter((s) => s[2] > 5).map((s, i) => shore([s[0] + spread(i, 91) * 2, s[1] + spread(i, 92) * 3, s[2], s[3]], i + 40, 0.6, 60));
const HILLS = range(150, (i) => { const la = (Math.asin(spread(i, 95)) * 180) / Math.PI, s = 2 + 6 * hash(i, 96) ** 2; return { v: dir(la, spread(i, 97) * 180), a: rad(s), light: i % 2 }; });

// ---- Craters: latitude, longitude, width in kilometers, and 1 for a dark floor. One degree on the Moon is 30.3 kilometers.
const NAMED = "10 -20 96,-43 -11 86,8 -38 30,24 -47 40,52 -9 101 1,-59 -14 231,-50 -6 156,-9 -2 154,-13 -3 111,-18 -2 97,15 -11 59,30 -4 81 1,34 1 55,31 2 39,40 5 57,50 17 88,44 16 70,-5 -69 173 1,-18 -40 110,-44 -55 206,-50 -22 146,-21 -22 61,-30 -14 101,-33 -5 227,-33 1 132,-41 6 126,-42 14 115,-6 5 138,-11 4 114,62 -42 165,-11 26 110,-13 24 98,-18 23 100,-9 61 127,-16 62 147,-25 60 177,-36 61 125,28 55 126,35 57 86,32 30 95,47 44 87 1,47 39 69,54 56 123 1,21 46 64,16 47 28,25 36 40,6 46 56,-10 45 62,-9 41 74,-15 46 76,-12 44 41,-21 44 64,-22 33 124,-30 32 88,-45 40 190,-32 54 75,-29 56 83,-37 47 70,-40 43 88,-43 42 78,-8 35 49,-8 33 42,15 24 43,39 48 56,41 46 40,39 60 125,7 63 56,5 61 53,-15 50 24,-17 49 47,-19 48 37,-25 47 44,-31 40 50,-30 48 71,46 21 40,-28 23 90,-20 129 185 1,3 -129 536,-36 -152 537,-4 -157 437,-20 149 265,6 141 313,56 104 162,26 93 164,43 101 184,9 84 137,-27 81 207,15 110 130,5 120 77,27 98 92 1,-11 105 224,-19 123 183,-31 112 272,-34 -133 178,59 -146 345,-45 176 180,-26 105 150,36 135 120,-8 134 110,18 128 95,-2 113 105,12 151 90,40 120 140,-42 140 150,-55 125 120,24 160 100,-12 160 90,50 150 110"
  .split(",").map((s) => s.split(" ").map(Number)).map(([la, lo, km, dark = 0]) => ({ v: dir(la, lo), a: rad(km / 60.6), dark, peak: km > 55 && km < 190 && !dark }));
const dry = (v) => !SEAS.some(([la, lo, h, wd]) => Math.acos(clamp(dot3(v, dir(la, lo)), -1, 1)) < rad((h + wd) / 2.1));
const small = (n, seed, at, size) => range(n, (i) => ({ v: at(i), a: rad(size(hash(i, seed))) })).filter((p, i) => dry(p.v) || i % 5 === 0);
const PITS = [...NAMED, ...small(900, 73, (i) => dir((Math.asin(spread(i, 71)) * 180) / Math.PI, spread(i, 72) * 180), (h) => 0.32 + 1.9 * h ** 5), ...small(210, 78, (i) => dir((Math.asin(spread(i, 79)) * 180) / Math.PI, 180 + spread(i, 80) * 84), (h) => 0.6 + 2 * h ** 3), ...small(90, 81, (i) => dir(-30 - 48 * hash(i, 82), spread(i, 83) * 62), (h) => 0.5 + 1.5 * h ** 3), ...small(760, 76, (i) => dir(-28 + spread(i, 74) * 38, 48 + spread(i, 75) * 26), (h) => 0.06 + 0.42 * h ** 4)].sort((p, q) => q.a - p.a);

// ---- Bright streaks thrown out by the youngest craters: latitude, longitude, how many, how far in degrees
const RAYS = [[-43, -11, 17, 52], [10, -20, 26, 17], [8, -38, 16, 11], [24, -47, 12, 9], [16, 47, 9, 9], [-32, 54, 12, 14], [-9, 61, 12, 9], [36, 103, 16, 28], [5, 120, 12, 12], [-20, -64, 12, 13]].flatMap(([la, lo, n, far], k) => { const v = dir(la, lo), b = ground(v); return range(n, (i) => { const a = ((i + 0.7 * spread(i, 300 + k)) / n) * TAU, L = rad(far) * (0.35 + 0.65 * hash(i, 320 + k)), wd = 0.03 + 0.03 * hash(i, 340 + k); return [walk(v, b, a - wd * 2, L * 0.07), walk(v, b, a - wd, L * 0.4), walk(v, b, a, L), walk(v, b, a + wd, L * 0.4), walk(v, b, a + wd * 2, L * 0.07)]; }); });

// How far across a crater its shadow reaches, at the height y
const shadeOf = (arc, to, y) => { let best = 0; arc.forEach((p, i) => { if (Math.abs(p[1] - y) < Math.abs(arc[best][1] - y)) best = i; }); return to[best]; };
// How rough the ground is, as a small number for every direction. It bends the edge of night.
const BUMPS = [[13, 0.3], [21, 0.26], [34, 0.2], [55, 0.16], [89, 0.12], [144, 0.09], [233, 0.07], [377, 0.05]].map(([f, k], i) => ({ q: unit3([spread(i, 7), spread(i, 8), spread(i, 9)]).map((v) => v * f), at: hash(i, 10) * TAU, k }));
const rough = (m, n, step) => { let s = 0; for (let i = 0; i < n; i++) { const b = BUMPS[i]; s += b.k * Math.sin(dot3(b.q, m) + b.at + step * (2.1 + i)); } return s; };

/** How the ball is seen. own turns a direction fixed to the Moon into [right, up, toward you]. back does the reverse. */
function seen(w, at, r, turn, sun) {
  const o = w.p([0, 0, 0]), q = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => { const p = w.p(v); return [p[0] - o[0], o[1] - p[1]]; }), rows = [q.map((v) => v[0]), q.map((v) => v[1]), w.eye], c = w.p(at), k = Math.cos(rad(turn)), s = Math.sin(rad(turn));
  const M = rows.map(([a, b, e]) => [a * k + b * s, b * k - a * s, e]);
  return { c, r, L: unit3(rows.map((v) => dot3(v, sun))), own: (v) => [dot3(M[0], v), dot3(M[1], v), dot3(M[2], v)], back: (v) => [0, 1, 2].map((i) => M[0][i] * v[0] + M[1][i] * v[1] + M[2][i] * v[2]), page: (v) => [c[0] + v[0] * r, c[1] - v[1] * r] };
}
// An outline on the ball. What lies behind the edge is folded onto the edge.
const lay = (b, pts) => { let any = false; const out = pts.map((p) => { const v = b.own(p); if (v[2] >= 0) { any = true; return b.page(v); } const h = Math.hypot(v[0], v[1]) || 1; return b.page([v[0] / h, v[1] / h]); }); return any ? out : null; };
// Everywhere the Sun stands lower than h (the sine of its height), with bumps of the size `amp` in the edge.
function lower(b, h, amp, n, fine, step) {
  let [lx, ly, lz] = b.L, d = Math.hypot(lx, ly); if (d < 2e-3) { lx = 2e-3; ly = 0; d = 2e-3; }
  const q = Math.sqrt(1 - h * h), k = (-h * lz) / (q * d), disc = range(90, (i) => polar(1, (i / 90) * TAU));
  const spot = (f, s) => { const u = Math.sqrt(1 - s * s), c = (u * Math.cos(f)) / d, v = (u * Math.sin(f) * lz) / d; return [s * lx - c * ly - v * lx, s * ly + c * lx - v * ly, s * lz + u * Math.sin(f) * d]; };
  const at = (f) => { const v = spot(f, h); return amp ? spot(f, clamp(h + amp * rough(b.back(v), fine, step), -0.99, 0.99)) : v; };
  if (k >= 1) return lz < h ? [disc] : null;
  if (k <= -1) { const inner = range(n, (i) => at((i / n) * TAU)); return lz < 0 ? [inner] : [disc, inner]; }
  const f = Math.asin(k), edge = range(n + 1, (i) => { const v = at(lerp(f, Math.PI - f, i / n)); if (v[2] >= 0) return v; const m = Math.hypot(v[0], v[1]); return [v[0] / m, v[1] / m]; }), e = edge.at(-1), a0 = Math.atan2(e[1], e[0]), back = Math.atan2(-ly, -lx), a1 = Math.atan2(edge[0][1], edge[0][0]);
  const turn = (x) => x - TAU * Math.round(x / TAU), d0 = turn(a0 - back), d1 = turn(a1 - back), from = d0 < 0 ? d0 + TAU : d0, to = d1 > 0 ? d1 - TAU : d1, wide = Math.abs(d0) > Math.PI / 2 && Math.abs(d1) > Math.PI / 2;
  return [[...edge, ...range(41, (i) => polar(1, back + lerp(wide ? from : d0, wide ? to : d1, i / 40)))]];
}

/** The Moon. o: { at, r, sun (the direction of the light), turn (which way its near side faces, in degrees), dark 0-1 (how black its night is), nudge } */
export function relief(w, look, o) {
  const { g } = w, { at = [0, 0, 0], r, sun = [1, 0, 0], turn = 0, dark = 0.93, nudge = 0 } = o;
  return w.paint(at, () => {
    const b = seen(w, at, r, turn, sun), q = r / g.px, { c, L } = b, side = Math.hypot(L[0], L[1]), hi = mix(look.cream, look.moon, 0.42), lo = mix(shade(look.moon, -0.3), look.soft, 0.34), black = mix(look.edge, look.ground, 0.62), u = [L[0], -L[1]], big = clamp((q - 40) / 80);
    // light spilling around the bright edge
    const rings = q > 60 ? 14 : 6; for (let i = 0; i < rings; i++) { const h = 0.075 / rings, f = (1 - i / rings) ** 2; g.circle(c, r * (1 + h * (i + 0.5)), { thick: r * h * 1.03, blend: "screen", stroke: side > 0.05 ? g.linear(add(c, u, -r), add(c, u, r), [[0.5, alpha(look.cream, 0)], [1, alpha(look.cream, 0.32 * f)]]) : alpha(look.cream, 0.14 * f) }); }
    g.circle(c, r, { fill: g.radial(c, r, [[0, hi], [0.8, shade(hi, 0.05)], [1, shade(hi, 0.18)]]) });
    if (q > 24) for (const h of HILLS) { const v = b.own(h.v); if (v[2] > 0.08) g.ellipse(b.page(v), h.a * r * v[2], h.a * r, { fill: h.light ? shade(hi, 0.4) : shade(look.moon, -0.25), alpha: 0.1 }, Math.atan2(-v[1], v[0])); }
    const flat = (list, o) => { const all = list.map((p) => lay(b, p)).filter(Boolean); if (all.length) g.poly(all, o); };
    flat(q > 90 ? PLAINS : PLAINS.map((p) => p.filter((_, i) => i % 3 === 0)), { fill: lo, alpha: 0.86 });
    if (q > 34) { flat(DEEPS, { fill: shade(lo, -0.3), alpha: 0.24 }); flat(RAYS.filter((p) => b.own(p[1])[2] > 0.06 && b.own(p[2])[2] > 0.02), { fill: shade(look.cream, 0.5), alpha: 0.3 }); }
    const near = [], least = lerp(1.5, 1.1, big);
    for (const p of PITS) {
      const s = p.a * q; if (s < least) break;
      const v = b.own(p.v), k = dot3(v, L); if (v[2] < (s > 12 ? 0.12 : 0.04) || k < -0.075) continue;
      let t = add3(L, v, -k); const m = Math.hypot(...t); t = m < 1e-3 ? ground(v)[0] : t.map((x) => x / m);
      // a small crater inside the shadow of a bigger one can't be seen
      if (near.some((o) => { if (o.s < 9 || o.p === p) return false; const d = add3(v, o.v, -1), x = dot3(d, o.t) / o.p.a, y = dot3(d, o.n) / o.p.a, h = p.a / o.p.a; return Math.abs(y) < 1 && x < Math.sqrt(1 - y * y) + h && x > Math.max(Math.sqrt(1 - y * y) - o.reach, -Math.sqrt(1 - y * y)) - h; })) continue;
      near.push({ p, s, v, k, t, n: cross(v, t), reach: ((p.a > 0.05 ? 0.2 : p.a > 0.02 ? 0.3 : 0.4) * Math.sqrt(1 - k * k)) / Math.max(k, 0.02) });
      const rot = Math.atan2(-v[1], v[0]), z = v[2], e = b.page(v); if (k > 0) { g.ellipse(e, p.a * r * z * 1.16, p.a * r * 1.16, { fill: shade(look.cream, 0.45), alpha: 0.24 * clamp(k * 3) }, rot).ellipse(e, p.a * r * z, p.a * r, { fill: p.dark ? shade(lo, -0.22) : shade(look.moon, -0.12), alpha: p.dark ? 0.85 : 0.5 }, rot); }
    }
    // night comes over the ground in steps, and every step follows the bumps
    const fine = q > 500 ? 8 : q > 200 ? 7 : q > 70 ? 5 : 3, n = Math.round(clamp(q * 0.55, 30, 420)); let was = 0;
    for (const [step, [deg, amp, D]] of [[19, 4, 0.06], [13.5, 3.4, 0.13], [9.5, 2.9, 0.22], [6.6, 2.4, 0.33], [4.4, 2, 0.46], [2.6, 1.6, 0.62], [1.1, 1.3, 0.8], [-0.3, 1, 1]].entries()) { const d = dark * D * (deg > 0 ? clamp(side * 1.5) : 1), s = lower(b, Math.sin(rad(deg)), rad(amp) * 1.6, n, fine, step); if (s) g.poly(s.map((l) => l.map(b.page)), { fill: black, alpha: (d - was) / (1 - was), rule: "evenodd" }); was = d; }
    // every crater holds the shadow of its own rim. Out in the dark, only the tops of the rims still catch the light
    const pit = { fill: mix(look.edge, look.ground, 0.4) }, lit = shade(look.cream, 0.55);
    for (const { p, s, v, k, t, n: m, reach } of near) {
      const deep = p.a > 0.05 ? 0.2 : p.a > 0.02 ? 0.3 : 0.4, N = s > 26 ? 41 : s > 12 ? 21 : s > 7 ? 11 : s > 3 ? 7 : 5, flatter = Math.sqrt(1 - k * k), out = (x, y, z = 0) => { const h = 1 + p.a * z; return [c[0] + r * (v[0] * h + p.a * (x * t[0] + y * m[0])), c[1] - r * (v[1] * h + p.a * (x * t[1] + y * m[1]))]; };
      // the rim is a little uneven on the big ones
      const arc = range(N, (i) => { const f = (i / (N - 1) - 0.5) * Math.PI, j = s > 26 ? 1 + 0.024 * Math.sin(f * 5 + p.a * 900) + 0.012 * Math.sin(f * 11 + p.a * 500) : 1; return [Math.cos(f) * j, Math.sin(f) * j]; }), shadeTo = arc.map(([x]) => Math.max(x - reach, -x)), low = clamp(1 - k * 1.2);
      const band = (f0, f1, o, sunk = () => 0) => g.poly([...arc.map(([x, y], i) => out(f0(x, i), y)), ...arc.map(([x, y], i) => out(f1(x, i), y, sunk(x, i))).reverse()], o), floor = (x, i) => (-deep * (x - shadeTo[i])) / reach;
      if (k <= 0) { band((x) => -x * 0.86, (x) => -x * 1.14, { fill: lit, alpha: clamp(1.25 * (1 + k / 0.075)) }); continue; }
      if (k < 0.3) band((x) => -x * 1.1, (x) => -x * (1.1 + Math.min(1.4, (0.05 * flatter) / k)), { ...pit, alpha: 0.5 * low });
      band((x) => x, (x, i) => shadeTo[i], { ...pit, alpha: 0.94 * clamp(0.35 + low * 1.1) }, floor);
      band((x) => -x * (1 + 0.12 * low), (x, i) => Math.max(-x * (1 - 0.12 * low), Math.min(-x * 0.64, shadeTo[i])), { fill: lit, alpha: 0.3 + 0.7 * low });
      band((x) => x * 1.02, (x) => x * 1.17, { fill: lit, alpha: 0.6 * low });
      // the walls of a big crater have slumped into steps, and many have a small mountain in the middle
      if (s > 40) g.line([0.9, 0.8, 0.72].map((h) => arc.slice(2, -2).map(([x, y], i) => out(Math.min(-x * h, shadeTo[i + 2]), y * (0.5 + h / 2)))), { stroke: shade(look.moon, -0.5), width: 1, alpha: 0.45 * low });
      if (p.peak && s > 14 && k < 0.85 && v[2] > 0.35) for (const [x, y, z] of [[0, 0.03, 0.15], [-0.07, -0.16, 0.1]]) if (x < shadeOf(arc, shadeTo, y) + z * 0.3) { const hill = (f0, f1) => range(9, (i) => { const f = lerp(f0, f1, i / 8), j = 1 + 0.09 * Math.sin(f * 3 + p.a * 700); return out(x + z * j * 0.9 * Math.cos(f), y + z * j * 1.15 * Math.sin(f)); }), cast = Math.min(0.42, (z * 0.7 * flatter) / k); g.poly([out(x, y + z * 1.1), out(x - cast * 0.7, y + z * 0.7), out(x - cast, y + z * 0.25), out(x - cast, y - z * 0.2), out(x - cast * 0.7, y - z * 0.65), out(x, y - z * 1.1)], { ...pit, alpha: 0.9 }).poly(hill(0, TAU), pit).poly([...hill(-Math.PI / 2, Math.PI / 2), out(x - z * 0.05, y + z * 0.4), out(x + z * 0.12, y - z * 0.3)], { fill: lit }); }
    }
    g.circle(c, r, { stroke: look.edge, width: q > 30 ? 1.2 : 0.9 });
  }, { nudge });
}

// ---- The dial
export const OUT = 252, TRACK = [113, 187], SYNODIC = 29.53;
const NAMES = ["new Moon", "crescent", "half Moon", "gibbous", "full Moon", "gibbous", "half Moon", "crescent"];
/** Letters set around a circle, each one turned to follow it. mid is a page angle. They always read from left to right, or from the bottom up. */
function around(g, text, r, mid, size, o) {
  const flip = Math.sin(mid) > 0.3, all = [...text].map((ch, i) => g.measure(text.slice(0, i + 1), size) - g.measure(ch, size) / 2), wide = g.measure(text, size);
  [...text].forEach((ch, i) => { const a = mid + ((flip ? -1 : 1) * (all[i] - wide / 2) * (o.loose ?? 1)) / r; g.type(ch, polar(r, a), size, { ...o, fill: o.ink(a), rot: a + (flip ? -1 : 1) * (Math.PI / 2) }); });
}
/** The dial. z: the height of its top. yaw: how far the view is turned. dusk 0-1 turns the enamel into the evening sky. feet: what stands on it, as [distance, angle, radius]. */
export function dial(w, look, { z, yaw, dusk = 0, feet = [] }) {
  const { g } = w, { brass } = look, flat = Math.max(w.eye[2], 0.01), c = w.p([0, 0, z]), low = w.p([0, 0, z - 15]), T = OUT, sea = mix(look.ground, look.sea, 0.44), gold = mix(brass, look.light, 0.45), turn = (A) => -rad(A + yaw), on = (R, A) => polar(R, turn(A)), sunward = on(1, 0);
  const metal = g.linear([c[0] - T, c[1] - T * flat * 0.7], [c[0] + T, c[1] + T * flat * 0.7], [[0, shade(brass, 0.05)], [0.14, shade(brass, 0.55)], [0.34, brass], [0.6, shade(brass, -0.3)], [0.84, shade(brass, 0.08)], [1, shade(brass, -0.5)]]);
  if (flat < 0.998) g.poly([...range(73, (i) => add(low, [-T * Math.cos((Math.PI * i) / 72), T * flat * Math.sin((Math.PI * i) / 72)])), [c[0] + T, c[1]], [c[0] - T, c[1]]], { fill: metal, stroke: look.edge, width: 1.6 });
  g.with({ at: c, scale: [1, flat] }, () => {
    const R = T - 11, run = (stops) => g.linear(polar(R, turn(0)), polar(R, turn(180)), stops);
    g.circle([0, 0], T, { fill: metal, stroke: look.edge, width: 1.5 }).circle([0, 0], T - 5.5, { stroke: shade(brass, 0.6), width: 1, alpha: 0.7 });
    // sunlight washes over the enamel from the Sun's side
    g.circle([0, 0], R, { fill: run([[0, mix(sea, look.sun, 0.34)], [0.24, mix(sea, look.sun, 0.12)], [0.55, shade(sea, -0.1)], [1, shade(sea, -0.42)]]), stroke: look.edge, width: 1.4 });
    if (dusk > 0) g.with({ alpha: dusk }, () => g.circle([0, 0], R, { fill: g.radial(polar(R, turn(0)), R * 1.9, [[0, mix(look.light, look.sun, 0.35)], [0.12, look.sun], [0.27, mix(look.sun, look.rust, 0.55)], [0.44, mix(look.rust, look.ground, 0.55)], [0.66, mix(look.ground, look.sea, 0.2)], [1, shade(look.ground, -0.2)]]) }));
    // gold lines let into the enamel, all in the direction of the light
    const lines = range(23, (i) => (i - 11) * 9).map((y) => { const x = Math.sqrt(TRACK[0] ** 2 - y * y), n = polar(1, turn(90)); return [add(polar(x, turn(0)), n, y), add(polar(-x, turn(0)), n, y)]; });
    g.line(lines, { stroke: run([[0.2, alpha(gold, 0.85)], [0.75, alpha(gold, 0.12)]]), width: 1, cap: "butt", alpha: 1 - 0.75 * dusk });
    // the track the Moon rolls in, sunk into the dial
    const [r0, r1] = TRACK, m = (r0 + r1) / 2, dip = (a) => alpha(look.shadow, a * (1 - 0.7 * dusk));
    g.circle([0, 0], m, { thick: r1 - r0, stroke: g.radial([0, 0], r1, [[r0 / r1, dip(0.75)], [(r0 + 7) / r1, dip(0.4)], [m / r1, dip(0.22)], [(r1 - 9) / r1, dip(0.42)], [1, dip(0.8)]]) });
    for (const [q, k] of [[r0, 2.4], [r1, 2.4], [r1 + 25, 1.2], [R - 3, 1.2]]) g.circle([0, 0], q, { stroke: gold, width: k, alpha: 0.85 });
    // a tick and a number for every day, and the names of the phases
    const a = (d) => (d / SYNODIC) * 360, days = range(30), ink = (f) => mix(look.cream, look.edge, dusk * clamp((Math.cos(f - turn(0)) - 0.79) / 0.01)); // dark ink on the bright part of the sky, never a gray in between
    g.line(range(119, (i) => i / 4).map((d) => [on(r1 + 2, a(d)), on(r1 + (d % 1 ? 4.5 : 8), a(d))]), { stroke: gold, width: 1, alpha: 0.75, cap: "butt" });
    for (const d of days) { const q = turn(a(d)), flip = Math.sin(q) > 0.3; g.type(String(d), polar(r1 + 16.5, q), 13, { fill: ink(q), alpha: 0.9, rot: q + (flip ? -1 : 1) * (Math.PI / 2) }); }
    NAMES.forEach((name, i) => around(g, name, r1 + 39.5, turn(i * 45), 19, { ink, loose: 1.04 }));
    around(g, "not to scale", 98, turn(270), 11, { ink, alpha: 0.7 * (1 - dusk), loose: 1.05 });
    for (const [q, A, size] of feet) g.shadow(add(on(q, A), sunward, -size * 0.34), size * 1.15, size * 1.05, 0.62 * (1 - dusk));
  });
  return on;
}

/** Stars coming out on the side of the sky away from the sunset. */
export function evening(g, look, k, t) {
  for (let i = 0; i < 70; i++) { const a = Math.PI + hash(i, 201) * 2.5, q = i % 3 ? 24 + 86 * hash(i, 202) ** 0.7 : lerp(...TRACK, 0.08 + 0.84 * hash(i, 202)), p = polar(q, a); if ([90, 135, 180].some((m) => Math.hypot(p[0] - 150 * Math.cos(rad(m)), p[1] + 150 * Math.sin(rad(m))) < 36)) continue; const on = clamp((60 - p[0]) / 160) * k; if (on > 0.02) g.circle(p, 0.45 + 0.75 * hash(i, 203) ** 3, { fill: look.cream, alpha: on * (0.6 + 0.4 * Math.sin(t * (0.8 + hash(i, 204)) + i)) }); }
}
/** What stands along the edge of Earth, a circle of radius `big` with its top at the page point [0, 0]: trees and a house with a light on. k: 0-1, how tall. */
export function country(g, look, big, k) {
  const dark = mix(look.land, look.edge, 0.86), leafy = mix(look.land, look.edge, 0.66), glow = mix(look.sun, look.light, 0.4), put = (at, draw) => { const a = at / 260; g.with({ at: [big * Math.sin(a), big * (1 - Math.cos(a))], rot: a, scale: k }, draw); };
  // a crown is a bumpy round shape. The evening Sun, far to the right, lights its right side
  const crown = (cy, rx, ry, seed, n) => { const at = (f, k = 1) => { const j = k * (1 + 0.07 * Math.abs(Math.sin(f * n + seed)) + 0.04 * Math.sin(f * 3 + seed * 2)); return [rx * j * Math.cos(f), cy + ry * j * Math.sin(f)]; }; g.poly(range(60, (i) => at((i / 60) * TAU)), { fill: dark, stroke: look.edge, width: 0.9 }).poly([...range(25, (i) => at(lerp(-1.35, 1.1, i / 24), 0.96)), ...range(25, (i) => { const p = at(lerp(1.1, -1.35, i / 24), 0.9); return [p[0] - rx * 0.5, p[1] + ry * 0.06]; })], { fill: leafy }).line(range(25, (i) => at(lerp(-1.25, 0.95, i / 24), 0.95)), { stroke: glow, width: 1.3, alpha: 0.9 }); };
  const oak = (h, wd, seed) => { g.poly([[-1.1, 1], [-0.7, -h * 0.5], [0.7, -h * 0.5], [1.1, 1]], { fill: look.edge }); crown(-h * 0.62, wd, h * 0.38, seed, 4); }, poplar = (h, wd, seed) => { g.poly([[-0.7, 1], [-0.6, -h * 0.2], [0.6, -h * 0.2], [0.7, 1]], { fill: look.edge }); crown(-h * 0.55, wd, h * 0.45, seed, 7); };
  for (const [at, h, wd, tall] of [[-126, 17, 7.5], [-73, 15, 6.4], [-64, 10, 4.6], [84, 19, 8], [97, 13, 5.6], [196, 26, 3, 1], [204, 31, 3.3, 1], [212, 24, 3, 1], [231, 16, 7]]) put(at, () => (tall ? poplar : oak)(h, wd, at));
  put(-100, () => { g.poly([[-11, 1], [-11, -12], [0, -21], [11, -12], [11, 1]], { fill: mix(look.ground, look.edge, 0.35), stroke: look.edge, width: 0.9 }).poly([[-13.5, -10.4], [0, -22.4], [13.5, -10.4], [11.8, -8.9], [0, -19.4], [-11.8, -8.9]], { fill: shade(look.brass, -0.55), stroke: look.edge, width: 0.8 }).rect(5, -23, 3, 7, { fill: shade(look.brass, -0.5), stroke: look.edge, width: 0.7 }); g.line([[1, -21.4], [13, -10.6]], { stroke: glow, thick: 0.8, alpha: 0.8 }); g.glow([-3.6, -7], 15, look.light, 0.5).rect(-6.2, -9.6, 5.2, 5.2, { fill: look.light, stroke: look.edge, width: 0.8 }).line([[[-3.6, -9.6], [-3.6, -4.4]], [[-6.2, -7], [-1, -7]]], { stroke: look.edge, width: 0.7 }).rect(3, -8, 4, 9, { fill: look.edge }); });
}
