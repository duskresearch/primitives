// The Moon as a printer sees it: one share of ink for each dot of a halftone screen, on a page you can look at from anywhere.
// Seas and craters sit at their real latitudes and longitudes. The Sun can go round, and then only the size of the dots changes.
import { clamp, hash, lerp, noise2, part, polar, rad, smooth, TAU } from "../../engine/math.mjs";
import { dotFor } from "./parts.mjs";

/** R: the Moon's radius. STEP: the distance between two dots. TILT: how far the Moon leans over, as it does in the evening sky. */
export const R = 300, STEP = 6, TILT = rad(28);
const v3 = (lat, lon) => { const a = rad(lat), b = rad(lon); return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)]; };
const in3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ---- The map. Dark seas of old lava: latitude, longitude, half width east to west and half height north to south in degrees, darkness.
const SEAS = [[33, -16, 18, 17, 0.52], [45, -32, 5, 4.4, 0.46], [28, 17, 10.6, 9.8, 0.5], [18.5, 26, 6, 4, 0.5], [8.5, 31, 13, 9.5, 0.58], [2, 24, 8, 6, 0.54], [16, 34, 8, 6, 0.52], [17, 59, 8.8, 6.7, 0.58], [1, 43, 5, 4, 0.48], [-4, 51, 9, 9, 0.52], [-13, 50, 6.4, 7, 0.48], [3, 56, 5, 5, 0.44], [-15.5, 34.5, 5.6, 5.4, 0.52], [-5, 28, 4, 6, 0.44],
  [13, 4, 4.2, 3.8, 0.42], [1.5, 1, 6, 3, 0.36], [12, -8, 5, 4.6, 0.42], [7, -31, 8, 7, 0.44], [-10, -23, 7, 6, 0.48], [-20.5, -16, 11, 9.4, 0.46], [-24, -39, 6.6, 6.4, 0.56], [-17, -32, 4, 4, 0.42], [20, -57, 13, 13, 0.54], [8, -50, 14, 12, 0.5], [35, -58, 11, 10, 0.48], [46, -54, 9, 7, 0.46], [-4, -46, 10, 8, 0.48], [22, -42, 9, 10, 0.48], [12, -36, 8, 7, 0.46],
  [57, -12, 27, 3.8, 0.42], [55, 24, 14, 3.6, 0.4], [37, 31, 7, 5, 0.34], [45, 27, 3, 3, 0.3], [57, 80, 4, 4, 0.4], [13, 86, 5, 7, 0.4], [-2, 87, 5, 7, 0.42], [7, 68, 4, 2.4, 0.36], [1, 65, 3, 3, 0.36], [51.6, -9.4, 2, 1.8, 0.54], [-5.5, -68, 3, 4, 0.54]].map(([lat, lon, ...o]) => [v3(lat, lon), rad(lat), rad(lon), ...o]);
// Young craters with bright splashes around them: latitude, longitude, reach in degrees, brightness.
const SPLASH = [[9.6, -20, 5.6, 0.3], [8, -38, 4.4, 0.26], [23.7, -47.4, 3.4, 0.34], [16, 47, 3.6, 0.24], [-32.5, 54, 3.8, 0.24], [-24.7, -65, 3.4, 0.2], [73, -10, 4, 0.2], [16, 16, 1.8, 0.2], [-43.3, -11.2, 5, 0.26], [-9, 61, 3, 0.16]].map(([a, b, ...o]) => [v3(a, b), ...o]);
const TYCHO = v3(-43.3, -11.2), EAST = [Math.cos(rad(-11.2)), 0, -Math.sin(rad(-11.2))], NORTH = [TYCHO[1] * EAST[2] - TYCHO[2] * EAST[1], TYCHO[2] * EAST[0] - TYCHO[0] * EAST[2], TYCHO[0] * EAST[1] - TYCHO[1] * EAST[0]];
// Craters wide enough for a few dots: latitude, longitude, radius in degrees. The rest of the highlands is filled with invented ones.
const CRATERS = [[-58.6, -14, 3.8], [-43.3, -11.2, 1.7], [9.6, -20, 1.7], [51.6, -9.4, 1.8], [-9, -2, 2.6], [-13.5, -3, 2], [-11.3, 4, 2.2], [-11.4, 26.4, 1.8], [-13.2, 24, 1.8], [-18, 23.5, 1.8], [-25, 60.4, 3], [-9, 61, 2.3], [-44.5, -55, 3.8], [-17.5, -40, 1.9], [-50.5, -6, 2.8], [-49.5, -21.7, 2.5], [-33, 1, 2.4], [-28, 1, 2.4], [-26, 1, 2], [-41.7, 14, 2], [-45, 40, 3.2], [50, 17, 1.6], [46.7, 44, 1.4], [46.7, 39, 1.3], [32, -30, 1.2], [29.7, -4, 1.4], [14.5, -11.3, 1.2], [-70.6, -5.8, 2], [-5.5, -68, 3.6], [-21, 33, 2.2], [31.8, 29.9, 1.6]];
/** How dark the ground is with old lava, 0 to about 0.58. */
function sea(p, lat, lon) {
  let F = 0, D = 0;
  for (let i = 0; i < SEAS.length; i++) { const S = SEAS[i], n = ((lat - S[1]) * 57.3) / S[4], c = S[0]; if (n > 3.5 || n < -3.5 || in3(c, p) < 0.75) continue; const e = ((lon - S[2]) * Math.cos((lat + S[1]) / 2) * 57.3) / S[3], q = e * e + n * n; if (q > 12) continue; const k = Math.exp(-1.5 * q); F += k; D += k * S[5]; }
  if (F < 0.07) return 0; // too far from any sea for its ragged shore to reach
  const wob = 1 + 0.5 * noise2(p[0] * 6 + 3, p[1] * 6) + 0.34 * noise2(p[0] * 15, p[1] * 15 + 9), k = smooth(part(F * wob, 0.14, 0.32));
  return k ? k * (D / F) * (1 + 0.14 * noise2(p[0] * 11 + 5, p[1] * 11)) : 0;
}
/** Every dot: x and y on the paper, how much of its cell is Moon and not sky, the way the ground faces, its height toward us, how pale it is, how far east.
 *  Worked out once, when the Moon is first drawn. A crater only visits the few dots it can reach. */
let made;
function moon() {
  if (made) return made;
  const pits = CRATERS.map(([a, b, r]) => [v3(a, b), rad(r), 0.5]), dots = [], rows = [], u = polar(STEP, Math.PI / 4), n = Math.ceil(R / STEP) + 2, c = Math.cos(TILT), s = Math.sin(TILT), side = 2 * n + 1, at = new Int32Array(side * side).fill(-1);
  for (let i = 0; pits.length < 330 && i < 900; i++) { const lat = Math.asin(hash(i, 1) * 2 - 1), lon = (hash(i, 2) - 0.5) * Math.PI, p = v3(lat * 57.3, lon * 57.3); if (hash(i, 4) > 0.12 && sea(p, lat, lon) > 0.2) continue; pits.push([p, rad(0.9 + 2.3 * hash(i, 3) ** 2.6), 0.36]); }
  for (let i = -n; i <= n; i++) { const start = dots.length; for (let j = -n; j <= n; j++) {
    const x = u[0] * i - u[1] * j, y = u[1] * i + u[0] * j, far = Math.hypot(x, y); if (far > R + STEP * 1.6) continue;
    const k = far > R * 0.999 ? (R * 0.999) / far : 1, X = ((x * c + y * s) / R) * k, Y = ((x * s - y * c) / R) * k, Z = Math.sqrt(1 - X * X - Y * Y), p = [X, Y, Z], lat = Math.asin(Y), lon = Math.atan2(X, Z);
    let pale = (0.92 + 0.07 * noise2(X * 9, Y * 9) + 0.05 * noise2(X * 23, Y * 23)) * (1 - sea(p, lat, lon));
    for (let m = 0; m < SPLASH.length; m++) { const S = SPLASH[m], t = in3(S[0], p); if (t > 0.9) pale += S[2] * Math.exp(-((Math.acos(Math.min(1, t)) / rad(S[1])) ** 1.5)); }
    const T = Math.acos(clamp(in3(TYCHO, p), -1, 1)), az = Math.atan2(in3(p, NORTH), in3(p, EAST)); pale += 0.24 * smooth(part(noise2(az * 3.1 + 40, 2), 0.05, 0.6)) * Math.exp(-T / 0.62) * smooth(part(T, 0.03, 0.09));
    at[(i + n) * side + j + n] = dots.length; dots.push([x, y, clamp(0.5 + (R - far) / STEP), X, Z, Z, pale, X, Y]);
  } if (dots.length > start) rows.push([start, dots.length]); }
  for (const [q, r, deep] of pits) {
    const x = R * (q[0] * c + q[1] * s), y = R * (q[0] * s - q[1] * c), i0 = (x * u[0] + y * u[1]) / STEP ** 2, j0 = (y * u[0] - x * u[1]) / STEP ** 2, reach = (1.5 * r * R) / STEP + 2, lim = Math.cos(1.5 * r);
    for (let i = Math.max(-n, Math.ceil(i0 - reach)); i <= Math.min(n, i0 + reach); i++) for (let j = Math.max(-n, Math.ceil(j0 - reach)); j <= Math.min(n, j0 + reach); j++) {
      const id = at[(i + n) * side + j + n]; if (id < 0) continue; const d = dots[id], X = d[7], Y = d[8], Z = d[5], t = q[0] * X + q[1] * Y + q[2] * Z; if (t < lim) continue;
      const a = Math.acos(Math.min(1, t)) / r, slope = a < 1 ? -deep * smooth(part(a, 0.4, 0.8)) : 0.6 * deep * (1 - smooth(part(a, 1, 1.5))), ex = X - q[0] * t, ey = Y - q[1] * t, ez = Z - q[2] * t, l = Math.hypot(ex, ey, ez) || 1;
      d[3] += (slope * ex) / l; d[4] += (slope * ez) / l; d[8 + 1] = (d[9] ?? Y) + (slope * ey) / l;
    }
  }
  for (const d of dots) { const l = Math.hypot(d[3], d[9] ?? d[8], d[4]) || 1; d[3] /= l; d[4] /= l; d.length = 8; }
  return (made = [dots, rows]);
}
export const DOTS = () => moon()[0];
/** The share of its square that each dot covers when the Sun stands at this angle: 0 behind you (full Moon), 90 to the right, 180 behind the Moon.
 *  Moon dust throws light back the way it came, so a full Moon is as bright at its edge as in the middle. */
export function covers(angle) {
  const a = rad(angle), sx = Math.sin(a), sz = Math.cos(a), L = lerp(1, 0.4, clamp(angle / 110)), glow = 0.075 * smooth(part(angle, 128, 172)); // glow: sunlight that came by way of the Earth
  return moon()[0].map((d) => {
    const inside = d[2], nx = d[3], nz = d[4], Z = d[5], pale = d[6], X = d[7]; if (inside <= 0) return 1;
    const m = Math.max(0, nx * sx + nz * sz) * smooth(part(X * sx + Z * sz, -0.05, 0.1)), b = pale * (L * ((2 * m) / (m + Z + 0.02)) + (1 - L) * m * 1.25);
    return 1 - inside * clamp(Math.min(0.955, 1.02 * b ** 0.92) + glow * pale);
  });
}

/** An eye above the paper. It turns the sheet about q, leans it back by tilt and stands far away from q; whatever lies at q keeps its size and place.
 *  Returns at(x, y, height), flat(points, height) for an outline, and on(g, x, y, draw) to draw lettering lying on the sheet. */
export function eye({ q, to = q, zoom = 1, turn, tilt, far }) {
  const c = Math.cos(rad(turn)), s = Math.sin(rad(turn)), C = Math.cos(rad(tilt)), S = Math.sin(rad(tilt)), near = far * 0.05;
  const rel = (x, y, z) => { const a = x - q[0], b = y - q[1], u = a * s + b * c; return [a * c - b * s, u * C - z * S, far - u * S - z * C]; }, put = ([x, v, d]) => { const k = (far / d) * zoom; return [to[0] + x * k, to[1] + v * k, k]; };
  const at = (x, y, z = 0) => { const r = rel(x, y, z); return r[2] < near ? null : put(r); };
  const flat = (pts, z = 0) => { const r = pts.map((p) => rel(p[0], p[1], p[2] ?? z)), out = []; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if (a[2] >= near) out.push(put(a)); if (a[2] >= near !== b[2] >= near) { const t = (near - a[2]) / (b[2] - a[2]); out.push(put([lerp(a[0], b[0], t), lerp(a[1], b[1], t), near])); } }); return out; };
  const on = (g, x, y, draw) => { const o = at(x, y), a = at(x + 1, y), b = at(x, y + 1); if (!o || !a || !b) return; const px = g.px, m = [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]], area = Math.abs(m[0] * m[3] - m[1] * m[2]); if (area < 1e-5) return; g.ctx.save(); g.ctx.transform(...m, o[0], o[1]); g.px = px / Math.sqrt(area); draw(g); g.ctx.restore(); g.px = px; };
  return { at, flat, on, level: tilt < 0.01 };
}
const QUARTERS = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]];
/** Print the Moon. cover: the list from covers(). Solid stretches of a row go down as one strip, everything else as round dots. */
export function ink(g, color, cover, e) {
  const [DOTS, ROWS] = moon();
  const c = g.ctx, [x0, y0, x1, y1] = g.env.view, half = STEP * Math.SQRT1_2; c.beginPath();
  const strip = (a, b) => { const [p, q] = [DOTS[a], DOTS[b]], far = Math.min(e.at(p[0], p[1])?.[2] ?? 1, e.at(q[0], q[1])?.[2] ?? 1), w = half * ((STEP * far) / g.px < 14 ? 0.66 : 0.52), o = e.flat([[p[0] + w, p[1] + w], [q[0] + w, q[1] + w], [q[0] - w, q[1] - w], [p[0] - w, p[1] - w]]); o.forEach((v, i) => (i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]))); c.closePath(); };
  const spot = (n) => {
    const r = dotFor(cover[n], STEP); if (r < 0.1) return; const [x, y] = DOTS[n], o = e.at(x, y); if (!o) return; const m = r * o[2] * 1.1; if (o[0] < x0 - m || o[0] > x1 + m || o[1] < y0 - m || o[1] > y1 + m) return;
    if (e.level) { c.moveTo(o[0] + r, o[1]); c.arc(o[0], o[1], r, 0, TAU); return; }
    if (m > 24 * g.px) { for (let i = 0; i < 36; i++) { const q = e.at(x + r * Math.cos((i / 36) * TAU), y + r * Math.sin((i / 36) * TAU)); if (!q) return; i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.closePath(); return; }
    // a circle seen at a slant is an ellipse: four curves, or for a very small one a level ellipse, which is quicker
    const a = e.at(x + r, y), b = e.at(x, y + r); if (!a || !b) return; const [X, Y] = o, A = a[0] - X, B = b[0] - X, C = a[1] - Y, D = b[1] - Y, k = 0.5523;
    if (m > 4 * g.px) { c.moveTo(X + A, Y + C); for (const [i, j, l, n] of QUARTERS) c.bezierCurveTo(X + A * (i + k * l) + B * (j + k * n), Y + C * (i + k * l) + D * (j + k * n), X + A * (l + k * i) + B * (n + k * j), Y + C * (l + k * i) + D * (n + k * j), X + A * l + B * n, Y + C * l + D * n); return; }
    const Q = Math.hypot(A + D, C - B) / 2, P = Math.hypot(A - D, C + B) / 2, w = Q + P, h = Math.abs(Q - P);
    if (m < 1.2 * g.px) c.rect(X - w * 0.886, Y - h * 0.886, w * 1.772, h * 1.772); else { c.moveTo(X + w, Y); c.ellipse(X, Y, w, h, 0, 0, TAU); }
  };
  for (const [a, b] of ROWS) for (let n = a; n < b; n++) { let m = n; while (m < b && cover[m] > 0.985) m++; if (m > n + 7) { spot(n); strip(n, m - 1); n = m - 1; } spot(n); }
  g._paint({ fill: color }); return g;
}
