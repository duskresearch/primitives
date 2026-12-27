import { add, clamp, cubic, lerp, part, phase, rad, range, smooth, solve } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cast, cut, dropColor, finger, roundStops } from "./parts.mjs";

// Every tooth is fixed to its tape at a length s along it. The two tapes run on real curves, so the gaps between
// the teeth are worked out from the bend. Clearances were tested: with R = 130 no two teeth ever overlap, with R = 180 they do.
const PITCH = 36, C = 34, TIP = 47, R = 130, TH = rad(27), L1 = 100, L3 = 200, L4 = 110, W = 108;
const NIB = [[-7, -8.5], [27, -8.5], [28.5, -1], [39.5, -1], [41, -8.5], [44.5, -8.5], [47, -5.5], [47, 5.5], [44.5, 8.5], [40, 8.5], [38, 15], [30, 15], [28, 8.5], [-7, 8.5]]; // sliced: a bump on top, a hollow below
const FACE = [[-7, -8.5], [44, -8.5], [47, -5.5], [47, 5.5], [44, 8.5], [-7, 8.5]];
/** Where the left tape's edge is, u units along it past the place where the rows meet: { x, y, f: how far it leans } */
function walk(u, a3, a4) {
  let x = -C, y = 0, f = 0;
  if (u <= 0) return { x, y: -u, f };
  for (const [l, a] of [[R * TH, TH], [L1, 0], [L3, a3], [L4, a4], [1e4, 0]]) {
    const d = Math.min(u, l), k = a / l;
    if (Math.abs(a) < 1e-6) { x -= Math.sin(f) * d; y -= Math.cos(f) * d; } else { const f1 = f + k * d; x += (Math.cos(f1) - Math.cos(f)) / k; y -= (Math.sin(f1) - Math.sin(f)) / k; f = f1; }
    u -= d; if (u <= 0) break;
  }
  return { x, y, f };
}
// pressed by hand, the straight rows stop where each bump lands on the lip of the next tooth: 43.5 from the middle, not 34
const JAM = 43.5, E = solve((e) => walk(900, -(TH + e), e).x + JAM, 0.1, 1.2);
const turns = (s) => { const p = s.pinch; return [lerp(lerp(-TH, rad(55), s.splay), -(TH + E), p), E * p]; };
/** A point k units to the inside of the left tape's edge, u along it. side 1 is left, -1 right */
const off = (u, k, side = 1, a = [0, 0]) => { const q = walk(u, a[0], a[1]); return [side * (q.x + Math.cos(q.f) * k), q.y - Math.sin(q.f) * k]; };
const UEND = R * TH + 91, us = (a, b, n = 16) => range(n + 1, (i) => lerp(a, b, i / n));
const both = (half) => [...half, ...[...half].reverse().map(([x, y]) => [-x, y])];
const SHELL = both([[0, 64], ...cubic([-40, 64], [-54, 64], [-58, 58], [-58, 44], 8), ...us(-20, UEND - 14).map((u) => off(u, -24)), ...cubic(off(UEND - 10, -24), off(UEND + 16, -24), [-92, -166], [-70, -167], 10), [0, -170]]);
const WALL = [...us(-56, UEND - 18, 22).map((u) => off(u, -9.5)), ...cubic(off(UEND - 14, -10), off(UEND - 6, -13), off(UEND - 6, -20), off(UEND - 14, -24), 6), ...us(UEND - 18, -44, 22).map((u) => off(u, -24)), [-52, 60], [-44, 60]];
const U0 = R * Math.acos((C + R) / (R + TIP + 3)), WEDGE = both([[0, -80], ...cubic([-1, -80], [-4, -81], [-5.4, -85.2], off(U0 + 13, TIP + 3), 5), ...us(U0 + 14, UEND + 6, 10).map((u) => off(u, TIP + 3))]);

/** One tooth on its tape, as page points */
const tooth = (shape, s, S, side, a) => { const q = walk(s - S, a[0], a[1]), c = Math.cos(q.f), n = Math.sin(q.f); return shape.map(([i, j]) => [side * (q.x + c * i - n * j), q.y - S - n * i - c * j]); };

function lid(g, look, k, tab) { // the front of the slider with its pull. k: 1 on, 0 taken off to the right
  if (k <= 0) return;
  const m = 1 - k, up = clamp(m * 6);
  g.with({ at: [900 * m ** 1.6, 60 * m - 14 * up], rot: rad(16 * m), scale: 1 + 0.06 * up }, () => {
    const by = [12 + 14 * up, 15 + 20 * up], c = look.blue;
    cast(g, look, [SHELL], { by, on: "any" });
    g.poly(SHELL, { fill: g.linear([-110, -150], [110, 60], [[0, shade(c, 0.42)], [0.3, shade(c, 0.12)], [0.7, c], [1, shade(c, -0.34)]]), stroke: look.edge, width: 1.6 });
    g.line(SHELL.map(([x, y]) => [x * 0.88, (y + 52) * 0.9 - 52]), { stroke: shade(c, 0.5), width: 1.2, alpha: 0.7 }).line(SHELL.map(([x, y]) => [x * 0.88 + 1.4, (y + 52) * 0.9 - 50.4]), { stroke: shade(c, -0.5), width: 1.2, alpha: 0.7 });
    // the pull swings on the bridge: down, straight at you, then up. Halfway, only the end of it is to be seen, and its shadow falls far away
    const q = Math.cos(tab * Math.PI), sn = Math.sin(tab * Math.PI), sy = Math.abs(q) < 0.012 ? (q < 0 ? -0.012 : 0.012) : q, st = look.steel, near = 1 + 0.14 * sn;
    const T = both([[0, -14], ...cubic([-10, -14], [-20, -14], [-24, -8], [-24, 6], 8), [-20, 40], ...cubic([-30, 150], [-32, 176], [-22, 190], [0, 190], 12)]), hole = both([...cubic([0, 0], [-9, 0], [-13, 4], [-13, 14], 6), ...cubic([-13, 26], [-13, 32], [-8, 34], [0, 34], 6)]), win = both([...cubic([0, 62], [-9, 62], [-13, 68], [-14, 78], 6), ...cubic([-18, 128], [-18, 142], [-10, 148], [0, 148], 8)]);
    g.with({ at: [0, -58], scale: [near, sy] }, () => {
      g.with({ at: [13 + 30 * sn, (16 + 40 * sn) / sy] }, () => g.poly([T, hole, win], { fill: dropColor("any", look), rule: "evenodd" }));
      const deep = 11 * sn / sy, pen = clamp(Math.abs(q) * 2), slab = range(7, (i) => deep * (0.5 - i / 6)); // the pull is a strip of steel 11 thick, seen more and more from its end
      for (const y of slab) g.with({ at: [0, y] }, () => g.poly([T, hole, win], { rule: "evenodd", fill: look.edge, stroke: look.edge, width: 2.4 * pen }));
      for (const y of slab) g.with({ at: [0, y] }, () => g.poly([T, hole, win], { rule: "evenodd", fill: shade(st, -0.32) }));
      g.with({ at: [0, -deep / 2] }, () => g.poly([T, hole, win], { rule: "evenodd", fill: g.linear([-30, 0], [30, 0], roundStops(st)), stroke: look.edge, width: 1.4 * pen }));
      g.line(cubic([-19, 60], [-25, 140], [-26, 172], [-16, 180], 14), { stroke: shade(st, 0.75), width: 2 * Math.abs(q), alpha: 0.9 });
    });
    const br = both([[0, -104], ...cubic([-6, -104], [-12, -104], [-12, -98], [-12, -92], 5), [-9, -58], [-12, -24], ...cubic([-12, -18], [-12, -12], [-6, -12], [0, -12], 5)]);
    g.poly(br, { fill: g.linear([-12, 0], [12, 0], roundStops(c)), stroke: look.edge, width: 1.3 });
    if (sn > 0.9) { const w = 31 * near * phase(sn, 0.9, 0.995), h = 13.5 * sn; g.rect(-w, -58 + 188 * sy - h / 2, 2 * w, h, { r: Math.min(5, h / 2), fill: g.linear([-w, 0], [w, 0], roundStops(shade(st, 0.2))), stroke: look.edge, width: 1.3 * clamp(sn * 3) }); }
  });
}

export default {
  ask: "Why won't a zipper close without its slider?",
  opening: { S: 0, splay: 1, pinch: 0, slice: 0, lid: 1, tab: 0, wall: 0, wedge: 0, press: 0, pull: 0, mark: 0 },
  frame: [-560, -406, 900, 590], tall: [-250, -400, 500, 660],
  title: { at: "bl" },
  beats: [
    { say: "Pull the slider up and two loose rows of teeth close into one. Pull it down and they come apart again.", at: "r", set: { S: 230, tab: 1, splay: 0.85 }, frame: [-420, -560, 720, 640], tall: [-230, -560, 460, 640] },
    { say: "Slice one row down the middle. Every tooth has a bump on its top and a hollow underneath.", at: "r", set: { splay: 0.15, slice: 1 }, frame: [-268, -492, 196, 160], tall: [-262, -500, 170, 190] },
    { say: "Press two straight rows together by hand and they jam. With its bump, the blue tooth is too tall for the gap it has to enter.", at: "br", room: [0, 0, 0.66, 1], set: { splay: 0, pinch: 1, slice: 1, press: 1, mark: 1 }, frame: [-110, -692, 220, 209], tall: [-104, -700, 208, 236] },
    { say: "Take the front off the slider. Two walls bend each row outward. The teeth sit on the outside of the bend, so they fan apart like the pages of a bent book.", at: "l", set: { splay: 0.45, slice: 1, lid: 0, wall: 1 }, frame: [-165, -200, 330, 290], tall: [-150, -215, 300, 320] },
    { say: "Now a tooth fits into every gap, one from the left, then one from the right. Below, the rows run straight again and the gaps shut on the bumps.", at: "br", on: "mint", set: { S: 54, splay: 0.45, slice: 1, lid: 0, wall: 1 }, room: [0, 0, 0.6, 1], frame: [-86, -152, 172, 180], tall: [-72, -148, 144, 160] },
    { say: "Pull sideways, and every bump is caught in its hollow.", at: "r", on: "mint", size: "l", set: { S: 230, splay: 0.45, slice: 1, lid: 0, wall: 1, pull: 1 }, room: [0, 0, 1, 1], frame: [-64, -72, 180, 112], tall: [-82, -74, 164, 140] },
    { say: "On the way down, the blue wedge bends the rows again and the teeth let go. A gap opens only in a bend, and only the slider makes the bend.", at: "r", set: { S: -120, splay: 0.8, slice: 1, lid: 0, wedge: 1 }, frame: [-290, -134, 520, 490], tall: [-190, -170, 380, 480] },
  ],
  play: { say: "Try to pull the rows apart. Then drag the slider down and try again.", at: "l", set: { S: 20, splay: 0.4, slice: 1, lid: 0, wall: 1, wedge: 1 }, frame: [-230, -290, 470, 690], tall: [-190, -300, 380, 710] },
  handles: [{ key: "S", min: -238, max: 90, label: "Position of the slider", value: (s) => `${Math.max(1, Math.round((s.S + 283) / PITCH))} pairs of teeth are closed below the slider`, from: 8, at: (s) => [0, -s.S - 124] }],
  buttons: [{ name: "part", label: "Pull the rows apart", from: 8, lasts: 2.4, calm: 1.2, says: "The rows spread wide above the slider. Below it, every tooth holds" }],
  thumb: 0, strip: [2, 3, 4, 5],
  draw(g, s, { look, view, tall, since }) {
    const u = since?.part ?? 9, haul = smooth(part(u, 0, 0.45)) * (1 - smooth(part(u, 1.7, 2.4))), a = turns({ ...s, splay: s.splay + 0.26 * haul }), S = s.S, [x0, y0, x1, y1] = view, sides = [1, -1], END = 396, tug = Math.max(s.pull, haul) * 1.1;
    const seen = (p, m = 60) => p[0] > x0 - m && p[0] < x1 + m && p[1] > y0 - m && p[1] < y1 + m;
    const path = (k, side, step = 9) => range(Math.ceil((1800 + END) / step), (i) => { const p = off(-END - S + i * step, k, side, a); return [p[0] - side * tug, p[1] - S]; });
    // two woven tapes, each with a cord along its edge. The back of the slider lies behind them
    const tapes = sides.map((d) => [...path(-2, d), ...path(-W, d).reverse()]);
    cast(g, look, tapes, { by: [14, 18] });
    g.with({ at: [0, -S] }, () => { if (s.lid < 1) { cast(g, look, [SHELL], { by: [12, 15] }); g.poly(SHELL, { fill: g.linear([-90, -160], [90, 60], [[0, shade(look.steel, -0.22)], [1, shade(look.steel, -0.5)]]), stroke: look.edge, width: 1.6 }); } });
    if (s.lid < 1) g.with({ clip: SHELL.map(([x, y]) => [x, y - S]) }, () => cast(g, look, tapes, { by: [9, 12], on: "any" }));
    sides.forEach((d, i) => {
      g.poly(tapes[i], { fill: look.mint, stroke: look.edge, width: 1.5 });
      for (const k of [16, 24, 32, 40, 48, 56, 80, 88, 96]) g.line(path(-k, d), { stroke: shade(look.mint, -0.3), width: 0.8, alpha: 0.45 });
      g.line(path(-68, d), { stroke: look.plum, thick: 3.4, dash: [15, 8], cap: "round" }).line(path(-W + 5, d), { stroke: shade(look.mint, 0.5), thick: 2.4, alpha: 0.8 });
      g.line(path(-4, d), { stroke: look.edge, thick: 11.5 }).line(path(-4, d), { stroke: look.cream, thick: 9.5 }).line(path(-4, d), { stroke: shade(look.cream, -0.3), thick: 9.5, dash: [1.3, 5], alpha: 0.7 });
    });
    // the teeth
    const list = []; for (let i = -8; i < 47; i++) for (const d of sides) { const at = i * PITCH + (d < 0 ? PITCH / 2 : 0), m = off(at - S, 20, d, a); if (seen([m[0], m[1] - S])) list.push([at, d]); }
    const get = (shape) => list.map(([at, d]) => tooth(shape, at, S, d, a).map((p) => [p[0] - d * tug, p[1]])), b = look.brass;
    const whole = () => { const f = get(FACE); g.line(f, { stroke: "transparent" }); for (const p of f) g.poly(p, { fill: g.linear(p[5], p[0], [[0, shade(b, 0.5)], [0.35, b], [1, shade(b, -0.36)]]), stroke: look.edge, width: 1.3 }).line([add(p[4], [0, 0]), p[5]].map((q, i) => [lerp(p[i ? 5 : 4][0], p[i ? 0 : 1][0], 0.2), lerp(p[i ? 5 : 4][1], p[i ? 0 : 1][1], 0.2)]), { stroke: shade(b, 0.85), width: 1.4, alpha: 0.9 }); };
    if (s.slice > 0) { const f = get(NIB); cut(g, look, f, b, { gap: 5 }); }
    if (s.slice < 1) { const edge = lerp(y1 + 10, y0 - 10, s.slice); if (s.slice <= 0) whole(); else g.with({ clip: [[x0 - 9, y0 - 40], [x1 + 9, y0 - 40], [x1 + 9, edge], [x0 - 9, edge]] }, whole); }
    // the tooth that jams: its height with the bump, and the smaller gap it would have to enter
    if (s.mark > 0) {
      const near = range(24, (i) => i).reduce((b, i) => (Math.abs(off(i * PITCH + 18 - S, 0, -1, a)[1] - S + 588) < Math.abs(off(b * PITCH + 18 - S, 0, -1, a)[1] - S + 588) ? i : b), 0), left = near * PITCH, right = left + PITCH / 2;
      cut(g, look, tooth(NIB, right, S, -1, a), mix(b, look.blue, s.mark), { gap: 5 });
      const k = phase(s.mark, 0.7, 1), o = { stroke: look.plum, width: 3.2, head: 13, both: true, alpha: k }, thin = { stroke: look.plum, width: 1.6, alpha: k };
      if (k > 0) { g.arrow(...tooth([[11, -8.5], [11, 15]], right, S, -1, a), o); g.line([tooth([[5, 15], [28, 15]], right, S, -1, a)], thin); g.arrow(...tooth([[11, 8.5], [11, 27.5]], left, S, 1, a), o); }
    }
    // the stop that keeps the slider on
    { const st = [[-46, 318], [-46, 301], [6, 301], [6, 283], [46, 283], [46, 318], [40, 334], [-40, 334]]; cast(g, look, [st], { by: [7, 9], on: "any" }); g.poly(st, { fill: g.linear([0, 283], [0, 334], [[0, shade(b, 0.4)], [0.4, b], [1, shade(b, -0.4)]]), stroke: look.edge, width: 1.4 }); }
    // inside the slider: two walls and a wedge, sliced like the teeth
    if (s.lid < 1) g.with({ at: [0, -S] }, () => {
      const paint = (shape, on) => { const c = mix(mix(look.steel, look.blue, 0.3), look.blue, on), dark = shade(c, -0.2); cast(g, look, [shape], { by: [5, 7], on: "any" }); g.poly(shape, { fill: mix(c, look.cream, 0.1 * (1 - on)), stroke: look.edge, width: 1.6 }).hatch(shape, { stroke: mix(dark, look.cream, on * 0.75), gap: 6, width: 0.8, alpha: 0.55 }); };
      for (const d of sides) paint(WALL.map(([x, y]) => [x * d, y]), s.wall); paint(WEDGE, s.wedge);
    });
    g.with({ at: [0, -S] }, () => lid(g, look, s.lid, s.tab));
    // two fingers press the straight rows together
    if (s.press > 0) for (const d of sides) finger(g, look, { at: [-d * (76 + 420 * (1 - phase(s.press, 0.1, 0.9))), -590], rot: -90 * d, s: 0.92, cast: [9, 13], on: "any" });
    if (s.pull > 0) for (const d of sides) { const x = 40 + 2 * s.pull, y = tall ? -15 : -50, k = clamp(s.pull * 3 - 2); if (k > 0) g.arrow([-d * x, y], [-d * (x + 18), y], { stroke: mix(look.mint, look.plum, k), thick: 5, head: 13 }); }
    if (haul > 0) for (const d of sides) { const x = 42 + 14 * haul, y = clamp((64 - S + 290) / 2, 0, 236); g.arrow([-d * x, y], [-d * (x + 58), y], { stroke: mix(look.mint, look.plum, clamp(haul * 3)), thick: 15, head: 40 }); }
  },
  notes: {
    answer: "Two straight rows of zipper teeth cannot be pushed together. Each tooth has a bump on top, which makes it too tall for the gap it must enter. The slider bends both rows, so the teeth fan apart and slip between each other. Below the slider the rows are straight again, and each bump is trapped in a hollow.",
    meet: [["A zipper that splits open", "If the teeth part again below the slider, its walls have usually been bent apart by wear and no longer push the rows far enough together. A gentle squeeze with pliers can bring it back."], ["Rubber boots", "The name comes from a boot. In 1923 the B. F. Goodrich company sold galoshes that closed with one of these fasteners and called them Zippers."], ["Dresses and backpacks", "Many have no separate teeth at all. A long plastic coil is sewn along each edge, and every turn of the coil does the job of a tooth."], ["Your own jacket", "Look at the back of the slider. A small number, often a 5, gives the size. It is roughly the width of the closed teeth in millimeters."]],
    number: ["2.5 mm", "The distance from one tooth to the next in Gideon Sundback's zipper, patented in 1917. Earlier fasteners had teeth more than twice as far apart, and popped open."],
    wrong: ["The slider squeezes the teeth until they stick.", "Squeezing alone jams them. The slider bends the rows to let the teeth in, then lets the rows straighten. After that the shape of the teeth does the holding, and the slider can be anywhere."],
    about: { name: "Zipper", wiki: "https://en.wikipedia.org/wiki/Zipper" }, see: ["mechanics/wedge", "joinery/dovetail"],
  },
};
