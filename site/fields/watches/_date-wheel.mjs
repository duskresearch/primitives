// The works of the date, solved from their shapes. The ring lies around 0,0 with the opening of the dial at 3 o'clock.
// A 24-tooth wheel under the hour hand drives a 48-tooth wheel, and one finger on that wheel meets the teeth inside the ring once a day.
import { TAU, add, clamp, lerp, mesh, mod, part, polar, rad, range, smooth, smoother, solve, sub, through, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bar, circle, onPlane, rounded, screw, slab, wheel } from "./parts.mjs";

export const P = TAU / 31, MID = 208, WEDGE = -4 * P; // one tooth and one number, the middle of the numbers, and where the wedge sits
const TIP = 163, ROOT = 178, DEEP = ROOT - TIP, M = 3.8725, REACH = 28, BEAK = 4;
export const C = polar(139.41, rad(5.52) - P / 2); // the finger's axle. The two wheels fill the distance to the middle: (24 + 48) x M / 2
/** The inner edge of the ring at rest: a point between every two numbers, a round valley beside every number. */
const edge = (a) => ROOT - DEEP * (1 - 2 * Math.abs(mod(a / P, 1) - 0.5)) ** 2;
const RING = [circle(238, 160), range(31 * 32, (i) => { const a = (i / 32) * P; return polar(edge(a), a); })];
const NOSE = range(25, (i) => add([REACH - 1.8, 0], polar(1.8, rad(-90 + i * 7.5))));
const FINGER = [rounded([...range(21, (i) => polar(10.5, rad(42 + (i * 276) / 20))), [15, -3.6], ...NOSE.filter((_, i) => i % 3 === 0), [15, 3.6]], 0.5)];
/** Where the finger at angle a has pushed the tooth, in teeth, and the point of contact. */
const shove = (a) => {
  let u = -1, at = null; const c = Math.cos(a), s = Math.sin(a);
  for (const [p, q] of NOSE) { const x = C[0] + c * p - s * q, y = C[1] + s * p + c * q, r = Math.hypot(x, y); if (r < TIP) continue; const v = (Math.atan2(y, x) + (P / 2) * (1 - Math.sqrt(Math.max(0, (ROOT - r) / DEEP)))) / P + 0.5; if (v > u) { u = v; at = [x, y]; } }
  return { u: clamp(u, 0, 0.5), at };
};
const TWELVE = solve((a) => shove(a).u - 0.49999, rad(-20), rad(4)) + rad(0.75); // the finger's angle at midnight, three minutes after it has the tooth halfway
export const fingerAt = (T) => TWELVE + (T / 24) * TAU;
const JUMP = 0.05; // the wedge tips over three minutes before midnight, so the new number is there when the hands stand at twelve
/** The date after T hours: whole numbers between two midnights. The finger pushes the ring half a number on, then the wedge throws it the rest of the way. */
export const dateAt = (T) => { const n = Math.round(T / 24), p = T - 24 * n; return n + (p < -3 ? 0 : p < -JUMP ? shove(fingerAt(p)).u : 0.5 + 0.5 * smooth(part(p, -JUMP, 0))); };
/** How far from the center the round tip of the wedge rests when the ring has moved by D teeth. It touches the ring and never cuts into it. */
const seat = (D) => { let c = 999; for (let i = -24; i <= 24; i++) { const a = (i / 24) * 0.05, r = edge(WEDGE + a - D * P), y = r * Math.sin(a); if (Math.abs(y) < BEAK) c = Math.min(c, r * Math.cos(a) - Math.sqrt(BEAK * BEAK - y * y)); } return c; };
const HOME = seat(0);
/** The 48-tooth wheel for close views: the same teeth as in parts.mjs, with their round tips drawn as curves. */
const TIPS = [[-0.1, 0.265], [0.45, 0.225], [0.85, 0.14], [1.1, 0.04]], FLANK = [[-1.35, 0.3], ...through([...TIPS, ...[...TIPS].reverse().map(([d, k]) => [d, -k])], 4), [-1.35, -0.3]];
const FINE = [range(48, (i) => FLANK.map(([d, k]) => polar(24 * M + d * M, ((i - k) / 48) * TAU))).flat()];

const dark = (K) => mix(K.edge, K.nickel, 0.18);
/** The numbers of the ring that are within `span` of the opening. */
function numbers(w, K, D, span, z, layer) {
  const { g } = w; w.paint([MID, 0, z], () => onPlane(w, [0, 0, z], () => { for (let k = 1; k <= 31; k++) { const a = mod((D - k) * P + Math.PI, TAU) - Math.PI; if (Math.abs(a) < span + P) g.with({ at: polar(MID, -a), rot: -a, scale: [0.88, 1] }, () => g.type(String(k), [0, 0.6], 53, { weight: 500, fill: dark(K), track: -1.4 })); } }, true), { layer });
}
export function ring(w, K, D, span) {
  const color = shade(K.enamel, 0.42);
  if (span < 0.2) w.paint([MID, 0, 20], () => onPlane(w, [0, 0, 20], () => w.g.rect(176, -44, 64, 88, { fill: color })), { layer: 20 });
  else { slab(w, K, RING, { at: [0, 0, 16], h: 4, color, angle: D * P, shine: 0.08, cast: 6 }); w.paint([0, 0, 20], () => onPlane(w, [0, 0, 20], () => w.g.circle([0, 0], 235.4, { stroke: dark(K), width: 0.7, alpha: 0.5 }).circle([0, 0], 181, { stroke: dark(K), width: 0.7, alpha: 0.5 })), { layer: 20.1 }); }
  numbers(w, K, D, span, 20, 20.2);
}

/** The two wheels, the finger, and the wedge on its spring. T is the time in hours, D the date. */
export function works(w, K, T, D) {
  const { g } = w, hour = -(T / 12) * TAU, a = fingerAt(T), dir = Math.atan2(C[1], C[0]);
  wheel(w, K, { at: [0, 0, 0], teeth: 24, m: M, angle: hour, spokes: 0, bore: 0, cast: 8 });
  const big = { at: [...C, 0], angle: mesh(hour, 24, 48, dir), cast: 8 }, R = 24 * M; g.px < 0.13 ? slab(w, K, FINE, { ...big, h: 7, color: K.brass, grooves: [R - 1.35 * M - 2 - R * 0.075, R * 0.42] }) : wheel(w, K, { ...big, teeth: 48, m: M, spokes: 0, bore: 0 });
  bar(w, K, [0, 0, 7], [0, 0, 27], 11, { color: K.brass, layer: 7.5 }); bar(w, K, [...C, 7], [...C, 15], 9, { layer: 7.5 });
  slab(w, K, FINGER, { at: [...C, 15], h: 6, color: shade(K.steel, 0.25), angle: a, shine: 0.8, cast: 9, layer: 21 }); chamfer(w, FINGER[0].map((q) => add(C, turn(q, a))), 21, shade(K.steel, 0.25), 1); screw(w, K, { at: [...C, 21], r: 5.6, h: 2, turn: a + 0.6 });
  const p = T - 24 * Math.round(T / 24), k = smooth(part(p, -2.05, -1.7)) * (1 - smooth(part(p, -JUMP, 0.08))), hit = k > 0.01 && shove(fingerAt(Math.min(p, -JUMP))).at;
  if (hit) w.paint([...hit, 21], () => g.glow(w.p([...hit, 21]), 9, K.wind, 0.85 * k), { layer: 23 });
  wedge(w, K, D);
}
/** A steel wedge on a blue spring. The far end of the spring is screwed down. */
function wedge(w, K, D) {
  const { g } = w, c = seat(D), lift = HOME - c, far = rad(-58), put = (r, off) => { const e = polar(r, WEDGE); return add(e, [-Math.sin(WEDGE), Math.cos(WEDGE)], off); };
  const line = (d) => range(41, (i) => { const s = i / 40; return polar(152 - lift * s * s * (1.5 - 0.5 * s) + d, WEDGE + far * (1 - s)); }), one = [0, 0, 0];
  slab(w, K, [[...line(-1.9), ...line(1.9).reverse()].reverse()], { at: [0, 0, 15], h: 5, color: K.blue, shine: 0.3, cast: 5, layer: 20.4 });
  w.paint([0, 0, 20], () => { const on = (d) => line(d).map((q) => w.p([...q, 20])); g.line(on(1.1), { stroke: shade(K.blue, -0.4), thick: 1.3, alpha: 0.75, cap: "butt" }).line(on(-0.75), { stroke: shade(K.blue, 0.55), thick: 0.75, alpha: 0.9, cap: "butt" }); }, { layer: 20.5 });
  const block = polar(152, WEDGE + far - rad(5)), turnBy = WEDGE + far - rad(5);
  slab(w, K, [rounded([[-11, -17], [11, -17], [11, 17], [-11, 17]], 5)], { at: [...block, 11], h: 11, color: K.nickel, angle: turnBy, shine: 0.5, cast: 5 });
  for (const m of [-1, 1]) screw(w, K, { at: [...add(block, polar(8.5 * m, turnBy + Math.PI / 2)), 22], r: 5, h: 2, turn: 0.7 + m, color: K.blue });
  const n = rad(19), e = (q, y) => put(c + q, y), tip = range(15, (i) => { const b = lerp(-Math.PI / 2 + n, Math.PI / 2 - n, i / 14); return e(BEAK * Math.cos(b), BEAK * Math.sin(b)); });
  const head = rounded([e(-27, -8.6), e(-18, -11), e(-13, -8.2), ...tip, e(-13, 8.2), e(-18, 11), e(-27, 8.6)], 1.4), color = shade(K.steel, 0.1);
  slab(w, K, [head], { at: [0, 0, 13], h: 8.6, color, shine: 0.35, cast: 6, layer: 21.6 }); chamfer(w, head, 21.6, color, 1.7);
}
/** Polished edges on a flat steel part, brightest toward the light at the upper left. */
function chamfer(w, outline, z, color, by) {
  const { g } = w; if (by / g.px < 1.5) return;
  w.paint([...outline[0], z], () => {
    const q = outline.map((p) => w.p([...p, z])), n = q.length, k = by * Math.sign(q.reduce((s, p, i) => { const b = q[(i + 1) % n]; return s + p[0] * b[1] - b[0] * p[1]; }, 0)), out = q.map((p, i) => { const [x, y] = unit(sub(q[(i + 1) % n], p)); return [y * Math.sign(k), -x * Math.sign(k)]; });
    const inner = q.map((p, i) => { const a = out[(i + n - 1) % n], b = out[i], m = unit(add(a, b)); return add(p, m, -Math.abs(k) / Math.max(0.5, m[0] * b[0] + m[1] * b[1])); });
    q.forEach((p, i) => { const j = (i + 1) % n, t = shade(color, 0.62 * (out[i][0] * -0.55 + out[i][1] * -0.83) + 0.06); g.poly([p, q[j], inner[j], inner[i]], { fill: t, stroke: t, width: 0.6 }); });
    g.poly(inner, { stroke: shade(color, 0.6), width: 0.7, alpha: 0.7 }).poly(q, { stroke: g.look.edge, width: 1.2 });
  }, { layer: z + 0.02 });
}

// ---- What the wearer sees
/** The hole in the dial. It starts as the small opening at 3 o'clock and opens all the way around the ring. */
const slot = (A) => { // as small as it gets, it is a rectangle that hides under the gold frame
  const most = 21.4 + Math.max(0, A - rad(7)) * 900, edge = (r, x, to) => (a) => { const [p, q] = polar(Math.abs(a) < rad(to) ? x / Math.cos(a) : r, a); return [p, clamp(q, -most, most)]; }, far = edge(232.5, 233.2, 5.4), near = edge(183.5, 183, 6.6);
  return [...range(97, (i) => far(lerp(A, -A, i / 96))), ...range(97, (i) => near(lerp(-A, A, i / 96)))];
};
export const spanOf = (open) => lerp(rad(7), Math.PI, open);
/** The dial. open: how far the opening has grown around the ring. disc: how much of the middle is left. outer: the space for its outer ring, which may be drawn larger as the reader dives in. */
export function face(w, outer, K, { open, disc, z = 22 }) {
  const { g } = w, whole = open < 0.9995, o = { at: [0, 0, z], h: 5, color: K.enamel, shine: 0.07, cast: 5 };
  if (whole) slab(w, K, [circle(266, 180), slot(spanOf(open))], o);
  else { if (disc > 0.002) slab(w, K, [circle(183.5 * disc, 140)], o); if (outer) slab(outer, K, [circle(266, 180), circle(232.5, 160)], o); }
  if (disc > 0.4) w.paint([0, 0, z + 5], () => onPlane(w, [0, 0, z + 5], () => g.with({ clip: [[0, 0]].flatMap(() => range(60, (i) => polar(183 * disc, (i / 60) * TAU))) }, () => g.type("PRIMITIVES", [0, 92], 13, { track: 3.4, fill: dark(K), weight: 500, alpha: smooth(part(disc, 0.64, 0.82)) }).circle([0, 0], 178, { stroke: dark(K), width: 0.7, alpha: 0.45 })), true), { layer: z + 5.1 });
  const glaze = (v, cut) => v.paint([0, 0, z + 5], () => onPlane(v, [0, 0, z + 5], () => g.poly(cut, { fill: g.radial([-110, -150], 420, [[0, alpha(shade(K.enamel, 0.9), 0.5)], [0.45, alpha(K.enamel, 0)], [1, alpha(shade(K.enamel, -0.5), 0.3)]]), rule: "evenodd" }), true), { layer: z + 5.05 });
  if (whole) glaze(w, [circle(266, 120), slot(spanOf(open)).map(([a, b]) => [a, -b])]); else { if (disc > 0.002) glaze(w, circle(183.5 * disc, 100)); if (outer) glaze(outer, [circle(266, 120), circle(232.5, 120)]); }
  if (!outer) return;
  outer.paint([0, 0, z + 5], () => onPlane(outer, [0, 0, z + 5], () => {
    const ink = dark(K); g.circle([0, 0], 261, { stroke: ink, width: 0.9 }).line(range(60, (i) => [polar(i % 5 ? 253 : 249, (i / 60) * TAU), polar(261, (i / 60) * TAU)]), { stroke: ink, width: 0.9, cap: "butt" });
    range(12, (i) => g.with({ rot: (i / 12) * TAU }, () => { for (const y of i === 9 ? [-3.4, 3.4] : [0]) g.rect(238.6, y - 1.6, 17, 4.6, { fill: K.shadow, alpha: 0.25 }).rect(238, y - 2.3, 17, 4.6, { fill: g.linear([0, y - 2.3], [0, y + 2.3], [[0, shade(K.gold, 0.45)], [0.5, K.gold], [0.52, shade(K.gold, -0.25)], [1, shade(K.gold, -0.4)]]), stroke: K.edge, width: 0.9 }); }));
  }, true), { layer: z + 5.1 });
}
/** The gold frame around the opening, with its shadow on the ring below. */
export function frame(w, K, z = 27) {
  const { g } = w, R = (d) => [[179.4 + d, -23.6 + d], [236.6 - d, -23.6 + d], [236.6 - d, 23.6 - d], [179.4 + d, 23.6 - d]], bevel = (a, b, tones) => { const A = R(a), B = R(b); tones.forEach((t, i) => { const j = (i + 1) % 4; g.poly([A[i], A[j], B[j], B[i]], { fill: shade(K.gold, t), stroke: shade(K.gold, t), width: 0.6 }); }); };
  slab(w, K, [R(0), R(4.6).reverse()], { at: [0, 0, z], h: 3, color: K.gold, shine: 0, light: false });
  w.paint([MID, 0, z + 3], () => onPlane(w, [0, 0, z + 3], () => {
    const I = R(4.6), [[x0, y0], [x1], [, y1]] = I, shade0 = alpha(K.shadow, 0.55), none = alpha(K.shadow, 0);
    for (let i = 30; i > 0; i--) g.poly([rounded(R(-i * 0.17), i * 0.17 + 0.3).map((p) => add(p, [2.2, 2.6])), R(1)], { fill: K.shadow, alpha: 0.017, rule: "evenodd" });
    g.rect(x0, y0, x1 - x0, 9, { fill: g.linear([0, y0], [0, y0 + 9], [[0, shade0], [0.35, alpha(K.shadow, 0.2)], [1, none]]) }).rect(x0, y0, 9, y1 - y0, { fill: g.linear([x0, 0], [x0 + 9, 0], [[0, shade0], [0.35, alpha(K.shadow, 0.2)], [1, none]]) });
    g.poly([R(0), I], { fill: K.gold, rule: "evenodd" }); bevel(0, 1.5, [0.42, -0.3, -0.42, 0.25]); bevel(3, 4.6, [-0.5, 0.2, 0.5, -0.38]);
    g.poly(R(0), { stroke: K.edge, width: 1.3 }).poly(I, { stroke: K.edge, width: 1.1 }).poly([R(1.5), R(3)], { stroke: shade(K.gold, 0.55), width: 0.6, alpha: 0.8 });
  }, true), { layer: z + 3.1 });
}
/** The floor of the case, finished in small overlapping circles. Watchmakers do this even where the dial will hide it. */
export function floor(w, K, k) {
  const { g } = w, color = mix(mix(K.nickel, K.ground, 0.42), K.ground, k); slab(w, K, [circle(268, 120)], { at: [0, 0, -14], h: 2, color, shine: 0.1, light: false });
  if (k < 0.6) w.paint([0, 0, -12], () => onPlane(w, [0, 0, -12], () => {
    const x = g.ctx, at = range(27, (j) => range(25, (i) => [(i - 12 + (j % 2) / 2) * 15.5, (j - 13) * 13.4])).flat().filter((p) => Math.hypot(...p) < 184);
    for (const [a, b, c, o] of [[rad(150), rad(290), shade(K.nickel, 0.5), 0.3], [rad(-30), rad(110), K.edge, 0.42]]) { x.beginPath(); for (const p of at) { x.moveTo(p[0] + 10.5 * Math.cos(a), p[1] + 10.5 * Math.sin(a)); x.arc(p[0], p[1], 10.5, a, b); } x.strokeStyle = alpha(c, o * (1 - k / 0.6)); x.lineWidth = 1.1; x.stroke(); }
  }, true), { layer: -11.9 });
}

/** A tear-off calendar on a brass nail. day counts from April 29. The old leaf swings down and falls after midnight. */
export function calendar(g, K, at, day) {
  const W = 196, L = 236, n = Math.floor(day), q = smoother(part(day - n, 0, 0.055)), paper = shade(K.enamel, 0.3), name = (d) => (d < 2 ? ["April", 29 + d] : ["May", d - 1]);
  const leaf = (d) => { const [m, k] = name(d); g.rect(-W / 2, 0, W, L, { fill: g.linear([-W / 2, 0], [W / 2, L], [[0, shade(paper, 0.3)], [1, shade(paper, -0.08)]]), stroke: K.edge, width: 1.1 }).type(m, [0, 42], 40, { italic: true, fill: K.leather }).type(String(k), [0, 142], 158, { fill: dark(K), track: -4 }); g.line([[-W / 2 + 18, 66], [W / 2 - 18, 66]], { stroke: dark(K), width: 0.8, alpha: 0.5 }); };
  g.with({ at, rot: rad(2.2) }, () => {
    g.rect(-W / 2 + 7, 9, W, L + 6, { fill: K.shadow, alpha: 0.5 }); for (const d of [9, 6, 3]) g.rect(-W / 2 + d * 0.35, d, W, L, { fill: shade(paper, -0.16 - d * 0.012), stroke: K.edge, width: 0.9 });
    leaf(n + (n >= 0 ? 0 : 1)); if (n >= 1 && q < 0.999) g.with({ at: [-60 * q * q, 900 * q * q], rot: 0.9 * q }, () => leaf(n - 1));
    g.rect(-W / 2 - 3, -15, W + 6, 27, { r: 3, fill: g.linear([0, -15], [0, 12], [[0, shade(K.leather, 0.25)], [0.3, K.leather], [1, shade(K.leather, -0.35)]]), stroke: K.edge, width: 1.2 });
    g.circle([2, 1], 7, { fill: K.shadow, alpha: 0.5 }).circle([0, -2], 6, { fill: g.radial([0, -2], 6, [[0, shade(K.gold, 0.6)], [0.5, K.gold], [1, shade(K.gold, -0.4)]], [-2, -4]), stroke: K.edge, width: 1 });
  });
}
