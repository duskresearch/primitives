// Objects shared by the Statistics drawings. One dot is always a bead of radius 10. One step on a beam or board is 22.
// Everything is seen straight on and a little from above (24 degrees), so left and right are true.
// Functions named on... and in... give the page point where a dot sits on or in that object.
import { P, TAU, add, clamp, cubic, dist, hash, lerp, polar, rad, range, smooth, sub, through, unit, perp } from "../../engine/math.mjs";
import { alpha, inkOn, mix, shade } from "../../engine/color.mjs";

export const R = 10, STEP = 22, PITCH = 24;
const S = Math.sin(rad(PITCH)), C = Math.cos(rad(PITCH));
/** A point in space [right, away, up] to a page point, seen from the field's usual height. */
export const seen = ([x, y, z = 0], at = [0, 0]) => [at[0] + x, at[1] - y * S - z * C];
/** How far away a space point is. Draw larger numbers first. */
export const far = ([, y, z = 0]) => y * C - z * S;

// ---- Numbers. Use these so every page computes the same way.
export const sum = (v) => v.reduce((a, b) => a + b, 0);
export const mean = (v) => sum(v) / v.length;
export const quantile = (v, q) => { const s = [...v].sort((a, b) => a - b), i = q * (s.length - 1), k = Math.floor(i); return lerp(s[k], s[Math.min(k + 1, s.length - 1)], i - k); };
export const median = (v) => quantile(v, 0.5);
/** Standard deviation of all the values given (divides by n). */
export const sd = (v) => { const m = mean(v); return Math.sqrt(mean(v.map((x) => (x - m) ** 2))); };
/** Height of the bell curve at x. */
export const normal = (x, m = 0, s = 1) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * Math.sqrt(TAU));
/** Best straight line through [x, y] points: { k: slope, c: height at x = 0, r: correlation, mid, y(x) }. */
export function fit(pts) {
  const mx = mean(pts.map((p) => p[0])), my = mean(pts.map((p) => p[1])), xy = sum(pts.map((p) => (p[0] - mx) * (p[1] - my))), xx = sum(pts.map((p) => (p[0] - mx) ** 2)), yy = sum(pts.map((p) => (p[1] - my) ** 2)), k = xy / (xx || 1), c = my - k * mx;
  return { k, c, r: xy / (Math.sqrt(xx * yy) || 1), mid: [mx, my], y: (x) => c + k * x };
}
/** The level (0, 1, 2...) each value sits at when equal values pile up, in the order given. */
export const levels = (v) => { const n = new Map(); return v.map((x) => { const k = n.get(x) ?? 0; n.set(x, k + 1); return k; }); };

// ---- The dot: a painted bead. o: { r, color, alpha, shadow: 0-1 (contact shadow under it), ghost: true (an empty dashed place) }
// Detail follows its size on screen, so hundreds of small ones stay fast.
export function dot(g, look, p, o = {}) {
  const { r = R, color = look.red, shadow = 0 } = o, a = o.alpha ?? 1, q = r / g.px, [x, y] = p;
  if (a <= 0.003 || r <= 0) return g;
  if (o.ghost) return g.circle(p, r, { stroke: look.edge, width: 1.5, dash: [4, 5], alpha: a });
  if (shadow) g.shadow([x + r * 0.2, y + r * 0.92], r * 1.25, r * 0.42, 0.5 * shadow * a);
  if (q < 2.4) return g.circle(p, r, { fill: color, alpha: a });
  const paint = () => {
    if (q < 26) g.circle(p, r, { fill: shade(color, -0.3) }).circle([x - r * 0.09, y - r * 0.1], r * 0.865, { fill: color });
    else g.circle(p, r, { fill: g.radial([x - r * 0.12, y - r * 0.14], r * 1.12, [[0, shade(color, 0.16)], [0.5, color], [0.78, shade(color, -0.12)], [0.93, shade(color, -0.36)], [1, shade(color, -0.3)]], [x - r * 0.34, y - r * 0.4]) });
    if (q > 6 && q < 26) g.circle([x - r * 0.2, y - r * 0.22], r * 0.56, { fill: shade(color, 0.1) });
    if (q >= 26) g.arc(p, r * 0.87, 0.25, 1.3, { stroke: shade(color, 0.3), thick: r * 0.06, alpha: 0.45 });
    if (q > 4) g.ellipse([x - r * 0.37, y - r * 0.44], r * 0.23, r * 0.13, { fill: shade(color, 0.85), alpha: 0.92 }, -0.72);
    g.circle(p, r, { stroke: look.edge, width: clamp(q / 9, 0.6, 1.4) });
  };
  a < 1 ? g.with({ alpha: a }, paint) : paint();
  return g;
}
/** Many dots at once: list of [x, y, color]. Shadows go down first, then the beads from back to front. */
export function dots(g, look, list, o = {}) {
  if (o.shadow) for (const [x, y] of list) g.shadow([x + R * 0.2, y + R * 0.92], R * 1.25, R * 0.42, 0.5 * o.shadow);
  for (const [x, y, color] of [...list].sort((a, b) => a[1] - b[1])) dot(g, look, [x, y], { ...o, shadow: 0, color });
  return g;
}

const PEG = [[9.8, 0], ...through([[10.2, 1.5], [10, 4], [8.2, 9], [6.3, 20], [6, 29], [7.4, 35], [7.6, 38], [5.6, 41], [3.4, 42.5]], 7)];
// ---- A person: a turned wooden peg with a dot for a head. at is the ground under the feet, h the full height (60 beside a normal dot).
// o: { h, color (head), body, alpha, shadow }
export function person(g, look, [x, y], o = {}) {
  const { h = 60, color = look.wood, body = look.cream, shadow = 1 } = o, k = h / 60, q = h / g.px, W = q > 14 ? PEG : PEG.filter((_, i) => i % 6 === 0), side = (s, m = 1) => W.map(([w, z]) => [x + s * w * k * m, y - z * k]);
  return g.with({ alpha: o.alpha ?? 1 }, () => {
    if (shadow && q > 14) g.shadow([x + 3 * k, y], 15 * k, 5 * k, 0.42 * shadow);
    const shape = [...side(-1), ...side(1).reverse()];
    g.poly(shape, { fill: body });
    if (q > 14) g.poly([...side(0.25), ...side(1).reverse()], { fill: shade(body, -0.16) }).line(side(-0.55).slice(14, 46), { stroke: shade(body, 0.7), thick: 1.4 * k });
    if (q > 9) g.poly(shape, { stroke: look.edge, width: clamp(q / 60, 0.6, 1.2) });
    dot(g, look, [x, y - 49.5 * k], { r: 10 * k, color });
  });
}
/** A crowd standing in rows. c: { at: front left feet, cols, rows, gap, h }. Place person i with inCrowd; draw all with crowd (colorOf(i) paints the heads). */
export const inCrowd = (c, i) => { const col = i % c.cols, row = Math.floor(i / c.cols), gap = c.gap ?? 26; return [c.at[0] + (col + (row % 2) * 0.5) * gap, c.at[1] - row * gap * 0.62]; };
export function crowd(g, look, c, colorOf = () => look.wood) { for (let i = c.cols * c.rows - 1; i >= 0; i--) person(g, look, inCrowd(c, i), { h: c.h ?? 46, color: colorOf(i) }); return g; }

// ---- An open metal bowl at any tilt, used by the ladle and the scale pans. at is the middle of its rim; contents() draws what lies in it.
export function bowl(g, look, { at, r, deep, tilt = 0, color = look.brass }, contents) {
  const a = rad(tilt), n = [Math.sin(a), -Math.cos(a) * C], l = Math.hypot(...n), u = [n[0] / l, n[1] / l], m = [-u[1], u[0]], s = Math.cos(a) * S, k = r * Math.abs(s), b = Math.hypot(k, deep * l);
  const e = (t, w) => add(add(at, m, r * Math.cos(t)), u, w * Math.sin(t)), half = (w, t0, t1) => range(41, (i) => e(lerp(t0, t1, i / 40), w)), across = (stops) => g.linear(add(at, m, -r), add(at, m, r), stops);
  const lip = (t0, t1) => g.line(half(k, t0, t1), { stroke: look.edge, thick: 3.4 + 2 * g.px, cap: "butt" }).line(half(k, t0, t1), { stroke: shade(color, 0.45), thick: 3.4, cap: "butt" });
  if (s > 0) { g.poly(half(k, 0, TAU), { fill: across([[0, shade(color, -0.62)], [0.55, shade(color, -0.42)], [0.9, shade(color, -0.12)], [1, shade(color, -0.2)]]) }); lip(-0.05, Math.PI + 0.05); }
  contents?.(); // turned away from us, the bowl hides all but what hangs past its rim
  const shell = s > 0 ? [...half(b, Math.PI, TAU), ...half(k, TAU, Math.PI)] : [...half(b, Math.PI, TAU), ...half(k, 0, Math.PI)];
  g.poly(shell, { fill: across([[0, shade(color, -0.22)], [0.1, shade(color, 0.12)], [0.22, shade(color, 0.62)], [0.34, shade(color, 0.12)], [0.62, shade(color, -0.12)], [0.86, shade(color, -0.42)], [0.95, shade(color, -0.3)], [1, shade(color, -0.12)]]) });
  g.with({ clip: shell }, () => g.line(half(b * 0.97, Math.PI, TAU), { stroke: shade(color, -0.5), thick: r * 0.2, alpha: 0.28 }));
  g.poly(shell, { stroke: look.edge, width: 1.3 });
  if (s > 0) for (const z of [0.2, 0.29]) { const w = r * Math.sqrt(1 - z * z), c = add(at, u, -z * deep * l); g.line(range(41, (i) => { const t = Math.PI * (1 + i / 40); return add(add(c, m, w * Math.cos(t)), u, w * Math.abs(s) * Math.sin(t)); }), { stroke: shade(color, -0.55), width: 1, alpha: 0.75 }); }
  if (s > 0) lip(Math.PI - 0.05, TAU + 0.05); else g.line(half(k, 0, Math.PI), { stroke: shade(color, 0.3), thick: 2 });
  return { u, m };
}

// ---- The ladle. It holds a handful: twelve dots, all in view. l: { at: middle of the rim, tilt: degrees (negative pours to the left), long: handle length }
// Place dot k (0-11) with inLadle, or pass colors as `dots`. `lean` slants the handle.
const SLOTS = [...range(8, (i) => [26.5 * Math.cos((i / 8) * TAU + 0.39), 26.5 * Math.sin((i / 8) * TAU + 0.39), 2]), [0, 0, 3], ...range(3, (i) => [12 * Math.cos((i / 3) * TAU - 1.2), 12 * Math.sin((i / 3) * TAU - 1.2), 18.5])];
const tip = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
export const inLadle = (l, k) => seen(tip(SLOTS[k], rad(l.tilt ?? 0)), l.at);
export function ladle(g, look, l) {
  const { at, tilt = 0, long = 300, lean = 0.42, dots: held = [] } = l, a = rad(tilt), on = (x, z) => seen(tip([x, 0, z], a), at);
  bowl(g, look, { at, r: 41, deep: 33, tilt }, () => {
    held.map((c, k) => [c, tip(SLOTS[k], a), k]).filter((d) => d[0]).sort((p, q) => far(q[1]) - far(p[1])).forEach(([c, p]) => dot(g, look, seen(p, at), { color: c }));
  });
  const stem = cubic([34, -22], [46, 4], [47 + long * lean * 0.16, long * 0.2], [47 + long * lean * 0.5, long * 0.55], 150).map(([x, z]) => on(x, z)), e0 = [47 + long * lean * 0.5, long * 0.55], e1 = [47 + long * lean, long], q0 = on(...e0), q1 = on(...e1), d = unit(sub(q1, q0)), n = perp(d);
  // a strap that widens into a riveted tab
  const run = stem.reduce((o, p, i) => { o.push(i ? o[i - 1] + dist(p, stem[i - 1]) : 0); return o; }, []), wide = (v) => (3.3 + 4 * Math.sin(Math.PI * clamp(v / 34)) ** 0.8) * Math.sqrt(1 - (1 - clamp(v / 5.5, 0.02)) ** 2), edge = (k, w = wide) => stem.map((p, i) => { const v = unit(sub(stem[Math.min(i + 1, 150)], stem[Math.max(0, i - 1)])); return add(p, perp(v), k * w(run[i])); }), i0 = run.findIndex((v) => v > 34);
  g.poly([...edge(1), ...edge(-1).reverse()], { fill: shade(look.brass, 0.06), stroke: look.edge, width: 1.3 }).line(edge(1.9, () => 1).slice(i0 - 6), { stroke: shade(look.brass, -0.4), thick: 2, alpha: 0.75 }).line(edge(-1.3, () => 1).slice(i0 - 6), { stroke: shade(look.brass, 0.7), thick: 1.1 });
  const L = dist(q0, q1), w = (u) => 6.2 + 2.2 * Math.sin(u * Math.PI) - 1.6 * (1 - u) ** 4, grip = (s) => range(17, (i) => add(add(q0, d, (L * i) / 16), n, s * w(i / 16)));
  g.poly([...grip(1), ...grip(-1).reverse()], { fill: g.linear(add(q0, n, -8), add(q0, n, 8), [[0, shade(look.wood, 0.3)], [0.4, look.wood], [1, shade(look.wood, -0.4)]]), stroke: look.edge, width: 1.3 });
  g.line([-0.4, 0.1, 0.5].map((s) => range(15, (i) => add(add(q0, d, L * (0.06 + 0.06 * i)), n, s * w(i / 16) + Math.sin(i * 0.9 + s * 7) * 0.5))), { stroke: shade(look.wood, -0.4), width: 0.9, alpha: 0.55 });
  g.line([add(q0, n, 6), add(q0, n, -6)], { stroke: look.edge, thick: 7 + 2 * g.px, cap: "butt" }).line([add(q0, n, 6), add(q0, n, -6)], { stroke: shade(look.brass, 0.15), thick: 7, cap: "butt" });
  for (const v of [9, 19]) g.circle(stem[run.findIndex((w) => w > v)], 1.9, { fill: shade(look.brass, 0.5), stroke: look.edge, width: 0.9 });
  return g;
}

// ---- The jar. j: { at: middle of the base, r, h, beads: [[x (right), y (away), z (up), color], ...] measured from the base }. inside() is drawn among the beads, at the middle of the jar.
export function jar(g, look, { at, r = 150, h = 340, beads = [] }, inside) {
  const W = [[r, 3], ...range(31, (i) => { const z = h - 118 + (116 * i) / 30; return [r - 20.5 * smooth(i / 27), z]; })], mouth = r - 20, ell = (w, z, a, b) => range(49, (i) => { const t = lerp(a, b, i / 48); return seen([w * Math.cos(t), w * Math.sin(t), z], at); });
  const wall = [...W.map(([w, z]) => seen([-w, 0, z], at)).reverse(), ...ell(r, 3, Math.PI, TAU), ...W.map(([w, z]) => seen([w, 0, z], at))], body = [...wall, ...ell(r - 20.5, h - 2, 0, Math.PI)], line = mix(look.glass, look.edge, 0.62);
  g.shadow([at[0] + 16, at[1] + r * S * 0.55], r * 1.28, r * 0.5, 0.5);
  g.poly(body, { fill: g.linear([at[0] - r, 0], [at[0] + r, 0], [[0, alpha(shade(look.glass, -0.2), 0.62)], [0.14, alpha(look.glass, 0.4)], [0.6, alpha(shade(look.glass, 0.4), 0.3)], [1, alpha(shade(look.glass, -0.25), 0.66)]]) });
  g.line(ell(mouth, h, -0.04, Math.PI + 0.04), { stroke: line, thick: 7 + 2 * g.px, cap: "butt" }).line(ell(mouth, h, -0.04, Math.PI + 0.04), { stroke: shade(look.glass, 0.25), thick: 7, cap: "butt" });
  const put = (list) => list.sort((p, q) => far(q) - far(p)).forEach((b) => dot(g, look, seen([b[0], b[1], b[2] + 5], at), { color: b[3] }));
  if (beads.length > 80) { // the dark heart of the pile, seen between beads
    const zs = beads.map((b) => b[2]).sort((p, q) => p - q), z = zs[Math.floor(zs.length * 0.62)] - R, w = r - 24;
    g.poly([...ell(w, 10, Math.PI, TAU), ...ell(w, z, 0, Math.PI)], { fill: mix(mix(beads[0][3], beads.at(-1)[3], 0.5), look.edge, 0.62), alpha: 0.9 });
  }
  put(beads.filter((b) => b[1] >= 0)); inside?.(); put(beads.filter((b) => b[1] < 0));
  // the glass in front
  g.poly(wall, { fill: g.linear([at[0] - r, 0], [at[0] + r, 0], [[0, alpha(shade(look.glass, -0.35), 0.5)], [0.07, alpha(look.glass, 0.12)], [0.5, alpha(look.glass, 0)], [0.92, alpha(look.glass, 0.12)], [1, alpha(shade(look.glass, -0.4), 0.55)]]) });
  g.line(wall, { stroke: line, width: 2.2 });
  const streak = (a0, z0, z1, thick, a) => g.line(range(13, (i) => { return seen([Math.cos(a0) * (r - 2), Math.sin(a0) * (r - 2), lerp(z0, z1, i / 12)], at); }), { stroke: shade(look.cream, 0.6), thick, alpha: a });
  streak(-2.62, 26, h - 98, 8, 0.6); streak(-2.36, 60, h - 112, 3, 0.5); streak(-0.42, 40, h - 104, 5, 0.36);
  return g.line(ell(mouth, h, Math.PI - 0.04, TAU + 0.04), { stroke: line, thick: 7 + 2 * g.px, cap: "butt" }).line(ell(mouth, h, Math.PI - 0.05, TAU + 0.05), { stroke: shade(look.glass, 0.35), thick: 7, cap: "butt" }).line(ell(mouth, h + 1.5, Math.PI + 0.3, Math.PI + 1.2), { stroke: shade(look.cream, 0.6), thick: 2.4, alpha: 0.9 });
}
/** Beads to fill a jar of inner radius r up to height `up`: a layer of one color under a layer of another, then really stirred.
 *  share is the part that is `low` (the bottom color). The stirring takes about 40 ms to work out, once, so call this at the top of your file, never first inside draw. Gives { top, count, at(t, low, high) }: beads for jar(), t from 0 (layered) to 1 (mixed). */
const fills = new Map();
export function jarFill({ r = 150, up = 250, share = 0.6, frames = 40 } = {}) {
  const key = [r, up, share, frames].join(); if (fills.has(key)) return fills.get(key);
  const Q = r - R - 2, W = (Math.PI / 2) * Q, cols = Math.floor((2 * W) / (2 * R)), rows = Math.round(up / (R * 1.74)), n = cols * rows - Math.floor(rows / 2), X = new Float64Array(n), Z = new Float64Array(n), low = new Uint8Array(n), film = [];
  let k = 0; for (let j = 0; j < rows; j++) for (let i = 0; i < cols - (j % 2); i++, k++) { X[k] = -W + ((i + 0.5 + (j % 2) * 0.5) * 2 * W) / cols; Z[k] = R + j * R * 1.74; low[k] = k < n * share ? 1 : 0; }
  // Two stirring rolls take turns. Beads are carried along, pushed apart where they touch, and settle at the end.
  // Meanwhile beads at the glass trade places with beads deeper in: they dip inward and another comes out.
  const total = 240, turns = 8, push = 15, noise = 9, cell = 2 * R, nx = Math.ceil((2 * W) / cell) + 2, nz = Math.ceil((up * 1.5) / cell) + 3, head = new Int32Array(nx * nz), next = new Int32Array(n), H = rows * R * 1.74 + R, save = () => film.push([Float32Array.from(X), Float32Array.from(Z)]);
  for (let s = 0; s <= total; s++) {
    if (s % (total / frames) === 0) save();
    const p = s / total, on = smooth(p / 0.06) * (1 - smooth((p - 0.8) / 0.12)), turnA = Math.floor(p * turns) % 2 === 0, e = 0.576;
    for (let i = 0; i < n; i++) {
      const u = clamp((X[i] + W) / (2 * W), 0.001, 0.999), v = clamp(Z[i] / H, 0.001, 0.999), q = turnA ? u : 1 - u, f = q ** e, df = e * q ** (e - 1) * (turnA ? 1 : -1), dir = turnA ? 1 : -1;
      X[i] += on * dir * push * Math.sin(Math.PI * f) * Math.cos(Math.PI * v) + on * noise * (hash(i + s * 31, 5) - 0.5); Z[i] += -on * dir * push * ((H / (2 * W)) * df) * Math.cos(Math.PI * f) * Math.sin(Math.PI * v) - 0.9 + on * noise * (hash(i + s * 31, 6) - 0.5);
    }
    for (let it = 0; it < 2; it++) {
      head.fill(-1);
      for (let i = 0; i < n; i++) { X[i] = clamp(X[i], -W, W); Z[i] = clamp(Z[i], R, H * 1.35); const c = Math.floor((X[i] + W) / cell) + Math.floor(Z[i] / cell) * nx; next[i] = head[c]; head[c] = i; }
      for (let i = 0; i < n; i++) { const cx = Math.floor((X[i] + W) / cell), cz = Math.floor(Z[i] / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (cx + a < 0 || cx + a >= nx || cz + b < 0 || cz + b >= nz) continue; for (let j = head[cx + a + (cz + b) * nx]; j >= 0; j = next[j]) if (j > i) { const dx = X[j] - X[i], dz = Z[j] - Z[i], d2 = dx * dx + dz * dz; if (d2 < cell * cell && d2 > 1e-6) { const d = Math.sqrt(d2), m = ((cell - d) / d) * 0.5; X[i] -= dx * m; Z[i] -= dz * m; X[j] += dx * m; Z[j] += dz * m; } } } }
    }
  }
  const tops = film.map(([, z]) => { const s = Float32Array.from(z).sort(); return s[Math.floor(n * 0.965)]; });
  // the open surface on top
  const lid = []; for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) { const p = [(i + (j % 2 ? 0.5 : 0)) * 2.06 * R, j * 1.8 * R]; if (Math.hypot(...p) < Q - R * 1.5) lid.push(p); }
  const out = {
    top: tops[0], count: Math.round((Math.PI * (r - 2) ** 2 * H * 0.62) / ((4 / 3) * Math.PI * R ** 3)),
    at(t, a, b) {
      const f = clamp(t) * frames, i = Math.min(frames - 1, Math.floor(f)), u = f - i, [X0, Z0] = film[i], [X1, Z1] = film[i + 1], up = lerp(tops[i], tops[i + 1], u), beads = [];
      for (let k = 0; k < n; k++) { const th = lerp(X0[k], X1[k], u) / Q; const flip = 0.2 + 0.6 * hash(k, 11), q = Q - (hash(k, 12) < 0.8 ? Math.exp(-(((t - flip) / 0.04) ** 2)) * 30 : 0), c = t > flip && hash(k, 12) < 0.8 ? hash(k, 13) < share : low[k]; beads.push([q * Math.sin(th), -q * Math.cos(th), lerp(Z0[k], Z1[k], u), c ? a : b]); }
      const spinning = smooth(t / 0.85) * 2.4;
      lid.forEach((p, k) => { const flip = 0.12 + 0.62 * hash(k, 3), dive = Math.exp(-(((t - flip) / 0.05) ** 2)) * 26, q = [p[0] * Math.cos(spinning) - p[1] * Math.sin(spinning), p[0] * Math.sin(spinning) + p[1] * Math.cos(spinning)]; beads.push([...q, up - 3 + 7 * hash(k, 4) - dive, t > flip && hash(k * 7 + 5, 21 + (k % 5)) < share ? a : b]); });
      return beads;
    },
  };
  fills.set(key, out); return out;
}

// ---- The beam: a wooden plank with values cut into it, on a brass wedge. Dots pile up at their value.
// b: { at: page point of the wedge's tip, pivot: the value above the tip, tilt: degrees (positive drops the right end), from, to, step, every: numerals }
export const onBeam = (b, v, level = 0) => { const t = rad(b.tilt ?? 0), s = (v - b.pivot) * (b.step ?? STEP), h = 18 + R + level * 2 * R; return [b.at[0] + s * Math.cos(t) + h * Math.sin(t), b.at[1] + s * Math.sin(t) - h * Math.cos(t) - 15 * S]; };
/** The tilt a beam takes: every dot pulls by its distance from the pivot. weights (0-1) let dots arrive gradually. */
export const beamTilt = (values, pivot, weights, gain = 0.45, most = 11) => most * Math.tanh((gain * sum(values.map((v, i) => (v - pivot) * (weights?.[i] ?? 1)))) / most);
export function wedge(g, look, at, { h = 52, w = 58, color = look.brass, stand = true } = {}) {
  const [x, y] = at, b = y + h;
  if (stand) {
    g.shadow([x + 8, b + 17], 84, 22, 0.5);
    g.poly([...range(33, (i) => { const t = Math.PI - (i / 32) * Math.PI; return [x + 60 * Math.cos(t), b + 13 + 60 * S * Math.sin(t)]; }), [x + 60, b], [x - 60, b]], { fill: g.linear([x - 60, 0], [x + 60, 0], [[0, shade(look.iron, 0.12)], [0.25, shade(look.iron, 0.3)], [0.6, look.iron], [1, shade(look.iron, -0.4)]]), stroke: look.edge, width: 1.2 });
    g.ellipse([x, b], 60, 60 * S, { fill: shade(look.iron, 0.2), stroke: look.edge, width: 1.2 }).ellipse([x, b - 0.5], 54, 54 * S, { stroke: shade(look.iron, 0.5), width: 1 });
    g.shadow([x + 6, b + 5], 40, 9, 0.5);
  }
  g.poly([[x, y], [x + w / 2, b + 5], [x - w / 2, b + 5]], { fill: g.linear([x - w / 2, 0], [x + w / 2, 0], [[0, shade(color, 0.35)], [0.42, shade(color, 0.12)], [0.5, color], [1, shade(color, -0.3)]]), stroke: look.edge, width: 1.3 });
  return g.line([[x - w * 0.36, b - 2], [x + w * 0.36, b - 2]], { stroke: shade(color, -0.5), width: 1, alpha: 0.7 });
}
export function beam(g, look, b) {
  const { at, pivot, tilt = 0, from = 0, to = 20, step = STEP, every = 5, pad = 26 } = b, t = rad(tilt), d = [Math.cos(t), Math.sin(t)], n = [Math.sin(t), -Math.cos(t)], top = [0, -30 * S], s0 = (from - pivot) * step - pad, s1 = (to - pivot) * step + pad, q = (s, h) => add(add(at, d, s), n, h);
  const front = [q(s0, 0), q(s1, 0), q(s1, 18), q(s0, 18)], lid = [q(s0, 18), q(s1, 18), add(q(s1, 18), top), add(q(s0, 18), top)];
  g.poly(lid, { fill: shade(look.wood, 0.34), stroke: look.edge, width: 1.2 });
  g.line([0.3, 0.62, 0.84].map((u, j) => range(41, (i) => add(add(q(lerp(s0, s1, i / 40), 18), top, u), [0, Math.sin(i * 0.7 + j * 2) * 0.7]))), { stroke: shade(look.wood, -0.1), width: 0.8, alpha: 0.6 });
  g.poly(front, { fill: look.wood, stroke: look.edge, width: 1.2 });
  g.line([5, 10.5].map((h, j) => range(41, (i) => q(lerp(s0, s1, i / 40), h + Math.sin(i * 0.55 + j * 1.7) * 1.1))), { stroke: shade(look.wood, -0.28), width: 0.8, alpha: 0.5 });
  for (const [a, e] of [[s0, s0 + 9], [s1 - 9, s1]]) g.poly([q(a, 0), q(e, 0), q(e, 18), q(a, 18)], { fill: look.brass, stroke: look.edge, width: 1 }).poly([q(a, 18), q(e, 18), add(q(e, 18), top), add(q(a, 18), top)], { fill: shade(look.brass, 0.4), stroke: look.edge, width: 1 });
  const vals = range(Math.round(to - from) + 1, (i) => from + i), big = (v) => every && (v - from) % every === 0;
  g.line(vals.filter((v) => !big(v)).map((v) => [q((v - pivot) * step, 18), q((v - pivot) * step, 14)]), { stroke: look.edge, width: 1, alpha: 0.8 }).line(vals.filter(big).map((v) => [q((v - pivot) * step, 18), q((v - pivot) * step, 12.5)]), { stroke: look.edge, width: 1.6 });
  if (every) for (const v of vals.filter(big)) g.type(String(v), q((v - pivot) * step, 6), 11, { fill: look.edge, weight: 600, rot: t });
  return g;
}

// ---- A pin that marks a value or a place: a thin brass stem with an enamel disc. at is its foot. o: { h, color, text, r }
export function pin(g, look, [x, y], o = {}) {
  const { h = 70, color = look.cream, r = 13, text } = o, c = [x, y - h];
  return g.with({ alpha: o.alpha ?? 1 }, () => {
    g.line([[x, y], [x, y - h + r]], { stroke: look.edge, thick: 3 + 2 * g.px, cap: "butt" }).line([[x, y], [x, y - h + r]], { stroke: shade(look.brass, 0.2), thick: 3, cap: "butt" });
    g.circle(c, r, { fill: shade(look.brass, -0.05), stroke: look.edge, width: 1.2 }).circle(c, r * 0.82, { fill: color, stroke: look.edge, width: 0.9 });
    if (text != null) g.type(String(text), [c[0], c[1] + r * 0.06], r * (String(text).length > 2 ? 0.72 : 1), { fill: inkOn(look, color), weight: 600 });
  });
}
// ---- Calipers: a brass bar whose two jaws mark a width, such as one standard deviation or a margin of error.
// a and b are the tips of the jaws (same height), drop is how far the jaws reach (negative puts the bar below), mid puts a red bead at that x.
export function caliper(g, look, a, b, o = {}) {
  const { drop = 40, mid, color = look.brass } = o, s = Math.sign(drop) || 1, y = a[1] - drop, x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]);
  return g.with({ alpha: o.alpha ?? 1 }, () => {
    for (const [x, d] of [[x0, -1], [x1, 1]]) g.poly([[x, a[1]], [x + d * 7, a[1] - s * 14], [x + d * 7, y - s * 5], [x, y - s * 5]], { fill: d < 0 ? shade(color, 0.25) : shade(color, -0.15), stroke: look.edge, width: 1.2 });
    g.rect(x0 - 12, y - 5, x1 - x0 + 24, 10, { r: 2.5, fill: g.linear([0, y - 5], [0, y + 5], [[0, shade(color, 0.5)], [0.45, color], [1, shade(color, -0.35)]]), stroke: look.edge, width: 1.2 });
    const n = Math.floor((x1 - x0) / 5.5); if (n > 1) g.line(range(n - 1, (i) => [[x0 + ((i + 1) * (x1 - x0)) / n, y - 5], [x0 + ((i + 1) * (x1 - x0)) / n, y - ((i + 1) % 5 ? 2 : -1)]]), { stroke: look.edge, width: 0.8, alpha: 0.7 });
    if (mid != null) dot(g, look, [mid, y], { r: 6, color: look.red });
  });
}

// ---- The drilled board: a painted panel with a hole at every step, so a dot can stand for two numbers at once.
// b: { at: page point of the hole at 0,0 (lower left), cols, rows, step }. onBoard(b, x, y) places a dot.
export const onBoard = (b, x, y) => [b.at[0] + x * (b.step ?? STEP), b.at[1] - y * (b.step ?? STEP)];
export function board(g, look, b) {
  const { cols = 20, rows = 18, step = STEP, pad = 27, rim = 13, color = look.cream } = b, [x0, y1] = [b.at[0] - pad, b.at[1] + pad], [x1, y0] = [b.at[0] + cols * step + pad, b.at[1] - rows * step - pad], X0 = x0 - rim, X1 = x1 + rim, Y0 = y0 - rim, Y1 = y1 + rim;
  for (const [k, a] of [[26, 0.07], [18, 0.09], [10, 0.12]]) g.rect(X0 + k * 0.5, Y0 + k * 0.9, X1 - X0, Y1 - Y0 + 8, { r: 4 + k * 0.4, fill: look.shadow, alpha: a });
  g.rect(X0, Y1 - 6, X1 - X0, 15, { r: 2, fill: shade(look.wood, -0.45), stroke: look.edge, width: 1.2 });
  const side = [[[X0, Y0], [X1, Y0], [x1, y0], [x0, y0], 0.3], [[X1, Y0], [X1, Y1], [x1, y1], [x1, y0], -0.12], [[X1, Y1], [X0, Y1], [x0, y1], [x1, y1], -0.04], [[X0, Y1], [X0, Y0], [x0, y0], [x0, y1], 0.14]];
  for (const [p, q, r, s, k] of side) { g.poly([p, q, r, s], { fill: shade(look.wood, k), stroke: look.edge, width: 1.1 }); const d = unit(sub(q, p)), L = dist(p, q); g.line([0.35, 0.68].map((u, j) => range(25, (i) => add(add(P(p, s, u), d, lerp(rim, L - rim, i / 24)), perp(d), Math.sin(i * 0.8 + j * 2) * 0.7))), { stroke: shade(look.wood, -0.3), width: 0.8, alpha: 0.45 }); }
  g.rect(x0, y0, x1 - x0, y1 - y0, { fill: color, stroke: look.edge, width: 1 }).poly([[x0, y0], [x1, y0], [x1, y0 + 7], [x0 + 5, y0 + 7], [x0 + 5, y1], [x0, y1]], { fill: look.shadow, alpha: 0.16 });
  const holes = (dy) => range((cols + 1) * (rows + 1), (i) => { const q = onBoard(b, i % (cols + 1), Math.floor(i / (cols + 1))); return [[q[0], q[1] + dy], [q[0] + 0.01, q[1] + dy]]; }), h = step * 0.23;
  return g.line(holes(step * 0.035), { stroke: shade(color, 0.9), thick: h * 1.12 }).line(holes(0), { stroke: shade(mix(color, look.wood, 0.4), -0.2), thick: h });
}
// ---- A rod laid across a board: the line that fits the dots. a and b are page points. o: { color, r, alpha }
export function rod(g, look, a, b, o = {}) {
  const { color = look.brass, r = 3.6 } = o; if (dist(a, b) < 2) return g;
  return g.with({ alpha: o.alpha ?? 1 }, () => { g.line([add(a, [4, 9]), add(b, [4, 9])], { stroke: look.shadow, thick: r * 2.2, alpha: 0.2 }).cord([a, b], r * 2, color, { light: 0.6 }); for (const p of [a, b]) dot(g, look, p, { r: r * 1.75, color }); });
}

// ---- Bins: a rack of slots where dots pile up into a shape. b: { at: lower left inside corner, n, wide, high }. inBin(b, i, k) places dot k in slot i.
export const inBin = (b, i, k) => [b.at[0] + (i + 0.5) * (b.wide ?? 24), b.at[1] - R - k * 2 * R];
export function bins(g, look, b) {
  const { at: [x, y], n, wide = 24, high = 220 } = b, w = n * wide;
  g.shadow([x + w / 2 + 8, y + 22], w * 0.56, 16, 0.42).rect(x - 9, y - high, w + 18, high, { fill: look.cream, stroke: look.edge, width: 1.1 }).rect(x - 9, y - high, w + 18, 9, { fill: look.shadow, alpha: 0.12 });
  for (let i = 0; i <= n; i++) g.rect(x + i * wide - 1.6, y - high, 3.2, high, { fill: i === 0 || i === n ? look.wood : shade(look.wood, 0.18), stroke: look.edge, width: 0.9 });
  return g.rect(x - 16, y, w + 32, 18, { r: 2, fill: g.linear([0, y], [0, y + 18], [[0, shade(look.wood, 0.25)], [0.3, look.wood], [1, shade(look.wood, -0.3)]]), stroke: look.edge, width: 1.2 });
}
/** The bell curve as a bent brass wire over the bins: center and width counted in slots, top is the height of its peak. */
export function bell(g, look, b, { mid = b.n / 2, wide: s = 2, top = 180, color = look.brass, upto = 1, alpha: a = 1 } = {}) {
  const wd = b.wide ?? 24, pts = range(Math.round(90 * upto) + 1, (i) => { const u = (i / 90) * b.n; return [b.at[0] + u * wd, b.at[1] - top * Math.exp(-(((u - mid) / s) ** 2) / 2)]; });
  return pts.length > 2 ? g.with({ alpha: a }, () => g.line(pts.map((p) => add(p, [3, 6])), { stroke: look.shadow, thick: 5, alpha: 0.18 }).cord(pts, 5, color, { light: 0.6, cap: "round" })) : g;
}
// ---- The Galton board: a hopper, rows of brass pins, and bins below. b: { at: top middle pin, rows, wide, high (of the bins) }.
// A dot's route is a list of left and right turns (0 or 1), one per row. It ends in slot = the number of rights.
export const galtonBins = (b) => { const w = b.wide ?? 24, rows = b.rows ?? 12; return { at: [b.at[0] - ((rows + 1) * w) / 2, b.at[1] + rows * w * 0.9 + (b.high ?? 220)], n: rows + 1, wide: w, high: b.high ?? 220 }; };
/** Where a falling dot is. t runs from 0 (leaving the hopper) to 1 (resting as number `rank` in its slot). */
export function galtonDrop(b, turns, t, rank = 0) {
  const w = b.wide ?? 24, rise = w * 0.9, n = turns.length, on = (k) => { const right = sum(turns.slice(0, k)); return [b.at[0] + (right - k / 2) * w, b.at[1] + k * rise - R - 2.5]; }, B = galtonBins(b), end = inBin(B, sum(turns), rank), f = clamp(t / 0.72) * n, k = Math.floor(f), u = f - k;
  if (t <= 0) return [b.at[0], b.at[1] - 3.4 * R]; if (k < n) { const p = on(k), q = k + 1 < n ? on(k + 1) : [end[0], p[1] + rise]; return [lerp(p[0], q[0], u), lerp(p[1], q[1], u * u) - Math.sin(Math.PI * Math.min(1, u * 1.4)) * 4]; }
  const v = clamp((t - 0.72) / 0.28), s = on(n - 1)[1] + rise; return [end[0], lerp(s, end[1], v * v)];
}
export function galton(g, look, b) {
  const w = b.wide ?? 24, rise = w * 0.9, rows = b.rows ?? 12, B = galtonBins(b), [x, y] = b.at, half = ((rows + 1) * w) / 2 + 9, top = y - 58;
  g.rect(x - half, top, half * 2, B.at[1] - top, { fill: look.cream, stroke: look.edge, width: 1.1 }); bins(g, look, B);
  g.rect(x - half + 1, B.at[1] - B.high - 2, half * 2 - 2, 12, { fill: look.cream });
  for (const s of [-1, 1]) g.poly([[x + s * 13, y - 24], [x + s * 13, y - 34], [x + s * (half - 1), top], [x + s * half, top - 14], [x + s * (half + 9), top - 14], [x + s * (half + 9), B.at[1]], [x + s * half, B.at[1]], [x + s * half, top + 22]].map((p) => p), { fill: s < 0 ? shade(look.wood, 0.14) : shade(look.wood, -0.06), stroke: look.edge, width: 1.1 });
  for (let k = 0; k < rows; k++) for (let i = 0; i <= k; i++) { const p = [x + (i - k / 2) * w, y + k * rise]; g.circle(add(p, [1.4, 2.6]), 3, { fill: look.shadow, alpha: 0.22 }).circle(p, 2.9, { fill: look.brass, stroke: look.edge, width: 0.9 }).circle(add(p, [-0.8, -0.9]), 0.95, { fill: shade(look.brass, 0.8) }); }
  return g;
}

// ---- A counter: red on one side, blue on the other, for anything decided by chance. turn: 0 shows red, 1 blue, halves in between (add 2 for a full flip).
export function counter(g, look, [x, y], o = {}) {
  const { r = 17, turn = 0, faces = [look.red, look.blue], text } = o, c = Math.cos(turn * Math.PI), k = Math.max(0.04, Math.abs(c)), side = c >= 0 ? 0 : 1, face = faces[side], th = r * 0.3 * Math.sqrt(1 - k * k) + r * 0.12;
  return g.with({ alpha: o.alpha ?? 1 }, () => {
    g.ellipse([x, y + th], r, r * k, { fill: shade(look.brass, -0.25), stroke: look.edge, width: 1.2 }).rect(x - r, y, 2 * r, th, { fill: shade(look.brass, -0.1) }).line([[[x - r, y], [x - r, y + th]], [[x + r, y], [x + r, y + th]]], { stroke: look.edge, width: 1.2 });
    g.ellipse([x, y], r, r * k, { fill: shade(look.brass, 0.25), stroke: look.edge, width: 1.2 }).ellipse([x, y], r * 0.84, r * 0.84 * k, { fill: face, stroke: look.edge, width: 0.9 }).ellipse([x, y], r * 0.62, r * 0.62 * k, { stroke: shade(face, 0.35), width: 1 });
    if (text) g.with({ at: [x, y], scale: [1, k] }, () => g.type(text[side], [0, r * 0.05], r * 0.9, { fill: shade(face, 0.85), weight: 600 }));
  });
}

// ---- The scales. s: { at: the pivot, tilt: degrees (positive drops the right pan), arm, drop, left: [colors], right: [colors] }.
// Place dot k with onPan(s, "left" or "right", k). scalesTilt(left count, right count) is how far a real balance leans.
const HEAP = [...range(6, (i) => [21 * Math.cos((i / 6) * TAU + 0.5), 21 * Math.sin((i / 6) * TAU + 0.5), 0]), [0, 0, 1.5], ...range(3, (i) => [12 * Math.cos((i / 3) * TAU - 1.1), 12 * Math.sin((i / 3) * TAU - 1.1), 17]), ...range(12, (i) => [42 * Math.cos((i / 12) * TAU), 42 * Math.sin((i / 12) * TAU), 5]), [0, 0, 33]];
export const scalesTilt = (left, right) => (Math.atan(0.052 * (right - left)) * 180) / Math.PI;
const panAt = (s, side) => { const t = rad(s.tilt ?? 0), k = side === "left" ? -1 : 1, a = s.arm ?? 180; return [s.at[0] + k * a * Math.cos(t), s.at[1] + k * a * Math.sin(t)]; };
export const onPan = (s, side, k) => { const h = panAt(s, side); return seen(HEAP[k % HEAP.length], [h[0], h[1] + (s.drop ?? 170) + 2]); };
export function scales(g, look, s) {
  const { at: [x, y], tilt = 0, arm = 180, drop = 170, r = 66, foot = 300 } = s, t = rad(tilt), b = y + foot, d = [Math.cos(t), Math.sin(t)], n = [Math.sin(t), -Math.cos(t)], q = (u, h) => add(add([x, y], d, u), n, h);
  const metal = (x0, x1, c) => g.linear([x0, 0], [x1, 0], [[0, shade(c, -0.05)], [0.25, shade(c, 0.5)], [0.5, c], [1, shade(c, -0.45)]]);
  // foot and post
  g.shadow([x + 12, b + 22], 132, 34, 0.5);
  for (const [w, z, h] of [[92, 14, 14], [70, 0, 12]]) g.poly([...range(33, (i) => { const a = Math.PI - (i / 32) * Math.PI; return [x + w * Math.cos(a), b + z + w * S * Math.sin(a)]; }), [x + w, b + z - h], [x - w, b + z - h]], { fill: metal(x - w, x + w, look.iron), stroke: look.edge, width: 1.2 }).ellipse([x, b + z - h], w, w * S, { fill: shade(look.iron, 0.22), stroke: look.edge, width: 1.2 });
  const post = [[13, b - 12], [13, b - 22], [8, b - 34], [6.5, y + 60], [9, y + 48], [9, y + 40], [6, y + 30], [6, y - 8]]; g.poly([...post.map(([w, h]) => [x - w, h]), ...post.map(([w, h]) => [x + w, h]).reverse()], { fill: metal(x - 12, x + 12, look.brass), stroke: look.edge, width: 1.2 }).line([[[x - 13, b - 22], [x + 13, b - 22]], [[x - 9, y + 48], [x + 9, y + 48]], [[x - 9, y + 40], [x + 9, y + 40]]], { stroke: look.edge, width: 1 });
  // the dial behind the needle
  const dial = (r0, a0, a1, m = 40) => range(m + 1, (i) => polar(r0, rad(lerp(a0, a1, i / m) - 90), [x, y])); g.line([[x, y - 6], [x, y - 90]], { stroke: look.edge, thick: 5 + 2 * g.px }).line([[x, y - 6], [x, y - 90]], { stroke: shade(look.brass, -0.1), thick: 5 }).poly([...dial(112, -24, 24), ...dial(84, 24, -24)], { fill: look.cream, stroke: look.edge, width: 1.2 }).line(range(17, (i) => { const a = rad((i - 8) * 2.5 - 90); return [polar(108, a, [x, y]), polar(i % 4 ? 102 : 96, a, [x, y])]; }), { stroke: look.edge, width: 1.1 });
  // pans, hung straight down from the ends of the beam
  for (const side of ["left", "right"]) {
    const h = panAt(s, side), c = [h[0], h[1] + drop], held = s[side] ?? [], rope = (a) => [[h[0], h[1] + 9], [c[0] + r * Math.cos(a), c[1] - r * S * Math.sin(a)]];
    g.line(rope(Math.PI / 2 + 0.25), { stroke: look.edge, thick: 1.8, alpha: 0.75 });
    bowl(g, look, { at: c, r, deep: 24 }, () => held.map((col, k) => [col, HEAP[k]]).filter((e) => e[0]).sort((a, e) => far(e[1]) - far(a[1])).forEach(([col, p]) => dot(g, look, seen(p, [c[0], c[1] + 2]), { color: col })));
    for (const a of [Math.PI + 0.12, -0.12]) g.line(rope(a), { stroke: look.edge, thick: 2.6 }).line(rope(a), { stroke: shade(look.brass, 0.3), thick: 1.2 });
    g.circle([h[0], h[1] + 6], 5, { stroke: look.edge, thick: 3.4 }).circle([h[0], h[1] + 6], 5, { stroke: look.brass, thick: 1.8 });
  }
  // beam and needle
  const w = (u) => 4 + 8.5 * (1 - u * u) ** 2.2, edge = (k) => range(41, (i) => { const u = (i / 40) * 2 - 1; return q(u * (arm + 5), k * w(u) + 5 * (1 - u * u)); });
  g.poly([...edge(1), ...edge(-1).reverse()], { fill: g.linear(q(0, 16), q(0, -10), [[0, shade(look.brass, 0.5)], [0.4, look.brass], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.3 });
  g.poly([q(-3.4, 10), q(3.4, 10), q(0.8, 103), q(-0.8, 103)], { fill: look.red, stroke: look.edge, width: 1 }).circle([x, y - 5], 8, { fill: shade(look.brass, 0.3), stroke: look.edge, width: 1.2 }).circle([x, y - 5], 3, { fill: look.iron, stroke: look.edge, width: 0.9 });
  return g;
}
