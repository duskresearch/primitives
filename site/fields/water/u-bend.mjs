import { TAU, along, clamp, cubic, hash, length, lerp, part, phase, polar, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { bend, collar, drop, earth, floor, jet, offset, pan, pipe, smell, splash, tube, turned, wall, water } from "./parts.mjs";

// One unit is close to a millimeter in the trap. Around it stands a whole house, built a little low so that its drains stay big enough to read.
const BORE = 44, TRAP = bend([[0, -150], [0, 150], [130, 150], [130, 20], [374, 26.4]], 65, 36), EDGE = 43, DIP = 128, EMPTY = 169; // EDGE: the lip the water has to climb. DIP: the lowest point of the inside of the bend
const SHELL = bend([[0, -150], [0, 150], [130, 150], [130, 20], [300, 24.5]], 65, 40);
const lip = TRAP.findIndex((p, i) => i > 20 && p[0] > 196), cut = (length(TRAP.slice(0, lip)) + 10) / length(TRAP), AFTER = TRAP.slice(lip - 3);
const STACK = 400, UP = -750, GROUND = 250, UPPER = -500, ROOF = -1165, VENT = -1455, WEST = -1000, SEWER = [STACK, 600], SR = 160, LOW = 668;
const WAY = [...TRAP.map(([x, y], i) => [x, i > 20 ? y + 12 * part(x, 172, 222) : y]), [STACK, 44], [STACK, LOW]], far = (f) => length(WAY.slice(0, WAY.findIndex(f) + 1)), REST = far((p, i) => p[1] > 140 && p[0] > 86), WAIT = far((p, i) => i > 20 && p[0] > 129 && p[1] < 70), OVER = far((p) => p[0] > 190) + 66, GONE = length(WAY);
const BOWL = through([[-226, -296], [-221, -238], [-160, -176], [0, -154], [160, -176], [221, -238], [226, -296]], 9);
const surface = (y) => [y <= 85 ? 0 : 65 - Math.sqrt(Math.max(0, 65 * 65 - (Math.min(y, 150) - 85) ** 2)), y];

export default {
  ask: "Why is there a bend in the pipe under every sink?",
  live: true, still: 3,
  opening: { off: 0, d: REST, run: 0, level: EDGE, line: 0, smell: 0 },
  frame: [-260, -470, 640, 690], tall: [-250, -470, 560, 690],
  title: { set: {}, frame: [-250, -186, 560, 390], tall: [-70, -190, 330, 390], at: "bl", room: [0.13, 0.02, 1, 0.98] },
  beats: [
    { say: "The pipe under a sink drops, turns back up, and only then leaves through the wall.", at: "l", set: {} },
    { say: "Take the front off. The faucet has been shut all night, and there is still water in the bend.", at: "l", set: { off: 1 }, frame: [-70, -60, 370, 262], tall: [-62, -70, 330, 290] },
    { say: "The only way out is over this edge. The water stands equally high on both sides, so nothing pushes it over, and it stays.", at: "tr", set: { off: 1, d: WAIT, line: 1 }, frame: [-66, -102, 356, 232], tall: [-36, -80, 246, 290], room: [0, 0, 1, 1] },
    { say: "Run the faucet. New water pushes the old water over the edge. When it stops, the bend is still full.", at: "l", set: { off: 1, d: OVER, run: 1 }, frame: [-250, -470, 640, 690], tall: [-250, -470, 560, 690] },
    { say: "A smell climbs from the sewer to every drain in the house.", at: "r", size: "l", set: { off: 1, d: GONE, smell: 1 }, frame: [-520, -1440, 1800, 2190], tall: [-190, -1190, 1130, 2010] },
    { say: "Every drain has a bend with water in it. The smell gets that far and stops. To come through, it would have to push the water down and around the bend. It's too weak for that, so it leaves through the roof.", at: "l", set: { off: 1, d: GONE, smell: 1 }, frame: [-50, -150, 520, 350], tall: [-48, -130, 505, 390] },
  ],
  play: { say: "A sink nobody uses dries out. Drag the water down until the smell gets through. Then run the faucet.", at: "l", set: { off: 1, d: GONE, smell: 1, level: 84 }, frame: [-250, -508, 680, 690], tall: [-240, -430, 660, 720], buttons: "left" },
  buttons: [{ name: "tap", label: "Run the faucet", from: 7, lasts: 4, set: { level: EDGE } }],
  handles: [{ key: "level", min: EDGE, max: EMPTY, label: "Water left in the bend", from: 7, value: (s) => (s.level >= EMPTY - 2 ? "The bend is dry, and the smell gets through" : s.level > DIP ? "The water is too low to fill the bend, and the smell gets through" : `${((DIP - s.level) / 10).toFixed(1)} centimeters of water stand in the smell's way, and it stops`), at: (s) => surface(s.level), drag: (p) => p[1] }],
  draw(g, s, env) {
    const { look, view, t } = env, since = env.hands ? env.since?.tap ?? Infinity : Infinity, near = (y0, y1, x0 = -1e9, x1 = 1e9) => view[3] > y0 && view[1] < y1 && view[2] > x0 && view[0] < x1;
    const run = since < 4 ? part(since, 0, 1.1) : s.run, thin = since < 4 ? 1 - part(since, 2.9, 3.9) : 1, over = part(s.level, DIP, DIP + 16) * s.smell, far = view[2] - view[0] > 900;
    // ---- the house, its walls and the ground under it
    if (near(GROUND + 20, 1e9)) { earth(g, look, [[view[0] - 20, GROUND + 14], [view[2] + 20, GROUND + 14], [view[2] + 20, view[3] + 20], [view[0] - 20, view[3] + 20]], { stones: 110 }); sewer(g, look, t); }
    if (near(ROOF - 260, GROUND + 60)) { roof(g, look); for (const [a, b] of [[WEST, WEST + 38], [290, 320], [480, 510], [1190, 1228]]) wall(g, look, [a, ROOF, b, GROUND]); floor(g, look, WEST + 38, 290, UPPER); floor(g, look, 510, 1190, UPPER); wall(g, look, [WEST, GROUND, 1228, GROUND + 30]); if (view[0] < WEST) pane(g, look); }
    // ---- the pipe that joins every drain to the sewer, and carries the smell out over the roof
    pipe(g, look, [[STACK, VENT], [STACK, SEWER[1] - SR - 18]], { bore: 58, wall: 7, full: 0 });
    if (near(ROOF - 40, ROOF + 60)) collar(g, look, [STACK, ROOF - 168], [0, 1], { r: 50, long: 14, color: look.iron });
    if (near(-480, 400, 505)) toilet(g, look, t);
    if (near(-820, UPPER + 90, 505)) bath(g, look, t);
    if (near(-1100, UPPER)) g.with({ at: [0, UP] }, () => { sink(g, look, t); pipe(g, look, TRAP, { bore: BORE, wall: 6, level: EDGE, from: EDGE, between: [0, cut], t }); nuts(g, look); });

    // ---- the sink we are looking at
    sink(g, look, t, run, thin);
    pipe(g, look, TRAP, { bore: BORE, wall: 6, level: s.level, from: EDGE, between: [0, cut], t });
    ring(g, look, [44, 162]);
    if (s.smell > 0) { const o = { t, alpha: 0.95 * s.smell, size: far ? 21 : 15 }; smell(g, look, [[STACK, SEWER[1] - 40], [STACK, VENT - 60]], { ...o, n: far ? 17 : 34 }); if (far) for (const p of [[[STACK, -720], [330, -724], [205, -728], [172, -716]], [[STACK, 345], [590, 332], [578, 200], [586, 78]], [[STACK, -462], [500, -466], [585, -462]]]) smell(g, look, through(p, 8), { ...o, n: 2, size: 15 }); }
    if (run > 0.2) { // down the pipe, over the edge, along the floor of the drain and down to the sewer
      jet(g, look, range(24, (i) => [0, lerp(-148, Math.max(s.level, EDGE), i / 23)]), { v: 200, thick: 17 * thin, t, broken: 2, until: part(run, 0.22, 0.48) }); if (run > 0.48) splash(g, look, [0, s.level + 1], { size: 9 * thin, t, n: 8, alpha: part(run, 0.48, 0.56) });
      const u = part(run, 0.5, 0.92), film = offset(AFTER, BORE / 2 - 4.5), k = Math.ceil(u * (film.length - 1)); if (u > 0) { const q = [...film.slice(0, k), along(film, u).p].filter((p, i, a) => !i || p[0] > a[i - 1][0]); if (q.length > 1) g.line(q, { stroke: shade(look.water, 0.1), thick: 9 * thin, cap: "round" }).line(offset(q, -4 * thin), { stroke: look.foam, thick: 1.8, alpha: 0.85 * thin, dash: [30, 22, 12, 34], dashAt: -t * 120 }); }
      if (run > 0.9) jet(g, look, range(24, (i) => [371 + 13 * Math.min(1, (i / 7) ** 0.6), lerp(46, LOW, (i / 23) ** 1.4)]), { v: 160, thick: 11 * thin, t, broken: 2, until: part(run, 0.9, 1) });
    }
    if (s.smell > 0) { // it stops at the water, or slips under the bend once the water is too low
      const back = [...TRAP].reverse(), stop = back.filter((p) => p[0] > 190 || (p[1] < 70 && p[0] > 100)).concat([[130, Math.min(s.level - 20, 100)]]), o = { t, size: far ? 15 : 14, n: 3 }; smell(g, look, stop, { ...o, alpha: s.smell * (1 - over) });
      if (over > 0) smell(g, look, through([[398, 24], [230, 16], [150, 20], [122, 70], [96, 118], [65, 138], [32, 116], [2, 60], [0, -60], [0, -170], [-26, -290], [-90, -350], [-130, -440], [-230, -430]], 8), { ...o, n: 9, size: far ? 15 : 17, alpha: over });
    }
    // where the water stands, and the edge it can't climb
    if (s.line > 0) { const a = part(s.line, 0.4, 1); g.line([[-34, EDGE], [lerp(-34, 262, a), EDGE]], { stroke: look.foam, width: 1.6, dash: [5, 6], alpha: Math.min(1, a * 4) }); }
    if (s.off > 0) drop(g, look, along(WAY, s.d / GONE).p, far ? Math.max(9.5, 9 * g.px) : 9.5);
    // ---- the front half of the pipe, which comes off and drops out of sight
    if (s.off < 0.999) g.with({ at: [0, 640 * smooth(s.off) ** 1.5], rot: -0.06 * s.off }, () => tube(g, look, SHELL, BORE + 12, look.brass));
    nuts(g, look);
  },
  notes: {
    answer: "The bend holds a little water that can't drain away, and that water is a plug. Pipes from the sewer are full of smelly gas. It can rise as far as the bend, but it isn't strong enough to push the water out of the way. Each time you run the faucet, fresh water takes the old water's place. Plumbers call it a trap, or a P-trap.",
    meet: [["An empty house", "Leave a sink or a floor drain alone for long enough and its water dries up. If a spare bathroom smells, tell an adult, because a gas leak can smell much the same. A dry drain needs about a quart of water to fill it again."], ["The toilet", "The bend is part of the bowl. The water you see is the front end of the plug."], ["A lost ring", "Heavy things that fall down a sink often stop in the bend. Ask an adult to put a bucket under it and unscrew it."], ["London, 1775", "Alexander Cumming, a watchmaker, patented a flushing toilet with an S-shaped bend under the bowl."]],
    number: ["5 cm", "The least water a bend must hold under American plumbing rules, measured from the dip to the edge. That is two inches."],
    wrong: ["The bend is there to catch rings and hair.", "It does catch them, and that is a side effect. The bend is there to hold water, because water keeps the smell of the sewer out."],
    about: { name: "Trap", wiki: "https://en.wikipedia.org/wiki/Trap_(plumbing)" }, see: ["objects/toilet", "water/siphon", "water/communicating-vessels"],
  },
};
/** The basin, its tap and the bracket that holds it to the wall. run: 0-1 the water on its way down. */
function sink(g, look, t, run = 0, thin = 1) {
  g.poly([[222, -276], [290, -276], [290, -196], [282, -196], [262, -258], [222, -262]], { fill: look.iron, stroke: look.edge, width: 1.2 });
  const deep = part(run, 0.16, 0.5) * thin; pan(g, look, BOWL, { level: deep > 0.01 ? lerp(-152, -170, deep) : null, t, amp: 0.8, glints: 0 });
  if (run > 0) { const y = -170; jet(g, look, range(30, (i) => [0, lerp(-352, y, i / 29)]), { v: 130, thick: 21 * thin, t, broken: 2, until: part(run, 0, 0.18) }); if (run > 0.18) splash(g, look, [0, y], { size: 15 * thin, t, n: 12, alpha: part(run, 0.18, 0.26) }); }
  turned(g, look, [[6, -34], [8, -24], [24, -22], [24, -12], [8, -10], [8, 0]], look.brass, { at: [150, -412] }); g.circle([150, -448], 9, { fill: g.radial([150, -448], 9, [[0, shade(look.brass, 0.7)], [0.6, look.brass], [1, shade(look.brass, -0.4)]], [147, -451]), stroke: look.edge, width: 1.1 });
  tube(g, look, bend([[291, -396], [0, -396], [0, -356]], 40, 12), 34, look.brass); turned(g, look, [[19, 0], [21, 1.5], [21, 8], [19, 10]], look.brass, { at: [0, -362] }); collar(g, look, [282, -396], [-1, 0], { r: 32, long: 6 });
}
/** The brass nuts that hold the bend together, and the cover where the pipe goes into the wall. */
function nuts(g, look) {
  turned(g, look, [[36, 0], [40, 2], [40, 10], [34, 14], [34, 30], [31, 33]], look.brass, { at: [0, -146] });
  for (const [p, d] of [[[0, 2], [0, 1]], [[222, 22.4], [-1, -0.026]]]) { collar(g, look, p, d, { r: 37, long: 24 }); g.with({ at: p, rot: Math.atan2(d[1], d[0]) - Math.PI / 2 }, () => g.line([-23, -7, 11, 27].map((x) => [[x, -11], [x, 11]]), { stroke: look.edge, width: 0.9, alpha: 0.55 })); }
  turned(g, look, [[46, 0], [44, 5], [32, 10], [32, 13]], look.brass, { at: [290, 24.2], rot: Math.PI / 2 });
}
/** A gold ring that somebody lost. */
function ring(g, look, at) { g.with({ at, rot: 0.27 }, () => g.ellipse([0, 0], 11, 7, { stroke: look.edge, thick: 5 }).ellipse([0, 0], 11, 7, { stroke: shade(look.brass, 0.35), thick: 3.2 }).line(range(8, (i) => [11 * Math.cos(3.5 + i * 0.13), 7 * Math.sin(3.5 + i * 0.13)]), { stroke: look.foam, thick: 1.3 })); }
/** A window upstairs, with the night in it. */
function pane(g, look) { for (const y of [-960]) { g.rect(-640, y, 210, 270, { fill: look.timber, stroke: look.edge, width: 1.2 }); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.rect(-626 + i * 96, y + 14 + j * 126, 86, 116, { fill: mix(look.ground, look.water, 0.2), stroke: look.edge, width: 1 }); g.with({ clip: [[-530, y + 14], [-444, y + 14], [-444, y + 130], [-530, y + 130]] }, () => g.circle([-484, y + 66], 24, { fill: look.porcelain })); g.rect(-654, y + 270, 238, 15, { fill: shade(look.timber, 0.2), stroke: look.edge, width: 1.2 }); } }
function sewer(g, look, t) {
  const [x, y] = SEWER, n = 30; g.circle(SEWER, SR + 40, { fill: shade(look.timber, -0.6), stroke: look.edge, width: 1.4 });
  for (const [r0, r1, k] of [[SR, SR + 19, 0], [SR + 21, SR + 40, 0.5]]) for (let i = 0; i < n; i++) { const a = ((i + k) / n) * TAU, b = ((i + k + 0.9) / n) * TAU; g.poly([polar(r0, a, SEWER), polar(r1, a, SEWER), polar(r1, b, SEWER), polar(r0, b, SEWER)], { fill: shade(mix(look.timber, look.porcelain, 0.18), -0.34 + 0.22 * hash(i, 3 + k)) }); }
  g.circle(SEWER, SR, { fill: mix(look.ground, look.edge, 0.7), stroke: look.edge, width: 1.3 }); water(g, look, range(48, (i) => polar(SR, (i / 48) * TAU, SEWER)), { level: LOW, t, amp: 2 }); smell(g, look, through([[x - 120, y + 30], [x - 60, y - 20], [x, y + 20], [x + 60, y - 30], [x + 120, y + 20]], 8), { t, n: 3, size: 22 });
}
function roof(g, look) {
  const A = [204, ROOF - 196], B = [WEST - 90, ROOF + 6], C = [1318, ROOF + 6], W = look.timber; for (const [p, d] of [[B, 1], [C, -1]]) { g.poly([p, A, [A[0], A[1] + 34], [p[0] + d * 6, p[1] + 34]], { fill: shade(W, 0.1), stroke: look.edge, width: 1.3 }); g.line(range(17, (i) => { const u = (i + 0.5) / 17, q = [lerp(p[0], A[0], u), lerp(p[1], A[1], u)]; return [[q[0] - d * 26, q[1] - 4], [q[0] + d * 30, q[1] - 19]]; }), { stroke: look.edge, thick: 13, cap: "butt" }).line(range(17, (i) => { const u = (i + 0.5) / 17, q = [lerp(p[0], A[0], u), lerp(p[1], A[1], u)]; return [[q[0] - d * 25, q[1] - 4], [q[0] + d * 29, q[1] - 19]]; }), { stroke: shade(W, -0.32), thick: 9, cap: "butt" }); }
  g.rect(WEST, ROOF, 1228 - WEST, 20, { fill: shade(W, 0.02), stroke: look.edge, width: 1.2 });
}
function toilet(g, look, t) {
  const C = look.porcelain, body = [[624, -22], [856, -22], ...cubic([850, 40], [840, 120], [780, 150], [772, GROUND], 14), [548, GROUND], ...cubic([548, 120], [548, 60], [560, 34], [600, 30], 8), [624, 22]];
  pipe(g, look, bend([[578, 120], [578, 338], [426, 345]], 40), { bore: 46, wall: 6, full: 0 });
  g.poly(body, { fill: shade(C, -0.1), stroke: look.edge, width: 1.4 }).hatch(body, { gap: 13, stroke: shade(C, -0.5), width: 0.8, alpha: 0.5 }); g.rect(560, -70, 40, 70, { fill: shade(C, -0.15), stroke: look.edge, width: 1.1 });
  const inside = through([[642, -20], [650, 40], [690, 100], [738, 122], [790, 96], [828, 40], [838, -20]], 8); g.poly(inside, { fill: mix(look.ground, look.edge, 0.5), stroke: look.edge, width: 1.2 }); water(g, look, inside, { level: 74, t, amp: 0.8 });
  pipe(g, look, bend([[738, 106], [738, 196], [656, 196], [656, 52], [578, 52], [578, GROUND]], 40), { bore: 44, wall: 4, color: shade(C, 0.1), level: 74, from: 74, between: [0, 0.62], t });
  g.rect(612, -36, 256, 14, { r: 6, fill: shade(look.timber, 0.1), stroke: look.edge, width: 1.2 }); pan(g, look, [[526, -250], [526, -86], [648, -86], [648, -250]], { level: -220, t, wall: 11, lip: false }); g.rect(510, -272, 154, 20, { r: 5, fill: shade(C, 0.1), stroke: look.edge, width: 1.2 });
}
function bath(g, look, t) {
  pan(g, look, through([[604, -706], [612, -640], [650, -584], [740, -566], [1010, -568], [1090, -600], [1122, -706]], 8), { wall: 13, back: true });
  for (const x of [690, 1040]) g.poly([[x - 16, -556], [x + 16, -556], [x + 8, UPPER], [x - 8, UPPER]], { fill: shade(look.brass, -0.05), stroke: look.edge, width: 1.1 });
  pipe(g, look, bend([[740, -566], [740, -408], [660, -408], [660, -466], [426, -460.6]], 38), { bore: 36, wall: 5, level: -447, from: -447, between: [0, 0.52], t }); collar(g, look, [740, -544], [0, 1], { r: 28, long: 10 });
  tube(g, look, bend([[1192, -780], [1100, -780], [1100, -750]], 24, 8), 24, look.brass);
}
