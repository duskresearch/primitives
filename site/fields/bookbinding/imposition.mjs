// A sheet of eight pages, seen from above. impose() folds the sheet on paper and says where every page lands, so no number here is placed by hand.
import { add, clamp, lerp, part, phase, rad, range, smooth } from "../../engine/math.mjs";
import { alpha } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { PAPER, bend, foldedSheet, gathering, impose, packet } from "./parts.mjs";
import { soft } from "./_imposition.mjs";

const RIGHT = impose(2, 1), SLOT = [...RIGHT.front, ...RIGHT.back], WORDS = ["Fold", "me", "twice", "and", "I", "read", "in", "order."], LEAD = 0.5;
// the sheet as anyone would number it: 1 2 over 3 4, then 5 6 over 7 8 on the back
const plain = (first) => [[-50, -70.5], [50, -70.5], [-50, 70.5], [50, 70.5]].map(([x, y], i) => ({ page: first + i, x, y, flip: false })), WRONG = { front: plain(1), back: plain(5) };
const lands = (n) => { const name = RIGHT.front.some((q) => q.page === n) ? "front" : "back", q = RIGHT[name].find((r) => r.page === n), r = WRONG[name].find((v) => v.x === q.x && v.y === q.y); return { page: r.page, flip: q.flip }; };
const eyeOf = (s) => ({ yaw: s.yaw, pitch: s.pitch }), slide = (x) => Math.sign(x) * 640 * Math.abs(x) ** 2.2;
const folds = (c) => [clamp(c), clamp(c - 1)];
/** The leaves of the slit booklet, from shut to spread like a fan: [angle at the fold, angle at the free edge]. */
const leaves = (o) => [[176, 0, 0.5, 6], [124, 0.44, 0.9, 26], [54, 0.52, 0.95, -24], [5, 0.6, 1, -6]].map(([f, a, b, c]) => { const k = phase(o, a, b); return [f * k, (f + c) * k]; });

/** The same leaves read like a book after the button: r seconds in, each one swings over in its turn, its free edge a little behind. */
const reading = (r) => range(4, (j) => { const t = part(r, 1.9 + 1.7 * j, 2.9 + 1.7 * j), f = 179 - j; return [f * phase(t, 0, 0.86), f * phase(t, 0.14, 1)]; });
const readFor = (env) => (env?.hands && env.since?.read < 1e6 ? env.since.read : 0);

/** Follows the top left corner of the sheet through both folds, then through the turning of the first leaf. */
function corner(s, r = 0) {
  if (r > 0 && s.c2 > 1.995) { const [f, t] = reading(r)[0], e = bend(100, f, t).pts.at(-1); return [e[0] + lerp(-50, 0, phase(r, 1.9, 2.7)) + lerp(0, 50, phase(r, 7.2, 8)), -70.5, e[1] + 4]; }
  const c = s.c2, [f1, f2] = folds(c), m = packet([f1, f2]).c; let q;
  const curl = (t, L, N, u) => { const th = Math.max(1e-4, Math.PI * smooth(clamp((t / 0.82) * (1 + LEAD * u * (1 - t))))), loose = L * lerp(0.86, 0.012, smooth(clamp((t - 0.35) / 0.65))), tight = Math.max(loose, N * PAPER * 0.8), k = th / tight; return [Math.sin(th) / k + (L - tight) * Math.cos(th), (1 - Math.cos(th)) / k + (L - tight) * Math.sin(th)]; };
  if (c <= 1) { const [d, z] = curl(f1, 141, 1, 0); q = [-100, d, z + 1]; } else if (c <= 2) { const [d, z] = curl(f2, 100, 2, 1); q = [-d, -141, z + 2]; } else { const [f, t] = leaves(c - 2)[0], e = bend(100, f, t).pts.at(-1); return [e[0] + lerp(-50, 0, phase(c, 2, 2.45)), -70.5, e[1] + 4]; }
  return [q[0] - m[0], q[1] - m[1], q[2]];
}
/** The grip in words, for somebody who can't see the sheet. */
function says(s, env) {
  const c = s.c2, r = c > 1.995 ? readFor(env) : 0, pct = (v) => `${Math.round(v * 100)} percent`;
  if (r > 0) return r < 2.4 ? "Page 1 says Fold" : r < 4.1 ? "Pages 2 and 3 say me twice" : r < 5.8 ? "Pages 4 and 5 say and I" : r < 7.5 ? "Pages 6 and 7 say read in" : "Read to the end, it says: Fold me twice and I read in order";
  if (c < 0.02) return "The sheet is flat, with 3 and 6 upside down above 2 and 7";
  if (c < 0.98) return `The first fold is ${pct(c)} done, and the top half is swinging over`;
  if (c < 1.02) return "Folded once, with pages 4 and 5 on top";
  if (c < 1.98) return `The second fold is ${pct(c - 1)} done, with page 5 still on top`;
  return c < 2.05 ? "Folded twice, with page 1 on top" : c < 2.7 ? "The booklet is opening at pages 2 and 3" : "The booklet is open at pages 4 and 5";
}
export default {
  ask: "Why are the pages of a book printed out of order?",
  opening: { x1: -1, x2: 0, c1: 0, c2: 0, over: 0, ink: 8, yaw: 0, pitch: 90 },
  frame: [-130, -150, 260, 300], tall: [-108, -150, 216, 300],
  title: { set: { over: 1, yaw: 13 }, room: [0.38, 0, 1, 1], frame: [-104, -112, 200, 223.5], tall: [-104, -140, 208, 270], at: "bl" },
  beats: [
    { say: "A press prints many pages at once, on one large sheet. Say you lay out eight in order, four on each side.", set: { x1: 0, x2: 1, over: 1 }, frame: [-110, -150, 220, 300], tall: [-106, -146, 212, 292], at: "r" },
    { say: "Now fold it twice, slit the top edge and open it. Page 3 sits next to page 1, and page 1 is upside down.", set: { x1: 0, x2: 1, c1: 2.41, c2: 2, ink: 0, pitch: 52, yaw: -7 }, frame: [-116, -122, 232, 190], tall: [-112, -130, 224, 220], at: "bl" },
    { say: "So work backward. Fold a blank sheet, slit it, and number the pages in the order you read them. Then lay it flat again.", set: { c1: 2.41, c2: 2.88, pitch: 46, yaw: 16 }, frame: [-122, -120, 232, 180], tall: [-116, -136, 226, 220], at: "tl" },
    { say: "To come out in order, the pages go in scrambled.", size: "l", room: [0.5, 0.02, 1, 0.98], set: { pitch: 90, yaw: -6 }, frame: [-112, -150, 224, 300], tall: [-110, -152, 220, 304], at: "l" },
    { say: "Half the sheet is upside down. The first fold swings the top half over and turns it the other way up, so it lands upright.", set: { c2: 0.52, pitch: 40, yaw: -22 }, frame: [-66, -108, 190, 146], tall: [-86, -110, 172, 190], at: "r" },
    { say: "On the back, page 1 is next to page 8. The second fold wraps them around the rest, so one opens the book and the other closes it.", set: { over: 1, pitch: 76, yaw: 5 }, frame: [-104, -34, 200, 172], tall: [-92, -30, 184, 184], at: "l" },
    { say: "Folding always moves the pages in the same way. The printer moves them the opposite way first, so the folds put them in order.", set: { c2: 2.17, pitch: 44, yaw: 24 }, frame: [-62, -88, 140, 138], tall: [-68, -96, 142, 160], at: "r" },
  ],
  play: { say: "The small words make a sentence, but only in the right order. Fold the sheet by its corner, then read it.", at: "l", set: { c2: 0.36, pitch: 52, yaw: -18 }, frame: [-140, -172, 284, 296], tall: [-132, -172, 268, 310] },
  handles: [{ key: "c2", min: 0, max: 3, label: "How far the sheet is folded", value: says, from: 8, at: (s, env) => space({ look: {} }, eyeOf(s)).p(corner(s, readFor(env))) }],
  buttons: [{ name: "read", label: "Read it", from: 8, lasts: 9, shown: [1.4, 3.7, 5.4, 7.1], set: { c2: 2 } }],
  thumb: 0, strip: [0, 2, 4, 6],
  draw(g, s, env) {
    const { look } = env, r = s.c2 > 1.995 ? readFor(env) : 0, w = space(g, eyeOf(s)), ink = 8 * clamp((s.ink / 8 - 0.5) / 0.5), over = phase(s.over, 0.55, 1);
    sheet(w, look, { x: slide(s.x1), c: s.c1, over: 0, color: look.paper, art: (g, name) => WRONG[name].forEach((q) => page(g, look, q)), leafArt: (g, n) => page(g, look, { x: 0, y: 0, ...lands(n) }) });
    sheet(w, look, { x: slide(s.x2), c: r > 0 ? 2 : s.c2 * (1 - over), r, over, color: look.sheet, art: (g, name) => RIGHT[name].forEach((q) => page(g, look, q, true, clamp(ink - q.page + 1))), leafArt: (g, n) => page(g, look, { x: 0, y: 0, page: n }, true, clamp(ink - n + 1)) });
    w.done();
  },
  notes: {
    answer: "Books are printed on large sheets with many pages on each side, and the sheet is folded afterward. Folding moves the pages around and turns some of them over. So the printer places each page where the folds will carry it into order. On the flat sheet the numbers look scrambled, and half are upside down. Working out that order is called imposition.",
    meet: [["Try it with office paper", "Fold a sheet twice, number the eight pages, and open it flat. Printers make the same small model, called a dummy."], ["Neighbors that add up", "On this sheet, any two pages side by side add up to 9. With sixteen pages to a sheet, the pairs that share a fold at the spine add up to 17."], ["Movable type", "Printers once locked heavy blocks of metal type into a frame in this order, half of them upside down."], ["Extra pages at the end", "Pages come off the sheet in groups of four, eight or sixteen, so some books end with a few blank ones."]],
    number: ["9", "What any two pages side by side add up to on a sheet of eight: 1 and 8, 2 and 7, 3 and 6, 4 and 5."],
    wrong: ["The printer prints page 1, then page 2, then page 3.", "On a book press, all the pages on one side of the sheet are printed in one go. The folds put them in order."],
    about: { name: "Imposition", wiki: "https://en.wikipedia.org/wiki/Imposition" }, see: ["bookbinding/folio", "bookbinding/gathering", "bookbinding/perfect-binding"],
  },
};
/** One printed page: its number, and one word of the sentence that runs through all eight. k writes it in from left to right. */
function page(g, look, { page, x, y, flip }, words = false, k = 1) {
  if (k <= 0) return;
  g.with({ at: [x, y], rot: flip ? Math.PI : 0, clip: undefined }, () => g.with(k < 1 ? { clip: [[-46, -70], [-46 + 92 * k, -70], [-46 + 92 * k, 70], [-46, 70]] } : {}, () => {
    g.type(String(page), [0, words ? 18 : 27], words ? 86 : 92, { fill: look.print, base: "alphabetic", weight: 500 });
    if (words) g.type(WORDS[page - 1], [0, 49], 20, { fill: look.print, base: "alphabetic", italic: true });
  }));
}
/** A sheet anywhere from flat (0) through its two folds (1, 2) to a slit booklet spread open (3). */
function sheet(w, look, { x, c, r = 0, over, color, art, leafArt }) {
  if (Math.abs(x) > 630) return;
  const T = [["y", 180 * over]];
  if (c >= 2) {
    const o = c - 2, dx = x + (r > 0 ? lerp(-50, 0, phase(r, 1.9, 2.7)) + lerp(0, 50, phase(r, 7.2, 8)) : lerp(-50, 0, phase(c, 2, 2.45))), A = r > 0 ? reading(r) : leaves(o), l = Math.min(0, 100 * Math.cos(rad(A[0][1])));
    soft(w, look, [dx + l, -70.5, dx + Math.max(0, 100 * Math.cos(rad(A[3][1]))), 70.5], 0, { strength: 0.5 });
    gathering(w, look, { sheets: 2, angles: A, color, print: leafArt, at: [dx, 0, 2.2], lying: r > 0 });
    return;
  }
  const f = folds(c), m = packet(f).c, half = 100 * Math.abs(Math.cos(Math.PI * over)), y1 = lerp(141, 0, phase(f[0], 0.2, 0.9)), x0 = lerp(-half, 0, phase(f[1], 0.2, 0.9));
  soft(w, look, [x + x0 - m[0], -141 - m[1], x + half - m[0], y1 - m[1]], -1, { strength: 0.5, soft: 30 });
  foldedSheet(w, look, { folds: f, color, lead: LEAD, at: [x - m[0], -m[1], 0], turn: T, print: (g, name) => { art(g, name);
    for (const l of [[[0, -141], [0, -122]], [[0, 122], [0, 141]], [[0, -9], [0, 9]], [[-100, 0], [-84, 0]], [[84, 0], [100, 0]], [[-9, 0], [9, 0]]]) g.line(l, { stroke: look.print, thick: 0.7, alpha: 0.75, cap: "butt" }); } });
}
