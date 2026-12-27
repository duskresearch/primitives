import { FACE, SIDE, drape, face, lines, side } from "./_satin.mjs";

const F = FACE.mid, lampAt = (s) => [s.lamp, -120, 420];
// One tall page. The threads lie behind the first curtain. Below them is the cloth seen from the front, and the second curtain falls in front of that.
const LOW = [250, 730], low = (x, y, w, h) => [x + LOW[0], y + LOW[1], w, h];
export default {
  ask: "Why does satin shine?",
  opening: { hang: 0, low: 1, split: 0, lamp: 200, side: 0, light: 0, flat: 0, face: 0, mark: 0, hand: 0 },
  frame: [60, -120, 780, 560], tall: [200, -100, 400, 560],
  title: { set: { hang: 1, low: 0 }, frame: [100, -10, 700, 440], tall: [240, -140, 330, 580], room: [0, 0, 1, 0.665], tallRoom: [0, 0, 1, 0.73] },
  beats: [
    { say: "Both halves of this cloth are made from the same blue yarn.", at: "bl", set: { hang: 1, low: 0, split: 0.487, lamp: 470 }, frame: [250, 100, 400, 374], tall: [320, -40, 270, 480] },
    { say: "The dull half is plain weave. The blue thread goes over one white thread and under the next, so its top is a row of hills. Light bounces off them in all directions.", at: "bl", set: { low: 0, split: 0.487, lamp: 470, side: 1, light: 1 }, frame: [SIDE.plain[0] - 90, SIDE.plain[1] - 88, 190, 112], tall: [SIDE.plain[0] - 41, SIDE.plain[1] - 104, 82, 134] },
    { say: "Satin goes over four threads before it dips. The flat stretches send light one way.", at: "tl", size: "l", set: { side: 1, light: 1, flat: 1 }, frame: [SIDE.satin[0] - 70, SIDE.satin[1] - 90, 230, 116], tall: [SIDE.satin[0] - 33, SIDE.satin[1] - 104, 102, 140] },
    { say: "From the front, white shows wherever the blue dips. If each row dips one thread over from the last, the dips join into slanted lines. That is twill.", at: "r", set: { side: 1, light: 1, flat: 1, face: 1, mark: 1 }, frame: [F[0] - 187, F[1] - 226, 340, 250], tall: [F[0] - 112, F[1] - 220, 190, 250] },
    { say: "Lower down is satin. Its dips move over two threads each time, so no two of them touch. Long flat blue threads fill the rest.", at: "r", set: { face: 1 }, frame: [F[0] + 13, F[1] + 5, 172, 130], tall: [F[0] - 33, F[1] + 14, 110, 150] },
    { say: "What you see is nearly all flat blue thread, lying the same way. The dips are too few to scatter much light, so each fold throws the lamp back at you in one bright band.", at: "r", set: { hang: 1, lamp: 820 }, frame: low(700, 40, 385, 400), tall: low(760, -40, 240, 450) },
  ],
  play: { say: "Drag the lamp to make a dark fold shine. Then try to get one bright band out of plain weave.", at: "bl", set: { hang: 1, hand: 1, lamp: 300 }, frame: low(110, -140, 600, 604), tall: low(180, -270, 460, 700) },
  thumb: 0, strip: [1, 2, 3, 6],
  handles: [{ key: "lamp", min: 215, max: 605, from: 7, keeps: true, label: "Where the lamp hangs", value: (s) => (s.split > 0.5 ? "Plain weave. Every fold stays an even, dull blue" : `Satin. The brightest bands are on the folds beside the lamp, ${s.lamp < 340 ? "toward the left" : s.lamp > 480 ? "toward the right" : "near the middle"}`), at: (s) => [s.lamp + LOW[0], LOW[1] - 50], drag: (p) => p[0] - LOW[0] }],
  choices: true, buttons: [{ name: "plain", label: "Plain weave", from: 7, lasts: 0.8, set: { split: 1 }, says: "The bright bands spread out and fade, and every fold is a dull blue" }, { name: "satin", label: "Satin", from: 7, lasts: 0.8, set: { split: 0 }, says: "Narrow bright bands run down the folds near the lamp" }],
  draw(g, s, env) {
    const { look, view: v } = env, [x0, y0] = s.low > 0.5 ? LOW : [0, 0], at = [x0, y0 - 560 * (1 - s.hang)];
    const near = ([, y]) => v[1] < y + 60 && v[3] > y - 180; // the threads are drawn only while the page is near them
    if (s.side > 0 && near(SIDE.plain)) side(g, look, false, v[0] - 30, v[2] + 30, s.light, env.tall ? 1.6 : 1);
    if (s.flat > 0 && near(SIDE.satin)) side(g, look, true, v[0] - 30, v[2] + 30, s.light, env.tall ? 1.6 : 1);
    if (s.face > 0) g.with({ at: F, rot: FACE.rot }, () => { face(g, look); if (s.mark > 0.01) g.line(lines(s.mark), { stroke: look.wool, width: 6, alpha: 0.5, cap: "butt" }).line(lines(s.mark), { stroke: look.ink, width: 2.2 }); });
    if (s.hang > 0) g.with({ at }, () => drape(g, look, { split: s.split, lamp: lampAt(s), v: [v[0] - at[0], v[1] - at[1], v[2] - at[0], v[3] - at[1]] })); // the curtain goes up, and comes down again in front of the cloth
    if (s.hand > 0) g.with({ at: LOW }, () => { const x = s.lamp, y = -84 - 340 * (1 - s.hand); g.glow([x, y + 34], 170, look.wool, 0.5).line([[x, v[1] - LOW[1] - 10], [x, y]], { stroke: look.edge, width: 1.6 }).circle([x, y + 27], 15, { fill: look.wool, stroke: look.edge, width: 1.1 }).poly([[x - 9, y - 3], [x + 9, y - 3], [x + 15, y + 8], [x + 40, y + 28], [x - 40, y + 28], [x - 15, y + 8]], { fill: look.ochre, stroke: look.edge, width: 1.3 }); });
  },
  notes: {
    answer: "Because its threads lie flat. In plain weave a thread goes over one and under the next, so its bumpy top scatters the light. In satin each long thread passes over four others or more before it dips under one. The flat stretches send light off together, and your eye sees that as shine.",
    meet: [
      ["Ribbon", "Tilt a satin ribbon under a lamp and a bright band runs along it. Many ribbons shine on one side only."],
      ["Ballet shoes", "The outside of a pointe shoe is satin, so a dancer's feet catch the stage lights."],
      ["Cotton sheets", "Cotton woven this way is called sateen. Cotton hairs are short and leave the yarn a little fuzzy, so the shine is softer."],
      ["A snag", "A ring or a rough nail catches satin easily. Between crossings, nothing holds the long threads down."],
    ],
    number: ["4 or more", "is how many threads a satin yarn passes over before it dips under one. The common kinds go over four or over seven. In most satin the long threads run the length of the cloth. In these drawings they run across it."],
    wrong: ["Satin is a kind of silk.", "Satin is a way of weaving. The first satins were silk and came from China, but polyester and nylon can be woven the same way, and today many are."],
    about: { name: "Satin", wiki: "https://en.wikipedia.org/wiki/Satin" }, see: ["textiles/twill", "textiles/plain-weave", "optics/reflection"],
  },
};
