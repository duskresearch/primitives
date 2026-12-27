import { add, clamp, lerp, phase, range, smooth, TAU, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { add3, space } from "../../engine/solid.mjs";
import { CAR, KIND, print, STEER, wheel, wheelShadow } from "./parts.mjs";

// An old open racing car, seen from straight above. Millimeters: x forward, y left, the front axle at 0. Everything is worked out from the angle of the left front wheel and the slant of the two steering arms.
const D = Math.PI / 180, BASE = CAR.base, HALF = CAR.half, PIN = STEER.pin, STUB = HALF - PIN, ARM = 280, R0 = 3500, ROLL = KIND.car.roll;
const rot = ([x, y], a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
/** The end of a steering arm: side 1 left, -1 right, for a wheel turned by q and arms that slant in by lean. */
const armEnd = (side, q, lean) => { const a = Math.PI + side * lean + q; return [ARM * Math.cos(a), side * PIN + ARM * Math.sin(a)]; };
/** One rod of fixed length joins the two arms. That settles the angle of the right wheel. */
function rightOf(q, lean) {
  const A = armEnd(1, q, lean), rod = 2 * (PIN - ARM * Math.sin(lean)), f = (a) => { const B = armEnd(-1, a, lean); return Math.hypot(A[0] - B[0], A[1] - B[1]) - rod; };
  let a = q * 0.85; for (let i = 0; i < 14; i++) a -= f(a) / ((f(a + 1e-5) - f(a - 1e-5)) / 2e-5); return a;
}
const TURN = Math.atan(BASE / (R0 - PIN)) / D, LEAN = (() => { const want = Math.atan(BASE / (R0 + PIN)); let lo = 10 * D, hi = 26 * D; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (rightOf(TURN * D, m) > want) lo = m; else hi = m; } return lo / D; })();
/** From the car's own coordinates to the page, after it has driven `go` degrees around its circle. */
const page = (p, go) => { const q = rot([p[0] + BASE, p[1] - R0], go * D); return [q[0] - BASE, -(q[1] + R0)]; };
/** Where every wheel is, which way it points, and the middle of the circle it wants to roll around, [-BASE, R]. */
function gear(s) {
  const left = Math.max(s.turn, 0.25) * D, right = rightOf(left, s.lean * D), RL = PIN + BASE / Math.tan(left), RR = -PIN + BASE / Math.tan(right), R = (RL + RR) / 2, hub = (side, a) => add([0, side * PIN], rot([0, side * STUB], a));
  return { left, right, RL, RR, R, wheels: [{ side: 1, a: left, p: hub(1, left), R: RL, front: true }, { side: -1, a: right, p: hub(-1, right), R: RR, front: true }, { side: 1, a: 0, p: [-BASE, HALF], R }, { side: -1, a: 0, p: [-BASE, -HALF], R }] };
}
/** How far a wheel has rolled, on the circle this car drives. */
const spun = (q, go) => { const y = R0 - q.side * (q.front ? PIN : 0), r = q.front ? Math.hypot(BASE, y) - q.side * STUB : R0 - q.side * HALF; return (r * go * D) / ROLL + (q.front ? 0.35 : 0.9) + q.side * 0.3; };
const around = (p, R, a) => { const q = rot([p[0] + BASE, p[1] - R], a); return [q[0] - BASE, q[1] + R]; };

export default {
  ask: "Why do a car's front wheels point in different directions in a turn?",
  opening: { go: 360, lay: 0, fore: 0, one: 0, turn: TURN, lean: LEAN, ang: 0, first: 0, ext: 0, scrub: 0, slip: 0, bare: 0, aim: 0, swing: 0 },
  frame: [-7050, -8350, 9700, 9700], tall: [-7000, -8500, 9600, 10400],
  title: { set: { go: 38, lay: 115 }, frame: [-800, -2750, 3300, 2700], tall: [-650, -5250, 2950, 3700], at: "tl" },
  beats: [
    { say: "A car with wet tires drives once around in a circle. Its four wheels leave four tracks, one inside the other.", at: "l", set: { lay: 360 } },
    { say: "Look at the front wheels. The one on the inside of the turn points 37 degrees to the left. The one on the outside points only 28 degrees.", at: "r", set: { lay: 115, ang: 1 }, frame: [-620, -1420, 1750, 2280], tall: [-800, -1450, 1900, 2350] },
    { say: "A wheel rolls at a right angle to its axle. Make the axle longer, and it reaches the middle of the circle that the wheel rolls around.", at: "l", set: { lay: 360, one: 1, first: 1 }, frame: [-5950, -7250, 7500, 8200], tall: [-5950, -7300, 7500, 8300] },
    { say: "Four axles meet\nat one spot,\nand the car\nswings around it.", size: "l", at: "r", set: { lay: 120, first: 1, ext: 1 }, frame: [-3300, -3900, 4000, 5000], tall: [-3400, -3950, 4100, 5100] },
    { say: "Now point both front wheels the same way. Their axles miss each other, and the two wheels head off around circles that cross. A car cannot follow both.", at: "l", set: { turn: 40, lean: 0, first: 1, ext: 1, fore: 175 }, frame: [-2800, -6900, 4500, 8000], tall: [-3400, -6900, 5000, 8000] },
    { say: "The car goes one way while its tires point another. For every meter they roll, they are dragged about 10 centimeters sideways. They squeal and wear out.", at: "r", set: { turn: 40, lean: 0, scrub: 1, lay: 60 }, frame: [-1330, -640, 2450, 1850], tall: [-1020, -760, 2150, 2250] },
    { say: "One rod joins the two front wheels. It links two short arms, and both arms slant in, toward the middle of the car.", at: "br", room: [0, 0, 1, 1], set: { turn: 0, bare: 1, aim: 1 }, frame: [-3030, -1030, 4000, 2500], tall: [-2150, -900, 2580, 1800] },
    { say: "Steer, and the rod pushes both arm ends about the same distance sideways. The outside arm gets there with a small turn. The inside arm slants away more and more, so it needs a bigger one.", at: "r", set: { bare: 1, swing: 1, ang: 1 }, frame: [-560, -1090, 1360, 2060], tall: [-480, -1070, 1320, 1900] },
    { say: "One rod and two slanted arms keep all four axles aimed at almost the same spot. Each tire rolls around its own circle, and is hardly dragged at all.", at: "l", set: { go: 450, first: 1, ext: 1, lay: 360 }, frame: [-7050, -8350, 9700, 9700], tall: [-7000, -8500, 9600, 10400] },
  ],
  play: { say: "Set the arms straight back, then turn the front wheel. Try to find an angle where all four axles still meet at one spot.", at: "tl", set: { go: 450, first: 1, ext: 1, lay: 78, slip: 1 }, frame: [-2500, -6250, 4900, 3300], tall: [-2450, -6350, 4700, 5000] },
  handles: [{ key: "turn", min: 6, max: 50, label: "Angle of the inside front wheel, in degrees", from: 10, keeps: true, value: (s) => { const G = gear(s), d = Math.abs(G.RR - G.RL); return `Inside wheel ${Math.round(G.left / D)} degrees, outside wheel ${Math.round(G.right / D)}. ${d < 60 ? "All four axles meet at one spot" : `The front axles miss each other by ${Math.round(d / 10)} centimeters`}`; }, at: (s) => page(add([0, PIN], rot([345, STUB], s.turn * D)), s.go) }],
  choices: true, buttons: [{ name: "straight", label: "Arms straight back", from: 10, lasts: 1, set: { lean: 0 }, says: "The arms point straight back. Both wheels turn by the same angle, and their axles miss each other" }, { name: "slant", label: "Arms slanted in", from: 10, lasts: 1, set: { lean: LEAN }, says: "The arms slant in. The inside wheel turns more than the outside one again" }],
  thumb: 0, strip: [1, 4, 5, 8],
  draw(g, now, env) {
    // on its first lap the car sets off slowly, so it stays in the picture while the page draws back
    const s = now.go < 360 ? { ...now, go: 38 + 322 * clamp((now.go - 38) / 322) ** 2.5 } : now, { look } = env, G = gear(s), go = s.go * D, O = page([0, 0], s.go), at = (p) => page(p, s.go), w = space(g, { yaw: s.go, pitch: 90, at: O }), local = (f) => g.with({ at: O, rot: -go }, f), xy = ([x, y]) => [x, -y];
    tracks(g, look, s, G, at);
    // shadows first. The light stays at the upper left of the page while the car drives around
    const Q = [...rot([-0.443, 0.487], -go), 0.753], under = space(g, { yaw: s.go, pitch: 90, at: O }), sun = Object.create(under, { light: { value: Q } }), poses = G.wheels.map((q) => ({ ...q, at: [q.p[0], q.p[1], CAR.axle], axis: [-Math.sin(q.a), Math.cos(q.a), 0], turn: spun(q, s.go) }));
    for (const q of poses) wheelShadow(sun, look, { at: q.at, axis: q.axis, strength: 0.4 }); under.done();
    const fall = (z) => { const p = add3([0, 0, z], Q, -z / Q[2]); return [p[0], -p[1]]; }, slide = -5600 * s.bare, lit = [Q[0], -Q[1], Q[2]];
    if (s.bare < 1) local(() => g.with({ at: add(fall(330), [slide, 0]), alpha: 0.4 }, () => g.poly(hull(), { fill: look.shadow })));
    local(() => g.with({ at: fall(240), alpha: 0.28 }, () => g.line([[[0, -PIN], [0, PIN]], [[-BASE, -PIN], [-BASE, PIN]], [[220, 235], [-2480, 235]], [[220, -235], [-2480, -235]]], { stroke: look.shadow, thick: 66 })));
    axles(g, look, s, G, at);
    local(() => chassis(g, look, s, G, lit));
    for (const q of poses) wheel(w, look, { at: q.at, axis: q.axis, turn: q.turn }); w.done();
    if (s.aim > 0.01 || s.swing > 0.01) local(() => lines(g, look, s, G, xy));
    if (s.bare < 1) local(() => g.with({ at: [slide, 0] }, () => body(g, look, s, lit)));
    if (s.ang > 0.01) angles(g, look, s, G, at);
    if (s.scrub > 0.01) drift(g, look, s, G, at);
  },
  notes: {
    answer: "In a turn every wheel rolls around its own circle, and all the circles need the same middle. The inside front wheel is closer to that middle, so its circle is smaller and it has to turn more. Two slanted arms joined by one rod turn each wheel by nearly the right amount.",
    meet: [["London taxis", "The city's black cabs must be able to turn around between two walls 8.5 meters apart. Their front wheels swing to very steep angles, and the inside one always leads."], ["Horse carriages", "Rudolph Ackermann patented this steering in London in 1818 for its inventor, the Munich carriage builder Georg Lankensperger. Erasmus Darwin, Charles Darwin's grandfather, had built a carriage like it some fifty years earlier."], ["Parking garages", "Tires often squeal on a smooth garage floor, even at walking speed. The arms and the rod match the perfect angles only nearly, so in the tightest turns the tires still slip a little."], ["Race cars", "Some race cars turn both front wheels almost equally. At high speed every tire slips sideways a little anyway, and the outside tire carries most of the load."]],
    number: ["9°", "How much more the inside front wheel turns than the outside one, for the car on this page in a circle with a radius of 3.5 meters."],
    wrong: ["Both front wheels of a car turn by the same angle.", "The inside wheel turns more. You can see it on most parked cars with the steering wheel turned all the way."],
    about: { name: "Ackermann steering geometry", wiki: "https://en.wikipedia.org/wiki/Ackermann_steering_geometry" }, see: ["wheels/differential", "wheels/trail", "wheels/contact-patch"],
  },
};
/** Wet tracks behind the wheels, and a red print wherever the painted patch came around. fore: the way they would go on. */
function tracks(g, look, s, G, at) {
  const wet = mix(look.ground, look.shadow, 0.36), W = space(g, { yaw: 0, pitch: 90, at: [0, 0] });
  G.wheels.forEach((q, i) => {
    const lay = s.lay * (i ? 1 - s.one : 1), k = smooth(clamp(Math.max(lay, s.fore) / 20)), R = q.front ? lerp(q.R, G.R, s.scrub) : q.R, r = Math.hypot(q.p[0] + BASE, q.p[1] - R), cap = 30000 / r, back = Math.min(lay * D, cap), fore = Math.min(s.fore * D, cap); if (k < 0.01) return;
    const run = (a, b) => range(Math.max(2, Math.ceil((b - a) / 0.03)) + 1, (j, n = Math.max(2, Math.ceil((b - a) / 0.03))) => at(around(q.p, R, lerp(a, b, j / n))));
    if (back > 0.002) { const l = run(-back, 0); g.line(l, { stroke: wet, thick: 122, cap: "butt", alpha: k }); if (g.px < 5) for (const e of [-24, 24]) g.line(run(-back, 0).map((p, j) => { const c = at([-BASE, R]), d = Math.hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + ((p[0] - c[0]) / d) * e, p[1] + ((p[1] - c[1]) / d) * e]; }), { stroke: look.ground, thick: 7, cap: "butt", alpha: 0.55 * k }); }
    if (fore > 0.002 && q.front) g.line(run(0, fore), { stroke: q.side > 0 ? wet : mix(look.ground, look.enamel, 0.55), thick: 122, cap: "butt", alpha: 0.9 });
    // the painted patch meets the road when it is at the bottom, once in every turn of the wheel
    const lap = (TAU * ROLL) / r, first = ((((spun(q, s.go) - Math.PI) % TAU) + TAU) % TAU) * (ROLL / r);
    for (let a = first; a < back; a += lap) { const p = at(around(q.p, R, -a)), z = at(around(q.p, R, -a + 0.01)); print(W, look, { at: [p[0], -p[1]], dir: Math.atan2(-(z[1] - p[1]), z[0] - p[0]), strength: k * phase(back - a, 0, 0.05), blocks: g.px < 5 }); }
    // a tire that is dragged leaves slanted stripes, in line with its axle
    const drag = Math.max(s.scrub, s.slip * clamp((Math.abs(G.right - Math.atan(BASE / (G.RL + PIN))) / D - 0.15) / 2.2)); // on the last screen it depends on how far the axles miss
    if (drag > 0.01 && q.front) { const ls = []; for (let d = 40; d < 2600 * Math.max(s.scrub, s.slip); d += 44) { const c = around(q.p, R, -d / r), u = rot([0, 1], q.a - d / r); ls.push([at(add(c, u, 68)), at(add(c, u, -68))]); } g.line(ls, { stroke: look.rubber, thick: 13, alpha: 0.75 * drag }); }
  });
  W.done();
}
/** Every axle, made longer until it reaches the middle of its wheel's circle. */
function axles(g, look, s, G, at) {
  const rod = (a, b, k, e) => { if (k < 0.004) return; const l = [at(a), at(add(a, [b[0] - a[0], b[1] - a[1]], k))]; const h = Math.max(32, 3.2 * g.px); g.line(l, { stroke: look.edge, thick: h + 2.6 * g.px }).line(l, { stroke: look.steel, thick: h }); };
  const far = Math.max(G.RL, G.RR), c = (R) => [-BASE, R];
  rod([-BASE, -HALF], c(far), phase(s.ext, 0.3, 1)); rod(G.wheels[1].p, c(G.RR), phase(s.ext, 0, 0.8)); rod(G.wheels[0].p, c(G.RL), smooth(s.first));
  for (const [R, k] of [[G.RR, s.ext], [G.RL, s.first]]) { const z = phase(k, 0.88, 1); if (z > 0) { const p = at(c(R)), m = Math.max(1, (9.5 * g.px) / 92); g.with({ alpha: z }, () => g.shadow(add(p, [26 * m, 30 * m]), 100 * m, 90 * m, 0.4).circle(p, 92 * m, { fill: look.brass, stroke: look.edge, width: 1.3 }).circle(p, 54 * m, { fill: shade(look.brass, 0.25), stroke: shade(look.brass, -0.45), width: 0.8 }).circle(p, 16 * m, { fill: look.edge })); } }
}
/** What lies under the body: frame, engine, back axle, and the steering in front. */
function chassis(g, look, s, G, L) {
  const blue = look.enamel, e = { stroke: look.edge, width: 1.1 }, up = clamp(-L[1]) + 0.2, round = (y, h, c) => g.linear([0, y - h], [0, y + h], [[0, shade(c, 0.1)], [0.3, shade(c, 0.34 * up)], [1, shade(c, -0.36)]]), tube = (x0, x1, y, h, c) => g.rect(x0, y - h, x1 - x0, 2 * h, { fill: round(y, h, c), ...e });
  const beam = (x, y0, y1, h, c) => g.rect(x - h, y0, 2 * h, y1 - y0, { fill: g.linear([x - h, 0], [x + h, 0], [[0, shade(c, 0.1)], [0.3, shade(c, 0.28)], [1, shade(c, -0.34)]]), ...e });
  beam(-BASE, -PIN - 20, PIN + 20, 40, blue); for (const x of [170, -960, -1640, -2400]) beam(x, -235, 235, 30, blue);
  if (s.bare > 0.001) {
    tube(-2080, -1240, 0, 24, look.steel); g.poly([[-890, -120], [-890, 120], [-1180, 74], [-1250, 50], [-1250, -50], [-1180, -74]], { fill: round(0, 120, look.steel), ...e });
    g.rect(-890, -160, 500, 320, { r: 16, fill: round(0, 170, look.steel), ...e }).rect(-870, -84, 460, 168, { r: 40, fill: round(0, 90, blue), ...e }); for (let i = 0; i < 4; i++) g.circle([-810 + i * 113, 0], 27, { fill: look.brass, ...e }).circle([-810 + i * 113, 0], 10, { fill: shade(look.brass, -0.5) });
    for (let i = 0; i < 4; i++) g.line([[-810 + i * 113, 160], [-810 + i * 113, 205]], { stroke: look.edge, thick: 40 }).line([[-810 + i * 113, 160], [-810 + i * 113, 204]], { stroke: shade(look.steel, -0.15), thick: 34 });
  }
  for (const y of [-235, 235]) { tube(-2480, 250, y, 31, blue); if (s.bare > 0.001) g.line(range(14, (i) => [[150 - i * 190, y], [150 - i * 190, y]]), { stroke: shade(blue, -0.5), thick: 15, cap: "round" }); }
  g.circle([-BASE, 0], 142, { fill: g.radial([-BASE - 40, -50], 200, [[0, shade(blue, 0.35)], [0.6, blue], [1, shade(blue, -0.4)]]), ...e }); g.circle([-BASE, 0], 92, { stroke: shade(blue, -0.5), width: 0.9 }); g.line(range(10, (i) => { const a = (i / 10) * TAU, p = [-BASE + 117 * Math.cos(a), 117 * Math.sin(a)]; return [p, p]; }), { stroke: look.steel, thick: 17, cap: "round" });
  // the front axle carries a pin at each end. Wheel, stub and arm turn together on the pin
  beam(0, -PIN, PIN, 34, blue);
  const ends = [[1, G.left], [-1, G.right]].map(([side, a]) => { const p = [0, -side * PIN], t = armEnd(side, a, s.lean * D), q = [t[0], -t[1]], hub = add([0, side * PIN], rot([0, side * (STUB + 30)], a)); return { p, q, hub: [hub[0], -hub[1]] }; });
  const both = (a, b, h, c) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; g.line([a, b], { stroke: look.edge, thick: 2 * h + 2.4 * g.px, cap: "round" }).line([a, b], { stroke: c, thick: 2 * h, cap: "round" }).line([add(a, n, n[1] > 0 ? -h * 0.4 : h * 0.4), add(b, n, n[1] > 0 ? -h * 0.4 : h * 0.4)], { stroke: shade(c, 0.4), thick: h * 0.5, cap: "round" }); };
  for (const q of ends) both(q.p, q.hub, 27, look.steel), both(q.p, q.q, 24, blue);
  both(ends[0].q, ends[1].q, 14, look.steel);
  for (const q of ends) { g.circle(q.q, 32, { fill: look.brass, ...e }).circle(add(q.q, [-8, -9]), 9, { fill: shade(look.brass, 0.6) }); g.circle(q.p, 50, { fill: g.radial(add(q.p, [-16, -18]), 70, [[0, shade(look.steel, 0.4)], [1, shade(look.steel, -0.3)]]), ...e }).circle(q.p, 20, { fill: shade(look.steel, -0.45), stroke: look.edge, width: 0.8 }); }
}
/** Lines along the arms, and how far across the rod has pushed the end of each. All in the car's own coordinates, y down the page. */
function lines(g, look, s, G, xy) {
  const lean = s.lean * D, meet = -PIN / Math.tan(Math.max(lean, 0.02));
  if (s.aim > 0.01) for (const side of [1, -1]) { const a = [0, -side * PIN]; g.line([a, [meet * s.aim, -side * PIN * (1 - s.aim)]], { stroke: look.cream, thick: 13, dash: [70, 34], cap: "butt" }); }
  if (s.aim > 0.8) g.circle([meet, 0], 38, { fill: look.cream, stroke: look.edge, width: 1.2, alpha: phase(s.aim, 0.8, 1) });
  if (s.swing > 0.01) for (const [side, q] of [[1, G.left], [-1, G.right]]) {
    const k = s.swing, p = [0, -side * PIN], pale = side > 0 ? look.cream : look.ink, start = xy(armEnd(side, 0, lean)), now = xy(armEnd(side, q, lean)), x = -ARM - 118;
    g.line([p, start], { stroke: pale, width: 1.4, dash: [6, 5], alpha: k });
    g.circle(start, 30, { stroke: pale, width: 1.2, dash: [4, 4], alpha: k }).line([[start, [x - 30, start[1]]], [now, [x - 30, now[1]]]], { stroke: look.ink, width: 0.9, alpha: 0.6 * k }); g.arrow([x, start[1]], [x, now[1]], { stroke: look.ink, thick: 15, alpha: k });
  }
}
/** How far each front wheel is turned from straight ahead. */
function angles(g, look, s, G, at) {
  for (const q of G.wheels.slice(0, 2)) {
    const c = q.p, k = s.ang, far = 720 * smooth(k), dir = (a, r) => at(add(c, [Math.cos(a) * r, Math.sin(a) * r])), base = -Math.atan2(dir(0, 1)[1] - at(c)[1], dir(0, 1)[0] - at(c)[0]);
    g.wedge(at(c), far, -base - q.a, -base, { fill: look.cream, alpha: 0.75 * k }); g.line([at(c), dir(0, far + 90)], { stroke: look.ink, width: 1.3, dash: [7, 5], alpha: k }).line([at(c), dir(q.a, far + 90)], { stroke: look.ink, width: 1.6, alpha: k });
    g.label(`${Math.round(q.a / D)}°`, dir(q.a / 2, 560), { size: 24, anchor: "middle", bold: true, alpha: k });
  }
}
/** Where the outside tire points, and where the car takes it. */
function drift(g, look, s, G, at) {
  const q = G.wheels[1], k = s.scrub, way = Math.atan2(q.p[0] + BASE, -(q.p[1] - G.R)), to = (a, r) => at(add(q.p, [Math.cos(a) * r, Math.sin(a) * r])), L = 470 + 480 * smooth(k);
  g.arrow(to(q.a, 370), to(q.a, L), { stroke: look.cream, thick: 24, alpha: k }).arrow(to(way, 370), to(way, L), { stroke: look.ink, thick: 24, alpha: k });
  g.label("points", to(q.a + 0.07, L + 10), { anchor: "end", size: 16, alpha: k }).label("moves", to(way - 0.05, L + 40), { anchor: "start", size: 16, alpha: k });
}
let shell; const hull = () => (shell ??= (() => { const half = through([[306, 168], [250, 196], [-60, 222], [-500, 262], [-900, 306], [-1250, 338], [-1600, 330], [-2000, 268], [-2400, 158], [-2700, 62], [-2820, 10]], 8); return [...half, ...[...half].reverse().map(([x, y]) => [x, -y])]; })());
/** The body: a cream boat with a pointed tail, a driver in it, and the number of the year of the patent. */
function body(g, look, s, L) {
  const c = look.cream, e = { stroke: look.edge, width: 1.4 }, tone = (col, u, n = 0.5) => { const z = Math.sqrt(1 - u * u * 0.92); return shade(col, clamp((u * L[1] + z * L[2] - 0.7) * n, -0.42, 0.3)); }, across = (col, h, n) => g.linear([0, -h], [0, h], range(9, (i) => [i / 8, tone(col, (i / 4 - 1) * 0.98, n)])), wide = (x) => { const h = hull(); for (let i = 1; i < h.length / 2; i++) if (h[i][0] <= x) { const [a, b] = [h[i - 1], h[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1)); } return 10; };
  // the exhaust runs along the right side
  const pipe = through([[-430, 240], [-520, 330], [-700, 384], [-1200, 400], [-2350, 392]], 8); g.line(pipe, { stroke: look.edge, thick: 60 + 2.6 * g.px }).line(pipe, { stroke: shade(look.steel, -0.2), thick: 60 }).line(pipe.map(([x, y]) => [x, y - 12]), { stroke: shade(look.steel, 0.4), thick: 14 });
  for (const y of [-1, 1]) g.line([[196, y * 180], [226, y * 262]], { stroke: look.edge, thick: 26 }).ellipse([222, y * 284], 58, 66, { fill: g.radial([200, y * 284 - 26], 90, [[0, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), ...e }).ellipse([262, y * 284], 17, 62, { fill: shade(c, 0.2), ...e, width: 1 });
  g.poly(hull(), { fill: across(c, 330) }); g.with({ clip: hull() }, () => {
    g.rect(250, -230, 80, 460, { fill: across(look.brass, 200, 0.8) }).line([[250, -230], [250, 230]], { stroke: look.edge, width: 1.1 });
    g.line([[250, 0], [-880, 0]], { stroke: look.edge, width: 1.1 }).line([[-880, -400], [-880, 400]], { stroke: look.edge, width: 1.1 }).line([[-1690, -400], [-1690, 400]], { stroke: look.edge, width: 0.9, alpha: 0.6 });
    g.line(range(11, (i) => [1, -1].map((y) => [[-180 - i * 52, y * 120], [-206 - i * 52, y * 205]])).flat(), { stroke: shade(c, -0.55), thick: 11, cap: "round" });
    g.line([[-790, -400], [-790, 400]], { stroke: look.edge, thick: 46 + 2 * g.px }).line([[-790, -400], [-790, 400]], { stroke: across(look.tan, 300, 0.7), thick: 46 }).rect(-820, -34, 60, 68, { r: 8, stroke: look.brass, thick: 13 });
    g.line([[-1800, 0], [-2820, 0]], { stroke: look.edge, width: 0.9, alpha: 0.7 });
  }); g.poly(hull(), e);
  g.circle([276, 0], 36, { fill: look.brass, ...e }).circle([268, -9], 13, { fill: shade(look.brass, 0.55) });
  g.circle([-1985, 0], 176, { fill: across(look.enamel, 190, 0.7), stroke: look.edge, width: 1 }).circle([-1985, 0], 160, { stroke: c, thick: 8 }).type("18", [-2055, 0], 200, { fill: c, weight: 700, anchor: "middle", rot: Math.PI / 2 });
  g.circle([-2400, 0], 44, { fill: look.brass, ...e }).line([[-2432, 0], [-2368, 0]], { stroke: look.edge, thick: 9 });
  // cockpit, wind screen, driver
  const pit = through([[-1010, 0], [-1040, -150], [-1180, -232], [-1420, -236], [-1590, -150], [-1625, 0], [-1590, 150], [-1420, 236], [-1180, 232], [-1040, 150]], 8, true); g.poly(pit, { fill: shade(look.tan, -0.62), stroke: look.edge, thick: 44 + 2 * g.px }).poly(pit, { stroke: look.tan, thick: 42 });
  g.poly(through([[-1330, 0], [-1360, -150], [-1500, -170], [-1575, 0], [-1500, 170], [-1360, 150]], 6, true), { fill: shade(look.tan, -0.1), stroke: look.edge, width: 1 });
  const W = [-1120, 0], turn = (s.turn / 40) * 1.15, hand = (a) => [W[0] + 92 * Math.sin(a), W[1] - 158 * Math.cos(a)], jacket = look.enamel;
  g.line([hand(-turn + 0.5), hand(-turn + Math.PI + 0.5)], { stroke: look.steel, thick: 16 }).line([hand(-turn - 0.5), hand(-turn + Math.PI - 0.5)], { stroke: look.steel, thick: 16 }).ellipse(W, 92, 158, { stroke: look.edge, thick: 27 + 2 * g.px }).ellipse(W, 92, 158, { stroke: look.rubber, thick: 26 }).circle(W, 26, { fill: look.brass, stroke: look.edge, width: 1 });
  for (const y of [-1, 1]) { const h = hand(-turn + (y > 0 ? Math.PI : 0)), sh = [-1400, y * 178], el = [(h[0] + sh[0]) / 2 - 36, (h[1] + sh[1]) / 2 + y * 46], arm = through([sh, el, h], 8); g.line(arm, { stroke: look.edge, thick: 92 + 2.4 * g.px, cap: "round" }).line(arm, { stroke: shade(jacket, y < 0 ? 0.08 : -0.14), thick: 92, cap: "round" }).circle(h, 44, { fill: look.tan, stroke: look.edge, width: 1.1 }).line(range(3, (i) => [[h[0] + 6, h[1] - 18 + i * 18], [h[0] + 38, h[1] - 18 + i * 18]]), { stroke: shade(look.tan, -0.5), width: 0.9 }); }
  g.ellipse([-1420, 0], 112, 226, { fill: g.linear([0, -226], [0, 226], [[0, shade(jacket, 0.2)], [0.5, jacket], [1, shade(jacket, -0.35)]]), ...e });
  g.ellipse([-1392, 18], 128, 118, { fill: look.shadow, alpha: 0.5 }).ellipse([-1385, 0], 126, 108, { fill: g.radial([-1425, -44], 190, [[0, shade(look.tan, 0.35)], [0.5, look.tan], [1, shade(look.tan, -0.42)]]), ...e }).line([[-1510, 0], [-1262, 0]], { stroke: shade(look.tan, -0.5), width: 1 }).line([through([[-1500, -40], [-1385, -52], [-1270, -36]], 8), through([[-1500, 40], [-1385, 52], [-1270, 36]], 8)], { stroke: shade(look.tan, -0.5), width: 0.9 });
  g.line(through([[-1360, -106], [-1330, 0], [-1360, 106]], 10), { stroke: look.edge, thick: 24 }); g.poly(through([[-1262, -74], [-1236, -40], [-1246, 0], [-1236, 40], [-1262, 74], [-1290, 50], [-1282, 0], [-1290, -50]], 6, true), { fill: look.brass, stroke: look.edge, width: 1.1 });
  g.poly([...through([[-1060, -196], [-960, -120], [-930, 0], [-960, 120], [-1060, 196]], 8), ...through([[-1068, 178], [-984, 108], [-958, 0], [-984, -108], [-1068, -178]], 8)], { fill: mix(look.steel, look.enamel, 0.25), alpha: 0.85, stroke: look.edge, width: 1 });
}
