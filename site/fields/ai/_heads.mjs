// Turned and lacquered heads. Twelve numbers from 0 to 1 make one: the body is an outline spun on a lathe, the nose is a peg, and the eyes, brows and mouth are inlaid.
import { clamp, lerp, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import look from "./look.mjs";

// 0 width  1 jaw  2 neck  3 nose length  4 nose height  5 nose thickness  6 eye size  7 eyes apart  8 brow  9 smile  10 hat height  11 brim
/** The outline of the body from the foot up: [radius, height]. Works a little beyond 0 and 1 as well. */
function points(n) {
  const F = lerp(60, 100, n[0]), J = F * lerp(0.62, 1.02, clamp(n[1], -0.2, 1.15)), k = Math.max(16, lerp(24, 58, n[2])), hat = Math.max(0, n[10]) * 150, B = F * 0.93 + Math.max(0, n[11]) * 62, wide = clamp(hat / 40), peak = clamp((n[10] - 0.55) * 1.9), top = F * lerp(0.9, 0.2, peak), z = 238;
  return [[58, 0], [61, 5], [58, 11], [k + 4, 17], [k, 27], [k, 38], [J * 0.74, 49], [J, 78], [lerp(J, F, 0.72), 112], [F, 150], [F * 0.985, 192], [F * 0.93, 228], [B, z + 3], [B, z + 9], [F * 0.9, z + 13], [lerp(F * 0.87, top, 0.4), z + 15 + hat * 0.5], [lerp(F * 0.75, top, wide), z + lerp(29, 18, wide) + hat], [lerp(F * 0.42, top * 0.6, wide), z + lerp(47, 31, wide) + hat], [0.5, z + lerp(55, 38, wide) + hat]];
}
/** A smooth curve through the points that never overshoots: gives the radius at any height. */
export function outline(n) {
  const p = points(n), m = p.length, d = range(m - 1, (i) => (p[i + 1][0] - p[i][0]) / (p[i + 1][1] - p[i][1])), t = range(m, (i) => (i === 0 ? d[0] : i === m - 1 ? d[m - 2] * 2.6 : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  const r = (z) => { if (z <= 0) return p[0][0]; if (z >= p[m - 1][1]) return 0; let i = 0; while (p[i + 1][1] < z) i++; const h = p[i + 1][1] - p[i][1], u = (z - p[i][1]) / h, a = u * u * (3 - 2 * u); return Math.max(0, p[i][0] * (1 - a) + p[i + 1][0] * a + h * (t[i] * u * (1 - u) ** 2 - t[i + 1] * u * u * (1 - u))); };
  r.top = p[m - 1][1]; r.marks = p.map((q) => q[1]); r.band = clamp(n[10] * 6); return r;
}
/** Two bodies averaged height by height, as a fade between two pictures would. */
export const halfway = (a, b) => { const r = (z) => (a(z) + b(z)) / 2; r.top = Math.max(a.top, b.top); r.marks = [...a.marks, ...b.marks].sort((x, y) => x - y); r.band = 0.5; return r; };

// Light. A skin leaning by nz, seen at x across the head (-1 to 1), gets a step on a ladder of 80 shades of its lacquer.
const XS = [-1, -0.94, -0.76, -0.56, -0.4, -0.24, 0.08, 0.5, 0.82, 0.95, 1], FEW = [0, 2, 4, 5, 7, 10], L = [-0.6, 0.52, 0.61], LO = -0.86, STEP = 0.0235, LEAN = 60;
const glint = (x, nz, se, ce) => { const f = Math.sqrt(Math.max(0, 1 - nz * nz)), y = Math.sqrt(Math.max(0, 1 - x * x)), dif = Math.max(0, f * x * L[0] + f * y * L[1] + nz * L[2]), hx = L[0], hy = L[1] + ce, hz = L[2] + se, sp = Math.max(0, (f * x * hx + f * y * hy + nz * hz) / Math.hypot(hx, hy, hz)); return -0.68 + 0.92 * dif + 0.95 * sp ** 60 + 0.16 * sp ** 9 + (x > 0.88 ? (0.16 * (x - 0.88)) / 0.12 : 0); };
let table = { se: -1 };
const steps = (se, ce) => { const k = Math.round(se * 200); if (table.se !== k) table = { se: k, t: range(LEAN * 2 + 1, (i) => XS.map((x) => clamp(Math.round((glint(x, (i - LEAN) / LEAN, se, ce) - LO) / STEP), 0, 79))) }; return table.t; };
const rgb = (c) => (c[0] === "#" ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number)), ground = rgb(look.ground), KNOTS = 9, anchors = new Map(), ladders = new Map();
const knots = (c) => { if (!anchors.has(c)) anchors.set(c, range(KNOTS, (i) => { const k = LO + (i / (KNOTS - 1)) * 79 * STEP; return rgb(k > 0.55 ? mix(shade(c, 0.55), look.flare, clamp((k - 0.55) / 0.5)) : shade(c, k)); })); if (anchors.size > 900) anchors.clear(); return anchors.get(c) ?? knots(c); };
/** All 80 shades of a lacquer, with some of it sunk into the dark. */
const ladder = (c, dim) => { const d = Math.round(dim * 50) / 50, key = c + d; if (!ladders.has(key)) { if (ladders.size > 900) ladders.clear(); const a = knots(c); ladders.set(key, range(80, (i) => { const u = (i / 79) * (KNOTS - 1), j = Math.min(KNOTS - 2, Math.floor(u)); return `rgb(${[0, 1, 2].map((e) => Math.round(lerp(lerp(a[j][e], a[j + 1][e], u - j), ground[e], d))).join(",")})`; })); } return ladders.get(key); };

/** A head standing with its foot at `at`. r: outline. faces: [[numbers, strength], ...], more than one for a fade. gaze: degrees it looks away from us, to the right. up: 0 below the floor, 1 all the way out. lit: a lamp at its foot. */
export function head(g, w, { at, r, faces, face, hat, size = 1, up = 1, lit = 0, dim = 0, gaze = 30 }) {
  if (up < 0.004) return;
  const o = w.p(at), a = w.p([at[0], at[1], at[2] + 1]), ce = o[1] - a[1], se = Math.sqrt(Math.max(0, 1 - ce * ce)), low = (1 - up) * (r.top + 4), [X0, Y0, X1, Y1] = g.env.view, x = g.ctx; if (o[0] < X0 - 190 * size || o[0] > X1 + 190 * size || o[1] < Y0 - 80 || o[1] - r.top * size * ce > Y1) return;
  const big = size / g.px, far = size < 1 && !lit && big < 1.7, step = clamp((far ? 3.4 : big < 0.75 ? 3.8 : 2.6) / big / ce, 1.6, 16), zs = []; let last = low; for (const m of [...r.marks.filter((z, i, all) => z > low + 0.2 && (i === 0 || z - all[i - 1] > 1.5)), r.top]) { const n = Math.max(1, Math.ceil((m - last) / step)); for (let i = 0; i < n; i++) zs.push(lerp(last, m, i / n)); last = m; } zs.push(r.top);
  if (far) { const keep = [zs[0]], lean = (z, q) => (r(q - 0.01) - r(z + 0.01)) / (q - z); let was = lean(zs[0], zs[1]); for (let i = 1; i < zs.length - 1; i++) { const now = lean(zs[i], zs[i + 1]), mark = r.marks.some((m) => Math.abs(m - zs[i]) < 0.01) && Math.abs(now - was) > 0.02; if (mark || Math.abs(Math.atan(now) - Math.atan(was)) > 0.05) { keep.push(zs[i]); was = now; } } keep.push(r.top); zs.splice(0, zs.length, ...keep); }
  const Y = (z) => o[1] - (z - low) * size * ce, F = ladder(face, dim), T = ladder(hat, dim), G = ladder(r.band > 0.98 ? look.brass : mix(face, look.brass, r.band), dim), light = steps(se, ce), pick = far || big < 0.75 ? FEW : XS.map((_, i) => i), left = [], right = []; let joined = false;
  if (lit > 0) g.glow([o[0], o[1]], 200 * size, look.spark, 0.5 * lit);
  g.shadow([o[0] + 16 * size, o[1] + 4 * size], 88 * size, 88 * size * Math.max(se, 0.06), 0.55 * Math.min(1, up * 4) * (1 - lit * 0.7));
  if (up < 0.985) { const q = (r(Math.max(low, 0.5)) + 9) * size; g.ellipse([o[0], o[1]], q, q * se, { fill: look.edge, alpha: 0.9 * Math.min(1, (1 - up) * 9, up * 9) }); }
  if (lit > 0) { const k = 74 * size; g.ellipse([o[0], o[1]], k, k * se, { stroke: look.spark, thick: 6 * size, alpha: lit }); }
  // a point on the skin: al is the angle away from us, out is how far it stands off
  const turn = (gaze * Math.PI) / 180, on = (al, z, out = 0) => { const q = (r(z) + out) * size; return [o[0] + q * Math.sin(al), Y(z) + q * Math.cos(al) * se]; };
  const ear = (s) => { const al = turn + s * 1.62, z = 146, c = on(al, z, 5), wide = Math.max(0.35, Math.abs(Math.cos(al - 0.5))), k = 21 * size; g.ellipse(c, k * wide, k * 1.2, { fill: g.radial([c[0] - k * 0.3, c[1] - k * 0.4], k * 1.6, [[0, F[62]], [0.5, F[40]], [1, F[12]]]), stroke: look.edge, width: 1 }); g.ellipse(c, k * wide * 0.5, k * 0.68, { fill: F[14], alpha: 0.6 }); };
  if (low < 100) for (const s of [-1, 1]) if (Math.cos(turn + s * 1.62) < 0) ear(s);
  const sunk = (c) => (dim ? mix(c, look.ground, Math.round(dim * 50) / 50) : c), bone = sunk(mix(look.bone, look.flare, 0.4)), ink = sunk(look.edge), lip = sunk(mix(look.clay, look.plum, 0.45));
  /** An inlay: a closed shape in units across the skin and up, wrapped around the head. */
  const inlay = (al, z, pts, o2) => { const q = r(z), P = pts.map(([u, v]) => on(clamp(turn + al + u / q, -1.5, 1.5), z + v, 0.4)); g.poly(P, o2); }, oval = (rx, ry, cx = 0, cy = 0, m = far && big < 1 ? 14 : 22) => range(m, (i) => { const t = (i / m) * Math.PI * 2; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
  const clip = low > 1 ? [[X0, Y0 - 900], [X1, Y0 - 900], [X1, o[1]], [X0, o[1]]] : null;
  const features = () => { for (const [n, k] of faces) g.with({ alpha: k }, () => {
    const q = r(150), nose = lerp(104, 156, clamp(n[4], -0.2, 1.25)), e = Math.max(5, lerp(9, 25, n[6])), apart = lerp(21, 46, n[7]) / q, ez = nose + lerp(26, 34, clamp(n[6])), bz = ez + e * 1.05 + 6, tilt = (n[8] - 0.5) * 20, mz = Math.max(66, nose - lerp(27, 35, clamp(n[5]))), sm = (n[9] - 0.4) * 26;
    for (const s of [-1, 1]) {
      inlay(s * apart, ez, oval(e + 2.6, e * 0.92 + 2.6), { fill: ink, alpha: 0.75 }); inlay(s * apart, ez, oval(e, e * 0.92), { fill: bone }); inlay(s * apart, ez, oval(e * 0.56, e * 0.6, e * 0.16, 0), { fill: ink }); inlay(s * apart, ez, oval(e * 0.17, e * 0.17, -e * 0.08, e * 0.24, 10), { fill: bone });
      const b = range(9, (i) => (i / 8 - 0.5) * 2), up1 = (u) => 5 * (1 - u * u) - s * u * tilt * 0.5; inlay(s * apart, bz, [...b.map((u) => [u * (e + 5), up1(u) + 5 * (1 - u * u * 0.6)]), ...b.reverse().map((u) => [u * (e + 5), up1(u)])], { fill: ink });
    }
    const m = range(11, (i) => (i / 10 - 0.5) * 2), mw = 25 + 9 * n[9], bow = (u) => sm * (u * u - 0.4) * 0.8; inlay(0, mz, [...m.map((u) => [u * mw, bow(u) + 5.2 * (1 - u * u) + 0.8]), ...m.reverse().map((u) => [u * mw, bow(u) - 6 * (1 - u * u) - 0.8])], { fill: lip }); inlay(0, mz, [...m.reverse().map((u) => [u * mw * 0.96, bow(u) + 0.9]), ...m.reverse().map((u) => [u * mw * 0.96, bow(u) - 0.7])], { fill: ink, alpha: 0.7 });
    // the nose, a turned peg that comes straight out of the face and droops a little as it gets longer
    const len = Math.max(4, lerp(9, 92, n[3])), fat = Math.max(7, lerp(10, 23, n[5])), N0 = on(turn, nose, -6), N1 = [o[0] + (r(nose) + len) * size * Math.sin(turn), Y(nose - len * 0.16) + (r(nose) + len) * size * Math.cos(turn) * se], P = F, lead = Math.atan2(N1[1] - N0[1], N1[0] - N0[0]), far = Math.hypot(N1[0] - N0[0], N1[1] - N0[1]), k0 = fat * size, k1 = fat * 0.8 * size;
    g.line([[N0[0] + 5 * size, N0[1] + 9 * size], [lerp(N0[0], N1[0], 0.35) + 5 * size, lerp(N0[1], N1[1], 0.35) + 11 * size]], { stroke: look.edge, thick: fat * 1.9 * size, alpha: 0.28, cap: "round" });
    // seen end to end: a shank with a waist, and a ball at the tip
    const side = (q, k) => range(9, (i) => { const t = i / 8, d = far * t * 0.98, h = lerp(k0, k1, t) * (1 - 0.13 * Math.sin(t * Math.PI)) * k * q; return [N0[0] + d * Math.cos(lead) - h * Math.sin(lead), N0[1] + d * Math.sin(lead) + h * Math.cos(lead)]; }), over = Math.cos(lead) >= 0 ? -1 : 1, shank = [...side(over, 1), ...side(-over, 1).reverse()], ax = -Math.sin(lead) * k0 * over, ay = Math.cos(lead) * k0 * over;
    const skin = [[0, P[44]], [0.2, P[62]], [0.34, P[72]], [0.48, P[52]], [0.75, P[34]], [1, P[14]]], long = far > k0 * 1.2;
    g.circle(N0, k0, { fill: g.linear([N0[0] + ax, N0[1] + ay], [N0[0] - ax, N0[1] - ay], skin), stroke: look.edge, width: 1.1 }); g.circle(N1, k1 + 1.2 * g.px, { fill: look.edge });
    if (long) g.poly(shank, { fill: g.linear([N0[0] + ax, N0[1] + ay], [N0[0] - ax, N0[1] - ay], skin) }).line([side(1, 1), side(-1, 1)], { stroke: look.edge, width: 1.1 });
    g.circle(N1, k1, { fill: g.radial([N1[0] - k1 * 0.38, N1[1] - k1 * 0.42], k1 * 1.45, [[0, P[78]], [0.16, P[66]], [0.5, P[48]], [1, P[14]]]) });
  }); };
  // the order of a hatted head: body, its contour, ears and face, and then the hat, whose brim hides what is under it
  let hatted = false, level = false; const contour = () => { const all = [...left, ...right].filter((q) => q.length > 1), rims = left.filter((q) => q.length > 1); if (all.length) g.line(all, { stroke: look.edge, width: 1.2, alpha: 0.9 }); if (rims.length) g.line(rims.map((q) => q.map((p) => [p[0] + 1.2 * g.px, p[1]])), { stroke: lit ? look.spark : look.flare, width: 1, alpha: lit ? 0.7 : 0.28 }); left.length = 0; right.length = 0; joined = false; };
  const face1 = () => { if (low < 100) for (const s of [-1, 1]) if (Math.cos(turn + s * 1.62) >= 0) ear(s); if (low < 200) { if (clip) g.with({ clip }, features); else features(); } };
  for (let i = 0; i < zs.length - 1; i++) {
    if (!hatted && zs[i] > 237.5) { contour(); face1(); hatted = true; }
    const z = zs[i], q = zs[i + 1], ra = r(z + 0.001) * size, rb = r(q - 0.001) * size, R = Math.max(ra, rb); if (R < 0.2) continue; if (Y(z) + R * se < Y0 || Y(q) - R * se > Y1) { joined = false; continue; }
    const dr = (rb - ra) / size, nz = -dr / Math.hypot(dr, q - z), y1 = Y(z), y2 = Y(q) - 1.1 * g.px, C = z < 16 ? T : z >= 227 && z < 238 ? G : z >= 238 ? T : F, f = x.createLinearGradient(o[0] - R, 0, o[0] + R, 0), row = light[Math.round(nz * LEAN) + LEAN];
    const low1 = z < 16 ? 16 : 0; for (const j of pick) f.addColorStop((XS[j] + 1) / 2, C[Math.max(0, row[j] - low1)]);
    // how far round the skin can be seen: sideways for a wall, all the way for a flat top
    const c = -(nz * se) / (Math.sqrt(Math.max(1e-6, 1 - nz * nz)) * ce), past = c < -0.3 || nz > 0.3 || i === zs.length - 2 ? 0 : Math.asin(Math.min(0.96, Math.max(0, -c))) + 0.12;
    x.fillStyle = f; x.beginPath(); if (!past) { x.ellipse(o[0], y1, ra, ra * se, 0, 0, Math.PI * 2); x.closePath(); x.moveTo(o[0] + ra, y1); } if (past) { x.ellipse(o[0], y1, ra, ra * se, 0, -past, Math.PI + past); x.ellipse(o[0], y2, rb, rb * se, 0, Math.PI + past, -past, true); } else { x.ellipse(o[0], y1, ra, ra * se, 0, 0, Math.PI); x.lineTo(o[0] - rb, y2); x.ellipse(o[0], y2, rb, rb * se, 0, Math.PI, Math.PI * 2); } x.closePath(); x.fill();
    // the true edge of the head against the dark, which runs a little behind the middle where the skin leans up
    const flat = c < -0.97; if (flat && !level) g.line(range(25, (k) => { const t = Math.PI * (1 + k / 24); return [o[0] + ra * Math.cos(t), y1 + ra * se * Math.sin(t)]; }), { stroke: look.edge, width: 1.2, alpha: 0.9 }); level = flat; // the far rim of a flat top, hidden again by what stands on it
    const way = Math.sqrt(Math.max(0, 1 - c * c)); if (!flat && c <= -0.45) g.line([-1, 1].map((e) => [[ra, y1], [rb, Y(q)]].map(([R1, y]) => [o[0] + e * R1 * way, y + R1 * c * se])), { stroke: look.edge, width: 1.2, alpha: 0.9 }); // steep skin: the wall above may cover it
    if (Math.abs(c) < 0.45) { if (!joined) { left.push([]); right.push([]); } for (const [R1, y] of [[ra, y1], [rb, Y(q)]]) { left.at(-1).push([o[0] - R1 * way, y + R1 * c * se]); right.at(-1).push([o[0] + R1 * way, y + R1 * c * se]); } joined = true; } else joined = false;
  }
  contour(); if (!hatted) face1();
}
