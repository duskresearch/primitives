import { TAU, clamp, hash, lerp, mod, part, polar, range, smoother } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { crank, floor, push, pushOn, shaft, stand } from "./parts.mjs";

// A toy sea. Eleven cams on one shaft, and on each a rod with a block of water on top. The rods end in a point, so the height of a rod is exactly the distance
// from the shaft to the part of the edge that is on top. The shaft turns counterclockwise, so paper pulled along with the top edge runs to the left and time reads left to right.
const N = 11, STEP = 84, THICK = 26, BASE = 80, ROD = 138, GUIDE = BASE + 116, LIFT = 70, BAR = 6, WIDTH = 2.1, DROP = 1.35, SPEED = 1.15, LAG = -TAU / 8, FALL = 0.2;
const egg = (u) => { u = Math.abs(mod(u + Math.PI, TAU) - Math.PI); return u < WIDTH ? 0.5 + 0.5 * Math.cos((Math.PI * u) / WIDTH) : 0; };
const snail = (u) => mod(u - DROP, TAU) / TAU;                                   // one long even climb, then a cliff
export const edge = (s, u) => BASE + s.lift * lerp(egg(u), snail(u), s.snail);
/** How far the rod stands above its lowest place when the cam has turned by a. After a cliff it falls, and gravity takes a moment. */
const climbed = (a) => { const past = mod(-Math.PI / 2 - a - DROP, TAU); return Math.max(past / TAU, 1 - (past / FALL) ** 2); };
export const rise = (s, a) => s.lift * lerp(egg(-Math.PI / 2 - a), climbed(a), s.snail);
const outline = (s, a) => { const cut = s.snail > 0.001, n = 120; return range(n + 1, (i) => { const u = DROP + 1e-4 + ((TAU - 2e-4) * i) / n; return polar(edge(s, u), u + a); }).slice(0, cut ? n + 1 : n); };

const chord = (v, a, r) => { const c = Math.cos(a), q = Math.sin(a), k = Math.sqrt(Math.max(0, r * r - v * v)); return (t) => [t * k * c - v * q, t * k * q + v * c]; };

/** One cam, cut from pale board. Its marks are lines from the round part out to the edge, every 15 degrees. */
function cam(w, look, s, y, a, layer, marks = 0) {
  const { g } = w, c = look.cream, shape = outline(s, a), line = shade(c, -0.42), bars = range(24, (k) => (k * TAU) / 24).filter((u) => edge(s, u) > BASE + 0.8);
  w.extrude({ at: [0, y, 0], axis: "y", shape, h: THICK, smooth: true, color: c, side: shade(c, -0.1), top: shade(c, -0.05), layer });
  w.decal([0, y, 0], [1, 0, 0], [0, 0, -1], () => {
    g.line(range(11, (i) => { const at = chord((i - 5) * 12.5, a + 0.5, BASE - 9), m = hash(i, 3) * 1.1 - 0.5; return [[at(-1), at(m - 0.12)], [at(m + 0.1), at(1)]]; }).flat(), { stroke: line, width: 0.8, alpha: 0.6 });
    if (marks < 0.01) return; g.circle([0, 0], BASE, { stroke: look.edge, width: 1.2, dash: [5, 4], alpha: marks });
    g.line(bars.map((u) => [polar(BASE, u + a), polar(lerp(BASE, edge(s, u), marks), u + a)]), { stroke: look.iron, thick: BAR, cap: "butt" }); // the marks grow out from the round part
  }, { layer: layer + 0.02 });
  w.cylinder({ at: [0, y - 9, 0], axis: "y", r: 30, h: 9, n: 40, color: look.bronze, layer: layer + 0.04 }).cylinder({ at: [0, y - 13, 0], axis: "y", r: 17, h: 4, n: 32, color: look.steel, layer: layer + 0.05 });
  w.decal([0, y - 13, 0], [1, 0, 0], [0, 0, -1], () => { const q = (r, v) => { const c = Math.cos(a), k = Math.sin(a); return [r * c - v * k, r * k + v * c]; }; g.poly([q(9, -4), q(23, -4), q(23, 4), q(9, 4)], { fill: shade(look.steel, -0.45), stroke: look.edge, width: 1 }).circle([0, 0], 3, { fill: look.edge }); }, { layer: layer + 0.06 });
}
/** The rod, a steel bar with a wooden point that rests on the cam. Below the guide board, then above it. */
function under(w, look, y, z, layer) { const c = y + THICK / 2; w.lathe({ at: [0, c, z], profile: [[0.6, 0], [3, 4], [10, 17], [10, 25]], n: 24, color: look.bronze, layer }).cylinder({ at: [0, c, z + 25], r: 7, h: GUIDE - z - 25, n: 20, color: look.steel, layer }); }
const over = (w, look, y, z, layer) => w.cylinder({ at: [0, y + THICK / 2, GUIDE + 14], r: 7, h: Math.max(1, z - GUIDE - 14), n: 20, color: look.steel, layer });

/** Paper that slides away to the left behind the rod. The line on it was drawn by the rod. The bars are the marks from the cam, each where its turn came. */
function paper(w, look, s, a, per, slide) {
  const { g } = w, far = 1500, zero = BASE + ROD, back = 74, top = -LIFT - 34, foot = 34;
  w.decal([-slide, THICK + 8, zero], [1, 0, 0], [0, 0, -1], () => {
    g.poly([[back, top], [-far, top], [-far, foot], [back, foot]], { fill: look.cream, stroke: look.edge, width: 1.3 });
    g.line([[back, 0], [-far, 0]], { stroke: look.edge, width: 1.2, dash: [5, 4] });
    const bars = []; for (let k = 0; k < 24; k++) { const u = (k * TAU) / 24, h = edge(s, u) - BASE; if (h > 0.8) for (let x = (mod(-Math.PI / 2 - a - u, TAU) / TAU) * per; x < far; x += per) bars.push([[-x, 0], [-x, -h]]); }
    g.line(bars, { stroke: look.iron, thick: per / 55, cap: "butt" }).line(range(far / 4, (i) => [-i * 4, -rise(s, a + (i * 4 * TAU) / per)]), { stroke: look.edge, width: 2.4 });
  });
}
const SEA = { x: 128, y: STEP - 8, h: 84, cap: 11 };
function block(w, look, y, z, layer, up = 0) {
  const c = y + THICK / 2; over(w, look, y, z, layer - 0.01); if (up < 990) w.box({ at: [0, c, z + up], size: [SEA.x, SEA.y, SEA.h], color: look.iron, layer }).box({ at: [0, c, z + up + SEA.h], size: [SEA.x + 6, SEA.y + 3, SEA.cap], color: look.cream, layer: layer + 0.01 });
}
/** A toy boat cut from a plank, resting on whichever blocks are highest under it. */
const KEEL = [[-104, 40], [-78, 14], [-44, 3], [0, 0], [44, 3], [78, 12], [100, 32]], keel = (y) => { for (let i = 1; i < KEEL.length; i++) if (y <= KEEL[i][0]) { const [a, b] = [KEEL[i - 1], KEEL[i]]; return lerp(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0]))); } return 40; };
function boat(w, look, tops, y0, tilt, layer, up) {
  const z = up + Math.max(...tops.flatMap(({ y, z }) => [-1, 0, 1].map((k) => { const d = y + (k * SEA.y) / 2 - y0; return Math.abs(d) > 100 ? -1e3 : z - keel(d) - Math.tan(tilt) * d; }))), deg = (tilt * 180) / Math.PI, c = Math.cos(tilt), q = Math.sin(tilt), at = (y, h, x = 0) => [x, y0 + y * c - h * q, z + y * q + h * c];
  const deck = [[100, 40], [60, 33], [0, 29], [-60, 38], [-112, 56]], hull = [...KEEL, ...deck], solid = (shape, x, h, color, l) => w.extrude({ at: [x, y0, z], axis: "x", turn: [["x", deg]], shape: shape.map(([y, h]) => [-h, y]), h, color, layer: layer + l });
  solid(hull, -24, 48, look.wood, 0); solid([[62, 32], [62, 62], [22, 62], [22, 29]], -15, 30, look.cream, 0.01);
  w.cylinder({ at: at(-8, 28), turn: [["x", deg]], r: 3.4, h: 158, n: 14, color: look.steel, layer: layer + 0.02 });
  const sail = (pts, col, l) => w.face(pts.map(([y, h]) => at(y, h, 0)), { color: col, layer: layer + l });
  sail([[-2, 178], [-2, 50], ...range(9, (i) => [lerp(84, 0, (i / 8) ** 1.5), lerp(52, 178, i / 8)])], look.cream, 0.03); sail([[-14, 164], [-14, 52], [-98, 60]], shade(look.cream, -0.1), 0.03);
  sail([[-8, 186], [-8, 206], [26, 196]], look.bronze, 0.04);
}

const mid = (env) => (env.tall ? 3.5 : 5.5); // the cam the boat floats over. A phone shows the near end of the row, so there it floats closer
const lookAt = (g, s) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
/** Where the shaft has turned to. On the last screen it settles where the reader left it. */
function turned(s, env) {
  const live = -SPEED * env.t - s.off, k = env.hands ? smoother(part(s.mine, 0.5, 1)) : 0; if (k < 0.001) return live; if (k > 0.999) return s.turn;
  return Math.atan2(lerp(Math.sin(live), Math.sin(s.turn), k), lerp(Math.cos(live), Math.cos(s.turn), k));
}

export default {
  ask: "How can something that only spins make something else rise and fall?",
  live: true, still: 0.5, thumb: 0, strip: [0, 3, 5, 7],
  opening: { yaw: 47, pitch: 17, row: 1, all: 1, base: 1, arm: 1, ship: 1, lift: LIFT, snail: 0, off: 0, marks: 0, paper: 0, force: 0, turn: -1.9, mine: 0 },
  frame: [-700, -660, 960, 880], tall: [-420, -660, 560, 960],
  title: { room: [0.368, 0.04, 1.092, 0.91], frame: [-650, -650, 860, 830], tallRoom: [0, 0.06, 1, 0.8], tall: [-345, -600, 465, 790] },
  beats: [
    { say: "Turn the crank, and a row of odd-shaped wheels turns with it. Each one lifts and lowers its own piece of the sea.", at: "tr", set: {}, room: [0, 0.08, 1, 1.04], frame: [-740, -606, 1100, 660], tall: [-420, -660, 540, 900] },
    { say: "Make every wheel round, and the sea goes flat. The edge of a round wheel is the same distance from the middle all the way around, so the rod resting on it stays still.", at: "r", room: [0, 0.09, 0.66, 1], set: { yaw: 27, pitch: 13, lift: 0, all: 0 }, frame: [-425, -612, 620, 740], tallRoom: [0, 0.07, 1, 0.86], tall: [-330, -560, 480, 800] },
    { say: "Give the first wheel a bump. As the bump comes around, it pushes the rod up. As it leaves, the rod sinks back. A wheel shaped like this is called a cam.", at: "l", room: [0.34, 0.15, 1, 1], set: { yaw: -38, pitch: 10, all: 0, arm: 0, ship: 0 }, frame: [-165, -385, 640, 525], tallRoom: [0, 0.07, 1, 0.84], tall: [-170, -430, 350, 620] },
    { say: "Mark how far the bump sticks out all the way around, and lay the marks side by side on a moving strip of paper. They fit under the line the rod draws, so the edge is that line, bent around a wheel.", at: "l", room: [0, 0.14, 1, 1.02], set: { yaw: -8, pitch: 9, row: 0, all: 0, base: 0, arm: 0, ship: 0, marks: 1, paper: 1 }, frame: [-590, -330, 780, 500], tallRoom: [0, 0.07, 1, 0.84], tall: [-180, -345, 340, 520] },
    { say: "Change the edge, and you change the movement.", size: "l", at: "l", room: [0, 0.14, 1, 1.02], set: { yaw: -8, pitch: 9, row: 0, base: 0, arm: 0, ship: 0, marks: 1, paper: 1, snail: 1, off: 3 } },
    { say: "This edge is a ramp wrapped around the wheel, so the rod climbs slowly, then drops. A long, light push on the cam becomes a short, strong push under the rod.", at: "r", set: { yaw: 15, pitch: 12, row: 0, arm: 0, ship: 0, snail: 1, force: 1, off: 2.6 }, room: [0, 0.1, 0.66, 1], frame: [-215, -388, 430, 566], tallRoom: [0, 0.07, 1, 0.86], tall: [-158, -390, 316, 550] },
    { say: "A cam's edge is near the middle in one place and far out in another, so as it spins, the rod rises and falls. Turn each cam a little farther than the last, and a wave runs down the row.", at: "tl", set: { yaw: -58, pitch: 14, ship: 2 }, room: [0, 0.17, 1, 1], frame: [-150, -640, 980, 660], tallRoom: [0, 0.24, 1, 1], tall: [-150, -640, 560, 860] },
  ],
  play: { say: "Drag the tip of the first cam. Pull it out for a storm, push it in for a calm. Then turn it until the boat rides the top of a wave.", at: "l", set: { yaw: -36, pitch: 17, ship: 2, mine: 1 }, room: [0.33, 0.06, 1, 1], frame: [-215, -660, 850, 860], tallRoom: [0, 0.06, 1, 0.86], tall: [-200, -640, 480, 860] },
  handles: [{ keys: ["turn", "lift"], ranges: [[-25, 25], [6, 88]], label: ["Turn of the shaft", "Height of the bump"], from: 8,
    value: (s, env) => { const k = rise(s, s.turn + mid(env) * LAG) / s.lift; return `The sea is ${s.lift < 25 ? "almost flat" : s.lift < 65 ? "choppy" : "stormy"}, and the boat ${k > 0.85 ? "rides the top of a wave" : k < 0.15 ? "sits between two waves" : "is partway up a wave"}`; },
    at: (s, env) => { const a = turned(s, env), r = BASE + s.lift - 8; return lookAt(null, s).p([r * Math.cos(a), -2, -r * Math.sin(a)]); },
    drag: (p, s) => { const w = lookAt(null, s), o = w.p([0, -2, 0]), u = w.p([1, -2, 0]), v = w.p([0, -2, -1]), a = u[0] - o[0], b = u[1] - o[1], c = v[0] - o[0], d = v[1] - o[1], k = a * d - b * c, x = ((p[0] - o[0]) * d - (p[1] - o[1]) * c) / k, y = ((p[1] - o[1]) * a - (p[0] - o[0]) * b) / k; return { turn: s.turn + mod(Math.atan2(y, x) - s.turn + Math.PI, TAU) - Math.PI, lift: Math.hypot(x, y) - BASE + 8 }; } }],
  draw(g, s, env) {
    // One cam fans out into the whole row: both the gap between them and the turn from one to the next grow from nothing.
    const { look } = env, q = s.row, o = { ...s, lift: s.lift * s.all }, a = turned(s, env), gap = STEP * q, lag = LAG * q, end = (N - 1) * gap, low = BASE + ROD, h = range(N, (i) => rise(i ? o : s, a + i * lag));
    const gone = (k, from) => 1 - smoother(part(k, from, 1)), sink = -1100 * gone(s.base, 0), reach = 2400 * gone(s.arm, 0.5), off = 1000 * smoother(part(s.paper, 0, 0.7));
    const group = (alpha, draw) => { if (alpha < 0.01) return; const w = lookAt(g, s); draw(w); if (alpha < 1) g.with({ alpha }, () => w.done()); else w.done(); };
    const axle = (w, i) => shaft(w, look, { at: [0, i * gap + THICK, 0], r: 17, length: i === N - 1 ? 66 : Math.max(4, gap - THICK), layer: -i - 0.95, creases: [] });
    // a stand carries the shaft, and a post on top of it carries the guide board
    const post = (w, y) => stand(w.box({ at: [0, y + 14, sink + 30], size: [22, 24, GUIDE - 30], color: look.iron, layer: -0.5 }), look, { at: [0, y, sink], r: 20, h: 172, depth: 28 }), first = lerp(34, 44, q);
    group(+(sink > -1099), (w) => { floor(w, look, { x: [-190, 190], y: [-70, end + 130], z: sink - 172, layer: -1, planks: 4 }); post(w, end + first); });
    if (q > 5e-4) group(1, (w) => { for (let i = N - 1; i > 0; i--) { axle(w, i); cam(w, look, o, i * gap, a + i * lag, -i); under(w, look, i * gap, BASE + h[i], -i + 0.1); } axle(w, 0); });
    group(+(sink > -1099), (w) => post(w, first));
    group(+(s.paper > 0.001), (w) => paper(w, look, s, a, env.tall ? 190 : 330, 1000 * (1 - smoother(part(s.paper, 0.25, 1)))));
    group(1, (w) => {
      cam(w, look, s, 0, a, 0, s.marks); under(w, look, 0, BASE + h[0], 0.1);
      floor(w, look, { x: [-52, 52], y: [-22, end + THICK + 22 + 38 * q], z: GUIDE + 14, h: 14, planks: 2, layer: 1 });
    });
    if (q > 5e-4) group(1, (w) => {
      for (let i = N - 1; i > 0; i--) block(w, look, i * gap, low + h[i], (N - i) * 0.1, off);
      const j = mid(env), wave = (k) => rise(o, a + k * lag), tops = h.slice(1).map((v, i) => ({ y: (i + 1) * gap + THICK / 2, z: low + v + SEA.h + SEA.cap }));
      boat(w, look, tops, j * gap + THICK / 2, Math.atan((wave(j + 0.8) - wave(j - 0.8)) / (1.6 * STEP)), 0.05 + (N - Math.ceil(j - 1.5)) * 0.1, 900 * gone(s.ship, 0.3));
    });
    // For the paper the block of sea is lifted off its rod. The bronze pen was inside it.
    group(1, (w) => { if (off > 0) w.cylinder({ at: [0, -6, low + h[0] + 14 * (1 - part(s.paper, 0.2, 0.7))], axis: "y", r: 10, h: THICK + 12, n: 28, color: look.bronze, layer: -0.005 }); block(w, look, 0, low + h[0], 0, off); });
    group(+(s.force > 0.001), (w) => {
      const past = TAU * climbed(a) * smoother(s.force), up = (s.lift * past) / TAU, wide = 46, R = 56; // the same work twice: around the cam, and up under the block
      if (up < 1) return; pushOn(w, look, [0, -1, 0], { at: [0, 0], r: R, a0: -Math.PI / 2, a1: -Math.PI / 2 - past, width: (wide * s.lift) / (TAU * R), layer: 1 });
      w.decal([0, -4, low], [1, 0, 0], [0, 0, -1], () => { const d = (SEA.x / 2 + 34) * smoother(s.force); g.line([[-d, 0], [d, 0]], { stroke: look.edge, width: 1.2, dash: [5, 4] }); push(g, look, { from: [0, 0], to: [0, -up], width: wide }); }, { layer: 2 });
    });
    group(+(reach < 2399), (w) => crank(w, look, { at: [0, -40 - reach, 0], r: 112, angle: a + 0.9, bore: 17, layer: 5 }).cylinder({ at: [0, -40 - reach, 0], axis: "y", r: 14, h: 30, n: 28, color: look.steel, layer: 4 }));
  },
  notes: {
    answer: "With a wheel whose edge is farther from its shaft in some places than in others. Such a wheel is called a cam, and a rod rests on it. Where the edge sticks out, the rod is pushed up. Where the edge comes in, the rod sinks. The shape of the edge decides how the rod moves.",
    meet: [
      ["Car engines", "A turning shaft lined with cams opens and closes the valves that let air in and burned gas out."],
      ["Sewing machines", "In many older machines a cam swings the needle from side to side. A different cam makes a different stitch."],
      ["Old water mills", "Bumps on a shaft turned by the water wheel lifted heavy hammers and let them fall, to pound iron or cloth."],
      ["Wooden toys", "Turn the handle and a bird pecks or a horse gallops. Under the floor, cams push on rods."],
    ],
    number: ["1 in 2", "In most car engines the camshaft turns once for every two turns of the engine. Each valve opens once in that time, so its cam needs one bump."],
    wrong: ["The cam pulls the rod down again.", "A cam like this one can only push. Weight or a spring brings the rod back. If the cam turns too fast, the rod can't follow and leaves the edge."],
    about: { name: "Cam (mechanism)", wiki: "https://en.wikipedia.org/wiki/Cam_(mechanism)" }, see: ["mechanics/crank"],
  },
};
