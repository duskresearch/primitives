// A waterfall over layered rock, with a glass eye to rest your gaze on, and a balance that weighs "down" against "up".
// `water` counts the turns of the tap: even is dry, odd is falling. In between, the front or the tail of the water comes down the cliff.
import { TAU, clamp, hash, lerp, part, polar, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { aim, eye, rule, turned } from "./parts.mjs";

const STILL = 40.3, FOOT = 560, V0 = 70, G = 112.7, ALL = 2.95; // a 49 m fall drawn 560 high, so gravity is 112.7 units a second, every second
const fall = (s) => (s <= 0 ? -20 : -20 + V0 * s + 0.5 * G * s * s), LEDGE = 252, UNDER = 292, HALF = 64, WIDE = 96, LANES = 46, EYE = 34;
/** Where a lane of water runs: it spreads a little on the way down, and closes again below the ledge. */
const laneX = (x, y, side = Math.sign(x) || 1) => { const k = 1 + 0.16 * clamp(y / FOOT); if (y < UNDER || Math.abs(x) > HALF) return x * k; const s = side, open = 1 - smooth(clamp((y - UNDER) / 190)); return (s * lerp(x * s, HALF - (HALF - x * s) * 0.14, open)) * k; };
const LAYERS = (() => { const out = []; let y = -58; for (let i = 0; y < FOOT + 20; i++) { const h = 15 + 38 * hash(i, 2) ** 1.4; out.push([y, h]); y += h; } return out; })();
const wob = (x, i, a) => a * (Math.sin(x * 0.031 + i * 2.3) + 0.6 * Math.sin(x * 0.083 + i * 5.1));

export default {
  ask: "Stare at a waterfall, then look at bare rock. Why does the rock seem to drift up?",
  live: true, still: STILL,
  opening: { water: 1, rule: 0, down: 5, up: 5 },
  frame: [-240, -150, 480, 780], tall: [-206, -170, 412, 620],
  title: { set: {}, frame: [-250, -216, 500, 640], tall: [-212, -160, 424, 600], at: "bl", room: [0.53, 0, 1.08, 1] },
  beats: [
    { say: "Water pours over a cliff. Rest your gaze on the glass eye for half a minute, and keep it there when the water stops.", at: "l", set: { down: 14, up: 4 }, frame: [-140, 58, 290, 330], tall: [-150, 60, 300, 400], room: [0.465, 0, 1, 1] },
    { say: "Shut off the water, and the rock climbs without ever moving.", size: "l", at: "l", set: { water: 2, rule: 1, down: 2, up: 5 }, frame: [-140, 58, 290, 330], tall: [-150, 60, 300, 400], room: [0.465, 0, 1, 1] },
    { say: "Some cells in your brain signal movement down. Others signal movement up. While nothing moves, both send a few signals anyway. They balance, and you see things standing still.", at: "r", set: { water: 2, down: 5, up: 5 }, frame: [616, 236, 308, 390], tall: [-160, 750, 320, 360] },
    { say: "Falling water makes the down cells race and slows the up cells a little. Down outweighs up, and you see movement down.", at: "bl", set: { water: 3, down: 14, up: 4 }, frame: [-60, 172, 1010, 452], tall: [-170, 452, 340, 672] },
    { say: "They don't keep up that pace. After half a minute of falling water the down cells have grown dull, and send fewer and fewer signals.", at: "l", set: { water: 3, down: 8, up: 4 }, frame: [564, 306, 186, 200], tall: [-184, 838, 190, 230] },
    { say: "Stop the water. The dulled down cells drop below their resting pace, and the up cells go back to theirs. Up now outweighs down, so rock that isn't moving seems to climb.", at: "bl", set: { water: 4, down: 2, up: 5 }, frame: [-60, 172, 1010, 452], tall: [-170, 452, 340, 672] },
  ],
  play: { say: "Stare at the glass eye for half a minute. Shut off the water without looking away, and count how long the rock climbs. Then stare longer and beat your count.", at: "l", set: { water: 5, down: 14, up: 4 }, frame: [-140, 58, 290, 330], tall: [-150, 40, 300, 420], room: [0.465, 0, 1, 1] },
  buttons: [{ name: "stop", label: "Shut off the water", from: 7, lasts: 20, says: "The water stops. For a while the bare rock seems to climb, although nothing moves" }],
  thumb: 0, strip: [1, 3, 4, 6],
  draw(g, s, env) {
    const { look, view, t, tall } = env, now = t - STILL + 40, off = env.since?.stop ?? Infinity;
    // the front and the tail of the water, as seconds since they left the lip. Infinity means long gone
    const k = Math.floor(s.water), f = s.water - k; let front = Infinity, tail = -1;
    if (k % 2) tail = f > 0 ? f * ALL : -1; else front = f * ALL;
    if (off < Infinity) { if (off < 20.5) tail = off; else front = off - 20.5; }
    const lane = (j) => { const rag = 0.3 * hash(j, 8); return [tail < 0 ? -20 : fall(tail - rag), front === Infinity ? FOOT + 14 : fall(front - rag) ]; };
    const wet = tail >= 0 ? 1 - part(tail, 2.3, 2.95) : front < Infinity ? part(front, 2.45, 2.95) : 1;
    if (view[0] < 460) {
      trees(g, look); cliff(g, look, env.still && k % 2 === 0 && s.rule > 0 ? s.rule : 0); pool(g, look, now, wet);
      water(g, look, now, lane); foam(g, look, now, wet); boulders(g, look);
      const splash = tail >= 0 ? 1 - part(tail, 1.4, 1.75) : front < Infinity ? part(front, 1.45, 1.8) : 1;
      ledge(g, look, now, splash);
      if (s.rule > 0) rule(g, look, [WIDE + 24, 420 - 900 * (1 - smooth(s.rule))], [WIDE + 24, 110 - 900 * (1 - smooth(s.rule))], { wide: 26, step: 10 });
    }
    balance(g, look, tall ? [0, 1098] : [770, 612], s.down, s.up);
  },
  notes: {
    answer: "Some cells in your brain signal movement down, others movement up. What you see depends on the balance between them. Falling water dulls the down cells. When you look at something still, they send fewer signals than usual while the up cells send their normal number. Up outweighs down, so the rock seems to rise. This is called the motion aftereffect, or the waterfall illusion.",
    meet: [
      ["Falls of Foyers, Scotland", "In 1834 Robert Addams wrote that after he watched the falls there, the rocks beside the water seemed to move up. The effect is still called the waterfall illusion."],
      ["Rolling credits", "Watch a long list of names climb the screen at the end of a film. When it stops, the last line can seem to sink."],
      ["A dry Niagara", "In 1969 engineers shut off the American Falls from June to November to study the rock behind the water."],
      ["A cavalry parade", "The scientist Jan Purkyně described the effect in 1820. He had been watching rows of horses ride past."],
    ],
    number: ["30 s", "About how long to stare at falling water before still rock seems to climb."],
    wrong: ["Your eyes keep drifting down by themselves.", "Then the whole view would move. Only the patch that had water in it seems to climb. The glass eye you were looking at stays put."],
    about: { name: "Motion aftereffect", wiki: "https://en.wikipedia.org/wiki/Motion_aftereffect" }, see: ["perception/apparent-motion", "perception/mach-bands", "perception/wagon-wheel-effect"],
  },
};

// ---- the cliff: slabs of rock, each a little proud of the one below or behind it
function slab(g, look, i, y, h, x0, x1, tone, o = {}) {
  const n = Math.max(6, Math.round((x1 - x0) / 14)), xs = range(n + 1, (j) => lerp(x0, x1, j / n)), top = xs.map((x) => [x, y + wob(x, i, 1.5)]), low = xs.map((x) => [x, y + h + wob(x, i + 1, 1.5)]), L = o.left ?? 0, Q = o.right ?? 0, side = (x, b, k) => range(7, (j) => { const u = j / 6; return [x + b * (0.35 + 0.65 * Math.sin(Math.PI * u) ** 0.7 * (1 + 0.22 * spread(j, i + k))), y + h * u]; });
  const box = [...top, ...(Q ? side(x1, Q, 50) : []), ...low.reverse(), ...(L ? side(x0, -L, 60).reverse() : [])];
  g.poly(box, { fill: g.linear([x0, 0], [x1, 0], [[0, shade(tone, 0.2)], [0.12, tone], [0.8, shade(tone, -0.06)], [1, shade(tone, -0.34)]]), stroke: look.edge, width: o.width ?? 1.1 });
  g.poly([...top, ...top.map(([x, v]) => [x, v + h * 0.2 + 1.4 * Math.sin(x * 0.2 + i)]).reverse()], { fill: shade(tone, 0.34), alpha: o.shine ?? 0.75 });
  g.poly([...top.map(([x, v]) => [x, v + h * 0.76 + 1.6 * Math.sin(x * 0.17 + i * 2)]), ...low], { fill: shade(tone, -0.42), alpha: 0.6 });
  const cracks = range(Math.ceil((x1 - x0) / 80), (j) => lerp(x0, x1, (j + 0.1 + 0.8 * hash(j, i + 40)) / Math.ceil((x1 - x0) / 80)));
  g.line(cracks.map((x, j) => { const a = 0.1 + 0.3 * hash(j, i), b = 0.6 + 0.4 * hash(j, i + 9); return [[x, y + h * a], [x + 2.5 * spread(j, i), y + h * (a + b) / 2], [x + 1.5 * spread(j, i + 3), y + h * b]]; }), { stroke: look.edge, width: 0.9, alpha: 0.75 });
}
function cliff(g, look, echo) {
  const rock = (i) => mix(mix(look.gray, look.bone, 0.16 + 0.26 * hash(i, 11)), look.wood, 0.16 + 0.2 * hash(i, 12));
  // the wall behind the water: dark, wet, and full of level lines
  g.rect(-WIDE - 24, -19, 2 * WIDE + 48, FOOT + 30, { fill: mix(look.gray, look.edge, 0.55) });
  LAYERS.forEach(([y, h], i) => { if (y < -30) return; for (const [u, q] of [[0, 0.5], [0.5, 0.5]]) slab(g, look, i * 2 + (u ? 1 : 0) + 100, y + h * u, h * q, -WIDE - 40, WIDE + 40, mix(rock(i * 3 + (u ? 1 : 0)), look.jet, 0.2 + 0.2 * hash(i, 14 + u)), { width: 0.8, shine: 0.6 }); });
  if (echo > 0) for (const n of [1, 2, 3]) g.with({ alpha: echo * (0.5 - n * 0.13), clip: [[-WIDE - 10, 30], [WIDE + 10, 30], [WIDE + 10, FOOT], [-WIDE - 10, FOOT]] }, () => LAYERS.forEach(([y, h], i) => { for (const u of [0, 0.5]) g.line(range(24, (j) => { const x = lerp(-WIDE - 10, WIDE + 10, j / 23); return [x, y + h * u - n * 3.2 + wob(x, i * 2 + (u ? 1 : 0) + 100, 1.5)]; }), { stroke: look.enamel, width: 1.6 }); }));
  g.rect(-WIDE - 32, -14, 2 * WIDE + 64, 26, { fill: g.linear([0, -14], [0, 12], [[0, alpha(look.shadow, 0)], [1, alpha(look.shadow, 0.3)]]) });
  // the two shoulders on either side
  LAYERS.forEach(([y, h], i) => {
    const o = 0.085 * Math.max(0, y) + 9 * Math.sin(y * 0.019 + 1) + 5 * Math.sin(y * 0.047), tone = rock(i), outL = -164 - o - 12 * hash(i, 3), outR = 276 + 1.3 * o + 14 * hash(i + 3, 4), inL = -WIDE - 5 - 11 * hash(i, 5) - 0.028 * y, inR = WIDE + 5 + 11 * hash(i, 6) + 0.028 * y;
    g.poly([[inL, y + 2], [inL + 9, y + 6], [inL + 9, y + h + 5], [inL, y + h]], { fill: look.shadow, alpha: 0.42 });
    slab(g, look, i, y, h, outL, inL, tone, { width: 1.2, left: 5 + h * 0.16 }); slab(g, look, i, y, h, inR, outR, shade(tone, -0.08), { width: 1.2, right: 5 + h * 0.16 });
    // grass takes root wherever a ledge catches some soil
    if (y > 0 && hash(i, 77) > 0.42) for (const [x, k] of [[outL + 12 + 20 * hash(i, 78), 1], [outR - 12 - 20 * hash(i, 79), hash(i, 80) > 0.4 ? 1 : 0]]) if (k) g.line(range(7, (j) => { const a = -Math.PI / 2 + (j - 3) * 0.32, q = 10 + 6 * hash(j, i); return [[x + j - 3, y + 2], [x + j - 3 + q * 0.5 * Math.cos(a), y + 2 + q * 0.6 * Math.sin(a)], [x + j - 3 + q * 1.1 * Math.cos(a), y + 2 + q * (0.95 - 0.1 * Math.abs(j - 3)) * Math.sin(a)]]; }), { stroke: mix(shade(look.petrol, -0.2), look.wood, 0.3), thick: 1.9, cap: "round" });
  });
}
function trees(g, look) {
  for (const [x, h, d] of [[-158, 56, 0.12], [-136, 88, 0], [-114, 48, 0.18], [118, 54, 0.16], [142, 84, 0.04], [168, 58, 0.14], [196, 92, 0], [224, 66, 0.1], [250, 48, 0.18]]) {
    const y = -50, c = mix(shade(look.petrol, -0.42), look.ground, d);
    g.rect(x - 2.2, y - 14, 4.4, 20, { fill: shade(look.wood, -0.4), stroke: look.edge, width: 0.8 });
    range(4, (i) => 3 - i).reverse().forEach((i) => { const a = y - 8 - (h * i) / 4.6, w = (h * 0.27) * (1 - i / 5), q = h * 0.36; g.poly([[x, a - q], ...range(4, (j) => [x + (w * (j + 1)) / 4, a - q * (1 - (j + 1) / 4) + (j % 2 ? 0 : 3)]), ...range(5, (j) => [x + w - (2 * w * (j + 0.5)) / 5, a + (j % 2 ? 0 : 3.4)]), ...range(4, (j) => [x - w + (w * j) / 4, a - (q * j) / 4 + (j % 2 ? 3 : 0)])], { fill: g.linear([x - w, 0], [x + w, 0], [[0, shade(c, 0.24)], [0.5, c], [1, shade(c, -0.3)]]), stroke: look.edge, width: 0.9 }); });
  }
}
// ---- the water: lanes of blue, and pale streaks that stretch as they speed up
function water(g, look, now, lane) {
  const base = mix(look.petrol, look.steel, 0.2), step = (2 * WIDE) / LANES;
  const col = (j, a, b, tone) => { if (b - a < 1) return; const x = -WIDE + j * step, side = Math.sign(x + step / 2), ys = range(9, (i) => lerp(a, b, i / 8)); g.poly([...ys.map((y) => [laneX(x - 0.3, y, side), y]), ...ys.map((y) => [laneX(x + step + 0.3, y, side), y]).reverse()], { fill: tone }); };
  range(LANES, (j) => { const [a, b] = lane(j), mid = Math.abs(-WIDE + (j + 0.5) * step) < HALF, tone = mix(base, look.enamel, 0.06 + 0.3 * hash(j, 21) ** 2 + (j % 7 === 3 ? 0.12 : 0)); if (mid) { col(j, a, Math.min(b, LEDGE + 6), tone); col(j, Math.max(a, UNDER - 8), b, tone); } else col(j, a, b, tone); });
  const sets = [[], [], []];
  for (let j = 0; j < LANES * 2.6; j++) {
    const x = lerp(-WIDE + 1.5, WIDE - 1.5, hash(j, 31)), p = 0.34 + 0.26 * hash(j, 32), [a, b] = lane(Math.floor(((x + WIDE) / (2 * WIDE)) * LANES)), mid = Math.abs(x) < HALF;
    for (let n = Math.ceil((now - 2.9) / p - hash(j, 33)); n <= (now) / p - hash(j, 33); n++) {
      const age = now - (n + hash(j, 33)) * p, q = hash(n * 7 + j * 131, 34), len = 0.16 + 0.4 * hash(n * 5 + j * 91, 36), w = 0.45 + 1.15 * hash(n * 3 + j * 57, 35);
      for (const [lo, hi] of mid ? [[-8, LEDGE + 4], [UNDER, FOOT + 8]] : [[-8, FOOT + 8]]) { const y0 = Math.max(fall(age - len), a, lo), y1 = Math.min(fall(age), b, hi); if (y1 - y0 < 2) continue; const ys = [0, 0.3, 0.75, 1].map((u) => lerp(y0, y1, u)), X = (y) => laneX(x, y); sets[q < 0.62 ? 0 : q < 0.82 ? 1 : 2].push([[X(ys[0]), ys[0]], [X(ys[1]) + w * 0.6, ys[1]], [X(ys[2]) + w, ys[2]], [X(ys[3]), ys[3]], [X(ys[2]) - w, ys[2]], [X(ys[1]) - w * 0.6, ys[1]]]); }
    }
  }
  sets.forEach((q, i) => q.length && g.poly(q, { fill: [look.enamel, mix(look.petrol, look.enamel, 0.55), shade(look.petrol, -0.3)][i], alpha: [0.92, 0.8, 0.6][i] }));
  const [a, b] = lane(3); if (b > 20) { const y = a; if (y < 14) g.poly([...range(13, (i) => lip(i, y)), [WIDE + 4, 22], [-WIDE - 4, 22]], { fill: g.linear([0, -25], [0, 22], [[0, shade(look.petrol, -0.1)], [0.35, mix(look.petrol, look.enamel, 0.62)], [0.6, alpha(mix(look.petrol, look.enamel, 0.4), 0.7)], [1, alpha(look.petrol, 0)]]) }).line(range(13, (i) => lip(i, y)), { stroke: look.edge, width: 1.1 }); }
}
const lip = (i, y) => [lerp(-WIDE - 4, WIDE + 4, i / 12), y + 1.6 * Math.sin(i * 1.3)];
const puffs = (g, look, now, list, k) => { for (const [dy, c] of [[2.6, mix(look.petrol, look.enamel, 0.35)], [0, look.enamel]]) for (const [x, y, r, i] of list) { const q = r * k * (1 + 0.1 * Math.sin(now * 5 + i * 2.1)); if (q > 0.3) g.circle([x + 1.5 * Math.sin(now * 3 + i), y + dy - 2 * k * Math.sin(now * 4.2 + i * 1.3)], q, { fill: c }); } };
function pool(g, look, now, wet) {
  const c = [40, FOOT + 22], edge = range(72, (i) => { const a = (i / 72) * TAU; return [c[0] + (398 + 9 * Math.sin(3 * a + 1)) * Math.cos(a), c[1] + (32 + 2 * Math.sin(5 * a)) * Math.sin(a)]; });
  g.poly(edge.map(([x, y]) => [x + 3, y + 7]), { fill: shade(look.wood, -0.35), stroke: look.edge, width: 1.3 }).poly(edge, { fill: g.linear([-300, 0], [320, 0], [[0, mix(look.petrol, look.enamel, 0.3)], [0.5, look.petrol], [1, shade(look.petrol, -0.25)]]), stroke: look.edge, width: 1.1 });
  g.with({ clip: edge }, () => range(5, (i) => { const u = ((now * 0.22 + i / 5) % 1 + 1) % 1; g.ellipse([0, FOOT + 14], 100 + 250 * u, 9 + 26 * u, { stroke: look.enamel, width: 1.3, alpha: 0.7 * wet * Math.sin(Math.PI * u) }); }));
}
const foam = (g, look, now, k) => k > 0.01 && puffs(g, look, now, range(30, (i) => [lerp(-WIDE * 1.2, WIDE * 1.2, (i + 0.5) / 30) + 4 * spread(i, 3), FOOT + 12 + 9 * hash(i, 5), 9 + 9 * hash(i, 4), i]), k);
/** Fallen rock at the foot of the cliff. */
function boulders(g, look) {
  for (const [x, y, r, i] of [[-214, 562, 34, 1], [-166, 574, 25, 2], [214, 566, 36, 3], [286, 572, 27, 4], [140, 580, 17, 5]]) {
    const c = mix(look.gray, look.wood, 0.12 + 0.2 * hash(i, 6)), pts = range(9, (k) => { const a = Math.PI + (k / 8) * Math.PI, q = r * (0.86 + 0.24 * hash(k, i + 20)); return [x + q * Math.cos(a), y + q * 0.86 * Math.sin(a)]; });
    g.ellipse([x + 3, y + 1], r * 1.12, 5, { fill: look.shadow, alpha: 0.45 }).poly([...pts, [x + r * 0.5, y + 4], [x - r * 0.5, y + 4]], { fill: g.linear([x - r * 0.6, y - r], [x + r * 0.6, y], [[0, shade(c, 0.42)], [0.45, c], [1, shade(c, -0.42)]]), stroke: look.edge, width: 1.3 });
    g.line([[pts[3], [x - r * 0.1, y - r * 0.42], [x - r * 0.28, y + 2]], [[x - r * 0.1, y - r * 0.42], pts[6]]], { stroke: look.edge, width: 0.9, alpha: 0.6 });
  }
}
/** The ledge that parts the water, and the glass eye that rests on it. */
function ledge(g, look, now, splash) {
  g.poly([[-HALF + 10, UNDER - 6], [HALF - 4, UNDER - 6], [HALF - 22, UNDER + 26], [-HALF + 34, UNDER + 20]], { fill: look.shadow, alpha: 0.4 });
  slab(g, look, 61, LEDGE + 18, 24, -HALF + 12, HALF - 14, mix(look.gray, look.jet, 0.35), { width: 1.3 }); slab(g, look, 60, LEDGE, 21, -HALF - 5, HALF + 5, mix(look.gray, look.bone, 0.25), { width: 1.4 });
  puffs(g, look, now, [-62, -53, -44, -36, 36, 45, 54, 63].map((x, i) => [x, LEDGE + 1, 4.4 + 2.4 * hash(i, 71), i]), splash);
  eye(g, look, [0, LEDGE - EYE + 2], EYE, { pose: aim(0, 0), pupil: 0.3, shadow: 0.9 });
}
// ---- the balance: every bead is one signal. The angle of the beam is computed from the two heaps
function balance(g, look, at, down, up) {
  const tilt = clamp((down - up) * 1.75, -17, 17), a = (-tilt * Math.PI) / 180, pin = [at[0], at[1] - 322], ARM = 112, end = (k) => [pin[0] + k * ARM * Math.cos(a), pin[1] + k * ARM * Math.sin(a)];
  g.shadow([at[0] + 12, at[1] + 1], 96, 11, 0.6);
  turned(g, look, [at[0], at[1] - 16], [[58, 0], [62, 3], [62, 16]], look.wood); turned(g, look, at, [[5, -316], [5, -200], [9, -196], [9, -190], [6, -186], [7.5, -70], [13, -62], [13, -54], [8, -48], [12, -30], [30, -22], [34, -16]]);
  for (const [k, n, color, dir] of [[-1, down, look.iris, 1], [1, up, look.petrol, -1]]) {
    const [x, y] = end(k), py = y + 168, w = 62;
    for (const q of [-w + 3, w - 3]) g.line([[x, y + 14], [x + q, py]], { stroke: look.edge, width: 2.6 }).line([[x, y + 14], [x + q, py]], { stroke: shade(look.brass, 0.4), width: 1.2 });
    // which way these cells answer, cut into the brass tag
    g.line([[x, y], [x, y + 18]], { stroke: look.edge, thick: 2 }); g.circle([x, y + 31], 16, { fill: g.linear([x - 14, y + 15], [x + 12, y + 46], [[0, shade(look.brass, 0.55)], [0.5, look.brass], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.3 });
    g.line([[[x, y + 31 - 9 * dir], [x, y + 31 + 8 * dir]], [[x - 6, y + 31 + 2 * dir], [x, y + 31 + 9 * dir], [x + 6, y + 31 + 2 * dir]]], { stroke: look.edge, thick: 2.8, cap: "round", join: "round" });
    heap(g, look, [x, py], n, color);
    g.poly([[x - w, py - 1], [x + w, py - 1], ...range(13, (i) => { const u = 1 - (2 * i) / 12; return [x + w * u, py + 4 + 11 * Math.sqrt(Math.max(0, 1 - u * u))]; })], { fill: g.linear([x - w, 0], [x + w, 0], [[0, shade(look.brass, -0.2)], [0.25, shade(look.brass, 0.6)], [0.5, look.brass], [1, shade(look.brass, -0.45)]]), stroke: look.edge, width: 1.3 });
  }
  const n = [Math.sin(-a), Math.cos(a)], beam = [[-1, 3.4], [-0.5, 7], [0, 11], [0.5, 7], [1, 3.4]], side = (s) => beam.map(([k, h]) => [end(k)[0] - n[0] * h * s, end(k)[1] - n[1] * h * s]);
  g.poly([...side(1), ...side(-1).reverse()], { fill: g.linear([pin[0], pin[1] - 11], [pin[0], pin[1] + 11], [[0, shade(look.brass, 0.6)], [0.4, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.3 });
  for (const k of [-1, 1]) g.circle(end(k), 5, { fill: shade(look.brass, 0.3), stroke: look.edge, width: 1.1 });
  g.circle(pin, 8.5, { fill: g.radial(pin, 9, [[0, shade(look.brass, 0.7)], [1, shade(look.brass, -0.3)]], [pin[0] - 3, pin[1] - 3]), stroke: look.edge, width: 1.2 });
}
const PILE = [5, 4, 3, 2].flatMap((n, row) => range(n, (i) => [(i - (n - 1) / 2) * 21, -11.4 - row * 18.2])), ORDER = [2, 1, 3, 0, 4, 6, 7, 5, 8, 10, 9, 11, 12, 13];
function heap(g, look, [x, y], n, color) {
  for (let i = 0; i < 14; i++) { const q = clamp(n - i); if (q <= 0) continue; const [u, v] = PILE[ORDER[i]], d = 1 - q, c = [x + u + 16 * d * spread(i, 2), y + v - 210 * d * d]; g.circle(c, 10.4, { alpha: clamp(q * 3), fill: g.radial(c, 11, [[0, shade(color, 0.75)], [0.35, shade(color, 0.12)], [0.8, shade(color, -0.2)], [1, shade(color, -0.42)]], polar(5, -2.3, c)), stroke: look.edge, width: 1.1 }); }
}
