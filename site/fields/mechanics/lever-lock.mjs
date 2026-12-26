import { space } from "../../engine/solid.mjs";
import { clamp, lerp, phase, rad } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import look from "./look.mjs";
import { bowPoint, leverLock, works } from "./_lever-lock.mjs";

const flat = { look: {} };
/** Which way we look at the lock. A phone may look from somewhere else, so that its tall screen is filled. */
const V = (yaw, pitch, yawT = yaw, pitchT = pitch) => ({ yaw, pitch, yawT, pitchT });
const view = (s, env, g) => space(g ?? flat, env?.tall ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch });
/** A frame w wide and h high around a point in the lock, as seen from that side. */
const F = (yaw, pitch, [x, y, d = 0], w, h) => { const c = view({ yaw, pitch }).p([x, d, -y]); return [c[0] - w / 2, c[1] - h / 2, w, h]; };
const ONE = { n: 1, ...V(0, 0), path: 1, shove: 1, sawn: 1 }, ALL = [0, 0, 1, 1], LOW = [0.05, 0.08, 0.95, 0.86], DEEP = shade(look.iron, -0.34); // the back of the case fills the page in the close-ups
/** A step changes only while the key is turned back (the first 2 units do nothing), so the post never jumps out of a gap it is in. */
const slack = (v, full) => (Math.sign(v) * Math.max(0, Math.abs(v) - 2) * full) / (full - 2), off = (s) => [slack(s.worn, 8), 0, 0, 0, slack(s.one, 7)];
const run = (s) => works({ turn: rad(lerp(s.turn, 151 - 45 * (1 - clamp(Math.abs(s.one) / 4)), phase(s.stuck, 0, 0.5))), n: s.n, off: off(s) });

export default {
  ask: "Why won't a key that is almost right open a lever lock?",
  thumb: 0, strip: [1, 4, 8, 9],
  opening: { ...V(-14, 11), turn: 0, n: 5, one: 0, worn: 0, box: 1, door: 0, push: 1, shove: 0, path: 0, air: 0, stuck: 0, sawn: 0 },
  frame: F(-14, 11, [30, -44], 700, 400), tall: F(-14, 11, [110, -30], 400, 520),
  title: { tallRoom: [0.04, 0.1, 0.96, 0.78], set: { ...V(-44, 24, -40, 40), turn: 168, box: 0 }, frame: F(-44, 24, [-22, -62], 420, 290), tall: F(-40, 40, [-20, -46], 310, 400) },
  beats: [
    { say: "The key catches a notch in the steel bolt and slides it out of the door frame. This is an old iron lock with its cover off.", at: "bl", flood: "wood", tallRoom: LOW, set: { n: 0, turn: 184, door: 1 } },
    { say: "On its own, that would open for almost any key. So a post stands on the bolt, and a flat lever drops over it.", at: "r", tallRoom: LOW, set: { n: 1, turn: 60 }, frame: F(-14, 11, [48, -30], 590, 360), tall: F(-14, 11, [62, -30], 285, 470) },
    { say: "The post sits in a window with a wall down the middle. The only way across is one narrow gap.", at: "br", flood: DEEP, room: ALL, tallRoom: ALL, set: { ...ONE, turn: 6 }, frame: [-79, -132, 283, 177], tall: [41, -196, 164, 355] },
    { say: "The key has to lift the lever. Too little, and the post runs into the wall above the gap.", at: "br", flood: DEEP, room: ALL, tallRoom: ALL, set: { ...ONE, turn: 151, one: -7, stuck: 1 }, frame: [-196, -178, 400, 250], tall: [-40, -272, 238, 514] },
    { say: "Too much, and it runs into the wall below the gap.", at: "br", flood: DEEP, room: ALL, tallRoom: ALL, set: { ...ONE, turn: 151, one: 7, stuck: 1 } },
    { say: "At the right height,\nit goes straight through.", size: "l", at: "bl", flood: DEEP, room: ALL, tallRoom: ALL, set: { ...ONE, turn: 184 } },
    { say: "A good lock has five levers, and each has its gap at a different height.", at: "bl", tallRoom: LOW, set: { ...V(-58, 20, -38, 44), turn: 40, box: 0, air: 1 }, frame: F(-58, 20, [100, -91, 60], 650, 345), tall: F(-38, 44, [66, -64, 90], 400, 520) },
    { say: "The key has five steps to match, each as tall as its own lever needs. One turn lifts all five, and the gaps line up in one straight tunnel.", at: "bl", tallRoom: LOW, set: { ...V(-62, -15, -60, -20), turn: 150, box: 0, air: 1 }, frame: F(-62, -15, [130, -50, 60], 655, 345), tall: F(-60, -20, [66, -50, 66], 330, 420) },
    { say: "Now make one step a little too short. Its lever hangs low, its wall stands across the tunnel, and the post and the bolt are stuck.", at: "tl", set: { ...V(-52, -14), turn: 152, worn: -8, path: 1, box: 0, air: 1 }, frame: F(-52, -14, [52, -58, 40], 390, 220), tall: F(-52, -14, [84, -55], 150, 220) },
  ],
  play: { say: "Turn the key until the bolt slides back. Then try it again with one short step.", at: "bl", tallRoom: [0.03, 0.08, 0.97, 0.74], set: { ...V(-55, 22, -38, 44), turn: 60, worn: 0, box: 0, air: 1 }, frame: F(-55, 22, [127, -104, 60], 690, 360), tall: F(-38, 44, [31, -52, 60], 460, 500) },
  handles: [{ key: "turn", min: 0, max: 330, label: "Turn of the key, in degrees", from: 10, at: (s, env) => view(s, env).p(bowPoint(run(s).t)), value: (s) => { const m = run(s); return `The key has turned ${Math.round((m.t * 180) / Math.PI)} degrees. ${!m.fits && m.t >= m.stop ? "The post is stuck, and so is the bolt" : m.slide > 69 ? "The bolt is back" : m.slide > 0 ? "The bolt is sliding" : "The bolt is shut"}`; } }],
  buttons: [{ name: "right", label: "The right key", from: 10, lasts: 1, set: { worn: 0, turn: 60 }, says: "This is the right key, turned 60 degrees" }, { name: "short", label: "One short step", from: 10, lasts: 1, set: { worn: -6, turn: 60 }, says: "This key has one step cut too short, and it is turned 60 degrees" }],
  draw(g, s, env) {
    const w = view(s, env, g);
    leverLock(w, look, { ...s, m: run(s), off: off(s) });
    w.done();
  },
  notes: {
    answer: "A post on the bolt has to slide through a narrow gap in every lever at once. Each step of the key lifts one lever, and only the right height brings its gap level with the post. If one step is a little too short or too tall, solid metal stops the post, and the bolt stays where it is.",
    meet: [
      ["British front doors", "Home insurers there often ask for a lock with five levers on a wooden outside door."],
      ["Portsmouth, 1818", "After a burglary with false keys in the dockyard, Jeremiah Chubb made a lever lock that jams when any lever is lifted too high. The owner could tell that somebody had tried it."],
      ["London, 1851", "Chubb's lock had gone 33 years without being picked. The American locksmith Alfred Charles Hobbs was the first, during the Great Exhibition."],
      ["Safes", "Lever locks are still common on safes in Britain and Europe, usually with seven levers or more."],
    ],
    number: ["1778", "The year Robert Barron patented a lock with levers that could be lifted too far. In older locks the lever only had to be lifted clear, so lifting it as high as it would go always worked."],
    wrong: ["Lift the levers high enough and the lock opens.", "Too high is as bad as too low. Each gap has to stop level with the post, and the metal above it and below it blocks the way."],
    about: { name: "Lever tumbler lock", wiki: "https://en.wikipedia.org/wiki/Lever_tumbler_lock" }, see: ["mechanics/pin-tumbler-lock", "mechanics/master-key", "mechanics/combination-lock"],
  },
};
