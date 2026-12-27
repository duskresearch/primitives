// A rubber band between two hands, the net of chains inside it, and the same band with a weight on it, warmed by a hair dryer.
// Stretch and heat follow the law for a net of crumpled chains: pull = G T (s - 1/s²), with s the length as a share of the slack one and T the heat above absolute zero.
import { TAU, add, clamp, dist, hash, lerp, phase, range, rad, solve, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { chain, hand, strand } from "./parts.mjs";

const L0 = 240, WIDE = 40, LOAD = 3 - 1 / 9;                                                 // 3 units are a millimeter: 80 mm slack. The weight stretches it to three times that at 20 °C
const stretch = (T) => solve((s) => s - 1 / (s * s) - (LOAD * 293) / (273 + T), 1.2, 4);
const thick = (s) => WIDE / Math.sqrt(s), half = (s) => thick(s) / 2 + 2 + 22 * (1 - phase(s, 1, 1.5));                  // rubber keeps its volume, so a longer band is a thinner one
const band = (s) => { const d = (L0 * s) / 2, h = half(s), e = d - h; return [...range(24, (i) => [lerp(-e, e, i / 23), -h]), ...range(13, (i) => [e + h * Math.sin((i / 12) * Math.PI), -h * Math.cos((i / 12) * Math.PI)]), ...range(24, (i) => [lerp(e, -e, i / 23), h]), ...range(13, (i) => [-e - h * Math.sin((i / 12) * Math.PI), h * Math.cos((i / 12) * Math.PI)])]; };

// ---- The net inside the band. Knots are a step apart when it is slack, and each chain is several times longer than that
const K = 0.06, STEP = 190, NX = 8, NY = 4, FAR = 3.2;
const knot = (i, j) => (i === -1 || i === 0) && j === 0 ? [i ? -95 : 95, 0] : [(i + 0.5) * STEP + 46 * spread(i * 13 + j, 1), j * 178 + 40 * spread(i * 13 + j, 2)];
const moved = ([x, y], s) => [x * s, y / Math.sqrt(s)];
const NET = range(2 * NX + 1, (q) => range(NY * 2 + 1, (w) => { const i = q - NX, j = w - NY, id = q * 20 + w, k = hash(id, 3), to = [[i + 1, j], ...(k < 0.42 ? [[i, j + 1]] : []), ...(k > 0.7 ? [[i + 1, j + 1]] : [])]; return to.map((t, n) => { const a = knot(i, j), b = knot(...t); return { a, b, id: id * 3 + n, long: i === -1 && j === 0 && n === 0 ? 1.004 * STEP * FAR : Math.max(560 + 120 * hash(id, n + 4), 1.05 * dist(moved(a, FAR), moved(b, FAR))), one: i === -1 && j === 0 && n === 0 }; }); })).flat(2);
const KNOTS = range(2 * NX + 2, (q) => range(NY * 2 + 2, (w) => knot(q - NX, w - NY))).flat();
function net(g, look, s, { t, heat = 1, one = 0, ways = 0, front = true, view, n }) {
  const edge = thick(s) / 2 / K, seen = (p) => p[0] > view[0] - 420 && p[0] < view[2] + 420 && p[1] > view[1] - 260 && p[1] < view[3] + 260, dim = 0.82 * one;
  const paint = (c, a, b) => { const back = mix(look.chain, look.rubber, 0.24 + 0.5 * hash(c.id, 6)); const taut = c.one ? phase(dist(a, b) / c.long, 0.95, 0.994) : 0, pts = chain(a, b, { long: c.long, seed: c.id + 2, t: t * (0.85 + 0.4 * hash(c.id, 7)) * 1.5, jiggle: 1.5 * heat, n }), line = pts.map((p, i) => { const u = i / (pts.length - 1); return [lerp(p[0], lerp(a[0], b[0], u), taut), lerp(p[1], lerp(a[1], b[1], u), taut)]; }); strand(g, look, line, { thick: 11, color: c.one && front ? mix(back, look.chain, one) : mix(back, look.rubber, dim), alpha: 1 }); };
  let hero; for (const c of NET) { const a = moved(c.a, s), b = moved(c.b, s); if (!seen(a) && !seen(b)) continue; if (Math.abs(a[1]) > edge - 14 && Math.abs(b[1]) > edge - 14) continue; if (c.one) hero = [c, a, b]; else paint(c, a, b); }
  if (hero && ways > 0.01) for (let i = 0; i < 16; i++) { const k = phase(ways, i * 0.045, 0.3 + i * 0.045); if (k > 0) g.line(chain(hero[1], hero[2], { long: hero[0].long, seed: 900 + i * 7, t: t + i, jiggle: 1.2, n: 60 }), { stroke: mix(look.chain, look.cream, 0.6), thick: 4.5, alpha: 0.5 * k, join: "round" }); }
  if (hero) paint(...hero);
  for (const q of KNOTS) { const p = moved(q, s); if (!seen(p) || Math.abs(p[1]) > edge - 12) continue; const h = front && Math.abs(q[0]) === 95 && q[1] === 0, c = mix(look.chain, look.rubber, h ? 0 : dim); g.circle(p, 13, { fill: shade(c, -0.45), stroke: look.edge, width: 1.2 }).circle(add(p, [-2, -2.6]), 8, { fill: c }); }
}

// ---- What the band hangs from, what hangs on it, and what warms it
const HOOK = -400, WARM = (k) => 20 + 62 * k ** 1.4, FROM = (k) => lerp(385, 118, k);
function hook(g, look) { const c = look.steel, p = [0, HOOK + 21]; g.circle(add(p, [4, 7]), 30, { fill: look.shadow, alpha: 0.35 }).circle(p, 30, { fill: g.radial(add(p, [-9, -10]), 38, [[0, shade(c, 0.7)], [0.4, shade(c, 0.2)], [1, shade(c, -0.4)]]), stroke: look.edge, width: 1.7 }).line([add(p, [-20, 9]), add(p, [20, -9])], { stroke: look.edge, thick: 8, cap: "butt" }); } // the head of a screw
function weight(g, look, y) { const c = mix(look.steel, look.carbon, 0.5), P = (pts) => g.poly(pts.map(([a, b]) => [a, y + b]), { fill: g.linear([-90, 0], [90, 0], [[0, shade(c, -0.2)], [0.16, shade(c, 0.2)], [0.3, shade(c, 0.62)], [0.42, shade(c, 0.1)], [0.7, shade(c, -0.25)], [0.92, shade(c, -0.5)], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1.7, join: "round" });
  const loop = range(20, (i) => { const a = -0.8 + (i / 19) * (TAU - 1.0) - Math.PI / 2 + 0.9; return [24 * Math.cos(a), y + 10 + 24 * Math.sin(a)]; }); g.line(loop, { stroke: look.edge, thick: 13 }).line(loop, { stroke: shade(c, 0.35), thick: 9 });
  P([[-16, 34], [16, 34], [20, 52], [-20, 52]]); P([[-20, 52], [20, 52], ...range(8, (i) => [lerp(26, 82, i / 7), lerp(56, 74, (i / 7) ** 2)]), [86, 86], [86, 214], [80, 222], [-80, 222], [-86, 214], [-86, 86], ...range(8, (i) => [lerp(-82, -26, i / 7), lerp(74, 56, (i / 7) ** 0.5)])]);
  g.line([[-86, y + 96], [86, y + 96]], { stroke: shade(c, -0.55), width: 1.2 }).line([[-86, y + 204], [86, y + 204]], { stroke: shade(c, -0.55), width: 1.2 }); g.type("500 g", [0, y + 154], 40, { anchor: "middle", base: "middle", fill: look.cream, weight: 600 }); }
function ruler(g, look) { const x = -250, c = look.wood, y0 = HOOK, w = 74; g.rect(x, y0 - 30, w, 960, { r: 5, fill: g.linear([x, 0], [x + w, 0], [[0, shade(c, 0.42)], [0.8, shade(c, 0.24)], [1, shade(c, -0.1)]]), stroke: look.edge, width: 1.6 });
  g.line(range(5, (i) => range(20, (j) => [x + 9 + i * 14 + 3 * spread(i + Math.floor(j / 4) * 7, 2), y0 - 26 + j * 50])), { stroke: shade(c, -0.1), width: 0.8, alpha: 0.4 }); for (let i = 0; i <= 60; i++) g.line([[x + w, y0 + i * 15], [x + w - (i % 2 ? 9 : 19), y0 + i * 15]], { stroke: look.edge, width: i % 2 ? 0.9 : 1.4 }); for (let i = 2; i <= 30; i += 2) g.type(String(i), [x + w - 25, y0 + i * 30], 19, { anchor: "end", base: "middle", fill: look.ink }); }
function dryer(g, look, x, y, k, t, air) { const c = look.tin, body = (p, f = c) => g.poly(p, { fill: g.linear([0, y - 70], [0, y + 70], [[0, shade(f, 0.1)], [0.25, shade(f, 0.5)], [0.6, f], [1, shade(f, -0.42)]]), stroke: look.edge, width: 1.7, join: "round" });
  if (k * air > 0.02) for (let i = 0; i < 6; i++) { const u = (t * 0.7 + i / 6) % 1, yy = y - 46 + 18.4 * i, x0 = x - 8 - 190 * u; g.line(range(14, (j) => [x0 - j * 7, yy + 6 * Math.sin(j * 0.55 + i + t * 5)]), { stroke: look.fire, thick: 5, alpha: 0.85 * k * air * Math.sin(u * Math.PI) }); }
  body([[x + 246, y + 40], [x + 318, y + 36], [x + 356, y + 268], [x + 340, y + 282], [x + 286, y + 288], [x + 272, y + 274]]); g.line([[x + 312, y + 284], [x + 322, y + 380], [x + 420, y + 520], [x + 700, y + 620]], { stroke: look.edge, thick: 16, join: "round" });
  body([[x + 70, y - 62], [x + 300, y - 72], ...range(9, (i) => [x + 300 + 62 * Math.sin((i / 8) * Math.PI), y - 72 * Math.cos((i / 8) * Math.PI)]), [x + 70, y + 62]]); body([[x, y - 50], [x + 74, y - 64], [x + 74, y + 64], [x, y + 50]], look.carbon); g.rect(x - 1, y - 45, 9, 90, { r: 3, fill: mix(look.carbon, look.fire, 0.9 * k) });
  g.rect(x + 262, y + 92, 26, 58, { r: 9, fill: look.squeeze, stroke: look.edge, width: 1.4 }).line(range(5, (i) => [[x + 306 + i * 9, y - 36 + 2 * i], [x + 306 + i * 9, y + 36 - 2 * i]]), { stroke: shade(c, -0.55), width: 1.6 }); if (k > 0) g.glow([x - 4, y], 90, look.fire, 0.5 * k * air); }

export default {
  ask: "Why does a rubber band snap back?",
  live: true, still: 1.4,
  opening: { s: 1, tilt: 0, hang: 0, warm: 0, one: 0, ways: 0, mark: 0 },
  frame: [-560, -300, 1120, 620], tall: [-330, -360, 660, 760],
  title: { set: { s: 3, tilt: 33 }, frame: [-560, -405, 1150, 718], tall: [-330, -400, 660, 720], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.8], at: "br" },
  beats: [
    { say: "Pull a rubber band, and it pulls back. Let go, and it is as short as before.", set: {}, frame: [-470, -290, 940, 560], tall: [-300, -330, 600, 640], at: "bc" },
    { say: "Inside are long molecules, all crumpled up. They never stop jiggling, and here and there two of them are tied together. (They are drawn millions of times too big.)", set: {}, frame: [-29, -62.5, 58, 36.2], tall: [-15, -66, 30, 44], room: [0, 0, 1, 1], at: "bl" },
    { say: "Tied like this, nearly all of a rubber band is one molecule.", size: "l", set: {}, frame: [-62, -103, 124, 77.5], tall: [-30, -80, 60, 58], room: [0, 0, 1, 1], tallRoom: [0, 0.16, 1, 1], at: "tc" },
    { say: "Pull the band longer, and every chain in it is pulled straighter.", set: { s: 2.9 }, frame: [-36, -42, 72, 45], tall: [-22, -42, 44, 52], room: [0, 0, 1, 1], tallRoom: [0, 0.12, 1, 1], at: "tl" },
    { say: "Look at one chain. There is only one way for it to be straight.", set: { s: 3.2, one: 1 }, frame: [-26, -33.5, 52, 32.5], tall: [-22, -38, 44, 50], room: [0, 0, 1, 1], tallRoom: [0, 0.12, 1, 1], at: "tc" },
    { say: "There are thousands of ways to be crumpled. Every jiggle tries another one, so the chain folds up again and drags its ends together.", set: { s: 1.15, one: 1, ways: 1 }, frame: [-17, -47, 38, 24], tall: [-12, -56, 24, 36], at: "bl" },
    { say: "Heat makes the chains jiggle harder. So warm a stretched band and it grows shorter, and lifts the weight.", set: { s: 3, hang: 1, warm: 0.92, mark: 1 }, frame: [-280, -470, 720, 990], tall: [-270, -470, 640, 1010], at: "l" },
    { say: "The chains in a stretched band never stop jiggling, and jiggling crumples them. All of them folding up at once is the pull you feel.", set: { s: 3, hang: 1, warm: 0.92 }, frame: [-38, -76, 96, 62], tall: [-30, -80, 60, 84], at: "r" },
  ],
  play: { say: "Lift the weight by 3 centimeters without touching it. Then give it a tug.", set: { warm: 0.2, mark: 1 }, frame: [-280, -470, 860, 990], tall: [-270, -470, 770, 1030], at: "l" },
  handles: [{ key: "warm", min: 0, max: 1, label: "How close the hair dryer is", value: (s) => { const up = (stretch(20) - stretch(WARM(s.warm))) * 8; return `The band is at ${Math.round(WARM(s.warm))} °C and the weight has gone up ${up.toFixed(1)} centimeters`; }, from: 9, at: (s) => [FROM(s.warm) + 40, DRY] }],
  buttons: [{ name: "tug", label: "Tug the weight", from: 9, lasts: 4, says: "The weight bounces a few times and comes to rest where it was" }],
  draw(g, s, env) {
    const { look, view, px } = env, t = env.t ?? 0, wide = view[2] - view[0], h = phase(s.hang, 0, 0.8), T = WARM(s.warm), tug = env.since?.tug ?? Infinity, pull = env.hands && tug < 6 ? 0.42 * Math.exp(-tug / 1.1) * Math.sin(tug * 9.4) * clamp(tug * 4) : 0;
    const st = lerp(s.s, stretch(T) + pull, phase(s.hang, 0.35, 1)), ang = lerp(-s.tilt, 90, h), end = (L0 * st) / 2, mid = [0, lerp(0, HOOK + end, h)];
    const air = phase(wide, 175, 320); if (s.hang > 0) { const away = 1 - phase(s.hang, 0.5, 1); g.with({ at: [-900 * away, 0] }, () => ruler(g, look)); g.with({ at: [0, 900 * away] }, () => { if (s.mark > 0) { const y = HOOK + 3 * L0 + 86; g.line([[-250, y], [124, y]], { stroke: look.ink, width: 1.6, dash: [7, 6], alpha: s.mark }).label("at 20 °C", [134, y], { size: env.low ? 13 : 15, anchor: "start", alpha: s.mark }); if (env.hands) g.label(`up ${((stretch(20) - stretch(T)) * 8).toFixed(1)} cm`, env.low ? [134, y + 21 * px] : [104, Math.min(y - Math.max(34, 27 * px), HOOK + L0 * st + 86)], { size: 22, serif: true, anchor: "start" }); } }); }
    g.with({ at: mid, rot: rad(ang) }, () => {
      const pts = band(st), w = thick(st), c = look.rubber, close = 1 - phase(wide, 130, 210), ring = [...pts, pts[0], pts[1]];
      g.line(ring, { stroke: look.edge, thick: w + 3.4 * px, join: "round" }).line(ring, { stroke: shade(c, -0.2), thick: w, join: "round" }).line(ring, { stroke: c, thick: w * 0.72, join: "round" });
      if (close < 1) { const lift = [-0.707 * Math.cos(rad(ang)) - 0.707 * Math.sin(rad(ang)), 0.707 * Math.sin(rad(ang)) - 0.707 * Math.cos(rad(ang))]; g.line(ring.map((p) => add(p, lift, w * 0.24)), { stroke: shade(c, 0.42), thick: w * 0.13, join: "round", alpha: 0.9 * (1 - close) }); }
      if (close > 0) { const y = half(st), r = rad(-ang), far = range(4, (i) => [[view[0], view[1]], [view[2], view[1]], [view[2], view[3]], [view[0], view[3]]][i]).map((p) => { const q = [p[0] - mid[0], p[1] - mid[1]]; return [q[0] * Math.cos(r) - q[1] * Math.sin(r), q[0] * Math.sin(r) + q[1] * Math.cos(r)]; }), box = (sg) => [Math.min(...far.map((p) => p[0])) / K, (Math.min(...far.map((p) => p[1])) - sg * y) / K, Math.max(...far.map((p) => p[0])) / K, (Math.max(...far.map((p) => p[1])) - sg * y) / K], n = px * 16 < 1.1 ? 64 : 34;
        for (const sg of [1, -1]) { const b = box(sg); if (b[3] < -w / 2 / K || b[1] > w / 2 / K) continue; const e = w / 2; g.with({ clip: [[-end, sg * y - e], [end, sg * y - e], [end, sg * y + e], [-end, sg * y + e]], alpha: close }, () => { g.rect(-end, sg * y - e, end * 2, w, { fill: g.linear([0, sg * y - e], [0, sg * y + e], [[0, shade(c, 0.1)], [0.5, c], [1, shade(c, -0.22)]]) }); g.with({ at: [0, sg * y], scale: [sg < 0 ? K : -K, K] }, () => net(g, look, st, { t, heat: 0.8 + 0.7 * s.warm, one: s.one, front: sg < 0, ways: sg < 0 ? s.ways : 0, view: sg < 0 ? b : [-b[2], b[1], -b[0], b[3]], n })); }); g.line([[[-end, sg * y - e], [end, sg * y - e]], [[-end, sg * y + e], [end, sg * y + e]]], { stroke: look.edge, width: 1.8 }); } }
      if (h < 1 && wide > 150) for (const side of [-1, 1]) hand(g, look, { at: [side * (end - 6 + 1500 * phase(s.hang, 0, 0.45)), 0], flip: side < 0, scale: 3.3, rot: -side * 0.12, sleeve: 420 });
    });
    if (s.hang > 0) { const away = 1 - phase(s.hang, 0.5, 1); g.with({ at: [0, -500 * away] }, () => hook(g, look)); g.with({ at: [0, 900 * away] }, () => weight(g, look, HOOK + 2 * end - 6)); g.with({ at: [900 * away, 0] }, () => dryer(g, look, FROM(s.warm), DRY, clamp(0.25 + s.warm), t, air)); }
    if (s.hang > 0.9 && air < 1) for (let i = 0; i < 7; i++) { const u = (t * 0.5 + i / 7) % 1; g.line(range(16, (j) => [36 - 46 * u - j * 1.6, view[1] + ((i + 0.5) / 7) * (view[3] - view[1]) + 1.3 * Math.sin(j * 0.5 + i + t * 5)]), { stroke: look.fire, thick: 1, alpha: 0.7 * (1 - air) * Math.sin(u * Math.PI) }); }
  },
  notes: {
    answer: "Rubber is made of long, crumpled molecules tied together here and there. They jiggle all the time. Stretching pulls them straight, but there is only one way to be straight and thousands of ways to be crumpled, so the jiggling soon folds them up again. That pull is called rubber elasticity.",
    meet: [
      ["Your lips", "Stretch a wide rubber band fast, then touch it to your lips. It is warm. Let it shrink and touch it again. It is cool."],
      ["Tires", "Raw rubber turns sticky in summer. Charles Goodyear found around 1839 that sulfur and heat tie its chains together and cure that."],
      ["The name", "In England around 1770, people used it to rub out pencil marks, so they called it rubber."],
    ],
    number: ["1", "That is about how many molecules there are in a rubber band. Nearly all of its chains are tied together into one."],
    wrong: ["Stretching pulls the atoms in rubber apart.", "The links in a chain hardly stretch at all. The chains only unfold, which is why rubber can grow several times longer."],
    about: { name: "Rubber elasticity", wiki: "https://en.wikipedia.org/wiki/Rubber_elasticity" }, see: ["materials/plastic", "mechanics/spring", "motion/energy", "cooking/gluten"],
  },
};
const DRY = -40;
