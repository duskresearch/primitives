// A potter's kick wheel. The foot pushes for a moment in every turn, the fingers drag on the clay all the way around, and the stone evens it out.
// Everything follows from two steady pushes: the kick over KICK radians at radius RF, and the drag that uses up the same red over one whole turn.
import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, dist, hash, lerp, mod, perp, phase, polar, range, smooth, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { floor, hand } from "./parts.mjs";
import look from "./look.mjs";

const R = 220, THICK = 74, THIN = 2.4;                     // the stone: radius, and its thickness when heavy and when light
const HEAD = 252, POT = HEAD + 15, FLOOR = -104;           // heights: the wheel head, the foot of the pot, the floor. The top of the stone is 0
const KICK = 0.7, RF = 172, WIDE = 74, FROM = -2.35;       // the foot pushes over 0.7 radians, on a circle of radius RF, WIDE hard, starting at this angle
const RB = 68, ZB = 62, DRAG = (WIDE * KICK * RF) / (TAU * RB); // the fingers touch the pot here, and this is how hard they drag: the same area over one turn
const FULL = 7.438, T = 1.273, DOTS = 18, REST = 1 - KICK / TAU;  // kicks held by the thick stone at its middle speed, seconds in a turn, drops of paint in a turn

/** The turning, worked out exactly. Both pushes are steady, so the speed climbs evenly during the kick and falls evenly after it.
 *  It returns the angle since the last kick began, and what is stored in the stone, counted in kicks. */
export const stored = (h) => FULL * (h / THICK);
const swing = (h) => clamp(REST / (4 * stored(h)), 0, 1);  // how far the speed strays from its middle value, as a share of it
export function turned(h, s) {
  const d = swing(h), a = KICK / TAU, lo = 1 - d, hi = 1 + d; s = mod(s, 1);
  return s < a ? TAU * (lo * s + ((hi - lo) * s * s) / (2 * a)) : KICK + TAU * (hi * (s - a) - ((hi - lo) * (s - a) ** 2) / (2 * (1 - a)));
}
const left = (h) => stored(h) * (1 - swing(h)) ** 2;       // kicks still in the stone when the next one comes

const PROFILE = [[42, 0], [52, 9], [63, 34], [68.5, 62], [66, 84], [57, 102], [43, 115], [35, 124], [34, 134]], LIP = [[33, 131], [40, 145], [44, 149], [42.5, 151]], THROWN = through(PROFILE, 4); // the wall is thrown in one smooth curve
const at = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];
const eye = (s, g) => space(g ?? { look }, { yaw: s.yaw, pitch: s.pitch });
const edge = (s) => eye(s).p(at(R, -1.05, -s.h));

export default {
  ask: "How can one kick in every turn keep a potter's wheel running smoothly?",
  live: true, still: 0.318,
  // ahead: a share of a turn. It brings the piled-up drops to the front when nothing moves
  opening: { yaw: -14, pitch: 24, h: THICK, foot: 1, hand: 1, sole: 0, kick: 0, drag: 0, store: 0, dots: 0, brush: 0, frame: 1, ahead: 0 },
  frame: [-420, -440, 760, 640], tall: [-290, -450, 540, 700],
  title: { set: { kick: 1 }, frame: [-400, -430, 700, 560], tall: [-238, -455, 446, 565] },
  beats: [
    { say: "A potter kicks the heavy stone once in every turn. For the rest of the turn nothing pushes it, and the pot still runs smoothly.", at: "r", set: { kick: 1 }, tall: [-250, -495, 440, 690] },
    { say: "All that time her fingers drag on the clay. The drag is light, but it goes all the way around, and in one turn it uses up the whole kick. The two red bands have the same area.", at: "r", set: { kick: 1, drag: 1 }, frame: [-265, -425, 480, 500], tall: [-160, -450, 350, 540] },
    { say: "Make the stone thin. The pot leaps at each kick, and then the fingers drag it almost to a stop.", at: "r", set: { kick: 1, drag: 1, h: THIN }, frame: [-420, -440, 760, 640], tall: [-250, -495, 440, 690] },
    { say: "Paint drips onto the pot at a steady beat. Where the pot runs fast, the drops land far apart. Where it crawls, they pile up.", at: "r", set: { h: THIN, kick: 1, foot: 0, dots: 1, brush: 1, pitch: 38, ahead: 0.36 }, frame: [-200, -388, 312, 232], tall: [-104, -400, 196, 280] },
    { say: "With the thick stone, the same drip makes an even ring.", size: "l", at: "r", set: { kick: 1, foot: 0, dots: 1, brush: 1, pitch: 38, ahead: 0.36 } },
    { say: "A kick doesn't vanish when the foot lifts. It stays in the stone, as motion. The thin stone is so light that it holds only one, and the fingers use that up before the next.", at: "l", set: { h: THIN, pitch: 90, yaw: 0, kick: 1, store: 1, dots: 1, hand: 0, foot: 0, sole: 1, frame: 0 }, frame: [-235, -235, 470, 470], tall: [-160, -284, 320, 512] },
    { say: "Getting the thick stone up to speed took many kicks, and it still holds eight. The fingers use one, the next kick puts it back, and the other seven keep the pot turning.", at: "l", set: { pitch: 90, yaw: 0, kick: 1, store: 1, dots: 1, hand: 0, foot: 0, sole: 1, frame: 0 } },
  ],
  play: { say: "Drag the lower edge of the stone up. Find how thin it can get before the dots bunch up.", at: "r", set: { pitch: 40, yaw: -14, kick: 1, store: 1, dots: 1, foot: 1, sole: 0, hand: 0, frame: 1 }, frame: [-330, -410, 580, 580], tall: [-192, -418, 386, 610], low: { frame: [-330, -410, 580, 650] } },
  handles: [{ key: "h", min: THIN, max: THICK, label: "Thickness of the stone", from: 8, at: (s) => edge(s), value: (s) => { const n = Math.round(stored(s.h) * (1 + swing(s.h)) ** 2); return `The stone holds ${n} ${n === 1 ? "kick" : "kicks"}, and the speed of the pot strays ${Math.round(100 * swing(s.h))} percent to either side`; } }],
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look, t } = env, beat = mod(t / T + s.ahead, 1), ang = turned(s.h, beat), w = eye(s, g), up = Math.cos((s.pitch * Math.PI) / 180), clay = look.bronze;
    if (s.frame > 0.01) boards(g, look, s);
    stone(w, look, s, ang);
    if (s.kick > 0.01) red(w, look, s, ang);
    // the shaft, the wheel head and the pot
    const steel = (z0, z1, r, layer) => w.lathe({ profile: [[r, z0], [r, z1]], n: 32, color: look.steel, gloss: 0.5, layer });
    if (up > 0.05) steel(6, HEAD, 15, 3); w.lathe({ profile: [[34, 0], [34, 10], [22, 16], [15.5, 18]], n: 40, color: look.iron, layer: 2.9, creases: [1] });
    w.lathe({ profile: [[20, HEAD - 26], [30, HEAD - 14], [34, HEAD]], n: 40, color: look.iron, layer: 5 }).cylinder({ at: [0, 0, HEAD], r: 94, h: 15, n: 96, color: look.iron, rim: 0.03, layer: 6 });
    w.decal([0, 0, HEAD + 15.2], [Math.cos(ang), Math.sin(ang), 0], [-Math.sin(ang), Math.cos(ang), 0], () => { for (const r of [58, 70, 82]) g.circle([0, 0], r, { stroke: shade(look.iron, r === 70 ? 0.4 : -0.35), width: 0.9 }); g.line([[74, 0], [90, 0]], { stroke: look.cream, thick: 3 }); }, { layer: 6.1 });
    w.lathe({ at: [0, 0, POT], profile: THROWN, n: 60, color: clay, gloss: 0.35, layer: 7 }).lathe({ at: [0, 0, POT], profile: LIP, n: 60, color: clay, gloss: 0.35, layer: 7.02 });
    w.paint([0, 0, POT + 151], () => { const c = w.p([0, 0, POT + 150.5]), k = Math.max(0.02, w.eye[2]); g.ellipse(c, 43, 43 * k, { fill: shade(clay, 0.25), stroke: look.edge, width: 1.1 }).ellipse(c, 37.5, 37.5 * k, { fill: g.linear([c[0], c[1] - 37 * k], [c[0] + 10, c[1] + 37 * k], [[0, shade(clay, -0.25)], [0.55, shade(clay, -0.55)], [1, shade(clay, -0.8)]]), stroke: look.edge, width: 1.1 }); }, { layer: 7.05 });
    for (const [r, z] of [[57, 20], [66, 45], [67.6, 74], [35, 126]]) w.line(range(61, (i) => at(r + 0.3, Math.PI + w0(s) + (Math.PI * i) / 60, POT + z)), { stroke: shade(clay, -0.4), width: 0.8, alpha: up > 0.1 ? 0.55 : 0, layer: 7.1 });
    if (s.drag > 0.01) wrapped(w, look, s.drag);
    if (s.dots > 0.01) for (let i = 0; i < DOTS; i++) drop(w, look, DRIP - turned(s.h, (i + 0.5) / DOTS) + ang, phase(s.dots, i * 0.045, i * 0.045 + 0.2));
    if (s.sole > 0.01) sole(w, look, foot(s.h, beat), 620 * (1 - phase(s.sole, 0.45, 1)));
    w.done();
    if (s.foot > 0.01) leg(g, look, w, foot(s.h, beat), 700 * (1 - s.foot));
    if (s.hand > 0.01) hand(g, look, { at: add(add(w.p(at(RB, Math.PI + 0.42 + w0(s), POT + ZB)), polar(-112, LEAN)), [-0.55, -1], 620 * (1 - s.hand)), pose: "press", rot: LEAN, sleeve: 900 });
    if (s.brush > 0.01) drip(g, look, w, 260 * (1 - s.brush), mod(beat * DOTS - 0.5, 1));
  },
  notes: {
    answer: "The stone stores the kicks as motion. A heavy stone takes many kicks to get up to speed, and it keeps them while it spins. In each turn the potter's fingers use up one kick and her foot puts one back. The rest stay in the stone, so the speed hardly changes. A wheel made heavy on purpose is called a flywheel.",
    meet: [
      ["Car engines", "In most of them each cylinder pushes only once in every two turns. A heavy wheel on the end of the engine carries it through the gaps."],
      ["Toy cars", "The kind you rev along the floor and let go has a small heavy wheel inside, spun up through gears."],
      ["Old sewing machines", "The foot pedal pushes only on part of each turn. The iron wheel under the table carries the needle through the rest."],
      ["Power grids", "Some grids use fast wheels in a vacuum to take in spare electricity and give it back within seconds."],
    ],
    number: ["4×", "Spin the same wheel twice as fast and it holds four times as much. A wheel twice as thick holds only twice as much."],
    wrong: ["A flywheel makes extra energy for a machine.", "It only gives back what was put in. The thick stone and the thin one turn the pot the same number of times for the same kicks. The thick one does it evenly."],
    about: { name: "Flywheel", wiki: "https://en.wikipedia.org/wiki/Flywheel" }, see: ["motion/inertia", "motion/moment-of-inertia", "motion/energy", "watches/balance-wheel"],
  },
};
const LEAN = 0.55; // how steeply her fingers come down to the clay
const w0 = (s) => (-s.yaw * Math.PI) / 180; // turns with the view, so a thing on the left of the pot stays on the left

/** The stone: a thick disc with a chalk line on it. Its top stays at height 0. */
function stone(w, look, s, ang) {
  const { g } = w, c = look.stone, h = s.h;
  w.cylinder({ at: [0, 0, -h], r: R, h, n: 120, color: c, layer: 2 });
  if (h > 8 && w.eye[2] < 0.97) w.paint([0, 0, -h / 2], () => { for (let i = 0; i < 150; i++) { const a = hash(i, 11) * TAU + ang, z = -h * (0.06 + 0.88 * hash(i, 12)), k = 0.8 + 1.8 * hash(i, 13); if (Math.cos(a) * w.eye[0] + Math.sin(a) * w.eye[1] < 0.12) continue; g.ellipse(w.p(at(R, a, z)), k * 1.1, k * 0.8, { fill: shade(c, i % 3 ? -0.42 : 0.3), alpha: 0.6 }); } }, { layer: 2.02 });
  w.decal([0, 0, 0.1], [Math.cos(ang), Math.sin(ang), 0], [-Math.sin(ang), Math.cos(ang), 0], () => {
    for (let i = 0; i < 230; i++) { const p = polar(R * 0.98 * Math.sqrt(hash(i, 1)), hash(i, 2) * TAU), k = hash(i, 3); g.ellipse(p, 0.9 + 2.4 * k, 0.8 + 1.3 * k, { fill: shade(c, i % 3 ? -0.3 : 0.45), alpha: 0.6 }, k * 3); }
    g.circle([0, 0], R - 7, { stroke: shade(c, 0.45), width: 1.1 }).line([[44, 0], [R - 8, 0]], { stroke: look.cream, thick: 4, alpha: 0.95 });
  }, { layer: 2.05 });
}
/** The kicks held in the stone. Each is as wide as the foot pushes hard and as long as it pushed far. The last one is being used up. */
function red(w, look, s, ang) {
  const { g } = w, tip = 0.15;
  const band = (head, long, al) => { // head and length in radians. The point keeps its shape, so the bands nest however short they get
    al *= phase(long, 0.02, 0.07); if (al < 0.01) return; const n = Math.max(2, Math.ceil(long / 0.05)), q = (a, d) => w.p(at(RF + d, a, 0.3)), side = (d, i) => q(head - tip - long + (long * i) / n, d);
    const e = [...range(n + 1, (i) => side(WIDE / 2, i)), q(head, 0), ...range(n + 1, (i) => side(-WIDE / 2, n - i)), q(head - long, 0)];
    w.paint([0, 0, 0.3], () => g.poly(e, { fill: look.push, stroke: look.edge, width: 1.3, alpha: al }).line(range(n + 1, (i) => side(WIDE / 2 - 5, i)), { stroke: shade(look.push, 0.4), width: 1.1, alpha: 0.75 * al }), { layer: 2.1 });
  };
  const head = FROM + ang + tip / 2; band(head, Math.min(ang, KICK) - (KICK * ang) / TAU, s.kick);
  if (s.store > 0.01) range(7, (j) => band(head - ((j + 1) * TAU) / 8, KICK * clamp(left(s.h) - j) * phase(s.store, j / 9, (j + 2.5) / 9.5), 1));
}
/** The drag of the fingers, wrapped once around the pot. It unrolls from under them. It is brightest where the fingers are and fades as the clay moves on. */
function wrapped(w, look, far) {
  const a0 = Math.PI + 0.35 - 0.24, n = 72, z = POT + ZB, { g } = w;
  w.paint([0, 0, z], () => { const top = [], low = [];
    let end; for (let i = 0; i < n * far; i++) { const a = a0 + (TAU * i) / n, b = a + TAU / n, m = [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0]; if (!w.faces(m)) continue; const q = [at(RB - 0.6, a, z - DRAG / 2), at(RB - 0.6, b, z - DRAG / 2), at(RB + 0.2, b, z + DRAG / 2), at(RB + 0.2, a, z + DRAG / 2)].map(w.p), c = mix(w.tone(m, look.push, 0.2), w.tone(m, look.bronze, 0.2), 0.7 * (i / n)); g.poly(q, { fill: c, stroke: c, width: 0.7 }); top.push([q[3], q[2]]); low.push([q[0], q[1]]); end = i > n * far - 1 && far < 0.99 ? [q[1], q[2]] : null; }
    g.line([...top, ...low, ...(end ? [end] : [])], { stroke: look.edge, width: 1.2 }); }, { layer: 7.2 });
}

// ---- The paint
const DRIP = -0.5, RD = 57, ZD = 102.5; // where the drops land on the shoulder of the pot
function drop(w, look, a, al) {
  const u = [-Math.sin(a), Math.cos(a), 0], n = [Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.69], v = [-Math.cos(a) * 0.69, -Math.sin(a) * 0.69, 0.72]; if (n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2] < 0.14) return;
  const c = at(RD + 0.6, a, POT + ZD), ring = range(20, (i) => { const [x, y] = polar(5, (i / 20) * TAU); return [0, 1, 2].map((k) => c[k] + u[k] * x + v[k] * y); });
  w.face(ring, { color: look.cream, flat: true, normal: n, alpha: al, layer: 7.3 });
}
function drip(g, look, w, away, fall) {
  const land = w.p(at(RD, DRIP, POT + ZD + 4)), tip = [land[0] + away * 0.7, land[1] - 74 - away];
  {
    if (away < 30) g.circle([land[0], lerp(tip[1] + 6, land[1], fall * fall)], 3.6, { fill: look.cream, stroke: look.edge, width: 1 });
    g.with({ at: tip, rot: 0.62 }, () => {
      g.poly([[-4.5, -46], [4.5, -46], [5.5, -260], [-5.5, -260]], { fill: g.linear([-5, 0], [5, 0], [[0, shade(look.wood, 0.2)], [1, shade(look.wood, -0.3)]]), stroke: look.edge, width: 1.2 }).poly([[-6.5, -30], [6.5, -30], [5, -54], [-5, -54]], { fill: look.steel, stroke: look.edge, width: 1.1 });
      const hair = through([[-6, -31], [-8.5, -18], [-4, -5], [0, 3], [4, -5], [8.5, -18], [6, -31]], 8); g.poly(hair, { fill: look.cream, stroke: look.edge, width: 1.1 }).line([[-3, -28], [-2, -8]], { stroke: shade(look.cream, -0.4), width: 0.8 });
    });
  }
}

// ---- The boards the wheel stands on
function boards(g, look, s) {
  const off = 900 * (1 - s.frame) ** 1.3, gap = -FLOOR - s.h; // they slide off down the page when we look from above. gap: the air under the stone
  g.with({ at: [0, off] }, () => { const f = eye(s, g), k = f.eye[2], r = R * 1.12 + gap * 0.3, c = f.p([10 + gap * 0.3, -12 - gap * 0.35, FLOOR]); floor(f, look, { x: [-300, 300], y: [-250, 250], z: FLOOR, planks: 7 }); f.cylinder({ at: [0, 0, FLOOR], r: 46, h: 14, color: look.iron, layer: 1 }).cylinder({ at: [0, 0, FLOOR + 14], r: 15, h: 90, color: look.steel, layer: 1.1 }).paint([0, 0, FLOOR], () => g.with({ clip: [[-300, -250], [300, -250], [300, 250], [-300, 250]].map(([x, y]) => f.p([x, y, FLOOR])) }, () => g.with({ at: [c[0], c[1] - off], scale: [1, k] }, () => g.circle([0, 0], r, { fill: g.radial([0, 0], r, [[0, alpha(look.edge, 0.62)], [0.86 - gap / 280, alpha(look.edge, 0.55)], [1, alpha(look.edge, 0)]]) }))), { layer: 0.5 }).done(); });
}

// ---- The potter's right leg. She sits on the left, and pushes the near side of the stone away from her.
/** Where the ball of the foot is: on the stone and moving with it during the kick, then up and back for the next one. */
function foot(h, s) {
  const a = KICK / TAU; if (s < a) return { p: at(RF, FROM + turned(h, s), 0), lift: 0 };
  const u = (s - a) / (1 - a), k = smooth(clamp(u / 0.86)), q = at(RF, lerp(FROM + KICK, FROM, k), 0), z = 58 * Math.sin(Math.PI * clamp(u) ** 0.8); return { p: [q[0], q[1], z], lift: z / 58 };
}
const limb = (pts, wide) => { const L = pts.map((p, i) => { const d = unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(0, i - 1)])); return [add(p, perp(d), wide[i]), add(p, perp(d), -wide[i])]; }); return [...through(L.map((q) => q[0]), 8), ...through(L.map((q) => q[1]).reverse(), 8)]; };
function leg(g, look, w, { p, lift }, away) {
  const out = [-away, -away * 0.4], ball = add(w.p(p), out), ball0 = add(w.p(at(RF, FROM + KICK / 2, 0)), out), rot = 0.03 - 0.2 * lift, leather = shade(look.wood, -0.05), cloth = shade(look.iron, -0.38), pen = { stroke: look.edge, width: 1.4 };
  const spin = ([x, y]) => [ball[0] + x * Math.cos(rot) - y * Math.sin(rot), ball[1] + x * Math.sin(rot) + y * Math.cos(rot)], ankle = spin([-92, -76]), hip = add(ball0, [-560, -262]), A = 330, B = 290, D = Math.min(dist(hip, ankle), A + B - 1), m = unit(sub(ankle, hip)), k = (A * A - B * B + D * D) / (2 * D), up = perp(m), knee = add(add(hip, m, k), up, -Math.sqrt(Math.max(0, A * A - k * k)) * Math.sign(up[1]));
  {
    g.with({ at: ball, rot }, () => {
      const upper = through([[-126, -12], [-132, -40], [-126, -72], [-120, -98], [-66, -100], [-56, -74], [-34, -58], [-2, -46], [34, -38], [56, -24], [60, -10], [52, -9]], 7);
      g.poly(upper, { fill: leather, ...pen }).with({ clip: upper }, () => g.poly([[-140, -8], [70, -8], [70, -16], [10, -20], [-60, -26], [-118, -60], [-140, -90]], { fill: shade(leather, -0.28), alpha: 0.8 }).line([through([[24, -46], [16, -28], [20, -8]], 6), through([[-58, -78], [-76, -52], [-72, -10]], 6)], { stroke: shade(leather, -0.55), width: 1.1 }).line(through([[30, -30], [44, -25], [52, -17]], 6), { stroke: shade(leather, 0.5), width: 1.6 }));
      g.line(range(4, (i) => [[-50 + i * 13, -68 + i * 6.5], [-40 + i * 13, -52 + i * 5]]), { stroke: look.cream, width: 2 });
      g.poly([[-134, -14], [-60, -11], [-52, -9], [40, -9], [62, -14], [66, -8], [56, 0], [-48, 0], [-56, -4], [-68, 0], [-132, 0], [-137, -6]], { fill: shade(leather, -0.62), ...pen });
    });
    const c = spin([-93, -86]), pts = [c, lerpP(c, knee, 0.45), lerpP(c, knee, 0.86), add(knee, [-6, 4]), lerpP(knee, hip, 0.3), lerpP(knee, hip, 1.3), lerpP(knee, hip, 4)], shape = limb(pts, [37, 42, 50, 54, 62, 72, 84]);
    g.poly(shape, { fill: cloth, ...pen }).with({ clip: shape }, () => { const low = limb(pts.map((q, i) => add(q, i < 3 ? [-34, 8] : [-4, 46])), [30, 34, 38, 36, 40, 46, 56]); g.poly(low, { fill: shade(cloth, -0.3), alpha: 0.75 }); const n = unit(sub(knee, c)), q = perp(n); g.line([[add(add(c, n, 14), q, -60), add(add(c, n, 14), q, 60)]], { stroke: shade(cloth, 0.35), width: 1, dash: [4, 3] }).line([through([add(knee, [40, -8]), add(knee, [14, 14]), add(knee, [-14, 20])], 6), through([add(knee, [44, 12]), add(knee, [22, 26]), add(knee, [2, 40])], 6)], { stroke: shade(cloth, -0.5), width: 1.1 }); });
  }
}
const lerpP = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
/** The same shoe from straight above, narrower than the push it makes so the red shows on both sides. */
function sole(w, look, { p }, away) {
  const { g } = w, leather = shade(look.wood, -0.05), cloth = shade(look.iron, -0.38), pen = { stroke: look.edge, width: 1.4 };
  w.decal([p[0] - away, p[1], p[2] + 1], [1, 0, 0], [0, -1, 0], () => {
    const upper = through([[64, 4], [52, -20], [14, -31], [-40, -25], [-92, -24], [-128, -22], [-139, 0], [-128, 22], [-92, 23], [-40, 23], [14, 28], [50, 24]], 7, true), leg = through([[-62, -31], [-220, -44], [-620, -58], [-1200, -30], [-1200, 210], [-620, 118], [-220, 60], [-64, 31]], 8);
    g.poly(upper.map(([x, y]) => [x * 1.025 + 1, y * 1.06]), { fill: shade(leather, -0.62), ...pen }).poly(upper, { fill: leather, ...pen });
    g.line([through([[22, -29], [30, 0], [22, 27]], 6)], { stroke: shade(leather, -0.55), width: 1.1 }).poly(through([[4, -9], [-60, -12], [-60, 12], [4, 9]], 6, true), { fill: shade(leather, -0.3), stroke: look.edge, width: 1 }).line(range(5, (i) => [[-46 + i * 11, -12], [-40 + i * 11, 12]]), { stroke: look.cream, width: 2.2 });
    g.poly(leg, { fill: cloth, ...pen }).with({ clip: leg }, () => g.poly([[-60, 8], [-300, 34], [-1200, 130], [-1200, 260], [-60, 90]], { fill: shade(cloth, -0.3), alpha: 0.75 }).line([[-76, -60], [-76, 60]], { stroke: shade(cloth, 0.35), width: 1, dash: [4, 3] }));
  }, { layer: 9 });
}
