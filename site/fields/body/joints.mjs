import { clamp, lerp, range, smooth, TAU } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { AXIS, after, eye, put, skeleton, spin, STILL } from "./_joints.mjs";

// Millimeters, from the middle of the hip joint. flex swings the thigh forward, out swings it sideways, bend folds the knee, side pushes the shin over.
const KNEE = [0, -26, -424], ANKLE = [0, 0, -822], REACH = 455;
const LOOP = 17, KICK = 4.6; // seconds for the knee to draw its whole figure, and for the shin to swing out and back
const wander = (t) => { const q = (t / LOOP) * TAU; return [44 + 48 * Math.sin(3 * q), 9 + 27 * Math.sin(4 * q + 0.9)]; };
const kick = (t, mid, far) => mid - far * Math.cos((t / KICK) * TAU);
const thigh = (flex, out) => after(spin("x", -flex), spin("y", -out));
/** Every pose for the current numbers. */
function pose(s, env) {
  const [wf, wo] = wander(env.t), flex = lerp(s.flex, wf, s.roam), out = lerp(s.out, wo, s.roam), bend = lerp(s.bend, kick(env.t, s.mid, s.far), s.swing), side = s.side * (0.72 + 0.28 * Math.sin(env.t * 2.6)), T = thigh(flex, out);
  const F = { r: T.r, t: [0.66, -0.24, -0.71].map((v) => v * s.apart) }, K = after(F, after(spin("x", bend, AXIS), after(spin("y", -side, [24, 0, -440]), { ...STILL, t: [0, 0, -s.drop] })));
  return { flex, out, bend, side, F, K, cam: eye(s.az, s.el, s.roll * (env.tall ? 0.5 : 1)) };
}
const page = (cam, p) => put(cam, p).slice(0, 2);
const onSphere = (flex, out) => { const a = (out * Math.PI) / 180, f = (flex * Math.PI) / 180; return [Math.sin(a), -Math.cos(a) * Math.sin(f), -Math.cos(a) * Math.cos(f)].map((v) => v * REACH); };

export default {
  ask: "Why can your hip swing in circles when your knee only bends?",
  live: true, still: 3.4,
  opening: { az: 28, el: 10, roll: 0, flex: 0, out: 0, bend: 0, side: 0, apart: 0, drop: 700, lift: 420, roam: 0, swing: 0, web: 0, rail: 0, straps: 0, mid: 62, far: 58, open: 0 },
  frame: [-300, -120, 600, 640], tall: [-200, -120, 400, 640],
  title: { set: { roll: -56, az: 152, el: 6 }, frame: [-34, -46, 452, 318], tall: [-46, -60, 292, 460], at: "bl", room: [0.1, 0.07, 1, 0.98] },
  beats: [
    { say: "The bone in your thigh has a different shape at each end. At the top is a ball.", at: "l", set: { az: 20, el: 14 }, frame: [-58, -48, 150, 125], tall: [-42, -48, 124, 150] },
    { say: "It fits into a cup in the hip bone. A ball is the same shape from every side, so nothing in the cup stops it from turning any way at all.", at: "l", set: { az: 32, el: 6, apart: 34, lift: 0 }, frame: [-105, -125, 250, 215], tall: [-105, -140, 210, 250] },
    { say: "So the leg swings forward, out to the side, and around in circles. The line is where the knee has been.", at: "r", set: { az: 38, el: 16, lift: 0, roam: 1, web: 1 }, frame: [-350, -170, 640, 640], tall: [-310, -175, 510, 760] },
    { say: "At the bottom of the same bone are two round knuckles, side by side like a pair of wheels. The kneecap is left off so you can see them.", at: "r", set: { az: -16, el: -14, lift: 420 }, frame: [-75, 345, 150, 120], tall: [-53, 300, 106, 170] },
    { say: "Cut the knee open, and a knuckle rocks and slides in a shallow dish on the shin bone. Both wear a wet coat of cartilage, about as slippery as a skate on ice.", at: "l", set: { az: 74, el: 7, drop: 0, swing: 1, mid: 42, far: 34, open: 1 }, frame: [-72, 338, 165, 150], tall: [-62, 303, 130, 200], room: [0.36, 0, 1, 1] },
    { say: "The shin swings back and forth along one line. A small twist is left out here.", size: "l", at: "l", set: { az: 78, el: 8, drop: 0, swing: 1, rail: 1 }, frame: [-60, 185, 540, 665], tall: [-44, 170, 460, 700] },
    { say: "Push it sideways, and one knuckle has to lift out of its dish. The strap on that side, called a ligament, pulls tight and stops it.", at: "r", set: { az: 0, el: 9, drop: 0, side: 11, straps: 1, bend: 0 }, frame: [-85, 330, 170, 190], tall: [-80, 320, 160, 210] },
    { say: "Your hip is a ball in a cup, and a ball can turn any way. Your knee is two wheels side by side, and they mostly roll one way.", at: "r", set: { az: 46, el: 13, lift: 0, drop: 0, roam: 1, swing: 1, web: 1, rail: 1, straps: 1 }, frame: [-470, -180, 820, 960], tall: [-430, -170, 690, 1010] },
  ],
  play: { say: "Pull the knee wherever you like. Then pull the ankle, and try to get the shin off its line.", at: "tr", room: [0.045, 0, 0.845, 1], set: { az: 46, el: 13, lift: 0, drop: 0, web: 1, rail: 1, straps: 1, roam: 0, swing: 0, flex: 44, out: 12, bend: 58 }, frame: [-560, -235, 1130, 1035], tall: [-430, -175, 700, 1010] },
  handles: [
    { key: "flex", keys: ["flex", "out"], ranges: { flex: [-15, 105], out: [-20, 42] }, min: -15, max: 105, label: ["How far the thigh swings forward, in degrees", "How far the thigh swings out to the side, in degrees"], from: 9, value: (s) => `The thigh is ${Math.abs(Math.round(s.flex))} degrees ${s.flex < 0 ? "back" : "forward"} and ${Math.abs(Math.round(s.out))} degrees ${s.out < 0 ? "across the body" : "out to the side"}`, at: (s, env) => { const P = pose(s, env); return page(P.cam, put(P.F, KNEE)); }, drag: (p, s, env) => nearest(p, (f, o) => page(pose(s, env).cam, put(thigh(f, o), KNEE)), [-15, 105], [-20, 42], [s.flex, s.out]) },
    { key: "bend", min: 0, max: 135, label: "How far the knee bends, in degrees", from: 9, value: (s) => (s.bend < 3 ? "The leg is straight" : `The knee is bent ${Math.round(s.bend)} degrees, and the shin is still on its line`), at: (s, env) => { const P = pose(s, env); return page(P.cam, put(P.K, ANKLE)); }, drag: (p, s, env) => { const P = pose(s, env); return nearest(p, (b) => page(P.cam, put(after(P.F, spin("x", b, AXIS)), ANKLE)), [0, 135], [0, 0], [s.bend, 0]).flex; } },
  ],
  thumb: 1, strip: [0, 3, 6, 7],
  draw(g, s, env) {
    const { look } = env, P = pose(s, env), { cam } = P, cut = s.open > 0.01 ? Math.round(2 * lerp(47, 22, s.open)) / 2 : 99, bones = [{ name: "femur", pose: P.F, cut }], mark = mix(look.muscle, look.ink, 0.22);
    if (s.lift < 419) bones.unshift({ name: "hip", pose: { ...STILL, t: [s.lift * 0.12, 0, s.lift] } });
    if (s.drop < 699) bones.push({ name: "tibia", pose: P.K, cut }, { name: "fibula", pose: after(P.K, { ...STILL, t: [0, 0, -330 * s.open] }) });
    if (s.web > 0.01) web(g, look, cam, s.web, env.t, s.roam, mark, [s.flex, s.out]);
    if (s.rail > 0.01) rail(g, look, P, s.rail, mark);
    // the straps: one down each side, longer than the shortest way when slack, straight when pulled
    const cord = mix(look.bone, look.muscle, 0.42), band = (a, b, out, rest, lift = 3) => { const A = put(P.F, a), B = put(P.K, b), L = Math.hypot(...A.map((v, i) => v - B[i])), slack = Math.sqrt(Math.max(0, rest * rest - L * L)) * 0.13, n = P.F.r.map((q) => q[0] * out); return range(41, (i) => { const u = (1 - Math.cos((Math.PI * i) / 40)) / 2, k = 4 * u * (1 - u) * (lift + slack); return A.map((v, m) => lerp(v, B[m], u) + n[m] * k); }); };
    const straps = s.straps > 0.01 ? [{ pts: band([-40, -4, -404], [-14, -10, -526], -1, 117, 8), thick: 10 * s.straps, color: cord, near: 18 }, { pts: band([42, 7, -408], [41, 17, -474], 1, 70), thick: 6 * s.straps, color: cord, near: 5 }] : [];
    skeleton(g, look, cam, bones, straps, env.view);
  },
  notes: {
    answer: "The two joints have different shapes. The top of the thigh bone is a ball in a cup, and a ball can turn in any direction. The bottom has two rounded knuckles side by side, like a pair of wheels on the shin bone, so the knee mostly swings along one line. Straps stop it from tipping sideways.",
    meet: [["Your arm", "It is built the same way: a ball at the shoulder, a hinge at the elbow. The shoulder's cup is much shallower, so it moves further and slips out more often."], ["Cracking knuckles", "Pulling a joint apart lowers the pressure in its fluid, and [a gas bubble forms](https://doi.org/10.1371/journal.pone.0119470). The pop comes from that bubble, though scientists still argue about how. The bones never touch."], ["New hips", "Surgeons replace a worn hip with a metal or ceramic ball on a stem and a smooth plastic cup."], ["Your thumb", "Its lowest joint has two saddles, one sitting across the other. That is why the thumb can reach across to every finger."]],
    number: ["135°", "About how far a knee can bend. Sideways it gives only a few degrees before the straps pull tight."],
    wrong: ["The knee is a plain hinge, like the one on a door.", "It is close to one. But once it is bent, the shin can also twist a little, which is why you can turn your foot in and out while sitting."],
    about: { name: "Synovial joint", wiki: "https://en.wikipedia.org/wiki/Synovial_joint" }, see: ["mechanics/bearing", "body/opposing-muscles", "mechanics/leverage", "animals/gaits"],
  },
};

/** The pose that brings a point closest to the finger: look everywhere first, then close in. */
function nearest(p, f, [a0, a1], [b0, b1], now) {
  let best = [1e9, now[0], now[1]]; const test = (a, b) => { a = clamp(a, a0, a1); b = clamp(b, b0, b1); const q = f(a, b), d = Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.06 * Math.hypot(a - now[0], b - now[1]); if (d < best[0]) best = [d, a, b]; };
  for (let i = 0; i <= 14; i++) for (let j = 0; j <= (b1 > b0 ? 10 : 0); j++) test(lerp(a0, a1, i / 14), lerp(b0, b1, j / 10));
  for (let step = 5; step > 0.05; step /= 2) for (let r = 0; r < 2; r++) { const [, a, b] = best; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) test(a + i * step, b + j * step); }
  return { flex: best[1], out: best[2] };
}
/** Everywhere the knee can go, on a ball around the hip, and the line it has drawn there. It unrolls from where the knee is. */
function web(g, look, cam, a, t, roam, mark, from) {
  const e = smooth(clamp(a)), out = (f, o) => [lerp(from[0], f, e), lerp(from[1], o, e)], grid = (f, o) => page(cam, onSphere(...out(f, o))), F = range(13, (i) => -15 + i * 10), O = range(9, (i) => -20 + i * 7.75), been = (q) => { const [f, o] = wander(q); return page(cam, onSphere(lerp(from[0], f, roam), lerp(from[1], o, roam))); };
  g.with({ alpha: smooth(clamp((a - 0.2) / 0.35)) }, () => {
    const tint = mix(look.ground, look.muscle, 0.2); for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) g.poly([grid(F[i], O[j]), grid(F[i + 1], O[j]), grid(F[i + 1], O[j + 1]), grid(F[i], O[j + 1])], { fill: tint, stroke: tint, width: 0.8 });
    g.line([...F.map((f) => O.map((o) => grid(f, o))), ...O.map((o) => F.map((f) => grid(f, o)))], { stroke: mix(look.ground, look.muscle, 0.5), width: 0.8 });
    if (roam > 0.01) { const all = range(241, (i) => been((i / 240) * LOOP)); g.line(all, { stroke: mix(look.ground, look.muscle, 0.72), thick: 3, alpha: roam * roam }); for (let i = 0; i < 40; i++) g.line(range(4, (k) => been(t - ((i + k / 3) / 40) * 5.5)), { stroke: mark, thick: 7 * (1 - i / 40) + 2, alpha: roam * roam * (1 - i / 40), cap: "butt" }); }
  });
}
/** The one line the ankle can follow. It opens like a fan from where the shin is. */
function rail(g, look, P, a, mark) {
  const e = smooth(clamp(a)), at = (b, r = 1) => { const q = put(after(P.F, spin("x", b, AXIS)), [0, AXIS[1] + (ANKLE[1] - AXIS[1]) * r, AXIS[2] + (ANKLE[2] - AXIS[2]) * r]); return page(P.cam, q); }, line = range(46, (i) => at(lerp(P.bend, i * 3, e)));
  g.with({ alpha: Math.min(1, a * 5) }, () => { g.poly([at(0, 0), ...line], { fill: mix(look.ground, look.muscle, 0.2) }).line(line, { stroke: mark, thick: 6, cap: "round" }); });
}
