import { lerp, phase, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { setBlock, setLine, ink, sheet, pencil } from "./parts.mjs";

// Two columns of type 100 units high, W wide, on rails L apart. Rail 0 is the first baseline.
const W = 1050, X2 = W + 130, L0 = 130, PAGE = [-230, -330, 2690, 2440], FOOT = 14 * L0;
const block = (t, o) => setBlock(t, { measure: W, lead: 1, ...o });
const LEFT = block("The night train leaves at ten past nine. By midnight the towns have thinned out and the glass shows one long dark field. Two steel rails run ahead of the lamp. They never come closer and they never drift apart. A wheel that strays by the width of a hand is a wheel in the ditch. So crews walk the line with a gauge and measure the gap, mile after mile.");
const TOP = block("At dawn the hills turn blue and the first station slides past, its lamps still burning.");
const UNDER = block("Nobody on board has thought about the rails all night. That is how you know they were laid well. Coffee comes down the aisle, and somebody unfolds a newspaper to the light.");
const CAPTION = block("Sunrise from the cab. The rails are 1,435 millimeters apart, the same at every mile of the line.", { size: 62, font: "franklin" });
const HEAD = setLine("Morning", { size: 165 });
/** The next free rail at or below u, with a quick hop as an edge passes one. */
const nextRail = (u) => { const n = Math.floor(u + 1e-6); return n + phase(u - n, 0, 0.2); };

const whole = [-250, -350, 2730, 2480], lamplit = [1145, 560, 1385, 1180], bare = { pic: 0 };
export default {
  ask: "Why rule a page with lines that nobody will ever see?",
  opening: { L: L0, rails: 1, left: 1, right: 1, head: 1, gap: 2, pic: 1, pb: 5 * L0, lamp: 0, back: 0.5, tail: 0, steps: 0, clear: 0 },
  frame: whole, tall: [-230, -330, 1500, 2100],
  title: { at: "tl", room: [0.285, 0.375, 1, 1], tallRoom: [0, 0.27, 1, 1], frame: [-230, -330, 2650, 1300], tall: [-230, -330, 1640, 2440] },
  beats: [
    { say: "Letters stand on a line that nobody prints, called the baseline. Tails, like the one on this g, hang below it.", set: { ...bare, rails: 0, left: 0, right: 0, head: 0, gap: 0, tail: 1 }, frame: [-60, -130, 690, 230], tall: [-40, -230, 450, 470] },
    { say: "Rule that line again and again down the page, always the same step apart. Every line of text now has a rail to run on.", at: "l", set: { ...bare, right: 0, head: 0, gap: 0 }, frame: [-250, -350, 1700, 2000], tall: [-190, -330, 1400, 2300] },
    { say: "Lay the next column on the same rails, and the two read level all the way down.", at: "l", set: { ...bare, head: 0, gap: 0 }, frame: whole, tall: [700, -330, 1570, 2440] },
    { say: "Then a heading arrives, and every line under it slips.", size: "l", at: "r", set: { ...bare, gap: 1.5 }, frame: [560, -150, 1920, 1900], tall: [700, -230, 1570, 2240] },
    { say: "The heading took the room of one and a half lines. Every line below it now stands halfway between two rails, out of step with its neighbor on the left.", at: "bl", set: { ...bare, gap: 1.5, clear: 1 }, frame: [660, 800, 1080, 440], tall: [830, 640, 780, 900] },
    { say: "Give the heading exactly two lines of room, and everything under it drops back onto a rail.", at: "bl", set: { ...bare, clear: 1 }, frame: [660, 540, 1080, 560], tall: [830, 520, 780, 900] },
    { say: "Smaller type can take smaller steps. Three lines of this caption fit in the room of two, so the last one meets a rail again.", at: "br", set: { steps: 1, clear: 1 }, frame: [-150, 470, 1700, 640], tall: [-120, 330, 1080, 1000] },
    { say: "Hold the page up to a lamp and the back shows through. This back was set off the rails, and its gray lines fill the white gaps.", at: "r", flood: "edge", set: { lamp: 1, rails: 0 }, frame: lamplit, tall: [1192, -330, 1270, 2440] },
    { say: "Put both sides on the same rails, and each gray line hides behind a black one. The rails are never printed, yet they keep the columns level and the gaps white.", at: "r", flood: "edge", set: { lamp: 1, back: 0, rails: 0 }, frame: lamplit, tall: [1192, -330, 1270, 2440] },
  ],
  play: { say: "Stretch the picture and try to knock the two columns out of line. Then pull a rail and move them all.", at: "l", set: { lamp: 0, back: 0, rails: 1, pb: 5 * L0 }, frame: whole, tall: [400, -330, 1850, 2440] },
  handles: [
    { key: "pb", min: 150, max: 1420, label: "Bottom edge of the picture", from: 10, at: (s) => [W * 0.54, s.pb - 34], value: (s) => { const n = Math.ceil(s.pb / s.L - 1e-6); return `The picture reaches down ${(s.pb / s.L).toFixed(1)} steps, the text below it starts on rail ${n + 5}, and both columns are level`; } },
    { key: "L", min: 104, max: 200, label: "Distance from one rail to the next", from: 10, at: (s, env) => env?.tall ? [X2 + W - 170, 4 * s.L] : [X2 + W + 118, 6 * s.L], value: (s) => `The rails are ${(s.L / 100).toFixed(2)} times the type size apart, and both columns are level` },
  ],
  thumb: 0, strip: [2, 5, 7, 8],
  draw(g, s, env) {
    const { look } = env, { L } = s, [px, py, pw, ph] = PAGE, lamp = s.lamp, c = [px + pw / 2, 1050];
    g.flood(mix(look.ground, look.edge, lamp));
    if (lamp > 0.01) g.glow([c[0], 900], 2300, look.brass, 0.75 * lamp);
    const lit = (k) => mix(mix(look.paper, look.ground, 0.2 * lamp), look.brass, k * lamp);
    sheet(g, look, px, py, pw, ph, { lift: 0.25, fill: lamp > 0.01 ? g.radial(c, 2000, [[0, lit(0.05)], [0.45, lit(0.16)], [1, lit(0.62)]]) : look.paper });
    g.with({ clip: [[px, py], [px + pw, py], [px + pw, py + ph], [px, py + ph]] }, () => {
      const [, v0, , v1] = env.view, floor = lerp(v0, v1, env.tall ? 0.86 : 0.82), bare = (y) => 1 - s.clear * phase(y, floor - 40, floor); // open paper where the words stand
      const low = (y) => bare(y) * (1 - phase(y, FOOT + 16, FOOT + 40)); // text that no longer fits runs on to the next page
      // the back of the sheet, seen through it
      if (lamp > 0.01) for (const [col, x] of [[LEFT, X2 + W], [[...UNDER, ...TOP, ...TOP], W]]) g.with({ at: [x, 0], scale: [-1, 1] }, () => col.forEach((l, i) => { if (i + s.back < 14.6) ink(g, look, l, [0, (i + s.back) * L], { fill: mix(look.edge, look.brass, 0.42), alpha: 0.4 * lamp }); }));
      // the rails, drawn one after another
      const n = Math.floor((ph + py - 60) / L);
      range(n + 1, (i) => { const k = i ? phase(s.rails, (i / n) * 0.66, (i / n) * 0.66 + 0.34) : 1 - lamp; if (k > 0.004) pencil(g, look, [px + 70, i * L], [px + 70 + (pw - 140) * k, i * L], { width: 1.7, alpha: (i ? 1 : k) * bare(i * L) }); });
      // the picture and its caption
      const on = phase(s.pic, 0.25, 1), rail = nextRail(s.pb / L), dx = (1 - on) * -1500;
      if (on > 0.001) {
        cab(g, look, dx, -65, W, s.pb + 65);
        CAPTION.forEach((l, i) => { const y = L * (rail + ((i + 1) * 2) / 3), a = low(y) * 1; ink(g, look, l, [dx * (1 + i * 0.12), y], { fill: look.ink, alpha: a }); if (s.steps > 0.01 && i < 2) pencil(g, look, [0, y], [W * s.steps, y], { width: 1.1, dash: [7, 6], alpha: 0.9 }); });
      }
      // the left column: each line runs in along its rail
      const S = phase(s.pic, 0, 0.7) * (rail + 4);
      LEFT.forEach((l, i) => { const k = i ? phase(s.left, (i - 1) * 0.04, (i - 1) * 0.04 + 0.44) : 1, y = (S + i) * L; ink(g, look, l, [(1 - k) * 2700, y], { alpha: low(y), hot: s.tail > 0.01 && i === 0 ? { 6: mix(look.ink, look.vermilion, s.tail) } : undefined }); });
      // the right column, with its heading
      TOP.forEach((l, i) => { const k = phase(s.right, i * 0.04, i * 0.04 + 0.44), y = i * L; ink(g, look, l, [X2 + (1 - k) * 1500, y], { alpha: low(y) }); });
      UNDER.forEach((l, i) => { const k = phase(s.right, (i + 4) * 0.04, (i + 4) * 0.04 + 0.44), r = 4 + i + s.gap, off = 2 * Math.abs(s.gap - Math.round(s.gap)), y = r * L; ink(g, look, l, [X2 + (1 - k) * 1500, y], { alpha: low(y), fill: mix(look.ink, look.vermilion, off * 0.95) }); });
      const h = phase(s.head, 0.1, 1); if (h > 0.001) ink(g, look, HEAD, [X2 - 6 + (1 - h) * 1500, (3 + s.gap) * L], { fill: look.vermilion });
    });
  },
  notes: {
    answer: "The lines are rails for the text. Headings, pictures and captions each take a whole number of steps, so every line of text lands on a rail. Columns stay level, and lines on the back of the sheet hide behind lines on the front, so the gaps stay white. Designers call the set of rails a baseline grid.",
    meet: [
      ["Thin paper", "Hold a page of a well-made Bible or dictionary up to the light. The lines on the back sit right behind the lines on the front."],
      ["Ruled notebooks", "School paper is the same idea with the rails printed, so that your hand can follow them."],
      ["Layout programs", "Adobe InDesign has a setting that locks text to a baseline grid, so lines move down to the next rail the way they do here."],
    ],
    number: ["3 : 2", "Three lines of small type in the room of two lines of text. After every third small line the two are level again."],
    wrong: ["Every line on the page must use the same spacing.", "Only the total has to match. Small type can step closer, and a heading can take more room, as long as the text after it starts on a rail."],
    about: { name: "Baseline (typography)", wiki: "https://en.wikipedia.org/wiki/Baseline_(typography)" }, see: ["typography/leading", "design/grid"],
  },
};

/** The view from a train's cab, printed in black and red. The rails are 1.435 m apart, seen from 2.6 m up. */
function cab(g, look, x, y, w, h) {
  const F = 900, UP = 2.6, hz = y + 330, cx = x + w * 0.54, at = (X, Z, Y = 0) => [cx + (X * F) / Z, hz + ((UP - Y) * F) / Z], near = (UP * F) / Math.max(60, h - 325);
  g.with({ clip: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }, () => {
    const sky = mix(look.paper, look.vermilion, 0.2), dark = mix(look.ink, look.vermilion, 0.08), slate = mix(look.ink, look.paper, 0.2);
    g.rect(x, y, w, h, { fill: sky });
    range(13, (i) => g.rect(x, y + i * 26, w, 13 - i * 0.95, { fill: mix(look.vermilion, look.paper, 0.45) }));
    g.circle([cx, hz - 40], 158, { fill: look.vermilion });
    g.poly([[x, hz - 95], [x + 130, hz - 128], [x + 300, hz - 70], [x + 430, hz - 40], [cx, hz - 6], [cx + 130, hz - 46], [cx + 290, hz - 112], [x + w, hz - 150], [x + w, hz + 60], [x, hz + 60]], { fill: slate });
    g.rect(x, hz - 6, w, h, { fill: dark });
    g.poly([at(-2.1, 400), at(2.1, 400), at(2.1, near), at(-2.1, near)], { fill: mix(look.ink, look.paper, 0.34) });
    for (let Z = 58; Z > near - 0.6; Z -= 0.65) { const b = Math.max(near, Z - 0.26); if (Z > near) g.poly([at(-1.3, Z), at(1.3, Z), at(1.3, b), at(-1.3, b)], { fill: dark }); }
    for (const X of [-0.72, 0.72]) g.poly([at(X - 0.045, 400), at(X + 0.045, 400), at(X + 0.045, near), at(X - 0.045, near)], { fill: look.paper });
    for (const Z of [96, 62, 40, 26, 17, 11]) { const t = 0.12, p = (X, Y) => at(X, Z, Y); g.poly([p(-5 - t, 0), p(-5 + t, 0), p(-5 + t, 5.6), p(-5 - t, 5.6)], { fill: dark }); for (const Y of [5.1, 4.5]) g.poly([p(-6, Y), p(-4, Y), p(-4, Y + 0.14), p(-6, Y + 0.14)], { fill: dark }); }
    for (const [X, Y] of [[-6, 5.24], [-4, 5.24], [-6, 4.64], [-4, 4.64]]) g.line(range(40, (i) => at(X, lerp(5, 96, (i / 39) ** 2), Y - 0.12 * Math.sin(i))), { stroke: dark, width: 0.8 });
  });
  g.rect(x, y, w, h, { stroke: shade(look.ink, 0), width: 1.4 });
}
