// The eye that looks at the screen, cut open from the side and drawn huge, with three kinds of cone standing in its back wall.
// Its own coordinates: the middle of the ball is 0,0 and it looks to the right, so light comes in from the right.
import { TAU, add, clamp, dist, lerp, mod, polar, rad, range, smooth, sub, through, unit, upto } from "../../engine/math.mjs";
import { mix, shade, alpha } from "../../engine/color.mjs";
import { CONE, at, glowOn, light } from "./parts.mjs";

const OUTER = 352, CHOROID = 334, WALL = 326, INNER = 230, STEP = rad(4), ROW = 15;       // radii of the layers, and the angle from one cone to the next
const CORNEA = { at: [166, 0], r: 229 }, LENS = [214, 0], NODE = [200, 0], NERVE = Math.PI + rad(42); // NODE: a line through this point goes straight on, so it finds the spot on the wall

// How far each kind of cone is woken by the three colors of dot, where the three together count as fully awake
const WAKE = ["long", "middle", "short"].map((k) => { const v = [615, 535, 460].map((n) => at(CONE[k], n)), sum = v[0] + v[1] + v[2]; return v.map((q) => q / sum); });
const wake = (rgb) => WAKE.map((row) => row.reduce((a, q, i) => a + q * rgb[i], 0));

/** Where light from a place p in front of the eye lands: the cone it falls on (i), the spot, and p itself, moved a hair so that the line ends in the middle of that cone. */
export function landing(p) {
  const d = unit(sub(NODE, p)), b = NODE[0] * d[0], t = -b + Math.sqrt(b * b - NODE[0] ** 2 + INNER ** 2), s = add(NODE, d, t);
  const i = Math.round((mod(Math.atan2(s[1], s[0]), TAU) - Math.PI) / STEP), spot = polar(INNER, Math.PI + i * STEP);
  return { i, spot, from: add(NODE, unit(sub(NODE, spot)), dist(p, NODE)) };
}
/** A ray that crosses the lens at height h on its way to the spot. The front of the eye does two thirds of the bending and the lens does the rest. */
function ray(from, spot, h) {
  const lens = [LENS[0], h], slope = (a, b) => (b[1] - a[1]) / (b[0] - a[0]); let c = [CORNEA.at[0] + CORNEA.r, h];
  for (let i = 0; i < 8; i++) { const a = slope(from, c), z = slope(lens, spot), y = h + (a + (2 / 3) * (z - a)) * (c[0] - LENS[0]); c = [CORNEA.at[0] + Math.sqrt(CORNEA.r ** 2 - y * y), y]; }
  return [from, c, lens, spot];
}

// One cone, lying along the radius: the cell body first, then the stack of discs that catches the light
const K = (WALL - INNER) / 280, along = (z) => INNER + (z + 50) * K, both = (l) => [...l, ...[...l].reverse().map(([x, y]) => [x, -y])];
const BODY = both(through([[-50, 0.1], [-49, 7], [-42, 14], [-31, 17], [-17, 15], [-6, 14], [8, 18.5], [32, 23.5], [54, 23], [66, 18], [71, 15]], 46).map(([z, h]) => [along(z), h * K]));
const taper = (t) => lerp(23, 7.5, t ** 0.9) * K, TIP = both([...range(16, (i) => [along(lerp(73, 224, i / 15)), taper(i / 15)]), ...range(7, (i) => [along(224 + 6 * Math.sin((i / 6) * Math.PI / 2)), taper(1) * Math.cos((i / 6) * Math.PI / 2)])]);
const DISCS = range(25, (i) => { const t = (i + 0.7) / 25.5, x = along(lerp(73, 224, t)); return [[x, -taper(t)], [x, taper(t)]]; });
const TINT = [light(1, 0.08, 0.05), light(0.1, 0.95, 0.12), light(0.12, 0.25, 1)];
function cone(g, look, type, a, near) {
  const tint = TINT[type], body = mix(look.night, mix(look.cream, tint, 0.3), 0.36 + 0.3 * a), rim = mix(look.night, look.cream, 0.42 + 0.2 * a), tip = mix(mix(look.night, tint, 0.34), tint, a), across = (c, k) => g.linear([0, -k], [0, k], [[0, shade(c, -0.28)], [0.36, shade(c, 0.26)], [0.62, c], [1, shade(c, -0.42)]]);
  g.poly(TIP, { fill: across(tip, 23 * K), stroke: mix(rim, tint, 0.45), width: 1.1 });
  if (near > 0) g.line(DISCS, { stroke: shade(tip, -0.5), width: 0.9, alpha: 0.6 * near });
  g.poly(BODY, { fill: across(body, 24 * K), stroke: rim, width: 1.2 }).ellipse([along(-31), 0], 12.5 * K, 11 * K, { fill: mix(body, tint, 0.4), stroke: shade(body, -0.4), width: 0.8 });
  if (near > 0) g.circle([along(-35), -3.5 * K], 3 * K, { fill: look.cream, alpha: 0.55 * near });
}

/** The whole eye. places: [{ from, spot, i, rgb }] as landing() gives them, k: how far the light has come, 0 to 1. */
export function openEye(g, look, places, k) {
  const near = clamp((1 - g.px) / 0.5), lit = smooth(clamp((k - 0.9) / 0.1)), red = (q) => mix(look.night, look.red, q), jelly = mix(look.night, look.blue, 0.2), rim = rad(32.1), ring = (r, a) => range(260, (i) => polar(r, lerp(a, TAU - a, i / 259)));
  // the nerve that carries the answer away
  const cord = through([polar(INNER + 60, NERVE), polar(OUTER - 10, NERVE), [-340, -276], [-450, -270], [-900, -250], [-1700, -190]], 60);
  g.line(cord, { stroke: mix(look.night, look.cream, 0.5), thick: 68 + 2.4 * g.px }).line(cord, { stroke: shade(look.cream, -0.34), thick: 68 }).line(cord.map(([x, y]) => [x, y - 5]), { stroke: shade(look.cream, -0.12), thick: 46 }).line(cord.map(([x, y]) => [x, y - 14]), { stroke: look.cream, thick: 12, alpha: 0.7 });
  // the white of the eye, and the two dark coats inside it
  g.poly(ring(OUTER, rim), { fill: g.linear([-250, -250], [230, 260], [[0, look.cream], [0.45, shade(look.cream, -0.12)], [1, shade(look.cream, -0.42)]]), stroke: shade(look.cream, 0.6), width: 1.3 });
  g.poly(ring(CHOROID, rad(35)), { fill: red(0.5), stroke: look.edge, width: 1.1 }).poly(ring(WALL, rad(38)), { fill: red(0.2) });
  // what fills it: clear jelly behind the lens and clear water in front
  const depth = (a) => lerp(INNER, 319, smooth(clamp((Math.abs(a - Math.PI) - rad(61)) / rad(21)))), dome = (r) => range(41, (i) => polar(r, rad(lerp(-55, 55, i / 40)), CORNEA.at));
  g.poly([...dome(CORNEA.r - 1), [289, 180], [262, 186], ...range(220, (i) => { const a = lerp(rad(42), TAU - rad(42), i / 219); return polar(depth(a), a); }), [262, -186], [289, -180]], { fill: g.radial([20, -30], 420, [[0, shade(jelly, 0.12)], [0.7, jelly], [1, shade(jelly, -0.12)]]), stroke: red(0.62), width: 1.2 });
  // the cones, all around the back except where the nerve leaves
  const all = places.map((p) => light(...p.rgb)), awake = new Map(); places.forEach((p) => wake(p.rgb).forEach((a, type) => [-1, 0, 1].forEach((d) => { if (mod(p.i + d, 3) === type) awake.set(p.i + d, a * lit); })));
  for (const [i, a] of awake) if (a > 0.05) for (const z of [100, 150, 200]) glowOn(g, polar(along(z), Math.PI + i * STEP), 30, TINT[mod(i, 3)], 0.5 * a);
  for (let i = -ROW; i <= ROW; i++) { const a = Math.PI + i * STEP; if (Math.abs(a - NERVE) > rad(7)) g.with({ rot: a }, () => cone(g, look, mod(i, 3), awake.get(i) ?? 0, near)); }
  g.with({ rot: NERVE }, () => { g.poly([[INNER - 3, -25], [INNER + 40, -17], [WALL + 4, -21], [WALL + 4, 21], [INNER + 40, 17], [INNER - 3, 25]], { fill: g.linear([0, -24], [0, 24], [[0, shade(look.cream, -0.4)], [0.5, shade(look.cream, -0.08)], [1, shade(look.cream, -0.4)]]), stroke: look.edge, width: 1 }).line([-12, -6, 0, 6, 12].map((y) => [[INNER, y * 1.5], [INNER + 40, y], [WALL, y * 1.2]]), { stroke: shade(look.cream, -0.5), width: 0.8, alpha: 0.6 }); });
  // the ring of muscle, the threads that hold the lens, and the iris
  for (const m of [-1, 1]) {
    const q = (l) => l.map(([x, y]) => [x, m * y]), iris = mix(look.blue, look.steel, 0.45);
    g.line(range(5, (i) => q([[222 + i * 2, 168], [206 + i * 4, 92 + 2 * Math.abs(i - 2)]])), { stroke: look.cream, width: 0.9, alpha: 0.4 });
    g.poly(q(through([[290, 181], [268, 164], [246, 152], [226, 158], [214, 178], [214, 206], [232, 230], [262, 210]], 40, true)), { fill: red(0.55), stroke: look.edge, width: 1.1 });
    const flap = q([[291, 178], [282, 120], [270, 64], [262, 60], [256, 66], [264, 122], [270, 172]]); g.poly(flap, { fill: g.linear([256, 0], [290, 0], [[0, shade(iris, -0.4)], [0.55, iris], [1, shade(iris, 0.35)]]), stroke: look.edge, width: 1.2 });
  }
  // light: a line for each color of dot that is lit. All of them cross the lens, and all of them end on one spot
  for (const [n, p] of places.entries()) {
    const on = [0, 1, 2].filter((i) => p.rgb[i] > 0), a = Math.PI + p.i * STEP;
    for (const [j, i] of on.entries()) {
      const go = clamp(k / 0.92 - n * 0.06 * (1 - k)); if (go <= 0.001) continue;
      const o = j - (on.length - 1) / 2, c = light(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0), from = add(p.from, [0, o * 13]), pts = upto(ray(from, p.spot, o * (on.length > 2 ? 44 : 60)), go);
      for (let q = 0; q < 7; q++) g.line(pts, { stroke: c, thick: 17 - q * 1.7, alpha: 0.03 + 0.012 * q, cap: "round", blend: "screen" });
      g.line(pts, { stroke: c, thick: 4.6, cap: "round", blend: "screen" }).line(pts, { stroke: shade(c, 0.6), thick: 1.2, cap: "round" }).circle(from, 5, { fill: shade(c, 0.4), stroke: look.night, width: 1 });
      if (k < 0.9) glowOn(g, pts.at(-1), 26, c, 0.5);
    }
    if (lit > 0) g.with({ rot: a, alpha: lit }, () => { glowOn(g, [INNER, 0], 92, all[n], 0.75); const patch = (r) => range(13, (i) => polar(r, lerp(-1.5, 1.5, i / 12) * STEP)); g.poly([...patch(INNER), ...patch(WALL).reverse()], { fill: g.linear([INNER, 0], [WALL, 0], [[0, alpha(all[n], 0.5)], [1, alpha(all[n], 0)]]), blend: "screen" }); for (let q = 0; q < 10; q++) g.line(patch(INNER - 1), { stroke: all[n], thick: 14 - q * 1.15, alpha: 0.03 + 0.014 * q, cap: "round", blend: "screen" }); g.line(patch(INNER - 1), { stroke: shade(all[n], 0.35), thick: 2.6, cap: "round" }); });
  }
  // the glass parts: the lens, and the clear window at the front
  const lens = range(60, (i) => { const u = (i / 60) * TAU; return [LENS[0] + (Math.cos(u) > 0 ? 34 : 44) * Math.cos(u), 98 * Math.sin(u)]; });
  g.poly(lens, { fill: g.linear([180, -90], [250, 90], [[0, alpha(look.cream, 0.42)], [0.5, alpha(look.cream, 0.14)], [1, alpha(look.cream, 0.26)]]), stroke: look.cream, width: 1.3 }).line(range(12, (i) => [LENS[0] + 24 * Math.cos(rad(-72 + i * 5)), 84 * Math.sin(rad(-72 + i * 5))]), { stroke: look.cream, thick: 5, cap: "round", alpha: 0.75 });
  g.line(dome(CORNEA.r - 7), { stroke: mix(look.cream, look.blue, 0.3), thick: 14, alpha: 0.32, cap: "butt" }).line(dome(CORNEA.r), { stroke: look.cream, width: 1.5 }).line(dome(CORNEA.r - 14), { stroke: look.cream, width: 0.9, alpha: 0.55 }).line(dome(CORNEA.r - 7).slice(5, 14), { stroke: look.cream, thick: 4, alpha: 0.85, cap: "round" });
}
