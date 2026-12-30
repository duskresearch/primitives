import { TAU, add, angle, clamp, dist, hash, lerp, part, polar, range, smooth, spread, unit, upto, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { browned, cast, proteins, setting, web } from "./parts.mjs";

// A pan from above, 4.5 units to the millimeter, and far inside the white of the egg in it the proteins, which have a scale of their own.
// front: how far the heat has come in from the rim of the egg. Along that line the white is at 62 degrees C, and it is 1.5 degrees hotter for every unit back toward the rim.
const EGG = [74, 6], YOLK = [58, 14], YR = 82, BUTTER = [-232, -62], LIT = unit([-0.55, -0.84]), HOT = 1.5;
const rimOf = (a) => 218 + 13 * Math.sin(a * 2 + 0.6) + 9 * Math.sin(a * 3 + 2.1) + 5 * Math.sin(a * 5 + 0.7) + 2.6 * Math.sin(a * 9 + 1);
const shell = (d, n = 150) => range(n, (i) => { const a = (i / n) * TAU; return polar(Math.max(0, rimOf(a) - d), a, EGG); });
const DEEP = 92, M = [EGG[0] + rimOf(0) - DEEP, EGG[1]], lineAt = (front) => M[0] + DEEP - front; // where the camera goes in, and where the 62 degree line crosses it
const opened = (T) => smooth(part(T, 55, 64)), tight = (T) => smooth(part(T, 77, 98));
const NET = web([M[0] - 44, M[1] - 30, M[0] + 44, M[1] + 30], { gap: 3.5, uneven: 0.5, seed: 6 }), KNOTS = NET.flatMap((q) => q.knots), WAVE = 8.4;
const KNOT = [...KNOTS].sort((a, b) => dist(a, [M[0] + 1, M[1]]) - dist(b, [M[0] + 1, M[1]]))[0];
const WATER = range(77 * 52, (i) => { const n = Math.floor(i / 52) * 60 + (i % 52); return { home: [M[0] - 45 + (Math.floor(i / 52) + 0.8 * hash(n, 1)) * 1.18, M[1] - 30.5 + ((i % 52) + 0.8 * hash(n, 2)) * 1.18], w: 0.55 + 0.6 * hash(n, 3), n: n % 97, a: (n % 97) * 1.7 }; });
/** Too much heat pulls the net together into clumps, and what is between them is squeezed out. */
const pull = ([x, y], k) => { const u = ((x - M[0]) / WAVE + 0.16 * Math.sin(y * 0.5)) * TAU, v = ((y - M[1]) / WAVE + 0.14 * Math.sin(x * 0.45 + 1)) * TAU, a = (k * WAVE * 0.95) / TAU; return [x - a * Math.sin(u), y - a * Math.sin(v)]; };
const micro = (w, h, dx = 0, dy = 0) => [M[0] - w / 2 + dx, M[1] - h / 2 + dy, w, h];
const pan = [-452, -452, 1000, 900], panUp = [-322, -372, 650, 800];

export default {
  ask: "Why does heat harden an egg when it melts butter?",
  live: true, still: 1.4,
  opening: { front: -6, melt: 0, crisp: 0, cold: 0, ray: 0, mark: 0, top: 76 },
  frame: pan, tall: panUp,
  title: { set: { front: 250, melt: 1, crisp: 1 }, frame: [-1036, -296, 1440, 900], tall: [-335, -330, 690, 700], at: "bl", room: [0, 0, 1, 1] },
  beats: [
    { say: "Raw egg white is so clear that the pan shows through it. Nine tenths of it is water.", at: "r", set: {}, frame: [-348, -388, 872, 776], tall: panUp },
    { say: "Warm the pan. The butter starts to run, and the egg stops.", size: "l", at: "r", set: { front: 74, melt: 1 }, frame: [-348, -388, 872, 776], tall: panUp },
    { say: "Far inside the clear part, long proteins float in the water. Each is wound up in a ball. The balls slip past each other, so raw egg runs.", at: "bl", flood: "clear", set: { front: 58, melt: 1 }, frame: micro(25, 14.5), tall: micro(17, 20) },
    { say: "The thin rim of the egg gets hot first, and the heat works its way in. It shakes each ball until it falls open into a loose chain, with its sticky spots showing.", at: "bl", flood: "clear", set: { front: DEEP - 1, melt: 1, mark: 1 }, frame: micro(25, 14.5), tall: micro(17, 20) },
    { say: "Where two sticky spots meet, they hold on.", at: "bl", flood: "clear", set: { front: DEEP + 9, melt: 1 }, frame: [KNOT[0] - 3.7, KNOT[1] - 2.2, 7.4, 4.4], tall: [KNOT[0] - 2.8, KNOT[1] - 3.2, 5.6, 6.4] },
    { say: "Chain after chain ties on, until there is one net. No water has left. It is caught in the holes and cannot run.", at: "bl", flood: "clear", set: { front: DEEP + 19, melt: 1 }, frame: micro(30, 17.5), tall: micro(20, 23) },
    { say: "Light goes straight through the raw white. The net knocks it about and sends it back to your eye, so a set white looks white.", at: "bl", flood: "clear", set: { front: DEEP + 19, melt: 1, ray: 1 }, frame: micro(30, 17.5, -20), tall: micro(20, 23, -20) },
    { say: "Let the pan cool. Melted butter goes hard again, because its molecules only slid apart. The chains in the egg are tied together, so the egg stays as it is.", at: "l", set: { front: 250, melt: 1, cold: 1, crisp: 1 }, frame: [-446, -440, 920, 870], tall: [-400, -450, 800, 900] },
  ],
  play: { say: "This egg is only half set. Drag the 62 °C line to the left until the net pulls so tight that it squeezes its water out.", at: "bl", flood: "clear", set: { front: DEEP - 5, melt: 1, mark: 1, top: 100, cold: 0, crisp: 0, ray: 0 }, frame: micro(29, 17), tall: micro(22, 24) },
  handles: [{ key: "front", min: DEEP - 9, max: DEEP + 9.5, label: "How far the heat has come into the egg", from: 9, at: (s) => [lineAt(s.front), M[1]], drag: (p) => M[0] + DEEP - p[0], value: (s) => (s.front > DEEP + 2 ? "Most of the egg is set, and the hottest part of the net is squeezing out drops of water" : s.front > DEEP - 3 ? "Half the egg is set into a net, and the other half still runs" : "Only the rim is set. The proteins further in are still wound up in balls") }],
  thumb: 0, strip: [1, 2, 4, 6],
  draw(g, s, env) {
    // the camera goes in through the raw white. The small world stays inside the egg, around the spot the camera is heading for, and never looks smaller than you could make out
    const { look, view } = env, size = Math.sqrt((view[2] - view[0]) * (view[3] - view[1])), k = lerp(1, Math.max(1, size / 30), part(size, 36, 52)), show = 1 - smooth(part(size, 140, 270)), small = () => size < 270 && inside(g, look, s, view, env.t, k, show, 1 - smooth(part(size, 44, 120)));
    const all = s.front > 176 && [0, 2].every((i) => [1, 3].every((j) => { const p = [view[i], view[j]]; return dist(p, EGG) < rimOf(angle(EGG, p)) - 2; })); // nothing but set egg and yolk in sight: a flat color does for the little pan that shines through
    if (size > 44) { if (!all) { skillet(g, look); if (view[0] < BUTTER[0] + 110) butter(g, look, s, env.t); } else g.flood(shade(look.iron, -0.05)); friedEgg(g, look, s, small, 1 - show); } else small();
  },
  notes: {
    answer: "Butter melts because heat makes its molecules slide apart. Egg white is water full of proteins wound up in balls. At about 62 °C (144 °F) heat shakes them open, and their sticky spots catch on each other. They tie into one net that traps the water, and cooling does not untie it. Chemists call the opening denaturation and the tying up coagulation.",
    meet: [["Yogurt and cottage cheese", "Acid can set milk without any heat. It takes away the electric charge that keeps the protein clusters apart, so they clump into a soft white net. The watery whey is trapped in it or drains away. Most hard cheese is set by an enzyme called rennet instead."], ["Ceviche", "Lime juice sets the proteins in raw fish, so it turns firm and white without a stove. It does not kill germs the way heat does."], ["Weeping scrambled eggs", "The puddle under overcooked eggs is their own water. The net pulled so tight that it squeezed the water out."], ["An egg that spreads", "A fresh egg has a thick white near the yolk and a thin one around it. In an old egg the thick white has gone runny, so it spreads wide."]],
    number: ["62 °C", "Where egg white starts to turn solid (144 °F). Yolk thickens later and is creamy at about 65 °C (149 °F). White sets fully at about 85 °C (185 °F). A soft-boiled egg has a set white and a runny yolk mostly because the heat comes from outside and has not reached the middle yet."],
    wrong: ["Egg white sets because its water boils away.", "A boiled egg has nearly all the water it started with. The water is still there, held in the holes of the net."],
    about: { name: "Denaturation (biochemistry)", wiki: "https://en.wikipedia.org/wiki/Denaturation_(biochemistry)" }, see: ["cells/protein-folding", "weather/cloud", "cooking/gelatin", "cooking/emulsion"],
  },
};

// ---- The pan, from above
const ring = (r, n = 120) => range(n, (i) => polar(r, (i / n) * TAU));
const LIP = range(200, (i) => { const a = (i / 200) * TAU, d = Math.min(...[-0.62 + Math.PI / 2, -0.62 - Math.PI / 2].map((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))))); return polar(436 + 16 * Math.exp(-((d / 0.11) ** 2)), a); });
function skillet(g, look) {
  const arm = [[400, -46], [470, -40], [520, -27], [640, -25], [820, -36], [862, -24], [876, 0], [862, 24], [820, 36], [640, 25], [520, 27], [470, 40], [400, 46]], turnIt = ([x, y]) => [x * Math.cos(-0.62) - y * Math.sin(-0.62), x * Math.sin(-0.62) + y * Math.cos(-0.62)];
  cast(g, look, [LIP, arm.map(turnIt)], { by: [26, 34] });
  g.with({ rot: -0.62 }, () => { g.poly(arm, { fill: g.linear([0, -40], [0, 40], [[0, shade(look.iron, 0.34)], [0.4, look.iron], [1, shade(look.iron, -0.4)]]), stroke: look.edge, width: 1.6 }).line([[520, -9], [806, -14]], { stroke: shade(look.iron, 0.5), thick: 5, alpha: 0.5, cap: "round" }).ellipse([826, 0], 26, 15, { fill: mix(look.ground, look.shadow, 0.27), stroke: look.edge, width: 1.4 }); });
  const a = add([0, 0], LIT, 440), b = add([0, 0], LIT, -440);
  g.poly(LIP, { fill: g.linear(a, b, [[0, shade(look.iron, 0.62)], [0.5, shade(look.iron, 0.2)], [1, shade(look.iron, -0.1)]]), stroke: look.edge, width: 1.8 });
  g.poly(LIP.map((p) => add([0, 0], p, 0.968)), { fill: g.linear(a, b, [[0, shade(look.iron, -0.5)], [0.5, shade(look.iron, -0.1)], [1, shade(look.iron, 0.36)]]), stroke: look.edge, width: 1.1 });
  g.circle([0, 0], 372, { fill: g.linear(a, b, [[0, shade(look.iron, -0.24)], [1, shade(look.iron, 0.12)]]), stroke: shade(look.iron, -0.5), width: 1.2 });
  for (let i = 1; i < 25; i++) g.circle([0, 0], i * 14.7, { stroke: i % 2 ? shade(look.iron, 0.3) : shade(look.iron, -0.4), width: 0.8, alpha: 0.35 }); // the marks of the lathe
}
function butter(g, look, s, t) {
  const m = s.melt, pad = (k, w, h, r) => range(72, (i) => { const a = (i / 72) * TAU, c = Math.cos(a), d = Math.sin(a), sq = 1 / Math.max(Math.abs(c) / w, Math.abs(d) / h), el = r * (1 + 0.1 * Math.sin(a * 2 + 1) + 0.06 * Math.sin(a * 3 + 2) + 0.03 * Math.sin(a * 5)); const q = lerp(Math.min(sq, 1.22 * Math.min(w, h) + 8), el, k); return [c * q, d * q]; });
  const pool = smooth(part(m, 0.05, 1)), left = 1 - smooth(part(m, 0.1, 0.92)), fat = mix(mix(look.yolk, look.butter, 0.72), shade(look.butter, 0.42), s.cold);
  g.with({ at: BUTTER, rot: -0.24 }, () => {
    if (pool > 0.02) { const rim = pad(1, 1, 1, 30 + 56 * pool); g.poly(rim.map((p) => add(p, [3, 5])), { fill: look.edge, alpha: 0.4 }).poly(rim, { fill: g.linear([-60, -70], [60, 70], [[0, shade(fat, 0.22)], [1, shade(fat, -0.16)]]), alpha: lerp(0.86, 1, s.cold), stroke: look.edge, width: 1.2 });
      const live = 1 - s.cold; if (live > 0.01) for (let i = 0; i < 34; i++) { const a = TAU * hash(i, 1), r = (30 + 56 * pool) * (0.72 + 0.24 * hash(i, 2)), size = 2 + 5.5 * hash(i, 3) ** 2; g.circle([Math.cos(a) * r, Math.sin(a) * r], size * smooth(part(pool, 0.4, 1)) * live * (0.88 + 0.12 * Math.sin(t * (2 + 3 * hash(i, 4)) + i)), { fill: alpha(look.white, 0.75), stroke: shade(fat, -0.4), width: 0.8 }); }
      g.line(range(14, (i) => polar((30 + 56 * pool) * 0.62, 3.5 + i * 0.07)), { stroke: look.white, thick: 6, alpha: 0.7 * pool * lerp(1, 0.35, s.cold) }); }
    if (left > 0.02) { const k = 1 - left, w = 50 * (0.35 + 0.65 * left), h = 38 * (0.35 + 0.65 * left), top = pad(k * 0.9, w, h, 34 * (0.35 + 0.65 * left)), deep = 15 * left; g.poly([...top].map((p) => add(p, [deep * 0.9 + 3, deep * 1.2 + 4])), { fill: look.edge, alpha: 0.4 }); for (let i = 6; i >= 0; i--) g.poly(top.map((p) => add(p, [(deep * 0.55 * i) / 6, (deep * i) / 6])), { fill: i ? shade(look.butter, -0.2) : g.linear([-50, -40], [50, 40], [[0, shade(look.butter, 0.5)], [1, shade(look.butter, 0.12)]]), ...(i === 6 || !i ? { stroke: look.edge, width: i ? 1.4 : 1 } : {}) }); }
  });
}
function friedEgg(g, look, s, within, whole) {
  const rim = shell(0), T = (d) => clamp(62 + (s.front - d) * HOT, 20, 100), done = smooth(part(s.front, 60, 240)), raw = 1 - done;
  g.poly(rim.map((p) => add(p, [5, 8])), { fill: look.edge, alpha: 0.42 }).poly(rim, { fill: look.clear, alpha: 0.42 });
  g.with({ clip: rim }, () => {
    if (raw > 0.01) { const thick = shell(74); g.with({ alpha: raw }, () => g.poly(thick.map((p) => add(p, [4, 6])), { fill: look.edge, alpha: 0.2 }).poly(thick, { fill: look.clear, alpha: 0.34 }).poly(thick, { stroke: look.white, width: 1.2, alpha: 0.5 })); }
    // the white sets ring by ring, wherever the heat has got to
    let solid = 0; while (solid < 236 && setting(T(solid)) > 0.985) solid += 2;
    if (solid) g.poly([rim, solid < 232 ? [...shell(solid - 0.4)].reverse() : []].filter((p) => p.length), { fill: look.white, rule: "evenodd" });
    const bands = range(Math.max(0, Math.ceil((236 - solid) / 2)), (i) => [solid + 2 * i + 2, setting(T(solid + 2 * i))]).filter((b) => b[1] >= 0.01); // each band is laid over all the ones outside it, so no seam shows between them
    bands.forEach(([d, k], i) => g.poly(rimOf(0) - d > 8 ? [rim, shell(d).reverse()] : rim, { fill: look.white, alpha: 1 - (1 - k) / (1 - Math.min(0.99, bands[i + 1]?.[1] ?? 0)), rule: "evenodd" }));
    if (done * whole > 0.03) g.with({ alpha: done * whole }, () => { // the thick white stands higher than the thin. Close up the net takes its place
      for (let i = 0; i < 22; i++) g.poly(shell(50 + i * 1.5).map((p) => add(p, LIT, -7 + i * 0.3)), { fill: shade(look.clear, -0.42), alpha: 0.02 }); for (let i = 0; i < 7; i++) g.poly(shell(66 + i * 7).map((p) => add(p, LIT, 3)), { fill: shade(look.white, 0.55), alpha: 0.2 });
    });
    if (s.crisp > 0) { const c = browned(look, 158), d0 = browned(look, 184); for (let i = 0; i < 12; i++) g.poly([rim, shell((1 + i) * 2 * s.crisp).map((p, j) => add(p, unit([p[0] - EGG[0], p[1] - EGG[1]]), 4 * wobble(j * 0.6 + i, 8))).reverse()], { fill: i < 4 ? d0 : c, alpha: 0.13, rule: "evenodd" });
      for (let i = 0; i < 150; i++) { const a = TAU * hash(i, 11), d = 3 + 30 * hash(i, 12) ** 1.6, r = (1 + 4.4 * hash(i, 13) ** 2) * s.crisp, p = polar(rimOf(a) - d, a, EGG); g.circle(p, r, { fill: mix(look.white, c, 0.75 * (1 - d / 40)), stroke: d0, width: 0.8, alpha: 0.7 }).circle(add(p, LIT, r * 0.35), r * 0.35, { fill: look.white, alpha: 0.7 }); } }
    for (let i = 0; i < 22; i++) { const a = TAU * hash(i, 31), d = 34 + 74 * hash(i, 32), r = 2 + 6 * hash(i, 33) ** 2, k = setting(T(d)); g.circle(polar(rimOf(a) - d, a, EGG), r, { fill: shade(look.white, 0.4), stroke: mix(shade(look.clear, -0.4), shade(look.white, -0.3), k), width: 0.9, alpha: 0.65 }); }
    if (raw > 0.01) g.line([range(26, (i) => polar(rimOf(3.35 + i * 0.05) - 15, 3.35 + i * 0.05, EGG)), range(12, (i) => polar(rimOf(4.78 + i * 0.05) - 15, 4.78 + i * 0.05, EGG)), range(20, (i) => polar(rimOf(3.6 + i * 0.05) - 86, 3.6 + i * 0.05, EGG))], { stroke: shade(look.white, 0.5), thick: 5.5, cap: "round", alpha: 0.85 * raw });
    within();
  });
  g.poly(rim, { stroke: look.edge, width: 1.5 });
  // the yolk stands up like a cushion, and the whole kitchen window shines in it
  for (let i = 0; i < 6; i++) g.circle(add(YOLK, LIT, -10 + i), YR + 6 - i * 1.4, { fill: look.crust, alpha: 0.07 });
  g.circle(YOLK, YR, { fill: g.radial(YOLK, YR * 1.05, [[0, shade(look.yolk, 0.42)], [0.35, shade(look.yolk, 0.14)], [0.72, look.yolk], [1, mix(look.yolk, look.heat, 0.55)]], add(YOLK, LIT, 34)), stroke: shade(look.yolk, -0.55), width: 1.4 });
  const pane = (a0, a1, r0, r1) => [...range(9, (i) => polar(YR * r0, lerp(a0, a1, i / 8), YOLK)), ...range(9, (i) => polar(YR * r1, lerp(a1, a0, i / 8), YOLK))];
  g.poly(pane(3.72, 4.16, 0.82, 0.55), { fill: shade(look.white, 0.5), alpha: 0.96 }).poly(pane(4.24, 4.52, 0.82, 0.58), { fill: shade(look.white, 0.5), alpha: 0.9 }).line(range(20, (i) => polar(YR * 0.88, 0.5 + i * 0.055, YOLK)), { stroke: look.butter, thick: 4, alpha: 0.6, cap: "round" });
}

// ---- Far inside the white
/** k: how much larger than life it is drawn. show: how much of it has come into sight. fill: the same for the color it floats in. */
function inside(g, look, s, view, t, k, show, fill) {
  // how hot the egg is at a spot: that depends on how far in from the rim it is. Close up the rim is as good as straight
  const top = lerp(76, s.top, smooth(part(s.top, 98.8, 100))), bent = part(k, 1, 1.6), hot = (depth) => clamp(62 + (s.front - depth) * HOT, 20, top), straight = (x) => M[0] + DEEP - x;
  const T = (p) => { const q = [M[0] + (p[0] - M[0]) * k, M[1] + (p[1] - M[1]) * k]; return hot(bent > 0 ? lerp(straight(q[0]), rimOf(angle(EGG, q)) - dist(q, EGG), bent) : straight(q[0])); };
  const milk = (x) => mix(look.clear, mix(look.white, look.clear, 0.42), opened(hot(straight(x))));
  if (fill > 0) g.rect(view[0] - 1, view[1] - 1, view[2] - view[0] + 2, view[3] - view[1] + 2, { alpha: fill, fill: g.linear([view[0], 0], [view[2], 0], range(25, (i) => [i / 24, milk(lerp(view[0], view[2], i / 24))])) });
  g.with({ alpha: show, at: [M[0] * (1 - k), M[1] * (1 - k)], scale: k }, () => crowd(g, look, s, view.map((v, i) => M[i % 2] + (v - M[i % 2]) / k), t, T, k));
}
function crowd(g, look, s, [x0, y0, x1, y1], t, T, zoom) {
  // the water: free to wander through the raw white, held in the holes of the net, squeezed out of a net pulled tight
  for (let i = -5; i <= 5; i++) for (let j = -4; j <= 4; j++) { const p = [M[0] + (i + 0.5 - 0.16 * Math.sin((M[1] + (j + 0.5) * WAVE) * 0.5)) * WAVE, M[1] + (j + 0.5 - 0.14 * Math.sin((M[0] + (i + 0.5) * WAVE) * 0.45 + 1)) * WAVE], k = tight(T(p)); if (k < 0.01) continue; const r = 2.75 * k * (0.86 + 0.22 * hash(i * 9 + j, 4)); g.circle(p, r, { fill: g.radial(p, r, [[0, shade(look.water, 0.5)], [0.6, look.water], [1, shade(look.water, -0.2)]], add(p, LIT, r * 0.4)), stroke: shade(look.water, -0.55), width: 1.2 }).ellipse(add(p, LIT, r * 0.62), r * 0.2, r * 0.12, { fill: look.white }, -0.57); }
  const wet = part(0.19 / g.px, 9, 18);
  for (const { home, a, w, n } of WATER) { if (home[0] < x0 - 3 || home[0] > x1 + 3 || home[1] < y0 - 3 || home[1] > y1 + 3) continue; const T0 = T(home), k = opened(T0), h = tight(T0), swing = lerp(1.7, 0.22, k), p = add(h > 0 ? pull(home, -0.9 * h) : home, [swing * Math.sin(t * w + n), swing * Math.cos(t * w * 0.87 + a)]); if (h < 0.98) { g.circle(p, 0.19, { fill: shade(look.water, -0.16), alpha: 0.92 * (1 - h) }); if (wet > 0) g.circle(p, 0.19, { fill: g.radial(p, 0.19, [[0, shade(look.water, 0.42)], [0.6, shade(look.water, -0.06)], [1, shade(look.water, -0.3)]], add(p, LIT, 0.08)), stroke: shade(look.water, -0.55), width: 1.1, alpha: wet * (1 - h) }).circle(add(p, LIT, 0.1), 0.035, { fill: look.white, alpha: 0.9 * wet * (1 - h) }); } }
  const ray = smooth(part(s.ray, 0.45, 1)); if (ray > 0) rays(g, look, s, ray, [y0, y1], false);
  const list = NET.filter(({ at: [x, y] }) => x > x0 - 6 && x < x1 + 6 && y > y0 - 6 && y < y1 + 6).map((q) => { const free = 1 - opened(T(q.at)), w = 0.5 + 0.3 * hash(q.seed, 8), drift = [free * 0.5 * Math.sin(t * w + q.seed), free * 0.5 * Math.cos(t * w * 0.8 + q.seed * 2)]; return { ...q, home: q.at, at: add(q.at, drift), path: s.top > 77 ? q.path.map((p) => { const h = tight(T(p)); return h > 0 ? pull(p, h) : p; }) : q.path }; });
  proteins(g, look, list, { open: (p) => opened(T(p) + 2.5 * spread(Math.round(p[1] * 3), 5)), r: 0.98, thick: 0.25, view: [x0, y0, x1, y1], t, shake: 0.14 });
  if (ray > 0) rays(g, look, s, ray, [y0, y1], true);
  const mark = smooth(part(s.mark, 0, 0.35)) * (1 - part(zoom, 1.02, 1.5)); if (mark > 0) { const x = lineAt(s.front), wave = (y) => x + 0.22 * Math.sin(y * 1.1 + t * 1.5) + 0.14 * Math.sin(y * 2.3 - t), len = lerp(y0 - 1, y1 + 1, mark), px = g.px, tag = mix(look.clear, look.white, 0.36), name = [clamp(x, x0 + 92 * px, x1 - 92 * px), g.env.low ? y0 + 76 * px : y0 + (y1 - y0) * 0.17]; /* the name sits on the line, as on a weather map */ g.line(range(60, (i) => { const y = lerp(y0 - 1, len, i / 59); return [wave(y), y]; }), { stroke: look.edge, thick: 0.2, alpha: 0.85 }).line(range(60, (i) => { const y = lerp(y0 - 1, len, i / 59); return [wave(y), y]; }), { stroke: look.heat, thick: 0.12 }); const near = mark * (1 - part(Math.abs(x - name[0]), 64 * px, 112 * px)); g.with({ at: name, scale: [1, 0.3] }, () => g.circle([0, 0], 118 * px, { fill: g.radial([0, 0], 118 * px, [[0, tag], [0.66, tag], [1, alpha(tag, 0)]]), alpha: near })); g.label("62 °C (144 °F)", name, { anchor: "middle", size: 20, bold: true, color: shade(look.heat, -0.25), alpha: near }); }
}
/** Light coming down onto the white. Where nothing is tied it goes straight through. In the net it goes from clump to clump and leaves by the way it came. */
function rays(g, look, s, ray, [y0, y1], tied) {
  const at = (k) => lineAt(s.front) - 1 + k, up = g.env.tall, free = up ? [-8.6, -5.8] : [-9.2, -6.6], held = up ? [0.6, 5.2] : [1.8, 10.4], deep = up ? 2.3 : 1; // on a phone there is more height than width
  const path = (x) => { const pts = [[x, y0 - 1]]; for (const [dx, dy] of [[0.4, 5.2], [1.7, 9.6], [3.5, 5.8]]) { const seek = [x + dx, y0 + dy * deep]; pts.push(KNOTS.reduce((b, k) => (dist(k, seek) < dist(b, seek) ? k : b), KNOTS[0])); } pts.push([pts.at(-1)[0] + 0.9, y0 + 2.4 * deep + (up ? 1.4 : 0)]); return pts; };
  (tied ? held : free).forEach((k, i) => { const own = smooth(part(ray, 0.12 * i, 0.7 + 0.12 * i)); if (own < 0.01) return; const line = upto(tied ? path(at(k)) : [[at(k), y0 - 1], [at(k), y1 - 0.34 * (y1 - y0)]], own); const n = line.length - 1, d = unit([line[n][0] - line[n - 1][0], line[n][1] - line[n - 1][1]]), tip = [add(line[n], d, 0.7), add(line[n], [-d[1], d[0]], 0.42), add(line[n], [d[1], -d[0]], 0.42)]; g.line(line, { stroke: look.edge, thick: 0.36, join: "round" }).line(line, { stroke: shade(look.butter, 0.45), thick: 0.24, join: "round" }).poly(tip, { fill: shade(look.butter, 0.5), stroke: look.edge, width: 1.3 }); });
}
