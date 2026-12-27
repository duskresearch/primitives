// Teeth go by one for one. A small gear marks a big one with paint, the teeth are counted, and three gears show the same twelve teeth.
import { space, unit3 } from "../../engine/solid.mjs";
import { TAU, clamp, gear as outline, lerp, mesh, part, phase, polar, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { M, PUSH, cog, crank, hand, pitch, pushOn, shaft, spot } from "./parts.mjs";

const BIG = 48, MID = 24, SIZES = [12, 16, 24], O = [0, 0, 0], DIR = -2.62, UP = -1.02, DEEP = 32, ARM = 160, FRONT = -44; // DIR and UP: where the small and the middle gear sit around the big one
const flat = { look: { ink: "#000", edge: "#000" } }, YAW = -22, PITCH = 17, mod = (a, n) => ((a % n) + n) % n;
const view = (s, g = flat) => space(g, { yaw: s.yaw, pitch: s.pitch });
const frame = (p, w, h, yaw = YAW, pitch = PITCH) => { const c = view({ yaw, pitch }).p(p); return [c[0] - w / 2, c[1] - h / 2, w, h]; };
/** The nearest small gear that exists, and how far it has slid out of mesh while another one takes its place. */
const pick = (n) => { const t = SIZES.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)); return { t, out: 700 * smooth(clamp(Math.abs(n - t) / 1.6)) }; };
const seat = (t, out = 0) => spot(O, pitch(t + BIG) + out, DIR), MEET = spot(O, pitch(BIG), DIR);
// Turn counts trips of the small gear. On a whole number its painted tooth, tooth 1, points straight at the big gear and its handle points straight away.
// The scroll uses turns 0 to 7 with 12 teeth. On the last screen the reader's own turns come after those seven (s.past), with as many teeth as they choose.
const STORY = 7, smallAt = (turn) => DIR + Math.PI + turn * TAU, armAt = (turn) => DIR + turn * TAU;
const teethBy = (turn, small) => { const k = SIZES.findIndex((n) => n >= small - 1e-6), hi = SIZES[k], lo = SIZES[Math.max(0, k - 1)], t = hi === lo ? hi : lerp(lo, hi, phase((small - lo) / (hi - lo), 0.2, 0.8)); return Math.min(turn, STORY) * 12 + Math.max(0, turn - STORY) * t; };
const bigAt = (turn, small) => DIR + ((0.5 - teethBy(turn, small)) * TAU) / BIG;
/** Between two screens the parts change places first, and the gears turn after that. */
function staged(o) {
  const small = 12 + (o.small - 12) * clamp(o.past / STORY), turn = o.turn + o.past, s = { ...o, small, turn }, n = Math.floor(turn), go = phase(turn - n, 0.45, 1);
  if (n === 5) return { ...s, turn: n + go, crank: part(s.crank, 0, 0.4), red: 1 };
  if (n === 6) return { ...s, turn: n + go, crank: part(s.crank, 0.5, 0.84), red: part(s.red, 0.84, 1), trio: part(s.trio, 0.16, 0.55) };
  return n > 6 && s.crank < 1 ? { ...s, turn: STORY + (turn - STORY) * phase(s.crank, 0.45, 1), crank: part(s.crank, 0, 0.4), red: 1, trio: part(s.trio, 0.6, 1) } : s;
}
const grip = (o) => { const s = staged(o), { t, out } = pick(s.small); return spot(seat(t, out), ARM, armAt(s.turn), FRONT - 60); };

/** Paint left in the gap after the tooth at angle a: both sides, the floor, and a little of the face. */
const smear = (pts, q, a, step) => [...range(8, (j) => pts[mod(q + 6 + j, pts.length)]), ...range(11, (j) => { const f = 1 - j / 10; return polar(pts.r + lerp(-27, 7, Math.abs(2 * f - 1) ** 2.6), a + lerp(0.03, 0.97, f) * step); })];
/** Paint on a gear: the front of a shape, and the sides that go back from its first n points. */
const coat = (w, look, at, shape, n, color, layer) => w.paint(at, () => {
  const put = ([x, y], d) => w.p([at[0] + x, at[1] + d, at[2] - y]), ink = { stroke: look.edge, width: 1 }, sides = range(n - 1, (i) => { const [a, b] = [shape[i], shape[i + 1]], v = unit3([b[1] - a[1], 0, b[0] - a[0]]); return { a, b, v, see: w.faces(v) }; });
  for (const { a, b, v, see } of sides) if (see) { const c = w.tone(v, color); w.g.poly([put(a, 0), put(b, 0), put(b, DEEP), put(a, DEEP)], { fill: c, stroke: c, width: 0.7 }); }
  w.g.line([...sides.filter((q) => q.see).map((q) => [put(q.a, DEEP), put(q.b, DEEP)]), ...sides.filter((q, i) => i && (q.see || sides[i - 1].see) && (q.see !== sides[i - 1].see || q.v[0] * sides[i - 1].v[0] + q.v[2] * sides[i - 1].v[2] < 0.9)).map((q) => [put(q.a, 0), put(q.a, DEEP)])], ink);
  w.g.poly(shape.map((q) => put(q, 0)), { fill: w.tone([0, -1, 0], color), ...ink });
}, { layer });
/** A gear whose teeth can be painted and numbered. paint(i): 0 bare to 1 cream. number(i): what tooth i is called. gaps: marks left between the teeth, [index, amount]. see: how clearly the numbers show, big: their size.
 *  front: the layer of its front face. All the front faces lie in one plane, so they are painted again over the far sides of the teeth, its own and its neighbors'. */
function gear(w, look, { at, teeth, angle, color, layer, front = layer + 0.08, paint = () => 0, number, see = 0, big = 11.5, gaps = [], ...o }) {
  const r = pitch(teeth), step = TAU / teeth, pts = Object.assign(outline(teeth, M, { phase: angle }), { r }), tooth = (i) => pts.slice(10 * i, 10 * i + 10), cream = (k) => mix(color, look.cream, k), face = [0, -1, 0];
  const marks = [...range(teeth, (i) => [paint(i), () => tooth(i), 10]), ...gaps.map(([i, k]) => [k, () => smear(pts, 10 * i, angle + i * step, step), 8])].filter((m) => m[0] > 0.01).map(([k, shape, n]) => [cream(k), shape(), n]);
  cog(w, look, { at, teeth, angle, color, layer, depth: DEEP, ...o });
  if (w.g.px < 0.4) fineHub(w, look, at, Math.min(r * 0.5, 48), angle, color, layer + 0.14);
  for (const [c, shape, n] of marks) coat(w, look, at, shape, n, c, layer + 0.06);
  w.decal([at[0], at[1] - 0.6, at[2]], [1, 0, 0], [0, 0, -1], () => {
    w.g.with({ clip: [pts, range(73, (i) => polar(Math.max(r - 36, Math.min(r / 2, 48) + 6), (i / 72) * TAU))], rule: "evenodd" }, () => w.g.poly(pts, { fill: w.tone(face, color) }).circle([0, 0], r - M * 1.9, { stroke: shade(color, 0.42), width: 1 })).line([...pts, pts[0]], { stroke: look.edge, width: 1 });
    for (const [c, shape] of marks) w.g.poly(shape, { fill: mix(w.tone(face, c), c, 0.75), stroke: look.edge, width: 1 });
  }, { layer: front });
  if (number && see > 0) w.decal([at[0], at[1] - 0.7, at[2]], [1, 0, 0], [0, 0, -1], () => range(teeth, (i) => w.g.type(String(number(i)), polar(r - 2.4, angle + i * step), big, { fill: paint(i) > 0.5 ? look.ink : look.cream, weight: 600, alpha: see })), { layer: front + 0.05 });
}

/** The hub again, as round as the close-up needs it. The gear in parts.mjs has corners when it is this large. */
const fineHub = (w, look, [x, y, z], r, angle, color, layer) => w.cylinder({ at: [x, y - r * 0.2, z], axis: "y", r, h: r * 0.2, n: 120, color, layer }).cylinder({ at: [x, y - r * 0.32, z], axis: "y", r: 24, h: r * 0.14, n: 96, color: look.steel, layer: layer + 0.01 })
  .decal([x, y - r * 0.32, z], [Math.cos(angle), 0, -Math.sin(angle)], [-Math.sin(angle), 0, -Math.cos(angle)], () => w.g.rect(13.2, -4.8, 18, 9.6, { fill: shade(look.steel, -0.35), stroke: look.edge, width: 0.9 }).circle([0, 0], 4.3, { fill: shade(look.steel, -0.6) }), { layer: layer + 0.02 });

export default {
  ask: "Why does the small gear have to spin faster?",
  opening: { yaw: YAW, pitch: PITCH, turn: 4, small: 12, wet: 0, count: 0, crank: 0, red: 0, hold: 0, trio: 0, past: 0 },
  frame: frame([-60, 0, 20], 900, 640), tall: frame([-120, 0, 40], 520, 640),
  title: { at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1], set: { turn: -0.12, wet: 1 }, frame: frame([-291, 0, 201], 728, 455), tall: frame([-281, 0, 64], 244, 422) },
  beats: [
    { say: "One tooth of the small gear is wet with paint. Each time it comes around, it leaves a mark on the big gear.", at: "l", set: { turn: 1.17, wet: 1 }, frame: frame([-262, 0, 126], 355, 300), tall: frame([-263, 0, 101], 215, 330) },
    { say: "The big gear has gone around once, and it carries four marks. The small gear went around four times.", at: "tr", set: { turn: 4, wet: 1 }, frame: frame([212, 0, 26], 1175, 560), tall: frame([-45, 0, 24], 670, 820) },
    { say: "Teeth go by one for one.", size: "l", at: "br", flood: "edge", on: "iron", set: { turn: 4 + 3.6 / 12, count: 1, yaw: -14, pitch: 11 }, frame: frame(spot(MEET, 8, 0.6), 150, 86, -14, 11), tall: frame(spot(MEET, 6, 0.6), 92, 130, -14, 11) },
    { say: "Count to 12. The small gear has 12 teeth, so it has gone all the way around. The big gear has 48, so it has gone a quarter of the way. Their gear ratio is 4 to 1.", at: "l", set: { turn: 5, count: 1, yaw: 0, pitch: 0 }, frame: frame([-190, 0, 22], 680, 664, 0, 0), tall: frame([-205, 0, 0], 400, 560, 0, 0) },
    { say: "The big gear is slow, but it is strong. One long, light push on the handle comes out of it as a short push, four times as hard. The two red bands have the same area.", at: "tr", set: { turn: 6, crank: 1, red: 1, hold: 1 }, frame: frame([112, 0, 48], 1225, 618), tall: frame([-268, 0, 14], 560, 720) },
    { say: "Twelve teeth have gone by on all three gears, because teeth can't skip. That is every tooth the small one has, so it starts over. The big one still has 36 to go.", at: "l", set: { turn: 7, count: 1, trio: 1 }, frame: frame([-20, 0, 120], 900, 800), tall: frame([-10, 0, 200], 740, 850) },
  ],
  play: { say: "Turn the handle until the first mark comes back around, and count the marks. Then swap in a small gear with more teeth.", at: "l", set: { turn: 1, past: STORY, wet: 1, crank: 1, red: 1, count: 0, trio: 0 }, frame: frame([-140, 0, 40], 860, 680), tall: frame([-200, 0, 172], 705, 720) },
  handles: [{ key: "turn", min: 0, max: 5, label: "Turns of the handle", from: 7, value: (s) => `${s.turn.toFixed(1)} turns of the small gear, ${((s.turn * s.small) / BIG).toFixed(2)} turns of the big one`, at: (s) => view(s).p(grip(s)), drag: (p, s) => {
    const w = view(s), miss = (turn) => { const q = w.p(grip({ ...s, turn })); return Math.hypot(q[0] - p[0], q[1] - p[1]); }; let best = s.turn;
    for (const [n, d] of [[41, 0.45], [21, 0.03]]) { const m = best; for (const t of range(n, (i) => m + d * ((2 * i) / (n - 1) - 1))) if (miss(t) < miss(best)) best = t; }
    return clamp(best, 0, 5);
  } }],
  choices: true, buttons: SIZES.map((n) => ({ name: "t" + n, label: n + " teeth", from: 7, set: { small: n } })),
  thumb: 2, strip: [1, 3, 4, 6],
  draw(g, raw, env) {
    const { look } = env, s = staged(raw), w = view(s, g), { t, out } = pick(s.small), at = seat(t, out), base = s.turn > 6 ? 6 : 4, went = Math.max(0, s.turn - base) * 12; // teeth gone by since the count began
    const A = smallAt(s.turn), B = bigAt(s.turn, s.small), wet = clamp(s.wet), done = (n) => clamp((went - n) * 3 + 0.5) * clamp(s.count);
    // The marks of wet paint, one for each trip of the small gear. When another gear comes in, the big one is wiped clean and marked again.
    const marks = s.past > 0 ? range(Math.round(BIG / t), (k) => [mod(STORY * 12 + k * t - 1, BIG), wet * clamp((s.turn - STORY - k) * 20 + 1) * (1 - clamp(out / 120))]) : range(4, (j) => [mod(j * 12 - 1, BIG), wet * clamp((s.turn - j) * 20 + 0.5)]);
    const read = { see: s.trio > 0 ? 0 : clamp(s.count) * phase(g.px, 1.35, 1.1), big: env.tall ? 13 : 11.5 };
    // Tooth n of the small gear crosses at n, tooth n of the big gear half a tooth later. first: the tooth of the big gear that is called 1.
    const first = mod(base * 12, BIG), order = (i) => mod(i - first, BIG);
    shaft(w, look, { at: [0, -14, 0], r: 16, length: 60, layer: 0.3 });
    gear(w, look, { at: O, teeth: BIG, angle: B, color: look.iron, bore: 19, layer: 1, front: 3.5, paint: (i) => (order(i) < 12 ? done(order(i) + 0.5) : 0), number: (i) => order(i) + 1, ...read, gaps: marks });
    if (s.trio > 0) { const c = spot(O, pitch(MID + BIG) + 900 * (1 - smooth(clamp(s.trio))), UP), a = mesh(B, BIG, MID, UP), step = TAU / MID; gear(w, look, { at: c, teeth: MID, angle: a, color: look.wood, spokes: 5, layer: 2, paint: (i) => { const k = mod(a + i * step - UP - Math.PI, TAU) / step; return k < went ? clamp((went - k) * 3) * clamp(s.count) : 0; } }); }
    gear(w, look, { at, teeth: t, angle: A, color: look.bronze, spokes: t > 16 ? 5 : 0, layer: 3, paint: (i) => Math.max(i === 0 ? wet : 0, done(mod(-i, t))), number: (i) => mod(-i, t) + 1, ...read });
    if (s.trio > 0) for (const [text, p, anchor, shift] of [["1 turn", spot(at, 86, -1.75), "middle", [0, -21]], ["½ turn", spot(O, pitch(MID + BIG), UP).map((v, i) => v - (i ? 0 : 158)), "end", [-12, 0]], ["¼ turn", spot(O, 302, 2.72), "end", [-12, 2]]]) w.label(text, p, { size: 19, serif: true, italic: true, anchor, shift, alpha: phase(s.trio, 0.8, 1) });
    if (s.crank > 0) turning(g, look, s, w, at);
    w.done();
  },
  notes: {
    answer: "Gears pass each other one tooth at a time, and they can't skip. When 12 teeth go by, a gear with 12 teeth has gone all the way around, and a gear with 48 teeth has gone a quarter of the way. So the small gear has to turn four times for each turn of the big one.",
    meet: [["Egg beaters", "You turn one big gear slowly. It drives small ones, and the beaters spin several times for each turn of the handle."], ["Clocks", "Small gears behind the dial slow the minute hand's turning down 12 to 1, and that drives the hour hand."], ["Low gear", "On a steep hill the driver picks a small gear that turns a big one. The wheels go slower and push harder."], ["Electric screwdrivers", "The motor is weak and very fast. The gears between it and the bit trade that speed for a slow, strong twist."]],
    number: ["4:1", "The gear ratio of 48 teeth and 12 teeth. The small gear turns four times for each turn of the big one."],
    wrong: ["Bigger gears are stronger, so a big gear always gives more push.", "What counts is which gear does the driving. A small gear that drives a big one gives more push and less speed. Turn it around, and you get more speed and less push."],
    about: { name: "Gear train", wiki: "https://en.wikipedia.org/wiki/Gear_train" }, see: ["watches/gear-train", "wheels/gearbox", "wheels/derailleur"],
  },
};

/** The handle, the hand, and the two pushes: one light trip around the small gear, one strong part of a trip around the big one. Both are measured at the same distance from the middle. */
function turning(g, look, s, w, at) {
  const c = spot(at, 1000 * (1 - smooth(clamp(s.crank))), DIR), a = armAt(s.turn), since = s.past > 0 ? Math.max(0, s.turn - STORY) : clamp(s.turn - 5), did = clamp(since) * clamp(s.red), share = s.small / BIG, b = DIR - 0.85 - since * TAU * share;
  if (did > 0) {
    pushOn(w, look, [at[0], -3, at[2]], { at: [0, 0], r: ARM, a0: a - did * TAU, a1: a, width: PUSH, layer: 3.8 });
    pushOn(w, look, [0, -3, 0], { at: [0, 0], r: ARM, a0: b + did * TAU * share, a1: b, width: PUSH / share, layer: 3.75 });
  }
  shaft(w, look, { at: [c[0], FRONT + 6, c[2]], r: 22, length: 40, layer: 4 });
  crank(w, look, { at: [c[0], FRONT, c[2]], r: ARM, angle: a, layer: 5 });
  if (s.hold > 0) w.paint([c[0], FRONT - 70, c[2]], () => hand(g, look, { at: w.p(spot(c, ARM, a, FRONT - 60)), pose: "grip", flip: true, rot: 0.1, sleeve: 900 }), { layer: 6 });
}
