import { clamp, hash, lerp, noise2, range, smooth, through } from "../../engine/math.mjs";
import { lab, mix, shade } from "../../engine/color.mjs";
import { trace } from "./parts.mjs";
import { eased } from "./_hill.mjs";

// A mountain valley worn by running water. The land is pushed up evenly, and every drop runs to its lowest neighbor and
// wears the bed in proportion to the water that passes. So the river lies in the lowest place because it made it.
export const W = 1200, H = 900, X0 = -W / 2, Y0 = -H / 2;
export const RIVER = through([[760, -470], [600, -400], [452, -318], [318, -262], [206, -118], [58, -74], [-44, 58], [-176, 104], [-282, 232], [-420, 286], [-600, 400], [-760, 470]], 14);
const PAD = 150;
/** One size of grid: cell size and counts, covering the sheet and a margin. */
const grid = (c) => ({ c, nx: Math.round((W + 2 * PAD) / c) + 1, ny: Math.round((H + 2 * PAD) / c) + 1, x0: X0 - PAD, y0: Y0 - PAD });
function wear(G, z, base, steps, dt, creep) {
  const { nx, ny, c } = G, n = nx * ny, area = new Float64Array(n), to = new Int32Array(n), run = new Float64Array(n), order = new Int32Array(n), keys = new Float64Array(n), unit = (c / 16) ** 2, push = new Float64Array(n), soft = new Float64Array(n), next = [-1, 1, -nx, nx, -nx - 1, -nx + 1, nx - 1, nx + 1];
  for (let i = 0; i < n; i++) { const x = i % nx, y = Math.floor(i / nx); push[i] = 1 + 0.6 * noise2((x * c) / 420, (y * c) / 420, 5); soft[i] = 0.75 + 0.5 * hash(i, 3); }
  for (let s = 0; s < steps; s++) {
    for (let i = 0; i < n; i++) keys[i] = Math.floor((4000 - z[i]) * 2000) * n + i; keys.sort(); for (let i = 0; i < n; i++) order[i] = keys[i] % n; area.fill(unit);
    for (const i of order) { to[i] = i; if (base[i]) continue; let best = 0; for (let k = 0; k < 8; k++) { const j = i + next[k], d = k < 4 ? c : c * 1.4142, q = (z[i] - z[j]) / d; if (q > best) { best = q; to[i] = j; run[i] = d; } } area[to[i]] += to[i] === i ? 0 : area[i]; }
    for (let k = n - 1; k >= 0; k--) { const i = order[k]; if (base[i]) continue; if (to[i] === i) { let low = 1e9; for (const d of next) low = Math.min(low, z[i + d]); z[i] = Math.max(z[i], low + 0.05); continue; } const f = (dt * soft[i] * area[i] ** 0.46) / run[i]; z[i] = (z[i] + 0.7 * dt * push[i] + f * z[to[i]]) / (1 + f); }
    // slopes creep, which rounds the ridges
    for (let i = nx; i < n - nx; i++) if (!base[i] && i % nx && (i + 1) % nx) z[i] += creep * (z[i - 1] + z[i + 1] + z[i - nx] + z[i + nx] - 4 * z[i]);
  }
}
/** The land is worn on a square net, then bent, so no valley follows the net. This gives the net point under a point of the sheet. */
const bend = ([x, y]) => [x + 78 * noise2(x / 330, y / 330, 21) + 9 * noise2(x / 80, y / 80, 23), y + 78 * noise2(x / 330, y / 330, 22) + 9 * noise2(x / 80, y / 80, 24)];
const bed = ([x, y]) => 10 + 34 * clamp((x - y + 1200) / 2400); // the river falls gently toward the southwest
function start(G, fresh) {
  const { nx, ny, c, x0, y0 } = G, base = new Uint8Array(nx * ny), z = new Float64Array(nx * ny);
  const pts = RIVER.flatMap((a, i) => { const b = RIVER[i + 1]; return b ? range(4, (k) => [lerp(a[0], b[0], k / 4), lerp(a[1], b[1], k / 4)]) : [a]; });
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * c, y = y0 + j * c, edge = Math.min(i, j, nx - 1 - i, ny - 1 - j) * c; if (fresh) z[j * nx + i] = 30 + 0.05 * Math.min(edge, Math.abs(x * 0.6 + y) * 0.7) + 5 * noise2(x / 130, y / 130, 9) + 4 * noise2(x / 48, y / 48, 10); if (!edge) { base[j * nx + i] = 1; z[j * nx + i] = 30; } }
  for (const p of pts) { const q = bend(p), i = Math.round((q[0] - x0) / c), j = Math.round((q[1] - y0) / c); if (i >= 0 && j >= 0 && i < nx && j < ny) { base[j * nx + i] = 1; z[j * nx + i] = bed(p); } }
  return { base, z };
}
const curve = (t) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
/** The same land on a finer or coarser net of points, smoothly. */
function refit(z, A, B) {
  const half = new Float64Array(B.nx * A.ny), out = new Float64Array(B.nx * B.ny), at = (v, n) => clamp(v, 0, n - 1);
  for (let i = 0; i < B.nx; i++) { const u = (B.x0 + i * B.c - A.x0) / A.c, k = Math.floor(u), q = curve(u - k), m = range(4, (e) => at(k - 1 + e, A.nx)); for (let j = 0; j < A.ny; j++) { const r = j * A.nx; half[j * B.nx + i] = q[0] * z[r + m[0]] + q[1] * z[r + m[1]] + q[2] * z[r + m[2]] + q[3] * z[r + m[3]]; } }
  for (let j = 0; j < B.ny; j++) { const u = (B.y0 + j * B.c - A.y0) / A.c, k = Math.floor(u), q = curve(u - k), m = range(4, (e) => at(k - 1 + e, A.ny) * B.nx); for (let i = 0; i < B.nx; i++) out[j * B.nx + i] = q[0] * half[m[0] + i] + q[1] * half[m[1] + i] + q[2] * half[m[2] + i] + q[3] * half[m[3] + i]; }
  return out;
}
/** The worn net, bent and laid on the sheet. */
function drape(z, B) {
  const M = grid(3), m = refit(z, B, M).map((v) => v * 0.84), { nx, ny, c, x0, y0 } = FINE, out = new Float32Array(nx * ny), k = 8, gw = nx / k + 1, warp = range(gw * (ny / k + 1), (i) => bend([x0 + (i % gw) * k * c, y0 + Math.floor(i / gw) * k * c]));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = (j / k | 0) * gw + (i / k | 0), u = (i % k) / k, v = (j % k) / k, mixed = (e) => (warp[a][e] * (1 - u) + warp[a + 1][e] * u) * (1 - v) + (warp[a + gw][e] * (1 - u) + warp[a + gw + 1][e] * u) * v, X = clamp((mixed(0) - M.x0) / 3, 0, M.nx - 2), Y = clamp((mixed(1) - M.y0) / 3, 0, M.ny - 2), I = X | 0, J = Y | 0, f = X - I, g = Y - J, o = J * M.nx + I; out[j * nx + i] = (m[o] * (1 - f) + m[o + 1] * f) * (1 - g) + (m[o + M.nx] * (1 - f) + m[o + M.nx + 1] * f) * g; }
  return soften(out, nx, ny);
}
function soften(v, nx, ny) { const o = Float32Array.from(v); for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; o[k] = (4 * v[k] + 2 * (v[k - 1] + v[k + 1] + v[k - nx] + v[k + nx]) + v[k - nx - 1] + v[k - nx + 1] + v[k + nx - 1] + v[k + nx + 1]) / 16; } return o; }
let made; const FINE = { c: 1.5, nx: W / 1.5, ny: H / 1.5, x0: X0 + 0.75, y0: Y0 + 0.75 };
/** The finished land: heights on a fine grid, and which way each point faces. */
export function land() {
  if (made) return made; const A = grid(18), B = grid(9), a = start(A, true); wear(A, a.z, a.base, 70, 40, 0.09);
  const b = start(B), z = refit(a.z, A, B); for (let i = 0; i < z.length; i++) if (b.base[i]) z[i] = b.z[i]; wear(B, z, b.base, 9, 22, 0.15);
  const C = grid(6), e = start(C), y = refit(z, B, C); for (let i = 0; i < y.length; i++) if (e.base[i]) y[i] = e.z[i]; wear(C, y, e.base, 4, 11, 0.15);
  const { nx, ny, c } = FINE, h = drape(y, C), gx = new Float32Array(nx * ny), gy = new Float32Array(nx * ny), up = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, l = i ? k - 1 : k, r = i < nx - 1 ? k + 1 : k, t = j ? k - nx : k, d = j < ny - 1 ? k + nx : k, u = (h[r] - h[l]) / ((r - l) * c), v = (h[d] - h[t]) / (((d - t) / nx) * c), q = 1 / Math.hypot(u, v, 1); gx[k] = -u * q; gy[k] = -v * q; up[k] = q; }
  let top = 0; for (const v of h) if (v > top) top = v;
  return (made = { h, gx, gy, up, top, nx, ny });
}
export const heightAt = ([x, y]) => { const { h, nx, ny } = land(), i = clamp(Math.round((x - FINE.x0) / FINE.c), 0, nx - 1), j = clamp(Math.round((y - FINE.y0) / FINE.c), 0, ny - 1); return h[j * nx + i]; };
/** Direction toward the lamp: compass bearing and height above the horizon in degrees. y runs down the page. */
export const toward = (az, alt) => { const a = (az * Math.PI) / 180, b = (alt * Math.PI) / 180; return [Math.sin(a) * Math.cos(b), -Math.cos(a) * Math.cos(b), Math.sin(b)]; };

// ---- Ink. One ramp from the darkest slope to the brightest, tinted by height when tint is 1.
const STEPS = 128, BANDS = 24, inks = new Map(), GRAIN = Float32Array.from({ length: 4096 }, (_, i) => hash(i, 77) - 0.5);
/** How much light a surface gets (0 dark, 1 full), as an ink color. h: height from 0 to 1. */
export const ink = (look, k, h = 0.5, tint = 0) => {
  const low = mix(look.pine, look.meadow, clamp(h * 2.6)), body = mix(look.paper, h < 0.38 ? mix(low, look.meadow, 0.4) : mix(look.meadow, mix(look.straw, look.paper, clamp((h - 0.62) * 2.2)), clamp((h - 0.38) * 2.6)), 0.62 * tint), flat = mix(body, look.slate, 0.13), dark = mix(mix(look.slate, look.shadow, 0.35), look.pine, 0.4 * tint);
  return k < 0.7 ? mix(flat, dark, (1 - k / 0.7) ** 1.12) : mix(flat, shade(mix(look.paper, body, 0.35 * tint), 0.5), smooth((k - 0.7) / 0.3));
};
const table = (look, tint) => { const key = Math.round(tint * 8); if (!inks.has(key)) { const t = new Uint32Array(STEPS * BANDS); for (let b = 0; b < BANDS; b++) for (let k = 0; k < STEPS; k++) { const c = ink(look, k / (STEPS - 1), b / (BANDS - 1), key / 8); t[b * STEPS + k] = 0xff000000 | (parseInt(c.slice(5, 7), 16) << 16) | (parseInt(c.slice(3, 5), 16) << 8) | parseInt(c.slice(1, 3), 16); } inks.set(key, t); } return inks.get(key); };
const prints = new Map();
/** The shaded land as a picture, every point toned by how squarely it faces the lamp. Null where pictures can't be made (the checker). */
export function picture(look, az, alt, tint) {
  if (typeof OffscreenCanvas === "undefined") return null;
  const key = [Math.round(az * 2), Math.round(alt * 2), Math.round(tint * 8)].join(); if (prints.has(key)) return prints.get(key);
  const { h, gx, gy, up, top, nx, ny } = land(), c = new OffscreenCanvas(nx, ny), x = c.getContext("2d"), img = x.createImageData(nx, ny), px = new Uint32Array(img.data.buffer), t = table(look, tint), L = toward(az, alt), lift = 0.7 - L[2], n = nx * ny;
  for (let i = 0; i < n; i++) { let k = gx[i] * L[0] + gy[i] * L[1] + up[i] * L[2] + lift; const e = GRAIN[(i * 7 + ((i / nx) | 0) * 131) & 4095], b = (h[i] / top) * (BANDS - 1) + e; k = k * (STEPS - 1) + 5 * e; px[i] = t[(b < 0 ? 0 : b > BANDS - 1 ? BANDS - 1 : (b + 0.5) | 0) * STEPS + (k < 0 ? 0 : k > STEPS - 1 ? STEPS - 1 : k | 0)]; }
  x.putImageData(img, 0, 0); if (prints.size > 3) prints.delete(prints.keys().next().value); prints.set(key, c); return c;
}

let hills;
/** A print of round hills in rows, toned like the land by a lamp above its top edge. Null where pictures can't be made. */
export function bumps(look, R, across, down) {
  if (hills || typeof OffscreenCanvas === "undefined") return hills ?? null; const n = 640, c = new OffscreenCanvas(n, n), x = c.getContext("2d"), img = x.createImageData(n, n), px = new Uint32Array(img.data.buffer), t = table(look, 0), L = toward(0, 45);
  for (let i = 0; i < n * n; i++) { const X = (i % n) - n / 2 + 0.5, Y = Math.floor(i / n) - n / 2 + 0.5, j = Math.round(Y / down); let d = 1e9, u = 0, v = 0; for (const r of [j - 1, j, j + 1]) { const s = r % 2 ? across / 2 : 0, a = X - Math.round((X - s) / across) * across - s, b = Y - r * down, e = Math.hypot(a, b); if (e < d) { d = e; u = a / (e || 1); v = b / (e || 1); } } const g = d < R ? 1.45 * (d / R) * (1 - smooth((d / R - 0.7) / 0.3)) : 0, q = 1 / Math.hypot(g, 1), k = caught([g * u * q, g * v * q, q], L); px[i] = t[12 * STEPS + Math.round(clamp(k + 0.03 * GRAIN[(i * 7 + ((i / n) | 0) * 131) & 4095]) * (STEPS - 1))]; }
  x.putImageData(img, 0, 0); return (hills = c);
}

// ---- The same land cut into flat three-sided pieces.
const cuts = new Map();
/** Pieces across the sheet: [{ p: three corners [x, y, height], n: the way it faces, h: its height 0-1 }], from north to south. */
export function pieces(across) {
  if (cuts.has(across)) return cuts.get(across); const s = W / across, down = Math.round(H / s), { top } = land(), z = (i, j) => heightAt([X0 + i * s, Y0 + j * s]), out = [];
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [X0 + a * s, Y0 + b * s, z(a, b)]), slant = Math.abs(q[0][2] - q[2][2]) < Math.abs(q[1][2] - q[3][2]); for (const t of slant ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) { const [a, b, c] = t.map((k) => q[k]), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m); out.push({ p: [a, b, c], n: m.map((e) => e / l), h: (a[2] + b[2] + c[2]) / 3 / top, row: j }); } }
  cuts.set(across, out); return out;
}
const sheets = new Map();
/** The tones of all pieces of one size, printed once, because there are thousands. Null where pictures can't be made. */
export function printed(look, across, az, alt, tint) {
  if (typeof OffscreenCanvas === "undefined") return null;
  const key = [across, Math.round(az), Math.round(alt), Math.round(tint * 8)].join(); if (sheets.has(key)) return sheets.get(key);
  const c = new OffscreenCanvas(W * 2, H * 2), x = c.getContext("2d"), L = toward(az, alt); x.setTransform(2, 0, 0, 2, -X0 * 2, -Y0 * 2); x.lineWidth = 0.8; x.lineJoin = "round";
  for (const q of pieces(across)) { x.fillStyle = x.strokeStyle = ink(look, Math.round(caught(q.n, L) * 32) / 32, Math.round(q.h * 12) / 12, tint); x.beginPath(); q.p.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); x.stroke(); }
  if (sheets.size > 2) sheets.delete(sheets.keys().next().value); sheets.set(key, c); return c;
}
/** How much light a piece gets, on the same scale as the picture. */
export const caught = (n, L) => clamp(n[0] * L[0] + n[1] * L[1] + n[2] * L[2] + 0.7 - L[2]);
/** Height of the model made of big pieces at a point, so the river can lie on it. */
export const onPieces = ([x, y], across) => { const s = W / across, i = clamp(Math.floor((x - X0) / s), 0, across - 1), j = clamp(Math.floor((y - Y0) / s), 0, Math.round(H / s) - 1); for (const { p: [a, b, c] } of pieces(across).slice((j * across + i) * 2, (j * across + i) * 2 + 2)) { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]), u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; if (u > -1e-6 && v > -1e-6 && u + v < 1.000001) return u * a[2] + v * b[2] + (1 - u - v) * c[2]; } return heightAt([x, y]); };
let lines;
/** Lines of equal height on the sheet, lowest first. They close outside its edges. */
export const levels = () => { if (lines) return lines; const { top } = land(), c = 9, G = { nx: Math.round(W / c) + 5, ny: H / c + 5 }, v = range(G.nx * G.ny, (k) => { const i = k % G.nx, j = Math.floor(k / G.nx); return i && j && i < G.nx - 1 && j < G.ny - 1 ? heightAt([X0 + (i - 2) * c, Y0 + (j - 2) * c]) : -1e4; }); return (lines = range(9, (i) => trace({ v, step: c, x0: X0 - 2 * c, y0: Y0 - 2 * c, ...G }, ((i + 1) / 10) * top).map(eased).map((r) => [...r, r[0]]))); };
/** Height of line number i. */
export const levelOf = (i) => ((i + 1) / 10) * land().top;
