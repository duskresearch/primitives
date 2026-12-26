// The jewel bearing. A steel rod turns in a ruby ring less than a millimeter wide. The page goes from one stone out to the whole watch, down to the drop of oil in the stone, and out again to count all seventeen.
import look from "./look.mjs";
import { space } from "../../engine/solid.mjs";
import { mix } from "../../engine/color.mjs";
import { TAU, lerp, mesh, mod, part, polar, rad, smoother } from "../../engine/math.mjs";
import { TRAIN as T, escapement, wheel } from "./parts.mjs";
import { A, BRASS, CENTER, COUNT, DB, DW, W, arrived, brassBearing, dimmed, leaning, lower, moved, pressing, rubyBearing, watch } from "./_jewel-bearing.mjs";

const box = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h], at = (p, z, yaw, pitch) => ({ x: p[0], y: p[1], z, yaw, pitch });
const WEAR = 4.2, SLIDE = rad(-29), PULL = rad(50), GRIP = rad(-115); // how far and which way the rod grinds, and the turn of the big wheel under the reader's hand
/** The camera looks at the point x, y, z of the watch and puts it in the middle of the page. The lamp stays at the upper left. */
const view = (g, s) => { const v = { yaw: s.yaw, pitch: s.pitch, light: [-0.55, lerp(-0.5, 0.45, part(s.pitch, 42, 70)), 0.85] }, o = space(g, v).p([s.x, s.y, s.z]); return space(g, { ...v, at: [-o[0], -o[1]] }); };
export default {
  ask: "Why would anyone put rubies inside a watch, where nobody sees them?",
  live: true, still: 0.4,
  opening: { ...at(A, -4, -30, 28), cut: 1, shell: 0, long: 0, brass: 0, d: 0, press: 0, foot: 230, dim: 0.35, hold: 0, run: 0.3 },
  frame: box(44, 30), tall: box(30, 40),
  title: { frame: [-52, -15, 74.6, 46.6], room: [0, 0, 1, 1], tall: box(29, 40, 0, 4) },
  beats: [
    { say: "Pull back, and the ruby is one red dot in the back of a watch. The wheels turn on thin steel rods, and the ends of the rods sit in rubies. It runs here at a fifth of its speed.", at: "l", frame: box(560, 560), tall: box(560, 700), set: { ...at(CENTER, 0, -8, 72), cut: 0, shell: 1, foot: 80, dim: 0 } },
    { say: "Slide the front half away. The ruby is a ring less than a millimeter wide, and the end of the rod turns in the hole in its middle.", at: "l", frame: box(46, 32), tall: box(30, 40), set: { ...at(A, -9, 22, 34), dim: 0.8 } },
    { say: "The spring of the watch never stops pushing. Its push comes through the teeth and leans the rod on one side of the hole, day and night.", at: "bl", frame: box(66, 40, -6, -2), tall: box(40, 50), set: { ...at(A, -16, -8, 20), press: 1 } },
    { size: "l", say: "A turning steel rod slowly grinds a brass hole into a slot.", at: "l", flood: "brass", frame: box(22, 15), tall: box(16, 22), set: { ...at(BRASS, 0, 0, 74), cut: 0, brass: 1, d: WEAR } },
    { say: "With dust in its oil, brass wears until the rod leans and its wheel tilts. Steel can’t scratch ruby. The rod slides on hard, polished stone, and years later the hole is still round.", at: "r", frame: box(28, 19), tall: box(19, 27), set: { ...at(A, 0, 0, 74), cut: 0, brass: 1, d: WEAR } },
    { say: "The hollow holds one drop of oil. The gap around the rod is so thin that the oil creeps in by itself and stays.", at: "bl", frame: box(14, 9), tall: box(9, 12), set: { ...at(A, -6, -14, 16) } },
    { say: "This watch has seventeen rubies. Eight hold the rods of four wheels, and nine are in the parts that swing and tick. With stone where the rods turn, a watch can run for years and not wear loose.", at: "l", frame: box(330, 340), tall: box(300, 480), set: { ...at([70, -10], -52, 6, 36), cut: 0, long: 1, foot: 176 } },
  ],
  play: { say: "Pull the brass wheel around and try to wear out the ruby. One pull stands for years of turning.", at: "bl", set: { ...at([-21.9, 7], 0, 0, 68), cut: 0, long: 0, brass: 1, foot: 42, dim: 0.12, hold: 1 }, frame: box(78, 46, 0, 2.6), tall: box(68, 92, 0, -10) },
  handles: [{ key: "run", from: 8, min: 0, max: 1, label: "Turn of the brass wheel, from the first day to years later", value: (s) => { const k = 1 + (WEAR * s.run) / 5.2; return `The brass hole is ${k < 1.05 ? "still round" : `${k.toFixed(1)} times as long as it is wide`}, and the ruby hole is ${k < 1.05 ? "too" : "still round"}`; }, at: (s) => view({ look }, s).p([...polar(42, GRIP + PULL * s.run, W), -23]) }],
  strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const K = env.look, far = env.tall ? 120 : 70, e = escapement(env.t), w = view(g, s), all = Math.max(s.shell, s.long), d = Math.max(s.d, WEAR * s.run * s.hold);
    const a4 = lerp(mod(e.wheel / 10, TAU / 5), GRIP + TAU / 5 + PULL * s.run, s.hold), spin = mesh(a4, 80, 8, DW), spinB = mesh(a4, 80, 8, DB);
    if (all > 0.004) watch(w, K, { a4, e, shell: s.shell, long: s.long, far });
    wheel(w, { ...K, brass: mix(K.brass, K.ground, Math.max(s.dim, 0.55 * s.long)) }, { at: [...W, -30], teeth: 80, m: T.fourth.m, angle: a4, cast: 14 * s.shell });
    rubyBearing(w, dimmed(K, s.long), { cut: s.cut, spin, long: s.long, far, press: s.press });
    lower(w, dimmed(K, s.long), { spin, foot: -s.foot - (far - 70) * s.long, wheelAt: all > 0.004 ? -55 - 460 * (1 - arrived(all, s.long > 0 ? 0.15 : 0.2)) : -999 });
    if (s.brass > 0.004) { const v = moved(w, -460 * (1 - smoother(s.brass))); brassBearing(v, K, { d, q: SLIDE, spin: spinB }); lower(v, K, { at: BRASS, spin: spinB, lean: leaning(d, SLIDE), foot: -s.foot }); }
    pressing(w, K, { t: env.t * 20, a: s.press });
    w.done();
    const seen = part(s.long, 0.8, 1); if (seen > 0) COUNT(e, far).forEach((p, i) => { const q = w.p(p), a = part(seen, (i / 17) * 0.8, (i / 17) * 0.8 + 0.2); if (a > 0) { const left = g.px > 0.75 && ((i === 9 && env.tall) || i === 14 || i === 16) ? -1 : 1; g.label(String(i + 1), [q[0] + left * (11 + 6 * g.px), q[1]], { size: 13, color: K.ink, alpha: a, anchor: left < 0 ? "end" : "start" }); } });
  },
  notes: {
    answer: "The rubies are bearings. The wheels of a watch turn on thin steel rods, and the end of each rod spins in a hole drilled through a ruby. Steel can’t scratch ruby, so the hole stays round and smooth for years. A hole in plain brass would slowly wear long and let the wheel tip over.",
    meet: [
      ["On the back of a watch", "The words “17 jewels” count the rubies inside. They were a promise that every fast-moving part ran on stone."],
      ["In a London patent of 1704", "Nicolas Fatio de Duillier, a friend of Isaac Newton, and two watchmaking brothers named Debaufre patented a way to run watch parts in pierced rubies."],
      ["In a flame in Paris", "In 1902 the chemist Auguste Verneuil announced a way to grow ruby from powder in a flame. Almost all watch rubies are made this way, and none need to be dug up."],
      ["In a compass", "The needle of a good compass often turns on a steel point under a small jewel cup, so the weak pull of the Earth is enough to swing it."],
    ],
    number: ["17", "Rubies in a classic hand-wound watch: eight for four wheels, four for the fork that ticks and five for the balance that swings."],
    wrong: ["The rubies are there to make the watch valuable.", "They are working parts, and cheap ones. Watch rubies have been made in a flame since the early 1900s, and one costs very little."],
    about: { name: "Jewel bearing", wiki: "https://en.wikipedia.org/wiki/Jewel_bearing" },
    see: ["mechanics/bearing", "mechanics/static-friction", "watches/balance-wheel"],
  },
};
