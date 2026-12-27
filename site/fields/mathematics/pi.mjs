// A wheel unrolls the ribbon around its rim, and rods as long as the wheel is wide measure it. Everything in a row is drawn from the width D.
// roll counts turns: the ribbon is all laid down after one. x runs along the track, the wheel starts at 0.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, part, polar, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { R, blockShadow, onWheel, point, wheel } from "./parts.mjs";

// ON turns bring the wheel clear of the ribbon's end. END is as far as a reader can roll it, so that the widest wheel stays on the page.
const W = 100, WIDE = 28, ON = 1.3, END = 1.22;
/** Halfway through a move the view turns and the wheel would run off the side. The page slides along with it: on a phone from 1 to 2 and from 5 to 6, and everywhere from 7 to 8. */
const slide = (s, tall) => -4 * (s.hex * s.spread * (tall ? 40 : 38) + (tall ? s.others * s.hex * 90 + s.across * part(s.tp, 24, 48) * 50 : 0));
const view = (s, env, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { at: [slide(s, env?.tall), 0], ...(env?.tall ? { yaw: s.ty, pitch: s.tp } : { yaw: s.yaw, pitch: s.pitch }) });
/** A phone looks along the track, so there the wheel rolls on by tr once the ribbon is down, or it would hide the leftover. */
const rolled = (s, env) => s.roll + (env?.tall ? s.tr * part(s.roll, 1, END) : 0);
const hub = (D, roll) => [(Math.PI * D) * roll, 0, D / 2 + 2 * (D / W)];

export default {
  ask: "Why is it a bit more than three times as far around a circle as across it?",
  // split saws the rods in half, spread sets each half at the start of its own sixth of the ribbon, pale marks the ribbon no rod covers
  opening: { yaw: 0, pitch: 17, ty: -62, tp: 48, tr: 0, D: W, roll: 0, across: 0, rods: 0, pale: 0, split: 0, spread: 0, sevenths: 0, others: 0, hex: 0, bulge: 0 },
  frame: [-20, -110, 400, 170], tall: [-45, -40, 222, 340],
  title: { at: "tl", set: { roll: 0.62, yaw: -32, pitch: 24, ty: -34, tp: 24 }, frame: [64, -84, 190, 164], tall: [86, -94, 122, 176], tallRoom: [0.03, 0.35, 0.97, 0.93], room: [0.15, 0.2, 1, 1.05] },
  beats: [
    { say: "A ribbon goes once around the edge of a wheel. A rod shows how wide the wheel is.", at: "r", set: { across: 1, yaw: -10, ty: -14, tp: 20 }, frame: [-75, -112, 150, 132], tall: [-62, -112, 124, 150], tallRoom: [0.03, 0.12, 0.97, 0.8] },
    { say: "Roll the wheel around once. The ribbon comes off flat, and it is as long as the wheel's whole edge.", at: "bl", set: { roll: 1, yaw: -36, pitch: 28 }, frame: [-30, -34, 345, 190], tall: [-45, -40, 222, 340], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0.02, 0.06, 0.99, 0.94] },
    { say: "Three of those rods fit beside it, with some ribbon left over.", at: "bl", set: { roll: ON, rods: 3, pale: 1, yaw: -34, pitch: 44, ty: -68, tp: 54 }, frame: [-28, 0, 408, 180], tall: [-44, 0, 236, 330], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0.03, 0.13, 0.98, 0.785] },
    { say: "Seven of those leftovers in a row almost make one more rod. The way around is about three and a seventh times the width.", at: "bl", set: { roll: 1.8, rods: 4, pale: 1, sevenths: 1, pitch: 62, tp: 62, ty: -60 }, frame: [276, -8, 134, 64], tall: [96, 184, 114, 170], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0, 0.07, 1, 0.85] },
    { say: "Big or small, every wheel takes 3.14 rods and a bit. That number is pi.", size: "l", at: "bl", set: { roll: ON, rods: 3, pale: 1, others: 1, pitch: 40, yaw: -48, ty: -70, tp: 50 }, frame: [-104, -52, 653, 321], tall: [-131, -31, 479, 476], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0.02, 0.12, 0.99, 0.79] },
    { say: "Cut the three rods in half. In a wheel of any size a half rod is as long as a spoke, so with six spokes they make six triangles with equal sides, and go exactly once around.", at: "l", set: { rods: 3, split: 1, hex: 1, pitch: 8, ty: 0, tp: 8 }, frame: [-60, -112, 120, 120], tall: [-58, -118, 116, 160], tallRoom: [0.03, 0.12, 0.97, 0.8] },
    { say: "But a rod cuts straight across, and the ribbon curves out around it. Each sixth of the ribbon is a little longer than its half rod.", at: "r", set: { rods: 3, split: 1, hex: 1, bulge: 1, pitch: 8, ty: 0, tp: 8 }, frame: [2, -110, 56, 44], tall: [-2, -112, 58, 84], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0, 0.08, 0.64, 0.9] },
    { say: "Roll the ribbon out flat again, with each half rod at the start of its own sixth. Every one stops a little short.", at: "bl", set: { roll: 1.66, rods: 3, pale: 1, split: 1, spread: 1, yaw: -22, pitch: 48 }, frame: [-16, -7, 330, 150], tall: [60, 100, 125, 200], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0.02, 0.12, 1, 0.79] },
    { say: "Push the rods together. The six short gaps join into the one leftover, and that is the bit more than three.", at: "bl", set: { roll: 1.66, rods: 3, pale: 1, split: 1, yaw: -22, pitch: 48 }, frame: [-16, -7, 330, 150], tall: [60, 100, 125, 200], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0.02, 0.12, 1, 0.79] },
  ],
  play: { say: "Pull the top of the wheel to change its size, and roll it to lay out its ribbon. Try to find a wheel that needs only three rods.", at: "bl", set: { roll: END, rods: 3, pale: 1, split: 0, spread: 0, yaw: -25, pitch: 40, ty: -68, tp: 48, tr: 0.12 }, frame: [-71, -99, 545, 246], tall: [-55, -102, 268, 478], tallRoom: [0.036, 0.1, 0.964, 0.858], room: [0.021, 0.115, 0.962, 0.796] },
  handles: [
    { key: "roll", min: 0, max: END, label: "How far the wheel has rolled, in turns", value: (s) => `${s.roll.toFixed(2)} turns. ${s.roll < 0.005 ? "The ribbon is still all on the wheel." : `${s.roll < 1 ? "The ribbon laid out so far" : "All the ribbon is laid out, and it"} is as long as ${(Math.PI * Math.min(1, s.roll)).toFixed(2)} rods.`}`, from: 10, at: (s, env) => view(s, env).p([hub(s.D, rolled(s, env))[0], -WIDE * (s.D / W), s.D / 2]) },
    { key: "D", min: 50, max: 120, label: "Width of the wheel", value: (s) => `The wheel is ${Math.round(s.D)} centimeters wide and ${Math.round(Math.PI * s.D)} around. That is still 3.14 rods.`, from: 10, at: (s, env) => view(s, env).p([hub(s.D, rolled(s, env))[0], -WIDE * (s.D / W), s.D]) },
  ],
  draw(g, s, env) {
    const { look } = env, w = view(s, env, g), o = smooth(part(s.others, 0.5, 1));
    if (o > 0.01) row(w, look, { ...s, hex: 0, bulge: 0, D: 150, y: 120, a: o, color: look.pine });
    row(w, look, { ...s, roll: rolled(s, env), y: 0, a: 1, color: look.indigo });
    if (o > 0.01) row(w, look, { ...s, hex: 0, bulge: 0, D: 60, y: -110, a: o, color: look.rose });
  },
  notes: {
    answer: "Six rods as long as half the width fit inside a circle, corner to corner, and six halves are three widths. The circle curves out past each rod, so it is a little longer than three. The same drawing fits a circle of any size, so the number is always the same. It is called pi, and it begins 3.14159.",
    meet: [
      ["Bicycle computers", "A simple one counts turns of the wheel and multiplies by pi and the width. Fit a wheel of another size and the distance comes out wrong until you reset it."],
      ["Tree trunks", "Foresters measure width with a tape around the trunk. Its marks are 3.14 centimeters apart, so each one stands for a centimeter of width."],
      ["Tennis ball cans", "Three balls fit in a can. It is farther around the can than up it, because three widths is less than pi widths."],
      ["Archimedes", "Around 250 BC he fitted shapes with 96 sides inside and outside a circle, and showed that pi lies between 3 10/71 and 3 1/7."],
    ],
    number: ["3.14159", "Pi to five decimals. The digits never end and never settle into a repeating pattern."],
    wrong: ["Pi is exactly 22/7.", "It is close. Three and a seventh is 3.142857, which is too big by about one part in 2,500."],
    about: { name: "Pi", wiki: "https://en.wikipedia.org/wiki/Pi" }, see: ["mathematics/regular-polygon", "mathematics/sine-wave", "wheels/spoked-wheel"],
  },
};
/** A straight bar in the plane of the wheel: middle (x, z), turned by angle, L long, T thick. cut slants its ends, so six of them close up. */
const slabOf = (x, z, angle, L, T, cut) => [[-L / 2 + cut, -T / 2], [L / 2 - cut, -T / 2], [L / 2, T / 2], [-L / 2, T / 2]].map(([p, q]) => [x + p * Math.cos(angle) - q * Math.sin(angle), -(z + p * Math.sin(angle) + q * Math.cos(angle))]);
/** A wheel, its ribbon and its rods, all drawn from the width D. */
function row(w, look, { D, y, roll, rods, pale, split, spread, sevenths, hex, bulge, across, a, color }) {
  const g = w.g, k = D / W, r = D / 2, h = WIDE * k, flat = Math.min(1, roll), laid = Math.PI * D * flat, [x, , z] = hub(D, roll), turn = -Math.PI / 2 - roll * TAU, th = 2 * k, T = 11.5 * k, front = y - h, lane = front - 10 * k - T;
  if (a < 0.01) return;
  g.with({ alpha: a }, () => {
    // the ribbon on the ground, marked where each spoke came down
    const strip = (x0, x1, y0, y1, c = look.point) => { const shape = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; blockShadow(w, look, shape, th, { at: [0, 0, 0] }); w.extrude({ shape, h: th, at: [0, 0, 0], color: c, width: 1.1 }); };
    if (laid > 0.5) { strip(0, laid, front, y); w.decal([0, front, th], [1, 0, 0], [0, 1, 0], () => g.line(range(5, (i) => i + 1).filter((i) => i / 6 < flat).map((i) => [[(i * Math.PI * D) / 6, 0], [(i * Math.PI * D) / 6, h]]), { stroke: shade(look.point, -0.4), width: 1, alpha: 0.8 }), { nudge: -400 }); }
    // the ribbon that no rod covers: the leftover at the end, or a short gap after each half rod
    const e = Math.PI * D - 3 * D, tint = shade(look.point, 0.62), start = (n) => n * (r + (spread * e) / 6);
    if (pale > 0.01) w.decal([0, front, th], [1, 0, 0], [0, 1, 0], () => range(6, (n) => [start(n) + r, n < 5 ? start(n + 1) : Math.PI * D]).forEach(([x0, x1]) => { x1 = Math.min(x1, laid); if (x1 - x0 > 0.05) g.rect(x0, 0, x1 - x0, h, { fill: tint, stroke: look.edge, width: 1.1, alpha: pale }); }), { nudge: -390 });
    if (sevenths > 0) for (let i = 1; i < 7; i++) { const u = smooth(part(sevenths, i * 0.09, i * 0.09 + 0.4)); if (u > 0.01) strip(3 * D + e * i + 0.5 * k + 30 * k * (1 - u), 3 * D + e * (i + 1) - 0.1 + 30 * k * (1 - u), front, y, tint); }
    w.done();
    if (hex > 0.01) w.decal([x, y, z], [1, 0, 0], [0, 0, -1], () => range(6, (i) => g.poly([[0, 0], ...[i, i + 1].map((j) => polar(r, turn + (j * TAU) / 6)).map(([p, m]) => [p, -m])], { fill: i % 2 ? look.plaster : look.rose, alpha: smooth(part(hex, 0.4, 1)) }))).done();
    // the wheel, with what is left of the ribbon around it
    wheel(w, look, { at: [x, y, z], r, h, axis: "y", angle: turn, spokes: 6, color }); w.done();
    if (flat < 0.999) {
      const b1 = TAU * (1 - flat), n = Math.max(2, Math.ceil(b1 / (g.px < 0.15 ? 0.02 : 0.05))), at = (q, i, f) => { const [p, m] = polar(q, -Math.PI / 2 + (b1 * i) / n); return [x + p, f, z + m]; }, arc = (q, f) => range(n + 1, (i) => at(q, i, f)), out = range(n, (i) => { const [p, m] = polar(1, -Math.PI / 2 + (b1 * (i + 0.5)) / n); return [p, 0, m]; });
      out.forEach((q, i) => { if (!w.faces(q)) return; const c = w.tone(q, look.point); g.poly([at(r + th, i, front), at(r + th, i + 1, front), at(r + th, i + 1, y), at(r + th, i, y)].map(w.p), { fill: c, stroke: c, width: 0.8 }); });
      g.line(out.flatMap((q, i) => (w.faces(q) ? [[w.p(at(r + th, i, y)), w.p(at(r + th, i + 1, y))]] : [])), { width: 1.1, stroke: look.edge }); if (w.faces(out.at(-1))) g.line([w.p(at(r + th, n, front)), w.p(at(r + th, n, y))], { width: 1.1, stroke: look.edge });
      g.poly([...arc(r + th, front), ...arc(r, front).reverse()].map(w.p), { fill: w.tone([0, -1, 0], look.point), stroke: look.edge, width: 1.1 });
    }
    if (bulge > 0) w.decal([x, front - 0.1, z], [1, 0, 0], [0, 0, -1], () => g.poly(range(6, (i) => range(37, (j) => polar(r, turn + ((i + j / 36) * TAU) / 6))).map((q) => q.map(([p, m]) => [p, -m])), { fill: look.plaster, alpha: smooth(part(bulge, 0.55, 1)), stroke: look.edge, width: 1 })).done();
    if (hex < 0.5) point(w, look, onWheel({ at: [x, y, z], r, h, axis: "y", angle: turn }, 0.92, h + 3), { r: R * 0.62 * k, floor: null }).done();
    // the rods: on the ground, across the wheel, or cut in half and fitted inside it
    const low = w.eye[2] < 0.62, bar = (bx, bz, by, ang, L, text, al = 1, cut = null, ends = [-1, 1]) => { const cap = clamp(1 - 6 * (cut ?? 0));
      const c = [Math.cos(ang), 0, Math.sin(ang)], up = [Math.sin(ang), 0, -Math.cos(ang)];
      if (by < front && bz < T) blockShadow(w, look, [[bx - L / 2, by], [bx + L / 2, by], [bx + L / 2, by + T], [bx - L / 2, by + T]], T, { at: [0, 0, 0], strength: 0.3 * al * clamp(2 - (2 * bz) / T) }); // the shadow comes up as the rod comes down
      const shape = slabOf(bx, bz, ang, L - (cut ? 0.1 : 0.6) * k, T, (cut ?? 0) * T * 0.577); w.extrude({ shape, axis: "y", at: [0, by, 0], h: T, color: look.box, alpha: al, width: 1.1 });
      w.decal([bx, by, bz], c, up, () => g.with({ alpha: al }, () => { for (const m of ends) g.rect(m > 0 ? L / 2 - 3.4 * k : -L / 2 + 0.3 * k, -T / 2, 3 * k, T, { fill: look.brass, stroke: look.edge, width: 0.9, alpha: cap }); g.line([[-L / 2 + 5 * k, -T * 0.2], [L / 2 - 8 * k, -T * 0.16]], { stroke: shade(look.box, -0.3), width: 0.7, alpha: 0.6 }); if (text && low) g.type(text, [0, 0.4 * k], T * 0.9, { fill: look.edge }); }), { nudge: -40 });
      if (!cut) w.decal([bx, by, bz + T / 2], [1, 0, 0], [0, -1, 0], () => g.with({ alpha: al }, () => { for (const m of ends) g.rect(m > 0 ? L / 2 - 3.4 * k : -L / 2 + 0.3 * k, -T, 3 * k, T, { fill: shade(look.brass, 0.2), stroke: look.edge, width: 0.9 }); if (text && !low) g.type(text, [0, -T * 0.46], T * 0.9, { fill: look.edge }); }), { nudge: -40 });
      w.done();
    };
    if (across > 0.01) bar(x, z, front - T - 1, 0, D, null, across);
    for (let i = 0; i < 4; i++) {
      const u = smooth(part(rods, i, i + 1)), e = smooth(part(hex, 0, 1)); if (u < 0.01) continue; const bx = (i + 0.5) * D, bz = T / 2 + 60 * k * (1 - u);
      if ((e < 0.01 && split < 0.5) || i > 2) { bar(bx, bz, lane, 0, D, String(i + 1), clamp(u * 2)); continue; }
      for (const j of [0, 1]) { const n = i * 2 + j, m = turn + ((n + 0.5) * TAU) / 6, mid = polar(r * Math.cos(Math.PI / 6) - T / 2, m), goal = ((n - 2.5) * TAU) / 6 - roll * TAU; bar(lerp(start(n) + r / 2, x + mid[0], e), lerp(T / 2, z + mid[1], e), lerp(lane, front - T - 0.5, e), lerp(0, goal, e), r, null, clamp(u * 2), e, [j ? 1 : -1]); }
    }
  });
}
