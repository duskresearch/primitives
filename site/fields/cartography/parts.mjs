// Objects shared by the Cartography drawings: one hill on one map sheet, a red walked line, brass instruments and the globe.
// GROUND: points are [x, y] with y down the page, so north is up. 400 units are 1 km, on the ground and in height. One slab is 50 m.
// In a space, up([x, y], z) puts a ground point at height z, and onMap(w, draw) paints ordinary 2D ground drawings flat on the table.
import { P, TAU, add, clamp, dist, hash, lerp, noise2, part, perp, phase, polar, rad, range, smooth, sub, through, unit, deg, mod } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";

export const KM = 400, SLAB = 20, SLABS = 11;
export const up = ([x, y], z = 0) => [x, -y, z];
export const onMap = (w, draw, z = 0, o = {}) => w.decal([0, 0, z], [1, 0, 0], [0, -1, 0], draw, o);

// ---- The land
const bump = (x, y, cx, cy, rx, ry, turn, p) => { const c = Math.cos(turn), s = Math.sin(turn), u = ((x - cx) * c + (y - cy) * s) / rx, v = (-(x - cx) * s + (y - cy) * c) / ry; return Math.exp(-(Math.hypot(u, v) ** p)); };
/** Height of the ground at [x, y], in drawing units. Times 2.5 gives meters. */
export function height([x, y]) {
  const X = x + 20 * noise2(x / 85, y / 85, 3) + 7 * noise2(x / 31, y / 31, 5), Y = y + 20 * noise2(x / 85, y / 85, 9) + 7 * noise2(x / 31, y / 31, 12);
  return 250 * bump(X, Y, -40, -30, 186, 142, 0.35, 1.32) + 98 * bump(X, Y, 178, 34, 92, 66, -0.5, 2) + 46 * bump(X, Y, -170, -120, 95, 60, 0.7, 2) - 44 * bump(X, Y, -90, 118, 74, 24, -1.15, 2) - 12;
}
const STEP = 7, GX = -399, GY = -336, NX = 115, NY = 97;
const field = (f, step = STEP, x0 = GX, y0 = GY, nx = NX, ny = NY) => { const v = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = i && j && i < nx - 1 && j < ny - 1 ? f([x0 + i * step, y0 + j * step]) : -1e4; return { v, step, x0, y0, nx, ny }; };
/** Closed outlines of the region where a grid of values is at least `level`. They run clockwise on the page. */
export function trace({ v, step, x0, y0, nx, ny }, level) {
  const next = new Map(), spot = new Map(), cut = (i, j, down) => {
    const id = (j * nx + i) * 2 + down, a = v[j * nx + i], b = v[down ? (j + 1) * nx + i : j * nx + i + 1];
    if (!spot.has(id)) { const t = clamp((level - a) / (b - a || 1e-9)); spot.set(id, down ? [x0 + i * step, y0 + (j + t) * step] : [x0 + (i + t) * step, y0 + j * step]); } return id;
  };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = [v[j * nx + i], v[j * nx + i + 1], v[(j + 1) * nx + i + 1], v[(j + 1) * nx + i]], on = q.map((a) => a >= level), n = on.filter(Boolean).length;
    if (!n || n === 4) continue;
    const edge = [() => cut(i, j, 0), () => cut(i + 1, j, 1), () => cut(i, j + 1, 0), () => cut(i, j, 1)], ins = [], outs = [];
    for (let k = 0; k < 4; k++) if (on[k] !== on[(k + 1) % 4]) (on[k] ? outs : ins).push([k, edge[k]()]);
    if (ins.length === 1) next.set(outs[0][1], ins[0][1]);
    else { const joined = (q[0] + q[1] + q[2] + q[3]) / 4 >= level; for (const [k, id] of outs) { const e = joined ? ins.find(([m]) => m === (k + 1) % 4) : ins.find(([m]) => m === (k + 3) % 4); next.set(id, e[1]); } }
  }
  const rings = [];
  while (next.size) { const start = next.keys().next().value, ring = []; let id = start; while (next.has(id)) { ring.push(spot.get(id)); const to = next.get(id); next.delete(id); id = to; } if (ring.length > 5) rings.push(ring); }
  return rings;
}
/** Work that only some pages need: done once, when it is first asked for. */
const lazy = (make) => { let v; return () => (v ??= make()); };
const LAND_GRID = field(height), RINGS = lazy(() => range(SLABS + 1, (k) => (k ? trace(LAND_GRID, k * SLAB) : [])));
/** Contour number k (1 to 11, 50 m apart): a list of closed outlines. */
export const contour = (k) => RINGS()[k] ?? [];
/** The hilltop. */
export const TOP = (() => { let best = [0, 0], h = -1; for (let i = 0; i < NX * NY; i++) if (LAND_GRID.v[i] > h) { h = LAND_GRID.v[i]; best = [GX + (i % NX) * STEP, GY + Math.floor(i / NX) * STEP]; } return best; })();
/** The color of slab k: dark green at the foot, paper at the top. */
const slabTint = (look, k) => ramp([look.pine, mix(look.pine, look.meadow, 0.7), look.meadow, mix(look.meadow, look.straw, 0.6), look.straw, mix(look.straw, look.paper, 0.55), look.paper], (k - 1) / (SLABS - 1));
export { slabTint };

// ---- The walked line. From the hilltop down to A, then 2 km due west to B.
export const A = [400, 480], B = [-400, 480];
const DOWN = through([TOP, [TOP[0] + 40, TOP[1] + 20], [TOP[0] + 36, TOP[1] + 58], [TOP[0] - 12, TOP[1] + 74], [0, 72], [70, 66], [92, 100], [48, 132], [66, 172], [150, 172], [206, 196], [214, 250], [300, 300], [360, 384], A], 16);
const evenly = (pts, step) => { const out = [pts[0]]; let run = 0; for (let i = 1; i < pts.length; i++) { const d = dist(pts[i - 1], pts[i]); while (run + d >= step * out.length) out.push(P(pts[i - 1], pts[i], (step * out.length - run) / d)); run += d; } return [...out, pts.at(-1)]; };
/** The whole walk as evenly spaced ground points, 2 units (5 m) apart. */
export const WALK = [...evenly(DOWN, 2), ...evenly([A, B], 2).slice(1)];
/** The share of the walk (0 to 1) that is over when it reaches A. */
export const AT_A = evenly(DOWN, 2).length / WALK.length;
/** Height read off the same grid the contours were traced on, so lines and slabs agree. */
export const surface = ([x, y]) => { const u = (x - GX) / STEP, v = (y - GY) / STEP, i = Math.floor(u), j = Math.floor(v); if (i < 1 || j < 1 || i > NX - 3 || j > NY - 3) return 0; const at = (a, b) => LAND_GRID.v[b * NX + a]; return Math.max(0, lerp(lerp(at(i, j), at(i + 1, j), u - i), lerp(at(i, j + 1), at(i + 1, j + 1), u - i), v - j)); };
const TREAD = WALK.map((q) => Math.min(SLABS, Math.floor(surface(q) / SLAB)));
/** Where the walk leaves the hill: WALK.slice(FOOT) lies flat on the sheet. */
export const FOOT = TREAD.findLastIndex((k) => k > 0);

/** The red cord. pts are page points. o: { thick: 5, alpha } */
export function cord(g, look, pts, o = {}) {
  const { thick = 5, alpha: a = 1 } = o; if (!pts.length || (pts.length < 2 && !pts[0]?.[0]?.length)) return g;
  const px = g.px, out = clamp(thick * 0.12, 0.8 * px, 1.4 * px);
  g.line(pts, { stroke: look.edge, thick: thick + 2 * out, alpha: a }).line(pts, { stroke: look.route, thick, alpha: a });
  const hi = (l) => l.map(([x, y]) => [x - thick * 0.13, y - thick * 0.2]);
  if (thick / px > 3) g.line(Array.isArray(pts[0][0]) ? pts.map(hi) : hi(pts), { stroke: shade(look.route, 0.5), thick: thick * 0.2, alpha: a * 0.85 });
  return g;
}

/** The hill as a stack of cut slabs. The top edge of slab k is contour k, so looking straight down turns it into a contour map.
 *  o: { rise: 1 (0 is flat), slabs: 11 (how many are in place), lift: (k) => extra height, tint: 1 (0 is plain paper), walk: 0-1 (how much of the red cord is laid), cut: y (take away everything south of this line), thick, line: contour color } */
export function hill(w, look, o = {}) {
  const { g } = w, { rise = 1, slabs = SLABS, lift = () => 0, tint = 1, walk = 0, cut = null, thick = 5, shadow = 1, line = look.edge } = o;
  const north = (r) => { if (cut == null) return r; const out = []; r.forEach((a, i) => { const b = r[(i + 1) % r.length], ia = a[1] <= cut, ib = b[1] <= cut; if (ia) out.push(a); if (ia !== ib) out.push(P(a, b, (cut - a[1]) / (b[1] - a[1]))); }); return out; };
  const all = range(SLABS + 1, (k) => contour(k).map(north).filter((r) => r.length > 2)), T = SLAB * rise, zTop = (k) => k * T + (k ? lift(k) : 0), put = (r, z) => r.map((q) => w.p(up(q, z)));
  const steps = []; if (walk > 0) { const n = Math.round(WALK.length * walk); for (let i = 0; i < n; i++) { const q = WALK[i], k = Math.min(TREAD[i], Math.floor(slabs)); if (cut != null && q[1] > cut) break; const last = steps.at(-1); if (last?.k === k) last.pts.push(q); else steps.push({ k, pts: last ? [last.pts.at(-1), q] : [q] }); } }
  const lay = (k) => { const runs = steps.filter((s) => s.k === k && s.pts.length > 1).map((s) => s.pts.filter((_, i, l) => i % 3 === 0 || i === l.length - 1).map((q) => w.p(up(q, zTop(k) + thick * 0.3)))); if (runs.length) cord(g, look, runs, { thick }); };
  const drops = (k) => { for (let i = 1; i < steps.length; i++) { const a = steps[i - 1], b = steps[i], hi = Math.max(a.k, b.k), lo = Math.min(a.k, b.k); if (k > hi || k <= lo) continue; const q = a.k > b.k ? b.pts[0] : a.pts.at(-1); cord(g, look, [w.p(up(q, zTop(k) + thick * 0.3)), w.p(up(q, zTop(k - 1) + thick * 0.3))], { thick }); } };
  w.paint([0, 0, 0], () => {
    if (o.cordOnMap !== false) lay(0);
    for (let k = 1; k <= SLABS; k++) {
      const a = clamp(slabs - k + 1); if (a <= 0) break;
      const z1 = zTop(k), z0 = z1 - T, base = mix(look.paper, slabTint(look, k), tint), wall = mix(base, look.edge, 0.06);
      g.with({ alpha: a }, () => {
        if (shadow && T > 0.3) { // the slab's shadow on the one below
          const under = k > 1 ? all[k - 1].map((r) => put(r, zTop(k - 1))) : null, gap = z0 - zTop(k - 1), cast = () => { for (const [s, d] of [[1.7, 0.1], [1.15, 0.13], [0.6, 0.16]]) g.poly(all[k].map((r) => put(r.map(([x, y]) => [x + (T + gap) * s, y + (T + gap) * s * 0.8]), zTop(k - 1))), { fill: look.shadow, alpha: d * shadow }); };
          under ? g.with({ clip: under }, cast) : cast();
        }
        if (T > 0.3 && w.eye[2] < 0.998) for (const r of all[k]) {
          const lo = put(r, z0), hi = put(r, z1), n = r.length, S = 2, foot = [];
          for (let i = 0; i < n; i += S) {
            const j = Math.min(i + S, n) % n, t = unit(sub(r[j], r[i])), nn = [t[1], t[0], 0]; if (nn[0] * w.eye[0] + nn[1] * w.eye[1] <= -0.04) continue;
            const c = cut != null && r[i][1] > cut - 0.01 && r[j][1] > cut - 0.01 ? mix(look.wood, look.paper, 0.35) : w.tone(nn, wall), q = [];
            for (let m = i; m <= i + S && m <= n; m++) q.push(lo[m % n]); for (let m = Math.min(i + S, n); m >= i; m--) q.push(hi[m % n]);
            foot.push({ q, c, d: r[i][0] * w.eye[0] - r[i][1] * w.eye[1] });
          }
          foot.sort((a, b) => a.d - b.d); for (const { q, c } of foot) g.poly(q, { fill: c, stroke: c, width: 0.7 }).line(q.slice(0, q.length / 2), { stroke: look.edge, width: 0.8, alpha: 0.55 * clamp(T / 5), cap: "butt" });
        }
        if (walk && T > 0.3) drops(k);
        g.poly(all[k].map((r) => put(r, z1)), { fill: shade(base, 0.05 * rise), stroke: line, width: 1.1 });
        if (T > 2) g.with({ clip: all[k].map((r) => put(r, z1)) }, () => g.line(all[k].map((r) => { const q = put(r, z1); return [...q, q[0]].map(([x, y]) => [x + 1.6 * g.px, y + 1.8 * g.px]); }), { stroke: shade(base, 0.7), width: 1.2, alpha: 0.7 * rise }));
        if (walk) lay(k);
      });
    }
  }, { layer: o.layer ?? 1 });
  return w;
}

// ---- Light and shade. Slopes are read once, so any light direction is quick.
const FINE = 6, SX = -378, SY = -318, SNX = 127, SNY = 106, NORMALS = lazy(() => range(SNX * SNY, (n) => { const x = SX + (n % SNX) * FINE, y = SY + Math.floor(n / SNX) * FINE, e = 11, r = (a, b) => height([a, b]); if (height([x, y]) < 2) return null; const hx = (r(x + e, y) - r(x - e, y)) / (2 * e), hy = (r(x, y + e) - r(x, y - e)) / (2 * e), l = Math.hypot(hx, hy, 1); return [-hx / l, -hy / l, 1 / l]; }));
const lit = new Map(), DARK = range(16, (i) => 0.665 - i * 0.04), PALE = range(8, (i) => 0.745 + i * 0.032);
/** Direction toward a light at a compass bearing (315 is northwest) and a height above the horizon, both in degrees: [x, y down the page, z up]. */
export const lightFrom = (azimuth = 315, altitude = 45) => { const a = rad(azimuth), b = rad(altitude); return [Math.sin(a) * Math.cos(b), -Math.cos(a) * Math.cos(b), Math.sin(b)]; };
/** Hillshading for the hill, flat on the map. Draw it over the tints and under the lines. o: { azimuth: 315, altitude: 45, strength: 1 } */
export function relief(g, look, o = {}) {
  const { azimuth = 315, altitude = 45, strength = 1 } = o, key = `${Math.round(azimuth)},${Math.round(altitude)}`; if (strength <= 0.01) return g;
  if (!lit.has(key)) { if (lit.size > 6) lit.clear(); const L = lightFrom(Math.round(azimuth), Math.round(altitude)), even = L[2], v = new Float32Array(NORMALS().length); NORMALS().forEach((n, i) => { v[i] = n ? n[0] * L[0] + n[1] * L[1] + n[2] * L[2] + 0.7071 - even : 0.7071; }); const G = { step: FINE, x0: SX, y0: SY, nx: SNX, ny: SNY }, neg = v.map((k) => -k); lit.set(key, { dark: DARK.map((k) => trace({ ...G, v: neg }, -k)), pale: PALE.map((k) => trace({ ...G, v }, k)) }); }
  const { dark, pale } = lit.get(key);
  return g.with({ clip: contour(1) }, () => { for (const r of dark) g.poly(r, { fill: look.shadow, alpha: 0.075 * strength }); for (const r of pale) g.poly(r, { fill: shade(look.paper, 0.6), alpha: 0.11 * strength }); });
}
/** The hill flat on the map, in ground units. o: { tint: 0-1, shade: 0-1, azimuth, lines: 0-1, numbers: 0-1 (heights in meters), color } */
export function flatHill(g, look, o = {}) {
  const { tint = 0, shade: sh = 0, lines = 1, numbers = 0, color = look.wood } = o;
  if (tint > 0.01) for (let k = 1; k <= SLABS; k++) g.poly(contour(k), { fill: mix(look.paper, slabTint(look, k), tint) });
  relief(g, look, { ...o, strength: sh });
  if (lines > 0.01) for (let k = 1; k <= SLABS; k++) g.line(contour(k).map((r) => [...r, r[0]]), { stroke: color, thick: k % 5 ? 1.1 : 2.2, alpha: lines });
  if (numbers > 0.01) for (const k of [2, 5, 8, 10]) { const r = contour(k)[0]; if (!r) continue; const i = r.reduce((b, q, j) => (Math.abs(q[0] + 95 - k * 4) + (q[1] > TOP[1] ? 0 : 900) < Math.abs(r[b][0] + 95 - k * 4) + (r[b][1] > TOP[1] ? 0 : 900) ? j : b), 0), a = r[(i + r.length - 2) % r.length], b = r[(i + 2) % r.length], t = Math.atan2(b[1] - a[1], b[0] - a[0]), rot = Math.abs(t) > Math.PI / 2 ? t + Math.PI : t; g.with({ at: r[i], rot, alpha: numbers }, () => g.rect(-13, -7, 26, 14, { fill: mix(look.paper, slabTint(look, k), tint * 0.6) }).type(String(k * 50), [0, 0.6], 12.5, { fill: color, weight: 600 })); }
  return g;
}

// ---- The map sheet: 960 by 1070 units, which is 2.4 km across.
export const SHEET = { x0: -480, y0: -370, x1: 480, y1: 700 };
const RIVER = through([[-74, 104], [-96, 150], [-132, 196], [-122, 250], [-60, 292], [-28, 350], [-64, 410], [-40, 480], [-86, 546], [-70, 610], [-100, 700]], 10);
const ROAD = through([[-480, 566], [-390, 556], [-300, 570], [-180, 548], [-77, 560], [60, 586], [220, 560], [340, 580], [480, 548]], 8), LANE = through([[-318, 566], [-330, 500], [-300, 420], [-340, 330], [-480, 300]], 8);
const WOODS = [[-350, 200, 74, 40, 30], [330, -230, 86, 54, 40], [-300, -290, 70, 34, 22], [300, 90 + 340, 60, 26, 16], [150, 330, 66, 26, 20]].flatMap(([x, y, rx, ry, n], s) => range(n, (i) => { const a = hash(i, 40 + s) * TAU, r = Math.sqrt(hash(i, 60 + s)); return [x + Math.cos(a) * r * rx, y + Math.sin(a) * r * ry, 6 + 4 * hash(i, 80 + s)]; })).filter(([x, y]) => x > -466 && x < 466 && y > -356 && surface([x, y]) < SLAB * 1.6).sort((a, b) => a[1] - b[1]);
const HOUSES = [[-372, 534, 16, 10, 0.1], [-350, 536, 10, 13, 0.1], [-330, 530, 14, 9, 0.05], [-296, 540, 12, 16, -0.1], [-272, 546, 16, 10, -0.15], [-346, 582, 15, 10, 0.05], [-322, 588, 10, 10, 0.05], [-290, 592, 18, 11, -0.1], [-286, 510, 10, 12, 0], [-250, 580, 10, 10, -0.2]];
/** Everything printed on the sheet except the hill: water, woods, roads, houses, a 500 m grid and a ruled border. o: { ink: 0-1, grid: 0-1 } */
export function printed(g, look, o = {}) {
  const { ink = 1, grid = 1 } = o, { x0, y0, x1, y1 } = SHEET; if (ink <= 0.01) return g;
  return g.with({ alpha: ink }, () => {
    if (grid > 0) g.line([-400, -200, 0, 200, 400].map((x) => [[x, y0 + 16], [x, y1 - 16]]).concat([-320, -120, 80, 280, 480, 680].map((y) => [[x0 + 16, y], [x1 - 16, y]])), { stroke: look.sea, thick: 0.7, alpha: 0.4 * grid, cap: "butt" });
    g.line(RIVER, { stroke: shade(look.sea, -0.3), thick: 11 }).line(RIVER, { stroke: look.sea, thick: 9 }).line(RIVER, { stroke: shade(look.sea, 0.5), thick: 1.2, alpha: 0.6 });
    for (const r of [LANE, ROAD]) g.line(r, { stroke: look.edge, thick: r === ROAD ? 8 : 5, cap: "butt" }).line(r, { stroke: r === ROAD ? look.straw : look.paper, thick: r === ROAD ? 6 : 3.4, cap: "butt" });
    for (const [x, y, r] of WOODS) g.circle([x, y], r, { fill: look.pine, stroke: look.edge, thick: 0.7 }).circle([x - r * 0.22, y - r * 0.26], r * 0.5, { fill: shade(look.pine, 0.22) });
    for (const [x, y, w, h, t] of HOUSES) g.with({ at: [x, y], rot: t }, () => g.rect(-w / 2, -h / 2, w, h, { fill: look.slate, stroke: look.edge, thick: 0.7 }));
    g.rect(x0 + 10, y0 + 10, x1 - x0 - 20, y1 - y0 - 20, { stroke: look.edge, thick: 1 }).rect(x0 + 16, y0 + 16, x1 - x0 - 32, y1 - y0 - 32, { stroke: look.edge, thick: 1 });
    const bars = []; for (let i = 0; i < 38; i += 2) { const x = x0 + 16 + i * 24.42; bars.push([x, y0 + 10], [x, y1 - 16]); } for (const [x, y] of bars) g.rect(x, y, 24.42, 6, { fill: look.edge }); for (let i = 0; i < 42; i += 2) for (const x of [x0 + 10, x1 - 16]) g.rect(x, y0 + 16 + i * 24.72, 6, 24.72, { fill: look.edge });
    scaleBar(g, look, [16, 640]);
  });
}
/** A scale bar, one kilometer long, starting at p. o: { km: 1, parts: 4, unit: 400 (units to the km) } */
export function scaleBar(g, look, [x, y], o = {}) {
  const { km = 1, parts = 4, unit: U = KM } = o, L = (km * U) / parts, T = Math.min(17, L * 0.17);
  for (let i = 0; i < parts; i++) g.rect(x + i * L, y, L, 9, { fill: i % 2 ? look.paper : look.edge, stroke: look.edge, thick: 1 });
  range(parts + 1, (i) => g.type(i === parts ? `${km} km` : i && km * 1000 / parts * i % 500 ? "" : String(Math.round((km * 1000 * i) / parts)), [x + i * L, y - 11], T, { fill: look.edge, weight: 600 }));
  return g;
}
/** The paper itself, lying on the table. What `draw(g)` paints on it is printed flat. o: { open: y (unrolled as far as this line, the rest is a roll of the right thickness), shadow: 1, layer: 0 } */
export function sheet(w, look, draw, o = {}) {
  const { x0, y0, x1, y1 } = SHEET, { g } = w, { open = y1, shadow = 1, layer = 0 } = o, y = clamp(open, y0, y1), left = y1 - y, r = left > 1 ? Math.sqrt(64 + (left * 8.5) / Math.PI) : 0, box = [[x0, y0], [x1, y0], [x1, y], [x0, y]];
  onMap(w, () => {
    for (const [d, a] of [[16, 0.07], [10, 0.09], [5, 0.12]]) g.poly(box.map(([a, b]) => [a + d, b + d * 0.8 + (r ? r : 0)]), { fill: look.shadow, alpha: a * shadow });
    g.with({ clip: box }, () => { g.poly(box, { fill: look.paper }); draw?.(g); if (r) g.rect(x0, y - r * 2.6, x1 - x0, r * 2.6, { fill: g.linear([0, y - r * 2.6], [0, y], [[0, alpha(look.shadow, 0)], [1, alpha(look.shadow, 0.34)]]) }); });
    g.poly(box, { stroke: look.edge, width: 1.1 });
  }, 0, { layer });
  if (r) {
    w.cylinder({ at: up([x0, y + r * 0.4], r), axis: "x", r, h: x1 - x0, n: 48, color: look.paper, layer: layer + 3, depth: -1e6 });
    w.decal(up([x1 + 0.4, y + r * 0.4], r), [0, 1, 0], [0, 0, -1], () => { if (w.faces([1, 0, 0])) g.line(range(150, (i) => polar(r * (1 - i / 165), i * 0.19)), { stroke: look.edge, width: 0.8, alpha: 0.7 }); }, { layer: layer + 3, nudge: -2e6 });
    w.decal(up([x0 - 0.4, y + r * 0.4], r), [0, 1, 0], [0, 0, -1], () => { if (w.faces([-1, 0, 0])) g.line(range(150, (i) => polar(r * (1 - i / 165), i * 0.19)), { stroke: look.edge, width: 0.8, alpha: 0.7 }); }, { layer: layer + 3, nudge: -2e6 });
  }
  return w;
}
/** A flag on a pole. at is a space point, o: { h: 74, wave: 0-1 moves the cloth, color } */
export function flag(w, look, at, o = {}) {
  const { h = 74, wave = 0, color = look.route } = o, { g } = w, L = h * 0.62, W = h * 0.36, c = (u, v) => w.p([at[0] + 1.5 + u * L, at[1] + Math.sin(u * 5 + wave * TAU) * L * 0.09 * u, at[2] + h - 3 - v * W * (1 - u * 0.12) - W * 0.16 * u * u]);
  w.paint(at, () => {
    const a = w.p(at), b = w.p([at[0], at[1], at[2] + h]), n = 14, top = range(n + 1, (i) => c(i / n, 0)), bot = range(n + 1, (i) => c(i / n, 1)), notch = c(0.74, 0.5);
    g.poly([...top, notch, ...bot.reverse()], { fill: color, stroke: look.edge, width: 1.1 });
    for (let i = 1; i < 9; i += 1) { const s = Math.cos((i / n) * 5 + wave * TAU); if (s > 0) g.poly([c(i / n, 0), c((i + 1) / n, 0), c((i + 1) / n, 1), c(i / n, 1)], { fill: look.edge, alpha: 0.13 * s }); }
    g.line([a, b], { stroke: look.edge, thick: h * 0.045 + 2 * g.px }).line([a, b], { stroke: look.wood, thick: h * 0.045 }).circle(b, h * 0.04, { fill: look.brass, stroke: look.edge, width: 1 });
  }, { layer: o.layer ?? 6 });
  return w;
}

// ---- Brass instruments
const line3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
/** A tapered round rod between two space points: legs, posts, tubes. ra and rb are its radii. */
export function spar(w, a, b, ra, rb, color, o = {}) {
  const { g } = w;
  return w.paint(line3(a, b, 0.5), () => {
    const A = w.p(a), B = w.p(b), d = dist(A, B) > 0.01 ? unit(sub(B, A)) : [0, -1], n = perp(d), s = n[0] * 0.55 + n[1] * 0.83 > 0 ? -1 : 1, at = (q, r, u) => add(q, n, r * u * s), strip = (u, v) => [at(A, ra, u), at(B, rb, u), at(B, rb, v), at(A, ra, v)];
    if (ra > 2 && o.cap !== 0) g.circle(A, ra, { fill: shade(color, -0.2), stroke: look3(g), width: 1 });
    g.poly(strip(-1, 1), { fill: color }).poly(strip(-1, -0.35), { fill: shade(color, -0.34) }).poly(strip(0.3, 0.72), { fill: shade(color, 0.42) }).poly(strip(-1, 1), { stroke: look3(g), width: 1.1 });
    if (rb > 2 && o.cap !== 0) g.circle(B, rb, { fill: shade(color, 0.1), stroke: look3(g), width: 1 });
  }, { layer: o.layer ?? 4, nudge: o.nudge ?? 0 });
}
const look3 = (g) => g.look.edge;
/** The soft shadow a thin standing thing throws on the map: list of [space point, space point, thickness]. */
export function thrown(w, look, bars, o = {}) {
  const f = ([x, y, z]) => [x + z * 0.42, -y + z * 0.3];
  return onMap(w, (g) => { for (const [a, b, t] of bars) for (const [m, k] of [[1.9, 0.07], [1, 0.13]]) g.line([f(a), f(b)], { stroke: look.shadow, thick: t * m, alpha: k * (o.strength ?? 1) }); }, 0.2, { layer: o.layer ?? 0.6 });
}
/** Dividers standing on two ground points. o: { a: [x, y] (planted foot), b: [x, y], raise: height of foot b, long: 300 } */
export function dividers(w, look, { a, b, raise = 0, long = 300 }) {
  const F = up(a, 0), S = up(b, raise), D = S.map((v, i) => v - F[i]), L = Math.hypot(...D) || 1, e = D.map((v) => v / L), U0 = [-e[0] * e[2], -e[1] * e[2], 1 - e[2] * e[2]], m = Math.hypot(...U0), U = U0.map((v) => v / m), h = Math.sqrt(Math.max(1, long * long - (L * L) / 4)), k = long / 300;
  const top = F.map((v, i) => v + D[i] / 2 + U[i] * h), go = (d) => top.map((v, i) => v + U[i] * d * k);
  thrown(w, look, [[F, top, 9 * k], [S, top, 9 * k], [top, go(66), 14 * k]]);
  for (const [foot, z] of [[F, 0], [S, 1]]) {
    const leg = (t) => line3(foot, top, t), out = z ? -0.6 : 0.6;
    spar(w, leg(0), leg(0.3), 0.7 * k, 4.4 * k, mix(look.slate, look.paper, 0.45), { cap: 0, layer: 5 });
    spar(w, leg(0.36), leg(0.97), 6.4 * k, 9.5 * k, look.brass, { cap: 0, layer: 5, nudge: out });
    spar(w, leg(0.29), leg(0.37), 7.4 * k, 7.4 * k, shade(look.brass, 0.12), { cap: 0, layer: 5, nudge: -1 }); spar(w, leg(0.335), leg(0.355), 9.4 * k, 9.4 * k, look.brass, { cap: 0, layer: 5, nudge: -2 });
  }
  spar(w, go(4), go(24), 8 * k, 6 * k, look.brass, { cap: 0, layer: 5.2 }); spar(w, go(22), go(66), 7.5 * k, 9 * k, look.wood, { cap: 0, layer: 5.3 }); spar(w, go(64), go(72), 10.5 * k, 8 * k, look.brass, { cap: 0, layer: 5.4 });
  w.paint(top, (() => { const { g } = w; const c = w.p(top); g.circle(c, 17 * k, { fill: g.radial(c, 17 * k, [[0, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.3)]], [c[0] - 6 * k, c[1] - 7 * k]), stroke: look.edge, width: 1.1 }).circle(c, 10 * k, { stroke: shade(look.brass, -0.5), width: 1 }).circle(c, 4.6 * k, { fill: look.slate, stroke: look.edge, width: 1 }).line([[c[0] - 3 * k, c[1] - 2 * k], [c[0] + 3 * k, c[1] + 2 * k]], { stroke: look.edge, width: 1.2 }); }), { layer: 5.5 });
  return w;
}
/** A theodolite on its tripod at a ground point, its telescope pointed at a space point. o: { at: [x, y], aim: [x, y, z], h: 92, z: height above the map } Returns the eye of the telescope. */
export function theodolite(w, look, { at, aim, h = 92, z = 0 }) {
  const k = h / 92, c = (x, y, q) => [at[0] + x * k, -at[1] + y * k, z + q * k], eye = c(0, 0, 118), d0 = aim.map((v, i) => v - eye[i]), l = Math.hypot(...d0) || 1, d = d0.map((v) => v / l), to = (q) => eye.map((v, i) => v + d[i] * q * k), s = unit([-d[1], d[0]]);
  const legs = [100, 215, 330].map((a) => c(38 * Math.cos(rad(a)), 38 * Math.sin(rad(a)), 0));
  thrown(w, look, [...legs.map((q) => [q, c(0, 0, 92), 6 * k]), [c(0, 0, 92), eye, 22 * k]], { strength: clamp(1 - z / 160) });
  for (const q of legs) { spar(w, q, line3(q, c(0, 0, 90), 0.16), 0.8 * k, 3 * k, mix(look.slate, look.paper, 0.4), { cap: 0 }); spar(w, line3(q, c(0, 0, 90), 0.13), line3(q, c(0, 0, 90), 0.97), 3.6 * k, 4.2 * k, look.wood, { cap: 0 }); }
  w.cylinder({ at: c(0, 0, 87), r: 13 * k, h: 5 * k, color: look.brass, layer: 5 }).cylinder({ at: c(0, 0, 92), r: 17 * k, h: 6 * k, color: shade(look.brass, 0.15), lines: 3, layer: 5.1 }).cylinder({ at: c(0, 0, 98), r: 12 * k, h: 5 * k, color: look.slate, layer: 5.2 });
  for (const q of [-9, 9]) spar(w, c(s[0] * q, s[1] * q, 102), c(s[0] * q, s[1] * q, 122), 3 * k, 2.6 * k, look.brass, { layer: 5.3 });
  spar(w, to(-27), to(26), 6 * k, 7.4 * k, look.slate, { layer: 5.4 }); spar(w, to(22), to(31), 9 * k, 9 * k, look.brass, { layer: 5.5 }); spar(w, to(-33), to(-25), 5 * k, 7 * k, look.brass, { layer: 5.35 });
  return eye;
}
/** The face of a compass, flat, centered on 0, 0. Degrees run clockwise from north. o: { r: 60, needle: degrees, card: degrees the card is turned, tip: color of the north end, numbers: 1 } */
export function compassFace(g, look, o = {}) {
  const { r = 60, needle = 0, card = 0, tip = look.slate, numbers = 1, alpha: a = 1 } = o, at = (d, q) => polar(r * q, rad(d - 90));
  return g.with({ alpha: a }, () => {
    g.circle([0, 0], r, { fill: g.radial([0, 0], r, [[0, shade(look.paper, 0.3)], [0.8, look.paper], [1, shade(look.paper, -0.14)]]), stroke: look.edge, thick: r * 0.014 });
    g.with({ rot: rad(card) }, () => {
      const t = (every, q) => range(360 / every, (i) => [at(i * every, 0.965), at(i * every, q)]);
      g.line(t(2, 0.92), { stroke: look.edge, thick: r * 0.006 }).line(t(10, 0.885), { stroke: look.edge, thick: r * 0.014 }).circle([0, 0], r * 0.6, { stroke: look.edge, thick: r * 0.008 });
      for (let i = 0; i < 8; i++) { const d = i * 45, q = i % 2 ? 0.4 : 0.58; g.poly([at(d, q), at(d + 22.5, 0.13), [0, 0]], { fill: i % 2 ? mix(look.brass, look.paper, 0.35) : look.brass, stroke: look.edge, thick: r * 0.007 }).poly([at(d, q), at(d - 22.5, 0.13), [0, 0]], { fill: look.paper, stroke: look.edge, thick: r * 0.007 }); }
      for (let i = 0; i < 12; i++) { const d = i * 30; g.with({ at: at(d, 0.75), rot: rad(d) }, () => (i % 3 ? numbers && g.type(String(d), [0, 0], r * 0.115, { fill: look.edge, weight: 600 }) : g.type("NESW"[i / 3], [0, 0], r * 0.24, { fill: look.edge, weight: 700 }))); }
    });
    if (needle != null) { const n = (d, q) => at(needle + d, q); g.with({ at: [r * 0.03, r * 0.05], alpha: 0.25 }, () => g.poly([n(0, 0.86), n(90, 0.075), n(180, 0.8), n(270, 0.075)], { fill: look.shadow })); g.poly([n(0, 0.86), n(90, 0.075), n(270, 0.075)], { fill: tip, stroke: look.edge, thick: r * 0.01 }).poly([n(180, 0.8), n(90, 0.075), n(270, 0.075)], { fill: shade(look.paper, -0.12), stroke: look.edge, thick: r * 0.01 }).poly([n(0, 0.86), n(90, 0.075), [0, 0]], { fill: look.edge, alpha: 0.22 }).circle([0, 0], r * 0.07, { fill: look.brass, stroke: look.edge, thick: r * 0.01 }); }
  });
}
/** A brass compass lying on the map. o: { at: [x, y], r: 70, z, needle, card, tip, numbers } */
export function compass(w, look, o = {}) {
  const { at = [0, 0], r = 70, z = 0, layer = 3 } = o, c = up(at, z);
  onMap(w, (g) => { for (const [d, a] of [[0.26, 0.09], [0.18, 0.11], [0.1, 0.14]]) g.circle([at[0] + r * d, at[1] + r * d * 0.75], r * 1.12, { fill: look.shadow, alpha: a }); }, z + 0.2, { layer: layer - 0.5 });
  w.cylinder({ at: c, r: r * 1.1, h: r * 0.2, n: 96, color: look.brass, lines: 2, layer, rim: 0.03 });
  return w.decal(up(at, z + r * 0.2), [1, 0, 0], [0, -1, 0], (g) => { g.circle([0, 0], r * 1.02, { fill: shade(look.brass, -0.35) }); compassFace(g, look, { ...o, r }); g.poly([...range(25, (i) => polar(r * 0.97, 3.5 + i * 0.045)), ...range(25, (i) => polar(r * 0.8, 4.58 - i * 0.045))], { fill: shade(look.paper, 0.8), alpha: 0.35 }); }, { layer: layer + 0.1 });
}
/** A map pin stuck in at page point p. o: { h: 60, color } */
export function pin(g, look, p, o = {}) {
  const { h = 60, color = look.route, alpha: a = 1 } = o, r = h * 0.21, q = [p[0] + h * 0.16, p[1] - h];
  return g.with({ alpha: a }, () => { g.line([p, add(p, [h * 0.6, -h * 0.16])], { stroke: look.shadow, thick: h * 0.06, alpha: 0.2 }).line([p, q], { stroke: look.edge, thick: h * 0.05 + 1.6 * g.px }).line([p, q], { stroke: mix(look.slate, look.paper, 0.6), thick: h * 0.05 }).circle(q, r, { fill: g.radial(q, r, [[0, shade(color, 0.6)], [0.4, color], [1, shade(color, -0.32)]], [q[0] - r * 0.4, q[1] - r * 0.45]), stroke: look.edge, width: 1.2 }); });
}
/** A navigation satellite, drawn far larger than life. o: { size: 60, turn: radians, toward: [x, y] page point its antennas face } */
export function satellite(g, look, at, o = {}) {
  const { size: z = 60, toward } = o, rot = toward ? Math.atan2(toward[1] - at[1], toward[0] - at[0]) - Math.PI / 2 : o.turn ?? 0;
  return g.with({ at, rot, scale: z / 60 }, () => {
    for (const sd of [-1, 1]) { const x = (u) => sd * u; g.rect(Math.min(x(15), x(28)), -2, 13, 4, { fill: look.brass, stroke: look.edge, width: 1 }); for (let i = 0; i < 3; i++) { const a = 28 + i * 23, q = [[x(a), -14], [x(a + 21.5), -14], [x(a + 21.5), 14], [x(a), 14]]; g.poly(q, { fill: g.linear([0, -14], [0, 14], [[0, shade(look.sea, -0.18)], [1, shade(look.sea, -0.42)]]), stroke: look.edge, width: 1.1 }).line([1, 2, 3].map((j) => [[x(a + j * 5.4), -14], [x(a + j * 5.4), 14]]).concat([[[x(a), 0], [x(a + 21.5), 0]]]), { stroke: shade(look.sea, 0.45), width: 0.8, alpha: 0.7 }); } }
    g.poly([[-15, -17], [15, -17], [21, -23], [-9, -23]], { fill: shade(look.brass, 0.4), stroke: look.edge, width: 1.1 }).poly([[15, -17], [21, -23], [21, 10], [15, 16]], { fill: shade(look.brass, -0.4), stroke: look.edge, width: 1.1 }).rect(-15, -17, 30, 33, { fill: look.brass, stroke: look.edge, width: 1.1 }).line([[-15, -6], [15, -6]], { stroke: shade(look.brass, -0.45), width: 0.9 });
    for (const [x, l] of [[-9, 8], [-3, 11], [3, 11], [9, 8]]) g.rect(x - 2, 16, 4, l, { fill: look.paper, stroke: look.edge, width: 1 }); g.rect(-13, 15, 26, 3.4, { fill: look.slate, stroke: look.edge, width: 1 });
  });
}
/** A small boat seen from above. o: { at, heading: degrees clockwise from north, size: 60 (length), wake: 0-1 } */
export function boat(g, look, { at, heading = 0, size: z = 60, wake = 0 }) {
  return g.with({ at, rot: rad(heading), scale: z / 60 }, () => {
    if (wake > 0) for (const sd of [-1, 1]) for (const [m, a] of [[1, 0.8], [0.62, 0.45]]) g.line(range(14, (i) => [sd * (6 + i * 2.6 * m), 18 + i * 9]), { stroke: look.paper, width: 2.2, alpha: a * wake });
    const hull = [...through([[0, -31], [6.5, -20], [10, -6], [10, 14], [8, 28]], 6), ...through([[-8, 28], [-10, 14], [-10, -6], [-6.5, -20], [0, -31]], 6)], inner = hull.map(([x, y]) => [x * 0.76, y * 0.88 + 0.6]);
    g.with({ at: [4, 4] }, () => g.poly(hull, { fill: look.shadow, alpha: 0.24 })); g.poly(hull, { fill: look.paper, stroke: look.edge, width: 1.2 }).poly(inner, { fill: look.wood, stroke: look.edge, width: 0.9 }); g.with({ clip: inner }, () => g.line([-6, -3, 0, 3, 6].map((x) => [[x, -30], [x, 30]]), { stroke: shade(look.wood, -0.4), width: 0.7 }));
    g.rect(-5.6, -8, 11.2, 16, { fill: look.paper, stroke: look.edge, width: 1.1, r: 2 }).rect(-4.2, -6.6, 8.4, 4, { fill: look.sea, stroke: look.edge, width: 0.8, r: 1 }).circle([0, 16], 2.2, { fill: look.brass, stroke: look.edge, width: 0.9 });
  });
}

// ---- THE EARTH. Places are [longitude, latitude] in degrees, east and north positive. Coasts are simplified by hand, good to about a degree.
const COAST = {
  africa: "-6 35.8 -2 35.1 3 36.9 10 37.3 11 35.5 10.1 34 12 32.9 15.3 32.3 16.5 31.2 19 30.3 20.1 31.5 21.7 32.9 25.2 31.6 29 30.9 31 31.5 32.4 31.2 32.6 29.9 33.6 27.8 35.5 24 37.2 21 37.4 18.8 39.5 15.5 43.1 12.6 43.2 11.4 44.7 10.4 47.5 11.1 51.2 11.9 51 10.4 49 7.5 46.5 3.2 42.5 -.5 40.2 -2.7 39.2 -5 39.5 -7 40.5 -10.5 40.7 -14.5 38.5 -17.2 35 -19.9 35.5 -22.1 35.5 -24 32.8 -25.6 32.8 -27.5 31 -29.9 28.5 -32.8 25.7 -34 22 -34.2 20 -34.8 18.4 -34 18.2 -32 16.5 -28.6 14.5 -22.7 12.5 -18 11.8 -16 13.7 -11 12.3 -6 9.5 -2.5 8.8 -.7 9.6 1 9.7 3.5 8.6 4.6 6 4.3 4.5 6.3 1.2 6.1 -2 4.8 -4.5 5.2 -7.6 4.4 -11 6.6 -13.2 8.6 -15 10.9 -16.7 12.4 -17.5 14.7 -16.5 16 -16.2 19 -17 21 -16 23.7 -14.5 26.1 -13 27.9 -10.2 29.3 -9.7 31 -8.5 33.3 -6.8 34.1",
  asia: "-5.6 36 -2.2 36.8 -.5 38 .1 38.7 -.3 39.5 .8 40.8 3.2 41.9 3.1 43.1 4.8 43.4 7.5 43.8 8.9 44.4 10.3 43.5 12.3 41.7 14.3 40.8 15.7 40 16 38 17.1 39 16.9 40.4 18.4 39.9 18.5 40.3 16 41.5 16.1 41.9 14.2 42.5 13.5 43.6 12.4 44.3 12.4 45.4 13.7 45.6 13.9 44.9 14.9 45 15.9 43.6 18.5 42.4 19.5 41.6 19.4 40.4 20.8 38.8 21.4 37.5 22.5 36.5 23.1 37.3 24 37.7 22.9 39.2 22.8 40.4 24 40.2 26 40.8 28.9 41 26.3 39.5 27 38 27.4 36.8 29.5 36.3 30.6 36.8 32.5 36.1 34 36.5 36 36.7 35.7 35 35 33 34.3 31.3 32.4 31.2 32.6 29.9 33.2 28.6 34.3 27.8 35 29.5 35.2 28 37.3 25 39 21.8 41 18.5 42.7 16 43.3 12.8 45 12.9 48.6 14 52.2 15.6 55.2 17.5 57.8 19 59.8 22.5 58.5 23.7 56.6 24.7 56.3 26.2 54.5 24.2 51.6 24.2 51.3 26 50.2 26.3 48.7 28.3 48 30 50 30.1 51.5 27.9 54.5 26.6 57 27 57.4 25.7 61.6 25.1 66.5 25.3 67.5 23.9 69 22.3 70.3 20.9 72.5 21.5 72.8 19 73.5 16 74.8 12.9 76.3 9.9 77.5 8.1 78.2 9 79.8 10.3 80.2 13.3 80.1 15.8 82.3 16.6 85 19.5 87 21 88.2 21.7 90.5 22.5 91.8 22.4 92.3 20.8 94.2 18.6 94.3 16 96.8 17 97.7 15.5 98.6 12 98.3 8.2 100.3 5.8 101.3 3 103.5 1.3 104.2 1.5 103.4 4.5 102.3 6.2 100.5 7.3 99.3 9.3 99.9 12.5 100.7 13.4 102.4 12.2 103.6 10.6 104.8 8.7 106.7 10.4 109.2 11.8 109.2 13.8 108 16.3 106 19 106.7 20.7 108.3 21.6 110.3 20.4 111.9 21.7 114.2 22.4 117 23.5 119.5 25.6 121.8 29 121.9 31.3 120.3 34 119.3 35 122.4 37.2 119 37.4 118 39 121.2 40.8 121.3 38.9 124.3 39.9 125.2 37.8 126.5 36.6 126.4 34.5 129.2 35.3 129.3 37.2 127.5 39.6 129.7 41.2 131 42.6 133.2 42.8 135.5 44.2 138.5 46.9 140.5 48.7 140.5 50.5 141.2 53 137.5 54 135.3 54.8 139 57.2 143 59.3 149 59.6 154.5 59.5 156.8 61.7 160.3 61.8 164 62.5 163.3 61.6 161.9 60.3 159.8 58.8 157 57.8 155.6 55 156.7 51 158.4 53 162 54.8 162 56 163.3 57.8 166 60 170.3 60 174 61.8 179.4 62.4 179 64.5 182 65.4 186.8 64.4 190.3 66 188 67 181.5 68.9 176 69.8 170.5 69.9 165 69.6 161 69.5 159 70.9 152.5 71 140 72.5 139.5 71.5 131 70.9 129.5 71.2 127 73.3 123.5 73.3 118.5 73.1 113.5 73.7 109.5 74 113 75.7 107 76.5 104.3 77.7 100 76.5 93 76 87 75 81 73.6 80.5 72.2 77.5 72.3 74.8 72.8 73 71.2 73.6 68.4 71.6 66.6 71.6 68.6 72.6 72.8 69 73 66.8 71 67 69.4 64.5 69.2 60.5 69.8 57 68.6 54 68.3 48 67.7 46 66.8 46.3 68.2 43.4 68.6 44 66.2 40 65.2 40.3 64.6 37 64 34.8 64.5 32.6 67 35 66.5 41.1 66.8 40.5 67.8 36 69.2 31 69.8 28 71.1 25.7 71.1 21 70 15 68.3 13 66.2 11.5 64.9 5.2 62 5 60 5.7 58.9 7.1 58 10.5 59.3 11.3 58.8 12.4 56.3 12.9 55.5 14.2 55.4 15.9 56.2 16.7 57.9 18.9 60 17.2 61 17.7 62.8 21.4 64.5 22.2 65.7 25.2 65 21.4 62.8 21.4 60.9 23 59.9 28.5 60.5 30 59.9 28 59.5 23.5 59.2 24.4 58.3 24.3 57.2 22.5 57.7 21 56.8 21 55.2 19.7 54.5 18.6 54.7 14.2 53.9 11 54.1 10.3 56.7 10.6 57.7 8.1 56.8 8.5 55 8.7 53.9 7 53.4 4.8 52.9 3.6 51.4 1.6 50.7 .2 49.6 -1.6 48.7 -4.7 48.5 -4.3 47.9 -2.2 47.2 -1.2 45.6 -1.5 43.5 -4 43.5 -8 43.7 -9.2 43 -8.8 41 -9.4 38.7 -8.9 37.1 -7.4 37.1 -6.3 36.7",
  northAmerica: "-168 65.6 -163.5 66.5 -166.5 68.3 -161 70.3 -156.5 71.3 -148 70.4 -141 69.7 -135.5 69 -128 70.3 -115 68.5 -108.5 68 -101.5 67.8 -96 68.2 -95.5 71.9 -92 71 -91.5 69.5 -88 68.8 -85 69.5 -82 69.7 -81.3 68.7 -82 66.6 -86.5 66.3 -87.5 64.6 -93.5 62 -94.8 59 -92.5 57 -88 56.6 -82.4 55.1 -82.3 52.9 -80 51.3 -79 51.6 -79.5 54.5 -76.6 57 -78.3 59 -77.5 60.7 -78 62.4 -73.5 62.3 -70 61 -69.4 58.9 -66.5 58.8 -64.7 60.3 -62.2 57.9 -60.2 55.4 -57 53.7 -55.8 52.2 -60 50.2 -66.5 50.2 -69 48.5 -65 49.2 -65 47.5 -64.5 46.2 -61.5 45.8 -60 46.6 -60.4 45.9 -63.5 44.6 -66 43.6 -66 44.5 -64.8 45.4 -67 44.8 -70 43.8 -70.7 42.5 -70 41.8 -71.5 41.4 -74 40.7 -74.4 39.4 -75.9 36.6 -75.6 35.2 -78 33.9 -81 32 -81.3 30 -80.1 27 -80.4 25.3 -81.7 25.9 -82.8 27.8 -84 30 -86 30.4 -89.2 30.3 -89.3 29.2 -91.5 29.5 -94.6 29.4 -97 28 -97.4 25.9 -97.8 22.5 -96 19.2 -94.5 18.2 -92 18.6 -90.6 19.8 -90.3 21.1 -87 21.5 -87.6 19 -88.9 15.9 -85.5 15.9 -83.2 15 -83.7 12.5 -83.5 10.8 -82 9 -79.6 9.5 -77.4 8.6 -78 7.5 -79.5 8.9 -80.4 7.3 -83 8.3 -85.7 10 -87.6 12.9 -91.5 14 -94.5 16.2 -97 15.9 -101.5 17.6 -105.5 20 -106 22.5 -109.4 25.7 -112.2 29 -113.1 31.2 -114.8 31.7 -112.8 28.3 -110.7 24.3 -109.5 23 -112.2 24.7 -114.9 27.8 -115.8 30.3 -117.2 32.7 -120.5 34.5 -121.9 36.6 -123.8 39.5 -124.2 42 -124 46.2 -124.7 48.4 -122.6 48 -123 49.2 -127.5 51 -130.3 54.7 -134 58 -137.5 58.9 -140 59.7 -146 60.8 -149 60 -151.7 59.2 -151 61 -154 59.3 -158 56.7 -163 54.8 -160.5 56 -157.5 58.6 -162 58.7 -162 60 -166 61.6 -164.5 63 -161 63.6 -161 64.5 -166 64.5",
  southAmerica: "-77.4 8.6 -75.5 10.7 -73 11.3 -71.6 12.4 -71.3 11 -70 12 -68.3 10.9 -65 10.1 -62 10.7 -60.8 8.6 -57.5 6.3 -54 5.8 -51.7 4.2 -50 1.8 -48.5 -.8 -44.5 -2.6 -40 -2.9 -37.3 -4.7 -35.2 -6 -34.9 -8.3 -37 -11 -39 -13.2 -39.1 -17.7 -41 -22 -44.6 -23.2 -48.5 -26 -48.7 -28.5 -52.2 -32.2 -54.9 -34.9 -58.3 -34 -57 -36.4 -57.7 -38.2 -62.2 -38.9 -62.4 -40.9 -65 -41 -63.8 -42.6 -65.5 -45 -67.5 -46.2 -65.8 -47.7 -69 -50.7 -68.5 -52.4 -65.2 -54.7 -68.5 -55.6 -72 -54 -75 -51 -75.6 -47 -73.5 -43 -73.7 -39.5 -73 -36.8 -71.5 -32.5 -71.4 -29.8 -70.5 -25 -70.1 -20 -71.5 -17.3 -76.2 -14 -78.5 -9.5 -81.2 -6 -80.3 -3.4 -81 -2 -80 .6 -78.8 1.5 -77.3 4 -77.9 7.2",
  greenland: "-43.5 59.9 -48 61 -51.5 64 -53.6 67 -51 69.5 -54.5 71 -58 74.5 -65 76.1 -71 77.2 -68 79 -65 80.3 -60.5 82 -50 82.4 -40 83.2 -30 83.6 -21 82.5 -13 81.4 -18 80 -19.5 77 -20 74.5 -22.5 72 -24 70 -32.5 68.2 -38 65.6 -41 63 -42.5 61",
  antarctica: "-180 -78.4 -165 -78.3 -150 -77 -135 -74.5 -115 -74 -100 -72.5 -85 -73 -75 -72 -68 -67.5 -58 -63.4 -61 -66 -62 -72 -62 -75 -50 -78 -35 -78 -26 -75.5 -12 -71.5 0 -70 20 -70 33 -68.8 50 -66.5 60 -67.3 70 -69.5 78 -68.8 90 -66.5 110 -66.3 130 -66 145 -67 160 -70 170 -72 165 -77 180 -78.4 180 -90 -180 -90",
  australia: "113.5 -22 114.2 -26.3 115.7 -31.8 115.1 -34.3 118 -35 123.5 -33.9 129 -31.6 131.5 -31.5 135.5 -34.8 137.8 -32.8 138.2 -35.6 140.5 -38 143.5 -38.8 146.4 -39 150 -37.4 151.3 -33.6 153.2 -30 153.4 -27 150.8 -23.3 148.5 -20.1 146.2 -18.9 145.4 -15 143.6 -14.2 142.5 -10.8 141.6 -13 140.8 -17.4 139.2 -17.4 135.5 -15 136.8 -12.2 132.7 -11.4 130.8 -12.4 129.4 -14.9 126 -14 122.3 -17.2 121.5 -19 117.5 -20.6",
  northIslands: "-5.7 50.1 -3.5 50.3 1.3 51.2 1.7 52.7 .2 53 -.1 54 -1.6 55.3 -3 56 -2 57.6 -4 57.7 -3.1 58.6 -5 58.6 -5.8 57.2 -5.5 55.5 -4.8 54.7 -3 54 -3.2 53.3 -4.5 53 -4.3 52.2 -5.1 51.8 -3 51.5 -4.3 51.1|-6.3 52.2 -9.8 51.5 -10 53.5 -8.5 54.3 -8 55.2 -6 55 -5.6 54.3 -6.1 53.3|-22.5 63.9 -18.8 63.4 -14.5 64.5 -15 66.1 -18 66.1 -22.5 66.4 -24 65.5 -22 64.7|11 79.5 18 80.2 27 80 21 78.3 17 76.6 14 77.5|51.5 71.7 55 73.5 58 75.5 68.5 76.9 61 75.3 56.5 73 57.5 70.7 54 70.8|95 79 97 81 105 79 100 78|138 75 146 75.5 150 75 141 73.5|12.5 38 15.5 38.2 15.1 36.7|8.3 39 9.5 39.1 9.5 42.9 8.6 42.3 8.3 40.8|23.6 35.5 26.2 35.2 24.8 34.9|32.4 34.9 34.5 35.6 33.5 34.7",
  arcticIslands: "-64.5 63.2 -66 62 -72 64 -78 64.5 -73 67.5 -73 68.3 -79 70 -89 70.3 -90 73.6 -81 73.7 -77 72.7 -68 70.2 -62 67 -65 65.5 -68 63.8|-117 69 -105 69 -101.5 70 -105 73 -114.5 73.3 -118 71|-125 72 -121 71.4 -117 75 -124.5 74.3|-77 76.5 -89.5 76.4 -88 78.2 -95 79 -91 81.5 -82 83 -66 82.9 -62 82.4 -70 80.5 -75 78.4|-80 74.6 -91.8 74.7 -92 76.4 -81 75.7|-59.3 47.6 -55.5 47 -53 46.7 -53 48.5 -55.6 51.5 -57 51 -58.5 49",
  southIslands: "-84.9 21.9 -82 23.1 -77.5 21.9 -74.2 20.2 -77.5 19.9 -78.3 20.9 -82 22.4|-74.4 18.4 -72.8 19.9 -70 19.7 -68.5 18.5 -71.5 17.9|49.3 -12 50.4 -15.5 47.2 -25 45.2 -25.5 43.5 -22.5 44.4 -19.8 44.3 -16.2 47.5 -14.8|80 9.7 81.8 7.5 80.6 6 79.8 7.8|95.3 5.6 97.5 5.2 100.4 2.2 103.5 -1 106 -3.2 105.8 -5.8 104.5 -5.8 102.2 -4 100.3 -1 98.6 1.8|105.2 -6.7 106.8 -6 110.8 -6.4 114.5 -7.8 114.3 -8.7 108.5 -7.8|109 1.5 111.3 2.4 113 3.2 116.8 6.9 119.2 5.2 117.8 3.7 118.9 1 117.5 0 116.5 -2.5 116 -4 114.5 -4 111.8 -3.4 110 -1.5|119.4 -5.5 120.4 -5.5 120.8 -3 122.5 -4.8 122.3 -3.2 121.4 -1.9 123.3 -.9 120.1 -.9 120.1 .5 123.5 .3 125 1.5 120.9 1.3 119.7 0 118.9 -2.8|131 -.8 134.1 -.8 135 -3.3 137.8 -1.5 141 -2.6 144.5 -3.9 147.7 -6 147.2 -7 150.7 -10.5 147.1 -9.4 144.5 -7.6 142.6 -9.3 139 -8.1 138 -5.5 135 -4.5 132.9 -4 132 -2.8|120.6 18.5 122.2 18.4 121.6 15.8 124 12.7 121 13.7 120 16|122 7 123.5 8.6 125.5 9.8 126.5 7.5 125.5 5.7 124 6.8|122 11.8 125 12.4 125 10.3 123 9.2|131 34.2 133 35.5 136 35.8 137.3 37.5 139.5 38.5 140 41.2 141.4 41.4 142 39.5 140.8 36.8 140.3 35.2 137 34.6 135.7 33.5 135 34.6 132.2 33.9|130 33.5 131.7 33.7 134.5 34.2 134.2 33.3 131.8 32.8 131 31.2 130.2 31.3 129.7 33|140 41.5 140.4 43.3 141.7 45.4 143.5 44.2 145.5 43.3 143.3 42|142 46 142 53.5 143 54.3 143.4 52 144.5 49 143 49 143.4 46.8|121 25.1 122 25 120.8 22 120.1 23.2|108.7 19.2 110.5 20.1 111 19.6 109.5 18.2|144.7 -40.7 148.3 -40.9 147.9 -43.3 146 -43.5|173 -34.5 175.5 -36.6 178.5 -37.7 177 -39.5 175.3 -41.6 173.8 -39.3 174.8 -37.8|172.7 -40.5 174.3 -41.8 171.2 -44.2 170.5 -46 168.4 -46.6 166.5 -45.9 171.2 -42.4",
  lakes: "28.6 41.3 27.7 42.5 28.7 44 30.7 46.4 32.5 46.1 33.4 44.6 35.4 45 36.6 45.4 38.2 47 39 47.2 37.5 45.3 39 44 41.5 42.3 41.3 41.3 36.5 41.3 35 42 31.5 41.3|47.6 45.5 49 46.4 52.8 46.8 53 45.2 51 44.6 50.3 44.5 52.8 42 53 40 53.8 37 51 36.8 49 37.5 49.3 40.3 47.6 42.8|-92 46.8 -88.5 48.6 -84.8 47 -87.5 46.5|-87.7 42 -88 44.5 -85.2 45.8 -86.3 43.5 -87 41.7|-84 46 -81 45.9 -80.2 44.6 -82.3 43.1 -83.5 44|-83 41.7 -79 42.9 -81 41.8|-79.5 43.5 -76.3 44 -76.5 43.3",
};
const HUE = { africa: "straw", asia: "meadow", northAmerica: "corn", southAmerica: "moss", greenland: "paper", antarctica: "paper", australia: "clay", northIslands: "meadow", arcticIslands: "corn", southIslands: "moss", lakes: "sea" };
/** Coastlines by name: each a list of closed outlines of [longitude, latitude]. */
export const LAND = Object.fromEntries(Object.entries(COAST).map(([k, s]) => [k, s.split("|").map((r) => { const n = r.trim().split(/\s+/).map(Number), p = range(n.length / 2, (i) => [n[2 * i], n[2 * i + 1]]); return k === "antarctica" ? p : through(p, 3, true); })]));
const slice = (poly, axis, at, keep) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], ia = (a[axis] - at) * keep >= 0, ib = (b[axis] - at) * keep >= 0; if (ia) out.push(a); if (ia !== ib) { const q = P(a, b, (at - a[axis]) / (b[axis] - a[axis])); q[axis] = at; out.push(q); } } return out; };
const dense = (poly, step = 3) => poly.flatMap((a, i) => { const b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / step)); return range(n, (k) => P(a, b, k / n)); });
const CW = 15, TILES = lazy(() => { // the Earth in 15 degree tiles, each with the land inside it
  const t = range(24 * 12, (n) => { const x = (n % 24) * CW - 180, y = Math.floor(n / 24) * CW - 90; return { x, y, gore: Math.floor((n % 24) / 2), sea: dense([[x, y], [x + CW, y], [x + CW, y + CW], [x, y + CW]], 3.75), land: [], coast: [], seam: [] }; });
  const within = (r, [x, y]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  for (const [name, rings] of Object.entries(LAND)) for (const ring of rings) for (const off of ring.some((q) => q[0] > 180) ? [0, -360] : [0]) {
    const r = dense(ring.map(([x, y]) => [x + off, y]));
    for (let i = 0; i < 24; i++) { const x = i * CW - 180, col = slice(slice(r, 0, x, 1), 0, x + CW, -1); if (col.length < 3) continue; for (let j = 0; j < 12; j++) {
      const y = j * CW - 90, p = slice(slice(col, 1, y, 1), 1, y + CW, -1), T = t[j * 24 + i]; if (p.length < 3) continue; const q = dense(p); T.land.push({ name, p: q });
      q.forEach((a, k) => { const b = q[(k + 1) % q.length], m = P(a, b, 0.5); for (const [ax, v, sd] of [[0, x, -1], [0, x + CW, 1], [1, y, -1], [1, y + CW, 1]]) if (Math.abs(a[ax] - v) < 1e-6 && Math.abs(b[ax] - v) < 1e-6) { const o = [...m], n = [...m]; o[ax] += sd * 0.02; n[ax] -= sd * 0.02; if (within(r, o) && within(r, n)) T.seam.push({ name, p: [a, b] }); } });
    } }
    let cur = null, home = null; // the coast itself, cut where it crosses from tile to tile
    r.forEach((a, k) => { const b = r[(k + 1) % r.length]; if ((a[1] < -89.9 && b[1] < -89.9) || (Math.abs(a[0]) > 179.9 && Math.abs(b[0]) > 179.9 && name === "antarctica")) { cur = null; return; }
      const ts = [0, 1]; for (const ax of [0, 1]) for (let v = Math.ceil(Math.min(a[ax], b[ax]) / CW) * CW; v < Math.max(a[ax], b[ax]); v += CW) { const f = (v - a[ax]) / (b[ax] - a[ax]); if (f > 0 && f < 1) ts.push(f); }
      ts.sort((m, n) => m - n); for (let n = 1; n < ts.length; n++) { const m = P(a, b, (ts[n - 1] + ts[n]) / 2), i = Math.floor((m[0] + 180) / CW), j = Math.floor((m[1] + 90) / CW), T = i >= 0 && i < 24 ? t[j * 24 + i] : null; if (!T) { cur = null; continue; } if (!cur || home !== T) { T.coast.push({ name, p: (cur = [P(a, b, ts[n - 1])]) }); home = T; } cur.push(P(a, b, ts[n])); } });
  }
  return t;
});
const wrapTo = (d) => mod(d + 180, 360) - 180, MAXLAT = 84, mercY = (f) => Math.log(Math.tan(Math.PI / 4 + clamp(f, -rad(MAXLAT), rad(MAXLAT)) / 2));
/** Flat projections: (longitude, latitude) in radians to [x, y north] in globe radii. */
export const PROJECT = {
  mercator: (l, f) => [l, mercY(f)], plain: (l, f) => [l, f], sinusoidal: (l, f) => [l * Math.cos(f), f], peters: (l, f) => [l * Math.SQRT1_2, Math.sin(f) * Math.SQRT2],
  mollweide: (l, f) => { let t = f; for (let i = 0; i < 12; i++) { const c = 2 + 2 * Math.cos(2 * t); if (c < 1e-6) break; t -= (2 * t + Math.sin(2 * t) - Math.PI * Math.sin(f)) / c; } return [((2 * Math.SQRT2) / Math.PI) * l * Math.cos(t), Math.SQRT2 * Math.sin(t)]; },
  equalEarth: (l, f) => { const t = Math.asin((Math.sqrt(3) / 2) * Math.sin(f)), t2 = t * t, t6 = t2 ** 3; return [(2 * Math.sqrt(3) * l * Math.cos(t)) / (3 * (9 * 0.003796 * t6 * t2 + 7 * 0.000893 * t6 + 3 * -0.081106 * t2 + 1.340264)), t * (1.340264 - 0.081106 * t2 + t6 * (0.000893 + 0.003796 * t2))]; },
};
/** A place as a direction from the middle of the Earth, [x, y, z], and back again. */
export const vec = ([l, f]) => { const a = rad(l), b = rad(f); return [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]; };
export const place = ([x, y, z]) => [deg(Math.atan2(x, z)), deg(Math.asin(clamp(y, -1, 1)))];
/** Angle between two places seen from the middle of the Earth, in degrees. One degree is 111.2 km. */
export const apart = (a, b) => { const p = vec(a), q = vec(b); return deg(Math.acos(clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1))); };
/** The shortest way over the globe from a to b, as n + 1 places. */
export const greatCircle = (a, b, n = 160) => { const p = vec(a), q = vec(b), w = rad(apart(a, b)), s = Math.sin(w) || 1; return range(n + 1, (i) => { const t = i / n, u = Math.sin((1 - t) * w) / s, v = Math.sin(t * w) / s; return place(p.map((c, k) => c * u + q[k] * v)); }); };
/** The place reached by leaving `a` on a compass bearing and going straight for `d` degrees. */
export const reach = ([l, f], bearing, d) => { const b = rad(bearing), D = rad(d), F = rad(f), f2 = Math.asin(Math.sin(F) * Math.cos(D) + Math.cos(F) * Math.sin(D) * Math.cos(b)); return [wrapTo(l + deg(Math.atan2(Math.sin(b) * Math.sin(D) * Math.cos(F), Math.cos(D) - Math.sin(F) * Math.sin(f2)))), deg(f2)]; };
/** Every place that is d degrees away from c: a ring on the globe. o: { from: bearing where it starts, share: 0-1 of the ring that is drawn } */
export const ringAround = (c, d, o = {}) => { const { from = 0, share = 1 } = o, n = Math.max(1, Math.ceil(180 * share)); return range(n + 1, (i) => reach(c, from + (i / n) * 360 * share, d)); };
/** Compass bearing at a of the shortest way to b. */
export const bearing = (a, b) => { const d = rad(b[0] - a[0]), f = rad(a[1]), h = rad(b[1]); return mod(deg(Math.atan2(Math.sin(d) * Math.cos(h), Math.cos(f) * Math.sin(h) - Math.sin(f) * Math.cos(h) * Math.cos(d))), 360); };

/** Where things on the Earth land on the page. o: { at: [x, y] middle, r: radius, lon, lat: the place that faces you, roll: degrees the page view is turned clockwise,
 *  peel: 0 a globe, 1 twelve flat pointed strips. stretch: (after peel is 1) 0 strips, 1 the Mercator map. project: a PROJECT function draws that flat map instead. For strips and flat maps keep lon a multiple of 30 }
 *  Gives E.p(place) => page point, E.front(place) => is it facing you, E.runs(places) => the visible pieces of a line. */
export function earth(o = {}) {
  const { at = [0, 0], r = 200, lon = 0, lat = 0, peel = 0, stretch = 0, roll = 0, project } = o, cr = Math.cos(rad(roll)), sr = Math.sin(rad(roll)), c = 1 - peel, T = rad(lat * c), ct = Math.cos(T), st = Math.sin(T);
  const bend = (a) => (c > 1e-4 ? Math.sin(a * c) / c : a), dip = (a) => (c > 1e-4 ? (1 - Math.cos(a * c)) / c : 0), goreOf = (l) => mod(Math.floor((wrapTo(l) + 180) / 30), 12), relOf = (k) => wrapTo(k * 30 - 165 - lon);
  const solid = ([l, f], k = goreOf(l)) => {
    if (project) { const q = project(rad(k == null ? wrapTo(l - lon) : relOf(k) + wrapTo(l - (k * 30 - 165))), rad(f)); return [q[0], q[1], 1]; }
    const L = rad(relOf(k)), d = rad(wrapTo(l - (k * 30 - 165))), F = rad(f), q = Math.cos(F), A = L * c, sa = Math.sin(A), ca = Math.cos(A);
    const side = bend(d) * q + d * (1 - q) * stretch, y = lerp(bend(F), stretch ? mercY(F) : 0, stretch), inn = dip(F) + dip(d) * q, x = bend(L) + side * ca - inn * sa, z = 1 - dip(L) - inn * ca - side * sa;
    return [x, y * ct - z * st, y * st + z * ct];
  };
  const p = (q, k) => { const v = solid(q, k), x = r * v[0], y = -r * v[1]; return [at[0] + x * cr - y * sr, at[1] + x * sr + y * cr]; };
  const front = (q, k) => { if (project || peel >= 1) return true; if (peel <= 0) return solid(q, k)[2] > 0; const a = solid(q, k), b = solid([q[0] + 0.01, q[1]], k ?? goreOf(q[0])), e = solid([q[0], q[1] + 0.01], k ?? goreOf(q[0])); return (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) > 0; };
  const whole = peel <= 0 || !!project || stretch > 0.995, runs = (pts, all = false) => { // [{ gore, pts }], broken at the horizon and where strips part
    const out = []; let cur = null, last = null;
    const put = (q, k) => { if (!all && !front(q, k)) { cur = null; return; } const v = p(q, k); if (cur && whole && dist(cur.pts.at(-1), v) < r * 1e-3) { cur.gore = k; return; } if (!cur || cur.gore !== k) out.push((cur = { gore: k, pts: [] })); cur.pts.push(v); };
    for (const q of pts) { const k = goreOf(q[0]); if (last && k !== last.k) { const d = wrapTo(q[0] - last.q[0]), edge = d > 0 ? k * 30 - 180 : last.k * 30 - 180, t = clamp(wrapTo(edge - last.q[0]) / (d || 1)), m = [edge, lerp(last.q[1], q[1], t)]; put(m, last.k); put(m, k); } put(q, k); last = { q, k }; }
    return out.filter((s) => s.pts.length > 1);
  };
  return { ...o, at, r, lon, lat, peel, stretch, whole, p, front, runs, solid, relOf, goreOf };
}
const landTint = (look, name) => ({ corn: mix(look.straw, look.meadow, 0.5), moss: mix(look.meadow, look.pine, 0.42), clay: mix(look.straw, look.wood, 0.36), paper: shade(look.paper, 0.2) })[HUE[name]] ?? look[HUE[name]];
/** Draws the Earth that earth() describes: globe, strips or flat map. o: { grid: 0-1, lines: [{ pts: places, draw(g, page points) }] painted on the surface,
 *  tint: (name) => color for a piece of land, cut: { from, to } takes away the northern slice between two longitudes so the angles inside show, shadow: 1 } */
export function drawEarth(g, look, E, o = {}) {
  const { grid = 1, lines = [], cut, shadow = 1, light = 1 } = o, tint = o.tint ?? ((n) => landTint(look, n)), { r, at, peel } = E, ball = peel <= 0 && !E.project, sea = look.sea, w = r * 0.0045, [v0, u0, v1, u1] = g.env.view;
  if (shadow && peel < 0.5 && !E.project) g.shadow([at[0] + r * 0.12, at[1] + r * 1.08], r * 1.05, r * 0.16, 0.42 * shadow * (1 - peel * 2));
  if (ball) g.circle(at, r, { fill: sea });
  const gores = range(12, (k) => ({ k, z: E.project || peel >= 1 ? 0 : E.solid([k * 30 - 165, 0], k)[2] })).sort((a, b) => a.z - b.z), runs = lines.map((l) => ({ ...l, runs: E.runs(l.pts) })), a0 = cut && Math.min(cut.from, cut.to), a1 = cut && Math.max(cut.from, cut.to);
  const parts = (t, poly) => { if (!cut || t.y < 0 || t.x + CW <= a0 || t.x >= a1) return [poly]; return [slice(poly, 0, a0, -1), slice(poly, 0, a1, 1)].filter((q) => q.length > 2); };
  const chop = (t, pts) => { if (!cut || t.y < 0 || t.x + CW <= a0 || t.x >= a1) return [pts]; const out = []; let cur = null; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], ts = [0, ...[a0, a1].map((v) => (v - a[0]) / (b[0] - a[0] || 1e-9)).filter((f) => f > 0 && f < 1).sort((m, n) => m - n), 1]; for (let n = 1; n < ts.length; n++) { const m = P(a, b, (ts[n - 1] + ts[n]) / 2)[0]; if (m > a0 && m < a1) { cur = null; continue; } if (!cur) out.push((cur = [P(a, b, ts[n - 1])])); cur.push(P(a, b, ts[n])); } } return out; };
  const page = (poly, k) => poly.map((q) => E.p(q, k)), whole = E.whole, flat = whole || peel >= 1;
  const tone = flat ? () => 0 : (t) => { const n = E.solid([t.x + CW / 2, t.y + CW / 2], t.gore), m = E.solid([t.x + CW / 2 + 1, t.y + CW / 2], t.gore); return clamp((m[2] - n[2]) * 14, -0.26, 0.16) * Math.min(1, peel * 8, (1 - peel) * 3); };
  const layer = (tiles, ks) => {
    const faces = tiles.map((t) => { const mid = [t.x + CW / 2, t.y + CW / 2], q = E.p(mid, t.gore); return { t, f: E.front(mid, t.gore), on: ball || (q[0] > v0 - r * 0.4 && q[0] < v1 + r * 0.4 && q[1] > u0 - r * 0.8 && q[1] < u1 + r * 0.8) }; }).filter((x) => x.on);
    if (!ball) for (const { t, f } of faces) if (!f) { const c = shade(look.paper, -0.2); g.poly(page(t.sea, t.gore), { fill: c, stroke: c, width: 0.8 }); }
    const near = faces.filter((x) => x.f), dry = (l) => l.name !== "lakes", lines = (t, list) => list.flatMap((l) => chop(t, l.p).map((q) => ({ name: l.name, q: page(q, t.gore) })));
    const shown = near.map(({ t }) => ({ k: tone(t), sea: parts(t, t.sea).map((q) => page(q, t.gore)), land: t.land.flatMap((l) => parts(t, l.p).map((q) => ({ name: l.name, q: page(q, t.gore) }))), coast: lines(t, t.coast), seam: lines(t, t.seam) }));
    const shore = shown.flatMap((s) => s.coast.filter(dry).map((l) => l.q));
    for (const s of shown) { const c = shade(sea, s.k); for (const q of s.sea) g.poly(q, { fill: c, stroke: c, width: 0.8 }); }
    if (shore.length) g.line(shore, { stroke: shade(sea, 0.32), thick: w * 5, width: 1 }).line(shore, { stroke: look.edge, width: 2.4 });
    for (const s of shown) { for (const l of s.land.filter(dry)) g.poly(l.q, { fill: shade(tint(l.name), s.k) }); for (const l of s.seam.filter(dry)) g.line(l.q, { stroke: shade(tint(l.name), s.k), width: 1, cap: "butt" }); }
    for (const s of shown) { for (const l of s.land) if (!dry(l)) g.poly(l.q, { fill: shade(sea, s.k), stroke: shade(sea, s.k), width: 0.8 }); for (const l of s.coast) if (!dry(l)) g.line(l.q, { stroke: look.edge, width: 0.9 }); }
    if (grid > 0) g.line(near.filter(({ t }) => !(cut && t.y >= 0 && t.x + CW > a0 && t.x < a1)).flatMap(({ t }) => [range(5, (i) => E.p([t.x, t.y + (i * CW) / 4], t.gore)), range(5, (i) => E.p([t.x + (i * CW) / 4, t.y], t.gore))]), { stroke: look.paper, width: 0.8, alpha: 0.34 * grid, cap: "butt" });
    for (const l of runs) for (const s of l.runs) if (ks.includes(s.gore)) l.draw(g, s.pts);
  };
  const paint = () => {
    if (whole) return layer(TILES(), range(12));
    for (const { k } of gores) { const a = (1 - (E.stretch ?? 0)) ** 2, rim = [-1, 1].map((sd) => range(49, (i) => E.p([k * 30 - 165 + sd * 14.9999, -90 + i * 3.75], k))); g.with({ clip: [[...rim[0], ...[...rim[1]].reverse()]] }, () => layer(TILES().filter((t) => t.gore === k), [k])); g.line(rim, { stroke: look.edge, width: 1.2, alpha: a * (o.cuts ? 1 : clamp(peel * 14)) }); } // the cuts come with the peel, unless the page has drawn them before
  };
  const glow = (k) => { const hl = [at[0] - r * 0.4, at[1] - r * 0.45]; g.circle(at, r, { fill: g.radial(at, r * 1.02, [[0, alpha(shade(look.paper, 0.6), 0.3 * k)], [0.3, alpha(shade(look.paper, 0.6), 0.08 * k)], [0.55, alpha(look.shadow, 0)], [0.86, alpha(look.shadow, 0.26 * k)], [1, alpha(look.shadow, 0.46 * k)]], hl) }); };
  if (!ball) { paint(); if (light && !E.project && peel < 0.14) glow(light * (1 - peel / 0.14)); const e = E.project ? 1 : (E.stretch ?? 0) ** 3, side = (sd) => range(61, (i) => E.p([E.lon + sd * 179.9999, -90 + i * 3])); return e > 0.01 ? g.poly([...side(-1), ...side(1).reverse()], { stroke: look.edge, width: 1.2, alpha: e }) : g; }
  g.with({ clip: range(120, (i) => polar(r, (i / 120) * TAU, at)) }, paint);
  if (cut && a1 - a0 > 0.5) inside(g, look, E, cut);
  if (light) glow(light);
  return g.circle(at, r, { stroke: look.edge, width: 1.4 });
}
/** The hollow left by cut: the floor is the equator, the walls are the two meridians. */
function inside(g, look, E, { from, to }) {
  const sect = (l) => [[...range(31, (i) => E.p([l, i * 3])), E.at], l], c = shade(look.paper, -0.03), n = Math.max(2, Math.round(Math.abs(to - from) / 3)), rim = range(n + 1, (i) => [lerp(from, to, i / n), 0]), floor = [...rim.map((q) => E.p(q)), E.at];
  const wall = (l, k) => { const [q] = sect(l), inner = range(31, (i) => P(E.at, E.p([l, i * 3]), 0.95)); g.poly(q, { fill: shade(c, k), stroke: look.edge, width: 1.2 }).poly([...range(31, (i) => E.p([l, i * 3])), ...inner.reverse()], { fill: look.sea, stroke: look.edge, width: 0.8 }); };
  const view = (l) => Math.cos(rad(wrapTo(l - E.lon))); g.poly(floor, { fill: shade(c, 0.12), stroke: look.edge, width: 1.2 }).poly([...rim.map((q) => E.p(q)), ...rim.map((q) => P(E.at, E.p(q), 0.95)).reverse()], { fill: look.sea, stroke: look.edge, width: 0.8 });
  for (const [l, k] of [[from, -0.12], [to, -0.05]].sort((a, b) => view(a[0]) - view(b[0]))) wall(l, k);
  g.line(range(Math.floor(Math.abs(to - from) / 10) + 1, (i) => { const q = E.p([from + Math.sign(to - from) * i * 10, 0]); return [P(E.at, q, 0.95), P(E.at, q, i % 3 ? 0.92 : 0.88)]; }).concat([from, to].flatMap((l) => range(9, (i) => { const q = E.p([l, i * 10]); return [P(E.at, q, 0.95), P(E.at, q, i % 3 ? 0.92 : 0.88)]; }))), { stroke: look.edge, width: 1 });
}
