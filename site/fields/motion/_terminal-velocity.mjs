// The things that fall in terminal-velocity.mjs: pleated paper cups, a skydiver and a round parachute, and the air they move.
import { TAU, clamp, hash, lerp, mod, part, rad, range, smooth } from "../../engine/math.mjs";
import { add3, space, turned, unit3 } from "../../engine/solid.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { G, figure } from "./parts.mjs";

const sub3 = (a, b) => add3(a, b, -1), dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** How far something has fallen after t seconds, in cm, when v is the speed at which air holds it up. */
export const fell = (t, v) => { const x = (G * t) / v; return ((v * v) / G) * (x + Math.log1p(Math.exp(-2 * x)) - Math.LN2); };
/** The push of the air as a share of the weight. It grows with the square of the speed. */
export const share = (t, v) => Math.tanh((G * t) / v) ** 2;

// ---- A paper baking cup, 5 cm across the base and 7 at the rim. Seen from 14 degrees above, like everything in this field.
const CP = Math.cos(rad(14)), SP = Math.sin(rad(14)), HIGH = 3.1, SUN = unit3([-0.62, 0.45, 0.64]), EYE = [0, CP, SP]; // x right, y toward you, z up
export const NEST = 0.42, WIDE = 3.65;
const page = (p) => [p[0], p[1] * SP - p[2] * CP];
const pleats = (N) => {
  const v = range(2 * N + 1, (k) => { const a = ((k + 0.5) / N) * (TAU / 2), s = k % 2 ? 1 : -1; return [0, 1].map((u) => { const r = lerp(2.5, 3.5, u) + s * (0.03 + 0.15 * u); return [r * Math.cos(a), r * Math.sin(a), u * HIGH]; }); });
  // The pleats at the two sides hide one another, so those are drawn one by one from the back. The rest go by tone, all at once.
  const wall = () => ({ all: [], edge: [], sides: [], tones: new Map() }), front = wall(), back = wall();
  for (let k = 0; k < 2 * N; k++) {
    const [a, b] = [v[k], v[k + 1]], mid = [a[1][0] + b[1][0], a[1][1] + b[1][1], 0]; let n = unit3(cross(sub3(b[1], a[1]), sub3(a[1], a[0]))); if (dot3(n, mid) < 0) n = n.map((c) => -c);
    const q = [a[0], b[0], b[1], a[1]].map(page), seen = dot3(n, EYE) > 0, lit = dot3(n, SUN) * (seen ? 1 : -1), w = seen ? front : back;
    const l = Math.round(14 * (seen ? lerp(-0.42, 0.3, clamp((lit + 0.5) / 1.4)) : lerp(-0.5, 0.16, clamp((lit + 0.4) / 1.3))));
    // near the base the folds are shallow, so the foot of a pleat can show when its top is hidden
    const face = (u) => { const at = (p) => p[0].map((c, i) => lerp(c, p[1][i], u)), n = cross(sub3(at(b), at(a)), sub3(a[1], a[0])); return dot3(n, EYE) * Math.sign(dot3(n, mid) || 1); };
    if (!seen) { let u = 0; while (u < 1 && face(u) > 0) u += 0.05; if (u > 0) { const up = (p) => page(p[0].map((c, i) => lerp(c, p[1][i], u))); front.sides.push([mid[1], l - 2, [q[0], q[1], up(b), up(a)]]); } }
    w.all.push(q); if (Math.abs(mid[0]) > 4) w.sides.push([mid[1], l, q]); else w.edge.push([q[2], q[3]]) && w.tones.has(l) ? w.tones.get(l).push(q) : w.tones.set(l, [q]);
  }
  for (const w of [front, back]) { w.sides.sort((a, b) => a[0] - b[0]); w.tones = [...w.tones]; }
  const rim = v.slice(0, -1).map((p) => page(p[1])), base = range(25, (i) => { const a = (i / 24) * (TAU / 2); return [2.53 * Math.cos(a), 2.53 * Math.sin(a) * SP]; });
  return { front, back, all: [...base, ...rim.slice(N - 1), rim[0]] };
};
const F = pleats(31);
/** One cup, or a stack of n: halfway between two whole numbers, the last cup is still dropping in. at: the middle of its base. pale: 1 is a print of it, left by a flash. */
export function cup(g, look, at, { n = 1, pale = 0, a = 1, shadow = 0 } = {}) {
  const v = g.env.view, px = 7 / g.px; if (a < 0.01 || at[0] < v[0] - 5 || at[0] > v[2] + 5 || at[1] < v[1] - 2 || at[1] > v[3] + 8) return;
  const N = Math.max(1, Math.ceil(n - 1e-4)), late = 1 - clamp(n - N + 1), lift = (i) => [0, -NEST * CP * i - (i && i === N - 1 ? late ** 1.5 * 5 : 0)], ink = mix(look.edge, look.marble, pale * 0.5), W = lerp(1, 0.8, pale) * Math.min(1.15, 0.6 + px / 260);
  const paper = (i) => mix(i % 2 ? look.cream : look.marble, look.cream, pale * (i % 2 ? 0 : 0.44)), fold = (q, i, l) => { const c = shade(paper(i), l / 14); g.poly(q, { fill: c, stroke: c, width: 0.5 }); };
  const wall = (w, i) => g.with({ at: lift(i) }, () => {
    g.poly(w.all, { stroke: ink, width: 2.3 * W });
    const rim = (e) => px > 60 && g.with({ at: [0, 0.7 * g.px * W] }, () => g.line(e, { stroke: shade(paper(i), 0.5), width: 1.3 * W, alpha: 0.9 }));
    const middle = () => { for (const [l, q] of w.tones) fold(q, i, l); rim(w.edge); }, sides = () => { for (const [, l, q] of w.sides) { fold(q, i, l); rim([[q[2], q[3]]]); } };
    if (w === F.back) { middle(); sides(); } else { sides(); middle(); }
  });
  g.with({ at, alpha: a }, () => {
    if (shadow) { const high = NEST * CP * (N - 1 - (N > 1 ? late : 0)); g.with({ at: [2.4, 3.2] }, () => g.poly(F.all.map((q, i) => (i > 24 ? [q[0], q[1] - high] : q)), { fill: look.shadow, alpha: 0.17 * shadow })); }
    if (N > 1 && late > 0) { wall(F.back, N - 2); g.with({ alpha: smooth(clamp((1 - late) / 0.3)) }, () => { wall(F.back, N - 1); wall(F.front, N - 1); }); } else { wall(F.back, N - 1); wall(F.front, N - 1); }
    for (let i = N - 2; i >= 0; i--) wall(F.front, i);
  });
}
/** The air a cup shoves aside while it falls h centimeters: a column as wide as the cup. Five specks for every centimeter of it. */
export function column(g, look, [x, y], h, k) {
  if (h < 0.03) return; const r = WIDE, ry = r * SP, low = range(25, (i) => { const a = (i / 24) * (TAU / 2); return [x + r * Math.cos(a), y + h + ry * Math.sin(a)]; }), c = look.sea;
  g.poly([[x + r, y], ...low, [x - r, y]], { fill: g.linear([x - r, 0], [x + r, 0], [[0, shade(c, 0.1)], [0.32, shade(c, 0.34)], [1, shade(c, -0.16)]]) });
  g.ellipse([x, y], r, ry, { fill: shade(c, 0.42) });
  g.line(range(Math.floor(h * 5), (i) => { const q = r * 0.94 * Math.sqrt(hash(i, k + 3)), a = hash(i, k + 40) * TAU, p = [x + q * Math.cos(a), y + (i + 0.5) / 5 + ry * 0.8 * (q / r) * Math.sin(a)]; return [p, [p[0] + 0.01, p[1]]]; }), { stroke: shade(c, -0.52), width: 2.6, cap: "round" });
  g.line([[x - r, y], [x - r, y + h], ...low.slice().reverse(), [x + r, y]], { stroke: look.edge, width: 0.9, alpha: 0.75 }).ellipse([x, y], r, ry, { stroke: look.edge, width: 0.8, alpha: 0.6 });
}
/** Air rushing up past something `wide` across at `at`. Each streak is as long as that air travels in a sixtieth of a second. What is in the way pushes the rest aside.
 * clear(point): how strongly to draw a streak there, 0 to 1. */
export function wind(g, look, { at: [cx, cy], wide, speed, t, n = 30, a = 1, color = look.cream, width = 1.3, clear = () => 1 }) {
  if (a < 0.01) return; const [x0, y0, x1, y1] = g.env.view, L = speed / 60, cell = Math.max(L * 2.7, 9 * g.px), reach = wide * 1.5, bins = [[], [], [], []], m = L > 26 * g.px ? 16 : 4;
  for (let i = 0; i < n; i++) { const X = lerp(x0, x1, (i + 0.2 + 0.6 * hash(i, 5)) / n) - cx, up = hash(i, 9) - t * 0.6;
    for (let id = Math.floor(-up); ; id++) {
      const y = y0 + (up + id) * cell; if (y > y1) break; if (y + L < y0 || hash(i, id + 60) < 0.38) continue;
      const line = range(m, (j) => { const q = y + (L * j) / (m - 1), h = smooth(clamp((cy + reach - q) / reach)); return [cx + Math.sign(X || 1) * Math.sqrt(X * X + wide * wide * 1.08 * h * h), q]; });
      const k = Math.round(4 * Math.min(clear(line[0]), clear(line[m >> 1]), clear(line[m - 1]))); if (k) bins[k - 1].push(line);
    } }
  bins.forEach((b, i) => b.length && g.line(b, { stroke: color, width, alpha: (a * (i + 1)) / 4, cap: L > 26 * g.px ? "round" : "butt" }));
}

// ---- The skydiver. A round parachute with 28 panels and 28 lines, as they are really made. The cloth keeps its length while it opens.
const GORES = 28, SUB = 3, ROWS = 9, CLOTH = 560, STUB = { lathe() {}, sphere() {} };
const FALLING = { lean: 80, nod: -46, armL: { swing: 74, out: 66, bend: 46, out2: 24 }, armR: { swing: 74, out: 66, bend: 46, out2: 24 }, legL: { swing: -84, out: 17, bend: 50, foot: -34 }, legR: { swing: -84, out: 17, bend: 50, foot: -34 } };
const HANGING = { lean: 4, nod: 6, armL: { swing: 158, out: 17, bend: 14, out2: 4 }, armR: { swing: 158, out: 17, bend: 14, out2: 4 }, legL: { swing: 16, out: 8, bend: 30, foot: 24 }, legR: { swing: 5, out: 6, bend: 16, foot: 30 } };
const blend = (a, b, t) => (typeof a === "number" ? lerp(a, b, t) : Object.fromEntries(Object.keys(a).map((k) => [k, blend(a[k], b[k], t)])));
/** at: the page point of the hips. open: 0 is a packed parachute, 1 is a full one. */
export function jumper(g, look, { at, open, pitch, face = -52, n = 22 }) {
  const pose = { ...blend(FALLING, HANGING, smooth(part(open, 0.06, 0.6))), face, n }, w = space(g, { yaw: 0, pitch, at }), hips = figure(STUB, look, pose).hips, k = 1.7, c = Math.cos(rad(pose.lean)), q = Math.sin(rad(pose.lean)), home = hips.map((v) => -v);
  const real = (p) => turned([(p[0] * c + p[2] * q) * k, p[1] * k, (-p[0] * q + p[2] * c) * k], [["z", face]]);
  if (open > 0) canopy(g, look, w, [1, -1].map((s) => real([-3, s * 9, 31])), open);
  figure(w, look, { ...pose, at: home });
  w.box({ at: real([-12.5, 0, 5]), size: [9.5, 30, 42], turn: [["y", pose.lean], ["z", face]], color: look.marble, layer: 0 });
  for (const s of [1, -1]) w.tube({ points: [[-7.5, 28], [-1, 33.2], [6.6, 26], [8, 12], [5, 3]].map(([x, z]) => real([x, s * 6.2, z])), r: 1.7, color: shade(look.edge, 0.12) });
  w.done();
}
const shape = (fill, cloth) => { let r = 16 * Math.min(1, fill * 3), z = 0; const out = [[r, 0]]; for (let i = 1; i <= ROWS; i++) { const f = (TAU / 4) * Math.min(1, ((i - 0.5) / ROWS / fill) ** 1.35); r += (Math.cos(f) * cloth) / ROWS; z -= (Math.sin(f) * cloth) / ROWS; out.push([r, z]); } return out; };
const FULL = shape(1, CLOTH);
function canopy(g, look, w, [a, b], open) {
  const cloth = CLOTH * smooth(part(open, 0.02, 0.42)), cord = 560 * smooth(part(open, 0, 0.45)) + 1, fill = lerp(0.05, 1, smooth(part(open, 0.34, 1)) ** 1.25), P = shape(fill, Math.max(1, cloth)), hem = P[ROWS][0], mid = a.map((v, i) => (v + b[i]) / 2), rise = smooth(part(open, 0, 0.12)), top = mid[2] + 34 * rise + Math.sqrt(Math.max(1, cord * cord - hem * hem)) - P[ROWS][1];
  const M = GORES * SUB, pts = P.map(([r, z], i) => { const chord = (TAU * r) / GORES, full = ((TAU * FULL[i][0]) / GORES) * 1.05 * (cloth / CLOTH), puff = Math.min(full * 0.3, chord * Math.sqrt(0.375 * Math.max(0, full / Math.max(1, chord) - 1))); return range(M, (m) => { const u = (m % SUB) / SUB, up = Math.sin(u * TAU * 0.5), th = ((m - (m % SUB) + SUB * u) / M) * TAU + 0.11, R = r + puff * up; return [mid[0] + R * Math.cos(th), mid[1] + R * Math.sin(th), top + z + up * (i / ROWS) ** 5 * hem * 0.075]; }); });
  const p2 = pts.map((row) => row.map((p) => w.p(p))), angle = (j) => (j / GORES) * TAU + 0.11, near = (th) => Math.cos(th) * w.eye[0] + Math.sin(th) * w.eye[1], low = [mid[0], mid[1], top + P[ROWS][1]];
  // each panel is drawn whole, the far ones first
  const panels = range(GORES, (j) => {
    const c = j % 2 ? "cream" : "marble", out = new Map(), inn = new Map();
    for (let i = 0; i < ROWS; i++) for (let m = j * SUB; m < (j + 1) * SUB; m++) {
      const e = (m + 1) % M, A = pts[i][m], n = unit3(cross(sub3(pts[i][e], A), sub3(pts[i + 1][m], A))).map((v) => -v), N = dot3(n, sub3(A, low)) < 0 ? n.map((v) => -v) : n, seen = dot3(N, w.eye) > 0, l = dot3(N, w.light);
      // outside, cloth is lit by the sun. Inside, it glows where the sun strikes the other side
      const tone = Math.round(16 * (seen ? lerp(-0.4, 0.24, clamp((l + 0.35) / 1.35)) : lerp(-0.5, -0.04, clamp((l + 0.25) / 1.2)))), map = seen ? out : inn, q = [p2[i][m], p2[i][e], p2[i + 1][e], p2[i + 1][m]]; map.has(tone) ? map.get(tone).push(q) : map.set(tone, [q]);
    }
    return { j, c, out, inn, d: near(angle(j + 0.5)) };
  }).sort((a, b) => a.d - b.d);
  const lay = (map, c, warm) => { for (const [l, q] of map) { const k = shade(warm && c === "cream" ? mix(look.cream, look.wood, 0.34) : look[c], (l + (warm && c === "cream" ? 2 : 0)) / 16); g.poly(q, { fill: k, stroke: k, width: 0.6 }); } }, seams = (j) => g.line([j, (j + 1) % GORES].map((q) => range(ROWS + 1, (i) => p2[i][q * SUB])), { stroke: look.edge, width: 0.7, alpha: 0.5 });
  const lines = (yes, al) => g.line(range(GORES, (j) => { const th = angle(j), e = [a, b][dot3(sub3(a, mid), [Math.cos(th), Math.sin(th), 0]) > 0 ? 0 : 1]; return [p2[ROWS][j * SUB], w.p(add3(e, [Math.cos(th) * 5, Math.sin(th) * 5, 34 * rise])), w.p(e)]; }).filter((_, j) => yes(near(angle(j)) > 0)), { stroke: look.cream, width: 0.9, alpha: al });
  for (const { j, c, inn } of panels) if (inn.size) { lay(inn, c, true); seams(j); } lines((k) => !k, 0.6);
  for (const { j, c, out } of panels) if (out.size) { lay(out, c); seams(j); }
  g.line([...p2[ROWS], p2[ROWS][0]], { stroke: look.edge, width: 1.2 }); lines((k) => k, 0.95);
}
