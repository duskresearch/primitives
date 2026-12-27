import { clamp, hash, lerp, mod, phase, polar, range, smooth, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SANS } from "../../engine/draw.mjs";
import { skin } from "./parts.mjs";

// Two hills of animals. Across is time, from 1900. Up is number: the height of a hill is how many animals the old records give, in thousands.
// Hares grow by themselves and are eaten in proportion to meetings. Lynx die by themselves and grow in proportion to meetings (Lotka and Volterra).
const A = 0.55, B = 0.028, C = 0.8, D = 0.024, ROW = 15, LROW = 26, CREST = 2.51, LATE = 4.15;
const FURS = [[30, 4], [47.2, 6.1], [70.2, 9.8], [77.4, 35.2], [36.3, 59.4], [20.6, 41.7], [18.1, 19], [21.4, 13], [22, 8.3], [25.4, 9.1], [27.1, 7.4], [40.3, 8], [57, 12.3], [76.6, 19.5], [52.3, 45.7], [19.5, 51.1], [11.2, 29.7], [7.6, 15.8], [14.6, 9.7], [16.2, 10.1], [24.7, 8.6]]; // hares, lynx, 1900 to 1920, thousands. Lynx: furs traded to the Hudson's Bay Company. Hares: furs up to 1903, then answers to questionnaires (Zhang and others, 2007)
const step = ([h, l], dt) => { const f = (a, b) => [A * a - B * a * b, D * a * b - C * b], p = f(h, l), q = f(h + p[0] * dt / 2, l + p[1] * dt / 2); return [h + q[0] * dt, l + q[1] * dt]; };
let kept; // the years before and after 1900, worked out once for each start
function years(h0, l0) {
  const key = `${h0.toFixed(3)},${l0.toFixed(3)}`; if (kept?.key === key) return kept; const N = 700, from = -260, all = Array(N - from + 1), dt = 0.04; all[-from] = [h0, l0];
  for (let i = 0; i < N; i++) all[i - from + 1] = step(all[i - from], dt); for (let i = 0; i > from; i--) all[i - from - 1] = step(all[i - from], -dt);
  return (kept = { key, at: (yr, w) => { const u = clamp(yr / dt - from, 0, all.length - 1.001), i = Math.floor(u); return lerp(all[i][w], all[i + 1][w], u - i); } });
}
// the second crest of the hares after the first, in years, from the two rules and nothing else
const ROUND = (() => { const Y = years(33.96, 5.95); let best = 6; for (let y = 6; y < 16; y += 0.02) if (Y.at(y, 0) > Y.at(best, 0)) best = y; return best - CREST; })();
const scale = (tall) => (tall ? { K: 5.3, LOW: 168, YEAR: 46 } : { K: 3.8, LOW: 130, YEAR: 64 }); // a phone gets steeper hills, both by the same amount

// a snowshoe hare in its winter coat, sitting, 24 wide
const HARE = through([[-10, -0.6], [-12.4, -5], [-11.2, -10], [-6.5, -13.6], [-1, -13.4], [3, -12.2], [5.6, -14.6], [9.4, -14.8], [12.2, -12.2], [12.8, -10.4], [11, -8.6], [8.6, -7.6], [8.2, -4.6], [9, -0.8], [6, 0], [-6, 0]], 3, true);
const ear = (a, b, w) => skin([a, [(a[0] + b[0]) / 2 - 0.5, (a[1] + b[1]) / 2], b], (t) => w * Math.sin(Math.PI * (0.16 + 0.78 * t))).outline;
const EARS = [ear([7.4, -13.4], [5.4, -23], 1.9), ear([5.6, -13], [1.4, -22], 2)], TIPS = [ear([5.8, -20.6], [5.35, -23.4], 1.3), ear([2.4, -19.8], [1.1, -22.4], 1.4)];
const HAUNCH = through([[-1.6, -1.2], [-0.6, -5.4], [-4, -9], [-8, -8]], 4), BELLY = through([[-10, -0.6], [-11.6, -4], [-6, -3], [2, -3.6], [8.2, -4.6], [9, -0.8], [6, 0], [-6, 0]], 2, true);
// a Canada lynx, sitting, 30 wide: bob tail, long legs, a ruff on the cheeks and black tufts on the ears
const CAT = through([[-13, 0], [-15, -6], [-13, -14], [-9, -21], [-4.6, -26], [-1.4, -30], [-1.6, -36], [2, -41], [8, -41], [12, -37.4], [14.4, -33.6], [13.4, -30.8], [10, -29], [8.6, -24], [9.6, -14], [9.4, -4], [12, -1.6], [11.4, 0], [3, 0], [1.6, -1.6], [-1, 0]], 3, true);
const LYNXBITS = { bib: through([[8.6, -28], [9.6, -14], [9.4, -4], [12, -1.6], [11.4, 0], [6, 0], [5.4, -12], [4, -22]], 2, true), ears: [[[-0.6, -38.6], [-2.4, -47.6], [4, -41.4]], [[4.6, -41.4], [6, -49], [9.8, -40]]], tufts: [[[-2.2, -46.6], [-4, -52.4]], [[5.9, -48], [6.2, -54]]], ruff: [[0.4, -33], [1, -26.4], [3.4, -22.6], [5.6, -27.6], [8.4, -24.6], [9.4, -30], [5, -32]], tail: [[-12.6, -3], [-18.4, -5.4], [-19, -2.2], [-13, 0]], haunch: through([[1.6, -1.6], [2.4, -8], [-2.4, -13.6], [-8, -13]], 4), spots: [[-9, -16], [-6.5, -20.5], [-10.6, -10], [-4, -17], [-2.4, -22.6], [-6.6, -13.4], [0.6, -18], [-11.8, -5.6]] };

const put = (pts, x, y, f) => pts.map(([a, b]) => [x + a * f, y + b]);
/** A hill of animals. Row j stands j rows up. A row that is needed rises from behind the one two rows below it, so nothing appears from nowhere. */
function hill(g, { x0, x1, gap, row, height, base, sprite, seed }) {
  let top = 0; const n0 = Math.floor(x0 / gap) - 1, n1 = Math.ceil(x1 / gap) + 1, H = new Map(), at = (x) => { if (!H.has(x)) { const h = height(x) / row; H.set(x, h); top = Math.max(top, h); } return H.get(x); };
  for (let i = n0; i <= n1; i++) { at(i * gap); at((i + 0.5) * gap); }
  for (let j = Math.ceil(top) + 1; j >= 0; j--) { const list = [[], []]; for (let i = n0; i <= n1; i++) { const x = (i + (j % 2) / 2) * gap, f = clamp(at(x) - j); if (f > 0) list[Math.abs(i) % 2].push([x + spread(i * 31 + j, seed) * gap * 0.09, base - row * (j - 2 + 2 * smooth(f)), hash(i * 17 + j, seed + 1) < 0.16 ? -1 : 1, i * 91 + j]); } for (const half of list) if (half.length) sprite(half, j); } // every other one first, so neighbors lie over each other
}
/** The lynx in full leap, facing right: long hind legs, a bob tail with a black tip, and paws like snowshoes. */
const TORSO = through([[52, -38], [24, -35], [-8, -33], [-38, -39], [-62, -33], [-75, -15], [-70, 5], [-48, 11], [-20, 7], [8, 13], [34, 21], [57, 19], [71, 5], [73, -16], [66, -32]], 8, true);
const keyed = (list) => (t) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const [a, u] = list[i], [b, v] = list[i + 1]; return lerp(u, v, smooth(clamp((t - a) / (b - a)))); };
const LIMBS = [ // far hind, far fore, near hind, near fore
  { path: [[-44, -14], [-70, 8], [-107, 7], [-131, 24]], wide: [[0, 20], [0.36, 13.5], [0.62, 6], [0.86, 5], [1, 6]] }, { path: [[50, -10], [80, 13], [113, 21], [138, 33]], wide: [[0, 15], [0.34, 10], [0.64, 6.6], [0.84, 5.8], [1, 6.2]] },
  { path: [[-46, -12], [-66, 18], [-101, 22], [-125, 41]], wide: [[0, 3], [0.1, 21], [0.34, 15], [0.6, 7], [0.86, 5.8], [1, 6.4]] }, { path: [[44, -4], [66, 25], [98, 39], [119, 55]], wide: [[0, 3], [0.1, 14.4], [0.32, 10.8], [0.62, 7.4], [1, 6.6]] },
].map(({ path, wide }) => { const S = skin(through(path, 10), keyed(wide)), [a, b] = path.slice(-2), t = Math.atan2(b[1] - a[1], b[0] - a[0]) * 0.8 + (b[0] < 0 ? -0.5 : 0), side = b[0] < 0 ? 1 : -1, P = ([x, y]) => { const q = [x, y * -side * (b[0] < 0 ? -1 : 1)]; return [b[0] + q[0] * Math.cos(t) - q[1] * Math.sin(t), b[1] + q[0] * Math.sin(t) + q[1] * Math.cos(t)]; }; return { S, paw: through([[-8, -6], [1, -8.4], [9.6, -6.6], [14, -1], [12, 5], [3, 8], [-7, 6]].map(P), 6, true), toes: [[[7.4, -2.4], [13, -1.4]], [[6.4, 1.8], [11.8, 3.4]], [[4, 5], [7.4, 6.8]]].map((l) => l.map(P)) }; });
function leaper(g, look, at, size, rot) {
  const coat = mix(look.tawny, look.bone, 0.4), pale = mix(look.bone, look.tawny, 0.1), dark = mix(coat, look.coal, 0.36), O = { stroke: look.edge, width: 2.4 }, thin = { stroke: look.edge, width: 1.2 };
  const hairs = (shape, box, n, seed, way, c, a, w) => g.with({ clip: shape }, () => g.line(range(n, (i) => { const x = lerp(box[0], box[2], hash(i, seed)), y = lerp(box[1], box[3], hash(i, seed + 1)), l = 5 + 5 * hash(i, seed + 2), b = way + 0.35 * spread(i, seed + 3); return [[x, y], [x + l * Math.cos(b), y + l * Math.sin(b)]]; }), { stroke: c, thick: w, alpha: a, cap: "round" }));
  const edgeOf = (S, k, a, b) => range(24, (i) => S.at(lerp(a, b, i / 23), k));
  g.with({ at, rot, scale: [-size, size] }, () => {
    const far = (L) => { g.poly(L.S.outline, O).poly(L.paw, O).poly(L.S.outline, { fill: dark }).poly(L.paw, { fill: dark }).line(L.toes, thin); const X = L.S.outline.map((q) => q[0]), Y = L.S.outline.map((q) => q[1]); hairs(L.S.outline, [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], 130, 101, 2.7, coat, 0.4, 0.8); }; far(LIMBS[0]); far(LIMBS[1]);
    const tail = skin(through([[-68, -24], [-80, -31], [-94, -31]], 8), (t) => 6 - 1.2 * t), neck = skin([[36, -18], [58, -29], [84, -36]], (t) => lerp(17.4, 16.6, t)).outline;
    g.poly(tail.outline, O).poly(TORSO, O).poly(neck, O).poly(tail.outline, { fill: coat }).poly([...edgeOf(tail, 1, 0.56, 1), ...edgeOf(tail, -1, 0.56, 1).reverse()], { fill: look.coal }).poly(TORSO, { fill: g.linear([0, -40], [0, 20], [[0, shade(coat, 0.06)], [0.5, coat], [0.86, pale], [1, shade(pale, -0.08)]]) }).poly(neck, { fill: coat });
    hairs(TORSO, [-74, -40, 76, 0], 260, 51, Math.PI - 0.16, mix(coat, look.coal, 0.4), 0.34, 0.8); hairs(TORSO, [-70, -30, 76, 20], 220, 61, Math.PI - 0.3, look.bone, 0.55, 0.9);
    for (const [L, a] of [[LIMBS[2], 0.24], [LIMBS[3], 0.3]]) {
      const lit = g.linear(L.S.at(0, 0), L.S.at(1, 0), [[0, coat], [0.6, coat], [1, mix(coat, look.bone, 0.5)]]); g.poly(L.paw, O).line([edgeOf(L.S, 1, a, 1), edgeOf(L.S, -1, a, 1)], O).poly(L.S.outline, { fill: lit }).poly(L.paw, { fill: mix(coat, look.bone, 0.55) }).line(L.toes, thin);
      const X = L.S.outline.map((q) => q[0]), Y = L.S.outline.map((q) => q[1]), box = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], back = L === LIMBS[2] ? 2.6 : 2.2; hairs(L.S.outline, box, 150, 71, back, mix(coat, look.coal, 0.4), 0.3, 0.8); hairs(L.S.outline, box, 120, 81, back, look.bone, 0.45, 0.9);
      g.poly(range(9, (i) => { const c = L.S.at(0.12 + 0.07 * i, 0.55 * spread(i, 91)), r = 1.7 - 0.09 * i; return range(9, (k) => polar(r * (0.8 + 0.3 * hash(i, 92)), (k / 9) * 6.283, c)); }), { fill: look.coal, alpha: 0.42 });
    }
    g.poly(range(40, (i) => { const c = [-66 + 122 * ((i * 0.618) % 1), -33 + 24 * hash(i, 2)], r = 1.2 + 0.9 * hash(i, 3); return range(9, (k) => [c[0] + r * 1.35 * Math.cos((k / 9) * 6.283), c[1] + r * 0.9 * Math.sin((k / 9) * 6.283)]); }), { fill: look.coal, alpha: 0.38 });
    // the head: black tufts on the ears, and a ruff that hangs from the cheeks in two points
    const S = ([x, y]) => { const a = 0.16, k = 1.2; return [82 + k * (x * Math.cos(a) - y * Math.sin(a)), -45 + k * (x * Math.sin(a) + y * Math.cos(a))]; };
    g.poly([[4, -5], [4.4, -22], [13, -7]].map(S), { ...O, fill: dark }).line([[4.4, -20], [2.6, -31]].map(S), { stroke: look.coal, thick: 1.9, cap: "round" });
    g.poly(through([[-5, 3], [0, -5.4], [8, -8.4], [16, -7], [22, -2.6], [28, 0.6], [30.4, 4], [28.6, 9], [23, 11.6], [17, 13.6], [14, 21], [10, 30], [5, 23], [-2, 21], [-6, 11]], 5, true).map(S), { ...O, fill: coat });
    g.poly(through([[20, 3.6], [27, 3.4], [30, 5], [28, 9.4], [22, 11.4], [16, 14], [13, 21], [10, 29], [7, 21], [12, 11]], 5, true).map(S), { fill: pale }).line(through([[15, 11.6], [11.6, 18], [10, 28]], 6).map(S), { stroke: look.coal, thick: 1.6, cap: "round" }).line(through([[28.6, 7.6], [24, 9.4], [20, 9]], 6).map(S), { stroke: look.edge, width: 1.4 });
    g.line(range(16, (i) => { const c = [-3 + 11 * hash(i, 31), 0 + 20 * hash(i, 32)]; return [c, [c[0] - 2 + 2 * hash(i, 33), c[1] + 4.4]].map(S); }), { stroke: mix(coat, look.coal, 0.4), thick: 0.8, alpha: 0.4, cap: "round" });
    g.poly([[-3, -3], [-6, -21], [8, -7]].map(S), { ...O, fill: coat }).poly([[-1.6, -5], [-4.6, -17], [5, -7.4]].map(S), { fill: dark }).line([[-5.6, -19], [-8.8, -32]].map(S), { stroke: look.coal, thick: 2.2, cap: "round" });
    g.poly(through([[26.8, 0.8], [30.6, 2.4], [29.8, 5]], 3, true).map(S), { fill: look.coal }).poly(through([[16, 0.6], [18.6, -2], [21.8, -0.4], [19, 1.6]], 4, true).map(S), { fill: look.coal }).circle(S([19, -0.3]), 1.3, { fill: look.honey }).circle(S([19.2, -0.3]), 0.6, { fill: look.coal });
  });
}
const startsWith = (s) => { const Y = years(s.h0, s.l0), h = range(60, (i) => Y.at((i / 60) * 11, 0)), a = Math.max(...h), b = Math.min(...h); return `${Math.round(s.h0)},000 hares and ${Math.round(s.l0)},000 lynx at the start. ${a - b < 6 ? "Both hills lie almost flat" : `The hares swing between ${Math.round(b)},000 and ${Math.round(a)},000`}`; };
const at0 = (s, w, tall) => { const { K, LOW } = scale(tall); return w ? [0, LOW - s.l0 * K] : [0, -s.h0 * K]; };

export default {
  ask: "Why do hunters and hunted rise and fall in turn?",
  live: true, still: 1.2,
  opening: { h0: 33.96, l0: 5.95, leap: 0.5, sun: 0, round: 0, lag: 0, half: 0, furs: 0, hold: 0 },
  frame: [20, -372, 270, 170], tall: [40, -470, 150, 230],
  title: { set: {}, at: "tl", frame: [38, -340, 226, 144], tall: [44, -544, 146, 250] },
  beats: [
    { say: "Snowshoe hares fill the snow of the northern forest while few lynx are about. One female can raise three or four litters in a summer, so the hill of hares climbs year by year.", at: "tl", set: { leap: 1 }, frame: [-130, -285, 330, 260], tall: [-60, -385, 200, 400] },
    { say: "With hares everywhere, each lynx catches about one a day. Their kittens live, and the lynx multiply too.", at: "bl", on: "bone", set: { leap: 1 }, frame: [112, -34, 206, 166], tall: [105, -100, 140, 280] },
    { say: "Now there are so many lynx that they catch hares faster than hares are born. The hares crash.", at: "tr", set: { leap: 1, sun: 1 }, frame: [150, -285, 330, 400], tall: [90, -400, 230, 570] },
    { say: "Then it is the lynx who go hungry. Few kittens live, and the lynx crash too.", at: "br", on: "bone", set: { leap: 1, sun: 1 }, frame: [290, -22, 280, 152], tall: [190, -90, 170, 270] },
    { say: "With few lynx left, the hares fill the snow again. One round takes about ten years.", at: "tl", set: { leap: 1, sun: 1, round: 1 }, frame: [40, -330, 1150, 460], tall: [70, -440, 560, 640] },
    { say: "The red beads are old records, and most of them count furs sold by trappers. Real hares and lynx rose and fell like this too.", at: "tl", set: { leap: 1, sun: 1, furs: 1 }, frame: [-34, -330, 1348, 494], tall: [-24, -425, 520, 630] },
    { size: "l", say: "The lynx are always late.", at: "tr", room: [0, 0.1, 0.86, 1], set: { leap: 1, sun: 1, lag: 1 }, frame: [20, -290, 460, 424], tall: [40, -385, 260, 560] },
    { say: "They keep multiplying while there is enough to eat. By the time they stop, half the hares are gone, and there are too many lynx to feed. First the hares crash, then the lynx.", at: "r", room: [0, 0, 1, 1], set: { leap: 1, sun: 1, lag: 1, half: 1 }, frame: [66, -300, 368, 230], tall: [70, -385, 180, 330] },
  ],
  play: { say: "Pull the red beads to start with more hares or more lynx. One start makes both hills lie flat. Find it.", at: "tr", set: { leap: 1, sun: 1, hold: 1, furs: 0, lag: 0, half: 0, h0: 62, l0: 11 }, frame: [-60, -385, 960, 520], tall: [-30, -530, 430, 710] },
  handles: [
    { key: "h0", min: 12, max: 75, label: "Hares at the start, in thousands", value: (s) => startsWith(s), from: 9, at: (s, env) => at0(s, 0, env.tall) },
    { key: "l0", min: 5, max: 50, label: "Lynx at the start, in thousands", value: (s) => startsWith(s), from: 9, at: (s, env) => at0(s, 1, env.tall) },
  ],
  draw(g, s, { look, view, t, tall, low, px }) {
    const { K, LOW, YEAR } = scale(tall), Y = years(s.h0, s.l0), [x0, y0, x1, y1] = view, near = px < 0.55, snow = look.bone, blue = mix(look.bone, look.river, 0.22), first = 69 * K, peak = CREST * YEAR, valley = (CREST + ROUND * 0.52) * YEAR;
    // the low sun, and spruce at the edge of the forest
    const sun = [lerp(peak + 26, valley, s.sun), lerp(-first - 40, -34 * K, s.sun)]; g.glow(sun, 130, look.ember, 0.32).circle(sun, 52, { fill: look.ember }).circle([sun[0] - 5, sun[1] - 5], 44, { fill: shade(look.ember, 0.1) });
    const spruce = (n, gap, h, c, sd) => { const a = Math.floor(x0 / gap) - 1, b = Math.ceil(x1 / gap) + 1; g.poly(range(b - a, (i) => { const k = i + a, x = (k + spread(k, sd) * 0.4) * gap, H = h * (0.6 + 0.6 * hash(k, sd + 1)) * (tall ? 1.4 : 1); return [[x, -H], ...range(5, (q) => { const u = (q + 1) / 5; return [[x + H * 0.17 * u, -H * (1 - u)], [x + H * 0.09 * u, -H * (1 - u) - H * 0.01]]; }).flat(), [x, 12], ...range(5, (q) => { const u = 1 - q / 5; return [[x - H * 0.09 * u, -H * (1 - u) - H * 0.01], [x - H * 0.17 * u, -H * (1 - u)]]; }).flat()]; }), { fill: c }); };
    spruce(0, 24, 78, mix(look.ground, look.river, 0.24), 3); spruce(0, 34, 58, mix(look.ground, look.river, 0.5), 8);
    // she comes down behind the first rows of hares
    if (s.leap < 1) { const u = s.leap; leaper(g, look, [peak + lerp(86, -36, u), -first - 24 - 4 * 34 * u * (1 - u) + (u > 0.5 ? (u - 0.5) ** 2 * 800 : 0)], 0.52, lerp(0.3, -0.56, u)); }
    // the hares
    const O = { stroke: look.edge, width: near ? 1.5 : 0.9 };
    const hares = (list, j) => {
      const ears = [], tips = [], body = [], belly = [], line = [], eyes = [];
      for (const [x, y, f, id] of list) { const tw = near ? Math.max(0, Math.sin(t * 1.4 + id * 2.1) - 0.93) * 14 : 0; EARS.forEach((e, i) => ears.push(put(e, x - tw * f * i * 0.6, y + tw * 0.5, f))); TIPS.forEach((e, i) => tips.push(put(e, x - tw * f * i * 0.6, y + tw * 0.5, f))); body.push(put(HARE, x, y, f)); belly.push(put(BELLY, x, y, f)); if (px < 0.9) line.push(put(HAUNCH, x, y, f)); eyes.push(range(6, (k) => [x + f * (8.8 + 0.85 * Math.cos(k)), y - 12 + 0.95 * Math.sin(k)])); }
      const c = j % 2 ? snow : shade(snow, -0.025); g.poly(ears, { ...O, fill: shade(snow, -0.12) }).poly(tips, { fill: look.coal }).poly(body, { ...O, fill: c }).poly(belly, { fill: blue }); if (line.length) g.line(line, { stroke: mix(look.edge, blue, 0.35), width: near ? 1.2 : 0.7 }); g.poly(eyes, { fill: look.coal });
      if (near) g.line(list.map(([x, y, f]) => [[x + f * 12.6, y - 10.6], [x + f * 11.4, y - 9.8]]), { stroke: look.edge, width: 1.2 });
    };
    if (y0 < 10) hill(g, { x0, x1, gap: 22, row: ROW, height: (x) => Y.at(x / YEAR, 0) * K, base: 3, sprite: hares, seed: 4 });
    // the snow they sit on, which is also the ground behind the lynx
    const drift = (y, sd) => range(41, (i) => { const x = lerp(x0 - 5, x1 + 5, i / 40); return [x, y - 3 + 2.2 * Math.sin(x * 0.021 + sd) + 1.2 * Math.sin(x * 0.057 + sd * 2)]; });
    const bank = (y, sd, to) => { g.poly([...drift(y, sd), [x1 + 5, to], [x0 - 5, to]], { fill: g.linear([0, y], [0, y + 110], [[0, snow], [1, mix(snow, blue, 0.75)]]), stroke: mix(blue, look.river, 0.35), width: 1 }); };
    bank(0, 1, LOW + 30);
    // the lynx
    const coat = mix(look.tawny, look.bone, 0.36), pale = mix(look.bone, look.tawny, 0.14), deep = mix(coat, look.coal, 0.3), B = LYNXBITS;
    const cats = (list, j) => {
      const all = (pts) => list.map(([x, y, f]) => put(pts, x, y, f)), many = (sets) => list.flatMap(([x, y, f]) => sets.map((q) => put(q, x, y, f)));
      g.poly(all(B.tail), { ...O, fill: look.coal }).poly(many(B.ears), { ...O, fill: deep }).line(many(B.tufts), { stroke: look.coal, thick: 1.1, cap: "round" }).poly(all(CAT), { ...O, fill: j % 2 ? coat : shade(coat, -0.05) }).poly(all(B.bib), { fill: pale }).poly(all(B.ruff), { fill: pale, stroke: mix(look.edge, coat, 0.4), width: near ? 1 : 0.5 });
      if (px < 0.9) g.line(all(B.haunch), { stroke: deep, width: near ? 1.6 : 0.8 }).poly(list.flatMap(([x, y, f]) => B.spots.map(([a, b]) => range(6, (k) => [x + a * f + 0.8 * Math.cos(k), y + b + 0.7 * Math.sin(k)]))), { fill: look.coal, alpha: 0.4 }).line(all([[1.6, -32], [2.4, -27.6], [3.5, -24.4]]), { stroke: look.coal, thick: 0.6, cap: "round" });
      g.poly(list.map(([x, y, f]) => put([[13, -34.4], [14.8, -33.4], [13.8, -32]], x, y, f)), { fill: look.coal }).poly(list.map(([x, y, f]) => range(6, (k) => [x + f * (9 + 1.05 * Math.cos(k)), y - 35.6 + 0.95 * Math.sin(k)])), { fill: look.coal });
    };
    if (y1 > LOW - 330) hill(g, { x0, x1, gap: 32, row: LROW, height: (x) => Y.at(x / YEAR, 1) * K, base: LOW + 3, sprite: cats, seed: 9 });
    bank(LOW, 4, y1 + 400);
    // counts: a post for each year with a bead at the number
    const post = (x, base, n, k, big) => { if (k <= 0) return; const y = base - n * K, dy = (1 - k) * (n * K + 24); g.with({ clip: [[x - 40, base + 1], [x + 40, base + 1], [x + 40, base - 900], [x - 40, base - 900]] }, () => { g.line([[x, base + 4], [x, y + dy]], { stroke: snow, thick: big ? 6 : 4.6 }).line([[x, base + 4], [x, y + dy]], { stroke: look.edge, thick: big ? 2.8 : 2 }); const r = big ? 9 : 8; g.circle([x, y + dy], r, { fill: look.carmine, stroke: snow, width: 2 }).circle([x - r * 0.3, y + dy - r * 0.34], r * 0.3, { fill: mix(look.carmine, look.bone, 0.55) }); }); };
    if (s.furs > 0) FURS.forEach(([h, l], i) => { const k = phase(s.furs, (i / 20) * 0.6, (i / 20) * 0.6 + 0.4); post(i * YEAR, 0, h, k); post(i * YEAR, LOW, l, k); });
    if (s.furs > 0) for (const i of [0, 10, 20]) g.label(`${1900 + i}`, [i * YEAR, LOW + 20], { size: 14, bold: true, alpha: phase(s.furs, 0.7, 1) });
    if (s.hold > 0) { post(0, 0, s.h0, s.hold, true); post(0, LOW, s.l0, s.hold, true); for (const [w, n] of [[0, s.h0], [1, s.l0]]) { const p = at0(s, w, tall); const say = `${Math.round(n)},000 ${w ? "lynx" : "hares"}`, q = [p[0] + 18 * px, p[1] - 9 * px], o = { weight: 700, font: SANS, anchor: "start", alpha: phase(s.hold, 0.7, 1) }; g.type(say, q, 16 * px, { ...o, fill: snow, stroke: snow, width: 7 }); g.type(say, q, 16 * px, { ...o, fill: look.ink }); } }
    // how late the lynx are
    const leave = 1 - phase(s.hold, 0, 0.2); if (s.lag > 0 && leave > 0) {
      const a = CREST * YEAR, b = LATE * YEAR, ya = -Y.at(CREST, 0) * K - 1, yb = LOW - Y.at(LATE, 1) * K - 14, k = phase(s.lag * leave, 0, 0.45), m = phase(s.lag * leave, 0.4, 0.75), R = Math.min(7, 13 * px), red = (p) => { g.line(p, { stroke: snow, width: 7, cap: "round", join: "round" }).line(p, { stroke: look.carmine, width: 3.6, cap: "round", join: "round" }); };
      red([[a, LOW - 4], [a, lerp(LOW - 4, ya, k)]]); if (m > 0) red([[b, LOW - 4], [b, lerp(LOW - 4, ya, m)]]);
      const q = phase(s.lag * leave, 0.7, 1); if (q > 0) { red([[a, ya], [lerp(a, b, q), ya]]); g.label(`${Math.round((LATE - CREST) * 12)} months`, [(a + b) / 2, ya - 17 * px], { size: 18, bold: true, anchor: "middle", alpha: phase(q, 0.5, 1) }); }
      for (const [x, y, w] of [[a, ya, k], [b, yb + 12, m]]) if (w > 0.95) g.circle([x, y], R, { fill: look.carmine, stroke: snow, width: 2, alpha: (w - 0.95) * 20 });
    }
    // what they lost while the lynx were still multiplying
    if (s.half > 0) { const b = LATE * YEAR, ya = -Y.at(CREST, 0) * K - 1, yb = -Y.at(LATE, 0) * K - 5, k = phase(s.half, 0.25, 0.85) * leave, y = lerp(ya, yb, k), T = 10, H = 16, arrow = (e) => [[b - 3.4 - e, ya - e], [b + 3.4 + e, ya - e], [b + 3.4 + e, y - H], [b + T + e * 1.8, y - H - e], [b, y + e * 1.6], [b - T - e * 1.8, y - H - e], [b - 3.4 - e, y - H]]; if (k > 0.12) { g.poly(arrow(2), { fill: snow }).poly(arrow(0), { fill: look.carmine }); g.label(tall ? "half the\nhares" : "half the hares", [b + 18, lerp(ya, yb, tall ? 0.36 : 0.14)], { size: 18, bold: true, anchor: "start", alpha: phase(s.half, 0.7, 1) * leave }); } }
    // one whole round, crest to crest
    if (s.round > 0) { const a = CREST * YEAR, b = (CREST + ROUND) * YEAR, y = -first - 30 * px - 14, e = lerp(a, b, phase(s.round, 0.84, 0.99)), red = (p) => { g.line(p, { stroke: snow, width: 6, cap: "round", join: "round" }).line(p, { stroke: look.carmine, width: 3.2, cap: "round", join: "round" }); }; const k = phase(s.round, 0.78, 0.88); if (k > 0) { red([[a, y + 16 * px * k], [a, y], [e, y], ...(e > b - 1 ? [[e, y + 16 * px]] : [])]); g.label(`${Math.round(ROUND)} years`, [(a + b) / 2, low ? y + 18 * px : y - 17 * px], { size: 18, bold: true, anchor: "middle", alpha: phase(s.round, 0.93, 1) }); } }
    // light snow
    g.poly(range(70, (i) => { const w = x1 - x0, h = y1 - y0, v = 0.02 + 0.025 * hash(i, 3), y = y0 + mod(hash(i, 1) + t * v, 1) * h, x = x0 + mod(hash(i, 2) + 0.012 * Math.sin(t * 0.6 + i), 1) * w, r = px * (1 + 1.6 * hash(i, 4)); return range(6, (k) => [x + r * Math.cos(k * 1.047), y + r * Math.sin(k * 1.047)]); }), { fill: snow, alpha: 0.85 });
  },
  notes: {
    answer: "Lynx are predators, and hares are their prey. Hares multiply until many lynx can live on them. The lynx then multiply until they catch hares faster than hares are born. The hares crash, the lynx starve, and the few hares left start again. The lynx follow behind, because it takes plentiful food to raise more of them. Neither side settles.",
    meet: [["Old fur ledgers", "The Hudson's Bay Company counted the furs it bought for more than a century. Biologists read the ten-year rise and fall of hares and lynx out of its books. After 1903 the hare beads here come from questionnaires instead."], ["Greenhouses", "Growers release tiny wasps to hunt whiteflies. Some also keep a small colony of both on spare plants, so there are always wasps when the next whiteflies come."], ["Fishing in wartime", "During the First World War fishing in the Adriatic slowed, and the share of sharks and other hunters in the catch went up. Vito Volterra worked out why with the same two rules as here."]],
    number: ["10 years", "About how long one round takes for snowshoe hares and lynx, from one peak to the next."],
    wrong: ["Predators keep their prey at a steady number.", "Not always. Here both numbers swing. In the real forest nearly every hunter eats hares, and hares that are chased all winter have fewer young, which makes the crash deeper."],
    about: { name: "Lotka-Volterra equations", wiki: "https://en.wikipedia.org/wiki/Lotka%E2%80%93Volterra_equations" }, see: ["animals/flocking"],
  },
};
