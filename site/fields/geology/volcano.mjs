// Follow melted rock from the first drops between green crystals, a hundred kilometers down, to the sky. Two pushes bring it up: heavy rock sinks around light melt, and then gas swells as the squeeze lets go.
import { clamp, hash, lerp, mod, phase, polar, range, smooth, spread, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { conePath, crystals, melt, pine, rockColor, strata } from "./parts.mjs";

// ---- How much of the melt is bubbles at each depth. Water dissolves with the square root of pressure, and what can't stay dissolved is steam that swells as the pressure drops.
const KM = 48, WATER = 0.04; // page units in one kilometer near the surface (deeper down the drawing is squeezed), and 4 percent water by weight
const foamAt = (km) => { const P = 2500 * 9.81 * Math.max(km, 0.02) * 1000, gas = Math.max(0, WATER - 4.1e-6 * Math.sqrt(P)), vg = (gas * 462 * 1150) / P, vm = (1 - gas) / 2400; return vg / (vg + vm); };
const TORN = 0.48, FIRST = 3.88; // kilometers down where foam is three quarters gas and tears apart, and where the first bubbles come
// Bubbles ride up with the melt, which speeds up as it swells. This table turns an even stream into places in the pipe.
const RIDE = (() => { const n = 160, out = [0]; for (let i = 0; i < n; i++) out.push(out[i] + (1 - foamAt(FIRST - ((i + 0.5) / n) * (FIRST - TORN))) + 0.04); return out.map((v) => v / out[n]); })();
const ride = (u) => { let a = 0, b = RIDE.length - 1; while (b - a > 1) { const m = (a + b) >> 1; RIDE[m] <= u ? (a = m) : (b = m); } return FIRST - ((a + (u - RIDE[a]) / (RIDE[b] - RIDE[a])) / (RIDE.length - 1)) * (FIRST - TORN); };

// ---- Shapes
const W = 800, H = 214, MOUTH = 38, SKINS = 9, POOL = 306, ROOFY = 262, HALF = 23, DEEP = 1400;
const coneAt = (k) => conePath({ w: W * k, h: H * k, mouth: MOUTH * Math.sqrt(k) });
const craterY = (k) => (k > 0.001 ? -Math.max(0, coneAt(k)(0)) : 0);
const GREEN = crystals({ r: 250, size: 25, seed: 6, wide: 0.8 }).map((q) => { let cell = q.cell; for (let i = 0; i < cell.length && cell.length > 3; i++) { const j = (i + 1) % cell.length, a = cell[i], b = cell[j]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 6) { cell = cell.map((p, k) => (k === i ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : p)).filter((_, k) => k !== j); i = -1; } } return { ...q, cell }; }), ZONE = [200, 250];
/** Bubbles that touch press flat against each other, as soap bubbles do, with a thin film of melt left between them. */
const froth = (B, film, px) => { B.sort((a, b) => a.y - b.y); return B.map((b, i) => { const m = b.r > 24 * px ? 44 : 18; let P = range(m, (e) => polar(b.r, (e / m) * TAU, [b.x, b.y]));
  for (const dir of [-1, 1]) for (let j = i + dir; B[j] && Math.abs(B[j].y - b.y) < b.r + 8.4 && P.length > 2; j += dir) { const o = B[j], dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy); if (d >= b.r + o.r || d < 1e-6) continue; const k = (d * d + b.r * b.r - o.r * o.r) / (2 * d) - film, f = (p) => ((p[0] - b.x) * dx + (p[1] - b.y) * dy) / d - k, Q = []; P.forEach((p, e) => { const q = P[(e + 1) % P.length], u = f(p), v = f(q); if (u <= 0) Q.push(p); if (u * v < 0) Q.push([lerp(p[0], q[0], u / (u - v)), lerp(p[1], q[1], u / (u - v))]); }); P = Q; }
  if (P.length < 3) return null; let A = 0, cx = 0, cy = 0; P.forEach((p, e) => { const q = P[(e + 1) % P.length], w = p[0] * q[1] - q[0] * p[1]; A += w / 2; cx += ((p[0] + q[0]) * w) / 6; cy += ((p[1] + q[1]) * w) / 6; }); return A > 0.06 ? { P, c: [cx / A, cy / A], r: Math.sqrt(A / Math.PI) } : null; }).filter(Boolean); };
const bubble = (g, look, core, { P, c, r }, px) => { const hot = look.lava, at = (k, d) => P.map((p) => [lerp(c[0], p[0], k) + d * r, lerp(c[1], p[1], k) + d * 1.2 * r]); g.poly(P, { fill: mix(look.rust, look.edge, 0.36), stroke: look.edge, width: 0.9, join: "round" }); if (r > 2 * px) g.poly(at(0.82, 0.07), { fill: mix(look.rust, hot, 0.3) }); if (r > 9 * px) g.poly(at(0.56, 0.16), { fill: mix(look.rust, hot, 0.62) }).poly(at(0.3, 0.24), { fill: mix(hot, core, 0.5) }); g.ellipse([c[0] - r * 0.36, c[1] - r * 0.4], r * 0.27, r * 0.17, { fill: look.cream, alpha: 0.95 }, -0.7); };
/** A geologist's folding lens, laid on the page. Under the glass is the melt at the tip, far larger: the bubbles fill the share that gas has at that depth, and above `torn` the foam is in pieces. R: radius of the glass. */
function lens(g, look, at, R, { km, tear, t, core }) {
  const hot = look.lava, q = R / 20, px = g.px / q, f = foamAt(km), A = 6.4, H = 10 * A * 0.88, turn = 0.74, wide = 2.36, hinge = polar(24.6, turn), far = polar(49.2, turn), E = { stroke: look.edge, width: 1.5 };
  const hull = (d) => [...range(48, (i) => polar(21.5 - d, turn - wide + (2 * wide * i) / 47, far)), ...range(14, (i) => polar(4 - d, turn + wide + ((TAU - 2 * wide) * i) / 13, hinge))], shine = (c) => g.linear([-15, -16], [16, 15], [[0, shade(c, 0.5)], [0.28, c], [0.5, shade(c, -0.3)], [0.72, shade(c, 0.12)], [1, shade(c, -0.5)]]);
  g.with({ at, scale: q }, () => {
    g.poly(hull(0).map(([x, y]) => [x + 1, y + 1.7]), { fill: look.edge, alpha: 0.4 }).poly(hull(0), { fill: g.linear(polar(22, turn), polar(70, turn), [[0, shade(look.slate, 0.2)], [0.25, look.slate], [0.7, mix(look.slate, look.basalt, 0.55)], [1, look.basalt]]), ...E }).poly(hull(1.1), { stroke: shade(look.slate, 0.4), width: 1, alpha: 0.6 }); for (const [d, fill, a] of [[0.22, look.ice, 0.4], [0, look.edge, 0.8]]) g.type("10×", polar(35.5, turn + 0.02, [d, d]), 4, { rot: turn, anchor: "middle", weight: 600, fill, alpha: a });
    g.circle([1, 1.7], 22.9, { fill: look.edge, alpha: 0.4 });
    g.with({ clip: range(72, (i) => polar(20.4, (i / 72) * TAU)) }, () => {
      g.circle([0, 0], 21, { fill: g.radial([-3, -4], 27, [[0, shade(core, 0.2)], [0.42, core], [0.78, hot], [1, mix(hot, look.rust, 0.6)]]) });
      g.line(range(8, (i) => range(24, (j) => { const y = lerp(24, -24, j / 23); return [(i - 3.5) * 5.6 + 1.5 * Math.sin(y / 6 + i * 2 + t * 0.4), y]; })), { stroke: shade(core, 0.5), thick: 0.55, alpha: 0.42, cap: "round", dash: [64, 92], dashAt: -t * 46 });
      const B = []; if (f > 0) for (let j = 0; j < 10; j++) for (let i = -4; i <= 4; i++) { const k = j * 9 + i + 4, r = Math.min(0.82 * A, A * 0.43 * Math.cbrt(f / (1 - f)) * (0.72 + 0.55 * hash(k, 133))), x = (i + (j & 1 ? 0.5 : 0) + 0.34 * spread(k, 131)) * A, y = mod((j * 0.88 + 0.36 * spread(k, 132)) * A - t * 1.3, H) - H / 2; if (r > px && Math.hypot(x, y) < 20.6 + r) B.push({ x, y, r }); }
      for (const b of froth(B, 0.16, px)) bubble(g, look, core, b, px);
      if (tear > 0) { const y0 = lerp(-26, 27, tear); g.poly([[-24, -24], [24, -24], [24, y0], ...range(17, (i) => [24 - i * 3, y0 + (i % 2 ? 1.6 : -1.5)])], { fill: g.linear([0, y0], [0, y0 - 40], [[0, hot], [0.45, mix(hot, look.rust, 0.5)], [1, mix(look.basalt, look.rust, 0.8)]]) });
        for (let i = 0; i < 60; i++) { const u = mod((i + 0.5) / 60 + t * 0.42, 1), y = lerp(27, -27, u), r = (1.5 + 2.7 * hash(i, 142)) * smooth(clamp((y0 + 1.5 - y) / 6)); if (r < 0.1) continue; const p = [18.5 * spread(i, 141), y], w = i + u * 6 * spread(i, 143), c = mix(core, mix(look.rust, hot, 0.3), clamp(u * 1.1 * (0.6 + 0.7 * hash(i, 144)))); g.poly(shred(i, r, w, p), { fill: c, stroke: look.edge, width: 1, join: "round" }); if (i % 3 === 0) for (let e = 0; e < 4; e++) g.circle(polar(r * (e ? 0.42 : 0), e * 2.1 + w, p), r * (0.1 + 0.09 * hash(i * 4 + e, 119)), { fill: shade(c, -0.45) }); } }
      g.circle([0, 0], 19.8, { stroke: look.edge, thick: 1.6, alpha: 0.2 }).circle([0.6, 0.9], 19.4, { stroke: look.edge, thick: 1, alpha: 0.12 }); g.arc([0, 0], 17, Math.PI * 1.07, Math.PI * 1.4, { stroke: look.ice, thick: 1.3, alpha: 0.5, cap: "round" }).arc([0, 0], 17, Math.PI * 1.47, Math.PI * 1.51, { stroke: look.ice, thick: 1.3, alpha: 0.5, cap: "round" });
    });
    g.circle([0, 0], 21.6, { stroke: look.edge, thick: 3.1 }).circle([0, 0], 21.6, { stroke: shine(look.ochre), thick: 2.6 }); g.arc([0, 0], 22.35, Math.PI * 0.95, Math.PI * 1.6, { stroke: look.cream, thick: 0.3, alpha: 0.9, cap: "round" }).circle([0, 0], 20.9, { stroke: look.edge, width: 1, alpha: 0.6 });
    g.circle([hinge[0] + 0.3, hinge[1] + 0.5], 2.6, { fill: look.edge, alpha: 0.4 }).circle(hinge, 2.4, { fill: g.radial(hinge, 2.6, [[0, shade(look.ochre, 0.5)], [0.5, look.ochre], [1, shade(look.ochre, -0.4)]], [hinge[0] - 0.8, hinge[1] - 0.9]), ...E }).line([polar(1.5, 2.2, hinge), polar(-1.5, 2.2, hinge)], { stroke: look.edge, width: 1.6, alpha: 0.75 });
  });
}
/** A piece of torn foam. Most are the walls between three bubbles, so their sides are hollow. Every third one is a lump that still has its bubbles. */
const shred = (i, r, turn, at) => (i % 3 ? range(3, (e) => { const tip = (q) => polar(r * (0.85 + 0.75 * hash(i * 3 + (q % 3), 116)), (q / 3) * TAU + turn + 0.5 * spread(i * 3 + (q % 3), 117)), a = tip(e), b = tip(e + 1), m = polar(r * 0.16, ((e + 0.5) / 3) * TAU + turn); return range(5, (k) => { const u = k / 5; return [at[0] + (1 - u) ** 2 * a[0] + 2 * u * (1 - u) * m[0] + u * u * b[0], at[1] + (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * m[1] + u * u * b[1]]; }); }).flat() : range(9, (e) => polar(r * (0.62 + 0.34 * hash(i * 9 + e, 118)), (e / 9) * TAU + turn, at)));
/** The eruption column. It fills the whole mouth, climbs, billows, and leans with the wind. It repeats without a jump. */
function column(g, look, at, { size, half, t, lean, color, a }) {
  if (a <= 0 || size < 0.5) return; const n = 52, puffs = range(n, (i) => { const s = (i + 0.5) / n + t * 0.05, u = s - Math.floor(s), k = Math.floor(s) * 17 + i, w = (1 - (1 - u) ** 1.5) ** 0.86; return { u, c: [at[0] + size * lean * u ** 1.8 + spread(k, 2) * lerp(half * 0.6, size * 0.2, w), at[1] - size * 1.28 * w], r: lerp(half * 0.44, size * 0.29, w) * smooth(clamp((1 - u) * 4)) * smooth(clamp(u * 40 + 0.3)) * (0.82 + 0.36 * hash(k, 3)) }; }).filter((p) => p.r > 0.8 * g.px).sort((p, q) => q.u - p.u);
  g.with({ alpha: a }, () => { for (const p of puffs) g.circle(p.c, p.r + Math.min(1.4 * g.px, p.r * 0.16), { fill: look.edge }); for (const p of puffs) { const c = mix(mix(look.basalt, look.rust, 0.62), color, smooth(clamp(0.12 + p.u * 1.75))); g.circle(p.c, p.r, { fill: mix(c, look.basalt, 0.24) }); g.circle([p.c[0] - p.r * 0.13, p.c[1] - p.r * 0.16], p.r * 0.82, { fill: c }); g.circle([p.c[0] - p.r * 0.32, p.c[1] - p.r * 0.38], p.r * 0.44, { fill: shade(c, 0.42), alpha: 0.7 }); } });
}
const STARS = range(150, (i) => [spread(i, 61) * 900, -1000 * hash(i, 62) - 20, hash(i, 63)]);
const BOMBS = range(110, (i) => { const up = 90 + 175 * hash(i, 71) ** 0.8, a = Math.max(0.27 * (hash(i, 72) + hash(i, 73) + hash(i, 74) - 1.5) * 1.25, -Math.atan(62 / up)); return { up, a, at: hash(i, 75), size: 0.7 + 1.5 * hash(i, 76) ** 2 }; }); // each one is thrown `up` units high, `a` radians from upright
const flight = ({ up, a }, power, y0, ground) => { const g = 1, v = Math.sqrt((2 * g * up * power) / Math.cos(a) ** 2), pts = []; for (let i = 0; i <= 40; i++) { const t = ((i / 40) * 2.9 * v) / g, x = v * Math.sin(a) * t, y = y0 - v * Math.cos(a) * t + (g * t * t) / 2; if (i > 3 && y > -Math.max(0, ground(x))) { const [a, b] = pts.at(-1), up = -Math.max(0, ground(a)) - b, under = y + Math.max(0, ground(x)), u = up / (up + under || 1); pts.push([lerp(a, x, u), lerp(b, y, u)]); break; } pts.push([x, y]); } return pts; };

export default {
  ask: "What pushes melted rock up out of the ground?",
  live: true, still: 2.4,
  opening: { rise: 0, pool: 0, drops: 0, cone: 0, fire: 0, ash: 0, night: 1, old: 0, wet: 1, lens: 0 },
  frame: [-260, -450, 520, 380], tall: [-170, -440, 340, 420],
  title: { set: { rise: 1, pool: 1, drops: 1, fire: 1, old: 1, cone: 1 }, frame: [-262, -452, 480, 352], tall: [-168, -462, 336, 540], tallRoom: [0, 0.22, 1, 1], at: "tl", room: [0.32, 0, 1, 1], flood: "basalt" },
  beats: [
    { say: "A hundred kilometers down, green rock is hot but solid. Where water gets in, or where rock rises and the squeeze on it eases, a little melts. Drops collect in the corners between the crystals.", at: "bl", flood: "basalt", frame: [-84, DEEP - 52, 168, 98], tall: [-46, DEEP - 66, 92, 118], set: {} },
    { say: "Melted rock is lighter than the solid rock around it. The heavy rock sinks in around the drops and squeezes them upward. As they climb, they join.", at: "l", flood: "basalt", frame: [-215, 560, 430, 640], tall: [-190, 480, 380, 700], set: { drops: 1, pool: 0.05 } },
    { say: "A few kilometers below the surface the rock is lighter too, so the melt loses its lift. It gathers there and fills a chamber.", at: "bl", flood: "basalt", frame: [-252, 208, 400, 190], tall: [-135, 170, 270, 240], set: { drops: 1, pool: 1 } },
    { say: "There is water in the melt, squeezed so hard that it stays dissolved, like the gas in a closed bottle of soda. A crack opens, the melt climbs, the squeeze eases, and bubbles come out.", at: "bl", flood: "basalt", frame: [-136, 8, 180, 176], tall: [-52, 28, 104, 166], set: { drops: 1, pool: 1, rise: 0.93 } },
    { say: "The higher it climbs, the more the bubbles swell. Near the top they take up most of the space.", at: "bl", flood: "basalt", frame: [-62, 6, 72, 40], tall: [-20, 17, 40, 54], set: { drops: 1, pool: 1, rise: 1 } },
    { say: "The foam tears to pieces, and the gas throws it out.", size: "l", at: "tl", frame: [-186, -190, 300, 262], tall: [-92, -190, 184, 250], set: { drops: 1, pool: 1, rise: 1, ash: 1, night: 0 } },
    { say: "Ash and lava land around the hole and harden. Most eruptions leave one more skin, so the mountain builds itself.", at: "tl", frame: [-400, -400, 800, 440], tall: [-215, -400, 430, 460], set: { drops: 1, pool: 1, rise: 1, ash: 0.85, night: 0, cone: 1 } },
    { say: "Heavy rock squeezes the light melt up\nfrom deep below. Then swelling gas\ndrives it out of the top.", at: "tl", flood: "basalt", room: [0.44, 0.02, 1.02, 1], frame: [-400, -400, 800, 960], tall: [-250, -430, 500, 1000], set: { drops: 1, pool: 1, rise: 1, fire: 1, cone: 1 } },
  ],
  play: { say: "Drag the melt up the pipe. Find the depth where the first bubbles come. Then take it all the way to the top.", at: "tr", flood: "basalt", room: [0, 0, 0.62, 1], frame: [-250, -420, 500, 770], tall: [-160, -420, 320, 720], set: { drops: 1, pool: 1, rise: 0.8, cone: 1, wet: 0, fire: 0, ash: 0, lens: 1 } },
  handles: [{ key: "rise", min: 0, max: 1, label: "How far the melt has climbed up the pipe", from: 9, value: (s) => { const km = Math.max(0, (lerp(ROOFY - 6, craterY(1), s.rise) - craterY(1)) / KM); return km < 0.5 ? "The foam tears apart and lava shoots out of the top" : `${km.toFixed(1)} kilometers down, ${km > FIRST ? "smooth melt with no bubbles" : `${Math.round(foamAt(km) * 100)} percent of it is bubbles`}`; }, at: (s) => [0, lerp(ROOFY - 6, craterY(1), s.rise)] }],
  thumb: 0, strip: [1, 2, 4, 6],

  draw(g, s, env) {
    const { look, t = 0 } = env, was = phase(s.old, 0, 0.4), cone = Math.max(s.cone, was), pool = Math.max(s.pool, was), drops = Math.max(s.drops, was), surf = craterY(cone), ground = cone > 0.01 ? coneAt(cone) : () => 0;
    const reach = Math.max(s.rise, was), blast = smooth(clamp((reach - 0.885) / 0.1)), fire = Math.max(s.fire, (1 - s.wet) * blast * 0.8), ash = Math.max(s.ash, 0.4 * (1 - s.wet) * blast), level = lerp(ROOFY - 6, surf, reach);
    const hot = look.lava, core = mix(shade(look.lava, 0.5), look.ochre, 0.4), crust = mix(look.basalt, look.rust, 0.3), deep = mix(look.moss, look.basalt, 0.66), sees = env.view;

    // ---- the sky
    if (s.night > 0) for (const [x, y, b] of STARS) if (y > sees[1] - 20) g.dot([x, y], 0.6 + 1.1 * b * b, look.cream, { alpha: s.night * (0.25 + 0.6 * b) });
    if (fire > 0) g.glow([0, surf - 30], 260 * fire, look.lava, 0.5 * fire);

    // ---- the rock below
    const x0 = Math.min(-600, Math.floor(sees[0] / 300 - 0.2) * 300), x1 = Math.max(600, Math.ceil(sees[2] / 300 + 0.2) * 300), dusky = (c) => mix(c, look.basalt, 0.5);
    g.poly([[x0, 0], [x1, 0], [x1, 2100], [x0, 2100]], { fill: g.linear([0, 600], [0, 1700], [[0, deep], [1, mix(deep, look.moss, 0.3)]]) });
    if (sees[3] > 600) { strata(g, look, { layers: [{ kind: "granite", h: 1400, color: deep }], x0, x1, y: 606, seed: 9, step: 30, mark: 40, marks: 0 }); g.with({ at: [0, DEEP], scale: [1, 0.42] }, () => g.circle([0, 0], 1000, { fill: g.radial([0, 0], 1000, [[0, alpha(mix(look.lava, look.rust, 0.5), 0.85)], [0.45, alpha(mix(look.lava, look.rust, 0.65), 0.5)], [1, alpha(look.rust, 0)]]) }));
      // solid rock is the heavier one: it sinks in around the drops, slowly, while the melt climbs through it
      const bits = [[], []]; for (let i = 0; i < 150; i++) { const u = (((i + 0.5) / 150 + t * 0.006) % 1 + 1) % 1, y = lerp(636, 1420, u), x = 155 * (spread(i, 121) + spread(i, 124)) * (1.06 - 0.12 * u), r = (5 + 8.5 * hash(i, 122)) * smooth(clamp(u * 9)) * smooth(clamp((1 - u) * 7)); if (r > 1.2 * g.px && x > sees[0] - 20 && x < sees[2] + 20 && y > sees[1] - 20 && y < sees[3] + 20) bits[i % 2].push(range(6, (e) => polar(r * (0.68 + 0.42 * hash(i * 6 + e, 123)), (e / 6) * TAU + i, [x, y]))); } if (bits[0].length) g.poly(bits[0], { fill: mix(deep, look.moss, 0.24) }); if (bits[1].length) g.poly(bits[1], { fill: shade(deep, -0.14) }); }
    if (sees[3] > -5) strata(g, look, { layers: [{ kind: "redbed", h: 26, color: dusky(look.rust) }, { kind: "limestone", h: 34, color: dusky(rockColor(look, "limestone")) }, { kind: "shale", h: 24, color: dusky(look.slate) }, { kind: "sandstone", h: 40, color: dusky(look.ochre) }, { kind: "granite", h: (x) => 516 + 16 * Math.sin(x / 170) + 8 * Math.sin(x / 61), color: crust, mark: 25 }, { kind: "none", h: 1300, color: "rgba(0,0,0,0)" }], x0, x1, y: 0, seed: 5, step: 20, mark: 12, marks: 0.75 });

    // ---- close up: green crystals with melt in the corners between them. The corners melt first.
    const near = smooth(clamp((800 - Math.max(sees[2] - sees[0], sees[3] - sees[1])) / 180)), grains = () => { if (near > 0 && sees[3] > DEEP - ZONE[1] && sees[1] < DEEP + ZONE[1]) g.with({ at: [0, DEEP], alpha: near }, () => {
      g.with({ scale: [1, ZONE[1] / ZONE[0]] }, () => g.circle([0, 0], ZONE[0], { fill: g.radial([0, 0], ZONE[0], [[0, shade(core, 0.25)], [0.4, core], [0.62, hot], [0.8, alpha(hot, 0)]]) }));
      GREEN.forEach((q, i) => {
        if (q.c[0] < sees[0] - 40 || q.c[0] > sees[2] + 40 || q.c[1] + DEEP < sees[1] - 40 || q.c[1] + DEEP > sees[3] + 40) return;
        const far = Math.hypot(q.c[0] / ZONE[0], q.c[1] / ZONE[1]), wetter = 1 - smooth(clamp((far - 0.4) / 0.34)), soft = (0.085 + 0.022 * Math.sin(t * 0.5 + i) + 0.05 * hash(i, 4)) * wetter + 0.004, n = q.cell.length, c = q.c, kind = hash(i, 9), base = mix(kind < 0.76 ? mix(look.moss, look.basalt, 0.1 + 0.34 * hash(i, 10)) : kind < 0.84 ? mix(look.basalt, look.rust, 0.42) : mix(look.moss, look.cream, 0.42), mix(look.rust, deep, 0.42), 0.9 * (1 - smooth(clamp((0.98 - far) * 3))));
        const pts = q.cell.flatMap((p, j) => { const a = q.cell[(j + n - 1) % n], b = q.cell[(j + 1) % n], in1 = (v) => [lerp(v[0], c[0], 0.016 * wetter), lerp(v[1], c[1], 0.016 * wetter)], cut = (v, u) => [lerp(p[0], v[0], u), lerp(p[1], v[1], u)], m = [(p[0] * 2 + cut(a, soft * 1.6)[0] + cut(b, soft * 1.6)[0]) / 4, (p[1] * 2 + cut(a, soft * 1.6)[1] + cut(b, soft * 1.6)[1]) / 4]; return [in1(cut(a, soft * 1.9)), in1([lerp(m[0], c[0], 0.05 * wetter), lerp(m[1], c[1], 0.05 * wetter)]), in1(cut(b, soft * 1.9))]; });
        const rim = smooth(clamp((0.98 - far) * 4.5)); if (rim <= 0.02) return;
        g.with({ alpha: clamp(rim * 2.4) }, () => {
        g.poly(pts, { fill: base, stroke: look.edge, width: 1.5 }); if (q.far / g.px < 26) return;
        const top = pts.map((p) => [lerp(c[0], p[0], 0.7) - 0.035 * q.far, lerp(c[1], p[1], 0.7) - 0.045 * q.far]);
        g.with({ clip: pts }, () => { for (let j = 0; j < pts.length; j++) { const k = (j + 1) % pts.length, mx = (pts[j][0] + pts[k][0]) / 2 - c[0], my = (pts[j][1] + pts[k][1]) / 2 - c[1], l = Math.hypot(mx, my) || 1, lit = -(mx * 0.64 + my * 0.77) / l, f = shade(base, lit > 0 ? lit * 0.42 : lit * 0.4); g.poly([pts[j], pts[k], top[k], top[j]], { fill: f, stroke: f, width: 0.6 }); } g.poly(top, { fill: base }); const r = q.far, a = q.turn; g.line(range(3, (j) => { const o = (j - 1) * r * 0.36 + r * 0.1 * hash(i, 20 + j), L = r * (0.24 + 0.3 * hash(i, 24 + j)); return [[c[0] - Math.sin(a) * o - Math.cos(a) * L, c[1] + Math.cos(a) * o - Math.sin(a) * L], [c[0] - Math.sin(a) * o + r * 0.05, c[1] + Math.cos(a) * o], [c[0] - Math.sin(a) * o + Math.cos(a) * L, c[1] + Math.cos(a) * o + Math.sin(a) * L]]; }), { stroke: shade(base, -0.42), width: 1, alpha: 0.6 }); });
        });
      });
    }); };

    // ---- drops on the way up. They start in many places and join on the way.
    if (drops > 0 && sees[3] > 330 && sees[1] < DEEP - 60) {
      const wide = (y) => 215 * (Math.max(0, y - POOL) / (1330 - POOL)) ** 1.2, seam = (j, y) => wide(y) * (((j - 5) / 5) * 1.05 + 0.1 * spread(j, 83)) + (wide(y) / 215) * (17 * Math.sin(y / 58 + j * 2.1) + 8 * Math.sin(y / 23 + j)) + 5 * Math.sin(y / 46); // cracks that run together on the way up, like roots
      const list = range(40, (i) => { const u = (((i + 0.5) / 40 + t * 0.01) % 1 + 1) % 1, k = i, y = lerp(1330, POOL + 30, u ** 0.92), born = smooth(clamp(u * 9)); return { u, x: seam((k * 7) % 11, y), y, r: (6 + 14 * u + 9 * hash(k, 82) ** 2) * born, k }; }).filter((d) => d.u < drops * 1.02 && d.r > 0.3).sort((p, q) => q.y - p.y);
      g.with({}, () => { for (const d of list) g.circle([d.x, d.y], d.r * 3, { fill: g.radial([d.x, d.y], d.r * 3, [[0, alpha(hot, 0.5)], [0.4, alpha(hot, 0.26)], [1, alpha(hot, 0)]]) });
        const roots = range(11, (j) => range(70, (i) => { const y = lerp(1420, lerp(1420, POOL + 20, clamp(drops * 1.02)), i / 69); return [seam(j, y), y]; })); g.line(roots, { stroke: look.edge, thick: 5.4 }).line(roots, { stroke: hot, thick: 3.4 }).line(roots, { stroke: core, thick: 1.2 }); 
        const body = (d, z) => range(40, (i) => { const a = (i / 40) * TAU, q = d.r * z * (1 + 0.075 * Math.sin(a * 2 + d.k + t * 0.4) + 0.05 * Math.sin(a * 3 + d.k * 2.3 - t * 0.3)); return [d.x + q * 0.92 * Math.cos(a), d.y + q * (Math.sin(a) > 0 ? 1.18 : 1) * Math.sin(a)]; }); // drops that touch run together, so all the outlines go down before the insides
        for (const [z, o] of [[1, { fill: look.edge, stroke: look.edge, width: 2.6 }], [1, { fill: hot }], [0.74, { fill: mix(hot, core, 0.6) }], [0.46, { fill: core }]]) for (const d of list) g.poly(body(d, z), o);
        for (const d of list) g.ellipse([d.x - d.r * 0.34, d.y - d.r * 0.42], d.r * 0.22, d.r * 0.13, { fill: shade(core, 0.65) }, -0.6); });
    }

    grains();

    // ---- the chamber fills from below, spreading along a flat crack
    let hold = null; if (pool > 0.001) { const rx = 128 * phase(pool, 0, 0.5), ry = 44 * phase(pool, 0.02, 1), shape = range(64, (i) => { const a = (i / 64) * TAU, k = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5); return [rx * Math.cos(a) * k, POOL + ry * Math.sin(a) * k * (Math.sin(a) > 0 ? 0.92 : 1)]; }); hold = shape; if (ry > 0.4) melt(g, look, shape, { t: t * 2, at: [-14, POOL + 4], r: Math.max(rx, 4), bake: 16 * pool }); }

    // ---- the mountain, one skin for each eruption, the oldest inside
    if (sees[1] < 5) g.line([[x0, 0], [x1, 0]], { stroke: look.edge, width: 1.7 });
    const trees = Math.max(clamp((1 - s.night) * 5), phase(cone, 0.5, 1)); if (trees > 0.01) g.with({ alpha: trees }, () => { for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 34 + 18 * spread(i, 91); if (Math.abs(x) > 40 && ground(x) < 8.6) pine(g, look, [x, 1], (17 + 12 * hash(i, 92)) * (1 - clamp((ground(x) - 1) / 8)), { lean: (ash * 26) / x, color: mix(mix(look.moss, look.basalt, 0.42), look.basalt, 0.8 * s.night) }); } });
    if (cone > 0.01) {
      const now = cone * SKINS, tones = [mix(look.rust, look.ochre, 0.25), mix(look.cream, look.rust, 0.24), look.rust, rockColor(look, "ash")], side = (k, off = 0) => { const f = coneAt(k), hw = (W * k) / 2; return range(101, (i) => { const x = lerp(-hw, hw, i / 100); return [x, -Math.max(0, f(x) - off)]; }); };
      for (let i = Math.ceil(now); i >= 1; i--) { const k = Math.min(cone, i / SKINS), p = side(k), even = i % 2, c = even ? tones[((i - 1) / 2) % 4 | 0] : shade(look.basalt, 0.14); g.poly([...p, [0, 0]], { fill: c }); if (!even) g.poly([...side(k, H * 0.028), [0, 0]], { fill: tones[(i / 2 + 1) % 4] });
        const f = coneAt(k), bits = []; for (let n = 0; n < 56 * k; n++) { const x = spread(n + i * 90, 3) * W * k * 0.46, z = f(x) - H * (0.036 + 0.05 * hash(n + i * 90, 4)); if (z > 3) bits.push(range(5, (e) => polar(1 + 2.1 * hash(n + i, 5) ** 2, (e / 5) * TAU + n, [x, -z]))); } g.poly(bits, { fill: shade(even ? c : tones[(i / 2 + 1) % 4], -0.42), alpha: 0.62 }); g.line(p, { stroke: look.edge, width: i >= now ? 1.8 : 0.9 }); }
      // a stream of lava down the side while it erupts
      const run = clamp(Math.max(fire, ash * 1.2) * 1.1); if (run > 0.02) { const f = ground, a = MOUTH * Math.sqrt(cone) * 0.96, L = range(40, (i) => { const x = a + (i / 39) * 175 * cone * run; return [x, -f(x)]; }); g.line(L, { stroke: look.lava, thick: 15, alpha: 0.16, cap: "round" }).line(L, { stroke: look.edge, thick: 6.4, cap: "round" }).line(L, { stroke: hot, thick: 4.6, cap: "round" }).line(L, { stroke: core, thick: 1.6, cap: "round", dash: [14, 9], dashAt: -t * 9 }); }
    }

    // ---- the pipe. Its melt is smooth down deep and froth at the top.
    const wall = (y, open) => { const flare = 15 * clamp(Math.max(cone * 9, ash * 1.6)) * smooth(clamp(1 - (y - surf) / 34)); return (HALF + flare + 1.6 * Math.sin(y / 19) + 1.1 * Math.sin(y / 7.3)) * open; }, tube = (a, b, tip) => { const ys = range(61, (i) => lerp(a, b, i / 60)), half = ys.map((y) => wall(y, tip ? Math.sqrt(clamp((y - a) / 52 + (1 - tip))) : 1)); return [...ys.map((y, i) => [-half[i], y]), ...ys.map((y, i) => [half[i], y]).reverse()]; };
    if (cone > 0.01) { const plug = tube(surf, ROOFY - 1, 0); g.poly(plug, { fill: mix(look.basalt, look.edge, 0.3), stroke: look.edge, width: 1.4 }); if (level > surf + 8) g.with({ clip: plug }, () => { for (let i = 0; i < 110; i++) { const y = lerp(surf + 4, level, hash(i, 95)); g.poly(range(5, (e) => polar(3 + 4.5 * hash(i, 96), (e / 5) * TAU + i, [spread(i, 97) * 26, y])), { fill: shade(look.basalt, 0.04 + 0.2 * hash(i, 98)), stroke: look.edge, width: 0.8 }); } }); }
    if (reach > 0.004) {
      const shape = tube(level, ROOFY + 12, clamp((1 - reach) * 14.6) * (cone > 0.5 ? 0.35 : 1)), tear = phase(Math.max(ash, fire), 0, 0.4), torn = surf + TORN * KM * tear;
      for (let i = 0; i < 7; i++) g.poly(shape, { stroke: look.lava, thick: 28 - i * 3.6, alpha: 0.036 });
      const mid = [0, POOL], outside = (z) => (hold ? { clip: [[[-2e3, -2e3], [2e3, -2e3], [2e3, 3e3], [-2e3, 3e3]], hold.map((p) => [lerp(mid[0], p[0], z), lerp(mid[1], p[1], z)])], rule: "evenodd" } : {}); // the pipe opens into the chamber without a line between them
      g.with(outside(1), () => (reach > 0.985 ? g.line(shape, { stroke: look.edge, width: 3 }) : g.poly(shape, { stroke: look.edge, width: 3 }))).with(outside(0.9), () => g.poly(shape, { fill: g.linear([-HALF * 1.1, 0], [HALF * 1.1, 0], [[0, mix(hot, look.rust, 0.6)], [0.22, hot], [0.5, core], [0.78, hot], [1, mix(hot, look.rust, 0.6)]]) }).poly(shape, { fill: g.linear([0, ROOFY - 34], [0, ROOFY + 3], [[0, alpha(core, 0)], [1, core]]) }));
      g.with({ clip: shape }, () => {
        for (let i = 0; i < 9; i++) { const x = (i - 4) * 5.2; g.line(range(40, (j) => { const y = lerp(level, ROOFY - 6, j / 39); return [x + 2.2 * Math.sin(y / 23 + i * 2 + t * 0.4), y]; }), { stroke: shade(core, 0.5), thick: 0.9 + 0.7 * hash(i, 106), alpha: 0.45, cap: "round", dash: [14 + 18 * hash(i, 104), 30 + 26 * hash(i, 105)], dashAt: 71 * hash(i, 107) - t * 9 }); }
        const B = [];
        for (let i = 0; i < 300; i++) { // bubbles: their size comes from the share of gas at that depth
          const u = (((i + hash(i, 101)) / 300 + t * 0.013) % 1 + 1) % 1, km = ride(u), y = surf + km * KM - TORN * KM * (1 - tear) * (FIRST - km) / (FIRST - TORN); if (y < level - 6 || y > sees[3] + 12) continue; const f = foamAt(km), r = 4.5 * Math.cbrt(f / (1 - f)) * (0.72 + 0.55 * hash(i, 102)) * smooth(clamp((FIRST - km) * 7)); if (r < 0.25) continue;
          const x = spread(i, 103) * (wall(y, 1) - r * 0.55); B.push({ x, y, r }); }
        for (const b of froth(B, 0.16, g.px)) bubble(g, look, core, b, g.px);
        if (level < torn && tear > 0) { // above here the foam is in pieces, flying in hot gas
          const edge = clamp(tear * 5); g.poly([[-70, surf - 20], [70, surf - 20], [70, torn + 4 * edge], ...range(15, (i) => [70 - i * 10, torn + (4 + (i % 2 ? 5 : -4)) * edge])], { fill: g.linear([0, torn], [0, surf], [[0, mix(hot, look.rust, 0.5)], [1, mix(look.basalt, look.rust, 0.45)]]) });
        }
      });
      g.with(outside(1), () => (reach > 0.985 ? g.line(shape, { stroke: look.edge, width: 1.3, alpha: 0.8 }) : g.poly(shape, { stroke: look.edge, width: 1.3, alpha: 0.8 }))); // an open mouth has no line across it
    }
    // ---- the column rises out of the mouth itself. Nothing of it shows through the rock.
    if (ash > 0) { const ys = range(9, (i) => surf + i * 4), h = wall(surf, 1), side = range(121, (i) => { const x = lerp(-600, 600, i / 120); return [x, -Math.max(0, ground(x))]; }); g.with({ clip: [[-4e3, -4e3], [-4e3, 0], ...side.filter((p) => p[0] < -h), ...ys.map((y) => [-wall(y, 1), y]), ...[...ys].reverse().map((y) => [wall(y, 1), y]), ...side.filter((p) => p[0] > h), [4e3, 0], [4e3, -4e3]] }, () => column(g, look, [0, surf + 26 * clamp(ash * 4)], { size: 178 * smooth(ash), half: (HALF + 13 * clamp(ash * 1.6)) * smooth(clamp(ash * 4)), t, lean: 0.46, color: mix(mix(look.cream, look.slate, 0.25), mix(look.slate, look.rust, 0.3), s.night), a: clamp(ash * 3) * lerp(1, 0.55, s.night) })); }
    // ---- shreds of foam, thrown out faster and faster by the gas
    const shreds = Math.max(ash, fire * 0.8) * clamp((reach - 0.95) * 25); if (shreds > 0.02) for (let i = 0; i < 120; i++) { const u = (((i + 0.5) / 120 + t * 0.11) % 1 + 1) % 1, y = surf + TORN * KM - u ** 1.5 * (150 * shreds + 30), over = clamp((surf - y) / 120), x = spread(i, 111) * lerp(HALF - 4, 26 + 74 * over, clamp((surf + 16 - y) / 40)), r = (1.4 + 3.4 * hash(i, 112)) * smooth(clamp((1 - u) * 5)) * smooth(clamp(u * 12)) * smooth(clamp(shreds * 4)); if (r > 0.2) { const c = mix(core, mix(mix(look.basalt, look.rust, 0.35), mix(look.rust, hot, 0.35), s.night), clamp(u * 1.5 * (0.7 + 0.6 * hash(i, 114)))), turn = i + u * 7 * spread(i, 113), big = 1.15 * r; g.poly(shred(i, big, turn, [x, y]), { fill: c, stroke: look.edge, width: 0.9, join: "round" }); if (i % 3 === 0 && big > 4 * g.px) for (let e = 0; e < 4; e++) g.circle(polar(big * (e ? 0.42 : 0), e * 2.1 + turn, [x, y]), big * (0.1 + 0.09 * hash(i * 4 + e, 119)), { fill: shade(c, -0.45) }); } }

    // ---- the fountain at night. Every streak is the path of one lump of lava, thrown and falling back.
    if (fire > 0.02) g.glow([0, surf - 22 * fire], 105 * fire, core, 0.5 * fire);
    if (fire > 0.02) for (const [i, b] of BOMBS.entries()) {
      const p = flight(b, fire, surf + 10, ground), n = p.length - 1; if (n < 2) continue; const far = clamp(Math.abs(b.a) * 2.2);
      g.line(p, { stroke: mix(hot, look.rust, 0.25 + 0.4 * far), width: 0.8 + b.size * 0.8, alpha: 0.5 + 0.3 * hash(i, 77) }).line(p.slice(0, Math.max(2, Math.ceil(n * 0.42))), { stroke: mix(core, hot, far), width: 0.8 + b.size, alpha: 0.9 });
      const u = ((b.at + t * 0.17) % 1) * n, j = Math.min(n - 1, Math.floor(u)), q = [lerp(p[j][0], p[j + 1][0], u - j), lerp(p[j][1], p[j + 1][1], u - j)], a = smooth(clamp((n - u) * 1.2)) * smooth(clamp(u)); g.circle(q, (0.9 + b.size) * 2.7 * a, { fill: hot, alpha: 0.22 }).circle(q, (0.9 + b.size) * a, { fill: shade(core, 0.55) }); g.circle(p[n], 1.7 * b.size * fire, { fill: hot, alpha: 0.85 }).circle(p[n], 5 * b.size * fire, { fill: hot, alpha: 0.16 });
    }
    // ---- a lens slides in over the tip of the melt
    const slid = smooth(clamp(s.lens)), spot = [(env.tall ? 95 : clamp(0.6 * sees[2], 330, 560)) + (1 - slid) * (env.tall ? 330 : 1100), env.tall ? 101 : 62], glass = env.tall ? 54 : 158; if (s.lens > 0.005) {
      const tip = [0, level + 5], out = 1.13 * glass, d = Math.hypot(tip[0] - spot[0], tip[1] - spot[1]), to = Math.atan2(tip[1] - spot[1], tip[0] - spot[0]), k = Math.acos(clamp(out / d, 0, 1)), A = polar(out, to + k, spot), B = polar(out, to - k, spot), a = phase(s.lens, 0.75, 1); g.poly([tip, A, B], { fill: look.cream, alpha: 0.1 * a }).line([[tip, A], [tip, B]], { stroke: look.cream, width: 1.2, alpha: 0.6 * a });
      lens(g, look, spot, glass, { km: Math.max(0, (level - surf) / KM), tear: phase(Math.max(ash, fire), 0, 0.4), t, core }); }
    if (env.hands && !env.thumb) { const y = lerp(ROOFY - 6, surf, reach), km = Math.max(0, (y - surf) / KM), a = 1 - clamp(Math.max(blast, fire) * 5); if (a > 0) g.label(`${km.toFixed(1)} km down`, env.tall ? [0, -H - 34] : env.low ? [spot[0], spot[1] + 1.14 * glass + 20 * g.px] : [spot[0], spot[1] - 1.14 * glass - 24 * g.px], { size: env.tall || env.low ? 22 : 30, serif: true, italic: true, color: look.cream, alpha: a }); }
  },
  notes: {
    answer: "Two pushes. Melted rock is lighter than the solid rock around it, so the heavy rock sinks in and squeezes it upward. Closer to the surface, the water dissolved in the melt turns to bubbles of steam as the pressure drops. The bubbles swell, turn the melt to foam, and drive it out of the top of the volcano.",
    meet: [
      ["A soda bottle", "The gas is dissolved in the drink until you turn the cap and let the pressure go. Shake it first and the foam pushes the drink out, as it does in a volcano."],
      ["Pumice", "The stone for rough heels is volcanic foam that froze. It has so many bubbles that it can float on water."],
      ["Green sand", "Papakōlea, a beach in Hawaii, has green sand. The grains are olivine, the green crystal that makes up most of the rock right below the crust. These ones grew in melted rock, and waves washed them out of an old cone of ash."],
      ["A cornfield in Mexico", "In 1943 a crack opened in a farmer's field at Parícutin and began to throw out ash. By 1952 the hill of skins around it was 424 meters high."],
    ],
    number: ["3/4", "How much of the melt is bubbles, more or less, when the foam tears into ash. On this page the pipe is drawn many times too wide, so you can see inside it."],
    wrong: ["There is a sea of melted rock under our feet, and volcanoes are holes in the lid.", "The rock below the crust is solid almost everywhere. Only a small part of it melts, in a few places, and that part has to find its own way up."],
    about: { name: "Volcano", wiki: "https://en.wikipedia.org/wiki/Volcano" }, see: ["geology/subduction", "chemistry/solubility", "water/buoyancy", "chemistry/pressure-and-boiling"],
  },
};
