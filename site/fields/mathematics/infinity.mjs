import { clamp, hash, lerp, phase, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ball } from "./parts.mjs";

// The numbers stand on a plain that runs to the horizon, seen through a real pinhole: cx, ch and cz say where the eye is, pt how far it looks down.
// Number n stands n * STEP away. The even ones stand on the right, the strips of digits lie to the right of the row.
const STEP = 1.7, FAR = 1000, LEFT = -1.7, RIGHT = 1.7, H = 0.9, HALF = 0.45, WIDE = 1.06, FIRST = 0.75, START = -0.95, FRONT = -0.45;
const rad = (d) => (d * Math.PI) / 180, mod = (n, m) => ((n % m) + m) % m;
function eyeOf(s) {
  const c = Math.cos(rad(s.pt)), n = Math.sin(rad(s.pt)), z0 = s.cz + s.walk * STEP; // where the eye stands, and how it is tilted
  const E = (X, Y, Z) => { const dz = Z - z0, dh = s.ch - Y, f = Math.max(0.25, dz * c + dh * n); return [(FAR * (X - s.cx)) / f, (-FAR * (dz * n - dh * c)) / f]; };
  return Object.assign(E, { depth: (Y, Z) => (Z - z0) * c + (s.ch - Y) * n, top: phase(s.pt, 6.5, 12), front: 1 - phase(s.pt, 34, 48), horizon: -FAR * Math.tan(rad(s.pt)), first: Math.max(1, Math.floor(z0 / STEP) - 1), cx: s.cx });
}

// The list. The first ten strips are 1/2, 1/3 and the digits after the point of pi, the root of 2, e, 1/7, the golden ratio, ln 2, Euler's constant and the root of 3.
const KNOWN = ["500000", "333333", "141592653589793238462643383279", "414213562373095048801688724209", "718281828459045235360287471352", "142857", "618033988749894848204586834365", "693147180559945309417232121458", "577215664901532860606512090082", "732050807568877293527446341505"];
const strip = (n, j) => { const k = KNOWN[n - 1]; return k && (k.length === 6 || j <= k.length) ? (n === 1 && j > 1 ? 0 : +k[(j - 1) % k.length]) : Math.floor(hash(n * 71 + j, 3) * 10); };
const change = (d) => (d % 8) + 1; // always another digit, and never a 0 or a 9
const missing0 = (j) => change(strip(j, j));
const listed = (n, j, m) => (!m || n < m ? strip(n, j) : n === m ? missing0(j) : strip(n - 1, j)); // the list once the red strip lies in place m
const missing = (j, m) => change(listed(j, j, m));
const slotZ = (m) => (m < 1 ? lerp(FRONT, STEP, m) : m * STEP);

/** Ordinary drawing on a plane in space: o is where 0,0 lies, u and v are the steps to the right and down, in hundredths. */
function plane(g, E, o, u, v, draw) {
  const e = 0.02, p = E(...o), a = E(o[0] + u[0] * e, o[1] + u[1] * e, o[2] + u[2] * e), b = E(o[0] + v[0] * e, o[1] + v[1] * e, o[2] + v[2] * e), k = 100 * e, m = [(a[0] - p[0]) / k, (a[1] - p[1]) / k, (b[0] - p[0]) / k, (b[1] - p[1]) / k];
  g.ctx.save(); g.ctx.transform(...m, ...p); draw(m); g.ctx.restore();
}
const flat = [[1, 0, 0], [0, 0, -1]];

function block(g, look, E, X, Z, n) {
  const f = E.depth(H / 2, Z); if (f < 0.6) return;
  const c = n % 2 ? look.plaster : look.indigo, [x0, x1, z0, z1] = [X - HALF, X + HALF, Z - HALF, Z + HALF], big = (FAR / f) / g.px, pen = big > 26 ? { stroke: look.edge, width: clamp(big / 90, 0.5, 1.3) } : {};
  if (big > 14) g.poly([E(x1, 0, z0), E(x1 + H * 0.7, 0, z0), E(x1 + H * 0.7, 0, z1), E(x1, 0, z1)], { fill: look.shadow, alpha: 0.34 });
  g.poly([E(x0, H, z0), E(x1, H, z0), E(x1, H, z1), E(x0, H, z1)], { fill: shade(c, n % 2 ? 0.55 : 0.24), ...pen });
  if (E.cx > x1) g.poly([E(x1, 0, z0), E(x1, 0, z1), E(x1, H, z1), E(x1, H, z0)], { fill: shade(c, -0.26), ...pen });
  if (E.cx < x0) g.poly([E(x0, 0, z0), E(x0, 0, z1), E(x0, H, z1), E(x0, H, z0)], { fill: shade(c, n % 2 ? 0.2 : 0.1), ...pen });
  g.poly([E(x0, 0, z0), E(x1, 0, z0), E(x1, H, z0), E(x0, H, z0)], { fill: c, ...pen });
  if (big < 9) return;
  const text = String(n), size = text.length > 2 ? 40 : text.length > 1 ? 54 : 66, print = { fill: n % 2 ? look.indigo : look.plaster, weight: 600 };
  plane(g, E, [X, H, Z], [1, 0, 0], [0, 0, -1], (m) => { const k = E.top * clamp((Math.abs(m[3]) * size / g.px - 5) / 5); if (k > 0) g.type(text, [0, 3], size * 1.06, { ...print, alpha: k }); });
  if (big > 40) { const i = 0.06; g.line([E(x0 + i, i, z0), E(x0 + i, H - i, z0), E(x1 - i, H - i, z0)], { stroke: shade(c, n % 2 ? 0.9 : 0.4), width: 1, alpha: 0.8 }); }
  plane(g, E, [X, H / 2, z0], [1, 0, 0], [0, -1, 0], () => g.type(text, [0, 2], size, { ...print, alpha: E.front * clamp((big - 9) / 6) }));
}
function thread(g, look, E, a, b, Z, t) {
  if (t <= 0) return; const f = E.depth(0.5, Z), a9 = clamp((f - 1.8) / 0.8); if (a9 <= 0) return;
  const w = Math.max((0.042 * FAR) / f, 0.5 * g.px), p = E(a, 0.5, Z), q = E(lerp(a, b, t), 0.5, Z);
  if (w > 1.6 * g.px) g.line([E(a, 0, Z - 0.02), E(lerp(a, b, t) + 0.3, 0, Z - 0.02)], { stroke: look.shadow, thick: w, alpha: 0.24 * a9 }).line([p, q], { stroke: shade(look.point, -0.55), thick: w + 1.6 * g.px, alpha: a9 });
  g.line([p, q], { stroke: look.point, thick: w, alpha: a9 });
  if (w > 3 * g.px) g.line([[p[0], p[1] - w * 0.2], [q[0], q[1] - w * 0.2]], { stroke: shade(look.point, 0.45), thick: w * 0.24, alpha: 0.8 });
}

/** The two rows of blocks, from the horizon to the eye. */
function avenue(g, s, E, look) {
  const N = E.first + 95, M = s.gone > 0 ? Math.max(N, 132) : N, items = [], inf = 9e4, evens = s.out > 0 && s.gone < 0.999, wall = (x0, x1, c, z9 = (N + 1) * STEP) => { g.poly([E(x0, H, z9), E(x1, H, z9), E(x1, H, inf), E(x0, H, inf)], { fill: shade(c, 0.2) }).poly([E(x1, 0, z9), E(x1, H, z9), E(x1, H, inf), E(x1, 0, inf)], { fill: shade(c, -0.12) }); };
  wall(LEFT - HALF, LEFT + HALF, mix(look.plaster, look.indigo, 0.5));
  if (evens && s.out > 0.99) wall(RIGHT + HALF + 30 * s.gone ** 2, RIGHT - HALF + 30 * s.gone ** 2, look.indigo, (M + 1) * STEP);
  if (s.tie > 0.9) g.poly([E(LEFT + HALF, 0.5, (N + 1) * STEP), E(RIGHT - HALF, 0.5, (N + 1) * STEP), E(0, 0.5, inf)], { fill: look.point, alpha: phase(s.tie, 0.9, 1) });
  for (let n = E.first; n <= M; n++) {
    if (n <= N) items.push([n * STEP, 1, () => block(g, look, E, LEFT, n * STEP, n)]);
    if (evens) { const a = Math.min(0.12, n * 0.012), e = phase(s.out, a, a + 0.36), c = phase(s.close, 0.42 + a, 0.86 + a), Z = lerp(2 * n, n, c) * STEP; if (e > 0) items.push([Z, 0, () => block(g, look, E, lerp(LEFT, RIGHT, e) + 30 * s.gone ** 2, Z, 2 * n)]); }
    if (n > N) continue;
    if (s.tie > 0) { const a = 0.72 * (1 - 1 / (1 + (n - E.first) * 0.16)); items.push([n * STEP, 2, () => thread(g, look, E, LEFT + HALF, RIGHT - HALF, n * STEP, phase(s.tie, a, a + 0.28))]); }
    if (s.both > 0) { const X = LEFT - 3.3 - 14 * (1 - phase(s.both, 0, 0.7)) ** 2; items.push([n * STEP, 0, () => block(g, look, E, X, n * STEP, 2 * n)], [n * STEP, 2, () => thread(g, look, E, LEFT - HALF, LEFT - 3.3 + HALF, n * STEP, phase(s.both, 0.66 + Math.min(0.14, n * 0.02), 0.86 + Math.min(0.14, n * 0.02)))]); }
  }
  items.sort((a, b) => b[0] - a[0] || a[1] - b[1]); for (const i of items) i[2]();
}

/** A paper strip lying at Z, from X to the right edge of the page. */
function paperAt(g, look, E, x1, X, Z, up = 0) {
  const f = E.depth(up, Z), end = E.cx + (x1 * f * 1.12) / FAR + 1; if (X > end) return end; const q = (d, y, w = 0.62) => [E(X + d, y, Z - w), E(end, y, Z - w), E(end, y, Z + w), E(X + d, y, Z + w)], big = FAR / f / g.px, tall = Math.abs(E(X, 0, Z - 0.62)[1] - E(X, 0, Z + 0.62)[1]) / g.px, near = clamp((tall - 4) / 9);
  g.poly(q(0.05, 0).map((p, i) => [p[0], p[1] + (i < 2 ? (0.07 * FAR) / f : 0)]), { fill: look.shadow, alpha: 0.4 * near });
  g.poly(q(0, up), { fill: look.plaster }); if (near > 0) g.poly(q(0, up), { stroke: look.edge, width: clamp(big / 90, 0.5, 1.2), alpha: near }); return end;
}
function digit(g, E, text, X, Z, up, fill, a = 1) { plane(g, E, [X, up, Z], ...flat, (m) => { const tall = Math.abs(m[3]) * 100 / g.px, k = a * clamp((tall - 3.5) / 3); if (k > 0) g.type(String(text), [0, 4], 104, { fill, weight: 500, alpha: k }); }); }
const spot = (j) => FIRST + (j - 1) * WIDE;

function list(g, s, E, look, view) {
  const N = 64, inf = 9e4, m = s.slot, rows = [], x1 = view[2], comes = (n) => (34 + 1.3 * n * STEP) * (1 - phase(s.strips, Math.min(0.4, n * 0.03), Math.min(0.4, n * 0.03) + 0.6)) ** 2;
  { const Z = (N + 0.6) * STEP, a = E(START + comes(N), 0, Z); if (a[0] < x1) g.poly([a, [x1, a[1]], [x1, E.horizon], E(START + (comes(N) / (34 + 1.3 * N * STEP)) * 1.6 * inf, 0, inf)], { fill: mix(look.plaster, look.ground, 0.27) }); }
  for (let n = N; n >= 1; n--) { const at = n + Math.min(clamp(m), 1 - clamp(m - n)); rows.push({ n, at, X: START + comes(n) }); }
  for (const r of rows) r.end = paperAt(g, look, E, x1, r.X, r.at * STEP);
  // the slanting line, painted over the first digit of the first strip, the second of the second, and on
  const head = s.run, D = (k) => [spot(k), k * STEP], L = Math.hypot(WIDE, STEP), px = (0.33 * STEP) / L, pz = (0.33 * WIDE) / L;
  if (head > 0.53) { const [a, b] = [D(0.52), D(head > 55 ? 4e4 : head)]; g.poly([E(a[0] - px, 0, a[1] + pz), E(a[0] + px, 0, a[1] - pz), E(b[0] + px, 0, b[1] - pz), E(b[0] - px, 0, b[1] + pz)], { fill: look.point, stroke: shade(look.point, -0.55), width: 1 }); }
  const ink = (j, at) => mix(look.ink, look.plaster, head > j ? clamp(1.3 - Math.abs(at - j) * 2.6) : 0);
  for (const r of rows) {
    const Z = r.at * STEP; if (Math.abs(E(0, 0, Z - 0.5)[1] - E(0, 0, Z + 0.5)[1]) / g.px < 3.5) continue;
    digit(g, E, "0.", r.X + 0.55, Z, 0, look.soft);
    for (let j = 1; spot(j) + r.X - START < r.end; j++) digit(g, E, strip(r.n, j), spot(j) + r.X - START, Z, 0, ink(j, r.at));
  }
  // the red strip on its way into the list
  if (m > 0) { const Z = slotZ(m), f = m < 1 ? m : m % 1, up = 0.5 * Math.sin(Math.PI * f) ** 2, end = paperAt(g, look, E, x1, START, Z, up), at = Z / STEP;
    if (up < 0.05 && head > 1) { const c = m, b = 0.5; g.poly([E(spot(c - b * 0.73) - px, 0, (c - b * 0.73) * STEP + pz), E(spot(c - b * 0.73) + px, 0, (c - b * 0.73) * STEP - pz), E(spot(c + b * 0.73) + px, 0, (c + b * 0.73) * STEP - pz), E(spot(c + b * 0.73) - px, 0, (c + b * 0.73) * STEP + pz)], { fill: look.point, alpha: 1 - up * 20 }); }
    digit(g, E, "0.", START + 0.55, Z, up, look.soft); for (let j = 1; spot(j) < end; j++) digit(g, E, missing0(j), spot(j), Z, up, mix(look.point, look.plaster, up < 0.05 ? clamp(1.3 - Math.abs(at - j) * 2.6) : 0)); }
  if (head > -3.9 && head < 40) { const [X, Z] = D(head), f = E.depth(0.3, Z), p = E(X, 0.36, Z), r = (0.38 * FAR) / f, q = E(X + 0.3, 0, Z); g.ellipse(q, r * 1.15, r * 0.8, { fill: look.shadow, alpha: 0.4 }); ball(g, look, p, { r }); }
}

/** The changed digits. Each one leaves the slanting line as a tile, turns over on the way and lands in front, side by side with the others. */
function tiles(g, s, E, look, view) {
  const m = s.slot, lo = Math.floor(m), f = m - lo, fresh = m > 0 && m < 1, end = E.cx + (view[2] * E.depth(0, FRONT)) / FAR + 1, d = 0.62;
  const tile = (X, Y, Z, w, face, back, wide = WIDE) => {
    const a = [Math.sin(w), -Math.cos(w)], P = (x, k) => E(X + x * wide / 2, Y + a[0] * d * k, Z + a[1] * d * k), quad = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], front = (quad[1][0] - quad[0][0]) * (quad[3][1] - quad[0][1]) > 0, k = FAR / E.depth(Y, Z), g0 = E(X + 0.4 * Y, 0, Z), lift = Math.min(1, Y);
    g.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => { const q = E(X + (x * wide) / 2 + 0.7 * Y, 0, Z + z * d * Math.max(0.1, Math.abs(Math.cos(w)))); return [q[0], q[1] + 0.07 * k]; }), { fill: look.shadow, alpha: 0.4 - 0.12 * lift });
    g.poly(quad, { fill: front ? look.plaster : shade(look.plaster, 0.3 - 0.4 * Math.abs(Math.sin(w))), stroke: look.edge, width: 1.1 });
    const [text, color] = front ? face : back, v = front ? a : [-a[0], -a[1]];
    plane(g, E, [X, Y, Z], [1, 0, 0], [0, ...v], () => g.type(String(text), [0, 4], 104, { fill: color, weight: 600 }));
  };
  const zero = fresh ? phase(m, 0.5, 0.95) : phase(s.write, 0, 2.5); if (zero > 0) tile(START + 0.45 - 16 * (1 - zero), 0, FRONT, 0, ["0.", look.soft], ["0.", look.soft], 0.9 + 0.22);
  const n = Math.min(26, Math.ceil((end - FIRST) / WIDE) + 1);
  for (let j = n; j >= 1; j--) {
    const q = fresh ? phase(m, 0.42 + Math.min(0.2, j * 0.02), 0.78 + Math.min(0.2, j * 0.02)) : phase(s.write, j * 0.8, j * 0.8 + 3); if (q <= 0) continue;
    const X = spot(j);
    if (q < 1) { const e = q; tile(X, 1.7 * Math.sin(Math.PI * e), lerp(j * STEP, FRONT, e), Math.PI * phase(e, 0.12, 0.9), [listed(j, j, fresh ? 1 : 0), look.ink], [missing(j, fresh ? 1 : 0), look.point]); continue; }
    const a = missing(j, fresh ? 1 : lo), b = missing(j, fresh ? 1 : Math.ceil(m)), t = a === b || fresh ? 0 : phase(f, 0.2 + Math.min(0.3, j * 0.03), 0.6 + Math.min(0.3, j * 0.03));
    tile(X, 0.62 * Math.abs(Math.sin(Math.PI * t)), FRONT, Math.PI * t, [a, look.point], [b, look.point]);
  }
  if (s.match > 0) for (let j = 9; j >= 1; j--) { const t = phase(s.match, 0.08 * (j - 1), 0.4 + 0.07 * (j - 1)), X = spot(j) + 0.42; if (t > 0) { const a = E(X, 0.05, FRONT + 0.62), b = E(X, 0.05, lerp(FRONT + 0.62, j * STEP + 0.3, t)), w = (0.05 * FAR) / E.depth(0, j); g.line([a, b], { stroke: shade(look.point, -0.55), thick: w + 1.4 * g.px }).line([a, b], { stroke: look.point, thick: w }); } }
}

/** On a phone the first screen is seen from higher up, so the two rows fill it from top to bottom. */
const seen = (s, tall) => (tall && s.poster > 0 ? { ...s, pt: s.pt + 18 * s.poster, ch: s.ch + 2.9 * s.poster } : s);
const GRAND = { cx: 0, ch: 2.6, cz: -4, pt: 6 }, PAIRS = { out: 1, close: 1 }, LIST = { out: 1, close: 1, gone: 1, strips: 1 }, ABOVE = { cx: 4.2, ch: 12, cz: -1.6, pt: 56 };
const word = (m) => `0.${range(5, (i) => missing(i + 1, m)).join("")}…`;
export default {
  ask: "Are there more whole numbers than even ones?",
  opening: { ...GRAND, walk: 0, out: 0, close: 0, tie: 0, gone: 0, strips: 0, run: -4, write: 0, match: 0, slot: 0, both: 0, poster: 0 },
  frame: [-500, -330, 1000, 640], tall: [-250, -330, 500, 640],
  title: { at: "tl", set: { ...PAIRS, tie: 1, poster: 1 }, frame: [-560, -420, 1120, 800], room: [0, 0, 1, 1], tall: [-318, -450, 636, 900], tallRoom: [0, 0.24, 1, 1] },
  beats: [
    { say: "Whole numbers stand in a row that never ends. Every second one is even, so there seem to be only half as many.", at: "r", set: { cx: 0.1, ch: 4.1, cz: -3.3, pt: 20 }, frame: [-560, -370, 720, 760], room: [0, 0, 0.7, 1], tall: [-440, -430, 520, 680] },
    { say: "Give the even ones a row of their own and let them close up. 2 stands across from 1, 4 across from 2, 6 across from 3.", at: "l", set: { ...PAIRS, cx: 0, ch: 5.2, cz: -4.2, pt: 26 }, frame: [-330, -330, 660, 640], tall: [-300, -360, 600, 660] },
    { say: "Tie each number to its double. Walk as far as you like, and everyone has a partner. Nobody is left over.", at: "r", set: { ...PAIRS, tie: 1, cx: 0.3, ch: 3.8, cz: -3.2, pt: 25 }, frame: [-530, -250, 940, 580], room: [0, 0, 0.66, 1], tall: [-430, -390, 800, 660] },
    { say: "There are as many of one as of the other.", at: "tl", set: { ...PAIRS, tie: 1, ch: 3.2, cz: -3.6, pt: 12, walk: 40.6 }, frame: [-600, -390, 1200, 820], room: [0, 0, 1, 1], tall: [-510, -420, 1020, 860], tallRoom: [0, 0.1, 1, 1] },
    { say: "Now give the row other partners. Each strip is a number between 0 and 1, and its digits never end.", at: "l", set: { ...LIST, cx: 2.4, ch: 6.5, cz: -5, pt: 31 }, frame: [-500, -320, 860, 620], room: [0.3, 0, 1, 1], tall: [-508, -330, 590, 640] },
    { say: "Suppose this list held every one of them. Run along the slant, through the first digit of the first strip, the second of the second, the third of the third.", at: "l", set: { ...LIST, ...ABOVE, run: 7.35 }, frame: [-565, -330, 900, 740], room: [0.33, 0, 1, 1], tall: [-560, -330, 700, 760] },
    { say: "Swap each digit you touched for another one from 1 to 8, and lay the new ones side by side. The first differs from the first strip, the second from the second strip, and so on down the list.", at: "l", set: { ...LIST, ...ABOVE, run: 60, write: 34, match: 1 }, frame: [-575, 8, 650, 622], room: [0.36, 0, 1, 1], tall: [-530, 20, 490, 600] },
    { say: "However long the list, this number is not on it.", size: "l", at: "tl", set: { ...LIST, run: 60, write: 34, cx: 3.4, ch: 5, cz: -8, pt: 13 }, frame: [-640, -480, 1280, 930], room: [0, 0, 1, 1], tall: [-570, -420, 760, 900], tallRoom: [0, 0.14, 1, 1] },
    { say: "Even numbers can wait in line, so each one gets a partner. The numbers between 0 and 1 can't. Whatever line you make, some of them are not in it.", at: "bl", set: { ...LIST, run: 60, write: 34, both: 1, poster: 0.6, cx: -1.5, ch: 5.4, cz: -6.4, pt: 20 }, frame: [-640, -430, 1280, 910], room: [0, 0, 1, 1], tall: [-405, -600, 860, 1020] },
  ],
  play: { say: "Slip the red strip into the list, anywhere you like. Try to make a list with nothing missing.", at: "l", set: { ...LIST, ...ABOVE, ch: 11.4, run: 60, write: 34, slot: 0, both: 0, poster: 0 }, frame: [-575, -340, 920, 960], room: [0.33, 0, 1, 1], tall: [-560, -320, 700, 930] },
  handles: [{ key: "slot", min: 0, max: 6, step: 1, glide: true, from: 10, label: "Place of the red strip in the list, 0 for outside it", value: (s) => { const m = Math.round(s.slot); return m ? `The red strip is number ${m} on the list now, and ${word(m)} is missing` : `${word(0)} is not on the list`; }, at: (s, env) => { const m = s.slot, f = m < 1 ? m : m % 1; return eyeOf(seen(s, env.tall))(0.15, 0.5 * Math.sin(Math.PI * f) ** 2, slotZ(m)); } }],
  draw(g, s, env) {
    const look = env.look, E = eyeOf(seen(s, env.tall)), [x0, y0, x1, y1] = env.view, y = Math.max(y0, E.horizon), low = mix(look.ground, look.plaster, 0.34);
    g.flood(look.ground); g.rect(x0, y, x1 - x0, y1 - y + 2, { fill: g.linear([0, E.horizon], [0, E.horizon + 760], [[0, mix(look.ground, look.shadow, 0.12)], [0.12, look.ground], [1, low]]) });
    if (s.strips > 0) list(g, s, E, look, env.view);
    avenue(g, s, E, look);
    if (s.write > 0 && s.strips > 0) tiles(g, s, E, look, env.view);
  },
  notes: {
    answer: "No. Pair every whole number with its double and nobody on either side is left over, so there are as many even numbers as whole ones. But some things are too many to pair with a list. From any list of numbers between 0 and 1 you can build a missing one. So infinity comes in more than one size.",
    meet: [
      ["A full hotel", "Give a hotel endless rooms and fill them all. Ask each guest to move one room up, and the first room is free. David Hilbert, a German mathematician, told this story in his lectures in the 1920s."],
      ["The first strips", "They are real numbers: a half, a third, and then the digits after the point of pi and of the square root of 2. Knowing them by name doesn't help. One is still missing."],
      ["Georg Cantor", "He showed in 1891 that a list of endless strings always misses one, with this same slanting line. His strings were made of two letters, m and w."],
    ],
    number: ["1891", "The year Georg Cantor published the slanting line. In 1874 he had printed his first proof that some endless collections are larger than others."],
    wrong: ["Endless is endless, so all endless things come to the same amount.", "The whole numbers and the even ones match. The points on a line outnumber them both."],
    about: { name: "Cantor's diagonal argument", wiki: "https://en.wikipedia.org/wiki/Cantor%27s_diagonal_argument" }, see: ["mathematics/prime-numbers", "mathematics/fractal", "mathematics/pigeonhole-principle"],
  },
};
