// A cabinet with two columns of beads on top, ice cream and drownings, that rise and fall together.
// Inside, both stand on one bar. The bar rides on a wheel whose edge is cut to the temperature of each month.
import { TAU, add, clamp, lerp, mod, phase, polar, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R, dot } from "./parts.mjs";

// Average temperature in New York, January to December, in Celsius (1991 to 2020)
const HEAT = [0.9, 2.2, 6, 12.1, 17.3, 22.2, 25.3, 24.5, 20.7, 14.4, 8.9, 3.9], NAMES = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const S = Math.sin(rad(24)), at = (x, y, z) => [x, -y * S - z]; // right, away, up
const MID = 132, LOW = 50, RISE = 62, ROLL = 9, ROD = 168, MOON = 262, SIDE = 84, DEEP = 100, HALF = 158, LID = 342, OPEN = 326, STAND = 50; // the cabinet, in world units
const warm = (m) => { const i = Math.floor(m), f = m - i, [a, b, c, d] = [-1, 0, 1, 2].map((k) => HEAT[mod(i + k, 12)]); return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3); };
const edge = (m) => LOW + (RISE * (warm(m) - 0.9)) / 24.4, RIM = range(241, (i) => (i / 240) * 12);
/** Height of the roller's middle above the middle of the wheel, when month m is on top: it rests on whichever part of the edge touches it first. */
const ride = (m) => { let h = 0; for (let d = -0.9; d <= 0.9; d += 0.03) { const r = edge(m + d), a = (d / 12) * TAU, x = r * Math.sin(a); if (Math.abs(x) < ROLL) h = Math.max(h, r * Math.cos(a) + Math.sqrt(ROLL * ROLL - x * x)); } return h; };
const barTop = (m) => MID + ride(m) + 21, FLOOR = barTop(0); // FLOOR is where the bar rests in January
const turnOf = (m, month) => ((m - month) / 12) * TAU - Math.PI / 2, onWheel = (r, m, month, y = 38) => { const q = polar(r, turnOf(m, month)); return add(at(0, y, MID), q); };
const KNOB = 80, MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], way = (h) => Math.round(100 * clamp((h - FLOOR) / RISE));

/** The wheel of the year, seen face on. */
function wheel(g, look, month) {
  const face = RIM.map((m) => onWheel(edge(m), m, month)), up = (k) => face.map((p) => add(p, [0, -k * S]));
  g.poly(face.map((p) => add(p, [16, 12])), { fill: look.shadow, alpha: 0.2 });
  for (const k of [18, 12, 6]) g.poly(up(k), { fill: shade(look.ochre, -0.42), stroke: k === 18 ? look.edge : undefined, width: 1.2 });
  range(12, (i) => { const t = (HEAT[i] - 0.9) / 24.4, arc = range(13, (k) => i - 0.5 + k / 12); g.poly([onWheel(0, i, month), ...arc.map((m) => onWheel(edge(m), m, month))], { fill: mix(look.cream, look.ochre, 0.12 + 0.88 * t) }); });
  g.line(range(12, (i) => [onWheel(20, i + 0.5, month), onWheel(edge(i + 0.5), i + 0.5, month)]), { stroke: shade(look.ochre, -0.45), width: 0.9, alpha: 0.7 });
  g.line(RIM.map((m) => onWheel(edge(m) - 5, m, month)), { stroke: shade(look.ochre, -0.4), width: 0.9, alpha: 0.6 }).poly(face, { stroke: look.edge, width: 1.3 });
  range(12, (i) => { const a = turnOf(i, month) + Math.PI / 2; g.type(NAMES[i], onWheel(40.4, i, month), 7.5, { fill: look.edge, weight: 600, rot: a, track: 0.3 }); });
  g.type("HOT", onWheel(101, 6, month), 9.5, { fill: look.edge, weight: 600, rot: turnOf(6, month) + Math.PI / 2, track: 0.6 });
  const c = at(0, 38, MID); g.circle(c, 17, { fill: g.linear(add(c, [-12, -12]), add(c, [12, 12]), [[0, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.2 }).circle(c, 6, { fill: look.iron, stroke: look.edge, width: 1 });
  const k = onWheel(KNOB, 6, month); g.shadow(add(k, [4, 6]), 13, 10, 0.5); g.circle(k, 11, { fill: g.radial(k, 12, [[0, shade(look.wood, 0.4)], [0.6, look.wood], [1, shade(look.wood, -0.35)]], add(k, [-4, -5])), stroke: look.edge, width: 1.2 });
}

/** A rod with eight beads on it and a sign on top. foot is its lower end on the page. */
function column(g, look, foot, color, sign, lean = 0) {
  g.with({ at: foot, rot: lean }, () => {
    g.line([[0, 0], [0, -ROD]], { stroke: look.edge, thick: 5 + 2 * g.px, cap: "butt" }).line([[0, 0], [0, -ROD]], { stroke: look.brass, thick: 5, cap: "butt" });
    g.rect(-7, -5, 14, 5, { r: 1.5, fill: shade(look.brass, 0.15), stroke: look.edge, width: 1 });
    for (let i = 0; i < 8; i++) dot(g, look, [0, -14 - i * 20], { color });
    sign(g, look, [0, -ROD]);
  });
}
function cone(g, look, [x, y]) {
  const w = 14.5, h = 40, tri = [[x - w, y - h], [x + w, y - h], [x + 2.5, y + 2], [x - 2.5, y + 2]], wafer = mix(look.ochre, look.wood, 0.45);
  g.circle([x, y - h - 9], 16.5, { fill: g.radial([x, y - h - 9], 17.5, [[0, shade(look.red, 0.34)], [0.45, look.red], [1, shade(look.red, -0.32)]], [x - 6, y - h - 16]), stroke: look.edge, width: 1.3 }).ellipse([x - 6.5, y - h - 17], 3.6, 2, { fill: shade(look.red, 0.85), alpha: 0.9 }, -0.7);
  g.poly(tri, { fill: g.linear([x - w, 0], [x + w, 0], [[0, shade(wafer, 0.3)], [0.5, wafer], [1, shade(wafer, -0.3)]]) });
  g.with({ clip: tri }, () => g.line(range(9, (i) => [[x - 34 + i * 7, y + 4], [x - 14 + i * 7, y - h - 2]]).concat(range(9, (i) => [[x + 34 - i * 7, y + 4], [x + 14 - i * 7, y - h - 2]])), { stroke: shade(wafer, -0.45), width: 0.9, alpha: 0.8 }));
  g.poly(tri, { stroke: look.edge, width: 1.3 }).poly([[x - w - 2.5, y - h - 5], ...range(9, (i) => [lerp(x - w - 2.5, x + w + 2.5, i / 8), y - h - 5 + (i % 2 ? 1.2 : 0)]), [x + w + 0.8, y - h + 3], [x - w - 0.8, y - h + 3]], { fill: shade(wafer, 0.18), stroke: look.edge, width: 1.1 });
}
function ring(g, look, [x, y]) {
  const c = [x, y - 24], o = 25, i = 12.5, band = (a) => [...range(9, (k) => polar(o, a - 0.36 + k * 0.09, c)), ...range(9, (k) => polar(i, a + 0.36 - k * 0.09, c))], all = [range(49, (k) => polar(o, (k / 48) * TAU, c)), range(49, (k) => polar(i, (-k / 48) * TAU, c))];
  g.poly(all, { fill: g.linear([x - o, y - 49], [x + o, y], [[0, shade(look.cream, 0.5)], [0.5, look.cream], [1, shade(look.cream, -0.28)]]), rule: "evenodd" });
  for (let k = 0; k < 4; k++) g.poly(band(k * (TAU / 4) + TAU / 8), { fill: k === 2 ? shade(look.blue, 0.18) : k ? look.blue : shade(look.blue, -0.2), stroke: look.edge, width: 0.9 });
  g.poly(all, { stroke: look.edge, width: 1.3, rule: "evenodd" }).arc(c, (o + i) / 2 - 2, 3.5, 4.5, { stroke: shade(look.cream, 0.8), thick: 2.2, alpha: 0.75 });
}

/** The picture painted inside a door: the ice cream cart on the left, the water on the right. Q puts a point of the panel, 132 wide and 296 high, on the page. */
function scene(g, look, k, Q) {
  const pen = { stroke: look.edge, width: 0.9 }, disc = (x, z, r, n = 32) => range(n, (i) => Q([x + r * Math.cos((i / n) * TAU), z + r * Math.sin((i / n) * TAU)])), quad = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(Q);
  const wave = (z, up, phase) => range(45, (i) => Q([i * 3, z + up * Math.sin(i * 0.42 + phase)])), sea = (z, up, phase, fill) => g.poly([...wave(z, up, phase), Q([132, 0]), Q([0, 0])], { fill }).line(wave(z, up, phase), { ...pen, alpha: 0.75 });
  g.poly(quad(0, 132, 0, 296), { fill: mix(look.cream, look.glass, 0.22) });
  if (k < 0) {
    g.line(range(16, (i) => [28, 35].map((r) => Q([88 + r * Math.cos((i / 16) * TAU), 236 + r * Math.sin((i / 16) * TAU)]))), { stroke: shade(look.ochre, -0.15), thick: 2 }).poly(disc(88, 236, 23, 40), { fill: look.ochre, ...pen });
    sea(130, 0, 0, mix(look.glass, look.blue, 0.3)); g.poly([Q([0, 104]), ...range(12, (i) => Q([i * 12, 104 - i * 1.6 + 2 * Math.sin(i)])), Q([132, 0]), Q([0, 0])], { fill: mix(look.ochre, look.cream, 0.55), ...pen });
    g.poly(quad(63.5, 66.5, 60, 150), { fill: look.brass, ...pen });
    g.poly(quad(30, 100, 36, 74), { fill: look.cream }); for (let i = 0; i < 7; i += 2) g.poly(quad(30 + i * 10, 40 + i * 10, 36, 74), { fill: look.red });
    g.poly(quad(30, 100, 36, 74), pen).poly(quad(26, 104, 74, 80), { fill: look.wood, ...pen });
    for (const x of [44, 86]) g.poly(disc(x, 30, 13), { fill: look.wood, ...pen }).poly(disc(x, 30, 8.5), { fill: mix(look.ochre, look.cream, 0.55), ...pen }).poly(disc(x, 30, 2.6, 12), { fill: look.edge });
    const rib = (j) => (q) => { const a = Math.PI * q; return Q([65 - 50 * Math.cos((j / 6) * Math.PI) * Math.sin(a / 2), 128 + 36 * Math.cos(a / 2)]); }; // a striped sunshade
    for (let j = 0; j < 6; j++) g.poly([...range(9, (i) => rib(j)(i / 8)), ...range(9, (i) => rib(j + 1)(1 - i / 8))], { fill: j % 2 ? look.cream : look.red, ...pen });
    return;
  }
  g.poly([Q([88, 170]), Q([88, 226]), Q([116, 176])], { fill: look.cream, ...pen }).poly([Q([85, 176]), Q([85, 214]), Q([66, 178])], { fill: look.red, ...pen }).poly([Q([62, 172]), Q([118, 172]), Q([108, 160]), Q([72, 160])], { fill: look.wood, ...pen });
  const swim = (x, z, side) => g.line([[x + side * 5, z - 4], [x + side * 15, z + 9], [x + side * 24, z - 5]].map(Q), { stroke: look.edge, thick: 5.6 }).line([[x + side * 5, z - 4], [x + side * 15, z + 9], [x + side * 24, z - 5]].map(Q), { stroke: shade(look.wood, 0.25), thick: 4 }).poly(disc(x, z, 8.5), { fill: shade(look.wood, 0.25), ...pen });
  sea(164, 1.6, 0, mix(look.glass, look.blue, 0.12)); swim(38, 134, 1);
  sea(128, 2.4, 1.2, mix(look.glass, look.blue, 0.3)); swim(92, 94, -1);
  sea(88, 3, 2.6, mix(look.glass, look.blue, 0.5)); swim(44, 52, 1);
  sea(46, 3.6, 4, mix(look.glass, look.blue, 0.72));
}
/** One leaf of the front. k is -1 for the left, 1 for the right. swing runs from 0 (shut) to 180 degrees (flat against the front). */
function door(g, look, k, swing) {
  const a = rad(swing), W = HALF - 8, q = (u, z) => at(k * (HALF - 8 - u * Math.cos(a)), -u * Math.sin(a) - 1, z), z0 = 14, z1 = OPEN + 2, rect = (u0, u1, y0, y1) => [q(u0, y0), q(u1, y0), q(u1, y1), q(u0, y1)], hole = range(17, (i) => { const t = -Math.PI / 2 + (i / 16) * Math.PI; return q(W - 13 * Math.cos(t), MOON + 13 * Math.sin(t)); });
  const inside = swing > 90, green = shade(look.glass, -0.06), leaf = [q(0, z0), q(W, z0), ...hole, q(W, z1), q(0, z1)];
  if (Math.abs(Math.cos(a)) < 0.015) return void g.line([q(0, z0), q(0, z1), q(W, z1), q(W, z0), q(0, z0)], { stroke: look.edge, thick: 5 });
  if (inside) return void g.poly(leaf, { fill: shade(look.wood, 0.1), stroke: look.edge, width: 1.3 }).with({ clip: leaf }, () => { const panel = [q(9, z0 + 9), q(W - 9, z0 + 9), q(W - 9, z1 - 9), q(9, z1 - 9)]; g.with({ clip: panel }, () => scene(g, look, k, ([x, z]) => q(k < 0 ? W - 9 - x : 9 + x, z0 + 9 + z))).poly(panel, { stroke: look.edge, width: 1 }).line(hole, { stroke: shade(look.brass, -0.05), thick: 5 }); }).line(hole, { stroke: look.edge, width: 0.9 });
  g.poly(leaf, { fill: look.cream }); // painted in stripes, like a beach hut
  g.with({ clip: leaf }, () => { for (let i = 0; i < 8; i++) { const u = W - (i * W) / 7.5; if (i % 2 === 0) g.poly(rect(u - W / 7.5, u, z0, z1), { fill: green }); g.line([q(u, z0), q(u, z1)], { stroke: shade(green, -0.4), width: 0.8, alpha: 0.6 }); } });
  g.poly(leaf, { stroke: look.edge, width: 1.3 }).line(hole, { stroke: shade(look.brass, -0.05), thick: 3.4 }).line(hole, { stroke: look.edge, width: 0.9 });
  for (const z of [54, z1 - 40]) g.poly(rect(1, 34, z - 4, z + 4), { fill: look.brass, stroke: look.edge, width: 1 });
  g.circle(q(W - 9, 120), 4.6, { fill: shade(look.brass, 0.2), stroke: look.edge, width: 1.1 });
}

const JAN = { month: 24 }, JUL = { month: 30 };
export default {
  ask: "When ice cream sales rise, so do drownings. Does ice cream make people drown?",
  opening: { month: 6, open: 0, hand: FLOOR, out: 0 },
  frame: [-190, -540, 380, 360], tall: [-178, -548, 356, 460],
  title: { set: { month: 6 }, room: [0.535, 0.1, 1, 1], frame: [-172, -530, 300, 375], tall: [-172, -546, 344, 450], at: "bl" },
  beats: [
    { say: "This cabinet stands in a seaside town. In January the red beads are low, because the town sells little ice cream. The blue beads are low too, because few people drown.", at: "l", set: { month: 0 } },
    { say: "In July the town sells a lot of ice cream, and more people drown. All year long the two go up and down together, as if one were lifting the other.", at: "r", set: { month: 6 }, frame: [-190, -548, 380, 470], tall: [-178, -548, 356, 580] },
    { say: "Open the doors, and something else is lifting both.", size: "l", at: "l", set: { month: 6, open: 0.76 }, frame: [-275, -550, 550, 596], tall: [-178, -548, 356, 580] },
    { say: "The two rods never touch. Both stand on one bar, and the bar rides on a wheel. The wheel is the year. Here it is April.", at: "bl", set: { month: 15, open: 1 }, frame: [-300, -354, 600, 370], tall: [-132, -396, 264, 420] },
    { say: "Its edge is cut to the heat of each month. July reaches out the farthest, so July lifts the bar the highest.", at: "bl", set: { month: 18, open: 1 }, frame: [-252, -315, 340, 203], tall: [-74, -318, 148, 178] },
    { say: "Heat sends people to the ice cream stand. Heat also sends them into the water. As the year turns to winter, both sink.", at: "r", set: { ...JAN, open: 0.76 }, frame: [-275, -536, 550, 580], tall: [-178, -548, 356, 580] },
    { say: "To test a link, hold the year still and move one thing alone. Give ice cream away in January. The red rod goes up. The blue one stays where it was.", at: "l", set: { ...JAN, open: 0.76, hand: FLOOR + RISE }, frame: [-180, -550, 360, 420], tall: [-160, -540, 320, 420] },
    { say: "Now stop selling ice cream in July. As many people drown as before, because the heat was moving both. A shared cause like that is called a confounding variable.", at: "l", set: { ...JUL, open: 0.76, out: 1 }, frame: [-275, -536, 550, 580], tall: [-178, -548, 356, 580] },
  ],
  play: { say: "Pull the ice cream up by hand, and try to lift the blue rod with it. Then find the knob that does lift it.", at: "l", set: { month: 27, open: 0.76, out: 0 }, frame: [-275, -540, 550, 585], tall: [-178, -560, 356, 590], tallRoom: [0, 0.065, 1, 0.8] },
  handles: [
    { key: "month", min: 18, max: 42, label: "Turn of the year wheel, in months", from: 9, keeps: true, value: (s) => { const m = Math.round(s.month) % 12; return `${MONTHS[m]}, ${Math.round(HEAT[m])} ${m ? "degrees" : "degree"} Celsius. The bar holds the blue rod ${way(barTop(s.month))} percent of the way up`; }, at: (s) => onWheel(KNOB, 6, s.month) },
    { key: "hand", min: FLOOR, max: FLOOR + RISE, label: "Height the ice cream is held at", from: 9, keeps: true, value: (s) => { const bar = barTop(s.month); return s.hand > bar + 1 ? `The ice cream is held ${way(s.hand)} percent of the way up. The blue rod stays at ${way(bar)} percent` : `The ice cream rests on the bar, and both rods are ${way(bar)} percent of the way up`; }, at: (s) => at(-SIDE, STAND, Math.max(barTop(s.month), s.hand) + ROD + 49), drag: (p) => -p[1] - STAND * S - ROD - 49 },
  ],
  thumb: 3, strip: [2, 5, 7, 8],
  draw(g, s, env) {
    const { look } = env, month = s.month, bar = barTop(month), W = HALF, held = Math.max(bar, s.hand), swing = 180 * s.open;
    g.shadow([16, 4], 236, 40, 0.5);
    // ---- the back wall and floor, seen through the front
    const inside = [[-W + 10, -14], [W - 10, -14], [W - 10, -OPEN], [-W + 10, -OPEN]];
    g.rect(-W - 9, -13, 2 * W + 18, 15, { fill: shade(look.wood, -0.12), stroke: look.edge, width: 1.2 }); // plinth
    g.rect(-W, -LID + 8, 2 * W, LID - 20, { fill: look.wood, stroke: look.edge, width: 1.3 });
    g.with({ clip: inside }, () => {
      const wall = shade(look.cream, -0.07), back = -DEEP * S - 14;
      g.rect(-W, -LID, 2 * W, LID, { fill: g.linear([-W, 0], [W, 0], [[0, shade(wall, -0.24)], [0.16, wall], [1, shade(wall, 0.12)]]) }).rect(-W, back, 2 * W, -back, { fill: g.linear([0, back], [0, -14], [[0, shade(look.wood, -0.3)], [1, shade(look.wood, 0.05)]]) }).line([[-W, back], [W, back]], { stroke: look.edge, width: 1 });
      g.rect(-W, -OPEN, 2 * W, 26, { fill: g.linear([0, -OPEN], [0, -OPEN + 26], [[0, shade(wall, -0.5)], [1, wall]]), alpha: 0.55 });
      // two guide rods keep the bar level
      for (const k of [-1, 1]) g.line([at(k * 132, STAND, 14), at(k * 132, STAND, LID)], { stroke: look.edge, thick: 6 + 2 * g.px, cap: "butt" }).line([at(k * 132, STAND, 14), at(k * 132, STAND, LID)], { stroke: look.iron, thick: 6, cap: "butt" });
      // the stand that holds the axle
      g.poly([at(-13, 62, MID), at(13, 62, MID), at(34, 62, 14), at(-34, 62, 14)], { fill: shade(look.iron, -0.1), stroke: look.edge, width: 1.1 });
      wheel(g, look, month);
      // rods first, then the bar they stand on
      if (s.out < 0.5) column(g, look, at(-SIDE, STAND, held + 85 * smooth(s.out / 0.5)), look.red, cone);
      column(g, look, at(SIDE, STAND, bar), look.blue, ring);
      const [, y] = at(0, 43, bar), c = at(0, 38, MID + ride(month));
      g.rect(-140, y - 14 * S, 280, 14 * S, { fill: shade(look.wood, 0.36), stroke: look.edge, width: 1.1 }).rect(-140, y, 280, 12, { fill: look.wood, stroke: look.edge, width: 1.2 }).line(range(31, (i) => [-138 + i * 9.2, y + 6.5 + Math.sin(i * 0.8)]), { stroke: shade(look.wood, -0.3), width: 0.8, alpha: 0.5 });
      for (const k of [-1, 1]) g.rect(k * 132 - 8, y - 2, 16, 16, { r: 2, fill: look.brass, stroke: look.edge, width: 1.1 });
      g.poly([[-7, y + 2], [7, y + 2], [4.5, c[1] + 4], [-4.5, c[1] + 4]], { fill: shade(look.iron, 0.12), stroke: look.edge, width: 1.1 }).circle(c, ROLL, { fill: shade(look.brass, 0.15), stroke: look.edge, width: 1.3 }).circle(c, 3, { fill: look.iron, stroke: look.edge, width: 0.9 });
      if (held - bar > 1 && s.out < 0.01) g.shadow(at(-SIDE, STAND, bar), 11, 4, 0.5);
    });
    g.poly(inside, { stroke: look.edge, width: 1.2 });
    door(g, look, -1, swing); door(g, look, 1, swing);
    // ---- the lid, and what comes out of it
    const top = -LID, far = -LID - DEEP * S;
    g.rect(-W - 11, far, 2 * W + 22, top - far, { fill: shade(look.wood, 0.34), stroke: look.edge, width: 1.2 });
    g.line(range(6, (j) => range(41, (i) => [lerp(-W - 8, W + 8, i / 40), far + 4 + j * 6.6 + Math.sin(i * 0.5 + j * 2) * 0.9])), { stroke: shade(look.wood, -0.05), width: 0.8, alpha: 0.5 });
    g.rect(-W - 11, top, 2 * W + 22, 13, { fill: g.linear([0, top], [0, top + 13], [[0, shade(look.wood, 0.12)], [1, shade(look.wood, -0.14)]]), stroke: look.edge, width: 1.2 }).rect(-W, top + 13, 2 * W, 5, { fill: look.shadow, alpha: 0.28 });
    for (const [k, shown, base, color, sign] of [[-1, s.out < 0.5, held + 85 * smooth(s.out / 0.5), look.red, cone], [1, true, bar, look.blue, ring]]) {
      const c = at(k * SIDE, STAND, LID); g.shadow(add(c, [9, 3]), 34, 11, shown ? 0.5 : 0).ellipse(c, 15.5, 15.5 * S, { fill: shade(look.brass, 0.1), stroke: look.edge, width: 1.2 }).ellipse(c, 12.5, 12.5 * S, { fill: shade(look.wood, -0.72), stroke: look.edge, width: 0.9 });
      if (shown) g.with({ clip: [[c[0] - 60, c[1] - 420], [c[0] + 60, c[1] - 420], [c[0] + 60, c[1]], ...range(17, (i) => [c[0] + 11.5 * Math.cos((i / 16) * Math.PI), c[1] + 11.5 * S * Math.sin((i / 16) * Math.PI)]), [c[0] - 60, c[1]]] }, () => column(g, look, at(k * SIDE, STAND, base), color, sign));
      if (k < 0 && shown && held - bar > 1) g.rect(c[0] - 25, c[1] + 1, 50, 6, { r: 2, fill: g.linear([0, c[1]], [0, c[1] + 6], [[0, shade(look.brass, 0.4)], [1, shade(look.brass, -0.25)]]), stroke: look.edge, width: 1.1, alpha: clamp((held - bar) / 6) }); // a pin holds it up
    }
    // the ice cream taken away: lifted clear, tipped over and laid on the lid
    if (s.out >= 0.5) { const t = phase(s.out, 0.5, 1), from = at(-SIDE, STAND, held + 85), to = at(86, 5, LID + 11), lean = -Math.PI / 2 * smooth(t * 1.25); if (t > 0.8) g.shadow([-10, to[1] + 9], 108, 8, 0.5 * (t - 0.8) * 5); column(g, look, [lerp(from[0], to[0], smooth(t)), lerp(from[1], to[1], t * t)], look.red, cone, lean); }
  },
  notes: {
    answer: "No. Hot weather does two things at once. It sends people to buy ice cream, and it sends them into the water, where some of them drown. The two rise together because they share a cause. Change the ice cream sales alone and the drownings stay the same.",
    meet: [["Shoe size and reading", "Children with bigger feet read better. They are older. Age moves both."], ["Coffee and lung cancer", "Coffee drinkers once seemed to get more lung cancer. Many of them also smoked, and the smoking did the harm."], ["Medical trials", "A coin toss decides who gets the new medicine. Then no hidden cause can choose who takes it, and a big difference between the groups points to the medicine."]],
    number: ["0", "How far the blue rod moves when you lift the red one by hand. Changing one thing alone is the surest way to see whether it causes the other."],
    wrong: ["If two things always move together, one must cause the other.", "One may cause the other, or a third thing may move both, or it may be chance. To find out, change one by hand and see if the other follows."],
    about: { name: "Confounding", wiki: "https://en.wikipedia.org/wiki/Confounding" }, see: ["statistics/correlation", "statistics/simpsons-paradox"],
  },
};
