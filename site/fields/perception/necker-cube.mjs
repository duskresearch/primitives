import { clamp, lerp, mod, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

// One cube, seen from far away, so nothing shrinks with distance. A corner is [across, depth, up]: depth is the part a drawing leaves out.
const SIDE = 240, YAW = 24, PITCH = 20;
const CORNERS = range(8, (i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]);
const EDGES = range(8).flatMap((i) => [1, 2, 4].filter((b) => !(i & b)).map((b) => [i, i | b]));
const FACES = [1, 2, 4].flatMap((b) => [0, b].map((on) => { const [u, v] = [1, 2, 4].filter((k) => k !== b); return { on: [on, on | u, on | u | v, on | v], axis: b, u, v }; }));
/** Turn a real cube about its upright axis, then tip it toward us. flip builds the mirror of it, front to back. */
function cube(yaw, pitch, flip = 1) {
  const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), C = Math.cos(rad(pitch)), S = Math.sin(rad(pitch)), h = SIDE / 2;
  return CORNERS.map(([x, y, z]) => { const a = x * h, b = y * h * flip, X = a * c - b * s, Y = a * s + b * c, Z = z * h; return [X, Y * C - Z * S, Z * C + Y * S]; });
}
const DRAWN = cube(YAW, PITCH); // cube(-YAW, -PITCH, -1) lands on exactly the same twelve lines, with every depth reversed
const near = range(8).reduce((a, i) => (DRAWN[i][1] < DRAWN[a][1] ? i : a), 0), far = 7 - near; // the amber corner, and the one opposite it
const PANE = { y: -330, x: 205, z: 205 };

/** Walk around the drawing: 0 is straight in front of it. */
const viewOf = (turn) => { const t = rad(turn), n = rad(15) * Math.sin(t) ** 2; return ([X, Y, Z]) => { const d = Y * Math.cos(t) - X * Math.sin(t); return [X * Math.cos(t) + Y * Math.sin(t), -(Z * Math.cos(n) + d * Math.sin(n)), d * Math.cos(n) - Z * Math.sin(n)]; }; };
const xy = ([x, y]) => [x, y];

/** The shape behind the drawing, in words. */
function depthSaid(k) {
  const by = Math.round(Math.abs(k) * 100), place = k > 0 ? "in front" : "at the back";
  if (by < 4) return "Flat, with every corner at the same depth";
  if (Math.abs(by - 100) < 4) return `A cube seen from ${k > 0 ? "above" : "below"}, with the amber corner ${place}`;
  return `A box ${by} percent as deep as the cube, with the amber corner ${place}`;
}

export default {
  ask: "Why does this cube keep flipping inside out?",
  live: true, still: 5,
  opening: { turn: 0, k: 1, a: 0, b: 0, pane: 0, pair: 0, flip: 0 },
  frame: [-190, -195, 380, 390], tall: [-185, -190, 370, 380],
  title: { set: {}, at: "bl", room: [0.455, 0.07, 1.02, 0.97] },
  beats: [
    { say: "Twelve straight lines on flat paper. Watch the amber corner. For a while it points at you, and then it is the corner farthest away.", at: "r", set: {}, frame: [-150, -128, 320, 230], tall: [-105, -130, 200, 240], room: [-0.1, 0, 0.64, 1] },
    { say: "Fill in three sides, and the cube holds still below you.", at: "l", set: { a: 1 }, frame: [-190, -200, 380, 400], tall: [-185, -190, 370, 380], room: null },
    { say: "Fill in the other three.\nNo line moved, yet now\nyou are underneath.", size: "l", at: "r", set: { b: 1 } },
    { say: "Walk around to the side. The drawing on the glass fixes how far left or right and how high each corner is. It says nothing about how far back.", at: "bl", set: { turn: -50, pane: 1 }, frame: [-370, -248, 790, 512], tall: [-178, -250, 550, 500] },
    { say: "Slide the corners along their lines, and the drawing on the glass stays the same. This squashed box fits it as well as any cube.", at: "l", set: { turn: -64, k: 0.32, pane: 1 }, frame: [-250, -235, 660, 470], tall: [-116, -250, 496, 500], room: [0.33, 0.04, 1, 1] },
    { say: "Out of all the shapes that fit, the brain picks the simplest: equal sides and square corners. There are exactly two. One sits below your eyes and one hangs above them.", at: "bl", set: { pair: 1 }, frame: [-590, -260, 1180, 530], tall: [-250, -540, 500, 1080], room: null },
    { say: "Both fit the lines perfectly, and nothing on the paper says which one is right. So the brain settles on one, holds it for a while, lets go, and settles on the other.", at: "l", set: { flip: 1 }, frame: [-185, -195, 370, 390], tall: [-185, -190, 370, 380] },
  ],
  play: { say: "Slide the amber corner along its line until you find the other cube. Swing the glass to walk around. From the front, every shape is the same drawing.", at: "bl", set: { turn: 50, k: 1, pane: 1, a: 0, b: 0, flip: 0, pair: 0 }, frame: [-430, -248, 800, 520], tall: [-392, -250, 630, 500] },
  choices: true, buttons: [{ name: "front", label: "Look from the front", from: 8, lasts: 1.2, set: { turn: 0 } }, { name: "side", label: "Look from the side", from: 8, lasts: 1.2, set: { turn: 74 } }],
  handles: [
    { key: "turn", min: -30, max: 74, label: "How far you have walked around the drawing, in degrees", value: (s) => (Math.abs(s.turn) < 2 ? "Straight in front, where the shape and the drawing look the same" : `${Math.round(Math.abs(s.turn))} degrees around to the ${s.turn > 0 ? "right" : "left"}, where the depth of the shape shows`), from: 8, at: (s) => xy(viewOf(s.turn)([0, PANE.y, -PANE.z])), drag: (p) => (Math.asin(clamp(p[0] / PANE.y, -0.98, 0.98)) * 180) / Math.PI },
    { key: "k", min: -1.2, max: 1.2, label: "Depth of the shape, where 1 and minus 1 are cubes", value: (s) => depthSaid(s.k), from: 8, at: (s) => xy(viewOf(s.turn)([DRAWN[near][0], DRAWN[near][1] * s.k, DRAWN[near][2]])), drag: (p, s) => { const t = rad(s.turn), [X, D] = DRAWN[near]; return Math.abs(Math.sin(t)) < 0.12 ? s.k : (p[0] - X * Math.cos(t)) / (D * Math.sin(t)); } },
  ],
  draw(g, s, env) {
    const { look, t } = env;
    // while it flips, each reading unrolls, stays, and gives way to the other
    const c = mod(t, 8), up = (from, to) => phase(c, from, from + 0.9) * (1 - phase(c, to, to + 0.9)), late = (v) => phase(v, 0.45, 1), a = clamp(late(s.a) + late(s.flip) * up(0.2, 3.8)), b = clamp(late(s.b) + late(s.flip) * up(4.2, 7));
    const full = Math.max(...[s.a, s.b, s.flip].map((v) => phase(v, 0.05, 0.45))), turn = s.turn * (1 - full), see = viewOf(turn), shape = DRAWN.map(([X, D, Z]) => [X, D * s.k, Z]), at = shape.map(see);
    if (s.pair > 0) pair(g, look, s, env);
    const cue = phase(Math.abs(turn), 0, 24), slow = phase(s.pane, 0.55, 1);
    if (s.pane > 0) sight(g, look, see, shape, slow);
    wires(g, look, at, EDGES, cue);
    if (a > 0) { sides(g, look, at, near, a, look.petrol); wires(g, look, at, EDGES.filter((e) => !e.includes(far)), cue); }
    bead(g, look, at[near], cue);
    if (b > 0) { sides(g, look, at, far, b, look.wood); wires(g, look, at, EDGES.filter((e) => !e.includes(near)), cue); }
    if (s.pane > 0) pane(g, look, see, s.pane);
  },
  notes: {
    answer: "A flat drawing gives the place of each corner on the paper and leaves out its depth. Two different cubes, one seen from above and one from below, fit the same twelve lines equally well. The brain has to pick one. With nothing to decide between them, it keeps switching.",
    meet: [["A crystal drawing", "Louis Albert Necker, a Swiss crystallographer, described it in 1832. The figures of crystals he was studying kept turning inside out as he looked."], ["Floors", "Mosaic floors on the Greek island of Delos are laid with diamonds in three tones that read as stacked cubes. Look long enough and the stack turns over."], ["Belvedere", "In M. C. Escher's 1958 print a man sits below an impossible building, holding an impossible cube. A drawing of a Necker cube lies at his feet, with its two crossings circled."]],
    number: ["2", "Cubes that fit the drawing exactly. In every other shape that fits, some sides or corners are uneven."],
    wrong: ["The drawing changes when it flips.", "The lines stay where they are. Only the brain's guess about which corners are near has changed."],
    about: { name: "Necker cube", wiki: "https://en.wikipedia.org/wiki/Necker_cube" }, see: ["perception/penrose-triangle", "perception/figure-and-ground", "photography/perspective-compression"],
  },
};

const THICK = 8.5;
/** The twelve lines. From the front they are flat ink with no hint of which is nearer. cue brings in the light and the crossings once you walk around. */
function wires(g, look, at, list, cue) {
  const o = { stroke: look.jet, thick: THICK, cap: "round" };
  if (cue <= 0) { g.line(list.map(([i, j]) => [xy(at[i]), xy(at[j])]), o); return; }
  const ends = list.map(([i, j]) => { const p = xy(at[i]), q = xy(at[j]), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return { i, j, p, q, l, u, n: u[0] * 0.6 - u[1] * 0.8 < 0 ? [-u[1], u[0]] : [u[1], -u[0]] }; });
  const rod = (r, a = 0, b = r.l, cap = "round") => { const P = (d, k = 0) => [r.p[0] + r.u[0] * d + r.n[0] * k, r.p[1] + r.u[1] * d + r.n[1] * k]; g.line([P(a), P(b)], { ...o, cap }).line([P(a, 1.9), P(b, 1.9)], { stroke: shade(look.jet, 0.5), thick: 1.8, cap, alpha: cue }); };
  ends.forEach((r) => rod(r));
  // where two of them cross, the nearer one passes in front with a little air around it
  ends.forEach((r, m) => ends.slice(m + 1).forEach((t) => {
    if (r.i === t.i || r.i === t.j || r.j === t.i || r.j === t.j) return;
    const x = r.u[0] * t.u[1] - r.u[1] * t.u[0]; if (Math.abs(x) < 0.08) return;
    const w = [t.p[0] - r.p[0], t.p[1] - r.p[1]], a = (w[0] * t.u[1] - w[1] * t.u[0]) / x, b = (w[0] * r.u[1] - w[1] * r.u[0]) / x; if (a <= 0 || b <= 0 || a >= r.l || b >= t.l) return;
    const deep = (e, d) => lerp(at[e.i][2], at[e.j][2], d / e.l), [top, d] = deep(r, a) < deep(t, b) ? [r, a] : [t, b], edge = Math.min(a, b, r.l - a, t.l - b), half = Math.min(34, 9 / Math.abs(x)), from = Math.max(0, d - half), to = Math.min(top.l, d + half), P = (k) => [top.p[0] + top.u[0] * k, top.p[1] + top.u[1] * k];
    g.line([P(from), P(to)], { stroke: look.ground, thick: THICK + 8 * cue * clamp(edge / 26), cap: "butt" });
    rod(top, Math.max(0, from - 1), Math.min(top.l, to + 1), "butt");
  }));
}
/** The corner to watch. Flat from the front, a ball from the side. */
function bead(g, look, p, cue) {
  g.circle(xy(p), 14, { fill: look.iris, stroke: look.edge, width: 1.4 });
  if (cue > 0) g.circle(xy(p), 14, { fill: g.radial(xy(p), 15, [[0, shade(look.iris, 0.7)], [0.4, look.iris], [1, shade(look.iris, -0.4)]], [p[0] - 5, p[1] - 6]), stroke: look.edge, width: 1.4, alpha: cue });
}
/** How light a side is. n points out of it: across, depth, up. The light is over your left shoulder. */
const tone = (n, color) => { const l = Math.hypot(...n) || 1, k = (-0.46 * n[0] - 0.5 * n[1] + 0.73 * n[2]) / l; return shade(color, k > 0 ? lerp(-0.22, 0.34, k) : lerp(-0.22, -0.52, -k)); };
/** Three sides that meet at one corner, each pulled out from an edge like a blind. The corner is the nearest one of a cube. */
function sides(g, look, at, corner, k, color) {
  FACES.filter((f) => f.on.includes(corner)).forEach((f, i) => {
    const t = phase(k, i * 0.2, 0.6 + i * 0.2); if (t <= 0) return;
    const o = at[corner], u = at[corner ^ f.u], v = at[corner ^ f.v], w = at[corner ^ f.axis], q = (a, b) => [0, 1].map((m) => o[m] + (u[m] - o[m]) * a + (v[m] - o[m]) * b);
    // the outward direction runs from the opposite side to this one. This corner is nearest, so that way is toward us
    const out = [o[0] - w[0], -Math.abs(DRAWN[corner][1] - DRAWN[corner ^ f.axis][1]), w[1] - o[1]];
    g.poly([q(0, 0), q(t, 0), q(t, 1), q(0, 1)], { fill: tone(out, color), stroke: look.edge, width: 1.1 });
  });
}
/** Straight lines of sight, one through every corner of the drawing. */
function sight(g, look, see, shape, k) {
  if (k <= 0) return;
  shape.forEach(([X, , Z], i) => { const a = see([X, PANE.y, Z]), b = see([X, lerp(PANE.y, 285, k), Z]); g.line([xy(a), xy(b)], i === near ? { stroke: look.iris, width: 2.4 } : { stroke: look.soft, width: 1.1, dash: [6, 5] }); });
}
/** A sheet of glass with the drawing on it. It comes down from above. */
function pane(g, look, see, k) {
  const { y, x, z } = PANE, drop = 1100 * (1 - phase(k, 0, 0.7)), P = (X, Z, Y = y) => xy(see([X, Y, Z + drop])), rim = (Y) => [P(-x, -z, Y), P(x, -z, Y), P(x, z, Y), P(-x, z, Y)], front = rim(y), back = rim(y + 9);
  g.poly(back, { stroke: look.petrol, width: 1.2, alpha: 0.7 }).poly(front, { fill: mix(look.enamel, look.petrol, 0.12), alpha: 0.36 });
  g.line([[P(-x + 24, z - 90), P(-x + 100, z - 14)], [P(-x + 24, z - 120), P(-x + 130, z - 14)]], { stroke: look.enamel, thick: 4, alpha: 0.75 });
  g.line(front.map((p, i) => [p, back[i]]), { stroke: look.petrol, width: 1.2 }).poly(front, { stroke: shade(look.petrol, -0.3), width: 1.8 });
  g.line(EDGES.map(([i, j]) => [P(DRAWN[i][0], DRAWN[i][2]), P(DRAWN[j][0], DRAWN[j][2])]), { stroke: look.jet, thick: 4.4, cap: "round" });
  const c = P(DRAWN[near][0], DRAWN[near][2]), e = P(DRAWN[near][0] + 11, DRAWN[near][2]), w = Math.abs(e[0] - c[0]); g.ellipse(c, Math.max(2.4, w), 11, { fill: look.iris, stroke: look.edge, width: 1.2 });
}
/** The two real cubes: one on the ground below your eyes, one hanging above them. They turn a little as they arrive. */
function pair(g, look, s, env) {
  const k = phase(s.pair, 0.25, 1), spin = 26 * (1 - k), [A, B] = env.tall ? [[-46, 352], [43, -352]] : [[-372, 34], [372, -20]];
  const one = (pts, [x, y], color, mark) => {
    for (const f of FACES) { const q = f.on.map((i) => pts[i]), opp = pts[f.on[0] ^ f.axis], n = [0, 1, 2].map((m) => q[0][m] - opp[m]); if (n[1] >= 0) continue; g.poly(q.map((p) => [x + p[0], y - p[2]]), { fill: tone(n, color), stroke: look.edge, width: 1.6 }); }
    if (mark) g.circle([x + pts[near][0], y - pts[near][2]], 13, { fill: look.iris, stroke: look.edge, width: 1.4 });
  };
  const from = env.tall ? 700 : 520, a = [A[0] - from * (1 - k), A[1]], low = cube(YAW - spin, PITCH), base = [0, 1, 2, 3].map((i) => low[i]), b = [B[0], B[1] - 900 * (1 - k)];
  for (const [e, y] of [[34, 5], [29, 4.4], [24, 3.8], [19, 3.2], [14, 2.6], [7, 1.6]]) g.poly(base.map((p) => [a[0] + p[0] + e, a[1] - p[2] + y]), { fill: look.shadow, alpha: 0.075 });
  one(low, a, look.petrol, true);
  g.line([[b[0], b[1] - 1500], [b[0], b[1] - 100]], { stroke: look.edge, thick: 3.4 }).line([[b[0], b[1] - 1500], [b[0], b[1] - 100]], { stroke: look.iris, thick: 2 });
  one(cube(-YAW + spin, -PITCH, -1), b, look.wood, false);
}
