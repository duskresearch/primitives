import { clamp, lerp, smooth } from "../../engine/math.mjs";
import { dusk } from "./parts.mjs";
import { HOME, OX, OY, RO, ROWS, net, ry, sack } from "./_leno.mjs";

const MID = ry(4), HUNG = [-20, -724]; // the middle of the cloth, and where the sack on the first screen hangs, right above it
/** The onion's day. 0 above the page, 1 leaning on its thread, 2 fallen through, 3 leaning again, 4 one of the heap in the sack. */
const rest = (o) => (o <= 1 ? smooth((o - 0.5) / 0.5) : o < 2 ? 1 - smooth((o - 1) * 5) : o <= 3 ? smooth((o - 2.5) / 0.5) : 1 - smooth((o - 3) * 5));
const loose = (s) => smooth((s.plain - 0.72) / 0.28), sink = (s) => s.push * lerp(0.15, 1, loose(s)) * rest(s.onion); // the twist lets it move only a little
function first(s) {
  const o = s.onion, fall = (u) => (1 - clamp(u / 0.6) ** 2) * 380, at = { o, x: OX, r: RO, lean: 12 };
  if (o <= 1) return { ...at, y: OY + sink(s) - fall(o) }; if (o < 2) return { ...at, y: OY + s.push + 1000 * (o - 1) ** 2 }; if (o <= 3) return { ...at, y: OY + sink(s) - fall(o - 2) };
  const u = smooth(o - 3), y0 = OY + s.push * 0.15; return { o, x: lerp(OX, HOME.x, u), y: lerp(y0, HOME.y, u), r: lerp(RO, HOME.r, u), lean: lerp(12, HOME.lean, u) };
}
export default {
  ask: "How can a cloth that is mostly holes keep its shape?",
  opening: { plain: 0, laid: ROWS, tight: 1, push: 96, onion: 0, sack: 0, heap: 0 },
  frame: [-186, MID - 150, 317, 300], tall: [-120, MID - 200, 240, 400],
  title: { set: { plain: 1, laid: 1 }, frame: [HUNG[0] - 318, HUNG[1] - 254, 460, 288], tall: [HUNG[0] - 106, HUNG[1] - 286, 212, 306], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.74] },
  beats: [
    { say: "Each thread in this cloth goes over one and under one, with a lot of air between.", at: "l", set: { plain: 1, laid: 1 }, frame: [-186, MID - 150, 317, 300], tall: [-120, MID - 200, 240, 400], room: [0.34, 0, 1, 1] },
    { say: "Let an onion lean on one thread. In so open a cloth little holds it, so it slides, the next ones pile up, and a gap opens.", at: "l", set: { plain: 1, laid: 1, onion: 1 }, room: [0.34, 0, 1, 1] },
    { say: "Pull those threads out and start again. The upright ones stand in pairs, and blue lies in front of the first thread laid across.", at: "br", set: { laid: 1, tight: 0, onion: 2 }, frame: [-116, -88, 200, 125], tall: [-52, -112, 104, 160], room: [0, 0, 1, 1] },
    { say: "Before the next thread goes in, blue ducks behind its partner and comes up on the other side.", at: "br", set: { laid: 2, tight: 0, onion: 2 }, room: [0, 0, 1, 1] },
    { say: "Next time, it ducks back. Every thread laid across is caught in a twist.", at: "l", set: { laid: 5, tight: 0, onion: 2 }, frame: [-186, -262, 317, 300], tall: [-86, -262, 172, 290], room: [0.34, 0, 1, 1] },
    { say: "Pull the pair straight and the twist closes. It grips the thread the way two crossed fingers would.", at: "bl", set: { laid: 5, onion: 2 }, frame: [-62, ry(2) - 40, 124, 78], tall: [-36, ry(2) - 60, 72, 112], room: [0, 0, 1, 1] },
    { say: "This time the onion can’t open a single hole.", size: "l", at: "l", set: { onion: 3 }, frame: [-186, MID - 150, 317, 300], tall: [-120, MID - 200, 240, 400], room: [0.34, 0, 1, 1] },
    { say: "Threads that only cross can slide. Threads twisted around each other squeeze what lies between them, and the harder the onions pull, the tighter they hold.", at: "r", set: { onion: 4, sack: 1, heap: 1 }, frame: [-170, -496, 340, 532], tall: [-146, -484, 292, 516], room: [0, 0, 0.64, 1] },
  ],
  play: { say: "Try to push the onion down through the net. Then take out the twist and try again.", at: "l", buttons: "left", set: { onion: 3, sack: 0, heap: 2, push: 20 }, frame: [-186, -396, 317, 324], tall: [-120, MID - 200, 240, 370], room: [0.34, 0, 1, 1] },
  handles: [{ key: "push", min: 0, max: 130, from: 9, keeps: true, label: "How hard the onion pushes down", at: (s) => [first(s).x, first(s).y], drag: (p) => p[1] - OY, value: (s) => (s.plain > 0.5 ? (s.push < 25 ? "The onion rests on one thread" : "The threads below have slid together, and a gap is open above the onion") : s.push < 25 ? "The onion rests on one thread, and the net is flat" : "The whole net gives a little, and every hole is still open") }],
  choices: true, buttons: [{ name: "twist", label: "With the twist", from: 9, lasts: 1.5, set: { plain: 0 }, says: "New threads slide in from the left, and every one is caught in a twist" }, { name: "plain", label: "Without it", from: 9, lasts: 1.5, set: { plain: 1 }, says: "The pairs stand straight, and the threads laid across only go over and under" }],
  draw(g, s, env) {
    const { look, view: v } = env, dye = { blue: look.yarn, partner: look.wool, duck: dusk(look, look.wool, 0.07), across: dusk(look, look.linen, 0.16) };
    if (v[3] > -650) sack(g, look, net(s.plain, s.laid, s.tight, sink(s), s.sack), dye, v, { k: s.sack, heap: s.heap, first: first(s) });
    if (v[1] < HUNG[1] + 50) g.with({ at: HUNG }, () => sack(g, look, net(0, ROWS, 1, 0, 1), dye, [v[0] - HUNG[0], v[1] - HUNG[1], v[2] - HUNG[0], v[3] - HUNG[1]], { k: 1, heap: 1 }));
  },
  notes: {
    answer: "In leno, the upright threads come in pairs, and one of each pair twists around its partner between one row and the next. Every thread laid across is caught in a twist and gripped there. The threads hardly slide, so they can stand far apart and the holes stay open.",
    meet: [
      ["Onion sacks", "The net has to be open so the onions stay dry, and strong enough to hold their weight. Oranges, shellfish and firewood often travel in the same weave, though some net bags are knitted."],
      ["Mosquito nets", "The holes must let air in and stay smaller than a mosquito. In a woven net, a twist at every crossing keeps them from opening."],
      ["Thin curtains", "Gauzy curtains are often leno. The twist stops the threads drifting into bunches, so the light comes through evenly."],
      ["Medical gauze", "It looks alike, but most gauze bandage is plain weave. Rub it and you can push its threads aside."],
    ],
    number: ["2", "Threads in every upright of the net. One crosses back and forth behind the other, and each thread laid across is held between them."],
    wrong: ["A net like this must be knotted or glued where the threads cross.", "There is no knot and no glue. The threads only twist around each other, and the pull along the pair keeps the twist shut."],
    about: { name: "Leno weave", wiki: "https://en.wikipedia.org/wiki/Leno_weave" }, see: ["textiles/plain-weave", "textiles/heddle", "textiles/basket-weave"],
  },
};
