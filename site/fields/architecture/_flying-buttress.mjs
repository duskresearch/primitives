// The church of the flying-buttress page: its sizes, the path its weight takes, and how it is drawn.
// Centimeters. x = 0 is the middle of the nave, z is up. Every weight below is stone (2.3 tons a cubic meter) at the sizes drawn.
import { TAU, clamp, cubic, hash, lerp, phase, polar, range, spread, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { block, stone, wall } from "./parts.mjs";

export const C = 150, R0 = 620, R1 = 680, SPRING = 1240, WALL = [470, 590], TOP = 1900, PIER = 1060, SHOULDER = 1130, BAY = 420, FLOOR = 0;
export const AX = (WALL[0] + WALL[1]) / 2;
const mid = (R0 + R1) / 2, G = 9.81, REACH = PIER - WALL[1], Z0 = 695; // the half arch is a quarter circle about [WALL[1], Z0]
const coping = (x) => lerp(1400, SHOULDER, (x - WALL[1]) / REACH), under = (x) => Z0 + Math.sqrt(Math.max(0, REACH ** 2 - (x - WALL[1]) ** 2));

// ---- The path of the weight. Each list is [x, z, tons]
const crownAt = Math.acos(C / mid), ringPts = range(61, (i) => { const a = crownAt * (1 - i / 60); return [-C + mid * Math.cos(a), SPRING + mid * Math.sin(a)]; });
const loads = range(60, (i) => { const [a, b] = [ringPts[i], ringPts[i + 1]], L = Math.hypot(a[0] - b[0], a[1] - b[1]) / 100, z = ((a[1] + b[1]) / 2 - SPRING) / (ringPts[0][1] - SPRING); return { x: (a[0] + b[0]) / 2, w: L * (1.2 + 2.25 * Math.max(0, 1 - z / 0.6)) }; }); // ribs and web, and the rubble packed behind the lower part
/** Among all the lines the push could take through the ring, the one that stays nearest its middle. */
const best = (() => {
  let win = null;
  for (let H = 2; H < 8; H += 0.05) for (let d = -30; d <= 30; d += 3) {
    let v = 0.56, z = ringPts[0][1] + d, x = 0, off = Math.abs(d); const line = [[0, z, H]];
    for (const s of loads) { z -= (v / H) * (s.x - x); x = s.x; v += s.w; line.push([x, z, Math.hypot(H, v)]); if (z > SPRING + 76) off = Math.max(off, Math.abs(Math.hypot(x + C, z - SPRING) - mid)); }
    if (!win || off < win.off) win = { off, H, V: v, line };
  }
  const [x, z] = win.line.at(-1), land = z - ((AX - x) * win.V) / win.H; return { ...win, line: [...win.line, [AX, land, Math.hypot(win.H, win.V)]], land };
})();
export const H = best.H, V = best.V, LAND = best.land, vaultLine = best.line;
const wallW = (WALL[1] - WALL[0]) / 100 * 0.45 * 2.3, above = 1.5 + wallW * (TOP - LAND) / 100; // tons for each meter of height, and what stands above the landing point
export const wallTons = (z) => (z > LAND ? 1.5 + wallW * (TOP - z) / 100 : above + V + wallW * (LAND - z) / 100);
/** Down the wall when nothing outside holds it: the sideways push shifts the line out, a little more with every step down. */
export const leakLine = range(61, (i) => { const z = lerp(LAND, 0, i / 60), n = wallTons(z); return [AX + (H * (LAND - z)) / n, z, n]; });
export const leaves = leakLine.findIndex((p) => p[0] > WALL[1]);
export const wallLine = range(31, (i) => { const z = lerp(LAND, 0, i / 30); return [AX, z, wallTons(z)]; });
export const roofLine = range(9, (i) => { const z = lerp(TOP, LAND, i / 8); return [AX, z, 1.5 + wallW * (TOP - z) / 100]; }); // the wall above the place where the ceiling lands
// across: level where it starts, steeper as the arch adds its own weight
const FLY = 50, THIN = 34; let fv = 0, fz = LAND; const flyRaw = [[AX, LAND, H]];
for (let i = 1; i <= 48; i++) { const x = WALL[1] + (REACH * (i - 0.5)) / 48, dw = ((coping(x) - under(x)) / 100) * (REACH / 48 / 100) * (THIN / 100) * 2.3; fv += dw / 2; fz -= (fv / H) * (REACH / 48); fv += dw / 2; flyRaw.push([WALL[1] + (REACH * i) / 48, fz, Math.hypot(H, fv)]); }
export const flyLine = flyRaw, ENTER = fz, FV = fv;
/** Down a pier B cm wide. Its weight joins the push block by block and turns it toward the ground. The upper stretch is one smooth bend from the half arch into the computed line, never flatter than it came in. */
export function pierLine(B) {
  const w = (B / 100) * (FLY / 100) * 2.3, xc = PIER + B / 2, spike = 2.6 * (B / 320), at = (z) => { const own = spike + (w * (SHOULDER - z)) / 100, n = FV + own; return [(FV * PIER + own * xc + H * (ENTER - z)) / n, z, n]; };
  const a = flyLine.at(-1), came = (a[0] - flyLine.at(-3)[0]) / (flyLine.at(-3)[1] - a[1]); let z0, meet;
  for (let d = 120; d < ENTER - 150; d += 6) { z0 = ENTER - d; const p = at(z0), s = (at(z0 - 5)[0] - p[0]) / 5; meet = (p[0] - a[0] - s * d) / (came - s); if (meet < d * 0.5) break; }
  const b = at(z0), c = [a[0] + came * meet, a[1] - meet], near = (p) => [lerp(p[0], c[0], 0.67), lerp(p[1], c[1], 0.67)], bend = cubic(a.slice(0, 2), near(a), near(b), b.slice(0, 2), 20).map((q, i) => [...q, lerp(a[2], b[2], i / 20)]), pts = range(31, (i) => at(lerp(z0, 0, i / 30)));
  return { line: [...bend, ...pts.slice(1)], foot: pts.at(-1)[0], out: pts.at(-1)[0] - (PIER + B) };
}

// ---- What happens when nothing holds the wall. Seconds since it was let go
const T = 4.6, DT = 0.01, STOP = Math.atan((PIER - WALL[1]) / SHOULDER), tips = (() => {
  let a = 0, v = 0; const out = [], M = wallTons(0) - V, h = TOP / 100, I = (M * (h * h + 1.44)) / 3; // a block turning about its outer edge
  for (let t = 0; t <= T; t += DT) { out.push(a); const push = a < 0.05 ? H * (LAND / 100) + 0 : 0, hold = (M * 0.6 + (a < 0.05 ? V * 0.65 : 0)) * Math.cos(a); v += ((G * (push - hold + M * (h / 2) * Math.sin(a))) / I) * DT; a += v * DT; if (a > STOP) { a = STOP; v *= -0.18; } }
  return out;
})();
export const lean = (t) => { const i = clamp(t / DT, 0, tips.length - 1.001), k = Math.floor(i); return lerp(tips[k], tips[k + 1], i - k); };
const N = 9, KEY = Math.acos((C + 34) / R1), stones = range(N, (i) => { const a = (KEY * i) / N, b = (KEY * (i + 1)) / N, arc = (r, p, q) => range(5, (j) => { const t = lerp(p, q, j / 4); return [-C + r * Math.cos(t), SPRING + r * Math.sin(t)]; }); return { shape: [...arc(R0, a, b).reverse(), ...arc(R1, a, b)], c: [-C + mid * Math.cos((a + b) / 2), SPRING + mid * Math.sin((a + b) / 2)], u: (i + 0.5) / N }; });
const keyIn = [-C + R0 * Math.cos(KEY), SPRING + R0 * Math.sin(KEY)], keyOut = [-C + R1 * Math.cos(KEY), SPRING + R1 * Math.sin(KEY)], tip = SPRING + Math.sqrt(R0 ** 2 - C ** 2);
const boss = [[-keyIn[0], keyIn[1]], [-26, tip - 34], [26, tip - 34], keyIn, keyOut, [0, keyOut[1] + 14], [-keyOut[0], keyOut[1]]];
/** Where a vault stone is t seconds into the fall: shift and turn. It rides the spreading wall, then drops. */
function drop(c, u, side, t, seed, one) {
  const sway = (q) => Math.sin(lean(q)) * LAND, share = one ? 0.5 + side * 0.5 * (1 - u) : side * (1 - u), t0 = 1.35 - u * 0.55 + hash(seed, 3) * 0.12, ride = Math.min(t, t0), sag = sway(ride) * (0.25 + 0.55 * u), s = Math.max(0, t - t0);
  const rest = 26 + hash(seed, 5) * 30 + (hash(seed, 6) > 0.55 ? 52 : 0), z = Math.max(rest, c[1] - sag - 490 * s * s), fallen = Math.sqrt(Math.max(0, c[1] - sag - rest) / 490);
  return { at: [share * sway(ride) + spread(seed, 7) * 60 * Math.min(s, fallen), z - c[1]], rot: spread(seed, 8) * 1.5 * Math.min(s, fallen) + side * lean(ride) * (1 - u) * 1.2, loose: s > 0 };
}

// ---- Drawing. The view can swing around to show the outer wall: D is where one unit of depth goes on the page
export const depthAt = (swing) => [lerp(0.24, 0.7, swing), lerp(-0.14, -0.17, swing)];
export function yardOf(g, D) {
  const ty = Math.atan(D[0]), tp = Math.atan(-D[1] * Math.cos(ty)), m = [1 / Math.cos(ty), (-Math.sin(ty) * Math.tan(tp)) / Math.cos(ty), 0, 1 / Math.cos(tp)], w = space(g, { yaw: (-ty * 180) / Math.PI, pitch: (tp * 180) / Math.PI }), done = w.done;
  w.done = () => { const c = g.ctx; c.save(); c.transform(...m, 0, 0); done(); c.restore(); return w; }; return w;
}
/** A window in a wall that runs away from you: two lights and a round one under a pointed head. */
function windowAt(g, look, put, a, b, z0, z1, fade, fine) {
  const m = (a + b) / 2, half = (b - a) / 2, zs = z1 - half * 1.5, head = (k, n = 9) => { const r = half * k, h = r * 1.5; return [...range(n, (i) => { const u = i / (n - 1); return [m - r + r * u, zs + h * Math.sin((u * Math.PI) / 2) ** 0.9]; }), ...range(n, (i) => { const u = 1 - i / (n - 1); return [m + r - r * u, zs + h * Math.sin((u * Math.PI) / 2) ** 0.9]; })]; }, all = [[a, z0], ...head(1), [b, z0]], lead = mix(look.edge, look.ground, fade * 0.8), pale = (c) => mix(c, look.ground, fade);
  g.poly(all.map(put), { fill: pale(shade(look.stone, -0.32)), stroke: lead, width: 1 });
  const inner = [[a + 16, z0 + 12], ...head(0.86), [b - 16, z0 + 12]].map(put), tint = [look.linen, mix(look.timber, look.linen, 0.45), mix(look.slate, look.linen, 0.35), mix(look.timber, look.linen, 0.15), mix(look.brick, look.linen, 0.4)];
  g.poly(inner, { fill: pale(mix(look.timber, look.linen, 0.55)) });
  g.with({ clip: inner }, () => {
    const rows = Math.round((z1 - z0) / 34), cols = 8, dx = (b - a) / cols, dz = (z1 - z0) / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = a + c * dx, z = z0 + r * dz, k = hash(r * 11 + c, 41); g.poly([[x + dx / 2, z], [x + dx, z + dz / 2], [x + dx / 2, z + dz], [x, z + dz / 2]].map(put), { fill: pale(tint[Math.floor(k * 5)]) }); }
    if (fine) g.line(range(rows * 2 + cols, (i) => [[a, z0 + (i - cols) * dz], [b, z0 + i * dz]].map(put)).concat(range(rows * 2 + cols, (i) => [[a, z0 + i * dz], [b, z0 + (i - cols) * dz]].map(put))), { stroke: lead, width: 0.6, alpha: 0.55 });
    const bar = { stroke: pale(shade(look.stone, -0.08)), thick: 9, cap: "butt" }; g.line([[m, z0], [m, zs - 6]].map(put), bar);
    for (const s of [-1, 1]) g.line(range(15, (i) => { const u = i / 14, q = m + s * half * 0.43; return put([q - half * 0.43 + half * 0.86 * u, zs - 40 + 74 * Math.sin(Math.PI * u) ** 0.75]); }), { ...bar, thick: 7 });
    g.line(range(25, (i) => put([m + half * 0.42 * Math.cos((i / 24) * TAU), zs + half * 0.72 + half * 0.42 * Math.sin((i / 24) * TAU)])), { ...bar, thick: 7 });
  });
  g.poly(inner, { stroke: lead, width: 0.9 });
}
/** The long wall between two bays, seen at a slant on the plane x. */
export function glassWall(g, look, D, x, y0, y1, fade, z0 = 0) {
  const put = ([y, z]) => [x + y * D[0], -z + y * D[1]], fill = mix(shade(look.stone, -0.2), look.ground, fade), line = mix(look.edge, look.ground, fade), wide = (y1 - y0) * D[0] / g.px;
  g.poly([[y0, z0], [y1, z0], [y1, TOP], [y0, TOP]].map(put), { fill, stroke: line, width: 1 }); if (wide < 9) return;
  windowAt(g, look, put, y0 + 34, y1 - 34, 905, TOP - 90, fade, wide > 60);
}
/** The outer half arch and its stones. k: how much of it is up, from the pier to the wall. */
export function flyer(w, look, y, o = {}) {
  const { k = 1, fade = 0, seed = 0, plain = false } = o, n = 9, c = (q) => mix(q, look.ground, fade), S = [WALL[1], Z0], ring = 62, edge = mix(look.edge, look.ground, fade);
  const cut = (a) => { const p = polar(REACH, a), q = [S[0] + p[0], S[1] + p[1]], d = [Math.cos(a), Math.sin(a)]; return [q, d]; };
  const courses = range(n, (i) => { const a = (i / n) * TAU / 4, b = ((i + 1) / n) * TAU / 4, arc = range(4, (j) => cut(lerp(a, b, j / 3))), out = arc.map(([q, d]) => { const x = Math.min(PIER, q[0] + d[0] * ring), z = Math.min(coping(x), q[1] + d[1] * ring); return [x, z]; }); return { i, shape: [...arc.map(([q]) => q).reverse(), ...out], out, u: i / n }; });
  for (const s of courses) { const a = clamp(k * (n + 2) - s.i); if (a <= 0) continue; const lift = (1 - phase(a, 0, 1)) * 60;
    const lo = s.out, up = [[lo.at(-1)[0], Math.max(lo.at(-1)[1], coping(lo.at(-1)[0]))], [lo[0][0], Math.max(lo[0][1], coping(lo[0][0]))]];
    if (up[0][1] - lo.at(-1)[1] > 4 || up[1][1] - lo[0][1] > 4) stone(w, look, { shape: [...lo, ...up].map(([x, z]) => [x, z + lift]), y: [y + 14, y + 36], color: c(shade(look.stone, -0.05)), seed: seed + s.i, plain, alpha: a, edge });
    stone(w, look, { shape: s.shape.map(([x, z]) => [x, z + lift]), y: [y, y + 44], color: c(s.i % 2 ? look.slate : look.stone), seed: seed + 20 + s.i, plain, alpha: a });
  }
  const cap = phase(k, 0.8, 1); if (cap > 0) stone(w, look, { shape: [[WALL[1], 1396], [PIER + 8, SHOULDER - 6], [PIER + 8, SHOULDER + 14], [WALL[1], 1418]].map(([x, z]) => [x, z + (1 - cap) * 50]), y: [y - 7, y + FLY + 7], color: c(look.slate), plain: true, alpha: cap });
}
/** The pier outside and the stone spike on it. B: how wide it is. up: 0-1 how far it is built. */
export function pier(w, look, y, B, o = {}) {
  const { up = 1, fade = 0, seed = 5, plain = false } = o, c = (q) => mix(q, look.ground, fade), z1 = lerp(24, SHOULDER, clamp(up * 1.25)), X = PIER, ys = [y - 4, y + FLY + 4]; if (up <= 0) return;
  block(w, look, { at: [X + B / 2 + 8, y - 14, -46], size: [B + 70, FLY + 28, 46], color: c(look.slate), plain }); w.done();
  if (plain) { stone(w, look, { shape: [[X, 0], [X + B, 0], [X + B, z1], [X, z1]], y: ys, color: c(look.stone), plain: true, tint: false }); w.done(); const { g } = w; g.line(range(Math.floor(z1 / 90), (i) => [[X, -(i + 1) * 90], [X + B, -(i + 1) * 90]]), { stroke: c(shade(look.stone, -0.5)), width: 0.6, alpha: 0.6 }); }
  else { wall(w, look, { foot: [X, X + B], z: [0, z1], y: ys, course: 47, long: 96, seed }); w.done(); }
  const top = phase(up, 0.8, 1), m = X + B / 2, r = Math.min(74, B * 0.3); if (top <= 0) return void w.done();
  const L = (1 - top) * 70, S = SHOULDER + L, put = (o2) => stone(w, look, { plain: true, alpha: top, ...o2 });
  put({ shape: [[X - 14, S], [X + B + 14, S], [X + B + 14, S + 18], [X - 14, S + 18]], y: [ys[0] - 8, ys[1] + 8], color: c(look.slate) }); w.done();
  put({ shape: [[X + 6, S + 18], [m - r, S + 18], [m - r, S + 92]], y: ys, color: c(look.stone) }); put({ shape: [[m + r, S + 18], [X + B - 6, S + 18], [m + r, S + 92]], y: ys, color: c(look.stone) });
  put({ shape: [[m - r, S + 18], [m + r, S + 18], [m + r, S + 150], [m, S + 150 + r * 1.5], [m - r, S + 150]], y: ys, color: c(look.stone) }); w.done();
  const { g } = w, z = S + 150, k = r / 74; g.with({ alpha: top }, () => { const p = [[m - r * 0.55, -(S + 34)], [m - r * 0.55, -(z - 14)], [m, -(z + r * 0.75)], [m + r * 0.55, -(z - 14)], [m + r * 0.55, -(S + 34)]]; g.poly(p, { fill: c(shade(look.stone, -0.24)), stroke: c(look.edge), width: 0.9 }); });
  const a = { at: [m, y + FLY / 2, z + 52 * k], alpha: top, edge: c(look.edge) }; w.lathe({ ...a, profile: [[52 * k, 0], [6 * k, 250 * k], [14 * k, 262 * k], [13 * k, 276 * k], [0.1, 292 * k]], n: 8, color: c(shade(look.stone, -0.04)), gloss: 0, creases: [1] }); w.done();
  g.with({ alpha: top }, () => { for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const u = 0.12 + i * 0.17, q = [m + (FLY / 2) * 0.24 + s * lerp(52, 6, u) * k, -(z + (52 + 250 * u) * k) - 4]; g.ellipse([q[0] + s * 5 * k, q[1]], 7.5 * k, 5 * k, { fill: c(look.stone), stroke: c(look.edge), width: 0.8 }, -s * 0.6); } });
}
/** One high wall of the nave, with its half of the stone roof. side: 1 right, -1 left. t: seconds since it lost its support. */
export function half(g, look, D, side, t = 0) {
  const w = yardOf(g, D), a = lean(t), view = g.env.view; g.env.view = [-1e5, -1e5, 1e5, 1e5];
  const X = side > 0 ? WALL : [-WALL[1], -WALL[0]];
  g.with({ at: [side * WALL[1], 0], rot: side * a }, () => g.with({ at: [-side * WALL[1], 0] }, () => {
    wall(w, look, { foot: X, z: [0, TOP], y: [0, 45], course: 46, long: 92, seed: 4 + side }); w.done();
    block(w, look, { at: [side * (AX + 6), -8, TOP], size: [156, 64, 24], color: look.slate, plain: true });
    const sx = side * (WALL[0] - 17); w.lathe({ at: [sx, 22, 0], profile: [[25, 0], [25, 20], [17, 26], [17, SPRING - 46], [21, SPRING - 42], [17, SPRING - 36], [30, SPRING - 8]], color: look.stone, n: 24, gloss: 0.1, creases: [1, 4] }); block(w, look, { at: [side * (WALL[0] - 24), -5, SPRING - 8], size: [82, 58, 16], color: look.stone, plain: true }); w.done();
    stones.slice(0, 2).forEach((s, i) => stone(w, look, { shape: side > 0 ? s.shape : s.shape.map(([x, z]) => [-x, z]).reverse(), y: [0, 50], color: i % 2 ? look.stone : look.slate, seed: 30 + i })); w.done();
  }));
  g.env.view = view;
}
/** The free stones of the roof, whole or falling. sides: which walls have let go. */
export function vault(g, look, D, t, both) {
  const w = yardOf(g, D), one = !both, view = g.env.view; g.env.view = [-1e5, -1e5, 1e5, 1e5];
  const put = (shape, c, u, side, color, seed) => { const m = t > 0 ? drop(c, u, side, t, seed, one) : { at: [0, 0], rot: 0 }; const q = shape.map(([x, z]) => { const p = turn([x, -z], m.rot, [c[0], -c[1]]); return [p[0] + m.at[0], -p[1] + m.at[1]]; }); stone(w, look, { shape: q, y: [0, 50], color, seed }); };
  for (const side of [-1, 1]) stones.slice(2).forEach((s, i) => put(side > 0 ? s.shape : s.shape.map(([x, z]) => [-x, z]).reverse(), [side * s.c[0], s.c[1]], s.u, side, i % 2 ? look.stone : look.slate, 40 + i + side * 9));
  put(boss, [0, tip + 20], 1, 0, look.stone, 77); w.done(); g.env.view = view;
}
/** The side aisle under the half arch: a small round vault and a lean-to roof, pale, so the eye passes through. */
export function aisle(g, look, D, y, fade, a, deep = 46) {
  if (a <= 0) return; const w = yardOf(g, D), c = (q) => mix(q, look.ground, fade), r = REACH / 2 - 14, m = [(WALL[1] + PIER) / 2, 330];
  g.with({ alpha: a }, () => { const ring = [...range(25, (i) => polar(r, Math.PI * (1 - i / 24), m)), ...range(25, (i) => polar(r + 34, Math.PI * (i / 24), m))]; stone(w, look, { shape: [...ring].reverse(), y: [y + 6, y + 40], color: c(look.stone), plain: true, tint: false });
    stone(w, look, { shape: [[WALL[1], 800], [PIER, 622], [PIER, 640], [WALL[1], 822]], y: [y - 6, y + 46], color: c(look.timber), plain: true, tint: false }); w.done();
    const put = (x, z, d) => [x + d * D[0], -z + d * D[1]], tile = c(mix(look.brick, look.ground, 0.15)); if (deep > 60) g.poly([put(WALL[1], 822, 0), put(PIER, 640, 0), put(PIER, 640, deep), put(WALL[1], 822, deep)], { fill: tile, stroke: c(look.edge), width: 0.9 });
    g.line(range(13, (i) => { const u = (i + 0.5) / 13, x = lerp(WALL[1], PIER, u), z = lerp(822, 640, u); return [put(x, z, 0), put(x, z, deep)]; }), { stroke: c(look.edge), width: 0.7, alpha: 0.45 }); });
}
/** The timber roof over everything, only hinted at. */
export function rafters(g, look, fade = 0.72) {
  const c = mix(look.timber, look.ground, fade), e = mix(look.edge, look.ground, fade), p = (x, z) => [x, -z], S = [WALL[1] + 26, TOP + 24], A = 2640;
  for (const [a, b, k] of [[[-S[0], S[1]], [0, A], 26], [[S[0], S[1]], [0, A], 26], [[-S[0], S[1] + 8], [S[0], S[1] + 8], 22], [[-S[0] * 0.5, lerp(S[1], A, 0.5)], [S[0] * 0.5, lerp(S[1], A, 0.5)], 18]]) g.line([p(...a), p(...b)], { stroke: e, thick: k + 2 * g.px, cap: "butt" }).line([p(...a), p(...b)], { stroke: c, thick: k, cap: "butt" });
}
/** The ground beyond the cut, running back past every bay. */
export function field(g, look, D, a) {
  if (a <= 0) return; const [x0, , x1] = g.env.view, d = 2050, q = [[x0 - 400 - d, 0], [x1 + 60, 0], [x1 + 60 + d * D[0], d * D[1]], [x0 - 400 - d + d * D[0], d * D[1]]];
  g.poly(q, { fill: g.linear([0, 0], [0, d * D[1]], [[0, alpha(shade(look.earth, 0.3), 0.75 * a)], [1, alpha(shade(look.earth, 0.3), 0)]]) });
}
/** One more bay of the church, farther off and paler: wall, aisle, half arch and pier. */
export function bay(g, look, D, s, fade, k) {
  const w = yardOf(g, D), c = (q) => mix(q, look.ground, fade);
  glassWall(g, look, D, WALL[1], 45, BAY, fade, 700);
  stone(w, look, { shape: [[WALL[0], 0], [WALL[1], 0], [WALL[1], TOP], [WALL[0], TOP]], y: [0, 45], color: c(look.stone), plain: true, tint: false, edge: c(look.edge) }); w.done();
  aisle(g, look, D, 0, clamp(fade + 0.12), s.aisle, BAY); flyer(w, look, 0, { k: s.fly, fade, plain: true, seed: 60 }); w.done(); pier(w, look, 0, 320, { up: s.pier, fade, plain: true });
}
export const pt = ([x, z]) => [x, -z], tons = (l) => l.map((p) => p[2]);
