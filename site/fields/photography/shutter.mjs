// The camera cut in half, seen from the side, with the lens on the left. One unit is a millimeter; page x is -z of the camera, page y is down.
// The lens is drawn as one thin lens of 50 mm at x = -22, so a far point really does come to a point on the sensor at x = 28.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, phase, polar, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SPEEDS, gap, photo, sensor, shot, tones } from "./parts.mjs";

const BACK = 37, CHIP = 28, STOP = -22, HOLE = 9; // back of the body, face of the sensor, the iris and its radius (f/2.8)
// where the dial is: over its eleven pictures, on the camera, in the reader's hands (and how large it is there)
const RING = [23, -76], RINGT = [86, -79], HOME = [23, -46.4], hand = (tall) => (tall ? { at: [86, -54], k: 2.9 } : { at: [86, -46], k: 2.05 });
/** The number at the mark. On the way to the darkest picture the whole wheel turns, dial and pictures together. */
const turned = (s) => s.i + 4 * phase(s.wheel, 0, 0.62) * s.up;
// the blades of the shutter, on the same arms as shutter() in parts.mjs, seen from their edge
const rad = (d) => (d * Math.PI) / 180, SW = 34, HIGH = 8.6, PIVOT = [-44, -3.3];
const RIVETS = [-10.65, -3.55, 3.55, 10.65].map((y, i) => { const a = -y - PIVOT[1], b = -[17.2, 17.9, 18.6, 19.3][i] - PIVOT[1]; return [(a - b) / (2 * Math.sin(rad(SW))), (a + b) / (2 * Math.cos(rad(SW)))]; });
const bladeY = (i, t) => { const a = rad(lerp(SW, -SW, t)); return PIVOT[1] + RIVETS[i][0] * Math.sin(a) + RIVETS[i][1] * Math.cos(a); };
const stopsAt = (i) => { const a = Math.floor(clamp(i, 0, 9)), l = (k) => Math.log2(60 / SPEEDS[k]); return lerp(l(a), l(a + 1), i - a); };

const CLOSE = { frame: [-13, -27, 58, 54], tall: [-9, -31, 48, 62] }, NEAR = { frame: [10, -17.5, 24, 35], tall: [6, -19, 26, 38] };
export default {
  ask: "What does the shutter do while a picture is taken?",
  opening: { first: 0, second: 0, press: 0, out: 0, up: 0, all: 0, wheel: 0, hand: 0, i: 6 },
  frame: [-62, -56, 106, 98], tall: [-50, -58, 90, 100],
  title: { set: {}, frame: [-50, -54, 92, 96], tall: [-49, -53, 90, 96], at: "tl", room: [0.35, 0.165, 0.96, 0.985], tallRoom: [0, 0.27, 1, 0.97] },
  beats: [
    { say: "Light pours in through the lens all the time. A thin silver curtain stands in its way, and the sensor behind it sits in the dark.", set: {}, ...CLOSE, at: "r" },
    { say: "Press the button and the silver curtain drops. Light piles up.", set: { first: 1, press: 1 }, ...NEAR, at: "r" },
    { say: "Then a red curtain drops after it, and the sensor is in the dark again. That is all the light this picture will ever get.", set: { first: 1, second: 1 }, ...NEAR, at: "r" },
    { say: "Open the back, slide the sensor out and turn it around. This is 1/60 of a second of light. The lens throws its picture upside down.", set: { first: 1, second: 1, out: 1 }, frame: [22, -36, 100, 74], tall: [59, -37, 54, 74], at: "r" },
    { say: "The dial on top sets how long the red curtain waits. 30 means 1/30 of a second, twice as long as 1/60.", set: { first: 1, second: 1, out: 1, up: 1 }, frame: [RING[0] - 13, RING[1] - 20.5, 26, 25], tall: [RINGT[0] - 13.2, RINGT[1] - 21, 26.4, 32], at: "l" },
    { say: "Twice the time lets in twice the light.", size: "l", set: { first: 1, second: 1, out: 1, up: 1, all: 1 }, frame: [RING[0] - 21, RING[1] - 21, 42, 42], tall: [RINGT[0] - 20.3, RINGT[1] - 23, 40.6, 46], at: "r" },
    { say: "Only the wait changed. In 1/1000 of a second too little light lands, and the picture is nearly black. In a full second so much piles up that it burns white.", set: { first: 1, second: 1, out: 1, up: 1, all: 1, wheel: 1 }, frame: [RING[0] - 5.6, RING[1] - 20.4, 20.2, 17.6], tall: [RINGT[0] - 5.2, RINGT[1] - 21, 19.6, 26], at: "r" },
  ],
  play: { say: "Set the dial and press the button. Find how long the red curtain can wait before the mountains melt away. The real waits differ far more than these.", at: "bl", set: { first: 1, second: 1, out: 1, up: 0, all: 0, wheel: 1, hand: 1, i: 7 }, frame: [-52, -69.5, 172, 111], tall: [15, -86, 104, 124] },
  handles: [{ key: "i", min: 0, max: 10, step: 1, glide: true, from: 8, label: "Shutter time, from a whole second to a thousandth", value: (s) => { const v = SPEEDS[Math.round(s.i)]; return `${v === 1 ? "One second" : `1/${v} of a second`}. The picture is ${["almost all white", "nearly white", "burned out, and the mountains are gone", "burned out, and the mountains are hardly there", "very bright", "bright", "well lit", "a little dark", "dark", "very dark", "nearly black"][Math.round(s.i)]}`; }, at: (s, env) => { const h = hand(env.tall); return polar(9 * h.k, ((10 - s.i) / 11) * TAU - TAU / 4, h.at); } }],
  buttons: [{ name: "press", label: "Press", from: 8, lasts: 5, calm: 4.99, says: (s) => `The silver curtain falls, the red one follows, and the sensor comes out again with a picture taken in ${s.i < 0.5 ? "a full second" : `1/${SPEEDS[Math.round(s.i)]} of a second`}` }],
  thumb: 0, strip: [0, 2, 4, 6],
  draw(g, s, env) {
    const { look } = env, S = shot(look), q = env.since?.press ?? Infinity; let { first, second, press, out } = s;
    if (q < Infinity) { // the sensor goes home while the curtains are wound up, then they fall one after the other
      const wait = 0.12 + 0.235 * (10 - s.i), t2 = 1.05 + wait; out = 1 - phase(q, 0, 0.6) + phase(q, t2 + 0.32, t2 + 1.35); press = phase(q, 0.6, 0.75) - phase(q, 1.1, 1.4);
      first = q < 0.65 ? 1 - phase(q, 0.1, 0.62) : phase(q, 0.75, 1.05); second = q < 0.65 ? 1 - phase(q, 0.1, 0.62) : phase(q, t2, t2 + 0.3);
    }
    if (env.view[3] > -50) cutaway(g, look, S, { first, second, press, out, stops: stopsAt(s.i) });
    theDial(g, look, s, env.tall);
    // the picture that was taken last, once it hangs in the open. It stays until the next one
    const done = q < Infinity ? phase(q, 1.05 + 0.12 + 0.235 * (10 - s.i) + 1.2, 1.05 + 0.12 + 0.235 * (10 - s.i) + 1.45) : 0;
    if (done > 0.01) g.label(Math.round(s.i) ? `Taken in 1/${SPEEDS[Math.round(s.i)]} second` : "Taken in a full second", [86, env.tall ? 33 : 29], { size: 15, anchor: "middle", alpha: done * s.hand });
  },
  notes: {
    answer: "A shutter is a timer for light. It keeps the sensor in the dark, lets light fall on it for a set time, called the shutter speed, then shuts it out again. Light piles up for as long as the shutter is open, so twice the time gives twice the light and a brighter picture.",
    meet: [
      ["The click", "In a camera without a mirror, the sound is mostly the curtains being stopped and wound up again. In a reflex camera the loudest part is usually a mirror flipping out of the way."],
      ["Phones", "Most phone cameras have no moving shutter. The chip itself starts and stops counting, and the click is a recording."],
      ["Night skies", "To catch faint stars a photographer may leave the shutter open for 20 seconds or more, with the camera on a tripod."],
      ["The dial", "The numbers are fractions with the top left off. 125 means 1/125 of a second."],
    ],
    number: ["2×", "One step toward the slow end of this dial about doubles the time the sensor can see, and with it the light."],
    wrong: ["A faster shutter speed makes the curtains move faster.", "They always fall at the same speed. A faster setting sends the red one after the silver one sooner."],
    about: { name: "Shutter (photography)", wiki: "https://en.wikipedia.org/wiki/Shutter_(photography)" }, see: ["photography/focal-plane-shutter", "photography/motion-blur", "optics/iris-diaphragm"],
  },
};

const flipY = (pts) => pts.map(([x, y]) => [x, -y]).reverse();
/** A surface of a lens, as points from the top rim to the bottom one. x at the middle, how much it bows, radius. */
const surf = (x, bow, r) => range(21, (i) => { const y = lerp(-r, r, i / 20); return [x + bow * (y / r) ** 2, y]; });
// four groups of glass, six pieces, the old and still common way to build a 50 mm lens
const GLASS = [[surf(-42.6, 6, 21), surf(-37.8, 3.4, 21)], [surf(-36.4, 5.2, 17), surf(-30, 0, 17)], [surf(-30, 0, 17), surf(-28.4, 4.6, 14.4)], [surf(-15.6, -4.2, 13), surf(-13.2, 0, 13)], [surf(-13.2, 0, 13), surf(-8.4, -3.6, 13)], [surf(-7.4, 1.9, 13.4), surf(-2, -1.9, 13.4)]];

function cutaway(g, look, S, { first, second, press, out, stops }) {
  const ink = look.edge, dark = mix(look.edge, look.sea, 0.2), black = mix(look.edge, look.dusk, 0.1), chrome = look.silver, cut = shade(look.brass, -0.08), L = look.light;
  const metal = (p, c = cut, o = {}) => { g.poly(p, { fill: c, stroke: ink, width: 1.3, ...o }); g.hatch(p, { gap: 1.5, slope: 1, stroke: shade(c, -0.4), width: 0.8, alpha: 0.55 }); };
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], bar = (x0, x1, y0, y1, c) => g.poly(box(x0, y0, x1, y1), { fill: c, stroke: ink, width: 1.1 });
  g.shadow([-3, 40.5], 46, 3.2, 0.6);
  // the button and the far side of the top
  const by = -46.4 + 1.6 * press; bar(4.2, 11.8, by - 3.2, -46, g.linear([4, 0], [12, 0], [[0, shade(chrome, 0.25)], [0.4, chrome], [1, shade(chrome, -0.45)]])); bar(2.8, 13.2, -48, -46, shade(chrome, -0.2));
  // inside: the dark room, and the back of the barrel
  g.poly([[1, -39], [4, -45], [33, -45], [33, -39], [BACK - 1, -39], [BACK - 1, 37], [1, 37]], { fill: g.linear([0, -45], [0, 38], [[0, mix(dark, look.sea, 0.22)], [0.24, dark], [1, black]]) });
  g.poly(box(-46, -26, 2, 26), { fill: g.linear([0, -26], [0, 26], [[0, ink], [0.4, mix(dark, look.sea, 0.2)], [1, ink]]) });
  // light: five far points of the place, each a bundle as wide as the hole in the iris
  const [top, low] = gap(first, second), y0 = -top, y1 = -low, WALL = 20.4, STEEL = 23, far = -330, red = -gap(1, second)[0];
  const r0 = red <= -12 ? -29 : red, p1 = Math.max(y0, y1), path = [[STOP, -30], [WALL, -30], [WALL, r0], [STEEL, r0], [STEEL, y0], [CHIP, y0], [CHIP, p1], [STEEL, p1], [STEEL, 30], [STOP, 30]]; // what the curtains leave open
  g.with({ blend: "screen" }, () => {
    for (const yi of [-11, -5.5, 0, 5.5, 11]) {
      const inY = (x) => (yi / 50) * (x - STOP);
      g.poly([[far, inY(far) - HOLE], [STOP, -HOLE], [STOP, HOLE], [far, inY(far) + HOLE]], { fill: g.linear([-150, 0], [STOP, 0], [[0, alpha(L, 0)], [0.55, alpha(L, 0.14)], [1, alpha(L, 0.3)]]) });
      g.with({ clip: path }, () => g.poly([[STOP, -HOLE], [CHIP, yi], [STOP, HOLE]], { fill: g.linear([STOP, 0], [CHIP, 0], [[0, alpha(L, 0.3)], [1, alpha(L, 0.42)]]) }));
    }
  });
  // glass
  for (const [a, b] of GLASS) { const p = [...a, ...[...b].reverse()]; g.poly(p, { fill: g.linear([0, -20], [0, 20], [[0, alpha(mix(look.sea, look.paper, 0.45), 0.5)], [0.5, alpha(mix(look.sea, look.paper, 0.5), 0.2)], [1, alpha(look.dusk, 0.45)]]), stroke: ink, width: 1.2 }); g.line([a.map(([x, y]) => [x + 0.35, y * 0.96])], { stroke: mix(look.paper, look.sea, 0.2), width: 1.1, alpha: 0.75 }); }
  // the iris, edge on
  for (const k of [-1, 1]) g.line([[[STOP, k * HOLE], [STOP, k * 15.4]]], { stroke: chrome, thick: 0.6, cap: "butt" });
  // the sensor, once it has left the body, is painted last; inside, it stands behind the curtains
  if (out < 0.3) chip(g, look, S, out, stops);
  if (y1 - y0 > 0.1) { g.with({ blend: "screen" }, () => { g.poly(box(CHIP - 1.6, y0, CHIP + 0.1, y1), { fill: g.linear([CHIP - 1.6, 0], [CHIP, 0], [[0, alpha(L, 0)], [1, alpha(look.paper, 0.95)]]) }); }); }
  // the box between lens and shutter: ribs keep stray light from bouncing on to the sensor
  for (const k of [-1, 1]) {
    const teeth = range(9, (i) => { const x = lerp(3.2, 18.6, i / 8), y = lerp(19.4, 15.2, i / 8); return [[x, y], [x + 0.35, y - 1.5]]; }).flat(), wall = [...teeth, [19.4, 13.4], [19.4, 21.6], [3.2, 21.6]].map(([x, y]) => [x, y * k]); metal(wall, mix(dark, look.sea, 0.35));
  }
  // light resting on the closed curtain, then the curtains themselves
  for (const [t, c, x, m] of [[1 - second, look.leather, 20.3, -1], [first, look.silver, 22.9, 1]]) for (let i = 3; i >= 0; i--) {
    const y = -bladeY(i, t) * m, X = x + (3 - i) * 0.5, p = box(X, y - HIGH / 2, X + 0.42, y + HIGH / 2); g.poly(p, { fill: shade(c, -0.05 * i + 0.05), stroke: ink, width: 0.8 }); g.line([[[X + 0.1, y - HIGH / 2 + 0.2], [X + 0.1, y + HIGH / 2 - 0.2]]], { stroke: mix(c, look.light, 0.55), width: 1.1, alpha: 0.85 });
  }
  // where the light is stopped it lies on the steel
  const lit = (x, a, b, c) => b - a > 0.05 && g.with({ blend: "screen" }, () => g.poly(box(x - 2.6, a, x, b), { fill: g.linear([x - 2.6, 0], [x, 0], [[0, alpha(c, 0)], [1, alpha(c, 0.62)]]) }).line([[[x, a], [x, b]]], { stroke: look.paper, width: 1.4, alpha: 0.75 }));
  lit(20.6, -11, clamp(red, -11, 11), L); lit(23.4, clamp(Math.max(y1, red), -11, 11), 11, L);
  for (const k of [-1, 1]) metal(box(25.3, k * 12.5, 26.8, k * 27), mix(look.sea, look.silver, 0.3));
  // the shell: brass under chrome, with red leather glued on
  metal([[0, -21.8], [0, -40], [1.6, -40], [1.6, -46.4], [34.4, -46.4], [34.4, -40], [BACK, -40], [BACK, -24], [BACK - 2.4, -24], [BACK - 2.4, -37.6], [32, -37.6], [32, -44], [4, -44], [4, -37.6], [2.4, -37.6], [2.4, -21.8]]);
  metal([[0, 21.8], [0, 38], [BACK, 38], [BACK, 24], [BACK - 2.4, 24], [BACK - 2.4, 35.6], [2.4, 35.6], [2.4, 21.8]]); metal(box(2.4, -28.6, BACK - 2.4, -27));
  g.line([[[1.6, -46.4], [34.4, -46.4]], [[0, -40], [0, -28]], [[0, 32.5], [0, 38]]], { stroke: shade(chrome, 0.3), width: 2.6, cap: "butt" });
  for (const [x0, x1, a, b] of [[-1.3, 0, -27.4, -21.8], [-1.3, 0, 21.8, 32.4], [BACK, BACK + 1.3, -34, -24], [BACK, BACK + 1.3, 24, 32.4]]) g.rect(x0, a, x1 - x0, b - a, { fill: look.leather, stroke: ink, width: 1 });
  // the viewfinder: a window, a slanted half mirror, an eyepiece
  const pane = mix(look.sea, look.paper, 0.4); g.poly(box(12, -41, 21, -31.4), { fill: alpha(pane, 0.35), stroke: ink, width: 1.1 }).line([[[12, -31.4], [21, -41]]], { stroke: shade(look.brass, 0.3), width: 1.4 });
  g.poly([...surf(1, 0, 4).map(([x, y]) => [x, y - 36.2]), ...surf(2.6, 0.8, 4).map(([x, y]) => [x, y - 36.2]).reverse()], { fill: alpha(pane, 0.75), stroke: ink, width: 1 }); g.poly([...surf(34.2, 1, 4).map(([x, y]) => [x, y - 36.2]), ...surf(37.6, -1.2, 4).map(([x, y]) => [x, y - 36.2]).reverse()], { fill: alpha(pane, 0.75), stroke: ink, width: 1 });
  // the barrel, cut above and below
  for (const k of [1, -1]) {
    const f = k > 0 ? flipY : (p) => p, up = (p) => f(p.map(([x, y]) => [x, -y]));
    metal(up([[-46.4, 25], [-43, 23], [-43, 21.2], [-34.2, 21.2], [-34.2, 17.2], [-29.8, 17.2], [-29.8, 15.6], [-23.4, 14.6], [-23.4, 15.8], [-20.6, 15.8], [-20.6, 13.2], [-7.6, 13.2], [-7.6, 13.6], [-1.6, 13.6], [1.4, 17.4], [1.4, 21.8], [-3, 21.8], [-3, 26.4], [-46.4, 26.4]]), shade(look.brass, -0.3));
    for (const [z0, z1, r, c, n] of [[5.6, 12.2, 29.4, chrome, 7], [12.2, 20.2, 28, dark, 0], [20.2, 35.2, 30.6, chrome, 15], [35.2, 42.4, 28.6, dark, 0], [42.4, 47, 30, chrome, 0]]) { const p = up([[-z1, 26], [-z0, 26], [-z0, r], [-z1, r]]); metal(p, c === dark ? mix(dark, look.silver, 0.18) : cut); g.line([up([[-z1, r - 0.25], [-z0, r - 0.25]])], { stroke: c === dark ? mix(dark, look.silver, 0.45) : shade(c, k > 0 ? -0.25 : 0.25), width: 2.4, cap: "butt" }); if (n) g.line(range(n, (i) => up([[-z0 - ((i + 0.5) / n) * (z1 - z0), r - 0.7], [-z0 - ((i + 0.5) / n) * (z1 - z0), r + 0.25]])), { stroke: ink, width: 1.1 }); }
    metal(up([[-3, 21.8], [0, 21.8], [0, 29.6], [-3, 29.6]]), shade(chrome, -0.12)); g.line([up([[-5.6, 25.6], [-3, 25.6]])], { stroke: ink, width: 1 });
  }
  // the little door in the back drops open and the sensor slides out over it
  const a = (phase(out, 0, 0.32) * 91 * Math.PI) / 180; g.with({ at: [BACK - 1.2, 24], rot: a }, () => { metal(box(-1.2, -48, 1.2, 0)); g.rect(1.2, -48, 1.3, 48, { fill: look.leather, stroke: ink, width: 1 }); }); g.circle([BACK - 1.2, 24], 1.5, { fill: chrome, stroke: ink, width: 1 });
  if (out >= 0.3) chip(g, look, S, out, stops);
}
/** The sensor: on edge inside the camera, then out through the back, then turned to face the reader. */
function chip(g, look, S, out, stops) {
  const x = lerp(CHIP + 0.42, 86, phase(out, 0.26, 0.86)), w = space(g, { yaw: -90 * (1 - phase(out, 0.58, 1)), pitch: 0, at: [x, 0] });
  sensor(w, look, { standing: true, sheen: 0.4, picture: (h) => photo(h, look, S, [-18, -12, 36, 24], { flip: true, tone: tones(look, { stops }) }) }); w.done();
}
/** The top of the dial: a milled edge, a click stop for every number, and numbers small enough that 1000 keeps to its own place. */
function face(g, look, r, i0) {
  g.line(range(88, (i) => [polar(r * 0.945, (i / 88) * TAU), polar(r * 0.995, (i / 88) * TAU)]), { stroke: shade(look.silver, -0.5), width: 0.8, alpha: 0.7 });
  g.circle([0, 0], r * 0.93, { fill: g.radial([0, 0], r, [[0, shade(look.silver, 0.12)], [1, shade(look.silver, -0.16)]], [-r * 0.4, -r * 0.4]), stroke: shade(look.silver, -0.5), width: 0.8 });
  for (const q of [0.4, 0.37]) g.circle([0, 0], r * q, { stroke: shade(look.silver, q > 0.38 ? -0.45 : 0.4), width: 0.9 });
  SPEEDS.forEach((v, i) => { const a = ((i - i0) / 11) * TAU - TAU / 4, red = i === i0, ink = red ? shade(look.leather, -0.12) : look.edge; g.circle(polar(r * 0.865, a), r * 0.016, { fill: ink }); g.type(String(v), polar(r * 0.69, a), r * [0.235, 0.225, 0.182, 0.148][String(v).length - 1], { font: "Libre Franklin, Arial, sans-serif", weight: 600, fill: ink, rot: a + TAU / 4 }); });
}
/** The speed dial: on the camera seen from its edge, or lifted off and turned to face us, with eleven pictures fanned out from under it. */
function theDial(g, look, s, tall) {
  const u = phase(s.up, 0, 0.7), h = s.hand, H = hand(tall), R = tall ? RINGT : RING, pos = [0, 1].map((k) => lerp(lerp(HOME[k], R[k], u), H.at[k], h)), k = 1 + (H.k - 1) * h, now = turned(s), tilt = 90 * clamp(phase(s.up, 0.1, 0.6) + phase(s.hand, 0.1, 0.6)), r = 9;
  const fan = phase(s.up, 0.78, 1), all = phase(s.all, 0, 1) * (1 - phase(s.wheel, 0.62, 1)), lift = phase(s.up, 0.55, 0.82);
  // the pictures nearest the mark lie on top; the others spread around the wheel or hide under their neighbors
  if (lift > 0) for (const [i, d] of range(11, (i) => [i, ((i - now + 16.5) % 11) - 5.5]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))) {
    const a = ((clamp(d, -1, 1) * fan + (d - clamp(d, -1, 1)) * all) / 11) * TAU - TAU / 4, small = shot(look, { fine: false });
    g.with({ at: polar(16.1 * lift, a, pos), rot: a + TAU / 4 }, () => { g.rect(-3.75, -2.5, 7.7, 5.4, { fill: look.shadow, alpha: 0.5 }).rect(-3.85, -2.65, 7.7, 5.3, { fill: look.paper, stroke: look.edge, width: 1 }); photo(g, look, small, [-3.6, -2.4, 7.2, 4.8], { tone: tones(look, { stops: stopsAt(i) }) }); });
  }
  const w = space(g, { yaw: 0, pitch: tilt, at: pos, scale: k }), i0 = Math.round(now), step = TAU / 11;
  w.shadow([0, 0, 0], 10.5, 10.5, 0.5 * Math.sin(rad(tilt))); w.cylinder({ at: [0, 0, 0], r: 3.4, h: 1, color: shade(look.silver, -0.3), layer: 0 }); w.cylinder({ at: [0, 0, 0.6], r, h: 5, color: look.silver, lines: 2, n: 88, layer: 1, gloss: 0.4 });
  if (tilt > 1) w.decal([0, 0, 5.62], [1, 0, 0], [0, -1, 0], () => g.with({ rot: -(now - i0) * step }, () => face(g, look, r, i0)), { layer: 2 }); w.done();
  if (h > 0.5) g.poly([[0, -9 * k - 0.8], [-0.95 * k, -10.7 * k - 0.8], [0.95 * k, -10.7 * k - 0.8]].map(([x, y]) => [pos[0] + x, pos[1] + y]), { fill: look.leather, stroke: look.edge, width: 1, alpha: phase(h, 0.5, 1) });
}
