// What only this page draws: one pair of cherries kept in two ways, and the compass. y grows downward, light comes from the upper left.
// The pair is mirrored about x = 0. Left of it is a drawing, five flat shapes. Right of it is a photograph, a grid of colors.
import { P, add, clamp, cubic, dist, hash, lerp, noise2, perp, polar, range, smooth, sub, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { SANS } from "../../engine/draw.mjs";
import look from "./look.mjs";
import { sheet } from "./parts.mjs";

/** Radius of a cherry, and how far its middle is from the line between the two halves. */
export const R = 92, CX = 96, CY = 96;
/** The photograph: W x H units, from the middle line to the right, starting at TOP. */
export const W = 240, H = 480, TOP = -252;
/** Four pixels always meet here, as long as there is an even number across. The one to the lower left can be pulled. */
export const PULL = [120, 108];
const KNOT = [0, -196], STEM = cubic(KNOT, [10, -118], [92, -76], [CX, 28], 36);
const ink = (a, b) => "#" + [1, 3, 5].map((i) => Math.round((parseInt(a.slice(i, i + 2), 16) * parseInt(b.slice(i, i + 2), 16)) / 255).toString(16).padStart(2, "0")).join("");
export const GREEN = mix(ink(look.cyan, look.yellow), look.yellow, 0.14); // cyan printed over yellow

// ---- the leaf: t runs along it from the knot, s across it
const LA = [10, -190], LB = [204, -142], LL = dist(LA, LB), LU = unit(sub(LB, LA)), LV = [-LU[1], LU[0]];
const half = (t) => 230 * clamp(t) ** 1.08 * (1 - clamp(t)) ** 1.3, bow = (t) => -16 * Math.sin(Math.PI * t);
const leafAt = (t, s) => add(add(LA, LU, LL * t), LV, bow(t) + s);
const EDGE = [...range(41, (i) => leafAt(i / 40, -half(i / 40))), ...range(39, (i) => leafAt(1 - (i + 1) / 40, half(1 - (i + 1) / 40)))];

// ==== THE PHOTOGRAPH ==============================================================================================
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const lit = (hex) => [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255)), go = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const STEP = 2; // how finely the camera samples the scene, in units
const C = { paper: lit(look.paper), cast: lit(mix(look.paper, look.shadow, 0.62)), glint: lit(shade(look.paper, 0.7)), deep: lit(shade(look.red, -0.72)), dim: lit(shade(look.red, -0.34)), red: lit(shade(look.red, 0.02)), warm: lit(shade(look.red, 0.26)), pit: lit(shade(look.black, -0.3)), g0: lit(shade(GREEN, 0.34)), g1: lit(GREEN), g2: lit(shade(GREEN, -0.5)), vein: lit(shade(GREEN, 0.62)), s0: lit(shade(mix(GREEN, look.yellow, 0.4), 0.2)), s1: lit(shade(mix(GREEN, look.black, 0.45), -0.3)) };
const LX = -0.471, LY = -0.565, LZ = 0.677; // where the light comes from
const cover = (d) => clamp(d / STEP + 0.5); // d: how far inside an edge the sample lies
/** What the camera sees at one point: red, green and blue light. */
function seen(x, y) {
  let c = C.paper;
  const px = x - LA[0], py = y - LA[1], t = (px * LU[0] + py * LU[1]) / LL;
  if (y > -20) {
    const dx = (x - CX) / R, up = (y - CY) / R, dy = up < 0 ? up / (1 - 0.07 * Math.exp(-((dx / 0.3) ** 2))) : up, d = Math.hypot(dx, dy), on = cover((1 - d) * R);
    if (on < 1) c = go(c, C.cast, 0.5 * smooth(1 - (Math.hypot(x - CX - 13, y - CY - 20) - R + 8) / 34)); // its shadow on the paper
    if (on > 0) { // a ball with a window reflected in it
      const nz = Math.sqrt(Math.max(0, 1 - d * d)), l = clamp(dx * LX + dy * LY + nz * LZ), u = dx / (nz + 1e-4) + 0.4313, v = dy / (nz + 1e-4) + 0.5097;
      let q = l < 0.42 ? go(C.deep, C.dim, smooth(l / 0.42)) : go(C.dim, l > 0.86 ? go(C.red, C.warm, (l - 0.86) / 0.14) : C.red, smooth((l - 0.42) / 0.44));
      q = go(q, C.warm, 0.5 * smooth((d - 0.84) / 0.16) * smooth((dx * 0.6 + dy * 0.8 - 0.1) / 0.8)); // light bounced off the paper
      q = go(q, C.deep, 0.16 * smooth(noise2(x * 0.09, y * 0.05) * 2)); // no two spots are the same red
      if (hash(Math.floor(x / 3.1), Math.floor(y / 3.1)) > 0.93) q = go(q, C.warm, 0.24 * l);
      q = go(q, C.pit, 0.82 * Math.exp(-((dx / 0.3) ** 2) - (((dy + 0.84) / 0.13) ** 2)));
      const pane = smooth((0.25 - Math.abs(u)) / 0.05) * smooth((0.27 - Math.abs(v)) / 0.05), bar = 1 - 0.72 * Math.max(smooth((0.035 - Math.abs(u)) / 0.02), smooth((0.035 - Math.abs(v)) / 0.02));
      c = go(c, go(q, C.glint, 0.94 * pane * bar), on);
    }
  } else if (y < -60) {
    const s = px * LV[0] + py * LV[1] - bow(t), t2 = ((px - 9) * LU[0] + (py - 13) * LU[1]) / LL, s2 = (px - 9) * LV[0] + (py - 13) * LV[1] - bow(t2);
    if (t2 > -0.05 && t2 < 1.05) c = go(c, C.cast, 0.4 * smooth((half(t2) + 5 - Math.abs(s2)) / 13));
    if (t > 0 && t < 1) { // the leaf, with teeth along its edge
      const w = half(t) * (1 + 0.06 * (((t * 17) % 1) - 0.5)), k = Math.abs(s) / w, on = cover(w - Math.abs(s));
      if (on > 0) { const rib = Math.abs((((t * 7.5 - Math.abs(s) * 0.03) % 1) + 1) % 1 - 0.5); let q = s < 0 ? go(C.g0, C.g1, k) : go(C.g1, C.g2, 0.35 + 0.65 * k); q = go(q, C.vein, Math.abs(s) < 1.7 ? 0.75 : 0.42 * smooth((0.075 - rib) / 0.05) * Math.max(0, 1 - k * 0.6)); c = go(c, go(q, C.g2, 0.2 * noise2(x * 0.07, y * 0.07)), on); }
    }
  }
  // the stem in front, thicker at both ends
  if (y < 36 && x < CX + 12) {
    let best = 1e9, side = 1, along = 0;
    for (let i = 1; i < STEM.length; i++) { const a = STEM[i - 1], b = STEM[i]; if (Math.abs(a[1] - y) > 16) continue; const ux = b[0] - a[0], uy = b[1] - a[1], q = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy)), ex = x - a[0] - ux * q, ey = y - a[1] - uy * q, e = Math.hypot(ex, ey); if (e < best) { best = e; side = Math.sign(ex * uy - ey * ux) || 1; along = (i - 1 + q) / (STEM.length - 1); } }
    const w = 4.2 + 5 * Math.exp(-((along / 0.045) ** 2)) + 1.6 * smooth((along - 0.93) / 0.07), on = cover(w - best);
    if (on > 0) c = go(c, go(C.s0, C.s1, smooth(0.5 + (side * best) / w / 1.7)), on);
  }
  return c;
}
// Running totals, so the average color of any square is four look-ups away
let totals;
const NX = W / STEP, NY = H / STEP, wide = NX + 1;
const table = () => (totals ??= (() => { const out = [0, 1, 2].map(() => new Float64Array(wide * (NY + 1))); for (let j = 0; j < NY; j++) { const run = [0, 0, 0]; for (let i = 0; i < NX; i++) { const c = seen((i + 0.5) * STEP, TOP + (j + 0.5) * STEP); for (let k = 0; k < 3; k++) { run[k] += c[k]; out[k][(j + 1) * wide + i + 1] = out[k][j * wide + i + 1] + run[k]; } } } return out; })());
const total = (t, x, y) => { const i = Math.min(NX - 1, Math.floor(x)), j = Math.min(NY - 1, Math.floor(y)), u = x - i, v = y - j, k = j * wide + i; return (t[k] * (1 - u) + t[k + 1] * u) * (1 - v) + (t[k + wide] * (1 - u) + t[k + wide + 1] * u) * v; };
const kept = new Map();
/** The photograph as a list: n pixels across and 2n down, row after row. Each is { fill, num: [red, green, blue], on: a color that reads on it }. */
export function list(n) {
  if (!kept.has(n)) {
    const q = NX / n, T = table();
    kept.set(n, range(2 * n * n, (i) => { const x = (i % n) * q, y = Math.floor(i / n) * q, num = T.map((t) => Math.round(255 * gam(clamp((total(t, x + q, y + q) - total(t, x, y + q) - total(t, x + q, y) + total(t, x, y)) / (q * q))))), fill = "#" + num.map((v) => v.toString(16).padStart(2, "0")).join(""); return { fill, num, on: num[0] * 0.3 + num[1] * 0.59 + num[2] * 0.11 > 128 ? look.ink : look.paper }; }));
  }
  return kept.get(n);
}
/** Where a point of the pair sits when the pair is k times its size. The needle of the compass stays put. */
export const sized = (p, k) => [-CX + (p[0] + CX) * k, CY + (p[1] - CY) * k];
/** The photograph. n: pixels across, k: size, dx: how far it has slid to the right, open: 0 edge to edge, 1 with the page showing between them,
 *  nums: 0-1, the three numbers of each pixel. */
export function photo(g, { n = 40, k = 1, dx = 0, open = 0, nums = 0 }) {
  const all = list(n), q = (W / n) * k, [x0, y0] = add(sized([0, TOP], k), [dx, 0]), [a, b, c, d] = g.env.view, on = q / g.px, e = open * q * 0.05 - (1 - open) * 0.35 * g.px;
  const cols = [Math.max(0, Math.floor((a - x0) / q)), Math.min(n - 1, Math.floor((c - x0) / q))], rows = [Math.max(0, Math.floor((b - y0) / q)), Math.min(2 * n - 1, Math.floor((d - y0) / q))];
  const each = (fn) => { for (let j = rows[0]; j <= rows[1]; j++) for (let i = cols[0]; i <= cols[1]; i++) fn(all[j * n + i], x0 + i * q, y0 + j * q, i, j); };
  if (open > 0.02 && on > 16) each((t, x, y) => g.rect(x + e + q * 0.03 * open, y + e + q * 0.055 * open, q - 2 * e, q - 2 * e, { fill: look.shadow, alpha: 0.3 * open }));
  each((t, x, y) => g.rect(x + e, y + e, q - 2 * e, q - 2 * e, { fill: t.fill }));
  if (on > 24 && open > 0.02) each((t, x, y) => g.line([[x + e, y + q - e], [x + e, y + e], [x + q - e, y + e]], { stroke: shade(t.fill, 0.5), width: 1, alpha: 0.5 * open, cap: "butt" }));
  if (nums > 0.01 && on > 44) { const z = Math.min(q, 112 * g.px); each((t, x, y, i, j) => { const f = clamp(nums * 2.4 - hash(i, j) * 1.2); if (f > 0.01) for (let m = 0; m < 3; m++) g.type("RGB"[m], [x + z * 0.17, y + z * (0.29 + 0.22 * m)], z * 0.125, { font: SANS, weight: 640, fill: t.on, anchor: "left", alpha: 0.66 * f }).type(String(t.num[m]), [x + z * 0.84, y + z * (0.29 + 0.22 * m)], z * 0.2, { font: SANS, weight: 560, fill: t.on, anchor: "right", alpha: f }); }); }
  return g;
}
/** The one pixel that can be pulled, outlined. */
export const marked = (g, n, k, a) => { const q = (W / n) * k, [x, y] = sized([PULL[0] - W / n, PULL[1]], k); return g.rect(x, y, q, q, { stroke: look.edge, width: 4.4, alpha: 0.55 * a, join: "miter" }).rect(x, y, q, q, { stroke: look.paper, width: 2, alpha: a, join: "miter" }); };

// ==== THE DRAWING =================================================================================================
const flip = (pts) => pts.map(([x, y]) => [-x, y]);
const LEAF = flip(EDGE), VEIN = flip(range(21, (i) => leafAt(0.03 + 0.86 * (i / 20), 0))), STALK = flip(STEM), C0 = [-CX, CY];
const SHINE = range(25, (i) => polar(R * 0.68, lerp(-2.78, -1.92, i / 24), C0));
/** The five shapes, back to front. mid: its middle, to: where the middle goes when the drawing is taken apart (up: the same on a phone), order: how it is written down, by: where that is written. */
const SHAPES = [
  { mid: [-107, -178], to: [-296, -44], up: [-98, -294], rot: -0.05, order: "two curves, filled with green", by: [-296, 22], draw: (g, k) => g.poly(LEAF, { fill: k ?? GREEN }) },
  { mid: [-101, -178], to: [-312, 58], up: [-98, -206], rot: -0.08, order: "one line, 3 wide", by: [-300, 88], draw: (g, k) => g.line(VEIN, { stroke: k ?? shade(GREEN, -0.42), thick: 3 }) },
  { mid: [-48, -84], to: [-243, 116], up: [-142, -84], rot: 0.05, order: "one line, 9 wide", by: [-250, 204], draw: (g, k) => g.line(STALK, { stroke: k ?? look.enamel, thick: 9 }) },
  { mid: C0, to: C0, up: C0, rot: 0, order: "one circle, 92 from the middle to the rim, red", by: [-CX, 204], draw: (g, k) => g.circle(C0, R, { fill: k ?? look.red }) },
  { mid: [-146, 60], to: [-352, 132], up: [-196, -100], rot: -0.12, order: "one line, 14 wide", by: [-352, 182], draw: (g, k) => g.line(SHINE, { stroke: k ?? "#fff6ea", thick: R * 0.15 }) },
];
/** The drawing. k: size, apart: 0 together to 1 laid out piece by piece, orders: 0-1 what the list says about each piece. */
export function drawing(g, { k = 1, apart = 0, orders = 0, tall = false }) {
  g.with({ at: sized([0, 0], k), scale: k }, () => SHAPES.forEach((s, i) => {
    const u = smooth(clamp(apart * 1.7 - (SHAPES.length - 1 - i) * 0.17)), at = P(s.mid, tall ? s.up : s.to, u);
    g.with({ at, rot: s.rot * u }, () => g.with({ at: [-s.mid[0], -s.mid[1]] }, () => { if (u > 0.01 && s.to !== s.mid) g.with({ at: [2.2 * u, 3.6 * u], alpha: 0.2 }, () => s.draw(g, look.shadow)); s.draw(g); }));
  }));
  if (orders > 0.01) SHAPES.forEach((s, i) => { if (s.mid === s.to || (!tall && (g.px < 0.9 || i < 2))) g.label(s.order, s.by, { size: 16, serif: true, italic: true, alpha: clamp(orders * 3 - 1.4 - i * 0.12) }); });
  return g;
}

// ==== THE WRAPPING PAPER ==========================================================================================
// The photograph once more, this time as the small picture it is: 40 pixels by 80, each kept 6 dots wide so that it shrinks cleanly
let small;
const print = () => (small ??= (() => { if (typeof OffscreenCanvas === "undefined") return false; const c = new OffscreenCanvas(40, 80), x = c.getContext("2d"), d = x.createImageData(40, 80); list(40).forEach(({ num }, i) => d.data.set([...num, 255], i * 4)); x.putImageData(d, 0, 0); const big = new OffscreenCanvas(240, 480), y = big.getContext("2d"); y.imageSmoothingEnabled = false; y.drawImage(c, 0, 0, 240, 480); return big; })());
/** The pair again and again on a sheet that lies on a green table. u: 0 every other pair is off the page, 1 the whole pattern. The pair in the middle is drawn by the page itself. */
export function wrapping(g, u, tall) {
  const m = 1 + 0.9 * (1 - u), [a, b, c, d] = g.env.view, far = 900, x0 = tall ? a - far : -1580, y1 = tall ? 1530 : d + far, y0 = b - far, x1 = c + far;
  if (x0 > a || y1 < d) { g.flood(look.enamel); sheet(g, look, x0, y0, x1 - x0, y1 - y0, { color: look.ground, lift: 1 }); }
  g.with({ clip: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] }, () => {
    for (let i = -6; i <= 6; i++) for (let j = -7; j <= 7; j++) { // every second column hangs half a step lower
      const at = [i * 640 * m, (j + (i % 2 ? 0.5 : 0)) * 620 * m]; if ((!i && !j) || at[0] + W < a || at[0] - W > c || at[1] + H / 2 < b || at[1] + TOP > d) continue;
      g.with({ at }, () => { drawing(g, {}); const p = print(); if (!p) return photo(g, { n: 6 }); const x = g.ctx; x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(p, 0, TOP, W, H); x.restore(); });
    }
  });
  return g;
}

// ==== THE COMPASS =================================================================================================
const steel = mix(look.black, look.paper, 0.52);
/** A drawing compass standing on the page. c: where the needle stands, tip: where the pen touches, leg: length of a leg, s: size of its fittings,
 *  lift: 0 on the page, 1 out of sight above it. */
export function compass(g, { c, tip, leg = 196, s = 1, lift = 0 }) {
  const b = look.brass, span = dist(c, tip), h = Math.sqrt(Math.max(1, leg * leg - (span * span) / 4)), mid = P(c, tip, 0.5), air = [0, -lift * 520], hinge = add(add(mid, [0, -h * 0.9]), air), fall = add(mid, [h * 0.36, h * 0.42]);
  if (lift > 0.995) return g;
  for (let w = 25; w > 3; w -= 1.8) g.line([[c, fall], [tip, fall]], { stroke: look.shadow, thick: w * s, alpha: 0.024 * (1 - lift) });
  const limb = (foot, pen) => {
    const to = add(foot, air), D = dist(hinge, to), u = unit(sub(to, hinge)), n = perp(u), side = n[0] * -0.64 + n[1] * -0.77 > 0 ? 1 : -1, end = pen ? 64 * s : 38 * s, L = D - end;
    const across = (w, color) => g.linear([0, side * w], [0, -side * w], [[0, shade(color, 0.42)], [0.22, shade(color, 0.62)], [0.42, shade(color, 0.08)], [1, shade(color, -0.42)]]);
    g.with({ at: hinge, rot: Math.atan2(u[1], u[0]) }, () => {
      const bar = (x0, w0, x1, w1, color, o = {}) => g.poly([[x0, -w0], [x1, -w1], [x1, w1], [x0, w0]], { fill: across(Math.max(w0, w1), color), stroke: look.edge, width: 1.2, ...o });
      if (pen) { // two steel blades with ink between them
        const q = (t) => lerp(L + 4 * s, D, t), shape = through([[0, 3.6], [0.12, 5.2], [0.36, 6], [0.62, 4.6], [0.84, 2.2], [1, 0.3]], 7), drop = through([[0.6, 0], [0.7, 1], [0.82, 1.45], [0.93, 0.95], [1, 0]], 6);
        g.poly([...shape.map(([t, w]) => [q(t), -w * s]), ...shape.toReversed().map(([t, w]) => [q(t), w * s])], { fill: across(6 * s, steel), stroke: look.edge, width: 1.2 });
        g.line([[q(0.2), 0], [q(0.99), 0]], { stroke: look.edge, thick: 1.1 * s }).poly([...drop.map(([t, w]) => [q(t), -w * s]), ...drop.toReversed().map(([t, w]) => [q(t), w * s])], { fill: look.red });
        g.rect(q(0.3) - 4 * s, -10.5 * s, 8 * s, 21 * s, { r: 1.6 * s, fill: across(10 * s, b), stroke: look.edge, width: 1.1 }).line(range(3, (i) => [[q(0.3) - (2 - 2 * i) * s, -9.4 * s], [q(0.3) - (2 - 2 * i) * s, 9.4 * s]]), { stroke: look.edge, width: 0.8, alpha: 0.5, cap: "butt" });
      } else g.poly([[L, -2.5 * s], [D - 9 * s, -1.6 * s], [D, 0], [D - 9 * s, 1.6 * s], [L, 2.5 * s]], { fill: across(2.5 * s, steel), stroke: look.edge, width: 1.1 });
      bar(0, 8 * s, L, 5.2 * s, b);
      g.line([[16 * s, 0], [L - 12 * s, 0]], { stroke: shade(b, -0.5), thick: 1.5 * s, alpha: 0.8 }).line([[16 * s, side * -1 * s], [L - 12 * s, side * -1 * s]], { stroke: shade(b, 0.6), thick: 0.6 * s });
      bar(L - 4 * s, 6.8 * s, L + 5 * s, 6.8 * s, b); g.line([[L, -6.6 * s], [L, 6.6 * s]], { stroke: look.edge, width: 0.8, alpha: 0.6, cap: "butt" });
    });
  };
  limb(c, false); limb(tip, true);
  // the grip on top, then the joint
  g.with({ at: hinge }, () => {
    const post = (w, y0, y1, o = {}) => g.rect(-w * s, -y1 * s, 2 * w * s, (y1 - y0) * s, { r: 1.2 * s, fill: g.linear([-w * s, 0], [w * s, 0], [[0, shade(b, 0.3)], [0.28, shade(b, 0.6)], [0.55, b], [1, shade(b, -0.42)]]), stroke: look.edge, width: 1.1, ...o });
    post(3.4, 6, 18); post(5.6, 17, 42); g.line(range(6, (i) => [[-5.2 * s, -(20 + i * 3.8) * s], [5.2 * s, -(20 + i * 3.8) * s]]), { stroke: look.edge, width: 0.9, alpha: 0.5, cap: "butt" }); post(4, 41, 45);
    g.circle([0, 0], 13 * s, { fill: g.linear([-9 * s, -10 * s], [9 * s, 10 * s], [[0, shade(b, 0.6)], [0.45, b], [1, shade(b, -0.4)]]), stroke: look.edge, width: 1.3 }).circle([0, 0], 8.6 * s, { stroke: shade(b, -0.5), width: 1 });
    g.circle([0, 0], 5.4 * s, { fill: g.linear([-4 * s, -4 * s], [4 * s, 4 * s], [[0, shade(b, -0.2)], [1, shade(b, 0.4)]]), stroke: look.edge, width: 1 }).line([[-3.6 * s, 2 * s], [3.6 * s, -2 * s]], { stroke: look.edge, thick: 1.4 * s, cap: "butt" });
  });
  return g;
}
/** Fresh ink on the rim of the drawn cherry, from one angle round to another. */
export const wet = (g, c, r, a, b, s = 1, k = 1) => (b - a > 0.01 && k > 0.01 ? g.arc(c, r, a, b, { stroke: shade(look.red, -0.3), thick: 4 * s, alpha: k }).arc(c, r - 0.8 * s, a, b, { stroke: shade(look.red, 0.42), thick: s, alpha: 0.8 * k }) : g);

// ==== THE SCREEN ==================================================================================================
const mixed = new Map(), pink = lit(look.ground), red = lit(look.red), hex = (c) => "#" + c.map((v) => Math.round(255 * gam(clamp(v))).toString(16).padStart(2, "0")).join("");
const between = (u) => { const q = Math.round(u * 32); if (!mixed.has(q)) mixed.set(q, hex(go(pink, red, q / 32))); return mixed.get(q); };
/** The gap between the cherries as the screen shows it, cell by cell. s: size of a cell, n: pixels across the photograph, c and r: middle and radius of what is seen. */
export function cells(g, { s = 0.75, n = 40, c, r }) {
  const all = list(n), q = W / n, e = s * 0.055;
  g.circle(c, r, { fill: mix(look.black, look.paper, 0.12) });
  for (let j = Math.floor((c[1] - r) / s); j * s < c[1] + r; j++) for (let i = Math.floor((c[0] - r) / s); i * s < c[0] + r; i++) {
    const x = (i + 0.5) * s, y = (j + 0.5) * s; if (Math.hypot(x - c[0], y - c[1]) > r + s) continue;
    const u = Math.floor(x / q), v = Math.floor((y - TOP) / q), fill = i < 0 ? between(clamp(0.5 + (R - Math.hypot(x + CX, y - CY)) / s)) : u < n && v >= 0 && v < 2 * n ? all[v * n + u].fill : look.ground;
    g.rect(i * s + e, j * s + e, s - 2 * e, s - 2 * e, { fill });
  }
  return g;
}
