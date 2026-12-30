import { TAU, clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { add3, space, turned } from "../../engine/solid.mjs";
import { cast } from "./parts.mjs";
import { clock, plucks, voices } from "./_sound.mjs";

// A long sound box in space. x runs along the strings, y goes away from the reader, z is up, and 0 is the top of the wood.
// Five strings of the same wire, pulled equally tight, so length alone sets the note. A small black bridge shortens all but two.
const B = 320, Z = 30, SLOW = 0.55, SAME = 0.86;
const SET = [{ y: -112, stop: SAME, c: "string" }, { y: -56, stop: 0.8, c: "amber" }, { y: 0, stop: 0.64, c: "ivory" }, { y: 56, stop: SAME, c: "cobalt" }, { y: 112, stop: 0.37, c: "ivory" }];
/** How hard a string swings n swings after the red one is plucked. off: how much faster it swings (0.07 is 7 percent). Every swing of the wood gives one push of the same size, and both strings slowly die away.
 *  In step it grows push by push. Out of step it grows at first, then the pushes undo it. */
const DIE = 0.022, build = (n, off) => { const d = Math.PI * off * n; return n * Math.exp(-DIE * n) * (Math.abs(d) < 1e-6 ? 1 : Math.abs(Math.sin(d) / d)); }, TOP = build(1 / DIE, 0);
// A plucked string also swings in halves, a little weaker, so a string half as long gets a push on every second swing, and answers too.
const offOf = (stop) => SAME / stop - 1, swell = (n, stop) => Math.min(1, build(n, offOf(stop)) / TOP + (0.75 * build(n, SAME / 2 / stop - 1)) / TOP);
const MOST = (stop) => Math.max(...range(90, (n) => swell(n, stop)));                       // the hardest it ever swings
const RATE = 16, JUMP = 0.55, FLIGHT = 1.1, G3 = 196;        // swings a second after a pluck as drawn, how hard a string must swing to throw its paper, seconds in the air, and the note of the red string
const leap = (stop) => { for (let n = 0; n < 90; n += 0.5) if (swell(n, stop) >= JUMP) return n / RATE; return Infinity; };
/** The bridge settles into a place where the lengths fit, so a finger can find it. */
const settle = (stop) => { for (const m of [SAME, SAME / 2]) { const d = stop - m, a = Math.abs(d); if (a < 0.03) return m + Math.sign(d) * 0.03 * clamp((a - 0.012) / 0.018); } return stop; };
const camera = (env, s, g) => space(g ?? { look: env.look }, env.tall ? { yaw: s.tallYaw, pitch: s.tallPitch } : { yaw: s.yaw, pitch: s.pitch });

const FAN = { red: 1, fly: 1, tallYaw: -12, tallPitch: 40, side: 0 };
export default {
  ask: "How can plucking one string make another one sound?",
  live: true, still: 0.35, thumb: 0, strip: [2, 4, 6, 7],
  opening: { hum: 1, red: 0, sing: 0, riders: 1, fly: 0, shake: 0, fan: 0, fan2: 0, stop: SAME, yaw: -27, pitch: 40, tallYaw: -77, tallPitch: 50, side: 1 },
  frame: [-450, -230, 900, 480], tall: [-265, -385, 530, 800],
  title: { set: { red: 1, sing: 1, fly: 0.42 }, frame: [-345, -225, 770, 410], tall: [-272, -385, 544, 790], tallRoom: [0, 0.06, 1, 0.78] },
  beats: [
    { say: "Five strings share one wooden box. Small black bridges set their lengths. The red one and the blue one match, so they play the same note.", at: "bl", set: { riders: 0 }, tallRoom: [0, 0.06, 1, 0.82] },
    { say: "Hang a folded paper on every string but the red one, and pluck the red. Soon the blue string throws its paper off. The others stay on.", at: "tr", set: { red: 1, sing: 0.8, fly: 0.2 }, frame: [-235, -262, 500, 312], room: [0, 0, 1, 1], tall: [-190, -290, 400, 660], tallRoom: [0, 0.12, 1, 1] },
    { say: "No finger touched\nthe blue string.", size: "l", at: "tr", set: { red: 1, sing: 1, fly: 0.46 }, frame: [-120, -218, 340, 212], room: [0, 0, 1, 1], tall: [-110, -250, 240, 400], tallRoom: [0, 0.12, 1, 1] },
    { say: "The red one tugs at its bridge, the bridge rocks the thin wood, and the wood rocks every string. Here it is drawn far larger than life.", at: "bl", set: { red: 1, sing: 0.5, shake: 1, fly: 1 }, frame: [-206, -62, 560, 350], room: [0, 0, 1, 1], tall: [-215, -170, 430, 600], tallRoom: [0, 0, 1, 0.82] },
    { say: "Each push is tiny. But each one comes in time with the blue string's own swing, so each one adds a little. Each line is the string two swings after the one before.", at: "r", set: { ...FAN, fan: 1 }, frame: [-330, -430, 790, 640], room: [0, 0, 0.69, 1], tall: [-330, -550, 700, 790], tallRoom: [0, 0.07, 1, 0.8] },
    { say: "The amber string is shorter, so it swings a little faster. The same pushes soon come at the wrong moment and undo what the first ones built.", at: "bl", set: { ...FAN, fan: 1, fan2: 1 }, frame: [-450, -440, 1440, 880], room: [0, 0, 1, 1], tall: [-340, -560, 730, 1110], tallRoom: [0, 0.07, 1, 0.8] },
    { say: "That is resonance. Small pushes, in time with a thing's own swing, build up into a big one.", at: "tl", set: { ...FAN, fan: 1, yaw: -13, pitch: 12, tallYaw: -5, tallPitch: 17 }, frame: [-430, -400, 860, 538], room: [0, 0, 1, 1], tall: [-300, -420, 620, 640], tallRoom: [0, 0.16, 1, 0.88] },
  ],
  play: { say: "Slide the blue string's bridge, then pluck the red string. Two lengths make the paper fly. Find them both.", at: "bl", set: { hum: 0, stop: 0.95, red: 0, sing: 0, fly: 0, fan: 0, yaw: -27, pitch: 40, tallYaw: -77, tallPitch: 50, side: 1 }, frame: [-450, -230, 900, 480], tall: [-265, -385, 530, 800], tallRoom: [0, 0.05, 1, 0.76] },
  handles: [{ key: "stop", min: 0.36, max: 0.98, label: "Length of the blue string", from: 8, at: (s, env) => camera(env, s).p([-B + 2 * B * settle(s.stop), 56, 10]), value: (s) => { const v = settle(s.stop); return `The blue string is ${Math.round((100 * v) / SAME)} percent as long as the red one. Its paper ${leap(v) < 9 ? "flies" : "stays on"}.`; } }],
  buttons: [{ name: "pluck", label: "Pluck the red string", from: 8, lasts: 5, says: "The red string swings. The blue string answers, and throws its paper, only where the lengths fit" }],
  audioLabel: "Hear the strings",
  // The red string is plucked again and again while it swings in the drawing. The blue one is a second tone, as loud as it swings.
  audio(ac, out) {
    const pick = plucks(ac, out), v = voices(ac, out, 1, [1, 0.4, 0.2, 0.1, 0.05]); let last = -9, was = Infinity;
    return { update(s, env) {
      const T = env.since?.pluck ?? Infinity, now = ac.currentTime, stop = settle(s.stop), hz = (G3 * SAME) / stop;
      if (T < 1e6) { if (T < was && T < 0.3) pick(G3, { long: 5, loud: 0.7 }); was = T; last = -9; return v.set(0, hz, 0.5 * swell(T * RATE, stop)); }
      was = Infinity; const on = s.red * s.hum; if (on > 0.5 && now - last > 5) { last = now; pick(G3, { long: 5, loud: 0.7 }); } if (on <= 0.5) last = -9;
      v.set(0, hz, 0.5 * on * Math.max(s.sing, s.fan) * swell(Math.max(0, now - last) * RATE, stop));
    }, stop: v.stop };
  },
  draw(g, s, env) {
    const { look, t, tall } = env, w = camera(env, s, g), T = env.since?.pluck ?? Infinity, plucked = T < 1e6, n = T * RATE, own = settle(s.stop);
    const beat = (blue) => (blue && plucked ? (q * SAME) / own : q) - 0.25; // half the length swings twice as fast
    const q = plucked ? T * 1.6 : t * SLOW, jump = leap(own), fly = plucked ? clamp((T - jump) / FLIGHT) : s.fly, side = tall ? s.side : 0, todo = [];
    // the blue string leaves a copy of itself behind every two swings. The amber one first slides out of the box, then does the same
    const step = tall ? 36 : 26, out = smooth(part(s.fan2, 0, 0.55)), far = tall ? [160, -700] : [735, 0];
    const lines = [...copies(look.cobalt, SAME, [0, 56], step, 15 * s.fan), ...copies(look.amber, 0.8, [far[0] * out, -56 + far[1] * out], step, 15 * part(s.fan2, 0.5, 1), 46 * Math.sin(Math.PI * out), s.fan2)];
    for (const l of lines) shadowOf(g, w, look, l);
    box(g, w, look, s, own, q, tall);
    for (const l of lines) todo.push([l.y, () => copy(g, w, look, l)]);
    SET.forEach((r, i) => todo.push([r.y, () => {
      const blue = r.c === "cobalt", stop = blue ? own : r.stop, red = r.c === "string";
      const amp = red ? 25 * (plucked ? Math.exp(-DIE * n) * clamp(T / 0.05) : s.red) : 23 * (plucked ? swell(n, stop) : s.sing * (blue ? 1 : MOST(stop)));
      wire(g, w, look, r, stop, amp, red ? q : beat(blue), side);
      const hung = smooth(part(s.riders, 0.13 * (i - 1), 0.61 + 0.13 * (i - 1))); // papers come down one after another
      if (!red && hung > 0) rider(g, w, look, [-B + B * stop, r.y, Z + 950 * (1 - hung)], blue ? fly : 0, (blue && fly > 0) || side > 0.5 ? 0 : amp * Math.cos(TAU * beat(blue)));
    }]));
    todo.sort((x, y) => y[0] - x[0]).forEach(([, go]) => go());
  },
  notes: {
    answer: "The plucked string shakes its bridge, the bridge shakes the box, and the box gives every other string a tiny push each swing. A string tuned to the same note is always pushed at the right moment, so the pushes add up and it sounds. On most other strings the pushes fall out of step and cancel. This is called resonance.",
    meet: [
      ["A playground swing", "Small pushes at the right moment send a child high. A push on every second swing works too, because it still comes on time."],
      ["A piano", "Hold down the right pedal, which frees all the strings, and sing one loud note at them. The strings that match your note sing it back."],
      ["A sitar", "Under the strings the player plucks, it has about a dozen thin ones. They mostly ring on their own, whenever a note above matches theirs. Musicians call this sympathetic resonance."],
      ["A radio", "Tuning it changes the natural rate of a small electric circuit. Out of all the stations in the air, the circuit builds up only the one that matches."],
    ],
    number: ["50 swings", "If two strings differ by 1 percent, they are half a swing out of step after 50 swings, and the pushes start to work against the motion. For a guitar's A string, at 110 swings a second, that takes less than half a second."],
    wrong: ["Any sound can break a wine glass if it is loud enough to hurt.", "The note has to match the one the glass makes when you tap it. Then each swing of the air adds to the last. A sound of the wrong pitch, at the same strength, leaves the glass whole."],
    about: { name: "Resonance", wiki: "https://en.wikipedia.org/wiki/Resonance" }, see: ["music/harmonics", "mechanics/pendulum", "sports/pumping-a-swing"],
  },
};

const RED = -B + 2 * B * SAME, wave = (d, q) => Math.sin(TAU * (q * 2 - d / 105)) * Math.exp(-d / 620) * clamp(d / 40), ripple = (x, y, q) => wave(Math.hypot(x - RED, y + 112), q);
function box(g, w, look, s, own, q, tall) {
  const X = 410, Y = 158, H = 62, W = look.spruce, top = [[-X, -Y], [X, -Y], [X, Y], [-X, Y]];
  cast(g, look, top.map((p) => w.p([...p, -H])), tall ? [30, 34] : [34, 44], 0.5);
  w.box({ at: [0, 0, -H], size: [2 * X, 2 * Y, H], color: look.rosewood, top: shade(W, 0.12), width: 1.4 });
  for (let i = 0; i < 7; i++) w.line([[-X, -Y - 0.2, -7 - i * 8], [0, -Y - 0.2, -8.5 - i * 8], [X, -Y - 0.2, -7 - i * 8]], { stroke: shade(look.rosewood, -0.45), width: 0.8, alpha: 0.5, layer: 1 });
  w.done();
  const face = top.map((p) => w.p([...p, 0])), at = (x, y) => w.p([x, y, 0]);
  g.with({ clip: face }, () => {
    const round = (d) => range(45, (i) => at(RED + d * Math.cos((i / 44) * TAU), -112 + d * Math.sin((i / 44) * TAU)));
    if (s.shake > 0.01) for (let d = 740; d > 0; d -= 10) g.poly([...round(d), ...round(Math.max(0, d - 11.5)).reverse()], { fill: shade(W, 0.12 + 0.46 * s.shake * wave(d, q)) });
    g.line(range(44, (j) => range(s.shake > 0.01 ? 56 : 2, (i) => { const x = lerp(-X, X, i / (s.shake > 0.01 ? 55 : 1)), y = lerp(-Y, Y, (j + 0.5) / 44); return w.p([x, y, s.shake * 8 * ripple(x, y, q)]); })), { stroke: shade(W, -0.36), width: 0.8, alpha: 0.42 });
  });
  g.poly(face, { stroke: look.edge, width: 1.3 }).poly([[-X + 9, -Y + 9], [X - 9, -Y + 9], [X - 9, Y - 9], [-X + 9, Y - 9]].map((p) => at(...p)), { stroke: look.rosewood, thick: 3 });
  for (const e of [-1, 1]) { w.shadow([e * B + 12, -8, 1], 16, Y * 0.86, 0); w.box({ at: [e * B, 0, 0], size: [15, 2 * Y - 44, Z - 1], color: look.rosewood, layer: 1 }); for (const r of SET) w.cylinder({ at: [e * (B + 58), r.y, 0], r: 7, h: 17, n: 30, color: look.brass, gloss: 0.5, layer: 2 }); }
  for (const r of SET) { const stop = r.c === "cobalt" ? own : r.stop; w.box({ at: [-B + 2 * B * stop, r.y, 0], size: [13, 40, Z - 1], color: look.ebony, layer: 1 }); }
  w.done();
}
/** One string: tied to a pin, over the bridge, along to its stop, and on to the far pin at rest. */
function wire(g, w, look, r, stop, amp, q, side) {
  const c = look[r.c], th = 4.6, at = (x, z = Z, y = 0) => w.p([x, r.y + y, z]), e = -B + 2 * B * stop, live = (p) => range(61, (i) => { const u = i / 60; const d = amp * Math.sin(Math.PI * u) * Math.cos(TAU * p); return at(lerp(-B, e, u), Z + d * Math.cos((side * Math.PI) / 2), d * Math.sin((side * Math.PI) / 2)); });
  g.line([[-B - 58, 10], [-B, 0], [B, 0], [B + 58, 10]].map(([x]) => w.p([x, r.y - 7, 1])), { stroke: look.shadow, thick: th, alpha: 0.3 });
  g.cord([at(-B - 58, 13), at(-B)], th, c, { light: 0.4 }).cord([at(e), at(B), at(B + 58, 13)], th, mix(c, look.ground, 0.25), { light: 0.4 });
  if (amp > 0.3) for (let i = 0; i < 17; i++) g.line(live((i + 0.3) / 17), { stroke: c, thick: th * 0.9, alpha: 0.24, cap: "butt" });
  g.cord(amp > 0.05 ? live(q) : [at(-B), at(e)], th, c, { light: 0.45 });
}
/** A folded paper astride a string at p. f runs from 0 (sitting) to 1 (lying on the wood) along the path of a thrown thing. */
function rider(g, w, look, p, f, bob = 0) {
  const L = 42, half = 17, open = 0.36, at = add3(p, [96 * f, -26 * f, 3 + bob + 330 * f * (1 - f) - (Z + 2) * f * f]), turn = [["x", f * (360 + 90 - (open * 180) / Math.PI)], ["z", 38 * f]], pt = (q) => add3(turned(q, turn), at);
  const flaps = [-1, 1].map((e) => { const pts = [[-half, 0, 0], [half, 0, 0], [half, e * Math.sin(open) * L, -Math.cos(open) * L], [-half, e * Math.sin(open) * L, -Math.cos(open) * L]], n = turned([0, e * Math.cos(open), Math.sin(open)], turn); return { pts: pts.map(pt), n, d: w.depth(pt([0, (e * Math.sin(open) * L) / 2, (-Math.cos(open) * L) / 2])) }; }).sort((x, y) => y.d - x.d);
  const lift = clamp(at[2] / 160); {
    if (f > 0) g.shadow(w.p([at[0] + 0.35 * at[2], at[1] - 0.3 * at[2] - 8, 1]), 30 + 14 * lift, 17 + 8 * lift, (0.6 - 0.3 * lift) * clamp(f / 0.12));
    for (const m of flaps) { const out = m.n[0] * w.eye[0] + m.n[1] * w.eye[1] + m.n[2] * w.eye[2] > 0; g.poly(m.pts.map(w.p), { fill: shade(w.tone(out ? m.n : m.n.map((v) => -v), look.ivory), 0.18), stroke: look.edge, width: 1.2 }); }
  }
}
/** The same string 1, 3, 5 ... swings after the pluck, one line behind the other. reach (0 to 15): how many have been left behind so far. The line in front leads, and the copies stay where it has been. */
function copies(c, stop, [x, y], step, reach, up = 0, on = reach) {
  if (on <= 0) return []; const off = offOf(stop);
  return range(Math.ceil(reach) + 1, (i) => { const k = Math.min(i, reach); return { c, x, y: y + k * step, z: Z + up, end: -B + 2 * B * stop, h: 165 * (build(1 + 2 * k, off) / build(31, 0)) * clamp(on * 4) }; });
}
const copyAt = (w, { x, y, z, end, h }, u, floor) => w.p([x + lerp(-B, end, u) + (floor ? 16 : 0), y - (floor ? 10 : 0), floor ? -62 : z + h * Math.sin(Math.PI * u)]);
const shadowOf = (g, w, look, l) => { const k = Math.max(clamp((l.y - 150) / 60), clamp((l.x - 500) / 200), clamp((-170 - l.y) / 60)); if (k > 0) g.line([copyAt(w, l, 0, 1), copyAt(w, l, 1, 1)], { stroke: look.shadow, thick: 9, alpha: 0.13 * k }); };
function copy(g, w, look, l) { const pts = range(61, (i) => copyAt(w, l, i / 60)); g.poly(pts, { fill: mix(l.c, look.ground, 0.5), alpha: 0.88 * Math.max(clamp((l.y - 112) / 60), clamp((l.x - 400) / 200), clamp((-100 - l.y) / 60)) }).cord(pts, 5, l.c, { light: 0.45 }); }
