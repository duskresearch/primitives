// A refrigerator cut open from the side, with its one loop of pipe drawn as glass. 5 units are 1 cm. The floor is y 0.
// Everything flows with the crank (s.crank + s.turns, in turns), so scrolling runs the machine and so does the reader's hand.
import { add, clamp, cubic, hash, lerp, mod, part, phase, range, smooth, sub, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { bond, molecule, pack, pipe, table } from "./parts.mjs";

const W = 15, BORE = 11, TAU = Math.PI * 2;
/** A path with its square corners rounded. */
const bend = (pts, r) => pts.flatMap((c, i) => { if (!i || i === pts.length - 1) return [c]; const u = unit(sub(pts[i - 1], c)), v = unit(sub(pts[i + 1], c)); return range(9, (k) => { const a = (k / 8) * Math.PI / 2; return add(add(c, u, r * (1 - Math.sin(a))), v, r * (1 - Math.cos(a))); }); });
/** Points every unit along a path, so that finding a place on it is quick. */
const measure = (pts) => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const len = L.at(-1), n = Math.ceil(len / 2), out = []; let j = 1; for (let q = 0; q <= n; q++) { const s = (q / n) * len; while (j < L.length - 1 && L[j] < s) j++; const f = (s - L[j - 1]) / (L[j] - L[j - 1] || 1); out.push([lerp(pts[j - 1][0], pts[j][0], f), lerp(pts[j - 1][1], pts[j][1], f)]); } return { pts: out, len, at: (s) => { const x = clamp(s / len) * n, i = Math.min(n - 1, Math.floor(x)); return [lerp(out[i][0], out[i + 1][0], x - i), lerp(out[i][1], out[i + 1][1], x - i)]; } }; };
const EV = [-400, -374, -348, -322], CO = range(7, (i) => -410 + 36 * i);
const COLD = measure(bend([[70, -400], [-111, -400], [-111, -374], [47, -374], [47, -348], [-111, -348], [-111, -322], [77, -322], [77, -150], [168, -150], [168, -124]], 13));
const HOT = measure(bend([[192, -124], [192, -150], [288, -150], [288, -410], [128, -410], [128, -374], [258, -374], [258, -338], [128, -338], [128, -302], [258, -302], [258, -266], [128, -266], [128, -230], [258, -230], [258, -194], [140, -194]], 18));
const THIN = measure(bend([[122, -194], [106, -194], [106, -400], [66, -400]], 12));
const wall = (M) => pipe(M.pts, BORE).wall, COLDWALL = wall(COLD), HOTWALL = wall(HOT);
/** How full each run of pipe is: boiling empties it, cooling fills it. */
const EVFULL = [0.64, 0.5, 0.34, 0.14], COFULL = [0, 0.1, 0.22, 0.38, 0.54, 0.7, 0.86];
const C = [180, -46], PIN = 22, ROD = 44, KNOB = 33, HEAD = -125;
const gapAt = (f) => { const a = f * TAU, y = C[1] - PIN * Math.cos(a) - Math.sqrt(ROD * ROD - (PIN * Math.sin(a)) ** 2); return { pin: [C[0] + PIN * Math.sin(a), C[1] - PIN * Math.cos(a)], y, gap: y - 11 - HEAD }; };
const RATIO = 9 ** (1 / 1.09); // 0.58 bar when it boils at -25 degrees, 5.3 bar when it turns liquid at 40: nine times the pressure
/** Isobutane: one carbon holding three others and a hydrogen. */
const ISO = (() => { const cc = bond("C", "C").d, ch = bond("C", "H").d, a = Math.acos(-1 / 3), dirs = [[0, 0, 1], ...range(3, (i) => [Math.sin(a) * Math.cos(i * TAU / 3), Math.sin(a) * Math.sin(i * TAU / 3), Math.cos(a)])], atoms = [{ el: "C", p: [0, 0, 0] }, { el: "H", p: dirs[0].map((v) => v * ch) }], bonds = [[0, 1]];
  for (const d of dirs.slice(1)) { const c = atoms.length, p = d.map((v) => v * cc); atoms.push({ el: "C", p }); bonds.push([0, c]); const e1 = [-d[1], d[0], 0], m = Math.hypot(...e1), x = e1.map((v) => v / m), y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]];
    for (let h = 0; h < 3; h++) { const w = (h * TAU) / 3 + 0.5, q = p.map((v, j) => v + ch * (d[j] / 3 + Math.sin(a) * (x[j] * Math.cos(w) + y[j] * Math.sin(w)))); atoms.push({ el: "H", p: q }); bonds.push([c, atoms.length - 1]); } }
  return { atoms, bonds }; })();
const turnOf = (i, t = 0) => [["x", hash(i, 1) * 360 + t * 14], ["y", hash(i, 2) * 360 + t * 10], ["z", hash(i, 3) * 360]];
// the close look at boiling happens in the second run
const SEE = [-30, -374], SURF = SEE[1] + BORE / 2 - BORE * EVFULL[1], CROWD = pack(() => true, [SEE[0] - 21, SURF + 1.05, 42, BORE * EVFULL[1] - 1.8], 2.15, 5);
const hue = (look, T) => ramp([mix(look.nitrogen, look.glass, 0.25), mix(look.nitrogen, look.glass, 0.72), mix(look.glass, look.cream, 0.6), mix(look.oxygen, look.cream, 0.5), mix(look.oxygen, look.cream, 0.18)], clamp((T + 25) / 90));
const heatTone = (look) => mix(look.flame, look.oxygen, 0.5);
const state = (s) => { const h = clamp(s.hand), on = lerp(s.on, 1 - Math.exp(-s.turns * 1.3), h); return { on, T: lerp(s.T, 4 + 16 * Math.exp(-s.turns * 0.7), h), run: s.crank + s.turns }; };
const knob = (s) => { const a = (s.crank + s.turns) * TAU; return [C[0] + KNOB * Math.sin(a), C[1] - KNOB * Math.cos(a)]; };
const ALL = [-216, -452, 516, 482], TALL = [-178, -640, 482, 694], SEAT = [0, 0.08, 1, 0.8];

export default {
  ask: "Why is the back of a refrigerator warm?",
  live: true, still: 0.4,
  opening: { crank: 0.2, turns: 0, on: 1, T: 4, hand: 0 },
  frame: ALL, tall: TALL,
  title: { set: {}, at: "tl", frame: [-705, -603, 1029, 643], room: [0, 0, 1, 1], tall: [-178, -966, 482, 1043], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "Warm milk stands in a refrigerator. Air carries its heat, drawn as orange dots, up to a cold pipe at the top.", at: "l", set: { crank: 1.2, T: 20 }, frame: [-214, -434, 330, 276], tall: [-150, -424, 200, 290], room: [0.35, 0.09, 1, 1] },
    { say: "The pipe holds isobutane, a gas used in camping stoves. Here the pressure is so low that it boils at about −25 °C (−13 °F). Even cold milk is hot enough to boil it.", at: "bl", set: { crank: 2.1, T: 15 }, frame: [-128, -412, 130, 58], tall: [-124, -424, 100, 124], room: [0, 0.1, 1, 0.8] },
    { say: "To get out of the liquid, a molecule has to tear loose from its neighbors. That takes heat, and the molecule carries the heat away with it.", at: "bl", set: { crank: 2.6, T: 14 }, frame: [SEE[0] - 13, SEE[1] - 8.4, 26, 16.8], tall: [SEE[0] - 8.5, SEE[1] - 10, 17, 21], room: [0, 0.08, 1, 0.8] },
    { say: "A pump squeezes the gas. As the piston rises, it knocks into the molecules, and they fly off faster.", at: "r", set: { crank: 3.55, T: 11 }, frame: [96, -172, 176, 178], tall: [118, -172, 128, 190], room: [0, 0.09, 0.64, 1] },
    { say: "The faster they fly, the hotter the gas.", size: "l", at: "r", set: { crank: 3.87, T: 10 }, frame: [128, -160, 108, 112], tall: [136, -172, 88, 128], room: [0, 0.09, 0.52, 1] },
    { say: "The hot gas runs through the pipe behind the refrigerator. The kitchen is cooler, so heat flows out into the room, and the gas turns back into a liquid.", at: "r", set: { crank: 5.1, T: 7 }, frame: [60, -434, 262, 268], tall: [92, -440, 250, 300], room: [0, 0.09, 0.66, 1] },
    { say: "The liquid goes back in through a very thin copper tube. Past the tube the pressure is low, so the liquid boils again and turns icy cold.", at: "bl", set: { crank: 5.9, T: 5 }, frame: [14, -418, 104, 48], tall: [30, -424, 84, 92], room: [0, 0.1, 1, 0.8] },
    { say: "Heat flows from warm things to cooler ones. The pipe inside is colder than the milk, so it takes in the milk's heat. The pipe outside is hotter than the kitchen, so it gives that heat away.", at: "l", set: { crank: 7.2, T: 4 }, frame: ALL, tall: TALL, tallRoom: SEAT, room: [0.35, 0.1, 0.99, 1] },
  ],
  play: { say: "Turn the brass wheel, which stands in for the electric motor. Get the milk down to 4 degrees, and see where its heat goes.", at: "l", set: { crank: 8, turns: 1.65, hand: 1 }, frame: ALL, tall: TALL, tallRoom: SEAT, room: [0.35, 0.1, 0.99, 1] },
  handles: [{ key: "turns", min: 0, max: 8, label: "Turns of the pump", value: (s) => `${s.turns.toFixed(1)} turns, the milk is at ${Math.round(state(s).T)} degrees`, from: 9, at: (s) => knob(s), drag: (p, s) => { const f = mod(s.crank + s.turns, 1), a = Math.atan2(p[0] - C[0], C[1] - p[1]) / TAU; let d = a - f; d -= Math.round(d); return s.turns + d; } }],
  strip: [1, 3, 6, 8],
  draw(g, s, env) {
    const { look, t, px } = env, { on, T, run } = state(s);
    table(g, look, 0, { deep: 40, back: 20 }); for (const [x, r] of [[-40, 172], [184, 54]]) g.with({ at: [x, -1], scale: [1, 0.09] }, () => g.circle([0, 0], r, { fill: g.radial([0, 0], r, [[0, alpha(look.edge, 0.6)], [0.72, alpha(look.edge, 0.42)], [1, alpha(look.edge, 0)]]) }));
    // the rack of wires that spreads the heat behind the refrigerator
    g.line(range(17, (i) => [[122 + i * 8.6, -428], [122 + i * 8.6, -176]]), { stroke: look.edge, thick: 2.6 }).line(range(17, (i) => [[122 + i * 8.6, -427], [122 + i * 8.6, -177]]), { stroke: look.iron, thick: 1.6 });
    cabinet(g, look, T, on);
    food(g, look, T, px);
    // pipes: the thin tube, the cold side, the hot side
    const tEv = lerp(20, -25, on), tCo = lerp(20, 42, on);
    tubeOf(g, look, COLD, COLDWALL, (q) => (q < 640 ? tEv : lerp(tEv, lerp(20, 8, on), part(q, 640, 900))), EV, EVFULL, [-124, 60], px);
    frost(g, look, on); spray(g, look, t, on);
    tubeOf(g, look, HOT, HOTWALL, (q) => lerp(lerp(20, 62, on), tCo, part(q, 60, 640)), CO, COFULL, [115, 271], px);
    g.line(THIN.pts, { stroke: look.edge, thick: 3.8 + 1.6 * px }).line(THIN.pts, { stroke: mix(look.brass, look.oxygen, 0.2), thick: 3.8 }).line(THIN.pts.map((p) => [p[0] - 0.8, p[1] - 0.8]), { stroke: shade(look.brass, 0.5), thick: 0.8 });
    g.rect(118, -201.5, 26, 15, { r: 6, fill: g.linear([0, -202], [0, -186], [[0, shade(look.brass, 0.1)], [0.3, shade(look.brass, 0.5)], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.1 });
    // bubbles in the boiling liquid
    const small = 1 - part(px, 0.052, 0.085), big = 1 - small;
    if (on > 0.02) for (let i = 0; i < 74; i++) { const r = i % 4, f = EVFULL[r], x = lerp(-104, r === 3 ? 20 : 44, hash(i, 21)), k = mod(t * (0.35 + 0.25 * hash(i, 23)) + hash(i, 22), 1), hi = BORE * f; if (r === 1 && Math.abs(x - SEE[0]) < 24 && small > 0) continue; if (r === 3 && x > -30) continue; const R = (0.5 + 1.1 * hash(i, 24)) * Math.sin(Math.PI * k) ** 0.6 * on * (0.5 + f); g.circle([x + wobble(t + i, 4) * 0.5, EV[r] + BORE / 2 - hi * k], R, { fill: mix(look.cream, look.glass, 0.4), stroke: mix(look.nitrogen, look.edge, 0.4), width: 0.7 }); }
    // gas, crowded where the pressure is high
    gas(g, look, COLD, run, 40, EV, EVFULL, 0, t, big); gas(g, look, HOT, run, lerp(24, 40 / 7, on), CO, COFULL, 300, t);
    pump(g, look, run, on, t, px);
    if (small > 0.01) close(g, look, t, small);
    heat(g, look, run, t, px, on);
  },
  notes: {
    answer: "A refrigerator moves heat instead of making cold. A liquid boils at about −25 °C in a pipe inside, and boiling takes heat from the food. A pump squeezes the gas until it is hotter than the kitchen. In the pipe at the back it gives that heat to the room and turns liquid again. That is why the back is warm, or the sides in many new ones.",
    meet: [
      ["Air conditioners", "The same loop with a room in place of the food. The part that hangs outside blows hot air, because it is getting rid of the heat from indoors."],
      ["Heat pumps", "Turn the loop around and it warms a house. It boils its liquid with outdoor air, which works even on a freezing day because the liquid is colder still."],
      ["[Spray cans](/objects/spray-can)", "When a painter sprays for ten seconds, the can turns cold in the hand. The liquid inside is boiling, and it takes the heat from the metal and from the hand."],
      ["Wet skin", "Stepping out of a pool feels cold for the same reason. Water leaving your skin takes heat along, one molecule at a time."],
    ],
    number: ["−25 °C", "About where the liquid boils inside a kitchen refrigerator. At ordinary pressure it would boil at −12 °C."],
    wrong: ["Leaving the refrigerator open cools the kitchen.", "It warms the kitchen. All the heat it takes in at the front comes out at the back, and the heat from its motor comes on top."],
    about: { name: "Refrigerator", wiki: "https://en.wikipedia.org/wiki/Refrigerator" }, see: ["chemistry/pressure-and-boiling", "chemistry/boiling", "cooking/convection", "water/lift-pump"],
  },
};

/** The box itself: a door at the left, thick walls of foam cut through, and the cold room inside. */
function cabinet(g, look, T, on) {
  const shell = mix(look.cream, look.glass, 0.35), cold = mix(mix(look.cream, look.glass, 0.5), look.nitrogen, 0.24 * clamp((22 - T) / 18));
  for (const x of [-172, 52]) g.rect(x, -16, 24, 16, { r: 2, fill: look.iron, stroke: look.edge, width: 1 });
  g.rect(-196, -446, 288, 432, { r: 16, fill: g.linear([-196, 0], [92, 0], [[0, shade(shell, 0.3)], [1, shade(shell, -0.14)]]), stroke: look.edge, width: 1.6 });
  g.rect(-190, -440, 276, 420, { r: 11, fill: look.wax, stroke: shade(look.wax, -0.35), width: 0.8 });
  g.with({ clip: [[-190, -440], [86, -440], [86, -20], [-190, -20]] }, () => { for (let i = 0; i < 620; i++) { const x = -188 + 272 * hash(i, 41), y = -438 + 416 * hash(i, 42); if (x > -152 && x < 66 && y > -426 && y < -42) continue; g.circle([x, y], 0.7 + 1.2 * hash(i, 43), { fill: shade(look.wax, hash(i, 44) > 0.5 ? -0.12 : 0.4) }); } });
  g.rect(-150, -424, 214, 380, { r: 9, fill: g.linear([-150, -424], [64, -44], [[0, shade(cold, -0.16)], [0.35, cold], [1, shade(cold, 0.24)]]), stroke: look.edge, width: 1.3 });
  g.poly([[-144, -424], [-104, -424], [-144, -330]], { fill: look.edge, alpha: 0.05 });
  // the door, its rubber seal and its handle
  g.line([[-158, -443], [-158, -17]], { stroke: look.edge, width: 1.3 }); for (const y of [-434, -34]) g.rect(-161, y, 13, 8, { r: 3, fill: look.iron, stroke: look.edge, width: 0.8 });
  g.rect(-212, -300, 9, 96, { r: 4.5, fill: g.linear([-212, 0], [-203, 0], [[0, shade(look.brass, 0.55)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.1 }); for (const y of [-290, -222]) g.rect(-205, y, 10, 8, { fill: shade(look.brass, -0.2), stroke: look.edge, width: 0.9 });
}
/** Two shelves with things to eat, and a dial that shows how cold it is. */
function food(g, look, T, px) {
  for (const y of [-176]) { g.rect(-150, y, 214, 6, { fill: mix(look.glass, look.water, 0.3), stroke: look.edge, width: 1.1 }).line([[-148, y + 1.6], [62, y + 1.6]], { stroke: look.cream, width: 1.4 }); }
  const sit = (x, y, r) => g.shadow([x + 3, y], r, 3, 0.45);
  // the milk
  const m = -84, top = -286, body = [[m - 9, top], [m - 9, top + 16], ...cubic([m - 9, top + 22], [m - 10, top + 36], [m - 25, top + 34], [m - 25, top + 52], 10), [m - 25, -180], [m - 21, -176.5]], bottle = [...body, ...[...body].reverse().map(([x, y]) => [2 * m - x, y])], full = bottle.filter((p) => p[1] > top + 20);
  sit(m, -176, 34); g.poly(bottle, { fill: alpha(look.glass, 0.85) }).poly(full, { fill: g.linear([m - 25, 0], [m + 25, 0], [[0, shade(look.cream, -0.05)], [0.3, shade(look.cream, 0.6)], [1, shade(look.cream, -0.2)]]) });
  g.poly(bottle, { stroke: look.edge, width: 1.4 }).rect(m - 12, top - 8, 24, 11, { r: 2.5, fill: g.linear([m - 12, 0], [m + 12, 0], [[0, look.water], [0.3, shade(look.water, 0.4)], [1, shade(look.water, -0.35)]]), stroke: look.edge, width: 1.1 }).line([[m - 19, -238], [m - 19, -190]], { stroke: shade(look.cream, 0.8), thick: 3.4 }); g.type("MILK", [m + 2, -205], 13, { fill: look.water, weight: 700, track: 1 });
  // the dial thermometer
  const d = [-8, -208], R = 27, at = (v, r) => { const a = lerp(-2.2, 2.2, (v + 10) / 40); return [d[0] + r * Math.sin(a), d[1] - r * Math.cos(a)]; };
  sit(d[0], -176, 24); g.poly([[d[0] - 13, -176], [d[0] + 13, -176], [d[0] + 8, -188], [d[0] - 8, -188]], { fill: shade(look.brass, -0.3), stroke: look.edge, width: 1 });
  g.circle(d, R + 3, { fill: g.linear(add(d, [-R, -R]), add(d, [R, R]), [[0, shade(look.brass, 0.55)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.2 }).circle(d, R - 1.5, { fill: look.cream, stroke: look.edge, width: 0.9 });
  g.line(range(9, (i) => { const v = -10 + i * 5; return [at(v, R - 4), at(v, R - (i % 2 ? 7 : 9))]; }), { stroke: look.ink, width: 1 }); for (const v of [-10, 0, 10, 20, 30]) g.type(String(v).replace("-", "−"), at(v, R - 13.5), 6.4, { fill: look.ink });
  g.type(Math.round(T) + "°", [d[0], d[1] + 17], 9, { fill: look.ink, weight: 700 }); if (g.px > 0.8) g.label(Math.round(T) + "°", [d[0], d[1] - R - 3 - 14 * g.px], { size: 21, bold: true }); /* on a phone the dial is too small to read */ g.line([at(T, -5), at(T, R - 6)], { stroke: look.sodium, thick: 1.8 }).circle(d, 2.8, { fill: look.brass, stroke: look.edge, width: 0.8 });
  for (const [x, y] of [[35, -188], [52, -187]]) { g.ellipse([x, y], 9.5, 12, { fill: g.radial([x, y], 13, [[0, look.wax], [0.7, shade(look.wax, -0.08)], [1, shade(look.wood, 0.15)]], [x - 4, y - 5]), stroke: look.edge, width: 1.1 }); }
  // below: apples, a wedge of cheese, a jar of cherries
  sit(-100, -44, 44); for (const [x, c, i] of [[-122, look.leaf, 0], [-84, look.oxygen, 1]]) { const R2 = 19, p = [x, -61]; g.poly(range(40, (k) => { const a = (k / 40) * TAU, q = R2 * (1 - 0.2 * Math.exp(-(((a + TAU / 4 + TAU) % TAU) ** 2) * 6) - 0.2 * Math.exp(-(((a + TAU / 4 + TAU) % TAU - TAU) ** 2) * 6)) * (1 - 0.06 * Math.max(0, Math.sin(a))); return [p[0] + q * 1.04 * Math.cos(a), p[1] + q * 0.92 * Math.sin(a)]; }), { fill: g.radial(p, 24, [[0, shade(c, 0.35)], [0.55, c], [1, shade(c, -0.4)]], [x - 7, -69]), stroke: look.edge, width: 1.2 }).line(cubic([x, -75], [x, -80], [x + 2, -84], [x + 5 - i * 8, -87], 6), { stroke: shade(look.wood, -0.4), thick: 2 }); }
  sit(-18, -44, 40); const ch = look.electron, c2 = mix(ch, look.wax, 0.45); g.poly([[-52, -44], [20, -44], [20, -86], [-52, -58]], { fill: g.linear([-52, -80], [20, -44], [[0, shade(c2, 0.2)], [1, shade(c2, -0.14)]]), stroke: look.edge, width: 1.3 }); for (const [x, y, r] of [[-28, -53, 4.5], [-4, -66, 6], [4, -52, 3.6], [12, -74, 3.2], [-16, -59, 2.4]]) g.circle([x, y], r, { fill: shade(c2, -0.28), stroke: shade(c2, -0.5), width: 0.8 });
  sit(43, -44, 19); g.rect(28, -86, 30, 42, { r: 5, fill: alpha(look.glass, 0.7), stroke: look.edge, width: 1.2 }); for (let i = 0; i < 12; i++) g.circle([34.5 + (i % 3) * 8.5 + (Math.floor(i / 3) % 2 ? 1 : -1), -50 - Math.floor(i / 3) * 7.4], 4.8, { fill: g.radial([34 + (i % 3) * 8.5, -50 - Math.floor(i / 3) * 7.4], 7, [[0, shade(look.sodium, 0.3)], [1, shade(look.sodium, -0.4)]]), stroke: look.edge, width: 0.7 }); g.rect(27, -95, 32, 11, { r: 2, fill: look.iron, stroke: look.edge, width: 1.1 }).line([[32, -80], [32, -52]], { stroke: look.cream, thick: 2, alpha: 0.8 });
}
/** A glass pipe: its bore takes the color of its temperature, and liquid lies along the bottom of each run. */
function tubeOf(g, look, M, bore, temp, ys, full, [x0, x1], px) {
  const N = 46, n = M.pts.length - 1, cut = (i) => Math.round((i / N) * n);
  g.line(M.pts, { stroke: look.edge, thick: W + 2.4 * px, cap: "butt" }).line(M.pts, { stroke: mix(look.glass, look.water, 0.1), thick: W, cap: "butt" }).line(M.pts, { stroke: mix(look.edge, look.water, 0.45), thick: BORE + 1.4 * px, cap: "butt" });
  for (let i = 0; i < N; i++) g.line(M.pts.slice(cut(i), Math.min(n, cut(i + 1) + 1) + 1), { stroke: mix(look.glass, hue(look, temp(((i + 0.5) / N) * M.len)), 0.55), thick: BORE, cap: "butt" });
  g.with({ clip: bore }, () => ys.forEach((y, i) => { if (!full[i]) return; const T = temp(M.len * (ys === EV ? 0.2 : 0.75)), c = mix(hue(look, T), ys === EV ? look.nitrogen : look.oxygen, 0.42), up = y + BORE / 2 - BORE * full[i], end = ys === EV && i === 3 ? 0 : x1; g.poly([[x0, up], [end - 14, up], [end, y + BORE / 2 + 0.3], [x0, y + BORE / 2 + 0.3]], { fill: g.linear([0, up], [0, y + BORE / 2], [[0, shade(c, 0.18)], [1, shade(c, -0.12)]]) }).line([[x0, up], [end - 14, up]], { stroke: shade(c, 0.6), width: 1.3 }); }));
  g.line(M.pts.map((p) => [p[0] - W * 0.27, p[1] - W * 0.27]), { stroke: look.cream, thick: 1.5, alpha: 0.2 + 0.55 * part(px, 0.03, 0.12) });
}
/** Ice from the air of the box, on the coldest pipes. */
function frost(g, look, on) { if (on < 0.02) return; EV.forEach((y, r) => { for (const side of [1, -1]) { const x0 = -108, x1 = r === 3 && side > 0 ? 62 : 44, n = Math.round((x1 - x0) / 0.9), hi = (i) => on * (side > 0 ? 1 : 0.5) * (0.5 + 1.5 * (0.5 + 0.5 * wobble(i * 0.13, r * 2 + side + 5)) + 0.75 * hash(i, r + 7 * side)) * Math.sin(Math.PI * clamp(i / n)) ** 0.3, top = range(n + 1, (i) => [x0 + ((x1 - x0) * i) / n, y + side * (W / 2 + hi(i))]);
  g.poly([...top, [x1, y + side * (W / 2 - 0.1)], [x0, y + side * (W / 2 - 0.1)]], { fill: shade(look.cream, 0.55) }).line(top, { stroke: mix(look.nitrogen, look.cream, 0.35), width: 0.9 }); } }); }
/** The liquid bursting out of the thin tube into the wide one. */
function spray(g, look, t, on) { if (on < 0.02) return; g.with({ clip: [[70, -405.4], [-30, -405.4], [-30, -394.6], [70, -394.6]] }, () => { for (let i = 0; i < 46; i++) { const u = mod(t * (0.55 + 0.3 * hash(i, 51)) + hash(i, 52), 1), x = 66 - 62 * u, y = -400 + (hash(i, 53) - 0.5) * 9.4 * smooth(clamp(u * 3.2)) + 3.4 * u * u, r = (0.55 + 0.6 * hash(i, 54)) * on * (1 - 0.7 * u) * clamp((1 - u) * 5); g.circle([x, y], r, { fill: i % 3 ? mix(look.nitrogen, look.glass, 0.2) : look.cream, stroke: mix(look.nitrogen, look.edge, 0.5), width: 0.7 }); } }); }
/** Gas molecules on their way along a pipe, gap apart, above the liquid where there is some. */
function gas(g, look, M, run, gap, ys, full, seed, t, big = 1) {
  const n = Math.floor(M.len / gap), step = M.len / n, [x0, y0, x1, y1] = g.env.view;
  for (let i = 0; i < n; i++) { const q = mod(i * step + run * 110, M.len), p = M.at(q), r = ys.findIndex((y) => Math.abs(y - p[1]) < 1), f = r < 0 || (ys === CO && p[0] > 268) ? 0 : full[r]; if (p[0] < x0 - 4 || p[0] > x1 + 4 || p[1] < y0 - 4 || p[1] > y1 + 4) continue;
    const a = ys === EV && r === 1 && Math.abs(p[0] - SEE[0]) < 26 ? big : 1; if (a < 0.02) continue; const room = BORE * (1 - f) - 4.4, k = 0.0072 * clamp(room / 2.5 + 0.55), h = hash(i, seed + 6) - 0.5; if (k < 0.0016) continue;
    const at = r < 0 ? [p[0] + h * 5, p[1] + (hash(i, seed + 8) - 0.5) * 4] : [p[0], p[1] - BORE / 2 + 2.2 + Math.max(0, room) * (h + 0.5)]; molecule(g, look, ISO, { at: add(at, [wobble(t * 1.3 + i, 5) * 0.4, wobble(t * 1.3 + i, 7) * 0.4]), k: k * Math.min(1, q / 8, (M.len - q) / 8), turn: turnOf(i + seed), alpha: a }); }
}
/** The pump cut open: a wheel, a rod, a piston, and the gas it squeezes. */
function pump(g, look, run, on, t, px) {
  const f = mod(run, 1), { pin, y, gap } = gapAt(f), metal = (x0, x1, c) => g.linear([x0, 0], [x1, 0], [[0, shade(c, -0.15)], [0.25, shade(c, 0.5)], [0.55, c], [1, shade(c, -0.42)]]), brass = look.brass;
  // stand and wheel
  g.poly([[146, 0], [214, 0], [204, -12], [190, -46], [170, -46], [156, -12]], { fill: metal(146, 214, look.iron), stroke: look.edge, width: 1.3 });
  g.circle(C, 41, { fill: g.linear(add(C, [-30, -30]), add(C, [30, 30]), [[0, shade(brass, 0.5)], [0.5, brass], [1, shade(brass, -0.35)]]), stroke: look.edge, width: 1.5 }).circle(C, 34.5, { stroke: shade(brass, -0.45), width: 1 }); for (let i = 0; i < 5; i++) { const a = f * TAU + ((i + 0.5) * TAU) / 5 - TAU / 4; g.circle([C[0] + 21.5 * Math.cos(a), C[1] + 21.5 * Math.sin(a)], 8.2, { fill: shade(look.iron, -0.25), stroke: look.edge, width: 1.1 }); }
  // cylinder
  const L = 158, R = 202, hot = f > 0.5 ? clamp(47 / Math.max(gap, 47 / RATIO), 1, RATIO) : 1, Tg = lerp(20, 283 * hot ** 0.09 - 273, on);
  g.rect(L - 7, HEAD - 7, R - L + 14, 66, { r: 3, fill: metal(L - 7, R + 7, look.iron), stroke: look.edge, width: 1.4 }).rect(L, HEAD, R - L, 60, { fill: mix(look.glass, look.edge, 0.22), stroke: look.edge, width: 1.1 }).rect(L, HEAD, R - L, Math.max(0.1, gap), { fill: mix(look.glass, hue(look, Tg), 0.75) });
  for (const x of [168, 192]) g.rect(x - BORE / 2, HEAD - 8, BORE, 9, { fill: mix(look.glass, hue(look, x < 180 ? lerp(20, 8, on) : lerp(20, 62, on)), 0.6) }).line([[[x - BORE / 2, HEAD - 7], [x - BORE / 2, HEAD]], [[x + BORE / 2, HEAD - 7], [x + BORE / 2, HEAD]]], { stroke: look.edge, width: 1.1 });
  // rod and piston
  const face = y - 11, wrist = [C[0], y]; g.line([wrist, pin], { stroke: look.edge, thick: 8 + 2.2 * px }).line([wrist, pin], { stroke: shade(look.iron, 0.3), thick: 8 }).line([add(wrist, [-1.8, 0]), add(pin, [-1.8, 0])], { stroke: shade(look.iron, 0.7), thick: 1.4 });
  g.rect(L + 0.6, face, R - L - 1.2, 21, { r: 1.5, fill: metal(L, R, mix(look.iron, look.cream, 0.4)), stroke: look.edge, width: 1.3 }).line([[[L + 1, face + 4], [R - 1, face + 4]], [[L + 1, face + 7.4], [R - 1, face + 7.4]]], { stroke: look.edge, width: 1.6 }).circle(wrist, 3.4, { fill: brass, stroke: look.edge, width: 1 });
  g.circle(pin, 6, { fill: g.radial(pin, 7, [[0, shade(brass, 0.5)], [1, shade(brass, -0.3)]], add(pin, [-2, -2])), stroke: look.edge, width: 1.1 });
  // two flaps: the left one lets gas in, the right one lets it out once it is squeezed enough
  const inn = phase(f, 0.03, 0.1) * (1 - phase(f, 0.42, 0.5)), out = phase(f, 0.5, 0.9) * part(hot, RATIO * 0.88, RATIO) * (1 - phase(f, 0.97, 1)), flap = (x, a, up) => g.line([[x - 6.4, HEAD - (up ? 7.2 : 0)], [x - 6.4 + 12.8 * Math.cos(a), HEAD - (up ? 7.2 : 0) + (up ? -1 : 1) * 12.8 * Math.sin(a)]], { stroke: look.edge, thick: 1.7 });
  flap(168, inn * 0.5, false); flap(192, out * 0.6, true);
  g.with({ clip: [[L, -160], [R, -160], [R, face + 0.5], [L, face + 0.5]] }, () => { for (let i = 0; i < 18; i++) { const h = hash(i, 71), k = 0.0082, b = phase(f, 0.02 + 0.3 * h, 0.16 + 0.32 * h), e = phase(f, 0.9 + 0.05 * h, 0.96 + 0.04 * h), col = i % 6, row = Math.floor(i / 6), sq = clamp(gap / 47), home = [L + 5 + (col + 0.5 + (hash(i, 73) - 0.5) * 0.8) * 5.7, HEAD + 2 + Math.max(0.6, gap - 4.4) * clamp((row + 0.5 + (hash(i, 74) - 0.5) * 0.9) / 3)], jig = [wobble(t * 3 + i, 8) * (0.5 + sq), wobble(t * 3 + i, 9) * 0.9 * sq], from = [168, HEAD - 14], to = [192, HEAD - 14]; const p = b < 1 ? [lerp(from[0], home[0], b * b), lerp(from[1], home[1], b)] : e > 0 ? [lerp(home[0], to[0], Math.min(1, e * 1.6)), lerp(home[1], to[1], e * e)] : home; molecule(g, look, ISO, { at: add(p, jig), k: k * clamp(b * 5) * clamp((1 - e) * 5), turn: turnOf(i, t) }); } });
  // the crank handle
  const a = run * TAU, kn = [C[0] + KNOB * Math.sin(a), C[1] - KNOB * Math.cos(a)]; g.shadow(add(kn, [3, 4]), 8, 7, 0.4); g.circle(kn, 7.6, { fill: g.radial(kn, 9, [[0, shade(look.wood, 0.45)], [0.6, look.wood], [1, shade(look.wood, -0.4)]], add(kn, [-3, -3])), stroke: look.edge, width: 1.3 });
}
/** Inside the boiling pipe: isobutane packed together below, and the ones that got enough heat flying off. */
function close(g, look, t, a) {
  const k = 0.0046, bot = SEE[1] + BORE / 2;
  g.with({ alpha: a, clip: [[SEE[0] - 24, SEE[1] - BORE / 2], [SEE[0] + 24, SEE[1] - BORE / 2], [SEE[0] + 24, bot], [SEE[0] - 24, bot]] }, () => {
    const paint = [...CROWD.map((p, i) => ({ z: p[1], d: () => molecule(g, look, ISO, { at: [p[0] + wobble(t * 2.2 + i, 3) * 0.16, p[1] + wobble(t * 2.2 + i, 4) * 0.13], k, turn: turnOf(i, t * 0.6), quiet: 0.45 }) })), ...flyers(t).map((q) => ({ z: q.p[1] > SURF ? q.p[1] - 0.2 : 99, d: () => molecule(g, look, ISO, { at: q.p, k, turn: turnOf(q.i + 60, t * 2) }) }))];
    paint.sort((p, q) => p.z - q.z).forEach((q) => q.d());
  });
}
/** Molecules that leave: up from below, a hard shake at the surface, then off along the pipe. The heat comes through the glass and goes with them. */
const flyers = (t) => range(5, (i) => { const u = mod(t / 9 + i / 5 + 0.03 * i, 1), x0 = SEE[0] - 11 + 4.6 * i, up = phase(u, 0, 0.34), go = part(u, 0.5, 1), sh = phase(u, 0.3, 0.38) * (1 - go) * 0.34, y = lerp(SEE[1] + BORE / 2 + 1.6, SURF - 0.1, up); return { i, u, p: [x0 + go * go * 30 + wobble(t * 9 + i * 5, 3) * sh, y - 3.9 * smooth(clamp(go * 2.4)) * (0.75 + 0.25 * hash(i, 9)) + wobble(t * 9 + i * 5, 6) * sh] }; });
/** Heat, as orange dots. Three in four come from the food, one in four from the work of the pump. All of them leave at the back. */
function heat(g, look, run, t, px, on) {
  const c = heatTone(look), dot = (p, r, a = 1) => r > 1.2 * px && g.circle(p, r, { fill: c, stroke: mix(look.edge, look.oxygen, 0.25), width: 1.1, alpha: a }).circle(add(p, [-r * 0.32, -r * 0.34]), r * 0.3, { fill: look.cream, alpha: 0.85 * a });
  const r = Math.min(4.1, 15 * px), N = 40, wide = part(px, 0.05, 0.07);
  if (wide > 0) for (let i = 0; i < N; i++) {
    const motor = i % 4 === 3, h = hash(i, 91), h2 = hash(i, 92), u = mod(i / N + run * 0.115 + h * 0.02, 1), enter = 60 + 520 * h2, leave = 260 + 860 * hash(i, 93), jig = [wobble(t * 0.9 + i, 1) * 1.6, wobble(t * 0.9 + i, 2) * 1.6], pt = COLD.at(enter), src = [[-84, -215], [-84, -240], [-20, -60], [-100, -62]][Math.floor(h * 4)]; let p, a = 1;
    if (motor) { const v = part(u, 0.3, 1); if (u < 0.3) p = lerp2(C, [180 + (h > 0.5 ? 13 : -13), HEAD + 6], smooth(u / 0.3)); else p = room(v, leave, h); }
    else if (u < 0.24) { const v = u / 0.24; p = [lerp(src[0] + (h2 - 0.5) * 26, pt[0], smooth(v)) + Math.sin(v * 7 + i) * 9 * Math.sin(Math.PI * v), lerp(src[1] + (h - 0.5) * 20, pt[1], v)]; a = clamp(v * 9); }
    else if (u < 0.55) p = COLD.at(lerp(enter, COLD.len, part(u, 0.24, 0.55))); else p = room(part(u, 0.55, 1), leave, h);
    const roof = g.env.view[1] + 70 * px; dot(add(p, jig), r * a * clamp((p[1] - roof) / (40 * px)), wide); // clear of the header
  }
  if (wide > 0) g.circle(C, 7, { fill: g.radial(C, 8, [[0, shade(look.brass, 0.5)], [1, shade(look.brass, -0.3)]], add(C, [-2.5, -2.5])), stroke: look.edge, width: 1.2 });
  if (wide < 1) flyers(t).forEach((q) => { const u = q.u, k = phase(u, 0.05, 0.4), p = [lerp(q.p[0] - 1.6, q.p[0], k), lerp(SEE[1] + 14, q.p[1], k)]; dot(u < 0.4 ? p : q.p, 0.42, 1 - wide); });
  function room(v, leave, h) { const far = part(v, 0.55, 1), q = HOT.at(lerp(0, leave, part(v, 0, 0.55))); return [q[0] + (far > 0 ? 8 + 34 * far : 0) * (0.5 + h) * clamp(far * 8), q[1] - 190 * far ** 1.6 + Math.sin(far * 9 + h * 6) * 7 * far]; }
}
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
