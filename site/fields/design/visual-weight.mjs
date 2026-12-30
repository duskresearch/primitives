// Birds on wires, seen flat. One bird is made to differ from the rest in one way at a time. Then the page is shown as the eye really gets it: one small sharp patch in a blur.
import { clamp, lerp, smooth } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { sheet } from "./parts.mjs";
import { H, SMALL, W, beak, crown, flock, scene } from "./_visual-weight.mjs";

const ALL = [0, 0, 1, 1], BLUR = 19, PATCH = 66, wide = { frame: [40, 62, 960, 590], tall: [430, 60, 420, 690] };

export default {
  ask: "What makes you look at one thing on a page before all the others?",
  opening: { k: SMALL, hx: 640, pale: 0, alone: 0, night: 0, cherry: 0, blur: 0, gx: 364, gy: 424, gr: 0, out: 0, up: 0 },
  ...wide,
  title: { set: { k: 0.84, up: 1, hx: 700 }, at: "tl", flood: "yellow", frame: [-5, 150, 960, 600], tall: [468, 60, 500, 690], room: [0, 0.1, 1, 1], tallRoom: [0, 0.24, 1, 1] },
  beats: [
    { say: "The birds are all the same size and the same black. Your eyes wander along the wires and settle on none of them.", at: "tl", flood: "yellow", set: {}, ...wide, tallRoom: [0, 0.17, 1, 1] },
    { say: "One of them grows, and the wire sags under it. You look there first.", at: "tl", flood: "yellow", set: { k: 0.62 }, frame: [40, 62, 960, 620], tall: [430, 60, 440, 720], tallRoom: [0, 0.17, 1, 1] },
    { say: "It shrinks back and the others fade. Now the dark one comes first.", at: "tr", flood: "yellow", set: { pale: 1 }, ...wide, tallRoom: [0, 0.17, 1, 1] },
    { say: "All black again, but the flock crowds together and leaves one bird alone on its wire. The empty space points at it.", at: "tr", flood: "yellow", set: { alone: 1, hx: 790 }, frame: [40, 62, 960, 590], tall: [390, 60, 460, 720], tallRoom: [0, 0.17, 1, 1] },
    { say: "Slide in black paper,\nand the dark bird is lost.", size: "l", at: "tr", flood: "black", set: { pale: 1, night: 1, up: 1 }, frame: [130, 255, 860, 537.5], tall: [495, 213, 290, 627], room: ALL, tallRoom: ALL },
    { say: "The eye goes to whatever differs from the things around it. One spot of red is enough, as long as nothing near it is red.", at: "bl", flood: "yellow", set: { cherry: 1, up: 1 }, frame: [476, 462, 300, 150], tall: [584, 397, 125, 270.5], room: [0, 0, 1, 0.8], tallRoom: ALL },
    { say: "Part of the reason is in your eye. It sees sharply only in one small patch, about as wide as your thumb at arm's length. All the rest is a blur.", at: "tl", flood: "yellow", set: { k: 0.7, blur: 1, gr: 1 }, frame: [40, 30, 960, 640], tall: [282, 60, 500, 760], tallRoom: [0, 0.17, 1, 1] },
    { say: "In the blur the small birds melt away. The big dark one is still there, so that is where the sharp patch jumps next.", at: "tr", flood: "yellow", set: { k: 0.7, blur: 1, gr: 0.95, gx: 568, gy: 397 }, frame: [345, 262, 655, 409], tall: [440, 210, 420, 560], room: [0, 0, 1, 1], tallRoom: [0, 0.17, 1, 1] },
    { say: "A poster is planned that way. The big bird comes first, because it still stands out in the blur. Then comes the headline. The small print waits until you are close.", at: "l", set: { k: 0.62, hx: 640, out: 1 }, frame: [-40, -60, 1080, 1534], tall: [-40, -30, 1080, 1474], room: [0.3, 0, 0.94, 1] },
  ],
  play: { say: "Pull the bird's head down until the headline wins, and squint to check. Then see if a cherry can win it back.", at: "r", set: { k: 0.5, hx: 640, alone: 1, out: 1 }, frame: [-40, -60, 1080, 1534], tall: [-40, -30, 1080, 1474], room: [0.03, 0, 0.67, 1] },
  handles: [
    { key: "k", min: SMALL, max: 0.85, label: "Size of the bird", from: 10, keeps: true, at: (s) => crown(flock(s).hero), drag: (p, s) => (flock(s).hero.p[1] - p[1]) / 369,
      value: (s) => `The bird is ${(s.k / SMALL).toFixed(1)} times as tall as the others` },
    { key: "hx", min: 110, max: 860, label: "Place on the wire", from: 10, keeps: true, at: (s) => { const [x, y] = flock(s).hero.p; return [x, y + 16]; }, drag: (p) => p[0],
      value: (s) => (s.hx < 430 ? "The bird stands in the middle of the crowd" : s.hx < 560 ? "The bird stands at the edge of the crowd" : "The bird stands alone on its wire") },
  ],
  buttons: [
    { name: "squint", label: "Squint", from: 10, lasts: 1, set: { blur: 1 }, says: (s) => (s.k < 0.3 ? "The poster blurs. The headline is still there, and the bird is hard to find" : "The poster blurs. The bird and the headline are still there, and the small print is a gray smudge") },
    { name: "open", label: "Open your eyes", from: 10, lasts: 1, set: { blur: 0 }, says: "The poster is sharp again, down to the small print" },
    { name: "fruit", label: "Give it a cherry", from: 10, lasts: 1, set: { cherry: 1 }, says: "A cherry swings in and hangs from the bird's beak, the only red on the poster" },
  ],
  thumb: 0, strip: [2, 5, 7, 9],
  draw(g, s, env) {
    const { look, view: v } = env, F = flock(s), out = smooth(s.out), far = 240;
    // up close the poster runs off every side of the page. Its edges come in as the camera pulls back
    const x0 = lerp(v[0] - far, 0, out), x1 = lerp(v[2] + far, W, out), y0 = lerp(v[1] - far, 0, out), y1 = lerp(v[3] + far, H, out), edge = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    if (out > 0) sheet(g, look, x0, y0, x1 - x0, y1 - y0, { color: look.yellow, lift: 0.7 }); else g.flood(look.yellow);
    // black paper slides in from the right, and every bird is printed in the color that belongs to the paper it is on
    const slid = clamp((s.night - 0.06) / 0.88), cut = slid > 0 ? lerp(v[2] + 12, v[0] - 12, slid * slid * (3 - 2 * slid)) : v[2] + 99, box = (a, b) => [[a, v[1] - 9], [b, v[1] - 9], [b, v[3] + 9], [a, v[3] + 9]], day = { ...s, night: 0, pale: Math.max(0, s.pale - s.night) };
    if (slid > 0) {
      g.poly(box(cut, v[2] + 20), { fill: look.black }).line([[cut, v[1] - 9], [cut, v[3] + 9]], { stroke: mix(look.black, look.paper, 0.4), width: 2 });
      g.with({ clip: box(cut, v[2] + 20) }, () => scene(g, look, { ...s, night: 1, pale: 1 }, F, { span: [cut, v[2] + 20] }));
    }
    if (cut > v[0] - 9) g.with({ clip: slid > 0 ? box(v[0] - 20, cut) : edge }, () => {
      const span = [Math.max(x0, v[0] - 20), Math.min(x1, v[2] + 20, cut)], blur = smooth(s.blur) * BLUR;
      scene(g, look, day, F, { spread: blur, span });
      // the sharp patch, soft at its rim
      if (s.gr > 0.01 && blur > 0.3) { const r = PATCH * s.gr * 1.3; scene(g, look, s, F, { near: [s.gx, s.gy, r], span: [Math.max(span[0], s.gx - r), Math.min(span[1], s.gx + r)] }); }
    });
  },
  notes: {
    answer: "You see sharply only in one small patch, and the rest of your view is a blur. Large things and things much darker or lighter than the paper still stand out there, so your eye moves to them. Your brain also compares each thing with its neighbors, so an odd color or a lone bird pulls too. Designers call this pull visual weight.",
    meet: [
      ["Price tags", "The whole euros or dollars are often printed much bigger than the cents, so the smaller half of the price is seen last."],
      ["Painters", "They half close their eyes in front of a picture. The details go and the big darks and lights stay, which shows what a visitor will see from across the room."],
      ["High-visibility vests", "The dye soaks up ultraviolet and blue light and gives it back as yellow or orange. By day the vest looks brighter than ordinary cloth, in colors a street has little of."],
      ["The first word on a sign", "A road sign keeps wide empty space around its words. Fill that space with small print and the name of the town takes longer to find."],
    ],
    number: ["2°", "How much of your view is really sharp. That is about the width of your thumb held out at arm's length."],
    wrong: ["You look at a page from the top left corner.", "That is where you start to read. Before that, your eye has usually gone to whatever stands out most, wherever it is."],
    about: { name: "Visual hierarchy", wiki: "https://en.wikipedia.org/wiki/Visual_hierarchy" }, see: ["optics/eye", "photography/negative-space", "optics/simultaneous-contrast", "perception/figure-and-ground"],
  },
};
