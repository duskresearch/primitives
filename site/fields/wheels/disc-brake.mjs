// A disc and its caliper, seen from ahead, from straight above the caliper's window (cut open), and glowing in the dark.
// The hub is at [0, 0, 0]. The heat of a stop is counted in mugs of water: energy = half the mass times speed squared.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, hash, lerp, mod, part, polar, range, smooth, smoother } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { BRAKE, basis, brake, print, KIND, near, slab, spot, turned, wheel, wheelShadow } from "./parts.mjs";

const HUB = [0, 0, 0], ROAD = -301, RATE = 0.55, B = BRAKE, A0 = B.where, DOWN = (Math.PI / 2 - A0) * (180 / Math.PI);
const MASS = 1300, MUG = 0.25 * 4186 * 80, ALL = 24; // one car in kilograms, and the heat that brings a quarter liter of water from 20 to 100 degrees
const energy = (kmh) => 0.5 * MASS * (kmh / 3.6) ** 2, mugsFor = (kmh) => energy(kmh) / MUG;
const WIDE = 21, THIN = 10, MORE = (WIDE / THIN) ** 2, PUSH = 10.8, STROKE = 2 * MORE * B.gap; // the two pistons' radii, and how far the small one must move to shift the big ones
const REACH = B.y - 105, TABLE = -133; // the arrow stands in front of the brake. The table touches the rim of the disc
const FAKE = { look: { ink: "#000", edge: "#000" } }, ARROW = 1.5;
/** On a phone the last screen looks more squarely at the disc, so that the mugs can stand four across and come out larger. */
const make = (g, s, env) => { const k = env?.tall ? s.arrow : 0, v = { yaw: s.yaw + 25 * k, pitch: s.pitch + 9 * k }, o = space(g ?? FAKE, v).p([s.fx, s.fy, s.fz]); return space(g ?? FAKE, { ...v, at: [-o[0], -o[1]] }); };
const WINDOW = { yaw: -90, pitch: DOWN, fx: 105 * Math.sin(A0), fy: B.y, fz: 105 * Math.cos(A0) }; // looking straight down the caliper's window
const NIGHT = { night: 1, spin: 1 }, count = (kmh) => Math.round(mugsFor(kmh));

export default {
  ask: "How can a few small pads stop a whole car?",
  live: true, still: 1.9,
  opening: { yaw: -38, pitch: 20, fx: 0, fy: B.y, fz: 0, roll: 0.9, spin: 1, wheel: 0, apart: 0, squeeze: 0, heat: 0, night: 0, cut: 0, oil: 0, caps: 1, open: 0, mugs: 0, speed: 100, arrow: 0 },
  title: { set: { ...NIGHT, heat: 1, squeeze: 1, yaw: -46, pitch: 14 }, frame: [-215, -138, 350, 285], tall: [-125, -170, 250, 320], room: [0.2, 0.02, 1.02, 1.02], flood: "night", at: "bl" },
  beats: [
    { say: "Inside the wheel sits an iron disc. The two are bolted together, so they turn as one.", set: { wheel: 1, caps: 0.5, fy: 0 }, frame: [-300, -318, 690, 640], tall: [-300, -350, 610, 720], at: "l" },
    { say: "Slide the wheel off. A clamp called the caliper straddles the disc, with a pad on each side. It is bolted to the car, so it never turns. Every wheel has a brake of its own.", set: { apart: 62, yaw: -52, pitch: 24 }, frame: [-150, -190, 360, 330], tall: [-145, -205, 300, 380], at: "r" },
    { say: "Look straight down on it, cut open. Press the pedal, and brake fluid pushes a piston behind each pad. These pistons are wider than the one at the pedal, so each pushes over four times as hard.", set: { ...WINDOW, cut: 1, oil: 1, squeeze: 1 }, frame: [-212, -98, 352, 350], tall: [-184, -136, 318, 420], at: "r", room: [0, 0, 0.645, 1] },
    { say: "Up close, pad and iron are both rough. As the disc drags past, their bumps catch, bend and shake. The harder they shake, too small to see, the hotter they are.", set: { ...WINDOW, cut: 1, oil: 1, squeeze: 1 }, frame: [3.7, -3, 9.6, 6], tall: [5.4, -5, 7, 10], at: "l", room: [0, 0, 1, 1] },
    { say: "The motion the car loses turns into heat.", size: "l", set: { ...NIGHT, open: 0.002, heat: 1, squeeze: 1, yaw: -70, pitch: 12 }, frame: [-72, -148, 226, 190], tall: [-60, -165, 190, 260], at: "r", flood: "night" },
    { say: "On a race track the disc gets so hot that it glows. So it is made as two rings with a gap between them. Vanes in the gap throw air outward as they turn, and the air carries the heat away.", set: { ...NIGHT, heat: 0.75, open: 1, apart: 900, yaw: -52, pitch: 12 }, frame: [-215, -175, 390, 350], tall: [-200, -220, 370, 420], at: "l", flood: "night" },
    { say: "The pads go on rubbing until all of the motion has turned into heat, and then there is nothing left to stop. From 100 kilometers an hour, the heat of all four brakes boils six mugs of water.", set: { night: 1, spin: 0, roll: 7.6, squeeze: 1, mugs: 1, yaw: -38, pitch: 27 }, frame: [-315, -150, 640, 520], tall: [-320, -165, 540, 590], at: "bl", room: [0.05, 0.02, 1, 0.85], flood: "night" },
  ],
  play: { say: "Pull the arrow until one stop boils all 24 mugs, then brake. Four times the heat takes less speed than you may expect.", set: { night: 1, spin: 0, roll: 7.6, squeeze: 1, mugs: 1, arrow: 1, yaw: -38, pitch: 27, speed: 100 }, frame: [-465, -150, 760, 600], tall: [-325, -165, 640, 700], at: "r", flood: "night" },
  handles: [{ key: "speed", min: 50, max: 200, label: "Speed of the car, in kilometers an hour", from: 8, value: (s) => `${Math.round(s.speed)} kilometers an hour. The heat of one stop boils ${count(s.speed)} of the ${ALL} mugs`, at: (s, env) => make(null, s, env).p([s.speed * ARROW, REACH, 0]) }],
  buttons: [{ name: "brake", label: "Brake", from: 8, lasts: 4.5, set: {}, says: (s) => `The disc slows and stops, and ${count(s.speed)} of the ${ALL} mugs are boiling` }],
  thumb: 0, strip: [0, 3, 4, 7],
  draw(g, s, env) {
    const { look, t } = env, w = make(g, s, env), sideOn = near(w, HUB), L = sideOn + 0.42;
    // braking: from full speed to nothing at a steady rate. e is the share of the motion that has become heat
    const T = 4.2, left = 1 - clamp((env.since?.brake ?? Infinity) / T), e = 1 - left * left, turn = s.roll + s.spin * mod(RATE * t, TAU) - 0.5 * s.speed * 0.055 * T * left * left;
    const heat = s.heat;
    if (s.night > 0) g.flood(look.night, { alpha: s.night });
    // ---- the wheel, which slides off along its axle
    if (s.wheel > 0.001) { const y = 1500 * (1 - smoother(s.wheel)), at = [0, y, 0], P = KIND.car.roll * TAU;
      wheelShadow(w, look, { at, turn, ground: ROAD, strength: 0.34 });
      for (const k of [0, 1, 2]) { const x = -(mod(turn - Math.PI, TAU) / TAU + k) * P; if (x > -2600) print(w, look, { at: [x, y], z: ROAD, to: clamp(-x / 150 + 0.5), strength: smooth(part(s.wheel, 0.6, 1)) }); }
      wheel(w, look, { at, turn, ground: ROAD, layer: sideOn }); }
    if (s.night > 0.01 && s.mugs > 0.01) table(w, look, s.night * s.mugs);
    // ---- the brake
    if (s.open > 0.001) { opened(w, look, { turn, heat, open: smoother(part(s.open, 0.4, 1)), layer: L, t }); } else brake(w, look, { at: HUB, turn, heat, layer: L, part: "disc" });
    if (s.apart < 895) { brake(w, look, { at: HUB, turn, squeeze: s.squeeze, apart: s.apart, layer: L, part: "caliper" }); caps(w, look, s, L); }
    if (heat > 0.3 && s.apart < 200) bite(w, look, heat, L);
    // ---- mugs: as many full ones as this stop would boil. The empty ones come in for the last screen, and slide along the table to their places
    if (s.mugs > 0.001) { const n = mugsFor(s.speed), regroup = env.tall ? s.arrow : 0, down = smooth(part(regroup, 0, 0.5)), over = smooth(part(regroup, 0.3, 1));
      for (let i = s.arrow > 0.001 ? ALL - 1 : 5; i >= 0; i--) { const late = i > 5, wide = late && env.tall ? 4 : 6, c = i % wide, r = Math.floor(i / wide), u = late ? smoother(part(s.arrow, 0.04 * c + 0.03 * r, 0.6 + 0.04 * c + 0.03 * r)) : smoother(part(s.mugs, c * 0.05, 0.62 + c * 0.05)), full = clamp(n - i);
        const C = late ? c : lerp(c, i % 4, over), R = late ? r : lerp(0, Math.floor(i / 4), down); mug(w, look, [-150 + C * 104 + (late ? 1100 : 900) * (1 - u), -250 - R * 106, TABLE], full, smooth(clamp((e * n - i) * 1.3 + (left ? 0 : 0.6))) * clamp(full * 5) * smooth(part(s.mugs, 0.7, 1)), t, i); } }
    if (s.arrow > 0.01) speed(w, look, s, env.tall);
    if (s.cut > 0.001) w.decal(spot(HUB, 105, A0, B.y), [0, 1, 0], [Math.cos(A0), 0, -Math.sin(A0)], () => section(g, look, s, turn, t, env.px, env.view, env.tall), { layer: 1e5 });
    w.done();
  },
  notes: {
    answer: "A foot on the pedal pushes brake fluid through a pipe. At each wheel the fluid drives wide pistons that press two pads against an iron disc turning with it. The pads rub, and rubbing turns the car's motion into heat. When all of the motion has become heat, the car has stopped.",
    meet: [
      ["Le Mans, 1953", "A Jaguar with disc brakes won the 24-hour race. Its rivals had drum brakes, which keep the heat shut in and fade as they get hot."],
      ["Bicycles", "A bicycle's disc is as thin as a coin. It is out in the open air, so it cools quickly, but it can still burn a finger after a long hill."],
      ["Mountain roads", "Signs tell trucks to use a low gear on long hills. The engine then holds the truck back, and the brakes stay cool enough to work at the bottom."],
      ["The first one", "Frederick Lanchester patented a disc brake for cars in England in 1902. His pads were copper, and they screeched."],
    ],
    number: ["4×", "the heat of a stop from twice the speed"],
    wrong: ["Going twice as fast takes twice as much braking.", "It takes four times as much, because the energy of motion grows with the speed times itself."],
    about: { name: "Disc brake", wiki: "https://en.wikipedia.org/wiki/Disc_brake" }, see: ["wheels/regenerative-braking", "wheels/anti-lock-brakes", "mechanics/static-friction"],
  },
};

const fluidOf = (look) => mix(look.brass, look.cream, 0.3);
/** A blue cap over each piston, where the brake fluid comes in, and the pipe that feeds both. */
function caps(w, look, s, L) {
  const out = [Math.sin(A0), 0, Math.cos(A0)], c = (y) => { const q = spot(HUB, 105, A0, y); return q.map((v, i) => v + out[i] * s.apart); };
  const one = (y0, y1, layer) => turned(w, { at: c(0), profile: y0 < y1 ? [[0, y0], [27, y0], [31, y0 + 4], [31, y1]] : [[31, y1], [31, y0 - 4], [27, y0], [0, y0]], color: look.enamel, gloss: 0.35, layer });
  const nut = (y0, y1, layer) => turned(w, { at: c(0), profile: [[0, y0], [8, y0], [8, y1], [0, y1]], color: look.brass, gloss: 0.5, layer });
  if (s.caps > 0.9) { one(12, -30, L - 0.021); }
  one(-144, -103, L + 0.04); nut(-156, -144, L + 0.041);
}
/** The bright line where the pads bite, and a few sparks of hot dust. */
function bite(w, look, heat, L) {
  const q = spot(HUB, 106, A0 + 0.42, B.y - 9); w.paint(q, () => w.g.glow(w.p(q), 46, look.hot, 0.5 * heat), { layer: L + 0.0301 });
}
/** The disc taken apart into its two rings, with the vanes between them and the air they throw out. */
function opened(w, look, { turn, heat, open, layer: L, t }) {
  const { g } = w, hot = (c, k = 1) => mix(c, look.hot, clamp(heat * k)), y = B.y, slide = -96 * open, { U, V } = basis(), N = 36, k = clamp(heat);
  const ring = (a, b, at, layer) => turned(w, { at: [0, at, 0], profile: [[78, a], [132, a], [132, b], [78, b], [78, a]], colors: [hot(look.steel, 0.95), hot(look.steel), hot(look.steel, 0.95), hot(shade(look.steel, -0.35), 0.8)], color: look.steel, gloss: 0.35, layer, mark: { turn, half: 0.085, bands: [0, 1] } });
  const glow = (at, layer) => { const c = (r) => range(72, (i) => polar(r, (i / 72) * TAU)); w.decal([0, at, 0], U, V, () => g.poly([c(132), c(78)], { fill: g.radial([0, 0], 132, [[0.59, mix(look.steel, mix(look.mark, look.hot, 0.3), k)], [0.68, mix(look.steel, look.hot, k)], [0.82, mix(look.steel, mix(look.hot, look.cream, 0.55), k)], [0.94, mix(look.steel, look.hot, k)], [1, mix(look.steel, mix(look.mark, look.hot, 0.5), k)]]), alpha: 0.85, rule: "evenodd" }), { layer }); };
  w.paint(HUB, () => g.glow(w.p([0, y, 0]), 230, look.hot, 0.35 * heat), { layer: L - 0.03 });
  ring(3, 9, y, L + 0.01); glow(y + 2.9, L + 0.0101);
  turned(w, { at: HUB, profile: [[20, y - 12], [56, y - 12], [60, y - 9], [60, y - 7], [80, y + 3]], color: look.steel, gloss: 0.3, layer: L + 0.011 });
  for (let i = 0; i < 5; i++) turned(w, { at: spot(HUB, 40, turn + (i / 5) * TAU, y - 12), profile: [[0, -7], [6.5, -7], [6.5, 0]], color: look.steel, layer: L + 0.0112, width: 0.9 });
  const bend = (r) => (-0.42 * (r - 78)) / 54, at = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
  for (let i = 0; i < N; i++) { const a = turn + (i / N) * TAU, rs = [82, 95, 108, 120, 131], th = 1.7; slab(w, { at: [0, y + 3, 0], u: [1, 0, 0], v: [0, 0, 1], shape: [...rs.map((r) => at(r, a + bend(r) - th / r)), ...[...rs].reverse().map((r) => at(r, a + bend(r) + th / r))], h: 6, color: hot(look.steel, 0.55), layer: L + 0.0114, width: 0.8 }); }
  // air: it follows the gap between two vanes, then flies off straight
  const flow = (r, i) => { const a0 = turn + ((i + 0.5) / N) * TAU; if (r <= 133) return at(r, a0 + bend(r)); const a = a0 + bend(133), p = at(133, a), d = (r - 133) * 1.25, tx = Math.cos(a), tz = -Math.sin(a), rx = Math.sin(a), rz = Math.cos(a); return [p[0] + d * (0.72 * tx + 0.7 * rx), p[1] + d * (0.72 * tz + 0.7 * rz)]; };
  w.paint(HUB, () => { for (let i = 0; i < N; i++) for (const j of [0, 1]) { const u = mod(t * 0.42 + hash(i, 4) + j * 0.5, 1), r0 = lerp(80, 212, u), pts = range(9, (q) => { const p = flow(r0 + q * 6.2, i); return w.p([p[0], y, p[1]]); }), a = open * Math.sin(Math.PI * u) ** 0.7, c = mix(look.hot, look.cream, clamp(u * 1.1)); g.line(pts, { stroke: g.linear(pts[0], pts[8], [[0, alpha(c, 0)], [1, c]]), thick: 1.9, alpha: 0.9 * a, cap: "round" }); } }, { layer: L + 0.0116 });
  ring(-9, -3, y + slide, L + 0.012); glow(y + slide - 9.1, L + 0.0121);
}
/** The dark table the mugs stand on, seen by the light that falls on it. */
function table(w, look, a) {
  w.decal([0, B.y, TABLE], [1, 0, 0], [0, -1, 0], () => w.g.with({ scale: [1, 0.42] }, () => w.g.circle([0, 0], 104, { fill: w.g.radial([0, 0], 104, [[0, alpha(look.edge, 0.85)], [0.35, alpha(look.edge, 0.5)], [1, alpha(look.edge, 0)]]), alpha: a })), { layer: -1e5 + 1 });
  w.decal([40, -330, TABLE], [1, 0, 0], [0, -1, 0], () => w.g.circle([0, 0], 900, { fill: w.g.radial([0, 0], 900, [[0, alpha(look.ground, 0.17)], [0.45, alpha(look.ground, 0.08)], [1, alpha(look.ground, 0)]]), alpha: a }), { layer: -1e5 }); }
/** An enamel mug. full: how much of its quarter liter is there. boil: 0 cold, 1 boiling. */
function mug(w, look, [x, y, z], full, boil, t, i) {
  const { g } = w, top = 5 + 55 * full, L = 1e4 - y * 4 + (x + 900) * 0.01, water = mix(shade(look.cream, -0.28), mix(mix(look.enamel, look.cream, 0.55), look.cream, 0.25 * boil), clamp(full * 6)), c = [x, y, z];
  w.decal([x + 16, y - 6, z], [1, 0, 0], [0, -1, 0], () => g.circle([0, 0], 58, { fill: g.radial([0, 0], 58, [[0.5, alpha(look.edge, 0.7)], [1, alpha(look.edge, 0)]]) }), { layer: L - 3 });
  w.tube({ points: range(11, (k) => { const a = -1.25 + (k / 10) * 2.5; return [x + 38 + Math.cos(a) * 25, y - 4, z + 44 + Math.sin(a) * 25]; }), r: 4.6, color: look.enamel, layer: L - 1 });
  turned(w, { at: c, axis: [0, 0, 1], profile: [[34, 0], [40, 5], [42, 80], [43.5, 83], [42, 85.5], [40, 83], [38.5, top], [0, top]], colors: [look.enamel, look.enamel, look.edge, look.edge, look.edge, look.cream, water], color: look.enamel, gloss: 0.45, layer: L, width: 1 });
  w.paint(c, () => {
    if (boil > 0.05) for (let k = 0; k < 7; k++) { const u = mod(t * 0.9 + hash(i * 7 + k, 2), 1), a = hash(i * 7 + k, 5) * TAU, r = 30 * Math.sqrt(hash(i * 7 + k, 6)), p = w.p([x + r * Math.cos(a), y + r * Math.sin(a), z + top]); if (w.p([x, y - 40, z + 84])[1] > p[1] - 2) g.ellipse(p, 1.2 + 4 * u, 0.6 + 2 * u, { stroke: look.cream, width: 1, alpha: boil * Math.sin(Math.PI * u) }); }
    if (boil > 0.02) for (const k of [0, 1, 2]) { const p0 = w.p([x - 17 + k * 17, y, z + 88]), ph = t * 1.3 + i * 1.7 + k * 2.1, high = 62 + 34 * hash(i * 3 + k, 8); for (const [thick, al] of [[11, 0.09], [5, 0.17]]) g.line(range(15, (q) => { const u = q / 14; return [p0[0] + Math.sin(u * 5.5 - ph) * (2 + 9 * u), p0[1] - u * high * (0.5 + 0.5 * boil)]; }), { stroke: g.linear(p0, [p0[0], p0[1] - high], [[0, alpha(look.cream, 0)], [0.25, look.cream], [1, alpha(look.cream, 0)]]), thick, alpha: al * 2.4 * boil, cap: "round" }); }
  }, { layer: L + 1 });
}
/** The arrow for the car's speed: its length is the speed. */
function speed(w, look, s, phone) {
  const y = REACH, tip = s.speed * ARROW * s.arrow, h = Math.min(34, tip * 0.6), P = (x, z) => w.p([x, y, z]);
  w.paint([0, y, 0], () => { const q = [P(0, 7), P(tip - h, 7), P(tip - h, 19), P(tip, 0), P(tip - h, -19), P(tip - h, -7), P(0, -7)]; w.g.poly(q, { fill: look.cream, stroke: look.edge, width: 1.4 }); }, { layer: 9e3 });
  w.label(`${Math.round(s.speed)} km/h`, phone ? [tip + 16, y, -50] : [tip + 14, y, 0], { size: 16, bold: true, anchor: phone ? "end" : "start", color: look.cream, halo: look.night, alpha: s.arrow, shift: phone ? [0, 0] : [12, 5], layer: 3e4 });
}

/** The caliper cut through the middle of its pistons. x runs along the axle from the middle of the disc, y the way the disc moves. */
function section(g, look, s, turn, t, px, view, phone) {
  const q = B.gap * (1 - s.squeeze), press = s.squeeze, fluid = fluidOf(look), low = lerp(-270, 430, smooth(s.cut)), box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const round = (c, r) => g.linear([0, -r], [0, r], [[0, shade(c, 0.12)], [0.22, shade(c, 0.5)], [0.5, c], [1, shade(c, -0.42)]]), line = { stroke: look.edge, width: 1.3 };
  const cutFace = (shape, c, slope = 1) => { g.poly(shape, { fill: c }); g.hatch(shape, { gap: 3.6, slope, stroke: shade(c, -0.35), width: 0.8, alpha: 0.6 }); g.line([...shape, shape[0]], line); };
  g.with({ clip: box(-900, -400, 500, low) }, () => {
    g.rect(-96, -150, 192, 330, { fill: look.ground });
    // the disc: its rim farther down, then the two cut rings with vanes between them
    g.rect(-9, -132, 18, 264, { fill: g.linear([0, -132], [0, 132], [[0, shade(look.steel, -0.5)], [0.2, shade(look.steel, -0.12)], [0.8, shade(look.steel, -0.2)], [1, shade(look.steel, -0.6)]]), stroke: look.edge, width: 1.3 });
    g.rect(-3, -131, 6, 262, { fill: shade(look.steel, -0.68) });
    const step = (105 * TAU) / 40, run = turn * 105; g.with({ clip: box(-3, -131, 3, 131) }, () => { for (let k = -9; k <= 9; k++) { const y = k * step + mod(run, step); g.rect(-3, y - 1.5, 6, 3, { fill: shade(look.steel, -0.2) }); } });
    for (const x of [-9, 3]) cutFace(box(x, -80, x + 6, 80), look.steel, x < 0 ? 1 : -1);
    const my = (mod(turn - A0 + Math.PI, TAU) - Math.PI) * 105; for (const x of [-9, 3]) g.with({ clip: box(x, -131, x + 6, 131) }, () => g.rect(x, my - 9, 6, 18, { fill: look.mark, alpha: 0.95 }));
    // the pipe: up from the cylinder at the pedal to the near piston, and on over the top of the disc to the far one
    const way = [[122, 0], [68, 0]], loop = [[42, 170], [114, 170], [122, 162], [122, -68], [114, -76], [-114, -76], [-122, -68], [-122, -8], [-114, 0], [-68, 0]];
    for (const [c, k] of [[look.edge, 11.6], [look.brass, 10], [fluid, 5]]) g.line([loop, way], { stroke: c, thick: k, cap: "butt" });
    for (const side of [-1, 1]) g.with({ scale: [side, 1] }, () => {
      const C = [[27, -49], [38, -49], [38, -31], [78, -31], [78, -4], [68, -4], [68, -21.4], [27, -21.4]], D = C.map(([x, y]) => [x, -y]).reverse();
      g.rect(48, -21.4, 20, 42.8, { fill: fluid }).rect(67, -2.6, 13, 5.2, { fill: fluid });
      cutFace(C, look.enamel, side); cutFace(D, look.enamel, side);
      for (const y of [-25.4, 21.4]) g.rect(32, y, 5, 4, { fill: look.rubber, stroke: look.edge, width: 1 }); // the square rubber ring that pulls the piston back
      const a = 22 + q, b = 48 + q; g.rect(b - 1, -21.2, 69 - b, 42.4, { fill: fluid });
      g.rect(a, -21, 26, 42, { fill: round(look.steel, 21), stroke: look.edge, width: 1.3 }).rect(a, -14, 17, 28, { fill: shade(look.steel, -0.62), stroke: look.edge, width: 1 });
      cutFace(box(18 + q, -41, 22 + q, 41), shade(look.steel, -0.25), side);
      g.rect(9 + q, -39.5, 9, 79, { fill: look.tan, stroke: look.edge, width: 1.3 });
      if (px < 0.5) for (let i = 0; i < 90; i++) g.dot([9.8 + q + 7.4 * hash(i, 1), -38 + 76 * hash(i, 2)], Math.min(1.3, 0.35 / px), [look.brass, look.rubber, look.cream][i % 3], { alpha: 0.8 * clamp((0.5 - px) * 4) * clamp((px - 0.05) * 20) });
      if (press > 0.02 && px > 0.05) g.with({ alpha: clamp((px - 0.05) * 9) }, () => fat(g, look, [57 + q, 0], [57 + q - PUSH * MORE * press, 0], 17 * press));
    });
    // the small piston at the pedal. It moves as far as it must to fill both big cylinders
    const m = STROKE * press, f = -226 + m, PIN = -135;
    g.with({ at: [208, 170] }, () => {
    g.rect(f, -THIN, -176 - f, 2 * THIN, { fill: fluid }).rect(-178, -2.6, 12, 5.2, { fill: fluid });
    const M = [[-254, -22], [-166, -22], [-166, -3], [-176, -3], [-176, -THIN], [-254, -THIN]]; cutFace(M, look.enamel); cutFace(M.map(([x, y]) => [x, -y]).reverse(), look.enamel);
    g.rect(f - 24, -THIN + 0.2, 24, 2 * THIN - 0.4, { fill: round(look.steel, THIN), stroke: look.edge, width: 1.3 }).rect(f - 9, -THIN + 0.2, 4, 2 * THIN - 0.4, { fill: look.rubber });
    const pad = (y) => -318 + (m * (y - PIN)) / -PIN; // the pedal swings from a pin
    g.rect(pad(0), -3.6, f - 24 - pad(0), 7.2, { fill: round(look.steel, 3.6), stroke: look.edge, width: 1.2 });
    g.rect(-327, PIN - 14, 18, 20, { r: 3, fill: shade(look.steel, -0.4), stroke: look.edge, width: 1.2 }); cutFace(box(-336, PIN - 21, -300, PIN - 11), shade(look.steel, -0.2)); // what it hangs from
    g.line([[-318, PIN], [pad(66), 66]], { stroke: look.edge, thick: 15 }).line([[-318, PIN], [pad(66), 66]], { stroke: look.enamel, thick: 12.4 }).circle([-318, PIN], 6, { fill: look.steel, stroke: look.edge, width: 1.2 }).circle([pad(0), 0], 6, { fill: look.brass, stroke: look.edge, width: 1.2 });
    const tilt = Math.atan2(m, -PIN); g.with({ at: [pad(62) - 9, 62], rot: -tilt * 0.6 }, () => { g.rect(-6, -34, 10, 68, { r: 3, fill: look.rubber, stroke: look.edge, width: 1.3 }); for (let i = -3; i <= 3; i++) g.line([[4, i * 9], [-6, i * 9]], { stroke: look.edge, width: 1 }); shoe(g, look); });
    if (press > 0.02) fat(g, look, [f - 21, 0], [f - 21 + PUSH * press, 0], 9 * press);
    });
  });
  const tall = view[3] - view[1]; if (tall < 40) rough(g, look, q, t, smooth((40 - tall) / 12), tall / 2 + 3, phone);
  if (s.cut < 0.999 && s.cut > 0.02) g.line([[-96, low], [96, low]], { stroke: look.cream, width: 2 });
}
/** The front of a shoe, its sole standing up against the pedal. */
function shoe(g, look) {
  const line = { stroke: look.edge, width: 1.4 };
  g.poly("M -14 -66 C -30 -86 -62 -78 -70 -46 C -78 -10 -96 10 -128 26 L -128 460 L -14 460 Z", { fill: g.linear([-120, 0], [-10, 0], [[0, shade(look.tan, 0.14)], [1, shade(look.tan, -0.2)]]), ...line });
  g.poly("M -6 -62 C -8 -74 -16 -74 -18 -64 L -18 460 L -6 460 Z", { fill: shade(look.rubber, -0.25), ...line });
  g.line("M -68 -40 C -52 -34 -34 -34 -20 -38", { stroke: look.edge, width: 1.1 }); g.line(range(40, (i) => [[-23, -52 + i * 9], [-23, -47 + i * 9]]), { stroke: look.cream, width: 1.2, alpha: 0.8 });
  g.line([[[-84, 8], [-60, 22]], [[-98, 22], [-74, 38]]], { stroke: look.cream, thick: 4, cap: "round" });
}
/** A thick arrow whose length stands for a force. */
function fat(g, look, a, b, wide) { const d = Math.sign(b[0] - a[0]), l = Math.abs(b[0] - a[0]), h = Math.min(l * 0.55, wide), k = wide * 0.22, x = b[0] - d * h, y = a[1]; g.poly([[a[0], y - k], [x, y - k], [x, y - wide / 2], [b[0], y], [x, y + wide / 2], [x, y + k], [a[0], y + k]], { fill: look.cream, stroke: look.edge, width: 1.3 }); }

const LOOP = 16, wave = (y, seed) => { let v = 0; for (const [n, a] of [[2, 0.16], [3, 0.15], [5, 0.12], [9, 0.06], [14, 0.03]]) v += a * Math.sin((y / LOOP) * TAU * n + hash(n, seed) * TAU); return v; };
/** Where pad and disc touch, 30 times life size: iron on the left sliding down, pad on the right. The bumps are drawn taller than they are. */
function rough(g, look, q, t, k, reach, phone) {
  const y0 = -reach, n = 260, ys = range(n + 1, (i) => y0 + (i / n) * 2 * reach), run = mod(t * 1.1, LOOP), steel = ys.map((y) => 8.86 + k * 0.95 * wave(y - run, 3)), pad = ys.map((y) => 8.94 + q + k * 0.85 * wave(y, 8)), edge = pad.map((x, i) => Math.max(x, steel[i]));
  g.with({ alpha: k }, () => {
    g.rect(8, y0, 1.6, 2 * reach, { fill: shade(look.tan, -0.72) });
    g.poly([...ys.map((y, i) => [edge[i], y]), [18, reach], [18, -reach]], { fill: look.tan });
    // what a pad is made of: steel wool, brass chips, black graphite, held in resin
    g.with({ clip: [...ys.map((y, i) => [edge[i] + 0.04, y]), [18, reach], [18, -reach]] }, () => { for (let i = 0; i < 380; i++) { const c = [9 + 9 * hash(i, 11), -20 + 40 * hash(i, 12)]; if (Math.abs(c[1]) > reach + 1) continue; const a = hash(i, 13) * TAU, r = 0.12 + 0.3 * hash(i, 14), kind = i % 5;
      if (kind < 2) g.line([polar(r * 2.6, a, c), polar(r * 1.2, a + 2.7, c), polar(r * 2.6, a + 3.3, c)], { stroke: look.edge, thick: 0.13 }).line([polar(r * 2.6, a, c), polar(r * 1.2, a + 2.7, c), polar(r * 2.6, a + 3.3, c)], { stroke: look.steel, thick: 0.09 });
      else g.poly(range(6, (j) => polar(r * (0.7 + 0.6 * hash(i * 6 + j, 15)), (j / 6) * TAU + a, c)), { fill: kind === 2 ? look.brass : kind === 3 ? look.rubber : shade(look.tan, -0.3), stroke: shade(look.tan, -0.55), width: 0.8 }); } });
    g.poly([...ys.map((y, i) => [steel[i], y]), [3, reach], [3, -reach]], { fill: g.linear([3, 0], [9.2, 0], [[0, look.steel], [0.72, look.steel], [1, shade(look.steel, 0.45)]]) });
    // the iron of a disc is full of small dark flakes of graphite, thin as leaves
    for (let i = 0; i < 52; i++) { const x = 5 + 3.5 * hash(i, 31), a = hash(i, 32) * TAU, l = 0.13 + 0.17 * hash(i, 33), fat = 0.024 + 0.03 * hash(i, 34), sag = 0.05 * (hash(i, 36) - 0.5), show = phone ? 1 : clamp((x - 7.25) * 2.2); if (show > 0) for (const o of [-LOOP, 0]) { const y = mod(hash(i, 35) * LOOP + run, LOOP) + o, at = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; if (Math.abs(y) < reach) g.poly([...range(9, (j) => { const u = j / 4 - 1; return at(u * l, sag * (1 - u * u) + fat * (1 - u * u)); }), ...range(9, (j) => { const u = 1 - j / 4; return at(u * l, sag * (1 - u * u) - fat * (1 - u * u)); })], { fill: shade(look.steel, -0.55), alpha: 0.5 * show }); } }
    for (let i = 0; i < 60; i++) { const x = 7.2 + 1.5 * hash(i, 21), y = mod(hash(i, 22) * 48 + run * 3, 48) - 24, l = 0.8 + 2.4 * hash(i, 23); g.line([[x, y], [x + 0.02, y + l]], { stroke: shade(look.steel, hash(i, 24) > 0.5 ? -0.3 : 0.5), width: 1, alpha: 0.6 * clamp((x - 7.2) * 2) }); }
    g.line(ys.map((y, i) => [steel[i], y]), { stroke: look.edge, width: 1.6 }).line(ys.map((y, i) => [edge[i], y]), { stroke: look.edge, width: 1.6 });
    // heat where the bumps run into each other
    let from = -1; for (let i = 0; i <= n; i++) { const on = i < n && steel[i] - pad[i] > 0.004; if (on && from < 0) from = i; if (!on && from >= 0) { const ii = range(i - from + 1, (j) => from + j), deep = Math.max(...ii.map((j) => steel[j] - pad[j])), mid = ii[ii.length >> 1], c = [steel[mid] + deep * 0.4, ys[mid]], r = 0.35 + deep * 2.6, a = clamp(deep * 6);
      g.glow(c, r * 1.9, look.hot, 0.75 * a); g.poly([...ii.map((j) => [steel[j] + (steel[j] - pad[j]) * 1.5, ys[j]]), ...[...ii].reverse().map((j) => [steel[j] - (steel[j] - pad[j]) * 0.8, ys[j]])], { fill: look.hot, alpha: a }); g.line(ii.map((j) => [steel[j], ys[j]]), { stroke: look.cream, width: 2.6, alpha: a }); from = -1; } }
  });
}
