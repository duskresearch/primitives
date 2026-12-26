import { P, add, clamp, cubic, dist, lerp, phase, polar, rad, range, smooth, sub } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { eye, eyeAt, fan, flame, flatMirror, into, light, lit, mirrorAt, ray, slab, trace, wall } from "./parts.mjs";

// Two mirrors at 45 degrees. Every ray is traced from the lamp, over the wall, down the tube and through the eye to its retina.
// W: half the inside of the tube. TOP: how high the upper mirror hangs. The wall ends below that, and above the eye's own line of sight.
const W = 58, TOP = -262, WALL = -150, LONG = 1.2, DOWN = Math.PI / 2; // on a phone the tube is LONG times as long
/** Where everything stands. A phone gets the same scene with its parts closer together. */
function place(s, tall) {
  const lampX = tall ? -268 : -335, eyeX = tall ? lerp(240, 180, smooth(s.ghost)) : 330, k = tall ? 0.6 : 0.7, rise = s.rise * (tall ? lerp(LONG, 0.95, smooth(s.ghost)) : 1), y2 = TOP + rise, tip = rad(s.tip);
  const M1 = mirrorAt({ at: [0, TOP], face: rad(135) + tip, half: 75 }), M2 = mirrorAt({ at: [0, y2], in: DOWN, out: 0, half: 75 });
  const E = eyeAt({ at: [eyeX, y2], dir: Math.PI, k, sees: eyeX - 132 * k + rise - lampX, pupil: 5 });
  const bricks = tall ? [-172, -104] : [-204, -118], fire = [lampX + 1, TOP + 4], stop = { does: "stop" };
  const faces = [wall([bricks[0], 900], [bricks[0], WALL], stop), wall([bricks[0], WALL], [bricks[1], WALL], stop), wall([bricks[1], WALL], [bricks[1], 900], stop)];
  const tube = [[[-W, TOP + W], [-W, y2 + W]], [[W, TOP - W], [W, y2 - W]], [[-W, y2 + W], [W, y2 + W]], [[-W, TOP - W], [W, TOP - W]]].map(([a, b]) => wall(a, b, stop));
  const ghost = [rise + eyeX, TOP], back = rise + sub(E.pupil, [0, y2])[0]; // the eye with the two turns undone: as far up as the tube is long, and as far back
  const big = tall ? 0.89 : 1; return { lampX, big, head: TOP - 72 * big, foot: TOP + 66 * big, eyeX, k, rise, y2, M1, M2, E, bricks, fire, walls: faces, tube, ghost, pupil: [back, TOP] };
}
/** Whether any of the light still lands at the back of the eye. */
const seen = (s, env) => { const A = place(s, env?.tall), far1 = dist(A.fire, A.M1.at), wide = Math.atan2(W - 3, far1 + A.rise + W), aim = Math.atan2(TOP - A.fire[1], -A.fire[0]); return fan(A.fire, aim - wide, aim + wide, 61, [A.M1, A.M2, A.E, A.tube, A.walls], { far: 1500 }).some((p) => p.end === "screen") ? "the light reaches your eye" : "the light misses your eye"; };
/** A large line in rows that hold together, so a phone gives it the full width. The spaces after the longest row keep it clear of the marks at the page's edge. */
const rows = (...r) => r.map((s) => s.replaceAll(" ", "\u00a0")).join("\n");

export default {
  ask: "How do two mirrors let you see over a wall?",
  live: true, still: 1.2,
  opening: { rise: 470, tip: 0, tube: 1, one: 1, eye: 1, go: 3, open: 0, arm: 0, turn: 0, pic: 0, ghost: 0, peek: 0 },
  frame: [-430, -400, 850, 720], tall: [-330, -400, 640, 850],
  title: { set: {}, room: [0.2, 0.07, 1, 0.93], frame: [-425, -375, 860, 690], tall: [-326, -372, 640, 780] },
  beats: [
    { say: "A lamp burns on the far side of a wall. Light travels in straight lines, so what clears the wall passes over your head.", at: "l", set: { tube: 0, one: 0, open: 1, go: 0 }, frame: [-430, -400, 850, 720], tall: [-330, -400, 640, 850] },
    { say: "Hang a mirror up there, tilted at 45 degrees. Light leaves a mirror at the angle it arrived, so it turns a square corner and heads straight down.", at: "r", set: { tube: 0, turn: 1, go: 1.7 }, frame: [-150, -368, 280, 270], tall: [-120, -352, 236, 320] },
    { say: "One mirror is not enough. On its way down, the picture of the lamp is lying on its side.", at: "r", set: { tube: 0, pic: 1, go: 1.86 }, frame: [-400, -372, 480, 446], tall: [-318, -432, 390, 560] },
    { say: "A second mirror, tilted the same way, turns the light level again. The picture stands back up, and lands in your eye.", at: "br", set: { pic: 2, rise: 340 }, frame: [-92, -14, 400, 178], tall: [-66, 20, 256, 300] },
    { say: rows("Look in at the bottom,  ", "and you are looking", "over the wall."), size: "l", at: "r", set: { peek: 1, pic: 2, rise: 340 }, frame: [-122, TOP + 340 - 150, 300, 300], tall: [-96, TOP + 340 - 170, 220, 340] },
    { say: "The second turn undoes the first, so light reaches your eye heading the way it was heading above the wall. You see what an eye up here would see.", at: "bl", set: { ghost: 1, pic: 2, rise: 340 }, frame: [-400, -420, 1130, 620], tall: [-288, -400, 820, 700] },
  ],
  play: { say: "Stretch the tube, and the light still finds your eye. Then find the smallest tip of the top mirror that makes it miss.", at: "l", set: { rise: 440, ghost: 0, pic: 0, arm: 1 }, frame: [-400, -420, 840, 800], tall: [-326, -420, 640, 900] },
  handles: [
    { key: "rise", min: 330, max: 560, label: "Length of the tube", from: 7, value: (s, env) => `The mirrors are ${Math.round(s.rise / 10)} cm apart, and ${seen(s, env)}`, at: (s, env) => [0, TOP + s.rise * (env.tall ? LONG : 1) + W + 34], drag: (p, s, env) => (p[1] - TOP - W - 34) / (env.tall ? LONG : 1) },
    { key: "tip", min: -12, max: 12, label: "Tilt of the top mirror, in degrees away from 45", from: 7, value: (s, env) => `The top mirror is tilted ${+(45 + s.tip).toFixed(1)} degrees, and ${seen(s, env)}`, at: (s) => polar(176, rad(-45 + s.tip), [0, TOP]) },
  ],
  thumb: 0, strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const { look, view, t, tall } = env, A = place(s, tall), { M1, M2, E, y2, fire } = A, far1 = dist(fire, M1.at), at2 = far1 + A.rise;
    // the mirror hangs down from the top of the page, the tube rises from the bottom, and the light waits until they are in place
    const up = (1 - smooth(clamp(s.one / 0.6))) * (view[1] - TOP - 130), down = (1 - smooth(clamp(s.tube / 0.72))) * (view[3] - TOP + 110);
    const go = Math.min(s.go * phase(s.one, 0.35, 1), 1.86 + 1.14 * phase(s.tube, 0.7, 1)), on = go < 1 ? go * far1 : go < 2 ? far1 + (go - 1) * A.rise : at2 + (go - 2) * 1500;
    const open = smooth(clamp(s.peek)), tubed = s.tube > 0, pic = s.pic;
    if (open < 0.999) {
      // ---- behind the light
      bricks(g, look, A, view);
      bracket(g, look, A);
      lantern(g, look, [A.lampX, TOP], A.big, { t });
      if (tubed) g.with({ at: [0, down] }, () => inside(g, look, A));
      eye(g, look, E, { part: "back" });
      if (s.ghost > 0) { // it leaves the real eye and travels to where the two turns are undone
        const k = phase(s.ghost, 0.5, 1), q = P(E.at, A.ghost, k), G = eyeAt({ at: [q[0] + 90 * Math.sin(Math.PI * k), q[1]], dir: Math.PI, k: A.k, sees: 999, pupil: 5 });
        g.with({ alpha: 0.5 * clamp(k * 5) }, () => { eye(g, look, G, { part: "back" }); eye(g, look, G, { part: "front" }); });
      }

      // ---- the light
      const mirrors = [s.one > 0.02 ? M1 : [], tubed ? M2 : [], E, s.tube > 0.72 ? A.tube : [], A.walls];
      const wide = Math.atan2(W - 3, at2 + W), aim = Math.atan2(TOP - fire[1], -fire[0]);
      if (s.open > 0) { // every way the lamp shines, opening out from the one beam: the wall cuts a shadow, and the eye sits in it
        const k = phase(s.open, 0.22, 1), hung = wall(...M1.ends.map((q) => add(q, [0, up])), { does: "stop" }), rays = fan(fire, lerp(aim - wide, rad(-21), k), lerp(aim + wide, rad(52), k), 73, [hung, A.walls], { far: 1500 }); light(g, look, rays, { strength: 0.62 * phase(s.open, 0.06, 0.4), lines: 0.3 });
        const hit = phase(s.open, 0.4, 0.9);
        g.with({ blend: "screen" }, () => { const [x0, x1] = A.bricks; g.poly([[x0, WALL + 2], [x0 - 9, WALL + 2], [x0 - 9, WALL + 330], [x0, WALL + 330]], { fill: g.linear([0, WALL], [0, WALL + 330], [[0, alpha(look.light, 0.5 * hit)], [1, alpha(look.light, 0)]]) }).line([[x0 - 6, WALL - 13], [x1 + 6, WALL - 13]], { stroke: look.light, thick: 3, alpha: 0.7 * hit }); });
      }
      const only = 1 - 0.72 * clamp(pic), slim = lerp(1, 0.66, clamp(pic - 1));
      if (on > 0 && s.one > 0) light(g, look, fan(fire, aim - wide * slim, aim + wide * slim, 19, mirrors, { far: tubed ? 150 : 900 }), { reach: on, strength: 0.95 * only, lines: 0.3, halo: 74 });
      if (pic > 0) { // one thin ray from the top of the lamp and one from its foot, both on their way to the middle of the pupil
        const ends = [[A.head, look.enamel], [A.foot, look.glass]].map(([y, c]) => ({ c, path: trace([A.lampX, y], sub(A.pupil, [A.lampX, y]), mirrors, { far: 500 }) }));
        for (const { c, path } of ends) ray(g, look, path, { color: c, reach: on * phase(pic, 0, 0.6), strength: clamp(pic * 4), width: 2.2, heads: false });
        // the picture they carry: it sets out from the lamp, lies down at the first mirror and stands up at the second
        const near = lerp(A.lampX, -W - 56, phase(pic, 0, 0.6)), drop = lerp(TOP + 40, TOP + A.rise * 0.47, phase(pic, 0.5, 1)), out = lerp(20, W + 13, phase(pic, 1.45, 2));
        for (const [x, y, rot, gone, show] of [[near, TOP, 0, near, clamp(pic * 6)], [0, drop, -DOWN, drop - TOP, phase(pic, 0.5, 0.75)], [out, y2, 0, A.rise + out, phase(pic, 1.45, 1.75)]]) if (show > 0) lantern(g, look, [x, y], (A.big * (A.pupil[0] - gone)) / (A.pupil[0] - A.lampX), { t, rot, alpha: show * 0.96, glow: 0.35 });
        if (s.ghost > 0) for (const { c, path } of ends) g.line([path[1], P(path[1], A.pupil, phase(s.ghost, 0.7, 1))], { stroke: c, width: 1.8, dash: [7, 6], alpha: 0.9 * clamp(s.ghost * 6 - 4) });
      }

      // ---- metal, glass and flesh
      if (s.one > 0) g.with({ at: [0, up] }, () => { if (s.arm > 0) lever(g, look, s); flatMirror(g, look, M1, { glow: clamp((on - far1) / 60) * 0.8, deep: 26, wide: 48 }); });
      if (tubed) g.with({ at: [0, down] }, () => { flatMirror(g, look, M2, { glow: clamp((on - at2) / 60) * 0.8 * clamp(2.6 - Math.abs(s.tip)), deep: 26, wide: 80 }); shell(g, look, A); });
      eye(g, look, E, { part: "front" });
      if (s.turn > 0) corner(g, look, s.turn, env);
    }
    if (open > 0) { // what the eye sees opens out of its pupil, and closes back into it
      const [x0, y0, x1, y1] = view, c = P(E.pupil, [(x0 + x1) / 2, (y0 + y1) / 2], open), r = Math.hypot(x1 - x0, y1 - y0) * (0.004 + 0.52 * open ** 1.4);
      if (open > 0.999) tunnel(g, look, A, env); else { g.circle(c, r + 9 * g.px, { fill: look.edge }).with({ clip: range(97, (i) => polar(r, (i / 96) * 2 * Math.PI, c)) }, () => { g.flood(look.ground); const m = lerp(0.16, 1, open), q = [28, y2], to = P(E.pupil, q, open); g.with({ at: [to[0] - q[0] * m, to[1] - q[1] * m], scale: m }, () => tunnel(g, look, A, env)); }); g.circle(c, r + 2 * g.px, { stroke: look.bone, width: 3 }); }
    }
  },
  notes: {
    answer: "The top mirror, tilted at 45 degrees, catches light passing over the wall and turns it straight down. The bottom mirror has the same tilt, so it turns the light level again. The two turns cancel. Light enters your eye in the direction it was traveling above the wall, so you see what an eye up there would see.",
    meet: [
      ["Trenches, 1915", "Soldiers in the First World War looked over the top through a wooden box with a mirror at each end."],
      ["Submarines", "A long thin tube shows only a tiny window at the far end. Lenses along the tube widen the view, and prisms take the place of the mirrors."],
      ["Tanks", "The crew looks out through thick blocks of glass with slanted ends. Light goes in high and comes out low, and there is no open hole in the armor."],
      ["Parades and golf", "Cardboard periscopes let people at the back of a crowd see over everyone in front."],
    ],
    number: ["45°", "The tilt of each mirror. Light arrives 45 degrees from the mirror and leaves 45 degrees from it, which adds up to a square corner."],
    wrong: ["Mirrors flip things, so a periscope must show the world upside down.", "One mirror does turn the picture. The second, tilted the same way, turns it back by the same amount, so you see it upright and can read the signs."],
    about: { name: "Periscope", wiki: "https://en.wikipedia.org/wiki/Periscope" }, see: ["optics/reflection", "optics/retroreflector", "optics/eye"],
  },
};

// ---- The scene
/** A lantern with four panes, a flame inside and a number on the glass. The middle of its light is at `at`. */
function lantern(g, look, at, k, { t = 0, rot = 0, alpha: a = 1, glow = 1, num = 0 } = {}) {
  if (glow) g.glow(at, 250 * k * (0.4 + 0.6 * glow), look.light, 0.34 * glow * a).glow(at, 90 * k, look.light, 0.4 * a);
  g.with({ at, rot, scale: k, alpha: a }, () => {
    const roof = shade(look.iron, -0.06), pane = (x0, x1, y0, y1, m) => { const s0 = lerp(1, 0.66, y0), s1 = lerp(1, 0.66, y1); return [[x0 * s0, -34 + 74 * y0], [x1 * s0, -34 + 74 * y0], [x1 * s1, -34 + 74 * y1], [x0 * s1, -34 + 74 * y1]]; };
    g.poly(pane(-37, 37, 0, 1), { fill: mix(look.enamel, look.edge, 0.62) });
    g.poly(pane(-37, 37, 0, 1), { fill: g.radial([0, 0], 48, [[0, alpha(look.light, 0.95)], [0.45, alpha(mix(look.light, look.enamel, 0.3), 0.75)], [1, alpha(mix(look.light, look.enamel, 0.55), 0.35)]]) });
    // the candle stub and its flame
    g.poly([[-7, 40], [-7, 22], [7, 22], [7, 40]], { fill: g.linear([-7, 0], [7, 0], [[0, shade(look.bone, 0.2)], [1, shade(look.bone, -0.25)]]), stroke: shade(look.bone, -0.5), width: 0.8 });
    flame(g, look, { at: [0, 23], h: 40, t, glow: 0 });
    if (num) g.type("7", [0, 6], 44, { fill: look.edge, weight: 600 });
    // panes catch the sky, iron holds them
    g.poly(pane(-33, -24, 0.06, 0.94), { fill: alpha(look.ink, 0.2) });
    for (const x of [-37, 0, 37]) if (x || !num) g.poly(pane(x - 2.6, x + 2.6, 0, 1), { fill: lit(look.iron, x > 0 ? 0.5 : -0.3, 0, 0.8), stroke: look.edge, width: 1 });
    g.poly([[-46, -32], [46, -32], [41, -40], [-41, -40]], { fill: shade(look.iron, 0.12), stroke: look.edge, width: 1.1 });
    g.poly([[-41, -40], [0, -40], [0, -57], [-14, -57]], { fill: shade(look.iron, 0.06), stroke: look.edge, width: 1.1 }).poly([[41, -40], [0, -40], [0, -57], [14, -57]], { fill: shade(roof, -0.28), stroke: look.edge, width: 1.1 });
    g.poly([[-11, -57], [11, -57], [11, -63], [-11, -63]], { fill: shade(look.iron, -0.15), stroke: look.edge, width: 1 }).poly([...range(13, (i) => polar(14, Math.PI + (i / 12) * Math.PI, [0, -63]))].map(([x, y]) => [x, lerp(-63, y, 0.45)]), { fill: shade(look.iron, 0.16), stroke: look.edge, width: 1 });
    g.circle([0, -72], 3.4, { fill: look.brass, stroke: look.edge, width: 1 });
    g.poly([[-29, 40], [29, 40], [25, 48], [-25, 48]], { fill: shade(look.iron, 0.08), stroke: look.edge, width: 1.1 }).poly([[-15, 48], [15, 48], [8, 58], [5, 66], [-5, 66], [-8, 58]], { fill: shade(look.iron, -0.12), stroke: look.edge, width: 1.1 });
  });
}
/** The iron arm that carries the lantern out from the wall. */
function bracket(g, look, A) {
  const x = A.bricks[0], y = A.foot + 2, L = A.lampX, arm = cubic([x, y + 118], [x - 40, y + 120], [L, y + 92], [L, y], 30), curl = range(46, (i) => { const u = i / 45; return polar(lerp(27, 4, u), lerp(-0.2, 8.4, u), [lerp(x - 31, x - 34, u), y + 66]); });
  for (const p of [curl, arm]) g.cord(p, p === arm ? 9 : 5, look.iron, { cap: "round", light: 0.3 });
  g.poly([[x - 7, y + 26], [x, y + 26], [x, y + 146], [x - 7, y + 146]], { fill: shade(look.iron, 0.1), stroke: look.edge, width: 1.1 });
  for (const q of [y + 38, y + 134]) g.circle([x - 7, q], 3.2, { fill: look.brass, stroke: look.edge, width: 1 });
  g.poly([[L - 15, y - 4], [L + 15, y - 4], [L + 9, y + 7], [L - 9, y + 7]], { fill: look.brass, stroke: look.edge, width: 1.1 });
}
/** A garden wall, cut through: brick courses, mortar and a coping stone. It runs off the bottom of the page. */
function bricks(g, look, { bricks: [x0, x1] }, view) {
  const H = 25, e = into(120, 1), clay = mix(look.enamel, look.ground, 0.42), mortar = mix(look.bone, look.ground, 0.62), end = view[3] + 40, n = Math.max(1, Math.ceil((end - WALL) / H)), mid = (x0 + x1) / 2;
  g.poly([[x1, WALL], add([x1, WALL], e), add([x1, end], e), [x1, end]], { fill: shade(mortar, -0.42) }).poly([[x0, WALL], [x1, WALL], [x1, end], [x0, end]], { fill: mortar });
  for (let i = 0; i < n; i++) {
    const y = WALL + 3 + i * H, h = H - 3.5, cut = i % 2 ? [[x0, x1]] : [[x0, mid - 1.8], [mid + 1.8, x1]];
    if (y > view[3] || y + H < view[1]) continue;
    for (const [j, [a, b]] of cut.entries()) g.poly([[a, y], [b, y], [b, y + h], [a, y + h]], { fill: shade(clay, [0.02, -0.08, 0.08, -0.03, 0.05][(i * 3 + j * 2) % 5] + (j ? -0.06 : 0)), stroke: look.edge, width: 0.8 });
    // the same courses, running away along the side we can see
    const run = i % 2 ? [0, 0.42, 0.92, 1] : [0, 0.2, 0.68, 1]; for (let j = 1; j < run.length; j++) { const p = add([x1, y], e, run[j - 1] + 0.012), q = add([x1, y], e, run[j] - 0.012); g.poly([p, q, [q[0], q[1] + h], [p[0], p[1] + h]], { fill: shade(clay, -0.36 - 0.05 * ((i + j) % 3)), stroke: look.edge, width: 0.7 }); }
  }
  g.line([[x0, WALL], [x0, end]], { stroke: look.edge, width: 1.2 });
  slab(g, look, [[x0 - 10, WALL - 13], [x1 + 10, WALL - 13], [x1 + 10, WALL + 2], [x0 - 10, WALL + 2]], mix(look.bone, look.iron, 0.35), { deep: 120, face: mix(look.bone, look.ground, 0.32) });
  const from = Math.max(WALL + 26, end - 230); g.rect(x0 - 12, from, 200, 260, { fill: g.linear([0, from], [0, Math.max(end - 40, from + 110)], [[0, alpha(look.ground, 0)], [1, look.ground]]) });
}
/** The far side of the tube, behind the light. */
function inside(g, look, { y2 }) {
  const e = into(34, 1), dark = mix(look.enamel, look.edge, 0.78), box = [[-W, TOP - W], [W, TOP - W], [W, y2 + W], [-W, y2 + W]];
  g.poly(box, { fill: g.linear([-W, 0], [W, 0], [[0, shade(dark, -0.3)], [0.6, dark], [1, shade(dark, 0.1)]]) }).poly([[-W, TOP - W], [-W, y2 + W], add([-W, y2 + W], e), add([-W, TOP - W], e)], { fill: shade(dark, 0.12), stroke: look.edge, width: 0.9 });
}
/** Its cut walls: a painted sleeve above, a brass one sliding inside it below. */
function shell(g, look, { y2 }) {
  const join = TOP + 236, bar = (x0, x1, y0, y1, c, o = {}) => slab(g, look, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c, { deep: 26, hatch: 5.5, ...o });
  bar(-W - 7, W + 7, y2 + W, y2 + W + 8, look.brass); bar(-W - 7, -W, TOP + 200, y2 + W + 8, look.brass); bar(W, W + 7, TOP + 200, y2 - W, look.brass);
  bar(-W - 15, -W - 7.5, TOP + W, join, look.enamel); bar(W + 7.5, W + 15, TOP - W - 8, join, look.enamel); bar(-W - 15, W + 15, TOP - W - 9, TOP - W, look.enamel);
  for (const k of [-1, 1]) { bar(Math.min(k * (W + 7), k * (W + 21)), Math.max(k * (W + 7), k * (W + 21)), join - 5, join + 9, look.bone, { hatch: 0 }); }
  bar(W, W + 14, y2 - W - 6, y2 - W, look.bone, { hatch: 0 }); bar(-W - 21, -W - 7, TOP + W - 1, TOP + W + 6, look.bone, { hatch: 0 });
  // a wooden grip to pull it by
  g.with({ at: [0, y2 + W + 8] }, () => { g.poly([[-7, 0], [7, 0], [6, 12], [-6, 12]], { fill: look.iron, stroke: look.edge, width: 1.1 }).circle([0, 26], 15, { fill: g.radial([0, 26], 16, [[0, shade(look.enamel, 0.3)], [0.6, look.enamel], [1, shade(look.enamel, -0.3)]], [-5, 21]), stroke: look.edge, width: 1.2 }); });
}
/** The arm that tips the top mirror. */
function lever(g, look, s) {
  const a = rad(-45 + s.tip), k = smooth(s.arm), p = (r) => polar(lerp(20, r, k), a, [0, TOP]); g.cord([polar(12, a, [0, TOP]), p(168)], 7, look.brass, { cap: "round" });
  g.circle(p(176), 13, { fill: g.radial(p(176), 14, [[0, shade(look.enamel, 0.3)], [0.6, look.enamel], [1, shade(look.enamel, -0.3)]], add(p(176), [-4, -5])), stroke: look.edge, width: 1.2 });
}
/** The two equal angles at the top mirror. */
function corner(g, look, k, { tall }) {
  const c = [0, TOP], r = 66;
  // each angle opens from the light toward the mirror, the one coming in first
  for (const [a, b, u] of [[rad(180), rad(225), phase(k, 0.5, 0.85)], [rad(90), rad(45), phase(k, 0.65, 1)]]) { const e = lerp(a, b, u); if (u > 0) g.poly([c, ...range(17, (i) => polar(r, lerp(a, e, i / 16), c))], { fill: look.enamel, alpha: 0.5 }).arc(c, r, Math.min(a, e), Math.max(a, e), { stroke: shade(look.enamel, 0.1), width: 2.4 }); }
  g.label("45°", polar(r + 22, rad(203), c), { size: 17, bold: true, alpha: phase(k, 0.75, 1) }).label("45°", polar(r + 20, rad(66), c), { size: 17, bold: true, alpha: phase(k, 0.85, 1) });
}
/** What the eye sees through the bottom window: undo the two turns and the tube is one straight tunnel, drawn here in true perspective. */
function tunnel(g, look, A, { t }) {
  const C = [28, A.y2], F = 620, near = dist(A.E.pupil, [0, A.y2]), far = near + A.rise, end = far + W, from = near * 0.14, at = (x, y, d) => add(C, [x, y], F / d), sq = (d0, d1 = d0) => [at(-W, -W, d1), at(W, -W, d1), at(W, W, d0), at(-W, W, d0)];
  const paint = mix(look.enamel, look.edge, 0.52), a = sq(from), b = sq(end);
  g.with({}, () => {
    g.flood(look.ground);
    // four painted walls, lit from the far end
    [[-0.44, [0, -1]], [-0.3, [1, 0]], [-0.04, [0, 1]], [-0.22, [-1, 0]]].forEach(([v, [x, y]], j) => {
      const n = (j + 1) % 4, stops = range(25, (i) => { const u = i / 24, d = 1 / lerp(1 / from, 1 / end, u), w = clamp(1 - (end - d) / (far - near)) ** 2.2; return [u, mix(look.ground, mix(shade(paint, v), look.light, w * 0.62), 0.12 + 0.88 * smooth(clamp(d / near - 0.1)))]; });
      g.poly([a[j], a[n], b[n], b[j]], { fill: g.linear(at(x * W, y * W, from), at(x * W, y * W, end), stops) });
    });
    g.line(range(4, (j) => [a[j], b[j]]), { stroke: look.edge, width: 1.2, alpha: 0.7 });
    // the seams where the light turns: the silver edges of the two mirrors
    for (const d of [near, far]) { const q = sq(d - W, d + W), c = add(add(add(q[0], q[1]), q[2]), q[3]).map((v) => v / 4), o = q.map((p) => add(p, sub(p, c), 0.035)); g.poly([o, [...q].reverse()], { fill: look.silver, stroke: look.edge, width: 0.9 }).poly(q, { fill: alpha(look.silver, 0.08) }); }
    const w = b; g.poly(w, { fill: look.deep, stroke: look.edge, width: 1.4 });
    g.with({ clip: w }, () => { const d = A.pupil[0] - A.lampX; lantern(g, look, at(0, 0, d), (A.big * F) / d, { t, num: 1, glow: 0.7 }); });
    g.glow(at(0, 0, far), 150, look.light, 0.16);
  });
}
