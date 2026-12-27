// Three discs with a slice cut from each, on one sheet of paper. Every cut is computed from the three points of one triangle, and the triangle itself is never drawn.
import { P, TAU, add, angle, clamp, hash, phase, polar, rad, range, smooth, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { aim, card, eye, rolled } from "./parts.mjs";

const SIDE = 400, R = 115, H = 26, HOVER = 58, BALL = 27;
const V = [[0, -SIDE / Math.sqrt(3)], [SIDE / 2, SIDE / Math.sqrt(12)], [-SIDE / 2, SIDE / Math.sqrt(12)]]; // the points of the triangle nobody drew
const FACE = V.map(([x, y]) => Math.atan2(-y, -x)), AWAY = [140, 170, -140]; // each slice faces the middle, and how far each disc turns to look away
const EDGE = unit([V[1][0] - V[0][0], V[1][1] - V[0][1]]);

/** From the page the discs lie on to the picture. pitch 90 looks straight down. cast slides a point along the light, for shadows. */
function camera(s) {
  const c = Math.cos(rad(s.yaw)), n = Math.sin(rad(s.yaw)), up = Math.cos(rad(s.pitch)), lie = Math.sin(rad(s.pitch));
  const p = ([x, y], z = 0, cast = 0) => [x * c - y * n + cast * 0.6, (x * n + y * c + cast * 0.42) * lie - z * up];
  p.up = up < 1e-3 ? 0 : up; p.turned = ([x, y]) => [x * c - y * n, x * n + y * c]; p.back = ([X, Y]) => [X * c + (Y / lie) * n, -X * n + (Y / lie) * c];
  return p;
}
const outline = (i, spin, open) => { const m = FACE[i] + spin, h = open / 2; return open < 1e-3 ? range(108, (k) => polar(R, m + (k / 108) * TAU, V[i])) : [V[i], ...range(109, (k) => polar(R, m + h + ((TAU - open) * k) / 108, V[i]))]; };

/** Fibers in the paper. They run straight across the places where you see an edge. */
function fibers(g, look, p, view, z = 0) {
  const q = [[view[0], view[1]], [view[2], view[1]], [view[2], view[3]], [view[0], view[3]]].map(p.back), S = 31, lo = (k) => Math.floor(Math.min(...q.map((v) => v[k])) / S) - 1, hi = (k) => Math.ceil(Math.max(...q.map((v) => v[k])) / S) + 1, dark = [], pale = [];
  for (let i = lo(0); i <= hi(0); i++) for (let j = lo(1); j <= hi(1); j++) {
    const n = i * 131 + j * 977 + 50000, o = [(i + hash(n, 1)) * S, (j + hash(n, 2)) * S], a = hash(n, 3) * TAU, l = 1.6 + 5 * hash(n, 4) ** 2; if (hash(n, 8) > 0.72) continue;
    (hash(n, 6) < 0.6 ? dark : pale).push([polar(l, a, o), polar(l * 0.35 * (hash(n, 5) - 0.5), a + TAU / 4, o), polar(l, a + TAU / 2 + 0.5 * (hash(n, 7) - 0.5), o)].map((v) => p(v, z)));
  }
  g.line(dark, { stroke: shade(look.rule, -0.2), width: 0.8, alpha: 0.4 }).line(pale, { stroke: look.enamel, width: 0.8, alpha: 0.55 });
}
/** A soft shadow of a shape, blur in world units. The shape itself is painted far off the page and only its shadow lands here. */
function cast(g, pts, color, a, blur) {
  const c = g.ctx, k = c.getTransform ? Math.abs(c.getTransform().a) || 1 : 1; if (a <= 0.003) return;
  c.save(); c.shadowColor = alpha(color, a); c.shadowBlur = blur * k; c.shadowOffsetX = 6000 * k; c.shadowOffsetY = 0; c.fillStyle = color; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x - 6000, y) : c.moveTo(x - 6000, y))); c.closePath(); c.fill(); c.restore();
}
/** One thick disc of black lacquer. */
function disc(g, look, p, i, shape) {
  const top = shape.map((q) => p(q, H)), N = shape.length;
  if (p.up) {
    const walls = [];
    shape.forEach((a, k) => { const b = shape[(k + 1) % N], n = p.turned(unit([b[1] - a[1], a[0] - b[0]])); if (n[1] > 0) walls.push({ q: [p(a, H), p(b, H), p(b, 0), p(a, 0)], d: p.turned(P(a, b, 0.5))[1], c: shade(look.jet, 0.13 - 0.2 * n[0]) }); });
    walls.sort((a, b) => a.d - b.d).forEach((w) => g.poly(w.q, { fill: w.c, stroke: w.c, width: 0.8 }));
    g.line([shape.map((q) => p(q, 0)).filter((_, k) => { const a = shape[(k + N - 1) % N], b = shape[(k + 1) % N]; return k > 0 && p.turned([b[1] - a[1], a[0] - b[0]])[1] > 0; })], { stroke: look.edge, width: 1.3 });
  }
  g.poly(top, { fill: g.linear(p(add(V[i], [-R, -R], 0.8), H), p(add(V[i], [R, R], 0.8), H), [[0, shade(look.jet, 0.12)], [0.5, look.jet], [1, shade(look.jet, -0.1)]]), stroke: look.edge, width: 1.1 });
  if (p.up) g.poly(top, { stroke: shade(look.jet, 0.55), width: 1, alpha: 0.7 * p.up });
  return top;
}

export default {
  ask: "Three black discs, and a bright triangle that nobody drew. Where does it come from?",
  opening: { pitch: 90, yaw: 0, away: 0, spin: 0, open: 60, roll: 1300, card: 0, thread: 0, whole: 0, sheet: 0, hover: 0 },
  frame: [-325, -352, 650, 540], tall: [-215, -290, 430, 470],
  title: { set: { roll: -760 }, frame: [-315, -346, 630, 540], tall: [-228, -352, 456, 588], at: "tl", room: [0.3, 0.145, 0.93, 1], tallRoom: [0.0513, 0.2, 0.9487, 0.975] },
  beats: [
    { say: "A glass eye follows the triangle's edge from one disc toward the next. Past the disc there is no edge at all, only bare paper.", set: { roll: 168 }, frame: [-20, -205, 250, 262], tall: [10, -224, 180, 262], at: "l" },
    { say: "The triangle looks brighter than the paper around it. Lay a card over it with one long slot. Inside and outside are the same color.", set: { card: 1 }, frame: [-325, -392, 650, 640], tall: [-246, -400, 492, 590], at: "r" },
    { say: "Turn the discs away, and the bright triangle goes out.", size: "l", set: { away: 1 }, frame: [-325, -392, 650, 640], tall: [-236, -405, 472, 580], at: "l" },
    { say: "Each disc has a slice cut out. Turn them back, and the cuts point straight at one another. Six cut sides lie along three straight lines.", set: { thread: 1 }, frame: [-270, -392, 540, 560], tall: [-220, -400, 440, 560], at: "r" },
    { say: "Cuts that line up this well would be a strange accident. One pale triangle, lying on three whole discs, explains all of them at once.", set: { pitch: 43, yaw: -16, whole: 1, sheet: 1, hover: 1 }, frame: [-262, -298, 580, 482], tall: [-250, -345, 500, 520], at: "tr" },
    { say: "From above, that guess fits the picture exactly. In the world, edges that line up nearly always belong to one thing in front. So the brain bets on a triangle, and fills in its edges and its brightness.", set: { whole: 1, sheet: 1 }, frame: [-205, -193, 410, 262], tall: [-120, -240, 240, 440], at: "c", room: [0, 0, 1, 1] },
  ],
  play: { say: "Find how little the top disc must turn before the triangle breaks. Then open or close the cuts until its missing sides bend.", set: { whole: 0, sheet: 0, hover: 0, pitch: 90, yaw: 0 }, frame: [-325, -392, 650, 640], tall: [-246, -405, 492, 590], at: "l" },
  handles: [
    { key: "spin", min: -170, max: 170, label: "Turn of the top disc, in degrees", value: (s) => (Math.abs(s.spin) < 2 ? "The top disc points its cuts at the other two discs, and the triangle is whole" : `The top disc is turned ${Math.round(Math.abs(s.spin))} degrees to the ${s.spin > 0 ? "right" : "left"}, so its cuts no longer line up with the other two`), from: 7, at: (s) => polar(R * 0.66, FACE[0] + rad(s.spin) + Math.PI, V[0]), drag: (q) => { const d = ((angle(V[0], q) - FACE[0] - Math.PI) * 360) / TAU; return clamp(((((d + 180) % 360) + 360) % 360) - 180, -170, 170); } },
    { key: "open", min: 34, max: 92, label: "Width of the cuts, in degrees", value: (s) => `Each cut is ${Math.round(s.open)} degrees wide, so the missing sides seem ${Math.abs(s.open - 60) < 2 ? "straight" : s.open > 60 ? "to bulge outward" : "to bend inward"}`, from: 7, at: (s) => polar(R * 0.9, FACE[2] + rad(s.open) / 2, V[2]) },
  ],
  draw(g, s, env) {
    const { look } = env, p = camera(s), e = smooth(s.sheet), off = 1 - e, loose = clamp(Math.max(s.hover, off * 14)), z = H + s.hover * HOVER + off * 190;
    const mouth = rad(s.open) * (1 - s.whole * phase(s.hover, 0, 0.06)), shapes = V.map((_, i) => outline(i, rad(phase(s.away, 0.14 * i, 0.72 + 0.14 * i) * AWAY[i] + (i ? 0 : s.spin)), mouth));
    const leaf = V.map((v) => add(turn(v, off * 0.9), [off * 1150, -off * 520])), paper = s.sheet > 0.002;
    const fall = (level, a) => cast(g, leaf.map((v) => p(v, level, z - level)), look.edge, a * loose, 4 + (z - level) * 0.16);
    g.flood(look.ground); fibers(g, look, p, env.view);
    if (p.up) shapes.forEach((q) => cast(g, q.map((v) => p(v, 0, H * 0.95)), look.edge, 0.5 * clamp(p.up * 5), 9));
    if (paper) fall(0, 0.42);
    const order = [0, 1, 2].sort((a, b) => p.turned(V[a])[1] - p.turned(V[b])[1]), tops = []; order.forEach((i) => (tops[i] = disc(g, look, p, i, shapes[i])));
    if (paper) {
      tops.forEach((c) => g.with({ clip: c }, () => fall(H, 0.6)));
      const top = leaf.map((v) => p(v, z));
      if (loose > 0.01) g.poly(top.map(([x, y]) => [x + 1.4, y + 3.2]), { fill: shade(look.enamel, -0.42), alpha: loose });
      g.poly(top, { fill: mix(look.ground, look.enamel, 0.8 * loose) }).with({ clip: top }, () => fibers(g, look, p, env.view, z));
      if (loose > 0.01) g.poly(top, { stroke: look.edge, width: 1.2, alpha: loose });
    }
    // ---- three threads pulled tight along the cuts
    if (s.thread > 0.002) [[0, 1], [1, 2], [2, 0]].forEach(([a, b], i) => {
      const u = unit([V[b][0] - V[a][0], V[b][1] - V[a][1]]), from = add(V[a], u, -900), to = add(V[b], u, 900), k = phase(s.thread, 0.16 * i, 0.66 + 0.17 * i); if (k < 0.002) return;
      const line = [from, P(from, to, k)].map((v) => p(v, H)); g.line(line.map(([x, y]) => [x + 2, y + 3.4]), { stroke: look.shadow, thick: 3.6, alpha: 0.22 }).line(line, { stroke: shade(look.iris, -0.5), thick: 4.4 }).line(line, { stroke: look.iris, thick: 3.2 }).line(line.map(([x, y]) => [x - 0.4, y - 0.6]), { stroke: look.lamp, thick: 0.8, alpha: 0.8 });
    });
    if (s.roll > -640 && s.roll < 1150) { const at = add(V[0], EDGE, s.roll); g.shadow([at[0] + 7, at[1] + 12], BALL * 1.15, BALL * 0.95, 0.7); eye(g, look, at, BALL, { pose: rolled(aim(0.3, 0.44), EDGE, (s.roll - 168) / BALL), pupil: 0.3 }); }
    if (s.card > 0.002) { const x = (1 - smooth(s.card)) * 1250; card(g, look, [-232 + x, -270, 464, 416], [[-210 + x, -101, 420, 84]], { color: look.petrol, lift: 9 }); [["outside", -154], ["inside", 0], ["outside", 154]].forEach(([t, at]) => g.type(t, [at + x, 7], 19, { fill: look.enamel, italic: true })); }
  },
  notes: {
    answer: "It comes from the brain. The cut sides of the discs line up so well that chance is a poor explanation. One triangle lying in front of three whole discs explains all of them, so the brain settles on that, then adds the edges and the extra brightness that such a triangle would have.",
    meet: [
      ["The panda on the WWF logo", "No line runs along the top of its head or its back. The black patches stop, and you see the rest of the bear."],
      ["Cats", "In a small home test in 2020, pet cats sat inside a real square 8 times. They sat inside a square made only of four notched corners 7 times."],
      ["Other animals", "[Experiments](https://doi.org/10.1007/s00359-002-0306-x) suggest that bees, owls and monkeys also see edges where none are drawn."],
    ],
    number: ["0", "How many sides are drawn between the discs. The brain supplies all three."],
    wrong: ["The triangle is a lighter shade than the page.", "It is the same sheet and the same color. The extra brightness comes with the edges, and both go out when the discs turn."],
    about: { name: "Illusory contour", wiki: "https://en.wikipedia.org/wiki/Illusory_contour" }, see: ["cells/camouflage", "statistics/bayes-theorem", "perception/figure-and-ground", "perception/necker-cube"],
  },
};
