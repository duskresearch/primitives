// A smithy: four places to cool a blade, and the iron inside it.
import { TAU, add, clamp, cubic, hash, lerp, mod, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ball, hot, wrinkle } from "./parts.mjs";

export const FLOOR = 330, SPOT = { ash: -960, air: -640, oil: -320, water: 0, stone: 330 };
// ---- A blade, point down, its edge to the right. Its middle is at `at`. heat: its temperature, or a function of the height on it. bend: how far its edge has given way
const EDGE = [[31, -170], [33, -60], [33, 60], [27, 124], [4, 188]];
const edge = (bend) => range(61, (i) => { const y = -170 + (358 * i) / 60, k = clamp((y - 60) / 128), x = 33 - 29 * k ** 1.9 - 2 * clamp((-120 - y) / 50), d = Math.exp(-(((y + 6) / 44) ** 2)); return [x - bend * (25 * d + 3.5 * d * Math.sin(y / 6)), y]; });
export function blade(g, look, at, { heat = 20, bend = 0, rot = 0 } = {}) {
  const T = typeof heat === "function" ? heat : () => heat, e = edge(bend), spine = cubic([4, 188], [-22, 150], [-31, 90], [-31, -170], 20), shape = [...e, ...spine], base = mix(look.steel, look.carbon, 0.22), at0 = (k) => (y) => { const h = hot(look, base, T(y) + clamp((T(y) - 480) / 140) * (55 * Math.sin((y + 200) / 90) + 60 * k)); return shade(h.color, k * (1 - 0.35 * h.glow)); }, ramp = (k) => g.linear([0, -260], [0, 190], range(19, (i) => [i / 18, at0(k)(-260 + i * 25)])), glow = range(5, (i) => [-120 + i * 70, hot(look, base, T(-120 + i * 70)).glow]);
  g.with({ at, rot }, () => {
    for (const [y, k] of glow) if (k > 0.02) g.glow([0, y], 120 + 60 * k, look.fire, 0.42 * k);
    g.poly([[-15, -262], [15, -262], [17, -168], [-17, -168]], { fill: ramp(-0.1), stroke: look.edge, width: 1.7 });
    g.poly(shape, { fill: ramp(0), stroke: look.edge, width: 1.9, join: "round" });
    const bevel = e.map(([x, y], i) => [Math.min(x - 17 + 10 * clamp((y - 90) / 90), 14), y - 3]).filter((p) => p[1] < 168); g.poly([...e, ...bevel.slice().reverse()], { fill: ramp(0.42) }).line(bevel, { stroke: at0(-0.45)(0), width: 1.3, alpha: 0.75 }).line(spine.map((p) => add(p, [3.4, 0])), { stroke: at0(-0.4)(0), width: 1.6, alpha: 0.6 }).line([[-12, -160], [-12, 60]], { stroke: at0(0.5)(-60), thick: 3, alpha: 0.5, cap: "round" });
    if (bend > 0.02) { const roll = e.filter((p) => Math.abs(p[1] + 6) < 66).map((p) => ({ p, h: bend * 17 * Math.exp(-(((p[1] + 6) / 40) ** 2)) * (1 + 0.3 * Math.sin(p[1] / 5)) })), out = roll.map(({ p, h }) => add(p, [h * 0.3, 0])), inn = roll.map(({ p, h }) => add(p, [-h, 1])); g.poly([...out, ...inn.slice().reverse()], { fill: shade(look.steel, 0.42), stroke: look.edge, width: 1.5, join: "round" }).line(roll.map(({ p, h }) => add(p, [-h * 0.4, 0])), { stroke: look.cream, width: 1.6, alpha: 0.8 }); }
    g.poly(shape, { stroke: look.edge, width: 1.9, join: "round" });
  });
}
/** Tongs that hold it, coming from above. */
export function tongs(g, look, at) {
  g.with({ at }, () => { for (const k of [-1, 1]) { const p = [...cubic([k * 13, -186], [k * 25, -230], [k * 19, -262], [-k * 5, -300], 14), ...cubic([-k * 5, -300], [-k * 34, -370], [-k * 38, -560], [-k * 30, -1300], 18)]; g.line(p, { stroke: look.edge, thick: 17, cap: "round", join: "round" }).line(p, { stroke: mix(look.carbon, look.steel, 0.3), thick: 13, cap: "round", join: "round" }).line(p.map((q) => add(q, [-2.6, 0])), { stroke: mix(look.carbon, look.steel, 0.75), thick: 2.6, cap: "round" }); } g.circle([0, -291], 10, { fill: look.steel, stroke: look.edge, width: 1.5 }).circle([-2, -293], 3.4, { fill: shade(look.steel, 0.6) }); });
}
/** The back half of a round vessel, then its front half: what is dipped goes between the two. */
const VESSEL = { water: { r: 158, top: 118, low: 132 }, oil: { r: 104, top: 150, low: 88 } };
export function back(g, look, kind, light) { const { r, top } = VESSEL[kind], x = SPOT[kind], c = kind === "water" ? look.water : mix(look.carbon, look.resin, 0.45); g.ellipse([x, top], r, r * 0.2, { fill: shade(kind === "water" ? look.wood : look.carbon, -0.5), stroke: look.edge, width: 1.8 }).ellipse([x, top + 15], r - 13, (r - 13) * 0.19, { fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(c, -0.35)], [0.5, mix(c, look.fire, 0.45 * light)], [1, shade(c, -0.2)]]), stroke: shade(c, -0.6), width: 1.2 }); if (light > 0.01) g.glow([x, top + 14], 90, look.fire, 0.55 * light); }
export function front(g, look, kind, stir = 0, t = 0) {
  const { r, top, low } = VESSEL[kind], x = SPOT[kind], c = kind === "water" ? look.wood : mix(look.carbon, look.steel, 0.25), half = (y, R, q) => range(41, (i) => { const a = Math.PI * (1 - i / 40); return [x + R * Math.cos(a), y + q * R * Math.sin(a)]; }), liquid = kind === "water" ? look.water : mix(look.carbon, look.resin, 0.45), surf = half(top + 15, r - 13, 0.19);
  g.ellipse([x + 14, FLOOR + 4], r * 1.05, 17, { fill: look.edge, alpha: 0.45 });
  g.poly([...surf, ...half(top, r, 0.2).reverse()], { fill: mix(liquid, look.night, 0.1), alpha: 0.0001 });
  const body = [...half(top, r, 0.2), [x + low, FLOOR - 4], ...half(FLOOR - 4, low, 0.17).reverse(), [x - low, FLOOR - 4]]; g.poly(body, { fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(c, 0.12)], [0.25, shade(c, 0.32)], [0.55, c], [0.85, shade(c, -0.42)], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1.9 });
  g.with({ clip: body }, () => { if (kind === "water") for (const i of range(10)) { const u = -0.94 + i * 0.209; g.line([[x + r * u, top + r * 0.2 * Math.sqrt(Math.max(0, 1 - u * u))], [x + low * u, FLOOR + 20]], { stroke: shade(c, -0.55), width: 1.4 }); } });
  if (kind === "water") for (const k of [0.16, 0.78]) { const y = lerp(top, FLOOR, k), R = lerp(r, low, k) + 1.5, a = half(y, R, 0.19), b = half(y + 17, R - 1.5, 0.19); g.poly([...a, ...b.slice().reverse()], { fill: g.linear([x - R, 0], [x + R, 0], [[0, look.carbon], [0.25, shade(look.steel, 0.25)], [0.6, shade(look.steel, -0.35)], [1, look.carbon]]), stroke: look.edge, width: 1.4 }); }
  else g.line(half(top + 20, r - 2, 0.2), { stroke: shade(c, 0.4), width: 2, alpha: 0.6 });
  g.line(half(top, r, 0.2), { stroke: shade(c, 0.5), width: 2.4, alpha: 0.8 });
  if (stir > 0.01) for (const i of range(14)) { const f = mod(t * 0.7 + hash(i, 3), 1), a = hash(i, 4) * Math.PI, p = [x + (r - 30) * Math.cos(a) * 0.7, top + 12 + 14 * Math.sin(a)]; g.circle([p[0] + 14 * spread(i, 5) * f, p[1] - 6 * Math.sin(f * Math.PI)], 5 + 5 * hash(i, 6), { fill: mix(look.glass, liquid, 0.3), stroke: look.edge, width: 1, alpha: stir * Math.sin(f * Math.PI) }); }
}
export function steamy(g, look, x, y, k, t) { if (k > 0.01) for (const i of range(26)) { const f = mod(t * (0.22 + 0.1 * hash(i, 7)) + hash(i, 8), 1), p = [x + 110 * spread(i, 9) * (0.6 + 0.9 * f) + 22 * Math.sin(f * 6 + i), y - 430 * f ** 0.85], r = 20 + 62 * f; g.circle(p, r, { fill: g.radial([p[0] - r * 0.2, p[1] - r * 0.25], r * 1.05, [[0, alpha(mix(look.glass, look.cream, hash(i, 10)), 0.5)], [0.55, alpha(look.glass, 0.26)], [1, alpha(look.glass, 0)]]), alpha: k * Math.sin(Math.PI * f) ** 0.7 }); } }
export function ashes(g, look) { const x = SPOT.ash, top = range(41, (i) => { const u = i / 40; return [x - 150 + 300 * u, FLOOR - 128 * Math.sin(Math.PI * u) ** 0.8 - 7 * spread(i, 12)]; }); g.ellipse([x + 12, FLOOR + 4], 172, 15, { fill: look.edge, alpha: 0.45 }).poly([...top, [x + 150, FLOOR + 3], [x - 150, FLOOR + 3]], { fill: g.linear([x, FLOOR - 120], [x + 60, FLOOR], [[0, mix(look.concrete, look.cream, 0.35)], [1, shade(look.concrete, -0.35)]]), stroke: look.edge, width: 1.8 }); for (const i of range(60)) { const u = hash(i, 13), p = [x - 135 + 270 * u, FLOOR - 4 - 105 * Math.sin(Math.PI * clamp(u)) * hash(i, 14)]; g.circle(p, 2 + 4.5 * hash(i, 15), { fill: hash(i, 16) > 0.8 ? look.carbon : hash(i, 16) > 0.4 ? shade(look.concrete, -0.25) : mix(look.concrete, look.cream, 0.6), alpha: 0.8 }); } }
export function stone(g, look, dx = 0) { const x = SPOT.stone + dx; g.ellipse([x + 46, FLOOR + 4], 100, 13, { fill: look.edge, alpha: 0.45 }).poly([[x + 70, 26], [x + 96, 14], [x + 96, FLOOR - 12], [x + 70, FLOOR]], { fill: shade(look.concrete, -0.42), stroke: look.edge, width: 1.7 }).poly([[x, 26], [x + 26, 14], [x + 96, 14], [x + 70, 26]], { fill: shade(look.concrete, 0.35), stroke: look.edge, width: 1.6 }).rect(x, 26, 70, FLOOR - 26, { fill: g.linear([x, 0], [x + 70, 0], [[0, shade(look.concrete, 0.22)], [1, shade(look.concrete, -0.1)]]), stroke: look.edge, width: 1.8 }); for (const i of range(70)) g.circle([x + 5 + 60 * hash(i, 17), 34 + (FLOOR - 44) * hash(i, 18)], 1 + 1.8 * hash(i, 19), { fill: hash(i, 20) > 0.5 ? shade(look.concrete, -0.4) : shade(look.concrete, 0.5), alpha: 0.7 }); }

// ---- Iron. Hot, its atoms stand in squares, and the gap in each square is 0.41 of an atom wide. Cold, they close up, and the gaps are 0.15. The true gaps in hot and cold iron measure the same
export const A = 15, B = 30, HI = A * Math.sqrt(3), NX = 27, NY = 14, X0 = -NX * A, CR = 7.2;
const FE = range(NX * NY, (n) => ({ i: n % NX, j: Math.floor(n / NX) })), HOLES = [[3, 6], [6, 2], [9, 9], [12, 5], [15, 11], [18, 6], [21, 3], [24, 8], [1, 10], [5, 11], [8, 5], [11, 1], [14, 8], [17, 1], [20, 9], [23, 12], [2, 2], [13, 12], [25, 4], [22, 6], [10, 7], [16, 4], [7, 8], [19, 12], [4, 4], [0, 7]];
const BANDS = [4, 9], GAP = 15; // slow cooling: carbon gathers between rows 3 and 4, and between rows 8 and 9
const spot = (i, j, k) => [X0 + A + (i + 0.5 * (j % 2) * k) * B - 0.25 * B * k, (j - (NY - 1) / 2) * B * lerp(1, Math.sqrt(3) / 2, k)];
/** shut: how far the pattern has closed, 0 to 1, or a function of x. out: how far the carbon has wandered into the bands. x: where a wrinkle stands, passed: how many have gone. */
export function iron({ shut = 0, out = 0, x = null, passed = 0 }) {
  const S = typeof shut === "function" ? shut : () => shut, open = (y) => out * GAP * ((y > (BANDS[0] - NY / 2) * HI ? 0.5 : -0.5) + (y > (BANDS[1] - NY / 2) * HI ? 0.5 : -0.5));
  const slide = (p) => { let q = p[1] < 0 ? [p[0] + passed * B, p[1]] : p; if (x !== null) { const w = wrinkle(p, { at: [x, 0], b: B }); q = [q[0] + w[0] - p[0], q[1] + w[1] - p[1]]; } return q; };
  const fe = FE.map(({ i, j }) => { const k = S(X0 + A + i * B), p = spot(i, j, k); return slide([p[0], p[1] + open(p[1])]); }), at = (i, j) => fe[j * NX + i];
  const c = HOLES.map(([i, j], n) => { const four = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)], home = [0, 1].map((q) => four.reduce((a, p) => a + p[q], 0) / 4); if (out <= 0) return home; const b = n % 2, m = Math.floor(n / 2), k = smooth(clamp(out * 1.5 - 0.5 * hash(n, 21))), goal = [X0 + 44 + m * 60.5, (BANDS[b] - NY / 2) * HI]; return [lerp(home[0], goal[0], k) + 16 * Math.sin(k * 9 + n) * Math.sin(Math.PI * k), lerp(home[1], goal[1], k)]; });
  // a carbon atom that no longer fits props its neighbors apart
  const push = fe.map((p) => { let u = [0, 0]; for (const q of c) { const dx = p[0] - q[0], dy = p[1] - q[1], d = Math.hypot(dx, dy); if (d < 74 && d > 0.1) { const need = A + CR, m = d < need ? need - d + 1.6 * Math.exp(-(d - A) / 16) : 4.4 * Math.exp(-(d - need) / 17) * (1 - out * 0.7); const f = (m * S(p[0]) * (1 - 0.86 * out)) / d; u = [u[0] + dx * f, u[1] + dy * f]; } } return add(p, u); });
  return { fe: push, c };
}
export const NEAR = HOLES.map(([i, j]) => spot(i, j, 1)).filter((p) => Math.abs(p[1]) < 1.1 * HI).map((p) => p[0] + A).sort((a, b) => a - b); // carbon beside the row that would slide
export function drawIron(g, look, { fe, c }, view, { heat = 20, x = null, back: ground } = {}) {
  const see = (p) => p[0] > view[0] - 40 && p[0] < view[2] + 40 && p[1] > view[1] - 40 && p[1] < view[3] + 40, T = typeof heat === "function" ? heat : () => heat;
  for (const j of range(NY)) g.line(fe.slice(j * NX, (j + 1) * NX), { stroke: mix(shade(look.steel, -0.68), look.fire, 0.12 * hot(look, look.steel, T(0)).glow), thick: 47, join: "round" });
  for (const p of fe) if (see(p)) g.circle(p, A * 1.2, { fill: mix(shade(look.steel, -0.68), look.fire, 0.22 * hot(look, look.steel, T(p[0])).glow) });
  for (const p of fe) if (see(p)) { const near = x === null ? 0 : Math.exp(-(((p[0] - x) / (2 * B)) ** 2)) * Math.exp(-((p[1] / (1.6 * HI)) ** 2)); ball(g, look, p, A, near > 0.02 ? mix(look.steel, look.chain, 0.85 * near) : hot(look, look.steel, T(p[0])).color, { lit: 0.35 * near }); }
  for (const p of c) if (see(p)) { g.circle(p, CR * 1.2, { fill: look.edge }); ball(g, look, p, CR, look.carbon, { lit: 0.12 }); }
}
