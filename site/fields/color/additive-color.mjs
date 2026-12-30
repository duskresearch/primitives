import { TAU, add, clamp, hash, lerp, phase, polar, rad, range, sub, turn, unit } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { light, loupe, phone, pixels } from "./parts.mjs";
import { landing, openEye } from "./_additive-color.mjs";

// The picture on the phone is a fried egg. Every color in it is three numbers: how brightly the red, green and blue dots shine there.
const W = 420, H = 860, DOT = 3;                                   // the phone, and one pixel on it (about ten times too big)
const EGG = [30, -90], YOLK = [62, -98], YR = 70, TOM = [[-96, 178, 66], [36, 262, 58]], LEAF = { at: [104, 128], turn: 0.5, l: 74, w: 27 };
const PIC = { table: [0.01, 0.075, 0.5], dark: [0, 0.03, 0.27], white: [0.98, 0.97, 0.88], rim: [0.8, 0.84, 0.82], yolk: [0.96, 0.7, 0], yolkEdge: [0.88, 0.52, 0], shine: [1, 0.98, 0.72], red: [0.82, 0.05, 0.03], pulp: [0.95, 0.2, 0.08], skin: [0.52, 0.02, 0.02], leaf: [0.08, 0.42, 0.06], vein: [0.3, 0.68, 0.16] };
const eggR = (a) => 152 * (1 + 0.05 * Math.sin(2 * a + 0.4) + 0.045 * Math.sin(3 * a + 2.2) + 0.022 * Math.sin(5 * a + 1));
const leafAt = (x, y) => { const { at: p, turn, l, w } = LEAF, dx = x - p[0], dy = y - p[1], u = dx * Math.cos(turn) + dy * Math.sin(turn), v = -dx * Math.sin(turn) + dy * Math.cos(turn); return Math.abs(u) < l && Math.abs(v) < w * Math.cos((u / l) * Math.PI / 2) ** 0.8 ? (Math.abs(v) < 1.6 ? "vein" : "leaf") : null; };
const picture = (x, y) => {
  const y0 = Math.hypot(x - YOLK[0], y - YOLK[1]); if (y0 < YR) return y0 > YR - 5 ? PIC.yolkEdge : PIC.yolk;
  const d = Math.hypot(x - EGG[0], y - EGG[1]), R = eggR(Math.atan2(y - EGG[1], x - EGG[0])); if (d < R) return d > R - 8 ? PIC.rim : PIC.white;
  for (const [a, b, r] of TOM) { const q = Math.hypot(x - a, y - b); if (q < r) return q > r - 7 ? PIC.skin : PIC.red; }
  return PIC[leafAt(x, y) ?? "table"];
};
// What one pixel shows: the picture averaged over the square it covers
const average = (x, y) => { const sum = [0, 0, 0]; for (let i = 0; i < 16; i++) { const c = picture(x + ((i % 4) - 1.5) * (DOT / 4), y + (Math.floor(i / 4) - 1.5) * (DOT / 4)); for (let k = 0; k < 3; k++) sum[k] += c[k] / 16; } return sum; };
// One pixel of the picture is what the middle of its lens sees when the glass is very strong
const barX = (k) => -0.5 + 0.035 + 0.3233 * k + 0.1415, barY = (v) => 0.33 - 0.66 * v;
const named = (rgb) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(light(...rgb).slice(i, i + 2), 16) / 255), top = Math.max(r, g, b), low = Math.min(r, g, b), d = top - low; if (top < 0.12) return "black"; if (d < 0.09) return top > 0.75 ? "white" : "gray"; const h = (60 * (top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4)); return (h > 285 || h < 25) && low > 0.42 ? "pink" : [[18, "red"], [42, "orange"], [66, "yellow"], [95, "yellow-green"], [148, "green"], [200, "blue-green"], [255, "blue"], [290, "purple"], [345, "magenta"], [361, "red"]].find(([q]) => h < q)[1]; };
const grip = (key, k) => ({ key, from: 8, min: 0, max: 1, label: `${["Red", "Green", "Blue"][k]} dots, from off to full`, value: (s) => `${["Red", "Green", "Blue"][k]} at ${Math.round(s[key] * 100)} percent. The white of the egg looks ${named(PIC.white.map((v, i) => v * [s.r, s.g, s.b][i]))}`, at: (s) => [s.lx + barX(k) * s.pitch, s.ly + barY(s[key]) * s.pitch] });

// The phone turns to face the eye, and the eye comes in from the left. On a phone it sits lower and looks up.
const TURN = rad(62), EYE = [{ at: [-730, -60], rot: 0, away: [-1250, 0] }, { at: [-440, 610], rot: rad(-56), away: [-900, 500] }];
const PLACES = EYE.map(({ at: p, rot }, i) => [[YOLK, [1, 1, 0]], [i ? [-48, -182] : [-6, 22], [1, 1, 1]]].map(([q, rgb]) => ({ ...landing(turn(sub([q[0] * Math.cos(TURN), q[1]], p), -rot, [0, 0])), rgb })));
const [SPOT, TALL] = EYE.map(({ at: p, rot }, i) => PLACES[i].map((q) => add(p, turn(q.spot, rot, [0, 0])))), deep = (p, k) => add(p, unit(sub(p, EYE[1].at)), k), MID = [(TALL[0][0] + TALL[1][0]) / 2, (TALL[0][1] + TALL[1][1]) / 2];
const around = ([x, y], w, h) => [x - w / 2, y - h / 2, w, h], BACK = EYE[0].at[0] - 357;

export default {
  ask: "How does a screen with only red, green and blue dots show you white?",
  opening: { r: 1, g: 1, b: 1, lx: 113, ly: -52, lr: 78, pitch: 20, turn: 42, eye: 0 },
  frame: [-330, -262, 640, 420], tall: [-215, -300, 430, 560],
  title: { set: {}, frame: [-455, -252, 720, 430], tall: [-190, -262, 400, 470] },
  beats: [
    { say: "Hold a strong magnifier over the yolk. Nothing in there is yellow. There are only red dots and green dots, drawn here about ten times too big.", at: "r", set: { lx: 90, ly: -62, turn: 46 }, frame: [-62, -218, 312, 270], tall: [-85, -225, 310, 350] },
    { say: "Slide across to the white of the egg. Nothing in there is white. Red, green and blue shine side by side.", at: "l", set: { lx: -46, ly: -30, turn: 100 }, frame: [-214, -205, 340, 300], tall: [-150, -200, 310, 350] },
    { say: "Here is the edge where they meet. Red and green carry on across it. The blue dots are dark in the yolk and bright in the white.", at: "r", set: { lx: 132, ly: -84, lr: 92, pitch: 15, turn: 62 }, frame: [58, -166, 228, 150], tall: [44, -172, 176, 190] },
    { say: "Switch off every blue dot, and the white turns yellow.", size: "l", at: "tl", set: { b: 0, lx: -58, ly: 10, lr: 100, pitch: 25, turn: 122 }, frame: [-820, -262, 1130, 706], tall: [-215, -245, 430, 500], room: [0, 0, 1, 1] },
    { say: "Blue is back, and this is your eye, cut open and drawn huge. The dots are too small to see one by one. All the light from one place lands on one spot at the back.", at: "bl", flood: "night", set: { lx: 100, ly: 1500, turn: 118, eye: 1 }, frame: [-1285, -450, 1600, 1000], tall: [-800, -330, 935, 1330], room: [0, 0, 1, 1], tallRoom: [0, 0.07, 1, 0.83] },
    { say: "Three kinds of cone wait at that spot. Light from the yolk wakes two of them and leaves the third asleep. Your brain calls that yellow.", at: "l", flood: "night", set: { lx: 100, ly: 1500, turn: 118, eye: 1 }, frame: [BACK, SPOT[0][1] - 45, SPOT[0][0] + 45 - BACK, 140], tall: around(add(deep(TALL[0], 42), unit(sub(TALL[0], TALL[1])), 16), 118, 165) },
    { say: "Light from the white wakes each of the three as much as daylight does, and that is all white is. Three kinds of dot can do it, because each one only adds light.", at: "l", flood: "night", set: { lx: 100, ly: 1500, turn: 118, eye: 1 }, frame: [BACK, SPOT[1][1] - 52, SPOT[0][0] + 80 - BACK, SPOT[0][1] - SPOT[1][1] + 104], tall: around(deep(MID, 38), 176, 230) },
  ],
  play: { say: "Red is off, and the white of the egg has gone blue-green. Slide the three dots up or down to make it pink.", at: "l", set: { r: 0, lx: -62, ly: 14, lr: 112, pitch: 158, turn: 118, eye: 0 }, frame: [-225, -300, 450, 560], tall: [-215, -270, 430, 540] },
  handles: [grip("r", 0), grip("g", 1), grip("b", 2)],
  strip: [0, 2, 3, 7],
  draw(g, s, env) {
    const { look } = env, gain = [s.r, s.g, s.b], on = (v) => v.map((q, i) => q * gain[i]), ink = (name) => light(...on(PIC[name]));
    if (env.view[2] > -W * 0.62) {
      const a = TURN * phase(s.eye, 0.05, 0.6), thick = (46 * Math.sin(a)) / Math.cos(a);
      g.with({ scale: [Math.cos(a), 1] }, () => {
        if (a > 0) range(16, (i) => g.rect(-W / 2 + W * 0.05 + thick * (1 - i / 15), -H / 2 - W * 0.03, W, H, { fill: shade(look.steel, i ? -0.45 : -0.2), stroke: i ? undefined : look.edge, width: 1, r: W * 0.15 }));
        phone(g, look, { at: [0, 0], w: W, h: H, inside: (box) => breakfast(g, ink, box) });
      });
      if (s.ly < 1300) { const c = [s.lx, s.ly], M = s.pitch / DOT, n = Math.ceil(s.lr / s.pitch) + 0.5, e = n * s.pitch;
        loupe(g, look, { at: c, r: s.lr, angle: s.turn, back: look.night, inside: () => pixels(g, look, { box: [c[0] - e, c[1] - e, 2 * e, 2 * e], pitch: s.pitch, value: (x, y) => on(average(c[0] + (x - c[0]) / M, c[1] + (y - c[1]) / M)) }) });
        if (s.pitch > 60) for (const k of [0, 1, 2]) for (const v of [0, 1]) g.line([[c[0] + (barX(k) - 0.05) * s.pitch, c[1] + barY(v) * s.pitch], [c[0] + (barX(k) + 0.05) * s.pitch, c[1] + barY(v) * s.pitch]], { stroke: look.cream, width: 1.2, alpha: 0.55 * phase(s.pitch, 90, 150) });
      }
    }
    if (s.eye > 0) { const n = env.tall ? 1 : 0, { at: p, rot, away } = EYE[n], here = phase(s.eye, 0.08, 0.62); g.with({ at: [lerp(p[0] + away[0], p[0], here), lerp(p[1] + away[1], p[1], here)], rot }, () => openEye(g, look, PLACES[n], clamp((s.eye - 0.6) / 0.4))); }
  },
  notes: {
    answer: "Each spot on a screen has a red, a green and a blue dot, too small to see one by one. Their light lands on one spot in your eye. The eye has only three kinds of color sensor, called cones. When red, green and blue light together wake each kind as much as daylight does, the brain sees white.",
    meet: [
      ["A wet phone", "A tiny drop of water on a white screen works as a magnifier. Look into it and you can see the colored dots."],
      ["Stadium screens", "From your seat the picture is smooth. Close up it is separate red, green and blue lamps, millions of them on a big screen."],
      ["Stage lights", "Red, green and blue spotlights aimed at one place on the floor make a white pool of light."],
      ["An early color photograph", "In 1861 James Clerk Maxwell showed a tartan ribbon in color by shining three lanterns, red, green and blue, onto one screen."],
    ],
    number: ["460", "Pixels along one inch of many phone screens. Each one is smaller than the width of a hair."],
    wrong: ["Red and green make brown, and all the colors together make a dark mess.", "That is paint, which takes light away. Lamps add light, so red and green make yellow, and all three make white."],
    about: { name: "Additive color", wiki: "https://en.wikipedia.org/wiki/Additive_color" }, see: ["color/subtractive-color", "color/metamers", "optics/afterimage", "design/halftone"],
  },
};

function breakfast(g, ink, [x, y, w, h]) {
  const blob = (k, d = [0, 0]) => range(120, (i) => { const a = (i / 120) * TAU; return polar(eggR(a) - k, a, [EGG[0] + d[0], EGG[1] + d[1]]); }), line = ink("dark");
  g.rect(x, y, w, h, { fill: ink("table") });
  g.poly(blob(-3, [10, 14]), { fill: line, alpha: 0.75 }).poly(blob(0), { fill: ink("rim"), stroke: line, width: 1 }).poly(blob(8, [-2, -3]), { fill: ink("white") });
  // folds in the white, and pepper
  for (const [a, b, r] of [[2.2, 3.3, 122], [0.5, 1.25, 118], [4.0, 4.7, 126]]) g.arc(EGG, r, a, b, { stroke: ink("rim"), thick: 5, cap: "round", alpha: 0.8 });
  for (let i = 0; i < 26; i++) { const a = hash(i, 3) * TAU, p = polar(92 + 40 * hash(i, 4), a, EGG); if (Math.hypot(p[0] - YOLK[0], p[1] - YOLK[1]) > YR + 5) g.circle(p, 1 + 1.4 * hash(i, 5), { fill: ink("skin"), alpha: 0.8 }); }
  g.circle([YOLK[0] + 3, YOLK[1] + 5], YR + 2, { fill: ink("rim") }).circle(YOLK, YR, { fill: ink("yolkEdge") }).circle([YOLK[0] - 1, YOLK[1] - 1.5], YR - 5, { fill: ink("yolk") });
  g.arc(YOLK, YR * 0.72, 3.5, 4.35, { stroke: ink("shine"), thick: 9, cap: "round" }).arc(YOLK, YR * 0.72, 4.6, 4.7, { stroke: ink("shine"), thick: 9, cap: "round" });
  for (const [j, [a, b, r]] of TOM.entries()) {
    g.circle([a + 8, b + 11], r + 1, { fill: line, alpha: 0.75 }).circle([a, b], r, { fill: ink("skin"), stroke: line, width: 1 }).circle([a, b], r - 7, { fill: ink("red") });
    for (let i = 0; i < 5; i++) { const u = (i / 5) * TAU + j * 0.5, m = polar(r * 0.52, u, [a, b]); g.with({ at: m, rot: u + Math.PI / 2 }, () => { g.ellipse([0, 0], r * 0.24, r * 0.19, { fill: ink("pulp") }); for (const q of [-0.11, 0.02, 0.13]) g.ellipse([q * r, (q > 0 ? 0.05 : -0.04) * r], r * 0.032, r * 0.055, { fill: ink("yolk") }); }); }
  }
  const { at: p, turn, l, w: lw } = LEAF, half = (k) => range(31, (i) => { const u = lerp(-1, 1, i / 30); return [u * l, k * lw * Math.max(0, Math.cos((u * Math.PI) / 2)) ** 0.8]; });
  g.with({ at: [p[0] + 7, p[1] + 10], rot: turn }, () => g.poly([...half(-1), ...half(1).reverse()], { fill: line, alpha: 0.75 }));
  g.with({ at: p, rot: turn }, () => {
    g.poly([...half(-1), ...half(1).reverse()], { fill: ink("leaf"), stroke: line, width: 1 }).line([[-l * 1.25, 3], [-l, 0], [l * 0.92, 0]], { stroke: ink("vein"), thick: 3, cap: "round" });
    for (const k of [-1, 1]) for (const u of [-0.6, -0.3, 0, 0.3, 0.6]) g.line([[u * l, 0], [(u + 0.2) * l, k * lw * 0.68 * Math.cos((u * Math.PI) / 2)]], { stroke: ink("vein"), thick: 1.5, alpha: 0.8 });
  });
}
