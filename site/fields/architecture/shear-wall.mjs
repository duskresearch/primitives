import { add, clamp, lerp, part, phase } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { earth, force, near, shove } from "./parts.mjs";
import { CASE, CD, CH, CW, EX, N, RISE, SHELF, SLAB, TK, WIDE, LONG, axes, between, bookcase, building, casePoint, floor, furthest, motion, ovalAt, shaken } from "./_shear-wall.mjs";

// The bookcase stands on the third floor of the building, so the camera can pull straight back from one to the other. Centimeters.
const [BX, BY] = CASE, at = (x, y, w, h) => [BX + x, BY + y, w, h], PUSH = 3; // PUSH: 30 kilograms against the case, drawn a hundred times over the usual scale
const BIG = RISE / (SHELF[1] - SHELF[0]); // at the end the case stands beside the building, drawn so large that its shelves are level with the floors
// Seconds into the shaking. With reduced motion the building holds still at its furthest lean.
const clock = (s, env, foot, top) => { const on = env.hands ? Number.isFinite(env.since.quake) : s.quake > 0; return !on ? 0 : env.still ? furthest(foot, top) : env.hands ? env.since.quake : (env.t + 1.8) % LONG; };
/** Where the wall ends: it is poured from its foot up. */
const height = (s) => { const foot = Math.min(s.foot, s.top); return [foot, lerp(foot, s.top, s.wall)]; };
/** How far the roof sways at most, in centimeters, and the wall in words. */
const sway = (foot, top) => { let d = 0; for (let t = 0; t < LONG; t += 0.02) d = Math.max(d, Math.abs(shaken(t, foot, top).floors[N])); return Math.round(d * 100); };
const told = (s) => { const top = Math.round(s.top), foot = Math.min(Math.round(s.foot), top), none = sway(0, 0); return top === foot ? `There is no wall. In a quake the roof sways up to ${none} cm.` : `The wall fills ${top - foot === 1 ? `floor ${top} only` : `floors ${foot + 1} ${top - foot === 2 ? "and" : "to"} ${top}`}. In a quake the roof sways up to ${sway(foot, top)} cm, against ${none} cm with no wall.`; };

export default {
  ask: "How can one thin sheet keep a bookcase, or a whole building, from leaning over?",
  live: true, still: 2.35,
  // lean: of the bookcase. sheet, ovals: the board on its back and the circles on it. house: the building. wall: how much of the shear wall has been poured. top, foot: which stories it is in. twin: the bookcase beside the building
  opening: { lean: 0, push: 0, sheet: 1, books: 1, ovals: 0, axes: 0, bands: 0, house: 0, quake: 0, wall: 0, foot: 0, top: 5, twin: 0 },
  frame: at(-90, -240, 260, 270), tall: at(-60, -250, 230, 300),
  title: { set: { sheet: 0, lean: -0.34 }, frame: at(-311, -277, 534, 334), tall: at(-92, -262, 215, 300), at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0.08, 1, 0.72] },
  beats: [
    { say: "This bookcase has no back. Lean on it, and it leans too. The shelves stay level and the sides stay straight. Only the corners give.", at: "l", set: { sheet: 0, lean: 0.24, push: 1 }, frame: at(-60, -245, 270, 272), tall: at(-52, -262, 220, 330) },
    { say: "Nail a thin sheet across the back and draw circles on it. To lean now, the case would have to pull every circle into an oval.", at: "l", set: { lean: 0.24, books: 0, ovals: 1 }, frame: at(-8, -168, 176, 128), tall: at(-2, -284, 152, 278) },
    { say: "That stretches the sheet one way, in blue, and squeezes it the other way, in red. A thin sheet is easy to bend, but it is very hard to stretch.", at: "l", set: { lean: 0.24, books: 0, ovals: 1, axes: 1 }, frame: at(27, -177, 102, 91), tall: at(40, -186, 92, 112) },
    { say: "The case stands. The push goes into the sheet and runs down through it to the floor.", at: "l", set: { push: 1, books: 0, ovals: 1, bands: 1 }, frame: at(-100, -245, 270, 272), tall: at(-68, -262, 220, 330) },
    { say: "This bookcase stands on the third floor of a much bigger bookcase.", size: "l", at: "l", set: { house: 1 }, frame: [-40, -1640, 1700, 1790], tall: [-50, -2350, 1710, 2700] },
    { say: "A building has columns for sides and floors for shelves. When the ground shakes, the floors are slow to follow, and the columns lean. The lean is drawn ten times too big.", at: "l", set: { house: 1, quake: 1 } },
    { say: "So builders pour one solid wall from the ground to the roof. This is a shear wall. Its two edges take turns, one stretched and one squeezed, and the building hardly leans.", at: "r", set: { house: 1, quake: 1, wall: 1 }, frame: [-20, -1650, 1650, 1800], tall: [300, -1680, 900, 1820] },
    { say: "Leave the ground floor open, for shops or parking, and the wall no longer reaches the ground. Now most of the leaning gathers at the bottom.", at: "bc", room: [0, 0.07, 1, 1], set: { house: 1, quake: 1, wall: 1, foot: 1 }, frame: [-60, -800, 1790, 1120], tall: [300, -1240, 900, 1486] },
    { say: "To lean, either one would have to stretch its sheet, and a sheet hardly stretches. In the bookcase the sheet is a thin board. In the building it is a wall that goes all the way down.", at: "bc", set: { house: 1, quake: 1, wall: 1, twin: 1 }, frame: [-1080, -1620, 2760, 1800], tall: [-850, -2560, 2540, 3700], tallRoom: [0, 0.07, 1, 0.82] },
  ],
  play: { say: "Some walls make a building lean more than no wall at all. Drag the top and the bottom of this one, shake the ground, and find one.", at: "r", set: { house: 1, quake: 0, wall: 1, foot: 0, top: 3, twin: 0 }, frame: [-60, -1640, 1700, 1790], tall: [-50, -2280, 1710, 2400] },
  handles: [
    { key: "top", min: 0, max: N, step: 1, label: "Floor where the wall ends", from: 10, value: told, at: (s, env) => wallGrip(s, env, s.top, 650), drag: (p) => -p[1] / RISE },
    { key: "foot", min: 0, max: N, step: 1, label: "Floor where the wall begins", from: 10, value: told, at: (s, env) => wallGrip(s, env, Math.min(s.foot, s.top), 850), drag: (p) => -p[1] / RISE },
  ],
  buttons: [{ name: "quake", label: "Shake the ground", from: 10, lasts: LONG }],
  thumb: 7, strip: [1, 3, 6, 8],
  draw(g, s, env) {
    const { look, t } = env, [foot, high] = height(s), time = clock(s, env, Math.round(foot), Math.round(high)), live = env.hands ? 1 : s.quake;
    const m = between(shaken(time), motion(time, foot, s.top), s.wall), dx = m.ground * 100 * EX * live, floors = m.floors.map((x) => x * 100 * EX * live), [x0, y0, x1, y1] = env.view;
    if (s.house > 0) {
      g.with({ at: [dx, 0] }, () => {
        earth(g, look, [[x0 - 900, 0], [x1 + 900, 0]], env.tall ? 2400 : 620, { grass: false, fade: 1 }); feet(g, look, phase(s.wall, 0, 0.15) * (1 - phase(foot, 0, 0.3)) * (high > foot));
        if (s.twin > 0) beside(g, look, env, s.twin, clamp((m.edge[0] / 110) * live, -1, 1), t);
        building(g, look, { floors, foot, top: high, edge: m.edge, t, calm: live, inside: (i, u) => i === 2 && s.house >= 1 && g.with({ at: [BX + u, BY] }, () => bookcase(g, look, { sheet: 1 })) });
      });
      // the building comes out of the paper while the floor in front of the case draws back to the edge of its story
      const fog = 1 - phase(s.house, 0.2, 0.8); if (fog > 0) g.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { fill: alpha(look.ground, fog) });
    }
    if (s.house < 1) { const k = phase(s.house, 0, 0.5); floor(g, look, 2, 0, lerp(-900, 0, k), lerp(2400, WIDE, k), lerp(640, SLAB, k)); }
    if (s.house >= 1 || !near(env, BX - 120, BY - 270, BX + 220, BY + 20)) return;
    g.with({ at: CASE }, () => {
      const P = (x, z, y) => casePoint(s.lean, x, z, y); bookcase(g, look, { lean: s.lean, sheet: s.sheet, books: part(s.books, 0.45, 1), ovals: part(s.ovals, 0.5, 1), near: s.axes > 0 || s.lean > 0.05 });
      if (s.bands > 0) for (let i = 0; i < 4; i++) { const a = SHELF[i] + 1, b = SHELF[i + 1] - TK - 1, l = TK + 1, r = CW - TK - 1, f = (PUSH / 2) * (Math.hypot(r - l, b - a) / (r - l)), k = Math.min(phase(s.bands, 0.7 - i * 0.2, 1 - i * 0.08), 1 - phase(s.house, 0, 0.25)); force(g, look, [P(r, b), P(l, a)], { tons: f, pull: true, t, to: k, marks: false }); force(g, look, [P(l, b), P(r, a)], { tons: f, t, to: k, marks: false }); }
      if (s.push > 0) shove(g, look, add(P(0, CH - 4), [-3, 0]), [1, 0], PUSH * s.push, { k: 12, into: true });
      if (s.axes > 0) { const A = axes(s.lean), m = P(CW / 2, ovalAt(2), CD); for (const d of [1, -1]) { shove(g, look, add(m, A.long, d * (A.big + 1.5)), A.long.map((v) => v * d), 1.6 * s.axes, { pull: true, k: 7 }); shove(g, look, add(m, A.short, d * (A.small + 1)), A.short.map((v) => -v * d), 1.6 * s.axes, { k: 7, into: true }); } g.line([[add(m, A.long, -A.big), add(m, A.long, A.big)], [add(m, A.short, -A.small), add(m, A.short, A.small)]], { stroke: look.ink, width: 1.1, alpha: 0.5 * s.axes }); }
    });
  },
  notes: {
    answer: "A frame leans because its corners turn. A sheet fixed to the frame along every edge has to change shape too, longer one way and shorter the other. A thin sheet bends easily but hardly stretches, so it holds the corners square. A shear wall does the same job for a building, from the ground to the roof.",
    meet: [
      ["Bookcases in a box", "The thin back that you nail on last looks like a lid to keep the dust out. Leave it off, and the whole case wobbles."],
      ["Elevator shafts", "In many tall buildings the shear walls are the ones around the elevators and the stairs. Nobody needs a window there."],
      ["Wooden houses", "Before the outside goes on, builders nail big sheets of plywood to the frame. That is what stops wind from pushing the house over."],
      ["Cardboard boxes", "A box with both ends open folds flat. Close one end and it holds its shape."],
    ],
    number: ["3 mm", "How thick the back of a bookcase often is. You could bend it with your fingers. Held along its edges, it keeps a case full of books square."],
    wrong: ["A shear wall is there only to hold the floors up.", "It often helps with that, but columns could do it alone. Its own job is to stop each floor from sliding sideways over the one below. It works only if it carries on down to the ground."],
    about: { name: "Shear wall", wiki: "https://en.wikipedia.org/wiki/Shear_wall" }, see: ["architecture/triangulation", "geology/fault", "music/resonance"],
  },
};
/** The bookcase at the size of the building, brought in from the left. sway: from -1 to 1, how hard its sheet is working and which way. */
function beside(g, look, env, k, sway, t) {
  g.with({ at: [(env.tall ? -790 : -1010) - (1 - phase(k, 0, 1)) * 1100, SHELF[0] * BIG], scale: BIG }, () => {
    bookcase(g, look, { sheet: 1, books: 0, ovals: 1 });
    for (let i = 0; i < 4; i++) { const a = SHELF[i] + 1, b = SHELF[i + 1] - TK - 1, l = TK + 1, r = CW - TK - 1, tons = 2 * Math.abs(sway), o = { tons, t, marks: false, alpha: clamp(Math.abs(sway) * 5) }; force(g, look, [casePoint(0, r, b), casePoint(0, l, a)], { ...o, pull: sway > 0 }); force(g, look, [casePoint(0, l, b), casePoint(0, r, a)], { ...o, pull: sway < 0 }); }
  });
}
/** The middle of the wall at one floor, wherever the shaking has taken it. */
function wallGrip(s, env, i, x) { const [foot, high] = height(s), m = env.hands ? motion(clock(s, env, Math.round(foot), Math.round(high)), foot, high) : null; return [x + (m ? (m.ground + m.floors[clamp(Math.round(i), 0, N)]) * 100 * EX : 0), -i * RISE]; }
/** What stands under the ground: a block below each column. For the wall, the middle two grow toward each other until they are one long block. */
function feet(g, look, wall) {
  const pad = (a, b, h) => g.rect(a, 58, b - a, h, { fill: look.slate, stroke: look.edge, width: 1.1 }), h = lerp(40, 52, wall), near = lerp(60, 244, wall), far = lerp(60, 76, wall);
  for (const x of [18, 506, 994, 1482]) g.rect(x - 18, 0, 36, 60, { fill: look.stone, stroke: look.edge, width: 1 });
  pad(-42, 78, 40); pad(1422, 1542, 40); if (wall > 0.995) pad(506 - far, 994 + far, h); else { pad(506 - far, 506 + near, h); pad(994 - near, 994 + far, h); }
  g.rect(-14, 0, WIDE + 28, 22, { fill: shade(look.stone, -0.03), stroke: look.edge, width: 1 });
}
