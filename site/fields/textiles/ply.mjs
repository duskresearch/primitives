import { TAU, clamp, phase } from "../../engine/math.mjs";
import { REST, STICK, cord, placer, push, rig, rope, settle, YAW } from "./_ply.mjs";

// Two strands, each twisted the same way, are tied to a post at one end and to a stick at the other. `wind` counts how often the stick has gone round.
const ang = (s, env) => (env.tall ? Math.PI / 2 : s.tilt), ROPE = { wide: 0.46, tall: 0.88 };
const now = (s, env) => { const t = env.since?.go ?? Infinity; return s.wind + (t < 8 ? settle(t) : 0); };
const grip = (s, env) => { const C = cord(now(s, env)), a = ang(s, env), to = placer(a), p = to([C.long + 5, STICK * Math.sin(C.end), STICK * Math.cos(C.end)]), Z = 200 * Math.cos(YAW); return [p[0] - Z * Math.cos(a), p[1] - Z * Math.sin(a)]; };

export default {
  ask: "What stops a rope from untwisting?",
  opening: { rope: 0, cord: 1, wind: REST, loose: 0, two: 1, mark: 0, push: 0, tilt: 0 },
  frame: [-240, -120, 480, 240], tall: [-110, -240, 220, 480],
  title: { set: { rope: 1, cord: 0 }, frame: [-330, -190, 640, 400], tall: [-140, -218, 260, 560], room: [0, 0, 1, 1] },
  beats: [
    { say: "A rope is made of strands, and a strand is a bundle of hairs, twisted tight. Let go of one end and it spins loose.", at: "bl", set: { wind: 0, loose: 1, two: 0 }, frame: [-214, -60, 428, 120], tall: [-60, -230, 120, 440] },
    { say: "Take two strands, both twisted the same way, and tie their ends to a stick. As each one tries to unwind, it pushes the stick around.", at: "tl", set: { wind: 0, push: 1 }, frame: [-60, -90, 330, 180], tall: [-90, -222, 180, 470] },
    { say: "Let go and the stick spins. The strands can't unwind alone, so they wind around each other into a cord, the other way.", at: "bl", set: { wind: 1.42, push: 1 }, frame: [-230, -100, 480, 200], tall: [-100, -240, 200, 480] },
    { say: "Now the cord wants to unwind too, and it pushes back. When the two pushes are equal, the stick stops.", at: "tl", set: { push: 1, tilt: -0.36 }, frame: [-130, -152, 390, 244], room: [0, 0, 1, 1], tall: [-84, -20, 168, 270] },
    { say: "Follow one red hair. Its strand winds it one way and the cord winds it back, so it lies almost straight wherever it shows.", at: "bl", set: { mark: 1 }, frame: [-90, -34, 180, 68], tall: [-34, -90, 68, 180] },
    { say: "Unwinding a rope twists its own strands tighter, and they push back.", at: "tr", size: "l", set: { rope: 1, cord: 0 }, frame: [-335, -292, 440, 275], room: [0, 0, 1, 1], tall: [-152, -226, 150, 250] },
  ],
  play: { say: "Unwind the cord with the stick, then let go. Try to make it stay open.", at: "bl", set: { rope: 0, cord: 1, push: 1 }, frame: [-222, -90, 516, 180], tall: [-90, -222, 180, 512] },
  handles: [{ key: "wind", min: 0, max: 4, label: "Turns of the stick", from: 7, value: (s) => `${s.wind.toFixed(1)} turns. ${Math.abs(s.wind - REST) < 0.25 ? "The two pushes are equal" : s.wind < REST ? "The strands are twisted tight and push harder" : "The cord is wound tight and pushes harder"}`, at: grip, drag: (p, s, env) => {
    const a = ang(s, env), C = cord(s.wind), Z = 200 * Math.cos(YAW), x = p[0] + Z * Math.cos(a), y = p[1] + Z * Math.sin(a), u = x * Math.cos(a) + y * Math.sin(a) - (C.long + 5) * Math.cos(YAW), v = -x * Math.sin(a) + y * Math.cos(a), at = Math.atan2(v, u / Math.sin(YAW)), d = at - C.end; return s.wind - Math.atan2(Math.sin(d), Math.cos(d)) / TAU;
  } }],
  buttons: [{ name: "go", label: "Let go", from: 7, lasts: 4.5, set: { wind: REST }, says: "The stick spins back, rocks a few times and stops where the two pushes are equal. The cord is wound again" }],
  draw(g, s, env) {
    const { look, tall } = env, a = ang(s, env), wind = now(s, env);
    if (s.cord > 0.01) {
      const out = (1 - phase(s.cord, 0, 0.9)) * 700 + (tall && s.loose > 0 ? 230 * (1 - phase(s.cord, 0, 0.8)) : 0), { C, to } = rig(g, look, { ang: a, wind, loose: s.loose, two: s.two, mark: phase(s.mark, 0.4, 1), shift: [out * Math.cos(a), out * Math.sin(a)] });
      const f = clamp(wind / (2 * REST), 0, 1.6), k = s.push * phase(s.two, 0.88, 1); push(g, look, to, C.long + 30, Math.max(0, 1 - f), 1, look.ink, k, "strands"); push(g, look, to, C.long + 62, f, -1, look.madder, k, "cord");
    }
    if (s.rope > 0.01) { const r = tall ? ROPE.tall : ROPE.wide, out = -phase(1 - s.rope, 0, 0.88) * 1250; rope(g, look, r, [out * Math.cos(r), out * Math.sin(r)]); }
  },
  notes: {
    answer: "Its strands hold it shut. Each strand is twisted one way, and the strands are wound around each other the opposite way. To unwind the rope you would have to twist every strand tighter, and they push back. The two pushes balance, so the rope lies still. Yarn is built the same way, and there each strand is called a ply.",
    meet: [
      ["A piece of string", "Twist it tight, then bring the two ends together. The middle jumps up and winds itself into a cord. You have made a small rope."],
      ["Sewing thread", "Most of it is two or three thinner strands. Untwist the end and they come apart, each still tightly twisted the other way."],
      ["Navy rope", "The Royal Navy laid one colored yarn into its ropes so that stolen rope could be recognized. It was called the rogue's yarn."],
      ["Steel cable", "In most crane ropes the wires are wound one way inside each strand, and the strands are wound the other way."],
    ],
    number: ["2 twists", "hold a cord like this one together, and they run in opposite directions. The first holds the hairs together. The second holds the first one shut. Big ropes add a third. Braided ropes work in another way."],
    wrong: ["A rope holds because it is twisted very tight.", "One tight twist springs open as soon as you let go. It takes a second twist, the other way, to hold it."],
    about: { name: "Plying", wiki: "https://en.wikipedia.org/wiki/Plying" }, see: ["textiles/spinning", "watches/mainspring"],
  },
};
