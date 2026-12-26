// The Sports page: one ball crosses an endless field and changes its cover six times. Nothing else about the way it moves ever changes.
import LOOK from "./look.mjs";
import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, dist, hash, lerp, part, perp, rad, range, smooth, solve, sub, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { BALLS, EVERY, G, POSES, SUN, aim, air, athlete, ball, bat, blades, blend, body, bounce, echo, fist, flag, fly, highJump, inertia, middle, mown, net, on, paint, push, shadowOf, spun, sweep, trail, under } from "./parts.mjs";

const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mid = (a, b, k) => [0, 1, 2].map((i) => lerp(a[i], b[i], k)), about = (c, deg, r, z = 0) => [c[0] + r * Math.cos(rad(deg)), c[1] + r * Math.sin(rad(deg)), z];
const disk = (c, r, n = 180) => range(n, (i) => about(c, (i / n) * 360, r));

// ---- The ball's whole journey, in seconds and centimeters. Every leg starts where the last one ended.
const O = [0, 0, BALLS.soccer.r], BACKSPIN = [0, -34, 0], KICK = aim([1420, -70, 3.35], 1.75, { kind: "soccer", from: O, spin: BACKSPIN });
const A = fly({ kind: "soccer", from: O, v: KICK, spin: BACKSPIN, r: 3.35 }), PLAIN = fly({ kind: "soccer", from: O, v: KICK, r: 3.35 }); // PLAIN: the same kick with no spin
const b1 = bounce(A.end.v, BACKSPIN, { kind: "tennis" }), H1 = fly({ kind: "tennis", from: A.end.p, v: b1.v });
const b2 = bounce(H1.end.v, b1.spin, { kind: "tennis" }), H2 = fly({ kind: "tennis", from: H1.end.p, v: b2.v, until: (p, v) => v[2] <= 0 }); // the bat meets it at the top of its second hop
const HIT = H2.end.p, S = [974, -1942, 0], REACH = 84, CATCH = about(S, 150, REACH, 128);
const C = fly({ kind: "baseball", from: HIT, v: aim(CATCH, 1.9, { kind: "baseball", from: HIT }), until: (p) => p[0] <= CATCH[0] });

// The skater. k is how far she has pulled everything in. The more spread out her weight is, the slower she turns, so her speed comes from her pose.
const HOLD = 2.4, pull = (t) => smooth(part(t, 0.62, 1.12)) * (1 - smooth(part(t, 1.72, 2.17)));
let TURN = () => 0;
const skater = (t, more = 0) => {
  const k = pull(t), th = 150 + TURN(t) + more, held = about(S, th, lerp(REACH, 27, k), lerp(128, 121, k)), o = { at: [S[0], S[1], 9], anchor: "footL", face: th + lerp(74, 0, k) }, pose = blend(POSES.wide, POSES.tight, k), free = body(pose, o);
  const palm = about(S, th, lerp(REACH, 27, k) - lerp(11, 3, k), held[2] - 4), side = (s) => plus(held, [Math.cos(rad(th + 90 * s)), Math.sin(rad(th + 90 * s)), -0.25], 11);
  return { k, th, held, b: body(pose, { ...o, hands: { R: mid(palm, side(-1), k), L: mid(free.J.handL, side(1), k) } }) };
};
const heavy = (t) => { const s = skater(t); return inertia(s.b, { kg: 58, extra: [[s.held, 0.6]], about: S }); }, SLOW = heavy(0), FASTER = SLOW / heavy(1.4);
const rates = range(241, (i) => SLOW / heavy((i / 240) * HOLD)), sums = rates.reduce((a, r) => [...a, a.at(-1) + (r * HOLD) / 240], [0]), RATE = ((Math.round(sums.at(-1) * 1.06) + 1 / 3) * 360) / sums.at(-1); // degrees a second with her arms out; she lets go a third of a turn past where she caught it
TURN = (t) => { const i = clamp(t / HOLD) * 240, n = Math.min(239, Math.floor(i)); return RATE * lerp(sums[n], sums[n + 1], i - n); };
const facing = (deg, a, b) => { let best = a; for (let t = a; t < b; t += 0.002) if (Math.cos(rad(150 + TURN(t) - deg)) > Math.cos(rad(150 + TURN(best) - deg))) best = t; return best; }, OPEN = facing(196, 0.06, 0.4), SHUT = facing(285, 1.2, 1.6), BLINK = 0.14;

// From her hand to the grass, and up again along the very curve that a high jumper's middle takes, one lane over.
const FREE = about(S, 270, REACH, 128), LAND = [2044, -2026, BALLS.cricket.r], TOP = 197.5, UP = Math.sqrt(2 * G * (TOP - LAND[2])), turf = { kind: "cricket", e: 0.5 };
const D = ((T) => { const go = () => fly({ kind: "cricket", from: FREE, v: aim(LAND, T, { kind: "cricket", from: FREE }) }); for (let i = 0; i < 30; i++) T += (UP / turf.e + go().end.v[2]) / G; return go(); })(1.9);
const b3 = bounce(D.end.v, [0, 0, 0], turf), E = fly({ kind: "cricket", from: D.end.p, v: b3.v, air: 0 }), APEX = UP / G;
const hop = (leg, spin) => { const b = bounce(leg.end.v, spin, turf); return [fly({ kind: "cricket", from: leg.end.p, v: b.v }), b.spin]; }, [F, s1] = hop(E, b3.spin), [F2, s2] = hop(F, s1), [F3, s3] = hop(F2, s2);
const ROLL = 1.5, slow = F3.end.v, R = { T: ROLL, at: (t) => { const u = clamp(t / ROLL), k = ROLL * (u - (u * u) / 2); return [F3.end.p[0] + slow[0] * k, F3.end.p[1] + slow[1] * k, BALLS.golf.r]; } }, REST = R.at(ROLL), CUP = [REST[0] + 9.5, REST[1], 0];

const LEGS = [A, H1, H2, C, { T: HOLD, at: (t) => skater(t).held }, D, E, F, F2, F3, R], T0 = LEGS.reduce((a, l) => [...a, a.at(-1) + l.T], [0]), [, tB1, tB2, tHit, tCatch, tFree, tJ, tE, tF, tF2, tR, tEnd] = T0;
const where = (d) => { d = clamp(d, 0, tEnd); let i = 0; while (i < LEGS.length - 1 && d >= T0[i + 1]) i++; return { i, p: LEGS[i].at(d - T0[i]) }; }, peak = (l) => range(61, (i) => (l.T * i) / 60).reduce((b, t) => (l.at(t)[2] > l.at(b)[2] ? t : b), 0);

const EARLIER = [["soccer", 0, peak(A)], ["tennis", 1, peak(H1)], ["baseball", 3, C.T * 0.62], ["basketball", 5, 0.34], ["cricket", 6, APEX]]; // one moment from each game, for the last screen

// ---- What the ball wears, how big that is, and how it has rolled over
const COVERS = [["soccer", 0], ["tennis", 1.3, 1.62], ["baseball", tHit - 0.13, tHit - 0.03], ["basketball", tHit + 0.55, tHit + 1.25], ["cricket", tFree + 0.35, tFree + 1.1], ["golf", tE + 0.04, tF2]];
const cover = (d) => { if (d < 0) return EVERY.map(([k, s]) => [k, k === "soccer" ? 1 : s * (1 - smooth(part(d, -0.32, -0.03)))]); const i = COVERS.findLastIndex((c) => !c[1] || d > c[1]), k = i ? part(d, COVERS[i][1], COVERS[i][2]) : 1; return k >= 1 ? COVERS[i][0] : [[COVERS[i - 1][0], 1 - k], [COVERS[i][0], k]]; };
const sizeAt = (d) => COVERS.reduce((r, [k, a, b]) => (a ? lerp(r, BALLS[k].r, smooth(part(d, a, b))) : BALLS[k].r), 11);
const FACE = spun([0, 1, 0], -0.2, spun([1, 0, 0], -0.5, spun([0, 0, 1], 0.5, [[1, 0, 0], [0, 1, 0], [0, 0, 1]]))); // all six covers toward you
const tumbled = (w, d, t) => {
  let M = spun(on(w, [0, 0, 1]), 0.28 * Math.sin(t * 0.55) * clamp(-d / 0.3), FACE); const roll = (a, b, axis, rate) => { if (d > a) M = spun(on(w, axis), rate * (Math.min(d, b) - a), M); };
  roll(0, tB1, [0, -1, 0], 9); roll(tB1, tHit, [0, 1, 0], 9); roll(tHit, tCatch, [0.866, -0.5, 0], 8); if (d > tCatch) M = spun(on(w, [0, 0, 1]), rad(TURN(Math.min(d, tFree) - tCatch)), M); roll(tFree, tJ, [0, -1, 0], 6); roll(tJ, tR, [0, 1, 0], 11); roll(tR, tEnd, [0, 1, 0], 9); return M;
};

// ---- The kicker. She plants one foot beside the ball, and the other meets the back of it at time 0. The ball leaves faster than the foot, which swings on behind it.
const PLANT = -0.11, COCK = { ...POSES.kick, lean: 2, side: 10, twist: -14, armL: [-24, 66, 22, 0], armR: [24, 26, 48, 10], legL: [22, 5, 18, 0], legR: [-46, 6, 78, 0] }, STRIKE = { ...POSES.kick, lean: -8, twist: 10, armL: [22, 70, 22, 5], armR: [-16, 36, 36, 0], legL: [0, 5, 10, 0], legR: [34, 4, 68, 0] };
const kicker = (d) => { const run = part(d, -0.44, PLANT), pose = d < PLANT ? blend(POSES.run, COCK, smooth(part(run, 0.3, 1))) : d < 0 ? blend(COCK, STRIKE, part(d, PLANT, 0) ** 1.4) : blend(STRIKE, POSES.kick, 1 - (1 - part(d, 0, 0.15)) ** 1.5); return body(pose, { at: [-8 + 750 * Math.min(0, d - PLANT), 28 + 20 * (1 - run), 24 * smooth(1 - run)], anchor: "footL", face: -3 }); };

// ---- The jumper. She leaves the ground when the middle of her weight, still over her foot, reaches the ball's curve.
const LANE = [0, -296, 0], off = body(POSES.takeoff, { face: 96 }).com, tUp = solve((t) => E.at(t)[2] - off[2], 0, APEX), BAR = [E.at(APEX)[0] + 6, LAND[1] + LANE[1], 0], BAR_H = 201.5, CENTER = plus(E.at(APEX), LANE);
const FLOP = [[tUp, POSES.takeoff, 0, 96], [lerp(tUp, APEX, 0.5), POSES.rise, -40, 170], [APEX, POSES.arch, -90, 180], [APEX + 0.22, POSES.clear, -146, 180], [APEX + 0.4, POSES.clear, -160, 180]], DOWN = APEX + 0.4;
const jumper = (t) => {
  if (t < tUp) { const u = t - tUp, step = (Math.sin(u * 13) + 1) / 2, run = POSES.run, flip = { ...run, armL: run.armR, armR: run.armL, legL: run.legR, legR: run.legL, twist: -run.twist, toeL: run.toeR, toeR: run.toeL }, k = smooth(1 + u / 0.2), f = lerp(24, 96, k); return body(blend(blend(run, flip, step), POSES.takeoff, k), { at: [E.at(tUp)[0] - off[0] + 340 * u, BAR[1] - off[1] - 70 * Math.min(1, u * u), 0], face: f }); }
  let i = 0; while (i < FLOP.length - 2 && t > FLOP[i + 1][0]) i++; const [a, b] = [FLOP[i], FLOP[i + 1]], k = part(t, a[0], b[0]);
  return body(blend(a[1], b[1], smooth(k)), { at: plus(E.at(Math.min(t, DOWN)), LANE), anchor: "com", turn: [["y", lerp(a[2], b[2], k)]], face: lerp(a[3], b[3], smooth(k)) });
};

// ---- The batter. The bat lies square to the way the ball leaves, and meets it at the spot that does not shake.
const OUT = unit(sub(C.pts[1].p, C.pts[0].p)), SPOT = 0.785, TOUCH = plus(HIT, [-OUT[0], -OUT[1], 0], BALLS.baseball.r + 3.3), STRAIGHT = [-OUT[1] * 0.99, OUT[0] * 0.99, -0.14];
const swung = (k) => { const a = -k * 0.9, c = Math.cos(a), s = Math.sin(a), d = [STRAIGHT[0] * c - STRAIGHT[1] * s, STRAIGHT[0] * s + STRAIGHT[1] * c, STRAIGHT[2]], knob = plus(plus(TOUCH, STRAIGHT, -SPOT * 84), [OUT[0], OUT[1], 0], 24 * k); return { knob, d, tip: plus(knob, d, 84) }; };
const shiver = (u) => Math.cos(4.73 * u) + Math.cosh(4.73 * u) - 0.9825 * (Math.sin(4.73 * u) + Math.sinh(4.73 * u)); // the slowest way a loose bar can shake: it stays still at 0.224 and 0.776 of its length

// ---- What the page keeps in sight on the way from one screen to the next: the ball, then the skater who holds it, then the bar it passes under
const eyeOn = (d) => mid(mid(where(d).p, [S[0], S[1], 90], smooth(part(d, tCatch - 0.35, tCatch)) * (1 - smooth(part(d, tFree, tFree + 0.35)))), CENTER, smooth(part(d, tJ - 0.3, tJ + 0.25)) * (1 - smooth(part(d, tJ + APEX + 0.05, tE + 0.1))));

const STEPS = [[tHit + 0.05, tHit + 0.6, tCatch - 0.5, tCatch + 0.08, 3.4], [tFree - 0.2, tFree + 0.5, tJ - 1.3, tJ - 0.1, 2.6]], back = (d) => STEPS.reduce((z, [a, b, c, e, k]) => z * k ** (smooth(part(d, a, b)) * (1 - smooth(part(d, c, e)))), 1); // during the two long flights the page also steps back, to show where the ball came from

/** The part of the screen that the point above may move in, as shares of its width and height: left, right, top, bottom. It leaves room for the words that are on their way out. */
const edges = (d, { tall, thumb, w, h }) => { const held = smooth(part(d, tCatch - 0.2, tCatch + 0.05)) * (1 - smooth(part(d, tFree - 0.1, tFree + 0.5))), out = smooth(part(d, tCatch + 0.9, tCatch + SHUT)) * (1 - smooth(part(d, tFree, tFree + 0.6))), kick = smooth(part(d, -0.7, -0.3)) * (1 - smooth(part(d, 0.08, tall ? 0.7 : 0.5))); return tall ? [Math.max(lerp(0.3, 0.46, out), lerp(0.3, 0.4, kick * smooth(part(d, -0.28, -0.02)))), 0.76, Math.max(lerp(0.24, 0.32, held), lerp(0.24, h < w * 1.5 ? 0.5 : 0.42, kick)), 0.54] : [thumb ? 0.3 : Math.max(lerp(0.66, 0.25, smooth(part(d, -0.45, 0.35))), lerp(0.25, 0.52, out)), 0.78, Math.max(lerp(0.25, 0.42, held), lerp(0.25, 0.7, kick)), 0.72]; };

// ---- How it is seen: from above and a little to one side. For one scene the eye comes down to the height of the bar.
const VIEW = { yaw: -24, pitch: 32 }, SIDE = { yaw: -17, pitch: 0 }, P0 = space({ px: 1, look: LOOK }, VIEW).p, PIVOT = P0(CENTER);
const lens = (g, low) => { const o = { yaw: lerp(VIEW.yaw, SIDE.yaw, low), pitch: lerp(VIEW.pitch, SIDE.pitch, low) }, q = space(g, o).p(CENTER); return Object.assign(space(g, { ...o, at: [PIVOT[0] - q[0], PIVOT[1] - q[1]] }), { pitch: o.pitch }); };
const see = (p, w, h, x = 0.5, y = 0.5) => { const q = P0(p); return [q[0] - w * x, q[1] - h * y, w, h]; }; // a frame w by h with this point x and y of the way across it

const HALF = 548, NET = 1680, COURT = [990, 1962], HOME = [2140, 30, 0], ICE = 152;

export default {
  flow: true, live: true, still: 0.6, cover: 0, thumb: 0,
  ask: "A ball doesn't know which game it is in. Speed, spin and air work the same in all of them.",
  opening: { d: -0.9, low: 0 },
  frame: see(O, 40, 34), tall: see(O, 30, 34),
  title: { set: { d: -0.9 }, frame: see(O, 28.8, 23, 0.53, 0.56), tall: see(O, 27, 25, 0.48, 0.5) },
  stops: [
    { stop: "Flying", say: "From the moment it leaves the foot, gravity pulls it down, and that draws the curve. Every dash lasts the same time.", go: 0, set: { d: 0.98 }, frame: [-150, -330, 1560, 780], tall: [-130, -300, 1130, 760], at: "bl" },
    { say: "This ball spins backward as it flies. The spin throws air down behind it, and that pushes the ball up. The pale ball got the same kick with no spin.", set: { d: 1.12 }, frame: see(A.at(1.12), 184, 138, 0.46, 0.27), tall: see(A.at(1.12), 160, 182, 0.4, 0.33), at: "r" },
    { stop: "Bouncing", say: "The ground squashes the ball, and it springs back into shape. Some of its energy turns to heat every time.", go: 1, set: { d: tB1 }, frame: see(A.end.p, 22, 15, 0.52, 0.56), tall: see(A.end.p, 15, 17, 0.48, 0.56), at: "l" },
    { say: "So each bounce is about half as high as the one before. The ball is drawn too big here, to help you keep an eye on it.", set: { d: tHit - 0.16 }, frame: [560, -260, 1530, 960], tall: [610, -620, 1450, 1080], at: "r" },
    { say: "A bat shivers when it hits. One spot near the thick end stays almost still, and a ball that meets it there goes far without stinging your hands.", set: { d: tHit }, frame: see(HIT, 104, 80, 0.44, 0.64), tall: see(HIT, 74, 92, 0.5, 0.62), at: "l" },
    { stop: "The body", say: "A skater catches it at arm's length. With her arms out wide she turns slowly. The red arrow shows how far she gets in one blink.", go: 2, set: { d: tCatch + OPEN }, frame: see([S[0], S[1], 74], 320, 236), tall: see([S[0], S[1], 74], 268, 290), at: "r" },
    { say: "She pulls everything in, and one blink takes her three times as far. Nobody pushed her. The same turning is packed into a smaller space.", set: { d: tCatch + SHUT }, frame: see([S[0], S[1], 74], 300, 222), tall: see([S[0], S[1], 74], 250, 276), at: "l" },
    { say: "The ball bounces, and a jumper leaves the ground beside it at the same speed. Nothing holds them up now, so the ball and the middle of her weight, the dot, draw the same curve.", set: { d: tJ + 0.47 }, frame: see([LAND[0] + 190, LAND[1] - 170, 90], 900, 540, 0.5, 0.52), tall: see([LAND[0] + 200, LAND[1] - 170, 90], 660, 660, 0.5, 0.5), at: "bl" },
    { say: "The ball passes under the bar, and in this perfect jump so does the dot. She bends her back around the bar, so her body gets over it while her middle stays lower.", set: { d: tJ + APEX, low: 1 }, frame: [PIVOT[0] - 124, PIVOT[1] - 86, 238, 190], tall: [PIVOT[0] - 82, PIVOT[1] - 90, 190, 210], at: "l" },
    { say: "Six games, and the ball could not tell them apart. Speed, spin, gravity, air and the ground decided where it went.", set: { d: tEnd }, frame: [-330, -420, 2420, 2240], tall: [-190, -660, 2230, 2260], at: "r" },
  ],

  draw(g, s, env) {
    const { look, t } = env, d = s.d, low = clamp(s.low), w = lens(g, low), P = w.p, at = where(d);
    // The camera runs straight from one screen to the next and the ball does not, so the page slides over whenever the ball would drift to its edge.
    const [x0, y0, x1, y1] = env.view, [l, r, u, b] = edges(d, env), z = 1 / back(d), keep = 1 - smooth(part(d, tE, tEnd)), eye = P(eyeOn(d)), c = [((x0 + x1) / 2) * (1 - z) + eye[0] * z, ((y0 + y1) / 2) * (1 - z) + eye[1] * z];
    const move = [((x0 + x1) / 2) * (1 - z) + (clamp(c[0], lerp(x0, x1, l), lerp(x0, x1, r)) - c[0]) * keep, ((y0 + y1) / 2) * (1 - z) + (clamp(c[1], lerp(y0, y1, u), lerp(y0, y1, b)) - c[1]) * keep], view = [(x0 - move[0]) / z, (y0 - move[1]) / z, (x1 - move[0]) / z, (y1 - move[1]) / z];
    g.env = { ...env, view };
    g.with({ at: move, scale: z }, () => scene({ g, look, t, d, low, w, P, at, px: g.px, tall: env.tall, floor: 1 - smooth(clamp(low * 1.7)), across: Math.sqrt((view[2] - view[0]) * (view[3] - view[1])), again: () => lens(g, low), near: (p, r) => { const q = P(p); return q[0] + r > view[0] && q[0] - r < view[2] && q[1] + r > view[1] && q[1] - r < view[3]; } }));
    g.env = env;
  },
};

function scene(k) {
  const { g, look, t, d, low, w, P, at, px, floor, again, near } = k, pt = (n) => n * px, tj = d - tJ, atBat = clamp((260 - k.across) / 90); // atBat: how close the page is to the bat
  const clay = mix(look.clay, look.ground, 0.4), dirt = shade(mix(look.ash, look.ground, 0.42), -0.32), rink = mix(look.air, look.chalk, 0.4), lane = shade(mix(look.clay, look.ground, 0.55), -0.12), green = shade(look.turf, 0.14);
  const R0 = sizeAt(d), size = Math.max(R0, pt(k.tall ? 9 : 12.5)), held = at.i === 4, p = [at.p[0], at.p[1], Math.max(at.p[2], held ? 0 : size * 0.96)], M = tumbled(w, d, t);
  const come = (a, b, fn) => { const o = smooth(part(d, a, b)) * floor; if (o > 0.004) g.with({ alpha: o }, () => fn(o)); }, dashes = (i, o = {}) => { const l = LEGS[i], to = Math.min(l.T, d - T0[i]), a = i === 6 ? 1 : 1 - smooth(low); if (to > 0 && a > 0.01) trail(g, look, P, l, { to, every: 0.05, thick: pt(k.tall ? 2.4 : 3), alpha: 0.95 * a, thread: 0.3, ...o }); };

  // ---- the ground, and everything marked on it
  let inv; const onLine = (q) => Math.abs(q[0]) < 6, lawn = clamp((76 - k.across) / 22), close = (q) => q[1] < 0.5 && Math.hypot(q[0], q[1]) < 17, seen = (q) => { const e = P(q), b = P(O); return d > 0 || Math.hypot(e[0] - b[0], e[1] - b[1]) > 10; };
  if (floor > 0.004) g.with({ alpha: floor }, () => {
    inv = mown(g, look, w, { wide: 366, from: -183 });
    paint(g, look, P, disk([0, 0], 915, 360), { wide: 12, close: true, alpha: 1 }); paint(g, look, P, [[0, -9000], [0, 9000]], { wide: 12, alpha: 1 });
    if (lawn > 0) blades(g, look, w, inv, { skip: onLine, only: (q) => !close(q) && seen(q), most: 1150, alpha: lawn });
    if (near([1475, 0, 0], 900)) {
      g.poly([[COURT[0], -HALF], [COURT[1], -HALF], [COURT[1], HALF], [COURT[0], HALF]].map((q) => P([...q, 0])), { fill: clay }); grains(k, inv, clay, (q) => q[0] > COURT[0] && q[0] < COURT[1] && Math.abs(q[1]) < HALF);
      const clear = 1 - atBat * clamp(1.6 - Math.abs(d - tHit) / 0.1); paint(g, look, P, [[NET, 0], [COURT[1], 0]], { wide: 5, alpha: 0.95 * clear }); // the line behind the words steps back while the bat is close
      for (const l of [[[COURT[0], 411], [COURT[1], 411]], [[COURT[0], -411], [COURT[1], -411]], [[1040, -411], [1040, 411]], [[1040, 0], [NET, 0]], [[COURT[0], -HALF + 3], [COURT[1], -HALF + 3]], [[COURT[0], HALF - 3], [COURT[1], HALF - 3]]]) paint(g, look, P, l, { wide: 5 });
    }
    if (near(HOME, 260)) { g.poly(disk(HOME, 174).map(P), { fill: dirt }); grains(k, inv, dirt, (q) => dist(q, HOME) < 174); g.poly([[-21, 0], [0, -21], [21, -21], [21, 21], [0, 21]].map(([x, y]) => P([HIT[0] + 34 + x, HIT[1] - 30 + y, 0])), { fill: look.chalk }); }
  });
  if (low > 0.8) { const y = P(BAR)[1], [x0, , x1, y1] = g.env.view, a = smooth(part(low, 0.8, 1)); if (y < y1) g.rect(x0, y, x1 - x0, 7, { fill: lane, alpha: a }).line([[[x0, y], [x1, y]], [[x0, y + 7], [x1, y + 7]]], { stroke: look.edge, width: 1.1, alpha: a }); } // seen from the side, the ground is a line
  if (near(S, 260)) come(tHit + 0.1, tHit + 0.7, () => {
    const rim = disk(S, ICE, 90).map(P); g.poly(rim, { fill: rink });
    g.with({ clip: rim }, () => g.line(range(24, (i) => { const c = [S[0] + (hash(i, 1) - 0.5) * 210, S[1] + (hash(i, 2) - 0.5) * 210], a = hash(i, 3) * 360, r = 40 + 100 * hash(i, 4); return range(25, (j) => P(about(c, a + j * (2.4 + 3 * hash(i, 5)), r))); }), { stroke: shade(rink, -0.2), width: 1.2, alpha: 0.55 }).line(range(5, (i) => disk(S, 7 + i * 2.6 + hash(i, 6) * 2, 40).map(P)), { stroke: shade(rink, -0.32), width: 1.1, alpha: 0.7 }));
    g.poly(rim, { stroke: look.edge, width: 1.1, alpha: 0.7 });
  });
  if (near(BAR, 700)) come(tFree - 0.6, tFree + 0.1, () => { const fan = (r, k) => range(61, (i) => [BAR[0] + 14 - r * Math.sin((i / 60) * Math.PI), BAR[1] - k * Math.cos((i / 60) * Math.PI)]); g.poly(fan(330, 212).map((q) => P([...q, 0])), { fill: lane }); paint(g, look, P, fan(318, 201), { wide: 5, alpha: 0.9 }); });
  if (near(CUP, 420)) come(tJ - 0.5, tJ + 0.1, () => g.poly(range(72, (i) => { const a = (i / 72) * TAU, r = 1 + 0.08 * Math.sin(a * 2 + 1) + 0.05 * Math.sin(a * 3); return P([CUP[0] - 60 + 250 * r * Math.cos(a), CUP[1] - 14 + 190 * r * Math.sin(a), 0]); }), { fill: green, stroke: shade(look.turf, -0.18), width: 1.4 }));

  // ---- shadows, all falling the same way
  LEGS.forEach((l, i) => { const to = Math.min(l.T, d - T0[i]); const o = i < at.i ? clamp((px - 0.6) / 0.4) : 1; if (i !== 4 && i < 10 && to > 0 && o > 0) g.line(range(41, (j) => P(under(l.at((to * j) / 40)))), { stroke: look.shadow, thick: Math.min(size * 0.5, pt(2.4)), alpha: 0.4 * floor * o, cap: "butt" }); });
  const spot = (q, r, a) => { const n = Math.hypot(...SUN), e = [SUN[0] / n, SUN[1] / n], m = perp(e), long = Math.hypot(1, n), c = under(q); g.poly(range(48, (i) => { const u = r * long * Math.cos((i / 48) * TAU), v = r * Math.sin((i / 48) * TAU); return P([c[0] + e[0] * u + m[0] * v, c[1] + e[1] * u + m[1] * v, 0]); }), { fill: look.shadow, alpha: a * floor }); };
  const flat = [[tB1, 0.42], [tB2, 0.32], [tJ, 0.05], [tE, 0.04]].reduce((a, [x, q]) => Math.max(a, q * clamp(1 - Math.abs(d - x) / 0.035)), 0); if (!held) spot([p[0], p[1], p[2] * (1 - flat)], size * (1 - flat * 0.1), 0.55);

  const drawBall = () => { const meets = clamp(1 - Math.abs(d - tHit) / 0.03); ball(g, look, { at: P(p), r: size, kind: cover(d), turn: M, ...(meets ? { squash: 0.34 * meets, down: Math.atan2(P(TOUCH)[1] - P(HIT)[1], P(TOUCH)[0] - P(HIT)[0]) } : { squash: flat, pitch: w.pitch }) }); };

  // ---- the kicker, standing in front of the ball's path
  dashes(0);
  const kickIn = part(d, -0.4, -0.12); if (kickIn > 0 && near([-60, 30, 90], 190)) { const b = kicker(d); g.with({ alpha: smooth(kickIn) }, () => { shadowOf(g, look, P, b); const q = again(); athlete(q, look, b, { top: "chalk", band: "clay", bottom: "coal", hair: "tail", shoe: "clay", sock: "chalk" }); q.done(); }); }
  // ---- in the air: gravity, then spin
  const fall = part(d, 0.55, 0.85) * (1 - part(d, 0.985, 1.03)), spins = part(d, 1.03, 1.1) * (1 - part(d, 1.24, 1.4));
  if (spins > 0) { const q = P(PLAIN.at(d)); g.with({ alpha: spins * 0.85 }, () => { trail(g, look, P, PLAIN, { to: Math.min(d, PLAIN.T), every: 0.05, thick: pt(2.2), alpha: 0.55 }); ball(g, look, { at: q, r: size, kind: "soccer", turn: FACE, ghost: 0.5 }); const v = g.env.view; if (q[0] + pt(26) < v[2]) g.label("no spin", [q[0], q[1] + size + pt(16)]); }); }
  if (fall > 0) { const q = P(p); push(g, look, [q[0], q[1] + size * 1.15], [0, 96 * Math.min(1.6, Math.max(1, px))], { thick: pt(9), alpha: fall }); g.with({ alpha: fall }, () => g.label("gravity", [q[0] + pt(k.tall ? -16 : 20), q[1] + size * 1.15 + 58], { anchor: k.tall ? "end" : "start" })); }

  // ---- the net, then the batter
  if (floor > 0.004) g.with({ alpha: floor }, () => {
    if (near([NET, 0, 50], 760)) { g.poly([[NET, -HALF - 40, 0], [NET, HALF + 40, 0], under([NET, HALF + 40, 100]), under([NET, -HALF - 40, 100])].map(P), { fill: look.shadow, alpha: 0.26 }); const q = again(); net(q, look, { from: [NET, -HALF - 40, 0], to: [NET, HALF + 40, 0] }); q.done(); }
    if (near(HIT, 260)) {
      const wait = part(tHit - d, 0, 0.42), B = swung(wait), grip = (n) => plus(B.knob, B.d, n), hip = [HIT[0] - 30, HIT[1] + 92, 86], bt = body({ ...POSES.bat, lean: 20, nod: 30, look: -26, twist: lerp(-8, 26, wait) }, { at: hip, anchor: "hip", face: -86, hands: { L: grip(14.6), R: grip(6) }, feet: { L: [hip[0] + 46, hip[1] + 4, 0], R: [hip[0] - 40, hip[1] - 6, 0] } }), a = P(B.knob), e = P(B.tip);
      shadowOf(g, look, P, bt); const q = again(); athlete(q, look, bt, { top: "chalk", bottom: "coal", band: "clay", cap: "coal", leg: 0.92, sleeve: 0.5, shoe: "chalk", glove: "chalk", skin: shade(look.skin, -0.36) }); q.done();
      const shows = atBat * (1 - clamp(Math.abs(d - tHit) / 0.2)); if (shows > 0) { const v = sub(e, a), n1 = perp(unit(v)), side = (u, n) => add(add(a, v, u), n1, n * 24); g.with({ clip: [side(0.2, 1), side(1.1, 1), side(1.1, -1), side(0.2, -1)] }, () => { for (const n of [1, -1]) bat(g, look, a, e, { bend: (u) => n * 3 * shiver(u), ghost: 0.3, alpha: 0.5 * shows }); }); }
      bat(g, look, a, e); const near2 = clamp((0.42 - px) / 0.12); if (near2 > 0) g.with({ alpha: near2 }, () => { const o = P(B.knob), i = P(plus(B.knob, B.d)); for (const n of [6, 14.6]) fist(g, look, P(grip(n)), sub(i, o), { color: look.chalk, thumb: 1 }); const u = 0.776, c = add(a, sub(e, a), u); g.with({ alpha: shows }, () => g.label("stays still", [c[0] + pt(k.tall ? 34 : 62), c[1] - pt(k.tall ? 40 : 58)], { anchor: "start", to: c })); });
    }
  });
  const rule = clamp((d - tB1 - 0.3) / 0.3) * clamp((px - 0.5) / 0.4) * floor * (1 - part(d, tHit + 0.3, tHit + 0.8)); if (rule > 0) for (const [l, i] of [[A, 0], [H1, 1], [H2, 2]]) { const q = l.at(peak(l)), up = smooth(part(d, T0[i] + peak(l) - 0.3, T0[i] + peak(l) - 0.2)) * rule; g.line([P([q[0], q[1], 0]), P(q)], { stroke: look.ink, width: 1.6, alpha: 0.75 * up }).line([-1, 1].map((n) => { const e = P(q); return [e[0] + n * pt(11), e[1]]; }), { stroke: look.ink, width: 2, alpha: up }); const m = i === 2 ? P([q[0], q[1], 0]) : P(q), v = g.env.view; if (m[0] - pt(24) > v[0] && m[0] + pt(24) < v[2]) g.with({ alpha: up }, () => g.label(`${(q[2] / 100).toFixed(1)} m`, i === 2 ? [m[0] - pt(8), m[1] + pt(11)] : [m[0], m[1] - pt(17)], { anchor: i === 2 ? "end" : "middle" })); }
  dashes(1); dashes(2); dashes(3);

  // ---- the skater
  if (near([S[0], S[1], 90], 260)) come(tHit + 0.1, tHit + 0.7, () => {
    const tau = clamp(d - tCatch, 0, HOLD), still = (a, b) => part(tau, a, a + 0.05) * (1 - part(tau, b - 0.05, b)), drift = held ? still(OPEN - 0.055, 0.6) * ((t * RATE * 0.1) % 360) + still(1.14, 1.7) * ((t * RATE * FASTER * 0.1) % 360) : 0; // while you wait she keeps turning, ten times slower than in life
    const after = d - tFree, K = skater(tau, drift + (d < tCatch ? (d - tCatch) * RATE * 0.5 : after > 0 ? RATE * 0.9 * (1 - Math.exp(-after)) : 0)), far = RATE * rates[Math.round((tau / HOLD) * 240)] * BLINK;
    shadowOf(g, look, P, K.b, { strength: 0.32 }); if (held) sweep(g, look, P, { at: S, r: 104, wide: 13, from: K.th - far, to: K.th, alpha: part(tau, 0.02, 0.1) * (1 - part(tau, HOLD - 0.15, HOLD)) });
    const q = again(); athlete(q, look, K.b, { top: "coal", bottom: "coal", band: "clay", hair: "bun", skates: true, sleeve: 0.9 }); if (held) q.paint(K.held, () => ball(g, look, { at: P(K.held), r: size, kind: cover(d), turn: spun(on(w, [0, 0, 1]), rad(drift), M) })); q.done();
  });

  // ---- the jumper, one lane nearer than the ball
  for (const i of [5, 6, 7, 8, 9, 10]) dashes(i); if (at.i > 4 && at.i < 9) drawBall();
  if (near(BAR, 700)) { const o = smooth(part(d, tFree - 0.6, tFree + 0.1)); if (o > 0) g.with({ alpha: o }, () => {
    const now = part(tj, -0.8, -0.5), to = Math.min(tj, DOWN), q = again();
    g.poly([[14, -150], [254, -150], [254, 150], [14, 150]].map(([x, y]) => P(under([BAR[0] + x, BAR[1] + y, 40]))), { fill: look.shadow, alpha: 0.35 * floor }); paint(g, look, (e) => P(under([e[0], e[1], BAR_H])), [[BAR[0], BAR[1] - 200], [BAR[0], BAR[1] + 200]], { wide: 4, color: look.shadow, alpha: 0.4 * floor });
    if (now > 0 && floor > 0.004) shadowOf(g, look, P, jumper(to), { strength: 0.36, alpha: now * floor });
    for (const a of [tUp, lerp(tUp, APEX, 0.52), APEX, APEX + 0.2]) { const e = part(tj, a + 0.05, a + 0.17); if (e > 0) echo(g, look, P, jumper(a), { alpha: 0.55 * e }); }
    highJump(q, look, { at: BAR, height: BAR_H }); q.done(); if (floor > 0.004) g.with({ clip: [[12, -152], [256, -152], [256, 152], [12, 152]].map(([x, y]) => P([BAR[0] + x, BAR[1] + y, 55])), alpha: floor }, () => { const rise = BAR_H - 55; paint(g, look, (e) => P([e[0] + SUN[0] * rise, e[1] + SUN[1] * rise, 55]), [[BAR[0], BAR[1] - 200], [BAR[0], BAR[1] + 200]], { wide: 4, color: look.shadow, alpha: 0.32 }); if (now > 0) shadowOf(g, look, P, jumper(to), { strength: 0.36, alpha: now, top: 55 }); }); const q2 = again(); if (now > 0) g.with({ alpha: now }, () => { athlete(q2, look, jumper(to), { bottom: "coal", hair: "tail" }); q2.done(); });
    if (now > 0) barOver(k, tj);
    if (tj > tUp) { trail(g, look, (e) => P(plus(e, LANE)), E, { from: tUp, to, every: 0.05, thick: pt(k.tall ? 2.2 : 2.8), alpha: 0.95, thread: 0.3 }); middle(g, look, P(plus(E.at(to), LANE)), Math.max(4.4, pt(6.5))); }
  }); }

  // ---- the end of the line
  if (near([CUP[0], CUP[1], 100], 260)) come(tJ - 0.5, tJ + 0.1, () => { g.line([P(CUP), P(under([CUP[0], CUP[1], 213]))], { stroke: look.shadow, thick: 2.4, alpha: 0.4 }); const q = again(); flag(q, look, { at: CUP, t }); q.done(); });
  const all = smooth(part(d, tF + 0.25, tEnd - 0.15)); if (all > 0.01) for (const [kind, i, when] of EARLIER) ball(g, look, { at: P(LEGS[i].at(when)), r: size * lerp(0.4, 1, all), kind, turn: FACE, alpha: all });
  if (held || (at.i > 4 && at.i < 9)) return;
  if (flat > 0.01 && px < 0.2) { crumbs(k, A.end.p, d - tB1, shade(clay, 0.28), shade(clay, -0.4)); const n = P([p[0], p[1], R0]); g.circle(n, R0, { stroke: look.ink, width: 1.4, dash: [6, 7], alpha: clamp(flat * 6) * 0.75 }); }
  const wind = spins * clamp((0.95 - px) / 0.35), ahead = A.at(clamp(d + 0.01, 0, A.T)), behind = A.at(clamp(d - 0.01, 0, A.T)), f = plus(ahead, behind, -1), fl = Math.hypot(...f), F1 = f.map((v) => v / fl), up = [-F1[0] * F1[2], -F1[1] * F1[2], 1 - F1[2] * F1[2]], ul = Math.hypot(...up), sheet = (x, y) => P(p.map((v, i) => v - F1[i] * x * 11 + (up[i] / ul) * y * 11)); // the upright sheet of air that the ball flies along
  if (wind > 0) air(g, look, { map: sheet, r: 11, spin: 1, grip: 98, t: t * 0.6, alpha: wind, thick: 0.075 });
  drawBall();
  if (wind > 0) { const a = sheet(0, 1.35), b = sheet(0, 3.6); push(g, look, a, sub(b, a), { thick: 5, alpha: wind }); const q = P(p); g.with({ alpha: wind }, () => { g.spin(q, size * 1.34, rad(112), rad(18), { width: 2.6, head: 13 }); g.label("spin", [q[0] + size * 0.1, q[1] + size * 1.34 + pt(18)], { halo: look.turf }); }); }
  if (lawn > 0 && inv && d < 0.05) blades(g, look, w, inv, { skip: onLine, only: close, alpha: lawn });
}
/** The near half of the bar runs in front of her, so it is drawn again over her legs. */
function barOver({ g, look, P, px }, tj) { if (tj < tUp + 0.1) return; const y0 = BAR[1] - 200; for (let i = 0; i < 4; i++) { const a = P([BAR[0], y0 + i * 40, BAR_H]), b = P([BAR[0], y0 + (i + 1) * 40 - (i === 3 ? 12 : 0), BAR_H]); g.line([a, b], { stroke: look.edge, thick: 3 + 2.2 * px, cap: "butt" }).line([a, b], { stroke: i % 3 === 1 ? look.clay : look.chalk, thick: 3, cap: "butt" }); } }
/** Crumbs lying on clay and dirt. Three sizes, each showing only at the distance that suits it. */
function grains({ g, w, across }, inv, color, inside) {
  const [x0, y0, x1, y1] = g.env.view, c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(inv);
  for (const [gap, near, gone] of [[0.9, 0, 40], [3.2, 20, 130], [9, 70, 380]]) {
    const a = clamp((gone - across) / (gone * 0.3)) * (near ? clamp((across - near) / near) : 1); if (a <= 0) continue; const lo = [0, 1].map((i) => Math.floor(Math.min(...c.map((p) => p[i])) / gap)), hi = [0, 1].map((i) => Math.ceil(Math.max(...c.map((p) => p[i])) / gap)), sets = [[], []];
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) { const h = i * 7919 + j * 104729 + gap * 10; if (hash(h, 7) < 0.45) continue; const p = [(i + hash(h, 1)) * gap, (j + hash(h, 2)) * gap, 0]; if (!inside(p)) continue; const q = w.p(p); if (q[0] < x0 || q[0] > x1 || q[1] < y0 || q[1] > y1) continue; const r = gap * (0.02 + 0.06 * hash(h, 3) ** 2); sets[+(hash(h, 4) < 0.5)].push([[q[0] - r, q[1]], [q[0] - r * 0.2, q[1] - r * 0.6], [q[0] + r, q[1] - r * 0.1], [q[0] + r * 0.3, q[1] + r * 0.6]]); }
    sets.forEach((list, i) => { for (let n = 0; n < list.length; n += 60) g.poly(list.slice(n, n + 60), { fill: shade(color, i ? -0.34 : 0.24), alpha: 0.8 * a }); });
  }
}
/** Clay thrown up by a landing. */
function crumbs({ g, P }, c, t, light, dark) { for (let i = 0; i < 110; i++) { const a = hash(i, 1) * TAU, v = 50 + 170 * hash(i, 2), up = 70 + 190 * hash(i, 3), s = 0.018 + Math.max(0, t) + 0.012 * hash(i, 5), z = up * s - (G / 2) * s * s; if (z > 0) g.circle(P([c[0] + Math.cos(a) * (3.4 + v * s), c[1] + Math.sin(a) * (3.4 + v * s), z]), 0.05 + 0.13 * hash(i, 4) ** 2, { fill: i % 2 ? light : dark, alpha: clamp((t + 0.02) / 0.02) }); } }
