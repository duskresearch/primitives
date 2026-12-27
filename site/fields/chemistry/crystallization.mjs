// A jar of alum in water, then one face of the crystal, close enough to see its units. In real alum they are stacked like
// oranges (a face-centered cubic lattice), and the crystal's eight flat sides are the close-packed layers of that stack.
// Water holds 36.4 g of alum in 100 g at 50 degrees, 11.4 g at 20 and 6.6 g at 5. What comes out decides how big the crystal is.
import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, cubic, hash, lerp, part, phase, range, smooth, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ball, beaker, bounce, glass, liquid, molecule, table, thermometer } from "./parts.mjs";

const JAR = { ...beaker({ at: [0, -3], w: 150, h: 424, round: 26, thick: 8 }), glints: [] }, LEVEL = -348, HANG = [15, -178], ROD = -424;
const D = 130, SEED = 15; // half the height of the grown crystal, and of the seed: 25 g out of every 100 g of water, all on one seed
const BLUNT = 0.055; // real alum has its six corners cut off small
const rad3 = (v) => (v * Math.PI) / 180;
// the face that looks up and toward us, and the balls that lie in it
const r = 0.25, N3 = [-1, -1, 1].map((v) => v / Math.sqrt(3)), U3 = [1, -1, 0].map((v) => v / Math.SQRT2), V3 = [1, 1, 2].map((v) => v / Math.sqrt(6)), F3 = [-D / 3, -D / 3, D / 3], LAYER = 2 * r * Math.sqrt(2 / 3);
const flat = (yaw, pitch) => { const ca = Math.cos(rad3(yaw)), sa = Math.sin(rad3(yaw)), se = Math.sin(rad3(pitch)), ce = Math.cos(rad3(pitch)), q = ([x, y, z]) => [x * ca - y * sa, -((x * sa + y * ca) * se + z * ce)]; return { o: add(q(F3), HANG), u: q(U3), v: q(V3), n: q(N3) }; };
const place = (B, U, V, z = 0) => [B.o[0] + B.u[0] * U + B.v[0] * V + B.n[0] * z, B.o[1] + B.u[1] * U + B.v[1] * V + B.n[1] * z];
const under = (B, p, z = 0) => { const x = p[0] - B.o[0] - B.n[0] * z, y = p[1] - B.o[1] - B.n[1] * z, d = B.u[0] * B.v[1] - B.v[0] * B.u[1]; return [(x * B.v[1] - B.v[0] * y) / d, (B.u[0] * y - x * B.u[1]) / d]; };
const odd = (j) => (((j % 2) + 2) % 2) * r, H3 = r * Math.sqrt(3), low = (i, j) => [2 * r * i + odd(j), H3 * j], site = (i, j) => [2 * r * i + odd(j) + r, H3 * j + r / Math.sqrt(3)];
const HOLE = [5, 3]; // one unit is missing from the new layer
const there = (i, j) => (j > 0 || (j === 0 && i < 0)) && !(i === HOLE[0] && j === HOLE[1]);
/** The order in which the new layer fills: the hole, the unfinished row from its end, then eight rows more. */
const ORDER = [HOLE, ...range(22, (i) => [i + 1, 0]), ...range(8, (q) => range(45, (i) => [i - 22, -1 - q])).flat()];
const MACRO = [27, 13], MICRO = [38, 4], M = flat(...MICRO), S0 = site(0, 0), at0 = place(M, ...S0), box = (w, h, dx = 0, dy = 0) => [at0[0] - w / 2 + dx, at0[1] - h / 2 + dy, w, h];
const micro = { yaw: MICRO[0], pitch: MICRO[1], grow: 1, T: 20, hang: 1, gone: 1, grit: 1 };

export default {
  ask: "Nobody cut this crystal. Where do its flat faces come from?",
  live: true, still: 0.7,
  opening: { yaw: MACRO[0], pitch: MACRO[1], T: 50, hang: 0, grow: 0, grit: 0, gone: 0, ice: 0, U: S0[0], V: S0[1], up: 11, fill: 0, rush: 0, pour: 0 },
  frame: [-260, -470, 520, 520], tall: [-190, -490, 380, 560],
  title: { set: { hang: 1, grow: 1, T: 20, gone: 1 }, frame: [-160, -401, 320, 366], tall: [-170, -452, 340, 470], at: "l", room: [0.53, 0, 1.03, 1] },
  beats: [
    { say: "Alum is a salt that cooks have long put in pickles to keep them crisp. Stir a lot of it into hot water, and it disappears.", at: "l", set: { pour: 1 }, frame: [-190, -492, 380, 536], tall: [-176, -520, 352, 580], tallRoom: [0, 0.18, 1, 0.88], room: [0.4, 0.08, 1, 1] },
    { say: "Put the jar in ice. Cold water can hold far less, so the alum comes out all at once, as thousands of tiny crystals.", at: "r", set: { T: 5, grit: 1, ice: 1 }, frame: [-250, -330, 420, 360], tall: [-190, -400, 380, 450], tallRoom: [0, 0.28, 1, 0.88], room: [0, 0.08, 0.68, 1] },
    { say: "Warm it until it clears, and let it cool. Then hang one small crystal in it and wait for days. The alum has time to find the one that is there, and that one grows.", at: "l", set: { hang: 1, grow: 1, T: 20, gone: 1, grit: 1 }, frame: [-190, -462, 380, 506], tall: [-176, -500, 352, 560], tallRoom: [0, 0.16, 1, 0.86], room: [0.4, 0.08, 1, 1] },
    { say: "Its faces are flat, as if a jeweler had cut them.", at: "tr", set: { hang: 1, grow: 1, T: 20, gone: 1, grit: 1, yaw: 34, pitch: 9 }, frame: [-90, -325, 230, 143.5], tall: [-60, -330, 130, 186], room: [0, 0, 1, 1] },
    { say: "Come millions of times closer. A face is drawn as rows of balls, and each ball stands for one unit of alum. A new layer has been started on top.", at: "bl", set: { ...micro }, frame: box(11, 6.6, 0, 0.1), tall: box(7, 8.6, 0, 0), room: [0, 0, 1, 0.8] },
    { say: "This one has landed on the bare face, where it touches three others. That is a weak hold, and the water soon knocks it off again.", at: "bl", set: { ...micro, up: 0, U: site(2, -4)[0], V: site(2, -4)[1] }, frame: box(5.6, 3.5, 0.9, 1.15), tall: box(4, 5, 0.9, 1), room: [0, 0, 1, 0.8] },
    { say: "At the end of the unfinished row it touches six, and it holds.", at: "bl", set: { ...micro, up: 0 }, frame: box(5.6, 3.5, 0, 0.2), tall: box(4, 5, 0, 0), room: [0, 0, 1, 0.8] },
    { say: "So a row tends to fill up before the next one starts.", size: "l", at: "bl", set: { ...micro, up: 0, fill: 1 }, frame: box(13, 7.8, 0, 0.8), tall: box(6.8, 8.8, 0, 0.9), room: [0, 0, 1, 0.8] },
    { say: "Alum holds best in a gap, where it touches the most neighbors. Gaps tend to fill up before a new layer starts, and that keeps the faces flat.", at: "r", set: { ...micro, yaw: 32, pitch: 9, up: 0, fill: 1, rush: 1 }, frame: [-140, -326, 310, 300], tall: [-138, -345, 306, 340], room: undefined },
  ],
  play: { say: "Carry the red ball over the face. The more others it touches, the less it shakes. Find the place where it touches nine.", at: "bl", set: { ...micro, up: 0, fill: 0, rush: 0, U: site(3, -2)[0], V: site(3, -2)[1] }, frame: box(9, 5.4, 0.5, 0), tall: box(5.6, 7, 0.9, 0), room: [0, 0, 1, 0.8] },
  handles: [{ key: "U", keys: ["U", "V"], ranges: [[-1.5, 3.3], [-1.8, 1.5]], min: -1.5, max: 3.3, label: ["Where the red ball is, from left to right", "Where the red ball is, up and down the face"], value: (s) => "touches " + Math.round(rest(s.U, s.V, false).n) + " others", from: 10, at: (s) => { const q = rest(s.U, s.V, 0); return place(M, q.U, q.V, q.z); }, drag: (p, s) => { const [U, V] = under(M, p, rest(s.U, s.V, 0).z); return { U: clamp(U, -1.5, 3.3), V: clamp(V, -1.8, 1.5) }; } }],
  draw(g, s, env) {
    if (s.rush > 0 && s.fill < 0.999) s = { ...s, fill: 0 }; // on the way back in for the last screen, the new layer is young again
    const { look, t, px } = env, warm = lerp(s.T, 20, phase(s.gone, 0.1, 0.4) * s.grit) + 34 * phase(s.gone, 0, 0.28) * (1 - phase(s.gone, 0.36, 0.6)) * s.grit, near = part(px, 0.056, 0.022);
    if (near < 1) {
      table(g, look, 0, { deep: 44, back: 34 }); g.shadow([14, -2], 176, 13, 0.55); g.poly([[150, -6], [330, 6], [250, 14], [60, 8]], { fill: look.shadow, alpha: 0.22 });
      ice(g, look, s.ice, false); glass(g, look, JAR, { part: "back" }); liquid(g, look, JAR, { level: LEVEL, strength: 0.36, t, calm: 1 });
      thermometer(g, look, { at: [-116, -46], h: 300, w: 11, T: warm, lo: 0, hi: 60, step: 10 });
      grit(g, look, s, t); hanging(g, look, s, near);
      if (s.pour > 0.001) spoon(g, look, s.pour, t);
      glass(g, look, JAR, { part: "front" }); ice(g, look, s.ice, true); pencil(g, look, s.hang);
    } else g.flood(mix(look.water, look.ground, 0.6));
    if (near > 0) face(g, look, s, t, near, env);
  },
  notes: {
    answer: "Cooling water gives back the alum it can no longer hold. Each unit stays where it touches the most neighbors. On a bare face it touches three and is knocked off. At the end of an unfinished row it touches six and holds. So rows and layers tend to fill up before new ones start, and the faces come out flat. This is called crystallization.",
    meet: [
      ["The Cave of Crystals", "Under Naica in Mexico, hot water stayed a little below 58 °C for hundreds of thousands of years. Crystals of gypsum there grew up to 11 meters long."],
      ["The cave above it", "In the Cave of Swords, higher in the same mine, the water cooled faster. Its crystals are far more numerous and much smaller."],
      ["Ice cream", "Frozen slowly, its water makes ice crystals big enough to crunch. Makers freeze it fast and stir it, so the crystals stay too small to feel."],
      ["Computer chips", "A chip starts as one crystal of silicon. It is pulled out of the melt slowly while it turns, and can weigh over 100 kilograms."],
    ],
    number: ["6 of 12", "A ball deep inside the crystal touches 12 others. At the end of a row it already touches half of them."],
    wrong: ["Crystals grow like plants, from the inside.", "They only grow on the outside. The small seed is still in the middle, with new layers laid around it."],
    about: { name: "Crystallization", wiki: "https://en.wikipedia.org/wiki/Crystallization" }, see: ["chemistry/solubility", "chemistry/crystal-lattice", "chemistry/melting", "mathematics/tessellation"],
  },
};

/** The eight big faces and six small ones of the crystal, d from middle to corner. */
const SIDES = (() => { const out = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const c = BLUNT, e = 1 - c; out.push({ n: [x, y, z].map((v) => v / Math.sqrt(3)), pts: [[e, c, 0], [c, e, 0], [0, e, c], [0, c, e], [c, 0, e], [e, 0, c]].map((q) => [q[0] * x, q[1] * y, q[2] * z]) }); }
  for (let a = 0; a < 3; a++) for (const k of [-1, 1]) out.push({ small: true, n: [0, 1, 2].map((j) => (j === a ? k : 0)), pts: [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([u, v]) => { const q = [0, 0, 0]; q[a] = k * (1 - BLUNT); q[(a + 1) % 3] = u * BLUNT; q[(a + 2) % 3] = v * BLUNT; return q; }) }); return out; })();
/** Clear alum: the far faces show through the near ones. */
function crystal(g, look, at, d, yaw, pitch, { fine = true, solid = 0.62 } = {}) {
  const w = space(g, { yaw, pitch, at }), P = (q, k = d) => w.p(q.map((v) => v * k)), body = mix(look.glass, look.water, 0.5), front = SIDES.filter((f) => w.faces(f.n)), back = SIDES.filter((f) => !w.faces(f.n));
  for (const f of back) g.poly(f.pts.map((q) => P(q)), { fill: w.tone(f.n.map((v) => -v), body, 0.1), alpha: fine ? 0.9 : 0.8 });
  if (fine) { for (const f of back) if (!f.small) { const m = f.n.map((v) => v / Math.sqrt(3)); g.poly(f.pts.map((q) => P(q.map((v, j) => lerp(v, m[j], 0.3)), d * 0.98)), { fill: f.n[0] * f.n[2] > 0 ? shade(body, -0.34) : shade(look.cream, 0.3), alpha: f.n[0] * f.n[2] > 0 ? 0.4 : 0.6 }); } g.line(back.map((f) => [...f.pts, f.pts[0]].map((q) => P(q))), { stroke: shade(body, -0.35), width: 1, alpha: 0.7 }); }
  return { front: () => { for (const f of front) { const c = w.tone(f.n, mix(look.glass, look.water, 0.36), 0.6), top = P(f.pts.reduce((a, q) => (P(q)[1] < P(a)[1] ? q : a))), low = P(f.pts.reduce((a, q) => (P(q)[1] > P(a)[1] ? q : a)));
    g.poly(f.pts.map((q) => P(q)), { fill: g.linear(top, low, [[0, alpha(shade(c, 0.72), solid + 0.24)], [0.42, alpha(shade(c, 0.26), solid * 0.72)], [1, alpha(shade(c, -0.24), solid + 0.06)]]), stroke: look.edge, width: fine ? 1.5 : 0.8, join: "round" });
    if (fine && !f.small) { const m = f.n.map((v) => v / Math.sqrt(3)), ring = (k) => [...f.pts, f.pts[0]].map((q) => P(q.map((v, j) => lerp(v, m[j], k)))); g.line([ring(0.045)], { stroke: look.cream, width: 1.5, alpha: 0.85 }).line([ring(0.2).slice(0, 3), ring(0.27).slice(3, 6)], { stroke: shade(c, -0.2), width: 0.9, alpha: 0.45 }); const q = ring(0.13); g.poly([q[3], q[4], [lerp(q[4][0], q[5][0], 0.5), lerp(q[4][1], q[5][1], 0.5)], [lerp(q[3][0], q[2][0], 0.32), lerp(q[3][1], q[2][1], 0.32)]], { fill: look.cream, alpha: 0.24 }); } } } };
}
/** The crystal on its thread, with the seed it began from still inside. */
function hanging(g, look, s, near) {
  if (s.hang < 0.001) return; const lift = -560 * (1 - smooth(part(s.hang, 0.56, 0.8))), at = add(HANG, [0, lift]), grow = part(s.grow, 0.78, 1), d = Math.cbrt(lerp(SEED ** 3, D ** 3, s.grow > 0.999 ? 1 : grow)), big = crystal(g, look, at, d, s.yaw, s.pitch);
  if (d > SEED * 1.6) crystal(g, look, at, SEED, s.yaw, s.pitch, { fine: false }).front();
  const top = [at[0], ROD + lift]; g.line([top, [at[0], at[1] + 5]], { stroke: look.edge, thick: 2.6 }).line([top, [at[0], at[1] + 5]], { stroke: look.wax, thick: 1.5 }); g.circle([at[0], at[1] + 6], 3.2, { fill: look.wax, stroke: look.edge, width: 0.9 });
  big.front(); g.line([top, [at[0], at[1] - d * Math.cos(rad3(s.pitch)) * 0.95]], { stroke: look.edge, thick: 2.6 }).line([top, [at[0], at[1] - d * Math.cos(rad3(s.pitch)) * 0.95]], { stroke: look.wax, thick: 1.5 });
}
/** A wooden spoon of alum, tipped over the hot water. The grains sink, and are gone before they reach the bottom. */
function spoon(g, look, k, t) {
  const off = [330 * (1 - smooth(k)), -190 * (1 - smooth(k))], W = look.wood;
  for (let i = 0; i < 90; i++) { const u = (t * 0.32 + hash(i, 81)) % 1, a = part(u, 0, 0.2), b = part(u, 0.2, 0.2 + 0.55 + 0.25 * hash(i, 82)), x = 22 + (hash(i, 83) - 0.5) * 16 - 10 * a, p = [x + (hash(i, 84) - 0.5) * 90 * b + Math.sin(b * 8 + i) * 5 * b, a < 1 ? lerp(-462, LEVEL, a * a) : lerp(LEVEL, -110 - 90 * hash(i, 85), b)], d = 4.6 * Math.cbrt(1 - b) * (0.7 + 0.5 * hash(i, 86)) * clamp(a * 9); if (d > 0.5) g.with({ at: add(p, off), rot: hash(i, 87) * TAU + u * 5 }, () => g.poly([[-d, 0], [0, -d * 0.8], [d, 0], [0, d * 0.8]], { fill: shade(look.cream, 0.6), stroke: mix(look.water, look.edge, 0.35), width: 0.7 }).line([[-d, 0], [d, 0]], { stroke: mix(look.water, look.edge, 0.2), width: 0.6 })); }
  g.with({ at: add([64, -474], off), rot: -0.2 }, () => { const bowl = [...cubic([-50, -3], [-50, 20], [-18, 21], [2, 19], 14), ...cubic([2, 19], [28, 17], [38, 1], [62, 0], 12), [230, -8], [230, -20], ...cubic([62, -11], [40, -12], [0, -4], [-50, -3], 12)]; g.poly(range(25, (i) => { const u = i / 24; return [-46 + 88 * u, -4 - 21 * Math.sin(Math.PI * u) ** 0.8 - 2.4 * hash(i, 89)]; }), { fill: g.linear([-40, -26], [30, 6], [[0, shade(look.cream, 0.7)], [1, shade(look.cream, -0.12)]]), stroke: look.edge, width: 1.2 }); g.poly(bowl, { fill: g.linear([0, -16], [0, 19], [[0, shade(W, 0.42)], [0.45, shade(W, 0.12)], [1, shade(W, -0.35)]]), stroke: look.edge, width: 1.4, join: "round" }).line([[60, -9], [226, -15.5]], { stroke: shade(W, 0.6), width: 1.4 }); });
}
/** A pencil across the jar holds the thread. */
function pencil(g, look, hang) {
  if (hang < 0.001) return; const y = ROD - 9 - 560 * (1 - smooth(part(hang, 0.56, 0.8))), a = -196, b = 176, c = look.oxygen, band = (y0, h, k) => g.rect(a + 26, y + y0, b - a - 26, h, { fill: shade(c, k) });
  g.shadow([0, y + 11], 170, 4, 0.25); band(-8, 5, 0.28); band(-3, 7, 0); band(4, 4, -0.3); g.rect(a + 26, y - 8, b - a - 26, 16, { stroke: look.edge, width: 1.3 });
  g.rect(a, y - 7.5, 14, 15, { r: 4, fill: mix(look.oxygen, look.cream, 0.5), stroke: look.edge, width: 1.2 }).rect(a + 11, y - 8.5, 17, 17, { fill: g.linear([0, y - 8], [0, y + 8], [[0, look.brass], [0.3, shade(look.brass, 0.5)], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.1 }).line([[a + 16, y - 8], [a + 16, y + 8]], { stroke: look.edge, width: 0.8 }).line([[a + 23, y - 8], [a + 23, y + 8]], { stroke: look.edge, width: 0.8 });
  g.poly([[b, y - 8], [b + 8, y - 3], [b, y + 3], [b + 6, y + 5], [b, y + 8], [b + 36, y + 0.6], [b + 36, y - 0.6]], { fill: shade(look.wood, 0.45) }).poly([[b, y - 8], [b + 36, y - 0.8], [b + 36, y + 0.8], [b, y + 8]], { stroke: look.edge, width: 1.2 }).poly([[b + 25, y - 3], [b + 37, y], [b + 25, y + 3]], { fill: look.carbon, stroke: look.edge, width: 1 });
  for (const x of [-3, 0, 3]) g.line([[x, y - 8.6], [x + 1, y + 8.6]], { stroke: look.edge, thick: 2.8 }).line([[x, y - 8.6], [x + 1, y + 8.6]], { stroke: look.wax, thick: 1.8 });
}
/** Three thousand small crystals share the alum of the big one, so each is 9 high from middle to corner. We see the front of the heap. */
const GRAIN = range(186, (i) => { const row = Math.floor(i / 23), k = i % 23; return { row, x: -139 + k * 12.4 + (row % 2) * 6 + (hash(i, 1) - 0.5) * 6, y: -11 - row * 9.6 - 9 * Math.sin(((k + 0.5) / 23) * Math.PI) * (row / 7) + (hash(i, 2) - 0.5) * 5, sx: (hash(i, 3) - 0.5) * 270, sy: LEVEL + 24 + 210 * hash(i, 4), s: 0.8 + 0.4 * hash(i, 5), yaw: hash(i, 6) * 90, tip: hash(i, 7) * 50 - 14, rot: hash(i, 8) * TAU, wait: 0.42 * hash(i, 9) + 0.03 * row }; });
function grit(g, look, s, t) {
  if (s.grit < 0.001 || s.gone > 0.999) return; const melt = Math.cbrt(1 - part(s.gone, 0, 0.36)); if (melt < 0.02) return;
  for (const q of [...GRAIN].reverse()) { const u = part(s.grit, q.wait, q.wait + 0.5); if (u <= 0) continue; const f = part(u, 0.12, 1) ** 1.6, d = 9 * q.s * Math.min(1, u * 3.4) * melt, at = [lerp(q.sx, q.x, smooth(f)) + Math.sin(f * 9 + q.rot) * 5 * (1 - f), lerp(q.sy, q.y, f) + (1 - melt) * 3]; if (d < 0.4) continue; g.with({ at, rot: q.rot * (1 - f) + (q.rot % 1) }, () => gem(g, look, d, q.yaw, q.tip)); }
}
/** One small crystal, only its near faces. */
function gem(g, look, d, yaw, tip) { const w = space(g, { yaw, pitch: tip }); for (const f of SIDES) if (!f.small && w.faces(f.n)) g.poly([0, 1, 2].map((a) => w.p([0, 1, 2].map((j) => (j === a ? Math.sign(f.n[j]) * d : 0)))), { fill: w.tone(f.n, mix(look.glass, look.water, 0.14), 0.4), stroke: mix(look.edge, look.water, 0.25), width: 0.8 }); }
/** Lumps of ice around the foot of the jar, pushed in from both sides. */
const LUMPS = range(26, (i) => { const side = i % 2 ? 1 : -1, n = Math.floor(i / 2), front = n % 3 === 0; return { front, side, x: side * (front ? 40 + 34 * n * 0.62 : 176 + 27 * (n % 5)), y: front ? 10 : -14 - 30 * Math.floor(n / 4.4), s: 21 + 7 * hash(i, 61), rot: hash(i, 62) * 1.6 - 0.8, i }; });
function ice(g, look, k, front) { if (k < 0.001) return; for (const q of LUMPS) { if (q.front !== front) continue; const u = smooth(part(k, 0.25 * hash(q.i, 63), 0.6 + 0.4 * hash(q.i, 63))), x = q.x + q.side * 420 * (1 - u), S = q.s; g.shadow([x + 4, q.y + S * 0.86], S * 1.1, 5, 0.3);
  g.with({ at: [x, q.y], rot: q.rot * u + q.side * 3 * (1 - u) }, () => { const c = mix(look.glass, look.water, 0.22), P = range(24, (j) => { const a = (j / 24) * TAU, m = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [S * 0.92 * Math.cos(a) * m ** 0.72, S * 0.8 * Math.sin(a) * m ** 0.72]; }); g.poly(P, { fill: g.linear([-S, -S], [S, S], [[0, shade(c, 0.6)], [0.5, alpha(c, 0.92)], [1, shade(c, -0.22)]]), stroke: look.edge, width: 1.2 }).poly(P.map(([a, b]) => [a * 0.62 + 1, b * 0.6 + 1]), { fill: shade(c, 0.35), alpha: 0.6 }).line([[-S * 0.62, S * 0.2], [-S * 0.6, -S * 0.5], [S * 0.1, -S * 0.56]], { stroke: look.cream, width: 2.4 }); }); } }

/** Where a ball at (U, V) rests: it rolls over the ones below and settles in a hollow. touch: every ball it reaches, 0 to 1. */
function rest(U, V, filled) {
  // every hollow nearby: two kinds between the balls of the face, and two kinds on top of the new layer where three balls carry it
  const j0 = Math.floor(V / H3), third = H3 / 3, spots = []; let best = null;
  for (let j = j0 - 2; j <= j0 + 2; j++) { const m = Math.round((U - odd(j)) / (2 * r)); for (let i = m - 2; i <= m + 2; i++) { const a = low(i, j), b = site(i, j), k = odd(j) ? i + 1 : i;
    for (const q of [[a[0] + r, a[1] + third], [a[0], a[1] + 2 * third]]) { let free = true; if (!filled) for (let y = j - 2; y <= j + 2 && free; y++) { const c = Math.round((q[0] - r - odd(y)) / (2 * r)); for (let x = c - 1; x <= c + 1; x++) { const p = site(x, y); if (there(x, y) && Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.98 * r) free = false; } } if (free) spots.push(q); }
    if (!filled && there(i, j)) { if (there(i + 1, j) && there(k, j + 1)) spots.push([b[0] + r, b[1] + third]); if (there(k - 1, j + 1) && there(k, j + 1)) spots.push([b[0], b[1] + 2 * third]); } } }
  for (const q of spots) { const d = Math.hypot(q[0] - U, q[1] - V); if (!best || d < best.d) best = { d, q }; }
  if (best) { const k = smooth(part(best.d / r, 0.47, 0.577)); U = lerp(best.q[0], U, k); V = lerp(best.q[1], V, k); }
  const near = [], a = Math.floor(V / H3); let z = 0;
  for (let j = a - 2; j <= a + 3; j++) { const m = Math.round((U - odd(j)) / (2 * r)); for (let i = m - 2; i <= m + 2; i++) { near.push({ q: low(i, j), z: 0, i, j, up: 0 }); const m2 = i; if (!filled && there(m2, j)) near.push({ q: site(m2, j), z: LAYER, i: m2, j, up: 1 }); } }
  for (const b of near) { const d = Math.hypot(b.q[0] - U, b.q[1] - V); if (d < 2 * r) z = Math.max(z, b.z + Math.sqrt(4 * r * r - d * d)); }
  let n = 0; for (const b of near) { b.k = phase(Math.hypot(b.q[0] - U, b.q[1] - V, b.z - z), 2 * r * 1.16, 2 * r * 1.005); n += b.k; } return { U, V, z, n, near };
}
/** The face itself. Rows are painted from the far one to the near one, so each ball covers the one behind it. */
function face(g, look, s, t, near, env) {
  const B = flat(s.yaw, s.pitch), kr = r / g.px, view = g.env.view, w = space(g, { yaw: s.yaw, pitch: s.pitch, at: HANG }), poly = SIDES.find((f) => !f.small && f.n.every((v, i) => Math.sign(v) === Math.sign(N3[i]))).pts.map((q) => w.p(q.map((v) => v * D)));
  const corners = [[view[0], view[1]], [view[2], view[1]], [view[2], view[3]], [view[0], view[3]]].map((p) => under(B, p)), u0 = Math.min(...corners.map((c) => c[0])) - 1, u1 = Math.max(...corners.map((c) => c[0])) + 1, v0 = Math.min(...corners.map((c) => c[1])) - 1, v1 = Math.max(...corners.map((c) => c[1])) + 1, fine = part(kr, 11, 17);
  const one = mix(look.glass, look.water, 0.34), two = mix(look.cream, look.glass, 0.35), pink = (c, k) => mix(c, mix(look.oxygen, look.cream, 0.32), 0.85 * k);
  const red = s.up < 10.9 ? rest(s.U, s.V, false) : null, hold = red ? red.near : [], blush = (up, i, j) => { let k = 0; for (const b of hold) if (b.up === up && b.i === i && b.j === j) k = b.k * phase(s.up, 1.2, 0) * (1 - clamp(s.fill * 8)); return k; };
  const ctx = g.ctx, row = (list, c) => { if (!list.length) return; if (fine < 1) for (const [k, off, col, least] of [[1, 0, shade(c, -0.62), 7.5], [0.9, 0.04, shade(c, -0.1), 0], [0.56, 0.24, shade(c, 0.2), 6]]) { if (kr < least) continue; ctx.fillStyle = col; ctx.beginPath(); for (const p of list) { const x = p.p[0] - off * r, y = p.p[1] - off * r; ctx.moveTo(x + r * k, y); ctx.arc(x, y, r * k, 0, TAU); } ctx.fill(); }
    if (fine > 0) for (const p of list) ball(g, look, { c: pink(p.c ?? c, p.k ?? 0), r: 100 }, p.p, r / 100, fine < 1 ? { alpha: fine } : {}); };
  g.with({ alpha: near, clip: poly }, () => {
    g.poly(poly, { fill: mix(look.edge, look.water, 0.42) }); const done = s.fill * (ORDER.length + 14), ja = Math.floor(v0 / H3), jb = Math.ceil(v1 / H3), front = s.rush > 0 ? 9 * (Math.exp(8 * s.rush) - 1) : 0, last = -Math.floor(front), covered = (j) => j > (front > 9 ? last : 1);
    // once the camera pulls back, the edge of the new layer runs down the face faster than the view opens
    const full = (i, j) => front > 0 && (j > last || (j === last && i < lerp(u0, u1, front % 1) / (2 * r)));
    for (let j = jb; j >= ja; j--) { const list = []; if (!covered(j - 3)) for (let i = Math.floor(u0 / (2 * r)); i <= u1 / (2 * r); i++) { const q = low(i, j); list.push({ p: place(B, q[0], q[1]), k: blush(0, i, j) }); } row(list, one); }
    // the shadow of the step on the face below it
    if (fine > 0) for (let i = Math.floor(u0 / (2 * r)); i <= u1 / (2 * r); i++) { const j = i < 0 ? 0 : 1, q = site(i, j); g.circle(place(B, q[0] + r * 0.75, q[1] - r * 1.15, LAYER * 0.35), r * 0.95, { fill: look.edge, alpha: 0.2 * fine * (1 - smooth(clamp(s.fill * 6))) }); }
    const extra = ORDER.map(([i, j], n) => ({ i, j, u: clamp((done - n) / 14) })).filter((q) => q.u > 0 && !(q.i === HOLE[0] && q.j === HOLE[1] && q.u <= 0)), set = new Map(extra.filter((q) => q.u >= 1).map((q) => [q.i + "," + q.j, q]));
    for (let j = jb; j >= Math.min(ja, -10); j--) { const list = []; for (let i = Math.floor(u0 / (2 * r)) - 1; i <= u1 / (2 * r); i++) if (there(i, j) || set.has(i + "," + j) || full(i, j)) { const q = site(i, j); list.push({ p: place(B, q[0], q[1], LAYER), k: blush(1, i, j) }); } row(list, two); if (red && s.up <= 0 && s.fill > 0 && j === 0) redBall(g, look, s, t, B, red, env); }
    // those still on their way in, from beyond the top of the page
    for (const q of extra) if (q.u < 1) { const e = 1 - smooth(q.u), h = site(q.i, q.j); row([{ p: add(place(B, h[0], h[1], LAYER), [e * (4 + 5 * hash(q.i + q.j * 40, 5)) + Math.sin(e * 7 + q.i) * 0.5 * e, -11 * e]) }], two); }
    // a few of the water molecules, to scale: each ball of alum is about three times as wide
    if (fine > 0) for (let i = 0; i < 26; i++) { const p = bounce(i, t, [at0[0] - 7.5, at0[1] - 6, 15, 12], 0.8, 3); molecule(g, look, "water", { at: p, k: 0.00085, turn: hash(i, 7) * 360 + t * 50 * (hash(i, 8) - 0.5), quiet: 0.2, alpha: fine }); }
    if (red && !(s.up <= 0 && s.fill > 0)) redBall(g, look, s, t, B, red, env);
  });
}
function redBall(g, look, s, t, B, q, env) {
  const loose = clamp((6 - q.n) / 3) ** 1.3, A = r * 0.34 * loose * phase(s.up, 1, 0), p = add(place(B, q.U, q.V, q.z), [wobble(t * 9, 3) * A + s.up * 0.55, wobble(t * 9, 5) * A * 0.8 - s.up]), on = phase(s.up, 1.4, 0) * (1 - clamp(s.fill * 8));
  if (s.up < 3) g.circle(place(B, q.U + r * 0.5, q.V - r * 0.7, q.z - LAYER * 0.6), r * 0.95, { fill: look.edge, alpha: 0.26 * phase(s.up, 3, 0) }); ball(g, look, "O", p, r / 100);
  if (on > 0.02 && env.hands) q.n > 2.6 && g.label("touches " + Math.round(q.n), add(p, [env.tall && s.U > 1 ? -r * 1.5 : r * 1.5, -r * 1.1]), { anchor: env.tall && s.U > 1 ? "end" : "start", size: 25, bold: true, halo: true, color: look.ink });
  else if (on > 0.02 && !env.thumb) g.type(String(Math.round(q.n)), add(p, [0, r * 0.36]), r * 1.05, { fill: look.cream, weight: 700, anchor: "middle", alpha: on });
}
