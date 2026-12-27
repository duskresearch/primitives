// One iron weight holds up four. The beam hangs like a mobile, and its painted stretches are the steps you count.
// The tilt is a real balance: the weights hang a little below the turning point, so the beam settles where the pulls on its two sides are equal.
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, phase, polar, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { PUSH, beam, hose, onBeam, push, pushOn, weight } from "./parts.mjs";

const VIEW = { yaw: 0, pitch: 15 }; // straight on, so that level looks level
const STEP = 108, HOOK = 42, STOP = 0.3, H = 40, D = 44, ENDS = [5.5 * STEP, 1.42 * STEP]; // a step along the beam, how far the hooks lie below the pin, the tilt where the beam meets its stops
const HANG = 99, NEXT = 113, ROD = 112; // from a hook down to the foot of a 10 kg weight, and from one weight to the next below it, and the rod that carries the single one
/** How the beam settles, in radians, clockwise. load weights hang one step out on the right, a single one hangs `out` steps out on the left. */
const tiltOf = (s) => clamp(Math.atan((STEP * (s.load - s.out)) / ((s.load + 1) * HOOK)) + s.tip, -STOP, STOP);
const hook = (d, tilt) => onBeam({ at: [0, 0, 0], tilt }, d, -HOOK);
const flat = { look: { ink: "#000", edge: "#000" } }, AT = space(flat, VIEW);

export default {
  ask: "How can one iron weight lift four of the same?",
  opening: { load: 4, out: 4, tip: 0, red: 0, stack: 0, stairs: 0 },
  frame: [-640, -190, 960, 720], tall: [-480, -560, 660, 1050],
  title: { set: {}, room: [0, 0, 1, 1], frame: [-650, -196, 1100, 700], tall: [-520, -372, 700, 890], tallRoom: [0, 0.06, 1, 0.86] },
  beats: [
    { say: "Four weights hang on one side of a beam and one hangs on the other, all of them one step from the middle. The four win.", at: "l", room: [0, 0, 1, 1], set: { out: 1 }, frame: [-690, -300, 1190, 840], tall: [-290, -300, 500, 880], tallRoom: [0, 0.06, 1, 0.84] },
    { say: "Four steps out, the single weight holds up all four.", at: "r", room: [0, 0, 0.65, 1], set: {}, frame: [-625, -200, 885, 730], tall: [-520, -580, 700, 1100], tallRoom: [0, 0.06, 1, 0.85] },
    { say: "Tip the beam. The single weight sinks a long way, and the four rise a little.", at: "r", room: [0, 0, 0.65, 1], set: { tip: -STOP, red: 1 }, tall: [-596, -600, 816, 1080], tallRoom: [0, 0.06, 1, 0.85] },
    { say: "Red shows how far each weight has moved. All four have climbed the same short way.", at: "l", set: { tip: -STOP, red: 1 }, frame: [20, 38, 250, 250], tall: [30, 20, 220, 340] },
    { say: "Four short climbs, end to end, are as long as the one long drop.", size: "l", at: "r", set: { tip: -STOP, red: 1, stack: 1 }, frame: [-640, 90, 330, 310], tall: [-590, -20, 260, 420], tallRoom: [0, 0.05, 1, 0.86] },
    { say: "The far weight drops four times as far because the beam is stiff. Each step out from the middle adds the same drop again: one, two, three, four.", at: "tl", room: [0, 0, 1, 1], set: { tip: -STOP, red: 1, stairs: 1 }, frame: [-575, -255, 860, 540], tall: [-480, -322, 480, 775], tallRoom: [0, 0.2, 1, 1] },
    { say: "Falling four times as far makes up for weighing a quarter as much. Five steps out, one weight holds up five.", at: "r", room: [0, 0.12, 0.66, 1], set: { out: 5, load: 5 }, frame: [-650, -150, 890, 790], tall: [-597, -730, 796, 1360], tallRoom: [0, 0.05, 1, 0.84] },
  ],
  play: { say: "Slide the single weight until the beam lies level. Then hang a different number on the short side and find the new place.", at: "r", room: [0, 0.13, 0.66, 0.99], set: { out: 3, load: 4 }, frame: [-650, -205, 890, 820], tall: [-610, -640, 820, 1214], tallRoom: [0, 0.05, 1, 0.8] },
  handles: [{ key: "out", min: 0.75, max: 5.2, label: "Steps from the middle", from: 8, keeps: true, value: (s) => { const n = Math.round(s.out * 10) / 10, m = Math.round(s.load), t = tiltOf(s); return `${n} ${n === 1 ? "step" : "steps"} from the middle against ${m} weights: ${Math.abs(t) < 0.02 ? "the beam is level" : t > 0 ? `the ${m} weights sink` : "the single weight sinks"}`; }, at: (s) => { const q = hook(-s.out * STEP, tiltOf(s)); return AT.p([q[0], 0, q[2] - 48]); }, drag: (p) => { const v = -p[0] / (AT.p([1, 0, 0])[0] * STEP), near = Math.round(v); return Math.abs(v - near) < 0.09 ? near : v; } }],
  choices: true, buttons: [["Two", 2], ["Three", 3], ["Four", 4], ["Five", 5]].map(([label, load]) => ({ name: label.toLowerCase(), label, from: 8, lasts: 1, set: { load } })),
  draw(g, s, env) {
    const { look } = env, w = space(g, VIEW), tilt = tiltOf(s), O = { at: [0, 0, 0], tilt }, one = hook(-s.out * STEP, tilt), four = hook(STEP, tilt), n = Math.ceil(s.load - 1e-6), drop = (i) => 1100 * (1 - clamp(s.load - i)) ** 2; // a new weight comes up from below the page
    wall(g, look, w, O, [[one[0], 0, one[2] - ROD, ROD], ...range(n, (i) => [four[0], 0, four[2] - i * NEXT - drop(i)])]);
    hanger(w, look);
    beam(w, look, { at: O.at, left: ENDS[0], right: ENDS[1], tilt, h: H, depth: D, layer: 3 }); steps(w, look, O);
    for (const d of [-s.out * STEP, STEP]) saddle(w, look, O, d);
    rod(w, look, one); iron(w, look, [one[0], 0, one[2] - ROD - HANG], 6);
    // the lower ones first, because each hangs from the foot of the one above
    for (let i = n - 1; i >= 0; i--) {
      const at = [four[0], 0, four[2] - HANG - i * NEXT - drop(i)];
      w.paint(at, () => { const v = space(g, VIEW); iron(v, look, at, 0); if (i) hose(v, look, range(15, (k) => { const b = lerp(-0.5, Math.PI + 0.5, k / 14); return [at[0] + 3 * Math.cos(b), 9 * Math.cos(b), at[2] + HANG + 4 + 9 * Math.sin(b)]; }), { r: 3.4, color: look.steel, layer: -1 }); v.done(); }, { layer: 5 - i * 0.2 });
    }
    w.done();
    if (s.red > 0) climbs(g, look, s, tilt, one, four);
    if (s.stairs > 0) stairs(g, look, w, s, tilt);
  },
  notes: {
    answer: "It hangs four times as far from the middle. The beam is stiff, so when it tips, the single weight falls four times as far as the four weights rise. One weight falling four steps does the same work as four weights rising one step, so the two sides balance. Trading distance for force this way is called leverage.",
    meet: [
      ["A doctor's scale", "The nurse slides a small weight along a marked bar until it floats level. The small weight never changes, only its distance does."],
      ["Roman markets", "Traders weighed sacks and meat this way two thousand years ago, on a hanging bar with one short arm and one long one."],
      ["Your own arm", "The muscle that bends your elbow is attached a few centimeters from the joint, and your hand is far out at the end. So the muscle pulls several times harder than the weight of whatever you hold."],
      ["Nutcrackers and wheelbarrows", "Both put the load close to the turning point and your hands far away from it."],
    ],
    number: ["4 × 1", "Four weights one step out balance one weight four steps out. Multiply weight by distance on each side: whenever the two answers match, the beam is level."],
    wrong: ["A lever makes you stronger.", "It adds nothing. It swaps a long, light push for a short, hard one, and the work on both sides comes out the same."],
    about: { name: "Lever", wiki: "https://en.wikipedia.org/wiki/Lever" }, see: ["mechanics/wheel-and-axle", "mechanics/pulley", "motion/center-of-mass", "motion/energy"],
  },
};

/** A 10 kg weight, lettered in the middle because we see it straight on. */
function iron(w, look, at, layer) {
  weight(w, look, { at, layer, text: false });
  w.decal([at[0], at[1] - 43, at[2] + 34], [1, 0, 0], [0, 0, -1], () => w.g.type("10", [0, 0], 34, { fill: look.cream, weight: 600 }).type("kg", [0, 20], 16, { fill: look.cream, weight: 500 }), { layer: layer + 0.1 });
}
/** The red bands. One long one beside the falling weight, and one short one beside each rising weight. `stack` carries the short ones over and lays them end to end. */
function climbs(g, look, s, tilt, one, four) {
  const turn = Math.sin(-tilt), drop = s.out * STEP * turn, rise = STEP * turn, left = [one[0] - 43 - 36, -30, one[2] - ROD - HANG + 36], v = space(g, VIEW);
  if (Math.abs(rise) < 0.5) return;
  const band = (x, z, L, a) => pushOn(v, look, [x, -30, z], { from: [0, 0], to: [0, L], width: PUSH, alpha: a });
  // Then the long drop travels to the beam, where it is also the drop of the fourth step.
  const go = phase(s.stairs, 0, 0.55), a = clamp(s.red * 8), foot = [lerp(left[0], -4 * STEP * Math.cos(tilt), go), lerp(-30, -D / 2, go), lerp(left[2] + drop, H / 2, go) + 40 * Math.sin(go * Math.PI)];
  pushOn(v, look, foot, { from: [0, 0], to: [0, lerp(drop, 4 * rise, go)], width: PUSH, alpha: a, layer: 0.5 });
  range(4, (i) => {
    const k = phase(s.stack, i * 0.1, 0.7 + i * 0.1), from = [four[0] + 43 + 30, four[2] - HANG + 36 - i * NEXT - rise], to = [left[0] - PUSH - 7, left[2] + i * rise];
    band(lerp(from[0], to[0], k), lerp(from[1], to[1], k) - 60 * Math.sin(k * Math.PI), -rise, a);
  });
  for (const z of [left[2], left[2] + drop]) v.line([[left[0] - PUSH - 48, -30, z], [left[0] + 36, -30, z]], { stroke: look.edge, width: 1.3, dash: [6, 5], alpha: s.red * phase(s.stack, 0.75, 1), layer: -1 });
  v.done();
}
/** How far the beam itself has sunk, one step out, two steps out and so on: as many short climbs as there are steps. */
function stairs(g, look, w, s, tilt) {
  const v = space(g, VIEW), rise = STEP * Math.sin(-tilt), top = H / 2;
  v.line([[-ENDS[0], -D / 2, top], [-30, -D / 2, top]], { stroke: look.edge, width: 1.3, dash: [6, 5], alpha: s.stairs });
  // Three shorter ones wait behind it. They slide along the beam together, and each stops at its own step.
  const go = phase(s.stairs, 0.5, 1), chips = (x, n, alpha) => { for (let i = 0; i < n; i++) pushOn(v, look, [x, -D / 2, top], { from: [0, i * rise], to: [0, (i + 1) * rise], width: PUSH, alpha, layer: 1 + n * 0.1 + i * 0.01 }); };
  if (rise > 0.5) { if (s.stairs > 0.52) for (const k of [1, 2, 3]) chips(-Math.max(k, 4 - 3 * go) * STEP * Math.cos(tilt), k, 1); if (s.stairs > 0.5) chips(-4 * STEP * Math.cos(tilt), 4, phase(s.stairs, 0.5, 0.52)); }
  v.done();
}
/** The steel rod under the single weight's hook. */
function rod(w, look, [x, , z]) {
  const turn = (z0, up) => range(17, (i) => { const b = (up ? -0.5 : 0.5) * Math.PI + (i / 16) * 1.55 * Math.PI; return [x + 9 * Math.cos(b), 0, z0 + 9 * Math.sin(b)]; });
  hose(w, look, [...turn(z + 1, true).reverse(), [x, 0, z - 14], [x, 0, z - ROD + 16], ...turn(z - ROD - 1 + 5, false)], { r: 3.6, color: look.steel, layer: 3.12 });
}
/** Painted stretches, one step each, so the distance can be counted from across the room. */
function steps(w, look, O) {
  const c = Math.cos(O.tilt), n = Math.sin(O.tilt), { g } = w, e = D / 2 + 0.3, paint = look.cream;
  for (const k of [1, 0, -2, -4]) { const a = k === 1 ? 0 : (k - 1) * STEP, b = k === 1 ? STEP : k * STEP, up = H / 2 + 0.2; w.face([onBeam(O, a, up, -e), onBeam(O, b, up, -e), onBeam(O, b, up, e), onBeam(O, a, up, e)], { color: paint, normal: [n, 0, c], solid: true, layer: 3.03 }); }
  w.decal([0, -e, 0], [c, 0, -n], [-n, 0, -c], () => {
    for (const k of [1, 0, -2, -4]) { const a = k === 1 ? 0 : (k - 1) * STEP; g.rect(a, -H / 2, STEP, H, { fill: shade(paint, -0.05), stroke: look.edge, width: 1.1 }); g.line(range(3, (i) => [[a + 6, -9 + i * 9], [a + STEP * (0.5 + 0.13 * i), -9.6 + i * 9]]), { stroke: shade(paint, -0.3), width: 0.8, alpha: 0.45 }); }
    for (let k = 1; k <= 5; k++) g.type(String(k), [-(k - 0.5) * STEP + (k === 4 ? 15 : 0), 2], 27, { fill: k % 2 ? look.edge : look.cream, weight: 600 });
    g.type("1", [0.5 * STEP, 2], 27, { fill: look.edge, weight: 600 });
  }, { layer: 3.05 });
  // the iron block that lets the bare beam balance by itself
  w.extrude({ at: [0, -D / 2 - 4, 0], axis: "y", turn: [["y", (O.tilt * 180) / Math.PI]], shape: [[ENDS[1] - 6, -H / 2 - 5], [ENDS[1] + 52, -H / 2 - 5], [ENDS[1] + 52, H / 2 + 5], [ENDS[1] - 6, H / 2 + 5]], h: D + 8, color: look.iron, layer: 3.1 });
}
/** An iron strap that grips the beam d from the middle, with a loop underneath. */
function saddle(w, look, O, d) {
  const a = 12, t = 5, H2 = H / 2 + t;
  w.extrude({ at: [0, -D / 2 - t, 0], axis: "y", turn: [["y", (O.tilt * 180) / Math.PI]], shape: [[d - a, -H2], [d + a, -H2], [d + a, H2], [d + 6, H2 + 6], [d - 6, H2 + 6], [d - a, H2]], h: D + 2 * t, color: look.iron, layer: 3.2 });
  const c = onBeam(O, d, -HOOK + 10); hose(w, look, range(27, (i) => { const b = (i / 24) * 2 * Math.PI - 1.57; return [c[0] + 10 * Math.cos(b), 0, c[2] + 10 * Math.sin(b)]; }), { r: 3.6, color: look.steel, layer: 3.15 });
  const top = onBeam(O, d, H2, -D / 2 + 8); w.cylinder({ at: top, r: 5.5, h: 5, n: 6, turn: [["y", (O.tilt * 180) / Math.PI]], color: look.steel, layer: 3.25 });
}
/** What the beam hangs from: two iron cheeks, a steel pin, and two pegs that stop the tilt. */
function hanger(w, look) {
  const peg = 62, up = (H / 2 + 6) / Math.cos(STOP) + peg * Math.tan(STOP), t = 9, cheek = [...range(17, (i) => polar(21, -0.25 + ((Math.PI + 0.5) * i) / 16)), [-peg - 12, -up + 9], [-peg - 12, -up - 10], [-15, -132], [15, -132], [peg + 12, -up - 10], [peg + 12, -up + 9]];
  w.lathe({ at: [0, 0, 118], profile: [[13, 0], [13, 22], [8, 27], [8, 1700]], n: 28, color: look.steel, creases: [1, 2], layer: 2.5 });
  w.extrude({ at: [0, D / 2 + 3, 0], axis: "y", shape: cheek, h: t, color: look.iron, layer: 2.6 });
  for (const e of [-1, 1]) w.cylinder({ at: [e * peg, -D / 2 - 6, up], axis: "y", r: 6, h: D + 12, n: 24, color: look.steel, layer: 2.8 });
  w.extrude({ at: [0, -D / 2 - 3 - t, 0], axis: "y", shape: cheek, h: t, color: look.iron, layer: 3.4 });
  for (const e of [-1, 1]) w.cylinder({ at: [e * peg, -D / 2 - 8 - t, up], axis: "y", r: 7.5, h: 5, n: 24, color: look.steel, layer: 3.45 });
  w.cylinder({ at: [0, -D / 2 - 10 - t, 0], axis: "y", r: 12, h: 7, n: 32, color: look.steel, layer: 3.45 }).cylinder({ at: [0, -D / 2 - 8 - t, 122], axis: "y", r: 6, h: 5, n: 6, color: look.steel, layer: 3.45 });
}
/** The shadow it all throws on the yellow wall behind. One path, so overlaps stay one tone. */
function wall(g, look, w, O, hung) {
  const off = [44, 58], q = (p) => { const [x, y] = w.p(p); return [x + off[0], y + off[1]]; }, r = 43, rings = [];
  const box = (d0, d1, u) => rings.push([onBeam(O, d0, u), onBeam(O, d1, u), onBeam(O, d1, -u), onBeam(O, d0, -u)].map(q));
  box(-ENDS[0], ENDS[1], H / 2 + 3); box(ENDS[1] - 6, ENDS[1] + 52, H / 2 + 8);
  rings.push([[-9, 0, 1700], [9, 0, 1700], [9, 0, 130], [70, 0, 50], [20, 0, 0], [-20, 0, 0], [-70, 0, 50], [-9, 0, 130]].map(q));
  for (const [x, , z, rod = 0] of hung) { if (rod) rings.push([[x - 4, 0, z + rod + 34], [x + 4, 0, z + rod + 34], [x + 4, 0, z - 20], [x - 4, 0, z - 20]].map(q)); const c = q([x, 0, z - HANG]), top = 71 * 0.956; rings.push([...range(13, (i) => [c[0] - r * Math.cos((Math.PI * i) / 12), c[1] - top - 9 * Math.sin((Math.PI * i) / 12)]), ...range(13, (i) => [c[0] + r * Math.cos((Math.PI * i) / 12), c[1] + 12 * Math.sin((Math.PI * i) / 12)])]); rings.push(range(16, (i) => polar(19, (i / 16) * 2 * Math.PI, [c[0], c[1] - 80 * 0.956]))); }
  g.poly(rings, { fill: mix(look.ground, look.shadow, 0.24) });
}
