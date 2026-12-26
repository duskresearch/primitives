import { clamp, dist, lerp, phase, range } from "../../engine/math.mjs";

// The ground is a real map of mistakes. A wave, sin(squeeze * x + slide), has to pass through eight dots.
// Every place on the map is one pair of settings, and its height is the average of the squared misses.
export const W = 1040, D = 820, CARD = 20, TOP = 13; // size of the map, thickness of one sheet of card, number of sheets
const SQUEEZE = [0.02, 3.86], SLIDE = [-2.95, 2.45];
export const DOTS = [[-2.07, -0.79], [-1.78, -0.98], [-0.89, -0.33], [-0.57, 0.1], [0.48, 0.82], [1.15, 0.63], [1.46, 0.35], [2.27, -0.62]];
export const settings = (x, y) => [lerp(...SQUEEZE, x / W + 0.5), lerp(...SLIDE, 0.5 - y / D)];
export const wave = (x, y) => { const [w, f] = settings(x, y); return (t) => Math.sin(w * t + f); };
/** The average squared miss of the wave at this place. */
export const miss = (x, y) => { const f = wave(x, y); return DOTS.reduce((s, [t, v]) => s + (f(t) - v) ** 2, 0) / DOTS.length; };
const MOST = 1.75, UP = (TOP + 0.6) * CARD / MOST;
/** Height of the ground, in units. */
export const height = (x, y) => miss(x, y) * UP;
/** Which way is up, and how steep: how much the ground rises for one unit of x and of y. */
export const slope = (x, y) => { const e = 0.5; return [(height(x + e, y) - height(x - e, y)) / (2 * e), (height(x, y + e) - height(x, y - e)) / (2 * e)]; };
/** Where a pawn stands: on top of a sheet, stepping up as it nears the edge of the next one. */
export const stand = (x, y) => { const h = height(x, y) / CARD, k = Math.floor(h); return CARD * (k + phase(h - k, 0.8, 1)); };
/** Walk downhill: every step goes against the slope and is `rate` times as long as the slope is steep. */
export const walk = (from, n, rate) => { const out = [from]; for (let i = 0; i < n; i++) { const [x, y] = out[i], [a, b] = slope(x, y); out.push([clamp(x - rate * a, -W / 2 + 8, W / 2 - 8), clamp(y - rate * b, -D / 2 + 8, D / 2 - 8)]); } return out; };

// ---- The sheets. Sheet k covers all the ground higher than k sheets. Its outline is found once, by walking a grid.
const NX = 78, NY = 62, GRID = range(NY + 3, (j) => range(NX + 3, (i) => (i && j && i < NX + 2 && j < NY + 2 ? height(...node(i, j)) : -1)));
function node(i, j) { return [(clamp((i - 1) / NX) - 0.5) * W, (clamp((j - 1) / NY) - 0.5) * D]; }
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const within = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
function thin(pts, tol) { // leave out points that a straight line would pass through anyway
  if (pts.length < 3) return pts; const a = pts[0], b = pts.at(-1), L = dist(a, b) || 1e-9; let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) { const d = dist(a, b) < 1e-6 ? dist(pts[i], a) : Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / L; if (d > far) { far = d; at = i; } }
  return far < tol ? [a, b] : [...thin(pts.slice(0, at + 1), tol).slice(0, -1), ...thin(pts.slice(at), tol)];
}
function outlines(level) {
  const next = new Map(), key = (i, j, side) => `${i},${j},${side}`, spot = new Map();
  const cross = (i, j, side) => { const k = key(i, j, side); if (!spot.has(k)) { const [a, b] = side ? [[i, j], [i, j + 1]] : [[i, j], [i + 1, j]], u = (level - GRID[a[1]][a[0]]) / (GRID[b[1]][b[0]] - GRID[a[1]][a[0]]), p = node(...a), q = node(...b); spot.set(k, [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]); } return k; };
  for (let j = 0; j < NY + 2; j++) for (let i = 0; i < NX + 2; i++) {
    const c = [GRID[j][i], GRID[j][i + 1], GRID[j + 1][i + 1], GRID[j + 1][i]].map((v) => v > level), e = [() => cross(i, j, 0), () => cross(i + 1, j, 1), () => cross(i, j + 1, 0), () => cross(i, j, 1)];
    for (let k = 0; k < 4; k++) if (!c[k] && c[(k + 1) % 4]) { let m = (k + 1) % 4; while (c[(m + 1) % 4]) m = (m + 1) % 4; next.set(e[m](), e[k]()); } // high ground on the left
  }
  const rings = []; while (next.size) { const start = next.keys().next().value, r = []; let k = start; do { r.push(spot.get(k)); const n = next.get(k); next.delete(k); k = n; } while (k !== start && next.has(k)); const t = thin([...r, r[0]], 0.6).slice(0, -1); if (t.length > 2 && Math.abs(area(t)) > 160) rings.push(t); }
  const big = rings.filter((r) => area(r) > 0), holes = rings.filter((r) => area(r) <= 0);
  return big.map((shape) => ({ shape, holes: holes.filter((h) => within(h[0], shape) && !big.some((o) => o !== shape && Math.abs(area(o)) < area(shape) && within(h[0], o))) }));
}
export const SHEETS = range(TOP, (k) => outlines((k + 1) * CARD));
