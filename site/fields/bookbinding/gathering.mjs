// Four folded sheets, one inside the next, seen from the end. The coral sheet is the outermost one.
// Each leaf is hinged on its own radius around the fold, so the nesting and the creep of the inner sheets come out by themselves.
import { along, clamp, hash, lerp, part, phase, range, spread } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { bend, leaf, needle, needleEye, numeral, slack, thread } from "./parts.mjs";
import { soft } from "./_imposition.mjs";

const T = 1.9, H = 141, TAIL = -H / 2, L = 100, eyeOf = (s) => ({ yaw: s.yaw, pitch: s.pitch });
const sheetOf = (i) => (i < 4 ? i : 7 - i), radius = (k) => (3.5 - k) * T, creep = (k) => (Math.PI / 2) * T * k;
const rolled = (s) => 180 * phase(s.roll, 0.45, 1), wrap = (a) => a - 360 * Math.round(a / 360);
/** The angle of leaf i at the fold and at its free edge. A sheet that is pulled right out falls open, flat on the ones below it. */
const angle = (s, i) => {
  const k = sheetOf(i), sg = i < 4 ? 1 : -1, u = 1 - (2 * i) / 7, out = phase(s[`p${k}`], 0.7, 1), f = lerp(s.w * u, sg * (s.v - 1.2 * k), s.vee), e = f + s.c * u * (1 - s.vee) + sg * s.bow, R = 90 + rolled(s);
  return [R + lerp(f, sg * (80 - 3 * k), out), R + lerp(e, sg * (94 - 3 * k), out)];
};
/** Where leaf i starts, how long it is, and its edge as [x, z] points, fold first. */
function shape(s, i, long = L + creep(sheetOf(i))) {
  const k = sheetOf(i), [f0, f1] = angle(s, i), side = i < 4 ? 1 : -1, r = radius(k), a = (f0 * Math.PI) / 180, z = s.apart * k * 47, base = [-Math.sin(a) * r * side, Math.cos(a) * r * side + z];
  const b = bend(long, f0, f1); return { k, side, r, a, z, base, long, f0, f1, dir: b.dir, y: -146 * s[`p${k}`], pts: b.pts.map(([x, q]) => [x + base[0], q + base[1]]) };
}
const BLADE = (s) => lerp(330, -420, s.cut), blade = 100;
const pages = (k) => [2 * k + 1, 2 * k + 2, 15 - 2 * k, 16 - 2 * k];
const pull = (k) => ({ key: `p${k}`, min: 0, max: 1, label: `How far the sheet with pages ${pages(k).join(", ")} is pulled out`, value: (s) => { const p = s[`p${k}`], [a, b, c, d] = pages(k); return `Pages ${a}, ${b}, ${c} and ${d} are ${p < 0.02 ? "still inside the bundle" : p > 0.98 ? "all the way out on one flat sheet" : `${Math.round(p * 100)} percent of the way out`}`; }, from: 8, at: (s) => { const q = shape(s, 7 - k, L), e = q.pts.at(-2); return space({ look: {} }, eyeOf(s)).p([e[0], TAIL + q.y, e[1]]); } });

const TENT = { w: 68, vee: 1, v: 62, bow: 17, c: 0, roll: 1, cut: 1, sew: 0, yaw: -17, pitch: 46 };
/** What the camera must hold to show all eight leaves, with room to spare: [left, top, right, bottom]. */
const fit = (set, [l, t, r, b]) => { const s = { p0: 0, p1: 0, p2: 0, p3: 0, apart: 0, ...set }, w = space({ look: {} }, eyeOf(s)), q = range(8).flatMap((i) => shape(s, i, L).pts.flatMap(([x, z]) => [TAIL, -TAIL].map((y) => w.p([x, y, z])))), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x = Math.min(...xs) - l, y = Math.min(...ys) - t; return [x, y, Math.max(...xs) + r - x, Math.max(...ys) + b - y]; };

export default {
  ask: "Why are the first page and the last page on the same piece of paper?",
  opening: { w: 82, v: 38, vee: 0, c: 26, bow: 0, roll: 0, apart: 0, yaw: -24, pitch: 27, tips: 0, cut: 0, sew: 0, p0: 0, p1: 0, p2: 0, p3: 0 },
  frame: [-140, -130, 280, 210], tall: [-128, -140, 256, 260],
  title: { set: {}, at: "tl", room: [0.3, 0.12, 1.05, 1.06], tallRoom: [0, 0.25, 1, 0.97], frame: [-122, -146, 244, 200], tall: [-118, -150, 196, 230] },
  beats: [
    { say: "Four sheets of paper, each folded once.", set: { vee: 1, c: 0, apart: 1, yaw: -16, pitch: 12, v: 40 }, frame: [-92, -256, 180, 298], tall: [-92, -244, 184, 280], at: "r" },
    { say: "Slide them into each other and they become one bundle, called a gathering. It has eight leaves and sixteen pages.", set: { w: 17, c: 8, yaw: -34, pitch: 22 }, frame: [-86, -146, 172, 196], tall: [-84, -152, 168, 206], at: "l" },
    { say: "Seen from the end, the pages run from 1 on the left to 16 on the right. The coral sheet has the first two and the last two.", set: { w: 76, c: 0, yaw: 0, pitch: 9, tips: 1 }, frame: [-122, -146, 244, 181], tall: [-116, -168, 232, 206], at: "bl" },
    { say: "Down at the fold, each sheet wraps around all the sheets inside it.", set: { w: 36, c: 0, yaw: 0, pitch: 0 }, frame: [-13, -20, 27, 30], tall: [-11.5, -22, 23, 34], at: "r" },
    { say: "The way around the outside is longer, so the outer sheet comes up short and the inner ones stick out. A blade trims them level.", set: { w: 5, c: 0, yaw: 0, pitch: 0, cut: 0.447 }, frame: [-21, -114, 42, 32], tall: [-18, -118, 36, 44], at: "l" },
    { say: "All four folds sit in one line, so one needle goes through every sheet and one thread holds all sixteen pages.", set: { w: 68, c: 0, yaw: 0, pitch: 0, cut: 1, sew: 1 }, frame: [-34, -36, 74, 88], tall: [-34, -42, 68, 98], at: "r" },
    { say: "The outside sheet goes around all the others, so it comes first and last.", size: "l", set: TENT, room: [0.2, 0.29, 1, 0.99], frame: fit(TENT, [2, 3, 2, 8]), tall: fit(TENT, [-36, 14, -30, 34]), at: "tl" },
  ],
  play: { say: "Find the three pages that share a sheet with page 5. Slide the sheets out by their corners.", at: "tl", set: { w: 80, v: 38, vee: 0, bow: 0, roll: 0, c: 20, yaw: -26, pitch: 34, cut: 1, sew: 0, tips: 0, p0: 0.6 }, frame: [-160, -130, 270, 284], tall: [-150, -128, 258, 296] },
  handles: range(4, pull), thumb: 0, strip: [1, 3, 4, 7],
  draw(g, s, { look }) {
    const w = space(g, eyeOf(s)), xb = BLADE(s), flat = 1 - phase(s.pitch, 4, 18), sun = (Math.atan2(w.eye[2], w.eye[0]) * 180) / Math.PI;
    // Leaves share one hinge, so what covers what depends only on which side of a leaf the reader is: paint from the outside in, toward the reader.
    const off = range(8, (i) => wrap((angle(s, i)[0] + angle(s, i)[1]) / 2 - sun)), far = (sg) => range(8).filter((i) => off[i] > 0 === sg > 0).sort((a, b) => Math.abs(off[b]) - Math.abs(off[a])), rank = range(8, (j) => [far(1)[j], far(-1)[j]]).flat().filter((i) => i != null), order = (i) => 1 + 0.02 * rank.indexOf(i);
    const over = rolled(s) / 180, R = (rolled(s) * Math.PI) / 180, back = Math.abs(wrap(270 + rolled(s) - sun)) < 90; // back: the outside of the fold faces the reader
    if (flat < 1 && over < 1) w.shadow([0, 0, -9], lerp(24, 116, s.w / 90), 84, 0.5 * (1 - flat) * (1 - s.apart) * (1 - over));
    if (over > 0) { const p = range(8).flatMap((i) => shape(s, i, L).pts), x = p.map((q) => q[0]); soft(w, look, [Math.min(...x) + 3, TAIL, Math.max(...x) - 3, -TAIL], Math.min(...p.map((q) => q[1])) - 1, { strength: 0.72 * over * (1 - flat), soft: 22 }); }
    for (const i of range(8)) {
      const full = shape(s, i), k = full.k, coral = k === 0, color = coral ? look.sheet : look.paper, tipX = full.pts.at(-1)[0], q = Math.max(0, tipX - xb), cutNow = q > 0, o = cutNow ? shape(s, i, L) : full;
      const print = (n) => (b) => numeral(b, look, n, [0, -4]);
      leaf(w, look, { from: o.f0, to: o.f1, W: o.long, H, color, up: print(2 * i + 1), down: print(2 * i + 2), at: [o.base[0], o.y, o.base[1]], layer: order(i) });
      // the end of the leaf, with its share of the bend at the fold
      const a0 = o.a + (o.side * Math.PI) / 2, a1 = (3 * Math.PI) / 2 + R, arc = range(17, (j) => lerp(a0 + (o.side > 0 ? 0 : 2 * Math.PI), a1, j / 16));
      for (let j = 0; j < 16; j += 2) { const f = arc[j], h = arc[j + 2], c = (f + h) / 2, at = (a, y) => w.p([o.r * Math.cos(a), y + o.y, o.r * Math.sin(a) + o.z]), n = [-Math.cos(c), 0, -Math.sin(c)], up = n[0] * w.eye[0] + n[2] * w.eye[2] > 0, fill = w.tone(up ? n : n.map((v) => -v), color); w.paint([0, 0, 0], () => g.poly([at(f, TAIL), at(h, TAIL), at(h, -TAIL), at(f, -TAIL)], { fill, stroke: fill, width: 0.8 }), { layer: !back ? 0.9 + 0.01 * k : k ? 0.95 - 0.01 * k : 1.3 }); }
      const line = [...[...arc].reverse().map((f) => [o.r * Math.cos(f), o.r * Math.sin(f) + o.z]), ...o.pts].map(([x, z]) => w.p([x, TAIL + o.y - 0.4, z])), mid = o.pts[Math.floor(o.pts.length / 2)];
      const lit = mix(color, coral ? look.paper : look.ink, coral ? 0.12 : 0.3);
      w.paint([mid[0], TAIL + o.y - 1, mid[1]], () => { g.line(line, { stroke: look.edge, thick: T * 0.8 + 2.2 * g.px, cap: "butt", join: "round" }).line(line, { stroke: lit, thick: T * 0.8, cap: "butt", join: "round" }).line([line[0], [line[0][0] + (o.side > 0 ? 0.12 : -0.12), line[0][1]]], { stroke: lit, thick: T * 0.8, cap: "butt" }); fibers(g, line, T * 0.8, shade(color, -0.3), i * 11); }, { layer: order(i) + 0.008 });
      if (cutNow && full.long > L && xb > -200) { // the offcut rides away on the blade
        const h = full.long - L, ride = 0.6 * q, lift = Math.min(7, 0.085 * q) + 0.7, lean = 1.36 * phase(q, -2, 26), b = [tipX - ride, blade + lift], e = [b[0] + Math.sin(lean) * h, b[1] + Math.cos(lean) * h], sg = [w.p([b[0], TAIL - 3, b[1]]), w.p([e[0], TAIL - 3, e[1]])];
        const len = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]) || 1, rim = [[sg[0], sg[1]], [sg[1], sg[0]]].map(([a, z]) => [a[0] + ((a[0] - z[0]) / len) * 1.1 * g.px, a[1] + ((a[1] - z[1]) / len) * 1.1 * g.px]);
        w.paint([0, TAIL - 3, 100], () => g.line(rim, { stroke: look.edge, thick: T * 0.8 + 2.2 * g.px, cap: "butt" }).line(sg, { stroke: lit, thick: T * 0.8, cap: "butt" }), { layer: 5 });
      }
      const show = Math.max(phase(s.tips, 0.6, 1), phase(s[`p${k}`], 0.12, 0.5) * range(3 - k, (j) => s[`p${k + 1 + j}`]).reduce((a, p) => a * (1 - phase(p, 0.66, 0.84) * phase(p - s[`p${k}`], 0, 0.2)), 1));
      if (show > 0.01) w.paint([mid[0], TAIL + o.y - 2, mid[1]], () => {
        const j = o.pts.length - 1, e = o.pts[j], d = o.dir[Math.min(j, o.dir.length - 1)], c = Math.cos(d), n = Math.sin(d);
        // on the fan each number stands past the end of its leaf: the page underneath at the near corner, the page on top at the far one
        for (const sg of [1, -1]) if (s.tips > 0 || sg === o.side) { const past = lerp(-1, 11, s.tips), aside = sg * lerp(9.5, sg === o.side ? (i > 3 ? lerp(4, 8, phase(Math.abs(n), 0.5, 0.95)) : 4.8) : 0.4 + 3.2 * Math.abs(n), s.tips), y = sg === o.side ? TAIL : lerp(TAIL, -TAIL, s.tips); g.type(String(sg > 0 ? 2 * i + 1 : 2 * i + 2), add2(w.p([e[0] + c * past - n * aside, y + o.y, e[1] + n * past + c * aside]), [0, 4.6]), 13.5, { fill: coral ? mix(look.sheet, look.ink, 0.25) : look.ink, base: "alphabetic", weight: 500, alpha: show }); }
      }, { layer: 6 });
    }
    if (s.cut > 0.05 && s.cut < 0.95) knife(g, w, look, xb);
    if (s.sew > 0.4) sew(g, w, look, part(s.sew, 0.4, 1));
    w.done();
  },
  notes: {
    answer: "Sheets of paper are folded in half and set one inside the next. The outermost sheet wraps around all the others, so one half of it becomes the first leaf and the other half becomes the last. With four sheets, pages 1, 2, 15 and 16 are one piece of paper. The bundle is called a gathering.",
    meet: [["The top of a hardback", "Look down on the spine end of a sewn book. The small arches side by side are its gatherings."], ["The Gutenberg Bible", "Most of its gatherings are five sheets, which makes ten leaves and twenty pages."], ["Shakespeare's First Folio", "It was planned in gatherings of three sheets, so in most of them page 1 shares its paper with page 12."], ["Newspapers", "Pull the outer sheet off a folded newspaper and the front page takes the back page with it."]],
    number: ["16", "Pages in a gathering of four sheets. Each sheet gives four."],
    wrong: ["A book is a stack of single leaves.", "In a sewn book almost every leaf is half of a folded sheet. Tear one out and its other half, pages away, comes loose."],
    about: { name: "Section (bookbinding)", wiki: "https://en.wikipedia.org/wiki/Section_(bookbinding)" }, see: ["bookbinding/folio", "bookbinding/kettle-stitch", "bookbinding/saddle-stitch"],
  },
};
/** Short paper fibers in a cut edge. They only show up close. */
const fibers = (g, line, thick, color, seed, n = 30) => { const k = phase(thick / g.px, 9, 24); if (k > 0) g.line(range(n, (j) => { const { p, dir } = along(line, 0.04 + (0.92 * (j + hash(j, seed))) / n), o = spread(j, seed + 7) * 0.32 * thick, h = thick * (0.3 + 0.6 * hash(j, seed + 3)), a = [p[0] - dir[1] * o, p[1] + dir[0] * o]; return [[a[0] - dir[0] * h, a[1] - dir[1] * h], [a[0] + dir[0] * h, a[1] + dir[1] * h]]; }), { stroke: color, thick: thick * 0.045, alpha: 0.7 * k, cap: "round" }); };
const add2 = (p, q) => [p[0] + q[0], p[1] + q[1]];
/** A steel blade seen from its end, moving left at exactly the height of the outer sheet. */
function knife(g, w, look, x) {
  const at = (u, v) => w.p([x + u, TAIL - 2, blade + v]);
  w.paint([0, TAIL - 2, 100], () => {
    const body = [at(0, 0), at(34, 7), at(170, 7), at(170, 0)];
    g.poly(body, { fill: g.linear(at(0, 7), at(0, 0), [[0, shade(look.steel, 0.25)], [0.45, look.steel], [1, shade(look.steel, -0.35)]]), stroke: look.edge, width: 1.3 });
    g.poly([at(0, 0), at(34, 7), at(34, 5.8), at(9, 0.5)], { fill: shade(look.steel, 0.6) }).line([at(34, 6.4), at(170, 6.4)], { stroke: shade(look.steel, 0.7), thick: 0.35 }).line([at(11, 0.9), at(170, 0.9)], { stroke: shade(look.steel, -0.5), thick: 0.3, alpha: 0.8 });
  }, { layer: 4 });
}
/** The needle goes down through all four folds and pulls the thread after it. */
function sew(g, w, look, k) {
  const y = TAIL - 4, tip = [0, y, lerp(300, -48, k)], dir = [0.0, 0, -1], len = 34, eye = needleEye(tip, dir, len), way = phase(k, 0.75, 0.95);
  // the hole, opened a little by the needle
  if (tip[2] < 2) w.paint([0, y, 0], () => g.line([w.p([0, y, -0.8]), w.p([0, y, Math.max(tip[2], -7.6)])], { stroke: look.edge, thick: 2.6, cap: "butt" }), { layer: 5 });
  needle(w, look, { tip, dir, len, r: 1.35, layer: 7 });
  thread(w, look, slack([eye, [0, y, eye[2] + 5], [0, y, eye[2] + 12], [lerp(-1.2, 0, way), y, eye[2] + 19], [lerp(-3, -0.9, way), y, eye[2] + 27], [-6, y, eye[2] + 46], [4, y, eye[2] + 70], [-3, y, eye[2] + 112]], 9), { r: 1, layer: 6 });
}
