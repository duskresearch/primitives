import { TAU, add, clamp, lerp, part, perp, phase, polar, range, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { DEPTH, bar, earth, force, frame, hang, near, page, person, plate, shove, stone, weight, yard } from "./parts.mjs";

// A frame of four timbers, 2.4 m square, with one bolt in each corner and ten tons on top. z is up, centimeters.
const L = 240, D45 = L * Math.SQRT2, TONS = 10, ROPE = 96, PULL = 4;
/** The frame folding under its load: the weight stays level and falls along a circle, so the lean grows as (g / L) sin(lean). */
const DT = 0.01, FLAT = 1.535, folding = (() => { let a = 0.03, v = 0.12; const out = []; for (let i = 0; i < 400; i++) { out.push(a); v += (981 / L) * Math.sin(a) * DT; a += v * DT; if (a > FLAT) { a = FLAT; v *= -0.12; } } return out; })();
const fold = (t) => { if (t <= 0) return 0; const i = clamp(t / DT, 0, 398.9), k = Math.floor(i); return lerp(folding[k], folding[k + 1], i - k) - 0.03 * (1 - part(t, 0, 0.2)); };
const corners = (a) => { const d = [L * Math.sin(a), L * Math.cos(a)]; return { A: [0, 0], B: [L, 0], C: add([L, 0], d), D: d }; };
/** Tons in every bar for a push at the top left corner and a pull at the top right one. The right foot, where the slanted bar comes down, holds against the floor. */
const solveAll = (push, pull) => frame({ nodes: [[0, 0], [L, 0], [L, L], [0, L]], bars: [[0, 1], [3, 0], [2, 1], [3, 2], [3, 1]], loads: { 3: [push, -TONS / 2], 2: [pull, -TONS / 2] }, held: [[1, "x"], [0, "z"], [1, "z"]] }).bars;
const pg = ([x, z]) => [x, -z];
/** Where the reader's end of the rope is. */
const rope = (s, env) => { const a = leanNow(s, env), { C } = corners(a); return [C[0] + ROPE + (s.brace > 0.5 ? 46 * s.tug : 0), Math.min(-15, -C[1] + lerp(34, 4, s.tug) * (s.brace > 0.5 ? 1 : 0.6))]; }; // and never lower than the slab
const leanNow = (s, env) => (!env.hands ? s.lean : (1 - part(s.brace, 0, 0.6)) * Math.max(s.tug * FLAT, phase(s.tug, 0.02, 0.14) * fold(Number.isFinite(env.since.out) ? env.since.out - 0.45 : 0))); // with the rope slack it stands. Any pull at all and it goes
/** What the rope is doing, in words. */
const told = (s, env) => { const a = leanNow(s, { ...env, hands: true }), t = PULL * s.tug, tons = (v) => `${v.toFixed(1)} tons`; if (s.brace > 0.5) return t < 0.05 ? "The rope is slack. The frame stands." : `The rope pulls with ${tons(t)}. The slanted bar is squeezed with ${tons(-solveAll(0, t)[4])}, and the frame stands.`; return a < 0.01 ? "No slanted bar and no pull. The frame stands for now." : a > FLAT - 0.05 ? "With no slanted bar, the frame has folded flat." : `With no slanted bar, the frame leans ${Math.round((a * 180) / Math.PI)} degrees and the weight has dropped ${Math.round(L * (1 - Math.cos(a)))} cm.`; };

export default {
  ask: "Why does one slanted bar stop a frame from folding up?",
  live: true, still: 0.5,
  // load: the weight and its red lines. ghosts: where the frame was, every 0.2 s. tape: the two measures. open: how far apart the triangle's loose ends are
  opening: { lean: 0, load: 1, red: 0, ghosts: 0, tape: 0, brace: 0, push: 0, tug: 0, line: 0, solo: 0, open: 0, arcs: 0, far: 0, pad: 700 },
  frame: [-110, -440, 560, 480], tall: [-60, -450, 370, 580],
  title: { set: { lean: 0.5, pad: 288 }, frame: [-60, -432, 500, 470], tall: [-44, -430, 458, 580], at: "br", room: [-0.012, 0.04, 0.628, 1.02], tallRoom: [0, 0.08, 1, 0.78] },
  beats: [
    { say: "Four bars, with one bolt in each corner. On top, ten tons. It stands, as long as nothing touches it.", at: "r", set: { red: 1, pad: 288 } },
    { say: "One nudge and it folds flat, without bending a single bar.", size: "l", at: "r", set: { lean: FLAT, ghosts: 1 }, frame: [-34, -400, 580, 440], tall: [-24, -430, 540, 540] },
    { say: "Stop it on the way down. Every bar is as long as ever, but the corners turned like hinges. From corner to corner both gaps were 339 cm. One grew, and the other shrank.", at: "r", set: { lean: 0.5236, tape: 1, load: 0 }, frame: [-40, -290, 440, 350], tall: [-24, -430, 415, 520] },
    { say: "So bolt a bar across a gap. To lean, the frame would have to squeeze that bar shorter, and thick timber hardly gives. The push runs down it to the ground.", at: "l", set: { brace: 1, red: 1, push: 1 }, frame: [-190, -430, 560, 470], tall: [-150, -450, 440, 610] },
    { say: "The slanted bar cuts the square into triangles. Take one apart at the top. Each loose end can only swing in a circle, and above the floor the two circles cross at one point.", at: "r", set: { brace: 1, load: 0, solo: 1, open: 1, arcs: 1 }, frame: [-200, -360, 500, 390], tall: [-170, -420, 440, 560] },
    { say: "Bolt the ends together there and they are stuck. No corner can turn unless a side grows or shrinks. A shape with four sides has no such lock.", at: "br", set: { brace: 1, load: 0, solo: 1, arcs: 1 }, frame: [-130, -296, 300, 200], tall: [-90, -330, 200, 250] },
    { say: "One slanted bar leaves nothing but triangles, and a triangle cannot fold while its sides keep their length. This tower is triangles from foot to tip.", at: "l", set: { brace: 1, far: 1, pad: 620 }, frame: [466, -3350, 4300, 3500], tall: [-90, -3480, 2200, 3700] },
  ],
  play: { say: "Pull as hard as you can and try to fold the frame. Then take the slanted bar out and see how little it needs.", at: "l", set: { brace: 1, red: 1, tug: 0.35, line: 1, far: 0 }, frame: [-60, -440, 760, 500], tall: [-50, -570, 676, 740] },
  buttons: [{ name: "out", label: "Take the slanted bar out", from: 8, lasts: 3.4, set: { brace: 0 } }, { name: "back", label: "Put it back", from: 8, lasts: 0.8, set: { brace: 1, tug: 0.35 } }],
  handles: [{ key: "tug", min: 0, max: 1, label: "How hard the rope is pulled", from: 8, value: told, at: (s, env) => add(rope(s, env), [13, 0]) }],
  thumb: 5, strip: [1, 2, 4, 7],
  draw(g, s, env) {
    const { look, t } = env, see = (...b) => near(env, ...b);
    if (s.far > 0) towers(g, look, env, s.far);
    earth(g, look, [[-9000, 26], [16000, 26]], lerp(env.tall ? 480 : 130, env.tall ? 1100 : 420, s.far), { grass: false, fade: 1 });
    if (!see(-400, -520, 900, 60)) return;
    const a = leanNow(s, env), P = corners(a), gone = phase(s.solo, 0, 0.62), open = s.open * phase(s.solo, 0.5, 1), solid = 1 - gone, off = [190 * gone ** 1.6, -120 * gone ** 1.6];
    { const w = yard(g); stone(w, look, { shape: [[-70, -26], [s.pad, -26], [s.pad, 0], [-70, 0]], y: [-34, 146], color: look.slate, plain: true, tint: false }); w.done(); g.line(range(Math.ceil((s.pad - 40) / 120), (i) => [page([40 + i * 120, -34, 0]), page([40 + i * 120, -34, -26])]), { stroke: look.edge, width: 0.8, alpha: 0.5 }); }
    if (s.far > 0) { const x = 543 + 620 * s.line; person(g, look, [x, lerp(-4, 26, part(x, 612, 650))], { step: (x / 150) % 1 }); } // he walks on, past the tower, when it is the reader's turn
    // where it was, every fifth of a second on the way down
    if (s.ghosts > 0) for (let k = 0; k < 9; k++) { const b = fold(0.05 + k * 0.2); if (b > Math.min(a, FLAT) - 0.02) break; const q = corners(b), c = (m) => mix(m, look.ground, 0.72 - k * 0.035), w = yard(g); g.with({ alpha: s.ghosts * phase(a, b, b + 0.12) }, () => { weight(w, look, { at: [(q.C[0] + q.D[0]) / 2 - 13, 62, q.D[1] + 15], tons: TONS, color: c(look.load), shadow: 0, ring: 0, mark: "", unit: "" }); w.done(); timbers(g, look, q, { tint: c, back: 0 }); }); }
    // the frame itself. To show one triangle alone, the weight lifts off, the far side closes up behind the near one, and the other two bars slide away. As the tower comes into view, the weight is lowered back on
    if (s.arcs > 0) arcs(g, look, open, s.arcs * phase(s.solo, 0.5, 1));
    timbers(g, look, P, { back: 1, brace: s.brace, gone, off });
    if (s.load > 0) { const w = yard(g), v = 1 - s.load; g.with({ alpha: s.far > 0 ? 1 : 1 - phase(v, 0.55, 0.95), at: [0, -620 * v ** (s.far > 0 ? 3 : 2)] }, () => { weight(w, look, { at: [(P.C[0] + P.D[0]) / 2 - 13, 62, P.D[1] + 15], tons: TONS, lean: 0, shadow: v > 0.05 ? 0 : 1 }); w.done(); }); }
    timbers(g, look, P, { front: 1, brace: s.brace, gone, off, open });
    // the forces, solved for the frame as it stands
    const upright = 1 - part(Math.abs(a), 0, 0.06), pull = env.hands ? PULL * s.tug : 0, push = 3 * s.push, F = solveAll(push, pull * upright), ends = [[P.A, P.B], [P.D, P.A], [P.C, P.B], [P.D, P.C], [P.D, P.B]];
    if (s.red > 0 && upright > 0 && s.brace * (push + pull) + (1 - s.brace) >= 0) F.forEach((f, i) => { if (Math.abs(f) < 0.06 || (i === 4 && s.brace < 0.5)) return; force(g, look, ends[i].map(pg), { tons: f, pull: f > 0, t, to: 1, alpha: s.red * upright * solid * (i === 4 ? phase(s.brace, 0.6, 1) : 1) }); });
    if (push > 0) shove(g, look, [P.D[0] - 30, -P.D[1]], [1, 0], push * phase(s.push, 0, 1), { k: 30, into: true });
    // the bolts
    for (const q of [P.A, P.B]) bolt(g, look, pg(q));
    bolt(g, look, add(pg(P.C), off), 1 - phase(gone, 0.5, 0.95));
    if (open > 0.02) { for (const q of loose(P, open)) g.circle(pg(q), 6, { fill: shade(look.timber, -0.6), stroke: look.edge, width: 1 }); g.circle(pg(P.D), 11, { stroke: look.ink, width: 2, alpha: clamp(open * 3) * s.arcs }); }
    bolt(g, look, add(pg(P.D), [0, -70 * phase(open, 0, 0.4)]), 1 - phase(open, 0.05, 0.45));
    if (s.tape > 0) { const m = [L * Math.sqrt(2 + 2 * Math.sin(a)), L * Math.sqrt(2 - 2 * Math.sin(a))]; tape(g, look, pg(P.A), pg(P.C), m[0], s.tape); tape(g, look, pg(P.D), pg(P.B), m[1], s.tape); [[P.C, m[0]], [P.D, m[1]]].forEach(([q, cm]) => g.label(`${Math.round(cm)} cm`, [q[0], -q[1] - 46], { size: 17, bold: true, alpha: part(s.tape, 0.9, 1) })); }
    if (s.line > 0) { const e = rope(s, env), c = pg(P.C), slack = s.brace > 0.5 ? lerp(1.05, 1.0002, phase(s.tug, 0, 0.1)) : 1.02, len = Math.hypot(e[0] - c[0], e[1] - c[1]), q = hang([c[0] + 14, c[1]], e, (len - 14) * slack, 30); g.cord(q, 7, mix(look.linen, look.timber, 0.45), { twist: 7, alpha: s.line }); if (s.brace > 0.5 && pull > 0.1) force(g, look, q, { tons: pull, pull: true, t, alpha: s.line * upright }); g.with({ alpha: s.line }, () => g.circle(add(e, [13, 0]), 13, { stroke: look.edge, thick: 7 + 2 * g.px }).circle(add(e, [13, 0]), 13, { stroke: look.iron, thick: 7 })); }
  },
  notes: {
    answer: "A frame of four bars can lean without any bar changing length, because its corners turn like hinges. Leaning moves opposite corners closer together. A slanted bar between those corners would have to get shorter, and it hardly can, so the frame stays put. The bar has made triangles, and a triangle can't change shape unless a side does. Builders call this triangulation.",
    meet: [
      ["Farm gates", "The slanted board keeps the free end from sagging. Without it the gate slowly becomes a diamond and drags on the ground."],
      ["Bicycle frames", "The back is a triangle, and the front is nearly one, with a short fourth side at the fork. That is how a frame of about two kilograms carries a grown rider."],
      ["Scaffolding", "The long poles that run at an angle across the front look like extras. Without them the whole grid could fold sideways."],
      ["Folding chairs", "They work the other way around. Undo one side of the triangle and the chair goes flat."],
    ],
    number: ["3", "The number of sides a shape can have and still hold itself rigid with a hinge in every corner. With four or more, it folds."],
    wrong: ["A stronger bolt in each corner would stop it.", "The bolts were never the weak part. A single bolt lets a bar turn however strong it is. A slanted bar takes away the turning."],
    about: { name: "Structural rigidity", wiki: "https://en.wikipedia.org/wiki/Structural_rigidity" }, see: ["architecture/truss", "wheels/spoked-wheel", "chemistry/crystal-lattice"],
  },
};
/** The four bars and the slanted one. back: the far side and the two decks. front: the near posts. gone: 0-1, how far everything outside the triangle has left. open: 0-1, its two top ends swung apart. */
function timbers(g, look, P, o) {
  const { tint = (c) => c, brace = 0, gone = 0, off = [0, 0], open = 0 } = o, w = yard(g), c = tint(look.timber), deep = lerp(96, 30, gone), pale = (k) => tint(mix(look.timber, look.ground, k)), far = pale(lerp(0.32, 0.8, gone)), left = 1 - phase(gone, 0.5, 0.95), at = (a, b, k) => bar(w, look, { a, b, thick: 28, past: 13, color: c, ...k });
  const slant = (y, color, D = P.D) => { if (brace <= 0) return; const u = unit(sub(P.B, D)), m = perp(u), k = (1 - phase(brace, 0, 0.8)) * 120, q = [add(add(D, u, 2), m, k), add(add(P.B, u, -2), m, k)]; g.with({ alpha: phase(brace, 0, 0.35) }, () => { bar(w, look, { a: q[0], b: q[1], thick: 25, past: 8, y, color, seed: 7 }); w.done(); }); };
  const leaving = (fn) => { if (left > 0) g.with({ alpha: left, at: off }, () => { fn(gone > 0 ? { color: pale(0.7 * gone) } : {}); w.done(); }); };
  if (o.back && left > 0) g.with({ alpha: left }, () => { for (const [a, b] of [[P.A, P.D], [P.B, P.C]]) at(a, b, { y: [deep, deep + 16], color: far }); w.done(); slant([deep - 14, deep], far); });
  if (o.back || o.back === 0) { at(P.A, P.B, { y: [16, deep], seed: 1 }); w.done(); leaving((k) => at(P.D, P.C, { y: [16, 96], seed: 2, ...k })); }
  if (o.front || o.back === 0) { const [D1, D2] = loose(P, open); leaving((k) => at(P.B, P.C, { y: [0, 16], seed: 4, ...k })); at(P.A, D1, { y: [0, 16], seed: 3 }); w.done(); slant([-14, 0], look.timber, D2); }
}
/** The two ends that meet at the top of the triangle, swung apart by open. */
const loose = (P, open) => (open > 0 ? [polar(L, Math.PI / 2 + 0.62 * open), add([L, 0], polar(D45, (Math.PI * 3) / 4 - 0.3 * open))] : [P.D, P.D]);
/** One bolt through a corner, on a round washer. The bars can turn on it. */
function bolt(g, look, at, a = 1) {
  const R = 18, nut = range(6, (i) => polar(R * 0.6, (i / 6) * TAU + 0.26, at)), c = look.iron;
  g.with({ alpha: a }, () => {
    g.circle(add(at, [1.4, 2]), R, { fill: alpha(look.shadow, 0.4) }).circle(at, R, { fill: shade(c, 0.3), stroke: look.edge, width: 1.1 }).arc(at, R * 0.86, 3.2, 5.3, { stroke: shade(c, 0.8), width: 1.2 });
    g.poly(nut.map((p) => add(p, [1, 1.5])), { fill: alpha(look.shadow, 0.45) }).poly(nut, { fill: c, stroke: look.edge, width: 1.1 }).line([nut[3], nut[4], nut[5]].map((p) => add(at, sub(p, at), 0.88)), { stroke: shade(c, 0.6), width: 1.1, alpha: 0.9 });
    g.circle(at, R * 0.3, { fill: shade(c, -0.12), stroke: look.edge, width: 0.9 }).arc(at, R * 0.19, 3.2, 5.2, { stroke: shade(c, 0.6), width: 1 });
  });
}
/** The circles those ends can swing along, and the part each has swung. */
function arcs(g, look, open, a) {
  if (a <= 0) return; const ink = { stroke: look.ink, width: 1.3, dash: [2, 5], alpha: 0.75 * a };
  g.wedge([0, 0], L, -Math.PI / 2, -Math.PI / 2 - 0.62 * open, { fill: look.linen, alpha: 0.6 * a }).wedge([L, 0], D45, -(Math.PI * 3) / 4, -(Math.PI * 3) / 4 + 0.3 * open, { fill: look.linen, alpha: 0.6 * a });
  g.arc([0, 0], L, -Math.PI + 0.02, -0.02, ink).arc([L, 0], D45, -Math.PI + 0.02, -Math.PI * 0.36, ink);
}
/** A steel tape pulled from corner to corner, marked every 10 cm. cm: what it reads. */
function tape(g, look, a, b, cm, k) {
  const u = unit(sub(b, a)), m = perp(u), n = u[1] > 0 && u[0] < 0 ? -1 : 1, e = add(a, u, cm * k), q = [add(a, m, -8), add(e, m, -8), add(e, m, 8), add(a, m, 8)];
  g.poly(q.map((p) => add(p, [2, 4])), { fill: alpha(look.shadow, 0.3) }).poly(q, { fill: look.linen, stroke: look.edge, width: 1 });
  const ticks = []; for (let i = 1; i * 2 < cm * k; i++) { const p = add(a, u, i * 2); ticks.push([add(p, m, 8), add(p, m, 8 - (i % 5 ? 2.4 : 5))]); } g.line(ticks, { stroke: look.edge, width: 0.7, alpha: 0.8, cap: "butt" });
  for (let i = 1; i * 20 < cm * k - 8; i++) g.type(String(i * 20), add(add(a, u, i * 20), m, -1.6 * n), 8, { rot: Math.atan2(u[1], u[0]), fill: look.edge, weight: 600 });
  for (const p of [a, e]) plate(g, look, p, { r: 7 });
}
/** A row of steel towers for power lines, 30 m tall, every panel cut into triangles. */
const half = (z) => (z < 1750 ? lerp(330, 82, z / 1750) : lerp(82, 40, (z - 1750) / 1350)), LEVELS = [0, 520, 930, 1260, 1530, 1750, 1950, 2150, 2350, 2550, 2750, 2920, 3100], ARMS = [[1950, 430], [2350, 520], [2750, 400]];
function towers(g, look, env, a) {
  const spots = [[4350, 0.4, 0.62], [3050, 0.62, 0.42], [1100, 1, 0]], tipOf = ([x, k], [z, r], side) => [x + side * r * k, 26 - (z + 6) * k + 74 * k];
  const there = phase(a, 0, 0.6); // the steel takes the color of the page as it goes, so no tower is ever see-through
  g.with({ alpha: there }, () => {
    for (let i = 0; i < 2; i++) for (const arm of ARMS) for (const side of [-1, 1]) { const p = tipOf(spots[i + 1], arm, side), q = tipOf(spots[i], arm, side); g.line(hang(p, q, Math.hypot(p[0] - q[0], p[1] - q[1]) * 1.012, 30), { stroke: mix(look.edge, look.ground, 0.3 + i * 0.25), width: 1.1 }); }
    for (const arm of ARMS) for (const side of [-1, 1]) { const p = tipOf(spots[2], arm, side); g.line(hang(p, [p[0] - 3600, p[1] - 2300], 4300, 40), { stroke: look.edge, width: 1.4 }); }
  });
  for (const [x, k, fade] of spots) g.with({ at: [x, 26], scale: k }, () => tower(g, look, lerp(1, fade, there)));
}
function tower(g, look, fade) {
  const c = (q, m = 0) => mix(q, look.ground, clamp(fade + m)), P = (sx, sy, z) => { const h = half(z); return [sx * h + (sy * h + h) * DEPTH[0], -z + (sy * h + h) * DEPTH[1]]; }, rod = (lines, thick, color) => { g.line(lines, { stroke: c(look.edge), thick: thick + 2.2 * g.px, cap: "butt" }).line(lines, { stroke: color, thick, cap: "butt" }); };
  const face = (A, B, m) => { const col = c(shade(look.iron, m), m < 0 ? 0 : 0.3); LEVELS.slice(1).forEach((z1, i) => { const z0 = LEVELS[i], a = A(z0), b = B(z0), d = A(z1), e = B(z1); rod([[a, e], [b, d], [d, e]], 11, col); }); };
  face((z) => P(-1, 1, z), (z) => P(1, 1, z), 0.25); face((z) => P(-1, -1, z), (z) => P(-1, 1, z), 0.2);
  rod([LEVELS.map((z) => P(-1, 1, z))], 18, c(shade(look.iron, 0.2), 0.3)); face((z) => P(1, -1, z), (z) => P(1, 1, z), -0.3); rod([LEVELS.map((z) => P(1, 1, z))], 20, c(shade(look.iron, -0.3)));
  face((z) => P(-1, -1, z), (z) => P(1, -1, z), -0.02); rod([LEVELS.map((z) => P(-1, -1, z)), LEVELS.map((z) => P(1, -1, z))], 24, c(look.iron)); rod([[P(0, 0, 3100), [0, -3260]]], 16, c(look.iron));
  for (const [z, r] of ARMS) for (const side of [-1, 1]) { const h = half(z), a = [side * h, -z], b = [side * half(z + 150), -z - 150], t = [side * r, -z - 6], n = 4; rod([[a, t], [b, t], ...range(n, (i) => [add(a, sub(t, a), i / n), add(b, sub(t, b), (i + 0.55) / n)]), ...range(n, (i) => [add(b, sub(t, b), (i + 0.55) / n), add(a, sub(t, a), (i + 1) / n)])], 10, c(look.iron)); g.line([t, [t[0], t[1] + 74]], { stroke: c(look.edge), thick: 7 }); for (let i = 0; i < 4; i++) g.ellipse([t[0], t[1] + 16 + i * 15], 15, 5, { fill: c(look.linen), stroke: c(look.edge), width: 0.8 }); }
  for (const s of [-1, 1]) g.rect(s * 330 - 46, -12, 92, 40, { fill: c(look.stone), stroke: c(look.edge), width: 1 });
}
