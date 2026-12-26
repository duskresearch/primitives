// A dome built of loose stones in rings, and the eye that goes around it. 100 units are 1 meter: it is 20 m across inside and 1 m thick.
// The eye looks at the middle of the floor. pitch 90 looks straight down on the dome, 0 looks from the side, and -90 looks straight up into it from below.
import { add, clamp, hash, lerp, phase, rad, range, spread, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { F } from "./parts.mjs";

export const IN = 1000, OUT = 1100, MID = 1050, TOP = 14;      // radius inside and outside, and how far the hole reaches from the top, in degrees
export const RINGS = 8, STEP = (90 - TOP) / RINGS, SLICES = 8;  // rings from the hole (0) to the base (7), and the slices it splits into
const N = (k) => (k < 0 ? 16 : k < 3 ? 16 : 32);                // stones in a ring. Ring -1 is the cap that closes the hole

// ---- Forces ------------------------------------------------------------------------------------------------------------------
const Q = 2.3, A = MID / 100, C0 = Math.cos(rad(TOP));          // tons for each square meter of dome 1 m thick
/** The force along a ring, at `phi` degrees from the top, in tons for each meter up the dome. Below zero its stones push together, above zero they are pulled apart.
 *  This is the usual result for a thin dome with an open top that carries only its own weight. */
export const hoop = (phi) => { const c = Math.cos(rad(phi)), s2 = 1 - c * c; return Q * A * ((C0 - c) / s2 - c); };
/** The same for a whole ring of stones, one step wide. */
export const ringTons = (phi) => hoop(phi) * A * rad(STEP);
/** Where the push turns into a pull: about 54 degrees from the top. */
export const TURN = (() => { let a = 30, b = 80; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; hoop(m) < 0 ? (a = m) : (b = m); } return a; })();

// ---- The fall ----------------------------------------------------------------------------------------------------------------
// With nothing around its base a dome splits into slices. Each slice leans on the others at the top, and its foot slides outward.
const at = (R, phi) => [R * Math.sin(rad(phi)), R * Math.cos(rad(phi))];
const FOOT = [IN, 0], HEAD = at(OUT, TOP), CHORD = Math.hypot(FOOT[0] - HEAD[0], HEAD[1]), LEAN = Math.asin(HEAD[1] / CHORD), LIP = at(IN, TOP);
/** Where a point [out, up] of a slice goes when the slice has turned by `a` (radians). Its head stays against the other heads, its foot stays on the floor. */
const slid = (a) => { const c = Math.cos(a), s = Math.sin(a), foot = HEAD[0] + CHORD * Math.cos(LEAN - a); return ([u, z]) => [foot + (u - FOOT[0]) * c - z * s, (u - FOOT[0]) * s + z * c]; };
const FLAT = (() => { let a = 0; while (slid(a)(LIP)[1] > 0) a += 0.002; return a; })(); // when the head reaches the floor
const LUNE = (() => { let U = 0, Z = 0, W = 0; for (let i = 0; i < 60; i++) for (let j = 0; j < 9; j++) { const phi = lerp(TOP, 90, (i + 0.5) / 60), psi = rad(((j + 0.5) / 9 - 0.5) * (360 / SLICES)), [u, z] = at(MID, phi), w = Math.sin(rad(phi)); U += w * u * Math.cos(psi); Z += w * z; W += w; } return [U / W, Z / W]; })(); // the middle of a slice's weight
const HEAVY = (Q * TAU * A * A * C0) / SLICES; // tons in one slice
/** The pull in a chain around the foot once the dome has split: each slice leans on the others at the top, and the chain has to hold its foot. In tons. */
export const TIE = ((HEAVY * (FOOT[0] - LUNE[0])) / HEAD[1]) * (SLICES / TAU);
const FALL = (() => { // one slice under gravity, with friction of 0.3 at its foot, worked out in small steps
  const c = LUNE, I = 330 ** 2, G = 981, out = [0.004]; let a = 0.004, v = 0; const d = 1e-4, mass = (q) => { const m = slid(q + d)(c), n = slid(q - d)(c); return ((m[0] - n[0]) ** 2 + (m[1] - n[1]) ** 2) / (4 * d * d) + I; }, up = (q) => (slid(q + d)(c)[1] - slid(q - d)(c)[1]) / (2 * d);
  for (let i = 1; i < 3000 && a < FLAT; i++) { const M = mass(a), dM = (mass(a + d) - mass(a - d)) / (2 * d); v += ((-G * up(a) * 0.7 - 0.5 * dM * v * v) / M) / 600; v = Math.max(v, 0.02); a += v / 600; if (i % 10 === 0) out.push(Math.min(a, FLAT)); }
  return [...out, FLAT];
})();
export const LASTS = (FALL.length - 1) / 60;
/** Where a point on the outside of the dome has got to: phi degrees from the top, q degrees around. */
export function carried(phi, q, turn) { let [m, z] = at(OUT, phi); const c = rad((Math.floor(q / (360 / SLICES)) + 0.5) * (360 / SLICES)), v = m * Math.sin(rad(q) - c); if (turn > 0) [m, z] = slid(turn)([m * Math.cos(rad(q) - c), z]); else m *= Math.cos(rad(q) - c); return [m * Math.cos(c) - v * Math.sin(c), m * Math.sin(c) + v * Math.cos(c), z]; }
/** How far a slice has turned, t seconds after the chain is cut. */
export const turned = (t) => { const u = clamp(t * 60, 0, FALL.length - 1), i = Math.min(FALL.length - 2, Math.floor(u)); return t <= 0 ? 0 : lerp(FALL[i], FALL[i + 1], u - i); };
/** The turn that slides each foot out by `d` units. */
export const cracked = (d) => LEAN - Math.acos(clamp((IN + d - HEAD[0]) / CHORD, -1, 1));

// ---- The eye -----------------------------------------------------------------------------------------------------------------
/** { yaw, pitch, dist, look: height of the point it looks at }. Page point of [right, away, up], and nearness to the eye. */
export function orbit({ yaw = 0, pitch = 25, dist = 4000, aim = 0 }) {
  const ca = Math.cos(rad(yaw)), sa = Math.sin(rad(yaw)), se = Math.sin(rad(pitch)), ce = Math.cos(rad(pitch));
  const parts = ([x, y, z]) => { const n = x * sa + y * ca, h = z - aim; return [x * ca - y * sa, n * se + h * ce, h * se - n * ce]; };
  const p = (v) => { const [a, b, w] = parts(v), k = dist / Math.max(60, dist - w); return [a * k, -b * k]; };
  const from = [-sa * ce * dist, -ca * ce * dist, se * dist + aim];
  return { p, from, near: (v) => -Math.hypot(v[0] - from[0], v[1] - from[1], v[2] - from[2]), scale: (v) => dist / Math.max(60, dist - parts(v)[2]), up: ce, pitch };
}
const LIGHT = (() => { const l = Math.hypot(0.62, 0.45, 0.8); return [-0.62 / l, -0.45 / l, 0.8 / l]; })();
export const SUN = [0.36, 0.34, -0.87];
const tone = (n, color, more = 0) => shade(color, lerp(-0.4, 0.14, clamp((n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2] + 0.55) / 1.55)) + more);
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mean = (l) => l.reduce((m, q) => [m[0] + q[0] / l.length, m[1] + q[1] / l.length, m[2] + q[2] / l.length], [0, 0, 0]);
const normal = ([a, b, c]) => { const u = minus(b, a), v = minus(c, a), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map((q) => q / l); };

// ---- The stones --------------------------------------------------------------------------------------------------------------
const WIDE = 205, reach = (f) => (Math.asin(Math.min(1, WIDE / (MID * Math.sin(rad(f))))) * 180) / Math.PI; // half the width of the first arch, and the angle it covers at f degrees from the top
/** Draw the dome.
 *  o: { eye: from orbit(), hole: 1 leaves the top open, spin: 0-1 how far one arch has been turned to sweep out the dome, ring: { k, fly, home, fan, z, up } one ring lifted out: fly draws it on its way, home leaves
 *       it in its place as well, fan: units each of its stones moves outward, z: units it is lifted, up: units it has moved up the page. body: false leaves the rest out, turn: how far the slices have turned,
 *       open: degrees cut away on each side of the front, inside: [{ near, paint }] things that stand in the dome, coffers: 0-1 } */
export function dome(g, look, o) {
  const { eye, hole = 1, spin = 1, ring = { home: true }, body = true, turn = 0, open = 0, inside = [], coffers = 1 } = o, list = [], move = turn > 0 ? slid(turn) : null, gap = ring.fly && !ring.home, joint = spin >= 1 ? 1 : phase(spin, 0, 0.12);
  const add1 = (k, i, f0, f1, sa, sb, left, right, a, color, fly) => { // u goes from 0 to 1 across the stone
    const sm = (sa(f0) + sb(f0)) / 2, slice = rad((Math.floor(sm / (360 / SLICES)) + 0.5) * (360 / SLICES)), n = N(k);
    const put = (R, f, u) => { let [m, z] = at(R, f); const q = rad(lerp(sa(f), sb(f), u)); let x = m * Math.cos(q), y = m * Math.sin(q); if (move) { const v = m * Math.sin(q - slice); [m, z] = move([m * Math.cos(q - slice), z]); x = m * Math.cos(slice) - v * Math.sin(slice); y = m * Math.sin(slice) + v * Math.cos(slice); } const out = fly ? ring.fan : 0; return [x + out * Math.cos(rad(sm)), y + out * Math.sin(rad(sm)), z + (fly ? ring.z : 0)]; };
    list.push({ k, i, put, f0, f1, a, fly, left, right, color: shade(color, 0.05 * spread(i * 13 + k * 41, 3)), near: eye.near(put(MID, (f0 + f1) / 2, 0.5)), slit: move && k >= 0 ? (i % (n / SLICES) === 0 ? -1 : (i + 1) % (n / SLICES) === 0 ? 1 : 0) : 0 });
  };
  for (let k = hole > 0.98 ? 0 : -1; k < RINGS; k++) {
    const n = N(k), one = 360 / n, f0 = k < 0 ? 0.01 : TOP + k * STEP, f1 = k < 0 ? TOP : f0 + STEP, a = k < 0 ? 1 - hole : 1, color = k % 2 ? look.slate : look.stone, mine = k === ring.k, here = body && (!mine || ring.home); if (a <= 0.01) continue;
    for (let i = 0; i < n; i++) {
      const s0 = i * one, s1 = s0 + one, c0 = 270 - open, c1 = 270 + open;
      if (mine && ring.fly) add1(k, i, f0, f1, () => s0, () => s1, true, true, 1, color, true);
      if (!here) continue;
      if (spin >= 1) { for (const [p, q] of open > 0 ? [[s0, Math.min(s1, c0)], [Math.max(s0, c1), s1]] : [[s0, s1]]) if (q - p > 0.05) add1(k, i, f0, f1, () => p, () => q, open > 0 && Math.abs((p || 360) - c1) <= 0.05, open > 0 && Math.abs(q - c0) <= 0.05, a, color); continue; }
      for (const B of [0, 180, 360]) { const lo = (f) => (k < 0 ? B : B - reach(f)), hi = (f) => (k < 0 ? B + 180 * spin : B + lerp(reach(f), 180 - reach(f), spin)), fm = (f0 + f1) / 2, left = lo(fm) > s0 - 0.3, right = hi(fm) < s1 + 0.3; if (Math.min(s1, hi(fm)) - Math.max(s0, lo(fm)) < 0.3) continue; add1(k, i, f0, f1, (f) => (left ? Math.min(lo(f), s1) : s0), (f) => (right ? Math.max(hi(f), s0) : s1), left, right, a, color); }
    }
  }
  // the stone that locks the first arch. It is wedged between both halves
  if (spin < 1) list.push({ key: true, near: eye.near([0, 0, MID]), a: 1 - hole, color: look.slate });
  list.push(...inside);
  list.sort((a, b) => a.near - b.near);
  const home = eye, far = { ...eye, p: (v) => { const q = home.p(v); return [q[0], q[1] - ring.up]; } };
  for (const s of list) s.paint ? s.paint() : g.with({ alpha: s.a }, () => {
    const { put, f0, f1, k, fly } = s, eye = fly ? far : home;
    const face = (pts, c, o2 = {}) => { const m = normal(pts); if (dot(m, minus(eye.from, mean(pts))) <= 0) return false; const fill = tone(m, c, o2.more ?? 0); g.poly(pts.map(eye.p), { fill, stroke: o2.line ? look.edge : fill, width: o2.line ? 0.8 : 0.7 }); return true; };
    if (s.key) { // parallel sides, and ends that follow the round hole
      const pt = (R, i, y) => { const w = (y * WIDE * R) / MID, e = Math.sqrt((R * Math.sin(rad(TOP))) ** 2 - w * w), x = lerp(-e, e, i / 8); return [x, w, Math.sqrt(R * R - x * x - w * w)]; }, side = (y) => [...range(9, (i) => pt(OUT, i, y)), ...range(9, (i) => pt(IN, 8 - i, y))];
      for (const y of [-1, 0]) for (let i = 0; i < 8; i++) { face([pt(OUT, i, y), pt(OUT, i + 1, y), pt(OUT, i + 1, y + 1), pt(OUT, i, y + 1)], s.color); face([pt(IN, i, y + 1), pt(IN, i + 1, y + 1), pt(IN, i + 1, y), pt(IN, i, y)], look.stone, { more: -0.24 }); }
      for (const y of [-1, 1]) if (y * (eye.from[1] - y * WIDE) > 0) g.poly(side(y).map(eye.p), { fill: tone([0, y, 0], s.color), stroke: look.edge, width: 0.8 }); return;
    }
    const inner = k < 0 ? shade(s.color, -0.1) : look.stone, cuts = fly ? range(9, (i) => i / 8) : N(k) < 20 ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1], loose = fly;
    const strip = (R, dir) => {
      const some = cuts.slice(1).map((b, i) => { const a = cuts[i], q = [put(R, f0, a), put(R, f0, b), put(R, f1, b), put(R, f1, a)]; return face(dir > 0 ? q.reverse() : q, dir > 0 ? s.color : inner, { more: dir > 0 ? 0 : -0.1 - 0.16 * (1 - f1 / 90) }); }).some(Boolean); if (!some) return false;
      const L = { stroke: look.edge, width: 0.8, alpha: 0.55 }; g.line([cuts.map((u) => eye.p(put(R, f0, u))), cuts.map((u) => eye.p(put(R, f1, u)))], L);
      for (const [u, open] of [[0, s.left], [1, s.right]]) g.line([put(R, f0, u), put(R, f1, u)].map(eye.p), { ...L, alpha: L.alpha * (open ? 1 : joint) }); return true;
    };
    const bow = (R, f, a, b) => range(9, (i) => put(R, f, lerp(a, b, i / 8))), line = { line: true };
    if (loose || k <= 0 || (gap && k === ring.k + 1)) face([...bow(OUT, f0, 0, 1), ...bow(IN, f0, 1, 0)], s.color, line);
    if (loose || k === RINGS - 1 || (gap && k === ring.k - 1)) face([...bow(OUT, f1, 1, 0), ...bow(IN, f1, 0, 1)], s.color, line);
    if (loose || s.left || s.slit === -1) face([put(IN, f1, 0), put(OUT, f1, 0), put(OUT, f0, 0), put(IN, f0, 0)], s.color, line);
    if (loose || s.right || s.slit === 1) face([put(IN, f0, 1), put(OUT, f0, 1), put(OUT, f1, 1), put(IN, f1, 1)], s.color, line);
    if (strip(IN, -1) && coffers > 0 && k >= 0) coffer(g, look, eye, put, f0, f1, coffers, inner);
    if (strip(OUT, 1)) pecks(g, [put(OUT, f0, 0), put(OUT, f0, 1), put(OUT, f1, 1), put(OUT, f1, 0)].map(eye.p), s.color, s.i + k * 40);
  });
}
/** A sunken panel on the inside of a stone, in two steps. */
function coffer(g, look, eye, put, f0, f1, a, color, j = 0) {
  const box = (m, R) => { const f = (f1 - f0) * m; return [put(R, f0 + f, m), put(R, f0 + f, 1 - m), put(R, f1 - f, 1 - m), put(R, f1 - f, m)]; }, m = [0.15, 0.27][j], lip = box(m, IN + 26 * j), deep = box(m, IN + 26 * (j + 1)), L = lip.map(eye.p);
  if (Math.hypot(L[0][0] - L[2][0], L[0][1] - L[2][1]) / g.px < 9 || dot(normal(lip), minus(eye.from, mean(lip))) <= 0) return; const base = mix(color, look.slate, 0.35 + 0.35 * j);
  g.with({ clip: L, alpha: j ? 1 : Math.min(1, a) }, () => {
    for (let i = 0; i < 4; i++) { const n = (i + 1) % 4, q = [lip[i], lip[n], deep[n], deep[i]]; g.poly(q.map(eye.p), { fill: tone(normal(q).map((v) => -v), base, -0.2) }); }
    g.poly(deep.map(eye.p), { fill: tone(normal(deep), base, -0.22 - 0.05 * j), stroke: look.edge, width: 0.6 }); if (!j) coffer(g, look, eye, put, f0, f1, 1, color, 1);
  });
  g.poly(L, { stroke: look.edge, width: 0.7, alpha: 0.7 * a });
}
function pecks(g, pts, color, seed) {
  const c = pts.reduce((a, p) => add(a, p, 1 / 4), [0, 0]), size = Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]))) / g.px; if (size < 30) return;
  const n = clamp(Math.round(size / 5), 5, 40), dark = [], pale = [];
  for (let i = 0; i < n; i++) { const u = 0.08 + 0.84 * hash(i, seed), v = 0.08 + 0.84 * hash(i, seed + 9), q = add(add(pts[0], [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]], u), [lerp(pts[3][0] - pts[0][0], pts[2][0] - pts[1][0], u), lerp(pts[3][1] - pts[0][1], pts[2][1] - pts[1][1], u)], v), l = (1 + 3 * hash(i, seed + 3)) * Math.max(1, g.px), t = -0.9 + 0.4 * spread(i, seed + 4); (i % 4 ? dark : pale).push([q, [q[0] + l * Math.cos(t), q[1] + l * Math.sin(t)]]); }
  g.with({ clip: pts }, () => g.line(dark, { stroke: shade(color, -0.45), width: 1, alpha: 0.4 }).line(pale, { stroke: shade(color, 0.7), width: 1.2, alpha: 0.8 }));
}

// ---- Around it ---------------------------------------------------------------------------------------------------------------
/** Points around the dome at `phi` degrees from the top, on radius R: page points from angle a to b. */
export const around = (eye, R, phi, a = 0, b = 360, n = 120, lift = 0) => range(n + 1, (i) => { const [u, z] = at(R, phi), q = rad(lerp(a, b, i / n)); return eye.p([u * Math.cos(q), u * Math.sin(q), z + lift]); });
/** The part of a ring you can see from outside, as angles [from, to] in degrees. */
export function facing(eye, phi, R = OUT) {
  const dir = (Math.atan2(eye.from[1], eye.from[0]) * 180) / Math.PI, D = Math.hypot(eye.from[0], eye.from[1]), s = Math.sin(rad(phi)), c = Math.cos(rad(phi)), k = (R - eye.from[2] * c) / (D * s || 1e-6); // the outside faces the eye where (eye - p) . n > 0
  const h = k <= -1 ? 180 : k >= 1 ? 0 : (Math.acos(k) * 180) / Math.PI; return [dir - h, dir + h];
}
/** The force in one ring, painted on the dome itself: as wide as the field's bands, bent around the stone, with marks that travel. o: { tons, inside, R, t, alpha, grow: 0-1 how far it has run around the ring, from the front to both sides } */
export function wrap(g, look, eye, phi, o) {
  const { tons, inside = false, R = inside ? IN - 2 : OUT + 3, t = 0, marks: show = true, alpha: a = 1, grow = 1 } = o, k = eye.scale([0, 0, R * Math.cos(rad(phi))]), w = Math.max(Math.abs(tons) * F, (1.6 * g.px) / k), deg = (u) => ((u / R) * 180) / Math.PI, color = tons > 0 ? look.pull : look.load, run = ([p, q]) => (grow >= 1 ? [p, q] : [lerp((p + q) / 2, p, grow), lerp((p + q) / 2, q, grow)]); if (a <= 0.01 || grow <= 0.01) return;
  const arcs = (more) => [-1, 1].map((q) => { const f = phi + q * deg(w / 2 + more), [from, to] = run(inside ? [90, 450] : facing(eye, f, R)); return { pts: around(eye, R, f, from, to, 100), full: to - from > 359.5, none: to - from < 1 }; });
  const paint = (more, fill) => { const [x, y] = arcs(more); if (y.none) return; if (x.full && y.full) g.poly([x.pts, y.pts], { fill, rule: "evenodd" }); else g.poly([...(x.none ? [] : x.pts), ...[...y.pts].reverse()], { fill }); };
  g.with({ alpha: a }, () => {
    paint((1.5 * g.px) / k, alpha(look.linen, 0.85)); paint(0, color); if (!show || (w * k) / g.px < 5) return;
    const [from, to] = run(inside ? [90, 450] : facing(eye, phi, R)), u = R * Math.sin(rad(phi)), n = Math.round((TAU * u) / Math.max(w * 2.1, 26)), step = 360 / n, h = w * 0.28, dq = ((h * 0.55) / u) * (180 / Math.PI), shift = ((t * 34) / u) * (180 / Math.PI), marks = [], put = (f, q) => { const [m, z] = at(R, f); return eye.p([m * Math.cos(rad(q)), m * Math.sin(rad(q)), z]); };
    for (let i = 0; i < n; i++) { const q = from + (((i * step + shift - from) % 360) + 360) % 360; const edge = Math.max(10, 2 * dq); if (to - from < 359.5 && (q > to - edge || q < from + edge)) continue; marks.push([put(phi - deg(h), q - dq), put(phi, q + dq), put(phi + deg(h), q - dq)]); }
    g.line(marks, { stroke: look.linen, thick: w * k * 0.13, alpha: 0.9, cap: "butt", join: "miter" });
  });
}
/** Ground around the dome, its shadow, and the paving inside. */
export function floor(g, look, eye, { shadow = 1, paving = 1, haze = 1, alpha: a = 1 }) {
  const disc = (r) => range(73, (i) => eye.p([r * Math.cos((i / 72) * TAU), r * Math.sin((i / 72) * TAU), 0])); if (a <= 0.01) return;
  g.with({ alpha: a }, () => {
    for (let i = 0; i < 48; i++) g.poly(disc(lerp(3000, 1180, i / 47)), { fill: mix(look.ground, look.earth, 0.5 * haze * (i / 47) ** 1.3) });
    if (shadow > 0) g.poly(hull([...disc(OUT), ...range(9).flatMap((k) => range(36, (i) => { const [u, z] = at(OUT, 90 - k * 10), q = (i / 36) * TAU, m = z / -SUN[2]; return eye.p([u * Math.cos(q) + SUN[0] * m, u * Math.sin(q) + SUN[1] * m, 0]); }))]), { fill: alpha(look.shadow, 0.2 * shadow) });
    if (paving > 0) for (let r = 4; r >= 0; r--) for (let i = 0; i < 32; i++) { const r0 = 200 + r * 160, r1 = r0 + 160, q0 = (i / 32) * TAU, q1 = ((i + 1) / 32) * TAU, c = shade(mix((i + r) % 2 ? look.stone : look.slate, look.earth, 0.2), -0.14 + 0.04 * spread(i + r * 32, 2)); g.poly([[r0, q0], [r1, q0], [r1, (q0 + q1) / 2], [r1, q1], [r0, q1], [r0, (q0 + q1) / 2]].map(([m, q]) => eye.p([m * Math.cos(q), m * Math.sin(q), 0])), { fill: c, stroke: look.edge, width: 0.5, alpha: paving }); }
    if (paving > 0) g.poly(disc(200), { fill: shade(mix(look.slate, look.earth, 0.2), -0.14), stroke: look.edge, width: 0.6, alpha: paving });
  });
}
/** The links of a chain around the dome. pos(q) gives the space point of the chain at q degrees, show(q) which links to draw. Each link keeps its place on the wall, so it turns away with it at the sides. */
export function links(g, look, eye, pos, show, n = 112) {
  const step = 360 / n, L = 62, c = look.iron, hi = shade(c, 0.6);
  for (const odd of [0, 1]) for (let i = odd; i < n; i += 2) {
    const q = (i + 0.5) * step; if (!show(q)) continue; const a = eye.p(pos(q - step / 2)), b = eye.p(pos(q + step / 2)), k = eye.scale(pos(q)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.74, d = L * 0.2 * k, h = L * 0.36 * k;
    g.with({ at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], rot: Math.atan2(b[1] - a[1], b[0] - a[0]) }, () => {
      if (odd) { const e = Math.max(0.1, l - d); for (const [y, stroke, thick] of [[0, look.edge, d + 2 * g.px], [0, shade(c, 0.05), d], [-d * 0.22, hi, d * 0.22]]) g.line([[-e, y], [e, y]], { stroke, thick }); return; }
      const w = Math.max(0.5, l - d / 2), y = h - d / 2, r = Math.min(w, y); for (const [stroke, thick] of [[look.edge, d + 2 * g.px], [c, d]]) g.rect(-w, -y, 2 * w, 2 * y, { r, stroke, thick });
      if (w > y) g.line([[-w + r, -y - d * 0.14], [w - r, -y - d * 0.14]], { stroke: hi, thick: d * 0.22, alpha: 0.7 });
    });
  }
}
/** Where a sunbeam through the hole lands, on the floor or on the inside of the dome. Returns { rim, spot } as space points. */
export function sunbeam(dir = SUN, n = 40) {
  const l = Math.hypot(...dir), d = dir.map((v) => v / l), [u, z] = at(IN, TOP);
  return range(n, (i) => { const q = (i / n) * TAU, a = [u * Math.cos(q), u * Math.sin(q), z], b = dot(a, d), far = -b + Math.sqrt(Math.max(0, b * b - (dot(a, a) - IN * IN))), low = d[2] < 0 ? -a[2] / d[2] : 1e9, m = Math.min(far, low); return { rim: a, spot: [a[0] + d[0] * m, a[1] + d[1] * m, a[2] + d[2] * m] }; });
}
export function hull(pts) { const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && c(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(s), ...half([...s].reverse())]; }
