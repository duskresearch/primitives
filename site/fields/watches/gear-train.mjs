import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, mesh, part, polar, rad, range, smooth, smoother } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { BEATS, TRAIN as T, arbor, bar, circle, hands, onPlane, pinion, push, reach, slab } from "./parts.mjs";
import { GROW, away, drum, giant, lower, wrist } from "./_gear-train.mjs";

// The train lies nearly flat, from the drum on the left to the last wheel on the right. One number runs all of it, the angle of
// the drum, and the teeth do the rest: 80 on 10 is 8, 80 on 10 is 8, 75 on 10 is 7.5, and 8 x 8 x 7.5 = 480.
const D = [-8, 38, 20].map(rad), RATIO = [1, 8, 64, 480], LAP = 3600 * 8; // seconds in one turn of the drum
const C = [[0, 0]]; [[T.barrel, T.center], [T.center, T.third], [T.third, T.fourth]].forEach(([a, b], i) => C.push(polar(reach(a, b), D[i], C[i])));
const TOUCH = polar(120, D[0]);
const TOOTH = [[-1.35, 0.3], [-0.1, 0.265], [0.45, 0.225], [0.85, 0.14], [1.1, 0.04]], LEAF = [[-1.5, 0.17], [-0.4, 0.185], [0.25, 0.175], [0.6, 0.12], [0.78, 0.04]]; // the same tooth forms as in parts.mjs
/** The outline of some neighboring teeth, from tooth i to tooth j, closed at radius r0. */
const some = (n, m, form, i, j, r0) => { const r = (n * m) / 2, out = []; for (let k = i; k <= j; k++) { for (const [d, q] of form) out.push(polar(r + d * m, ((k - q) / n) * TAU)); for (const [d, q] of [...form].reverse()) out.push(polar(r + d * m, ((k + q) / n) * TAU)); } return [...out, ...range((j - i) * 3 + 3, (q) => polar(r0, ((j + 0.3 - (q * (j - i + 0.6)) / ((j - i) * 3 + 2)) / n) * TAU))]; };
const TENS = range(8, (k) => some(80, 3, TOOTH, k * 10 - 10, k * 10 - 1, 113.4)), ONE = some(10, 3, LEAF, 0, 0, 9);

const eye = (at, yaw, pitch) => ({ fx: at[0], fy: at[1], fz: at[2], yaw, pitch });
const box = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];
const mid = [(C[0][0] + C[3][0]) / 2 - 2, 30, -20];
/** On a phone the whole train stands on end. */
const turnOf = (s, tall) => s.yaw - (tall ? 72 : 0);
/** The space, looking at the point fx, fy, fz. As `far` grows the camera backs away from the place where the drum meets the small gear, until everything is 60 times smaller. */
const view = (s, g, tall) => {
  const u = smooth(s.far), o = { yaw: turnOf(s, tall), pitch: s.pitch + (tall ? 20 * u : 0), scale: GROW ** -s.far }, w = space(g ?? { look: { ink: "#000", edge: "#000" } }, o), q = w.p([s.fx, s.fy, s.fz]);
  return space(g ?? w.g, { ...o, at: tall ? [-q[0] - 20 * u, -q[1] - 108 * u] : [-q[0] - 98 * u, -q[1] - 16 * u] });
};
/** Turns of the drum so far. The clock adds real seconds, in the same five small steps a real watch takes. While the lines are drawn it stands still. */
const turned = (s, t) => { const k = t * BEATS, f = k - Math.floor(k); return s.go + s.pull / 80 + ((Math.floor(k) + smooth(part(f, 0, 0.35))) / BEATS / LAP) * (1 - s.trace); };
/** The angle of every wheel, from the turns of the drum. */
const angles = (n) => { const a0 = D[0] + rad(2.25) + n * TAU, a1 = mesh(a0, 80, 10, D[0]), a2 = mesh(a1, 80, 10, D[1]); return [a0, a1, a2, mesh(a2, 75, 10, D[2])]; }, LAST = angles(0)[3];

export default {
  ask: "How does a drum that turns three times a day drive a hand that turns once a minute?",
  live: true, still: 9,
  opening: { ...eye(mid, 0, 62), go: 0, pull: 0, c: 1, d: 1, e: 1, gear: 1, lid: 1, dial: 0, ten: 0, all: 0, far: 0, low: 0, push: 0, trace: 0 },
  frame: box(510, 330), tall: box(330, 520),
  title: { set: { ...eye([0, 0, 20], 133, 55), lid: 0, c: 1.6, d: 1.4 }, room: [0, 0, 1, 1], frame: [-326, -166, 436, 273], tall: box(230, 300, 16, -112), at: "bl" },
  beats: [
    { say: "A long spring is wound up inside this drum and turns it once in eight hours. It is moving now, too slowly to see.", at: "r", set: { ...eye([0, 0, 20], -8, 50), lid: 0, c: 0, d: 0, e: 0, gear: 0 }, frame: box(258, 232, 0, 0), tall: box(200, 322) },
    { say: "The seconds hand turns once a minute, 480 times as fast.", at: "bl", set: { ...eye(mid, 0, 62), lid: 0, c: 0, d: 0, e: 0, gear: 0, dial: 1 }, frame: box(470, 290, 24, 0), tall: box(290, 440, 28) },
    { say: "Put a small gear against the drum. Every time ten teeth go by, the small gear turns once.", hint: "Pull the white tooth around and count.", at: "r", set: { ...eye([...polar(121, D[0]), 9], -4, 66), c: 0, d: 0, e: 0, ten: 1, go: 0.125 }, frame: box(112, 98, 0, 0), tall: box(78, 138, 0, -11) },
    { say: "The drum has eighty teeth. The small gear turns eight times while the drum turns once.", at: "l", set: { ...eye([26, 0, 20], 6, 74), c: 0, d: 0, e: 0, ten: 1, all: 1, go: 0.625 }, frame: box(300, 262), tall: box(214, 340, 0, 8) },
    { say: "To reach 480 in one step, the drum would be as big as a cafe table.", size: "l", hint: "It would need 4,800 teeth and be 72 centimeters wide.", at: "l", set: { ...eye([...TOUCH, 0], 0, 58), c: 0, d: 0, e: 0, ten: 1, all: 1, far: 1, go: 0.625 }, frame: box(292, 232, 2, 0), tall: box(236, 330) },
    { say: "A watch takes several small steps instead. The small gear shares a rod with a wide wheel, and the two turn as one.", at: "l", set: { ...eye([C[1][0], C[1][1], -52], -20, 24), lid: 0, d: 0, e: 0, low: 1, go: 0.75 }, frame: box(250, 200, 0, 0), tall: box(184, 300) },
    { say: "The wide wheel has eighty teeth of its own. They drive the next small gear, eight times faster again.", at: "r", set: { ...eye([...polar(96, D[1], C[1]), -30], 6, 56), lid: 0, e: 0, go: 0.8 }, frame: box(236, 200, 0, 0), tall: box(176, 290) },
    { say: "One more step, 7.5 times faster. Eight times eight times 7.5 is 480, and the last wheel carries the seconds hand.", at: "bl", set: { ...eye(mid, -10, 50), lid: 0, dial: 1, go: 0.85 }, frame: box(500, 300), tall: box(290, 440, 28) },
    { say: "Each step up in speed costs push, because the same work is stretched over more turning. The light is as thick as the push that is left.", at: "bl", set: { ...eye(mid, 0, 72), push: 1, go: 0.86 }, frame: box(470, 288, 24, 14), tall: box(290, 460, 20, -18) },
    { say: "Let the drum move by one tooth. Each wheel turns the next one faster, and the last one goes around six times.", hint: "Each line shows how far that wheel has turned.", at: "bl", set: { ...eye(mid, 0, 84), pull: 1, trace: 1, go: 0.86 }, frame: box(430, 288, 40, 18), tall: box(290, 460, 20, -26) },
  ],
  play: { say: "Pull the drum by its teeth, and try to stop the last wheel at ten turns.", at: "bl", set: { ...eye(mid, 0, 84), pull: 0.6, trace: 1, go: 0.86 }, tall: box(290, 460, 20, -10) },
  handles: [{ key: "go", min: 0, max: 0.25, label: "Turns of the drum", value: (s) => `${Math.round(s.go * 80)} teeth of the drum have gone by, and the small gear has turned ${(s.go * 8).toFixed(1)} times`, from: 3, to: 3, at: (s, env) => view(s, null, env.tall).p([...polar(16, angles(turned(s, env.t))[1] + Math.PI, C[1]), 12]) }, { key: "pull", min: 0, max: 3, fine: 300, label: "How far the drum has turned, in teeth", value: (s) => `The drum has moved ${s.pull.toFixed(1)} teeth, and the last wheel has gone around ${(s.pull * 6).toFixed(1)} times`, from: 11, at: (s, env) => view(s, null, env.tall).p([...polar(121, first(env.tall) + (s.pull / 80) * TAU), 9]) }],
  strip: [1, 3, 8, 10],
  draw(g, s, env) {
    const { look: K, t, tall } = env, w = view(s, g, tall), n = turned(s, t), [a0, a1, a2, a3] = angles(n), page = (d, a) => polar(d * GROW ** s.far, rad(a - turnOf(s, tall))); // a way to go on the page, however far the camera is
    // ---- the drum, with its teeth painted in tens. Its lid comes in from the side and settles
    drum(w, K, { angle: a0, lid: s.lid, from: page(460, 150) });
    TENS.forEach((p, k) => { const a = k ? (k % 2 ? 0 : smooth(part(s.all, k * 0.09, 0.45 + k * 0.09))) : smooth(part(s.ten, 0.3, 1)); if (a > 0.01) slab(w, K, [p], { at: [0, 0, 0], h: 9.3, color: K.enamel, shine: 0.2, angle: a0, alpha: a }); });
    if (s.all > 0.01 && s.lid > 0.999) w.paint([0, 0, 40], () => onPlane(w, [0, 0, 40], () => range(8, (k) => g.type(String(k + 1), polar(88, (k * 10 - 5.5) / 80 * TAU * -1 - a0), 17, { fill: shade(K.brass, -0.62), alpha: s.all, rot: rad(turnOf(s, tall)), italic: true })), true), { layer: 40.2 });
    // ---- the drum it would take in one step, and the watch the real one belongs to. Both lie there at their true size, and the camera backs away until they come into view
    if (s.far > 0.0005) { giant(w, K, { C: C[1], dir: D[0], angle: a1, out: 2600 * (1 - smooth(part(s.far, 0, 0.5))), k: GROW ** -s.far }); wrist(w, K, [TOUCH[0] - 690 - 1600 * (1 - smooth(part(s.far, 0, 0.5))), TOUCH[1] + 40, -60]); }
    // ---- the wheels, each on a rod with the small gear that drives it. They roll in from outside the page, into the teeth of the wheel before
    const z1 = lerp(-40, -96, s.low), z2 = z1 - 36, z3 = z2 - 36, side = away(s.gear, 0, 0.7), small = polar(520 * side, rad(-50), C[1]);
    const on = (i, top, z, p, a, [from, to], dist, dir) => { const d = away(p, from, to); if (d < 0.999) arbor(w, K, { at: polar(dist * d, dir, C[i]), top, z, part: [0, T.center, T.third, T.fourth][i], angle: a, jewels: true }); };
    if (s.low > 0.001 && s.c < 0.999) { lower(w, K, { at: C[1], top: -4, z: z1, sink: 760 * GROW ** s.far * away(s.c, 0, 0.42), part: T.center, angle: a1 }); alone(w, K, C[1], a1); } // the first one rises from below on its rod, up to the small gear
    else if (s.c > 0.001) on(1, -4, z1, s.c, a1, [0, 0.42], 700, D[0]);
    else if (side < 0.999) alone(w, K, small, a1);
    on(2, z1 - 4, z2, s.d, a2, [0, 0.55], 1000, rad(62)); on(3, z2 - 4, z3, s.e, a3, [0.2, 0.72], 1300, rad(45));
    if (s.ten > 0.01) slab(w, K, [ONE], { at: [...small, -4], h: 16.3, color: K.enamel, angle: a1 + 0.5 * TAU, alpha: smooth(part(s.ten, 0.3, 1)), shine: 0.2 });
    const out = away(s.dial, 0, 0.55); if (out < 0.999) { const q = page(620 * out, 58); seconds(w, K, [C[3][0] + q[0], C[3][1] + q[1], lerp(-20, z3 + 52, clamp(s.e))], -(a3 - LAST) / TAU, turnOf(s, tall)); }
    if (s.push + s.trace > 0.01) w.paint([0, 0, 0], () => g.flood(K.ground, { alpha: 0.3 * s.push + 0.14 * s.trace }), { layer: 280 }); // the metal steps back so the lines stand out
    if (s.push > 0.01) pushes(w, K, g, s, t, [41, z1 + 8, z2 + 8, z3 + 8]);
    if (s.trace > 0.01) traces(w, K, g, s, [9.6, z1 + 7.4, z2 + 7.4, z3 + 7.4]);
    w.done();
  },
  notes: {
    answer: "Each big wheel drives a small gear with fewer teeth, so the small gear turns faster. That gear shares a rod with the next big wheel. A typical watch does this three times. Eight times eight times 7.5 is 480, which turns eight hours into one minute.",
    meet: [
      ["The hands of a clock", "The wheel that turns once an hour carries the minute hand. The wheel that turns once a minute carries the seconds hand."],
      ["Wind turbines", "The blades turn about 15 times a minute. In many turbines a train of gears speeds that up about a hundred times for the generator."],
      ["Hand drills and egg beaters", "A large gear on the crank drives a small one, so one turn of your hand spins the bit several times."],
    ],
    number: ["480", "How many times faster the seconds wheel turns than the drum that drives it, in a watch whose drum takes eight hours to go around."],
    wrong: ["A faster wheel carries more power.", "The power is the same or a little less at every step. A wheel that turns eight times faster pushes eight times more weakly, before friction."],
    about: { name: "Wheel train", wiki: "https://en.wikipedia.org/wiki/Wheel_train" }, see: ["mechanics/gear-ratio", "wheels/gearbox", "mechanics/leverage"],
  },
};

const first = (tall) => rad(tall ? -32 : -62), START = [0, rad(24), rad(-70), rad(90)], WAY = [1, -1, 1, -1], RING = [117.5, 81, 62, 51], GAP = [0, 0, 5.5, 2.25];

/** The small gear on its own, before it gets a wheel. */
function alone(w, K, at, angle) {
  bar(w, K, [...at, -22], [...at, -4], 4.4, { layer: -20 }); pinion(w, K, { at: [...at, -4], leaves: 10, m: 3, angle }); bar(w, K, [...at, 12], [...at, 24], 3.1, { layer: 12.2 });
}
/** A ring of sixty seconds with its hand, always the right way up. turns counts clockwise from 60. */
function seconds(w, K, [x, y, z], turns, yaw) {
  const { g } = w, ink = mix(K.edge, K.nickel, 0.18);
  bar(w, K, [x, y, z - 46], [x, y, z + 14], 2.6, { layer: z - 1 });
  slab(w, K, [circle(86, 120), circle(54, 96)], { at: [x, y, z], h: 4, color: K.enamel, shine: 0.16 });
  w.paint([x, y, z + 4], () => onPlane(w, [x, y, z + 4], () => g.with({ rot: rad(yaw) }, () => {
    g.circle([0, 0], 82.5, { stroke: ink, width: 0.9 }).circle([0, 0], 56, { stroke: ink, width: 0.8 });
    g.line(range(60, (i) => [polar(i % 5 ? 78.5 : 76, (i / 60) * TAU), polar(82.5, (i / 60) * TAU)]), { stroke: ink, width: 1, cap: "butt" });
    range(6, (i) => g.type(String(i ? i * 10 : 60), polar(66.5, rad(i * 60 - 90)), 15, { italic: true, fill: ink }));
  }), true), { layer: z + 4.1 });
  hands(w, K, { at: [x, y, z + 4], r: 84, second: turns + yaw / 360 });
}
/** The push on each wheel, drawn as thick as it is strong: an eighth of the one before, then an eighth again, then 7.5 times less. */
function pushes(w, K, g, s, t, z) {
  const thick = 40, lap = (i, r0, r1, turns, n = 150) => range(n + 1, (k) => { const u = k / n; return [...polar(lerp(r0, r1, u), D[i] - WAY[i] * TAU * turns * (1 - u), C[i]), z[i]]; });
  // a ribbon of light with a soft edge, as wide at each point as `wide` says, with a brighter stretch running along it
  const ribbon = (path, wide, layer, run) => {
    const pts = path.map((p) => w.p(p)), n = pts.length - 1, off = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l / 2, (b[0] - a[0]) / l / 2]; });
    const side = (k, j) => pts.map((p, i) => { const h = wide(i / n) * k * (0.86 + 0.14 * Math.sin((i / n) * 13 - t * run)); return [p[0] + off[i][0] * h * j, p[1] + off[i][1] * h * j]; });
    w.paint(path[0], () => g.with({ alpha: s.push }, () => range(12, (q) => { const k = 1.36 - q * 0.1; g.poly([...side(k, 1), ...side(k, -1).reverse()], { fill: q < 5 ? shade(K.blue, 0.1) : mix(K.blue, shade(K.wind, 0.4), (q - 4) / 7), alpha: q < 4 ? 0.07 + q * 0.03 : q === 4 ? 1 : 0.5 }); })), { layer });
  };
  ribbon(lap(0, 52, 118, 1.02), (u) => lerp(thick, thick / 8, smooth(part(u, 0.8, 1))) * lerp(0.08, 1, smooth(part(u, 0, 0.32))), 290, 1.6);
  ribbon(lap(1, 13, 95, 0.94), () => thick / 8, 291, 3.2);
  [2, 3].forEach((i) => push(w, K, i < 3 ? lap(2, 13, 74, 0.94) : range(121, (k) => [...polar(lerp(10, 60, k / 120), rad(20) - (k / 120) * TAU * 1.3, C[3]), z[3]]), { thick: thick / RATIO[i], run: t * 14 * i, gap: 90, alpha: s.push, layer: 290 + i, cap: "butt" }));
}
/** How far each wheel has turned since the drum started to move. A wheel that has gone around more than once winds its line inward. */
function traces(w, K, g, s, z) {
  RATIO.forEach((q, i) => {
    const n = (s.pull / 80) * q, N = Math.max(2, Math.ceil(n * 72)), at = (u, d = 0) => [...polar(RING[i] - GAP[i] * u + d, (i ? START[i] : first(g.env.tall)) + WAY[i] * u * TAU, C[i]), z[i]], pts = range(N + 1, (k) => w.p(at((k / N) * n)));
    w.paint(at(n), () => {
      g.with({ alpha: s.trace }, () => {
        g.line([w.p(at(0, -4)), w.p(at(0, 4))], { stroke: K.enamel, thick: 1.6 }).line(pts, { stroke: K.edge, thick: i === 3 ? 2.6 : 3.8, alpha: 0.7 }).beam(pts, K.gold, { thick: 1.7, core: K.enamel });
        const e = pts.at(-1); g.circle(e, 3.6, { fill: K.enamel, stroke: K.edge, width: 1.4 });
      });
      if (i === 3 && g.env.hands) { const c = w.p([...C[3], z[3]]), up = g.env.tall; g.label(`${n.toFixed(1)} turns`, up ? [c[0], c[1] + 71 + 16 * g.px] : [c[0] + 76, c[1]], { size: up ? 16 : 20, anchor: up ? "middle" : "start", alpha: s.trace }); }
    }, { layer: 300 + i });
  });
}
