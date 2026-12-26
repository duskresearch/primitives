import { clamp, hash, lerp, part, phase, range, smooth, spread, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

// The house and the kitchen behind its window. Kitchen units are centimeters, with 0,0 in the middle of the window.
export const K = 26 / 440, EYE = -15.15; // how large a centimeter is on the land, and how high the window sits above the doorstep
export const inRoom = (house, [x, y, w, h]) => [house[0] + x * K, house[1] + EYE + y * K, w * K, h * K];
const G = 981, HANG = [-45, -184], CORD = 104;
// The slow wave throws the room sideways at two speeds at once: reach in cm, speed, start.
const THROW = [[9, 3.4, 0], [3.2, 8.3, 1]];
// Anything that hangs falls behind the room it hangs in. This is the steady swing of a damped pendulum whose hook is moved by THROW.
const hangs = (long, loss) => (t) => { const w0 = Math.sqrt(G / long); return THROW.reduce((s, [A, w, f]) => s + ((A * w * w) / long / Math.hypot(w0 * w0 - w * w, 2 * loss * w0 * w)) * Math.sin(w * t + f - Math.atan2(2 * loss * w0 * w, w0 * w0 - w * w)), 0); };
const lamp = hangs(CORD, 0.06), mug = hangs(20, 0.15), cloth = hangs(34, 0.25);
// After a kick from below a thing flies up and bounces: height in cm, u seconds after the kick.
const hop = (u, v) => { for (let i = 0; i < 4; i++) { const T = (2 * v) / G; if (u < T) return v * u - (G * u * u) / 2; u -= T; v *= 0.45; } return 0; };
// Where everything in the room is at time t. p: how hard the jolt is, q: how hard the shaking is.
export const shaken = (t, p, q) => { const u = (t + 1.12) % 3.2, kick = p * (0.16 + 0.84 * Math.exp(-u / 0.42) * Math.min(1, u / 0.04) - 0.16 * Math.exp(-u / 0.42)); return {
  dx: q * THROW.reduce((s, [A, w, f]) => s + A * Math.sin(w * t + f), 0), dy: 1.4 * kick * Math.cos(26 * u), lamp: q * lamp(t) + 0.07 * kick * Math.sin(9 * u), mug: q * mug(t) + 0.3 * kick * Math.sin(19 * u), cloth: q * cloth(t) + 0.12 * kick * Math.sin(11 * u),
  slosh: -Math.atan(q * THROW.reduce((s, [A, w, f]) => s + (A * w * w * Math.sin(w * t + f)) / G, 0)) + 0.22 * kick * Math.sin(17 * u), hop: (v) => p * hop(u, v), rock: (i) => q * 0.085 * Math.sin(8.3 * t + i * 1.7) + 0.08 * kick * Math.sin(23 * u + i) }; };

// The glass, cut along the lines where it will break, so the pieces are there before the reader sees them part.
const p0 = [0, -14], q0 = [2, -25], L1 = [-10, -12], L2 = [-11, -24], R1 = [10, -12], R2 = [11.2, -26];
const SHARDS = [[[-9, 0], [2, 0], p0, L1], [[2, 0], [9, 0], R1, p0], [L1, p0, L2], [p0, q0, L2], [p0, R1, q0], [R1, R2, q0], [L2, q0, [1, -36], [-12, -36]], [q0, R2, [12, -36], [1, -36]]];
// where each piece comes to rest, how far it turns, and how flat it lies
const REST = [[-3, 0.1, 0.9], [17, 1.4, 0.34], [-21, 0.5, 0.4], [9, 2.6, 0.5], [47, -0.7, 0.36], [31, 2.1, 0.4], [-34, -1.2, 0.42], [64, 1.1, 0.3]];
function glass(g, look, m, line, pen) {
  const f = m.fall, slide = phase(f, 0.34, 0.54), air = part(f, 0.54, 0.74), burst = part(f, 0.74, 1), c = look.quartz, lit = mix(c, look.cream, 0.6);
  const mid = [lerp(lerp(36, 25, slide), 4, air), lerp(lerp(-35, -31, slide), 29, air * air)], rot = lerp(lerp(0, -0.62, slide), -1.66, air) + (1 - phase(f, 0.3, 0.5)) * m.rock(2) * 0.9, up = (1 - slide) * m.hop(60);
  const inn = (a, b) => (h) => lerp(a, b, h / 36), wide = inn(8, 11), top = 22;
  if (burst <= 0) return g.with({ at: [mid[0], mid[1] - up], rot }, () => g.with({ at: [0, 17] }, () => {
    const tilt = clamp(m.slosh * (1 - slide) - rot, -0.75, 0.75), wl = -top + Math.tan(-tilt) * wide(top), wr = -top - Math.tan(-tilt) * wide(top);
    g.poly([[-9, 0], [9, 0], [12, -36], [-12, -36]], { fill: alpha(c, 0.26), stroke: lit, width: 1.5 * pen });
    g.poly([[-wide(4), -4], [wide(4), -4], [wide(-wr), wr], [-wide(-wl), wl]], { fill: g.linear([-10, 0], [10, 0], [[0, alpha(lit, 0.75)], [0.35, alpha(c, 0.8)], [1, alpha(shade(c, -0.35), 0.85)]]) }).line([[-wide(-wl), wl], [wide(-wr), wr]], { stroke: lit, width: 1.8 * pen, cap: "round" });
    g.poly([[-9, 0], [9, 0], [9.3, -3.4], [-9.3, -3.4]], { fill: alpha(lit, 0.55) }).line([[-7.4, -6], [-9.6, -33]], { stroke: look.cream, thick: 1.5, alpha: 0.8, cap: "round" }).line([[7.6, -7], [9.4, -31]], { stroke: look.cream, thick: 0.7, alpha: 0.4, cap: "round" }).ellipse([0, -36], 12, 1.3, { stroke: shade(lit, 0.25), width: 1.3 * pen });
  }));
  const out = 1 - (1 - burst) ** 2.4, C = Math.cos(rot), Z = Math.sin(rot), place = ([x, y]) => [mid[0] + x * C - (y + 17) * Z, mid[1] + x * Z + (y + 17) * C];
  g.poly([[4 - 48 * out - 6, 40], [4 + 52 * out + 6, 40], [4 + 47 * out + 4, 40 - 9 * (1 - out) - 1.6], [4 - 43 * out - 4, 40 - 9 * (1 - out) - 1.6]], { fill: alpha(mix(c, look.cream, 0.35), 0.75) });
  const drip = 45 + 9 * phase(burst, 0.5, 1), tear = [[2.4, 40.6], [1.1, 41.5], [0.65, 43], [0.5, drip - 3.6], [0.9, drip - 2.2], ...range(7, (i) => [1.6 * Math.cos((i / 6) * Math.PI / 2), drip + 1.6 * Math.sin((i / 6) * Math.PI / 2)])]; g.poly([...tear, ...tear.map(([x, y]) => [-x, y]).reverse()].map(([x, y]) => [x - 9, y]), { fill: mix(c, look.cream, 0.4), alpha: 0.72 * phase(burst, 0.4, 0.7) });
  SHARDS.forEach((s, i) => {
    const own = s.map(place), n = own.length, m0 = [0, 1].map((k) => own.reduce((a, p) => a + p[k], 0) / n), [x, turn, lie] = REST[i], a = turn * out, flat = lerp(1, lie, out), ca = Math.cos(a), sa = Math.sin(a), spun = own.map((p) => [(p[0] - m0[0]) * ca - (p[1] - m0[1]) * sa, ((p[0] - m0[0]) * sa + (p[1] - m0[1]) * ca) * flat]);
    const low = Math.max(...spun.map((p) => p[1])), at = [lerp(m0[0], x, out), lerp(m0[1], 40 - low, out) - (16 + 10 * hash(i, 5)) * 4 * burst * (1 - burst)];
    g.poly(spun.map((p) => [p[0] + at[0], p[1] + at[1]]), { fill: g.linear([at[0] - 6, at[1] - 6], [at[0] + 7, at[1] + 7], [[0, alpha(lit, 0.85)], [0.5, alpha(c, 0.62)], [1, alpha(shade(c, -0.2), 0.75)]]), stroke: lit, width: 1.2 * pen });
  });
}
export function kitchen(g, look, m, pen = 1) {
  const ink = look.edge, line = (w = 1.1, o) => ({ stroke: ink, width: w * pen, ...o }), wall = mix(look.rust, ink, 0.56), warm = mix(look.ochre, look.cream, 0.45), wood = mix(look.ochre, look.rust, 0.5);
  const bulb = [HANG[0] + (CORD - 5) * Math.sin(m.lamp), HANG[1] + (CORD - 5) * Math.cos(m.lamp)], axis = Math.PI / 2 - m.lamp;
  g.rect(-1200, -1200, 2400, 2400, { fill: wall }).line(range(27, (i) => [[(i - 13) * 26 + 6, -1200], [(i - 13) * 26 + 6, 40]]), { stroke: ink, width: pen, alpha: 0.4 }).line(range(27, (i) => [[(i - 13) * 26 + 8, -1200], [(i - 13) * 26 + 8, 40]]), { stroke: look.rust, width: pen, alpha: 0.4 });
  // light falls out of the shade in a wide cone that leans with the lamp
  g.with({ blend: "screen" }, () => { for (const [h, a] of [[1.43, 0.13], [1.36, 0.1], [1.26, 0.09], [1.1, 0.09]]) g.wedge(bulb, 420, axis - h, axis + h, { fill: g.radial(bulb, 420, [[0, alpha(warm, a * 2.4)], [0.16, alpha(warm, a * 1.3)], [0.5, alpha(look.ochre, a * 0.5)], [1, alpha(look.ochre, 0)]]) }); });
  // a thing made of clay: lit on the side of the lamp, with its shadow on the wall
  const clay = (sil, c, w, o) => g.poly(sil, { fill: g.linear([-w, 0], [w, 0], [[0, shade(c, 0.16)], [0.32, c], [0.75, shade(c, -0.32)], [1, shade(c, -0.52)]]), ...line(1.3), ...o });
  const stand = (x, y, i, v, sil, f) => { const r = m.rock(i) * 0.7, up = m.hop(v); g.with({ clip: [[-400, -400], [900, -400], [900, y], [-400, y]] }, () => g.with({ at: [x + 8, y + 5 - up], rot: r }, () => g.poly(sil, { fill: ink, alpha: 0.34 }))); g.with({ at: [x, y - up], rot: r }, f); };
  // the clock: 4:31 and no seconds when the jolt comes
  g.with({ at: [-148, -32] }, () => {
    g.circle([-6, 6], 37, { fill: ink, alpha: 0.4 }).circle([0, 0], 37, { fill: g.linear([-30, -30], [30, 30], [[0, shade(wood, -0.5)], [1, shade(wood, 0.05)]]), ...line(1.6) }).circle([0, 0], 32, { fill: g.linear([-30, -20], [30, 10], [[0, shade(look.cream, -0.22)], [1, shade(look.cream, 0.1)]]), ...line(1.2) });
    const at = (s, r) => [r * Math.sin((s / 60) * TAU), -r * Math.cos((s / 60) * TAU)], a = (s) => (s / 60) * TAU - Math.PI / 2;
    if (m.sec > 0.02) { g.wedge([0, 0], 31, a(0), a(m.sec), { fill: look.lava, alpha: 0.42 }); range(Math.ceil(m.sec), (i) => g.arc([0, 0], 29.2, a(i), a(Math.min(m.sec, i + 1)), { stroke: i % 2 ? shade(look.cream, 0.4) : look.rust, thick: 3.6, cap: "butt" })); g.arc([0, 0], 27.4, a(0), a(m.sec), line(1)); }
    g.line(range(60, (i) => [at(i, i % 5 ? 29.6 : 26.6), at(i, 31.2)]), line(1.1, { stroke: look.basalt })).line(range(12, (i) => [at(i * 5, 27), at(i * 5, 31.2)]), { stroke: look.basalt, thick: 1 });
    for (const [n, x, y] of [["12", 0, -20.5], ["3", 21, 0], ["6", 0, 20.5], ["9", -21, 0]]) g.type(n, [x, y], 9.5, { weight: 600, fill: look.basalt, anchor: "middle", base: "middle" });
    const hand = (turn, long, w) => g.with({ rot: turn * TAU }, () => g.poly([[-w, 5], [w, 5], [w * 0.55, -long], [-w * 0.55, -long]], { fill: ink }));
    hand((4 + 31 / 60) / 12, 15, 1.9); hand((31 + m.sec / 60) / 60, 25, 1.4); g.with({ rot: (m.sec / 60) * TAU }, () => g.line([[0, 8], [0, -29.5]], { stroke: look.lava, thick: 1, cap: "round" })); g.circle([0, 0], 2.4, { fill: look.lava, ...line(1) });
  });
  // shelf
  g.poly([[40, -11], [600, -11], [600, 12], [58, 12]], { fill: g.linear([0, -11], [0, 12], [[0, alpha(ink, 0.6)], [1, alpha(ink, 0)]]) });
  for (const x of [68, 188]) g.line([[[x, -11], [x, 13]], [[x, 9], [x + 9, 5], [x + 15, -3], [x + 17, -11]]], { stroke: ink, thick: 2.8, cap: "round", join: "round" }).line([[x - 0.8, -9], [x - 0.8, 12]], { stroke: look.slate, width: 1.2 * pen });
  g.rect(34, -18, 700, 7.5, { fill: g.linear([34, 0], [230, 0], [[0, shade(wood, 0.2)], [1, shade(wood, -0.38)]]), ...line(1.4) }).line([[35, -16.6], [700, -16.6]], { stroke: warm, width: 1.6 * pen, alpha: 0.75 }).line([[[44, -13.6], [96, -14.2], [150, -13.4]], [[120, -12.6], [214, -13]]], line(0.8, { alpha: 0.45 }));
  // three cups on hooks
  [[100, look.cream], [131, look.slate], [162, look.ochre]].forEach(([x, c], i) => { g.line([[x, -11], [x, -7.5], [x + 2, -5.6], [x + 3.4, -7]], { stroke: ink, thick: 1.4, cap: "round" }); const cup = "M-11 8 Q-11 6.5 -9 6.5 L9 6.5 Q11 6.5 11 8.5 L11 23 Q11 25 9 25 L-9 25 Q-11 25 -11 23.5Z", rot = -m.mug * (1 + 0.12 * spread(i, 8)); g.with({ at: [x + 9, -2], rot }, () => g.poly(cup, { fill: ink, alpha: 0.32 })); g.with({ at: [x + 1, -7], rot }, () => { g.arc([0, 5.5], 5.4, Math.PI * 1.02, Math.PI * 1.98, { stroke: ink, thick: 3.4 }).arc([0, 5.5], 5.4, Math.PI * 1.02, Math.PI * 1.98, { stroke: shade(c, -0.12), thick: 2 }); clay(cup, c, 12).rect(-11, 7.2, 2.6, 17, { fill: shade(c, -0.45), r: 1 }).line([[4, 7], [4, 24.6]], { stroke: shade(c, -0.4), thick: 1.6, alpha: 0.7 }); }); });
  // on the shelf: salt, bowls, a jug
  const jar = "M-14 0 L-15 -25 Q-15 -33 -9 -34 L9 -34 Q15 -33 15 -25 L14 0Z"; stand(80, -18, 3, 42, jar, () => { clay(jar, look.cream, 15).type("SALT", [0, -15], 8, { weight: 600, fill: look.rust, anchor: "middle", base: "middle", track: 0.6 }); g.with({ at: [0, -34 - m.hop(74)], rot: m.rock(9) * 1.4 }, () => clay("M-11 0 L11 0 L10 -4 Q4 -6.5 0 -6.5 Q-4 -6.5 -10 -4Z", mix(look.cream, look.ochre, 0.35), 11).circle([0, -8.4], 2.6, { fill: shade(look.ochre, -0.1), ...line(1.1) })); });
  [[look.ochre, 24], [look.cream, 23], [look.rust, 22]].forEach(([c, w], i) => { const b = `M-9 0 L9 0 Q${w - 3} -4 ${w} -13 L-${w} -13 Q-${w - 3} -4 -9 0Z`; stand(127, -18 - i * 7, 4 + i, 34 + i * 16, b, () => clay(b, c, w).line([[-w, -13], [w, -13]], { stroke: shade(c, 0.35), width: 1.6 * pen })); });
  const jug = "M-13 0 Q-21 -14 -15 -28 Q-11 -36 -12 -44 L-17 -49 L9 -47 Q8 -36 13 -28 Q20 -14 12 0Z"; stand(180, -18, 8, 30, jug, () => { g.line([[9, -42], [20, -41], [23, -30], [15, -20]], { stroke: ink, thick: 5, cap: "round", join: "round" }).line([[9, -42], [20, -41], [23, -30], [15, -20]], { stroke: shade(look.slate, -0.3), thick: 3, cap: "round", join: "round" }); clay(jug, look.slate, 18).line([[-16, -20], [16, -20]], { stroke: shade(look.cream, -0.2), thick: 1.6, alpha: 0.7 }); });
  // the counter
  g.rect(-1200, 48, 2400, 1300, { fill: mix(look.rust, ink, 0.8) }).rect(-1200, 48, 2400, 12, { fill: g.linear([0, 48], [0, 60], [[0, alpha(ink, 0.75)], [1, alpha(ink, 0)]]) }).line([[[62, 54], [62, 500]], [[142, 54], [142, 500]]], line(1.3, { alpha: 0.8 }));
  for (const x of [134, 150]) g.circle([x, 72], 2.8, { fill: wood, ...line(1) });
  for (const [a, b] of [[70, 126], [158, 214]]) g.line([[a, 500], [a, 61], [b, 61]], line(1.3, { alpha: 0.85 })).line([[b, 61], [b, 500]], { stroke: wood, width: pen, alpha: 0.4 });
  // a dish towel over a rail: it hangs, so it swings
  g.line([[28, 57], [58, 57]], { stroke: ink, thick: 3, cap: "round" }).line([[28, 56.8], [58, 56.8]], { stroke: shade(look.slate, 0.1), thick: 1.5, cap: "round" });
  { const c = mix(look.cream, ink, 0.2), hem = (u, v) => [32.5 + 20 * u + 34 * m.cloth * v ** 1.5 + 0.8 * v * Math.sin(u * 8 + v * 2.4), 55.6 + 37 * v + 0.8 * v * Math.cos(u * 8 + 1)], band = (a, b) => [...range(13, (i) => hem(i / 12, a)), ...range(13, (i) => hem(1 - i / 12, b))], all = [...range(9, (i) => hem(0, 1 - i / 8)), ...range(9, (i) => hem(1, i / 8)), ...range(13, (i) => hem(1 - i / 12, 1))];
    g.poly(all.map(([x, y]) => [x + 3.4, y + 2.6]), { fill: ink, alpha: 0.5 }).poly(all, { fill: g.linear([31, 0], [54, 0], [[0, shade(c, 0.12)], [0.3, c], [0.42, shade(c, -0.14)], [0.55, c], [1, shade(c, -0.34)]]) });
    for (const [a, b] of [[0.68, 0.71], [0.74, 0.82], [0.85, 0.88]]) g.poly(band(a, b), { fill: shade(look.rust, -0.05) });
    g.poly(all, { fill: g.linear([0, 55], [0, 74], [[0, alpha(ink, 0.6)], [1, alpha(ink, 0)]]), ...line(1.3) }).line([0.36, 0.7].map((u) => range(8, (i) => hem(u, 0.08 + 0.115 * i))), line(0.9, { alpha: 0.4 })); }
  g.rect(-1200, 40, 2400, 8.5, { fill: g.linear([-160, 0], [230, 0], [[0, shade(wood, -0.3)], [0.32, shade(wood, 0.16)], [1, shade(wood, -0.42)]]), ...line(1.5) }).line([[-1200, 41.4], [1200, 41.4]], { stroke: warm, width: 1.5 * pen, alpha: 0.6 });
  const pot = "M-23 0 Q-30 -20 -15 -29 L15 -29 Q30 -20 23 0Z"; g.with({ at: [-72, 40 - m.hop(38)], rot: m.rock(12) * 0.35 }, () => { g.poly([[-20, -14], [-40, -25], [-43, -23], [-41, -20], [-22, -5]], { fill: shade(look.sea, -0.25), ...line(1.3) }); g.line([[-15, -29], [-15, -43], [-8, -48], [8, -48], [15, -43], [15, -29]], { stroke: ink, thick: 4, join: "round", cap: "round" }).line([[-7, -48], [7, -48]], { stroke: wood, thick: 4.6, cap: "round" }); g.poly(pot, { fill: g.linear([-26, 0], [26, 0], [[0, shade(look.sea, -0.5)], [0.55, look.sea], [0.8, shade(look.sea, 0.28)], [1, shade(look.sea, -0.05)]]), ...line(1.4) }); g.with({ at: [0, -29 - m.hop(66)], rot: m.rock(5) }, () => g.poly("M-14 0 L14 0 Q9 -5 0 -5.5 Q-9 -5 -14 0Z", { fill: shade(look.sea, 0.1), ...line(1.2) }).circle([0, -7], 2.4, { fill: ink })); });
  if (m.fall < 0.34) g.with({ clip: [[-400, -400], [900, -400], [900, -18], [-400, -18]] }, () => g.poly([[34, -10], [52, -10], [55, -48], [31, -48]], { fill: ink, alpha: 0.2 * (1 - phase(m.fall, 0.2, 0.34)) }));
  glass(g, look, m, line, pen);
  // the lamp
  g.with({ at: HANG, rot: -m.lamp }, () => {
    const c = mix(look.cream, look.basalt, 0.3); g.line([[0, -900], [0, 66]], { stroke: ink, thick: 1.6 });
    g.ellipse([0, CORD - 3], 9, 8, { fill: shade(look.cream, 0.6) }); g.poly("M-6 62 L6 62 Q9 78 26 87 Q45 94 50 104 L-50 104 Q-45 94 -26 87 Q-9 78 -6 62Z", { fill: g.linear([-50, 80], [50, 100], [[0, shade(c, 0.05)], [0.3, shade(c, 0.22)], [0.6, c], [1, shade(c, -0.42)]]), ...line(1.5) }).rect(-5, 56, 10, 8, { fill: look.basalt, ...line(1.1), r: 1 }).ellipse([0, CORD], 50, 3.6, { fill: shade(look.cream, 0.45), ...line(1.2) });
    g.glow([0, CORD + 2], 74, warm, 0.62);
  });
}
// A farmhouse on the land. The land is seen from above and heights are drawn straight up the page, as on old picture maps. at: the doorstep. open: 1 is the window as built, more pushes its frame out of sight.
export function house(g, look, at, { day, m, roof = look.rust, open = 1 }) {
  const night = 1 - day, fine = clamp((1 / g.px - 1.4) / 2.4), ink = look.edge, plaster = mix(mix(look.cream, look.basalt, 0.62), shade(look.cream, -0.04), day), tile = mix(mix(roof, look.basalt, 0.55), roof, day), px = K / g.px;
  g.with({ at }, () => {
    g.poly([[-21, -4], [21, -4], [44, 10], [50, 1], [24, -22]], { fill: ink, alpha: lerp(0.2, 0.3, day) });
    if (night > 0) g.with({ blend: "screen" }, () => g.poly([[-12, -3], [12, -3], [34, 40], [-34, 40]], { fill: g.linear([0, -4], [0, 38], [[0, alpha(look.ochre, 0.42 * night)], [1, alpha(look.ochre, 0)]]) }));
    g.poly([[-21, -4], [21, -4], [21, -27], [-21, -27]], { fill: g.linear([-21, 0], [21, 0], [[0, shade(plaster, 0.08)], [1, shade(plaster, -0.16)]]), stroke: ink, width: 1.5 }).rect(-21, -27, 42, 3.4, { fill: ink, alpha: 0.35 });
    if (fine > 0) g.line(range(5, (i) => [[-21, -7 - i * 4], [i % 2 ? -18.4 : -17.4, -7 - i * 4]]).concat(range(5, (i) => [[21, -7 - i * 4], [i % 2 ? 18.4 : 17.4, -7 - i * 4]])), { stroke: ink, width: 0.8, alpha: 0.5 * fine });
    g.rect(8, -54, 6, 13, { fill: mix(plaster, look.rust, 0.35), stroke: ink, width: 1.2 }).rect(7.2, -55.6, 7.6, 2.4, { fill: shade(plaster, -0.2), stroke: ink, width: 1 });
    const e = -25.4, r = -46, row = (k) => lerp(e, r, k), half = (k) => lerp(24, 21, k); g.poly([[-24, e], [24, e], [21, r], [-21, r]], { fill: g.linear([-20, r], [16, e], [[0, shade(tile, 0.14)], [1, shade(tile, -0.14)]]), stroke: ink, width: 1.6 });
    if (fine > 0) { g.line(range(6, (i) => [[-half((i + 1) / 7), row((i + 1) / 7)], [half((i + 1) / 7), row((i + 1) / 7)]]), { stroke: ink, width: 0.9, alpha: 0.6 * fine }); g.line(range(7, (j) => range(16, (i) => { const x = ((i + (j % 2 ? 0.5 : 0) + 0.5) / 16.5) * 2 - 1; return [[x * half(j / 7), row(j / 7)], [x * half((j + 1) / 7), row((j + 1) / 7)]]; })).flat(), { stroke: ink, width: 0.7, alpha: 0.38 * fine }); }
    g.line([[-21, r], [21, r]], { stroke: ink, thick: 2.4, cap: "round" }).line([[-20.6, r - 0.3], [20.6, r - 0.3]], { stroke: shade(tile, 0.12), thick: 1.3, cap: "round" });
    const hx = 13 * open, hy = 8.85 * open, hole = [[-hx, EYE - hy], [hx, EYE - hy], [hx, EYE + hy], [-hx, EYE + hy]], cloth = mix(mix(look.sea, look.basalt, 0.4), look.sea, day);
    for (const k of [-1, 1]) { const x = k < 0 ? -20.4 : 14.4; g.rect(x, EYE - 9.2, 6, 18.4, { fill: cloth, stroke: ink, width: 1.1 }); if (fine > 0) g.line(range(8, (i) => [[x + 1, EYE - 7.4 + i * 2.1], [x + 5, EYE - 7.4 + i * 2.1]]), { stroke: ink, width: 0.8, alpha: 0.6 * fine }); }
    g.with({ clip: hole }, () => { g.with({ at: [0, EYE], scale: K }, () => kitchen(g, look, m, clamp(px * 0.9, 0.12, 1))); g.poly([hole[0], hole[1], [hx, EYE - hy + 1.3], [-hx + 0.9, EYE - hy + 1.3], [-hx + 0.9, EYE + hy], hole[3]], { fill: ink, alpha: 0.4 }); });
    g.poly(hole, { stroke: ink, thick: 1.9, join: "miter" }).poly(hole, { stroke: mix(plaster, look.cream, 0.5), thick: 1.1, join: "miter" }).rect(-14.6 * open, EYE + hy - 0.15, 29.2 * open, 1.7, { fill: mix(plaster, look.cream, 0.4), stroke: ink, width: 1.1 });
  });
}
