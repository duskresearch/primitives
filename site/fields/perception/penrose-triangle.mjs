// Three square beams, built for real. Every corner is sound, and the top one is a gap that closes from a single line of sight. Its shadow on the ground gives it away.
import { add, clamp, lerp, phase, range, sub, unit } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { aim, eye, penrose, rolled, turned } from "./parts.mjs";

const U = 70, L = 5 * U, h = U / 2, CY = 143; // CY: the middle of the picture when it looks whole
const along = (t) => [-t * L, -t * L, t * L]; // every point of this line lands on one spot of the page when turn is 0
/** The object kept in the middle of the page however it is turned. */
function pose(g, look, s) {
  const o = { turn: s.turn, draw: false }, q = penrose(g, look, o), xs = [[0, 0, 0], [-L, 0, 0], [-L, -L, 0]].map((v) => q.p(v)[0]);
  return [-(Math.min(...xs) + Math.max(...xs)) / 2, 0];
}
const hull = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const o = []; for (const q of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; }; return [...half(p), ...half([...p].reverse())]; };
/** What the sun from the upper left leaves on the ground: two beams lying down and one post standing. */
function groundShadow(g, look, p, a) {
  const boxes = [[-L - h, h, -h, h, U], [-L - h, -L + h, -L - h, h, U], [-L - h, -L + h, -L - h, -L + h, L + U]];
  for (const k of range(8, (i) => 0.965 + 0.01 * i)) g.poly(boxes.map(([x0, x1, y0, y1, z]) => { const f = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => p([x, y, -h])); return hull([...f, ...f.map((q) => add(q, [0.66, 0.2], z * k))]); }), { fill: look.shadow, alpha: 0.05 * a });
}
/** An arrow painted on a beam: it lies on the face, so it leans with it. */
function painted(g, look, p, from, to, side, k) {
  const d = sub3(to, from), len = Math.hypot(...d), u = d.map((v) => v / len), l = len * k, head = Math.min(44, l), w = head / 44; if (l < 0.6) return;
  const at = (x, y) => p(from.map((v, i) => v + u[i] * x + side[i] * y)), pts = [at(0, 7.5 * w), at(l - head, 7.5 * w), at(l - head, 21 * w), at(l, 0), at(l - head, -21 * w), at(l - head, -7.5 * w), at(0, -7.5 * w)];
  g.poly(pts, { fill: look.enamel, stroke: look.edge, width: 0.9 });
}
const sub3 = (a, b) => a.map((v, i) => v - b[i]);

export default {
  ask: "Every corner of this triangle is sound. So why can nobody build it?",
  opening: { turn: 0, arrows: 0, stand: 0, sight: 0, inside: 0 },
  frame: [-195, -75, 390, 435], tall: [-195, -75, 390, 435],
  title: { set: {}, frame: [-190, -72, 380, 430], tall: [-190, -75, 380, 440], at: "bl", room: [0.4, 0.09, 0.985, 0.985], tallRoom: [0.0513, 0.06, 0.9487, 0.848] },
  beats: [
    { say: "Two square beams meet at a right angle. Nothing is wrong with this corner.", set: {}, frame: [-28, 168, 222, 188], tall: [0, 118, 190, 215], at: "r" },
    { say: "The top corner looks as good. A beam and a post meet, flush and square.", set: {}, frame: [-26, -76, 222, 188], tall: [-4, -80, 196, 215], at: "l" },
    { say: "Now follow the beams. Go left, then toward yourself, then up. No step takes you back, yet you end where you began.", set: { arrows: 1 }, frame: [-195, -75, 390, 435], tall: [-195, -115, 390, 435], at: "r" },
    { say: "Swing it around, and the top corner comes apart.", size: "l", set: { turn: -62 }, frame: [-275, -240, 600, 500], tall: [-250, -300, 500, 540], at: "tr", room: [0, 0.1, 1, 1] },
    { say: "The post stops in midair, and the beam it seemed to meet lies far behind. One spot makes it whole. From this eye, both ends sit on a single line of sight, so they land on the same place in the picture.", set: { turn: -50, stand: 1, sight: 1 }, frame: [-620, -285, 850, 520], tall: [-420, -300, 640, 700], at: "tr", room: null },
    { say: "From there the gap shuts. The picture in an eye is flat, so near and far are lost. Two ends touch, and the brain takes them for one corner, because in the world ends that line up this well nearly always meet.", set: { inside: 1 }, frame: [-230, -150, 460, 586], tall: [-190, -80, 380, 440], at: "l", room: [0.53, 0, 1.09, 1] },
  ],
  play: { say: "Drag the top of the post until the gap closes. Then go past that spot, and find the notch in the post that lets the far beam show through.", set: { turn: -34, inside: 0 }, frame: [-300, -315, 600, 680], tall: [-278, -330, 556, 700], at: "l" },
  handles: [{ key: "turn", min: -80, max: 36, label: "Where you stand, in degrees from the one good spot", value: (s) => { const n = Math.round(Math.abs(s.turn)); return n < 1 ? "On the one good spot, where the gap is shut and the triangle looks whole" : `${n} degree${n > 1 ? "s" : ""} ${s.turn < 0 ? "short of" : "past"} the good spot, and the top corner is open${s.turn > 2 ? ". The notch in the post shows" : ""}`; }, from: 7, at: (s, env) => { const g = env.g ?? NONE; return penrose(g, env.look, { turn: s.turn, at: pose(g, env.look, s), draw: false }).p([-L - h, -L - h, L + h]); } }],
  draw(g, s, env) {
    const { look } = env, k = phase(s.inside, 0.1, 0.9), z = lerp(1, 0.4, k), e = phase(s.inside, 0.25, 1), big = 372;
    // ---- a very large eye rolls in behind, and the triangle ends up as a small flat picture in its pupil
    if (e > 0.001) { const x = (1 - e) * 1500; eye(g, look, [x, CY], big, { pose: rolled(aim(), [-1, 0], -x / big), pupil: 1, shadow: 1 }); }
    g.with({ at: [0, CY * (1 - z)], scale: z }, () => {
      const at = pose(g, look, s), { p } = penrose(g, look, { turn: s.turn, at, draw: false }), open = clamp(Math.abs(s.turn) / 24), sun = open * open * (3 - 2 * open) * (1 - k);
      if (sun > 0.002) groundShadow(g, look, p, sun);
      penrose(g, look, { turn: s.turn, at });
      const a = (i) => phase(s.arrows, 0.28 + 0.24 * i, 0.52 + 0.24 * i);
      // the post stands in front of the two beams lying down, so it hides their arrows as it swings past
      if (s.arrows > 0) { const ends = [-L - h, -L + h], post = hull(ends.flatMap((x) => ends.flatMap((y) => [-h, L + h].map((z) => p([x, y, z]))))); g.with({ clip: [[[-4e3, -4e3], [4e3, -4e3], [4e3, 4e3], [-4e3, 4e3]], post], rule: "evenodd" }, () => { painted(g, look, p, [-84, 0, h], [-L + 46, 0, h], [0, 1, 0], a(0)); painted(g, look, p, [-L, -40, h], [-L, -L + 82, h], [1, 0, 0], a(1)); }); }
      painted(g, look, p, [-L - h, -L, 20], [-L - h, -L, L - 86], [0, 1, 0], a(2));
      if (s.stand > 0.002) {
        // ---- the eye on its pole, and the one line that passes through both ends
        const t = env.tall ? 1.52 : 1.95, away = [-2700 * (1 - phase(s.stand, 0.3, 0.8)), 0], E = add(p(along(t)), away), near = p([-L - h, -L - h, L + h]), out = p([-L + h, -L + h, L - h]), end = p([-h, -h, h]), d = unit(sub(near, E)), foot = add(p([-t * L, -t * L, -h]), away), from = add(E, d, 57);
        g.shadow([foot[0] + 14, foot[1] + 6], 58, 15, 0.8); turned(g, look, [foot[0], foot[1] - 12], [[6, -8], [9, -3], [20, 2], [34, 7], [37, 11], [36, 16]]); g.line([[E[0], E[1] + 70], [foot[0], foot[1] - 14]], { stroke: look.edge, thick: 13 }).line([[E[0], E[1] + 70], [foot[0], foot[1] - 14]], { stroke: look.wood, thick: 10.5 }).line([[E[0] - 2.6, E[1] + 70], [foot[0] - 2.6, foot[1] - 14]], { stroke: shade(look.wood, 0.45), thick: 2.4, alpha: 0.8 });
        const one = phase(s.sight, 0.8, 0.92), two = phase(s.sight, 0.91, 1), ray = (a, b, m) => { if (m > 0.002) { const q = [a, add(a, sub(b, a), m)]; g.line(q, { stroke: shade(look.iris, -0.5), thick: 5 }).line(q, { stroke: look.iris, thick: 3.6 }); } };
        ray(from, near, one); ray(out, end, two);
        for (const [q, m] of [[near, phase(s.sight, 0.9, 0.94)], [end, phase(s.sight, 0.94, 1)]]) if (m > 0) g.circle(q, 9 * m, { fill: look.iris, stroke: look.edge, width: 1.2 });
        eye(g, look, E, 60, { pose: aim(d[0] * 0.66, d[1] * 0.66), pupil: 0.3 });
        turned(g, look, [E[0], E[1] + 46], [[34, 0], [36, 5], [30, 14], [16, 22], [11, 28], [13, 34], [9, 40], [9, 58]]);
      }
    });
  },
  notes: {
    answer: "Because the three corners can't belong to one object. Each turns the path in a new direction, left, then toward you, then up, so its two ends finish far apart. You can build it with that gap. From one line of sight the ends cover each other, and the brain takes them for a corner.",
    meet: [
      ["Perth, Australia", "A metal one stands on a roundabout in East Perth. Drivers see three loose beams, and from two spots it closes into a triangle."],
      ["Escher's Waterfall", "In M. C. Escher's print from 1961, water runs along these beams, always downhill, and ends up two stories above where it started."],
      ["Three inventors", "The Swedish artist Oscar Reutersvärd drew one in 1934. Lionel Penrose and his son Roger found it again and published it in 1958."],
    ],
    number: ["270°", "What three right angles add up to. The corners of a flat triangle always add up to 180 degrees."],
    wrong: ["An impossible triangle can only be drawn.", "You can build an object that looks like one, and photograph it. It has a gap, and the camera stands where the gap can't be seen."],
    about: { name: "Penrose triangle", wiki: "https://en.wikipedia.org/wiki/Penrose_triangle" }, see: ["cinema/forced-perspective", "astronomy/parallax", "design/vanishing-point", "perception/necker-cube"],
  },
};
const NONE = new Proxy({ px: 1 }, { get: (t, k) => (k in t ? t[k] : () => NONE) });
