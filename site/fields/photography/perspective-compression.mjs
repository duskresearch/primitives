import { TAU, clamp, hash, lerp, range, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { PLACE, frame, lighthouse, nest, pencil, photo, print, shot, walker } from "./parts.mjs";

// The friend stands still at FRIEND. The camera backs away from her along one straight line, d meters off, and every picture is worked out from there.
// A lens of 4d millimeters keeps her 4 mm to the meter, so she is always the same size on the film. Pictures are 24 by 36, held upright, and printed four times as large.
const FRIEND = PLACE.person, [LX, , LZ] = PLACE.base, FAR = LZ - FRIEND, PX = PLACE.jetty(FRIEND) - 0.1, SLOPE = 0.1, NEAR = 6, BACK = 33, WIDE = 24, LONG = 4 * BACK;
const RISE = 10, LEFT = 5, U = 4, SHORE = 5;
const done = new WeakMap();
/** The picture from d meters away. The stones on the shore stay where the shore is, at the start of the jetty. */
function from(look, d) {
  const cx = PX - SLOPE * d, cz = FRIEND - d, S = shot(look, { f: 4 * d, at: [cx, PLACE.eye, cz], pan: 0, rise: 0, wide: 170 }); let T = done.get(S); if (T) return T;
  const layers = S.layers.filter((l) => l.p.length !== 243);
  if (SHORE - cz > 0.5) {
    const p = range(161, (i) => { const x = lerp(-60, 60, i / 160), z = SHORE + 0.8 * wobble(x * 0.7, 2) - cz, y = 1.15 + 0.35 * wobble(x * 0.5, 3) + 0.18 * wobble(x * 1.7, 4) + 0.08 * wobble(x * 5, 6); return [(4 * d * (x - cx)) / Math.max(0.4, z), (-4 * d * (y - PLACE.eye)) / Math.max(0.4, z)]; });
    const top = Math.min(...p.map((q) => q[1])), wet = mix(look.edge, look.sea, 0.2); layers.push({ p: [...p, [400, 400], [-400, 400]], c: null, a: 1, b: [-400, top, 400, 400], lin: [[0, top], [0, top + 40], [[0, mix(wet, look.dusk, 0.16)], [1, look.edge]]] });
  }
  T = { ...S, layers }; done.set(S, T); return T;
}
/** Which part of that picture a lens of f millimeters takes: always the same picture, cut smaller. */
const cropOf = (d, f) => { const k = (4 * d) / f; return [(LEFT + SLOPE * f - 12) * k, (-RISE - 18) * k, 24 * k, 36 * k]; };
const tower = (d, f) => ({ x: -LEFT + (f * (LX - PX - SLOPE * FAR)) / (FAR + d), top: RISE - (f * (35.1 - PLACE.eye)) / (FAR + d), foot: RISE - (f * (5 - PLACE.eye)) / (FAR + d) });

// Where the side view lies on the page: [x, y] of the friend's place at the water line, and the size of a meter.
const side = (s, tall) => (tall ? [lerp(0, 48, s.near), lerp(185 + 110 * (1 - s.up), 124, s.near), lerp(1, 2.55, s.near)] : [lerp(0, -80, s.near), lerp(150, 62, s.near), lerp(1, 4, s.near)]);
const box = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];

export default {
  ask: "Why does a far lighthouse loom so large behind a person in some photographs?",
  opening: { d: NEAR, f: WIDE, x: 0, y: 0, tilt: 0, other: -50, up: 1, marks: 0, cut: 0, near: 0, sight: 0, long: 0, text: 1 },
  title: { set: { d: BACK, f: LONG, x: 48, y: -4, tilt: 2, other: -46, up: 0 }, frame: box(206, 162, 1, 0), tall: box(178, 236, -1, 1), at: "bl", room: [0.4, 0.06, 0.97, 0.97] },
  beats: [
    { say: "A friend in a red coat waits on a jetty. From 6\u00a0meters away, the lighthouse behind her comes out small.", set: { marks: 1 }, frame: box(118, 182, 0, -4), tall: box(116, 164), at: "r" },
    { say: "Now walk back along the jetty and onto the rocks, until she is 33\u00a0meters away. That is more than five times as far as before.", set: { d: BACK, sight: 1 }, frame: box(43, 20, -15.6, 146), tall: box(39, 40, -16.4, 182), at: "tl" },
    { say: "For the lighthouse, the same walk only turns 125\u00a0meters into\u00a0152.", set: { d: BACK, sight: 1, long: 1 }, frame: box(178, 78, 43, 135), tall: box(172, 130, 43, 165), at: "tl" },
    { say: "She shrinks to less than a fifth. The lighthouse shrinks only a little.", size: "l", set: { d: BACK, marks: 1 }, frame: box(118, 182, 0, -4), tall: box(116, 164), at: "l" },
    { say: "Next, put on a longer lens. It takes this small piece of the picture and enlarges everything in it by the same amount.", set: { d: BACK, cut: 1 }, frame: box(29, 33, -4 * 4.09, 4 * 8.18), tall: box(23, 34, -4 * 4.09, 4 * 8.18), at: "r" },
    { say: "Walking back shrank her far more than the lighthouse, and then the lens enlarged both alike. She is her first size again, beside a lighthouse four and a half times as large.", set: { d: BACK, f: LONG, x: 51, y: -4, other: -51, up: 0 }, frame: box(214, 168), tall: box(178, 236, -1, 1), at: "l" },
  ],
  play: { say: "Walk the photographer back until the lighthouse no longer fits in the picture. The lens keeps your friend the same size.", set: { d: 20, f: 80, x: 0, y: 0, up: 1, near: 1, sight: 1 }, frame: box(300, 198, -90, -1), tall: box(126, 232, 0, 24), at: "tl", room: [0.02, 0.06, 0.98, 0.98] },
  handles: [{ key: "d", min: 5, max: 40, label: "Distance from the camera to the friend, in meters", from: 7, value: (s) => { const big = (30.1 / (FAR + s.d)) / (1.82 / s.d); return `${Math.round(s.d)} meters from her, with a lens of ${Math.round(4 * s.d)} mm. The lighthouse comes out ${big < 1.05 ? "no taller than she is" : `${big.toFixed(1)} times as tall as she does`}${s.d > 33.5 ? ", and its top no longer fits in the picture" : ""}`; }, at: (s, env) => { const [x, y, k] = side(s, env?.tall); return [x - k * s.d, y - k * 3.1]; } }],
  thumb: 0, strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const { look, view, tall, hands } = env, d = s.d, f = hands || s.near > 0.5 ? 4 * d : s.f, two = tall ? 1 - s.up : 0; // on a phone the pair hangs one above the other
    if (view[3] > side(s, tall)[1] - (tall ? 230 : 100)) scene(g, look, s, side(s, tall), view, tall);
    if (s.up < 0.99) g.with({ at: [s.other + 18 * two, 4 - 40 * two - 290 * s.up ** 0.65], rot: -0.035 * clamp(s.tilt / 2) }, () => picture(g, look, NEAR, WIDE, s));
    if (view[1] < 100) g.with({ at: [s.x - 20 * two, s.y + 38 * two - (tall ? 8 * s.near + 150 * s.long : 50 * s.long)], rot: (s.tilt * Math.PI) / 180 }, () => {
      picture(g, look, d, f, s);
      if (s.marks > 0 && s.cut < 0.3) g.with({ alpha: 1 - s.cut / 0.3 }, () => { const t = tower(NEAR, WIDE), m = (x, y0, y1, sd, u) => { const y = lerp(y0, y1, u); for (const l of [[[x + 3.4 * sd, y0], [x + 1.6 * sd, y0 - 0.15], [x - 0.3 * sd, y0 + 0.1]], [[x, y0 - 0.5], [x + 0.25, (y0 + y) / 2], [x, y]], ...(u > 0.98 ? [[[x + 3.4 * sd, y1 + 0.2], [x + 1.6 * sd, y1], [x - 0.3 * sd, y1 - 0.1]]] : [])]) pencil(g, look, l, { thick: 0.8, color: look.light }); }; if (s.marks > 0.02) m(U * (-LEFT - 1.9), U * (RISE - 0.8), U * (RISE + 6.4), 1, clamp(s.marks * 2)); m(U * (t.x + 1.7), U * t.top, U * (RISE - 0.9), -1, clamp(s.marks * 2 - 1)); });
      if (s.cut > 0) { const k = f / LONG, c = [LEFT * (k - 1) * U, RISE * (1 - k) * U], w = 24 * k * U, h = 36 * k * U, q = [[-48, -72], [48, -72], [48, 72], [-48, 72]], i = [[c[0] - w / 2, c[1] - h / 2], [c[0] - w / 2, c[1] + h / 2], [c[0] + w / 2, c[1] + h / 2], [c[0] + w / 2, c[1] - h / 2]]; g.poly([q, i], { fill: look.ground, alpha: 0.74 * s.cut, rule: "evenodd" }); frame(g, look, [i[0][0], i[0][1], w, h], { color: look.light, width: 1.6, alpha: s.cut }); }
    });
  },
  notes: {
    answer: "How large things look beside each other depends on how far away they are. Walk back from a person and she shrinks quickly, while a distant lighthouse hardly changes. A longer lens then enlarges both by the same amount. She returns to her first size, and the lighthouse now stands huge behind her. Photographers call this lens compression.",
    meet: [["The giant Moon", "Photographers stand a kilometer or more from a tower to make the Moon look huge behind it. The Moon stays half a degree wide, while the tower shrinks to match."], ["Hitchcock's Vertigo", "The camera moves and the lens zooms the opposite way. The stairs stay the same width while their depth stretches."], ["Selfies", "At arm's length your nose is much closer to the camera than your ears, so it comes out too large. Step back and zoom in, and it shrinks."], ["Crowded streets", "A long lens from far away stacks people into a wall, even when they stand meters apart."]],
    number: ["4.5\u00a0×", "How much larger the lighthouse comes out after walking from 6 meters to 33, with the person kept the same size."],
    wrong: ["Long lenses squash distance.", "Standing far away does. Cut the middle out of a wide picture taken from the same spot, and it matches the long lens."],
    about: { name: "Perspective distortion", wiki: "https://en.wikipedia.org/wiki/Perspective_distortion" }, see: ["photography/focal-length", "cinema/forced-perspective"],
  },
};

function picture(g, look, d, f, s) {
  print(g, look, { w: 24 * U, h: 36 * U, border: 7.5, draw: (g, b) => photo(g, look, from(look, d), b, { crop: cropOf(d, f) }) });
  const ink = mix(look.edge, look.dusk, 0.3), y = 18 * U + 4.1; g.type(`${Math.round(f)} mm lens`, [-12 * U, y], 4.3, { anchor: "start", fill: ink, italic: true, alpha: s.text }); g.type(`${Math.round(d)} meters away`, [12 * U, y], 4.3, { anchor: "end", fill: ink, italic: true, alpha: s.text });
}

/** The same place from the side, true to scale. The friend stands at 0, the lighthouse 119 meters to the right, the photographer d meters to the left. */
function scene(g, look, s, [X, Y, k], view, tall) {
  const w = space(g, { yaw: 0, pitch: 6, scale: k, at: [X, Y] }), [x0, , x1, y1] = view, d = s.d, hz = Y - 6.5 * k, wood = mix(look.dusk, look.edge, 0.5), rock = mix(look.edge, look.sea, 0.4), eye = [-d + 0.32, 0, PLACE.eye];
  // dusk behind, water below
  const up = tall ? lerp(215, 117, s.near) : lerp(84, 184, s.near); g.poly([[x0, hz - up], [x1, hz - up], [x1, hz], [x0, hz]], { fill: g.linear([0, hz], [0, hz - up], [[0, alpha(mix(look.dusk, look.light, 0.3), 0.62)], [0.25, alpha(look.dusk, 0.38)], [0.6, alpha(look.sea, 0.24)], [0.85, alpha(look.sea, 0.12)], [1, alpha(look.sea, 0)]]), alpha: s.sight });
  g.poly([[x0, hz], [x1, hz], [x1, Math.max(y1, hz + 1)], [x0, Math.max(y1, hz + 1)]], { fill: g.linear([0, hz], [0, hz + 34 * k], [[0, mix(look.sea, look.dusk, 0.5)], [0.2, mix(look.sea, look.ground, 0.4)], [1, look.ground]]) });
  const hill = (h, seed, c) => { const at = (x) => X + (-240 + 600 * x) * k; g.poly([[at(0), hz], ...range(121, (i) => [at(i / 120), hz - k * h * (0.55 + 0.4 * wobble(i * 0.13, seed) + 0.16 * wobble(i * 0.41, seed + 1))]), [at(1), hz]], { fill: c }); };
  hill(10, 31, mix(mix(look.dusk, look.ground, 0.45), look.light, 0.06)); hill(5, 37, mix(mix(look.dusk, look.sea, 0.45), look.ground, 0.42));
  const gl = []; for (let i = 0; i < 420; i++) { const u = hash(i, 5) ** 1.8, y = hz + (0.3 + 22 * u) * k, x = X + (-150 + 380 * hash(i, 6)) * k, l = (0.3 + 1.5 * hash(i, 7)) * (0.35 + u) * k, h = (0.03 + 0.09 * u) * k; gl.push([[x - l, y], [x - l * 0.3, y - h], [x + l * 0.5, y - h * 0.7], [x + l, y], [x + l * 0.2, y + h], [x - l * 0.5, y + h * 0.7]]); } g.poly(gl, { fill: look.light, alpha: 0.26 });
  // the lighthouse on its rock
  w.extrude({ shape: range(26, (i) => { const a = (i / 26) * TAU, q = 15 + 3.5 * wobble(i * 1.3, 4) + 2 * hash(i, 5); return [q * 1.3 * Math.cos(a), q * 0.6 * Math.sin(a)]; }), h: 2.2, taper: 0.86, at: [121, 5, -0.4], color: rock, layer: 0 }); lighthouse(w, look, { at: [119, 5, 5], beam: 0.8, aim: 187, layer: 1 });
  // the jetty, and the shore where it begins
  for (let x = -15; x < 108; x += 5.4) for (const y of [0.9, -0.9]) w.cylinder({ at: [x, y, -0.8], r: 0.17, h: 3.2, color: wood, n: 12, layer: y > 0 ? 2 : 6 });
  // each post doubled in the water, broken by the ripples
  w.paint([47, -1, -0.8], () => { for (let x = -15, i = 0; x < 108; x += 5.4, i++) { const [a, b] = w.p([x, -0.9, -0.8]); for (let j = 0; j < 6; j++) { const y = b + (0.02 + j * 0.34) * k, m = (0.17 + 0.03 * j) * k, o = 0.09 * k * Math.sin(i * 2 + j * 2.3) * (j / 3); g.ellipse([a + o, y + 0.12 * k], m, 0.13 * k, { fill: wood, alpha: 0.6 * (1 - j / 6.5) }); } g.line([[a - 0.42 * k, b + 0.05 * k], [a + 0.42 * k, b + 0.05 * k]], { stroke: look.light, thick: 0.05 * k, alpha: 0.4, cap: "round" }); } }, { layer: 5.8 });
  w.box({ at: [47, 0, 1.02], size: [128, 2.3, 0.28], color: mix(look.dusk, look.edge, 0.32), layer: 3 });
  if (k > 1.6) { const n = []; for (let x = -17; x < 111; x += 0.9) n.push([[x, -1.15, 1.02], [x, -1.15, 1.3]]); w.line(n, { stroke: look.edge, width: 0.8, alpha: 0.6, layer: 3.1 }); }
  const ropes = []; for (let x = -15; x < 106; x += 5.4) ropes.push(range(7, (i) => { const u = i / 6; return [x + 5.4 * u, -0.9, 2.3 - 1.6 * u * (1 - u)]; })); w.line(ropes, { stroke: wood, thick: 0.07, layer: 6.1 });
  w.paint([-40, 0, 1], () => {
    const h = (x) => 1.34 + 0.05 * wobble(x * 0.9, 8), edge = [[-15.2, 1.1], [-14.4, 0.7], [-13.7, 0.75], [-12.9, 0.1], [-11.6, -0.2], [-10.9, -0.75]], P = (x, z) => w.p([x, 0, z]), low = w.p([0, 0, -0.75])[1];
    const top = [...range(90, (i) => { const x = lerp(-170, -15.8, i / 89); return P(x, h(x)); }), ...edge.map(([x, z]) => P(x, z))];
    g.poly([...top.map(([x, y]) => [x, 2 * low - y]).reverse(), ...top.map(([x]) => [x, low])], { fill: g.linear([0, low], [0, low + 2.1 * k], [[0, alpha(look.edge, 0.55)], [1, alpha(look.edge, 0.06)]]) });
    g.poly([...top, [X - 170 * k, low]], { fill: g.linear([0, Y - 1.4 * k], [0, low], [[0, mix(rock, look.dusk, 0.32)], [0.5, rock], [1, mix(rock, look.edge, 0.6)]]), stroke: look.edge, width: 1 });
    for (let i = 0; i < 46; i++) { const x = -14.8 - i * 1.9 - hash(i, 41), a = 0.7 + 0.9 * hash(i, 42), z = 0.9 - 0.5 * hash(i, 43), c = i % 2 ? mix(rock, look.dusk, 0.42) : mix(rock, look.edge, 0.55); g.poly([P(x - a, z), P(x - a * 0.2, z + 0.28), P(x + a, z + 0.05), P(x + a * 0.5, z - 0.8), P(x - a * 0.5, z - 0.95)], { fill: c, alpha: 0.75 }); }
    g.line(top.slice(0, -2), { stroke: mix(rock, look.light, 0.4), width: 1.1 });
  }, { layer: 3.6 });
  // what the camera takes in: her, from head to foot, and the tower, from lamp to foot
  if (s.sight > 0) w.paint([0, -1, 3], () => {
    const e = w.p(eye), wedge = (a, b, k1) => { const A = w.p(a), B = w.p(b); g.poly([e, A, B], { fill: g.linear(e, A, [[0, alpha(look.light, 0.62 * k1)], [1, alpha(look.light, 0.16 * k1)]]), blend: "screen" }); g.line([[e, A], [e, B]], { stroke: look.light, width: 1.2, alpha: 0.75 * s.sight }); };
    wedge([119, 5, 35], [119, 5, 5], s.sight); wedge([0, 0, 3.12], [0, 0, 1.3], s.sight);
  }, { layer: 4 });
  walker(w, look, { at: [0, 0, 1.3], layer: 5 }); photographer(w, look, [-d, 0, 1.3], 1, 5.2);
  if (s.sight > 0 && s.near < 0.5) photographer(w, look, [-NEAR, 0, 1.3], 0.3 * s.sight * (1 - 2 * s.near) + 0.001, 4.9); // where they stood before
  w.done();
  if (s.sight > 0) {
    const z = -2.2, line = (z) => w.p([0, 0, z])[1], m = (x0, x1, y, t, a, sz = 16) => { if (a < 0.01) return; const p = X + x0 * k, q = X + x1 * k; g.arrow([p, y], [q, y], { both: true, stroke: look.paper, width: 1.5, head: 8, alpha: a }); g.label(t, [(p + q) / 2, y + 17 * g.px], { size: sz, bold: true, alpha: a }); }, one = s.sight * (1 - s.long);
    m(-d, 0, line(z), `${Math.round(d)} m`, one); if (s.near < 0.5) { m(-NEAR, 119, line(-3), "125 m", s.sight * s.long); m(-d, 119, line(-3) + 36 * g.px, "152 m", s.sight * s.long); }
  }
}

/** Someone in a dark blue coat with a red camera at the eye, looking right. */
function photographer(w, look, at, a, layer) {
  nest(w, at, (n) => {
    const coat = mix(look.sea, look.silver, 0.16), o = { alpha: a < 1 ? a : undefined };
    for (const y of [-0.11, 0.11]) n.cylinder({ at: [0, y, 0], r: 0.085, h: 0.62, color: mix(look.edge, look.sea, 0.3), n: 16, layer: 1, ...o });
    n.lathe({ profile: [[0.31, 0.44], [0.26, 0.9], [0.27, 1.28], [0.2, 1.44], [0.09, 1.5]], color: coat, n: 30, layer: 2, ...o }); n.sphere({ at: [0.02, 0, 1.63], r: 0.12, color: mix(look.brass, look.light, 0.35), layer: 3, ...o }); n.lathe({ profile: [[0.135, 1.65], [0.125, 1.74], [0.06, 1.81], [0.01, 1.82]], color: mix(look.edge, look.dusk, 0.5), n: 20, layer: 4, ...o });
    n.box({ at: [0.19, 0, 1.56], size: [0.07, 0.16, 0.1], color: look.leather, layer: 5, ...o }); n.cylinder({ at: [0.22, 0, 1.6], r: 0.035, h: 0.13, axis: "x", color: look.silver, n: 14, layer: 5.1, ...o }); n.tube({ points: [[0.02, -0.24, 1.36], [0.16, -0.3, 1.22], [0.22, -0.1, 1.52]], r: 0.055, color: shade(coat, -0.12), layer: 6, ...o });
  }, { layer });
}
