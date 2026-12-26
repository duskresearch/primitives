// Small pictures in the colors of the field, for convolution and diffusion. Each is a function of a place that gives a color in Lab.
// x runs from -1.2 to 1.2 and y from -1.5 to 1.5, down the page. tiles() reads one into a grid.
import { clamp, hash, lerp, noise2, range, smooth } from "../../engine/math.mjs";
import { lab, shade } from "../../engine/color.mjs";
import look from "./look.mjs";

const C = Object.fromEntries(["night", "plum", "rose", "clay", "spark", "bone", "edge", "smoke", "ground", "celadon", "brass", "flare"].map((k) => [k, lab(look[k])]));
C.deep = lab(shade(look.celadon, -0.62)); C.sea = lab(shade(look.celadon, -0.34)); C.wine = lab(shade(look.plum, -0.45)); C.leaf = lab(shade(look.celadon, -0.45)); C.rust = lab(shade(look.clay, -0.3));
const m = (a, b, t) => { t = clamp(t); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
const oval = (x, y, cx, cy, rx, ry) => Math.hypot((x - cx) / rx, (y - cy) / ry);
const tri = (x, y, a, b, c) => { const s = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]), d = [s(a, b), s(b, c), s(c, a)]; return d.every((v) => v >= 0) || d.every((v) => v <= 0); };

/** A pale cat, looking straight out of the dark. */
export const cat = ({ dx = 0, dy = 0, k = 1, tilt = 0 } = {}) => (X, Y) => {
  const c = Math.cos(tilt), n = Math.sin(tilt), x0 = (X - dx) / k, y0 = (Y - dy) / k, x = x0 * c + y0 * n, y = -x0 * n + y0 * c, ax = Math.abs(x);
  let q = m(m(C.night, C.edge, 0.25), m(C.plum, C.night, 0.55), (Y + 1.5) / 3);
  const fur = m(m(C.bone, C.flare, 0.35), m(C.bone, C.smoke, 0.45), 0.28 + 0.3 * x0 + 0.28 * y0);
  if (oval(x0, y0, 0, 2.0, 1.02, 1.42) < 1) q = m(fur, C.smoke, 0.24 + 0.4 * smooth((0.95 - y0) * 2.2));
  const ear = tri(ax, y, [0.86, -1.34], [0.97, -0.2], [0.2, -0.66]), head = oval(x, y, 0, 0, 1, 0.82) < 1;
  if (ear || head) q = fur;
  if (ear && !head && tri(ax, y, [0.8, -1.04], [0.84, -0.42], [0.44, -0.62])) q = m(C.rose, fur, 0.35);
  if (!head) return q;
  for (const s of [-1, 0, 1]) if (Math.abs(x - s * 0.2) < 0.055 && y < -0.42 + Math.abs(s) * -0.03 && y > -0.74) q = m(fur, C.clay, 0.62);
  const e = oval(ax, y, 0.43, -0.03, 0.25, 0.185); if (e < 1) q = C.edge; if (e < 0.82) q = m(C.celadon, C.spark, 0.25); if (e < 0.9 && oval(ax, y, 0.43, -0.03, 0.07, 0.18) < 1) q = C.edge;
  if (tri(x, y, [-0.13, 0.26], [0.13, 0.26], [0, 0.4])) q = m(C.rose, C.clay, 0.4);
  if (y > 0.38 && y < 0.56 && Math.abs(Math.hypot(ax - 0.13, y - 0.4) - 0.12) < 0.035) q = m(C.clay, C.night, 0.45);
  return q;
};
/** A full moon over a dark sea, with its light on the water. */
export const moon = ({ dx = 0, dy = 0, k = 1 } = {}) => (X, Y) => {
  const x = (X - dx) / k, y = (Y - dy) / k, H = 0.6, r = oval(x, y, -0.12, -0.5, 0.56, 0.56);
  if (Y < H) {
    let q = m(m(C.night, C.plum, 0.25), m(C.plum, C.rose, 0.6), smooth((Y + 1.5) / 2.1) ** 1.3); q = m(q, C.spark, 0.5 * Math.exp(-Math.max(0, r - 1) * 1.7));
    if (r < 1) { const sea = Math.max(...[[-0.34, -0.68, 0.2, 0.15], [-0.4, -0.42, 0.13, 0.19], [0.06, -0.62, 0.15, 0.1], [-0.02, -0.26, 0.11, 0.08]].map(([a, b, p, s]) => smooth((1.35 - oval(x, y, a, b, p, s)) * 1.6))); q = m(m(C.flare, C.spark, 0.24 + 0.22 * r ** 3), m(C.smoke, C.bone, 0.32), 0.7 * sea); }
    const hill = H - 0.34 * smooth((X - 0.35 - dx) / 0.8) - 0.05 * noise2(X * 5, 1, 8) * smooth((X - 0.35 - dx) / 0.3); return Y > hill ? m(C.night, C.edge, 0.55) : q;
  }
  const w = Y - H, glint = Math.exp(-(((x + 0.12) / (0.16 + w * 0.42)) ** 2)) * smooth((noise2(X * 2.4, Y * 11, 6) + 0.5) * 1.6);
  return m(m(m(C.plum, C.rose, 0.3), C.night, 0.35 + 0.7 * w), m(C.spark, C.flare, 0.3), clamp(glint * 1.1));
};
/** A sailing boat on green water, in the evening. */
export const boat = ({ dx = 0, dy = 0, k = 1 } = {}) => (X, Y) => {
  const x = (X - dx) / k, y = (Y - dy) / k, H = 0.62;
  let q = Y < H ? m(m(C.plum, C.rose, 0.35), m(C.rose, C.bone, 0.45), smooth((Y + 1.5) / 2.1)) : m(C.sea, C.deep, (Y - H) / 0.9);
  if (Y < H && oval(X, Y, -0.62 + dx * 0.4, -0.72, 0.27, 0.27) < 1) q = m(C.bone, C.flare, 0.3);
  if (Y >= H) { const v = noise2(X * 2.2 / (0.5 + Y - H), Y * 9, 3); q = m(q, C.bone, 0.34 * smooth((v - 0.12) * 2.4) * (1.35 - (Y - H))); if (Math.abs(x - 0.05) < 0.5 - (y - H) * 0.5 && y - H > 0.12) q = m(q, C.clay, 0.42 * smooth(noise2(X * 2, Y * 11, 8) * 2 + 0.8)); }
  const sag = 0.1 * Math.sin(clamp((y + 1.12) / 1.4) * Math.PI);
  if (x > 0.07 && tri(x - sag, y, [0.07, -1.16], [0.07, 0.3], [0.86, 0.3])) q = m(C.clay, C.rust, 0.6 * smooth(1 - x * 1.6) + (Math.abs(y + 0.32) < 0.045 || Math.abs(y - 0.02) < 0.045 ? 0.5 : 0));
  if (x < -0.02 && tri(x + sag * 0.6, y, [-0.02, -0.9], [-0.02, 0.3], [-0.68, 0.3])) q = m(C.bone, C.smoke, 0.35 * smooth((x + 0.7) * 1.4));
  if (Math.abs(x - 0.025) < 0.035 && y > -1.22 && y < 0.42) q = C.night;
  if (y > 0.4 && y < 0.72 && x > -0.82 + (y - 0.4) * 0.95 && x < 0.95 - (y - 0.4) * 0.7) q = y < 0.47 ? C.bone : m(C.night, C.wine, 0.4);
  return q;
};
/** Mountains with snow, and a low sun. */
export const peaks = ({ dx = 0, dy = 0, k = 1 } = {}) => (X, Y) => {
  const x = (X - dx) / k, y = (Y - dy) / k, ridge = (px, py, s, seed) => py + Math.abs(x - px) * s + 0.09 * noise2(x * 5, 1, seed);
  let q = m(m(C.celadon, C.plum, 0.35), m(C.bone, C.clay, 0.4), smooth((Y + 1.5) / 2.2));
  if (oval(x, y, 0.62, -0.62, 0.3, 0.3) < 1) q = m(C.clay, C.spark, 0.3);
  const a = Math.min(ridge(-0.28, -0.92, 1.25, 3), ridge(0.72, -0.1, 1, 4)); if (y > a) { q = x < -0.28 + 0.1 * noise2(y * 6, 2, 5) || (x > 0.45 && x < 0.72) ? C.smoke : C.plum; if (y < -0.42 + 0.17 * noise2(x * 7, 3, 6)) q = x < -0.27 ? C.bone : m(C.bone, C.smoke, 0.75); }
  const b = 0.45 + 0.16 * Math.sin(x * 2.4 + 0.6) + 0.05 * noise2(x * 7, 1, 7); if (y > b) q = m(C.leaf, C.deep, 0.2);
  const d = 0.92 - 0.2 * Math.sin(x * 1.9 - 0.4) - 0.16 * Math.max(0, 1 - Math.abs(((x * 4.6 + 40) % 1) - 0.5) * 3.2) * (0.6 + hash(Math.floor(x * 4.6 + 40), 3)); if (y > d) q = m(C.edge, C.deep, 0.4);
  return q;
};
/** Flowers in a green jug on a table. */
export const jug = ({ dx = 0, dy = 0, k = 1 } = {}) => (X, Y) => {
  const x = (X - dx) / k, y = (Y - dy) / k; let q = Y < 0.86 ? m(m(C.wine, C.plum, 0.5), C.night, 0.25 + 0.4 * smooth((X + 1.2) / 2.4)) : m(C.clay, C.rust, (Y - 0.86) * 0.8 + (X > dx ? 0.35 * smooth(1.4 - (X - dx)) : 0));
  const BL = [[0, -0.86, 0.35, "bone"], [-0.52, -0.5, 0.3, "rose"], [0.52, -0.55, 0.32, "clay"], [-0.22, -0.22, 0.24, "bone"], [0.3, -0.12, 0.22, "rose"]];
  for (const [a, b] of BL) { const t = clamp((y - b) / (0.35 - b)), sx = lerp(a, a * 0.12, t); if (y > b && y < 0.35 && Math.abs(x - sx) < 0.045) q = C.leaf; if (oval(x, y, a * 0.75 + 0.16, lerp(b, 0.3, 0.55), 0.18, 0.085) < 1) q = m(C.leaf, C.celadon, 0.3); }
  for (const [a, b, r, c] of BL) { const d = Math.hypot(x - a, y - b) / r, w = 0.86 + 0.14 * Math.cos(6 * Math.atan2(y - b, x - a)); if (d < w) q = m(C[c], c === "bone" ? C.smoke : C.wine, 0.45 * d ** 2 + 0.18 * (x - a > 0 ? 1 : 0)); if (d < 0.28) q = C.brass; }
  const r = y < 0.42 ? 0.24 - (0.42 - y) * -0.3 : 0.24 + 0.24 * Math.sin(clamp((y - 0.42) / 0.7) * 2.5); if (y > 0.24 && y < 1.1 && Math.abs(x) < r) q = m(m(C.celadon, C.bone, 0.3), C.deep, clamp(0.2 + (x / r) * 0.5) + (x / r < -0.75 ? 0.15 : 0)); if (Math.abs(oval(x, y, 0.4, 0.62, 0.2, 0.24) - 0.86) < 0.16 && x > 0.36) q = C.leaf;
  return q;
};
/** Reads a picture into a grid of tiles, each the average of nine places inside it: [[L, a, b], ...]. box is [x, y, width, height]. */
export const tiles = (f, cols, rows, [x, y, W, H] = [-1.2, -1.5, 2.4, 3], fine = 3) => ({ cols, rows, lab: range(cols * rows, (i) => { const s = [0, 0, 0], n = fine * fine; for (let j = 0; j < n; j++) { const c = f(x + (((i % cols) + ((j % fine) + 0.5) / fine) / cols) * W, y + ((Math.floor(i / cols) + (Math.floor(j / fine) + 0.5) / fine) / rows) * H); for (let e = 0; e < 3; e++) s[e] += c[e] / n; } return s; }) });
