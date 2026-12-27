import { add, clamp, lerp, mod, part, smooth, sub, unit } from "../../engine/math.mjs";
import { G, R, ball, force, marble, print } from "./parts.mjs";
import { camera, flag, mat, moved, oak, pusher, rug, sky } from "./_inertia.mjs";

// A marble leaves a bar at 100 cm/s on each of four floors. SLOW: how hard the floor pushes back, in cm per second per second.
// Rolling costs about a fifth of its weight in deep wool, a sixteenth on a thin mat, a hundredth on oak, and nothing in space.
const V0 = 100, SLOW = [0.2 * G, 0.06 * G, 0.01 * G, 0], FLASH = 0.05, W = 15, SINK = 1.1, UP = [2.4 - SINK, 0.4, 0, 0], GRAMS = 56;
const roll = (t, a, v = V0) => { const u = a ? Math.min(t, v / a) : t; return v * u - (a * u * u) / 2; };
const STROKE = 0.12, DRAW = V0 / (Math.PI / 2 / STROKE); // the springs throw the bar forward in 0.12 s, so its speed grows with how far it was pulled
const view = (s, env) => camera(s.pitch + (env.tall ? 11 * (1 - s.turn) : 0), env.tall ? lerp(s.yaw, 90 - s.yaw / 2, s.turn) : s.yaw); // on a phone the lanes stand up, and the marbles roll away from you
/** Where the bar is behind its stop, and how long the marbles have been rolling. */
const start = (s, env) => { const t = env.since.go < 60 ? env.since.go : -1; return t < 0 ? { back: s.pull, t: null } : { back: s.pull * Math.cos((Math.PI / 2) * Math.min(1, t / STROKE)), t: Math.max(0, t - STROKE) }; };

let awake = true;

export default {
  ask: "Why does a rolling marble stop?",
  get live() { return awake; }, still: 3.1, // only the two night screens keep moving by themselves
  opening: { pitch: 24, yaw: -16, turn: 0, t: 0.2, push: 0, mat: 0, oak: 0, none: 0, dive: 0, pull: 0, ready: 0, band: 0 },
  frame: [-6, -8.5, 36, 15], tall: [-8, -24, 16, 31],
  title: { set: {}, frame: [5.5, -5.2, 16, 9.4], tall: [11.2, -5.6, 8.4, 12], at: "bl" },
  beats: [
    { say: "A marble rolls into deep wool. The strands in front have to bend out of its way, and they push back on it.", at: "tl", set: { pitch: 15, yaw: -6, t: 0.3, push: 1 }, frame: [16.6, -4.6, 13, 6.4], tall: [18.6, -5.4, 8.8, 11] },
    { say: "That push slows it down. A light flashes twenty times a second, and the prints crowd together until the marble stops.", at: "bl", set: { pitch: 52, yaw: 0, turn: 1, t: 0.52 }, frame: [-6, -8.5, 36, 15], tall: [-8, -24.5, 16, 28] },
    { say: "A second marble gets the same start on a thin woven mat. There is less wool to bend, so it pushes back less, and the marble rolls more than three times as far.", at: "tl", set: { pitch: 68, yaw: 0, turn: 1, t: 0.52, mat: 1 }, frame: [-8, -10.5, 100, 33], tall: [-8, -84, 31, 88] },
    { say: "Bare oak hardly bends. It still pushes back a little, and this marble would stop about five meters away.", at: "tl", set: { pitch: 68, yaw: 0, turn: 1, t: 0.52, mat: 1, oak: 1 }, frame: [-9, -10.5, 104, 47], tall: [-8, -84, 46, 92] },
    { say: "The last marble is far out in space, with no floor at all. Nothing pushes back, so the gaps never shrink.", at: "tl", set: { pitch: 68, yaw: 0, turn: 1, t: 0.52, mat: 1, oak: 1, none: 1 }, frame: [-10, -10.5, 108, 59], tall: [-8, -84, 60, 92] },
    { say: "It never slows down.", size: "l", at: "bl", flood: "night", set: { pitch: 68, yaw: 0, turn: 1, t: 0.52, mat: 1, oak: 1, none: 1, dive: 1 }, frame: [36, 28, 58, 27], tall: [31, -88, 22, 40] },
    { say: "A moving thing keeps its speed and direction, and a still thing stays still, until something pushes on it. That is inertia.", at: "bl", flood: "night", set: { pitch: 68, yaw: 0, turn: 1, t: 0.52, mat: 1, oak: 1, none: 1, dive: 1 }, frame: [31, 34, 70, 38], tall: [31, -92, 34, 52] },
    { say: "The floor pushes on the marble until it stops. Of these floors, the softest stops it soonest.", at: "tl", set: { pitch: 42, yaw: 24, turn: 1, t: 0.52, mat: 1, oak: 1, none: 1 }, frame: [-8, -34, 112, 66], tall: [-14, -70, 68, 92] },
  ],
  play: { say: "Pull the bar back, then let go. A flag marks where each marble will stop. Find a pull that stops the one on oak before it leaves the page. No pull stops the one in space.", at: "bl", set: { pitch: 68, yaw: 0, t: 0, mat: 0.5, oak: 0.5, none: 0.5, pull: DRAW, ready: 1, band: 1 }, frame: [-9, -14, 126, 74], tall: [-8, -74, 60, 92] },
  handles: [{ key: "pull", min: 2, max: 11.5, label: "How far the bar is pulled back, in centimeters", from: 9, value: (s) => { const [a, b, c] = SLOW.map((k) => Math.round(((V0 * s.pull) / DRAW) ** 2 / (2 * k))); return `Pulled back ${s.pull.toFixed(1)} centimeters. The marble will stop after ${a} centimeters in the wool, ${b} on the mat and ${c} on the oak. In space it never stops`; }, at: (s, env) => view(s, env)(-R - 1.2 - start(s, env).back, -1.5 * W, 3), drag: (p, s, env) => { const c = view(s, env); return -c.back(add(p, [0, 3 * c.cp]))[0] - R - 1.2; } }],
  buttons: [{ name: "go", label: "Let go", from: 9, lasts: 5 }],
  draw(g, s, env) {
    const { look } = env, cam = view(s, env), v = env.view, go = start(s, env), speed = lerp(V0, (V0 * s.pull) / DRAW, s.ready);
    const lane = [1, s.mat, s.oak, s.none], away = lane.map((p, i) => (i ? (1 - smooth(part(p, 0.12, 0.5))) * (34 + (env.tall ? (5 - v[1]) / cam.sp : v[2])) : 0)), clock = [s.t, ...[1, 2, 3].map((i) => part(lane[i], 0.5, 1) * [0, 1.75, 1.75, 0.9][i] + (i === 3 ? 1.3 * part(s.dive, 0, 0.5) : 0))];
    /** One lane: a flag where it will stop, a print for every flash so far, then the marble. */
    const run = (i) => {
      const y = -i * W, z = R + UP[i], a = SLOW[i], T = go.t ?? clock[i], end = a ? speed / a : 9, x = roll(T, a, speed) - go.back, list = [];
      if (s.ready && a) { const far = (speed * speed) / (2 * a), foot = cam(far, y + 1.6, UP[i] + (i ? 0 : 1.4)); if (foot[0] < v[2] + 9 && foot[1] > v[1] - 9) list.push([far, () => flag(g, look, foot, s.ready)]); }
      for (let k = 0; k < 90 && k * FLASH < end && k * FLASH < T - 1e-6; k++) {
        const q = roll(k * FLASH, a, speed), at = cam(q, y, z), room = clamp((roll((k + 1) * FLASH, a, speed) - q) / 3.4); if (at[0] > v[2] + 3 || at[1] < v[1] - 3) break;
        list.push([q, () => print(g, look, at, { turn: cam.roll(q / R), alpha: (0.3 + 0.7 * room) * (i < 3 ? 1 : 1 - part(s.dive, 0.5, 1)) })]);
      }
      const at = cam(x, y, z); if (i && i < 3) list.push([x, () => g.with({ at: cam(x + 0.7, y - 0.55, UP[i]) }, () => g.ellipse([0, 0], R * 1.02, R * Math.max(0.3, cam.sp), { fill: look.shadow, alpha: 0.32 }))]);
      return [...list, [x, () => marble(g, look, { at, turn: cam.roll(x / R) })]];
    }, show = (i) => run(i).forEach(([, draw]) => draw());
    const bar = (i) => pusher(g, look, cam, { x: -R - go.back - (1 - smooth(s.turn)) * 14, y: -i * W, wide: W, first: !i, last: i === 3 || lane[i + 1] < 0.5, strap: i && lane[i] >= 0.5 });
    // space opens beyond the floors, then takes the whole page while the floors leave it
    const deep = [[v[0], v[1]], [v[2], v[1]], [v[2], v[3]], [v[0], v[3]]].map((q) => cam.back(q)[1]), near = Math.min(...deep) - 2, edge = lerp(lerp(near, -2.5 * W, smooth(part(s.none, 0, 0.5))), Math.max(...deep) + 2, smooth(part(s.dive, 0, 0.8)));
    if (s.none > 0) sky(g, look, cam, edge, lerp(near - 9, -3.5 * W, s.band));
    const lift = cam(0, 40 * s.dive), floors = (fn) => { if (s.dive < 1) { g.env.view = [v[0] - lift[0], v[1] - lift[1], v[2] - lift[0], v[3] - lift[1]]; g.with({ at: lift }, fn); g.env.view = v; } };
    floors(() => {
      const x = roll(go.t ?? s.t, SLOW[0], speed) - go.back; rug(g, look, cam, { m: { x, sink: SINK, from: -3 - s.pull }, things: run(0) }); bar(0);
      if (s.mat > 0) moved(g, cam, away[1], () => { mat(g, look, cam, { y: -W, half: 6.9 }); bar(1); show(1); });
      if (s.oak > 0) moved(g, cam, away[2], () => { oak(g, look, cam, { y: -2 * W, half: 7 }); bar(2); show(2); });
      if (s.push > 0) { const c = cam(x, 0, R + UP[0]), f = (GRAMS * SLOW[0]) / 1e5, d = unit(sub(cam(-1), cam(0))), L = f * 34 * s.push; force(g, look, { at: add(add(c, d, -R * 1.02 - L), [0, R * 0.34]), dir: d, size: f * s.push, per: 34, thick: 0.34, alpha: part(s.push, 0.2, 0.5) }); }
    });
    if (s.none > 0) moved(g, cam, away[3], () => { if (s.dive < 0.5) bar(3); if (s.dive < 1) show(3); });
    // the one that is still going: it crosses the page again and again, its prints fade, and it passes a steel ball that never moves
    awake = s.dive > 0;
    if (s.dive > 0.35) {
      const [a, b] = env.tall ? [-v[3], -v[1]].map((q) => q / cam.sp) : [v[0], v[2]], L = b - a + 8, w = smooth(part(s.dive, 0.35, 1)), x = a - 4 + mod(17 * env.t, L) - (1 - w) * L, y = -3 * W;
      for (let q = Math.ceil((a - 2) / 5) * 5; q < b + 2; q += 5) { const age = mod(x - q, L) / L; print(g, look, cam(q, y, R), { turn: cam.roll(q / R), alpha: part(s.dive, x > q ? 0.5 : 0.85, 1) * (1 - age ** 1.5) * 0.95 }); }
      ball(g, look, { at: add(cam(66, y - (env.tall ? 12 : 21), R), cam(0, (s.dive - 1) * 50)) }); marble(g, look, { at: cam(x, y, R), turn: cam.roll(x / R) });
    }
  },
  notes: {
    answer: "Because the floor pushes back on it. Even a hard floor bends a little under a marble, and every bit of floor it presses down takes some of its speed. With nothing to push back, as in deep space, the marble would go on forever at the same speed. This is called inertia, and it is Newton's first law of motion.",
    meet: [["A braking bus", "Nothing throws you forward when a bus brakes. The bus slows down, and you keep going at the old speed until your feet, a strap or a seat slows you too."], ["A loose hammer head", "Knock the end of the handle on a bench. The handle stops, the heavy head keeps going, and it slides back down onto the wood. (Have the handle fixed before you swing it. A loose head can fly off.)"], ["Voyager 1", "It was launched in 1977 and is still leaving the Sun behind at about 17 kilometers a second. No engine is pushing it along."]],
    number: ["4×", "With the same steady push against it, twice the speed needs four times the distance to stop. It is why a car needs so much more road at 100 kilometers an hour than at 50."],
    wrong: ["A moving thing needs a push to keep moving.", "It needs a push to change. You pedal along a flat road only because air and tires keep pushing back on the bicycle."],
    about: { name: "Inertia", wiki: "https://en.wikipedia.org/wiki/Inertia" }, see: ["mechanics/bearing", "mechanics/static-friction", "spaceflight/rocket-thrust"],
  },
};
