import { clamp, hash, lerp, mod, phase, range, smooth, spread, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";
import { PAINT, STRANDS, at, grain, grainShape, linear, rgb, seen } from "./parts.mjs";

// The heap is 600 across. The slope faces the light, and G is the spot on it that the page goes into.
const A = 300, HI = 190, RY = 60, SLOPE = 0.6, G = [-142.5, -104.5], C = { blue: seen(PAINT.blue), yellow: seen(PAINT.yellow), red: seen(PAINT.red), white: seen(PAINT.white) };
const BACK = { wide: { yellow: [-400, -120, 0.94], red: [410, -110, 0.98] }, tall: { yellow: [-215, -250, 0.9], red: [225, -215, 0.9] } };
// One bundle of light among the grains, measured from G. It crosses five crystals before it finds a way out.
const PATH = [[-54.75, -176], [-9, 12], [3, 24], [13, 9], [27, 15], [29, -4], [74, -154]], EXTRA = 117.3, RIB = { gap: 1.05, thick: 0.95 };
const BAND = { x: 400, h: 76, lo: 420, hi: 680 }, bandY = (env) => (env.tall ? -985 : -480), slitAt = (nm) => lerp(-BAND.x, BAND.x, (nm - BAND.lo) / (BAND.hi - BAND.lo));
/** A surface in the light of one wavelength, or in white light, or anything between: light adds. */
const lit = (S, nm, white) => { const w = linear(wavelength(nm)), d = linear(seen(S)), k = at(S, nm) / 0.93; return rgb(d.map((v, i) => lerp(w[i] * k, v, white))); };

const DARK = { frame: [-720, -556, 1440, 676], tall: [-405, -1065, 810, 1195], room: [0, 0.02, 1, 0.75], tallRoom: [0, 0.085, 1, 0.81] };
/** What the reader sees in this light, in words. */
const told = (s) => { const n = Math.round(s.nm), name = n < 450 ? "violet" : n < 492 ? "blue" : n < 570 ? "green" : n < 590 ? "yellow" : n < 622 ? "orange" : "red", lights = ["yellow", "blue", "red"].filter((k) => at(PAINT[k], n) > 0.24), darks = ["yellow", "blue", "red"].filter((k) => at(PAINT[k], n) <= 0.24), list = (l) => l.join(" and "); return s.white > 0.5 ? "Every color of light: all three heaps show their own color" : `${n} nanometers, ${name} light. Bright: ${list(lights) || "none"}. Dark: ${list(darks) || "none"}`; };

export default {
  ask: "What makes blue powder blue?",
  live: true, still: 0.3,
  opening: { pour: 1, band: 1, ray: 0, deep: 0, more: 0, rays: 0, night: 0, white: 1, nm: 640, rig: 0 },
  frame: [-420, -330, 840, 420], tall: [-330, -430, 660, 640],
  title: { set: {}, frame: [-391, -288, 626, 391], tall: [-177, -470, 260, 562], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "This white light holds every color. It falls on a heap of blue powder, and mostly blue comes back.", at: "r", set: { pour: 0, ray: 1 }, frame: [-320, -400, 640, 500], tall: [-290, -910, 580, 990] },
    { say: "Follow it in. The powder is ultramarine, tiny broken crystals, drawn here thousands of times larger than life. Light passes right into them.", at: "l", set: { pour: 0, ray: 1, band: 0, deep: 0.45 }, frame: [G[0] - 34, G[1] - 40, 84, 76], tall: [G[0] - 34, G[1] - 48, 76, 92] },
    { say: "At every crossing, sulfur in the crystal swallows some red, orange and yellow light and turns it into a little warmth.", at: "l", set: { pour: 0, ray: 1, band: 0, deep: 0.74 }, frame: [G[0] - 22, G[1] - 21, 56, 54], tall: [G[0] - 16, G[1] - 22, 46, 60] },
    { say: "Blue light gets through, and bounces until it finds a way out.", at: "l", set: { pour: 0, ray: 1, band: 0, deep: 1 }, frame: [G[0] - 34, G[1] - 44, 90, 78], tall: [G[0] - 34, G[1] - 50, 80, 94] },
    { say: "Other powders swallow other colors. Yellow powder swallows blue and violet. Red powder swallows nearly everything but red and orange.", at: "bl", set: { pour: 0, ray: 1, deep: 1, more: 1, rays: 1 }, frame: [-720, -480, 1440, 570], tall: [-350, -980, 700, 1060] },
    { say: "Under red light alone, the blue heap goes black. It has no blue light to send back.", at: "bl", flood: "night", set: { pour: 0, more: 1, night: 1, white: 0, rig: 1 }, ...DARK },
    { say: "Ultramarine adds no color. It swallows most of the light, and blue gets away.", size: "l", at: "tl", flood: "night", set: { pour: 0, more: 1, night: 1, white: 1 }, frame: [-290, -335, 700, 437], tall: [-190, -330, 380, 440], room: [0, 0.045, 1, 1.045], tallRoom: [0, 0.27, 1, 1] },
  ],
  play: { say: "Slide the slit to choose the light. Find where yellow and red go dark but blue stays bright. Then match yellow with white paper.", at: "bl", flood: "night", set: { pour: 0, more: 1, night: 1, white: 0, rig: 1, nm: 604 }, ...DARK, tallRoom: [0, 0.085, 1, 0.73] },
  handles: [{ key: "nm", min: 430, max: 670, label: "Wavelength of the light, in nanometers", from: 8, at: (s, env) => [slitAt(s.nm) * (1 - s.white), bandY(env) + BAND.h / 2 + 12], drag: (p) => lerp(BAND.lo, BAND.hi, (p[0] + BAND.x) / (2 * BAND.x)), value: told }],
  buttons: [{ name: "all", label: "Let every color through", from: 8, lasts: 1.5, set: { white: 1 } }],
  draw(g, s, env) {
    const { look, view: [x0, y0, x1, y1], px, t = 0 } = env, m = smooth(s.night), vw = Math.min(x1 - x0, 1.6 * (y1 - y0)), steep = env.tall ? 1.5 : 1, back = env.tall ? BACK.tall : BACK.wide, col = (k) => lit(PAINT[k], s.nm, s.white);
    if (m > 0) { g.flood(look.night, { alpha: m }); room(g, look, s, m, env); }
    for (const [k, seed] of [["yellow", 21], ["red", 33]]) if (s.more > 0) {
      const [x, y, size] = back[k], u = phase(s.more, k === "red" ? 0.25 : 0, k === "red" ? 1 : 0.75), z = size * Math.cbrt(u); if (z < 0.02) continue;
      heap(g, look, { at: [x, y], k: z, color: col(k), seed, px, dark: m });
      if (u < 1) stream(g, look, { x, from: y - HI * z - 1100, to: y - HI * z, color: C[k], t, thin: phase(u, 1, 0.9) });
      ribbon(g, look, [x, y], size, PAINT[k], phase(s.rays, 0.35, 1), 0, steep);
    }
    heap(g, look, { at: [0, 0], k: 1, color: col("blue"), seed: 7, px, dark: m, view: s.deep > 0 && vw < NEAR && env.view });
    if (s.pour > 0) stream(g, look, { x: 0, from: -HI - 1100 * s.pour, to: -HI + 3, color: C.blue, t, thin: 1 });
    // close to the heap the wide band of light runs out, and one thin bundle comes down among the crystals
    const enter = phase(vw, 235, 165);
    ribbon(g, look, [0, 0], 1, PAINT.blue, s.ray, phase(1 - s.band, 0.04, 0.62), steep * phase(s.more, 0, 0.5));
    if (enter > 0 && s.deep > 0) inside(g, look, s.deep, enter);
  },
  notes: {
    answer: "A pigment gives things their color by swallowing some colors of light and letting the rest go. The blue pigment here is a powder of tiny crystals. It swallows red, orange, yellow and most green. What is left bounces between the crystals and comes back out, mostly blue. The powder adds no light of its own, so without blue light it looks black.",
    meet: [["Blue from a stone", "The best blue in medieval Europe was ultramarine, ground from lapis lazuli mined in Afghanistan. It could cost as much as gold."], ["Coarse and fine", "Azurite ground coarse is a deep blue. Ground fine it turns pale, because light leaves small grains before much has been swallowed."], ["Leaves", "Chlorophyll swallows red and blue light best. More of the green gets away, and that is the color you see."], ["Under the sea", "Water swallows red light first. A red fish deep down looks black or gray, because no red light reaches it to send back."]],
    number: ["4%", "The share of red light that the blue powder drawn here sends back. Of blue light it returns almost half."],
    wrong: ["Blue paint is blue, whatever the light.", "The powder only chooses among the colors that reach it. Under a pure red lamp, blue paint and black paint look alike."],
    about: { name: "Pigment", wiki: "https://en.wikipedia.org/wiki/Pigment" }, see: ["optics/dispersion", "optics/cone-cells", "optics/rainbow"],
  },
};

/** A heap of dry powder, lit from the upper left. at: the middle of its foot. k: its size. */
function heap(g, look, { at: [x, y], k, color, seed, px, dark = 0, view }) {
  const a = A * k, h = HI * k, r = RY * k, d = Math.asin(RY / HI), deep = lerp(1, 1.35, dark), tone = (u) => -0.1 - 0.13 * dark + 0.27 * Math.cos(u - 2.3) + 0.012 * Math.sin(u * 9 + seed) + 0.01 * Math.sin(u * 31 + seed * 2);
  const spot = (u, q) => [x + a * q * Math.cos(u), y + r * q * Math.sin(u) - h * (1 - q) + h * 0.035 * Math.exp(-((q / 0.05) ** 2))], n = 132, us = range(n + 1, (i) => lerp(-d, Math.PI + d, i / n)), rough = us.map((u, i) => spot(u, 1 + 0.0045 * spread(i, seed + 70) + 0.004 * Math.sin(u * 13 + seed) + 0.003 * Math.sin(u * 29 + seed * 3)));
  g.shadow([x + a * 0.16, y + r * 0.25], a * 1.12, r * 1.25, lerp(0.42, 0.8, dark));
  g.poly([spot(us[n], 0.06), ...[...rough].reverse(), spot(us[0], 0.06), spot(1.57, 0)], { fill: color });
  for (let i = 0; i < n; i += 2) { const c = shade(color, tone(us[i + 1]) * deep), e = i + 2; g.poly([spot(us[i], 0), spot(us[i], 0.06), rough[i], rough[i + 1], rough[e], spot(us[e], 0.06), spot(us[e], 0)], { fill: c, stroke: c, width: 0.7 }); }
  // the foot spreads a little, and loose grains roll out over the page
  const bit = (p, z, i) => { const w = hash(i, seed + 4) * TAU; return range(5, (j) => { const q = z * (0.7 + 0.5 * hash(i * 5 + j, seed + 9)); return [p[0] + q * Math.cos(w + j * 1.257), p[1] + q * 0.85 * Math.sin(w + j * 1.257)]; }); };
  const many = (count, off, lo, hi, z) => range(count, (i) => bit(spot(lerp(0.05, Math.PI - 0.05, hash(i, seed + off)), Math.sqrt(lerp(lo, hi, hash(i, seed + off + 1)))), z * k * (0.55 + hash(i, seed + off + 2)), i));
  const far = view ? phase(view[2] - view[0], 150, 220) : 1; if (far > 0) g.poly(many(800, 40, 0.014, 0.97, 1.5), { fill: shade(color, 0.42), alpha: 0.32 * far * (1 - 0.75 * dark) }).poly(many(900, 50, 0.014, 0.97, 1.5), { fill: shade(color, -0.55), alpha: 0.3 * far });
  const loose = range(90, (i) => bit([x + a * lerp(-1.22, 1.24, hash(i, seed + 60)), y + r * lerp(0.1, 1.3, hash(i, seed + 61))], (1.3 + 2.2 * hash(i, seed + 62)) * k, i)).filter(([p]) => { const e = Math.hypot((p[0] - x) / a, (p[1] - y) / r); return e > 1.0 && e < 1.32; });
  g.poly(loose, { fill: shade(color, -0.12), stroke: mix(look.edge, color, 0.3), width: 0.6 });
  const e = mix(look.edge, color, dark * 0.35); g.line([spot(us[0], 0), spot(us[0], 0.06), ...rough, spot(us[n], 0.06), spot(us[n], 0)], { stroke: e, width: 1.2 });
  if (view) crystals(g, look, color, view);
}
/** The crystals on the slope at G. They are always there, and come clear as the reader gets near. */
const NEAR = 268;
function crystals(g, look, color, view) {
  const r = 4.7, wide = Math.min(view[2] - view[0], 1.6 * (view[3] - view[1])), k = phase(wide, NEAR, 200), fine = phase(wide, 214, 180), soft = clamp(k * 5); if (k <= 0) return; const [vx0, vy0, vx1, vy1] = view, ux = 0.8575, uy = -0.5145, flat = shade(color, 0.12), sink = 9 * (1 - k), to = (c) => mix(flat, c, k);
  g.poly([[-480, 98], [0, -HI], [300, -10], [300, 300], [-480, 300]].map(([a, b]) => [a, b + 0.6 + sink]), { fill: to(shade(color, -0.58)), alpha: soft });
  for (const layer of [0, 1]) for (let j = 34; j >= 0; j--) for (let i = -24; i <= 40; i++) {
    const id = (i + 30) * 41 + j + layer * 4001, u = (i + (j % 2) * 0.5 + layer * 0.5) * 8 + 1.6 * spread(id, 3), v = 1.5 + j * 6.7 + (layer ? 0 : 5.2) + 1.4 * spread(id, 4) + sink, p = [G[0] + u * ux - v * uy, G[1] + u * uy + v * ux]; if (p[0] < vx0 - 9 || p[0] > vx1 + 9 || p[1] < SLOPE * p[0] - HI + 3 + sink || p[1] < vy0 - 9 || p[1] > vy1 + 9) continue;
    const c = shade(color, layer ? 0.1 * spread(id, 6) + 0.05 : -0.3), size = r * (0.78 + 0.42 * hash(id, 5)), rot = hash(id, 8) * TAU;
    if (fine < 1) { const q = grainShape(p, size, id, rot), m = [p[0] - 0.5, p[1] - 0.6]; g.poly(q, { fill: to(shade(c, -0.12)), alpha: soft, stroke: to(look.edge), width: 0.9 * k }).poly(q.map((z) => [lerp(m[0], z[0], 0.55), lerp(m[1], z[1], 0.55)]), { fill: to(shade(c, 0.14)), alpha: soft }); }
    if (fine > 0) grain(g, look, { alpha: fine, at: p, r: size, color: c, seed: id, rot, width: layer ? 1.1 : 0.8 });
  }
}
/** Colors of light side by side. left(nm, d) is how much is left after a distance d, and the band is drawn that wide. */
function bundle(g, pts, { gap, thick, left, reach = 1, start = 0 }) {
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = len.reduce((a, b) => a + b, 0);
  STRANDS.forEach((nm, i) => {
    const o = (i - 2.5) * gap, c = wavelength(nm), side = pts.map((p, j) => { const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)], q = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...q); return [p[0] - (q[1] / l) * o, p[1] + (q[0] / l) * o]; });
    let d = 0; const L = [], M = [], from = total * start, to = total * reach;
    for (let j = 0; j < len.length; d += len[j++]) { const p = side[j], q = side[j + 1], e = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / e, (q[0] - p[0]) / e], a = clamp((from - d) / len[j]), b = clamp((to - d) / len[j]); if (b <= a) continue; for (let k = 0; k <= 12; k++) { const u = lerp(a, b, k / 12), w = (thick * left(nm, d + len[j] * u)) / 2; if (w < thick * 0.022) break; const z = [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]; L.push([z[0] + n[0] * w, z[1] + n[1] * w]); M.push([z[0] - n[0] * w, z[1] - n[1] * w]); } }
    if (L.length > 1) g.poly([...L, ...M.reverse()], { fill: c });
  });
}
/** Light on a whole heap: six colors in, and of each the share that the powder sends back. */
function ribbon(g, look, [x, y], k, S, go, gone = 0, steep = 0) {
  if (go <= 0 || gone >= 1) return; const hit = [x - 128 * k, y - 62 * k], a = [hit[0] - lerp(393, 205, steep) * k, hit[1] - 1100 * k], b = [hit[0] + lerp(726, 330, steep) * k, hit[1] - 1100 * k], lay = { gap: 8.4 * k, thick: 7.6 * k };
  bundle(g, [a, hit], { ...lay, left: () => 1, reach: clamp(go * 2), start: clamp(gone * 2) }); if (go > 0.5) bundle(g, [hit, b], { ...lay, left: (nm) => at(S, nm) / 0.93, reach: clamp(go * 2 - 1), start: clamp(gone * 2 - 1) });
}
/** The same light, among the crystals. What each color loses, it loses a little at every step. */
function inside(g, look, deep, enter) {
  const pts = PATH.map(([a, b]) => [G[0] + a, G[1] + b]), len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = len.reduce((a, b) => a + b, 0), from = len[0] - 13, to = total - len[5] + 16, tail = 93.4, reach = (EXTRA + deep * (total - EXTRA - tail) + tail * phase(deep, 0.86, 1)) / total * enter;
  // what is swallowed warms the crystal it was swallowed in
  for (let i = 1; i < 6; i++) { const far = len.slice(0, i).reduce((a, b) => a + b, 0), k = phase(reach * total, far, far + 9) * enter; if (k > 0.01) { const c = mix(look.red, look.yellow, 0.4), r = 4.6 - i * 0.35; g.circle(pts[i], r, { fill: g.radial(pts[i], r, [[0, alpha(c, 0.85)], [0.45, alpha(c, 0.42)], [1, alpha(c, 0)]]), alpha: k * (1 - i * 0.12) }); } }
  bundle(g, pts, { ...RIB, reach, left: (nm, d) => (at(PAINT.blue, nm) / 0.5) ** (clamp((d - from) / (to - from)) * 1.0) });
}
/** A broken bit of powder. */
const crumb = (x, y, z, i) => { const w = hash(i, 99) * TAU; return range(5, (j) => { const q = z * (0.75 + 0.5 * hash(i * 5 + j, 100)); return [x + q * Math.cos(w + j * 1.257), y + q * Math.sin(w + j * 1.257)]; }); };
/** Powder falling in a thin stream. */
function stream(g, look, { x, from, to, color, t, thin }) {
  const L = to - from; if (L < 4 || thin <= 0) return; const w = (y) => (3.2 + 1.6 * Math.sin(y * 0.021 + 1)) * thin;
  const ys = range(60, (i) => from + (L * i) / 59); g.poly([...ys.map((y) => [x - w(y), y]), ...ys.map((y) => [x + w(y), y]).reverse()], { fill: g.linear([x - 5, 0], [x + 5, 0], [[0, shade(color, 0.12)], [1, shade(color, -0.35)]]), alpha: 0.9 });
  const near = Math.max(from, to - 620), span = to - near; g.poly(range(210, (i) => { const y = near + mod(hash(i, 91) * span + t * 620, span), u = x + spread(i, 92) * (5 + 6 * ((y - near) / 620)) * thin, z = 0.9 + 1.5 * hash(i, 93); return crumb(u, y, z, i); }), { fill: shade(color, -0.12) });
  g.poly(range(46, (i) => { const f = mod(hash(i, 95) + t * 1.7, 1), vx = spread(i, 96) * 58, px = x + vx * f, py = to - (46 * hash(i, 97) * f * 4 * (1 - f)) + Math.abs(vx * f) * 0.62, z = 1 + 1.4 * hash(i, 98); return crumb(px, py, z, i + 300); }), { fill: shade(color, 0.05) });
}
/** The dark room: white paper on the table, a rainbow thrown on a sliding card, and the light its slit lets through. */
function room(g, look, s, m, env) {
  const c = rgb(linear(wavelength(s.nm)).map((v, i) => lerp(v, linear(look.cream)[i], s.white))), wide = env.tall ? 455 : 720, cy = env.tall ? -80 : -50, ry = env.tall ? 200 : 165, x = slitAt(s.nm) * (1 - s.white), half = lerp(9, BAND.x, s.white), up = (1 - smooth(s.rig)) * -420, top = bandY(env), low = top + BAND.h / 2 + 24 + up;
  const rx = wide, disc = (k) => range(90, (i) => [rx * k * Math.cos((i / 90) * TAU), cy + ry * k * Math.sin((i / 90) * TAU)]);
  g.poly([[x - half, low], [x + half, low], [rx * 0.985, cy - ry * 0.12], [-rx * 0.985, cy - ry * 0.12]], { fill: g.linear([0, low], [0, cy], [[0, alpha(c, 0.62)], [0.35, alpha(c, 0.26)], [1, alpha(c, 0.1)]]), alpha: m });
  g.poly(disc(1), { fill: g.radial([0, cy], rx, [[0, c], [0.6, shade(c, -0.1)], [1, shade(c, -0.38)]]), alpha: m, stroke: shade(c, 0.2), width: 1.2 });
  if (s.rig <= 0) return; const y = top + up, H = 128, card = mix(look.night, look.steel, 0.34);
  g.with({ alpha: m }, () => {
    for (const [a, b, d] of [[x - half - 1500, x - half, -1], [x + half, x + half + 1500, 1]]) {
      g.rect(a, y - H / 2, b - a, H, { fill: g.linear([0, y - H / 2], [0, y + H / 2], [[0, shade(card, 0.16)], [1, shade(card, -0.22)]]), stroke: shade(card, 0.45), width: 1 });
      g.line(range(40, (i) => { const q = d < 0 ? b - 20 - i * 24 : a + 20 + i * 24; return [[q, y + H / 2], [q, y + H / 2 - (i % 5 === 4 ? 15 : 8)]]; }), { stroke: shade(card, 0.6), width: 0.9, alpha: 0.7 });
    }
    const stops = range(27, (i) => [i / 26, wavelength(lerp(BAND.lo, BAND.hi, i / 26))]), rain = g.linear([-BAND.x, 0], [BAND.x, 0], stops);
    g.rect(-BAND.x, y - BAND.h / 2 - 6, x - half + BAND.x, BAND.h, { fill: rain, alpha: 0.9 }).rect(x + half, y - BAND.h / 2 - 6, BAND.x - x - half, BAND.h, { fill: rain, alpha: 0.9 });
    g.rect(x - half, y - H / 2, half * 2, H, { fill: look.night }).rect(x - half, y - BAND.h / 2 - 6, half * 2, BAND.h, { fill: s.white > 0.02 ? rain : shade(wavelength(s.nm), 0.45) }).rect(x - half, y - H / 2, half * 2, H, { stroke: look.edge, width: 1.2 });
  });
}
