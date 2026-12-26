import { mix } from "../../engine/color.mjs";
import { clamp, lerp, mod, phase, rad, range, smooth, TAU } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { RINGS, bend, loop, magnets, push, rings, side, stand, strand, swapped } from "./_motor.mjs";

const TURN = 150, RATE = 6, PUSH = 54, stub = { look: { ink: "#000", edge: "#000" } }; // degrees and beads a second, and the length of a push at full current
const cam = (s, g) => space(g ?? stub, { yaw: s.yaw, pitch: s.pitch });

/** Let go of the loop: the twist is push × width × how flat the loop lies, and the air slows it. Angle in degrees after t seconds. */
function letGo(from, t, whole) {
  let a = rad(from), v = 0; const h = 1 / 240, n = Math.min(Math.round(t / h), 12 * 240);
  for (let i = 0; i < n; i++) { const I = whole ? 1 : swapped((a * 360) / TAU); v += (13 * I * Math.cos(a) - (whole ? 0.95 : 1.35) * v) * h; a += v * h; }
  if (t > 12) a += (t - 12) * (whole ? 0 : 6.1);
  return (a * 360) / TAU;
}
const loose = (env) => (Number.isFinite(env.since?.go) ? ["go", env.since.go] : Number.isFinite(env.since?.rock) ? ["rock", env.since.rock] : null);
const angleOf = (s, env) => { const l = loose(env); return l ? letGo(s.angle, l[1], l[0] === "rock") : s.angle + 42 * s.swing * Math.cos(2.2 * env.t) + smooth(s.spin) * (mod(env.t * TURN + 180, 360) - 180); };

export default {
  ask: "A magnet can only push or pull. So what keeps a motor turning around and around?",
  live: true, still: 0,
  opening: { yaw: 0, pitch: 15, angle: 0, apart: 0, ring: 1, spin: 0, swing: 0, force: 0 },
  frame: [-225, -165, 450, 340], tall: [-215, -230, 430, 470],
  title: { set: { yaw: -23, pitch: 24, angle: 38, spin: 1 }, frame: [-236, -148, 491, 308], tall: [-206, -190, 360, 420], room: [0.36, 0.12, 1.063, 0.825] },
  beats: [
    { say: "Charge runs into a loop of copper wire, away from you along one side and back toward you along the other.", set: { yaw: -33, pitch: 38, apart: 900, ring: 0, angle: 0 }, frame: [-165, -115, 330, 240], tall: [-150, -190, 300, 390], at: "l" },
    { say: "Slide two magnets up to it, and they push on the moving charge. The side where it runs away is pushed up. The side where it comes back is pushed down.", set: { yaw: -17, pitch: 27, ring: 0, force: 1 }, frame: [-232, -165, 464, 350], tall: [-201, -200, 380, 430], at: "r" },
    { say: "One side up and one side down makes a twist, so the loop turns.", set: { yaw: -17, pitch: 27, ring: 0, force: 1, angle: 50 }, at: "r" },
    { say: "Upright, the same pushes only stretch it, and the twist is gone.", size: "l", set: { yaw: 17, pitch: 27, ring: 0, force: 1, angle: 90 }, frame: [-190, -178, 400, 372], tall: [-140, -200, 280, 400], at: "tl", room: [0.45, 0.1, 1.1, 1] },
    { say: "If it swings past, the sides have traded places, and the pushes turn it back. It only rocks to and fro.", set: { yaw: 17, pitch: 27, ring: 0, force: 1, angle: 90, swing: 1 }, frame: [-208, -165, 440, 350], tall: [-179, -200, 380, 430], at: "l" },
    { say: "So the charge comes in through a copper ring split in two. Each half is joined to one side of the loop, and two still blocks rub against it.", set: { yaw: -30, pitch: 27, angle: 48 }, frame: [-222, -45, 235, 180], tall: [-160, -50, 156, 230], at: "l" },
    { say: "As the loop passes upright, each half slides from one block to the other. Now the charge runs the other way around the loop.", set: { yaw: -30, pitch: 27, angle: 158 }, frame: [-222, -88, 290, 222], tall: [-160, -90, 190, 280], at: "l" },
    { say: "That happens every half turn. Whichever side is on the left is pushed up, and whichever is on the right is pushed down, so the twist never turns around and the loop keeps going.", set: { pitch: 12, force: 1, angle: 208, spin: 1 }, frame: [-212, -165, 424, 320], tall: [-187, -200, 374, 430], at: "l" },
  ],
  play: { say: "Turn the loop to any angle and let it go. There are two places where it will not start.", set: { pitch: 30, yaw: -17, angle: 24, force: 1, spin: 0 }, frame: [-235, -185, 470, 400], tall: [-200, -215, 400, 480], at: "l" },
  handles: [{ key: "angle", min: -170, max: 530, label: "Angle of the loop, in degrees", from: 9, value: (s, env) => { const a = mod(Math.round(angleOf(s, env)), 360); return `${a} degrees around. ${swapped(a) ? "The pushes make a twist" : "Upright, so there is no twist"}`; }, at: (s, env) => cam(s).p(side(angleOf(s, env), -95).first) }],
  buttons: [{ name: "go", label: "Let it go", from: 9, lasts: 8, says: (s) => (swapped(mod(Math.round(s.angle), 360)) ? "The loop turns around and around" : "The loop does not move") }, { name: "rock", label: "Let it go without the split", from: 9, lasts: 8, says: (s) => (swapped(mod(Math.round(s.angle), 360)) ? "The loop swings past upright, is pushed back, and rocks to and fro" : "The loop does not move") }],
  draw(g, s, env) {
    const { look: K, t } = env, w = cam(s, g), l = loose(env), whole = l?.[0] === "rock", a = angleOf(s, env), split = whole ? 0 : phase(s.ring, 0.45, 0.75), I = lerp(1, swapped(a), split);
    const turning = l ? !whole : s.spin > 0.5, tri = (Math.asin(clamp(Math.sin(rad(a)), -1, 1)) * RATE) / rad(TURN), run = turning ? tri : (mod(t * RATE + 0.5, 1) - 0.5) * (I < 0 ? -1 : 1) * clamp(Math.abs(I) * 3), feed = t * RATE;
    const apart = 900 * clamp((s.apart / 900 - 0.3) / 0.7) ** 2, force = s.force * clamp(1 - apart / 150); // no magnet near, no push
    magnets(w, K, apart); stand(w, K);
    w.cylinder({ at: [0, 103, 0], r: 6.5, h: 46, axis: "y", color: K.iron });
    const off = -2600 * (1 - s.ring) ** 1.5, y = RINGS + 17 + off; // the ring comes in along the shaft, and the two wires of the loop always reach it
    loop(w, K, { angle: a, run, front: 54 - off });
    if (s.ring > 0.01) {
      rings(w, K, { angle: a, at: off, whole });
      if (!whole) { const b = Math.PI - rad(a), at = [0, y, 0], l = range(25, (i) => { const u = b + lerp(-1.3, 1.3, i / 24); return w.p([20.8 * Math.cos(u), y - 17.6, 20.8 * Math.sin(u)]); }); w.paint(at, () => g.line(l, { stroke: K.porcelain, thick: 3.6, cap: "round" }), { nudge: -4.6 }); } // the half that belongs to the side with the sleeve wears a white line
      for (const q of [-1, 1]) { const yy = y + (whole ? (q < 0 ? -10 : 9) : 0), pts = bend([[q * 58, yy, 0], [q * 84, yy, 0], [q * 84, yy, -700]], 17); strand(w, K, q < 0 ? pts.reverse() : pts, { thick: 11, run: feed, color: mix(K.copper, K.edge, 0.62) }); }
    }
    w.done();
    // ---- the two pushes, always straight up or down, as long as the current through that side is strong
    if (force > 0.01) for (const [k, q] of Object.entries(side(a, -84))) {
      const F = PUSH * I * force * (k === "first" ? 1 : -1), p = w.p(q), e = Math.sign(F) * 11; if (Math.abs(F) < 3) continue;
      push(g, K, [p[0], p[1] - e], [p[0], p[1] - e - F], 8);
    }
  },
  notes: {
    answer: "Magnets push on charge that moves through a wire. In a loop, the charge runs one way on one side and the other way on the other, so one side is pushed up and one down, and the loop turns. A ring split in two swaps the current every half turn, so the twist never reverses.",
    meet: [
      ["Your phone", "It buzzes when a tiny motor swings a small weight. Many phones use one that slides back and forth, pushed by the same force."],
      ["Toy cars", "Take a toy motor apart and you find this split ring. It is usually cut in three, so there is no angle where the motor can't start."],
      ["Electric cars", "Most have no blocks rubbing on a ring. Electronics swap the current in coils that stand still, and the magnets turn."],
      ["Braking trains", "Turn a motor by force and it pushes charge out again. Many trains and electric cars slow down this way and get some of the energy back."],
    ],
    number: ["180°", "The current through the loop swaps direction once every half turn. A small motor running at 6,000 turns a minute swaps it 200 times a second."],
    wrong: ["The magnets pull the loop around.", "Copper doesn't stick to magnets. They push on the moving charge inside it, sideways to the way it runs. No current, no push."],
    about: { name: "Brushed DC electric motor", wiki: "https://en.wikipedia.org/wiki/Brushed_DC_electric_motor" }, see: ["electricity/generator", "electricity/electromagnet", "motion/angular-momentum"],
  },
};
