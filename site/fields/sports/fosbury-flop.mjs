// One jump. The middle of her weight flies a free curve, fixed at takeoff. Her pose turns and bends around it.
// The bar always stands at the greatest height her whole body gets over with that much bend: it is measured along the entire jump, not chosen.
import LOOK from "./look.mjs";
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { G, POSES, athlete, blend, body, echo, highJump, middle, shadowOf, trail } from "./parts.mjs";

// Seconds before or after the top of the jump, how far she has tumbled, which way she faces, and her pose. The bar is at x = 0.
const pose = (arch, nod, leg, knee, arm) => ({ arch, nod, legL: [leg, 10, knee, 0], legR: [leg + 3, 10, knee - 3, 0], armL: [arm, 18, 14, 0], armR: [arm + 4, 20, 14, 0], toeL: 0.8, toeR: 0.8 });
const PEAK = 197.5, OVER = 8.2, SPEED = 350, UP = body(POSES.takeoff, { face: 96 }).com, T = Math.sqrt((2 * (PEAK - UP[2])) / G);
const KEYS = [[-T, 0, 96, POSES.takeoff], [-0.2, -20, 165, pose(9, 8, -36, 9, 171)], [-0.1, -41, 180, pose(34, -46, -42, 6, 196)], [0, -78, 180, pose(84, -46, -39, 53, 196)], [0.1, -117, 180, pose(84, 14, 23, 100, 136)], [0.2, -156, 180, pose(73, -30, 40, 84, 95)], [0.44, -178, 180, POSES.clear]];
const STIFF = { armL: [172, 9, 5, 0], armR: [172, 9, 5, 0], legL: [0, 3, 2, 0], legR: [0, 3, 2, 0], toeL: 0.8, toeR: 0.8 };
const dotAt = (t) => [OVER + SPEED * t, 0, PEAK - (G * t * t) / 2];
const jumper = (t, bend) => { let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++; const [a, b] = [KEYS[i], KEYS[i + 1]], k = part(t, a[0], b[0]), full = blend(a[3], b[3], k), free = smooth(part(t, -T, -T + 0.16)); return body(blend(full, STIFF, (1 - bend) * free), { at: dotAt(t), anchor: "com", turn: [["y", lerp(a[1], b[1], k)]], face: lerp(a[2], b[2], k) }); };
/** The lowest part of a body above the bar, less the thickness of the bar. */
const under = ({ J }) => { const c = [[J.nape, 5, J.skull, 10], [J.neck, 6, J.ribs, 9], [J.ribs, 9, J.waist, 8.5], [J.waist, 8.5, J.hip, 9.7]]; let m = 1e9; for (const s of ["L", "R"]) c.push([J["shoulder" + s], 6, J["elbow" + s], 4], [J["elbow" + s], 4, J["hand" + s], 3], [J["hip" + s], 9.8, J["knee" + s], 6], [J["knee" + s], 5.7, J["ankle" + s], 3.7], [J["heel" + s], 3.3, J["toe" + s], 2.4]); for (const [a, ra, b, rb] of c) for (let i = 0; i < 9; i++) { const k = i / 8, x = lerp(a[0], b[0], k), r = lerp(ra, rb, k) + 1.5; if (Math.abs(x) < r) m = Math.min(m, lerp(a[2], b[2], k) - Math.sqrt(r * r - x * x)); } return m; };
const CLEARS = range(13, (i) => Math.min(...range(76, (j) => under(jumper(-0.32 + j * 0.008, i / 12))))), clears = (b) => { const i = clamp(b) * 12, n = Math.min(11, Math.floor(i)); return lerp(CLEARS[n], CLEARS[n + 1], i - n); };
const meters = (cm) => `${(Math.floor(cm + 0.2) / 100).toFixed(2)} m`;

const SIDE = { yaw: 20, pitch: 0 }, POSTER = { yaw: 38, pitch: 7 }, LOWER = { yaw: 30, pitch: 5 }, CLOSE = SIDE;
const see = (v, p, w, h, x = 0.5, y = 0.5) => { const q = space({ px: 1, look: LOOK }, v).p(p); return [q[0] - w * x, q[1] - h * y, w, h]; };

export default {
  ask: "How can a high jumper get over a bar that the middle of her weight barely clears?",
  opening: { ...SIDE, t: 0, bend: 1, dot: 0, path: 0, before: 0, after: 0, tag: 0 },
  frame: see(SIDE, [0, 0, 190], 240, 150), tall: see(SIDE, [0, 0, 180], 170, 220),
  title: { set: { ...POSTER }, frame: see(POSTER, [0, 0, 195], 177, 111, 0.688, 0.5), tall: see(POSTER, [2, 0, 182], 134, 176), at: "bl", room: [0, 0, 1, 1] },
  beats: [
    { say: "She plants one foot and jumps. The dot marks the middle of her weight.", set: { ...LOWER, t: -T, dot: 1 }, frame: see(LOWER, [-40, 0, 124], 300, 254), tall: see(LOWER, [-74, 0, 130], 200, 270), at: "l", on: "coal" },
    { say: "In the air she has nothing to push on, so nothing she does can change where the dot goes. It has to follow this curve.", set: { t: -0.19, dot: 1, path: 1, before: 0.6 }, frame: see(SIDE, [2, 0, 122], 370, 256), tall: see(SIDE, [2, 0, 134], 300, 288), at: "r", on: "coal" },
    { say: "Say she stayed stiff. The dot would sit inside her and cross well above the bar, and this is the highest bar that jump could clear.", set: { t: 0, bend: 0, dot: 1, path: 1, tag: 1 }, frame: see(SIDE, [6, 0, 178], 232, 124), tall: see(SIDE, [10, 0, 172], 226, 240), at: "tl" },
    { say: "She bends backward, and the dot slides out of her body.", size: "l", set: { t: 0, dot: 1, path: 1, tag: 1 }, frame: see(SIDE, [10, 0, 178], 190, 124), tall: see(SIDE, [14, 0, 180], 196, 206), at: "l", on: "coal" },
    { say: "Her arms, head and legs hang low, and that lifts her hips. The bar can go up, and in a perfect flop her back goes over it while the dot slips under.", on: "turf", set: { ...CLOSE, t: -0.012, dot: 1, path: 1 }, frame: see(CLOSE, [11.5, 0, 192.5], 66, 41.25), tall: see(CLOSE, [2, 0, 199], 44, 50), at: "bl", room: [0, 0, 1, 1] },
    { say: "Only the part crossing the bar has to be high. The rest of her hangs low, and that can keep the dot under the bar.", set: { t: 0.115, dot: 1, path: 1, before: 1, after: 1 }, frame: see(SIDE, [14, 0, 118], 400, 246), room: [0, 0.29, 1, 1], tall: see(SIDE, [14, 0, 134], 330, 300), at: "tl" },
  ],
  play: { say: "Drag her feet to bend her, and the bar moves to the highest she can clear. Find the bend where the dot first slips under it. Then drag the dot along its curve.", set: { t: 0, bend: 1, dot: 1, path: 1, tag: 1, before: 0, after: 0 }, frame: see(SIDE, [36, 0, 134], 356, 270), tall: see(SIDE, [22, 0, 134], 290, 290), at: "l", on: "coal" },
  handles: [
    { key: "bend", min: 0, max: 1, label: "How far she bends backward", from: 7, value: (s) => { const gap = Math.round(clears(s.bend) - PEAK); return `The highest bar she can clear is at ${meters(clears(s.bend))}. The dot passes ${gap ? `${Math.abs(gap)} centimeters ${gap > 0 ? "under" : "over"} it` : "right at it"}`; }, at: (s) => space({ px: 1, look: LOOK }, s).p(jumper(s.t, s.bend).J.ankleL) },
    { key: "t", min: -T, max: 0.42, label: "Seconds before or after the top of her jump", from: 7, value: (s) => `${s.t < -0.3 ? "She has left the ground" : s.t < -0.08 ? "She is rising toward the bar" : s.t < 0.08 ? "Her back is over the bar" : s.t < 0.26 ? "Her legs are crossing the bar" : "She is falling to the mat"}, and the dot is ${meters(dotAt(s.t)[2])} up`, at: (s) => space({ px: 1, look: LOOK }, s).p(dotAt(s.t)) },
  ],
  draw(g, s, env) {
    const { look } = env, px = g.px, w = space(g, { yaw: s.yaw, pitch: s.pitch }), high = clears(s.bend), b = jumper(s.t, s.bend), track = mix(look.clay, look.ground, 0.42), P = w.p, kit = { hair: "tail", top: "clay", bottom: "chalk", band: "chalk" };
    // a pale evening disk behind the bar, and the ground she jumps from
    g.circle(P([14, 0, 178]), 92, { fill: look.turf });
    w.box({ at: [0, 0, -407], size: [2400, 460, 400], color: look.coal, edge: null, layer: -1, front: look.coal }); for (const x of [-1395, -665, -125, 145, 685, 1405]) w.box({ at: [x, 0, -7], size: [Math.abs(x) > 1000 ? 900 : Math.abs(x) > 200 ? 810 : 270, 460, 7], color: track, edge: look.edge, layer: 0 }); w.done();
    if (s.pitch > 1) g.with({ clip: [[-260, -230], [280, -230], [280, 230], [-260, 230]].map((p) => P([...p, 0])) }, () => shadowOf(g, look, P, b, { strength: 0.36 }));
    // earlier and later moments
    const moment = (t, a) => a > 0.01 && echo(g, look, P, jumper(t, 1), { alpha: a });
    [[-T, 0.55], [-0.2, 0.42], [-0.06, 0.3]].forEach(([t, a], i) => moment(t, a * smooth(part(s.before, i * 0.3, 0.4 + i * 0.3)) * clamp((s.t - t) / 0.06)));
    moment(0.4, 0.45 * smooth(part(s.after, 0.4, 1)));
    // the curve of the dot: solid dashes where it has been, a fine line where it has to go
    const near = clamp((0.2 - px) / 0.1), flight = { at: (t) => dotAt(t - T), T: 0.42 + T }, thick = lerp(Math.min(2.4, 3.4 * px), 0.5, near);
    const run = () => { const shown = smooth(clamp(s.path * 1.1)) * flight.T; trail(g, look, P, flight, { from: 0, to: shown, every: 0.022, thick: thick * 0.7, alpha: 0.5 }); trail(g, look, P, flight, { from: 0, to: Math.min(shown, s.t + T), every: 0.022, thick }); };
    if (s.path > 0.01) run();
    highJump(w, look, { height: high, mat: { long: 250, half: 150, deep: 55, off: 14, layer: -1 } }); athlete(w, look, b, kit); w.done();
    if (s.path > 0.01) g.with({ alpha: 0.9 * clamp(s.path) }, () => trail(g, look, P, flight, { from: Math.max(0, s.t + T - 0.03), to: Math.min(s.t + T + 0.03, flight.T), every: 0.022, thick: thick * 0.7, alpha: 0.6 }));
    if (s.dot > 0.01) { const r = clamp(13 * px, 0.8, 5.2) * smooth(s.dot); if (r > 0.05) middle(g, look, P(b.com), r); }
    if (s.tag > 0.01) { const q = P([0, 205, high + 33]); g.label(meters(high), [q[0], q[1] - 13 * px], { size: 17, color: look.chalk, alpha: s.tag }); }
  },
  notes: {
    answer: "Once she leaves the ground, the middle of her weight has to follow one curve. By bending backward she hangs her head and legs low on both sides, which lifts her hips above that point. In a perfect Fosbury flop the point would even pass under the bar. For [seven men in the 2018 world indoor final](https://doi.org/10.3389/fspor.2024.1352725), it peaked on average about 8 centimeters above the bar they cleared.",
    meet: [
      ["Mexico City, 1968", "Dick Fosbury won Olympic gold by going over backward. Most of the jumpers he beat rolled over the bar face down."],
      ["Landing mats", "The jumper lands on the upper back. Never try it without a proper high-jump mat and a coach. The flop became possible when foam took the place of sawdust and sand."],
      ["A boomerang", "Try to balance one flat on a fingertip. The point you are looking for is in the air between its arms, as it is with a doughnut or a bent spoon."],
      ["The run-up", "Floppers run in along a curve. Leaning into it and then springing upright starts the turn that lays them over the bar."],
    ],
    number: ["2.24 m", "The height Dick Fosbury cleared at the 1968 Olympics, an Olympic record at the time."],
    wrong: ["Arching her back in the air pushes her higher.", "Nothing she does in the air can lift the middle of her weight. Bending only moves her body around that point, so that less of her jump is wasted."],
    about: { name: "Fosbury flop", wiki: "https://en.wikipedia.org/wiki/Fosbury_flop" }, see: ["motion/center-of-mass", "sports/projectile-arc", "motion/angular-momentum"],
  },
};
