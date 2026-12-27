import { clamp, lerp, rad, range, unit } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { R, aim, checker, eye } from "./parts.mjs";

// The board: six squares a side, 70 units each, centered on [0, 0]. x and y run along its edges, z is up.
const CELL = 70, N = 6, HIGH = 36, BALL = 75, mid = (i, j) => [(i + 0.5) * CELL - 210, (j + 0.5) * CELL - 210];
const A = mid(1, 4), B = mid(3, 1), SUN = [Math.cos(rad(-58)), Math.sin(rad(-58))]; // the way sunlight travels along the board
const FOOT = [0, 1].map((k) => B[k] - (SUN[k] * BALL) / Math.tan(rad(HIGH)));        // the ball stands where its shadow falls squarely on B
const HOME = { tx: B[0], ty: B[1] }, BESIDE = { tx: -105, ty: 35 }, LOW = { yaw: 56, pitch: 17 };
const flat = (s, x, y) => { const c = Math.cos(rad(s.yaw)), q = Math.sin(rad(s.yaw)); return [x * c + y * q, -x * q + y * c]; }; // from right and away on the page to the board
const cam = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
const FLOAT = 24;
/** Whether the ball stands between the Sun and a point on the board. */
const shaded = ([x, y], lift) => { const m = [x - FOOT[0], y - FOOT[1], -BALL - lift], b = m.reduce((t, v, k) => t + v * DOWN[k], 0); return b > 0 && m.reduce((t, v) => t + v * v, 0) - b * b < BALL * BALL; };
/** Where the copy lies, in words. It vanishes on dark paint in the light and on white paint in the shadow. */
const where = (s) => { const [i, j] = [s.tx, s.ty].map((v) => clamp(Math.floor((v + 210) / CELL), 0, N - 1)), dark = (i + j) % 2 === 1, dim = shaded([s.tx, s.ty], s.lift), m = mid(i, j), gone = dark !== dim && Math.hypot(s.tx - m[0], s.ty - m[1]) < 5; return `Column ${i + 1}, row ${j + 1}: ${dim ? "in the shadow" : "in full light"}, over a ${dark ? "dark" : "white"} square${gone ? ", where the copy vanishes" : ""}`; };

export default {
  ask: "How can a black square and a white square be the same gray?",
  opening: { yaw: 30, pitch: 40, lift: 0, ...HOME, hover: 0, inA: 0, inB: 0, soak: 0, out: 0, eye: 0 },
  frame: [-320, -150, 640, 370], tall: [-318, -330, 636, 560],
  title: { set: { yaw: 25, pitch: 44 }, frame: [-300, -130, 425, 362], tall: [-215, -260, 400, 460], room: [0.418, 0.043, 0.993, 0.828], at: "bl" },
  beats: [
    { say: "A ball throws its shadow across a checkerboard. Square A looks dark. Square B looks light.", at: "l", set: {}, frame: [-312, -190, 624, 420], tall: [-240, -240, 450, 450], room: [0.31, 0, 1.03, 1] },
    { say: "Pick up a copy of B and carry it out of the shadow, over to A. It seems to get darker on the way.", at: "l", set: { tx: -140, ty: -140, hover: 1 }, frame: [-250, -130, 440, 330], tall: [-225, -220, 400, 460], room: [0.385, 0, 1.045, 1] },
    { size: "l", say: "Square A and square B\nare the same gray.", at: "l", set: { ...BESIDE }, frame: [-309, -150, 292, 262], tall: [-205, -110, 160, 210], room: [0.38, -0.03, 1.085, 1.03] },
    { say: "Now lift the ball away, and its shadow goes with it. Under the shadow, B was painted white.", at: "l", set: { ...BESIDE, lift: 1100 }, frame: [-312, -205, 624, 420], tall: [-240, -240, 450, 450], room: [0.335, 0, 1.05, 1] },
    { say: "Get down low and count the light. Twelve rays land on A: eight from the Sun and four from the rest of the sky.", at: "r", set: { ...LOW, inA: 1 }, frame: [-318, -270, 560, 390], tall: [-240, -360, 440, 480] },
    { say: "The ball stops the Sun's eight on their way to B. Only the four from the sky get there.", at: "r", set: { ...LOW, inA: 1, inB: 1 }, frame: [-136, -238, 330, 300], tall: [-125, -270, 300, 350], room: [0, 0, 0.66, 1] },
    { say: "Dark paint sends back three of its twelve. White paint sends back three of its four. Your eye gets the same light from both.", at: "l", set: { ...LOW, inA: 1, inB: 1, soak: 1, out: 1, eye: 1 }, frame: [-220, -410, 460, 498], tall: [-225, -415, 440, 505], room: [0.3, 0.08, 1, 1] },
    { say: "But your brain wants to know about the paint. It finds the shadow and allows for it before you see anything. It gets the paint right, so you miss the match.", at: "r", set: { yaw: 14, pitch: 58 }, frame: [-84, -138, 350, 310], tall: [-160, -190, 330, 420], room: [-0.02, 0, 0.66, 1] },
  ],
  play: { say: "Find two places where the copy of B vanishes, one in the light and one in the shadow. Then lift the ball.", at: "l", set: { tx: -140, ty: -140 }, frame: [-280, -255, 560, 500], tall: [-245, -270, 480, 520], room: [0.31, 0.02, 1.02, 1] },
  handles: [
    { keys: ["tx", "ty"], ranges: [[-172, 172], [-172, 172]], label: ["Copy of B, along the board", "Copy of B, across the board"], from: 9, keeps: true, value: where,
      at: (s) => cam(s).p([s.tx, s.ty, s.hover * FLOAT]), drag: (p, s) => { const [x, y] = flat(s, p[0], -(p[1] + s.hover * FLOAT * Math.cos(rad(s.pitch))) / Math.sin(rad(s.pitch))); return { tx: x, ty: y }; } },
    { key: "lift", min: 0, max: 190, label: "Height of the ball above the board", from: 9, keeps: true, value: (s) => `The ball ${s.lift < 2 ? "rests on the board" : `hangs ${(s.lift / (2 * BALL)).toFixed(1)} of its own widths above the board`}, and B lies in ${shaded(B, s.lift) ? "its shadow" : "full light"}`, at: (s) => cam(s).p([...FOOT, BALL + s.lift]) },
  ],
  strip: [1, 3, 4, 7],
  draw(g, s, env) {
    const { look } = env, w = cam(s, g), pr = Math.sin(rad(s.pitch)), c = Math.cos(rad(s.yaw)), q = Math.sin(rad(s.yaw)), away = SUN[0] * q + SUN[1] * c;
    const board = checker(g, look, { yaw: s.yaw, pitch: s.pitch, n: N, cell: CELL, ball: { at: FOOT, r: BALL, lift: s.lift }, sun: { from: (Math.atan2(-away * pr, SUN[0] * c - SUN[1] * q) * 180) / Math.PI, high: HIGH } });
    const letter = (text, at, z = 0) => { const m = space(g, { yaw: s.yaw, pitch: s.pitch }); m.decal([...at, z], [1, 0, 0], [0, -1, 0], (d) => d.type(text, [0, 0], 36, { weight: 500, fill: look.jet, anchor: "middle", base: "middle" })); m.done(); };
    letter("A", A); letter("B", B);

    // the copy is one flat gray, the same number as both squares, wherever it goes. Its pen covers the hairline a browser leaves between two shapes
    const z = s.hover * FLOAT, k = CELL / 2, sheet = (x, y, h) => [[-k, -k], [k, -k], [k, k], [-k, k]].map(([a, b]) => w.p([x + a, y + b, h]));
    const depth = (p) => p[0] * q + p[1] * c, moved = Math.abs(s.tx - B[0]) + Math.abs(s.ty - B[1]) > 0.01 || z > 0.01;
    const copy = () => { if (!moved) return; const far = z / Math.tan(rad(HIGH)); if (z > 0.2) for (const e of [0.7, 1]) g.poly(sheet(s.tx + SUN[0] * far * e, s.ty + SUN[1] * far * e, 0), { fill: look.shadow, alpha: 0.16 }); g.poly(sheet(s.tx, s.ty, z), { fill: look.gray, stroke: look.gray, width: 2.6 }); letter("B", [s.tx, s.ty], z); };
    const ball = () => { const f = w.p([...FOOT, 0]), up = clamp(1 - s.lift / 60); if (up > 0) g.shadow(f, 34, 34 * pr + 4, 0.75 * up); const b = space(g, { yaw: s.yaw, pitch: s.pitch }); b.sphere({ at: [...FOOT, BALL + s.lift], r: BALL, color: look.petrol, gloss: 0.7 }); b.done(); };
    const cp = Math.cos(rad(s.pitch)), behind = depth([s.tx, s.ty]) * cp - z * pr > depth(FOOT) * cp - (BALL + s.lift) * pr; // farther from the reader than the ball
    if (behind) copy();
    if (s.inA > 0 || s.inB > 0) light(g, look, s, w, ball); else ball();
    if (!behind) copy();
  },
  notes: {
    answer: "The dark square in full light and the light square in shadow send the same amount of light to your eye, so on the page they are one gray. Your brain finds the shadow and allows for it. It reports the paint, which really is different, and you see one square as black and the other as white.",
    meet: [
      ["Snow in the shade", "Snow in a blue evening shadow can send you less light than gray pavement did at noon. It still looks white."],
      ["Paint shops", "You can tell that a test patch on a sunny wall and one in a dim corner are the same paint. A camera records two different colors."],
      ["Where it comes from", "Edward Adelson, who studies vision at MIT, published the checker shadow in 1995. His used a green cylinder in place of the ball."],
      ["Old paintings", "To paint a white cloth in shadow, a painter has to mix gray. Beginners reach for white, because white is what they see."],
    ],
    number: ["1/3", "The light left inside this shadow, compared with full light. White paint there matches dark paint in the Sun."],
    wrong: ["The eye is bad at judging grays.", "It is good at judging paint. Reading a white page as white in sunshine and in shade is far more useful than measuring the light."],
    about: { name: "Checker shadow illusion", wiki: "https://en.wikipedia.org/wiki/Checker_shadow_illusion" }, see: ["optics/simultaneous-contrast", "perception/mach-bands", "photography/tone-curve"],
  },
};

// Twelve rays aimed at each square: eight from the Sun, all in one direction, and four from the rest of the sky.
// The shadow keeps 0.33 of the light, dark paint returns 0.24 of it and light paint 0.73 (measured from the page colors), so 12 × 0.24 and 4 × 0.73 both come to 3.
const DOWN = [SUN[0] * Math.cos(rad(HIGH)), SUN[1] * Math.cos(rad(HIGH)), -Math.sin(rad(HIGH))], LONG = 1100;
const BACK = 21; // rays meet the far half of a square, so its letter stays in view
function light(g, look, s, w, ball) {
  const on = (c, x, y) => { const [a, b] = flat(s, x, y); return [c[0] + a, c[1] + b, 0]; };
  const ray = (from, to, head, tail, color, stub = 34, thick = 2.5) => {
    const a = w.p(from), b = w.p(to), L = Math.hypot(b[0] - a[0], b[1] - a[1]), t1 = clamp(head), t0 = clamp(tail) * (1 - stub / L); if (t1 <= t0 + 0.0001 || t1 <= 0) return;
    rod(g, look, [lerp(a[0], b[0], t0), lerp(a[1], b[1], t0)], [lerp(a[0], b[0], t1), lerp(a[1], b[1], t1)], color, thick);
  };
  const late = (p, i, n) => clamp(p * 1.7 - (0.7 * i) / n);
  const sun = (c, p, stop) => range(8, (i) => { const to = on(c, (i - 3.4) * 9.6, BACK), from = to.map((v, k) => v - DOWN[k] * LONG); let end = to; if (stop) { const m = from.map((v, k) => v - [...FOOT, BALL + s.lift][k]), b = m.reduce((t, v, k) => t + v * DOWN[k], 0), d = b * b - (m.reduce((t, v) => t + v * v, 0) - BALL * BALL); if (d > 0) end = from.map((v, k) => v + DOWN[k] * (-b - Math.sqrt(d))); } ray(from, end, late(p, 7 - i, 8), s.soak, look.iris, stop ? 0 : 34, 1.6); });
  const sky = (c, p, lean) => lean.forEach((x, i) => { const to = on(c, (i - 1.4) * 12, BACK), d = flat(s, x, 0), n = 700; ray([to[0] + d[0] * n, to[1] + d[1] * n, n], to, late(p, i, 4), s.soak, shade(look.petrol, 0.25)); });
  sky(A, s.inA, [-0.52, -0.32, -0.12, 0.08]); sun(A, s.inA, false);
  ball();
  sky(B, s.inB, [0.07, 0.16, 0.25, 0.34]); sun(B, s.inB, true);
  if (s.eye <= 0) return;
  const E = [46, -336 - (1 - s.eye) * 440];
  for (const [c, from] of [[A, 0], [B, 0.2]]) for (let i = 0; i < 3; i++) { const a = w.p(on(c, (i - 1) * 15, BACK)), u = unit([E[0] - a[0], E[1] - a[1]]), b = [E[0] - u[0] * R * 0.9, E[1] - u[1] * R * 0.9], t = clamp(s.out * 1.9 - 0.75 - from + 0.05 * i); if (t > 0) rod(g, look, a, [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], look.enamel, 5); }
  eye(g, look, E, R, { pose: aim(-0.12, 0.72), pupil: 0.3 });
}
// a ray of light, drawn as a thin painted rod with a point
function rod(g, look, a, b, color, thick) {
  const u = unit([b[0] - a[0], b[1] - a[1]]), n = [-u[1], u[0]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.min(thick * 3.4, L), k = thick / 2, m = [b[0] - u[0] * h, b[1] - u[1] * h], q = (p, t) => [p[0] + n[0] * t, p[1] + n[1] * t];
  g.poly([q(a, k), q(m, k), q(m, k * 2.7), b, q(m, -k * 2.7), q(m, -k), q(a, -k)], { fill: color, stroke: look.edge, width: 0.8 });
}
