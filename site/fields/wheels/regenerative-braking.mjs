// One machine, two directions. A motor on the axle of an electric car, its battery behind it, and the driver's foot.
// Twelve coils on teeth stand around a rotor with eight magnets. How strongly each tooth is a magnet, and which way, follows from the current and the rotor's angle.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, mod, part, polar, rad, range, smooth, smoother, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { near, shaft, slab, spot, turned, wheel, wheelShadow } from "./parts.mjs";

const ROAD = -301, MY = -360, HALF = 65, TEETH = 12, POLES = 8, RATE = 0.5; // the hub is at [0, 0, 0]. MY: the middle of the motor. The wheel turns half a radian a second, slowed down for the eye
const CELL = 12.2, MOTION = (0.5 * 1280 * (100 / 3.6) ** 2) / 3600, BACK = (MOTION * 0.7) / CELL; // watt-hours: what one cell holds, and what a 1280 kg car carries at 100 km/h. With 8 percent lost on the way out, 12 cells give it, and 8 get it back
const REST = 0.3, current = (pedal) => (pedal > REST ? (pedal - REST) / (1 - REST) : (-0.8 * (REST - pedal)) / REST); // the pedal's middle, where nothing flows
const pull = (a, turn, cur) => -cur * Math.sin((POLES / 2) * (a - turn)); // a tooth at angle a: above 0 it faces the rotor with a blue end, below 0 with a gold one
const FAKE = { look: { ink: "#000", edge: "#000" } };
const make = (g, s) => { const v = { yaw: s.yaw, pitch: s.pitch }, o = space(g ?? FAKE, v).p([s.fx, s.fy, s.fz]); return space(g ?? FAKE, { ...v, at: [-o[0], -o[1]] }); };
const PACK = { x0: -1262, x1: -430, y0: MY - 254, y1: MY + 254, top: -120, deep: 74, gap: 21.6 }, ROWS = 27, COLS = 37, ROW = PACK.gap * 0.866, cellAt = (i, j) => [PACK.x0 + 18 + (i + (j % 2) / 2) * PACK.gap, PACK.y0 + 12 + j * ROW], FIRST = 7;
const FLAT = { yaw: 0, pitch: 0, fx: 0, fy: MY, fz: 0, pack: 1, foot: 1 }, NEAR_ROW = [cellAt(FIRST + 5.5, 0)[0], PACK.y0, PACK.top];

export default {
  ask: "How can slowing down put energy back into a battery?",
  live: true, still: 2.62,
  opening: { yaw: 38, pitch: 18, fx: 0, fy: -430, fz: 0, apart: 0, pack: 0, foot: 0, pedal: 0.8, drain: 0, back: 0, lift: 0, lines: 0, gone: 0, mid: 0 },
  title: { set: { apart: 1, pedal: REST }, frame: [-650, -218, 1060, 662], tall: [-530, -430, 930, 880], room: [0, 0, 1, 1], at: "bl" },
  beats: [
    { say: "Press the pedal in an electric car, and charge flows out of the battery and through an orange cable to a motor on the axle.", set: { pitch: 24, fy: 0, pack: 1, foot: 1 }, frame: [-1070, -330, 1430, 1000], tall: [-900, -480, 1330, 1330], at: "br", room: [0, 0, 1, 0.81] },
    { say: "There it runs through coils of copper and turns them into magnets. Each pulls on the magnet behind it, gold on blue and blue on gold. So the rotor turns, and the wheel turns with it.", set: { ...FLAT, lines: 1, gone: 1 }, frame: [-172, -196, 325, 345], tall: [-142, -200, 284, 350], at: "r" },
    { say: "Getting up to 100 kilometers an hour takes the charge of about twelve of these cells. A real car takes a little from every cell. Here twelve are run down, so you can count them.", set: { yaw: 26, pitch: 30, fx: NEAR_ROW[0], fy: NEAR_ROW[1], fz: NEAR_ROW[2], pack: 1, foot: 0, lift: 1, drain: 1 }, frame: [-168, -152, 336, 250], tall: [-142, -300, 290, 330], at: "br", on: "rule" },
    { say: "Lift your foot, and the rolling wheel turns the motor.", size: "l", on: "rule", set: { ...FLAT, pedal: 0, drain: 1 }, frame: [-1060, -290, 1400, 660], tall: [-690, -930, 860, 1080], at: "bl" },
    { say: "The magnets sweep past the coils and push charge back to the battery. This charge turns the coils into magnets too, but the other way around. Each pulls back on the magnet that has gone past, and that drag slows the car.", set: { ...FLAT, pedal: 0, drain: 1, lines: 1, gone: 1, mid: 0.95 }, frame: [6, -132, 142, 118], tall: [18, -134, 112, 134], at: "r" },
    { say: "Pushing charge takes work, and the car's motion pays for it until the car stands still. That fills about eight of the twelve cells again. The rest is lost as heat.", set: { yaw: -34, pitch: 15, fx: NEAR_ROW[0], fy: NEAR_ROW[1], fz: NEAR_ROW[2], pack: 1, foot: 0, lift: 1, pedal: 0, drain: 1, back: 1, gone: 1 }, frame: [-190, -140, 400, 250], tall: [-150, -200, 300, 350], at: "tl" },
  ],
  play: { say: "Press, and charge runs to the motor. Lift, and it runs home. Find the place in between where nothing flows and the car coasts.", on: "rule", set: { ...FLAT, pedal: 0.72, drain: 1, back: 1, lift: 0, lines: 1, gone: 0 }, frame: [-1060, -290, 1400, 660], tall: [-690, -930, 860, 1080], at: "bl" },
  handles: [{ key: "pedal", min: 0, max: 1, label: "The foot on the pedal", from: 7, at: (s) => make(null, s).p(onFoot(s.pedal, 250, 40)),
    value: (s) => { const c = current(s.pedal); return Math.abs(c) < 0.04 ? "Nothing flows, and the car coasts" : c > 0 ? `Pressed ${Math.round(c * 100)} percent. Charge runs to the motor, and the coils pull the rotor forward` : `Lifted ${Math.round((-c / 0.8) * 100)} percent. Charge runs home to the battery, and the coils hold the rotor back`; } }],
  thumb: 0, strip: [0, 2, 3, 5],
  draw(g, s, env) {
    const { look, t } = env, w = make(g, s), turn = 0.35 + RATE * t, cur = current(s.pedal), px = env.px, v = env.view, seen = (q, r) => { const [a, b] = w.p(q); return a + r > v[0] && a - r < v[2] && b + r > v[1] && b - r < v[3]; }, away = 1700 * smoother(s.gone);
    const e = smoother(s.apart), rotorY = MY - 60 * e, bodyY = MY - 480 * e, side = near(w, [0, 0, 0]), M = near(w, [0, MY, 0]), st = { turn, cur, px, lines: s.lines, mid: s.mid }, all = { ...s, charge: 12 - 12 * part(s.drain, 0.58, 1) + BACK * part(s.back, 0.55, 1) };
    if (s.pitch < 8) w.paint([0, 0, 0], () => { const [, z] = w.p([0, 0, ROAD]), k = clamp((8 - s.pitch) / 7); g.rect(v[0] - 5, z, v[2] - v[0] + 10, Math.max(0, v[3] - z) + 5, { fill: look.rule, alpha: k }).line([[v[0] - 5, z], [v[2] + 5, z]], { stroke: look.ink, width: 1.2, alpha: k }); }, { layer: -2e5 });
    if (seen([away, 0, 0], 420)) { wheelShadow(w, look, { at: [away, 0, 0], turn: turn + away / 304, ground: ROAD }); wheel(w, look, { at: [away, 0, 0], turn: turn + away / 304, ground: ROAD, layer: side }); }
    if (seen([0, bodyY, 0], 250) || seen([0, rotorY, 0], 200)) {
      shaft(w, look, { from: [0, rotorY + HALF - 4, 0], to: [0, -52, 0], r: 15, turn, layer: near(w, [0, -170, 0]) });
      rotor(w, look, rotorY, st, near(w, [0, rotorY, 0]));
      if (e > 0.01) shaft(w, look, { from: [0, rotorY - HALF - 46, 0], to: [0, rotorY - HALF, 0], r: 15, turn, mark: false, layer: near(w, [0, rotorY - HALF, 0]) + 1 });
      stator(w, look, bodyY, st, e, near(w, [0, bodyY, 0]));
    }
    if (s.pack > 0.001) battery(w, look, all, env, -1700 * (1 - smoother(s.pack)));
    if (s.pack > 0.47 && seen([-250, bodyY, 0], 330)) cable(w, look, bodyY, cur, t, smooth(part(s.pack, 0.45, 1)), M);
    if (s.foot > 0.001) foot(w, look, s.pedal, -1500 * (1 - smoother(s.foot)), M + 200);
    w.done();
  },
  notes: {
    answer: "An electric car's motor also works as a generator. When the driver lifts off, the rolling wheels turn the motor, and its magnets sweep past copper coils and push charge back into the battery. That charge makes the coils pull back on the magnets, which slows the car. In a gentle stop about two thirds of the energy returns. This is called regenerative braking.",
    meet: [
      ["Ore trains", "Trains loaded with iron ore roll downhill from Kiruna in Sweden to the port of Narvik in Norway. Their motors brake them, and the electricity helps pull the empty trains back up."],
      ["One-pedal driving", "Many electric cars slow so strongly when the driver lifts off that the brake pedal is hardly used. On most of them the brake lights still come on."],
      ["Every electric car has pads too", "Ordinary brakes help with hard stops, and take over when the battery is full and has no room for more charge."],
      ["Gears in between", "Most electric cars have gears that let the motor turn about nine times for each turn of the wheel. This drawing leaves them out."],
    ],
    number: ["2/3", "of the energy of motion, or a little more, comes back in a gentle stop"],
    wrong: ["The motor spins backward to brake.", "It keeps turning the same way. The current runs the other way, and so does the pull on the rotor."],
    about: { name: "Regenerative braking", wiki: "https://en.wikipedia.org/wiki/Regenerative_braking" }, see: ["electricity/generator", "electricity/motor", "electricity/battery", "wheels/disc-brake"],
  },
};

// ---- the motor. Its two faces are flat drawings: x to the right, y down, angles from the top, forward is clockwise
const P = (r, a) => [Math.sin(a) * r, -Math.cos(a) * r], arcOf = (r, a, b, n = 10) => range(n + 1, (i) => P(r, lerp(a, b, i / n))), ringOf = (r) => arcOf(r, 0, TAU, 72), sector = (r0, r1, a, b, n) => [...arcOf(r1, a, b, n), ...arcOf(r0, b, a, n)];
const blue = (look) => look.enamel, gold = (look) => look.brass, copper = (look) => mix(look.tan, look.mark, 0.12);
const end = (look, v) => mix(shade(look.steel, -0.16), v > 0 ? blue(look) : gold(look), clamp(Math.abs(v) * 1.25));

function statorFace(g, look, { turn, cur, px, lines }) {
  const line = { stroke: look.edge, width: 1.3 }, thin = { stroke: look.edge, width: 1 }, fine = px < 0.9;
  g.poly([ringOf(140), ringOf(78)], { fill: g.linear([-100, -100], [100, 100], [[0, shade(look.steel, -0.2)], [1, shade(look.steel, -0.5)]]), rule: "evenodd", ...line });
  g.poly([ringOf(127), ringOf(78)], { fill: shade(look.rubber, -0.35), rule: "evenodd", ...thin });
  g.poly([ringOf(127), ringOf(112)], { fill: shade(look.steel, -0.1), rule: "evenodd", ...thin });
  for (let j = 0; j < TEETH; j++) { const a = (j / TEETH) * TAU, m = pull(a, turn, cur), c = end(look, m), u = [Math.sin(a), -Math.cos(a)], v = [Math.cos(a), Math.sin(a)], q = (r, k) => [u[0] * r + v[0] * k, u[1] * r + v[1] * k], copp = copper(look);
    g.poly([q(114, -8.5), q(114, 8.5), ...arcOf(85.5, a + 0.1, a + 0.2, 3), ...arcOf(78, a + 0.215, a - 0.215, 10), ...arcOf(85.5, a - 0.2, a - 0.1, 3)], { fill: c, ...line });
    g.poly([q(113.6, -7.8), q(113.6, 7.8), q(110, 7.8), q(110, -7.8)], { fill: mix(c, shade(look.steel, -0.1), 0.5) });
    for (const k of [-1, 1]) { const w0 = 9, w1 = 20.5, box = [q(88, k * w0), q(88, k * (w1 - 1)), q(92, k * w1), q(108.5, k * w1), q(110.5, k * (w1 - 2)), q(110.5, k * w0)]; g.poly(box, { fill: fine ? shade(copp, -0.35) : copp, ...thin });
      if (fine) for (let r = 0; r < 5; r++) for (let n = 0; n < 3; n++) { const o = q(90.4 + r * 4.4, k * (11 + n * 3.8)); g.circle(o, 1.95, { fill: g.radial([o[0] - 0.6, o[1] - 0.7], 2.6, [[0, shade(copp, 0.45)], [0.5, copp], [1, shade(copp, -0.3)]]), stroke: look.edge, width: 0.7 }); } } }
  if (fine) for (let i = 0; i < 6; i++) { const o = P(133.5, (i / 6) * TAU + 0.26); g.circle(o, 4, { fill: look.brass, ...thin }).line([[o[0] - 2.4, o[1] - 1.4], [o[0] + 2.4, o[1] + 1.4]], { stroke: look.edge, width: 1.3 }); }
}
function rotorFace(g, look, { turn, cur, px, lines, mid }) {
  const line = { stroke: look.edge, width: 1.3 }, step = TAU / POLES;
  g.poly(ringOf(61.5), { fill: g.linear([-45, -45], [45, 45], [[0, shade(look.steel, 0.25)], [1, shade(look.steel, -0.22)]]), ...line });
  for (let i = 0; i < POLES; i++) { const a = turn + i * step, c = i % 2 ? gold(look) : blue(look); g.poly(sector(61, 75.5, a - step * 0.45, a + step * 0.45), { fill: c, ...line }); g.poly(sector(72.5, 74.6, a - step * 0.43, a + step * 0.43), { fill: shade(c, 0.28) }); }
  for (let i = 0; i < 6; i++) g.circle(P(47, turn + step / 2 + (i / 6) * TAU), 6, { fill: shade(look.rubber, -0.3), stroke: look.edge, width: 1 });
  g.poly(sector(21, 60, turn - 0.075, turn + 0.075, 4), { fill: look.mark });
  g.circle([0, 0], 21, { fill: shade(look.steel, -0.12), ...line }).circle([0, 0], 15, { fill: g.linear([-10, -10], [10, 10], [[0, shade(look.steel, 0.4)], [1, shade(look.steel, -0.25)]]), ...line });
  // the pull between each tooth and the nearest magnet of the other color. The lines lean the way the rotor is pulled
  if (lines > 0.01) for (let j = 0; j < TEETH; j++) { const a = (j / TEETH) * TAU, m = pull(a, turn, cur); if (Math.abs(m) < 0.06) continue; let best = 9; for (let i = 0; i < POLES; i++) { if ((i % 2 ? 1 : -1) * m > 0) { const d = mod(turn + i * step - a + Math.PI, TAU) - Math.PI; if (Math.abs(d) < Math.abs(best)) best = d; } }
    if (Math.abs(best) > 0.8) continue; const ties = [-1, 0, 1].map((k) => { const b = a + k * 0.11, c = a + best * 0.9 + k * 0.09; return range(11, (i) => { const u = i / 10; return P(lerp(82, 67, u), lerp(b, c, smooth(u))); }); }), show = lines * clamp(Math.abs(m) * 1.6 - 0.1); g.line(ties, { stroke: look.edge, thick: 2, alpha: show, cap: "round" }).line(ties, { stroke: look.cream, thick: 1.25, alpha: show, cap: "round" }); }
  // the push on the rotor: its length is its strength, forward or back
  const l = cur * 2.5 * lines; if (Math.abs(l) > 0.03) { const d = Math.sign(l), h = Math.min(0.5, Math.abs(l) * 0.6) * d, a0 = mid - l / 2, a1 = mid + l / 2, R = 41; g.poly([...arcOf(R + 4.5, a0, a1 - h, 20), P(R + 11, a1 - h), P(R, a1), P(R - 11, a1 - h), ...arcOf(R - 4.5, a1 - h, a0, 20)], { fill: look.cream, stroke: look.edge, width: 1.4 }); }
}
const flatOn = (w, y, fn, layer) => w.decal([0, y, 0], [1, 0, 0], [0, 0, -1], fn, { layer });
function rotor(w, look, y, st, L) {
  const step = TAU / POLES, at = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
  if (Math.abs(w.eye[1]) < 0.999) { turned(w, { at: [0, y, 0], profile: [[15, HALF], [61, HALF], [61, -HALF]], color: look.steel, layer: L });
    const all = range(POLES, (i) => ({ i, a: st.turn + i * step })).map((q) => ({ ...q, d: Math.sin(q.a) * w.eye[0] + Math.cos(q.a) * w.eye[2] })).sort((p, q) => p.d - q.d);
    all.forEach(({ i, a }, k) => { const n = range(9, (j) => a - step * 0.45 + (j / 8) * step * 0.9); slab(w, { at: [0, y + HALF, 0], u: [1, 0, 0], v: [0, 0, 1], shape: [...n.map((b) => at(75.5, b)), ...[...n].reverse().map((b) => at(61, b))], h: 2 * HALF, color: i % 2 ? gold(look) : blue(look), gloss: 0.4, layer: L + 0.01 + k * 0.001 }); }); }
  flatOn(w, y - HALF, () => rotorFace(w.g, look, st), L + 0.03);
}
function stator(w, look, y, st, e, L) {
  const open = Math.abs(w.eye[1]) < 0.999; // seen face on, only the face shows
  if (open) { turned(w, { at: [0, y, 0], profile: [[78, HALF], [140, HALF]], color: shade(look.steel, -0.3), layer: L + (e > 0.3 ? 0.001 : -0.2) }); turned(w, { at: [0, y, 0], profile: [[78, HALF], [78, -HALF]], color: shade(look.steel, -0.4), layer: L + (e > 0.3 ? 0.002 : -0.19) });
    turned(w, { at: [0, y, 0], profile: [[140, -HALF], [140, HALF]], color: shade(look.steel, -0.22), gloss: 0.3, layer: L + 0.04, ticks: [{ n: 44, turn: 0.03, bands: [0], from: 0.1, to: 0.9, alpha: 0.55, width: 1.1 }] }); }
  // the blue box on top turns the battery's steady current into the changing one the coils need
  const z = 134, box = (x0, x1, z0, z1, y0, y1, c, l) => slab(w, { at: [0, y1, 0], u: [1, 0, 0], v: [0, 0, 1], shape: [[x0 + 5, z0], [x1 - 5, z0], [x1, z0 + 5], [x1, z1 - 5], [x1 - 5, z1], [x0 + 5, z1], [x0, z1 - 5], [x0, z0 + 5]], h: y1 - y0, color: c, gloss: 0.3, layer: l });
  box(-84, 70, z, z + 58, y - 54, y + 54, look.enamel, L + 0.05); box(-98, -83, z + 16, z + 42, y - 16, y + 16, look.brass, L + 0.049);
  flatOn(w, y - HALF, () => statorFace(w.g, look, st), L + 0.045);
}
/** High-voltage cable is orange in every electric car, as a warning. Beads show which way the charge flows, and how much. */
function cable(w, look, y, cur, t, k, L) {
  const pts = through([[-96, y, 163], [-170, y, 158], [-262, y, 96], [-318, y, -60], [-368, y, -146], [PACK.x1 + 2, y, -158]], 10), show = pts.slice(0, Math.max(2, Math.round(k * pts.length))), c = mix(look.hot, look.tan, 0.22), g = w.g;
  w.paint([-300, y, 0], () => { const q = show.map(w.p), up = q.map(([a, b]) => [a - 2.4, b - 3.4]); g.line(q, { stroke: look.edge, thick: 22 + 2.6 * g.px, cap: "butt" }).line(q, { stroke: shade(c, -0.12), thick: 22, cap: "butt" }).line(up, { stroke: c, thick: 14, cap: "butt" }).line(up.map(([a, b]) => [a - 1, b - 1.6]), { stroke: shade(c, 0.35), thick: 3, cap: "butt" }); }, { layer: L + 60 }); if (k < 0.995) return;
  w.paint([-300, y, 0], () => { const n = 11; for (let i = 0; i < n; i++) for (const d of [-1, 1]) { const a = clamp(cur * d * 1.4 + (cur * d > 0 ? 0.25 : 0)); if (a < 0.02) continue; const u = mod((i + t * 0.8) / n, 1), q = (d < 0 ? u : 1 - u) * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(q)), p = w.p(pts[j].map((c, m) => lerp(c, pts[j + 1][m], q - j))); /* cur below 0 runs from the motor to the battery */ g.circle(p, (3.2 + 4.2 * a), { fill: look.cream, stroke: look.edge, width: 1.1, alpha: clamp(Math.sin(Math.PI * u) * 5) }); } }, { layer: L + 61 });
}
/** The battery: a shallow tray packed with cells the size of a finger. Twelve of them can be lifted out to show their charge. */
function battery(w, look, s, env, dx) {
  const { x0, x1, y0, y1, top, deep } = PACK, g = w.g, v = env.view, up = s.lift > 0.001, L = near(w, [0, y0, 0]), z0 = top - deep, px = env.px;
  if (z0 > ROAD) w.decal([(x0 + x1) / 2 + dx, MY, ROAD], [1, 0, 0], [0, -1, 0], () => g.rect(-(x1 - x0) / 2 + 36, -224, x1 - x0, y1 - y0, { r: 40, fill: look.rule }), { layer: -1e5 });
  w.box({ at: [(x0 + x1) / 2 + dx, MY, z0 - 8], size: [x1 - x0, y1 - y0, deep + 8], color: look.enamel, layer: L - 20 });
  w.decal([x0 + dx, y0, top], [1, 0, 0], [0, -1, 0], () => {
    g.rect(7, -(y1 - y0) + 7, x1 - x0 - 14, y1 - y0 - 14, { fill: shade(look.rubber, -0.35), stroke: look.edge, width: 1 }); if (Math.abs(w.eye[2]) < 0.02) return;
    const on = [], full = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { if (up && j === 0 && i >= FIRST && i < FIRST + 12) continue; const [x, y] = cellAt(i, j), p = w.p([x + dx, y, top]); if (p[0] < v[0] - 12 || p[0] > v[2] + 12 || p[1] < v[1] - 12 || p[1] > v[3] + 12) continue; on.push([x - x0, -(y - y0)]); }
    const n = px < 0.32 ? 16 : px < 1 ? 9 : 6, disc = (r, ox = 0) => on.map((c) => range(n, (k) => polar(r, (k / n) * TAU, [c[0] + ox, c[1] + ox]))); if (!on.length) return;
    g.poly(disc(9.2), { fill: gold(look), stroke: look.edge, width: px < 1 ? 1 : 0.5 }); if (px < 1.4) g.poly(disc(7.4), { fill: shade(look.steel, -0.12), stroke: look.edge, width: 0.7 }); if (px < 0.5) g.poly(disc(3.4), { fill: shade(look.steel, 0.35), stroke: look.edge, width: 0.8 });
  }, { layer: L - 19 });
  if (up) for (let i = 0; i < 12; i++) { const [x, y] = cellAt(FIRST + i, 0), rise = 98 * smoother(part(s.lift, i * 0.025, 0.7 + i * 0.025)), full = clamp(s.charge - i), z = top - 65 + rise, l = 1 + 61 * full;
    w.decal([x, y, top], [1, 0, 0], [0, -1, 0], () => g.circle([0, 0], 9.4, { fill: look.edge }), { layer: L - 18 });
    if (rise > 0.3) turned(w, { at: [x, y, z], axis: [0, 0, 1], profile: [[0, 0], [9, 0], [9, l], [9, 62], [8.2, 63.5], [7.4, 63.5], [7.4, 64.6], [3.4, 64.6], [3.4, 66.8], [0, 66.8]], colors: [look.steel, gold(look), look.cream, look.edge, look.edge, look.steel, look.steel, look.steel, shade(look.steel, 0.3)], color: look.steel, gloss: 0.45, layer: L + 5 + (w.eye[0] > 0 ? i : -i) * 0.01, crease: 0.9, width: 1.2 }); }
}
// ---- the driver's foot. The pedal is hinged at the heel, on the floor above the battery
const HEEL = [-668, -104], tilt = (p) => rad(lerp(60, 24, p)), onFoot = (p, a, b) => { const c = Math.cos(tilt(p)), n = Math.sin(tilt(p)); return [HEEL[0] + a * c - b * n, MY - 40, HEEL[1] + a * n + b * c]; };
function foot(w, look, p, dx, L) {
  const c = Math.cos(tilt(p)), n = Math.sin(tilt(p)), o = { u: [c, 0, n], v: [-n, 0, c] }, at = [HEEL[0] + dx, MY + 44, HEEL[1]], S = (shape, h, back, color, l, more) => slab(w, { ...o, at: [at[0], at[1] - back, at[2]], shape, h, color, layer: L + l, ...more });
  const hem = onFoot(p, 70, 128), knee = [-1190, 610], d = [knee[0] - hem[0], knee[1] - hem[2]], len = Math.hypot(...d), q = [-d[1] / len, d[0] / len], leg = (k, r) => [hem[0] + dx + d[0] * k + q[0] * r, hem[2] + d[1] * k + q[1] * r];
  S([[-6, -20], [292, -20], [296, -14], [292, -5], [-6, -5]], 92, -2, look.steel, 0); S(range(9, (i) => i).flatMap((i) => [[60 + i * 25, -5], [64 + i * 25, 0], [76 + i * 25, 0], [80 + i * 25, -5]]), 88, 0, look.rubber, 0.01, { edge: look.edge });
  turned(w, { at: [at[0] - 4, MY, at[2] - 14], profile: [[0, -52], [10, -52], [10, 52], [0, 52]], color: look.brass, layer: L + 0.02 });
  slab(w, { at: [0, MY + 50, 0], u: [1, 0, 0], v: [0, 0, 1], shape: [leg(-0.04, -66), leg(1.6, -100), leg(1.6, 100), leg(-0.04, 66)], h: 104, color: mix(look.enamel, look.ink, 0.55), gloss: 0.05, layer: L + 0.06 });
  S(through([[4, 13], [262, 13], [277, 26], [270, 48], [232, 62], [182, 78], [142, 108], [124, 150], [24, 150], [10, 96], [3, 48]], 6, true), 82, 3, look.tan, 0.03, { gloss: 0.12, lines: false });
  S([[0, 1], [84, 1], [92, 6], [122, 6], [132, 1], [262, 1], [280, 14], [276, 22], [258, 15], [0, 15], [-3, 8]], 88, 0, look.cream, 0.04);
  w.decal([at[0], at[1] - 85.4, at[2]], o.u, o.v, () => { const g = w.g, l = { stroke: look.edge, width: 1.1 }; g.line([through([[232, 62], [222, 40], [206, 15]], 6), through([[142, 108], [120, 74], [112, 15]], 6)], l); g.line(range(4, (i) => [[196 - i * 17, 60 + i * 12], [170 - i * 15, 48 + i * 11]]), { stroke: look.cream, thick: 5, cap: "round" }); }, { layer: L + 0.05 });
}
