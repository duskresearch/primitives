// A row of paper lanterns photographed at night, and the same lanterns from the side, with light from each traced through the lens to
// the film. In the photo every point is drawn as the disc that a lens of that width would make of it.
import { add, clamp, lerp, phase, rad, range, smooth, sub, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { lens, lensAt, light, ray, screen, screenAt, trace } from "./parts.mjs";
import { F, HANDLE, MAX, RED, YELLOW, camera, discOf, hangs, iris12, lantern, paper, photo, rope, size } from "./_depth-of-field.mjs";

// The view from the side hangs below the photo. spots: one point on the red, the yellow and the green lantern, measured from the lens
// along its axis. On a phone the camera tilts up at lanterns that hang closer. The film stands where the light from yellow comes together.
const DOWN = 420, bench = (f, film, a, R, tilt, spots) => ({ R, tilt, L: lensAt({ at: [0, 0], f, half: 36 }), film, a, spots, card: screenAt({ a: [film, -48], b: [film, 48], wide: 78, side: -1, near: 0.5 }), cones: new Map() });
const WIDE = bench(120, 159, 34, 41, 0, [[-320, -60], [-520, 0], [-1000, 144]]), TALL = bench(100, 156, 32, 34, rad(52), [[-205, -48], [-300, 0], [-600, 110]]);
const coneOf = (B, i, a) => { const k = `${i},${a.toFixed(2)}`, m = B.cones; if (!m.has(k)) { if (m.size > 400) m.clear(); m.set(k, range(15, (j) => trace(B.spots[i], sub([B.L.faces[0].point?.(0)?.[0] ?? -8, lerp(-a, a, j / 14)], B.spots[i]), [B.L.faces], { far: 330 }))); } return m.get(k); };
const out = (B, p) => add(turn(p, B.tilt), [0, DOWN]);
const cross = (p, x) => { const [a, b] = p.slice(-2); return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
const onFilm = (paths, film) => { const y = paths.map((p) => cross(p, film)), lo = Math.min(...y), hi = Math.max(...y); return { y: (lo + hi) / 2, r: (hi - lo) / 2 }; };
const tipOf = (paths) => { const [p, q] = [paths[0], paths.at(-1)].map((r) => r.slice(-2)), m = (r) => (r[1][1] - r[0][1]) / (r[1][0] - r[0][0]), x = (q[0][1] - p[0][1] + m(p) * p[0][0] - m(q) * q[0][0]) / (m(p) - m(q)); return [x, p[0][1] + m(p) * (x - p[0][0])]; };
const stopAt = (B, paths) => paths.map((p) => Object.assign([...p.slice(0, -1), [B.film, cross(p, B.film)]].map((q) => out(B, q)), { index: p.index, on: p.on, face: p.face, end: "screen" }));

/** How far the sharp part reaches: as far as a point's disc stays under 2 units, too small to notice in this photo. */
const sharp = (s) => { const k = (2000 * 2) / (F * s.hole), far = 1 / s.focus - k; const m = (z) => z.toFixed(z < 2 ? 2 : 1); return `and things look sharp from ${m(1 / (1 / s.focus + k))} meters ${far > 0.02 ? `to ${m(1 / far)}` : "to the far hills"}`; };

export default {
  ask: "Why is one thing in a photo sharp and the rest a blur?",
  live: true, still: 1,
  opening: { hole: MAX, focus: YELLOW, red: 0, yellow: 0, green: 0, discs: 0, grip: 0, dusk: 0, photo: 1 },
  frame: [-250, -170, 500, 320], tall: [-46, -190, 268, 340],
  title: { set: { dusk: 1 }, frame: [-176, -132, 330, 216], tall: [-30, -150, 236, 260] },
  beats: [
    { say: "The yellow lantern is sharp, down to the moth. The red one is nearer, the others are farther, and all of them have gone soft.", at: "bl", set: {}, frame: [-250, -150, 540, 330], tall: [-60, -190, 268, 340] },
    { say: "Here are two of them from the side, not to scale. Light from one point on the yellow lantern spreads out, fills the lens, and comes back together on the film.", at: "bl", set: { photo: 0, yellow: 1 }, frame: [-600, DOWN - 222, 850, 450], tall: [-222, DOWN - 316, 430, 570] },
    { say: "The red lantern is close, so its light reaches the lens still spreading fast. It needs more room to come together, and the film is in the way.", at: "bl", set: { photo: 0, red: 1 }, frame: [-430, DOWN - 210, 690, 430], tall: [-190, DOWN - 260, 396, 510] },
    { say: "Light from the green lantern comes from far off and hardly spreads. It comes together too soon, and is spreading again when it meets the film.", at: "tl", set: { photo: 0, green: 1 }, frame: [-1090, DOWN - 340, 1330, 700], tall: [-500, DOWN - 560, 710, 800] },
    { say: "So the film cuts one cone at its tip and the others across their width. Each point of yellow light lands as a point. Each point of red or green light lands as a disc.", at: "r", set: { photo: 0, red: 1, yellow: 1, green: 1, discs: 1 }, frame: [92, DOWN - 60, 134, 120], tall: [36, DOWN + 40, 118, 154] },
    { say: "Behind the lens sits a ring of leaves with a hole in the middle. Close it down and it trims the outside of every cone. The tips stay where they were, but the cones are thin.", at: "bl", set: { photo: 0, red: 1, yellow: 1, green: 1, discs: 1, hole: 9 }, frame: [-150, DOWN - 150, 420, 300], tall: [-70, DOWN - 150, 290, 340] },
    { say: "Thin cones leave small discs. When a disc is too small for your eye to notice, it passes for a point.", at: "r", set: { photo: 0, red: 1, yellow: 1, green: 1, discs: 1, hole: 5 }, frame: [92, DOWN - 60, 134, 120], tall: [36, DOWN + 40, 118, 154] },
    { say: "Close the hole down,\nand every lantern looks sharp.", size: "l", at: "br", set: { hole: 4 }, frame: [-250, -150, 540, 330], tall: [-60, -190, 268, 340] },
    { say: "Open it partway and the discs grow, fastest for whatever hangs far from the yellow lantern. The depth of field is how far you can go before you notice them.", at: "bl", set: { hole: 15 }, frame: [-215, -140, 470, 290], tall: [-46, -140, 214, 270] },
  ],
  play: { say: "Slide the frame until the red lantern is sharp and the moth is not. Then drag the edge of the round light until both are sharp.", at: "bl", set: { hole: 40, grip: 1 }, frame: [-250, -150, 540, 330], tall: [-150, -200, 420, 420] },
  handles: [
    { key: "hole", min: 2, max: MAX, label: "Width of the hole in the lens, in millimeters", value: (s) => `The hole is ${Math.round(s.hole)} millimeters wide, ${sharp(s)}`, from: 10, at: (s) => add([HANDLE.x, HANDLE.y], [0.94 * discOf(HANDLE.z, s.focus, s.hole), 0.34 * discOf(HANDLE.z, s.focus, s.hole)]) },
    { key: "focus", min: RED, max: 5.6, label: "Distance the lens is set for, in meters", value: (s) => { const on = [[RED, "the red lantern"], [YELLOW, "the yellow lantern"], [2.3, "the first green lantern"], [3.6, "the orange lantern"], [5.6, "the second green lantern"]].find(([z]) => Math.abs(1 / z - 1 / s.focus) < 0.03); return `The lens is set for ${s.focus.toFixed(1)} meters${on ? `, ${on[1]}` : ""}, ${sharp(s)}`; }, from: 10, at: (s) => hangs(s.focus) },
  ],
  draw(g, s, env) {
    const { look, t, tall } = env, here = phase(1 - s.photo, 0.1, 0.5), dark = 1 - phase(s.photo, 0.08, 0.5);
    if (s.photo > 0) {
      photo(g, look, s.focus, s.hole, t); if (s.grip > 0) grips(g, look, s);
      // evening behind the title
      if (s.dusk > 0 && !tall) g.circle([-200, 460], 400, { fill: g.radial([-200, 460], 400, [[0, look.ground], [0.7, alpha(look.ground, 0.92)], [0.84, alpha(look.ground, 0.62)], [0.93, alpha(look.ground, 0.24)], [1, alpha(look.ground, 0)]]), alpha: s.dusk });
      if (dark > 0) g.rect(-1500, -420, 3000, 900, { fill: look.ground, alpha: dark });
    }
    if (here > 0) g.with({ alpha: here }, () => side(g, look, s, tall ? TALL : WIDE));
  },
  notes: {
    answer: "A lens brings light from one distance to a point on the film. Light from nearer or farther comes together behind or in front of it, so each point lands as a small disc, and overlapping discs make a blur. A smaller opening thins the cones of light, the discs shrink, and more of the scene looks sharp.",
    meet: [
      ["Squinting", "When you squint, you trim the cones of light on their way into your eye. The discs shrink, and a blurry sign gets easier to read."],
      ["Phone cameras", "The hole in a phone's lens is only a few millimeters wide, so nearly everything is sharp. The soft background in a phone portrait is worked out by software."],
      ["Shapes in the blur", "Each disc has the shape of the hole in the lens. Six straight leaves give six-sided lights."],
      ["Toy towns", "Up close, only a thin slice is ever sharp. Blur the top and bottom of a photo of a real street, and it looks like a model."],
    ],
    number: ["4.5 cm", "How deep the sharp part of a portrait is, from 2 meters away, with an 85 millimeter lens wide open at f/1.4. Closed down to f/16, the same lens keeps about half a meter sharp."],
    wrong: ["Everything inside the depth of field is in focus.", "A lens is in focus at one distance only. Everything else is a little blurred, and the blur grows the farther you go. The depth of field is how far you get before you notice."],
    about: { name: "Depth of field", wiki: "https://en.wikipedia.org/wiki/Depth_of_field" }, see: ["photography/exposure-triangle", "cinema/rack-focus", "optics/focus", "optics/iris-diaphragm"],
  },
};

function grips(g, look, s) {
  const r = discOf(HANDLE.z, s.focus, s.hole), c = [HANDLE.x, HANDLE.y], R = size(s.focus) * 1.32, m = hangs(s.focus), k = R * 0.34;
  g.with({ alpha: s.grip }, () => {
    g.line([...iris12(c, r, s.hole / MAX), iris12(c, r, s.hole / MAX)[0]], { stroke: look.ink, width: 2 });
    g.line([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [[m[0] + x * (R - k), m[1] + y * R], [m[0] + x * R, m[1] + y * R], [m[0] + x * R, m[1] + y * (R - k)]]), { stroke: look.ink, width: 2.2 });
  });
}

/** What the camera stands on: a small brass table screwed to its underside, a ball that lets it lean, and a post with three legs. */
function tripod(g, look, B, rig) {
  const x = 60 + (B.film - 4) / 2, c = out(B, [x, 124]), pen = { stroke: look.edge, width: 1.1 }, metal = (color, r) => g.linear([c[0] - r, 0], [c[0] + r, 0], [[0, shade(color, -0.12)], [0.3, shade(color, 0.22)], [0.62, shade(color, -0.2)], [1, shade(color, -0.55)]]), low = c[1] + 1400;
  const leg = (dx, r) => g.poly([[c[0] - r, c[1] + 86], [c[0] + r, c[1] + 86], [c[0] + dx * 1400 + r * 0.7, low], [c[0] + dx * 1400 - r * 0.7, low]], { fill: metal(look.iron, r + 3), ...pen });
  leg(-0.34, 6); leg(0.34, 6); leg(0, 6); g.rect(c[0] - 6, c[1] + 10, 12, 60, { fill: metal(look.silver, 6), ...pen });
  g.poly([[c[0] - 11, c[1] + 62], [c[0] + 11, c[1] + 62], [c[0] + 17, c[1] + 76], [c[0] + 17, c[1] + 94], [c[0] - 17, c[1] + 94], [c[0] - 17, c[1] + 76]], { fill: metal(look.iron, 17), ...pen });
  g.circle(c, 15, { fill: g.radial(c, 15, [[0, shade(look.silver, 0.2)], [0.6, shade(look.silver, -0.3)], [1, shade(look.silver, -0.6)]], [c[0] - 5, c[1] - 5]), ...pen });
  g.rect(c[0] - 16, c[1] + 3, 32, 14, { fill: metal(look.brass, 16), ...pen }).line(range(6, (i) => [[c[0] - 11 + i * 4.4, c[1] + 4.5], [c[0] - 11 + i * 4.4, c[1] + 15.5]]), { stroke: look.edge, width: 0.8, alpha: 0.6 });
  rig(() => g.rect(x - 30, 100, 60, 11, { fill: g.linear([0, 100], [0, 111], [[0, shade(look.brass, 0.1)], [1, shade(look.brass, -0.35)]]), ...pen }));
}

function side(g, look, s, B) {
  const { L, film, R } = B, a = lerp(2, B.a, clamp((s.hole - 2) / (MAX - 2))), on = [s.red, s.yellow, s.green], colors = [look.enamel, look.light, look.glass], rig = (fn) => g.with({ at: [0, DOWN], rot: B.tilt }, fn);
  const at = B.spots.map((p) => out(B, p)), [red, , green] = at.map((p) => add(p, [0, -1.5 * R])), d = sub(green, red);
  // the rope: straight, and over the top of a level camera, or sagging in front of a tilted one
  g.line(B.tilt ? through([add(green, d, 0.8), green, red, add(red, [110, 38]), add(red, [240, 32]), add(red, [390, -40]), add(red, [620, -240])], 10) : [add(green, d, 1), add(red, d, -1.8)], { stroke: mix(look.brass, look.edge, 0.2), width: 2 });
  tripod(g, look, B, rig);
  rig(() => { camera(g, look, film, a + 1, "back"); lens(g, look, L, { part: "back", mount: 0 }); });
  rig(() => screen(g, look, B.card, { thick: 5, show: () => { if (s.discs > 0) for (const i of [0, 2, 1]) { const d = onFilm(coneOf(B, i, a), film), r = Math.max(d.r, 0.7); g.glow([0, d.y], r + 7, colors[i], 0.7 * s.discs * on[i]); g.poly(iris12([0, d.y], r, s.hole / MAX), { fill: mix(colors[i], look.ink, i === 1 ? 0.5 : 0.12), stroke: look.edge, width: 1, alpha: s.discs * on[i] }); } } }));
  for (const i of [2, 1, 0]) { // from the farthest to the nearest, so a lantern hangs in front of light that passes behind it
    lantern(g, look, { at: at[i], R, color: paper(look, i), i, t: 0, glow: 0.35 + 0.65 * on[i] }); if (on[i] <= 0) continue;
    const paths = coneOf(B, i, a), tip = tipOf(paths);
    light(g, look, stopAt(B, paths), { color: colors[i], strength: 1.05 * on[i], lines: 0.5 });
    if (i === 0) g.line([paths[0], paths.at(-1)].map((p) => [out(B, [film, cross(p, film)]), out(B, tip)]), { stroke: colors[0], width: 1.6, dash: [4, 5], alpha: 0.85 * on[0] });
    g.glow(at[i], 26, look.ink, 0.9 * on[i]).circle(at[i], 5, { fill: mix(colors[i], look.ink, 0.6), stroke: look.edge, width: 1, alpha: on[i] });
  }
  rig(() => { lens(g, look, L, { part: "front", mount: 0 }); camera(g, look, film, a + 1, "front"); });
}
