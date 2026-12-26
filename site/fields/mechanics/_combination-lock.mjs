// The combination lock's geometry, and one painter used by every drawing of it.
// Page units in the plane of the discs: x right, y down, the shaft at [0, 0]. Depth runs away from you, from the dial to the back disc.
// Turns are radians, clockwise from the top. d: the dial and the front disc. m: the middle disc. b: the back disc.
import { TAU, add, clamp, lerp, phase, range, sub, turn as spin, unit } from "../../engine/math.mjs";
import { unit3 } from "../../engine/solid.mjs";
import { shade } from "../../engine/color.mjs";
import { bar, round } from "./_lever-lock.mjs";
import { PUSH, push } from "./parts.mjs";

export const N = 40, STEP = TAU / N, R = 66;             // numbers on the dial, the angle of one, the radius of a disc
const PEG = 44, PR = 6, WIDE = 2 * Math.asin(PR / PEG);  // where the pegs stand, how thick they are, the angle at which two of them touch
export const FREE = TAU - 2 * WIDE;                      // how far a disc turns before its peg meets the next one again
/** Turn the dial to d. A peg carries the next disc along, and leaves it behind when the turn reverses. */
export const follow = ({ m, b }, d) => { const m1 = clamp(m, d - FREE, d); return { d, m: m1, b: clamp(b, m1 - FREE, m1) }; };

// The three numbers, and the turn that dials them: right, left, right
export const CODE = [14, 35, 22];
export const RUN = [(3 * N - CODE[0]) / N, (N + CODE[1] - CODE[0]) / N, (CODE[1] - CODE[2]) / N]; // in turns of the dial
export const STOPS = [RUN[0], RUN[0] + RUN[1], RUN[0] + RUN[1] + RUN[2]];
/** Where everything is after the hand has turned the dial by `go` turns in all, along right, left, right. */
export function dialed(go) {
  const g = clamp(go, 0, STOPS[2]) * TAU, [a, b] = STOPS.map((v) => v * TAU);
  let s = follow({ m: 0, b: 0 }, Math.min(g, a)); if (g > a) s = follow(s, a - (Math.min(g, b) - a)); if (g > b) s = follow(s, a - (b - a) + (g - b)); return s;
}
const SET = dialed(STOPS[2]), NOTCH = [-SET.d, -SET.m, -SET.b]; // each notch is cut where it ends at the top
const wrap = (a) => a - TAU * Math.round(a / TAU);
/** How far each notch is from the top, front disc first. */
export const off = (s) => [wrap(s.d + NOTCH[0]), wrap(s.m + NOTCH[1]), wrap(s.b + NOTCH[2])];
/** The number under the mark. */
export const reads = (d) => ((Math.round(-d / STEP) % N) + N) % N;

// The latch turns about a pin. One arm has the tooth, the other hooks into the shackle's leg.
const PIN = [50, -58], TIP = [-50, -10], HOOK = [36, -18], LEG = 88, LR = 10, DEEP = 18, TOP = 15, FLOOR = 9.5, HALF = 5;
const rot = (q, t) => spin(q, -t); // the hook rises, the tooth falls
const solve = (f, hi) => { let a = 0, b = hi; for (let i = 0; i < 26; i++) { const c = (a + b) / 2; if (f(c)) a = c; else b = c; } return a; };
const FULL = solve((t) => PIN[0] + rot(HOOK, t)[0] > LEG - LR, 0.6), CLEAR = HOOK[1] - rot(HOOK, FULL)[1]; // the hook leaves the leg here
export const LIFT = 74;
/** Pull the shackle by up to LIFT. n discs are in the way. */
export function pulled(s, n, pull) {
  const o = off(s).slice(0, n).map((a) => Math.abs(a) * 60), worst = Math.max(...o), depth = 2 + DEEP * clamp((TOP - HALF - worst) / (TOP - FLOOR));
  const most = Math.min(FULL, solve((t) => rot(TIP, t)[1] - TIP[1] < depth, FULL)), open = most > FULL - 1e-3, free = open ? phase(1 - worst / (TOP - HALF - 0.85 * (TOP - FLOOR)), 0, 0.6) : 0;
  const stop = open ? lerp(CLEAR, LIFT, free) : HOOK[1] - rot(HOOK, most)[1], up = Math.min(pull * LIFT, stop);
  return { up, open: open && up > CLEAR, tilt: up >= CLEAR ? FULL : solve((t) => HOOK[1] - rot(HOOK, t)[1] < up, FULL) };
}

const THICK = 8, CASE = 140, WALL = 14, FACE = 95, ARM = 10; // a disc, the case and its wall, the dial, how deep the latch's arm lies
const TWIST = PUSH / 2;                                       // finger and thumb on the knob, which has a radius of 36
const SPOT = [1.77, 2.3];                                     // where the rear peg stands on the front and the middle disc. The peg it meets stands one WIDE behind it
const cw = (r, a) => [r * Math.sin(a), -r * Math.cos(a)], ring = (r, n = 72) => range(n, (i) => cw(r, (i / n) * TAU)), x3 = ([x, y], d) => [x, d, -y];
const t0 = TOP / R, f0 = FLOOR / (R - DEEP), lip = [cw(R, -t0), cw(R - DEEP, -f0), cw(R - DEEP, f0), cw(R, t0)], disc = [...range(73, (i) => cw(R, t0 + ((TAU - 2 * t0) * i) / 72)), lip[1], lip[2]]; // notch at the top
const latch = [[-55, -10], [-55, -34], [-24, -39], [6, -30], [30, -30], [36, -24], HOOK, [24, -15], ...range(9, (i) => [12 * Math.cos(-0.5 + i * 0.42), 12 * Math.sin(-0.5 + i * 0.42)]), [-18, -14], [-32, -24], [-45, -24], [-45, -10]];
/** How far in front of the discs the dial stands when the lock is drawn apart. */
export const dialAt = (gap) => -0.86 * gap;

/** The shackle: a round steel bar bent in the plane of the discs, y deep, lifted by up. A hook-shaped bite is cut from its right leg. */
function bow(w, look, y, up, layer) {
  const { g } = w, at = (q) => [q[0], y, -q[1] + up], bend = range(49, (i) => { const a = Math.PI + (Math.PI * i) / 48; return [LEG * Math.cos(a), -128 + LEG * Math.sin(a)]; }), pts = [[-LEG, 58], ...bend, [LEG, -44]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], K = 12, bits = [-88, -73.5].map((z) => -z + up); // the bite, from its top to its bottom
  const skin = pts.map((q, i) => { const d = unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])), T = [d[0], 0, -d[1]], side = unit3(cross(T, w.eye)), front = cross(side, T); return range(K + 1, (k) => { const a = ((k / K) - 0.5) * Math.PI, n = side.map((v, j) => v * Math.sin(a) + front[j] * Math.cos(a)); return { n, q: w.p(at(q).map((v, j) => v + n[j] * LR)) }; }); });
  w.paint([0, y, 0], () => {
    const c0 = Math.atan2(-Math.sqrt(LR * LR - 2.25), -1.5), rim = (z, a, b) => range(13, (i) => { const t = lerp(a, b, i / 12); return w.p([LEG + LR * Math.cos(t), y + LR * Math.sin(t), z]); }), away = Math.atan2(-w.eye[0], w.eye[1]); // the leg's left outline, seen from here
    const roof = rim(bits[0], c0, away), back = rim(bits[1], away, -TAU - c0), X = roof[0][0], ledge = [...rim(bits[1], c0, away), ...back].map((q) => [Math.min(q[0], X), q[1]]), hole = [...roof, add(roof[12], [-4, 0]), add(back[0], [-4, 0]), ...back.map((q) => [Math.min(q[0], X), q[1]])], v = g.env.view, all = [[v[0] - 9, v[1] - 9], [v[2] + 9, v[1] - 9], [v[2] + 9, v[3] + 9], [v[0] - 9, v[3] + 9]];
    g.with({ clip: [all, hole], rule: "evenodd" }, () => {
      for (let i = 1; i < skin.length; i++) for (let k = 0; k < K; k++) { const [a, b, c, d] = [skin[i - 1][k], skin[i][k], skin[i][k + 1], skin[i - 1][k + 1]], f = w.tone(unit3([0, 1, 2].map((j) => a.n[j] + b.n[j] + c.n[j] + d.n[j])), look.steel, 0.5); g.poly([a.q, b.q, c.q, d.q], { fill: f, stroke: f, width: 0.7 }); }
      g.line([skin.map((r) => r[0].q), skin.map((r) => r[K].q), skin[0].map((e) => e.q), skin.at(-1).map((e) => e.q)], { stroke: look.edge, width: 1.3 });
    });
    g.poly(ledge, { fill: shade(look.steel, 0.55), stroke: look.edge, width: 1 }).line([roof, [roof[0], [X, back[12][1]]]], { stroke: look.edge, width: 1.1 });
  }, { layer });
}

/** Paints the lock. o: { s: {d, m, b}, gap (between the discs), front, box, rest, latch, shackle, dialUp, pull, bands: [..], low, haul, sweep, read }
 *  Nothing fades. The front goes off to the right (front: 0), the case and the shackle slide away behind (box: 0), the middle and back disc
 *  come in along the shaft (rest: 1), the dial slides on from the left (dialUp: 1), latch and shackle lift off and come down from above. */
export function comboLock(w, look, o) {
  const { s, gap, front = 0, box = 0, rest = 1, latch: hung = 1, shackle = 0, dialUp = 0, haul = 0 } = o, { g } = w, J = pulled(s, rest > 0.9 ? 3 : 1, o.pull ?? 0);
  const far = 1200 * (1 - phase(box, 0.7, 1)), Z = 950 * (1 - phase(rest, 0.42, 1)), lift = 700 * (1 - phase(hung, 0.4, 1)), drop = box > 0 ? 0 : 800 * (1 - phase(shackle, 0.2, 0.62)), Y = [0, gap + Z, 2 * gap + Z], end = Y[2] + THICK + 10, dark = shade(look.iron, -0.85);
  const slab = (shape, y0, h, p) => w.extrude({ at: [0, y0, 0], axis: "y", h, shape, smooth: true, ...p }), page = (y, fn, layer, x = 0) => w.decal([x, y, 0], [1, 0, 0], [0, 0, -1], fn, { layer });
  const arm = (q) => { const r = rot(q, J.tilt); return [PIN[0] + r[0], PIN[1] + r[1] - lift]; }, tooth = [[-55, -10], [-55, -34], [-45, -34], [-45, -10]].map(arm), steel = shade(look.steel, 0.22), rise = box > 0 && box < 1 ? LIFT : J.up;
  // the case, with everything in it throwing a shadow on its back
  if (far < 1199) {
    const near = 1 - clamp(far / 140), cast = (q) => add(q, [11, 17]), hull = ring(CASE - WALL, 96);
    slab(ring(CASE, 96), 46 + far, 14, { color: look.iron, top: shade(look.iron, -0.34), layer: -9 });
    page(45.9 + far, () => g.with({ clip: hull }, () => { g.poly([ring(CASE + 40), hull.map(cast)], { fill: dark, alpha: 0.5, rule: "evenodd" });
      g.with({ alpha: 0.5 * near }, () => g.poly(disc.map((q) => cast(spin(q, s.d + NOTCH[0]))), { fill: dark }).poly(latch.map(arm).map(cast), { fill: dark }).line([[-LEG, 58 - rise], [-LEG, -130]].map(cast), { stroke: dark, thick: 2 * LR, cap: "butt", alpha: 1 - (o.low ?? 0) }).line([[LEG, -44 - rise], [LEG, -160]].map(cast), { stroke: dark, thick: 2 * LR, cap: "butt" })); }), -8.9);
    slab(ring(CASE, 96), -8 + far, 54, { holes: [hull], color: look.iron, gloss: 0.25, layer: -8 });
    // the rim again, in front of the shackle's legs
    const arc = (r) => range(49, (i) => cw(r, -1 + (2.35 * i) / 48)), L = far > 1 ? -5.4 : 3.55;
    slab([...arc(CASE), ...arc(CASE - WALL).reverse()], -8 + far, 20, { color: look.iron, gloss: 0.25, edge: null, layer: L }); page(-8.1 + far, () => g.line([arc(CASE), arc(CASE - WALL)], { stroke: look.edge, width: 1, cap: "butt" }), L + 0.01);
  }
  if (box > 0 || shackle > 0) {
    const L = far > 1 ? -5.6 : 3.5, y = ARM + 2.5 + (box > 0 ? far : 0); bow(w, look, y, rise + drop, L);
    // the pull. Its length is how far the shackle has come up. In the close-up it stands under the leg that has moved
    if (haul > 0 && !drop) { const top = -128 - LEG + LR, low = o.low > 0.5, a = low ? [LEG, -44] : [0, top]; page(y, () => { const len = rise * (box > 0 ? phase(box, 0.86, 1) : 1); if (len > 3) push(g, look, { from: [a[0], a[1] - rise + len], to: [a[0], a[1] - rise], width: PUSH }); else if (!low) push(g, look, { from: [0, top + 52], to: [0, top], width: PUSH, ghost: true, alpha: haul * (1 - phase(o.low ?? 0, 0, 0.4)) }); }, far > 1 ? -5.38 : L + 0.06); }
  }
  // the latch: an arm behind the front disc, and a tooth that reaches back over all three
  const beam = (y0, y1, layer, p) => y1 > y0 && lift < 699 && bar(w, look, tooth, y0, y1, { color: steel, layer, ...p }), axle = (y0, y1, layer, p) => y1 > y0 && round(w, look, y0, y1, { r: 8, layer, ...p });
  if (lift < 699) { round(w, look, ARM + 4, lerp(46, 24, box > 0 ? clamp(far / 40) : 1), { c: arm([0, 0]), r: 6, color: look.bronze, layer: 3.3, foot: true }); slab(latch.map(arm), ARM, 5.5, { color: steel, gloss: 0.2, layer: 3.6, width: 1.2, smooth: false }); round(w, look, ARM - 5, ARM, { c: arm([0, 0]), r: 6, color: look.bronze, layer: 3.65, cap: true, foot: true }); }
  const turns = [s.d, s.m, s.b], bite = (gap - THICK) * 0.6, peg = (a, y0, y1, layer, p) => round(w, look, y0, y1, { c: cw(PEG, a), r: PR, color: look.iron, layer, ...p }), bronze = [0.18, -0.02, -0.2].map((k) => shade(look.bronze, k)), mid = THICK + bite * 0.45;
  for (let k = 2; k >= 0; k--) {
    const y = Y[k], L = (2 - k) * 2, tone = bronze[k], turn = turns[k] + NOTCH[k], put = (q) => spin(q, turn), last = k === 2, away = k > 0 && Z > 949;
    if (away) continue;
    // what runs on behind this disc: the shaft, the tooth, and the peg that will meet the next one
    const to = last ? end : Y[k + 1], split = k === 0 ? Math.max(ARM + 6, Z) : 0;
    if (k > 0) { axle(y + THICK, to, L - 0.9, { foot: last }); beam(y + THICK, to, L - 0.6, { tail: last }); }
    else if (Z < 949) { const from = Math.max(THICK, Z); axle(Math.max(mid, from), to, L - 0.95, { cap: from > mid }); axle(from, mid, L - 0.82, { cap: Z > 1 }); beam(split, to, L - 0.7, { cap: Z > 1 }); }
    if (!last && (Z < 949 || box < 1)) { const a = turns[k] + SPOT[k]; if (k) peg(a, y + THICK, y + THICK + bite, L - 0.75, { foot: true }); else { peg(a, mid, THICK + bite, L - 0.9, { foot: true }); peg(a, THICK, mid, L - 0.8); } }
    if (k === 0 && o.sweep > 0) page(mid, () => push(g, look, { at: [0, 0], r: PEG, a0: SPOT[0] + s.d - WIDE / 2 - Math.PI / 2 - (Math.min(s.d, FREE) - WIDE / 2) * phase(o.sweep, 0.4, 1), a1: SPOT[0] + s.d - WIDE / 2 - Math.PI / 2, width: (TWIST * 36) / PEG }), L - 0.85);
    slab(disc.map(put), y, THICK, { holes: [ring(9, 24)], color: tone, side: shade(look.bronze, -0.12), gloss: 0.2, width: 1.2, layer: L });
    // the notch, painted so that the eye can follow it, then the tooth where it passes through, then the face of the disc
    const cut = lip.map(put); w.paint([0, y, 0], () => { for (let i = 0; i < 3; i++) { const a = cut[i], b = cut[i + 1], n = unit([-(b[1] - a[1]), b[0] - a[0]]), n3 = [-n[0], 0, n[1]]; if (w.faces(n3)) g.poly([[a, y], [b, y], [b, y + THICK], [a, y + THICK]].map(([q, d]) => w.p(x3(q, d))), { fill: w.tone(n3, look.cream), stroke: look.edge, width: 0.8 }); } }, { layer: L + 0.05 });
    if (k > 0 || rest > 0 || !last) beam(y, y + THICK + (k ? 0 : 2), L + 0.1);
    page(y - 0.1, () => {
      const top = w.tone([0, -1, 0], tone, 0.2); g.poly([disc.map(put), ring(9, 24)], { fill: top, stroke: look.edge, width: 1.2, rule: "evenodd" });
      g.with({ clip: [disc.map(put), ring(R - 32)], rule: "evenodd" }, () => { for (const a of [0.55, 0.55 + Math.PI]) g.wedge([0, 0], 70, a, a + 0.42, { fill: shade(tone, 0.45), alpha: 0.38 }).wedge([0, 0], 70, a + 0.52, a + 0.62, { fill: shade(tone, 0.45), alpha: 0.38 }); });
      g.circle([0, 0], R - 32, { stroke: shade(tone, -0.35), width: 0.9 }).circle([0, 0], 18, { fill: shade(tone, 0.22), stroke: shade(tone, -0.4), width: 0.9 }).circle([0, 0], 9, { fill: look.steel, stroke: look.edge, width: 1 });
      const B = o.bands?.[k]; if (B) { const [a0, a1] = B, t = Math.sign(a1 - a0) * (TOP / 57 + 0.03); push(g, look, { at: [0, 0], r: 57, a0: a0 - Math.PI / 2 - t, a1: a1 - Math.PI / 2 - t, width: (TWIST * 36) / 57 }); }
      g.line(cut, { stroke: look.cream, thick: 3, cap: "butt", join: "miter" }).line(cut, { stroke: look.edge, width: 1.1, cap: "butt" });
    }, L + 0.2);
    if (k > 0) peg(turns[k] + SPOT[k - 1] - WIDE, y - bite, y, L + 0.4, { cap: true });
  }
  beam(-9, 0, 4.9, { cap: true });
  // the front: a plate with the dial set into it. Or the dial alone, on its own length of shaft
  const X = 640 * (1 - phase(front, 0.5, 0.9)), out = -46 * (1 - phase(front, 0.82, 1));
  if (front > 0.5) {
    w.extrude({ at: [X, -14 + out, 0], axis: "y", h: 6, shape: ring(CASE, 96), smooth: true, color: look.iron, gloss: 0.25, layer: 9 });
    page(-14.1 + out, () => { g.circle([0, 0], CASE - 7, { stroke: shade(look.iron, 0.35), width: 1.2 }); g.circle([0, 0], FACE + 7, { fill: shade(look.iron, -0.4), stroke: look.edge, width: 1.1 }).poly([[-8, -123], [8, -123], [0, -107]], { fill: look.cream, stroke: look.edge, width: 1 }); }, 9.1, X);
    dial(w, look, { x: X, y: -24 + out, d: s.d });
  }
  if (dialUp > 0.35) { // along the shaft, or on a phone, where the shaft points at the words, in from the side and then onto it
    const D = dialAt(gap), t = 1 - phase(dialUp, 0.35, o.side ? 0.86 : 1), at = o.side ? -46 * (1 - phase(dialUp, 0.82, 1)) : -900 * t, x = o.side ? -420 * t : 0;
    axle(D + 10 + at, at, 5.5, { c: [x, 0], foot: at < -1 }); dial(w, look, { x, y: D + at, d: s.d, free: true, read: o.read });
  }
  return J;
}

/** The dial and its knob. free: with its own mark above it, and the number under the mark set large beside it. */
function dial(w, look, { x, y, d, free, read = 1 }) {
  const { g } = w, cream = look.cream, L = 12, k = FACE / 100, page = (at, fn, layer) => w.decal([x, at, 0], [1, 0, 0], [0, 0, -1], fn, { layer });
  w.cylinder({ at: [x, y, 0], axis: "y", r: FACE, h: 10, n: 96, color: cream, layer: L });
  page(y - 0.1, () => g.with({ rot: d, scale: k }, () => {
    g.circle([0, 0], 95, { stroke: look.ink, width: 1 });
    g.line(range(N, (i) => [cw(i % 5 ? 88 : 84, i * STEP), cw(95, i * STEP)]).filter((_, i) => i % 5), { stroke: look.ink, thick: 1.3, cap: "butt" }).line(range(8, (i) => [cw(82, i * 5 * STEP), cw(95, i * 5 * STEP)]), { stroke: look.ink, thick: 2.6, cap: "butt" });
    for (let i = 0; i < 8; i++) g.type(String(i * 5), cw(67, i * 5 * STEP), 24, { rot: i * 5 * STEP, fill: look.ink, weight: 500 });
  }), L + 0.1);
  page(y - 0.15, () => g.circle([6, 9], 40, { fill: shade(cream, -0.28), alpha: 0.7 }), L + 0.15);
  const grip = range(120, (i) => { const r = i % 6 < 3 ? 36 : 33, a = (i / 120) * TAU + d; return cw(r, a); });
  w.extrude({ at: [x, y - 26, 0], axis: "y", h: 26, shape: grip, color: look.iron, gloss: 0.3, layer: L + 0.2, smooth: true });
  page(y - 26.1, () => g.circle([0, 0], 27, { fill: shade(look.iron, 0.16), stroke: shade(look.iron, -0.5), width: 1 }).line([cw(8, d), cw(27, d)], { stroke: cream, thick: 3.4, cap: "butt" }), L + 0.3);
  if (free) { page(y - 0.2, () => g.poly([[-8, -FACE - 20], [8, -FACE - 20], [0, -FACE - 4]], { fill: look.ink }), L + 0.4); w.paint([x, y, 0], () => { const c = w.p([x, y, 0])[0], right = Math.min(c - 13, w.p([x - FACE, y, 0])[0] + 49), brow = range(60, (i) => { const q = cw(FACE, (-i * Math.PI) / 118); return w.p([x + q[0], y, -q[1]]); }).filter((q) => q[0] > right - 46 && q[0] < right + 3); g.type(String(reads(d)), [right, Math.min(...brow.map((q) => q[1])) - 6], 50, { fill: look.ink, anchor: "right", base: "alphabetic", alpha: read }); }, { layer: L + 0.4 }); }
}
/** A point on the dial, for the grip. */
export const gripAt = (s, gap) => x3(cw(52, s.d + 0.9), dialAt(gap) - 0.1);
