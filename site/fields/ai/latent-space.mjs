// Four heads stand at the corners of a floor. A place on the floor is a share of each, so it is twelve numbers, and twelve numbers are a head.
// A fade keeps the eyes and noses of both. Mixing the numbers moves one pair of eyes and one nose. Both are worked out from the same two heads.
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import look from "./look.mjs";
import { STEP, THICK, coat, discEdge, radius, totem } from "./parts.mjs";
import { fit, onto } from "./_fit.mjs";
import { halfway, head, outline } from "./_heads.mjs";

//      width jaw  neck nose at   fat  eyes apart brow smile hat brim
const SEEN = [
  { n: [0.12, 0.1, 0.15, 1.0, 0.1, 0.3, 0.15, 0.1, 0.95, 0.1, 1.0, 0.14], face: look.clay, hat: look.plum },
  { n: [1.0, 1.0, 1.0, 0.12, 0.85, 1.0, 1.0, 1.0, 0.3, 1.0, 0.0, 0.0], face: look.celadon, hat: look.celadon },
  { n: [0.5, 0.3, 0.45, 0.45, 0.7, 0.55, 0.4, 0.45, 0.05, 0.25, 0.2, 1.0], face: look.bone, hat: look.clay },
  { n: [0.6, 0.75, 0.2, 0.0, 0.2, 0.2, 0.85, 0.6, 0.7, 0.7, 0.5, 0.25], face: look.rose, hat: look.brass },
];
/** The head at a place on the floor: u from left to right, v from the front to the back. Outside 0 to 1 it carries on the same way. */
const make = (u, v) => { const n = range(12, (i) => lerp(lerp(SEEN[0].n[i], SEEN[1].n[i], u), lerp(SEEN[2].n[i], SEEN[3].n[i], u), v)), a = clamp(u), b = clamp(v), tone = (k) => mix(mix(SEEN[0][k], SEEN[1][k], a), mix(SEEN[2][k], SEEN[3][k], a), b); return { n, r: outline(n), faces: [[n, 1]], face: tone("face"), hat: tone("hat") }; };
const A = make(0, 0), B = make(1, 0), MID = make(0.5, 0), FADE = { ...MID, r: halfway(A.r, B.r), faces: [[A.n, 0.62], [B.n, 0.62]] };
const NU = 7, NV = 5, GX = 184, GY = 180, SMALL = 0.68, X0 = (-(NU - 1) * GX) / 2, WIDE = -X0, DEEP = (NV - 1) * GY, CROWD = range(NU * NV, (i) => { const c = i % NU, v = Math.floor(i / NU); return { c, v, x: X0 + c * GX, y: v * GY, ...make(c / (NU - 1), v / (NV - 1)) }; });

// on a phone the wide floor is seen from further round and higher up, so it fills a tall screen, and the three lists stand in front of the head they make
const LEAN = 52, OVER = 19, LISTS = [-520, -372, -224], NEAR = -430;
const cam = (yaw, pitch, tall, lean = 0, front = 0) => ({ yaw: yaw - (tall ? LEAN * lean : 0), pitch: pitch + (tall ? (pitch > 14 ? 14 : 0) + OVER * front : 0) }), V = (g, s, tall) => space(g ?? { look }, { yaw: s.yaw - (tall ? LEAN * s.lean : 0), pitch: s.pitch + (tall ? 14 * (1 - s.shelf) + OVER * s.front : 0) });
const around = (x0, y0, x1, y1, z = 0, low = 0) => [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].flatMap(([x, y]) => [[x, y, low], [x, y, z]]);
const FLOOR = { yaw: -28, pitch: 25 }, STAND = { ends: WIDE, size: SMALL, shelf: 0, row: 1, mid: -1 }, place = (s) => [lerp(X0, WIDE, s.u), lerp(0, DEEP, s.v), 0], GRIP = 40;
const view = (yaw, pitch, wide, tall, { grow = 0, more = 0, lean = 0, front = 0 } = {}) => ({ frame: fit(cam(yaw, pitch), wide, grow), tall: fit(cam(yaw, pitch, true, lean, front), tall, more) }), U = [-0.18, 1.18], Z = [-0.17, 1.06];

/** The twelve numbers, engraved on the front of the discs. They keep out of the shade of a wider disc above. */
function engrave(g, w, at, n, a) {
  const se = w.eye[2], ce = Math.sqrt(1 - se * se);
  n.forEach((v, i) => { const c = w.p([at[0], at[1], at[2] + 3 + i * STEP]), low = c[1] + radius(v) * se, top = Math.max(low - THICK * ce, i < 11 ? c[1] - STEP * ce + radius(n[i + 1]) * se : -1e9), size = Math.min(9.5, (low - top) * 1.05), show = clamp((size / g.px - 9) / 3) * a; if (show > 0) g.type(v.toFixed(2), [c[0], (low + top) / 2], size, { weight: 600, fill: coat(look, i) === look.plum ? look.bone : look.edge, alpha: show }); });
}

export default {
  ask: "How can a machine draw a face that lies between two others?",
  opening: { yaw: 0, pitch: 9, ends: 290, size: 1, shelf: 1, mid: 0, nums: 0, row: 0, crowd: 0, mark: 0, walk: 0, u: 0.5, v: 0.4, gaze: 32, lean: 0, front: 0, apron: 0 },
  title: { set: { ...FLOOR, ...STAND, crowd: 1, walk: 1, u: 0.4, v: -0.02, apron: 1 }, ...view(-28, 25, around(-450, -230, 230, 200, 215), around(-330, -90, 60, 330, 220)), at: "bl", room: [0.07, 0, 1.05, 0.97] },
  beats: [
    { say: "One head stays up. It has a long low nose, small eyes close together and a tall hat.", at: "r", set: {}, ...view(0, 9, around(-420, 0, -130, 0, 262, 34), around(-400, 0, -160, 0, 330, 10)) },
    { say: "Fade it into another head, the way two photos fade, and nothing moves. Halfway there are four eyes and two noses.", at: "bl", set: { mid: 1 }, ...view(0, 9, around(-420, 0, 420, 0, 412, -20), around(-235, 0, 285, 0, 415, -30), { more: [0, 170, 0, 0] }) },
    { say: "A trained model keeps a face as a short list of numbers. Here there are twelve, one to a disc: the length of the nose, the gap between the eyes, the height of the hat. In a real one each number does a bit of many jobs.", at: "r", set: { nums: 1, ends: 732 }, ...view(0, 9, around(-842, 0, -422, 0, 400, -22), around(-837, 0, -432, 0, 430, -40), { more: [0, 130, 0, 0] }) },
    { say: "Average the two lists, number by number. The list between them makes a new head, with two eyes and one nose.", at: "bl", set: { nums: 1, mid: -1, ends: 1010, front: 1 }, ...view(0, 9, around(-650, 0, 120, 0, 352, -46), [[-240, NEAR - 90, -10], [240, NEAR - 90, -10], [0, 0, 354]], { front: 1, more: [0, 90, 0, 0] }) },
    { say: "Every stop on the way is a whole face.", size: "l", at: "tr", set: { yaw: -24, pitch: 20, ...STAND, lean: 0.9 }, ...view(-24, 20, around(-WIDE - 60, 0, WIDE + 60, 0, 200), [[-WIDE - 40, -90, 0], [-WIDE, 0, 262], [WIDE + 60, -90, -10], [WIDE + 40, 90, 150]], { lean: 0.9 }) },
    { say: "Two more heads at the back give the floor a second direction, and faces fill it. Neighbors look alike. Far corners do not.", at: "bl", set: { yaw: -36, pitch: 17, ...STAND, crowd: 1, gaze: 24 }, ...view(-36, 17, around(-90, -70, 330, 220, 190), around(-40, -40, 200, 300, 230)) },
    { say: "Only the four lit heads were given. Nobody made the rest. Each is still a whole face, because what gets mixed is where the nose goes and how long it is.", at: "bl", set: { ...FLOOR, ...STAND, crowd: 1, mark: 1, lean: 1 }, ...view(-28, 25, around(-WIDE - 70, -60, WIDE + 90, DEEP + 40, 200), around(-WIDE - 30, -30, WIDE + 30, DEEP + 30, 200), { lean: 1 }) },
  ],
  play: { say: "Walk the lit head across the floor and find the longest nose. It grows off the grid, where no face was given.", at: "bl", set: { ...FLOOR, ...STAND, crowd: 1, mark: 0, walk: 1, u: 0.34, v: -0.13, lean: 1 }, ...view(-28, 25, around(lerp(X0, WIDE, U[0]), DEEP * Z[0], lerp(X0, WIDE, U[1]), DEEP * Z[1], 235), around(lerp(X0, WIDE, -0.12), DEEP * Z[0] - 80, lerp(X0, WIDE, 1.14), DEEP * Z[1] + 45, 170), { grow: 14, more: [0, 260, 0, 0], lean: 1 }) },
  handles: [{ key: "u", keys: ["u", "v"], min: U[0], max: U[1], ranges: { u: U, v: Z }, label: ["Where the lit head stands, from left to right", "Where the lit head stands, from front to back"], from: 8, value: (s) => { const { n } = make(s.u, s.v), of = (v) => Math.round(Math.max(0, v) * 100); return `Nose at ${of(n[3])} percent of the longest one given, hat at ${of(n[10])} percent of the tallest`; }, at: (s, env) => { const [x, y] = place(s); return V(null, s, env?.tall).p([x, y, GRIP]); }, drag: (p, s, env) => { const [x, y] = onto(V(null, s, env?.tall), p, GRIP); return { u: clamp((x - X0) / (2 * WIDE), ...U), v: clamp(y / DEEP, ...Z) }; } }],
  thumb: 1, strip: [1, 2, 4, 7],
  draw(g, s, env) {
    const w = V(g, s, env.tall), { shelf } = s, slab = 1 - shelf, walk = smooth(s.walk), me = place(s), mine = w.p(me);
    // the floor of smoked glass, or the shelf the first two heads stand on
    const y0 = -150 - 165 * s.crowd - 800 * s.apron, y1 = 150 + (DEEP + 165) * s.crowd, close = env.tall ? Math.max(0, s.mid) : 0, f = env.tall ? s.front : 0;
    if (slab > 0.01) { w.box({ at: [0, (y0 + y1) / 2, -22], size: [2 * WIDE + 640 + 900 * s.apron, y1 - y0, 16], color: mix(look.night, look.smoke, 0.13), edge: mix(look.night, look.smoke, 0.4), alpha: smooth(slab) }); w.done(); }
    if (shelf > 0.01) { w.box({ at: [0, 60 * close - 230 * f, -24], size: [2 * s.ends + 900, 210 + 120 * close + 460 * f, 24], color: mix(look.plum, look.night, 0.45), alpha: smooth(shelf) }); w.done(); }
    const list = [[A, -1], [B, 1]].map(([q, x]) => ({ y: 100 * close, x: x * s.ends * (1 - 0.28 * close), q, size: s.size, up: 1, lit: s.mark }));
    const near = (x, y) => 1 - walk * (1 - smooth(clamp((Math.hypot(x - me[0], y - me[1]) - 120) / 110)));
    if (Math.abs(s.mid) > 0.01) list.push({ y: 0, x: 0, q: s.mid > 0 ? FADE : MID, size: s.size, up: smooth(s.mid > 0 ? s.mid : phase(-s.mid, 0.4, 1)) * near(0, 0), lit: 0 });
    for (const h of CROWD) {
      const corner = (h.c === 0 || h.c === NU - 1) && (h.v === 0 || h.v === NV - 1); if (h.v === 0 && (corner || h.c === 3)) continue;
      const out = h.v === 0 ? phase(s.row, 0.42 + h.c * 0.05, 0.7 + h.c * 0.05) : phase(s.crowd, 0.1 + h.v * 0.12 + h.c * 0.025, 0.36 + h.v * 0.12 + h.c * 0.025), room = near(h.x, h.y);
      if (out * room > 0.004) list.push({ y: h.y, x: h.x, q: h, size: SMALL, up: out * room, lit: corner ? s.mark : 0 });
    }
    if (walk > 0.01) list.push({ y: me[1], x: me[0], q: make(s.u, s.v), size: SMALL * (1.34 + (env.tall ? 0.4 * s.lean : 0)), up: walk, lit: walk, me: true });
    const dim = 0.3 * Math.max(walk, s.mark * 0.9);
    // far heads first. When one head walks, the others follow it with their eyes
    list.map((h) => ({ ...h, d: w.depth([h.x, h.y, 0]) })).sort((a, b) => b.d - a.d).forEach((h) => { const p = w.p([h.x, h.y, 0]), to = clamp((mine[0] - p[0]) * 0.16, -48, 48); head(g, w, { at: [h.x, h.y, 0], ...h.q, size: h.size, up: h.up, lit: h.lit, dim: dim * (1 - h.lit), gaze: h.me ? s.gaze : lerp(s.gaze, to, walk) }); });
    // the lists, twelve discs to a head, let down from above: the first head's, the other head's, and the average between them
    const here = phase(s.nums, 0.42, 1); if (here > 0) for (const [n, k, i] of [[A.n, here, 0], [B.n, Math.min(here, phase(-s.mid, 0.3, 0.85)), 2], [MID.n, Math.min(here, phase(-s.mid, 0.5, 1)), 1]]) {
      const slide = env.tall && i, x = env.tall ? (i ? (i - 1) * 150 + (1 - (i === 1 ? Math.min(here, phase(-s.mid, 0.3, 0.85)) : k)) * 900 : lerp(LISTS[0], -150, f)) : LISTS[i], y = env.tall ? NEAR * (i ? 1 : f) : 0, z = slide ? 0 : (1 - k) * 1200, // on a phone two of them slide in along the shelf, in front of the head
         c = w.p([x, y, 0]); if (k <= 0 || w.p([x, y, z])[1] < g.env.view[1] - 40) continue;
      const se = w.eye[2]; g.shadow([c[0] + 14, c[1] + 3], 84, 84 * Math.max(se, 0.16), 0.5 * k); totem(w, look, { at: [x, y, z], nums: n }); w.done(); engrave(g, w, [x, y, z], n, 1);
      if (i === 0) for (const [d, word] of [[3, "nose"], [7, "eyes"], [10, "hat"]]) { const e = discEdge(w, [x, y, z], n, d, -1), under = w.p([x, y, z + 3 + (d + 1) * STEP])[1] + radius(n[d + 1]) * se + 10 * g.px; g.label(word, [e[0] - 11 * g.px, d === 7 ? Math.max(e[1], under) : e[1]], { anchor: "end", size: env.tall ? 16 : 20, serif: true, italic: true, alpha: phase(k, 0.75, 1) * (1 - f) }); }
    }
  },
  notes: {
    answer: "It keeps each face as a list of numbers and learns to turn such a list back into a face. Two lists can be averaged one number at a time. The list in between puts one nose halfway, where fading two pictures would leave both. All the lists together are called latent space.",
    meet: [
      ["Faces of nobody", "In 2019 a website called This Person Does Not Exist showed a new face at every visit. Each came from a random list of 512 numbers."],
      ["Sliders for a smile", "In a real model each number has a hand in many things at once. Still, one direction adds a smile and another adds years, and little else changes on the way."],
      ["Image makers", "The first Stable Diffusion, from 2022, does its work on a small grid of such numbers, 48 times fewer than the picture has, and unfolds it at the end."],
      ["New molecules", "Chemists have placed known molecules in a space like this and searched the gaps between them for new ones worth making."],
    ],
    number: ["512", "Numbers in the list for one face in StyleGAN, the model behind many of the first convincing portraits of people who never lived."],
    wrong: ["A machine blends two faces by fading one photo into the other.", "A fade shows both at once, with four eyes. Mixing the lists gives one face with its own nose, mouth and eyes."],
    about: { name: "Latent space", wiki: "https://en.wikipedia.org/wiki/Latent_space" }, see: ["ai/embedding", "color/three-dials", "photography/latent-image", "ai/diffusion"],
  },
};
