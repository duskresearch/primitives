import { TAU, clamp, hash, lerp, phase, rad, range } from "../../engine/math.mjs";
import { alpha as clearer, mix, shade } from "../../engine/color.mjs";
import { dot } from "./parts.mjs";
import { walker } from "./_vanishing-point.mjs";

// A pier, measured in meters: x across, y away, z up. The planks are at z = 0 and the sea at z = -1.2.
// The picture is a window 3 m in front of the eye, 100 units to the meter, so the vanishing point sits exactly where the eye is.
const S = 100, W = 1.5, SEA = -1.2, PLANK = 0.3, POST = 0.95, LAMP = 3.7, K = 36, HIGH = 30;
const PEOPLE = [[0.86, 5.7, "enamel", 0], [-0.95, 7.4, "black", 1], [0.8, 21, "magenta", 0], [-0.75, 32, "enamel", 1], [0.8, 52, "black", 0], [-0.8, 90, "enamel", 1]];
const angle = (d) => (2 * Math.atan(W / d) * 180) / Math.PI;

/** The eye. up = 0 looks along the pier from walk meters down it, up = 1 looks straight down from 30 m, turned so the pier climbs across the page, more steeply on a phone. */
function camOf(s, tall) {
  const u = s.up, k = 1 - u, eye = [s.ex * k, lerp(s.walk, 12, u), s.eye * (HIGH / s.eye) ** u], f = 300 * ((K * HIGH) / 300) ** u, at = [S * s.ex * k, -S * s.eye * k];
  const pitch = rad(90 * u), roll = rad((tall ? 38 : 63) * phase(u, 0.48, 1)), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const rel = ([x, y, z = 0]) => { x -= eye[0]; y -= eye[1]; z -= eye[2]; return [x, y * sp + z * cp, y * cp - z * sp]; };
  const put = ([x, v, d]) => { const a = (f * x) / d, b = (-f * v) / d; return [at[0] + a * cr - b * sr, at[1] + a * sr + b * cr]; }, near = 0.12;
  const cut = (a, b) => { const t = (near - a[2]) / (b[2] - a[2]); return a.map((q, i) => lerp(q, b[i], t)); };
  return { eye, f, at, horizon: at[1] - f * Math.tan(Math.min(pitch, 1.5)), p: (q) => put(rel(q)), depth: (q) => rel(q)[2], size: (q) => f / Math.max(near, rel(q)[2]),
    poly: (pts) => { const q = pts.map(rel), out = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (a[2] >= near) out.push(put(a)); if (a[2] >= near !== b[2] >= near) out.push(put(cut(a, b))); }); return out; },
    seg: (a, b) => { let A = rel(a), B = rel(b); if (A[2] < near && B[2] < near) return null; if (A[2] < near) A = cut(A, B); else if (B[2] < near) B = cut(B, A); return [put(A), put(B)]; } };
}
/** A box in the view, from its low corner a to its high corner b. Only the sides that face the eye are painted. */
function box(g, cam, a, b, color, edge, width = 1) {
  const [x, y, z] = a, [X, Y, Z] = b, e = cam.eye, F = [];
  if (e[2] > Z) F.push([[[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], 0.16]); if (e[2] < z) F.push([[[x, y, z], [X, y, z], [X, Y, z], [x, Y, z]], -0.5]);
  if (e[0] < x) F.push([[[x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]], 0.1]); if (e[0] > X) F.push([[[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], -0.34]);
  if (e[1] < y) F.push([[[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]], -0.08]); if (e[1] > Y) F.push([[[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], -0.2]);
  for (const [q, k] of F) { const p = cam.poly(q); if (p.length > 2) g.poly(p, { fill: shade(color, k), stroke: edge, width }); }
}
function lamp(g, look, cam, x, y, px) {
  const q = [x, y, LAMP], d = cam.depth(q); if (d < 0.3) return; const k = cam.f / d, w = k / px; if (w < 1) return;
  box(g, cam, [x - 0.04, y - 0.04, POST + 0.07], [x + 0.04, y + 0.04, LAMP - 0.2], look.enamel, w > 12 ? look.edge : null, 0.8); if (w > 8) box(g, cam, [x - 0.09, y - 0.09, LAMP - 0.26], [x + 0.09, y + 0.09, LAMP - 0.18], look.brass, w > 20 ? look.edge : null, 0.8);
  const c = cam.p(q), r = k * 0.23; g.circle(c, r, { fill: g.radial(c, r, [[0, shade(look.paper, 0.3)], [0.55, look.paper], [1, mix(look.paper, look.yellow, 0.5)]], [c[0] - r * 0.3, c[1] - r * 0.35]), stroke: w > 6 ? look.edge : null, width: clamp(w / 60, 0.6, 1.2) });
}
function boat(g, look, cam, a) {
  if (a < 0.01 || cam.depth([-15, 40, SEA]) < 1.5) return; const o = [-15, 40], P = (x, z) => cam.p([o[0] + x, o[1], z + SEA]), wake = [[-15.4, 40, SEA], [-14.6, 40, SEA], [-13.9, 4, SEA], [-16.1, 4, SEA]];
  g.with({ alpha: a }, () => {
    g.poly(cam.poly(wake), { fill: look.paper, alpha: 0.42 }); g.line([cam.seg([-14.6, 40, SEA], [-13.9, 4, SEA]), cam.seg([-15.4, 40, SEA], [-16.1, 4, SEA])].filter(Boolean), { stroke: look.paper, width: 1.2, alpha: 0.8 });
    g.line([P(0.2, 1), P(0.2, 9.8)], { stroke: look.edge, thick: 1.3 });
    g.poly([P(0.12, 1.3), P(0.12, 9.4), P(-3.1, 1.5)], { fill: look.paper, stroke: look.edge, width: 0.9 }).poly([P(0.3, 1.4), P(0.3, 8), P(1.9, 1.5)], { fill: shade(look.paper, -0.16), stroke: look.edge, width: 0.9 });
    g.poly([P(-1.5, 1.15), P(1.5, 1.15), P(1.15, 0.1), P(0.4, -0.06), P(-0.4, -0.06), P(-1.15, 0.1)], { fill: look.enamel, stroke: look.edge, width: 0.9 });
  });
}
function sea(g, look, cam, s, px, view) {
  const [x0, y0, x1, y1] = view, top = s.up < 0.6 ? Math.max(cam.horizon, y0 - 9) : y0 - 9, far = mix(look.cyan, look.ground, 0.42 * (1 - s.up)), h = 120 * (1 + s.up * 6);
  g.rect(x0 - 9, top, x1 - x0 + 18, y1 - top + 9, { fill: s.up > 0.98 ? look.cyan : g.linear([0, cam.horizon], [0, cam.horizon + h], [[0, far], [1, look.cyan]]) });
  const flat = 1 - phase(s.up, 0.25, 0.6), high = phase(s.up, 0.45, 0.85), glint = mix(look.cyan, look.paper, 0.62), put = (sets, a) => sets.forEach((l, i) => l.length && g.line(l, { stroke: glint, width: 1 + i * 0.6, alpha: a, cap: "round" }));
  if (flat > 0) { const sets = [[], [], []]; const gone = s.walk * 0.22, past = Math.floor(gone); for (let j = 0; j < 52; j++) { const r = j + past, y = 2.2 * 1.155 ** (j - gone + past), n = 5, on = y + cam.eye[1]; for (let i = -n; i <= n; i++) { const x = (i + hash(r * 31 + i, 4)) * 0.46 * y + s.ex, l = y * (0.02 + 0.07 * hash(r * 17 + i, 5)), q = cam.seg([x - l, on, SEA], [x + l, on, SEA]); if (q && q[0][1] - cam.horizon > px * 5) sets[Math.floor(hash(i, r) * 3)].push(q); } } put(sets, 0.6 * flat); }
  if (high > 0) { const sets = [[], [], []]; for (let r = 0; r < 46; r++) for (let i = -15; i < 15; i++) { if (hash(i, r + 80) < 0.55) continue; const x = (i + hash(r, i + 20)) * 1.1, y = -5 + r * 0.8 + hash(i, r) * 0.7, l = 0.16 + 0.3 * hash(i + 40, r); sets[Math.floor(hash(i, r + 9) * 3)].push([cam.p([x - l, y, SEA]), cam.p([x, y + 0.05, SEA]), cam.p([x + l, y, SEA])]); } put(sets, 0.45 * high); const w = x1 - x0, c = [x0 + w * 0.22, y0 + (y1 - y0) * 0.17]; g.circle(c, w * 0.36, { fill: g.radial(c, w * 0.36, [[0, look.cyan], [0.62, look.cyan], [1, clearer(look.cyan, 0)]]), alpha: high }); } // calm water behind the words
}
function pier(g, look, cam, s, px) {
  const wood = mix(look.paper, look.brass, 0.3), from = -8, to = 6000, side = Math.sign(cam.eye[0]) * (Math.abs(cam.eye[0]) > W ? 1 : 0);
  g.poly(cam.poly([[W, from, SEA], [W + 1.1, from, SEA], [W + 1.1, to, SEA], [W, to, SEA]]), { fill: mix(look.cyan, look.shadow, 0.5), alpha: 0.55 });
  if (side) { for (let n = 26; n >= -1; n--) { const y = 2.4 + n * 3; box(g, cam, [side * W - 0.1 - side * 0.12, y - 0.1, SEA], [side * W + 0.1 - side * 0.12, y + 0.1, -0.2], shade(look.enamel, -0.2), look.edge, 0.8); } g.poly(cam.poly([[side * W, from, 0], [side * W, to, 0], [side * W, to, -0.3], [side * W, from, -0.3]]), { fill: shade(wood, side > 0 ? -0.38 : -0.12), stroke: look.edge, width: 1 }); }
  g.poly(cam.poly([[-W, from, 0], [W, from, 0], [W, to, 0], [-W, to, 0]]), { fill: s.up > 0.45 ? wood : g.linear([0, cam.horizon], [0, cam.horizon + 200], [[0, mix(wood, look.ground, 0.3 * (1 - phase(s.up, 0.1, 0.42)))], [1, wood]]), stroke: look.edge, width: 1.3 });
  // while you walk, the planks closest to you go by too fast to make out
  const seams = [], nails = [], w = clamp(s.walk / 42), rush = clamp(9 * w * (1 - w)) * (1 - phase(s.up, 0.25, 0.6)), clear = (d) => 1 - rush * (1 - phase(d, 2, 13));
  for (let k = Math.ceil(from / PLANK); k < 1400; k++) {
    const y = k * PLANK; if (cam.depth([0, y + PLANK, 0]) < 0.13) continue; if (s.up > 0.9 && y > 34) break;
    const c0 = cam.p([0, y, 0]), c1 = cam.p([0, y + PLANK, 0]), seen = cam.depth([0, y, 0]) < 0.13 ? 99 : Math.hypot(c0[0] - c1[0], c0[1] - c1[1]) / px; if (seen < 1.1) { if (y > 3) break; continue; } const a = clamp((seen - 1.1) / 3.5) * clear(y - cam.eye[1]);
    g.poly(cam.poly([[-W, y, 0], [W, y, 0], [W, y + PLANK, 0], [-W, y + PLANK, 0]]), { fill: hash(k, 3) > 0.5 ? look.paper : shade(look.brass, -0.12), alpha: a * 0.34 * hash(k, 7) });
    const q = cam.seg([-W, y, 0], [W, y, 0]); if (q) seams.push([q, a]); if (seen > 9 && cam.depth([0, y, 0]) > 0.6) for (const x of [-1.36, 1.36]) nails.push([cam.p([x, y + PLANK / 2, 0]), a]);
  }
  for (const [q, a] of seams) g.line(q, { stroke: mix(wood, look.edge, 0.72), width: 1.1, alpha: a * 0.8 });
  for (const [n, a] of nails) g.dot(n, 1.3, look.edge, { alpha: 0.55 * a });
}
/** A rope close by, thicker where it is nearer. rope: [[page point, units to the meter], ...] */
function band(g, rope, more, color, alpha) {
  const half = (k) => k * 0.0225 + more, side = rope.map(([p, k], i) => { const a = rope[Math.max(0, i - 1)][0], b = rope[Math.min(rope.length - 1, i + 1)][0], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [(-dy / l) * half(k), (dx / l) * half(k)]; });
  g.poly([...rope.map(([p], i) => [p[0] + side[i][0], p[1] + side[i][1]]), ...rope.map(([p], i) => [p[0] - side[i][0], p[1] - side[i][1]]).reverse()], { fill: color, alpha });
  for (const [p, k] of [rope[0], rope.at(-1)]) g.circle(p, half(k), { fill: color, alpha }); return g;
}
/** What you can see across: from your eyes to both ends of a plank d meters away. */
function sight(g, look, cam, d, w, tone) {
  if (w < 0.01) return; const e = [0, 0, 1.6], z = 1.6 * (1 - w), m = W * w, end = (x) => [x * w, d * w, z], fan = cam.poly([e, end(-W), end(W)]), t = (PLANK / 2) * w;
  if (fan.length > 2) g.poly(fan, { fill: look.yellow, alpha: tone }); g.line([cam.seg(e, end(-W)), cam.seg(e, end(W))].filter(Boolean), { stroke: look.edge, width: 1.5 });
  const bar = cam.poly([[-m, d * w - t, z], [m, d * w - t, z], [m, d * w + t, z], [-m, d * w + t, z]]); if (bar.length > 2) g.poly(bar, { fill: look.yellow, stroke: look.edge, width: 1.3 });
}

const ALL = [0, 0, 1, 1];
export default {
  ask: "Why do straight lines seem to meet in the distance?",
  opening: { ex: 0, eye: 1.6, walk: 0, up: 0, ball: 3.3, near: 0, twice: 0, reach: 6, guide: 0, level: 0 },
  frame: [-420, -370, 840, 470], tall: [-165, -470, 330, 640],
  title: { set: {}, frame: [-600, -390, 830, 480], tall: [-165, -590, 330, 640], at: "tl", room: ALL },
  beats: [
    { say: "A red ball rolls away down a pier. The ball shrinks, the pier narrows, and both close in on one point.", at: "tr", room: ALL, set: { ball: 45 }, frame: [-296, -350, 830, 480], tall: [-165, -440, 330, 640] },
    { say: "Walk after it. The ball is big\nagain, the pier is wide again,\nand the meeting point has moved on.", at: "tl", room: ALL, tallRoom: ALL, set: { walk: 42, ball: 45.3 }, frame: [-205, -262, 410, 256], tall: [-115, -399, 230, 498] },
    { say: "From above,\nthe edges never meet.", size: "l", at: "tl", room: ALL, tallRoom: ALL, set: { ball: 15, up: 1 }, flood: "cyan", frame: [-440, -270, 840, 525], tall: [-310, -315, 330, 715] },
    { say: "Look at a plank 3 meters away. To see it from end to end, you take in a wide angle.", at: "tl", room: ALL, tallRoom: ALL, set: { ball: 15, up: 1, near: 1 }, flood: "cyan", frame: [-446, 16, 340, 212], tall: [-310, -17, 190, 412] },
    { say: "A plank twice as far away fills about half that angle, so it looks half as wide.", at: "tl", room: ALL, tallRoom: ALL, set: { ball: 15, up: 1, near: 1, twice: 1 }, flood: "cyan", frame: [-440, -11, 400, 250], tall: [-315, -98, 230, 498] },
    { say: "Look farther still and the angle closes, until both lines of sight point the same way: straight along the pier.", at: "tl", room: ALL, tallRoom: ALL, set: { ball: 15, up: 1, twice: 1, reach: 90 }, flood: "cyan", frame: [-440, -270, 840, 525], tall: [-310, -315, 330, 715] },
    { say: "That direction is the vanishing point. The ropes, the lamps and the wake of the boat all run the same way, so they end there too.", at: "tr", room: ALL, set: { ball: 9, guide: 1 }, frame: [-296, -350, 830, 480], tall: [-165, -440, 330, 640] },
    { say: "It is level with your own eyes, like the edge\nof the sea. Everyone as tall as you has their\neyes on that line, near or far.", at: "tc", room: ALL, tallRoom: ALL, set: { ball: 45, level: 1 }, frame: [-60, -206.5, 120, 75], tall: [-25, -220.6, 50, 108.2] },
    { say: "Sit down and the line sinks with you. The point is a direction, so you can never reach it. The edges only seem to meet there, because the farther the gap, the less of your view it fills.", at: "tr", room: ALL, set: { ball: 9, level: 1, eye: 0.8 }, frame: [-296, -330, 830, 480], tall: [-165, -400, 330, 640] },
  ],
  play: { say: "Drag the vanishing point up and you climb. Go on until every lamp sits on the horizon.", at: "tl", room: ALL, set: { ball: 7, guide: 1, ex: 0.7, eye: 2.3 }, frame: [-606, -572, 992, 620], tall: [-205, -500, 410, 700] },
  handles: [{ keys: ["ex", "eye"], ranges: [[-1.75, 1.75], [1.05, 3.95]], label: ["Where your eyes are across the pier, in meters", "How high your eyes are, in meters"], from: 10, at: (s) => camOf(s).at, drag: (p) => ({ ex: p[0] / S, eye: -p[1] / S }),
    value: (s) => `Eyes ${s.eye.toFixed(1)} meters up, ${Math.abs(s.ex) < 0.1 ? "in the middle of the pier" : `${Math.abs(s.ex).toFixed(1)} meters to the ${s.ex > 0 ? "right" : "left"}`}. The lamps are ${s.eye > LAMP + 0.1 ? "below" : s.eye > LAMP - 0.1 ? "on" : "above"} the horizon` }],
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, { look, px, view, tall }) {
    const cam = camOf(s, tall), [x0, top, x1, end] = view, flat = 1 - phase(s.up, 0.04, 0.3), v = cam.at;
    g.flood(look.ground); sea(g, look, cam, s, px, view);
    if (s.up < 0.3) g.line([[x0, cam.horizon], [x1, cam.horizon]], { stroke: mix(look.cyan, look.edge, 0.4), width: 1.2 });
    if (s.up < 0.35) boat(g, look, cam, flat);
    pier(g, look, cam, s, px);
    sight(g, look, cam, s.reach, s.twice, 0.5); sight(g, look, cam, 3, s.near, 0.72);
    // everything that stands on the planks, far to near
    const things = [], last = s.up > 0.5 ? 17 : Math.min(130, Math.sqrt((cam.f * W * 3) / (1.6 * px)) / 3) + s.walk / 3, beside = { ...cam, depth: (q) => cam.depth(q) + 0.16 };
    for (let n = Math.floor(last); n >= -3; n--) for (const x of cam.eye[0] > 0 ? [-1.42, 1.42] : [1.42, -1.42]) {
      // a rope hangs behind whoever walks inside the rail, unless the eye has stepped outside it
      const y0 = 2.4 + n * 3, fade = clamp((last - n) / 5), M = cam.depth([x, y0, 0]) < 2.5 ? 30 : 10;
      things.push([y0 + (cam.eye[0] * Math.sign(x) > 1.42 ? 0.01 : 2.98), () => {
      const y = y0, rope = []; for (let i = 0; i <= M; i++) { const u = i / M, q = [x, y + 3 * u, POST - 0.1 - 0.3 * 4 * u * (1 - u)]; if (cam.depth(q) > 0.1) rope.push([cam.p(q), cam.size(q)]); }
      const w = cam.size([x, y + 1.5, 0.7]) / px, by = M; if (rope.length < 2) return;
      if (w > 60) return band(g, rope, 1.1 * px, look.edge, fade).with({}, () => band(g, rope, 0, mix(look.brass, look.paper, 0.45), fade));
      for (const pass of w > 16 ? [0, 1] : [1]) for (let i = 0; i < rope.length - 1; i += by) { const seg = rope.slice(i, i + by + 1).map((q) => q[0]), t = ((rope[i][1] + rope[Math.min(rope.length - 1, i + by)][1]) / 2) * 0.045; g.line(seg, pass ? { stroke: mix(look.brass, look.paper, 0.45), thick: Math.max(t, 0.8 * px), cap: "round", alpha: fade } : { stroke: look.edge, thick: t + 2.2 * px, cap: "round", alpha: fade }); }
      }]);
      things.push([y0, (y) => { const w = cam.size([x, y + 1.5, 0.7]) / px, d = Math.min(cam.depth([x, y, 0]), cam.depth([x, y, POST])); if (d < 0.25) return; g.with({ alpha: fade }, () => { const e = w > 18 ? look.edge : null; box(g, cam, [x - 0.075, y - 0.075, 0], [x + 0.075, y + 0.075, POST], look.enamel, e, 0.9); if (w > 8) box(g, cam, [x - 0.1, y - 0.1, POST], [x + 0.1, y + 0.1, POST + 0.07], look.brass, e, 0.9); });
      if ((n + 30) % 3 === 1) lamp(g, look, cam, x, y, px);
      }]);
    }
    for (const q of PEOPLE) things.push([q[1] - 0.01, () => walker(g, look, beside, q, px)]); // they pass close by when you walk
    things.push([s.ball - 0.02, () => { const c = [0, s.ball, 0.35], d = cam.depth(c); if (d < 0.4) return; g.poly(cam.poly(range(60, (i) => [0.16 + 0.36 * Math.cos((TAU * i) / 60), s.ball - 0.06 + 0.3 * Math.sin((TAU * i) / 60), 0.004])), { fill: look.shadow, alpha: 0.4 }); dot(g, look, cam.p(c), (cam.f * 0.35) / d); }]);
    things.push([0, () => { if (cam.depth([0, 0, 1.9]) > 2) walker(g, look, cam, [0, 0, "enamel", 1], px); }]);
    things.sort((a, b) => b[0] - a[0]); for (const [y, fn] of things) fn(y);
    if (s.near > 0) g.label(`${Math.round(angle(3))}°`, cam.p([0, 2.35, 0]), { size: 20, bold: true, alpha: phase(s.near, 0.8, 1) * phase(s.up, 0.9, 1) });
    if (s.twice > 0 && s.reach < 16) g.label(`${Math.round(angle(s.reach))}°`, cam.p([0, s.reach * 0.8, 0]), { size: 20, bold: true, alpha: phase(s.twice, 0.8, 1) * phase(s.up, 0.9, 1) * (1 - phase(s.reach, 9, 15)) });
    // lines that all run the way the pier runs, each drawn on until it reaches the point
    if (s.guide > 0.01) { const L = [[-1.42, 2.4, POST + 0.07], [1.42, 2.4, POST + 0.07], [-1.42, 5.4, LAMP], [1.42, 5.4, LAMP], [-W, 1.6, 0], [W, 1.6, 0], [-13.9, 4, SEA]].map((q) => cam.p(q)); L.forEach((a, i) => { const u = phase(s.guide, i * 0.06, 0.62 + i * 0.06); if (u > 0.002) g.line([a, [lerp(a[0], v[0], u), lerp(a[1], v[1], u)]], { stroke: look.edge, width: 1.5, alpha: flat }); }); }
    if (s.level > 0.01) { const r = (Math.max(x1 - v[0], v[0] - x0) + 5) * s.level; g.line([[v[0] - r, v[1]], [v[0] + r, v[1]]], { stroke: look.edge, width: 2, alpha: flat }); }
    // on a phone held sideways the lamps would run through the words, so there they fade out toward the top
    const low = s.level * clamp((s.ball - 20) / 20) * clamp(((x1 - x0) / (end - top) - 1.85) * 8); if (low > 0.01) g.rect(x0 - 9, top - 9, x1 - x0 + 18, (end - top) * 0.5 + 9, { fill: g.linear([0, top], [0, top + (end - top) * 0.5], [[0, look.ground], [0.72, look.ground], [1, clearer(look.ground, 0)]]), alpha: low });
    if (s.guide + s.level > 0.01) g.circle(v, 5 * px * clamp(s.guide + s.level), { fill: look.brass, stroke: look.edge, width: 1.2, alpha: flat });
  },
  notes: {
    answer: "The farther away a thing is, the narrower the angle it fills in your eye. The gap between two parallel edges fills less and less of your view until it is too narrow to see. By then you are looking in the same direction as the edges themselves. That direction is their vanishing point, and every line running that way shares it.",
    meet: [["Sunbeams", "Rays fanning out below a cloud are very nearly parallel. They fan out for the same reason a pier narrows: the gap between two beams looks wide where it is near and thin where it is far."], ["A street photo", "In a photo of a level street, find where the curbs and rooftops meet. That height is how high the camera was held, so you can tell a tall photographer from a child."], ["The sea", "With your eyes 1.6 meters up, the horizon is about 4.5 kilometers away. Climb a 30 meter lighthouse and it moves out to about 20."], ["Masaccio's Trinity", "This fresco in Florence shows a deep stone vault on a flat church wall. Its vanishing point is at the eye level of someone standing in front of it, so the vault seems to open off the real room."]],
    number: ["4.5 km", "How far away the sea horizon is when you stand on the beach with your eyes 1.6 meters above the water."],
    wrong: ["The vanishing point is a place far down a level road.", "It is a direction. Walk toward it all day and it stays as far away as ever, straight ahead and level with your eyes."],
    about: { name: "Vanishing point", wiki: "https://en.wikipedia.org/wiki/Vanishing_point" }, see: ["perception/ponzo-illusion", "design/two-point-perspective", "perception/moon-illusion"],
  },
};
