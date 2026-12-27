// Eleven loose wedges in a ring. The line of push is worked out joint by joint from the ten-ton weight and from every stone's own weight (2.3 tons to the cubic meter).
// When a foot slides, the ring bends at the corners of six joints: ring() solves that movement. _arch-fall.mjs holds what happens when nothing stops it.
import { add, clamp, cubic, lerp, phase, polar, rad, range, sub, unit, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { DEPTH, F, bar, block, earth, force, near, page, person, shove, stone, wedges, weight, weightSize, yard } from "./parts.mjs";
import { LASTS, STONES, fallen, timeAt } from "./_arch-fall.mjs";

const r = 200, R = 280, KEY = 302, SLAB = 326, GROUND = -40, RHO = 2.3e-4;
const ONE = rad(180 / 11.3), HALF = ONE * 0.65, HINGE = 2 * ONE, TOPS = Math.PI / 2 - HALF;     // one stone, half the top stone, the joint that opens, the joint beside the top stone
const A = polar(r, HINGE), B = polar(R, TOPS), SPAN = sub(B, A), REACH = Math.hypot(...SPAN), LEAN = Math.atan2(SPAN[1], SPAN[0]);
// the top stone gets more points around its edge, so that its chisel marks are spread over the whole face
const LIST = wedges({ r, R }).map((c) => (c.key ? { ...c, shape: [...c.shape.slice(0, 8), ...range(8, (i) => [lerp(c.shape[8][0], c.shape[9][0], i / 7), KEY])] } : c));
// the right half in 45 thin slices, nine to a stone, from the top stone to the foot
const N = 45, RC = (2 / 3) * (R ** 3 - r ** 3) / (R * R - r * r), SLICES = range(N, (i) => { const a = TOPS * (1 - (i + 0.5) / N); return { a, p: polar(RC, a), w: ((R * R - r * r) / 2) * (TOPS / N) * RHO }; });
const spin = (p, th, d) => { const x = p[0] - A[0], z = p[1] - A[1], c = Math.cos(th), s = Math.sin(th); return [A[0] + d + x * c - z * s, A[1] + x * s + z * c]; };

/** The ring when it carries `tons` and its right foot has slid `foot` units: how far each part moves, and the line of push through it, for one half. */
function ring(foot, tons) {
  const TOP = (tons + 2.17) / 2, d = foot / 2, th = Math.acos(clamp((SPAN[0] - d) / REACH, -1, 1)) - LEAN, up = (p) => spin(p, th, d), low = (p) => [p[0] + d, p[1]], part = (a) => (a > HINGE + 1e-6 ? up : low), drop = B[1] - up(B)[1];
  // at every joint, from the top stone to the foot: the weight W that rests on it, and M, that weight times its distance from the middle
  let W = TOP, M = TOP * 24; const joints = [{ a: TOPS, W, M }]; SLICES.forEach((s, i) => { W += s.w; M += s.w * part(s.a)(s.p)[0]; joints.push({ a: TOPS * (1 - (i + 1) / N), W, M }); });
  // closed, the push keeps as near to the middle of the stones as it can (solved for 0 to 20 tons, then fitted). Open, it has to pass through the corners that still touch
  const turn = (j, p) => j.W * p[0] - j.M, a = low(polar(r + 11, HINGE)), b = up(polar(R - 10, TOPS)), at = turn(joints[0], b), h1 = (turn(joints[27], a) - at) / (b[1] - a[1]), open = phase(foot, 0, 14), H = lerp(2.98 + 0.4255 * tons, h1, open), top = lerp(291.8 - 240 / (tons + 7), b[1] + at / h1, open);
  // where it crosses each joint: there the turning of the push and of the weights cancels
  const line = joints.map((j) => { const p = part(j.a)(polar(r, j.a)), e = sub(part(j.a)(polar(R, j.a)), p), u = (H * top + j.M - j.W * p[0] - H * p[1]) / (j.W * e[0] + H * e[1]); return [...add(p, e, u), j.W]; }), end = line.at(-1), sole = end[0] - (H * GROUND) / W;
  return { d, th, up, low, drop, H, V: W, sole, line: [...line, [end[0] + (H * 110) / W, -110, W]] };
}

export default {
  ask: "What holds an arch up when nothing glues its stones together?",
  live: true, still: 1.2, strip: [2, 4, 5, 7],
  opening: { fan: 0, lift: 0, timber: 0, load: 1, tons: 10, flow: 0, foot: 0, size: 0, out: 0, walk: -900, land: 1, rope: 0, mark: 0, down: 0 },
  frame: [-335, -490, 700, 560], tall: [-118, -770, 487.5, 1055],
  title: { at: "bc", set: { fan: 74, load: 0, land: 0 }, frame: [-385, -405, 810, 430], room: [0.03, 0.07, 0.97, 0.9], tall: [-112, -790, 500, 1082], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "These stones are loose. There is no glue between them, yet together they carry ten tons.", at: "l", room: [0.3226, 0.1233, 0.9545, 0.9322], tallRoom: [0, 0, 1, 1], set: { walk: 10 } },
    { say: "An arch cannot stand until it is whole. The stones are laid on a timber frame, from both feet up, and the top one goes in last.", at: "tr", set: { timber: 1, load: 0, lift: 1, walk: 426 }, frame: [-335, -412, 800, 470], room: [0.026, 0.1356, 0.8594, 0.9189], tall: [-338, -1246, 696, 1507], tallRoom: [0, 0, 1, 1] },
    { say: "That stone is a wedge, wider on top than underneath. It is too wide to drop through the gap.", at: "l", set: { timber: 1, load: 0, lift: 0.5, size: 1, walk: 426 }, frame: [-105, -378, 215, 200], room: [0.3764, 0.1244, 0.9632, 0.9978], tall: [-95, -428, 190, 411], tallRoom: [0, 0, 1, 1] },
    { say: "Take the timber away. The top stone can fall only by shoving its neighbors apart.", size: "l", at: "l", set: { flow: 0.3, walk: 900 }, frame: [-150, -490, 330, 305], room: [0.488, 0.1167, 1.0724, 0.9808], tall: [-98, -537, 205, 444], tallRoom: [0, 0, 1, 1] },
    { say: "They lean on the next two, and those on the next. The push runs around the ring to the ground, and it grows as every stone adds its own weight.", at: "l", set: { flow: 1, walk: 900 }, frame: [-335, -490, 700, 560], room: [0.2948, 0.1233, 0.9267, 0.9322], tall: [-338, -960, 696, 1507], tallRoom: [0, 0, 1, 1] },
    { say: "At the foot the push points outward as well as down.", at: "l", set: { flow: 1, out: 1, walk: 900 }, frame: [150, -133, 290, 180], room: [0.4333, 0.0811, 0.9569, 0.8611], tall: [142, -278, 289, 625], tallRoom: [0, 0, 1, 1] },
    { say: "Let one foot slide and the gap at the top gets wider. Now the wedge can sink, and the joints gape open.", at: "tr", set: { flow: 1, foot: 62, mark: 1, walk: 900 }, frame: [-335, -464, 770, 530], room: [0.0215, 0.1211, 0.7701, 0.9456], tall: [-170, -835, 609, 1319], tallRoom: [0, 0, 1, 1] },
    { say: "Each stone leans on the next, all the way to the feet. These stones are thick, so as long as the feet can't slide, no gap can widen and no stone can drop. Twice the load only squeezes them tighter.", at: "l", set: { flow: 1, walk: 40, tons: 20 }, frame: [-335, -531, 700, 600], room: [0.3181, 0.1244, 0.9014, 0.9244], tall: [-338, -960, 696, 1507], tallRoom: [0, 0, 1, 1] },
  ],
  play: { say: "Pull the right foot out as far as it goes. The arch still stands. Then let it slide, and find the four stones that stay up.", at: "tr", set: { flow: 1, tons: 10, walk: -900, foot: 0, rope: 1, mark: 1 }, frame: [-336, -490, 950, 566], room: [0.0278, 0.1239, 0.8524, 0.91], tall: [-338, -1018, 815, 1764], tallRoom: [0, 0, 1, 1] },
  buttons: [{ name: "slide", label: "Let the foot slide", from: 9, lasts: LASTS + 0.2, set: { down: 1 }, says: "The arch opens at its joints and falls. Four stones stay up" }, { name: "again", label: "Build it again", from: 9, lasts: 1.4, set: { foot: 0, down: 0 } }],
  handles: [{ key: "foot", min: 0, max: 64, label: "How far the right foot has slid, in centimeters", from: 9, value: (s, env) => told(s, env), at: (s, env) => [354 + slid(s, env).foot, 20], drag: (p) => ({ foot: p[0] - 354, down: 0 }) }],
  draw(g, state, env) {
    // the top stone leaves its place only while the timber is there to hold the rest. The push starts once it is home and the weight is on it
    const lift = state.lift * phase(state.timber, 0.55, 0.95), s = { ...state, lift, flow: state.flow * clamp(1 - lift * 5) * clamp(state.load * 6 - 5) };
    const { look, t } = env, { fell, foot } = slid(s, env), held = fell == null ? 1 : Math.max(1 - phase(foot, 14, 40), 1 - phase(env.since.slide, 0, 0.3)), q = ring(fell == null ? s.foot : Math.min(foot, 62), s.tons), see = (...b) => near(env, ...b), key = 70 * lift + s.fan, mid = q.d, sink = q.drop, half = 64 * Math.cbrt(s.tons / 10), hung = (1 - s.load) * (env.tall ? 1080 : 640), rise = (1 - s.land) * (env.tall ? -470 : -260); // off the page, which is taller on a phone
    const side = (n) => (s.timber > 0.01 ? n : 0); // the frame hides the underside of the left stones, and the right stones hide the frame
    // where everything is now: the stones move the way the ring moves, or the way they fell. On a phone the title lifts the upper stones higher
    const stones = LIST.map((c, i) => {
      const from = Math.min(i, 10 - i), k = i > 5 ? 1 : -1, high = env.tall ? 1.8 * s.fan * Math.sin(c.angle) ** 3 : 0; let f;
      if (fell != null) f = placed(i, fell);
      else if (c.key) f = ([x, z]) => [x + mid, z - sink + key + high];
      else { const out = polar(s.fan, c.angle); f = ([x, z]) => { const v = (from < 2 ? q.low : q.up)([x * k, z]); return [v[0] * k + mid + out[0], v[1] + out[1] + high]; }; }
      return { shape: c.shape.map(f), color: from % 2 ? look.slate : look.stone, seed: 3 + i, layer: side(i < 5 ? -1 : 1) };
    });
    const slab = [[-half, KEY], [half, KEY], [half, SLAB], [-half, SLAB]].map(fell != null ? placed(13, fell) : ([x, z]) => [x + mid, z - sink + hung]), feet = [-1, 1].map((k) => (k > 0 ? foot : 0));
    if (s.fan > 1) backdrop(g, look, stones.map((c) => c.shape), clamp(s.fan / 60));
    if (s.land > 0) g.with({ at: [0, -rise] }, () => {
      lawn(g, look, [...stones.map((c) => c.shape), ...(s.load > 0.05 ? [slab] : []), ...feet.map((x, i) => box(256 * (i ? 1 : -1) + x, 70, GROUND, 0))]);
      earth(g, look, [[-3000, 40], [3000, 40]], env.tall ? 900 : 260); if (foot > 0.5) track(g, look, foot, s.mark * (fell == null ? 1 : 0));
    });
    if (see(s.walk - 60, -140, s.walk + 60, 40) && s.land > 0.9) person(g, look, [s.walk, 40], { step: (((s.walk + 6) / 108) % 1 + 1) % 1, face: s.walk > 424 || env.pos > 6 ? -1 : 1 });
    const w = yard(g);
    // each foot stands in a notch, so the stone cannot slide off it
    if (s.land > 0.02) for (const k of [-1, 1]) { const x = feet[k > 0 ? 1 : 0], o = { color: look.slate, layer: side(k) }; block(w, look, { at: [k * 256 + x, -4, GROUND + rise], size: [140, 108, 40], seed: 11 + k, ...o }); block(w, look, { at: [k * 305 + x, -4, rise], size: [42, 108, 16], seed: 11 + k, plain: true, ...o }); }
    if (s.timber > 0.01) centering(w, look, phase(s.timber, 0, 0.5) * 0.5 + clamp(s.timber * 2) * 0.5);
    for (const c of stones) stone(w, look, c);
    // the slab that takes the weight
    if (s.load > 0) stone(w, look, { shape: slab, y: [-10, 114], seed: 6, layer: side(1) });
    w.done(); light(g, look, stones.map((c) => c.shape)); if (foot > 0.5) heap(g, look, foot);
    if (s.load > 0) {
      const o = fell != null ? placed(14, fell)([0, SLAB]) : [mid, SLAB - sink + hung], v = fell != null ? fallen(14, fell).turn : 0;
      g.with({ at: [o[0], -o[1]], rot: -v }, () => { const y = yard(g); const k = weightSize(s.tons) / 2; weight(y, look, { at: [-0.21 * k, k, 0], tons: s.tons, mark: String(Math.round(s.tons)) }); y.done(); });
      if (s.load < 1) rope(g, look, [mid, -o[1] - 158]);
    }
    if (lift > 0.01) lewis(g, look, [12, -KEY - key - 6], clamp(lift * 5));
    // the push. While the foot slides it holds on until the ring has nothing left to lean on
    if (s.flow > 0 && held > 0) for (const k of [-1, 1]) {
      const X = ([x, z]) => [mid + k * x, -z], n = q.line[0], start = [(s.tons * F) / 4 + 0.1, fell == null ? SLAB - sink : placed(14, fell)([0, SLAB])[1]];
      const lead = cubic(start, [start[0], SLAB - 60 - sink], add(n, unit([q.H, -n[2]]), -40), n, 18), path = [...lead, ...q.line.slice(1)], tons = path.map((p, i) => Math.hypot(i < 19 ? q.H * (i / 18) ** 2 : q.H, i < 19 ? lerp(s.tons / 2, n[2], i / 18) : p[2]));
      g.with({ alpha: held }, () => rays(g, look, X, q, phase(s.flow, 0.88, 1)));
      g.with({ clip: [[-900, -900], [900, -900], [900, -GROUND], [-900, -GROUND]] }, () => force(g, look, path.map(X), { tons, to: s.flow, t, alpha: held }));
      if (s.out > 0) shove(g, look, [mid + k * (336 + q.d), -(GROUND + 22)], [k, 0], q.H * s.out, { k: 11 });
    }
    if (s.rope > 0) grip(g, look, [326 + foot, 22], s.rope);
    if (s.size > 0) {
      const z = KEY + key, o = { size: 17, alpha: s.size, stroke: look.edge, color: look.ink }, wide = KEY * Math.tan(HALF), slim = r * Math.sin(HALF);
      g.line([-1, 1].map((k) => [[k * wide, -z + 2], [k * wide, -polar(R, TOPS - 0.02)[1]]]), { stroke: look.edge, width: 1.2, dash: [2, 5], alpha: s.size }).dim([-wide, -z + 14], [wide, -z + 14], "110 cm", o).dim([-slim, -r + 4], [slim, -r + 4], "72 cm", o);
    }
  },
  notes: {
    answer: "Each stone is a wedge, wider on the outside of the curve than on the inside, so it can fall only by pushing its neighbors apart. They lean on the next stones, and the push travels around the ring to the feet. If the feet cannot slide outward, and the stones are thick enough to keep the push inside them, the arch stands.",
    meet: [
      ["Segovia, Spain", "The Roman aqueduct crosses the city on granite arches with no mortar between the blocks. It has stood for about 1,900 years."],
      ["Your foot", "The bones in the middle of your foot form an arch. A tough band under the sole ties its two ends together, so they cannot slide apart."],
      ["Old brick windows", "The bricks above a window are often set on end in a slight fan. That is a flat arch, and it pushes on the wall at both sides."],
      ["Bridges over a gorge", "Many arch bridges spring straight from the rock on both sides of a valley. Solid rock hardly moves when the arch leans on it."],
    ],
    number: ["64 cm", "About how far one foot of this arch can be pulled out, by calculation, before the ring falls. Until then its joints open and it goes on standing."],
    wrong: ["The top stone holds the arch up.", "All the stones do. Take out any one and the ring falls. The top one is only the last to go in, which is when the ring closes and starts to push back."],
    about: { name: "Arch", wiki: "https://en.wikipedia.org/wiki/Arch" }, see: ["architecture/catenary", "architecture/flying-buttress", "mechanics/wedge"],
  },
};
/** How far the right foot is out, and how long the fall has lasted (null when the ring still stands). Building it again runs the fall backward. */
function slid(s, env) { const go = env.since.slide, back = env.since.again < Infinity ? Math.sqrt(s.down) * LASTS : 0; if (back > 0.02) return { fell: back, foot: fallen(STONES + 1, back).move[0] }; if (!(go < Infinity)) return { fell: null, foot: s.foot }; const fell = Math.min(LASTS, go + timeAt(s.foot)); return { fell, foot: fallen(STONES + 1, fell).move[0] }; }
/** What the grip has done, for somebody who can't see the drawing. */
function told(s, env) { const { fell, foot } = slid(s, { since: env?.since ?? {} }), out = `The right foot is ${Math.round(foot)} cm out`; return fell != null ? `${out}, and the arch ${fell > LASTS - 0.4 ? "has fallen. Four stones stay up" : "is coming down"}` : foot < 1 ? "The right foot is in its place, and the joints are closed" : `${out}. The top stone has sunk ${Math.round(ring(foot, s.tons).drop)} cm, and the arch still stands`; }
const placed = (i, t) => { const { c, move, turn: a } = fallen(i, t), C = Math.cos(a), S = Math.sin(a); return ([x, z]) => [c[0] + move[0] + (x - c[0]) * C - (z - c[1]) * S, c[1] + move[1] + (x - c[0]) * S + (z - c[1]) * C]; };
const box = (x, half, z0, z1) => [[x - half, z0], [x + half, z0], [x + half, z1], [x - half, z1]];

/** The loose stones hang in front of a wall and throw a soft shadow on it. */
function backdrop(g, look, shapes, a) { const cast = shapes.map((s) => hull([...s, ...s.map(([x, z]) => [x + 24, z + 14])])); for (const k of range(30, (i) => 23 + i * 0.78)) g.poly(cast.map((s) => s.map(([x, z]) => [x + k, k * 1.05 - z])), { fill: alpha(look.shadow, 0.0074 * a) }); }
/** Below the foot the push spreads out in the earth, in equal shares: nine of them, or five on a phone. Together they are as wide as the band, and they fade as the earth takes them up. */
function rays(g, look, X, q, to) {
  if (to <= 0) return; const aim = Math.atan2(q.H, q.V), all = Math.hypot(q.H, q.V), wide = (all * F) / Math.cos(aim), go = (a) => [Math.sin(a), -Math.cos(a)], n = g.env.tall ? 5 : 9, thick = Math.max((all * F) / n, 1.4 * g.px);
  const fade = (c, a) => g.linear([0, 130], [0, 440], [[0, alpha(c, a)], [1, alpha(c, 0)]]), paths = range(n, (i) => { const v = (i - (n - 1) / 2) / (n / 2), a = aim * 0.85 + v * 0.62, p = [q.sole + v * wide * 0.5, GROUND + 6], bend = add(p, go(aim), 34); return upto([...cubic(p, add(p, go(aim), 24), add(bend, go(a), 20), add(bend, go(a), 80), 9), add(bend, go(a), 620)].map(X), to); });
  g.with({ clip: [[-3000, 40], [3000, 40], [3000, 3000], [-3000, 3000]] }, () => g.line(paths, { stroke: fade(look.linen, 0.85), thick: thick + 3 * g.px, cap: "butt" }).line(paths, { stroke: fade(look.load, 1), thick, cap: "butt" }));
}
/** The ground behind the cut edge, and the shadows on it. The sun stands high on the left: a point one unit up throws its shadow this far right and away. */
const SUN = [0.72, 0.36];
function lawn(g, look, shapes) {
  const [x0, , x1] = g.env.view, y0 = 40, y1 = 40 + DEPTH[1] * 340, cast = ([x, z], y) => { const h = Math.max(0, z - GROUND); return page([x + SUN[0] * h, y + SUN[1] * h, GROUND]); }, c = shade(look.earth, 0.1);
  g.rect(x0 - 9, y1, x1 - x0 + 18, y0 - y1, { fill: g.linear([0, y0], [0, y1], [[0, alpha(c, 0.62)], [0.35, alpha(c, 0.36)], [1, alpha(c, 0)]]) });
  g.with({ clip: [[x0 - 9, y1], [x1 + 9, y1], [x1 + 9, y0], [x0 - 9, y0]] }, () => g.poly(shapes.map((s) => hull([...s.map((p) => cast(p, 0)), ...s.map((p) => cast(p, 100))])), { fill: g.linear([0, y0], [0, y1], [[0, alpha(look.shadow, 0.44)], [0.6, alpha(look.shadow, 0.3)], [1, alpha(look.shadow, 0)]]) }));
}
const hull = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); }; return [...half(p), ...half(p.reverse())]; };
/** Light on the cut faces: brighter toward the sun, and a worn edge around every stone. */
function light(g, look, shapes) {
  const faces = shapes.map((s) => s.map(([x, z]) => [x, -z])), sun = [-0.62, -0.78], lit = [], dim = [];
  g.poly(faces, { fill: g.linear([-300, -330], [330, 40], [[0, alpha(look.linen, 0.34)], [0.45, alpha(look.linen, 0)], [0.55, alpha(look.shadow, 0)], [1, alpha(look.shadow, 0.2)]]) });
  for (const f of faces) { let area = 0; f.forEach((a, i) => { const b = f[(i + 1) % f.length]; area += a[0] * b[1] - b[0] * a[1]; }); const s = Math.sign(area) || 1; f.forEach((a, i) => { const b = f[(i + 1) % f.length], u = unit(sub(b, a)), n = [u[1] * s, -u[0] * s], k = n[0] * sun[0] + n[1] * sun[1], e = [a, b].map((p) => add(p, n, -1.7 * g.px)); if (k > 0.3) lit.push(e); else if (k < -0.3) dim.push(e); }); }
  g.line(lit, { stroke: look.linen, width: 1.7, alpha: 0.85 }).line(dim, { stroke: look.shadow, width: 1.7, alpha: 0.3 });
}
/** What the sliding foot leaves behind: the outline of where it stood and the scrape. In front of it the earth is pushed up in a heap. */
function track(g, look, foot, mark) {
  const c = look.earth;
  g.line([[186, 38], [186, 0], [186 + Math.min(foot, 70), 0]], { stroke: look.edge, width: 1.2, dash: [4, 4], alpha: 0.75 });
  g.line(range(9, (i) => { const a = 186 + ((i * 37) % 60), y = 41.5 + ((i * 5) % 9); return [[a, y], [a + foot * (0.5 + 0.06 * i), y]]; }), { stroke: shade(c, -0.5), width: 0.9, alpha: 0.7 });
  if (mark > 0 && foot > 4) g.dim([186, -12], [186 + foot, -12], "", { stroke: look.edge, alpha: mark }).label(Math.round(foot) + " cm", [186 - 9 * g.px, -12], { size: 15, anchor: "end", color: look.ink, alpha: mark });
}
function heap(g, look, foot) {
  const h = Math.min(24, 4 + foot * 0.26), x = 326 + foot, c = look.earth, top = [[x, 40 - h * 0.55], [x + 7, 40 - h * 0.86], [x + 17, 40 - h], [x + 30, 40 - h * 0.74], [x + 41, 40 - h * 0.44], [x + 56, 40]];
  g.poly([[x, 40], ...top], { fill: g.linear([0, 40 - h], [0, 40], [[0, shade(c, 0.2)], [1, shade(c, -0.08)]]) }).line([[x, 40], ...top], { stroke: look.edge, width: 1.1 });
  for (const [a, b, q] of [[11, 0.5, 3.4], [25, 0.36, 2.6], [36, 0.18, 3]]) g.ellipse([x + a, 40 - h * b], q, q * 0.7, { fill: shade(c, 0.3), stroke: look.edge, width: 0.8 });
}
const rope = (g, look, [x, y]) => g.cord([[x, y - 900], [x, y]], 7, look.linen, { twist: 7 });
/** The iron set into the top stone, and the rope it hangs from. */
function lewis(g, look, [x, y], a) {
  g.with({ alpha: a }, () => { rope(g, look, [x, y - 30]); g.circle([x, y - 16], 13, { stroke: look.edge, thick: 5 + 2 * g.px }).circle([x, y - 16], 13, { stroke: look.iron, thick: 5 }).rect(x - 9, y - 7, 18, 9, { fill: look.iron, stroke: look.edge, width: 1.1, r: 1.5 }); });
}
/** An iron ring on the foot, to pull it by. */
function grip(g, look, [x, y], a) { g.with({ alpha: a }, () => { g.rect(x, y - 11, 9, 22, { fill: look.iron, stroke: look.edge, width: 1.1, r: 2 }).circle([x + 28, y - 2], 19, { stroke: look.edge, thick: 6 + 2 * g.px }).circle([x + 28, y - 2], 19, { stroke: look.iron, thick: 6 }).arc([x + 28, y - 2], 20, 3.4, 5.2, { stroke: shade(look.iron, 0.6), thick: 1.4 }); }); }
/** The timber frame the stones are laid on, put together from the ground up: a from 0 to 1. */
function centering(w, look, a) {
  const o = { y: [10, 88] }, c = (i) => rad(90 + (i - 4) * 19.7), grow = (p, q, from, to, more) => { const u = phase(a, from, to); if (u > 0.02) bar(w, look, { a: p, b: [lerp(p[0], q[0], u), lerp(p[1], q[1], u)], ...o, ...more }); };
  for (const x of [-150, 150, -50, 50]) grow([x, GROUND], [x, -4], 0, 0.24, { thick: 18, seed: Math.abs(x) });
  const tie = phase(a, 0.18, 0.42) * 186; if (tie > 8) bar(w, look, { a: [-tie, 6], b: [tie, 6], thick: 20, ...o });
  grow([0, 16], [0, 178], 0.36, 0.62, { thick: 18 }); for (const k of [-1, 1]) { grow([k * 96, 16], [k * 96, 98], 0.42, 0.62, { thick: 13, seed: 4 }); grow([k * 10, 22], [k * 122, 126], 0.5, 0.74, { thick: 16, seed: 2 }); }
  range(9, (i) => { const n = Math.min(i, 8 - i), u = phase(a, 0.58 + n * 0.075, 0.7 + n * 0.075); if (u < 0.05) return; const k = i < 5 ? 1 : -1, foot = c(i) - k * rad(9.85), tip = foot + k * rad(19.7) * u, [a0, a1] = [Math.min(foot, tip), Math.max(foot, tip)]; stone(w, look, { shape: [...range(6, (j) => polar(176, lerp(a1, a0, j / 5))), ...range(6, (j) => polar(199, lerp(a0, a1, j / 5)))], y: o.y, color: look.timber, plain: true, seed: i }); });
}
