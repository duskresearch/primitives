import { space } from "../../engine/solid.mjs";
import { P, add, clamp, dist, lerp, part, perp, phase, range, smooth, unit, upto, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SHEET, SLAB, SLABS, TOP, contour, cord, pin, printed, sheet, surface, up } from "./parts.mjs";
import { BASE, cast, climb, drape, fall, foot, ground, numbers, open, rings, rolled, seen, shore, tint } from "./_hill.mjs";

// A model hill in a glass tank. The edge of still water is a line of equal height, so each stop of the water leaves one contour behind.
// The lines go straight up to a sheet of paper, which becomes the map. At the end every line gets its height back, and the map stands up.
const T = { x0: -412, x1: 374, y0: -336, y1: 300, h: 262 }, PAD = 28, DEEP = 34;
/** A phone looks at the tank from higher up, so that it fills the screen, and the sheet hangs higher to stay clear of it. */
const lean = (s, env) => s.pitch + (env.tall ? 12 * s.tank * Math.sin((s.pitch * Math.PI) / 90) : 0), hang = (env) => (env.tall ? 635 : 530);
/** The close-up catches the pencil this far around the first line. */
const HALT = 0.262;
// Two ramps with the same climb of 100 meters, from the 150 to the 250 meter line, where the lines are close and where they are far apart.
const crossing = (k, y) => { let x = -380; while (surface([x, y]) < k * SLAB) x += 0.5; return x; };
const RAMPS = [-88, 20].map((y) => ({ y, a: crossing(3, y), b: crossing(5, y) })), meters = (d) => Math.round(d / 0.4 / 10) * 10;
// The walk: straight up from the edge of the woods to the top.
const START = [TOP[0] - 232, TOP[1] + 276], PATH = range(201, (i) => P(START, TOP, i / 200)), HIGH = surface(TOP);
const STEPS = range(SLABS, (k) => PATH.findIndex((q) => surface(q) >= (k + 1) * SLAB) / 200);
const FLAT = { yaw: 0, pitch: 90, water: 0, rings: 11, pen: 2, red: 0, sheet: 1, open: 700 };

export default {
  ask: "How can flat lines on a map show the shape of a hill?",
  opening: { yaw: -24, pitch: 27, water: 1, rings: 0, pen: 0, hand: 0, red: 1, tank: 1, side: 0, sheet: 0, open: 400, lift: 1, nums: 0, ramps: 0, walk: 0, marks: 0, rise: 0 },
  frame: [-545, -455, 1065, 700], tall: [-235, -588, 486, 801],
  title: { set: { water: 5, rings: 5, pen: 2, pitch: 31 }, frame: [-470, -330, 800, 480], tall: [-235, -517, 486, 636] },
  beats: [
    { say: "A model hill stands in a glass tank with a little water in it. Still water lies level, so its edge touches the hill at one height, all the way around.", at: "l", set: {} },
    { say: "Draw along that edge. On the real hill, every point on this line is 50 meters up.", at: "bl", set: { pen: 1, hand: 1, pitch: 25 }, frame: [-335, -72, 400, 204], tall: [-185, -55, 152, 251] },
    { say: "Raise the water another 50 meters and draw again. Keep going until only the top is left.", at: "r", set: { water: 11, rings: 11, pen: 2 }, frame: [-545, -455, 1065, 700], tall: [-235, -588, 486, 801] },
    { say: "Drain the tank and look from the side. Every line lies level, and from one to the next is always a climb of 50 meters.", at: "bl", set: { yaw: 0, pitch: 0, water: 0, rings: 11, pen: 2, red: 0, side: 1 }, frame: [-340, -270, 640, 325], tall: [-129, -373, 219, 361] },
    { say: "Carry each line straight up to a flat sheet of paper. The height is gone, but every line keeps its shape.", at: "l", set: { water: 0, rings: 11, pen: 2, red: 0, sheet: 1 }, frame: [-605, -735, 1140, 985], tall: [-330, -828, 608, 1002] },
    { say: "Seen from above, that sheet is a map. A small number on a line gives its height back.", at: "r", set: { ...FLAT, open: 698, nums: 1 }, frame: [-400, -385, 900, 811], tall: [-291, -380, 583, 962] },
    { say: "Where the lines\ncrowd together,\nthe ground is steep.", size: "l", at: "l", on: "paper", set: { ...FLAT, yaw: -24, pitch: 40, tank: 0, lift: 0, ramps: 1 }, room: [0, 0, 1, 1], frame: [-438, -180, 338, 211], tall: [-270, -175, 146, 240] },
    { say: "On the way up, each line you cross is another 50 meters. This walk crosses eleven, so it ends above 550 meters.", at: "bl", set: { ...FLAT, tank: 0, lift: 0, walk: 1, marks: 1 }, frame: [-420, -129, 830, 421], tall: [-272, -130, 265, 437] },
    { say: "Each line is the outline of the hill at one height. Raise every outline to its own height, and the hill stands up out of the paper.", at: "bl", set: { ...FLAT, yaw: -20, pitch: 23, tank: 0, lift: 0, walk: 1, rise: 1, nums: 1 }, frame: [-400, -318, 760, 420], tall: [-195, -345, 389, 641] },
  ],
  play: { say: "Take the hill by its top and push it down through the paper. The same lines fit a hole, so mapmakers give them small ticks that point down into it.", at: "bl", set: { yaw: -12, pitch: 50 }, frame: [-464, -277, 958, 488], tall: [-195, -290, 389, 641] },
  handles: [{ key: "rise", min: -1, max: 1, label: "Height of the hill, from a hole to a hill", value: (s) => { const h = Math.round((HIGH * Math.abs(s.rise) * 2.5) / 10) * 10; return h < 10 ? "The paper is flat" : s.rise > 0 ? `A hill ${h} meters high` : `A hole ${h} meters deep`; }, from: 10, at: (s, env) => mapSpace(null, s, env).p(up(TOP, HIGH * s.rise)) }],
  strip: [1, 3, 5, 9],
  draw(g, s, env) {
    const { look } = env, w = space(g, { yaw: s.yaw, pitch: lean(s, env) });
    if (s.tank > 0.995 && !(s.sheet > 0.99 && s.pitch > 89.5)) tank(g, w, look, s);
    if (s.sheet > 0.003) page(g, w, look, s, env);
  },
  notes: {
    answer: "Each line joins points at one height, like the edge of still water around an island. On a slope, each line is one step higher or lower than the last, and every step is the same. So counting the lines as you go up gives the climb, and the gaps between them show how steep it is.",
    meet: [
      ["A shrinking lake", "When a reservoir dries out it leaves level rings on its banks. Each ring is a contour line at full size."],
      ["The river Spaarne, 1584", "One of the oldest known maps with lines like these joins points of equal depth under a Dutch river. Hills came much later."],
      ["Weather maps", "The rings around a storm join places with the same air pressure. Where they crowd together, the wind is strong."],
      ["Hiking maps", "Lines packed so tightly that they touch mean a cliff. A ring with small ticks on its inside marks a hole in the ground."],
    ],
    number: ["50 m", "The climb from one line to the next on this map. It is the same all over the sheet, so lines that sit closer together always mean steeper ground."],
    wrong: ["Lines close together mean high ground.", "They mean steep ground. A high plateau has almost no lines on it, and a low riverbank can have many."],
    about: { name: "Contour line", wiki: "https://en.wikipedia.org/wiki/Contour_line" }, see: ["cartography/profile", "cartography/hillshading", "weather/pressure"],
  },
};

// ---- The tank
/** Water of depth d, seen from above: pale over the shore, dark over the floor. */
const wet = (look, d) => mix(mix(mix(look.sea, look.meadow, 0.2), look.paper, 0.3), shade(look.sea, -0.5), 1 - Math.exp(-d / 105));
const loop = (w, r, z) => [...r, r[0]].map((q) => w.p(up(q, z)));
function tank(g, w, look, s) {
  const { x0, x1, y0, y1, h: H } = T, c = (x, y, h) => w.p([x, -y, h]), rim = (h) => [c(x0, y0, h), c(x1, y0, h), c(x1, y1, h), c(x0, y1, h)], pane = mix(look.sea, look.paper, 0.66), near = 1 - smooth(part(s.hand, 0.1, 0.7));
  // the pencil comes, draws a stretch of the first line, then finishes it before the water moves
  const z = (s.pen >= 2 ? s.water : 1 + (s.water - 1) * part(s.pen, 1.3, 2)) * SLAB, drawn = s.hand < 0.001 ? 1 : s.pen > 1 ? lerp(HALT, 1, part(s.pen, 1, 1.3)) : Math.max(0.001, HALT * part(s.pen, 0.6, 1)), full = z > 0.5, shoreZ = Math.max(z, BASE) + 0.4;
  board(g, w, look);
  // the glass floor and the two far walls, then whatever water stands against them
  g.poly(rim(0), { fill: full ? wet(look, z) : pane, alpha: full ? 1 : 0.4 });
  g.poly([c(x0, y0, 0), c(x1, y0, 0), c(x1, y0, H), c(x0, y0, H)], { fill: pane, alpha: 0.3 }).poly([c(x0, y0, 0), c(x0, y1, 0), c(x0, y1, H), c(x0, y0, H)], { fill: pane, alpha: 0.44 });
  if (full) g.poly([c(x0, y0, 0), c(x1, y0, 0), c(x1, y0, z), c(x0, y0, z)], { fill: g.linear(c(x0, y0, 0), c(x0, y0, z), [[0, wet(look, z)], [1, wet(look, 12)]]) }).poly([c(x0, y0, 0), c(x0, y1, 0), c(x0, y1, z), c(x0, y0, z)], { fill: wet(look, z * 0.6) });
  bars(g, look, [[c(x0, y0, 0), c(x0, y0, H)], [c(x0, y0, 0), c(x1, y0, 0)], [c(x0, y0, 0), c(x0, y1, 0)], [c(x0, y1, H), c(x0, y0, H), c(x1, y0, H)]], 0.75);
  g.with({ clip: rim(0) }, () => cast(w, look, { from: BASE, clear: BASE, strength: full ? 0.2 : 0.3 }));
  foot(w, look, full ? { color: wet(look, z * 0.7) } : {});
  if (full) {
    ground(w, look, { lo: BASE, hi: z, edge: 0, color: (h) => mix(tint(look, h), wet(look, z - h), 0.42 + 0.5 * (1 - Math.exp(-(z - h) / 42))) }); lines(g, w, look, s, drawn, (k) => k * SLAB < z - 1, 0.6);
    // the surface: a sheen toward the back, the shadow of the hilltop, paler water along the shore, and a bright rim against the glass
    const sky = shade(mix(look.sea, look.paper, 0.72), 0.2), shoreline = shore(z).map((r) => loop(w, r, z)); g.poly(rim(z), { fill: g.linear(c(x0, y0, z), c(x1, y1, z), [[0, alpha(sky, 0.5)], [0.45, alpha(sky, 0.16)], [1, alpha(sky, 0.04)]]) });
    g.with({ clip: rim(z) }, () => { cast(w, look, { from: z, z, strength: 0.2 }); for (const [t, a] of [[26, 0.1], [16, 0.13], [8, 0.16]]) g.line(shoreline, { stroke: shade(look.sea, 0.85), thick: t, alpha: a }); });
    g.with({ alpha: near }, () => {
      g.poly([c(x0, y1, 0), c(x1, y1, 0), c(x1, y1, z), c(x0, y1, z)], { fill: g.linear(c(x0, y1, 0), c(x0, y1, z), [[0, alpha(shade(look.sea, -0.4), 0.5)], [1, alpha(look.sea, 0.26)]]) }).poly([c(x1, y0, 0), c(x1, y1, 0), c(x1, y1, z), c(x1, y0, z)], { fill: shade(look.sea, -0.4), alpha: 0.42 });
      g.line([rim(z)[3], rim(z)[0], rim(z)[1]], { stroke: shade(look.sea, 0.7), width: 1.2, alpha: 0.6 }).line([rim(z)[1], rim(z)[2], rim(z)[3]], { stroke: shade(look.sea, 0.8), width: 2, alpha: 0.95 });
    });
    if (s.red > 0.01 && drawn >= 1) cord(g, look, shoreline, { thick: 5.4, alpha: s.red });
  }
  ground(w, look, { lo: Math.max(BASE, z) }); lines(g, w, look, s, drawn, (k) => k * SLAB >= z - 1, 1);
  // the near half of the cord lies on the hill, over the ground
  if (full && s.red > 0.01) band(g, look, drawn < 1 ? seen(w, FIRST.slice(upto(FIRST, drawn).length - 1), shoreZ, false) : shore(Math.max(z, BASE)).flatMap((q) => seen(w, q, shoreZ, true, 1e9, 1, true)), 5.4, s.red);
  if (s.hand > 0.3) pencil(g, w, look, drawn, 1 - smooth(part(s.hand, 0.3, 0.7)));
  if (near < 0.01) return;
  g.with({ alpha: near }, () => {
    g.poly([c(x0, y1, 0), c(x1, y1, 0), c(x1, y1, H), c(x0, y1, H)], { fill: pane, alpha: 0.1 }).poly([c(x1, y0, 0), c(x1, y1, 0), c(x1, y1, H), c(x1, y0, H)], { fill: pane, alpha: 0.2 });
    for (const [a, b, k] of [[70, 80, 0.2], [170, 26, 0.2], [560, 54, 0.14]]) g.poly([c(x0 + a, y1, H - 8), c(x0 + a + b, y1, H - 8), c(x0 + a + b - 78, y1, 8), c(x0 + a - 78, y1, 8)], { fill: shade(look.paper, 0.8), alpha: k });
    bars(g, look, [[c(x1, y0, 0), c(x1, y0, H)], [c(x0, y1, 0), c(x0, y1, H)], [c(x1, y0, 0), c(x1, y1, 0), c(x0, y1, 0)], [c(x0, y1, H), c(x1, y1, H), c(x1, y0, H)], [c(x1, y1, 0), c(x1, y1, H)]], 1);
    ruler(g, w, look, s, z);
  });
}
/** Edges of thick glass. */
function bars(g, look, list, a) { const c = mix(look.sea, look.paper, 0.6); g.line(list, { stroke: look.edge, thick: 6 + 2 * g.px, alpha: 0.75 * a, cap: "butt", join: "miter" }).line(list, { stroke: c, thick: 6, alpha: a, cap: "butt", join: "miter" }).line(list.map((l) => l.map(([x, y]) => [x - 1, y - 1.2])), { stroke: shade(c, 0.75), thick: 1.6, alpha: a, cap: "butt" }); }
/** The red cord with flat ends, for the stretches that go on behind the hill. */
function band(g, look, l, thick, a) { if (l.length) g.line(l, { stroke: look.edge, thick: thick + 2.4 * g.px, alpha: a, cap: "butt" }).line(l, { stroke: look.route, thick, alpha: a, cap: "butt" }).line(l.map((r) => r.map(([x, y]) => [x - thick * 0.13, y - thick * 0.2])), { stroke: shade(look.route, 0.5), thick: thick * 0.2, alpha: a * 0.85, cap: "butt" }); }
/** The wooden board under the tank. */
function board(g, w, look) {
  const x0 = T.x0 - PAD, x1 = T.x1 + PAD, y0 = T.y0 - PAD, y1 = T.y1 + PAD, c = (x, y, h) => w.p([x, -y, h]), wood = mix(look.wood, look.straw, 0.34), grain = shade(look.wood, -0.2);
  for (let d = 56; d > 4; d -= 8) g.poly([[x0 + d * 0.4, y0 + d], [x1 + d * 1.5, y0 + d], [x1 + d * 1.5, y1 + d], [x0 + d * 0.4, y1 + d]].map(([x, y]) => c(x, y, -DEEP)), { fill: look.shadow, alpha: 0.05 });
  const face = (q, fill, rows, at) => { g.poly(q, { fill }); g.with({ clip: q }, () => g.line(range(rows, (i) => range(41, (n) => at(i, n / 40))), { stroke: grain, width: 0.9, alpha: 0.4 })); g.poly(q, { stroke: look.edge, width: 1.4 }); };
  face([c(x0, y0, 0), c(x1, y0, 0), c(x1, y1, 0), c(x0, y1, 0)], shade(wood, 0.16), 30, (i, t) => c(lerp(x0, x1, t), y0 + 6 + i * 23 + 5 * wobble(t * 4 + i, i), 0));
  face([c(x0, y1, 0), c(x1, y1, 0), c(x1, y1, -DEEP), c(x0, y1, -DEEP)], shade(wood, -0.1), 6, (i, t) => c(lerp(x0, x1, t), y1, -4 - i * 5.6 - 2.4 * wobble(t * 5 + i * 3, i + 40)));
  if (w.eye[0] > 0.01) face([c(x1, y1, 0), c(x1, y0, 0), c(x1, y0, -DEEP), c(x1, y1, -DEEP)], shade(wood, -0.34), 5, (i, t) => c(x1, lerp(y1, y0, t), -5 - i * 6 - 2 * wobble(t * 4 + i * 3, i + 60)));
  g.line([c(x0, y1, 0), c(x1, y1, 0)], { stroke: shade(wood, 0.6), width: 1.4, alpha: 0.8 });
}
/** The line drawn at each stop of the water. show(k) picks which, and the first one can be half done. */
function lines(g, w, look, s, drawn, show, a) {
  for (let k = 1; k <= SLABS; k++) {
    const half = k === 1 && s.hand > 0.001, on = half ? 1 : clamp((s.rings - k) * 5 + 1); if (!show(k) || on <= 0 || (half && drawn < 0.004)) continue;
    g.line(half ? seen(w, upto(FIRST, drawn), SLAB + 0.4, false) : rings(k).flatMap((r) => seen(w, r, k * SLAB + 0.4)), { stroke: shade(look.wood, -0.2), thick: half ? 3 : k % 5 ? 2.4 : 3.8, alpha: a * on, cap: "butt" });
  }
}
/** The first line, starting on the east side and coming around the front. */
const FIRST = (() => { const r = rings(1)[0], i = r.reduce((b, q, j) => (dist(q, [320, -60]) < dist(r[b], [320, -60]) ? j : b), 0); return [...r.slice(i), ...r.slice(0, i + 1)]; })();
/** A six-sided pencil standing on the line. away: 0 at work, 1 gone, back along its own length. */
function pencil(g, w, look, t, away) {
  const q = upto(FIRST, t).at(-1), d = unit([0.36, -1]), n = perp(d), on = w.p(up(q, SLAB + 1)), tip = add(on, d, away * 900), at = (l, r) => add(add(tip, d, l), n, r), R = 10.5, skin = look.brass, bare = mix(look.paper, look.wood, 0.28);
  if (away < 0.2) for (const k of [0.7, 1, 1.3]) g.poly([on, add(on, [60, -9 - 5 * k]), add(on, [190, -34 - 13 * k]), add(on, [190, -34 + 13 * k]), add(on, [60, -9 + 5 * k])], { fill: g.linear(on, add(on, [190, -34]), [[0, alpha(look.shadow, 0.2)], [0.5, alpha(look.shadow, 0.13)], [1, alpha(look.shadow, 0)]]) });
  g.poly([at(0, 0), at(36, -R), at(36, R)], { fill: bare }).poly([at(0, 0), at(36, R * 0.2), at(36, R)], { fill: shade(bare, -0.2) });
  g.poly([at(0, 0), at(11, -3.2), at(11, 3.2)], { fill: look.slate, stroke: look.edge, width: 0.8 });
  for (const [a, b, k] of [[-R, -R * 0.42, 0.42], [-R * 0.42, R * 0.42, 0.06], [R * 0.42, R, -0.34]]) { const m = (a + b) / 2; g.poly([at(36, a), at(30, m), at(36, b), at(460, b), at(460, a)], { fill: shade(skin, k) }); }
  g.line([[at(36, -R * 0.42), at(460, -R * 0.42)], [at(36, R * 0.42), at(460, R * 0.42)]], { stroke: shade(skin, -0.45), width: 0.8, alpha: 0.7 }).line([at(460, -R), at(36, -R), at(0, 0), at(36, R), at(460, R)], { stroke: look.edge, width: 1.3 });
}
/** A brass scale on the front of the tank. Its marker rides at the level of the water, and it slides up to the hill to be read. */
function ruler(g, w, look, s, z) {
  const x = lerp(T.x1 - 46, g.env.tall ? 44 : 236, s.side), W = 34, top = 244;
  for (let k = 1; k <= SLABS && s.side > 0.6; k++) { const r = contour(k)[0].reduce((m, q) => Math.max(m, q[0]), -1e9); if (r < x) g.line([[r + 3, -k * SLAB], [x, -k * SLAB]].map(([a, b]) => w.p([a, -T.y1, -b])), { stroke: look.edge, width: 1, dash: [2, 5], alpha: part(s.side, 0.6, 1) }); }
  w.decal([x, -T.y1 - 4, 0], [1, 0, 0], [0, 0, -1], () => {
    g.rect(5, -top + 3, W, top + 8, { fill: look.shadow, alpha: 0.18 }).rect(0, -top, W, top + 8, { r: 3, fill: g.linear([0, 0], [W, 0], [[0, shade(look.brass, 0.5)], [0.16, shade(look.brass, 0.2)], [0.7, look.brass], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.2 });
    g.line(range(SLABS * 5 + 1, (i) => [[0, -i * 4], [i % 5 ? 4 : 11, -i * 4]]), { stroke: look.edge, width: 1 }).circle([W / 2, -top + 9], 3, { fill: look.edge });
    for (let k = 1; k <= SLABS; k++) g.type(String(k * 50), [W - 3, -k * SLAB + 0.5], 10.5, { anchor: "end", fill: look.edge, weight: 700 });
    if (z > 0.5) g.poly([[-2, -z], [-13, -z - 6], [-13, -z + 6]], { fill: look.route, stroke: look.edge, width: 1.1 });
  }).done();
}

// ---- The sheet
/** The sheet hangs above the tank, then lies on the table. */
const mapSpace = (g, s, env) => { const pitch = lean(s, env), away = 1 - smooth(part(s.sheet, 0, 0.34)); return space(g ?? { look: env.look, px: env.px }, { yaw: s.yaw, pitch, at: [900 * away, -hang(env) * s.lift * Math.cos((pitch * Math.PI) / 180) - 500 * away] }); };
function page(g, w, look, s, env) {
  const W = mapSpace(g, s, env), r = s.rise, LIFT = hang(env), [roll, end] = rolled(s.open, lean(s, env)), go = (k) => smooth(part(s.sheet, 0.3 + (SLABS - k) * 0.032, 0.66 + (SLABS - k) * 0.032));
  // threads that carry the lines straight up
  if (s.lift > 0.5 && s.pitch < 89) for (const k of [1, 6, 11]) if (go(k) > 0) for (const side of [-1, 1]) { const q = contour(k)[0].reduce((b, v) => ((w.p(up(v))[0] - w.p(up(b))[0]) * side > 0 ? v : b)); g.line([w.p(up(q, k * SLAB)), w.p(up(q, lerp(k * SLAB, LIFT, go(k))))], { stroke: look.edge, width: 1.1, dash: [3, 5], alpha: 0.8 * (1 - phase(s.pitch, 50, 80)) }); }
  sheet(W, look, () => printed(g, look, { grid: 0.7 }), { open: s.open }).done();
  if (r > 0.01) cast(W, look, { rise: r });
  // the paper below the first line, then the colored ground, then the river, trees and grid that climb with them. In a hollow the near side of the paper hides the wall below it
  const o = { rise: r, light: clamp(Math.abs(r) * 1.5), edge: 1.5 * clamp(Math.abs(r) * 4) }, color = (h) => mix(look.paper, tint(look, h), part(go(clamp(Math.floor(h / SLAB), 1, SLABS)), 0.9, 1)), low = { ...o, hi: SLAB, edge: 0, color: () => look.paper };
  const land = () => { ground(W, look, low); ground(W, look, { ...o, lo: SLAB, color }); if (r < 0) ground(W, look, { ...low, south: TOP[1] }); climb(W, look, r, end); };
  if (r < -0.004) g.with({ clip: shore(0.5).map((q) => q.map((p) => W.p(up(p)))) }, land); else land();
  // the roll at the front of the sheet, over what it hides
  if (roll) g.with({ clip: [[SHEET.x0 - 60, end], [SHEET.x1 + 60, end], [SHEET.x1 + 60, end + 700], [SHEET.x0 - 60, end + 700]].map((q) => W.p(up(q))) }, () => sheet(W, look, null, { open: s.open, shadow: 0 }).done());
  for (let k = 1; k <= SLABS; k++) { const t = go(k); if (t > 0) g.line(t < 1 ? rings(k).map((q) => loop(w, q, lerp(k * SLAB, LIFT, t))) : rings(k).flatMap((q) => seen(W, q, k * SLAB, true, 1e9, r)), { stroke: look.wood, thick: k % 5 ? 1.7 : 3 }); }
  if (r < -0.01) ticks(g, W, look, r);
  if (s.nums > 0.01) numbers(W, look, s.nums, r);
  if (s.ramps > 0.01) RAMPS.forEach((q, i) => ramp(g, W, look, q, phase(s.ramps, 0.3 * i + 0.2, 0.3 * i + 0.7)));
  if (s.walk > 0.004) walk(g, W, look, s);
}
/** In a hollow every line gets the short ticks that surveyors use. They sit on the inside and point down. */
const TICKS = range(SLABS, (k) => rings(k + 1).flatMap((r) => { const out = []; let run = 0; r.forEach((q, i) => { run += i ? dist(q, r[i - 1]) : 17; if (run < 34) return; run = 0; const n = r.length, d = unit(perp([r[(i + 4) % n][0] - r[(i + n - 4) % n][0], r[(i + 4) % n][1] - r[(i + n - 4) % n][1]])), e = add(q, d, 7), f = add(q, d, -7); out.push([q, surface(e) > surface(f) ? e : f]); }); return out; }));
function ticks(g, w, look, r) { const l = clamp(-r * 5); TICKS.forEach((list, k) => g.line(list.filter(([q]) => open(w, q, (k + 1) * SLAB, 1e9, r)).map(([q, e]) => { const p = P(q, e, l); return [w.p(up(q, (k + 1) * SLAB * r)), w.p(up(p, Math.max(surface(p), (k + 1) * SLAB) * r))]; }), { stroke: look.wood, thick: 1.7, alpha: l, cap: "butt" })); }
/** A wooden ramp standing on the map from one line to another. It climbs 100 meters at the scale of the map. */
function ramp(g, w, look, { y, a, b }, t) {
  if (t <= 0) return; const D = 17, h = 2 * SLAB, drop = (1 - t) * 260, c = (x, v, z) => w.p([x, -v, z + drop]), wood = mix(look.wood, look.straw, 0.4), [dx, dy] = fall(w), m = (a + b) / 2;
  g.with({ alpha: clamp(t * 3) }, () => {
    for (const k of [0.8, 0.9, 1, 1.1, 1.2]) { const e = h * k * 0.8, f = drop * k; g.poly([[a + dx * f, y + D + dy * f], [b + dx * f, y + D + dy * f], [b + dx * (f + e), y + D + dy * (f + e)], [b + dx * (f + e), y - D + dy * (f + e)], [b + dx * f, y - D + dy * f], [a + dx * f, y - D + dy * f]].map(([x, v]) => w.p([x, -v, 0])), { fill: look.shadow, alpha: 0.085 * t }); }
    const end = [c(b, y - D, 0), c(b, y + D, 0), c(b, y + D, h), c(b, y - D, h)], top = [c(a, y + D, 0), c(b, y + D, h), c(b, y - D, h), c(a, y - D, 0)], face = [c(a, y + D, 0), c(b, y + D, 0), c(b, y + D, h)];
    const plank = (q, fill, n, at) => { g.poly(q, { fill }); g.with({ clip: q }, () => g.line(range(n, (i) => range(17, (j) => at(i, j / 16))), { stroke: look.wood, width: 0.9, alpha: 0.4 })); g.poly(q, { stroke: look.edge, width: 1.4 }); };
    plank(end, shade(wood, -0.38), 7, (i, u) => c(b, lerp(y - D, y + D, u), 3 + i * 6 + wobble(u * 3 + i, i + 21)));
    plank(top, g.linear(top[0], top[1], [[0, shade(wood, 0.22)], [1, shade(wood, 0.42)]]), 9, (i, u) => c(lerp(a, b, u), y - D + i * 4.2 + 1.5 * wobble(u * 3.2 + i, i), h * u));
    plank(face, shade(wood, -0.08), 10, (i, u) => c(lerp(a, b, u), y + D, 2 + i * 4.4 + 1.6 * wobble(u * 3.2 + i * 3, i + 9)));
    // the 200 meter line, halfway up, and the sizes burned into the wood
    g.line([c(b, y + D, SLAB), c(m, y + D, SLAB), c(m, y - D, SLAB)], { stroke: shade(look.wood, -0.3), thick: 1.4 });
    const burn = (at, u, v, text, p, size) => w.decal(at, u, v, () => g.type(text, p, size, { fill: shade(look.wood, -0.62), weight: 700 })).done();
    burn([0, -y - D - 0.2, drop], [1, 0, 0], [0, 0, -1], `${meters(b - a)} m`, [lerp(a, b, b - a > 60 ? 0.7 : 0.62), -7.6], b - a > 60 ? 10.5 : 8.4); burn([b + 0.2, -y, drop], [0, 1, 0], [0, 0, -1], "100 m", [0, -h * 0.5], 10);
    cord(g, look, [c(a, y, 1), c(b, y, h + 1)], { thick: 4 });
  });
}
/** The straight walk to the top, with the height at every line it crosses. */
function walk(g, w, look, s) {
  const r = s.rise, runs = drape(w, upto(PATH, s.walk), r); if (runs.length) cord(g, look, runs, { thick: 4.6 });
  const a = s.marks * (1 - part(r, 0, 0.3)); if (a > 0.01) STEPS.forEach((t, k) => { if (s.walk > t) { const q = P(START, TOP, t), p = w.p(up(q, surface(q) * r)); g.circle(p, 4 * g.px, { fill: look.paper, stroke: look.edge, width: 1.4, alpha: a }); if (g.px > 0.95 && !(k % 2)) return; const side = (g.px > 0.95 ? k % 4 > 1 : k % 2) ? -1 : 1; g.label(`${(k + 1) * 50}`, add(p, [13 * side * g.px, 11 * side * g.px]), { size: 15, bold: true, anchor: side > 0 ? "start" : "end", alpha: a, halo: mix(tint(look, (k + 1) * SLAB), look.paper, 0.35) }); } });
  if (s.walk < 0.985 || !open(w, TOP, HIGH, 1e9, r)) return;
  // on the peak there is no ground beside the pin for its shadow to fall on
  const p = w.p(up(TOP, HIGH * r)), h = 50, clip = [[-h, 6], [2, 6], [15, -20], [h, -30], [h, -2 * h], [-h, -2 * h]].map((d) => add(p, d)); if (r > 0.1) g.with({ clip }, () => pin(g, look, p, { h })); else pin(g, look, p, { h });
}
