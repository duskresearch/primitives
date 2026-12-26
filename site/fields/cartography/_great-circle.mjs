// For the Great circle page: pieces of the Earth between two flat cuts, seen from any side, with real coasts on the skin.
import { TAU, clamp, deg, hash, lerp, mod, range, rad } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { LAND, drawEarth, earth, place } from "./parts.mjs";

export const R = 200;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const sum = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), unit = (a) => a.map((v) => v / (Math.hypot(...a) || 1)), times = (a, k) => a.map((v) => v * k);
export const slerp = (a, b, t) => { const w = Math.acos(clamp(dot(a, b), -1, 1)), s = Math.sin(w); return s < 1e-6 ? a : a.map((v, i) => (v * Math.sin((1 - t) * w) + b[i] * Math.sin(t * w)) / s); };

/** A way of looking at the globe: e points at you, up is up on the page. */
export function aim(e, up) {
  const [lon, lat] = place(e), l = rad(lon), f = rad(lat), right = cross(up, e);
  return { e, up, right, lon, lat, roll: -deg(Math.atan2(dot(up, [Math.cos(l), 0, -Math.sin(l)]), dot(up, [-Math.sin(f) * Math.sin(l), Math.cos(f), -Math.sin(f) * Math.cos(l)]))), on: (v) => [R * dot(v, right), -R * dot(v, up)] };
}
/** Looking along W, the middle of a route, and tipped by `tip` degrees toward N, the way the cut faces. At -90 you look into the cut from the other side, with the route on top. */
export const view = (N, W, tip) => { const c = Math.cos(rad(tip)), s = Math.sin(rad(tip)); return aim(sum(times(W, c), N, s), sum(times(N, c), W, -s)); };

const hull = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); }; return [...half(p), ...half([...p].reverse())]; };
const loop = (V, N, d, r = Math.sqrt(Math.max(0, 1 - d * d)), n = 96) => { const q = cross(V.right, N); return range(n, (i) => { const t = (i / n) * TAU; return sum(sum(times(N, d), V.right, r * Math.cos(t)), q, r * Math.sin(t)); }); };

/** The outline on the page of the piece between the cuts d0 and d1, in globe radii from the middle along N. */
export const outline = (V, N, d0, d1) => hull([...loop(V, N, d0), ...loop(V, N, d1), ...range(180, (i) => sum(times(V.right, Math.cos((i / 180) * TAU)), V.up, Math.sin((i / 180) * TAU))).filter((v) => { const d = dot(v, N); return d > d0 && d < d1; })].map(V.on));
/** That piece itself. The cut that faces you is painted last. o: { lines: for drawEarth, dim: 0-1 (shade from something above) } */
export function piece(g, look, V, N, d0, d1, o = {}) {
  const body = outline(V, N, d0, d1), faces = dot(V.e, N), d = faces >= 0 ? d1 : d0;
  g.with({ clip: body }, () => drawEarth(g, look, earth({ r: R, lon: V.lon, lat: V.lat, roll: V.roll }), { lines: o.lines, shadow: 0 })).poly(body, { stroke: look.edge, width: 1.8 });
  if (Math.abs(faces) > 0.004 && Math.abs(d) < 0.995) cutFace(g, look, V, N, d, o.dim ?? 0);
  return body;
}

const inRing = (r, [x, y]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const landAt = ([l, f]) => { for (const [name, rings] of Object.entries(LAND)) if (name !== "lakes") for (const r of rings) if ([0, 360, -360].some((o) => inRing(r, [l + o, f]))) return name; return null; };
const tint = (look, name) => ({ northAmerica: mix(look.straw, look.meadow, 0.5), arcticIslands: mix(look.straw, look.meadow, 0.5), asia: look.meadow, northIslands: look.meadow, southAmerica: mix(look.meadow, look.pine, 0.42), southIslands: mix(look.meadow, look.pine, 0.42), africa: look.straw, australia: mix(look.straw, look.wood, 0.36) })[name] ?? shade(look.paper, 0.2);
const known = new Map();
/** Where the cut runs through land: [name, first step, last step] around a loop of 240 steps, starting from the direction `from`. */
function shores(N, d, from) {
  const key = [...N, d, ...from].map((v) => v.toFixed(3)).join(); if (known.has(key)) return known.get(key);
  const q = cross(from, N), r = Math.sqrt(1 - d * d), names = range(240, (i) => { const t = (i / 240) * TAU; return landAt(place(sum(sum(times(N, d), from, r * Math.cos(t)), q, r * Math.sin(t)))); }), out = []; let run = null;
  names.forEach((n, i) => { if (n && run?.[0] === n) run[2] = i + 1; else if (n) out.push((run = [n, i, i + 1])); else run = null; }); if (known.size > 40) known.clear(); known.set(key, out); return out;
}
/** The flat face of a cut: a painted skin, rock, the core within 3,480 km of the middle and its solid heart within 1,220 km, all to scale. */
function cutFace(g, look, V, N, d, dim) {
  const at = (deep, n) => (deep > Math.abs(d) + 1e-3 ? loop(V, N, d, Math.sqrt(deep * deep - d * d), n).map(V.on) : null), skin = at(1), rock = at(0.955), core = at(0.546), heart = at(0.191), mid = V.on(times(N, d)), r = R * Math.sqrt(1 - d * d), clay = mix(look.paper, look.wood, 0.2), sun = [mid[0] - r * 0.45, mid[1] - r * 0.5];
  g.poly(skin, { fill: look.sea });
  const q = cross(V.right, N), ring = (deep, i0, i1) => range(i1 - i0 + 1, (i) => { const t = ((i0 + i) / 240) * TAU, k = Math.sqrt(Math.max(0, deep * deep - d * d)); return V.on(sum(sum(times(N, d), V.right, k * Math.cos(t)), q, k * Math.sin(t))); });
  for (const [name, i0, i1] of shores(N, d, V.right)) g.poly([...ring(1, i0, i1), ...ring(0.955, i0, i1).reverse()], { fill: tint(look, name), stroke: look.edge, width: 0.8 });
  g.poly(skin, { stroke: look.edge, width: 1.4 });
  if (rock) g.poly(rock, { fill: g.radial(mid, r * 1.05, [[0, shade(clay, 0.5)], [0.6, shade(clay, 0.16)], [1, shade(clay, -0.12)]], sun), stroke: look.edge, width: 1 });
  const upper = at(0.896); if (upper) g.poly([rock, [...upper].reverse()], { fill: mix(look.wood, look.paper, 0.35), alpha: 0.24 }).poly(upper, { stroke: shade(look.wood, -0.1), width: 0.9, alpha: 0.5 }); // the upper mantle, down to 660 km
  const grain = [[], []]; for (let i = 0; i < 11; i++) { const deep = 0.585 + i * 0.0335 + (i > 8 ? 0.012 : 0); if (deep < Math.abs(d) + 0.02) continue; const k = Math.sqrt(deep * deep - d * d); for (let t = hash(i, 1), j = 0; t < TAU; j++) { const w = 0.03 + 0.13 * hash(i, j, 2); grain[hash(i, j, 3) > 0.72 ? 1 : 0].push(range(5, (n) => { const a = t + (w * n) / 4; return V.on(sum(sum(times(N, d), V.right, k * Math.cos(a)), q, k * Math.sin(a))); })); t += w + 0.05 + 0.3 * hash(i, j, 4); } }
  g.line(grain[0], { stroke: shade(clay, -0.42), width: 1.1, alpha: 0.42 }).line(grain[1], { stroke: shade(clay, 0.75), width: 1.6, alpha: 0.7 }); // strokes along the layers
  if (core) g.poly(core, { fill: g.radial(mid, R * 0.55, [[0, shade(look.straw, 0.45)], [0.7, look.straw], [1, mix(look.straw, look.brass, 0.5)]], [mid[0] - R * 0.2, mid[1] - R * 0.2]), stroke: look.edge, width: 1.1 });
  if (heart) g.poly(heart, { fill: g.radial(mid, R * 0.2, [[0, shade(look.brass, 0.55)], [0.75, look.brass], [1, shade(look.brass, -0.2)]], [mid[0] - R * 0.07, mid[1] - R * 0.07]), stroke: look.edge, width: 1.1 });
  if (dim > 0.01) g.with({ clip: skin }, () => g.shadow([14, -4], R * 1.02, Math.max(1, R * Math.abs(dot(N, V.e)) * 0.96), 0.5 * dim));
}
/** A straight tunnel between two points of a cut, dug from both ends until it meets in the middle. */
export function tunnel(g, look, a, b, k) {
  if (k <= 0.01) return; const h = 5.2, c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.abs(a[0] - b[0]) / 2, dug = L * clamp(k), dark = shade(look.wood, -0.62);
  for (const sd of k >= 1 ? [0] : [-1, 1]) {
    const x0 = sd <= 0 ? c[0] - L : c[0] + L - dug, w = sd ? dug : 2 * L;
    g.rect(x0, c[1] - h, w, 2 * h, { fill: g.linear([0, c[1] - h], [0, c[1] + h], [[0, dark], [0.6, shade(look.wood, -0.4)], [1, shade(look.wood, -0.1)]]), stroke: look.edge, width: 1.5 });
    const ties = range(Math.floor(w / 5), (i) => x0 + 3 + i * 5); g.line(ties.map((x) => [[x, c[1] + h * 0.86], [x + 2.4, c[1] + h * 0.86]]), { stroke: shade(look.wood, 0.3), thick: 1.3, cap: "butt" }).line([[x0 + 1, c[1] + h * 0.55], [x0 + w - 1, c[1] + h * 0.55]], { stroke: shade(look.slate, 0.55), thick: 0.9, cap: "butt" });
    for (const x of range(Math.floor(w / 20), (i) => x0 + 10 + i * 20)) g.circle([x, c[1] - h * 0.5], 4.4, { fill: g.radial([x, c[1] - h * 0.5], 4.4, [[0, alpha(look.straw, 0.55)], [1, alpha(look.straw, 0)]]) }).circle([x, c[1] - h * 0.62], 0.9, { fill: shade(look.straw, 0.6) });
  }
}
