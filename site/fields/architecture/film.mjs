// The Architecture page: one ten-ton weight, followed down a column, around an arch, through a truss, up a cable, over a tower and into the ground.
// Everything is one structure, standing in one drawing. `u` is the place in the story: a whole number at each stop.
// The forces are those of the red weight alone, solved below. The stones' own weight is left out.
import { add, clamp, cubic, hash, length, lerp, part, phase, range, solve, spread, sub, through, unit, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { DEPTH, arch, archPath, bar, block, cable, column, crown, earth, force, frame, near, person, plate, shove, stone, wall, weight, yard } from "./parts.mjs";

// ---- What stands where. x to the right, z up from the deck, 100 units to a meter
const TONS = 10, RING = { at: [0, 40], r: 200, R: 280 }, KEY = 342, FOOT = 366, TALL = 620, TOP = FOOT + TALL;
const P = 120, HI = -30, LO = -150, SIDE = 720, SAG = 560, LOW = 34, BASE = -440;
const cableZ = (x) => LOW + SAG * (x / SIDE) ** 2, HEAD = cableZ(SIDE), ANCHOR = [1330, -40];

// ---- Forces, in tons
const PUSH = crown(TONS), N = 11, HUNG = TONS / N, ids = range(N, (i) => i - 5);
const nodes = [...ids.map((i) => [i * P, HI]), ...ids.map((i) => [i * P, LO])], bars = [], steps = (i) => Math.min(Math.abs(i - 2), Math.abs(i + 2)); // panels away from the nearest foot of the arch
for (let k = 0; k < N - 1; k++) { const a = ids[k], out = steps(a + 1) > steps(a), q = out ? [k, k + 1] : [k + 1, k], d = Math.min(steps(a), steps(a + 1)); bars.push({ n: q, d, kind: "chord" }, { n: q.map((j) => j + N), d, kind: "chord" }, { n: [q[0], q[1] + N], d, kind: "brace" }); }
for (let k = 0; k < N; k++) bars.push({ n: [k + N, k], d: steps(ids[k]) - 0.4, kind: "post" });
const LOADS = { 3: [0, -PUSH.down], 7: [0, -PUSH.down] }; ids.forEach((_, k) => { LOADS[k + N] = [0, HUNG]; });
frame({ nodes, bars: bars.map((b) => b.n), loads: LOADS, held: [[0, "x"], [0, "z"], [N - 1, "z"]] }).bars.forEach((f, k) => { bars[k].f = f; });
const flatPull = (HUNG * P) / ((SAG * 2 * P * P) / SIDE ** 2), knots = range(7, (i) => [i * P, cableZ(i * P)]);        // the sideways part of the pull is the same all along the cable
const pulls = range(6, (i) => Math.hypot(flatPull, (flatPull * (knots[i + 1][1] - knots[i][1])) / P)), BACK = (HEAD - ANCHOR[1]) / (ANCHOR[0] - SIDE), backPull = flatPull * Math.hypot(1, BACK), DOWN = TONS / 2 + flatPull * BACK;
// under the footing: nine equal shares of the push, leaving at the angles at which a point load passes through earth
const FAN = range(9, (k) => { const q = (k + 0.5) / 9; return { q, a: solve((a) => (2 * a + Math.sin(2 * a)) / Math.PI + 1 - 2 * q, -Math.PI / 2, Math.PI / 2) }; });

const LAND = [[-3200, -8], [-1700, -4], [-1200, 2], [-960, 0], [-944, 20], [-900, 128], [-872, 250], [-846, 380], [-806, 436], [-640, 442], [-520, 468], [-430, 520], [-300, 566], [0, 584], [260, 570], [420, 522], [520, 470], [640, 441], [806, 437], [852, 376], [876, 240], [904, 120], [946, 20], [960, 0], [1220, -3], [1700, 4], [3200, -6]];
const ground = through(LAND, 6), WATER = 500;
// the cable's own line: it bends at every rod, rounds the saddle, and runs down to the anchor
const SLOPE = (knots[6][1] - knots[5][1]) / P, sweep = [...knots.slice(0, 6), ...range(17, (i) => { const v = i / 16, a = [SIDE - 36, HEAD - 36 * SLOPE], c = [SIDE + 36, HEAD - 36 * BACK], m = [SIDE, HEAD]; return [0, 1].map((j) => (1 - v) ** 2 * a[j] + 2 * v * (1 - v) * m[j] + v * v * c[j]); }), ANCHOR], CLIMB = length(sweep.slice(0, 15)) / length(sweep), SADDLE = HEAD - 58;
// the cable is strung from the bank: up over the tower, then down to the middle. Each rod drops from it once it has passed. n: how far it has run, a little past 1 when the last rod is down
const LINE = [...sweep].reverse(), PASS = range(6, (i) => length(sweep.slice(i)) / length(sweep)), drop = (n, i) => clamp((n - PASS[Math.abs(i)]) / 0.15);

export default {
  flow: true, live: true, still: 1.2,
  ask: "Every building is a way of getting weight down to the ground. Here are ten tons on their way.",
  opening: { u: 0 },
  frame: [-90, -1156, 180, 300], tall: [-88, -1156, 176, 290],
  title: { set: { u: 0 }, frame: [-90, -1156, 180, 296], tall: [-88, -1156, 176, 290], room: [0.3, 0.035, 1, 1], tallRoom: [0.05, 0.09, 0.95, 0.72] },
  cover: 0, thumb: 0,
  stops: [
    { stop: "Stacking", say: "Set a block on a block and the weight goes straight down. The red line is ten tons, on its way to the ground.", go: 0, set: { u: 1 }, frame: [-78, -800, 156, 200], tall: [-62, -760, 124, 190], at: "l", room: [0.34, 0, 1, 1] },
    { stop: "Arching", say: "A curve splits the weight in two. Each stone leans on the next one down and hands its share along.", go: 1, set: { u: 2 }, frame: [-600, -590, 1080, 675], tall: [-290, -700, 580, 880], at: "tl", room: [0, 0, 1, 1] },
    { say: "At the feet the stones push outward as well as down. An iron rod pulls them back. Red is a push, blue is a pull.", set: { u: 3 }, frame: [-6, -262, 456, 285], tall: [130, -250, 210, 310], at: "l", room: [0, 0, 1, 1] },
    { stop: "Bracing", say: "Pin three bars into a triangle and they cannot fold. A row of triangles carries the two loads out to both sides, bar by bar.", go: 2, set: { u: 4 }, frame: [-50, -106, 690, 300], tall: [200, -330, 300, 505], at: "bl", room: [0, 0, 1, 0.72] },
    { say: "Every bar with arrows in it is either squeezed or stretched. None has to bend. A stretched bar can be thin. A squeezed one has to be stout, or it would bow.", set: { u: 5 }, frame: [170, -53, 465, 290], tall: [218, -146, 172, 270], at: "br", room: [0, 0, 1, 1] },
    { stop: "Hanging", say: "A cable can only pull. Eleven rods lift an equal share each, so to get down from here the weight first goes up.", go: 3, set: { u: 6 }, frame: [-470, -640, 1840, 805], tall: [40, -650, 740, 960], at: "bl", room: [0, -0.03, 1, 0.68] },
    { say: "Over the top of the tower the pull turns back into a push, and the weight comes down.", set: { u: 7 }, frame: [480, -668, 330, 262], tall: [610, -690, 220, 300], at: "tl", room: [0, 0, 1, 1] },
    { say: "A wide stone foot shares the push over more earth. The deeper it goes, the wider it fans out and the weaker it gets.", set: { u: 8 }, frame: [300, 226, 620, 388], tall: [606, 300, 228, 350], at: "l", room: [0, 0, 1, 1] },
    { say: "Stacked, arched, braced and hung. One weight, all the way down.", set: { u: 9 }, frame: [-900, -1282, 1800, 1950], tall: [-250, -1190, 1070, 1850], at: "tl", room: [0.02, 0.03, 0.98, 1], tallRoom: [0, 0.17, 1, 1] },
  ],
  draw(g, s, env) {
    const { look, t } = env, u = s.u, see = (...b) => near(env, ...b), back = [DEPTH[0] * 100, DEPTH[1] * 100], pale = (c) => mix(c, look.ground, 0.62);
    const grown = { shaft: lerp(0.12, 1, part(u, 0, 1.22)), ring: part(u, 1.22, 1.95), tie: phase(u, 2.15, 2.8), truss: part(u, 3.1, 3.95) * 3.4, rods: part(u, 5.52, 5.86), rope: part(u, 5.66, 6), over: part(u, 6.15, 6.8), leg: part(u, 6.5, 7.75), fan: part(u, 7.72, 8) }, near1 = phase(u, 5, 5.5) * 1.15, far1 = phase(u, 3.05, 3.95) * 1.15; // how far the two cables have been strung

    // ---- the valley
    if (see(-3200, 0, 3200, 1400)) {
      g.with({ clip: [[-520, WATER], [520, WATER], [520, 620], [-520, 620]] }, () => { g.rect(-520, WATER, 1040, 120, { fill: mix(look.slate, look.ground, 0.35) }); g.line(range(46, (i) => { const y = WATER + 4 + (i / 46) * 70, x = spread(i, 1) * 420, l = 20 + hash(i, 2) * 80, m = Math.sin(t * 0.5 + i * 1.9) * 9; return [[x + m, y], [x + l + m, y]]; }), { stroke: shade(look.slate, -0.3), width: 0.9, alpha: 0.55 }); g.line([[-520, WATER], [520, WATER]], { stroke: look.edge, width: 1 }); });
      earth(g, look, ground, 620);
      for (const k of [-1, 1]) if (see(k * 1180 - 320, -30, k * 1180 + 320, 260)) { const w = yard(g); wall(w, look, { foot: k > 0 ? [896, 966] : [-966, -896], z: [-150, -16], y: [-14, 116], course: 34, long: 60, color: look.slate, seed: 3 }); w.done(); const q = [[-74, -10], [74, -10], [74, 74], [-74, 74]].map(([x, y]) => [k * ANCHOR[0] + x, -ANCHOR[1] + y]); g.poly(q, { fill: look.slate, stroke: look.edge, width: 1.1 }).hatch(q, { stroke: look.edge, gap: 11, alpha: 0.4 }); }
    }
    // ---- the far side of the bridge, faint
    for (const k of [-1, 1]) if (see(k < 0 ? -1360 : -20, -640, k < 0 ? 20 : 1360, 180)) {
      const far = (x, z) => add([k * x, -z], back);
      if (far1 > 0.01) { const c = mix(look.iron, look.ground, 0.74); g.line(upto(LINE.map(([x, z]) => far(x, z)), clamp(far1)), { stroke: c, thick: 13 }).line(range(6, (i) => i).filter((i) => drop(far1, i) > 0).map((i) => [far(i * P, cableZ(i * P)), far(i * P, lerp(cableZ(i * P), LO, drop(far1, i)))]), { stroke: c, thick: 4, cap: "butt" }); }
      g.line([[far(0, HI), far(600, HI)], [far(0, LO), far(600, LO)]], { stroke: pale(look.timber), thick: 20, cap: "butt" }).line(bars.filter((b) => b.kind === "brace" && nodes[b.n[0]][0] * k >= 0 && nodes[b.n[1]][0] * k >= 0).map((b) => b.n.map((n) => add([nodes[n][0], -nodes[n][1]], back))), { stroke: pale(look.timber), thick: 14, cap: "butt" });
    }
    // ---- the truss
    if (see(-640, 0, 640, 180)) {
      const w = yard(g), d = (k) => w.depth([0, 40, -90]) - k;
      for (const b of bars) if (b.kind !== "chord") { const iron = b.kind === "post" && b.f >= -1e-6, [A, B] = b.n.map((n) => nodes[n]); if (see(Math.min(A[0], B[0]) - 20, 0, Math.max(A[0], B[0]) + 20, 180)) bar(w, look, { a: A, b: B, thick: iron ? 9 : 18, color: iron ? look.iron : look.timber, y: iron ? [5, 12] : [0, 16], depth: d(iron ? 0 : 0.1), seed: b.n[0] }); }
      for (const z of [HI, LO]) bar(w, look, { a: [-600, z], b: [600, z], thick: 25, y: [-3, 18], past: 16, depth: d(0.2) }); w.done();
    }
    // ---- the deck, the arch, the column and the weight
    if (see(-1300, -1180, 1300, 40)) {
      const w = yard(g); bar(w, look, { a: [-952, -8], b: [952, -8], thick: 15, y: [-10, 112], depth: 1e6 });
      if (see(-330, -380, 360, 30)) { for (const k of [-1, 1]) { block(w, look, { at: [k * 240, 0, 0], size: [104, 100, 40], seed: 11 + k }); w.box({ at: [k * 296, 50, 4], size: [8, 34, 32], color: look.iron }); } arch(w, look, { ...RING, colors: [look.stone, look.slate] }); block(w, look, { at: [-13, -10, KEY], size: [128, 124, FOOT - KEY], seed: 6 }); }
      if (see(-100, -1180, 120, -340)) { column(w, look, { at: [-13, 54, FOOT], h: TALL, drums: 5 }); if (see(-100, -1180, 120, -960)) weight(w, look, { at: [-13, 62, TOP], tons: TONS }); }
      w.done(); g.line(range(79, (i) => [[-952 + i * 24.4, 1.8], [-952 + i * 24.4, 15]]), { stroke: shade(look.timber, -0.5), width: 0.7, alpha: 0.7 });
      if (see(-200, -40, 200, 0)) g.line([[-188, -20], [188, -20]], { stroke: look.edge, thick: 10 + 2 * g.px, cap: "butt" }).line([[-188, -20], [188, -20]], { stroke: look.iron, thick: 10, cap: "butt" });
    }
    const walk = u < 6 ? lerp(760, 540, part(u, 4.6, 6)) : lerp(540, 420, part(u, 6, 9)); if (see(walk - 50, -190, walk + 70, 20)) person(g, look, [walk, -6], { face: -1, step: ((900 - walk) / 108) % 1 }); // out from behind the tower, for scale
    // ---- the towers
    for (const k of [-1, 1]) if (see(k * SIDE - 160, -680, k * SIDE + 200, 560)) g.with({ alpha: phase(u, 2.2, 3) }, () => {
      const w = yard(g), x = k * SIDE; for (const [a, z, h] of [[112, BASE - 72, 38], [90, BASE - 36, 38]]) wall(w, look, { foot: [x - a, x + a], z: [z, z + h], y: [-20 - (a - 90), 120], course: 37, long: 74, color: look.slate, seed: 5 + a, depth: a }); // the footing, in two steps
      wall(w, look, { foot: [x - 62, x + 62], top: [x - 42, x + 42], z: [BASE, SADDLE - 24], y: [-12, 104], course: 42, long: 66, seed: 8 + k, depth: 50 }); block(w, look, { at: [x, -20, SADDLE - 24], size: [112, 132, 24], color: look.slate, depth: 49 });
      // the iron saddle the cable bends over
      const shape = [[-34, SADDLE], [44, SADDLE], ...sweep.slice(8, 22).reverse().map(([a, z]) => [a - SIDE, z - 4])].map(([a, z]) => [x + k * a, z]); if (k < 0) shape.reverse();
      stone(w, look, { shape, y: [-4, 62], color: look.iron, plain: true, depth: 48 }); w.done(); for (const a of [-17, 21]) plate(g, look, [x + k * a, -SADDLE - 13], { r: 3.6 });
    });
    // ---- cables and rods on the near side
    if (near1 > 0.01) for (const k of [-1, 1]) if (see(k < 0 ? -1400 : -10, -640, k < 0 ? 10 : 1400, 200)) {
      const rods = ids.filter((i) => (i * k > 0 || (i === 0 && k > 0)) && drop(near1, i) > 0); for (const i of rods) { const q = [[i * P, -lerp(cableZ(i * P), LO, drop(near1, i))], [i * P, -cableZ(i * P)]]; g.line(q, { stroke: look.edge, thick: 5 + 2 * g.px, cap: "butt" }).line(q, { stroke: look.iron, thick: 5, cap: "butt" }); }
      cable(g, look, upto(LINE.map(([x, z]) => [k * x, -z]), clamp(near1)), 17); for (const i of rods) { const a = Math.min(1, drop(near1, i) * 5); g.rect(i * P - 7 * a, -cableZ(i * P) - 11 * a, 14 * a, 22 * a, { fill: shade(look.iron, -0.15), stroke: look.edge, width: 0.9 * a, r: 2 * a }); }
    }
    // ---- the load, on its way
    for (const b of bars) { const q = grown.truss - Math.max(0, b.d), [A, B] = b.n.map((n) => [nodes[n][0], -nodes[n][1]]); if (q <= 0 || Math.abs(b.f) < 0.05 || !see(Math.min(A[0], B[0]), 0, Math.max(A[0], B[0]), 180)) continue; force(g, look, [A, B], { tons: b.f, pull: b.f > 0, to: clamp(q / (b.kind === "post" ? 0.4 : 0.8)), t, tip: false }); }
    if (grown.rods > 0) for (const i of ids) force(g, look, [[i * P, -LO], [i * P, -cableZ(i * P)]], { tons: HUNG, pull: true, to: clamp(grown.rods * 2.2 - Math.abs(i) * 0.24), t });
    for (const k of [-1, 1]) {
      const X = (p) => [k * p[0], -p[1]];
      force(g, look, sweep.map(X), { tons: [...pulls, ...range(18, (i) => lerp(pulls[5], backPull, clamp(i / 16)))], pull: true, to: grown.rope * CLIMB + grown.over * (1 - CLIMB), t }); plate(g, look, X(ANCHOR), { r: 21 });
      force(g, look, [X([SIDE, SADDLE]), X([SIDE, BASE - 6])], { tons: DOWN, to: grown.leg, t });
      if (grown.fan > 0) for (const f of FAN) { const a = [k * SIDE + (f.q - 0.5) * 16, -BASE + 6], b = [k * SIDE + (f.q - 0.5) * 200, -BASE + 78], n = 9, L = 240 * grown.fan; force(g, look, [a, b], { tons: DOWN / 9, t, to: clamp(grown.fan * 3), marks: false, tip: false }); range(n, (j) => { const at = (v) => add(b, [Math.sin(f.a), Math.cos(f.a)], (L * v) / n); force(g, look, [at(j), at(j + 1)], { tons: DOWN / 9, alpha: 1 - j / n, marks: false, tip: false }); }); }
      // around the arch: from the keystone to one foot, then down through the block it stands on
      const ring = archPath(RING, k, 60), J = 13, along = unit(sub(ring[J + 1], ring[J])), split = cubic([k * 5.9, -KEY], [k * 5.9, -KEY + 44], add(ring[J], along, -40), ring[J], 18), path = [...split, ...ring.slice(J + 1), [k * 240, -20], [k * 240, -HI]];
      force(g, look, path, { tons: path.map((p) => (p[1] > -21 ? PUSH.down : PUSH.along)), to: grown.ring, t });
      if (grown.tie > 0) { force(g, look, [[k * 240, -20], [0, -20]], { tons: PUSH.out, pull: true, to: grown.tie, t, tip: false }); shove(g, look, [k * 302, -20], [k, 0], PUSH.out * grown.tie, { k: 18 }); }
    }
    force(g, look, [[0, -TOP], [0, -KEY]], { tons: TONS, to: grown.shaft, t });
    for (const n of range(2 * N)) { const q = [nodes[n][0], -nodes[n][1]]; if (see(q[0] - 30, q[1] - 30, q[0] + 30, q[1] + 30)) plate(g, look, q, { r: 19 }); }
  },
};
