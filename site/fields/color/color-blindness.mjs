// A test card of red and green dots with a 23 in it, for the 23rd pair of chromosomes: the genes for the red and the green cones sit on the X, which belongs to that pair.
// Every dot is mixed so that the red cones and the blue cones answer the red ones and the green ones alike:
// only the green cones can tell them apart. k slides the green cones' hill onto the red cones' hill (0 is usual, 1 is no difference left).
import { clamp, hash, lerp, range, rad, smooth, through } from "../../engine/math.mjs";
import { mix, shade, alpha, wavelength } from "../../engine/color.mjs";
import { CONE, dichromat, light, linear, rgb } from "./parts.mjs";

const R = 300;
/** A cone's answer at any wavelength, as a smooth curve through the 10 nm steps. */
const at = (S, nm) => { const u = clamp((nm - 380) / 10, 0, 34.999), i = Math.floor(u), t = u - i, q = (j) => S[clamp(i + j, 0, 35)], [a, b, c, d] = [q(-1), q(0), q(1), q(2)]; return Math.max(0, b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))); };
/** A color with y as its answer from the red cones. r is how much red light it holds, and green light makes up the rest. */
const dot = (y, r) => { const g = (y - 0.29275 * r) / 0.70725; return rgb([r, g, y * 0.3 + 0.02234 * (r - g)]); };
/** What the red, green and blue cones answer to a color, 1 for white (Smith and Pokorny's cones, from the same paper as dichromat). */
const answers = (hex, k = 0) => { const c = linear(hex), [L, M, B] = [[17.8824, 43.5161, 4.11935], [3.45565, 27.1554, 3.86714], [0.0299566, 0.184309, 1.46709]].map((m) => m.reduce((a, v, i) => a + v * c[i], 0) / m.reduce((a, v) => a + v, 0)); return [L, lerp(M, L, k), B]; };
const near = ([x, y], line) => { let d = 1e9; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], v = [b[0] - a[0], b[1] - a[1]], t = clamp(((x - a[0]) * v[0] + (y - a[1]) * v[1]) / (v[0] ** 2 + v[1] ** 2)); d = Math.min(d, Math.hypot(x - a[0] - v[0] * t, y - a[1] - v[1] * t)); } return d; };
const bow = (c, r, a, b) => range(24, (i) => { const u = rad(lerp(a, b, i / 23)); return [c[0] + r * Math.cos(u), c[1] + r * Math.sin(u)]; });
const TWO = [...bow([-88, -84], 64, 190, 398), [-150, 142], [-24, 142]], THREE = [...bow([84, -80], 62, 205, 440), ...bow([84, 66], 78, 272, 515)], PEN = 29;
const DOTS = (() => {
  const all = [];
  [[20, 1500], [15, 2600], [11, 4000], [7.6, 6000], [5, 6500]].forEach(([r, tries], n) => { for (let i = 0; i < tries; i++) {
    const m = (R - 8 - r) * Math.sqrt(hash(i, n * 7 + 1)), u = 2 * Math.PI * hash(i, n * 7 + 2), p = [m * Math.cos(u), m * Math.sin(u)], q = r * (0.9 + 0.2 * hash(i, n * 7 + 3)), d = Math.min(near(p, TWO), near(p, THREE)) - PEN;
    if (Math.abs(d) < q * 0.8 || all.some((o) => Math.hypot(o.p[0] - p[0], o.p[1] - p[1]) < o.r + q + 1.7)) continue;
    const y = [0.12, 0.17, 0.235, 0.32][Math.floor(hash(i, n * 7 + 4) * 4)], w = hash(i, n * 7 + 5); all.push({ p, r: q, red: d < 0, c: dot(y, d < 0 ? Math.min(0.86, y * (2.35 + 0.42 * w)) : y * (0.12 + 0.5 * w)) });
  } });
  return all;
})();
/** The two that come out: a red one from the 3 and a green one beside it, equally bright to the red cones. */
const PAIR = [true, false].map((red) => { const [u, v] = red ? [120, -40] : [215, 20]; const best = DOTS.filter((d) => d.red === red && d.r > 17.5 && d.p[0] > 40).sort((a, b) => Math.hypot(a.p[0] - u, a.p[1] - v) - Math.hypot(b.p[0] - u, b.p[1] - v))[0]; best.c = dot(0.2, red ? 0.55 : 0.05); return best; });

const LIFT = (() => { const f = (S) => { let b = 0; for (let n = 500; n < 620; n += 0.5) if (at(S, n) > at(S, b || 500)) b = n; return b; }; return { long: f(CONE.long), middle: f(CONE.middle) }; })(), GAP = LIFT.long - LIFT.middle;
const hill = { short: (n) => at(CONE.short, n), long: (n) => at(CONE.long, n), middle: (n, k) => lerp(at(CONE.middle, n - k * GAP), at(CONE.long, n + (1 - k) * GAP), k) };
const BASE = 150, high = (s, env) => (env.tall ? lerp(560, 250, s.hand) : 250);
/** Where the card and the hills stand on the last screen, and how wide the hills are drawn there. */
const spot = (s, env) => (env.tall ? { card: [0, lerp(0, -232, s.hand)], size: lerp(1, 0.79, s.hand), hills: [lerp(0, -20, s.hand), lerp(0, 208, s.hand)] } : { card: [lerp(0, -326, s.hand), lerp(0, 16, s.hand)], size: lerp(1, 0.98, s.hand), hills: [lerp(0, 168, s.hand), lerp(0, 122, s.hand)] });
const wide = (s, env) => lerp(1.72, env.tall ? 3 : 3.1, s.hand), crest = (s) => LIFT.middle + s.k * GAP, MID = 560;
const stage = { card: 0, pull: 1, cones: 1 };

export default {
  ask: "There is a number in these dots. Why do millions of people struggle to find it?",
  opening: { k: 0, card: 1, pull: 0, cones: 0, up: 0, fill: 0, hills: 0, hand: 0 },
  frame: [-330, -330, 660, 660], tall: [-330, -330, 660, 660],
  title: { frame: [-970, -348, 1327, 829], tall: [-318, -330, 636, 680], room: [0, 0, 1, 1] },
  beats: [
    { say: "Red dots spell 23 among the green ones. Both kinds come in the same sizes, some light and some dark, so color is the only clue.", at: "r", frame: [-10, -200, 530, 331], tall: [-20, -220, 230, 290], room: [0, 0, 1, 1] },
    { say: "Lift out one of each. The light from every dot falls on three kinds of cone, the cells in your eye that sort colors.", at: "r", set: stage, frame: [-222, -206, 444, 440], tall: [-172, -262, 344, 510] },
    { say: "Both dots fill the red cones the same, and the blue cones too. Only the green cones can tell this pair apart.", at: "bl", set: { ...stage, fill: 1 }, frame: [-222, 42, 444, 196], tall: [-168, -331, 336, 571], room: [0, 0.1, 1, 0.765] },
    { say: "Each kind of cone answers a whole hill of colors. The green hill and the red hill cover almost the same ones.", at: "bl", set: { card: 0, pull: 1, cones: 1, up: 1, fill: 1, hills: 1 }, frame: [-290, -146, 560, 330], tall: [-262, -448, 520, 640], room: [0.03, 0.07, 0.97, 0.745] },
    { say: "The genes for these two sit side by side and are nearly the same, so they can get mixed up. Then the green cone is built more like a red one, and its hill slides over.", at: "r", set: { card: 0, pull: 1, cones: 1, up: 1, fill: 1, hills: 1, k: 0.94 }, frame: [-122, -150, 424, 265], tall: [-125, -450, 270, 640], room: [0, 0, 1, 1] },
    { say: "Now the green cones repeat what the red cones say. Each kind fills to the same height for both dots, and nothing is left to tell them apart.", at: "r", set: { ...stage, fill: 1, k: 1 }, frame: [-222, -206, 444, 440], tall: [-172, -262, 344, 510] },
    { say: "Red and green get the same answers, and the 23 is gone.", size: "l", at: "tl", set: { k: 1 }, frame: [-830, -395, 1200, 750], tall: [-330, -340, 660, 700], room: [0, 0, 1, 1], tallRoom: [0, 0.24, 1, 1] },
  ],
  play: { say: "Slide the green hill toward the red one until you lose the 23. For most color blind men, it stops partway.", at: "tr", set: { hand: 1, hills: 1, k: 0.25 }, frame: [-672, -372, 1190, 744], tall: [-262, -490, 524, 890], room: [0, 0, 1, 1] },
  handles: [{ key: "k", min: 0, max: 1, label: "How far the green cones have moved toward the red ones", from: 8, value: (s) => `The green hill is ${Math.round(s.k * 100)} percent of the way to the red one. The 23 is ${s.k < 0.55 ? "easy to see" : s.k < 0.9 ? "hard to see" : "gone"}`, at: (s, env) => { const { hills: [x, y] } = spot(s, env); return [x + (crest(s) - MID) * wide(s, env), y + BASE - high(s, env) * hill.middle(crest(s), s.k)]; } }],
  thumb: 0, strip: [0, 3, 5, 7],
  draw(g, s, env) {
    const { look } = env, { card, size, hills } = spot(s, env), [x0, y0, x1, y1] = env.view, W = x1 - x0, h = y1 - y0, off = (1 - s.card) * W * 1.25, tilt = -4 * (1 - s.hand), see = (c) => (s.k > 0.001 ? dichromat(c, "middle", s.k) : c);
    if (s.hills > 0.001) slopes(g, look, s, env, [hills[0], hills[1] + (1 - s.hills) * (h * 0.6 + high(s, env) - 5)]);
    if (s.card > 0.001) g.with({ at: [card[0] - off, card[1]], scale: size }, () => {
      for (let i = 6; i > 0; i--) g.circle([5 + i, 8 + i * 1.5], 318 + i * 2.2, { fill: look.shadow, alpha: 0.05 });
      g.circle([0, 0], 318, { fill: look.cream, stroke: look.edge, width: 1.3 }).circle([0, 0], 309, { stroke: look.edge, width: 0.8, alpha: 0.4 }).arc([0, 0], 316, Math.PI * 0.95, Math.PI * 1.6, { stroke: shade(look.cream, 0.8), thick: 2.4 });
      g.with({ rot: rad(tilt) }, () => { for (const d of DOTS) if (!(PAIR.includes(d) && s.pull > 0.001)) g.circle(d.p, d.r, { fill: see(d.c) }); else g.circle(d.p, d.r, { stroke: shade(look.cream, -0.3), width: 1 }); });
    });
    // the pair, on its way from the card to its place above the cones, and the cones that wait below
    const lift = -s.up * (h * 0.6 + 260), down = (1 - s.cones) * (h * 1.2 + 130) + lift, [X, GAPS, TOP, BIG] = env.tall ? [92, 51, -190, 52] : [111, 56, -150, 46];
    if (s.cones > 0.001 && s.up < 0.999) for (const m of [0, 1]) {
      const c = see(PAIR[m].c), x = m ? X : -X, v = answers(PAIR[m].c, s.k), y = TOP + lift, on = smooth(clamp((s.pull - 0.75) * 4)) * (1 - s.up);
      g.poly([[x - 34, y + 20], [x + 34, y + 20], [x + 88, 236 + down], [x - 88, 236 + down]], { fill: g.linear([0, y], [0, 236 + down], [[0, alpha(c, 0.5)], [0.6, alpha(c, 0.2)], [1, alpha(c, 0)]]), alpha: on });
      [look.red, look.green, look.blue].forEach((q, i) => cone(g, look, [x + (i - 1) * GAPS, down], q, v[i] / 0.235, clamp(s.fill * 1.5 - i * 0.25)));
    }
    if (s.pull > 0.001 && s.up < 0.999) for (const m of [0, 1]) {
      const d = PAIR[m], t = smooth(clamp(s.pull * 1.25 - m * 0.2)), a = rad(-4), from = [d.p[0] * Math.cos(a) - d.p[1] * Math.sin(a), d.p[0] * Math.sin(a) + d.p[1] * Math.cos(a)], to = [m ? X : -X, TOP + lift], p = [lerp(from[0], to[0], t), lerp(from[1], to[1], t) - 40 * Math.sin(Math.PI * t)], r = lerp(d.r, BIG, t), c = see(d.c);
      if (t > 0.01) for (let i = 1; i < 5; i++) g.circle([p[0] + 5 * t, p[1] + 7 * t], r + i * 1.6 * t, { fill: look.shadow, alpha: 0.06 });
      g.circle(p, r, { fill: c }); if (t > 0.01) g.circle(p, r, { stroke: shade(c, -0.55), width: 1.2, alpha: t });
    }
  },
  notes: {
    answer: "Three kinds of cone cell sort the colors you see. Two of them, called red and green, already answer to nearly the same light. In most color blindness one of these is missing or built too much like the other. Then red and green get almost the same answer from every cone, and they run together.",
    meet: [
      ["Who has it", "Among people with roots in northern Europe, about 1 man in 12 and 1 woman in 200. Both genes are on the X chromosome. Men have one X, and most women have a good copy on their second."],
      ["Traffic lights", "Red is at the top and green at the bottom on an upright signal, so the position tells you what the color might not. Many green lights also hold some blue."],
      ["Test cards", "The eye doctor Shinobu Ishihara published his dotted cards in Tokyo in 1917. The first one says 12, and everybody can read it. It is there to show how the test works."],
      ["Charts and maps", "Blue and orange stay apart for almost everyone. A red line beside a green one may not, so good maps add a label, a pattern or a change in lightness."],
    ],
    number: ["1 in 12", "Men with roots in northern Europe who have trouble telling red from green. The number in our dots is 23, for the pair of chromosomes that holds both genes."],
    wrong: ["Color blind people see in gray.", "Very few do. With two working kinds of cone the world is still full of blues and yellows. It is mainly red and green that run together."],
    about: { name: "Color blindness", wiki: "https://en.wikipedia.org/wiki/Color_blindness" }, see: ["color/metamers", "color/additive-color", "color/color-constancy"],
  },
};

/** One cone cell. Light comes in at the top and is caught by the stack of thin discs in the tip, which fills up as the cell answers. */
function cone(g, look, [x, y], color, v, k) {
  const top = 71.5, end = 230, half = (t) => lerp(23, 7.5, t ** 0.9), body = mix(look.cream, color, 0.2), tip = [...range(21, (i) => [x - half(i / 20), y + lerp(top, end - 7, i / 20)]), ...range(9, (i) => { const u = Math.PI * (1 - i / 8); return [x + 7.5 * Math.cos(u), y + end - 7 + 7 * Math.sin(u)]; }), ...range(21, (i) => [x + half(1 - i / 20), y + lerp(end - 7, top, i / 20)])];
  const L = through([[-1.6, -96], [-2, -74], [-5, -58], [-14, -46], [-17, -32], [-15, -17], [-14, -6], [-18, 8], [-24, 32], [-23, 56], [-17, 70]], 70).map(([a, b]) => [x + a, y + b]), Rr = L.map(([a, b]) => [2 * x - a, b]).reverse(), cell = [...L, ...Rr];
  g.poly(cell, { fill: g.linear([x - 25, 0], [x + 25, 0], [[0, shade(body, 0.1)], [0.3, shade(body, 0.45)], [0.62, body], [1, shade(body, -0.28)]]), stroke: look.edge, width: 1.3 });
  g.ellipse([x, y - 32], 10.5, 12.5, { fill: mix(body, color, 0.34), stroke: shade(body, -0.5), width: 0.8 }).line(range(9, (i) => { const q = [x + (hash(i, 3) - 0.5) * 13, y - 32 + (hash(i, 4) - 0.5) * 15]; return [q, [q[0] + 2.4, q[1] + 1.2]]; }), { stroke: mix(color, look.edge, 0.3), width: 1.6, alpha: 0.5 });
  g.line(range(9, (i) => { const u = (i - 4) * 4.4; return [[x + u, y + 18 + Math.abs(u) * 0.3], [x + u * 0.9, y + 56]]; }), { stroke: shade(body, -0.5), width: 0.8, alpha: 0.5 });
  const lvl = y + end - clamp(v) * k * (end - top);
  g.poly(tip, { fill: g.linear([x - 24, 0], [x + 24, 0], [[0, look.cream], [0.6, look.cream], [1, shade(look.cream, -0.16)]]) }).with({ clip: tip }, () => {
    if (k > 0.001) { g.rect(x - 30, lvl, 60, y + end - lvl + 4, { fill: g.linear([x - 24, 0], [x + 24, 0], [[0, shade(color, -0.05)], [0.26, shade(color, 0.32)], [0.5, color], [1, shade(color, -0.4)]]) }).line([[x - 30, lvl], [x + 30, lvl]], { stroke: shade(color, 0.65), thick: 2.6 }); }
    g.line(range(25, (i) => { const q = y + top + 5 + i * 6; return [[x - 26, q], [x + 26, q]]; }), { stroke: look.edge, width: 0.7, alpha: 0.38 });
  }).poly(tip, { stroke: look.edge, width: 1.5 }).line([[x - 15, y + 70], [x + 15, y + 70]], { stroke: look.edge, thick: 4 }).line([[x - 14, y + 70], [x + 13, y + 70]], { stroke: body, thick: 2 });
}
/** Three hills of colored light standing on a strip of the spectrum. The height is how strongly that kind of cone answers there.
 *  Where hills overlap, their colors add up the way light does: red and green make yellow, green and blue make blue-green, all three make white. */
function slopes(g, look, s, env, [ox, oy]) {
  const sx = wide(s, env), H = high(s, env), X = (n) => ox + (n - MID) * sx, Y = (v) => oy + BASE - v * H, a = 400, b = 700, ns = range(181, (i) => lerp(a, b, i / 180)), mid = (n) => hill.middle(n, s.k), top = (f) => ns.map((n) => [X(n), Y(f(n))]);
  const film = (f, color, k = 0) => g.poly([[X(a), Y(0)], ...top(f), [X(b), Y(0)]], { fill: g.linear([0, Y(1)], [0, Y(0)], [[0, mix(color, look.cream, 0.16 + k)], [1, mix(color, look.cream, 0.46 + k)]]) });
  const edge = (f, color) => { const l = top(f), lit = l.filter((_, i) => i && l[i][1] < l[i - 1][1] && l[i][1] < Y(0.05)).map(([x, y]) => [x + 3.4, y + 2]); if (lit.length > 2) g.line(lit, { stroke: look.cream, thick: 1.8, alpha: 0.6 }); g.line(l, { stroke: shade(color, -0.45), width: 1.7 }); };
  g.poly([[X(a), Y(0)], [X(b), Y(0)], [X(b) + 8, Y(0) + 40], [X(a) + 8, Y(0) + 40]], { fill: look.shadow, alpha: 0.12 });
  film(hill.short, look.blue, 0.1); film(hill.long, look.red); film(mid, look.green, 0.04); film((n) => Math.min(hill.long(n), mid(n)), look.yellow); film((n) => Math.min(hill.short(n), mid(n)), light(0, 0.7, 0.8), 0.06); film((n) => Math.min(hill.short(n), mid(n), hill.long(n)), look.cream);
  edge(hill.short, look.blue); edge(hill.long, look.red); edge(mid, look.green);
  range(150, (i) => { const n = a + i * 2; g.rect(X(n), Y(0), 2 * sx + (i < 149 ? 1.5 * g.px : 0), 28, { fill: wavelength(n + 1) }); }); g.rect(X(a), Y(0), X(b) - X(a), 28, { stroke: look.edge, width: 1.3 }).line([[X(a), Y(0) + 2.5], [X(b), Y(0) + 2.5]], { stroke: look.cream, thick: 1.6, alpha: 0.5 });
  const o = { size: 16, alpha: clamp(s.hills * 3 - 2) * (env.low ? 1 - s.hand : 1) }; const cones = env.low ? "" : " cones"; g.label("blue" + cones, [X(400), Y(1) - (env.tall ? 44 : 16)], { ...o, alpha: o.alpha * (1 - s.hand) * (env.tall || env.low ? 1 - clamp(s.k * 2) : 1), anchor: "start", color: shade(look.blue, -0.2) }).label("green" + cones, [X(crest(s)) - 12 - 12 * s.hand, Y(1) - 16], { ...o, anchor: "end", color: shade(look.green, -0.4) }).label("red" + cones, [X(LIFT.long) + 12, Y(1) - 16], { ...o, anchor: "start", color: shade(look.red, -0.2) });
}
