// The Sun, one planet, and everything that turns with them. The Sun and the planet hold 1 between them and circle their shared center once in 2 pi of time.
// The planet has 2 percent of the mass, thousands of times more than the Earth, so that the first two points stand clear of it.
import { TAU, add, clamp, dist, gauss, hash, lerp, polar, rad, range, smooth, solve } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3 } from "../../engine/solid.mjs";

export const M = 0.02, S = 1000, SUN = [-M, 0], EARTH = [1 - M, 0], RS = 0.1, RE = 0.062;
export const pulls = (p) => [[SUN, 1 - M], [EARTH, M]].map(([c, m]) => { const d = [c[0] - p[0], c[1] - p[1]], r = Math.hypot(...d); return [(d[0] * m) / r ** 3, (d[1] * m) / r ** 3]; });
/** What is left over for something that turns with the pattern: both pulls, less the pull it needs to go around once a year. */
const left = (p) => { const [a, b] = pulls(p); return [a[0] + b[0] + p[0], a[1] + b[1] + p[1]]; };
/** The height of the ground on the map. What is left over always points straight down its slopes. */
const height = ([x, y]) => -(1 - M) / Math.hypot(x + M, y) - M / Math.hypot(x - 1 + M, y) - (x * x + y * y) / 2;
const zero = (a, b) => [solve((x) => left([x, 0])[0], a, b), 0];
export const L1 = zero(0.6, 0.93), L2 = zero(1.04, 1.4), L3 = zero(-1.3, -0.7), L4 = [0.5 - M, Math.sqrt(0.75)], L5 = [0.5 - M, -Math.sqrt(0.75)], ALL = [L1, L2, L3, L4, L5];

/** Leave something at rest in the turning pattern and follow it. It stops if it meets the Sun or the planet. */
export function drift(p, time, h = 0.012) {
  const f = ([x, y, u, v]) => { const a = left([x, y]); return [u, v, a[0] + 2 * v, a[1] - 2 * u]; }, go = (s, d, k) => s.map((q, i) => q + d[i] * k), out = [p]; let s = [...p, 0, 0], hit = null, far = 0, t = 0;
  for (; t < time; t += h) { const a = f(s), b = f(go(s, a, h / 2)), c = f(go(s, b, h / 2)), d = f(go(s, c, h)); s = s.map((q, i) => q + (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i])); out.push([s[0], s[1]]); far = Math.max(far, dist(s, p)); if (dist(s, EARTH) < RE) hit = "Earth"; else if (dist(s, SUN) < RS) hit = "Sun"; if (hit || Math.hypot(s[0], s[1]) > 3) break; }
  return { pts: out, hit, far, t };
}

// ---- The map: terraces between lines of equal height, found once
const STEPS = 22, N = 250, LIM = 2.5, level = (k) => height(L4) - 0.0034 * k * k;
let sheets;
function terraces() {
  if (sheets) return sheets; const at = (i) => -LIM + (2 * LIM * i) / N, V = range((N + 1) ** 2, (n) => height([at(n % (N + 1)), at(Math.floor(n / (N + 1)))])), v = (i, j) => V[j * (N + 1) + i];
  return (sheets = range(STEPS, (q) => {
    const l = level(STEPS - q), pts = new Map(), links = new Map();
    const cross = (i, j, e) => { const key = (j * (N + 1) + i) * 2 + e; if (!pts.has(key)) { const a = v(i, j), b = e ? v(i, j + 1) : v(i + 1, j), t = (l - a) / (b - a); let p = e ? [at(i), at(j + t)] : [at(i + t), at(j)]; for (let n = 0; n < 3; n++) { const f = height(p) - l, g = left(p), m = g[0] ** 2 + g[1] ** 2; if (m > 1e-6) p = add(p, g, clamp(f / m, -0.02, 0.02)); } pts.set(key, p); links.set(key, []); } return key; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = v(i, j) > l, b = v(i + 1, j) > l, c = v(i + 1, j + 1) > l, d = v(i, j + 1) > l, e = []; if (a === b && b === c && c === d) continue;
      if (a !== b) e.push(cross(i, j, 0)); if (b !== c) e.push(cross(i + 1, j, 1)); if (c !== d) e.push(cross(i, j + 1, 0)); if (d !== a) e.push(cross(i, j, 1));
      for (let n = 0; n + 1 < e.length; n += 2) { links.get(e[n]).push(e[n + 1]); links.get(e[n + 1]).push(e[n]); }
    }
    const path = new Path2D(), seen = new Set();
    for (const start of [...links.keys()].sort((a, b) => links.get(a).length - links.get(b).length)) { if (seen.has(start)) continue; const loop = []; let k = start; while (k !== undefined) { seen.add(k); const p = pts.get(k); if (!loop.length || dist(p, loop.at(-1)) > LIM / N) loop.push(p); k = links.get(k).find((n) => !seen.has(n)); }
      if (loop.length < 6) continue; const n = loop.length, mid = (i) => { const a = loop[i % n], b = loop[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; path.moveTo(...mid(0)); for (let i = 1; i <= n; i++) path.quadraticCurveTo(...loop[i % n], ...mid(i)); path.closePath(); }
    return path;
  }));
}
/** The ground a craft drifts over: light where it is high, dark where it is low. The Sun lights it as far as `reach`, so every terrace throws its shadow outward. */
export function ground(g, look, turn, reach, soft = 0.45) {
  if (reach < 0.12) return; const { ctx, px } = g, O = [SUN[0] * S * Math.cos(turn), SUN[0] * S * Math.sin(turn)], shadow = alpha(look.shadow, 0.34);
  ctx.save(); ctx.beginPath(); ctx.arc(...O, reach * S * 0.995, 0, TAU); ctx.clip(); ctx.rotate(turn); ctx.scale(S, S); ctx.lineJoin = "round"; ctx.lineWidth = px / S;
  terraces().forEach((path, i) => {
    const t = i / (STEPS - 1), c = mix(mix(look.ground, look.sea, 0.05 + 0.66 * t ** 1.25), look.air, 0.34 * clamp((t - 0.72) / 0.28) ** 1.5);
    ctx.save(); ctx.translate(SUN[0], 0); ctx.scale(1.014, 1.014); ctx.translate(-SUN[0], 0); ctx.fillStyle = shadow; ctx.fill(path, "evenodd"); ctx.restore();
    ctx.fillStyle = c; ctx.fill(path, "evenodd"); ctx.strokeStyle = mix(c, look.air, 0.25); ctx.stroke(path);
  });
  ctx.restore(); g.circle(O, reach * S, { fill: g.radial(O, reach * S, [[0, alpha(look.ground, 0)], [Math.max(0, reach - soft) / reach, alpha(look.ground, 0)], [0.99, look.ground], [1, look.ground]]) });
}
/** Which way a craft would start to drift, all over the pattern. Longer and brighter where it is pushed harder. */
export function needles(g, look, at, k, reach) {
  const step = 0.066, sets = range(5, () => []);
  for (let j = -32; j <= 32; j++) for (let i = -28; i <= 28; i++) {
    const p = [(i + (j & 1) / 2) * step, j * step * 0.866], r = Math.hypot(...p); if (dist(p, SUN) < RS * 1.5 || dist(p, EARTH) < RE * 1.25 || r > reach) continue;
    const f = left(p), m = Math.hypot(...f), show = smooth(clamp(k * 2.4 - r * 0.85)); if (show <= 0) continue; const u = m / (m + 0.2), len = 0.058 * u * show, d = [(f[0] / m) * len, (f[1] / m) * len], n = [-d[1] * 0.12, d[0] * 0.12];
    sets[Math.min(4, Math.floor(u * 5))].push([[p[0] - d[0] / 2 + n[0], p[1] - d[1] / 2 + n[1]], [p[0] + d[0] / 2, p[1] + d[1] / 2], [p[0] - d[0] / 2 - n[0], p[1] - d[1] / 2 - n[1]]].map(at));
  }
  sets.forEach((q, i) => { if (q.length) g.poly(q, { fill: mix(look.air, look.hull, i / 5), alpha: 0.5 + 0.11 * i }); });
}
/** Rocks gathered around the corner of the triangle, spread along the planet's path as Jupiter's are. */
export function rocks(g, look, at, k) {
  for (let i = 0; i < 110; i++) {
    const c = at(polar(1 + 0.05 * gauss(i, 72), rad(60 + 9.5 * gauss(i, 71)), SUN)), r = (2 + 19 * hash(i, 74) ** 5) * smooth(clamp(k * 2 - hash(i, 75))); if (r < 0.2) continue; const sun = at(SUN), d = [sun[0] - c[0], sun[1] - c[1]], n = Math.hypot(...d), u = [d[0] / n, d[1] / n];
    const body = mix(look.steel, look.hull, 0.25 * hash(i, 76)), rim = range(11, (j) => polar(r * (0.78 + 0.34 * hash(i * 13 + j, 77)), (j / 11) * TAU, c));
    g.poly(rim, { fill: g.linear(add(c, u, r), add(c, u, -r), [[0, shade(body, 0.35)], [0.45, shade(body, -0.2)], [1, shade(body, -0.68)]]), stroke: look.edge, width: 1 }); if (r > 6) g.circle(add(c, u, r * 0.25), r * 0.2, { fill: shade(body, -0.35) });
  }
}
/** A craft that watches the Sun: a small gold body with two solar wings, its instruments toward +z. */
export function watcher(w, look) {
  w.box({ at: [0, 0, -26], size: [30, 30, 44], color: look.foil }); w.cylinder({ at: [-7, 0, 18], r: 5.5, h: 14, color: look.hull }).cylinder({ at: [7, 0, 18], r: 4, h: 9, color: look.steel }); w.cylinder({ at: [0, 0, -30], r: 13, h: 4, color: look.steel });
  if (w.faces([0, -1, 0])) w.line([[[-15, -15.2, -4], [15, -15.2, -4]], [[-15, -15.2, 8], [15, -15.2, 8]], [[0, -15.2, -26], [0, -15.2, -4]]], { stroke: shade(look.foil, -0.45), width: 0.9 });
  for (const x of [-1, 1]) { w.tube({ points: [[x * 15, 0, 0], [x * 26, 0, 0]], r: 1.4, color: look.steel }); for (let i = 0; i < 2; i++) { const a = x * (26 + i * 27), b = x * (51 + i * 27); w.face([[a, 0, -15], [b, 0, -15], [b, 0, 15], [a, 0, 15]], { color: look.sea }); w.line([[[a, 0, 0], [b, 0, 0]], ...[0.25, 0.5, 0.75].map((t) => [[lerp(a, b, t), 0, -15], [lerp(a, b, t), 0, 15]])], { stroke: look.air, width: 0.7, alpha: 0.6 }); } }
}
/** The Webb telescope at 10 units a meter: 18 gold mirrors behind a shield as big as a tennis court. Its five sheets go from hot, on the side of the Sun, to very cold. +z points away from the Sun. */
export function webb(w, look, g) {
  const kite = [[0, -106], [44, -78], [71, 0], [40, 84], [0, 106], [-40, 84], [-71, 0], [-44, -78]];
  const heat = [mix(look.fire, look.hull, 0.35), mix(look.foil, look.hull, 0.4), mix(look.steel, look.hull, 0.5), look.steel, mix(look.steel, look.char, 0.38)];
  for (let i = 0; i < 5; i++) { const z = -34 + i * 4.5, k = 1 - i * 0.028, col = heat[i], q = kite.map(([x, y]) => [x * k, y * k, z]); w.face(q, { fill: i < 4 ? col : g.linear(w.p(q[7]), w.p(q[3]), [[0, shade(col, 0.24)], [0.5, col], [1, shade(col, -0.36)]]), flat: true, layer: i }); if (i === 4) w.line(q.map((p) => [[0, 0, z + 0.4], p]), { stroke: shade(col, -0.28), width: 0.9, layer: i }); }
  w.box({ at: [0, 0, -58], size: [30, 30, 20], color: look.steel, layer: -1 });
  w.box({ at: [0, 9, -14], size: [13, 13, 24], color: look.char, layer: 5 }); w.box({ at: [0, 16, 8], size: [44, 16, 44], color: look.char, layer: 6 });
  const r = 7.6, C = [0, 0, 32], hex = range(6, (i) => polar(r * 0.965, (i / 6) * TAU));
  for (let q = -2; q <= 2; q++) for (let k = -2; k <= 2; k++) { if (Math.abs(q + k) > 2 || (!q && !k)) continue; w.extrude({ shape: hex, h: 2.4, axis: "y", at: add3(C, [q * 1.5 * r, 0, (k + q / 2) * Math.sqrt(3) * r]), color: shade(mix(look.foil, look.fire, 0.55), 0.12 - 0.05 * (k + 2) + 0.06 * hash(q * 7 + k, 5)), gloss: 0.8, edge: shade(look.foil, -0.55), layer: 7 }); }
  w.cylinder({ at: [0, 2, 32], r: 5, h: 10, axis: "y", turn: [["x", 180]], color: look.char, layer: 7 });
  for (const e of [[0, -3, 66], [-24, -3, 14], [24, -3, 14]]) w.line([e, [0, -72, 32]], { stroke: look.steel, thick: 1.4, layer: 9 }); w.cylinder({ at: [0, -73, 32], r: 4.4, h: 3, axis: "y", color: look.foil, layer: 10 });
}
