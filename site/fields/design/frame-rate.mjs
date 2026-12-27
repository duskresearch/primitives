import { dotAt, hold, R, table } from "./_frame-rate.mjs";

const sheet = [-390, -300, 780, 610];
/** The longest step in the swing, measured in widths of the dot, when each drawing stays up for h of the 24 moments. */
const leap = (h, amp) => { const a = dotAt(6, amp), b = dotAt(6 + h, amp); return Math.hypot(a[0] - b[0], a[1] - b[1]) / (2 * R); };
const seen = (h, amp) => { const k = leap(h, amp); return `${24 / h} drawings a second. At its fastest the dot moves ${k.toFixed(1)} times its own width from one drawing to the next, so ${k < 1 ? "the dots overlap and join up" : "you see separate dots"}`; };
export default {
  ask: "How many drawings does it take to make a movement?",
  live: true, still: 0.18,
  opening: { v: 1, fan: 0, row: 0, film: 0, onion: 0, trail: 0, amp: 14, near: 0 },
  frame: sheet, tall: sheet,
  title: { set: { fan: 1 }, frame: [-395, -400, 1000, 800], tall: [-300, -420, 760, 960], at: "bl" },
  beats: [
    { say: "Four drawings take turns, each one up for a quarter of a second. That is long enough to look at every one, so the wings jump.", set: { v: 0, row: 1 }, frame: [-420, -330, 1130, 680], tall: [-390, -295, 780, 760] },
    { say: "At twelve drawings a second, the wings beat.", size: "l", room: [0.034, 0.07, 0.966, 0.77], set: { v: 1, row: 1 }, frame: [-385, -295, 1420, 600], tall: [-390, -295, 780, 1050] },
    { say: "Nothing on any sheet moves. But lay three neighbors on top of each other, and each wing still covers part of the last. Your brain joins them into one movement.", at: "r", set: { v: 1, row: 1, onion: 1 }, frame: [-318, -270, 420, 400], tall: [-286, -285, 440, 560] },
    { say: "Film shows twenty-four pictures a second, so each drawing goes on it twice. Animators call this working on twos.", at: "l", set: { v: 1, row: 1, film: 1 }, frame: [1500, -290, 1010, 580], tall: [1505, -480, 790, 960] },
    { say: "Now swing the red dot wide and fast. On twos it leaps farther than its own width, and your eye picks out separate dots.", at: "r", set: { v: 1, trail: 1, amp: 46 }, frame: sheet, tall: [-196, -290, 586, 590] },
    { say: "Add a drawing in every gap. This is working on ones, twenty-four drawings a second. Each dot now overlaps the last, and they join up again.", at: "bl", on: "paper", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { v: 2, trail: 1, amp: 46, near: 1 }, frame: [-112, -26, 440, 276], tall: [-41, -284, 306, 662] },
    { say: "Your brain joins small steps into movement. A slow swing takes small steps, so twelve drawings a second will do. A fast one needs all twenty-four to keep its steps small.", at: "r", room: null, set: { v: 1, trail: 1, amp: 19 }, frame: [-80, -160, 470, 470], tall: [-140, -230, 520, 520] },
  ],
  play: { say: "Pull the dot out to swing it faster, and stop as soon as it breaks into separate dots. Then join them up again with more drawings.", at: "l", set: { v: 1, trail: 1, amp: 22 }, frame: sheet, tall: [-196, -290, 586, 590] },
  handles: [{ key: "amp", min: 8, max: 50, label: "Width of the swing, in degrees", from: 8, keeps: true, value: (s) => seen(hold(s.v), s.amp), at: (s) => dotAt(0, s.amp) }],
  choices: true, buttons: [
    { name: "four", label: "4 a second", from: 8, lasts: 1, says: (s) => seen(6, s.amp), set: { v: 0 } },
    { name: "twelve", label: "12 a second", from: 8, lasts: 1, says: (s) => seen(2, s.amp), set: { v: 1 } },
    { name: "twentyfour", label: "24 a second", from: 8, lasts: 1, says: (s) => seen(1, s.amp), set: { v: 2 } },
  ],
  strip: [0, 2, 4, 5],
  draw(g, s, env) { table(g, s, env); },
  notes: {
    answer: "About twelve new drawings a second are enough for most movements. Film shows twenty-four pictures a second, so each drawing is used twice, which animators call working on twos. A fast movement takes big steps between drawings, so it gets a new drawing for every picture, twenty-four a second. Your brain joins small steps into movement.",
    meet: [
      ["Cartoon films", "Most hand-drawn films run on twos and switch to ones for a quick turn, a run or a throw."],
      ["Japanese television", "Many series work on threes. Eight drawings a second save time and money, and give the movement a snap of its own."],
      ["Spider-Man: Into the Spider-Verse", "Early on, Miles moves on twos while the more practiced Peter moves on ones. Miles looks a step behind until he learns to swing."],
      ["Drawing numbers", "On twos, the sheets in a stack are often numbered 1, 3, 5, 7. The even numbers are left free in case a drawing has to go in between."],
    ],
    number: ["12", "New drawings a second are enough for most drawn movement, with each one shown twice."],
    wrong: ["Smooth animation needs a new drawing for every picture on the film.", "Much of it uses each drawing two or even three times. Only fast movement needs a new one every time."],
    about: { name: "Frame rate", wiki: "https://en.wikipedia.org/wiki/Frame_rate" }, see: ["cinema/frame-rate", "design/zoetrope", "mechanics/pendulum", "perception/wagon-wheel-effect"],
  },
};
