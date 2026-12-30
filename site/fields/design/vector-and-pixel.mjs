import { add, clamp, lerp, part, polar, rad, smooth } from "../../engine/math.mjs";
import { anchor, loupe } from "./parts.mjs";
import { CX, CY, H, PULL, R, TOP, W, cells, compass, drawing, marked, photo, sized, wet, wrapping } from "./_vector-and-pixel.mjs";

const ALL = [0, 0, 1, 1], C0 = [-CX, CY], EYE = [0, 66]; // the needle of the compass, and what the magnifying glass is held over
/** Where the pen touches: on the rim of the drawn cherry. */
const pen = (s, a = rad(s.way)) => polar(R * s.k, a, C0);
/** The corner of the marked pixel. */
const even = (n) => 2 * Math.round(n / 2), corner = (s) => sized(add(PULL, [-W / s.n, W / s.n]), s.k);
const thousands = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");

export default {
  ask: "Why does a photo turn into squares when you zoom in, and a logo usually doesn't?",
  // k: size of the pair, n: pixels across the photograph, open and nums: its pixels apart and their numbers, gone: the photograph slid aside,
  // apart and orders: the drawing in pieces, stand, turn, way: the compass, its laps and where its pen ends, glass: the magnifying glass,
  // sheet: the pair printed again and again on a sheet of wrapping paper
  opening: { k: 1, n: 40, open: 0, nums: 0, gone: 0, apart: 0, orders: 0, stand: 0, turn: 0, way: -14, glass: 0, mark: 0, sheet: 0 },
  frame: [-400, -256, 650, 490], tall: [-210, -262, 420, 500],
  title: { at: "tl", room: ALL, tallRoom: [0, 0.3, 1, 1], frame: [-353, -138, 565, 353], tall: [-210, -262, 420, 500] },
  thumb: 0, strip: [2, 3, 4, 7],
  beats: [
    { say: "Each pair on this wrapping paper is a drawing on the left and a photograph on the right. From here, both look sharp.", at: "l", flood: "enamel", set: { sheet: 1 }, room: ALL, tallRoom: ALL, frame: [-3480, -1660, 5333, 3333], tall: [-980, -1500, 2000, 4328] },
    { say: "Zoom in, and only the photograph falls apart.", size: "l", at: "l", flood: "red", room: ALL, tallRoom: ALL, frame: [-108, 41, 220, 110], tall: [-46, -8, 92, 199] },
    { say: "The photograph was a list of squares all along, called pixels. Three numbers say how much red, green and blue each one gets. The list holds nothing finer.", at: "l", flood: "red", set: { open: 1, nums: 1 }, room: ALL, tallRoom: ALL, frame: [-35.05, 77.5, 85, 38], tall: [-8, 75, 26.5, 57.3] },
    { say: "The drawing is a list of orders. Put the compass here, open it this wide, go once around, fill with red. Pictures kept as orders are called vector drawings, and most logos are kept this way.", at: "r", set: { gone: 1, open: 1, apart: 1, orders: 1, stand: 1, turn: 1 }, room: ALL, tallRoom: [0, 0.06, 1, 0.8], frame: [-432, -192, 696, 435], tall: [-222, -152, 240, 378] },
    { say: "Five orders against 3,200 pixels. The photograph needs every one, because a real cherry is a different red at every spot.", at: "tl", room: ALL, set: { open: 1, apart: 1, turn: 1 }, frame: [-566, -279, 840, 525], tall: [-218, -352, 464, 600] },
    { say: "Make both bigger still. The compass goes around again and leaves a fresh, sharp edge. The photograph has no new numbers to offer, so its pixels grow.", at: "l", flood: "red", set: { nums: 1, stand: 1, turn: 2, way: 1 }, room: ALL, tallRoom: ALL, frame: [-28.4, 79, 51.6, 32.25], tall: [-10, 78, 22.8, 49.3] },
    { say: "Your screen is made of pixels too. The drawing is cut into them last, to fit the size you asked for. The photograph was cut into its own on the day it was taken.", at: "r", set: { turn: 2, glass: 1 }, room: ALL, tallRoom: ALL, frame: [-273, -182, 820, 512], tall: [-150, -222, 300, 650] },
  ],
  play: { say: "Pull the marked pixel smaller until the photograph looks as sharp as the drawing. Now open the compass wide, and see which one keeps its edge.", at: "l", set: { glass: 0, stand: 1, turn: 3, k: 1, n: 20, mark: 1 }, room: ALL, tallRoom: [0, 0.12, 1, 0.81], frame: [-474, -178, 750, 469], tall: [-210, -236, 400, 530] },
  handles: [
    { key: "k", min: 0.4, max: 1.25, label: "How wide the compass is open", from: 8, at: (s) => pen(s), drag: (p) => ((p[0] - C0[0]) * Math.cos(rad(-14)) + (p[1] - C0[1]) * Math.sin(rad(-14))) / R,
      value: (s) => `Both cherries at ${Math.round(s.k * 100)} percent. The drawing still takes five orders, the photograph ${thousands(2 * even(s.n) ** 2)} pixels` },
    { key: "n", min: 6, max: 60, step: 2, label: "Pixels across the photograph", from: 8, at: corner, drag: (p, s) => { const o = sized(PULL, s.k); return (W * s.k) / clamp((o[0] - p[0] + p[1] - o[1]) / 2, 2, 60); },
      value: (s) => `${thousands(2 * even(s.n) ** 2)} pixels in the photograph, five orders in the drawing` },
  ],
  draw(g, s, env) {
    const { look, px, tall } = env, n = even(s.n), up = smooth(s.stand * 1.6);
    g.flood(look.ground); // the page itself, also when the words sit on red
    if (s.sheet > 0.003) wrapping(g, s.sheet, tall);
    drawing(g, { k: s.k, apart: s.apart, orders: s.orders, tall });
    if (s.gone < 0.995) {
      // while the pixels change size, one photograph gives way to the next finer one
      const low = 2 * Math.floor(s.n / 2 + 1e-6), finer = clamp((s.n - low) / 2), o = { k: s.k, dx: smooth(part(s.gone, 0.25, 1)) * 760, open: s.open, nums: s.nums };
      photo(g, { n: low, ...o }); if (finer > 0.004) g.with({ alpha: smooth(finer) }, () => photo(g, { n: low + 2, ...o }));
    }
    if (s.mark > 0.01) marked(g, s.n, s.k, s.mark);
    if (up > 0.003) {
      const lap = Math.max(0, Math.ceil(s.turn) - 1), start = rad(s.way) - Math.PI * 2 + (lap === 1 ? 0.6 : 0), a = lerp(start, rad(s.way), smooth(part(s.turn - lap, 0.4, 1))), z = clamp((px / 0.5) ** 0.55, 0.2, 1);
      wet(g, C0, R * s.k, start, a, z, up);
      compass(g, { c: C0, tip: pen(s, a), s: z, lift: 1 - up });
    }
    if (s.mark > 0.01) {
      const b = sized([0, TOP + H], s.k), y = b[1] + 20 * px;
      anchor(g, look, corner(s), { s: 13 * px, alpha: s.mark });
      g.label("5 orders", [b[0] - 9 * px, y], { size: 18, serif: true, italic: true, anchor: "end", alpha: s.mark }).label(thousands(2 * n * n) + " pixels", [b[0] + 3 * px, y], { size: 18, serif: true, italic: true, anchor: "start", alpha: s.mark });
    }
    if (s.glass > 0.003) {
      const off = 1 - smooth(s.glass), at = add(EYE, [-560 * off, 470 * off]), m = 8, r = 118;
      loupe(g, look, { at, r, angle: 140, long: 1.7 }, () => g.with({ at, scale: m }, () => g.with({ at: [-EYE[0], -EYE[1]] }, () => cells(g, { n, c: EYE, r: r / m }))));
    }
  },
  notes: {
    answer: "A photo is kept as a raster image: a list of colors, one for each square of a grid. Make it bigger, and the same squares are stretched. A logo is usually kept as a list of shapes, such as a circle this wide in this red. The computer draws them again at any size you ask for, so the edge stays sharp.",
    meet: [
      ["Emoji", "On an iPhone the letters are drawn from curves, but every emoji is a small picture, at most 160 pixels across. Make both huge, and only the letters stay sharp."],
      ["Satellite view", "The streets on a phone map are drawn from lines, so their edges stay sharp at every zoom. Switch to the satellite view and the ground is a photograph, which turns soft and blocky."],
      ["Asteroids, 1979", "This arcade game had no pixels. Its screen steered one beam of electrons from corner to corner and drew every rock as a few straight lines."],
      ["Cross-stitch", "The chart is a grid in which every square names one color of thread. That makes it a list of pixels, and a curve made of whole crosses climbs in steps."],
    ],
    number: ["9,600", "numbers make up this page's small photograph, three for each of its 3,200 pixels. A 12-megapixel phone photo works out to about 36 million. The drawing takes five orders."],
    wrong: ["Enlarging a photo brings out hidden detail.", "In films someone says \"enhance\", and a blurry face turns sharp. A bigger copy holds no more than the small one did. Software can fill in new pixels, but it guesses them from other pictures, and the guess can be a face that was never there."],
    about: { name: "Vector graphics", wiki: "https://en.wikipedia.org/wiki/Vector_graphics" }, see: ["design/pen-tool", "design/anti-aliasing", "photography/photosite", "computing/bit"],
  },
};
