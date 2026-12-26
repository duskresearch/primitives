// The Bookbinding page: one coral sheet, folded, slit, sewn, covered and opened again.
// u is the place in the story: a whole number at each stop. Every angle, fold and position is worked out from it.
import { space } from "../../engine/solid.mjs";
import { P, clamp, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { block, book, foldedSheet, gathering, needle, needleEye, packet, ream, rest, slack, stitches, thread } from "./parts.mjs";

const FIRST = 33; // the sheet is the third of five in this book, so it carries pages 33 to 48
/** A value that eases from one key to the next: [[place, value], ...] */
const keys = (u, k) => { let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], smooth(part(u, k[i][0], k[i + 1][0]))); };
const YAW = [[0, -38], [1, -26], [2, 6], [3, -16], [3.7, 52], [4, 58], [4.36, 58], [4.88, -24], [5.5, -24], [6, 44], [7, -13]];
const TYAW = [[0, -62], [1, -12], ...YAW.slice(2)]; // a phone sees the first two scenes more from the end, so they stand taller
const PITCH = [[0, 35], [1, 42], [2, 27], [3, 50], [4, 20], [4.36, 20], [4.88, 34], [6, 26], [7, 47]], TALL = [[0, 50], [1, 56], [2, 30], [3, 62], [4, 32], [4.36, 32], [4.88, 46], [6, 32], [7, 70]];
// where each scene sits on the page, and which part of the scroll the sheet spends traveling to the next one
const S = [[0, 0], [215, 300], [90, 590], [-30, 830], [30, 1050], [-10, 1370], [50, 1490], [0, 1700]], GO = [[0.2, 1], [0, 1], [0, 1], [0, 0.72], [0, 0.88], [0.25, 1], [0, 1]];
const where = (u) => { const i = clamp(Math.floor(u), 0, 6), f = part(u - i, ...GO[i]); return P(S[i], S[i + 1], (smooth(f) + f) / 2); };
// the leaves of the gathering in reading order, [angle at the fold, angle at the free edge]: standing half read, then open at the middle
const READ = [[176, 194], [138, 158], [70, 54], [52, 36], [35, 21], [22, 8], [10, -4], [-2, -16]], OPEN = range(8, (i) => (i < 4 ? [136, 176] : [44, 4]));
const TURN1 = [[1.7, 1.92], [1.76, 1.98], ...range(6, () => [1.82, 2])], TURN2 = [[2.05, 2.5], [2.05, 2.5], [2.05, 2.4], [2.2, 2.62], ...range(4, () => [2.3, 2.7])];

export default {
  flow: true,
  ask: "Fold one large sheet three times and you have sixteen pages. A sewn book is a stack of those, held by one thread.",
  opening: { u: 0 },
  frame: [-250, -230, 500, 420], tall: [-220, -260, 440, 460],
  title: { at: "tl", set: { u: 0 }, room: [0.265, 0.135, 1.065, 1.035], tallRoom: [0, 0.27, 1, 0.98], frame: [-262, -228, 500, 400], tall: [-164, -218, 328, 410] },
  cover: 0, thumb: 0,
  stops: [
    { stop: "Folding", say: "One fold turns a flat sheet into four pages. The next fold makes eight.", go: 0, set: { u: 1 }, frame: [72, 158, 290, 252], tall: [105, 165, 220, 260], at: "l" },
    { say: "Fold a third time, then trim two edges so the pages come apart. The numbers looked scrambled on the flat sheet. Now they run in order, 33 to 48.", set: { u: 2 }, frame: [-28, 482, 236, 232], tall: [0, 471, 184, 220], at: "r" },
    { stop: "Sewing", say: "The sheet is now a small bundle of pages, called a gathering. One thread, in and out through the fold, holds all sixteen.", go: 1, set: { u: 3 }, frame: [-140, 741, 186, 164], tall: [-102, 711, 140, 184], at: "l" },
    { say: "The needle runs along one gathering and back along the next. At each end it hooks the stitch below, and five gatherings become one block.", set: { u: 4 }, frame: [-17, 984, 148, 126], tall: [6, 953, 108, 142], at: "r" },
    { stop: "Covering", say: "The cover is made on its own: two boards and a spine, wrapped in cloth. Then the pages go in.", go: 2, set: { u: 5 }, frame: [-160, 1192, 300, 270], tall: [-122, 1217, 224, 160], at: "l" },
    { say: "There is no board in the gap beside the spine, so the cloth bends there. The cover swings open and the pages stay put.", set: { u: 6 }, frame: [-44, 1384, 200, 184], tall: [-21, 1354, 153, 150], at: "r" },
    { say: "Open it in the middle and here is the sheet again, with the thread still in its fold.", set: { u: 7 }, frame: [-135, 1590, 270, 190], tall: [-88, 1565, 176, 150], at: "bl" },
  ],
  draw(g, s, env) {
    const { look, view, tall } = env, u = s.u, yaw = keys(u, tall ? TYAW : YAW), pitch = keys(u, tall ? TALL : PITCH), O = where(u), near = (c, r) => view[3] > c[1] - r && view[1] < c[1] + r;
    const at = (o, fn) => { const w = space(g, { yaw, pitch, at: o }); fn(w); w.done(); };
    // ---- the pile of flat sheets
    if (u < 2 && near(S[0], 320)) at(S[0], (w) => { rest(w, look, [-200, -141, 200, 141], -31, { soft: 34, shift: [14, -14] }); ream(w, look, { W: 400, D: 282, at: [0, 0, -30.8], count: 14 }); });
    // ---- the sheet, folding
    const f = [0.46 + 0.54 * part(u, 0, 0.52), part(u, 0.6, 1.36), part(u, 1.36, 1.68)], flat = u < 1.68;
    if (flat) at(O, (w) => { const c = packet(f).c, k = phase(u, 0.3, 0.9); foldedSheet(w, look, { folds: f, first: FIRST, at: [-c[0] * k, -c[1] * k, 0], lead: 0.5 }); });
    // ---- two gatherings wait below for the sheet to land on them
    const BLOCK = [[-50, 0, -22.5], [22.5, 0, 56]];
    if (u > 3 && u < 3.72) at([S[4][0], S[4][1] + 260 * (1 - phase(u, 3.02, 3.5))], (w) => block(w, look, { at: BLOCK[0], count: 2 }));
    // ---- the gathering: trimmed, stood up, leafed through, opened and closed
    if (!flat && u < 3.72) at(O, (w) => {
      const up = keys(u, [[1.7, 0], [1.97, 90], [2.2, 90], [2.75, 0]]), shut = phase(u, 3.18, 3.6), x = keys(u, [[1.68, -50], [1.95, 0], [3.18, 0], [3.6, -50]]), low = 71 * phase(up, 30, 90);
      const angles = READ.map((q, i) => q.map((v, j) => lerp(lerp(lerp(0, v, phase(u, ...TURN1[i])), OPEN[i][j], phase(u, ...TURN2[i])), 0, shut)));
      if (up > 60) w.shadow([0, -30, -low], 120, 90, 0.5 * phase(up, 60, 90));
      gathering(w, look, { angles, first: FIRST, at: [x, 0, 0], turn: [["x", up]] });
      trims(w, look, u, low, tall);
      sew(w, look, u, x);
    });
    // ---- the cover, and the book
    if (u > 4) at(u < 4.9 ? [S[5][0], S[5][1] + 300 * (1 - phase(u, 4.02, 4.6))] : O, (w) => {
      const lift = 56 * (1 - phase(u, 5.02, 5.28)), shut = phase(u, 5.26, 5.58), ty = keys(u, [[5.5, 0], [5.92, 90], [6.08, 90], [6.66, 0]]), open = phase(u, 6.12, 6.88), front = keys(u, [[5.26, 0], [5.58, 90], [5.7, 90], [6, 40], [6.8, 0]]), at0 = [-50 * (ty / 90), 0, 0];
      const back = 90 * shut * (1 - open), wide = (a) => 26 + 102 * Math.max(0, Math.cos((a * Math.PI) / 180));
      if (ty < 30) rest(w, look, [-wide(front), -75, wide(back), 75], -6, { soft: 24, strength: 0.5 * (1 - phase(ty, 0, 28)) }); else if (ty > 60) rest(w, look, [-52, -75, 56, 75], -28, { soft: 22, strength: 0.5 * phase(ty, 62, 90) });
      book(w, look, { inside: u >= 4.9, lift, pages: 90 * (1 - open), boards: [front, back], lined: phase(u, 5.05, 5.3), turn: [["y", ty]], at: at0 });
      if (open > 0.6) for (const [a, b] of [[-58, -41], [-31, -5], [5, 31], [41, 58]]) thread(w, look, slack([[0, a, -1], [0, a, 0.8], [0, (a + b) / 2, 1.2], [0, b, 0.8], [0, b, -1]], 4), { r: 0.8, layer: 5, alpha: phase(open, 0.7, 0.9) });
    });
    // ---- the block: the sheet is in place, two more gatherings follow, the thread is pulled, and the spine turns down
    if (u >= 3.72 && u < 4.9) at(O, (w) => {
      const k = phase(u, 4.36, 4.82), b = { at: BLOCK[0].map((v, i) => lerp(v, BLOCK[1][i], k)), turn: [["y", -90 * k]], count: 5 }, drop = (i) => (i < 3 ? 0 : (150 + 60 * i) * (1 - phase(u, 3.62 + 0.09 * (i - 2), 3.76 + 0.09 * (i - 2))));
      block(w, look, { ...b, mark: 2, drop, page: (i) => (i === 2 && u < 3.9 ? FIRST : null) });
      if (u < 4.8) stitches(w, look, { ...b, pulled: (35 * phase(u, 3.7, 3.96) + 4 * phase(u, 4.12, 4.3)) / 39, tapes: phase(u, 3.7, 3.8), rise: lerp(6, -2, phase(u, 4.5, 4.8)) });
      lastStitch(w, look, u, b.at);
    });
  },
};
/** The needle comes up out of the last gathering, still on its way along the fold, and then draws the thread out of the picture. */
function lastStitch(w, look, u, at) {
  const k = phase(u, 3.86, 3.99), out = phase(u, 4.04, 4.24); if (k <= 0 || out >= 1) return;
  const hole = [at[0] + 0.4, at[1] - 5, at[2] + 40.5], dir = [-0.3, -0.5, 0.81], len = 62, go = lerp(-6, len + 17, k) + 240 * out, tip = hole.map((v, i) => v + dir[i] * go), eye = needleEye(tip, dir, len);
  if (go <= 0) return;
  needle(w, look, { tip, dir, len: Math.min(len, go), r: 1.5, layer: 6 });
  if (go > len) { const s = clamp((go - len) / 17), sag = 11 * s * (1 - out); thread(w, look, slack([hole, [hole[0] - 2.6, hole[1] - 0.6, hole[2] - 1.2 * s], [lerp(hole[0], eye[0], 0.5) - 5 * s, lerp(hole[1], eye[1], 0.45), lerp(hole[2], eye[2], 0.4) - sag], eye], 8), { r: 0.8, layer: 7, alpha: 1 - phase(out, 0.6, 1) }); }
}
/** Two thin offcuts fall away when the folded edges are trimmed. */
function trims(w, look, u, low, tall) {
  const k = phase(u, 1.68, 1.96), a = 1 - phase(u, 2.12, 2.4); if (a <= 0) return;
  w.box({ at: [lerp(0, -46, k) - 70 * Math.sin(Math.PI * k), lerp(72, -128, k), lerp(-4, -low, k)], size: [100, 3.4, 2.4], color: look.sheet, turn: [["z", 9 * k]], alpha: a, layer: k > 0.5 ? 1 : 0 });
  w.box({ at: [lerp(51, tall ? 14 : 62, k) + 30 * Math.sin(Math.PI * k), lerp(0, tall ? -176 : -148, k), lerp(-4, -low, k)], size: [3.4, 141, 2.4], color: look.sheet, turn: [["z", 78 * k * k]], alpha: a, layer: k > 0.5 ? 1 : 0 });
}
/** The holes pricked through the fold. */
function prick(w, look, x, alpha) { w.paint([x, 0, 0.6], () => { for (const y of [-58, -41, -31, -5, 5, 31, 41, 58]) { const [p, q] = [w.p([x, y - 1.5, 0.6]), w.p([x, y + 1.5, 0.6])], m = P(p, q, 0.5); w.g.ellipse(m, 1.5, 1.1, { fill: look.edge, alpha }, Math.atan2(q[1] - p[1], q[0] - p[0])); } }, { layer: 2 }); }
/** The needle and thread at work in the open fold. */
function sew(w, look, u, x) {
  const k = phase(u, 2.62, 2.98), out = phase(u, 3.04, 3.2); if (k <= 0 || out >= 1) return;
  prick(w, look, x, 1 - out);
  for (const [i, [a, b]] of [[-58, -41], [-31, -5]].entries()) { const q = clamp(k * 2.2 - i * 0.8); if (q > 0) thread(w, look, slack([[x, a, -1], [x, a + 1, 1], [x, lerp(a, b, q * 0.5), 1.5], [x, lerp(a, b, q) - 0.6, 1], [x, lerp(a, b, q), q < 1 ? 1 : -1]], 5), { r: 1, layer: 3, alpha: 1 - out }); }
  const dir = [0.05, 0.34, 0.94], len = 74, go = lerp(-10, len + 26, phase(k, 0.5, 1)) + 160 * out, hole = [x, 5, 0], tip = hole.map((v, i) => v + dir[i] * go);
  if (go <= 0) return;
  const eye = needleEye(tip, dir, len);
  needle(w, look, { tip, dir, len: Math.min(len, go), r: 1.9, layer: 6 });
  if (eye[2] > 0) thread(w, look, slack([hole, [x - 0.5, 5, 3], [lerp(x, eye[0], 0.4) - 6, lerp(5, eye[1], 0.4) - 3, eye[2] * 0.62], eye], 8), { r: 1, layer: 7 });
}
