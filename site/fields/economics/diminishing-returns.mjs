// One apple tree and ten pickers, ten minutes each, one after the other. The lowest apples go first, and each higher one takes longer.
// Every apple is counted: it hangs on the tree, flies, and lies in the line of whoever picked it. Nothing here is a made-up height.
import { clamp, hash, lerp, phase, polar, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cam as eyeOf, cast, coin, curve, engrave, hoop, lace, person, rolling, spindle } from "./parts.mjs";

// ---- The tree. Apples hang on the front of a round crown, sorted from the lowest up
const RX = 112, RZ = 90, CZ = 180, N = 112, GOLDEN = 2.399963;
const APPLES = range(N, (i) => { const r = 0.95 * Math.sqrt((i + 0.5) / N), a = i * GOLDEN; return [r * Math.cos(a) * RX, -72 * Math.sqrt(1 - r * r) - 12, CZ + r * Math.sin(a) * RZ]; }).sort((a, b) => a[2] - b[2]);
// Time one apple takes: 1 at the bottom (24 seconds), 8.5 at the very top, where every apple needs its own climb. A turn is 25 of these (ten minutes)
const LOW = APPLES[0][2], HIGH = APPLES[N - 1][2], takes = (z) => 1 + 7.5 * ((z - LOW) / (HIGH - LOW)) ** 3.8, TURN = 25;
const PICKS = [], LINES = [];
for (let j = 1, i = 0; j <= 10; j++) { let t = 0, m = 0; while (i < N && t + takes(APPLES[i][2]) <= TURN) { t += takes(APPLES[i][2]); PICKS.push({ p: APPLES[i], j, m, when: 0.24 + 0.56 * (t / TURN) }); i++; m++; } LINES.push(m); }
const LEFT = APPLES.slice(PICKS.length), sum = (a) => a.reduce((x, y) => x + y, 0);
if (LINES.join() !== "24,21,16,12,9,8,6,5,4,3" || sum(LINES.slice(0, 5)) !== 82 || sum(LINES.slice(5)) !== 26) throw new Error("The numbers in the words are not the numbers in the drawing: " + LINES);
const WAGE = 8; // a picker costs one coin, and eight apples sell for one coin

// ---- Where things are
const X = (c) => (c - 5.5) * 36, Y0 = -95, ROW = 13.2, HOME = 88, TY = 242, TX = 46, HOP = 0.3;
const slot = (c, m) => [X(c) + (m % 2 ? 6.7 : -6.7) + (hash(m, c | 0) - 0.5) * 0.8, Y0 + (m >> 1) * ROW, 6];
/** How high the hands are after v pickers' worth of work. */
const STEPS = [[0, LOW], ...PICKS.map((k) => [k.j - 1 + k.when, k.p[2]])];
const height = (v) => { const i = STEPS.findIndex((q) => q[0] > v); if (i < 0) return STEPS.at(-1)[1]; if (!i) return LOW; const a = STEPS[i - 1], b = STEPS[i]; return lerp(a[1], b[1], (v - a[0]) / (b[0] - a[0])); };
const SPOTS = [-54, 40, -38, 48, -20, 34, -30, 22, -14, 12, 0], spotAt = (v) => { const i = Math.min(9, Math.floor(v)); return i < 1 ? SPOTS[0] : lerp(SPOTS[i - 1], SPOTS[i], phase(v - i, 0.02, 0.24)); };
const rungY = (z) => TY - 108 + z * 0.17;

/** Everything that follows from the numbers: n pickers sent, two: 0 one tree, 1 two trees. trees: { x, v: work done on it, hang: apples still on it, fly: apples on their way or in a line }.
 *  Three ways to go from one tree to two: under the reader's hand the first tree is picked again. In the story (fresh) nothing goes backward:
 *  on the way in the bare tree leaves and two others come, on the way out the second tree leaves and the first is picked to the top. */
function state(s) {
  const t = clamp(s.two), n = s.n, turnA = sum(range(5, (i) => clamp(n - 2 * i))), turnB = sum(range(5, (i) => clamp(n - 2 * i - 1))), way = s.fresh < 1e-4 || t < 1e-4 || t > 1 - 1e-4 ? "hand" : s.fresh > t + 1e-4 ? "out" : "in";
  const done = (k, f) => clamp((n - (k - 1 + f)) / HOP), late = (k) => (k.m / LINES[k.j - 1]) * 0.18, low = PICKS.filter((k) => k.j < 6), high = PICKS.filter((k) => k.j > 5);
  const tree = (x, v, list) => ({ x, v, hang: [...LEFT, ...list.filter((k) => k.u <= 0).map((k) => k.p)], fly: list.filter((k) => k.u > 0) }), full = high.map((k) => ({ ...k, u: 0 }));
  let trees;
  if (way === "in") {
    const gone = lerp(TX, -760, phase(t, 0, 0.55)), xa = lerp(TX + 760, -92, phase(t, 0.16, 0.74)), xb = lerp(TX + 990, 136, phase(t, 0.2, 0.8));
    trees = [tree(gone, n, high.map((k) => ({ ...k, c: k.j, u: 1, dy: -760 * phase(t, 0.28 + 0.025 * (k.j - 6), 0.58 + 0.025 * (k.j - 6)) }))), tree(xa, turnA, [...full, ...low.map((k) => ({ ...k, c: lerp(k.j, 2 * k.j - 1, phase(t, 0.46 + 0.035 * (5 - k.j), 0.72 + 0.035 * (5 - k.j))), u: 1 }))]), tree(xb, turnB, [...full, ...low.map((k) => ({ ...k, c: 2 * k.j, u: done(2 * k.j, k.when) * phase(t, 0.62 + late(k) + 0.015 * k.j, 0.74 + late(k) + 0.015 * k.j) }))])];
  } else if (way === "out") {
    const p = 1 - t, xb = lerp(136, 760, phase(p, 0, 0.6));
    trees = [tree(lerp(-92, TX, phase(p, 0.22, 0.74)), lerp(turnA, n, phase(p, 0.4, 0.96)), [...low.map((k) => ({ ...k, c: lerp(2 * k.j - 1, k.j, phase(p, 0.3 + 0.04 * k.j, 0.56 + 0.04 * k.j)), u: 1 })), ...high.map((k) => ({ ...k, c: k.j, u: done(k.j, k.when) * phase(p, 0.42 + 0.07 * (k.j - 6) + late(k), 0.52 + 0.07 * (k.j - 6) + late(k)) }))]), tree(xb, turnB, [...full, ...low.map((k) => ({ ...k, c: 2 * k.j, u: 1, dy: -760 * phase(p, 0.14 + 0.03 * (k.j - 1), 0.46 + 0.03 * (k.j - 1)) }))])];
  } else {
    trees = [tree(lerp(TX, -92, phase(t, 0, 0.45)), lerp(n, turnA, phase(t, 0.3, 0.7)), PICKS.map((k) => ({ ...k, c: lerp(k.j, k.j < 6 ? 2 * k.j - 1 : k.j, phase(t, 0.42, 0.72)), u: lerp(done(k.j, k.when), k.j < 6 ? done(2 * k.j - 1, k.when) : 0, phase(t, 0.08 + late(k), 0.26 + late(k))) }))),
      tree(lerp(s.park, 136, t), turnB, PICKS.map((k) => ({ ...k, c: 2 * k.j, u: k.j < 6 ? done(2 * k.j, k.when) * phase(t, 0.64 + late(k), 0.82 + late(k)) : 0 })))];
  }
  // The coin rolls in along the eighth apple and stops at the first line that is too short to reach it
  const count = (o) => sum(range(10, (c) => clamp(sum(o.map((k) => (k.at === c + 1 ? clamp(k.d) : 0))) - WAGE + 1)));
  const one = count(PICKS.map((k) => ({ at: k.j, d: done(k.j, k.when) }))), both = count(low.flatMap((k) => [1, 0].map((o) => ({ at: 2 * k.j - o, d: done(2 * k.j - o, k.when) }))));
  return { trees, a: trees.at(-2), b: trees.at(-1), t, n, coin: lerp(640, X(lerp(one, both, way === "hand" ? phase(t, 0, 0.4) : way === "in" ? phase(t, 0.3, 0.68) : 1)) + 34, s.coin) };
}
/** Apples brought in by n pickers, in whole numbers, from one tree or two. */
const harvest = (n, two) => { const k = Math.min(10, Math.floor(n + 0.2)); return sum(range(k, (i) => LINES[two ? i >> 1 : i])); };
if (harvest(10, true) !== 164 || LINES[4] !== 9) throw new Error("The numbers in the words are not the numbers in the drawing");

// ---- Drawing
function apple(g, p, r, look) {
  g.circle(p, r, { fill: g.radial(p, r * 1.05, [[0, shade(look.red, 0.44)], [0.42, look.red], [1, shade(look.red, -0.42)]], [p[0] - r * 0.36, p[1] - r * 0.42]), stroke: look.edge, width: 1 });
  g.line([[p[0], p[1] - r * 0.62], [p[0] + r * 0.18, p[1] - r * 1.2]], { stroke: look.edge, thick: r * 0.15 });
}
const TILT = 0.4, up = ([x, y, z]) => [x, y * Math.cos(TILT) + z * Math.sin(TILT), z * Math.cos(TILT) - y * Math.sin(TILT)]; // the leafy side leans up toward the reader
const CLUMPS = [...range(19, (i) => { const r = Math.sqrt((i + 0.5) / 19), a = i * GOLDEN + 0.6; return { c: [r * Math.cos(a) * 80, -46 * Math.sqrt(1 - r * r), CZ + r * Math.sin(a) * 60], r: 37 + 9 * hash(i, 4) }; }), ...range(4, (i) => ({ c: [(i - 1.5) * 40, 38, CZ + 30 - Math.abs(i - 1.5) * 12], r: 42 }))].sort((a, b) => b.c[1] - a.c[1]);
const LEAVES = CLUMPS.map((q, k) => range(40, (i) => { const r = Math.sqrt((i + 0.5) / 40), a = i * GOLDEN + k; return { d: up([r * Math.cos(a), -Math.sqrt(1 - r * r), r * Math.sin(a)]), size: 14 + 6 * hash(i, k + 7), tilt: (hash(i, k + 2) - 0.5) * 1.1, tint: hash(i, k + 5) }; }));
function tree(w, look, x, hang) {
  const g = w.g, k = eyeOf(w).k, L = w.light, at = [x, TY, 0], bark = shade(look.wood, -0.12);
  cast(w, [90, 140, 200, 250].flatMap((z, i) => hoop([x, TY, z], [80, 112, 104, 60][i], 20)));
  spindle(w, { at, nudge: 420, gloss: 0.05, layers: [[bark, curve([[25, 0], [17, 5], [13.5, 18], [12, 46], [12.5, 84], [17, 120]], 5)]], after: () => {
    g.line(range(5, (i) => range(9, (j) => { const z = 6 + j * 11, r = [-0.72, -0.4, -0.05, 0.32, 0.66][i]; return w.p([x + r * (12.4 + 5 * Math.exp(-z / 9)) + 0.9 * Math.sin(j * 1.7 + i * 2), TY - 12, z]); })), { stroke: shade(bark, -0.5), width: 0.9, alpha: 0.55 });
  } });
  w.paint(at, () => {
    const mid = CLUMPS.map((q) => w.p([x + q.c[0], TY + q.c[1], q.c[2]])), TONES = 7;
    CLUMPS.forEach((q, i) => g.circle(mid[i], q.r * k * 1.03 + 1.6 * g.px, { fill: look.edge }));
    CLUMPS.forEach((q, i) => {
      g.circle(mid[i], q.r * k * 1.02, { fill: shade(look.grass, -0.6) }); const tones = range(TONES, () => []);
      for (const f of LEAVES[i]) {
        const p = w.p([x + q.c[0] + f.d[0] * q.r, TY + q.c[1] + f.d[1] * q.r, q.c[2] + f.d[2] * q.r]), out = [q.c[0] / 190 + f.d[0] * 0.95, q.c[1] / 190 + f.d[1] * 0.5, (q.c[2] - CZ) / 170 + f.d[2] * 0.95];
        const lit = clamp(out[0] * L[0] + out[1] * L[1] + out[2] * L[2], -0.7, 1), v = clamp((lit * 0.95 + 0.42 + 0.3 * (f.tint - 0.5)) / 1.4), a = Math.PI / 2 - f.d[0] * 0.8 + f.tilt, u = [Math.cos(a), Math.sin(a)], l = f.size * k, e = l * 0.3;
        const pt = (m, t) => [p[0] + u[0] * m * l - u[1] * t * e, p[1] + u[1] * m * l + u[0] * t * e];
        tones[Math.min(TONES - 1, Math.floor(v * TONES))].push([pt(-0.5, 0), pt(-0.24, 0.85), pt(0.12, 0.9), pt(0.6, 0), pt(0.12, -0.9), pt(-0.24, -0.85)]);
      }
      tones.forEach((set, j) => { if (set.length) g.poly(set, { fill: shade(mix(look.grass, look.wheat, j * 0.035), lerp(-0.42, 0.34, j / (TONES - 1))), stroke: shade(look.grass, -0.66), width: 0.7 }); });
    });
    for (const [ax, ay, az] of hang) apple(g, w.p([x + ax, TY + ay, az]), 6.2 * k, look);
  }, { nudge: 300 });
}
function ladder(w, look, x) {
  const g = w.g, k = eyeOf(w).k, rail = (s, z) => w.p([x + s * lerp(13, 8, z / 246), rungY(z), z]), wood = look.wheat;
  cast(w, [[x - 13, rungY(0), 0], [x + 13, rungY(0), 0], [x - 8, rungY(246), 120], [x + 8, rungY(246), 120]]);
  w.paint([x, rungY(120), 120], () => {
    const bar = (a, b, t, c) => g.line([a, b], { stroke: look.edge, thick: t * k + 2 * g.px }).line([a, b], { stroke: c, thick: t * k }).line([[a[0] - t * 0.22 * k, a[1] - t * 0.1 * k], [b[0] - t * 0.22 * k, b[1] - t * 0.1 * k]], { stroke: shade(c, 0.34), thick: t * 0.22 * k });
    for (let z = 14; z < 240; z += 17) bar(rail(-1, z), rail(1, z), 2.8, shade(wood, -0.2));
    for (const s of [-1, 1]) bar(rail(s, 0), rail(s, 246), 4.4, wood);
  }, { nudge: 150 });
}
const CREW = (k) => { const c = [k.red, k.blue, mix(k.paper, k.wheat, 0.45), mix(k.blue, k.edge, 0.4), mix(k.red, k.wheat, 0.45), mix(k.blue, k.paper, 0.45), mix(k.red, k.edge, 0.35), k.blue, mix(k.paper, k.wheat, 0.3), k.red]; return range(10, (i) => ({ coat: c[i], hat: ["scarf", "straw", "none", "straw", "scarf", "none", "straw", "bowler", "scarf", "straw"][i], hatColor: [k.paper, undefined, undefined, undefined, k.blue, undefined, undefined, undefined, k.red, undefined][i] })); };
function picker(w, look, i, q) {
  const { n, t, a, b } = q, k = i + 1, T = phase(n, k - 1, k - 0.77) * (1 - phase(n, k - 0.17, k + 0.1)), other = k % 2 ? 0 : phase(t, 0.5, 1);
  const spot = (o) => { const z = Math.max(0, height(o.v) - 90); return [o.x + spotAt(o.v), rungY(z) - 13, z]; }, A = spot(a), B = spot(b), to = A.map((v, m) => lerp(v, B[m], other));
  const p = [lerp(X(k), to[0], T), lerp(HOME, to[1], T), lerp(0, to[2], T) + 34 * 4 * T * (1 - T)], f = -90 + 180 * T, F = [Math.cos((f * Math.PI) / 180), Math.sin((f * Math.PI) / 180)], S = [F[1], -F[0]];
  const hand = (s) => { const sway = T * 7 * Math.sin(n * TAU * 3 + s), o = lerp(15.4, 10, T), d = lerp(5, 11, T); return [p[0] + S[0] * s * o + F[0] * d + sway, p[1] + S[1] * s * o + F[1] * d, p[2] + lerp(27, 88 + 4 * s * Math.sin(n * TAU * 3), T)]; };
  person(w, look, { at: p, face: f, ...CREW(look)[i], reach: [hand(-1), hand(1)] });
}

// ---- The camera
const sight = (s, tall) => ({ yaw: s.yaw, pitch: s.pitch + (tall ? s.tip : 0) });
const box = (c, tall, pts, [t, r, b, l] = [0, 0, 0, 0]) => { const w = space({ look: {} }, sight({ tip: 0, ...c }, tall)), q = pts.map(w.p), x = q.map((v) => v[0]), y = q.map((v) => v[1]), x0 = Math.min(...x) - l, y0 = Math.min(...y) - t; return [x0, y0, Math.max(...x) + r - x0, Math.max(...y) + b - y0]; };
const see = (c, pts, pad, ptsT = pts, padT = pad) => ({ frame: box(c, false, pts, pad), tall: box(c, true, ptsT, padT) });
const shot = (c, more, pts, pad, ptsT, padT) => ({ set: { ...c, ...more }, ...see(c, pts, pad, ptsT, padT) });
const lines = (a, b, far = HOME, z = 0) => [[X(a) - 16, Y0 - 34, 0], [X(b) + 16, Y0 - 34, 0], [X(a) - 16, far, z], [X(b) + 16, far, z]], crown = (x) => [[x - 118, TY - 40, 180], [x + 118, TY - 40, 180], [x, TY, 274]];
const ALL = [...lines(1, 10), ...crown(TX)], BOTH = [...lines(1, 10), ...crown(-92), ...crown(136)];

export default {
  ask: "Why does each extra worker end up adding less than the one before?",
  opening: { yaw: 0, pitch: 24, tip: 0, n: 0, two: 0, fresh: 0, park: 680, coin: 0 },
  frame: [-190, -350, 380, 420], tall: [-190, -350, 380, 420],
  title: { ...shot({ yaw: -7, pitch: 27, tip: 20 }, { n: 9.62 }, ALL, [6, 6, 4, 6], ALL, [6, 4, 4, 4]), at: "tl", room: [0.35, 0.095, 0.98, 0.98], tallRoom: [0, 0.24, 1, 0.95] },
  beats: [
    { say: "Ten people have come to pick one apple tree. They go one at a time, and each gets ten minutes.", at: "r", ...shot({ yaw: 5, pitch: 17, tip: 24 }, { n: 0 }, ALL, [6, 6, 4, 6], ALL, [92, 2, 4, 2]) },
    { say: "The first starts with the lowest apples. They hang at arm’s length, and she hardly has to climb.", at: "l", ...shot({ yaw: 10, pitch: 12 }, { n: 0.56 }, [[TX - 112, 130, 40], [TX + 34, 130, 40], [TX, 170, 178]], [0, 0, 0, 0]) },
    { say: "In ten minutes she lays out 24. The easy ones are gone now, so the second needs the ladder more. He brings 21.", at: "r", ...shot({ yaw: -12, pitch: 56 }, { n: 2.12 }, lines(1, 3, 74), [4, 26, 6, 10]) },
    { say: "Only the high apples are left now, and nearly every one is a climb. Nobody slows down, but each line comes out shorter.", at: "l", ...shot({ yaw: 13, pitch: 20, tip: 18 }, { n: 5.6 }, [...lines(3, 10), ...crown(TX)], [2, 2, 0, 0], ALL, [92, 2, 4, 2]) },
    { say: "The tenth works as hard as the first, and gets three.", at: "r", size: "l", room: [-0.06, 0, 0.6, 1], ...shot({ yaw: -9, pitch: 9 }, { n: 9.66 }, [[TX - 108, 170, 152], [TX + 124, 170, 152], [TX, 190, 278]], [16, 0, 0, 0], [[TX - 74, 170, 130], [TX + 80, 170, 130], [TX, 190, 278]], [16, 0, 0, 0]) },
    { say: "The first five brought in 82 apples. The next five added 26. The harvest kept growing, but by less each time.", at: "bl", ...shot({ yaw: 0, pitch: 66 }, { n: 10.4 }, lines(1, 10, HOME, 60), [2, 6, 4, 6], lines(1, 10, HOME, 60), [170, 2, 4, 2]) },
    { say: "Say a picker costs one gold coin, and eight apples sell for one coin. The coin rolls in along the eighth apple and stops at the sixth picker. The seventh costs more than the apples are worth.", at: "br", ...shot({ yaw: 9, pitch: 36 }, { n: 10.4, coin: 1 }, lines(4.6, 10, HOME, 40), [0, 0, 4, 0], lines(4.4, 9.2, HOME, 80), [90, 0, 4, 0]) },
    { say: "Now add a second tree. The same ten people bring in 164 apples, and the tenth picks as many as the fifth did before.", at: "l", ...shot({ yaw: -4, pitch: 30, tip: 12 }, { n: 10.4, two: 1, fresh: 1, coin: 1 }, BOTH, [4, 6, 4, 6], [...lines(1, 10), [-192, TY - 40, 180], [236, TY - 40, 180], [136, TY, 274]], [100, 0, 4, 0]) },
    { say: "Ten people were sharing one tree, and its easy apples can only be picked once.", at: "r", ...shot({ yaw: 6, pitch: 8, tip: 6 }, { n: 10.4, fresh: 1 }, [[TX - 122, HOME, 46], [TX + 124, HOME, 46], [TX, TY, 278]], [10, 0, 0, 0], [[TX - 128, HOME, 0], [TX + 120, HOME, 0], [TX, TY, 278]], [10, 0, 6, 0]) },
  ],
  play: { say: "Slide along the row to send more pickers, and find the last one who is worth a coin. Then pull the second tree in and try again.", at: "bl", room: [0, 0.03, 1, 0.8], ...shot({ yaw: 0, pitch: 30, tip: 12 }, { n: 6.4, coin: 1, park: 266, fresh: 0 }, [...ALL, [372, TY, 180]], [4, 0, 4, 6], [...ALL, [286, TY, 0]], [90, 0, 4, 4]) },
  handles: [
    { key: "n", min: 0.4, max: 10.4, label: "Pickers sent to the tree", value: (s) => `${Math.min(10, Math.floor(s.n + 0.2))} pickers have brought in ${harvest(s.n, s.two > 0.5)} apples`, from: 10, at: (s, env) => space({ look: {} }, sight(s, env.tall)).p([X(clamp(s.n, 1, 10.4) - 0.4 * clamp(s.n - 9.4)), HOME, 92]), drag: (p, s, env) => { const w = space({ look: {} }, sight(s, env.tall)), a = w.p([X(1), HOME, 92]), b = w.p([X(10), HOME, 92]), u = 1 + (9 * (p[0] - a[0])) / (b[0] - a[0]); return clamp(u + 0.4, 0.4, 10.4); } },
    { key: "two", min: 0, max: 1, label: "Second tree", value: (s) => (s.two > 0.5 ? `Two trees share the pickers, and ${harvest(s.n, true)} apples are in` : `One tree feeds all the pickers, and ${harvest(s.n, false)} apples are in`), from: 10, at: (s, env) => space({ look: {} }, sight(s, env.tall)).p([lerp(s.park, 136, s.two), TY - 12, 40]) },
  ],
  thumb: 0, strip: [2, 5, 6, 8],
  draw(g, s, env) {
    const { look } = env, w = space(g, sight(s, env.tall)), q = state(s), k = eyeOf(w).k;
    range(10, (i) => w.decal([X(i + 1), Y0 - 24, 0], [1, 0, 0], [0, -1, 0], (d) => d.type(String(i + 1), [0, 0], 17, { fill: look.ink, weight: 600, alpha: 0.85 }), { layer: -3 }));
    if (s.coin > 0.001) {
      const y = Y0 + 3 * ROW, c = q.coin, far = 640, cut = Y0 + 3.5 * ROW;
      engrave(w, look, lace([[far, y], [c + 4, y]], { wide: 6, wave: 60, strands: 5 }), { width: 1, alpha: 0.75 });
      engrave(w, look, [[[far, cut], [lerp(far, X(1) - 18, s.coin), cut]]], { width: 1.6, alpha: 0.9 });
      coin(w, look, rolling([[-400, y], [800, y]], c + 400, { start: -(X(6) + 434) / 20 }));
    }
    for (const o of q.trees) {
      const m = w.p([o.x, TY, 170]), r = 260 * k, v = env.view;
      if (m[0] + r > v[0] && m[0] - r < v[2]) { tree(w, look, o.x, o.hang); ladder(w, look, o.x + spotAt(o.v)); }
      for (const f of o.fly) {
        const e = smooth(f.u), a = [o.x + f.p[0], TY + f.p[1], f.p[2]], b = slot(f.c, f.m), p = a.map((c, i) => lerp(c, b[i], e)); p[1] += f.dy ?? 0; p[2] += 130 * e * (1 - e);
        const h = w.p(p); if (h[1] > v[3] + 30 * k || h[0] > v[2] + 60 * k || h[0] < v[0] - 60 * k) continue;
        cast(w, [...hoop([p[0], p[1], p[2] + 3], 5.4, 9), ...hoop([p[0], p[1], p[2] - 6], 3, 9)]); w.paint(p, () => apple(g, w.p(p), 6.2 * k, look));
      }
    }
    range(10, (i) => picker(w, look, i, q));
    w.done();
  },
  notes: {
    answer: "Sooner or later, extra workers add less when they all share one thing that does not grow, such as a tree, a field or an oven. The first takes the best chances. Everyone after that works on what is left, which takes more time for less. The total keeps rising, but each new worker raises it by less. These are diminishing returns.",
    meet: [
      ["Farming", "The first bag of fertilizer on poor soil can lift a harvest a lot. The next bag on the same field lifts it less, and too much can harm the crop."],
      ["Studying", "The first hour before a test teaches you the most. By the fifth hour you are looking for the few things you still don’t know."],
      ["Crowded kitchens", "A second cook helps. A sixth cook at the same stove spends most of the evening waiting for a burner."],
      ["Pizza", "The first slice is the best one. Economists use the same idea for what we enjoy, and call it diminishing marginal utility."],
    ],
    number: ["24 to 3", "Apples added by the first picker and by the tenth, on this tree. They worked equally hard for the same ten minutes."],
    wrong: ["Diminishing returns means that more workers make you produce less.", "The total still goes up. Only the amount added by each new worker shrinks. A total that falls has a different name, negative returns."],
    about: { name: "Diminishing returns", wiki: "https://en.wikipedia.org/wiki/Diminishing_returns" }, see: ["economics/comparative-advantage", "economics/division-of-labor", "economics/tragedy-of-the-commons"],
  },
};
