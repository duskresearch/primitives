// Three fish, one in each ink. Each is a flat shape with holes, so the same shape is the ink on the paper, the film in the air and the colored light under it.
// On a phone, held upright, the films hang higher and the light falls steeper by the same amount, so their colors land in the same places on the paper.
// Where they cross, the color is worked out by multiplying, which is what two see-through films do to light.
import { add, clamp, cubic, lerp, part, polar, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

const H = 335, HIGH = { y: 130, m: 245, c: 360 }, SUN = [0.34, 0.07], BACK = [0.1, -0.03], TOP = 1600, BIG = 2600, FULL = [0, 0, 1, 1];
const RAYS = [["#e0452f", -11, () => 1], ["#45a552", 0, (s) => lerp(8, 2, smooth(part(s.stop, 0.895, 0.995)))], ["#3f5fc4", 11, () => 3]]; // light itself: the color, its place in the beam, and how many legs of the way it gets before a film stops it
// ---- the fish, facing right, 490 long, around 0,0
const N = [232, 6], OUT = [[N, [190, -48], [120, -88], [40, -92]], [[40, -92], [10, -130], [-40, -150], [-86, -146]], [[-86, -146], [-66, -122], [-62, -98], [-72, -73]], [[-72, -73], [-110, -56], [-140, -34], [-168, -14]], [[-168, -14], [-196, -40], [-222, -84], [-264, -108]], [[-264, -108], [-240, -60], [-232, -20], [-232, 4]], [[-232, 4], [-232, 30], [-240, 66], [-260, 114]], [[-260, 114], [-222, 88], [-196, 46], [-168, 22]], [[-168, 22], [-130, 44], [-90, 66], [-56, 76]], [[-56, 76], [-68, 104], [-90, 124], [-112, 133]], [[-112, 133], [-60, 134], [-20, 116], [10, 90]], [[10, 90], [90, 92], [180, 68], N]].flatMap((c) => cubic(...c, 12).slice(0, -1));
const inside = ([x, y]) => { let c = false; for (let i = 0, k = OUT.length - 1; i < OUT.length; k = i++) { const a = OUT[k], b = OUT[i]; if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) c = !c; } return c; };
const ring = (c, r) => range(28, (i) => polar(r, (i / 28) * 6.2832, c));
/** A sliver along a line of points, thickest in the middle. */
const sliver = (pts, w) => { const n = pts.length - 1, off = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = (w / 2) * Math.sin(Math.PI * clamp(i / n)) ** 0.6; return [((a[1] - b[1]) / L) * k, ((b[0] - a[0]) / L) * k]; }); return [...pts.map((p, i) => add(p, off[i])), ...pts.map((p, i) => add(p, off[i], -1)).reverse()]; };
const COMMON = [ring([166, -16], 17), ring([166, -16], 8), sliver(cubic([112, -70], [78, -34], [78, 34], [116, 70], 16), 9), sliver(cubic([217, 14], [206, 20], [196, 22], [182, 18], 8), 5),
  ...[-0.62, -0.3, 0.02, 0.34, 0.66].map((a) => sliver(cubic([-180, 4 + a * 22], [-198, 4 + a * 50], [-212, 4 + a * 84], [-230, 4 + a * 122], 10), 5)), ...[0, 1, 2, 3].map((i) => sliver(cubic([18 - i * 24, -98 + i * 3], [4 - i * 23, -112], [-14 - i * 19, -124 - i * 2], [-30 - i * 15, -133 - i * 2], 8), 4.5))];
const deep = (p) => inside([p[0], p[1] * 1.2]) && Math.abs(p[1]) < 74;
const SCALES = range(8, (i) => range(7, (j) => [70 - i * 27, (j - 3) * 27 + (i % 2) * 13.5])).flat().filter(deep).map((c) => sliver(range(11, (i) => polar(15, rad(118 + (i / 10) * 124), add(c, [9, 0]))), 5));
const SPOTS = range(8, (i) => range(7, (j) => [64 - i * 26, (j - 3) * 28 + (i % 2) * 14])).flat().filter(deep).map((c, i) => ring(c, 8.4 - 0.45 * Math.abs(c[0] + 10) / 14));
const WAVES = range(7, (j) => { const y = (j - 3) * 21, line = range(60, (i) => { const x = 72 - i * 3.6; return [x, y * (1 - 0.0022 * Math.max(0, -x)) + 4.6 * Math.sin(x * 0.11 + j * 1.2)]; }).filter(deep); return line.length > 8 ? sliver(line, 6) : null; }).filter(Boolean);
const FISH = [["y", "yellow", SCALES], ["m", "magenta", SPOTS], ["c", "cyan", WAVES]].map(([key, ink, marks]) => ({ key, ink, shape: [OUT, ...COMMON, ...marks] }));

/** The camera: pitch 90 looks straight down on the sheet, less than that looks along it. z is height above the paper. */
const cam = (s) => {
  const p = rad(s.pitch), S = Math.sin(p), C = Math.cos(p), c = Math.cos(rad(s.yaw)), n = Math.sin(rad(s.yaw));
  return { S, C, at: ([X, Y], z = 0) => [X * c - Y * n, (X * n + Y * c) * S - z * C], back: ([x, y], z) => { const v = (y + z * C) / S; return [x * c + v * n, v * c - x * n]; }, plane: (g, z, fn) => g.with({ at: [0, -z * C], scale: [1, S] }, () => g.with({ rot: rad(s.yaw) }, fn)) };
};
const steep = (env) => (env?.tall ? 1.7 : 1), height = (s, key, env) => HIGH[key] * s.lift * steep(env);
/** Where three films must hang for their patches of light to land in the same places as the flat print. */
const hung = (w, lift) => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, k[1] === "a" ? v : v - SUN[k[1] === "x" ? 0 : 1] * HIGH[k[0]] * lift]));
/** How much of the paper shows each of the seven colors, in square units: 1 yellow, 2 magenta, 4 cyan, and their sums where they cross. Measured along lines across the sheet. */
let known = ["", []];
const areas = (s) => {
  const key = FISH.map((f) => ["x", "y", "a"].map((k) => s[f.key + k])).join(); if (known[0] === key) return known[1];
  const sum = Array(8).fill(0), fish = FISH.map((f) => { const a = rad(s[f.key + "a"]), c = Math.cos(a), n = Math.sin(a); return OUT.map(([x, y]) => [s[f.key + "x"] + x * c - y * n, s[f.key + "y"] + x * n + y * c]); });
  for (let y = -560; y < 560; y += 7) {
    const cuts = []; fish.forEach((p, f) => { for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const a = p[k], b = p[i]; if (a[1] > y !== b[1] > y) cuts.push([a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]), 1 << f]); } });
    cuts.sort((a, b) => a[0] - b[0]); let on = 0; cuts.forEach(([x, bit], i) => { on ^= bit; if (on) sum[on] += (cuts[i + 1][0] - x) * 7; });
  }
  known = [key, sum]; return sum;
};
const BAR = [[1, "yellow"], [2, "magenta"], [4, "cyan"], [3, "red"], [5, "green"], [6, "blue"], [7, "nearly black"]], ENOUGH = 2600;
const shown = (s) => { const a = areas(s), on = BAR.filter(([bits]) => a[bits] >= ENOUGH).map((b) => b[1]); return `${on.length} of 7 colors: ${on.join(", ")}`; };
const ASIDE = { mx: 1700, my: -300 }; // where the magenta film waits, off the page
const WHEEL = { ya: -28, ma: 92, ca: 212, yx: 18, yy: -9, mx: -1, my: 20, cx: -17, cy: -11 };

export default {
  ask: "Print cyan ink across yellow ink and the crossing turns green. Where does the green come from?",
  opening: { h: H, pitch: 90, yaw: 0, lift: 0, ray: 0, stop: 0, bar: 0, ya: -4, yx: 0, yy: 0, ca: 236, cx: 10, cy: 4, ma: 92, mx: 0, my: -1500 },
  frame: [-300, -300, 600, 600], tall: [-300, -300, 600, 600],
  title: { set: { ...WHEEL, h: 342 }, frame: [-292, -292, 584, 584], tall: [-292, -292, 584, 600], room: [0.47, 0.04, 1.02, 0.97], tallRoom: [0.02, 0.1, 0.98, 0.72], at: "bl" },
  beats: [
    { say: "The yellow fish is printed first, and left to dry.", at: "bl", flood: "paper", set: { h: 640, cx: 900, cy: 900 }, frame: [-268, -156, 512, 312], tall: [-268, -170, 330, 330], room: [0, 0.02, 1, 0.84], tallRoom: [0, 0.05, 1, 0.8] },
    { say: "Then a cyan fish is printed across it. The crossing comes out green, and there is no green ink on this press.", at: "l", set: {}, frame: [-285, -290, 570, 580], tall: [-285, -290, 570, 580] },
    { say: "Lift the two inks off the paper. Each is a thin film you can see through, like colored glass, and light falls through both onto the paper.", at: "r", flood: "paper", set: { h: BIG, pitch: 34, yaw: -16, lift: 1, ...ASIDE }, frame: [-300, -450, 640, 640], tall: [-285, -620, 610, 840] },
    { say: "Here the white light is drawn as three bands: red, green and blue. The cyan film soaks up the red.", at: "l", flood: "paper", set: { h: BIG, pitch: 26, yaw: -16, lift: 1, ray: 2.9, ...ASIDE }, frame: [-150, -470, 330, 260], tall: [-196, -720, 290, 330], tallRoom: [0, 0.06, 1, 0.78] },
    { say: "The yellow film soaks up the blue. Only the green reaches the paper, bounces off the white, and comes back up through both films to your eye.", at: "r", flood: "paper", set: { h: BIG, pitch: 26, yaw: -16, lift: 1, ray: 8, ...ASIDE }, frame: [-220, -470, 440, 520], tall: [-225, -720, 460, 870] },
    { say: "Slip in a magenta film, and it soaks up the green. Now all three colors of light are stopped, and the paper under the three films is almost black.", at: "l", flood: "paper", set: { ...hung(WHEEL, 1.3), h: BIG, pitch: 33, yaw: 12, lift: 1.3, ray: 8, stop: 1 }, frame: [-310, -520, 620, 680], tall: [-385, -800, 640, 980] },
    { say: "The green was in the light all along. Yellow took the blue, cyan took the red.", size: "l", at: "l", flood: "paper", set: { h: BIG, yaw: 64, ray: -30, stop: 1, mx: 438, my: -899, ma: 20 }, frame: [-160, -150, 320, 300], tall: [-118, -178, 236, 356], room: [0.37, 0, 1, 1], tallRoom: [0, 0.05, 1, 0.78] },
  ],
  play: { say: "Three inks can make seven colors. Drag the fish over one another until all seven patches are full.", at: "l", flood: "paper", set: { h: BIG, yaw: 0, bar: 1, ya: -8, yx: 22, yy: -188, ma: 3, mx: -26, my: 8, ca: 356, cx: 24, cy: 206 }, frame: [-330, -345, 660, 790], tall: [-285, -350, 570, 800] },
  handles: FISH.map(({ key, ink }) => ({ keys: [key + "x", key + "y"], ranges: [[-140, 140], [-230, 230]], label: [`The ${ink} fish, left and right`, `The ${ink} fish, up and down`], value: shown, from: 8, at: (s, env) => cam(s).at(add([s[key + "x"], s[key + "y"]], polar(118, rad(s[key + "a"]))), height(s, key, env)), drag: (p, s, env) => { const q = cam(s).back(p, height(s, key, env)), o = polar(118, rad(s[key + "a"])); return { [key + "x"]: q[0] - o[0], [key + "y"]: q[1] - o[1] }; } })),
  thumb: 0, strip: [2, 3, 5, 7],
  draw(g, s, env) {
    const { look } = env, v = cam(s), G = steep(env), sun = SUN.map((q) => q / G), back = BACK.map((q) => q / G), Q = s.h, box = [[-Q, -Q], [Q, -Q], [Q, Q], [-Q, Q]];
    g.flood(look.ground);
    // the sheet, thick enough to have an edge when seen from the side
    const thick = 9, top = box.map((p) => v.at(p)), low = box.map((p) => v.at(p, -thick));
    for (const [k, a] of [[34, 0.09], [20, 0.1], [9, 0.14]]) g.poly(box.map((p) => add(v.at(p, -thick), [k * 0.42, k * 0.9 * v.S])), { fill: look.shadow, alpha: a });
    if (v.C > 0.02) { g.poly([top[3], top[2], low[2], low[3]], { fill: shade(look.paper, -0.16), stroke: look.edge, width: 1 }); if (s.yaw < 0) g.poly([top[2], top[1], low[1], low[2]], { fill: shade(look.paper, -0.28), stroke: look.edge, width: 1 }); else if (s.yaw > 0) g.poly([top[0], top[3], low[3], low[0]], { fill: shade(look.paper, -0.06), stroke: look.edge, width: 1 }); }
    g.poly(top, { fill: look.paper, stroke: look.edge, width: 1.2 });
    const flat = (f, z, o) => v.plane(g, z, () => g.with({ at: o.at, rot: rad(s[f.key + "a"]) }, () => g.poly(o.stroke ? OUT : f.shape, { rule: "evenodd", ...o })));
    // light that has come through a film: the same shape in the same color, slid away from the light
    const edge = box.map((p) => v.at(p));
    g.with({ clip: edge }, () => { for (const f of FISH) { const z = height(s, f.key, env), a = clamp(z / 40) * 0.84; if (a > 0.004) flat(f, 0, { at: [s[f.key + "x"] + sun[0] * z, s[f.key + "y"] + sun[1] * z], fill: look[f.ink], alpha: a, blend: "multiply" }); } });
    const hit = [lerp(84, -4, s.stop), lerp(14, 2, s.stop)], Y = height(s, "y", env), M = height(s, "m", env), C = height(s, "c", env), way = [TOP * G, C, M, Y, 0, Y, M, C, TOP * G], mark = C + 96 * G; // the heights the light passes, down and up again
    /** The part of the beam between two floors, drawn when the picture has got that far. */
    const light = (leg) => { for (const [color, side, last] of RAYS) {
      const end = last(s), far = Math.min(s.ray, end), u = clamp(far - leg); if (u <= 0) continue;
      const d = leg < 4 ? sun.map((q) => -q) : back, p = (z) => add(v.at(add(hit, d, z), z), [side + (leg > 3 ? 26 : 0) * (z / (760 * G)), 0]), a = p(way[leg]), b = p(lerp(way[leg], way[leg + 1], u)), e = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dir = [(b[0] - a[0]) / e, (b[1] - a[1]) / e];
      const spot = end < 7 ? clamp((far - end) * 12 + 1) : 0; // the film warms to the color it has caught
      if (spot > 0 && u >= clamp(end - leg) && end - leg <= 1) g.ellipse(b, 15 * spot, 15 * spot * v.S, { fill: color, alpha: 0.4 }).ellipse(b, 9 * spot, 9 * spot * v.S, { fill: shade(color, -0.3) });
      if (leg === 3 && u >= 1) { const k = clamp((far - 4) * 6); g.ellipse(b, 15 * k, 15 * k * v.S, { fill: mix(color, look.paper, 0.35) }); }
      g.line([a, b], { stroke: color, thick: 11.2, cap: "butt" });
      // which way the light is going
      const z = leg === 0 || leg === 7 ? mark : leg === 3 ? Y * 0.45 : null; if (z === null) continue;
      const now = (z - way[leg]) / (way[leg + 1] - way[leg]), k = clamp((u - now) * (leg === 3 ? 6 : 40)); if (k <= 0) continue; const m = p(z), n = [-dir[1], dir[0]]; g.poly([add(m, dir, 8 * k), add(add(m, dir, -4 * k), n, 4.2 * k), add(add(m, dir, -4 * k), n, -4.2 * k)], { fill: look.paper });
    } };
    light(3); light(4);
    for (const f of FISH) {
      const z = height(s, f.key, env), up = clamp(z / 60), at = [s[f.key + "x"], s[f.key + "y"]], color = look[f.ink];
      if (up > 0.01) flat(f, z - 3 * up, { at, stroke: shade(color, -0.45), width: 1.1, alpha: up }); // the lower edge of the film
      const fill = up > 0.01 ? g.linear([-230, -90], [200, 110], [[0, mix(color, look.paper, 0.1 * up)], [0.42, mix(color, look.paper, 0.12 * up)], [0.5, mix(color, look.paper, 0.42 * up)], [0.58, mix(color, look.paper, 0.12 * up)], [1, color]]) : color;
      flat(f, z, { at, fill, blend: "multiply" });
      if (up > 0.01) flat(f, z, { at, stroke: look.edge, width: 1.1, alpha: up });
      light({ y: 2, m: 1, c: 0 }[f.key]); light({ y: 5, m: 6, c: 7 }[f.key]);
    }
    // the printer's color bar: a patch for each color three inks can make, filling up as that color takes its place on the paper
    if (s.bar > 0) { const has = areas(s), q = 46, step = 54, x0 = -(7 * step - 8) / 2, y0 = 380; BAR.forEach(([bits], i) => {
      const k = clamp(s.bar * 1.9 - 0.55 - i * 0.05); if (k <= 0) return; const x = x0 + i * step, w = q * k, up = q * clamp(has[bits] / ENOUGH);
      g.rect(x, y0, w, q, { fill: shade(look.paper, -0.06) }); FISH.forEach((f, j) => { if (bits & (1 << j)) g.rect(x, y0 + q - up, w, up, { fill: look[f.ink], blend: "multiply" }); }); g.rect(x, y0, w, q, { stroke: look.edge, width: 1.1 });
    }); }
  },
  notes: {
    answer: "The green was already in the white light, together with red and blue. These inks are see-through films, and each one soaks up part of the light that passes. Yellow ink takes out the blue and cyan ink takes out the red. Only green is left to bounce off the paper and reach your eye. Printing one ink over another is called overprinting.",
    meet: [
      ["Highlighter pens", "Run a yellow highlighter over blue handwriting and the blue turns green. The yellow lies on top and still changes the color below it."],
      ["Black type", "Printers lay black letters straight over a colored background instead of leaving letter-shaped holes in it. If the paper slips a little, no white gap shows."],
      ["Posters and zines", "Prints made with two inks often have three colors. The third one is free, wherever the two shapes cross."],
      ["Theater lights", "Slide a yellow filter and a cyan filter into the same lamp and the beam comes out green, for the same reason."],
    ],
    number: ["0.001 mm", "About how thick a dry layer of ink from an offset press is. A sheet of office paper is about a hundred times thicker."],
    wrong: ["The two inks mix and make a new green ink.", "They stay in two separate layers. The first can be dry before the second goes on, and the crossing still turns green."],
    about: { name: "Overprinting", wiki: "https://en.wikipedia.org/wiki/Overprinting" }, see: ["design/cmyk", "color/subtractive-color", "optics/additive-color", "color/pigment"],
  },
};
