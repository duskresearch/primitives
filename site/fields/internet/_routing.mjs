// The web of stops for the routing page: where they stand, how many steps each one is from any other, and the small things that stand among them.
import { TAU, add, clamp, dist, hash, lerp, polar, rad, range, smooth, spread, sub, unit } from "../../engine/math.mjs";
import { add3, space, turned } from "../../engine/solid.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { STOP, VIEW, cable, facing, floor, heading, port, stand, stop } from "./parts.mjs";

const flat = space({ look: { ink: "#000", edge: "#000" } }, VIEW), SANS = '"Libre Franklin", sans-serif';
export const F = (x, y) => floor(flat, [x, y]);
const slab = (W, H, r, n = 6) => { const x = W / 2, y = H / 2; return [[x - r, y - r, 0], [r - x, y - r, 90], [r - x, r - y, 180], [x - r, r - y, 270]].flatMap(([a, b, d]) => range(n + 1, (i) => polar(r, rad(d + (90 * i) / n), [a, b]))); };

// ---- The web. Stops stand about as far apart as they can, each joined to most of its neighbors.
const DX = 300, TALLER = 1.3; // the floor is seen at a slant, so steps up the page look shorter
const crosses = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
const between = (a, b, c) => { const x = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(c[1] - a[1], c[0] - a[0])); return Math.min(x, TAU - x); };
/** web({ area: [x0, y0, x1, y1], gate, home, other, fan, goal, keep, seed }): everything in page units. Stop 0 is yours and stop 2 is somebody else's, each with one cable to the gate, stop 1. fan: the stops around the gate, measured from it. goal: one more stop with a fixed place. keep(p): where the web may stand. */
export function web({ area: [x0, y0, x1, y1], gate, home, other, fan, goal, keep, seed }) {
  const from = (d) => add(gate, d), page = [from(home), gate, from(other), ...fan.map(from), goal], fixed = page.length, far = (p, q) => Math.hypot(p[0] - q[0], (p[1] - q[1]) * TALLER);
  for (let n = 0; n < 900; n++) { const p = [lerp(x0, x1, hash(n, seed)), lerp(y0, y1, hash(n, seed + 1))]; if (keep(p) && page.every((q) => far(p, q) > 222)) page.push(p); }
  for (let turn = 0; turn < 24; turn++) for (let i = fixed; i < page.length; i++) { let d = [0, 0]; for (const q of page) if (q !== page[i]) { const L = far(q, page[i]); if (L < DX) d = add(d, unit(sub(page[i], q)), (DX - L) * 0.16); } const p = add(page[i], d); if (keep(p)) page[i] = p; }
  // the shortest cables first, and none that crosses another or leaves too close beside one
  const links = [[0, 1], [1, 2], ...fan.map((_, i) => [1, 3 + i])], size = links.length, all = [];
  for (let a = 3; a < page.length; a++) for (let b = a + 1; b < page.length; b++) { const d = sub(page[a], page[b]), L = Math.hypot(d[0], d[1] * TALLER); if (L < DX * 1.42) all.push([L, a, b]); }
  for (const [, a, b] of all.sort((p, q) => p[0] - q[0])) if (links.every(([c, d]) => !crosses(page[a], page[b], page[c], page[d]) && [[a, b], [b, a]].every(([x, y]) => (x !== c || between(page[x], page[y], page[d]) > 0.5) && (x !== d || between(page[x], page[y], page[c]) > 0.5)))) links.push([a, b]);
  // take some away, but never so many that a stop is left with two
  const count = page.map((_, i) => links.filter((l) => l.includes(i)).length), left = links.filter(([a, b], k) => { if (k < size || hash(k, seed + 7) > 0.34 || count[a] < 4 || count[b] < 4) return true; count[a]--; count[b]--; return false; });
  const at = page.map((p) => F(...p)), roads = left.map(([a, b], k) => cable(at[a], at[b], 0.05 * spread(k, seed + 3), 12)), next = page.map(() => []);
  left.forEach(([a, b], k) => { next[a].push([b, k]); next[b].push([a, k]); });
  const go = (a, b) => { const [, k] = next[a].find(([j]) => j === b); return left[k][0] === a ? roads[k] : [...roads[k]].reverse(); };
  return { page, at, links: left, roads, next, go, ports: page.map((_, a) => next[a].map(([b]) => port(go(a, b)))), known: new Map() };
}
/** What every stop knows once the news has gone round: how many steps it is from the stop `goal`, and which neighbor is the next step. Fewest steps first, and between equals the one nearer to the goal. */
export function steps(W, goal) {
  if (W.known.has(goal)) return W.known.get(goal);
  const far = W.page.map(() => Infinity), order = [goal]; far[goal] = 0;
  for (const a of order) for (const [b] of W.next[a]) if (far[b] === Infinity) { far[b] = far[a] + 1; order.push(b); }
  const to = W.page.map((_, a) => { if (a === goal) return -1; let best = -1, d = Infinity; for (const [b] of W.next[a]) if (far[b] === far[a] - 1) { const v = dist(W.page[a], W.page[b]) + dist(W.page[b], W.page[goal]); if (v < d) { d = v; best = b; } } return best; });
  const out = { far, to, turn: to.map((b, a) => (b < 0 ? 0 : port(W.go(a, b)))) }; W.known.set(goal, out); return out;
}
/** The stops on the way from a. */
export const trip = (W, goal, a = 0) => { const { to } = steps(W, goal), out = [a]; while (to[out.at(-1)] >= 0) out.push(to[out.at(-1)]); return out; };

/** Many cables at once, lit like link() in parts.mjs. They lie under everything that stands on the floor. */
export function roads(w, look, list, { r = 7, color = look.sky, alpha, layer = -0.5, trim = STOP + 13, shadow = true } = {}) {
  const lines = list.map((pts) => cut(pts, trim)).filter((p) => p.length > 1); if (!lines.length) return;
  if (shadow) w.line(lines.map((l) => l.map((p) => add3(p, [7, -7, 0]))), { stroke: look.shadow, thick: r * 2.2, alpha: 0.3, layer: -0.9, cap: "butt" });
  w.paint([0, 0, 0], () => {
    const g = w.g, Q = lines.map((l) => l.map((p) => w.p([p[0], p[1], r]))), dark = shade(color, -0.26), lite = shade(color, 0.3), K = Math.round(clamp((r / g.px) * 0.5, 4, 12));
    const N = Q.map((q) => q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = dist(a, b) || 1, m = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], lean = -0.5 * m[0] - 0.86 * m[1]; return [m[0] * lean, m[1] * lean]; }));
    g.line(Q, { stroke: look.edge, thick: 2 * r + 2 * g.px, cap: "butt", alpha });
    for (let k = 0; k < K; k++) { const u = k / (K - 1), off = 0.46 * u * r; g.line(Q.map((q, n) => q.map((p, i) => add(p, N[n][i], off))), { stroke: mix(dark, lite, u), thick: 2 * r * (1 - 0.86 * u ** 0.8), cap: "butt", alpha }); }
  }, { layer });
}
const cut = (pts, trim) => { const [a, b] = Array.isArray(trim) ? trim : [trim, trim], one = (q, c) => { if (!c) return q; const i = q.findIndex((p) => dist(p, q[0]) > c); if (i < 1) return []; const d0 = dist(q[i - 1], q[0]), d1 = dist(q[i], q[0]), t = (c - d0) / (d1 - d0 || 1); return [[...add(q[i - 1], sub(q[i], q[i - 1]), t), 0], ...q.slice(i)]; }; const q = one(pts.map((p) => [p[0], p[1], 0]), a); return q.length > 1 ? one([...q].reverse(), b).reverse() : []; };

/** The same stop as in parts.mjs, with fewer facets when it is small on the page, and with a dial that can show a number. num: 0 a whole pointer, 1 the number in the middle and the pointer drawn back to the rim. show: 0 to 1, how much of the pointer has come out. */
export function dial(w, look, { at, ports, turn, num = 0, show = 1, text = "", say = 1, lit = 0, mast }) {
  const D = w.depth(at), up = (z) => [at[0], at[1], z], far = w.g.px > 0.8, n = far ? 36 : 72, R = STOP;
  if (!far) stop(w, look, { at, ports, lit, mast });
  else {
    w.shadow([at[0] + 9, at[1] - 9, 0], R * 1.5, R * 1.5, 0.55);
    for (const a of ports) w.cylinder({ at: add3(up(11), [Math.cos(rad(a)), Math.sin(rad(a)), 0], R - 3), axis: "x", turn: [["z", a]], r: 11, h: 17, color: look.brass, n: 12, gloss: 0.4 });
    w.cylinder({ at: up(0), r: R, h: 26, color: look.navy, n, gloss: 0.2, depth: D }).cylinder({ at: up(26), r: R - 2, h: 4, color: look.brass, n, gloss: 0.4, depth: D - 1 }).cylinder({ at: up(28), r: R - 9, h: 4, color: mix(look.paper, look.flash, lit * 0.8), n, depth: D - 2 });
    w.decal(up(32), [1, 0, 0], [0, -1, 0], (g) => g.line(range(24, (i) => [polar(i % 2 ? 46.5 : 43, (i / 24) * TAU), polar(50, (i / 24) * TAU)]), { stroke: look.navy, width: 0.8, alpha: 0.7 }), { nudge: D - 3 - w.depth(up(32)) });
    if (mast) for (const a of [55, 125]) { const q = add3(up(30), [Math.cos(rad(a)), Math.sin(rad(a)), 0], R - 5); w.cylinder({ at: q, r: 3.4, h: 104, color: look.navy, n: 10, depth: D - 2.5 }).sphere({ at: add3(q, [0, 0, 106]), r: 7, color: look.brass, depth: D - 2.6 }); }
  }
  if (num > 0.01 && say > 0.01) w.decal(up(32), [1, 0, 0], [0, -1, 0], (g) => g.with({ alpha: say * num }, () => g.type(text, [0, 21 * lerp(0.6, 1, num * say)], 66 * lerp(0.6, 1, num * say), { fill: look.edge, base: "alphabetic", weight: 600 })), { nudge: D - 3.4 - w.depth(up(32)) });
  if (show < 0.02 || turn == null) return;
  const m = smooth(num), k = lerp(0.3, 1, show), x = [lerp(-26, 34, m), lerp(16, 33, m), lerp(42, 57, m), lerp(-32, 33, m)].map((v) => v * lerp(1, k, 1 - m)), h = lerp(4.5, 3, m), wide = lerp(13, 14, m) * k;
  w.extrude({ at: up(33), turn: [["z", turn]], shape: [[x[0], -h], [x[1], -h], [x[1], -wide], [x[2], 0], [x[1], wide], [x[1], h], [x[0], h], [x[3], 0]], h: 5, color: look.brass, gloss: 0.5, depth: D - 4 });
  if (m < 0.97) w.cylinder({ at: up(38), r: 8 * k * (1 - m), h: 5, color: look.navy, n: far ? 16 : 32, depth: D - 5 });
}
/** A paper sign on a pin, as at a crossroads. at: the floor point it stands on. It drops in from above the page: k is how far it has come. */
export function sign(w, look, { at: spot, text, k: come = 1, color = look.paper, high = 66, wide = 128 }) {
  if (come < 0.03) return; const fall = clamp(come) ** 2, k = 1, at = stand(w, spot, 1100 * (1 - fall)), T = facing(w), c = stand(w, at, high * k), D = w.depth(spot), H = 38;
  w.shadow([spot[0] + 4, spot[1] - 4, 0], 26, 20, 0.6 * clamp(4 * fall - 3)).tube({ points: [at, stand(w, at, high * k * 0.8)], r: 2.6 * k, color: look.brass });
  w.extrude({ at: c, turn: T, shape: slab(wide * k, H * k, 6 * k), h: 6 * k, smooth: true, color, gloss: 0.2, depth: D - 1 });
  const o = add3(c, w.eye, 6 * k); w.decal(o, turned([1, 0, 0], T), turned([0, -1, 0], T), (g) => g.with({ scale: k }, () => g.poly(slab(wide - 9, H - 9, 4), { stroke: shade(color, -0.26), thick: 1.1 }).type(text, [0, 6.6], 18.5, { fill: look.edge, font: SANS, weight: 650, base: "alphabetic" })), { nudge: D - 1.4 - w.depth(o) });
}
/** A phone small enough to stand among the stops. at: the floor point under it. */
export function pocket(w, look, { at, k = 0.44, color = look.mint, lift = 0, layer, screen }) {
  const W = 240 * k, H = 480 * k, T = facing(w, [["x", -4]]), c = stand(w, at, H / 2 + lift), D = w.depth(at), o = add3(c, w.eye, 20 * k);
  w.shadow([at[0] + 10, at[1] - 4, 0], W * (0.8 + lift * 0.004), W * 0.5, 0.75 - lift * 0.006);
  w.extrude({ at: c, turn: T, shape: slab(W, H, 34 * k, 10), h: 20 * k, smooth: true, color, gloss: 0.1, depth: D, layer, width: 1.1 });
  w.decal(o, turned([1, 0, 0], T), turned([0, -1, 0], T), (g) => g.with({ scale: k }, () => { g.poly(slab(232, 472, 30, 10), { stroke: shade(color, 0.35), thick: 2 }).poly(slab(212, 452, 22, 10), { fill: look.paper, stroke: look.edge, width: 1 }).poly(slab(56, 13, 6).map((p) => add(p, [0, -209])), { fill: look.edge }); if (screen) screen(g); }), { nudge: D - 0.4 - w.depth(o), layer });
}
export { heading };
