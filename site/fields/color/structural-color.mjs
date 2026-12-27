import { clamp, hash, lerp, phase, polar, range, smooth, spread, TAU, through } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";
import { NM, linear, rgb, seen } from "./parts.mjs";

// The butterfly is 840 units across and 14 cm in life. Everything on the page is at that one scale: a scale of the wing is 0.1 mm, and U is one nanometer.
// The camera dives into the middle of the page, [0, 0]. So the butterfly sits where that is a clear patch of blue, and FULL keeps the middle in place.
const U = 6e-6, bodyAt = (tall) => (tall ? [-130, 20] : [-260, 40]), FULL = { room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] };
// The ridges, in nanometers: six shelves of chitin 80 thick, with gaps of 110 between them.
const T = 80, GAP = 110, N = 6, BASE = 500, PITCH = 800, NC = 1.56, WET = 0.36, half = (k) => lerp(345, 262, k / (N - 1)), shelf = (k, gap) => BASE + 60 + k * (T + gap);
/** The wave that comes back in step from every shelf: down through one shelf and one gap, and up again. */
const inStep = (gap, alc) => 2 * (NC * T + (1 + WET * alc) * gap);
/** What the wing sends back: a little brown from the pigment underneath, plus what the shelves return, added up wave by wave. */
const memo = new Map(), wing = (gap, alc, behind = 0) => { const key = [Math.round(gap), Math.round(alc * 30), Math.round(behind * 30)].join(); if (memo.has(key)) return memo.get(key); if (memo.size > 3000) memo.clear();
  const l0 = inStep(gap, alc), S = NM.map((n) => { let c = 0, s = 0; for (let k = 0; k < N; k++) { c += Math.cos((TAU * k * l0) / n); s += Math.sin((TAU * k * l0) / n); } const slope = Math.max(0, (n - 450) / 250); return lerp(0.025 + 0.06 * slope + (lerp(0.75, 0.6, alc) * (c * c + s * s)) / N / N, 0.1 + 0.4 * slope, behind); }), out = seen(S); memo.set(key, out); return out; };
const F = (x, ztop, w, h) => [x * U, -(ztop - 1000) * U, w * U, h * U];
// Light comes in at a slant, so every shelf turns a little of it back at a place of its own. Here is where, from the bottom shelf to the top one.
const HIT = 68, hitX = (k) => 170 - HIT * k;
const NAMES = [[400, "ultraviolet"], [440, "violet"], [492, "blue"], [508, "blue-green"], [562, "green"], [588, "yellow"], [625, "orange"], [700, "red"], [Infinity, "infrared"]], named = (nm) => NAMES.find((a) => nm < a[0])[1];

export default {
  ask: "Why is a butterfly blue when there is no blue in it?",
  live: true, still: 0.35,
  opening: { behind: 0, tip: 0, dark: 0, solo: 0, send: 0, join: 0, nm: 470, wet: 0, gap: GAP, alc: 0, moth: 0, roof: 0 },
  frame: [-695, -235, 880, 560], tall: [-565, -375, 880, 900],
  title: { set: {}, frame: [-695, -221, 872, 470], tall: [-485, -375, 720, 800], at: "bl" },
  beats: [
    { say: "Hold a morpho butterfly\nagainst bright glass\nand the blue is gone.", at: "tr", size: "l", set: { behind: 1 }, frame: [-720, -450, 1440, 900], tall: [-565, -1200, 1130, 2400], ...FULL },
    { say: "Up close, the wing is roofed with scales, each less than a tenth of a millimeter wide. The only pigment in them is brown.", at: "bl", flood: "blue", set: { roof: 1 }, frame: [-2.6, -1.6, 5.2, 3.2], tall: [-1.3, -2.8, 2.6, 5.6], ...FULL },
    { say: "Slice a scale and look at the cut end. It is combed into ridges, and every ridge is a stack of clear shelves.", at: "tl", flood: "night", set: { tip: 1, dark: 1, roof: 1 }, frame: [-1750 * U, -1290 * U, 3500 * U, 2760 * U], tall: [-1020 * U, -1960 * U, 2040 * U, 3440 * U] },
    { say: "Light comes down on one ridge. At every shelf a little of it turns back, and the rest goes on to the next.", at: "l", flood: "night", set: { tip: 1, dark: 1, solo: 1, send: 1 }, frame: F(-430, 2010, 860, 1240), tall: F(-350, 2010, 800, 1580) },
    { say: "For blue, the trip down to the next shelf and back is one whole wave long. So the returning waves rise and fall together, and add up to one strong wave.", at: "r", flood: "night", set: { tip: 1, dark: 1, solo: 1, send: 1, join: 1 }, frame: F(-430, 2760, 860, 1880), tall: F(-330, 2880, 860, 2450) },
    { say: "Red waves are longer. They come back out of step, and one shelf's push cancels another's pull.", at: "l", flood: "night", set: { tip: 1, dark: 1, solo: 1, send: 1, join: 1, nm: 690 }, frame: F(-430, 2760, 860, 1880), tall: F(-330, 2880, 860, 2450) },
    { say: "A drop of alcohol fills the gaps and slows the light in them. Now green waves come back in step. A dry wing is blue because its gaps fit blue waves.", at: "r", set: { wet: 1 }, frame: [-705, -440, 1410, 880], tall: [-287, -610, 574, 1220], ...FULL },
  ],
  play: { say: "Pull the top shelf up until the wing turns red. Then pull until it has no color at all.", at: "bl", flood: "night", set: { tip: 1, dark: 1, solo: 1, send: 1, join: 1, moth: 1, wet: 0 }, frame: F(-790, 3250, 4300, 2960), tall: F(-560, 4150, 2150, 3700) },
  handles: [{ key: "gap", min: 40, max: 240, label: "Gap between the shelves, in nanometers", value: (s) => `${Math.round(s.gap)} nanometers, and ${named(inStep(s.gap, s.alc))} waves come back in step`, from: 8, at: (s) => [half(N - 1) * U, -(shelf(N - 1, s.gap) + T / 2 - 1000) * U], drag: (p) => (1000 - p[1] / U - T / 2 - BASE - 60) / (N - 1) - T }],
  buttons: [{ name: "wetted", label: "Wet the shelves", from: 8, lasts: 1.6, set: { alc: 1 } }, { name: "dried", label: "Let them dry", from: 8, lasts: 1.6, set: { alc: 0 } }],
  draw(g, s, env) {
    const { look, view, t = 0 } = env, vw = view[2] - view[0], away = Math.max(Math.abs(view[0]), Math.abs(view[1]), Math.abs(view[2]), Math.abs(view[3])), whole = vw > 16 || away > 13, blue = wing(GAP, 0), body = bodyAt(env.tall), night = phase(s.dark, 0.72, 1);
    if (whole) { sash(g, look, phase(s.behind, 0.25, 1), view, body, env.tall ? [740, -350, -640] : [384, -900, -3000], blue); if (s.wet > 0.74) drop(g, look, body, phase(s.wet, 0.74, 1), env.tall ? 0.2 : 0.42); farTiles(g, blue, body, view); }
    else g.flood(blue);
    if (vw < 17 && vw > 0.12) tiles(g, look, blue, view, phase(vw, 17, 9) * phase(away, 26, 13));
    if (vw < 0.35) { if (night > 0) g.flood(look.night, { alpha: night }); ridges(g, look, s, view, blue, phase(vw, 0.34, 0.2), env, t); }
  },
  notes: {
    answer: "The wing is covered in ridges built like stacks of clear shelves, about a ten-thousandth of a millimeter apart. Each shelf sends back a little light. For blue, all those small returns line up and add. For other colors they fall out of step and cancel. The blue comes from the spacing, and the only pigment is brown.",
    meet: [["Blue eyes", "There is no blue pigment in a blue eye either. Fine particles in the iris scatter blue light back more than red."], ["Peacocks", "The feathers hold brown pigment, set in rows of tiny rods. The spacing of the rows changes along the feather, and the color changes with it."], ["The marble berry", "The African fruit Pollia condensata gets its metallic blue from stacked layers in its cell walls. Berries picked in the 1970s still shine in museum drawers."], ["Bank notes", "Ink that changes color when you tilt the note works by thin layers, which is why a photocopy cannot repeat it."]],
    number: ["80 nm", "The thickness of one shelf as drawn here. A human hair is about a thousand times thicker."],
    wrong: ["Anything blue must have something blue in it.", "In animals blue is nearly always built. Very few make a blue pigment, so most blue feathers, scales and eyes get their color from their shape."],
    about: { name: "Structural coloration", wiki: "https://en.wikipedia.org/wiki/Structural_coloration" }, see: ["optics/interference", "optics/diffraction"],
  },
};

const FORE = through([[14, -38], [84, -112], [204, -194], [322, -244], [400, -256], [420, -232], [398, -160], [374, -84], [350, -10], [250, 2], [130, 8], [18, 4]], 8, true), HIND = through([[14, -6], [120, -8], [240, 0], [330, 14], [372, 66], [376, 136], [340, 204], [270, 248], [196, 266], [126, 246], [70, 184], [30, 92]], 8, true);
// how far the blue reaches toward the edge: nearly to the front edge, less far at the tip and the outer edge
const inner = (pts, root, f) => pts.map((p) => { const a = Math.atan2(p[1] - root[1], p[0] - root[0]), k = f(a); return [root[0] + (p[0] - root[0]) * k, root[1] + (p[1] - root[1]) * k]; });
const FROOT = [16, -14], HROOT = [18, 14], BF = inner(FORE, FROOT, (a) => 0.955 - 0.18 * Math.exp(-(((a + 0.52) / 0.3) ** 2)) - 0.07 * Math.exp(-(((a + 0.1) / 0.3) ** 2))), BH = inner(HIND, HROOT, (a) => 0.94 - 0.1 * Math.exp(-(((a - 0.75) / 0.6) ** 2)));
const FCELL = [[172, -132], [186, -96]], HCELL = [[132, 58], [108, 96]], VF = [[300, -222], [372, -234], [394, -196], [384, -130], [368, -66]], VH = [[330, 18], [370, 84], [350, 172], [284, 236], [206, 262], [128, 240]];
/** A morpho from above. at: the middle of its body. k: its size. */
function butterfly(g, look, { at, k, color, behind = 0, wet, dark = false }) {
  const black = mix(mix(look.night, look.wood, 0.16), look.wood, behind * 0.4), only = !!wet, rim = dark ? mix(look.wood, look.steel, 0.4) : look.edge;
  for (const f of [1, -1]) {
    const P = (p) => [at[0] + f * p[0] * k, at[1] + p[1] * k], M = (l) => l.map(P); if (only && f < 0) continue;
    if (!only && !dark) for (const [d, a] of [[18, 0.07], [13, 0.09], [8, 0.11]]) for (const w of [HIND, FORE]) g.poly(M(w).map(([x, y]) => [x + d * k, y + d * 1.4 * k]), { fill: look.shadow, alpha: a * (1 - behind) });
    for (const [out, blue, veins, root, cell, tip] of [[HIND, BH, VH, HROOT, HCELL, [330, 210]], [FORE, BF, VF, FROOT, FCELL, [390, -210]]]) {
      if (!only) g.poly(M(out), { fill: g.linear(P(root), P(tip), [[0, shade(black, 0.1)], [1, shade(black, -0.1)]]), stroke: rim, width: 1.3 });
      const c = wet ?? color, sheen = lerp(1, 0.35, behind); g.poly(M(blue), { fill: g.linear(P([root[0] + (f > 0 ? 0 : 20), root[1]]), P(tip), [[0, shade(c, -0.3 * sheen)], [0.2, c], [0.52, c], [0.76, shade(c, 0.34 * sheen)], [1, shade(c, 0.02)]]) });
      const line = shade(mix(black, c, 0.25), -0.1); const [A, B] = cell, bow = (a, b, k) => range(11, (n) => { const u = n / 10, h = 4 * u * (1 - u) * k, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [lerp(a[0], b[0], u) + ((b[1] - a[1]) / l) * h, lerp(a[1], b[1], u) - ((b[0] - a[0]) / l) * h]; });
      const upper = bow(root, A, 9), lower = bow(root, B, -9); g.line([upper, lower, bow(A, B, 5), ...veins.map((q, n) => bow(n < 3 ? A : B, q, 7 - 2.6 * n)), bow(lower[6], tip[1] < 0 ? [300, -6] : [66, 178], tip[1] < 0 ? -7 : -5)].map(M), { stroke: line, thick: 1.8 * k, alpha: 0.75, cap: "round" });
      if (only) continue;
      // white marks along the dark margin
      const marks = tip[1] < 0 ? [[368, -232, 7], [382, -206, 5], [376, -172, 4.4], [366, -138, 3.6], [356, -104, 3.2], [318, -218, 6], [338, -196, 5]] : [[352, 92, 3.4], [350, 132, 3.6], [332, 172, 3.6], [302, 206, 3.4], [262, 230, 3.2], [218, 246, 3]];
      for (const [x, y, r] of marks) g.ellipse(P([x, y]), r * k, r * 0.72 * k, { fill: look.cream, alpha: 0.92 }, f * -0.5);
      // fringe on the outer edge
      const o = M(out), lo = tip[1] < 0 ? 38 : 28, hi = tip[1] < 0 ? 66 : 74; g.line(range(hi - lo, (i) => { const a = o[lo + i], b = o[lo + i + 1]; return i % 6 < 2 ? [a, b] : [a, a]; }), { stroke: look.cream, thick: 2.2 * k, alpha: 0.8 });
    }
  }
  if (only) return; const Q = (x, y) => [at[0] + x * k, at[1] + y * k], fur = mix(look.night, look.wood, 0.42);
  for (const f of [1, -1]) { const a = range(20, (i) => { const u = i / 19; return Q(f * (4 + 62 * u + 14 * u * u), -58 - 96 * u + 22 * u * u); }); g.line(a, { stroke: rim, thick: 1.8 * k, cap: "round" }).line(a.slice(-4), { stroke: rim, thick: 5 * k, cap: "round" }); }
  const ab = range(41, (i) => { const u = (i / 40) * TAU; return Q((9 + 4 * Math.sin(u * 0.5)) * Math.cos(u), 62 + 72 * Math.sin(u)); }); g.poly(ab, { fill: g.linear(Q(-13, 0), Q(13, 0), [[0, shade(fur, 0.12)], [0.35, shade(fur, 0.3)], [1, shade(fur, -0.4)]]), stroke: rim, width: 1.1 }).line(range(9, (i) => { const y = 14 + i * 13, w = 9.6 * Math.sqrt(1 - ((y - 62) / 74) ** 2); return range(7, (j) => Q(-w + (w * j) / 3, y + 3 * Math.sin((j / 6) * Math.PI))); }), { stroke: look.edge, width: 0.8, alpha: 0.6 });
  g.ellipse(Q(0, -18), 17 * k, 35 * k, { fill: g.radial(Q(-6, -30), 40 * k, [[0, shade(fur, 0.35)], [1, shade(fur, -0.3)]]), stroke: rim, width: 1.1 }).line(range(46, (i) => { const u = hash(i, 5) * TAU, r = 0.55 + 0.4 * hash(i, 6); return [Q(17 * r * Math.cos(u), -18 + 35 * r * Math.sin(u)), Q(17 * r * Math.cos(u) * 1.12, -18 + 35 * r * Math.sin(u) + 7)]; }), { stroke: shade(fur, 0.55), width: 0.7, alpha: 0.7 });
  g.circle(Q(0, -55), 10 * k, { fill: shade(fur, -0.1), stroke: rim, width: 1 }); for (const f of [1, -1]) g.ellipse(Q(f * 8, -58), 4.6 * k, 5.8 * k, { fill: look.edge, stroke: rim, width: 0.8 }).circle(Q(f * 8 - 1.5, -60), 1.3 * k, { fill: look.cream });
}
/** The butterfly, and a window that slides down behind it. Where bright glass is behind the wing, the light comes through it and the blue is gone. */
function sash(g, look, k, [x0, y0, x1, y1], body, [sill, bars, head], blue) {
  const rail = 44, pad = (y1 - y0) * 0.04, edge = lerp(y0 - rail, Math.min(sill, y1 + rail), k), glass = edge - rail, bar = mix(look.wood, look.cream, 0.32), w = x1 - x0 + 100;
  const across = (y, h) => g.rect(x0 - 50, y, w, h, { fill: g.linear([0, y], [0, y + h], [[0, shade(bar, 0.12)], [0.16, shade(bar, -0.1)], [0.8, shade(bar, -0.2)], [1, shade(bar, -0.45)]]), stroke: look.edge, width: 1.2 });
  if (k > 0) { for (const [d, a] of [[26, 0.05], [17, 0.07], [9, 0.09]]) g.rect(x0 - 50, edge, w, d, { fill: look.shadow, alpha: a }); across(glass, rail); }
  if (k <= 0 || glass < y1 + pad) butterfly(g, look, { at: body, k: 1, color: blue });
  if (k <= 0 || glass <= y0) return;
  const up = glass - (sill - rail), top = Math.max(y0 - 50, head + up); if (glass <= top) return;
  g.with({ clip: [[x0 - 50, top], [x1 + 50, top], [x1 + 50, glass], [x0 - 50, glass]] }, () => {
    g.rect(x0 - 50, y0 - 50, w, glass - y0 + 50, { fill: g.linear([0, -640], [0, 300], [[0, mix(look.cream, look.steel, 0.35)], [0.5, shade(look.cream, 0.3)], [1, shade(look.cream, 0.6)]]) });
    const x = body[0]; for (const y of [bars, bars - 640]) across(y + up, 30); across(head + up, rail);
    g.rect(x - 17, y0 - 60, 34, glass - y0 + 60, { fill: g.linear([x - 17, 0], [x + 17, 0], [[0, shade(bar, 0.1)], [0.2, shade(bar, -0.12)], [0.8, shade(bar, -0.2)], [1, shade(bar, -0.45)]]), stroke: look.edge, width: 1.2 });
    butterfly(g, look, { at: body, k: 1, color: wing(GAP, 0, 1), behind: 1 });
  });
}
/** Alcohol from a glass dropper, spreading over the wing. */
function drop(g, look, body, k, lean) {
  const c = [body[0] + 235, body[1] + 113], r = 158 * phase(k, 0.35, 1), tip = [c[0] + 20, c[1] - 96 - (1 - phase(k, 0, 0.35)) * 700], edge = range(80, (i) => polar(r * (1 + 0.06 * Math.sin((i / 80) * TAU * 3 + 1) + 0.035 * Math.sin((i / 80) * TAU * 7)), (i / 80) * TAU, c));
  if (r > 1) { g.with({ clip: edge }, () => butterfly(g, look, { at: body, k: 1, wet: wing(GAP, 1), color: "" })); for (const w of [BH, BF]) g.with({ clip: w.map((p) => [body[0] + p[0], body[1] + p[1]]) }, () => g.poly(edge, { stroke: shade(wing(GAP, 1), 0.5), width: 2, alpha: 0.8 })); }
  g.with({ at: tip, rot: lean }, () => {
    const glass = mix(look.steel, look.cream, 0.55), body = [[-2.6, 0], [-3.6, -44], [-15, -74], [-15, -250], [15, -250], [15, -74], [3.6, -44], [2.6, 0]];
    g.poly(body, { fill: glass, alpha: 0.5 }).poly([[-2.4, -1], [-3.2, -44], [-13, -74], [-13, -168], [13, -168], [13, -74], [3.2, -44], [2.4, -1]], { fill: mix(look.steel, look.blue, 0.1), alpha: 0.5 }).ellipse([0, -168], 13, 3.4, { fill: look.cream, alpha: 0.7, stroke: look.edge, width: 0.7 }).line([[-10, -78], [-10, -244]], { stroke: look.cream, thick: 3, alpha: 0.9 }).poly(body, { stroke: look.edge, width: 1.2 });
    g.poly(through([[-19, -244], [-20, -268], [-23, -300], [-24, -350], [-14, -392], [0, -400], [14, -392], [24, -350], [23, -300], [20, -268], [19, -244]], 6, false), { fill: g.linear([-24, 0], [24, 0], [[0, shade(look.red, 0.05)], [0.28, shade(look.red, 0.3)], [1, shade(look.red, -0.45)]]), stroke: look.edge, width: 1.2 }).rect(-20, -262, 40, 18, { fill: shade(look.red, -0.2), stroke: look.edge, width: 1.1, r: 3 });
  });
  const f = phase(k, 0.24, 0.4); if (f > 0 && f < 1) g.ellipse([tip[0] + 2, lerp(tip[1] + 6, c[1], f * f)], 8, 11, { fill: mix(look.steel, look.cream, 0.4), stroke: look.edge, width: 1 });
}
// The roof of scales is 0.58 across and 0.74 deep for each scale, on every size of the picture
const DX = 0.58, DY = 0.74, WIDE = 0.62;
/** The same scales from farther off: rows first, then patches, on the blue of the wing only. */
function farTiles(g, blue, body, [x0, y0, x1, y1]) {
  const n = ((x1 - x0) / DX) * ((y1 - y0) / DY), rows = phase(y1 - y0, 110, 36), bits = phase(n, 9000,4200); if (rows <= 0) return;
  for (const part of [BH, BF]) g.with({ clip: part.map((p) => [body[0] + p[0], body[1] + p[1]]) }, () => {
    if (bits > 0) for (let r = Math.floor(y0 / DY); r <= y1 / DY + 1; r++) for (let i = Math.floor(x0 / DX) - 1; i <= x1 / DX + 1; i++) { const id = i * 57 + r * 131, d = spread(id, 4); if (Math.abs(d) > 0.3) g.rect((i + (r & 1 ? 0.5 : 0)) * DX - WIDE / 2, r * DY + 0.42 - DY, WIDE, DY, { fill: shade(blue, d > 0 ? 0.6 : -0.6), alpha: 0.18 * bits * Math.abs(d) }); }
    g.line(range(Math.ceil((y1 - y0) / DY) + 2, (i) => { const y = (Math.floor(y0 / DY) + i) * DY + 0.42; return [[x0, y], [x1, y]]; }), { stroke: shade(blue, -0.6), thick: 0.12, alpha: 0.2 * rows });
  });
}
/** The scales, each 0.1 mm wide, their free ends lying over the row below. */
function tiles(g, look, color, [x0, y0, x1, y1], show) {
  if (show <= 0) return; const L = 1.25, r0 = Math.floor(y0 / DY) - 1, r1 = Math.ceil(y1 / DY) + 2, comb = phase((PITCH * U) / g.px, 2, 8);
  g.with({ alpha: show }, () => { for (let r = r1; r >= r0; r--) for (let i = Math.floor(x0 / DX) - 1; i <= Math.ceil(x1 / DX) + 1; i++) {
    const id = i * 57 + r * 131, mid = !i && !r, x = (i + (r & 1 ? 0.5 : 0)) * DX + (mid ? 0 : 0.05 * spread(id, 1)), y = r * DY + 0.42 + (mid ? 0 : 0.09 * spread(id, 2)), a = mid ? 0 : 0.07 * spread(id, 3), c = shade(color, mid ? 0 : 0.16 * spread(id, 4)), rot = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)], teeth = 3 + Math.floor(hash(id, 5) * 3), q = 12, w = (WIDE / 2) * (0.94 + 0.12 * hash(id, 6));
    const pts = [rot(-w * 0.8, -L), rot(-w * 1.02, -L * 0.4), rot(-w, -0.12), ...range(teeth * q + 1, (j) => { const u = j / (teeth * q), e = -1 + 2 * u; return rot(e * w, -0.12 * Math.abs(e) ** 3 + 0.062 * Math.abs(Math.sin(u * teeth * Math.PI)) - 0.02); }), rot(w, -0.12), rot(w * 1.02, -L * 0.4), rot(w * 0.8, -L)];
    g.poly(pts.map(([p, q]) => [p + 0.03, q + 0.045]), { fill: shade(color, -0.6), alpha: 0.5 }).poly(pts, { fill: c, stroke: shade(color, -0.68), width: 1.2 });
    g.poly([rot(-w * 0.94, -0.3), rot(-w * 0.94, -0.1), ...range(9, (j) => rot(lerp(-0.94, 0.94, j / 8) * w, -0.1 * Math.abs(lerp(-1, 1, j / 8)) ** 3 - 0.015)), rot(w * 0.94, -0.3), rot(0, -0.2)], { fill: shade(c, 0.42), alpha: 0.34 });
    g.line(range(5, (j) => [rot(lerp(-0.72, 0.72, j / 4) * w, -L * 0.62), rot(lerp(-0.72, 0.72, j / 4) * w, -0.46)]), { stroke: shade(c, 0.4), width: 0.7, alpha: 0.3 * (1 - comb) });
    // nearer still, every scale is combed into ridges
    if (comb > 0 && y > y0 - 0.1 && y - L < y1) { const n = Math.floor((w * 0.93) / (PITCH * U)), a0 = Math.max(-n, Math.floor((x0 - x - 0.1) / (PITCH * U))), m = Math.min(n, Math.ceil((x1 - x + 0.1) / (PITCH * U))) - a0; if (m > 0) g.line(range(m + 1, (j) => { const u = (a0 + j) * PITCH * U; return [rot(u, -L), rot(u, -0.045 - 0.1 * Math.abs(u / w) ** 3)]; }), { stroke: shade(c, 0.3), thick: PITCH * U * 0.5, alpha: 0.2 * comb, cap: "butt" }).line(range(m, (j) => { const u = (a0 + j + 0.5) * PITCH * U; return [rot(u, -L), rot(u, -0.045 - 0.1 * Math.abs(u / w) ** 3)]; }), { stroke: shade(c, -0.55), thick: PITCH * U * 0.2, alpha: 0.26 * comb, cap: "butt" }); }
  } });
}
/** The cut end of a scale. At tip 0 it is seen from above, as ridges running up the page. Tipped up, the cut face shows. All in nanometers. */
function ridges(g, look, s, view, blue, show, env, t) {
  if (show <= 0) return; const tip = phase(s.tip, 0.8, 1), solo = phase(s.solo, 0.12, 0.66) * phase(s.tip, 0.92, 0.99), P = ((90 - 77 * tip - 13 * solo) * Math.PI) / 180, cp = Math.cos(P), sp = Math.sin(P), hh = (1.15 * Math.max(Math.abs(view[1]), Math.abs(view[3])) + 0.15 * (view[3] - view[1])) / U, ends = env.tall ? 6200 : 2500, slab = phase(tip, 0.35, 1), front = -lerp(Math.max(hh, 2600), 2600, slab), rear = lerp(Math.max(hh, ends), ends, slab), gap = s.gap;
  const at = (x, y, z) => [x * U, -((z - 1000 * tip) * cp + y * sp) * U], box = (xa, xb, ya, za, yb, zb, o) => { const p = at(xa, yb, zb), q = at(xb, ya, za); g.rect(p[0], p[1], q[0] - p[0], q[1] - p[1], o); };
  const clear = shade(mix(look.cream, look.yellow, 0.26), -0.1), under = mix(look.wood, look.night, 0.35), tint = smooth(clamp((P * 57.3 - 24) / 55)), col = (c, k) => { const a = linear(c), b = linear(shade(blue, k)); return rgb(a.map((v, i) => lerp(v, b[i], tint))); }, xl = view[0] / U - 900, xr = view[2] / U + 900, step = PITCH * (1 + 14 * solo), first = Math.floor(xl / step), pen = 1.1, list = range(Math.min(160, Math.ceil(xr / step) - first + 1), (i) => (first + i) * step);
  g.with({ alpha: show }, () => {
    box(xl, xr, front, BASE, rear, BASE, { fill: col(shade(under, -0.25), -0.22 - 0.28 * tip) });
    box(xl, xr, front, 0, front, BASE, { fill: g.linear(at(0, front, BASE), at(0, front, 0), [[0, shade(under, 0.12)], [1, shade(under, -0.35)]]), stroke: look.edge, width: pen });
    if (tip > 0) { box(xl, xr, front, BASE - 70, front, BASE, { fill: clear, stroke: look.edge, width: pen, alpha: tip }); box(xl, xr, front, 60, front, 190, { fill: shade(clear, -0.12), stroke: look.edge, width: pen, alpha: tip }); for (let i = Math.floor(xl / 400); i < xr / 400; i++) { for (let j = 0; j < 3; j++) g.ellipse(at(i * 400 + 60 + 270 * hash(i * 3 + j, 6), front, 235 + 150 * hash(i * 3 + j, 7)), 34 * U, 20 * U * cp, { fill: shade(look.wood, -0.55), alpha: tip }); }
      for (let i = Math.floor(xl / 400); i < xr / 400; i++) { const x = i * 400 + 90 * spread(i, 4); box(x - 26, x + 26, front, 190, front, BASE - 70, { fill: shade(clear, -0.25), stroke: look.edge, width: 0.8, alpha: tip }); } }
    // close to one ridge, what lies under it sinks into the dark, and the clear shelves turn to glass
    if (solo > 0) { const a = at(0, front, BASE - 40), b = at(0, front, BASE - 330); g.rect(xl * U, a[1], (xr - xl) * U, at(0, front, -400)[1] - a[1], { fill: g.linear(a, b, [[0, alpha(look.night, 0)], [1, look.night]]), alpha: solo }); }
    for (let k = 0; k < N; k++) for (const x of list) { const z = shelf(k, gap), w = half(k), low = k ? shelf(k - 1, gap) + T : BASE, c = clear;
      if (cp > 0.01) box(x - 48, x + 48, front, low, front, z, { fill: g.linear([(x - 48) * U, 0], [(x + 48) * U, 0], [[0, shade(c, -0.05)], [1, shade(c, -0.4)]]), stroke: look.edge, width: 0.8 * clamp((96 * U) / g.px / 7) }); if (solo > 0) box(x - 44, x + 44, front, low, front, z, { fill: look.night, alpha: 0.68 * solo });
      const top = col(shade(c, 0.12), -0.34 + 0.09 * k), far = mix(top, shade(blue, -0.3), 0.92 * tip); if (sp > 0.0004) { box(x - w, x + w, front, z + T, rear, z + T, { fill: g.linear(at(0, front, z + T), at(0, rear, z + T), [[0, top], [0.22, mix(top, blue, 0.55 * tip)], [0.6, mix(top, blue, 0.9 * tip)], [1, shade(far, -0.35 * tip)]]), stroke: mix(look.edge, top, 0.35 * tint + 0.2), width: lerp(1, 0.8, tint), alpha: Math.min(1, sp / 0.02) }); if (k === N - 1) box(x - 30, x + 30, front, z + T, rear, z + T, { fill: shade(top, 0.25), alpha: 0.6 - 0.48 * tip }); }
      if (cp > 0.01) { const a = at(x - w, front, z + T), h = T * cp * U, r = Math.min(h * 0.45, 30 * U), wide = 2 * w * U, thin = clamp(h / g.px / 7); g.rect(a[0], a[1], wide, h, { r, fill: solo > 0 ? mix(look.night, c, 1 - 0.8 * solo) : c }).rect(a[0], a[1], wide, h, { r, fill: g.linear([0, a[1]], [0, a[1] + h], [[0, shade(c, 0.45)], [0.3, c], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1.2 * thin, alpha: 1 - 0.86 * solo });
        // glass is seen by its edges
        if (solo > 0) g.rect(a[0], a[1], wide, h, { r, stroke: shade(c, 0.3), width: 2, alpha: solo }).line([[a[0] + r, a[1] + h * 0.23], [a[0] + wide - r, a[1] + h * 0.23]], { stroke: shade(c, 0.8), thick: h * 0.1, alpha: 0.85 * solo, cap: "round" }).line([[a[0] + r, a[1] + h * 0.8], [a[0] + wide * 0.62, a[1] + h * 0.8]], { stroke: c, thick: h * 0.06, alpha: 0.35 * solo, cap: "round" }); }
    }
    // alcohol creeps into the gaps from the bottom up, and clings there with a hollow edge
    if (s.alc > 0) for (let k = 0; k < N; k++) { const f = phase(s.alc * N, k, k + 1.2); if (f <= 0) continue; const z = k ? shelf(k - 1, gap) + T : BASE, w = half(k ? k - 1 : 0) - 14, w2 = half(k) - 14, h = gap * (k ? 1 : 60 / gap) * f, side = (d) => range(9, (i) => { const u = i / 8; return at(d * (lerp(w, w2, u * f) - 34 * Math.sin(u * Math.PI)), front, z + h * u); });
      g.poly([...side(-1), ...side(1).reverse()], { fill: mix(look.steel, look.blue, 0.4), alpha: 0.62 }).line([side(-1), side(1)], { stroke: look.cream, width: 1.4, alpha: 0.75 }); }
  });
  if (s.send > 0 && solo > 0) waves(g, look, s, t, env);
}
/** The light at the ridge. Every wave is drawn from its own path: how far it has gone, through chitin, air or alcohol, counted in wavelengths. */
function waves(g, look, s, t, env) {
  const { gap, alc } = s, n2 = 1 + WET * alc, bottom = shelf(0, gap) + T, topZ = shelf(N - 1, gap) + T, own = s.moth > 0.5 || env.hands ? inStep(gap, alc) : s.nm, sees = own > 400 && own < 700, color = sees ? wavelength(own) : look.steel, end = topZ + 3400, Z0 = topZ + 110;
  const deep = (z) => { if (z >= topZ) return topZ - z; let d = 0, y = topZ; for (let k = N - 1; k >= 0 && y > z; k--) { const a = shelf(k, gap), b = Math.max(z, a); d += NC * (y - b); y = b; if (y <= z) break; const c = Math.max(z, k ? shelf(k - 1, gap) + T : BASE); d += n2 * (y - c); y = c; } return d; };
  const pt = (x, z) => [x * U, -(z - 1000) * U], beat = t / 2.6, A = 25, run = phase(s.send, 0.58, 1) * phase(s.tip, 0.96, 1), go = run * 2 * (end - bottom), hold = { cap: "round", join: "round" }, sway = (d) => A * Math.sin(TAU * (d / own - beat));
  const path = (z) => (z > topZ ? hitX(N - 1) - 0.36 * (z - topZ) : hitX(0) - (HIT * (z - bottom)) / (T + gap)), wave = (pts, w, c) => pts.length > 1 && g.line(pts, { ...hold, stroke: look.edge, thick: (w + 7) * U }).line(pts, { ...hold, stroke: c, thick: w * U });
  // down: a little thinner after every shelf. What gets past the last one ends in the brown.
  const low = Math.max(BASE, end - go);
  for (let k = N - 1; k >= -1; k--) { const a = k === N - 1 ? end : shelf(k + 1, gap) + T, b = Math.max(low, k < 0 ? BASE : shelf(k, gap) + T); if (a <= b) break; const m = Math.ceil((a - b) / 14); wave(range(m + 1, (i) => { const z = lerp(a, b, i / m); return pt(path(z) + sway(deep(z)), z); }), 8 + 1.9 * (k + 1), shade(color, 0.42)); }
  // and up again, one wave from each shelf
  const back = range(N, (k) => 2 * deep(shelf(k, gap) + T)), re = back.reduce((a, d) => a + Math.cos((TAU * d) / own), 0), im = back.reduce((a, d) => a + Math.sin((TAU * d) / own), 0), size = Math.hypot(re, im), lag = Math.atan2(im, re), meet = phase(s.join, 0, 0.55), rise = phase(s.join, 0.3, 1);
  // all of them added up
  const top = Math.min(lerp(Z0 + 300, end + 1800, rise), topZ + go - (end - topZ));
  if (rise > 0 && top > Z0 + 330) { const m = Math.ceil((top - Z0 - 290) / 14), W = lerp(11, 40, size / N), pts = range(m + 1, (i) => { const z = lerp(Z0 + 290, top, i / m); return [size * phase(z, Z0 + 290, Z0 + 560) * sway(lag * own / TAU - deep(z)), z, lerp(11, W, phase(z, Z0 + 290, Z0 + 520))]; });
    const band = (k, d = 0, o) => { const e = (q) => pts.map(([x, z, w], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return pt(x + ((b[1] - a[1]) / l) * w * (q * k + d), z - ((b[0] - a[0]) / l) * w * (q * k + d)); }); g.poly([...e(-0.5), ...e(0.5).reverse()], o); };
    const strong = size / N; if (sees) for (let k = 5.4; k > 1.3; k -= 0.6) band(k, 0, { fill: color, alpha: 0.05 * strong });
    band(1, 0, { fill: color }); band(0.2, -0.22, { fill: shade(color, 0.55), alpha: 0.75 }); }
  for (let k = 0; k < N; k++) {
    const from = shelf(k, gap) + T, reach = Math.min(lerp(end, Z0 + 350, meet), from + go - (end - from)); if (reach <= from + 10) continue; const m = Math.ceil((reach - from) / 14);
    wave(range(m + 1, (i) => { const z = lerp(from, reach, i / m); return pt(lerp(hitX(k), 0, meet * phase(z, Z0, Z0 + 330)) + (1 - meet * phase(z, Z0 + 90, Z0 + 350)) * sway(back[k] - deep(z)), z); }), 11, color);
    const c = pt(hitX(k) + sway(deep(from)), from + 2); g.circle(c, 30 * U, { fill: color, alpha: 0.3 }).circle(c, 13 * U, { fill: look.cream, stroke: look.edge, width: 1 });
  }
  const mark = run * smooth(s.join) * (1 - smooth(s.moth)); if (mark > 0) { const o = { stroke: look.cream, width: 2, alpha: mark * 0.85 }, z = topZ + 640; g.arrow(pt(path(z) - 95, z), pt(path(z - 230) - 95, z - 230), o).arrow(pt(250, z), pt(250, z + 230), o); }
  if (s.moth > 0.92) { const k = phase(s.moth, 0.92, 1), c = env.tall ? [890, 3250] : [2200, 1980], z = env.tall ? 1.6 : 3.15; butterfly(g, look, { at: pt(c[0] + (1 - k) * 7000, c[1]), k: z * U, color: wing(gap, alc), dark: true }); if (!sees && k > 0.98) g.with({ at: pt(330, topZ + 900), scale: g.px }, () => g.type(own < 420 ? "Ultraviolet" : "Infrared", [0, 0], 16, { fill: look.cream, anchor: "left" })); }
}
