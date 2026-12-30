// One touch, told in thousandths of a second. `ms` is the time since the finger met the flame, and every spark, cell and muscle is placed from it.
// 0 to 64: up the arm. 64 to 72: through the relay cell. 72 to 82: back out to the muscle. 95 to 215: the elbow bends. 110 to 204: through the brain.
// The slow road: 204 to 306 the brain works it out, 306 to 318 its order runs down, 318 to 326 out to the same muscle, 340 to 460 the pale elbow bends.
// The order arrives at about 80 (measured: 74 to 91) and the brain's own answer peaks at about 210 (measured with laser heat on the hand).
// People told to pull back from a painful flash of heat start to move 350 to 450 after it, so 340 is as quick as the brain gets.
// The body is drawn turned around (x is flipped), so the arm that reaches is the person's right one. That signal crosses over and climbs to the left half of the brain.
import { TAU, add, clamp, hash, lerp, part, phase, polar, rad, range, smooth, through, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { CORD, arm, armAt, axon, brain, cord, figure, hand, nerve, neuron, ribbon, ribs, shoulders, spine, track, wax } from "./parts.mjs";

const K = 1.25, NECK = -650, LATE = 340, BEND = 58, PAD = [517, 11];
const flip = ([x, y]) => [-x, y], base = (tall) => (tall ? { upper: 74, fore: 34 } : { upper: 38, fore: 8 });
/** The arm at a given moment. Before 0 it is still coming down. It overshoots a little at the end, the way a flung arm does. */
const poseAt = (ms, tall, from = 95) => { const b = base(tall), u = phase(ms, from, from + 120), over = Math.sin(Math.PI * part(ms, from + 70, from + 230)) * 5; return armAt({ upper: b.upper + 3 * u, fore: b.fore - BEND * u - over * (ms > from ? 1 : 0) + Math.min(0, ms) * 0.07, hand: -9 * u }); };
const FLAMES = {}, flameAt = (tall) => (FLAMES[tall] ??= add(poseAt(0, tall).H(...PAD), [-4, 118]));
const NODES = [[-62, -1178], [-122, -1212], [-74, -1258], [-142, -1296], [-92, -1342], [-26, -1302], [48, -1338], [104, -1276], [54, -1206]], WHEN = [110, 134, 158, 181, 204, 224, 244, 264, 284];
/** The roads: up the arm, across the cord and up to the brain, from cell to cell, and for the brain's own order down again and out to the arm. */
function roads(A, open) {
  const C = ([x, y]) => [x * K, NECK + y * K * open];
  const sense = [...A.nerve].reverse(), inn = through([sense.at(-1), [470, -532], [330, -606], [230, -690], C(CORD.ganglion), C([104, -74]), C(CORD.in)], 9);
  const up = through([C(CORD.in), C([46, -24]), C([30, -2]), C([0, 14]), C([-42, 22]), C([-60, -6]), [-52, NECK - 118], [-18, NECK - 220], [-12, -960], [-18, -1080], NODES[0]], 9), net = through(NODES.slice(0, 5), 8);
  const belly = add(add(A.S, A.u, 430), A.n, 58), out = through([C([50, 34]), C(CORD.out), C([112, 62]), [260, -560], [420, -520], add(add(A.S, A.u, 30), A.n, 44), add(add(A.S, A.u, 200), A.n, 38), belly], 9);
  const think = through([NODES[4], NODES[5], NODES[6], NODES[7], NODES[8], [10, -1172], [-14, -1136]], 8), down = through([[-14, -1136], [4, -1050], [12, -940], [26, NECK - 190], [66, NECK - 100], C([84, -24]), C([70, 12]), C([48, 32])], 9);
  return { C, belly, sense: track([...sense, ...inn.slice(1)]), up: track(up), net: track(net), out: track(out), think: track(think), down: track(down) };
}
const RUN = [[64, 0], [72, 0.075], [110, 1]];
/** Where the news is: in the arm, on its way up, passing from cell to cell in the brain, on its way down, or in the muscle that pulls the pale arm (late). */
function news(R, ms, late) {
  if (ms <= 64) return R.sense.at(clamp(ms / 64) * R.sense.L).p;
  if (ms <= 110) { const [a, b] = ms < 72 ? [RUN[0], RUN[1]] : [RUN[1], RUN[2]]; return R.up.at(lerp(a[1], b[1], (ms - a[0]) / (b[0] - a[0])) * R.up.L).p; }
  if (ms <= 204) return R.net.at(((ms - 110) / 94) * R.net.L).p;
  if (ms <= 306) return R.think.at(((ms - 204) / 102) * R.think.L).p;
  if (ms <= 318) return R.down.at(((ms - 306) / 12) * R.down.L).p;
  if (ms <= 326) return R.out.at(((ms - 318) / 8) * R.out.L).p;
  const b = late.biceps.b, u = clamp((ms - 326) / 114); return [lerp(R.belly[0], b[0], u), lerp(R.belly[1], b[1], u)];
}
const now = (s, env) => { const q = env.since?.touch ?? Infinity; return q < 1e6 ? lerp(-40, 572, clamp(q / 9)) : s.ms; };
const WIDE = [-2750, -1500, 3420, 2130], WTALL = [-2110, -1500, 2370, 2900], all = [0, 0, 1, 1];

export default {
  ask: "Why does your hand jump back from a flame before you feel it burn?",
  live: true, still: 1.3,
  opening: { ms: -40, open: 0.3, clock: 0, pale: 0, mark: 0 },
  frame: [-3000, -14, 900, 562], tall: [-2240, 770, 740, 800],
  title: { set: {}, frame: [-3000, -14, 900, 562], tall: [-2240, 770, 740, 800], at: "bl", room: all },
  beats: [
    { say: "A finger touches a flame. Bare nerve endings in the skin get too hot, and they fire.", set: { ms: 5 }, frame: [-2600, 226, 200, 170], tall: [-1950, 1062, 146, 190], at: "l", room: [0.33, 0, 1, 1] },
    { say: "The signal runs up a nerve toward the spine. The whole arm takes it about six hundredths of a second.", set: { ms: 33, clock: 1 }, frame: [-2760, -640, 2380, 1400], tall: [-2050, -640, 1900, 2000], at: "tl", room: all },
    { say: "In the neck it meets the spinal cord, cut across and drawn larger. A few short relay cells, one shown here, pass it to a cell that runs the arm. The order goes straight back out.", set: { ms: 73, open: 1 }, frame: [-250, -790, 400, 276], tall: [-215, -800, 370, 330], at: "r", room: [0, 0, 0.65, 1] },
    { say: "The muscle on top of the arm pulls, and the elbow bends. This path, from skin to spine to muscle, is called a reflex arc.", set: { ms: 142, open: 0.6, mark: 1 }, frame: [-1880, -690, 1500, 960], tall: [-1500, -640, 1350, 1450], at: "bl" },
    { say: "The hand is out of the flame. You have felt nothing yet.", size: "l", set: { ms: 172, open: 0.45 }, frame: WIDE, tall: WTALL, at: "tl", room: [0, 0.075, 1, 1], tallRoom: [0, 0.16, 1, 1] },
    { say: "The same signal also crosses the cord and climbs to the brain. There it goes through cell after cell before it turns into a feeling. About two tenths of a second after the touch, it burns.", set: { ms: 212, open: 0.6 }, frame: [-225, -1428, 450, 400], tall: [-225, -1428, 450, 420], at: "r", room: [0, 0, 0.6, 1] },
    { say: "The pale hand has to wait for the brain to work out what happened and send its own order down. It stays in the flame more than three times as long. The spine answers first because the signal passes through only a few cells there.", set: { ms: 296, open: 0.45, pale: 1 }, frame: [-2660, -920, 2150, 1500], tall: [-2080, -560, 1700, 2050], at: "l", room: [0.27, 0, 1, 1] },
  ],
  play: { say: "Drag the spark from the finger to the brain and back down. Find the moment each hand leaves the flame.", set: { ms: 296, open: 1, clock: 1, pale: 1 }, frame: WIDE, tall: WTALL, at: "tl", room: [0, 0.075, 1, 1], tallRoom: [0, 0.2, 1, 0.8] },
  handles: [{ key: "ms", min: 0, max: 440, label: "Time since the touch, in thousandths of a second", from: 8, value: (s, env) => { const ms = now(s, env); return `${(Math.max(0, ms) / 1000).toFixed(2)} seconds after the touch, ${ms < 100 ? "both hands are in the flame" : ms < LATE + 5 ? "the hand is out and the pale hand is still in the flame" : "both hands are out of the flame"}`; }, at: (s, env) => { const ms = now(s, env); return flip(news(roads(poseAt(ms, env.tall), s.open), ms, poseAt(ms, env.tall, LATE))); } }],
  buttons: [{ name: "touch", label: "Touch the flame, slowly", from: 8, lasts: 9, set: {}, says: "The hand jumps out before you feel the burn. The pale hand waits for the brain and stays in the flame longer" }],
  strip: [0, 1, 3, 7],
  draw(g, s, env) {
    const { look, px } = env, tall = !!env.tall, ms = now(s, env), A = poseAt(ms, tall), rest = poseAt(Math.min(0, ms), tall), late = poseAt(ms, tall, LATE), F = flameAt(tall), R = roads(A, s.open), t = env.t ?? 1.3;
    const lit = (i) => phase(ms, WHEN[i] - 5, WHEN[i] + 5), pads = [A, ...(s.pale > 0.5 ? [late] : [])].map((q) => q.H(...PAD)), heat = Math.max(...pads.map((p) => clamp(1 - Math.hypot(p[0] - F[0], p[1] - F[1] + 118) / 70))) * phase(ms, -30, 2);
    g.with({ scale: [-1, 1] }, () => {
      g.glow(add(F, [0, -60]), 620, mix(look.nerve, look.blood, 0.6), 0.34 + 0.015 * Math.sin(t * 5.1)); candle(g, look, F, t, heat);
      if (s.pale > 0.01) paleArm(g, look, late, s.pale);
      figure(g, look, { pose: A }); if (env.view[3] > 800) legs(g, look);
      const within = env.view[2] > -200 ? clamp((0.95 - px) / 0.4) : 0; if (within > 0) g.rect(-1200, -960, 2400, 800, { fill: look.body, alpha: within }); // close to the cord we are inside the neck, and its outline is gone
      const cut = clamp((0.6 - px) / 0.2), hot = clamp(1 - Math.hypot(pads[0][0] - F[0], pads[0][1] - F[1] + 118) / 260);
      if (cut > 0.01) inside(g, look, A, cut);
      ribs(g, look, { fill: 0.4, dim: 0.74 }); spine(g, look, { y0: -1010, y1: 900, dim: 0.5 });
      wax(g, ribbon([[0, -1075], [0, -900], [0, 0], [0, 880]], 17), mix(look.bone, look.nerve, 0.4), { depth: 7 });
      shoulders(g, look, { dim: 0.3 });
      if (env.view[1] < -1040 && env.view[2] > -230) brain(g, night(look, 0.94 * clamp((2.1 - px) / 1.1)), { at: [0, -1240], scale: 0.95, lit: 0.6 * phase(ms, 150, 214) * clamp((px - 1) / 1.1) });
      const pull = phase(ms, 82, 125) * (1 - 0.5 * phase(ms, 230, 330));
      arm(g, look, { pose: A, skin: false, pulls: { biceps: pull } });
      if (cut > 0.01) nail(g, look, A, cut);
      if (hot > 0) g.glow(add(pads[0], [0, 8]), 150, look.blood, 0.5 * hot);
      slice(g, look, s, ms, R, px);
      const fine = clamp(4 * px, 1.7, 10), thick = clamp(4 * px, env.view[2] > 0 ? 4.5 : 1.7, 10), reach = 95 * px;
      const tips = clamp((1.3 - px) / 0.4); if (tips > 0.01) endings(g, look, A, ms, tips);
      if (s.pale > 0.01) nerve(g, { ...look, nerve: mix(look.nerve, look.bone, 0.62) }, upto(R.down.pts, s.pale), { r: thick * 0.62, pulses: ms > 306 && ms < 318 && s.pale > 0.99 ? [(ms - 306) / 12] : [], reach });
      nerve(g, look, R.out.pts, { r: thick * 0.8, pulses: ms > 318 && s.pale > 0.5 ? [(ms - 318) / 8] : ms > 72 ? [(ms - 72) / 10] : [], reach });
      twigs(g, look, A, R, ms, px);
      nerve(g, look, R.up.pts, { r: thick * 0.62, pulses: ms > 64 && ms < 110 ? [upTo(ms)] : [], reach });
      nerve(g, look, R.sense.pts, { r: px < 0.4 && env.view[2] < 0 ? fine : thick, pulses: ms > 1 ? [ms / 64] : [], reach });
      relay(g, look, s, ms, R, px); if (px < 2.1 && ms > 170) g.glow([0, -1240], 330, look.blood, 0.42 * phase(ms, 175, 210) * clamp((2.1 - px) / 1.1)); thoughts(g, look, ms, px, lit, R);
      if (ms > 110 && (ms < 306 || (ms > 326 && ms < 420))) { const p = news(R, ms, late), k = ms < 306 ? 1 : 1 - phase(ms, 340, 420); g.glow(p, 46 * px, look.nerve, 0.8 * k); g.circle(p, 5 * px, { fill: shade(look.nerve, 0.72), alpha: k }); }
    });
    if (s.mark > 0.01) { const p = flip(add(R.belly, A.n, 112 + 40 * px)); g.label("0.08 s", p, { size: 18, color: look.ink, bold: true, anchor: "middle", alpha: s.mark * phase(ms, 80, 92), halo: true }); }
    if (s.clock > 0.01) { const p = flip(news(R, ms, late)), side = phase(ms, 92, 112) * (1 - phase(ms, 306, 316)); g.label(`${(Math.max(0, ms) / 1000).toFixed(2)} s`, [lerp(p[0], -262 - 38 * px, side), p[1] - 52 * px * (1 - side)], { size: 18, color: look.ink, bold: true, anchor: "middle", alpha: s.clock, halo: true }); }
  },
  notes: {
    answer: "The signal from a burned finger goes to the spinal cord first. There a few short relay cells pass it to the nerve cell that bends your arm, and the hand pulls back. The same signal also climbs to the brain, but it needs more than twice as long to become a feeling. By then the hand is moving.",
    meet: [
      ["The doctor's hammer", "A tap below the kneecap stretches the thigh muscle, and the leg kicks. There are no relay cells in this one. The signal crosses a single gap between two nerve cells."],
      ["A hot dish", "The brain can send an order down to hold a reflex back. That is how you can keep hold of a hot dish until you have set it down."],
      ["Stepping on a tack", "One leg pulls up, and the spine tells the other leg to stiffen. Without that second order you would fall over."],
      ["A baby's fist", "Touch a newborn's palm and the fingers close around yours. This grasp reflex fades over the first half year."],
    ],
    number: ["0.08 s", "About how long after a painful touch the arm muscles get their order. You feel the burn at about 0.2 s."],
    wrong: ["You pull your hand away because it hurts.", "The order to pull comes from the spine. The hurt arrives while the hand is already moving."],
    about: { name: "Reflex", wiki: "https://en.wikipedia.org/wiki/Reflex" }, see: ["electricity/relay", "objects/smoke-alarm", "mechanics/leverage"],
  },
};
const upTo = (ms) => (ms < 72 ? lerp(0, 0.075, (ms - 64) / 8) : lerp(0.075, 1, (ms - 72) / 38));

/** The colors for a brain with the lights turned down, so that the cells inside it can glow. */
const night = (look, k) => (k <= 0 ? look : { ...look, bone: mix(look.bone, mix(look.muscle, look.deep, 0.42), k), nerve: mix(look.nerve, mix(look.spent, look.deep, 0.5), k) });
/** Where the order arrives, the nerve splits into twigs that run along the muscle. */
function twigs(g, look, A, R, ms, px) {
  const a = clamp((2.6 - px) / 0.6); if (a < 0.01) return; const { a: p, b } = A.biceps, d = Math.hypot(b[0] - p[0], b[1] - p[1]), u = [(b[0] - p[0]) / d, (b[1] - p[1]) / d], n = [-u[1], u[0]], w = clamp(2.6 * px, 1.2, 5), on = phase(ms, 81, 92) * (1 - phase(ms, 150, 200));
  const T = [[152, -12], [122, -42], [84, -68], [-84, -60], [-132, -34], [-108, -6]].map(([x, y]) => track(through([R.belly, add(add(R.belly, u, x * 0.4), n, y * 0.75), add(add(R.belly, u, x), n, y)], 7)));
  g.with({ alpha: a }, () => {
    if (on > 0) g.glow(R.belly, 260, look.nerve, 0.5 * on);
    g.line(T.map((t) => t.pts), { stroke: look.edge, thick: w + 2 * px, cap: "round" }).line(T.map((t) => t.pts), { stroke: mix(shade(look.nerve, -0.08), shade(look.nerve, 0.7), on), thick: w, cap: "round" });
    for (const t of T) g.circle(t.pts.at(-1), w * 1.15, { fill: mix(shade(look.nerve, 0.1), shade(look.nerve, 0.8), on), stroke: look.edge, width: 0.9 });
  });
}

// ---- The candle. F is the foot of the flame. heat: 0 to 1, how far the finger is in it
function candle(g, look, F, t, heat) {
  const w = 46, c = mix(look.bone, look.muscle, 0.1), top = F[1] + 14, side = [[-w, top], [-w - 2, top + 60], [-w, top + 3000], [w, top + 3000], [w + 1, top + 70], [w, top]].map(([x, y]) => [F[0] + x, y]);
  wax(g, side, c, { depth: 20, steps: 6, width: 1.4 });
  g.poly(side, { fill: g.linear([0, top - 10], [0, top + 260], [[0, alpha(mix(look.nerve, look.blood, 0.45), 0.75)], [0.35, alpha(look.blood, 0.28)], [1, alpha(look.blood, 0)]]) });
  g.with({ clip: side }, () => { for (const [x, h, r] of [[-27, 96, 8], [14, 150, 9], [36, 58, 6]]) wax(g, through([...range(7, (i) => polar(r, Math.PI + (i / 6) * -Math.PI, [F[0] + x, top + h])), [F[0] + x + r * 0.62, top + h * 0.62], [F[0] + x + r * 0.7, top + h * 0.3], [F[0] + x + r * 1.7, top + 9], [F[0] + x + r * 2.4, top + 2], [F[0] + x - r * 2.4, top + 2], [F[0] + x - r * 1.7, top + 9], [F[0] + x - r * 0.7, top + h * 0.3], [F[0] + x - r * 0.62, top + h * 0.62]], 5, true), shade(mix(c, look.nerve, 0.25), 0.06), { depth: 4, width: 0.9 }); });
  g.ellipse([F[0], top], w, 11, { fill: mix(c, look.nerve, 0.3), stroke: look.edge, width: 1.2 }); g.ellipse([F[0], top + 1.5], w * 0.8, 7.5, { fill: mix(mix(look.nerve, look.blood, 0.35), look.bone, 0.35) });
  const sway = 5 * Math.sin(t * 2.1) + 3 * Math.sin(t * 5.3), H = 152 * (1 + 0.025 * Math.sin(t * 7.7)) * (1 - 0.13 * heat), W = 27 * (1 + 0.22 * heat);
  const tongue = (h, k, y0) => { const at = (u, q) => [F[0] + sway * u * u + q * W * k * 2.02 * Math.sqrt(u) * (1 - u) ** 0.82, F[1] + y0 - h * u], U = range(25, (i) => i / 24); return [...U.map((u) => at(u, -1)), ...U.reverse().map((u) => at(u, 1))]; };
  g.glow(add(F, [0, -70]), 210, mix(look.nerve, look.blood, 0.45), 0.6);
  g.poly(tongue(H, 1, 8), { fill: mix(look.blood, look.nerve, 0.35), alpha: 0.92 });
  g.with({ clip: tongue(H, 1, 8) }, () => g.ellipse(F, W * 1.3, 34, { fill: look.vein, alpha: 0.42 }));
  for (const [h, k, y, col, a] of [[H * 0.86, 0.8, 5, mix(look.nerve, look.blood, 0.12), 0.95], [H * 0.68, 0.58, 0, mix(look.nerve, look.bone, 0.62), 0.95], [H * 0.42, 0.36, -10, shade(look.bone, 0.5), 0.9]]) g.poly(tongue(h, k, y), { fill: col, alpha: a });
  g.line(through([[F[0], top], [F[0] + 1, F[1] - 6], [F[0] + 6, F[1] - 22]], 6), { stroke: look.edge, thick: 5 }).circle([F[0] + 6, F[1] - 22], 2.6, { fill: look.blood });
}
/** The arm that waits for the brain, from the elbow to the fingertip. */
function paleArm(g, look, A, k) {
  const c = mix(look.body, look.bone, 0.34), pts = range(13, (i) => add(A.E, A.v, (i / 12) * 760));
  g.with({ alpha: k }, () => { const q = ribbon(pts, (x) => lerp(112, 66, x) + 26 * Math.sin(Math.PI * x ** 0.6)); g.poly(q, { stroke: mix(look.ground, look.bone, 0.62), width: 2.6 }); g.circle(A.E, 112, { fill: c }); hand(g, look, { pose: A, bones: false, color: c }); g.poly(q, { fill: c }); });
}
/** The figure in parts.mjs stops at the hips. On a phone the page goes lower. */
function legs(g, look) {
  const o = { stroke: mix(look.body, look.muscle, 0.5), width: 1.3 }, hip = through([[519, 816], [543, 880], [556, 980], [556, 1120], [536, 1400], [480, 3000], [440, 5200]], 8), sleeve = through([[-762, 850], [-762, 1000], [-752, 1300], [-704, 1620], [-640, 1620], [-602, 1300], [-598, 1000], [-598, 850]], 8);
  g.poly([[-770, 940], [-590, 940], [-590, 990], [-770, 990]], { fill: look.ground }); for (const [x, w] of [[505, 220], [-599, 94]]) g.rect(x, 822, w, 190, { fill: look.ground }); g.poly(sleeve, { fill: look.body }).line(sleeve, o);
  g.poly([...hip, ...hip.map(([x, y]) => [-x, y]).reverse()], { fill: look.body }).line([hip, hip.map(([x, y]) => [-x, y]), [[0, 1240], [0, 5200]]], o);
}

// ---- The end of the finger, cut open, in the hand's own units (30 to a centimeter)
const SKIN = through([[330, -61], [380, -52], [440, -44], [506, -40], [536, -28], [544, -10], [530, 8], [470, 14], [390, 16], [330, 21]], 16), PADS = track(through([[541, -2], [530, 8], [500, 11.4], [470, 14], [430, 15.6], [390, 16]], 16));
const ENDS = [[[512, -13.6], [522, -12.4], [531, -8.4], [536, -4.4]], [[504, -13], [513, -9], [522, -1.5], [526, 3]], [[491, -12.6], [499, -8], [506, 0], [510, 5.4]], [[476, -12.4], [483, -7], [489, 1], [493, 7]], [[460, -12], [466, -6], [472, 3], [476, 9]]].map((p) => track(through(p, 8)));
const inHand = (g, A, a, f) => g.with({ at: A.W, rot: rad(A.fore + A.hand), alpha: a }, f);
function inside(g, look, A, a) {
  const fat = mix(look.body, look.muscle, 0.34), into = (c) => g.linear([396, 0], [452, 0], [[0, alpha(c, 0)], [1, c]]), top = mix(look.muscle, look.bone, 0.62);
  inHand(g, A, a, () => {
    // the ridges of a fingerprint stand half a millimeter apart: 1.5 units
    for (let d = 1; d < 96; d += 1.5) { const p = PADS.at(d).p; g.circle(add(p, [0, 0.1]), 0.86, { fill: top, stroke: look.edge, width: 0.8, alpha: clamp((96 - d) / 26) }); }
    g.with({ clip: SKIN }, () => {
      g.poly(SKIN, { fill: into(fat) });
      for (let i = 0; i < 230; i++) { const p = [430 + hash(i, 1) * 112, -42 + hash(i, 2) * 58]; g.circle(p, 1.5 + hash(i, 3) * 1.6, { fill: shade(fat, 0.1), stroke: shade(fat, -0.24), width: 0.8, alpha: clamp((p[0] - 430) / 24) }); }
      g.line(SKIN, { stroke: into(shade(look.muscle, -0.14)), thick: 15 }).line(SKIN, { stroke: into(mix(look.muscle, look.bone, 0.32)), thick: 7 }).line(SKIN, { stroke: into(top), thick: 2.8 });
    });
  });
}
const nail = (g, look, A, a) => inHand(g, A, a, () => wax(g, through([[486, -43.6], [506, -43], [524, -38.5], [540, -27], [533, -27], [519, -35], [504, -39], [486, -40]], 6, true), mix(look.bone, look.muscle, 0.22), { depth: 1.4 }));
function endings(g, look, A, ms, a) {
  const fire = phase(ms, 0, 4) * (1 - phase(ms, 9, 18));
  inHand(g, A, a, () => {
    for (const [i, T] of ENDS.entries()) {
      const tip = T.at(T.L), a0 = Math.atan2(tip.dir[1], tip.dir[0]), forks = [-0.7, 0.1, 0.8].map((k) => through([add(tip.p, tip.dir, -4), add(tip.p, tip.dir, -1.5), polar(2.6, a0 + k, tip.p)], 5));
      for (const [q, w] of [[T.pts, 1.25], ...forks.map((f) => [f, 0.62])]) g.line(q, { stroke: look.edge, thick: w + 0.5 }).line(q, { stroke: look.nerve, thick: w });
      if (fire > 0) { g.glow(tip.p, 7.5, look.nerve, 0.85 * fire); for (const q of [...forks, T.pts.slice(-9)]) g.line(q, { stroke: shade(look.nerve, 0.7), thick: 0.7, alpha: fire }); const u = part(ms - i * 0.25, 1.5, 8); if (u > 0 && u < 1) { const p = T.at(T.L * (1 - u)).p; g.glow(p, 5, look.nerve, 0.8).circle(p, 0.95, { fill: shade(look.nerve, 0.75) }); } }
    }
  });
}

// ---- The spinal cord. open: 0.3 is a slice seen from the front, 1 has turned its cut face to us
function slice(g, look, s, ms, R, px) {
  const o = s.open, deep = 46 * (1 - o), rim = range(48, (i) => { const a = (i / 48) * TAU; return [Math.cos(a) * 97 * K, NECK + Math.sin(a) * 68 * K * o]; }), side = mix(look.bone, look.nerve, 0.16);
  if (deep > 0.5) wax(g, [...rim.slice(0, 25).map((p) => add(p, [0, deep])), ...rim.slice(0, 25).reverse()], shade(side, -0.18), { depth: 8 });
  const c = R.C(CORD.ganglion); wax(g, range(30, (i) => { const a = (i / 30) * TAU, q = [24 * Math.cos(a), 14 * Math.sin(a)]; return add(c, [q[0] * 0.9 - q[1] * 0.42, q[0] * 0.42 + q[1]]); }), shade(look.nerve, -0.12), { depth: 7 });
  g.with({ at: [0, NECK], scale: [K, K * o] }, () => cord(g, look, { lit: 0.18 * phase(ms, 62, 72) }));
}
/** The two cells that settle it, inside the gray part of the cord. */
function relay(g, look, s, ms, R, px) {
  const a = clamp((1.7 - px) / 0.5) * clamp((s.open - 0.62) / 0.2); if (a < 0.01) return;
  const one = R.C([36, -14]), two = R.C([48, 32]), fade = 1 - 0.75 * phase(ms, 90, 150);
  g.with({ alpha: a }, () => {
    axon(g, look, through([one, R.C([32, 0]), R.C([36, 14]), R.C([44, 24])], 8), { r: 1.7, wave: ms > 66 && ms < 71 ? (ms - 66) / 5 : undefined, length: 16 });
    neuron(g, look, { at: two, r: 8.5, rot: 0.5, lit: phase(ms, 69, 72) * fade, seed: 4, color: shade(look.nerve, 0.12) });
    neuron(g, look, { at: one, r: 6, rot: 1.7, lit: phase(ms, 64, 67) * fade, seed: 9, color: shade(look.nerve, 0.12) });
  });
}
/** Cells of the brain passing the news along. There are far more than nine. */
function thoughts(g, look, ms, px, lit, R) {
  const a = clamp((2.1 - px) / 0.6); if (a < 0.01) return;
  g.with({ alpha: a }, () => {
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7], [7, 8], [4, 5], [8, 5]]) { const p = NODES[i], q = NODES[j], m = [lerp(p[0], q[0], 0.5) + (q[1] - p[1]) * 0.14, lerp(p[1], q[1], 0.5) - (q[0] - p[0]) * 0.14], k = lit(i), L = i < 4 && j === i + 1 ? R.net.pts.slice(i * 8, i * 8 + 9) : i >= 4 && j === i + 1 ? R.think.pts.slice((i - 4) * 8, (i - 4) * 8 + 9) : through([p, m, q], 8); g.line(L, { stroke: look.edge, thick: 5.4 }).line(L, { stroke: mix(shade(look.nerve, -0.2), shade(look.nerve, 0.55), k), thick: 3.2 }); }
    NODES.forEach((p, i) => neuron(g, look, { at: p, r: 10, rot: i * 2.1, lit: lit(i), seed: i + 3, color: shade(look.nerve, -0.05) }));
  });
}
