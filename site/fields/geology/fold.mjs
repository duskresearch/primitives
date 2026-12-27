import { add, clamp, lerp, phase, range, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { LEAN, block, faulted, push, rockColor } from "./parts.mjs";

// A block 10 kilometers long, pushed from its right end. `lean` is the steepest slope of the layers, in radians.
// The layers keep their length: the block shortens only because they stop lying flat.
const L = 1080, KM = 10 / L, BASE = 300, REF = 95, HOLD = 0.55, n = 360;
const STACK = [["sandstone", 30], ["redbed", 32], ["limestone", 28], ["shale", 26], ["coal", 9], ["sandstone", 30], ["redbed", 20], ["limestone", 40], ["shale", 34], ["conglomerate", 26], ["redbed", 40], ["sandstone", 30], ["limestone", 26], ["shale", 44], ["schist", 260]].map(([kind, h]) => ({ kind, h }));
const TOP = [0]; STACK.forEach((l) => TOP.push(TOP.at(-1) + l.h));
const slope = (s, lean) => { const u = clamp(s / L); return lean * (0.86 + 0.28 * u) * Math.sin(2 * Math.PI * 2 * u); };
const memo = new Map();
function bend(lean) { // the shape of one layer, measured along the rock, and the warp that carries every other layer with it
  const key = lean.toFixed(5); if (memo.has(key)) return memo.get(key);
  const tab = [[0, 0]]; for (let i = 0; i < n; i++) { const a = slope(((i + 0.5) / n) * L, lean), p = tab[i]; tab.push([p[0] + (Math.cos(a) * L) / n, p[1] - (Math.sin(a) * L) / n]); }
  const C = (s) => { if (s <= 0) return [s, 0]; if (s >= L) return [tab[n][0] + s - L, tab[n][1]]; const f = (s / L) * n, i = Math.min(n - 1, Math.floor(f)); return [lerp(tab[i][0], tab[i + 1][0], f - i), lerp(tab[i][1], tab[i + 1][1], f - i)]; };
  const most = (0.8 * L) / (4 * Math.PI * 1.14 * Math.max(lean, 0.05) * HOLD), warp = (s, y) => { const d = y - REF, h = most * Math.tanh(d / most), a = slope(s, lean) * HOLD, c = C(s); return [c[0] + h * Math.sin(a), REF + c[1] + h * Math.cos(a) + (d - h)]; };
  const out = { warp, C, wide: tab[n][0], crest: Math.min(warp(L * 0.25, 0)[1], warp(L * 0.75, 0)[1]) }; if (memo.size > 80) memo.clear(); memo.set(key, out); return out;
}
/** A line ruled straight down through the flat layers at place m. In the bent stack each layer still carries its own piece of it, square to the layer. */
function ruled(B, lean, m) {
  const q = L / 4, k = Math.floor(m / q), part = m / q - k;
  return STACK.slice(0, -1).map((l, i) => {
    const d = TOP[i] + l.h / 2, N = 44, len = [0], pts = range(N + 1, (j) => B.warp((k + j / N) * q, d)); for (let j = 1; j <= N; j++) len.push(len[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
    let j = 1; while (j < N && len[j] < part * len[N]) j++; const s = (k + (j - 1 + (part * len[N] - len[j - 1]) / (len[j] - len[j - 1])) / N) * q, a = B.warp(s, TOP[i]), b = B.warp(s, TOP[i + 1]), e0 = B.warp(s - 2, d), e1 = B.warp(s + 2, d), T = [e1[0] - e0[0], e1[1] - e0[1]], t = Math.hypot(...T), u = [T[0] / t, T[1] / t], nn = [-u[1], u[0]], c = B.warp(s, d), up = (a[0] - c[0]) * nn[0] + (a[1] - c[1]) * nn[1], dn = (b[0] - c[0]) * nn[0] + (b[1] - c[1]) * nn[1];
    return [add(c, nn, up), add(c, nn, dn)];
  });
}
const F = { x: 560, dip: 52 };
const land = (s) => lerp(bend(s.lean).crest - 8, 118, s.wear);
const DOWN = 10 / KM; // ten kilometers, at the scale of the block
const WORN = { lean: 1.05, wear: 0.72, depth: 460 }, HOT = 1.12; // the block that rain has cut down, and the one that is still deep

export default {
  ask: "How can solid rock bend without snapping?",
  // dive: 0 at the surface, 1 ten kilometers down. The block we follow stays where it is and the ground goes past it. tail: 1 when a worn block is left behind on top
  opening: { lean: 0, snap: 0, heat: 0, rule: 0, wear: 0, dive: 0, tail: 0, grip: 0, depth: 150, push: 1, size: 0, names: 0 },
  frame: [-20, -150, 1180, 520], tall: [380, -300, 700, 760],
  title: { set: { lean: HOT, push: 0 }, frame: [-10, -240, 850, 565], tall: [330, -250, 440, 600], at: "bl" },
  beats: [
    { say: "Sand and mud settle flat. Buried and hardened into rock, they make a stack of level layers. This block is 10 kilometers long.", at: "tl", set: { size: 1 }, frame: [-20, -120, 1180, 470], tall: [830, -110, 330, 480] },
    { say: "Push cold rock from the side, and it snaps. One half rides up over the other.", at: "tl", set: { snap: 1, size: 1 }, frame: [120, -210, 960, 560], tall: [470, -170, 380, 540] },
    { say: "Ten kilometers down, rock is as hot as a kitchen oven and squeezed tight from every side.", at: "tl", flood: "basalt", set: { heat: 1, dive: 1, grip: 1 }, frame: [-90, -235, 1330, 620], tall: [785, -170, 440, 580] },
    { say: "Push it there, slowly, and it bends.", size: "l", at: "tl", flood: "basalt", set: { lean: 0.95, heat: 1, dive: 1, size: 1 }, frame: [-20, -250, 1180, 620], tall: [500, -250, 480, 640] },
    { say: "Flatten the layers again and rule a straight line down through them.", at: "tl", flood: "basalt", set: { rule: 1, dive: 1, heat: 0.7, depth: 50 }, frame: [155, -22, 500, 212], tall: [320, -36, 170, 300], room: [0, 0.31, 1, 1] },
    { say: "Now bend them. The line breaks into steps, because every layer has slid a little over the one below. Pages do the same when you curl a paperback.", at: "tc", flood: "basalt", set: { rule: 1, lean: 0.95, dive: 1, heat: 0.7, depth: 50 }, frame: [194, -162, 500, 245], tall: [215, -165, 200, 330], room: [0, 0.12, 1, 1] },
    { say: "Much later the land rises, and rain wears the tops off. The folds show on the ground as stripes. The oldest rock lies in the middle of each arch.", at: "tr", set: { ...WORN, push: 0, names: 1 }, frame: [-10, -192, 1010, 512], tall: [505, -190, 340, 560] },
    { say: "Rock bends when it is hot, held tight and given millions of years. Each layer slips a little and stretches a little, so none of them has to snap.", at: "tl", flood: "basalt", set: { lean: HOT, heat: 1, dive: 1, tail: 1, push: 0 }, frame: [395, -250, 330, 310], tall: [440, -240, 250, 370] },
  ],
  play: { say: "Push the end in until the folds stand almost upright. Then drag the top down to wear it away, and find the oldest rock.", at: "tl", set: { lean: 0.95, wear: 0.3, depth: 300, size: 1, heat: 0, dive: 0, tail: 2, push: 1 }, frame: [-10, -265, 1220, 610], tall: [465, -340, 700, 760] },
  handles: [
    { key: "lean", min: 0, max: 1.3, label: "How far the block is squeezed", value: (s) => `The end is pushed in ${(10 - bend(s.lean).wide * KM).toFixed(1)} kilometers, and the steepest layers stand at ${Math.round((s.lean * 1.1 * 180) / Math.PI)} degrees`, from: 9, at: (s) => { const d = s.depth * 0.5; return [bend(s.lean).wide + d * LEAN[0], 165 - d * LEAN[1]]; } },
    { key: "wear", min: 0, max: 1, label: "How far the land is worn down", value: (s) => { const B = bend(s.lean), y = land(s), i = TOP.findIndex((v) => B.warp(L * 0.75, v)[1] > y); return `${(Math.max(0, y - B.crest) * KM).toFixed(1)} kilometers worn off the arches. The oldest rock in sight is ${i < 2 ? "the top layer" : `layer ${i} from the top`}`; }, from: 9, at: (s) => { const B = bend(s.lean), p = B.warp(L * 0.75, 0); return [p[0], Math.max(land(s), p[1])]; } },
  ],
  thumb: 0, strip: [1, 2, 4, 6],
  draw(g, s, env) {
    const { look, view } = env, cold = s.snap > 0 && s.dive > 0, tail = s.tail > 0 && s.tail <= 1, up = -DOWN * s.dive, put = (y, o) => { if (y + 420 > view[1] && y - 420 < view[3]) g.with({ at: [0, y] }, () => stack(g, o, env)); };
    if (s.dive > 0) { g.flood(alpha(look.basalt, s.dive)); passing(g, look, env, s.dive, up); }
    if (cold) put(up, { ...s, lean: 0, snap: 1, heat: 0, grip: 0, size: 1, push: 1 }); // the broken block stays up there
    if (tail) put(up, { ...s, ...WORN, heat: 0, names: 1, size: 0 });
    put(cold || tail ? DOWN + up : 0, cold ? { ...s, snap: 0 } : tail ? { ...s, lean: HOT, wear: 0, depth: 150, names: 0 } : s);
  },
  notes: {
    answer: "Near the surface rock is cold and brittle, so a hard push snaps it. Kilometers down it is hot and squeezed from every side. If the push is slow, the layers slide over one another and the rock itself creeps, crystal by crystal. Over millions of years a flat stack bends into arches and troughs.",
    meet: [["A road cut", "Where a highway slices through hills, look for stripes that climb, turn over and come back down."], ["The Appalachians", "Seen from space, the long curving ridges of Pennsylvania are the worn edges of folded layers. The hard layers still stand up."], ["Oil and gas", "They float up through wet rock and collect under the top of an arch, if a layer there is tight enough to hold them."], ["A phone book", "Curl one and its edge turns into a slope, because every page has slid past the next."]],
    number: ["25 °C", "About how much warmer rock gets with every kilometer you go down in the upper part of the crust. Ten kilometers down it is roughly 250 °C hotter than at the surface."],
    wrong: ["Rock has to melt before it can bend.", "Folded rock stayed solid the whole time. Heat, pressure and time let it creep, the way ice in a glacier does."],
    about: { name: "Fold (geology)", wiki: "https://en.wikipedia.org/wiki/Fold_(geology)" }, see: ["geology/fault", "geology/metamorphic-rock", "geology/plate-tectonics"],
  },
};
function lerpP(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }
/** The ground we pass on the way down: a rough join in the rock at every kilometer. */
function passing(g, look, { view, tall }, dive, up) {
  const show = clamp(6 * dive * (1 - dive) - 0.45); if (show < 0.01) return; const ink = mix(look.soft, look.cream, phase(dive, 0.3, 0.7)), w = view[2] - view[0];
  for (let km = 4; km < 10; km++) { const y = km / KM + up; if (y < view[1] - 30 || y > view[3] + 30) continue; const at = (x) => y + 9 * wobble(x / 150, km) + 3 * wobble(x / 37, km + 4), x0 = view[0] + w * (tall ? 0.1 : 0.06), gap = 74 * g.px; g.line([range(60, (i) => { const x = lerp(x0 + gap, view[2] + 9, i / 59); return [x, at(x)]; }), range(8, (i) => { const x = lerp(view[0] - 9, x0 - 10 * g.px, i / 7); return [x, at(x)]; })], { stroke: ink, width: 1.4, alpha: 0.5 * show }); g.label(`${km} km`, [x0, at(x0 + gap)], { size: 19, anchor: "start", color: ink, alpha: show }); }
}
/** One block, wherever it is. */
function stack(g, s, { look, view }) {
  const crack = phase(s.snap, 0.14, 0.46), slip = phase(s.snap, 0.46, 1), lean = s.lean * phase(1 - s.snap, 0.54, 1), B = bend(lean), flat = lean < 0.002, W = B.wide, depth = s.depth, back = [depth * LEAN[0], -depth * LEAN[1]];
  const worn = land({ ...s, lean }), ground = s.wear > 0.001 ? (x) => worn + 7 * wobble(x / 90, 3) * Math.min(1, s.wear * 6) + 2.5 * wobble(x / 24, 8) * Math.min(1, s.wear * 6) : undefined;
  const base = { layers: STACK, y: 0, base: BASE, depth, mark: 12, rough: 1.5, seed: 4, shadow: 1 - 0.4 * s.dive, step: 4.5 };
  // where the block used to end
  const gone = L - W + slip * 86 * Math.cos((F.dip * Math.PI) / 180), was = clamp(gone / 30) * s.push;
  if (was > 0.01) { const o = { stroke: mix(look.soft, look.cream, phase(s.dive, 0.3, 0.7)), width: 1.2, dash: [5, 5], alpha: 0.8 * was }; g.line([[[W, BASE], [L, BASE], [L + back[0], BASE + back[1]]], [[L, BASE], [L, 0], [L + back[0], back[1]], [L + back[0], BASE + back[1]]]], o); }
  let end = W;
  if (slip > 0.001) {
    const move = faulted({ ...F, slip: -86 * slip }), span = [0, L + 120]; end = move(L, 0)[0];
    block(g, look, { ...base, x0: 0, x1: L, ends: [null, F], span });
    block(g, look, { ...base, x0: 0, x1: end, ends: [F, null], span, warp: move, shadow: 0 });
  } else block(g, look, { ...base, x0: 0, x1: W, span: [0, L + 120], warp: flat ? undefined : B.warp, ground });
  if (crack > 0) { // the break itself: jagged, with splinters beside it
    const t = Math.tan((F.dip * Math.PI) / 180), at = (y, o = 0) => B.warp(F.x + y / t + o, y), lo = lerp(-1, BASE, crack), jag = range(41, (i) => { const y = lerp(0, lo, i / 40); return at(y, 3.2 * wobble(y / 9, 5)); });
    g.line(jag, { stroke: look.edge, width: 3 });
    g.line(range(9, (i) => { const y = 16 + i * 32, a = phase(crack, y / BASE - 0.05, y / BASE + 0.12), d = i % 2 ? 1 : -1, p = at(y); return [p, add(p, [d * 16, d * 5 + 4], a), add(p, [d * 30, d * 5 + 16 * (i % 3)], a)]; }), { stroke: look.edge, width: 1.4, alpha: 0.85 });
  }
  // heat, rising through the block from below
  if (s.heat > 0) { const G = (k) => [[0, alpha(look.lava, 0)], [0.55, alpha(look.lava, 0.2 * k * s.heat)], [1, alpha(look.lava, 0.72 * k * s.heat)]]; g.poly([[0, 20], [W, 20], [W, BASE], [0, BASE]], { fill: g.linear([0, 20], [0, BASE], G(1)) }).poly([[W, 20], add([W, 20], back), add([W, BASE], back), [W, BASE]], { fill: g.linear([W, 20], [W, BASE], G(0.8)) }); g.with({ blend: "screen" }, () => g.line([[2, BASE], [W, BASE], add([W, BASE], back)], { stroke: look.lava, thick: 5, alpha: 0.7 * s.heat })); }
  // the ruled lines
  if (s.rule > 0.001) for (const [i, m] of [0.125, 0.375, 0.625, 0.875].entries()) {
    const P = ruled(B, lean, m * L), p = phase(s.rule, i * 0.06, 0.8 + i * 0.06) * P.length, bars = P.map(([a, b], j) => [a, lerpP(a, b, clamp(p - j))]).filter((_, j) => p > j);
    if (bars.length) g.with({ clip: [[0, s.wear > 0.001 ? worn + 6 : -400], [W, s.wear > 0.001 ? worn + 6 : -400], [W, BASE - 1], [0, BASE - 1]] }, () => g.line(bars, { stroke: look.edge, thick: 8.4, cap: "butt" }).line(bars, { stroke: look.quartz, thick: 5.6, cap: "butt" }));
  }
  // the push: the arrow is as long as the distance the end has moved
  if (s.push > 0.01 && gone > 4) { const y = 165 - depth * 0.5 * LEAN[1], x = end + back[0] + 10; push(g, look, [x + gone, y], [x, y], { thick: 26, alpha: s.push * clamp((gone - 8) / 30) }); }
  if (s.size > 0.01) { const c = mix(look.ink, look.cream, phase(s.dive, 0.3, 0.7)), y = BASE + 26, a = Math.max(0, view[0]), b = Math.min(end, view[2]); g.line([[[0, y], [end, y]], [[0, y - 7], [0, y + 7]], [[end, y - 7], [end, y + 7]]], { stroke: c, width: 1.3, alpha: s.size }); g.label(`${(end * KM).toFixed(1).replace(".0", "")} km`, [(a + b) / 2, y + 20 * Math.max(1, g.px)], { size: 17, bold: true, alpha: s.size, color: c }); }
  // on the worn land: which stripe is which, lettered along the stripe
  if (s.names > 0.01) for (const [m, word, ink] of [[0.25, "oldest", look.ink], [0.5, "youngest", look.cream], [0.75, "oldest", look.ink]]) { const p = B.warp(L * m, 0), a = phase(s.names, 0.6 + m * 0.3, 0.75 + m * 0.3); g.type(word, [p[0] + back[0] * 0.5, worn + back[1] * 0.5], 31, { italic: true, rot: Math.atan2(-LEAN[1], LEAN[0]), fill: ink, alpha: a }); }
  // the squeeze from every side: the same push all round
  if (s.grip > 0.01) [[[180, -128], [180, -62]], [[570, -128], [570, -62]], [[960, -128], [960, -62]], [[L + 146, 138], [L + 80, 138]], [[960, 376], [960, 310]], [[570, 376], [570, 310]], [[180, 376], [180, 310]], [[-78, 165], [-12, 165]]].forEach(([p, q], i) => { const k = phase(s.grip, 0.3 + i * 0.04, 0.72 + i * 0.04), o = [(p[0] - q[0]) * (1 - k) * 1.6, (p[1] - q[1]) * (1 - k) * 1.6]; push(g, look, add(p, o), add(q, o), { thick: 22, alpha: clamp(k * 4) }); });
}
