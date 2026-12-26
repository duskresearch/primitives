// A dark room by a harbor. A bedsheet hangs across it, seen from behind, and the light from outside comes in through one hole in the
// shutter. Every ray is a straight line in space from the harbor through the hole to the sheet.
import { clamp, lerp, range, smooth } from "../../engine/math.mjs";
import { alpha, mix } from "../../engine/color.mjs";
import { DOOR, GAP, HOLE, LAMP, SHEET, SHIP, camera, cat, harbor, lands, room, sheet, soften, tint, view } from "./_pinhole-camera.mjs";

const DIRS = range(34, (i) => { const z = 1 - (2 * (i + 0.5)) / 34, r = Math.sqrt(1 - z * z), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a), z]; }).filter(([x, , z]) => x > -0.25 && z > -0.72);
const DOTS = range(24 * 34, (i) => [(((i % 34) + 0.5) / 34 - 0.5) * SHEET.w, (Math.floor(i / 34) + 0.5) * 10 - 112]); // spots on the sheet, from the height of the hole
const away = (a, k = 0) => [[-GAP, 150 - GAP], [GAP, 150 - GAP], [GAP, 150 + GAP], [-GAP, 150 + GAP]].map(([y, z]) => (k ? lands(a, k, [0, y, z]) : [0, y, z])); // the corners of the window, or where light from a passes them to

const TOWER = 402; // how high the lighthouse stands, in centimeters

export default {
  ask: "How can a hole make a picture without a lens?",
  live: true, still: 0.5,
  opening: { yaw: -90, pitch: 8, hole: 0.7, open: 0, cut: 0, far: 300, boat: -260, pic: 1, out: 0, star: 0, flood: 0, two: 0, spots: 0, dusk: 0 }, // dusk: on the first screen the front of the floor sinks into the dark, under the title,
  frame: [-300, -330, 600, 420], tall: [-190, -300, 380, 420],
  title: { set: { dusk: 1 }, frame: [-320, -262, 650, 406], room: [0, 0, 1, 1], tall: [-112, -292, 236, 372] },
  beats: [
    { say: "It is bright day outside and dark in here. A bedsheet hangs across the room, and on it is the harbor, upside down.", at: "bl", set: {}, frame: [-322, -330, 665, 420], tall: [-135, -300, 270, 405] },
    { say: "Nothing in the room is switched on. A shutter covers the window, and the shutter has one small hole in it.", at: "tl", set: { yaw: -38, pitch: 14 }, frame: [-262, -395, 840, 550], tall: [-190, -360, 540, 720] },
    { say: "Outside, daylight bounces off the lighthouse. From every point on it, light leaves in every direction. Here is the light from one point near the top.", at: "bl", set: { yaw: -35, pitch: 14, out: 1, star: 1 }, frame: [-1420, -900, 2040, 1260], tall: [-500, -960, 1000, 1300] },
    { say: "Swing the shutter open, and the picture drowns in light.", size: "l", at: "bl", set: { yaw: -35, pitch: 14, out: 1, open: 1, flood: 1 }, frame: [-900, -760, 1500, 1000], tall: [-480, -940, 1000, 1280] },
    { say: "Light from the top was spread over half the sheet, and light from the door had piled up on the same places. Shut the shutter, and one thin ray from each finds the hole.", at: "bl", set: { yaw: -30, pitch: 12, out: 1, two: 1, pic: 0.3 }, frame: [-900, -760, 1500, 1000], tall: [-450, -930, 1000, 1270] },
    { say: "Light travels straight, so the two cross in the hole. Light coming down from the top keeps going down. Light coming up from the door keeps going up.", at: "bl", set: { yaw: -24, pitch: 7, out: 1, two: 1, cut: 1, pic: 0.3 }, frame: [-37, -176, 70, 46], tall: [-22, -178, 42, 54] },
    { say: "So the top lands low and the door lands high. Every point outside gets one spot of its own, and the spots make the picture.", at: "tl", set: { yaw: -34, pitch: 13, spots: 1, pic: 0 }, frame: [-94, -372, 540, 397], tall: [-50, -350, 390, 550] },
    { say: "Make the hole wider and each spot grows. More light gets in, so the picture is brighter, but the spots overlap and it turns soft.", at: "tl", set: { yaw: -50, pitch: 12, hole: 5 }, frame: [-150, -350, 600, 394], tall: [-150, -345, 440, 650] },
    { say: "A small hole adds nothing to the light. It keeps out every ray that would land in the wrong place, and what is left is the picture.", at: "bl", set: { yaw: -90, pitch: 8 }, frame: [-222, -262, 470, 330], tall: [-135, -300, 270, 405] },
  ],
  play: { say: "Sail the boat until the lighthouse hides it on the sheet. Then slide the sheet to make the picture as big as it will go.", at: "bl", set: { yaw: -60, pitch: 20, out: 1 }, frame: [-1080, -930, 1600, 1100], tall: [-730, -1090, 1200, 1360] },
  handles: [
    { key: "boat", min: -500, max: 560, label: "Where the boat is, in centimeters from the middle", value: (s) => { const on = (p) => lands(p, s.far)[1], ship = on([SHIP, s.boat, 40]), gap = Math.abs(ship - on(LAMP)), side = (v) => (v < 0 ? "left" : "right"); return Math.abs(s.boat) < 5 ? "The boat is in the middle, and so is its picture" : `The boat is ${(Math.abs(s.boat) / 100).toFixed(1)} meters to the ${side(s.boat)}, and its picture is ${Math.round(Math.abs(ship))} centimeters to the ${side(ship)}${gap < 0.05 * s.far ? ", behind the lighthouse" : ""}`; }, from: 10, at: (s, env) => camera({ look: env.look }, s, env.tall).p([SHIP, s.boat, 40]) },
    { key: "far", min: 130, max: 440, label: "Distance from the hole to the sheet, in centimeters", value: (s) => `The sheet is ${(s.far / 100).toFixed(1)} meters from the hole, and the lighthouse on it is ${Math.round((TOWER * s.far) / -LAMP[0])} centimeters tall`, from: 10, at: (s, env) => camera({ look: env.look }, s, env.tall).p([s.far, -SHEET.w / 2 + 6, SHEET.top]) },
  ],
  draw(g, s, env) {
    const { look, t, tall } = env, w = camera(g, s, tall), p = w.p, h = p(HOLE), far = s.far, near = smooth((s.cut - 0.3) / 0.45), ends = [[LAMP, look.light], [DOOR, look.enamel]];
    const beam = (a, b, c, k, wide = 2.6) => g.line([a, b], { stroke: c, width: wide * 3, alpha: 0.16 * k, blend: "screen" }).line([a, b], { stroke: mix(c, look.ink, 0.25), width: wide, alpha: k });
    if (s.out > 0) g.with({ alpha: smooth(s.out) }, () => harbor(g, w, look, s.boat, t));

    // ---- light on its way to the window
    if (s.star > 0) {
      for (const d of DIRS) { const e = p(LAMP.map((v, i) => v + d[i] * 620 * s.star)); g.line([p(LAMP), e], { stroke: g.linear(p(LAMP), e, [[0, mix(look.light, look.ink, 0.4)], [1, alpha(look.light, 0)]]), width: 2.2, blend: "screen" }); }
      beam(p(LAMP), h, look.light, s.star); g.glow(p(LAMP), 90, look.light, 0.9 * s.star);
    }
    if (s.flood > 0) for (const [a, c] of ends) for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) { const q = away(a).map(p); g.poly([p(a), q[i], q[j]], { fill: c, alpha: 0.13 * s.flood, blend: "screen" }); }
    if (s.two > 0) for (const [a, c] of ends) { if (near < 1) beam(p(a), h, c, s.two * (1 - near)); g.glow(p(a), 46, c, 0.9 * s.two).circle(p(a), 7, { fill: mix(c, look.ink, 0.35), stroke: look.edge, width: 1, alpha: s.two }); }

    if (s.cut > 0) g.with({ alpha: smooth(s.cut * 2 - 1) }, () => g.rect(-90, -260, 90, 220, { fill: g.linear([-60, 0], [0, 0], [[0, alpha(look.glass, 0.1)], [1, alpha(mix(look.glass, look.light, 0.3), 0.4)]]) }));
    room(g, w, look, { hole: s.hole, open: s.open, cut: s.cut, day: clamp(0.35 + 0.1 * s.hole + s.open) });

    // ---- light in the room
    if (s.flood > 0) for (const [a, c] of ends) { const q = away(a), r = away(a, far), o = { fill: g.linear(p(q[0]), p(r[2]), [[0, alpha(c, 0.3)], [1, alpha(c, 0.12)]]), alpha: s.flood, blend: "screen" }, down = (i) => { const k = clamp(q[i][2] / (q[i][2] - r[i][2] || 1)); return r[i][2] < 0 ? [q[i].map((v, n) => lerp(v, r[i][n], k)), [far, r[i][1], 0]] : [r[i]]; };
      for (const l of [[q[0], q[3], r[3], ...down(0).reverse()], [q[1], q[2], r[2], ...down(1).reverse()], [q[2], q[3], r[3], r[2]], [q[0], q[1], down(1)[0], down(0)[0]], ...(r[0][2] < 0 ? [[...down(0), ...down(1).reverse()]] : [])]) g.poly(l.map(p), o); }
    if (s.two > 0) for (const [a, c] of ends) {
      if (near < 1) beam(h, p(lands(a, far)), c, s.two * (1 - near));
      if (near > 0) { const up = lands(a, far, [0, 0, 150 + s.hole]), lo = lands(a, far, [0, 0, 150 - s.hole]), A = [a[0], a[1], a[2]], half = (q) => range(2, (k) => { const m = k ? -700 : 0; return [m, q[1] + ((A[1] - q[1]) * -m) / -A[0] * 1, q[2] + ((A[2] - q[2]) * -m) / -A[0]]; }), U = [0, 0, 150 + s.hole], D = [0, 0, 150 - s.hole];
        g.poly([half(U)[1], U, up, lo, D, half(D)[1]].map(p), { fill: c, alpha: 0.5 * s.two * near, blend: "screen" }); g.line([[half(U)[1], U, up], [half(D)[1], D, lo]].map((l) => l.map(p)), { stroke: mix(c, look.ink, 0.4), width: 1.6, alpha: 0.9 * s.two * near }); }
    }
    const dots = s.spots > 0 ? DOTS.map(([x, v]) => [x, v, tint(look, (-x * 300) / far, (-v * 300) / far, s.boat)]) : [];
    for (const [i, [x, v, c]] of dots.entries()) if (i % 2) { g.line([h, p([far, x, 150 - v])], { stroke: c, width: 1.6, alpha: 0.55 * s.spots }); }

    // ---- the sheet, and what lands on it
    const b = Math.log2(s.hole / 0.7) / 2.9;
    if (s.cut < 0.6) g.with({ alpha: 1 - smooth(s.cut / 0.6) }, () => sheet(g, w, look, far, () => {
      const a = s.pic * (1 - smooth(s.open * 3)), soft = smooth((s.hole - 0.7) / 1.6), px = g.px, paint = (c) => g.with({ rot: Math.PI }, () => view(g, look, far, s.boat, c));
      if (a > 0 && soft < 1) { g.px = px * 1e-4; g.with({ alpha: a }, () => paint(t)); g.px = px; } // light has no pen lines
      if (a * soft > 0) g.with({ alpha: a * soft }, () => soften(g, s.hole * (1 + far / 900), () => paint(null), s.spots > 0 ? 8 : 12));
      g.rect(-200, -150, 400, 300, { fill: g.radial([0, 0], 230, [[0, alpha(look.ground, 0.02)], [0.6, alpha(look.ground, 0.08)], [1, alpha(look.ground, 0.42)]]) });
      if (b > 0) g.rect(-200, -150, 400, 300, { fill: look.light, alpha: 0.2 * b, blend: "screen" });
      if (s.open > 0) g.rect(-200, -150, 400, 300, { fill: mix(look.bone, look.light, 0.4), alpha: 0.72 * smooth(s.open * 1.6) });
      if (s.flood > 0) for (const [a, c] of ends) g.poly(away(a, far).map(([, y, z]) => [y, 150 - z]), { fill: c, alpha: 0.34 * s.flood, stroke: mix(c, look.edge, 0.3), width: 1.6 });
      for (const [x, v, c] of dots) g.circle([x, v], lerp(1.5, 4.6, s.spots), { fill: c, alpha: s.spots });
      if (s.two > 0) for (const [a, c] of ends) { const e = lands(a, far), q = [e[1], 150 - e[2]]; g.glow(q, 26, c, 0.9 * s.two).circle(q, 4.5, { fill: mix(c, look.ink, 0.35), stroke: look.edge, width: 1, alpha: s.two }); }
    }, t));
    g.glow(p([far, 0, 130]), 330, mix(look.light, look.glass, 0.5), 0.2 * (s.pic + s.spots) * (1 - s.cut));
    if (s.cut < 1) g.with({ alpha: 1 - s.cut }, () => {
      if (s.dusk > 0) g.rect(-900, 20, 1800, 500, { fill: g.linear([0, 20], [0, 58], [[0, alpha(look.ground, 0)], [1, look.ground]]), alpha: s.dusk });
      cat(g, look, p([500, tall ? 78 : 150, 0]), t);
    });
  },
  notes: {
    answer: "Every point outside sends light in all directions. A small hole lets through one thin ray from each point and stops the rest. Light travels straight, so each ray lands on a spot of its own, and the spots add up to a picture. The rays cross in the hole, which is why the picture is upside down.",
    meet: [
      ["Under a tree", "Gaps between leaves work as pinholes. The round spots of light on the ground are pictures of the Sun, and during an eclipse they turn into crescents."],
      ["The word camera", "It is Latin for room. For hundreds of years a camera obscura, a dark room, was a real room that people sat in, and painters used it to trace the view."],
      ["A nautilus", "Its eye has no lens. A small hole in front forms the picture, and sea water fills the inside."],
      ["Drink cans", "With a pinhole and a sheet of photographic paper inside, a can left outdoors for six months records the path of the Sun on every clear day."],
    ],
    number: ["0.6 mm", "About the best hole for a shoebox 20 centimeters deep. In a wider hole the spots overlap. In a much narrower one the light itself fans out as it squeezes through, and the picture softens again."],
    wrong: ["A wider hole makes a better picture, because it lets in more light.", "It makes a brighter one. But each point then paints a wider spot, neighboring spots overlap, and the picture turns soft. With the window wide open there is no picture left."],
    about: { name: "Pinhole camera", wiki: "https://en.wikipedia.org/wiki/Pinhole_camera" }, see: ["photography/exposure-triangle", "animals/compound-eye", "optics/iris-diaphragm", "design/vanishing-point"],
  },
};
