// Trail: the line a wheel is steered around lands on the road ahead of the tire, so the tire always follows. A cart wheel first, then a bicycle, then the bicycle from under a glass road.
// The road is z 0. The bicycle's back tire stands at x 0 and its front one at x 1000. The cart wheel stands on the same floor, farther along at x CART.
import { add3, space } from "../../engine/solid.mjs";
import { clamp, lerp, phase, polar, rad, range, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { bar, BIKE, bike, glass, KIND, print, slab, turned, wheelShadow } from "./parts.mjs";

const RB = KIND.bike.R - KIND.bike.sink, CART = 2160, C = { r: 50, off: 42, top: 122 }, T0 = Math.tan(rad(146) / 2), RUN = 330; // cart wheel: radius, how far its hub stands from the pivot; how it points at first; how far it is pushed
const PACE = 620; // the bicycle's speed, in millimeters a second
/** Where the camera looks. On its way to the cart and back it keeps in step with the scale, so there is always something in view. */
const NEAR = 0.25, aim = (s) => { const k = s.cart; if (k < 0.001 || k > 0.999) return [s.fx, s.fy, s.fz]; const to = s.push > 0.5 ? [CART - 160, 30] : [CART - RUN + 6, 88], m = (NEAR ** k - NEAR) / ((1 - NEAR) * (1 - k)); return [to[0] + (s.fx - to[0]) * m, s.fy, to[1] + (s.fz - to[1]) * m]; };
const view = (g, s) => { const o = { yaw: s.yaw, pitch: s.pitch }, e = space(g, o).p(aim(s)); return space(g, { ...o, at: [-e[0], -e[1]] }); };
const blank = { look: { ink: "#000", edge: "#000" } };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => a.map((q) => q / Math.hypot(...a));

/** The front of the bicycle for a steering tube that leans `head` degrees from the road: its line, where that line lands, and any point that turns with the fork. */
function front(head, steer = 0) {
  const h = rad(head), axis = [-Math.cos(h), 0, Math.sin(h)], hub0 = [BIKE.base, 0, RB], foot = add3(hub0, [Math.sin(h), 0, Math.cos(h)], -BIKE.offset);
  const spin = (p) => { const d = add3(p, foot, -1), k = dot(d, axis), per = add3(d, axis, -k), x = cross(axis, per), c = Math.cos(steer), q = Math.sin(steer); return [0, 1, 2].map((i) => foot[i] + axis[i] * k + per[i] * c + x[i] * q); };
  const hub = spin(hub0), A = unit(add3(spin([BIKE.base, 1, RB]), hub, -1)), U = unit([-A[2] * A[0], -A[2] * A[1], 1 - A[2] * A[2]]), touch = add3(hub, U, -RB), at = (k) => add3(foot, axis, k), land = at(-foot[2] / axis[2]);
  return { axis, hub, A, touch, land, at, spin, trail: land[0] - BIKE.base, grip: spin(add3(at(610), [-96, -268, 14])) };
}
/** How the wheel swings after a knock, in slow motion. The tire is pushed sideways by its slip, and that push has the trail as its lever. */
function swing(head, time) {
  const c = front(head).trail / 1000, dt = 0.004; let a = 0, v = 5.4;
  for (let t = 0; t < Math.min(time, 5); t += dt) { v += (-300 * c * (Math.sin(a) + (c * v) / 0.6) - 0.5 * v) * dt; a += v * dt; if (Math.abs(a) > 0.95) { a = Math.sign(a) * 0.95; v = 0; } }
  return a;
}
/** The cart wheel after the cart has been pushed d millimeters. Its track is a tractrix, the curve of anything that is dragged. */
const cartAt = (d, x0 = CART) => { const a = -2 * Math.atan(T0 * Math.exp(-d / C.off)), x = x0 - RUN + d; return { a, x, touch: [x - C.off * Math.cos(a), -C.off * Math.sin(a), 0], rolled: C.off * (Math.log(Math.cosh(d / C.off - Math.log(T0))) - Math.log(Math.cosh(Math.log(T0)))) }; };

/** The floor of the shop: a slab of tiles, 10 centimeters each, that slides in from the right before the cart does. */
const FLOOR = { x: CART - RUN - 136, y: [-150, 850], long: 3300 }, comes = (s) => 3400 * (1 - phase(s.cart, 0.02, 0.44)), rolls = (s) => 2400 * (1 - phase(s.cart, 0.16, 0.66));
function floor(g, f, look, x0) {
  const [y0, y1] = FLOOR.y, x1 = x0 + FLOOR.long, P = (...q) => f.p(q), pale = mix(look.cream, look.ground, 0.42), dark = mix(look.rule, look.ground, 0.4), line = { stroke: look.edge, width: 1.3 };
  g.poly([P(x0, y0, 0), P(x1, y0, 0), P(x1, y1, 0), P(x0, y1, 0)], { fill: pale });
  const tiles = []; for (let i = 0; i * 100 < FLOOR.long; i++) for (let j = 0; j * 100 < y1 - y0; j++) if ((i + j) % 2) tiles.push([P(x0 + i * 100, y0 + j * 100, 0), P(x0 + i * 100 + 100, y0 + j * 100, 0), P(x0 + i * 100 + 100, y0 + j * 100 + 100, 0), P(x0 + i * 100, y0 + j * 100 + 100, 0)]);
  g.poly(tiles, { fill: dark }); const front = [P(x0, y0, 0), P(x1, y0, 0), P(x1, y0, -16), P(x0, y0, -16)], side = [P(x0, y0, 0), P(x0, y1, 0), P(x0, y1, -16), P(x0, y0, -16)];
  if (f.faces([-1, 0, 0])) g.poly(side, { fill: shade(look.rule, 0.12), ...line }); g.poly(front, { fill: shade(look.rule, -0.12), ...line }).line([P(x0, y0, 0), P(x0, y1, 0), P(x1, y1, 0)], line);
}
/** before: how far the cart still has to roll back to its place. after: how far it has been pushed on, out of the picture. Either way the wheel follows. */
function cart(g, s, look) {
  const slide = comes(s), way = rolls(s), after = s.push > 0.5 ? way : 0, before = way - after, d = s.push * RUN + after, x0 = CART + slide, q = cartAt(d, x0), { a, rolled } = q, x = q.x + before, touch = [q.touch[0] + before, q.touch[1], 0], f = view(g, s), h = [Math.cos(a), Math.sin(a), 0], n = [-h[1], h[0], 0];
  floor(g, f, look, FLOOR.x + slide); f.shadow([touch[0] - 14, touch[1] + 12, 0], 62, 40, 0.42);
  f.done();
  if (s.push > 0.004) g.line(range(90, (i) => f.p(cartAt((i / 89) ** 2 * d, x0).touch)), { stroke: look.mark, thick: 7, cap: "round" });
  const w = view(g, s), L = (p) => -w.depth(p), hub = [touch[0], touch[1], C.r], at = [x, 0, 0], turn = (rolled - 0.83 * before) / C.r + 0.9;
  turned(w, { at: hub, axis: n, profile: [[18, -10], [37, -12], [40, -13], [47, -11], [50, -5], [50, 5], [47, 11], [40, 13], [37, 12], [18, 10]], color: look.rubber, colors: [look.cream, look.rubber, look.rubber, look.rubber, look.rubber, look.rubber, look.rubber, look.rubber, look.cream], gloss: 0.15, layer: L(hub), mark: { turn, half: 0.34, bands: [1, 2, 3, 4, 5, 6, 7] } });
  turned(w, { at: hub, axis: n, profile: [[0, -14], [18, -14], [18, 14], [0, 14]], color: look.steel, gloss: 0.4, layer: L(hub) + 0.1 });
  const leg = [[-24, C.top], [24, C.top], [22, 100], [-C.off + 12, C.r - 5], [-C.off, C.r - 12], [-C.off - 12, C.r - 3], [-C.off - 13, C.r + 8]];
  for (const k of [-1, 1]) { const c = add3(add3(at, h, -14), n, k * 19); slab(w, { at: add3(at, n, k * 19), u: h, v: [0, 0, 1], shape: leg, h: 3.5, color: look.steel, gloss: 0.4, layer: L([c[0], c[1], C.r]) }); const q = add3(hub, n, k * 19); bar(w, { from: q, to: add3(q, n, k * 9), r: 7, color: look.brass, layer: L([q[0], q[1], C.r]) + 0.2 }); }
  const top = 4000, Z = (z) => [x, 0, z];
  turned(w, { at: Z(C.top - 2), axis: [0, 0, 1], profile: [[0, 0], [27, 0], [29, 3], [29, 7], [25, 9], [25, 15], [0, 15]], color: look.steel, gloss: 0.45, layer: top });
  w.box({ at: Z(C.top + 13), size: [86, 70, 6], color: look.enamel, layer: top + 1 });
  bar(w, { from: [x - 560, 0, 153], to: [x + 30, 0, 153], r: 9, color: look.steel, gloss: 0.5, layer: top + 3 }); bar(w, { from: [x + 14, 0, 153], to: [x + 14, 700, 153], r: 9, color: look.steel, gloss: 0.5, layer: top + 2 });
  for (const [i, j] of [[-34, -26], [34, -26], [-34, 26], [34, 26]]) turned(w, { at: [x + i, j, C.top + 19], axis: [0, 0, 1], profile: [[5, 0], [5, 4], [0, 4]], color: look.brass, layer: top + 1.5 });
  w.done();
  pivot(g, look, w.p(Z(lerp(C.top, 214, s.line))), w.p(Z(lerp(C.top, 0, s.line))), s.line, w, Z(0), 5);
}
/** The track of the tire on the glass, sliding back as the bicycle rolls. It runs straight on, whichever way the wheel points. */
function track(w, look, { touch, A }, roll, k) {
  if (k <= 0) return; const l = Math.hypot(A[0], A[1]), tx = touch[0] - (46 * A[1]) / l, ty = touch[1] + (46 * A[0]) / l, x1 = tx, y = (x) => ty * Math.exp((x - tx) / 700), step = 46; // it leaves the tire at the back end of its print
  w.paint([tx, 0, 0], () => { for (let i = 0; i < 46; i++) { const e = tx - (roll % step) - i * step + step, a = e - step + 7, b = Math.min(e, x1); if (b - a < 1) continue; w.g.poly([w.p([a, y(a) - 8, 0]), w.p([b, y(b) - 8, 0]), w.p([b, y(b) + 8, 0]), w.p([a, y(a) + 8, 0])], { fill: look.mark, alpha: 0.62 * k * clamp((a + 1000) / 700) }); } }, { layer: 2.9e5 });
}
/** The steering line, and the spot where it lands. */
function pivot(g, look, a, b, k, w, land, thick) {
  if (k < 0.004) return; const t = Math.max(thick, 2.6 * g.px), edge = 2.2 * g.px, up = [a[0] - t * 0.22, a[1]], low = [b[0] - t * 0.22, b[1]];
  g.line([a, b], { stroke: look.edge, thick: t + edge, cap: "round" }).line([a, b], { stroke: look.brass, thick: t, cap: "round" }).line([up, low], { stroke: shade(look.brass, 0.5), thick: t * 0.24, cap: "butt" });
  const r = thick * 2.3 * phase(k, 0.8, 1); if (r > 0.1) for (const [q, fill] of [[r, look.cream], [r * 0.5, look.ink]]) g.poly(range(30, (i) => w.p(add3(land, [q * Math.cos((i / 30) * TAU), q * Math.sin((i / 30) * TAU), 0]))), { fill, stroke: look.ink, width: 1.4 });
}

function draw(g, s, env) {
  const { look, view: V } = env, cx = FLOOR.x + comes(s), w0 = view(g, s), under = s.pitch < 0, roll = (env.t ?? 0) * PACE, knock = env.since.knock < Infinity ? swing(s.head, env.since.knock) : s.steer, F = front(s.head, knock);
  const sees = (pts) => { const q = pts.map(w0.p), x = q.map((p) => p[0]), y = q.map((p) => p[1]); return Math.max(...x) > V[0] && Math.min(...x) < V[2] && Math.max(...y) > V[1] && Math.min(...y) < V[3]; }, block = (x0, x1, y0, y1, z) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [[x, y, 0], [x, y, z]]));
  const bikeOn = sees(block(-420, 1480, -330, 700, 1100)), cartOn = s.cart > 0.02 && sees(block(cx - 40, cx + FLOOR.long, ...FLOOR.y, 0));
  if (bikeOn) { // the painted line at the side of the road, sliding back as the bicycle rolls
    for (let i = -6; i < 5; i++) { const x0 = i * 760 - (roll % 760), a = clamp(x0, -4500, 1430), b = clamp(x0 + 420, -4500, 1430); if (b - a > 1 && !under) g.poly([[a, 210], [b, 210], [b, 300], [a, 300]].map(([x, y]) => w0.p([x, y, 0])), { fill: look.cream, alpha: 0.85 }); }
    const w = view(g, s); if (under) glass(w, look, { x: [-900, 1900], y: [-520, 420], strength: phase(-s.pitch, 0, 16) });
    print(w, look, { at: [F.touch[0], F.touch[1]], dir: Math.atan2(-F.A[0], F.A[1]), kind: "bike", layer: under ? 3e5 : undefined });
    if (under) print(w, look, { at: [0, 0], dir: 0, kind: "bike", layer: 3e5 }), track(w, look, F, roll, phase(-s.pitch, 2, 24));
    // the shared bicycle, with its steering tube set to our angle for the length of this one call
    const own = BIKE.head; BIKE.head = rad(s.head); try { bike(w, look, { steer: knock, turn: roll / KIND.bike.roll + 0.4, shadow: !under }); } finally { BIKE.head = own; }
    w.done();
    const hi = F.at(720), lo = F.land, top = lerp(520, 720, s.line); pivot(g, look, w.p(F.at(top)), w.p([0, 1, 2].map((i) => lerp(F.at(top)[i], lo[i], s.line))), s.line, w, lo, 8);
    if (s.force > 0.01 && Math.abs(knock) > 0.01) { const long = 360 * Math.sin(knock) * s.force, side = unit([F.A[0], F.A[1], 0]), a = F.touch, b = add3(a, side, long); g.arrow(w.p(a), w.p(b), { stroke: look.ink, thick: 10, head: 32 }); }
    const bend = phase(s.back, 0.3, 1), seen = clamp(bend * 2.5); if (bend > 0.01 && knock > 0.02) { const r = 215, a1 = knock, pts = range(24, (i) => { const a = a1 - (i / 23) * a1 * bend; return w.p([lo[0] + r * Math.cos(a), r * Math.sin(a), 0]); }); g.line(pts.slice(0, -2), { stroke: look.ink, thick: 6, cap: "round", alpha: seen }).arrow(pts.at(-5), pts.at(-1), { stroke: look.ink, thick: 6, head: 22 * seen, alpha: seen }); }
    if (s.dim > 0.01) { const y = -70, z = 0, a = w.p([BIKE.base, y, z]), b = w.p([lo[0], y, z]), mm = Math.round(F.trail), d = { stroke: look.ink, width: 1.6, alpha: s.dim }; g.line([[w.p([BIKE.base, -14, 0]), w.p([BIKE.base, y - 14, 0])], [w.p([lo[0], -14, 0]), w.p([lo[0], y - 14, 0])]], { ...d, width: 1 }); g.line([a, b], { ...d, width: 3 }); g.label(`${mm < 0 ? "−" : ""}${Math.abs(mm)} mm`, [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + g.px * 27], { size: 19, bold: true, anchor: "middle", alpha: s.dim }); }
  }
  if (cartOn) cart(g, s, look);
}

const box = (w, h, x = 0, y = 0) => [x - w / 2, y - h / 2, w, h], BIKES = [0, 0, 0.7, 1];
export default {
  ask: "Why does the front wheel of a rolling bike straighten itself?",
  live: true, still: 0.35,
  opening: { yaw: -20, pitch: 9, fx: 960, fy: 0, fz: 440, head: 73, steer: 0, line: 1, cart: 0, push: 0, dim: 0, force: 0, back: 0 },
  frame: box(1000, 1000), tall: box(760, 1100),
  title: { set: { fx: 900, fz: 470 }, at: "tr", frame: box(880, 1010, 72), tall: box(770, 1200, -8), room: [0, 0.06, 0.72, 1], tallRoom: [0, 0.27, 1, 1.02] },
  beats: [
    { say: "A shopping cart wheel hangs from a pivot, marked here with a brass rod. The wheel touches the floor off to one side of it.", at: "l", set: { yaw: -34, pitch: 26, fx: CART - RUN + 6, fz: 88, cart: 1 }, frame: box(230, 220), tall: box(210, 300), room: [0.34, 0, 1, 1] },
    { say: "Push the cart, and the floor drags the wheel around until it follows behind the pivot, like a flag behind its pole. The red line is the track it leaves.", at: "bl", set: { yaw: -30, pitch: 50, fx: CART - 160, fz: 30, cart: 1, push: 1 }, frame: box(410, 262), tall: box(350, 480, 14, -6) },
    { say: "A bicycle steers around a pivot too. The fork turns inside the tube at the front of the frame, and that tube leans back.", at: "tl", set: { yaw: -8, pitch: 7, fx: 520, fz: 520, line: 0.34, push: 1 }, frame: box(1800, 1130), tall: box(1130, 1560, 262) },
    { say: "Follow the tube's line down. It lands on the road ahead of the place where the tire touches. That gap is the trail, here 56 millimeters, about three fingers wide.", at: "bl", set: { yaw: -14, pitch: 13, fx: 1010, fz: 66, dim: 1 }, frame: box(400, 240), tall: box(262, 330, 0, -44) },
    { say: "Now look up through a glass road. A bump has knocked the wheel to one side, but the bike still rolls straight ahead.", at: "r", set: { yaw: -22, pitch: -42, fx: 1000, fy: 0, fz: 230, steer: 0.42 }, frame: box(760, 700, 40), tall: box(590, 780, 0, -60), room: BIKES },
    { say: "The tire is dragged along at a slant to its own red track, so the road pushes it sideways. That push lands behind the brass rod and swings the wheel back.", at: "br", set: { yaw: -22, pitch: -62, fx: 1000, fy: 20, fz: 60, steer: 0.36, force: 1, back: 1 }, frame: box(440, 400), tall: box(400, 530, 0, -40), room: [0, 0, 0.8, 0.94] },
    { say: "Straight again, and the push is gone.", size: "l", at: "br", set: { yaw: -22, pitch: -52, fx: 960, fy: 20, fz: 150 }, frame: box(560, 480), tall: box(480, 640, 0, -40), room: [0, 0, 0.8, 0.9] },
    { say: "Lean the tube farther back and the trail grows. The farther the tire follows behind the rod, the harder the road's push turns it straight again.", at: "r", set: { yaw: -12, pitch: 8, fx: 880, fz: 440, head: 62, dim: 1 }, frame: box(1000, 1060), tall: box(820, 1200), room: [0, 0.08, 0.7, 1] },
  ],
  play: { say: "Knock the wheel, and in slow motion it swings back. Then push the handlebar forward and knock again, until you find a lean where it stays knocked.", at: "r", set: { yaw: -26, pitch: 12, fx: 880, fz: 440, head: 70, dim: 1 }, frame: box(960, 1100), tall: box(820, 1220), room: [0, 0.09, 0.7, 1] },
  handles: [{ key: "head", min: 60, max: 88, label: "Lean of the steering tube, in degrees from the road", value: (s) => { const mm = Math.round(front(s.head).trail); return `The tube leans back ${Math.round(90 - s.head)} degrees. The tire touches the road ${Math.abs(mm)} millimeters ${mm < 0 ? "ahead of" : "behind"} its line`; }, from: 9, keeps: true, at: (s, env) => view(blank, s).p(front(s.head, env?.since?.knock < Infinity ? swing(s.head, env.since.knock) : s.steer).grip) }],
  buttons: [{ name: "knock", label: "Knock the wheel", from: 9, lasts: 5, set: {}, says: (s) => { const a = Math.abs(swing(s.head, 5)); return a < 0.08 ? "The wheel has swung back and points straight ahead" : a > 0.5 ? "The wheel has swung all the way to the side and stays there" : "The wheel is still slowly on its way back"; } }],
  thumb: 0, strip: [2, 4, 6, 8],
  draw,
  notes: {
    answer: "The fork turns around a tube that leans back, and the line of that tube meets the road ahead of the tire. The gap is called trail. When the wheel is knocked to one side, the road pushes the tire sideways behind that line, and the push swings the wheel back until it points where the bike is going.",
    meet: [
      ["Shopping carts", "Pull a cart backward and its front wheels swing around to trail the other way. A wheel that flutters from side to side is swinging past straight, over and over."],
      ["Cars", "The front wheels steer around lines that lean back too. That is a large part of why the steering wheel turns back by itself after a corner."],
      ["Motorcycles", "Most have around 100 millimeters of trail, nearly twice as much as a road bicycle, to stay calm at speed."],
      ["Strollers", "The front wheels swing on upright pivots like a cart's. Run only with a stroller made for running, and only when its front wheel is fixed or locked straight."],
    ],
    number: ["56 mm", "The trail of this bicycle as it was built. Its steering tube leans back 17 degrees, and the fork carries the wheel 45 millimeters forward."],
    wrong: ["A bike runs straight only because its spinning wheels act as gyroscopes.", "They do help. But in 2011 engineers built a test bike with extra disks that spun backward and canceled this. Its front tire also touched the road a little ahead of the steering line, the opposite of trail. It still balanced by itself, by steering into its falls. Where a bike carries its weight matters too."],
    about: { name: "Bicycle and motorcycle geometry", wiki: "https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_geometry" }, see: ["wheels/countersteering", "motion/gyroscope", "mechanics/leverage"],
  },
};
