import { clamp, hash, lerp, part, phase, range, smooth, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { FRONT, figure, marble, print, rolled } from "./parts.mjs";

// Centimeters. A train rolls right at 4 meters a second, so the prints of the ball fall in the gaps between the prints of the figure. A ball let go 122.6 cm above its floor lands half a second later.
const V = 400, END = 0.5, G = 981, H = (G * END * END) / 2, BALL = 6, FLASH = 0.1, SHIFT = V * END, FIG = -60;
const RAIL = 96, WHEEL = 42, ENDS = [-358, 222], ROOF = -226, SILL = -92, HEAD = -186, WINDOWS = [[-332, -236], [-208, -92], [-64, 52], [80, 196]];
const height = (t) => -BALL - H + (G * t * t) / 2;
// me: your own speed, as a share of the train's. 0 stands on the grass, 1 rides along.
const slide = (me, t) => (1 - me) * V * (t - END); // where the train was at time t, in your picture. Now is always the same, only the past moves
const past = (me, t) => -me * V * (t - END);       // the same for the grass
const IN = [-156, -214, 262, 226], WIDE = [-462, -262, 800, 400];

export default {
  ask: "On a moving train, does a dropped ball fall straight down?",
  live: true, still: 0, thumb: 3, strip: [2, 3, 5, 6],
  opening: { t: END, me: 1, plumb: 0, stairs: 0, low: 0 }, // low: the camera is close, and what is under the floor sinks into shadow
  frame: IN, tall: [-112, -232, 176, 250],
  title: { set: { me: 0 }, frame: [-366, -240, 440, 400], tall: [-236, -246, 262, 340], at: "bl" },
  beats: [
    { say: "On a train rolling through the country, hold out a ball and let go.", at: "bl", on: "night", set: { t: 0, low: 1 }, frame: IN, tall: [-112, -232, 176, 250] },
    { say: "It falls straight down and lands below the hand. A pale print marks every tenth of a second.", at: "br", on: "night", set: { low: 1 }, frame: [-130, -160, 204, 172], tall: [-98, -190, 146, 204] },
    { say: "Seen from the grass,\nthe same ball falls in a curve.", size: "l", at: "tl", set: { me: 0 }, frame: [-462, -250, 800, 366], tall: [-286, -250, 320, 400], room: [0, 0.255, 1, 1] },
    { say: "The train carries the hand to the right, 40 centimeters between one print and the next. At every print the ball is right below the hand.", at: "br", on: "night", set: { me: 0, plumb: 1, low: 1 }, frame: [-268, -176, 290, 186], tall: [-218, -232, 234, 250] },
    { say: "The ball was already moving with the train when the hand let go, and nothing takes that away. So every step to the right is the same. Only the drops grow.", at: "bl", on: "night", set: { me: 0, stairs: 1, low: 1 }, frame: [-188, -142, 172, 148], tall: [-212, -202, 226, 214] },
    { say: "Ride along again and the curve closes into a line. In your picture the train stands still, and the trees do the moving.", at: "br", set: {}, frame: [-470, -262, 800, 400], tall: [-150, -262, 300, 392] },
    { say: "Run beside the train at half its speed, and the curve is half as wide. The path depends on what you measure it from: straight from the train, curved from the grass. Both are true.", at: "bl", on: "night", set: { me: 0.5, low: 1 }, frame: [-236, -206, 380, 222], tall: [-178, -264, 250, 300] },
  ],
  play: { say: "Drag the first print to change your own speed. Find the speed that makes the ball fall straight, then the ones that bend its path backward.", at: "bl", set: { me: 0.15, low: 0 }, frame: [-420, -250, 740, 380], tall: [-222, -270, 380, 430] },
  buttons: [{ name: "drop", label: "Drop it slowly", from: 8, lasts: 2.7 }],
  handles: [{ key: "me", min: 0, max: 1.75, label: "Your speed, next to the speed of the train", from: 8, keeps: true,
    value: (s) => { const cm = Math.round((1 - s.me) * SHIFT); return `${s.me < 0.02 ? "You stand still" : `You move at ${((s.me * V) / 100).toFixed(1)} meters a second`}, the train moves at ${V / 100}. The ball ${Math.abs(cm) < 3 ? "falls straight down" : `drifts ${Math.abs(cm)} centimeters to the ${cm > 0 ? "right" : "left"}`}`; }, at: (s) => [slide(s.me, 0), height(0)], drag: (p) => 1 + p[0] / SHIFT }],
  draw(g, s, env) {
    const { look } = env, t = clock(s, env), x = slide(s.me, t), land = past(s.me, t), view = env.view, flashes = range(5, (i) => i * FLASH).filter((u) => u < t - 1e-6);
    country(g, look, s, land, flashes, t, view);
    coach(g, look, x, t, view);
    // the hand and its owner, caught at every flash
    const pale = mix(look.sea, look.cream, 0.42), far = clamp(Math.abs(1 - s.me) * 7);
    if (far > 0.01) flashes.forEach((u, i) => ghost(g, look, FIG + slide(s.me, u), mix(pale, look.cream, 0.5 - i * 0.11), far));
    if (s.plumb > 0) flashes.forEach((u, i) => { const k = phase(s.plumb, 0.35 + i * 0.09, 0.62 + i * 0.09), X = slide(s.me, u), y0 = height(0) - 9; if (k > 0 && height(u) - y0 > 14) g.line([[X, y0], [X, lerp(y0, height(u) - BALL, k)]], { stroke: look.edge, width: 1.3, dash: [4, 4] }); });
    const w = space(g, { ...FRONT, at: [x + FIG, 0] }); g.shadow([x + FIG + 2, 0.6], 26, 3, 0.34).shadow([x, 0.4], 6 + 5 * (t / END), 1.8, 0.1 + 0.3 * (t / END));
    figure(w, look, { armR: { swing: 99.5, bend: 8, out: 2 }, armL: { swing: -4, bend: 12 }, legL: { swing: 6, bend: 4 }, legR: { swing: -4, bend: 3 }, nod: 14, color: mix(look.sea, look.cream, 0.12) }); w.done();
    if (s.stairs > 0) stairs(g, look, s, t);
    flashes.forEach((u) => print(g, look, [slide(s.me, u), height(u)], { r: BALL, turn: rolled(0), alpha: 0.96 }));
    marble(g, look, { at: [x, height(t)], r: BALL });
    front(g, look, x, t, view, land);
    if (s.low > 0) g.rect(view[0] - 4, 10, view[2] - view[0] + 8, Math.max(view[3], 11) - 6, { fill: g.linear([0, 10], [0, 42], [[0, alpha(look.night, 0)], [1, look.night]]), alpha: s.low });
  },
  notes: {
    answer: "For you on the train, yes, if it runs straight ahead at a steady speed. For someone standing beside the track, the same ball falls in a curve, because it keeps the train's sideways speed while it drops. Neither of you is wrong. A path is always measured from something, and you two measure from different things. What you measure from is called your reference frame.",
    meet: [["The Earth itself", "At the equator the ground carries you east at about 465 meters a second. You don't notice, because the air and everything around you go along."], ["The next train", "When the train beside yours pulls out of a station, it can feel as if you are the one moving. Your eyes took the other train for the thing that stands still."], ["Refueling in the air", "Two planes flying hundreds of kilometers an hour can join up gently, because next to each other they hardly move."]],
    number: ["2 m", "How far this ball moves sideways while it falls, seen from the grass. Seen from the train it is zero."],
    wrong: ["A ball dropped on a moving train lands behind you.", "On a straight track at a steady speed it lands right below your hand. It only drifts back if the train speeds up while the ball is in the air."],
    about: { name: "Frame of reference", wiki: "https://en.wikipedia.org/wiki/Frame_of_reference" }, see: ["motion/inertia", "motion/free-fall", "spaceflight/orbit"],
  },
};
/** Time since the hand let go. After the button: back to the start, then forward at a third of the real speed. */
function clock(s, env) {
  const d = env.since.drop ?? Infinity; if (!env.hands || !(d < 60)) return s.t;
  return d < 0.7 ? END * (1 - smooth(d / 0.7)) : clamp((d - 1.1) / 3, 0, END);
}
const TREES = [[-560, 150, 0], [-452, 96, 1], [-300, 128, 0], [-122, 170, 0], [22, 104, 1], [196, 150, 0], [336, 178, 0], [452, 110, 1], [604, 160, 0], [760, 140, 0], [900, 170, 1]];
/** Fields, a hedge and trees beyond the track. In your picture they stay put, or leave prints of their own. */
function country(g, look, s, land, flashes, t, [x0, y0, x1, y1]) {
  const base = -18, far = land * 0.12, ridge = (y, h, k, m, c) => g.poly([[x0 - 4, y1 + 4], ...range(71, (i) => { const x = lerp(x0 - 4, x1 + 4, i / 70), q = x - land * m; return [x, y - h * (0.5 + 0.5 * Math.sin(q * k) * Math.cos(q * k * 0.37 + 1))]; }), [x1 + 4, y1 + 4]], { fill: c });
  ridge(-70, 62, 0.0082, 0.12, mix(look.ground, look.sea, 0.32)); ridge(-34, 34, 0.0127, 0.3, mix(look.ground, look.ink, 0.13));
  g.rect(x0 - 4, base, x1 - x0 + 8, y1 - base + 4, { fill: g.linear([0, base], [0, RAIL + 30], [[0, mix(look.ground, look.ink, 0.24)], [1, mix(look.ground, look.ink, 0.1)]]) });
  const smear = clamp(s.me * 7), one = (x, h, kind, c, a) => { const y = base + 6; if (x < x0 - 60 || x > x1 + 60) return; if (kind) { g.with({ alpha: a }, () => g.rect(x - 2.4, y - h * 0.45, 4.8, h * 0.45, { fill: shade(c, -0.35) }).ellipse([x, y - h * 0.66], h * 0.32, h * 0.36, { fill: c })); } else g.with({ alpha: a }, () => g.rect(x - 2, y - 14, 4, 14, { fill: shade(c, -0.35) }).poly(leaf(x, y - 8, h), { fill: c })); };
  const deep = mix(look.ground, look.ink, 0.66);
  for (const [x, h, kind] of TREES) {
    if (smear > 0.01) flashes.forEach((u, i) => one(x + past(s.me, u), h, kind, mix(look.ground, look.ink, 0.2 + i * 0.05), smear));
  }
  for (const [x, h, kind] of TREES) { one(x + land, h, kind, deep, 1); const X = x + land, y = base + 6; if (X > x0 - 60 && X < x1 + 60) kind ? g.ellipse([X - h * 0.09, y - h * 0.76], h * 0.17, h * 0.19, { fill: mix(look.ground, look.ink, 0.5) }) : g.poly(leaf(X - h * 0.035, y - 14, h * 0.86, 0.5), { fill: mix(look.ground, look.ink, 0.5) }); }
}
const leaf = (x, y, h, k = 1) => [...range(17, (i) => { const u = i / 16; return [x - h * 0.13 * k * Math.sin(Math.PI * u ** 0.7) ** 0.8, y - h * u]; }), ...range(17, (i) => { const u = 1 - i / 16; return [x + h * 0.13 * k * Math.sin(Math.PI * u ** 0.7) ** 0.8, y - h * u]; })];
/** The coach, cut open along its length: the far wall with its windows, benches, a rack and hanging straps. */
function coach(g, look, x, t, view) {
  const [a, b] = ENDS, wood = look.wood, wall = mix(look.cream, look.wood, 0.16), panel = mix(wood, look.cream, 0.12);
  g.with({ at: [x, 0] }, () => {
    const holes = WINDOWS.map(([p, q]) => round(p, HEAD, q, SILL, 9));
    g.poly(holes, { fill: look.glint, alpha: 0.42 });
    g.poly([[[a, ROOF], [b, ROOF], [b, -8], [a, -8]], ...holes.map((h) => [...h].reverse())], { fill: g.linear([0, ROOF], [0, 0], [[0, shade(wall, -0.16)], [0.2, wall], [1, wall]]), rule: "evenodd" });
    // boards below the windows
    g.rect(a, -78, b - a, 70, { fill: g.linear([0, -78], [0, -8], [[0, panel], [1, shade(panel, -0.12)]]) }).line(range(Math.floor((b - a) / 14.5) + 1, (i) => [[a + i * 14.5, -76], [a + i * 14.5, -9]]), { stroke: shade(wood, -0.38), width: 0.8, alpha: 0.7 });
    g.rect(a, -83, b - a, 6, { fill: shade(wood, -0.2), stroke: look.edge, width: 0.9 }).line([[a, -82.2], [b, -82.2]], { stroke: shade(wood, 0.6), width: 1, alpha: 0.7 }).rect(a, -14, b - a, 7, { fill: shade(wood, -0.32), stroke: look.edge, width: 0.8 });
    for (const [p, q] of WINDOWS) { const rim = round(p, HEAD, q, SILL, 9); g.line([...rim, rim[0]], { stroke: shade(wood, -0.28), thick: 5 }).line([...rim, rim[0]], { stroke: shade(wood, 0.12), thick: 2.4 }).line([[p + 1, HEAD + 27], [q - 1, HEAD + 27]], { stroke: shade(wood, -0.2), thick: 3 }); const o = round(p - 2.6, HEAD - 2.6, q + 2.6, SILL + 2.6, 11), n = round(p + 2.6, HEAD + 2.6, q - 2.6, SILL - 2.6, 7); g.line([[...o, o[0]], [...n, n[0]]], { stroke: look.edge, width: 1 }); g.line([[p + 12, SILL - 12], [p + 40, HEAD + 38]], { stroke: look.glint, thick: 3.4, alpha: 0.5, cap: "round" }); }
    // floor boards, seen a little from above
    g.rect(a, -8, b - a, 17, { fill: g.linear([0, -8], [0, 9], [[0, shade(wood, -0.24)], [1, shade(wood, 0.05)]]) }).line([-4.4, 0, 4.6].map((y) => [[a, y], [b, y]]), { stroke: shade(wood, -0.52), width: 0.9 });
    for (const [p, way] of [[a + 10, 1], [b - 10, -1]]) bench(g, look, p, way);
    // the rail along the ceiling, with straps that hang straight because the train neither speeds up nor slows
    g.line([[a, -206], [b, -206]], { stroke: look.edge, thick: 3.6 }).line([[a, -206.6], [b, -206.6]], { stroke: shade(look.brass, 0.25), thick: 2.2 });
    for (let k = 0; k < 8; k++) { const X = -316 + k * 72; g.line([[X, -206], [X, -191]], { stroke: look.edge, thick: 3 }).line([[X, -206], [X, -191]], { stroke: shade(wood, -0.45), thick: 1.9 }).circle([X, -184.5], 6, { stroke: look.edge, thick: 2.6 }).circle([X, -184.5], 6, { stroke: look.cream, thick: 1.6 }); }
  });
}
function bench(g, look, p, way) {
  const X = (k) => p + way * k, cloth = mix(look.sea, look.night, 0.35), o = { stroke: look.edge, width: 1.1 };
  g.poly([[X(6), -40], [X(56), -40], [X(56), -4], [X(6), -4]], { fill: shade(look.wood, -0.34), ...o });
  g.poly([[X(0), -112], [X(9), -112], [X(16), -44], [X(6), -4], [X(0), -4]], { fill: shade(look.wood, -0.14), ...o });
  g.poly([[X(9), -106], [X(14), -108], [X(24), -60], [X(23), -50], [X(15), -50]], { fill: cloth, ...o }).poly([[X(14), -52], [X(56), -54], [X(60), -49], [X(59), -42], [X(54), -39], [X(14), -39]], { fill: cloth, ...o }).line([[X(18), -50], [X(56), -51.6]], { stroke: shade(cloth, 0.5), width: 1.4, alpha: 0.8 });
}
const round = (x0, y0, x1, y1, r) => [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]].flatMap(([x, y, a]) => range(7, (i) => { const q = ((a + i * 15) * Math.PI) / 180; return [x + r * Math.cos(q), y + r * Math.sin(q)]; }));
/** What stands nearest to you: the cut roof, floor and end walls, then wheels, rails and the bank. */
function front(g, look, x, t, [x0, y0, x1, y1], land) {
  const [a, b] = ENDS, paint = shade(mix(look.night, look.sea, 0.2), 0.02), o = { fill: paint, stroke: look.edge, width: 1.4 };
  // track: a bed of stones, sleepers seen from their ends, and one rail
  g.rect(x0 - 4, RAIL + 8, x1 - x0 + 8, y1 - RAIL, { fill: mix(look.ground, look.ink, 0.16) });
  // stones under the rail, and tufts of grass. They belong to the ground, so they move when it does
  for (let i = Math.floor((x0 - land) / 9) - 1; i < (x1 - land) / 9 + 1; i++) { const c = i * 9 + land; g.ellipse([c + hash(i, 1) * 5, RAIL + 9 + hash(i, 2) * 7], 4 + hash(i, 3) * 3, 2.6 + hash(i, 4) * 1.6, { fill: mix(look.steel, look.cream, hash(i, 5) * 0.5), stroke: look.edge, width: 0.8 }); if (i % 7 === 0) g.line(range(5, (k) => [[c + k * 2.4, RAIL + 34 + hash(i, 6) * 60], [c + k * 2.4 + (k - 2) * 1.8, RAIL + 24 + hash(i, 6) * 60 - hash(i + k, 7) * 5]]), { stroke: mix(look.ground, look.ink, 0.5), width: 1.2 }); }
  g.with({ at: [x, 0] }, () => {
    g.rect(a - 6, 9, b - a + 12, 15, o).line([[a - 5, 11], [b + 5, 11]], { stroke: shade(paint, 0.4), width: 1.2, alpha: 0.7 }).poly([[a + 70, 24], [b - 70, 24], [b - 96, 40], [a + 96, 40]], { fill: shade(paint, -0.2), stroke: look.edge, width: 1.2 });
    for (const [p, q] of [[a - 6, a], [b, b + 6]]) { g.rect(p, ROOF, q - p, -ROOF + 9, { fill: look.cream, stroke: look.edge, width: 1.3 }).hatch([[p, ROOF], [q, ROOF], [q, 9], [p, 9]], { gap: 4, slope: 1, stroke: look.edge, width: 0.8, alpha: 0.55 }); }
    const top = (h) => [...range(9, (i) => { const u = (i / 8) * (Math.PI / 2); return [a - 14 + 26 * (1 - Math.cos(u)), ROOF - h * Math.sin(u)]; }), ...range(9, (i) => { const u = (1 - i / 8) * (Math.PI / 2); return [b + 14 - 26 * (1 - Math.cos(u)), ROOF - h * Math.sin(u)]; })];
    g.poly([...top(17)], o).line(top(17).slice(6, 12), { stroke: shade(paint, 0.6), width: 1.4, alpha: 0.8 });
    for (const c of [a + 78, a + 176, b - 176, b - 78]) wheel(g, look, [c, RAIL - WHEEL], (x + 0) / 1, t);
    for (const c of [a + 127, b - 127]) g.poly([[c - 62, 34], [c + 62, 34], [c + 54, 50], [c + 20, 58], [c - 20, 58], [c - 54, 50]], { fill: shade(paint, 0.08), stroke: look.edge, width: 1.3 }).line(range(5, (i) => range(15, (j) => [c - 14 + i * 0.2 + j * 2, 44 + i * 2.2 - Math.sin((j / 14) * Math.PI) * -3])), { stroke: shade(look.steel, 0.2), width: 1.3 });
    for (const [p, w] of [[a - 6, -1], [b + 6, 1]]) g.rect(Math.min(p, p + w * 14), 14, 14, 5, { fill: look.steel, stroke: look.edge, width: 1.1 }).rect(p + w * 14 - 2, 8, 4, 17, { fill: look.steel, stroke: look.edge, width: 1.1 });
  });
  g.rect(x0 - 4, RAIL, x1 - x0 + 8, 5, { fill: g.linear([0, RAIL], [0, RAIL + 5], [[0, shade(look.steel, 0.6)], [0.3, look.steel], [1, shade(look.steel, -0.4)]]), stroke: look.edge, width: 1.1 });
}
function wheel(g, look, c, _x, t) {
  const turn = (V * (t - END)) / WHEEL, r = WHEEL;
  g.circle([c[0], c[1]], r + 1.5, { fill: shade(look.steel, -0.3), stroke: look.edge, width: 1.3 }).circle(c, r - 5, { fill: shade(look.night, 0.06), stroke: look.edge, width: 1 });
  g.line(range(9, (i) => { const q = turn + (i / 9) * TAU; return [[c[0] + 7 * Math.cos(q), c[1] + 7 * Math.sin(q)], [c[0] + (r - 5) * Math.cos(q), c[1] + (r - 5) * Math.sin(q)]]; }), { stroke: look.steel, thick: 4.2 });
  g.circle(c, 9, { fill: shade(look.steel, 0.1), stroke: look.edge, width: 1.1 }).circle(c, 3.4, { fill: look.brass, stroke: look.edge, width: 0.9 });
}
/** The figure as a flat pale print, the way Marey drew walkers from his photographs. The same parts as the solid one, in the same places. */
function ghost(g, look, x, color, a) {
  const line = shade(color, -0.42), leg = (h, k, f) => [[h, k, 10.4], [k, f, 6.4]], limbs = [...leg([4, -72], [5, -43], [5.4, -7]), ...leg([0, -72], [-3, -38], [-6.6, -3]), [[0, -122], [27, -126.6], 8.6], [[27, -126.6], [50, -134], 6.4], [[0, -140], [0, -128], 6]];
  const rounds = [[4, -150, 9.4, 11.4], [0, -85.5, 12.6, 10.6], [10.6, -4.2, 11.6, 3.2], [-1.6, 0.2, 11.8, 3.4], [58.6, -136.4, 8, 3]], chest = [[-13.6, -128], [-12, -134], [0, -135.6], [12, -134], [14, -128], [8, -96], [-8, -96]];
  g.with({ at: [x, 0], alpha: a }, () => {
    for (const [c, k] of [[line, 2.2 * g.px], [color, 0]]) {
      for (const [p, q, w] of limbs) g.line([p, q], { stroke: c, thick: w + k, cap: "round" });
      for (const [X, Y, rx, ry] of rounds) g.ellipse([X, Y], rx + k / 2, ry + k / 2, { fill: c }, Y < -130 && X > 50 ? -0.26 : 0);
      g.poly(chest, { fill: c, stroke: c, thick: 3 + k, join: "round" });
    }
    for (const [X, Y, r] of [[0, -122, 5], [27, -126.6, 3.6], [0, -73.5, 5.4], [-3, -38, 4.2]]) g.circle([X, Y], r, { stroke: line, width: 0.9, alpha: 0.4 });
  });
}
/** Every step to the right is the train's own. Every drop is gravity's, and they grow as 1, 3, 5, 7, 9. */
function stairs(g, look, s, t) {
  range(5).forEach((i) => { const u = i * FLASH, a = [slide(s.me, u), height(u)], b = [slide(s.me, u + FLASH), height(Math.min(t, u + FLASH))], k = phase(s.stairs, 0.3 + i * 0.1, 0.45 + i * 0.1), d = phase(s.stairs, 0.42 + i * 0.1, 0.6 + i * 0.1); if (u + FLASH > t + 1e-6) return;
    if (k > 0.02) g.line([a, [lerp(a[0], b[0], k), a[1]]], { stroke: shade(look.brass, -0.3), thick: 2.2, cap: "butt" });
    if (d > 0.02) g.line([[b[0], a[1] - 1.1], [b[0], lerp(a[1], b[1], d)]], { stroke: look.edge, thick: 2.2, cap: "butt" }); });
}
