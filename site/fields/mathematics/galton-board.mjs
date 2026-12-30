import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, mod, part, range, smooth, through } from "../../engine/math.mjs";
import { ramp, shade } from "../../engine/color.mjs";
import { LINE, R, SUN, binAt, choose, pegAt, pegboard, point, tosses, trail3 } from "./parts.mjs";

// Eight rows of pegs. A bounce is a short free fall from the top of one peg to the top of the next, so every line here is a chain of parabolas.
const N = 8, GAP = 78, BOARD = { at: [0, 0, 0], rows: N, gap: GAP, high: 330 }, UP = 17 + R, DY = GAP * 0.866, TOP = 88, MOUTH = -N * DY + GAP * 0.42, FLOOR = MOUTH - 330 + R;
const sum = (a) => a.reduce((p, q) => p + q, 0), binX = (k) => (k - N / 2) * GAP;
/** One ball's whole way: turns (0 left, 1 right), how hard it bounces off each peg, and where it comes to rest. Time counts in bounces. */
function flight(turns, lift, rest) {
  const hops = []; let k = 0;
  turns.forEach((s, n) => { const [x, y] = pegAt(BOARD, n, k), b = lift(n); hops.push([x, y + UP, s ? 1 : -1, b, DY + b]); k += s; });
  const g0 = DY + 40, t0 = Math.sqrt((TOP - UP) / g0), [lx, ly, , b, a] = hops.at(-1), drop = ly - rest[1], tEnd = (b + Math.sqrt(b * b + 4 * a * drop)) / (2 * a), total = t0 + N - 1 + tEnd;
  const at = (t) => {
    if (t <= t0) return [0, TOP - g0 * Math.max(0, t) ** 2, R];
    const u = Math.min(t, total) - t0, n = Math.min(N - 1, Math.floor(u)), [x, y, d, b1, a1] = hops[n], v = u - n, fell = y + b1 * v - a1 * v * v, e = n === N - 1 ? smooth(part(y - fell, DY * 0.9, DY + 130)) : 0;
    return [n === N - 1 ? lerp(lx + d * Math.min(v, 1) * (GAP / 2), rest[0], e) : x + d * v * (GAP / 2), fell, R];
  };
  const line = (t) => { const out = [], e = Math.min(t, total); for (let n = -1; n < N; n++) { const m = n === N - 1 ? 26 : n < 0 ? 3 : 16, from = n < 0 ? 0 : t0 + n, to = n < 0 ? t0 : n === N - 1 ? total : t0 + n + 1; for (let i = 0; i < m; i++) { const q = lerp(from, to, i / m); if (q >= e) return [...out, at(e)]; out.push(at(q)); } } return [...out, at(e)]; };
  return { at, line, total, k };
}
// Every way down, by bin. Each way is one of the 256 lists of eight lefts and rights. Balls that share a step bounce a little differently, so the lines fan out.
const WAYS = range(N + 1, (k) => range(256, (i) => range(N, (n) => (i >> (N - 1 - n)) & 1)).filter((w) => sum(w) === k));
const nets = WAYS.map((ways, k) => { const seats = new Map(); ways.forEach((w, i) => { let at = 0; w.forEach((s, n) => { const key = `${n} ${at} ${s}`; if (!seats.has(key)) seats.set(key, []); seats.get(key).push(i); at += s; }); });
  return ways.map((w, i) => { let at = 0; const lift = w.map((s, n) => { const q = seats.get(`${n} ${at} ${s}`); at += s; return q.length === 1 ? 44 : lerp(14, 14 + Math.min(118, q.length * 14), q.indexOf(i) / (q.length - 1)); }), m = ways.length; return flight(w, (n) => lift[n], [binX(k) + (m === 1 ? 0 : (i / (m - 1) - 0.5) * Math.min(62, m * 5)), FLOOR]).line(99); }); });
// Two crowds of 256: one ball for each way, sent in a mixed order, and balls that choose for themselves.
const crowd = (list, seed) => { const n = Array(N + 1).fill(0); return list.map((w, i) => { const k = sum(w), j = n[k]++, rest = binAt(BOARD, k, j); return { ...flight(w, (q) => 26 + 50 * hash(i * 9 + q, seed), rest), j, from: i * 0.21, rest }; }); };
const EACH = crowd(WAYS.flat().map((w, i) => [hash(i, 5), w]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), 6), thrown = new Map();
const byChance = (seed) => { if (!thrown.has(seed)) { if (thrown.size > 6) thrown.clear(); thrown.set(seed, crowd(range(256, (i) => tosses(i, N, seed)), 8)); } return thrown.get(seed); };
const FIRST = tosses(0, N, 1), START = sum(FIRST), LONG = 256 * 0.21 + 13, ONE = flight(FIRST, (n) => 30 + 40 * hash(n, 2), [binX(START), FLOOR]);
// When one ball has gone down each way, the red ball is one of the seventy in the middle bin: this one.
const RED = EACH.find((q) => q.k === N / 2 && q.j === 2);
const topOf = (k, n) => binAt(BOARD, k, n - 1)[1] + R, BELL = through([[-GAP * 4.6, FLOOR - R + 3], ...range(N + 1, (k) => [binX(k), topOf(k, choose(N, k))]), [GAP * 4.6, FLOOR - R + 3]], 12).map(([x, y]) => [x, y, R]);
/** On a phone the board stands up straighter, so it fills the tall screen. */
const tilt = (s, env) => (env.tall && s.pitch < 80 ? lerp(80, s.pitch, clamp(s.yaw / 21)) : s.pitch);
const low = (pitch) => { const a = (pitch * Math.PI) / 180; return FLOOR + (R + (20 - R) * Math.cos(a)) / Math.sin(a) - R; }; // where a ball is seen whole, resting against the rail that is 20 high
const seat = (s, pitch) => { const k = clamp(s.bin, 0, N); return [binX(k), low(pitch), R + 26 * Math.sin(Math.PI * (k - Math.floor(k)))]; }, flat = ([x, y, z], pitch) => { const a = (pitch * Math.PI) / 180; return [x, -(y * Math.sin(a) + z * Math.cos(a))]; };
const PACE = 6; // bounces in a second
/** The piece of a line between two shares of its length. */
const cut = (l, a, b) => { if (a <= 0 && b >= 1) return l; const n = l.length - 1, at = (v) => { const i = Math.min(n - 1, Math.floor(v)); return l[i].map((q, j) => lerp(q, l[i + 1][j], v - i)); }; return [at(a * n), ...l.slice(Math.floor(a * n) + 1, Math.ceil(b * n)), at(b * n)]; };
/** A trapdoor under the bins: the pile drops away beneath the rail. k: 0 shut, 1 empty. */
const sink = (k) => 350 * k * k;
/** The order in which the number of ways is stamped under each bin. */
const STAMP = [1, 2, 4, 4, 3, 4, 4, 4, 4];

export default {
  ask: "Why do balls that bounce at random keep piling up in the same shape?",
  live: true, still: 7.4,
  // edge, next and mid are the ways into the first, second and middle bin: 0 not drawn yet, 1 there, 2 run out at the bottom. hand is the ways into the bin the reader holds.
  // pour (one ball for each way) and chance (balls that choose for themselves): 0 none, 1 all in the bins, 2 gone again. gone is how much of the first line has run out.
  opening: { yaw: 0, pitch: 46, run: 0, fall: 0, gone: 0, fork: 0, bin: START, edge: 0, next: 0, mid: 0, hand: 0, pour: 0, chance: 0, count: 0, wire: 0 },
  frame: [-388, -92, 790, 740], tall: [-250, -104, 500, 1010],
  title: { set: { yaw: 21, pitch: 52, run: 1, fall: -1 }, frame: [-372, 62, 860, 640], tall: [-200, -40, 560, 760], room: [0.3, 0, 1, 1], tallRoom: [0, 0, 1, 0.7] },
  beats: [
    { say: "A ball lands on a peg. It bounces off to the left or to the right, and nobody can tell which it will be.", at: "r", flood: "indigo", room: [0, 0, 0.66, 1], set: { fork: 1, fall: 0.7, pitch: 78 }, frame: [-74, -76, 148, 140], tall: [-62, -23, 124, 140] },
    { say: "After eight pegs it drops into a bin.", at: "l", set: { fall: 13 }, frame: [-388, -92, 790, 740], tall: [-190, -104, 500, 1010] },
    { say: "Only one way leads to the bin at the edge: left at every peg.", at: "l", set: { gone: 1, edge: 1, bin: 0, count: 1 }, frame: [-388, -92, 790, 740], tall: [-310, -104, 500, 1010] },
    { say: "For the next bin, one of the eight bounces has to go right. It can be any of them, so there are eight ways.", at: "l", set: { gone: 1, edge: 2, next: 1, bin: 1, count: 2 } },
    { say: "Four lefts and four rights, in any order: seventy ways to the middle.", size: "l", at: "r", room: [0.02, 0.09, 0.62, 0.955], set: { gone: 1, edge: 2, next: 2, mid: 1, bin: 4, count: 3 }, frame: [-388, -92, 790, 740], tall: [-250, -104, 500, 1010] },
    { say: "On an ideal board no way down is luckier than another. Each one is eight even bounces, so each has the same chance: 1 in 256.", at: "l", flood: "indigo", room: [0, 0, 1, 1], set: { gone: 1, edge: 2, next: 2, mid: 1, bin: 4, count: 3, pitch: 80 }, frame: [-304, -68, 480, 300], tall: [-120, 60, 240, 330] },
    { say: "Send one ball down each of the 256 ways. One ends at each edge and seventy end in the middle.", at: "bl", room: [0, 0, 1, 0.8], set: { gone: 1, edge: 2, next: 2, mid: 2, bin: 4, pour: 1, count: 4, pitch: 64 }, frame: [-388, 332, 788, 470], tall: [-372, -60, 744, 930] },
    { say: "The brass wire marks that shape. Drop 256 balls at random and they settle close to it, because most of the ways down end near the middle.", at: "l", set: { gone: 1, edge: 2, next: 2, mid: 2, bin: 2, pour: 2, chance: 1, wire: 1, count: 4, yaw: 21, pitch: 46 }, room: [0.43, 0, 1, 1], frame: [-130, 160, 800, 560], tall: [-130, 60, 560, 700] },
  ],
  play: { say: "Slide the red ball from bin to bin to see every way that leads there. Then drop 256 balls and try to get a different shape.", at: "l", set: { yaw: 0, pitch: 46, chance: 2, wire: 0, hand: 1, bin: 2 }, frame: [-388, -92, 790, 740], tall: [-385, -104, 770, 1010] },
  handles: [{ key: "bin", min: 0, max: N, step: 1, label: "Bin, counted from the left", from: 9, value: (s) => { const k = Math.round(s.bin), n = choose(N, k); return `Bin ${k + 1} of ${N + 1}: ${n === 1 ? "one way leads" : `${n} ways lead`} there`; }, at: (s, env) => flat(seat(s, tilt(s, env)), tilt(s, env)), drag: (p) => p[0] / GAP + N / 2 }],
  buttons: [{ name: "drop", label: "Drop 256 balls", from: 9, lasts: LONG / PACE + 0.2, says: "The balls have piled up again: high around the middle, low toward both edges, and close to the brass wire" }],
  thumb: 5, strip: [1, 3, 5, 8],
  draw(g, s, env) {
    const { look, t } = env, w = space(g, { yaw: s.yaw, pitch: tilt(s, env) }), since = env.since.drop, going = env.hands && since < Infinity, bot = MOUTH - 330;
    pegboard(w, look, BOARD);
    // the slot in the top rail and two brass guides, where the balls come in
    const slot = { fill: shade(look.indigo, -0.55), stroke: look.edge, width: 0.9 };
    w.decal([0, 79, 0], [1, 0, 0], [0, 0, -1], () => g.rect(-12, -20, 24, 20, slot), { nudge: -30 }).decal([0, 0, 20.1], [1, 0, 0], [0, -1, 0], () => g.rect(-12, -93, 24, 14, slot), { nudge: -120 });
    for (const x of [-R - 6, R + 3]) w.box({ at: [x + 1.5, 62, 0], size: [3, 34, 17], color: look.brass, width: 0.9 });
    // the front rail once more, over the balls that lie behind it, and the number of ways stamped into it under each bin
    w.box({ at: [0, bot - 13, 0], size: [9 * GAP + 10, 26, 20], color: look.box, width: 1, layer: 1 });
    range(N + 1, (k) => { const a = part(s.count, STAMP[k] - 0.6, STAMP[k]); if (a > 0) w.decal([binX(k), bot - 14.5, 20], [1, 0, 0], [0, -1, 0], () => g.type(String(choose(N, k)), [0, 1], 22, { fill: look.edge, weight: 600, alpha: a }), { nudge: -1e3, layer: 1 }); });
    const heap = (list, u, a = 1, drain = 0, skip) => list.forEach((q) => { const v = u - q.from; if (v <= 0 || q === skip) return; const p = v < q.total ? q.at(v) : [q.rest[0], q.rest[1] - sink(drain), R]; if (p[1] > bot - 12) point(w, look, p, { floor: v < q.total ? 0 : null, color: look.plaster, alpha: a * clamp(v * 6), nudge: -10 }); });
    // on the title the board fills, waits, and starts again. Scrolling on, the rest of the balls rush through, and the top of the board is clear for the red one
    if (s.run > 0) { const u = mod(t * PACE, LONG + 30), rush = 1 - s.run; heap(EACH, u + rush * 150, (1 - part(u, LONG + 24, LONG + 30)) * lerp(1, part(u, 0, 5), clamp(rush * 4))); }
    const out = part(s.pour, 1, 1.5); if (s.pour > 0 && out < 1) heap(EACH, s.pour * LONG, 1, out, RED);
    const left = part(s.chance, 1, 1.5); if (s.chance > 0 && left < 1) heap(byChance(1), part(s.chance, 0.3, 1) * LONG, 1, left);
    if (going) heap(byChance(10 + (Math.round((t - since) * 8) % 989)), since * PACE);
    const wire = going ? smooth(part(since, 1.5, 7)) : s.wire; if (wire > 0) trail3(w, look, BELL.slice(0, Math.max(2, Math.round(BELL.length * wire))), { color: look.brass, thick: 5, nudge: 400, layer: 1 });
    // the two ways a ball can go from the first peg
    if (s.fork > 0) for (const d of [-1, 1]) {
      const way = (v) => [d * v * (GAP / 2), UP + 44 * v - (DY + 44) * v * v, R];
      w.line(range(15, (i) => way((i / 14) * s.fork)), { stroke: look.plaster, width: 2, dash: [2, 7], alpha: 0.9, nudge: -5 }); point(w, look, way(0.64 * s.fork), { floor: 0, color: look.plaster, alpha: 0.55 * clamp(s.fork * 5), layer: 1 });
    }
    // the first ball's line, which runs out at the bottom before the counting starts
    if (s.fall > 0 && s.gone < 1) { const l = ONE.line(s.fall); trail3(w, look, s.gone > 0 ? cut(l, smooth(part(s.gone, 0, 0.7)), 1) : l, { nudge: 2, step: 99, layer: 1 }); }
    // every way into a bin. The lines pour in at the top and run out at the bottom
    const quit = going ? smooth(part(since, 0, 0.6)) : 0, hand = smooth(part(s.hand, 0.3, 1));
    for (const [k, v] of [[0, s.edge], [1, s.next], [4, s.mid]]) if (v > 0 && v < 2) web(w, look, nets[k], smooth(part(v, 1, 1.6)), smooth(part(v, 0.1, 1)));
    if (hand > 0) nets.forEach((lines, k) => { const d = s.bin - k; if (Math.abs(d) < 1) web(w, look, lines, Math.max(quit, d > 0 ? smooth(d) : 0), Math.min(hand, d < 0 ? smooth(1 + d) : 1)); });
    // the red ball
    const lean = tilt(s, env), home = seat(s, lean); let red = null;
    if (hand > 0) { const l = nets[Math.round(s.bin)], tip = hand < 1 ? cut(l[l.length >> 1], 0, hand).at(-1) : null; red = tip ? home.map((q, i) => lerp(tip[i], q, part(hand, 0.8, 1))) : [home[0], home[1] - (going ? 45 * smooth(part(since, 0, 0.35)) : 0), home[2]]; }
    else if (s.pour > 0) { const c = seat({ bin: N / 2 }, lean), k = smooth(part(s.pour, 0, 0.12)); red = out < 1 ? [lerp(c[0], RED.rest[0], k), lerp(c[1], RED.rest[1], k) - sink(out), R] : null; }
    else if (s.gone > 0) red = home; else if (s.fall > 0) { red = ONE.at(s.fall); red[1] = Math.max(red[1], low(lean)); }
    if (red && red[1] > bot - 12) point(w, look, red, { floor: 0, layer: 1, nudge: -10 });
    w.done();
  },
  notes: {
    answer: "Each ball bounces left or right at random, but the bins are not equally easy to reach. On a board with eight rows, one way down leads to the bin at the edge and seventy lead to the middle. Every way is equally likely, so the middle fills fastest and the pile takes the shape of a bell.",
    meet: [["Science museums", "Charles and Ray Eames built giant ones for their Mathematica exhibition. The exhibition came to the Museum of Science in Boston in 1981, and the museum lists it as permanent."], ["Five dots on a die", "Francis Galton, who invented the board, called it the quincunx. That is the name for the pattern of five on a die, and it is how the pegs are set."], ["Your height", "Many genes each push it up or down a little, the way pegs do. That is one reason most adults are near the average."], ["Two dice", "Seven comes up most because six of the 36 pairs add up to it. Only one pair makes twelve."]],
    number: ["70", "Ways to reach the middle bin on a board with eight rows of pegs. Only one way reaches each edge."],
    wrong: ["Something steers the balls to the middle.", "No peg favors the middle. Each bounce is an even chance, but more of the ways down end there than in any other bin."],
    about: { name: "Galton board", wiki: "https://en.wikipedia.org/wiki/Galton_board" }, see: ["mathematics/pascals-triangle", "statistics/normal-distribution", "statistics/central-limit-theorem"],
  },
};
/** All the ways into one bin: fine lines, each with its own tone, over one soft shadow. More lines, finer lines. from and to say how much of them is there, and no two lines run at quite the same pace. */
function web(w, look, all, from, to) {
  const n = all.length, LAG = n > 1 ? 0.3 : 0, share = (v, i) => clamp(v * (1 + LAG) - LAG * hash(i, 7)), lines = []; if (to <= from) return;
  all.forEach((l, i) => { const a = share(from, i), b = share(to, i); if (b - a > 1e-3) lines.push([cut(l, a, b), i]); }); if (!lines.length) return;
  const g = w.g, thick = n === 1 ? LINE : 3.1 / Math.sqrt(1 + Math.log2(n) * 0.8);
  w.decal([0, 0, 0.4], [1, 0, 0], [0, -1, 0], () => g.line(lines.map(([l]) => l.map(([x, y, z]) => [x + SUN * z, -y])), { stroke: look.edge, thick: thick * 1.2, alpha: 0.32, cap: "butt" }), { nudge: 700 });
  w.paint([0, 0, R], () => lines.forEach(([l, i]) => { const q = l.map(w.p), c = ramp([shade(look.point, 0.34), look.point, shade(look.point, -0.16)], n === 1 ? 0.5 : (i * 0.618) % 1); g.line(q, { stroke: shade(look.point, -0.62), thick: thick + Math.min(1.5 * g.px, thick * 0.55) }).line(q, { stroke: c, thick }); }), { layer: 1 });
}
