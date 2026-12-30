import { lerp, part, range, smooth } from "../../engine/math.mjs";
import { G, floor, force, print } from "./parts.mjs";
import { BALL, FACE, HALF, HIGH, ROPE, TOP, ballAt, bowling, ceiling, line, nailed, rod, shadowed, stander, swung, when } from "./_energy.mjs";

// A side view, in centimeters: x from under the hook, heights from the floor. t: seconds since the ball was let go. rods, red: how far the brass and the red have come up. nail: 0 or 1, and peg is how far it sits under the hook. swept: 1 clears the last screen for the reader.
const FLASHES = range(37, (k) => k * 0.05), LIVE = 2 * HALF, SHOVE = 200;

export default {
  ask: "Why does the ball stop at your chin when it swings back?",
  live: true, still: 0.12, thumb: 5, strip: [1, 3, 5, 7],
  opening: { t: 0, prints: 0, string: 0, rods: 0, red: 0, hold: 0, nail: 0, peg: 120, pull: 0, run: 0, swept: 0, from: 50.7 },
  frame: [-290, -240, 560, 262], tall: [-285, -372, 300, 400],
  title: { set: { run: 1 }, frame: [-300, -214, 210, 140], tall: [-280, -230, 150, 210] },
  beats: [
    { say: "A bowling ball hangs from a long rope. Imagine holding it to your chin and standing very still. (Don't try it. One push or one step forward, and the ball hits your face.)", at: "br", set: { hold: 1 }, frame: [-300, -212, 380, 246], tall: [-285, -372, 300, 400] },
    { say: "Let go. It drops away, faster and faster, down to the bottom.", at: "br", set: { t: 0.917, prints: 1 }, frame: [-290, -240, 560, 262], tall: [-285, -372, 300, 400] },
    { say: "Then it climbs, slower and slower. It stops at chin height, as high as it started.", at: "bl", set: { t: HALF, prints: 1, string: 1 }, tall: [-46, -372, 300, 400] },
    { say: "Stand a brass rod under every pale ball. It shows how high the ball was there.", at: "br", set: { t: HALF, prints: 1, string: 1, rods: 1 }, tall: [-285, -372, 300, 400] },
    { say: "Push a red rod out of each one. It shows how much higher the ball's speed could still carry it.", at: "br", set: { t: HALF, prints: 1, string: 1, rods: 1, red: 1 } },
    { say: "Height turns into speed, and speed back into height. Together they always reach the same line. That total is called energy: potential energy in the height, kinetic energy in the speed.", at: "tl", set: { t: HALF, prints: 1, string: 1, rods: 1, red: 1 }, frame: [-110, -172, 150, 150], tall: [-120, -190, 120, 160] },
    { say: "The ball comes back to your chin, and stops.", size: "l", at: "tl", set: { t: 2 * HALF, string: 1 }, frame: [-280, -196, 100, 84], tall: [-286, -198, 84, 108], room: [0.34, 0.05, 1, 1] },
    { say: "Hammer a nail into the rope's way. The ball has to climb a steeper path, but it stops at the same height.", at: "tl", set: { t: HALF, nail: 1, prints: 1, string: 1 }, frame: [-290, -240, 560, 262], tall: [-86, -372, 300, 400], room: [0, 0.04, 1, 1] },
    { say: "Gravity gives the ball speed all the way down, and takes it all back on the way up. At your chin there is no speed left.", at: "br", set: { t: 2 * HALF, nail: 1, peg: -20, prints: 1, string: 1, pull: 1 }, tall: [-285, -372, 300, 400] },
  ],
  play: { say: "Try to hit the chin. Drag the ball back, then let it go or push it.", at: "bl", set: { swept: 1, hold: 1, pull: 0 }, frame: [-290, -240, 560, 262], tall: [-272, -372, 516, 400] },
  buttons: [{ name: "drop", label: "Let go", from: 10, lasts: 0.3 + 2 * HALF, says: "The ball swings away, comes back to where it started, and stops there" }, { name: "shove", label: "Push it", from: 10, lasts: 0.3 + 2 * HALF, says: "The ball got a push, so it comes back higher than it started" }],
  handles: [{ key: "from", min: 12, max: 50.7, label: "How far back the ball is pulled, in degrees", value: (s) => { const h = TOP - ROPE * Math.cos((s.from * Math.PI) / 180); return `The ball is ${Math.round(h)} centimeters above the floor, ${HIGH - h < 1 ? "level with the chin" : `${Math.round(HIGH - h)} below the chin`}`; }, from: 10, at: (s, env) => { const b = now(s, env); return [b.x, -b.h]; }, drag: (p) => Math.atan2(-p[0], p[1] + TOP) * (180 / Math.PI) }],
  draw(g, s, env) {
    const { look } = env, own = env.hands, run = own ? loose(s, env) : null, peg = !own && s.nail > 0.5 && s.peg > 1 ? Math.round(s.peg * 10) / 10 : 0, path = run ? run.run : swung(own ? { from: -s.from * (Math.PI / 180) } : { nail: peg });
    // The ball lays its prints down on the way out. If they are not to stay, it picks them up again on the way back
    const t = own ? (run ? run.t : 0) : when(path, s.t), kept = own ? t : s.t <= HALF ? t : s.prints < 1 ? when(path, 2 * HALF - s.t) : path.top * (1 - part(s.swept, 0, 0.48));
    const b = own ? now(s, env) : mixed(ballAt(path, t), ballAt(swung(), (env.t + 2 * HALF - 0.12) % LIVE), s.run), spots = FLASHES.map((k) => ({ k, ...ballAt(path, k) })), marks = spots.filter((m) => m.k <= kept + 0.001 && (own || m.k <= path.top));
    shadowed(g, look, b, { nail: peg }); nailed(g, look, s.nail, s.peg); ceiling(g, look);
    if (own || s.prints > 0) for (const m of marks) if (!own) print(g, look, [m.x, -m.h], { r: BALL, alpha: lerp(0.85, 0.22, s.rods) });
    line(g, look, FACE + 2, lerp(FACE + 2, 250, s.string * (own ? 1 : part(s.t, 0.9, HALF))));
    if (own) for (const m of marks) rod(g, look, m, { up: smooth(part(s.swept, 0.5, 1)), red: smooth(part(s.swept, 0.6, 1)) });
    else if (s.rods > 0.001) spots.forEach((m, i) => { const late = i / FLASHES.length; rod(g, look, m, { up: smooth(part(s.rods, late * 0.6, late * 0.6 + 0.4)), red: smooth(part(s.red, late * 0.6, late * 0.6 + 0.4)) }); });
    if (s.pull > 0.01 && !own) [3, 7, 11, 15, 18, 21, 25, 29, 33].forEach((i, j) => { const m = spots[i], k = smooth(part(s.pull, 0.4 + j * 0.04, 0.68 + j * 0.04)) * smooth(part(kept - m.k, 0, 0.15)); if (k > 0.02) force(g, look, { at: [m.x, -m.h], dir: [0, 1], size: 1, per: 34 * k, color: look.edge, thick: 2.6 }); });
    floor(g, look);
    stander(g, look, { hold: own ? (run ? 1 - part(run.t, 0, 0.3) : s.hold) * part(s.from, 44, 50) : s.hold * (s.t > HALF ? 1 : 1 - part(s.t, 0.02, 0.2)), duck: run ? run.duck : 0 });
    bowling(g, look, b, { nail: peg });
  },
  notes: {
    answer: "Because the ball can only climb as high as it fell. On the way down its height turns into speed, and on the way up the speed turns back into height. Let go at your chin without a push, and it stops at your chin, as long as you haven't leaned in. Nothing has added any energy, so it can go no farther.",
    meet: [["A roller coaster", "On a classic coaster the first hill is the highest. With no engine on board, the cars can't climb back above it."], ["A playground swing", "Sit still and each swing ends no higher than the last one. To go higher, you have to put energy in."], ["A pole vault", "The vaulter's run bends the pole, and the pole lifts the vaulter. Speed goes in and height comes out."]],
    number: ["4.6 m/s", "How fast the ball passes the bottom after falling 110 centimeters, an easy pace on a bicycle. A light ball on the same rope would pass at the same speed."],
    wrong: ["Energy gets used up.", "It only changes form. When the swings die down, the missing energy has not gone. It is in the air, the rope and the hook, which are now a tiny bit warmer."],
    about: { name: "Energy", wiki: "https://en.wikipedia.org/wiki/Conservation_of_energy" }, see: ["mechanics/pendulum", "sports/pumping-a-swing", "wheels/regenerative-braking"],
  },
};
const mixed = (p, q, k) => (k <= 0 ? p : k >= 1 ? q : { x: lerp(p.x, q.x, k), h: TOP - ROPE * Math.cos(lerp(p.a, q.a, k)), a: lerp(p.a, q.a, k), l: ROPE });
/** What the reader has let go of: which swing it is, how long ago, and how far the figure has ducked. */
function loose(s, env) {
  const { drop = Infinity, shove = Infinity } = env.since ?? {}, since = Math.min(drop, shove); if (since > 1e6) return null;
  const from = -s.from * (Math.PI / 180), run = swung({ from, push: shove < drop ? SHOVE : 0, lost: 0.006 }), t = Math.max(0, since - 0.3); return { run, t, duck: shove < drop && TOP - ROPE * Math.cos(from) + SHOVE ** 2 / (2 * G) > HIGH - 4 ? part(t, 2.2, 2.8) : 0 };
}
/** The ball on the last screen. */
function now(s, env) { const on = loose(s, env); return ballAt(on ? on.run : swung({ from: -s.from * (Math.PI / 180) }), on ? on.t : 0); }
