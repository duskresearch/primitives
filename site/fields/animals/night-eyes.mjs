// One eye, 1 unit = 0.11 mm: the ball is 100 from middle to wall. Light is traced through two lenses, the clear front and the lens inside,
// to the spot on the back wall where parallel light must meet. In the close view the wall is not to scale: a real rod is hundreds of times thinner.
import { TAU, add, along, clamp, easeIn, hash, lerp, mod, part, phase, polar, rad, range, smooth, spread, sub, through, turn, unit, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { catFace } from "./_night-eyes.mjs";

const NODE = [-22, 0], WALL = 82, DEEP = 10.2, STEP = 1.36, EDGE = 4, FRONT = [-45, 0], CLEAR = 77;
/** Light from a lamp `lift` degrees below the line of sight: which way it goes, and the spot it is brought to. */
const aim = (lift) => { const d = [Math.cos(rad(lift)), -Math.sin(rad(lift))], b = NODE[0] * d[0], t = -b + Math.sqrt(b * b - NODE[0] ** 2 + WALL ** 2), F = add(NODE, d, t); return { d, F, a: Math.atan2(F[1], F[0]) }; };
/** One ray, h away from the middle one: lamp, clear front, lens, wall. */
const ray = ({ d, F }, h, far) => { const n = [-d[1], d[0]], Q = add(add(NODE, d, -far), n, h), o = sub(Q, FRONT), b = o[0] * d[0] + o[1] * d[1], C = add(Q, d, -b - Math.sqrt(Math.max(0, b * b - o[0] ** 2 - o[1] ** 2 + CLEAR ** 2))), G = add(NODE, d, 190), k = (-26 - C[0]) / (G[0] - C[0]); return [Q, C, [-26, C[1] + (G[1] - C[1]) * k], F]; };
const LIFT = 13, SPOT = aim(LIFT).a, far = (env) => (env?.tall ? 150 : 222);
/** On a phone held upright the cat looks down at the flashlight, so the light climbs the page. */
const tip = (env) => (env?.tall ? rad(62) : 0), landsOnMirror = (lift) => clamp((EDGE + 2 - (aim(lift).a * 360) / TAU) / 3);
/** A point in the back wall: u goes into the wall, v runs along it from the bright spot. */
const M = (u, v) => polar(WALL + u, SPOT + v / WALL);
const CAUGHT = new Set([0, 3, 5, 7, 10, 12, 14, 16, 19]), SECOND = new Set([2, 8, 13, 17]); // 9 on the way in, 4 on the way back, 7 of 20 leave
const GRAINS = range(20, (i) => { const rod = Math.round((-13.6 + (27.2 * i) / 19) / STEP), one = CAUGHT.has(i), v = (rod + (one ? 0 : 0.5)) * STEP; return { v, rod, one, two: SECOND.has(i), at: mod(i * 7, 20) * 0.2, deep: 4.4 + 3.6 * hash(i, 9), i }; });
const LOOP = 9.4, PACE = 21, START = -44;

export default {
  ask: "Why do a cat's eyes shine in the dark?",
  live: true, still: 1,
  opening: { lit: 1, turn: 0, cut: 0, lamp: LIFT, torch: 0, beam: 0, back: 0, mirror: 0, grains: 0, off: 0, tally: 0 },
  frame: [-640, -620, 900, 1120], tall: [-560, -760, 710, 1300],
  title: { flood: "night", set: {}, frame: [-672, -652, 890, 1060], tall: [-590, -770, 770, 1360], at: "bl", room: [0.4, 0, 1, 1] },
  beats: [
    { flood: "night", say: "Put out the light and the eyes go dark too. They make no light of their own.", set: { lit: 0 }, frame: [-560, -330, 720, 520], tall: [-500, -470, 590, 850], at: "bl" },
    { flood: "night", say: "Cut one eye open and look from the side. Light comes in through the pupil. The clear front of the eye and the lens bring it to a point on the back wall.", set: { lit: 0, turn: 1, cut: 1, torch: 1, beam: 1 }, frame: [-262, -114, 372, 228], tall: [-130, -124, 250, 400], at: "r", room: [0, 0, 0.635, 1] },
    { flood: "night", say: "The wall is lined with rods, the cells that catch light. At night only a few grains of light come in, and many slip past every rod.", set: { lit: 0, turn: 1, cut: 1, torch: 1, grains: 1, off: 0.8 }, frame: [29.8, -46, 66, 46], tall: [-10, -108, 52, 85], at: "tl", room: [0, 0, 1, 1] },
    { flood: "night", say: "Behind the rods in your own eye is a black layer. Nearly every grain that gets that far is lost.", set: { lit: 0, turn: 1, cut: 1, torch: 1, grains: 1, off: 0.9 }, frame: [70, -33, 34, 23], tall: [2, -107, 29, 48], at: "r", room: [0, 0, 0.63, 1] },
    { flood: "night", size: "l", say: "A cat has\na mirror there.", set: { lit: 0, turn: 1, cut: 1, torch: 1, grains: 1, mirror: 1, off: 1.4 }, frame: [70, -33, 34, 23], tall: [2, -107, 29, 48], at: "tr", room: [0, 0, 0.63, 1] },
    { flood: "night", say: "It sends the missed grains back through the rods. Of these twenty, nine were caught on the way in. The mirror adds the four in red, so the cat can see by less light.", set: { lit: 0, turn: 1, cut: 1, torch: 1, grains: 1, mirror: 1, off: 3, tally: 1 }, frame: [40, -42, 68, 40], tall: [-5, -107, 42, 69], at: "l", room: [0.1, 0, 1, 1] },
    { flood: "night", say: "The light that both passes miss goes back out through the pupil. That is the shine: light from your own flashlight, sent back by the mirror.", set: { lit: 0, turn: 1, cut: 1, torch: 1, beam: 1, back: 1, mirror: 1 }, frame: [-300, -132, 420, 262], tall: [-130, -124, 250, 400], at: "tl", room: [0, 0, 1, 1] },
  ],
  play: { flood: "night", say: "Swing the flashlight, and the shine follows it home. Somewhere the shine goes out. Find it.", set: { lit: 0, turn: 1, cut: 1, torch: 1, beam: 1, back: 1, mirror: 1, lamp: 20 }, frame: [-282, -150, 390, 300], tall: [-184, -122, 300, 450], at: "r", room: [0, 0, 0.635, 1] },
  handles: [{ key: "lamp", min: -28, max: 33, label: "The flashlight, in degrees below the eye", from: 8, at: (s, env) => turn(add(NODE, aim(s.lamp).d, -far(env) - 34), -tip(env)),
    value: (s) => `The flashlight is ${Math.abs(Math.round(s.lamp))} degrees ${s.lamp < 0 ? "above" : "below"} the eye. ${landsOnMirror(s.lamp) > 0.5 ? "Its light lands on the mirror and comes back" : "Its light lands below the mirror and no shine comes back"}` }],
  thumb: 0, strip: [0, 2, 5, 7],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, gold = mix(look.honey, look.bone, 0.45);
    g.flood(look.night);
    const night = g.radial([-160, -60], 1100, [[0, mix(look.night, look.river, 0.2)], [1, look.night]]); g.flood(night);
    // the cat, with the eye we are going to open at the origin
    const gone = part(s.turn, 0, 0.3), breath = 0.94 + 0.06 * Math.sin(t * 1.3);
    if (gone < 1) catFace(g, look, { at: [-205, 0], lit: s.lit, breath, alpha: 1 - gone });
    if (s.turn <= 0.001) return;
    const A = aim(s.lamp), inMirror = landsOnMirror(s.lamp), px = g.px, side = smooth(part(s.turn, 0.1, 0.5)), lean = tip(env) * side;
    g.with({ rot: -lean }, () => {
    if (s.torch > 0.01 && px > 0.075) torch(g, look, add(NODE, A.d, -far(env) - 640 * (1 - smooth(part(s.torch, 0.24, 0.62)))), Math.atan2(A.d[1], A.d[0]), part(s.beam, 0.55, 0.9));
    if (side > 0) nerve(g, look, side);
    if (s.cut > 0.5) section(g, look, s, A, env, gold, inMirror, t, lean);
    if (s.cut < 1) { const up = easeIn(part(s.cut, 0.52, 0.95)); g.with({ at: [40 * up, -640 * up], rot: 0.5 * up }, () => ball(g, look, s, side, smooth(part(s.turn, 0.02, 0.28)), lean)); }
    });
  },
  notes: {
    answer: "A mirror lies behind the rods, the cells that catch light in a cat's eye. Light that slips past them bounces off it and gets a second chance to be caught. What is still missed leaves through the pupil, back toward the flashlight it came from. That is the shine. The mirror's name is tapetum lucidum.",
    meet: [
      ["A flashlight on a walk", "Hold the light beside your own eyes. The shine returns to the lamp, so a person standing a few steps to the side may see nothing."],
      ["Which animals shine", "Dogs, deer, cattle and horses have the mirror too. People, squirrels and nearly all monkeys don't."],
      ["Red eyes in photos", "With no mirror, a flash lights the blood-rich wall at the back of your eye. It comes back as a dull red."],
      ["Road studs", "The small reflectors along the middle of many roads are called cat's eyes. A lens and a mirror send your headlights back to you."],
    ],
    number: ["2 chances", "What a cat's rods get at each grain of light: one on its way in, and one on its way back from the mirror. Your own rods get only one."],
    wrong: ["Cats' eyes glow, and cats can see in total darkness.", "The eyes only return light that reaches them. With no light at all, a cat sees nothing."],
    about: { name: "Tapetum lucidum", wiki: "https://en.wikipedia.org/wiki/Tapetum_lucidum" }, see: ["optics/eye", "optics/retroreflector", "animals/compound-eye", "optics/iris-diaphragm"],
  },
};

/** The whole eyeball from outside. side: 0 looks at the reader, 1 looks left. lids: 0 to 1, how far the lids have opened off it. */
function ball(g, look, s, side, lids, lean) {
  const f = (side * TAU) / 4, S = Math.sin(f), C = Math.cos(f), edge = look.edge, R = 106, wide = lerp(1.42, 1, lids), open = [lerp(108, 170, lids), lerp(74, 170, lids)];
  g.with({ clip: range(48, (i) => [open[0] * Math.cos((i / 48) * TAU), open[1] * Math.sin((i / 48) * TAU)]), alpha: clamp(s.turn * 4.5) }, () => {
    g.circle([FRONT[0] * S, 0], CLEAR + 5, { fill: mix(look.river, look.bone, 0.35), stroke: edge, width: 1.2 });
    g.circle([0, 0], R, { fill: g.radial(turn([-34, -40], lean), 165, [[0, look.bone], [0.5, mix(look.bone, look.tawny, 0.22)], [1, mix(look.tawny, look.coal, 0.45)]]), stroke: edge, width: 1.5 });
    g.line(range(7, (i) => { const a = 0.9 * (i / 6 - 0.5) * 2; return through([polar(100, a), polar(82, a + 0.1 * spread(i, 3)), polar(62, a * 0.8 + 0.12 * spread(i, 5))], 5); }), { stroke: look.carmine, width: 0.8, alpha: 0.3 * side });
    const c = [-70 * S, 0]; g.ellipse(c, 76 * wide * C + 1, 76 * wide, { fill: shade(look.tawny, -0.35) }).ellipse(c, 70 * wide * C + 0.5, 70 * wide, { fill: g.radial(c, 74, [[0, look.honey], [0.75, look.honey], [1, look.tawny]]) });
    g.line(range(60, (i) => { const a = (i / 60) * TAU, r = (60 + 8 * hash(i, 2)) * wide; return [[c[0] + 50 * wide * C * Math.cos(a), 50 * wide * Math.sin(a)], [c[0] + r * C * Math.cos(a), r * Math.sin(a)]]; }), { stroke: shade(look.tawny, -0.2), width: 0.8, alpha: 0.7 });
    g.ellipse(c, 50 * wide * C + 0.5, 50 * wide, { fill: look.edge });
    g.circle([FRONT[0] * S, 0], CLEAR, { fill: alpha(look.bone, 0.1 + 0.1 * S) }); g.ellipse([-26 - 66 * S, -32], 11, 17, { fill: look.bone, alpha: 0.85 }, 0.35 + 0.2 * S);
  });
}

/** The nerve that carries it all away. It comes into view as the eye turns. */
function nerve(g, look, k) {
  const deg = (a) => (a * TAU) / 360, end = lerp(90, 178, k), O = { stroke: look.edge, width: 1.3 };
  g.poly([polar(80, deg(18)), polar(end, deg(27)), polar(end - 2, deg(33)), polar(80, deg(37))], { fill: g.linear([95, 35], [82, 58], [[0, mix(look.bone, look.tawny, 0.1)], [1, mix(look.bone, look.tawny, 0.6)]]), ...O });
  g.line(range(4, (i) => [polar(90, deg(23.5 + i * 2.6)), polar(end - 1, deg(28.2 + i * 1.3))]), { stroke: look.tawny, width: 0.8, alpha: 0.6 });
}

/** The eye cut in half, with everything light passes on its way to the wall. */
function section(g, look, s, A, env, gold, inMirror, t, lean) {
  const { edge } = look, O = { stroke: edge, width: 1.3 }, deg = (a) => (a * TAU) / 360, arc = (c, r, a, b, n = g.px < 0.14 ? 320 : 72) => range(n + 1, (i) => polar(r, deg(lerp(a, b, i / n)), c)), px = g.px;
  const tough = mix(look.bone, look.tawny, 0.1), black = shade(look.edge, -0.25), wet = mix(look.night, look.river, 0.42), band = (r0, r1, a, b) => [...arc([0, 0], r1, a, b), ...arc([0, 0], r0, b, a)];
  // the wall, from the outside in
  g.circle([0, 0], 98, { fill: g.radial([18, 10], 118, [[0, mix(wet, look.night, 0.2)], [0.62, mix(look.night, look.coal, 0.22)], [1, mix(look.night, look.coal, 0.55)]]) });
  g.poly([...arc(FRONT, CLEAR, 103, 257), [-34, -86], [-34, 86]], { fill: g.linear([-86, 0], [-36, 0], [[0, wet], [1, alpha(wet, 0)]]) });
  g.poly(band(98, 105.5, -129, 129), { fill: g.radial(turn([-30, -50], lean), 190, [[0, look.bone], [0.6, tough], [1, mix(look.bone, look.tawny, 0.42)]]), ...O, width: 1.6 });
  g.poly(band(WALL + DEEP - 0.2, 98.2, -117, 117), { fill: black });
  // the mirror unrolls down the upper half of the wall, a stack of thin sheets
  if (s.mirror > 0.004) {
    const to = lerp(-96, EDGE, smooth(s.mirror)), r0 = WALL + DEEP, r1 = r0 + 3.7, b = band(r0, r1, -96, to), tint = (k) => mix(gold, look.river, k);
    g.poly(b, { fill: g.radial([0, 0], r1, [[0, tint(0)], [0.35, tint(0.05)], [0.75, tint(0.42)], [1, tint(0.72)]], [0, 0], r0) });
    g.line(range(7, (i) => arc([0, 0], r0 + 0.5 + i * 0.46, -96, to)), { stroke: shade(look.river, -0.3), width: 0.9, alpha: clamp(0.35 / px / 4) * 0.55 });
    g.line(arc([0, 0], r0 + 0.12, -96, to), { stroke: mix(look.bone, look.honey, 0.2), width: 1.5 });
    g.line([polar(r0, deg(to)), polar(r1, deg(to))], { stroke: mix(gold, look.bone, 0.4), width: 1.4 });
  }
  rods(g, look, s, t);
  if (s.grains > 0.004) grains(g, look, s, t, gold);
  if (px < 0.06) return;
  const near = clamp((px - 0.06) / 0.12);
  g.with({ alpha: near }, () => {
    // the light, in one narrow cone to the wall and back
    const H = range(9, (i) => -44 + i * 11), rays = H.map((h) => ray(A, h, far(env))), b = smooth(part(s.beam, 0.58, 0.9)), tip = (p, k) => upto(p, k);
    if (b > 0.01) {
      const L = tip(rays[0], b), R = tip(rays[8], b); g.poly([...L, ...[...R].reverse()], { fill: g.linear(rays[4][0], A.F, [[0, alpha(look.bone, 0.32)], [0.55, alpha(look.bone, 0.24)], [1, alpha(look.bone, 0.7)]]) });
      g.line([L, R], { stroke: look.bone, width: 1, alpha: 0.7 });
      for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) { const u = mod(t * 0.22 + (k + hash(i, 7)) / 3, 1); if (u < b) { const q = along(rays[i], u); g.line([add(q.p, q.dir, -7), q.p], { stroke: look.bone, width: 1.8, alpha: 0.9 * clamp(u * 12) }); } }
    }
    const home = part(s.back, 0.86, 1) * inMirror * smooth(s.mirror);
    if (home > 0.01) {
      const out = rays.map((p) => upto([...p].reverse(), clamp(home * 1.02)));
      g.poly([...out[1], ...[...out[7]].reverse()], { fill: alpha(look.honey, 0.34) });
      for (let i = 1; i < 8; i++) for (let k = 0; k < 2; k++) { const u = mod(t * 0.22 + (k + hash(i, 17)) / 2, 1); if (u < home) { const q = along([...rays[i]].reverse(), u); g.line([add(q.p, q.dir, -9), q.p], { stroke: gold, width: 2.6 }); } }
      for (const i of [1, 4, 7]) { const p = [...rays[i]].reverse(), a = along(p, 0.62), z = along(p, 0.8); if (home > 0.8) g.arrow(a.p, z.p, { stroke: gold, width: 2.4, head: 11, alpha: clamp((home - 0.8) * 6) }); }
      g.glow([-98, 0], 86, look.honey, 0.4 * home);
    }
    if (b > 0.9) g.glow(A.F, 16 + 10 * home, home > 0.02 ? look.honey : look.bone, 0.8 * clamp((b - 0.9) * 10));
    // clear front, colored ring with the pupil in it, and the lens on its fine threads
    g.line(arc(FRONT, CLEAR + 1.4, 105, 255), { stroke: edge, thick: 7.4 }).line(arc(FRONT, CLEAR + 1.4, 105, 255), { stroke: mix(look.river, look.bone, 0.62), thick: 5.6 }).line(arc(FRONT, CLEAR + 3, 190, 236, 20), { stroke: look.bone, thick: 1.6 });
    for (const k of [-1, 1]) {
      g.line(range(6, (i) => [[-62 + i * 7, 79 * k], [-40 + i * 5, (53 + 2.6 * Math.sin(i)) * k]]), { stroke: look.bone, width: 0.8, alpha: 0.6 });
      g.poly(through([[-68, 74 * k], [-58, 77 * k], [-38, 86 * k], [-20, 95 * k], [-46, 90 * k], [-62, 82 * k]], 6, true), { fill: look.tawny, ...O, width: 1 });
      g.poly(through([[-66, 81 * k], [-71, 66 * k], [-69.6, 51.5 * k], [-66.4, 50 * k], [-63, 62 * k], [-59, 79 * k]], 6, true), { fill: look.honey, ...O });
    }
    const lens = [[-60, 0], [-55, 28], [-43, 48], [-27, 55.5], [-10, 49], [3, 29], [8, 0]], full = (q) => through([...lens, ...lens.slice(1, 6).reverse().map(([x, y]) => [x, -y])].map(([x, y]) => [-26 + (x + 26) * q, y * q]), 8, true);
    g.poly(full(1), { fill: g.linear([-60, -50], [6, 50], [[0, alpha(look.bone, 0.42)], [0.45, alpha(mix(look.river, look.bone, 0.5), 0.2)], [1, alpha(look.river, 0.5)]]), stroke: mix(look.bone, look.river, 0.25), width: 1.5 });
    g.line([full(0.8), full(0.58), full(0.34)].map((p) => [...p, p[0]]), { stroke: look.bone, width: 0.8, alpha: 0.35 });
    g.line(through([[-54, -22], [-46, -39], [-34, -48]], 6), { stroke: look.bone, width: 3.4, alpha: 0.8 });
  });
}

/** Rods side by side around the back wall, each with its stack of light-catching disks at the deep end. */
function rods(g, look, s, t) {
  const px = g.px, fine = clamp((0.16 - px) / 0.08), n = Math.floor(rad(108) * WALL / STEP), mid = Math.round((-SPOT * WALL) / STEP), v0 = env0(g), base = mix(mix(look.bone, look.tawny, 0.62), look.coal, 0.36), deep = mix(base, look.coal, 0.4), body = [], tips = [], list = [];
  for (let i = -n; i <= n; i++) { const v = (i + mid) * STEP; if (px < 0.12 && Math.abs(v) > v0) continue; const a = M(0, v), jag = 0.25 * hash(i, 8); list.push([i + mid, v, jag]);
    if (px > 0.12) { body.push([M(jag, v - 0.46), M(DEEP - 0.5, v - 0.46), M(DEEP - 0.5, v + 0.46), M(jag, v + 0.46)]); tips.push([M(4.2, v - 0.46), M(DEEP - 0.5, v - 0.46), M(DEEP - 0.5, v + 0.46), M(4.2, v + 0.46)]); }
    else { const cap = (u, k, w, m) => range(m + 1, (q) => { const b = (q / m - 0.5) * Math.PI; return M(u + k * w * Math.cos(b), v + k * w * Math.sin(b)); }); body.push([...cap(jag + 0.42, -1, 0.42, 6), ...cap(3.6, 1, 0.42, 6)]); tips.push([...cap(4.3, -1, 0.5, 5), ...cap(DEEP - 0.9, 1, 0.5, 6)]); } }
  g.poly(body, { fill: base, stroke: look.edge, width: fine }); g.poly(tips, { fill: deep, stroke: look.edge, width: fine });
  if (fine > 0.02) {
    g.line(list.flatMap(([, v]) => range(15, (k) => [M(4.5 + k * 0.34, v - 0.46), M(4.5 + k * 0.34, v + 0.46)])), { stroke: look.edge, width: 0.8, alpha: 0.5 * fine });
    g.line(list.flatMap(([, v, j]) => [[M(j + 0.5, v - 0.22), M(3.5, v - 0.22)], [M(4.5, v - 0.28), M(DEEP - 1, v - 0.28)]]), { stroke: look.bone, width: 1.4, alpha: 0.55 * fine });
    g.poly(list.map(([, v, j]) => range(10, (q) => M(1.7 + j + 0.62 * Math.cos((q / 10) * TAU), v + 0.24 * Math.sin((q / 10) * TAU)))), { fill: look.shadow, alpha: 0.55 * fine });
  }
}
/** How far along the wall the reader can see. */
const env0 = (g) => clamp(g.px * 900, 20, 90);

/** Twenty grains of light, let in one after another. Each is caught, lost in the black layer, or sent back by the mirror. */
function grains(g, look, s, t, gold) {
  const T = mod(t + s.off, LOOP), fade = s.grains * (1 - smooth(part(T, LOOP - 0.8, LOOP - 0.1))), limit = lerp(-96, EDGE, smooth(s.mirror)), rod = (n) => { const v = n * STEP, cap = (u, k) => range(9, (q) => { const b = (q / 8 - 0.5) * Math.PI; return M(u + k * 0.56 * Math.cos(b), v + k * 0.56 * Math.sin(b)); }); return [...cap(0.6, -1), ...cap(DEEP - 0.9, 1)]; };
  const lightUp = (q, c, a) => { g.with({ alpha: a }, () => { g.poly(rod(q.rod), { fill: c, stroke: look.edge, width: 1 }); g.line([M(0.7, q.rod * STEP - 0.24), M(DEEP - 1, q.rod * STEP - 0.24)], { stroke: look.bone, width: 1.6, alpha: 0.7 }); }); g.glow(M(DEEP * 0.5, q.rod * STEP), 5.2, c, 0.6 * a); }, red = shade(look.carmine, 0.12), pale = mix(gold, look.bone, 0.45);
  // the count of all twenty, once they are in: first those caught on the way in, then those the mirror adds
  if (s.tally > 0) { const held = [...GRAINS.filter((q) => q.one), ...GRAINS.filter((q) => q.two)]; held.forEach((q, i) => { const a = phase(s.tally, 0.1 + 0.05 * i, 0.3 + 0.05 * i) * s.grains; if (a > 0.01) lightUp(q, q.one ? pale : red, a); }); }
  for (const q of GRAINS) {
    const go = (T - q.at) * PACE + START, cover = ((SPOT + q.v / WALL) * 360) / TAU < limit, stop = q.one ? q.deep : DEEP - 0.1; if (go < START) continue;
    const back = go - stop, end = q.two ? stop - q.deep : 60, v2 = q.two ? q.rod * STEP : q.v + 0.25; let u, v = q.v, live = 1, lit = 0, color = gold;
    if (go < stop) u = go;
    else if (q.one) { live = 0; lit = clamp(back / 4); }
    else if (cover) { u = stop - Math.min(back, end); v = lerp(q.v, v2, clamp(back / (q.two ? end : 40))); if (q.two && back >= end) { live = 0; lit = clamp((back - end) / 4); color = look.carmine; } }
    else { u = stop + Math.min(1.1, back * 0.2); live = 1 - clamp(back / 34); if (live > 0 && back > 0.5) { g.circle(M(u, v), 0.45 + back * 0.03, { stroke: look.bone, width: 1.2, alpha: live * 0.55 * fade }); live *= clamp(1 - back / 9); } }
    if (lit > 0 && s.tally < 1) lightUp(q, color === look.carmine ? red : pale, lit * fade);
    if (live > 0.01) { const way = go < stop || !cover ? -1 : 1, P = M(u, v), tail = range(7, (k) => M(clamp(u + way * k * 0.8, -60, DEEP), v)), a = live * fade * clamp((go - START) / 6); if (way > 0 && u > DEEP - 0.2) continue; g.line(tail, { stroke: way < 0 ? look.bone : gold, thick: 0.18, alpha: 0.65 * a, cap: "round" }); g.glow(P, 2.1, look.honey, 0.7 * a); g.circle(P, 0.34, { fill: mix(look.bone, gold, way < 0 ? 0 : 0.5), alpha: a }); }
  }
}

/** A brass flashlight pointing right, its glass on `at`. */
function torch(g, look, at, rot, on) {
  g.with({ at, rot }, () => {
    const O = { stroke: look.edge, width: 1.4 }, brass = (h) => g.linear([0, -h], [0, h], [[0, shade(look.honey, -0.1)], [0.16, mix(look.honey, look.bone, 0.7)], [0.34, look.honey], [0.72, shade(look.tawny, -0.12)], [1, shade(look.tawny, -0.5)]]);
    g.rect(-330, -25, 250, 50, { fill: brass(25), ...O });
    const cut = []; for (let i = 0; i < 26; i++) cut.push([[-296 + i * 7, -24], [-286 + i * 7, 24]], [[-286 + i * 7, -24], [-296 + i * 7, 24]]); g.line(cut, { stroke: look.edge, width: 0.8, alpha: 0.45 });
    g.rect(-108, -28, 12, 56, { fill: brass(28), ...O }).rect(-88, -9, 0.1, 0.1, {});
    g.poly([[-96, -26], [-78, -27], [-34, -50], [-34, 50], [-78, 27], [-96, 26]], { fill: brass(50), ...O });
    g.rect(-36, -54, 30, 108, { r: 4, fill: brass(54), ...O }).line(range(3, (i) => [[-29 + i * 7, -53], [-29 + i * 7, 53]]), { stroke: look.edge, width: 0.9, alpha: 0.5 });
    g.ellipse([-6, 0], 9, 49, { fill: mix(look.river, look.bone, lerp(0.3, 1, clamp(on * 6))), ...O }); if (on > 0.02) g.glow([-2, 0], 70, look.bone, 0.45 * clamp(on * 6));
  });
}
