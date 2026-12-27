// A bicycle wheel under a fork with iron plates on it. Every wire is wound far tighter than any load, and the blue bar on it is as long as its pull.
// The pulls come from the wheel worked out as a stiff ring on springs: the weight takes pull away from the few wires under the hub and hardly touches the rest.
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, mod, part, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { SANS } from "../../engine/draw.mjs";
import { bar, KIND, near, slab, spokesOf, spot, turned, wheelShadow } from "./parts.mjs";

const K = KIND.bike, R = K.R, RIM = K.rim, N = 2 * K.spokes, FULL = 1000, STIFF = 1600; // FULL: the pull of an unloaded wire, in newtons
const PLATE = { r: 190, h: 22.5 }, KG = 20, CROWN = 384, TRAY = 452; // a disc of iron this big weighs 20 kg. CROWN, TRAY: heights above the axle
/** How much less a wire pulls, for each newton on the axle, when it stands `a` away from the bottom. */
const less = (a) => (2 / N) * range(24, (i) => Math.cos((i + 1) * a) / (1 + ((i + 1) ** 2 - 1) ** 2 / STIFF)).reduce((p, q) => p + q, 0);
export const pullOf = (kg, a) => FULL - kg * 9.81 * less(a);
const sinkOf = (kg) => 0.8 + 0.026 * kg, axle = (s) => [0, 0, R - sinkOf(s.load)], topOf = (s) => axle(s)[2] + TRAY + (s.load / KG) * PLATE.h;
/** While the camera goes in to the nut or comes back out (key: 0 to 1), the point it looks at moves in step with the scale, so the nut stays in view all the way. */
const NUT = [2, 624], CLOSE = 0.1, toward = (v, to, k) => (k < 0.001 || k > 0.999 ? v : to + ((v - to) * (CLOSE ** k - CLOSE)) / ((1 - CLOSE) * (1 - k)));
const view = (g, s) => { const o = { yaw: s.yaw, pitch: s.pitch }, e = space(g, o).p([toward(s.fx, NUT[0], s.key), 0, toward(s.fz, NUT[1], s.key)]); return space(g, { ...o, at: [-e[0], -e[1]] }); };

/** The tire, the rim and the hub of a bicycle wheel, without its wires. */
function ring(w, look, at, hub, turn) {
  const o = { at, axis: [0, 1, 0] }, L = near(w, at), ea = w.eye[1], n = K.tire.length - 1;
  turned(w, { ...o, profile: K.barrel, color: shade(look.steel, -0.12), gloss: 0.3, layer: L });
  turned(w, { ...o, at: hub, color: look.steel, gloss: 0.5, layer: L + 0.2, profile: [[0, -50], [5, -50], [5, -40], [11, -40], [13, -33], [27, -31], [27, -26], [12, -22], [12, 22], [27, 26], [27, 31], [13, 33], [11, 40], [5, 40], [5, 50], [0, 50]] });
  turned(w, { ...o, profile: K.tire, colors: range(n, (i) => (i < 2 || i > n - 3 ? look.steel : !K.tread.includes(i) && (i < 5 || i > n - 6) ? look.tan : look.rubber)), only: (i) => (ea > 0 ? i > 1 : i < n - 2), gloss: 0.1, layer: L + 0.5, crease: 0.72,
    warp: (q) => (q[2] < 0 ? [q[0], q[1], 0] : q), mark: { turn, half: 0.147, bands: K.mark }, ticks: [{ n: 150, turn, bands: [K.tread[0], K.tread.at(-1)], alpha: 0.45, min: 2 }] });
}
/** The top of the wheel from very near, drawn again with true curves: the rim with the two worn lines of the brake, its size stamped in it, and the tire on top. */
function crown(w, look, at, turn) {
  const { g } = w, k = clamp((0.34 - g.px) / 0.1); if (k <= 0) return;
  const P = [[296, -6], ...K.tire.slice(0, 10)], steel = look.steel, C = [shade(steel, -0.12), steel, steel, look.tan, look.tan, look.tan, look.rubber, look.rubber, look.rubber, look.rubber], half = 0.7, n = 90;
  const pt = ([r, y], th) => w.p([at[0] + r * Math.sin(th), at[1] + y, at[2] + r * Math.cos(th)]), arc = (q, a = -half, b = half) => range(n + 1, (i) => pt(q, lerp(a, b, i / n)));
  w.paint(at, () => g.with({ alpha: k }, () => {
    C.forEach((c, i) => { const p = P[i], q = P[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nr = (q[1] - p[1]) / l, na = (p[0] - q[0]) / l, tone = (th, col) => w.tone([Math.sin(th) * nr, na, Math.cos(th) * nr], col, 0.1), a = pt(p, -half), b = pt(p, half);
      const f = g.linear(a, b, [-1, -0.5, 0, 0.5, 1].map((u) => [(u + 1) / 2, tone(u * half, c)])); g.poly([...arc(p), ...arc(q).reverse()], { fill: f, stroke: f, width: 0.6 });
      const m = mod(turn + Math.PI, TAU) - Math.PI, t0 = Math.max(-half, m - 0.147), t1 = Math.min(half, m + 0.147); if (i > 2 && t1 > t0) { const red = mix(tone(m, look.mark), look.mark, 0.4); g.poly([...arc(p, t0, t1), ...arc(q, t0, t1).reverse()], { fill: red, stroke: red, width: 0.6 }); } });
    g.line([[302.4, -10.7], [310.6, -11.3]].map((q) => arc(q)), { stroke: shade(steel, -0.42), width: 1 }).line([[303.1, -10.75], [309.9, -11.25]].map((q) => arc(q)), { stroke: shade(steel, 0.6), width: 1 });
    g.line([arc(P[1]), arc(P[3])], { stroke: look.edge, width: 1.2 }).line(arc(P[0]), { stroke: look.edge, width: 1.5 });
  }), { layer: near(w, at) + 0.6 });
  const th = -0.128, c = Math.cos(th), e = Math.sin(th); w.decal([at[0] + 306.5 * e, at[1] - 11.1, at[2] + 306.5 * c], [c, 0, -e], [-e, 0, -c], () => g.with({ alpha: k }, () => g.type("622 × 18C", [0, 0.2], 3.9, { weight: 600, font: SANS, fill: shade(steel, -0.55), anchor: "middle", track: 0.3 })), { layer: near(w, at) + 0.61 });
}
/** The wires of one side, with a brass nut at the rim and a blue bar for the pull. */
function wires(w, look, s, at, hub, all, far) {
  const { g } = w, dim = far ? -0.14 : 0, d = K.wire, seg = [], bars = [], ticks = [], nuts = [];
  for (const q of all) {
    const k = q.n ? smooth(part(s.wires, (q.n / N) * 0.7, (q.n / N) * 0.7 + 0.3)) : 1, h = [q.hub[0] + hub[0] - at[0], q.hub[1], q.hub[2] + hub[2] - at[2]], a = w.p(h), b = w.p(q.rim), on = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    nuts.push([b, on(0.955)]); if (k < 0.004) continue;
    const T = pullOf(s.load, mod(q.a, TAU) - Math.PI) / FULL, loose = clamp(-T * 5), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, bow = (q.n ? 0 : s.bow) + 26 * loose * s.tight * k;
    seg.push(Math.abs(bow) > 0.05 ? range(25, (i) => { const [x, y] = on((i / 24) * k), m = bow * Math.sin((i / 24) * Math.PI); return [x + nx * m, y + ny * m]; }) : [a, on(k)]);
    const t = smooth(part(s.tight, (q.n / N) * 0.5, (q.n / N) * 0.5 + 0.5)) * k, end = 0.2 + 0.7 * Math.max(0, T) * t; if (t > 0.01 && T > 0.004) bars.push([on(0.2), on(end), q.side]);
    if (s.ghost > 0.01 && T < 0.96) { const e = on(0.9), z = on(end); ticks.push([z, e].flatMap((p, i) => (i ? [1, -1] : [-1, 1]).map((m) => [p[0] + nx * 4 * m, p[1] + ny * 4 * m]))); }
  }
  g.line(seg, { stroke: look.edge, thick: d + (d / g.px > 1.6 ? 1.7 : 0.9) * g.px, cap: "butt" }).line(seg, { stroke: shade(look.steel, dim), thick: d, cap: "butt" });
  if (d / g.px > 2.4) g.line(seg.map((l) => l.map(([x, y]) => [x - d * 0.2, y - d * 0.2])), { stroke: shade(look.steel, 0.6 + dim), thick: d * 0.26, cap: "butt" });
  for (const [side, color] of [[-1, mix(look.enamel, look.brass, s.sides)], [1, look.enamel]]) { const l = bars.filter((q) => q[2] === side).map((q) => q.slice(0, 2)); if (!l.length) continue; const c = shade(color, dim);
    g.line(l, { stroke: look.edge, thick: 8 + 2 * g.px, cap: "butt" }).line(l, { stroke: c, thick: 8, cap: "butt" }).line(l.map((q) => q.map(([x, y]) => [x - 1.4, y - 1.4])), { stroke: shade(c, 0.4), thick: 1.7, cap: "butt" }); }
  for (const q of ticks) g.poly(q, { fill: look.cream, stroke: look.enamel, width: 1.6, alpha: s.ghost });
  g.line(nuts, { stroke: look.edge, thick: 3.8 + 1.6 * g.px, cap: "butt" }).line(nuts, { stroke: shade(look.brass, dim), thick: 3.8, cap: "butt" });
}
/** The fork that rests on the axle, with a steel tray on top. */
function fork(w, look, hub) {
  const paint = look.cream, [x, y, z] = hub, L = near(w, [0, -58, 0]) + 4;
  for (const k of [1, -1]) { const l = k > 0 ? near(w, [0, 58, 0]) - 4 : L; turned(w, { at: [x, y + k * 58, z], axis: [0, 0, 1], profile: [[0, 0], [9, 0], [10, 90], [16, 260], [16, CROWN], [0, CROWN]], color: paint, gloss: 0.5, layer: l }); turned(w, { at: [x, y + k * 58, z], profile: [[0, -10], [17, -10], [17, 10], [0, 10]], color: look.steel, gloss: 0.4, layer: l + 0.1 }); turned(w, { at: [x, y + k * 68, z], profile: k > 0 ? [[10, 0], [10, 8], [0, 8]] : [[0, -8], [10, -8], [10, 0]], color: look.brass, gloss: 0.5, layer: l + 0.2 }); }
  turned(w, { at: [x, y, z + CROWN], axis: [0, 0, 1], profile: [[0, 0], [17, 0], [17, TRAY - CROWN - 8], [0, TRAY - CROWN - 8]], color: look.steel, gloss: 0.4, layer: L + 0.3 });
  bar(w, { from: [x, y - 66, z + CROWN], to: [x, y + 66, z + CROWN], r: 19, color: paint, layer: L + 0.4 });
  turned(w, { at: [x, y, z + TRAY - 8], axis: [0, 0, 1], profile: [[0, 0], [120, 0], [120, 8], [0, 8]], color: look.steel, gloss: 0.3, layer: L + 0.5 });
}
/** Iron plates, 20 kg each. The last one is still on its way down while the load grows. */
function plates(w, look, s, z) {
  const iron = mix(look.rubber, look.night, 0.42), L = near(w, [0, -58, 0]) + 5, n = Math.ceil(s.load / KG - 1e-6);
  for (let k = 0; k < n; k++) { const q = clamp(s.load / KG - k), at = [0, 0, z + k * PLATE.h + (1 - smooth(q)) * 200], r = PLATE.r, h = PLATE.h, a = clamp(q * 5);
    turned(w, { at, axis: [0, 0, 1], profile: [[0, 0], [r - 4, 0], [r, 4], [r, h - 4], [r - 4, h], [r - 16, h], [r - 20, h - 4], [66, h - 4], [62, h], [0, h]], color: iron, gloss: 0.35, layer: L + k * 0.02, alpha: a });
    if (k >= n - 2) w.decal([0, 0, at[2] + h], [1, 0, 0], [0, -1, 0], (g) => g.with({ alpha: a }, () => { for (const t of [0, 1]) g.with({ rot: t * Math.PI }, () => g.type("20 KG", [0, 140], 48, { weight: 700, font: SANS, fill: look.cream, anchor: "middle" })); g.circle([0, 0], 26, { fill: look.steel, stroke: look.edge, width: 1 }); }), { layer: L + k * 0.02 + 0.01 }); }
}
/** Right up close: the brass nut in the rim, the thread it runs on, and the round key that turns it. */
function nut(w, look, s, q, axleAt, x0, others) {
  const { g } = w, rim = q.rim, l = Math.hypot(...[0, 1, 2].map((i) => q.hub[i] - rim[i])), D = [0, 1, 2].map((i) => (q.hub[i] - rim[i]) / l), L = near(w, axleAt) + 0.4, on = (k) => [0, 1, 2].map((i) => rim[i] + D[i] * k), a = smooth(part(s.nut, 0.5, 1)) * (TAU + 1.25), face = a; // the key slides on first, open side ahead, and then it turns
  const b = 14.5, left = 6.2 - 0.075 * a, wire = (k) => w.p(on(k)), [p0, p1] = [wire(0), wire(1)], dx = p1[0] - p0[0], dy = p1[1] - p0[1], m = Math.hypot(dx, dy), nx = -dy / m, ny = dx / m;
  w.paint(rim, () => g.line(range(Math.floor(left / 0.45), (i) => { const c = wire(b + i * 0.45 + 0.2), t = 1.12; return [[c[0] - nx * t, c[1] - ny * t - 0.1], [c[0] + nx * t, c[1] + ny * t + 0.1]]; }), { stroke: look.edge, width: 1, alpha: 0.75 }), { layer: L + 0.01 });
  const brass = (v, o) => turned(v, { at: rim, axis: D, profile: [[0, -1], [3.3, -1], [3.3, 0.6], [2.2, 1.2], [2.2, 12.6], [1.5, b], [0, b]], color: look.brass, gloss: 0.6, layer: L + 0.02, ticks: [{ n: 4, turn: a + 0.4, bands: [3], alpha: 0.8, width: 1.1 }], ...o }); brass(w);
  for (const o of others) { const m = Math.hypot(...[0, 1, 2].map((i) => o.hub[i] - o.rim[i])), axis = [0, 1, 2].map((i) => (o.hub[i] - o.rim[i]) / m); brass(w, { at: o.rim, axis, layer: L, ticks: [{ n: 4, turn: 0.6, bands: [3], alpha: 0.8, width: 1.1 }] }); }
  if (s.key < 0.01) return; const away = ((wire(4)[0] - x0) / Math.cos((s.yaw * Math.PI) / 180) + 22) * (1 - smooth(part(s.key, 0.04, 0.5))), c = Math.cos(face), n = Math.sin(face), U0 = [1, 0, -D[0] / D[2]], ul = Math.hypot(...U0), U = U0.map((v) => v / ul), V = [D[1] * U[2] - D[2] * U[1], D[2] * U[0] - D[0] * U[2], D[0] * U[1] - D[1] * U[0]], u = U.map((v, i) => v * c + V[i] * n), v = U.map((e, i) => -e * n + V[i] * c), at = on(5.6).map((e, i) => e - (i === 0 ? away : 0));
  const e = 0.17, shape = [...range(60, (i) => { const t = e + ((TAU - 2 * e) * i) / 59, r = 14.5 + (i % 2 ? 0.35 : -0.35); return [Math.cos(t) * r, Math.sin(t) * r]; }), [-2.4, -2.4], [-2.4, 2.4]];
  slab(w, { at, u, v, shape, h: 6, color: look.enamel, gloss: 0.4, layer: L + 0.03, lines: false, paintOf: (i) => (i > 26 && i < 33 ? look.mark : i % 2 ? look.enamel : shade(look.enamel, -0.2)) });
  // the size of nut it fits, in millimeters, cut into its face
  w.decal(at, u, v, () => { const ring = (r) => range(50, (i) => { const t = 0.3 + ((TAU - 0.6) * i) / 49; return [Math.cos(t) * r, Math.sin(t) * r]; }); g.line(ring(12.4), { stroke: shade(look.enamel, -0.45), width: 1.2 }).line(ring(12), { stroke: shade(look.enamel, 0.4), width: 1 }); g.with({ rot: -1.565 }, () => g.type("3.3", [-7, 2.2], 4.9, { weight: 700, font: SANS, fill: look.cream, anchor: "middle" })); }, { layer: L + 0.04 });
  // the nut again: above the key it is in front, and inside the key it shows through the open side
  brass(w, { profile: [[0, -1], [3.3, -1], [3.3, 0.6], [2.2, 1.2], [2.2, 5.6], [0, 5.6]], layer: L + 0.05 });
  const P = (x, y, z) => w.p([0, 1, 2].map((i) => at[i] + u[i] * x + v[i] * y + D[i] * z)), open = u[0] * w.eye[0] + u[1] * w.eye[1] + u[2] * w.eye[2] > 0;
  if (away < 6) w.paint(rim, () => g.with({ clip: open ? [P(-2.4, -2.4, 0), P(-2.4, 2.4, 0), P(14.3, 2.4, 0), P(14.3, 2.4, 6), P(14.3, -2.4, 6), P(14.3, -2.4, 0)] : [P(-2.4, -2.4, 0), P(-2.4, 2.4, 0), P(14.3, 2.4, 0), P(14.3, -2.4, 0)] }, () => { const e = view(g, s); brass(e); e.done(); }), { layer: L + 0.06 });
}
/** The shadow of the plates, on the road behind. */
function stackShadow(w, look, s, z) { if (s.load < 1) return; const Q = w.light, h = (s.load / KG) * PLATE.h, fall = (x, y, k) => w.p([x - (Q[0] / Q[2]) * k, y - (Q[1] / Q[2]) * k, 0]), c = (k) => range(48, (i) => fall(PLATE.r * Math.cos((i / 48) * TAU), PLATE.r * Math.sin((i / 48) * TAU), k)); w.paint([0, 0, 0], () => w.g.with({ alpha: 0.28 * clamp(s.load / 20) }, () => { const way = (q) => (q.reduce((v, e, n) => { const f = q[(n + 1) % q.length]; return v + e[0] * f[1] - f[0] * e[1]; }, 0) > 0 ? q : [...q].reverse()), a = way(c(z)), b = way(c(z + h)); w.g.poly([a, b, ...a.map((p, i) => { const j = (i + 1) % 48, q = [p, a[j], b[j], b[i]], t = q.reduce((v, e, n) => { const f = q[(n + 1) % 4]; return v + e[0] * f[1] - f[0] * e[1]; }, 0); return t > 0 ? q : q.reverse(); })], { fill: look.shadow }); }), { layer: -1e5 - 1 }); }

const at = (shape) => (W, px = 0.5, py = 0.5) => [-px * W, (-py * W) / shape, W, W / shape], see = at(1.6), hold = at(0.74), FREE = { room: [0, 0, 1, 1], tallRoom: [0, 0.05, 1, 0.8] };
const BARE = { load: 0, wires: 0, tight: 0 }, T = TAU;
export default {
  ask: "How can wires as thin as matchsticks hold up a bike and its rider?",
  opening: { yaw: -26, pitch: 11, fx: 0, fz: 470, turn: 2.05, load: 120, wires: 1, tight: 1, bow: 0, drop: 0, ghost: 0, sides: 0, nut: 0, key: 0, lift: 0 },
  frame: see(1560, 0.66, 0.52), tall: hold(900, 0.5, 0.52),
  title: { ...FREE, at: "bl", frame: see(1560, 0.745, 0.575), tall: hold(730, 0.47, 0.55) },
  beats: [
    { ...FREE, at: "l", say: "Take out every wire but one, and rest a bare fork on it. The wire bends. A thin wire cannot push back.", set: { ...BARE, yaw: -14, pitch: 6, turn: Math.PI, bow: 62, drop: 34, fx: 20, fz: 190 }, frame: see(960, 0.74, 0.56), tall: hold(430, 0.5, 0.5) },
    { ...FREE, at: "r", say: "Roll that wire around to the top, and the fork hangs from it. The wire stays perfectly straight. Pulling is what a wire is good at.", set: { ...BARE, yaw: -56, pitch: 8, turn: T, fx: 0, fz: 520 }, frame: see(860, 0.34, 0.54), tall: hold(640, 0.5, 0.5) },
    { ...FREE, at: "bl", say: "Where the wire meets the rim, a small brass nut grips its thread. A key turns the nut and pulls the wire tight, like a guitar string.", set: { ...BARE, yaw: -18, pitch: 17, turn: T, nut: 1, key: 1, lift: 1, fx: 2, fz: 624 }, frame: see(100, 0.6, 0.52), tall: hold(54, 0.5, 0.5) },
    { ...FREE, at: "r", say: "A wheel has 32 of these wires, called spokes, all tight before anyone gets on. The blue shows how hard each one pulls. They pull evenly from every side, so the hub stays in the middle.", set: { yaw: -10, pitch: 5, load: 0, lift: 1, turn: T + 0.9, fz: 340 }, frame: see(1160, 0.33, 0.52), tall: hold(740, 0.5, 0.5) },
    { ...FREE, at: "l", say: "Look from the front. Half the spokes run to one end of the hub and half to the other, like the ropes on both sides of a tent. They keep the rim from leaning over.", set: { yaw: -66, pitch: 12, load: 0, lift: 1, turn: T + 1.2, sides: 1, fz: 340 }, frame: see(500, 0.68, 0.5), tall: hold(330, 0.5, 0.5) },
    { ...FREE, at: "r", say: "Stack 120 kilos on the fork, and only the lowest spokes change much.", set: { yaw: -20, pitch: 9, turn: T + 2.1, fz: 470 }, frame: see(1700, 0.32, 0.56), tall: hold(700, 0.5, 0.54) },
    { ...FREE, at: "l", size: "l", say: "They do not push. They pull less.", set: { yaw: -14, pitch: 6, turn: T + 2.1, ghost: 1, fz: 132 }, frame: see(500, 0.84, 0.5), tall: hold(330, 0.5, 0.5) },
    { ...FREE, at: "l", say: "The spokes above pull the hub up about as hard as before. The ones below pull it down less, by the white part. The pull that is left over, upward, holds the weight.", set: { yaw: -10, pitch: 5, turn: T + 2.1, ghost: 1, fz: 175 }, frame: see(800, 0.82, 0.54), tall: hold(520, 0.5, 0.56) },
    { ...FREE, at: "r", say: "As the wheel rolls, every spoke takes its turn at the bottom, loosens a little and tightens again. It never has to push. It only has to pull, and for that a thin wire is strong enough.", set: { yaw: -30, pitch: 14, turn: T * 2 + 1.7, fz: 345 }, frame: see(1080, 0.33, 0.5), tall: hold(630, 0.5, 0.65) },
  ],
  play: { ...FREE, at: "l", say: "Pile on weight until a spoke under the hub goes slack. Then roll the wheel by its red mark, and try to find a spoke that stays slack.", set: { yaw: -14, pitch: 9, load: 160, turn: T * 2 + 1.7, fz: 560 }, frame: see(1880, 0.68, 0.575), tall: hold(900, 0.5, 0.55) },
  handles: [
    { key: "load", min: 0, max: 320, step: 20, glide: true, label: "Weight on the fork, in kilos", value: (s) => { const p = Math.round(pullOf(s.load, 0) / 10); return `${Math.round(s.load)} kilos on the fork. ${p > 0 ? `A spoke straight under the hub still has ${p} percent of its pull` : "A spoke straight under the hub hangs slack"}`; }, from: 10, at: (s, env, g) => grip(s).p([0, 0, topOf(s)]) },
    { key: "turn", min: -40, max: 60, label: "Turn of the wheel", value: (s) => `The wheel has rolled ${Math.round(Math.abs(s.turn) * 34)} centimeters ${s.turn < 0 ? "back" : "forward"}`, from: 10, at: (s) => grip(s).p(spot(axle(s), R - 6, s.turn)), drag: (p, s) => { const h = grip(s).p(axle(s)), a = Math.atan2((p[0] - h[0]) / Math.cos((s.yaw * Math.PI) / 180), -(p[1] - h[1]) / Math.cos((s.pitch * Math.PI) / 180)); return s.turn + mod(a - s.turn + Math.PI, TAU) - Math.PI; } },
  ],
  draw(g, s, env) {
    const { look } = env, w = view(g, s), at = axle(s), hub = [0, 0, at[2] - s.drop], L = near(w, at), all = spokesOf({ at, kind: "bike", turn: s.turn }).map((q, n) => ({ ...q, n })), first = w.eye[1] > 0 ? -1 : 1;
    { wheelShadow(w, look, { at, kind: "bike", strength: 0.32 }); stackShadow(w, look, s, at[2] + TRAY); }
    ring(w, look, at, hub, s.turn); crown(w, look, at, s.turn);
    for (const [k, side] of [[0.1, first], [0.3, -first]]) w.paint(at, () => wires(w, look, s, at, hub, all.filter((q) => q.side === side), side === first), { layer: L + k });
    const up = 1100 * smooth(s.lift); if (up < 1099) fork(w, look, [0, 0, hub[2] + up]); plates(w, look, s, hub[2] + TRAY + up);
    if (g.px < 0.62 && s.nut > 0.001) nut(w, look, s, all[0], at, env.view[0], all.filter((q) => q.n && q.rim[2] > at[2] + 200));
    w.done();
  },
  notes: {
    answer: "Every spoke is wound tight, so it pulls the rim toward the hub before anyone sits on the bike. A rider's weight makes the few spokes under the hub pull less, while the ones above pull about as hard as ever. What is left over holds the rider up. No spoke ever has to push, so none of them bends.",
    meet: [
      ["Bicycle repair", "A mechanic straightens a wobbly rim by turning the nuts a quarter turn at a time. Tighten a wire on the left and the rim moves left. This is called truing."],
      ["By ear", "Pluck two spokes on the same side of a good wheel and they give nearly the same note. A dull one is loose."],
      ["The first airplanes", "In 1808 George Cayley worked out a wheel with tight cords for spokes. He wanted the lightest wheels he could get for a flying machine."],
      ["Big wheels", "The London Eye is built the same way. Its rim is held by steel cables that all pull toward the hub."],
    ],
    number: ["32", "The usual number of spokes in a bicycle wheel. Together they pull on the hub from all sides with around three metric tons."],
    wrong: ["The hub stands on the bottom spokes, like legs, or hangs from the top one.", "In a tight wheel all the spokes pull all the time. The weight only makes the bottom ones pull less."],
    about: { name: "Bicycle wheel", wiki: "https://en.wikipedia.org/wiki/Bicycle_wheel" }, see: ["architecture/suspension-bridge", "architecture/tension-roof", "motion/moment-of-inertia", "wheels/contact-patch"],
  },
};
const grip = (s) => view({ look: { ink: "#000", edge: "#000" } }, s);
