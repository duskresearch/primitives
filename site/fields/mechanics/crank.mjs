import { TAU, add, angle, clamp, dist, lerp, mod, part, polar, range, smoother, sub, through, turn, unit, perp } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { push, pushOn, rope, spot } from "./parts.mjs";

// Two legs on a unicycle, on a tightrope. Page coordinates: x to the right, y down, the hub at 0, 0. One unit is 1.5 mm.
// The thigh and the shin have fixed lengths, the hip stays where it is, and the pedal goes around, so the knee has only one place to be.
// The rider's weight pushes straight down on the pedal in front. The part of it that turns the wheel is weight times (how far out the pedal is / length of the arm).
const ARM = 100, R = 196, BONE = 285, HIP = [-46, -554], F = 44, NEAR = -94, SPIN = 1.7, OFF = -1.2, ROPE = 10, PITCH = (TAU * R) / 56;

const foot = (a, q = [0, 0]) => add(polar(ARM, a), turn(q, 0.2 + 0.1 * Math.sin(a)));
/** Hip, knee and ankle for a pedal at angle a. */
export function joints(a) {
  const ankle = foot(a, [-66, -86]), d = dist(HIP, ankle), u = unit(sub(ankle, HIP)), out = Math.sqrt(Math.max(0, BONE * BONE - (d * d) / 4));
  return { ankle, knee: add(add(HIP, u, d / 2), [u[1], -u[0]], out), stretch: d / (2 * BONE) };
}
/** A line through corners, each corner rounded with its own radius. Gives points with the distance walked and the direction to the left. */
function limb(corners, radii) {
  const pts = [corners[0]];
  for (let i = 1; i < corners.length - 1; i++) {
    const [p, c, n] = [corners[i - 1], corners[i], corners[i + 1]], u = unit(sub(p, c)), v = unit(sub(n, c)), half = Math.acos(clamp(u[0] * v[0] + u[1] * v[1], -1, 1)) / 2, t = Math.min(radii[i - 1] / Math.tan(half), 130), a = add(c, u, t), b = add(c, v, t);
    for (let k = 0; k <= 12; k++) { const q = k / 12; pts.push([lerp(lerp(a[0], c[0], q), lerp(c[0], b[0], q), q), lerp(lerp(a[1], c[1], q), lerp(c[1], b[1], q), q)]); }
  }
  pts.push(corners.at(-1)); const fine = pts.flatMap((p, i) => (i ? range(Math.max(1, Math.round(dist(pts[i - 1], p) / 9)), (k, n = Math.max(1, Math.round(dist(pts[i - 1], p) / 9))) => [lerp(pts[i - 1][0], p[0], (k + 1) / n), lerp(pts[i - 1][1], p[1], (k + 1) / n)]) : [p]));
  let s = 0; return fine.map((p, i) => { if (i) s += dist(fine[i - 1], p); return { p, s, n: perp(unit(sub(fine[Math.min(fine.length - 1, i + 2)], fine[Math.max(0, i - 2)]))) }; });
}
const SHOE = through([[-101, -14], [-108, -44], [-100, -86], [-70, -98], [-44, -88], [-26, -66], [4, -52], [38, -44], [55, -26], [52, -12]], 6), LACES = [[[-37, -75], [-25, -56]], [[-25, -65], [-13, -47]], [[-12, -58], [-1, -41]]];
/** A leg, flat on its own plane: shoe, sock, striped trousers. Everything follows one line from the waist to the ankle. */
function leg(w, look, a, y, layer, dim, on) {
  if (on < 0.01) return; // off: the feet lift from the pedals and leave through the top of the page
  const { g } = w, { knee, ankle } = joints(a), tone = (c, k = 0) => shade(c, k - dim), walk = limb([[HIP[0] - 6, -1500], HIP, knee, ankle], [100, 56]), total = walk.at(-1).s, hip = total - 2 * BONE, line = { stroke: look.edge, width: 1.5 };
  const wide = (s) => { const u = clamp((s - hip) / BONE), v = clamp((s - hip - BONE) / BONE); return v > 0 ? lerp(50, 37, smoother(v / 0.72)) : lerp(88, 50, smoother(u)); };
  const strip = (s0, s1, v0, v1, f = wide) => { const q = walk.filter((c) => c.s >= s0 && c.s <= s1); return [...q.map((c) => add(c.p, c.n, v0 * f(c.s))), ...q.map((c) => add(c.p, c.n, v1 * f(c.s))).reverse()]; };
  const hem = hip + BONE * 1.76, waist = hip - 96, thin = (s) => lerp(21, 17, part(s, hem, total));
  w.decal([0, y, 820 * (1 - on)], [1, 0, 0], [0, 0, -1], () => {
    g.poly(strip(hem - 30, total + 9, -1, 1, thin), { fill: tone(look.skin), ...line }).poly(strip(hem + 34, total + 9, -1.12, 1.12, thin), { fill: tone(look.bronze), ...line });
    const at = (q) => foot(a, q); g.poly(SHOE.map(at), { fill: tone(look.wood, -0.1), ...line }).poly([[-104, -19], [54, -19], [54, -8], [-66, -8], [-70, 4], [-103, 4]].map(at), { fill: shade(look.edge, 0.12), ...line });
    g.line(LACES.map((l) => l.map(at)), { stroke: look.cream, width: 2.4 }).line(through([[-44, -88], [-52, -60], [-32, -40], [4, -34], [40, -30]].map(at), 6), { stroke: look.edge, width: 1.1, alpha: 0.7 });
    g.poly(strip(0, hem, -1, 1), { fill: tone(look.cream), ...line });
    for (let i = 0; i < 4; i++) g.poly(strip(waist, hem, -0.86 + i * 0.5, -0.61 + i * 0.5), { fill: tone(look.iron) });
    g.poly(strip(0, waist, -1.04, 1.04), { fill: tone(look.wood), ...line });
    g.poly(strip(waist, hem, 0.42, 1), { fill: look.edge, alpha: 0.2 }).poly(strip(waist, hem, -1, 1), { ...line });
    const back = walk.reduce((m, c) => (Math.abs(c.s - hip - BONE) < Math.abs(m.s - hip - BONE) ? c : m)), bend = part(1 - joints(a).stretch, 0.04, 0.3); // folds behind a bent knee
    g.line([[-40, 0.5], [6, 0.34], [44, 0.56]].map(([k, deep]) => { const c = walk.reduce((m, q) => (Math.abs(q.s - back.s - k) < Math.abs(m.s - back.s - k) ? q : m)), q = (u, v) => add(add(c.p, c.n, u * wide(c.s)), perp(c.n), v); return through([q(0.97, 0), q((0.97 + deep) / 2, 5), q(deep, 1)], 6); }), { stroke: look.edge, width: 1.2, cap: "round", alpha: 0.6 * bend });
    g.poly(strip(hem - 13, hem + 5, -1.09, 1.09), { fill: tone(look.cream, -0.06), ...line });
  }, { layer });
}
/** One arm with its pedal. */
function arm(w, look, a, y, layer, side) {
  const shape = [...range(17, (i) => polar(27, a + Math.PI / 2 + (Math.PI * i) / 16)), ...range(13, (i) => polar(17, a - Math.PI / 2 + (Math.PI * i) / 12, polar(ARM, a)))], [px, , pz] = spot([0, 0, 0], ARM, a), tilt = 0.2 + 0.1 * Math.sin(a), rect = [[-36, -8], [36, -8], [36, 9], [-36, 9]].map((q) => turn(q, tilt)), y0 = side < 0 ? y - 64 : y + 14;
  const pedal = () => w.extrude({ at: [px, y0, pz], axis: "y", shape: rect, h: 64, color: look.wood, layer: layer + (side < 0 ? 0.2 : -0.2) });
  if (side > 0) pedal(); w.extrude({ at: [0, y, 0], axis: "y", shape, h: 14, smooth: true, color: look.iron, layer }).cylinder({ at: [0, y - 5, 0], axis: "y", r: 13, h: 5, n: 32, color: look.steel, layer: layer + 0.05 }).cylinder({ at: [px, y - 4, pz], axis: "y", r: 8, h: 4, n: 24, color: look.steel, layer: layer + 0.05 }); if (side < 0) pedal();
}
function wheel(w, look, a) {
  const { g } = w, tire = shade(look.iron, -0.45);
  w.cylinder({ at: [0, -15, 0], axis: "y", r: R, inner: R - 24, h: 30, n: 120, color: tire, layer: -1 }).cylinder({ at: [0, -11, 0], axis: "y", r: R - 23, inner: R - 34, h: 22, n: 120, color: look.cream, layer: -0.9 });
  for (const e of [1, -1]) w.decal([0, e * 9, 0], [1, 0, 0], [0, 0, -1], () => { const s = range(18, (i) => { const b = a + ((i + (e > 0 ? 0.5 : 0)) * TAU) / 18, lean = i % 2 ? 1.25 : -1.25; return [polar(20, b + lean), polar(R - 34, b)]; }); g.line(s, { stroke: look.edge, thick: 4.4 }).line(s, { stroke: look.steel, thick: 2.6 }); }, { layer: -0.8 - e * 0.05 });
  w.cylinder({ at: [0, -40, 0], axis: "y", r: 22, h: 80, n: 40, color: look.steel, layer: -0.7 });
}
/** The frame: two flat blades from the hub to a crown over the tire, a post, and the saddle. */
function frame(w, look, e) {
  const top = -R - 34, blade = [[-13, 12], [-9, top], [9, top], [13, 12], [0, 20]];
  w.extrude({ at: [0, e * 33 - 5, 0], axis: "y", shape: blade, h: 10, color: look.steel, layer: e < 0 ? 0 : -2 });
  if (e < 0) w.box({ at: [0, 0, R + 12], size: [34, 78, 22], color: look.steel, layer: 0.1 }).cylinder({ at: [0, 0, R + 34], r: 13, h: 200, n: 28, color: look.steel, layer: 0.05 }).extrude({ at: [0, -34, 0], axis: "y", shape: through([[-150, -470], [-120, -486], [-60, -474], [0, -476], [44, -484], [58, -470], [40, -450], [-20, -440], [-110, -436], [-146, -450]], 5, true), h: 68, smooth: true, color: look.wood, layer: 0.2 });
}

/** The angle of the near pedal. Live, it goes around. Held, it points where the page wants it. Mixing the two directions never jumps. */
function heading(s, env) { const b = SPIN * env.t + OFF + s.off, h = s.hold; if (h > 0.999) return s.turn; if (h < 0.001) return b; return Math.atan2(lerp(Math.sin(b), Math.sin(s.turn), h), lerp(Math.cos(b), Math.cos(s.turn), h)); }
const lookAt = (g, s) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
/** The share of the push that turns the wheel, painted down the right side from angle a0 to a1: as wide as the push where the pedal is far out, nothing at the top and bottom. */
const crescent = (a1, a0 = -Math.PI / 2, n = 60) => { const p = range(n + 1, (i) => { const a = lerp(a0, a1, i / n), h = (F * Math.max(0, Math.cos(a))) / 2; return [polar(ARM + h, a), polar(ARM - h, a)]; }); return [...p.map((q) => q[0]), ...p.map((q) => q[1]).reverse()]; };

export default {
  ask: "How can a foot that only pushes down make a wheel go around?",
  live: true, still: 0.5, thumb: 4, strip: [0, 2, 3, 5],
  opening: { yaw: 18, pitch: 7, legs: 1, off: 0, hold: 0, turn: 0, trace: 0, down: 0, share: 0, reach: 0, whole: 0, trail: 0 },
  frame: [-330, -560, 760, 800], tall: [-230, -500, 440, 740],
  title: { room: [0.3, 0, 1, 1], frame: [-330, -572, 640, 780], tallRoom: [0, 0, 1, 0.76], tall: [-215, -480, 430, 712] },
  beats: [
    { say: "The knees go up and down. The feet go around. What turns one into the other is a crank, an arm that sticks out sideways from the hub, the middle of the wheel.", at: "l", room: [0.3, 0, 1, 1], set: { trace: 1, off: -1.69 }, frame: [-330, -490, 700, 720], tallRoom: [0, 0, 1, 0.8], tall: [-205, -480, 410, 712] },
    { say: "Your weight pushes straight down on the pedal. With the arm straight out to the side, all of that push turns the wheel.", at: "l", room: [0.42, 0, 1, 1], set: { hold: 1, turn: 0, down: 1 }, frame: [-195, -205, 420, 425], tallRoom: [0, 0.06, 1, 0.82], tall: [-150, -308, 330, 540] },
    { say: "With the arm straight up, the same push only squeezes the hub.", size: "l", at: "r", room: [0, 0, 0.6, 1], set: { hold: 1, turn: -Math.PI / 2, down: 1 }, frame: [-200, -270, 400, 370], tallRoom: [0, 0.06, 1, 0.82], tall: [-180, -340, 350, 572] },
    { say: "What counts is how far out to the side the pedal is. As it swings out, more of the push turns the wheel. As it swings back in, less does.", at: "r", room: [0.02, 0, 0.62, 1], set: { legs: 0, off: 1.15, share: 1, reach: 1 }, frame: [-205, -225, 410, 460], tallRoom: [0, 0.06, 1, 0.82], tall: [-160, -292, 320, 524] },
    { say: "On the way down the turning push grows, then shrinks. It is strongest at the side, and gone at the top and bottom.", at: "r", room: [0, 0, 0.64, 1], set: { legs: 0, off: 0.9, whole: 1 }, frame: [-107, -150, 307, 300], tallRoom: [0, 0.06, 1, 0.83], tall: [-150, -268, 300, 500] },
    { say: "The rolling wheel carries one leg past the bottom, and the other takes over.\nEach arm keeps its pedal the same distance from the hub, so the only way down is around.", at: "l", room: [0, 0, 1, 1], set: { trail: 1 }, frame: [-1040, -560, 1340, 800], tallRoom: [0, 0.02, 1, 0.79], tall: [-300, -560, 480, 792] },
  ],
  play: { say: "Drag the pedal around and find the two places where your push turns nothing. The red trail on the rope pinches shut there.", at: "l", set: { hold: 1, turn: -0.6, share: 1, reach: 1, trail: 1 }, frame: [-300, -330, 560, 580], tallRoom: [0, 0.06, 1, 0.82], tall: [-215, -468, 430, 700] },
  handles: [{ key: "turn", min: -30, max: 30, label: "Turn of the pedal", from: 7, value: (s) => { const up = Math.round((Math.asin(-Math.sin(Math.cos(s.turn) > 0 ? s.turn : s.turn + Math.PI)) * 360) / TAU); return `The arm in front points ${Math.abs(up)} degrees ${up < 0 ? "below" : "above"} level, and ${Math.round(100 * Math.abs(Math.cos(s.turn)))} percent of the push turns the wheel`; }, at: (s) => { const [x, y] = polar(ARM, s.turn); return lookAt(null, s).p([x, -118, -y]); },
    drag: (p, s) => { const w = lookAt(null, s), o = w.p([0, -118, 0]), u = sub(w.p([1, -118, 0]), o), v = sub(w.p([0, -118, -1]), o), q = sub(p, o), k = u[0] * v[1] - u[1] * v[0], a = Math.atan2((q[1] * u[0] - q[0] * u[1]) / k, (q[0] * v[1] - q[1] * v[0]) / k); return s.turn + mod(a - s.turn + Math.PI, TAU) - Math.PI; } }],
  draw(g, s, env) {
    const { look } = env, w = lookAt(g, s), down = part(s.down, 0.52, 1), share = part(s.share, 0.52, 1); // one red shape has gone before the next one comes
    const a = heading(s, env), far = a + Math.PI, front = -78, out = Math.cos(a);
    leg(w, look, far, -NEAR, -5, 0.24, s.legs); arm(w, look, far, 46, -4, 1); wheel(w, look, a); frame(w, look, 1); frame(w, look, -1);
    // The rope slides back as the wheel rolls along it. One turn of the wheel is a whole number of twists, so the marks never jump.
    const slide = mod(R * a, 2 * PITCH), n = 340; rope(w, look, range(n, (i) => [(i - n / 2) * PITCH - slide, 0, -R - ROPE - 1]), { r: ROPE, twist: 2, layer: -6 });
    arm(w, look, a, -62, 1, -1); leg(w, look, a, NEAR, 2, 0, s.legs);
    const flat = (y, layer, draw) => w.decal([0, y, 0], [1, 0, 0], [0, 0, -1], draw, { layer }), ink = { stroke: look.edge, width: 1.3, dash: [5, 4] };
    if (s.trace > 0.01) flat(front, 3, () => { const o = { stroke: look.edge, width: 2.6, dash: [1, 6], cap: "round", alpha: clamp(s.trace * 4) }, run = (n, f) => range(n + 1, (i) => f(a - (i / n) * TAU * s.trace)); g.line([run(90, (q) => polar(ARM, q)), run(40, (q) => joints(q).knee)], o); const k = joints(a).knee; for (const p of [k, polar(ARM, a)]) g.circle(p, 9 * clamp(s.trace * 2), { fill: look.cream, stroke: look.edge, width: 1.6 }); });
    if (down > 0.01) { const p = polar(ARM, a), up = Math.max(0, -Math.sin(a)), at = lerp(12, 0, up); pushOn(w, look, [0, front, 0], { from: add(p, [0, at]), to: add(p, [0, lerp(at, lerp(128, ARM - 6, up), down)]), width: F, layer: 4 }); } // it grows out from under the foot
    if (s.reach > 0.01) flat(out > 0 ? front : 60, out > 0 ? 1.5 : -3, () => { const [x, y] = polar(ARM, out > 0 ? a : far), al = part(Math.abs(out), 0.02, 0.12), k = x * s.reach; g.line([[x, y * (1 - s.reach)], [x, y]], { ...ink, alpha: al }).poly([[0, -5], [k, -5], [k, 5], [0, 5]], { fill: look.cream, stroke: look.edge, width: 1.3, alpha: al }); });
    if (share > 0.01) { const b = out > 0 ? a : far; pushOn(w, look, [0, out > 0 ? front : 60, 0], { at: [0, 0], r: ARM, a0: b + 0.16, a1: b + 0.16 + 0.9 * share, width: F * Math.abs(out), layer: out > 0 ? 5 : -3 }); }
    if (s.whole > 0.01) flat(front, 4, () => { const d = mod(a + Math.PI / 2, TAU), q = Math.PI / 2, end = lerp(-q, q, part(s.whole, 0.4, 1)), full = crescent(end), from = lerp(-q, q, part(d, 3.4, 6)), to = Math.min(end, d - q, q); // painted down behind the pedal. While the pedal comes back up, it drains away at the bottom
      g.poly(full, { fill: look.push, alpha: 0.3 }).poly(full, ink); if (to > from + 0.01) g.poly(crescent(to, from), { fill: look.push, stroke: look.edge, width: 1.3 }); });
    if (s.trail > 0.01) w.decal([0, -ROPE, -R - 1], [1, 0, 0], [0, 0, -1], () => { const k = (F * ARM) / R, q = range(300, (i) => { const x = -i * 6 * s.trail; return [x, k * Math.abs(Math.cos(a + x / R))]; }); g.poly([...q.map(([x, h]) => [x, -h]), ...q.map(([x]) => [x, 0]).reverse()], { fill: look.push, stroke: look.edge, width: 1.3 }); }, { layer: -5.5 }); // laid out behind the wheel
    w.done();
  },
  notes: {
    answer: "The pedal sits on an arm that sticks out to one side of the wheel's middle. Push down out there and the wheel has to turn. At the top and bottom of the circle the push does nothing. The rolling wheel carries the pedals past, and a second arm, pointing the other way, takes over.",
    meet: [
      ["Car engines", "Pistons go up and down. A bent shaft called the crankshaft turns that into spinning, and the spinning drives the wheels."],
      ["Fishing reels", "A small handle on an arm lets your hand wind in the line with a round, steady motion."],
      ["Steam trains", "On most, the cranks on the two sides are set a quarter turn apart. One side always has push to give when the other has none."],
      ["Old sewing machines", "Your feet rock a flat pedal. A rod and a crank turn the rocking into a spinning wheel."],
    ],
    number: ["64%", "Push down evenly from the top of the circle to the bottom, and on average this share of your push turns the wheel. At the side it is all of it. At the top and bottom it is none."],
    wrong: ["To start, push hard on the highest pedal.", "With the arm straight up, even your whole weight only squeezes the hub. Set one pedal a little forward of the top first. Then your push has something to turn."],
    about: { name: "Crank (mechanism)", wiki: "https://en.wikipedia.org/wiki/Crank_(mechanism)" }, see: ["mechanics/leverage", "mechanics/cam", "wheels/four-stroke-cycle"],
  },
};
