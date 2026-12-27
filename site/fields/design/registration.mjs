// Registration. The picture goes through four printings, so the same sheet has to come back to the same place four times.
// Five units are one millimeter. Space: x right, y away, z up. The artwork is drawn y down, like the page.
import { add, clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { over } from "./_ink.mjs";
import { cross, stencil } from "./_registration.mjs";
import palette from "./look.mjs";
import { INKS, sheet } from "./parts.mjs";

const MM = 5, W = 262, H = 330, CROSS = [[0, -288], [231, -13], [0, 274], [-231, -13]];
const OUT = [334, 406], IN = [288, 360], BAR = 30, GAP = 268, HOVER = 380, AWAY = 2600; // heights are measured on the page, so they read the same at any tilt
const PIN = 27, TALL = 22, PINS = [[-W - PIN, -190], [-W - PIN, 190], [-40, -H - PIN]];
const snap = (v) => (Math.abs(v) < 1.3 ? 0 : v);
const corners = ([x, y]) => [[-x, -y], [x, -y], [x, y], [-x, y]], ease = (t, a, b) => smooth(part(t, a, b));

/** The moments of one printing: the screen starts down, touches, the ink is across, it is up again. The first waits for the other three to leave. */
const beat = (k) => (k === 0 ? [0.34, 0.6, 0.82, 1] : [0.2, 0.48, 0.74, 1]);
/** How high screen k hangs at moment t. Each printing takes one unit of t. */
function height(k, t, first) {
  if (k < first) return AWAY;
  const u = t - k, [a, b, c, d] = beat(k);
  if (first === 0 && k > 0 && t < 1) return lerp((k + 1) * GAP, AWAY, ease(t, 0.1 * (3 - k), 0.36 + 0.1 * (3 - k)));
  return u < b ? lerp(k === 0 ? GAP : AWAY, 0, ease(u, a, b)) : u < d ? lerp(0, HOVER, ease(u, c, d)) : lerp(HOVER, AWAY, ease(u, d, d + 0.24));
}
/** The sheet pushed against the two stops on its left. Turned by r it touches only the near one, so that contact decides where it lies. slide: how far along the stops. */
function pushed(r, slide) { const n = [-Math.cos(r), -Math.sin(r)], q = PINS[0], d = q[0] * n[0] + q[1] * n[1] - W - PIN; return [n[0] * d + n[1] * slide, n[1] * d - n[0] * slide]; }

/** Where an ink lies, in words, for somebody who can't see the drawing. */
function slip(name, x, y) {
  const far = (v, a, b) => (Math.abs(v) < 0.05 ? [] : [`${Math.abs(v).toFixed(1)} millimeters ${v < 0 ? a : b}`]), off = [...far(x, "to the left of", "to the right of"), ...far(y, "above", "below")];
  return off.length ? `The ${name} cross is ${off.join(" the black one and ")}${off.length > 1 ? " it" : " the black one"}` : `The ${name} cross lies exactly on the black one`;
}

export default {
  ask: "How do four inks land in exactly the same spot?",
  opening: { yaw: 0, tilt: 90, yx: 0, yy: 0, mx: 0, my: 0, cx: 0, cy: 0, rise: 1, ink: 5, swap: 0, slide: 0, pins: 0, again: 0, mark: 14 },
  frame: [-262, -330, 524, 660], tall: [-262, -330, 524, 660],
  title: { set: { rise: 0, ink: 0, yaw: -4, yx: -12, yy: 9, mx: 13, my: -6, cx: -5, cy: -11 }, room: [0.496, 0.125, 0.99, 1.115], tallRoom: [0.09, 0.09, 0.91, 0.7], frame: [-262, -330, 524, 660], tall: [-240, -320, 480, 640] },
  beats: [
    { say: "One sheet of paper goes through four printings: first yellow, then magenta, then cyan, then black.", set: { ink: 0, yaw: 32, tilt: 27 }, frame: [-520, -1345, 1040, 1620], tall: [-510, -1320, 1020, 1640], at: "l" },
    { say: "Each ink has a screen, a mesh that is open only where that ink belongs. Pull the ink across, lift, and yellow is done.", set: { ink: 1, yaw: 32, tilt: 38 }, frame: [-520, -750, 1040, 1080], tall: [-410, -770, 820, 1120], tallRoom: [0, 0.07, 1, 0.86], at: "r" },
    { say: "Magenta, cyan and black follow, each through a screen of its own.", set: { ink: 4, yaw: -30, tilt: 38, mx: MM }, frame: [-520, -750, 1040, 1080], tall: [-410, -770, 820, 1120], tallRoom: [0, 0.07, 1, 0.86], at: "l" },
    { say: "Here the paper moved one millimeter before the magenta went on. Yellow shows along one side of a cherry, and a dark edge along the other.", set: { mx: MM }, frame: [-195, -44.5, 208, 87], tall: [-46, -76, 104, 225], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], at: "tl", flood: over(palette.cyan, palette.paper) },
    { say: "The same slip shows in the margin. Every ink prints a small cross there, so you can read which ink is out, and by how much.", set: { mx: MM }, frame: [-20, 249.5, 45, 45], tall: [-17, 250, 39, 42], tallRoom: [0, 0.08, 1, 0.84], room: [0.03, 0.02, 0.62, 1], at: "r", flood: "paper" },
    { say: "So the paper is pushed against brass stops. Two along one side hold it straight, but it can still slide along them.", set: { mx: MM, swap: 1, pins: 2, slide: 74, yaw: -26, tilt: 50 }, frame: [-430, -300, 640, 600], tall: [-396, -300, 520, 640], tallRoom: [0, 0.08, 1, 0.84], at: "l" },
    { size: "l", say: "A third stop around the corner leaves the paper only one way to lie.", set: { mx: MM, swap: 1, pins: 3, yaw: 33, tilt: 50 }, frame: [-480, -150, 920, 590], tall: [-392, -330, 590, 670], tallRoom: [0, 0.08, 1, 0.86], at: "bl" },
    { say: "The paper goes back to the same three stops for every ink, so every ink finds it in the same place. Four printings land as one picture.", set: { swap: 1, pins: 3, again: 1 }, frame: [-330, -372, 620, 760], tall: [-330, -350, 620, 750], tallRoom: [0, 0.08, 1, 0.82], at: "r" },
  ],
  play: { say: "Drag the yellow, magenta and cyan crosses onto the black ones, until no fringe of color is left around the cherries.", set: { swap: 1, pins: 0, again: 1, yx: -13, yy: 7, mx: 12, my: 9, cx: 6, cy: -12, mark: 20 }, frame: [-262, -84, 524, 414], tall: [-262, -330, 524, 660], room: [0.369, 0.1, 0.966, 1], tallRoom: [0.05, 0.09, 0.95, 0.86], at: "l" },
  thumb: 5, strip: [1, 2, 4, 7],
  handles: [["y", 3, "yellow"], ["m", 1, "magenta"], ["c", 2, "cyan"]].map(([k, i, name]) => ({ from: 9, keys: [k + "x", k + "y"], ranges: [[-24, 24], [-24, 24]], label: [`Slide the ${name} ink sideways`, `Slide the ${name} ink up or down`], value: (s) => slip(name, s[k + "x"] / MM, s[k + "y"] / MM), at: (s) => add(CROSS[i], [s[k + "x"], s[k + "y"]]), drag: (p) => ({ [k + "x"]: snap(p[0] - CROSS[i][0]), [k + "y"]: snap(p[1] - CROSS[i][1]) }) })),
  notes: {
    answer: "When a picture is printed by hand, each ink goes on by itself, so the paper has to come back to the same place every time. It is pushed against three fixed stops, two along one side and one around the corner, which leave it only one way to lie. A small cross printed in every ink shows any slip. Making the four prints line up is called registration.",
    meet: [
      ["Old comic books", "The color often sits a little outside its black outline. They were made to be cheap, and an ink that landed slightly off was good enough."],
      ["A T-shirt with four colors", "The shirt stays flat on a board. The screens come down on it one after another, each to the same position, so the inks meet."],
      ["Japanese woodblock prints", "Two notches are cut into every block, one for a corner of the paper and one for its long edge. The printer sets each sheet into the same notches for every color."],
      ["The flaps of a food box", "Open one out and look for small colored squares or a cross. They are printed outside the picture so the printer can check each ink."],
    ],
    number: ["3", "Stops that fix a sheet of paper. On a flat table it can slide two ways and it can turn. Each stop takes one of these away, and then nothing is left."],
    wrong: ["That blurry newspaper photo was out of focus.", "Look for a thin colored fringe along the edges. It often means that one of the four inks landed a little to the side, and that alone can blur a sharp photo."],
    about: { name: "Printing registration", wiki: "https://en.wikipedia.org/wiki/Printing_registration" },
    see: ["design/cmyk", "bookbinding/imposition", "color/subtractive-color"],
  },
  draw(g, s, env) {
    const { look } = env, tilt = Math.min(90, s.tilt), w = space(g, { yaw: s.yaw, pitch: tilt }), c = Math.cos((tilt * Math.PI) / 180), flat = c < 0.004, z = (h) => h / c;
    const off = [[s.yx, s.yy], [s.mx, s.my], [s.cx, s.cy], [0, 0]], E = look.enamel, B = look.brass, wood = mix(B, look.paper, 0.32);
    const print = (k, o) => g.with({ at: o }, () => { stencil(g, look, k); for (const q of CROSS) cross(g, look, k, q, s.mark); });
    /** A sheet with some of its inks down. inks: 0 to 1 for each, how far the ink has been pulled across it. */
    const lay = ([x, y], r, inks, layer) => w.decal([x, y, 0], [Math.cos(r), Math.sin(r), 0], [Math.sin(r), -Math.cos(r), 0], () => sheet(g, look, -W, -H, 2 * W, 2 * H, { lift: 0.18 }, () => inks.forEach((n, k) => { if (n <= 0) return; const y1 = lerp(-H, H, n); g.with({ clip: n < 1 ? [[-W, -H], [W, -H], [W, y1], [-W, y1]] : undefined }, () => print(k, off[k])); })), { layer });

    // ---- the sheets: a finished one leaves, the next comes in with its yellow already on it
    const second = s.swap > 0.7, t = second ? 1 + 4 * part(s.again, 0.12, 0.98) : s.ink, first = second ? 1 : 0, pulled = (T) => range(4, (k) => part(T - k, beat(k)[1], beat(k)[2])), go = ease(s.swap, 0.16, 0.8);
    if (s.swap < 1) lay([60 * go, 740 * go + 700 * ease(s.swap, 0.45, 1)], -0.1 * go, s.rise === 0 || (flat && s.rise < 1) ? [1, 1, 1, 1] : pulled(s.rise < 1 ? 0 : s.ink), 0);
    if (go > 0) { const r = -0.1 * (1 - ease(s.swap, 0.86, 1)), q = pushed(r, s.slide); lay([q[0] + 46 * (1 - ease(s.swap, 0.76, 0.9)), q[1] - 740 * (1 - go)], r, second ? [1, ...pulled(t).slice(1)] : [1, 0, 0, 0], 1); }

    // ---- the stops
    PINS.forEach((q, i) => {
      const d = i < 2 ? part(s.pins, 1.5 + 0.12 * i, 1.82 + 0.12 * i) : part(s.pins, 2, 2.85); if (d <= 0) return;
      const Z = flat ? 0 : z(AWAY * (1 - d) ** 1.7), on = Z > 0 ? part(d, 0.4, 1) : 1, [x, y] = add(q, i < 2 ? [-1, 0] : [0, -1], flat ? 900 * (1 - d) ** 2 : 0);
      w.shadow([x + 9, y - 9, 0], PIN * 1.45, PIN * 1.45, 0.55 * on); w.cylinder({ at: [x, y, Z], r: PIN, h: TALL, color: B, gloss: 0.5, lines: 2, layer: 3 });
      w.decal([x, y, Z + TALL], [1, 0, 0], [0, -1, 0], () => { const disc = (r, a, b, k = 1) => g.circle([0, 0], r, { fill: g.linear([-r * k, -r * k], [r * k, r * k], [[0, shade(B, a)], [0.5, B], [1, shade(B, b)]]), stroke: look.edge, width: 0.9 }); disc(PIN * 0.99, 0.6, -0.25); disc(PIN * 0.66, 0.5, -0.3, -1); g.line([[-PIN * 0.46, PIN * 0.22], [PIN * 0.46, -PIN * 0.22]], { stroke: look.edge, thick: 5.5, cap: "butt" }); }, { layer: 3.1 });
    });
    if (s.slide > 40 && s.swap > 0.99) w.decal([-W - 34, 0, 0], [1, 0, 0], [0, -1, 0], () => g.arrow([0, s.slide], [0, -s.slide], { both: true, thick: 5, stroke: shade(look.cyan, -0.25), alpha: ease(s.swap, 0.99, 1) }), { layer: 2 });

    // ---- the screens
    if (!flat && s.rise > 0) for (let k = 0; k < 4; k++) {
      const up = s.rise < 1, rest = (k + 1) * GAP, e = ease(s.rise, 0.1 + 0.06 * (3 - k), 0.7 + 0.06 * (3 - k)), low = TALL * c;
      const ink = up ? rest * e : Math.max(low, height(k, t, first)), frame = up ? lerp(AWAY, rest, ease(s.rise, 0.3 + 0.05 * k, 0.85 + 0.05 * k)) : ink, L = 10 + k * 5;
      const plane = (h, draw, layer) => w.decal([0, 0, z(h)], [1, 0, 0], [0, -1, 0], draw, { layer });
      // the line every cross hangs on, one length below each screen
      if (s.ink < 0.05 && s.rise > 0.9 && !second) { const a = part(s.rise, 0.9, 1) * (1 - part(s.ink, 0, 0.05)); w.paint([0, 0, 0], () => g.line(CROSS.map((q) => { const b = w.p([q[0], -q[1], 0]); return [[b[0], b[1] - k * GAP], [b[0], b[1] - (k + a) * GAP]]; }), { stroke: look.edge, width: 1.2 }), { layer: L - 1 }); }
      if (frame < AWAY * 0.98) plane(frame, () => { const [a, b] = IN; g.rect(-a, -b, 2 * a, 2 * b, { fill: look.paper, alpha: 0.46 }); g.line([...range(29, (i) => [[-a + (i * a) / 14, -b], [-a + (i * a) / 14, b]]), ...range(37, (i) => [[-a, -b + (i * b) / 18], [a, -b + (i * b) / 18]])], { stroke: look.shadow, width: 0.6, alpha: 0.22 }); }, L);
      if (ink < AWAY * 0.98) plane(ink, () => print(k, up ? off[k].map((v) => v * (1 - e)) : off[k]), L + 1);
      if (frame >= AWAY * 0.98) continue;
      w.extrude({ at: [0, 0, z(frame)], shape: corners(OUT), holes: [corners(IN)], h: BAR, color: E, gloss: 0.3, layer: L + 2 });
      plane(frame + BAR * c, () => { const [a, b] = OUT; g.line([[-a + 5, b - 6], [-a + 5, -b + 5], [a - 6, -b + 5]], { stroke: shade(E, 0.55), width: 1.3, alpha: 0.75, cap: "butt" }); for (const [x, y] of corners([(a + IN[0]) / 2, (b + IN[1]) / 2])) g.circle([x + 1.5, y + 2.5], 11, { fill: look.edge, alpha: 0.4 }).circle([x, y], 11, { fill: g.linear([x - 11, y - 11], [x + 11, y + 11], [[0, shade(B, 0.55)], [1, shade(B, -0.2)]]), stroke: look.edge, width: 0.9 }).line([[x - 7, y - 4], [x + 7, y + 4]], { stroke: look.edge, width: 1.3 }); }, L + 2.1);
      // the blade that pulls the ink across the mesh, from the back to the front
      const u = t - k; if (up || u < 0.1) continue;
      const [a, b, m] = beat(k), y = lerp(300, -300, ease(u, b, m)), Z = z(frame) + (k === 0 ? z(AWAY * (1 - ease(u, a - 0.1, b - 0.04))) : 0), color = look[INKS[k].key];
      w.box({ at: [0, y, Z], size: [500, 9, 24], color: look.black, layer: L + 2.5 }); w.cylinder({ at: [-236, y - 13, Z + 9], axis: "x", r: 9, h: 472, n: 24, color, gloss: 0.7, layer: L + 2.6 }); w.box({ at: [0, y, Z + 24], size: [512, 30, 50], color: wood, layer: L + 2.7 });
      w.decal([0, y - 15, Z + 24], [1, 0, 0], [0, 0, -1], () => g.line(range(4, (i) => range(15, (j) => [lerp(-250, 250, j / 14), -9 - i * 10 + 2.4 * Math.sin(j * 0.9 + i * 2)])), { stroke: shade(wood, -0.3), width: 0.8, alpha: 0.55 }), { layer: L + 2.8 });
    }
    // the slip, measured on the page
    w.done();
    if (flat && !env.thumb && Math.abs(s.mx - MM) < 0.01 && Math.abs(s.my) < 0.01) { const a = add(CROSS[2], [0, -17.4]), b = add(a, [s.mx, 0]); g.dim(a, b, `${(s.mx / MM).toFixed(0)} mm`, { above: true, size: 15, color: look.ink, stroke: look.ink }); }
  },
};
