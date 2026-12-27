import { TAU, clamp, hash, lerp, phase, range, smooth, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { rockColor, melt } from "./parts.mjs";
import { AGES, LANDS, PLATES, RIDGE, RIFT, TURNS } from "./_plate-tectonics.mjs";

// The whole Earth, 1000 units in radius, so one unit is 6.4 km. The globe, the slice and the close-ups are one drawing at one scale.
const R = 1000, KM = R / 6371, RAD = Math.PI / 180, SPLIT = 130;
const vec = (lo, la) => { const a = lo * RAD, b = la * RAD, c = Math.cos(b); return [c * Math.cos(a), c * Math.sin(a), Math.sin(b)]; };
const open = (list) => range(list.length / 2, (i) => vec(list[i * 2] / 10, list[i * 2 + 1] / 10)), deg = (list) => range(list.length / 2, (i) => [list[i * 2] / 10, list[i * 2 + 1] / 10]);
const middle = (pts) => { const s = [0, 1, 2].map((k) => pts.reduce((a, p) => a + p[k], 0)), l = Math.hypot(...s); return s.map((v) => v / l); };
const SHELL = Object.entries(PLATES).map(([code, l]) => { const pts = open(l); return { code, pts, mid: code === "AN" ? [0, 0, -1] : middle(pts) }; }), MID = Object.fromEntries(SHELL.map((p) => [p.code, p.mid]));
const LAND = Object.entries(LANDS).flatMap(([code, rings]) => rings.map((l) => ({ code, pts: open(l) })));
/** The stretch of a coast that passes a test, in order. */
const coast = (code, test) => { const ring = LANDS[code].map(deg).sort((a, b) => b.length - a.length)[0].slice(0, -1), ok = ring.map((p) => test(p)), n = ring.length; let best = []; for (let i = 0; i < n; i++) if (ok[i] && !ok[(i + n - 1) % n]) { const run = []; for (let k = i; ok[k % n] && run.length < n; k++) run.push(ring[k % n]); if (run.length > best.length) best = run; } return best.map((p) => vec(...p)); };
const EDGE = { SA: coast("SA", ([x, y]) => x > -60 && y < 1 && y > -39), AF: coast("AF", ([x, y]) => x < 18.6 && x > -9 && y < 6.8) };
const ridge0 = open(RIDGE), rift = open(RIFT);
const ring = (...p) => through(p, p.length * 5, true).map((q) => vec(...q));
// Rock that was already old when the land split, and the sheet of lava that poured out just before it did.
const OLD = { SA: [ring([-47, -9], [-41, -8.5], [-36.5, -11], [-37, -17], [-41, -21], [-46, -20], [-48, -14])], AF: [ring([8, 3], [15, 5], [24, 5], [30, 1], [28, -8], [22, -12], [15, -13], [10, -9], [8, -3])] };
const FLOOD = { SA: [ring([-54, -17.5], [-49, -19.5], [-46.6, -23.5], [-47.6, -28], [-50, -30.5], [-55, -30.5], [-58, -26.5], [-56.5, -21])], AF: [ring([11, -17.5], [14.6, -18.4], [15, -20.8], [13.6, -22], [11, -21])] };
const DRY = { AF: [ring([-19, 16], [0, 17], [18, 16], [37, 18], [34, 32], [10, 34], [-12, 30]), ring([10, -17], [20, -19], [24, -25], [20, -31], [14, -30])], AR: [ring([30, 10], [62, 10], [62, 36], [30, 36])], SA: [ring([-76, -18], [-66, -24], [-65, -38], [-64, -48], [-70, -56], [-77, -46]), ring([-43, -5], [-37, -6], [-39, -11], [-43, -10])], NA: [ring([-119, 24], [-101, 23], [-102, 38], [-112, 43], [-121, 38])], EU: [ring([48, 34], [75, 37], [105, 38], [110, 45], [80, 48], [50, 47])], AU: [ring([116, -20], [140, -18], [143, -30], [122, -32])] };
const WET = { AF: [ring([9, 5], [20, 5], [29, 3], [28, -5], [18, -6], [9, -4])], SA: [ring([-76, 2], [-62, 5], [-50, 1], [-49, -7], [-60, -12], [-73, -11])] };
const PEAKS = { SA: [[-70, -50, -72, -44], [-71, -40, -70, -31], [-69.5, -29, -67, -21], [-68, -19, -75, -11], [-77, -8, -78, -1], [-76.5, 2, -73, 8]], NA: [[-106, 34, -112, 46], [-115, 49, -127, 58], [-82, 35, -74, 43]], AF: [[-7, 31.5, 5, 35], [38, 11, 37, 1], [35, -4, 34, -12], [28, -31, 31, -26]], EU: [[74, 35, 82, 29.5], [84, 28.5, 95, 28.5], [6, 45, 14, 47]] }, RANGE = Object.entries(PEAKS).flatMap(([code, l]) => l.flatMap(([a, b, c, d], k) => { const n = Math.max(2, Math.round(Math.hypot(c - a, d - b) / 2.4)); return range(n, (i) => ({ code, v: vec(lerp(a, c, i / (n - 1)) + 0.7 * spread(i + k * 9, 1), lerp(b, d, i / (n - 1))), s: 0.75 + 0.5 * hash(i + k * 11, 2) })); }));
const LOOKS = { CA: "NA", GR: "NA", CO: "NA", JF: "NA" };

// ---- where everything was
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const back = (q) => [q[0], -q[1], -q[2], -q[3]], power = (q, k) => { const a = Math.acos(clamp(q[0], -1, 1)), s = Math.sin(a); if (s < 1e-6) return [1, 0, 0, 0]; const m = Math.sin(a * k) / s; return [Math.cos(a * k), q[1] * m, q[2] * m, q[3] * m]; };
/** How far a plate has turned from its place today, seen from Africa, t million years ago. Below 0 it keeps going the way it goes now: 0.295 degrees in a million years for South America (MORVEL). */
function turned(code, t) { const Q = TURNS[LOOKS[code] ?? code]; if (!Q) return [1, 0, 0, 0]; if (t <= 0) return power(Q[1], (t / 10) * (code === "SA" ? 0.878 : 1)); let i = 0; while (i < AGES.length - 2 && AGES[i + 1] < t) i++; return mul(Q[i], power(mul(back(Q[i]), Q[i + 1]), (t - AGES[i]) / (AGES[i + 1] - AGES[i]))); }
const grid = (q) => { const [w, x, y, z] = q; return [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]]; };
const times = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])), by = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];
/** The reader's side of the globe: right, up, toward. tip leans the top away, to look into the cut. */
function eye(lon, lat, tip) { const c = vec(lon, lat), e = vec(lon + 90, 0), n = vec(lon, lat + 90), C = Math.cos(tip), S = Math.sin(tip); return [e, n.map((v, i) => v * C + c[i] * S), n.map((v, i) => -v * S + c[i] * C)]; }
/** The part of a closed outline on the near side. Where it goes over the horizon it follows the horizon. */
function near(M, pts, k = R, off = [0, 0]) {
  const P = pts.map((v) => by(M, v)), n = P.length, out = []; let first = -1, gone = null, start = null; for (let i = 0; i < n; i++) if (P[i][2] > 0) { first = i; break; } if (first < 0) return null;
  const rim = (a, b) => { const u = a[2] / (a[2] - b[2]), x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u); return Math.atan2(y, x); }, put = (x, y) => out.push([x * k + off[0], -y * k + off[1]]), sweep = (a, b) => { let d = b - a; d -= TAU * Math.round(d / TAU); const m = Math.max(1, Math.ceil(Math.abs(d) / 0.06)); for (let i = 0; i <= m; i++) { const q = a + (d * i) / m; put(Math.cos(q), Math.sin(q)); } };
  for (let j = 0; j < n; j++) { const a = P[(first + j) % n], b = P[(first + j + 1) % n]; if (a[2] > 0) { put(a[0], a[1]); if (b[2] <= 0) gone = rim(a, b); } else if (b[2] > 0) { start = rim(a, b); if (gone !== null) sweep(gone, start); gone = null; } }
  return out.length > 2 ? out : null;
}
/** The near parts of an open line. */
const seenLine = (M, pts, k = R, off = [0, 0]) => { const L = []; let r = []; for (const v of pts) { const p = by(M, v); if (p[2] > 0.01) r.push([p[0] * k + off[0], -p[1] * k + off[1]]); else { if (r.length > 1) L.push(r); r = []; } } if (r.length > 1) L.push(r); return L; };

/** The globe t million years ago. lift: 0 whole, 1 its plates pulled off the hot rock below. */
function globe(g, look, V, { t = 0, lift = 0, crack = 0, teal = 0, rock = 0, ridge = 1 }) {
  const lit = (c, k = 1) => g.radial([-0.42 * R, -0.5 * R], 1.85 * R, [[0, shade(c, 0.24 * k)], [0.42, c], [1, shade(c, -0.55 * k)]]), M = {}, at = (code) => (M[code] ??= times(V, grid(turned(code, t)))), d = 0.17 * lift * R, thick = 0.045 * lift, off = (code) => { const p = by(V, MID[code === "GR" ? "NA" : code] ?? [0, 0, 1]); return [p[0] * d, -p[1] * d]; };
  if (lift > 0.004) { // hot rock, then every plate from the back to the front
    const hot = R * (1 - thick); g.circle([0, 0], hot, { fill: g.radial([-0.3 * R, -0.35 * R], 1.5 * R, [[0, shade(look.lava, 0.5)], [0.35, look.lava], [0.8, mix(look.lava, look.rust, 0.8)], [1, shade(look.rust, -0.3)]]), stroke: look.edge, width: 1.4 });
    for (const p of [...SHELL].sort((a, b) => by(V, a.mid)[2] - by(V, b.mid)[2])) {
      const o = off(p.code), T = near(V, p.pts, R, o); if (!T) continue; const Q = p.pts.map((v) => by(V, v)), A = [], B = [], C = [], pt = (q, k) => [q[0] * k + o[0], -q[1] * k + o[1]];
      Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length]; if (a[2] < 0 || b[2] < 0) return; const k1 = R * (1 - thick * 0.3), k2 = R * (1 - thick); A.push([pt(a, R), pt(b, R), pt(b, k1), pt(a, k1)]); B.push([pt(a, k1), pt(b, k1), pt(b, k2), pt(a, k2)]); C.push([pt(a, k2), pt(b, k2)]); });
      g.poly(T, { fill: look.shadow, alpha: 0.0 }); const body = mix(look.basalt, look.rust, 0.42); if (B.length) g.poly(B, { fill: body, stroke: body, width: 0.8 }).poly(A, { fill: look.basalt, stroke: look.basalt, width: 0.8 }).line(C, { stroke: look.edge, width: 1.2 });
      g.poly(T, { fill: lit(look.sea), stroke: look.edge, width: 1.3 });
    }
  } else g.circle([0, 0], R, { fill: lit(look.sea), stroke: look.edge, width: 1.6 });
  // the floor of the South Atlantic in strips ten million years wide: each was made at the crack, and split by the next
  const S = turned("SA", t), base = turned("SA", SPLIT), move = (a) => mul(turned("SA", a), back(base)), was = (a) => { const D = move(a), h = power(D, 0.5); return { af: grid(h), sa: grid(mul(mul(move(t), back(D)), h)) }; };
  const steps = []; for (let a = SPLIT; a > t; a -= 10) steps.push(a); steps.push(t); const E = steps.map(was), line = (m) => rift.map((v) => by(m, v));
  for (let i = 0; i < steps.length - 1; i++) { const age = steps[i] - t, c = mix(shade(look.sea, 0.42), shade(look.sea, -0.12), clamp(age / 110) ** 0.7), fill = lit(shade(c, i % 2 ? 0.07 : -0.07)); for (const [k, code] of [["af", "AF"], ["sa", "SA"]]) { const P = near(V, [...line(E[i][k]), ...line(E[i + 1][k]).reverse()], R, off(code)); if (P) g.poly(P, { fill, stroke: shade(look.sea, -0.35), width: 0.7 }); } }
  const crest = seenLine(V, line(E.at(-1).af)); if (steps.length > 1 && lift < 0.5) { const a = ridge * (1 - lift * 2) * clamp((SPLIT - t) / 4); g.line(crest, { stroke: look.lava, thick: Math.min(34, 34 * g.px), alpha: 0.16 * a }).line(crest, { stroke: look.edge, thick: Math.min(11, 11 * g.px), alpha: a }).line(crest, { stroke: look.lava, thick: Math.min(6.5, 6.5 * g.px), alpha: a }); }
  const L = LAND.map((l) => ({ code: l.code, P: near(at(l.code), l.pts, R, off(l.code)) })).filter((l) => l.P), ice = (code) => (code === "AN" || code === "GR" ? 1 - smooth(Math.abs(t) / 34) : 0), green = mix(look.moss, look.ochre, 0.2);
  g.line(L.map((l) => [...l.P, l.P[0]]), { stroke: shade(look.sea, 0.5), thick: 15, alpha: 0.4, join: "round" });
  for (const code of new Set(L.map((l) => l.code))) {
    const mine = L.filter((l) => l.code === code).map((l) => l.P), o = off(code), paint = (list, c, a = 1, more = {}) => { const Z = (list ?? []).map((q) => near(at(code), q, R, o)).filter(Boolean); if (Z.length && a > 0.01) g.poly(Z, { fill: lit(c), alpha: a, ...more }); };
    g.poly(mine, { fill: lit(mix(green, look.ice, ice(code))) });
    g.with({ clip: mine }, () => { paint(DRY[code], mix(look.ochre, look.cream, 0.32)); paint(WET[code], shade(look.moss, -0.2)); paint(OLD[code], look.rust, rock, { stroke: look.edge, width: 1.1 }); paint(FLOOD[code], look.basalt, rock, { stroke: look.edge, width: 1.1 }); });
    g.poly(mine, { stroke: look.edge, width: 1.5, join: "round" });
  }
  // mountains, the way old maps draw them
  for (const m of RANGE) { const p = by(at(m.code), m.v); if (p[2] < 0.16) continue; const o = off(m.code), s = 21 * m.s * (0.5 + 0.5 * p[2]) * (m.code === "SA" ? 1.2 : 1), c = [p[0] * R + o[0], -p[1] * R + o[1]], top = [c[0], c[1] - s * 1.35], a = [c[0] - s, c[1] + s * 0.35], b = [c[0] + s, c[1] + s * 0.35], q = [c[0] + s * 0.1, c[1] + s * 0.5]; g.poly([a, top, q], { fill: shade(look.cream, -0.08) }).poly([top, b, q], { fill: shade(look.rust, -0.32) }).line([a, top, b], { stroke: look.edge, width: 1 }); }
  if (crack > 0.01) { const C = SHELL.flatMap((p) => seenLine(V, [...p.pts, p.pts[0]])); g.line(C, { stroke: look.edge, thick: 12, alpha: crack }).line(C, { stroke: look.lava, thick: 5.5, alpha: crack }); }
  if (teal > 0.01) for (const code of ["SA", "AF"]) { const l = seenLine(at(code), EDGE[code], R, off(code)); g.line(l, { stroke: look.edge, thick: 21 * teal, cap: "round", join: "round" }).line(l, { stroke: look.quartz, thick: 14 * teal, cap: "round", join: "round" }); }
}

// ---- The Earth cut in half, along the circle through Peru, Brazil, Namibia and Mozambique. Places are degrees along that circle, 0 straight below the reader.
const CUT = { lon: -13, lat: -22 }, MIDDLE = 1.5, TRENCH = -65.5, at = (b, d = 0) => { const a = b * RAD; return [(R - d) * Math.sin(a), -(R - d) * Math.cos(a)]; };
const LANDED = [[-63.5, -25], [24.5, 51.5], [108, 135.5]], FLOOR = [[-181, -89, -89, 75], [-89, -60, -89, 57], [-27, MIDDLE, MIDDLE, 16.5], [MIDDLE, 26, MIDDLE, 16.5], [50, 81, 81, 25], [81, 109, 81, 45], [134, 161.5, 100, 90], [161.5, 181, 271, 75]]; // from, to, the crack that made it, km per million years
const onLand = (b) => Math.max(...LANDED.map(([a, c]) => clamp(Math.min(b - a, c - b) / 2.4 + 0.5))), years = (b) => { const f = FLOOR.find((q) => b >= q[0] && b <= q[1]); return f ? (Math.abs(b - f[2]) * 111.2) / f[3] : 100; };
/** How thick a plate is: sea floor thickens as it cools, with the square root of its age. Land rides on the thickest plates. */
const thickAt = (b) => lerp(Math.max(1.1, Math.min(17, 1.73 * Math.sqrt(years(b)))), 26, smooth(onLand(b))), bed = (b) => lerp(0.4 + 0.45 * Math.min(1, Math.sqrt(years(b) / 80)), -0.12, onLand(b)) - 0.75 * Math.exp(-(((b + 61.6) / 1.5) ** 2));
const THIN = [11.6, 13.4, 16.6, 11], SINK = [ // sea floor going down: the way its top goes, as [degrees, depth]
  [[-80, 0.8], [-72, 0.8], [-67.4, 0.9], [-65.6, 1.6], [-63.6, 6], [-61, 17], [-58.2, 37], [-55.6, 64], [-53.4, 98], [-51.6, 140], [-50.2, 190], [-49.4, 240]], [[92, 0.8], [100, 0.8], [105.4, 1], [107.4, 5], [109.6, 18], [111.8, 44], [113.4, 82], [114.6, 130], [115.4, 180]],
  [[176, 0.8], [168, 0.8], [163, 1], [161.4, 6], [160.2, 20], [159.2, 48], [158.5, 90], [158, 140]], [[148, 0.8], [142, 0.8], [138.4, 1], [136.8, 6], [135.4, 18], [134.2, 40], [133.2, 70]]].map((p) => { const top = through(p.map(([b, d]) => at(b, d)), 90), depth = p; return { top, cover: (b) => { const up = depth[0][0] < depth.at(-1)[0]; for (let i = 1; i < depth.length; i++) { const [a, da] = depth[i - 1], [c, dc] = depth[i]; if (up ? b >= a && b <= c : b <= a && b >= c) return lerp(da, dc, (b - a) / (c - a)); } return 1e3; } }; });
const RISE = [[25, -58], [25, 114], [-152, -58], [-152, -246]]; // hot rock rises at the first place and sinks at the second
const FLIPS = [0, 0.78, 0.99, 1.07, 1.77, 1.95, 2.58, 3.6, 4.19, 4.3, 4.49, 4.63, 4.8, 4.9, 5, 5.24, 6.03, 6.25, 6.44, 6.73, 7.53, 8.11, 8.77, 9.11, 9.79, 11.06, 12.4, 12.7, 14.16, 14.61, 15.16, 15.97]; // millions of years ago, when the Earth's magnetic field turned over
function slice(g, look, { roll, t, sy, go }) {
  const px = g.px / Math.max(0.05, sy), v = g.env.view, half = Math.max(Math.abs(v[0]), Math.abs(v[2])), reach = px < 0.6 ? Math.min(180, Math.asin(clamp(half / 960)) / RAD + 4) : 180, b0 = reach >= 90 ? -180 : roll - reach, b1 = reach >= 90 ? 180 : roll + reach, step = clamp((b1 - b0) / 260, 0.05, 1.2);
  const along = (a, b, f) => { const n = Math.max(2, Math.ceil((b - a) / step)); return range(n + 1, (i) => { const q = lerp(a, b, i / n); return at(q, f(q)); }); }, span = (a, b, f, h) => { const x = Math.max(a, b0), y = Math.min(b, b1); return y - x > 1e-3 ? [...along(x, y, f), ...along(x, y, h).reverse()] : null; }, body = mix(look.basalt, look.rust, 0.4), deep = rockColor(look, "mantle");
  g.circle([0, 0], R - 0.4, { fill: g.radial([0, 0], R, [[0, shade(look.cream, 0.4)], [0.19, look.cream], [0.2, mix(look.ochre, look.cream, 0.45)], [0.53, mix(look.lava, look.ochre, 0.35)], [0.547, mix(look.lava, look.ochre, 0.3)], [0.549, mix(look.rust, look.lava, 0.72)], [0.8, mix(look.rust, look.lava, 0.38)], [0.97, deep], [1, deep]]) });
  g.circle([0, 0], 547, { stroke: look.edge, width: 1.3 }).circle([0, 0], 192, { stroke: look.edge, width: 1, alpha: 0.7 });
  // the hot rock, turning over
  const close = clamp((0.1 - px) / 0.05) * clamp((12 - Math.abs(roll - MIDDLE)) / 5), creep = clamp((px - 0.05) * 12) * (1 - close);
  if (creep > 0.01) RISE.forEach(([u, w], c) => [1, 0.86, 0.72, 0.57, 0.42, 0.26].forEach((k, j0) => {
    const j = j0 / 2, fine = j0 % 2;
    const loop = range(217, (i) => { const a = (i / 216) * TAU, q = (f) => Math.sign(f) * Math.abs(f) ** 0.62; return at(lerp(u, w, 0.5 - 0.44 * k * q(Math.cos(a))), lerp(48, 420, 0.5 - 0.5 * k * q(Math.sin(a)))); }); g.line(loop, { stroke: mix(look.lava, look.cream, fine ? 0.3 : 0.45), thick: Math.min(fine ? 2.6 : 5.5, (fine ? 3 : 6.5) * px), alpha: (fine ? 0.5 : 0.6) * creep, dash: fine ? [30, 28] : [70, 46], dashAt: -t * 26 - j * 40, cap: "round" });
    if (px > 0.5 && !fine) for (let n = 0; n < 3; n++) { const q = ((((n + j * 0.37) / 3 + t * 0.012) % 1) + 1) % 1 * 216, i = Math.floor(q), a = loop[i], b = loop[(i + 1) % 217], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], c = [lerp(a[0], b[0], q - i), lerp(a[1], b[1], q - i)], z = 15; g.poly([[c[0] + d[0] * z, c[1] + d[1] * z], [c[0] - d[0] * z * 0.6 - d[1] * z * 0.75, c[1] - d[1] * z * 0.6 + d[0] * z * 0.75], [c[0] - d[0] * z * 0.6 + d[1] * z * 0.75, c[1] - d[1] * z * 0.6 - d[0] * z * 0.75]], { fill: mix(look.lava, look.cream, 0.55), alpha: 0.9 * clamp((px - 0.5) * 4) }); }
  }));
  if (creep > 0.01) g.line([31, 36, 42].map((d) => range(120, (i) => at(lerp(23, -55, i / 119), d))), { stroke: mix(look.lava, look.cream, 0.36), thick: Math.min(2.6, 3 * px), alpha: 0.5 * creep * clamp((0.9 - px) * 3), dash: [30, 28], dashAt: -t * 26, cap: "round" });
  // the plates, true to scale
  const joints = [-181, -89, TRENCH, MIDDLE, 81, 107, 137, 161.8, 181], roofs = [null, null, SINK[0], null, null, SINK[1], null, null], cover = (b, i) => { let d = thickAt(b); if (i === 2) d = Math.min(d, SINK[0].cover(b)); if (i === 5) d = Math.min(d, SINK[1].cover(b), SINK[3].cover(b)); if (i === 6) d = Math.min(d, SINK[2].cover(b)); return Math.max(bed(b) + 0.05, d); };
  const sunk = (j) => { const { top } = SINK[j]; const n = top.length - 1, low = top.map((p, i) => { const a = top[Math.max(0, i - 1)], b = top[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = j ? (j === 1 ? 1 : -1) : 1, w = THIN[j] * (1 - 0.35 * phase(i / n, 0.6, 1)); return [p[0] + (s * -(b[1] - a[1]) * w) / l, p[1] + (s * (b[0] - a[0]) * w) / l]; }), shape = [...top, ...low.reverse()]; g.line(top, { stroke: look.shadow, thick: 5, alpha: 0.14 }); g.poly(shape, { fill: body, stroke: look.edge, width: 1.3 }).line(top, { stroke: look.basalt, thick: 2.6 }); };
  const ride = (i) => { const P = span(joints[i], joints[i + 1], bed, (b) => cover(b, i)); if (P) g.poly(P, { fill: body, stroke: look.edge, width: 1.3 }); const k = span(joints[i], joints[i + 1], bed, (b) => Math.min(cover(b, i), bed(b) + lerp(1.1, 6.3 + 4 * Math.exp(-(((b + 61.4) / 3) ** 2)), smooth(onLand(b))))); if (k) g.poly(k, { fill: look.basalt }); };
  [0, 1, 4, 7].forEach(ride); [0, 1, 2].forEach(sunk); ride(6); sunk(3); [2, 3, 5].forEach(ride); // each sinking floor goes under the plate it meets
  for (const [a, b] of LANDED) { const P = span(a - 0.8, b + 0.8, bed, (q) => bed(q) + (6.3 + 4 * Math.exp(-(((q + 61.4) / 3) ** 2))) * smooth(clamp(Math.min(q - a + 0.8, b + 0.8 - q) / 2.6))); if (P) g.poly(P, { fill: rockColor(look, "granite"), stroke: look.edge, width: 1 }); }
  for (const [a, b] of [[-181, -63.6], [-25, 24.5], [51.5, 108], [135.5, 181]]) { const P = span(a, b, () => 0, (q) => Math.max(0, bed(q))); if (P) g.poly(P, { fill: look.sea }); }
  const near = clamp((0.1 - px) / 0.05); if (near > 0 && Math.abs(roll - MIDDLE) < 12) crack(g, look, t, near, along);
  if (go > 0.02) { const len = Math.min((76 * px) / 17.45, 9), wide = Math.min(9 * px, 27), rim = (b, s) => range(16, (i) => at(b + s * len * (i / 15), -17 * px)); arrow(g, look, rim(lerp(-55.2, -40, clamp((px - 0.4) / 0.6)), -1), wide, go); arrow(g, look, rim(lerp(-77, -82, clamp((px - 0.4) / 0.6)), 1), wide, go); const T = SINK[0].top, a = T.at(-9), b = T.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), D = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], c = [b[0] - (T.at(-1)[1] - a[1]) / l * -THIN[0] * 0.4, b[1]]; arrow(g, look, [0, 1].map((k) => { const l = 12 * px + k * Math.min(60 * px, 130); return [c[0] + D[0] * l, c[1] + D[1] * l]; }), wide, go); }
}
/** Names along the edge of the cut. */
function names(g, look, { roll, sy, dive, go, alpha: a }) {
  const px = g.px, v = g.env.view, flat = clamp((sy - 0.8) / 0.18), L = [[lerp(-50.4, -44, clamp((px - 0.4) / 0.6)), "South America"], [36, "Africa"], [lerp(-73, -80, clamp(px - 0.5)), "Pacific"], [MIDDLE, "Atlantic"]];
  for (const [b, text] of L) { const q = (b - roll) * RAD, wet = b === MIDDLE || b < -70, d = lerp(wet ? 26 : 20, go > 0.02 ? 34 : 20, flat) * px, x = (R + d) * Math.sin(q), y = -(R + d) * Math.cos(q) * sy + dive - (1 - flat) * 14 * px, side = flat < 0.5 ? "middle" : q < -0.35 ? "end" : q > 0.35 ? "start" : "middle", w = (text.length * 8 + 20) * px, X = clamp(x, v[0] + (side === "end" ? w : side === "start" ? 0 : w / 2), v[2] - (side === "start" ? w : side === "end" ? 0 : w / 2));
    if (Math.abs(b - roll) > 66 || Math.abs(X - x) > 40 * px || (flat < 0.5 && b < -70)) continue; g.label(text, [X, y], { size: 15, italic: wet, serif: wet, anchor: side, alpha: a, color: mix(look.cream, look.ink, flat), halo: flat < 0.5 ? shade(look.sea, -0.5) : undefined }); }
}
/** A broad arrow that follows a line. It shows which way, not how fast. */
function arrow(g, look, pts, thick, a) {
  const n = pts.length - 1, len = pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0), head = thick * 1.7; let run = 0; const L = [], M = []; let tip = null;
  for (let i = 0; i <= n; i++) { if (i) run += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], stop = len - head; if (run <= stop || !i) { L.push([pts[i][0] - d[1] * thick / 2, pts[i][1] + d[0] * thick / 2]); M.push([pts[i][0] + d[1] * thick / 2, pts[i][1] - d[0] * thick / 2]); } if (i === n) { const c = [pts[n][0] - d[0] * head, pts[n][1] - d[1] * head]; tip = [[c[0] - d[1] * thick / 2, c[1] + d[0] * thick / 2], [c[0] - d[1] * thick * 1.15, c[1] + d[0] * thick * 1.15], pts[n], [c[0] + d[1] * thick * 1.15, c[1] - d[0] * thick * 1.15], [c[0] + d[1] * thick / 2, c[1] - d[0] * thick / 2]]; } }
  g.poly([...L, ...tip, ...M.reverse()], { fill: look.cream, stroke: look.edge, width: 1.3, alpha: a });
}
/** Right at the crack in the middle of the Atlantic: rock rises, melts a little, and hardens into two matching strips of new floor. */
function crack(g, look, t, a, along) {
  const DEG = 16.5 / 111.2, far = 24, now = t * 0.35, spot = (x, d) => at(MIDDLE + x / 17.45, d), under = (x) => thickAt(MIDDLE + x / 17.45);
  g.with({ alpha: a }, () => {
    const Z = (w, d) => [spot(0, 0.8), spot(w * 0.4, d * 0.3), spot(w * 0.85, d * 0.7), spot(w * 0.7, d), spot(0, d * 1.1), spot(-w * 0.7, d), spot(-w * 0.85, d * 0.7), spot(-w * 0.4, d * 0.3)]; for (let i = 0; i < 34; i++) g.poly(through(Z(12.6 - i * 0.35, 16 - i * 0.42), 70, true), { fill: mix(look.lava, look.ochre, i * 0.012), alpha: 0.018 + 0.0019 * i });
    for (const s of [-1, 1]) for (let j = 0; j < 14; j++) { const c = 0.42 * 1.3 ** j, big = j % 3 === 1, L = range(90, (i) => { const x = 0.34 + j * 0.13 + 74 * (i / 89) ** 2.2; return spot(s * x, under(x) + c * (0.55 + 13 / (x + 1.1))); }).reverse(); g.line(L, { stroke: big ? mix(look.lava, look.cream, 0.42) : j % 3 ? mix(look.lava, look.ochre, 0.35) : shade(look.rust, -0.12), thick: big ? 0.15 : 0.07, alpha: big ? 0.8 : 0.6, dash: big ? [1.5, 1.05] : [0.7 + 0.5 * hash(j, 3), 0.55], dashAt: t * 0.55 + j * 1.7, cap: "round" }); }
    // as the weight comes off, a little of the rising rock melts, and the drops run together under the crack
    for (let i = 0; i < 110; i++) { const u = (hash(i, 61) + t * (0.014 + 0.01 * hash(i, 62))) % 1, d = lerp(11.5, 1.35, u), wide = (d - 1.25) * 0.62, r = (0.035 + 0.075 * hash(i, 63)) * (0.55 + 0.6 * u); g.ellipse(spot(spread(i, 64) * wide * (1 - 0.35 * u), d), r * 0.85, r * 1.25, { fill: mix(look.lava, look.cream, 0.55), alpha: 0.95 * clamp(u * 6) * clamp((1 - u) * 12) }); }
    for (const s of [-1, 1]) {
      const strip = (x, y) => { const p = clamp(x, 0, far), q = clamp(y, 0, far); if (q - p < 1e-3) return null; const f = (k, d) => along(Math.min(s * p, s * q) * DEG + MIDDLE, Math.max(s * p, s * q) * DEG + MIDDLE, (b) => bed(b) + d * k); return [...f(1, 0), ...f(1, 1.1).reverse()]; }, P = [];
      for (let k = Math.floor(-now / 16.6) * 1 - 1; k < 3; k++) for (let i = 0; i < FLIPS.length; i += 2) { const q = strip(FLIPS[i] + now + k * 16.6, FLIPS[i + 1] + now + k * 16.6); if (q) P.push(q); } g.poly(P, { fill: mix(look.basalt, look.cream, 0.3) });
      for (let i = 0; i < 12; i++) g.poly(strip(0, 1.7 * (1 - i / 12)), { fill: look.lava, alpha: 0.17 });
      const D = []; for (let i = 0; i < 150; i++) { const y = ((i * 0.16 + now) % 24); const x = s * y * DEG + MIDDLE; D.push([at(x, bed(x) + 0.42), at(x, bed(x) + 1.1)]); } const wide = clamp((0.06 - g.px) / 0.02); if (wide > 0) { const pillows = [], reach = Math.max(Math.abs(g.env.view[0]), Math.abs(g.env.view[2])) + 1; for (let i = 0; i < 640; i++) { const y = (i * 0.0375 + now) % 24, x = y * DEG * 17.45; if (x > reach || y < 0.12) continue; const c = spot(s * x, bed(MIDDLE + (s * x) / 17.45) + (i % 2 ? 0.27 : 0.11)), r = 0.074 + 0.014 * hash(i, 71); pillows.push(range(10, (k) => [c[0] + r * 1.12 * Math.cos((k / 10) * TAU), c[1] + r * Math.sin((k / 10) * TAU)])); } g.poly(pillows, { fill: shade(look.basalt, 0.22), alpha: 0.6 * wide }).poly(pillows, { stroke: look.edge, width: 0.9, alpha: 0.75 * wide }); } // lava that meets cold water sets in rounded pillows
      g.line(D, { stroke: look.edge, width: 0.8, alpha: 0.45 }).line(along(Math.min(MIDDLE, MIDDLE + s * far * DEG), Math.max(MIDDLE, MIDDLE + s * far * DEG), (b) => bed(b) + 1.1), { stroke: look.edge, width: 1 }).line(along(Math.min(MIDDLE, MIDDLE + s * far * DEG), Math.max(MIDDLE, MIDDLE + s * far * DEG), bed), { stroke: look.edge, width: 1.3 });
    }
    melt(g, look, range(40, (i) => { const q = (i / 40) * TAU; return spot(1.05 * Math.cos(q) * (1 + 0.4 * Math.sin(q)), 1.12 + 0.36 * Math.sin(q)); }), { t, bake: 0.12 }); g.line([spot(0, 0.95), spot(0.02, bed(MIDDLE) + 0.1)], { stroke: look.lava, thick: 0.16, cap: "round" });
  });
}

const now = (s, env) => (env.since?.drift < 60 ? lerp(SPLIT, -50, smooth(clamp(env.since.drift / 8))) : s.t), swing = (r) => (r < MIDDLE ? MIDDLE - 62.5 * ((MIDDLE - r) / 62.5) ** 2.2 : r), /* the camera opens before it travels */ GRIP = vec(-54, -11), look2 = (s) => eye(s.lon, s.lat, 0);
/** How far apart the two shores of the South Atlantic are, in kilometers, to the nearest hundred. */
const apart = (t) => { const p = rift[Math.floor(rift.length * 0.62)], q = by(grid(mul(turned("SA", t), back(turned("SA", SPLIT)))), p); return Math.round((Math.acos(clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1)) * 6371) / 100) * 100; };
const G1 = [-1040, -1040, 2080, 2080];
export default {
  ask: "Why do Africa and South America fit together like pieces of a puzzle?",
  live: true, still: 6,
  opening: { t: 0, lon: -24, lat: -10, lift: 0, crack: 0, teal: 0, rock: 0, cut: 0, roll: MIDDLE, names: 0, clock: 0, go: 0 },
  frame: G1, tall: G1,
  title: { set: { lift: 0.62, lon: -14, lat: -8 }, frame: [-2450, -790, 2857, 1786], tall: [-740, -1060, 1500, 2060], at: "bl", room: [0, 0, 1, 1] },
  beats: [
    { say: "South America bulges out into the Atlantic. Across the water, Africa is hollow in the same place.", at: "l", set: { teal: 1 }, frame: [-1050, -700, 1790, 1420], tall: [-800, -700, 1420, 1500] },
    { say: "Slide them back together, and they fit.", size: "l", at: "l", set: { t: SPLIT, teal: 1, lon: -6, lat: -9 }, frame: [-1040, -1050, 2080, 2100], tall: [-860, -1060, 1720, 2100] },
    { say: "The old rocks match across the tear, like print on a torn newspaper. This was one land until about 130 million years ago, when it began to tear open from the south.", at: "bl", flood: "sea", set: { t: 118, teal: 0.75, rock: 1, lon: 4, lat: -19 }, frame: [-800, -500, 1500, 940], tall: [-470, -620, 900, 1080], room: [0, 0, 1, 1] },
    { say: "It could move because the Earth's hard outer shell is cracked into about fifteen big pieces, called plates. The land rides on top of them.", at: "l", set: { lift: 1, lon: -76, lat: -6 }, frame: [-1150, -1170, 2300, 2320], tall: [-880, -1130, 1720, 2240], room: [0.35, 0, 1, 1] },
    { say: "Cut the Earth in half. A plate is about 100 kilometers thick, a thin skin on a huge ball. The rock under it is solid too, but so hot that it creeps, a few centimeters a year.", at: "r", set: { cut: 0.61, ...CUT, names: 1 }, frame: [-1040, -1110, 2080, 1880], tall: [-880, -1080, 1760, 1900], room: [0, 0, 0.635, 1] },
    { say: "In the middle of the Atlantic, two plates move apart. Hot rock rises into the gap. With less weight on it, a little of it melts, then hardens into new sea floor. The next batch splits that in two.", at: "tl", set: { cut: 1, ...CUT }, frame: [-13, -1001.5, 26, 12.4], tall: [-6.6, -1000.6, 13.2, 21] },
    { say: "Sea floor cools as it drifts, and cold rock is heavy. On the other side of South America, the floor of the Pacific sinks back into the Earth and pulls the rest of its plate down after it.", at: "bl", set: { cut: 1, ...CUT, roll: -61, names: 1, go: 1 }, frame: [-220, -1040, 540, 330], tall: [-130, -1050, 340, 330], on: "rust" },
    { say: "The sinking rock stirs the hot rock around it, and that helps carry South America west. Its coast still fits Africa's because both are torn edges of one land.", at: "tl", set: { cut: 1, ...CUT, roll: -37, names: 1, go: 1 }, frame: [-900, -1060, 1800, 860], tall: [-930, -1100, 1860, 1640] },
  ],
  play: { say: "Drag South America back until the sea closes. Find the last place where the two lands still touched.", at: "l", set: { t: 84, lon: -16, lat: -13, clock: 1, cut: 0, names: 0, go: 0, roll: MIDDLE, lift: 0, teal: 0 }, frame: [-1040, -1330, 2080, 2420], tall: [-930, -1200, 1860, 2260] },
  handles: [{ key: "t", min: -50, max: SPLIT, label: "Millions of years ago", from: 9, value: (s, env) => { const t = now(s, env), n = Math.round(Math.abs(t)), a = apart(t); return `${n < 1 ? "Today" : t > 0 ? `${n} million years ago` : `${n} million years from now`}: ${a < 100 ? "the two lands touch" : `about ${a.toLocaleString("en-US")} kilometers of new sea floor lie between them`}`; }, at: (s, env) => { const p = by(times(look2(s), grid(turned("SA", now(s, env)))), GRIP); return [p[0] * R, -p[1] * R]; } }],
  buttons: [{ name: "drift", label: "Let them drift", from: 9, lasts: 8, says: "South America slides away to the west, and eighteen pairs of new strips of sea floor fill the gap.", set: { t: -50 } }],
  thumb: 0, strip: [1, 2, 4, 6],
  draw(g, s, env) {
    const { look } = env, t = now(s, env), drop = phase(s.cut, 0.14, 0.6), tip = 45 * (phase(s.cut, 0.15, 0.61) + phase(s.cut, 0.61, 0.84)), lift = s.lift * (1 - phase(s.cut, 0, 0.3)) * smooth(clamp(1 - t / 45)), o = { t, lift, crack: s.crack, teal: s.teal, rock: s.rock, ridge: 1 - phase(s.cut, 0.7, 0.82) }, V = eye(s.lon, s.lat, tip * RAD);
    if (s.cut < 0.14) { g.shadow([60, R * (1.09 + 0.12 * lift)], R * 0.72, R * 0.055, 0.34 * (1 - phase(s.cut, 0, 0.14))); globe(g, look, V, o); }
    else {
      // The halves come apart as the reader looks up into the cut. The near rim of the lower half hides its own cut face.
      const big = 1.5 * R, sy = Math.sin(tip * RAD), rim = range(61, (i) => { const a = Math.PI * (1 - i / 60); return [R * Math.cos(a), -R * sy * Math.sin(a)]; }), vh = env.view[3] - env.view[1], dive = Math.max(0, env.view[1] + 0.17 * vh + R) * smooth(clamp((1900 - vh) / 900)) * phase(s.cut, 0.62, 0.78), roll = swing(s.roll) + (s.lon - CUT.lon) * Math.cos(CUT.lat * RAD);
      if (tip < 89.8) g.with({ at: [0, dive] }, () => g.with({ clip: [[-big, 2], [-big, -big], [big, -big], [big, 2]] }, () => globe(g, look, V, o)));
      if (sy > 0.004) g.with({ at: [0, dive], scale: [1, sy] }, () => { g.with({ rot: -roll * RAD }, () => slice(g, look, { roll, t: env.t, sy, go: s.go * phase(s.cut, 0.85, 1) })); });
      if (sy < 1) g.ellipse([0, dive], R, R * sy, { stroke: look.edge, width: 1.5 });
      if (drop < 1) g.with({ at: [0, drop * 3.5 * R] }, () => { g.with({ clip: [[-big, 0], ...rim, [big, 0], [big, big], [-big, big]] }, () => globe(g, look, V, o)); g.line(rim, { stroke: look.edge, width: 1.6 }); });
      const shown = s.names * phase(s.cut, 0.5, 0.61); if (shown > 0.02) names(g, look, { roll, sy, dive, go: s.go, alpha: shown });
    }
    if (s.clock > 0.02 && !env.thumb) { const n = Math.round(Math.abs(t)); g.label(n < 1 ? "Today" : t > 0 ? `${n} million years ago` : `${n} million years from now`, [0, -R - 24 * g.px], { anchor: "middle", serif: true, italic: true, size: 20, alpha: s.clock * (1 - phase(s.cut, 0.05, 0.4)) }); }
  },
  notes: {
    answer: "They were once one piece of land. The Earth's hard shell is cracked into plates about 100 kilometers thick, which creep over hot, solid rock. This is called plate tectonics. About 130 million years ago the land began to tear, from the south. New sea floor filled the gap, and the two coasts are the torn edges.",
    meet: [["Iceland", "The crack in the middle of the Atlantic comes up out of the sea here. The island gets about 2 centimeters wider every year."], ["A small reptile", "Mesosaurus lived about 280 million years ago in shallow water. Its fossils turn up in South America and in southern Africa, and nowhere else."], ["A bar code on the sea floor", "Lava keeps a record of which way compasses pointed when it hardened. The Earth's magnetic field has flipped many times, so the floor carries stripes, the same on both sides of the crack."], ["East Africa", "The land is tearing again here. A line of valleys about 3,000 kilometers long is slowly opening. Geologists still argue over what starts such a tear."]],
    number: ["3 cm", "About how far South America and Africa move apart in a year. Your fingernails grow a little faster than that."],
    wrong: ["The plates float on a sea of melted rock.", "The rock under them is solid. It is hot enough to creep slowly, the way the ice in a glacier flows. Only small pockets of it melt."],
    about: { name: "Plate tectonics", wiki: "https://en.wikipedia.org/wiki/Plate_tectonics" }, see: ["geology/subduction", "cooking/convection", "geology/fault"],
  },
};
