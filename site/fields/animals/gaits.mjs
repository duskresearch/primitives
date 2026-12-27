import { clamp, hash, lerp, mod, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { GAITS, dust, grass, zebra } from "./parts.mjs";

// She runs on the spot while the ground and a strip of paper go by. Everything repeats once per stride, so the clock can be slowed (hold) or stopped.
const NAMES = ["walk", "trot", "gallop"], RATE = 0.4, LEGS = ["back left", "back right", "front left", "front right"];
const LANDS = [[0.5, 0, 0.75, 0.25], [0.5, 0, 1, 0.5], [1, 0.12, 1.34, 0.5]]; // GAITS[...].lands, unwrapped so that marks slide the short way from gait to gait
const PAPER = 46, PEN = 122, L = 176, rowOf = (env) => (env?.tall ? 30 : 23); // the strip: its top, the pen, one stride of paper, one line of it (cm)
const split = (v) => { const i = clamp(Math.floor(v), 0, 1); return [i, v - i]; };
const blend = (v, f) => { const [i, k] = split(v); return lerp(f(i), f(i + 1), k); };
const stride = (v) => blend(v, (i) => GAITS[NAMES[i]].stride), duty = (v) => blend(v, (i) => GAITS[NAMES[i]].duty), lands = (v, j) => blend(v, (i) => LANDS[i][j]);
const gaitOf = (v) => { const [i, k] = split(v); return k < 1e-4 ? NAMES[i] : k > 0.9999 ? NAMES[i + 1] : [NAMES[i], NAMES[i + 1], k]; };
/** Turns of the stride now. hold 0 runs evenly, near 1 lingers around s.ph, 1 stands still there. */
const now = (s, t) => { const T = t * RATE, d = mod(T + 0.5, 1) - 0.5; return s.ph + 0.5 * Math.sign(d) * Math.abs(2 * d) ** (1 / Math.max(1e-4, 1 - s.hold)); };
/** How firmly foot j is on the ground, 0 to 1, with a very short ramp so that red never pops. */
const press = (v, j, ph) => blend(v, (i) => { const u = mod(ph - LANDS[i][j], 1), d = GAITS[NAMES[i]].duty; return u < d ? Math.min(1, u / 0.012, (d - u) / 0.02) : 0; });
/** The parts of a stride with at least one hoof down. */
const touching = (i) => { const d = GAITS[NAMES[i]].duty, S = LANDS[i].map((l) => mod(l, 1)).sort((a, b) => a - b), out = []; for (const a of S) { const z = out.at(-1); if (z && a <= z[1] + 0.02) z[1] = Math.max(z[1], a + d); else out.push([a, a + d]); } return out; };
const airOf = (i) => 1 - touching(i).reduce((s, [a, b]) => s + b - a, 0);

function runs(g, look, v, ph, y, o = {}) {
  const S = stride(v), [x0, , x1] = o.view, m0 = Math.floor(x0 / S + ph) - 1, m1 = Math.ceil(x1 / S + ph) + 1, at = o.x ?? 0;
  for (let m = m0; m <= m1; m++) for (let i = 0; i < 3; i++) { const x = (m + (i + 0.55 * hash(i, 4)) / 3 - ph) * S; const near = smooth((205 - Math.abs(x)) / 60) * smooth(((o.reach ?? 1e5) - x) / 40); if (near > 0.02) grass(g, look, [x, y - 1 + 5 * hash(i, 9)], { size: (11 + 13 * hash(i, 7)) * near, seed: i, n: 6 }); }
  const air = 1 - Math.min(1, range(4, (j) => press(v, j, ph)).reduce((a, b) => a + b, 0));
  g.shadow([at + 2, y + 3], 104 - 14 * air, 7, 0.5 - 0.2 * air);
  const d = duty(v), k = clamp(v); // dust hangs behind her legs, where each hoof struck
  if (k > 0) for (let j = 0; j < 4; j++) { const since = mod(ph - lands(v, j), 1); dust(g, look, [at + (j < 2 ? -53 : 42) + (j % 2 ? 0 : 4) + (S * d) / 2 - since * S - 7, y + 2], since / 0.42, { size: 30 * k, seed: j }); }
  const z = zebra(g, look, { at: [at, y], gait: gaitOf(v), phase: ph, seed: o.seed ?? 3 });
  z.pose.legs.forEach((leg, j) => {
    const p = press(v, j, ph), c = z.feet[j].at, toe = leg.toe.map(z.to);
    if (p > 0) { g.ellipse([c[0], y + (j % 2 ? 1.5 : -2)], 13 * p, 3 * p, { fill: look.carmine, alpha: 0.9 }); g.poly(toe, { fill: look.carmine, alpha: p, stroke: look.edge, width: 1 }); }
  });
  return z;
}

function strip(g, look, s, ph, env) {
  const [vx0, , vx1] = env.view, x0 = vx0 - 20, x1 = vx1 + 20, ROW = rowOf(env), top = PAPER + (1 - s.paper) * 330, H = ROW * 4 + 26, y = (j) => top + 13 + ROW * (j + 0.5), X = (u) => PEN + (u - ph) * L, d = duty(s.gait);
  g.rect(x0, top + 5, x1 - x0, H, { fill: look.shadow, alpha: 0.28 });
  g.rect(x0, top, x1 - x0, H, { fill: g.linear([0, top], [0, top + H], [[0, shade(look.bone, 0.25)], [1, shade(look.bone, -0.05)]]), stroke: look.edge, width: 1.3 });
  const holes = []; for (let i = Math.floor((x0 - PEN) / L * 10 + ph * 10); i <= Math.ceil((x1 - PEN) / L * 10 + ph * 10); i++) holes.push(X((i + 0.5) / 10));
  for (const h of holes) for (const e of [top + 6.2, top + H - 6.2]) g.rect(h - 3, e - 2.2, 6, 4.4, { r: 1.6, fill: mix(look.ground, look.shadow, 0.35), stroke: look.edge, width: 0.7 });
  g.line(range(4, (j) => [[x0, y(j)], [x1, y(j)]]), { stroke: look.tawny, width: 1, alpha: 0.55 });
  const m0 = Math.floor((x0 - PEN) / L + ph) - 2, m1 = Math.ceil((x1 - PEN) / L + ph) + 1, h = ROW * 0.6;
  for (let j = 0; j < 4; j++) for (let m = m0; m <= m1; m++) {
    const a = lands(s.gait, j) + m, xa = X(a), xb = X(a + d), cut = Math.min(xb, PEN); if (xb < x0 || xa > x1) continue;
    const bar = (p, q, o) => q - p > 0.2 && g.rect(p, y(j) - h / 2, q - p, h, { r: Math.min(3.5, (q - p) / 2), ...o });
    if (s.all > 0) bar(Math.max(xa, PEN), xb, { fill: mix(look.bone, look.tawny, 0.45), alpha: s.all });
    bar(xa, cut, { fill: look.carmine, stroke: look.edge, width: 1 });
  }
  g.line([[PEN, top - 7], [PEN, top + H + 5]], { stroke: look.coal, thick: 1.8 });
  g.poly([[PEN - 5.5, top - 14], [PEN + 5.5, top - 14], [PEN, top - 1]], { fill: look.coal });
  for (let j = 0; j < 4; j++) { const p = press(s.gait, j, ph); g.circle([PEN, y(j)], 2.6 + 2.4 * p, { fill: mix(look.coal, look.carmine, p), stroke: look.edge, width: 1 }); if (s.names > 0) g.label(LEGS[j], [PEN + 11, y(j)], { size: 14, anchor: "start", color: look.soft, alpha: s.names * (1 - s.all) }); }
}

/** The ground itself, painted: red where a hoof held her up, pale where she passed over without touching. One stride is measured on it. */
function track(g, look, i, ph, y, s, view) {
  const S = GAITS[NAMES[i]].stride, k = s.tiers, [x0, , x1] = view, X = (u) => (u - ph) * S, m0 = Math.floor(x0 / S + ph) - 1, m1 = Math.ceil(x1 / S + ph) + 1, reach = lerp(x0 - 10, x1 + 10, k), T = touching(i);
  if (reach <= x0) return;
  g.with({ clip: [[x0, y - 2], [reach, y - 2], [reach, y + 60], [x0, y + 60]] }, () => {
    g.rect(x0 - 5, y, x1 - x0 + 10, 11, { fill: look.bone, stroke: look.edge, width: 1.2 });
    for (let m = m0; m <= m1; m++) for (const [a, b] of T) g.rect(X(a + m), y, X(b + m) - X(a + m) + (airOf(i) < 0.01 ? 1 : 0), 11, { fill: look.carmine });
    g.line([[x0, y], [x1, y]], { stroke: look.edge, width: 1.2 }).line([[x0, y + 11], [x1, y + 11]], { stroke: look.edge, width: 1.2 });
    const o = i === 2 ? 0.355 : 0; // the measure runs from the middle of one flight to the next
    for (let m = m0; m <= m1; m++) { const a = X(m - o * 0.41), b = a + S; if (s.air < 1) g.line([[a, y + 15], [a, y + 31]], { stroke: look.ink, width: 1.4, alpha: 1 - s.air }); const seen = smooth(1.35 - Math.abs(a + b) / 2 / Math.max(S, 230)) * phase(k, 0.6, 1) * (1 - s.air); if (seen > 0) { g.arrow([a + 4, y + 23], [b - 4, y + 23], { stroke: look.ink, width: 1.1, head: 6, both: true, alpha: seen }); g.label(`${(S / 100).toFixed(1)} m`, [(a + b) / 2, y + 38], { size: 16, color: look.ink, alpha: seen }); } }
  });
  if (k < 1) g.line([[reach, y], [reach, y + 11]], { stroke: look.edge, width: 1.4 });
}

export default {
  ask: "Why does an animal change the order of its feet when it runs?",
  live: true, still: 0,
  opening: { gait: 0, ph: 0.3, hold: 0, paper: 1, names: 1, all: 0, tiers: 0, sun: 0, air: 0, lift: 0 },
  frame: [-190, -205, 380, 375], tall: [-150, -215, 310, 390],
  title: { set: { gait: 1, ph: 0.12, names: 0, sun: 1 }, room: [0, 0.03, 1, 1], frame: [-450, -214, 640, 420], tall: [-104, -178, 232, 372], tallRoom: [0, 0.33, 1, 1], at: "tl" },
  beats: [
    { say: "A zebra walks by. Each hoof turns red while it is on the ground.", at: "bl", set: { paper: 0, ph: 0.2 }, frame: [-95, -92, 200, 100], tall: [-80, -200, 156, 236] },
    { say: "Give each leg a line of its own. While the hoof is down, the pen draws. When it lifts, the pen stops.", at: "r", set: { ph: 0.42 }, frame: [-185, -205, 395, 372], tall: [-98, -265, 288, 468] },
    { say: "A walk goes back, front, back, front, evenly spaced. The marks overlap, so two or three hooves are always holding her up.", at: "bl", set: { ph: 0.3 }, frame: [-128, -80, 350, 254], tall: [-60, -255, 250, 455] },
    { say: "At a trot the legs work in pairs, corner to corner. Four beats become two, and between them all four hooves are in the air.", at: "l", set: { gait: 1, ph: 0.44 }, frame: [-195, -205, 400, 372], tall: [-98, -265, 288, 468] },
    { say: "At a gallop the marks bunch together. Back, back, front, front. Then comes a long gap with nothing in it.", at: "l", set: { gait: 2, ph: 0.62 }, frame: [-205, -205, 410, 372], tall: [-98, -265, 288, 468] },
    { say: "In that gap she is flying.", size: "l", at: "tl", set: { gait: 2, ph: 0.855, hold: 0.82, paper: 0 }, frame: [-112, -172, 250, 190], tall: [-88, -262, 172, 292] },
    { say: "One stride of each, to the same scale. Red ground is where a hoof was down. Pale ground is where she flew. A trot has two short flights, and a gallop has one long one.", at: "l", set: { gait: 2, ph: 0.05, paper: 0, tiers: 1 }, frame: [-250, -755, 560, 800], tall: [-190, -700, 420, 770] },
    { say: "A walking stride is only as long as her legs can reach. To go farther she has to fly. Landing her feet close together leaves time for one long flight, and at full speed that is easier on her legs.", at: "tl", set: { gait: 2, ph: 0.855, hold: 0.82, paper: 0, tiers: 1, air: 1, lift: 1 }, frame: [-150, -190, 300, 225], tall: [-114, -290, 264, 350] },
  ],
  play: { say: "Pull the paper until all four hooves are off the ground. Then try it in the other gaits. One of them can't do it.", at: "l", set: { gait: 2, ph: 0.45, hold: 1, all: 1, paper: 1, tiers: 0, air: 0, lift: 0 }, frame: [-195, -205, 390, 372], tall: [-112, -200, 262, 400] },
  handles: [{ key: "ph", min: 0.1, max: 1.3, from: 9, keeps: true, label: "How far through the stride", value: (s) => { const n = range(4, (j) => press(s.gait, j, s.ph) > 0.01).filter(Boolean).length; return `${["Walk", "Trot", "Gallop"][Math.round(s.gait)]}: ${n ? `${n} ${n > 1 ? "hooves" : "hoof"} on the ground` : "all four hooves in the air"}`; }, at: (s, env) => [gripAt(s.ph), PAPER + 13 + rowOf(env) * 2] }],
  choices: true, buttons: [{ name: "walk", label: "Walk", from: 9, lasts: 0.9, set: { gait: 0 } }, { name: "trot", label: "Trot", from: 9, lasts: 0.9, set: { gait: 1 } }, { name: "gallop", label: "Gallop", from: 9, lasts: 0.9, set: { gait: 2 } }],
  thumb: 0, strip: [2, 4, 5, 7],
  draw(g, s, env) {
    const { look } = env, ph = now(s, env.t ?? 0), v = env.view;
    if (s.sun > 0) g.circle([12, -78 + (1 - s.sun) * 420], 118, { fill: mix(look.ground, look.bone, 0.55) });
    if (s.tiers > 0) [0, 1].forEach((i) => { const y = -500 + 250 * i - 420 * s.lift, x = lerp(v[0] - 220 - 140 * i, 0, phase(s.tiers, 0.1 * i, 0.9 + 0.1 * i)); track(g, look, i, ph, y, s, v); runs(g, look, i, ph, y, { view: v, reach: lerp(v[0] - 50, v[2] + 50, s.tiers), x, seed: 11 + i * 6 }); });
    if (s.tiers > 0) track(g, look, 2, ph, 0, s, v);
    runs(g, look, s.gait, ph, 0, { view: v });
    if (s.air > 0) { const w = airOf(2) * GAITS.gallop.stride * s.air; const mid = (0.855 - ph) * GAITS.gallop.stride, near = smooth((95 - Math.abs(mid)) / 50); g.arrow([mid - w / 2, 24], [mid + w / 2, 24], { stroke: look.coal, width: 1.5, head: 8, both: true, alpha: near }); g.label(`${((airOf(2) * GAITS.gallop.stride) / 100).toFixed(1)} m in the air`, [mid, 40], { size: 16, color: look.ink, alpha: smooth(s.air * 2 - 1) * near }); }
    if (s.paper > 0) strip(g, look, s, ph, env);
    if (env.hands) { const x = gripAt(s.ph), y = PAPER + 13 + rowOf(env) * 2 + (1 - s.paper) * 330; g.circle([x, y], 9.5, { fill: look.honey, stroke: look.edge, width: 1.3 }); }
  },
  notes: {
    answer: "To go faster a zebra needs longer strides than her legs can reach, so she spends part of each stride in the air. A walk spaces its footfalls evenly and leaves no gap. A trot pairs them and makes two short flights. A gallop bunches all four together, which leaves time for one long flight.",
    meet: [
      ["Horse racing", "What sounds like three or four quick beats and a pause is one stride of a gallop. The pause is the moment in the air."],
      ["A horse caught in the air", "In 1878 Eadweard Muybridge lined a California track with cameras to photograph a galloping horse. The pictures settled an old argument about whether all four hooves leave the ground."],
      ["Your own legs", "You use two gaits most of the time. In a walk one foot is always down. In a run there is a moment when neither is."],
      ["Camels and giraffes", "They walk with both legs of one side moving almost together, which makes riders sway from side to side."],
    ],
    number: ["4", "Beats in one stride of a gallop, close together, and then a silence while the animal is in the air."],
    wrong: ["A galloping horse flies with its legs stretched out in front and behind.", "Painters drew it that way until the photographs of 1878. It leaves the ground when its legs are gathered under its body. Stretched out, it still has a hoof on the ground."],
    about: { name: "Gait", wiki: "https://en.wikipedia.org/wiki/Gait" }, see: ["music/meter", "music/polyrhythm", "animals/wingbeat", "animals/swimming"],
  },
};
const gripAt = (ph) => 110 - (ph - 0.1) * L;
