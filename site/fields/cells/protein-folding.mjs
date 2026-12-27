// One real protein, 35 links long, in true proportion: 3.95 units = 0.1 nm. Every place of the chain comes from _protein-folding.mjs.
// k runs 0 folded, 1 pulled out straight, 2 folded again by itself, 3 pulled out again. Turning it is real: the links are points in space.
import { clamp, hash, lerp, phase, range, spread } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { lumps, near, water } from "./parts.mjs";
import { FOLD, NAMES, PULL } from "./_protein-folding.mjs";

const N = 35, S = 3.95, OILY = new Set(["ILE", "VAL", "LEU", "PHE", "CYS", "MET", "ALA"]); // the links that water holds least, on Kyte and Doolittle's scale
const SIZE = { GLY: 1.5, ALA: 1.8, SER: 1.8, ASP: 2, ASN: 2, THR: 2, PRO: 2, VAL: 2.1, LEU: 2.25, MET: 2.25, GLU: 2.15, GLN: 2.15, LYS: 2.2, HIS: 2.3, ARG: 2.35, PHE: 2.5, TRP: 2.6 };
const oily = NAMES.map((n) => OILY.has(n)), size = NAMES.map((n) => SIZE[n] * S);
/** A step of a path at any place between two stored ones, on a smooth curve through four of them. */
function step(path, u) {
  const x = clamp(u) * (path.length - 1), i = Math.min(Math.floor(x), path.length - 2), t = x - i, [a, b, c, d] = [path[Math.max(0, i - 1)], path[i], path[i + 1], path[Math.min(path.length - 1, i + 2)]];
  return b.map((q, j) => q + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * q + 4 * c[j] - d[j] + t * (3 * (q - c[j]) + d[j] - a[j]))));
}
const chainAt = (k) => (k <= 1 ? step(PULL, k) : k <= 2 ? step(FOLD, k - 1) : step(PULL, k - 2));
const straight = (k) => phase(k <= 1 ? k : k <= 2 ? 1 - (k - 1) * 3 : k - 2, 0.55, 1);
// the three coils, and how far each link goes along with its coil when the protein is opened
const COIL = [5, 14.5, 26.5], follow = (i, v) => (i <= 9.5 ? v[0] : i < 12.5 ? lerp(v[0], v[1], (i - 9.5) / 3) : i <= 17 ? v[1] : i < 20.5 ? lerp(v[1], v[2], (i - 17) / 3.5) : v[2]);

/** The links on the page: back[i] and side[i] are [x, y, depth]. */
function place(k, { yaw = 0, pitch = 0, roll = 0, spin = 0, at = [0, 0], open = 0, t = 0, warm = 0, seed = 0 }) {
  const X = chainAt(k), w = straight(k), [a, b, c, e] = [yaw, pitch, roll, spin].map((d) => (d * Math.PI) / 180), [ca, sa, cb, sb, cc, sc, ce, se] = [a, b, c, e].flatMap((v) => [Math.cos(v), Math.sin(v)]);
  const P = range(2 * N, (j) => {
    const i = j % N; let x = X[3 * j] * S, y = X[3 * j + 1] * S, z = X[3 * j + 2] * S;
    y += w * (26 * Math.sin(x / 88 + 0.6) + 7 * Math.sin(x / 31)); // a loose chain is never dead straight
    if (warm) { const q = warm * (0.5 + w); x += q * Math.sin(t * 1.9 + i * 1.3 + seed); y += q * 1.5 * Math.sin(t * 1.4 + i * 0.9 + seed * 2) + q * 1.2 * Math.sin(t * 2.7 + j * 2.1); }
    [x, z] = [x * ca + z * sa, z * ca - x * sa]; [y, z] = [y * cb - z * sb, y * sb + z * cb]; [x, y] = [x * cc - y * sc, x * sc + y * cc]; if (spin) [y, z] = [y * ce - z * se, y * se + z * ce];
    return [x + at[0], y + at[1], -z]; // the page counts y downward, so the reader stands on the side of small z. Any other way the coils would wind to the left, and no protein's do
  });
  if (open) { const mid = (f, m) => [0, 1].map((q) => range(m, (n) => P[N + f(n)][q]).reduce((s, v) => s + v, 0) / m), all = mid((n) => n, N), v = [[1, 9], [12, 6], [20, 13]].map(([f, m]) => { const p = mid((n) => f + n, m), d = [p[0] - all[0], p[1] - all[1]], l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l]; }); P.forEach((p, j) => { const i = j % N; for (const q of [0, 1]) p[q] += open * follow(i, v.map((u) => u[q])); }); }
  const B = P.slice(0, N); // a little rounding, so that the cord bends like a cord
  return { back: B.map((p, i) => (i && i < N - 1 ? p.map((v, q) => v * 0.68 + (B[i - 1][q] + B[i + 1][q]) * 0.16) : p)), side: P.slice(N), w };
}
const wetLook = (look, k) => ({ ...look, teal: mix(mix(look.teal, look.cream, 0.48), look.ground, k), cream: mix(look.cream, look.ground, k * 0.7), edge: mix(look.edge, look.ground, k) });
const PAIR = [5, 9]; // the two yellow links that bump into each other first
/** 0 where the words stand on a wide screen, 1 elsewhere. dry: [left, right, top] shares of the screen. */
const words = (env, dry, p) => { if (env.tall) return 1; const [x0, y0, x1, y1] = env.view, x = (p[0] - x0) / (x1 - x0), y = (p[1] - y0) / (y1 - y0), e = (v, d) => (d > 0 ? phase(v, d - 0.02, d + 0.005) : 1); return Math.min(e(x, dry[0]), e(1 - x, dry[1]), e(y, dry[2])); };
/** The protein, back to front. wet: 0 to 1 brings in the water that holds on to the green links. */
function protein(g, look, M, { wet = 0, t = 0, dim = 0, thin = 0, shut = 0, far = 400 }) {
  const { back, side, w } = M, cord = mix(look.cream, look.wheat, 0.16), items = [], fade = (c, z) => mix(c, shade(look.ground, -0.45), clamp(0.17 - z / 170, 0, 0.42) + dim);
  const c = [0, 1].map((q) => side.reduce((s, p) => s + p[q], 0) / N), cr = (a, b, d, e, u) => b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a)));
  const round = new Set(); // the ends of cord that show, because a ball stands between them and the next piece, or the next piece turns away
  for (let i = 0; i < N - 1; i++) {
    const q = [back[Math.max(0, i - 1)], back[i], back[i + 1], back[Math.min(N - 1, i + 2)]], pts = range(8, (n) => [0, 1].map((x) => cr(q[0][x], q[1][x], q[2][x], q[3][x], -0.05 + (1.1 * n) / 7))), z = (back[i][2] + back[i + 1][2]) / 2, col = fade(cord, z);
    items.push([z, () => { const W = 7.4 * (1 + 0.12 * thin); const tip = i === 0 ? pts[0] : i === N - 2 ? pts[7] : null, cap = (r, d, fill) => tip && g.circle([tip[0] - d, tip[1] - d * 1.35], r, { fill }); cap(W / 2 + g.px, 0, look.edge); g.line(pts, { stroke: look.edge, thick: W + 2 * g.px, cap: "butt" }); g.line(pts, { stroke: shade(col, -0.2), thick: W, cap: "butt" }); cap(W / 2, 0, shade(col, -0.2)); g.line(pts.map(([x, y]) => [x - 0.8, y - 1.1]), { stroke: col, thick: W * 0.7, cap: "butt" }); cap(W * 0.35, 0.8, col);
      for (const e of [0, 1]) if (round.has(i * 2 + e)) { const p = pts[e * 7]; g.circle(p, W / 2 + g.px, { fill: look.edge }).circle(p, W / 2, { fill: shade(col, -0.2) }).line(pts, { stroke: shade(col, -0.2), thick: W, cap: "butt" }).circle([p[0] - 0.8, p[1] - 1.1], W * 0.35, { fill: col }).line(pts.map(([x, y]) => [x - 0.8, y - 1.1]), { stroke: col, thick: W * 0.7, cap: "butt" }); } g.line(pts.map(([x, y]) => [x - 1.5, y - 2]), { stroke: shade(col, 0.42), thick: 1.2, cap: "butt" }); }, i]);
  }
  side.forEach((p, i) => {
    const col = fade(oily[i] ? look.wheat : look.teal, p[2]), b = back[i];
    items.push([p[2] - 0.5, () => g.line([b, p], { stroke: look.edge, thick: 5 + 2 * g.px }).line([b, p], { stroke: shade(cord, -0.12), thick: 5 })]);
    items.push([p[2], () => lumps(g, look, [[p[0], p[1], size[i] * (1 - 0.3 * thin)]], col), -1, p, size[i]]);
    if (wet > 0 && !oily[i]) { // water holds on: on the side away from the chain, or away from the middle once it is folded
      const u = [p[0] - b[0], p[1] - b[1]], v = [p[0] - c[0], p[1] - c[1]], a0 = Math.atan2(lerp(v[1] / 40, u[1] / 8, w), lerp(v[0] / 40, u[0] / 8, w)), lone = phase(Math.hypot(...v) / 34 - 0.35 + w, 0.5, 0.72);
      if (lone > 0.2) for (const s of [-1, 1]) { const come = phase(wet, 0.3 * hash(i, 3), 0.7 + 0.3 * hash(i, 3)), a = a0 + s * 0.52 + 0.1 * Math.sin(t * 1.6 + i * 2 + s), r = size[i] + 6.2 + (1 - come) * far; items.push([p[2] - 1, () => water(g, wetLook(look, 0), { at: [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)], rot: a + 0.3 * Math.sin(t + i * 3 + s), scale: 1.35 * lone })]); }
    }
  });
  if (shut > 0) { // the water around two yellow links. They give it nothing to hold, so each one turns to the next
    const [a, b] = PAIR.map((i) => side[i]), ax = Math.atan2(b[1] - a[1], b[0] - a[0]), h = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, R = size[PAIR[0]] + 9.5 + (1 - shut) * far, n = 13, turn = Math.PI * R, all = 4 * h + 2 * turn, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * all, [x, y, q] = u < 2 * h ? [u - h, -R, 0] : u < 2 * h + turn ? [h + R * Math.sin((u - 2 * h) / R), -R * Math.cos((u - 2 * h) / R), (u - 2 * h) / R] : u < 4 * h + turn ? [3 * h + turn - u, R, Math.PI] : [-h - R * Math.sin((u - 4 * h - turn) / R), R * Math.cos((u - 4 * h - turn) / R), Math.PI + (u - 4 * h - turn) / R];
      const p = [m[0] + x * Math.cos(ax) - y * Math.sin(ax) + 0.8 * Math.sin(t * 1.7 + i), m[1] + x * Math.sin(ax) + y * Math.cos(ax) + 0.8 * Math.sin(t * 1.3 + i * 2)];
      let d = 1e9; side.forEach((l, j) => { if (!PAIR.includes(j)) d = Math.min(d, Math.hypot(l[0] - p[0], l[1] - p[1]) - size[j]); }); back.forEach((l) => { d = Math.min(d, Math.hypot(l[0] - p[0], l[1] - p[1]) - 4); });
      const k = phase(d, 2, 5); if (k > 0.2) items.push([Math.min(a[2], b[2]) - 1, () => water(g, wetLook(look, 0.12), { at: p, rot: q + ax + 0.25 * Math.sin(t + i * 2), scale: 1.35 * k })]);
    }
  }
  items.sort((a, b) => a[0] - b[0]); const turn = []; items.forEach((q, n) => { if (q[2] >= 0) turn[q[2]] = n; });
  for (let i = 0; i < N - 1; i++) for (const e of [0, 1]) { const m = i + (e ? 1 : -1), p = back[i + e]; if (turn[m] < turn[i] && m >= 0 && m < N - 1) { const u = [back[i + 1][0] - back[i][0], back[i + 1][1] - back[i][1]], v = [back[m + 1][0] - back[m][0], back[m + 1][1] - back[m][1]]; if ((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1) < 0.3) round.add(i * 2 + e); else for (let n = turn[m] + 1; n < turn[i]; n++) { const q = items[n]; if (q[3] && Math.hypot(q[3][0] - p[0], q[3][1] - p[1]) < q[4] + 4) { round.add(i * 2 + e); break; } } } }
  items.forEach((q) => q[1]());
}
/** Loose water behind the chain. It keeps off the links. */
function loose(g, look, env, M, { wet, t, dry, shut }) {
  const [x0, y0, x1, y1] = env.view, gap = 27, all = M.side.concat(M.back), out = (1 - wet) * (y1 - y0) * 1.15;
  for (let i = Math.floor(x0 / gap) - 1; i <= x1 / gap + 1; i++) for (let j = Math.floor(y0 / gap) - 1; j <= y1 / gap + 1; j++) {
    const n = i * 71 + j * 137, p = [(i + 0.5 + 0.36 * spread(n, 1)) * gap + 3 * Math.sin(t * 0.8 + n), (j + 0.5 + 0.36 * spread(n, 2)) * gap + 3 * Math.sin(t * 0.7 + n * 2)];
    let d = 1e9; for (const q of all) d = Math.min(d, Math.hypot(q[0] - p[0], q[1] - p[1])); if (shut) for (const q of PAIR) d = Math.min(d, Math.hypot(M.side[q][0] - p[0], M.side[q][1] - p[1]) - 12 * shut); const k = phase(d, 28, 30.5) * words(env, dry, p); if (k < 0.2) continue;
    water(g, wetLook(look, 0.4), { at: [p[0] + 0.3 * spread(n, 4) * out, p[1] - out * (1 + 0.5 * hash(n, 5))], rot: hash(n, 3) * 6 + 0.5 * Math.sin(t + n), scale: 1.35 * k });
  }
}
// The thread the protein holds on to: actin, drawn true. Each ball of it is 2.75 nm further along and turned 166.6 degrees to the left.
const RISE = 27.5 * S, TWIST = (-166.6 * Math.PI) / 180, AXIS = 218, KNOBS = range(100, (i) => { const z = 1 - (2 * (i + 0.5)) / 100, a = i * 2.39996, d = Math.sqrt(1 - z * z); return [z * 84 + 9 * spread(i, 4), d * Math.cos(a) * 86 + 9 * spread(i, 5), d * Math.sin(a) * 86, 21 + 7 * hash(i, 3), i]; });
/** One ball of the thread, turned about the thread as far as its place in line asks. */
const BALLS = range(17, (n) => { const a = (n - 7) * TWIST, c = Math.cos(a), s = Math.sin(a); return [[0, 0, 78, 0], ...KNOBS.map(([x, y, z, r, i]) => [x, y * c + z * s, r, i, z * c - y * s]).filter((q) => q[4] > -30).sort((p, q) => p[4] - q[4])]; });
const seat = (j) => ({ x: j * RISE, a: j * TWIST, y: AXIS - AXIS * Math.cos(j * TWIST), z: Math.sin(j * TWIST) });
function thread(g, look, env, come) {
  const color = mix(look.stain, look.cream, 0.42), dx = (1 - come) * 900, js = range(17, (i) => i - 7).sort((a, b) => Math.sin(a * TWIST) - Math.sin(b * TWIST));
  for (const j of js) { const at = [j * RISE + dx, AXIS - 74 * Math.cos(j * TWIST) + (1 - come) * Math.max(260, env.view[3] + 30)], z = Math.sin(j * TWIST); if (near(env, at[0] - 130, at[1] - 130, at[0] + 130, at[1] + 130)) g.with({ at }, () => { const c = mix(color, z < 0 ? look.stain : look.cream, Math.abs(z) * 0.22); lumps(g, look, BALLS[j + 7].map(([x, y, q, i]) => [x, y, q, shade(c, 0.07 * spread(i, 6))]), c); }); }
}
// where the other copies are: seat on the thread, place in the last picture, and how each is turned there
const COPIES = [[1, 152, 0], [2, 304, 0], [3, 456, 0], [-2, -76, 132], [-1, 76, -132], [4, 228, 132], [5, 380, 132], [6, 380, -132], [-3, 76, 132], [7, 228, -132], [8, 532, -132], [-4, 532, 132]].map(([j, x, y]) => ({ j, x, y }));
const kick = (env) => { const q = env.since?.free ?? Infinity; return q < 6 ? 5 * q * Math.exp(-1.7 * q) : 0; }; // let go, it shakes harder for a moment
const PLACE = (s, env, still) => place(s.k, { yaw: s.yaw + (still ? 0 : s.sway * 7 * Math.sin(env.t * 0.45)), pitch: s.pitch, roll: env.tall ? s.rollT : s.roll, open: s.open, t: env.t ?? 0, warm: still ? 0 : s.warm + kick(env) });

// turned so that the links known to grip actin (23, 24, 29, 30, 34 and 35) point down, at the thread. Most of the yellow is then out of sight
const BALL = { yaw: 15, pitch: 0, roll: 60, rollT: 60 };

export default {
  ask: "A protein starts out as a loose chain. How does it find its one working shape with nobody to fold it?",
  live: true, still: 0.6,
  opening: { k: 0.3, yaw: 0, pitch: 0, roll: -34, rollT: -58, open: 0, wet: 0, dl: 0, dr: 0, dt: 0, warm: 0.9, sway: 1, seat: 0, many: 0, shut: 0 },
  frame: [-78, -190, 330, 290], tall: [-100, -245, 235, 340],
  title: { set: {}, frame: [-66, -104, 172, 168], tall: [-70, -150, 150, 215], room: [0.42, 0.07, 1.03, 0.97], tallRoom: [0.02, 0.08, 1.02, 0.76], at: "bl" },
  beats: [
    { say: "Your cells build every protein as a chain, one link at a time. This is the tail end of a real one, 35 links long.", at: "bl", set: { k: 1, roll: -14, rollT: -58, sway: 0 }, frame: [-14, -146, 490, 196], tall: [-10, -430, 280, 440], room: [0.015, 0.08, 0.985, 0.82] },
    { say: "Water sticks to the green links. The yellow ones are oily, and water has nothing on them to hold.", at: "tl", set: { k: 1, roll: 0, rollT: -14, wet: 1, sway: 0, dt: 0.27 }, frame: [138, -34, 172, 78], tall: [142, -88, 118, 120], room: [0, 0.22, 1, 1] },
    { say: "Everything down here is always shaking. When two yellow links bump together, the water around them closes up and shuts them in, so they stay together.", at: "r", set: { k: 1.133, yaw: 20, pitch: -60, roll: 0, rollT: 0, wet: 1, warm: 1.2, sway: 0, dr: 0.41, shut: 1 }, frame: [54, -64, 104, 80], tall: [64, -78, 88, 124], room: [0, 0.02, 0.66, 1] },
    { say: "Yellow link by yellow link, the chain packs itself into a ball.", at: "l", size: "l", set: { k: 2, wet: 1, ...BALL, dl: 0.38 }, frame: [-72, -66, 144, 132], tall: [-72, -84, 144, 160], room: [0.34, 0.04, 1, 0.98] },
    { say: "Open it up. The chain has wound itself into three coils. Each one turns its yellow side to the middle and its green side to the water.", at: "r", set: { k: 2, open: 25, sway: 0.6, roll: 0, rollT: 90, yaw: -40, pitch: 40 }, frame: [-86, -80, 172, 152], tall: [-76, -88, 150, 178], room: [0.02, 0.06, 0.66, 0.98] },
    { say: "The shape does the job. This is the tail end of villin, a protein from the lining of the gut. One side of it fits a thread called actin, and that is where it grips.", at: "tl", set: { k: 2, seat: 1, sway: 0.3, ...BALL }, frame: [-190, -66, 660, 370], tall: [-130, -70, 330, 440], room: [0, 0.26, 1, 1] },
    { say: "This one folds in about 4 millionths of a second. The order of yellow and green along the chain decides which links get shut inside, so nearly every copy packs into the same shape.", at: "l", set: { k: 2, seat: 1, many: 1, sway: 0, warm: 0.5, ...BALL }, frame: [-70, -205, 560, 410], tall: [-90, -200, 330, 400], room: [0.36, 0.02, 1, 1] },
  ],
  play: { say: "Take the last link and pull the chain out straight. Then let go. Try to make it end up in any other shape.", at: "bl", set: { k: 2.6, roll: -13, rollT: -58, wet: 0, sway: 0.4, seat: 0, many: 1 }, frame: [-58, -138, 526, 208], tall: [-70, -410, 290, 480], room: [0.02, 0.1, 0.98, 0.84] },
  handles: [{ key: "k", min: 2, max: 3, label: "How far the last link is pulled out", from: 8, keeps: true, value: (s) => { const X = chainAt(s.k), d = Math.hypot(...[0, 1, 2].map((q) => X[3 * (2 * N - 1) + q] - X[3 * N + q])) / 10; return s.k < 2.04 ? "The chain is packed into its ball" : `The two ends of the chain are ${d.toFixed(1)} nanometers apart`; }, at: (s, env) => PLACE(s, env, true).side[N - 1].slice(0, 2) }],
  buttons: [{ name: "free", label: "Let go", from: 8, lasts: 2.4, set: { k: 2 } }],
  thumb: 4, strip: [1, 3, 4, 5],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0;
    if (s.wet > 0.01 && !env.thumb) loose(g, look, env, PLACE(s, env, true), { wet: s.wet, t, dry: [s.dl, s.dr, s.dt], shut: s.shut });
    const job = phase(s.seat, 0, 0.86) * (1 - phase(s.many, 0, 0.6)); if (job > 0.001) thread(g, look, env, job);
    // the copies ride in along the thread, each with the same side to it, then drift off into the last picture
    const main = PLACE(s, env); if (!s.open && s.seat < 0.01 && !env.thumb) { const w = main.side.map((p) => Math.exp(-(((p[0] - main.side[8][0]) ** 2 + (p[1] - main.side[8][1]) ** 2) / 4200))), all = w.reduce((a, v) => a + v, 0), m = [0, 1].map((q) => main.side.reduce((a, p, i) => a + p[q] * w[i], 0) / all); g.shadow([m[0] + 9, m[1] + 15], 56, 52, 0.22 * (1 - s.wet) * clamp((all - 9) / 9)); }
    const show = [];
    if (s.seat > 0.01) COPIES.forEach((c, i) => {
      const q = seat(c.j), ride = phase(s.seat, 0.15 + i * 0.02, 0.7 + i * 0.025), m = phase(s.many, 0.03 * i, 0.6 + 0.035 * i), at = [lerp(q.x, c.x, m) + (1 - ride) * (1500 + 200 * i), lerp(q.y, c.y, m) + (1 - ride) * 260 - 60 * Math.sin(Math.PI * m)];
      if (near(env, at[0] - 80, at[1] - 80, at[0] + 80, at[1] + 80)) show.push([lerp(q.z, 1, m), () => { g.shadow([at[0] + 8, at[1] + 14], 58, 54, 0.2); protein(g, look, place(2, { yaw: s.yaw, pitch: s.pitch, roll: env.tall ? s.rollT : s.roll, spin: (1 - m) * (((((q.a * 180) / Math.PI) % 360) + 540) % 360 - 180), at, t, warm: 0.5 }), { t }); }]);
    });
    show.push([0.99, () => { if (s.seat > 0.01) g.shadow([8, 14], 58, 54, 0.2 * s.seat); protein(g, look, main, { wet: s.wet, t, thin: s.open / 25, shut: s.shut, far: Math.hypot(env.view[2] - env.view[0], env.view[3] - env.view[1]) * 1.05 }); }]);
    show.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
  },
  notes: {
    answer: "A protein is a chain of links. Some links hold on to water and some are oily. In the shaking water of a cell the oily links get shut in together, and most chains pack into a ball around them. The order of the links decides which ones meet, so nearly every copy of a chain folds into the same shape.",
    meet: [
      ["A boiled egg", "Heat shakes the proteins of the egg white until they come open. Their oily links then grab the nearest neighbor, and the whole egg sets into a solid web."],
      ["Cystic fibrosis", "Most people with this illness are missing one link out of 1,480 in one protein. It folds badly, and the cell throws it away before it can do its job."],
      ["A Nobel Prize in a test tube", "Christian Anfinsen undid a protein until it stopped working, then took the chemicals away. It folded back and worked again with nothing to guide it."],
      ["Predicted by computer", "In 2020 the program AlphaFold learned to work out the shape of most proteins from the order of their links. It now covers more than 200 million."],
    ],
    number: ["35", "links in this piece of a protein, one of the smallest that folds on its own. Most of your proteins have several hundred, and many of those get help from other proteins while they fold."],
    about: { name: "Protein folding", wiki: "https://en.wikipedia.org/wiki/Protein_folding" }, see: ["cells/enzyme", "cooking/protein-setting", "cooking/emulsion", "ai/token"],
  },
};
