import { space } from "../../engine/solid.mjs";
import { add, clamp, lerp, part, range, smooth, wobble } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { SHEET, SLAB, SLABS, cord, onMap, printed, surface, up } from "./parts.mjs";
import { BASE, cast, climb, fall, foot, ground, numbers, open, rings, seen, tint } from "./_hill.mjs";

// The hill is cut along a straight walk, and the cut edge is its profile. The map can draw the same edge on its own: wherever the walk
// crosses a contour the height is known, so a pin of that height goes there. Joined at their heads, the pins give the edge back.
const CARD = { x0: -482, x1: 428, top: 262 }, THICK = 14, ENDS = [-442, 446];
/** A phone looks from higher up and further around, so that the map fills the screen. */
const cam = (s, env) => (env.tall ? { yaw: s.yaw * 1.7, pitch: 90 - (90 - s.pitch) * 0.7 } : { yaw: s.yaw, pitch: s.pitch });
const place = (g, s, env, at) => space(g ?? { look: env.look, px: env.px }, { ...cam(s, env), at });
/** Height of the ground along the walk, easing down to the flat land where the model of the hill ends. */
const height = (x, cut) => { const h = surface([x, cut]); if (h >= 13) return h; for (let d = 4; d <= 40; d += 4) { const b = surface([x - Math.sign(x) * d, cut]); if (b >= 13) return Math.max(h, 13 * (1 - d / 44)); } return Math.max(0, h); };
let last = {};
/** The walk at this line: edge [x, height] from west to east, and every place where it crosses a contour, [x, contour number]. */
const along = (cut) => {
  if (last.cut === cut) return last; const edge = range(209, (i) => { const x = -426 + i * 4; return [x, height(x, cut)]; }), hits = [];
  for (let i = 1; i < edge.length; i++) for (let k = 1; k <= SLABS; k++) { const a = edge[i - 1][1] - k * SLAB, b = edge[i][1] - k * SLAB; if (a < 0 !== b < 0) hits.push([lerp(edge[i - 1][0], edge[i][0], a / (a - b)), k]); }
  return (last = { cut, edge, hits });
};
const meters = (h) => Math.round((h * 2.5) / 10) * 10;
/** How solid a half of the hill is while it is almost flat. It takes over from the map under it without a seam. */
const settled = (r) => part(r, 0.005, 0.07);
const DRAWN = { front: 1, apart: 1, paper: 1, pins: 2, curve: 1 };

export default {
  ask: "How can a flat map show you the climb ahead?",
  opening: { yaw: 0, pitch: 90, cut: -26, back: 0, front: 0, apart: 0, pins: 0, paper: 0, curve: 0, stretch: 1, spot: -120, walker: 0 },
  frame: [-470, -366, 900, 750], tall: [-291, -380, 583, 962],
  title: { set: { yaw: 22, pitch: 25, back: 1, front: 1, apart: 0.522 }, frame: [-400, -245, 930, 500], tall: [-291, -340, 565, 760] },
  beats: [
    { say: "A walk goes straight over this hill. On the map it is only a red line, and it looks as flat as the paper.", at: "l", set: {} },
    { say: "Cut the hill along that line and take the front half away. The cut edge shows every climb and every drop.", at: "bl", set: { yaw: 12, pitch: 15, back: 1, front: 1, apart: 1 }, frame: [-440, -248, 880, 378], tall: [-255, -308, 486, 801] },
    { say: "The map can draw that edge without a knife. Each brown line is a contour and marks one height, so every crossing tells you how high the ground is.", at: "bl", set: { yaw: 20, pitch: 50, front: 1, apart: 1, pins: 1 }, frame: [-397, -71, 353, 180], tall: [-263, -86, 167, 275] },
    { say: "Stand lined paper on the walk, with one line for every 50 meters of height. From each crossing, a pin rises to the line for its own height.", at: "bl", set: { ...DRAWN, yaw: 14, pitch: 22, curve: 0 }, frame: [-500, -305, 1000, 500], tall: [-311, -412, 583, 962] },
    { say: "Join the pins in a smooth curve, and you come very close to the edge of the hill.", size: "l", at: "bl", set: { ...DRAWN, yaw: 4, pitch: 14 }, frame: [-480, -285, 935, 420], tall: [-375, -297, 389, 668] },
    { say: "This side view is called a profile. Many of them stretch the height to make small climbs easy to see. Stretched three times, a steady hill turns into a wall.", at: "r", set: { ...DRAWN, yaw: 14, pitch: 12, stretch: 3 }, frame: [-530, -800, 1000, 905], tall: [-338, -685, 636, 1049] },
    { say: "At its true height, the drawing fits the cut. Your line on the map says how far across you go, and each contour it crosses says how high you are. Together they give you nearly every climb and drop.", at: "bl", set: { ...DRAWN, yaw: 20, pitch: 20, apart: 0.368 }, frame: [-480, -315, 960, 485], tall: [-290, -437, 565, 931] },
  ],
  play: { say: "Drag the red line toward the river until a gully opens in the profile. Slide the pin along the edge to read any height.", at: "l", set: { yaw: 16, pitch: 34, apart: 1, walker: 1 }, room: [0.385, 0.04, 1.07, 1], frame: [-505, -372, 940, 640], tall: [-316, -478, 603, 995] },
  handles: [
    { key: "cut", min: -190, max: 110, label: "Where the line crosses the hill, from north to south", from: 8, value: (s) => `The highest ground on this line is ${meters(Math.max(...along(s.cut).edge.map(([, h]) => h)))} meters`, at: (s, env) => place(null, s, env).p(up([env.tall ? 250 : ENDS[0], s.cut])) },
    { key: "spot", min: -290, max: 280, label: "Where the pin stands along the line, from west to east", from: 8, value: (s) => `The ground here is ${meters(height(s.spot, s.cut))} meters high`, at: (s, env) => place(null, s, env).p(up([s.spot, s.cut], height(s.spot, s.cut) * s.stretch)) },
  ],
  draw(g, s, env) {
    const { look } = env, w = place(g, s, env), { cut, stretch: k } = s, { edge, hits } = along(cut), back = smooth(part(s.back, 0, 0.5)), front = smooth(part(s.front, 0, 0.5)), here = (x, z) => w.p(up([x, cut], z));
    map(g, w, look, env.tall ? 700 : 372);
    if (back > 0.005) g.with({ alpha: settled(back) }, () => half(w, look, cut, back, true));
    const pins = hits.map(([x, n], i) => { const q = i / hits.length, off = 420 * (1 - smooth(part(s.pins, 0.5 * q, 0.5 * q + 0.5))), go = smooth(part(s.pins - 1, 0.3 + 0.42 * q, 0.58 + 0.42 * q)); return { x, n, i, a: off, b: off + lerp(13, n * SLAB * k, go) }; }).reverse(), stood = clamp(s.paper * 4 - 3);
    if (s.paper > 0.003) card(g, w, look, s, edge);
    if (s.pins > 0.003 && s.curve < 0.995) for (const p of pins) rod(g, w, look, cut, p, stood);
    const reach = lerp(-424, 407, s.curve), pts = edge.filter(([x]) => x < reach); if (reach < 406) pts.push([reach, height(reach, cut)]);
    if (s.curve > 0.003) slice(g, w, look, pts, cut, k);
    cord(g, look, range(223, (i) => { const x = lerp(...ENDS, i / 222); return here(x, height(x, cut) * back + settled(back)); }), { thick: 5 });
    if (s.curve > 0.003) cord(g, look, pts.filter(([, h]) => h > 0).map(([x, h]) => here(x, h * k)), { thick: 5 });
    if (s.pins > 0.003) for (const p of pins) head(g, look, here(p.x, p.b), look.brass, Math.max(4.4, 3.2 * g.px));
    const named = clamp((s.pins - 0.75) * 4) * clamp(1 - (s.pins - 1) * 5), [vx0, , vx1] = g.env.view; let free = Infinity; if (named > 0.01) for (const p of pins) { const [x, y] = here(p.x, p.b), side = env.tall && p.i % 2 ? 1 : -1; if (free - x < (env.tall ? 14 : 30) * g.px) continue; free = x; if (x > vx0 + 24 * g.px && x < vx1 - 24 * g.px) g.label(`${p.n * 50}`, [x, y + side * (4.4 + 14 * g.px)], { size: 16, bold: true, alpha: named, halo: tint(look, p.n * SLAB) }); }
    if (front > 0.005 && s.apart < 0.995) g.with({ alpha: settled(front) }, () => { const o = w.p([0, 0, 0]), a = (cam(s, env).yaw * Math.PI) / 180, side = env.tall ? 1 : 1 - back, far = 2600 * s.apart ** 3, d = w.p(up([-Math.sin(a) * far * side, lerp(1, Math.cos(a), side) * far])); half(place(g, s, env, [d[0] - o[0], d[1] - o[1]]), look, cut, front, false); });
    if (s.walker > 0.003) { const h = height(s.spot, cut), p = here(s.spot, h * k + 600 * (1 - smooth(s.walker))), q = add(p, [0, -46]); g.line([p, q], { stroke: look.edge, thick: 2.6 + 2 * g.px }).line([p, q], { stroke: shade(look.slate, 0.5), thick: 2.6 }); head(g, look, q, look.route, 10); g.label(`${meters(h)} m`, add(q, [0, -10 - 15 * g.px]), { size: 17, bold: true, alpha: s.walker, halo: shade(look.paper, 0.25) }); }
  },
  strip: [2, 4, 6, 7],
  notes: {
    answer: "Draw a line across the map. Wherever it crosses a contour you know the height, so mark that height on lined paper, straight above the crossing, and join the marks. The curve is close to the edge you would see if the hill were cut along your line, with the climbs and drops in order.",
    meet: [
      ["Bicycle races", "The jagged picture shown before each mountain stage is a profile of the road, with its height stretched so that every climb stands out."],
      ["Roads and pipes", "Engineers draw a profile along the whole route first, to find where the ground must be dug away and where it must be built up."],
      ["Geological maps", "Many carry a profile along one edge that continues below the ground, to show how the layers of rock lie under the hills."],
      ["Walking apps", "The app looks up the height of the ground all along your route and draws the profile, so you can see the worst climb before breakfast."],
    ],
    number: ["10\u00d7", "How much highway plans often stretch height compared with distance. A road that climbs 5 meters in every 100 would otherwise look almost level on paper."],
    wrong: ["A steep profile means a steep climb.", "Look at the two scales first. When the height is stretched, a path you could stroll up looks like a cliff. Two profiles can be compared by eye only if they are stretched by the same amount."],
    about: { name: "Topographic profile", wiki: "https://en.wikipedia.org/wiki/Topographic_profile" }, see: ["cartography/contours", "cartography/map-scale"],
  },
};

/** The printed map on the table, cut off at the line y1. */
function map(g, w, look, y1) {
  const { x0, x1, y0 } = SHEET, box = (d) => [[x0, y0], [x1, y0], [x1, y1 - d], [x0, y1 - d]], pen = { stroke: look.edge, thick: 1 };
  onMap(w, () => {
    for (const [d, a] of [[16, 0.07], [10, 0.09], [5, 0.12]]) g.poly(box(0).map(([x, y]) => [x + d, y + d * 0.8]), { fill: look.shadow, alpha: a });
    g.poly(box(0), { fill: look.paper }).with({ clip: box(10) }, () => printed(g, look, { grid: 0.7 })).line([[x0 + 10, y1 - 10], [x1 - 10, y1 - 10]], pen).line([[x0 + 16, y1 - 16], [x1 - 16, y1 - 16]], pen);
    for (let i = 0; i < 38; i += 2) g.rect(x0 + 16 + i * 24.42, y1 - 16, 24.42, 6, { fill: look.edge }); g.poly(box(0), { stroke: look.edge, width: 1.1 });
  }).done();
  ground(w, look, { lo: SLAB, rise: 0, light: 0, edge: 0 }); climb(w, look, 0);
  for (let k = 1; k <= SLABS; k++) g.line(rings(k).map((r) => [...r, r[0]].map((q) => w.p(up(q)))), { stroke: look.wood, thick: k % 5 ? 1.7 : 3 }); numbers(w, look, 1, 0);
}
/** One half of the hill at rise r: the ground north of the cut with the fresh cut face, or the ground south of it. */
function half(w, look, cut, r, north) {
  const { g } = w, lim = north ? { north: cut } : { south: cut }, rim = along(cut).edge.filter(([, h]) => h >= BASE), side = ([, y]) => (north ? y <= cut : y >= cut), runs = [];
  if (Math.min(...rim.map(([x, h]) => w.p(up([x, cut], h * r))[1])) > g.env.view[3] + 20 * g.px) return;
  cast(w, look, { from: BASE, clear: BASE, rise: r, strength: 0.3, ...lim }); foot(w, look, { rise: r, ...lim }); ground(w, look, { lo: BASE, rise: r, light: clamp(r * 1.5), edge: 1.5 * clamp(r * 4), ...lim });
  for (let k = 1; k <= SLABS; k++) for (const q of rings(k)) { let run = null; for (const p of [...q, q[0]]) if (side(p)) { if (!run) runs.push([k, (run = [])]); run.push(p); } else run = null; }
  for (const bold of [false, true]) g.line(runs.filter(([k]) => (k % 5 === 0) === bold).flatMap(([k, q]) => seen(w, q, k * SLAB + 0.4, false, north ? cut : 1e9, r)), { stroke: shade(look.wood, -0.15), thick: bold ? 2.8 : 1.6 });
  if (north) return void w.decal(up([0, cut]), [1, 0, 0], [0, 0, -1], () => face(g, look, rim, r)).done();
  let run = null; const lines = []; for (const [x, h] of rim) if (open(w, [x, cut], h + 1, 1e9, r)) { if (!run) lines.push((run = [])); run.push(w.p(up([x, cut], h * r))); } else run = null; if (lines.length) g.line(lines.filter((l) => l.length > 1), { stroke: look.edge, width: 1.6 });
}
/** A cut face with a band for every 50 meters, in the colors of the map. pts: [x, height] from west to east, k: how far the height is stretched. */
function face(g, look, pts, k) {
  const a = pts[0][0], b = pts.at(-1)[0], H = SLAB * k, shape = [[a, 0], ...pts.map(([x, h]) => [x, -h * k]), [b, 0]];
  g.with({ clip: shape }, () => {
    range(SLABS + 1, (i) => g.rect(a, -(i + 1) * H, b - a, H + 0.5, { fill: tint(look, (i + 0.5) * SLAB) }));
    g.line(range((SLABS + 1) * 3, (i) => range(29, (n) => [lerp(-430, 410, n / 28), -(i + 0.5) * (H / 3) + H * 0.09 * wobble(n * 0.4 + i, i + 5)])), { stroke: look.wood, width: 0.9, alpha: 0.2 }).line(range(SLABS, (i) => [[a, -(i + 1) * H], [b, -(i + 1) * H]]), { stroke: look.wood, thick: 1.5, alpha: 0.85 });
    g.poly(shape, { fill: g.linear([-300, -11 * H], [260, 0], [[0, alpha(shade(look.paper, 0.9), 0.34)], [0.5, alpha(look.paper, 0)], [1, alpha(look.shadow, 0.3)]]) });
  });
  g.poly(shape, { stroke: look.edge, width: 1.3 });
}
/** The slice of the hill that the pins give back: its face toward us and the ground along its top. When it is stretched, the true height stands in front. */
function slice(g, w, look, pts, cut, k) {
  const at = (x, y, h) => w.p(up([x, y], h * k)), list = pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1); if (list.length < 2) return;
  for (let i = 1; i < list.length; i++) { const [a, h] = list[i - 1], [b, q] = list[i], rise = (q - h) * k, light = (0.72 * rise + 0.65 * (b - a)) / Math.hypot(rise, b - a), c = shade(tint(look, (h + q) / 2), light > 0.65 ? (light - 0.65) * 0.9 : (light - 0.65) * 0.62); g.poly([at(a, cut, h), at(b, cut, q), at(b, cut - THICK, q), at(a, cut - THICK, h)], { fill: c, stroke: c, width: 0.7 }); }
  g.line(pts.map(([x, h]) => at(x, cut - THICK, h)), { stroke: look.edge, width: 1.2 });
  w.decal(up([0, cut]), [1, 0, 0], [0, 0, -1], () => {
    face(g, look, pts, k); if (k < 1.002) return; const q = part(k, 2.2, 3), lift = clamp(k - 1);
    g.poly([[pts[0][0], 0], ...pts.map(([x, h]) => [x, -h * k]), [pts.at(-1)[0], 0]], { fill: look.paper, alpha: 0.42 * lift }); for (const d of [4, 8, 12]) g.with({ at: [d * lift, -d * 0.4 * lift] }, () => g.poly([[pts[0][0], 0], ...pts.map(([x, h]) => [x, -h]), [pts.at(-1)[0], 0]], { fill: look.shadow, alpha: 0.16 * lift }));
    face(g, look, pts, 1); g.label("true height", [-20, -100], { size: 17, bold: true, alpha: q, halo: tint(look, 110) }); g.label("stretched", [-20, -430], { size: 17, bold: true, alpha: q, halo: tint(look, 130) });
  }).done();
}
/** Lined paper standing just behind the walk. It comes down from above the page. */
function card(g, w, look, s, edge) {
  const { x0, x1, top } = CARD, k = s.stretch, H = top * k, y = s.cut - THICK, drop = 800 * (1 - smooth(s.paper)), [dx, dy] = fall(w), o = w.p(up([0, y]))[0], L = Math.min(H, 64), near = (g.env.view[0] + 44 * g.px - o) / (w.p(up([1, y]))[0] - o), at = Math.max(x0 + 40, near);
  if (drop < 160) for (const q of [0.5, 0.8, 1.1]) g.poly([[x0, y], [x1, y], [x1 + dx * L * q, y + dy * L * q], [x0 + dx * L * q, y + dy * L * q]].map((p) => w.p(up(p))), { fill: look.shadow, alpha: 0.11 * (1 - drop / 160) });
  w.decal(up([0, y], drop), [1, 0, 0], [0, 0, -1], () => {
    g.rect(x0, -H, x1 - x0, H, { fill: g.linear([x0, -H], [x1, 0], [[0, shade(look.paper, 0.5)], [1, shade(look.paper, -0.05)]]), stroke: look.edge, width: 1.3 });
    for (let i = 0; i * SLAB < top; i++) {
      const z = i * SLAB * k, named = i % 2 === 0 && z - 12 * g.px > height(at, s.cut) * k * clamp(s.curve * 9); g.line([[named || at === x0 + 40 ? at + 5 : x0 + 8, -z], [x1 - 10, -z]], { stroke: look.sea, width: i % 2 ? 1 : 1.5, alpha: i % 2 ? 0.5 : 0.85 });
      if (named || (i % 2 === 0 && at === x0 + 40)) g.type(`${i * 50}`, [at, -z + (i ? 0.5 : -7)], Math.max(13, 13 * g.px), { fill: look.ink, anchor: "end", weight: 600 });
    }
  }).done();
}
/** The stem of a brass pin from height p.a to height p.b, with its shadow on the map, or on the paper behind it. */
function rod(g, w, look, cut, { x, a, b }, stood) {
  const [dx, dy] = fall(w), p = w.p(up([x, cut], a)), q = w.p(up([x, cut], b)), t = w.p(up([x + dx * b, cut + dy * b])), low = clamp(1 - a / 120) * 0.26;
  if (stood < 1) g.line([w.p(up([x + dx * a, cut + dy * a])), t], { stroke: look.shadow, thick: 2.6, alpha: low * (1 - stood) }).circle(t, 4.6, { fill: look.shadow, alpha: low * (1 - stood) }); if (stood > 0) g.line([add(p, [5, 0]), add(q, [5, 2])], { stroke: look.shadow, thick: 2.6, alpha: 0.2 * stood });
  g.line([p, q], { stroke: look.edge, thick: 2 + 1.8 * g.px, cap: "butt" }).line([p, q], { stroke: look.brass, thick: 2, cap: "butt" }).line([add(p, [-0.5, 0]), add(q, [-0.5, 0])], { stroke: shade(look.brass, 0.6), thick: 0.6, cap: "butt" });
}
const head = (g, look, p, color, r) => g.circle(p, r, { fill: g.radial(p, r, [[0, shade(color, 0.7)], [0.42, color], [1, shade(color, -0.36)]], [p[0] - r * 0.4, p[1] - r * 0.45]), stroke: look.edge, width: 1.2 });
