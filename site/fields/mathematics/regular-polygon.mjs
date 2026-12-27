// A ball takes equal steps with an equal turn after each. The turns are cut out as wedges, and the wedges add up to one whole circle.
// t is the turn in degrees, steps and turns count what has happened so far, side is the length of a step.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, part, polar, rad, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { R, SUN, blockShadow, disc, hoop, inset, point, polygon, trail3 } from "./parts.mjs";

const RIM = 150, TOP = 18, BOARD = 206, THICK = 9, view = (s, env, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: env?.tall ? lerp(s.pitch, 90, 0.45) : s.pitch });
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** What a turn of T degrees draws, in words. */
const told = (T) => { const n = 360 / gcd(360, T), laps = (n * T) / 360, what = laps > 1 ? `a star with ${n} points` : n === 3 ? "a triangle" : n === 4 ? "a square" : `a polygon with ${n} sides`; return `${T} degrees at each corner. ` + (n > 60 ? `The path needs ${n} steps to come home.` : `${n} steps make ${what}, after ${laps === 1 ? "one full turn" : `${laps} full turns`}.`); };
/** Corner k of the path. All of them lie on one circle around the origin, whether or not the path closes. */
const size = (s) => lerp(s.side, 2 * RIM * Math.sin(rad(s.t) / 2), s.fit), radius = (s) => size(s) / (2 * Math.sin(rad(s.t) / 2));
const corner = (s, k) => polar(radius(s), -Math.PI / 2 + rad(s.t) * (k - 0.5 * (1 - s.fit)));
const way = (s, k) => rad(s.t) * (k + 0.5 * s.fit); // the way the ball heads on step k
const where = (s, u) => { const k = Math.floor(u), a = corner(s, k), b = corner(s, k + 1), f = u - k; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };

// The terrace: polygons with 3 to 12 sides, every side the same length, all sharing the side at the back
const STEP = 74, TIER = 14, BACK = 142, TIERS = range(10, (i) => { const n = 12 - i, inner = STEP / (2 * Math.tan(Math.PI / n)); return { n, z: i * TIER, shape: polygon(n, STEP / (2 * Math.sin(Math.PI / n)), 90 + 180 / n, [0, BACK - inner]) }; });
const PAINT = ["indigo", "plaster", "rose", "indigo", "box", "pine", "plaster", "rose", "indigo", "plaster"];

export default {
  ask: "How do equal steps and equal turns lead back to where you started?",
  opening: { yaw: 0, pitch: 58, t: 72, side: 150, fit: 0, steps: 2, turns: 1, gather: 0, ahead: 0, dial: 0, hoop: 0, spokes: 0, stack: 0, web: 0 },
  frame: [-206, -180, 412, 360], tall: [-184, -240, 368, 480],
  title: { set: { stack: 1, yaw: 24, pitch: 46, steps: 0, turns: 0 }, frame: [-206, -226, 412, 390], tall: [-168, -240, 336, 400], room: [0.525, 0.08, 0.955, 0.77] },
  beats: [
    { say: "A ball rolls forward, turns to its left, and rolls the same distance again.", at: "l", flood: "plaster", set: { ahead: 1 }, frame: [-182, -69, 344, 160], tall: [-90, -110, 230, 330], room: [0, 0, 1, 1] },
    { say: "The wedge is the turn. It opens from the way the ball was heading to the way it goes next.", at: "l", flood: "plaster", set: { ahead: 1 }, frame: [-20, -22, 200, 125], tall: [50, -41, 86, 130], room: [0, 0, 1, 1] },
    { say: "Take five equal steps with four of those turns between them, and the ball is home. A fifth turn faces it the way it began, so it has turned all the way around exactly once.", at: "l", set: { steps: 5, turns: 5 }, frame: [-206, -180, 412, 360], tall: [-184, -240, 368, 480], tallRoom: [0.03, 0.12, 0.97, 0.76] },
    { say: "Slide those five turns together, and they fill one whole circle.", size: "l", at: "r", set: { steps: 5, turns: 5, gather: 1, dial: 1 }, frame: [-138, -165, 344, 340], tall: [-142, -190, 284, 390], tallRoom: [0.03, 0.12, 0.97, 0.76], room: [0, 0.05, 0.585, 0.97] },
    { say: "Make every turn a little smaller. The wedges leave a gap, and so does the path.", at: "l", set: { t: 63, steps: 5, turns: 5, gather: 1, dial: 1 }, frame: [-186, -170, 360, 340], tall: [-158, -215, 316, 430], tallRoom: [0.03, 0.12, 0.97, 0.76], room: [0.36, 0.03, 1, 1] },
    { say: "So share one full turn equally. Six turns, a sixth each, and the path closes with six corners.", at: "r", set: { t: 60, side: 140, steps: 6, turns: 6, gather: 1, dial: 1 }, frame: [-154, -165, 360, 340], tall: [-158, -215, 316, 430], tallRoom: [0.03, 0.12, 0.97, 0.76], room: [0, 0.03, 0.64, 1] },
    { say: "Equal sides and equal corners make a regular polygon. Its corners all lie on one circle, and each step goes the same share of the way around. Six sixths bring the ball home.", at: "r", set: { t: 60, side: 140, steps: 6, turns: 6, gather: 1, dial: 1, hoop: 1, spokes: 1, pitch: 90 }, frame: [-206, -180, 412, 360], tall: [-158, -215, 316, 430], tallRoom: [0.03, 0.12, 0.97, 0.76] },
    { say: "Three sides or twelve, the turns share one whole circle equally, so the last step always lands on the first corner.", at: "l", set: { stack: 1, yaw: 24, pitch: 66, steps: 0, turns: 0 }, frame: [-206, -218, 314, 314], tall: [-160, -210, 310, 400], tallRoom: [0.03, 0.12, 0.97, 0.76], room: [0.34, 0.08, 1, 1] },
  ],
  play: { say: "Pull the ball around the hoop to change its turn. This star shares two full turns between five corners. Find the square, then the star with eight points.", at: "l", set: { stack: 0, spokes: 0, yaw: 0, t: 144, fit: 1, steps: 1, turns: 1, gather: 0, dial: 1, hoop: 1, web: 1, pitch: 76 }, frame: [-206, -206, 412, 404], tall: [-190, -230, 380, 460], tallRoom: [0.03, 0.12, 0.97, 0.76] },
  handles: [{ key: "t", min: 20, max: 170, step: 1, label: "Turn at each corner, in degrees", value: (s) => told(Math.round(s.t)), from: 9, at: (s, env) => view(s, env).p([...corner(s, 1), TOP + R]) }],
  draw(g, s, env) {
    const { look } = env, w = view(s, env, g), on = 1 - smooth(part(s.stack, 0.1, 0.6)), r = radius(s), t = rad(s.t), inner = r * Math.cos(t / 2);
    disc(w, look, { r: BOARD, h: TOP, ticks: 72, depth: 1e4 });
    if (s.stack > 0) terrace(w, look, s.stack);
    // the ring in the middle where the turns are gathered, always inside the path
    const D = Math.min(66, inner * 0.8), ring = s.dial * on, wide = Math.min(54, D * 0.84);
    if (ring > 0.01) w.decal([0, 0, TOP], [1, 0, 0], [0, -1, 0], () => g.with({ alpha: ring }, () => g.circle([0, 0], D, { fill: shade(look.plaster, -0.12), stroke: look.edge, width: 1 }).line(range(72, (i) => [polar(D * 0.985, (i / 72) * TAU), polar(D * (i % 6 ? 0.93 : 0.88), (i / 72) * TAU)]), { stroke: look.edge, width: 0.8, alpha: 0.7 })), { layer: 0.2 });
    // the circle through the corners. It draws itself from the ball, the way the ball went
    const swept = clamp(s.hoop * on), home = Math.atan2(corner(s, 0)[1], corner(s, 0)[0]), rim = (n) => range(n, (i) => [...polar(r, home + Math.min(i / 120, swept) * TAU), TOP + 3]), wire = { color: look.brass, layer: 0.6, thick: 5 };
    if (swept > 0.999) hoop(w, look, rim(120), wire); else if (swept > 0.004) trail3(w, look, rim(Math.ceil(120 * swept) + 1), wire);
    if (s.spokes * on > 0.01) for (let k = 0; k < Math.round(s.steps); k++) { const c = corner(s, k), at = (q) => [(c[0] * q) / r, (c[1] * q) / r, TOP + 2]; trail3(w, look, [at(D + 2), at(lerp(D + 2, r - 6, s.spokes))], { color: look.brass, thick: 2.6, alpha: clamp(s.spokes * 3) * on, layer: 0.55 }); }
    if (on > 0.01) {
      const path = [...range(Math.floor(s.steps) + 1, (k) => corner(s, k)), ...(s.steps % 1 > 0.001 ? [where(s, s.steps)] : [])].map((p) => [...p, TOP + 2]);
      // in the last drawing, where the same step and turn lead from here
      if (s.web > 0.01) for (let k = 1; k < 60; k++) trail3(w, look, [corner(s, k), corner(s, k + 1)].map((p) => [...p, TOP + 5]), { alpha: s.web, layer: 1 + k * 1e-3, thick: 3 });
      if (path.length > 1) trail3(w, look, path, { step: 99, alpha: on, layer: 1.1 });
      if (s.ahead > 0) w.line([[...corner(s, 1), TOP + 1], [...polar(74, way(s, 0), corner(s, 1)), TOP + 1]], { stroke: look.edge, width: 1.6, dash: [2, 6], alpha: s.ahead * on, layer: 0.5 });
      point(w, look, [...where(s, s.steps), TOP + R], { layer: 3, alpha: on, floor: TOP });
    }
    // the wedges: one at each corner, then all of them together in the middle
    for (let k = Math.ceil(s.turns); k >= 1; k--) {
      const lag = 0.05 * (k - 1), e = smooth(part(s.gather, lag, lag + 0.7)), a = clamp(s.turns - k + 1) * on * (e > 0.5 ? 1 - part(k * s.t - 360, 0.5, 10) : 1), c = corner(s, k); if (a < 0.01) continue;
      wedge(w, look, { at: [c[0] * (1 - e), c[1] * (1 - e), TOP + 34 * Math.sin(Math.PI * e)], from: way(s, k - 1), to: way(s, k), r: lerp(54, wide, e), text: k, ink: 1 - s.web, a });
    }
    // by hand: every turn until the path closes, one layer for each time around. If it takes too long to close, only the first time around
    if (s.web > 0.5) {
      const T = Math.round(s.t), turns = 360 / gcd(360, T), laps = (turns * T) / 360, all = laps <= 3 ? turns : Math.floor(360 / T), up = -Math.PI / 2;
      for (let k = 0; k < all; k++) for (let lap = Math.floor((k * T) / 360); lap * 360 < (k + 1) * T; lap++) { const a0 = Math.max(k * T, lap * 360) - lap * 360, a1 = Math.min((k + 1) * T, lap * 360 + 360) - lap * 360; if (a1 - a0 > 0.5) wedge(w, look, { at: [0, 0, TOP + lap * THICK], from: up + rad(a0), to: up + rad(a1), r: wide, a: (s.web - 0.5) * 2, layer: 2 + lap * 0.1, color: [look.indigo, look.rose, look.box][lap] }); }
    }
    w.done();
  },
  notes: {
    answer: "Equal steps with equal turns keep every corner on one circle. When the turns add up to one full turn, each step covers an equal share of that circle, so the last one ends where the first began. Five corners turn 72 degrees each and six turn 60. A shape made this way is a regular polygon.",
    meet: [
      ["Coins", "Britain's 50 pence piece has seven sides, each slightly curved, so it is the same width every way and works in vending machines like a round coin."],
      ["Nuts and bolts", "Most have six sides. A wrench can take a fresh grip after every sixth of a turn, which helps in a tight corner."],
      ["Stop signs", "A stop sign has eight sides, so each corner turns by 45 degrees. In the United States no other road sign has that outline."],
      ["Robot turtles", "Children learning to program steer a turtle with forward and turn. Repeating the two draws every shape on this page."],
    ],
    number: ["360°", "All the turns of a polygon with no dents added together, whether it has three corners or three hundred."],
    wrong: ["More corners mean more turning.", "If the path never crosses itself, the turning is one full turn in all. More corners share it into smaller pieces, which is why a shape with many sides looks round."],
    about: { name: "Regular polygon", wiki: "https://en.wikipedia.org/wiki/Regular_polygon" }, see: ["mathematics/tessellation", "optics/iris-diaphragm", "mathematics/pi"],
  },
};
/** A painted slab whose top carries marks. Slabs are sorted by the middle of their outline, or by layer. */
function slab(w, look, shape, { at, h, color, a = 1, layer = 2, marks }) {
  const c = shape.reduce((q, p) => [q[0] + p[0] / shape.length, q[1] + p[1] / shape.length], [0, 0]), d = w.depth([at[0] + c[0], at[1] + c[1], at[2] + h / 2]), o = [at[0], at[1], at[2] + h], g = w.g;
  w.extrude({ shape, at, h, color, gloss: 0.06, alpha: a, width: 1.1, layer, depth: d });
  w.decal(o, [1, 0, 0], [0, -1, 0], () => g.with({ alpha: a }, () => { const b = inset(shape, 2.4).map(([x, y]) => [x, -y]); g.line([...b, b[0]], { stroke: shade(color, color === look.indigo ? 0.5 : 0.7), width: 1, alpha: 0.7 }); marks?.(g); }), { nudge: d - w.depth(o) - 0.5, layer });
}
/** One turn as a slice, lying between two headings. */
function wedge(w, look, { at, from, to, r, text, ink = 1, a, layer = 2, color = look.indigo }) {
  const n = Math.max(3, Math.ceil((to - from) / 0.09)), shape = inset([[0, 0], ...range(n + 1, (i) => polar(r, lerp(from, to, i / n)))], 1.4), mid = (from + to) / 2;
  blockShadow(w, look, shape, THICK, { at, floor: TOP, strength: 0.3 * a, layer: layer - 0.05, depth: 1e5 });
  slab(w, look, shape, { at, h: THICK, color, a, layer, marks: (g) => text != null && g.type(String(text), [r * 0.62 * Math.cos(mid), -r * 0.62 * Math.sin(mid) + 1], r * 0.36, { fill: look.plaster, alpha: ink }) });
}
/** Ten polygons stacked with one side in common. The top ones leave first. */
function terrace(w, look, k) {
  const flip = ([x, y]) => [x, -y], live = TIERS.map((q, i) => ({ ...q, i, a: smooth(part(k, 0.05 * i, 0.05 * i + 0.5)) }));
  w.decal([0, 0, TOP], [1, 0, 0], [0, -1, 0], () => w.g.poly(live.filter((q) => q.a > 0.3).flatMap((q) => range(5, (j) => q.shape.map(([x, y]) => [x + SUN * (q.z + (TIER * j) / 4), -y]))), { fill: look.shadow, alpha: 0.32 * live[0].a }), { layer: 1 });
  live.forEach((q, i) => {
    if (q.a < 0.01) return; const over = live[i + 1];
    slab(w, look, q.shape, { at: [0, 0, TOP + q.z + 90 * (1 - q.a)], h: TIER, color: look[PAINT[i]], a: clamp(q.a * 3), layer: 4 + i, marks: (g) => over && g.with({ clip: q.shape.map(flip) }, () => g.poly(over.shape.map(([x, y]) => [x + SUN * TIER, -y]), { fill: look.edge, alpha: 0.26 * over.a })) });
  });
  const top = TIERS[9], h = TOP + top.z + TIER + 2 + 90 * (1 - live[9].a), a = clamp(live[9].a * 3);
  trail3(w, look, [...top.shape, top.shape[0]].map(([x, y]) => [x, y, h]), { step: 99, layer: 15, alpha: a });
  point(w, look, [...top.shape[2], h + R - 2], { layer: 16, alpha: a });
}
