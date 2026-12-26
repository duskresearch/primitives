// An island in a bay and the country behind it, as a block of stepped slabs. One unit is one meter. Points are [x, y], y south.
// `wide` 0 is a block 2.7 km across, 1 is the whole country, 30 km across. Slabs are painted from the lowest up, which is
// always the right order when seen from above at one fixed angle.
import { clamp, dist, hash, lerp, noise2, phase, rad, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { slabTint, trace } from "./parts.mjs";

/** Two ends of the measured line, and the angles seen from each. The far point follows from them. */
export const A = [0, 0], B = [500, 0], ALPHA = 76, BETA = 70, BASE = 6;
export const cross = (a, b) => { const c = 180 - a - b, l = (500 * Math.sin(rad(b))) / Math.sin(rad(c)); return { p: [l * Math.cos(rad(a)), -l * Math.sin(rad(a))], a: l, b: (500 * Math.sin(rad(a))) / Math.sin(rad(c)), c }; };
export const PEAK = cross(ALPHA, BETA).p, TOP = 384;

/** The same projection as space(), and its inverse for a finger on the ground. */
export function projector({ yaw = 0, pitch = 90 }) {
  const ca = Math.cos(rad(yaw)), sa = Math.sin(rad(yaw)), se = Math.sin(rad(pitch)), ce = Math.cos(rad(pitch));
  const pr = (x, y, z = 0) => [x * ca + y * sa, -((x * sa - y * ca) * se + z * ce)];
  pr.back = ([X, Y], z = 0) => { const V = (-Y - z * ce) / Math.max(se, 0.05); return [X * ca + V * sa, X * sa - V * ca]; };
  pr.sa = sa; pr.ca = ca; return pr;
}
const fbm = (x, y, s) => 0.62 * noise2(x, y, s) + 0.27 * noise2(x * 2.1, y * 2.1, s + 1) + 0.11 * noise2(x * 4.3, y * 4.3, s + 2);
export function heightAt(x, y) {
  const wild = smooth((Math.hypot(x - 250, y + 700) - 1100) / 2600), dx = x - PEAK[0], dy = y - PEAK[1], r = Math.hypot(dx, dy);
  if (r < 620) {
    const a = Math.atan2(dy, dx), reach = 372 + 70 * noise2(1.9 * Math.cos(a) + 5, 1.9 * Math.sin(a) + 5, 3) + 34 * noise2(5 * Math.cos(a), 5 * Math.sin(a), 9), u = r / reach;
    const main = 384 * (1 - u ** 0.86) + (u > 0.12 ? 20 * noise2(x / 60, y / 60, 13) * smooth(u * 3) : 0), side = 150 - 1.05 * Math.hypot(dx - 205, (dy - 60) * 1.25); return Math.max(main, side, -30);
  }
  const bay = Math.hypot((x - 250) / 1.35, y + 800) - 730 + 26 * noise2(x / 150, y / 150, 21) * smooth((Math.abs(y) - 40) / 120), mouth = x < 250 ? Math.abs(y + 860 - 0.11 * x) - (330 - x * 0.2) + wild * 900 * fbm(x / 1900, y / 1900, 25) : 1e4;
  const south = 5200 - y + 1500 * fbm(x / 3300, y / 3300, 27), s = Math.min(bay, mouth, south); if (s < 0) return Math.max(-40, s * 0.1);
  let h = 4 + 78 * (1 - Math.exp(-Math.max(0, s - 170) / 900)) * (0.75 + 0.5 * (1 - wild) * noise2(x / 420, y / 420, 31));
  const lump = Math.hypot(x - 1290, (y + 620) * 0.8); h += 190 * Math.exp(-((lump / 330) ** 2)) * smooth(s / 160) + 230 * Math.exp(-((Math.hypot((x + 200) * 0.55, y + 2050) / 330) ** 2)) * smooth(s / 160);
  if (wild > 0) h += wild * smooth(s / 1500) * smooth((y + 16500) / 2600) * smooth((x + 14500) / 2200) * 1080 * Math.max(0, (fbm(x / 4200 + 3, y / 3400, 41) + 0.26 * noise2(x / 1100, y / 950, 45) + 0.14) / 0.78) ** 1.3;
  return h;
}
const mesh = (x0, y0, x1, y1, step) => { const nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((y1 - y0) / step) + 1, v = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = i && j && i < nx - 1 && j < ny - 1 ? heightAt(x0 + i * step, y0 + j * step) : -1e4; return { v, step, x0, y0, nx, ny }; };
const soft = (r, gap) => through(r.filter((q, i) => dist(q, r[(i + 1) % r.length]) > gap), 2, true);
const NEAR = { box: [-1250, -2350, 1750, 640], step: 24, z: [0.5, ...range(17, (i) => 22 * (i + 1))], top: 384 }, FAR = { box: [-15200, -17200, 15200, 6400], step: 190, z: [0.5, 22, 120, 200, 290, 390, 500, 620, 750, 890, 1040, 1200], top: 1160 };
for (const Q of [NEAR, FAR]) { const [a, b, c, d] = Q.box, m = Q.step * 2, G = mesh(a - m, b - m, c + m, d + m, Q.step); Q.G = G; Q.rings = Q.z.map((z) => trace(G, z).filter((r) => r.length > (Q === FAR ? 11 : 7)).map((r) => (Q === FAR ? soft(r.filter((_, i) => i % 3 === 0), 130) : soft(r, Q.step * 0.45)))); }
const tread = (Q, h) => { let k = -1; while (k + 1 < Q.z.length && h >= Q.z[k + 1]) k++; return k; };
const lift = (Q, k) => (k <= 0 ? BASE : Q.z[k]);
/** Height of the slab under a place, for things that stand on it. */
export const slabAt = (x, y, far = false) => { const Q = far ? FAR : NEAR, k = tread(Q, heightAt(x, y)); return k < 0 ? 0 : lift(Q, k); };

// How far the block reaches west, north, east and south of the measured line, at the bay and at the whole country.
const REACH = [[800, 14600], [2350, 16600], [1350, 14600], [350, 5600]];
const BAY = 0.2, bay = REACH.map(([a, b], i) => Math.min(a * (b / a) ** BAY, Math.abs(NEAR.box[i]))); // up to here the block shows the bay in detail
const reachAt = (i, wide) => { const [a, b] = REACH[i]; if (wide < 0 && i === 1) return a * Math.exp(4.2 * wide); return wide <= BAY ? Math.min(a * (b / a) ** wide, Math.abs(NEAR.box[i])) : bay[i] * (b / bay[i]) ** ((wide - BAY) / (1 - BAY)); };
/** Everything on the block. o: { wide, zoom: how much heights are stretched, behind: paints what stands behind the island }
 *  Past the bay the block grows outward as whole ground, and the fine steps of the bay melt into it right at the start, while both still fill the block. */
export function block(g, look, pr, o = {}) {
  const { wide = 0, zoom = 1, behind } = o, box = REACH.map((_, i) => (i < 2 ? -1 : 1) * reachAt(i, wide)), thick = 70 * (1500 / 70) ** wide, melt = phase(wide, BAY, 0.31);
  if (wide > BAY) paint(g, look, pr, FAR, box, thick, zoom, { line: 1 - phase(wide, 0.6, 0.9) });
  if (melt < 0.999) g.with({ alpha: 1 - melt }, () => paint(g, look, pr, NEAR, wide > BAY ? bay.map((v, i) => (i < 2 ? -v : v)) : box, thick, zoom, { inset: wide > BAY, sides: 1 - phase(wide, BAY, 0.3), like: phase(wide, BAY, 0.25), behind }));
  return box;
}
const ofIsland = (r) => dist(r[0], PEAK) < 460;
/** `line` is how strongly the foot of each step is outlined. From far away those lines crowd the picture, and they take longest to paint. `inset`: this piece lies in a larger one. `like`: how far its colors have moved to those of the whole country. */
function paint(g, look, pr, Q, [x0, y0, x1, y1], thick, zoom, { line = 1, inset = false, sides = 1, like = 0, behind } = {}) {
  const top = (z) => [pr(x0, y0, z), pr(x1, y0, z), pr(x1, y1, z), pr(x0, y1, z)], pen = (n) => ({ stroke: look.edge, width: n }), wide = x1 - x0;
  if (!inset) g.with({ at: [wide * 0.012, wide * 0.02] }, () => g.poly([pr(x0, y1, -thick), pr(x1, y1, -thick), pr(x1, y0, -thick), pr(x0, y0, -thick)], { fill: look.shadow, alpha: 0.2 }));
  g.poly(top(0), { fill: look.sea, ...(inset ? {} : pen(1.2)) });
  g.with({ clip: top(0) }, () => { // shallow water, then ripples
    const big = Q.rings[0].map((r) => [...r, r[0]].map(([x, y]) => pr(x, y, 0))), m = Q === NEAR ? 1 : 6;
    for (const [w, a] of Q === NEAR ? [[74, 0.13], [44, 0.16], [18, 0.3]] : [[34, 0.24]]) g.line(big, { stroke: shade(look.sea, 0.5), thick: w * m, alpha: a, cap: "round" });
    if (Q === NEAR) for (let i = 0; i < 90; i++) { const x = -950 + 2300 * hash(i, 3), y = -1650 + 1600 * hash(i, 4), l = 14 + 30 * hash(i, 5); if (heightAt(x, y) > -4 || x < x0 + 40) continue; g.line([pr(x, y), pr(x + l, y)], { stroke: shade(look.sea, 0.4), width: 1.2, alpha: 0.7 }); }
  });
  // the edge of the block along f, stepped like the slabs that end there
  const n1 = 200, steps = (f) => { const pts = []; let last = null; for (let i = 0; i <= n1; i++) { const [x, y] = f(i / n1), k = tread(Q, heightAt(clamp(x, x0 + 1, x1 - 1), y)), z = k < 0 ? 0 : lift(Q, k) * zoom; if (last != null && z !== last) pts.push(pr(x, y, last)); pts.push(pr(x, y, z)); last = z; } return pts; };
  if (!inset) for (const f of [(u) => [lerp(x0, x1, u), y0 + 1], (u) => [pr.sa > 0 ? x1 : x0, lerp(y0, y1, u)]]) g.poly([...steps(f), pr(...f(1)), pr(...f(0))], { fill: shade(slabTint(look, 2), -0.3), ...pen(1.1) }); // the two far sides, so that the hills end in clean steps against the page
  for (let n = 0; n < Q.z.length * 2; n++) { // the mainland first, then the island in front of it
    const k = n % Q.z.length, own = n >= Q.z.length; if (own && Q === FAR) break; if (n === Q.z.length) behind?.([x0, y0, x1, y1]);
    const z1 = lift(Q, k) * zoom, z0 = (k ? lift(Q, k - 1) : 0) * zoom, rings = Q.rings[k].filter((r) => (Q === FAR || ofIsland(r) === own) && r.some(([x, y]) => x > x0 && x < x1 && y > y0 && y < y1)); if (!rings.length) continue;
    const base = k === 0 ? mix(look.paper, look.straw, 0.42) : slabTint(look, 1 + lerp(Q === NEAR ? 10.4 * (Q.z[k] / Q.top) ** 0.92 : 0, 10 * (Q.z[k] / FAR.top) ** 0.92, Q === NEAR ? like : 1)), tint = k === 0 ? base : mix(base, look.paper, 0.1), P0 = rings.map((r) => r.map(([x, y]) => pr(x, y, z0))), P1 = rings.map((r) => r.map(([x, y]) => pr(x, y, z1)));
    g.with({ clip: [top(z0), top(z1)] }, () => {
      const d = 9; if (k && Q === NEAR) g.poly(P0.map((r) => r.map(([x, y]) => [x + d, y + d * 0.55])), { fill: look.shadow, alpha: 0.16 });
      if (Q === FAR) { g.poly(P0, { fill: shade(tint, -0.3) }); if (line > 0.02) g.line(P0.map((r) => [...r, r[0]]), { stroke: look.edge, width: 0.9, alpha: line }); return; } // walls this low are a few pixels tall
      const walls = [], foot = []; P0.forEach((r, i) => { const u = P1[i]; for (let j = 0; j < r.length; j++) { const n = (j + 1) % r.length, w = (r[n][0] - r[j][0]) * (u[j][1] - r[j][1]); if (w > 0) { walls.push([r[j], r[n], u[n], u[j]]); foot.push([r[j], r[n]]); } } });
      if (walls.length) g.poly(walls, { fill: shade(tint, -0.3) }).line(foot, { stroke: look.edge, width: 0.9 });
    });
    g.with({ clip: top(z1) }, () => g.poly(P1, { fill: tint, stroke: look.edge, width: k ? 0.9 : 1.1 }));
  }
  // the cut faces: the south one, and the one on the side that is turned to us
  if (sides < 0.01) return; const side = pr.sa > 0 ? x0 : x1, soil = shade(look.wood, -0.06);
  for (const [f, c] of [[(u) => [side, lerp(y0, y1, u)], shade(soil, -0.28)], [(u) => [lerp(x0, x1, u), y1], soil]]) {
    const [a, b] = [f(0), f(1)]; g.poly([...steps(f), pr(b[0], b[1], -thick), pr(a[0], a[1], -thick)], { fill: c, alpha: sides, ...pen(1.2) });
    for (const q of [0.3, 0.56, 0.8]) g.line(range(41, (i) => { const [x, y] = f(i / 40); return pr(x, y, -thick * (q + 0.05 * Math.sin(i * 0.5 + q * 9))); }), { stroke: shade(c, -0.25), width: 1, alpha: 0.6 * sides });
  }
}

const OWN = NEAR.rings.map((rs) => rs.filter(ofIsland));
/** An island of white plaster that looks the same from one end of the line: `f` times as far away and as large, its summit on the same sight line. */
export function island(g, look, pr, eye, f) {
  const h = lerp(eye, TOP, f) / TOP, at = (r, z) => r.map(([x, y]) => pr(x * f, y * f, z * h));
  const wet = at(OWN[0].flat(), 0); g.line([...wet, wet[0]], { stroke: shade(look.sea, 0.5), thick: 40 * f, alpha: 0.35 });
  OWN.forEach((rs, k) => { const z = lift(NEAR, k), low = k ? lift(NEAR, k - 1) : 0, c = shade(look.paper, 0.3 * (k / OWN.length)); g.poly(rs.map((r) => at(r, low)), { fill: shade(look.paper, -0.27) }).poly(rs.map((r) => at(r, z)), { fill: c, stroke: look.edge, width: k ? 0.8 : 1.3 }); });
}

/** Trees on the beach side and the far shores, hidden where a hill stands in front of them. */
const GROVE = range(150, (i) => [-980 + 2450 * hash(i, 61), i < 70 ? 95 + 310 * hash(i, 62) : -2080 + 1700 * hash(i, 62), 13 + 11 * hash(i, 63), hash(i, 64)]).filter(([x, y]) => { const h = heightAt(x, y); return h > 9 && h < 210 && Math.hypot(x - PEAK[0], y - PEAK[1]) > 430 && !(x > -190 && x < 690 && y < 180); }).sort((a, b) => a[1] - b[1]);
export function grove(g, look, pr, box, alpha = 1, north = false) {
  if (alpha < 0.01) return; const up = pr(0, 0, 1)[1] - pr(0, 0, 0)[1];
  for (const [x, y, r, k] of GROVE) { if (y < PEAK[1] !== north || x < box[0] + 15 || x > box[2] - 15 || y < box[1] + 15 || y > box[3] - 15) continue; const z = slabAt(x, y), q = pr(x, y, z), c = k > 0.5 ? look.pine : mix(look.pine, look.meadow, 0.45), h = -up; g.with({ at: q, alpha }, () => { g.ellipse([r * 0.5, r * 0.15], r * 1.05, r * 0.5, { fill: look.shadow, alpha: 0.24 }); if (h > 0.2) g.rect(-r * 0.14, -r * 1.3 * h, r * 0.28, r * 1.3 * h, { fill: look.wood }); g.circle([0, -r * 1.7 * h], r, { fill: c, stroke: look.edge, width: 1 }).circle([-r * 0.3, -r * (1.7 * h + 0.34)], r * 0.45, { fill: shade(c, 0.22) }); }); }
}

// ---- The net. Corners are hilltops with room between them, and the triangles are the ones that fit best (Delaunay).
export const NET = (() => {
  const G = FAR.G, at = (i, j) => G.v[j * G.nx + i], tops = []; for (let j = 2; j < G.ny - 2; j++) for (let i = 2; i < G.nx - 2; i++) { const h = at(i, j); if (h > 14 && h >= at(i - 1, j) && h >= at(i + 1, j) && h >= at(i, j - 1) && h >= at(i, j + 1)) tops.push([G.x0 + i * G.step, G.y0 + j * G.step, h]); }
  const pts = [[...A, BASE], [...B, BASE], [...PEAK, TOP], [1290, -620, 190], [-200, -2050, 230], [1240, 700, 60], [-720, 560, 60]], room = (p) => clamp(0.62 * Math.hypot(p[0] - 200, p[1] + 400), 700, 2700);
  for (const p of [...tops.sort((a, b) => b[2] - a[2]), ...range(900, (i) => { const x = lerp(-14300, 14300, hash(i, 91)), y = lerp(-16300, 5200, hash(i, 92)); return [x, y, heightAt(x, y)]; })]) if (p[2] > 12 && Math.abs(p[0]) < 14300 && p[1] > -16300 && p[1] < 5300 && pts.every((q) => dist(p, q) > room(p))) pts.push(p);
  let T = [[-1, -2, -3]]; const far = { "-1": [-9e4, 9e4], "-2": [9e4, 9e4], "-3": [0, -1.4e5] }, q = (i) => (i < 0 ? far[i] : pts[i]);
  const inside = (t, p) => { const [a, b, c] = t.map(q), ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1], cx = c[0] - p[0], cy = c[1] - p[1], o = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); return ((ax * ax + ay * ay) * (bx * cy - cx * by) - (bx * bx + by * by) * (ax * cy - cx * ay) + (cx * cx + cy * cy) * (ax * by - bx * ay)) * Math.sign(o) > 0; };
  pts.forEach((p, i) => { const bad = T.filter((t) => inside(t, p)), edges = bad.flatMap(([a, b, c]) => [[a, b], [b, c], [c, a]]), rim = edges.filter(([a, b]) => edges.filter(([c, d]) => (a === c && b === d) || (a === d && b === c)).length === 1); T = [...T.filter((t) => !bad.includes(t)), ...rim.map(([a, b]) => [a, b, i])]; });
  T = T.filter((t) => t.every((i) => i >= 0) && Math.max(dist(q(t[0]), q(t[1])), dist(q(t[1]), q(t[2])), dist(q(t[2]), q(t[0]))) < 6200);
  // the order they are measured in: always across a side that is already known
  const shares = (s, t) => s.filter((i) => t.includes(i)).length === 2, first = T.find((t) => [0, 1, 2].every((i) => t.includes(i))), out = [first], rest = new Set(T); rest.delete(first);
  for (let i = 0; i < out.length; i++) { const next = [...rest].filter((t) => shares(out[i], t)); for (const t of next) { out.push(t); rest.delete(t); } }
  return { pts, tris: out.filter(Boolean) };
})();
/** How wide the block has to be to hold each triangle. */
const WHEN = NET.tris.map((t) => Math.min(0.97, Math.max(...t.map((k) => { const [x, y] = NET.pts[k]; return Math.max(...[-x, -y, x, y].map((v, i) => (v <= bay[i] ? 0 : BAY + ((1 - BAY) * Math.log(v / bay[i])) / Math.log(REACH[i][1] / bay[i])))); }))));
/** Draw the first `n` triangles, each once the land under it is there. o: { width, wide } */
export function net(g, look, pr, n, zoom, o = {}) {
  const { width = 1.6, wide = 1 } = o, P = NET.pts.map(([x, y, h], i) => pr(x, y, (i === 2 ? TOP : Math.max(h, BASE)) * zoom)), sides = new Map(), lit = new Map();
  NET.tris.forEach((t, i) => {
    const a = clamp(n - i) * (i < 5 ? 1 : phase(wide, WHEN[i] - 0.01, WHEN[i] + 0.03)); if (a <= 0.004) return; g.poly(t.map((k) => P[k]), { fill: i % 2 ? look.paper : look.straw, alpha: 0.24 * a });
    for (const [u, v] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const id = Math.min(u, v) + "-" + Math.max(u, v); sides.set(id, [u, v, Math.max(a, sides.get(id)?.[2] ?? 0)]); lit.set(u, Math.max(a, lit.get(u) ?? 0)); }
  });
  for (const [u, v, a] of sides.values()) g.line([P[u], P[v]], { stroke: look.paper, width: width * 2.4, alpha: 0.75 * a }).line([P[u], P[v]], { stroke: look.edge, width, alpha: a });
  for (const [i, a] of lit) if (i > 1) g.dot(P[i], width * 2.1, look.brass, { stroke: look.edge, width: 1, alpha: a });
}
