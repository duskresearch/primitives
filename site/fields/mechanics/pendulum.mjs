import { lerp, mod, part, rad, range, smoother } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { hand } from "./parts.mjs";
import { beam, beat, board, eyes, hang, pull, stringFor, swing } from "./_pendulum.mjs";

// Twelve balls on one beam, seen from the floor. The last one, at the far end, is the dark one the page follows. It hangs at y = 0, the others come toward the reader.
// First every string is cut so that its ball swings a whole number of times in 30 seconds: 31 for the shortest, 20 for the longest. After 30 seconds they are in line again.
// Then all strings are L0 long (56 cm, one swing in 1.5 seconds) and each ball starts farther out than the one before it.
const N = 12, STEP = 72, ROUND = 30, OUT = 110, L0 = 373, WIDE = rad(26), PULL = 96, STILL = 3.1, last = N - 1;
const cut = range(N, (k) => stringFor(ROUND / (31 - k), OUT));
const wave = (k, t) => swing(cut[k], Math.asin(OUT / cut[k]), t);
/** Let go together, five swings, a short rest at the far end, let go again. Each ball ends its five swings in its own time: the widest is about 1 percent slower. */
const LOOP = 5 * beat(L0, WIDE) + 0.8, again = (t) => mod(t - STILL + 0.15, LOOP);

const lookAt = (g, s, env) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw * (env.tall ? 0.6 : 1), pitch: s.pitch }); // on a phone the row stands steeper
/** For the pair, the front of the beam goes up off the page and takes ten balls with it. */
const lift = (s) => 1500 * smoother(part(s.pair, 0, 0.75));
/** Where every ball is: its place along the beam, its string, its angle. */
function row(s, env) {
  const b = env.since.beat, held = Number.isFinite(b) ? Math.max(0, b - 1.2) : 2.6, fresh = smoother(part(s.fresh, 0.5, 1)), mine = env.hands ? smoother(part(s.mine, 0.5, 1)) : 0, go = Number.isFinite(env.since.go) ? env.since.go : 0; // the clocks change over where both say the same
  return range(N, (k) => {
    const far = (s.Ae * (k + 1)) / N, A = k === last - 1 ? lerp(far, s.Ae / 2, s.pair) : far, own = lerp(L0, s.Le, k / last), L = lerp(cut[k], own, s.same), five = 5 * beat(own, A);
    let a = lerp(lerp(wave(k, env.t), wave(k, held), fresh), lerp(swing(own, A, Math.min(again(env.t + 0.36 * s.ahead), five)), swing(own, A, go), mine), s.same);
    a = lerp(a, A, s.wait); // held out in a row, ready to go
    if (k === last) a = lerp(a, s.Ae, s.hold); if (k === last - 1) a = lerp(a, 0, s.hold);
    return { k, y: (k - last) * STEP, up: k < last - 1 ? lift(s) : 0, L, a, A, dark: k % 2 === last % 2, layer: 2 * (last - k) + 2 };
  });
}

export default {
  ask: "How can a wide swing take hardly any longer than a narrow one?",
  live: true, still: STILL, thumb: 0, strip: [1, 3, 4, 5],
  opening: { yaw: -38, pitch: -34, fresh: 0, same: 0, pair: 0, Le: L0, Ae: WIDE, board: 0, hold: 0, red: 0, mine: 0, wait: 0, ahead: 0 },
  frame: [-560, -480, 760, 800], tall: [-300, -620, 420, 860],
  title: { room: [0.3, 0, 1, 1], frame: [-560, -420, 760, 740], tallRoom: [0, 0.05, 1, 0.8], tall: [-355, -430, 500, 800] },
  beats: [
    { say: "Twelve balls hang from one beam, each on a longer string than the one before. They are let go in a straight line. A longer string swings slower, so the line bends into a wave.", at: "l", room: [0.3, 0.08, 1, 1], set: { yaw: -14, pitch: -46, fresh: 1 }, frame: [-346, -560, 500, 876], tallRoom: [0, 0.06, 1, 0.82], tall: [-272, -560, 428, 866] },
    { say: "Now every string has the same length, and each ball starts farther out than the one before.", at: "r", room: [0, 0.07, 0.68, 1], set: { yaw: 14, pitch: -52, same: 1, wait: 1 }, frame: [-215, -430, 480, 720], tallRoom: [0, 0.05, 1, 0.82], tall: [-210, -450, 420, 740] },
    { say: "Wide or narrow, they all cross the middle almost together.", size: "l", at: "l", room: [0.36, 0, 1, 1], set: { yaw: -8, pitch: -62, same: 1, ahead: 1 }, frame: [-260, -350, 520, 610], tallRoom: [0, 0, 1, 0.84], tall: [-215, -430, 430, 690] },
    { say: "Take the last two, and start the dark ball twice as far out as the pale one. Dots mark equal moments, and in each one the dark ball moves about twice as far.", at: "l", room: [0.34, 0, 1, 1], set: { yaw: -7, pitch: 9, same: 1, pair: 1, board: 1 }, frame: [-225, 125, 450, 400], tallRoom: [0, 0, 1, 0.8], tall: [-208, 40, 416, 600] },
    { say: "What speeds a ball up is its own weight. Hold it far out, where the path is steep, and it tugs hard. Near the middle the path is almost flat, and the tug is almost gone.", at: "l", room: [0.3, 0, 1, 1], set: { yaw: -7, pitch: 9, same: 1, pair: 1, board: 1, hold: 1, red: 1 }, frame: [-40, 190, 300, 240], tallRoom: [0, 0, 1, 0.8], tall: [-45, 150, 270, 420] },
    { say: "A ball that starts twice as far out is pulled nearly twice as hard, and gets nearly twice as fast. The long trip takes hardly any longer than the short one.", at: "l", room: [0.3, 0, 1, 1], set: { yaw: 38, pitch: -44, same: 1, red: 1, Ae: rad(29) }, frame: [-190, -235, 550, 612], tallRoom: [0, 0.04, 1, 0.84], tall: [-185, -330, 460, 690] },
  ],
  play: { say: "Drag the last ball, then let go. There are two ways to make it fall behind. Find both.", at: "l", room: [0.28, 0, 1, 1], set: { yaw: -14, pitch: -50, same: 1, red: 1, mine: 1, Ae: rad(48) }, frame: [-330, -470, 660, 780], tallRoom: [0, 0.04, 1, 0.8], tall: [-290, -480, 660, 830] },
  handles: [{ keys: ["Le", "Ae"], ranges: [[190, 440], [rad(4), rad(58)]], label: ["Length of the last string", "How far out it starts"], from: 7, value: (s) => `The string is ${Math.round(s.Le * 0.15)} centimeters long and the ball starts ${Math.round(s.Ae / rad(1))} degrees out. One swing takes ${beat(s.Le, s.Ae).toFixed(2)} seconds`, at: (s, env) => { const b = row(s, env)[last]; return lookAt(null, s, env).p([b.L * Math.sin(b.a), 0, -b.L * Math.cos(b.a)]); },
    drag: (p, s, env) => { const w = lookAt(null, s, env), o = w.p([0, 0, 0]), u = w.p([1, 0, 0]), v = w.p([0, 0, -1]), a = u[0] - o[0], b = u[1] - o[1], c = v[0] - o[0], d = v[1] - o[1], k = a * d - b * c, X = p[0] - o[0], Y = p[1] - o[1], x = (X * d - Y * c) / k, y = (Y * a - X * b) / k; return { Le: Math.hypot(x, y), Ae: Math.atan2(x, y) }; } }],
  buttons: [{ name: "go", label: "Let go", from: 7, lasts: 7.2 }],
  draw(g, s, env) {
    const { look } = env, w = lookAt(g, s, env), balls = row(s, env), below = s.pitch < 0, pale = balls[last - 1], end = balls[last], joint = -1.5 * STEP, up = lift(s);
    for (const b of balls) { if (b.up > 1490) continue; if (below) eyes(w, look, b.y, b.up); hang(w, look, { ...b, color: b.dark ? look.iron : look.cream }); if (s.red > 0.01) pull(w, look, b, PULL * smoother(s.red), Math.min(1, s.red * 8)); }
    if (up < 1490) beam(w, look, { y0: -last * STEP - 60, y1: joint, rod: -9 * STEP, up, below, front: 0.5 });
    beam(w, look, { y0: joint, y1: 60, rod: 0, below });
    if (s.board > 0.01) board(w, look, { y: 46, L: L0, down: 760 * (1 - smoother(part(s.board, 0, 0.85))), layer: -10, balls: [pale, end].map((b) => ({ ...b, A: b.k === last ? WIDE : WIDE / 2, color: b.dark ? look.iron : look.cream })) });
    if (s.hold > 0.01) { const d = end.L - 40, q = 1 - s.hold; w.paint([0, -30, 0], () => { const [x, y] = w.p([d * Math.sin(end.a), 0, -d * Math.cos(end.a)]); hand(g, look, { at: [x + 700 * q, y - 90 * q], pose: "pinch", scale: 1 }); }, { layer: 30 }); }
    w.done();
  },
  notes: {
    answer: "Because a wide swing is pulled harder. The farther out a ball starts, the steeper its path is there, and the faster its weight sets it moving. That makes up almost exactly for the longer trip. To change the beat of a pendulum, change the length of its string.",
    meet: [
      ["Grandfather clocks", "Many have a pendulum about 1 meter (39 inches) long, which takes one second to swing from one side to the other."],
      ["Playground swings", "A big push and a small push take nearly the same time to come back. Swings on longer chains are slower."],
      ["Tall towers", "Some skyscrapers hang a huge weight near the top. When wind rocks the building, the weight swings out of step with it and calms the motion."],
      ["Hanging lamps", "Bump two lamps on cords of the same length. They keep nearly the same beat, however hard you bumped each one."],
    ],
    number: ["25 cm", "A string about 25 centimeters (10 inches) long gives one swing there and back every second. For a swing of two seconds you need about 1 meter, four times as long."],
    wrong: ["A heavier ball swings slower.", "It keeps the same beat as a light one on the same string. Four times the weight is pulled four times as hard, but it is also four times as hard to get moving."],
    about: { name: "Pendulum", wiki: "https://en.wikipedia.org/wiki/Pendulum" }, see: ["watches/isochronism", "sports/pumping-a-swing", "motion/free-fall"],
  },
};
