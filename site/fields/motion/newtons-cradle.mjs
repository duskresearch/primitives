import { clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { R, cradleBall, print } from "./parts.mjs";
import { D, HIT, L, LIFT, N, STEP, balls, block, hang, heat, moment, pose, shadows, swinging } from "./_cradle.mjs";

// Two cradles on the same rails, FAR apart on a wide page and NEAR on a phone. a, b: seconds since their balls were let go. slow: 1 looks inside the hit, u millionths of a second in. fan: later moments drop out below it. up: the second cradle's balls are lifted. run: it swings by itself. take: the balls of the second cradle fall back to rest, and the reader's are lifted.
const FAR = 43, NEAR = 36, DROP = 4, ROWS = 8, B = [FAR, 0], C = [NEAR, 0], place = (env) => (env.tall ? C : B), START = 0.17, BASE = 5;

export default {
  ask: "One ball goes in. Why does only one come out?",
  live: true, still: 0, thumb: 6, strip: [2, 4, 6, 9],
  opening: { a: 0, b: 0, slowA: 0, slowB: 0, fanA: 0, fanB: 0, u: STEP, printsA: 0, printsB: 0, n: 1, lift: LIFT, up: 0, run: 0, take: 0 },
  frame: [-16, -20, 46, 25], tall: [-15, -21, 32, 34],
  title: { set: { run: 1 }, on: "wood", frame: [-9.5, -11, 33, 16.4], tall: [-7.6, -25, 25, 38.6], room: [0, 0, 1, 0.72] },
  beats: [
    { say: "Five equal steel balls hang in a row, almost touching. Lift the first one.", at: "br", on: "wood", set: {}, frame: [-17, -21.8, 48, 27.4], tall: [-15.4, -33, 33, 56] },
    { say: "Let it go. The redder a ball is, the faster it moves.", at: "br", on: "wood", set: { a: HIT, printsA: 1 }, frame: [-16.5, -12.4, 36, 18], tall: [-15.5, -28, 27, 46] },
    { say: "It stops dead, and one ball flies out at the far end.", size: "l", at: "bc", on: "wood", set: { a: 2 * HIT, printsA: 1 }, frame: [-15.5, -21.8, 45, 31.4], tall: [-2.6, -32, 31.6, 52] },
    { say: "Look inside the hit. The steel gives a little, drawn here 100 times too deep. Halfway through, both balls move at half speed.", at: "l", on: "wood", set: { a: HIT, slowA: 1 }, frame: [-1.55, -3.5, 7.6, 6.7], tall: [-2.1, -7.4, 8.8, 13.8] },
    { say: "Then the steel springs back, and that pushes as hard again. The first ball stops. The second has the speed.", at: "l", on: "wood", set: { a: HIT, slowA: 1, u: 110 }, frame: [-1.55, -3.5, 7.6, 6.7], tall: [-1.7, -7.4, 8.8, 13.8] },
    { say: "Each row is 74 millionths of a second later. Every pair swaps in its turn, so the speed runs down the line while the balls stay put.", at: "r", set: { a: HIT, slowA: 1, fanA: 1 }, frame: [-5.4, -3.9, 27, 26.4], tall: [-3, -3.6, 21.4, 31] },
    { say: "The last ball has nothing in front of it. It keeps the speed and leaves.", at: "r", set: { a: HIT, slowA: 1, fanA: 1, b: HIT, up: 1, slowB: 1, fanB: 1 }, frame: [5.6, 17.2, 13.4, 13], tall: [8.4, 16, 11.4, 17] },
    { say: "Now let two balls go. They arrive a hair apart, so the row is hit twice and the speed runs through it twice.", at: "l", set: { a: HIT, slowA: 1, fanA: 1, b: HIT, up: 1, slowB: 1, fanB: 1 }, frame: [FAR - 2.6, -3.9, 27, 26.4], tall: [NEAR - 3, -3.6, 21.6, 31] },
    { say: "Two balls leave. Equal balls swap speeds when they hit, so each one that comes in sends one out.", at: "bc", on: "wood", set: { a: HIT, b: 2 * HIT, up: 1, printsB: 1 }, frame: [FAR - 15.5, -21.8, 45, 27.4], tall: [NEAR - 2.6, -32, 31.6, 52] },
  ],
  play: { say: "Lift the first ball as high as you like, then choose how many to let go. Find the number that never gives the middle ball a rest.", at: "bl", on: "wood", set: { a: HIT, take: 1, printsB: 0 }, frame: [FAR - 18, -21.8, 50, 27.4], tall: [NEAR - 15.2, -36, 44, 64] },
  buttons: [1, 2, 3].map((n) => ({ name: `go${n}`, label: `Let ${n} go`, from: 10, lasts: 0.8 + HIT * 10, set: { n }, says: ["One ball swings in, and one flies out at the far end", "Two balls swing in, and two fly out at the far end", "Three balls swing in and three fly out. The middle ball never rests"][n - 1] })),
  handles: [{ key: "lift", min: 12, max: 62, label: "How far the ball is lifted, in degrees", from: 10, value: (s) => `Lifted ${Math.round(s.lift)} degrees, ${(L * (1 - Math.cos((s.lift * Math.PI) / 180))).toFixed(1)} centimeters above the others`, at: (s, env) => cradleBall({ at: place(env) }, 0, now(s, env).a[0]), drag: (p, s, env) => Math.atan2(place(env)[0] - p[0], p[1] + L) * (180 / Math.PI) }],
  audioLabel: "Hear the click",
  audio(ac, out) {
    // steel on steel: a knock a ten-thousandth of a second long, and a little ring after it
    const long = Math.floor(ac.sampleRate * 0.05), buf = ac.createBuffer(1, long, ac.sampleRate), d = buf.getChannelData(0); let was = null;
    for (let i = 0, q = 7; i < long; i++) { q = (q * 16807) % 2147483647; const k = i / ac.sampleRate; d[i] = 0.9 * Math.sin(31000 * k) * Math.exp(-k * 1500) + 0.35 * (q / 1073741823.5 - 1) * Math.exp(-k * 2600) + 0.1 * Math.sin(52000 * k) * Math.exp(-k * 160); }
    return { update(s, env) {
      const [hits, hard] = knocks(s, env); if (was != null && hits > was) { const b = ac.createBufferSource(), v = ac.createGain(); b.buffer = buf; v.gain.value = clamp(hard / 5.5, 0.08, 1); b.connect(v); v.connect(out); b.start(); } was = hits;
    } };
  },
  draw(g, s, env) {
    const { look } = env, B = place(env), [x0, , x1] = env.view, near = (x) => x + 32 > x0 && x - 18 < x1, live = pose(swinging(1), (env.t + START) % (4 * HIT));
    if (near(0)) { const p = pose(swinging(1), s.a); one(g, look, [0, 0], { a: p.a.map((a, i) => lerp(a, live.a[i], s.run)), v: p.v.map((v, i) => lerp(v, live.v[i], s.run)) }, s.slowA, s.u, s.fanA, 1, s.printsA, s.a); }
    if (near(B[0])) one(g, look, B, now(s, env), s.slowB, s.u, s.fanB, 2, s.printsB, since(s));
    // the block sinks away while the rows of a hit open out below the balls
    const hung = [near(0) && [[0, 0], pose(swinging(1), s.a).a.map((a, i) => lerp(a, live.a[i], s.run))], near(B[0]) && [B, now(s, env).a]].filter(Boolean);
    block(g, look, BASE + 60 * fold(Math.max(s.fanA, s.fanB)), hung.flatMap(([at, a]) => a.map((q, i) => cradleBall({ at }, i, q))));
  },
  notes: {
    answer: "Because equal steel balls swap speeds when they hit. Take one hit at a time. The first ball stops and the second has its speed, then the second hits the third, and so on down the row. The last ball has nothing in front of it, so it flies off. Two balls in make two hits, so two fly out. The toy is called Newton's cradle.",
    meet: [["Pool", "Hit a line of touching balls straight on and the last one shoots away, while the others hardly move."], ["A jerk down a train", "When an engine starts to pull, the slack between the cars is pulled tight one coupling at a time, and you can hear the bang run down the train."], ["Sound", "Air passes sound along the same way. Each bit of air bumps the next and stays about where it was, while the push travels on."]],
    number: ["300 kg", "The weight that would press as hard as two of these balls do at the peak of a hit. Each ball weighs 176 grams, and the push is over in about a ten-thousandth of a second."],
    wrong: ["One ball in could send out two balls at half the speed.", "That would carry the same momentum but only half the energy, and hard steel wastes very little. In a real toy several balls can press on each other at once, and all of them end up swinging a little. In the simple picture on this page they hit one pair at a time, and equal balls swap speeds. They don't share them."],
    about: { name: "Newton's cradle", wiki: "https://en.wikipedia.org/wiki/Newton%27s_cradle" }, see: ["mechanics/pendulum", "sports/restitution"],
  },
};
/** The balls let go on the last screen: how many, and for how long. */
function loose(s, env) { const t = Math.min(env.since?.go1 ?? Infinity, env.since?.go2 ?? Infinity, env.since?.go3 ?? Infinity) - 0.8; return t > 0 && t < 1e6 ? [swinging(clamp(Math.round(s.n), 1, 3), s.lift, true), t] : null; }
/** The rows open late in the move there, and fold up early in the move away. Only then do the balls leave. */
const fold = (fan) => smooth(part(fan, 0.4, 1));
/** Seconds since the second cradle's balls were let go. */
const since = (s) => (s.take > 0 ? HIT * (2 - part(s.take, 0, 0.55)) : s.b <= HIT ? s.b : HIT + (s.b - HIT) * part(1 - s.fanB, 0.5, 1));
/** The five balls of the second cradle: in the story, held up by the reader, or swinging since a button was pressed. */
function now(s, env) {
  const on = env.hands && loose(s, env); if (on) return pose(...on);
  const { a, v } = pose(swinging(2), since(s)), still = s.up * (1 - part(s.take, 0.3, 0.55)), k = smooth(part(s.take, 0.5, 1)); return { a: a.map((q, i) => q * still - (i < 3 ? s.lift * (Math.PI / 180) * smooth(clamp(s.n - i)) * k : 0)), v: v.map((q) => q * still) };
}
/** How many hits there have been, and how hard the last one was. */
function knocks(s, env) { const on = env.hands && loose(s, env); if (on) { pose(...on); const past = on[0].hits.filter((h) => h[0] < on[1]); return [past.length, past.at(-1)?.[1] ?? 0]; } return [s.run > 0.5 ? Math.floor((env.t + START + HIT) / (2 * HIT)) : (s.a > HIT + 0.002) + (s.b > HIT + 0.002), 5.5]; }
/** One cradle, and under it the moments of its hit, each row STEP millionths of a second later. */
function one(g, look, at, p, slow, u, open, n, prints, t) {
  const fan = fold(open);
  const m = moment(n, lerp(u, 0, fan)), a = p.a.map((q, i) => lerp(q, Math.asin(m.x[i] / L), slow)), v = p.v.map((q, i) => lerp(q, m.v[i], slow)), [, y0, , y1] = g.env.view;
  const rows = range(ROWS - 1, (j) => { const k = j + 1, w = moment(n, lerp(u, k * STEP, fan)), y = at[1] + k * DROP * fan; return { y, c: w.x.map((x, i) => [at[0] + i * D + x, y]), v: w.v }; }).filter(({ y }) => fan > 0.001 && y > y0 - R - 3 && y < y1 + R);
  if (prints > 0) { const run = swinging(n); for (let k = 0; k * 0.05 < t - 0.004; k++) { const q = pose(run, k * 0.05); q.a.forEach((b, i) => { if (Math.abs(b) > 0.02) print(g, look, cradleBall({ at }, i, b), { color: heat(look, q.v[i]), alpha: prints * lerp(1, 0.5, part(t - k * 0.05, 0.1, 0.35)) }); }); } }
  hang(g, look, at, a, v, () => { shadows(g, look, rows.flatMap((r) => r.c)); for (const r of rows.toReversed()) balls(g, look, r.c, r.v); });
}
