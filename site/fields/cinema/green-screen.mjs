import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, phase, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { camera, lamp, person, tripod } from "./parts.mjs";
import { greenness, keyed, raster, record, rgb, studio, town } from "./_green-screen.mjs";

// She walks on a treadmill in front of a green sheet. Units are hers: she is 140 tall, feet at 0,0,0. Seen from the front, the studio is the picture.
const C = 3, WALL = 170, FLOOR = -14, WIDE = 330, TALL = 372, R = Math.PI / 180, STEP = 12, BLUE = "#5b8fd0";
const view = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: 14, at: [0, 95] });
const MILL = [[-112, -34], [112, -34], [112, 34], [-112, 34]];
/** Pixels to pick out: where each one is in the picture, and where its enlarged copy goes. */
const PICKS = [{ from: [5.5, -36], to: [-38, -50] }, { from: [1.5, 24], to: [-38, 15] }, { from: [31, -14], to: [48, -30] }];
const WORD = ["skin", "coat", "sheet"];

export default {
  ask: "How does the computer know where she ends and the background begins?",
  live: true, still: 0.9,
  // edge: green left of this has not been swapped yet. hang: where the cloth begins. px: how far the picture has turned into pixels
  opening: { yaw: 0, edge: 900, hang: -330, px: 0, picks: 0, cam: 0, coat: 0 },
  frame: [-170, -116, 340, 226], tall: [-92, -170, 184, 300],
  title: { flood: "green", set: { edge: 30 }, frame: [-238, -116, 340, 226], tall: [-88, -165, 176, 300], room: [0, 0, 1, 1] },
  beats: [
    { say: "She walks on a treadmill in a studio. Behind her hangs a bright green sheet. Even the treadmill is painted green.", at: "l", set: { yaw: -34, cam: 1 }, frame: [-318, -262, 690, 500], tall: [-262, -330, 560, 640] },
    { say: "Up close, her picture is made of small squares called pixels. Each pixel is one color.", at: "r", flood: "green", set: { px: 0.8 }, frame: [-46, -72, 118, 84], tall: [-44, -92, 88, 116] },
    { say: "Every color is stored as three numbers: red, green and blue. In her skin and her coat, red is the biggest. On the sheet, green wins.", at: "r", flood: "green", set: { px: 0.82, picks: 1 }, frame: [-56, -80, 122, 130], tall: [-56, -92, 120, 150] },
    { say: "The computer checks the pixels one by one. Where green wins, it puts in the pixel from the same spot in another film.", at: "l", flood: "green", set: { px: 0.8, edge: 4 }, frame: [-46, -72, 118, 84], tall: [-44, -92, 88, 116] },
    { say: "Every green pixel is gone, and she never left the studio.", size: "l", at: "bl", flood: "edge", set: { edge: -330 }, frame: [-250, -122, 340, 250], tall: [-88, -165, 176, 300], room: [0, 0, 1, 1] },
    { say: "The computer has no idea where she ends. It only looks for green. Give her a green coat, and the town shows through her too.", at: "br", flood: "edge", set: { edge: -330, coat: 1 }, frame: [-90, -112, 180, 268], tall: [-66, -128, 132, 240], room: [0, 0, 1, 1] },
  ],
  play: { say: "Pull the sheet away by its brass pole. One of her coats still shows the town. Find out which.", at: "bl", flood: "edge", set: { edge: -330, hang: -38 }, frame: [-165, -118, 330, 262], tall: [-92, -165, 184, 300], room: [0, 0, 1, 1] },
  handles: [{ key: "hang", min: -84, max: 84, label: "Edge of the green sheet, from left to right", value: (s) => `The sheet still covers ${Math.round(((84 - s.hang) / 168) * 100)} percent of the picture`, from: 7, keeps: true, at: (s) => [s.hang, 6] }],
  choices: true, buttons: [{ name: "green", label: "Green coat", from: 7, lasts: 1.2, set: { coat: 1 }, says: "She wears the green coat, and the computer swaps it for the town along with the sheet" }, { name: "red", label: "Red coat", from: 7, lasts: 1.2, set: { coat: 0 }, says: "She wears the red coat, and the computer leaves it alone" }],
  draw(g, s, env) {
    const { look } = env, w = view(s, g), v = env.view, t = env.t ?? 0, steps = t * 6.5, along = steps * STEP, film = Math.floor(t * 12);
    const wall = look.green, floor = shade(look.green, -0.1), under = shade(look.green, -0.24), mill = shade(look.green, 0.1), front = Math.abs(s.yaw) < 0.01;
    const span = [Math.min(-60, v[0] - 4), Math.max(60, v[2] + 4)], foot = w.p([2, 0, 0]), night = (q = g) => { town(q, look, { along, span, frame: film }); q.shadow(foot, 34, 8, 0.42); };
    const base = w.p([0, WALL, FLOOR])[1], top = MILL.map(([x, y]) => w.p([x, y, 0])), low = MILL.map(([x, y]) => w.p([x, y, FLOOR]));
    // ---- the studio
    const open = s.hang > -329;
    if (open) {
      studio(g, look, { span, base });
      lamp(w, look, { at: [-126, 205, FLOOR], k: 0.62, h: 226, tilt: 20, layer: -6 });
      for (const x of [-58, -34]) w.tube({ points: [[x, 205, FLOOR], [x + 9, 235, 190]], r: 2.4, color: look.wood, layer: -7 });
      for (let i = 1; i < 9; i++) { const k = i / 9; w.tube({ points: [[-58 + 9 * k, 205 + 30 * k, FLOOR + 204 * k], [-34 + 9 * k, 205 + 30 * k, FLOOR + 204 * k]], r: 1.8, color: look.wood, layer: -6.9 }); }
    } else {
      const F = -300; w.face([[-WIDE, F, FLOOR], [WIDE, F, FLOOR], [WIDE, WALL - 30, FLOOR], [-WIDE, WALL - 30, FLOOR]], { flat: true, color: floor, edge: null, layer: -6 });
      const curve = range(9, (i) => { const a = (i / 8) * (Math.PI / 2); return [WALL - 30 + 30 * Math.sin(a), FLOOR + 30 - 30 * Math.cos(a)]; });
      curve.slice(1).forEach((q, i) => { const p = curve[i], k = mix(floor, wall, (i + 0.5) / 8); w.face([[-WIDE, ...p], [WIDE, ...p], [WIDE, ...q], [-WIDE, ...q]], { flat: true, color: k, edge: k, width: 1, layer: -5.9 }); });
      w.face([[-WIDE, WALL, FLOOR + 30], [WIDE, WALL, FLOOR + 30], [WIDE, WALL, TALL], [-WIDE, WALL, TALL]], { flat: true, color: wall, edge: null, layer: -6 });
      if (!front) {
        w.line([[-WIDE, F, FLOOR], [WIDE, F, FLOOR], [WIDE, WALL - 30, FLOOR], ...curve.map((q) => [WIDE, ...q]), [WIDE, WALL, TALL], [-WIDE, WALL, TALL], ...[...curve].reverse().map((q) => [-WIDE, ...q]), [-WIDE, F, FLOOR]], { stroke: look.edge, width: 1.3, layer: -5.8 });
        w.cylinder({ at: [-WIDE - 24, WALL, TALL + 2], axis: "x", r: 13, h: WIDE * 2 + 48, color: shade(look.green, -0.12), layer: -5.7 });
        for (const x of [-WIDE - 36, WIDE + 24]) w.cylinder({ at: [x, WALL, TALL + 2], axis: "x", r: 7, h: 14, color: look.brass, layer: -5.6 }).tube({ points: [[x + 6, WALL + 8, FLOOR], [x + 6, WALL + 8, TALL + 2]], r: 4, color: look.iron, layer: -6.5 });
      }
    }
    // the treadmill: a painted box, a belt that runs under her feet
    const belt = [[-98, -25], [98, -25], [98, 25], [-98, 25]].map(([x, y]) => w.p([x, y, 0])), seams = range(8, (i) => { const x = 98 - ((i * 24.5 + along) % 196); return [w.p([x, -25, 0]), w.p([x, 25, 0])]; });
    const treadmill = () => {
      g.poly([low[0], low[1], top[1], top[0]], { fill: under, stroke: look.edge, width: 1.1, alpha: 1 }); if (!front) g.poly(s.yaw < 0 ? [low[0], low[3], top[3], top[0]] : [low[1], low[2], top[2], top[1]], { fill: shade(under, -0.15), stroke: look.edge, width: 1.1 });
      g.poly(top, { fill: mill, stroke: look.edge, width: 1.1 });
      g.poly(belt, { fill: shade(look.green, -0.16), stroke: look.edge, width: 0.9 });
      g.line(seams, { stroke: shade(look.green, -0.45), width: 1, alpha: 0.8 });
      g.shadow(w.p([2, 0, 0]), 34, 8, 0.42);
    };
    if (s.edge > -329) w.paint([0, 0, 0], treadmill, { layer: -4 });
    // ---- the other film, wherever a green pixel has been swapped
    const swap = (x, i, j) => clamp((x - s.edge - 40 * (hash(i * 131 + j, 3) - 0.5)) / 12);
    w.paint([0, 0, 0], () => {
      if (open) { const h = range(40, (i) => [s.hang + 1.6 * Math.sin(i * 0.9), lerp(-430, 330, i / 39)]), millShape = [low[0], low[1], [low[1][0], top[1][1]], top[2], top[3], [low[0][0], top[0][1]]]; g.with({ clip: [...h, [span[1], 330], [span[1], -430]] }, () => night()); g.with({ clip: millShape }, () => night());
        // the seams of the treadmill are dark, not green, so the computer leaves them in the picture
        g.with({ clip: [[span[0], -430], ...h, [span[0], 330]] }, () => g.line([[...millShape, millShape[0]], [low[0], low[1]], [top[0], top[1]], [belt[0], belt[1], belt[2], belt[3], belt[0]], ...seams], { stroke: look.edge, width: 1.2, alpha: 0.7 })); return; }
      if (s.edge <= -329) return night(); if (s.edge > v[2] + 24) return;
      const x0 = Math.floor(Math.max(v[0], s.edge - 22) / C), x1 = Math.ceil(Math.min(v[2], s.edge + 36) / C), y0 = Math.floor(v[1] / C), y1 = Math.ceil(v[3] / C), cells = [], turning = { [wall]: [], [floor]: [], [under]: [], [mill]: [] };
      const far = x1 * C; if (far < v[2]) cells.push([[far, v[1] - 3], [v[2] + 3, v[1] - 3], [v[2] + 3, v[3] + 3], [far, v[3] + 3]]);
      const sq = (x, y, m, c = C) => [[x - m, y], [x + m, y], [x + m, y + c], [x - m, y + c]];
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const x = (i + 0.5) * C, y = j * C, u = swap(x, i, j); if (u <= 0) continue; cells.push([[i * C, y], [i * C + C + 0.05, y], [i * C + C + 0.05, y + C + 0.05], [i * C, y + C + 0.05]]); if (u < 1) turning[Math.abs(x) < 112 && y + C / 2 > top[3][1] && y < low[0][1] ? (y + C / 2 > top[0][1] ? under : mill) : y > base - 2 ? floor : wall].push(sq(x, y, (1 - u) * C * 0.5)); }
      if (cells.length) g.with({ clip: cells }, () => night()); for (const k in turning) if (turning[k].length) g.poly(turning[k], { fill: k });
    }, { layer: -3 });
    if (open) { const a = [s.hang, w.p([0, 150, TALL])[1]], b = [s.hang, 112]; w.paint([0, 0, 0], () => { g.line([a, b], { stroke: look.edge, thick: 5.4 }).line([a, b], { stroke: look.brass, thick: 4.2 }).line([[a[0] - 0.9, a[1]], [b[0] - 0.9, b[1]]], { stroke: shade(look.brass, 0.5), thick: 0.8 }); g.line([[s.hang, 0], [s.hang, 12]], { stroke: look.wood, thick: 5.6, cap: "butt" }); }, { layer: -2 }); }
    // ---- her
    const her = { at: [0, 95], h: 140, phase: steps / 8, coat: s.coat > 0.45 ? look.green : look.coat };
    const upTo = (up) => [...range(41, (i) => i).flatMap((i) => { const x = -60 + i * C, y = Math.round((up + 9 * (hash(i, 9) - 0.5)) / C) * C; return [[x, y], [x + C, y]]; }), [70, 140], [-60, 140]];
    w.paint([0, 0, 0], () => {
      if (s.coat <= 0.45) { person(g, look, her); if (s.coat > 0) g.with({ clip: upTo(lerp(100, -34, phase(s.coat, 0, 0.45))) }, () => person(g, look, { ...her, coat: look.green })); return; } // the green climbs her coat from the hem
      const wave = s.coat >= 0.999 ? null : upTo(lerp(100, -34, phase(s.coat, 0.45, 1)));
      keyed(g, (q) => person(q, look, her), () => night(), wave);
    }, { layer: 1 });
    // ---- the camera and a lamp, rolled in for the wide view
    if (s.cam > 0) { const off = 1 - s.cam; tripod(w, look, { at: [-20, -470 - 1500 * off, -30], h: 150, spread: 84, layer: 3 }); camera(w, look, { at: [-20, -470 - 1500 * off, 120], turn: [["z", 90]], k: 0.95, layer: 4 }); lamp(w, look, { at: [262 + 900 * off, -120, FLOOR], turn: [["z", 156]], k: 0.95, h: 262, tilt: 20, layer: 2.5 }); }
    w.done();
    if (s.px > 0) pixels(g, s, { look, v, tall: env.tall, night, her, swap, green: (x, y) => rgb(y > base ? floor : wall) });
  },
  notes: {
    answer: "It doesn't know. The computer checks every pixel of the picture for one thing: is green its strongest color? If so, it takes the pixel at the same spot from another film. In normal light, skin holds more red than green, so the person stays. Anything green she wears disappears with the sheet. This is called chroma key, and chroma is Greek for color.",
    meet: [
      ["Weather reports", "The presenter often points at an empty wall and checks a screen off to the side to see where the map is."],
      ["Superheroes", "In Spider-Man (2002), the hero was filmed against green and the Green Goblin against blue. The other way around, the Goblin would have vanished, and so would the blue parts of Spider-Man's suit."],
      ["Video calls", "Without a green sheet, software has to guess where your outline is. That is why hair and headphones flicker."],
      ["Blue screens", "Film crews used blue for decades. Green took over because video cameras record it best, which gives a cleaner edge. Television presenters also liked blue suits."],
    ],
    number: ["1940", "The Thief of Bagdad used a blue screen to let a genie out of a bottle. It won that year's Academy Award for special effects."],
    wrong: ["The computer finds the person and cuts them out.", "It never looks for a person. It looks for green, and keeps everything else."],
    about: { name: "Chroma key", wiki: "https://en.wikipedia.org/wiki/Chroma_key" }, see: ["photography/bayer-filter", "optics/additive-color", "design/vector-and-pixel"],
  },
};

/** The picture as the camera stores it. Each square is sampled from the drawing, then tested and swapped by its own three numbers. */
function pixels(g, s, { look, v, tall, night, her, swap, green }) {
  const reach = 150 * s.px * s.px, mid = [12, -24], i0 = Math.floor(Math.max(v[0], mid[0] - reach / 1.6) / C), i1 = Math.ceil(Math.min(v[2], mid[0] + reach / 1.6) / C), j0 = Math.floor(Math.max(v[1], mid[1] - reach) / C), j1 = Math.ceil(Math.min(v[3], mid[1] + reach) / C), nx = i1 - i0, ny = j1 - j0;
  if (nx < 1 || ny < 1) return;
  const A = raster(record(look, (q) => person(q, look, her)), i0 * C, j0 * C, nx, ny, C, green), cut = s.edge < v[2] + 20, B = cut ? raster(record(look, night), i0 * C, j0 * C, nx, ny, C, () => rgb(look.night)) : null, css = (p) => `rgb(${p.map((x) => Math.round(clamp(x, 0, 255))).join(",")})`, line = alpha(look.edge, 0.34);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i0 + i + 0.5) * C, y = (j0 + j + 0.5) * C, grow = clamp((reach - Math.hypot((x - mid[0]) * 1.6, y - mid[1])) / 14); if (grow <= 0) continue;
    let p = A(i, j), wide = 1; const G = green(x, y), f = clamp(greenness(p) / greenness(G)), u = cut && f > 0.03 ? swap(x, i0 + i, j0 + j) : 0;
    if (u > 0) { const n = B(i, j); if (u > 0.5) p = p.map((q, m) => q - f * G[m] + f * n[m]); wide = Math.abs(Math.cos(u * Math.PI)); }
    const h = (C / 2) * grow; g.rect(x - h * wide, y - h, h * 2 * wide, h * 2, { fill: css(p), stroke: line, width: 0.8 });
  }
  if (s.picks <= 0) return;
  PICKS.forEach((q, n) => {
    const k = phase(s.picks, n * 0.18, 0.55 + n * 0.2); if (k <= 0) return;
    const i = Math.floor(q.from[0] / C), j = Math.floor(q.from[1] / C), at = [(i + 0.5) * C, (j + 0.5) * C], c = [lerp(at[0], q.to[0], k), lerp(at[1], q.to[1], k) - 6 * Math.sin(k * Math.PI)], z = lerp(C, 25, k), p = i >= i0 && j >= j0 && i < i1 && j < j1 ? A(i - i0, j - j0) : [0, 0, 0], foot = z * 0.62 * phase(k, 0.5, 1);
    g.rect(at[0] - C / 2, at[1] - C / 2, C, C, { stroke: look.plaster, width: 2 }).line([at, c], { stroke: look.plaster, width: 1.2, alpha: 0.9 });
    g.rect(c[0] - z / 2 + 1.1 * k, c[1] - z / 2 + 1.7 * k, z, z + foot, { fill: look.edge, alpha: 0.3 * k });
    g.rect(c[0] - z / 2, c[1] - z / 2, z, z + foot, { fill: look.edge, stroke: look.edge, width: 2 }).rect(c[0] - z / 2, c[1] - z / 2, z, z * 0.72 + 0.28 * z * (1 - phase(k, 0.5, 1)), { fill: css(p) });
    const y1 = c[1] + z / 2 + foot - z * 0.05, full = z * 0.63 * phase(k, 0.55, 1), most = Math.max(...p);
    if (k > 0.55) [look.coat, look.green, BLUE].forEach((col, m) => { const h = (p[m] / 255) * full, win = p[m] === most, x = c[0] + (m - 1) * z * 0.3; g.rect(x - z * 0.1, y1 - h, z * 0.2, h, { fill: win ? col : mix(col, look.edge, 0.42) }); if (win || z * 0.3 > 24 * g.px) g.label(String(Math.round(p[m])), [x, y1 - h - (tall ? 8 : 10) * g.px], { size: tall ? 12 : 15, color: win ? look.plaster : look.soft, bold: win, halo: false, alpha: phase(k, 0.8, 1) }); });
    g.label(WORD[n], [c[0] - z / 2 + 8 * g.px, c[1] - z / 2 + 14 * g.px], { size: 15, anchor: "start", color: look.edge, bold: true, halo: false, alpha: phase(k, 0.8, 1) });
  });
}
