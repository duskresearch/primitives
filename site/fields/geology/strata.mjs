import { clamp, hash, lerp, phase, range, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { fossil, pine, river, rockColor, strata } from "./parts.mjs";

// The Grand Canyon, simplified. One unit is 2.5 meters. Top layer first: kind, thickness, its age at the top and at the bottom in millions of years,
// and how far the wall steps back for each unit of height (hard rock stands as cliffs, soft rock crumbles to slopes).
const ROCKS = [
  { kind: "limestone", h: 64, age: [270, 275], back: 0.2 }, { kind: "sandstone", h: 44, age: [275, 280], back: 0.12 }, { kind: "shale", h: 36, age: [280, 285], back: 1.5 },
  { kind: "redbed", h: 60, age: [285, 300], back: 0.3 }, { kind: "redbed", h: 56, age: [300, 315], back: 0.95 }, { kind: "limestone", h: 76, age: [335, 345], back: 0.1 },
  { kind: "limestone", h: 40, age: [500, 505], back: 0.6 }, { kind: "shale", h: 48, age: [505, 508], back: 1.7 }, { kind: "sandstone", h: 28, age: [508, 510], back: 0.2 }, { kind: "schist", h: 700, age: [1700, 1750], back: 0.52 },
];
const N = 9, TOP = [0]; ROCKS.forEach((r) => TOP.push(TOP.at(-1) + r.h));
const FLOOR = TOP[N], DEEP = 582, EYE = 78, VP = [40, -EYE], GAP = 14;
const hue = (look, i) => [look.cream, look.ochre, mix(look.slate, look.rust, 0.42), look.rust, mix(look.rust, look.ochre, 0.3), mix(look.cream, look.rust, 0.16), mix(look.slate, look.cream, 0.5), look.slate, mix(look.ochre, look.rust, 0.22), rockColor(look, "schist")][i];
const at = (y) => { let i = 0; while (i < N && TOP[i + 1] <= y) i++; return i; };
const back = (y) => { let s = 0; for (let i = 0; i <= N; i++) s += clamp(y - TOP[i], 0, ROCKS[i].h) * ROCKS[i].back; return s; };
const half = (y, D) => GAP * phase(D, 0, 22) + back(D) - back(y);
const years = (D) => { const i = at(D - 0.01), r = ROCKS[i], v = lerp(...r.age, clamp((D - TOP[i]) / (i === N ? 200 : r.h))); return Math.round(v / 5) * 5; };
const grown = (T, i) => phase(T, N - 1 - i + 0.08, N - i - 0.04);              // layer i settles while T goes through its turn, the deepest first
const water = (T) => 300 * (1 - phase(T, 3.68, 4.6) + phase(T, 7.86, 8.4) - phase(T, 8.5, 9.05)); // how deep the sea is over the newest layer
const Z = 26, slice = range(Z + 1, (k) => { const z = k * 0.17, q = 1 / (1 + z * 1.15); return { q, x: 74 * (Math.sin(z * 1.25 + 0.5) - Math.sin(0.5)) * Math.min(1, z), l: 1 + 0.34 * Math.min(1, z * 2) * wobble(z * 2.3, 4), r: 1 + 0.34 * Math.min(1, z * 2) * wobble(z * 2.1, 9), fog: 1 - Math.exp(-z * 0.33) }; });
const far = (p, s) => [VP[0] + (p[0] + s.x - VP[0]) * s.q, VP[1] + (p[1] - VP[1]) * s.q];
const LIFE = [["trilobite", 262, TOP[7] + 27, 9.5, -0.5], ["trilobite", 291, TOP[7] + 20, 6.5, 0.9], ["trilobite", 243.5, TOP[7] + 15, 3.6, 2.2], ["trilobite", 307.5, TOP[7] + 36, 4.6, -2.3], ["trilobite", 280, TOP[7] + 38, 2.6, 1.7], ["trilobite", 273, TOP[7] + 9.5, 2.2, -0.9], ["trilobite", -300, TOP[7] + 25, 9, 0.4], ["fern", 424, TOP[2] + 18, 14, 1.15], ["fern", 390, TOP[2] + 20, 10, -0.8], ["fern", -430, TOP[2] + 18, 14, 0.7], ["shell", 438, TOP[0] + 41, 10, 0.2], ["shell", 468, TOP[0] + 21, 8, -0.5], ["shell", 409, TOP[0] + 20, 6.5, 0.5], ["shell", 498, TOP[0] + 43, 7, 0.9], ["shell", -402, TOP[0] + 38, 10, -0.2], ["shell", -455, TOP[0] + 24, 8, 0.4]];
const LILIES = [[62, 40, 1], [96, 58, 2], [118, 34, 3], [196, 47, 4], [226, 64, 5], [252, 38, 6], [338, 52, 7], [372, 36, 8], [404, 60, 9], [12, 52, 10], [470, 45, 11], [-40, 38, 12]], CRAWL = [[104, 8, 0], [152, 11, 1], [232, 9, 2], [276, 7, 3], [40, 9, 4], [340, 10, 5]];
const BED = FLOOR - ROCKS[8].h - ROCKS[7].h * phase(1.66, 1.08, 1.96); // where the mud lies when the trilobites walk on it
/** A sea lily: an animal on a stalk of small stone rings. Its arms sift food out of the water. */
function lily(g, look, at, h, t, k) {
  const sway = 0.09 * Math.sin(t * 0.6 + k * 1.7) + 0.05 * Math.sin(k * 5), c = [at[0] + h * sway, at[1] - h], stem = range(9, (i) => { const u = i / 8; return [at[0] + h * sway * u * u, at[1] - h * u]; }), body = mix(look.rust, look.cream, 0.35 + 0.3 * hash(k, 2)), r = h * 0.3;
  g.line(stem, { stroke: look.edge, thick: 2.1 }).line(stem, { stroke: mix(body, look.cream, 0.5), thick: 1.3, dash: [2.4, 0.9] });
  const arms = range(9, (i) => { const a = lerp(-1.05, 1.05, i / 8) + sway * 2, l = r * (1 + 0.12 * Math.sin(i * 2.6 + k)), flex = 0.5 * Math.sin(t * 0.7 + i * 0.5 + k) * 0.25; return range(7, (j) => { const u = j / 6, b = a * (0.45 + 0.75 * u) - Math.sign(a) * u * u * 0.35 + flex * u * u; return [c[0] + Math.sin(b) * l * u, c[1] - Math.cos(b) * l * u * 1.15]; }); }), fine = arms.flatMap((A) => A.slice(2).flatMap((p, j) => [-1, 1].map((q) => [p, [p[0] + q * r * 0.1, p[1] - r * 0.12]])));
  g.line(fine, { stroke: body, thick: 0.35 }).line(arms, { stroke: look.edge, thick: 1.5, cap: "round" }).line(arms, { stroke: body, thick: 0.95, cap: "round" }).poly([[c[0] - r * 0.17, c[1] - r * 0.2], [c[0] + r * 0.17, c[1] - r * 0.2], [c[0] + r * 0.05, c[1] + r * 0.12], [c[0] - r * 0.05, c[1] + r * 0.12]], { fill: mix(body, look.cream, 0.4), stroke: look.edge, width: 1 });
}
/** A trilobite walking on the mud, seen from the side. */
function crawler(g, look, at, r, way, t) {
  g.with({ at, scale: [way * r, r] }, () => {
    g.line(range(9, (i) => { const x = lerp(-0.75, 0.6, i / 8), f = 0.09 * Math.sin(t * 2.4 - i * 0.9); return [[x, -0.16], [x + f, -0.01 - Math.max(0, f) * 0.4]]; }), { stroke: look.edge, thick: 0.05 });
    const back = (u) => [lerp(-1, 1, u), -0.14 - 0.42 * Math.sin(Math.PI * clamp(0.06 + 0.9 * u ** 0.8)) ** 0.7]; const shell = range(31, (i) => back(i / 30)), c = mix(look.rust, look.ochre, 0.35);
    g.poly([...shell, [1.02, -0.08], [-1.02, -0.1]], { fill: g.linear([0, -0.56], [0, -0.08], [[0, shade(c, 0.35)], [0.5, c], [1, shade(c, -0.4)]]), stroke: look.edge, width: 1.3 });
    g.line(range(11, (i) => { const u = 0.07 + i * 0.053, p = back(u); return [p, [p[0] - 0.05, -0.1]]; }), { stroke: look.edge, width: 0.9, alpha: 0.75 }).line([back(0.66), [0.3, -0.1]], { stroke: look.edge, width: 1.3 }).line([[1, -0.14], [1.25, -0.2], [1.5, -0.12 + 0.05 * Math.sin(t)]], { stroke: look.edge, width: 1.1 }).ellipse([0.62, -0.38], 0.1, 0.075, { fill: look.basalt, stroke: look.edge, width: 0.8 }).ellipse([0.59, -0.405], 0.03, 0.02, { fill: look.cream });
  });
}
const PINES = range(46, (i) => ({ x: (i % 2 ? 1 : -1) * (375 + 560 * hash(i, 3) ** 1.3), z: 0.03 + 1.5 * hash(i, 4) ** 1.6, h: 13 + 7 * hash(i, 5) })).sort((a, b) => b.z - a.z);

export default {
  ask: "Why is the deepest layer the oldest?",
  live: true, still: 2,
  opening: { T: 10, span: 0, age: 0, gauge: 0 },
  frame: [-430, -120, 860, 620], tall: [-330, -170, 660, 800],
  title: { set: {}, frame: [-430, -150, 860, 490], tall: [-235, -90, 470, 700], at: "tl", tallRoom: [0, 0.21, 1, 1] },
  beats: [
    { say: "The Colorado River has cut 1.5 kilometers down through flat layers of rock. The same stripes show in both walls, because each layer used to run straight across.", at: "bl", set: { span: 1 }, frame: [-370, -72, 740, 668], tall: [-272, -88, 544, 740] },
    { say: "Run time backward. The canyon closes, the upper layers come off one by one, and this is the floor of a sea. Mud drifts down and settles.", at: "tr", on: "sea", set: { T: 1.62 }, frame: [40, 306, 300, 176], tall: [92, 200, 172, 290] },
    { say: "The next layer can only land on top of the last one.", size: "l", at: "tl", on: "sea", set: { T: 3.62 }, frame: [30, 176, 400, 280], tall: [80, 118, 222, 370] },
    { say: "The sea drained away. Desert dunes buried the mud, and later a new sea buried the dunes. Each world left a layer on top of all the ones before.", at: "tr", set: { T: 7.82 }, frame: [-400, -40, 800, 400], tall: [-175, -58, 350, 560] },
    { say: "Whatever lived there was buried too. Trilobites crawled over the mud near the bottom about 500 million years ago. They are drawn large here.", at: "bl", set: {}, frame: [230, 376, 84, 50], tall: [240, 370, 62, 74] },
    { say: "Ferns lie higher up, in rock 280 million years old. Seashells lie at the top, in the youngest rock of all, 270 million years old.", at: "bl", set: {}, frame: [342, -14, 200, 165], tall: [380, -18, 120, 170] },
    { say: "Read down the wall and you go back in time. The numbers are millions of years. Each layer had to be lying there before the next could land on it, so the one at the bottom came first.", at: "tr", set: { age: 1 }, frame: [-420, -168, 840, 778], tall: [-205, -100, 610, 760] },
  ],
  play: { say: "Drag the river down through the rock. Find the place where more than a billion years are missing.", at: "tl", set: { T: 9.7, gauge: 1, age: 0, span: 0 }, frame: [-420, -112, 840, 746], tall: [-290, -100, 580, 770] },
  handles: [{ key: "T", min: 9.08, max: 10, label: "How deep the river has cut", from: 8, value: (s) => { const D = DEEP * clamp(s.T - 9); return `The river is ${(Math.round(D / 4) * 10).toLocaleString("en-US")} meters down, in rock ${years(D).toLocaleString("en-US")} million years old`; }, at: (s) => [0, DEEP * clamp(s.T - 9)] }],
  thumb: 0, strip: [0, 2, 4, 7],
  draw(g, s, { look, view, t, tall, thumb }) {
    const T = s.T, D = DEEP * clamp(T - 9), laid = ROCKS.map((r, i) => (i === N ? r.h : r.h * grown(T, i))), y0 = FLOOR - laid.slice(0, N).reduce((a, b) => a + b, 0), [vx0, vy0, vx1, vy1] = view, X = Math.max(1500, -vx0 + 60, vx1 + 60);
    const sky = look.ground, newest = Math.max(0, laid.findIndex((h) => h > 0.4)), dry = phase(T, 8.96, 9.09), grass = mix(look.moss, look.ochre, 0.32);
    const floorHue = newest < N ? mix(hue(look, newest + 1), hue(look, newest), phase(laid[newest] / ROCKS[newest].h, 0, 0.8)) : hue(look, newest), top = mix(shade(floorHue, 0.08), grass, dry);
    // ---- the plain on top, running back to the horizon
    const hz = y0 - EYE;
    { const up = phase(T, 8.94, 9.1); for (const [x, w, h] of [[-300, 90, 17], [600, 260, 24], [270, 80, 12]]) if (up > 0) g.poly([[x - w * 0.62, hz + 1], [x - w * 0.5, hz - h * 0.45 * up], [x - w * 0.42, hz - h * up], [x + w * 0.4, hz - h * up], [x + w * 0.5, hz - h * 0.42 * up], [x + w * 0.66, hz + 1]], { fill: mix(sky, look.rust, 0.3) }); }
    g.poly([[-X, hz], [X, hz], [X, y0], [-X, y0]], { fill: g.linear([0, hz], [0, y0], [[0, mix(top, sky, 0.62)], [0.4, mix(top, sky, 0.22)], [1, top]]) }).line([[-X, hz], [X, hz]], { stroke: mix(sky, look.edge, 0.45), width: 1 });
    // dunes, while the desert lasts: long backs to the wind, steep dark fronts
    const dune = phase(T, 6.95, 7.5) * (1 - phase(T, 8, 8.35));
    if (dune > 0) for (let k = 7; k >= 0; k--) {
      const q = 1 / (1.04 + k * k * 0.12 + k * 0.3), Y = hz + EYE * q, wide = 330, crest = (x) => { const u = (((x / wide + k * 0.37) % 1) + 1) % 1, a = 0.75 + 0.25 * Math.sin(Math.floor(x / wide + k * 0.37) * 2.4 + k); return [u, a * (u < 0.72 ? Math.sin((u / 0.72) * Math.PI * 0.5) ** 1.5 : 1 - ((u - 0.72) / 0.28) ** 0.8)]; };
      const P = (x, h) => [VP[0] + (x - VP[0]) * q, Y - h * 46 * dune * q], sand = mix(mix(top, sky, 0.62 * (1 - q) ** 2), mix(look.ochre, sky, 0.12 + 0.07 * k), clamp(dune * 2.2)), n = 260, R = Math.min(X, 1500) / q, pts = range(n + 1, (i) => { const x = lerp(-R, R, i / n); return P(x, crest(x)[1]); });
      g.poly([...pts, P(R, -0.5), P(-R, -0.5)], { fill: shade(sand, 0.14 * dune) });
      const lee = []; for (let c = Math.floor(-R / wide) - 1; c < R / wide + 1; c++) { const a = (c - k * 0.37 + 0.72) * wide, b = (c - k * 0.37 + 1) * wide, face = range(9, (i) => { const x = lerp(a, b - 0.5, i / 8); return P(x, crest(x)[1]); }); lee.push([...face, P(lerp(a, b, 0.55), 0.02), P(a - 34, 0.12), P(a - 14, 0.55)]); }
      g.poly(lee, { fill: mix(shade(sand, -0.24), look.rust, 0.12), alpha: clamp(dune * 3) }).line(pts, { stroke: look.edge, width: 1, alpha: (0.65 * clamp(dune * 3)) / (1 + k * 0.22) });
    }
    // a wet flat, left bare between one world and the next: ripples that run together toward the horizon
    const bare = (1 - dry) * (1 - dune) * (1 - phase(water(T), 0, 40)); if (bare > 0.02) for (let i = 0; i < 15; i++) { const q = 0.06 + 0.94 * (i / 15) ** 1.7, Y = hz + EYE * q, n = 200, R = Math.min(X, 900); g.line(range(n + 1, (j) => { const x = lerp(-R, R, j / n), w = (x - VP[0]) / q; return [x, Y + 3.4 * q * Math.sin(w / 26 + i * 2.1) * (0.6 + 0.4 * Math.sin(w / 91 + i))]; }), { stroke: look.edge, width: 1, alpha: bare * 0.34 * q }); }
    for (const p of PINES) { const q = 1 / (1 + p.z * 1.15), a = phase(T, 8.97, 9.1); if (a > 0) pine(g, look, [VP[0] + (p.x + 74 * Math.sin(p.z) - VP[0]) * q, VP[1] + (0 - VP[1]) * q], p.h * q * a, { color: mix(mix(look.moss, look.basalt, 0.5), sky, 1 - Math.exp(-p.z * 0.33)) }); }
    // ---- the canyon behind the cut face, far end first
    if (D > 0.5) {
      const ys = [...TOP.slice(0, N + 1).filter((y) => y < D - 0.01), D], edge = (S, side, y) => far([side * (GAP * phase(D, 0, 22) + (half(y, D) - GAP * phase(D, 0, 22)) * (side < 0 ? S.l : S.r)), y], S), tone = (i, k, fog) => mix(shade(hue(look, i), k), sky, fog);
      const E = slice[Z]; for (let i = 0; i < ys.length - 1; i++) g.poly([edge(E, -1, ys[i]), edge(E, 1, ys[i]), edge(E, 1, ys[i + 1]), edge(E, -1, ys[i + 1])], { fill: tone(i, -0.06, E.fog) });
      for (let k = Z - 1; k >= 0; k--) {
        const A = slice[k], B = slice[k + 1], fog = lerp(A.fog, B.fog, 0.5), blue = mix(look.sea, sky, fog * 0.7), w = [edge(A, -1, D), edge(A, 1, D), edge(B, 1, D), edge(B, -1, D)]; g.poly(w, { fill: blue, stroke: blue, width: 0.8 });
        for (const side of [-1, 1]) for (let i = ys.length - 2; i >= 0; i--) {
          const a = edge(A, side, ys[i]), b = edge(B, side, ys[i]), c = edge(B, side, ys[i + 1]), d = edge(A, side, ys[i + 1]), turn = (side < 0 ? B.l - A.l : A.r - B.r) * 1.5 + (B.x - A.x) * 0.006, ledge = clamp((ROCKS[i].back - 0.3) * 0.12, -0.03, 0.12), col = tone(i, clamp((side > 0 ? 0.04 : -0.3) + turn * (side > 0 ? 1 : 1) + ledge, -0.46, 0.22), fog);
          g.poly([a, b, c, d], { fill: col, stroke: col, width: 0.9 });
        }
        if (fog < 0.75) for (const side of [-1, 1]) { const beds = []; for (let i = 0; i < ys.length - 1; i++) { const m = Math.floor((ys[i + 1] - ys[i]) / 15); for (let j = 1; j < m; j++) { const y = lerp(ys[i], ys[i + 1], (j + 0.3 * hash(i * 7 + j, 3)) / m); if (hash(k * 5 + j + i * 11, side + 4) < 0.78) beds.push([edge(A, side, y), edge(B, side, y)]); } } if (beds.length) g.line(beds, { stroke: look.edge, width: 0.7, alpha: 0.24 * (1 - fog) }); }
        for (const side of [-1, 1]) { const L = ys.slice(0, -1).map((y) => [edge(A, side, y), edge(B, side, y)]); g.line(L.slice(1), { stroke: look.edge, width: 0.8, alpha: 0.42 * (1 - fog) }).line([L[0]], { stroke: look.edge, width: 1.3, alpha: 0.9 * (1 - fog * 0.8) }); }
      }
      // ripples on the river
      const rip = []; for (let i = 0; i < 26; i++) { const z = (((hash(i, 8) - t * 0.03) % 1) + 1) % 1, k = z * z * 13, a = Math.floor(k), S = slice[a], S2 = slice[a + 1], f = k - a, x = 0.75 * (hash(i, 9) * 2 - 1), p = (S0, u) => far([u * GAP * phase(D, 0, 22), D], S0), l = 0.22, m = (u) => { const m1 = p(S, u), m2 = p(S2, u); return [lerp(m1[0], m2[0], f), lerp(m1[1], m2[1], f)]; }; rip.push([m(clamp(x - l, -0.95, 0.95)), m(clamp(x + l, -0.95, 0.95))]); }
      g.line(rip, { stroke: look.ice, width: 1, alpha: 0.5 * phase(D, 20, 60) });
    }
    // ---- the cut face, flat to the page
    const wys = [...TOP.slice(0, N + 1).filter((y) => y < D - 0.01), D].filter((y) => y >= y0 - 0.01), side = (k) => wys.map((y) => [k * half(Math.min(y, D), D), y]), cut = D > 0.5 ? [...side(-1), ...side(1).reverse()] : [], bottom = Math.max(1000, vy1 + 60), face = [[-X, y0], ...cut, [X, y0], [X, bottom], [-X, bottom]];
    g.with({ clip: face }, () => {
      g.poly([[-X, FLOOR + 600], [X, FLOOR + 600], [X, bottom], [-X, bottom]], { fill: hue(look, N) });
      strata(g, look, { x0: -X, x1: X, y: y0, mark: 11, rough: 1.4, step: 14, seed: 5, layers: ROCKS.map((r, i) => ({ kind: r.kind, h: laid[i], color: hue(look, i) })) });
      // the desert layer keeps the slant of its dunes
      if (laid[1] > 1) { const a = y0 + laid[0], b = a + laid[1], bot = TOP[2]; g.with({ clip: [[-X, a], [X, a], [X, b], [-X, b]] }, () => { for (const [y1, y2, n] of [[bot - 24, bot, 0], [bot - 44, bot - 24, 1]]) g.line(range(Math.ceil((2 * X) / 13), (i) => { const x = -X + i * 13 + n * 5; return range(6, (k) => { const u = k / 5; return [x + (n ? 34 : 40) * u ** 0.7, lerp(y1, y2, u ** 1.6)]; }); }), { stroke: shade(look.ochre, -0.42), width: 0.8, alpha: 0.5 }); g.line([[-X, bot - 24], [X, bot - 24]], { stroke: shade(look.ochre, -0.5), width: 0.9, alpha: 0.7 }); }); }
      for (const [kind, x, y, r, rot] of LIFE) if (y + r > y0) fossil(g, look, kind, [x, y], r, { rot, alpha: kind === "trilobite" ? clamp((r / g.px - 11) / 3) : 1, color: kind === "fern" ? shade(look.basalt, 0.02) : kind === "shell" ? mix(look.cream, look.ochre, 0.45) : shade(look.cream, 0.1) });
      if (D > 0.5) for (const k of [-1, 1]) g.line(side(k), { stroke: k > 0 ? shade(look.cream, 0.4) : look.edge, thick: 5, alpha: k > 0 ? 0.4 : 0.28 }); // the broken corners catch the light on the right, and shade on the left
    });
    if (D > 0.5) { const h = GAP * phase(D, 0, 22); g.poly([[-h, D], [h, D], [h * 0.8, D + 5], [-h * 0.8, D + 5]], { fill: shade(look.sea, 0.1), stroke: look.edge, width: 1 }); }
    g.line(D > 0.5 ? [[[-X, y0], ...side(-1)], [...side(1).reverse(), [X, y0]]] : [[-X, y0], [X, y0]], { stroke: look.edge, width: 1.9 });
    // ---- the sea over the newest layer, and what drifts down through it
    const level = y0 - water(T);
    if (water(T) > 0.3) {
      if (level > hz) g.poly([[-X, hz], [X, hz], [X, level], [-X, level]], { fill: g.linear([0, hz], [0, level], [[0, mix(look.sea, sky, 0.6)], [1, shade(look.sea, 0.12)]]), alpha: phase(water(T), 0, 60) });
      g.poly([[-X, level], [X, level], [X, y0], [-X, y0]], { fill: g.linear([0, level], [0, level + 230], [[0, shade(look.sea, 0.1)], [0.35, look.sea], [1, shade(look.sea, -0.34)]]) }).line([[-X, level], [X, level]], { stroke: look.ice, width: 1.8, alpha: 0.85 });
      const rain = [[], []], w = water(T), x0 = Math.max(-X, vx0), x1 = Math.min(X, vx1), n = Math.min(260, Math.round((x1 - x0) * 0.6)); if (x1 - x0 < 760) for (let i = Math.floor(x0 / 1.7); i < x1 / 1.7; i++) { const u = (((hash(i, 21) + t * (0.035 + 0.03 * hash(i, 23))) % 1) + 1) % 1, r = 0.5 + 0.75 * hash(i, 24), c = [i * 1.7 + 5 * Math.sin(u * 7 + i), level + 2 + u * (w - 2.6)]; if (hash(i, 25) < 0.72) rain[i & 1].push(range(5, (k) => [c[0] + r * Math.cos(k * 1.26 + i), c[1] + r * 0.7 * Math.sin(k * 1.26 + i)])); }
      const a = 1 - phase(x1 - x0, 560, 760); if (rain[0].length) g.poly(rain[0], { fill: mix(floorHue, look.cream, 0.45), alpha: 0.95 * a }).poly(rain[1], { fill: mix(floorHue, look.cream, 0.1), alpha: 0.95 * a });
      g.line([[-X, y0], [X, y0]], { stroke: look.edge, width: 1.6 });
      g.with({ clip: [[-X, level], [X, level], [X, y0], [-X, y0]] }, () => {
        const up = phase(T, 3.0, 3.5) * (1 - phase(T, 3.7, 3.96)); if (up > 0) for (const [x, h, k] of LILIES) lily(g, look, [x, y0 + 3], h * up, t, k);
        if (T > 1 && T < 2.4) for (const [x, r, k] of CRAWL) crawler(g, look, [x + 2.6 * Math.sin(t * 0.22 + k * 2) * (k % 2 ? 1 : -1), T < 1.66 ? y0 : BED], r, k % 2 ? 1 : -1, t + k);
      });
    }
    // ---- the stripes joined up again across the empty air
    if (s.span > 0.01 && D > 1) for (let i = 0; i < N; i++) { const p = phase(s.span, 0.1 + i * 0.06, 0.5 + i * 0.06), h = half(TOP[i], D); if (p > 0) g.line([[-h, TOP[i]], [lerp(-h, h, p), TOP[i]]], { stroke: look.quartz, width: 2.2, dash: [7, 6], alpha: 0.95 }); }
    // ---- ages
    if (s.age > 0.01) for (const [i, y, yr] of [[0, 32, "270"], [2, 126, "280"], [4, 232, "300"], [5, 298, "340"], [7, 400, "505"], [9, 505, "1,750"]]) { const a = phase(s.age, 0.5 + i * 0.03, 0.75 + i * 0.03), low = i === 9 || i === 4 || i === 2 || i === 7; g.label(yr, [half(y, D) + 16 + (1 - a) * 30, y], { anchor: "start", size: tall ? 15 : 20, bold: true, alpha: a, color: low ? look.cream : look.ink, halo: low ? look.edge : hue(look, i) }); }
    if (s.gauge > 0.01) g.label(`${years(D).toLocaleString("en-US")} million years`, [0, D + 36], { size: tall ? 18 : 24, bold: true, alpha: s.gauge, color: look.cream, halo: look.edge });
  },
  notes: {
    answer: "Layers of rock begin as sand, mud and shells that settle on the ground or the sea floor. New material can only land on top of what is already there. So the bottom layer came first and the top one last. Unless something later turned them over or pushed old rock over young, the deepest layer is the oldest. Geologists call this the law of superposition, and the layers strata.",
    meet: [["The Grand Canyon", "The rock at the rim is about 270 million years old. The rock beside the river is up to 1.8 billion."], ["Ice cores", "Snow in Antarctica settles in layers too. In 2025 a drill went down 2.8 kilometers and reached snow that fell more than 1.2 million years ago."], ["A laundry basket", "Monday's shirt is at the bottom and today's is on top, for the same reason."], ["Digging up cities", "Archaeologists read ruins the same way. The floor under your floor belonged to somebody earlier."]],
    number: ["1 mm", "About how much mud can settle on the floor of a quiet lake in a year. At that rate a layer 100 meters thick takes 100,000 years."],
    about: { name: "Law of superposition", wiki: "https://en.wikipedia.org/wiki/Law_of_superposition" }, see: ["geology/unconformity", "geology/sedimentary-rock", "geology/fold"],
  },
};
