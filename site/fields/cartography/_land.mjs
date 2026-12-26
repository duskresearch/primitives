// The country around the main hill: other hills, a coast, a river, villages and roads. Same units as parts.mjs (400 to the km, y down the page).
// Map scale prints it on a sheet, triangulation builds it out of slabs.
import { P, TAU, add, clamp, dist, gauss, hash, lerp, noise2, perp, range, smooth, sub, through, unit } from "../../engine/math.mjs";
import { contour, trace } from "./parts.mjs";

const K = 400;
// Middle of each hill in km, height in meters, half-widths in km, turn in radians.
export const HILLS = [
  [3.7, -1.7, 430, 0.95, 0.7, 0.4], [-3.1, -0.9, 480, 0.8, 1.05, 0.3], [1.5, -3.5, 610, 1.25, 0.85, -0.3], [7.0, 0.3, 380, 0.8, 1.05, 0.2], [-2.0, -5.1, 540, 1.2, 0.9, 0.5], [6.0, -4.7, 650, 1.35, 1.05, -0.4],
  [-6.2, -3.2, 620, 1.25, 1.4, 0.2], [-5.3, 1.7, 350, 0.75, 0.6, 0.1], [10.4, -2.6, 540, 1.1, 1.3, 0.3], [4.2, 1.95, 300, 0.62, 0.48, -0.2], [2.6, -8.2, 680, 1.8, 1.2, 0.1],
];
const ISLES = [[9300, 4300, 380], [10900, 5200, 230], [17600, 4900, 520], [2600, 5600, 420], [-4300, 4200, 260], [6400, 8300, 300]];
const fbm = (x, y, s) => 0.7 * noise2(x, y, s) + 0.3 * noise2(x * 2.2, y * 2.2, s + 1);
/** South of this line is sea. */
const shoreAt = (x, y) => { const base = 1230 + 520 * Math.sin(x / 2300 + 2.35) + 260 * Math.sin(x / 910 + 0.4) + 0.02 * Math.abs(x - 1500); return Math.abs(y - base) > 1700 ? base : base + 640 * fbm(x / 1700, y / 1700, 41) + 60 * noise2(x / 230, y / 230, 43); };
/** Height of the country, in drawing units (2.5 m each), without the main hill. Below zero is sea. */
export function country([x, y]) {
  const d = shoreAt(x, y) - y;
  if (d < 0) { let h = Math.max(-40, d * 0.05); for (const [cx, cy, r] of ISLES) h = Math.max(h, 90 * (1 - Math.hypot((x - cx) / (r * 1.7), (y - cy) / r) + 0.5 * noise2(x / 330, y / 330, 61))); return h; }
  const X = x + 230 * fbm(x / 640, y / 640, 3), Y = y + 230 * fbm(x / 640, y / 640, 7);
  let h = 26 * (1 - Math.exp(-d / 700));
  for (const [cx, cy, m, rx, ry, t] of HILLS) { const dx = X - cx * K, dy = Y - cy * K; if (Math.abs(dx) > 3.4 * rx * K || Math.abs(dy) > 3.4 * ry * K) continue; const c = Math.cos(t), s = Math.sin(t), q = Math.hypot((dx * c + dy * s) / (rx * K), (-dx * s + dy * c) / (ry * K)); h += (m / 2.5) * Math.exp(-(q ** 1.5)) * clamp(d / 500); }
  // farther off, whole ranges
  const far = smooth((Math.max(Math.abs(x - 900) / 4600, Math.abs(y + 1100) / 2700) - 0.8) / 0.5);
  if (far > 0) { const r = 0.8 * noise2(X / 4300 + 0.3, Y / 2700, 51) + 0.36 * noise2(X / 1500, Y / 1100, 53) + 0.13 * noise2(x / 560, y / 560, 55); h += far * 250 * smooth((r + 0.12) / 0.95) * clamp((d - 200) / 1500); }
  const near = Math.hypot((x + 20) / 640, (y - 40) / 600); // the main hill and its foot stay level
  return near < 1.35 ? lerp(Math.min(h, 14), h, smooth((near - 0.85) / 0.5)) : h;
}
/** A grid of heights, ready for trace(). */
export const grid = (x0, y0, x1, y1, step) => { const nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((y1 - y0) / step) + 1, v = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = i && j && i < nx - 1 && j < ny - 1 ? country([x0 + i * step, y0 + j * step]) : -1e4; return { v, step, x0, y0, nx, ny }; };
/** Everything above a height (in slabs of 50 m), the main hill included. */
export const above = (G, k, fine = false) => { const memo = (G.memo ??= new Map()), key = k + (fine ? "s" : ""); if (!memo.has(key)) { const own = trace(G, k ? k * 20 : 0.5); memo.set(key, [...(fine ? own.map(rounded) : own), ...(k ? contour(k) : [])].map((r) => ({ r, box: [Math.min(...r.map((q) => q[0])), Math.min(...r.map((q) => q[1])), Math.max(...r.map((q) => q[0])), Math.max(...r.map((q) => q[1]))] }))); } return memo.get(key); };
const rounded = (r) => through(r.filter((q, i) => dist(q, r[(i + 1) % r.length]) > 50), 3, true);

/** The river: down from the hill, past the village, to the sea. */
export const RIVER = through([[-74, 104], [-96, 150], [-132, 196], [-122, 250], [-60, 292], [-28, 350], [-64, 410], [-40, 480], [-86, 546], [-70, 610], [-100, 700], [-40, 800], [40, 880], [20, 990], [130, 1080], [260, 1150], [330, 1290], [470, 1380], [560, 1560], [640, 1800]], 9);
export const STREAMS = [[[-1180, -420], [-1010, -160], [-860, 60], [-820, 300], [-640, 470], [-560, 700], [-330, 860], [-140, 900], [20, 990]], [[2050, -700], [1960, -420], [2100, -120], [1960, 160], [2060, 420], [1900, 640], [1960, 900], [1860, 1200], [1900, 1500]], [[-3600, -900], [-3300, -300], [-3420, 260], [-3150, 700], [-3200, 1500]], [[5300, -1900], [5000, -1200], [5200, -500], [5050, 200], [5300, 1000], [5200, 2200]], [[9300, -4200], [8900, -3000], [9100, -1700], [8800, -500], [9000, 900], [8900, 2600]], [[13800, -5000], [14300, -3500], [14000, -1800], [14400, 0], [14200, 2600]], [[1000, -4300], [500, -3900], [-300, -4100], [-900, -3600], [-1500, -3800], [-2300, -3000], [-3000, -2800], [-3500, -2000], [-3600, -900]]].map((l) => through(l, 8));
/** Villages: [place, size 1 to 3, name]. The first is the one beside the walk. */
export const TOWNS = [[[-300, 556], 1, "Lowfield"], [[1010, 430], 1, "Mill End"], [[-960, 520], 1, "Westby"], [[720, 1190], 2, "Harbor"], [[1980, -480], 1, "Ford"], [[-280, -900], 1, "Upper End"], [[2380, 760], 1, "Seaton"], [[3300, -700], 1, "Hatch"], [[-1560, -1480], 1, "Moor"], [[5150, -250], 3, "Newbridge"], [[8850, 200], 2, "Easton"], [[-3300, 400], 2, "Weston"], [[-5600, 300], 1, "Sands"], [[7000, -3600], 1, "Langley"], [[4700, -3900], 2, "Kingsmoor"], [[11600, -1500], 2, "Ashwell"], [[14200, 500], 3, "Portland Bay"], [[17800, -300], 1, "Cliff"], [[10800, -6500], 2, "Norton"], [[1000, -4500], 1, "Birch"], [[-3500, -3900], 2, "Stoneham"], [[17000, -8000], 2, "Marsh End"], [[4400, -9000], 2, "High Cross"], [[13200, -10500], 2, "Dale"], [[-2600, -11000], 2, "Northwick"], [[8700, -14000], 1, "Fell"], [[19500, -14000], 1, "Ridge"]];
const road = (a, b, s, bow = 0.12) => { const d = sub(b, a), n = perp(d); return through([a, ...[0.25, 0.5, 0.75].map((t, i) => add(P(a, b, t), n, bow * Math.sin(Math.PI * t) + 0.05 * (hash(i, s) - 0.5))), b], 7); };
const T = (i) => TOWNS[i][0];
const MAIN = through([[-960, 520], [-700, 600], [-480, 566], [-390, 556], [-300, 570], [-180, 548], [-77, 560], [60, 586], [220, 560], [340, 580], [480, 548], [760, 480], [1010, 430]], 8);
/** Roads, main ones first: { p, big }. */
export const ROADS = [{ p: MAIN, big: 1 }, ...[[2, 11, 0.1], [11, 12, -0.08], [1, 7, 0.12], [7, 9, 0.1], [9, 10, -0.1], [10, 15, 0.12], [15, 16, 0.1], [16, 17, 0.1], [9, 14, 0.12], [14, 19, -0.1], [19, 20, 0.12], [15, 18, -0.12], [18, 23, 0.1], [14, 22, 0.1], [20, 24, 0.12], [13, 18, 0.1], [17, 21, 0.14]].map(([a, b, c], i) => ({ p: road(T(a), T(b), i, c), big: 1 })), ...[[1, 3, 0.16], [3, 6, -0.14], [6, 1, 0.1], [1, 4, 0.12], [4, 7, 0.1], [2, 8, -0.14], [8, 5, 0.16], [5, 4, -0.18], [14, 13, 0.1], [13, 9, 0.1], [8, 20, 0.1], [22, 24, 0.1], [23, 25, 0.1], [21, 26, 0.1], [22, 25, 0.1]].map(([a, b, c], i) => ({ p: road(T(a), T(b), 40 + i, c), big: 0 }))];
export const LANES = [[[-318, 566], [-330, 500], [-300, 420], [-340, 330], [-480, 300], [-700, 240], [-860, 340], [-960, 520]], [[340, 580], [380, 720], [560, 900], [720, 1190]], [[-77, 560], [-160, 700], [-120, 860], [60, 1060], [360, 1180], [720, 1190]]].map((l) => through(l, 8));
/** A farm track across the first centimeter of the walk. */
export const TRACK = through([[-377, 557], [-374, 520], [-378, 492], [-376, 474], [-366, 452], [-372, 410], [-352, 372], [-338, 330]], 8);

const roadside = (path, i, n, s, side) => { const t = (i + 0.5) / n, k = Math.min(path.length - 2, Math.floor(t * (path.length - 1))), u = unit(sub(path[k + 1], path[k])), nrm = perp(u), sd = side ?? (hash(i, s) > 0.5 ? 1 : -1); return { at: add(add(P(path[k], path[k + 1], 0.5), u, 8 * (hash(i, s + 1) - 0.5)), nrm, sd * (7 + 5 * hash(i, s + 2))), rot: Math.atan2(u[1], u[0]) }; };
/** Houses at their true size, 10 to 18 m long: [x, y, w, h, turn]. */
export const HOUSES = (() => {
  const here = MAIN.filter(([x]) => x > -400 && x < -205), up = LANES[0].filter(([x, y]) => y > 505 && x > -345), east = MAIN.filter(([x]) => x > 930), out = [];
  for (const [path, n, s] of [[here, 38, 1], [up, 9, 9], [east, 16, 17]]) for (let i = 0; i < n; i++) { const { at, rot } = roadside(path, i, n, s); out.push([...at, 4 + 3.4 * hash(i, s + 3), 3 + 1.4 * hash(i, s + 4), rot + 0.1 * (hash(i, s + 5) - 0.5)]); }
  for (const [x, y] of [[-262, 598], [-254, 606], [-270, 610], [-240, 596], [-344, 588], [-352, 596], [-336, 598], [-352, 606], [-226, 530], [-216, 524], [-234, 520]]) out.push([x, y, 5.4, 3.6, hash(x, 5) * 0.5]);
  return out;
})();
/** The three houses inside the first centimeter. */
export const FARM = [[-389, 466, 5.6, 3.8, 0.08], [-388.5, 486.5, 4.8, 3.6, -0.12], [-366.5, 485.2, 4.4, 3.4, 0.24]];
/** Woods: [middle, half-widths, number of trees]. */
export const WOODS = [[[-350, 200], [74, 40], 60], [[330, -230], [86, 54], 80], [[-300, -290], [70, 34], 46], [[300, 430], [60, 26], 34], [[150, 330], [66, 26], 40], [[-560, 420], [90, 46], 80], [[-600, 130], [70, 70], 70], [[470, 120], [46, 80], 60], [[560, 380], [60, 40], 50], [[-520, 640], [60, 30], 36]];
export const TREES = WOODS.flatMap(([[x, y], [rx, ry], n], s) => range(n, (i) => { const a = hash(i, 40 + s) * TAU, r = Math.sqrt(hash(i, 60 + s)); return [x + Math.cos(a) * r * rx, y + Math.sin(a) * r * ry, 4.4 + 3.2 * hash(i, 80 + s)]; })).sort((a, b) => a[1] - b[1]);
const blob = ([x, y], rx, ry, s) => through(range(13, (i) => { const a = (i / 13) * TAU, k = 0.78 + 0.42 * hash(i, s); return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; }), 5, true);
/** The same woods as outlines, and larger forests for maps of more land. */
export const FORESTS = [...WOODS.map(([c, [rx, ry]], i) => blob(c, rx * 1.12, ry * 1.12, 120 + i)), ...[[1500, 120, 300, 170], [-1500, 200, 260, 150], [2700, -300, 240, 300], [700, -620, 260, 130], [-700, -1000, 220, 260], [3700, 500, 360, 220], [1700, 800, 180, 130], [-2300, 300, 420, 260], [4100, -2700, 500, 360], [6500, -900, 520, 420], [7800, -2300, 480, 700], [-4900, -900, 700, 500], [10500, -200, 800, 420], [12600, -3200, 700, 800], [16200, -2000, 900, 600], [2200, -5800, 900, 420], [-1900, -6600, 800, 500], [9300, -7600, 900, 500], [15500, -6300, 700, 700], [6500, -10700, 1100, 500], [18800, -10300, 900, 900], [11200, -12800, 1200, 500], [1000, -12500, 900, 700], [22000, -4500, 900, 900]].map(([x, y, rx, ry], i) => blob([x, y], rx, ry, 160 + i))];
/** The outline of a village once its houses are too small to print. */
export const BUILT = TOWNS.map(([c, size], i) => (i ? range(size * 3 + 1, (j) => { const a = hash(j, i) * TAU, r = 60 * size * Math.sqrt(hash(j, i + 50)), q = add(c, [Math.cos(a) * r, Math.sin(a) * r * 0.7]), w = 34 + 34 * hash(j, i + 90), h = 26 + 26 * hash(j, i + 130); return [[q[0] - w, q[1] - h], [q[0] + w, q[1] - h * 0.8], [q[0] + w * 0.8, q[1] + h], [q[0] - w * 0.9, q[1] + h * 0.8]]; }) : [[[-392, 532], [-318, 530], [-314, 506], [-298, 506], [-292, 534], [-206, 524], [-204, 578], [-228, 610], [-276, 616], [-300, 594], [-358, 608], [-392, 584]]]));
