// A wooden boat cut across, seen end on. At every lean the same amount of hull is under water (floatAt), and the push acts at the middle of that part (immersed).
// The boat turns about the middle of its waterline. One unit is half a centimeter: the boat is 1.8 m wide.
import { TAU, add, along, clamp, cubic, hash, lerp, part, phase, polar, range, smooth, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { drop, floatAt, immersed, offset, round, wave } from "./parts.mjs";

const WIDE = 178, KEEL = 66, RAIL = -66, DECK = 14, MAST = 352, LOG = 118, RAD = Math.PI / 180, L = 64;
const HALF = [...cubic([0, KEEL], [WIDE * 0.42, KEEL], [WIDE * 0.8, KEEL * 0.86], [WIDE * 0.92, KEEL * 0.12], 26), ...cubic([WIDE * 0.92, KEEL * 0.12], [WIDE * 0.96, -KEEL * 0.2], [WIDE * 0.99, RAIL * 0.5], [WIDE, RAIL], 14).slice(1)];
const SKIN = [...HALF.map(([x, y]) => [-x, y]).reverse(), ...HALF.slice(1)], CAMBER = range(17, (i) => { const u = 1 - i / 8; return [WIDE * u, RAIL - DECK * (1 - u * u)]; }), SEC = [...SKIN, ...CAMBER.slice(1, -1)];
const WET = immersed(SEC, 0).area, turned = (q, a, dy = 0) => { const c = Math.cos(a), n = Math.sin(a); return q.map(([x, y]) => [x * c - y * n, x * n + y * c + dy]); };
/** For every three degrees of lean: how far the boat has to move to stay afloat, and the middle of its underwater part. */
const TABLE = range(121, (i) => { const r = turned(SEC, (i * 3 - 180) * RAD), dy = floatAt(r, WET, 0); return [dy, ...immersed(r.map(([x, y]) => [x, y + dy]), 0).center]; });
const afloat = (deg) => { const u = ((((deg + 180) % 360) + 360) % 360) / 3, i = Math.floor(u), a = TABLE[i], b = TABLE[Math.min(120, i + 1)]; return a.map((v, k) => lerp(v, b[k], u - i)); };
/** Middle of the whole weight on the boat's own center line. The load is six tenths of it, the hull and its stones the rest. */
const middle = (hi) => 0.4 * 28 - 0.6 * hi;
const weightAt = (deg, hi) => { const m = middle(hi); return [-m * Math.sin(deg * RAD), m * Math.cos(deg * RAD) + afloat(deg)[0]]; };
/** How far out the push is beyond the weight. More than zero on a lean to the right turns the boat back. */
const arm = (deg, hi) => afloat(deg)[1] - weightAt(deg, hi)[0];
const verdict = (deg, hi) => (arm(deg, hi) * Math.sign(deg) > 0 ? "the boat turns back up" : "the boat turns over");
/** The boat after it is let go, step by step. */
function rock(deg, hi, T) { let a = deg * RAD, v = 0; const dt = 1 / 120, k = 0.4 * 12000 + 0.6 * hi * hi + 6000; for (let t = 0; t < Math.min(T, 9); t += dt) { v += (-1962 * arm(a / RAD, hi) / k - 1.05 * v) * dt; a += v * dt; } return a / RAD; }
const leanOf = (s, env) => { const t = env?.since?.go ?? Infinity; return env?.hands && t < Infinity ? rock(s.lean, s.hi, t) : s.lean; };
const onBoat = (s, env, p) => { const a = leanOf(s, env); return turned([p], a * RAD, afloat(a)[0])[0]; };

export default {
  ask: "Lean a boat over and let go. Why does it come back up?",
  live: true, still: 3,
  opening: { lean: 0, hi: 101, boat: 0, log: 1, marks: 0, wet: 0, slices: 0, lines: 0, turn: 0, paths: 0 },
  frame: [-300, -220, 600, 380], tall: [-200, -240, 400, 460],
  title: { set: { lean: 25 }, frame: [-600, -400, 1010, 645], tall: [-203, -415, 406, 590], room: [0, 0, 1, 1], at: "bl" },
  beats: [
    { say: "The boat's weight pulls down at one point. The water pushes up at another, the middle of the part that is under water. They line up, so the boat rests.", at: "tl", set: { marks: 1, wet: 1 }, frame: [-366, -242, 600, 375], room: [0, 0, 1, 1], tall: [-195, -470, 390, 655] },
    { say: "Lean it over. A slice of the boat dips in on the low side, and a slice of the same size comes out on the other. So the middle of the underwater part moves to the low side.", at: "bl", set: { lean: 24, marks: 1, wet: 1, slices: 1 }, frame: [-225, -175, 450, 298], tall: [-200, -400, 400, 580] },
    { say: "Now the two don't line up. The water lifts the low side, the weight pulls down farther in, and together they turn the boat back up.", at: "bl", set: { lean: 24, marks: 1, wet: 1, lines: 1, turn: 1 }, frame: [-105, -158, 370, 272], tall: [-75, -308, 290, 420] },
    { say: "A round log has no low side. However it turns, the part under water has the same shape and the push stays right below the weight. Nothing turns it back.", at: "tr", set: { boat: -1, log: 0, marks: 1, wet: 1, lines: 1 }, frame: [-330, -170, 620, 340], tall: [-150, -330, 300, 512] },
    { say: "Slide the load up the mast and lean the boat again. The weight has moved out past the push, so the two turn the boat over instead.", at: "tl", set: { lean: 32, hi: 312, marks: 1, wet: 1, lines: 1, turn: 1 }, frame: [-440, -372, 830, 522], room: [0, 0, 1, 1], tall: [-190, -480, 420, 690] },
    { say: "Upside down, the load hangs low, and the boat is steady again.", at: "tr", size: "l", set: { lean: 180, hi: 312, marks: 1, wet: 1 }, frame: [-262, -310, 1070, 680], room: [0, 0, 1, 1], tall: [-195, -280, 390, 655] },
    { say: "A wide hull lets the push swing far out. A low load keeps the weight near the middle. While the push is farther out than the weight, it turns the boat back up.", at: "bl", set: { lean: 24, marks: 1, wet: 1, paths: 1 }, frame: [-168, -146, 385, 268], tall: [-150, -314, 300, 435] },
  ],
  play: { say: "Lean the boat by the top of its mast and let go. Then slide the load up and try again. Find the lean it can't come back from.", at: "tl", set: { lean: 38, hi: 150, marks: 1, wet: 1, lines: 1, turn: 1, paths: 0 }, frame: [-685, -380, 1080, 760], room: [0, 0.02, 1, 1], tall: [-225, -400, 450, 768] },
  handles: [
    { key: "lean", min: -178, max: 178, label: "Lean of the boat, in degrees", from: 8, value: (s, env) => { const a = leanOf(s, env), n = Math.round(Math.abs(a)); return n < 1 ? "The boat stands upright" : n > 170 ? "The boat is upside down, and steady" : `Leaning ${n} degrees to the ${a > 0 ? "right" : "left"}, and ${verdict(a, s.hi)}`; }, at: (s, env) => onBoat(s, env, [0, -MAST]) },
    { key: "hi", min: 101, max: 312, label: "Height of the load on the mast", from: 8, value: (s, env) => { const a = leanOf(s, env), n = Math.round(Math.abs(a)); return `The load is ${Math.round(s.hi / 2)} centimeters up the mast${n < 1 || n > 170 ? "" : `, and at ${n} degrees ${verdict(a, s.hi)}`}`; }, keeps: true, at: (s, env) => onBoat(s, env, [0, -s.hi]) },
  ],
  buttons: [{ name: "go", label: "Let go", from: 8, lasts: 9 }],
  strip: [1, 2, 5, 6],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, [x0, y0, x1, y1] = env.view, lean = leanOf(s, env), a = lean * RAD, [dy, bx, by] = afloat(lean), X = s.boat * 1050, W = look.water;
    // the sea, which turns into the page as it gets deeper
    const top = range(121, (i) => { const x = lerp(x0 - 10, x1 + 10, i / 120); return [x, wave(x, t, 3)]; });
    g.poly([...top, [x1 + 10, y1 + 10], [x0 - 10, y1 + 10]], { fill: g.linear([0, 0], [0, 235], [[0, shade(W, 0.14)], [0.08, W], [0.3, mix(W, look.deep, 0.72)], [0.62, mix(look.deep, look.ground, 0.62)], [1, look.ground]]) });
    for (let i = 0; i < 40; i++) { const x = lerp(-1000, 1000, hash(i, 3)), d = 9 + 60 * hash(i, 4) ** 1.5, l = 10 + 30 * hash(i, 5); g.line(range(9, (k) => [x + (k / 8 - 0.5) * 2 * l + 8 * Math.sin(t * 0.35 + i), d + 1.6 * Math.sin(k * 0.8 + t * 0.9 + i)]), { stroke: look.foam, width: 1.1, alpha: 0.34 * (1 - d / 90) }); }
    const surf = (from, to) => { const q = top.filter(([x]) => x > from && x < to); if (q.length > 1) g.line(q.map(([x, y]) => [x, y + 3.4]), { stroke: look.foam, thick: 5, alpha: 0.28, cap: "butt" }).line(q, { stroke: look.foam, thick: 2.2, cap: "butt" }); };
    surf(x0 - 10, x1 + 10);
    if (s.boat > -0.99) g.with({ at: [X, 0] }, () => {
      const here = turned(SEC, a, dy), dip = immersed(here, 0);
      g.with({ at: [0, dy], rot: a }, () => boat(g, look, s.hi, t, lean));
      // the part under water, and the slices that went in and came out
      if (s.wet > 0) g.with({ clip: turned(offsetIn, a, dy) }, () => g.poly(dip.shape, { fill: look.dye, alpha: 0.24 * s.wet }).line([[-400, 0], [400, 0]], { stroke: look.foam, width: 1.4, dash: [7, 6], alpha: 0.8 * s.wet }));
      if (s.slices > 0) { const c = Math.cos(a), n = Math.sin(a), o = [0, dy], was = (p) => (p[0] - o[0]) * -n + (p[1] - o[1]) * c, i = half(half(here, (p) => p[1]), (p) => -was(p)), u = half(half(here, (p) => -p[1]), was), k = smooth(part(s.slices, 0.3, 1)); if (i.length > 2) g.poly(i, { fill: look.dye, alpha: 0.62 * k, stroke: look.dye, width: 1.8 }); if (u.length > 2) g.poly(u, { fill: look.foam, alpha: 0.26 * k }).line([...u, u[0]], { stroke: look.foam, width: 1.8, dash: [6, 5], alpha: k }); }
      if (s.paths > 0.5) { const run = (f, c) => { const q = range(97, (i) => f(24 - i / 2)), m = q.slice(0, Math.max(2, Math.round(97 * smooth(part(s.paths, 0.5, 1))))); g.line(q.length ? m : [], { stroke: look.edge, thick: 5.5, alpha: 0.8 }).line(m, { stroke: c, thick: 3.2 }); for (const i of [48, 96]) if (m.length > i) g.circle(m[i], 3.6, { fill: c, stroke: look.edge, width: 1.1 }); }; run((d) => afloat(d).slice(1), look.dye); run((d) => weightAt(d, s.hi), look.porcelain); }
      if (s.marks > 0) pair(g, look, weightAt(lean, s.hi), [bx, by], s);
      const gap = arm(lean, s.hi), m = Math.sin(a) >= 0 ? 1 : -1; if (s.turn > 0 && Math.abs(lean) < 150) { const back = gap * m, k = clamp(Math.abs(back) / 7) * smooth(s.turn), long = clamp(Math.abs(back) / 34, 0.12, 1) * 0.62, from = (m > 0 ? 0 : Math.PI) - 0.1 * m, dir = -Math.sign(gap), R = WIDE + 38, p0 = from - dir * long * 0.4, p1 = p0 + dir * long, c = back > 0 ? look.foam : look.dye, q = (r, u) => polar(r, u, [0, dy]); g.with({ alpha: k }, () => g.poly([...range(21, (i) => q(R + lerp(2, 5, i / 20), lerp(p0, p1, i / 20))), q(R + 15, p1), q(R, p1 + dir * 0.13), q(R - 15, p1), ...range(21, (i) => q(R - lerp(5, 2, i / 20), lerp(p1, p0, i / 20)))], { fill: c, stroke: look.edge, width: 1.2 })); }
    });
    if (s.log < 0.99) g.with({ at: [s.log * 1050, SIT] }, () => {
      g.with({ rot: s.log * 7 + 0.4 }, () => log(g, look)); const c = immersed(DISC, -SIT);
      if (s.wet > 0) g.with({ clip: range(80, (i) => polar(LOG - 13, (i / 80) * TAU)) }, () => g.poly(c.shape, { fill: look.dye, alpha: 0.3 * s.wet }).line([[-200, -SIT], [200, -SIT]], { stroke: look.foam, width: 1.4, dash: [7, 6], alpha: 0.8 * s.wet }));
      if (s.marks > 0) pair(g, look, [0, 0], c.center, s);
    });
  },
  notes: {
    answer: "When a boat leans, more of its hull goes under on the low side, so the water's push moves to that side. The weight stays closer to the middle. The push lifts the low side and turns the boat up again. A wide hull helps, and so does a low load, because both keep the push farther out than the weight. This power to right itself is called stability.",
    meet: [
      ["Standing up in a canoe", "Standing lifts the middle of the weight, and a canoe is so narrow that the push can't move far enough to catch it. In rough water paddlers kneel."],
      ["Catamarans", "Two thin hulls far apart make a very wide boat. Lean it a little, and nearly all of the push moves over to the low hull."],
      ["Container ships", "The heaviest boxes go near the bottom. Tanks low in the hull are filled with sea water when there is too little cargo to keep the weight down."],
      ["Sailing boats", "The wind leans on the sails all day long. Many boats carry a heavy keel of lead or iron far below the water, so the weight can pull them back even from a very steep lean."],
    ],
    number: ["1,300 m", "How far the warship Vasa sailed on her first trip, in Stockholm in 1628, before a gust leaned her over and she sank. Too much of her weight was too high."],
    wrong: ["A boat comes back up because its weight is at the very bottom, like a toy that can't be knocked over.", "In most boats the middle of the weight is higher than the middle of the underwater part. The wide hull does the work, by moving the push to the low side."],
    about: { name: "Ship stability", wiki: "https://en.wikipedia.org/wiki/Ship_stability" }, see: ["water/hull", "water/buoyancy", "motion/center-of-mass", "mechanics/leverage"],
  },
};

const DISC = range(96, (i) => polar(LOG, (i / 96) * TAU)), SIT = floatAt(DISC, 0.62 * Math.PI * LOG * LOG, 0);
/** The part of an outline where f is above zero. */
const half = (q, f) => { const r = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], u = f(a), v = f(b); if (u >= 0) r.push(a); if (u >= 0 !== v >= 0) r.push([lerp(a[0], b[0], u / (u - v)), lerp(a[1], b[1], u / (u - v))]); }); return r; };
/** The pull of the weight and the push of the water. They are equally strong, so the arrows are equally long. */
function pair(g, look, G, B, s) {
  const a = smooth(s.marks), one = (p, q, c) => g.arrow(p, q, { stroke: c, thick: 10, alpha: a }), k = smooth(s.lines);
  if (k > 0) g.line([[G[0], G[1] - 10], [G[0], lerp(G[1], 150, k)]], { stroke: look.porcelain, width: 1.6, dash: [3, 5], alpha: k }).line([[B[0], B[1] + 60], [B[0], lerp(B[1] + 60, Math.min(G[1] - 34, -92), k)]], { stroke: look.dye, width: 1.8, dash: [3, 5], alpha: k });
  one(G, [G[0], G[1] + L], look.porcelain); one([B[0], B[1] + L + 11], [B[0], B[1] + 11], look.dye);
  g.with({ at: G, alpha: a }, () => { g.circle([0, 0], 10, { fill: look.porcelain, stroke: look.edge, width: 1.6 }); g.wedge([0, 0], 8.6, 0, Math.PI / 2, { fill: look.edge }).wedge([0, 0], 8.6, Math.PI, 1.5 * Math.PI, { fill: look.edge }); });
  drop(g, look, B, 9.5, { alpha: a, glow: 0.8 });
}

// ---- the boat, plank by plank
const pick = (d) => { const a = offset(SKIN, d), b = offset(SKIN, -d); return a[SKIN.length >> 1][1] < b[SKIN.length >> 1][1] ? a : b; };
const offsetIn = [...pick(7), ...CAMBER.slice(1, -1).map(([x, y]) => [x * 0.95, y + 6])], RIB = pick(8), OUTER = offset(SKIN, pick(1)[SKIN.length >> 1][1] === offset(SKIN, 1)[SKIN.length >> 1][1] ? -5 : 5).slice(3, -3);
function boat(g, look, hi, t, lean) {
  const T = look.timber, E = look.edge, N = 7, beam = CAMBER.map(([x, y]) => [x * 0.93, y + 13]);
  g.poly(SEC, { fill: g.linear([0, RAIL - 14], [0, KEEL], [[0, mix(look.ground, E, 0.35)], [1, mix(look.ground, E, 0.8)]]) });
  // stones in the bottom, to keep the weight low
  for (let i = 0; i < 15; i++) { const u = i / 14 - 0.5, x = u * 176 + 5 * hash(i, 2), r = 9 + 5 * hash(i, 4), y = KEEL - 24 - 9 * hash(i, 6) - Math.abs(u) * 10, c = shade(look.iron, -0.28 + 0.3 * hash(i, 8)); g.ellipse([x, y], r * 1.15, r * 0.82, { fill: g.linear([x - r, y - r], [x + r, y + r], [[0, shade(c, 0.35)], [0.5, c], [1, shade(c, -0.4)]]), stroke: E, width: 1.1 }, hash(i, 9) - 0.5); }
  // the rib, cut to fit the planks, the beam under the deck, the mast standing on the keel
  g.line(OUTER, { stroke: shade(T, -0.42), thick: 15, cap: "butt" });
  g.line(RIB, { stroke: E, thick: 19 }).line(RIB, { stroke: shade(T, -0.16), thick: 16.6 }).line(pick(14), { stroke: shade(T, 0.18), thick: 2, alpha: 0.7 });
  g.line(beam, { stroke: E, thick: 15, cap: "butt" }).line(beam, { stroke: shade(T, -0.1), thick: 12.6, cap: "butt" }).line(beam.map(([x, y]) => [x, y - 4]), { stroke: shade(T, 0.25), thick: 1.8, alpha: 0.7 });
  const wood = round(g, [-8, 0], [8, 0], mix(T, look.porcelain, 0.3)); g.poly([[-8, KEEL - 22], [-8, -MAST + 60], [-5.5, -MAST], [5.5, -MAST], [8, -MAST + 60], [8, KEEL - 22]], { fill: wood, stroke: E, width: 1.4 });
  g.rect(-24, KEEL - 25, 48, 17, { r: 2, fill: shade(T, -0.06), stroke: E, width: 1.3 }).line([[-20, KEEL - 20], [20, KEEL - 19]], { stroke: shade(T, 0.3), width: 0.9, alpha: 0.7 });
  g.poly([[-9, KEEL - 4], [9, KEEL - 4], [7, KEEL + 24], [-7, KEEL + 24]], { fill: g.linear([-9, 0], [9, 0], [[0, shade(T, 0.12)], [1, shade(T, -0.4)]]), stroke: E, width: 1.5 });
  // the planks: each one laps over the outside of the plank below it
  for (const m of [-1, 1]) for (let i = 0; i < N; i++) {
    const at = (u, d) => { const { p, dir } = along(HALF, clamp(u)), n = unit([-dir[1], dir[0]]); return [m * (p[0] + n[0] * d), p[1] + n[1] * d]; }, u0 = i / N + (i ? -0.022 : 0.02), u1 = (i + 1) / N + (i === N - 1 ? 0 : 0.022), q = range(9, (j) => { const u = lerp(u0, u1, j / 8); return [u, lerp(i ? 8 : 0, 0, j / 8)]; }), k = m < 0 ? 0.16 - i * 0.012 : -0.08 - (N - i) * 0.022;
    g.poly([...q.map(([u, d]) => at(u, d + 8.4)), ...q.map(([u, d]) => at(u, d - 0.5)).reverse()], { fill: shade(T, k + (i % 2 ? 0.05 : 0)), stroke: E, width: 1.4 }); g.line(q.slice(1, 8).map(([u, d]) => at(u, d + 6)), { stroke: shade(T, m < 0 ? 0.42 : 0.06), width: 0.9, alpha: 0.7 });
    if (i) { const u = i / N; g.line([at(u, 0.5), at(u, 15.6)], { stroke: E, thick: 2.6 }).line([at(u, 0.5), at(u, 15.6)], { stroke: shade(look.brass, 0.1), thick: 1.5 }).line([at(u - 0.007, 16), at(u + 0.007, 16)], { stroke: look.brass, thick: 2.2 }); }
  }
  // the deck, its boards seen from their ends, and the rails
  for (let i = 0; i < 22; i++) { const f = (v) => { const u = v / 11 - 1; return [WIDE * u, RAIL - DECK * (1 - u * u)]; }, a = f(i), b = f(i + 1); if (i === 10 || i === 11) { const cut = i === 10 ? [f(10), [-9, b[1]]] : [[9, a[1]], f(12)]; g.poly([add(cut[0], [0, 5]), add(cut[1], [0, 5]), add(cut[1], [0, -4]), add(cut[0], [0, -4])], { fill: shade(T, 0.12), stroke: E, width: 1.2 }); continue; } g.poly([add(a, [0, 5]), add(b, [0, 5]), add(b, [0, -4]), add(a, [0, -4])], { fill: shade(T, 0.2 + 0.12 * (hash(i, 7) - 0.5)), stroke: E, width: 1.2 }); }
  for (const m of [-1, 1]) g.rect(m * WIDE - 10, RAIL - 15, 20, 17, { r: 3, fill: shade(T, m < 0 ? 0.28 : -0.12), stroke: E, width: 1.5 });
  // the load, hauled up by a line, and a flag
  g.line([[-12, RAIL - 16], [-12, -hi]], { stroke: E, thick: 2.6 }).line([[-12, -hi], [-3, -MAST + 14]], { stroke: E, thick: 4 }).line([[-12, -hi], [-3, -MAST + 14]], { stroke: look.porcelain, thick: 2.2 }).line([[-12, RAIL - 16], [-12, -hi]], { stroke: look.porcelain, thick: 1.6 });
  const wind = (u) => [-8 - 62 * u, -MAST + 22 + 5 * Math.sin(u * 5 - t * 3) * u]; g.poly([...range(13, (i) => add(wind(i / 12), [0, -15 * (1 - i / 12)])), ...range(13, (i) => add(wind(1 - i / 12), [0, 15 * (i / 12)]))], { fill: look.porcelain, stroke: E, width: 1.3 });
  g.circle([0, -MAST], 9, { fill: g.radial([0, -MAST], 10, [[0, shade(look.brass, 0.5)], [0.6, look.brass], [1, shade(look.brass, -0.4)]], [-3, -MAST - 4]), stroke: E, width: 1.4 });
  const I = look.iron; g.poly([[-22, -hi - 13], [-15, -hi - 20], [15, -hi - 20], [22, -hi - 13], [22, -hi + 13], [15, -hi + 20], [-15, -hi + 20], [-22, -hi + 13]], { fill: round(g, [-22, 0], [22, 0], I), stroke: E, width: 1.7 }).line([[[-22, -hi - 12], [22, -hi - 12]], [[-22, -hi + 12], [22, -hi + 12]]], { stroke: E, width: 1, alpha: 0.6 });
}
function log(g, look) {
  const T = look.timber, E = look.edge, edge = (r, k, i, n = 90) => polar(r * (1 + k * (0.5 * Math.sin((i / n) * TAU * 3 + r) + 0.5 * Math.sin((i / n) * TAU * 5 + 1 + r * 0.02))), (i / n) * TAU, [(1 - r / LOG) * 13, -(1 - r / LOG) * 9]);
  const bark = range(144, (i) => polar(LOG - (i % 6 === 0 ? 4.5 : 0) - 2.2 * hash(i, 1), (i / 144) * TAU)); g.poly(bark, { fill: shade(T, -0.52), stroke: E, width: 1.8 });
  g.poly(range(90, (i) => edge(LOG - 11, 0.008, i)), { fill: g.linear([-80, -80], [80, 80], [[0, shade(T, 0.36)], [1, shade(T, 0.06)]]), stroke: E, width: 1.2 }).poly(range(90, (i) => edge(70, 0.02, i)), { fill: shade(T, -0.1), alpha: 0.75 });
  for (let r = 6, j = 0; r < LOG - 13; r += 3.2 + 3.4 * hash(j++, 5)) { const q = range(91, (i) => edge(r, 0.016, i)); g.line(q, { stroke: shade(T, -0.5), width: 0.9 + 0.7 * hash(j, 6), alpha: 0.62 }); }
  for (const [d, r0, r1, wd] of [[0.6, 10, 92, 3.4], [2.9, 22, 104, 2.6], [4.5, 48, 105, 3]]) g.poly([edge(r0, 0, (d / TAU) * 90), polar(r1, d + (wd / r1) * 0.5), polar(r1, d - (wd / r1) * 0.5)], { fill: E, alpha: 0.85 });
}
