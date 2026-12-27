// One wooden bat, seen from above, and one ball that can meet it anywhere along its length.
// The two slowest ways this bat can bend were worked out from its own outline (BAT) as a free bar of ash: 164 and 582 shakes a second.
// They are written here as sums of Legendre polynomials over its length. A hit at u starts each of them in proportion to how far the bat swings at u.
import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, dot, lerp, part, perp, range, smooth, sub, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { BALLS, BAT, ball, bat, mown, spun } from "./parts.mjs";
import { glove, lawn, tape } from "./_sweet-spot.mjs";

const BEND = [[0.0375, -0.6149, 2.6119, -1.1038, 0.018, 0.2637, -0.1214, -0.0231, 0.0412, -0.0071, -0.0075, 0.0024, 0.0007], [0.4958, -0.7586, 0.1061, 2.9201, -2.2157, 0.2479, 0.6764, -0.4724, 0.016, 0.1389, -0.0584, -0.0133, 0.0122]];
const mode = (n) => { const tab = range(201, (i) => { const x = i / 100 - 1; let a = 1, b = x, s = BEND[n][0] + BEND[n][1] * x; for (let k = 1; k < 12; k++) { [a, b] = [b, ((2 * k + 1) * x * b - k * a) / (k + 1)]; s += BEND[n][k + 1] * b; } return s; }); return (u) => { const i = clamp(u) * 200, j = Math.min(199, Math.floor(i)); return lerp(tab[j], tab[j + 1], i - j); }; };
const F1 = mode(0), F2 = mode(1), STILL = 0.778, HELD = 0.209, LEN = 84, RB = BALLS.baseball.r;
const OUTLINE = through(BAT, 14), thick = (u) => { let i = 1; while (i < OUTLINE.length - 1 && OUTLINE[i][0] < u) i++; const a = OUTLINE[i - 1], b = OUTLINE[i]; return lerp(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0] || 1))); };
/** How far the bat is bent at x, when it was hit at u, at a moment of the shake (one turn is one slow bend and back). Drawn far larger than life. held: the hands hold the handle back. */
const SIZE = 1.9, held = (x) => (x < HELD ? lerp(0.45, 1, x / HELD) : 1), bent = (x, u, turn) => -SIZE * held(x) * (F1(u) * F1(x) * Math.sin(turn) + 0.24 * F2(u) * F2(x) * Math.sin(3.556 * turn));
/** How fast the ball leaves, from the weight of the bat, where it balances, and the part of the blow that goes into shaking it. Used only to compare one ball with another. */
const leaves = (u) => { const z = (u * LEN) / 100, stiff = 1 / 1.0155 + (z - 0.566) ** 2 / 0.0409, vb = (30 * (z + 0.15)) / 0.84; return (1.5 * (36 + vb)) / (1 / 0.145 + stiff + 0.9 * F1(u) ** 2 + 0.72 * F2(u) ** 2) / 0.145 - 36; };
const FAR = 46 / leaves(0.79), reach = (u) => Math.max(1, leaves(u) * FAR); // how far each ball gets in the same short time

const told = (u) => { const k = Math.abs(F1(u)) + 0.3 * Math.abs(F2(u)); return `${Math.round((1 - u) * LEN)} centimeters from the tip. The bat ${k < 0.2 ? "hardly shakes" : k < 0.7 ? "shakes a little" : "shakes hard"}, and the ball leaves at ${Math.min(100, Math.round((100 * leaves(u)) / leaves(0.79)))} percent of the best speed`; };

const dir = (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)], up = (d) => [d[1], -d[0]];
/** The page point u of the way along the bat and v cm to the side the ball comes from. */
const spot = (deg, u, v = 0) => { const d = dir(deg); return add([d[0] * (u - STILL) * LEN, d[1] * (u - STILL) * LEN], up(d), v); };
const see = (deg, u, v, w, h, x = 0.5, y = 0.5) => { const q = spot(deg, u, v); return [q[0] - w * x, q[1] - h * y, w, h]; };
const lean = (s, env) => (env?.tall ? s.tt : s.turn), ballAt = (s, env) => spot(lean(s, env), s.u, thick(s.u) + RB + lerp(s.b, reach(s.u), s.go));

export default {
  ask: "Why does a ball hit on the sweet spot fly far, and never sting your hands?", live: true, still: 0.28,
  opening: { turn: 0, tt: -76, u: 0.97, b: 90, amp: 0, blur: 0, mark: 0, mark2: 0, go: 0, pair: 0 },
  frame: see(0, 0.5, 0, 104, 62), tall: see(-76, 0.5, 0, 64, 100),
  title: { set: { turn: -17, tt: -62, amp: 1, blur: 1, mark: 1, b: 3 }, frame: see(-17, 0.53, -2, 88, 55, 0.5, 0.52), tall: see(-62, 0.56, 4, 60, 92), at: "br", room: [0, 0.03, 1, 0.97] },
  beats: [
    { say: "A ball meets the bat out near the tip. It stays for about a thousandth of a second.", set: { turn: -14, tt: -84, b: 0 }, frame: see(-14, 0.9, 3, 36, 24), tall: see(-84, 0.88, 3, 24, 32), at: "l", room: [0.3, 0, 1, 1] },
    { say: "Then the ball is gone, and the bat goes on shaking. It bends one way and back about 170 times a second. The bends are drawn far too big here.", set: { turn: 0, amp: 1, blur: 1 }, frame: see(0, 0.5, -3, 96, 44), tall: see(-76, 0.52, 0, 62, 100), at: "tl" },
    { say: "The thin end whips hardest, and it is in your hands. Shaking like this is what stings.", set: { turn: 24, tt: -70, amp: 1, blur: 1 }, frame: see(24, 0.16, 0, 46, 29, 0.42, 0.5), tall: see(-70, 0.14, -2, 30, 40), at: "tr", room: [0, 0.05, 1, 1] },
    { say: "Two places\nstay still.", size: "l", set: { turn: -8, tt: -80, amp: 1, blur: 1, mark: 1, mark2: 1 }, frame: see(-8, 0.5, -4, 92, 54), tall: see(-80, 0.52, 0, 60, 100), at: "br", room: [0, 0, 1, 0.92] },
    { say: "To start this shake, a ball has to push on a part that swings. Here nothing swings, so the ball cannot start it.", set: { turn: -30, tt: -56, u: STILL, b: 0, amp: 1, blur: 1, mark: 1, mark2: 1 }, frame: see(-30, 0.78, 3, 36, 23, 0.62, 0.52), tall: see(-56, 0.78, 3, 24, 32), at: "tl", room: [0, 0, 1, 1] },
    { say: "The pale ball was hit at the tip. On the sweet spot the bat hardly shakes, so your hands feel almost nothing, and the effort that would have shaken the wood sends the ball farther.", set: { u: STILL, b: 0, go: 1, amp: 1, blur: 1, mark: 1, mark2: 1, pair: 1 }, frame: see(0, 0.5, 25, 100, 74), tall: see(-76, 0.54, 18, 77, 102), at: "l", room: [0.13, 0, 1, 1] },
  ],
  play: { say: "Drag the ball along the bat. Find the place where the shaking dies and the ball flies farthest.", set: { u: 0.93, b: 0, go: 1, amp: 1, blur: 1, mark: 1, mark2: 1, pair: 0 }, frame: see(0, 0.5, 25, 100, 74), tall: see(-76, 0.54, 18, 77, 102), at: "l", room: [0.13, 0, 1, 1] },
  handles: [{ key: "u", min: 0.46, max: 0.99, label: "Where the ball meets the bat, from the middle to the tip", from: 7, value: (s) => told(s.u), at: ballAt }],
  draw(g, s, env) {
    const { look } = env, px = g.px, deg = lean(s, env), d = dir(deg), n = up(d), knob = spot(deg, 0), tip = spot(deg, 1), side = dot(perp(d), n), now = env.t * TAU * 0.62, P = (u, v) => spot(deg, u, v);
    mown(g, look, space(g, { yaw: 24, pitch: 90 }), { wide: 46, from: 12 }); lawn(g, look);
    const turnOf = (j, m) => (j / m) * TAU + 0.35, D = (x, turn) => bent(x, s.u, turn) * s.amp, live = (x) => D(x, now), wood = (turn, o) => bat(g, look, knob, tip, { bend: (x) => D(x, turn) * side, ...o });
    const shape = (turn, off = [0, 0]) => { const l = OUTLINE.map(([u, r]) => [u, r, D(u, turn)]); return [...l.map(([u, r, k]) => add(P(u, k + r), off)), ...l.reverse().map(([u, r, k]) => add(P(u, k - r), off))]; }, SHADE = [6.2, 7.4];
    // shadows on the grass
    g.poly(shape(now, SHADE), { fill: look.shadow, alpha: 0.42 });
    const ballOff = lerp(s.b, reach(s.u), part(s.go, 0.3, 1)), c = P(s.u, thick(s.u) + RB + ballOff), cast = (p, a) => g.ellipse(add(p, SHADE), RB, RB, { fill: look.shadow, alpha: 0.4 * a }); cast(c, 1);

    // the arms of the batter, coming in from below
    const grip = [4.8 / LEN, 11.5 / LEN], hold = grip.map((u) => P(u, live(u))), arm = (p, ang, long, elbow) => {
      const q = add(p, dir(deg + ang), long), e = add(q, dir(deg + ang + elbow), 60), m = (a, b, k) => add(a, sub(b, a), k), v = sub(q, p), f = perp(v).map((x) => x / long);
      const rod = (l, t, col) => g.line(l, { thick: t + 2.6 * px, stroke: look.edge }).line(l, { thick: t, stroke: shade(col, -0.2) }).line(l.map((z) => add(z, [-0.12 * t, -0.12 * t])), { thick: t * 0.62, stroke: col });
      g.line([p, q, e].map((z) => add(z, SHADE)), { thick: 8, stroke: look.shadow, alpha: 0.3 });
      return () => { rod([q, e], 9.6, look.chalk); const a = m(p, q, 0.06), b = m(p, q, 0.55); g.poly([add(a, f, 2.7), add(b, f, 4.1), add(q, f, 4.4), add(q, f, -4.4), add(b, f, -4.1), add(a, f, -2.7)], { fill: look.skin, stroke: look.edge, width: 1.4 }); g.line([add(m(p, q, 0.14), f, 1.2), add(m(p, q, 0.9), f, 2.2)], { thick: 1.5, stroke: shade(look.skin, 0.18), alpha: 0.8 }); rod([q, m(q, e, 0.12)], 9.6, look.chalk); };
    };
    const arms = [arm(hold[0], 128, 25, -22), arm(hold[1], 74, 26, 24)];

    // every place the bat passes through, as one long exposure
    const stir = clamp((Math.abs(F1(s.u)) + 0.3 * Math.abs(F2(s.u))) * 6) * s.blur * clamp(s.amp * 3), M = 10;
    if (stir > 0.01) for (let j = 0; j < M; j++) wood(turnOf(j, M), { ghost: 0.02, alpha: 0.17 * stir });
    if (stir > 0.01) for (const q of [Math.PI / 2, -Math.PI / 2]) g.poly(shape(q), { stroke: look.ash, width: 1.2, alpha: 0.6 * stir });
    const along = (u, off) => sub(P(u + 1 / LEN, off(u + 1 / LEN)), P(u, off(u))), throwing = clamp(stir) * clamp((0.075 - px) / 0.03) ;
    if (throwing > 0.01) for (const q of [Math.PI / 2, -Math.PI / 2]) g.with({ alpha: throwing * 0.55 }, () => grip.forEach((u) => glove(g, look, { at: P(u, D(u, q)), along: along(u, (x) => D(x, q)), color: mix(look.chalk, look.ground, 0.5), plain: true }).front()));
    const hands = grip.map((u, i) => glove(g, look, { at: hold[i], along: along(u, live), toward: dir(deg + [128, 74][i]) }));
    arms.forEach((f) => f()); hands.forEach((h) => h.behind());
    wood(now); tape(g, look, { P, off: live, thick });
    // the bands painted on the still places
    const band = (u, k) => { if (k < 0.01) return; const h = 1.25 / LEN, e = range(7, (i) => lerp(u - h, u + h, i / 6)), r = (x) => thick(x) * 1.012, to = lerp(-1, 1, smooth(k)), ring = (lo, hi) => [...e.map((x) => P(x, live(x) + r(x) * hi)), ...[...e].reverse().map((x) => P(x, live(x) + r(x) * lo))]; g.poly(ring(-1, to), { fill: shade(look.clay, -0.12) }); if (to > -0.3) g.poly(ring(-0.3, Math.min(to, 0.9)), { fill: look.clay }); if (to > 0.72) g.poly(ring(0.42, 0.72), { fill: shade(look.clay, 0.34), alpha: 0.8 }); g.poly(ring(-1, to), { stroke: look.edge, width: 1.2 }); };
    band(STILL, part(s.mark, 0, 0.75)); band(HELD, part(s.mark2, 0.25, 1));
    hands.forEach((h) => h.front());

    // the balls, and the way they came. Every dash lasts the same time.
    const path = (u, off, a) => { const step = reach(u) / 6, v0 = thick(u) + RB, l = range(12, (i) => [i * step, Math.min(off - RB * 1.3, (i + 0.55) * step)]).filter(([p, q]) => q > p); if (l.length && a > 0.01) g.line(l.map(([p, q]) => [P(u, v0 + p), P(u, v0 + q)]), { stroke: look.chalk, thick: 0.8, alpha: a, cap: "butt" }); };
    if (s.go > 0.01) { if (env.hands) g.line(range(56, (i) => { const u = lerp(0.46, 0.99, i / 55); return P(u, thick(u) + RB + reach(u)); }), { stroke: look.chalk, width: 1.3, alpha: 0.4, dash: [2, 6] }); path(s.u, ballOff, s.go); }
    if (s.pair > 0.01) { const k = 0.97, off = reach(k) * smooth(part(s.pair, 0.3, 1)), p = P(k, thick(k) + RB + off); cast(p, 0.6 * part(s.pair, 0.3, 1)); path(k, off, 0.55 * s.pair); ball(g, look, { at: p, r: RB, kind: "baseball", ghost: 0.5, alpha: clamp((s.pair - 0.3) * 5) }); }
    const press = clamp(1 - Math.abs(ballOff) / 5);
    ball(g, look, { at: add(c, n, -0.5 * press), r: RB, kind: "baseball", squash: 0.24 * press, down: Math.atan2(-n[1], -n[0]), turn: spun([0.3, 0.9, 0.2], ballOff * 0.05, spun([0, 0, 1], 0.5)) });
  },
  notes: {
    answer: "A blow makes a bat bend back and forth, and the shaking handle stings. But the bat swings around two places that stay still. A ball that lands on the one in the thick part pushes where nothing swings, so it cannot start the shake. Your hands feel little, and more of the effort goes into the ball.",
    meet: [
      ["Xylophones", "The cords that carry the bars run through their two still places, a little more than a fifth of the way in from each end. Anywhere else they would choke the note."],
      ["At home", "Hang a wooden bat from two fingers a little below the knob and tap it along its length. The buzz in your fingers fades about 18 centimeters from the tip, then comes back."],
      ["Cricket", "Players say a good shot came out of the middle of the bat. The place they mean is much nearer the bottom."],
      ["Cold mornings", "Cold wood is more brittle. A pitch that meets the bat close to the hands makes it shake hard, and the thin handle can snap."],
    ],
    number: ["18 cm", "About how far from its tip a wooden baseball bat stays still when it shakes in its slowest way."],
    wrong: ["The sweet spot is one exact point.", "It is a stretch 5 to 8 centimeters long. A bat can shake in several ways at once, and each way has its own still places. Near the thick end they lie close together."],
    about: { name: "Sweet spot (sports)", wiki: "https://en.wikipedia.org/wiki/Sweet_spot_(sports)" }, see: ["music/standing-wave", "music/resonance", "sports/restitution", "motion/center-of-mass"],
  },
};
