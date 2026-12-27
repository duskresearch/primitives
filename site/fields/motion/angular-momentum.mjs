// A wooden figure on a turning stool with an iron dumbbell in each hand. It pulls them in and the stool turns faster, because the spin they had goes into the body.
// The speeds are worked out: two 5 kg dumbbells at the distance the arms really reach, arms of 3.3 kg each, and 1.1 kg m2 for the wooden body and the stool. Real time.
import { TAU, clamp, lerp, mod, phase, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { figure, print } from "./parts.mjs";

const K = 1.7, HIP = 73, MASS = 5, ARM = 3.3, BODY = 1.1, SLOW = 3, TOP = 9, UNIT = TAU / 9; // speeds are counted in turns per 9 seconds: 3 with arms out, 9 with arms in
const rd = (d) => (d * Math.PI) / 180;
/** The arms, from wide open (0) to folded in (1). */
const arm = (k) => ({ swing: 34 * phase(k, 0.1, 1), out: lerp(88, 30, k), out2: lerp(88, -42, k), bend: 78 * phase(k, 0, 0.45) });
/** Where the left hand is, seen from above: forward, and to the side. The same joints as in figure(). */
const hand = (k) => { const q = arm(k), d = (sw, o) => [Math.sin(rd(sw)) * Math.cos(rd(o)), Math.sin(rd(o))], a = d(q.swing, q.out), b = d(q.swing + q.bend, q.out2); return [(16.5 * a[0] + 20 * b[0]) * K, (10.6 + 16.5 * a[1] + 20 * b[1]) * K]; };
const handUp = (k) => { const q = arm(k), up = (sw, o) => -Math.cos(rd(sw)) * Math.cos(rd(o)); return HIP + (28.5 + 16.5 * up(q.swing, q.out) + 20 * up(q.swing + q.bend, q.out2)) * K; };
const reach = (k) => Math.hypot(...hand(k)), heavy = (k) => { const q = reach(k) / 100, h = 0.18; return BODY + 2 * MASS * q * q + (2 * ARM * (h * h + h * q + q * q)) / 3; };
const TABLE = range(201, (i) => { const k = i / 200; return { k, n: (SLOW * heavy(0)) / heavy(k), r: reach(k) }; });
const look4 = (key, v, want) => { let i = 1; const up = TABLE[200][key] > TABLE[0][key]; while (i < 200 && (up ? TABLE[i][key] < v : TABLE[i][key] > v)) i++; const a = TABLE[i - 1], b = TABLE[i]; return lerp(a[want], b[want], clamp((v - a[key]) / (b[key] - a[key] || 1))); };
const armsAt = (n) => (n <= SLOW ? 0 : look4("n", n, "k"));
const wrap = (a) => mod(a + Math.PI, TAU) - Math.PI;
/** Which way it faces after t seconds at n. Whole numbers of n join up with each other, so changing the arms never makes it jump. hold: 1 stops it at the angle `at`. */
const facing = (n, t, hold, at) => { const one = wrap(UNIT * t); return at + (1 - hold) * (wrap(SLOW * one - at) + (n - SLOW) * one); };
const onPage = (s, [x, y, z]) => { const p = rd(s.pitch); return [x, -(y * Math.sin(p) + z * Math.cos(p))]; };

const BELL = [[0.02, -10], [5, -10], [6, -9], [6, -6.4], [5, -5.4], [1.5, -5], [1.5, 5], [5, 5.4], [6, 6.4], [6, 9], [5, 10], [0.02, 10]];
function stage(g, w, look, face, pitch) {
  const v = space(g, { yaw: 0, pitch: pitch }); v.shadow([4, -4, -4], 112, 112, 0.5); v.done(); const f = space(g, { yaw: 0, pitch }); f.cylinder({ at: [0, 0, -4], r: 104, h: 4, color: look.wood, top: look.cream }).done();
  w.paint([0, 0, 0], () => { const at = (a, q) => w.p([q * Math.cos(a), q * Math.sin(a), 0]), ring = (q) => range(121, (i) => at((i / 120) * TAU, q)); g.line([ring(100), ring(90)], { stroke: look.edge, width: 1 }).line(range(72, (i) => [at((i / 72) * TAU, i % 6 ? 95 : 90), at((i / 72) * TAU, 100)]), { stroke: look.edge, width: 1 }); }, { layer: -8 });
  w.shadow([1, -1, 0], 30, 30, 0.5).lathe({ at: [0, 0, 0], profile: [[0.02, 0], [25, 0], [25, 2.4], [22, 3.6], [6, 5.2], [4.2, 8], [4.2, 30], [0.02, 30]], n: 48, color: look.steel, gloss: 0.5, creases: [1, 2], layer: -7 });
  w.cylinder({ at: [0, 0, 26], r: 2.8, h: HIP - 38, color: shade(look.steel, 0.25), gloss: 0.7, layer: -6.5 }); // the polished post
  const u = (a, q, z) => [q * Math.cos(face + a), q * Math.sin(face + a), z]; // the parts that turn: a ring for the feet and the seat
  w.tube({ points: range(36, (i) => u((i / 36) * TAU, 23, 23)), closed: true, r: 1.3, color: look.brass }); for (const a of [0.9, 0.9 + TAU / 3, 0.9 + (2 * TAU) / 3]) w.tube({ points: [u(a, 3, 27), u(a, 23, 23)], r: 0.9, color: look.brass });
  w.cylinder({ at: [0, 0, 28], r: 4.6, h: 5, color: look.brass, gloss: 0.5 });
  w.lathe({ at: [0, 0, HIP - 15.5], profile: [[0.02, 0], [17, 0], [18.5, 1.4], [18.5, 3.6], [17, 5], [0.02, 5.4]], n: 48, color: shade(look.wood, -0.28), gloss: 0.3, creases: [], layer: -1 });
}

export default {
  ask: "Why do you spin faster when you pull your arms in?",
  live: true, still: 0.62,
  opening: { pitch: 13, n: SLOW, k: 0, free: 0, hold: 0, at: 0, speed: 0, both: 0, brought: 0 },
  frame: [-108, -170, 216, 190], tall: [-88, -172, 176, 200],
  title: { set: {}, frame: [-84, -166, 168, 132], tall: [-85.5, -172, 171, 194], at: "l" },
  beats: [
    { say: "A wooden figure turns on a stool and holds two iron dumbbells out wide. One push, and it goes around once every three seconds.", at: "r", set: { pitch: 24 }, frame: [-106, -160, 212, 206], tall: [-92, -172, 184, 206] },
    { say: "It pulls the dumbbells in and turns three times as fast.", size: "l", at: "l", set: { n: 9, pitch: 10 }, frame: [-50, -162, 100, 98], tall: [-44, -166, 88, 116] },
    { say: "Look down from above, with the arms out again. The dumbbells ride a big circle, so they move fast. Close to the middle, everything moves slowly.", at: "r", set: { pitch: 89, speed: 1 }, frame: [-114, -122, 228, 240], tall: [-100, -112, 200, 224] },
    { say: "Bring a dumbbell in, and its speed now carries it around a much smaller circle. It gets around sooner, and it takes the arm and the whole body with it.", at: "tl", set: { pitch: 89, n: SLOW, k: 0.6, free: 1, hold: 1, at: -1.2, brought: 1 }, frame: [-42, -56, 128, 94], tall: [-13, -50, 101, 92], room: [0, 0, 1, 1], flood: "cream" },
    { say: "Nobody gave it a second push. The dumbbells handed some of their spin to the body, and that whirls it around. The total, called angular momentum, stays the same unless something outside twists it.", at: "l", set: { n: 9, pitch: 50, both: 1 }, frame: [-92, -146, 184, 164], tall: [-88, -160, 176, 200] },
  ],
  play: { say: "Drag the ring that the dumbbells ride on. Get one turn down to a single second.", at: "r", set: { pitch: 20, n: 5, both: 0 }, frame: [-108, -164, 216, 218], tall: [-94, -170, 188, 262] },
  handles: [{ key: "n", min: SLOW, max: TOP, step: 1, glide: true, label: "How far in the dumbbells are", from: 6, value: (s) => `One turn takes ${(9 / s.n).toFixed(1)} seconds, with the dumbbells ${Math.round(reach(armsAt(s.n)))} centimeters from the middle`, at: (s) => onPage(s, [reach(armsAt(s.n)), 0, handUp(armsAt(s.n))]), drag: ([x]) => { const q = clamp(Math.abs(x), TABLE[200].r, TABLE[0].r); return clamp(look4("r", q, "n"), SLOW, TOP); } }],
  thumb: 0, strip: [1, 2, 3, 5],
  draw(g, s, env) {
    const { look } = env, w = space(g, { yaw: 0, pitch: s.pitch }), k = lerp(armsAt(s.n), s.k, s.free), face = facing(s.n, env.t, s.hold, s.at), q = arm(k), spin = s.n * UNIT, wide = reach(k);
    stage(g, w, look, face, s.pitch);
    const leg = { swing: 74, bend: 112, out: 7 }, who = figure(w, look, { at: [0, 0, 0], tall: 170, face: (face * 180) / Math.PI, up: HIP - 48.5, armL: q, armR: q, legL: leg, legR: { ...leg, swing: 70, bend: 106 }, n: 20 });
    const hands = [who.left, who.right], high = who.left[2], polarOf = (p) => [Math.hypot(p[0], p[1]), Math.atan2(p[1], p[0])];
    // ---- the ring the dumbbells ride on, and the places a flash caught them, ten each second
    const circle = (rad, z, a) => range(24, (i) => w.line(range(7, (j) => { const b = ((i + j / 6) / 24) * TAU; return [rad * Math.cos(b), rad * Math.sin(b), z]; }), { stroke: look.marble, thick: env.hands ? 1.1 : 0.7, cap: "butt", alpha: a }));
    if (s.brought < 1) circle(wide, high, 0.55 * (1 - s.brought)); if (s.both > 0) circle(TABLE[0].r, handUp(0), 0.35 * s.both);
    const gap = spin * 0.1, since = mod(env.t, 0.1) * (1 - s.hold);
    if (s.brought < 1) hands.forEach((h) => { const [rad, a0] = polarOf(h); range(Math.ceil(Math.PI / gap) + 1, (j) => { const back = spin * since + (j + (s.hold ? 1 : 0)) * gap, a = a0 - back, fade = clamp(1 - back / Math.PI) * (1 - s.brought); if (fade > 0.02) { const p = [rad * Math.cos(a), rad * Math.sin(a), high]; w.paint(p, () => print(g, look, w.p(p), { r: 2.5, alpha: fade })); } }); });
    // ---- the iron dumbbells, red so they are easy to follow
    for (const h of hands) w.lathe({ at: h, turn: [["y", 90], ["z", (face * 180) / Math.PI]], profile: BELL, n: 36, color: look.marble, gloss: 0.45, creases: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] });
    w.done();
    // ---- speeds, drawn on the arms, all to one scale
    const per = lerp(0.42, 0.24, s.brought), go = (p, v, color, thick, a = 1) => { const [rad, b] = polarOf(p), L = v * per; if (L * a < 1) return; const e = [p[0] - Math.sin(b) * L * a, p[1] + Math.cos(b) * L * a, p[2]]; g.arrow(w.p(p), w.p(e), { stroke: color, thick, alpha: clamp(a * 5) }); };
    const speed = s.speed * phase(s.pitch, 66, 88); if (speed > 0) hands.forEach((h, i) => { const at = (f) => [h[0] * f, h[1] * f, high + 6]; for (const [f, m] of [[0.27, 0], [0.52, 0.15], [0.76, 0.3]]) go(at(f), wide * f * spin, look.edge, 1.5, phase(speed, m, m + 0.5)); go(at(1), wide * spin, look.marble, 2.4, phase(speed, 0.4, 1)); });
    if (s.brought > 0) {
      const b = phase(s.brought, 0.2, 1), h = who.left, [rad, a0] = polarOf(h), far = TABLE[0].r, side = Math.atan2(h[1], h[0]) - face, path = range(41, (i) => { const u = i / 40, kk = k * u, p = hand(kk), a = face + Math.atan2(p[1], p[0]) - spin * 0.45 * (1 - u); return [Math.hypot(...p) * Math.cos(a), Math.hypot(...p) * Math.sin(a), high]; });
      g.line(path.map((p) => w.p(p)), { stroke: look.marble, thick: 0.7, alpha: b, dash: [2.4, 1.8] }); for (const i of [0, 10, 20, 30]) print(g, look, w.p(path[i]), { r: 3.4, alpha: b * (0.5 + i / 80) });
      const up = [h[0], h[1], h[2] + 7], beside = [h[0] * (1 - 11 / rad), h[1] * (1 - 11 / rad), h[2] + 7]; go(beside, (rad - 11) * spin, look.edge, 1.7, b); go(up, far * spin, look.marble, 2.6, b);
      const tip = (p, v) => { const [, c] = polarOf(p); return w.p([p[0] - Math.sin(c) * v * per, p[1] + Math.cos(c) * v * per, p[2]]); }, A = tip(up, far * spin), B = tip(beside, (rad - 11) * spin); g.label("Dumbbell", [A[0], A[1] - 4], { size: env.tall ? 15 : 19, alpha: phase(b, 0.6, 1), color: shade(look.marble, -0.45) }).label("Arm, before", [B[0], B[1] - 4], { size: env.tall ? 15 : 19, alpha: phase(b, 0.6, 1), color: look.ink });
    }
    if (env.hands) g.label(`One turn takes ${(9 / Math.max(1, Math.round(s.n))).toFixed(1)} seconds`, w.p([0, -104, env.tall ? -30 : -22]), { size: env.tall ? 22 : 26, serif: true, italic: true });
  },
  notes: {
    answer: "Because the spin you have must go somewhere. Hands held out wide ride a big circle and move fast. Pull them in and that speed carries them around a smaller circle, so they get around sooner and take the body with them. The total amount of spin, called angular momentum, stays the same unless something outside twists you.",
    meet: [
      ["Figure skaters", "A skater starts a spin with arms and one leg spread wide, then pulls them in tight. To stop, the arms open again and the spin slows at once."],
      ["Springboard divers", "A diver leaves the board with all the spin there will be. Curling into a ball makes it fast, and stretching out slows it for a clean entry."],
      ["The Moon", "Tides slow the turning Earth a little, and the spin it loses goes to the Moon. That moves the Moon about 3.8 centimeters farther away every year."],
      ["Dead stars", "When the core of a big star collapses it can become a ball about 20 kilometers across. It keeps its spin, so it can end up turning many times a second."],
    ],
    number: ["716", "Turns per second of the fastest known neutron star. A collapse set it spinning, and gas falling in from a companion star sped it up."],
    about: { name: "Angular momentum", wiki: "https://en.wikipedia.org/wiki/Angular_momentum" }, see: ["motion/centripetal-force", "motion/moment-of-inertia", "astronomy/tides", "astronomy/tidal-locking"],
  },
};
