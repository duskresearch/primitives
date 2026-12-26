// Physics and drawing for energy.mjs: a bowling ball on a rope, let go from the chin of a wooden figure.
import { TAU, clamp, hash, lerp, range, smooth, smoother } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { FRONT, G, ball, cast, figure } from "./parts.mjs";

export const ROPE = 300, LOW = 40, HIGH = 150, BALL = 10.8; // cm: rope to the ball's center, the center's height at the bottom of the swing and at the chin, the ball's radius
export const TOP = LOW + ROPE, START = -Math.acos((TOP - HIGH) / ROPE), FACE = ROPE * Math.sin(START) - BALL - 0.5; // the hook's height, the angle at the chin, where the chin is

/** The swing, 240 times a second: angle, speed, and which end of the rope it turns about. push: cm/s at the start. nail: this far under the hook the rope catches on a nail. lost: the share of its speed that air takes each second. */
function swing(from, push, nail, lost) {
  const dt = 1 / 2400, list = []; let a = from, w = push / ROPE, l = ROPE, s = 0;
  const grow = (seconds) => { for (; s <= seconds * 2400; s++) {
    if (s % 10 === 0) list.push([l * Math.sin(a), TOP - (l < ROPE ? nail : 0) - l * Math.cos(a), w * l, a, l]);
    w -= (G / l) * Math.sin(a) * (dt / 2); const b = a + w * dt; if (nail && ((a < 0 && b >= 0 && l === ROPE) || (a > 0 && b <= 0 && l < ROPE))) { const v = w * l; l = l === ROPE ? ROPE - nail : ROPE; w = v / l; }
    a = b; w -= (G / l) * Math.sin(a) * (dt / 2); w *= 1 - lost * dt;
  } };
  // When it first stops, on the far side
  grow(1.4); let i = 200; while (list[i][2] > 0) { i++; if (i > list.length - 3) grow(i / 240 + 0.3); } const top = (i - 1 + list[i - 1][2] / (list[i - 1][2] - list[i][2])) / 240;
  return { list, grow, top };
}
const kept = new Map();
export function swung({ from = START, push = 0, nail = 0, lost = 0 } = {}) { const key = [from.toFixed(3), push, nail, lost].join(" "); if (!kept.has(key)) { if (kept.size > 8) kept.delete(kept.keys().next().value); kept.set(key, swing(from, push, nail, lost)); } return kept.get(key); }
/** The ball t seconds after it is let go: x, height h, speed v, the rope's angle a and free length l. fast: v as the height it could still climb. */
export function ballAt(run, t) { t = clamp(t, 0, 240); run.grow(t + 0.05); const f = t * 240, i = Math.floor(f), p = run.list[i], q = run.list[i + 1], [x, h, v, a, l] = p.map((n, k) => (k === 4 ? n : lerp(n, q[k], f - i))); return { x, h, v, a, l, fast: (v * v) / (2 * G) }; }
/** Seconds from the chin to the far side. */
export const HALF = 1.826;
/** The story counts HALF for every climb. A nail makes the climb shorter: this gives the real seconds. */
export const when = (run, t) => { const q = HALF / 2, k = (run.top - q) / q; return t <= q ? t : t <= 3 * q ? q + (t - q) * k : q + 2 * q * k + (t - 3 * q); };

/** One rod: brass as high as the ball was, and out of it a red one as long as its speed could still lift it. up, red: 0 to 1, how far each has come up. */
export function rod(g, look, { x, h, fast }, { up = 1, red = 1, wide = 4.6, alpha: al = 1 } = {}) {
  if (up <= 0.001) return; const w = wide / 2, y0 = -h * up, y1 = y0 - fast * red, pipe = (c, r) => g.linear([x - r, 0], [x + r, 0], [[0, shade(c, -0.42)], [0.28, shade(c, 0.5)], [0.42, shade(c, 0.12)], [1, shade(c, -0.5)]]);
  g.with({ alpha: al }, () => {
    if (fast * red > 0.4) { const r = w * 0.74; g.poly([[x - r, y0 + 1], [x - r, y1], [x + r, y1], [x + r, y0 + 1]], { fill: pipe(look.marble, r), stroke: look.edge, width: 1 }).ellipse([x, y1], r, r * 0.34, { fill: shade(look.marble, 0.45), stroke: look.edge, width: 1 }); }
    g.poly([[x - w, 1], [x - w, y0], [x + w, y0], [x + w, 1]], { fill: pipe(look.brass, w), stroke: look.edge, width: 1 }); g.ellipse([x, y0], w, w * 0.34, { fill: red > 0.02 && fast * red > 0.4 ? shade(look.brass, -0.55) : shade(look.brass, 0.55), stroke: look.edge, width: 1 });
    if (fast * red > 0.4) { const r = w * 0.74; g.poly([[x - r, y0 + 0.1], [x - r, y0 - Math.min(2, fast * red)], [x + r, y0 - Math.min(2, fast * red)], [x + r, y0 + 0.1]], { fill: pipe(look.marble, r) }); }
  });
}
/** Where the ball is, and its rope from the ring up to the hook, bent around a nail if there is one in the way. */
const hung = (g, { x, h, a, l }, nail) => { const c = [x, -h], u = [-Math.sin(a), -Math.cos(a)], ring = [c[0] + u[0] * (BALL + 2.6), c[1] + u[1] * (BALL + 2.6)]; return { c, path: [ring, ...(l < ROPE ? [[0, -(TOP - nail)]] : []), [0, -TOP]], thick: Math.max(1.3, 2.2 * g.px) }; };
/** Their shadow on the wall, behind everything else. */
export function shadowed(g, look, b, { nail = 0, strength = 1 } = {}) {
  const { c, path, thick } = hung(g, b, nail);
  g.line(path.map((q) => [q[0] + 9, q[1] + 12]), { stroke: look.shadow, thick, alpha: 0.14 * strength, cap: "butt" }); cast(g, look, [range(60, (i) => [c[0] + BALL * Math.cos((i / 60) * TAU), c[1] + BALL * Math.sin((i / 60) * TAU)])], { off: [9, 12], strength: 0.16 * strength });
}
/** The bowling ball and its rope. */
export function bowling(g, look, b, { nail = 0 } = {}) {
  const { a } = b, { c, path, thick } = hung(g, b, nail);
  g.line(path, { stroke: look.edge, thick: thick + 2 * g.px, cap: "round" }).line(path, { stroke: mix(look.cream, look.wood, 0.3), thick, cap: "round" });
  if (thick / g.px > 4) for (const [p, q] of [[path[0], path[1]]]) { const n = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(...n), d = [n[0] / L, n[1] / L], m = [-d[1], d[0]], k = Math.min(160, Math.floor(L / 1.5)); g.line(range(k, (i) => [[p[0] + d[0] * i * 1.5 - m[0] * thick * 0.45, p[1] + d[1] * i * 1.5 - m[1] * thick * 0.45], [p[0] + d[0] * (i * 1.5 + 1.3) + m[0] * thick * 0.45, p[1] + d[1] * (i * 1.5 + 1.3) + m[1] * thick * 0.45]]), { stroke: shade(look.wood, -0.35), width: 1, alpha: 0.7, cap: "butt" }); }
  ball(g, look, { at: c, r: BALL, color: look.marble });
  g.with({ at: c, rot: -a }, () => {
    for (const [dx, dy] of [[2.6, 1.2], [5.6, 0.2], [4.6, 4.6]]) g.ellipse([dx - 7.6, dy + 1.2], 1.25, 1.45, { fill: shade(look.marble, -0.78) }).arc?.([dx - 7.6, dy + 1.2], 1.45, 20, 160, { stroke: shade(look.marble, 0.4), width: 1 });
    const t = -BALL; g.circle([0, t - 2.6], 1.7, { stroke: look.edge, thick: 0.9 + 2.2 * g.px }).circle([0, t - 2.6], 1.7, { stroke: look.brass, thick: 0.9 });
    g.poly([[-2, t + 0.6], [-2, t - 1.3], [2, t - 1.3], [2, t + 0.6]], { fill: g.linear([-2, 0], [2, 0], [[0, shade(look.brass, -0.4)], [0.3, shade(look.brass, 0.6)], [0.6, look.brass], [1, shade(look.brass, -0.55)]]), stroke: look.edge, width: 1.1 });
  });
}
/** The wooden figure at the end of the swing. hold: 1 keeps both hands on the ball, 0 lets them hang. duck: 1 is out of the way. */
export function stander(g, look, { hold = 0, duck = 0, push = 0 } = {}) {
  const w = space(g, { ...FRONT, at: [0, 0] }), d = smoother(clamp(duck)), k = smooth(clamp(hold)), p = smooth(clamp(push));
  const arm = { swing: lerp(lerp(6, 38, k), lerp(74, 20, d), Math.max(p, d)), out: lerp(8, 10, k), bend: lerp(lerp(10, 133, k), lerp(16, 100, d), Math.max(p, d)), out2: lerp(5, -8, k) };
  const out = figure(w, look, { at: [FACE - 9.4, 0, 0], tall: 170, face: 0, lean: lerp(0, 34, d), nod: lerp(0, 26, d), armL: arm, armR: arm, legL: { swing: lerp(0, 98, d), bend: lerp(0, 138, d) }, legR: { swing: lerp(0, 86, d), bend: lerp(0, 133, d) } });
  w.done(); return out;
}
/** A string pulled tight at chin height, from x0 to x1. */
export function line(g, look, x0, x1) { if (x1 - x0 < 1) return; const y = -HIGH; g.line([[x0, y], [x1, y]], { stroke: look.edge, thick: 0.5 + 1.6 * g.px }).line([[x0, y], [x1, y]], { stroke: look.cream, thick: 0.5 }).circle([x1, y], 1.9, { fill: look.brass, stroke: look.edge, width: 1.1 }); }
export const pale = (look) => alpha(look.cream, 0.4);
/** The beam the rope hangs from, with its brass eye. */
export function ceiling(g, look) {
  const [x0, y0, x1] = g.env.view, y = -(TOP + 5), h = 26; if (y0 > y) return; const c = look.wood;
  cast(g, look, [[[x0 - 9, y - h], [x1 + 9, y - h], [x1 + 9, y], [x0 - 9, y]]], { off: [0, 9], strength: 0.18 });
  g.rect(x0 - 4, y - h, x1 - x0 + 8, h, { fill: g.linear([0, y - h], [0, y], [[0, shade(c, 0.12)], [0.6, c], [1, shade(c, -0.26)]]), stroke: look.edge, width: 1.3 });
  g.line(range(40, (i) => { const x = -420 + i * 23 + hash(i, 4) * 14, q = y - h + 3 + hash(i, 5) * (h - 6), l = 14 + hash(i, 6) * 40; return [[x, q], [x + l, q + 0.3]]; }), { stroke: shade(c, -0.36), width: 0.8, alpha: 0.6 });
  g.poly([[-7, y], [7, y], [5, y + 2.4], [-5, y + 2.4]], { fill: g.linear([-7, 0], [7, 0], [[0, shade(look.brass, 0.3)], [0.4, look.brass], [1, shade(look.brass, -0.45)]]), stroke: look.edge, width: 1.1 });
  g.circle([0, -TOP + 0.6], 3, { stroke: look.edge, thick: 1.5 + 2.2 * g.px }).circle([0, -TOP + 0.6], 3, { stroke: look.brass, thick: 1.5 });
}
/** A nail in the wall, `peg` under the hook. k: 0 to 1, how far it has come from off the page on the left. */
export function nailed(g, look, k, peg) {
  if (k <= 0.01 || peg < -18) return; const e = smooth(clamp(k / 0.46)), x = (1 - e) * (g.env.view[0] - 30), y = -(TOP - peg) - 26 * Math.sin(Math.PI * e), n = lerp(18, 5.5, smooth(clamp((k - 0.3) / 0.18))), tip = [x - n * 0.42, y + n * 0.7];
  g.line([[x + 1, y + 2], [x + 9, y + 13]], { stroke: look.shadow, thick: 2.6, alpha: 0.2 * e, cap: "round" });
  g.line([[x, y], tip], { stroke: look.edge, thick: 2.4 + 2 * g.px, cap: "butt" }).line([[x, y], tip], { stroke: look.steel, thick: 2.4, cap: "butt" });
  g.ellipse(tip, 3.9, 3.5, { fill: g.linear([tip[0] - 4, tip[1] - 4], [tip[0] + 4, tip[1] + 4], [[0, shade(look.steel, 0.5)], [1, shade(look.steel, -0.2)]]), stroke: look.edge, width: 1.3 });
}
