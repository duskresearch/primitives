// A wedge splits a log by opening its mouth. The crack runs far ahead of the steel, so the sharp edge soon touches nothing.
import { solve } from "../../engine/math.mjs";
import { H, LONG, THICK, calm, headOf, log, pushes, sledge, split, stump } from "./_wedge.mjs";

const box = (x, y, w, h) => [x - w / 2, y - h / 2, w, h];

export default {
  ask: "How can a short wedge split a whole log?",
  opening: { hits: 1, own: 0, d: 45, thick: THICK, saw: 1, up: 1, red: 0, lost: 0, left: 0, right: 0 },
  frame: box(40, 100, 700, 700), tall: box(0, 130, 460, 720),
  title: { set: { hits: 0.603, saw: 0, up: 0 }, frame: box(-28, -153, 600, 393), tall: box(20, -46, 370, 640) },
  beats: [
    { say: "One blow from a heavy hammer, and the steel wedge bites into the end of the log.", at: "l", set: { hits: 1, saw: 0, up: 0 }, frame: box(70, -30, 520, 420), tall: box(10, 10, 330, 480) },
    { say: "Cut the log open. The wedge is only a little way in, and already a crack runs far below it.", at: "r", set: { hits: 1 }, frame: box(0, 130, 420, 620), tall: box(0, 150, 340, 580) },
    { say: "The sharp edge touches nothing.", size: "l", at: "l", on: "cream", room: [0.36, 0.1, 1, 1], set: { hits: 1, left: 1 }, frame: box(0, 34, 90, 80), tall: box(0, 32, 50, 84) },
    { say: "The sloping sides do the work. One long push down turns into two short, stronger ones that force the log apart: four strips of red on top, six on each side.", at: "l", set: { hits: 2, red: 1 }, frame: box(0, -8, 270, 405), tall: box(0, 20, 270, 440) },
    { say: "The two halves are stiff. Force them apart at the top, and they pull apart far below it too. There the long fibers of the wood let go of each other, one by one.", at: "r", on: "cream", room: [0, 0.1, 0.62, 1], set: { hits: 2, right: 1 }, frame: box(0, 244, 60, 56), tall: box(0, 244, 36, 64) },
    { say: "More than half of the push is used up by steel rubbing on wood. The red that is left fits the two sides, piece for piece. The same rubbing holds the wedge in place between blows.", at: "l", set: { hits: 2.12, up: 0, red: 1, lost: 1 }, frame: box(110, -110, 560, 564), tall: box(30, -70, 400, 640) },
    { say: "The crack comes out at the bottom, and the log falls in two. The wedge went a third of the way down. The stiff halves carried its push the rest of the way.", at: "tl", set: { hits: 3, saw: 0, up: 0 }, frame: box(-150, 195, 760, 590), tall: box(0, 300, 650, 720) },
  ],
  play: { say: "Drag the wedge down until the log splits. Then try the thin wedge and the thick one. One of them never gets there.", at: "l", set: { own: 1, d: 78, hits: 2, red: 1, lost: 1, saw: 1, up: 1 }, frame: box(118, 152, 640, 676), tall: box(0, 112, 440, 800) },
  handles: [{ key: "d", min: 40, max: LONG - 2, label: "How deep the wedge is", from: 8, value: (s) => { const k = split(s), cm = (u) => Math.round(u * 0.15); return k.fall > 0 ? "The log has split in two" : `The wedge is ${cm(k.d)} centimeters in, and the crack reaches ${cm(k.a)} of ${cm(H)}`; }, at: (s) => [0, headOf(split(s)) + 24], drag: (p, s) => solve((d) => headOf(split({ ...s, d })) + 24 - p[1], 40, LONG - 2) }],
  choices: true, buttons: [{ name: "thin", label: "Thin", from: 8, lasts: 0.6, set: { thick: 7.5 } }, { name: "medium", label: "Medium", from: 8, lasts: 0.6, set: { thick: THICK } }, { name: "thick", label: "Thick", from: 8, lasts: 0.6, set: { thick: 30 } }],
  thumb: 2, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look } = env, k = split(s);
    stump(g, look, k); log(g, look, k, s.saw, s.lost * s.red);
    if (s.red > 0) pushes(g, look, k, { show: s.red * (1 - k.fall), lost: s.lost });
    if (!env.tall) calm(g, look, s);
    const away = Math.max(s.up, k.fall); if (away < 1) sledge(g, look, { y: k.d - LONG - 9, up: k.up + 40 * away, away });
  },
  notes: {
    answer: "A wedge is a simple machine, a ramp that moves. As it goes down, its sloping sides turn one long push into two short, stronger pushes that force the halves of the log apart at the top. The halves are stiff, so they pull apart far below the wedge as well, and the crack runs ahead of it to the other end.",
    meet: [["Doorstops", "Kick one under a door and it squeezes in tight between the door and the floor. Rubbing keeps it there."], ["Splitting stone", "Quarry workers tap a row of small steel wedges into drilled holes, each a little at a time, until a whole block of granite comes loose along the line."], ["Axes", "The head is a wedge on a stick. A splitting ax is fatter than a felling ax, because it has to open the wood and not only cut it."], ["Zippers", "The slider hides a small wedge that forces the two rows of teeth apart when you pull it down."]],
    number: ["5.5×", "After the first blow, the crack in this log is five and a half times as deep as the wedge that made it."],
    wrong: ["A wedge cuts its way through the wood.", "Only the first blow cuts. After that the crack is ahead of the edge, and the sides do all the work."],
    about: { name: "Wedge", wiki: "https://en.wikipedia.org/wiki/Wedge" }, see: ["objects/zipper", "mechanics/inclined-plane", "mechanics/screw"],
  },
};
