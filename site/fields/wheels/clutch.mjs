import { TAU, clamp, hash, lerp, mod, part, phase, polar, rad, range, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { clutch, near, shaft, spot } from "./parts.mjs";

// The engine stands on the left and drives the flywheel. The shaft on the right leads to the gearbox and the wheels.
// In space the shaft runs along y. Cut open and seen from straight ahead, y becomes "right" on the page. Millimeters.
const W = 2.3, LIFT = 2, PIV = [28.5, 84], REACH = 7.4; // the ring lets go by 2, so 1 on each side of the disc
const FORK = [68, 78], ROPE = 192, PEDAL = [300, -152], ROD = 40, SWING = rad(23.6), PAD = 232;
const half = (a) => mod(a + Math.PI, TAU) - Math.PI;
/** How fast the disc turns, 1 for as fast as the engine. The faces touch from 0.65 up and grip fully at 0.35. */
const share = (p) => 1 - phase(p, 0.35, 0.65);
/** Everything that moves, for a pedal pressed by p (0 is up, 1 is down). */
const pressed = (s) => lerp(s.press, s.foot, s.hand);
const angles = (s, t) => ({ engine: W * t, disc: 1.25 * (1 - s.whole) + (half(W * t) * s.whole + half((W * t) / 2) * s.half) * (1 - s.hand) + s.hand * (s.mark + W * share(s.foot) * t) });
const padAt = (p) => { const a = Math.PI / 2 + p * SWING; return polar(PAD, a, PEDAL); };

/** A camera on a point of the shaft: the frame of a width and height around it. */
const cam = (yaw, pitch, y, wide, tall, dx = 0, dy = 0) => { const x = -y * Math.sin(rad(yaw)), v = -y * Math.cos(rad(yaw)) * Math.sin(rad(pitch)); return [x + dx - wide / 2, v + dy - tall / 2, wide, tall]; };

function solid(g, s, look, a, yaw, pitch) {
  const w = space(g, { yaw, pitch }), k = s.sep, F = -19 - k, side = Math.cos(rad(yaw)) > 0;
  const crank = F - 14, on = (y, d = 0) => near(w, [0, y, 0]) + d;
  shaft(w, look, { from: [0, crank - 210, 0], to: [0, crank, 0], r: 26, turn: a.engine, layer: on(F, side ? 0.6 : -0.6), stripe: [0.04, 0.97] });
  shaft(w, look, { from: [0, crank - 16, 0], to: [0, crank, 0], r: 35, turn: a.engine, mark: false, layer: on(F, side ? 0.4 : -0.4) });
  shaft(w, look, { from: [0, -16, 0], to: [0, Math.max(k, 16), 0], r: 11, turn: a.disc, splines: 14, mark: false, layer: on(0, side ? -0.3 : 0.3) });
  shaft(w, look, { from: [0, k + 20, 0], to: [0, k + 330, 0], r: 11, turn: a.disc, layer: on(k, side ? -0.6 : 0.6), stripe: [0.06, 0.98] });
  clutch(w, look, { at: [0, 0, 0], engine: a.engine, disc: a.disc, gap: k });
  if (side) w.paint([0, crank, 0], () => { for (let i = 0; i < 8; i++) { const q = a.engine + ((i + 0.5) / 8) * TAU, o = (r, d) => range(20, (j) => { const e = (j / 20) * TAU, u = 78 + Math.cos(e) * r; return w.p(spot([0, crank + 4 + d, 0], Math.hypot(u, Math.sin(e) * r), q + Math.atan2(Math.sin(e) * r, u))); }); g.poly(o(11, 0), { fill: shade(look.steel, -0.55), stroke: look.edge, width: 1.1 }); g.with({ clip: o(11, 0) }, () => g.poly(o(10.6, 7), { fill: shade(look.steel, -0.34), stroke: look.edge, width: 0.7 })); } }, { layer: on(F, 0.2) });
  w.done();
}

/** A shaft seen from the side, with a red stripe and grooves that pass by as it turns. */
function round(g, look, x0, x1, r, turn, { lines = 0, color = look.steel, mark = true, band = [x0, x1] } = {}) {
  g.poly([[x0, -r], [x1, -r], [x1, r], [x0, r]], { fill: g.linear([0, -r], [0, r], [[0, shade(color, -0.12)], [0.22, shade(color, 0.42)], [0.5, color], [1, shade(color, -0.45)]]), stroke: look.edge, width: 1.2 });
  const y = (q) => -r * Math.cos(q), ls = []; for (let i = 0; i < lines; i++) { const q = turn + (i / lines) * TAU; if (Math.sin(q) > 0.05) ls.push([[x0, y(q)], [x1, y(q)]]); }
  g.line(ls, { stroke: look.edge, width: 0.9, alpha: 0.6 });
  if (mark) { const q = mod(turn, TAU), lo = Math.max(0, q - 0.36), hi = Math.min(Math.PI, q + 0.36), up = q > Math.PI * 1.5 ? [0, q + 0.36 - TAU] : [lo, hi]; if (up[1] > up[0]) g.poly([[band[0], y(up[0])], [band[1], y(up[0])], [band[1], y(up[1])], [band[0], y(up[1])]], { fill: g.linear([0, -r], [0, r], [[0, shade(look.mark, 0.1)], [0.3, shade(look.mark, 0.18)], [1, shade(look.mark, -0.3)]]), stroke: look.edge, width: 0.8 }); }
}

/** Rubbing heats both faces: a glow that sinks into the metal on either side. */
const warm = (g, look, x, dir, k, shape) => k > 0.01 && g.with({ clip: shape }, () => g.with({ clip: [[x, 60], [x + dir * 14, 60], [x + dir * 14, 126], [x, 126]] }, () => g.with({ at: [x, 93], scale: [0.46, 1] }, () => g.circle([0, 0], 28, { fill: g.radial([0, 0], 28, [[0, alpha(look.hot, 0.95 * k)], [0.4, alpha(look.hot, 0.6 * k)], [0.7, alpha(look.mark, 0.25 * k)], [1, alpha(look.mark, 0)]]) }))));
function section(g, s, look, a, view, arrive) {
  const p = pressed(s), lift = LIFT * part(p, 0.65, 1), steel = look.steel, dark = shade(steel, -0.2), away = (1 - arrive) ** 2 * 520, close = 1 / g.px > 9, deep = phase(1 / g.px, 7, 12), rub = 4 * share(p) * (1 - share(p)) * Math.max(s.half, s.hand), gap = 1 / g.px > 1.6 ? 5 : 8;
  const cut = (pts, color, slope = 1, o = {}) => { g.poly(pts, { fill: color, stroke: look.edge, width: 1.3 }); if (o.alpha !== 0) g.with({ clip: pts }, () => g.hatch(pts, { gap: close ? 3 : gap, slope, stroke: shade(color, -0.4), width: 0.8, alpha: 0.55, ...o })); };
  // the shafts are left whole, so the reader sees them turn
  round(g, look, -640, -33, 26, a.engine, { band: [-600, -58] }); round(g, look, -49, -33, 35, a.engine, { lines: 24, mark: false });
  round(g, look, -26, 232, 11, a.disc, { band: [46, 226] }); round(g, look, -14, 40, 11, a.disc, { lines: 14, mark: false });
  if (arrive > 0.001) g.with({ at: [away, 0] }, () => { g.with({ at: [0, 76] }, () => { round(g, look, 118, 240, 10, -a.disc * 0.52, { mark: false }); round(g, look, 128, 150, 50, -a.disc * 0.52 + 0.05, { lines: 46, mark: false }); }); round(g, look, 128, 150, 26, a.disc, { lines: 24, mark: false }); }); // the first pair of gears in the gearbox
  // the spring's fingers beyond the cut, and the ring and disc edges
  for (const e of [1, -1]) g.with({ scale: [1, -e] }, () => {
    const flywheel = [[-33, 9], [-33, 36], [-29, 40], [-29, 112], [-33, 118], [-33, 138], [-4.5, 138], [-4.5, 71], [-17, 64], [-17, 9]];
    cut(flywheel, dark, 1, { alpha: 0.55 * (1 - deep) }); // close up, only the working face is hatched, as a draftsman does with a large part
    if (deep > 0) { const face = [[-12, 71], [-4.5, 71], [-4.5, 138], [-12, 138]]; g.with({ clip: face }, () => g.hatch(face, { gap: 1.5, slope: 1, stroke: shade(dark, -0.4), width: 0.8, alpha: 0.5 * deep })); }
    warm(g, look, -4.5, -1, rub, flywheel);
    const paint = Math.max(0, Math.cos(a.engine - (e > 0 ? 0 : Math.PI)) - 0.97) / 0.03; if (paint > 0) g.poly([[-33, 134.5], [-4.5, 134.5], [-4.5, 138], [-33, 138]], { fill: look.mark, alpha: paint, stroke: look.edge, width: 0.8 });
    cut([[-4.5, 118], [-4.5, 134], [10, 134], [14, 124], [34, 118], [44, 84], [38, 83], [29, 111], [11, 117], [8, 118]], look.enamel, -1);
    g.poly([[-20, 124], [10, 124], [10, 121], [16, 121], [16, 131], [10, 131], [10, 128], [-20, 128]], { fill: shade(steel, 0.12), stroke: look.edge, width: 1 }); // the bolt that holds the cover to the flywheel
    const dx = lift / 2, hub = [[-14, 11], [14, 11], [14, 24], [3, 24], [3, 40], [-3, 40], [-3, 24], [-14, 24]].map(([x, r]) => [x + dx, r]);
    cut([[-1.2, 34], [1.2, 34], [1.2, 111], [-1.2, 111]].map(([x, r]) => [x + dx, r]), shade(steel, 0.12), -1); cut(hub, steel, -1);
    g.circle([dx, 50], 7.5, { fill: g.linear([dx - 5, 56], [dx + 5, 44], [[0, shade(look.brass, 0.4)], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.1 }).circle([dx, 50], 3.6, { fill: shade(look.brass, -0.5), stroke: look.edge, width: 0.9 });
    const lining = mix(look.tan, look.hot, rub * 0.9);
    for (const k of [-1, 1]) { const q = [[1.2, 74], [4.5, 74], [4.5, 112], [1.2, 112]].map(([x, r]) => [x * k + dx, r]); g.poly(q, { fill: lining, stroke: look.edge, width: 1.2 }); if (close) range(90, (i) => g.line([[dx + k * (1.6 + 2.5 * hash(i, 3)), 75 + 35 * hash(i, 4)], [dx + k * (1.6 + 2.5 * hash(i, 3)) + 0.5 * hash(i, 5) - 0.25, 75.4 + 35 * hash(i, 4)]], { stroke: shade(lining, i % 4 ? -0.35 : 0.4), width: 1.2 })); g.circle([dx + k * 2.4, 93], 1.1, { fill: look.brass, stroke: look.edge, width: 0.8 }); }
    const ring = [[4.5, 74], [15, 74], [18, 80], [18, 95], [22, 97], [22, 101], [18, 103], [18, 114], [4.5, 114]].map(([x, r]) => [x + lift, r]); cut(ring, shade(steel, -0.02), 1); warm(g, look, 4.5 + lift, 1, rub, ring);
    // the spring: a dish that tips over a ring of wire
    const bend = ([x, r]) => [x + (r > PIV[1] ? ((r - PIV[1]) / 14) * lift : -((PIV[1] - r) / 52) * REACH * p), r], dish = through([[23.4, 105], [24.4, 98], [28.5, 84], [34.5, 60], [38.6, 44], [41, 31]].map(bend), 8);
    g.poly([[24, 82.6], [41, 82.6], [41, 85.4], [24, 85.4]], { fill: steel, stroke: look.edge, width: 0.9 });
    g.line(dish, { stroke: look.edge, thick: 3 + 2.4 * g.px, cap: "round" }).line(dish, { stroke: look.brass, thick: 3, cap: "round" }).line(dish.map(([x, r]) => [x - 0.6, r + 0.3]), { stroke: shade(look.brass, 0.6), thick: 0.7, cap: "round" });
    for (const k of [-3.7, 3.7]) g.circle([PIV[0] + k, PIV[1] + k * 0.25], 2.1, { fill: shade(steel, 0.3), stroke: look.edge, width: 1 });
  });
  if (close && lift > 1.5) for (const [x, side] of [[-4.5, 1], [4.5 + lift, -1]]) { const y = -112.7, b = x + (side * lift) / 2; g.line([[[x, y], [b, y]], [[x, y - 0.35], [x, y + 0.35]], [[b, y - 0.35], [b, y + 0.35]]], { stroke: look.ink, width: 1.6 }); g.label("1 mm", [x + side * 0.15, y - 1.1], { size: 18, bold: true, anchor: side > 0 ? "start" : "end" }); }
  if (arrive < 0.001) return;
  const push = REACH * p, bx = 42.7 - push + away, tip = push / 52, ink = look.edge, blue = look.enamel;
  g.with({ at: [away, 0] }, () => { // the gearbox wall
    cut([[100, -15], [114, -15], [114, -154], [140, -154], [140, -168], [100, -168]], shade(blue, -0.1), -1); cut([[100, 15], [114, 15], [114, 132], [226, 132], [226, 146], [100, 146]], shade(blue, -0.1), -1);
    g.poly([[100, -72], [100, -84], [74, -81], [74, -75]], { fill: steel, stroke: ink, width: 1.1 });
  });
  for (const e of [1, -1]) cut([[bx, 12.5 * e], [bx + 16, 12.5 * e], [bx + 16, 23 * e], [bx + 7, 23 * e], [bx + 7, 33 * e], [bx, 35 * e]], shade(steel, 0.1), 1); // the bearing that slides on the shaft
  g.with({ at: [FORK[0] + away, -FORK[1]], rot: tip }, () => {
    const l = [[-5, -114 - 6], [5, -114 - 6], [7, -40], [8.5, 0], [7, 30], [5, 47], [-1, 54.5], [-18, 54.5], [-18, 47], [-8, 45], [-4, 38], [-5, 24], [-8.5, 0], [-6, -40]]; g.poly(l, { fill: g.linear([-8, 0], [8, 0], [[0, shade(blue, 0.32)], [0.5, blue], [1, shade(blue, -0.3)]]), stroke: ink, width: 1.4, join: "round" }).circle([0, 0], 5, { fill: shade(steel, 0.2), stroke: ink, width: 1.1 }).circle([0, -114], 2.6, { fill: shade(blue, -0.55), stroke: ink, width: 0.9 });
  });
  // the cable and the pedal
  const t0 = polar(114, -Math.PI / 2 + tip, [FORK[0] + away, -FORK[1]]), pa = p * SWING, O = [PEDAL[0] + away, PEDAL[1]], t1 = polar(ROD, -Math.PI / 2 + pa, O);
  g.line([t0, t1], { stroke: ink, thick: 2.4 + 2 * g.px }).line([t0, t1], { stroke: shade(steel, 0.1), thick: 2.4 });
  for (const q of [t0, t1]) g.circle(q, 4.2, { fill: look.brass, stroke: ink, width: 1.1 });
  g.poly([[O[0] - 20, O[1] - 60], [O[0] + 62, O[1] - 60], [O[0] + 62, O[1] - 48], [O[0] + 24, O[1] - 48], [O[0] + 12, O[1] + 10], [O[0] - 12, O[1] + 10], [O[0] - 14, O[1] - 48], [O[0] - 20, O[1] - 48]].map(([x, y]) => [x + 4, y]), { fill: shade(steel, -0.24), stroke: ink, width: 1.2 });
  g.with({ at: O, rot: pa }, () => {
    const arm = through([[0, -ROD], [0, 0], [7, 90], [16, 170], [8, PAD - 6]], 10), L = { stroke: ink, thick: 15 + 2.8 * g.px, cap: "round" };
    g.line(arm, L).line(arm, { stroke: blue, thick: 15, cap: "round" }).line(arm.map(([x, y]) => [x - 3.6, y]), { stroke: shade(blue, 0.4), thick: 2.6, cap: "round" });
    g.circle([0, 0], 8, { fill: shade(steel, 0.15), stroke: ink, width: 1.2 }).circle([0, 0], 3, { fill: shade(steel, -0.45) }).circle([0, -ROD], 4.4, { fill: look.brass, stroke: ink, width: 1.1 });
    g.with({ at: [0, PAD], rot: -0.16 }, () => { g.rect(1, -33, 9, 66, { r: 3, fill: shade(steel, -0.1), stroke: ink, width: 1.1 }).poly([...range(8, (i) => [[-7, -36 + i * 10.3], [-11, -34 + i * 10.3], [-11, -28 + i * 10.3], [-7, -26 + i * 10.3]]).flat(), [2, 38], [2, -38]], { fill: g.linear([-11, 0], [2, 0], [[0, shade(look.rubber, 0.25)], [1, shade(look.rubber, -0.25)]]), stroke: ink, width: 1.3, join: "round" }); });
  });
}

const story = [-262, -252, 656, 410], page = [0, 0, 1, 1];
export default {
  ask: "How can a car stand still while its engine runs?",
  live: true, still: 0.72,
  opening: { sep: 84, yaw: -56, pitch: 18, cut: 0, link: 0, press: 0, whole: 0, half: 0, hand: 0, foot: 1, mark: 0 },
  frame: cam(-56, 18, 0, 480, 400), tall: cam(-56, 18, 0, 330, 400),
  title: { set: {}, frame: cam(-56, 18, 0, 620, 388, -70, 35), room: page, tall: cam(-62, 18, 0, 330, 370) },
  beats: [
    { say: "The engine spins this heavy wheel, the flywheel. It has to keep going. If the flywheel stops, the engine dies.", at: "r", set: { sep: 520, yaw: -44, pitch: 14 }, frame: cam(-44, 14, -560, 330, 274, -20, 0), tall: cam(-44, 14, -560, 270, 320, -10) },
    { say: "This thin disc is on the shaft that leads to the car's wheels. Both its faces are lined with something rough. Right now nothing touches it, so it stands still.", at: "l", set: { sep: 520, yaw: -46, pitch: 12 }, frame: cam(-46, 12, 0, 236, 236, 20), tall: cam(-46, 12, 0, 236, 270, 14) },
    { say: "A ring and a strong spring squeeze the disc against the flywheel. No teeth and no bolts hold it there. The squeeze alone makes it stick, and all of it turns as one.", at: "tr", set: { sep: 0, yaw: -128, pitch: 16, whole: 1 }, frame: cam(-128, 16, 30, 440, 300, 30), tall: cam(-128, 16, 20, 310, 330) },
    { say: "Cut it in half. The brass dish is the spring. Its edge leans on the ring, and the ring pins the tan disc to the flywheel.", at: "l", set: { sep: 0, yaw: -90, pitch: 0, cut: 1, whole: 1 }, frame: [-60, -146, 150, 160], tall: [-62, -150, 150, 200] },
    { say: "Press the pedal. The cable tips the fork, and the fork pushes the middle of the spring. The spring tips like a seesaw, so its edge lets go of the ring.", at: "tl", room: page, set: { sep: 0, yaw: -90, pitch: 0, cut: 1, link: 1, press: 1 }, frame: story, tall: [-70, -240, 410, 430] },
    { say: "A gap\nof about a\nmillimeter\nis enough.", size: "l", at: "l", room: page, set: { sep: 0, yaw: -90, pitch: 0, cut: 1, link: 1, press: 1 }, frame: [-28.4, -118.5, 66, 41.2], tall: [-13, -123, 38, 48] },
    { say: "The flywheel spins on with the engine. The disc rests, and so does the shaft to the wheels. The car can wait at a red light with its engine running.", at: "bl", room: page, set: { sep: 0, yaw: -90, pitch: 0, cut: 1, link: 1, press: 1 }, frame: [-235, -95, 385, 240], tall: [-110, -170, 270, 330] },
    { say: "Let the pedal up slowly, and the faces rub before they grip. That brings the disc up to speed without a jerk. Only the squeeze joins engine and wheels, so a foot can part them.", at: "tl", room: page, set: { sep: 0, yaw: -90, pitch: 0, cut: 1, link: 1, press: 0.5, half: 1 }, frame: [-170, -140, 280, 175], tall: [-92, -140, 190, 230] },
  ],
  play: { say: "Let the pedal up slowly, and find where the stripe on the right starts to move. Drivers call it the biting point. Hold the pedal halfway, and the faces rub hot.", at: "tl", room: page, set: { sep: 0, yaw: -90, pitch: 0, cut: 1, link: 1, press: 1, hand: 1 }, frame: story, tall: [-70, -240, 410, 430] },
  handles: [{ keys: ["foot", "mark"], ranges: [[0, 1], [0, TAU]], label: ["Pedal, from up to pressed down", null], value: (s) => { const k = share(s.foot), p = Math.round(s.foot * 100); return `Pedal ${p} percent down. ${k < 0.01 ? "The shaft to the wheels stands still" : k > 0.99 ? "The shaft to the wheels turns as fast as the engine" : `The faces rub, and the shaft to the wheels turns at ${Math.round(k * 100)} percent of the engine's speed`}`; }, from: 9, at: (s) => padAt(s.foot),
    // the disc carries on from where it is, at its new speed
    drag: (p, s, env) => { const foot = clamp((Math.atan2(p[1] - PEDAL[1], p[0] - PEDAL[0]) - Math.PI / 2) / SWING); return { foot, mark: mod(s.mark + W * (share(s.foot) - share(foot)) * env.t, TAU) }; } }],
  thumb: 0, strip: [2, 4, 5, 6],
  draw(g, s, { look, view, t }) {
    const a = angles(s, t), full = s.cut >= 0.999, turned = phase(s.cut, 0, 0.55), saw = part(s.cut, 0.55, 1), y = lerp(-200, 200, saw), [x0, y0, x1, y1] = view;
    if (!full) g.with({ clip: saw > 0 ? [[x0 - 9, y], [x1 + 9, y], [x1 + 9, Math.max(y1, y) + 9], [x0 - 9, Math.max(y1, y) + 9]] : [[x0 - 9, y0 - 9], [x1 + 9, y0 - 9], [x1 + 9, y1 + 9], [x0 - 9, y1 + 9]] }, () => solid(g, s, look, a, s.yaw, s.pitch));
    if (saw > 0) g.with(full ? {} : { clip: [[x0 - 9, Math.min(y0, y) - 9], [x1 + 9, Math.min(y0, y) - 9], [x1 + 9, y], [x0 - 9, y]] }, () => section(g, s, look, a, view, phase(s.link, 0, 0.9)));
  },
  notes: {
    answer: "A clutch joins the engine to the wheels by squeezing. A spring presses a disc on the wheels' shaft against a flywheel on the engine, and friction makes them turn together. Pressing the pedal takes the squeeze away. The faces part by about a millimeter, so the engine can spin while the disc and the car stand still.",
    meet: [["Stalling", "Let the pedal up too quickly and the disc grips at once. The car is too heavy to jump to speed, so the engine is dragged to a stop."], ["Motorcycles", "Most have a stack of small clutch discs running in oil. The rider lets go of the engine with the left hand."], ["Electric cars", "Most have no clutch and need none. An electric motor can push from a standstill, so it may stop whenever the car stops."], ["A cordless screwdriver", "The numbered collar sets a clutch. When the screw gets tight enough, the clutch slips and clicks, so the screw head survives."]],
    number: ["0 teeth", "Nothing locks the engine to the wheels. All of its push goes through flat faces that are held together by a spring."],
    wrong: ["Pressing the clutch pedal connects the engine.", "It does the opposite. The spring holds the clutch together all by itself, and the pedal pulls it apart."],
    about: { name: "Clutch", wiki: "https://en.wikipedia.org/wiki/Clutch" }, see: ["mechanics/static-friction", "mechanics/leverage", "wheels/freewheel"],
  },
};
