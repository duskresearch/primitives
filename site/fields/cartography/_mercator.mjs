// A piece of the globe from America to Arabia that lifts off, is pulled flat, and is then stretched north until every angle is true again.
// Everything drawn on it (coasts, compass faces, the course) goes through one function, so it bends the way real ground on a real map would.
import { clamp, deg, lerp, part, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { LAND, apart, bearing, reach } from "./parts.mjs";

export const R = 300, HOME = -15, WEST = -85, EAST = 55, SOUTH = -38, NORTH = 84, MAP = [840, 335];
/** Height on the Mercator map for a latitude, in globe radii, and back. */
export const rise = (lat) => Math.asinh(Math.tan(rad(lat))), fall = (y) => deg(Math.atan(Math.sinh(y)));

/** Where a place lands. flat: 0 on the ball, 1 pulled flat with the north lines side by side. raise: 0 to 1, stretched north by the same amount. */
export function piece({ flat = 0, raise = 0, lat = 25, at = [0, 0], map = MAP }) {
  const c = 1 - flat, T = rad(lat) * c, ct = Math.cos(T), st = Math.sin(T), cx = lerp(at[0], map[0], flat), cy = lerp(at[1], map[1], flat);
  const bend = (a) => (c > 1e-4 ? Math.sin(a * c) / c : a), dip = (a) => (c > 1e-4 ? (1 - Math.cos(a * c)) / c : 0);
  return ([l, f]) => { const D = rad(l - HOME), F = rad(f), q = Math.cos(F), x = bend(D) * lerp(q, 1, flat), y = lerp(bend(F), raise ? rise(f) : 0, raise), z = 1 - dip(F) - dip(D) * lerp(q, 0, flat); return [cx + R * x, cy - R * (y * ct - z * st * c)]; };
}

// ---- Coasts, cut to the piece once.
const cut = (poly, axis, at, keep) => { const out = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], ia = (a[axis] - at) * keep >= 0, ib = (b[axis] - at) * keep >= 0; if (ia) out.push(a); if (ia !== ib) { const t = (at - a[axis]) / (b[axis] - a[axis]), q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; q[axis] = at; out.push(q); } }); return out; };
const fine = (poly, step = 3) => poly.flatMap((a, i) => { const b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / step)); return range(n, (k) => [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); });
const COASTS = Object.entries(LAND).filter(([k]) => k !== "antarctica").flatMap(([name, rings]) => rings.map((r) => ({ name, r: cut(cut(cut(cut(r, 0, WEST, 1), 0, EAST, -1), 1, SOUTH, 1), 1, NORTH, -1) }))).filter((q) => q.r.length > 3).map((q) => ({ ...q, r: fine(q.r) }));
const EDGE = [...range(41, (i) => [lerp(WEST, EAST, i / 40), SOUTH]), ...range(41, (i) => [EAST, lerp(SOUTH, NORTH, i / 40)]), ...range(41, (i) => [lerp(EAST, WEST, i / 40), NORTH]), ...range(41, (i) => [WEST, lerp(NORTH, SOUTH, i / 40)])];
export const tintOf = (look, name) => ({ africa: look.straw, asia: look.meadow, northAmerica: mix(look.straw, look.meadow, 0.5), arcticIslands: mix(look.straw, look.meadow, 0.5), southAmerica: mix(look.meadow, look.pine, 0.42), southIslands: mix(look.meadow, look.pine, 0.42), greenland: shade(look.paper, 0.2), northIslands: look.meadow, lakes: look.sea })[name] ?? look.meadow;

/** Where the piece came off, the globe is bare plaster with the lines still scratched into it. */
export function bare(g, look, E) {
  const rim = EDGE.map((q) => E.p(q)), c = shade(look.paper, -0.05), [x, y] = E.at, r = E.r;
  g.poly(rim, { fill: g.radial([x, y], r, [[0, shade(look.paper, 0.35)], [0.55, c], [1, mix(c, look.shadow, 0.42)]], [x - r * 0.36, y - r * 0.4]), stroke: look.edge, width: 1.4 });
  g.with({ clip: rim }, () => g.line([...range(15, (i) => range(25, (j) => E.p([WEST + i * 10, lerp(SOUTH, NORTH, j / 24)]))), ...range(12, (i) => range(21, (j) => E.p([lerp(WEST, EAST, j / 20), -30 + i * 10])))], { stroke: look.wood, width: 0.9, alpha: 0.4 }));
}

/** The piece itself: water, land, lines, and once it is flat a printed margin with a black and white scale. */
export function drawPiece(g, look, p, o = {}) {
  const { frame = 0, lift = 0, alpha: a = 1, on } = o, rim = EDGE.map(p), pen = (w, k = look.edge) => ({ stroke: k, width: w }); if (a < 0.004) return;
  g.with({ alpha: a }, () => {
    const W = 15, [x0, y0] = p([WEST, SOUTH]), [x1, y1] = p([EAST, NORTH]), out = (m) => [x0 - m, y1 - m, x1 - x0 + 2 * m, y0 - y1 + 2 * m];
    if (frame > 0.01) g.with({ alpha: frame }, () => { for (const [d, k] of [[20, 0.08], [12, 0.1], [5, 0.14]]) g.with({ at: [d, d * 1.3] }, () => g.rect(...out(W + 40), { fill: look.shadow, alpha: k })); g.rect(...out(W + 40), { fill: look.paper, ...pen(1.2) }); });
    else if (lift > 0.01) for (const d of [16, 9]) g.with({ at: [d * lift, d * 1.4 * lift] }, () => g.poly(rim, { fill: look.shadow, alpha: 0.12 }));
    g.poly(rim, { fill: look.sea });
    g.with({ clip: rim }, () => {
      const land = COASTS.map((c) => ({ ...c, q: c.r.map(p) })), dry = land.filter((c) => c.name !== "lakes");
      g.line(dry.map((c) => [...c.q, c.q[0]]), { stroke: shade(look.sea, 0.32), thick: 9, alpha: 0.8 });
      for (const c of dry) g.poly(c.q, { fill: tintOf(look, c.name), ...pen(1.3) });
      for (const c of land) if (c.name === "lakes") g.poly(c.q, { fill: look.sea, ...pen(0.9) });
      g.line([...range(15, (i) => range(25, (j) => p([WEST + i * 10, lerp(SOUTH, NORTH, j / 24)]))), ...range(12, (i) => range(21, (j) => p([lerp(WEST, EAST, j / 20), -30 + i * 10])))], { stroke: look.paper, width: 1, alpha: 0.42 });
      on?.();
    });
    g.poly(rim, pen(1.4));
    if (frame > 0.01) g.with({ alpha: frame }, () => {
      const cell = (r, i) => g.rect(...r, { fill: i % 2 ? look.edge : look.paper }), lats = [SOUTH, ...range(12, (i) => -30 + i * 10), NORTH], lons = [WEST, ...range(14, (i) => -80 + i * 10), EAST];
      for (let i = 1; i < lats.length; i++) { const [, a0] = p([0, lats[i - 1]]), [, b0] = p([0, lats[i]]); for (const x of [x0 - W, x1]) cell([x, b0, W, a0 - b0], i); }
      for (let i = 1; i < lons.length; i++) { const [u] = p([lons[i - 1], 0]), [v] = p([lons[i], 0]); for (const y of [y1 - W, y0]) cell([u, y, v - u, W], i); }
      g.rect(...out(0), pen(1)).rect(...out(W), pen(1.2));
      for (const f of range(12, (i) => -30 + i * 10)) for (const [x, q] of [[x0 - W - 20, -1], [x1 + W + 20, 1]]) g.type(String(Math.abs(f)), [x, p([0, f])[1] + (f === 80 ? 2 : 0)], 19, { fill: look.edge, weight: 600 });
    });
  });
}

// ---- A course: the same angle from north all the way. On the map it is a straight line, so that is how it is worked out.
export const START = [-48.5, -0.8], ICELAND = [-18.8, 63.4];
export const VOYAGE = deg(Math.atan(rad(ICELAND[0] - START[0]) / (rise(ICELAND[1]) - rise(START[1]))));
export const course = (angle, y) => [START[0] + deg(Math.tan(rad(angle)) * (y - rise(START[1]))), fall(y)];
/** Points along it from one map height to another. */
export const track = (angle, y0, y1) => { const n = Math.max(40, Math.ceil(Math.abs(deg(Math.tan(rad(angle)) * (y1 - y0))) / 3)); return range(n + 1, (i) => course(angle, lerp(y0, y1, i / n))); };

/** A compass face lying on the ground at a place. Eight points, a red needle on the course, and the angle from north in straw. */
export function face(g, look, p, place, size, angle, o = {}) {
  const { alpha: a = 1, sight = () => true, wedge = 1 } = o; if (a < 0.01 || !sight(place)) return;
  const at = (b, k) => p(k ? reach(place, b, size * k) : place), ring = (k) => range(48, (i) => at(i * 7.5, k)), pen = (w) => ({ stroke: look.edge, width: w });
  g.with({ alpha: a }, () => {
    g.poly(ring(1), { fill: look.paper, ...pen(1.5) }).poly(ring(0.86), pen(0.8));
    if (wedge) { const n = 14, turn = range(n + 1, (i) => at((angle * i) / n, 0.8)); g.poly([at(0, 0), ...turn], { fill: look.straw }); }
    for (const [odd, r, w] of [[1, 0.52, 0.17], [0, 0.82, 0.2]]) for (let k = odd; k < 8; k += 2) { const b = k * 45, tip = at(b, k === 0 ? 0.84 : r); g.poly([at(0, 0), at(b - 45, w), tip], { fill: look.paper, ...pen(0.9) }).poly([at(0, 0), at(b + 45, w), tip], { fill: k === 0 ? look.brass : look.slate, ...pen(0.9) }); }
    g.line([at(0, 0), at(angle, 1)], { stroke: look.edge, width: 5.6 }).line([at(0, 0), at(angle, 1)], { stroke: look.route, width: 3.4 }).dot(at(0, 0), 3.4, look.brass, pen(1));
  });
}

export const HEART = [-41.5, 72.3]; // the middle of Greenland
// ---- Greenland at its real size. 14 of them cover Africa, placed so they hardly overlap.
const GREEN = LAND.greenland[0].filter((_, i) => i % 2 === 0), SPOKES = GREEN.map((q) => [bearing(HEART, q), apart(HEART, q)]);
const SPOTS = [[17.3, 10, 296], [-7.8, 19.1, 227], [25.3, 27.3, 133], [15, 21.2, 284], [-15.7, 30.9, 287], [17.7, -18.6, 351], [32.9, -12.8, 272], [-2.9, 10.1, 46], [34.4, -3.5, 286], [41.4, 4.6, 83], [14.6, 0.1, 119], [27.7, -25.7, 211], [34, 12.4, 262], [5.1, 31.6, 270]];
// Three stops on the way home. The fourth is wherever the reader puts it, and starts out at home.
const STEPS = [[17, 1], [-5, 33], [-21, 54]], KEEP = [7, 0, 1, 4]; // which places in the order below go on to those four
export const onGlobe = (g, look, E, at) => { const pts = SPOKES.map(([b, d]) => E.p(reach(at, b, d))); g.poly(pts.map(([x, y]) => [x + 3, y + 4]), { fill: look.shadow, alpha: 0.25 }).poly(pts, { fill: look.route, stroke: look.edge, width: 1.4 }); };
/** out: one copy is laid in front of the big one. fill: it moves to Africa and the others follow. climb: four of them walk north, the rest drop off the page. alone: only the last one stays. */
export function copies(g, look, p, { out, fill, climb, alone }, own, view) {
  if (out < 0.002) return; const [hx, hy] = p([HEART[0], 69]), order = SPOTS.map((s, i) => i).sort((a, b) => SPOTS[b][1] - SPOTS[a][1]);
  order.forEach((k, n) => {
    const [l, f, turn] = SPOTS[k], t = clamp(fill * 2.1 - n * 0.082), e = t * t * (3 - 2 * t); if (n && t <= 0) return;
    const step = KEEP.indexOf(n), walk = step < 0 ? 0 : smooth(part(climb, 0.12 * step, 0.64 + 0.12 * step)), goal = STEPS[step] ?? own, full = turn > 180 ? turn - 360 : turn, spin = lerp(full, 0, walk), spot = [lerp(l, goal[0], walk), lerp(f, goal[1], walk)];
    const drop = (step < 0 ? part(climb, 0.015 * n, 0.4 + 0.015 * n) : step < 3 ? part(alone, 0.1 * step, 0.5 + 0.1 * step) : 0) ** 2 * (view[3] + 200 - p(spot)[1]), slide = (1 - smooth(out)) * (hy + 90 - view[1]);
    const pts = SPOKES.map(([b, d]) => { const z = p(reach(spot, b + spin, d)); if (e >= 1) return [z[0], z[1] + drop]; const q = reach([0, 0], b + turn * e, d), a = [hx + R * rad(q[0]), hy - slide - R * rise(q[1])]; return [lerp(a[0], z[0], e), lerp(a[1], z[1], e) - 90 * Math.sin(Math.PI * e)]; });
    const up = 3 + 14 * Math.max(Math.sin(Math.PI * e), Math.sin(Math.PI * walk), 1 - out); g.with({ alpha: n ? phase(t, 0, 0.12) : 1 }, () => { g.with({ at: [up * 0.8, up] }, () => g.poly(pts, { fill: look.shadow, alpha: 0.3 })); g.poly(pts, { fill: shade(look.route, 0.05 * ((k * 5) % 7) / 7), stroke: look.edge, width: 1.4 }); });
  });
}
