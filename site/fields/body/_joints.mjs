import { clamp, hash, range, smooth, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

// The bones of a left leg, modeled in millimeters from the middle of the hip joint: x away from the body's midline, y backward, z up.
// Each bone is a smooth blend of simple solids, turned into a mesh once and then drawn like any solid.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]);
// each solid is a function of x, y, z that gives the distance to its surface, below zero inside
const ball = ([a, b, c], r) => (x, y, z) => Math.sqrt((x - a) * (x - a) + (y - b) * (y - b) + (z - c) * (z - c)) - r;
const egg = ([a, b, c], [r, s, t], grow = 0) => { const p = 1 / (r + grow), q = 1 / (s + grow), o = 1 / (t + grow), least = Math.min(r, s, t) + grow; return (x, y, z) => { const u = (x - a) * p, v = (y - b) * q, w = (z - c) * o, k = Math.sqrt(u * u + v * v + w * w), m = Math.sqrt(u * u * p * p + v * v * q * q + w * w * o * o); return m < 1e-9 ? -least : (k * (k - 1)) / m; }; };
const rod = (a, b, ra, rb = ra) => { const [ax, ay, az] = a, X = b[0] - ax, Y = b[1] - ay, Z = b[2] - az, L = 1 / (X * X + Y * Y + Z * Z); return (x, y, z) => { const u = x - ax, v = y - ay, w = z - az, k = (u * X + v * Y + w * Z) * L, t = k < 0 ? 0 : k > 1 ? 1 : k, p = u - X * t, q = v - Y * t, r = w - Z * t; return Math.sqrt(p * p + q * q + r * r) - ra - (rb - ra) * t; }; };
const join = (a, b, k) => { const g = a > b ? a - b : b - a, m = a < b ? a : b; if (g >= k) return m; const h = k - g; return m - (h * h) / (4 * k); };
const carve = (a, b, k) => -join(-a, b, k);
/** An upright shaft: its middle and its radius are smooth curves of the height. keys: [x, y, z, radius] from the top down. */
const shaft = (keys) => {
  const n = keys.length, top = keys[0][2], low = keys[n - 1][2], slope = keys.map((_, i) => { const a = keys[Math.max(0, i - 1)], b = keys[Math.min(n - 1, i + 1)]; return [0, 1, 3].map((m) => (b[m] - a[m]) / (b[2] - a[2])); });
  return (x, y, z) => {
    const h = z > top ? top : z < low ? low : z; let i = 0; while (i < n - 2 && h < keys[i + 1][2]) i++;
    const A = keys[i], B = keys[i + 1], sa = slope[i], sb = slope[i + 1], D = B[2] - A[2], t = (h - A[2]) / D, t2 = t * t, t3 = t2 * t, p = 2 * t3 - 3 * t2 + 1, q = (t3 - 2 * t2 + t) * D, r = 1 - p, s = (t3 - t2) * D;
    const u = x - (A[0] * p + sa[0] * q + B[0] * r + sb[0] * s), v = y - (A[1] * p + sa[1] * q + B[1] * r + sb[1] * s), w = z - h; return Math.sqrt(u * u + v * v + w * w) - (A[3] * p + sa[2] * q + B[3] * r + sb[2] * s);
  };
};
// a smooth curve through points
const bend = (q, n) => range((q.length - 1) * n + 1, (i) => { const u = Math.min(q.length - 1 - 1e-6, i / n), k = Math.floor(u), t = u - k, P = [k - 1, k, k + 1, k + 2].map((m) => q[clamp(m, 0, q.length - 1)]); return q[0].map((_, m) => 0.5 * (2 * P[1][m] + (P[2][m] - P[0][m]) * t + (2 * P[0][m] - 5 * P[1][m] + 4 * P[2][m] - P[3][m]) * t * t + (3 * P[1][m] - P[0][m] - 3 * P[2][m] + P[3][m]) * t ** 3)); });

export const AXIS = [0, 8, -414];              // the line the knee bends around
const NECK = [-0.727, -0.05, 0.685], MOUTH = [0.66, -0.24, -0.712];
const knuckles = (grow) => { const a = egg([-23, 14, -416], [14, 21, 22], grow), b = egg([-22, -4, -414], [15, 28, 25], grow), c = egg([23, 14, -416], [14, 21, 22], grow), d = egg([22, -4, -414], [15, 28, 25], grow); return (x, y, z) => join(join(join(a(x, y, z), b(x, y, z), 8), c(x, y, z), 6), d(x, y, z), 8); };
const KNOB = knuckles(0), DISH = knuckles(1.4);
/** Blend a list of [solid, softness] one after another. A third entry of true cuts the solid away. */
const build = (first, parts) => (x, y, z) => { let d = first(x, y, z); for (let i = 0; i < parts.length; i++) { const p = parts[i], e = p[0](x, y, z); d = p[2] ? carve(d, e, p[1]) : join(d, e, p[1]); } return d; };
const femur = build(shaft([[44, 3, -41, 18], [40, 0, -90, 15.5], [32, -6, -170, 14], [22, -8, -250, 13.8], [12, -4, -330, 16], [5, 0, -388, 25]]), [
  [rod([6, 0, -5], [44, 3, -41], 14.5, 18), 12], [egg([59, 12, -22], [14, 19, 24]), 16], [egg([29, 17, -80], [8, 9, 13]), 12], [KNOB, 16], [egg([-36, 7, -406], [7, 11, 11]), 10], [egg([36, 7, -406], [7, 11, 11]), 10], [rod([0, 10, -446], [0, 60, -424], 11), 6, true], [ball([0, 0, 0], 24), 2.5]]);
const tibia = build(shaft([[-1, 2, -474, 25], [0, -2, -520, 15], [0, -3, -640, 11.5], [0, 0, -780, 11.5], [-2, 2, -812, 18]]), [
  [egg([-20, 5, -457], [20, 27, 24.5]), 9], [egg([20, 5, -457], [20, 27, 24.5]), 9], [egg([2, -21, -490], [8, 8, 13]), 10], [egg([-17, 0, -826], [6, 11, 13]), 8], [DISH, 2, true], [rod([-9, -14, -838], [16, -14, -838], 14), 4, true]]);
const fibula = shaft([[36, 17, -472, 9], [31, 18, -520, 5.5], [27, 12, -650, 5.5], [24, 9, -780, 6], [22, 6, -835, 8.5]]);
const CREST = bend([[30, -44, 80], [42, -30, 112], [48, 6, 138], [34, 42, 142], [4, 74, 128], [-28, 98, 100], [-40, 102, 70]], 3);
const blade = CREST.map((c, i) => { const u = i / (CREST.length - 1); return rod([-6 - u * 18, 6 + u * 32, 26 + u * 6], c, 11, 3.5); }), brim = CREST.slice(1).map((c, i) => rod(CREST[i], c, 6.5));
const wing = (x, y, z) => { let d = 1e9, e = 1e9; if (z < 0) return blade[9](x, y, z); for (let i = 0; i < blade.length; i++) d = join(d, blade[i](x, y, z), 9); for (let i = 0; i < brim.length; i++) { const q = brim[i](x, y, z); if (q < e) e = q; } return join(d, e, 6); };
// a soft lip runs around the edge of the cup and deepens it
const lip = (x, y, z) => { const h = x * MOUTH[0] + y * MOUTH[1] + z * MOUTH[2], r = Math.sqrt(Math.max(0, x * x + y * y + z * z - h * h)) - 30; return Math.sqrt(r * r + (h - 5) * (h - 5)) - 4.4; };
const hip = build(ball([-4, 2, 3], 35), [
  [wing, 16], [rod([-24, -16, -2], [-78, -44, -26], 12, 9), 12], [rod([-79, -44, -26], [-80, -40, -54], 9.5, 8.5), 8], [rod([-79, -40, -56], [-42, 18, -90], 8), 10], [rod([-16, 26, -14], [-32, 38, -80], 17, 15), 12], [rod([-20, 40, 4], [-46, 54, -14], 8, 3), 8],
  [ball([0, 0, 0], 26.4), 4, true], [rod([4, -2, -5], [66, -26, -70], 25, 31), 6, true], [lip, 5]]); // the cup opens outward, down and a little forward

/** Turn a solid into a mesh of small quads (surface nets), then push every corner onto the true surface. */
function mesh(f, lo, hi, h) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1), [A, B, C] = n, val = new Float32Array(A * B * C), at = (i, j, k) => i + A * (j + B * k);
  // whole blocks far from the surface only need their sign
  const S = 4; for (let k0 = 0; k0 < C; k0 += S) for (let j0 = 0; j0 < B; j0 += S) for (let i0 = 0; i0 < A; i0 += S) { const m = (S - 1) / 2, mid = f(lo[0] + (i0 + m) * h, lo[1] + (j0 + m) * h, lo[2] + (k0 + m) * h), far = Math.abs(mid) > S * h * 1.25; for (let k = k0; k < Math.min(C, k0 + S); k++) for (let j = j0; j < Math.min(B, j0 + S); j++) for (let i = i0; i < Math.min(A, i0 + S); i++) val[at(i, j, k)] = far ? mid : f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); }
  const id = new Int32Array(A * B * C).fill(-1), F = [], EDGES = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  let V = [], N = []; const v = new Float64Array(8), e = 0.4;
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    let neg = 0; for (let q = 0; q < 8; q++) if ((v[q] = val[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]) < 0) neg++; if (!neg || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, c = 0; for (const [a, b] of EDGES) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++; }
    let x = lo[0] + (i + sx / c) * h, y = lo[1] + (j + sy / c) * h, z = lo[2] + (k + sz / c) * h, nx, ny, nz;
    // four samples around the point give both the distance and the way out
    for (let r = 0; r < 3; r++) { const p = f(x + e, y - e, z - e), q = f(x - e, y - e, z + e), s = f(x - e, y + e, z - e), w = f(x + e, y + e, z + e); nx = p - q - s + w; ny = -p - q + s + w; nz = -p + q - s + w; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; if (r === 2) break; const d = clamp((p + q + s + w) / 4 / Math.max(0.5, l / (4 * e)), -h * 0.6, h * 0.6); x -= nx * d; y -= ny * d; z -= nz * d; }
    id[at(i, j, k)] = V.length; V.push([x, y, z]); N.push([nx, ny, nz]);
  }
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) {
    const v = val[at(i, j, k)] < 0, add = (w, a, b, c, d) => { if (v === w < 0) return; const q = [a, b, c, d].map((x) => id[x]); if (q.includes(-1)) return; F.push(v ? q : q.reverse()); };
    add(val[at(i + 1, j, k)], at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k)); add(val[at(i, j + 1, k)], at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1)); add(val[at(i, j, k + 1)], at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k));
  }
  // the marks of the grid are rubbed out: every corner moves a little toward its neighbors, and so does the light on it
  const near = V.map(() => new Set()); for (const q of F) q.forEach((a, m) => { near[a].add(q[(m + 1) % 4]); near[q[(m + 1) % 4]].add(a); });
  const rub = (list, k) => list.map((p, i) => { const N = near[i], c = [0, 0, 0]; if (!N.size) return p; for (const j of N) for (let m = 0; m < 3; m++) c[m] += list[j][m] / N.size; return p.map((q, m) => q + (c[m] - q) * k); });
  V = rub(rub(V, 0.5), 0.5); N = rub(rub(rub(N, 0.6), 0.6), 0.6).map((q) => { const l = len(q) || 1; return q.map((v) => v / l); });
  return { V, N, F, rub };
}
const built = {};
const gloss = { // where a bone wears cartilage, 0 to 1
  femur: (p) => { if (p[2] > -200) return smooth((30 - Math.abs(len(p) - 24) * 12 + (dot(p, NECK) - 2)) / 14 ) * (len(p) < 25.2 ? 1 : 0); return smooth((3.4 - KNOB(...p)) / 3) * smooth(((p[1] > 10 ? -400 : p[1] < -14 ? -396 : -412) - p[2] + 5) / 11) * (1 - smooth((11 - Math.abs(p[0])) / 6) * smooth((p[1] + 1) / 9)) * smooth((40 - Math.abs(p[0])) / 7); },
  tibia: (p) => smooth((2.5 - Math.abs(DISH(...p))) / 1.5) * smooth((p[2] + 462) / 4),
  hip: (p) => Math.max(smooth((30 - len(p)) / 3), 0.75 * smooth((5.6 - Math.hypot(len(sub(p, MOUTH.map((q) => q * dot(p, MOUTH)))) - 30, dot(p, MOUTH) - 5)) / 1.6)), fibula: () => 0,
};
const SOLID = { femur: [femur, [[-52, -46, -452], [86, 50, 34]], 3], tibia: [tibia, [[-52, -40, -852], [52, 44, -428]], 3.4], fibula: [fibula, [[8, -8, -852], [52, 36, -456]], 3.4], hip: [hip, [[-98, -72, -112], [66, 122, 156]], 2.9] };
/** A bone as a mesh, made the first time it is asked for. */
export function bone3(name, coarse) {
  const key = name + (coarse ? "-" : ""); if (built[key]) return built[key];
  const [f, [lo, hi], h] = SOLID[name], m = mesh(f, lo, hi, coarse ? h * (name === "hip" ? 1.35 : 1.3) : h); const coat = m.rub(m.rub(m.V.map((p) => [gloss[name](p)]), 0.6), 0.6); m.skin = m.F.map((q) => Math.round(q.reduce((s, v) => s + coat[v][0], 0) * 6));
  return (built[key] = m);
}

// ---- the cut -------------------------------------------------------------------------------------------------------------------
const NOTCH = -242, cutsMade = new Map(); // the slice is taken off the knee only, never the shaft above this height
/** Where a flat cut from front to back, at this x, meets the skin of a bone: closed loops of points in the bone's own space. */
function slice(name, x) {
  const key = name + x.toFixed(2); if (cutsMade.has(key)) return cutsMade.get(key); if (cutsMade.size > 120) cutsMade.clear();
  const f = SOLID[name][0], h = 3, y0 = -49, z0 = name === "femur" ? -454 : -560, A = 36, B = name === "femur" ? 72 : 47, val = range(A * B, (n) => { const i = n % A, j = Math.floor(n / A); return i && j && i < A - 1 && j < B - 1 ? f(x, y0 + i * h, z0 + j * h) : 1; }), next = new Map(), where = new Map();
  for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(([a, b]) => val[a + A * b]), cross = [];
    for (let e = 0; e < 4; e++) { const p = c[e], q = c[(e + 1) % 4], a = v[e], b = v[(e + 1) % 4]; if (a < 0 === b < 0) continue; const id = `${Math.min(p[0], q[0])},${Math.min(p[1], q[1])},${e % 2}`, t = a / (a - b); where.set(id, [x, y0 + (p[0] + (q[0] - p[0]) * t) * h, z0 + (p[1] + (q[1] - p[1]) * t) * h]); cross.push([id, a < 0]); }
    cross.forEach(([id, leaves], k) => { if (leaves) next.set(id, cross[(k + 1) % cross.length][0]); });
  }
  const loops = []; while (next.size) { const loop = []; let at = next.keys().next().value; while (next.has(at)) { loop.push(where.get(at)); const n = next.get(at); next.delete(at); at = n; } if (loop.length > 8) loops.push({ pts: loop, coat: loop.map((p) => gloss[name](p)) }); }
  cutsMade.set(key, loops); return loops;
}
/** The flat face of the cut: a hard shell outside, a net of thin struts inside, and the pale coat of cartilage where bones meet. */
function face(g, look, M, name, x, view) {
  const ctx = g.ctx, px = g.px, bone = mix(look.bone, look.nerve, 0.12), coat = mix(look.vein, mix(look.ink, look.bone, 0.5), 0.8), o = put(M, [x, 0, 0]), up = put(M, [x, 0, 1]), lean = Math.atan2(up[1] - o[1], up[0] - o[0]);
  for (const { pts, coat: worn } of slice(name, x)) {
    const P = pts.map((p) => put(M, p)), n = P.length, ys = pts.map((p) => p[1]), zs = pts.map((p) => p[2]), y0 = Math.min(...ys), y1 = Math.max(...ys), z0 = Math.min(...zs), z1 = Math.max(...zs), path = () => { ctx.beginPath(); P.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](p[0], p[1])); ctx.closePath(); };
    ctx.save(); ctx.lineJoin = "round"; ctx.lineCap = "round"; path(); ctx.fillStyle = mix(bone, look.muscle, 0.3); ctx.fill(); ctx.clip();
    ctx.fillStyle = mix(mix(bone, look.muscle, 0.3), mix(shade(look.muscle, -0.42), look.deep, 0.25), 0.72); ctx.beginPath();
    for (let j = 0; j < 104; j++) for (let i = 0; i < 32; i++) { const k = i + j * 32, y = -48 + (i + (j % 2) / 2 + 0.5 * hash(k, 31)) * 3.1, z = -560 + (j + 0.5 * hash(k, 32)) * 3.3; if (y < y0 || y > y1 || z < z0 || z > z1) continue; const q = put(M, [x, y, z]); if (q[0] < view[0] - 3 || q[0] > view[2] + 3 || q[1] < view[1] - 3 || q[1] > view[3] + 3) continue; const r = 0.4 + 0.65 * hash(k, 33); ctx.moveTo(q[0] + r * 1.7 * Math.cos(lean), q[1] + r * 1.7 * Math.sin(lean)); ctx.ellipse(q[0], q[1], r * 1.7, r, lean + 0.5 * (hash(k, 34) - 0.5), 0, TAU); }
    ctx.fill(); path(); ctx.strokeStyle = shade(bone, 0.2); ctx.lineWidth = 6.4; ctx.stroke();
    for (const [w, c] of [[11, look.edge], [10.2, coat], [3.4, shade(coat, 0.4)]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i < n; i++) if (worn[i] > 0.45 && worn[(i + 1) % n] > 0.45) { ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[(i + 1) % n][0], P[(i + 1) % n][1]); } ctx.stroke(); }
    ctx.restore(); path(); ctx.strokeStyle = look.edge; ctx.lineWidth = 2 * px; ctx.lineJoin = "round"; ctx.stroke();
  }
}

// ---- moving and drawing --------------------------------------------------------------------------------------------------------
export const mul = (A, B) => range(3, (i) => range(3, (j) => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]));
export const put = (M, p) => [0, 1, 2].map((i) => M.r[i][0] * p[0] + M.r[i][1] * p[1] + M.r[i][2] * p[2] + M.t[i]);
export const after = (A, B) => ({ r: mul(A.r, B.r), t: put(A, B.t) }); // first B, then A
export const STILL = { r: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [0, 0, 0] };
export const spin = (axis, deg, c = [0, 0, 0]) => { const a = (deg * Math.PI) / 180, k = Math.cos(a), s = Math.sin(a), r = axis === "x" ? [[1, 0, 0], [0, k, -s], [0, s, k]] : axis === "y" ? [[k, 0, s], [0, 1, 0], [-s, 0, k]] : [[k, -s, 0], [s, k, 0], [0, 0, 1]]; const q = put({ r, t: [0, 0, 0] }, c); return { r, t: sub(c, q) }; };
/** The camera: az turns it from the front (0) toward the outer side (90), el lifts it, roll turns the page. Gives [page x, page y, nearness]. */
export function eye(az, el, roll) {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180, q = (roll * Math.PI) / 180, X = [Math.cos(a), Math.sin(a), 0], Z = [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)], Y = [Math.sin(a) * Math.sin(e), -Math.cos(a) * Math.sin(e), -Math.cos(e)];
  return { r: [X.map((v, i) => v * Math.cos(q) - Y[i] * Math.sin(q)), X.map((v, i) => v * Math.sin(q) + Y[i] * Math.cos(q)), Z], t: [0, 0, 0] };
}
const ramps = new Map();
const ramp = (look, k) => { const key = look.bone + k; if (!ramps.has(key)) { const bone = mix(look.bone, look.nerve, 0.1), c = mix(bone, mix(look.vein, mix(look.ink, look.bone, 0.5), 0.74), k / 24), dark = mix(shade(c, -0.66), look.deep, 0.38), lit = shade(c, 0.72); ramps.set(key, range(256, (i) => { const v = i / 255; return v < 0.55 ? mix(dark, c, smooth(v / 0.55)) : mix(c, lit, (v - 0.55) / 0.45); })); } return ramps.get(key); };
const unit = (v) => { const l = len(v); return v.map((q) => q / l); }, LIGHT = unit([-0.55, -0.62, 0.62]), HALF = unit([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);
/** Draw bones and straps together, sorted by depth. bones: [{ name, pose }]. straps: [{ pts, thick, color }] in space. */
export function skeleton(g, look, cam, bones, straps, view) {
  const jobs = [], ctx = g.ctx, px = g.px;
  for (const { name, pose, cut = 99 } of bones) {
    const gone = (p) => p[0] > cut && p[2] < NOTCH;
    const m = bone3(name, px > 0.95), M = after(cam, pose), off = m.V.map((v) => cut < 99 && gone(v)), P = m.V.map((v, i) => put(M, off[i] ? [cut, v[1], v[2]] : v)), [r0, r1, r2] = M.r, up = new Float32Array(m.N.length);
    // light on every corner: a soft body tone and a highlight
    const tone = m.N.map(([nx, ny, nz], i) => { const X = r0[0] * nx + r0[1] * ny + r0[2] * nz, Y = r1[0] * nx + r1[1] * ny + r1[2] * nz, Z = (up[i] = r2[0] * nx + r2[1] * ny + r2[2] * nz), shine = Math.max(0, X * HALF[0] + Y * HALF[1] + Z * HALF[2]); return [0.08 + 0.55 * clamp((X * LIGHT[0] + Y * LIGHT[1] + Z * LIGHT[2] + 0.25) / 1.25) - 0.1 * (1 - clamp(Z * 2.2)), 0.07 * shine ** 9, 0.34 * shine ** 34]; });
    m.F.forEach((q, i) => {
      if (off[q[0]] && off[q[1]] && off[q[2]] && off[q[3]]) return;
      const a = P[q[0]], b = P[q[1]], c = P[q[2]], d = P[q[3]], area = (c[0] - a[0]) * (d[1] - b[1]) - (c[1] - a[1]) * (d[0] - b[0]); if (area >= 0) return;
      const x = (a[0] + b[0] + c[0] + d[0]) / 4, y = (a[1] + b[1] + c[1] + d[1]) / 4; if (x < view[0] - 9 || x > view[2] + 9 || y < view[1] - 9 || y > view[3] + 9) return;
      const k = m.skin[i], [va, vb, vc, vd] = q.map((v) => tone[v][0] + tone[v][1] * (1 + k * 0.02) + (tone[v][2] * k) / 24);
      jobs.push([(a[2] + b[2] + c[2] + d[2]) / 4, 0, a, b, c, d, x, y, ramp(look, k), va, vb, vc, vd]);
    });
    // the outline runs where the light on the skin turns away from us, between the corners of the mesh
    for (const q of m.F) { let n = 0, p; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) & 3], u = up[a], v = up[b]; if (u < 0 === v < 0 || off[a] || off[b]) continue; const t = u / (u - v), A = P[a], B = P[b], z = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; if (n++ % 2) jobs.push([Math.max(p[2], z[2]) + 3.7, 1, p, z]); else p = z; } }
  }
  for (const s of straps) { const P = s.pts.map((p) => put(cam, p)); jobs.push([Math.max(...P.map((p) => p[2])) + (s.near ?? 6), 2, P, s]); }
  jobs.sort((a, b) => a[0] - b[0]);
  ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
  // the outside line lies under everything, so it never breaks
  ctx.strokeStyle = look.edge; ctx.lineWidth = 3.4 * px; ctx.beginPath(); for (const j of jobs) if (j[1] === 1) { ctx.moveTo(j[2][0], j[2][1]); ctx.lineTo(j[3][0], j[3][1]); } ctx.stroke();
  for (const j of jobs) {
    if (j[1] === 0) {
      const [, , a, b, c, d, x, y, R, va, vb, vc, vd] = j, grow = (p) => { const u = p[0] - x, v = p[1] - y, k = 1 + ((px > 0.7 ? 0.4 : 0.8) * px) / Math.max(0.6 * px, Math.hypot(u, v)); return [x + u * k, y + v * k]; }, p = grow(a), q = grow(b), r = grow(c), s = grow(d), v = (va + vb + vc + vd) / 4, col = (z) => R[Math.round(clamp(z) * 255)];
      // the light changes evenly across each small face, so the bone looks smooth
      const e = [c[0] - a[0], c[1] - a[1]], f = [d[0] - b[0], d[1] - b[1]], D = e[0] * f[1] - e[1] * f[0], de = vc - va, df = vd - vb; let gx = 0, gy = 0; if (Math.abs(D) > 0.05) { gx = (de * f[1] - df * e[1]) / D; gy = (df * e[0] - de * f[0]) / D; }
      const G = Math.hypot(gx, gy), S = G ? Math.min(Math.max(...[a, b, c, d].map((z) => Math.abs((z[0] - x) * gx + (z[1] - y) * gy))) / G, 6) : 0;
      if (G * S * 255 > 2.5 && Math.hypot(...e) > 5 * px) { const m = ctx.createLinearGradient(x - (gx / G) * S, y - (gy / G) * S, x + (gx / G) * S, y + (gy / G) * S); m.addColorStop(0, col(v - G * S)); m.addColorStop(1, col(v + G * S)); ctx.fillStyle = m; } else ctx.fillStyle = col(v);
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.lineTo(r[0], r[1]); ctx.lineTo(s[0], s[1]); ctx.fill();
    }
    else if (j[1] === 1) { ctx.strokeStyle = look.edge; ctx.lineWidth = 1.5 * px; ctx.beginPath(); ctx.moveTo(j[2][0], j[2][1]); ctx.lineTo(j[3][0], j[3][1]); ctx.stroke(); }
    else {
      // a ligament is a flat band of fibers that fans out where it grows into the bone
      const [, , P, s] = j, n = P.length, run = P.reduce((l, p, i) => [...l, i ? l[i - 1] + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0], []), half = P.map((_, i) => { const e = Math.abs((2 * run[i]) / (run[n - 1] || 1) - 1); return (s.thick / 2) * (1 + 0.6 * e ** 4) * (e > 0.92 ? Math.sqrt(Math.max(0, 1 - ((e - 0.92) / 0.08) ** 2)) : 1); }), way = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), at = (i, o) => [P[i][0] + way[i][0] * half[i] * o, P[i][1] + way[i][1] * half[i] * o];
      const strip = (o0, o1, fill, line) => { ctx.beginPath(); for (let i = 0; i < n; i++) ctx[i ? "lineTo" : "moveTo"](...at(i, o0)); for (let i = n - 1; i >= 0; i--) ctx.lineTo(...at(i, o1)); ctx.closePath(); if (line) { ctx.strokeStyle = line; ctx.lineWidth = 2.6 * px; ctx.stroke(); } ctx.fillStyle = fill; ctx.fill(); }, dark = way[n >> 1][0] > 0 ? 1 : -1;
      strip(-1, 1, s.color, look.edge); strip(dark * 0.35, dark, shade(s.color, -0.22)); strip(-dark * 0.8, -dark * 0.35, shade(s.color, 0.3));
      for (const o of [-0.62, -0.3, 0.02, 0.3, 0.66]) { ctx.strokeStyle = shade(s.color, -0.4); ctx.globalAlpha = 0.6; ctx.lineWidth = 0.9 * px; ctx.beginPath(); for (let i = 0; i < n; i++) ctx[i ? "lineTo" : "moveTo"](...at(i, o)); ctx.stroke(); ctx.globalAlpha = 1; }
    }
  }
  ctx.restore();
  if (cam.r[2][0] > 0.1) for (const { name, pose, cut = 99 } of bones) if (cut < 46) face(g, look, after(cam, pose), name, cut, view);
}
