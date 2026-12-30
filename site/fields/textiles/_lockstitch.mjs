// The part of a sewing machine nobody sees: the hook that turns under the needle, and the bobbin that sits loose inside it.
// Seen from the end of the machine's arm, so the seam and the turning hook lie in one plane. x runs along the seam (sewn stitches leave to the left), y down, z toward the reader.
// One number runs everything: n, the stitches made so far. Its fraction u goes needle up, down (0.5), hook catches (0.586), around the bobbin, thread pulled tight (1).
import { TAU, clamp, lerp, mod, phase, rad, range, smooth, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { STITCH, dusk, yarns } from "./parts.mjs";
import { cutCloth } from "./_cutcloth.mjs";

export const P = STITCH, CY = 200, POINT = 112; // one stitch, the middle of the hook, how far its point is from there
const Rt = 3.1, S = 18.7, CASE = 80, CATCH = 0.586, LAG = 36; // thread, thread lying on the cloth, the bobbin's case, when the point meets the needle, how far behind the point the loop rides (degrees)
const up = (deg) => [-Math.sin(rad(deg)), -Math.cos(rad(deg))], from = (deg, r) => [up(deg)[0] * r, CY + up(deg)[1] * r]; // 0 is straight up, turning to the left
const frac = (n) => n - Math.floor(n), feed = (u) => P * phase(u, 0.02, 0.24), eyeY = (u) => -23 - 150 * Math.cos(TAU * u);
export const turned = (u) => 720 * (u - CATCH); // two turns to a stitch
const NOTCH = 318, TIP = 83.6, SLIT = 73.4; // where the finger sits, how far its tip is from the middle, and where the thread passes under it, in the notch
export const see = ([x, y, z = 0], yaw) => [x * Math.cos(yaw) + z * Math.sin(yaw), y, z];

// ---- the two threads. Points are [x, y, z].
/** Rounded corners for a path of points. A fourth number on a point is how wide its own corner is. */
export function round(pts, r = 6) {
  const out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], la = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) || 1, A = b.map((v, j) => lerp(v, a[j], Math.min((b[3] ?? r) / la, 0.5))).slice(0, 3), C = b.map((v, j) => lerp(v, c[j], Math.min((b[3] ?? r) / lc, 0.5))).slice(0, 3), m = b[3] > 9 ? 14 : 6; for (let k = 0; k <= m; k++) { const t = k / m, q = 1 - t; out.push(b.slice(0, 3).map((v, j) => q * q * A[j] + 2 * q * t * v + t * t * C[j])); } }
  out.push(pts.at(-1)); return out;
}
export const FINGER = (([x, y]) => [[74, 33, 0], [74, y - 26, 0], [x, y, 0]])(from(NOTCH, TIP)), DEEP = 14;
/** Where the two threads hook around each other in a finished hole. pull: 0 in the middle of the cloth, 1 the blue thread pulled tight (up), -1 too loose (down). */
const lock = (x, pull, end = 13) => {
  const mid = -S * pull, low = mid + 6.4 * (1 - Math.max(0, pull)), high = mid - 6.4 * (1 + Math.min(0, pull)), side = (y, s, z) => [[x - 13, s * S, 0], [x - 8, lerp(s * 12.5, mid, Math.abs(pull) * 0.5), -z * 0.5], [x - 4.6, mid, -z], [x, y, 0], [x + 4.6, mid, z], [x + 8, lerp(s * 12.5, mid, Math.abs(pull) * 0.5), z * 0.5], [x + end, s * S, 0]];
  return { blue: side(low, -1, 5), red: side(high, 1, -5) };
};
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
/** How far around the end of the loop has slipped, after the hook has let go of it. */
const lapse = (u) => { const t = (u - 0.886) / 0.069; return lerp(180, 335, 0.32 * t + 0.68 * t * t); };
/** The end of the loop, all through a stitch: carried by the hook, slipping off it, drawn up into the cloth. */
export function loopEnd(u) {
  if (u < 0.886) return from(Math.max(0, turned(u) - LAG), 100);
  if (u < 0.955) return from(lapse(u), lerp(100, 86, smooth((u - 0.886) / 0.069)));
  const t = phase(u, 0.955, 1), q = 1 - t, A = from(335, 86); return [0, 1].map((i) => q * q * q * A[i] + 3 * q * q * t * [3, 112][i] + 3 * q * t * t * [0, 62][i] + t * t * t * [0, 6.4][i]);
}
/** A side of the loop from a to b, passing the bobbin's case at depth z. */
function past(a, b, z) {
  const d = sub(b, a), L2 = d[0] ** 2 + d[1] ** 2 || 1, f = clamp((-a[0] * d[0] + (CY - a[1]) * d[1]) / L2), near = Math.hypot(a[0] + d[0] * f, a[1] + d[1] * f - CY), half = Math.sqrt(Math.max(0, (CASE + 3) ** 2 - near ** 2) / L2), over = smooth((CASE + 3 - near) / 22); if (!half) return [];
  return [f - half, f + half].map((t) => { const c = clamp(t); return [a[0] + d[0] * c, a[1] + d[1] * c, lerp(lerp(a[2], b[2], c), z, over)]; });
}
/** The near side of the loop, from a to b by way of `mid`, stays in front of the finger wherever the two come close on the page. */
function ahead(a, b, mid) {
  const way = [a, ...mid, b]; let best = [99];
  for (let i = 1; i < way.length; i++) for (let k = 0; k <= 60; k++) { const p = mix3(way[i - 1].slice(0, 3), way[i].slice(0, 3), k / 60); for (let j = 1; j < FINGER.length; j++) { const A = FINGER[j - 1], B = FINGER[j], d = sub(B, A), t = clamp(((p[0] - A[0]) * d[0] + (p[1] - A[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)), q = Math.hypot(p[0] - A[0] - d[0] * t, p[1] - A[1] - d[1] * t); if (q < best[0]) best = [q, i, p]; } }
  const [near, i, p] = best, k = 1 - phase(near, 7.4, 13); if (k <= 0) return mid;
  const d = [(b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]), (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1])], z = Math.max(p[2], lerp(p[2], 27, k)), far = (q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const lift = [-13, 0, 13].map((m) => [p[0] + d[0] * m, p[1] + d[1] * m, z]).filter((_, m) => m === 1 || (m ? far(b) : far(a)) > 14); return [...mid.slice(0, i - 1).filter((q) => far(q) > 15), ...lift, ...mid.slice(i - 1).filter((q) => far(q) > 15)]; // three points at one depth, or the thread would dip toward the finger on either side
}
export function threads(n, pull, left) {
  const u = frac(n), ey = eyeY(u), x1 = -feed(u), many = Math.max(1, Math.ceil((x1 - left) / P) + 1), blue = [], red = [], E = [0, ey, 0], T = loopEnd(u);
  for (let j = many; j >= 0; j--) if (j) { const k = lock(x1 - j * P, pull); blue.push(...k.blue); red.push(...k.red); } else { const k = lock(x1, pull), t = -x1 / P; blue.push(...k.blue.slice(0, 6), [x1 + lerp(8.5, 13, t), -S, 0.4]); red.push(...k.red.slice(0, 6), [Math.min(x1 + 13, 7), S, 0]); }
  const next = lock(0, pull), up1 = u > 0.955 ? smooth((58 - T[1]) / 51.6) : 0; // how far the new knot has formed
  if (ey > -S || u > 0.5) {
    const v = u < 0.5 ? smooth((ey + S) / 26) : 1, deep = u < 0.5 ? ey : 999, w = u > 0.5 ? smooth((24 - ey) / 34) : 0;
    const a1 = mix3([-8 * v, Math.min(-12.5, deep), -2.5 * v], next.blue[1], up1), a2 = mix3([-5 * v, Math.min(24, deep), -4 * v], next.blue[2], up1), b1 = mix3([5 * w, Math.max(24, ey), 4 * w], next.blue[4], up1), b2 = mix3([7 * w, Math.max(-12.5, ey), 2.5 * w], next.blue[5], up1);
    blue.push([-13 * v, -S, 0.4 - 0.8 * v], a1, a2); // under the needle's depth from here on, so it goes behind it
    if (u > 0.5) {
      const slack = 127 - ey, room = Math.max(1, ey - 24), a = Math.sqrt(4 * slack * room) / Math.PI, g = phase(u, CATCH, 0.65), wide = lerp(70, 5, smooth(g * 1.5)), flat = phase(u, 0.955, 0.985); // a small loop bows out by as much as the needle has risen
      const back = mix3([-5, lerp(24, ey, 0.34), -4 - a], [...T, lerp(-27, 0, flat)], g).concat(wide), w0 = u < 0.886 || u > 0.955 ? 0 : 1 - phase(Math.abs(lapse(u) - NOTCH), 7.4, 10.6), slip = from(NOTCH + clamp(lapse(u) - NOTCH, -10.4, 10.4), SLIT), front = mix3([-4, lerp(24, ey, 0.72), -4 - a], [lerp(T[0], slip[0], w0), lerp(T[1], slip[1], w0), lerp(lerp(2, 0, flat), 14, w0)], g).concat(lerp(wide, 1, w0)); // passing the finger, the near side of the loop dips into the notch and slips through under the tip
      blue.push(...past(a2, back, lerp(back[2], -42, g)), back, front, ...ahead(front, b1, past(front, b1, lerp(front[2], 27, g))), b1, b2, [8.5 * w, Math.min(-S, ey) * w + ey * (1 - w), 0]);
    }
  }
  blue.push(E, [0, ey - 10, 7], [0, ey - 138, 7], [-13, ey - 156, 9], [-30, Math.min(-420, ey - 300), 9]);
  // the red thread comes out of the top of the case, through the hole under the needle, and lies along the cloth until the loop lifts it
  const c = u > 0.955 ? clamp((S + 1 - (T[1] - 12.8)) / (S + 7.4)) : 0, lie = [-13, -9, -5, -1, 2, 4, 5].map((x) => Math.max(x, Math.min(x1 + 13, 7)));
  if (u > 0.02) red.push(...lie.map((x, i) => mix3([x, S + Math.max(0, i - 4), 0], i === 6 ? [7, S, 0] : next.red[i], c)));
  const beside = u < 0.955 && u > 0.2 ? smooth((ey - 20) / 40) : 0; // while the needle is down, the red thread stands beside it
  red.push(mix3([4, 28, 1], [8, 29, -1.5], beside), mix3([-1, 60, 4], [15, 62, -2], beside), mix3([-1, CY - CASE + 9, 6], [12, CY - CASE + 9, -2], beside));
  return { blue, red };
}

// ---- polished steel, in light from the upper left
const sheen = (g, c, k = 1) => { const q = g.ctx.createConicGradient?.(rad(225), 0, 0); if (!q) return c; for (const [t, v] of [[0, 0.85], [0.06, 0.5], [0.17, -0.06], [0.27, -0.34], [0.37, -0.05], [0.49, 0.34], [0.58, 0], [0.74, -0.46], [0.86, -0.02], [0.95, 0.5], [1, 0.85]]) q.addColorStop(t, shade(c, v * k)); return q; };
const ring = (r, n = 72) => range(n, (i) => [r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU)]);
const plane = (g, z, yaw, f) => g.with({ at: [z * Math.sin(yaw), CY], scale: [Math.cos(yaw), 1] }, f); // a flat face turned toward the reader, around the middle of the hook
/** The side of a flat shape that is z0 to z1 deep, where it can be seen. hole: the shape is an opening. */
function wall(g, look, pts, z0, z1, yaw, color, hole = false) {
  let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const sg = (area > 0 ? 1 : -1) * (hole ? -1 : 1), at = ([x, y], z) => [x * Math.cos(yaw) + z * Math.sin(yaw), y + CY], tones = new Map(), all = [];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], d = unit(sub(q, p)), nx = d[1] * sg, ny = -d[0] * sg; if (nx > -0.02) return; const l = -(nx * 0.62 + ny * 0.78), k = Math.round((lerp(-0.62, 0.2, (l + 1) / 2) + 0.75 * Math.max(0, l) ** 9) * 40) / 40, quad = [at(p, z0), at(q, z0), at(q, z1), at(p, z1)]; all.push(quad); if (!tones.has(k)) tones.set(k, []); tones.get(k).push(quad); });
  if (!all.length) return; g.poly(all, { stroke: look.edge, width: 2.8 }); for (const [k, quads] of tones) g.poly(quads, { fill: shade(color, k), stroke: shade(color, k), width: 1.2 });
}
const HOOK = (() => { // the outline, its point at 0 and the rest behind it
  const at = (s, r) => [up(-s)[0] * r, up(-s)[1] * r];
  return [...range(82, (i) => { const s = (i / 81) * 280; return at(s, 111.6 + 6.4 * smooth(s / 48)); }), ...range(9, (i) => { const a = ((i + 1) / 10) * Math.PI; return at(280 + 7 * Math.sin(a), 103 + 15 * Math.cos(a)); }), ...range(72, (i) => at(lerp(280, 42, i / 71), 88)), ...through([at(42, 88), at(39.2, 91), at(38.4, 97), at(37.6, 102), at(33, 105.6), at(20, 108), at(8, 110.2), at(0, 111.6)], 7).slice(1, -1)];
})();
function hook(g, look, turnedBy, yaw) {
  const c = Math.cos(rad(-turnedBy)), s = Math.sin(rad(-turnedBy)), spin = ([x, y]) => [x * c - y * s, x * s + y * c], out = HOOK.map(spin), A = look.steel;
  wall(g, look, out, -4, -22, yaw, A);
  plane(g, -4, yaw, () => {
    g.poly(out, { fill: sheen(g, A), stroke: look.edge, width: 1.6 });
    const arc = (r, a, b, o) => g.line(range(50, (i) => { const [x, y] = up(turnedBy - lerp(a, b, i / 49)); return [x * r, y * r]; }), { cap: "butt", ...o });
    arc(97, 52, 272, { stroke: shade(A, -0.62), thick: 1.5, alpha: 0.8 }); arc(98.4, 52, 272, { stroke: shade(A, 0.8), thick: 1, alpha: 0.7 }); arc(115.6, 40, 270, { stroke: shade(A, 0.85), thick: 1.3, alpha: 0.55 });
    for (const a of [96, 158, 220]) { const [x, y] = up(turnedBy - a).map((v) => v * 107); g.circle([x, y], 5.4, { fill: shade(A, -0.25), stroke: look.edge, width: 1.1 }).circle([x - 0.7, y - 0.9], 4.1, { fill: shade(A, 0.3) }); const d = up(turnedBy - a * 3.1); g.line([[x - d[0] * 4, y - d[1] * 4], [x + d[0] * 4, y + d[1] * 4]], { stroke: look.edge, thick: 1.5 }); }
  });
}
// ---- the bobbin, in the case that keeps it
const RIM = ring(CASE, 240).map((p) => { const a = (Math.atan2(-p[0], -p[1]) * 180) / Math.PI, d = Math.abs(((a - NOTCH + 540) % 360) - 180); return d < 10.6 ? [p[0] * 0.884, p[1] * 0.884] : p; }); // the notch is wide and deep enough for the finger and the thread
const caseBack = (g, look, yaw) => wall(g, look, ring(CASE, 150), -4, -36, yaw, shade(look.steel, -0.22));
function bobbin(g, look, spin, yaw) {
  const A = look.steel, M = look.madder, bore = ring(70.5);
  wall(g, look, RIM, 22, -4, yaw, shade(A, -0.1));
  plane(g, 12, yaw, () => {
    g.circle([0, 0], 71, { fill: shade(M, -0.62) });
    const q = g.ctx.createConicGradient?.(rad(225), 0, 0); if (q) for (const [t, v] of [[0, 0.3], [0.13, 0.02], [0.27, -0.24], [0.4, -0.04], [0.5, 0.14], [0.62, -0.08], [0.76, -0.32], [0.9, 0], [1, 0.3]]) q.addColorStop(t, shade(M, v));
    const rows = range(8, (i) => 25.4 + i * 6.05); for (const r of rows) g.circle([0, 0], r, { stroke: q ?? M, thick: 5.7 });
    g.line(rows.flatMap((r, i) => { const k = Math.round((TAU * r) / 9.3); return range(k, (j) => { const a = ((j + (i % 2) * 0.5) / k) * TAU - spin, w = 5 / r; return [[(r - 2.4) * Math.cos(a - w / 2), (r - 2.4) * Math.sin(a - w / 2)], [(r + 2.4) * Math.cos(a + w / 2), (r + 2.4) * Math.sin(a + w / 2)]]; }); }), { stroke: shade(M, -0.5), thick: 0.75, alpha: 0.75 });
    // a clear plastic disc keeps the thread in, so only its shine shows
    for (const [r, a, b, w, k] of [[62, 200, 246, 7, 0.17], [50, 206, 238, 4, 0.14], [63, 24, 52, 4, 0.12]]) g.arc([0, 0], r, rad(a), rad(b), { stroke: "#fff", thick: w, alpha: k });
    g.circle([0, 0], 21.5, { fill: shade(M, -0.7) }).circle([0, 0], 20, { fill: sheen(g, A), stroke: look.edge, width: 1.3 }).circle([0, 0], 10.5, { fill: mix(look.edge, look.shadow, 0.25), stroke: look.edge, width: 1.3 }).arc([0, 0], 10.5, rad(20), rad(100), { stroke: shade(A, 0.5), thick: 1.4, alpha: 0.8 });
  });
  wall(g, look, bore, 22, 12, yaw, shade(A, -0.3), true);
  plane(g, 22, yaw, () => { g.poly([RIM, bore], { fill: sheen(g, A), stroke: look.edge, width: 1.6, rule: "evenodd" }).circle([0, 0], 72.2, { stroke: shade(A, 0.8), thick: 1, alpha: 0.6 }); });
}
/** A finger fixed to the machine sits in the notch, so the case can't turn with the hook. The near side of the loop runs in front of the finger, and slips through under its tip. */
function finger(g, look, yaw) {
  const A = look.steel;
  const path = round(FINGER, 16).map((p) => see([p[0], p[1], 14], yaw).slice(0, 2)), foot = path[0], tip = path.at(-1); g.circle(tip, 4.8, { fill: look.edge }).circle(tip, 4, { fill: shade(A, -0.1) }); g.line(path, { stroke: look.edge, thick: 9.6, cap: "butt" }).line(path, { stroke: A, thick: 8, cap: "butt" }).line(path.map(([x, y]) => [x - 2.2, y - 0.6]), { stroke: shade(A, 0.75), thick: 1.8, cap: "butt" }).line(path.map(([x, y]) => [x + 2.6, y + 0.4]), { stroke: shade(A, -0.45), thick: 2, cap: "butt" });
  g.rect(foot[0] - 9.5, 31.4, 19, 5.4, { r: 1.4, fill: g.linear([0, 31.4], [0, 36.8], [[0, shade(A, -0.1)], [0.3, shade(A, 0.5)], [1, shade(A, -0.45)]]), stroke: look.edge, width: 1.3 }); // screwed to the plate above it
}

// ---- the needle
function needle(g, look, y) {
  const A = look.steel, w = 6.6, round3 = (a) => g.linear([-a, 0], [a, 0], [[0, shade(A, 0.05)], [0.13, shade(A, 0.85)], [0.32, shade(A, 0.3)], [0.6, shade(A, -0.3)], [0.86, shade(A, -0.52)], [1, shade(A, -0.2)]]);
  g.with({ at: [0, y] }, () => {
    g.rect(-13, -620, 26, 490, { fill: round3(13), stroke: look.edge, width: 1.6 });
    g.poly([[0, 21], [-1.6, 15], [-4.4, 8], [-w, 1], [-w, -8], [-w + 1.7, -13], [-w + 1.7, -24], [-w, -31], [-w, -104], [-9.4, -112], [-9.4, -156], [9.4, -156], [9.4, -112], [w, -104], [w, 1], [4.4, 8], [1.6, 15]], { fill: round3(w), stroke: look.edge, width: 1.5 });
    g.line([[0, -12], [0, -108]], { stroke: shade(A, -0.55), thick: 3.4, alpha: 0.5 }).ellipse([0, 0], 3.5, 7.6, { fill: mix(look.edge, look.shadow, 0.2), stroke: look.edge, width: 1 }).line([[-2.6, 5], [0, 7.6], [2.6, 5]], { stroke: shade(A, 0.8), thick: 0.9 });
    g.rect(-18, -176, 36, 34, { r: 3, fill: round3(18), stroke: look.edge, width: 1.6 }).rect(18, -168, 20, 18, { r: 2, fill: g.linear([0, -168], [0, -150], [[0, shade(A, 0.2)], [0.25, shade(A, 0.8)], [0.6, shade(A, -0.2)], [1, shade(A, -0.55)]]), stroke: look.edge, width: 1.4 }).line(range(5, (i) => [[22 + i * 3.4, -166], [22 + i * 3.4, -152]]), { stroke: shade(A, -0.6), width: 0.9 });
  });
}

// ---- the table cut open along the seam, and the two layers of cloth
function bench(g, look, n, yaw, holed) {
  const u = frac(n), k = Math.cos(yaw), [vx0, , vx1] = g.env.view, a = vx0 / k - 30, b = vx1 / k + 30, moved = feed(u), A = look.steel, gap = 154;
  g.with({ scale: [k, 1] }, () => {
    for (const [x0, x1] of [[a, -gap], [gap, b]]) if (x1 > x0) {
      g.rect(x0, 25, x1 - x0, 42, { fill: g.linear([0, 25], [0, 67], [[0, shade(look.wood, 0.3)], [0.06, shade(look.wood, 0.08)], [0.5, look.wood], [1, shade(look.wood, -0.3)]]) });
      g.line(range(7, (i) => range(40, (j) => { const x = lerp(x0, x1, j / 39); return [x, 30 + i * 5.4 + 1.5 * Math.sin(x * 0.013 + i * 1.7) + 0.8 * Math.sin(x * 0.041 + i)]; })), { stroke: shade(look.wood, -0.45), width: 0.9, alpha: 0.5 }).poly([[x0, 25], [x1, 25], [x1, 67], [x0, 67]], { stroke: look.edge, width: 1.6 });
    }
    for (const [x0, x1] of [[a, -11.5], [11.5, b]]) g.rect(x0, 14, x1 - x0, 11, { fill: g.linear([0, 14], [0, 25], [[0, mix(look.shadow, look.linen, 0.12)], [1, mix(look.shadow, look.linen, 0.34)]]) });
    const lift = Math.max(phase(u, 0.95, 1), 1 - phase(u, 0.24, 0.3)), slide = u < 0.27 ? -moved : -P * (1 - phase(u, 0.34, 0.9)), top = lerp(26, 16.4, lift); // steel teeth rise, push the cloth along, drop and go back
    for (const c of [-62, 78]) g.poly([[c - 28 + slide, 27], ...range(8, (i) => [[c - 28 + i * 8 + slide, top + 5], [c - 24 + i * 8 + slide, top]]).flat(), [c + 36 + slide, top + 5], [c + 36 + slide, 27]], { fill: shade(A, -0.4), stroke: look.edge, width: 1 });
    for (const [x0, x1] of [[-gap - 12, -11.5], [11.5, gap + 12]]) g.rect(x0, 25, x1 - x0, 6.4, { r: 1.5, fill: g.linear([0, 25], [0, 31.4], [[0, shade(A, 0.75)], [0.22, shade(A, 0.35)], [0.6, shade(A, -0.1)], [1, shade(A, -0.55)]]), stroke: look.edge, width: 1.5 });
    const many = Math.ceil((-moved - a) / P) + 1, holes = [...range(many, (j) => -moved - j * P), ...(holed > 0 ? [0] : [])], first = Math.floor((a + moved) / P), x0 = -moved + P * first - 6, flip = mod(first + Math.floor(n), 2); // five threads to a stitch, so every other stitch starts the other way up
    for (const [y, warp, weft, odd] of [[-7.8, look.linen, dusk(look, look.linen, 0.14), 0], [7.8, look.wool, dusk(look, look.wool, 0.2), 1]]) cutCloth(g, look, { from: x0, to: b, y, gap: 9.6, r: 2.62, holes, push: 7.5, warp, weft, odd: (odd + flip) % 2 });
  });
}

/** s: { n, yaw (degrees the view is turned), pull } */
export function machine(g, look, s) {
  const yaw = rad(s.yaw), u = frac(s.n), ey = eyeY(u), [vx0] = g.env.view, { blue, red } = threads(s.n, s.pull, vx0 / Math.cos(yaw) - 40), to = (pts, r) => round(pts, r).map((p) => see(p, yaw));
  bench(g, look, s.n, yaw, u > 0.22 ? 1 : 0);
  yarns(g, look, [{ pts: to(blue, 5), r: Rt, fuzz: 0 }, { pts: to(red, 5), r: Rt, color: look.madder, fuzz: 0 }], { between: [
    { z: -3, draw: () => { caseBack(g, look, yaw); hook(g, look, turned(u), yaw); } },
    { z: 0.5, draw: () => needle(g, look, ey) },
    { z: 14, draw: () => bobbin(g, look, s.n * 0.9, yaw) },
    { z: 14.1, draw: () => finger(g, look, yaw) },
  ], split: true });
  return g;
}
