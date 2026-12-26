// Satin: cloth hanging in folds with its shine worked out from the slope of its threads, a thread seen from the side with light bouncing off it, and the face of the weave.
import { add, clamp, hash, hit, lerp, mirror, mod, range, smooth, sub, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { R, cut, woven, yarn, yarns } from "./parts.mjs";

const Q = R * 2, arc = (c, up, a, b, n = 12) => range(n + 1, (k) => { const t = lerp(a, b, k / n) * (Math.PI / 2); return [c + Q * Math.sin(t), -up * Q * Math.cos(t)]; });

// ---- 1. The shine. A thread throws light at you when it lies square to the line halfway between the lamp and your eye. The more of it that lies flat, the more light goes the same way.
const SHARP = 30, HILL = range(9, (k) => Math.asin(lerp(-0.96, 0.96, k / 8))); // slopes along one hill of yarn, evenly spaced as seen from above
const FLAT = 36 / 60; // over four threads: 36 flat, and 12 of slope at each end
const glint = (tx, tz, h) => (1 - (tx * h[0] + tz * h[2]) ** 2) ** (SHARP / 2);
/** How bright a cloth looks where it runs in the direction (tx, tz). satin: 1 for satin, 0 for plain weave. h: halfway between lamp and eye. */
export function shine(tx, tz, h, satin) { let hills = 0; for (const a of HILL) { const c = Math.cos(a), s = Math.sin(a); hills += glint(tx * c - tz * s, tz * c + tx * s, h) / HILL.length; } return satin ? FLAT * glint(tx, tz, h) + (1 - FLAT) * hills : hills; }

// ---- 2. Cloth hanging in folds. u runs across it (0 to 1), y down. x never has to run one way only: the folds may tuck under each other.
export const HANG = { x0: -170, x1: 1070, top: -440, hem: 420 }, FOLDS = 9.6, NU = 780;
function fold(u, y) {
  const v = clamp((y + 200) / (HANG.hem + 200)), f = u * FOLDS + 0.3 * wobble(u * 6.1, 3) + 0.13 * smooth(8 * Math.min(u, 1 - u)) * wobble(u * 4 + v * 1.5, 7), a = f * Math.PI * 2, k = Math.floor(f), t = smooth(f - k), deep = lerp(20, 46, smooth(v)) * lerp(0.66 + 0.68 * hash(k, 8), 0.66 + 0.68 * hash(k + 1, 8), t), w = (HANG.x1 - HANG.x0) / FOLDS;
  return [lerp(HANG.x0, HANG.x1, u) + w * lerp(0.05, 0.17, smooth(v)) * Math.sin(2 * a) + 10 * Math.sin(v * 2.1 + u * 5), deep * Math.cos(a) + 9 * Math.cos(a * 0.5 + 1)];
}
const LEVELS = [0, 0.27, 0.38, 0.5, 0.62, 0.74, 0.87, 1], END = LEVELS.length - 1, ys = LEVELS.map((v) => lerp(HANG.top, HANG.hem, v));
// where to cut the cloth into strips: finest where it turns, because that is where the shine changes, and coarse where it is folded out of sight
const U = (() => { const n = 6000, sum = [0], p = range(n + 2, (i) => fold(i / n, 300)); for (let i = 0; i < n; i++) { const d = sub(p[i + 1], p[i]), e = sub(p[i + 2], p[i + 1]); sum.push(sum[i] + (d[0] > 0 ? 1 : 0.3) * (Math.abs(d[0]) + 16 * Math.abs(Math.atan2(d[0] * e[1] - d[1] * e[0], d[0] * e[0] + d[1] * e[1])))); } let i = 0; return range(NU + 1, (k) => { const want = (sum[n] * k) / NU; while (i < n - 1 && sum[i + 1] < want) i++; return clamp((i + (want - sum[i]) / (sum[i + 1] - sum[i] || 1)) / n); }); })();
const at = ys.map((y) => U.map((u) => fold(u, y))), P = (k, m) => [at[m][k][0], ys[m] + at[m][k][1] * 0.2 + (m === END ? 5 * wobble(U[k] * 7, 5) : 0)], back = (n) => range(NU / n, (k) => k * n).sort((a, b) => at[4][a][1] + at[4][a + n][1] - at[4][b][1] - at[4][b + n][1]), fine = back(1), broad = back(2); // painted from the back to the front
// where a fold turns out of sight: its edge, followed from the hem up to where the fold opens
const turns = ys.map((_, m) => range(NU - 1, (k) => k + 1).filter((k) => (at[m][k + 1][0] - at[m][k][0]) * (at[m][k][0] - at[m][k - 1][0]) < 0)), edges = new Map();
for (const k0 of turns[END]) {
  const run = [k0]; for (let m = END - 1; m >= 0; m--) { const was = run.at(-1), k = turns[m].reduce((a, b) => (Math.abs(b - was) < Math.abs(a - was) ? b : a), Infinity); if (Math.abs(k - was) > 16) break; run.push(k); }
  const mid = run[Math.min(run.length - 1, END - 4)], z = (k) => at[4][clamp(k, 0, NU)][1], after = 2 * Math.floor(clamp(mid + (z(mid + 8) > z(mid - 8) ? 5 : -6), 0, NU - 2) / 2); // drawn once the front of the fold is there
  if (run.length > 1) edges.set(after, [...(edges.get(after) ?? []), run.map((k, i) => P(k, END - i))]);
}
/** split: where satin starts, from 0 (all satin) to 1 (all plain weave). lamp: [x, y, z]. v: what the reader sees, measured on the cloth. */
export function drape(g, look, { split = 0, lamp = [150, -120, 420], v = g.env.view }) {
  if (HANG.hem + 40 < v[1]) return;
  const { top, hem } = HANG, Y = look.yarn, tones = [mix(shade(Y, -0.42), look.ink, 0.3), shade(Y, -0.24), Y, shade(Y, 0.24), shade(Y, 0.5), shade(Y, 0.74), mix(shade(Y, 0.92), look.wool, 0.7)];
  const near = clamp((1 / g.px - 2.1) / 0.8), edge = look.edge, n = g.px > 0.72 ? 2 : 1;
  const l = P(0, END)[0], r = P(NU, END)[0]; g.poly([[l + 6, hem - 30], [r - 6, hem - 30], [r - 6, hem + 6], [r - 60, hem + 32], [l + 60, hem + 32], [l + 6, hem + 6]], { fill: g.linear([0, hem - 4], [0, hem + 32], [[0, alpha(look.shadow, 0.34)], [1, alpha(look.shadow, 0)]]) });
  const seam = Math.round(U.findIndex((u) => u >= split) / n) * n;
  for (const k of n > 1 ? broad : fine) {
    const x = P(k, END)[0]; if (x < v[0] - 90 || x > v[2] + 90) continue;
    const satin = k >= seam, stops = ys.map((y, m) => {
      const [x0, z0] = at[m][k], [x1, z1] = at[m][k + n], l = Math.hypot(x1 - x0, z1 - z0) || 1, s = x1 < x0 ? -1 : 1, tx = (s * (x1 - x0)) / l, tz = (s * (z1 - z0)) / l, L = [lamp[0] - x0, lamp[1] - y, lamp[2] - z0], d = Math.hypot(...L), h = [L[0] / d, L[1] / d, L[2] / d + 1], q = Math.hypot(...h);
      const power = 1.5 / (1 + (d / 700) ** 2), face = Math.max(0, (-tz * L[0] + tx * L[2]) / d), open = clamp(0.62 + z0 / 80, 0.2, 1);
      return [LEVELS[m], ramp(tones, open * (0.1 + 0.44 * face * power) + 0.92 * shine(tx, tz, h.map((c) => c / q), satin) * power * lerp(0.3, 1, open))];
    });
    const e = 0.45 * g.px, a = [], b = []; for (let m = 0; m <= END; m++) { const p = P(k, m), q = P(k + n, m), w = q[0] < p[0] ? -e : e; a.push([p[0] - w, p[1]]); b.push([q[0] + w, q[1]]); }
    g.poly([...a, ...b.reverse()], { fill: g.linear([0, top], [0, hem], stops) }); b.reverse();
    if (near > 0) { // close up: the threads themselves, running around the folds
      const rows = []; for (let y = hem - 4 - (satin ? 0 : 2 * (Math.floor(k / 3) % 2)); y > Math.max(top, v[1] - 20); y -= 4) { let m = 0; while (m < END - 1 && ys[m + 1] < y) m++; const t = (y - ys[m]) / (ys[m + 1] - ys[m]); if (!satin || mod(Math.floor(k / 3) - 2 * Math.round((hem - y) / 4), 5) || k % 3) rows.push([[lerp(a[m][0], a[m + 1][0], t), lerp(a[m][1], a[m + 1][1], t)], [lerp(b[m][0], b[m + 1][0], t), lerp(b[m][1], b[m + 1][1], t)]]); }
      g.line(rows, { stroke: tones[0], width: 0.8, alpha: near * (satin ? 0.2 : 0.34), cap: "butt" });
    }
    g.line([a[END], b[END]], { stroke: edge, width: 1.5 }); if (k % 8 < 5) g.line([[a[END][0], a[END][1] - 10], [b[END][0], b[END][1] - 10]], { stroke: tones[0], width: 1.1, alpha: 0.8 });
    for (const line of edges.get(k) ?? []) { const y = line.at(-1)[1]; g.line(line, { stroke: g.linear([0, y], [0, y + 130], [[0, alpha(look.edge, 0)], [1, alpha(look.edge, 0.6)]]), width: 1.1, cap: "butt" }); }
    if (k === 0 || k === NU - n) g.line(k ? b : a, { stroke: edge, width: 1.3 });
    if (split > 0.004 && split < 0.996 && k === seam) g.line(a, { stroke: look.wool, width: 1.8, dash: [6, 4] });
  }
}

// ---- 3. One blue thread seen from the side, over and under the cut ends of the others, with light falling on it.
export const SIDE = { plain: [330, 250], satin: [560, 455] };
/** reach: how long the light is drawn. Longer on an upright phone, where there is more room above the thread. */
export function side(g, look, satin, x0, x1, light, reach = 1) {
  const [ox, oy] = satin ? SIDE.satin : SIDE.plain, per = satin ? 84 : 48, a = Math.floor((x0 - ox) / per) - 1, b = Math.ceil((x1 - ox) / per) + 1, pts = [], ends = [];
  for (let n = a; n < b; n++) { const x = ox + n * per; if (satin) { pts.push(...arc(x, 1, -1, 0), ...arc(x + 36, 1, 0, 1), ...arc(x + 60, -1, -1, 1)); ends.push(x, x + 12, x + 24, x + 36, x + 60); } else { pts.push(...arc(x, 1, -1, 1), ...arc(x + 24, -1, -1, 1)); ends.push(x, x + 24); } }
  const path = pts.map(([x, y]) => [x, y + oy]).filter((p, i, q) => !i || Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) > 0.02);
  const long = path.reduce((l, p, i) => (i ? l + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0), 0) / (b - a);
  yarn(g, look, path, { color: look.yarn, shadow: 5, fuzz: 0.5, start: a * long }); // the twist stays put while the page moves along it
  for (const x of ends) cut(g, look, [x, oy], R * 0.97, look.wool);
  if (light <= 0) return;
  // what the light can hit: the upper side of the blue thread, and the pale ends
  const skin = path.map((p, i) => { const t = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)])); return add(p, [t[1], -t[0]], R); }), walls = range(skin.length - 1, (i) => [skin[i], skin[i + 1]]);
  for (const x of ends) range(10, (k) => walls.push([[x + R * Math.cos(-Math.PI + (k * Math.PI) / 10), oy + R * Math.sin(-Math.PI + (k * Math.PI) / 10)], [x + R * Math.cos(-Math.PI + ((k + 1) * Math.PI) / 10), oy + R * Math.sin(-Math.PI + ((k + 1) * Math.PI) / 10)]]));
  const d = unit([0.5, 1]), first = (o, dir) => { let best = null; for (const [p, q] of walls) { if (Math.min(p[0], q[0]) > o[0] + 400) continue; const t = hit(o, dir, p, q), s = typeof t === "number" ? t : t?.t; if (s > 0.05 && (!best || s < best.s)) best = { s, p, q }; } return best; };
  const into = [], out = [], gap = 7.4;
  for (let x = Math.floor(x0 / gap) * gap - 60; x < x1 + 10; x += gap) {
    let o = [x, oy - 100], dir = d; const run = [o];
    for (let k = 0; k < 3; k++) { const h = first(o, dir); if (!h) break; const p = add(o, dir, h.s), t = unit(sub(h.q, h.p)); let n = [t[1], -t[0]]; if (n[0] * dir[0] + n[1] * dir[1] > 0) n = [-n[0], -n[1]]; run.push(p); dir = unit(mirror(dir, n)); o = add(p, n, 0.02); }
    if (run.length < 2) continue; into.push([add(run[1], d, -lerp(0, 56 * reach, clamp(light * 1.6))), run[1]]); if (light > 0.5 && dir[1] < -0.05) out.push([run.at(-1), add(run.at(-1), dir, 42 * reach * clamp(light * 2 - 1)), run.length > 2 ? 0.4 : 1]);
  }
  g.line(into, { stroke: look.wool, width: 2.2, alpha: 0.95 }); for (const [p, q, a] of out) if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 4) g.arrow(p, q, { stroke: mix(look.ochre, look.madder, 0.16), width: 2.4, alpha: a });
}

// ---- 4. The face: blue over four, under one, all in one piece of cloth. In the upper rows the dip moves over one thread from row to row, in the lower rows two.
export const FACE = { mid: [600, 900], rot: -0.2, at: [-120, -167.5], cols: 17, rows: 26, half: 13, gx: 15, gy: 13.4 };
const dip = (r) => 2 + (r < FACE.half ? 2 * r : r + FACE.half - 1); // r counts up from the lowest row
/** The parts of a white thread that can be seen: both loose ends, and each place where the blue dips under it. The rest is covered, so it isn't drawn.
 *  Each part ends out of sight under the next blue thread, at an odd length, because yarns() can miss a crossing that falls on one of its steps. */
const seen = (pts, i) => {
  const { at, rows, gy } = FACE, Y = (j) => at[1] + j * gy, up = range(rows, (j) => j).filter((j) => mod(i - dip(rows - 1 - j), 5) === 0), first = up[0] === 0, last = up.at(-1) === rows - 1;
  const part = (y0, y1) => { const p = pts.filter((q) => q[1] > y0 && q[1] < y1), x = p[0][0]; return [...(y0 > -1e3 ? [[x, y0, p[0][2]]] : []), ...p, ...(y1 < 1e3 ? [[x, y1, p.at(-1)[2]]] : [])]; };
  return [part(-1e4, Y(0) + gy * (first ? 1.413 : 0.413)), ...up.filter((j) => j > 0 && j < rows - 1).map((j) => part(Y(j) - gy * 1.271, Y(j) + gy * 1.413)), part(Y(rows - 1) - gy * (last ? 1.271 : 0.271), 1e4)];
};
let kept;
export function face(g, look) {
  if (!kept) { const { at, cols, rows, gx, gy } = FACE, w = woven({ cols, rows, over: (i, j) => mod(i - dip(rows - 1 - j), 5) !== 0, at, gapX: gx, gapY: gy, side: 40, head: 150, foot: 150, lift: 0.95 }); kept = [...w.warps.flatMap((pts, i) => seen(pts, i).map((p) => ({ pts: p, color: look.wool, start: i * 9 + p[0][1] - pts[0][1], fuzz: 0.5 }))), ...w.wefts.map((pts, j) => ({ pts, color: look.yarn, start: j * 23, r: 6.6, fuzz: 0.6 }))]; }
  yarns(g, look, kept, { shadow: 6 });
}
/** Lines through the dips of the upper rows, where they fall one beside the next. t: how far each one has been drawn. */
export const lines = (t) => [-21, -16, -11, -6, -1].map((c, m) => { const { at, cols, rows, half, gx, gy } = FACE, p = (r) => [at[0] + (r + c) * gx, at[1] + (rows - 1 - r) * gy], a = p(Math.max(half, -c) - 0.5), b = p(Math.min(rows - 1, cols - 1 - c) + 0.5), k = smooth(clamp(t * 1.8 - (4 - m) * 0.2)); return [a, [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]]; });
