// A person, the Sun behind them, rain in front. Everything hangs on one line: from the Sun, through the head, to the head's shadow.
// World units: x runs away from the Sun, y to the left, z up. The person stands at 0. The bow is the slice of the 42 degree cone that is R away.
// The angles come from tracing water drops (peak), not from a table.
import { add, clamp, dist, hash, lerp, mod, phase, rad, range, smooth, sub, through, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";
import { ball, light, ray, spectrum, spectrumOf, trace, turned, waterIndex } from "./parts.mjs";

const R = 440, RAIN = [350, 640], WIDER = 4, PLAN = ["through", "bounce", "through"], { cos, sin, tan, asin } = Math;
/** How far from the way back to the Sun a drop sends the most light, in radians, after one bounce or two. */
function peak(nm, spread = 1, bounces = 1) {
  const n = waterIndex(spread)(nm); let best = bounces > 1 ? 9 : 0, at = 0;
  for (let b = 0.5; b < 0.999; b += 0.001) { const i = asin(b), r = asin(b / n), v = bounces > 1 ? Math.PI + 2 * i - 6 * r : 4 * r - 2 * i; if (bounces > 1 ? v < best : v > best) { best = v; at = b; } }
  return { angle: best, at };
}
const BOW = range(15, (i) => 1000 / Math.sqrt(lerp(2.1, 5.95, i / 14))), RED = peak(BOW[0]).angle, HALF = rad(0.27); // the Sun is half a degree wide, so each color is too
const RIM = R * tan(peak(BOW[0], 1, 2).angle + rad(4.2));
const reach = (a) => (R * tan(a)) / RIM, FIRST = BOW.map((nm) => [reach(peak(nm).angle), wavelength(nm)]).reverse(), SECOND = BOW.map((nm) => [reach(peak(nm, 1, 2).angle), wavelength(nm)]);

const CLIMB = [14, 4];

// The big drop, and the light through it
const SUN = 12, tallOf = (tall) => (tall ? 1.5 : 1), eyeHeight = (tall) => 71 * tallOf(tall);
const SIZE = 100, DROP = [500, -372], dir = [cos(rad(SUN)), sin(rad(SUN))], up = [dir[1], -dir[0]];
const BEAD = ball(DROP, SIZE, { does: "glass", index: [1, waterIndex(WIDER)] }), into = (b, nm, far = 1300) => trace(add(add(DROP, dir, -900), up, b * SIZE), dir, BEAD, { nm, plan: PLAN, max: 3, far });
const MANY = range(44, (i) => into(((i + 0.5) / 44) * 0.985, 589)), COLORS = range(60, (i) => 1000 / Math.sqrt(lerp(2.1, 5.95, i / 59)));
const beamOf = (lo, hi) => spectrumOf((nm) => [into(hi, nm), into(lo, nm)], COLORS), THIN = beamOf(0.845, 0.875), EDGE = into(peak(589).at, 589);
const STACK = range(7, (i) => { const nm = 1000 / Math.sqrt(lerp(2.1, 5.95, i / 6)); return { nm, c: wavelength(nm), a: peak(nm, WIDER).angle }; });

export default {
  ask: "Why is a rainbow round?",
  live: true, still: 1.3,
  opening: { yaw: 90, pitch: SUN, sun: SUN, walk: 0, lift: 0, bow: 1, rays: 0, drop: 0, many: 0, thin: 0, stack: 0, cone: 0, mark: 0, back: 0, high: 0 }, // back: the Sun is behind the camera, off the page. high: on a phone the camera walks around and climbs a little, as far as it can with the Sun still beside the head
  frame: [-300, -470, 960, 580], tall: [-300, -620, 560, 1000],
  title: { flood: "storm", on: "meadow", set: { back: 1 }, frame: [-490, -537, 980, 612], room: [0, 0, 1, 1], tall: [-420, -1310, 840, 1540], tallRoom: [0, 0, 1, 0.86] },
  beats: [
    { say: "You see a rainbow with the Sun behind you and rain in front of you. Every drop sends some sunlight back.", at: "bl", flood: "storm", on: "meadow", set: { yaw: 38, pitch: 15, rays: 1, high: 1 }, room: [0, 0.03, 1, 0.97], frame: [-330, -488, 1010, 590], tall: [-262, -800, 690, 900] },
    { say: "Look inside one falling drop. Sunlight bends as it goes in, bounces off the back, and bends again on its way out.", at: "l", set: { yaw: 0, drop: 1, thin: 1 }, room: [0, 0, 1, 1], frame: [262, -487, 368, 230], tall: [386, -521, 228, 356] },
    { say: "Light hits the drop all over and comes back at many angles. After one bounce, none comes back wider than 42 degrees, and near that edge the rays crowd together. There the drop is brightest.", at: "tr", set: { yaw: 0, drop: 1, many: 1 }, frame: [158, -585, 560, 350], tall: [310, -520, 300, 400] },
    { say: "Water bends each color by its own amount, so each color has its own bright edge. Red comes back at 42 degrees and violet near 41. Here the gap is drawn four times too wide.", at: "br", set: { yaw: 0, drop: 1, thin: 1 }, frame: [150, -495, 500, 312], tall: [270, -560, 336, 525] },
    { say: "Each drop throws out every color, but one reaches your eye far brighter than the rest. High drops send you red, and their other colors pass over your head. Lower drops send you mostly violet. Only the brightest light is drawn.", at: "tl", flood: "storm", set: { yaw: 0, pitch: 6, bow: 0, stack: 1 }, frame: [-70, -440, 680, 470], tall: [-60, -740, 610, 860] },
    { say: "So the brightest red comes from every drop that is 42 degrees away from the shadow of your head.", at: "tl", flood: "storm", set: { yaw: 14, pitch: 9, mark: 1, cone: 1, high: 0.3 }, frame: [-250, -440, 860, 520], tall: [-90, -760, 640, 860] },
    { say: "Go around behind and look. Those drops make a circle with the shadow of your head at its center. The ground hides the lower part.", at: "bl", flood: "storm", on: "meadow", set: { cone: 1, back: 1 }, frame: [-520, -545, 1040, 640], tall: [-425, -1010, 850, 1270] },
    { say: "Fly with rain below you,\nand you see the whole ring.", size: "l", at: "bl", flood: "storm", set: { cone: 0.4, lift: 1, back: 1 }, room: [0.47, 0.04, 1, 1], frame: [-440, -510, 880, 880], tall: [-425, -640, 850, 1080] },
    { say: "The drops that send you the brightest red sit 42 degrees from the shadow of your head: above it, beside it and below it. All of them together make a ring.", at: "bl", flood: "storm", set: { yaw: 22, pitch: 10, cone: 1, mark: 1, lift: 1 }, room: [0, 0, 1, 1], frame: [-600, -440, 1360, 850], tall: [-330, -620, 920, 1240] },
  ],
  play: { say: "Raise the Sun until the bright bow sinks out of sight. Then bring it back, and try to walk to its end.", at: "bl", flood: "storm", on: "meadow", set: { yaw: 38, pitch: 15, rays: 0.6, mark: 0.6, cone: 0.5, lift: 0, back: 0, high: 1 }, room: [0, 0.03, 1, 0.95], frame: [-390, -560, 1080, 660], tall: [-262, -800, 690, 900] },
  handles: [
    { key: "sun", min: 3, max: 58, label: "Height of the Sun, in degrees", value: (s, env) => { const up = 42 - Math.round(s.sun); return `The Sun is ${42 - up} degrees up, ${up < (env?.tall ? -13 : -9) ? "and the bright bow is gone" : `and the top of the bow is ${up ? `${Math.abs(up)} degrees ${up > 0 ? "above" : "below"}` : "at"} the horizon`}`; }, from: 10, at: (s, env) => sunAt(s, view(s, env.tall)), drag: (p, s, env) => range(111, (i) => 3 + i / 2).reduce((m, a) => { const far = (sun) => { const q = { ...s, sun }; return dist(sunAt(q, view(q, env.tall)), p); }; return far(a) < far(m) ? a : m; }, 3) },
    { key: "walk", min: -160, max: 70, label: "Where you stand", value: (s) => { const m = (Math.abs(s.walk) / 44).toFixed(1); return m === "0.0" ? "You stand at the start, facing the middle of the bow" : `You walked ${m} meters to the ${s.walk > 0 ? "left" : "right"}, and the bow moved ${m} meters with you`; }, from: 10, at: (s, env) => view(s, env.tall).pt([0, s.walk, 0]), drag: (p, s, env) => -p[0] / sin(rad(s.yaw + (env.tall ? CLIMB[0] * s.high : 0))) },
  ],
  thumb: 8, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look } = env, inside = smooth(s.drop * 2 - 1);
    if (inside < 1) sky(g, s, env);
    if (s.drop > 0) g.with({ alpha: smooth(s.drop * 2.4) }, () => { if (inside > 0) g.with({ alpha: inside }, () => g.flood(look.ground)); drop(g, s, env); });
  },
  notes: {
    answer: "Because it is a circle, drawn around one line. The line runs from the Sun, through your head, to your head's shadow. Every drop sends back its brightest red at about 42 degrees. All the drops that sit 42 degrees from that line make a ring, and the ground hides the lower part.",
    meet: [["Garden hoses", "Stand with the Sun behind you and spray a fine mist. You can make a bow a few steps away, and it is as many degrees wide as one in the sky."], ["Two bows", "Some light bounces twice inside each drop. It makes a second, fainter bow outside the first, with the colors in reverse order."], ["Summer middays", "When the Sun is higher than 42 degrees, the bow is below the horizon. So look for rainbows in the morning and the late afternoon."]],
    number: ["42°", "The angle between the shadow of your head and the red edge of the bright bow that rain makes. The fainter second bow stands at about 51 degrees. A hand with its fingers spread, at the end of a straight arm, covers about 20 degrees."],
    wrong: ["A rainbow stands somewhere, and you could walk to it.", "It has no place. When you move, other drops send you their light, and the bow moves with you. A friend beside you sees light from different drops."],
    about: { name: "Rainbow", wiki: "https://en.wikipedia.org/wiki/Rainbow" }, see: ["optics/dispersion", "optics/refraction", "color/structural-color"],
  },
};

/** The camera. pt puts a point of the world on the page. E is the eye, A runs away from the Sun, V is up across the bow. */
function view(s, tall) {
  const more = tall ? s.high : 0, y = rad(s.yaw + CLIMB[0] * more), p = rad(s.pitch + CLIMB[1] * more), a = rad(s.sun), pt = (q) => [q[0] * cos(y) - q[1] * sin(y), -(q[2] * cos(p) + (q[0] * sin(y) + q[1] * cos(y)) * sin(p))];
  const E = [0, s.walk, eyeHeight(tall)], A = [cos(a), 0, -sin(a)], V = [sin(a), 0, cos(a)], go = (d, k, from = E) => from.map((v, i) => v + d[i] * k);
  return { side: cos(y), flat: sin(p), pt, E, A, V, go, floor: -phase(s.lift, 0.45, 1) * 900, C: go(A, R), rim: (f, ang = RED, r = R) => go([A[0] + tan(ang) * V[0] * sin(f), -tan(ang) * cos(f), A[2] + tan(ang) * V[2] * sin(f)], r) };
}
const sunAt = (s, { pt, go, A }) => pt(go(A, -330));

function sky(g, s, env) {
  const { look, t, view: [x0, y0, x1, y1], tall } = env, W = view(s, tall), { side, flat, pt, E, A, V, go, C, floor, rim } = W;
  // Daylight: a dark cloud full of rain, clearer low down where the Sun gets under it, and wet grass that goes off into mist
  const far = pt([lerp(0, 760, 1 - side), lerp(330, 0, 1 - side), floor])[1], near = pt([lerp(0, -420, 1 - side), lerp(-420, 0, 1 - side), floor])[1], air = mix(look.storm, look.light, 0.2);
  g.flood(g.linear([0, y0], [0, Math.max(far, y0 + 1)], [[0, shade(look.storm, -0.16)], [0.55, look.storm], [1, air]]));
  if (s.back < 1) { const S = sunAt(s, W); g.with({ alpha: 1 - s.back }, () => g.glow(S, 620, look.light, 0.4)); }
  if (far < y1) g.rect(x0, far, x1 - x0, y1 - far + 5, { fill: g.linear([0, far], [0, Math.max(near, far + 1)], [[0, alpha(mix(look.meadow, air, 0.5), 0)], [0.05, mix(look.meadow, air, 0.45)], [0.4, shade(look.meadow, 0.04)], [1, look.meadow]]), alpha: 1 - phase(s.lift, 0.6, 1) });
  cast(g, s, W, look, tall);
  const S = sunAt(s, W), H = pt(E), down = (E[2] - floor) / -A[2], open = s.bow * Math.PI; S[0] = lerp(S[0], x0 - 240, s.back);
  // the bow: a flat ring around the line, painted in its own plane, cut by the ground. It opens from its highest drop, down both sides
  if (s.bow > 0) {
    const c = g.ctx, o = pt([0, 0, 0]), u = pt([0, -1, 0]), v = pt(V), at = pt(C), px = g.px, low = (C[2] - floor) / V[2];
    g.with({}, () => {
      c.transform(u[0] - o[0], u[1] - o[1], o[0] - v[0], o[1] - v[1], at[0], at[1]); g.px = px;
      const in0 = FIRST[0][0], out0 = FIRST.at(-1)[0], h = 0.007, stops = [[0, alpha(look.light, 0.035)], [in0 * 0.7, alpha(look.light, 0.07)], [in0 - h * 3.6, alpha(look.light, 0.13)], [in0 - h * 1.6, alpha(mix(FIRST[0][1], look.light, 0.45), 0.26)], ...FIRST.map(([r, k]) => [r, alpha(k, 0.92)]), [out0 + h * 1.4, alpha(FIRST.at(-1)[1], 0)], [SECOND[0][0] - h, alpha(SECOND[0][1], 0)], ...SECOND.map(([r, k]) => [r, alpha(k, 0.3)]), [SECOND.at(-1)[0] + h, alpha(look.light, 0.03)], [1, alpha(look.light, 0)]];
      const fan = [[0, 0], ...range(49, (i) => { const f = lerp(-open, open, i / 48) - Math.PI / 2; return [RIM * 1.1 * cos(f), RIM * 1.1 * sin(f)]; })];
      if (low > -RIM) g.with({ clip: [[-RIM, -RIM], [RIM, -RIM], [RIM, low], [-RIM, low]] }, () => g.with(s.bow < 1 ? { clip: fan } : {}, () => g.circle([0, 0], RIM, { fill: g.radial([0, 0], RIM, stops) })));
    });
    g.px = px;
  }
  // light on its way: from the Sun to the rain, and from the ring to the eye
  if (s.rays > 0) for (const f of [35, 62, 90, 118, 145]) { const q = rim(rad(f)); if (q[2] < floor) continue; const a = pt(go(A, -560, q)), b = pt(q); g.line([a, b], { stroke: g.linear(a, b, [[0, alpha(look.light, 0)], [1, alpha(look.light, 0.75)]]), width: 1.6, alpha: s.rays }); }
  if (s.cone > 0) { const n = 72; for (let i = 0; i < n; i++) { const f = (i / n) * Math.PI * 2, q = rim(f), k = s.bow < 1 ? clamp((open - Math.abs(mod(f + Math.PI / 2, Math.PI * 2) - Math.PI)) / 0.2) : 1; if (q[2] < floor || !k) continue; const a = pt(E), b = pt(q); g.line([a, b], { stroke: g.linear(a, b, [[0, alpha(wavelength(655), 0.05)], [1, alpha(wavelength(655), 0.62)]]), width: 1.1, alpha: s.cone * k }); } }
  rain(g, s, env, W);
  // splashes
  const wet = clamp(1 + floor / 400);
  if (wet > 0) for (let i = 0; i < 90; i++) { const u = mod(t * 1.3 + hash(i, 5), 1), q = pt([lerp(...RAIN, hash(i, 6)), (hash(i, 7) * 2 - 1) * (tall ? 480 : 720), floor]); g.ellipse(q, 11 * u, 11 * u * Math.max(0.12, flat), { stroke: look.soft, width: 0.9, alpha: 0.6 * wet * (1 - u) }); }
  if (s.back < 1) { g.glow(S, 210, look.light, 0.75); g.circle(S, 25, { fill: mix(look.light, look.ink, 0.3) }); }
  if (s.stack > 0) g.with({ alpha: s.stack }, () => stack(g, W, look));
  if (s.mark > 0) g.line([add(S, unit(sub(H, S)), 30), H, pt(go(A, Math.min(R, down)))], { stroke: look.ink, width: 1.4, dash: [6, 6], alpha: s.mark });
  person(g, s, env, W);
  if (s.mark > 0) g.with({ alpha: s.mark }, () => {
    const arcAt = (k) => pt(go([A[0] * cos(k) + V[0] * sin(k), 0, A[2] * cos(k) + V[2] * sin(k)], Math.min(150, down * 0.8))), m = arcAt(RED * 0.5); // under a high Sun the line is short, and so is the arc
    g.line(range(25, (i) => arcAt((RED * i) / 24)), { stroke: look.ink, width: 1.6 });
    if (side > 0.3) g.label("42°", add(m, unit(sub(m, H)), 24 * g.px), { size: 17, alpha: clamp((side - 0.3) / 0.15) });
  });
}

/** The rain. A drop lights up in the color it sends to the eye, while it falls through the ring. Where the ground has dropped away, it falls on. */
function rain(g, s, { look, t, tall }, { pt, E, A, V, floor, side }) {
  const top = tall ? 1250 : 640, wide = tall ? 480 : 720, end = Math.max(floor, -560), thin = (-0.35 * floor) / 900, dim = [[], [], []], hot = [];
  for (let i = 0; i < 1700; i++) for (const under of floor < 0 ? [0, top] : [0]) {
    const p = [0, (hash(i, 2) * 2 - 1) * wide, top - under - mod(hash(i, 3) * top + t * (250 + 60 * hash(i, 4)), top)]; if (p[2] < end || hash(i, 9) < thin) continue;
    const l = 10 + 9 * hash(i, 4), slice = (R + (p[2] - E[2]) * -A[2]) / A[0] + (hash(i, 8) - 0.5) * 16;
    p[0] = lerp(lerp(...RAIN, hash(i, 1)), slice, i % 2 ? smooth(1.15 - side) : 0); // seen from behind, half the drops fall where the bow is drawn
    const a = pt(p), b = pt([p[0], p[1], p[2] + l]);
    dim[i % 3].push([a, b]);
    const w = [p[0] - E[0], p[1] - E[1], p[2] - E[2]], along = w[0] * A[0] + w[2] * A[2], off = Math.abs(along - R); if (off > 12 || Math.abs(Math.atan2(w[1], w[0] * V[0] + w[2] * V[2])) > s.bow * Math.PI) continue;
    const k = Math.atan2(Math.hypot(w[1], w[0] * A[2] - w[2] * A[0]), along), j = FIRST.findIndex(([r]) => reach(k) < r + 0.004); if (j < 0 || (j === 0 && reach(k) < FIRST[0][0] - 0.006)) continue;
    hot.push([pt([p[0], p[1], p[2] - 4]), pt([p[0], p[1], p[2] + 4]), FIRST[j][1]]); // short enough to stay inside its own color
  }
  dim.forEach((m, i) => g.line(m, { stroke: look.ink, width: 1, alpha: 0.14 + 0.1 * i }));
  for (const [a, b, c] of hot) g.line([a, b], { stroke: mix(c, look.ink, 0.35), width: 2.4 });
}

const COAT = [[14, 21], [16, 21.5], [34, 17.5], [52, 13], [59, 10], [62, 12], [67, 13.5], [73, 12.5], [79, 8], [84, 2.5], [86, 0]];
/** The child's shadow. It lies on the ground beyond the rain, so it is drawn before the bow. In the air it leaves the feet and slides out along the light. */
function cast(g, s, { pt, floor }, look, tall) {
  const K = tallOf(tall), seen = clamp(1 + floor / 260), on = (h, w) => pt([Math.min((h * K - floor) / tan(rad(s.sun)), 900), s.walk + w * K, floor]), pts = [[0, 9], ...COAT];
  if (seen > 0) g.poly([...pts.map(([h, w]) => on(h, w)), ...[...pts].reverse().map(([h, w]) => on(h, -w))], { fill: alpha(look.shadow, 0.42), alpha: seen });
}

/** A child in a hooded coat, lit by the Sun behind. In the air they hang under a paraglider. */
function person(g, s, { look, tall, view: [, y0] }, { pt, side, flat }) {
  const K = tallOf(tall), at = pt([0, s.walk, 0]), up = -Math.PI / 2;
  if (s.lift > 0.1) { // the wing comes down from above the page and clips on before the ground drops: cells sewn side by side, and the lines to the harness
    const n = 17, k = tall ? 1.25 : 1, off = ((1 - phase(s.lift, 0.1, 0.5)) * -y0) / Math.sqrt(1 - flat * flat), rib = (i, x) => { const f = lerp(rad(28), rad(152), i / n); return pt([x, s.walk + 215 * k * cos(f), (110 + 175 * sin(f)) * k + off]); };
    for (let i = 0; i <= n; i++) g.line([rib(i, -22), pt([0, s.walk + (i < n / 2 ? 9 : -9) * K, 56 * K + off])], { stroke: look.soft, width: 0.8, alpha: 0.6 });
    for (let i = 0; i < n; i++) { const c = [look.enamel, look.bone][i % 2]; g.poly([rib(i, -24), rib(i + 1, -24), add(rib(i + 1, 24), [0, -13 * k]), add(rib(i, 24), [0, -13 * k])], { fill: shade(c, lerp(0.12, -0.2, Math.abs(i / (n - 1) - 0.5) * 2)), stroke: look.edge, width: 1 }); }
  }
  g.with({ at, scale: K }, () => {
    for (const k of [-1, 1]) g.rect(k * 7.5 * (1 - 0.35 * side) - 5.5, -20, 11 + 4 * side, 20, { r: [2, 2, 4, 4], fill: shade(look.iron, k * 0.08 - 0.1), stroke: look.edge, width: 1 });
    g.with({ rot: up }, () => turned(g, look, COAT, look.enamel, { rot: up, gloss: 0.1 }));
    if (side > 0) g.with({ alpha: smooth(side * 1.6) }, () => { g.ellipse([8.6, -69.5], 5.2, 9.4, { fill: shade(look.enamel, -0.5), stroke: look.edge, width: 1 }); const skin = mix(look.bone, look.brass, 0.4); g.poly(through([[7, -76], [12.4, -74.5], [13.2, -71], [16, -68.4], [13.4, -67], [13, -63.6], [9, -62], [5.6, -66], [5.4, -72]], 6, true), { fill: skin, stroke: look.edge, width: 1 }).circle([11.2, -70.6], 0.95, { fill: look.edge }); });
    for (const k of side > 0.6 ? [0.12] : [-1, 1]) { const arm = through([[k * 11, -55], [k * 17.5, -44], [k * 19, -31]], 8); g.line(arm, { stroke: look.edge, thick: 9.6 }).line(arm, { stroke: shade(look.enamel, -0.1 - 0.1 * k), thick: 8 }).circle([k * 19, -27.5], 3.6, { fill: look.bone, stroke: look.edge, width: 1 }); }
  });
}

/** Seven drops in the bow, big enough to see. The highest and the lowest show all their colors, and which one lands in the eye. */
function stack(g, { pt, E, A, V, rim, floor }, look) {
  STACK.forEach(({ c, a }, j) => {
    const q = rim(Math.PI / 2, a), at = pt(q), o = pt([q[0] - A[0] * 230, 0, q[2] - A[2] * 230]);
    g.line([o, at], { stroke: g.linear(o, at, [[0, alpha(look.light, 0)], [1, alpha(look.light, 0.7)]]), width: 1.2 });
    if (j % 6 === 0) for (const x of STACK) if (x.a !== a) { const d = [A[0] * cos(x.a) + V[0] * sin(x.a), 0, A[2] * cos(x.a) + V[2] * sin(x.a)], l = Math.min(760, (q[2] - floor) / d[2]), e = pt([q[0] - d[0] * l, 0, q[2] - d[2] * l]); g.line([at, e], { stroke: g.linear(at, e, [[0, x.c], [0.6, alpha(x.c, 0.55)], [1, alpha(x.c, l < 760 ? 0.3 : 0)]]), width: 1.4, alpha: 0.6 }); }
    ray(g, look, [at, pt(E)], { color: c, width: 2.6, heads: false });
  });
  for (const { a } of STACK) { const at = pt(rim(Math.PI / 2, a)); g.circle(at, 7, { fill: g.radial(at, 7, [[0, alpha(look.glass, 0.35)], [1, alpha(look.glass, 0.95)]], add(at, [-1.6, -2])), stroke: look.ink, width: 1.1 }); }
}

/** One drop, cut through the middle, and the light that comes back out of it. */
function drop(g, s, { look }) {
  const k = lerp(0.06, 1, smooth(s.drop)), grow = (fn) => g.with({ at: DROP, scale: k }, () => g.with({ at: [-DROP[0], -DROP[1]] }, fn));
  grow(() => {
    g.circle(DROP, SIZE, { fill: g.radial(DROP, SIZE, [[0, mix(look.ground, look.glass, 0.1)], [0.75, mix(look.ground, look.glass, 0.2)], [1, mix(look.ground, look.glass, 0.46)]], add(DROP, [-18, -22])) });
    if (s.thin > 0) { light(g, look, [into(0.875, 589), into(0.86, 589), into(0.845, 589)], { only: (j) => j === 1, lines: 0, strength: s.thin }); spectrum(g, look, THIN, { strength: s.thin }); }
    if (s.many > 0) g.with({ alpha: s.many }, () => {
      for (const p of MANY) g.line(p, { stroke: look.light, width: 1.2, alpha: 0.55, blend: "screen" });
      const out = EDGE.at(-2), d = unit(add(EDGE.at(-1), out, -1)), m = add(out, d, -((out[0] - DROP[0]) * up[0] + (out[1] - DROP[1]) * up[1]) / (d[0] * up[0] + d[1] * up[1])), w = Math.atan2(-dir[1], -dir[0]), e = Math.atan2(d[1], d[0]), a = w < e ? w + Math.PI * 2 : w;
      g.line([m, add(m, dir, -320)], { stroke: look.ink, width: 1.3, dash: [6, 6] }); g.arc(m, 235, e, a, { stroke: look.ink, width: 1.6 }); g.label("42°", add(m, [cos((e + a) / 2), sin((e + a) / 2)], 235 + 24 * g.px), { size: 17, halo: true });
    });
    g.circle(DROP, SIZE, { stroke: look.glass, width: 1.6 }); g.line(range(25, (i) => add(DROP, turn([-SIZE * 0.88, 0], rad(18 + i * 1.6)))), { stroke: look.ink, thick: 4, alpha: 0.5 });
  });
}
