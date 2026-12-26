// The sea chart for the rerouting page: islands and coasts, the cables between them, and the anchor that parts one.
import { TAU, add, clamp, dist, hash, lerp, part, polar, rad, range, smooth, spread, sub, through } from "../../engine/math.mjs";
import { add3, space, turned, unit3 } from "../../engine/solid.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { STOP, VIEW, facing, floor, heading, hose, routes, stand } from "./parts.mjs";

const flat = space({ look: { ink: "#000", edge: "#000" } }, VIEW), SANS = '"Libre Franklin", sans-serif';
export const F = (x, y) => floor(flat, [x, y]);
export const LAND = 18, R = 8.5; // how high land stands above the sea floor, and half the width of a cable
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

// ---- Land, in page units
const blob = ([x, y], a, seed, grow = 0) => range(96, (i) => { const t = (i / 96) * TAU, f = (n) => Math.sin(n * t + TAU * hash(n, seed)), r = a * (1 + 0.1 * f(2) + 0.075 * f(3) + 0.035 * f(5)) + grow + (a * 0.018 * f(11) + a * 0.012 * f(17)) / (1 + grow / 14); return [x + r * Math.cos(t), y + 0.75 * r * Math.sin(t)]; });
/** A coast: a line that wanders from one point to another, closed far behind it. off moves it out to sea. */
const shore = ({ from, to, back, seed }, off = 0) => { const d = sub(to, from), L = Math.hypot(...d), m = [-d[1] / L, d[0] / L], n = Math.round(L / 16), side = (back[0][0] - from[0]) * m[0] + (back[0][1] - from[1]) * m[1] > 0 ? -1 : 1; return range(n + 1, (i) => { const s = (i / n) * L, w = 30 * Math.sin(s * 0.0083 + seed * 2.3) + 15 * Math.sin(s * 0.021 + seed * 1.3) + (7 * Math.sin(s * 0.057 + seed) + 3 * Math.sin(s * 0.13 + seed * 5)) / (1 + off / 14); return add(add(from, d, i / n), m, side * (w + off)); }); };
const coast = (c, off) => [...shore(c, off), ...c.back.slice(2)];
const inside = (poly, [x, y]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const b = poly[i][1], q = poly[j][1]; if (b > y !== q > y && x < ((poly[j][0] - poly[i][0]) * (y - b)) / (q - b) + poly[i][0]) c = !c; } return c; };

/** A value worked out the first time somebody asks for it, and kept. */
export const later = (o, key, make) => Object.defineProperty(o, key, { configurable: true, enumerable: true, get() { const value = make(); Object.defineProperty(o, key, { value, enumerable: true }); return value; } });
/** Everything that never changes about one chart. stops: page points. isles: [stop, size, seed] or [[x, y], size, seed]. coasts: { from, to, back: a point inland, then the far corners, seed }. */
export function chart({ stops, isles, banks = [], coasts, links, bends = [], goal, home = 0 }) {
  const land = [...isles.map(([c, a, seed]) => { const p = Array.isArray(c) ? c : stops[c]; return { p, a, ring: (grow) => blob(p, a, seed, grow) }; }), ...coasts.map((c) => ({ coast: c, ring: (grow) => coast(c, grow) }))], outline = land.map((l) => l.ring(0)), edges = outline.map((o) => { const x = o.map((p) => p[0]), y = o.map((p) => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; });
  const at = stops.map((p) => { const q = F(...p); return [q[0], q[1], LAND]; }), dry = (q) => { const p = flat.p([q[0], q[1], 0]); return outline.some((o, i) => p[0] >= edges[i][0] && p[0] <= edges[i][2] && p[1] >= edges[i][1] && p[1] <= edges[i][3] && inside(o, p)); }; // most points are nowhere near most islands
  const roads = links.map(([i, j], k) => {
    const a = at[i], b = at[j], d = sub(b, a), m = [-d[1], d[0]], bow = bends[k] ?? 0.05 * spread(k, 5), on = (t) => [...add(add(a, d, t), m, bow * 4 * t * (1 - t)), 0], L = Math.hypot(...d); let n0 = 0, n1 = 240; while (n0 < 241 && dry(on(n0 / 240))) n0++; while (n1 >= 0 && dry(on(n1 / 240))) n1--; const t0 = n0 > 240 ? 0 : n0 / 240, t1 = n1 < 0 ? 1 : n1 / 240; // where it goes into the water, and where it comes out
    const ts = [...range(27, (n) => n / 26), ...range(12, (n) => n * 10 - 12).flatMap((s) => [t0 + s / L, t1 - s / L])].filter((t) => t >= 0 && t <= 1).sort((x, y) => x - y).filter((t, n, l) => !n || t - l[n - 1] > 4 / L || n === l.length - 1), pts = ts.map((t) => { const p = on(t); p[2] = LAND * (1 - smooth(part((t - t0) * L, -12, 100)) * smooth(part((t1 - t) * L, -12, 100))); return p; }), run = [0]; for (let n = 1; n < pts.length; n++) run.push(run[n - 1] + dist(pts[n - 1], pts[n]));
    return { pts, run, long: run.at(-1), i, j };
  });
  const open = routes(at, links, goal), shut = links.map((_, k) => routes(at, links, goal, [k])), next = stops.map((_, i) => links.flatMap(([a, b], k) => (a === i ? [[b, k]] : b === i ? [[a, k]] : [])));
  /** How many cables the news has to cross from the break to each stop. */
  const hops = links.map((ends, k) => { const h = stops.map(() => Infinity), q = [...ends]; q.forEach((i) => (h[i] = 0)); for (const i of q) for (const [j, n] of next[i]) if (n !== k && h[j] === Infinity) { h[j] = h[i] + 1; q.push(j); } return h; });
  /** The road a message takes if every stop sends it where its pointer shows. */
  const way = (to) => { const legs = [], seen = new Set([home]); let i = home, q = 0; while (to(i) >= 0) { const j = to(i), k = next[i].find(([b]) => b === j)[1]; legs.push({ k, back: links[k][0] !== i, q, from: i }); q += roads[k].long; if (seen.has(j)) break; seen.add(j); i = j; } return { legs, long: q }; };
  const old = way((i) => open.next[i]), ways = links.map((_, k) => range(6, (h) => way((i) => (hops[k][i] <= h ? shut[k].next[i] : open.next[i]))));
  /** Which way a cable leaves a stop, in degrees on the floor. */
  const port = (i, k) => { const { pts } = roads[k], q = roads[k].i === i ? pts : [...pts].reverse(), n = q.findIndex((p) => dist(p, q[0]) > STOP); return heading(q[0], q[n]); };
  const out = { page: stops, at, land, outline, links, roads, next, open, shut, hops, old, ways, port, goal, home, ports: stops.map((_, i) => next[i].map(([, k]) => port(i, k))), dry };
  later(out, "shelf", () => [150, 92, 44].map((g, n) => [...land.map((l) => l.ring(g)), ...(n ? [] : banks.map(([c, a, seed]) => blob(c, a, seed)))]));
  return later(out, "lines", () => [12, 25].map((g) => land.map((l) => l.ring(g))));
}
/** A point on a road at distance s, by its number of units along the floor. */
export function onRoad({ pts, run, long }, s) { s = clamp(s, 0, long); let n = 1; while (n < run.length - 1 && run[n] < s) n++; return lerp3(pts[n - 1], pts[n], clamp((s - run[n - 1]) / (run[n] - run[n - 1] || 1))); }
/** The place on a road nearest to a floor point: { s, d }. */
export function nearest({ pts, run }, p) { let best = { s: 0, d: Infinity }; for (let n = 1; n < pts.length; n++) { const a = pts[n - 1], b = pts[n], v = sub(b, a), L = v[0] * v[0] + v[1] * v[1] || 1, u = clamp(((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]) / L), d = dist(add(a, v, u), p); if (d < best.d) best = { s: lerp(run[n - 1], run[n], u), d }; } return best; }

/** The floor of the sea in steps, as on a chart, and the land that stands up from it. */
export function ground(g, w, look, C, soundings) {
  const deep = look.deep;
  C.shelf.forEach((rings, n) => { const c = mix(deep, look.ground, [0.2, 0.42, 0.66][n]); rings.forEach((r) => g.poly(r, { stroke: mix(c, look.sky, 0.3), width: 2 })); rings.forEach((r) => g.poly(r, { fill: c })); });
  g.line(C.lines.flatMap((rings) => rings.map((r) => [...r, r[0]])), { stroke: look.sky, width: 1, alpha: 0.42 });
  for (const [x, y, n] of soundings) g.type(n.toLocaleString("en-US"), [x, y], 19, { fill: look.sky, italic: true, alpha: 0.5 });
  for (const o of C.outline) w.extrude({ at: [0, 0, 0], shape: o.map((p) => F(...p).slice(0, 2)), h: LAND, smooth: true, color: look.ground, side: mix(look.ground, look.sky, 0.25), layer: -3 });
}
/** Depths in meters for a chart: deeper the further from land. */
export const depths = (C, [x0, y0, x1, y1], avoid, seed) => { const out = [], far = (p) => Math.min(...C.outline.map((o) => Math.min(...o.map((q) => dist(q, p))))); for (let n = 0; n < 400 && out.length < 26; n++) { const p = [lerp(x0, x1, hash(n, seed)), lerp(y0, y1, hash(n, seed + 1))], near = (list, r) => list.some((q) => dist(q, p) < r); if (near(out, 170) || near(avoid, 150)) continue; const d = far(p); if (d < 58 || C.dry(F(...p)) || C.roads.some((r) => nearest(r, F(...p)).d < 44)) continue; out.push([...p, Math.round((d < 100 ? 90 + d * 5 : 1400 + 3400 * smooth((d - 100) / 170) + 500 * spread(n, seed)) / 10) * 10]); } return out; };

// ---- The anchor. In its own axes x runs along the arms, y up the shank and z out of the page.
const C0 = [0, 92], arm = (f, r) => [r * Math.sin(rad(f)), C0[1] - r * Math.cos(rad(f))], WIDE = 62, thickAt = (f) => lerp(25, 11, (Math.abs(f) / WIDE) ** 1.2), outer = (f) => 92 + 8 * Math.exp(-((f / 8) ** 2));
const BODY = (() => { const a = range(41, (i) => -WIDE + (i / 40) * 2 * WIDE), rim = a.map((f) => arm(f, outer(f))), inn = a.map((f) => arm(f, 92 - thickAt(f))).filter((p) => Math.abs(p[0]) > 9.5), tip = (s) => arm(s * (WIDE + 11), 90), eye = range(25, (i) => polar(12, rad(-54 + (i / 24) * 288), [0, 178])); return [...rim, tip(1), ...inn.filter((p) => p[0] > 0).reverse(), [9, 27], [6.8, 168], ...eye, [-6.8, 168], [-9, 27], ...inn.filter((p) => p[0] < 0).reverse(), tip(-1)]; })();
const PALM = [[-29, -9], [-25, -22], [-8, -23], [12, -15], [33, 0], [12, 15], [-8, 23], [-25, 22], [-29, 9]], EYE = range(20, (i) => polar(5.5, (i / 20) * TAU, [0, 178]));
/** Where the anchor's parts are. at: the floor point under it, up: how far it hangs above that, on the page. */
export const pose = (w, { at, up = 0, turn = 38, lean = 0, k = 1 }) => { const T = facing(w, [["y", turn], ["z", -lean]]), base = stand(w, at, up), dir = turned([0, 1, 0], facing(w, [["z", -lean]])); const on = (p) => add3(turned(p.map((v) => v * k), T), base); return { T, base, on, dir, k, crook: on([Math.max(20, 66 * Math.sin(rad(lean + 8))), 92 - 66 * Math.cos(rad(lean + 8)) + R * 0.8, 0]) }; };
export function anchor(w, look, P, { layer = 2, top = -900, color = shade(mix(look.sky, look.paper, 0.55), -0.05) }) {
  const { T, on, k, base, dir } = P, D = w.depth(on([0, 60, 0])), dark = shade(color, -0.2), inward = (f, s) => turned(turned([0, 0, 1], [["x", s > 0 ? -90 : 90], ["z", s > 0 ? f : 180 - f]]), T), o = { layer, color, gloss: 0.35, width: 1.1 };
  // each fluke is a flat shield across the end of an arm, facing the shank
  for (const s of [-1, 1]) { const f = 47, p = arm(s * f, 92 - thickAt(f)), n = inward(f, s), near = w.faces(n); w.extrude({ ...o, at: on([...p, 0]), turn: [["x", s > 0 ? -90 : 90], ["z", s > 0 ? f : 180 - f], ...T], shape: PALM.map((q) => q.map((v) => v * k)), h: 5 * k, smooth: true, depth: D + (near ? -9 : 9) }); }
  w.extrude({ ...o, at: on([0, 0, -8]), turn: T, shape: BODY.map((p) => p.map((v) => v * k)), holes: [EYE.map((p) => p.map((v) => v * k))], h: 16 * k, smooth: true, depth: D });
  // the stock, a bar at right angles to the arms, with a ball at each end
  for (const s of [-1, 1]) { const front = turned([0, 0, s], T), near = w.faces(front), z0 = s > 0 ? 8 : -70; w.cylinder({ ...o, at: on([0, 146, z0]), turn: T, r: 5.6 * k, h: 62 * k, n: 28, depth: D + (near ? -5 : 5) }).sphere({ at: on([0, 146, s * 74]), r: 10 * k, color, layer, depth: D + (near ? -6 : 6), gloss: 0.4 }); }
  // the ring, then the chain, link by link, up out of the page
  const link3 = (c, W, H, plane, r) => { const x = (W - 2 * r) / 2, y = (H - 2 * r) / 2 - x, pts = [...range(5, (i) => polar(x, Math.PI * (i / 4), [0, y])), ...range(5, (i) => polar(x, Math.PI * (1 + i / 4), [0, -y]))]; w.tube({ points: pts.map(([a, b]) => on(plane ? [a, c + b, 0] : [0, c + b, a])), closed: true, r: r * k, color, layer, width: 1.1 }); };
  link3(191, 36, 36, false, 4);
  for (let n = 0, c = 218; n < 60; n++, c += 33) { if (w.p(on([0, c - 40, 0]))[1] < top) break; link3(c, 25, 42, n % 2 === 0, 4.4); w.tube({ points: n % 2 === 0 ? [on([-9, c, 0]), on([9, c, 0])] : [on([0, c, -9]), on([0, c, 9])], r: 3 * k, color: dark, layer, width: 0.9 }); }
}

// ---- A cable that is caught, lifted and parted
/** The cable's own shape once the anchor has it at distance s0. crook: the point it hangs from. lift: 1 held, 0 back on the floor. Gives point(s) in the space. */
export function caught(road, s0, crook, lift) {
  const c = onRoad(road, s0), v = crook.map((x, i) => (x - c[i]) * lift), reach = clamp(3.4 * Math.hypot(...v), 60, 330), near = Math.min(reach, s0 - 40), far = Math.min(reach, road.long - s0 - 40);
  return (s) => { const x = s - s0, a = x < 0 ? near : far, u = Math.sqrt((x / Math.max(20, a)) ** 2 + 0.0012) - 0.034, k = u < 1 ? (1 - u) ** 2 : 0; return add3(onRoad(road, s), v, k); };
}
const lay = (w, look, pts, o) => { w.line(pts.map((p) => { const z = p[2] - R, base = z > LAND + 0.5 ? 0 : z; return [p[0] + 7 + (z - base) * 0.35, p[1] - 7 - (z - base) * 0.3, base]; }), { stroke: look.shadow, thick: R * 2.2, alpha: 0.34, layer: -1, cap: "butt" }); hose(w, look, { points: pts, r: R, ...o }); };
const lifted = (p) => [p[0], p[1], p[2] + R];
/** One whole cable lying on the floor. */
export const wire = (w, look, road, color, from = STOP + 13, to = STOP + 13) => lay(w, look, [from, ...road.run.filter((s) => s > from + 4 && s < road.long - to - 4), road.long - to].map((s) => lifted(onRoad(road, s))), { color });
/** How far each end of a parted cable springs back. */
export const gapOf = (road) => Math.min(78, (road.long - 2 * STOP - 26) * 0.2);
/** The same cable in the anchor's crook: the far half passes behind the anchor and the near half in front. snap: 0 whole to 1 parted. */
export function pulled(w, look, road, s0, shape, { snap = 0, color, end = STOP + 13, light = 0, flip = false }) {
  const gap = 1 + gapOf(road) * snap, ease = [0, 4, 9, 16, 25, 36, 50, 66, 84, 104, 126, 150, 176, 204, 234, 266, 300, 336];
  for (const sd of [-1, 1]) {
    const e = s0 + sd * (snap ? gap : -1.5), stopAt = sd < 0 ? end : road.long - end, far = ease.at(-1) + 8, list = [...ease, ...road.run.map((s) => (s - e) * sd).filter((x) => x > far).sort((a, b) => a - b)].map((x) => e + sd * x).filter((s) => (sd < 0 ? s > stopAt + 5 : s < stopAt - 5)), pts = [...list, stopAt].reverse().map((s) => lifted(shape(s))), over = (sd > 0) !== flip; if (pts.length < 4) continue;
    if (snap < 0.01) { lay(w, look, pts, { color, layer: over ? 3 : 1.5 }); continue; }
    torn(w, look, pts, { c: smooth(snap * 1.4), color, light: sd < 0 !== flip ? light : 0, layer: over ? 3 : 1.5, seed: sd });
  }
}
/** The end of a parted cable: the sleeve curls, and steel, copper and glass spring out of it. light: how much of the message is spilling. */
function torn(w, look, pts, { c, color, light, layer, seed }) {
  const r = R, tip = pts.at(-1), d = unit3(add3(tip, pts.at(-3), -1)), m = unit3([-d[1], d[0], 0].map((v) => v * seed)), go = (p, f, x, z) => [0, 1, 2].map((i) => p[i] + (d[i] * f + m[i] * x + (i === 2 ? z : 0)) * r);
  const curl = through([pts.at(-2), tip, go(tip, 1.5, 0.3 * c, 0.6 * c), go(tip, 2.8, 1.1 * c, 1.9 * c)], 7).slice(8), body = [...pts, ...curl], e = body.at(-1), out = unit3(add3(e, body.at(-3), -1)), s1 = unit3([-out[1], out[0], 0]), s2 = [out[1] * s1[2] - out[2] * s1[1], out[2] * s1[0] - out[0] * s1[2], out[0] * s1[1] - out[1] * s1[0]], from = (a, q, f) => [0, 1, 2].map((i) => e[i] + out[i] * f * r + (Math.cos(a) * s1[i] + Math.sin(a) * s2[i]) * q * r);
  lay(w, look, body, { color, layer });
  const hair = (a, q0, q1, L, th, col, lay) => w.tube({ points: through([from(a, q0, -0.2), from(a, lerp(q0, q1, 0.3), L * 0.45), from(a, q1, L)], 5), r: r * th, color: col, layer: lay, width: 0.8 }), steel = mix(look.sky, look.paper, 0.5);
  for (let i = 0; i < 11; i++) hair((i / 11) * TAU, 0.66, (1.2 + 0.9 * hash(i, 3 + seed)) * c, (1.5 + 0.9 * hash(i, 8 + seed)) * c, 0.13, steel, layer + 0.1);
  for (let i = 0; i < 5; i++) hair((i / 5) * TAU + 0.4, 0.22, (0.5 + 0.5 * hash(i, 5)) * c, (2.5 + 0.8 * hash(i, 9)) * c, 0.15, look.brass, layer + 0.12);
  if (light > 0.01) { const p = w.p(from(0, 0, 1.6)); w.paint(e, () => w.g.glow(p, r * 9, look.coral, 0.75 * light).glow(p, r * 3.4, look.flash, 0.8 * light), { layer: layer + 0.2 }); }
}

/** A paper tag that travels along a cable, its point to the right (dir 1) or to the left (-1). at: the floor point under it. lift: how far it has been taken up off the page. */
export function slip(w, look, { at, text, k = 1, dir = 1, lift = 0, color = look.paper, layer = 4 }) {
  if (k < 0.05) return; const T = facing(w), W = 24 + text.length * 9.4, H = 17, c = stand(w, at, 42 * k + lift), corner = (y, d) => range(6, (i) => polar(6, rad(d + 18 * i), [6 - W / 2, y])), tag = [...corner(6 - H, 180), [W / 2 - 1, -H], [W / 2 + 15, 0], [W / 2 - 1, H], ...corner(H - 6, 90)].map(([x, y]) => [x * k, y * k]);
  w.shadow([at[0] + 3, at[1] - 3, at[2] ?? 0], W * 0.5 * k, 15 * k, 0.55 * clamp(1 - lift / 260)); w.extrude({ at: c, turn: T, shape: dir > 0 ? tag : tag.map(([x, y]) => [-x, y]).reverse(), h: 5 * k, smooth: true, color, gloss: 0.2, layer });
  w.decal(add3(c, w.eye, 5 * k), turned([1, 0, 0], T), turned([0, -1, 0], T), (g) => g.with({ scale: k }, () => g.type(text, [3 * dir, 6], 18, { fill: look.edge, font: SANS, weight: 650, base: "alphabetic" })), { nudge: -0.4, layer });
}
