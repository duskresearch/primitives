// A thread is a ramp wrapped around a post. A small house on four screw jacks, then one jack, then the ridge unwound, then the base cut open.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, part, phase, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { hand, pushOn } from "./parts.mjs";
import { ARM, BACK, FAR, MOST, R, STEP, armAt, coil, grip, house, jack, lift, onRamp, post, ramp, rampLow, slab } from "./_screw.mjs";

const flat = { look: { ink: "#000", edge: "#000" } }, YAW = -22, PITCH = 17, TURNS = 3;
const view = (s, g = flat) => { const v = { yaw: s.yaw, pitch: s.pitch }, w = space(g, v); w.view = v; return w; };
/** A frame w wide and h high, with a point in space at its middle. */
const frame = (p, w, h, dx = 0, dy = 0, yaw = YAW, pitch = PITCH) => { const c = view({ yaw, pitch }).p(p); return [c[0] - w / 2 + dx, c[1] - h / 2 + dy, w, h]; };
const meters = (turn) => (turn * TAU * ARM * 0.0015).toFixed(1), cm = (turn) => Math.round(lift(turn) * 0.15); // how far the hand has walked, and how far the house has climbed
const BEHIND = 0.46; // the handle is out of the way, behind the post
const BALL = 97, HEAVY = 100, LONG = Math.hypot(TAU * R * TURNS, STEP * TURNS), EASY = (HEAVY * STEP * TURNS) / LONG; // a steel ball of 100 kg, and the push that rolls it up the ramp

export default {
  ask: "How can one person lift a house by turning a screw?",
  opening: { yaw: YAW, pitch: PITCH, turn: 2, hold: 0, trace: 0, bare: 0, off: 0, ball: 0, cut: 0, from: 5, slab: 1, lost: 0, tally: 0 },
  frame: frame([1400, 0, 1150], 4300, 3500), tall: frame([1430, 0, 1100], 3900, 4300),
  title: { set: { turn: 4, from: 4, slab: 0 }, frame: [-560, -3640, 4300, 2920], tall: frame([1830, 0, 1850], 3850, 4300) },
  beats: [
    { say: "The house stands on four screws, one at each corner. Walk a handle around, and a thick steel post climbs out of its iron base.", at: "l", set: { turn: 5, from: 4.2, slab: 0, hold: 1 }, frame: frame([90, 0, 410], 860, 860), tall: frame([40, 0, 510], 690, 960) },
    { say: "One ridge winds around the post from bottom to top. With each trip around, it climbs one step.", at: "r", set: { turn: 5, trace: 1 }, frame: frame([0, 0, 370], 230, 200), tall: frame([-4, 0, 372], 206, 238) },
    { say: "Unwind the ridge, and it is a ramp.", size: "l", at: "tl", set: { turn: 2.5, bare: 1, off: TURNS, yaw: -6, pitch: 12 }, frame: frame([-400, 0, 330], 1300, 560, 0, 0, -6, 12), tall: frame([-150, 0, 345], 470, 680, 0, 0, -6, 12) },
    { say: "Rolling a heavy ball up the ramp takes a small push over a long way. Lifting it straight up takes a big push over a short way. The two red shapes have the same area.", at: "bl", set: { turn: 2.5, bare: 1, off: TURNS, ball: 1, yaw: -6, pitch: 12 }, frame: frame([-345, 0, 400], 1360, 500, 0, 0, -6, 12), tall: frame([-95, 0, 420], 800, 1000, 0, 0, -6, 12) },
    { say: "Cut the base open. The same ramp is carved inside it, and the ridge rests there with the house on top. Turning the post slides the ridge up the ramp.", at: "r", set: { turn: BEHIND, from: BEHIND, cut: 1 }, frame: frame([0, 0, 232], 260, 214), tall: frame([0, 0, 235], 215, 300) },
    { say: "The ridge rubs hard on its ramp. That wastes more than half of the hand's work, but it is also what holds the house up when the hand lets go.", at: "l", set: { turn: 3, from: 0, lost: 1, cut: 1, slab: 0 }, frame: frame([20, 0, 300], 690, 590), tall: frame([-24, 0, 330], 640, 720) },
    { say: "Three trips around, and the house is three steps higher. The hand went fifty times as far, so even after the rubbing its light push comes out 24 times as strong.", at: "bl", set: { turn: 3, from: 0, lost: 1 }, frame: frame([450, 0, 440], 1650, 700, 0, 112), tall: frame([455, 0, 900], 1640, 2150) },
  ],
  play: { say: "Raise the house 20 centimeters off its old stones, and see how far the hand has to walk.", at: "l", set: { turn: 1.2, from: 0, lost: 1, cut: 0, pitch: 34, tally: 1 }, frame: frame([330, 0, 420], 1330, 900, 0, 0, YAW, 34), tall: frame([70, 0, 510], 730, 1260, 0, 0, YAW, 34), low: { frame: frame([330, 0, 400], 1330, 1020, 0, 0, YAW, 34) } },
  handles: [{ key: "turn", min: 0, max: MOST, label: "Turns of the handle", from: 8, value: (s) => `${s.turn.toFixed(1)} trips around. The hand has walked ${meters(s.turn)} meters and the house is ${cm(s.turn)} centimeters higher.`, at: (s) => view(s).p(grip(s.turn)), drag: (p, s) => {
    const w = view(s), miss = (t) => { const q = w.p(grip(t)); return Math.hypot(q[0] - p[0], q[1] - p[1]); }; let best = s.turn;
    for (const [n, d] of [[41, 0.45], [21, 0.03]]) { const m = best; for (const t of range(n, (i) => m + d * ((2 * i) / (n - 1) - 1))) if (miss(t) < miss(best)) best = t; }
    return clamp(best, 0, MOST);
  } }],
  thumb: 2, strip: [1, 3, 5, 7],
  draw(g, state, env) {
    const s = state.lost > 0 && state.lost < 1 ? { ...state, turn: lerp(BEHIND, TURNS, phase(state.lost, 0.3, 1)), from: BEHIND * (1 - phase(state.lost, 0.3, 0.45)) } : state; // the camera moves back first, then the handle goes around
    const { look, view: [x0, y0, x1, y1] } = env, w = view(s, g), sees = (p, r) => { const q = w.p(p); return q[0] > x0 - r && q[0] < x1 + r && q[1] > y0 - r && q[1] < y1 + r; };
    if (s.bare > 0) return unwound(g, look, s, w);
    top(g, look, s, w, sees); jack(w, look, { turn: s.turn, cut: s.cut, layer: 11, behind: 9.02, trace: s.trace }); red(look, s, w); w.done();
    if (s.tally > 0.5) { const p = w.p([0, 0, 0]); g.label(`Hand ${meters(s.turn)} m\nHouse ${cm(s.turn)} cm`, [p[0], p[1] + 118 + 22 * g.px], { size: 17, alpha: 2 * s.tally - 1 }); }
  },
  notes: {
    answer: "A screw is a simple machine, a ramp wrapped around a post. When the handle goes once around, the ridge slides up its ramp by one small step and carries the house with it. The hand travels a long way and the house a short way, so a light push at the handle becomes a very large one under the house.",
    meet: [["Chicago, 1861", "The Tremont House, a brick hotel with 260 rooms, was raised on screw jacks to match the new, higher street. It stayed open for business the whole time."], ["Jar lids", "The glass has short ramps around its neck. A twist slides small tabs in the lid under them and pulls the lid down tight."], ["3D printers", "A motor turns a long screw a known part of a turn, and the printing head rises by a fraction of a millimeter."], ["Piano stools", "The seat sits on a thick screw. Spin it and it climbs, and your weight can't push it back down."]],
    number: ["52×", "How much farther the hand travels than the house rises on this jack: a circle of 2.8 meters for a step of 5.4 centimeters."],
    wrong: ["The ridges on a screw are rings.", "On most screws they are one long ridge that winds from bottom to top. Separate rings would go around and around without ever climbing."],
    about: { name: "Screw (simple machine)", wiki: "https://en.wikipedia.org/wiki/Screw_(simple_machine)" }, see: ["joinery/screw", "water/archimedes-screw", "objects/corkscrew"],
  },
};

/** The house, the three other jacks and the hand. */
function top(g, look, s, w, sees) {
  const { turn } = s;
  house(w, look, { turn, layer: 10 });
  for (const [i, at] of [[0, BACK], [FAR, BACK], [FAR, 0]].entries()) if (sees([at[0], at[1], 300], 420)) jack(w, look, { at, turn, handle: armAt(turn, [2.4, 0.4, -2.2][i]), layer: [5, 7, 13][i] });
  const hold = phase(s.hold, 0.74, 1); // it takes the handle once that has come around to the front
  if (hold > 0) { const at = grip(turn), q = w.p(at); w.paint(at, () => hand(g, look, { at: [q[0] + 1100 * (1 - hold), q[1] + 260 * (1 - hold)], pose: "grip", rot: -0.06, sleeve: 900 }), { layer: 14 }); }
}
/** The push of the hand, and the push the house gets. */
function red(look, s, w) {
  if (s.slab > 0) slab(w, look, { from: s.from, to: s.turn, stand: s.slab, layer: 9.9 });
  coil(w, look, { from: s.from, to: s.turn, lost: phase(s.lost, 0.65, 1), layer: 13.5, behind: 9 });
}

/** The base sinks away, the house lifts off, and the ridge comes off the bare post as a ramp, with a ball to roll up it. */
function unwound(g, look, s, w) {
  const b = s.bare, away = 1500 * phase(b, 0, 0.6), off = s.off * phase(b, 0.4, 1), first = lerp(280 - away, rampLow, phase(b, 0.24, 0.4)), head = 292 + lift(s.turn) + away;
  if (b < 0.6) { g.with({ at: [0, away] }, () => { const v = view(s, g); jack(v, look, { turn: s.turn, cut: s.cut, part: 1 }); v.done(); }); }
  post(w, look, off > 0 ? { z: [-2600, head], from: rampLow + STEP * off, layer: 1 } : { z: [280 - away, head], first, trace: s.trace, layer: 1 });
  ramp(w, look, { turns: off, layer: 2 });
  const k = clamp(s.ball) * part(b, 0.8, 1);
  if (k > 0) { // one ball rolls in along the ground and up the ramp. The other comes in from the right and goes straight up
    const END = 0.83, d = lerp(-420, END * LONG, k), f = Math.max(0, d / LONG), on = onRamp(off, f, BALL), at = d < 0 ? [on[0] + d, on[1], on[2]] : on, m = STEP / (TAU * R), u = 1 / Math.hypot(1, m), low = onRamp(off, 0), x = R + 36 + BALL, z = low[2] - 7.5, up = STEP * off * f;
    ball(w, look, at, (d - END * LONG) / BALL); ball(w, look, [x + 560 * (1 - phase(k, 0, 0.32)), -R, z + up + BALL], 0);
    pushOn(w, look, [low[0], -R - 1, low[2] - 14 - EASY], { from: [0, 0], to: [LONG * f, 0], width: EASY, layer: 3 }, [u, 0, m * u], [m * u, 0, -u]);
    pushOn(w, look, [x, -R - 1, z], { from: [0, 0], to: [0, -up], width: HEAVY, layer: 3 });
  }
  w.done();
  if (b < 0.6) g.with({ at: [0, -away] }, () => { const v = view(s, g); house(v, look, { turn: s.turn, layer: 10 }); jack(v, look, { turn: s.turn, layer: 11, behind: 9.02, part: 2 }); v.done(); });
}
/** A polished steel ball of 100 kilograms. rot: how far it has rolled, which its lettering shows. */
function ball(w, look, at, rot) {
  const { g } = w, c = w.p(at), r = BALL, steel = look.steel;
  w.paint(at, () => {
    g.circle(c, r, { fill: g.radial([c[0] - r * 0.1, c[1] - r * 0.14], r * 1.16, [[0, shade(steel, 0.22)], [0.4, shade(steel, 0.02)], [0.68, shade(steel, -0.34)], [0.8, shade(steel, -0.46)], [0.93, mix(shade(steel, -0.2), look.ground, 0.4)], [1, mix(steel, look.ground, 0.55)]], [c[0] - r * 0.36, c[1] - r * 0.42]) });
    const s = [c[0] - r * 0.44, c[1] - r * 0.52]; g.circle(s, r * 0.36, { fill: g.radial(s, r * 0.36, [[0, shade(look.cream, 0.6)], [0.3, alpha(shade(look.cream, 0.5), 0.85)], [1, alpha(shade(steel, 0.4), 0)]]) });
    g.with({ at: c, rot }, () => { for (const [d, col] of [[2, shade(steel, 0.5)], [0, shade(steel, -0.72)]]) g.type("100", [0, d - 6], 60, { fill: col, weight: 600 }).type("kg", [0, d + 33], 25, { fill: col, weight: 500 }); });
    g.circle(c, r, { stroke: look.edge, width: 1.4 });
  }, { layer: 1.5 });
}
