import { clamp, lerp, phase } from "../../engine/math.mjs";
import { ROWS, SHIFT, SPLIT, cloth, force, grip, holds, layout, pegs, plainFor, tear } from "./_basket-weave.mjs";

// The plain cloth stands beside the paired one, or above it on a phone. Both feel the same pull on the last screen.
const BESIDE = (tall) => (tall ? [0, -410] : [-500, 0]), step = (v, n) => Math.round(v * n) / n, pull = (s) => { const T = tear(s.open, 1); return force(T.n, 1); };
const EDGE = (tall) => (tall ? 92 : 62); // from one cloth to the other when both are seen edge on
export default {
  ask: "Why weave threads two at a time?",
  opening: { twin: 1, tail: 0, edge: 0, tug: 0, plain: 0, open: 0, peg: 0, same: 0 },
  frame: [-150, -40, 300, 270], tall: [-150, -40, 300, 270],
  title: { set: { tail: 1 }, frame: [-321, -31, 360, 225], tall: [-180, -46, 172, 232], room: [0, 0, 1, 1] },
  beats: [
    { say: "Start with an open plain weave. Every thread goes over one, under one.", at: "l", set: { twin: 0 }, frame: [-140, -30, 232, 215], tall: [-140, -34, 152, 240], room: [0.36, 0, 1, 1] },
    { say: "Lay a second thread beside every one, and each pair crosses as one. This is basket weave.", at: "l", set: {}, room: [0.36, 0, 1, 1] },
    { say: "Seen from the edge, a lone blue thread bends at every thread it meets. In pairs, below, it bends half as often.", at: "br", set: { edge: 1 }, frame: [-104, SPLIT - 86, 208, 114], tall: [-52, SPLIT - 134, 104, 172] },
    { say: "Every bend grips. Pull both blue threads equally hard, and the one with fewer bends slides.", at: "bl", set: { edge: 1, tug: 1 }, frame: [34, SPLIT - 86, 214, 114], tall: [98, SPLIT - 134, 150, 172] },
    { say: "Now tear the plain cloth. Its threads are gripped too tightly to slide, so two or three take the whole pull, and snap.", at: "l", set: { plain: 66 }, frame: [-690, -106, 350, 316], tall: [-142, -526, 284, 350], room: [0.36, 0, 1, 1] },
    { say: "Threads in pairs slide in and share the pull.", size: "l", at: "r", set: { plain: 66, open: 66, peg: 1 }, frame: [-146, -112, 358, 322], tall: [-142, -116, 284, 350], room: [0, 0, 0.62, 1] },
    { say: "Fewer bends let the threads slide. Sliding lets them share the pull, so a tear has to break a whole bundle at once.", at: "bl", set: { plain: 66, open: 66, peg: 1 }, frame: [-84, 28, 168, 105], tall: [-50, 18, 100, 150], room: [0, 0, 1, 1] },
  ],
  play: { say: "Drag the peg. Both cloths get the same pull. Find one that rips the plain cloth in two and leaves the pairs whole.", at: "bl", set: { open: 26, same: 1 }, frame: [-705, -116, 910, 350], tall: [-160, -526, 320, 762] },
  handles: [{ key: "open", min: 0, max: 90, from: 8, label: "How hard both cloths are pulled", at: (s) => grip(s.open, tear(s.open, 1)), drag: (p) => p[0] - 60, value: (s) => { const F = pull(s), n = Math.max(1, Math.round(tear(s.open, 1).n)); return `${n} ${n > 1 ? "threads share" : "thread takes"} the pull in the paired cloth. The plain cloth ${holds(F) ? "still holds" : s.open > 66 ? "is torn in two" : "is ripping"}`; } }],
  draw(g, s, env) {
    const { look, tall, view } = env, open = step(s.open, 2), F = pull(s), other = step(lerp(s.plain, plainFor(F), s.same), 2), [bx, by] = BESIDE(tall), B = [bx - (tall ? 0 : 420 * s.tail), by - (tall ? 90 * s.peg * (1 - s.same) : 0)]; // on a phone the plain cloth moves up out of the way until both are pulled. On the title it stays out of sight, however wide the screen
    if (view[0] < B[0] + 290 && view[1] < B[1] + 240) g.with({ at: B }, () => { const T = tear(other, 0); cloth(g, look, layout(0, 1, 0, 0, other, 0)); pegs(g, look, other, T, lerp(force(T.n, 0), F, s.same)); });

    // The paired cloth. To be seen edge on it is cut along the blue pair: the near half slides away and the rest turns.
    const twin = step(s.twin, 120), tail = step(s.tail, 80), tug = step(s.tug, 80), slide = step(30 * phase(tug, 0.4, 1), 2);
    const low = tall ? 150 * phase(s.plain / 66, 0.35, 0.95) * (1 - phase(s.peg, 0, 0.5)) : 0; // on a phone it makes room below while the plain one is torn
    if (s.edge > 0.001) g.with({ at: [0, low] }, () => {
      const tilt = step(phase(s.edge, 0.18, 0.84), 90), gone = 330 * phase(s.edge, 0, 0.6), far = layout(1, 1, 0, slide, 0, tilt, 0, 6);
      if (view[3] > SPLIT + gone) g.with({ at: [0, gone] }, () => cloth(g, look, layout(1, 1, 0, 0, 0, 0, 6, ROWS)));
      cloth(g, look, far); const come = phase(s.edge, 0.6, 1), up = EDGE(tall) + 190 * (1 - come), L = layout(0, 1, 0, 0, 0, 1, 4, 6);
      if (come > 0) g.with({ at: [SHIFT, -up] }, () => cloth(g, look, L, [5]));
      const k = phase(tug, 0, 0.45); if (k > 0.02) for (const e of [far.end, [L.end[0] + SHIFT, L.end[1] - up]]) g.arrow([e[0] + 7, e[1]], [e[0] + 7 + 31 * k, e[1]], { stroke: look.madder, thick: 5 });
    }); else if (view[2] > -290 && view[3] > -120) g.with({ at: [0, low] }, () => cloth(g, look, layout(1, twin, tail, 0, open, 0)));
    if (s.peg > 0) { const away = 230 * (1 - phase(s.peg, 0.08, 0.62)); pegs(g, look, open, tear(open, 1), F, tall ? 0 : away, tall ? away : 0); } // they come down from above, or in from the sides on a phone, where the plain cloth is above
  },
  notes: {
    answer: "Basket weave is plain weave done with pairs of threads. Because two cross as one, each thread bends half as often, and bends are what grip it. The threads can slide, so when something tears the cloth they bunch up and share the pull. With the same yarn, that makes it softer than plain weave and harder to tear.",
    meet: [
      ["Tough luggage", "Ballistic nylon was made for the flak jackets of airmen in the Second World War. Its threads cross two by two, and it now covers suitcases and backpacks."],
      ["Oxford shirts", "The cloth pairs its threads in one direction only: two thin ones cross a single thicker one."],
      ["Baskets", "Weave flat strips in pairs, two over and two under, and you get the same checkered face, large enough to see from across a room."],
      ["Monk's cloth", "A loose, heavy basket weave. People who hook rugs push loops of yarn between its threads, which slide aside to let the hook through."],
    ],
    number: ["2 × 2", "Two threads crossing two. Each thread changes sides half as often as it does in plain weave."],
    wrong: ["The tighter a cloth grips its threads, the harder it is to tear.", "A tight grip leaves each thread to face the tear alone. Threads that can slide gather and break as a group, which takes more force."],
    about: { name: "Basketweave", wiki: "https://en.wikipedia.org/wiki/Basketweave" }, see: ["textiles/plain-weave", "textiles/twill", "architecture/suspension-bridge"],
  },
};
