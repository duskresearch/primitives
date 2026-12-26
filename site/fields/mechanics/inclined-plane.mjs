// Simon Stevin's loop of fourteen balls, hung around a wedge, and the ramp it explains.
// The long slope is twice the short one. The string's path is solved exactly: two slopes, the bends around the corners, and a hanging curve below.
// Stevin made this loop his mark in 1586 and put four words under it. They are carved in the edge of the table.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, dist, easeOut, hash, lerp, part, phase, polar, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { PUSH, floor, hand, hose, pushOn } from "./parts.mjs";

const VIEW = { yaw: 0, pitch: 12 }, FLAT = space({ look: { ink: "#000", edge: "#000" } }, VIEW); // straight on, so that level looks level
const GAP = 140, BALL = 45, H = 2 * GAP, DEEP = 130, Y = -28, COL = 660;                           // balls of 10 kg: 13.5 cm across, 21 cm apart. They hang at Y, in front of the column, COL above the floor
const LOAD = 4 * PUSH, RISE = 50, LIFT = 125, AXLE = 66, R = 18;                                  // the safe weighs four balls. It is raised by LIFT, from RISE. Its cart has wheels of radius R, AXLE on each side of the middle
const LOW = [[120, -10], [45, -70], [-60, 10], [-150, -95], [-285, -125], [-415, -75], [-520, 15], [-600, -90], [-690, 10], [-770, -50]], TOP = [[-430, 110], [-310, 130], [-190, 110], [-70, 135], [60, 130], [150, 60]]; // where the two pieces of the string come to rest on the floor, [x, y]

/** The wedge. steep: how steep the short side stands, foot: how many times longer the long side is. Its right corner is at 0. */
function wedgeOf(s) { const b = s.steep, h = H * Math.sin(b), long = s.foot * H, a = Math.asin(h / long), base = long * Math.cos(a) + H * Math.cos(b); return { a, b, h, long, base, top: [-H * Math.cos(b), h] }; }
/** A point on the long slope: u along it from the foot, v above it. */
const onSlope = ({ a, base }, u, v = 0, y = 0) => [-base + u * Math.cos(a) - v * Math.sin(a), y, u * Math.sin(a) + v * Math.cos(a)];

/** The string's path around the wedge, as a function of the distance along it from the foot of the long slope. cut: past the short side it falls straight on. */
function loop({ a, b, long, base, top }) {
  const r = BALL, over = long + r * (a + b) + H; let lo = 0.3, hi = 1.5;                       // the hanging curve meets both corners at the angle p, found by halving
  const tight = (p) => (base / 2 + r * Math.sin(p)) / Math.asinh(Math.tan(p));
  for (let i = 0; i < 40; i++) { const p = (lo + hi) / 2; if (r * (2 * Math.PI - 2 * p) + 2 * tight(p) * Math.tan(p) < 8 * GAP) lo = p; else hi = p; }
  const p = lo, k = tight(p), half = k * Math.tan(p), turnR = r * (Math.PI - b - p), low = -r * Math.cos(p), all = 14 * GAP, foot = [-base, 0];
  const on = (c, q) => [c[0] + r * Math.cos(q), Y, c[1] + r * Math.sin(q)];                    // q: which way the ball lies from the corner, counterclockwise from the right
  return { over, all, at(v, cut) {
    let d = cut ? v : ((v % all) + all) % all;
    if (d < long) return [foot[0] + d * Math.cos(a) - r * Math.sin(a), Y, d * Math.sin(a) + r * Math.cos(a)];
    if ((d -= long) < r * (a + b)) return on(top, Math.PI / 2 + a - d / r);
    if ((d -= r * (a + b)) < H || cut) return [top[0] + d * Math.cos(b) + r * Math.sin(b), Y, top[1] - d * Math.sin(b) + r * Math.cos(b)];
    if ((d -= H) < turnR) return on([0, 0], Math.PI / 2 - b - d / r);
    if ((d -= turnR) < 2 * half) { const x = k * Math.asinh((half - d) / k); return [-base / 2 + x, Y, low - k / Math.cos(p) + k * Math.cosh(x / k)]; }
    return on(foot, -Math.PI / 2 - p - (d - 2 * half) / r);
  } };
}
/** The cart with its middle u past the foot of the ramp. Both wheels keep to the ground, so it tips as it climbs. at(d, v, y): a point d along the cart and v above the ground under it. */
function cartOf({ a, base }, u) {
  const e = R * Math.tan(a / 2), c = Math.cos(a), n = Math.sin(a), back = u - AXLE - e, on = (q) => (q < 0 ? [q, 0] : [q * c, q * n]), front = back >= 0 || back <= -2 * AXLE ? back + 2 * AXLE : back * c + Math.sqrt(4 * AXLE * AXLE - (back * n) ** 2);
  const p = on(back), q = on(front), tip = Math.atan2(q[1] - p[1], q[0] - p[0]), co = Math.cos(tip), si = Math.sin(tip), x = -base - e + (p[0] + q[0]) / 2, z = R + (p[1] + q[1]) / 2;
  return { tip, at: (d, v, y = 0) => [x + d * co - (v - R) * si, y, z + d * si + (v - R) * co] };
}
const LEAN = 0.4, bar = (t) => [-104 + t * Math.sin(LEAN), 46 + t * Math.cos(LEAN)], DIAL = [32, 120], from = (W) => RISE / Math.sin(W.a), safeAt = (s, W) => from(W) + (s.go * LIFT) / Math.sin(W.a);

const pull = (s) => Math.round(40 * Math.sin(wedgeOf(s).a)); // the push along the ramp, in kilograms
const LOW_PAGE = [[-716, -655, 792, 1412], [0.05, 0.06, 0.95, 0.8]]; // on a phone: the frame and the room that set the floor down near the words
const UP = Math.PI / 2, SAFE = { slide: 1, low: 0, steep: UP, table: 1, cart: 1, go: 1 }, WIDE = { frame: [-640, -352, 816, 440], tall: [-585, -356, 785, 1066], tallRoom: [0, 0.24, 1, 0.985] };

export default {
  ask: "Why is a heavy load easier to push up a ramp?",
  // slide: balls the loop has moved along, mark: shows that move, low: the eight that hang below, count: the numbers on the wood, table: slides in from the left, cart: the safe takes the place of the balls, go: how far up it is, lift: the push straight up
  opening: { steep: 1.08, foot: 2, slide: 0, mark: 0, low: 1, count: 0, table: 0, cart: 0, go: 0, lift: 0 },
  frame: [-740, -370, 840, 760], tall: LOW_PAGE[0],
  title: { at: "tl", set: {}, frame: [-740, -350, 840, 712], tall: [-752, -350, 864, 1060], room: [0.3, 0.1, 1, 0.98], tallRoom: [0, 0.26, 1, 0.98] },
  beats: [
    { say: "Fourteen balls of the same weight go around a wooden wedge on one string. The long slope is twice the short one, so it carries four balls and the short one carries two.", at: "l", tallRoom: LOW_PAGE[1], set: { count: 1 } },
    { say: "Say the loop slid along by one ball. Everything would look the same as before, so it would have to keep sliding forever. Nothing does that, so it never starts.", at: "l", tallRoom: LOW_PAGE[1], set: { count: 1, slide: 1, mark: 1 } },
    { say: "The eight balls below pull equally on both ends. Take them away, and still nothing moves.", at: "l", tallRoom: LOW_PAGE[1], set: { count: 1, slide: 1, low: 0 }, frame: [-690, -350, 740, 460], tall: LOW_PAGE[0] },
    { say: "Two balls\nhold back four.", size: "l", at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.16, 1, 1], set: { count: 1, slide: 1, low: 0 }, frame: [-572, -372, 700, 437], tall: [-600, -560, 690, 1250] },
    { say: "Stand the short side upright. Two balls now hang with their full weight and still hold back four. Each ball on the ramp pulls only half as hard, because the ramp helps to hold it up.", at: "tl", set: { count: 1, slide: 1, low: 0, steep: UP, table: 1 }, frame: [-560, -400, 680, 500], tall: [-540, -420, 650, 1100] },
    { say: "Here is a safe on wheels, as heavy as those four balls. Pushing it up this ramp takes half its weight.", at: "r", set: SAFE, frame: [-405, -408, 400, 420], tall: [-405, -440, 400, 560] },
    { say: "Lifting it straight up takes all its weight, for half the distance. The ramp stretches the same work over twice the way, so every step of it takes half the push.", at: "tl", set: { ...SAFE, lift: 1 }, ...WIDE },
  ],
  play: { say: "Pull the foot of the ramp out until a push of 18 kilograms is enough. Then send the safe up.", at: "tl", set: { ...SAFE, lift: 1, foot: 1.8, go: 0.7 }, ...WIDE },
  handles: [
    { key: "go", min: 0, max: 1, label: "The safe on the ramp", from: 8, value: (s) => `The safe is ${Math.round(s.go * 100)} percent of the way up. It takes a push of ${pull(s)} kilograms`, at: (s) => { const W = wedgeOf(s); return FLAT.p(cartOf(W, safeAt(s, W)).at(...DIAL, -46)); }, drag: (p, s) => { const W = wedgeOf(s), o = FLAT.p(cartOf(W, from(W)).at(...DIAL, -46)), d = [LIFT / Math.tan(W.a), -LIFT * Math.cos((VIEW.pitch * Math.PI) / 180)]; return ((p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2); } },
    { key: "foot", min: 1.6, max: 2.3, label: "Length of the ramp", from: 8, value: (s) => `The ramp is ${s.foot.toFixed(1)} times as long as it is high. The push is ${pull(s)} kilograms`, at: (s) => FLAT.p([-wedgeOf(s).base + 30, -DEEP / 2, 8]), drag: (p) => Math.hypot(30 - p[0], H) / H },
  ],
  thumb: 0, strip: [1, 4, 5, 7],
  draw(g, s, env) {
    const { look } = env, w = space(g, VIEW), W = wedgeOf(s), end = lerp(-2600, 0, phase(s.table, 0.1, 1)) + 172 * phase(s.cart, 0.42, 0.7), u = lerp(-700, safeAt(s, W), easeOut(part(s.cart, 0.15, 1)));
    floor(w, look, { x: [-1800, 1200], y: [-190, 190], z: -COL, h: 30, planks: 5, layer: -4 });
    column(w, look, lerp(-W.base / 2, -H * Math.cos(Math.PI / 6), clamp(s.table)));
    if (end > -2500) table(w, look, end, env.tall ? phase(s.lift, 0.3, 1) : 1); // a phone has room for the words only at the end
    wedge(w, look, W, s.count, end);
    chain(w, look, s, W);
    if (s.cart > 0.15) { reds(w, look, s, W, u); cart(w, look, cartOf(W, u)); }
    w.done();
    if (s.cart > 0.15) { const C = cartOf(W, u); hand(g, look, { at: w.p(C.at(...bar(84))), pose: "grip", flip: true, rot: LEAN - C.tip, sleeve: 1400 }); }
  },
  notes: {
    answer: "A ramp holds up part of the load for you. On a ramp twice as long as it is high, you push with half the weight, and you push for twice the distance. The work is the same, but it comes in a size your arms can manage. In physics a ramp is called an inclined plane.",
    meet: [
      ["Mountain roads", "A road folds back and forth up a steep slope. Each turn makes it longer and less steep, so engines and legs push less hard."],
      ["Wheelchair ramps", "American rules for public buildings allow a ramp to rise at most 1 foot in every 12 feet, so that arms can do the climbing."],
      ["Screws", "The thread is a long ramp wrapped around a post. Turning the screw slides the wood up the ramp, a little with every turn."],
      ["The words on the table", "Simon Stevin, a Flemish engineer, put the loop of balls in a book in 1586 and made it his mark. With it he put these words in Dutch: a wonder, and yet no wonder."],
    ],
    number: ["1 in 12", "On a ramp that climbs 1 meter in 12, a person and wheelchair of 100 kilograms take a push of about 8 kilograms, a little more with the rub of the wheels."],
    wrong: ["A ramp saves you work.", "It saves you push, and you pay for it in distance. If the load slides and doesn't roll, rubbing adds work, and a ramp can cost you more than a straight lift."],
    about: { name: "Inclined plane", wiki: "https://en.wikipedia.org/wiki/Inclined_plane" }, see: ["mechanics/screw", "mechanics/wedge", "mechanics/leverage", "motion/energy"],
  },
};

/** The turned iron column. x: its middle. */
function column(w, look, x) {
  const neck = through([[24, 590], [31, 612], [47, 632], [69, 645]], 6), profile = [[70, 0], [70, 8], [64, 15], [45, 25], [33, 44], [27, 80], [24, 140], [22, 380], [28, 391], [31, 401], [28, 411], [21, 422], [20, 520], [25, 531], [36, 541], [39, 551], [36, 561], [24, 571], ...neck, [76, 651], [76, COL], [0, COL]];
  w.lathe({ at: [x, 0, -COL], profile, n: 44, color: look.iron, gloss: 0.6, creases: [1, 8, 10, 14, 16, 18 + neck.length], layer: -2 });
}
/** The marble table. x1: its right end. It runs off the page on the left. Each vein runs over the front edge and down, because it goes through the stone. */
function table(w, look, x1, words) {
  const { g } = w, c = look.stone, long = 2400, top = 40, front = -150, x = x1 - long / 2, h = (i, k) => hash(i * 7 + k, 31);
  w.box({ at: [x - 14, -6, -top - 16], size: [long - 28, 256, 18], color: shade(c, -0.16), layer: -1.9 }).box({ at: [x, -10, -top], size: [long, 280, top], color: c, layer: -1.8 });
  w.paint([x, 0, 0], () => {
    const veins = range(12, (i) => { const e = x1 - 70 - i * 168 - 90 * h(i, 0), over = 90 + 130 * h(i, 1), bend = 26 * (h(i, 2) - 0.5); return through([[e + over, 130, 0], [e + over * 0.62 + bend, 50, 0], [e + over * 0.4 - bend, -40, 0], [e + 8, front + 30, 0], [e, front, 0], [e - 9, front, -13], [e - 12 - 18 * h(i, 3), front, -27], [e - 40 * h(i, 4) - 14, front, -top]].map(w.p), 6); });
    g.with({ clip: [[x1 - long, 130, 0], [x1, 130, 0], [x1, front, 0], [x1, front, -top], [x1 - long, front, -top], [x1 - long, front, 0]].map(w.p) }, () => g.line(veins, { stroke: shade(c, 0.5), thick: 7, alpha: 0.3 }).line(veins, { stroke: shade(c, -0.36), width: 1.1, alpha: 0.6 }));
  }, { layer: -1.78 });
  w.decal([x1, front, 0], [1, 0, 0], [0, 0, -1], () => {
    g.line([[-long, 1.8], [-1, 1.8]], { stroke: shade(c, 0.7), width: 1.6 });
    if (words > 0) g.with({ clip: [[-700, 0], [-700 + 570 * words, 0], [-700 + 570 * words, top], [-700, top]] }, () => { for (const [d, fill] of [[0.9, shade(c, 0.75)], [0, shade(c, -0.62)]]) g.type("WONDER EN IS GHEEN WONDER", [-416 + d, top * 0.56 + d], 27, { fill, weight: 600, track: 4 }); });
  }, { layer: -1.76 });
}
/** The wooden wedge, with the number of balls each slope carries painted on it. */
function wedge(w, look, W, count, end) {
  const { a, b, h, long, base, top } = W, { g } = w, c = look.wood, tri = [[-base, 0], [0, 0], [top[0], -h]], xc = -base * 0.44, grain = (i) => range(48, (k) => { const x = -base + (base * k) / 47, y = 4 - i * 14.5; return [x, y - 30 * Math.exp(-(((x - xc) / 120) ** 2)) * Math.sin(Math.min(Math.PI, i * 0.26)) + 3 * Math.sin(x * 0.009 + i * 0.7)]; });
  if (end >= 0) w.paint([0, 0, 0], () => g.poly([[-base + 8, -65], [0, -65], [Math.min(7, end), -77], [-base + 48, -77]].map(([x, y]) => w.p([x, y, 0])), { fill: look.shadow, alpha: 0.4 }), { layer: -1.7 });
  w.extrude({ at: [0, -DEEP / 2, 0], axis: "y", shape: tri, h: DEEP, color: c, layer: 1 });
  w.decal([0, -DEEP / 2, 0], [1, 0, 0], [0, 0, -1], () => {
    g.with({ clip: tri }, () => {
      for (const i of [1, 4, 8, 11, 15]) g.poly([...grain(i), ...grain(i + 1.5).reverse()], { fill: shade(c, -0.3), alpha: 0.16 });
      g.line(range(21, grain), { stroke: shade(c, -0.4), width: 0.9, alpha: 0.6 }).line([[-base, -2.4 / Math.cos(a)], [top[0], -h + 2.4 / Math.cos(a)]].map(([x, y], i) => [x, y + (i ? 0 : 4.8 / Math.cos(a))]), { stroke: shade(c, 0.5), width: 1.3, alpha: 0.8 });
    });
    if (count > 0) { const o = { fill: look.cream, weight: 600 }, x = -base * (1 - phase(count, 0.1, 1)); g.with({ clip: [[-base, 0], [x, 0], [x, -h], [-base, -h]] }, () => g.type("4", [-base + (long / 2) * Math.cos(a) + 84 * Math.sin(a), -(long / 2) * Math.sin(a) + 74 * Math.cos(a)], 124, o).type("2", [top[0] + (H / 2) * Math.cos(b) - 66 * Math.sin(b), -h + (H / 2) * Math.sin(b) + 66 * Math.cos(b)], 124, o)); }
  }, { layer: 1.05 });
}
/** A polished ball: light from the upper left, a dark band beside a thin bright rim, and the warm ground shining back from below. */
function ball(g, look, [x, y], color) {
  const r = BALL, at = (u, v) => [x + u * r, y + v * r], dark = shade(color, -0.66);
  g.circle([x, y], r, { fill: g.radial([x, y], r, [[0, shade(color, 0.7)], [0.26, shade(color, 0.3)], [0.5, color], [0.68, shade(color, -0.36)], [0.82, dark], [0.9, shade(color, -0.4)], [0.965, mix(color, look.ground, 0.5)], [1, shade(color, 0.3)]], at(-0.34, -0.42)) });
  g.poly([...range(20, (i) => polar(r * 0.86, lerp(-0.42, 2.0, i / 19), [x, y])), ...range(20, (i) => polar(r * 0.95, lerp(2.12, -0.54, i / 19), at(-0.24, -0.24)))], { fill: dark, alpha: 0.28 });
  g.with({ at: at(-0.4, -0.46), rot: -0.72 }, () => g.ellipse([0, 0], r * 0.24, r * 0.12, { fill: shade(look.cream, 0.6) })).circle(at(-0.62, -0.1), r * 0.045, { fill: shade(look.cream, 0.6), alpha: 0.9 });
  g.circle([x, y], r, { stroke: look.edge, width: 1.1 });
}
/** The balls on their string. One is bronze, so you can see the loop move. The lower eight can be cut off, and the upper six can run off over the top. */
function chain(w, look, s, W) {
  const L = loop(W), { g } = w, first = (L.over - 5 * GAP) / 2, fall = 1300 * (1 - s.low) ** 2, slip = 2300 * part(s.cart, 0, 0.6) ** 2, rest = BALL - COL;
  // a point n steps along a piece of the string: on its path, or on its way to the floor
  const place = (upper, n, flat) => {
    const v = first + (upper ? n : n + 5) * GAP, q = upper ? L.at(v + slip, slip > 0) : L.at(v), z = upper ? q[2] : q[2] - fall, z0 = upper ? 0 : q[2], k = clamp((z0 - z) / (z0 - rest));
    if (k <= 0) return q;
    const list = upper ? TOP : LOW, i = Math.min(list.length - 2, Math.floor(n)), t = n - i, A = list[i], B = list[i + 1], d = dist(A, B), sag = Math.sqrt(Math.max(0, 0.375 * d * (GAP - d))) * 4 * t * (1 - t) * (i % 2 ? 1 : -1), e = smooth(k), bare = !upper && (n < 0.5 || n > 8.5), up = flat ? (bare ? 0 : BALL * Math.max(0, 1 - Math.min(t, 1 - t) / 0.42) ** 2) + 4 - BALL : 0; // the string lies on the floor between balls, and its two cut ends lie flat
    return [lerp(q[0], lerp(A[0], B[0], t) - ((B[1] - A[1]) / d) * sag, e), lerp(Y, lerp(A[1], B[1], t) + ((B[0] - A[0]) / d) * sag, e), Math.max(z, rest + up)];
  };
  const cord = (upper, n) => range(n, (i) => { const pts = range(25, (j) => place(upper, i + j / 24, true)); hose(w, look, pts, { r: 3.4, layer: upper && pts[12][2] < -60 ? -2.6 : 2 }); });
  cord(true, 5); if (fall < 1290 || w.g.env.tall) cord(false, 9);
  for (let i = 0; i < 14; i++) {
    const n = (i + s.slide) % 14, upper = n < 5.5 || n > 13.5, q = place(upper, upper ? (n > 13.5 ? n - 14 : n) : n - 5, false), c = w.p(q), low = q[2] - rest;
    if (upper && n < 4.4 && slip === 0) w.paint(q, () => { const u = first + n * GAP, p = w.p(onSlope(W, u + 9, 0, Y)); if (u < W.long - 20) g.with({ clip: [[0, -DEEP / 2], [W.long, -DEEP / 2], [W.long, DEEP / 2], [0, DEEP / 2]].map(([d, y]) => w.p(onSlope(W, d, 0, y))) }, () => g.with({ at: p, rot: -W.a }, () => g.ellipse([0, 0], 36, 9, { fill: shade(look.wood, -0.62), alpha: 0.55 }))); }, { layer: 1.1 });
    if (low < 120) w.paint(q, () => g.ellipse(w.p([q[0] + 10, q[1], -COL]), 48, 13, { fill: look.edge, alpha: 0.4 * (1 - low / 120) }), { layer: upper ? -2.7 : -1.99 });
    w.paint(q, () => ball(g, look, c, i ? look.steel : look.bronze), { layer: upper && q[2] < -60 ? -2.5 : 3 });
  }
  if (s.mark > 0) w.paint([0, 0, 0], () => g.with({ alpha: phase(s.mark, 0.5, 1) }, () => { const at = (u, v) => w.p(onSlope(W, u, v, Y)); g.circle(w.p(L.at(first)), BALL + 10, { stroke: look.ink, width: 1.8, dash: [6, 5] }).arrow(at(first + 4, 2 * BALL + 26), at(first + GAP, 2 * BALL + 26), { width: 1.8, head: 12 }); }), { layer: 4 });
}
/** The two pushes that raise the safe by the same height: along the ramp, on the side of the wood under the front wheels, and straight up beside it. Two dotted levels show where the middle of the cart starts and stops. */
function reds(w, look, s, W, u) {
  const { g } = w, width = LOAD * Math.sin(W.a), u0 = from(W), run = Math.max(0, u - u0), y = -DEEP / 2 - 0.5, a = onSlope(W, u0 + AXLE, -width / 2 - 6), b = onSlope(W, u0 + AXLE + run, -width / 2 - 6), x = 16 + LOAD / 2, up = LIFT * s.go * s.lift, n = Math.sin(W.a), c = Math.cos(W.a);
  if (run > 3) pushOn(w, look, [0, y, 0], { from: [a[0], -a[2]], to: [b[0], -b[2]], width, layer: 1.2 });
  if (up > 3) pushOn(w, look, [x, y, RISE], { from: [0, 0], to: [0, -up], width: LOAD, layer: 1.2 });
  // the weight is printed on the arrow, and the arrow uncovers it as it grows. L, wide: the arrow's length and width, d: how far along it the words sit, turn: the arrow points up
  const says = (at, i, j, kg, L, wide, d, turn) => { const t = Math.min(wide * 0.34, L / 2), v = wide / 2, clip = [[-t, -v], [L - t, -v], [L, 0], [L - t, v], [-t, v], [0, 0]].map(([l, q]) => (turn ? [q, d - l] : [l - d, q])); w.decal(at, i, j, () => g.with({ clip }, () => g.type(kg + " kg", [0, 0], 34, { fill: look.cream, weight: 600 })), { layer: 1.3 }); };
  const d1 = Math.max(run / 2, 58), d2 = Math.max(up * 0.42, 20);
  if (run > 3) says(onSlope(W, u0 + AXLE + d1, -width / 2 - 6, y), [c, 0, n], [n, 0, -c], pull(s), run, width, d1);
  if (up > 3) says([x, y, RISE + d2], [1, 0, 0], [0, 0, -1], 40, up, LOAD, d2, true);
  if (s.lift > 0) for (const z of [RISE, RISE + LIFT * s.go]) { const q = onSlope(W, z / n); w.line([[q[0], y, z], [0, y, z]], { stroke: look.cream, width: 1.5, dash: [1, 5], alpha: 0.9 * s.lift, layer: 1.15 }).line([[0, y, z], [x + LOAD / 2 + 14, y, z]], { stroke: look.ink, width: 1.5, dash: [1, 5], alpha: s.lift, layer: 1.15 }); }
}
/** An iron safe on a cart, standing where C puts it. */
function cart(w, look, C) {
  const { g } = w, turn = [["y", (-C.tip * 180) / Math.PI]], u = [Math.cos(C.tip), 0, Math.sin(C.tip)], v = [Math.sin(C.tip), 0, -Math.cos(C.tip)], iron = look.iron, box = (x0, x1, v0, v1, y0, h, color, layer) => w.extrude({ at: C.at(0, 0, y0), axis: "y", turn, shape: [[x0, -v1], [x1, -v1], [x1, -v0], [x0, -v0]], h, color, layer });
  for (const y of [38, -54]) for (const x of [-AXLE, AXLE]) {
    const l = y > 0 ? 5 : 5.6; if (y < 0) w.paint(C.at(x, 0, y), () => g.with({ at: w.p(C.at(x + 5, 0, y)), rot: -C.tip }, () => g.ellipse([0, 1], 22, 5, { fill: look.edge, alpha: 0.35 })), { layer: 4.9 });
    w.cylinder({ at: C.at(x, R, y), axis: "y", r: R, h: 14, n: 48, color: shade(iron, -0.35), layer: l }); if (y < 0) w.cylinder({ at: C.at(x, R, y - 2), axis: "y", r: R - 4.5, h: 3, n: 40, color: look.steel, layer: l + 0.1 }).cylinder({ at: C.at(x, R, y - 5), axis: "y", r: 5, h: 4, n: 24, color: look.bronze, layer: l + 0.2 });
  }
  box(-112, 108, 34, 46, -54, 108, look.wood, 5.2);
  box(-42, 106, 46, 54, -50, 100, shade(iron, -0.12), 5.3); box(-38, 102, 54, 164, -46, 92, iron, 5.32); box(-43, 107, 164, 173, -51, 102, shade(iron, 0.08), 5.34);
  w.decal(C.at(32, 109, -46), u, v, () => {
    const gold = shade(look.bronze, 0.3), steel = look.steel, pen = { stroke: look.edge, width: 1 }, q = 8, X = 49, Z = 39;
    g.rect(-59, -48, 118, 96, { r: 4, fill: shade(iron, -0.42) }).rect(-56, -45, 112, 90, { r: 3, fill: g.linear([-56, -45], [56, 45], [[0, shade(iron, 0.2)], [0.5, iron], [1, shade(iron, -0.16)]]), ...pen });
    g.poly([[[-X, -Z], Math.PI / 2, 0], [[X, -Z], Math.PI, Math.PI / 2], [[X, Z], 1.5 * Math.PI, Math.PI], [[-X, Z], TAU, 1.5 * Math.PI]].flatMap(([c, a, b]) => range(7, (i) => polar(q, lerp(a, b, i / 6), c))), { stroke: gold, width: 1.7 });
    for (const x of [-64.5, 64.5]) for (const y of [-42, -14, 14, 42]) g.circle([x, y], 2.5, { fill: shade(iron, 0.4), ...pen, width: 0.8 });
    for (const y of [-25, 25]) g.rect(-62, y - 9, 8, 18, { r: 2, fill: steel, ...pen });
    g.circle([0, -11], 21, { fill: g.linear([-15, -26], [15, 6], [[0, shade(steel, 0.6)], [1, shade(steel, -0.18)]]), ...pen }).line(range(30, (i) => [polar(i % 5 ? 17.4 : 15, (i / 30) * TAU, [0, -11]), polar(19.6, (i / 30) * TAU, [0, -11])]), { stroke: look.edge, width: 0.9 }).circle([0, -11], 12, { fill: g.linear([-8, -19], [8, -3], [[0, shade(steel, 0.2)], [1, shade(steel, -0.45)]]), ...pen }).line([[0, -21], [0, -1]], { stroke: shade(steel, 0.8), width: 2.2 });
    g.type("40 kg", [0, 24], 21, { fill: look.cream, weight: 600 });
  }, { layer: 5.4 });
  hose(w, look, range(12, (i) => C.at(...bar((i / 11) * 142))), { r: 6.5, color: look.steel, layer: 5.7 });
  box(-114, -94, 40, 56, -10, 20, shade(iron, -0.1), 5.72);
}
