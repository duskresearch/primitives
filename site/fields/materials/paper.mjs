// A paper bag in the rain, and the sheet at the bottom of it cut across, so that the fibers and the holds between them are seen from the side.
import { TAU, add, clamp, hash, lerp, phase, range, smooth, spread, through, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ball, bond, drop, force, hand } from "./parts.mjs";

// ---- The sheet, in units of its own. Fibers are flattened tubes: three rows of them come toward us, and two rows run from left to right between them
const K = 0.02, FH = 44, GAP = 12, ROW = (j) => 28 + j * (FH + GAP), DEEP = ROW(4) + 28, HALF = 95, MAIN = 2;
const ENDS = [0, 2, 4].flatMap((j) => range(13, (i) => ({ j, x: j === MAIN ? (i - 6) * 222 + (i === 6 ? 0 : 12 * spread(i, 3)) : (i - 6) * 218 + 96 * (j ? 1 : -1) + 14 * spread(i + j * 20, 3), w: HALF - 10 * hash(i + j * 20, 4) * (i === 6 && j === MAIN ? 0 : 1), id: i + j * 20 })));
const LONG = [[1, -1400, 128], [1, 356, 1400], [3, -1400, -330], [3, -296, 470], [3, 500, 1400]].map(([j, a, b], i) => ({ j, a, b, id: 100 + i }));
const pulp = (look, id) => mix(mix(look.cream, look.wood, 0.3), hash(id, 5) < 0.5 ? look.wood : look.cream, 0.3 * hash(id, 6));
const float = (id, x, y, a, t) => (a <= 0 ? { at: [0, 0], rot: 0 } : { at: [a * (0.3 * x + 90 * spread(id, 11)) + a * 5 * Math.sin(t * 0.7 + id), a * (1.5 * (y - DEEP / 2) + 90 * spread(id, 12)) + a * 6 * Math.sin(t * 0.9 + id * 2)], rot: a * (0.75 * spread(id, 13) + 0.03 * Math.sin(t * 0.8 + id)) });

/** A wood fiber: a flattened tube. Cut across (end), it shows its wall, laid down in layers like onion skin, around the slit where its hollow has closed. From the side it shows the pits that sap once passed through. */
function tube(g, look, pts, h, c, end, id) {
  const A = pts[0], Z = pts.at(-1), n = pts.length - 1, rough = (x, k) => 1.1 * wobble(x / 17, id + k), cap = (p, s, k) => { const wide = 19 + 5 * hash(id + k, 21), lean = 5 * spread(id + k, 22); return range(17, (i) => { const a = -Math.PI / 2 + (i / 16) * Math.PI, m = Math.cos(a); return [p[0] + s * wide * m ** 0.85, p[1] + (s * h * Math.sin(a)) / 2 + lean * m + lerp(rough(p[0], 1), rough(p[0], 2), 0.5 + (s * Math.sin(a)) / 2)]; }); };
  const up = pts.map(([x, y]) => [x, y - h / 2 + rough(x, 1)]), lo = pts.map(([x, y]) => [x, y + h / 2 + rough(x, 2)]), shape = [...up, ...cap(Z, 1, 0), ...[...lo].reverse(), ...cap(A, -1, 1)], ink = shade(c, -0.36);
  g.line([up, lo].flatMap((e, k) => e.flatMap((q, i) => (i % 4 !== 1 ? [] : range(end ? 2 : 1, (m) => { const w = i * 2 + m + k * 50, x = q[0] + 9 * spread(w, id + 5), l = 3 + 4.5 * hash(w, id + 6), d = k ? 1 : -1; return through([[x, q[1]], [x + 1.6 * spread(w, id + 7), q[1] + d * l * 0.6], [x + 4 * spread(w, id + 8), q[1] + d * l]], 4); })))), { stroke: shade(c, -0.12), width: 1, alpha: 0.75 }); // loose threads on its skin
  g.poly(shape, { fill: g.linear([0, A[1] - h / 2], [0, A[1] + h / 2], [[0, shade(c, 0.4)], [0.16, shade(c, 0.2)], [0.5, c], [1, shade(c, -0.26)]]), stroke: look.edge, width: 1.7, join: "round" });
  if (end) { const L = A[0] - 3, W = Z[0] + 3, mid = (x) => A[1] + 2.4 * Math.sin(((x - L) / (W - L)) * 5 + id) + 0.8 * wobble(x / 9, id + 3), ring = (t) => shape.map(([x, y]) => { const q = clamp(x, L, W); return [lerp(x, q, t), lerp(y, mid(q), t)]; });
    g.line([0.2, 0.36, 0.52, 0.68].map((t) => { const r = ring(t); return [...r, r[0]]; }), { stroke: ink, width: 0.9, alpha: 0.5 }).poly(ring(0.8), { fill: shade(c, -0.14), alpha: 0.7 });
    const slit = (k) => range(25, (i) => { const u = i / 24, x = lerp(L, W, u); return [x, mid(x) + k * (0.5 + 2 * Math.sin(u * Math.PI) ** 0.5 * (0.75 + 0.35 * wobble(x / 13, id + 4)))]; }); g.poly([...slit(-1), ...slit(1).reverse()], { fill: shade(look.wood, -0.72) }).line(slit(1.35), { stroke: shade(c, 0.42), width: 1.2, alpha: 0.85 }); }
  else { const at = (u, v) => { const k = clamp(u * n, 0, n - 0.001), i = Math.floor(k), f = k - i; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f) + v * h]; }, long = Z[0] - A[0];
    g.line([-0.33, -0.2, -0.05, 0.1, 0.24, 0.36].map((v, k) => pts.map(([x, y]) => [x, y + v * h + 1.5 * wobble(x / 40, k + id)])), { stroke: ink, width: 0.9, alpha: 0.42 });
    for (let k = 0; k < Math.floor(long / 27); k++) { const u = ((k + 0.2 + 0.6 * hash(k, id + 9)) * 27) / long, q = at(u, (hash(k, id + 10) < 0.5 ? -0.16 : 0.13) + 0.05 * spread(k, id + 11)); g.ellipse(q, 3.9, 3, { fill: shade(c, 0.12), stroke: ink, width: 1, alpha: 0.75 }).ellipse(q, 1.1, 0.9, { fill: shade(c, -0.42), alpha: 0.8 }); } }
}
/** The holds in one contact, from x0 to x1: knobs on both fibers, and water between them up to `front`. off: how far the upper fiber has been pulled along. */
function holds(g, look, x0, x1, top, low, front, off = 0) {
  const step = 11.5, n = Math.floor((x1 - x0) / step), clay = look.clay; for (let i = 0; i <= n; i++) {
    const x = x0 + (i + 0.5) * ((x1 - x0) / (n + 1)), a = [x, top(x) + 2.6], b = [x, low(x) - 2.6], wet = phase(front - x, 0, 16), d = ((off / step + 0.5) % 1) - 0.5, slip = off > 0.5 ? clamp(1.4 - Math.abs(d) * 4) : 1, u = [x + (off > 0.5 ? d * step : 0), a[1]];
    if (wet < 1) bond(g, look, u, b, { r: 2.7, whole: (1 - wet) * slip * clamp((15 - b[1] + a[1]) / 5) });
    if (wet > 0) { const m = Math.max(1, Math.round((b[1] - a[1] - 5) / 6)); for (let k = 1; k <= m; k++) ball(g, look, [x + 2.4 * spread(i * 5 + k, 2), lerp(a[1], b[1], k / (m + 1))], 2.6 * wet, shade(look.water, 0.18)); }
    ball(g, look, u, 2.7, clay); ball(g, look, b, 2.7, clay); }
}
function sheet(g, look, { soak, wet, apart, off, t, view, near }) {
  const see = (x, w) => x + w > view[0] - 60 && x - w < view[2] + 60, front = lerp(-HALF - 14, HALF + 26, wet), lift = (x) => 17 * clamp(wet * 7) * phase(front - x, 0, 95) * (1 - apart), y0 = -4 - 40 * apart, dark = mix(shade(look.wood, -0.6), look.edge, 0.4), wave = (y) => range(40, (i) => { const x = lerp(-1420, 1420, i / 39); return [x, Math.min(DEEP + 4 + 260 * apart, y + 5 * wobble(x / 90, 8))]; });
  const out = 260 * apart; g.poly([[-1400, y0 - out], [1400, y0 - out], [1400, DEEP + 4 + out], [-1400, DEEP + 4 + out]], { fill: dark, alpha: 1 - phase(apart, 0, 0.2) });
  if (soak > 0) g.poly([...wave(lerp(DEEP + 10, y0 - out - 6, soak)), [1420, DEEP + 4 + out], [-1420, DEEP + 4 + out]], { fill: g.linear([0, -out], [0, DEEP + out], [[0, shade(look.water, 0.22)], [1, shade(look.water, -0.18)]]) });
  const top1 = (x) => ROW(1) + FH / 2 - lift(x), low2 = () => ROW(2) - FH / 2;
  for (const f of LONG) { const xs = range(Math.max(8, Math.round((f.b - f.a) / 7)), (i, n) => i), n = xs.length - 1, m = f.id === 100, F = float(f.id, clamp((f.a + f.b) / 2, -500, 500), ROW(f.j), apart, t), a = clamp(f.a, -1e4, 1e4), pts = xs.map((i) => { const x = lerp(a, f.b, i / n); return [x + (m ? off : 0) - (apart > 0 ? 0 : 0), ROW(f.j) - (m ? lift(x + off) : f.j === 1 ? lift(HALF) : 0)]; });
    g.with({ at: add(F.at, [clamp((f.a + f.b) / 2, -500, 500), ROW(f.j)]), rot: F.rot * 0.35 }, () => g.with({ at: [-clamp((f.a + f.b) / 2, -500, 500), -ROW(f.j)] }, () => tube(g, look, pts, FH, pulp(look, f.id), false, f.id))); }
  for (const e of ENDS) { if (!see(e.x, e.w + 300 * apart)) continue; const F = float(e.id, e.x, ROW(e.j), apart, t); g.with({ at: add(F.at, [e.x, ROW(e.j) - (e.j === 0 ? lift(e.x) : 0)]), rot: F.rot }, () => tube(g, look, range(25, (i) => [lerp(-e.w + 20, e.w - 20, i / 24), 0]), FH, pulp(look, e.id), true, e.id)); }
  if (near > 0 && apart < 0.3) g.with({ alpha: near * (1 - apart / 0.3) }, () => { for (const e of ENDS) { if (!see(e.x, e.w)) continue; const x0 = e.x - e.w + 9, x1 = e.x + e.w - 9, main = e.j === MAIN && Math.abs(e.x) < 1, over = (j) => LONG.find((l) => l.j === j && e.x > l.a && e.x < l.b), w1 = (late) => lerp(x0 - 16, x1 + 20, clamp((soak + wet) * 0.9 - late));
      if (e.j > 0 && over(e.j - 1)) holds(g, look, x0, Math.min(x1, over(e.j - 1).b + 16), main || e.j === 2 ? (x) => ROW(1) + FH / 2 - (main || e.x < 0 ? lift(x) : lift(HALF)) : (x) => ROW(e.j - 1) + FH / 2, () => ROW(e.j) - FH / 2, main ? front : e.j === 2 ? (e.x < 0 ? w1(0.15) : w1(0.9)) : w1(0), main ? off : 0);
      if (e.j < 4 && over(e.j + 1)) holds(g, look, x0, Math.min(x1, over(e.j + 1).b + 16), () => ROW(e.j) + FH / 2 - (e.j === 0 ? lift(e.x) : 0), (x) => ROW(e.j + 1) - FH / 2 - (e.j === 0 ? lift(x) : 0), e.j === 0 ? w1(1.2) : w1(0.1)); } });
  return { front, top1, low2 };
}

// ---- The bag, 420 wide, and what is in it
const BAG = { w: 210, h: 560, side: 92 }, ZIG = range(43, (i) => [lerp(-210, 210, i / 42), -560 + (i % 2 ? 9 : 0)]);
const HEAP = [[-128, -596, 66], [8, -612, 70], [136, -590, 64], [-58, -650, 60], [84, -660, 58]], FALLS = [[-40, 0.05, 68, 700], [66, 0.24, 62, 560], [-96, 0.44, 64, 470], [22, 0.62, 66, 330]];
function orange(g, look, p, r, i, rot = 0) { const c = mix(look.fire, look.copper, 0.32); g.circle(p, r, { fill: g.radial(add(p, [-r * 0.36, -r * 0.42]), r * 1.5, [[0, shade(c, 0.42)], [0.35, c], [1, shade(c, -0.42)]]), stroke: look.edge, width: 1.6 }); for (let k = 0; k < 34; k++) { const a = hash(k + i * 40, 1) * TAU + rot, q = r * 0.9 * Math.sqrt(hash(k + i * 40, 2)); g.circle([p[0] + q * Math.cos(a), p[1] + q * Math.sin(a)], r * 0.022, { fill: shade(c, -0.35), alpha: 0.6 }); }
  const s = add(p, [r * 0.42 * Math.cos(rot - 1), r * 0.42 * Math.sin(rot - 1)]); g.poly(range(10, (k) => { const a = (k / 10) * TAU, q = r * (k % 2 ? 0.05 : 0.13); return [s[0] + q * Math.cos(a), s[1] + q * Math.sin(a)]; }), { fill: shade(look.bottle, 0.15), stroke: look.edge, width: 0.8 }); }
function bag(g, look, wet, burst) {
  const c = mix(look.wood, look.cream, 0.5), W = BAG.w, S = BAG.side, dy = -34, rag = (n) => range(n + 1, (i) => [lerp(W, -W, i / n), (i % 2 ? -26 : 8) * burst * (0.5 + hash(i, 4)) - 74 * burst * Math.sin((i / n) * Math.PI) ** 2]), under = rag(22), pen = { stroke: look.edge, width: 1.7, join: "round" };
  for (const [x, z] of [[40, 1], [0, 0]]) { const h = through([[x - 92, -520 + z * dy], [x - 86, -640 + z * dy], [x - 18, -742], [x * 0.2 + 12, -752], [x + 76, -640 + z * dy], [x + 92, -520 + z * dy]], 10); if (z) g.line(h, { stroke: look.edge, thick: 13 }).line(h, { stroke: shade(c, -0.22), thick: 9 }); }
  g.poly([[-W + 16, -548], [-W + S * 0.55, -560 + dy], [W + S, -560 + dy], [W, -548], [W, -470], [-W, -470]], { fill: shade(c, -0.5), ...pen }); HEAP.forEach((o, i) => { const k = burst * 1.2 - (4 - i) * 0.03; orange(g, look, [o[0], o[1] + 260 * smooth(clamp(k))], o[2], i, 1.4 * k); });
  FALLS.forEach(([x, at, r, far], i) => { const u = clamp((burst - at) / (1 - at)); if (u > 0) orange(g, look, [x + 60 * spread(i, 9) * u, -210 + (far + 210) * u * u], r, i + 9, 1.8 * u * spread(i, 7)); });
  const edge = (y, x) => y + 13 * wobble(x / 46, 3) + 7 * wobble(x / 17, 4), level = lerp(20, -330, wet), face = [...ZIG, ...under], side = [[W, -560], [W + S, -560 + dy], [W + S, dy + 6 - 20 * burst], [W + S * 0.5, dy * 0.5 - 40 * burst], [W, -2]];
  g.poly(side, { fill: g.linear([W, 0], [W + S, 0], [[0, shade(c, -0.26)], [0.5, shade(c, -0.14)], [0.52, shade(c, -0.38)], [1, shade(c, -0.44)]]), ...pen }); g.poly(face, { fill: g.linear([-W, -500], [W, 0], [[0, shade(c, 0.2)], [0.5, c], [1, shade(c, -0.12)]]), ...pen });
  if (wet > 0) { const damp = (x0, x1, y) => [...range(30, (i) => { const x = lerp(x0, x1, i / 29); return [x, edge(level, x) + y]; }), [x1, 60], [x0, 60]]; g.with({ clip: face }, () => g.poly(damp(-W, W, 0), { fill: shade(c, -0.42), alpha: 0.72 }).line(range(30, (i) => { const x = lerp(-W, W, i / 29); return [x, edge(level, x)]; }), { stroke: shade(c, -0.58), width: 1.6, alpha: 0.8 })); g.with({ clip: side }, () => g.poly(damp(W, W + S, dy * 0.6), { fill: shade(c, -0.62), alpha: 0.6 })); }
  if (burst > 0) { const flap = [[-82, -92], [-74, -40], [-58, -6], [-44, 22], [-30, 16], [-16, 44], [-2, 34], [12, 48], [26, 24], [40, 28], [52, -8], [66, -46], [76, -96]].map(([x, y]) => [x, lerp(-60, y, burst)]); g.poly(flap, { fill: g.linear([-60, -90], [60, 40], [[0, shade(c, -0.36)], [1, shade(c, -0.52)]]) }).line(flap, { ...pen }).line([[[-30, -70], [-24, -20], [-34, 8]], [[20, -74], [14, -26], [24, 10]]], { stroke: shade(c, -0.62), width: 1.1, alpha: 0.7 }); }
  g.line([[[-W + 34, -545], [-W + 34, -30 - 40 * burst]], [[W - 34, -545], [W - 34, -30 - 40 * burst]]], { stroke: shade(c, -0.3), width: 1, alpha: 0.6 }).line([[-150, -430], [-162, -300], [-140, -190]], { stroke: shade(c, 0.4), width: 1.2, alpha: 0.7 }).line([[110, -470], [128, -360], [102, -250], [120, -120]], { stroke: shade(c, -0.32), width: 1.1, alpha: 0.6 });
  const h = through([[-92, -508], [-86, -632], [-16, -742], [14, -752], [80, -632], [92, -508]], 10); g.line(h, { stroke: look.edge, thick: 14 }).line(h, { stroke: c, thick: 10 }).line(h.map((p) => add(p, [-1.6, -1.6])), { stroke: shade(c, 0.4), thick: 3, dash: [9, 7] });
}

const near = (x, y, w, h) => [x * K, y * K, w * K, h * K], edgeAt = (wet) => lerp(-HALF - 14, HALF + 26, wet), taken = (wet) => clamp((edgeAt(wet) + HALF - 17) / (2 * HALF - 18)), hold = (wet) => 1 - 0.92 * taken(wet); // taken: the share of the holds that the water has reached
export default {
  ask: "Why does wet paper fall apart?",
  live: true, still: 0.6,
  opening: { stain: 0, burst: 0, rain: 0, soak: 0, wet: 0, apart: 0, off: 0, pull: 0, bead: 0, press: 0, play: 0 },
  frame: [-560, -850, 1120, 930], tall: [-400, -870, 800, 1000],
  title: { set: { stain: 1, burst: 0.86, rain: 1 }, frame: [-870, -640, 1490, 931], tall: [-400, -740, 800, 1000], room: [0, 0, 1, 1], tallRoom: [0, 0.05, 1, 0.8], at: "bl" },
  beats: [
    { say: "Oranges go home in a paper bag. The bag is wood, pulled apart into fibers and pressed flat.", set: {}, frame: [-450, -850, 900, 930], tall: [-400, -870, 800, 1000], at: "l" },
    { say: "Cut across the bottom of the bag, and there they are: flattened fibers, each thinner than a hair. No glue is needed to hold them.", set: {}, frame: near(-330, -40, 660, 372), tall: near(-142, -40, 284, 372), at: "tc" },
    { say: "Where two fibers touch, their surfaces hold on to each other at thousands of tiny points. (They are drawn far too large and too few.)", set: {}, frame: near(-118, 52, 236, 148), tall: near(-80, -16, 160, 208), room: [0, 0, 1, 1], at: "bl", on: "tin" },
    { say: "Water holds on to paper harder than paper holds on to itself.", size: "l", set: { soak: 0.4, bead: 1 }, frame: near(-420, 60, 900, 562), tall: near(-440, 40, 350, 440), room: [0, 0, 1, 1], tallRoom: [0, 0.06, 1, 0.84], at: "br" },
    { say: "It slips in between the fibers and takes the holds, one after another. The paper lets go of itself and holds the water.", set: { soak: 1, wet: 0.72 }, frame: near(-150, 20, 300, 178), tall: near(-84, 30, 168, 220), at: "br" },
    { say: "With their holds gone, the fibers drift apart.", set: { soak: 1, wet: 1, apart: 0.8 }, frame: near(-560, -360, 1120, 1000), tall: near(-330, -330, 660, 960), room: [0, 0, 1, 1], at: "bc" },
    { say: "The wet bottom of the bag can't carry anything now, and the oranges go through it.", set: { stain: 1, burst: 1, rain: 1, soak: 1, wet: 1, apart: 0.8 }, frame: [-470, -520, 940, 1120], tall: [-400, -560, 800, 1160], at: "r" },
    { say: "Water took the holds and left the fibers whole. Press them flat and dry them, and they take hold of each other again, as a new sheet.", set: { stain: 1, burst: 1, soak: 0.25, wet: 0, apart: 0, press: 1 }, frame: near(-420, -240, 840, 770), tall: near(-250, -240, 500, 770), at: "bl" },
  ],
  play: { say: "Pull the fiber with the blue arrow while it is dry. Then let in water, and find how little it takes to make the fiber slip.", set: { press: 0, soak: 0, wet: 0, pull: 0.25, play: 1 }, frame: near(-130, -11, 320, 210), tall: near(-122, 0, 312, 290), at: "tc" },
  handles: [
    { key: "pull", min: 0, max: 1, label: "How hard the fiber with the blue arrow is pulled", value: (s) => (s.pull > hold(s.wet) ? "The fiber slides off" : `The holds take the whole pull. ${((n) => (n > 1 ? `They could take ${n} times as much` : "They can take no more"))(Math.round((hold(s.wet) / Math.max(0.01, s.pull)) * 10) / 10)}`), from: 9, at: (s) => [(150 + 3 * s.pull + Math.max(0, s.pull - hold(s.wet)) * 120) * K, ROW(1) * K] },
    { key: "wet", min: 0, max: 1, label: "How far the water has come in", value: (s) => (taken(s.wet) <= 0 ? "The contact is dry and all of its holds are whole" : `Water has taken ${Math.round(taken(s.wet) * 100)} percent of the holds`), from: 9, at: (s) => [edgeAt(s.wet) * K, (ROW(2) - FH / 2 - 6) * K] },
  ],
  draw(g, s, env) {
    const { look, view, px } = env, t = env.t ?? 0, wide = view[2] - view[0], close = 1 - phase(wide, 38, 52), P = s.play > 0.5;
    if (close < 1) {
      hand(g, look, { at: [10, -752], scale: 1.9, rot: -0.5, sleeve: 460 });
      bag(g, look, s.stain, s.burst);
      if (s.rain > 0) g.line(range(90, (i) => { const u = (hash(i, 2) + t * (1.1 + 0.5 * hash(i, 3))) % 1, x = lerp(view[0] - 200, view[2] + 60, hash(i, 1)), y = lerp(view[1] - 80, view[3] + 40, u), l = 34 + 40 * hash(i, 4); return [[x + 0.22 * (y - view[1]) * 0.4, y], [x + 0.22 * (y - view[1]) * 0.4 + l * 0.12, y + l]]; }), { stroke: shade(look.water, 0.25), width: 2, alpha: 0.75 * s.rain });
    }
    if (close > 0) {
      const v = view.map((q) => q / K), slack = P ? hold(s.wet) : 1, off = P ? 3 * s.pull + Math.max(0, s.pull - slack) * 120 : 0, soak = P ? Math.max(0.02, phase(s.wet, 0, 0.35)) * (s.wet > 0 ? 1 : 0) : s.soak, wet = P ? lerp(0, 1, s.wet) : s.wet;
      g.with({ alpha: close }, () => { g.flood(look.ground); g.with({ scale: K }, () => {
        if (s.bead > 0) for (const [x, r, k] of [[-270, 86, 1], [-40, 30, 0.7], [330, 22, 0.8]]) { const d = r * s.bead, y = DEEP - 6; g.poly([...range(25, (i) => { const u = i / 24, a = Math.PI * u; return [x - d * 1.2 * Math.cos(a), y + d * 1.75 * k * Math.sin(a) ** 1.25]; })], { fill: g.linear([x - d, y], [x + d * 0.7, y + d * 1.7], [[0, alpha(shade(look.water, 0.1), 0.95)], [0.6, alpha(shade(look.water, 0.35), 0.85)], [1, alpha(shade(look.water, 0.7), 0.9)]]), stroke: look.edge, width: 1.6 }).line(range(8, (i) => { const a = Math.PI * (0.2 + i * 0.045); return [x - d * 0.86 * Math.cos(a), y + d * 1.3 * k * Math.sin(a)]; }), { stroke: look.spark, thick: d * 0.09 }); }
        const m = sheet(g, look, { soak, wet, apart: s.apart, off, t, view: v, near: 1 - phase(px / K, 0.62, 1.05) });
        if (s.press > 0) { const q = 1 - smooth(s.press), c = look.steel; for (const e of [-1, 1]) { const y = e < 0 ? -8 - 420 * q : DEEP + 8 + 420 * q; g.rect(-1400, e < 0 ? y - 120 : y, 2800, 120, { fill: g.linear([0, e < 0 ? y - 120 : y], [0, e < 0 ? y : y + 120], [[0, shade(c, 0.4)], [0.3, c], [1, shade(c, -0.36)]]), stroke: look.edge, width: 1.8 }); for (const x of [-250, 0, 250]) force(g, look, { at: [x, e < 0 ? y - 218 : y + 218], dir: [0, -e], size: 0.86, kind: "squeeze", wide: 26 }); } }
        if (P) { const w = 1 - phase(s.wet, 0, 0.14); if (w > 0) drop(g, look, { at: [edgeAt(s.wet), ROW(2) - FH / 2 - 2], r: lerp(5, 12.5, w) * phase(s.play, 0.5, 1), alpha: clamp(w * 3) }); }
        if (P) force(g, look, { at: [162 + off, ROW(1)], dir: [1, 0], size: 0.72 * Math.min(s.pull, slack), wide: 13, alpha: phase(s.play, 0.5, 1) });
      }); });
    }
  },
  notes: {
    answer: "Paper is wood fibers pressed flat, and they hold without glue. Where two fibers touch, their surfaces hold on to each other through weak pulls between molecules. Hydrogen bonds are the best known. Water makes the same links with the fibers, and more readily, so it slips in between, takes the holds over, and the fibers come apart.",
    meet: [
      ["Recycling", "Old paper is stirred in water until its fibers float free. Drained, pressed and dried, they are paper again."],
      ["Paper towels", "They are treated so that some holds last in water. Plain wet paper can keep less than a tenth of its strength, treated paper up to about a third."],
      ["A greasy pizza box", "Oil soaks in and makes the paper see-through, but it can't take the holds, so the box stays strong."],
    ],
    number: ["10%", "Plain paper can keep less than this share of its strength when it is soaked."],
    wrong: ["Water dissolves the paper.", "The fibers don't dissolve. They come apart whole, and they can be pressed into paper again."],
    about: { name: "Wet strength", wiki: "https://en.wikipedia.org/wiki/Wet_strength" }, see: ["bookbinding/paper-grain", "chemistry/hydrogen-bond", "joinery/wood-movement", "textiles/felting"],
  },
};
