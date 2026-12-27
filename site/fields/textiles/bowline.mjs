import { TAU, clamp, hash, lerp, mod, part, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R, bend, dusk, on, yarns } from "./parts.mjs";
import { FRAMES } from "./_bowline.mjs";

// A log hangs in the loop. The small loop of the knot is at [0, 0], the middle of the log D below it. x right, y down, z toward you.
// The knot comes from a rope solver, so its squeeze is where the rope really touches itself. The legs of the big loop are the two lines from the knot that just touch the log.
const LOG = 95, LONG = 210, D = 200, RIM = LOG + R, TOUCH = Math.acos(RIM / D), DROP = 46;
const triples = (l) => range(l.length / 3, (i) => [l[i * 3] / 10, l[i * 3 + 1] / 10, l[i * 3 + 2] / 10]), KNOT = FRAMES.map(([a, b, x]) => ({ a: triples(a), b: triples(b), x }));
const memo = (f, m = new Map()) => (...a) => { const k = a.join(); if (!m.has(k)) { if (m.size > 300) m.clear(); m.set(k, f(...a)); } return m.get(k); }, step = (v, n) => Math.round(v * n) / n;

/** The whole rope, from above the page to its end. f: 0 loose, 6 pulled tight, 9 pushed open. */
const rope = memo((f, yaw, slack) => {
  const i = Math.min(8, Math.floor(f)), u = f - i, A = KNOT[i], B = KNOT[i + 1], blend = (p, q) => p.map((v, k) => v.map((n, j) => lerp(n, q[k][j], u)));
  const a = blend(A.a, B.a), b = blend(A.b, B.b), x = A.x.map((v, k) => lerp(v, B.x[k], u)), arc = range(31, (k) => { const t = lerp(TOUCH, TAU - TOUCH, k / 30); return [RIM * Math.sin(t), D - RIM * Math.cos(t), 0]; });
  const top = [[0, -760, 0], [0, -520, 0], [slack * 13, -330, 0], [slack * 9, a[0][1] - 60, 0]], pts = [...top, ...a, ...arc, ...b], n = 4, c = Math.cos(rad(yaw)), s = Math.round(Math.sin(rad(yaw)) * 1e6) / 1e6;
  const P = bend(pts, n).map(([X, Y, Z]) => { const z = Z * c - X * s; return [X * c + Z * s, Y, 13 * Math.tanh(z / 16)]; }), run = [0]; for (let k = 1; k < P.length; k++) run.push(run[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const at = (k) => { const j = clamp(k * n, 0, P.length - 1), m = Math.floor(j); return lerp(run[m], run[Math.min(P.length - 1, m + 1)], j - m); }, a0 = top.length, b0 = a0 + a.length + arc.length;
  return { P, run, at, a0, b0, x, n, long: run.at(-1) };
});
/** The same rope in stretches. Two cuts are halfway down the legs of the big loop, so the log can stand between its near side and its far side.
 *  Two more are where the red part begins and ends. Those lie hidden under the small loop, so the change of color doesn't show. */
const cuts = memo((f, yaw, slack, back) => {
  const K = rope(f, yaw, slack), red = [-0.8, 0.8].map((e, k) => K.b0 + lerp(K.x[k], K.x[k + 2], back) + e), at = [0, K.a0 + 62, K.b0 + 3, ...red].map((v) => Math.round(v * K.n)), P = K.P;
  return { K, from: at.map((i) => K.run[i]), list: at.map((i, k) => ({ pts: P.slice(i, (at[k + 1] ?? P.length) + 1), start: K.run[i] })) };
});

export default {
  thumb: 0, strip: [1, 3, 5, 8],
  ask: "How can one loop of rope hold a tree trunk and still come undone by hand?",
  opening: { yaw: 0, tie: 5, tight: 1, open: 0, rest: 0, tint: 0 },
  frame: [-190, -210, 380, 560], tall: [-125, -190, 250, 520],
  title: { set: { yaw: 33 }, frame: [-160, -62, 320, 380], tall: [-128, -92, 256, 416], room: [0.34, 0.09, 0.98, 1] },
  beats: [
    { say: "Follow the rope down. It makes one small loop, then goes around the trunk.", at: "l", set: { tie: 1.72, tight: 0, rest: 1 }, frame: [-140, -46, 280, 402], tall: [-122, -64, 244, 440] },
    { say: "The end comes up through the small loop and around behind the rope.", at: "r", set: { tie: 3.8, tight: 0, rest: 1 }, frame: [-80, -46, 160, 140], tall: [-61, -59, 130, 175] },
    { say: "Then it goes back down through the same small loop. That is a bowline.", at: "r", set: { tight: 0, rest: 1 } },
    { say: "Now lift the trunk. Its weight pulls the small loop shut around the two strands inside it, here in red, and they can't slide.", at: "l", set: { tint: 1, yaw: 12 }, frame: [-128, -66, 256, 250], tall: [-108, -100, 216, 410] },
    { say: "The heavier the trunk,\nthe harder the squeeze.", size: "l", at: "r", set: { tint: 1 }, frame: [-36, -58, 72, 84], tall: [-29, -56, 62, 92] },
    { say: "Walk around to the back and set the trunk down. Nothing pulls on the knot any more.", at: "l", set: { tint: 1, yaw: 146, rest: 1 }, frame: [-150, -30, 300, 385], tall: [-122, -60, 244, 420] },
    { say: "Push the red bend down the rope. It carried little of the weight, so it never jammed.", at: "r", set: { tint: 1, yaw: 172, rest: 1, open: 1 }, frame: [-60, 0, 120, 125], tall: [-55, -10, 110, 150] },
    { say: "The small loop has let go, so the end slides out by hand. The weight was doing all the squeezing.", at: "r", set: { tint: 1, yaw: 160, rest: 1, open: 1, tie: 2.1 }, frame: [-95, -5, 190, 190], tall: [-70, -20, 160, 230] },
  ],
  play: { say: "Lift the trunk and try to push the red bend. Then set it down and try again.", at: "l", set: { tint: 1, yaw: 146, rest: 1, open: 0, tie: 5 }, frame: [-128, -40, 256, 395], tall: [-122, -60, 244, 420] },
  handles: [
    { key: "rest", min: 0, max: 1, label: "Lower the trunk", from: 9, value: (s) => (s.rest > 0.9 ? "The trunk rests on the ground and the knot is slack" : "The trunk hangs and the knot is squeezed shut"), at: (s) => [-Math.sign(Math.cos(rad(s.yaw)) || 1) * -Math.sin(rad(s.yaw)) * LONG / 2 + LOG * 0.084 * Math.cos(rad(s.yaw)), D - LOG * 0.047 + DROP * s.rest] },
    { key: "open", min: 0, max: 1, label: "Push the bend down", from: 9, value: (s) => (s.rest < 0.72 ? "The bend won't move while the trunk hangs" : s.open > 0.6 ? "The bend has slid down and the knot is loose" : "The bend sits at the top of the knot"), at: (s) => { const { K, dy, back } = pose(s), k = K.b0 + lerp(K.x[2], K.x[3], 0.46), p = on(K.P, K.at(k)).p; return [p[0], p[1] + dy]; } },
  ],
  draw(g, s, env) {
    const { look, view } = env, { K, dy, f, yaw, slack, back } = pose(s), rope = look.yarn;
    // how far along the rope its end has come: the small loop, around the log, up through, behind, back down
    const marks = [K.at(K.a0 + 50), K.at(K.a0 + 67 + 12), K.at(K.b0 + 6), K.at(K.b0 + 26), K.at(K.b0 + 40), K.long], t = clamp(s.tie, 0, 5), m = Math.min(4, Math.floor(t)), to = lerp(marks[m], marks[m + 1], t - m), far = to < K.long - 0.5;
    g.shadow([0, D + LOG + DROP + 3], lerp(92, 118, s.rest) * (0.62 + 0.5 * Math.abs(Math.sin(rad(yaw)))), 11, lerp(0.34, 0.62, s.rest));
    g.with({ at: [0, dy] }, () => {
      const C = cuts(f, yaw, slack, back), h = on(K.P, to), log = { z: 0, draw: () => trunk(g, look, [0, D], yaw) }, end = { z: far ? h.z + 3 : 99, draw: () => whip(g, look, h, rope) };
      C.list.forEach((y, i) => { y.color = i === 3 ? mix(rope, look.madder, s.tint) : rope; });
      yarns(g, look, C.list, { shadow: 6, to: C.from.map((v) => to - v), between: [log, end] });
    });
  },
  notes: {
    answer: "The weight pulls a small loop in the rope shut around two strands of the same rope. The heavier the load, the harder it squeezes, so ordinary rope hardly slides and the big loop keeps its size. The top bend carries little weight, so with the load off you can push it down and the knot opens. But a slack bowline can shake loose, so never hang from one.",
    meet: [["Old sailing ships", "A bow line was the rope that pulled the edge of a square sail toward the bow, and the knot is named after it."], ["Rescue at sea", "Sailors learn to tie it around their own waist with one hand, because the other hand is holding on. It is for emergencies only. A rope that jerks tight there can badly hurt you."], ["Parked airplanes", "Many pilots use it to tie small planes to the ground, so wind can't move them. For years the American aviation authority recommended it."]],
    number: ["1627", "The year Captain John Smith praised a boling knot in A Sea Grammar, probably this one. He said the sail would split before the knot slipped."],
    wrong: ["A knot that holds hard must be hard to undo.", "What jams a knot is a bend that gets crushed under load. In a bowline the top bend is spared, so there is usually a place to start."],
    about: { name: "Bowline", wiki: "https://en.wikipedia.org/wiki/Bowline" }, see: ["textiles/sheet-bend", "textiles/clove-hitch", "mechanics/static-friction"],
  },
};
/** The numbers the drawing and the grips share. The bend only moves when the trunk is on the ground. */
function pose(s) {
  const free = phase(s.rest, 0.72, 1), f = step(s.tight * 6 + 3 * s.open * free, 30), yaw = step(s.yaw, 1), slack = step(free, 20), back = step(phase(mod(s.yaw, 360), 60, 120), 20);
  return { K: rope(f, yaw, slack), f, yaw, slack, back, dy: DROP * s.rest };
}
/** The end of the rope, bound with thread so it can't untwist. */
function whip(g, look, { p, dir }, color) {
  const n = [-dir[1], dir[0]], at = (u, v) => [p[0] + dir[0] * u + n[0] * v, p[1] + dir[1] * u + n[1] * v], w = R * 1.04, box = [at(-9, -w), at(1.5, -w), at(1.5, w), at(-9, w)];
  g.poly([at(1, -w * 0.9), at(3.4, -w * 0.72), at(4, 0), at(3.4, w * 0.72), at(1, w * 0.9)], { fill: shade(color, 0.12), stroke: look.edge, width: 1.1 });
  g.poly(box, { fill: g.linear(at(0, -w), at(0, w), n[0] * -0.5 + n[1] * -0.87 > 0 ? [[0, dusk(look, look.ochre, 0.4)], [0.7, look.ochre], [1, shade(look.ochre, 0.3)]] : [[0, shade(look.ochre, 0.3)], [0.3, look.ochre], [1, dusk(look, look.ochre, 0.4)]]), stroke: look.edge, width: 1.1 });
  g.line(range(5, (i) => [at(-7.4 + i * 1.8, -w), at(-7 + i * 1.8, w)]), { stroke: dusk(look, look.ochre, 0.8), width: 0.8, alpha: 0.8 });
}
/** The log: a cylinder that turns with yaw. At 0 you look at its sawn end, at 90 along its bark. */
function trunk(g, look, [cx, cy], yaw) {
  const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), w = Math.abs(c), e = s * LONG / 2, bark = mix(look.wood, look.edge, 0.42), pale = mix(look.wood, look.linen, 0.66), heart = mix(look.wood, look.linen, 0.22), N = 150;
  const rough = (a) => 1 + 0.012 * Math.sin(a * 7 + 1) + 0.008 * Math.sin(a * 17) + 0.006 * Math.sin(a * 31 + 2), rim = (k, x0, y = 1) => range(N, (i) => { const a = (i / N) * TAU; return [cx + x0 + LOG * k * rough(a) * Math.cos(a) * c, cy + LOG * k * rough(a) * Math.sin(a) * y]; });
  const front = c >= 0 ? e : -e;
  if (Math.abs(s) > 0.02) {
    const half = (x0, sd) => range(37, (i) => { const a = -Math.PI / 2 + (Math.PI * i) / 36; return [cx + x0 + sd * LOG * Math.cos(a) * w, cy + LOG * Math.sin(a) * rough(a)]; }), E = Math.abs(e), hull = [...half(E, 1), ...half(-E, -1).reverse()];
    g.poly(hull, { fill: g.linear([0, cy - LOG], [0, cy + LOG], [[0, shade(bark, 0.02)], [0.2, shade(bark, 0.2)], [0.5, bark], [0.85, shade(bark, -0.42)], [1, shade(bark, -0.3)]]), stroke: look.edge, width: 1.3 });
    // ridges of bark, each a plank-shaped plate around the log
    g.with({ clip: hull }, () => {
      const dark = [], light = []; for (let r = 0; r < 52; r++) { const a = ((r + 0.4 * hash(r, 3)) / 52) * TAU; if (Math.cos(a) * s > 0.04) continue; let u = -LONG / 2 - hash(r, 5) * 40; while (u < LONG / 2) { const l = 22 + 52 * hash(r * 31 + Math.round(u), 7), P = (v, da) => [cx + v * s + LOG * Math.cos(a + da) * c, cy + LOG * Math.sin(a + da)], q = range(9, (i) => { const t = i / 8; return P(u + 3 + (l - 6) * t, 0.045 * Math.sin(t * Math.PI) * (r % 2 ? 1 : -1) + 0.012 * Math.sin(t * 13 + r)); }); dark.push(q); light.push(q.map((p, i) => [p[0], p[1] + 1.7])); u += l; } }
      g.line(light, { stroke: shade(bark, 0.3), width: 1.1, alpha: 0.5 }).line(dark, { stroke: look.edge, thick: 1.5, alpha: 0.6 });
      // the rope's own shade on the bark
      const lies = range(33, (i) => { const a = Math.PI * (1 + lerp(0.08, 1 - TOUCH / Math.PI, i / 32) * Math.sign(s)); return [cx + RIM * Math.sin(a) * c + 5, cy - RIM * Math.cos(a) + 5]; }), off = lies.at(-1), knot = cx + 5 + 16 * Math.sign(off[0] - cx - 5); // along the bark, then straight up to the knot
      g.line([...lies, ...range(6, (i) => [lerp(off[0], knot, (i + 1) / 8), lerp(off[1], cy - D + 5, (i + 1) / 8)])], { stroke: look.edge, thick: R * 2.7, alpha: 0.3 * phase(Math.abs(s), 0.05, 0.3), cap: "butt" });
    });
  }
  if (w < 0.01) return;
  const at = [front, 0], face = rim(1, front), wood = (k) => rim(k, front);
  g.poly(face, { fill: shade(bark, -0.08), stroke: look.edge, width: 1.3 }).poly(wood(0.93), { fill: g.linear([cx + front - LOG * w, cy - LOG], [cx + front + LOG * w, cy + LOG], [[0, shade(pale, 0.3)], [0.5, pale], [1, dusk(look, pale, 0.3)]]), stroke: dusk(look, look.wood, 0.8), width: 1 });
  // growth rings: wide when the tree was young, narrow at the end, all a little off center
  const mid = [0.09, -0.05], ring = (k) => range(N, (i) => { const a = (i / N) * TAU, m = k * (1 + 0.035 * Math.sin(a * 2 + 0.6) * (1 - k * 0.6) + 0.018 * Math.sin(a * 5 + k * 3)); return [cx + front + LOG * 0.93 * (m * Math.cos(a) * rough(a) + mid[0] * (1 - k)) * c, cy + LOG * 0.93 * (m * Math.sin(a) * rough(a) + mid[1] * (1 - k))]; });
  g.poly(ring(0.52), { fill: heart, alpha: 0.42 }).poly(ring(0.34), { fill: heart, alpha: 0.4 });
  const years = 23; for (let i = 1; i < years; i++) { const k = (i / years) ** 0.8, q = ring(k); g.line([...q, q[0]], { stroke: dusk(look, look.wood, 0.5), width: 0.8 + 1.1 * hash(i, 11), alpha: 0.42 + 0.35 * hash(i, 12) }); }
  g.poly(ring(0.018), { fill: dusk(look, look.wood, 0.9) });
  // cracks where the wood has dried
  for (const [a, l0, l1, t] of [[0.62, 0.03, 0.74, 0.055], [2.5, 0.05, 0.5, 0.035], [4.45, 0.04, 0.6, 0.04], [5.5, 0.62, 0.95, 0.028]]) { const q = (k, d) => { const u = a + 0.05 * Math.sin(k * 9) + d; return [cx + front + LOG * 0.93 * (k * Math.cos(u) + mid[0] * (1 - k)) * c, cy + LOG * 0.93 * (k * Math.sin(u) + mid[1] * (1 - k))]; }; g.poly([...range(9, (i) => { const v = i / 8; return q(lerp(l0, l1, v), t * Math.sin(v * Math.PI) ** 0.7 * 0.5); }), ...range(9, (i) => { const v = 1 - i / 8; return q(lerp(l0, l1, v), -t * Math.sin(v * Math.PI) ** 0.7 * 0.5); })], { fill: dusk(look, look.wood, 1), alpha: 0.85 }); }
}
