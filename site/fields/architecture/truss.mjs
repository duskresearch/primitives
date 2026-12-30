import { add, clamp, hash, lerp, mod, part, phase, range, spread, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bar, chain, earth, force, frame, page, person, plate, shove, stone, wall, weight, weightTop, yard } from "./parts.mjs";

// A bridge 12 m long with two frames side by side, two meters apart. The numbers are for the front frame, which has half the load.
// Joints along the top are 2 m apart at height 0. Those along the bottom hang halfway between them, so every triangle has equal sides.
const STEP = 200, H = 173.2, WIDE = 200, TONS = 10, TOP = range(7, (i) => [i * STEP, 0]), LOW = range(6, (i) => [100 + i * STEP, -H]), NODES = [...TOP, ...LOW];
const BARS = [...range(6, (i) => [i, i + 1]), ...range(5, (i) => [7 + i, 8 + i]), ...range(6, (i) => [[i, 7 + i], [7 + i, i + 1]]).flat()], pg = ([x, z]) => [x, -z];
/** Tons in every bar with one ton on each joint of the deck in turn. Any other load is a sum of these. */
const UNIT = TOP.map((_, i) => frame({ nodes: NODES, bars: BARS, loads: { [i]: [0, -1] }, held: [[0, "x"], [0, "z"], [6, "z"]] }).bars);
/** Tons in the front frame's bars with the weight at x. The deck shares it between the nearest two joints. */
export const tonsAt = (x) => { const u = clamp(x / STEP, 0, 6), i = Math.min(5, Math.floor(u)), f = u - i; return BARS.map((_, b) => (TONS / 2) * ((1 - f) * UNIT[i][b] + f * UNIT[i + 1][b])); };
const MID = tonsAt(600), HERE = [7, 8, 15, 16]; // the four bars that meet at the bolt we stop at
const UP = 36, FOOT = 418; // the ground is this far above the top bolts, and the masonry goes this far below them
const LONG = 340, FAT = 24, ISLAND = -1260; // one timber is tested on the left bank, before the bridge
/** The weight's place and the two slanted bars below it, in words. */
const told = (x) => { const F = tonsAt(x), i = Math.min(5, Math.floor(x / STEP)), job = (f) => `${f > 0 ? "pulled" : "pushed"} with ${Math.abs(f).toFixed(1)} tons`; return `${(x / 100).toFixed(1)} meters from the left bank. Of the two slanted bars under the weight, the left one is ${job(F[11 + 2 * i])} and the right one is ${job(F[12 + 2 * i])}.`; };

export default {
  ask: "How can a bridge made of thin bars carry ten tons?",
  live: true, still: 0.5,
  // x: where the weight stands. flow: how far the load has run out through the slanted bars. long: the bars along the top and the bottom. joint: the arrows on one bolt. who: where the man walks.
  // test: the timbers tried out on the left bank. snap: how broken the one across the gap is. stand, hang: how far the other two have come down into place
  opening: { x: 600, flow: 0, long: 0, joint: 0, who: -204, test: 0, snap: 1, stand: 0, hang: 0 },
  frame: [-150, -330, 1520, 950], tall: [-90, -330, 760, 1100],
  title: { set: { x: 800, flow: 1, long: 1, snap: 0 }, frame: [216, -262, 1200, 750], tall: [560, -330, 490, 800], at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0.07, 1, 1] },
  beats: [
    { say: "Lay a timber across a gap and set ten tons on the middle. It bends, and then it breaks.", at: "r", set: { test: 1 }, frame: [ISLAND - 310, -436, 620, 500], tall: [ISLAND - 238, -600, 496, 740] },
    { say: "Standing or hanging, the same timber holds all ten tons.", size: "l", at: "l", set: { test: 1, stand: 1, hang: 1 }, frame: [ISLAND + 160, -761, 740, 800], tall: [ISLAND + 334, -700, 500, 752] },
    { say: "A bar is strongest along its length. So bolt the bars into triangles and rest the deck on the bolts. Now nothing pushes a bar from the side. A frame like this is a truss, and a bridge carried by one is a truss bridge.", at: "bc", room: [0, 0.06, 1, 1], tallRoom: [0, 0.08, 1, 1], set: { test: 1, stand: 1, hang: 1 }, frame: [-240, -346, 1520, 950], tall: [-204, -262, 930, 1300] },
    { say: "Under the weight there is only air. The load pushes down two slanted bars, and the next two pull it back up. Down and up it goes, out to the banks.", at: "bc", room: [0, 0.06, 1, 1], tallRoom: [0, 0.08, 1, 1], set: { flow: 1 }, frame: [-60, -286, 1340, 838], tall: [505, -400, 735, 1100] },
    { say: "Stop at one bolt. The red bar pushes it down, the blue bar pulls it up, and those two cancel. Both also nudge it left, so the long bar on the right has to pull harder than the one on the left.", at: "bc", room: [0, 0, 1, 1], tallRoom: [0, 0.08, 1, 1], set: { flow: 1, long: 1, joint: 1 }, frame: [330, -26, 340, 322], tall: [362, -100, 280, 560] },
    { say: "All the way along, the bars on top are squeezed and the bars below are stretched. Both work hardest in the middle.", at: "bc", room: [0, 0, 1, 1], tallRoom: [0, 0.08, 1, 1], set: { flow: 1, long: 1, who: 1280 }, frame: [490, -304, 993, 620], tall: [470, -380, 590, 900] },
    { say: "No bar in this bridge has to bend. Each is pushed or pulled from end to end. A pulled bar can be thin. A pushed one must be short and stout, or it bows.", at: "tl", room: [0, 0.1, 1, 1], tallRoom: [0, 0.16, 1, 1], set: { flow: 1, long: 1, who: 1280 }, frame: [-640, -620, 2480, 1660], tall: [-96, -580, 1512, 1960] },
  ],
  play: { say: "Roll the weight along and find the spot where a slanted bar changes its job from pushed to pulled.", at: "bc", room: [0, 0.06, 1, 1], tallRoom: [0, 0.1, 1, 0.8], set: { x: 520, who: 1280 }, frame: [-130, -330, 1520, 950], tall: [-60, -520, 1340, 1500] },
  handles: [{ key: "x", min: 60, max: 1140, label: "Where the weight is, from the left bank", from: 8, value: (s) => told(s.x), at: (s) => page([s.x, 40, 52 + 16]), drag: (p) => p[0] - 10 }],
  thumb: 6, strip: [1, 2, 5, 7],
  draw(g, s, env) {
    const { look, t } = env;
    gorge(g, look, env);
    if (s.test > 0.02 && env.view[0] < -300) g.with({ at: [0, -UP] }, () => test(g, look, s, t));
    if (env.view[2] < -200) return;
    const F = s.x === 600 ? MID : tonsAt(s.x);
    frameOf(g, look, WIDE, 0.42);
    { const w = yard(g); for (const [x, z] of LOW) w.box({ at: [x, WIDE / 2, z - 5], size: [12, WIDE, 10], color: mix(look.iron, look.ground, 0.2) }); w.done(); }
    frameOf(g, look, 0, 0);
    deck(g, look);
    person(g, look, page([s.who, 205, UP]), { step: mod(s.who / 150, 1), coat: look.brick });
    trolley(g, look, s.x);
    // at one bolt, everything but the bars that meet there goes pale
    if (s.joint > 0) { const [x0, y0, x1, y1] = env.view; g.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { fill: alpha(look.ground, 0.74 * s.joint) }); frameOf(g, look, 0, 0, HERE); }
    // the forces in the front frame, running outward from the weight
    const put = (b, pts, k, a) => { const f = F[b]; if (Math.abs(f) < 0.05 || k <= 0) return; force(g, look, pts, { tons: f, pull: f > 0, t, to: k, alpha: a * lerp(1, HERE.includes(b) ? 0.6 : 0.16, s.joint) }); };
    if (s.long > 0) { for (let i = 0; i < 6; i++) { const out = i * STEP + 100 < s.x, q = [TOP[i], TOP[i + 1]]; put(i, (out ? q.reverse() : q).map(pg), 1, s.long); } for (let i = 0; i < 5; i++) { const out = (i + 1) * STEP < s.x, q = [LOW[i], LOW[i + 1]]; put(6 + i, (out ? q.reverse() : q).map(pg), 1, s.long); } }
    if (s.flow > 0) { const m = s.x / 100, far = Math.ceil(Math.max(m, 12 - m)); for (let i = 0; i < 12; i++) { const [a, b] = BARS[11 + i], c = i + 0.5, q = [NODES[a], NODES[b]]; put(11 + i, (c < m ? q.reverse() : q).map(pg), part(s.flow * far - Math.floor(Math.abs(c - m)), 0, 1), 1); } }
    // what reaches the banks
    const last = phase(s.flow, 0.9, 1); for (const [x, share] of [[0, 1 - s.x / 1200], [1200, s.x / 1200]]) force(g, look, [[x, 12], [x, FOOT]], { tons: (TONS / 2) * share, t, to: last, alpha: 0.9 });
    TOP.concat(LOW).forEach((q) => plate(g, look, pg(q), { r: 17, sides: 8 }));
    if (s.joint > 0) joint(g, look, s.joint);
  },
  notes: {
    answer: "A bar snaps easily when it is loaded from the side. It is very hard to pull apart from its ends, and if it is short and stout it is very hard to crush. In a truss the bars meet in triangles, so the load can only push or pull along them. It zigzags from bar to bar until it reaches the banks, and nothing has to bend.",
    meet: [
      ["Roofs", "In many houses the attic is a row of wooden trusses, one every 60 cm or so. Together they hold up the roof with nothing standing in the rooms below."],
      ["Tower cranes", "The long arm is a truss with three sides. A solid arm that size would struggle to lift itself."],
      ["Vulture wings", "One long bone in the wing is hollow, with thin struts zigzagging between its walls. From the side it is a truss."],
      ["The Space Station", "Its backbone is a truss about 100 m long that holds the solar panels on both sides."],
    ],
    number: ["6 cm", "Melt the 7,300 tons of iron in the Eiffel Tower and pour it over the square between its feet, 125 m on a side. It would come up to your ankle. The rest of the tower is air between triangles."],
    wrong: ["The slanted bars are there for looks.", "They do the carrying. Each one passes the load on to the next. Take one out and the triangle beside it becomes a shape with four sides, and that folds."],
    about: { name: "Truss", wiki: "https://en.wikipedia.org/wiki/Truss" }, see: ["architecture/triangulation", "architecture/i-beam", "architecture/suspension-bridge"],
  },
};
/** One of the two frames, or only some of its bars. y: its depth. Timber along the top and on the slant, an iron strap along the bottom, which is only ever pulled. */
function frameOf(g, look, y, fade, only) {
  const w = yard(g), c = (q) => mix(q, look.ground, fade), Y = (a, b) => [y + a, y + b], some = (i, j) => BARS.slice(i, j).filter((_, k) => !only || only.includes(i + k)); let n = 0;
  for (const [a, b] of some(6, 11)) bar(w, look, { a: NODES[a], b: NODES[b], thick: 22, past: 8, y: Y(6, 12), color: c(shade(look.iron, 0.12)) }); w.done();
  for (const [a, b] of some(11, 23)) bar(w, look, { a: NODES[a], b: NODES[b], thick: 20, past: 6, y: Y(0, 18), color: fade ? c(look.timber) : look.timber, seed: ++n }); w.done();
  for (const [a, b] of some(0, 6)) bar(w, look, { a: NODES[a], b: NODES[b], thick: 22, past: 0, y: Y(0, 18), color: fade ? c(look.timber) : look.timber, seed: ++n }); w.done();
  if (fade) for (const q of NODES) plate(g, look, page([q[0], y, q[1]]), { r: 15, color: c(look.iron), bolts: 0 });
}
/** The deck: an iron beam across from bolt to bolt, planks on the beams, and a rail along each side. It touches the frames only at the bolts. */
function deck(g, look) {
  const w = yard(g), n = 68, pale = mix(look.timber, look.linen, 0.42);
  for (const [x] of TOP) w.box({ at: [x, 108, 11], size: [20, 236, UP - 20], color: look.iron, width: 0.8 }); w.done();
  for (let i = 0; i < n; i++) { const x = lerp(-60, 1260, (i + 0.5) / n); w.box({ at: [x, 108, UP - 9], size: [18.4, 236, 9], color: shade(pale, spread(i, 4) * 0.12), width: 0.7 }); } w.done();
  for (const y of [170, 46]) { w.box({ at: [600, y, UP], size: [1320, 7, 9], color: look.iron, width: 0.8 }); w.done(); }
}
/** The weight on a flat iron car with four wheels. */
function trolley(g, look, x) {
  const w = yard(g), wheel = (dx, y) => { const p = page([x + dx, y, UP + 22]); g.circle(p, 13, { fill: shade(look.iron, -0.2), stroke: look.edge, width: 1.1 }).circle(p, 8.5, { stroke: shade(look.iron, 0.4), width: 1 }).circle(p, 3, { fill: shade(look.iron, 0.5), stroke: look.edge, width: 0.8 }); };
  wheel(-46, 170); wheel(46, 170); w.box({ at: [x, 108, UP + 28], size: [146, 146, 12], color: look.iron }); w.done(); wheel(-46, 40); wheel(46, 40);
  weight(w, look, { at: [x, 108, UP + 40], tons: TONS }); w.done();
}
/** The arrows on one bolt, and what they come to. */
function joint(g, look, a) {
  const P = pg(LOW[2]), d = (b, from) => { const [i, j] = BARS[b], n = NODES[i] === from ? NODES[j] : NODES[i]; return unit(sub(pg(n), P)); }, J = LOW[2], put = (b, tag, off) => {
    const f = MID[b], u = d(b, J), k = 11, gap = 24, tail = add(P, u, gap), L = Math.abs(f) * k; if (f > 0) shove(g, look, tail, u, f, { pull: true, k, alpha: a }); else shove(g, look, tail, [-u[0], -u[1]], -f, { k, into: true, alpha: a });
    g.label(`${Math.abs(f).toFixed(1)} tons`, add(add(P, u, gap + L * 0.5), off, 1), { size: 16, bold: true, alpha: a, anchor: tag, halo: true });
  };
  put(15, "end", [-25, -17]); put(16, "start", [33, -17]); put(7, "middle", [0, 34]); put(8, "middle", [0, 34]);
}
/** One timber, three ways: across a gap, on its end, and hung from above. */
function test(g, look, s, t) {
  const X = ISLAND, y0 = g.env.view[1];
  const w = yard(g), block = (x) => { for (const [i, z] of [0, 58].entries()) stone(w, look, { shape: [[x - 46, z], [x + 46, z], [x + 46, z + 58], [x - 46, z + 58]], y: [-10, 120], color: i ? look.stone : look.slate, seed: x + i }); w.done(); };
  // across: each half turns on the inner edge of its block
  const k = phase(s.snap, 0.4, 1), e = 128, drop = 74 * phase(k, 0.45, 1) + 8 * phase(k, 0, 0.45), z = 116 + FAT / 2;
  block(X - 174); block(X + 174); weight(w, look, { at: [X, 62, z + FAT / 2 - drop + 2], tons: TONS, lean: k * 9 }); if (k < 0.45) w.done();
  for (const m of [-1, 1]) { const a = [X + m * (e + 42), z + (drop * 42) / e], b = [X + m * 5, z - drop * 0.97]; bar(w, look, { a, b, thick: FAT, y: [10, 34], seed: m + 3, depth: -50 }); w.done(); if (k > 0.45) { const u = unit(sub(b, a)), n = [-u[1], u[0]], tip = add(b, u, 0), teeth = range(7, (i) => add(add(tip, n, (i / 6 - 0.5) * FAT), u, i % 2 ? 5 + hash(i, 40 + m) * 15 : -1)); const p = teeth.map(([x, zz]) => page([x, 10, zz])); g.poly([...p, page([...add(add(tip, n, FAT / 2), u, -3)].toSpliced(1, 0, 10)), page([...add(add(tip, n, -FAT / 2), u, -3)].toSpliced(1, 0, 10))], { fill: shade(look.timber, 0.28) }).line(p, { stroke: look.edge, width: 1.1 }); } }
  // on its end: the timber comes down first, then the weight
  const down = (u, a, b) => 1200 * (1 - phase(u, a, b));
  { const x = X + 440, p = down(s.stand, 0, 0.6), q = down(s.stand, 0.3, 0.9); stone(w, look, { shape: [[x - 60, 0], [x + 60, 0], [x + 60, 26], [x - 60, 26]], y: [-20, 100], color: look.slate, plain: true }); w.done(); if (s.stand > 0) { bar(w, look, { a: [x, 26 + p], b: [x, 26 + LONG + p], thick: FAT, y: [20, 44], seed: 5 }); w.done(); weight(w, look, { at: [x + 1, 32, 26 + LONG + q], tons: TONS, shadow: q ? 0 : 1 }); w.done(); force(g, look, [page([x, 20, 26 + LONG]), page([x, 20, 26])], { tons: TONS, t, to: phase(s.stand, 0.9, 1) }); } }
  // hung: let down on its chain
  if (s.hang > 0) { const d = down(s.hang, 0.2, 0.95); g.with({ at: [0, -d] }, () => {
    const x = X + 720, low = 30, zt = low + weightTop(TONS), hook = zt + 26, top = hook + LONG; weight(w, look, { at: [x, 62, low], tons: TONS, shadow: d ? 0 : 1 }); w.done();
    const q = page([x, 48, 0])[0]; if (-top > y0 - 60 + d) chain(g, look, [[q, -top - 6], [q, y0 - 60 + d]], 30); bar(w, look, { a: [q, hook - 8], b: [q, top], thick: FAT, y: [0, 24], seed: 9 }); w.done();
    for (const z of [hook + 14, top - 22]) plate(g, look, [q, -z], { r: 19, sides: 6 }); chain(g, look, [[q, -hook - 4], [q, -zt + 6]], 24);
    force(g, look, [[q, -hook - 30], [q, -top + 40]], { tons: TONS, pull: true, t, to: phase(s.hang, 0.95, 1) });
  }); }
}
/** A gorge 12 m wide and 10 m deep, with a river in it. */
const SIDE = [[-60, -UP], [-34, 90], [-14, 230], [26, 340], [40, 520], [96, 650], [118, 800], [210, 905], [262, 960]], PROFILE = [[-7000, -UP], ...SIDE, ...SIDE.map(([x, y], i) => [1200 - x + spread(i, 6) * 26 * (i > 3 && i < 8), y]).reverse(), [8200, -UP]];
function gorge(g, look, env) {
  const y1 = env.view[3], D = [132, -77], off = (p) => add(p, D), top = mix(look.earth, look.ground, 0.52), side = mix(look.earth, look.edge, 0.3);
  for (const q of [[[-7000, -UP], [-60, -UP], off([-60, -UP]), [-7000, D[1] - UP]], [[1260, -UP], [8200, -UP], [8200, D[1] - UP], off([1260, -UP])]]) g.poly(q, { fill: top }).line([[q[2], q[3]]], { stroke: look.edge, width: 1, alpha: 0.45 });
  g.poly([...SIDE, ...SIDE.map(off).reverse()], { fill: g.linear([0, 0], [0, 960], [[0, mix(side, look.ground, 0.25)], [1, mix(side, look.ground, 0.7)]]) }).line([SIDE.map(off), ...SIDE.slice(1, -1).map((p) => [p, off(p)])], { stroke: look.edge, width: 0.9, alpha: 0.35 });
  if (y1 > 860) { const c = mix(look.slate, look.linen, 0.45); g.poly([[229, 925], off([229, 925]), [1080, 848], [971, 925]], { fill: g.linear([0, 848], [0, 925], [[0, mix(c, look.ground, 0.3)], [1, c]]), stroke: look.edge, width: 0.8 }); g.line(range(26, (i) => { const v = hash(i, 2), x = 250 + (1 - v) * 125 + hash(i, 1) * 560, y = 854 + v * 66, l = 20 + hash(i, 3) * 60; return [[x, y], [x + l / 2, y - 2], [x + l, y]]; }), { stroke: look.linen, width: 1.3, alpha: 0.8 }); }
  earth(g, look, PROFILE, env.tall ? 760 : 330);
  if (y1 > 860) g.poly([[229, 925], [971, 925], [938, 960], [262, 960]], { fill: mix(look.slate, look.linen, 0.16), stroke: look.edge, width: 1 }); // the river cut through, like the earth
  // layers in the rock
  const beds = []; for (let j = 0; j < 9; j++) for (const m of [0, 1]) { const y = 60 + j * 96 + hash(j, 5) * 30, i = SIDE.findIndex((p) => p[1] > y); if (i < 1) continue; const [a, b] = [SIDE[i - 1], SIDE[i]], e = lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])), at = (d) => (m ? 1200 - e + d : e - d); beds.push(range(9, (n) => [at(n * n * (5 + hash(j, 7 + m) * 7)), y + Math.sin(n * 1.3 + j) * 5])); } g.line(beds, { stroke: shade(look.earth, -0.45), width: 1, alpha: 0.5 });
  // the masonry each end of the bridge sits on
  const w = yard(g); for (const m of [0, 1]) { const X = (x) => (m ? 1200 - x : x), foot = [X(-150), X(34)].sort((a, b) => a - b); wall(w, look, { foot, z: [-FOOT, -13], y: [-22, 236], seed: 4 + m * 9, course: 45, long: 92 }); w.done(); const back2 = [X(-170), X(-64)].sort((a, b) => a - b); stone(w, look, { shape: [[back2[0], -13], [back2[1], -13], [back2[1], UP - 4], [back2[0], UP - 4]], y: [-26, 240], color: look.slate, plain: true }); w.done(); }
}
