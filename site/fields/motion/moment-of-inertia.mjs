// Two ramps, one above the other, hung on the wall. Everything rolls without slipping: a = g sin(slope) / (1 + b), where b says how far out the weight sits.
// Lengths are centimeters. A place on a ramp is d, the distance rolled from the start.
import { TAU, add, clamp, lerp, part, phase, polar, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { G, R, ball, beam, beamShape, cast, marble, print, rolled, screw } from "./parts.mjs";

const L = 24, LEAN = [0.36, -0.24], LONG = 3.5, INNER = 1.57, BIG = 2.4, FLASH = 0.05, SLOW = 7.5, N = 18;
const SOLID = 0.4, RING = (1 + (INNER / R) ** 2) / 2; // 0.9 for this ring: 56 g of brass, as heavy as the glass marble
const LIGHT = 0.12, SLUG = 0.36, wheelB = (rho) => LIGHT * 0.86 + (1 - LIGHT) * ((rho / R) ** 2 + ((SLUG / R) ** 2) / 2); // a light wooden rim and four brass weights
const cut = (i) => Math.sqrt(1 - (1 - (i + 0.5) / N) ** (2 / 3)); // equal weights of a solid ball, by how far they are from the line it turns on
const SEEDS = range(N, (i) => ({ r: cut(i) * (R - 0.16), a: i * 2.39996 })), HOOP = range(N, (i) => ({ r: (R + INNER) / 2, a: (i / N) * TAU }));

const place = (s, env) => { const th = rad(env.tall ? 34 : 20), k = clamp(s.gap); const long = lerp(L, env.tall ? 11 : 14, clamp(s.short)); return { th, long, u: [Math.cos(th), Math.sin(th)], n: [Math.sin(th), -Math.cos(th)], gap: env.tall ? lerp(lerp(6.2, 21.5, Math.sqrt(k)), 7.8, clamp(s.short)) : lerp(5.7, 13.5, k), h: long * Math.sin(th) }; }; // the last race is shorter, so the weights are big enough to take hold of
const speed = (p, b) => (G * Math.sin(p.th)) / (1 + b), when = (p, b) => Math.sqrt((2 * p.long) / speed(p, b)), gone = (p, b, t) => (speed(p, b) * t * t) / 2;
/** Seconds since the start. A button run is seven and a half times slower than life and stops on the photo finish. */
const clock = (s, env, p) => { const go = env.since?.go ?? Infinity; return go < 1e6 ? Math.min(go / SLOW, when(p, Math.min(SOLID, wheelB(s.rho)))) : s.run * when(p, SOLID); };
const center = (p, lane, d, r) => add([p.u[0] * d, p.u[1] * d + lane * p.gap], p.n, r);
const front = (c) => add(c, LEAN, -LONG / 2);
const slug = (c, turn, rho, i) => polar(rho, turn - Math.PI / 4 + (i * Math.PI) / 2, c);

export default {
  ask: "Same weight, same size, same ramp. Why does the marble beat the ring?",
  opening: { run: 0, gap: 0.15, steel: 0, wheel: 0, open: 0, swing: 0, even: 0, strip: 0, short: 0, rho: 0.55 },
  frame: [-4, -5, 33, 23], tall: [-3, -5, 27, 32],
  title: { set: { run: 1, gap: 0.04 }, frame: [4, 1.1, 25, 18.9], tall: [-0.5, -3, 25, 28.5], room: [0.16, 0, 1, 0.98], at: "bl" },
  beats: [
    { say: "A peg holds a glass marble on one ramp and a brass ring on the other. They are equally wide and equally heavy.", at: "tr", set: { gap: 0 }, frame: [-5, -4.4, 12, 12.6], tall: [-4, -4.6, 9.6, 12.6] },
    { say: "Pull the pegs,\nand the marble wins.", size: "l", at: "bl", set: { run: 1 }, frame: [-3, -5.2, 31, 24], room: [0, 0.02, 1, 0.98], tall: [-3, -5, 27, 32] },
    { say: "Weight and size are not the reason. This steel ball is wider and eight times as heavy, and it ties with the marble.", at: "tr", set: { run: 1, steel: 1 }, frame: [8, -2, 21, 20.6], room: [0, 0.06, 0.94, 1], tall: [-1, -5, 26, 32] },
    { say: "Cut them both open and mark 18 equal pieces of weight. In the marble they are spread all the way to the middle. In the ring, every one is out at the edge.", at: "tr", room: [0, 0.03, 0.72, 1], set: { open: 1, gap: 0 }, frame: [-2.9, -4.1, 7.4, 11.1], tall: [-2.6, -4, 6.8, 11.4] },
    { say: "To roll, every piece has to be swung around the middle too. In each turn a far piece has a longer way to go than a near one, so it has to swing faster.", at: "tr", room: [0, 0.03, 0.66, 1], set: { open: 1, gap: 0, swing: 1, run: 0.38 }, frame: [-0.4, -3.3, 7.8, 11.3], tall: [-0.4, -3.6, 7, 11.4] },
    { say: "Both rolled down the same drop, and the drop pays for all their motion. The ring spends nearly half of it on turning. The marble spends less than a third, so more is left for speed.", at: "tr", room: null, set: { run: 1, even: 1, gap: 1, strip: 1 }, frame: [-3, -2.6, 37, 26], tall: [-2, -4.6, 31, 43] },
    { say: "Here the weight can move. The farther out it sits, the harder the wheel is to turn. That is its moment of inertia. More of the drop goes into turning, and less is left for speed.", at: "tr", room: [0, 0.1, 0.6, 1], set: { wheel: 1, rho: 1.2, gap: 1 }, frame: [-2.7, 9.3, 7.2, 5.6], tall: [-2.4, 17.35, 6.2, 6.6] },
  ],
  play: { say: "Slide the brass weights in or out, then let go. The race runs in slow motion. Find where the wheel ties with the marble. Then make it win.", at: "tr", buttons: "left", room: [0, 0.02, 1, 0.98], set: { wheel: 1, rho: 1.2, gap: 0.15, short: 1 }, frame: [-3.2, -5.8, 19.5, 17.6], tall: [-2.9, -4.4, 15.2, 23.5] },
  handles: [{ key: "rho", min: 0.55, max: 1.2, label: "Brass weights, centimeters from the middle", from: 7, value: (s) => { const b = wheelB(s.rho); return `${s.rho.toFixed(1)} centimeters from the middle. The wheel spends ${Math.round((100 * b) / (1 + b))} percent of its drop on turning, the marble 29. The wheel ${Math.abs(b - SOLID) < 0.012 ? "ties with" : b > SOLID ? "loses to" : "beats"} the marble`; }, at: (s, env) => { const p = place(s, env), d = gone(p, wheelB(s.rho), clock(s, env, p)); return slug(front(center(p, 1, d, R)), d / R, s.rho, 0); } }],
  buttons: [{ name: "go", label: "Let go", from: 8, lasts: 2.6 }],
  thumb: 0, strip: [1, 2, 5, 6],
  draw(g, s, env) {
    const { look } = env, p = place(s, env), t = clock(s, env, p), M = gone(p, SOLID, t), far = 60 * Math.max(smooth(s.steel), smooth(part(s.wheel, 0, 0.6)));
    const line = p.u[0] * p.long + p.n[0] * R + 40 * smooth(part(s.wheel, 0.05, 0.5)) * (1 - smooth(part(s.short, 0.5, 1))), ramp = (lane) => ({ from: [p.u[0] * -70, p.u[1] * -70 + lane * p.gap], to: [p.u[0] * 90, p.u[1] * 90 + lane * p.gap], thick: 1.15, deep: 5 });
    cast(g, look, [0, 1].map((k) => beamShape(ramp(k))), { off: [1, 1.5] });
    if (s.strip > 0.003) [SOLID, RING].forEach((b, k) => drop(g, look, p, k, b, line, smooth(part(s.strip, 0.5 + k * 0.12, 0.88 + k * 0.12))));
    [0, 1].forEach((k) => beam(g, look, { ...ramp(k), seed: 3 + k * 4, pins: [40, 66, 97, 118] }));
    // the finish: one plumb line crossing both ramps
    const nail = p.h - 2 * R - lerp(2.6, 1.2, s.short); screw(g, look, [line, nail], 0.42, 0.5); g.line([[line, nail + 0.3], [line, p.gap + p.h + 3.2]], { stroke: look.edge, width: 1.1 }).poly([[line - 0.16, p.gap + p.h + 3], [line + 0.16, p.gap + p.h + 3], [line + 0.42, p.gap + p.h + 3.7], [line, p.gap + p.h + 5], [line - 0.42, p.gap + p.h + 3.7]], { fill: g.linear([line - 0.4, 0], [line + 0.4, 0], [[0, shade(look.brass, 0.5)], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1 });
    // two pegs that drop into the ramp when the race starts
    const up = 1 - clamp(t / 0.05); if (up > 0) for (const k of [0, 1]) g.with({ at: [0, k * p.gap], rot: p.th }, () => g.rect(1.55, -1.05 * up, 0.42, 1.05 * up + 0.05, { fill: g.linear([1.55, 0], [1.97, 0], [[0, shade(look.brass, 0.55)], [1, shade(look.brass, -0.25)]]), stroke: look.edge, width: 1, r: 0.08 }));
    // pale prints, one for each flash. The first few would sit on top of each other, so they are fainter
    const prints = (b, r, lane, off, draw) => { if (off > 0.98) return; for (let k = 0; k * FLASH < t - 0.004; k++) { const d = gone(p, b, k * FLASH), next = gone(p, b, (k + 1) * FLASH) - d, a = clamp((t - k * FLASH) / 0.035) * (k ? lerp(0.2, 0.85, clamp(next / 3)) : 0.7) * (1 - off); draw(center(p, lane, d, r), d / r, a); } };
    prints(SOLID, R, 0, 0, (at, a, o) => print(g, look, at, { turn: rolled(a), alpha: o * (1 - s.even * 0.55) }));
    const hollow = lerp(gone(p, RING, t), M, smooth(s.even)), steel = M - 60 * (1 - smooth(s.steel)), wheel = gone(p, wheelB(s.rho), t) - 60 * (1 - smooth(part(s.wheel, 0.02, 0.56))), ringD = hollow + far;
    prints(RING, R, 1, Math.max(clamp(far / 12), s.even), (at, a, o) => hoop(g, look, at, a, { flat: true, alpha: o * 0.8 }));
    prints(SOLID, BIG, 1, 1 - part(s.steel, 0.7, 1), (at, a, o) => print(g, look, at, { r: BIG, color: look.steel, alpha: o }));
    prints(wheelB(s.rho), R, 1, 1 - part(s.wheel, 0.94, 1), (at, a, o) => hoop(g, look, at, a, { flat: true, alpha: o * 0.8, color: look.wood }));
    const rest = (lane, d, r) => { const c = [p.u[0] * d, p.u[1] * d + lane * p.gap]; g.with({ at: c, rot: p.th }, () => g.shadow([0.25, 0], r * 0.8, r * 0.13, 0.5)); };
    // the rollers. Cut open, each one's front half slides away
    const k = smooth(part(s.open, 0.4, 1)), away = [-34 * k, 3 * k], swing = smooth(part(s.swing, 0.2, 1)), A = center(p, 0, M, R), B = center(p, 1, ringD, R);
    rest(0, M, R);
    if (k > 0) face(g, look, A, M / R, SEEDS, swing, look.marble);
    if (k < 1) marble(g, look, { at: k ? add(A, away) : A, turn: rolled((M + away[0]) / R) });
    if (far < 58) { rest(1, ringD, R); if (k > 0) { hoop(g, look, B, ringD / R, { d0: 0 }); face(g, look, B, ringD / R, HOOP, swing); } if (k < 1) hoop(g, look, k ? add(B, away) : B, (ringD + away[0]) / R, k ? { d1: 0 } : {}); }
    if (s.steel > 0.01) { rest(1, steel, BIG); ball(g, look, { at: center(p, 1, steel, BIG), r: BIG }); }
    if (s.wheel > 0.01) { rest(1, wheel, R); const c = center(p, 1, wheel, R), a = wheel / R; hoop(g, look, c, a, { color: look.wood, inner: 1.56 }); weights(g, look, c, a, s.rho); }
  },
  notes: {
    answer: "Both have the same drop to spend, on moving along and on turning. A ring has all its weight at the edge, so it is harder to turn and spends nearly half the drop on that. A marble has weight all the way to the middle. Its moment of inertia is smaller, and more is left for speed.",
    meet: [
      ["Soup cans", "Race a can of clear broth against a can of thick stew. The broth usually wins, because the can slides around the liquid and little of it has to turn."],
      ["Tightrope walkers", "A long pole puts weight far out on both sides. That makes the walker slow to tip, which leaves time to step back over the rope."],
      ["Bicycle wheels", "A gram saved at the tire counts almost twice as much as a gram saved on the frame when you speed up, because it has to be moved along and turned."],
      ["[Flywheels](/mechanics/flywheel)", "A heavy rim on light spokes stores more turning than a solid disc of the same weight and width. Old steam engines used one to carry them from one push of the piston to the next."],
    ],
    number: ["2/7", "The share of its drop that any solid ball spends on turning, whatever its size, weight or material. A very thin ring spends half."],
    wrong: ["The heavier ball rolls down first.", "Any two solid balls tie, if the air hardly matters. Gravity pulls harder on the heavy one, and there is exactly that much more of it to move."],
    about: { name: "Moment of inertia", wiki: "https://en.wikipedia.org/wiki/Moment_of_inertia" }, see: ["motion/angular-momentum", "motion/free-fall", "motion/energy"],
  },
};

/** A short length of pipe lying across the ramp, seen from the front and a little from above. d0, d1: which part of its length, -0.5 is the front. */
function hoop(g, look, c, turn, { d0 = -0.5, d1 = 0.5, color = look.brass, inner = INNER, flat = false, alpha = 1 } = {}) {
  const e = [LEAN[0] * LONG, LEAN[1] * LONG], F = flat ? c : add(c, e, d0), B = add(c, e, d1), round = (q, r) => range(72, (i) => polar(r, (i / 72) * TAU, q)), dir = Math.atan2(e[1], e[0]);
  if (flat) return g.poly([round(F, R), round(F, inner)], { fill: mix(color, look.cream, 0.45), rule: "evenodd", stroke: look.edge, width: 0.8, alpha });
  const inside = (q, o) => (q[0] - o[0]) ** 2 + (q[1] - o[1]) ** 2 < inner * inner, mid = [(F[0] + B[0]) / 2, (F[1] + B[1]) / 2], hole = [...round(F, inner).filter((q) => inside(q, B)), ...round(B, inner).filter((q) => inside(q, F))].sort((a, b) => Math.atan2(a[1] - mid[1], a[0] - mid[0]) - Math.atan2(b[1] - mid[1], b[0] - mid[0]));
  const hull = [...range(37, (i) => polar(R, dir - Math.PI / 2 + (i / 36) * Math.PI, B)), ...range(37, (i) => polar(R, dir + Math.PI / 2 + (i / 36) * Math.PI, F))], side = polar(R, dir - Math.PI / 2, F), other = polar(R, dir + Math.PI / 2, F);
  g.poly([hull, hole], { rule: "evenodd", fill: g.linear(side, other, [[0, shade(color, 0.1)], [0.16, shade(color, 0.6)], [0.4, color], [1, shade(color, -0.45)]]) });
  g.with({ clip: [round(F, inner)] }, () => { const far = round(B, inner); g.poly([[[F[0] - 9, F[1] - 9], [F[0] + 9, F[1] - 9], [F[0] + 9, F[1] + 9], [F[0] - 9, F[1] + 9]], far], { rule: "evenodd", fill: g.linear([F[0], F[1] - R], [F[0], F[1] + R], [[0, shade(color, -0.55)], [0.7, shade(color, -0.3)], [1, shade(color, 0.15)]]) }).poly(far, { stroke: look.edge, width: 1 }); });
  g.poly([round(F, R), round(F, inner)], { rule: "evenodd", fill: g.linear([F[0] - R, F[1] - R], [F[0] + R, F[1] + R], [[0, shade(color, 0.65)], [0.5, shade(color, 0.2)], [1, shade(color, -0.12)]]), stroke: look.edge, width: 1.1 });
  g.line(range(12, (i) => { const a = turn + (i / 12) * TAU; return [polar(inner + 0.03, a, F), polar(i % 3 ? inner + 0.1 : R - 0.02, a, F)]; }), { stroke: shade(color, -0.65), width: 1.1, cap: "butt" });
  return g.poly(hull, { stroke: look.edge, width: 1.4 });
}
/** The cut face: equal pieces of weight, each with an arrow for how fast it swings around the middle. */
function face(g, look, c, turn, pieces, swing, glass) {
  if (glass) g.circle(c, R, { fill: g.radial(c, R, [[0, mix(glass, look.glint, 0.86)], [0.8, mix(glass, look.glint, 0.74)], [1, mix(glass, look.glint, 0.5)]]), stroke: look.edge, width: 1.4 }).circle(c, R - 0.07, { stroke: glass, thick: 0.1 });
  const at = pieces.map((q) => [polar(q.r, q.a + turn, c), q.a + turn, q.r]);
  if (swing > 0.01) for (const [q, a, r] of at) { const long = 1.1 * (r / R) * swing; if (long > 0.05) g.arrow(q, [q[0] - Math.sin(a) * long, q[1] + Math.cos(a) * long], { stroke: shade(look.marble, -0.06), thick: 0.1, head: Math.min(0.32, long * 0.5) }); }
  for (const [q] of at) g.circle(q, 0.165, { fill: look.night, stroke: look.edge, width: 0.8 }).circle([q[0] - 0.05, q[1] - 0.06], 0.042, { fill: look.glint, alpha: 0.85 });
  g.circle(c, 0.05, { fill: look.edge });
}
/** Steel spokes and four brass weights that slide along them. */
function weights(g, look, c0, turn, rho) {
  const o = front(c0);
  for (const i of [0, 1]) { const a = slug(o, turn, 1.55, i), b = slug(o, turn, 1.55, i + 2); g.line([a, b], { stroke: look.edge, thick: 0.2 }).line([a, b], { stroke: look.steel, thick: 0.13 }).line([a, b], { stroke: shade(look.steel, 0.6), thick: 0.035 }); }
  for (const i of range(4)) { const q = slug(o, turn, rho, i); g.circle(add(q, [0.06, 0.09]), SLUG, { fill: look.shadow, alpha: 0.35 }).circle(q, SLUG, { fill: g.linear([q[0] - SLUG, q[1] - SLUG], [q[0] + SLUG, q[1] + SLUG], [[0, shade(look.brass, 0.6)], [0.5, look.brass], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.2 }).circle(q, SLUG * 0.72, { stroke: shade(look.brass, -0.4), width: 0.8 }); screw(g, look, q, SLUG * 0.36, turn + i * 1.3 + 0.5); }
}
/** The height of the drop, painted in two parts: what went into turning and what went into going along. */
function drop(g, look, p, lane, b, line, come) {
  const share = (p.h * b) / (1 + b), y = lane * p.gap, x = line + 3 + 40 * (1 - come), W = 4.4, dash = { stroke: look.edge, width: 1, dash: [5, 4], alpha: 0.75 * come };
  g.line([[0, y], [x, y]], dash).line([[p.u[0] * L, y + p.h], [x, y + p.h]], dash);
  cast(g, look, [[[x, y], [x + W, y], [x + W, y + p.h], [x, y + p.h]]], { off: [0.5, 0.8] });
  g.rect(x, y, W, share, { fill: look.brass, stroke: look.edge, width: 1.3 }).rect(x, y + share, W, p.h - share, { fill: look.cream, stroke: look.edge, width: 1.3 });
  g.line([[x + 0.12, y + 0.12], [x + W - 0.1, y + 0.12]], { stroke: shade(look.brass, 0.7), width: 1.4 });
  g.type("turning", [x + W / 2, y + share / 2], 1.12, { fill: look.edge }).type("speed", [x + W / 2, y + share + (p.h - share) / 2], 1.12, { fill: look.edge });
}
