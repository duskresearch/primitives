// A marble on a cord runs round a slate bench. The cord goes down a hole to hanging brass weights, so the pull toward the middle is something you can count.
// Everything is real: a 56 g marble, 16 cm from the middle, held by 100 g. It goes round in 0.6 s, twelve flashes of a twentieth of a second. The clock runs at one fifth speed.
import { TAU, clamp, hash, lerp, mod, phase, polar, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { G, R, REST, marble, print } from "./parts.mjs";

const r = 16, LAP = 0.6, V = (TAU * r) / LAP, FLASH = 0.05, STEP = TAU / 12, SLOW = 5, CUT = -TAU / 4, HAND = 3; // in the hand the clock runs at a third of the real speed
const FRONT = -26, BACK = 26, THICK = 4, HANG = -31; // the bench, front to back, and how far down the weights hang
const PIN = [37, 9.5], PINR = 1.9; // the skittle
const wrap = (a) => mod(a + Math.PI, TAU) - Math.PI, unit3 = (a) => [Math.cos(a), Math.sin(a)];
const mul = (A, B) => A.map((q) => [0, 1, 2].map((j) => q[0] * B[0][j] + q[1] * B[1][j] + q[2] * B[2][j])), rx = (a) => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]], rz = (a) => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
/** The marble rolls about the line of the cord, so the cord never winds up. a: where on the circle it is (or left it), far: how far it has rolled. */
const turnAt = (a, far, pitch) => { const p = (pitch * Math.PI) / 180; return mul([[1, 0, 0], [0, Math.sin(p), Math.cos(p)], [0, -Math.cos(p), Math.sin(p)]], mul(rz(a), mul(rx(-far / R), REST))); };
/** Where a marble is t seconds after its cord was cut at the angle a: straight on, and down once it is over an edge of the bench. */
const straight = (a, t) => { const [c, q] = unit3(a), x = r * c - V * t * q, y = r * q + V * t * c, side = c > 0 ? BACK + 2 : FRONT - 2, over = t > 0 && c && (y - side) * Math.sign(c) > 0 ? t - (side - r * q) / (V * c) : 0; return [x, y, R - (G * over * over) / 2]; };
/** How close the marble comes to the skittle if the cord is cut at a. */
const missed = (a) => { const [c, q] = unit3(a), dx = PIN[0] - r * c, dy = PIN[1] - r * q, along = Math.max(0, dy * c - dx * q); return Math.hypot(dx + q * along, dy - c * along); };
/** The skittle in the way: when the marble gets to it, or Infinity. */
const meets = (a) => { const [c, q] = unit3(a), d = [-q, c], dx = PIN[0] - r * c, dy = PIN[1] - r * q, along = dx * d[0] + dy * d[1], off = Math.abs(dx * d[1] - dy * d[0]); return along > 0 && off < R + PINR ? { t: (along - Math.sqrt((R + PINR) ** 2 - off * off)) / V, dir: Math.atan2(d[1], d[0]) } : null; };

function bench(g, w, look, slate) {
  w.box({ at: [0, (FRONT + BACK) / 2, -THICK], size: [420, BACK - FRONT, THICK], color: slate, layer: -4 });
  for (const [y, k] of [[BACK + 1.6, -4], [FRONT - 1.6, -2]]) w.box({ at: [0, y, -THICK - 0.8], size: [420, 3.2, THICK + 0.8], color: look.wood, layer: k });
  w.paint([0, 0, 0], () => {
    g.line(range(46, (i) => { const x = -110 + hash(i, 1) * 220, y = FRONT + 1 + hash(i, 2) * (BACK - FRONT - 2), l = 4 + hash(i, 3) * 16; return [w.p([x, y, 0]), w.p([x + l, y + (hash(i, 4) - 0.5) * 1.6, 0])]; }), { stroke: mix(slate, look.sea, 0.45), width: 0.8, alpha: 0.4 });
    g.line(range(97, (i) => { const [c, q] = unit3((i / 96) * TAU); return w.p([r * c, r * q, 0]); }), { stroke: look.cream, thick: 0.22, alpha: 0.28 });
  }, { layer: -3 });
  w.paint([0, 0, 0], () => g.line(range(30, (i) => { const x = -105 + i * 7.3 + hash(i, 7) * 5, z = -0.6 - hash(i, 8) * 3.4; return [w.p([x, FRONT - 3.2, z]), w.p([x + 5 + hash(i, 9) * 9, FRONT - 3.2, z])]; }), { stroke: shade(look.wood, -0.42), width: 0.7, alpha: 0.55 }), { layer: -1.9 });
}
/** The brass weights on their hanger, 100 g each. The hanger is counted in the first. Extra ones slide on from the right. */
function hanging(g, w, look, n, drop) {
  const z0 = HANG - drop, h = 1.04;
  w.tube({ points: [[0, 0, Math.min(-1, r - 3 - drop)], [0, 0, z0 + 6.4]], r: 0.17, color: look.cream, layer: -8 });
  w.cylinder({ at: [0, 0, z0 - 0.4], r: 2.2, h: 0.4, color: look.brass, layer: -7.9 }).cylinder({ at: [0, 0, z0], r: 0.3, h: 6, color: look.brass, layer: -7.8 }).sphere({ at: [0, 0, z0 + 6.2], r: 0.55, color: look.brass, layer: -7.7 });
  range(4, (i) => { const k = clamp(n - i); if (k > 0) w.cylinder({ at: [(1 - k) * 90, 0, z0 + i * (h + 0.06)], r: 1.95, h, color: shade(look.brass, i % 2 ? 0.1 : 0), gloss: 0.6, layer: -7.6 + i * 0.1 }); });
}
const skittle = (w, look, down, dir, away, slid) => { const go = down * 2 + slid; w.shadow([PIN[0] + away + Math.cos(dir) * (go + down * 4), PIN[1] + Math.sin(dir) * (go + down * 4), 0], 2.6, 2.6, 0.6); w.lathe({ at: [PIN[0] + away + Math.cos(dir) * go, PIN[1] + Math.sin(dir) * go, down * 1.5], turn: [["y", 90 * down], ["z", (dir * 180) / Math.PI]], profile: [[0.02, 0], [1.3, 0], [1.5, 0.3], [1.9, 2.8], [1.7, 4.4], [0.8, 6.6], [0.75, 7.2], [1.15, 8.2], [1.05, 9.1], [0.5, 9.7], [0.02, 9.8]], n: 36, color: look.brass, gloss: 0.6 }); };
/** Your own run: the marble gathers speed, goes once around at full speed, and the cord is cut. Its speed is the same just before the cut and just after it. */
const RAMP = 0.7, ROUND = LAP * HAND + RAMP / 2, swing = (t) => (TAU / (LAP * HAND)) * (t < RAMP ? (t * t) / (2 * RAMP) : Math.min(t, ROUND) - RAMP / 2);
const onPage = (s, [x, y, z]) => { const p = (s.pitch * Math.PI) / 180; return [x, -(y * Math.sin(p) + z * Math.cos(p))]; };

export default {
  ask: "What keeps a marble going around in a circle?",
  live: true, still: 1.18,
  opening: { pitch: 50, load: 1, fast: 0, hold: 0, at: CUT, pull: 0, cut: 0, bend: 0, wheel: 0, pin: 0, quiet: 0 },
  frame: [-33, -25, 66, 60], tall: [-21, -24, 42, 62],
  title: { set: {}, frame: [-24, -22.5, 48, 47], tall: [-19, -20, 38, 50], at: "bl" },
  beats: [
    { say: "A marble on a cord runs around and around. The cord goes down through a hole in the bench, and a brass weight hangs from it.", at: "br", set: { pitch: 30 }, frame: [-26, -16.5, 52, 52], tall: [-19, -14, 38, 50] },
    { say: "The weight pulls the cord, and the cord pulls the marble toward the middle. A cord can't push, and it can't pull sideways.", at: "tl", set: { pitch: 38, hold: 1, pull: 1, quiet: 1 }, frame: [-15.5, -6.4, 29, 18], tall: [-9, -9, 18, 24], room: [0, 0, 1, 1], flood: "night" },
    { say: "Cut the cord, and the marble goes straight on.", size: "l", at: "bl", set: { pitch: 90, hold: 1, cut: 4.6 }, frame: [-27, -31, 82, 70], tall: [-19, -32, 62, 66] },
    { say: "With the cord back on, the marble still heads for the pale one, straight ahead. In the tenth of a second it needs to get there, the cord pulls it in to the circle.", at: "r", set: { pitch: 90, hold: 1, at: CUT + 2 * STEP, bend: 1, quiet: 0.5 }, frame: [-8, -4, 28, 24], tall: [-5, -3, 27, 26], flood: "night" },
    { say: "To go around twice as fast, the marble needs four weights. It has twice the speed to turn, and half the time to turn it in.", at: "br", set: { pitch: 34, fast: 1, load: 4, pull: 1 }, frame: [-25, -19.5, 50, 55], tall: [-19, -14, 38, 50] },
    { say: "The steady pull toward the middle is called centripetal force. At every moment it bends the marble's path a little, and all the little bends add up to a circle.", at: "bl", set: { pitch: 90, bend: 1, wheel: 1 }, frame: [-40, -31, 80, 68], tall: [-26, -30, 52, 62] },
  ],
  play: { say: "Drag the marble around the circle,\nthen cut the cord there. Find the spot\nthat sends it into the brass skittle.", at: "bl", set: { pitch: 52, hold: 1, pin: 1, at: Math.atan2(PIN[1], PIN[0]), load: 1, fast: 0, pull: 0, bend: 0, wheel: 0, cut: 0 }, frame: [-26, -23.5, 74, 57.5], tall: [-19, -26, 61, 64] },
  handles: [{ key: "at", min: -3.05, max: 3.05, label: "Where on the circle the cord is cut", value: (s) => `Cut here, the marble ${meets(s.at) ? "goes straight into the skittle" : `runs past the skittle, ${Math.round(missed(s.at))} centimeters away from it`}`, from: 7, at: (s) => onPage(s, [r * Math.cos(s.at), r * Math.sin(s.at), R]), drag: ([x, y], s) => { const p = (s.pitch * Math.PI) / 180; return Math.atan2(-(y + R * Math.cos(p)) / Math.sin(p), x); } }],
  buttons: [{ name: "cut", label: "Cut the cord", from: 7, lasts: 4.7 }],
  thumb: 0, strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const { look } = env, slate = look.night, w = space(g, { yaw: 0, pitch: s.pitch }), since = env.hands ? env.since.cut : Infinity, going = since < 60;
    // ---- where the marble is
    const live = (env.t / SLOW / LAP) * TAU, runs = live + s.fast * wrap(live), lap = ROUND; // in your hands it goes round once more, then the cord is cut
    const free = env.hands ? (going ? Math.max(0, since - lap) / HAND : 0) : Math.max(0, s.cut - 2.3) * 2 * FLASH, aim = env.hands ? s.at : lerp(s.at, CUT, clamp(s.cut / 2.3)), a = env.hands ? aim + (going ? swing(since) : 0) : runs + s.hold * wrap(aim - runs);
    const hit = env.hands && s.pin > 0 ? meets(s.at) : null, late = hit ? Math.max(0, free - hit.t) : 0, path = (t) => (hit && t > hit.t ? hit.t + (11 / V) * (1 - Math.exp((-0.4 * V * (t - hit.t)) / 11)) : t), spot = (t) => straight(a, path(t)), here = spot(free), far = mod(a, TAU) * r + V * path(free);
    bench(g, w, look, slate); hanging(g, w, look, s.load, 0.5 * G * free * free);
    // ---- the places a flash caught it, one every twentieth of a second. At twice the speed they pair up, two and two.
    range(12, (j) => { const q = CUT + j * STEP * (1 + s.fast), ago = mod(a - q, TAU) / TAU, [c, n] = unit3(q); w.paint([r * c, r * n, 0.4], () => print(g, look, w.p([r * c, r * n, R]), { alpha: lerp(0.95, 0.45, ago) * (1 - 0.62 * s.quiet), turn: turnAt(q, mod(q, TAU) * r, s.pitch) }), { layer: -1 }); });
    if (free > 0) range(Math.min(12, Math.floor(free / FLASH + 0.001) + 1), (j) => { const p = spot(j * FLASH), k = clamp((free / FLASH - j) * 4); if (j && k > 0 && (!hit || j * FLASH < hit.t)) w.paint(p, () => print(g, look, w.p(p), { alpha: 0.9 * k, turn: turnAt(a, mod(a, TAU) * r + V * j * FLASH, s.pitch) }), { layer: p[1] > BACK + 2 ? -6 : -1 }); });
    // ---- the cord, the brass eye it goes through, and the marble with a pin on the line of the cord
    const left = clamp(r - R - 1.1 - 0.5 * G * free * free * 1.4, 1, 99), [c, n] = unit3(a), flat = clamp(free * 60);
    w.shadow([0, 0, 0], 2.4, 2.4, 0.5).cylinder({ at: [0, 0, 0], r: 1.7, h: 0.35, color: look.brass, gloss: 0.5 }).cylinder({ at: [0, 0, 0.35], r: 1, h: 1.1, inner: 0.45, color: look.brass, gloss: 0.6, rim: 0.2 });
    if (left > 1.05) w.tube({ points: [[0.15 * c, 0.15 * n, R - 0.25], [left * c, left * n, lerp(R, 0.3, flat)]], r: 0.17, color: look.cream, layer: 1 });
    const inner = [here[0] - c * (R + 1.1), here[1] - n * (R + 1.1), here[2]]; w.shadow([here[0] + 0.3, here[1] - 0.3, 0], 2.1, 2.1, here[2] > 0 ? 0.7 : 0);
    w.tube({ points: [inner, [here[0] - c * R * 0.9, here[1] - n * R * 0.9, here[2]]], r: 0.32, color: look.brass, layer: here[1] > BACK + 2 ? -6.1 : 1.5 });
    w.paint(here, () => marble(g, look, { at: w.p(here), turn: turnAt(a, far, s.pitch) }), { layer: here[1] > BACK + 2 ? -6 : 2 });
    if (s.pin > 0) skittle(w, look, clamp(late / 0.09) ** 2, hit?.dir ?? 0, (1 - s.pin) * 70, 9 * (1 - Math.exp((-V * 0.66 * late) / 9)));
    w.done();
    // ---- the straight line it would take from every flash, the pale marble at the end of it, and how far the cord pulls it in from there
    range(12, (j) => {
      const k = j === 0 ? phase(s.bend, 0.1, 0.6) : phase(s.wheel, 0.05 * j, 0.05 * j + 0.35), in2 = j === 0 ? phase(s.bend, 0.6, 1) : phase(s.wheel, 0.05 * j + 0.25, 0.05 * j + 0.45); if (k <= 0) return;
      const q = CUT + j * STEP, from = w.p([...unit3(q).map((v) => v * r), R]), to = (m) => w.p(straight(q, m * FLASH)), real = (m) => w.p([...unit3(q + m * STEP).map((v) => v * r), R]), fine = 1 - 0.45 * s.wheel;
      g.line([from, to(2 * k)], { stroke: look.cream, thick: 0.34 * fine, alpha: 0.9, cap: "round" });
      print(g, look, to(2 * k), { turn: turnAt(q, 2 * k * V * FLASH, s.pitch), r: R * lerp(1, 0.72, s.wheel), alpha: clamp(k * 6), color: mix(look.marble, look.cream, 0.45) });
      if (in2 > 0) { const A = to(2), B = real(2), d = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(...d), t0 = (R * 1.1) / L, t1 = 1 - (R * 1.12) / L; g.arrow([A[0] + d[0] * t0, A[1] + d[1] * t0], [A[0] + d[0] * lerp(t0 + 0.05, t1, in2), A[1] + d[1] * lerp(t0 + 0.05, t1, in2)], { stroke: look.marble, thick: 0.75 * fine }); }
    });
    // ---- the pull: 3.2 cm for every 100 g
    if (s.pull > 0.02) { const p = w.p([(r - R - 0.7) * c, (r - R - 0.7) * n, R]), L = 3.2 * s.load * s.pull, e = w.p([(r - R - 0.7 - L) * c, (r - R - 0.7 - L) * n, R]); g.arrow(p, e, { stroke: look.marble, thick: 0.55 }); }
  },
  notes: {
    answer: "A steady pull toward the middle, called centripetal force. Left alone, a marble rolls in a straight line. A cord that keeps pulling it toward one point bends that line a little at every moment, and the bends add up to a circle. Cut the cord and the marble goes straight on from where it was.",
    meet: [
      ["The Moon", "Gravity is its cord. Every second the Moon falls about 1.4 millimeters toward the Earth, away from the straight line it would take, and that keeps it in orbit."],
      ["A washing machine", "The drum pushes the clothes around in a circle. Nothing pushes the water at the holes, so it goes straight on and out."],
      ["A road in the rain", "The grip of the tires is what turns a car. Take the same bend at twice the speed and the tires need four times the grip."],
    ],
    number: ["4×", "The pull you need to go around the same circle twice as fast."],
    wrong: ["In a turning car, something throws you outward against the door.", "You are going straight on. The car turns, and its door comes in and pushes you toward the middle of the bend."],
    about: { name: "Centripetal force", wiki: "https://en.wikipedia.org/wiki/Centripetal_force" }, see: ["spaceflight/orbit", "motion/inertia", "motion/angular-momentum", "astronomy/newtons-cannonball"],
  },
};
