import { TAU, clamp, hash, lerp, mod, part, phase, polar, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { BALLS, POSES, aim, air, athlete, ball, body, fly, mown, on, paint, push, shadowOf, spun, sweep, trail, under } from "./parts.mjs";

// A free kick from 22 meters. Centimeters and seconds: the ball travels along x, and y runs to the kicker's left. Spin is counterclockwise seen from above.
const O = [0, 0, BALLS.soccer.r], R = O[2], LINE = 2200, TURNS = 60 / TAU, KICK = aim([LINE, 60, 150], 1.05, { from: O, spin: [0, 0, 60] }), GOAL = [-36, 696], HIGH = 244, POST = R + 6, past = (p) => p[0] >= LINE + 45 || (p[0] >= LINE - 10 && Math.abs(p[1] - GOAL[0]) < POST); // a ball that meets the post stops there
const flights = new Map(), bend = (turns) => { const k = Math.round(turns * 20); if (!flights.has(k)) flights.set(k, fly({ from: O, v: KICK, spin: [0, 0, (k / 20) * TAU], until: past })); return flights.get(k); };
const MAIN = bend(TURNS), PLAIN = bend(0), GAP = 0.07, HERE = 8 * GAP, F = MAIN.at(HERE), SPINS = range(181, (i) => lerp(-5, 13, i / 180));
/** What becomes of a kick with this much spin, and how fast that is, in words. */
const fate = (turns) => { const y = bend(turns).end.p[1]; return y >= GOAL[0] + POST ? "goal" : y > GOAL[0] - POST ? "off the post" : "wide"; }, pace = (turns) => (Math.abs(turns) < 0.05 ? "no spin" : `${Math.abs(turns).toFixed(1)} turns a second`);
/** The sideways push of the air at time t, in newtons: how much the path is really bending there, times the weight of the ball. */
const shove = (f, t) => { const e = 0.02, a = f.at(t - e), b = f.at(t), c = f.at(t + e), v = [c[0] - a[0], c[1] - a[1]], n = Math.hypot(...v), m = [-v[1] / n, v[0] / n]; return { m, N: 0.43 * ((((a[0] - 2 * b[0] + c[0]) * m[0] + (a[1] - 2 * b[1] + c[1]) * m[1]) / (e * e)) / 100) }; };

// Everyone on the pitch
const mid = (y) => [899, y, 84], WALL = [-8, 40, 88, 136].map((y, i) => body({ ...POSES.stand, nod: 2 + (i % 2) * 3, look: [9, 4, -4, -8][i] }, { at: [915, y, 0], face: 180, hands: { L: mid(y - 4), R: mid(y + 4) } }));
const KEEPER = body({ lean: 20, nod: -12, armL: [42, 46, 34, 0], armR: [42, 46, 34, 0], legL: [40, 16, 52, 0], legR: [40, 16, 52, 0], gripL: 0, gripR: 0 }, { at: [2165, 400, 0], face: 180 }), KICKER = body(POSES.kick, { at: [-8, 28, 0], anchor: "footL", face: -3 });

// How it is seen: every view turns about the one ball that the page will move in on, which always sits at 0, 0
const put = (yaw, pitch) => { const q = space({ px: 1, look: {} }, { yaw, pitch }).p(F); return { yaw, pitch, at: [-q[0], -q[1]] }; };
const fit = (yaw, pitch, pts, [l, t, r, b]) => { const p = space({ px: 1, look: {} }, put(yaw, pitch)).p, q = pts.map(p), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]), x = Math.min(...xs) - l, y = Math.min(...ys) - t; return [x, y, Math.max(...xs) + r - x, Math.max(...ys) + b - y]; };
const MOUTH = GOAL.flatMap((y) => [[LINE, y, 0], [LINE, y, HIGH]]), FIELD = [...MOUTH, O, [LINE, -300, 150]], WIDEST = [LINE, -520, 0];

export default {
  ask: "How does a free kick bend around the wall?",
  live: true, still: 0.35,
  opening: { yaw: 0, pitch: 90, ty: 90, tp: 90, big: 1, chain: 1, plain: 0, air: 0, spin: 1, turn: 0, push: 0, all: 0, turns: TURNS, own: 0 },
  frame: [-76, -37, 112, 74], tall: [-40, -56, 80, 118],
  title: { set: { yaw: 86, pitch: 15, ty: 86, tp: 24, big: 1.8 }, frame: fit(86, 15, [...MOUTH, [260, 0, 0]], [230, 90, 210, 215]), tall: fit(86, 24, [[LINE, 330, HIGH], [LINE, -36, HIGH], [160, -40, 0]], [10, 110, 90, 30]), at: "bl", room: [0, 0, 1, 1] },
  beats: [
    { say: "The ball swings out past the end of the wall, then bends back into the goal. It is drawn too big here, to help you see it.", at: "r", room: [0, 0, 1, 1], set: { yaw: 83, pitch: 12, ty: 83, tp: 16, big: 1.4 }, frame: fit(83, 12, [[550, 0, 0], [LINE, 420, HIGH], [LINE, -36, HIGH]], [40, 85, 330, 130]), tall: fit(83, 16, [[760, 60, 0], [LINE, 150, HIGH], [LINE, -36, HIGH]], [20, 90, 60, 10]) },
    { say: "With no spin, the same kick goes straight on and misses.", at: "bl", set: { plain: 1, big: 1.8 }, frame: fit(0, 90, FIELD, [90, 60, 260, 90]), tall: fit(90, 90, [...FIELD, [LINE + 200, 0, 0]], [30, 60, 90, 90]) },
    { say: "Down close, the air parts almost evenly around a ball with no spin and streams off straight behind. Hardly anything pushes it to either side.", at: "r", set: { air: 1, spin: 0 }, frame: [-60, -31, 94, 62], tall: [-34, -46, 68, 96] },
    { say: "Now give it spin. Its skin drags the nearest air around. On the side that turns along with the passing air, the air clings on longer.", at: "r", set: { air: 1, turn: 1 }, frame: [-31, -21, 50, 33], tall: [-24, -26, 44, 56] },
    { say: "The ball throws the air one way. The air shoves it the other way.", size: "l", at: "r", set: { air: 1, push: 1 }, frame: [-64, -46, 100, 90], tall: [-44, -42, 84, 88] },
    { say: "The push lasts as long as the spin. It bends a ball that set off wide of the wall, bit by bit, all the way back to the goal.", at: "br", room: [0, 0, 1, 1], set: { yaw: 32, pitch: 62, ty: 80, tp: 58, big: 1.8, all: 1, plain: 1 }, frame: fit(32, 62, [...MOUTH, O], [120, 50, 200, 90]), tall: fit(80, 58, [...FIELD], [30, 50, 60, 90]) },
  ],
  play: { say: "Drag the ball to change its spin. Find the least spin that still scores, then kick it.", at: "bl", room: [0, 0, 1, 1], set: { yaw: 84, pitch: 20, ty: 84, tp: 44, big: 1.8, own: 1, turns: 11, all: 0, plain: 0 }, frame: fit(84, 20, [...MOUTH, WIDEST, O], [150, 75, 60, 290]), tall: fit(84, 44, [[LINE, 450, HIGH], [LINE, -36, HIGH], WIDEST, O], [20, 70, 40, 60]) },
  buttons: [{ name: "kick", label: "Kick", from: 7, lasts: 1.5, says: (s) => ({ goal: "The ball curls around the wall and into the goal", "off the post": "The ball curls around the wall and hits the post", wide: "The ball flies past the wall and misses the goal" })[fate(s.turns)] }],
  handles: [{ key: "turns", min: -5, max: 13, label: "Spin, in turns a second", from: 7, keeps: true, value: (s) => `${pace(s.turns)}${Math.abs(s.turns) < 0.5 ? "" : s.turns > 0 ? ", bending toward the goal" : ", bending away from the goal"}. The ball ${({ goal: "goes in", "off the post": "hits the post", wide: "misses" })[fate(s.turns)]}`, at: (s, env) => { const f = bend(s.turns); return seen(s, env.tall).p(f.at(f.T)); }, drag: (p, s, env) => { const q = seen(s, env.tall).p; let best = 0, near = Infinity; for (const n of SPINS) { const e = q(bend(n).end.p), d = Math.abs(e[0] - p[0]); if (d < near) { near = d; best = n; } } return best; } }],
  draw(g, s, env) {
    const { look, px, t: clock } = env, w = space(g, put(env.tall ? s.ty : s.yaw, env.tall ? s.tp : s.pitch)), P = w.p, up = on(w, [0, 0, 1]), span = env.view[2] - env.view[0], close = clamp((460 - span) / 220), wide = clamp((span - 210) / 250);
    const run = env.since.kick ?? Infinity, going = env.hands && run < 60, mine = s.own > 0.001, f = mine ? bend(s.turns) : MAIN, end = going ? clamp(run - 0.05, 0, f.T) : f.T * s.chain;
    mown(g, look, w, { wide: 275, from: -550 });
    if (wide < 1) rush(g, look, w, clock, 1 - wide);
    // the lines at this end of the pitch
    const box = (deep, half) => paint(g, look, P, [[LINE, 330 - half], [LINE - deep, 330 - half], [LINE - deep, 330 + half], [LINE, 330 + half]], { wide: 12 });
    box(550, 916); box(1650, 2016); paint(g, look, P, [[LINE, -3200], [LINE, 3800]], { wide: 12 }); paint(g, look, P, range(41, (i) => { const a = lerp(127, 233, i / 40); return [1100 + 915 * Math.cos(rad(a)), 330 + 915 * Math.sin(rad(a))]; }), { wide: 12, alpha: 0.95 * phase(env.tall ? s.tp : s.pitch, 36, 54) }); g.ellipse(P([1100, 330, 0]), 12, 12 * Math.sin(rad(w.pitch ?? s.pitch)), { fill: look.chalk });

    if (wide > 0) {
      const crowd = [[KEEPER, { top: "ash", bottom: "coal", band: "ash", shoe: "coal", sock: "ash", glove: "chalk", sleeve: 1 }], ...[...WALL].reverse().map((b, i) => [b, { top: "coal", bottom: "coal", band: "chalk", shoe: "chalk", sock: "coal", hair: ["short", "bun", "short", "short"][i], skin: i % 2 ? "skin" : "skin" }]), [KICKER, { top: "chalk", bottom: "coal", band: "clay", shoe: "clay", sock: "chalk", hair: "tail" }]];
      g.with({ alpha: 1 }, () => { net(g, look, w); });
      for (const [b] of crowd) shadowOf(g, look, P, b, { strength: 0.34 });
      // the shadows of the balls, then the people, then the balls
      chain(f, end, (p) => dark(g, look, P, p, s.big)); if (s.plain > 0.004) chain(PLAIN, PLAIN.T * s.plain, (p) => dark(g, look, P, p, s.big * 0.8));
      frameOf(w, look); for (const [b, kit] of crowd) athlete(w, look, b, kit); w.done();
    }
    if (s.plain > 0.004) { const e = PLAIN.T * s.plain; trail(g, look, P, PLAIN, { to: e, every: GAP, thick: 3, alpha: 0.5 * wide }); chain(PLAIN, e, (p, t) => ball(g, look, { at: P(p), r: R * s.big, ghost: 0.5, turn: undefined })); }
    if (mine) trail(g, look, P, PLAIN, { every: GAP, thick: 3, alpha: 0.4 * s.own });
    if (wide > 0) g.line(range(81, (i) => P(f.at((end * i) / 80))), { stroke: look.chalk, thick: 0.6 + 2.8 * wide, alpha: 0.85 * wide });

    const dir = Math.atan2(...["1", "0"].map((k) => { const a = P(MAIN.at(HERE - 0.01)), b = P(MAIN.at(HERE + 0.01)); return a[k] - b[k]; })); // the way the air streams past the ball
    if (s.air > 0.01 && close > 0) air(g, look, { at: [0, 0], r: R, dir, t: clock * 0.8, grip: 95, spin: -s.spin, alpha: s.air * close, thick: 0.05 });
    if (s.air > 0.01 && !env.tall) veil(g, env, look.turf, s.air * close, s.push);
    if (s.push > 0.01 && close > 0) { const { m, N: n } = shove(MAIN, HERE), a = P(F), b = P([F[0] + m[0], F[1] + m[1], F[2]]), u = [b[0] - a[0], b[1] - a[1]], k = 9 * n * s.push, back = polar(R * 2.5, dir), side = [u[0] * R * -0.55, u[1] * R * -0.55]; push(g, look, [u[0] * R * 0.72, u[1] * R * 0.72], [u[0] * k, u[1] * k], { thick: 5.2 }); push(g, look, [back[0] + side[0], back[1] + side[1]], [-u[0] * k, -u[1] * k], { thick: 5.2, color: look.air }); }
    if (s.all > 0.01) for (let i = 1; i * GAP < f.T - 0.03; i++) { const t = i * GAP, p = f.at(t), { m, N: n } = shove(f, t), a = P(p), b = P([p[0] + m[0], p[1] + m[1], p[2]]), k = 42 * n * smooth(part(s.all * 1.6, i * 0.04, i * 0.04 + 0.8)); push(g, look, a, [(b[0] - a[0]) * k, (b[1] - a[1]) * k], { thick: 9 }); }

    chain(f, end, (p, t, i) => { const lone = Math.abs(t - HERE) < 1e-6; ball(g, look, { at: P(p), r: R * s.big, ghost: going && t < end - 0.001 ? 0.35 : 0, turn: spun(up, (mine ? s.turns : TURNS) * TAU * t + (lone && !mine ? clock * 1.5 * s.spin * close : 0)) }); });
    if (s.turn > 0.01 && close > 0) sweep(g, look, P, { at: F, r: 7.2, from: 22, to: 22 + 145 * s.turn, wide: 1.5, alpha: 1 });
    if (mine) { const n = s.turns, q0 = f.at(3 * GAP), q = P([q0[0], q0[1] - 104, q0[2]]); if (Math.abs(n) > 0.4) sweep(g, look, P, { at: q0, r: 84, from: 165 - n * 9, to: 165 + n * 9, wide: 20, alpha: s.own }); g.label(`${pace(n)}\n${fate(n)}`, [q[0] + 16 * px, q[1] - 6 * px], { size: 18, bold: true, alpha: s.own, anchor: "start" }); }
  },
  notes: {
    answer: "The kicker's foot catches the ball off center, so it spins about ten times a second. The turning skin carries air farther around one side than the other, and throws it off at a slant. The ball pushes that air one way, and the air pushes the ball the other way. This is the Magnus effect.",
    meet: [["Tennis, 1672", "Isaac Newton wrote that he had often seen a tennis ball curve when it was struck with a slanted racket. Heinrich Magnus studied the effect in 1852, and it got his name."], ["The curveball", "A pitcher spins the ball forward, so the push points down. It drops more than the batter expects."], ["Ships without sails", "Rotor ships carry tall spinning cylinders. The wind bends around them and pushes the ship along. The first one crossed the Atlantic in 1926."], ["The golf drive", "The slanted club gives the ball backspin. The push points up and keeps it in the air for longer."]],
    number: ["3.5 m", "About how far to the side this free kick ends up because of its spin, over 22 meters, in one second."],
    wrong: ["A curling free kick turns at the last moment.", "The push starts when the ball leaves the foot and lasts for the whole flight. The bend looks sudden because the distance off the straight line grows faster and faster."],
    about: { name: "Magnus effect", wiki: "https://en.wikipedia.org/wiki/Magnus_effect" }, see: ["flight/airfoil", "sports/knuckleball", "sports/topspin", "sports/dimples"],
  },
};
const seen = (s, tall) => space({ px: 1, look: {} }, put(tall ? s.ty : s.yaw, tall ? s.tp : s.pitch));
/** One ball for every step of time up to `end`, and one at the end itself. */
function chain(f, end, draw) { let i = 0; for (; i * GAP < end - 0.02; i++) draw(f.at(i * GAP), i * GAP, i); draw(f.at(end), end, i); }
function dark(g, look, P, p, big) { const q = P(under(p)), a = P([0, 0, 0]), b = P([0, 1, 0]), c = P([1, 0, 0]), tip = Math.min(1, Math.hypot(b[1] - a[1], c[1] - a[1])); g.ellipse(q, R * big, R * big * tip, { fill: look.shadow, alpha: 0.27 }); }
/** The air thins out before it reaches the words beside it. */
function veil(g, { view: [x0, y0, x1, y1] }, color, a, early = 0) { const w = x1 - x0, l = x0 + w * (0.56 - 0.06 * early), r = x0 + w * (0.67 - 0.06 * early); g.rect(l, y0 - 1, x1 - l + 1, y1 - y0 + 2, { fill: g.linear([l, 0], [r, 0], [[0, alpha(color, 0)], [1, color]]), alpha: a }); }
/** The grass racing past under the ball, when the page flies along beside it. */
function rush(g, look, w, t, a) {
  const e = w.p([F[0] + 1, F[1], F[2]]), turn = Math.atan2(e[1], e[0]), L = 260, sets = [[], [], [], []];
  for (let i = 0; i < 260; i++) { const fast = 0.8 + 0.4 * hash(i, 4), x = mod(hash(i, 1) * L - t * 95 * fast, L) - L / 2, y = (hash(i, 2) - 0.5) * 210, l = 16 + 46 * hash(i, 3), h = [0.28, 0.32, 0.6, 0.7][i % 4]; sets[i % 4].push([[x, y], [x + l * 0.35, y - h], [x + l, y], [x + l * 0.35, y + h]]); }
  const tone = [[shade(look.turf, 0.16), 0.55], [shade(look.ground, -0.2), 0.45], [shade(look.turf, 0.1), 0.45], [shade(look.ground, -0.08), 0.45]];
  g.with({ rot: turn, alpha: a }, () => { for (const i of [3, 2, 1, 0]) g.poly(sets[i], { fill: tone[i][0], alpha: tone[i][1] }); });
}
/** The posts and the bar, 12 cm thick. */
function frameOf(w, look) { for (const y of GOAL) w.cylinder({ at: [LINE + 6, y, 0], r: 6, h: HIGH + 6, color: look.chalk, layer: y < 0 ? 1 : 0 }); w.cylinder({ at: [LINE + 6, GOAL[0] - 6, HIGH], r: 6, h: GOAL[1] - GOAL[0] + 12, axis: "y", color: look.chalk }); }
/** The net hangs from the frame and slopes down to the ground behind it. */
function net(g, look, w) {
  const P = w.p, x = LINE + 6, top = [x + 80, HIGH - 6], low = [x + 200, 0], back = (y, k) => P([lerp(top[0], low[0], k), y, lerp(top[1], low[1], k)]), n = 30, L = [];
  for (let i = 0; i <= n; i++) { const y = lerp(...GOAL, i / n); L.push([P([x, y, HIGH]), back(y, 0), back(y, 1)]); }
  for (let i = 0; i <= 10; i++) L.push([P([x, GOAL[0], HIGH * (1 - i / 10)]), back(GOAL[0], i / 10), back(GOAL[1], i / 10), P([x, GOAL[1], HIGH * (1 - i / 10)])]);
  for (let i = 1; i < 4; i++) L.push([P([x + i * 20, GOAL[0], HIGH]), P([x + i * 20, GOAL[1], HIGH])]);
  g.poly([P([x, GOAL[0], 0]), P([x, GOAL[1], 0]), back(GOAL[1], 1), back(GOAL[0], 1)], { fill: look.shadow, alpha: 0.16 }).line(L, { stroke: mix(look.chalk, look.ground, 0.25), width: 0.8, alpha: 0.6 });
}
