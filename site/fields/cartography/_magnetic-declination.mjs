// The Earth's magnetic field, computed. The numbers are the Gauss coefficients of the International Geomagnetic Reference Field
// (IGRF-14, degrees 1 to 10, in nanotesla), one row for each year in YEARS. Everything the page says about needles comes from here.
import { P, clamp, deg, hash, lerp, mod, noise2, rad, range } from "../../engine/math.mjs";
import { apart, place, reach, vec } from "./parts.mjs";

const YEARS = [1900, 1925, 1950, 1975, 1990, 2000, 2010, 2025], N = 10;
const ROWS = [
  "-31543 -2298 5922 -677 2905 -1061 924 1121 1022 -1469 -330 1256 3 572 523 876 628 195 660 -69 -361 -210 134 -75 -184 328 -210 264 53 5 -33 -86 -124 -16 3 63 61 -9 -11 83 -217 2 -58 -35 59 36 -90 -69 70 -55 -45 0 -13 34 -10 -41 -1 -21 28 18 -12 6 -22 11 8 8 -4 -14 -9 7 1 -13 2 5 -9 16 5 -5 8 -18 8 10 -20 1 14 -11 5 12 -3 1 -2 -2 8 2 10 -1 -2 -1 2 -3 -4 2 2 1 -5 2 -2 6 6 -4 4 0 0 -2 2 4 2 0 0 -6",
  "-30926 -2318 5817 -893 2969 -1334 1471 728 1140 -1645 -462 1202 119 881 229 891 711 216 601 -163 -426 -130 217 -70 -230 326 -96 226 58 -28 -44 -125 -122 -69 51 61 54 3 -9 99 -238 14 -40 -18 39 13 -103 -52 73 -54 -50 3 -14 27 -14 -35 5 -14 29 19 -17 6 -21 11 7 8 -3 -15 -9 6 2 -14 4 5 -7 17 7 -5 8 -19 8 10 -20 1 14 -11 5 12 -3 1 -2 -2 9 2 10 0 -2 -1 2 -3 -4 2 2 1 -5 2 -2 6 6 -4 4 0 0 -2 1 4 3 0 0 -6",
  "-30554 -2250 5815 -1341 2998 -1810 1576 381 1297 -1889 -476 1274 206 896 -46 954 792 136 528 -278 -408 -37 303 -210 -240 349 3 211 103 -20 -87 -147 -122 -76 80 54 57 -1 4 99 -247 33 -16 -12 12 -12 -105 -30 65 -55 -35 2 -17 1 0 -40 10 -7 36 5 -18 19 -16 22 15 5 -4 -22 -1 0 11 -21 15 -8 -13 17 5 -4 -1 -17 3 -7 -24 -1 19 -25 12 10 2 5 2 -5 8 -2 8 3 -11 8 -7 -8 4 13 -1 -2 13 -10 -4 2 4 -3 12 6 3 -3 2 6 10 11 3 8",
  "-30100 -2013 5675 -1902 3010 -2067 1632 -68 1276 -2144 -333 1260 262 830 -223 946 791 191 438 -265 -405 39 216 -288 -218 356 31 264 148 -59 -152 -159 -83 -49 88 45 66 -13 28 99 -198 75 1 -41 6 -4 -111 11 71 -56 -77 1 -26 16 -5 -14 10 0 22 12 -23 -5 -12 14 6 6 -1 -16 -12 4 -8 -19 4 6 0 18 10 -10 1 -17 7 10 -21 2 16 -12 7 10 -4 -1 -5 -1 10 4 11 1 -3 -2 1 -3 -3 1 2 1 -5 3 -2 4 5 -4 4 -1 1 -1 0 3 3 1 -1 -5",
  "-29775 -1848 5406 -2131 3059 -2279 1686 -373 1314 -2239 -284 1248 293 802 -352 939 780 247 325 -240 -423 84 141 -299 -214 353 46 245 154 -109 -153 -165 -69 -36 97 61 65 -16 59 82 -178 69 3 -52 18 1 -96 24 77 -64 -80 2 -26 26 0 -1 21 5 17 9 -23 0 -4 23 5 10 -1 -19 -10 6 -12 -22 3 12 4 12 2 -16 -6 -10 4 9 -20 1 15 -12 11 9 -7 -4 -7 -2 9 7 8 1 -7 -6 2 -3 -4 2 2 1 -5 3 -2 6 4 -4 3 0 1 -2 3 3 3 -1 0 -6",
  "-29619 -1728 5186 -2268 3068 -2482 1671 -458 1340 -2288 -228 1252 293 715 -491 932 787 273 250 -232 -403 120 111 -304 -219 351 44 222 172 -130 -133 -169 -39 -13 106 72 68 -17 74 64 -161 65 -6 -61 17 1 -90 44 79 -74 -65 0 -24 33 6 9 24 7 15 7 -25 -1 -6 24 7 12 -9 -21 -8 9 -17 -21 9 16 7 9 -8 -15 -7 -2 5 9 -20 3 13 -8 13 6 -6 -9 -8 -1 8 9 4 -4 -8 -8 5 -3 -6 2 2 0 -3 4 0 5 4 -6 1 -1 2 -3 4 0 0 -2 -1 -7",
  "-29497 -1586 4944 -2396 3026 -2709 1668 -576 1340 -2327 -160 1232 252 634 -537 913 809 286 167 -211 -357 164 89 -310 -231 357 45 200 189 -141 -118 -163 0 -8 101 73 69 -21 76 44 -141 62 -23 -66 13 3 -78 55 80 -75 -58 -5 -21 45 7 14 25 10 7 2 -28 5 -3 24 8 11 -14 -20 -6 12 -19 -17 12 17 11 7 -14 -11 -4 2 6 9 -21 3 12 -5 13 3 -7 -12 -7 -1 8 8 2 -8 -6 -10 7 -2 -6 3 1 0 -1 5 0 4 2 -7 0 -1 2 -4 3 -2 -1 -2 -3 -8",
  "-29350 -1410 4546 -2556 2951 -3134 1649 -814 1361 -2404 -57 1244 238 453 -550 895 800 279 56 -134 -281 212 12 -375 -233 369 45 187 220 -139 -123 -142 43 21 106 64 64 -18 77 17 -116 49 -41 -60 15 11 -61 73 80 -77 -49 -9 -14 59 -1 16 24 3 -7 -11 -25 14 -2 23 11 7 -17 -13 2 12 -22 -10 17 13 15 1 -17 -5 1 4 5 8 -25 3 12 0 8 -2 -3 -13 -5 2 7 9 -1 -9 1 -13 10 -1 -6 3 0 0 2 3 -1 5 0 -9 -1 0 2 -4 1 -4 -3 1 -4 -9",
].map((r) => Float64Array.from(r.split(" "), Number));
const mixed = new Map();
/** Coefficients for any year from 1900 to 2025, by straight steps between the rows. */
const row = (year) => { const y = Math.round(clamp(year, 1900, 2025) * 4) / 4; if (!mixed.has(y)) { if (mixed.size > 60) mixed.clear(); let i = 0; while (i < YEARS.length - 2 && y > YEARS[i + 1]) i++; const t = (y - YEARS[i]) / (YEARS[i + 1] - YEARS[i]); mixed.set(y, ROWS[i].map((v, k) => v + (ROWS[i + 1][k] - v) * t)); } return mixed.get(y); };
/** What each coefficient adds to the field at a place, r Earth radii from the middle: north, east and down. */
function basis([lon, lat], r = 1) {
  const th = rad(90 - lat), c = Math.cos(th), s = Math.max(1e-7, Math.sin(th)), f = rad(lon), p = [[1]], d = [[0]], X = [], Y = [], Z = [];
  for (let n = 1; n <= N; n++) {
    p[n] = []; d[n] = []; const k = r ** -(n + 2);
    for (let m = 0; m <= n; m++) {
      if (m === n) { const q = n === 1 ? 1 : Math.sqrt((2 * n - 1) / (2 * n)); p[n][n] = q * s * p[n - 1][n - 1]; d[n][n] = q * (s * d[n - 1][n - 1] + c * p[n - 1][n - 1]); }
      else { const w = Math.sqrt(n * n - m * m), a = (2 * n - 1) / w, b = Math.sqrt(Math.max(0, (n - 1) ** 2 - m * m)) / w, p2 = p[n - 2]?.[m] ?? 0, d2 = d[n - 2]?.[m] ?? 0; p[n][m] = a * c * p[n - 1][m] - b * p2; d[n][m] = a * (c * d[n - 1][m] - s * p[n - 1][m]) - b * d2; }
      const C = Math.cos(m * f), S = Math.sin(m * f);
      X.push(k * d[n][m] * C); Y.push((k * m * p[n][m] * S) / s); Z.push(-k * (n + 1) * p[n][m] * C);
      if (m) { X.push(k * d[n][m] * S); Y.push((-k * m * p[n][m] * C) / s); Z.push(-k * (n + 1) * p[n][m] * S); }
    }
  }
  return [X, Y, Z];
}
const sum = (b, v) => { let t = 0; for (let i = 0; i < v.length; i++) t += b[i] * v[i]; return t; };
/** The field at a place: [north, east, down] in nanotesla. */
export const field = (q, year = 2025, r = 1) => { const v = row(year); return basis(q, r).map((b) => sum(b, v)); };
/** The angle from true north to the needle, in degrees. Plus is to the right (east), minus to the left (west). */
export const declination = (q, year = 2025) => { const [x, y] = field(q, year); return deg(Math.atan2(y, x)); };

/** Where the needle has no direction left to point: straight down. Found by walking along the needle until it stops. */
const findPole = (year, from) => { let q = from, step = 4; for (let i = 0; i < 400 && step > 0.004; i++) { const [x, y] = field(q, year), n = reach(q, deg(Math.atan2(y, x)), step), [a, b] = field(n, year); if (Math.hypot(a, b) >= Math.hypot(x, y)) step *= 0.6; else q = n; } return q; };
export const TRACK = (() => { let q = [-97, 70]; return range(26, (i) => (q = findPole(1900 + i * 5, q))); })();
/** The magnetic pole in a given year. */
export const magneticPole = (year) => { const u = clamp((year - 1900) / 5, 0, 25), i = Math.min(24, Math.floor(u)), a = TRACK[i], b = TRACK[i + 1], d = apart(a, b), t = u - i; return d < 1e-6 ? a : reach(a, bearingTo(a, b), d * t); };
const bearingTo = (a, b) => { const d = rad(b[0] - a[0]), f = rad(a[1]), h = rad(b[1]); return mod(deg(Math.atan2(Math.sin(d) * Math.cos(h), Math.cos(f) * Math.sin(h) - Math.sin(f) * Math.cos(h) * Math.cos(d))), 360); };

/** Compass needles spaced evenly over the Earth. The field at each is worked out once for every row, then blended. */
const SPOTS = range(330, (i) => { const y = 1 - (2 * (i + 0.5)) / 330, a = i * 137.50776; return [mod(a + 180, 360) - 180, deg(Math.asin(y))]; }).filter(([, f]) => Math.abs(f) < 87).map((q) => { const b = basis(q); return { q, at: ROWS.map((v) => [sum(b[0], v), sum(b[1], v)]) }; });
export const needles = (year) => { let i = 0; while (i < YEARS.length - 2 && year > YEARS[i + 1]) i++; const t = clamp((year - YEARS[i]) / (YEARS[i + 1] - YEARS[i])); return SPOTS.map(({ q, at }) => { const [x, y] = P(at[i], at[i + 1], t); return { q, d: deg(Math.atan2(y, x)) }; }); };

const paths = new Map(), move = (v, t, h) => { const n = v.map((c, i) => c + t[i] * h), l = Math.hypot(...n); return n.map((c) => c / l); };
/** The way the needle points at a place on the unit ball, as a step along the ground. */
const along = (v, year) => { const q = place(v), a = rad(q[0]), b = rad(q[1]), d = rad(declination(q, year)), n = [-Math.sin(b) * Math.sin(a), Math.cos(b), -Math.sin(b) * Math.cos(a)], e = [Math.cos(a), 0, -Math.sin(a)]; return n.map((c, i) => c * Math.cos(d) + e[i] * Math.sin(d)); };
/** The path of someone who always walks where the needle points, from q until it ends at the magnetic pole. Longitudes run on past 180. */
export const follow = (q, year = 2025) => {
  const key = q.join() + "|" + Math.round(year); if (paths.has(key)) return paths.get(key); if (paths.size > 60) paths.clear();
  const out = [q], end = magneticPole(Math.round(year)), on = (n) => { const l = out.at(-1)[0]; out.push([l + mod(n[0] - l + 180, 360) - 180, n[1]]); }; let v = vec(q);
  for (let i = 0; i < 260; i++) { const left = apart(place(v), end); if (left < 0.35) { on(end); break; } const h = rad(Math.min(0.9, left * 0.3)); v = move(v, along(move(v, along(v, year), h / 2), year), h); on(place(v)); }
  paths.set(key, out); return out;
};
let strung = null;
/** Needles strung along the paths near the magnetic pole, at least 3 degrees apart. f: how far along its path each one lies, 0 to 1. */
export const beads = (all) => strung ??= (() => { const out = [], end = magneticPole(2025); for (const p of all) { const run = [0]; for (let i = 1; i < p.length; i++) run.push(run[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); for (let i = p.length - 2; i > 0; i--) { const q = p[i], far = apart(q, end); if (far > 3.4 && far < 27 && apart(q, [0, 90]) > 2.6 && out.every((o) => apart(o.q, q) > 3.1)) out.push({ q, d: declination(q), f: run[i] / run.at(-1) }); } } return out; })();

/** Lines of the field in a flat cut through both poles: longitude `lon` on the left, its opposite on the right.
 *  Points are [across, up] in Earth radii. They start at the core, 0.546 radii out, where the liquid iron ends. */
const CORE = 0.546;
/** Direction of the field in that cut at [across, up], as a unit step. */
export const inCut = (lon, [x, z], year = 2025) => {
  const r = Math.hypot(x, z), c = Math.abs(x) / r, s = z / r, [n, , d] = field([x < 0 ? lon : lon + 180, deg(Math.asin(clamp(s, -1, 1)))], year, r), out = -n * s - d * c, v = [x < 0 ? -out : out, n * c - d * s], l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, d];
};
let lines = null;
export const fieldLines = (lon, count = 46) => lines ??= range(count, (i) => {
  const a = ((i + 0.5) / count) * 2 * Math.PI, start = [0.549 * Math.cos(a), 0.549 * Math.sin(a)], way = inCut(lon, start)[2] < 0 ? 1 : -1, out = [start.map((v) => (v * CORE) / 0.549), start]; let p = start;
  for (let k = 0; k < 700; k++) {
    const h = way * lerp(0.012, 0.09, clamp((Math.hypot(...p) - 0.546) / 2.4)), v = inCut(lon, p), m = inCut(lon, [p[0] + (v[0] * h) / 2, p[1] + (v[1] * h) / 2]);
    p = [p[0] + m[0] * h, p[1] + m[1] * h]; const q = Math.hypot(...p);
    if (q < CORE) { out.push([(p[0] / q) * CORE, (p[1] / q) * CORE]); break; }
    out.push(p); if (q > 5.5) break;
  }
  return out;
}).filter((l) => l.length > 6);
/** The Earth's magnetism taken as one big bar magnet: the longitude its axis leans toward, and by how many degrees. */
export const barMagnet = (year = 2025) => { const [g0, g1, h1] = row(year); return { lon: deg(Math.atan2(-h1, -g1)), lean: deg(Math.atan2(Math.hypot(g1, h1), -g0)) }; };

/** Streamlines of slow eddies in the liquid iron, between the solid middle (0.192) and the edge of the core. Points in Earth radii. */
export const eddies = (() => {
  const psi = (x, y) => { const r = Math.hypot(x, y), wall = clamp((r - 0.192) / 0.07) * clamp((CORE - r) / 0.07); return wall * (noise2(x * 8.5, y * 8.5, 4) + 0.45 * noise2(x * 17, y * 17, 9) + 0.8); };
  return range(210, (i) => { const r = Math.sqrt(lerp(0.2 ** 2, 0.54 ** 2, hash(i, 21))), a = hash(i, 22) * 2 * Math.PI; let p = [r * Math.cos(a), r * Math.sin(a)]; const out = [p], n = 14 + 34 * hash(i, 23); for (let k = 0; k < n; k++) { const e = 0.003, u = [psi(p[0], p[1] + e) - psi(p[0], p[1] - e), psi(p[0] - e, p[1]) - psi(p[0] + e, p[1])], l = Math.hypot(...u); if (l < 1e-6) break; p = [p[0] + (u[0] / l) * 0.007, p[1] + (u[1] / l) * 0.007]; out.push(p); } return out; }).filter((l) => l.length > 9);
})();
