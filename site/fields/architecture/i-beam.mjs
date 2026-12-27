// The same 100 square centimeters of steel, first as a square bar and then as an I. Everything shown is worked out in _i-beam.mjs.
import { add, lerp, phase, range, spread, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { LONG, beam, section, sink, strain } from "./_i-beam.mjs";
import { bar, earth, near, page, person, wall, weight, yard } from "./parts.mjs";

const SHOW = 10, MID = LONG / 2, FLOOR = -150, BAR = section(10);
export default {
  ask: "Why are steel beams shaped like a capital I?",
  opening: { h: 45, turn: 0, cut: 0, tint: 1, arrows: 0, load: 1, ghost: 0, stack: 0, scene: 1 },
  frame: [-360, -190, 720, 390], tall: [-190, -230, 380, 420],
  title: { set: { turn: 90, tint: 0, cut: 1, load: 0, scene: 0 }, frame: [-11, -47, 40, 49], tall: [-12, -50, 34, 54], room: [0.5, 0.13, 0.95, 0.95] },
  beats: [
    { say: "Lay a bar of solid steel across a gap of six meters and put two tons on the middle. It sags. The sag is drawn ten times too big.", at: "tl", set: { h: 10, tint: 0 }, frame: [-370, -150, 740, 330], tall: [-334, -170, 674, 400], tallRoom: [0, 0.24, 1, 1] },
    { say: "Cut it in the middle and look inside. The top is squeezed, in red. The underside is stretched, in blue. The longer the arrow, the harder the steel is working.", at: "br", set: { h: 10, turn: 48, cut: 1, arrows: 1, load: 0, scene: 0 }, frame: [-46, -19, 72, 24], tall: [-40, -34, 51, 50] },
    { say: "The steel in the middle is hardly working.", at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { h: 10, turn: 90, cut: 1, load: 0, scene: 0 }, frame: [-20.8, -17.1, 32.7, 20.4], tall: [-6.3, -22.5, 13.5, 29.2] },
    { say: "So move it. Shave steel off the sides of the middle and add it to the top and the bottom. It is the same amount of steel.", at: "br", set: { turn: 90, cut: 1, load: 0, ghost: 1, scene: 0 }, frame: [-24, -47, 60, 47], tall: [-14, -50, 32, 56], room: [0.06, 0.1, 0.8, 0.84] },
    { say: "Now the top and the bottom are far apart. That gives them more leverage against the bend, so the steel at the edges is squeezed and stretched nine times less.", at: "l", set: { turn: 48, cut: 1, arrows: 1, load: 0, scene: 0 }, frame: [-15, -48, 60, 50], tall: [-17, -57, 37, 62] },
    { say: "Same steel, same two tons.\nThe I-beam sags forty times\nless than the bar.", size: "l", at: "tl", set: { ghost: 1 }, frame: [-370, -150, 740, 330], tall: [-334, -170, 674, 400] },
    { say: "Bending pushes and pulls hardest at the top and the bottom, so that is where the steel goes. In between, a thin web is enough to hold them apart.", at: "l", set: { turn: 90, cut: 1, load: 0, tint: 0, stack: 1 }, frame: [-75, -92, 285, 262], tall: [-68, -110, 240, 300], room: [0.36, 0.1, 1, 0.99] },
  ],
  play: { say: "Pull the end of the beam taller until you can't see it sag. The amount of steel stays the same.", at: "tl", set: { h: 14, turn: 34, load: 1, tint: 1, stack: 0, cut: 0 }, frame: [-300, -140, 470, 300], tall: [-296, -230, 440, 460] },
  handles: [{ key: "h", min: 10, max: 45, label: "Height of the beam, in centimeters", from: 8, value: (s) => { const I = section(s.h).I, less = sink(3, BAR.I) / sink(3, I); return `The beam is ${Math.round(s.h)} cm tall and sags ${(sink(3, I) * 10).toFixed(s.h > 25 ? 1 : 0)} mm${less > 1.05 ? `, ${less < 5 ? less.toFixed(1) : Math.round(less)} times less than the solid bar` : ", as much as the solid bar"}`; }, at: (s) => { const p = end(s); return p(s.h); }, drag: (p, s) => -(p[1] - end(s)(0)[1]) }],
  draw(g, s, env) {
    const { look } = env, S = section(s.h), turn = lerp(s.turn, 90, phase(s.stack, 0.3, 0.62)), a = (turn * Math.PI) / 180, d = [Math.cos(a), Math.sin(a)], sag = SHOW * (1 - phase(turn, 50, 88) * (1 - s.cut)) * (1 - phase(s.stack, 0, 0.6));
    // ---- a stone floor that comes up from below, and two piers that swing with the beam and leave to the sides when the steel yard comes in
    if (s.scene > 0.01) g.with({ at: [0, 620 * (1 - s.scene) ** 1.4] }, () => {
      const w = yard(g); if (near(env, -4000, -FLOOR + 60, 4000, 1200)) earth(g, look, [[-3000, 222], [3000, 222]], 420, { grass: false });
      wall(w, look, { foot: [-1500, 1500], z: [FLOOR - 34, FLOOR], y: [-280, 420], course: 34, long: 170, seed: 2, depth: 1e5 }); w.done(); g.line(range(15, (i) => [page([-1080 + i * 150, -280, FLOOR]), page([-1080 + i * 150, 420, FLOOR])]), { stroke: shade(look.stone, -0.45), width: 0.8, alpha: 0.4 });
      const out = MID - 22 + 1500 * s.stack ** 1.6; if (s.stack < 0.8) { for (const k of [1, -1]) for (const i of range(3)) w.box({ at: [k * out * d[0], k * out * d[1], FLOOR + i * 50], size: [70 + spread(i, 4) * 2, 70, 50], turn: [["z", turn]], color: shade(look.slate, spread(i, k + 5) * 0.09), depth: -k * d[1] * 1e4 - i }); w.done(); }
    });
    const o = { S, turn, sag, tint: s.tint }, lift = s.cut * sag * sink(3, S.I);        // when the beam is cut, the cut stays where it is and the far end rises
    if (s.stack > 0) stack(g, look, S, env, s.stack, 0);
    const bow = s.ghost * (1 - phase(turn, 0, 16)), away = 1500 * s.cut ** 1.5, left = (q) => { if (s.cut > 0 && away < 1300) beam(g, look, { ...q, to: MID, at: [-d[0] * away, -d[1] * away, lift] }); };
    // the solid bar once more, in pale steel. It hides behind the I-beam and sinks out from under it
    if (bow > 0) { const q = { ...o, S: BAR, tint: 0, sag: sag * phase(bow, 0.1, 1), color: mix(look.iron, look.ground, 0.62) }; left(q); beam(g, look, { ...q, from: s.cut > 0 ? MID : 0, at: [0, 0, lift] }); }
    left(o);
    const put = beam(g, look, { ...o, from: s.cut > 0 ? MID : 0, at: [0, 0, lift] });
    if (s.stack > 0) stack(g, look, S, env, s.stack, 1);
    // the bar it was made from, in outline
    if (s.ghost > 0 && turn > 45 && !s.stack) moved(g, look, S, put, s.ghost * phase(turn, 45, 90) * phase(s.h, 16, 45));
    if (s.arrows > 0) pushes(g, look, S, put, s.arrows);
    if (s.load > 0.01) { const w = yard(g), z = s.h - sag * sink(3, S.I) + 900 * (1 - s.load) ** 1.6, x = 520 * (1 - s.load) ** 1.2; weight(w, look, { at: [x - 5, 5, z], tons: 2, shadow: 0 }); w.done(); } // it swings in from the upper right
  },
  notes: {
    answer: "When a beam sags between two supports, its top is squeezed and its underside is stretched, while the steel halfway up feels almost nothing. An I-beam moves steel out of that idle middle to the top and bottom, where it has the most leverage. In the beam drawn here, the same amount of steel becomes about forty times stiffer.",
    meet: [["Railroad tracks", "A rail is a kind of I, with a thick head on top for the wheels to wear down."], ["Your floor", "Many new houses have wooden I-beams under the floor, with a thin sheet of wood chips as the web."], ["Bones", "The long bones in your arms and legs are hollow. The hard bone sits at the outside, where bending pushes and pulls the most."]],
    number: ["40×", "How much stiffer 100 square centimeters of steel becomes when a solid square bar is reshaped into an I-beam 45 centimeters tall."],
    wrong: ["A solid bar is always the strongest.", "For the same weight of steel, it is one of the weakest shapes for a beam. Strength against bending comes from having steel far from the middle."],
    about: { name: "I-beam", wiki: "https://en.wikipedia.org/wiki/I-beam" }, see: ["architecture/post-and-lintel", "mechanics/leverage", "architecture/truss"],
  },
};
/** The near end of the beam: gives the page point at a height v. */
const end = (s) => { const a = (s.turn * Math.PI) / 180; return (v) => page([-MID * Math.cos(a), -MID * Math.sin(a), v]); };
/** Push and pull on the cut, layer by layer. The length of an arrow is the stress there. */
function pushes(g, look, S, put, k) {
  const n = 9, back = unit(sub(put(MID - 1, 0, 0), put(MID, 0, 0))), t = Math.min(0.62 * (S.h / n), 1.5);
  for (const i of range(n)) { const v = S.h * lerp(0.05, 0.95, i / (n - 1)), q = strain(S, 3, v), L = Math.abs(q) * 44 * k, A = put(MID, 0, v), B = add(A, back, L); if (L < 0.5) continue; const [from, to] = q > 0 ? [B, A] : [A, B], u = unit(sub(to, from)), m = [-u[1], u[0]], H = Math.min(t * 2.2, L * 0.6), N = add(to, u, -H); g.poly([add(from, m, t / 2), add(N, m, t / 2), add(N, m, t * 1.05), to, add(N, m, -t * 1.05), add(N, m, -t / 2), add(from, m, -t / 2)], { fill: q > 0 ? look.load : look.pull, stroke: look.linen, width: 1.2 }); }
}
/** Where the steel came from: the sides of the old square bar, in outline, and the way each half of them went. */
function moved(g, look, S, put, k) {
  const at = (u, v) => put(MID, u, S.h / 2 + v), c = S.tw / 2; if (k <= 0) return;
  for (const e of [-1, 1]) {
    const q = [[c, -5], [5, -5], [5, 5], [c, 5]].map(([u, v]) => at(e * u, v)), ink = e > 0 ? look.edge : look.linen; g.poly(q, { fill: alpha(e > 0 ? look.iron : look.linen, e > 0 ? 0.3 : 0.2), alpha: k }).poly(q, { stroke: ink, width: 1.4, dash: [6, 5], alpha: k });
    for (const d of [-1, 1]) g.arrow(at(e * 3, d * 1.4), at(e * 3, d * lerp(4, S.h / 2 - S.tf - 2.6, phase(k, 0.2, 1))), { stroke: ink, width: 3, head: 17, alpha: phase(k, 0.05, 0.3) });
  }
}
/** The steel yard: rows of the same beam on strips of timber. Our beam is one of the top row. half 0 is what lies behind and below it, 1 is what lies to its right.
 *  The three lower rows roll in from the right, the lowest first. Then the others of the top row are let down beside ours. */
function stack(g, look, S, env, k, half) {
  const roll = (r) => 1000 * (1 - phase(k, 0.14 + r * 0.09, 0.62 + r * 0.09)), down = (c) => { const i = c < 0 ? 5 + c : c - 1; return 1500 * (1 - phase(k, 0.5 + i * 0.03, 0.82 + i * 0.03)); };
  const put = (c, r) => { const x = c * 23 + (r < 3 ? roll(r) : 0), z = -150 + r * 50 + (r < 3 ? 0 : down(c)); if (near(env, x - 12, -z - 50, x + 90, -z + 6)) beam(g, look, { S, turn: 90, from: LONG / 2, sag: 0, n: 1, at: [x, 0, z] }); };
  if (!half) for (const r of range(4)) { const w = yard(g), z = -150 + r * 50, x = roll(Math.max(0, r - 1)); if (r && x < 900) { for (const y of [250, 130, 12]) bar(w, look, { a: [x - 62, z - 2.6], b: [x + 108, z - 2.6], thick: 5, y: [y, y + 9], depth: -r * 10 + y, seed: r }); w.done(); } for (const c of range(7)) if (r < 3 || c < 2) put(c - 2, r); }
  else { for (const c of [1, 2, 3, 4]) put(c, 3); const x = 620 * (1 - phase(k, 0.3, 1)); person(g, look, [150 + x, 158], { face: -1, step: (0.1 + x / 108) % 1 }); }
}
