import { clamp, hash, lerp, mod, phase, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { calipers, turned } from "./parts.mjs";
import palette from "./look.mjs";

// A tiled café front. The pavement is y = 0 and the wall runs off the page to the right. Tiles are 44 wide and 40 high, the gray line is 4.
const W = 44, GAP = 4, STEP = 44, ROWS = 10, LONG = 1760, TOP = -(ROWS * STEP + GAP);
const lineY = (k) => -(k * STEP + GAP / 2), shiftOf = (j, s) => (j % 2 ? s * W : 0); // line k runs under row k. Every second row slides.

// ---- What the eye makes of it: each cell compares a small patch with the patch around it. Two blurs, one taken from the other.
const erf = (x) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
const ramp = (x, sd) => 0.5 * (1 + erf(x / (sd * Math.SQRT2))), SMALL = 2.4, LARGE = 4.8, DARK = -0.38, LIGHT = 0.38; // brightness of a tile next to the gray line: jet is 0.18, gray 0.56, enamel 0.94
/** Brightness along a row, blurred: dark tiles start at 0, 88, 176 ... */
const along = (x, sd) => { const u = mod(x, 2 * W); let v = LIGHT; for (let i = -1; i <= 1; i++) v += (DARK - LIGHT) * (ramp(u - i * 2 * W, sd) - ramp(u - i * 2 * W - W, sd)); return v; };
/** How much of row j a blurred point at height y takes in. */
const inRow = (y, j, sd) => ramp(y + j * STEP + STEP, sd) - ramp(y + j * STEP + GAP, sd);
const seen = (x, y, s) => { const j0 = Math.floor(-y / STEP); let v = 0; for (let j = Math.max(0, j0 - 1); j <= Math.min(ROWS - 1, j0 + 1); j++) { const u = x - shiftOf(j, s); v += along(u, SMALL) * inRow(y, j, SMALL) - along(u, LARGE) * inRow(y, j, LARGE); } return v; };
/** The lean of one dash. It is the ridge of the picture above between two like tiles, followed from end to end. */
function leanOf(s) {
  const like = W * (1 - Math.abs(s)), a = Math.max(0, s) * W, b = a + like, end = 4; // tiles 0..W of the row below and s·W..(s+1)·W of the row above
  const ridge = (x) => { let best = 0, top = 0, sum = 0; for (let d = -5; d <= 5; d += 0.25) { const v = Math.max(0, seen(x, lineY(1) + d, s)); best += v * v * d; sum += v * v; top = Math.max(top, v); } return sum > 1e-9 ? best / sum : 0; };
  return like < 1 ? null : { like, end, y0: ridge(a - end), y1: ridge(b + end), show: clamp((like - 3) / 9) };
}

const GLASS = { w: 250, h: 150, y: -168 }, STRINGS = [2, 3], CAL = [1500, 372], GRIP = 5;

const slants = (v) => { const d = leanOf(v); return d && d.show >= 0.3 && Math.abs(d.y1 - d.y0) > 0.3; };
/** The same thing in words, for somebody who can't see the wall. Line 1 is the lowest gray line. */
function shiftSaid(v) {
  const d = leanOf(v), by = Math.round(Math.abs(v) * 100), way = v > 0 ? "right" : "left";
  if (by < 4) return "The dark tiles stand in columns, and every line looks level";
  if (!slants(v)) return `The tiles stand ${by < 97 ? "almost " : ""}like a checkerboard, and every line looks level`;
  return `Every second row is ${by} percent of a tile to the ${way}. The lowest line seems to ${d.y1 > d.y0 ? "fall" : "climb"} to the right, the next one to ${d.y1 > d.y0 ? "climb" : "fall"}`;
}

export default {
  ask: "Why do these level rows of tiles look tilted?",
  opening: { s: 0.5, string: 0, cal: 0, glass: 1900, lean: 0, all: 0 },
  frame: [-370, -470, 1000, 500], tall: [-215, -462, 420, 474],
  title: { set: {}, frame: [-262, -474, 860, 486], tall: [-215, -462, 420, 474], at: "bl", room: [0, 0.03, 1, 0.73], tallRoom: [0.0513, 0.06, 0.9487, 0.78] },
  beats: [
    { say: "The gray lines between the rows seem to slope, one up and the next one down. Every row looks like a long wedge.", at: "tl", set: {}, frame: [170, -466, 560, 330], tall: [180, -466, 260, 330], room: [0, 0.25, 1, 1] },
    { say: "Pull two strings tight along two of the lines and run calipers between them. The gap never opens and never closes. The rows are level.", at: "bl", set: { string: 1, cal: 1 }, frame: [205, -205, 400, 224], tall: [304, -297, 210, 262], room: null },
    { say: "Line up the dark tiles, and the slope is gone.", size: "l", at: "tl", set: { s: 0 }, frame: [-530, -500, 1000, 580], tall: [-215, -462, 420, 474], room: [0, 0, 1, 1] },
    { say: "The stagger makes the slope. Put it back and go close to one gray line. It passes between two dark tiles, then a dark and a light one, then two light ones.", at: "bl", set: {}, frame: [292, -91, 190, 112], tall: [310, -134, 116, 100], room: null },
    { say: "This glass shows what cells in your eye probably report. Between two dark tiles the gray line looks pale. One end runs into a light tile above, the other into a light tile below, and that makes a slanted dash.", at: "bl", set: { glass: 372 }, frame: [292, -91, 190, 112], tall: [330, -134, 116, 100] },
    { say: "The amber strokes follow the dashes. Along one line they all lean the same way. On the next line the tiles step the other way, and so does the lean.", at: "bl", set: { glass: 340, lean: 1 }, frame: [265, -186, 400, 204], tall: [325, -245, 180, 205] },
    { say: "Your brain joins the dashes into one long line, and keeps their lean. So a level line seems to climb or fall all the way along the wall.", at: "tl", set: { all: 1 }, frame: [120, -466, 620, 380], tall: [140, -466, 300, 420], room: [0, 0.28, 1, 1] },
  ],
  play: { say: "Slide the tiles. In three places every line looks level. Find them all, then make the lines tilt the other way.", at: "bl", set: { s: 0.5, glass: 322, lean: 0, all: 0 }, frame: [60, -330, 720, 330], tall: [232, -465, 330, 385], room: null },
  handles: [
    { key: "s", min: -1, max: 1, label: "How far every second row is shifted, in tiles", value: (s) => shiftSaid(s.s), from: 8, at: (s) => [330 + s.s * W, -(GRIP * STEP + 24)], drag: (p) => (p[0] - 330) / W },
    { key: "glass", min: 130, max: 420, label: "Place of the glass on the wall", value: (s) => `The glass covers tiles ${Math.floor(s.glass / W) + 1} to ${Math.floor((s.glass + GLASS.w) / W) + 1} of ${LONG / W}, and ${slants(s.s) ? "shows slanted dashes along the lines" : "shows no slanted dashes"}`, from: 8, at: (s) => [s.glass + GLASS.w / 2, GLASS.y - 5], drag: (p) => p[0] - GLASS.w / 2 },
  ],
  draw(g, s, env) {
    const { look, view } = env, [x0, y0, x1, y1] = view;
    if (y1 > 0) { g.line([[x0 - 2, 11], [x1 + 2, 11]], { stroke: shade(look.ground, -0.28), width: 1 }); }
    if (x0 < 0) { if (!env.tall) chair(g, look, [-318, 0]); table(g, look, [-128, 0]); }
    wall(g, look, view, s.s);
    if (s.all > 0) dashes(g, look, view, s.s, s.all, 0.62);
    if (s.glass < x1 + 20) glass(g, look, s, env);
    if (s.string > 0) {
      const ys = STRINGS.map(lineY), to = STRINGS.map((_, i) => lerp(-60, LONG, phase(s.string, i * 0.12, 0.5 + i * 0.12)));
      ys.forEach((y, i) => { if (to[i] > 0) g.line([[0, y + 2.4], [to[i], y + 2.4]], { stroke: look.shadow, thick: 1.4, alpha: 0.35 }).line([[0, y], [to[i], y]], { stroke: look.edge, thick: 3 }).line([[0, y], [to[i], y]], { stroke: look.iris, thick: 2, cap: "butt" }); });
      const x = lerp(...CAL, phase(s.cal, 0.35, 1)); if (x < x1 + 260) { g.with({ at: [3, 5], alpha: 0.18 }, () => calipers(g, { ...look, brass: look.shadow }, [x, ys[1]], [x, ys[0]], { side: 1, reach: 118, wide: 11 })); calipers(g, look, [x, ys[1]], [x, ys[0]], { side: 1, reach: 118, wide: 11 }); }
    }
  },
  notes: {
    answer: "The rows are level. Where the tiles are staggered, the thin gray line runs between like tiles and unlike tiles in turn. Cells in the eye seem to turn it into short dashes that all lean one way, and the brain joins them into one sloping line. Line the tiles up and the slope goes.",
    meet: [["Bristol, England", "Steve Simpson, who worked in Richard Gregory's laboratory, noticed it on the tiled front of a café at the bottom of St Michael's Hill. [A study](https://doi.org/10.1068/p080365) from the same laboratory in 1979 made the name stick."], ["Melbourne, Australia", "An office building in the Docklands, Port 1010, wears the pattern on its front. The lines between its rows are parallel."], ["An older drawing", "Hugo Münsterberg published a version in 1894, as a checkerboard with its rows pushed out of step."]],
    number: ["0°", "How far any of these rows is really tilted, however it looks."],
    wrong: ["The tiles must be cut slightly crooked.", "Every tile is the same rectangle and every line is level. Hold the edge of a sheet of paper along one and see."],
    about: { name: "Café wall illusion", wiki: "https://en.wikipedia.org/wiki/Caf%C3%A9_wall_illusion" }, see: ["perception/mach-bands", "optics/simultaneous-contrast", "perception/muller-lyer-illusion", "typography/baseline-grid"],
  },
};

/** The wall. Every tile is one flat color, and nothing touches the gray lines, because the effect lives there. */
function wall(g, look, [x0, , x1], s) {
  g.rect(5, TOP + 2, LONG, -TOP, { fill: look.shadow, alpha: 0.2 });
  g.rect(0, TOP, LONG, -TOP, { fill: look.gray });
  g.with({ clip: [[0, TOP], [LONG, TOP], [LONG, 0], [0, 0]] }, () => {
    for (let j = 0; j < ROWS; j++) { const at = shiftOf(j, s), y = -(j + 1) * STEP, from = Math.max(-2, Math.floor((x0 - at) / W)), to = Math.ceil((x1 - at) / W); if (to * W + at < 0) continue;
      const lo = Math.max(0, x0 - 2); g.rect(lo, y, Math.min(LONG, x1 + 2) - lo, W - GAP, { fill: look.enamel }); for (let i = from; i <= to; i++) if (mod(i, 2) === 0) g.rect(i * W + at, y, W, W - GAP, { fill: look.jet }); }
  });
  // a stone curb under it, a wooden rail above it and a post at its end
  g.rect(-20, 0, LONG + 20, 11, { fill: g.linear([0, 0], [0, 11], [[0, shade(look.gray, 0.42)], [0.25, shade(look.gray, 0.2)], [1, shade(look.gray, -0.1)]]), stroke: look.edge, width: 1.2 });
  g.rect(-20, TOP - 22, LONG + 20, 22, { fill: g.linear([0, TOP - 22], [0, TOP], [[0, shade(look.wood, 0.35)], [0.3, shade(look.wood, 0.06)], [0.62, shade(look.wood, -0.12)], [0.66, shade(look.wood, 0.12)], [1, shade(look.wood, -0.35)]]), stroke: look.edge, width: 1.3 });
  g.rect(-20, TOP, 20, -TOP, { fill: g.linear([-20, 0], [0, 0], [[0, shade(look.wood, 0.28)], [0.35, shade(look.wood, 0.05)], [0.7, shade(look.wood, -0.05)], [1, shade(look.wood, -0.35)]]), stroke: look.edge, width: 1.3 });
  g.line(range(7, (i) => { const x = -17 + i * 2.3, a = TOP + 20 + hash(i, 3) * 200; return [[x, a], [x + 0.4, a + 60 + hash(i, 4) * 130]]; }), { stroke: shade(look.wood, -0.4), width: 0.7, alpha: 0.6 });
}

/** Amber strokes along the dashes. The slope of each one is measured from the same picture the glass shows. */
function dashes(g, look, [x0, y0, x1, y1], s, k0, fat) {
  const d = leanOf(s); if (!d || d.show <= 0) return; const list = [], n = Math.ceil(LONG / W), ink = (q, k) => g.line(q, { stroke: look.edge, thick: 4.4 * fat * k, cap: "round", alpha: d.show }).line(q, { stroke: look.iris, thick: 2.6 * fat * k, cap: "round", alpha: d.show });
  for (let k = 1; k < ROWS; k++) { const y = lineY(k); if (y < y0 - 8 || y > y1 + 8) continue;
    // between rows k - 1 and k the upper row is shifted by +s or by -s, so the picture is mirrored on every second line
    const flip = k % 2 ? 1 : -1, first = Math.max(0, s) * W;
    for (let i = Math.max(0, Math.floor(x0 / W) - 1); i < n && i * W < x1 + W; i++) {
      const t = phase(k0, 0.25 + 0.5 * clamp((i * W - x0) / (x1 - x0)), 0.5 + 0.5 * clamp((i * W - x0) / (x1 - x0))); if (t <= 0) continue;
      const a = i * W + first - d.end, b = a + d.like + 2 * d.end, p = [a, y + flip * d.y0], q = [b, y + flip * d.y1]; if (a < 4) continue;
      const dash = [p, [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]];
      if (t < 0.2) ink([dash], t / 0.2); else list.push(dash); // a stroke that has only begun is thin, so none of them pops in
    } }
  if (list.length) ink(list, 1);
}

/** A pane that shows the wall the way those cells report it. */
let sheet = null, shown = "";
function glass(g, look, s, env) {
  const { w, h, y } = GLASS, x = s.glass, K = 2, nx = w * K, ny = h * K, key = `${x.toFixed(2)}|${s.s.toFixed(4)}`;
  const canvas = typeof OffscreenCanvas === "function"; if (!canvas) g.rect(x, y, w, h, { fill: look.gray }); else if (!sheet) sheet = new OffscreenCanvas(nx, ny);
  if (canvas && key !== shown) {
    const c = sheet.getContext("2d"), im = c.createImageData(nx, ny), rgb = range(256, (i) => { const t = i / 255, q = t < 0.5 ? mix(palette.jet, palette.gray, t * 2) : mix(palette.gray, palette.enamel, t * 2 - 1); return [1, 3, 5].map((k) => parseInt(q.slice(k, k + 2), 16)); });
    const rows = [0, 1].map((p) => [SMALL, LARGE].map((sd) => Float64Array.from({ length: nx }, (_, i) => along(x + (i + 0.5) / K - shiftOf(p, s.s), sd))));
    for (let v = 0; v < ny; v++) { const py = y + (v + 0.5) / K, m = [0, 0, 0, 0]; for (let j = 0; j < 5; j++) { m[(j % 2) * 2] += inRow(py, j, SMALL); m[(j % 2) * 2 + 1] += inRow(py, j, LARGE); }
      for (let u = 0; u < nx; u++) { const val = rows[0][0][u] * m[0] - rows[0][1][u] * m[1] + rows[1][0][u] * m[2] - rows[1][1][u] * m[3], q = rgb[Math.round(255 * clamp(0.5 + val * 3.1))], o = (v * nx + u) * 4; im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = 255; } }
    c.putImageData(im, 0, 0); shown = key;
  }
  g.rect(x - 2, y + 3, w + 13, h + 11, { r: 6, fill: look.shadow, alpha: 0.14 }).rect(x - 5, y + 1, w + 13, h + 6, { r: 6, fill: look.shadow, alpha: 0.24 });
  if (canvas) { g.ctx.save(); g.ctx.imageSmoothingEnabled = true; g.ctx.imageSmoothingQuality = "high"; g.ctx.drawImage(sheet, x, y, w, h); g.ctx.restore(); }
  if (s.lean > 0) g.with({ clip: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }, () => dashes(g, look, [Math.max(env.view[0], x - 20), y, Math.min(env.view[2], x + w + 20), y + h], s.s, s.lean, 0.8));
  const edge = (e) => [[x - e, y - e], [x + w + e, y - e], [x + w + e, y + h + e], [x - e, y + h + e]];
  g.poly([edge(5), edge(0)], { rule: "evenodd", fill: g.linear([x, y - 5], [x + w * 0.5, y + h + 5], [[0, shade(look.brass, 0.55)], [0.4, shade(look.brass, 0.1)], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.2 });
}

/** A bistro table seen from the side: marble top with a brass rim, turned iron foot, one small cup. */
function table(g, look, [x, y]) {
  const iron = shade(look.jet, 0.12), H = 208;
  g.shadow([x + 4, y + 3], 74, 6, 0.4);
  for (const k of [-1, 1]) { const leg = [[0, -34], [14, -31], [34, -16], [52, -5], [64, 0], [52, 1], [46, 0], [30, -8], [12, -18], [0, -20]].map(([a, b]) => [x + k * a, y + b]); g.poly(leg, { fill: k < 0 ? shade(iron, 0.16) : iron, stroke: look.edge, width: 1.1 }); }
  turned(g, look, [x, y - H + 10], [[26, 0], [24, 5], [9, 11], [6, 20], [8, 26], [5.5, 33], [5, 90], [6, 126], [9, 134], [6.5, 142], [10, 154], [12, 166], [8, 176], [5, 184]], iron);
  g.rect(x - 84, y - H, 168, 10, { r: 3, fill: g.linear([x - 84, 0], [x + 84, 0], [[0, shade(look.brass, -0.1)], [0.14, shade(look.brass, 0.65)], [0.3, look.brass], [1, shade(look.brass, -0.42)]]), stroke: look.edge, width: 1.3 });
  g.rect(x - 82, y - H - 4, 164, 5, { r: 2, fill: g.linear([x - 82, 0], [x + 82, 0], [[0, shade(look.enamel, 0.3)], [1, shade(look.enamel, -0.14)]]), stroke: look.edge, width: 1.2 });
  const t = y - H - 4, c = x + 26, cup = g.linear([c - 16, 0], [c + 16, 0], [[0, shade(look.enamel, -0.06)], [0.25, shade(look.enamel, 0.5)], [0.6, look.enamel], [1, shade(look.enamel, -0.34)]]);
  g.poly([[c - 24, t - 4.4], [c + 24, t - 4.4], [c + 14, t - 0.4], [c - 14, t - 0.4]], { fill: cup, stroke: look.edge, width: 1.1 });
  g.line(range(15, (i) => { const a = -1.35 + (i / 14) * 2.7; return [c + 15 + Math.cos(a) * 7.5, t - 18 + Math.sin(a) * 7]; }), { stroke: look.edge, thick: 4.4 }).line(range(15, (i) => { const a = -1.35 + (i / 14) * 2.7; return [c + 15 + Math.cos(a) * 7.5, t - 18 + Math.sin(a) * 7]; }), { stroke: shade(look.enamel, -0.1), thick: 2.6 });
  g.poly([[c - 16, t - 29], [c + 16, t - 29], [c + 15, t - 20], [c + 11, t - 10], [c + 7, t - 5], [c - 7, t - 5], [c - 11, t - 10], [c - 15, t - 20]], { fill: cup, stroke: look.edge, width: 1.2 }).line([[c - 15.4, t - 24.5], [c + 15.4, t - 24.5]], { stroke: look.iris, thick: 1.6 });
}

/** A bentwood café chair from the side. x is its back foot. */
function chair(g, look, [x, y]) {
  const rod = (pts, t, c = look.wood) => g.cord(pts.map(([a, b]) => [x + a, y + b]), t, c, { cap: "round", light: 0.5 }), curve = (p, n = 26) => range(n + 1, (i) => { const t = i / n, q = p.length - 1; let v = [0, 0]; for (let k = 0; k <= q; k++) { let b = 1; for (let m = 0; m < k; m++) b = (b * (q - m)) / (m + 1); b *= t ** k * (1 - t) ** (q - k); v = [v[0] + b * p[k][0], v[1] + b * p[k][1]]; } return v; });
  g.shadow([x + 52, y + 3], 62, 5, 0.34);
  const back = shade(look.wood, -0.22);
  rod(curve([[24, 0], [30, -70], [30, -128]]), 6.5, back); rod(curve([[88, 0], [86, -70], [82, -128]]), 6.5, back); // the far legs
  rod(curve([[14, -52], [40, -44], [72, -44], [95, -52]]), 5, back); // the hoop that ties the legs
  rod(curve([[28, -134], [22, -190], [6, -222], [-4, -244]]), 5.5, back); // the inner loop of the back
  rod(curve([[-4, 0], [18, -60], [30, -118], [14, -196], [-14, -268]], 40), 8.5); // one bent piece: back leg and back
  rod(curve([[110, 0], [102, -60], [97, -128]]), 7.5);
  const seat = [[16, -140], [102, -140], [107, -136], [105, -128], [100, -126], [18, -126], [13, -129], [12, -136]].map(([a, b]) => [x + a, y + b]);
  g.poly(seat, { fill: g.linear([0, y - 141], [0, y - 125], [[0, shade(look.wood, 0.45)], [0.35, shade(look.wood, 0.06)], [1, shade(look.wood, -0.35)]]), stroke: look.edge, width: 1.2 });
}
