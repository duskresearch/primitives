// Two lamps on a hanging shelf that light in turn, and the cell that takes them for one lamp on the move.
// Two clocks: a quick one the reader's own eye is fooled by, and a slow one that lets the signals be followed.
import { TAU, along, arc, clamp, cubic, hash, length, lerp, mod, part, phase, polar, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { card, lamp, turned } from "./parts.mjs";

const STILL = 0.62, r = 44, UP = 74 * (r / 34), W = 262, THICK = 17, RING = 66; // UP: from the shelf to the middle of a bulb
// ---- The quick clock. One lamp is lit for 0.36 s, both are dark for 0.06 s, then the other is lit.
const BEAT = 0.42, LIT = 0.36;
const quick = (t, which) => { const k = mod(t - STILL + 0.2 + BEAT, 2 * BEAT) - which * BEAT; return k < 0 ? 0 : Math.min(part(k, 0, 0.03), 1 - part(k, LIT, LIT + 0.03)); };
// ---- The slow clock: left, then right, then a rest. The two nerves differ in length by exactly one step of it.
const X0 = 130, STEP = 1.2, ROUND = 4, BODY = [26, 332], TOP = -UP + RING;
const LONG = [[-X0, TOP], [-X0, 44], ...arc([-X0 + 20, 44], 20, Math.PI, Math.PI / 2, 8), ...range(4, (i) => { const y = 64 + i * 40, right = i % 2 === 0, x = right ? -52 : -196; return arc([x, y + 20], 20, -TAU / 4, right ? TAU / 4 : -TAU * 0.75, 14); }).flat(), ...cubic([-120, 224], [-40, 224], [-14, 250], [6, 298], 18)];
const SHORT = [[X0, TOP], [X0, 150], ...cubic([X0, 150], [X0, 240], [70, 250], [48, 298], 24)];
const SPEED = (length(LONG) - length(SHORT)) / STEP, MEET = STEP + length(SHORT) / SPEED;
const slow = (t, when) => mod(t - STILL + when, ROUND);
const lit = (k, from) => Math.min(part(k, from, from + 0.05), 1 - part(k, from + STEP * 0.88, from + STEP * 0.95));
const fires = (k) => (k < MEET ? 0 : part(k, MEET, MEET + 0.06) * (1 - smooth(part(k, MEET + 0.35, MEET + 1.3))));

export default {
  ask: "Two lamps blink in turn. Why do you see one light hop back and forth?",
  live: true, still: STILL,
  opening: { X: X0, H: 900, slow: 0, when: 1.45, nerve: 0, cover: 0, carry: 0, tint: 0, hop: 1, near: 1 }, // near: on a phone the lamps stand closer together, so they can be larger
  frame: [-232, -214, 464, 290], tall: [-196, -310, 392, 440],
  title: { set: {}, frame: [-210, -174, 420, 282], tall: [-146, -456, 292, 440], room: [0, 0, 1, 1], at: "bl", flood: "night" },
  beats: [
    { say: "One lamp goes dark, and the other lights up. Rest your eyes on the gap between them, and one light seems to hop across it.", at: "bl", set: {}, frame: [-270, -255, 540, 310], tall: [-146, -470, 292, 474], flood: "night" },
    { say: "Cover one lamp, and the hopping stops. Nothing ever crossed the gap.", size: "l", at: "r", set: { cover: 1, hop: 0 }, frame: [-252, -250, 546, 330], tall: [-126, -400, 252, 394], flood: "night" },
    { say: "Now slow the lamps down. A cell in your brain listens to two places at once. The signal from the left takes more time, drawn here as a longer way around.", at: "l", set: { slow: 1, nerve: 1, when: 1.45, hop: 0, near: 0 }, frame: [-262, -186, 524, 630], tall: [-222, -190, 444, 640], flood: "night" },
    { say: "Light on the left, then light on the right, and both signals arrive together. That is when the cell fires hardest. That is how you see movement to the right.", at: "r", set: { slow: 1, nerve: 1, when: MEET + 0.2, hop: 0, near: 0 }, frame: [-76, 232, 220, 170], tall: [-76, 200, 210, 250], flood: "night" },
    { say: "Carry one lit lamp across, and the cell gets the same signals.", at: "l", set: { slow: 1, nerve: 1, carry: 1, when: MEET + 0.2, hop: 0, near: 0 }, frame: [-262, -186, 524, 630], tall: [-222, -190, 444, 640], flood: "night" },
    { say: "Give each lamp its own color, and many people see the light change color halfway. The second lamp isn't lit yet at that point, so the brain seems to settle on the trip only afterward.", at: "bl", set: { tint: 1, when: MEET + 0.2 }, frame: [-124, -152, 248, 178], tall: [-122, -340, 244, 348], flood: "night" },
    { say: "Light four lamps two at a time, corner to corner. Your brain joins each light that goes out to the nearest one that comes on. One moving lamp would send it the same signals, so you see a hop.", at: "l", set: { H: 230, X: 168, when: MEET + 0.2, near: 0 }, frame: [-286, -410, 560, 464], tall: [-226, -600, 452, 498], flood: "night" },
  ],
  play: { say: "Drag the top lamp until the lights stop hopping up and down and hop sideways. Then find the place where your brain can go either way.", at: "r", set: { H: 236, X: 128, when: MEET + 0.2, near: 0 }, frame: [-250, -500, 500, 550], tall: [-226, -600, 452, 498], flood: "night" },
  handles: [{ key: "X", keys: ["X", "H"], ranges: { X: [62, 186], H: [178, 340] }, min: 62, max: 186, label: ["How far apart the lamps are from side to side", "How far apart the lamps are up and down"], value: (s) => { const k = (2 * s.X) / s.H; return `The lamps are ${k.toFixed(1)} times as far apart sideways as up and down, so the lights ${Math.abs(k - 1) < 0.06 ? "can hop either way" : k > 1 ? "seem to hop up and down" : "seem to hop sideways"}`; }, from: 8, at: (s) => [s.X, -s.H - UP], drag: (p) => ({ X: clamp(p[0], 62, 186), H: clamp(-p[1] - UP, 178, 340) }) }],
  thumb: 0, strip: [1, 4, 5, 7],
  draw(g, s, env) {
    const { look, view, t } = env, k = slow(t, s.when), calm = phase(s.slow, 0.3, 0.7), still = env.still || env.thumb;
    const on = [0, 1].map((i) => lerp(quick(t, i), lit(k, i * STEP), calm)), warm = look.lamp, cool = mix(look.petrol, look.enamel, 0.42);
    const colors = [mix(warm, look.iris, 0.85 * s.tint), mix(warm, cool, s.tint)], top = -Math.max(178, s.H), two = top > view[1] - 60;
    const near = env.tall ? smooth(s.near) : 0, X = s.X - 56 * near, wide = W - 116 * near, half = 86 - 36 * near; // half: half the width of the card
    g.rect(view[0] - 2, view[1] - 2, view[2] - view[0] + 4, view[3] - view[1] + 4, { fill: g.radial([0, -UP], 620, [[0, mix(look.night, look.wood, 0.2)], [0.5, mix(look.night, look.wood, 0.07)], [1, look.night]]) });
    // ---- the shelves, hung on two brass rods
    for (const x of [18 - wide, wide - 18]) { g.rect(x - 3, view[1] - 9, 6, THICK + 12 - view[1] + 9, { fill: g.linear([x - 3, 0], [x + 3, 0], [[0, shade(look.brass, -0.35)], [0.35, shade(look.brass, 0.3)], [1, shade(look.brass, -0.6)]]), stroke: look.edge, width: 0.8 }); }
    // the lamp that is carried: lit from left to right, then dark on its way back
    const go = k < STEP ? k / STEP : k < STEP * 1.9 ? 1 : 1 - smooth(part(k, STEP * 1.95, ROUND - 0.25)), xL = lerp(-X, lerp(-X, X, go), smooth(s.carry)), away = smooth(s.carry) * 620;
    const carried = lerp(on[0], Math.min(part(k, 0, 0.05), 1 - part(k, STEP * 1.88, STEP * 1.95)), phase(s.carry, 0.2, 0.8));
    const cover = smooth(s.cover), low = [{ x: xL, on: carried, c: colors[0] }, { x: X, on: on[1] * (1 - cover) * (1 - part(s.carry, 0, 0.15)), c: colors[1], up: away }];
    const high = [{ x: -X, on: on[1], c: colors[1] }, { x: X, on: on[0], c: colors[0] }];
    const shelf = (y, lamps) => {
      shelfBoard(g, look, y, lamps, wide);
      for (const l of lamps) if (y - (l.up ?? 0) > view[1] - 20) lamp(g, { ...look, lamp: l.c }, [l.x, y - (l.up ?? 0)], r, { on: l.on });
    };
    if (two) shelf(top, high);
    shelf(0, low);
    // ---- a still picture can't blink, so it shows the trip your eye makes up
    if (still) {
      const hop = (a, b, c0, c1, k, arch) => range(5, (i) => (i + 1) / 6).forEach((u) => { const p = [lerp(a[0], b[0], u) + (a[0] === b[0] ? Math.sign(a[0]) * arch * Math.sin(Math.PI * u) : 0), lerp(a[1], b[1], u) - (a[0] === b[0] ? 0 : arch * Math.sin(Math.PI * u))], c = u < 0.49 ? c0 : c1; g.circle(p, r * 0.94, { fill: g.radial(p, r, [[0, alpha(c, 0.05)], [0.7, alpha(c, 0.16)], [1, alpha(c, 0.5)]]), alpha: k * (0.2 + 0.65 * u) }); });
      if (s.hop > 0 && !two) hop([-X, -UP], [X, -UP], colors[0], colors[1], s.hop * (1 - s.nerve), s.tint > 0.5 ? 0 : 22);
      if (two) { const k = clamp((900 - s.H) / 600), side = 2 * X < s.H; if (side) { hop([X, top - UP], [-X, top - UP], warm, warm, k, 12); hop([-X, -UP], [X, -UP], warm, warm, k, 12); } else { hop([X, top - UP], [X, -UP], warm, warm, k, 26); hop([-X, -UP], [-X, top - UP], warm, warm, k, 26); } }
    }
    // ---- the card
    if (cover > 0.001) { const x = lerp(view[2] + 40, X - half, cover), c = 2 * half; card(g, look, [x, -196, c, 195], [], { lift: 5 }); g.rect(x, -196, c, 195, { fill: g.linear([x, 0], [x + c, 0], [[0, alpha(look.shadow, 0.3)], [1, alpha(look.shadow, 0.62)]]) }).rect(x, -196, c, 195, { fill: g.radial([x - 90, -60], 260, [[0, alpha(look.lamp, 0.95)], [0.4, alpha(look.lamp, 0.75)], [1, alpha(look.lamp, 0)]]), alpha: on[0] * cover }).rect(x, -196, c, 195, { stroke: look.edge, width: 1.2 }); g.shadow([x + half + 4, 1], half + 4, 5, 0.5); }
    // ---- the cell and its two nerves, which come up from below
    if (s.nerve > 0.001) g.with({ at: [0, 760 * (1 - smooth(s.nerve))] }, () => nerves(g, look, k, part(s.nerve, 0.6, 0.97)));
  },
  notes: {
    answer: "Cells in your brain compare what happens at two neighboring places. They fire hardest when light at one place is followed a moment later by light at the next. A moving lamp does that, and so do two lamps blinking in turn. The brain gets the same signals, so it shows you one light that travels. Seeing movement where nothing moves is called apparent motion.",
    meet: [
      ["Theater signs", "The lights that race around an old theater sign never leave their sockets. Each bulb goes dark as its neighbor lights up."],
      ["Railroad crossings", "The two red lamps at a crossing flash in turn. Early crossing signals called wigwags had one red lamp on a real swinging arm."],
      ["Frankfurt, 1912", "Max Wertheimer published careful tests of shapes flashed in turn. The work helped start a new school of psychology, called Gestalt."],
      ["Every screen", "Nothing on this screen moves either. A sliding picture is a row of tiny lights that change color in turn."],
    ],
    number: ["0.06 s", "About how long the dark gap between two flashes lasted when Max Wertheimer's viewers saw the smoothest movement. The lamps on this page leave the same gap."],
    wrong: ["The eye holds on to the first light until the second one appears.", "Then you would see two lights at once. You see one light in between, at a place where no light ever was. The brain adds it."],
    about: { name: "Beta movement", wiki: "https://en.wikipedia.org/wiki/Beta_movement" }, see: ["perception/wagon-wheel-effect", "design/zoetrope", "perception/motion-aftereffect"],
  },
};

/** A plank seen from the front, lit by the lamps that stand on it. */
function shelfBoard(g, look, y, lamps, wide) {
  const box = [[-wide, y], [wide, y], [wide, y + THICK], [-wide, y + THICK]], wood = mix(look.wood, look.night, 0.42);
  g.poly(box, { fill: g.linear([0, y], [0, y + THICK], [[0, shade(wood, 0.22)], [0.16, wood], [1, shade(wood, -0.42)]]), stroke: look.edge, width: 1.3 });
  g.with({ clip: box }, () => {
    for (let i = 0; i < 5; i++) g.line(range(41, (j) => { const x = lerp(-wide, wide, j / 40); return [x, y + 3 + i * 3.1 + 1.1 * Math.sin(x * 0.021 + i * 1.7 + hash(i, 3) * 6)]; }), { stroke: shade(wood, -0.5), width: 0.8, alpha: 0.55 });
    for (const l of lamps) if (l.on > 0.01 && !(l.up > 40)) g.rect(l.x - 170, y, 340, THICK, { fill: g.radial([l.x, y - 20], 165, [[0, alpha(l.c, 0.62)], [0.4, alpha(l.c, 0.28)], [1, alpha(l.c, 0)]]), alpha: l.on });
  });
  for (const x of [18 - wide, wide - 18]) turned(g, look, [x, y + THICK], [[9, 0], [9, 5], [6, 7], [6, 11]]);
}
/** Two glass rings that watch the lamps, two nerves, and the cell where they meet. Signals run at one speed in both. */
function nerves(g, look, k, live) {
  const f = live * fires(k), skin = mix(look.bone, look.wood, 0.28), hot = mix(look.iris, look.lamp, 0.55 * f), axon = cubic([BODY[0] + 4, BODY[1] + 26], [BODY[0] + 16, BODY[1] + 80], [BODY[0] - 34, BODY[1] + 110], [BODY[0] - 6, BODY[1] + 420], 30);
  const strand = (pts, w) => g.line(pts, { stroke: look.edge, thick: w + 2.4, join: "round", cap: "round" }).line(pts, { stroke: shade(skin, -0.34), thick: w, join: "round", cap: "round" }).line(pts.map(([x, y]) => [x - w * 0.12, y - w * 0.12]), { stroke: skin, thick: w * 0.62, join: "round", cap: "round" }).line(pts.map(([x, y]) => [x - w * 0.2, y - w * 0.2]), { stroke: shade(skin, 0.5), thick: w * 0.17, join: "round", cap: "round", alpha: 0.8 });
  for (const [x, on] of [[-X0, lit(k, 0)], [X0, lit(k, STEP)]]) g.circle([x, -UP], RING, { fill: alpha(look.petrol, 0.12 + 0.1 * on) }).circle([x, -UP], RING, { stroke: look.edge, thick: 6 }).circle([x, -UP], RING, { stroke: mix(shade(look.petrol, 0.3), look.lamp, 0.4 * on), thick: 4 }).arc([x, -UP], RING, Math.PI * 1.08, Math.PI * 1.42, { stroke: shade(look.petrol, 0.8), thick: 1.4 });
  // the cell body, with short branches that end in nothing here
  if (f > 0) g.glow(BODY, 150, look.lamp, 0.9 * f);
  for (const [a, l, b] of [[2.75, 74, 0.3], [0.35, 82, -0.3], [2.15, 60, -0.35], [1.0, 58, 0.4], [3.6, 50, 0.3], [5.75, 52, -0.2]]) { const p = polar(20, a, BODY), q = polar(l * 0.62, a + b * 0.4, BODY), e = polar(l, a + b, BODY), e2 = polar(l * 0.95, a - b * 0.5, BODY); for (const [c, d] of [[look.edge, 2.2], [mix(shade(look.iris, -0.22), look.lamp, 0.5 * f), 0]]) g.line([p, q], { stroke: c, thick: 7 + d, cap: "round" }).line([q, e], { stroke: c, thick: 3.6 + d, cap: "round" }).line([q, e2], { stroke: c, thick: 2.8 + d, cap: "round" }); }
  strand(axon, 7);
  const blob = range(72, (i) => { const a = (i / 72) * TAU; return polar(31 + 3.4 * Math.sin(3 * a + 0.6) + 1.8 * Math.sin(5 * a), a, BODY); });
  g.poly(blob, { fill: g.radial(BODY, 40, [[0, shade(hot, 0.42)], [0.45, hot], [1, shade(hot, -0.42 + 0.3 * f)]], [BODY[0] - 13, BODY[1] - 15]), stroke: look.edge, width: 1.5 });
  g.circle([BODY[0] + 3, BODY[1] + 3], 11, { fill: shade(hot, -0.34), stroke: shade(look.iris, -0.7), width: 0.9 }).circle([BODY[0], BODY[1]], 3.4, { fill: shade(look.iris, -0.75) });
  strand(LONG, 8); strand(SHORT, 8);
  // each nerve ends in a small foot that all but touches the cell
  for (const [p, a] of [[LONG.at(-1), 1.18], [SHORT.at(-1), 1.95]]) g.with({ at: p, rot: a }, () => g.ellipse([2, 0], 6, 10, { fill: g.linear([0, -10], [0, 10], [[0, shade(skin, 0.3)], [1, shade(skin, -0.35)]]), stroke: look.edge, width: 1.3 }));
  if (live <= 0) return;
  const run = (pts, from) => { const L = length(pts), d = (k - from) * SPEED; if (d < 0 || d > L + 60) return; range(12, (i) => 11 - i).forEach((i) => { const q = d - i * 5; if (q < 0 || q > L) return; const { p } = along(pts, q / L), ends = clamp(Math.min(q, L - q) / 14); if (!i) g.glow(p, 46, look.lamp, 0.9 * ends); g.circle(p, 6.4 * (1 - i / 14), { fill: mix(look.lamp, look.iris, i / 12), alpha: (1 - i / 13) * ends }); }); };
  g.with({ alpha: live }, () => { run(LONG, 0); run(SHORT, STEP); run(axon, MEET + 0.05); });
}
