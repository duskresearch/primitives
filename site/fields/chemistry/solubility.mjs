// One tall glass with 100 g of water, and sugar in cubes of 4 g. 20 units are 1 cm, z is up, and the glass stands on z 0.
// Sugar that 100 g of water can hold, in grams, every 10 degrees. One cube is 4 g, so 20 degrees takes 50 cubes and 90 takes 104.
import { add, clamp, hash, lerp, mod, part, phase, range, smooth, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { molecule, pack, thermometer } from "./parts.mjs";

const HOLDS = [179, 190, 201, 216, 235, 259, 289, 325, 369, 418, 487], TAU = Math.PI * 2;
const cap = (T) => { const x = clamp(T / 10, 0, 9.999), i = Math.floor(x); return lerp(HOLDS[i], HOLDS[i + 1], x - i) / 4; };
const GX = -92, R = 74, TALL = 248, FLOOR = 9, TX = 92, Q = 32, AREA = Math.PI * 3.7 * 3.7; // the glass, the tower and one cube
const proj = (deg) => { const a = (deg * Math.PI) / 180, sn = Math.sin(a), cs = Math.cos(a); return { sn, cs, p: (x, y, z) => [x, -(y * sn + z * cs)], depth: (x, y, z) => y * cs - z * sn }; };
/** How far cube n is on its way: 0 when it leaves its tower, 3 when it meets the water. The second tower waits until the first has dissolved. */
const gone = (n, d) => d - n - (n >= 52 ? 14 : 0);
/** How much of cube n is still solid. d counts the cubes dropped so far. */
const solid = (n, d, T) => 1 - Math.min(clamp((gone(n, d) - 5) / 6), clamp(cap(T) - n));
const level = (d, T) => { let melted = 0, whole = 0; for (let n = 0; n < 104; n++) { const w = solid(n, d, T), inside = phase(gone(n, d), 2.6, 3.4); melted += 1 - w; whole += w * inside; } return FLOOR + ((100 + melted * 4 * 0.62 + (whole * 4) / 1.587) / AREA) * 20; };

// Up close. The middle of the top edge of the last cube, seen from the side.
const LAST = [GX + 21, -30], TOP = -(FLOOR + Q), SX = LAST[0], LONG = 2.44, ROW = 1.3, DEEP = 26;
const ABOVE = [SX - 13, TOP - 19.4, 26, 18];
const LOOSE = (() => { const all = pack((p) => p[1] < TOP - 3 && (p[1] < TOP - 7.5 || Math.abs(p[0] - SX + 1.2) > 4.4), ABOVE, 2.3, 3); return all.slice(0, 64); })(); // half of them for cold water, all of them for hot
const WATERS = pack((p) => p[1] < TOP - 1.7 && LOOSE.every((q) => Math.hypot((p[0] - q[0]) * 0.8, p[1] - q[1]) > 1.15), ABOVE, 0.86, 8).slice(0, 300); // 9.4 water molecules to each loose sugar at 20 degrees, 4.5 at 90
const seat = (i, j) => [SX + (i + (j & 1) * 0.5) * LONG, TOP + ROW * (j + 0.5)];
const step3 = [[1, -1], [0, -1], [-1, -1]];

export default {
  ask: "How much sugar can a glass of water hold, and why does warm water take more?",
  live: true, still: 1.3,
  opening: { tilt: 24, d: 0, T: 20, off: 0, back: 0, crowd: 0, swap: 0, warm: 0, pile: 0, come: 0 },
  frame: [-190, -440, 340, 480], tall: [-190, -440, 340, 480],
  title: { set: { d: 9.02 }, frame: [-192, -462, 336, 496], tall: [-190, -520, 330, 570], at: "bl", room: [0.42, 0.08, 0.98, 1] },
  beats: [
    { say: "This glass holds 100 grams of water. The tower is a little over twice that weight in sugar, and the cubes go in one at a time.", at: "r", set: { d: 27 }, frame: [-196, -400, 356, 440], tall: [-190, -440, 330, 490], room: [0.02, 0.09, 0.64, 0.99] },
    { say: "Fifty cubes of sugar dissolve, but the last two stay.", size: "l", at: "l", set: { d: 66, tilt: 20 }, frame: [-178, -132, 164, 144], tall: [-193, -308, 198, 352], tallRoom: [0, 0, 1, 0.83], room: [0.41, 0, 1.03, 1] },
    { say: "Come close to one of them. Sugar is molecules in neat rows. Water sticks to the outer ones and tugs until one comes loose.", at: "bl", set: { d: 66, tilt: 0, off: 1 }, frame: [SX - 9.6, TOP - 7.6, 19.2, 11.4], tall: [SX - 6.4, TOP - 10.6, 12.8, 16], room: [0, 0, 1, 0.8] },
    { say: "Loose molecules drift about in the water. When one bumps into the sugar again, it can stick.", at: "bl", set: { d: 66, tilt: 0, off: 1, back: 1, crowd: 0.45 }, frame: [SX - 6, TOP - 5.4, 12, 7.6], tall: [SX - 4.4, TOP - 7.6, 8.8, 11], room: [0, 0, 1, 0.8] },
    { say: "The more loose sugar there is, the more of it comes back. Once as many return as leave, the cube stops shrinking. The water is full.", at: "bl", set: { d: 66, tilt: 0, off: 1, back: 1, crowd: 1, swap: 1 }, frame: [SX - 10.4, TOP - 9, 20.8, 13], tall: [SX - 6.8, TOP - 11.8, 13.6, 17.4], room: [0, 0, 1, 0.8] },
    { say: "Warm water shakes everything harder, so more molecules break loose. It takes twice the crowd in the water before as many come back as leave.", at: "bl", set: { d: 66, tilt: 0, off: 1, back: 1, crowd: 2, swap: 1, warm: 1 }, room: [0, 0, 1, 0.8] },
    { say: "At 90 °C the same water takes a second tower as tall as the first. Heat shakes more sugar loose, so the water has to be twice as crowded before as much comes back.", at: "l", set: { d: 66, T: 90, come: 1, tilt: 24, off: 1, back: 1 }, frame: [-196, -440, 356, 480], tall: [-190, -480, 330, 530], tallRoom: [0, 0.2, 1, 0.87], room: [0.36, 0.09, 0.98, 0.99] },
  ],
  play: { say: "Both towers are in the glass now. Drag the thermometer, and find the temperature where the last cube goes.", at: "l", set: { d: 110, T: 52, pile: 1, come: 1, tilt: 22, off: 1, back: 1 }, frame: [-196, -352, 210, 380], tall: [-196, -376, 208, 408], room: [0.4, 0.1, 1, 1] },
  handles: [{ key: "T", min: 0, max: 100, label: "Temperature of the water, in degrees Celsius", value: (s) => `${Math.round(s.T)} degrees, ${Math.min(104, Math.floor(cap(s.T)))} of the 104 cubes have dissolved`, from: 8, at: (s) => [THX, mercury(s.T, s.tilt)] }],
  thumb: 1,
  draw(g, S, env) { // while the camera backs out of the cube, the glass rises with it, so that the cube stays on the page
    const [, v0, , v1] = env.view, rise = S.come > 0 && S.come < 1 ? Math.max(0, TOP - lerp(v0, v1, 0.68)) * (1 - phase(S.come, 0.4, 0.92)) : 0; env.view = [env.view[0], v0 + rise, env.view[2], v1 + rise]; g.with({ at: [0, -rise] }, () => scene(g, S, env)); env.view = [env.view[0], v0, env.view[2], v1];
  },
  notes: {
    answer: "At 20 °C, 100 grams of water holds about 200 grams of sugar. Then as many molecules settle back on the sugar as leave it, and the pile stops shrinking. Warm water shakes more molecules loose, so far more must be adrift before the two are even. At 90 °C it holds about 420 grams. The most that will dissolve is called the solubility.",
    meet: [
      ["Boiled sweets", "Hard candy starts as sugar and water boiled until hardly any water is left. The pan is so hot that the little water there still holds all the sugar."],
      ["Honey", "Honey holds more sugar than its water can keep at room temperature. That is why a jar slowly turns grainy, and why warming it makes it clear again."],
      ["Fizzy drinks", "Gases go the other way. Cold water holds more of them, so a warm bottle of soda foams over and a cold one keeps its bubbles."],
      ["The bottom of the cup", "Sugar left in iced tea has rarely reached the limit. Cold tea dissolves it slowly, so the grains sink before the water gets to them."],
    ],
    number: ["2 to 1", "Sugar to water, by weight, in a full glass at 20 °C. Near 90 °C it is more than 4 to 1."],
    wrong: ["Sugar melts in tea.", "It dissolves. Dry sugar melts only at well over 150 °C. In tea, water pulls its molecules loose one by one, and it does so in cold tea as well."],
    about: { name: "Solubility", wiki: "https://en.wikipedia.org/wiki/Solubility" }, see: ["chemistry/crystallization", "chemistry/hydrogen-bond", "cooking/caramelization", "chemistry/melting"],
  },
};

/** The tower, the glass and what is in it. */
function scene(g, S, env) {
  // the second tower comes in, and its cubes start to drop, once the camera is back out
  const s = { ...S, d: S.d + lerp(12, 22, S.pile) * part(S.come, 0.62, 1), come: phase(S.come, 0.2, 0.66), T: S.come > 0 && S.come < 1 ? lerp(20, S.T, part(S.come, 0.62, 0.95)) : S.T }, wide = env.view[2] - env.view[0];
  const { look, t, px } = env, V = proj(s.tilt), { p, sn } = V, top = level(s.d, s.T), grain = S.come > 0 ? part(env.tall ? wide * 1.5 : wide, 84, 52) : part(wide, 46, 30);
  const oval = (z, r = R, a = 0, b = TAU, n = 48) => range(n + 1, (i) => { const q = lerp(a, b, i / n); return p(GX + r * Math.cos(q), -r * Math.sin(q), z); }); // 0 to half a turn is the front
  // shadows on the ground, cast to the lower right
  if (sn > 0.02) { g.with({ alpha: clamp(sn * 5) }, () => { g.poly([...oval(0, R + 5, 0, Math.PI).reverse(), p(GX + 60, 60, 0), p(GX + 170, 10, 0), p(GX + 170, -30, 0)], { fill: g.linear([GX + 40, 0], [GX + 170, 0], [[0, alpha(look.shadow, 0.3)], [1, alpha(look.shadow, 0)]]) }); g.shadow(p(GX + 6, 0, 0), R + 10, (R + 10) * sn, 0.5); }); }
  const cubes = range(104, (n) => cube(n, s, top)).filter((c) => c && c.size > 0.6), key = (c) => V.depth(c.x, c.y, c.z + c.size / 2);
  const left = cubes.filter((c) => c.where === "tower"), foot = left.length && sn > 0.02; if (foot) g.shadow(p(left[0].x0 + 10, -4, 0), 56, 56 * sn, 0.5 * clamp(sn * 5));
  cubes.sort((a, b) => key(b) - key(a));
  // the glass behind, then what is in the water
  const wall = (z0, z1) => [...oval(z0, R, 0, Math.PI), ...oval(z1, R, Math.PI, TAU)];
  g.poly([...oval(TALL, R + 4, Math.PI, TAU), ...oval(0, R + 4, 0, Math.PI)], { fill: alpha(look.glass, 0.42) });
  g.line(oval(TALL, R + 2, Math.PI, TAU), { stroke: look.edge, width: 1.2 }).line(oval(FLOOR, R), { stroke: mix(look.edge, look.glass, 0.4), width: 0.9 });
  const water = mix(look.water, look.wax, 0.1 + 0.28 * clamp((cap(s.T) * clamp(s.d / 60)) / 104));
  g.poly(oval(FLOOR, R), { fill: shade(water, 0.18), alpha: 0.5 }); g.poly(wall(FLOOR, top), { fill: water, alpha: 0.42 });
  if (sn > 0.02) for (const c of cubes) if (c.where === "water" && c.z < FLOOR + 14) g.shadow(p(c.x + 5, c.y - 3, FLOOR), c.size * 0.86, c.size * 0.86 * sn + 1, 0.5 * clamp(sn * 5) * (1 - (c.z - FLOOR) / 14));
  cubes.filter((c) => c.where === "water").forEach((c) => block(g, look, V, c, grain, 1, px));
  gauge(g, look, s, t); syrup(g, look, V, cubes, s, t, top);
  g.poly(wall(FLOOR, top), { fill: g.linear([GX - R, 0], [GX + R, 0], [[0, alpha(shade(water, -0.25), 0.42)], [0.16, alpha(water, 0.08)], [0.7, alpha(water, 0.1)], [1, alpha(shade(water, -0.3), 0.5)]]), alpha: 1 - 0.6 * grain });
  g.poly(oval(top, R), { fill: g.linear(p(GX - R, 0, top), p(GX + R, 0, top), [[0, shade(water, 0.62)], [1, shade(water, 0.25)]]), alpha: 0.6 }).line(oval(top, R), { stroke: shade(water, 0.7), width: 1.6 });
  ripples(g, look, V, s, top); cubes.filter((c) => c.where === "air").forEach((c) => block(g, look, V, c, 0, 1, px));
  // the glass in front: thick foot, two walls, a rim, light down the left side
  const side = (x) => [p(GX + x, 0, 0), p(GX + x, 0, TALL)];
  for (const x of [-R - 2, R + 2]) g.line(side(x), { stroke: look.edge, thick: 5 + 2.4 * px, cap: "butt" }).line(side(x), { stroke: mix(look.glass, look.water, 0.18), thick: 5, cap: "butt" }).line(side(x - 0.8), { stroke: look.cream, thick: 1.4, alpha: 0.85, cap: "butt" });
  g.poly([...oval(0, R + 4.5, 0, Math.PI), p(GX - R - 4.5, 0, FLOOR), ...oval(FLOOR, R, 0, Math.PI).reverse(), p(GX + R + 4.5, 0, FLOOR)], { fill: g.linear([GX - R, 0], [GX + R, 0], [[0, look.cream], [0.3, mix(look.glass, look.water, 0.25)], [0.6, look.glass], [1, mix(look.glass, look.water, 0.5)]]), alpha: 0.8, stroke: look.edge, width: 1.3 });
  g.line(oval(TALL, R + 2, 0, Math.PI), { stroke: look.edge, thick: 4 + 2.2 * px }).line(oval(TALL, R + 2, 0, Math.PI), { stroke: look.glass, thick: 4 }).line(oval(TALL + 0.8, R + 2, 1.7, 2.8), { stroke: look.cream, thick: 2 });
  g.poly([p(GX - 56, -47, 24), p(GX - 47, -56, 20), p(GX - 47, -56, 226), p(GX - 56, -47, 224)], { fill: look.cream, alpha: 0.3 * (1 - grain) }).poly([p(GX + 62, -38, 30), p(GX + 65, -34, 32), p(GX + 65, -34, 214), p(GX + 62, -38, 212)], { fill: look.cream, alpha: 0.36 * (1 - grain) });
  if (grain < 1) for (let v = 0; v <= 100; v += 20) g.type(String(v), [GX - R - 9, mercury(v, s.tilt) + Math.min(11, 30 * px) * 0.34], Math.min(11, 30 * px), { fill: look.ink, anchor: "right", alpha: 1 - grain });
  left.sort((a, b) => key(b) - key(a)).forEach((c) => block(g, look, V, c, 0, 1, px)); cubes.filter((c) => c.where === "fly").forEach((c) => block(g, look, V, c, 0, 1, px));
  if (s.T > 55) steam(g, look, V, clamp((s.T - 55) / 35), t);
  if (grain > 0.01) { const dy = p(SX, LAST[1] - Q / 2, FLOOR + Q)[1] - TOP; g.rect(env.view[0] - 1, env.view[1] - 1, wide + 2, env.view[3] - env.view[1] + 2, { fill: mix(look.wax, look.electron, 0.25), alpha: 0.2 * grain * clamp(s.crowd - 0.4, 0, 1.6) }); g.with({ at: [0, dy] }, () => near(g, look, s, t, grain)); }
}

const THX = GX - 63, STEM = 288, BULB = 16;
const mercury = (T, tilt) => { const z = FLOOR + BULB; return -z * Math.cos((tilt * Math.PI) / 180) - 16 - (T / 100) * STEM; };
/** The thermometer stands in the gap between the cubes and the wall. */
function gauge(g, look, s) { g.with({ clip: [[THX - 9.2, -700], [THX + 14, -700], [THX + 14, 20], [THX - 13.5, 20], [THX - 13.5, 5 - (FLOOR + BULB + 16) * Math.cos((s.tilt * Math.PI) / 180)], [THX - 9.2, 5 - (FLOOR + BULB + 16) * Math.cos((s.tilt * Math.PI) / 180)]] }, () => thermometer(g, look, { at: [THX, -(FLOOR + BULB) * Math.cos((s.tilt * Math.PI) / 180)], h: STEM, w: 8, T: s.T, lo: 0, hi: 100, step: 20 })); }
/** Where cube n is: in its tower, on its way over, or in the water. */
function cube(n, s, top) {
  const second = n >= 52, m = n % 52, lv = 12 - Math.floor(m / 4), c = m % 4, turn = 0.42 + (hash(lv, 5 + (second ? 9 : 0)) - 0.5) * 0.09, ux = c % 2 ? 1 : -1, uy = c > 1 ? -1 : 1, x0 = TX + (second ? 420 * (1 - smooth(s.come)) : 0);
  const tx = x0 + (ux * Math.cos(turn) - uy * Math.sin(turn)) * 16.3, ty = (ux * Math.sin(turn) + uy * Math.cos(turn)) * 16.3, tz = lv * Q, d = gone(n, s.d);
  if (second && s.come < 0.01) return null; if (d <= 0) return { x: tx, y: ty, z: tz, size: Q - 0.6, a: turn, where: "tower", n, x0 };
  const u = clamp(d / 3), sink = clamp((d - 2.7) / 2.3), left = solid(n, s.d, s.T); if (left <= 0) return null;
  // the place on the bottom: nine around for those passing through, neat layers for the pile that stays
  const q = n % 9, spot = (r, k) => { const a = (k % 2 ? 0.1 : -0.06) + k * 0.02, X = ((r % 3) - 1) * 33, Y = (1 - Math.floor(r / 3)) * 33; return [X * Math.cos(a) - Y * Math.sin(a) + 3, X * Math.sin(a) + Y * Math.cos(a), a]; };
  let [x, y, a] = spot((q * 4) % 9, n), z = FLOOR; if (n === 51) [x, y, a] = [LAST[0] - GX, LAST[1], -0.36 * phase(s.tilt, 6, 18)]; if (n === 50) [x, y, a] = [-18, 4, 0.5];
  const r = 103 - n, k = Math.floor(r / 9), P = spot(r % 9, k); x = lerp(x, P[0], s.pile); y = lerp(y, P[1], s.pile); a = lerp(a, P[2], s.pile); z = lerp(z, FLOOR + k * (Q + 0.2), s.pile);
  const size = (Q - 0.6) * Math.cbrt(left), fly = smooth(u), peak = Math.max(tz, TALL + 20) + 46, zz = u < 0.5 ? lerp(tz, peak, Math.sin(u * Math.PI)) : lerp(peak, top - 4, (2 * u - 1) ** 2);
  if (u < 1) return { x: lerp(tx, GX + x, phase(u, 0.12, 0.72)), y: lerp(ty, y, fly), z: zz, size, a: lerp(turn, a + 1.6, fly), lean: Math.sin(u * Math.PI) * 0.5, where: u > 0.68 && zz < TALL + 24 ? "air" : "fly", n };
  return { x: GX + x, y, z: lerp(top - 4, z, smooth(sink)), size, a: a + 1.6 * (1 - smooth(sink)), where: "water", n, busy: 4 * left * (1 - left) * (1 - part(d, 10.5, 12)) + (sink < 1 ? 0.6 : 0) };
}
/** One cube of sugar: three faces full of grains, with soft edges. */
function block(g, look, V, c, grain, a0, px) {
  const h = c.size / 2, co = Math.cos(c.a), si = Math.sin(c.a), at = (x, y, z) => { const Z = z - h, l = (c.lean ?? 0), X = x * Math.cos(l) - Z * Math.sin(l), W = x * Math.sin(l) + Z * Math.cos(l) + h; return V.p(c.x + X * co - y * si, c.y + X * si + y * co, c.z + W); }, sugar = shade(look.wax, 0.45);
  const sides = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([x, y]) => ({ x, y, f: -(x * si + y * co) })).filter((q) => q.f > 0.02);
  for (const q of sides) { const e = [-q.y, q.x], nx = q.x * co - q.y * si, k = lerp(-0.3, 0.06, clamp((0.75 - nx) / 1.5)), pt = (u, v) => at(q.x * h + e[0] * u * h, q.y * h + e[1] * u * h, h + v * h), F = [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)], tone = mix(shade(look.wax, k + 0.12), shade(look.wood, 0.1), 0.05);
    g.poly(F, { fill: g.linear(pt(0, 1), pt(0, -1), [[0, shade(tone, 0.16)], [1, shade(tone, -0.05)]]), stroke: look.edge, width: 1 - 0.6 * grain, join: "round" }); if (c.size / px > 26) speck(g, look, pt, c.n * 3 + q.x + 1, tone, 1 - grain); }
  if (V.sn > 0.01) { const pt = (u, v) => at(u * h, v * h, c.size); g.poly([pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)], { fill: sugar, stroke: look.edge, width: 1, join: "round" }); if (c.size / px > 26) speck(g, look, pt, c.n * 3 + 7, sugar, 1); g.line([pt(-0.93, 0.9), pt(-0.93, -0.93), pt(0.9, -0.93)], { stroke: shade(look.cream, 0.8), width: 1.2, alpha: 0.9 }); }
}
function speck(g, look, pt, seed, tone, a) { const q = (n, s) => range(n, (i) => { const u = hash(i, seed + s) * 1.84 - 0.92, v = hash(i, seed + s + 50) * 1.84 - 0.92, e = 0.045 + 0.05 * hash(i, seed + s + 90); return [pt(u - e, v), pt(u, v + e * 1.2), pt(u + e, v), pt(u, v - e)]; }); g.poly(q(16, 1), { fill: shade(tone, -0.13), alpha: a }).poly(q(12, 200), { fill: shade(look.cream, 0.7), alpha: a }); }
/** Heavy syrup sliding off sugar that is dissolving. */
function syrup(g, look, V, cubes, s, t, top) { for (const c of cubes) if (c.where === "water" && c.busy > 0.08) for (let i = 0; i < 4; i++) { const x = c.x + (hash(i, c.n) - 0.5) * c.size * 1.3, z0 = c.z + c.size * 0.8, w = range(45, (q) => q / 4).map((k) => V.p(x + wobble(k * 0.6 + t * 0.8 + i * 9, c.n) * (2 + k * 0.7), c.y - 8, Math.min(top - 3, z0 + k * 4.6 * (0.6 + 0.6 * hash(i, c.n + 3))))); g.line(w, { stroke: look.cream, width: 1.5, alpha: 0.55 * clamp(c.busy) }); } }
/** Rings where a cube went in. */
function ripples(g, look, V, s, top) { for (let n = 0; n < 104; n++) { const k = (gone(n, s.d) - 2.8) / 4; if (k <= 0 || k >= 1) continue; const x = GX + ((((n % 9) * 4) % 3) - 1) * 20, r = 10 + 44 * k; g.with({ clip: range(41, (i) => V.p(GX + (R - 1) * Math.cos((i / 40) * TAU), (R - 1) * Math.sin((i / 40) * TAU), top)) }, () => g.ellipse(V.p(x, 0, top), r, r * V.sn, { stroke: look.cream, width: 1.6, alpha: Math.sin(Math.PI * k) * 0.9 })); } }
function steam(g, look, V, a, t) { for (let i = 0; i < 5; i++) { const x = GX + 6 + (i - 2) * 22, w = range(22, (k) => { const u = k / 21; return V.p(x + Math.sin(u * 7 + t * 0.9 + i * 2) * 9 * u + 8 * u, 0, TALL - 40 + u * (92 + 30 * hash(i, 4)) * (0.4 + 0.6 * a)); }); g.line(w, { stroke: look.cream, thick: 4.5, alpha: 0.42 * a }); } }

/** A sugar molecule, drawn as its two rings and the oxygen atom that joins them. */
const HEX = range(7, (i) => [-0.62 + 0.42 * Math.cos((i * TAU) / 6 + 0.52), 0.4 * Math.sin((i * TAU) / 6 + 0.52)]), PENT = range(6, (i) => [0.62 + 0.36 * Math.cos((i * TAU) / 5 + Math.PI), 0.36 * Math.sin((i * TAU) / 5 + Math.PI)]);
function sugar(g, look, at, rot, { dim = 0 } = {}) {
  const c = mix(shade(look.wax, 0.12), mix(look.wax, look.wood, 0.42), dim), red = mix(look.oxygen, mix(look.wood, look.wax, 0.3), dim * 0.55);
  g.with({ at, rot }, () => {
    const body = [HEX, PENT, [[-0.28, 0], [0.28, 0]]]; g.line(body, { stroke: look.edge, thick: 0.38 + 2.4 * g.px }).line(body, { stroke: shade(c, -0.24), thick: 0.38 });
    const co = Math.cos(-(rot ?? 0)), si = Math.sin(-(rot ?? 0)), sh = (k) => [-k * co + k * si, -k * si - k * co]; g.with({ at: sh(0.028) }, () => g.line(body, { stroke: c, thick: 0.29 })); g.with({ at: sh(0.07) }, () => g.line(body, { stroke: shade(c, 0.4), thick: 0.07, alpha: 0.9 }));
    for (const q of [HEX[5], [0, 0], PENT[1]]) g.circle(q, 0.17, { fill: red, stroke: look.edge, width: 1 }).circle(add(q, sh(0.05)), 0.05, { fill: look.cream, alpha: 0.85 });
  });
}
/** The crowd repeats to the sides and above, so it reaches past the page while the camera comes closer. */
const TILES = [-52, -26, 0, 26].flatMap((x) => [0, -18, -36, -54].map((y) => [x, y]));
const wet = (g, look, at, turn, quiet = 0.35) => molecule(g, look, "water", { at, k: 0.0022, turn, quiet });
/** The side of the last cube, close enough to see its molecules, and the water above it. */
function near(g, look, s, t, a) {
  const [vx0, vy0, vx1, vy1] = g.env.view, hot = 1 + 1.7 * s.warm, sh = (i, k) => [wobble(t * 5 + i * 3.1, k) * 0.075 * hot, wobble(t * 5 + i * 2.7, k + 2) * 0.055 * hot];
  g.with({ alpha: a }, () => {
    g.rect(LAST[0] - Q / 2, TOP, Q, DEEP, { fill: mix(look.wax, look.wood, 0.34) });
    // the water: pale enough for the crowd in it to stand out
    for (const [kx, ky] of TILES) for (const [i, w0] of WATERS.entries()) { const p = [w0[0] + kx, w0[1] + ky]; if (p[0] < vx0 - 1 || p[0] > vx1 + 1 || p[1] < vy0 - 1 || p[1] > vy1 + 1) continue; const q = add(p, [wobble(t * 0.7 + i, 12) * 0.24, wobble(t * 0.7 + i, 13) * 0.24]), j = sh(i, 21); wet(g, look, add(q, j), hash(i, 14) * 360 + t * (hash(i, 15) - 0.5) * 60); }
    // the crystal: whole rows, then one unfinished row on top
    const i0 = Math.floor((vx0 - SX) / LONG) - 1, i1 = Math.ceil((vx1 - SX) / LONG) + 1, j1 = Math.min(18, Math.ceil((vy1 - TOP) / ROW) + 1);
    for (let j = j1; j >= -1; j--) for (let i = i0; i <= i1; i++) { if (j === -1 && i > -3) continue; const p = seat(i, j); if (Math.abs(p[0] - LAST[0]) > Q / 2 - 1) continue; const ex = trade(i, j, s, t); if (ex) continue; sugar(g, look, add(p, sh(i * 7 + j * 31, 31)), (j & 1 ? 0.07 : -0.07), { dim: clamp(0.16 + 0.2 * j, 0, 1) }); }
    // the loose crowd, more of it in warm water, each half coming in from beyond the page
    const N = LOOSE.length; for (const [kx, ky] of TILES) LOOSE.forEach((p0, i) => { const p = [p0[0] + kx, p0[1] + ky]; if (p[0] < vx0 - 19 || p[0] > vx1 + 19 || p[1] < vy0 - 7) return; const half = i < N / 2, c = smooth(half ? clamp(s.crowd * 1.25 - (i / N) * 0.5) : clamp((s.crowd - 1) * 1.25 - ((i - N / 2) / N) * 0.5)); if (c < 0.001) return; const away = [(p[0] < SX ? -1 : 1) * 17 * (1 - c), -5 * (1 - c)], q = add(add(p, away), [wobble(t * 0.33 + i * 5, 41) * 0.62, wobble(t * 0.33 + i * 5, 42) * 0.5]); sugar(g, look, add(q, sh(i, 43)), hash(i, 44) * TAU + wobble(t * 0.25 + i * 3, 45) * 0.9); });
    // those that leave and come back
    const away = [[3.1, -3.7], [-1.5, -4.6], [-4.7, -3.5]];
    step3.forEach(([i, j], n) => { const h = seat(i - 1, j), u = smooth(clamp(s.off * 1.5 - n * 0.25)) * (n === 0 ? 1 : 0), r = n === 0 ? smooth(s.back) : 0, w = u * (1 - r), out = add(h, away[n], 1), p = add([lerp(h[0], out[0], w), lerp(h[1], out[1], w ** 0.8)], sh(n, 51)), tug = 1 - r * (1 - s.swap), ex = path(n, s, t), q = add(p, ex.p); sugar(g, look, q, w * 0.7 + ex.turn);
      if (n === 0) for (let k = 0; k < 6; k++) { const b = -2.9 + k * 0.56, m = add(q, [1.62 * Math.cos(b), 1.02 * Math.sin(b)]); wet(g, look, add(m, sh(k, 61)), (b * 180) / Math.PI + (k % 2 ? 0 : 180) - 0, 0); } });
    if (s.warm > 0) for (const n of [3, 4]) { const [i, j] = [[1, 0], [3, 0]][n - 3], h = seat(i, j), ex = path(n, s, t); sugar(g, look, add(add(h, ex.p), sh(n, 71)), ex.turn, { dim: 0.16 * (1 - s.warm) }); }
  });
}
/** Sites whose molecule is drawn by its own path. */
const trade = (i, j, s) => s.warm > 0 && j === 0 && (i === 1 || i === 3) ? true : false;
/** Leaving and coming back for ever. Each site sends one off and gets one back in the same time, so the cube keeps its size. */
function path(n, s, t) {
  const on = n < 3 ? s.swap : s.warm, c = mod(t / 9 + n * 0.37 + 0.1, 1), go = part(c, 0.28, 0.6), ret = part(c, 0.7, 1), side = n % 2 ? -1 : 1, far = go < 1 ? go * go * (3 - 2 * go) : 1 - smooth(ret), s2 = ret > 0 ? -side : side;
  return { p: [s2 * far * (4 + n) * on, -17 * far * on + wobble(t * 6 + n, 3) * 0.05 * on], turn: far * s2 * 2.4 * on };
}
