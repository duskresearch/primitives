// The balance wheel. A spring pulls a heavy rim to the middle, the rim runs past, and the two trade the same push back and forth.
// How long one swing takes is worked out from the metal in the rim and the length of the spring (see _balance-wheel.mjs).
import { space } from "../../engine/solid.mjs";
import { TAU, deg, easeOut, lerp, mod, part, polar, rad, smooth, solve } from "../../engine/math.mjs";
import { dial, hands } from "./parts.mjs";
import { PSI, WEIGHT, arm, lever, pace, rim, spring, track, weightAt } from "./_balance-wheel.mjs";

const AMP = 270, STUD = Math.PI, FIRST = TAU / WEIGHT.n / 2; // the wheel swings three quarters of a turn each way. FIRST is where the blue weight sits at rest
const psiOf = (pin) => lerp(PSI[0], PSI[1], pin);
const HOUR = solve((o) => pace(o, PSI[0]) - 23 / 24, 0, 1), BACK = solve((p) => pace(HOUR, psiOf(p)) - 1, 0, 1); // weights out this far lose an hour a day, and a spring this short wins it back
const FACE = 106; // the small dial, larger on a phone, where it sits below the wheel

/** One wheel with its spring, arm and lever, in a space of its own. yaw turns the whole thing, roll tips it on the page. o: { x, y, roll, yaw, pitch, th, go, out, path, psi, reach, lift } */
function one(g, K, o) {
  const { pitch, th, go = 0, out = 0, path = 0, psi = 0, reach = 168, lift = 0 } = o, Y = rad(o.yaw ?? 0), roll = o.roll ?? 0, c = Math.cos(roll), s = Math.sin(roll), se = Math.sin(rad(pitch)), ce = Math.cos(rad(pitch));
  const up = 0.85 * ce - 0.5 * se, near = 0.5 * ce + 0.85 * se, lx = -0.55 * c - up * s, lu = -0.55 * -s + up * c; // the light stays at the upper left when the wheel is tipped
  g.with({ at: [o.x ?? 0, o.y ?? 0], rot: roll }, () => {
    const w = space(g, { yaw: 0, pitch, at: [0, 14 * ce], light: [lx, lu * se - near * ce, lu * ce + near * se] });
    if (path > 0.02) track(w, K, { out, alpha: path });
    rim(w, K, { th: th + Y, go, out });
    spring(w, K, { at: [0, 0, 19], th, psi: lift > 0.55 ? psi : 0, stud: STUD, spin: Y, held: (deg(th) / AMP) ** 2 });
    arm(w, K, { at: [0, 0, 29], stud: STUD + Y, long: reach });
    if (lift > 0) lever(w, K, { at: [0, 0, 38 + 900 * (1 - easeOut(part(lift, 0, 0.55)))], psi, stud: STUD + Y });
    w.done();
  });
}
const pitchOf = (s, env) => s.pitch + (env.tall ? s.rise : 0);
/** The page point of a place on the main wheel (r from its middle, at angle q, z above the rim's foot), and the angle on the wheel under a page point. */
const aside = (s, env) => (env.tall ? 58 * smooth(s.three) - 34 * smooth(s.dial) : 0); // where the main wheel stands on a phone, to leave room for its company
const spot = (s, env, r, q, z) => { const a = rad(pitchOf(s, env)), [x, y] = polar(r, q + rad(s.yaw), [aside(s, env), 0]); return [x, -y * Math.sin(a) - (z - 14) * Math.cos(a)]; };
const under = (p, s, env) => { const c = spot(s, env, 0, 0, 4.5); return Math.atan2(-(p[1] - c[1]) / Math.sin(rad(pitchOf(s, env))), p[0] - c[0]) - rad(s.yaw); };

const reachOf = (s, env) => (env.tall ? lerp(s.reach, 160, Math.max(smooth(s.three), smooth(s.tip))) : s.reach);
const daily = (s) => { const m = Math.round(1440 * (pace(s.out, psiOf(s.pin)) - 1)); return m ? `${m < 0 ? "loses" : "gains"} ${Math.abs(m)} minute${Math.abs(m) === 1 ? "" : "s"} a day` : "keeps time"; };
const TOP = { yaw: -90, pitch: 84, reach: 420 }, SET = { yaw: 0, pitch: 66, dial: 1, reach: 420 };
export default {
  ask: "How can a wheel that only swings back and forth keep a watch on time?",
  live: true, still: 0.62, strip: [2, 3, 6, 8],
  opening: { yaw: -146, pitch: 42, rise: 0, a: 0, live: 1, free: 1, out: 0, pin: 0, lift: 0, dial: 0, three: 0, tip: 0, reach: 168 },
  frame: [-190, -150, 380, 300], tall: [-170, -200, 340, 400],
  title: { frame: [-116, -84, 232, 172], room: [0.42, -0.03, 1.13, 0.77], tall: [-116, -104, 166, 236], tallRoom: [0, 0.02, 1, 0.68], set: { reach: 420, rise: 18 } },
  beats: [
    { say: "This wheel turns one way, stops, and turns back. In many older watches it makes five swings a second. Here it makes one, so that you can follow it.", at: "l", frame: [-122, -122, 244, 244], room: [0.38, 0.02, 1.17, 0.98], tall: [-112, -196, 224, 316], set: TOP },
    { say: "A blue spring, as thin as a hair, is fixed to the middle of the wheel. Its outer end is pinned and can’t move.", at: "bl", frame: [-70, -44, 120, 74], tall: [-54, -76, 88, 140], set: { yaw: -40, pitch: 42, rise: 14, reach: 420 } },
    { say: "Turn the wheel and the spring winds up. The farther you turn it, the harder it pulls back.", at: "r", frame: [-130, -130, 260, 260], tall: [-108, -190, 216, 312], set: { ...TOP, live: 0, a: -AMP, free: 0 } },
    { say: "Let go. Back at the middle the spring is slack, but the heavy rim is moving fast by now, and it runs straight on.", at: "bl", frame: [-112, -52, 224, 118], room: [0.03, 0.06, 0.97, 0.86], tall: [-70, -120, 120, 210], set: { yaw: -112, pitch: 27, rise: 26, live: 0, a: 0, reach: 420 } },
    { say: "On the far side it pulls the spring open, slows down and stops. Then the spring pulls it back, and the next swing begins.", at: "bl", frame: [-306, -164, 612, 290], room: [0, 0.02, 1, 0.86], tall: [-172, -326, 344, 646], tallRoom: [0, 0.05, 1, 0.83], set: { ...TOP, live: 0, a: 0, three: 1 } },
    { size: "l", say: "Push the weights outward, and the watch loses an hour a day.", at: "tl", frame: [-150, -130, 528, 262], room: [0.01, 0.28, 0.99, 1], tall: [-184, -136, 368, 512], tallRoom: [0, 0.2, 1, 0.99], set: { ...SET, out: HOUR } },
    { say: "The weights have farther to go, so each swing takes longer. Hold the spring here, and only the blue part can bend. A shorter spring pulls harder, and the watch is right again.", at: "bl", frame: [-146, -128, 522, 256], tall: [-184, -136, 368, 512], tallRoom: [0, 0.07, 1, 0.8], set: { ...SET, out: HOUR, lift: 1, pin: BACK } },
    { say: "Whichever way up the watch is, the weights stay put and the spring keeps its length. So every swing takes almost exactly the same time, and the watch only has to count them.", at: "bl", frame: [-330, -146, 650, 290], room: [0, 0.04, 1, 0.86], tall: [-128, -316, 256, 620], tallRoom: [0, 0.03, 1, 0.8], set: { yaw: -90, pitch: 54, tip: 1, reach: 420 } },
  ],
  play: { say: "Pull the weights all the way out. Then find the place for the lever that brings the hands back to noon.", at: "bl", frame: [-150, -166, 526, 312], tall: [-184, -164, 368, 526], tallRoom: [0, 0.07, 1, 0.78], set: { ...SET, out: 0.85, lift: 1, pin: 0.3, tip: 0 } },
  draw(g, s, env) {
    const K = env.look, tall = env.tall, pitch = pitchOf(s, env), psi = psiOf(s.pin * smooth(part(s.lift, 0.5, 1))), face = tall ? 128 : FACE; // the lever lands first, then turns
    const n = env.t; // one swing a second. Moving the weights changes that by a few parts in a hundred, too little to see, so a dial shows what it adds up to in a day
    const th = lerp(rad(s.a), rad(AMP) * Math.sin(Math.PI * n), s.live), go = lerp(s.free * Math.sqrt(Math.max(0, 1 - (s.a / AMP) ** 2)), Math.cos(Math.PI * n), s.live);
    if (s.dial > 0.002) { // the watch this wheel belongs to, a day later
      const off = 24 * (pace(s.out, psi) - 1), w = space(g, { yaw: 0, pitch, at: tall ? [lerp(700, 55, smooth(s.dial)), 246] : [lerp(1100, 262, smooth(s.dial)), 0] });
      dial(w, K, { at: [0, 0, 0], r: face, h: 8 }); hands(w, K, { at: [0, 0, 8], r: face, hour: off / 12, minute: off }); w.done();
    }
    if (s.three > 0.002) for (const k of [-1, 1]) { const far = lerp(3.6, 1, smooth(s.three)) * k; one(g, K, { ...(tall ? { x: -58, y: 192 * far } : { x: 252 * far }), yaw: s.yaw, pitch, th: rad(AMP * k), reach: reachOf(s, env) }); }
    if (s.tip > 0.002) (tall ? [[-1, 86, -6, 0, 0], [1, 9, -40, 0, 0]] : [[-1, 86, -6, -238, 8], [1, 12, -42, 222, 0]]).forEach(([i, p, roll, x, y], j) => {
      const u = smooth(part(s.tip, 0.1 * j, 0.6 + 0.1 * j)), far = (1 - u) * 900 * Math.sign(i);
      one(g, K, { ...(tall ? { x: 0, y: i * 215 + far } : { x: x + far, y }), yaw: -90, pitch: p, roll: rad(roll + (1 - u) * 90), th, go, reach: i > 0 ? 160 : reachOf(s, env) });
    });
    one(g, K, { x: aside(s, env), yaw: s.yaw, pitch, roll: rad(-26 * smooth(s.tip)), th, go, out: s.out, path: s.dial, psi, lift: s.lift, reach: reachOf(s, env) });
  },
  handles: [
    { key: "a", min: -AMP, max: AMP, label: "Turn the wheel, in degrees", value: (s) => { const d = Math.round(Math.abs(s.a)); return d < 3 ? "At the middle, the spring is slack" : `${d} degrees from the middle, the spring is ${s.a < 0 ? "wound tighter" : "pulled open"} and pulls back`; }, from: 3, to: 3, at: (s, env) => spot(s, env, weightAt(s.out), rad(s.a) + FIRST, 4.5), drag: (p, s, env) => s.a + deg(mod(under(p, s, env) - rad(s.a) - FIRST + Math.PI, TAU) - Math.PI) },
    { key: "out", min: 0, max: 1, label: "How far out the weights sit", value: (s) => `Weights ${Math.round(s.out * 100)}% of the way out, the watch ${daily(s)}`, from: 9, at: (s, env) => spot(s, env, weightAt(s.out), rad(235), 4.5) },
    { key: "pin", min: 0, max: 1, label: "How far the lever is turned along the spring", value: (s) => `Lever ${Math.round(s.pin * 100)}% of the way along the spring, the watch ${daily(s)}`, from: 9, at: (s, env) => spot(s, env, 148, STUD - psiOf(s.pin), 42) },
  ],
  notes: {
    answer: "A thin spiral spring pulls the wheel to the middle, and the heavy rim carries it past, so it keeps swinging. How long a swing takes depends on how heavy the rim is, how far out its weight sits, and how strong the spring is. These hardly change, so the swings are almost exactly equal, and the watch counts them.",
    meet: [
      ["A watch with a glass back", "The wheel that flickers to and fro is the balance wheel. The spiral on top of it, often blue, is called the hairspring."],
      ["A wind-up kitchen timer", "Its tick comes from a balance wheel. Many of them make four swings a second, a little slower than an old wristwatch."],
      ["A sailing ship", "A pendulum loses its beat on a rolling deck. Sailors found how far east or west they were with a clock that had a balance wheel and a spring."],
      ["The first mechanical clocks", "Many of them swung a bar with a weight near each end, and had no hairspring. The clock keeper slid the weights out to slow the clock and in to speed it up."],
    ],
    number: ["432,000", "Swings in one day, at five a second. For a watch to stay within five seconds a day, a swing can be wrong by only about twelve millionths of a second on average."],
    wrong: ["The little blue spring drives the watch.", "The push comes from the mainspring, the strong one you wind. The blue spring only pulls the wheel back to the middle. Without a fresh push at every swing, the wheel would swing less and less and come to rest."],
    about: { name: "Balance wheel", wiki: "https://en.wikipedia.org/wiki/Balance_wheel" },
    see: ["watches/isochronism", "watches/escapement", "mechanics/pendulum", "motion/moment-of-inertia"],
  },
};
