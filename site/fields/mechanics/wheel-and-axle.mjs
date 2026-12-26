// A pegged wheel winds a rope onto its axle and lifts a bronze bell. Seen from the front, a lever is hiding in it.
// The hand circles at r, the rope winds at ROPE, and every red band is computed from those two numbers.
import { space } from "../../engine/solid.mjs";
import { P, TAU, angle, clamp, lerp, phase, polar, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { PUSH, floor, hand, hose, push, pushOn, ropeLine, shaft, spot, wound } from "./parts.mjs";

const ROPE = 50, R = 4 * ROPE, LOAD = (PUSH * R) / ROPE, CLIMB = TAU * ROPE; // the rope's distance from the middle, the hand's, the pull on the bell, and how far one turn lifts it
const Y = 330, TOP = -176, BELL = 262, GROUND = TOP - 34 - CLIMB - BELL;     // where the bell hangs along the axle, its ring after one turn, its height, the floor
const WALK = { yaw: -48, pitch: 13 }, FRONT = { yaw: 0, pitch: 0 }, L = 6;   // L: the wheel's layer
const OPEN = { ...WALK, turn: 0, from: -0.25, peg: 0, hand: 1, wheel: 1, fan: 1, lever: 0, base: 0, near: 0, cut: 0, r: R };
const STAND = { room: [0.34, 0.112, 1, 0.98], tallRoom: [0, 0.085, 1, 0.84] }; // where the whole machine stands on the page
const view = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });

export default {
  ask: "How can a wheel lift a bell that is too heavy to pull up by hand?",
  // turn: turns of the wheel, from: where the hand started, peg: which peg it holds, base: the turn where the red begins (no red while it equals turn), near: red on the rope instead of under the bell
  opening: OPEN,
  frame: [-300, -268, 760, 1090], tall: [-215, -255, 610, 1075],
  title: { set: { turn: 0.66, base: 0.66, from: -0.8, hand: 0 }, room: [0.34, 0, 1, 1], frame: [-268, -340, 700, 915], tall: [-225, -335, 510, 885] },
  beats: [
    { say: "A bronze bell stands on the floor. Its rope runs up and around a wooden axle, and there is a wheel on the end of the axle.", at: "l", ...STAND, set: { hand: 0 } },
    { say: "Pull the wheel around. The axle turns with it, the rope winds on, and the bell leaves the floor.", at: "l", ...STAND, set: { turn: 0.34, base: 0.34 } },
    { say: "Fold the spokes together and a lever appears. The pegs are four steps from the middle, and the rope hangs one step from it.", at: "l", set: { ...FRONT, turn: 0.165, base: 0.165, hand: 0, wheel: 0, fan: 0, lever: 1 }, frame: [-105, -180, 390, 330], tall: [-95, -290, 370, 545] },
    { say: "Red is the pull: its width is how hard, its length is how far. Pull lightly on the long end, and the rope is pulled four times as hard, a quarter as far.", at: "r", set: { ...FRONT, turn: 0.335, base: 0.165, wheel: 0, fan: 0, lever: 1, near: 1 }, frame: [-190, -200, 480, 420], tall: [-140, -190, 420, 620] },
    { say: "A wheel is a lever that never runs out of swing.", size: "l", at: "l", set: { ...FRONT, turn: 0.435, base: 0.435, peg: -1 }, frame: [-300, -290, 640, 600], tall: [-270, -330, 540, 860] },
    { say: "As one peg moves away, the next comes to hand, all the way around the wheel. The bell rises only the distance around the axle, a quarter as far.", at: "l", set: { ...FRONT, turn: 1, hand: 0 }, ...STAND, frame: [-330, -262, 640, 1106], tall: [-275, -268, 550, 1100] },
    { say: "Cut the long thin pull into four and stand the pieces side by side. They match the short wide one exactly: the wheel turns a long, light pull into a short, strong one.", at: "r", set: { ...FRONT, turn: 1, hand: 0, cut: 1 }, room: [0, 0, 0.62, 1], frame: [-226, 288, 520, 544], tall: [-196, 150, 484, 720], tallRoom: [0, 0, 1, 0.83] },
  ],
  play: { say: "Lift the bell by a peg. Then find the wheel that needs the thinnest pull, and see how much farther the hand must go.", at: "r", room: [0, 0.06, 0.66, 0.985], tallRoom: [0, 0.075, 1, 0.8], set: { ...OPEN, turn: 0.4, hand: 0 }, frame: [-330, -350, 860, 1185], tall: [-262, -350, 680, 1185] },
  handles: [{ key: "turn", min: 0, max: 1, label: "Turns of the wheel", from: 8, keeps: true, value: (s) => `${Math.round(s.turn * 100)} percent of a turn. The bell is ${Math.round((s.turn * CLIMB) / 10) * 10 ? "off the floor" : "on the floor"}, and the hand's pull is ${Math.round((100 * ROPE) / s.r)} percent of the bell's weight`, at: (s) => view(s).p(spot([0, 17, 0], s.r + 4, (s.from + s.turn) * TAU)),
    drag: (p, s) => { const w = view(s), u = w.p([1, 0, 0]), v = w.p([0, 0, -1]), k = u[0] * v[1] - u[1] * v[0], a = Math.atan2(u[0] * p[1] - u[1] * p[0], p[0] * v[1] - p[1] * v[0]) / TAU - s.from; return a - Math.round(a - s.turn); } }],
  buttons: [{ name: "wide", label: "Wider wheel", from: 8, lasts: 1, set: { r: 290 } }, { name: "narrow", label: "Narrower wheel", from: 8, lasts: 1, set: { r: 125 } }],
  draw(g, state, env) {
    const { look } = env, late = (v) => phase(v, 0.55, 1), s = { ...state, up: 1100 * (1 - phase(state.wheel, 0.5, 1)) ** 2, fan: smooth(phase(state.fan, 0, 0.72)), lever: late(state.lever), hand: late(state.hand) }, // the rim goes up off the page, then the spokes fold
      w = view(s, g), a = (s.from + s.turn) * TAU;
    works(w, look, s);
    wheel(w, look, s, a);
    if (s.turn - s.base > 0.004) reds(w, look, s, a);
    w.done();
    if (s.hand > 0) { const at = w.p(spot([0, 17, 0], s.r + 2, a + (s.peg * TAU) / 8)), rot = angle(w.p([0, 17, 0]), at) + 1.5 * Math.PI, off = 1000 * (1 - s.hand) ** 1.5; hand(g, look, { at: P(at, [at[0] - 0.97 * Math.cos(rot) - 0.24 * Math.sin(rot), at[1] - 0.97 * Math.sin(rot) + 0.24 * Math.cos(rot)], off), pose: "grip", flip: true, rot, sleeve: 1700 }); } // the arm comes in from off the page
  },
  notes: {
    answer: "A wheel on an axle is a lever that goes all the way around. The hand pulls at the rim, far from the middle, and the rope pulls at the axle, close to it. A light pull over a long way becomes a strong pull over a short way.",
    meet: [
      ["Doorknobs", "Take the knob off a door and you find a thin square rod. Try to turn that with your fingers and you learn what the knob is for."],
      ["Screwdrivers", "The thick handle is the wheel and the thin blade is the axle. A fatter handle turns a tighter screw."],
      ["Old steering wheels", "Before power steering, the driver's arms did all the work of turning the front wheels, so trucks and buses had very wide steering wheels."],
      ["The back wheel of a bicycle", "Here it runs the other way. The chain pulls hard near the middle, and the rim moves lightly but much farther, which is what makes you fast."],
    ],
    number: ["4 to 1", "The hand is four times as far from the middle as the rope, so a pull of 10 kilograms holds up a bell of 40. For each meter the bell rises, the hand travels four."],
    wrong: ["A bigger wheel lifts the bell faster.", "One turn winds the same length of rope onto the axle, whatever the size of the wheel. A bigger wheel makes the pull lighter and gives the hand farther to go."],
    about: { name: "Wheel and axle", wiki: "https://en.wikipedia.org/wiki/Wheel_and_axle" }, see: ["mechanics/leverage", "mechanics/capstan", "mechanics/gear-ratio", "objects/door-latch"],
  },
};

/** The push so far, at the hand and at the bell. `cut` unrolls the ring into four straight pieces beside the bell's own band. */
function reds(w, look, s, a) {
  const { g } = w, run = (s.turn - s.base) * TAU, rise = (s.turn - s.base) * CLIMB, width = (LOAD * ROPE) / s.r, near = s.near > 0.02, foot = near ? -96 - 0.17 * CLIMB : GROUND + s.base * CLIMB + Math.min(LOAD * 0.34, rise / 2);
  pushOn(w, look, [-ROPE, near ? Y - 60 : Y, foot], { from: [0, 0], to: [0, -rise], width: LOAD, layer: near ? 0.4 : -2 });
  if (s.cut < 0.005) return pushOn(w, look, [0, 17, 0], { at: [0, 0], r: s.r, a0: a - run, a1: a, width, layer: L + 0.16 });
  w.decal([0, 0, 0], [1, 0, 0], [0, 0, -1], () => range(4, (i) => {
    const k = smooth(phase(s.cut, [0.1, 0, 0.08, 0.2][i], [0.9, 0.78, 0.86, 1][i])), len = (s.r * run) / 4, mid = a - run + ((i + 0.5) * run) / 4, bend = (1 - k) / s.r;
    const c = P(polar(s.r, mid), [112 + width * (3 - i), -GROUND - len / 2 - width * 0.34 * k], k), back = ((mid + Math.PI / 2 + Math.PI / 2 + TAU + Math.PI) % TAU) - Math.PI, th = -Math.PI / 2 + back * (1 - k), tip = width * 0.34;
    const put = (l, v) => { const q = th + bend * l, m = bend < 1e-6 ? [l * Math.cos(th), l * Math.sin(th)] : [(Math.sin(q) - Math.sin(th)) / bend, (Math.cos(th) - Math.cos(q)) / bend]; return [c[0] + m[0] + v * Math.sin(q), c[1] + m[1] - v * Math.cos(q)]; }, n = 34, h = len / 2;
    g.poly([...range(n + 1, (j) => put(-h - tip + (len * j) / n, -width / 2)), put(h, 0), ...range(n + 1, (j) => put(h - tip - (len * j) / n, width / 2)), put(-h, 0)], { fill: look.push, stroke: look.edge, width: 1.3 });
  }), { layer: L + 0.16 });
}
/** Everything behind the wheel: the axle in its two straps, the rope, the bell and the floor. */
function works(w, look, s) {
  const { g } = w, up = s.turn * CLIMB, foot = GROUND + up, y = Y - s.turn * 17.2, a = s.turn * TAU, r = ROPE - 8, x = -ROPE, long = 760;
  floor(w, look, { x: [-215, 300], y: [Y - 170, Y + 170], z: GROUND, layer: -3 });
  w.line([[-215, Y - 170, GROUND - 26], [300, Y - 170, GROUND - 26]], { stroke: look.edge, width: 1.1, layer: -2.95 });
  w.paint([x, y, GROUND], () => { const c = w.p([x, y, GROUND]); g.shadow([c[0] + 8, c[1]], 150, 150 * Math.max(0.02, Math.sin((s.pitch * Math.PI) / 180)), 0.5 * (1 - 0.6 * s.turn) * clamp(s.pitch / 6)); }, { layer: -2.9 });
  bell(w, look, [x, y, foot], -1);
  hanger(w, look, 690, -3.5);
  shaft(w, look, { at: [0, 36, 0], r, length: long, color: look.wood, layer: 1 });
  // the grain runs along the axle, so you can see it turn
  w.paint([0, 400, 0], () => { const lines = range(13, (i) => ({ q: a + i * 0.483 + 0.3 * Math.sin(i * 5), i })).filter(({ q }) => w.faces([Math.cos(q), 0, -Math.sin(q)])).map(({ q, i }) => { const y0 = 42 + ((i * 97) % 260), y1 = Math.min(36 + long, y0 + 220 + ((i * 61) % 230)); return [w.p(spot([0, y0, 0], r, q)), w.p(spot([0, y1, 0], r, q))]; }); g.line(lines, { stroke: shade(look.wood, -0.45), width: 1, alpha: 0.6 }); }, { layer: 1.05 });
  w.decal([0, 36, 0], [Math.cos(a), 0, -Math.sin(a)], [-Math.sin(a), 0, -Math.cos(a)], () => { range(4, (i) => g.circle([3, 2], r * (0.24 + i * 0.2), { stroke: shade(look.wood, -0.4), width: 0.9, alpha: 0.7 })); g.line([[[3, 2], [r * 0.7, r * 0.42]]], { stroke: shade(look.wood, -0.5), width: 1, alpha: 0.7 }); }, { layer: 1.06 });
  wound(w, look, { at: [0, y, 0], r, turns: 2.6 + s.turn, a0: Math.PI, layer: 1, tails: [ropeLine([x, y, foot + BELL + 34], [x, y, -4]), []] });
  hanger(w, look, 78, 2);
}
/** An iron strap from off the page down around the axle. */
function hanger(w, look, y, layer) {
  const r = ROPE - 7, R1 = r + 17, arc = range(97, (i) => polar(R1, -1.1 + ((Math.PI + 2.2) * i) / 96));
  w.extrude({ at: [0, y, 0], axis: "y", h: 30, shape: [...arc, [-30, -760], [30, -760]], holes: [range(48, (i) => polar(r, (i / 48) * TAU))], color: look.iron, smooth: true, layer });
  w.decal([0, y, 0], [1, 0, 0], [0, 0, -1], () => { const { g } = w, lit = { stroke: shade(look.iron, 0.45), width: 1.3, alpha: 0.8 }, dark = { stroke: shade(look.iron, -0.4), width: 1.3, alpha: 0.7 }; g.line([[-26, -760], [-26, -56], ...arc.slice(56, 92).reverse().map(([u, v]) => [u * 0.95, v * 0.95])], lit).line([[26, -760], [26, -56], ...arc.slice(4, 48).map(([u, v]) => [u * 0.95, v * 0.95])], dark); for (const v of [-98, -128]) g.circle([0, v], 6, { fill: look.steel, stroke: look.edge, width: 0.9 }).circle([-1.4, v - 1.4], 2.4, { fill: shade(look.steel, 0.5) }); }, { layer: layer + 0.02 });
}
/** The bell. The middle of its mouth, then its layer. */
function bell(w, look, [x, y, z], layer) {
  const c = look.bronze;
  w.lathe({ at: [x, y, z], profile: [[122, 0], [126, 7], [122, 18], [115, 36], [106, 58], [98, 84], [92, 108], [88, 132], [85, 154], [83, 174], [80, 196], [75, 210], [66, 220], [52, 227], [24, 231], [0.1, 232]], n: 72, color: c, gloss: 0.6, creases: [2, 4, 9, 10], layer });
  hose(w, look, range(25, (i) => { const a = lerp(-0.3, Math.PI + 0.3, i / 24); return [x + 20 * Math.cos(a), y, z + 240 + 20 * Math.sin(a)]; }), { r: 7, color: shade(c, -0.05), layer: layer - 0.1 });
  hose(w, look, range(19, (i) => { const a = (i / 18) * TAU; return [x, y + 13 * Math.cos(a), z + 272 + 17 * Math.sin(a)]; }), { r: 5, color: look.steel, layer: layer + 0.1 });
}
/** The wheel with its eight pegs. `fan` folds the spokes onto the one the hand holds, `wheel` fades the rim, `lever` paints the bar in steps as long as the rope's distance. */
function wheel(w, look, s, a) {
  const { g } = w, ro = s.r - 46, ri = ro - Math.min(30, ro * 0.24), hub = 32;
  for (let i = 7; i >= 0; i--) {
    if (i && s.fan < 0.004) continue;
    const q = a + ((i * TAU) / 8) * s.fan, turn = [["y", (q * 180) / Math.PI]], u = Math.cos(q), v = -Math.sin(q), at = (d) => [d * u, 17, d * v];
    w.extrude({ at: [0, 6, 0], axis: "y", turn, shape: [[0, -13], [ri + 6, -10], [ro - 2, -10], [ro - 2, 10], [ri + 6, 10], [0, 13]], h: 22, color: look.iron, layer: L + (i ? 0 : 0.02) });
    w.lathe({ at: at(ro - 3), axis: "x", turn, profile: [[9, 0], [10, 8], [15, 18], [17, 42], [14, 68], [16, 88], [12, 98], [0.1, 101]], n: 24, color: look.wood, creases: [1], gloss: 0.3, layer: L + (i ? 0.2 : 0.22) });
  }
  if (s.up < 1090) {
    w.cylinder({ at: [0, 0, s.up], axis: "y", r: ro, inner: ri, h: 34, n: 110, color: look.iron, layer: L + 0.1 });
    w.decal([0, 0, s.up], [1, 0, 0], [0, 0, -1], () => { g.circle([0, 0], ro - 5, { stroke: shade(look.iron, 0.42), width: 1 }).circle([0, 0], ri + 5, { stroke: shade(look.iron, -0.4), width: 1 }); range(8, (i) => g.circle(polar((ro + ri) / 2, a + (i * TAU) / 8), 5, { fill: look.steel, stroke: look.edge, width: 0.9 })); }, { layer: L + 0.15 });
    w.cylinder({ at: [0, -6, s.up], axis: "y", r: hub, h: 44, n: 48, color: look.iron, layer: L + 0.24 });
  }
  if (s.lever > 0) { // the bar gets its paint from the middle outward: one step on the rope's side, four on the hand's
    const h = 36, x0 = -ROPE * s.lever, x1 = 4 * ROPE * s.lever, dirs = [[Math.cos(a), 0, -Math.sin(a)], [-Math.sin(a), 0, -Math.cos(a)]];
    w.paint([0, 0, 0], () => { const q = [[x0, -h / 2], [x1, -h / 2], [x1, h / 2], [x0, h / 2]].map(([u, v]) => { const [m, n] = w.p([0, 1, 2].map((k) => u * dirs[0][k] + v * dirs[1][k])); return [m + 5, n + 8]; }); g.poly(q, { fill: look.edge, alpha: 0.3 }); }, { layer: L - 0.1 });
    w.decal([0, -6, 0], ...dirs, () => g.with({ clip: [[x0, -h], [x1, -h], [x1, h], [x0, h]] }, () => {
      for (const k of [-1, 0, 1, 2, 3]) {
        const c = k % 2 ? look.cream : look.wood, x = k * ROPE, grain = (i) => range(9, (j) => [x + (ROPE * j) / 8, -h / 2 + 5 + i * 6.4 + 1.5 * Math.sin((x + (ROPE * j) / 8) * 0.045 + i * 1.7)]);
        g.rect(x, -h / 2, ROPE, h, { fill: c }).line(range(5, grain), { stroke: shade(c, k % 2 ? -0.22 : -0.38), width: 0.9, alpha: 0.7 }).rect(x, -h / 2, ROPE, 3.2, { fill: shade(c, 0.35), alpha: 0.75 }).rect(x, h / 2 - 5, ROPE, 5, { fill: shade(c, -0.42), alpha: 0.6 }).rect(x, -h / 2, ROPE, h, { stroke: look.edge, width: 1.2 });
        g.type(k < 0 ? "1" : String(k + 1), [(k + 0.5) * ROPE + (k < 0 ? -5 : k ? 0 : 8), 0.8], 25, { fill: k % 2 ? look.edge : look.cream, weight: 600 });
      }
    }), { layer: L + 0.3 });
  }
  w.cylinder({ at: [0, -14, 0], axis: "y", r: 13, h: 8, n: 36, color: look.steel, layer: L + 0.35 });
  w.decal([0, -14.2, 0], [1, 0, 0], [0, 0, -1], () => g.circle([0, 0], 12.4, { fill: g.linear([-9, -10], [9, 10], [[0, shade(look.steel, 0.6)], [0.5, look.steel], [1, shade(look.steel, -0.4)]]) }), { layer: L + 0.36 });
}
