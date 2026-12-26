// One sheet, standing on its edge like a folding screen. The camera walks around it and looks straight down on it.
// a and b are the angles of the two leaves at the fold, so every position below is worked out from them.
import { add, along, clamp, hash, lerp, phase, range, rad, spread, turn as rot, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space, turned } from "../../engine/solid.mjs";
import { bend, gathering, needle, needleEye, slack, thread } from "./parts.mjs";

const W = 100, TOP = 70.5, up = (s) => [["x", 90], ["z", s.spin]];
const eyeOf = (s, tall) => ({ yaw: 0, pitch: s.pitch + (tall ? 16 * s.sib : 0) });
const spot = (s, p) => add3(turned(p, up(s)), [s.x, 0, 0]), add3 = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
// the top edge of each leaf, seen from above: [x, z] before the sheet is stood up
const arm = (s, f, c) => bend(W, f, f + c).pts;
export default {
  ask: "How does one fold turn a sheet of paper into four pages?",
  opening: { a: 152, b: 24, c: 14, spin: -12, pitch: 25, plan: 0, path: 0, thr: 0, sib: 0, x: 0 },
  frame: [-125, -100, 250, 200], tall: [-105, -120, 210, 240],
  title: { set: { a: 133, b: 47, c: 0, spin: 163, pitch: 27 }, room: [0.3, 0.03, 1, 1], frame: [-84, -106, 172, 196], tall: [-68, -112, 160, 200], at: "bl" },
  beats: [
    { say: "A sheet folded once has two halves. Each half is called a leaf, and a leaf is what you turn when you read.", set: { a: 104, b: 8, c: 34, spin: -26, pitch: 36 }, frame: [-74, -92, 172, 190], tall: [-60, -100, 150, 210], at: "l" },
    { say: "Look straight down on it. Each leaf is one thin stroke with two sides, a front and a back.", set: { a: 140, b: 40, c: 0, spin: 0, pitch: 90, plan: 1 }, frame: [-40, -9, 74, 58], tall: [-28, -8, 56, 78], at: "r" },
    { say: "Follow the line around both leaves, the way you read. Front of the first, back of the first, front of the second, back of the second: 1, 2, 3, 4.", set: { a: 140, b: 40, c: 0, spin: 0, pitch: 90, plan: 1, path: 1 }, frame: [-122, -30, 244, 118], tall: [-66, -26, 132, 126], at: "bl" },
    { say: "Pull the fold flat. Pages 2 and 3 are on one side of the sheet.", set: { a: 180, b: 0, c: 0, spin: 0, pitch: 20, path: 2 }, frame: [-104, -72, 208, 144], tall: [-78, -84, 156, 168], at: "bl" },
    { say: "Turn it over, and the last page sits beside the first.", size: "l", set: { a: 180, b: 0, c: 0, spin: 172, pitch: 12, path: 2 }, room: [0.02, 0.32, 0.98, 1.18], frame: [-104, -72, 208, 144], tall: [-78, -86, 156, 172], at: "tl" },
    { say: "Every extra fold cuts the page size in half. One fold leaves the largest pages, so big old books were called folios.", set: { a: 158, b: 12, c: 12, spin: -8, pitch: 20, path: 2, sib: 1, x: -118 }, frame: [-222, -96, 462, 186], tall: [-142, -100, 262, 300], at: "tr" },
    { say: "Two leaves with two sides each make four pages. The fold keeps them in one piece, so a single thread through the crease holds all four.", set: { a: 146, b: 34, c: 10, spin: -10, pitch: 24, path: 2, thr: 1 }, frame: [-50, -42, 140, 104], tall: [-34, -52, 112, 126], at: "r" },
  ],
  play: { say: "Swing the front leaf all the way around, until the sheet is inside out. Find the page that comes first now.", at: "l", set: { a: 122, b: 0, c: 0, spin: -20, pitch: 32, path: 2, thr: 0, sib: 0, x: 0 }, frame: [-106, -124, 208, 222], tall: [-98, -122, 196, 224] },
  handles: [{ key: "a", min: 6, max: 346, label: "Angle of the front leaf, in degrees", value: (s) => `Turned ${Math.round(s.a)} degrees, ${s.a < 45 ? "with page 1 in front" : s.a < 215 ? "with pages 2 and 3 facing you" : s.a < 315 ? "with page 3 facing you and page 2 swinging behind" : "inside out, so the sheet reads 3, 4, 1, 2"}`, from: 8, at: (s) => { const q = arm(s, s.a, s.c).at(-1); return space({ look: {} }, eyeOf(s)).p(spot(s, [q[0], -18, q[1]])); } }],
  thumb: 0, strip: [0, 3, 5, 7],
  draw(g, s, env) {
    const { look, tall } = env, w = space(g, eyeOf(s, tall)); if (tall) s = { ...s, x: s.x * 0.34, a: s.a - 22 * s.plan, b: s.b + 22 * s.plan }; // seen from above on a phone, the leaves stand closer together
    const P3 = (x, z, y = TOP) => spot(s, [x, y, z]), p = (x, z, y) => w.p(P3(x, z, y));
    const A = arm(s, s.a, s.c), B = arm(s, s.b, -s.c), foot = P3((A.at(-1)[0] + B.at(-1)[0]) / 4, (A.at(-1)[1] + B.at(-1)[1]) / 4, -TOP - 0.5);
    w.shadow([foot[0] + 6, foot[1] - 4, foot[2]], 92, 74, 0.5 * (1 - s.plan));
    // ---- the coral sheet
    gathering(w, look, { sheets: 1, angles: [[s.a, s.a + s.c], [s.b, s.b - s.c]], at: [s.x, 0, 0], turn: up(s) });
    mold(w, look, s, P3);
    // the cut edge along the top. From above it is all there is to see, so it is drawn with real thickness
    const T = lerp(1.1, 3.4, s.plan), edge = [...[...A].reverse(), ...B.slice(1)].map(([x, z]) => p(x, z));
    w.paint([0, 0, 500], () => {
      g.line(edge, { stroke: look.edge, thick: T + 2 * g.px, join: "round", cap: "butt" }).line(edge, { stroke: mix(look.sheet, look.paper, 0.16), thick: T, join: "round", cap: "butt" });
      if (s.plan > 0) for (const [q, side] of [[A, 1], [B, -1]]) fibers(g, q.map(([x, z]) => p(x, z)), T, shade(look.sheet, -0.25), side * 5 + 9, 44);
    }, { layer: 3 });
    if (s.plan > 0.01 && s.path > 0 && s.path < 2) walk(g, w, look, s, p, tall);
    if (s.sib > 0) sizes(w, look, s, tall);
    if (s.thr > 0) sewn(w, look, s, P3);
    w.done();
  },
  notes: {
    answer: "Fold a sheet of paper once and it becomes two leaves joined at the crease. A leaf has a front and a back, and each side is a page, so two leaves make four pages. Pages 2 and 3 share one side of the sheet. Pages 4 and 1 share the other. This folded sheet is called a folio.",
    meet: [["Greeting cards", "A card is a folio. The picture is page 1, the message is page 3, and the maker's name is on page 4."], ["The Gutenberg Bible", "Each sheet of paper was about 60 by 42 centimeters. Folded once, it gave pages 30 centimeters wide."], ["Shakespeare's First Folio", "The 1623 collection of his plays took almost 230 sheets of paper, each folded once, for about 900 pages."], ["Newspapers", "A broadsheet is loose folios laid inside each other. Pull one out and four pages leave together."]],
    number: ["4", "Pages from one sheet folded once. A book of 200 pages needs 50 such sheets."],
    wrong: ["A page and a leaf are the same thing.", "A leaf is the piece of paper. A page is one side of it. A book with 100 leaves has 200 pages."],
    about: { name: "Folio", wiki: "https://en.wikipedia.org/wiki/Folio" }, see: ["bookbinding/gathering", "bookbinding/imposition", "bookbinding/saddle-stitch"],
  },
};
/** A line of thread walks around the two leaves in reading order, and each page gets its number as the line goes by. */
function walk(g, w, look, s, p, tall) {
  const D = 6.5, a = rad(s.a), b = rad(s.b), da = [Math.cos(a), Math.sin(a)], db = [Math.cos(b), Math.sin(b)], na = [-da[1], da[0]], nb = [-db[1], db[0]], gap = D / Math.max(0.02, Math.tan((a - b) / 2)), E = W + 1;
  const on = (d, n, l, o) => [d[0] * l + n[0] * o, d[1] * l + n[1] * o], cap = (d, n, k) => range(13, (i) => add([d[0] * E, d[1] * E], rot([n[0] * D * k, n[1] * D * k], (-k * Math.PI * i) / 12)));
  const pts = [on(da, na, -gap, D), on(da, na, E, D), ...cap(da, na, 1), on(da, na, gap, -D), on(db, nb, E, D), ...cap(db, nb, 1), on(db, nb, -gap, -D)].map(([x, z]) => p(x, z));
  const k0 = clamp(s.path - 1), k1 = clamp(s.path), done = upto(pts, k1), left = k0 > 0 ? upto([...pts].reverse(), 1 - k0) : done;
  w.paint([0, 0, 500], () => {
    if (k1 - k0 > 0.002) { g.line(left, { stroke: look.thread, thick: 1.15, join: "round", cap: "round" }); if (k1 < 1) g.circle(done.at(-1), 2.6, { fill: look.thread, stroke: look.edge, width: 1 }); }
    const at = [[da, na, 1, 0.1], [da, na, -1, 0.34], [db, nb, 1, 0.6], [db, nb, -1, 0.86]];
    at.forEach(([d, n, side, when], i) => { const k = phase(s.path, when, when + 0.12) * s.plan * (1 - phase(s.path, 1, 1.3)), q = tall && side * (i < 2 ? 1 : -1) < 0 ? on(d, n, 85, side * 19) : on(d, n, 60, side * 25); if (k > 0) { const c = p(...q); g.with({ clip: [[c[0] - 14, c[1] - 18], [c[0] - 14 + 28 * k, c[1] - 18], [c[0] - 14 + 28 * k, c[1] + 18], [c[0] - 14, c[1] + 18]] }, () => g.type(String(i + 1), [c[0], c[1] + 11], 34, { fill: look.ink, base: "alphabetic", weight: 500 })); } });
  }, { layer: 4 });
}
/** What shows when the sheet is flat: the crease, and the lines left by the wires of the mold. In a sheet folded once they run upright. */
function mold(w, look, s, P3) {
  const flat = 1 - phase(Math.abs(s.a - s.b - 180), 3, 26); if (flat <= 0) return;
  const at = (l, y) => { const r = rad(l > 0 ? s.a : s.b), d = Math.abs(l); return w.p(P3(Math.cos(r) * d, Math.sin(r) * d, y)); }, run = (l) => [at(l, -TOP), at(l, TOP)];
  w.paint([0, 0, 0], () => w.g.line(range(12, (i) => run((i - 5.5) * 17)), { stroke: shade(look.sheet, -0.35), width: 1, alpha: 0.2 * flat }).line(run(0), { stroke: shade(look.sheet, -0.45), thick: 0.55, alpha: 0.75 * flat }).line(run(0.75), { stroke: shade(look.sheet, 0.4), thick: 0.5, alpha: 0.6 * flat }), { layer: 2 });
}
/** Short paper fibers in a cut edge. They only show up close. */
const fibers = (g, line, thick, color, seed, n = 30) => { const k = phase(thick / g.px, 9, 24); if (k > 0) g.line(range(n, (j) => { const { p, dir } = along(line, 0.04 + (0.92 * (j + hash(j, seed))) / n), o = spread(j, seed + 7) * 0.32 * thick, h = thick * (0.3 + 0.6 * hash(j, seed + 3)), a = [p[0] - dir[1] * o, p[1] + dir[0] * o]; return [[a[0] - dir[0] * h, a[1] - dir[1] * h], [a[0] + dir[0] * h, a[1] + dir[1] * h]]; }), { stroke: color, thick: thick * 0.045, alpha: 0.7 * k, cap: "round" }); };
/** The same sheet of paper folded twice and three times, standing beside the first. */
function sizes(w, look, s, tall) {
  for (const [i, [sheets, W, H, x, y]] of (tall ? [[2, TOP, 100, -50, -212], [4, 50, TOP, 66, -222]] : [[2, TOP, 100, 58, 0], [4, 50, TOP, 182, 0]]).entries()) {
    const at = [x + 330 * (1 - phase(s.sib, 0.4 + 0.08 * i, 0.92 + 0.08 * i)), y, -TOP + H / 2];
    w.shadow([at[0] + 8, y - 10, -TOP - 0.5], W * 0.95, W * 0.7, 0.5);
    gathering(w, look, { sheets, W, H, size: H * 0.5, color: look.paper, angles: sheets === 2 ? [[176, 184], [148, 166], [34, 14], [5, -4]] : [[179, 187], [171, 181], [161, 172], [146, 160], [36, 22], [21, 10], [11, 0], [2, -7]], at, turn: [["x", 90], ["z", -6]] });
    w.label(i ? "3 folds" : "2 folds", [at[0], y - W * 0.5, -TOP], { shift: [0, 26], size: 15, alpha: phase(s.sib, 0.7, 1) });
  }
  w.label("1 fold", [s.x + (tall ? 128 : 0), -50, tall ? -20 : -TOP], { shift: [0, tall ? 0 : 26], size: 15, alpha: phase(s.sib, 0.7, 1) });
}
/** Thread through the crease: along the inside from one hole to the next, then out toward the reader on its needle. */
function sewn(w, look, s, P3) {
  const k = phase(s.thr, 0.42, 1), z = 1.3, H = [34, 6, -22, -50]; if (k <= 0) return;
  w.paint(P3(0, 1, 10), () => { for (const y of H) { const c = w.p(P3(0, z, y)); w.g.ellipse(c, 0.8, 1.7, { fill: look.edge, alpha: phase(k, 0.1, 0.4) }); } }, { layer: 1 });
  const t = phase(k, 0.3, 0.7), low = lerp(H[0], H[1], t);
  if (t > 0) thread(w, look, slack([P3(0, -1, H[0]), P3(0, z + 0.6, H[0] - 1), P3(0, z + 0.9, (H[0] + low) / 2), P3(0, z + 0.6, low + 1), P3(0, t < 1 ? z : -1, low)], 6), { r: 0.95, layer: 5 });
  // the loose end comes back in at the third hole and runs to the needle, which enters from the right
  const far = 420 * (1 - phase(k, 0.1, 1)), dir = [0.96, -0.2, 0.1], tip = add3(P3(20, 34, -47), [60 + far, 0, far * 0.12]), eye = needleEye(tip, dir, 44), hole = P3(0, z, H[2]);
  needle(w, look, { tip, dir, len: 44, r: 1.5, layer: 8 });
  thread(w, look, slack([P3(0, -1, H[2]), hole, add3(hole, [3, -8, -5]), [lerp(hole[0], eye[0], 0.36), lerp(hole[1], eye[1], 0.4), lerp(hole[2], eye[2], 0.75) - 5], [lerp(hole[0], eye[0], 0.72), lerp(hole[1], eye[1], 0.75), eye[2] - 4], eye], 10), { r: 0.95, layer: 7, alpha: phase(k, 0, 0.12) });
}
