import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, phase } from "../../engine/math.mjs";
import { FREE, RUN, STEP, STOPS, comboLock, dialAt, dialed, follow, gripAt, off, pulled, reads } from "./_combination-lock.mjs";

const flat = { look: {} };
/** Which way we look at the lock, and how far apart its discs are drawn. A phone may look from somewhere else, so that its tall screen is filled. */
const V = (yaw, pitch, gap = 130, yawT = yaw, pitchT = pitch, gapT = gap) => ({ yaw, pitch, gap, yawT, pitchT, gapT });
const view = (s, env, g) => space(g ?? flat, env?.tall ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch }), gapOf = (s, env) => (env?.tall ? s.gapT : s.gap);
/** A frame w wide and h high around a point in the lock, as seen from that side. */
const F = (yaw, pitch, [x, y, d = 0], w, h) => { const c = view({ yaw, pitch }).p([x, d, -y]); return [c[0] - w / 2, c[1] - h / 2, w, h]; };
/** The three discs now. In the story they follow the hand along right, left, right. On the last screen they follow yours. */
const now = (s) => { const a = dialed(s.go), b = follow({ m: s.w2, b: s.w1 }, s.dial), h = phase(s.hand, 0.5, 1); return { d: lerp(a.d, b.d, h), m: lerp(a.m, b.m, h), b: lerp(a.b, b.b, h) }; };
const ROW = [-224, -155, 573, 292], ROWT = [-134, -300, 286, 470]; // all three discs and the dial, on a desktop and on a phone
const SHUT = { box: 1, rest: 0, dialUp: 0 }, HELD = { pull: 1, haul: 1 }, END = STOPS[2], HALF = dialed(STOPS[1]), ALL = [0, 0, 1, 1], LOW = [0.05, 0.08, 0.95, 0.86];

export default {
  ask: "Why do you turn a combination lock right, then left, then right again?",
  thumb: 0, strip: [2, 5, 7, 9],
  opening: { ...V(-54, 11, 150, -16, 50, 140), go: 0, hand: 0, dial: 0, w2: 0, w1: 0, pull: 0, haul: 0, low: 0, front: 0, box: 0, rest: 1, latch: 1, shackle: 0, dialUp: 1, bands: 0, sum: 0, sweep: 0 },
  frame: ROW, tall: ROWT,
  title: { room: [0.44, 0.08, 1, 0.95], tallRoom: [0.04, 0.1, 0.96, 0.78], set: { ...SHUT, front: 1, ...V(-26, 14) }, frame: F(-26, 14, [-13, -43, 20], 312, 385), tall: F(-26, 14, [0, -43, 20], 316, 385) },
  beats: [
    { say: "Take the front off. A latch hooks into the shackle. Pull, and the latch's tooth presses on the edge of a round disc. Nothing gives.", at: "l", room: [0.36, 0.12, 0.966, 0.96], tallRoom: LOW, set: { ...SHUT, ...HELD, ...V(-18, 10), go: 0.12 }, frame: F(-18, 10, [0, -43, 14], 310, 375), tall: F(-18, 10, [0, -43, 14], 230, 375) },
    { say: "The disc has one notch. Turn it to the top, the tooth drops in, and the latch lets go.", at: "r", room: ALL, tallRoom: ALL, set: { ...SHUT, ...HELD, ...V(-18, 10), go: 0.45, low: 1 }, frame: [-66, -189, 350, 219], tall: [-87, -210, 195, 422] },
    { say: "A lock with one disc would open in 40 tries at most. This one has three, one behind the other, and the tooth needs all three notches at once.", at: "l", tallRoom: LOW, set: { ...V(-44, 16, 130, -24, 46), pull: 1, go: 0.72, dialUp: 0 }, frame: F(-44, 16, [-8, -14, 130], 304, 243), tall: F(-24, 46, [0, -14, 130], 230, 380) },
    { say: "The dial turns only the front disc.", at: "bl", tallRoom: LOW, set: { go: 0.86 }, frame: ROW, tall: ROWT },
    { say: "The other two sit loose on the shaft, but every disc has a peg. After almost a whole turn it meets a peg on the next disc, and takes that disc along.", at: "l", room: [0.36, 0.1, 1, 0.97], tallRoom: LOW, set: { ...V(-62, 14, 130, -20, 60), go: FREE / TAU, dialUp: 0, latch: 0, sweep: 1 }, frame: [-36, -92, 199, 166], tall: F(-20, 60, [0, 0, 80], 160, 260) },
    { say: "So turn right until all three move together, and stop at 14. The notch in the back disc is now at the top.", at: "bl", tallRoom: LOW, set: { go: STOPS[0], bands: 1 }, frame: ROW, tall: ROWT },
    { say: "Now left. The front disc goes around and picks up the middle disc from the other side. Stop at 35. The back disc stays.", at: "bl", tallRoom: LOW, set: { go: STOPS[1], bands: 1 } },
    { say: "Right again, to 22. Only the front disc moves, and three notches stand in line.", at: "tl", room: [0, 0.2, 1, 1], tallRoom: [0, 0.24, 1, 1], set: { ...V(-38, 15, 130, -18, 44, 150), go: END, bands: 1 }, frame: [-152, -160, 380, 186], tall: [-141, -292, 306, 470] },
    { say: "Three discs, three turns.\nEach time you turn back,\none is left in place.", size: "l", at: "l", room: [0.35, 0.125, 0.966, 0.985], tallRoom: LOW, set: { ...V(-52, 13, 120, -54, 14, 80), ...HELD, go: END, bands: 1, sum: 1, shackle: 1 }, frame: [-152, -298, 400, 408], tall: [-120, -304, 300, 416] },
  ],
  play: { say: "14 and 35 are in. Turn the dial right to 22 and pull. Then lock it again and set all three yourself: right past 14 twice and stop on it, left past 35 once and stop on it, right to 22.", at: "l", room: [0.35, 0.125, 0.966, 0.985], tallRoom: [0.03, 0.08, 0.97, 0.74], set: { ...V(-52, 13, 120, -54, 14, 80), go: END, hand: 1, dial: HALF.d, w2: HALF.m, w1: HALF.b, shackle: 1, pull: 0, haul: 0, bands: 0 }, frame: [-152, -298, 400, 408], tall: [-120, -304, 300, 416] },
  handles: [{ keys: ["dial", "w2", "w1"], ranges: [[-40, 40], [-40, 40], [-40, 40]], fine: 80 / STEP, label: ["Turn of the dial", null, null], from: 10, value: (s) => { const c = now(s); return `Dial at ${reads(c.d)}. ${off(c).map((a, i) => { const n = Math.abs(Math.round(a / STEP)); return `${["Front", "Middle", "Back"][i]} notch ${n ? `${n} ${n === 1 ? "number" : "numbers"} from the top` : "at the top"}`; }).join(", ").replace(/, (Middle|Back)/g, (_, w) => ", " + w.toLowerCase())}`; }, at: (s, env) => view(s, env).p(gripAt(now(s), gapOf(s, env))),
    drag: (p, s, env) => {
      const w = view(s, env), y = dialAt(gapOf(s, env)), o = w.p([0, y, 0]), ex = w.p([1, y, 0]), ez = w.p([0, y, -1]), u = [ex[0] - o[0], ex[1] - o[1]], v = [ez[0] - o[0], ez[1] - o[1]], q = [p[0] - o[0], p[1] - o[1]], D = u[0] * v[1] - u[1] * v[0];
      const x = (q[0] * v[1] - q[1] * v[0]) / D, z = (u[0] * q[1] - u[1] * q[0]) / D, c = now(s), by = Math.atan2(x, -z) - 0.9 - c.d, at = (c.d + by - TAU * Math.round(by / TAU)) / STEP, k = Math.round(at), n = follow(c, STEP * (k + 4 * (at - k) ** 3)); // it clicks into each number
      return { dial: n.d, w2: n.m, w1: n.b, ...(pulled(c, 3, 1).open ? {} : { pull: 0, haul: 0 }) }; // a pull that failed is over once you turn the dial again
    } }],
  buttons: [{ name: "yank", label: "Pull the shackle", from: 10, lasts: 1.2, set: { pull: 1, haul: 1 }, says: (s) => (pulled(now(s), 3, 1).open ? "All three notches are at the top, and the shackle comes up" : "A disc is in the way, and the shackle springs back") }],
  draw(g, s, env) {
    const w = view(s, env, g), c = now(s), a = STOPS[0] * TAU, st = [dialed(STOPS[0]), dialed(STOPS[1])];
    // what set each disc: from where its notch was, to where it is. An arrow draws in once the next turn has begun, and all three come back at the end
    const kept = [1, 1 - clamp((s.go - STOPS[1]) * 5), 1 - clamp((s.go - STOPS[0]) * 2.5)].map((v) => s.bands * lerp(v, 1, s.sum));
    const bands = [[-RUN[2] * TAU, clamp((s.go - STOPS[1]) / RUN[2])], [st[0].m - st[1].m, clamp((s.go - STOPS[0] - FREE / TAU) / (RUN[1] - FREE / TAU))], [-st[0].b, clamp((s.go * TAU - 2 * FREE) / (a - 2 * FREE))]].map(([a0, t], k) => { const a1 = a0 * (1 - t); return [lerp(a1, a0, kept[k]), a1]; });
    const slip = lerp(1, pulled(c, 3, 1).open ? 1 : 1 - phase(env.since.yank, 0.45, 1), phase(s.hand, 0.5, 1)); // on the last screen a pull that fails springs back
    comboLock(w, env.look, { ...s, s: c, gap: gapOf(s, env), side: env.tall, bands, pull: phase(s.pull, 0.62, 1) * slip });
    w.done();
  },
  notes: {
    answer: "Behind the dial are three discs, each with one notch. A tooth can only drop when all three notches are at the top. Turning right moves all of them and sets the back disc. Turning left leaves it there and sets the middle one. Turning right again leaves both and sets the front one.",
    meet: [
      ["School lockers and gym bags", "John Junkunc of Pocatello, Idaho, patented a padlock with one dial on February 1, 1910. Inside were three rings that picked each other up with pins, much like these discs."],
      ["Safes", "The same idea with heavier discs. Many safe locks have three discs, and some have four."],
      ["Suitcases", "Here each disc sticks out through the side, so you set each number directly, starting with any one you like."],
      ["Athens, Roman times", "The oldest one known was found in a woman's grave, on a small box. It had two dials where a keyhole would be."],
    ],
    number: ["64,000", "Three numbers from 0 to 39 can be dialed in 40 × 40 × 40 ways. At ten seconds a try, all of them would take more than seven days without a break. Real padlocks forgive a near miss, so the true count is lower."],
    wrong: ["The lock checks the numbers one by one as you dial them.", "It checks nothing until you pull. The three discs only stop where you left them. With one wrong number, one notch is out of place, and the tooth rests on that disc's edge."],
    about: { name: "Combination lock", wiki: "https://en.wikipedia.org/wiki/Combination_lock" }, see: ["mechanics/lever-lock", "mechanics/pin-tumbler-lock", "mechanics/cam"],
  },
};
