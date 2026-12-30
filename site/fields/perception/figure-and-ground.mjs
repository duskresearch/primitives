// One line, two owners. The profile of a face is the turned side of a vase: both are drawn from the same list of points, and whichever is in front takes the edge along when it moves.
import { TAU, clamp, cubic, lerp, phase, range, smooth, through, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { aim, eye } from "./parts.mjs";

// ---- The shared edge, from hairline to collar: [distance from the middle, height on the page]. Each row bends to its last point.
const curve = (from, rows, n) => rows.reduce((out, [a, b, c, d, e, f]) => [...out, ...cubic(out.at(-1), [a, b], [c, d], [e, f], n).slice(1)], [from]);
const TOP = -180, FOOT = 215, BACK = FOOT - 17; // BACK: where the table meets the wall
const EDGE = curve([112, TOP], [
  [90, -172, 66, -152, 55, -124], [46, -104, 41, -84, 41.5, -65], [42, -55, 47, -49, 49, -38], // forehead, brow, bridge
  [48, -22, 36, -2, 23, 14], [18, 20, 15, 24, 15.5, 29.5], [16, 35, 21, 38.5, 27, 40], [32, 41, 36, 42.5, 36.5, 45.5], // nose
  [36.5, 50, 33, 53.5, 28.5, 57], [26, 60, 27, 64.5, 34, 67.5], [29.5, 69, 26.5, 73.5, 29, 79], [31.5, 83.5, 38, 85.5, 38.5, 91], // lips
  [38.5, 97, 32, 100, 31, 108.5], [30.5, 118, 36, 126, 48, 129], [64, 132.5, 82, 137, 89, 150], [95, 164, 97, 190, 97, FOOT], // chin, throat
], 9);
const HEAD = curve(EDGE.at(-1), [[97, 232, 94, 246, 80, 257], [73, 262, 69, 266, 68, 273], [100, 298, 170, 308, 236, 290], [290, 276, 338, 262, 372, 240], [394, 226, 394, 206, 380, 186], [362, 160, 334, 146, 306, 131], [286, 118, 275, 92, 275, 62], [275, 30, 298, -10, 306, -50], [316, -110, 298, -162, 250, -188], [205, -208, 150, -201, 112, TOP]], 10).slice(1);
const VASE = [...EDGE.map(([d, y]) => [-d, y]), ...[...EDGE].reverse()], moved = (pts, x, y = 0) => pts.map((p) => [p[0] + x, p[1] + y]);
// ---- The lids of an eye seen from the side: back corner first
const LX = [-103, -91, -76, -57], UP = [-19, -32, -38.5, -37], LOW = [-19, -12.5, -9, -9.5];
const lid = (open) => LX.map((x, i) => [x, lerp(LOW[i], UP[i], open)]);

/** A soft shadow of a shape, blur in world units. The shape itself is painted far off the page and only its shadow lands here. */
function cast(g, pts, color, a, blur) {
  const c = g.ctx, k = c.getTransform ? Math.abs(c.getTransform().a) || 1 : 1; if (a <= 0.003) return;
  c.save(); c.shadowColor = alpha(color, a); c.shadowBlur = blur * k; c.shadowOffsetX = 6000 * k; c.shadowOffsetY = 0; c.fillStyle = color; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x - 6000, y) : c.moveTo(x - 6000, y))); c.closePath(); c.fill(); c.restore();
}
/** The vase as a solid turned on a wheel, lit by a lamp that swings from straight ahead (no shading at all) to the upper left. */
const ROWS = EDGE.filter((_, i) => i % 3 === 0 || i === EDGE.length - 1).map(([d, y], i, a) => { const p = a[Math.max(0, i - 1)], q = a[Math.min(a.length - 1, i + 1)]; return [d, y, clamp((q[0] - p[0]) / Math.max(1.5, q[1] - p[1]), -2.4, 2.4)]; });
function vase(g, look, x, lit) {
  const n = 120, l = [lerp(0, -0.66, lit), lerp(0, -0.4, lit), lerp(1, 0.64, lit)], c = Math.hypot(...l), L = l.map((v) => v / c), hl = Math.hypot(L[0], L[1], L[2] + 1), h = [L[0] / hl, L[1] / hl, (L[2] + 1) / hl], deep = mix(look.enamel, look.shadow, 0.74), half = mix(look.enamel, look.shadow, 0.24), white = shade(look.enamel, 0.75);
  if (lit <= 0) return g.poly(moved(VASE, x), { fill: look.ground });
  const mixed = new Map(), paint = (t, s) => { const i = Math.round(t * 240), j = Math.round(s * 24), key = i * 100 + j; if (!mixed.has(key)) { const u = i / 240, body = u < 0.5 ? mix(deep, half, u / 0.5) : mix(half, look.enamel, clamp((u - 0.5) / 0.4)); mixed.set(key, mix(look.ground, mix(body, white, (0.85 * j) / 24), lit)); } return mixed.get(key); };
  const tone = (a, m) => { const k = Math.hypot(1, m), N = [Math.sin(a) / k, -m / k, Math.cos(a) / k], t = clamp(N[0] * L[0] + N[1] * L[1] + N[2] * L[2]) * 0.94 + 0.1 * Math.max(0, N[0]) ** 3, s = Math.max(0, N[0] * h[0] + N[1] * h[1] + N[2] * h[2]) ** 46; return paint(clamp(t), s); };
  for (let i = 0; i < n; i++) { // each strip runs on under the next one, so no seam shows
    const a = ((i + 0.5) / n - 0.5) * Math.PI, k = Math.sin((i / n - 0.5) * Math.PI), e = Math.sin((Math.min(1, (i + 2) / n) - 0.5) * Math.PI);
    g.poly([...EDGE.map(([d, y]) => [x + d * k, y]), ...[...EDGE].reverse().map(([d, y]) => [x + d * e, y])], { fill: g.linear([0, TOP], [0, FOOT], ROWS.map(([, y, m]) => [(y - TOP) / (FOOT - TOP), tone(a, m)])) });
  }
  const at = (y) => { const i = EDGE.findIndex((p) => p[1] >= y), [a, b] = [EDGE[i - 1], EDGE[i]]; return lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])); };
  for (const [y0, y1] of [[-171, -165.5], [-162.6, -161.2], [186, 187.4], [191, 200]]) { const w = at((y0 + y1) / 2); g.poly([[x - at(y0), y0], [x + at(y0), y0], [x + at(y1), y1], [x - at(y1), y1]], { fill: g.linear([x - w, 0], [x + w, 0], [[0, shade(look.petrol, -0.1)], [0.2, shade(look.petrol, 0.35)], [0.5, look.petrol], [1, shade(look.petrol, -0.55)]]), alpha: lit }); }
  return g;
}

export default {
  ask: "A vase, or two faces. Why is it hard to see both at once?",
  opening: { lit: 0, away: 0, bust: 0, apart: 0, wake: 0, edge: 0, gap: 0, lid: 0 },
  frame: [-150, -186, 300, 410], tall: [-128, -215, 256, 450],
  title: { set: {}, frame: [-130, -172, 260, 372], tall: [-122, -238, 244, 440], at: "l", flood: "jet", room: [0.32, 0, 1, 1] },
  beats: [
    { say: "Light the pale shape from one side, and it is a vase.", set: { lit: 1 }, frame: [-200, -232, 420, 520], tall: [-165, -245, 330, 530], at: "r", flood: "jet" },
    { say: "Give the dark shapes eyes, and the vase turns into the gap between two faces.", size: "l", set: { bust: 1, wake: 1 }, frame: [-405, -278, 810, 610], tall: [-212, -228, 424, 580], at: "tc" },
    { say: "Both pictures share one edge. Where the face pushes out a nose, the vase pinches in to a waist.", set: { edge: 1 }, frame: [-100, -34, 200, 168], tall: [-68, -36, 136, 184], at: "l", flood: "jet" },
    { say: "Let the vase have the edge, and slide the vase aside. The edge goes with it. The faces are gone, and the wall runs on behind.", set: { lit: 1, away: 1, edge: 1 }, frame: [-120, -200, 470, 450], tall: [-102, -225, 330, 480], at: "l", flood: "jet" },
    { say: "Let the faces have it, and pull them apart. The edge goes with them, and the vase is gone. It was only the space between.", set: { bust: 1, apart: 1, wake: 1, edge: 1 }, frame: [-420, -222, 840, 440], tall: [-205, -262, 410, 580], at: "tc" },
    { say: "An edge belongs to whatever is in front. There is one edge here, so only one side can have it. The brain gives it to the vase or to the faces, and turns the other into background.", set: { edge: 1 }, frame: [-128, -150, 256, 330], tall: [-122, -216, 244, 430], at: "r", flood: "jet" },
  ],
  play: { say: "Pull the nose and lower the eyelid until the vase comes back. Then try to see the vase and the faces at once.", set: { gap: 26, lid: 1, edge: 0 }, frame: [-170, -192, 340, 420], tall: [-160, -215, 320, 460], at: "l", flood: "jet" },
  handles: [
    { key: "gap", min: -15.5, max: 78, label: "How far the faces are pulled apart", value: (s) => (s.gap < -14.5 ? "The noses touch, and the pale shape is cut in two at the waist" : `At the noses, the pale shape is ${Math.round((100 * (15.5 + s.gap)) / (112 + s.gap))} percent as wide as at the top`), from: 7, at: (s) => [-23 - s.gap, 26] },
    { key: "lid", min: 0, max: 1, label: "How wide the eyes are open", value: (s) => (s.lid < 0.03 ? "The eyes are shut, and the dark shapes are plain black again" : `The eyes are ${Math.round(100 * s.lid)} percent open, which makes the dark shapes look like faces`), from: 7, at: (s) => [76 + s.gap, lerp(LOW[2], UP[2], s.lid) - 3] },
  ],
  draw(g, s, env) {
    const { look } = env, jet = look.jet, lit = phase(s.lit, 0.6, 1), away = phase(s.away, 0.6, 1), bust = phase(s.bust, 0.4, 0.92), a = phase(s.apart, 0.42, 1) * (env.tall ? 92 : 205) + s.gap, open = Math.max(phase(s.wake, 0.68, 1), s.lid), far = 1500, pen = Math.min(2.4, 5.5 * g.px);
    const x = away * (env.tall ? 126 : 250), line = (sx) => { const pts = upto(EDGE, s.edge).map(([d, y]) => [sx * (d + a) + x, y]); g.line(pts, { stroke: shade(look.iris, -0.5), thick: pen * 1.45 }).line(pts, { stroke: look.iris, thick: pen }); };
    if (lit > 0 || away > 0) {
      // ---- a solid vase on a table, before a wall
      g.flood(jet).flood(g.radial([-190, -150], 620, [[0, alpha(shade(jet, 0.34), lit)], [1, alpha(jet, 0)]]));
      g.with({ clip: [[-far, -far], [far, -far], [far, BACK], [-far, BACK]] }, () => cast(g, moved(VASE, x + 58, 16), look.edge, 0.85 * lit, 17));
      g.rect(-far, BACK, 2 * far, far, { fill: g.linear([0, BACK], [0, BACK + 170], [[0, shade(jet, 0.22)], [1, shade(jet, -0.1)]]), alpha: lit }).line([[-far, BACK], [far, BACK]], { stroke: shade(jet, 0.42), width: 1.2, alpha: lit });
      g.shadow([x + 56, FOOT - 1], 176, 13, 0.95 * lit).shadow([x + 4, FOOT + 1], 106, 6, 0.9 * lit);
      vase(g, look, x, lit);
    } else {
      // ---- two heads cut from black paper, and four sheets of the same paper that close the rest of the page
      const cut = [...EDGE, ...HEAD].map(([d, y]) => [d + a, y]), back = (k) => bust * k;
      g.flood(look.ground);
      for (const sx of [-1, 1]) {
        const q = cut.map(([d, y]) => [sx * d, y]), bun = [sx * (322 + a), -92];
        if (bust > 0) range(3, (k) => { const m = 3 + 3 * k; g.poly(moved(q, m * 0.8, m), { fill: look.shadow, alpha: 0.12 * bust }); if (sx < 0) g.circle([bun[0] + m * 0.8, bun[1] + m], 39, { fill: look.shadow, alpha: 0.12 * bust }); });
        g.poly(q, { fill: jet, stroke: jet, width: 0.8 }); if (sx < 0) g.circle(bun, 39, { fill: jet });
        if (open > 0.004) {
          const o = (pts) => through(pts, 24).map(([px, y]) => [-sx * px + sx * a, y]), top = o(lid(open)), low = o(lid(0)), c = [sx * (80 + a), -23];
          g.with({ clip: [...top, ...[...low].reverse()] }, () => { eye(g, look, c, 21, { pose: aim(-sx * 0.68, 0.02), pupil: 0.5 }); g.line(moved(top, 0, 2.2), { stroke: look.shadow, thick: 5, alpha: 0.35 }); });
          g.line(top, { stroke: shade(jet, 0.5), width: 1.3, alpha: clamp(open * 6) });
        }
      }
      g.rect(-far, TOP - far - back(620), 2 * far, far, { fill: jet }).rect(-far, FOOT + back(620), 2 * far, far, { fill: jet });
      const w = 165 + a + phase(bust, 0, 0.85) * 760; g.rect(-w - far, -far, far, 2 * far, { fill: jet }).rect(w, -far, far, 2 * far, { fill: jet });
    }
    if (s.edge > 0.002) { line(-1); line(1); const k = phase(s.edge, 0.5, 1) * (1 - Math.max(away, lit, bust)) * phase(130 / (env.view[3] - env.view[1]), 0.4, 0.62); if (k > 0) g.label("nose", [-34, 29], { anchor: "end", color: look.enamel, size: 21, serif: true, italic: true, alpha: k }).label("waist", [0, 29], { anchor: "middle", color: look.ink, size: 21, serif: true, italic: true, alpha: k }); }
  },
  notes: {
    answer: "Because the vase and the faces share one edge. In the world an edge belongs to the thing in front, and whatever is behind carries on out of sight. The brain sorts pictures the same way. It gives the edge to one side, and the other side becomes background with no shape of its own. The two are called figure and ground.",
    meet: [
      ["A royal vase", "For Queen Elizabeth's Silver Jubilee in 1977, a porcelain maker sold a vase whose sides are the profiles of the Queen and Prince Philip."],
      ["The FedEx logo", "The white space between the E and the x is an arrow. Many people miss it until somebody points it out."],
      ["Nerve cells", "In one part of a monkey's visual brain, about half of the cells tested care which side an edge belongs to. Swap the sides and they answer less."],
    ],
    number: ["1915", "The year Edgar Rubin, a Danish psychologist, described the vase and the faces."],
    about: { name: "Figure and ground", wiki: "https://en.wikipedia.org/wiki/Figure%E2%80%93ground_(perception)" }, see: ["photography/negative-space", "cells/camouflage", "perception/kanizsa-triangle", "perception/necker-cube"],
  },
};
