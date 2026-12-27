// A small planet with a skin of air. Sunlight is six waves drawn at their true relative lengths, and every color, width and ripple follows from Rayleigh's law.
import { TAU, clamp, hash, lerp, mod, phase, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";
import { house, person, tree } from "./parts.mjs";

// ---- The physics
const WAVES = [0.65, 0.6, 0.56, 0.51, 0.45, 0.41]; // red to violet, in thousandths of a millimeter
const INK = WAVES.map((w) => wavelength(w * 1000));
/** How much of a color the air throws out of a beam coming straight down (its optical depth, Hansen and Travis 1974). */
const depth = (w) => 0.008569 * w ** -4 * (1 + 0.0113 * w ** -2 + 0.00013 * w ** -4);
/** How much air light crosses with the Sun at a height in degrees, counted in noon paths (Kasten and Young 1989). 38 at the horizon. */
const airs = (deg) => 1 / (Math.sin(rad(deg)) + 0.50572 * (deg + 6.07995) ** -1.6364);
const left = (w, m) => Math.exp(-depth(w) * m);
const THROWN = WAVES.map((w) => (0.41 / w) ** 4), SUM = THROWN.reduce((a, b) => a + b);
/** Which color a scattered wave has: drawn from the same law, so most are violet and blue, and a red one turns up now and then. */
const pick = (h) => { let q = h * SUM, i = 0; while (i < 5 && q > THROWN[i]) q -= THROWN[i++]; return i; };
const RGB = [0.63, 0.545, 0.455], OZONE = [0.0281, 0.0254, 0.0022]; // taken by 300 Dobson units of ozone (IUPAC 2004), which keeps the sky overhead blue at sunset
/** Light from one direction in the sky: sunlight weakened on its way in, scattered once, weakened on its way to the eye, with a little that was scattered twice. */
function light(elev, cos, sunAlt) {
  const m = airs(clamp(elev, 1.5, 90)), k = airs(clamp(sunAlt, 0, 90)), n = Math.abs(m - k) < 0.02 ? k + 0.02 : m, ph = 0.75 * (1 + cos * cos), halo = 0.005 * (1.64 - 1.6 * cos) ** -1.5;
  return RGB.map((w, i) => { const d = depth(w); return (ph * n * (Math.exp(-k * d) - Math.exp(-n * d)) / (n - k) + 0.15 * (1 - Math.exp(-n * d)) * (1 - Math.exp(-3 * d)) * Math.exp(-k * d * 0.05) + 0.06 * (1 - Math.exp(-n * d)) * Math.exp(-k * d * 0.4) + halo * Math.exp(-k * d)) * Math.exp(-OZONE[i] * Math.min(k, 12)); });
}
const hex = (v) => "#" + v.map((x) => Math.round(255 * clamp(x)).toString(16).padStart(2, "0")).join("");
/** Exposed like a photograph, with the colors as strong as they look to the eye. */
const film = (v, k, sat = 1.3) => { const M = Math.max(...v), f = 1 - Math.exp(-k * M), c = v.map((x) => lerp(1 - Math.exp(-k * x), (x / M) * f, 0.8) ** 0.52), m = (c[0] + 2 * c[1] + c[2]) / 4; return hex(c.map((x) => m + (x - m) * sat)); };
const gain = (sunAlt) => 1.15 / Math.max(...light(22, 0.2, sunAlt));

// ---- The place
const R = 300, C = [0, R], H = 104, EYE = [0, -16.4], DIP = 18.6;
const onTop = (deg, up = 0) => [Math.sin(rad(deg)) * (R + up), R - Math.cos(rad(deg)) * (R + up)];
const way = (deg) => [Math.cos(rad(deg)), Math.sin(rad(deg))];
/** The page angle of the Sun. On this small round planet the horizon lies well below eye level. */
const drawn = (s) => s.alt - s.dip * DIP * (1 - s.alt / 75);
const sunAt = (s) => { const d = way(drawn(s)); return [EYE[0] - d[0] * s.far, EYE[1] - d[1] * s.far]; };

/** The sky from inside the air. a: how much air there is. It pours in from the ground up, black above it. */
function sky(g, s, look, view, a) {
  if (a <= 0.002) return;
  const D = 150, dir = (x, y) => { const v = [(x - EYE[0]) / D, (EYE[1] + 40 - y) / D, 1], n = Math.hypot(...v); return v.map((q) => q / n); }, to = dir(...sunAt({ ...s, far: Math.min(s.far, 600) }));
  const k = gain(s.alt), sat = lerp(1.6, 1.3, clamp(s.alt / 12)), cols = Math.ceil((view[2] - view[0]) / g.px / 110), w = cols * g.px, n = 111, M = 14, tide = range(M + 1, (j) => phase(a * 1.8 - 0.8 * clamp((30 - lerp(view[1], view[3], j / M)) / (30 - view[1])), 0, 1));
  for (let i = 0; i < n; i++) { const x = view[0] + (i + 0.5) * w; g.rect(view[0] + i * w, view[1], w + g.px, view[3] - view[1], { fill: g.linear([0, view[1]], [0, view[3]], range(M + 1, (j) => { const v = dir(x, lerp(view[1], view[3], j / M)); return [j / M, mix(look.night, mix(film(light((Math.asin(v[1]) * 360) / TAU, v[0] * to[0] + v[1] * to[1] + v[2] * to[2], s.alt), k, sat), look.ground, 0.17), tide[j])]; })) }); }
}
/** The skin of air from outside: one disc, colored by how high the Sun stands over that place, thinning out into the night. With less air it sinks to the ground. */
function shell(g, look, air) {
  const N = 60, T = H * air, out = R + T; if (T < 1) return; const day = (e, q, k) => film(light(e, 0.3, q), gain(q) * k, 1.5), c = g.ctx.createConicGradient?.(0, C[0], C[1]);
  if (c) for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, up = (Math.asin(clamp(-(Math.cos(a) * D50[0] + Math.sin(a) * D50[1]), -1, 1)) * 360) / TAU, q = Math.max(up, 0); c.addColorStop(i / N, mix(look.night, day(40, q, 1.5), phase(up, -13, 14))); }
  g.circle(C, out - 1, { fill: c || day(40, 50, 1.5) }).circle(C, out, { fill: g.radial(C, out, [...range(17, (j) => { const h = j / 16; return [lerp(R, out, h) / out, alpha(look.night, 1 - Math.exp(-h * 1.05) * (1 - h) ** 0.8)]; })]) });
  g.circle(C, R + T * 0.34, { fill: g.radial(C, R + T * 0.34, range(9, (j) => [lerp(R, R + T * 0.34, j / 8) / (R + T * 0.34), alpha(day(7, 45, 1.2), 0.7 * (1 - j / 8) ** 1.8)])) });
}
function planet(g, look, s) {
  g.circle(C, R, { fill: g.radial(C, R, [[0, shade(look.soil, -0.55)], [0.7, shade(look.soil, -0.3)], [0.93, look.soil], [1, shade(look.soil, 0.1)]]) });
  for (const [r, k] of [[288, -0.4], [270, -0.5], [243, -0.55]]) g.poly(range(181, (i) => { const a = (i / 180) * TAU, q = r + 2.6 * Math.sin(a * 17 + r) + 1.6 * Math.sin(a * 41 + r * 2); return [C[0] + q * Math.cos(a), C[1] + q * Math.sin(a)]; }), { stroke: shade(look.soil, k), width: 1, alpha: 0.7, fill: alpha(shade(look.soil, -0.4), 0.16) });
  range(150, (i) => { const a = -150 + 300 * hash(i, 3), r = 1 + 2.6 * hash(i, 4) ** 2, p = onTop(a, -12 - 46 * hash(i, 5)); g.ellipse(p, r * 1.5, r, { fill: mix(look.storm, look.paper, 0.2 + 0.5 * hash(i, 6)), stroke: look.edge, width: 0.9 }, rad(a)); });
  const kinds = [look.grass, shade(look.grass, 0.2), shade(look.grass, -0.16), mix(look.sun, look.paper, 0.5), mix(look.grass, look.sun, 0.3)]; let a = -180, i = 0;
  while (a < 180) { const b = Math.min(180, a + 3 + 5 * hash(i, 8)), q = range(9, (k) => lerp(a, b, k / 8)), c = kinds[Math.floor(hash(i, 9) * 5)]; g.poly([...q.map((v) => onTop(v)), ...q.reverse().map((v) => onTop(v, -4.4))], { fill: c, stroke: shade(c, -0.45), width: 0.9 }); a = b; i++; }
  g.circle(C, R, { stroke: look.edge, width: 1.5 });
  const stand = (deg, draw) => g.with({ at: onTop(deg), rot: rad(deg) }, draw);
  for (const [deg, kind, h] of [[-52, "pine", 26], [-46, "round", 20], [-33, "poplar", 34], [-29, "poplar", 29], [-17.5, "round", 23], [-14.6, "round", 15], [12, "pine", 21], [14.6, "pine", 29], [29, "round", 25], [41, "poplar", 34], [54, "pine", 28], [62, "round", 22], [-70, "round", 22], [-63, "pine", 25]]) stand(deg, () => tree(g, look, { at: [0, 0], h, kind, seed: Math.round(deg * 3 + 200) }));
  stand(33.5, () => house(g, look, { at: [0, 0], w: 22 })); stand(-39.6, () => house(g, look, { at: [0, 0], w: 24, kind: "church" }));
  const shadeOn = s.up * 0.86; if (shadeOn > 0.01) { const d = D50, q = (k) => [C[0] + d[0] * k, C[1] + d[1] * k]; g.circle(C, R + 0.4, { fill: g.linear(q(-90), q(140), [[0, alpha(look.night, 0)], [0.4, alpha(look.night, 0.45 * shadeOn)], [1, alpha(look.night, shadeOn)]]) }); }
}

// ---- Light
const LONG = 7.2; // units of page to a thousandth of a millimeter of wave
/** One color of a beam from a to b, as a wave whose thickness is the light that is left. */
function strand(g, a, b, i, { off = 0, t = 0, keep = () => 1, size = 1, alpha: o = 1 }) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1 || o <= 0.004) return; const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]], v = g.env.view; let s0 = 0, s1 = L;
  for (const k of [0, 1]) if (Math.abs(d[k]) > 1e-6) { const p = (v[k] - 18 - a[k]) / d[k], q = (v[k + 2] + 18 - a[k]) / d[k]; s0 = Math.max(s0, Math.min(p, q)); s1 = Math.min(s1, Math.max(p, q)); }
  if (s1 - s0 < 0.5) return; const l = WAVES[i] * LONG * size, step = Math.max(l / 14, Math.min(l / 6, g.px * 1.6)), up = [], dn = [], amp = 0.72 * size;
  for (let q = s0; ; q = Math.min(s1, q + step)) { if (q > L / 2 && 0.84 * size * keep(q / L) < 0.22 * g.px) break; const f = (TAU * (L - q + t * 4)) / l, y = off + amp * Math.sin(f), m = (-amp * TAU * Math.cos(f)) / l, e = Math.hypot(1, m), w = Math.max(0.42 * size * keep(q / L), 0.0001), c = [a[0] + d[0] * q + n[0] * y, a[1] + d[1] * q + n[1] * y], N = [(n[0] - d[0] * m) / e, (n[1] - d[1] * m) / e]; up.push([c[0] + N[0] * w, c[1] + N[1] * w]); dn.push([c[0] - N[0] * w, c[1] - N[1] * w]); if (q >= s1) break; }
  g.poly([...up, ...dn.reverse()], { fill: INK[i], alpha: o });
}
/** Sunlight: white while its colors travel together, six waves side by side when they are drawn apart. */
function beam(g, look, a, b, { open = 1, t, W = 24, keep = () => 1, alpha: o = 1 }) {
  const c = shade(look.cloud, 0.6), k = 1 - open; if (k > 0.01) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = W * 0.62 * (0.3 + 0.7 * k), n = [(-(b[1] - a[1]) / L) * h, ((b[0] - a[0]) / L) * h], q = phase(k, 0, 0.7) * o; g.poly([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], { fill: g.linear([a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]], [[0, 0], [0.12, 0.1], [0.24, 0.4], [0.31, 0.95], [0.69, 0.95], [0.76, 0.4], [0.88, 0.1], [1, 0]].map(([u, v]) => [u, alpha(c, v * q)])) }); }
  if (open > 0.01) for (let i = 0; i < 6; i++) strand(g, a, b, i, { off: ((i - 2.5) * W * open) / 6, t, size: W / 24, keep: (u) => keep(i, u), alpha: phase(open, 0, 0.5) * o });
}
/** What one molecule throws out, seen from far off: ripple after ripple, widening and thinning. Their thickness is the light in them. */
function ripples(g, at, i, { t, k = 1, reach = 60, size = 1, gap = 20, light: on = THROWN[i], ink = INK[i] }) {
  const w = WAVES[i] * gap, far = reach * k; if (k <= 0.01) return;
  for (let j = 0; j * w < far; j++) { const q = (j + mod(t * 0.32 + i * 0.37, 1)) * w; if (q < far) g.circle(at, q, { stroke: ink, thick: 1.35 * size * on * (1 - (0.55 * q) / reach), alpha: clamp(q / 5) * (1 - q / far) ** 0.6 }); }
}
/** A molecule of nitrogen, rocking as the wave goes by, with the ripples it sends out. Their thickness is the light in them. */
function molecule(g, look, at, n, i, t, k, wide) {
  const l = WAVES[i] * LONG, f = (TAU * t * 4) / l, far = lerp(1.25, 2.7, wide) * l;
  for (let j = 0; j < 3; j++) { const q = mod(t * 4 / l + j, 3) * l * 0.9; if (q > 0.5) g.circle(at, q, { stroke: INK[i], thick: 0.62 * THROWN[i] * (1 - q / far * 0.5), alpha: k * 0.9 * clamp((q - 0.5) * 1.4) * clamp((far - q) / l) }); }
  const c = [at[0] + n[0] * 0.3 * Math.sin(f), at[1] + n[1] * 0.3 * Math.sin(f)], r = 0.62, body = mix(look.cloud, look.storm, 0.25);
  for (const e of [1, -1]) { const p = [c[0] + n[0] * 0.44 * e + 0.1 * e, c[1] + n[1] * 0.44 * e]; g.circle(p, r, { fill: g.radial(p, r * 1.15, [[0, shade(body, 0.7)], [0.5, body], [1, shade(body, -0.5)]], [p[0] - r * 0.35, p[1] - r * 0.4]), stroke: look.edge, width: 1.3 }); }
}
const D50 = way(50), N50 = [-D50[1], D50[0]], HIT = [128, 40.8], STAG = [0, 4.5, -3.5, 5.5, -3, 3.5];
const mol = (i) => [HIT[0] - D50[0] * (147 + STAG[i]) + N50[0] * (i - 2.5) * 4, HIT[1] - D50[1] * (147 + STAG[i]) + N50[1] * (i - 2.5) * 4];
const M0 = mol(0), MM = [(mol(2)[0] + mol(3)[0]) / 2, (mol(2)[1] + mol(3)[1]) / 2];
const foot = (x) => [x + 9, R - Math.sqrt(R * R - x * x) + 11], BEAMS = [-146, -58, 34].map(foot);
// molecules in the beams: how far up from the ground, and the color each is shown throwing. Blue and violet are drawn most often, as the air throws them most
const GLINTS = [[HIT, [[54, 4], [84, 5], [100, 0], [122, 4], [160, 4]]], [BEAMS[0], [[60, 4], [120, 5]]], [BEAMS[1], [[52, 5], [104, 4], [150, 1]]], [BEAMS[2], [[72, 4], [128, 5]]]];
/** Rays from all over the sky to the eye. Each starts where that line of sight meets a sunbeam. Every color comes equally often, as thick as the air throws it. */
const RAYS = range(32, (i) => {
  const a = rad(lerp(4, 176, i / 31)), u = [Math.cos(a), -Math.sin(a)], x = (p, q) => p[0] * q[1] - p[1] * q[0], at = [HIT, ...BEAMS].map((h) => x([h[0] - EYE[0], h[1] - EYE[1]], D50) / x(u, D50)).filter((r) => r > 34 && r < 230).sort((p, q) => p - q);
  const r = at.length ? at[Math.min(at.length - 1, i % 2)] : 200, near = [15, 24, 19][i % 3]; return { i: [4, 2, 5, 3, 4, 1, 5, 0][i % 8], from: [EYE[0] + u[0] * r, EYE[1] + u[1] * r], to: [EYE[0] + u[0] * near, EYE[1] + 2 + u[1] * near], n: hash(i, 34) };
});

export default {
  ask: "Sunlight is white and air is clear. So where does the blue come from?",
  live: true, still: 2.6,
  opening: { up: 1, air: 0, open: 0, mol: 0, all: 0, see: 0, ring: 0, fan: 0, main: 1, low: 0, alt: 50, dip: 0, far: 900, slim: 0 },
  frame: [-190, -165, 380, 300], tall: [-150, -200, 300, 330],
  title: { flood: "night", set: { air: 1, ring: 1 }, at: "tl", frame: [-165, -150, 330, 230], tall: [-82, -262, 200, 300], room: [0.12, 0.1, 1.06, 1.02], tallRoom: [0, 0.27, 1, 1] },
  beats: [
    { say: "First take the air away. Sunlight streams past, but none of it turns toward you, so the sky is black. It looks like that from the Moon, even at noon.", flood: "night", at: "l", set: {}, frame: [-55, -140, 230, 175], tall: [-82, -262, 200, 288] },
    { say: "Sunlight looks white, and it holds every color at once. Each color is a wave, long for red and short for violet.", flood: "night", at: "bl", set: { open: 1 }, frame: [M0[0] - 52, M0[1] - 26, 88, 62], tall: [M0[0] - 34, M0[1] - 32, 60, 74] },
    { say: "Now let in one molecule of air, in the path of a red wave. The wave rocks it slowly, and it gives off a faint red ripple. (The molecule is drawn hundreds of times too big.)", flood: "night", at: "tr", set: { open: 1, mol: 1 }, frame: [M0[0] - 6, M0[1] - 6.6, 15, 10], tall: [M0[0] - 5, M0[1] - 6, 9, 12] },
    { say: "A blue wave is shorter, so it rocks the molecule faster. The faster it rocks, the more light it throws off, in every direction. Blue makes over four times as much as red.", flood: "night", at: "bl", set: { open: 1, mol: 1, all: 1 }, frame: [MM[0] - 21, MM[1] - 15, 42, 30], tall: [MM[0] - 14, MM[1] - 17, 28, 34] },
    { say: "Fill the sky with air, drawn far too deep here. It throws blue out of every sunbeam. (It throws out even more violet, but sunlight holds less of that, and our eyes see it poorly.)", at: "tr", room: [0, 0, 0.667, 1], set: { up: 0, mol: 1, all: 1, air: 1, see: 1, ring: 1 }, frame: [-124, -120, 215, 146], tall: [-76, -196, 150, 226] },
    { say: "Blue light reaches you from every part of the sky.", size: "l", at: "r", set: { up: 0, air: 1, see: 1, fan: 1 }, frame: [-80, -104, 192, 134], tall: [-60, -158, 120, 180] },
    { say: "Near sunset, light comes in low and crosses about 20 times as much air as at noon. Its blue is thrown out on the way, into somebody else's daytime sky. Orange and red get through.", at: "tl", set: { up: 0, air: 1, low: 1, alt: 2, main: 0, dip: 0.15, far: 190 }, frame: [-150, -78, 178, 104], tall: [-141, -124, 160, 170] },
  ],
  play: { say: "Bring the Sun down until its light turns red. It stays nearly white until the last few degrees, where the air it crosses piles up.", at: "r", set: { up: 0, air: 1, low: 1, main: 0, alt: 27, dip: 1, far: 140, slim: 1 }, frame: [-160, -156, 212, 212], tall: [-158, -226, 190, 288] },
  handles: [{ key: "alt", min: 0, max: 55, label: "Height of the Sun above the horizon, in degrees", from: 8, at: (s) => sunAt(s), value: (s) => { const m = airs(s.alt), k = left(RGB[2], m) / left(RGB[0], m); return `The Sun is ${Math.round(s.alt)} degrees up. Its light crosses ${m < 10 ? m.toFixed(1) : Math.round(m)} times as much air as at noon and looks ${k > 0.45 ? "white" : k > 0.15 ? "yellow" : k > 0.03 ? "orange" : "red"}` ; } }],
  thumb: 0, strip: [1, 4, 6, 7],
  draw(g, s, env) {
    const { look, view, t } = env;
    g.flood(look.night); shell(g, look, s.air * phase(s.up, 0.5, 1)); sky(g, s, look, view, s.air * (1 - s.up));
    // ---- the Sun, as it looks through that much air
    const S = sunAt(s), m = airs(s.alt), W = lerp(28, 20, s.slim), F = Math.min(s.far, 420);
    if (s.far < 700) { const v = RGB.map((w) => left(w, m)), top = Math.max(...v), c = hex(v.map((x) => (x / top) ** 0.5)), body = mix(c, shade(look.sun, 0.7), 0.25); g.glow(S, 62, c, 0.7).circle(S, 14.5, { fill: g.radial(S, 15, [[0, shade(body, 0.55)], [0.65, shade(body, 0.12)], [1, body]], [S[0] - 4, S[1] - 5]) }); }
    // ---- blue thrown out of the beams in every direction
    if (s.ring > 0) GLINTS.forEach(([h, list], b) => { if (b && s.see <= 0) return; list.forEach(([q, i], j) => ripples(g, [h[0] - D50[0] * q, h[1] - D50[1] * q], i, { t: t + j * 0.7 + b, k: phase(s.ring, 0.3 + 0.08 * j, 0.75 + 0.05 * j) * (b ? s.see : 1), size: b ? 0.85 : 1, reach: b ? 60 : lerp(70, 38, s.see), ink: shade(INK[i], 0.3 * s.up) })); });
    // ---- sunbeams. Along each one the light left in a color follows the air crossed so far
    const sofar = (u, a, b, k = 24) => { let q = 0; const n = 30; for (let j = 0; j < n; j++) { const v = (j + 0.5) / n; if (v > u) break; const p = [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; q += Math.exp(-Math.max(0, Math.hypot(p[0] - C[0], p[1] - C[1]) - R) / k); } return q; };
    const rows = (a, b, m) => { const all = sofar(1, a, b), T = range(41, (j) => sofar(j / 40, a, b) / all); return (i, u) => { const q = clamp(u) * 40, j = Math.min(39, Math.floor(q)), f = lerp(T[j], T[j + 1], q - j); return left(WAVES[i], m * f * s.air); }; };
    const come = (h, k, far, w, o) => { if (k > 0.01) beam(g, look, [h[0] - D50[0] * far, h[1] - D50[1] * far], h, { open: s.open, t, W: w * k, ...o }); }; // a beam opens from a hairline, like a shutter
    { const near = [HIT[0] - D50[0] * 150, HIT[1] - D50[1] * 150], q = rows(near, HIT, 1); come(HIT, phase(s.main, 0.25, 0.9), 640, 24, { keep: (i, u) => q(i, 1 - ((1 - u) * 640) / 150) }); }
    BEAMS.forEach((h, j) => come(h, phase(s.see, j * 0.12, 0.6 + j * 0.12), 460, 15, { t: t + j, alpha: 0.85 }));
    // ---- the light that comes straight from the Sun to the eye. Low down it loses its short waves on the way
    const ld = way(drawn(s)), to = [lerp(-5, -2.5, s.slim), lerp(-13.4, EYE[1], s.slim)], lf = [to[0] - ld[0] * (F - 15 * s.slim), to[1] - ld[1] * (F - 15 * s.slim)], reach = phase(s.low, 0.05, 0.55);
    if (reach > 0.005) {
      const q = rows(lf, to, m), n = [-ld[1], ld[0]], shed = phase(s.low, 0.7, 1) * (1 - phase(s.slim, 0, 0.4));
      // each color sends out its ripples from the place where half of what it loses is gone
      if (shed > 0) for (const i of [5, 4, 3]) { const half = (1 + q(i, 1)) / 2; let u = 0; for (let j = 0; j < 40; j++) if (q(i, (j + 1) / 40) < half) { const a = q(i, j / 40), b = q(i, (j + 1) / 40); u = (j + (a - half) / (a - b)) / 40; break; } const y = ((i - 2.5) * W) / 6; ripples(g, [lerp(lf[0], to[0], u) + n[0] * y, lerp(lf[1], to[1], u) + n[1] * y], i, { t, k: shed, reach: 44, gap: 14, size: 0.8, light: 1 - q(i, 1) }); }
      beam(g, look, lf, [lerp(lf[0], to[0], reach), lerp(lf[1], to[1], reach)], { open: phase(s.low, 0.25, 0.75), t, W, keep: (i, u) => q(i, u * reach) });
    }
    planet(g, look, s);
    person(g, look, { at: [0, 0.4], h: 18, coat: look.sun });
    // ---- light from all over the sky, on its way to the eye
    if (s.fan > 0.01) for (const q of RAYS) { const k = s.low > 0 ? phase(s.fan, 0.4 + 0.3 * q.n, 0.8 + 0.2 * q.n) : phase(s.fan, 0.1 + 0.3 * q.n, 0.6 + 0.4 * q.n), P = (u) => [lerp(q.from[0], q.to[0], u), lerp(q.from[1], q.to[1], u)], on = lerp(0.12, 1, THROWN[q.i]) * (q.i === 5 ? 0.75 : 1); if (k > 0.01) strand(g, P(s.low > 0 ? 1 - k : 0), P(s.low > 0 ? 1 : k), q.i, { t, size: 1.15, keep: (u) => 1.25 * on * clamp(u * 7 + 0.1) * clamp((1 - u) * 7 + 0.1) }); }
    // ---- the molecules, drifting in from the right
    if (s.mol > 0.001) for (let i = 0; i < 6; i++) { const on = i ? s.all : s.mol, k = 1 - phase(on, 0.02 + i * 0.05, 0.6 + i * 0.05), p = mol(i), near = clamp((0.17 - g.px) / 0.06); if (near <= 0 || k >= 1) continue; molecule(g, look, [p[0] + k * 70, p[1] - k * 46], N50, i, t, (1 - k) ** 6 * phase(on, 0.85, 1) * near, s.all); }
  },
  notes: {
    answer: "It comes from the sunlight itself. Sunlight holds every color, and as it crosses the air, molecules throw short waves out of it far more than long ones, blue over four times as much as red. So blue light is scattered all over the sky, and it reaches your eyes from every direction.",
    meet: [
      ["The Moon", "There is no air to scatter light, so the sky is black in full sunshine. You can see it in the photographs the Apollo crews took on the ground."],
      ["Far mountains", "Distant hills look blue because the air between you and them is scattering blue light toward you too."],
      ["Blue eyes", "A blue iris has no blue pigment in it. The clear front layer scatters short waves back out, much as the air does."],
      ["Mars", "Its thin air is full of fine dust, which turns the daytime sky tan. Around the setting Sun, the sky is blue."],
    ],
    number: ["4.4 ×", "How much more light a molecule throws off from a blue wave (450 nanometers) than from an equally strong red one (650)."],
    wrong: ["The sky is blue because it reflects the sea.", "The sky is as blue over a desert as over an ocean. Some of the sea's color is a reflection of the sky."],
    about: { name: "Rayleigh scattering", wiki: "https://en.wikipedia.org/wiki/Rayleigh_scattering" }, see: ["design/atmospheric-perspective", "optics/dispersion", "optics/rainbow", "color/structural-color"],
  },
};
