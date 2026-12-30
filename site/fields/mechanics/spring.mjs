// Springs on one long beam: a row of five with zero to four discs, a coil of soft copper pulled out straight, and one spring to pull by hand.
// One fact carries the page. Pull the ends of a coil apart without turning them and its wire twists: the twist is the stretch divided by the coil's radius.
import { space, add3 } from "../../engine/solid.mjs";
import { TAU, add, clamp, cubic, lerp, part, phase, rad, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { beam, hand } from "./parts.mjs";
import { SPOT, copperWire, keep, lay, near, points, wire } from "./_spring.mjs";
import look from "./look.mjs";

const R = 30, WIRE = 6, TURNS = 10, REST = 145, TOP = -52, LOOP = 12;   // the coil, the wire (both radii), turns, length with nothing on it, height where the coil starts, its end loops
const EACH = 36, GAP = 106, DISC = 17, ROD = 104, SIX = 5 * GAP + 8;     // stretch for one disc, space between springs, thickness of a disc, length of the hanger, the sixth place on the beam
const LIMIT = 150, ONE = 24;                                            // past this stretch the steel gives way for good. The red is this wide for the pull of one disc
const VIEW = { yaw: -12, pitch: 14 }, flat = space({ look }, VIEW), [CX, CY] = flat.p([SIX, 0, SPOT]);
/** The view. It can tip, but the place where we look into the wire stays put on the page. */
const eye = (g, pitch, dx) => { const o = { yaw: VIEW.yaw, pitch }, b = space({ look }, o).p([SIX, 0, SPOT]); return space(g, { ...o, at: [CX - b[0] + dx, CY - b[1]] }); };
/** Between two screens the row waits, or hurries, so that it is not behind the words. */
const share = (pos, from) => (pos > from && pos < from + 1 ? smooth(part(pos - from, 0.16, 0.84)) : 0), nudge = (pos) => { const a = share(pos, 1), b = share(pos, 6), c = share(pos, 3); return a * (1 - a) * (610 - 962 * a) + b * b * (1 - b) * (1293 * b - 342) - 34 * Math.exp(-(((b - 0.29) / 0.065) ** 2)) * (b > 0) - 140 * c * (1 - c) ** 2; };

/** The pull at a stretch of x, counted in stretch. In step at first. Past the limit the wire slips from its skin inward and the pull levels off at 4/3, as in any round bar that is twisted too far. */
const pull = (x) => (x <= LIMIT ? x : (LIMIT * 4 * (1 - (LIMIT / x) ** 3 / 4)) / 3);
const discs = (x) => { const n = (pull(x) / EACH).toFixed(1); return `${n} ${n === "1.0" ? "disc" : "discs"}`; }; // the pull, counted in discs
const FIRST = 0.13; // seconds from letting go to the first time it is shut
/** How far the hand's spring is stretched: held where you put it, or let go. It settles where nothing pulls, and it shuts tight before it can bounce far the other way. */
const stretch = (s, env) => { const t = env?.since?.go ?? Infinity; if (t === Infinity) return s.x; const set = s.x - pull(s.x), x = set + (s.x - set) * Math.exp(-t / 0.42) * Math.cos((TAU * t) / (4 * FIRST)); return x < 0 ? -17 * Math.tanh(-x / 17) : x; };
const gripAt = (x) => [SIX, 0, TOP - REST - x - 112];

export default {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "Why does twice the weight stretch a spring twice as far?",
  opening: { pitch: VIEW.pitch, line: 0, marks: 0, copper: 0, pinch: 0, pull: 0, cut: 0, own: 0, x: 0 },
  frame: [40, -52, 440, 470], tall: [160, -76, 318, 545],
  title: { frame: [-46, -66, 510, 577], tall: [60, -56, 412, 560], room: [0.36, 0.1, 0.95, 0.985] },
  beats: [
    { say: "These springs are all alike. Every iron disc you add lets a spring down by the same amount again, so their lower ends fall along a straight line.", at: "l", set: { line: 1 }, frame: [-50, -62, 545, 560], tall: [160, -76, 318, 545] },
    { say: "Get close. The loops have opened up, but the wire itself is no longer than it was. It has given in a way that doesn't show.", at: "r", frame: [305, 128, 188, 170], tall: [342, 100, 140, 231] },
    { say: "To see it, paint a stripe down the outside of a coil of soft copper wire, and take hold of its end.", at: "r", set: { copper: 1, pinch: 1 }, frame: [389, -30, 270, 245], tall: [429, -30, 160, 264] },
    { say: "Pull the coil out straight. The stripe now winds around the wire, once for every loop.", at: "r", set: { copper: 1, pinch: 1, pull: 1 }, frame: [CX - 72 - 287, -14, 574, 546], tall: [CX - 48 - 165, -14, 330, 545] },
    { say: "Stretching a spring twists its wire.", size: "l", at: "r", set: { copper: 1, pinch: 1, pull: 1 }, frame: [CX - 46, CY - 104, 120, 140], tall: [CX - 54, CY - 158, 124, 200] },
    { say: "Slice the twisted wire into coins. Each has turned a little past the one above, and the atoms between them tug back. Twice the turn makes twice the tug.", at: "r", set: { copper: 1, pinch: 1, pull: 1, cut: 1, pitch: 28 }, frame: [CX - 22.5, CY - 20.4, 45, 40.83], tall: [CX - 13.75, CY - 22.7, 27.5, 45.37] },
    { say: "A second disc needs one more tug of the same size. The wire gives it by twisting that much more, and the spring comes down one more equal step.", at: "l", set: { marks: 1 }, frame: [-56, 118, 350, 312], tall: [-46, -34, 306, 500] },
  ],
  play: { say: "Pull the handle down and let go. Somewhere past its neighbor, atoms slip into new places and the spring stays long. Find that pull.", at: "l", buttons: "left", set: { marks: 0, own: 1, x: 118 }, frame: [-36, -70, 785, 712], tall: [295, -48, 470, 690], room: [0.35, 0.1, 1, 0.985] },
  handles: [{ key: "x", min: 0, max: 230, label: "Stretch of the spring", from: 8, value: (s) => `Stretched ${Math.round(s.x * 0.15)} centimeters by the pull of ${discs(s.x)}.${s.x > LIMIT ? " It will stay longer than before." : ""}`, at: (s, env) => flat.p(gripAt(stretch(s, env))), drag: (p) => (p[1] - flat.p(gripAt(0))[1]) / (flat.p(gripAt(1))[1] - flat.p(gripAt(0))[1]) }],
  buttons: [{ name: "go", label: "Let go", from: 8, lasts: 3, says: (s) => (s.x > LIMIT ? "The spring jumps up, but it stays longer than it was" : "The spring jumps back to its old length") }],
  thumb: 0, strip: [1, 4, 6, 7],
  draw(g, s, env) {
    const { look, view } = env, w = eye(g, s.pitch, nudge(env.pos)), free = env.since?.go ?? Infinity, away = (view[2] + 190 - CX) / 0.978, slide = (t) => SIX + Math.max(0, away) * (1 - t);
    beam(w, look, { at: [0, 0, 22], left: 160, right: 2400, layer: 15 });
    range(5, (k) => { hanging(w, look, env, k * GAP, k * EACH, k + 1); hanger(w, look, k * GAP, k * EACH, k, k + 1); });
    if (s.line > 0.01) w.line([[-46, -34, TOP - REST - 8 + 0.4 * EACH], [lerp(-46, 4 * GAP + 46, s.line), -34, TOP - REST - 8 + lerp(0.4, -4.4, s.line) * EACH]], { stroke: look.ink, width: 1.8, layer: 20 });
    if (s.marks > 0.01) { const z = TOP - REST - 8, down = (k) => z - k * EACH; // the steps, and next to each spring how many it has taken
      range(3, (k) => w.line([[-46, 0, down(k)], [lerp(-46, 2 * GAP + 66, s.marks), 0, down(k)]], { stroke: look.ink, width: 1.3, dash: [6, 5], layer: 0.5 }));
      for (const k of [1, 2]) { const X = k * GAP + 49, far = k * phase(s.marks, 0.5, 1); w.line([[[X, 0, z], [X, 0, down(far)]], ...range(Math.floor(far + 0.001) + 1, (i) => [[X - 7, 0, down(i)], [X + 7, 0, down(i)]])], { stroke: look.ink, width: 2.6, layer: 20 }); } }
    const tip = s.copper > 0.001 && copperWire(w, look, slide(phase(s.copper, 0.1, 0.9)), { pull: s.pull, sliced: phase(s.cut, 0.5, 1), env });
    const own = s.own > 0.001 && slide(phase(s.own, 0, 0.6)), x = stretch(s, env) * phase(s.own, 0.7, 1);
    if (own) { hanging(w, look, env, own, x, 9); handle(w, look, own, x); }
    w.done();
    if (tip) hand(g, look, { at: add(w.p(tip), [640, 120], 1 - phase(s.pinch, 0.45, 1)), pose: "pinch", rot: 0.06, sleeve: 620 });
    if (own) { if (x > 1 && (free === Infinity || free < FIRST)) wedge(g, look, w, x); hand(g, look, { at: add(w.p([own, 0, gripAt(x)[2]]), [620, 170], Math.max(1 - phase(s.own, 0.35, 0.75), free === Infinity ? 0 : phase(free, 0, 0.35))), pose: "grip", sleeve: 700 }); }
  },
  notes: {
    answer: "Because the wire twists. Pull on a spring and every bit of its wire turns a little past the next. The atoms tug back, and the tug grows in step with the twist. Twice the weight needs twice the twist to hold it, and that makes twice the stretch. This is called Hooke's law, and it holds until the spring is pulled too far.",
    meet: [
      ["Garden hoses", "Pull a coiled hose out straight without turning the ends, and it comes out twisted, once for every loop."],
      ["Hook scales", "A fish or a suitcase hangs on a spring. The stretch grows in even steps, so the marks can be evenly spaced."],
      ["Torsion bars", "Some cars and trucks ride on straight steel bars. One end is held still and the wheel twists the other."],
      ["[Click pens](/objects/click-pen)", "Here the spring is squeezed, and its wire twists the other way. Let go and it pushes the tip back in."],
    ],
    number: ["2×", "Cut a spring in half and each half is twice as stiff. There is half as much wire to twist, so the same pull stretches it half as far."],
    wrong: ["Stretching a spring bends its wire open.", "It bends very little. In a common coil spring nearly all of the give comes from the wire twisting along its whole length."],
    about: { name: "Coil spring", wiki: "https://en.wikipedia.org/wiki/Coil_spring" }, see: ["watches/mainspring", "watches/balance-wheel", "mechanics/flywheel"],
  },
};

const BACK = (Math.PI / 2 - rad(VIEW.yaw) - 0.4) / TAU; // from the start of the coil to where the wire passes behind, as a share of a turn. The turns are joined there
/** One spring hanging from an eye in the beam: hook, coil, hook. Every turn looks the same from here, so one is worked out and laid down again and again. */
function hanging(w, look, env, x, long, layer) {
  if (w.p([x + 46, 0, 0])[0] < env.view[0] || w.p([x - 46, 0, 0])[0] > env.view[2]) return;
  const fine = near(WIRE, env), H = REST + long, step = H / TURNS, o = { layer, view: env.view };
  const [turn, hi, lo] = keep([H.toFixed(2), w.eye[2].toFixed(4), fine].join(), () => {
    const rho = R * Math.sqrt(1 - (H / (TAU * R * TURNS)) ** 2), n = points(fine), a0 = 0.4, d = [-Math.sin(a0), Math.cos(a0), 0], at = (t) => [rho * Math.cos(a0 + TAU * t), rho * Math.sin(a0 + TAU * t), -step * t];
    const steel = (pts, more) => wire(w, look, pts, { r: WIRE, color: look.steel, fine, dim: (i) => { const p = pts[Math.round(i)]; return 0.22 * clamp(-(w.eye[0] * p[0] + w.eye[1] * p[1]) / R); }, ...more });
    const end = (k) => { const A = [0, 0, 15 * k]; return cubic(at(0), add3(at(0), d, -k * 22), [0, 0, 3 * k], A, 14); }, up = [...loop(15, 1).reverse(), ...end(1).slice(0, -1).reverse()], down = [...end(-1).slice(1), ...loop(-15, -1).slice(1)], m = Math.round(BACK * n), k = Math.ceil((1 - BACK) * n);
    return [steel(range(n + 5, (i) => at(BACK + (i - 2) / n)), { lo: 2, hi: n + 2, ends: false }), steel([...up, ...range(m + 1, (i) => at((BACK * (i + 1)) / m))], { hi: up.length + m - 1 }), steel([...range(k + 2, (i) => at((BACK - 1) * (1 - (i - 1) / k))), ...down], { lo: 1 })];
  });
  lay(w, look, hi, [x, 0, TOP], o); lay(w, look, lo, [x, 0, TOP - H], o); range(TURNS - 1, (i) => lay(w, look, turn, [x, 0, TOP - i * step], o));
  eyelet(w, look, env, x, TOP + 15 + 2 * LOOP, layer - 0.1); eyelet(w, look, env, x, TOP - H - 15 - 2 * LOOP, layer + 0.1);
}
const loop = (z, up) => range(25, (i) => { const a = -Math.PI / 2 + (i / 24) * TAU * 0.93; return [LOOP * Math.cos(a), 0, z + up * LOOP * (1 + Math.sin(a))]; });
/** The iron ring a hook hangs in. */
const eyelet = (w, look, env, x, z, layer) => { const fine = near(3, env); lay(w, look, keep(["eye", w.eye[2].toFixed(4), fine].join(), () => wire(w, look, range(33, (i) => { const a = (i / 32) * TAU; return [2 * Math.cos(a), 9 * Math.cos(a), 9 * Math.sin(a)]; }), { r: 3, color: look.iron, fine, ends: false })), [x, 0, z], { layer, view: env.view, pen: 1.1 }); };
/** The rod that hangs from a spring, with n discs on its foot. */
function hanger(w, look, x, long, n, layer) {
  const z1 = TOP - REST - long - 48, z0 = z1 - ROD, steel = (a, b, l) => w.cylinder({ at: [x, 0, a], r: 4, h: b - a, n: 20, color: look.steel, layer: l }), up = z0 + 8 + n * DISC;
  steel(z0, z1, layer + 0.2); w.cylinder({ at: [x, 0, z0], r: 24, h: 8, n: 40, color: look.steel, layer: layer + 0.21 });
  range(n, (i) => w.cylinder({ at: [x, 0, z0 + 8 + i * DISC], r: 41, h: DISC, n: 56, color: look.iron, rim: 0.07, layer: layer + 0.3 + i * 0.01 }));
  if (n) w.decal([x, 0, up + 0.1], [1, 0, 0], [0, 1, 0], () => w.g.poly([[-6, -6], [6, -6], [6, -41], [-6, -41]].map(([a, b]) => [a * 0.9, b]), { fill: shade(look.iron, -0.55) }), { layer: layer + 0.4 });
  steel(up, z1, layer + 0.5);
}
// ---- The spring you pull
function handle(w, look, at, x) {
  const z = TOP - REST - x - 48;
  w.cylinder({ at: [at, 0, z - 14], r: 4, h: 14, n: 20, color: look.steel, layer: 10 }).lathe({ at: [at, 0, z - 126], profile: [[0.1, 0], [10, 1], [14, 8], [14, 98], [11, 110], [7, 114]], n: 40, color: look.wood, gloss: 0.3, layer: 9.9 });
}
/** The pull so far. At every depth the red is as wide as the pull was there, so its area is the work the hand has done. */
function wedge(g, look, w, x) {
  const z = TOP - REST - 8, W = (d) => (pull(d) / EACH) * ONE, edge = range(25, (i) => (i / 24) * x), at = (d, k) => add(w.p([SIX + 54, 0, z - d]), [W(d) * k, 0]), low = at(x, 0);
  g.line([w.p([SIX + R + 8, 0, z]), at(0, 0)], { stroke: look.ink, width: 1.3, dash: [5, 5] }).line([w.p([SIX + R + 8, 0, z - x]), low], { stroke: look.ink, width: 1.3, dash: [5, 5] });
  g.poly([...edge.map((d) => at(d, 0)), ...edge.map((d) => at(d, 1)).reverse()], { fill: look.push });
  g.line(range(Math.floor(x / EACH - 0.001), (i) => [at((i + 1) * EACH, 0), at((i + 1) * EACH, 1)]), { stroke: look.cream, width: 1.3 }).poly([...edge.map((d) => at(d, 0)), ...edge.map((d) => at(d, 1)).reverse()], { stroke: look.edge, width: 1.4 }); // one line for each disc it could hold
  g.label(discs(x), add(at(0, 0), [16, -1]), { size: 17, anchor: "start", alpha: clamp((x - 6) / 14) });
}
