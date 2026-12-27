import { clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { alpha, mix } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { galaxy, stars } from "./parts.mjs";
import { BALL, DROP, FLOOR, START, TAIL, fallen, land, rocket, room } from "./_equivalence-principle.mjs";

// Two ships of one kind. The left one stands on the Earth, where the floor of its room holds still and gravity pulls.
// The right one is far from everything, and its engine pushes the floor. `push` counts in Earth's gravity: at 1 the two rooms match.
const FAR = 700, NEAR = 236, PHONE = [146, 384], FLAME = 0.62, tail = (push) => TAIL - 6 + 150 * FLAME * push;
/** On a phone the two ships stand closer, each cropped by the line between them. */
const apart = (gap, tall) => (tall ? lerp(PHONE[0], PHONE[1], (gap - NEAR) / (FAR - NEAR)) : gap);

export default {
  ask: "If you woke in a closed room, could you tell a rocket from the Earth?",
  live: true, still: 0,
  opening: { shut: 0, fall: 1.05, push: 1, gap: FAR, cut: 0.5, steps: 0, dark: 0, beam: 0, lift: 0, link: 0 },
  frame: [-170, -230, 340, 470], tall: [-125, -240, 250, 480],
  title: { set: { gap: NEAR, fall: 0.78 }, at: "tl", frame: [-130, -236, 496, 566], tall: [-80, -214, 306, 500], room: [0.26, 0.02, 1, 1], tallRoom: [0, 0.29, 1, 1] },
  beats: [
    { say: "You wake in a closed room with no windows. You let go of a ball, and it drops to the floor. You would say you are on Earth.", at: "r", flood: "bone", set: { shut: 1, cut: 0.72 }, frame: [-86, -92, 166, 190], tall: [-62, -200, 124, 288] },
    { say: "Perhaps you are. This ship has never left the ground, and gravity pulls the ball down.", at: "l", set: { cut: 0.72 }, frame: [-170, -216, 340, 470], tall: [-107, -226, 214, 470] },
    { say: "Or perhaps you are far from any planet, in the same ship with its engine on. The ball drops in the same way, and your legs feel the same weight.", at: "r", set: { cut: 0.22 }, frame: [FAR - 170, -216, 340, 540], tall: [PHONE[1] - 107, -226, 214, 540] },
    { say: "Nothing pulls on this ball. Once you let go, it coasts. The engine keeps pushing the floor up, faster and faster, until the floor meets the ball.", at: "tl", set: { steps: 1, fall: 0, cut: 0.22 }, frame: [FAR - 110, -250, 790, 400], tall: [PHONE[1] - 84, -230, 440, 640] },
    { say: "In a room this small, any difference between the two ships is far too tiny to see.", size: "l", at: "l", set: { gap: NEAR, link: 1 }, frame: [-70, -70, 376, 200], room: [0.33, 0, 1, 1], tall: [-76, -224, 298, 440] },
    { say: "Now switch the engine off, and you float. Let the other ship fall freely, and you float there too. The room, the ball and you all drop together.", at: "l", set: { gap: NEAR, push: 0, lift: 170, fall: 0 }, frame: [-120, -400, 476, 660], tall: [-76, -344, 298, 590] },
    { say: "Back in the ship with its engine on, the lights go out, and a flashlight on the wall shines straight across. The floor speeds up while the light crosses, so the beam lands low. The bend is drawn far too big.", at: "l", set: { dark: 1, beam: 1, fall: 0, cut: 0.22 }, frame: [FAR - 92, -96, 184, 190], tall: [PHONE[1] - 64, -128, 128, 270] },
    { say: "If the two rooms can't be told apart, the beam on Earth has to land low as well. That is how Einstein knew that gravity bends light, years before anyone saw it.", at: "r", set: { gap: NEAR, dark: 1, beam: 1, fall: 0 }, frame: [-70, -78, 376, 200], room: [0, 0, 0.62, 1], tall: [-76, -224, 298, 440] },
  ],
  play: { say: "Pull the flame to set the engine, then let go of both balls. Make them land together.", at: "l", set: { gap: NEAR, push: 0.45, dark: 0, beam: 0, fall: 0.88, link: 1 }, frame: [-112, -150, 450, 540], tall: [-76, -226, 298, 500] },
  handles: [{ key: "push", min: 0, max: 1.8, label: "How hard the engine pushes, compared with gravity on Earth", from: 9, keeps: true, value: (s) => (s.push < 0.03 ? "The engine is off, and everything in the ship floats" : `The engine pushes ${s.push.toFixed(1)} times as hard as gravity on Earth`), at: (s, env) => [apart(s.gap, env.tall), tail(s.push) + 5] }],
  buttons: [{ name: "drop", label: "Let go", from: 9, lasts: 3.4, says: (s) => (s.push < 0.03 ? "The ball on Earth lands. The one in space stays where it was let go" : Math.abs(s.push - 1) < 0.05 ? "Both balls land at the same moment" : s.push < 1 ? "The ball on Earth lands first" : "The ball in space lands first") }],
  strip: [1, 3, 4, 8],
  draw(g, s, env) {
    const { look: K, t } = env, [x0, y0, x1, y1] = env.view, gap = apart(s.gap, env.tall), seam = gap * s.cut, two = s.gap < FAR - 1 ? smooth((FAR - s.gap) / 300) : 0;
    if (s.shut > 0.001 && s.shut < 0.999) g.rect(x0, y0, x1 - x0, y1 - y0, { fill: K.ground }); // the page takes the color of the wall while the walls are still closing
    stars(g, K, { n: 240, alpha: 0.95 });
    const far = (1 - s.dark) * (1 - s.steps) * (1 - two); if (far > 0.01) { const w = space(g, { yaw: 0, pitch: 0 }); galaxy(w, K, { at: [FAR + 450, 0, 150], r: 92, turn: 24, lean: 58, seed: 3, alpha: far }); w.done(); }
    if (x0 < seam) { land(g, K, x0 - 10, seam, y0 - 10, y1 + 10, env.tall ? 0 : smooth(part(seam, 170, 330))); if (x1 > seam) g.line([[seam, y0], [seam, y1]], { stroke: K.edge, thick: 5 }).line([[seam, y0], [seam, y1]], { stroke: K.brass, thick: 1.8 }); }
    const side = (d, fn) => (two > 0.01 ? g.with({ clip: d < 0 ? [[x0, y0], [seam, y0], [seam, y1], [x0, y1]] : [[seam, y0], [x1, y0], [x1, y1], [seam, y1]] }, fn) : fn());
    // on the last screen the button lets both balls go, and they run until the slower one is down
    const pressed = env.since.drop, at = env.hands && Number.isFinite(pressed) ? Math.min(pressed, 3.4) : s.fall, dark = s.dark, beam = s.beam, up = s.lift / 170, high = env.tall ? 0.7 : 1, h = -high * (320 * smooth(part(up, 0, 0.5)) - 150 * part(up, 0.5, 1) ** 1.6), air = part(up, 0.5, 1); // a short burn takes it off the pad, then the engine stops and it falls
    // the ship on Earth. When it falls, everything in it falls too, and the floor no longer pushes
    if (x0 < 120 && s.shut < 0.999) {
      const free = 1 - smooth(part(air, 0, 0.35));
      if (air > 0.002) side(-1, () => { for (const [x, y, long] of [[-94, 168, 150], [-86, 150, 90], [86, 150, 90], [94, 168, 150], [-66, -30, 110], [66, -30, 110]]) { const top = h + y - long * air; g.line([[x, h + y], [x, top]], { stroke: g.linear([x, h + y], [x, top - 1], [[0, alpha(K.ink, 0.6 * smooth(air * 3))], [1, alpha(K.ink, 0)]]), thick: 1.7, cap: "butt" }); } }); // the air it drops through
      side(-1, () => rocket(g, K, [0, h], { push: FLAME * smooth(part(up, 0, 0.1)) * (1 - smooth(part(up, 0.34, 0.5))), t, inside: { a: free, t: at, dark, beam } }));
    }
    // the ship in space, and three later moments of the same drop
    if (x1 > gap - 120) {
      const n = env.tall ? 2 : 3, step = env.tall ? 136 : 192, out = smooth(s.steps), stairs = out > 0.0005;
      for (let i = n; i > 0 && stairs; i--) { const up = DROP * (i / n) ** 2; rocket(g, K, [gap + i * step * out, -up * out], { push: s.push * FLAME * smooth(part(s.steps, 0.02, 0.4)), t: t + i, inside: { a: s.push, rise: up * out } }); }
      side(1, () => rocket(g, K, [gap, 0], { push: s.push * FLAME, t, inside: { a: s.push, t: at, dark, beam } }));
      if (stairs) {
        const from = gap + START[0], end = gap + n * step + START[0], Y = START[1]; g.line([[from - 90, Y], [end + 80, Y]], { stroke: K.light, width: 1.4, dash: [2, 6], alpha: 0.9 * smooth(s.steps * 2 - 1) });
        g.line(range(41, (i) => { const u = (i / 40) * n; return [gap - 1 + u * step, FLOOR - DROP * (u / n) ** 2]; }), { stroke: K.brass, width: 2, alpha: 0.9 * smooth(s.steps * 2 - 1) });
      }
    }
    // a line from ball to ball. It tilts when one of them falls faster
    const link = smooth(part(s.link, 0.72, 1)); if (link > 0.01) {
      const a = [START[0], START[1] + fallen(1, at) + h], b = [gap + START[0], START[1] + fallen(s.push, at)], level = smooth(1 - Math.abs(b[1] - a[1]) / 5) * (env.hands ? smooth(1 - Math.abs(s.push - 1) / 0.12) : 1), ends = [[a[0] + BALL, a[1]], [b[0] - BALL, b[1]]];
      g.line(ends, { stroke: K.edge, width: 3.4, alpha: 0.5 * link }).line(ends, { stroke: mix(K.steel, K.light, level), width: lerp(1.3, 2.2, level), alpha: link }); if (level > 0.01) g.line(ends, { stroke: K.light, width: 9, alpha: 0.28 * level * link, blend: "screen" });
    }
    // the closed room, before the walls give away where it is
    if (s.shut > 0.001) { const k = smooth(s.shut) ** 2.2, X = 46 + 700 * k, Y = 83 + 520 * k; g.with({ clip: [[-X, -Y], [X - 2, -Y], [X - 2, Y], [-X, Y]] }, () => room(g, K, { a: 1, t: s.fall, wide: 1 })); if (k < 0.98) g.poly([[-X, -Y], [X - 2, -Y], [X - 2, Y], [-X, Y]], { stroke: K.brass, thick: 5 }); }
  },
  notes: {
    answer: "No. In a small closed room, gravity and a steady push from an engine feel the same. Things drop the same way, your legs carry the same weight, and light bends by the same tiny amount. Einstein took this as a rule of nature, the equivalence principle, and it told him that gravity has to bend light.",
    meet: [
      ["Drop rides", "When a drop tower lets go, the seat stops pushing up on you. For a second or two you weigh nothing, with the Earth right below."],
      ["Your phone", "The sensor that turns the screen upright cannot tell gravity from a push. On a table it reads a steady push up. If you drop the phone, it reads zero until it lands."],
      ["A very big room", "The bigger the room, the easier it is to tell. Two balls let go far apart on Earth drift a little closer as they fall, because both head for the middle of the planet, and in the rocket they fall side by side."],
      ["The eclipse of 1919", "With the Sun covered, stars near its edge showed up a little out of place. Their light had bent about twice as far as the closed room alone predicts, because space near the Sun is bent as well. Einstein had worked that out too."],
    ],
    number: ["1907", "The year Einstein, at work in the patent office in Bern, realized that a person in free fall would not feel their own weight. He later called it the happiest thought of his life."],
    wrong: ["Astronauts float because there is no gravity in space.", "At the Space Station gravity is still about 90 percent as strong as on the ground. People float there because the station and everyone in it are falling together, around the Earth."],
    about: { name: "Equivalence principle", wiki: "https://en.wikipedia.org/wiki/Equivalence_principle" }, see: ["motion/free-fall", "spacetime/curved-spacetime", "spacetime/gravitational-lensing", "spacetime/slow-clocks"],
  },
};
