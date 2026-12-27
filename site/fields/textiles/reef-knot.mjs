// A reef knot is two loops hooked through each other, and both sides of each loop pass through the other one together. A granny knot has the same six crossings with three of them reversed.
import { clamp, lerp, phase, range, turn as spin } from "../../engine/math.mjs";
import { bend, R } from "./parts.mjs";
import { ropes } from "./_rope.mjs";

// ---- The blue rope, in units of half its thickness, from the long part on the left to its short end. Red is the mirror image.
// Both lists hold the six crossings (places 3, 5, 8, 10, 13, 15), so blue and red always meet there, whatever shape the knot is in.
const half = (far, midway, near, x6, a, x5, b, c, x4, tip, t1, t2, end) => { const up = ([x, y]) => [x, -y]; return [far, midway, near, x6, a, x5, b, c, x4, [tip, 0], up(x4), up(c), up(b), up(x5), up(a), up(x6), t1, t2, end]; };
const OPEN = half([-60, 13], [-25, 4.6], [-14.5, 3], [-9.6, 3.2], [-4.6, 4.1], [0, 6.1], [4.4, 8.1], [8, 7.1], [9.6, 3.2], 10.3, [-14, -4], [-19.5, -7], [-24, -11.5]);
const TIGHT = half([-60, 1.3], [-20, 1.1], [-7.6, 1.06], [-4, 1.08], [-1.9, 1.6], [0, 2.65], [1.8, 3.45], [3.5, 2.75], [4, 1.08], 4.25, [-7.2, -1.35], [-11.5, -2.7], [-16, -5.4]);
const GRANNY = [...TIGHT.slice(0, 16), [-5.6, -2.6], [-7, -7], [-7.3, -12.5]]; // its short ends stick out sideways
const flip = (l) => l.map(([x, y]) => [-x, y]);
// ---- Pull the short blue end hard, and blue goes straight while red is left wrapped around it.
const LEAN = 0.62, lean = (l) => l.map((p) => spin(p, LEAN, [0, 0]));
const BLUE_OUT = lean([[0, 60], [0, 20], [0, 8.4], [0, 5.3], [0, 4.2], [0, 3.2], [0, 2.5], [0, 1.9], [0, 1.15], [0, 0], [0, -1.15], [0, -1.9], [0, -2.5], [0, -3.2], [0, -4.2], [0, -5.3], [0, -9], [0, -15], [0, -21]]);
const RED_OUT = [[60, 21], [20, 9.2], ...lean([[5.6, 1.5], [0, 1.15], [-2.3, 2.1], [0, 3.2], [2.2, 3.9], [2.1, 4.9], [0, 5.3], [-5.3, 0], [0, -5.3], [2.1, -4.9], [2.2, -3.9], [0, -3.2], [-2.3, -2.1], [0, -1.15], [5.6, -1.5]]), [12.4, 4.6], [16.5, 5.4]];
// ---- Which rope is in front. In the reef knot both sides of the blue loop do the same. In the granny the second half does the opposite.
const Z = [0, 0, 0.7, 1.2, 0.3, -1, -0.1, 0.7, 1.2, 1.2, 1.2, 0.7, -0.1, -1, 0.3, 1.2, 0.6, 0.2, 0.2], ZG = Z.map((z, i) => (i === 9 ? 0 : i > 9 ? -z : z));
const HALF = 9.75, N = 14, blend = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t)]));

const kept = new Map();
const long = (p) => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]); return l; };
/** Both ropes of one knot. u: how much of the second half is tied. tight: 0 to 1. pull: how far the short blue end is pulled. slip: how far the short ends have crept in. rot and dy: how the whole knot is turned, and how far down it lies. */
function knot(id, look, { u = 1, tight = 1, pull = 0, slip = 0, rot = 0, dy = 0, granny = false }) {
  const key = [u, tight, pull, slip, rot, dy].map((v) => v.toFixed(4)).join(), old = kept.get(id); if (old?.key === key) return old.list;
  const out = phase(pull, 0, 0.62), slide = -9.5 * phase(pull, 0.6, 1), roll = slip * 0.32, away = spin([0, slide], LEAN, [0, 0]);
  // while blue is pulled straight it lies flat, and red goes over and under it alone. So they stay apart wherever red slides
  const shape = (open, shut, free, moves, z, s) => {
    let p = blend(blend(open, shut, tight), free, out).map(([x, y], i) => { const k = moves(i); return [x + away[0] * k, y + away[1] * k]; });
    if (roll) p = p.map((q, i) => (i > 1 ? spin(q, roll * (i > 2 ? 1 : 0.4), [0, 0]) : q));
    const full = bend(p.map(([x, y], i) => [x * R, y * R, s * z[i] * R * (1 - s * out)]), N), k = lerp(HALF, 18 - slip * 2.05, u) * N, i = Math.min(full.length - 2, Math.floor(k)), f = k - i, a = full[i], b = full[i + 1], pts = k >= full.length - 1 ? full : [...full.slice(0, i + 1), [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]];
    return { pts: pts.map((q) => { const [x, y] = rot ? spin(q, rot, [0, 0]) : q; return [x, y + dy, q[2]]; }), start: long(full) - long(pts), whip: look.wool }; // the rope itself moves along, so its twist does too
  };
  const g = granny ? GRANNY : TIGHT, z = granny ? ZG : Z;
  const list = [{ ...shape(OPEN, g, BLUE_OUT, (i) => (i > 2 && i < 16 ? 1 : 0), z, 1), color: look.yarn }, { ...shape(flip(OPEN), flip(g), RED_OUT, (i) => (i === 0 ? 0 : i === 1 ? 0.6 : 1), z, -1), color: look.madder }];
  kept.set(id, { key, list }); return list;
}
/** Where the short blue end is. */
const tip = (s, env) => knot("a", env.look, { ...s, slip: 0, dy: s.ay * R })[0].pts.at(-1).slice(0, 2);
/** The end follows the hand until the blue rope is straight. Whoever pulls on from there slides red along it. */
function haul(p, s, env) {
  const at = (pull) => tip({ ...s, pull }, env), e = at(0.62), a = at(0.5), d = Math.hypot(e[0] - a[0], e[1] - a[1]), on = ((p[0] - e[0]) * (e[0] - a[0]) + (p[1] - e[1]) * (e[1] - a[1])) / d; if (on > 0) return 0.62 + (0.38 * on) / (60 * env.px);
  let best = 0, far = Infinity; for (let i = 0; i <= 62; i++) { const q = at(i / 100), n = Math.hypot(q[0] - p[0], q[1] - p[1]); if (n < far) [best, far] = [i / 100, n]; } return best;
}
export default {
  ask: "Why does a reef knot hold when a granny knot, tied with almost the same moves, comes undone?",
  opening: { u: 1, tight: 1, pull: 0, ay: 0, by: 0, rise: 0, bu: 0, bt: 0, slip: 0, rot: 0 },
  frame: [-95, -72, 190, 120], tall: [-78, -85, 156, 150],
  title: { set: { rot: -0.2 }, frame: [-72, -34, 118, 78], tall: [-50, -52, 100, 104], at: "bl" },
  beats: [
    { say: "Cross two ropes, blue over red, and wrap their ends once around each other. That is half a knot.", at: "bl", set: { u: 0, tight: 0 }, frame: [-98, -78, 196, 142], tall: [-72, -88, 144, 160] },
    { say: "Wrap the ends once more, blue over red again.", at: "bl", set: { tight: 0 } },
    { say: "That makes two loops, hooked together. Both sides of the blue loop go through the red one side by side.", at: "tr", set: { tight: 0.45 }, frame: [-70, -47, 108, 86], tall: [-60, -50, 84, 98] },
    { say: "Pull the long ropes. Each loop closes on the two ropes inside it and squeezes them flat. The harder the pull, the harder the squeeze.", at: "tl", set: {}, frame: [-37, -29, 74, 52], tall: [-29, -36, 58, 70] },
    { say: "Tie the second half with blue under red, and it is a granny knot. Now one side of each loop lies in front and the other behind.", at: "bl", set: { ay: -36, rise: 1, bu: 1 }, frame: [-98, -78, 196, 142], tall: [-72, -88, 144, 160] },
    { say: "Pull on both. The reef knot lies flat.\nThe granny twists.", at: "bl", size: "l", set: { ay: -9, by: 9, rise: 1, bu: 1, bt: 1, slip: 0.5 }, frame: [-95, -92, 190, 200], tall: [-60, -112, 120, 215] },
    { say: "In the reef knot two ropes lie side by side and get squeezed. In the granny they cross, so the pull rolls them, and the short ends creep in and can slip out.", at: "tr", set: { ay: -16, by: 9, rise: 1, bu: 1, bt: 1, slip: 1 }, frame: [-46, 8, 92, 76], tall: [-37, 6, 74, 92] },
  ],
  play: { say: "Take the knot apart with one pull. Drag the short blue end up and over until the blue rope is straight. Keep pulling, and red slides along it. Never hang your weight on a reef knot.", at: "tl", set: { ay: 0, by: 9, rise: 0, bu: 1, bt: 1, slip: 1, pull: 0 }, frame: [-100, -92, 200, 150], tall: [-102, -128, 204, 200] },
  handles: [{ key: "pull", min: 0, max: 1, label: "How far the short blue end is pulled", from: 8, value: (s) => (s.pull < 0.08 ? "The knot is tied and holds" : s.pull < 0.6 ? "The blue rope is straightening, and the knot is coming apart" : "The blue rope is straight, and red is a ring that slides along it"), at: tip, drag: haul }],
  draw(g, s, env) {
    const { look } = env, below = lerp(70, s.by, 1 - (1 - s.rise) ** 4), o = { shadow: 6 };
    ropes(g, look, knot("a", look, { ...s, slip: 0, dy: s.ay * R }), o);
    if (s.rise > 0.001) ropes(g, look, knot("b", look, { u: phase(s.bu, 0.4, 1), tight: s.bt, slip: phase(s.slip, 0.1, 1), dy: below * R, granny: true }), o);
  },
  notes: {
    answer: "Both are two half knots, one on top of the other. In a reef knot, which Americans call a square knot, the same rope goes over both times. Both sides of each loop then lie together, and a pull squeezes them flat. In a granny they cross, so the pull rolls them and the ends creep out.",
    meet: [
      ["Your shoes", "A shoelace bow is a reef knot with two loops left in it. If your bow sits crooked, along the shoe, you tied a granny. Start the bow the other way around."],
      ["On a sailing ship", "To take in part of a sail in strong wind, called reefing, sailors tied it down with this knot. One tug on an end and it came loose again."],
      ["Ancient Greece", "The Greeks called it the knot of Heracles and tied bandages with it. The Roman writer Pliny reported that wounds healed faster under it."],
      ["A judo belt", "The belt is tied with a reef knot, because it lies flat against the body and is easy to undo."],
    ],
    number: ["6", "Crossings in a reef knot. A granny knot has six as well. Only three of them are reversed."],
    wrong: ["A reef knot is a good way to join two ropes.", "It is for tying around something, such as a parcel or a bandage. Between two loose ropes it can turn over and slide apart."],
    about: { name: "Reef knot", wiki: "https://en.wikipedia.org/wiki/Reef_knot" }, see: ["textiles/overhand-knot", "textiles/sheet-bend", "textiles/clove-hitch"],
  },
};
