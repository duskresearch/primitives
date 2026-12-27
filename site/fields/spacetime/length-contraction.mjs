import { clamp, lerp, part, smooth } from "../../engine/math.mjs";
import { AXIS, DECK, LONG, LOW, M, R, caption, dial, dock, lost, place, row, rush, streaks, traveler } from "./_length-contraction.mjs";
import { slow, stars } from "./parts.mjs";

// The ship and its dock are the same length at rest. Fly the ship past at 0.8 of light speed and slow() is 0.6, so everything comes out in whole numbers: five ticks on the dock are three on the ship, and five marks are three.
const V = 0.8, WHOLE = { frame: [-24, -290, 552, 500], tall: [-24, -372, 552, 620] }, ASIDE = (tall) => (tall ? [0, 446] : [590, 0]);

export default {
  ask: "Why does a fast ship get shorter?",
  live: true, still: 0.4,
  opening: { v: V, seat: 0, n: 0, tail: 1, clock: 0, trail: 0, bay: 1, ghost: 0, snap: 0, pair: 0, row: 0, names: 0, fire: 0 },
  thumb: 0, strip: [1, 2, 5, 6],
  ...WHOLE, tall: [-24, -420, 552, 620],
  title: { set: { v: 0, row: 1, bay: 0, fire: 1 }, frame: [-126, -510, 1236, 640], tall: [-120, -130, 660, 1010], at: "tr", room: [0, 0.07, 1, 1], tallRoom: [0, 0.245, 1, 0.985] },
  beats: [
    { say: "This ship rests at its dock. Both are five marks long.", at: "l", set: { v: 0 }, ...WHOLE, tall: [-24, -420, 552, 620] },
    { say: "Now it flies past, at eight tenths of the speed of light. Catch both ends at the same moment, and it is three marks long. It is as tall as ever.", at: "l", set: { ghost: 1, snap: 1 } },
    { say: "Nothing has squeezed it. The crew, the ball and the striped rod are all shorter in the same way. Measured on board, the ship is as long as ever.", at: "r", set: {}, frame: [60, -221, 230, 236], tall: [40, -276, 220, 346] },
    { say: "Time it. The nose reaches the dock, and every clock starts.", at: "tr", set: { tail: 0, clock: 1 }, frame: [-352, -270, 892, 474], tall: [-224, -300, 560, 470] },
    { say: "A mark is as far as the ship flies in one tick, and each clock on the dock stops as the nose goes by. The last one shows five. But a moving clock runs slow, and the one on the nose has counted three.", at: "l", set: { tail: 0, clock: 1, trail: 1, n: 5 }, frame: [-74, -281, 612, 380], tall: [184, -300, 356, 510], room: [0, 0, 1, 1] },
    { say: "Ride along, and it is the dock that rushes by, at the same speed. It is past in three ticks, one mark for each. So the dock is three marks long.", at: "l", set: { tail: 0, clock: 1, trail: 1, n: 5, seat: 1, snap: 1 }, ...WHOLE },
    { say: "Each finds the other one short, and both are right.", size: "l", at: "bl", set: { tail: 0, clock: 1, n: 5, seat: 1, pair: 1 }, frame: [-26, -346, 1142, 592], tall: [-24, -366, 552, 924] },
    { say: "Ship and dock agree on how fast they pass, and the same speed for fewer ticks means fewer marks. At 99 percent of the speed of light, only a seventh of the ticks and a seventh of the ship are left.", at: "tr", set: { v: 0, row: 1, names: 1, bay: 0 }, frame: [-126, -510, 1236, 580], tall: [-20, -130, 560, 1040], tallRoom: [0.05, 0.28, 0.95, 0.985] },
  ],
  play: { say: "Drag the nose to change the speed. How fast must the ship fly to be half as long?", at: "l", set: { v: 0.6, row: 0, names: 0, bay: 1, ghost: 1 }, ...WHOLE, frame: [-24, -296, 552, 552], tallRoom: [0.05, 0.1, 0.95, 0.82] },
  choices: true, buttons: [{ name: "ship", label: "See it from the ship", from: 9, set: { seat: 1 }, says: (s) => `Now the ship keeps its five marks, and the dock is the one that is short: ${(5 * slow(s.v)).toFixed(1)} marks` }, { name: "dock", label: "See it from the dock", from: 9, set: { seat: 0 }, says: (s) => `The dock keeps its five marks, and the ship is short again: ${(5 * slow(s.v)).toFixed(1)} marks` }],
  handles: [{ key: "v", min: 0, max: 0.98, label: "Speed of the ship, as a share of the speed of light", from: 9, keeps: true, value: (s) => `${Math.round(s.v * 100)} percent of the speed of light. The ${s.seat > 0.5 ? "dock" : "ship"} is ${(5 * slow(s.v)).toFixed(1)} marks long instead of 5`, at: (s) => [LONG * slow(s.v), lerp(AXIS, DECK / 2, s.seat)], drag: (p) => Math.sqrt(1 - clamp(p[0] / LONG, 0, 1) ** 2) }],
  draw(g, s, env) {
    const { look, t, view, tall } = env, off = ASIDE(tall), P = place(s), reach = clamp((view[3] - view[1]) / env.px / 700, 0.4, 1), gone = 1 - part(s.row, 0, 0.3);
    stars(g, look, { alpha: 0.85 * (1 - 0.6 * s.seat * (1 - s.pair)) });
    const words = tall ? 0 : 0.36, mine = tall ? [view[0], lerp(view[1], off[1] - 340, s.pair), view[2], view[3]] : [lerp(lerp(view[0], view[2], words), off[0] - 50, s.pair), view[1], view[2], view[3]]; // the part of the sky that rushes by, clear of the words
    rush(g, look, mine, s.seat * gone, t);
    if (s.row > 0.01) row(g, look, { tall, k: s.row, names: s.names, skip: 1, fire: s.fire, t });
    g.with({ at: [off[0] * s.pair, off[1] * s.pair] }, () => scene(g, look, s, P, env, gone, reach));
    // the same pass seen from the dock comes in from the left, to stand beside it
    const come = smooth(part(s.pair, tall ? 0.42 : 0.2, 1)), dx = -(1 - come) * (LONG + 90 - view[0]);
    if (come > 0.001) { const back = { ...s, v: V, seat: 0, tail: 0, n: 5, clock: 1, trail: 0, row: 0, bay: 1 }; g.with({ at: [dx, 0] }, () => scene(g, look, back, place(back), env, 1, reach)); }
    if (s.pair > 0.6) { const o = { size: 16, serif: true, italic: true, alpha: part(s.pair, 0.7, 1) * gone }; caption(g, look, "Measured from the dock", [250 + dx, -306], o); caption(g, look, "Measured from the ship", [250 + off[0] * s.pair, off[1] * s.pair - 306], o); }
    const told = part(env.pos, 8.6, 8.95) * (1 - s.row), half = 74 * env.px;
    if (told > 0) g.label(`${Math.round(s.v * 100)}% of light speed`, [clamp(LONG * slow(s.v), view[0] + half, view[2] - half), AXIS - 92], { size: 15, alpha: told, halo: true });
  },
  notes: {
    answer: "Time and length change together. A ship and a dock agree on how fast they pass each other, but the ship's clock counts fewer ticks for the trip. The same speed for less time is less distance. So for the ship the dock is shorter, and for the dock the ship is shorter, by the same share.",
    meet: [
      ["Fifteen kilometers of air", "Particles called muons are made high in the air and most last a few millionths of a second. For one at 99.9 percent of light speed, 15 kilometers of air is only 670 meters thick. So many reach the ground."],
      ["Flat as a pancake", "Colliders send the cores of heavy atoms around a ring at almost the speed of light. At rest such a core is a ball. Measured from the ring, it is a disk many times wider than it is thick."],
      ["Two wires that pull", "Wires carrying current the same way pull on each other. For the electrons creeping along one wire, the other wire's atoms slide past and sit closer together by a hair. There are so many that the wire turns slightly positive, and that pulls on electrons."],
      ["Your last flight", "A 70-meter airliner in flight is shorter by about a quarter of the width of a hydrogen atom."],
    ],
    number: ["87%", "Of the speed of light. At that speed a ship is half as long as it is at rest, and its clock runs at half speed."],
    wrong: ["In a photograph, a fast ship would look squashed.", "A camera gets light that left the far parts earlier than the near parts. The ship would look turned instead, and a fast ball would still look round. To find the shorter length you have to mark both ends at the same moment."],
    about: { name: "Length contraction", wiki: "https://en.wikipedia.org/wiki/Length_contraction" }, see: ["spacetime/light-clock", "spacetime/simultaneity", "spacetime/speed-of-light", "motion/reference-frames"],
  },
};

/** The ship and the dock together, measured from one of them. */
function scene(g, look, s, P, { t, tall, view, px }, gone, reach) {
  const read = (m) => s.clock * (m <= s.n + 1e-6 ? m : s.n + s.v ** 2 * s.seat * (m - s.n)); // the nose stops each clock on the dock as it goes by
  const fast = clamp(s.v / 0.5), calm = 1 - s.seat, small = 1 - clamp(R / g.px - 22.4); // small dials show a number, large ones a hand
  const lay = tall ? s.row : part(s.row, 0, 0.88), lean = smooth(lay), slide = smooth(part(s.row, 0.02, tall ? 0.45 : 0.8)) * (view[2] + 90 - Math.min(P.d0, P.x0));
  if (gone > 0.01) {
    streaks(g, look, P.end + 8, 8, LOW, reach, fast * s.seat * gone, t);
    lost(g, look, P.end + 6, "dock", s.ghost * s.seat * gone); lost(g, look, P.nose, "ship", s.ghost * calm * gone);
    streaks(g, look, P.x0 - 4, AXIS - 92, AXIS + 46 - 60 * s.trail, -reach, fast * calm * gone * (1 - 0.5 * s.trail), t);
  }
  if (s.row < 0.81) dock(g, look, { at: P.d0 + slide, squash: P.dock, read, small, keeper: tall ? (1 - part(s.pair, 0, 0.4)) * clamp((px - 0.7) / 0.18) : 1 }); // the dock and the cradle slide in under the ship while it tips over
  // the clock on the nose comes out from behind the hull
  const out = smooth(part(s.clock, 0.4, 1)) * (1 - part(s.row, 0, 0.2)), tail = [P.x0 * (1 - lean), AXIS * (1 - lean) + (tall ? 0 : 105 * Math.sin(Math.PI * part(lay, 0.42, 1)) - 40 * Math.sin(Math.PI * part(lay, 0, 0.42)))]; // it sinks while it tips over, and lifts a little to clear the cradle
  if (out > 0.001) g.with({ at: [lerp(P.x0 + 0.6 * LONG * P.own, P.nose, out), lerp(AXIS, -52, out)], scale: [P.own, 1] }, () => dial(g, look, [0, 0], R, s.n * P.q * (0.8 / Math.max(s.v, 0.01)), { small }));
  traveler(g, look, { x: tail[0], y: tail[1], squash: P.own, bay: s.bay, feet: s.row < 0.81 ? 1 : 0, slide: slide + P.x0 * lean, tip: tall ? 0 : (-Math.PI / 2) * lean, t });
  if (s.trail > 0.01) { // where that clock was at each of its own ticks
    const at = (m) => P.d0 + m * M * P.dock;
    for (let i = 1; i <= 3; i++) { const m = (i * s.v) / (0.8 * P.q); if (m < s.n - 0.02) g.with({ at: [at(m), -52], scale: [P.own, 1] }, () => dial(g, look, [0, 0], R, i, { small, past: 0.42, alpha: s.trail * gone * clamp((s.n - m) * 3) })); }
  }
  // both ends of whatever is moving, caught at one moment
  if (s.snap * gone > 0.01) for (const [x, y0, y1, k] of [[P.x0, AXIS - 116, DECK, calm], [P.nose, AXIS - 116, DECK, calm], [P.d0, -21, DECK, s.seat], [P.end, -21, DECK, s.seat]]) { const a = s.snap * gone * clamp(k * 2 - 1); if (a > 0.01) g.glow([x, -4], 60, look.light, 0.5 * a).line([[x, y0], [x, y1]], { stroke: look.light, width: 1.8, alpha: 0.85 * a }).circle([x, -4], 4.5, { fill: "#fffaf0", alpha: a }); }
}
