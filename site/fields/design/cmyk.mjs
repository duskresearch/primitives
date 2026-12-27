// One print of a macaw, kept as four lists of dots (_cmyk.mjs). Every screen shows the same dots: together, apart, or through a magnifying glass.
import { TAU, add, clamp, lerp, phase, polar, rad } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { DOTS, PITCH } from "./_cmyk.mjs";
import { loupe, sheet } from "./parts.mjs";

const KEYS = ["yellow", "magenta", "cyan", "black"], SHEET = [-450, -390, 870, 1040], MAG = 5.2, FULL = [0, 0, 1, 1];
/** The patches in the margin, and which inks each one gets. */
const BAR = [[0], [1], [2], [3], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
/** Where the sheet for each ink lies when the four are taken apart: side by side, or two by two on a phone. */
const slot = (k, tall) => (tall ? [(k % 2) * 925, (k >> 1) * 1090] : [k * 925, 0]);

/** One ink of the print. Dots that have run together are one long bar, in the same path, so nothing is inked twice. */
function print(g, look, k, { at = [0, 0], grow = 1, view, glass }) {
  if (grow < 0.01) return;
  const c = g.ctx, [X, Y] = at, [x0, y0, x1, y1] = [view[0] - X - PITCH, view[1] - Y - PITCH, view[2] - X + PITCH, view[3] - Y + PITCH], tiny = g.px * 1.6, R = PITCH * 0.71 * grow;
  const spot = (x, y, r) => { if (x < x0 || x > x1 || y < y0 || y > y1 || (glass && (x - glass[0]) ** 2 + (y - glass[1]) ** 2 < glass[2])) return; if (r < tiny) c.rect(X + x - r * 0.886, Y + y - r * 0.886, r * 1.772, r * 1.772); else { c.moveTo(X + x + r, Y + y); c.arc(X + x, Y + y, r, 0, TAU); } };
  c.beginPath();
  for (const row of DOTS[k]) for (const d of row) {
    if (d.length === 3) { spot(d[0], d[1], d[2] * grow); continue; }
    const [x, y, , a, b] = d, L = Math.hypot(a - x, b - y);
    if (grow < 0.995 || g.px < 0.55) { const n = Math.round(L / PITCH); for (let i = 0; i <= n; i++) spot(lerp(x, a, n ? i / n : 0), lerp(y, b, n ? i / n : 0), R); continue; }
    if (Math.max(x, a) < x0 || Math.min(x, a) > x1 || Math.max(y, b) < y0 || Math.min(y, b) > y1) continue;
    spot(x, y, R); if (!L) continue; spot(a, b, R);
    const u = ((a - x) / L) * PITCH * 0.52, v = ((b - y) / L) * PITCH * 0.52; c.moveTo(X + x + v, Y + y - u); c.lineTo(X + a + v, Y + b - u); c.lineTo(X + a - v, Y + b + u); c.lineTo(X + x - v, Y + y + u); c.closePath();
  }
  BAR.forEach((p, i) => { if (p.includes(k)) c.rect(X - 330 + i * 40, Y + 548, 40, 40); });
  g._paint({ fill: look[KEYS[k]], blend: "multiply" });
}

export default {
  ask: "This macaw was printed with four inks. Where do all its other colors come from?",
  opening: { fan: 0, black: 1, card: 0, foot: 0.215, lx: 1150, ly: 760, lr: 130, la: 48 },
  frame: [-360, -330, 620, 560], tall: [-300, -330, 600, 700],
  title: { set: {}, frame: [-352, -318, 620, 540], tall: [-262, -300, 480, 640], room: [0.485, -0.02, 1.165, 1.06], tallRoom: [0, 0.09, 1.08, 0.74], at: "bl" },
  beats: [
    { say: "Slide a strong magnifying glass over the wing. The smooth colors break up into dots.", at: "l", set: { lx: 188, ly: 214, card: 1, foot: 0.165 }, frame: [-138, -34, 500, 470], tall: [0, -42, 350, 560], tallRoom: FULL, flood: "paper" },
    { say: "Pull the inks apart, and each has printed its own bird.", size: "l", at: "bl", set: { fan: 1, lx: 7000, ly: 1800 }, room: [0, 0.07, 1, 0.84], frame: [-584, -390, 3943, 1040], tall: [-450, -390, 1795, 2130] },
    { say: "Put them back and look at the breast. Yellow covers nearly all of the paper here, and big magenta dots lie on top. Yellow under magenta looks red.", at: "l", flood: "paper", set: { card: 1 }, frame: [-250, 196, 200, 125], tall: [-182, 186, 92, 200], room: FULL, tallRoom: FULL },
    { say: "On the wing the magenta runs out and cyan dots grow over the yellow, so the feathers turn green. Where the yellow runs out and some magenta comes back, they turn blue.", at: "r", flood: "paper", set: { card: 1 }, frame: [190, 70, 236, 147], tall: [205, 20, 120, 260], room: FULL, tallRoom: FULL },
    { say: "Here the black is left out. Yellow, magenta and cyan piled on top of each other get dark and muddy, but never quite black.", at: "l", flood: "paper", set: { black: 0, card: 1, foot: 0.19 }, frame: [-412, -262, 520, 325], tall: [-238, -262, 290, 630], room: FULL, tallRoom: FULL },
    { say: "So black gets an ink of its own, for the beak, the eye and the shadows. White needs no ink. It is the bare paper.", at: "l", flood: "paper", set: { card: 1, foot: 0.19 }, frame: [-392, -262, 400, 250], tall: [-190, -262, 215, 466], room: FULL, tallRoom: FULL },
    { say: "White paper sends back light of every color. Each colored ink holds back one part of it, and bigger dots hold back more. Step back until the dots are too small to see, and your eye blends the light that is left into one color.", at: "r", set: { lx: 118, ly: 128, lr: 165, la: 118 }, frame: [-460, -400, 890, 1060], tall: [-460, -400, 890, 1060] },
  ],
  play: { say: "Drag the glass across the bird. Find a spot with all four inks, and a spot with none.", at: "l", set: { lx: -10, ly: -120, lr: 165, la: 48 }, frame: [-460, -400, 930, 1060], tall: [-460, -400, 890, 1060] },
  handles: [{ keys: ["lx", "ly"], ranges: [[-300, 262], [-270, 540]], label: ["Magnifying glass, left and right", "Magnifying glass, up and down"], from: 8, value: under, at: (s) => add([s.lx, s.ly], grip(s)), drag: (p, s) => { const o = grip(s); return { lx: p[0] - o[0], ly: p[1] - o[1] }; } }],
  thumb: 0, strip: [0, 2, 4, 7],
  draw(g, s, env) {
    const { look, view, tall } = env;
    g.flood(look.ground);
    const more = 500 * s.card, page = [SHEET[0] - more, SHEET[1], SHEET[2] + 2 * more, SHEET[3]]; // close up, the clean margin runs on past the screen
    for (let k = 3; k >= 0; k--) { // the clean sheets come in from the right before the inks move onto them
      if (k && s.fan <= 0.001) continue; const [x, y] = slot(k, tall), far = k ? 4200 * (1 - phase(s.fan, 0.04 * k, 0.4 + 0.05 * k)) : 0;
      if (SHEET[0] + x + far < view[2]) sheet(g, look, (k ? SHEET : page)[0] + x + far, SHEET[1] + y, (k ? SHEET : page)[2], SHEET[3], { lift: 0.4 });
    }
    KEYS.forEach((_, k) => { const m = phase(s.fan, 0.32 + 0.05 * k, 0.8 + 0.05 * k), [x, y] = slot(k, tall); print(g, look, k, { at: [x * m, y * m], grow: k === 3 ? s.black : 1, view, glass: s.fan > 0.001 ? null : [s.lx, s.ly, (s.lr * 0.95) ** 2] }); });
    // a printer writes the name of the ink in the margin of each clean print
    if (s.fan > 0.8) KEYS.forEach((name, k) => { const [x, y] = slot(k, tall), a = phase(s.fan, 0.86 + 0.02 * k, 0.94 + 0.02 * k); g.label(name[0].toUpperCase() + name.slice(1), [x + 330, y + 566], { size: tall ? 15 : 19, serif: true, italic: true, anchor: "end", alpha: a }); });
    const L = [s.lx, s.ly], r = s.lr;
    if (L[0] - r * 1.5 < view[2] && L[1] - r * 1.5 < view[3]) loupe(g, look, { at: L, r, angle: s.la, long: 1.5 }, () => {
      g.with({ at: L, scale: MAG }, () => g.with({ at: [-L[0], -L[1]] }, () => {
        const q = r / MAG, near = [L[0] - q, L[1] - q, L[0] + q, L[1] + q];
        if (near[0] < page[0] || near[2] > page[0] + page[2] || near[3] > SHEET[1] + SHEET[3]) { g.rect(...[near[0], near[1], 2 * q, 2 * q], { fill: look.ground }); g.rect(...page, { fill: look.paper }); }
        KEYS.forEach((_, k) => print(g, look, k, { grow: k === 3 ? s.black : 1, view: near }));
      }));
    });
    // on a phone a clean sheet covers the foot of the print, and the words sit on it
    if (tall && s.card > 0.01) { const [x0, y0, x1, y1] = view, h = (y1 - y0) * s.foot, y = y1 - h * s.card; g.rect(x0 - 9, y - 5 * g.px, x1 - x0 + 18, 5 * g.px, { fill: look.shadow, alpha: 0.12 }); g.rect(x0 - 9, y - 2.4 * g.px, x1 - x0 + 18, 3 * g.px, { fill: look.shadow, alpha: 0.16 }); g.rect(x0 - 9, y, x1 - x0 + 18, h + 40, { fill: look.paper, stroke: mix(look.edge, look.paper, 0.3), width: 1 }); }
  },
  notes: {
    answer: "They come from dots of yellow, magenta, cyan and black ink, printed in different sizes. The white paper sends back light of every color. Each colored ink holds back one part of it, and black holds back nearly all. Bigger dots hold back more. From reading distance the eye blends the dots, so four inks can look like red, green, blue or brown.",
    meet: [
      ["Cereal boxes", "Look under a flap for a row of small colored squares. The printer checks each ink there. An extra square is often an ink mixed for that brand alone."],
      ["Color laser printers", "Many of them add a pattern of faint yellow dots to every page. The pattern records the printer's serial number, and on some the date and time."],
      ["The letter K", "In CMYK, K stands for key. Black was the key printing, the one the other three inks were lined up with."],
      ["Highlighter orange", "Four inks can't reach it. Magazine covers that glow were printed with a fifth, fluorescent ink."],
    ],
    number: ["300%", "The most ink many magazine presses allow in one place, out of a possible 400 for four solid layers. More than that dries too slowly."],
    wrong: ["Printers mix red, yellow and blue.", "Red and blue inks each hold back too much light, so their mixtures turn dull. Magenta, yellow and cyan each hold back only about a third of it."],
    about: { name: "CMYK color model", wiki: "https://en.wikipedia.org/wiki/CMYK_color_model" }, see: ["design/halftone", "design/overprint", "color/subtractive-color", "optics/cone-cells"],
  },
};
/** Where the hand holds the glass: on its handle. */
function grip(s) { return polar(s.lr * 1.42, rad(s.la)); }
/** For somebody who can't see the drawing: the inks that lie under the glass. */
function under(s) {
  const q = s.lr / MAG, gap = (v, a, b) => Math.max(a - v, 0, v - b);
  const close = ([x, y, , a = x, b = y]) => { const u = a - x, v = b - y, t = u || v ? clamp(((s.lx - x) * u + (s.ly - y) * v) / (u * u + v * v)) : 0; return Math.hypot(s.lx - x - u * t, s.ly - y - v * t) < q; };
  const inks = KEYS.filter((_, k) => DOTS[k].some((row) => row.some(close)) || BAR.some((p, i) => p.includes(k) && Math.hypot(gap(s.lx, -330 + i * 40, -290 + i * 40), gap(s.ly, 548, 588)) < q));
  return inks.length ? `Under the glass: ${inks.length > 1 ? inks.slice(0, -1).join(", ") + " and " + inks.at(-1) : inks[0]} ink` : "Under the glass: bare paper, with no ink at all";
}
