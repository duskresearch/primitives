// A tank, a pumpkin, and a pumpkin made of water. Ten units are one centimeter: the pumpkin is 30 cm wide, the grape 2 cm.
// The water pumpkin is water, so inside the tank nothing shows of it but the line drawn around it. It turns to glass as it comes out.
import { TAU, clamp, lerp, part, phase, polar, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bend, depth, pan, pushes, round, splash, wave } from "./parts.mjs";

const A = 150, C = 118, HEAVY = 0.7, GRAPE = 1.085, FLOOR = 340, HALF = 480, RISE = 19.3; // RISE: how far the whole pumpkin lifts the water of this tank
const EQ = 32.3, W0 = 94, LY = 158, SX = 1230, TX = 1660, SHOP = 870, TOP = 200, TINY = 0.08;          // EQ: middle of the floating pumpkin below the surface. W0: arrow for the weight of the water pumpkin
const INSIDE = bend([[-HALF, -75], [-HALF, FLOOR], [HALF, FLOOR], [HALF, -75]], 62, 14);
/** The share of the pumpkin that is under water, when its middle is at y. */
const under = (y, level) => { const h = clamp((y + C - level) / (2 * C)); return h * h * (3 - 2 * h); };
/** Where the water stands, with the pumpkin at fy (or null) and the water pumpkin at ly. */
const levelOf = (fy, ly) => { let l = 0; for (let i = 0; i < 5; i++) l = RISE * (HEAVY - (fy == null ? 0 : under(fy, l)) + 1 - (ly == null ? 0 : under(ly, l))); return l; };

// ---- the shape of a pumpkin: seven lobes, painted from the sides to the middle
const LOBES = [-3, 3, -2, 2, -1, 1, 0].map((i) => { const a = (i * 26 * Math.PI) / 180, c = Math.cos(a), k = Math.abs(i); return { i, x: 105 * Math.sin(a), y: [6, 1, 0, 5][k], w: 38 + 20 * c, h: [112, 113, 106, 90][k] }; });
const oval = (l, n = 72) => range(n, (i) => [l.x + l.w * Math.cos((i / n) * TAU), l.y + l.h * Math.sin((i / n) * TAU)]);
const inLobe = (p, l) => ((p[0] - l.x) / l.w) ** 2 + ((p[1] - l.y) / l.h) ** 2 < 1;
const SKIN = range(180, (i) => { const a = (i / 180) * TAU, d = [Math.cos(a), Math.sin(a)]; let r = 0; for (const l of LOBES) { const q = (d[0] / l.w) ** 2 + (d[1] / l.h) ** 2, b = (d[0] * l.x) / l.w ** 2 + (d[1] * l.y) / l.h ** 2, c = (l.x / l.w) ** 2 + (l.y / l.h) ** 2 - 1, k = b * b - q * c; if (k >= 0) r = Math.max(r, (b + Math.sqrt(k)) / q); } return [d[0] * r, d[1] * r]; });
const RIBS = LOBES.flatMap((l) => { const front = LOBES.filter((m) => Math.abs(m.i) < Math.abs(l.i)), runs = [[]]; for (const p of [...oval(l, 120), oval(l, 120)[0]]) if (front.some((m) => inLobe(p, m))) { if (runs.at(-1).length) runs.push([]); } else runs.at(-1).push(p); return runs.filter((r) => r.length > 2); });
const low = ([x, y]) => [x, -88 + (y + 88) * 0.72];
const STEM = [...through([[-19, -94], [-11, -110], [-9, -126], [-1, -143], [17, -154.5]].map(low), 8), ...through([[26, -142.5], [14, -130], [11, -112], [20, -94]].map(low), 8), ...[[6, -88], [-6, -88]].map(low)];
const EGG = range(60, (i) => [11 * Math.cos((i / 60) * TAU), 13 * Math.sin((i / 60) * TAU)]);

export default {
  ask: "Why does a heavy pumpkin float while a tiny grape sinks?",
  live: true, still: 1.4,
  opening: { fr: 0, lu: 0, fx: 185, fy: EQ, mark: 0, part: 0, pushes: 0, sum: 0, weigh: 0, hole: 0, gx: 60, gy: FLOOR - 13 },
  frame: [-444, -200, 888, 555], tall: [22, -176, 326, 536],
  title: { set: { gy: 236 }, frame: [-444, -252, 888, 555], tall: [22, -176, 326, 536], room: [0, 0, 1, 1], tallRoom: [0, 0.24, 1, 1], at: "tl" },
  beats: [
    { say: "Make a pumpkin out of water, the same size, and weigh the two. The water is heavier.", at: "r", set: { fr: 1, lu: 1 }, frame: [880, -275, 700, 540], tall: [905, -640, 650, 942] },
    { say: "Do the same with a grape. This time the water is lighter.", at: "l", set: { fr: 1, lu: 1 }, frame: [TX - 31, TOP - 41, 62, 50], tall: [TX - 28, TOP - 64, 56, 81] },
    { say: "In water, a pumpkin made of water stays wherever you leave it.", at: "tr", size: "l", set: { fr: 1, mark: 1, gx: -50 }, room: [0, 0, 1, 1], frame: [-560, -250, 940, 612], tall: [-345, -148, 350, 508] },
    { say: "Something must be holding it up. The water around it pushes from every side, and harder where it is deeper. So the push from below wins.", at: "tr", room: [0, 0, 1, 1], set: { fr: 1, mark: 1, pushes: 1, gx: -50 }, frame: [-520, -215, 700, 562], tall: [-363, -196, 386, 556] },
    { say: "Add up all those pushes and one is left, straight up. The water pumpkin stays still, so that push is exactly as strong as its weight.", at: "tr", set: { fr: 1, mark: 1, sum: 1, weigh: 1, gx: -50 }, room: [0, 0, 1, 1], frame: [-560, -215, 880, 576], tall: [-335, -118, 330, 478] },
    { say: "Now put the real pumpkin there. The water around it hasn't changed, so the push is the same. But this pumpkin weighs less, so up it goes.", at: "tr", room: [0, 0, 1, 1], set: { fr: 0, lu: 1, fx: -170, fy: LY, sum: 1, weigh: 1, gx: -50 }, frame: [-560, -215, 880, 576], tall: [-335, -118, 330, 478] },
    { say: "As it comes out, it pushes less water aside and gets less push. It stops when the push equals its weight.", at: "tr", set: { fr: 0, lu: 1, fx: -170, fy: EQ + RISE, sum: 1, weigh: 1, hole: 1, gx: -50 }, frame: [-400, -165, 680, 425], tall: [-335, -200, 330, 560], room: [0, 0, 1, 1] },
    { say: "Weigh the water from the hole it makes. It matches the whole pumpkin. A grape can't push aside its own weight of water, even all the way under, so it sinks.", at: "r", set: { fr: 1, lu: 1, part: 1 }, frame: [880, -275, 700, 540], tall: [905, -640, 650, 942] },
  ],
  play: { say: "Find the depth where the push on the pumpkin stops growing, and let go. Then try to make the grape float.", at: "bl", room: [0, 0.05, 1, 0.77], set: { fr: 0, lu: 0, part: 0, fx: 150, fy: 175, sum: 1, weigh: 1, gx: -27, gy: 60 }, frame: [-470, -275, 940, 640], tall: [-72, -270, 400, 630] },
  handles: [
    { key: "fy", min: -128, max: FLOOR - C, label: "Height of the pumpkin", from: 9, value: (s, env) => { const p = place(s, env), u = under(p.fruit[1], p.level); return u < 0.005 ? "The pumpkin hangs above the water, and the water gives it no push" : `${Math.round(100 * u)} percent of the pumpkin is under water, and the push is ${Math.round((100 * u) / HEAVY)} percent of its weight`; }, at: (s, env) => { const p = place(s, env); return [p.fruit[0] + 14, p.fruit[1] - 126]; } },
    { key: "gy", min: -200, max: FLOOR - 13, label: "Height of the grape", from: 9, value: (s, env) => { const y = sinking(s, env).y, h = place(s, env).level - y; return h > 13 ? `The grape is ${Math.round(h / 10)} centimeters above the water` : h > -13 ? "The grape is half in the water, and the push is too small to hold it" : `The grape is ${y > FLOOR - 16 ? "on the bottom" : "under water"}, and the push is ${Math.round(100 / GRAPE)} percent of its weight`; }, at: (s, env) => [s.gx, sinking(s, env).y] },
  ],
  buttons: [{ name: "go", label: "Let go", from: 9, lasts: 5, says: "The pumpkin bobs up and down and comes to rest floating" }],
  strip: [1, 4, 6, 8],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, p = place(s, env), { fruit, lump, level, bal } = p, V = env.view;
    // the tank
    if (V[0] < HALF + 60) pan(g, look, INSIDE, { level, t, wall: 16, back: false, amp: 2 });
    // the counter, the grocer's scales and a set small enough for a grape
    const slope = tiltOf(GRAPE, 1, 1 + GRAPE), small = { at: [TX, TOP], k: TINY }, shop = V[2] > SHOP - 20;
    if (shop) { counter(g, look); scales(g, look, [SX, TOP], 1, bal, "back"); }
    // the pumpkin
    const wetF = fruit[0] < HALF, wetL = lump[0] < HALF;
    if (fruit[0] + A + 20 > V[0] && fruit[0] - A - 20 < V[2]) g.with({ at: fruit }, () => pumpkin(g, look));
    if (wetF) g.with({ at: fruit }, () => { const y = level - fruit[1]; if (y < C) { g.with({ clip: SKIN }, () => g.rect(-A - 20, y, 2 * A + 40, 400, { fill: depth(g, look, y, 420, 0.13) })); const c = at2(y); if (c) g.line(range(25, (i) => { const x = lerp(-c, c, i / 24); return [x, y + wave(x + fruit[0], t, 2) + 3 * Math.sqrt(1 - (x / c) ** 2)]; }), { stroke: look.foam, thick: 2, cap: "butt" }); } });
    if (s.hole > 0) g.with({ clip: [[-900, level + 4], [900, level + 4], [900, 900], [-900, 900]], alpha: s.hole }, () => g.with({ at: fruit }, () => g.line([...SKIN, SKIN[0]].map(([x, y]) => [x * 1.045, y * 1.05]), { stroke: look.foam, width: 2.2, dash: [9, 6] })));
    // the pumpkin of water: glass above the surface, a drawn line below it
    const cut = lerp(-C - 60, -EQ, smooth(s.part));
    if (!wetL || lump[1] - C - 40 < level) { const draw = () => glass(g, look, SKIN, RIBS, A, cut); wetL ? g.with({ clip: [[-9e3, -9e3], [9e3, -9e3], [9e3, level], [-9e3, level]] }, () => g.with({ at: lump }, draw)) : g.with({ at: lump }, draw); }
    if (wetL && s.mark > 0) g.with({ clip: [[-9e3, level], [9e3, level], [9e3, 9e3], [-9e3, 9e3]] }, () => g.with({ at: lump, alpha: s.mark }, () => { g.poly(SKIN, { fill: look.foam, alpha: 0.1 }).line(RIBS, { stroke: look.foam, width: 1.1, alpha: 0.55 }).poly(STEM, { stroke: look.foam, width: 1.4, alpha: 0.8 }).line([...SKIN, SKIN[0]], { stroke: look.foam, width: 2.2, dash: [9, 6] }); }));
    if (shop) { scales(g, look, [SX, TOP], 1, bal, "front"); scales(g, look, small.at, TINY, slope, "back"); const e = pans(slope); g.with({ at: small.at, scale: TINY }, () => { g.with({ at: [e[0][0], e[0][1] + 8 - 13 / TINY], scale: 1 / TINY }, () => grape(g, look)); g.with({ at: [e[1][0], e[1][1] + 8 - 13 / TINY], scale: 1 / TINY }, () => glass(g, look, EGG, [], 12, -99)); }); scales(g, look, small.at, TINY, slope, "front"); }
    // the grape in the tank
    if (V[0] < HALF) { const q = sinking(s, env); if (FLOOR - 13 - q.y < 30) g.shadow([s.gx + 2, FLOOR - 1], 13, 2.6, 0.5); g.with({ at: [s.gx, q.y] }, () => { grape(g, look); if (q.y > level - 13) g.with({ clip: EGG }, () => g.rect(-14, level - q.y, 28, 40 + q.y, { fill: depth(g, look, level - q.y, 420, 0.16) })); }); if (q.hit && q.t > 0) burst(g, look, [s.gx, level], 9, q.t); }
    // the pushes, one by one and added up
    const body = s.fr < 0.5 && s.lu > 0.5 ? fruit : s.mark > 0 ? lump : fruit;
    if (s.pushes > 0) pushes(g, look, range(90, (i) => [lump[0] + 152 * Math.cos((i / 90) * TAU), lump[1] + 119 * Math.sin((i / 90) * TAU)]), level, { long: 0.2 * s.pushes, gap: 43, thick: 6, least: 2, off: 5, alpha: smooth(s.pushes) });
    if (s.sum > 0 && s.weigh > 0) forces(g, look, body, W0 * under(body[1], level) * smooth(s.sum), W0 * lerp(1, HEAVY, clamp((s.lu > 0 || s.mark < 1) ? Math.max(1 - s.mark, 0) : 0)) * smooth(part(s.weigh, 0.35, 1)), clamp(s.sum * 3));
    if (p.hit && p.t > 0) { burst(g, look, [fruit[0] - 120, level], 26, p.t); burst(g, look, [fruit[0] + 120, level], 26, p.t); }
  },
  notes: {
    answer: "Water pushes up on anything in it, exactly as hard as the water it pushes aside is heavy. A pumpkin weighs less than a pumpkin of water, so it rises until the push equals its weight. A grape weighs a little more than a grape of water, so it sinks. The push is called buoyancy, and the rule is named after Archimedes.",
    meet: [
      ["Peeling an orange", "An orange floats with its peel on and sinks without it. The peel is full of tiny pockets of air, so it takes up a lot of room and weighs very little."],
      ["Icebergs", "Ice weighs about nine tenths as much as the same size of sea water. So about nine tenths of an iceberg is under water."],
      ["The Dead Sea", "Its water is so salty that a liter weighs about 1.24 kilograms. You push aside your own weight while about a fifth of you is still dry."],
      ["Hot air balloons", "Air pushes up in the same way. The hot air in a balloon weighs less than cool air that fills the same space, so the balloon goes up."],
    ],
    number: ["1 kg", "What a liter of water weighs. Push a liter aside, and the water pushes you up hard enough to hold one kilogram."],
    wrong: ["Heavy things sink and light things float.", "What counts is the weight next to the same size of water. A great log floats, and a grain of sand sinks."],
    about: { name: "Buoyancy", wiki: "https://en.wikipedia.org/wiki/Buoyancy" }, see: ["water/hull", "water/siphon", "mechanics/leverage"],
  },
};

// ---- where everything is
/** Over the wall of the tank and down onto a pan: up first, then across, then down. */
const carry = (a, b, u, up) => { const k = smooth(part(u, 0.12, 0.88)); return [lerp(a[0], b[0], k), lerp(a[1], b[1], smooth(u)) - up * Math.sin(Math.PI * u) ** 0.8]; };
/** How far the beam turns for two weights. A stop holds it at nine degrees. */
const tiltOf = (l, r, all) => { const k = (r - l) / all, a = Math.atan(3 * k); return Math.sign(a) * 0.157 * (1 - Math.exp(-Math.abs(a) * 9)); };
const pans = (a) => [-1, 1].map((k) => [k * 190 * Math.cos(a), -192 + k * 190 * Math.sin(a)]);
function place(s, env) {
  const uf = part(s.fr, 0, 0.62), ul = part(s.lu, 0.35, 1), since = env?.since?.go ?? Infinity, go = since < Infinity && env?.hands ? bobbing(s.fy, since * 0.8) : null;
  const wl = lerp(1, HEAVY, smooth(s.part)), bal = tiltOf(HEAVY * phase(uf, 0.9, 1), wl * phase(ul, 0.9, 1), 1 + HEAVY), e = pans(bal), y0 = go ? go.y : s.fy;
  const fruit = carry([s.fx, y0], [SX + e[0][0], TOP + e[0][1] + 8 - C], uf, 300), lump = carry([-170, LY], [SX + e[1][0], TOP + e[1][1] + 8 - C], ul, 600);
  const level = levelOf(fruit[0] < HALF ? fruit[1] : null, lump[0] < HALF ? lump[1] : null), still = 1 - clamp(Math.abs(fruit[1] - level - EQ) / 14);
  if (uf === 0 && !go) fruit[1] += wave(fruit[0], env?.t ?? 0, 3) * still;
  return { fruit, lump, level, bal, hit: go?.hit, t: go?.hit ? since * 0.8 - go.hit : 0 };
}
/** The pumpkin after it is let go, step by step: its weight, the push of the water, the water it has to shove out of the way. Units per second. */
function bobbing(y, T) {
  let v = 0, hit = null; const dt = 1 / 240, dry = under(y, levelOf(y, LY)) < 0.02;
  for (let t = 0; t < Math.min(T, 4.2); t += dt) { const l = levelOf(y, LY), f = under(y, l), m = HEAVY + 0.5 * f; v += ((9810 * (HEAVY - f) - f * v * (0.0019 * Math.abs(v) + 2.5)) / m) * dt; y = Math.min(FLOOR - C, y + v * dt); if (hit == null && (dry ? f > 0.03 : f < 0.97 && Math.abs(v) > 150)) hit = t; }
  return { y, hit };
}
function sinking(s, env) {
  const since = env?.since?.go ?? Infinity; let y = s.gy, v = 0, hit = null; if (!(since < Infinity) || !env?.hands) return { y };
  const T = Math.min(since * 0.8, 4.2); for (let t = 0, dt = 1 / 240; t < T && y < FLOOR - 13; t += dt) { if (y < 0) v += 9810 * dt; else { if (hit == null && s.gy < -10) hit = t; v += ((770 - 0.0135 * v * Math.abs(v)) / 1.46) * dt; } y = Math.min(FLOOR - 13, y + v * dt); }
  return { y, hit, t: hit == null ? 0 : since * 0.8 - hit };
}
const at2 = (y) => { let m = 0; for (const [a, b] of SKIN) if (Math.abs(b - y) < 4) m = Math.max(m, Math.abs(a)); return m; };

// ---- drawings
function pumpkin(g, look) {
  const P = mix(look.brass, look.dye, 0.5), S = mix(look.timber, look.water, 0.42);
  g.line([...SKIN, SKIN[0]], { stroke: look.edge, width: 4 });
  const stem = () => { g.poly(STEM, { fill: g.linear([-18, 0], [22, 0], [[0, shade(S, 0.25)], [0.4, S], [1, shade(S, -0.45)]]), stroke: look.edge, width: 1.3 }).line([[[-12, -94], [-5, -112], [-3, -128], [4, -142]], [[-1, -92], [2, -112], [4, -128], [12, -144]], [[9, -93], [7, -112], [9, -127], [18, -140]]].map((l) => through(l.map(low), 8)), { stroke: shade(S, -0.55), width: 1, alpha: 0.8 }).ellipse(low([21.5, -148.5]), 6.6, 4, { fill: shade(S, 0.5), stroke: look.edge, width: 1 }, 0.95); };
  for (const l of LOBES) {
    if (l.i === 0) stem();
    const k = 0.1 - 0.095 * (l.i + 3) * 0.7, c = shade(P, k);
    g.ellipse([l.x, l.y], l.w, l.h, { fill: g.linear([l.x - l.w, 0], [l.x + l.w, 0], [[0, shade(c, -0.3)], [0.18, shade(c, 0.02)], [0.42, shade(c, 0.2)], [0.7, c], [1, shade(c, -0.36)]]), stroke: shade(P, -0.62), width: 1.3 });
    g.line(range(15, (j) => polar(1, 0, [l.x - l.w * 0.34 * Math.cos(((j / 14 - 0.5) * 2.5)) , l.y + l.h * 0.96 * Math.sin((j / 14 - 0.5) * 2.5)])), { stroke: shade(c, -0.2), width: 0.9, alpha: 0.5 });
  }
  g.with({ clip: SKIN }, () => { g.rect(-A, -C, 2 * A, 2 * C, { fill: g.linear([-60, -C], [50, C], [[0, alpha(look.foam, 0.2)], [0.35, alpha(look.foam, 0)], [0.6, alpha(look.edge, 0)], [1, alpha(look.edge, 0.34)]]) }); g.ellipse([-56, -62], 9, 27, { fill: look.foam, alpha: 0.42 }, 0.2).ellipse([-93, -46], 5, 17, { fill: look.foam, alpha: 0.28 }, 0.25); });
}
/** The same shape made of water, held up in the air: seen by its edges, with the light gathered low on the far side. cut: everything above this height is gone. */
function glass(g, look, skin, ribs, R, cut) {
  const top = skin === SKIN ? -160 : -20, y = Math.max(top, cut), c = y > -C ? at2(y) : 0, w = look.water;
  g.with({ clip: [[-R * 2, y], [R * 2, y], [R * 2, R * 2], [-R * 2, R * 2]] }, () => {
    if (skin === SKIN) g.poly(STEM, { fill: alpha(mix(w, look.foam, 0.3), 0.75), stroke: mix(w, look.foam, 0.7), width: 1.5 });
    g.poly(skin, { fill: g.linear([-R * 0.6, -R], [R * 0.45, R * 0.9], [[0, mix(w, look.foam, 0.42)], [0.4, w], [1, mix(w, look.deep, 0.85)]]) });
    g.with({ clip: skin }, () => {
      g.line([...skin, skin[0]], { stroke: look.deep, thick: R * 0.2, alpha: 0.42 }).circle([R * 0.34, R * 0.3], R * 0.62, { fill: g.radial([R * 0.34, R * 0.3], R * 0.62, [[0, alpha(look.foam, 0.62)], [0.5, alpha(look.foam, 0.22)], [1, alpha(look.foam, 0)]]) });
      g.line(ribs, { stroke: look.foam, width: 1.2, alpha: 0.6 });
      const k = skin === SKIN ? 1 : R / A * 1.04; g.ellipse([-58 * k, -58 * k], 11 * k, 32 * k, { fill: look.foam, alpha: 0.9 }, 0.22).ellipse([-98 * k, -36 * k], 6 * k, 18 * k, { fill: look.foam, alpha: 0.7 }, 0.2);
    });
    g.line([...skin, skin[0]], { stroke: mix(w, look.foam, 0.75), width: 2 });
  });
  if (c > 1 && skin === SKIN) g.line([[-c, y], [c, y]], { stroke: look.foam, thick: 3, cap: "butt" }).line([[-c + 3, y + 4], [c - 3, y + 4]], { stroke: look.foam, thick: 5, alpha: 0.3, cap: "butt" });
}
/** A shop counter, seen from the front: one thick board. */
function counter(g, look) {
  const T = look.timber, x0 = Math.max(SHOP, g.env.view[0] - 20), x1 = g.env.view[2] + 20; if (x1 < SHOP) return;
  g.rect(x0, TOP + 50, x1 - x0, 12, { fill: look.edge, alpha: 0.4 }).rect(x0, TOP, x1 - x0, 50, { fill: g.linear([0, TOP], [0, TOP + 50], [[0, shade(T, 0.34)], [0.07, shade(T, 0.12)], [0.16, T], [0.8, shade(T, -0.16)], [1, shade(T, -0.4)]]) });
  g.line(range(12, (j) => range(81, (i) => { const x = lerp(SHOP, 2500, i / 80); return [x, TOP + 8 + j * 3.4 + 1.3 * Math.sin(x * 0.011 + j * 1.9) + 0.7 * Math.sin(x * 0.043 + j)]; })), { stroke: shade(T, -0.45), width: 1, alpha: 0.4 });
  g.line([[x0, TOP], [x1, TOP]], { stroke: look.edge, width: 1.7 }).line([[x0, TOP + 50], [x1, TOP + 50]], { stroke: look.edge, width: 1.7 }).line([[x0, TOP], [x0, TOP + 50]], { stroke: look.edge, width: 1.7 });
}
function grape(g, look) {
  const c = "#6b4a76"; // a black grape: the one color this field does not have
  g.ellipse([0, 0], 11, 13, { fill: g.radial([-1, -1], 14, [[0, shade(c, 0.34)], [0.5, c], [0.86, shade(c, -0.42)], [1, shade(c, -0.2)]], [-4, -5]), stroke: look.edge, width: 1.5 });
  g.with({ clip: EGG }, () => g.ellipse([4.5, 6], 5.6, 5, { fill: g.radial([4.5, 6], 6, [[0, alpha(mix(c, look.foam, 0.4), 0.5)], [1, alpha(c, 0)]]) }, -0.6).ellipse([-4.4, -5.4], 2, 3.2, { fill: look.foam, alpha: 0.7 }, 0.5).ellipse([-7.2, 0.6], 0.9, 2.6, { fill: look.foam, alpha: 0.3 }, 0.1));
  g.poly([[-1.5, -12.6], [-0.9, -15.4], [0.9, -16.6], [1.5, -15.6], [0.9, -14.6], [1.7, -12.6]], { fill: look.timber, stroke: look.edge, width: 1.1 });
}
/** Grocer's scales. The beam and the bar below it always stay side by side, so the pans never tip. */
function scales(g, look, at, k, a, which) {
  const e = pans(a), low = [-1, 1].map((q) => [q * 190 * Math.cos(a), -54 + q * 190 * Math.sin(a)]), I = look.iron, B = look.brass;
  g.with({ at, scale: k }, () => {
    if (which === "back") {
      g.shadow([10, 1], 200, 9, 0.5);
      const bar = (p, q, w) => g.line([p, q], { stroke: look.edge, thick: w + 2.6 * g.px }).line([p, q], { stroke: I, thick: w }).line([[p[0], p[1] - w * 0.24], [q[0], q[1] - w * 0.24]], { stroke: shade(I, 0.5), thick: w * 0.22 });
      bar(low[0], low[1], 9);
      g.poly([[-168, 0], [-168, -11], [-150, -17], [-66, -24], [-36, -44], [-25, -84], [-22, -140], [22, -140], [25, -84], [36, -44], [66, -24], [150, -17], [168, -11], [168, 0]], { fill: round(g, [-60, 0], [70, 0], I, 0.8), stroke: look.edge, width: 1.6 }).line([[-166, -10], [166, -10]], { stroke: shade(I, 0.5), width: 1.2, alpha: 0.7 });
      bar([-190 * Math.cos(a), -128 - 190 * Math.sin(a)], [190 * Math.cos(a), -128 + 190 * Math.sin(a)], 14);
      for (const i of [0, 1]) { const x = e[i][0]; g.rect(x - 6, e[i][1] + 14, 12, low[i][1] - e[i][1] - 6, { fill: round(g, [x - 6, 0], [x + 6, 0], B), stroke: look.edge, width: 1.3 }); for (const y of [low[i][1], low[i][1] - 74]) g.circle([x, y], 9, { fill: g.radial([x, y], 10, [[0, shade(B, 0.5)], [0.6, B], [1, shade(B, -0.4)]], [x - 3, y - 4]), stroke: look.edge, width: 1.2 }).circle([x, y], 2.6, { fill: shade(B, -0.6) }); }
      // the needle and its little dial
      const o = [0, -128], arc = (r, p, q) => range(13, (i) => polar(r, -Math.PI / 2 + lerp(p, q, i / 12), o));
      g.line([[-7, -140], [-7, -200]], { stroke: shade(I, -0.2), thick: 4 }).line([[7, -140], [7, -200]], { stroke: shade(I, -0.2), thick: 4 }).poly([...arc(68, -0.3, 0.3), ...arc(94, -0.3, 0.3).reverse()], { fill: look.porcelain, stroke: look.edge, width: 1.3 });
      g.line([-2, -1, 0, 1, 2].map((i) => [polar(i ? 86 : 80, -Math.PI / 2 + i * 0.1, o), polar(92, -Math.PI / 2 + i * 0.1, o)]), { stroke: look.edge, width: 1.3 });
      g.poly([polar(5, a, o), polar(85, a - Math.PI / 2, o), polar(-5, a, o)], { fill: look.dye, stroke: look.edge, width: 1.1 }).circle(o, 11, { fill: g.radial(o, 12, [[0, shade(B, 0.5)], [0.6, B], [1, shade(B, -0.4)]], [-4, -132]), stroke: look.edge, width: 1.3 });
    } else for (const [x, y] of e) {
      g.poly([...range(25, (i) => { const u = i / 12 - 1; return [x + 122 * u, y + 20 * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.6))]; }), [x + 122, y - 4], [x - 122, y - 4]], { fill: g.linear([x - 122, 0], [x + 122, 0], [[0, shade(B, -0.3)], [0.16, shade(B, 0.24)], [0.3, shade(B, 0.62)], [0.42, shade(B, 0.12)], [0.75, shade(B, -0.18)], [1, shade(B, -0.5)]]), stroke: look.edge, width: 1.6 }).line([[x - 120, y - 2], [x + 120, y - 2]], { stroke: shade(B, 0.7), width: 1.3 });
    }
  });
}
/** The push of the water going up and the weight going down, from the same height, so the eye can compare them. */
function forces(g, look, [x, y], up, down, a) {
  const one = (dx, l, c, word) => { const k = clamp(l / 16) * a; if (k <= 0.01) return; const s = Math.sign(l), end = [x + dx, y - (dx < 0 ? 1 : -1) * Math.abs(l)]; g.arrow([x + dx, y], end, { stroke: c, thick: 12, alpha: k * s }); g.label(word, [x + dx + Math.sign(dx) * 17, y - (dx < 0 ? 1 : -1) * Math.abs(l) * 0.3], { size: 19, anchor: dx < 0 ? "end" : "start", color: look.foam, bold: true, alpha: clamp(l / 40) * a, halo: false }); };
  one(-18, up, look.foam, "push"); one(18, down, look.edge, "weight");
}
const burst = (g, look, at, size, t) => { if (t < 0.6) splash(g, look, at, { size: size * (1 - t * 0.7), t: 0.1 + t, alpha: clamp(1.6 - t * 2.7), n: 14 }); };
