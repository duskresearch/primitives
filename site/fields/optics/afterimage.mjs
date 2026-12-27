// The reader's own eye is the instrument. A blue goldfish holds still in a bowl, then leaves, and the eye fills in a yellow one.
// The dot on the fish is the middle of the drawing, 0,0, and it never moves on the page. The back of the eye is a carpet of cells around BACK.
import { TAU, add, arc, clamp, hash, lerp, mod, phase, polar, range, smooth, spread, through, unit, perp, sub } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { coneColor, eye, eyeAt, light } from "./parts.mjs";

const FISH = { blue: "#2357ca", red: "#d63a2c", green: "#1f9a4c" }; // plain, strong colors: the subject itself
const STARE = 20, WAIT = 45;

// ---- What a color does to the three kinds of cell, and what is left once they have turned their answer down.
const KINDS = ["L", "M", "S"], linear = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const CATCH = [[0.3139, 0.6395, 0.0466], [0.1554, 0.7579, 0.0867], [0.0178, 0.1094, 0.8726]], BACKWARD = [[5.472, -4.642, 0.17], [-1.125, 2.293, -0.168], [0.03, -0.193, 1.163]];
const times = (M, v) => M.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), caught = (hex) => times(CATCH, linear(hex));
const hexOf = (rgb) => "#" + rgb.map((v) => Math.round(255 * clamp(v <= 0.0031308 ? v * 12.92 : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055)).toString(16).padStart(2, "0")).join("");
const TIRE = 2.2, answer = (now, stared, tired) => now.map((v, i) => v / (1 + TIRE * tired * stared[i])); // the busier a cell has been, the more it turns itself down

// ---- The fish, nose to the left. Every fin is an outline that starts and ends on a root, with rays fanning out from the root.
const BODY = through([[-98, 7], [-84, -20], [-54, -46], [-8, -59], [40, -48], [76, -20], [94, -4], [94, 15], [72, 33], [34, 54], [-12, 61], [-58, 48], [-86, 26]], 7, true);
const FINS = [
  { root: [[-44, -48], [4, -56], [54, -36]], edge: [[-44, -48], [-41, -76], [-20, -102], [14, -111], [42, -98], [62, -78], [88, -64], [74, -46], [54, -36]], n: 13, sway: 0.25 },
  { root: [[86, -9], [93, 3]], edge: [[86, -9], [112, -36], [148, -76], [194, -102], [244, -106], [240, -78], [222, -46], [202, -16], [176, 4], [132, 5], [93, 3]], n: 15, sway: 1 },
  { root: [[93, 3], [86, 19]], edge: [[93, 3], [132, 5], [176, 4], [210, 26], [236, 60], [250, 100], [212, 112], [170, 102], [136, 72], [108, 40], [86, 19]], n: 15, sway: 1 },
  { root: [[34, 54], [66, 37]], edge: [[34, 54], [37, 78], [54, 100], [78, 112], [88, 92], [82, 62], [66, 37]], n: 7, sway: 0.4 },
  { root: [[-30, 57], [0, 60]], edge: [[-30, 57], [-35, 82], [-24, 108], [-4, 121], [9, 106], [12, 82], [0, 60]], n: 7, sway: 0.4 },
  { root: [[-53, 17], [-52, 34]], edge: [[-53, 17], [-34, 15], [-12, 26], [1, 45], [-9, 57], [-31, 55], [-46, 44], [-52, 34]], n: 7, sway: 0.5, front: true },
].map((f) => ({ ...f, root: through(f.root, 12), edge: through(f.edge, 8) }));
const at = (l, k) => l[Math.round(k * (l.length - 1))];
function fin(f, sway, t) {
  const move = ([x, y]) => { const far = clamp((x - 60) / 180) * f.sway + (f.sway < 1 ? f.sway * 0.25 : 0), w = Math.sin(t * 2.1 - x * 0.016) * sway * far; return [x - Math.abs(w) * 8, y + w * 26]; };
  const rays = range(f.n, (i) => { const k = (i + 1) / (f.n + 1), a = at(f.root, k), b = at(f.edge, lerp(0.1, 0.9, k)), n = perp(sub(b, a)); return range(9, (j) => move(add(add(a, sub(b, a), j / 8), n, 0.14 * Math.sin((j / 8) * Math.PI) * (0.5 - k)))); });
  return { rays, shape: [...f.edge, ...[...f.root].reverse()].map(move) };
}
const SCALES = range(13, (j) => range(18, (i) => [-56 + i * 11 + (j % 2) * 5.5, -58 + j * 9.4])).flat().filter((q) => Math.hypot(q[0] + 92, q[1] - 2) > 41).map((q) => arc(q, 7.4, -1.15, 1.15, 6));
function goldfish(g, look, { color, sway = 0, t = 0, alpha: a = 1 }) {
  const dark = mix(shade(color, -0.5), look.edge, 0.3), line = mix(shade(color, -0.6), look.edge, 0.55), draw = (f) => { const F = fin(f, sway, t); g.poly(F.shape, { fill: f.front ? shade(color, -0.12) : shade(color, 0.1), stroke: line, width: 1.2 }).line(F.rays, { stroke: dark, width: 1, alpha: 0.6 }); };
  g.with({ alpha: a }, () => {
    FINS.filter((f) => !f.front).forEach(draw);
    g.poly(BODY, { fill: g.linear([0, -62], [0, 64], [[0, shade(color, -0.2)], [0.45, color], [1, shade(color, 0.2)]]), stroke: line, width: 1.4 });
    g.with({ clip: BODY }, () => g.line(SCALES, { stroke: dark, width: 1, alpha: 0.42 }));
    g.line(arc([-92, 2], 42, -0.82, 0.86, 16), { stroke: line, width: 1.3, alpha: 0.75 }).line([[-97, 8], [-89, 11], [-84, 10]], { stroke: line, width: 1.3 });
    g.circle([-72, -11], 8.6, { fill: shade(color, 0.62), stroke: line, width: 1.2 }).circle([-73, -11], 5, { fill: look.edge }).circle([-75, -13], 1.6, { fill: look.ink });
    draw(FINS[5]);
  });
}

// ---- The bowl.
const MID = [70, 6], R = 226, TOP = -180, BASE = 206, WATER = -148, half = (y) => Math.sqrt(R * R - y * y), side = (y0, y1, s) => range(41, (i) => { const y = lerp(y0, y1, i / 40); return [MID[0] + s * half(y), MID[1] + y]; });
const oval = (y, rx, ry, a = 0, b = TAU) => range(49, (i) => { const k = lerp(a, b, i / 48); return [MID[0] + rx * Math.cos(k), MID[1] + y + ry * Math.sin(k)]; });
const PEBBLES = range(58, (i) => { const k = hash(i, 4), y = 200 - 30 * k * k - 6, w = half(y) - 14; return { p: [MID[0] + spread(i, 5) * w, MID[1] + y - 6 * hash(i, 9)], r: lerp(8, 14, hash(i, 6)), turn: spread(i, 7) * 0.5, c: Math.floor(hash(i, 8) * 4) }; }).sort((a, b) => a.p[1] - b.p[1]);
function bowl(g, look, { color, there, sway, t, ring, closed }) {
  const line = mix(look.iron, look.edge, 0.62), water = mix(look.silver, look.glass, 0.2), floor = MID[1] + BASE;
  g.shadow([MID[0] + 66, floor + 4], 250, 30, 0.3).shadow([MID[0] + 6, floor + 2], 120, 13, 0.42);
  g.ellipse([MID[0] + 96, floor + 7], 74, 6, { fill: g.radial([MID[0] + 96, floor + 7], 74, [[0, alpha(look.ink, 0.5)], [0.5, alpha(look.ink, 0.22)], [1, alpha(look.ink, 0)]]) });
  const L = side(TOP, BASE, -1), F = side(BASE, TOP, 1), shell = [...L, ...F], wet = [...side(WATER, BASE, -1), ...side(BASE, WATER, 1)];
  g.poly(shell, { fill: alpha(look.ink, 0.3) }).poly(oval(TOP, half(TOP), 17), { fill: alpha(look.iron, 0.18) });
  g.poly(wet, { fill: water }).poly(wet, { fill: g.radial(MID, R, [[0, alpha(look.iron, 0)], [0.8, alpha(look.iron, 0)], [0.94, alpha(look.iron, 0.2)], [1, alpha(look.iron, 0.5)]]) });
  const lap = Math.sin(t * 1.3) * 1.6 * sway; g.poly(oval(WATER, half(WATER) - 1, 21 + lap), { fill: mix(water, look.ink, 0.55), stroke: mix(line, water, 0.4), width: 1.1 });
  g.with({ clip: wet }, () => PEBBLES.forEach((q) => { const c = [look.bone, mix(look.silver, look.iron, 0.4), mix(look.bone, look.brass, 0.35), mix(look.silver, look.iron, 0.75)][q.c]; g.ellipse(q.p, q.r, q.r * 0.68, { fill: g.linear([q.p[0], q.p[1] - q.r * 0.7], [q.p[0], q.p[1] + q.r * 0.7], [[0, shade(c, 0.24)], [1, shade(c, -0.34)]]), stroke: line, width: 1 }, q.turn); }));
  if (there > 0) goldfish(g, look, { color, sway, t, alpha: there });
  // the front of the glass
  g.line(oval(WATER, half(WATER) - 1, 21 + lap, 0, Math.PI), { stroke: look.ink, width: 1.6, alpha: 0.8 });
  g.line(shell, { stroke: line, width: 1.7 }).line(side(TOP + 14, BASE - 6, 1).map((p) => add(p, unit(sub(MID, p)), 6)), { stroke: look.ink, thick: 2.4, alpha: 0.55 });
  const lip = half(TOP) + 5, rim = [MID[0], MID[1] + TOP - 3]; g.ellipse(rim, lip, 18, { stroke: line, thick: 9 }).ellipse(rim, lip, 18, { stroke: mix(look.silver, look.glass, 0.3), thick: 6.4 }).line(oval(TOP - 4.2, lip, 18, Math.PI * 0.62, Math.PI * 1.02), { stroke: look.ink, thick: 2 });
  const shine = (a, b, w) => g.poly([...arc(MID, R - 15, a, b, 24), ...range(25, (i) => polar(R - 15 - w * Math.sin((i / 24) * Math.PI) ** 0.7, lerp(b, a, i / 24), MID))], { fill: look.ink, alpha: 0.85 }); shine(3.42, 3.98, 15); shine(3.22, 3.34, 9);
  // the spot to stare at, and the ring that counts twenty seconds
  g.circle([0, 0], 8.6, { fill: look.edge }).circle([0, 0], 6, { fill: look.ink });
  if (ring > 0) g.circle([0, 0], 17, { stroke: look.ink, thick: 2, alpha: 0.4 * ring }).arc([0, 0], 17, -TAU / 4, -TAU / 4 + TAU * Math.max(closed, 0.001), { stroke: look.ink, thick: 4, alpha: ring });
}

// ---- The back of the eye. Its picture is the fish turned upside down.
// On a phone the eye looks up at the page, so the light runs down the screen.
const EYES = [eyeAt({ at: [860, 0], dir: Math.PI, k: 1.9, sees: 609, nerve: -1 }), eyeAt({ at: [0, 560], dir: -Math.PI / 2, k: 1.6, sees: 349, nerve: -1 })], [WIDE, TALL] = EYES.map((e) => e.fovea);
const within = (p, shape) => { let odd = false; for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) { const a = shape[i], b = shape[j]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd; } return odd; };
const SHAPES = [BODY, ...FINS.map((f) => fin(f, 0, 0).shape)], GAP = 9, oneWay = (l) => (l.reduce((a, p, i) => { const q = l[(i + 1) % l.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? l : [...l].reverse()), FLIP = SHAPES.map((l) => oneWay(l.map(([x, y]) => [-x, -y])));
const CELLS = range(125, (j) => range(112, (i) => { const n = j * 112 + i, row = j - 62, q = i - 56, x = (q + (mod(row, 2) ? 0.5 : 0)) * GAP + spread(n, 1) * 0.8, y = row * GAP * 0.866 + spread(n, 2) * 0.8; return { x, y, n, kind: hash(n, 3) < 0.2 ? Math.floor(hash(n, 4) * 3) : mod(q - Math.floor(row / 2) - row, 3), fish: Math.abs(x) < 260 && Math.abs(y) < 130 && Math.hypot(x, y) > 9 && SHAPES.some((s) => within([-x, -y], s)) }; })).flat();
function carpet(g, s, env) {
  const { look, view, tall, t, px } = env, BACK = tall ? TALL : WIDE, [x0, y0, x1, y1] = view.map((v, i) => v - BACK[i % 2]), W = x1 - x0, H = y1 - y0, late = smooth(clamp(s.cells * 2 - 1)), goal = tall ? [x0 + W / 2, y0 + H * 0.37] : [x0 + W * lerp(0.3, 0.715, s.aside), y0 + H / 2], far = lerp(270, tall ? H * 0.37 : W * lerp(0.35, 0.365, s.aside), late); // a round window on the back wall
  // the wall is seen from the side at first, a line where the light lands, and swings around to face us
  const swing = Math.max(0.014, Math.sin(smooth(clamp(s.cells / 0.94)) * Math.PI * 0.5)), high = lerp(0.39, 1, smooth(clamp(s.cells / 0.86))), size2 = tall ? [high, swing] : [swing, high], c = goal.map((v, i) => (v * late) / size2[i]), [X0, Y0, X1, Y1] = [x0 / size2[0], y0 / size2[1], x1 / size2[0], y1 / size2[1]];
  const paper = caught(look.silver), fish = caught(FISH.blue), now = paper.map((v, i) => lerp(v, fish[i], s.fish)), out = [answer(paper, paper, s.tired), answer(now, fish, s.tired)];
  const wash = (rgb) => hexOf(rgb.map((v) => v * 0.2)), told = (a) => hexOf(times(BACKWARD, a).map((v) => v * 1.35)), seen = [mix(wash(linear(look.silver)), told(out[0]), s.told), mix(wash(linear(look.silver).map((v, i) => lerp(v, linear(FISH.blue)[i], s.fish))), told(out[1]), s.told)];
  g.with({ at: BACK, scale: size2 }, () => {
    g.circle(c, far, { fill: seen[0] }); g.with({ clip: range(80, (i) => polar(far, (i / 80) * TAU, c)) }, () => { g.poly(FLIP, { fill: seen[1] }); g.circle([0, 0], 9, { fill: seen[0] }); });
    const near = GAP / px > 34, shine = 0.55 * smooth(clamp((GAP / px - 40) / 30)), r = GAP * 0.44;
    const hues = KINDS.map((k) => coneColor(look, k)), glows = [], rims = [], dots = {}; // from far away, all dots of one shade are drawn in a single stroke
    g.with({ clip: range(80, (i) => polar(far, (i / 80) * TAU, c)) }, () => { for (const q of CELLS) {
      if (q.x < X0 - r || q.x > X1 + r || q.y < Y0 - r || q.y > Y1 + r || Math.hypot(q.x - c[0], q.y - c[1]) > far + r) continue;
      const k = clamp((out[q.fish ? 1 : 0][q.kind] / 0.66) * (1 + 0.05 * Math.sin(t * 5 + hash(q.n, 6) * TAU))), hue = hues[q.kind], p = [q.x, q.y], b = seen[q.fish ? 1 : 0], glow = (glows[q.kind * 40 + Math.round(k * 39)] ??= mix(mix(hue, look.edge, 0.72), mix(hue, look.ink, 0.12), Math.round(k * 39) / 39)), size = r * lerp(0.42, 0.84, k);
      if (!near) { const tiny = [p, [q.x + 0.01, q.y]]; rims.push(tiny); (dots[glow] ??= { size, at: [] }).at.push(tiny); continue; }
      g.circle(p, r, { fill: look.edge, stroke: mix(b, look.ink, 0.34), width: 1.6 }).circle(p, r * 0.84, { stroke: mix(hue, look.edge, 0.55), width: 1 });
      if (k > 0.35 && shine > 0) g.glow(p, r * lerp(1, 1.9, k), hue, shine * (k - 0.35));
      g.circle(p, size, { fill: g.radial(p, size, [[0, mix(glow, look.ink, 0.42 * k)], [0.55, glow], [1, shade(glow, -0.22)]], [q.x - size * 0.25, q.y - size * 0.3]) });
    }
    if (rims.length) { g.line(rims, { stroke: look.edge, thick: r * 2, cap: "round" }); for (const k in dots) g.line(dots[k].at, { stroke: k, thick: dots[k].size * 2, cap: "round" }); } });
    if (s.told > 0) g.circle(c, far, { fill: told(out[0]), alpha: 0.42 * s.told }).with({ clip: range(80, (i) => polar(far, (i / 80) * TAU, c)) }, () => g.poly(FLIP, { fill: told(out[1]), alpha: 0.78 * s.told })); // from far enough away the dots run together
    g.circle(c, far * 1.034, { fill: g.radial(c, far, [[0, alpha(look.ground, 0)], [0.8, alpha(look.ground, 0)], [1, look.ground]]) });
  });
}

/** The page swings aside, and the eye that is reading it comes into view. */
function reading(g, s, env) {
  const { look, t, tall } = env, E = EYES[tall ? 1 : 0], k = smooth(s.eye), w = space(g, tall ? { yaw: 8 * k, pitch: 56 * k } : { yaw: 57 * k, pitch: 9 * k }), more = 1600 * (1 - k) ** 2, page = [-190 - more, -236 - more, 330 + more, 262 + more], p = (x, y) => w.p([x, 0, -y]);
  const sheet = [[page[0], page[1]], [page[2], page[1]], [page[2], page[3]], [page[0], page[3]]], near = smooth(k * 2 - 1);
  eye(g, look, E, { part: "back", alpha: near });
  if (!tall) g.shadow(p(70, 290), 190, 16, 0.6 * k);
  const behind = sub(w.p([0, 11, 0]), w.p([0, 0, 0]));
  g.poly(sheet.map(([x, y]) => add(p(x, y), behind)), { fill: shade(look.silver, -0.5), stroke: look.edge, width: 1 }).poly(sheet.map(([x, y]) => p(x, y)), { fill: look.silver, stroke: look.edge, width: 1 });
  w.decal([0, 0, 0], [1, 0, 0], [0, 0, -1], () => bowl(g, look, { color: FISH.blue, there: phase(s.fish, 0.3, 0.7), sway: 0, t, ring: 0, closed: 0 })); w.done();
  g.with({ alpha: near }, () => {
    const ends = (tall ? [p(-98, 7), p(244, -104)] : [p(14, -111), p(-4, 121)]).map((q) => E.look(q, 7)); for (const b of ends) light(g, look, b, { color: FISH.blue, strength: 1.5, lines: 0.5 });
    const a = ends.map((b) => { const q = b[3].at(-1), v = Math.atan2(q[1] - E.at[1], q[0] - E.at[0]); return v < -Math.PI / 2 ? v + TAU : v; }); g.line(arc(E.at, 10.7 * E.U - 3, a[0], a[1], 20), { stroke: mix(FISH.blue, look.ink, 0.35), thick: 7 });
    eye(g, look, E, { part: "front" });
  });
}

const STAY = { frame: [-172, -215, 484, 440], tall: [-124, -292, 392, 560], room: [0.4, 0.02, 0.985, 1], tallRoom: [0, 0.06, 1, 0.8] }, CELLS_AT = (w, t) => ({ frame: [WIDE[0] + w[0], WIDE[1] + w[1], w[2], w[3]], tall: [TALL[0] + t[0], TALL[1] + t[1], t[2], t[3]] });
const ALL = CELLS_AT([-292, -190, 440, 380], [-262, -210, 380, 440]), CLOSE = CELLS_AT([-10, 18, 104, 90], [6, 14, 62, 90]);
const REST = { fish: 1, sway: 0, ring: 0, eye: 0, cells: 0, tired: 0, told: 0, aside: 0 };
export default {
  ask: "Why do you see a color that is not there after you stare at something?",
  live: true, still: 0,
  opening: REST,
  frame: STAY.frame, tall: STAY.tall,
  title: { set: { sway: 1 }, ...STAY, flood: "silver" },
  beats: [
    { say: "Stare at the white dot for twenty seconds, while the ring around it closes. Then, still staring, scroll until the fish is gone.", at: "l", flood: "silver", set: { ring: 1 }, ...STAY },
    { say: "The yellow fish you saw was never on the page.", size: "l", at: "l", flood: "silver", set: { fish: 0 }, ...STAY },
    { say: "Your eye made it. (If you missed it, scroll back and stare a little longer.) Light from the blue fish crosses over inside the eye and lands upside down at the back.", at: "bl", set: { eye: 1 }, frame: [-150, -306, 1290, 640], tall: [-215, -190, 570, 960] },
    { say: "The back of the eye is a carpet of color cells. There are three kinds, called red, green and blue, and each catches a wide stretch of the rainbow. The stronger a cell answers, the brighter it is drawn here.", at: "r", set: { eye: 1, cells: 1 }, ...ALL },
    { say: "Go closer, to the edge of the fish. Its blue light keeps the blue kind busy. The red and green kinds next to them have almost nothing to do.", at: "r", set: { eye: 1, cells: 1 }, ...CLOSE },
    { say: "Keep staring, and the signal from every busy cell is turned down. The red and green cells inside the fish stay fresh.", at: "r", set: { eye: 1, cells: 1, tired: 1 }, ...CLOSE },
    { say: "Now the fish leaves, and the same pale light lands on every cell. The fresh red and green ones answer strongest.", at: "r", set: { eye: 1, cells: 1, tired: 1, fish: 0 }, ...CLOSE },
    { say: "Red and green light together look yellow. So your eye reports a yellow fish where there is only an empty bowl, until the tired cells recover.", at: "l", set: { eye: 1, cells: 1, tired: 1, fish: 0, told: 1, aside: 1 }, ...ALL },
  ],
  play: { say: "One of these fish leaves a pink ghost. Stare at the dot until each fish goes, and find out which.", at: "l", buttons: "left", flood: "silver", set: { ...REST }, ...STAY },
  buttons: Object.keys(FISH).map((name) => ({ name, label: `${name[0].toUpperCase()}${name.slice(1)} fish`, from: 9, lasts: WAIT, says: `A ${name} fish swims in, stays a while and goes. An eye that kept still then sees a ${{ blue: "yellow", red: "blue-green", green: "pink" }[name]} fish in its place` })),
  thumb: 0, strip: [1, 5, 7, 8],
  draw(g, s, env) {
    const { look, since, t } = env, dark = smooth(clamp(s.cells * 2.6 - 1.4));
    if (dark < 1) {
      if (s.eye > 0.001) { g.flood(look.ground); reading(g, s, env); }
      else {
        const last = Object.keys(FISH).reduce((a, b) => (since[b] < since[a] ? b : a)), gone = since[last], run = Number.isFinite(gone);
        g.flood(look.silver); bowl(g, look, { color: FISH[run ? last : "blue"], there: run ? 1 - phase(gone, STARE, STARE + 0.25) : phase(s.fish, 0.3, 0.7), sway: run ? 0 : s.sway, t, ring: run ? 1 - phase(gone, STARE, STARE + 0.25) : s.ring, closed: clamp((run ? gone : since.beat ?? Infinity) / STARE) });
      }
    }
    if (dark > 0) g.flood(look.ground, { alpha: dark });
    if (s.cells > 0.001) g.with({ alpha: clamp(s.cells * 25) }, () => carpet(g, s, env));
  },
  notes: {
    answer: "An afterimage comes from the back of your eye, where signals that stay busy are turned down. Stare at something blue, and the blue signal is turned down, mostly in the next cells along, on the way to the brain. The red and green signals stay fresh. On a pale page they are then the stronger ones, and that patch looks yellow until all three even out.",
    meet: [["Operating rooms", "Surgeons look at red for hours, and staff in white would seem to carry green ghosts. Green and blue gowns hide them."], ["A camera flash", "The dark spot that floats in front of you afterward is a patch of cells that has not recovered yet."], ["A far wall", "Look at the wall across the room while you still see the fish, and it grows. The patch in your eye stays the same size, but your brain reads it as something far away and large."]],
    number: ["5 million", "Color cells in each eye, roughly. Fewer than one in ten is the blue kind. The drawing shows more of them, so the pattern is easy to see."],
    wrong: ["An afterimage is light left over in your eye.", "Left-over light would keep the same color. The fish turns yellow because the cells that saw blue are answering less. Much of the slowing seems to happen in the next cells along, on the way to the brain."],
    about: { name: "Afterimages", wiki: "https://en.wikipedia.org/wiki/Afterimage" }, see: ["optics/cone-cells", "optics/additive-color", "color/complementary-colors", "optics/eye"],
  },
};
