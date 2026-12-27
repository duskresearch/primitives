// The Animals page: one zebra herd, one evening, one night and the morning after. A red bird rides with one mare, so you can find her in every scene. At the end it sits on her foal.
// 1 unit is 1 cm. Every hoof that is on the ground moves back exactly as fast as the ground does. The page is a long picture that runs to the right,
// and in the morning the camera climbs, so the herd's side view lies down and becomes its shadow. Then it comes back down, right into the grass.
import { P, TAU, add, clamp, dist, hash, hit, lerp, mod, polar, rad, range, smooth, spread, through, unlerp } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { GAITS, beeEater, dust, fish, foot, grass, lionFace, mark, pose, rings, runner, skin, zebra } from "./parts.mjs";

const PACE = 0.55, STRIDE = GAITS.gallop.stride; // strides a second (slowed about four times so the feet can be seen), and cm covered by each
const WATER = 26, SWIM = WATER + 118, X = 2860, MARE_AT_RIVER = 1560, B = X + 1200; // the water line, how deep they swim, where the herd spends the night, and where the web hangs

// ---- The herd in the morning, worked out one step at a time. Each zebra keeps its distance from the ones beside it, keeps up with them,
// turns as they turn, and moves away from a lioness who comes too close. Nothing tells the herd to open or close.
const GUARD = [165, 222], HOME = (() => { const out = [[0, 0]]; for (let j = -5; j <= 5; j++) for (let i = -7; i <= 7; i++) { const k = (j + 6) * 17 + i + 8, x = i * 330 + (j % 2 ? 165 : 0) + spread(k, 1) * 50, y = j * 222 + spread(k, 2) * 34; if ((i || j) && (x / 2350) ** 2 + (y / 1230) ** 2 < 1) out.push([x, y]); } return out; })();
const LION = through([[-2500, -560], [-1500, -430], [-620, -330], [-300, -300], [-420, -330], [-1000, -430], [-1800, -560]], 8), lionAt = (u) => { const q = clamp(u) * (LION.length - 1), i = Math.min(LION.length - 2, Math.floor(q)); return P(LION[i], LION[i + 1], q - i); };
const STEPS = 110, CHASE = (() => {
  const n = HOME.length, p = HOME.map((h) => [...h]), v = HOME.map(() => [0, 0]), out = [];
  for (let s = -30; s <= STEPS; s++) {
    const L = lionAt(s / STEPS), F = p.map((a, i) => {
      let fx = (HOME[i][0] - a[0]) * 0.012, fy = (HOME[i][1] - a[1]) * 0.012, ax = 0, ay = 0, m = 0;
      for (let j = 0; j < n; j++) { if (j === i) continue; const dx = (a[0] - p[j][0]) * 0.72, dy = a[1] - p[j][1], d = Math.hypot(dx, dy); if (d < 215) { const k = (0.085 * (215 - d)) / (d || 1); fx += dx * k; fy += dy * k; } if (d < 420) { ax += v[j][0]; ay += v[j][1]; m++; } }
      if (m) { fx += (ax / m - v[i][0]) * 0.3; fy += (ay / m - v[i][1]) * 0.3; }
      const dx = a[0] - L[0], dy = a[1] - L[1], d = Math.hypot(dx * 0.8, dy); if (d < 640) { const k = (0.075 * (640 - d)) / (d || 1); fx += dx * k * 0.6; fy += dy * k; }
      return [fx, fy];
    });
    for (let i = 0; i < n; i++) { v[i] = [(v[i][0] + F[i][0]) * 0.72, (v[i][1] + F[i][1]) * 0.72]; p[i] = add(p[i], v[i]); }
    if (s >= 0) out.push(p.map((q, i) => [q[0], q[1], clamp((Math.atan2(v[i][1], 46) * 180) / Math.PI, -34, 34)]));
  }
  return out;
})();
const herdAt = (i, u) => { const q = clamp(u) * STEPS, k = Math.min(STEPS - 1, Math.floor(q)), a = CHASE[k][i], b = CHASE[k + 1][i], f = q - k; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; };

export default {
  flow: true, live: true, still: 1.52, thumb: 0, strip: [1, 5, 7, 10],
  ask: "A herd is many animals with one problem: how to eat without being eaten.",
  opening: { b: 0, gap: 460, beats: 0, listen: 0, eyes: 0, dawn: 0, rise: 0, u: 0, graze: 0, web: 0 },
  frame: [-150, -215, 330, 240], tall: [-150, -240, 320, 330],
  title: { set: {}, frame: [-142, -222, 300, 236], tall: [-137, -318, 292, 336], room: [0.12, 0.06, 1, 0.84], at: "bl" },
  stops: [
    { stop: "Moving", say: "A gallop is four beats and a flight. Red marks each hoof on the ground. Once in every stride there are none, and her legs are folded under her.", go: 0, set: { b: 1, gap: 268, beats: 1 }, frame: [-470, -205, 960, 235], tall: [-160, -212, 410, 330], room: [0, 0.34, 1, 0.98], at: "tl" },
    { say: "Running hooves stir up insects, and a bee-eater comes along to catch them. Its wings push down wide open, then come up half folded.", set: { b: 2, gap: 345 }, frame: [-172, -220, 142, 90], tall: [-100, -222, 88, 104], at: "l" },
    { say: "In the river the same four legs become paddles. The crocodile tucks its legs away and pushes with its tail.", set: { b: 3 }, frame: [1130, -150, 900, 470], tall: [1340, -150, 430, 500], at: "tl" },
    { stop: "Sensing", say: "At night she listens. Each ear turns on its own, so one can search ahead while the other searches behind.", go: 1, set: { b: 4, listen: 1 }, frame: [X - 34, -240, 206, 152], tall: [X + 26, -250, 150, 170], room: [0.24, 0.04, 1, 1], at: "tl", flood: "night" },
    { say: "What she heard is a lioness. A mirror at the back of each eye sends the moonlight through again, so the cat gets a second chance to see it. That is the shine in her eyes.", set: { b: 5, listen: 1, eyes: 1 }, frame: [X - 170, -330, 880, 470], tall: [X + 290, -300, 420, 460], at: "tl", flood: "night" },
    { stop: "Together", say: "One bolts, and they all bolt. Each zebra keeps close to its neighbors, keeps from bumping them, and turns when they turn.", go: 2, set: { b: 6, dawn: 1 }, frame: [X - 300, -350, 700, 420], tall: [X - 170, -330, 380, 420], at: "tl" },
    { say: "No one leads them all. The herd opens around the lioness and closes behind her.", set: { b: 7, dawn: 1, rise: 1, u: 0.5 }, frame: [X - 1080, -30, 1500, 960], tall: [X - 560, -500, 860, 1300], at: "l" },
    { say: "To catch one she has to pick one and stay with it. Among so many running bodies it is easy to lose.", set: { b: 8, dawn: 1, rise: 1, u: 0.86 }, frame: [X - 1960, -1160, 3900, 2400], tall: [X - 1440, -1400, 2050, 2700], at: "bl" },
    { say: "She gives up. The heads go back down to the grass, and one stays up to watch. Quick feet, sharp ears and a hundred neighbors are how a zebra eats without being eaten.", set: { b: 9, dawn: 1, u: 1, graze: 1 }, frame: [X - 330, -330, 660, 390], tall: [X - 84, -290, 322, 410], at: "tl" },
    { stop: "Building", say: "The herd walks on past animals that make what they need out of their own bodies. A spider spins a net. A caterpillar grows a hard case, and inside it rebuilds itself as a butterfly.", go: 3, set: { b: 10, dawn: 1, u: 1, graze: 1, web: 1 }, frame: [B - 182, -96, 262, 100], tall: [B - 70, -166, 142, 172], room: [0, 0, 1, 0.6], at: "bl" },
  ],
  draw(g, s, env) {
    const { look, view: V, t } = env, ph = t * PACE, sees = (x0, x1) => V[2] > x0 && V[0] < x1, past = (1 - smooth(s.dawn * 2.2)) * (1 - smooth(s.eyes)), dark = 1 - smooth((s.dawn - 0.12) / 0.7);
    // ---- the hour: gold, then ember, then night, and gold again at dawn
    const late = (k) => mix(look.ground, k, dark), sky = [[0, look.ground], [0.3, late(mix(look.ground, look.ember, 0.6))], [0.55, late(mix(look.ember, look.night, 0.62))], [1, s.dawn > 0 ? mix(late(look.night), look.ember, 0.75 * Math.sin(Math.PI * clamp(s.dawn)) ** 2) : look.night]];
    if (V[2] > 2110 || s.dawn > 0) g.flood(g.linear([2110 - 1500 * s.eyes * dark, 0], [2620 - 1500 * s.eyes * dark, 0], sky));
    const out = { zoom: env.tall ? 2.3 : 3 }; // the mare's back, wherever she is now, and how far the last move closes in
    if (past > 0) g.with({ alpha: past }, () => {
      if (sees(-1500, 1060)) evening(g, look, s, ph, out);
      if (sees(740, 2760)) river(g, look, t, ph, out);
    });
    if (V[2] > 2700) { moon(g, look, s, dark); thorn(g, look, s, dark); if (dark > 0 && s.listen > 0) rings(g, look, [X + 560, -90], { t: t * 0.35, gap: 46, reach: 500, fade: 0.3, color: look.honey, strength: 0.9 * dark * s.listen, width: 2.4, from: Math.PI * 0.87, to: Math.PI * 1.15 }); if (s.web > 0) passing(g, look, s, env, out); herd(g, look, s, env, ph, dark, out); if (s.web > 0) web(g, look, s, t); }
    if (dark > 0 && s.eyes > 0) hunter(g, look, s, t, dark);
    bird(g, look, s, t, out);
  },
};

/** Sunset: five zebras in a line, each a fifth of a stride behind the next. */
function evening(g, look, s, ph, out) {
  g.circle([22, -104], 104, { fill: look.ember });
  const slide = ph * STRIDE, tufts = (list, near) => { for (const i of list) { const x = mod(hash(i, 31) * 2300 - slide, 2300) - 1350, fade = Math.min(1, (x + 1350) / 200, (900 - x) / 120) * (s.b < 1 ? clamp((x + 60 + 900 * s.b) / 60) : 1); if (fade > 0.05) grass(g, look, [x, near ? 18 + 22 * hash(i, 32) : -4 - 12 * hash(i, 32)], { size: (near ? 26 : 15) * (0.7 + 0.6 * hash(i, 33)) * fade, seed: i, sway: -4 }); } };
  tufts(range(15), false);
  for (const k of [-2, -1, 1, 2, 0]) {
    const x = k * s.gap, f = mod(ph + k / 5 + 0.02, 1), up = pose("zebra", { gait: "gallop", phase: f }), off = Math.min(1, ...range(4, (j) => (up.legs[j].f.down ? 0 : 1)));
    g.shadow([x - 4, 3], 96, 6, 0.42 - 0.14 * off);
    for (let j = 0; j < 4; j++) { const q = foot("gallop", j, f), G = GAITS.gallop, land = up.feet[j].at[0] - q.x + (STRIDE * G.duty) / 2 - STRIDE * q.since, a = q.down ? 1 : Math.max(0, 1 - (q.since - G.duty) / 0.3) * 0.55, y = j % 2 ? 2 : -1.5; dust(g, look, [x + land, y], q.since / 0.8, { size: 26, seed: j + k * 4 }); if (s.beats > 0 && a > 0) g.ellipse([x + (q.down ? up.feet[j].at[0] + 1 : land), y], (q.down ? 17 : 11) * s.beats, (q.down ? 4.4 : 2.6) * s.beats, { fill: look.carmine, alpha: a }); }
    const z = zebra(g, look, { at: [x, 0], pose: up, seed: k + 2, ears: [-28 - 6 * Math.sin(ph * TAU), -34] }); if (!k) out.run = z;
  }
  tufts(range(9, (i) => i + 40), true);
}

/** The river, cut open. */
function river(g, look, t, ph, out) {
  const L = [[700, 0], [960, 0], [1010, 12], [1070, 90], [1150, 230], [1260, 318], [1420, 336]], R = [[1840, 330], [1990, 300], [2080, 190], [2150, 70], [2210, 14], [2270, 0], [2760, 0]], bed = through([...L, ...R], 8), soil = shade(mix(look.tawny, look.ground, 0.25), -0.04), wave = (x) => WATER + 1.6 * Math.sin(x * 0.045 + t * 1.3) + 1.1 * Math.sin(x * 0.083 - t * 0.9), surf = range(121, (i) => { const x = lerp(1000, 2220, i / 120); return [x, wave(x)]; }), water = [...surf, ...bed.filter((q) => q[1] > WATER - 4).reverse()];
  g.circle([1790, WATER + 6], 168, { fill: look.ember });
  // far bank reeds, then earth and water
  for (let i = 0; i < 18; i++) { const l = i % 2, x = l ? 2196 + 170 * hash(i, 3) : 980 - 190 * hash(i, 3); grass(g, look, [x, 1], { size: 34 + 38 * hash(i, 4), seed: i, sway: 4 * Math.sin(t * 0.8 + i) }); }
  const deep = mix(look.river, look.night, 0.72); g.poly(water, { fill: g.linear([0, WATER], [0, 330], [[0, look.river], [0.45, mix(look.river, look.night, 0.32)], [1, deep]]) });
  g.with({ clip: water }, () => { // the sun's path on the water, and light falling through it
    for (let i = 0; i < 9; i++) { const x = 1230 + i * 104, a = 0.05 + 0.05 * Math.sin(t * 0.5 + i * 1.9); g.poly([[x, WATER], [x + 46, WATER], [x - 60, 340], [x - 150, 340]], { fill: g.linear([0, WATER], [0, 300], [[0, alpha(look.bone, a * 1.7)], [1, alpha(look.bone, 0)]]) }); }
    for (let i = 0; i < 9; i++) fish(g, look, { view: "side", flip: true, at: [mod(1120 + i * 131 - t * (9 + 5 * hash(i, 8)), 1000) + 1130, 178 + 96 * hash(i, 9)], size: 38 + 26 * hash(i, 10), phase: t * 0.9 + i * 0.37, dim: 0.42, into: deep });
  });
  const swimmers = [[1268, -10, 0.3, 5, 0.16], [1880, -12, 0.62, 6, 0.16], [MARE_AT_RIVER, 0, 0, 2, 0], [1210 - 90, 6, 0.8, 7, 0]].map(([x, y, p, seed, dim]) => ({ x, y, seed, dim, p }));
  for (const w of swimmers) { const z = zebra(g, look, { at: [w.x, SWIM + w.y + 1.5 * Math.sin(t * 1.4 + w.p * 9)], gait: "swim", phase: ph * 1.15 + w.p, seed: w.seed, dim: w.dim, into: look.ground, ears: [-10, -20], size: w.seed === 7 ? 0.8 : 1 }); w.z = z; if (w.x === MARE_AT_RIVER) out.swim = z; }
  g.poly(water, { fill: g.linear([0, WATER], [0, 250], [[0, alpha(look.river, 0.42)], [1, alpha(deep, 0.6)]]) });
  g.with({ clip: water }, () => crocodile(g, look, [1720 - 14 * Math.sin(t * 0.21), 254], t));
  // bubbles from the feet, and rings where the necks come through
  for (const w of swimmers) for (const [j, f] of w.z.feet.entries()) for (let k = 0; k < 3; k++) { const a = mod(t * 0.5 + hash(j * 3 + k, w.seed), 1); g.circle([f.at[0] - 8 - a * 24 + 3 * spread(k, j), lerp(f.at[1], WATER + 6, a * 0.7)], 1.3 + 1.7 * hash(k, j + 5), { stroke: look.bone, width: 0.9, alpha: 0.55 * Math.sin(Math.PI * a) }); }
  g.line(surf, { stroke: mix(look.bone, look.ground, 0.25), width: 2.2 });
  for (const w of swimmers) { const n = w.z.to(w.z.pose.neck.at(0.3, 0.6)); for (let k = 0; k < 3; k++) { const r = 24 + k * 17 + 5 * Math.sin(t * 1.6 + k); g.line([through([[n[0] + r * 0.6, wave(n[0]) + 1 + k * 2.4], [n[0] - r * 0.4, wave(n[0]) + 3.4 + k * 2.6], [n[0] - r * 2.4, wave(n[0]) + 2 + k * 3]], 6)], { stroke: look.bone, width: 1.5, alpha: 0.75 - 0.2 * k }); } }
  for (const [x, d, seed, o] of [[2500, 0.55, 12, { gait: "stand" }], [2312, 0.1, 9, { gait: "walk", phase: 0.12, neck: 12 }]]) zebra(g, look, { at: [x, 1], seed, dim: d, into: look.night, sway: t * 0.7 + seed, ears: [-20, 10], ...o });
  const under = [...bed, [2760, 700], [700, 700]]; g.poly(under, { fill: g.linear([740, 0], [2720, 0], [[0, alpha(soil, 0)], [0.12, soil], [0.7, soil], [0.86, alpha(mix(soil, look.night, 0.6), 0.9)], [1, alpha(look.night, 0)]]) });
  g.with({ clip: under }, () => { for (let i = 0; i < 90; i++) { const x = 960 + 1300 * hash(i, 21), y = 20 + 520 * hash(i, 22); g.ellipse([x, y], 3 + 9 * hash(i, 23), 2 + 4 * hash(i, 23), { fill: shade(soil, i % 3 ? -0.16 : 0.16), alpha: 0.7 }, spread(i, 24)); } });
  g.line(bed.filter((q) => q[0] > 940 && q[0] < 2290), { stroke: look.edge, width: 1.3 });
}
/** A Nile crocodile, four meters long, seen from the side and facing left. Its legs are tucked back. */
function crocodile(g, look, at, t) {
  const c = mix(look.river, look.coal, 0.5), hi = mix(c, look.bone, 0.2), O = { stroke: look.edge, width: 1.3 }, sweep = Math.cos(t * 1.5);
  g.with({ at, scale: 0.98 }, () => {
    const spine = through([[-196, 6], [-168, 2], [-128, -4], [-70, -4], [0, 0], [70, 2], [130 - 4 * sweep, 0], [184 - 14 * sweep, -8 + 3 * sweep]], 8), up = [[0, 4], [0.1, 5], [0.17, 8], [0.24, 15], [0.32, 14], [0.5, 23], [0.66, 19], [0.8, 11], [0.92, 6], [1, 0.6]], dn = [[0, 3], [0.1, 6], [0.2, 9], [0.32, 14], [0.5, 25], [0.66, 19], [0.8, 11], [0.92, 6], [1, 0.6]], at2 = (K, u) => { let i = 1; while (i < K.length - 1 && u > K[i][0]) i++; return lerp(K[i - 1][1], K[i][1], smooth(unlerp(K[i - 1][0], K[i][0], u))); }, S = skin(spine, (u) => [at2(up, u), at2(dn, u)]);
    for (const [u, k] of [[0.36, 1], [0.63, 1]]) { const a = S.at(u, 0.7); g.poly(skin(through([a, add(a, [22, 12]), add(a, [44, 7]), add(a, [56, 11])], 5), (v) => lerp(7, 3.4, v)).outline, { fill: shade(c, -0.14), ...O }); }
    g.poly(range(30, (i) => { const u = 0.29 + i * 0.0235, h = 3.2 + 3.4 * Math.sin(Math.PI * clamp((u - 0.25) / 0.8)); return [S.at(u - 0.011, -0.96), add(S.at(u + 0.004, -1), [2, -h]), S.at(u + 0.012, -0.96)]; }), { fill: c, ...O });
    g.poly(S.outline, { fill: c, ...O }); g.with({ clip: S.outline }, () => { g.poly([...S.right.slice(8), ...range(S.left.length - 8, (i) => S.at(1 - (i / (S.left.length - 9)) * (1 - 8 / (S.left.length - 1)), 0.45))], { fill: hi, alpha: 0.5 }); g.line(range(22, (i) => [S.at(0.3 + i * 0.03, -0.7), S.at(0.3 + i * 0.03, 0.4)]), { stroke: look.edge, width: 1, alpha: 0.4 }); });
    g.line(through([S.at(0.005, 0.2), S.at(0.06, 0.35), S.at(0.12, 0.15), S.at(0.2, 0.42)], 6), { stroke: look.edge, width: 1.3 }); g.poly(range(9, (i) => { const u = 0.02 + i * 0.017; return [S.at(u, 0.24), S.at(u + 0.004, 0.62), S.at(u + 0.008, 0.24)]; }), { fill: look.bone });
    const e = S.at(0.205, -1); g.ellipse(add(e, [0, -1]), 7, 5, { fill: c, ...O }).circle(add(e, [-1, -2]), 2.4, { fill: look.honey }).line([add(e, [-1, -4]), add(e, [-1, 0])], { stroke: look.edge, width: 1.6 }); g.ellipse(S.at(0.012, -1), 4.4, 2.6, { fill: c, ...O });
  });
}

/** The moon has the size the sun had. By morning it is low and pale, across the sky from the sun. */
const moon = (g, look, s, dark) => g.circle([X + 122, -150], 104, { fill: mix(mix(look.bone, look.honey, 0.12), look.night, 0.1 * dark), alpha: lerp(0.62, 1, dark) * (1 - smooth(s.rise * 2.5)) });
/** The thorn tree where the bird sleeps. */
function thorn(g, look, s, dark) {
  const gone = smooth((s.dawn - 0.3) / 0.6); if (gone >= 1) return; const c = mix(look.night, look.coal, 0.62), limb = (pts, w) => mark(through(pts, 8), (u) => w * (1 - 0.86 * u), 26);
  g.with({ at: [-1500 * gone, 0], alpha: 1 - gone }, () => {
    g.poly(limb([[X + 378, 6], [X + 362, -70], [X + 372, -170], [X + 350, -270], [X + 372, -380], [X + 420, -470]], 15), { fill: c });
    g.poly(through([[X + 346, 8], [X + 361, -6], [X + 362, -40], [X + 372, -40], [X + 386, -8], [X + 408, 8], [X + 376, 4]], 6, true), { fill: c });
    for (const [q, w] of [[[[X + 362, -140], [X + 300, -196], [X + 214, -204], [X + 150, -212], [X + 84, -202]], 6.4], [[[X + 206, -205], [X + 176, -228], [X + 138, -238], [X + 116, -254]], 2.6], [[[X + 268, -202], [X + 232, -240], [X + 196, -266]], 3.2], [[[X + 366, -200], [X + 430, -290], [X + 540, -350], [X + 640, -380]], 8], [[[X + 352, -262], [X + 280, -340], [X + 180, -392]], 7]]) {
      g.poly(limb(q, w), { fill: c }); const T = through(q, 8); g.poly(range(7, (i) => { const k = Math.round((0.3 + i * 0.1) * (T.length - 2)), a = T[k], d = i % 2 ? -1 : 1; return [add(a, [-1.4, 0]), add(a, [-3.4, d * 9]), add(a, [1.4, 0])]; }), { fill: c });
    }
    for (const [x, y, w] of [[X + 210, -420, 150], [X + 420, -470, 190], [X + 620, -410, 150], [X + 108, -258, 13], [X + 190, -270, 16]]) g.poly(range(3, (k) => through(range(12, (i) => polar(1, (i / 12) * TAU)).map(([a, b], i) => [x + a * w * (0.9 + 0.2 * hash(i + k * 12, 81)) + (k - 1) * w * 0.4, y + b * w * 0.2 * (0.8 + 0.4 * hash(i, 82 + k)) - (k % 2) * w * 0.12]), 4, true)), { fill: c });
  });
}

/** The same herd at night, at dawn and from above. Seen from the ground, the rows shrink toward the horizon. Seen from above, they are all one size. */
function herd(g, look, s, env, ph, dark, out) {
  const { view: V } = env, pitch = lerp(9, 90, smooth(s.rise)), sp = Math.sin(rad(pitch)), cp = Math.cos(rad(pitch)), run = smooth((s.dawn - 0.35) / 0.4), low = 1 - smooth(s.rise * 1.25), apart = 1 - smooth((s.dawn - 0.35) / 0.55), list = [];
  for (let i = 0; i < HOME.length; i++) {
    const h = herdAt(i, s.u), q = lerp(1, 1 / (1 + Math.max(0, h[1]) / 900), low), scattered = i && apart ? apart * (h[1] > 850 && h[0] * q > 330 ? 0 : h[0] < 0 ? -1700 : 900) : 0;
    const x = X + (h[0] + scattered) * q - (i && h[1] < -60 ? 3600 * low : 0) + (h[1] > -60 && h[0] * q > 700 ? 3000 * smooth(s.web * 6) : 0), y = h[1] * q, page = [x, -y * sp]; if (page[0] < V[0] - 190 || page[0] > V[2] + 190 || page[1] < V[1] - 40 || page[1] - 200 > V[3] || (i && x < 2600 && s.dawn < 0.4)) continue;
    list.push({ i, x, y, q, dim: dark * (i ? 0.8 : 0.16) + (1 - dark) * low * clamp(h[1] / 1500, 0, 0.72), heading: h[2], b: Math.round(hash(i, 40) * 11) / 12, watch: Math.hypot(HOME[i][0] - GUARD[0], HOME[i][1] - GUARD[1]) < 90 });
  }
  list.sort((a, b) => b.y - a.y);
  // twelve moments of the stride are enough for the whole herd
  const poses = {}, gait = s.graze > 0 ? ["gallop", "graze", smooth(s.graze * 1.25)] : run >= 1 ? "gallop" : run <= 0 ? "stand" : ["stand", "gallop", run], ear = s.listen > 0 && dark > 0 ? [38 + 9 * Math.sin(env.t * 0.9), -62 + 16 * Math.sin(env.t * 0.55 + 1)] : [-28, -34];
  const of = (z) => (z.watch && s.graze > 0 ? pose("zebra", { gait: ["gallop", "stand", smooth(s.graze * 1.25)], phase: ph + z.b, sway: env.t * 0.6 }) : z.i === 0 ? pose("zebra", { gait, phase: ph, head: -6 * (1 - run), neck: -4 * (1 - run), sway: env.t * 0.7 * (1 - run) }) : (poses[z.b] ??= pose("zebra", { gait, phase: ph + z.b, head: 5 * spread(Math.round(z.b * 12), 3), neck: 7 * spread(Math.round(z.b * 12), 4) * (1 - run) })));
  const base = (z) => ({ size: z.q, at: [z.x, z.y], heading: z.heading * sp, pitch, sun: [-0.1, 1.02], pose: of(z), seed: z.i, dim: z.dim, into: dark > 0 ? look.night : look.ground, phase: ph + z.b, ears: ear });
  field(g, look, s, env, ph, sp, cp, 1 - dark);
  const hunt = s.rise > 0.02 ? lionAt(s.u) : null, L = hunt && { kind: "lion", at: [X + hunt[0], hunt[1]], heading: 7 * Math.sin(s.u * 6), pitch, sun: [-0.1, 1.02], phase: ph * 1.12, pose: pose("lion", { gait: s.u > 0.8 ? ["bound", "trot", smooth((s.u - 0.8) / 0.2)] : "bound", phase: ph * 1.12 }) };
  if (sp > 0.05 && dark < 1) { const all = list.flatMap((z) => runner(g, look, { ...base(z), layer: "shadow" }).rings); if (L) all.push(...runner(g, look, { ...L, layer: "shadow" }).rings); if (all.length) g.poly(all, { fill: look.shadow, alpha: 0.6 * (1 - dark) * clamp(sp * 3) }); }
  let drawn = !L; for (const z of list) { if (!drawn && L.at[1] > z.y) { runner(g, look, { ...L, layer: "body" }); drawn = true; } const r = runner(g, look, { ...base(z), layer: "body" }); if (z.i === 0) { out.herd = r; out.ground2 = [z.x, -z.y * sp]; } }
  if (!drawn) runner(g, look, { ...L, layer: "body" });
}
/** Dry grass passing under the herd. It stands up in the side view and opens into stars from above. */
function field(g, look, s, env, ph, sp, cp, on) {
  const { view: V } = env, W = 6400, n = s.rise > 0 ? 330 : 110, pale = [], deep = [], halt = smooth(s.graze * 1.25); // when the herd stops, tuft after tuft stops with it
  for (let i = 0; i < n; i++) {
    const turn = 0.15 + 0.7 * hash(i, 55), x = X + mod(hash(i, 51) * W - (s.dawn > 0.35 && halt < turn ? ph * STRIDE : 0), W) - W / 2, y = (s.rise > 0 ? spread(i, 52) * 2300 : spread(i, 52) * 560), p = [x, -y * sp]; if (p[0] < V[0] - 60 || p[0] > V[2] + 60 || p[1] < V[1] - 60 || p[1] > V[3] + 60) continue;
    const quiet = env.tall ? 0 : clamp(1 - 2.5 * Math.abs(s.b - 7)) * smooth((X - 1040 - p[0]) / 90) * smooth((p[1] - 270) / 90) * smooth((640 - p[1]) / 90), size = 22 + 26 * hash(i, 53), e = Math.min(1, (x - X + W / 2) / 300, (X + W / 2 - x) / 300) * (1 - quiet) * clamp(Math.abs(halt - turn) / 0.1) * (1 - clamp(1.6 - Math.abs(x - B) / 200) * smooth(s.web * 6)); // bare ground behind the words, and around the web
    if (e < 0.02) continue;
    if (cp > 0.1 && (i < 110 || sp < 0.2)) g.with({ at: p, scale: [1, cp] }, () => grass(g, look, [0, 0], { size: size * e, seed: i, n: 6, dim: 0.62 * (1 - on) }));
    if (sp > 0.3 && on > 0.5) (i % 3 ? pale : deep).push(...range(6, (k) => { const a = (k / 6) * TAU + hash(i, 54) * 6, d = [Math.cos(a) * size * e * sp, Math.sin(a) * size * e * sp], n = [-d[1] * 0.055, d[0] * 0.055]; return [p, [p[0] + d[0] * 0.35 + n[0], p[1] + d[1] * 0.35 + n[1]], [p[0] + d[0] * 0.8, p[1] + d[1] * 0.8], [p[0] + d[0] * 0.35 - n[0], p[1] + d[1] * 0.35 - n[1]]]; }));
  }
  g.poly(pale, { fill: look.tawny, alpha: 0.75 }).poly(deep, { fill: shade(look.tawny, -0.2), alpha: 0.75 });
}

/** The lioness in the grass, close to the reader. */
function hunter(g, look, s, t, dark) {
  const on = smooth(s.eyes * 1.4 - 0.4), at = [X + 540, -96 + 110 * (1 - on) + 260 * smooth(s.dawn * 1.6)], c = { into: look.night }, bank = (y, k) => g.poly([...through(range(17, (i) => { const u = (i - 8) / 2.4; return [X + 540 + u * 290, y + 62 * u * u + 7 * spread(i, 65)]; }), 6), [X + 1510, 3000], [X - 430, 3000]], { fill: g.linear([0, y], [0, y + 330], [[0, mix(mix(look.tawny, look.honey, 0.2), look.night, k)], [1, look.night]]) });
  g.with({ alpha: on * dark, at: [0, 60 * (1 - on)] }, () => {
    for (let i = 0; i < 15; i++) { const u = (i / 14) * 2 - 1; grass(g, look, [at[0] + u * 250 + 14 * spread(i, 61), 104 + 60 * u * u], { size: 170 + 80 * hash(i, 63) - 60 * u * u, seed: i, n: 7, sway: 5 * Math.sin(t * 0.6 + i), ...c, dim: 0.8 }); }
    lionFace(g, look, { at, size: 6.6, shine: 0.75 + 0.25 * Math.sin(t * 0.8) ** 2, dim: 0.46, into: look.night, pupil: 0.8, lids: Math.min(1, Math.abs(mod(t, 5.3) - 2.6) * 9) });
    bank(92, 0.76);
    for (let i = 0; i < 17; i++) { const u = (i / 16) * 2 - 1; grass(g, look, [at[0] + u * 290 + 12 * spread(i, 71), 118 + 90 * u * u], { size: 96 + 60 * hash(i, 73) + 50 * Math.abs(u), seed: i + 30, n: 8, sway: 5 * Math.sin(t * 0.6 + i), ...c, dim: 0.62 }); }
    bank(114, 0.7);
  });
}

// ---- Down in the grass, close to the reader, so about 5 units are 1 cm here. The web is worked out once: seven corners held by two stalks and a blade, thirty spokes, and a
// spiral of fifteen turns. Every thread between two spokes hangs in a shallow curve under its dew, deeper where it spans more, and the wider half is below the hub.
const HUB = [0, -56], HOLD = [through([[-38, 56], [-45, 0], [-45, -50], [-39, -98], [-28, -132], [-12, -146]], 8), through([[38, 56], [42, 0], [43, -46], [47, -84], [56, -112], [72, -120]], 8)];
const WEB = (() => {
  const on = (C, y) => { const i = Math.max(1, C.findIndex((q) => q[1] <= y)); return P(C[i - 1], C[i], unlerp(C[i - 1][1], C[i][1], y)); }, F = [[-25, -91], [21, -92], [36, -58], [28, -14], [-3, -3], [-30, -15], [-37, -58]], held = [on(HOLD[0], -101), on(HOLD[1], -87), on(HOLD[1], -60), on(HOLD[1], 0), [-7, 33], on(HOLD[0], -3), on(HOLD[0], -61)];
  const rim = F.map((a, i) => { const b = F[(i + 1) % 7]; return range(9, (k) => { const u = k / 8, q = P(a, b, u); return add(q, [HUB[0] - q[0], HUB[1] - q[1]], 0.28 * u * (1 - u)); }); }), segs = rim.flatMap((r) => r.slice(1).map((b, i) => [r[i], b])), N = 30;
  const ends = range(N, (j) => { const d = polar(1, ((j + 0.42 * spread(j, 91)) / N) * TAU); return segs.map(([a, b]) => hit(HUB, d, a, b)).filter(Boolean).sort((a, b) => a.t - b.t)[0].p; }), at = (j, r) => P(HUB, ends[mod(j, N)], r / dist(HUB, ends[mod(j, N)]));
  const spokes = ends.map((e) => [HUB, e]), ties = F.map((f, i) => [f, held[i]]), dew = [[], [], []], big = [], spiral = [], hub = [range(4 * N + 1, (i) => at(i, 2.4 + (3.6 * i) / (4 * N)))];
  const bead = (c, r, n = 8) => range(n, (k) => polar(r, (k / n) * TAU, c)), R = (i) => { const L = dist(HUB, ends[i % N]); return 9.5 + (L * 0.955 - 9.5) * (i / (15 * N)); };
  for (let i = 0; i < 15 * N; i++) { const a = at(i, R(i)), b = at(i + 1, i % N === N - 1 ? 9.5 + (dist(HUB, ends[0]) * 0.955 - 9.5) * ((i + 1) / (15 * N)) : R(i + 1)), sag = 0.011 * (b[0] - a[0]) ** 2 + 0.05, p = (u) => add(P(a, b, u), [0, 4 * sag * u * (1 - u)]), n = Math.max(1, Math.round(dist(a, b) / 1.5)); spiral.push(range(5, (k) => p(k / 4))); for (let k = 0; k < n; k++) dew[Math.floor(hash(i * 9 + k, 92) * 3)].push(bead(p((k + 0.5) / n), 0.24 + 0.26 * hash(i * 9 + k, 93) ** 2)); }
  for (const [j, [a, b]] of spokes.entries()) for (let r = 10.5 + 2 * hash(j, 94), k = 0; r < dist(a, b) - 1; r += 2.6 + 1.6 * hash(j * 31 + k++, 95)) dew[k % 3].push(bead(at(j, r), 0.24));
  for (const [j, L] of [...rim, ...ties].entries()) { const a = L[0], b = L.at(-1), l = dist(a, b); for (let d = 1.6 + hash(j, 96), k = 0; d < l - 1; d += 2.4 + 3 * hash(j * 17 + k++, 97)) { const u = (d / l) * (L.length - 1), m = Math.floor(u), r = 0.42 + 0.62 * hash(j * 17 + k, 98) ** 1.6; big.push([add(P(L[m], L[m + 1], u - m), [0, r * 0.55]), r]); } }
  return { spokes, rim, ties, spiral, hub, dew, big, bead };
})();

/** Further along, where the sun is coming up, the herd walks past on its way to more grass. The youngest of them has stopped to look. */
function passing(g, look, s, { t, tall }, out) {
  const w = s.web, back = mix(look.shadow, look.ember, 0.22), haze = mix(look.shadow, look.ember, 0.52), pace = 0.3, first = herdAt(HOME.findIndex(([x, y]) => Math.abs(x - 660) < 60 && Math.abs(y) < 40), 1), start = X - B + first[0]; // each one lifts its head behind the last grazer in the front row, and leaves
  
  g.with({ clip: [[B - 200, -260], [B + 200, -260], [B + 200, -5], [B - 200, -5]] }, () => g.circle([B - 32, -58], 104, { fill: look.ember }));
  for (const [n, gap, size, y, dim, from, seed] of [[4, 350, 0.68, -9, 0.92, 20, 50], [5, 292, 0.94, -5, 0.93, 238, 20]]) {
    const span = n * gap; for (let k = 0; k < n; k++) {
      const x = mod(k * gap + 16 * spread(k, seed) + from + t * pace * GAITS.walk.stride * size, span) + start, up = clamp((x - start) / 90), a = clamp((x - start) / 6) * clamp((start + span - x) / 100); if (a <= 0) continue;
      const glare = clamp((x + 330) / 190); // against the sun they turn dark
      g.shadow([B + x - 4 * size, y + 2], 86 * size, 4 * size, 0.3 * a);
      zebra(g, look, { at: [B + x, y], size, gait: up < 1 ? ["graze", "walk", smooth(up)] : "walk", phase: t * pace + k * 0.37, seed: seed + k, dim: dim * glare, into: size < 0.8 ? haze : back, neck: 5 * spread(k, seed + 1), ears: [-14, -22], alpha: a < 1 ? a : undefined });
    }
  }
  for (let i = 0; i < 34; i++) grass(g, look, [B - 150 + i * 8 + 4 * spread(i, 83), -5 + 3 * hash(i, 84)], { size: 8 + 9 * hash(i, 85), seed: i, n: 5, dim: 0.5, into: back });
  const foal = [B - 126 + (tall ? 5 : 0) + 40 * (1 - w), 3], z = (g.shadow([foal[0] - 2, 5], 56, 4, 0.42), zebra(g, look, { at: foal, size: 0.57, seed: 7, gait: ["stand", "graze", 0.2], neck: 1.6 * Math.sin(t * 0.7), sway: t * 0.8, ears: [26 + 5 * Math.sin(t * 1.1), 4 + 9 * Math.sin(t * 0.6)] }));
  out.perch = tall ? [B + 38, -156] : add(z.withers, [-6, -4]);
  if (tall) { const T = through([[B + 96, -166], [B + 62, -151], [B + 32, -151], [B + 4, -160]], 8), c = mix(look.coal, look.tawny, 0.18); g.poly(mark(T, (u) => 2 * (1 - 0.8 * u), 4), { fill: c }).poly(range(8, (i) => { const a = T[5 + i * 2], d = i % 2 ? -1 : 1; return [add(a, [-0.8, 0]), add(a, [-2, d * 6]), add(a, [0.8, 0])]; }), { fill: c }); } // on a phone the foal's back is off the page, so the bird has a twig
}

/** Two stalks of red oat grass, a web hung with dew between them, the banded spider at its hub, and a chrysalis under a leaf. */
function web(g, look, s, t) {
  const dark = mix(look.tawny, look.coal, 0.62), leaf = mix(look.honey, look.tawny, 0.4), rust = mix(look.carmine, look.coal, 0.42), O = { stroke: look.edge, width: 1.1 }, white = shade(look.bone, 0.6);
  const blade = (pts, w, c = leaf) => { const Q = through(pts, 9), S = skin(Q, (u) => w * Math.max(0.05, Math.sin(Math.PI * (0.16 + 0.84 * u)) ** 0.8)); g.poly(S.outline, { fill: c, ...O }).line(Q.slice(0, -5), { stroke: look.edge, width: 0.7, alpha: 0.5 }).line(S.left.slice(2, -4), { stroke: white, width: 1, alpha: 0.4 }); };
  const culm = (C) => { const S = skin(C, (u) => lerp(1.25, 0.5, u)); g.poly(S.outline, { fill: dark, ...O }).line(S.left.slice(1, -1), { stroke: look.honey, width: 1.3, alpha: 0.9 }); for (const u of [0.16, 0.36, 0.58]) g.poly([S.at(u - 0.008, -1.35), S.at(u - 0.008, 1.35), S.at(u + 0.008, 1.35), S.at(u + 0.008, -1.35)], { fill: look.edge }); };
  const head = (C, n, seed) => { for (let i = 0; i < n; i++) { const u = 0.8 + (0.2 * i) / (n - 1), k = u * (C.length - 1), m = Math.min(C.length - 2, Math.floor(k)), a = P(C[m], C[m + 1], k - m), d = 1.15 + 0.55 * spread(i, seed), l = 8 + 3 * hash(i, seed + 1), e = polar(l, d, a), f = polar(l + 9, d + 0.22, a); g.line([a, polar(3, d, a)], { stroke: look.edge, width: 0.9 }); g.line(through([e, polar(l + 4, d - 0.1, a), f], 4), { stroke: look.edge, width: 0.8 }); g.poly(mark([polar(2, d, a), polar(l * 0.6, d + 0.05, a), e], 1.5), { fill: i % 3 ? rust : leaf, ...O }); } };
  g.with({ at: [B + 150 * (1 - s.web), 8], scale: 1.1, rot: 0.006 * Math.sin(t * 0.8) }, () => {
    blade([[-44.5, 12], [-48.5, -9], [-54, -21], [-63, -24], [-71, -16]], 1.15, dark); blade([[42.4, -20], [40, 6], [33, 25], [20, 36], [8, 38]], 1.25);
    culm(HOLD[0]); culm(HOLD[1]); head(HOLD[0], 8, 71); head(HOLD[1], 8, 75);
    blade([[42.2, -10], [46, -42], [53, -59], [62, -62], [72, -54], [79, -40]], 1.5); blade([[-41.4, 34], [-37, 14], [-29, 6], [-19, 10], [-11, 24]], 1.3);
    chrysalis(g, look, [55.6, -60.4], t);
    // silk first, then the dew that shows it
    const { spokes, rim, ties, spiral, hub, dew, big, bead } = WEB;
    g.line(spiral, { stroke: look.bone, width: 0.8, alpha: 0.7 }).line(hub, { stroke: look.bone, width: 0.8, alpha: 0.8 }).line(spokes, { stroke: look.bone, width: 1, alpha: 0.95 }).line([...rim, ...ties], { stroke: look.bone, width: 1.5 });
    dew.forEach((d, i) => g.poly(d, { fill: [look.bone, white, mix(look.bone, look.honey, 0.28)][i] }));
    g.poly(big.map(([c, r]) => bead(c, r + 0.22, 10)), { fill: look.edge, alpha: 0.75 }).poly(big.map(([c, r]) => bead(c, r, 10)), { fill: look.bone }).poly(big.map(([c, r]) => bead(add(c, [r * 0.18, r * 0.34]), r * 0.5, 8)), { fill: mix(look.bone, look.ember, 0.55) }).poly(big.map(([c, r]) => bead(add(c, [-r * 0.32, -r * 0.36]), r * 0.26, 6)), { fill: white });
    for (let i = 0; i < 9; i++) { const [c, r] = big[(i * 7 + 3) % big.length], k = Math.max(0, Math.sin(t * 0.9 + i * 2.4)) ** 8; if (k > 0.02) g.glow(c, 3 + 3 * r, look.bone, 0.8 * k); }
    spider(g, look, t);
    for (const [x, y, z, i] of [[-37, 57, 26, 1], [40, 58, 32, 2], [60, 54, 26, 3], [20, 56, 20, 4], [-7, 53, 24, 5]]) grass(g, look, [x, y], { size: z, seed: i + 60, n: 8, sway: 1.5 * Math.sin(t * 0.7 + i), dim: 0.3, into: look.coal });
  });
}
/** A banded garden spider, which hangs head down with her legs in pairs. She lives in African grassland too, and she is striped. */
function spider(g, look, t) {
  g.line(range(9, (i) => [i % 2 ? 1.2 : -1.2, HUB[1] + 15 + i * 1.25]), { stroke: look.bone, thick: 0.6 }); // the zigzag band of silk she adds under her
  g.with({ at: HUB, scale: 1.2, rot: 0.02 * Math.sin(t * 1.3) }, () => {
    for (const m of [-1, 1]) for (const L of [[[0.9, 2.8], [3.6, 7.6], [6.6, 14.6]], [[1.2, 2.4], [5, 6.4], [8.8, 12.8]], [[1.2, 1.4], [4.6, -1], [7, -5.4]], [[1, 0.8], [5, -6], [7.8, -13.4]]]) { const S = skin(through(L.map(([x, y]) => [x * m, y]), 6), (u) => lerp(0.56, 0.2, u)); g.poly(S.outline, { fill: look.edge, stroke: look.edge, width: 0.8, join: "round" }); for (const [a, b] of [[0.1, 0.26], [0.42, 0.56], [0.72, 0.82]]) g.poly([...range(4, (k) => S.at(lerp(a, b, k / 3), -0.72)), ...range(4, (k) => S.at(lerp(b, a, k / 3), 0.72))], { fill: look.honey }); }
    g.ellipse([0, 2.1], 1.6, 2.1, { fill: mix(look.bone, look.coal, 0.35), stroke: look.edge, width: 1.1 });
    const body = through([[0, 0.6], [1.7, -0.6], [2.7, -3], [2, -6.4], [0, -8.2], [-2, -6.4], [-2.7, -3], [-1.7, -0.6]], 6, true); g.poly(body, { fill: look.bone, stroke: look.edge, width: 1.2 });
    g.with({ clip: body }, () => { for (let i = 0; i < 6; i++) { const y = -0.7 - i * 1.32, c = range(7, (k) => [-3 + k, y - 0.35 * (1 - ((k - 3) / 3) ** 2)]); g.line(c, { stroke: i % 2 ? look.honey : look.coal, thick: i % 2 ? 0.7 : 0.55, cap: "butt" }); } }); g.poly(body, { stroke: look.edge, width: 1.2 });
  });
}
/** The chrysalis of a painted lady. It hangs head down from a pad of silk, with small points of gold along its back. */
function chrysalis(g, look, at, t) {
  const c = mix(look.bone, look.tawny, 0.42), O = { stroke: look.edge, width: 1.3 };
  g.with({ at, rot: 0.03 * Math.sin(t * 0.9 + 1) }, () => {
    g.ellipse([0, 0], 1.5, 0.6, { fill: look.bone }); g.with({ scale: 1.3 }, () => {
      const S = through([[0, 0.2], [0.7, 1], [1.6, 3], [2.2, 5.6], [2.2, 8.4], [1.5, 11], [1.1, 12.4], [0.1, 11.8], [-0.7, 12], [-1.5, 10.6], [-2.6, 8.9], [-1.9, 7.3], [-2.4, 5.4], [-1.8, 2.8], [-0.7, 0.9]], 5, true);
      g.poly(S, { fill: g.linear([-2.6, 0], [2.4, 0], [[0, look.bone], [0.45, c], [1, mix(c, look.coal, 0.42)]]), ...O });
      g.with({ clip: S }, () => { g.line([1.9, 3, 4.1, 5.2].map((y) => through([[-2.8, y + 0.1], [0, y + 0.6], [2.8, y - 0.2]], 4)), { stroke: look.edge, width: 0.8, alpha: 0.6 }); g.line([through([[-1.8, 9.4], [-0.9, 7], [0.8, 5.2], [2.4, 4.8]], 5), through([[-0.9, 10.6], [0.4, 7.6], [2.4, 5.8]], 5), through([[0.2, 11.4], [1.1, 8.6], [2.4, 7]], 5)], { stroke: look.edge, width: 0.9, alpha: 0.65 }); });
      for (const p of [[-1.7, 3.1], [-2.2, 5], [-1.9, 7], [-2.2, 9]]) g.circle(p, 0.42, { fill: look.honey, stroke: look.edge, width: 0.7 }).circle(add(p, [-0.1, -0.12]), 0.16, { fill: shade(look.bone, 0.6) });
      g.circle([1.1, 13.1], 0.78, { fill: look.bone, stroke: look.edge, width: 0.8 }).circle([0.85, 12.8], 0.22, { fill: shade(look.bone, 0.6) });
    });
  });
}

/** One bee-eater. It flies along with the reader and settles near the same mare each time. Every stop gives it a place, a size, how it is seen and whether it sits. */
function bird(g, look, s, t, out) {
  const at = [
    () => ({ at: [134 + 3 * Math.sin(t * 1.7), -190 + 3 * Math.sin(t * 2.3)] }),
    () => ({ at: [136 + 3 * Math.sin(t * 1.7), -186 + 3 * Math.sin(t * 2.3)] }),
    () => ({ at: [-54 + 1.5 * Math.sin(t * 1.7), -176 + 1.5 * Math.sin(t * 2.3)], pitch: 20, climb: 10 }),
    () => ({ at: out.swim ? add(out.swim.withers, [-4, -5]) : [MARE_AT_RIVER, 0], sit: 1 }),
    () => ({ at: [X + 118, -214], sit: 1, dim: 0.12 }),
    () => ({ at: [X + 118, -214], sit: 1, dim: 0.2 }),
    () => ({ at: [X + 128 + 4 * Math.sin(t * 1.7), -206 + 4 * Math.sin(t * 2.1)] }),
    () => ({ at: over(0.16), size: 4.2, pitch: 88 }),
    () => ({ at: over(0.16), size: 7, pitch: 88 }),
    () => ({ at: out.herd ? out.herd.page(-14, 0, 134) : [X - 14, -132], sit: 1 }),
    () => ({ at: out.perch ?? [B - 100, -80], sit: 1 }),
  ], over = (h) => (out.herd ? add(out.ground2, [150, 210]) : [X, 0]);
  const i = Math.min(at.length - 2, Math.floor(s.b)), f = i === 9 ? (1 - out.zoom ** (9 - s.b)) / (1 - 1 / out.zoom) : smooth(s.b - i), a = { size: 1, pitch: 14, climb: 4, sit: 0, dim: 0, ...at[i]() }, b = { size: 1, pitch: 14, climb: 4, sit: 0, dim: 0, ...at[i + 1]() }, k = (n) => lerp(a[n], b[n], f);
  const p = P(a.at, b.at, f), hop = Math.sin(Math.PI * f) * Math.min(120, Math.hypot(...[0, 1].map((n) => b.at[n] - a.at[n])) * 0.06), sit = a.sit * clamp(1 - f * 7) + b.sit * clamp(f * 7 - 6);
  beeEater(g, look, { at: [p[0], p[1] - hop], size: k("size"), pitch: k("pitch"), climb: k("climb"), perch: sit, dim: k("dim"), into: look.night, phase: t * 1.4 });
}
