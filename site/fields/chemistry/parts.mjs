// Objects shared by the Chemistry drawings.
//   1. Elements        EL, bond                                   sizes and distances, no drawing
//   2. An atom, open   atom, lid, places, electron, openMolecule  an enamel ball cut at its middle: electrons are gold beads in cups
//   3. An atom, shut   ball, molecule, MOL, chain, sign, pull     the same balls closed, joined into molecules that can turn
//   4. Crowds          iceSheet, saltSheet, saltBlock, pack, bounce, speed, tumble
//   5. Glass           flask, cone, beaker, jar, pipe, then glass and liquid to paint them
//   6. On the table    lamp, flame, candle, tripod, cork, thermometer, table
// SCALE. An oxygen atom has radius 100. Every other radius is the real one on that scale (van der Waals and ionic radii), so sodium
// shrinks and chlorine grows when an electron moves. Bonds are drawn about twice as long as real ones, so that the shared pair shows.
// `k` shrinks an atom or molecule to fit the scene (0.06 to 0.2 in glassware, 1 to 3 on its own). x is right, y is down the page.
import { TAU, add, along, clamp, cubic, dist, hash, length, lerp, perp, polar, rad, range, smooth, sub, turn as twist, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade, contrast } from "../../engine/color.mjs";
import { turned } from "../../engine/solid.mjs";

// ---- 1. Elements. r: radius. rings: how far out each layer of electrons sits. e: electrons in each layer. c: its color in look.mjs.
// Anything with the same fields works in place of a name, for elements that are not here.
export const EL = {
  H: { c: "hydrogen", r: 72, rings: [60], e: [1], mass: 1, z: 1 }, He: { c: "glass", r: 92, rings: [80], e: [2], mass: 4, z: 2 },
  C: { c: "carbon", r: 112, rings: [46, 100], e: [2, 4], mass: 12, z: 6 }, N: { c: "nitrogen", r: 102, rings: [44, 90], e: [2, 5], mass: 14, z: 7 },
  O: { c: "oxygen", r: 100, rings: [44, 88], e: [2, 6], mass: 16, z: 8 }, Ne: { c: "glass", r: 101, rings: [44, 89], e: [2, 8], mass: 20, z: 10 },
  Na: { c: "sodium", r: 149, rings: [29, 55, 137], e: [2, 8, 1], mass: 23, z: 11 }, "Na+": { c: "sodium", r: 67, rings: [29, 55], e: [2, 8], mass: 23, z: 11, charge: 1 },
  Cl: { c: "chlorine", r: 115, rings: [34, 68, 103], e: [2, 8, 7], mass: 35, z: 17 }, "Cl-": { c: "chlorine", r: 119, rings: [35, 71, 107], e: [2, 8, 8], mass: 35, z: 17, charge: -1 },
};
const of = (el) => (typeof el === "string" ? EL[el] : el), RIM = 12, BEAD = 8.6, HALF = 33.7; // HALF: how far each electron of a shared pair sits from the line between two atoms
/** Color of an element. quiet 0-1 fades it for a crowd, so that the atom to follow stands out. */
export const tint = (look, el, quiet = 0) => { const c = look[of(el).c] ?? of(el).c; return quiet ? mix(c, mix(look.ground, look.cream, 0.62), 0.6 * quiet) : c; };
/** A darker tone of an enamel, warmed so that hollows look deep and never garish. k 0-1. */
export const deep = (look, c, k) => { const pale = clamp((contrast(c, look.edge) - 8) / 3); return shade(mix(c, mix(mix(look.wood, look.edge, 0.3), mix(look.wood, look.electron, 0.3), pale), k * 0.6), -k * lerp(0.62, 0.3, pale)); };
/** Two atoms that share electrons. The pair sits where the two outer layers cross, so it lies on both.
 *  Gives d (distance between centers) and pairs (points measured from a, with b along +x): half of them brought by each atom. order: 1, 2 or 3 pairs. */
export function bond(a, b, order = 1) {
  const A = of(a).rings.at(-1), B = of(b).rings.at(-1), y = order === 1 ? HALF : Math.min(A, B) * (order === 2 ? 0.707 : 0.866), x = Math.sqrt(A * A - y * y), d = x + Math.sqrt(B * B - y * y), s = BEAD;
  return { d, x, pairs: order === 1 ? [[x, -y], [x, y]] : [[x, -y - s], [x, -y + s], [x, y - s], [x, y + s], ...(order === 3 ? [[x, -s], [x, s]] : [])] };
}
/** The places in an atom's outer layer: [{ a: angle in degrees, on: 0-1 }]. They come in pairs around `dirs` (degrees). Electrons take one place in
 *  each pair before any pair fills, so the first directions are the ones left with a gap. Change `on` to move an electron in or out. */
export function places(el, { dirs, n } = {}) {
  const E = of(el), R = E.rings.at(-1), h = Math.min(E.rings.length > 1 ? 22.5 : 90, (Math.asin(HALF / R) * 180) / Math.PI), e = n ?? E.e.at(-1);
  if (E.rings.length === 1) return [{ a: (dirs?.[0] ?? 0) - h, on: e > 0 ? 1 : 0 }, { a: (dirs?.[0] ?? 0) + h, on: e > 1 ? 1 : 0 }];
  const D = dirs ?? [45, 135, 225, 315], two = D.map((_, i) => (e > 4 && D.length - i <= e - 4 ? 2 : i < e ? 1 : 0));
  return D.flatMap((d, i) => [{ a: d - h, on: two[i] > 0 ? 1 : 0 }, { a: d + h, on: two[i] > 1 ? 1 : 0 }]);
}

// ---- 2. An atom, open
/** One electron: a gold bead. r is its radius in the units you are drawing in (8.6 beside an atom drawn at k 1). */
export function electron(g, look, at, r = BEAD, o = {}) {
  const c = look.electron, a = o.alpha ?? 1; if (a < 0.01) return g;
  g.circle(add(at, [r * 0.16, r * 0.3]), r * 1.06, { fill: look.edge, alpha: 0.3 * a }).circle(at, r, { fill: shade(c, -0.24), stroke: look.edge, width: 1.1, alpha: a });
  if (r / g.px > 2.5) g.circle(add(at, [-r * 0.1, -r * 0.12]), r * 0.8, { fill: c, alpha: a }).ellipse(add(at, [-r * 0.32, -r * 0.38]), r * 0.27, r * 0.19, { fill: look.cream, alpha: 0.95 * a }, -0.7);
  return g;
}
/** An atom cut open at its middle, seen from `pitch` degrees above (90 looks straight down, 35 shows it as a bowl). Real electrons are a blur without
 *  tracks or seats, and a real nucleus is far too small to see: say so on a page that is about the atom itself.
 *  o: at, k, pitch, turn (degrees, turns the places), places (from places()), open (1 open, 0 shut: its top closes like an eye), quiet, shadow 0-1, alpha, nucleus 0-1 */
export function atom(g, look, el, o = {}) {
  const E = of(el), { at = [0, 0], k = 1, pitch = 90, turn = 0, open = 1, nucleus: core = 1 } = o, C = tint(look, E, o.quiet), r = E.r, sp = Math.sin(rad(pitch)), cp = Math.cos(rad(pitch)), N = E.rings.length, outer = o.places ?? places(E);
  const oval = (R, z = 0, c = [0, 0]) => range(72, (i) => { const a = (i / 72) * TAU; return [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a) * sp - z * cp]; }), spot = (R, a, z = 0) => [R * Math.cos(rad(a + turn)), R * Math.sin(rad(a + turn)) * sp - z * cp];
  const ring = (c, w, z) => g.ellipse(c, w, w * sp, { fill: deep(look, C, 0.95) }).ellipse(add(c, [w * 0.1, w * 0.2 * sp]), w * 0.84, w * 0.78 * sp, { fill: deep(look, C, 0.7) }).ellipse(c, w, w * sp, { stroke: look.edge, width: 1 });
  const seats = (list, R, z) => { const L = list.map((s) => ({ ...s, p: spot(s.r ?? R, s.a, z) })).sort((a, b) => a.p[1] - b.p[1]); for (const s of L) ring(s.p, BEAD * 1.2, z); for (const s of L) if (s.on > 0) electron(g, look, add(s.p, [0, -4 * cp]), BEAD, { alpha: s.on }); };
  return g.with({ at, scale: k, alpha: o.alpha }, () => {
    if (o.shadow) g.shadow([r * 0.16, r * (0.24 + 0.72 * cp)], r * 1.32, r * lerp(0.42, 1.28, sp), 0.42 * o.shadow);
    if (open < 0.004) return shell(g, look, C, r);
    if (cp > 0.01) { // the glazed outside, below the cut
      g.poly([...range(41, (i) => polar(r, (i / 40) * Math.PI)), ...range(41, (i) => { const a = Math.PI + (i / 40) * Math.PI; return [r * Math.cos(a), r * Math.sin(a) * sp]; })], { fill: g.radial([0, 0], r * 1.02, [[0, C], [0.5, C], [0.82, deep(look, C, 0.34)], [0.95, deep(look, C, 0.52)], [1, deep(look, C, 0.36)]], [-r * 0.32, r * 0.18]), stroke: look.edge, width: 1.4 });
      const y = (a) => r * 0.9 * Math.sin(a); g.line(range(15, (i) => { const a = 2.98 - i * 0.036; return [r * 0.9 * Math.cos(a), y(a)]; }), { stroke: look.cream, thick: r * 0.035, alpha: 0.55 });
    }
    g.poly(oval(r), { fill: g.linear([-r, -r * sp], [r, r * sp], [[0, shade(C, 0.24)], [0.5, shade(C, 0.1)], [1, shade(C, 0.02)]]), stroke: look.edge, width: 1.4 }).poly(oval(r - 2.6), { stroke: shade(C, 0.5), width: 0.9, alpha: 0.75 });
    seats(outer, E.rings[N - 1], 0);
    const down = (i, R, z) => { // a step down into the bowl, with the next layer on its floor
      const drop = i < 0 ? 17 : 15, floor = deep(look, C, 0.26 + 0.12 * (N - 2 - i));
      g.with({ clip: oval(R, z) }, () => {
        g.poly(oval(R + 4, z), { fill: g.linear([-R, -R * sp], [R, R * sp], [[0, deep(look, C, 0.78)], [1, deep(look, C, 0.46)]]) }).poly(oval(R, z - drop), { fill: floor });
        g.with({ clip: oval(R, z - drop) }, () => g.poly([oval(R * 3, z - drop), oval(R * 0.985, z - drop, [R * 0.06 + 2.5, (R * 0.07 + 3) * sp])], { fill: deep(look, C, 1), alpha: 0.5, rule: "evenodd" }));
        if (i >= 0) {
          const m = E.rings[i]; g.poly([oval(m + 10, z - drop), oval(m - 10, z - drop)], { fill: shade(C, 0.06), stroke: look.edge, width: 1, rule: "evenodd" }).poly(oval(m + 7.6, z - drop), { stroke: shade(C, 0.42), width: 0.8, alpha: 0.6 });
          down(i - 1, m - 10, z - drop);
          seats(range(i ? 8 : 2, (j) => ({ a: (i ? 22.5 : -90 - turn) + (j * 360) / (i ? 8 : 2), on: j < E.e[i] ? 1 : 0 })), m, z - drop);
        }
      }).poly(oval(R, z), { stroke: look.edge, width: 1.1 }).line(oval(R + 1.8, z).slice(4, 32), { stroke: shade(C, 0.5), width: 0.9, alpha: 0.7 });
      if (i < 0 && core > 0) nucleus(g, look, E, [0, -(z - drop) * cp - 13 * cp], Math.min(R * 0.74, 21), core);
    };
    down(N - 2, E.rings[N - 1] - RIM, 0);
    if (open < 1) g.with({ clip: [oval(r + 9), oval(r * smooth(open))], rule: "evenodd" }, () => shell(g, look, C, r)).poly(oval(r * smooth(open)), { stroke: look.edge, width: 1.2 });
  });
}
/** The heart of an atom: ivory protons and gray neutrons, the true number of each. */
export function nucleus(g, look, el, c, R, a = 1) {
  const E = of(el), n = E.mass, s = n === 1 ? R * 0.5 : (R / Math.sqrt(n)) * 1.22, balls = range(n, (i) => ({ p: add(c, polar(n === 1 ? 0 : (R - s * 0.6) * Math.sqrt((i + 0.4) / n), i * 2.39996)), proton: ((i * E.z) % n) + E.z >= n }));
  g.with({ alpha: a }, () => { g.circle(add(c, [R * 0.12, R * 0.2]), n === 1 ? s * 1.1 : R * 1.06, { fill: look.edge, alpha: 0.35 }); for (const b of balls.reverse()) { const col = b.proton ? look.cream : look.iron; g.circle(b.p, s, { fill: shade(col, -0.12), stroke: look.edge, width: 0.9 }).circle(add(b.p, [-s * 0.16, -s * 0.2]), s * 0.68, { fill: shade(col, 0.14) }); } });
  return g;
}
/** The top half of an opened atom, held away from the bowl. pitch above 0 shows it from outside, below 0 shows its hollow underside. rot leans it (degrees). */
export function lid(g, look, el, { at = [0, 0], k = 1, pitch = -30, rot = 0, alpha: a, quiet } = {}) {
  const E = of(el), C = tint(look, E, quiet), r = E.r, s = Math.sin(rad(Math.abs(pitch))), dome = range(41, (i) => polar(r, Math.PI + (i / 40) * Math.PI)), oval = (R, y = 0) => range(72, (i) => [R * Math.cos((i / 72) * TAU), y + R * s * Math.sin((i / 72) * TAU)]);
  return g.with({ at, scale: k, rot: rad(rot), alpha: a }, () => {
    g.poly([...dome, ...range(41, (i) => { const b = (i / 40) * Math.PI; return [r * Math.cos(b), r * s * Math.sin(b)]; })], { fill: g.radial([0, 0], r * 1.02, [[0, shade(C, 0.2)], [0.35, shade(C, 0.05)], [0.68, C], [0.92, deep(look, C, 0.44)], [1, deep(look, C, 0.3)]], twist([-r * 0.42, -r * 0.5], -rad(rot))), stroke: look.edge, width: 1.4 });
    g.with({ rot: -rad(rot) }, () => g.ellipse([-r * 0.5, -r * 0.62], r * 0.135, r * 0.05, { fill: look.cream, alpha: 0.85 }, -0.74).ellipse([-r * 0.665, -r * 0.43], r * 0.036, r * 0.024, { fill: look.cream, alpha: 0.75 }, -0.95));
    if (pitch >= 0) return;
    g.poly(oval(r), { fill: shade(C, 0.16), stroke: look.edge, width: 1.3 }); // its cut face and the hollows inside, step by step
    let y = 0; [...E.rings].reverse().forEach((m, i) => { const R = m - (i ? 10 : RIM), w = oval(R, y); y -= 15 * Math.cos(rad(pitch)); g.with({ clip: w }, () => { g.poly(w, { fill: deep(look, C, 0.72) }).poly(oval(R, y), { fill: deep(look, C, 0.3 + 0.16 * i) }); }).poly(w, { stroke: look.edge, width: 1.1 }); });
  });
}
/** A molecule drawn open, flat on the page, so that its shared pairs can be counted. name: any in MOL. at is the middle of its first atom.
 *  gap: how far the partners still are from bonding, in the same units (0 is bonded, 300 well apart): each brings its own electrons with it.
 *  turn, k, open, quiet, shadow as in atom(). */
export function openMolecule(g, look, name, o = {}) {
  const M = MOL[name], { at = [0, 0], k = 1, turn = 0, gap = 0, open = 1 } = o, arms = M.arms.map(([el, a, n = 1]) => ({ el, a: a + turn, n, ...bond(M.core, el, n) })), near = 1 - smooth(clamp(gap / 60));
  // the core's own electrons: half of every shared set, plus the pairs it keeps to itself
  const R = of(M.core).rings.at(-1), polarOf = (p, a) => ({ a: (Math.atan2(p[1], p[0]) * 180) / Math.PI + a, r: Math.hypot(...p) }), spare = of(M.core).e.at(-1) - arms.reduce((s, b) => s + b.n, 0);
  const own = [...arms.flatMap((b) => b.pairs.map((p, i) => ({ ...polarOf(p, b.a), on: i % 2 ? 1 - near : 0 }))), ...lone(M, spare).flatMap((d) => { const h = (Math.asin(HALF / R) * 180) / Math.PI; return [{ a: d + turn - h, on: 1 }, { a: d + turn + h, on: 1 }]; })];
  const ends = arms.map((b) => ({ ...b, c: polar((b.d + gap) * k, rad(b.a), at) }));
  if (o.shadow) for (const c of [at, ...ends.map((e) => e.c)]) g.shadow(add(c, [16 * k, 26 * k]), 128 * k, 124 * k, 0.4 * o.shadow);
  atom(g, look, M.core, { at, k, places: own, open, quiet: o.quiet, alpha: o.alpha });
  for (const b of ends) {
    const E = of(b.el), Rb = E.rings.at(-1), back = b.a + 180, kept = E.rings.length > 1 ? lone({ arms: [[0, 0, b.n]] }, E.e.at(-1) - b.n).flatMap((d) => { const h = (Math.asin(HALF / Rb) * 180) / Math.PI; return [{ a: back + d - h, on: 1 }, { a: back + d + h, on: 1 }]; }) : [];
    const mine = b.pairs.map((p, i) => ({ ...polarOf([b.d - p[0], -p[1]], back), on: i % 2 ? 0 : 1 - near }));
    atom(g, look, b.el, { at: b.c, k, places: [...mine, ...kept], open, quiet: o.quiet, alpha: o.alpha });
    if (near > 0 && open > 0.5) share(g, look, M.core, at, b.el, b.c, { k, order: b.n, alpha: near * clamp(open * 2 - 1) * (o.alpha ?? 1), quiet: o.quiet });
  }
  return ends.map((e) => e.c);
}
const lone = (M, spare) => { const n = Math.round(spare / 2), away = M.arms.reduce((v, [, a, m = 1]) => add(v, polar(m, rad(a))), [0, 0]), back = Math.hypot(...away) > 0.1 ? (Math.atan2(-away[1], -away[0]) * 180) / Math.PI : 90; return n === 1 ? [back] : n === 2 ? [back - 52.25, back + 52.25] : range(n, (i) => back + (i - (n - 1) / 2) * 80); };
/** Where two open atoms overlap: both layers show through, and the shared electrons sit on the crossings. */
function share(g, look, a, A, b, B, { k = 1, order = 1, alpha: al = 1, quiet }) {
  const ra = of(a).r * k, rb = of(b).r * k, d = dist(A, B); if (d >= ra + rb || al < 0.01) return;
  const th = Math.atan2(B[1] - A[1], B[0] - A[0]), x = (d * d + ra * ra - rb * rb) / (2 * d), pa = Math.acos(clamp(x / ra, -1, 1)), pb = Math.acos(clamp((d - x) / rb, -1, 1)), arc = (c, r, m, h) => range(25, (i) => polar(r, m + lerp(-h, h, i / 24), c));
  g.with({ alpha: al }, () => {
    g.with({ clip: [...arc(A, ra, th, pa), ...arc(B, rb, th + Math.PI, pb)] }, () => {
      g.circle(A, ra, { fill: mix(tint(look, a, quiet), tint(look, b, quiet), 0.42) });
      for (const [c, el] of [[A, a], [B, b]]) { const m = of(el).rings.at(-1) * k; g.circle(c, m, { stroke: tint(look, el, quiet), thick: 2 * RIM * k, alpha: 0.5 }).circle(c, m - RIM * k, { stroke: look.edge, width: 1, alpha: 0.75 }); }
    });
    g.poly([...arc(A, ra, th, pa), ...arc(B, rb, th + Math.PI, pb)], { stroke: look.edge, width: 1.3 });
    for (const p of bond(a, b, order).pairs) electron(g, look, add(A, twist([p[0] * k, p[1] * k], th)), BEAD * k);
  });
}

// ---- 3. An atom, shut
// three flat tones and a spot of light, like a printed ball. Few pixels, few shapes.
function shell(g, look, c, r, at = [0, 0]) {
  const s = r / g.px;
  if (s < 2.6) return g.circle(at, r, { fill: c, stroke: look.edge, width: 0.5, alpha: 0.95 });
  g.circle(at, r, { fill: deep(look, c, 0.4) }).circle(add(at, [-r * 0.085, -r * 0.1]), r * 0.86, { fill: c });
  if (s > 5) g.circle(add(at, [-r * 0.23, -r * 0.27]), r * 0.55, { fill: shade(c, 0.13) }).ellipse(add(at, [-r * 0.42, -r * 0.46]), r * 0.17, r * 0.1, { fill: look.cream, alpha: 0.88 }, -0.75);
  return g.circle(at, r, { stroke: look.edge, width: s < 9 ? 0.8 : 1.2 });
}
/** One closed atom or ion. at, then k. o: quiet, alpha, color, sign (true marks Na+ and Cl- with their charge; atoms without a charge stay plain). */
export function ball(g, look, el, at, k = 1, o = {}) {
  const E = of(el), r = E.r * k, [x0, y0, x1, y1] = g.env.view; if (at[0] + r < x0 || at[0] - r > x1 || at[1] + r < y0 || at[1] - r > y1) return g;
  return g.with({ alpha: o.alpha }, () => { shell(g, look, o.color ?? tint(look, E, o.quiet), r, at); if (o.sign && E.charge) sign(g, look, at, r * 0.42, E.charge); });
}
/** A plus or a minus. n above 0 is plus. r is its half width. */
export function sign(g, look, at, r, n, o = {}) { const c = o.color ?? look.cream, L = [[[at[0] - r, at[1]], [at[0] + r, at[1]]], ...(n > 0 ? [[[at[0], at[1] - r], [at[0], at[1] + r]]] : [])]; return g.line(L, { stroke: look.edge, thick: r * 0.5 + 2.4 * g.px, alpha: o.alpha }).line(L, { stroke: c, thick: r * 0.5, alpha: o.alpha }); }
const WATER = 52.25; // half of 104.5 degrees
/** core, then arms: [element, direction in degrees on a flat page, pairs shared]. solid gives the true directions in space. */
export const MOL = {
  water: { core: "O", arms: [["H", WATER], ["H", -WATER]] }, hydrogen: { core: "H", arms: [["H", 0]] }, oxygen: { core: "O", arms: [["O", 0, 2]] }, nitrogen: { core: "N", arms: [["N", 0, 3]] },
  carbonDioxide: { core: "C", arms: [["O", 0, 2], ["O", 180, 2]] }, carbonMonoxide: { core: "C", arms: [["O", 0, 3]] }, hydrogenChloride: { core: "Cl", arms: [["H", 0]] }, hydroxide: { core: "O", arms: [["H", 0]] },
  methane: { core: "C", arms: [["H", 45], ["H", 135], ["H", 225], ["H", 315]], solid: [[1, 1, 1], [-1, 1, -1], [-1, -1, 1], [1, -1, -1]] },
  ammonia: { core: "N", arms: [["H", 0], ["H", 90], ["H", 180]], solid: [[0.94, 0, -0.34], [-0.47, 0.81, -0.34], [-0.47, -0.81, -0.34]] },
  hydronium: { core: "O", arms: [["H", 0], ["H", 120], ["H", 240]], solid: [[0.96, 0, -0.28], [-0.48, 0.83, -0.28], [-0.48, -0.83, -0.28]] },
};
const built = new Map(), norm = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
const solidOf = (name) => { if (typeof name !== "string") return name; if (!built.has(name)) { const M = MOL[name], atoms = [{ el: M.core, p: [0, 0, 0] }], bonds = []; M.arms.forEach(([el, a, n = 1], i) => { const v = M.solid ? norm(M.solid[i]) : [Math.cos(rad(a)), Math.sin(rad(a)), 0], d = bond(M.core, el, n).d; atoms.push({ el, p: v.map((q) => q * d) }); bonds.push([0, i + 1]); }); built.set(name, { atoms, bonds }); } return built.get(name); };
/** A molecule of closed balls. name: any in MOL, or { atoms: [{ el, p: [x, y, z] }], bonds: [[i, j]] } such as chain(4) or SUGAR. at is the middle of its first atom
 *  (mid: true uses the middle of the whole thing). turn: degrees on the page, or a list like [["x", 30], ["z", 80]] to turn it in space (see tumble).
 *  quiet 0-1 fades it into a crowd. own: index of an atom that keeps its full color. alpha. */
export function molecule(g, look, name, { at = [0, 0], k = 1, turn = 0, quiet = 0, own = -1, alpha: al, mid } = {}) {
  const { atoms, bonds } = solidOf(name), T = typeof turn === "number" ? [["z", turn]] : turn, [x0, y0, x1, y1] = g.env.view, reach = 420 * k * (atoms.length > 6 ? 3 : 1), box = [[x0 - 9, y0 - 9], [x1 + 9, y0 - 9], [x1 + 9, y1 + 9], [x0 - 9, y1 + 9]];
  if (at[0] + reach < x0 || at[0] - reach > x1 || at[1] + reach < y0 || at[1] - reach > y1 || al < 0.01) return g;
  const c = mid ? [0, 1, 2].map((j) => atoms.reduce((s, a) => s + a.p[j], 0) / atoms.length) : [0, 0, 0], P = atoms.map((a, i) => { const q = turned(a.p.map((v, j) => v - c[j]), T); return { i, el: a.el, r: of(a.el).r, q, s: [at[0] + q[0] * k, at[1] + q[1] * k] }; }), order = [...P].sort((a, b) => a.q[2] - b.q[2] || a.i - b.i), done = new Set();
  return g.with({ alpha: al }, () => { for (const a of order) {
    const col = tint(look, a.el, a.i === own ? 0 : quiet), tiny = (a.r * k) / g.px < 4; let clips = [], seams = [];
    if (!tiny) for (const [i, j] of bonds) { const o = i === a.i ? P[j] : j === a.i ? P[i] : null; if (!o || !done.has(o.i)) continue; // two balls run into each other: cut the nearer one along the ring where they meet
      const v = a.q.map((w, n) => w - o.q[n]), d = Math.hypot(...v), x = (d * d + o.r * o.r - a.r * a.r) / (2 * d), h = Math.sqrt(Math.max(0, o.r * o.r - x * x)), f = Math.hypot(v[0], v[1]) / d, z = v[2] / d, hid = (z * (d - x)) / (h * f || 1e-9); if (hid > 0.98) continue; // the ring is behind the nearer ball
      const u = [v[0] / d / f, v[1] / d / f], n = perp(u), m = [o.s[0] + (v[0] / d) * x * k, o.s[1] + (v[1] / d) * x * k], w0 = Math.asin(clamp(hid, 0, 1)), arc = range(17, (q) => { const w = lerp(w0, Math.PI - w0, q / 16); return add(add(m, n, Math.cos(w) * h * k), u, -Math.sin(w) * z * h * k); }), far = -3 * a.r * k;
      clips.push([box, [...arc, add(arc[16], u, far), add(arc[0], u, far)]]); seams.push(arc); }
    const paint = (l) => (l < clips.length ? g.with({ clip: clips[l], rule: "evenodd" }, () => paint(l + 1)) : shell(g, look, col, a.r * k, a.s)); paint(0);
    for (const s of seams) g.line(s, { stroke: look.edge, width: 1.1, cap: "butt" });
    done.add(a.i);
  } });
}
/** A straight oily chain of n carbons with all its hydrogens: 1 is methane, 8 is in gasoline, 25 or so is candle wax. For molecule(). */
export const chain = (n) => { const d = bond("C", "C").d, h = bond("C", "H").d, atoms = [], bonds = [], hang = (i, v) => { atoms.push({ el: "H", p: atoms[i].p.map((q, j) => q + norm(v)[j] * h) }); bonds.push([i, atoms.length - 1]); }; for (let i = 0; i < n; i++) { atoms.push({ el: "C", p: [(i - (n - 1) / 2) * d * 0.83, (i % 2 ? -1 : 1) * d * 0.28, 0] }); if (i) bonds.push([i - 1, i]); } for (let i = 0; i < n; i++) { const s = i % 2 ? -1 : 1; hang(i, [0, s * 0.58, 0.81]); hang(i, [0, s * 0.58, -0.81]); if (!i) hang(i, [-0.83, -s * 0.56, 0]); if (i === n - 1) hang(i, [0.83, -s * 0.56, 0]); } return { atoms, bonds }; };
/** Table sugar, C12 H22 O11, true in every atom and laid nearly flat: a ring of six and a ring of five, joined by one oxygen. For molecule(). */
export const SUGAR = (() => {
  const atoms = [], bonds = [], put = (el, p, to) => { atoms.push({ el, p }); if (to != null) bonds.push([to, atoms.length - 1]); return atoms.length - 1; }, off = (i, el, v) => put(el, atoms[i].p.map((q, j) => q + norm(v)[j] * bond(atoms[i].el, el).d), i), arm = (i, v) => { const o = off(i, "O", v); off(o, "H", [v[0] + v[1] * 0.9, v[1] - v[0] * 0.9, v[2]]); };
  const tip = (i, v) => { const c = off(i, "C", v), n = [-v[1], v[0]]; off(c, "H", [n[0], n[1], 0.9]); off(c, "H", [n[0], n[1], -0.9]); arm(c, [v[0] - n[0] * 0.6, v[1] - n[1] * 0.6, 0]); };
  const bridge = put("O", [0, -70, 0]), six = range(6, (i) => put(i === 1 ? "O" : "C", [-355 + 182 * Math.cos(rad(i * 60)), 182 * Math.sin(rad(i * 60)), i % 2 ? 40 : -40])), five = range(5, (i) => put(i === 1 ? "O" : "C", [330 + 155 * Math.cos(rad(180 + i * 72)), 155 * Math.sin(rad(180 + i * 72)), 0]));
  six.forEach((a, i) => bonds.push([a, six[(i + 1) % 6]])); five.forEach((a, i) => bonds.push([a, five[(i + 1) % 5]])); bonds.push([bridge, six[0]], [bridge, five[0]]);
  const out = (i, w) => { const a = rad(i * 60); return [Math.cos(a), Math.sin(a), w]; }, side = (i, w) => { const a = rad(180 + i * 72); return [Math.cos(a), Math.sin(a), w]; };
  off(six[0], "H", [0.2, 0.7, -0.7]); tip(six[2], out(2, 0.3)); off(six[2], "H", out(2, -1.6)); for (const i of [3, 4, 5]) { arm(six[i], out(i, i % 2 ? 0.5 : -0.5)); off(six[i], "H", out(i, i % 2 ? -1.8 : 1.8)); }
  tip(five[0], [-0.35, 0.9, 0.35]); tip(five[2], side(2, 0.3)); off(five[2], "H", side(2, -1.6)); for (const i of [3, 4]) { arm(five[i], side(i, i % 2 ? 0.5 : -0.5)); off(five[i], "H", side(i, i % 2 ? -1.8 : 1.8)); }
  return { atoms, bonds };
})();
/** The weak pull between a hydrogen and the oxygen of another molecule: a short row of ink dots from a to b. */
export function pull(g, look, a, b, o = {}) { const n = o.n ?? 4, r = o.r ?? 1.7 * g.px; return g.with({ alpha: o.alpha }, () => { for (let i = 0; i < n; i++) g.circle([lerp(a[0], b[0], (i + 0.5) / n), lerp(a[1], b[1], (i + 0.5) / n)], r, { fill: o.color ?? look.ink }); }); }

// ---- 4. Crowds. All of them are the same every time: positions come from the index i, movement from the clock t.
// Never multiply t by a number that the reader or the scroll can change (a temperature, say): after a minute on the page the whole crowd would leap.
// Keep every speed fixed. Let heat change how far things move (shiver), how many have come loose, or how long a streak is.
export const ICE = 316, SALT = 186; // between neighboring oxygens in ice as drawn here, and between neighboring ions in salt (touching, to true scale)
/** One layer of ice: six-sided rings. Each hydrogen points at a neighbor, one to a link, as in the real crystal, so half the molecules point one of theirs away from us.
 *  Gives a list of { at, turn, i } at k 1, centered on 0,0 (multiply at by your k), for molecule(g, look, "water", ...). The list also has .links: pairs of
 *  indexes that hold each other. The clear space down the middle of each ring is what melting closes up. */
export function iceSheet(cols, rows) {
  const a = ICE, list = [], id = new Map(), W = a * Math.sqrt(3), y0 = -((rows - 1) * 1.5 * a) / 2, x0 = -(cols * W) / 2, ang = (p, q) => (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, links = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols * 2; c++) { const at = [x0 + (c + 0.5) * (W / 2) + (r % 2 ? W / 2 : 0), y0 + r * 1.5 * a + (c % 2 ? -1 : 1) * a * 0.25]; id.set(r + "," + c, list.length); list.push({ at, i: list.length, r, c }); }
  for (const m of list) { // every zigzag row points along itself, and the ones that dip point down to the next row as well
    const s = hash(m.r, 5) > 0.5 ? 1 : -1, next = add(m.at, [s * (W / 2), (m.c % 2 ? 1 : -1) * a * 0.5]), one = ang(m.at, next), two = m.c % 2 ? null : 90; m.turn = two == null ? [["z", WATER], ["x", -78], ["z", one]] : [["z", (one + two) / 2 + (Math.abs(one - two) > 180 ? 180 : 0)]];
    const n = id.get(m.r + "," + (m.c + 1)); if (n != null) links.push([m.i, n]); if (!(m.c % 2)) { const b = id.get(m.r + 1 + "," + (m.c + (m.r % 2 ? 1 : -1))); if (b != null) links.push([m.i, b]); }
  }
  return Object.assign(list, { links });
}
/** One face of a salt crystal: [{ at, el, c, r }] at k 1, corner ion (chloride) at 0,0, growing right and down. */
export const saltSheet = (cols, rows) => range(cols * rows, (n) => { const c = n % cols, r = Math.floor(n / cols); return { at: [c * SALT, r * SALT], el: (c + r) % 2 ? "Na+" : "Cl-", c, r }; });
/** A solid block of salt in a space (see engine/solid.mjs), n = [across, deep, high] ions, its base centered on at. w needs scale: k.
 *  gone(x, y, z) hides an ion. Only the ions you could see are painted. sign: true marks the charges. */
export function saltBlock(w, look, { at = [0, 0, 0], n = [6, 4, 5], k = 1, gone, quiet, sign: marks } = {}) {
  for (let x = 0; x < n[0]; x++) for (let y = 0; y < n[1]; y++) for (let z = 0; z < n[2]; z++) {
    if (gone?.(x, y, z)) continue; const inner = x > 1 && x < n[0] - 2 && y > 1 && y < n[1] - 2 && z > 0 && z < n[2] - 2; if (inner && !gone) continue;
    const q = [at[0] + (x - (n[0] - 1) / 2) * SALT, at[1] + (y - (n[1] - 1) / 2) * SALT, at[2] + (z + 0.6) * SALT]; w.paint(q, (() => { const p = w.p(q), el = (x + y + z) % 2 ? "Na+" : "Cl-"; return () => ball(w.g, look, el, p, k, { quiet, sign: marks }); })());
  }
  return w;
}
/** Points packed loosely inside a shape, for a liquid or a powder. inside(p) says yes or no, box is [x, y, w, h], gap the least distance. Work it out once, outside draw. */
export function pack(inside, [x, y, w, h], gap, seed = 1) { const out = []; for (let i = 0; i < 9000; i++) { const p = [x + hash(i, seed) * w, y + hash(i, seed + 1) * h]; if (inside(p) && out.every((q) => dist(p, q) > gap)) out.push(p); } return out; }
/** How far molecule i is from its place just now, [x, y], as it trembles. far: the size of the tremble, free to change with heat. */
export const shiver = (i, t, far = 1, seed = 0) => [wobble(t * 7 + i * 3.1, seed + 1) * far, wobble(t * 7 + i * 2.7, seed + 3) * far];
/** A gas molecule in a box: straight lines and square bounces for ever. box [x, y, w, h]. v: units a second, fixed for each molecule (see above). */
export const bounce = (i, t, [x, y, w, h], v = 60, seed = 0) => { const a = hash(i, seed + 3) * TAU, fold = (p, L) => { const m = ((p % (2 * L)) + 2 * L) % (2 * L); return m > L ? 2 * L - m : m; }; return [x + fold(hash(i, seed) * w + Math.cos(a) * v * t, w), y + fold(hash(i, seed + 1) * h + Math.sin(a) * v * t, h)]; };
/** Typical speed of a gas molecule in meters a second. T in degrees Celsius, mass from EL (water is 18, oxygen gas 32). */
export const speed = (T, mass) => Math.sqrt((3 * 8.314 * (T + 273.15)) / (mass / 1000));
/** A slow turn in space for molecule i. pace 1 is lazy, 3 lively. */
export const tumble = (i, t = 0, pace = 1, seed = 0) => [["x", hash(i, seed + 11) * 360 + t * pace * (20 + 26 * hash(i, seed + 12))], ["y", hash(i, seed + 13) * 360 + t * pace * 23], ["z", hash(i, seed + 14) * 360 + t * pace * (hash(i, seed + 15) - 0.5) * 60]];

// ---- 5. Glass. Each shape gives { wall: the outline from one lip round to the other, thick, open }. Paint glass(part: "back"), then what is inside, then glass(part: "front").
const mirrored = (L, x) => [...L, ...[...L].reverse().slice(L.at(-1)[0] === 0 ? 1 : 0).map(([a, b]) => [-a, b])].map(([a, b]) => [x + a, b]);
/** A round flask. at: the middle of its bulb. r: radius. neck: half its width. tall: length of the neck. */
export const flask = ({ at, r, neck = r * 0.2, tall = r * 0.95, thick = r * 0.035 }) => { const top = at[1] - r, a0 = Math.asin(neck / r) + 0.3, b = [-r * Math.sin(a0), at[1] - r * Math.cos(a0)]; return { at, r, thick, open: "top", glints: [[0.12, 0.3], [0.33, 0.37]], mouth: [at[0], top - tall, neck], wall: mirrored([[-neck - thick, top - tall], [-neck, top - tall + thick * 1.6], ...cubic([-neck, top - tall * 0.3], [-neck, top + r * 0.02], [b[0] + r * 0.16, b[1] - r * 0.09], b, 12), ...range(31, (i) => { const q = lerp(a0, Math.PI, (i + 1) / 31); return [i === 30 ? 0 : -r * Math.sin(q), at[1] - r * Math.cos(q) - (q > 2.7 ? 0 : 0)]; })], at[0]) }; };
/** A flat-bottomed flask with sloping sides. at: the middle of its base. w: half its width there. h: full height. */
export const cone = ({ at, w, h, neck = w * 0.32, thick = w * 0.06 }) => ({ at, thick, open: "top", glints: [[0.07, 0.17], [0.2, 0.31]], mouth: [at[0], at[1] - h, neck], wall: mirrored([[-neck - thick, at[1] - h], [-neck, at[1] - h + thick * 1.6], ...cubic([-neck, at[1] - h * 0.76], [-neck, at[1] - h * 0.66], [-neck - w * 0.05, at[1] - h * 0.62], [-neck - (w - neck) * 0.14, at[1] - h * 0.56], 8), ...cubic([-w * 0.96, at[1] - h * 0.1], [-w * 1.02, at[1] - h * 0.03], [-w * 0.98, at[1]], [-w * 0.86, at[1]], 8), [0, at[1]]], at[0]) });
/** A beaker, tumbler or test tube. at: the middle of its base. w: half width. h: height. round: radius of the bottom corners (round: w makes a test tube). flare: how much wider the top is. */
export const beaker = ({ at, w, h, round = w * 0.16, flare = 0, thick = w * 0.06 }) => ({ at, thick, open: "top", glints: [[0.06, 0.2], [0.22, 0.24]], mouth: [at[0], at[1] - h, w + flare], wall: mirrored([[-w - flare - thick * 0.7, at[1] - h], [-w - flare, at[1] - h + thick * 1.4], ...range(9, (i) => { const a = Math.PI + (-i / 8) * (Math.PI / 2); return [-w + round + round * Math.cos(a), at[1] - round + round * Math.sin(a)]; }), [0, at[1]]], at[0]) });
/** A bell jar standing on the table, open below, with a glass knob. at: the middle of its base. w: half width. h: height to the top of the dome. */
export const jar = ({ at, w, h, thick = w * 0.022 }) => ({ at, thick, open: "bottom", glints: [[0.1, 0.24], [0.28, 0.31], [0.82, 0.88]], knob: [at[0], at[1] - h], wall: mirrored([[-w - thick * 1.4, at[1]], [-w, at[1] - thick * 2], ...range(33, (i) => { const a = Math.PI + (i / 32) * (Math.PI / 2); return [i === 32 ? 0 : w * Math.cos(a), at[1] - h + w * 0.8 + w * 0.8 * Math.sin(a)]; })], at[0]) });
/** A glass pipe along points, wide across. Its two walls, for glass(). Pass the points through through() or cubic() first, or it bends in corners. */
export const pipe = (pts, wide, thick = wide * 0.1) => { const side = (s) => pts.map((p, i) => { const u = unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])); return add(p, perp(u), (s * wide) / 2); }), a = side(1), b = side(-1); return { thick, open: "both", line: pts, wall: [...a, ...[...b].reverse()], walls: [a, b] }; };
/** The left and right wall at height y. */
export function widthAt(V, y) { const xs = []; for (let i = 1; i < V.wall.length; i++) { const [a, b] = [V.wall[i - 1], V.wall[i]]; if (a[1] <= y !== b[1] <= y) xs.push(lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1]))); } return xs.length > 1 ? [Math.min(...xs), Math.max(...xs)] : [V.at[0], V.at[0]]; }
/** Paints a vessel, any { wall, thick } you make yourself too. part: "back" (the tint of the glass behind) or "front" (its wall, rim and glints). glints: [[from, to], ...] along the wall, 0 to 1. */
export function glass(g, look, V, { part, alpha: a = 1, glints = V.glints ?? [[0.1, 0.26]], fill = 0.3 } = {}) {
  if (part !== "front") g.poly(V.wall, { fill: alpha(look.glass, fill), alpha: a });
  if (part === "back") return g;
  return g.with({ alpha: a }, () => {
    for (const w of V.walls ?? [V.wall]) { g.line(w, { stroke: look.edge, thick: V.thick + 2.2 * g.px }).line(w, { stroke: mix(look.glass, look.water, 0.16), thick: V.thick }).line(w, { stroke: look.cream, thick: V.thick * 0.3, alpha: 0.8 }); }
    if (V.knob) g.circle(add(V.knob, [0, -V.thick * 3.4]), V.thick * 3.2, { fill: g.radial(add(V.knob, [0, -V.thick * 3.4]), V.thick * 3.4, [[0, look.cream], [0.5, look.glass], [1, mix(look.glass, look.water, 0.5)]], add(V.knob, [-V.thick, -V.thick * 4.6])), stroke: look.edge, width: 1.2 });
    const L = length(V.wall), mid = V.wall.reduce((s, p) => add(s, p, 1 / V.wall.length), [0, 0]);
    for (const [t0, t1] of glints) g.line(range(17, (i) => { const q = along(V.wall, lerp(t0, t1, i / 16)), n = perp(q.dir), s = Math.sign((mid[0] - q.p[0]) * n[0] + (mid[1] - q.p[1]) * n[1]) || 1; return add(q.p, n, s * V.thick * 2.6); }), { stroke: look.cream, thick: V.thick * 0.95, alpha: 0.72 });
  });
}
/** What a vessel holds, up to the height `level` (a y). color, strength 0-1. t makes the surface move. Put things in the liquid after this and before glass(part: "front"). */
export function liquid(g, look, V, { level, color = look.water, strength = 0.62, t = 0, calm = 1, alpha: a = 1 } = {}) {
  const [l, r] = widthAt(V, level), low = Math.max(...V.wall.map((p) => p[1])); if (r - l < 1 || a < 0.01) return g;
  const top = range(25, (i) => { const u = i / 24; return [lerp(l, r, u), level + (1 - calm) * 5 * Math.sin(Math.PI * u) * wobble(u * 5 + t * 2.4, 3)]; }), under = V.wall.filter((p) => p[1] > level), body = [...top, ...(V.wall[0][0] < V.wall.at(-1)[0] ? [...under].reverse() : under)];
  g.poly(body, { fill: g.linear([0, level], [0, low], [[0, alpha(shade(color, 0.12), strength * 0.85)], [1, alpha(shade(color, -0.1), strength)]]), alpha: a });
  return g.with({ alpha: a }, () => g.ellipse([(l + r) / 2, level], (r - l) / 2, Math.max(1.2 * g.px, (r - l) * 0.035), { fill: shade(color, 0.42), alpha: 0.6 * calm }).line(top, { stroke: shade(color, 0.55), width: 1.6 }));
}

// ---- 6. On the table
/** A flame standing on `at`. h: its height. lit 0-1. t flickers it. Painted solid, so it reads on pale paper, with light around it on the night color. */
export function flame(g, look, at, h, { t = 0, lit = 1, glow = 0, wide = 1 } = {}) {
  if (lit < 0.02) return g; const H = h * lit * (1 + 0.035 * wobble(t * 5, 8)), w = h * 0.215 * wide * (0.4 + 0.6 * lit), lean = (u) => w * 0.34 * u * u * wobble(t * 1.7 + u * 0.8, 4);
  const drop = (s, up, y0 = 0) => { const hw = (u) => Math.sin(Math.PI * Math.min(1, u ** 0.62)) ** 0.86 * w * s, L = range(45, (i) => (i / 44) ** 1.9), y = (u) => at[1] + y0 - u * H * up; return [...L.map((u) => [at[0] + lean(u * up) - hw(u), y(u)]), ...[...L].reverse().map((u) => [at[0] + lean(u * up) + hw(u), y(u)])]; };
  if (glow) g.glow(add(at, [0, -H * 0.5]), h * 1.9, look.flame, 0.34 * glow * lit).glow(add(at, [0, -H * 0.5]), h * 0.9, look.flame, 0.4 * glow * lit);
  g.poly(drop(1, 1, h * 0.03), { fill: mix(look.flame, look.oxygen, 0.42), stroke: mix(look.oxygen, look.edge, 0.4), width: 1.1 }).poly(drop(0.8, 0.9, h * 0.02), { fill: look.flame }).poly(drop(0.56, 0.76, h * 0.01), { fill: mix(look.flame, look.cream, 0.62) });
  return g.poly(drop(0.3, 0.32, h * 0.02), { fill: mix(look.flame, look.oxygen, 0.55), alpha: 0.55 }).with({ clip: drop(1, 1, h * 0.03) }, () => g.ellipse(add(at, [0, h * 0.02]), w * 1.2, h * 0.1, { fill: mix(look.nitrogen, look.water, 0.35), alpha: 0.8 }));
}
/** A candle. at: the middle of its foot. w: half width, h: height of the wax. burn: height of the flame. */
export function candle(g, look, { at, w = 30, h = 220, burn = h * 0.5, t = 0, lit = 1, glow = 0, flameless } = {}) {
  const c = look.wax, y = at[1] - h, x = at[0]; g.shadow(add(at, [w * 0.5, 0]), w * 2.4, w * 0.34, 0.45);
  g.poly([[x - w, y + 3], [x + w, y + 3], ...range(17, (i) => [x + w * Math.cos((i / 16) * Math.PI), at[1] - w * 0.14 + w * 0.16 * Math.sin((i / 16) * Math.PI)])], { fill: g.linear([x - w, 0], [x + w, 0], [[0, shade(c, 0.1)], [0.3, shade(c, 0.35)], [0.62, c], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1.3 });
  g.ellipse([x, y + 3], w, w * 0.2, { fill: mix(shade(c, 0.35), look.flame, 0.22 * lit), stroke: look.edge, width: 1.1 }).ellipse([x, y + 3], w * 0.62, w * 0.11, { fill: mix(c, look.flame, 0.35 * lit), alpha: 0.8 });
  for (const [u, L, q] of [[-0.74, 0.2, 0.15], [-0.38, 0.09, 0.13], [0.62, 0.3, 0.16]]) { const rim = (v) => y + 3 + w * 0.2 * Math.sqrt(1 - v * v), e = y + h * L, p = [[x + (u - q * 1.5) * w, rim(u - q * 1.5)], ...cubic([x + (u - q * 1.5) * w, rim(u - q * 1.5)], [x + (u - q) * w, rim(u) + 4], [x + (u - q * 0.7) * w, e - h * L * 0.4], [x + (u - q) * w, e - q * w], 8), ...range(9, (i) => [x + u * w - Math.cos((i / 8) * Math.PI) * q * w, e - q * w + Math.sin((i / 8) * Math.PI) * q * w * 1.3]), ...cubic([x + (u + q) * w, e - q * w], [x + (u + q * 0.7) * w, e - h * L * 0.4], [x + (u + q) * w, rim(u) + 4], [x + (u + q * 1.5) * w, rim(u + q * 1.5)], 8)]; g.poly(p.map((v) => add(v, [w * 0.05, w * 0.02])), { fill: shade(c, -0.36), alpha: 0.5 }).poly(p, { fill: shade(c, u > 0 ? 0.12 : 0.5) }).line(p, { stroke: look.edge, width: 1 }); }
  if (!flameless) flame(g, look, [x, y - burn * 0.05], burn, { t, lit, glow });
  return g.line([[x, y + 4], [x + 0.5, y - burn * 0.07], [x + w * 0.09, y - burn * 0.15]], { stroke: look.edge, thick: Math.max(1.6, w * 0.11) });
}
/** A spirit lamp: a squat glass of fuel with a brass collar and a wick. at: the middle of its foot. s: 1 is 120 wide and 118 tall up to the wick. */
export function lamp(g, look, { at, s = 1, lit = 1, burn = 70, t = 0, glow = 0 } = {}) {
  return g.with({ at, scale: s }, () => {
    g.shadow([14, 0], 104, 13, 0.5); const V = { at: [0, 0], thick: 5, wall: mirrored([[-17, -82], [-20, -76], ...cubic([-24, -72], [-62, -66], [-68, -26], [-50, -5], 14), [-40, -2.5], [0, -2.5]], 0) };
    glass(g, look, V, { part: "back", fill: 0.45 }); liquid(g, look, V, { level: -42, color: look.nitrogen, strength: 0.5 }); g.line([[0, -76], [-3, -48], [6, -30], [-2, -14]], { stroke: shade(look.wax, -0.15), thick: 6 }); glass(g, look, V, { part: "front", glints: [[0.1, 0.26]] });
    for (const [y, w, h, c] of [[-94, 23, 15, 0], [-101, 17, 8, 0.1], [-111, 10, 11, -0.08]]) g.rect(-w, y, w * 2, h, { r: 2, fill: g.linear([-w, 0], [w, 0], [[0, shade(look.brass, -0.12 + c)], [0.28, shade(look.brass, 0.42 + c)], [0.55, shade(look.brass, c)], [1, shade(look.brass, -0.4 + c)]]), stroke: look.edge, width: 1.1 });
    g.line(range(9, (i) => [[-18 + i * 4.5, -92], [-18 + i * 4.5, -81]]), { stroke: look.edge, width: 0.8, alpha: 0.5 }).rect(-4.5, -120, 9, 11, { r: 2, fill: mix(look.wax, look.edge, 0.55 * lit), stroke: look.edge, width: 1 });
    flame(g, look, [0, -115], burn, { t, lit, glow, wide: 1.1 });
  });
}
/** An iron ring on three legs, to hold a vessel over a lamp. at: on the table, below the middle. w: half the ring. h: height of the ring. part "back" is the far leg and rim, "front" the rest. */
export function tripod(g, look, { at, w = 96, h = 290, part } = {}) {
  const [x, y] = at, c = look.iron, leg = (a, b, k) => g.line([a, b], { stroke: look.edge, thick: w * 0.095 + 2.2 * g.px }).line([a, b], { stroke: shade(c, k), thick: w * 0.095 }).line([add(a, [-w * 0.02, 0]), add(b, [-w * 0.02, 0])], { stroke: shade(c, k + 0.4), thick: w * 0.022, alpha: 0.7 }), band = (a0, a1, k) => { const p = range(25, (i) => { const a = lerp(a0, a1, i / 24); return [x + w * Math.cos(a), y - h + w * 0.1 * Math.sin(a)]; }); g.line(p, { stroke: look.edge, thick: w * 0.11 + 2.2 * g.px }).line(p, { stroke: shade(c, k), thick: w * 0.11 }); };
  if (part !== "front") { g.shadow([x + w * 0.2, y], w * 1.9, w * 0.17, 0.35); leg([x + w * 0.1, y - h - w * 0.06], [x + w * 0.16, y - w * 0.14], -0.3); band(Math.PI, TAU, -0.25); }
  if (part !== "back") { band(0, Math.PI, 0.08); leg([x - w * 0.94, y - h + w * 0.05], [x - w * 1.36, y], 0); leg([x + w * 0.94, y - h + w * 0.05], [x + w * 1.36, y], -0.1); }
  return g;
}
/** A cork, narrow end down. at: the middle of its top. w: half its width there. turn in degrees. */
export const cork = (g, look, { at, w = 30, h = 44, turn = 0 }) => g.with({ at, rot: rad(turn) }, () => { const s = [[-w, 0], [w, 0], [w * 0.82, h], [-w * 0.82, h]], c = mix(look.wood, look.wax, 0.45); g.poly(s, { fill: g.linear([-w, 0], [w, 0], [[0, shade(c, 0.1)], [0.35, shade(c, 0.26)], [1, shade(c, -0.24)]]), stroke: look.edge, width: 1.2 }); for (let i = 0; i < 16; i++) g.ellipse([(hash(i, 41) - 0.5) * 1.55 * w, (0.1 + 0.8 * hash(i, 42)) * h], w * (0.03 + 0.05 * hash(i, 43)), w * 0.03, { fill: shade(look.wood, -0.35), alpha: 0.6 }); });
/** A glass thermometer. at: the middle of its bulb. h: length of its scale. T: the reading in Celsius, between lo and hi. step: degrees between numbers. */
export function thermometer(g, look, { at, h = 240, w = 15, T = 20, lo = 0, hi = 100, step = 20 } = {}) {
  const [x, y] = at, up = (v) => y - w * 2 - ((v - lo) / (hi - lo)) * h, top = up(hi) - w * 1.5, c = look.sodium;
  g.rect(x - w, top, w * 2, y - top, { r: w, fill: mix(look.cream, look.glass, 0.4), stroke: look.edge, width: 1.3 }).circle(at, w * 1.5, { fill: mix(look.cream, look.glass, 0.4), stroke: look.edge, width: 1.3 }).rect(x - w + 1, y - w * 1.6, w * 2 - 2, w, { fill: mix(look.cream, look.glass, 0.4) });
  g.rect(x - w * 0.24, up(clamp(T, lo, hi)), w * 0.48, y - up(clamp(T, lo, hi)), { r: w * 0.2, fill: c }).circle(at, w * 1.08, { fill: shade(c, -0.1) }).ellipse([x - w * 0.35, y - w * 0.4], w * 0.28, w * 0.2, { fill: look.cream, alpha: 0.8 }, -0.7);
  const n = Math.round((hi - lo) / step); g.line(range(n * 2 + 1, (i) => { const v = up(lo + (i * step) / 2); return [[x + w * (i % 2 ? 0.62 : 0.42), v], [x + w * 0.9, v]]; }), { stroke: look.edge, width: 1 });
  for (let i = 0; i <= n; i++) g.type(String(lo + i * step), [x - w * 1.3, up(lo + i * step)], w * 1.05, { fill: look.ink, anchor: "right" });
  return g.line([[x - w * 0.62, top + w], [x - w * 0.62, y - w * 2.4]], { stroke: look.cream, thick: w * 0.18, alpha: 0.9 });
}
/** The table top, right across the page. y: where things stand. deep: height of its front edge. back: how far the surface runs away from us above y. */
export function table(g, look, y, { deep = 40, back = 26, alpha: a } = {}) {
  const [x0, , x1, y1] = g.env.view, w = x1 - x0 + 4, c = look.wood; if (y - back > y1) return g;
  return g.with({ alpha: a }, () => {
    g.rect(x0 - 2, y - back, w, back + deep * 0.36, { fill: g.linear([0, y - back], [0, y + deep * 0.36], [[0, shade(c, -0.05)], [1, shade(c, 0.24)]]) }).rect(x0 - 2, y + deep * 0.36, w, deep, { fill: g.linear([0, y], [0, y + deep * 1.4], [[0, shade(c, -0.1)], [1, shade(c, -0.34)]]) });
    const i0 = Math.floor(x0 / 90) - 3, n = Math.min(90, Math.ceil(w / 90) + 6); g.line(range(n, (j) => { const i = i0 + j, X = i * 90 + hash(i, 61) * 60, Y = y - back + (back + deep * 0.3) * hash(i, 62), L = 60 + 170 * hash(i, 63); return [[X, Y], [X + L, Y + 0.4]]; }), { stroke: shade(c, -0.3), width: 0.8, alpha: 0.6 }).line(range(n, (j) => { const i = i0 + j, X = i * 90 + hash(i, 64) * 80, Y = y + deep * (0.45 + 0.85 * hash(i, 65)); return [[X, Y], [X + 50 + 120 * hash(i, 66), Y]]; }), { stroke: shade(c, -0.5), width: 0.8, alpha: 0.6 });
    g.line([[[x0 - 2, y - back], [x1 + 2, y - back]], [[x0 - 2, y + deep * 0.36], [x1 + 2, y + deep * 0.36]], [[x0 - 2, y + deep * 1.36], [x1 + 2, y + deep * 1.36]]], { stroke: look.edge, width: 1.2 }).line([[x0 - 2, y + deep * 0.36 - 1.6 * g.px], [x1 + 2, y + deep * 0.36 - 1.6 * g.px]], { stroke: shade(c, 0.5), width: 1, alpha: 0.7 });
  });
}
