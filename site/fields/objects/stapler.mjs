import { space } from "../../engine/solid.mjs";
import { TAU, clamp, length, lerp, part, phase, polar, rad, range, through, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { coil, cut, dropColor, wire } from "./parts.mjs";

// True proportions, 40 units to the millimeter. x across the nose, y from the nose to the back, z up. z = 0 is the top of the steel block.
const W = 248, LEG = 226, SHEETS = 10, T = SHEETS * 4, Y0 = 160, BACK = 4700, PZ = 400, BLOCK = 500, REST = 254;
/** The groove: the line the middle of a leg follows once it is below the paper. 192 long, so a leg ends against the paper. */
const CURL = through([[W, 0], [W - 2, -20], [W - 14, -36], [W - 40, -44], [W - 74, -41], [W - 114, -29], [W - 160, -12]], 8);
const flipX = (pts, out) => pts.map(([x, z]) => [out ? 2 * W - x : x, z]);
/** One staple whose crown is at height zc: right half from the middle of the crown to the tip. The leg is a fixed length of wire laid along a straight line, then the groove. */
const half = (zc, out) => {
  const path = [[W, zc - 14], ...(zc - 14 > 0.5 ? range(8, (i) => [W, ((zc - 14) * (7 - i)) / 8]) : []), ...flipX(CURL, out)];
  return [[0, zc], ...range(7, (i) => { const a = (i / 6) * (TAU / 4); return [W - 14 + 14 * Math.sin(a), zc - 14 + 14 * Math.cos(a)]; }), ...upto(path, clamp(LEG / length(path))).slice(1)];
};
const both = (h) => [...[...h].reverse().map(([x, z]) => [-x, z]), ...h.slice(1)];
/** Where everything stands. push: 0 to 1, the arm's whole stroke. up: 0 to 1, the arm let go again. */
function state(s, env) {
  const c = phase(s.cover, 0.3, 1), t = env?.since?.press ?? Infinity, go = t !== Infinity, push = go ? phase(t, 0.05, 1.15) : s.push, up = go ? phase(t, 1.35, 2) : s.up;
  const a = clamp(push / 0.15), b = clamp((push - 0.15) / 0.85), mb = T + s.gap * lerp(1, up, a), zc = lerp(T + s.gap * (1 - a) + REST - 10, T + 10, b), blade = zc + 10 + up * (mb + REST - T - 20);
  return { mb, zc, blade, c, tm: ((mb - T) / (BACK - Y0)) * (1 - c), mz: (mb - T) * c, ta: ((blade - 60) / (BACK - Y0)) * (1 - c) + rad(s.lift), az: (blade - 60) * c };
}
/** Turns a point about the hinge at the back. */
const hinge = (a, dz = 0) => ([x, y, z]) => { const p = y - BACK, q = z - PZ; return [x, BACK + p * Math.cos(a) + q * Math.sin(a), PZ - p * Math.sin(a) + q * Math.cos(a) + dz]; };
const ring = (y, w, z0, z1, r, m = 5) => [[w, z0], ...range(m + 1, (i) => { const [c, d] = polar(r, (i / m) * (TAU / 4)); return [w - r + c, z1 - r + d]; }), ...range(m + 1, (i) => { const [c, d] = polar(r, (TAU / 4) * (1 + i / m)); return [-w + r + c, z1 - r + d]; }), [-w, z0]].map(([x, z]) => [x, y, z]);
/** A skin over a row of rings, lit face by face, with one heavier line around the outside. */
function loft(g, w, look, rings, color, { gloss = 0.3, cap = true } = {}) {
  const Q = [], n = rings[0].length, mid = rings.map((r) => [0, 1, 2].map((k) => r.reduce((t, p) => t + p[k], 0) / n));
  const add = (pts, c, col) => {
    const u = pts[2].map((v, k) => v - pts[0][k]), v = pts[3].map((q, k) => q - pts[1][k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...m); if (L < 1e-6) return;
    const at = [0, 1, 2].map((k) => (pts[0][k] + pts[1][k] + pts[2][k] + pts[3][k]) / 4), sgn = Math.sign(m.reduce((t, q, k) => t + q * (at[k] - c[k]), 0)) || 1, N = m.map((q) => (q / L) * sgn);
    if (w.faces(N)) Q.push({ p: pts.map((p) => w.p(p)), d: w.depth(at), f: w.tone(N, col, gloss) });
  };
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; add([rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]], mid[i].map((v, q) => (v + mid[i + 1][q]) / 2), typeof color === "function" ? color(i, j) : color); }
  Q.sort((a, b) => b.d - a.d);
  const front = rings[0].map((p) => w.p(p)), base = typeof color === "function" ? color(0, 0) : color;
  for (const q of Q) g.poly(q.p, { stroke: look.edge, width: 3 });
  if (cap) g.poly(front, { stroke: look.edge, width: 3 });
  for (const q of Q) g.poly(q.p, { fill: q.f, stroke: q.f, width: 0.9 });
  if (cap && w.faces([0, -1, 0.02])) g.poly(front, { fill: w.tone([0, -1, 0], base, gloss), stroke: look.edge, width: 1 });
}
const quad = (w, x0, x1, y, z0, z1) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]].map((p) => w.p(p));
const flat = (w, x0, x1, y0, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]].map((p) => w.p(p));
const PX = [-640, 3600], PY = [-520, 2700];

function base(g, w, look, s, dz) {
  const low = (y, k, r = 26) => ring(y, k, -200, 0, r).map(([x, yy, z]) => [x, yy, z + dz]);
  loft(g, w, look, [[Y0, 540], [1200, 520], [2600, 470], [4300, 440], [4900, 420], [5060, 360]].map(([y, k]) => low(y, k)), look.plum);
  if (s.cover <= 0) return;
  // the cut face of the base, and the steel block with its grooves, which can turn about an upright pin
  const q = ([x, z]) => w.p([x, Y0, z + dz]), c = Math.cos(Math.PI * s.flip), k = Math.abs(c), out = c < 0;
  cut(g, look, [[-540, -200], [540, -200], [540, -26], [514, 0], [-514, 0], [-540, -26]].map(q), look.plum, { gap: 16 });
  g.poly([[-508, -132], [508, -132], [508, 0], [-508, 0]].map(q), { fill: shade(look.plum, -0.6), stroke: look.edge, width: 1.1 });
  g.poly([[-46, -200], [46, -200], [46, -110], [-46, -110]].map(q), { fill: g.linear(q([-46, 0]), q([46, 0]), [[0, shade(look.steel, 0.3)], [0.4, look.steel], [1, shade(look.steel, -0.45)]]), stroke: look.edge, width: 1.1 });
  const e = CURL.map((p, i) => { const a = CURL[Math.max(0, i - 1)], b = CURL[Math.min(CURL.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - ((b[1] - a[1]) / L) * 11.5, p[1] + ((b[0] - a[0]) / L) * 11.5]; });
  const edge = flipX([[W + 13, 0], ...e.slice(1), [W - 192, -6], [W - 206, 0]], out), R = out ? [...edge].reverse() : edge, top = [[BLOCK, 0], ...R, ...[...R].reverse().map(([x, z]) => [-x, z]), [-BLOCK, 0]].map(([x, z]) => [x * k, z]);
  const side = Math.sin(Math.PI * s.flip) * 150; if (side > 1) for (const m of [-1, 1]) g.poly([[m * BLOCK * k, 0], [m * (BLOCK * k + side * 0.4), 0], [m * (BLOCK * k + side * 0.4), -112], [m * BLOCK * k, -112]].map(q), { fill: shade(look.steel, m < 0 ? 0.1 : -0.4), stroke: look.edge, width: 1.1 });
  cut(g, look, [...top, [-BLOCK * k, -112], [BLOCK * k, -112]].map(q), look.steel, { gap: 11 });
  for (const m of [-1, 1]) g.line(edge.map(([x, z]) => q([m * x * k, z])), { stroke: shade(look.steel, 0.75), width: 2.2 }).line(edge.map(([x, z]) => q([m * x * k, z])), { stroke: look.edge, width: 1.3 });
}
function pages(g, w, look, s) {
  const top = w.faces([0, 0, 1]), body = look.cream, side = (n, pts, a, b) => { if (!w.faces(n)) return; g.poly(pts, { fill: w.tone(n, body, 0), stroke: look.edge, width: 1.2 }); g.line(range(SHEETS - 1, (i) => [w.p([...a, (i + 1) * 4]), w.p([...b, (i + 1) * 4])]), { stroke: look.edge, width: 0.7, alpha: clamp((4 / g.px - 1) / 4, 0, 0.5) }); };
  g.poly(flat(w, ...PX, ...PY, top ? T : 0), { fill: top ? shade(body, 0.12) : shade(body, -0.05), stroke: look.edge, width: 1.2 });
  g.with({ clip: flat(w, ...PX, ...PY, top ? T : 0) }, () => g.line(range(11, (i) => [w.p([PX[0], -260 + i * 280, top ? T : 0]), w.p([PX[1], -260 + i * 280, top ? T : 0])]), { stroke: look.water, width: 1.6, alpha: clamp(Math.abs(s.pitch) / 12) }).line([w.p([-400, PY[0], top ? T : 0]), w.p([-400, PY[1], top ? T : 0])], { stroke: mix(look.cream, look.plum, 0.5), width: 1.4, alpha: clamp(Math.abs(s.pitch) / 12) }));
  side([0, -1, 0], quad(w, ...PX, PY[0], 0, T), [PX[0], PY[0]], [PX[1], PY[0]]);
  side([-1, 0, 0], [[PX[0], PY[0], 0], [PX[0], PY[1], 0], [PX[0], PY[1], T], [PX[0], PY[0], T]].map((p) => w.p(p)), [PX[0], PY[0]], [PX[0], PY[1]]);
}
function channel(g, w, look, s, S, dz) {
  const M = hinge(S.tm, dz + S.mz), P = (x, y, z) => w.p(M([x, y, z]));
  loft(g, w, look, [Y0, 4860].map((y) => ring(y, 300, T, T + 330, 10).map(M)), look.steel, { gloss: 0.5 });
  if (s.pitch >= 0) { // the open top: the row of staples, the pusher and its spring
    const z = T + 330, hole = [P(-268, Y0, z), P(-268, Y0, T + 236), P(268, Y0, T + 236), P(268, Y0, z), P(268, 4450, z), P(-268, 4450, z)];
    g.with({ clip: hole }, () => {
      g.poly(hole, { fill: shade(look.steel, -0.72) }).poly([P(268, Y0, z), P(268, 4450, z), P(268, 4450, T + 60), P(268, Y0, T + 60)], { fill: shade(look.steel, -0.3) });
      g.poly([P(-228, Y0, T + 228), P(228, Y0, T + 228), P(228, 4450, T + 228), P(-228, 4450, T + 228)], { fill: shade(look.steel, -0.45), stroke: look.edge, width: 1 });
      coil(g, look, { a: P(0, 2440, T + 270), b: P(0, 4400, T + 270), r: 62, turns: 19, thick: 12, color: look.steel });
      const zt = T + REST, n = 105, y1 = Y0 + n * 20;
      g.poly([P(-258, Y0, zt), P(258, Y0, zt), P(258, y1, zt), P(-258, y1, zt)], { fill: g.linear(P(-258, 900, zt), P(258, 900, zt), [[0, shade(look.steel, 0.5)], [0.5, shade(look.steel, 0.25)], [1, shade(look.steel, -0.05)]]), stroke: look.edge, width: 1.2 });
      g.line(range(n - 1, (i) => [P(-258, Y0 + (i + 1) * 20, zt), P(258, Y0 + (i + 1) * 20, zt)]), { stroke: look.edge, width: 0.9, alpha: clamp((20 / g.px - 2) / 5, 0.15, 0.7) });
      g.poly([P(-258, Y0, zt), P(258, Y0, zt), P(258, Y0 + 20, zt), P(-258, Y0 + 20, zt)], { fill: shade(look.blue, 0.2), stroke: look.edge, width: 1 }).poly([P(-258, Y0, zt), P(258, Y0, zt), P(258, Y0, zt - 20), P(-258, Y0, zt - 20)], { fill: look.blue, stroke: look.edge, width: 1 });
      g.poly([P(-240, y1, zt), P(240, y1, zt), P(240, y1, zt + 60), P(-240, y1, zt + 60)], { fill: shade(look.brass, -0.2), stroke: look.edge, width: 1.1 }).poly([P(-240, y1, zt + 60), P(240, y1, zt + 60), P(240, y1 + 150, zt + 60), P(-240, y1 + 150, zt + 60)], { fill: shade(look.brass, 0.2), stroke: look.edge, width: 1.1 });
    });
    g.poly(hole, { stroke: look.edge, width: 1.3 });
  }
}
/** What the cut shows inside the nose: walls, rail, the next staple and the blade. */
function nose(g, w, look, S, dz, lift) {
  const q = ([x, z]) => w.p([x, Y0, z + dz]), box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(q), m = S.mb;
  g.poly(box(-264, 264, m, m + 330), { fill: shade(look.steel, -0.74) });
  g.poly(box(-228, 228, m + 8, m + REST - 26), { fill: g.linear(q([-228, 0]), q([228, 0]), [[0, shade(look.steel, -0.3)], [0.3, shade(look.steel, -0.42)], [1, shade(look.steel, -0.58)]]), stroke: look.edge, width: 1.1 });
  wire(g, look, both(half(m + REST - 10, false)).map(q), { thick: 20, color: shade(look.steel, -0.12) });
  const b = S.blade + rad(lift) * (BACK - Y0); if (lift < 0.5) g.poly(box(-252, 252, b, b + 350), { fill: g.linear(q([-252, 0]), q([252, 0]), [[0, shade(look.steel, 0.62)], [0.35, shade(look.steel, 0.36)], [1, shade(look.steel, 0.02)]]), stroke: look.edge, width: 1.3 });
  if (lift < 0.5) g.line(range(13, (i) => [q([-228 + i * 38, b + 14 + 9 * (i % 3)]), q([-228 + i * 38, b + 340])]), { stroke: shade(look.steel, -0.3), width: 0.7, alpha: 0.35 }).line([q([-250, b + 5]), q([250, b + 5])], { stroke: shade(look.steel, 0.85), width: 1.6 });
  for (const x of [-1, 1]) cut(g, look, box(x * 264, x * 300, m, m + 330), look.steel, { gap: 10, slope: x * Math.PI / 4 });
}
const H = (y) => 330 + 250 * Math.sin(Math.PI * clamp(y / 5200) ** 0.85), YS = [40, 45, 53, 65, 82, 104, 132, 168, 212, 270, 360, 450, 560, 700, 860, 1060, ...range(14, (i) => 1300 + i * 270), 4950, 5060, 5120];
function arm(g, w, look, S, dz) {
  const M = hinge(S.ta, dz + S.az), rings = YS.map((y) => { const u = clamp((y - 40) / 520), k = Math.sqrt(1 - (1 - u) ** 2), v = clamp((5130 - y) / 300), e = Math.sqrt(1 - (1 - v) ** 2), h = H(y) * (0.3 + 0.7 * k) * (0.35 + 0.65 * e); return ring(y, 334 * (0.74 + 0.26 * k) * (0.85 + 0.15 * e), PZ, PZ + h, Math.min(130, h * 0.45), 9).map(M); });
  loft(g, w, look, rings, (i, j) => (YS[i] >= 360 && YS[i] < 1300 && j > 5 && j < 16 ? look.plum : look.mint), { gloss: 0.55 });
  const side = (y, z) => w.p(M([-335, y, z])); if (w.faces([-1, 0, 0])) {
    g.line(range(24, (i) => side(620 + i * 190, PZ + 74)), { stroke: shade(look.mint, -0.45), width: 1.6 }).line(range(24, (i) => side(620 + i * 190, PZ + 64)), { stroke: shade(look.mint, 0.6), width: 1 });
    const disc = (r, f) => g.poly(range(28, (i) => { const [c, d] = polar(r, (i / 28) * TAU); return side(BACK - 60 + c, PZ + 170 + d); }), { fill: f, stroke: look.edge, width: 1.2 });
    disc(92, look.brass); disc(44, shade(look.brass, -0.35));
  }
}

export default {
  ask: "How does a stapler fold a staple on the side of the paper you can't reach?",
  opening: { yaw: 50, pitch: 20, gap: 440, push: 0, up: 0, lift: 0, cover: 0, apart: 0, flip: 0 },
  frame: [-3500, -1950, 4900, 2600], tall: [-1900, -1750, 2700, 2600],
  title: { set: {}, frame: [-3650, -1880, 4900, 2300], tall: [-1560, -1960, 2060, 2300], at: "bl", room: [0.02, 0.06, 1, 0.84] },
  beats: [
    { say: "Press down and the pages are joined. The staple goes in straight and comes out folded.", at: "bl", set: { yaw: 64, pitch: 13, push: 1, gap: 440 }, frame: [-2100, -1000, 3100, 1500], tall: [-1050, -1480, 1500, 1850] },
    { say: "Lift the arm. Staples stand in a row, lightly glued side by side, and a spring keeps pushing the row toward the nose.", at: "r", set: { yaw: 38, pitch: 40, lift: 58, gap: 200 }, frame: [-1500, -1900, 2150, 2100], tall: [-1200, -1700, 1800, 2000] },
    { say: "Slice the nose off and look straight in. One staple stands over the paper. A steel blade, as thin as the wire, waits above it.", at: "r", set: { yaw: 0, pitch: 0, gap: 90, cover: 1 }, frame: [-660, -900, 1320, 1130], tall: [-440, -1110, 880, 1300] },
    { say: "The blade drives that one staple off the row. Both legs punch straight through the pages.", at: "r", set: { yaw: 0, pitch: 0, gap: 90, cover: 1, push: 0.4 }, frame: [-480, -560, 860, 790], tall: [-340, -790, 680, 900] },
    { say: "Under the pages is a steel block with a curved groove for each leg. The tip lands on the slope and has to follow the curve.", at: "tr", set: { yaw: 0, pitch: 0, gap: 90, cover: 1, push: 0.68 }, frame: [105, -170, 460, 290], tall: [60, -200, 270, 330] },
    { say: "The blade keeps pushing, and the staple folds itself.", size: "l", at: "bl", set: { yaw: 0, pitch: 0, gap: 90, cover: 1, push: 1 }, frame: [-420, -226, 840, 428], tall: [-310, -670, 620, 720], room: [0, 0, 1, 0.7] },
    { say: "Look from below. The grooves turned both legs inward and up against the paper. Steel bent this sharply stays bent, so the pages are held.", at: "bl", on: "cream", set: { yaw: 28, pitch: -52, gap: 90, cover: 1, push: 1, apart: 1 }, frame: [-379, -118, 620, 390], tall: [-313, -300, 500, 560] },
  ],
  play: { say: "Press to drive a staple. Then drag the block around to its other side, and make the legs fold outward.", at: "l", set: { yaw: 0, pitch: 0, gap: 90, cover: 1, push: 0, apart: 0 }, frame: [-600, -760, 1200, 990], tall: [-600, -820, 1200, 1080] },
  handles: [{ key: "flip", min: 0, max: 1, step: 1, glide: true, from: 8, label: "Turn the steel block around", value: (s) => (s.flip > 0.5 ? "The grooves lead outward" : "The grooves lead inward"), at: (s) => [BLOCK * Math.cos(Math.PI * s.flip), 56] }],
  buttons: [{ name: "press", label: "Press", from: 8, lasts: 2.1, says: (s) => `The staple is through the pages, with both legs folded ${s.flip > 0.5 ? "outward" : "inward"}` }],
  draw(g, given, env) {
    // going below: the base drops off the page first, then the camera dips. Coming back, the staple stays folded until the block is under it again
    const dip = given.apart > 0 ? phase(given.apart, 0.2, 1) / given.apart : 1, s = { ...given, yaw: given.yaw * dip, pitch: given.pitch * dip, push: Math.max(given.push, part(given.apart, 0, 0.15)) };
    const { look } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), S = state(s, env), hi = 5200 * s.apart ** 2, lo = -1500 * part(s.apart, 0.12, 0.5) ** 1.6, sec = s.cover > 0, under = s.pitch < 0;
    // soft daylight shadow on the table, down and to the right
    if (s.pitch > 0 && s.apart < 0.01) for (const f of [[PX[0], PX[1], PY[0], PY[1]], [-540, 540, -60, 5060]]) g.poly(flat(w, f[0] + 210, f[1] + 210, f[2] - 150, f[3] - 150, -200), { fill: dropColor(look.ground, look) });
    if (s.apart < 0.5) base(g, w, look, s, lo);
    const k = phase(s.cover, 0, 0.8) ** 1.5;
    if (s.cover < 1 && s.pitch > 0) loft(g, w, look, [[-70, 470], [-40, 512], [20, 534], [Y0, 540]].map(([y, c]) => ring(y, c, -200, 0, 26).map(([x, yy, z]) => [x, yy - 1800 * k, z - 3200 * k])), look.plum);
    const h = half(S.zc, Math.cos(Math.PI * s.flip) < 0), q = ([x, z]) => w.p([x, Y0, z]), tail = h.filter((p) => p[1] <= 0), head = h.filter((p) => p[1] >= T), left = (a) => a.map(([x, z]) => [-x, z]), blue = { thick: 20 }, low = clamp(-s.pitch / 20);
    const legs = () => { for (const a of [tail, left(tail)]) if (a.length > 1) { const p = a.map(q); if (low > 0) { const [x, y] = p[0]; g.ellipse(p[0], 22, 18, { fill: shade(look.cream, -0.16), alpha: low }).ellipse([x - 1, y - 1.5], 14.5, 12.5, { fill: shade(look.cream, -0.62), alpha: low }).circle(p[0], 10 + 1.2 * g.px, { fill: look.edge, alpha: low }).circle(p[0], 10, { fill: shade(look.blue, -0.12), alpha: low }); } wire(g, look, p, { ...blue, ...(low > 0 ? { cast: [13 * low, 17 * low], on: look.cream } : {}) }); } }, top = () => wire(g, look, both(head).map(q), blue);
    const show = s.apart < 0.99;
    if (under && show) { channel(g, w, look, s, S, hi); arm(g, w, look, S, hi); nose(g, w, look, S, hi, s.lift); } // from below, the paper hides the whole machine
    if (sec) (under ? top : legs)();
    pages(g, w, look, s);
    const over = () => { if (!sec) return; if (s.pitch >= 0) top(); else legs(); const a = clamp(1 - Math.abs(s.pitch) / 5); if (a > 0) wire(g, look, both(h).map(q), { ...blue, alpha: a }); };
    if (show && !under) channel(g, w, look, s, S, hi);
    if (show && s.lift > 0.5) { const M = hinge(S.ta, S.az); g.poly([[-252, Y0, PZ - 340], [252, Y0, PZ - 340], [252, Y0, PZ + 40], [-252, Y0, PZ + 40]].map((p) => w.p(M(p))), { fill: g.linear(w.p(M([-252, Y0, PZ])), w.p(M([252, Y0, PZ])), [[0, shade(look.steel, 0.5)], [1, shade(look.steel, 0.05)]]), stroke: look.edge, width: 1.3 }); }
    else if (show && !sec) { const M = hinge(S.tm), z = T + REST; g.poly([M([-252, Y0, z]), M([252, Y0, z]), [252, Y0, S.blade + 420], [-252, Y0, S.blade + 420]].map((p) => w.p(p)), { fill: shade(look.steel, 0.3), stroke: look.edge, width: 1.1 }); }
    // the front of the channel, which slides away to the left
    const plate = () => { const M = hinge(S.tm, S.mz); loft(g, w, look, [[96, 280], [108, 296], [Y0, 300]].map(([y, c]) => ring(y, c, T, T + 238, 34).map(M).map(([x, yy, z]) => [x - 4200 * k, yy - 900 * k, z + 300 * k])), look.steel, { gloss: 0.5 }); };
    if (show && sec) { if (!under) { arm(g, w, look, S, hi); nose(g, w, look, S, hi, s.lift); } over(); if (s.cover < 1) plate(); } else { if (s.cover < 1) plate(); if (show) arm(g, w, look, S, hi); over(); }
  },
  notes: {
    answer: "A stapler folds a staple by pushing its legs into two curved grooves in a small steel block under the paper. A blade shoves the staple down through the pages. The tips land on the sloping grooves and slide along them, so the curve bends each leg inward and up until it presses against the paper.",
    meet: [
      ["The numbers on the box", "In 24/6, the 24 is the thickness of the wire, on a scale where a bigger number means a thinner wire. The 6 is the length of each leg in millimeters."],
      ["The block that turns", "On many staplers you can push the block up from below and turn it. Now the legs fold outward, and the staple pulls out as easily as a pin."],
      ["Noticeboards", "Swing the base out of the way and a staple goes into the wall with its legs straight. Nothing is there to fold them."],
      ["Operating rooms", "A skin stapler has no block underneath, because nobody can reach behind the skin. It bends the staple from above."],
    ],
    number: ["6 mm", "The length of each leg on a standard 24/6 staple. About a third of that is enough to go through 20 sheets. The rest folds over."],
    about: { name: "Stapler", wiki: "https://en.wikipedia.org/wiki/Stapler" }, see: ["bookbinding/hinge", "mechanics/wedge"],
  },
};
