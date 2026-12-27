import { space } from "../../engine/solid.mjs";
import { P, add, clamp, cubic, dist, hash, lerp, perp, rad, range, smooth, sub, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R, SUN, ball, pin, threads, trail } from "./parts.mjs";
import { CELL, CURVES, HOLE, PINS, SQUARES, SWEEP, outline, rings } from "./_bezier-curve.mjs";

// The board is H thick. Rods, rings and the point all run at one level, a little above it.
const H = 14, Z = 17, view = (s, env, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw + (env.tall ? s.lean : 0), pitch: s.pitch, at: [!env.tall && env.h <= 480 ? -40 * s.aside : 0, 0] }); // on a phone the long sweep leans, so it fills the tall page. On a phone on its side it steps aside for the words
const pinsOf = (s) => [SWEEP[0], add(SWEEP[1], [s.bx, s.by]), add(SWEEP[2], [s.cx, s.cy]), SWEEP[3]];
/** What the grips do, in words: how the last rod lies, and how near the edge comes to a middle pin. */
const leans = (s) => { const [a, b] = rings(pinsOf(s), s.t).two, d = Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI); return `Every ring is ${Math.round(s.t * 100)} percent of the way along its rod. The last rod ${Math.abs(d) > 89 ? `points straight ${d < 0 ? "down" : "up"}` : d ? `slopes ${Math.abs(d)} degrees ${d < 0 ? "down" : "up"} to the right` : "lies level"}.`; };
const misses = (s, k) => { const p = pinsOf(s), gap = Math.min(...cubic(...p, 80).map((q) => dist(q, p[k]))); return `At its nearest, the edge is ${Math.round((100 * gap) / dist(SWEEP[0], SWEEP[3]))} percent of the sweep's width away from this pin.`; };
/** From the page back to the board's level: where a hand is. */
const back = (s, env, [X, Y], z = Z) => { const a = rad(s.yaw + (env.tall ? s.lean : 0)), e = rad(s.pitch), v = -(Y + z * Math.cos(e)) / Math.sin(e); return [X * Math.cos(a) + v * Math.sin(a), -X * Math.sin(a) + v * Math.cos(a)]; };

const LOW = [0.04, 0.08, 0.96, 0.86], HIGH = [0.05, 0.1, 0.95, 0.765]; // the drawing's room when the words are at the bottom, on a phone and on a wide page
export default {
  ask: "How can four pins hold a whole smooth curve?",
  opening: { yaw: 0, lean: 0, pitch: 62, cut: 1, squares: 0, all: 0, bed: 0, rods: 0, one: 0, two: 0, last: 0, t: 0, run: 0, web: 0, bx: 0, by: 0, cx: 0, cy: 0, aside: 0 },
  frame: [-222, -172, 430, 370], tall: [-222, -200, 430, 460],
  title: { at: "br", set: { yaw: 18, pitch: 58, rods: 1, run: 1, web: 1, t: 0.7 }, room: [0.035, 0.08, 0.525, 0.975], tallRoom: [0, 0.06, 1, 0.8], frame: [-196, -190, 384, 400], tall: [-196, -190, 384, 400] },
  thumb: 0, strip: [2, 5, 7, 8],
  beats: [
    { say: "This sign means “and”. Save it as a picture made of small squares, and up close the edge turns to steps.", at: "l", set: { squares: 1, pitch: 74, yaw: -8 }, room: [0.34, 0, 1, 1], frame: [-214, -165, 200, 150], tall: [-166, -182, 170, 200] },
    { say: `So a computer saves pins instead. These ${PINS} are all it keeps, and it works out the edge from them, at any size.`, at: "l", set: { squares: 2, cut: 0, all: 1, bed: 1, pitch: 66, yaw: -8, lean: 26 }, room: [0.36, 0.115, 0.97, 0.97], tallRoom: LOW, frame: [-222, -172, 430, 384], tall: [-194, -205, 385, 450] },
    { say: "One long sweep of the edge takes four of them. Three straight rods join the four. There is no curve yet.", at: "bl", set: { squares: 2, cut: 0, bed: 1, rods: 1, pitch: 60, yaw: -12, lean: -50 }, room: HIGH, tallRoom: LOW, frame: [-240, -30, 365, 240], tall: [-285, -160, 330, 380] },
    { say: "Put a ring a third of the way along each rod. Join the rings with two new rods.", at: "bl", room: HIGH, tallRoom: LOW, set: { squares: 2, cut: 0, bed: 1, rods: 1, one: 1, t: 1 / 3, pitch: 68, yaw: -6, lean: -68 }, frame: [-222, 0, 350, 212], tall: [-262, -160, 275, 380] },
    { say: "Do the same on the new rods, then once more on the last one. That leaves a single point, and it lies right on the edge.", at: "tr", room: [0, 0.05, 0.94, 1], set: { squares: 2, cut: 0, bed: 1, rods: 1, one: 1, two: 1, last: 1, t: 1 / 3, pitch: 74, yaw: -12, lean: -50, aside: 1 }, frame: [-209, 70, 185, 115], tall: [-268, -62, 182, 200] },
    { say: "Slide all the rings along, and straight rods draw a curve.", size: "l", at: "bl", set: { squares: 2, cut: 0, bed: 1, rods: 1, one: 1, two: 1, last: 1, t: 0.8, run: 0.8, pitch: 66, yaw: -4, lean: -70 }, room: HIGH, tallRoom: LOW, frame: [-215, 0, 345, 215], tall: [-262, -160, 275, 380] },
    { say: "Every rod is straight, but the last one turns as its ends slide. The point always moves the way that rod is lying, so its path bends.", at: "l", set: { squares: 2, rods: 1, one: 1, two: 1, last: 1, t: 0.6, run: 1, web: 1, pitch: 72, yaw: 0, lean: -50 }, tallRoom: LOW, frame: [-200, 14, 272, 190], tall: [-250, -120, 300, 350] },
    { say: "The two middle pins stand clear of this edge. But every rod hangs from the four pins, so when one moves, the whole sweep leans after it.", at: "r", set: { squares: 2, rods: 1, one: 1, two: 1, run: 1, last: 1, t: 0.5, pitch: 66, bx: -46, by: -40, lean: 18 }, room: [0.03, 0.12, 0.64, 0.97], tallRoom: LOW, frame: [-250, -172, 440, 408], tall: [-200, -200, 385, 460] },
  ],
  play: { say: "Drag the two middle pins and try to make the edge touch one. Slide the red point to see which rods carry it.", at: "l", set: { squares: 2, rods: 1, one: 1, two: 1, last: 1, run: 1, t: 0.4, pitch: 66, bx: 0, by: 0, lean: 18 }, room: [0.36, 0.115, 0.97, 0.98], tallRoom: LOW, frame: [-222, -172, 430, 400], tall: [-190, -200, 394, 460] },
  handles: [
    { key: "t", min: 0, max: 1, label: "How far along every ring is", value: (s) => leans(s), from: 6, at: (s, env) => view(s, env).p([...rings(pinsOf(s), s.t).point, Z]) },
    { keys: ["bx", "by"], ranges: [[-60, 60], [-40, 30]], label: ["Left pin, sideways", "Left pin, up and down"], value: (s) => misses(s, 1), from: 9, at: (s, env) => view(s, env).p([...pinsOf(s)[1], Z]), drag: (p, s, env) => { const q = sub(back(s, env, p), SWEEP[1]); return { bx: q[0], by: q[1] }; } },
    { keys: ["cx", "cy"], ranges: [[-60, 12], [-40, 30]], label: ["Right pin, sideways", "Right pin, up and down"], value: (s) => misses(s, 2), from: 9, at: (s, env) => view(s, env).p([...pinsOf(s)[2], Z]), drag: (p, s, env) => { const q = sub(back(s, env, p), SWEEP[2]); return { cx: q[0], cy: q[1] }; } },
  ],
  draw(g, s, env) {
    const { look } = env, w = view(s, env, g), on = (p, z = Z) => w.p([p[0], p[1], z]), fall = (p, z, floor) => w.p([p[0] + SUN * (z - floor), p[1], floor]);
    const pins = pinsOf(s), edge = outline(pins), two = clamp(s.two * 1.5), last = clamp(s.last * 2 - 1), three = rings(pins, s.t, s.t * smooth(two), s.t * smooth(last)), grow = (a, b, k) => [a, P(a, b, k)];
    const rods = []; // from, to, color, how much of it is there, thickness
    for (let i = 0; i < 3; i++) if (s.rods > 0) rods.push([pins[i], pins[i + 1], look.box, s.rods, 5]);
    for (let i = 0; i < 2; i++) if (s.one > 0.01) rods.push([three.one[i], three.one[i + 1], look.rose, s.one, 4.4]);
    if (two > 0.01) rods.push([three.two[0], three.two[1], look.plaster, two, 4]);
    // the line runs back from the point to the first pin and always ends on the point. Past 0.8 it runs on to the last pin
    const from = s.t * (1 - clamp(s.run * 4)), to = lerp(s.t, 1, clamp((s.run - 0.8) * 5)), line = to - from > 0.004 ? range(91, (i) => rings(pins, lerp(from, to, i / 90)).point) : [];
    // the bed the sign was lifted from, pressed into the table. Under the rods it is drawn at their level, so the point lands exactly on its edge
    if (s.bed > 0) {
      const bed = [edge, HOLE].map((r) => r.map((p) => on(p, Z * clamp(s.rods)))), far = [[-900, -900], [900, -900], [900, 900], [-900, 900]];
      g.poly(bed, { fill: mix(look.ground, look.indigo, 0.2), rule: "evenodd", alpha: s.bed });
      g.with({ clip: bed, rule: "evenodd" }, () => g.poly([far, ...bed.map((r) => r.map((q) => add(q, [6, 4.6])))], { fill: look.shadow, alpha: 0.42 * s.bed, rule: "evenodd" }));
      g.line(bed.map((r) => [...r, r[0]]), { stroke: look.edge, width: 1, alpha: 0.5 * s.bed });
    }
    // the sign in painted wood. The squares take over from left to right, then leave the same way
    const front = lerp(-235, 235, clamp(s.squares)), leave = lerp(-235, 260, clamp(s.squares - 1)), wood = s.squares <= 1 ? s.cut : clamp(s.cut - (2 - s.squares));
    if (wood > 0.004 && s.squares !== 1) {
      const h = H * wood, a = clamp(wood * 5), top = [edge, HOLE].map((r) => r.map((p) => on(p, h))), side = s.squares > 0 && s.squares < 1 ? [on([front, -400]), on([500, -400]), on([500, 400]), on([front, 400])] : null;
      const sign = () => {
        g.poly(range(9, (k) => [edge, HOLE].map((r) => r.map((p) => fall(p, (h * k) / 8, 0)))).flat(), { fill: look.shadow, alpha: 0.36 * a });
        w.extrude({ shape: edge, holes: [HOLE], h, color: look.box, top: look.indigo, alpha: a, width: 1.2, smooth: true }); w.done();
        g.with({ clip: top, rule: "evenodd", alpha: a }, () => { g.line(top.map((r) => [...r, r[0]]), { stroke: shade(look.indigo, 0.42), width: 5, alpha: 0.55 }); rods.forEach(([p, q, , o, k]) => g.line(grow(p, q, o).map((v) => fall(v, Z, h)), { stroke: look.edge, thick: k, alpha: 0.4 })); });
      };
      rods.forEach(([p, q, , o, k]) => g.line(grow(p, q, o).map((v) => fall(v, Z, 0)), { stroke: look.shadow, thick: k, alpha: 0.26 }));
      side ? g.with({ clip: side }, sign) : sign();
    } else rods.forEach(([p, q, , o, k]) => g.line(grow(p, q, o).map((v) => fall(v, Z, 0)), { stroke: look.shadow, thick: k, alpha: 0.26 }));
    if (s.squares > 0 && s.squares < 2) {
      const list = SQUARES.map((c) => [c, smooth((front - c[0]) / 26) * (1 - smooth((leave - c[0]) / 40))]).filter((c) => c[1] > 0.02), box = (c, k) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => on([c[0] + (x * CELL * k) / 2, c[1] + (y * CELL * k) / 2], 0));
      g.poly(range(7, (n) => list.map(([c, k]) => box([c[0] + (SUN * H * k * n) / 6, c[1]], k))).flat(), { fill: look.shadow, alpha: 0.36 });
      list.forEach(([c, k]) => w.box({ size: [(CELL - 0.8) * k, (CELL - 0.8) * k, H * k], at: [...c, 0], color: look.box, top: shade(look.indigo, hash(Math.round(c[0] * 3 + c[1])) * 0.12), width: 1 })); w.done();
    }
    // where the sweep was before a pin moved
    const moved = clamp((Math.abs(s.bx) + Math.abs(s.by) + Math.abs(s.cx) + Math.abs(s.cy) - 6) / 30), was = [cubic(...SWEEP, 60).map((p) => on(p)), SWEEP.map((p) => on(p))], ghost = (stroke, alpha) => g.line(was, { stroke, width: 1.3, dash: [5, 5], alpha: alpha * moved, cap: "butt" });
    if (moved > 0) { ghost(look.edge, 0.6); if (wood > 0.9) g.with({ clip: edge.map((p) => on(p, H)) }, () => ghost(look.plaster, 0.9)); }
    // every place the last rod has been, then the line
    if (line.length) trail(g, look, line.map((p) => on(p)));
    if (s.web > 0) threads(g, look, range(33, (i) => { const u = (i + 0.5) / 33, q = rings(pins, u).two; return [on(q[0]), on(q[1]), mix(look.plaster, look.rose, 0.15 + 0.7 * u), u]; }).filter((q) => q[3] < s.web), { thick: 1.5, shadow: [2.4, 1.8] });
    if (s.web > 0 && line.length) trail(g, look, line.map((p) => on(p)));
    // all the pins of the sign, coming up out of the table from left to right
    if (s.all > 0) {
      const up = (p) => smooth(s.all * 1.7 - (p[0] + 230) / 640), arm = (a, b) => { const k = Math.min(up(a), up(b)); return k > 0.02 ? [grow(a, b, k).map((p) => on(p, 11 * up(a)))] : []; };
      const arms = CURVES.flatMap(([a, b, c, d]) => [...arm(a, b), ...arm(d, c)]); if (arms.length) g.line(arms, { stroke: look.edge, thick: 1.5 + 1.6 * g.px }).line(arms, { stroke: look.box, thick: 1.5 });
      CURVES.forEach((c, i) => c.slice(0, 3).forEach((p, j) => { const k = up(p); if (k > 0.05) pin(w, look, [...p, 0], { h: 15 * k, r: (j ? 3 : 4.8) * k, color: j ? look.box : look.brass }); })); w.done();
    }
    // rods, rings, the point
    const rod = ([a, b, color, o, k]) => { const [A, B] = grow(a, b, o).map((p) => on(p)), L = dist(A, B), d = unit(sub(B, A)), n = perp(d), e = n[1] > 0 ? -1 : 1; if (L < 1) return; g.line([A, B], { stroke: look.edge, thick: k + 2.2 * g.px }).line([A, B], { stroke: color, thick: k }).line([add(A, n, e * k * 0.22), add(B, n, e * k * 0.22)], { stroke: shade(color, 0.6), thick: k * 0.2, alpha: 0.8 }); g.line([1, 2].filter((i) => o > i / 3).map((i) => { const m = on(P(a, b, i / 3)); return [add(m, n, k * 0.5), add(m, n, -k * 0.5)]; }), { stroke: look.edge, width: 1.1, cap: "butt" }); };
    const ring = (p, r, o) => { r *= clamp(o * 3); if (r < 0.3) return; const c = on(p); g.circle(c, r, { stroke: look.edge, thick: r * 0.62 + 2.2 * g.px }).circle(c, r, { stroke: look.brass, thick: r * 0.62 }).arc(c, r * 1.05, 3.4, 5.2, { stroke: shade(look.brass, 0.65), thick: r * 0.16 }); };
    rods.slice(0, 3).forEach(rod);
    if (s.rods > 0) pins.forEach((p, i) => { const c = on(p), r = (i % 3 ? 7 : 6) * clamp(s.rods * 4); g.circle(add(c, [2.5, 1.5]), r, { fill: look.shadow, alpha: 0.35 }); ball(g, look, c, { r, color: look.brass }); });
    rods.slice(3, 5).forEach(rod); three.one.forEach((p) => ring(p, 6, s.one));
    rods.slice(5).forEach(rod); three.two.forEach((p) => ring(p, 5.4, two));
    if (last > 0.02) { const c = on(three.point), r = R * smooth(last * 3); g.circle(add(c, [3, 2.4]), r, { fill: look.edge, alpha: 0.3 }); ball(g, look, c, { r }); }
  },
  notes: {
    answer: "Three straight rods join the four pins. To draw the curve, a computer slides a ring along each rod, joins the rings with new rods, and repeats until one point is left. As the rings slide together, the last rod turns, and the point draws a curve. So the four pins decide where every point goes.",
    meet: [
      ["Fonts", "A letter is stored as a list of pins and drawn afresh for every size, so it is as sharp on a billboard as on a phone."],
      ["Car bodies", "Paul de Casteljau at Citroën and Pierre Bézier at Renault each worked these curves out for shaping cars. Citroën kept its method secret, so the curve has the name of the Renault man."],
      ["Animation", "When a menu glides open and slows to a stop, its movement usually follows a curve that a designer set by moving two pins."],
      ["Maps and logos", "Most drawings that stay sharp however far you zoom in are made of lines and curves like these."],
    ],
    number: ["4", "The pins needed for one curve. Two say where it starts and ends, and two say which way it leaves and arrives. Some fonts use three, with a single pin in the middle."],
    wrong: ["The curve passes through all four pins.", "It touches the first and the last. The two in the middle pull it toward them, and it usually bends their way without getting there."],
    about: { name: "Bézier curve", wiki: "https://en.wikipedia.org/wiki/B%C3%A9zier_curve" }, see: ["design/pen-tool", "typography/serif", "design/easing"],
  },
};
