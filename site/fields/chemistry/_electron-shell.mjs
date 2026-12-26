// Nested enamel cups: the open atom of parts.mjs, made so that its layers can be lifted out one by one. Used by electron-shell and ionic-bond.
import { TAU, add, clamp, easeOut, hash, lerp, polar, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { deep, electron, nucleus } from "./parts.mjs";

export const BEAD = 8.6;
const HALF = 33.7, D = [45, 135, 225, 315];
export const NAMES = ["Hydrogen", "Helium", "Lithium", "Beryllium", "Boron", "Carbon", "Nitrogen", "Oxygen", "Fluorine", "Neon", "Sodium", "Magnesium", "Aluminum", "Silicon", "Phosphorus", "Sulfur", "Chlorine", "Argon"];
export const SYM = ["H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar"];
const RAD = [72, 92, 120, 101, 126, 112, 102, 100, 97, 101, 149, 114, 121, 138, 118, 118, 115, 124]; // van der Waals radii, oxygen = 100
const MASS = [1, 4, 7, 9, 11, 12, 14, 16, 19, 20, 23, 24, 27, 28, 31, 32, 35, 40];
export const paintOf = (k, z) => [k.hydrogen, k.glass, mix(k.sodium, k.hydrogen, 0.4), mix(k.leaf, k.cream, 0.42), mix(k.wood, k.cream, 0.4), k.carbon, k.nitrogen, k.oxygen, mix(k.chlorine, k.glass, 0.5), k.glass, k.sodium, k.leaf, k.wood, mix(k.carbon, k.cream, 0.28), mix(k.nitrogen, k.sodium, 0.55), mix(k.oxygen, k.wax, 0.45), k.chlorine, mix(k.glass, k.water, 0.22)][z - 1];
const layersOf = (z) => (z <= 2 ? 1 : z <= 10 ? 2 : 3);
/** Layer (0 is the innermost) and seat of electron n, counted from 1. */
export const seatOf = (n) => (n <= 2 ? [0, n - 1] : n <= 10 ? [1, n - 3] : [2, n - 11]);
/** Angle of seat q in a layer whose middle line has radius m. Electrons take one seat of each pair before any pair fills. */
export const seatAngle = (layer, q, m, dirs = D) => { if (!layer) return q ? 90 : -90; const h = Math.min(22.5, (Math.asin(clamp(HALF / m, 0, 0.99)) * 180) / Math.PI); return dirs[q % 4] + (q < 4 ? -h : h); };
/** The cups of atom z, from the middle out. z may lie between two atoms: the next cup then slides out from under the last. R rim, m seats, hole, z height. */
function whole(z) {
  const N = layersOf(z), r = RAD[z - 1], i = z - 3, inner = N === 1 ? [] : N === 2 ? [lerp(52, 44, clamp(i / 4))] : [lerp(29, 35, (z - 11) / 7), lerp(55, 72, (z - 11) / 7)];
  return [...inner.map((m, j) => ({ R: m + 10, m, hole: m - 10, z: -15 * (N - 1 - j) })), { R: r, m: r - 12, hole: r - 24, z: 0 }];
}
export function cupsOf(z) {
  const i = clamp(Math.floor(z + 1e-6), 1, 18), f = clamp(z - i); const a = whole(i); if (f < 1e-4 || i === 18) return a;
  const b = whole(i + 1), r = a.at(-1).R; while (a.length < b.length) a.push({ R: r, m: r - 12, hole: r + 1, z: 0 });
  return a.map((c, j) => Object.fromEntries(Object.keys(c).map((k) => [k, lerp(c[k], b[j][k], f)])));
}
const oval = (R, sp, y = 0) => range(72, (i) => [R * Math.cos((i / 72) * TAU), y + R * Math.sin((i / 72) * TAU) * sp]);
/** One cup. C color, cup from cupsOf, seats [{ a, on }], base: radius of the next cup in, which leaves a socket in the floor. inside() draws what sits in it. */
export function cup(g, look, { C, cup: { R, m, hole }, at = [0, 0], pitch, seats = [], base = 0, floor = 15, body = true }, inside) {
  const sp = Math.sin(rad(pitch)), cp = Math.cos(rad(pitch)), rim = oval(R, sp);
  g.with({ at }, () => {
    if (body) {
      g.poly([...range(41, (i) => polar(R, (i / 40) * Math.PI)), ...range(41, (i) => { const a = Math.PI + (i / 40) * Math.PI; return [R * Math.cos(a), R * Math.sin(a) * sp]; })], { fill: g.radial([0, 0], R * 1.02, [[0, C], [0.5, C], [0.82, deep(look, C, 0.34)], [0.95, deep(look, C, 0.52)], [1, deep(look, C, 0.36)]], [-R * 0.32, R * 0.18]), stroke: look.edge, width: 1.4 });
      if (cp > 0.1) g.line(range(15, (i) => polar(R * 0.9, 2.98 - i * 0.036)), { stroke: look.cream, thick: R * 0.035, alpha: 0.55 * clamp(cp * 3) });
      g.poly(rim, { fill: g.linear([-R, -R * sp], [R, R * sp], [[0, shade(C, 0.24)], [0.5, shade(C, 0.1)], [1, shade(C, 0.02)]]), stroke: look.edge, width: 1.4 }).poly(oval(R - Math.min(2.6, R * 0.05), sp), { stroke: shade(C, 0.5), width: 0.9, alpha: 0.75 });
      const hollow = oval(hole, sp);
      g.with({ clip: hollow }, () => {
        g.poly(oval(hole + 4, sp), { fill: g.linear([-hole, -hole * sp], [hole, hole * sp], [[0, deep(look, C, 0.78)], [1, deep(look, C, 0.46)]]) });
        const f = oval(hole, sp, floor * cp); g.poly(f, { fill: deep(look, C, base ? 0.26 : 0.38) });
        g.with({ clip: f }, () => { g.poly([oval(hole * 3, sp, floor * cp), oval(hole * 0.985, sp, floor * cp).map((p) => add(p, [hole * 0.06 + 2.5, (hole * 0.07 + 3) * sp]))], { fill: deep(look, C, 1), alpha: 0.5, rule: "evenodd" }); if (base) g.poly(oval(base + 1.5, sp, floor * cp), { fill: deep(look, C, 0.95), stroke: look.edge, width: 1 }).poly(oval(base * 0.86, sp, floor * cp + base * 0.06), { fill: deep(look, C, 0.72) }); });
      }).poly(hollow, { stroke: look.edge, width: 1.1 }).line(oval(hole + 1.8, sp).slice(4, 32), { stroke: shade(C, 0.5), width: 0.9, alpha: 0.7 });
      const L = seats.map((s) => ({ ...s, p: [m * Math.cos(rad(s.a)), m * Math.sin(rad(s.a)) * sp] })).sort((a, b) => a.p[1] - b.p[1]), w = BEAD * 1.2;
      for (const { p } of L) g.ellipse(p, w, w * sp, { fill: deep(look, C, 0.95) }).ellipse(add(p, [w * 0.1, w * 0.2 * sp]), w * 0.84, w * 0.78 * sp, { fill: deep(look, C, 0.7) }).ellipse(p, w, w * sp, { stroke: look.edge, width: 1 });
      for (const s of L) if (s.on) electron(g, look, add(s.p, [0, -4 * cp]));
    }
    // what sits inside is hidden by the near half of the rim, and by nothing else
    if (inside) g.with({ clip: [...range(33, (i) => { const a = Math.PI - (i / 32) * Math.PI; return [hole * Math.cos(a), hole * Math.sin(a) * sp]; }), [5000, 0], [5000, -5000], [-5000, -5000], [-5000, 0]] }, inside);
  });
}
/** Page point of electron n of atom z, with the atom's middle at 0,0. lifts: height of each cup above its place. lean: how far a lifted cup drifts right. */
export function beadAt(z, n, { pitch, lifts = [0, 0, 0], lean = 0, dirs } = {}) {
  const cups = cupsOf(z), [j, q] = seatOf(n), c = cups[Math.min(j, cups.length - 1)], a = rad(seatAngle(j, q, c.m, dirs)), sp = Math.sin(rad(pitch)), cp = Math.cos(rad(pitch));
  return [c.m * Math.cos(a) + lifts[j] * lean, c.m * Math.sin(a) * sp - (c.z + lifts[j] + 4) * cp];
}
/** A whole atom as nested cups. fall: how far each cup has dropped down the page. has(n): is electron n in its seat. */
export function nest(g, look, z, { at = [0, 0], pitch = 90, lifts = [0, 0, 0], lean = 0, fall = [0, 0, 0], has = () => true, core = true, shadow = 1, dirs, moved = 0 } = {}) { // moved: how far right the group around it has been shifted
  const cups = cupsOf(z), i = clamp(Math.floor(z + 1e-6), 1, 18), C = mix(paintOf(look, i), paintOf(look, Math.min(18, i + 1)), clamp(z - i)), cp = Math.cos(rad(pitch)), sp = Math.sin(rad(pitch)), N = cups.length, [x0, y0, x1, y1] = g.env.view, r = cups[N - 1].R;
  if (at[0] + moved + r * 2.4 < x0 || at[0] + moved - r * 2.4 > x1 || (at[1] - r > y1 && !lifts[0]) || at[1] + r * 3 < y0) return g;
  return g.with({ at }, () => {
    if (shadow) g.shadow([r * 0.16, r * (0.24 + 0.72 * cp) + fall[N - 1]], r * 1.32, r * lerp(0.42, 1.28, sp), 0.42 * shadow);
    const put = (j, from) => { // from: where the page origin sits in the group we are in
      const c = cups[j], pos = [lifts[j] * lean, -(c.z + lifts[j]) * cp + fall[j]], here = add(pos, from, 1), seats = range(j ? 8 : 2, (q) => { const n = [0, 2, 10][j] + q + 1; return { a: seatAngle(j, q, c.m, j === N - 1 ? dirs : undefined), on: fall[j] < 0.5 && n <= i && has(n) }; });
      cup(g, look, { C, cup: c, at: here, pitch, seats, base: j ? cups[j - 1].R : 0, floor: j ? 15 : 17, body: fall[j] < 2500 }, () => { if (j) put(j - 1, [-pos[0], -pos[1]]); else if (core) nucleus(g, look, { mass: MASS[Math.round(z) - 1], z: Math.round(z) }, [0, (17 - 13) * cp], Math.min(c.hole * 0.74, 21)); });
    };
    put(N - 1, [0, 0]);
  });
}
// The mist: where eleven electrons of a sodium atom are found, to the same true scale as its radius. Slater's rules give each layer its pull:
// n = 1, 2, 3 feel 10.7, 6.85 and 2.2 of the eleven protons. Distances then follow r^2n · exp(-2 Z r / n). 0.658 units are one picometer.
const DOTS = 250;
const MIST = range(11, (e) => { const n = e < 2 ? 1 : e < 10 ? 2 : 3, zeta = [10.7, 6.85, 2.2][n - 1] / n; return range(n === 3 ? DOTS * 7 : DOTS, (i) => { let r = 0; for (let k = 0; k < 2 * n + 1; k++) r -= Math.log(1 - hash(i * 13 + k, 100 + e) * 0.9999); r *= (52.9 * 0.658) / (2 * zeta); const c = 2 * hash(i, 200 + e) - 1; return { p: polar(r * Math.sqrt(1 - c * c), hash(i, 300 + e) * TAU), h: hash(i, 400 + e), j: polar(BEAD * Math.sqrt(hash(i, 500 + e)), hash(i, 600 + e) * TAU) }; }); });
/** Beads that spread into mist as m goes 0 to 1. from(n): page point of bead n. */
export function mist(g, look, m, from) {
  const paler = mix(look.electron, look.cream, 0.45), eleventh = range(6, (i) => [mix(look.electron, look.cream, i * 0.09), mix(look.electron, look.cream, i * 0.164)]); // the mist of the eleventh is paler, and turns gold as it gathers into its bead
  for (let e = 0; e < 11; e++) { const o = from(e + 1); for (const d of MIST[e]) { if (Math.hypot(...d.p) > 285) continue; const q = easeOut(clamp((m - 0.05 - 0.3 * d.h) / 0.65)), a = add(o, d.j); g.dot([lerp(a[0], d.p[0], q), lerp(a[1], d.p[1], q)], e === 10 ? 0.9 + 1.2 * ((d.h * 7) % 1) : 1.1, e === 10 ? eleventh[Math.round(q * 5)][d.h > 0.5 ? 1 : 0] : d.h > 0.6 ? paler : look.electron, { alpha: 0.9 }); } const w = 1 - easeOut(clamp(m / 0.2)); if (w > 0.02) electron(g, look, o, BEAD * w); }
}
