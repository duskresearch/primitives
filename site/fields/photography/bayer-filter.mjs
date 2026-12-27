// The lighthouse as the sensor really has it: one count to a cell, under red, green and blue panes. Then the sum that turns the counts into a color picture.
// One unit is a hundredth of a millimeter on the sensor, drawn upright. A cell is 12.5 units wide here, much larger than life.
import { clamp, hash, lerp, phase, polar, range, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { FILTER, colorAt, photo, print, shot, wells } from "./parts.mjs";

// ---- The field of cells: 64 wide, 67 deep. Its front left corner is the pivot when the view tips.
const C = 12.5, K = C / 20, I0 = 16, J0 = -2, COLS = 64, ROWS = 67, PX = I0 * C, PY = (J0 + 1) * C, FULL = 4095;
const close = (x, y, w, h) => [PX + (x - 200) * K, PY + (y + 20) * K, w * K, h * K]; // a frame near the corner
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), CH = { R: 1, G: 3, B: 5 };
const counts = new Map(), done = new Map();
/** What cell (i, j) counts: the light of its own color only, 0 to 1. */
function count(S, i, j) { const k = i * 4096 + j; let v = counts.get(k); if (v === undefined) { const c = colorAt(S, (i + 0.5) * C / 100, (j + 0.5) * C / 100); counts.set(k, (v = lin(parseInt(c.slice(CH[FILTER.at(i, j)], CH[FILTER.at(i, j)] + 2), 16) / 255))); } return v; }
/** The sum: a cell's own color as counted, and the other two as the average of the neighbors that did count them. */
function solve(S, i, j) {
  const out = {}; for (const f of "RGB") { if (FILTER.at(i, j) === f) { out[f] = count(S, i, j); continue; } let n = 0, t = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (FILTER.at(i + a, j + b) === f) { t += count(S, i + a, j + b); n++; } out[f] = t / n; } return out;
}
const hex = (v) => Math.round(clamp(srgb(v)) * 255).toString(16).padStart(2, "0");
function finished(S, i, j) { const k = i * 4096 + j; let v = done.get(k); if (!v) { const c = solve(S, i, j); done.set(k, (v = "#" + hex(c.R) + hex(c.G) + hex(c.B))); } return v; }
/** The color of a pane when that much light has passed through it. */
const lit = (look, f, v) => mix(mix(look.edge, FILTER[f], 0.16), shade(FILTER[f], 0.36), clamp(srgb(v) * 1.14) ** 1.65);

const QUAD = (i, j) => (i === 18 || i === 19) && (j === -4 || j === -5), HOME = [44, -20], NEAR = (i, j) => Math.abs(i - HOME[0]) <= 1 && Math.abs(j - HOME[1]) <= 1, HC = [(HOME[0] + 0.5) * C, (HOME[1] + 0.5) * C];
const ROUND = range(16, (i) => polar(1, (i / 16) * TAU)), SMOOTH = range(60, (i) => polar(1, (i / 60) * TAU)), MAG = 6.2, GLASS = 500;

export default {
  ask: "A camera's sensor can only count light. So where does the color in a photograph come from?",
  live: true, still: 3.1,
  opening: { pitch: 90, yaw: 0, up: 0, lens: 1, pure: 0, level: 0.62, rain: 0, quad: 0, spread: 0, wave: 150, pic: 0, loupe: 0, lx: 570, ly: -320 },
  frame: [200, -850, 800, 800], tall: [300, -860, 600, 840],
  title: { set: {}, frame: [200, -802, 735, 742], tall: [320, -850, 560, 838], room: [0.45, 0, 1, 1], at: "bl" },
  beats: [
    { say: "Light falls into the cells of the sensor, and each one counts what it catches. Red or blue, every bit adds the same to the pile. The count says how much, never which color.", set: { pitch: 27, yaw: -14, up: 16, lens: 0, pure: 1, rain: 1 }, frame: close(196, -112, 170, 190), tall: close(192, -100, 130, 185), at: "l" },
    { say: "So every cell gets a tiny pane of colored plastic. A red pane lets red light through and soaks up most of the green and the blue. Its cell counts mostly red.", set: { pitch: 27, yaw: -14, up: 1.9, lens: 0, pure: 1, rain: 1, level: 0.24 }, frame: close(196, -84, 132, 148), tall: close(193, -84, 100, 150), at: "l" },
    { say: "The panes repeat in squares of four: one red, one blue, two green. Green gets two because our eyes find most of their fine detail in green light.", set: { pitch: 58, yaw: -24, lens: 0, pure: 1, quad: 1 }, frame: close(196, -150, 215, 200), tall: close(194, -150, 160, 215), at: "l" },
    { say: "This is all the sensor knows about a lighthouse. Under a white stripe every pane is bright. Under the red stripe only the red ones are.", set: {}, frame: [390, -412, 420, 262], tall: [480, -420, 230, 330], at: "bl" },
    { say: "Each cell still lacks two colors. This one counted red. The camera borrows its green and its blue from the cells around it, by taking their average.", set: { spread: 1 }, frame: [HC[0] - 36, HC[1] - 36.5, 72, 73], tall: [HC[0] - 35.5, HC[1] - 40, 71, 80], at: "l" },
    { say: "Do that for every cell, and the mosaic becomes a photograph.", size: "l", set: { wave: 612 }, frame: [190, -862, 820, 862], tall: [330, -862, 540, 850], at: "r" },
    { say: "Only a third of the color in this picture was measured. The other two thirds the camera worked out, from the cells next door.", set: { wave: 1900, pic: 1 }, frame: [-1980, -1380, 3960, 2760], tall: [-1010, -1420, 2700, 2840], at: "l" },
  ],
  play: { say: "Slide the glass over the picture. White lights up every pane. Find a place that lights only the red ones, and one that lights almost none.", set: { wave: 1900, pic: 1, loupe: 1 }, frame: [-1980, -1380, 3960, 2760], tall: [-1725, -1560, 3450, 3120], at: "l" },
  handles: [{ keys: ["lx", "ly"], ranges: [[-1130, 1130], [-1000, 1000]], label: ["Move the glass across the picture", "Move the glass up and down the picture"], from: 8, value: (s, env) => { const S = shot(env.look), [i, j] = [s.lx, s.ly].map((v) => Math.floor(v / C)), q = solve(S, i, j), n = (v) => Math.round(v * FULL); return `Under the middle of the glass the cells count about ${n(q.R)} for red, ${n(q.G)} for green and ${n(q.B)} for blue, out of ${FULL}`; }, at: (s) => [s.lx + GLASS * 0.8, s.ly + GLASS * 0.8], drag: ([x, y]) => ({ lx: clamp(x - GLASS * 0.8, -1130, 1130), ly: clamp(y - GLASS * 0.8, -1000, 1000) }) }],
  thumb: 0, strip: [0, 2, 4, 6],
  draw(g, s, env) {
    const { look } = env, S = shot(look), t = env.t ?? 0;
    if (s.pic < 0.999) {
      const w = space(g, { yaw: s.yaw, pitch: s.pitch, at: [PX, PY] }), tip = s.pitch < 89.5;
      if (tip) wells(w, look, { cell: C, cols: COLS, rows: ROWS, lens: 0, lift: 4e6, level: (c) => s.level * (0.94 + 0.12 * hash(c, 3)) });
      w.paint([0, 0, 1], () => panes(g, w, look, S, s, env), { layer: 5 });
      if (s.rain > 0.004) w.paint([0, 0, 2], () => light(g, w, look, s, t), { layer: 6 });
      w.done();
    }
    if (s.pic > 0.002) {
      const u = phase(s.pic, 0.3, 1), R = [lerp(PX, -1800, u), lerp(-860, -1200, u), lerp(1000, 1800, u), lerp(PY, 1200, u)], W = R[2] - R[0], H = R[3] - R[1];
      g.with({ at: [(R[0] + R[2]) / 2, (R[1] + R[3]) / 2], scale: 10, alpha: phase(s.pic, 0.22, 0.42) }, () => print(g, look, { w: W / 10, h: H / 10, border: 11 * u, lift: u, draw: (_, box) => photo(g, look, S, box, { crop: [R[0] / 100, R[1] / 100, W / 100, H / 100] }) }));
    }
    if (s.loupe > 0.002) loupe(g, look, S, [s.lx + (1 - s.loupe) * 3400, s.ly + (1 - s.loupe) * 900]);
  },
  notes: {
    answer: "From tiny colored filters. A Bayer filter puts a red, green or blue pane over each cell of the sensor, so every cell counts mostly one color. The camera then fills in the two colors each cell is missing from the neighbors that did count them. Two thirds of the color in the picture is worked out this way.",
    meet: [
      ["Your phone", "Nearly every phone camera uses this pattern or a close cousin of it. Many newer ones put four neighboring cells under each pane."],
      ["Striped shirts", "When stripes are as fine as the cells, the borrowing goes wrong and rainbow ripples crawl over the cloth. It is one reason people are told to avoid thin stripes on television."],
      ["Mars", "The mast cameras on the Curiosity rover have Bayer filters, so its color views of Mars are filled in the same way as yours."],
      ["The Hubble telescope", "Hubble does without. It takes the same view several times in black and white, through one large filter after another, and the colors are combined later."],
    ],
    number: ["2 of 3", "How many of the color values in a photograph are worked out from neighbors. Only one in three is counted."],
    wrong: ["Every pixel in a camera sees full color.", "Each one sees red, green or blue. A camera sold as 24 megapixels has about 12 million green cells, 6 million red and 6 million blue."],
    about: { name: "Bayer filter", wiki: "https://en.wikipedia.org/wiki/Bayer_filter" }, see: ["optics/cone-cells", "optics/additive-color", "photography/photosite", "photography/noise"],
  },
};

/** A pane over every cell, back row first, and a round lens on each pane. */
function panes(g, w, look, S, s, env) {
  const p = w.p, O = p([0, 0, 0]), sub = (a) => [a[0] - O[0], a[1] - O[1]], X = sub(p([C, 0, 0])), Y = sub(p([0, C, 0])), Z = sub(p([0, 0, C])), v = env.view, sp = 1 + s.spread, near2 = 0.5 + 0.22 * s.spread, size = Math.hypot(...X) / g.px, shine = clamp((size - 8.4) / 2.6), tip = clamp((90 - s.pitch) / 20);
  const open = clamp(s.up / 0.8), at = (x, y, z) => [O[0] + X[0] * x + Y[0] * y + Z[0] * z, O[1] + X[1] * x + Y[1] * y + Z[1] * z], out = (q) => q[0] < v[0] - 40 || q[0] > v[2] + 40 || q[1] < v[1] - 40 || q[1] > v[3] + 40, late = [];
  // the open mouths of the cells, once the panes are off
  if (open > 0.01 || s.quad > 0.01) for (let r = ROWS - 1; r >= 0; r--) for (let c = 0; c < COLS; c++) { if (out(at(c + 0.5, r + 0.5, 0)) || (open < 0.01 && !QUAD(I0 + c, J0 - r))) continue; g.poly([at(c + 0.14, r + 0.14, 0), at(c + 0.86, r + 0.14, 0), at(c + 0.86, r + 0.86, 0), at(c + 0.14, r + 0.86, 0)], { fill: g.linear(at(c, r + 0.9, 0), at(c, r + 0.1, 0), [[0, look.edge], [1, mix(look.edge, look.light, 0.1 + 0.34 * s.level * s.rain)]]), stroke: mix(look.sea, look.silver, 0.25), width: 0.8 }); }
  const one = (c, r) => { const alone = NEAR(I0 + c, J0 - r) || env.tall ? 1 : 1 - phase(s.spread, 0.45, 0.95); if (alone >= 1) cell(c, r); else if (alone > 0.004) g.with({ alpha: alone }, () => cell(c, r)); }; // beside the words, only the nine cells stay
  let under = false; // first the shadows of the nine, then the bits of light on their way, then the panes
  const cell = (c, r) => {
    const i = I0 + c, j = J0 - r, f = FILTER.at(i, j), home = i === HOME[0] && j === HOME[1], x = HC[0] + ((i + 0.5) * C - HC[0]) * sp, y = HC[1] + ((j + 0.5) * C - HC[1]) * sp, cx = (x - PX) / C, cy = (PY - y) / C, q4 = QUAD(i, j);
    const z = s.up + Math.max(0, s.up - 1.9) * (1.1 * hash(c, 21) + 0.4 * hash(r, 22) + (0.5 * r) / ROWS) + (q4 ? 1.7 * s.quad : 0), m = at(cx, cy, z); if (out(m)) return;
    const f1 = clamp((s.wave - i * C) / 26), mine = NEAR(i, j), k = home ? 0.5 + 0.5 * s.spread : mine ? near2 : 0.5, th = q4 ? 0.14 + 0.16 * s.quad : 0.14, soft = Math.max(q4 ? 0 : 0.5 * s.quad, mine ? 0 : 0.82 * s.spread);
    let col = mix(lit(look, f, count(S, i, j)), FILTER[f], s.pure); if (f1 > 0) col = mix(col, finished(S, i, j), f1); if (home && s.spread > 0) col = mix(col, finished(S, i, j), phase(s.spread, 0.7, 1)); if (soft) col = mix(col, look.edge, soft);
    if (size < 17 && tip < 0.001 && !s.spread) { const e = (f1 > 0.98 ? -0.5 : 0.7 * (1 - f1)) * g.px, a = at(cx - 0.5, cy + 0.5, 0); g.ctx.fillStyle = col; g.ctx.fillRect(a[0] + e, a[1] + e, C - 2 * e, C - 2 * e); if (shine > 0 && f1 < 0.5) { g.ctx.fillStyle = shade(col, 0.22 * shine); g.ctx.fillRect(a[0] + C * 0.2, a[1] + C * 0.2, C * 0.3, C * 0.3); } return; }
    const quad = [at(cx - k, cy - k, z + th), at(cx + k, cy - k, z + th), at(cx + k, cy + k, z + th), at(cx - k, cy + k, z + th)], seam = f1 > 0.98 ? null : look.edge;
    if (tip > 0.02 && size > 8 && (r === 0 || s.up > 0.02 || q4)) { g.poly([at(cx - k, cy - k, z), at(cx + k, cy - k, z), quad[1], quad[0]], { fill: shade(col, -0.3), stroke: look.edge, width: 0.9 }); if (c === 0 || q4) g.poly([at(cx - k, cy - k, z), at(cx - k, cy + k, z), quad[3], quad[0]], { fill: shade(col, -0.45), stroke: look.edge, width: 0.9 }); }
    if (under) { for (let e = 0.02; e < 0.2; e += 0.022) g.poly(quad.map(([a, b]) => [a + e * C * 0.7, b + e * C * 1.3]), { fill: look.shadow, alpha: 0.15 * s.spread }); return; }
    if (seam) g.poly(quad, { fill: col, stroke: seam, width: size > 14 ? 1 : 0.6, alpha: 1 }); else g.rect(quad[3][0], quad[3][1], C + g.px, C + g.px, { fill: col });
    if (size > 26 && s.lens < 0.99 && f1 < 0.5) g.line([at(cx - k * 0.8, cy + k * 0.1, z + th), at(cx - k * 0.8, cy + k * 0.8, z + th), at(cx + k * 0.1, cy + k * 0.8, z + th)], { stroke: shade(col, 0.4), width: 1.6, alpha: 0.75 * (1 - s.lens) * (1 - soft) });
    const L = s.lens * (1 - f1) * (mine ? 1 : 1 - 0.7 * s.spread), big = 2 * k * (home ? 1 - 0.32 * s.spread : 1), lift = home ? 0.3 * s.spread : 0, circle = mine ? SMOOTH : ROUND;
    if (L > 0.01) g.with({ alpha: L }, () => { const R = (a, b, q) => at(cx + a * q * big, cy + lift + b * q * big, z + th + 0.16 * Math.max(0, b) * tip); g.poly(circle.map(([a, b]) => R(a, b, 0.45)), { fill: shade(col, 0.1), stroke: shade(col, -0.42), width: 0.8 }); if (shine > 0) g.poly(circle.map(([a, b]) => { const h = R(a, b, lerp(0.27, 0.36, s.spread)); return [h[0] - 0.05 * C * big, h[1] - 0.05 * C * big]; }), { fill: shade(col, 0.24 - 0.1 * s.spread), alpha: shine }); g.circle(at(cx - (0.17 + 0.08 * s.spread) * big, cy + lift + (0.18 + 0.08 * s.spread) * big, z + th), (0.075 - 0.03 * s.spread) * big * C, { fill: look.paper, alpha: 0.35 + 0.5 * count(S, i, j) }); });
  };
  for (let r = ROWS - 1; r >= 0; r--) for (let c = 0; c < COLS; c++) { const i = I0 + c, j = J0 - r; if ((s.quad > 0.01 && QUAD(i, j)) || (s.spread > 0 && NEAR(i, j))) late.push([c, r]); else one(c, r); }
  if (s.spread > 0.01) { under = true; late.filter(([c, r]) => NEAR(I0 + c, J0 - r)).forEach((q) => one(...q)); under = false; }
  if (s.spread > 0.3) carry(g, look, S, phase(s.spread, 0.3, 1), sp, env.t ?? 0);
  const mid = late.filter(([c, r]) => I0 + c === HOME[0] && J0 - r === HOME[1]); late.filter((q) => !mid.includes(q)).forEach((q) => one(...q)); mid.forEach((q) => one(...q));
  if (s.spread > 0.3) borrow(g, look, S, phase(s.spread, 0.3, 1), sp);
}

/** What the middle cell lacks comes to it in bits, out from under each neighbor and in under its own pane. The brighter the neighbor, the closer they follow. */
function carry(g, look, S, u, sp, t) {
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    if (!a && !b) continue; const i = HOME[0] + a, j = HOME[1] + b, col = FILTER[FILTER.at(i, j)], m = Math.round(3 + 5 * srgb(count(S, i, j))), p = (q) => [HC[0] + a * C * lerp(sp - 0.56, 0.78, q), HC[1] + b * C * lerp(sp - 0.56, 0.78, q)];
    g.line([p(0), p(1)], { stroke: col, thick: 2.6 * K, alpha: 0.2 * u, cap: "butt" });
    for (let k = 0; k < m; k++) { const q = (k / m + t * 0.22) % 1, c = p(q); g.glow(c, 4 * K, shade(col, 0.3), 0.5 * u).circle(c, 1.5 * K * u, { fill: shade(col, 0.42), stroke: look.edge, width: 0.8 }); }
  }
}
/** Every number is the real count. The middle cell shows its own, and beside it the two averages. */
function borrow(g, look, S, u, sp) {
  const num = (v) => String(Math.round(v * FULL)), sans = "Libre Franklin, Arial, sans-serif", sum = solve(S, ...HOME), own = { R: -1, G: 0, B: 1 };
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (a || b) g.type(num(count(S, HOME[0] + a, HOME[1] + b)), [HC[0] + a * C * sp, HC[1] + b * C * sp + 0.3 * K], 7.4 * K, { font: sans, weight: 600, fill: look.paper, alpha: phase(u, 0.1, 0.75) });
  const y = HC[1] + C * 0.64; for (const f of "RGB") { const x = HC[0] + own[f] * C * 0.62, k = f === "R" ? 1 : phase(u, 0.55, 1); g.with({ alpha: phase(u, 0, 0.4) * k }, () => g.rect(x - C * 0.29 + 0.25 * K, y - 4.4 * K + 0.6 * K, C * 0.58, 8.8 * K, { r: 1.6 * K, fill: look.shadow, alpha: 0.4 }).rect(x - C * 0.29, y - 4.4 * K, C * 0.58, 8.8 * K, { r: 1.6 * K, fill: mix(look.edge, FILTER[f], 0.5), stroke: shade(FILTER[f], 0.3), width: 1.2 }).type(num(sum[f]), [x, y + 0.2 * K], 4 * K, { font: sans, weight: 600, fill: look.paper })); }
}

/** Light in three colors, falling into the front row. Once there is glass in the way, only the matching color gets to the bottom. */
function light(g, w, look, s, t) {
  const glass = clamp((8 - s.up) / 5), hue = { R: shade(FILTER.R, 0.3), G: shade(FILTER.G, 0.3), B: shade(FILTER.B, 0.35) }, bed = -2.08 + ((s.level * 70) / 5) * 0.118, p = (x, y, z) => w.p([x * C, y * C, z * C]);
  if (glass > 0.01) for (let c = 0; c < 12; c++) { const f = FILTER.at(I0 + c, J0), a = p(c + 0.5, 0, s.up), b = p(c + 0.5, 0, 0); g.poly([p(c + 0.16, 0.2, s.up), p(c + 0.84, 0.2, s.up), p(c + 0.84, 0, 0), p(c + 0.16, 0, 0)], { fill: g.linear(a, b, [[0, alpha(hue[f], 0.42 * glass * s.rain)], [1, alpha(hue[f], 0.12 * glass * s.rain)]]) }); }
  g.with({}, () => { for (let k = 0; k < 170; k++) {
    const c = k % 11, f = "RGB"[Math.floor(k / 11) % 3], own = FILTER.at(I0 + c, J0) === f, x = c + 0.24 + 0.52 * hash(k, 31), y = 0.12 + 0.3 * hash(k, 32), u = (hash(k, 33) + t * (0.16 + 0.05 * hash(k, 34))) % 1, z = lerp(11, bed, u), stop = s.up + 0.16;
    let a = s.rain * Math.min(1, u * 7) * clamp((z - bed) / 0.25); if (!own && z < stop) a *= 1 - glass; if (a < 0.01) continue;
    const col = mix(look.light, hue[f], clamp(z + 0.4)), q = p(x, z < 0 ? 0 : y, z), e = p(x, z < 0 ? 0 : y, Math.min(z + 1.15, 11)); if (z < 1.2 && z > -1.2 && z + 1.15 > 0) e[0] = q[0];
    g.line([q, e], { stroke: g.linear(q, e, [[0, alpha(col, a)], [1, alpha(col, 0)]]), thick: 1.7 * K, cap: "round" }).circle(q, 1.15 * K, { fill: mix(col, look.paper, 0.3), alpha: a });
  } });
  // where the wrong colors end: a faint glow on the pane that soaked them up
  if (glass > 0.3) for (let c = 0; c < 11; c++) { const f = FILTER.at(I0 + c, J0); g.poly(ROUND.map(([a, b]) => p(c + 0.5 + a * 0.3, 0.5 + b * 0.3, s.up + 0.15)), { fill: hue[f], alpha: 0.5 * glass * s.rain }); }
}

/** A photographer's glass lying on the print. Through it: the cells before the sum. */
function loupe(g, look, S, [x, y]) {
  const R = GLASS, r = C * MAG;
  g.shadow([x + 40, y + 80], R * 1.3, R * 1.26, 0.75).circle([x, y], R * 1.17, { fill: g.linear([x - R, y - R], [x + R, y + R], [[0, shade(look.silver, 0.25)], [0.35, shade(look.silver, -0.15)], [0.6, shade(look.silver, -0.5)], [1, shade(look.silver, -0.05)]]), stroke: look.edge, width: 1.6 });
  g.line(range(90, (k) => [polar(R * 1.165, (k / 90) * TAU, [x, y]), polar(R * 1.105, (k / 90) * TAU, [x, y])]), { stroke: look.edge, width: 1, alpha: 0.6 }).circle([x, y], R * 1.09, { fill: mix(look.edge, look.ground, 0.5), stroke: look.edge, width: 1.2 });
  g.with({ clip: range(64, (k) => polar(R, (k / 64) * TAU, [x, y])) }, () => {
    g.rect(x - R, y - R, 2 * R, 2 * R, { fill: look.edge }); const n = R / r + 1;
    for (let j = Math.floor(y / C - n); j <= y / C + n; j++) for (let i = Math.floor(x / C - n); i <= x / C + n; i++) { const a = x + (i * C - x) * MAG, b = y + (j * C - y) * MAG; if (Math.hypot(a + r / 2 - x, b + r / 2 - y) > R + r * 0.8) continue; const v = count(S, i, j), col = lit(look, FILTER.at(i, j), v); g.rect(a, b, r, r, { fill: col, stroke: look.edge, width: 1 }).circle([a + r / 2, b + r / 2], r * 0.45, { fill: shade(col, 0.1), stroke: shade(col, -0.42), width: 0.8 }).circle([a + r * 0.45, b + r * 0.45], r * 0.27, { fill: shade(col, 0.24) }).circle([a + r * 0.34, b + r * 0.33], r * 0.075, { fill: look.paper, alpha: 0.35 + 0.5 * v }); }
    g.circle([x, y], R, { fill: g.radial([x, y], R, [[0, alpha(look.edge, 0)], [0.8, alpha(look.edge, 0)], [1, alpha(look.edge, 0.6)]]) });
  });
  g.arc([x, y], R * 0.93, Math.PI * 1.08, Math.PI * 1.42, { stroke: look.paper, thick: 13, alpha: 0.4, cap: "round" }).circle([x, y], R, { stroke: look.edge, width: 1.4 });
}
