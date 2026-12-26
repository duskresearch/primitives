// A cell with all 46 of its chromosomes, at their true relative lengths. Each X is held from both ends before anything moves, and that is why both halves get everything.
// The cell lies across the page, and stands upright on a phone. One number, go, runs the split from the first pull to two cells.
import { add, clamp, dist, hash, lerp, P, phase, polar, range, smooth, spread, TAU, sub, through, turn, unit, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cellBody, dividing, lumps, mitochondrion, nucleus, tube } from "./parts.mjs";

const R = 150, PSI = 0.3, SIN = Math.sin(PSI), THICK = 6.4, N = 24, FINE = 72, WAIST = 0.42, NUC = 60;
// Lengths of the human chromosomes 1 to 22 and X, in millions of letters. A woman's cell has two of each.
const MB = [248, 242, 198, 190, 182, 171, 159, 145, 138, 134, 135, 133, 114, 107, 102, 90, 83, 80, 59, 64, 47, 51, 156];
const RED = 2; // the one we follow is a chromosome 2
const LATE = [-64, -40], RED0 = [4, 2], CURL = [[-46, 12], [-34, -28], [6, -46], [40, -20], [30, 24], [-6, 32], [-14, 2]]; // CURL: how the red one lies in the ball
// The disc in the middle of the cell: small ones near the center, long ones around the edge with their arms out, as in real cells.
const ORDER = range(46, (j) => j).sort((a, b) => MB[a >> 1] - MB[b >> 1] || a - b), RINGS = [[5, 13], [14, 35], [27, 60]];
const X = range(46, (j) => {
  let n = ORDER.indexOf(j), k = 0; while (n >= RINGS[k][0]) n -= RINGS[k++][0];
  const red = j === RED, t = red ? 1.18 : ((n + 0.3 * hash(j, 2)) / RINGS[k][0]) * TAU + k, rho = RINGS[k][1] * (1 + 0.08 * spread(j, 3)), long = 13 + (36 * MB[j >> 1]) / 248;
  const lie = t + 0.35 * spread(j, 6), seen = Math.hypot(Math.sin(lie) * SIN, Math.cos(lie)), k2 = Math.max(0.5, seen) / (seen || 1), d1 = [Math.sin(lie) * SIN * k2, Math.cos(lie) * k2];
  const tilt = red ? -0.28 : 1.35 * spread(j, 7), away = NUC * 0.8 * Math.sqrt(((j * 0.618 + 0.13) % 1)), at1 = polar(away, j * 2.4 + 0.6), gap = dist(at1, RED0), at0 = red ? RED0 : gap < 34 ? add(RED0, unit(sub(at1, RED0)), 34 + gap * 0.25) : at1; // room around the red one, so it can be seen
  const knots = red ? CURL : range(7, (i) => polar(NUC * 0.88 * Math.sqrt(hash(i, 90 + j)), TAU * hash(i, 190 + j))), wind = through(knots, FINE / 6).slice(0, FINE + 1);
  return { j, red, long, z: rho * Math.sin(t), y: rho * Math.cos(t), at0, d1, d0: turn(d1, tilt), e0: turn([1, 0], tilt), wind, sway: hash(j, 8) * TAU, tone: hash(j, 9) };
}).sort((a, b) => a.red - b.red || a.z - b.z);
const BITS = range(9, (i) => ({ p: polar(R * (0.74 + 0.1 * hash(i, 21)), 0.52 + (i % 5) * 0.46 + (i > 4 ? Math.PI : 0) + 0.1 * spread(i, 22)), size: 25 + 8 * hash(i, 23), rot: TAU * hash(i, 24) }));
const DROPS = range(26, (i) => ({ p: polar(R * (0.6 + 0.3 * hash(i, 31)), TAU * hash(i, 32)), r: 2.4 + 2.6 * hash(i, 33), pale: i % 3 === 0 })).filter((d) => BITS.every((b) => dist(b.p, d.p) > 21));

/** Everything about the split that several parts need, for one value of go. */
function split(go) {
  const D = dividing(R, 1 - phase(go, 0.24, 0.92)), apart = 30 * phase(go, 0.92, 1), pull = phase(go, 0, 0.5);
  return { ...D, apart, pull, lobe: D.c + apart, pole: lerp(103, D.c + 42, phase(go, 0.02, 0.62)) + apart };
}
const place = (p, env) => (env.tall ? [-p[1], p[0]] : p);

export default {
  ask: "How does a cell split in two and give both halves everything?",
  live: true, still: 0.4,
  // coil: loose threads to thick X's. wall: the nucleus dissolves. line: they line up. grow: the fibers. one: the red one is held from one side only. late: it is still out near that side. go: the split
  // calm: clears the specks from under the words when the camera is close
  opening: { coil: 1, wall: 1, line: 1, grow: 1, one: 0, late: 0, go: 0, calm: 0 },
  frame: [-155, -155, 310, 310], tall: [-155, -155, 310, 310],
  title: { set: {}, frame: [-150, -146, 300, 292], tall: [-100, -152, 200, 304], room: [0.45, -0.04, 1.07, 0.98] },
  beats: [
    { say: "The purple ball in the middle of this cell holds its instructions, written on 46 long threads. The cell has already copied every one. We follow the red one.", at: "r", room: [-0.09, -0.01, 0.6, 1.01], set: { coil: 0, wall: 0, line: 0, grow: 0, one: 1 }, frame: [-150, -146, 300, 292], tall: [-100, -152, 200, 304] },
    { say: "Each thread coils up, short and thick. Now you can see its two copies, side by side and tied together at the waist.", at: "l", on: "jelly", room: [0.4, 0, 1.08, 1], set: { coil: 1, wall: 0, line: 0, grow: 0, one: 1, calm: 1 }, frame: [-57, -38, 114, 88], tall: [-36, -40, 72, 84] },
    { say: "The wall of the ball dissolves. Fibers grow in from both ends of the cell and hook the X's at their waists, one end to each copy.", at: "l", set: { line: 0.12, one: 1 }, frame: [-156, -118, 300, 236], tall: [-100, -152, 200, 304] },
    { say: "Both ends pull, like teams in a tug of war. An X held from both sides is dragged to the middle. The red one is held from one side only.", at: "bc", on: "jelly", room: [0, 0.01, 1, 0.8], set: { one: 1, late: 1, calm: 1 }, frame: [-114, -79, 228, 157], tall: [-80, -122, 160, 200] },
    { say: "The whole cell waits for the red one.", size: "l", at: "r", room: [-0.12, -0.02, 0.6, 1.02], set: { one: 1, late: 1, go: -0.3 }, frame: [-150, -150, 300, 300], tall: [-100, -152, 200, 304] },
    { say: "Caught at last. With all 46 held from both sides, the cell cuts the ties at their waists, and every pair comes apart at the same moment.", at: "r", room: [-0.12, -0.02, 0.6, 1.02], set: { late: 1, go: 0.2 }, frame: [-150, -150, 300, 300], tall: [-100, -152, 200, 304] },
    { say: "The two sets are reeled in to opposite ends. Then a belt of protein tightens around the middle of the cell, like a drawstring.", at: "bl", set: { go: 0.6 }, frame: [-235, -128, 470, 262], tall: [-130, -235, 260, 470] },
    { say: "Two cells, each with all 46 threads. Little was left to luck. The two copies of every thread were hooked to opposite ends before any pair came apart.", at: "tl", set: { go: 1 }, frame: [-292, -141, 584, 262], tall: [-130, -292, 260, 584] },
  ],
  play: { say: "Take hold of the end of the cell and pull. Find the point where the belt closes and one cell becomes two.", at: "bl", set: { go: 0.42 }, frame: [-292, -152, 600, 304], tall: [-152, -292, 304, 600] },
  handles: [{ key: "go", min: 0, max: 1, label: "How far the cell has split", from: 9, value: (s) => { const { w } = split(s.go), shut = Math.round(100 * (1 - w / R)); return s.go < 0.04 ? "All 46 are lined up and held from both sides" : s.go < 0.24 ? "The pairs are coming apart" : s.go < 0.92 ? `The two sets are at opposite ends, and the belt is ${shut} percent closed` : "Two cells, each with 46 threads"; }, at: (s, env) => { const q = split(s.go); return place([q.lobe + q.r - 6 + s.go * 0.01, 0], env); }, drag: (p, s, env) => { const x = env.tall ? p[1] : p[0]; let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, q = split(m); q.lobe + q.r - 6 + m * 0.01 < x ? (lo = m) : (hi = m); } return (lo + hi) / 2; } }],
  thumb: 0, strip: [2, 5, 7, 8],
  draw(g, s, env) { g.with({ rot: env.tall ? Math.PI / 2 : 0 }, () => cell(g, s, env)); },
  notes: {
    answer: "Before a cell splits, it copies every thread of DNA and keeps the two copies tied together. Fibers from both ends of the cell catch each pair, one copy from each side. Only when every pair is held from both sides are the ties cut, so each end almost always gets one copy of everything. Biologists call this sorting mitosis.",
    meet: [
      ["Your skin", "Cells deep in your skin split all the time, and the new ones push the old ones up. The whole outer layer is replaced every month or two."],
      ["Cancer drugs", "Paclitaxel, first found in the bark of a yew tree, upsets the fibers. Many cancer cells then pull their threads to three or more ends, get the wrong share, and die."],
      ["An extra thread", "When a pair fails to come apart as an egg or a sperm is made, one cell gets both. Most people with Down syndrome have three copies of chromosome 21 because of this."],
    ],
    number: ["46", "Threads in nearly every kind of cell you have. Red blood cells have none. A fern called adder's tongue has more than 1,000."],
    wrong: ["A cell pinches in two and each half keeps whatever is on its side.", "That is roughly how the small parts are shared. The threads are sorted one by one, and the cell will not start until every pair is held from both sides."],
    about: { name: "Cell division", wiki: "https://en.wikipedia.org/wiki/Cell_division" }, see: ["cells/dna", "plants/branching", "economics/compound-interest"],
  },
};

function cell(g, s, env) {
  const { look } = env, q = split(s.go), { c, r, w, lobe } = q, t = env.t ?? 0, small = 1 - phase(s.go, 0.2, 0.9) * 0.2;
  // ---- the body: one shape until the waist closes, then two drops that round off
  if (!q.apart) cellBody(g, look, q.shape, { r: r * 1.05, seed: 4, rim: 0.045, grain: 1 - s.calm });
  else for (const side of [-1, 1]) { const round = phase(s.go, 0.925, 1), pts = q.shape.filter((p) => p[0] * side >= -0.01).map((p) => { const a = Math.atan2(p[1], p[0] - side * c); return add(P(p, polar(r, a, [side * c, 0]), round), [side * q.apart, 0]); }); cellBody(g, look, through(pts, 4, true), { r, seed: 4 + side, rim: 0.045 * small }); }
  // ---- what floats around in it goes along with the nearer half
  const go = phase(s.go, 0.15, 0.95), along = (p) => { const k = p[0] < 0 ? -1 : 1, v = [lerp(p[0], k * lobe + (p[0] - k * 0.42 * R) * 0.98, go) - k * lobe, p[1] * lerp(1, 0.72, go)], far = Math.hypot(v[0], v[1]), most = r - lerp(20, 25, go); return [k * lobe + v[0] * Math.min(1, most / far), v[1] * Math.min(1, most / far)]; };
  for (const b of BITS) mitochondrion(g, look, { at: add(along(b.p), [1.2 * Math.sin(t * 0.5 + b.rot), 1.2 * Math.cos(t * 0.6 + b.rot)]), size: b.size * small, rot: b.rot });
  for (const d of DROPS) if (Math.abs(d.p[1]) > 46 || Math.abs(d.p[0]) > 118) lumps(g, look, [[...along(d.p), d.r * small]], d.pale ? look.cream : mix(look.teal, look.cream, 0.45), { width: 0.8 });
  // ---- the belt around the waist, far side first
  const tight = phase(s.go, 0.24, 0.92), made = phase(s.go, 0.23, 0.42), belt = (k) => { if (made <= 0 || w < 2.5) return; const arc = range(41, (i) => { const a = (i / 40) * Math.PI; return [k * w * 0.24 * Math.sin(a), -w * 0.955 * Math.cos(a)]; }), thick = Math.min(lerp(5, 11, tight), w * 0.7), col = k > 0 ? look.wheat : mix(look.wheat, look.jelly, 0.6);
    for (const half of made < 1 ? [upto(arc, made / 2), upto([...arc].reverse(), made / 2)] : [arc]) if (half.length > 1) g.cord(half, thick, col, { twist: thick * 1.25, outline: look.edge }); };
  belt(-1);
  nucleus(g, look, { at: [0, 0], r: NUC + 6, open: s.wall, threads: false });
  const back = phase(s.go, 0.8, 0.97); if (back > 0) for (const k of [-1, 1]) nucleus(g, look, { at: [k * lobe, 0], r: 50, open: 1 - back, threads: false, seed: 2 + k });
  // ---- the two ends that the fibers grow from. They start side by side and walk around the ball
  const walk = phase(s.grow, 0, 0.62), poles = [-1, 1].map((k) => s.go > 0 ? [k * (q.pole + 20 * back), 0] : polar(lerp(72, 103, walk), -Math.PI / 2 + k * lerp(0.1, Math.PI / 2, walk)));
  const reach = phase(s.grow, 0.35, 1) * (1 - phase(s.go, 0.5, 0.82)), belly = 78 * lerp(1, 0.55, q.pull), tall = (x) => clamp((w * 0.8 + Math.abs(x) * 1.2) / belly), wool = [], held = [];
  for (let i = 0; i < 17; i++) { const e = lerp(-1, 1, (i + 0.5) / 17); poles.forEach((p, k) => { const o = poles[1 - k], n = Math.round(3 + 21 * Math.min(1, reach * (0.55 + 0.45 * hash(i, 41 + k)))), end = Math.min(1, reach * (0.55 + 0.6 * hash(i, 41 + k))); if (end > 0.01) wool.push(range(n + 1, (m) => { const u = (m / n) * end, x = lerp(p[0], o[0], u); return [x, lerp(p[1], o[1], u) + belly * e * Math.sin(Math.PI * u) * tall(x)]; })); }); }
  poles.forEach((p, k) => { for (let i = 0; i < 22; i++) wool.push([p, polar((10 + 24 * Math.min(1, s.grow * 1.6) * (1 - back)) * (0.7 + 0.5 * hash(i, 60 + k)), (i / 22) * TAU + k, p)]); });
  // ---- where each chromosome is
  const spots = X.map((x) => {
    const u = x.red ? phase(s.line, 0, 1) : phase(s.line, 0.3 * hash(x.j, 11), 0.7 + 0.3 * hash(x.j, 11)), late = x.red ? smooth(s.late) * (1 - phase(1 - s.one, 0.24, 0.56)) : 0, jig = s.line * (1 - phase(s.go, 0, 0.08)) * lerp(1, 0.4, late) * 2.1 * Math.sin(t * 1.25 + x.sway);
    const y1 = x.y * lerp(1, 0.6, q.pull), rest = [x.z * SIN * lerp(1, 0.5, q.pull) + jig, y1], c0 = P(P(x.at0, rest, u), LATE, late), lie = P(x.d0, x.d1, u), ex = P(x.e0, [1, 0], u);
    const coil = phase(s.coil, 0.45 * hash(x.j, 12), 0.55 + 0.45 * hash(x.j, 12)), loose = phase(s.go, 0.78 + 0.1 * hash(x.j, 13), 0.9 + 0.1 * hash(x.j, 13)), gap = q.pull * (q.pole - 15);
    return { x, c0, lie, ex, coil: coil * (1 - loose), loose, gap, late };
  });
  const caught = phase(1 - s.one, 0.02, 0.24); // until then, the fiber from the far end feels around for the red one and misses
  const knot = (p, k) => add(p.c0, p.ex, k * (p.gap + THICK * 0.46));
  for (const p of spots) for (const k of [0, 1]) { if (s.go > 0.8) break; const n = phase(s.grow, 0.45 + 0.25 * hash(p.x.j, 14 + k), 0.72 + 0.28 * hash(p.x.j, 14 + k)) * (p.x.red && k ? lerp(0.86 + 0.07 * Math.sin(t * 1.3), 1, caught) : 1), miss = p.x.red && k ? 1 - caught : 0; if (n < 0.02) continue; const a = poles[k], b = add(P(a, knot(p, k ? 1 : -1), n), [0, miss * (8 + 13 * Math.sin(t * 0.8))]); held.push({ red: p.x.red, l: [a, add(P(a, b, 0.5), [0, (b[1] - a[1]) * 0.1]), b] }); }
  const pen = (ls, dark, light, th) => { if (ls.length) g.line(ls, { stroke: dark, thick: th * 1.75 }).line(ls, { stroke: light, thick: th }); };
  pen(wool, mix(look.wheat, look.skin, 0.45), look.cream, 0.95); pen(held.filter((h) => !h.red).map((h) => through(h.l, 6)), mix(look.wheat, look.edge, 0.42), shade(look.wheat, 0.3), 1.15); pen(held.filter((h) => h.red).map((h) => through(h.l, 6)), mix(look.wheat, look.edge, 0.7), shade(look.wheat, 0.62), 2.3);
  for (const p of poles) lumps(g, look, [[p[0] - 2, p[1], 4.2], [p[0] + 2.4, p[1] + 1.4, 4.2]], look.wheat, { width: 1 });
  // ---- the chromosomes, far ones first
  const color = (x) => (x.red ? look.line : mix(look.stain, look.skin, 0.05 + 0.24 * x.tone)), px = g.px;
  for (const p of spots) for (const k of [-1, 1]) {
    const { x, coil } = p, trail = Math.min(1, q.pull * 2.4) * (1 - p.loose), th = lerp(1.5, THICK, coil ** 1.4), c = p.c0, ln = lerp(1, 0.82, trail);
    const n = coil < 1 ? FINE : N, pts = range(n + 1, (i) => {
      const v = i / n - WAIST, u = Math.hypot(v, 0.09) - 0.09, lx = k * (p.gap + THICK * 0.46 + (1 - trail) * x.long * 0.5 * u ** 1.7 - trail * Math.min(x.long * 0.72, p.gap + 4) * u), ly = v * x.long * ln, b = [c[0] + p.ex[0] * lx + p.lie[0] * ly, c[1] + p.ex[1] * lx + p.lie[1] * ly];
      if (coil >= 1) return b; const f = x.wind[(i * FINE) / n], a = p.loose > 0 ? [k * lobe + f[0] * 0.76, f[1] * 0.76] : [f[0] + k * 0.8, f[1] + k * 0.8]; return P(a, b, coil);
    });
    if (th < 3.2) { g.line(pts, { stroke: x.red ? look.edge : shade(color(x), -0.35), thick: th * (x.red ? 1.5 : 1) + (x.red ? 1.6 * px : 0.6 * px) }).line(pts, { stroke: color(x), thick: th * (x.red ? 1.5 : 0.8) }); continue; }
    tube(g, look, pts, th, color(x), { bands: th > 5.5 && THICK > 8 * px ? THICK * 0.62 : 0, seed: x.j }); if (coil > 0.9) g.circle(knot(p, k), THICK * 0.3 * coil, { fill: shade(color(x), 0.45), stroke: look.edge, width: 0.8 });
  }
  // in the ball the red one goes over some threads and under others
  for (const p of spots) { const k = 1 - phase(p.coil, 0, 0.3); if (k <= 0 || p.x.red || p.x.j % 7 !== 3) continue; for (const side of p.loose > 0 ? [-1, 1] : [1]) { const pts = p.x.wind.map((f) => (p.loose > 0 ? [side * lobe + f[0] * 0.76, f[1] * 0.76] : [f[0] + 0.8, f[1] + 0.8])); g.line(pts, { stroke: shade(color(p.x), -0.35), thick: 1.5 * k + 0.6 * px }).line(pts, { stroke: color(p.x), thick: 1.2 * k }); } }
  belt(1);
}
