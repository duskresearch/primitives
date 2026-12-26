// The bookcase and the building for shear-wall.mjs, and the arithmetic of a five-story frame on shaking ground.
import { TAU, add, clamp, hash, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { DEPTH, force, person } from "./parts.mjs";

// ---- Shaking -----------------------------------------------------------------------------------------------------------------
// Five floors of 75 tons, stacked on columns that act as sideways springs. A story with a wall in it is about twelve times stiffer.
// Those two numbers give a sway of about 1 second for the bare frame and 0.3 seconds with the wall, which is usual for five stories of concrete.
export const N = 5, RISE = 300, EX = 10; // EX: how many times too big the lean is drawn
const MASS = 75e3, FRAME = 3.3e7, WALL = 3.6e8, STEP = 0.01, BEAT = 0.85, SHAKE = 4.25, AMP = 0.027;
export const LONG = 7;
/** How far the ground has moved, in meters: five sways of up to 2.7 cm. */
export const groundAt = (t) => (t <= 0 || t >= SHAKE ? 0 : AMP * Math.sin((Math.PI * t) / SHAKE) * Math.sin((TAU * t) / BEAT));
const jolt = (t) => (groundAt(t + 1e-3) - 2 * groundAt(t) + groundAt(t - 1e-3)) / 1e-6;
const memo = {};
/** Movement of each floor over the ground, every hundredth of a second, with a wall in stories foot to top. Newmark's method. */
function run(foot, top) {
  const key = `${foot}-${top}`; if (memo[key]) return memo[key];
  const k = range(N, (i) => FRAME + (i >= foot && i < top ? WALL : 0)), I = range(N), K = I.map((i) => I.map((j) => (i === j ? k[i] + (k[i + 1] ?? 0) : Math.abs(i - j) === 1 ? -k[Math.max(i, j)] : 0))), C = K.map((r, i) => r.map((v, j) => v * 0.0029 + (i === j ? 0.31 * MASS : 0)));
  const S = K.map((r, i) => [...r.map((v, j) => (i === j ? MASS : 0) + (STEP / 2) * C[i][j] + (STEP * STEP * v) / 4), ...I.map((j) => +(i === j))]);
  for (const i of I) { const p = S[i][i]; S[i] = S[i].map((v) => v / p); for (const r of I) if (r !== i) { const f = S[r][i]; S[r] = S[r].map((v, j) => v - f * S[i][j]); } }
  let u = I.map(() => 0), v = [...u], a = [...u]; const out = [], dot = (r, x) => r.reduce((q, c, j) => q + c * x[j], 0);
  for (let n = 0; n * STEP <= LONG; n++) { out.push(u); const U = u.map((x, i) => x + STEP * v[i] + (STEP * STEP * a[i]) / 4), V = v.map((x, i) => x + (STEP * a[i]) / 2), P = I.map((i) => -MASS * jolt((n + 1) * STEP) - dot(K[i], U) - dot(C[i], V)), A = I.map((i) => dot(S[i].slice(N), P)); u = U.map((x, i) => x + (STEP * STEP * A[i]) / 4); v = V.map((x, i) => x + (STEP * A[i]) / 2); a = A; }
  return (memo[key] = { out, k });
}
/** The moment when a building leans furthest to the right, for still pictures. */
export function furthest(foot, top) { const { out } = run(foot, Math.max(foot, top)); let best = 0, n = 0; out.forEach((u, i) => { const d = Math.max(...u); if (i * STEP < LONG - 1.5 && d > best) { best = d; n = i; } }); return n * STEP; }
/** t seconds into the shaking: { ground, floors (six, the first is the ground floor), edge: tons in the wall's edge at each floor }. Meters. */
export function shaken(t, foot = 0, top = 0) {
  if (!(t > 0) || t >= LONG) return { ground: 0, floors: Array(N + 1).fill(0), edge: Array(N + 1).fill(0) };
  const { out, k } = run(foot, Math.max(foot, top)), i = Math.min(out.length - 2, Math.floor(t / STEP)), f = t / STEP - i, calm = 1 - part(t, LONG - 1.5, LONG), u = out[i].map((x, j) => lerp(x, out[i + 1][j], f) * calm);
  // each story hands down the sideways push of all the floors above it, and the wall answers with a pull on one edge and a push on the other
  const push = u.map((x, j) => (k[j] - FRAME) * (x - (j ? u[j - 1] : 0))), edge = range(N + 1, (z) => push.reduce((q, p, j) => q + (j >= z ? p * 3 : 0), 0) / 5 / 9810);
  return { ground: groundAt(t), floors: [0, ...u], edge };
}
/** Part of the way, k, from one movement to another. */
export const between = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : { ground: a.ground, floors: a.floors.map((v, i) => lerp(v, b.floors[i], k)), edge: a.edge.map((v, i) => lerp(v, b.edge[i], k)) });
/** The same as shaken, for a wall that begins or ends part of the way up a story. */
export function motion(t, foot, top) { const a = Math.floor(foot), b = Math.floor(top), row = (i) => (top > b ? between(shaken(t, i, b), shaken(t, i, b + 1), top - b) : shaken(t, i, b)); return foot > a ? between(row(a), row(a + 1), foot - a) : row(a); }

// ---- The building ------------------------------------------------------------------------------------------------------------
export const WIDE = 1500, BACK = 480, POSTS = [18, 506, 994, 1482], CASE = [226, -621]; // CASE: page point of the bookcase, on the third floor
export const SLAB = 26;
const BAY = [506, 994];
/** Page point of [x, y, z] in a building whose floors have moved. Columns bend like an S, a wall leans straight. */
const bent = (u, foot, top) => (x, y, z) => { const i = clamp(Math.floor(z / RISE), 0, N - 1), s = clamp((z - i * RISE) / (RISE - SLAB), 0, 1), k = lerp(smooth(s), s, clamp(Math.min(i + 1, top) - Math.max(i, foot))); return [x + (z <= 0 ? 0 : lerp(u[i], u[i + 1], k)) + y * DEPTH[0], -z + y * DEPTH[1]]; };
const up = range(9, (i) => i / 8);
/** o: { floors: movement in drawn units, foot, top: where the wall begins and ends (they can be part of the way up a story, and equal when there is none), edge, t, calm, inside } */
export function building(g, look, o) {
  const { floors: u, foot = 0, top = 0, edge, t = 0, calm = 1 } = o, P = bent(u, foot, top), E = look.edge, pale = mix(look.linen, look.ground, 0.35), upright = (x, y, i) => up.map((s) => P(x, y, i * RISE + s * (RISE - SLAB)));
  const crate = (x, y, z, w, d, h, color, i) => { const b = u[i], q = (a, c, e) => [a + b + c * DEPTH[0], -z - e + c * DEPTH[1]]; g.poly([q(x + w, y, 0), q(x + w, y + d, 0), q(x + w, y + d, h), q(x + w, y, h)], { fill: shade(color, -0.32), stroke: E, width: 0.8 }).poly([q(x, y, h), q(x + w, y, h), q(x + w, y + d, h), q(x, y + d, h)], { fill: shade(color, 0.22), stroke: E, width: 0.8 }).poly([q(x, y, 0), q(x + w, y, 0), q(x + w, y, h), q(x, y, h)], { fill: color, stroke: E, width: 0.8 }); };
  const who = (x, i, k) => person(g, look, [x + u[i] + 60, -i * RISE - 35], k);
  for (let i = 0; i < N; i++) {
    const z = i * RISE; floor(g, look, i, u[i], 0);
    // the far wall and its windows, then the inside of the left wall
    g.poly([...upright(0, BACK, i), ...upright(WIDE, BACK, i).reverse()], { fill: pale });
    for (let b = 0; b < 3; b++) for (const e of [0, 1]) { const x = 90 + b * 488 + e * 190, pane = (x0, x1, z0, z1) => [P(x0, BACK, z + z0), P(x1, BACK, z + z0), P(x1, BACK, z + z1), P(x0, BACK, z + z1)]; if (i === 0 && b !== 1) { if (!e) g.poly(pane(x, x + 300, 0, 215), { fill: mix(look.slate, look.linen, 0.62), stroke: E, width: 0.8, alpha: 0.9 }); continue; } g.poly(pane(x, x + 120, 85, 215), { fill: mix(look.slate, look.linen, 0.55), stroke: E, width: 0.8 }).line([[P(x + 60, BACK, z + 85), P(x + 60, BACK, z + 215)], [P(x, BACK, z + 168), P(x + 120, BACK, z + 168)]], { stroke: look.linen, width: 1.2 }); }
    g.poly([...upright(20, 0, i), ...upright(20, BACK, i).reverse()], { fill: mix(look.stone, look.edge, 0.22) });
    // rooms
    const wood = look.timber, dark = shade(look.timber, -0.35);
    if (i === 0) { crate(120, 240, 0, 190, 60, 92, dark, 0); who(1180, 0, { face: -1, step: 0.6, coat: look.brick }); crate(1290, 200, 0, 70, 70, 60, look.brick, 0); }
    if (i === 1) { for (const x of [110, 280]) crate(x, 200, z, 10, 80, 72, dark, 1); crate(96, 190, z + 72, 210, 100, 7, wood, 1); crate(345, 200, z, 45, 50, 46, dark, 1); crate(1060, 180, z, 260, 150, 42, look.linen, 1); crate(1050, 170, z, 12, 170, 90, dark, 1); crate(1066, 190, z + 42, 60, 120, 13, look.slate, 1); }
    if (i === 2) { who(370, 2, { face: -1, step: 0.02 }); crate(1080, 260, z, 150, 60, 125, look.iron, 2); crate(1080, 215, z + 70, 150, 50, 8, look.linen, 2); crate(1130, 130, z, 50, 40, 48, dark, 2); }
    if (i === 3) { crate(90, 220, z, 230, 90, 42, look.brick, 3); crate(90, 290, z + 42, 230, 26, 46, look.brick, 3); who(1230, 3, { face: 1, step: 0.55, coat: look.timber }); crate(1060, 260, z, 90, 70, 80, wood, 3); }
    if (i === 4) { crate(120, 230, z, 170, 80, 60, look.linen, 4); crate(1090, 220, z, 200, 90, 74, wood, 4); crate(1150, 240, z + 74, 34, 34, 34, look.slate, 4); who(330, 4, { face: 1, step: 0.02, coat: look.slate }); }
    o.inside?.(i, u[i]);
    // the outside of the right wall
    const R = (y, s) => P(WIDE, y, z - (i ? SLAB : 0) + s * (i ? RISE : RISE - SLAB)); g.poly([R(0, 0), R(BACK, 0), R(BACK, 0.5), R(BACK, 1), R(0, 1), R(0, 0.5)], { fill: mix(shade(look.stone, -0.36), look.timber, 0.1), stroke: E, width: 0.9 });
    for (const y of [90, 290]) g.poly([R(y, 0.36), R(y + 110, 0.36), R(y + 110, 0.76), R(y, 0.76)], { fill: shade(look.slate, -0.3), stroke: E, width: 0.8 });
  }
  floor(g, look, N, u[N], 0);
  for (let i = 0; i <= N; i++) { const x = u[i], z = i * RISE; if (i) g.rect(x - 14, -z, WIDE + 28, SLAB, { fill: shade(look.stone, -0.03), stroke: E, width: 1.1 }); if (i < N) for (const p of POSTS) g.poly([...upright(p - 18, 0, i), ...upright(p + 18, 0, i).reverse()], { fill: look.stone, stroke: E, width: 1.1 }); }
  if (top - foot > 0.01) panel(g, look, P, foot, top, edge, t, calm);
}
/** The top of one floor, seen from a little above. */
export function floor(g, look, i, dx, from, to = WIDE, ahead = 0) { if (ahead) g.rect(from, -i * RISE, to - from, ahead, { fill: mix(look.timber, look.linen, 0.55) }).line(range(Math.floor(ahead / 12), (k) => [[from, -i * RISE + k * 12], [to, -i * RISE + k * 12]]), { stroke: look.edge, width: 0.6, alpha: 0.28 }); const z = -i * RISE, q = [[from + dx, z], [to + dx, z], [to + dx + BACK * DEPTH[0], z + BACK * DEPTH[1]], [from + dx + BACK * DEPTH[0], z + BACK * DEPTH[1]]], c = i === N ? shade(look.stone, -0.12) : mix(look.timber, look.linen, 0.55); g.poly(q, { fill: c, stroke: ahead ? null : look.edge, width: 0.9 }); if (ahead) g.line([q[3], q[2]], { stroke: look.edge, width: 0.9 }); if (i < N) g.line(range(5, (k) => { const s = (k + 1) / 6; return [add(q[0], [DEPTH[0] * BACK * s, DEPTH[1] * BACK * s]), add(q[1], [DEPTH[0] * BACK * s, DEPTH[1] * BACK * s])]; }), { stroke: look.edge, width: 0.6, alpha: 0.28 }); }
/** The shear wall: poured concrete, with the round holes that the molds leave. Its edges carry the push and the pull. */
function panel(g, look, P, foot, top, edge, t, calm) {
  const z0 = foot * RISE - lerp(90, SLAB, clamp(foot)), z1 = top * RISE, zs = [z0, ...range(N * 6, (k) => k * 50).filter((z) => z > z0 && z < z1), z1], side = (x) => zs.map((z) => P(x, 0, z)), c = shade(look.stone, -0.14);
  g.poly([...side(BAY[0] - 18), ...side(BAY[1] + 18).reverse()], { fill: c, stroke: look.edge, width: 1.4 });
  const seams = []; for (let z = 0; z < z1 - 10; z += 150) if (z > z0 + 10) seams.push([P(BAY[0] - 18, 0, z), P(BAY[1] + 18, 0, z)]); for (let k = 1; k < 4; k++) seams.push(zs.map((z) => P(lerp(488, 1012, k / 4), 0, z))); g.line(seams, { stroke: look.edge, width: 0.8, alpha: 0.4 });
  for (let z = 38; z < z1 - 8; z += 75) if (z > z0 + 8) for (let k = 0; k < 8; k++) g.circle(P(lerp(488, 1012, (k + 0.5) / 8), 0, z), 5, { fill: shade(c, -0.45), stroke: shade(c, 0.4), width: 0.8 });
  if (!edge || foot > 0.3) return;
  // tons are large here, so the bands are drawn at a sixth of the usual width. They go when the wall lifts off its footing
  const held = 1 - clamp(foot / 0.3);
  for (const [x, sign] of [[BAY[0] + 14, 1], [BAY[1] - 14, -1]]) { const n = Math.max(2, Math.round(top * 6)), pts = range(n + 1, (k) => P(x, 0, lerp(z1, z0 + 10, k / n))), tons = range(n + 1, (k) => { const z = clamp(lerp(z1, z0 + 10, k / n) / RISE, 0, N), i = Math.min(N - 1, Math.floor(z)); return sign * held * lerp(edge[i], edge[i + 1], z - i); }), f = tons.at(-1); force(g, look, pts, { tons, pull: f > 0, t, scale: 0.16, alpha: calm * clamp(Math.abs(f) / 14), marks: false }); }
}

// ---- The bookcase ------------------------------------------------------------------------------------------------------------
export const CW = 100, CH = 204, SHELF = [6, 55, 104, 153, 201], TK = 3.4, CD = 30; // centimeters. SHELF: the top of every board but the last, which is the lid
const quad = (a, b, c, n = 8) => range(n + 1, (i) => { const t = i / n, u = 1 - t; return a.map((_, j) => u * u * a[j] + 2 * u * t * b[j] + t * t * c[j]); });
const book = (look, n) => [look.brick, look.slate, shade(look.timber, -0.3), look.iron, look.linen, mix(look.earth, look.edge, 0.25), shade(look.slate, -0.35), mix(look.brick, look.linen, 0.45)][Math.floor(hash(n, 61) * 8)];
/** Books for one shelf: [width, height, color, bands]. */
const ROWS = range(4, (r) => { const out = []; let x = 0, n = r * 40; const full = [80, 88, 74, 84][r]; while (x < full) { const w = 2.4 + hash(n, 3) * 3.6; out.push([w, 23 + hash(n, 9) * 17, n, hash(n, 5)]); x += w; n++; } return out; }), ALL = ROWS.reduce((q, l) => q + l.length, 0);
/** lean: how far the top has moved for every unit of height. sheet: the board on the back, which comes down from above. books: how many are left, and they go one at a time. ovals: how far the circles on the sheet have been drawn. */
export const casePoint = (lean, x, z, y = 0) => [x + lean * z + y * DEPTH[0], -z + y * DEPTH[1]];
export function bookcase(g, look, o = {}) {
  const { lean = 0, sheet = 0, books = 1, ovals = 0, plant = 1 } = o, P = (x, z, y) => casePoint(lean, x, z, y), wood = look.timber, E = look.edge, ln = { stroke: E, width: g.px < 0.55 ? 1.1 : 0.7 }, top = CH;
  if (sheet > 0) { const drop = (1 - phase(sheet, 0.1, 0.9)) * 330, q = [P(0, 2, CD), P(CW, 2, CD), P(CW, top, CD), P(0, top, CD)].map((p) => add(p, [0, -drop])); g.poly(q, { fill: mix(look.linen, look.timber, 0.16), ...ln }); }
  if (ovals > 0) for (let i = 0; i < 4; i++) oval(g, look, lean, i, ovals, o.near);
  g.poly([P(TK, 0), P(TK, 0, CD), P(TK, top, CD), P(TK, top)], { fill: shade(wood, -0.36), ...ln });
  for (let i = 0; i < 5; i++) {
    const z = SHELF[i] + (i === 4 ? 3 : 0), a = i === 4 ? 0 : TK, b = CW - a; g.poly([P(a, z), P(b, z), P(b, z, CD), P(a, z, CD)], { fill: shade(wood, 0.24), ...ln });
    if (i === 4) break; const gone = Math.round((1 - books) * ALL) - ROWS.slice(i + 1).reduce((q, l) => q + l.length, 0); if (gone < ROWS[i].length) row(g, look, ROWS[i], P(TK, z, 4), P(b, z, 4), Math.atan(lean), gone);
    g.poly([P(a, z - TK), P(b, z - TK), P(b, z), P(a, z)], { fill: wood, ...ln });
  }
  g.poly([P(CW, 0), P(CW, 0, CD), P(CW, top, CD), P(CW, top)], { fill: shade(wood, -0.34), ...ln });
  for (const x of [0, CW - TK]) g.poly([P(x, 0), P(x + TK, 0), P(x + TK, top - TK), P(x, top - TK)], { fill: shade(wood, 0.05), ...ln });
  g.poly([P(0, top - TK), P(CW, top - TK), P(CW, top), P(0, top)], { fill: wood, ...ln });
  if (plant > 0) g.with({ at: P(74, top, 14), alpha: plant }, () => { for (let k = 0; k < 11; k++) { const f = -Math.PI / 2 + (k / 10 - 0.5) * 2.7, l = 17 + hash(k, 8) * 14, e = [Math.cos(f) * l, -13 + Math.sin(f) * l * 0.9]; const m = [e[0] * 0.5, e[1] * 0.72 - 5], side = (d) => quad([0, -13], add(m, [d * 3, d * 1.5]), e, 8); g.poly([...side(1), ...side(-1).reverse()], { fill: k % 2 ? look.slate : shade(look.slate, -0.28), stroke: E, width: 0.7 }); } g.poly([[-8, -13], [9, -13], [6.5, 0], [-5.5, 0]], { fill: look.brick, ...ln }).rect(-9, -16, 19, 4, { fill: shade(look.brick, 0.18), ...ln }); });
}
/** One row of books. They fall over with the case, each against the next. gone: how many have been taken away. */
function row(g, look, list, A, B, tip, gone) {
  const side = tip >= 0 ? 1 : -1, c = Math.cos(tip), s = Math.sin(tip), total = list.reduce((q, b) => q + b[0], 0) / c; let x = tip >= 0 ? B[0] - total - 0.6 : A[0] + 0.6;
  if (Math.abs(tip) < 0.004) x = A[0] + 0.6; else { const slack = B[0] - A[0] - 1.2 - total, k = clamp(Math.abs(tip) / 0.2); x = A[0] + 0.6 + (side > 0 ? slack * k : 0); }
  const fine = g.px < 0.55, line = fine ? { stroke: look.edge, width: 0.8 } : {};
  for (const [w, h, n, m] of list) {
    if (gone-- > 0) { x += w / c; continue; }
    const y = A[1], L = x, R = x + w / c, T = [15 * DEPTH[0], 15 * DEPTH[1]], col = book(look, n), P4 = [[L, y], [R, y], [R + h * s, y - h * c], [L + h * s, y - h * c]];
    if (fine) g.poly([P4[1], add(P4[1], T), add(P4[2], T), P4[2]], { fill: shade(col, -0.4), ...line });
    g.poly([P4[3], P4[2], add(P4[2], T), add(P4[3], T)], { fill: shade(look.linen, -0.05), ...line }).poly(P4, { fill: col, ...line }); x = R;
    if (fine) { const cut = (v) => [add(P4[0], [h * v * s, -h * v * c]), add(P4[1], [h * v * s, -h * v * c])]; g.line(m > 0.5 ? [cut(0.78), cut(0.84)] : [cut(0.2), cut(0.86)], { stroke: n % 3 && col !== look.linen ? look.linen : look.edge, width: 1.1, alpha: 0.7 }); }
  }
}
/** The circle on the sheet, stretched by the lean, with the true circle dotted behind it. */
export const OVAL = 18.5;
export const ovalAt = (i) => (SHELF[i] + SHELF[i + 1] - TK) / 2;
function oval(g, look, lean, i, a, near) {
  const z = ovalAt(i), M = casePoint(lean, CW / 2, z, CD), pts = range(60, (k) => { const f = (k / 60) * TAU, v = Math.sin(f) * OVAL; return [M[0] + Math.cos(f) * OVAL + lean * v, M[1] - v]; });
  const line = { stroke: look.ink, width: near ? 2.4 : 1.6 }, n = Math.round(a * 60); if (near && Math.abs(lean) > 0.01) g.circle(M, OVAL, { stroke: look.ink, width: 1.4, dash: [2, 5], alpha: 0.7 * a });
  g.poly(pts, { fill: alpha(look.linen, 0.8 * part(a, 0.6, 1)) }); if (n >= 60) g.poly(pts, line); else if (n > 1) g.line(pts.slice(0, n), line);
}
/** Directions and lengths of the oval's long and short axes for a lean. */
export function axes(lean) { const f = 0.5 * Math.atan2(2 * lean, lean * lean), k = Math.sqrt(1 + (lean * lean) / 4); return { long: [Math.cos(f), -Math.sin(f)], short: [Math.sin(f), Math.cos(f)], big: OVAL * (k + Math.abs(lean) / 2), small: OVAL * (k - Math.abs(lean) / 2) }; }
