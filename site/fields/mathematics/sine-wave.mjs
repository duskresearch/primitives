// A point goes around a wheel, and the line it leaves drifts away along the axle at a steady speed. That line is a coil.
// The camera walks around it: from the end the coil is a circle, from the side it is a sine wave. Nothing else changes.
// The wheel stands facing the reader at yaw 0. The axle runs along y, toward the reader, so at yaw 90 it runs to the right.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, part, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R, ball, blockShadow, lineShadow, trail3, wheel } from "./parts.mjs";

const Z = 128, FACE = 12, K = 0.93, TICKS = 16, RIBS = 24, SPEED = 0.8, RAIL = 150; // TICKS and RIBS: equal moments in one turn. SPEED: radians a second
const NONE = { look: { ink: "#000", edge: "#000" } }, tip = (s, env) => s.pitch * Math.sin(2 * rad(s.yaw)) * (1 + (env.tall ? 0.7 : -0.25) * s.mid); // level from the end and from the side, higher in between
/** mid: 0 turns the page around the wheel, 1 turns it around the middle of the axle, so the coil closes up in the middle of the page. */
const view = (s, env, g) => { const o = { yaw: s.yaw, pitch: tip(s, env) }; if (!s.mid) return space(g ?? NONE, o); const c = space(NONE, o).p([0, -FACE - reach(s, env) / 2, Z]); return space(g ?? NONE, { ...o, at: [-s.mid * c[0], -s.mid * (c[1] + Z)] }); };
const spot = (s, a, y = 0) => [K * s.r * Math.cos(a), -FACE - y, Z + K * s.r * Math.sin(a)];

export default {
  ask: "How does a point going around in circles draw a wave?",
  live: true, still: 0,
  opening: { yaw: 0, pitch: 22, r: 92, gap: 0, turns: 1, ribs: 0, rail: 0, steps: 0, rod: 0, mid: 0, at: 0.62 },
  frame: [-190, -262, 380, 300], tall: [-125, -262, 250, 330],
  title: { set: { yaw: 54, gap: 128, turns: 7.2, ribs: 1, rod: 1, at: 1.05 }, frame: [-100, -240, 520, 340], tall: [-98, -262, 224, 330], room: [0.23, 0.09, 1, 0.8] },
  beats: [
    { say: "A point goes around a wheel at a steady speed. The line behind it is a circle.", at: "r", set: {}, frame: [-120, -236, 240, 240], tall: [-106, -262, 212, 300] },
    { say: "Walk around to the side of the wheel. From here the circle is a straight line, and the point only goes up and down.", at: "l", set: { yaw: 90 }, frame: [-80, -236, 180, 240], tall: [-78, -262, 180, 300] },
    { say: "Go back to the front and mark its height at equal moments. The marks crowd together at the top and the bottom, and sit far apart in the middle.", at: "l", set: { rail: 1, at: -1.1 }, frame: [-108, -236, 300, 240], tall: [-34, -286, 216, 320] },
    { say: "Every step around the wheel is the same length. At the side a step goes almost straight up. Near the top it goes almost sideways, so the height hardly changes.", at: "tl", set: { rail: 1, steps: 1, at: -1.35 }, frame: [-18, -238, 212, 118], tall: [24, -232, 154, 196] },
    { say: "Now let the line drift away from the wheel at a steady speed. It opens into a coil.", at: "l", room: [0.3, 0.08, 1, 1.04], set: { yaw: 27, pitch: 40, gap: 128, turns: 6.4, ribs: 1, rod: 1, at: 1.05 }, frame: [-110, -240, 470, 500], tall: [-98, -250, 236, 360] },
    { say: "Seen from the side, the coil is a sine wave.", size: "l", at: "bl", set: { yaw: 90, gap: 128, turns: 7.4, ribs: 1, rod: 1, at: 1.05 }, frame: [-50, -262, 800, 280], tall: [-46, -262, 180, 284] },
    { say: "From the side you see only the rise and fall, and the drift pulls it out into a wave. One turn makes one wave: round where the point went sideways, steep where it went straight up or down.", at: "r", set: { yaw: 90, gap: 210, turns: 1, ribs: 1, rod: 1, at: 1.05 }, frame: [-10, -232, 246, 206], tall: [-14, -258, 186, 290] },
  ],
  play: { say: "Swing the end of the axle until the wave closes up into a circle. Then pull the top of the wheel to make the wave taller.", at: "bl", set: { yaw: 64, gap: 104, turns: 6.72, ribs: 1, rod: 1, mid: 1 }, frame: [-350, -270, 700, 340], tall: [-166, -322, 332, 400] },
  handles: [
    { key: "yaw", min: 0, max: 90, label: "How far around to the side you stand, in degrees", value: (s) => (s.yaw < 1 ? "From the front. The coil has closed up into a circle." : s.yaw > 89 ? "From the side. The coil is a sine wave." : `${Math.round(s.yaw)} degrees around to the side. The coil is open, with ${s.yaw < 45 ? "round loops" : "the loops narrowing into waves"}.`), from: 8, at: (s, env) => view(s, env).p([0, -FACE - 6 - reach(s, env), Z]) },
    { key: "r", min: 46, max: 104, label: "Size of the wheel", value: (s) => `The wave is ${((2 * K * s.r) / s.gap).toFixed(1)} times as tall as one wave is long.`, from: 8, at: (s, env) => view(s, env).p([0, -FACE, Z + s.r]), drag: (p, s, env) => { const w = view(s, env), a = w.p([0, -FACE, Z])[1]; return (a - p[1]) / (a - w.p([0, -FACE, Z + 1])[1]); } },
  ],
  draw(g, s0, env) {
    const s = { ...s0, gap: drift(s0, env), rail: part(s0.rail, 0.3, 0.8), steps: part(s0.steps, 0.5, 1), rod: phase(s0.rod, 0, 0.6), ribs: part(s0.ribs, 0.4, 1) }; // the axle comes first, then the ribs it carries, one after another from the wheel outward
    const { look, t } = env, w = view(s, env, g), a = s.at + t * SPEED, at = { at: [0, 0, Z], r: s.r, h: FACE, axis: "y", angle: a }, L = reach(s, env), turns = lap(s, env);
    stand(w, look, s, L, tip(s, env));
    w.cylinder({ at: [0, 0, Z], r: 8, h: 24, axis: "y", color: look.brass, layer: -1 });
    wheel(w, look, { ...at, shadow: 0, spokes: 6 });
    w.done();
    if (s.rail > 0) rail(g, w, look, s, a);
    // the axle, in short pieces so that the coil can pass in front of it and behind it
    if (s.rod > 0.01) { const n = Math.max(1, Math.round((L * s.rod) / 16)); trail3(w, look, range(n + 1, (i) => [0, -FACE - 6 - (L * s.rod * i) / n, Z]), { color: look.brass, thick: 5.5, nudge: 0, step: s.gap > 60 ? 1 : 3 }); }
    // the coil: where the point was, moved along the axle by how long ago that was
    const n = Math.round(turns * 60), far = turns * TAU, back = (u) => spot(s, a - u, (s.gap * u) / TAU);
    if (s.gap > 4) lineShadow(w, look, range(n + 1, (i) => back((i / n) * far)), { alpha: 0.26, thick: 4.5 });
    if (s.ribs > 0.01) {
      const off = ((a * RIBS) / TAU) % 1; // the marks stay with the line, so they drift with it
      for (let i = 0; i <= turns * RIBS - off; i++) {
        const u = ((i + off) / RIBS) * TAU, p = back(u), grown = phase(s.ribs, (0.7 * u) / far, (0.7 * u) / far + 0.3), on = (k) => [k * grown * p[0], p[1], Z + k * grown * (p[2] - Z)]; if (grown < 0.01) continue;
        const rib = (k0, k1, nudge) => w.paint(on((k0 + k1) / 2), () => { const l = (e) => [w.p(on(k0 - e)), w.p(on(k1 + e))]; g.line(l(0), { stroke: look.edge, thick: 2.1 + 1.6 * g.px, cap: "butt" }).line(l(0.012), { stroke: mix(look.brass, look.plaster, 0.25), thick: 2.1, cap: "butt" }); }, { nudge });
        const [A, B] = [w.p(on(0)), w.p(p)], cut = 1 - clamp(9 / (Math.hypot(B[0] - A[0], B[1] - A[1]) || 1), 0.12, 0.8); rib(0.02, cut + 0.01, 0); rib(cut, 1, 28 + 0.6 * K * s.r * (0.88 - cut)); // the end that meets the line goes behind it, however short the rib looks from here
      }
    }
    trail3(w, look, range(n + 1, (i) => back((i / n) * far)), { nudge: 1.5 });
    if (s.rod > 0.5) w.sphere({ at: [0, -FACE - L * s.rod - 6, Z], r: 8, color: look.brass, width: 1.2 });
    w.done();
    for (let i = 0; i < TICKS && s.rail > 0.01; i++) ball(g, look, w.p(spot(s, (i / TICKS) * TAU)), { r: 4 * phase(s.rail, (0.6 * i) / TICKS, (0.6 * i) / TICKS + 0.4), color: look.plaster });
    ball(g, look, w.p(spot(s, a, 3)));
  },
  notes: {
    answer: "Watch a point on a turning wheel from the side and it only goes up and down. It slows near the top and bottom, where it travels sideways, and hurries through the middle. Let its line drift away at a steady speed and that up and down opens out into a wave.",
    meet: [
      ["A tuning fork", "A fork for the note A swings its prongs in this pattern 440 times a second."],
      ["The wall socket", "A generator is a magnet going around, so the voltage it makes rises and falls as a sine wave, 50 or 60 times a second."],
      ["Daylight", "In most places the days get longer and shorter through the year in nearly this shape. They change fastest in March and September, and hardly at all in June and December."],
      ["A swinging weight", "Tie a pen to a slow, gentle pendulum and pull paper underneath it. The pen draws very nearly a sine wave, with no wheel in sight."],
    ],
    number: ["1/3", "The share of the time the point needs for the first half of its climb from the middle to the top. The second half takes the other two thirds."],
    wrong: ["Any smooth, wavy line is a sine wave.", "A row of half circles is smooth and wavy too. A sine wave is the one exact curve that a steady turn makes. You can stretch it wider or taller, and it is still a sine wave."],
    about: { name: "Sine wave", wiki: "https://en.wikipedia.org/wiki/Sine_wave" }, see: ["mechanics/pendulum", "music/harmonics", "mathematics/spiral"],
  },
};
/** How many turns of the coil there are (fewer on a phone, so that its end stays on the page), and how far the axle reaches. */
const lap = (s, env) => { const n = 1 + Math.max(0, s.turns - 1) ** 2.2 / 6.4 ** 1.2; return env.tall ? Math.min(n, 2.6) : n; }; // the last turns come and go fastest, so the coil is out of the way before words arrive beside it
const drift = (s, env) => (env.tall ? Math.min(s.gap, 150) : s.gap); // how far apart the turns lie
const reach = (s, env) => Math.max(60, lap(s, env) * drift(s, env));

/** A boxwood plank on the table, with the post that carries the axle. */
function stand(w, look, s, L, pitch) {
  const len = lerp(70, L + 40, s.rod), plank = [[-34, -len], [34, -len], [34, 54], [-34, 54]];
  blockShadow(w, look, plank, 14, { strength: 0.3, layer: -4 });
  w.extrude({ shape: plank, h: 14, color: look.box, gloss: 0.1, width: 1.2, layer: -3 });
  w.box({ at: [0, 30, 14], size: [26, 18, Z + 4], color: shade(look.box, -0.06), layer: -2, width: 1.1 });
  const level = 1 - clamp(pitch / 5); // seen straight from the side the table is a line, so the shadow is a thin strip along it
  if (level > 0.01) w.paint([0, 0, 0], () => { const x = plank.map(([a, b]) => w.p([a, b, 0])[0]), [x0, x1, y] = [Math.min(...x), Math.max(...x), w.p([0, 0, 0])[1]], g = w.g; g.poly([[x0 + 3, y], [x1 + 12, y], [x1 + 8, y + 3.4 * level], [x0 + 6, y + 3.4 * level]], { fill: look.shadow, alpha: 0.42 * level }).line([[x0, y], [x1, y]], { stroke: look.edge, width: 1.3, alpha: level }); }, { layer: -2.5 });
}
/** A slat beside the wheel. It slides in from the right, and threads carry the height of each mark straight across to it. */
function rail(g, w, look, s, a) {
  const k = smooth(clamp(s.rail)), x0 = RAIL + 520 * (1 - k), W = 24, top = -Z - s.r - 12, bot = 0, h = (q) => w.p(spot(s, q));
  g.with({}, () => {
    g.rect(x0 + 5, top + 5, W, bot - top - 5, { fill: look.shadow, alpha: 0.3 });
    g.rect(x0, top, W, bot - top, { fill: g.linear([x0, 0], [x0 + W, 0], [[0, shade(look.box, 0.25)], [0.6, look.box], [1, shade(look.box, -0.16)]]), stroke: look.edge, width: 1.2 });
    const half = TICKS / 2, turn = (i) => -Math.PI / 2 + (i / half) * Math.PI, at = range(half + 1, (i) => h(turn(i)));
    for (let i = 0; i < half; i++) if (i % 2 === 0) g.rect(x0 + 1, at[i + 1][1], W - 2, at[i][1] - at[i + 1][1], { fill: look.indigo, alpha: 0.92 });
    for (const p of at) g.line([p, [x0, p[1]]], { stroke: look.edge, width: 1, alpha: 0.6 }).line([[x0, p[1]], [x0 + W, p[1]]], { stroke: look.edge, width: 1 });
    // each step as a stair, straight up and then sideways. Its rise is a band drawn out of the slat, one after another from the middle up
    if (s.steps > 0.01) for (let i = half / 2; i < half; i++) {
      const p = at[i], q = at[i + 1], n = (i - half / 2) * 0.15, out = phase(s.steps, n, n + 0.55), x1 = x0 - (x0 - q[0] + 8) * out; if (out < 0.005) continue;
      g.with({ clip: [[x1, q[1] - 6], [x0, q[1] - 6], [x0, p[1] + 6], [x1, p[1] + 6]] }, () => {
      const c = i % 2 ? look.plaster : look.rose, box = [[x0, q[1]], [x0, p[1]], p, ...range(9, (j) => h(turn(i + (j + 1) / 9)))];
      g.poly(box, { fill: g.linear([p[0], 0], [x0, 0], [[0, shade(c, 0.12)], [1, shade(c, -0.08)]]), stroke: look.edge, width: 1.1 }).line([p, [p[0], q[1]]], { stroke: look.edge, thick: 4 + 2 * g.px, cap: "butt" }).line([p, [p[0], q[1]]], { stroke: look.indigo, thick: 4, cap: "butt" });
      });
    }
    const p = h(a); g.line([p, [x0, p[1]]], { stroke: shade(look.point, -0.4), thick: 1.6 + 1.2 * g.px }).line([p, [x0, p[1]]], { stroke: look.point, thick: 1.6 });
    ball(g, look, [x0 + W / 2, p[1]], { r: R * 0.8 });
  });
}
