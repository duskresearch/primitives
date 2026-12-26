// The boat, the round of sea it can see, the chart and the sandglass for the page on dead reckoning.
import { P, TAU, add, clamp, dist, hash, lerp, noise2, phase, polar, rad, range, sub, through, unit, perp } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { compassFace, onMap, up } from "./parts.mjs";

// ---- The boat: a 12 meter sloop. f runs from stern (0) to bow (1), s to the right-hand side, u up, all in boat lengths.
const beam = (q) => (q > 0.42 ? 0.158 * (1 - ((q - 0.42) / 0.58) ** 1.9) : 0.158 - 0.05 * ((0.42 - q) / 0.42) ** 2), sheer = (q) => 0.072 + 0.16 * (q - 0.35) ** 2;
/** o: { at: chart point, z: height of the water, heading: degrees, L: length, t: seconds, alpha } */
export function sloop(w, look, { at, z = 0, heading = 0, L = 40, t = 0 }) {
  const { g } = w, a = rad(heading), F = [Math.sin(a), Math.cos(a)], S = [Math.cos(a), -Math.sin(a)], roll = rad(9 + 1.6 * Math.sin(t * 1.1)), c = Math.cos(roll), n = Math.sin(roll), big = L / g.px > 130;
  const sp = (f, s, u) => { const S1 = s * c + u * n, U = u * c - s * n; return [at[0] + L * ((f - 0.5) * F[0] + S1 * S[0]), -at[1] + L * ((f - 0.5) * F[1] + S1 * S[1]), z + L * U]; }, p = (f, s, u) => w.p(sp(f, s, u));
  const norm = (A, B, C) => { const u = B.map((v, i) => v - A[i]), v = C.map((k, i) => k - A[i]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1; return m.map((k) => k / l); };
  const face = (q, color, o = {}) => { let m = norm(q[0], q[1], q[2]); if (!w.faces(m)) { if (o.out && m.map((v) => v * o.out).some(Number.isNaN)) return; m = m.map((v) => -v); } const f = w.tone(m, color); g.poly(q.map(w.p), { fill: f, stroke: o.line ?? f, width: o.line ? o.width ?? 0.9 : 0.6 }); };
  const N = 22, qs = range(N + 1, (i) => i / N), edge = { stroke: look.edge, width: clamp(L / g.px / 110, 0.7, 1.3) }, thin = { stroke: look.edge, width: 0.8, alpha: 0.75 };
  // shadow on the water, light from the upper left
  onMapNow(w, z, () => { const cast = (f, s, u) => { const q = sp(f, s, 0); return [q[0] + L * u * 0.34, -q[1] + L * u * 0.24]; }; g.poly([...qs.map((q) => cast(q, beam(q), 0.09)), ...[...qs].reverse().map((q) => cast(q, -beam(q), 0.0))], { fill: look.shadow, alpha: 0.3 }).poly([cast(0.6, 0, 0.16), cast(0.6, 0, 1.1), cast(0.13, 0.16, 0.2)], { fill: look.shadow, alpha: 0.18 }).poly([cast(0.98, 0, 0.1), cast(0.6, 0, 0.95), cast(0.6, 0.1, 0.14)], { fill: look.shadow, alpha: 0.18 }); });
  // topsides: the far side first, then the near one
  const side = (sd) => { const m = sp(0.5, sd, 0).map((v, i) => v - sp(0.5, 0, 0)[i]); if (!w.faces(m)) return; for (let i = 0; i < N; i++) { const [A, B] = [qs[i], qs[i + 1]], row = (k) => [A, B].map((q) => sp(q - 0.05 * q ** 6 * k, sd * beam(q) * (1 - 0.16 * k), sheer(q) * (1 - k))); const [x0, x1] = [row(0), row(0.72)], x2 = row(1); face([x0[0], x0[1], x1[1], x1[0]], look.paper); face([x1[0], x1[1], x2[1], x2[0]], look.slate); } g.line([qs.map((q) => p(q - 0.05 * q ** 6, sd * beam(q) * 0.84, 0)), [p(1, 0, sheer(1)), p(0.95, 0, 0)]], edge); };
  const back = w.faces([-F[0], -F[1], 0]);
  side(-1); side(1);
  if (back) { const T = (k) => [-1, 1].map((sd) => sp(0, sd * beam(0) * (1 - 0.16 * k), sheer(0) * (1 - k))), [a0, a1] = T(0), [b0, b1] = T(0.72), [c0, c1] = T(1); face([a0, a1, b1, b0], look.paper); face([b0, b1, c1, c0], look.slate); g.poly([a0, a1, c1, c0].map(w.p), edge); }
  // deck, cockpit, cabin
  const deck = [...qs.map((q) => p(q, beam(q), sheer(q))), ...[...qs].reverse().map((q) => p(q, -beam(q), sheer(q)))], ring = (f0, f1, w0, w1, u) => [p(f0, -w0, u), p(f1, -w1, u), p(f1, w1, u), p(f0, w0, u)];
  g.poly(deck, { fill: mix(look.straw, look.paper, 0.5) });
  if (big) g.with({ clip: deck }, () => g.line(range(13, (i) => { const s = (i - 6) * 0.026; return qs.map((q) => p(q, s, sheer(q))); }), { stroke: look.wood, width: 0.7, alpha: 0.45 }));
  g.poly(deck, edge);
  g.poly(ring(0.09, 0.35, 0.074, 0.088, 0.078), { fill: shade(look.wood, -0.18), stroke: look.edge, width: 0.9 });
  if (big) { g.poly(ring(0.09, 0.35, 0.036, 0.044, 0.06), { fill: shade(look.wood, 0.18) }).line(range(4, (i) => { const s = (i - 1.5) * 0.02; return [p(0.1, s, 0.06), p(0.34, s, 0.06)]; }), thin).line([p(0.03, 0, 0.1), p(0.21, 0.02, 0.125)], { stroke: look.edge, thick: L * 0.02 }).line([p(0.03, 0, 0.1), p(0.21, 0.02, 0.125)], { stroke: look.brass, thick: L * 0.012 }); }
  const roof = [[0.37, 0.092], [0.6, 0.082], [0.7, 0.052]], R0 = 0.07, R1 = 0.122, edgeOf = (sd, u, k = 1) => roof.map(([f, s]) => sp(f, sd * s * k, u));
  for (const sd of [-1, 1]) { const m = sp(0.5, sd, 0).map((v, i) => v - sp(0.5, 0, 0)[i]); if (!w.faces(m)) continue; const lo = edgeOf(sd, R0), hi = edgeOf(sd, R1, 0.94); for (let i = 0; i < 2; i++) face([lo[i], lo[i + 1], hi[i + 1], hi[i]], look.paper, { line: look.edge }); if (big) for (const f of [0.42, 0.5]) { const s = sd * 0.0885; g.poly([p(f, s, 0.086), p(f + 0.05, s * 0.985, 0.086), p(f + 0.05, s * 0.975, 0.108), p(f, s * 0.985, 0.108)], { fill: look.slate, stroke: look.edge, width: 0.7 }); } }
  if (back) { const l = edgeOf(-1, R0)[0], r = edgeOf(1, R0)[0]; face([l, r, edgeOf(1, R1, 0.94)[0], edgeOf(-1, R1, 0.94)[0]], look.paper, { line: look.edge }); if (big) g.poly([p(0.37, -0.026, 0.074), p(0.37, 0.026, 0.074), p(0.37, 0.024, 0.118), p(0.37, -0.024, 0.118)], { fill: shade(look.wood, -0.2), stroke: look.edge, width: 0.7 }); }
  else { const l = edgeOf(-1, R0)[2], r = edgeOf(1, R0)[2]; face([l, r, edgeOf(1, R1, 0.94)[2], edgeOf(-1, R1, 0.94)[2]], look.paper, { line: look.edge }); }
  g.poly([...edgeOf(-1, R1, 0.94), ...edgeOf(1, R1, 0.94).reverse()].map(w.p), { fill: shade(look.paper, 0.35), stroke: look.edge, width: 0.9 });
  if (big) g.poly(ring(0.38, 0.47, 0.034, 0.034, 0.126), { fill: look.wood, stroke: look.edge, width: 0.8 }).poly(ring(0.78, 0.86, 0.03, 0.024, 0.105), { fill: look.wood, stroke: look.edge, width: 0.8 });
  // rig and sails, set for wind from the left
  const mast = 0.6, dir = (d) => [[-Math.cos(rad(d)), Math.sin(rad(d))], [Math.sin(rad(d)), Math.cos(rad(d))]];
  const main = (x, b) => { const [d, m] = dir(17 + 9 * b), k = 0.46 * (1 - b) ** 0.82 + 0.012, o = 0.42 * x * (1 - x) * k; return sp(mast + d[0] * k * x + m[0] * o, d[1] * k * x + m[1] * o, 0.2 + 0.93 * b); };
  const jib = (x, b) => { const [d, m] = dir(13 + 7 * b), k = 0.4 * (1 - b) + 0.002, o = 0.44 * x * (1 - x) * k; return sp(lerp(0.985, mast + 0.01, b) + d[0] * k * x + m[0] * o, d[1] * k * x + m[1] * o, lerp(0.15, 1.0, b) + 0.02 * x); };
  const sail = (S1, foot) => {
    const X = 7, cloth = shade(look.paper, 0.4), B = range(10, (i) => i / 9), col = (i) => B.map((b) => S1(i / X, b));
    for (let i = 0; i < X; i++) { const A = col(i), C = col(i + 1); let m = norm(A[3], C[3], A[6]); if (!w.faces(m)) m = m.map((v) => -v); const f = mix(w.tone(m, cloth), cloth, 0.5); g.poly([...A, ...C.reverse()].map(w.p), { fill: f, stroke: f, width: 0.7 }); }
    if (big) g.line([0.16, 0.33, 0.5, 0.67, 0.83].map((b) => range(8, (i) => w.p(S1(i / 7, b)))), { stroke: look.edge, width: 0.7, alpha: 0.32 });
    g.poly([...col(0), ...col(X).reverse(), ...range(8, (i) => S1(1 - i / 7, 0))].map(w.p), edge);
    if (foot) g.line([p(mast, 0, 0.19), w.p(S1(1.02, 0))], { stroke: look.edge, thick: L * 0.022 }).line([p(mast, 0, 0.19), w.p(S1(1.02, 0))], { stroke: look.wood, thick: L * 0.014 });
  };
  g.line([[p(0.985, 0, sheer(1)), p(mast, 0, 1.16)], [p(0, 0, sheer(0)), p(mast, 0, 1.18)]], thin);
  const pole = () => g.line([p(mast, 0, 0.12), p(mast, 0, 1.2)], { stroke: look.edge, thick: L * 0.026 }).line([p(mast, 0, 0.12), p(mast, 0, 1.2)], { stroke: look.wood, thick: L * 0.016 });
  if (w.depth(sp(1, 0, 0)) > w.depth(sp(0, 0, 0))) { sail(jib); pole(); sail(main, 1); } else { sail(main, 1); pole(); sail(jib); }
  const [d] = dir(26), k = 0.17, flag = (v, e) => sp(mast + d[0] * k * v, d[1] * k * v + 0.012 * Math.sin(v * 6 - t * 5) * v, 1.185 + e * 0.034 * (1 - v)); // the pennant, the only red on the boat
  g.poly([...range(9, (i) => flag(i / 8, 1)), ...range(9, (i) => flag(1 - i / 8, -1))].map(w.p), { fill: look.route, stroke: look.edge, width: 0.8 });
}
/** Paint on the plane at height z at once, without the depth sort. */
function onMapNow(w, z, draw) { const { g } = w, a = w.p([0, 0, z]), b = w.p([1, 0, z]), c = w.p([0, -1, z]), m = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]], px = g.px, k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); if (k < 1e-3) return; g.ctx.save(); g.ctx.transform(...m, a[0], a[1]); g.px = px / k; draw(g); g.ctx.restore(); g.px = px; }

// ---- The sea: a round piece of water as wide as the crew can see
const CREST = [...range(9, (i) => [i / 8 - 0.5, -0.27 * Math.sin((i / 8) * Math.PI)]), ...range(9, (i) => [0.5 - i / 8, -0.11 * Math.sin((i / 8) * Math.PI)])];
/** Little crests in rows across the wind. c: center, R: radius, L: boat length, off: how far the water has slid. */
function crests(g, look, c, R, L, t, off, inView, near, hush) {
  const dx = L * 0.5, dy = L * 0.3, a = rad(-24), ca = Math.cos(a), sa = Math.sin(a), lit = [], dim = [], o = [off[0] * ca + off[1] * sa, -off[0] * sa + off[1] * ca];
  const M = Math.min(R, near * L), rim = Math.min(R, M); // farther out than this nothing is in view, or the water is calm
  for (let j = Math.floor((-M - o[1]) / dy); j <= (M - o[1]) / dy; j++) for (let i = Math.floor((-M - o[0]) / dx) - 1; i <= (M - o[0]) / dx; i++) {
    const h = hash(i * 131 + j * 17, 5), u = (i + (j & 1) / 2 + 0.5 * (h - 0.5)) * dx + o[0], v = (j + 0.5 * (hash(i + j * 311, 6) - 0.5)) * dy + o[1], q = [c[0] + u * ca - v * sa, c[1] + u * sa + v * ca], l = Math.hypot(u, v);
    if (l > rim * 0.95 || !inView(q)) continue;
    const k = dx * (0.34 + 0.4 * hash(i * 7 + j, 7)) * (0.72 + 0.28 * Math.sin(t * 0.9 + h * TAU)) * clamp((rim - l) / (0.12 * rim)) * hush(q);
    if (k < 0.02 * L) continue;
    (h > 0.42 ? lit : dim).push(CREST.map(([x, y]) => [q[0] + k * (x * ca - y * sa), q[1] + k * (x * sa + y * ca)]));
  }
  g.poly(dim, { fill: shade(look.sea, -0.3), alpha: 0.5 }).poly(lit, { fill: look.paper, alpha: 0.5 });
}
/** o: { at, R, h: thickness of the slab, heading, L, t, off, wake: 0-1, near: how many boat lengths out the crests go, calm: 0-1 keeps the water smooth under a title at the bottom left } */
export function water(w, look, { at, R, h, heading, L, t, off = [0, 0], wake = 1, near = 7.5, calm = 0 }) {
  const { g } = w, top = up(at, h), se = Math.abs(w.p([0, 1, 0])[1] - w.p([0, 0, 0])[1]) || Math.hypot(...sub(w.p([1, 0, 0]), w.p([0, 0, 0]))), c = w.p(top), deep = w.p(up(at, 0))[1] - c[1], C = shade(look.sea, 0);
  const flat = Math.hypot(...sub(w.p([0, 0, 0]), w.p([0, 0, 1]))); // 0 when we look straight down
  const ry = R * Math.sqrt(Math.max(0, 1 - flat * flat));
  if (deep > 0.3) {
    g.shadow([c[0] + R * 0.05, c[1] + deep + ry * 0.16], R * 1.16, ry * 1.12, 0.3);
    const wall = [...range(61, (i) => { const a = (i / 60) * Math.PI; return [c[0] + R * Math.cos(a), c[1] + ry * Math.sin(a)]; }), ...range(61, (i) => { const a = Math.PI - (i / 60) * Math.PI; return [c[0] + R * Math.cos(a), c[1] + deep + ry * Math.sin(a)]; })];
    g.poly(wall, { fill: g.linear([c[0] - R, 0], [c[0] + R, 0], [[0, shade(look.sea, -0.12)], [0.28, shade(look.sea, 0.12)], [0.7, shade(look.sea, -0.26)], [1, shade(look.sea, -0.5)]]) }).poly(wall, { fill: g.linear([0, c[1]], [0, c[1] + ry + deep], [[0, alpha(look.shadow, 0)], [1, alpha(look.shadow, 0.42)]]) });
    g.line(range(4, (k) => range(49, (i) => { const a = lerp(0.06, 0.94, i / 48) * Math.PI; return [c[0] + R * Math.cos(a), c[1] + ry * Math.sin(a) + deep * (0.2 + 0.2 * k) + deep * 0.05 * Math.sin(i * 0.9 + k * 2 + t * 0.6)]; })), { stroke: look.paper, width: 0.8, alpha: 0.28 }).poly(wall, { stroke: look.edge, width: 1.2 });
  } else onMapNow(w, h, () => { for (const [d, a] of [[0.1, 0.08], [0.06, 0.1], [0.03, 0.12]]) g.circle([at[0] + R * d, at[1] + R * d], R, { fill: look.shadow, alpha: a }); });
  onMapNow(w, h, () => {
    const flood = R > 200; g.circle(at, R, { fill: flood ? C : g.radial(at, R, [[0, shade(C, 0.14)], [0.75, C], [1, shade(C, -0.12)]]), stroke: look.edge, width: 1.3 });
    const m = g.ctx.getTransform(), W = g.ctx.canvas.width, H = g.ctx.canvas.height, seen = (q) => { const v = m.transformPoint({ x: q[0], y: q[1] }); return v.x > -40 && v.y > -40 && v.x < W + 40 && v.y < H + 40; };
    const hush = (q) => { if (!calm) return 1; const v = m.transformPoint({ x: q[0], y: q[1] }), tall = H > W; return 1 - calm * clamp((v.y / H - (tall ? 0.76 : 0.67)) / 0.06) * clamp(((tall ? 2 : 0.62) - v.x / W) / 0.06); };
    crests(g, look, at, R, L, t, off, seen, near, hush);
    if (wake > 0) g.with({ at, rot: rad(heading), alpha: wake }, () => { // the wake: two arms and a churned trail
      const far = Math.min(2.6 * L, R * 0.8), arm = (sd, k) => range(20, (i) => { const v = i / 19; return [sd * L * (0.09 + k * v * far / L * 0.24), 0.36 * L + v * far]; }), fade = g.linear([0, 0.4 * L], [0, 0.4 * L + far], [[0, alpha(look.paper, 0.9)], [1, alpha(look.paper, 0)]]);
      g.line([arm(-1, 1), arm(1, 1)], { stroke: fade, thick: L * 0.024 }).line([arm(-1, 0.55), arm(1, 0.55)], { stroke: fade, thick: L * 0.016, dash: [L * 0.16, L * 0.09], dashAt: -t * L * 0.22 }).line([[0, 0.46 * L], [0, 0.46 * L + far * 0.8]], { stroke: fade, thick: L * 0.06, dash: [L * 0.05, L * 0.1], dashAt: -t * L * 0.22, alpha: 0.6 });
      for (const sd of [-1, 1]) g.line(range(9, (i) => { const v = i / 8; return [sd * L * (0.02 + 0.2 * v), L * (-0.5 + 0.34 * v)]; }), { stroke: look.paper, thick: L * 0.018, alpha: 0.7 });
    });
  });
}

// ---- The chart. 10 units are 1 kilometer; the harbor is at 0, 0
/** On a phone the chart is turned, and runs on past the screen. */
export const page = (tall) => ({ x0: -330, y0: -480, x1: tall ? 960 : 700, y1: tall ? 600 : 365 });
const COAST = (() => { const p = through([[-128, -510], [-84, -440], [-66, -380], [-30, -300], [-58, -214], [-34, -140], [-62, -78], [-20, -34], [-3, -9], [-13, 0], [-2, 10], [-26, 42], [-20, 104], [14, 146], [2, 190], [44, 240], [22, 300], [56, 352], [40, 420], [78, 500], [50, 640]], 14); return p.map(([x, y], i) => [x + 5 * noise2(x / 17, y / 17, 3) + 2.5 * noise2(x / 6, y / 6, 8), y + 4 * noise2(y / 14, x / 14, 5)]); })();
const LANDFORM = [[-340, -510], ...COAST, [-340, 640]], ROSE = [606, 262];
const WAY = [[[0, 0], [160, -93]], [[160, -93], [328, -14]], [[328, -14], [470, -133]], [[470, -133], [631, -226]], [[0, 0], [470, -43]], [[470, -43], [631, -121]], [[550, -75], [631, -121]]]; // no numbers where the navigator will draw
const DEPTHS = range(110, (i) => { const x = 40 + 900 * hash(i, 31), y = -440 + 780 * hash(i, 32); return [x, y, Math.round(12 + 0.16 * x + 26 * noise2(x / 130, y / 130, 12) + 8 * hash(i, 33))]; }).filter(([x, y], i, all) => all.slice(0, i).every((q) => dist(q, [x, y]) > 66) && [[...ROSE, 66], [560, -49, 44], [262, 190, 84], [171, 134, 84], [440, 270, 90]].every(([a, b, r]) => dist([a, b], [x, y]) > r) && WAY.every(([a, b]) => dist(a, [x, y]) + dist(b, [x, y]) > dist(a, b) * 1.05 + 9));
export function chartPaper(w, look, o = {}) {
  const { x0, y0, x1, y1 } = page(o.tall), box = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  return onMap(w, (g) => {
    for (let d = 0.8; d < 8; d += 0.8) g.poly(box.map(([a1, b]) => [a1 + d, b + d * 0.8]), { fill: look.shadow, alpha: 0.036 });
    g.poly(box, { fill: look.paper });
    g.with({ clip: box }, () => {
      for (const [d, k] of [[30, 0.1], [21, 0.2], [13, 0.32], [6, 0.5]]) g.line(COAST, { stroke: mix(look.paper, look.sea, k), thick: 2 * d });
      g.line([...range(12, (i) => [[-200 + 100 * i, y0], [-200 + 100 * i, y1]]), ...range(10, (i) => [[x0, -400 + 100 * i], [x1, -400 + 100 * i]])], { stroke: look.sea, thick: 0.6, alpha: 0.55, cap: "butt" });
      for (const [x, y, d] of DEPTHS) g.type(String(d), [x, y], 8.5, { fill: look.slate, alpha: 0.6, italic: true });
      g.poly(LANDFORM, { fill: mix(look.straw, look.paper, 0.35), stroke: look.edge, width: 1.3 });
      for (const [x, y, r] of [[-92, -250, 26], [-98, -52, 22], [-84, 120, 30], [-60, 186, 18], [-176, -160, 38], [-186, 26, 32], [-150, 226, 30], [-196, -330, 34], [-270, -70, 30], [-262, 130, 34]]) g.line([1, 0.68, 0.36].map((k) => { const l = range(25, (i) => polar(r * k * (1 + 0.16 * Math.sin(i * 1.05 + r)), (i / 24) * TAU, [x, y])); l[24] = l[0]; return l; }), { stroke: look.wood, width: 0.9, alpha: 0.7 });
      g.with({ at: ROSE }, () => compassFace(g, look, { r: 46, needle: null, numbers: 0 }));
      range(4, (i) => g.rect(326 + 50 * i, 286, 50, 6, { fill: i % 2 ? look.paper : look.edge, stroke: look.edge, thick: 0.8 })); for (const [x, s] of [[326, "0"], [426, "10"], [526, "20 km"]]) g.type(s, [x, 274], 12, { fill: look.edge, weight: 600 });
    });
    const e = 7; g.poly([[x0 + e, y0 + e], [x1 - e, y0 + e], [x1 - e, y1 - e], [x0 + e, y1 - e]], { stroke: look.edge, thick: 2 }).poly([[x0 + 12, y0 + 12], [x1 - 12, y0 + 12], [x1 - 12, y1 - 12], [x0 + 12, y1 - 12]], { stroke: look.edge, thick: 0.7 }).poly(box, { stroke: look.edge, width: 1.1 });
  });
}
/** The harbor on the chart: a few houses, two walls and a lighthouse. */
export function harbor(g, look) {
  g.line([[[-6, -13], [9, -8]], [[-4, 13], [8, 9]]], { stroke: look.edge, thick: 3.4 }).line([[[-6, -13], [9, -8]], [[-4, 13], [8, 9]]], { stroke: look.slate, thick: 2 });
  for (const [x, y, r] of [[-22, -8, 0.2], [-26, 4, -0.1], [-19, 14, 0.4], [-36, -5, 0], [-35, 12, 0.3]]) g.with({ at: [x, y], rot: r }, () => g.rect(-3, -2, 9, 7, { fill: look.shadow, alpha: 0.25 }).rect(-4, -3, 8, 3, { fill: shade(look.wood, 0.3) }).rect(-4, 0, 8, 3, { fill: shade(look.wood, -0.2) }).rect(-4, -3, 8, 6, { stroke: look.edge, thick: 0.6 }));
}
/** A ship's compass as a brass ring around the boat. a: 0-1, it closes in from off the page. Its paper never turns: north stays north, and the bow points at a number. */
export function card(g, look, c, L, heading, a) {
  const k = 16 ** (1 - a), r0 = 0.93 * L * k, r1 = 1.36 * L * k, q = (d, r) => polar(r, rad(d - 90), c), loop = (r, o = 0) => range(121, (i) => add(polar(r, (i / 120) * TAU, c), [o, o]));
  g.wedge(c, r0, -Math.PI / 2, rad(heading - 90), { fill: look.straw, alpha: 0.55 * a }).line([[c, q(0, r0)], [c, q(heading, r0)]], { stroke: look.edge, width: 1.8, alpha: a });
  for (const [o, e] of [[0.09, 0.12], [0.05, 0.16]]) g.poly([loop(r1 * 1.03, o * L), loop(r0 * 0.97, o * L)], { fill: look.shadow, alpha: e, rule: "evenodd" });
  g.poly([loop(r1), loop(r0)], { fill: g.linear(add(c, [-r1, -r1]), add(c, [r1, r1]), [[0, shade(look.paper, 0.35)], [0.6, look.paper], [1, shade(look.paper, -0.14)]]), rule: "evenodd" });
  const from = r0 + 0.03 * L * k, tick = (every, l) => range(360 / every, (i) => [q(i * every, from), q(i * every, from + l * L * k)]);
  g.line(tick(2, 0.05), { stroke: look.edge, thick: 0.007 * L }).line(tick(10, 0.09), { stroke: look.edge, thick: 0.014 * L });
  range(12, (i) => g.with({ at: q(i * 30, r0 + (i % 3 ? 0.225 : 0.255) * L * k), rot: rad(i * 30) }, () => g.type(i % 3 ? String(i * 30) : "NESW"[i / 3], [0, 0], L * (i % 3 ? 0.13 : 0.22), { fill: look.edge, weight: i % 3 ? 600 : 700 })));
  for (const [r, t] of [[r0, 0.055], [r1, 0.075]]) g.circle(c, r, { stroke: look.edge, thick: (t + 0.016) * L }).circle(c, r, { stroke: g.linear(add(c, [-r, -r]), add(c, [r, r]), [[0, shade(look.brass, 0.5)], [0.45, look.brass], [1, shade(look.brass, -0.35)]]), thick: t * L }).circle(c, r - t * L * 0.2, { stroke: shade(look.brass, 0.55), thick: 0.01 * L, alpha: 0.7 });
  g.poly([q(heading, r0 + 0.1 * L), q(heading - 4.5, r0 - 0.06 * L), q(heading + 4.5, r0 - 0.06 * L)], { fill: look.route, stroke: look.edge, width: 1.3 });
}
/** A buoy that floats. o: { at, z, h, t } */
export function buoy(w, look, { at, z = 0, h = 26, t = 0 }) {
  const b = up(at, z), turn = [["y", 5 * Math.sin(t * 1.2)]];
  return w.lathe({ at: b, turn, profile: [[h * 0.3, 0], [h * 0.34, h * 0.16], [h * 0.12, h * 0.3], [h * 0.06, h * 0.86]], color: look.straw, creases: [1, 2], n: 32, layer: 6 }).sphere({ at: [b[0] + 0.08 * h * Math.sin(t * 1.2), b[1], b[2] + h * 0.96], r: h * 0.12, color: look.brass, layer: 6.1 });
}

/** A sandglass standing on the page, h high, centered on at. run: 0 is just turned, 1 is empty. */
export function sandglass(g, look, at, h, run) {
  g.with({ at, scale: h / 100 }, () => {
    const r = (y) => 2.2 + 21 * Math.sin((clamp(Math.abs(y) / 38) * Math.PI) / 2) ** 1.5, wall = (a, b, k = 1) => range(25, (i) => { const y = lerp(a, b, i / 24); return [r(y) * k, y]; }), shape = (a, b, k) => { const R = wall(a, b, k); return [...R, ...R.map(([x, y]) => [-x, y]).reverse()]; };
    g.shadow([4, 50], 40, 7, 0.4);
    for (const x of [-25, 25]) g.rect(x - 2, -42, 4, 84, { fill: g.linear([x - 2, 0], [x + 2, 0], [[0, shade(look.wood, 0.3)], [0.5, look.wood], [1, shade(look.wood, -0.35)]]), stroke: look.edge, width: 1 });
    const glass = shape(-40, 40, 1); g.poly(glass, { fill: alpha(look.paper, 0.5) });
    // sand in each bulb by volume: solve for the surface that holds the right share
    const vol = (a, b) => { let v = 0; for (let i = 0; i < 40; i++) v += r(lerp(a, b, (i + 0.5) / 40)) ** 2; return (v * Math.abs(b - a)) / 40; }, V = vol(-30, -1), find = (f, lo, hi) => { for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; f(m) ? (lo = m) : (hi = m); } return lo; };
    const y1 = find((y) => vol(y, -1) > V * (1 - run), -30, -1), y2 = find((y) => vol(y, 39) < V * run, 39, 1), sand = g.linear([-22, 0], [22, 0], [[0, shade(look.straw, 0.25)], [0.5, look.straw], [1, shade(look.straw, -0.28)]]);
    if (run < 0.995) g.poly([...shape(y1, -0.5, 0.93)], { fill: sand }).ellipse([0, y1], r(y1) * 0.93, r(y1) * 0.14, { fill: shade(look.straw, -0.14) }).line([[0, -2], [0, 38]], { stroke: look.straw, thick: 1.6 });
    if (run > 0.005) { const R = shape(y2, 39, 0.93), peak = Math.min(9, r(y2) * 0.5) * (1 - 0.4 * run); g.poly(R, { fill: sand }).poly([[-r(y2) * 0.93, y2 + 0.3], [0, y2 - peak], [r(y2) * 0.93, y2 + 0.3]], { fill: sand }); }
    g.poly([...wall(-37, -3, 0.72).map(([x, y]) => [-x, y]), ...wall(-3, -37, 0.56).map(([x, y]) => [-x, y])], { fill: shade(look.paper, 0.8), alpha: 0.7 }).poly([...wall(37, 4, 0.72).map(([x, y]) => [-x, y]), ...wall(4, 37, 0.56).map(([x, y]) => [-x, y])], { fill: shade(look.paper, 0.8), alpha: 0.5 }).poly(glass, { stroke: look.edge, width: 1.2 });
    for (const y of [-47, 40]) g.rect(-32, y, 64, 7, { fill: g.linear([-32, 0], [32, 0], [[0, shade(look.brass, 0.1)], [0.3, shade(look.brass, 0.4)], [0.7, look.brass], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.2, r: 2 });
  });
}
