// The satellites and their rings, the calls they send, the clock faces and the phone for the page on GPS. 100 units are the radius of the Earth.
import { TAU, add, clamp, deg, dist, lerp, mod, perp, polar, rad, range, sub, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { place, satellite, vec } from "./parts.mjs";

export const R = 100, KM = R / 6371, ORBIT = 26560 * KM, C = 299.792 * KM; // C is how far light goes in a thousandth of a second
const CONE = Math.asin(R / ORBIT) + 0.012; // the beam just covers the Earth

/** Thirty satellites on six rings, each tilted 55 degrees. Unit vectors in the frame of vec(). START says where the first of five stands on each ring:
 *  it is chosen so that the three in USED see the phone from three sides, the first of them is 0.070 seconds away, and FOURTH stands beside it. */
const NODE = 43, START = [22, 161, 97, 39, 46.3, 8];
export const USED = [20, 10, 5], FOURTH = 16;
const onRing = (p, u) => { const O = rad(NODE + p * 60), a = rad(u), i = rad(55), x = Math.cos(O) * Math.cos(a) - Math.sin(O) * Math.sin(a) * Math.cos(i), y = Math.sin(O) * Math.cos(a) + Math.cos(O) * Math.sin(a) * Math.cos(i); return [y, Math.sin(a) * Math.sin(i), x]; };
/** drift: degrees along the rings. After 72 every satellite stands where the next one was, so the picture repeats without a jump. */
export const fleet = (drift = 0) => range(30, (k) => onRing(Math.floor(k / 5), START[Math.floor(k / 5)] + (k % 5) * 72 + drift));
/** Seen with the place lon, lat facing us and the page turned by roll. Gives [x, y on the page, depth toward us]. */
export const seen = ([x, y, z], { lon, lat, roll = 0 }) => { const a = rad(lon), f = rad(lat), w = rad(roll), X = x * Math.cos(a) - z * Math.sin(a), Z = x * Math.sin(a) + z * Math.cos(a), Y = -(y * Math.cos(f) - Z * Math.sin(f)); return [X * Math.cos(w) - Y * Math.sin(w), X * Math.sin(w) + Y * Math.cos(w), y * Math.sin(f) + Z * Math.cos(f)]; };
/** How high a satellite stands above the horizon at a place, in degrees. */
export const height = (home, v) => { const h = vec(home), k = ORBIT / R, d = v.map((q, j) => q * k - h[j]), l = Math.hypot(...d); return deg(Math.asin((d[0] * h[0] + d[1] * h[1] + d[2] * h[2]) / l)); };

/** Distance from a satellite to a place on the ground, `angle` degrees around the Earth from the point below it, and back again. */
export const farOf = (angle) => Math.sqrt(ORBIT * ORBIT + R * R - 2 * ORBIT * R * Math.cos(rad(angle)));
export const angleOf = (far) => deg(Math.acos(clamp((ORBIT * ORBIT + R * R - far * far) / (2 * ORBIT * R), -1, 1)));
/** Where two rings on the ground cross: the crossing nearest to `near`, or the other one. null if they miss. a and b are places, p and q the radii in degrees. */
export function crossing(a, p, b, q, near, other = false) {
  const n = vec(a), m = vec(b), c = Math.cos(rad(p)), d = Math.cos(rad(q)), k = n[0] * m[0] + n[1] * m[1] + n[2] * m[2], s = 1 - k * k, u = (c - d * k) / s, v = (d - c * k) / s, h = (1 - (u * u + v * v + 2 * u * v * k)) / s;
  if (h < 0) return null;
  const x = [n[1] * m[2] - n[2] * m[1], n[2] * m[0] - n[0] * m[2], n[0] * m[1] - n[1] * m[0]], w = Math.sqrt(h), at = (g) => n.map((e, i) => e * u + m[i] * v + x[i] * w * g), H = vec(near), one = at(1), two = at(-1), o = (e) => e[0] * H[0] + e[1] * H[1] + e[2] * H[2];
  return place(o(one) > o(two) !== other ? one : two);
}

/** The places that fit three satellites. Their strings keep the lengths they have when the phone stands at `home` with the right clock. If the clock may be wrong, there is one such place at every height:
 *  higher up all three strings are shorter by the same amount, and that is what turning back the clock does to them. fitting() gives (up, in thousands of km) => { p: the place in space, back: by how much every string is shorter,
 *  far: how long the string of the fourth satellite was, before the clock was turned back, if the phone is there }. Lengths in page units, 100 to the radius of the Earth. */
export function fitting(home, sats, fourth) {
  const S = sats.map((v) => v.map((q) => q * ORBIT)), F = fourth.map((q) => q * ORBIT), P0 = vec(home).map((q) => q * R), gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), long = S.map((q) => gap(q, P0));
  const x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n = [x(S[1], S[2]), x(S[2], S[0]), x(S[0], S[1])], D = S[0][0] * n[0][0] + S[0][1] * n[0][1] + S[0][2] * n[0][2], known = new Map();
  return (up) => {
    const old = known.get(up); if (old) return old;
    // with the clock turned back by b, and the height given, the three distances are three straight equations for the place. The right b is the one that puts that place at that height
    const r = R + up * 1000 * KM, at = (b) => { const c = long.map((q) => (ORBIT * ORBIT + r * r - (q - b) ** 2) / (2 * D)); return [0, 1, 2].map((i) => c[0] * n[0][i] + c[1] * n[1][i] + c[2] * n[2][i]); }, off = (b) => Math.hypot(...at(b)) - r;
    let a = 0.8 * (r - R), b = 0.9 * (r - R) + 1e-6; for (let i = 0; i < 20 && Math.abs(b - a) > 1e-10; i++) { const u = off(a), v = off(b); [a, b] = [b, u === v ? b : b - (v * (b - a)) / (v - u)]; }
    const p = at(b), out = { p, back: b, far: gap(F, p) + b }; if (known.size > 400) known.clear(); known.set(up, out); return out;
  };
}

/** The six orbits as brass bands, like the rings of an old armillary sphere: the far half (side -1) or the near half (side 1). */
export function bands(g, look, side, view, { wide = 9, ground }) {
  const lit = unit3([-0.55, -0.62, 0.6]), base = side > 0 ? look.brass : mix(look.brass, ground, 0.6), edge = side > 0 ? look.edge : mix(look.edge, ground, 0.5);
  for (let p = 0; p < 6; p++) {
    const a = onRing(p, 0), b = onRing(p, 90), n = seen([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], view).map((v) => (v * wide) / 2);
    const pts = range(121, (i) => { const v = seen(onRing(p, i * 3), view), c = [v[0] * ORBIT, v[1] * ORBIT]; return { v, c, hi: [c[0] + n[0], c[1] + n[1]], lo: [c[0] - n[0], c[1] - n[1]] }; });
    const mid = [], hi = [], lo = [], ticks = [], quads = [];
    for (let i = 1; i < pts.length; i++) { const A = pts[i - 1], B = pts[i]; if ((A.v[2] + B.v[2]) * side <= 0) continue;
      const k = side * (A.v[0] * lit[0] + A.v[1] * lit[1] + A.v[2] * lit[2]); // the near half shows its outside, the far half its inside
      quads.push([[A.hi, B.hi, B.lo, A.lo], shade(base, side > 0 ? lerp(-0.4, 0.34, clamp((k + 0.35) / 1.3)) : lerp(-0.16, 0.12, clamp((k + 0.35) / 1.3)))]); mid.push([A.c, B.c]); hi.push([A.hi, B.hi]); lo.push([A.lo, B.lo]);
      if (side > 0) ticks.push([A.hi, [lerp(A.hi[0], A.lo[0], i % 5 ? 0.26 : 0.5), lerp(A.hi[1], A.lo[1], i % 5 ? 0.26 : 0.5)]]); }
    g.line(mid, { stroke: edge, width: side > 0 ? 4.4 : 3, cap: "butt" }).line(mid, { stroke: base, width: side > 0 ? 2.2 : 1.4, cap: "butt" });
    for (const [q, c] of quads) g.poly(q, { fill: c, stroke: c, width: 0.7 });
    if (wide > 5) g.line(ticks, { stroke: edge, width: 0.8, alpha: 0.6, cap: "butt" });
    g.line(hi, { stroke: edge, width: 1.1 }).line(lo, { stroke: edge, width: 1.1 });
  }
}
const unit3 = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };

/** A satellite with its antennas toward a page point. pale: 0-1 puts a light rim around the panels, for a dark page. */
export function sat(g, look, p, size, toward, o = {}) {
  const { pale = 0, alpha = 1 } = o, u = unit(sub(toward, p)), n = perp(u), k = size / 60;
  return g.with({ alpha }, () => { if (pale > 0.01) g.line([-1, 1].map((sd) => [add(p, n, sd * 26 * k), add(p, n, sd * 97 * k)]), { stroke: look.paper, thick: 28 * k + 3.4 * g.px, cap: "butt", alpha: pale }); satellite(g, look, p, { size, toward }); });
}

/** The calls from one satellite: one leaves every 10 thousandths of a second (fine: 0-1 adds the ones halfway between) and carries a clock that stopped when it left.
 *  They reach `to` after `late` thousandths. bead: radius of the clocks. waves: 0-1 draws the front of each call. tail: 0-1 the part of the way, from the satellite, that has already emptied. past: how far a clock runs on behind the phone. touch: where the line to the phone ends. */
export function calls(g, look, from, to, ms, o = {}) {
  const { bead = 12, fine = 0, tail = 0, late = 70, waves = 1, past = 0, touch } = o, L = dist(from, to), a = Math.atan2(to[1] - from[1], to[0] - from[0]), list = [];
  for (let k = Math.ceil(ms / 5 - 1e-6) - 1; ; k--) { const r = ((ms - k * 5) / late) * L; if (r > L * 1.0005 + past) break; if (r < tail * L || (k % 2 && fine < 0.02)) continue; list.push({ r, sent: k * 5, z: k % 2 ? fine : 1 }); }
  if (touch && tail < 1) { const way = [polar(tail * L, a, from), touch]; g.line(way, { stroke: look.edge, width: 3.6, cap: "butt" }).line(way, { stroke: look.straw, width: 1.8, cap: "butt" }); }
  if (waves > 0.01) for (const { r, z } of list) { const w = CONE * z * waves * clamp((r - tail * L) / 20) * clamp(1 - (r - L) / 16), arc = [from, r, a - w, a + w]; g.arc(...arc, { stroke: look.edge, width: 6, cap: "butt" }).arc(...arc, { stroke: look.straw, width: 3.6, cap: "butt" }); }
  for (const { r, sent, z } of list) small(g, look, polar(r, a, from), bead * z * clamp((r - tail * L) / (tail > 0.001 ? 20 : 1e-3)), sent);
}
/** The little clock that a call carries. Its yellow face is the color of the time that was sent. */
export function small(g, look, c, r, v) {
  const at = (u, q) => polar(r * q, (u / 100) * TAU - Math.PI / 2, c), tip = at(v, 0.82), n = sub(at(v + 25, 0.1), c);
  g.circle(add(c, [r * 0.12, r * 0.16]), r * 1.14, { fill: look.shadow, alpha: 0.25 }).circle(c, r * 1.14, { fill: g.linear(add(c, [-r, -r]), add(c, [r, r]), [[0, shade(look.brass, 0.45)], [0.5, look.brass], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.3 });
  g.circle(c, r * 0.93, { fill: g.radial(c, r, [[0, shade(look.straw, 0.4)], [1, shade(look.straw, 0.05)]], [c[0] - r * 0.3, c[1] - r * 0.35]), stroke: look.edge, width: 1.1 });
  g.line(range(10, (i) => [at(i * 10, 0.86), at(i * 10, i % 5 ? 0.72 : 0.62)]), { stroke: look.edge, thick: r * 0.05, cap: "butt" });
  g.poly([tip, add(c, n), at(v, -0.24), add(c, n, -1)], { fill: look.edge }).circle(c, r * 0.12, { fill: look.brass, stroke: look.edge, thick: r * 0.05 });
}
/** The phone's own clock. Its hand goes around once in a tenth of a second. sent: thousandths, the time inside the call. gap: 0-1 opens the wedge between the two. was: where the hand stood before it was turned back. note: where the unit is written, -1 below the middle, 1 at the upper left, clear of a hand that turns back, 0 nowhere. */
export function clock(g, look, c, r, { now, sent, gap = 1, tags = 1, ink = look.ink, was = now, note = -1 }) {
  const at = (v, q) => polar(r * q, (v / 100) * TAU - Math.PI / 2);
  return g.with({ at: c }, () => { // the hands stop short of the figures, so that both numbers can be read
    for (const [d, k] of [[0.14, 0.09], [0.09, 0.12]]) g.circle([r * d, r * d], r * 1.13, { fill: look.shadow, alpha: k });
    g.circle([0, 0], r * 1.13, { fill: g.linear([-r, -r], [r, r], [[0, shade(look.brass, 0.5)], [0.45, look.brass], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.3 }).circle([0, 0], r * 1.03, { stroke: shade(look.brass, 0.5), thick: r * 0.012, alpha: 0.8 });
    g.circle([0, 0], r, { fill: g.radial([0, 0], r, [[0, shade(look.paper, 0.35)], [0.8, look.paper], [1, shade(look.paper, -0.12)]]), stroke: look.edge, width: 1.1 });
    const h = (sent / 100) * TAU - Math.PI / 2, n = h + (mod(now - sent, 100) / 100) * TAU * gap; g.wedge([0, 0], r * 0.54, h, n, { fill: look.straw, stroke: look.edge, thick: r * 0.012 });
    g.line(range(100, (i) => [at(i, 0.96), at(i, i % 5 ? 0.92 : 0.88)]), { stroke: look.edge, thick: r * 0.008 }).line(range(10, (i) => [at(i * 10, 0.96), at(i * 10, 0.86)]), { stroke: look.edge, thick: r * 0.02 });
    range(10, (i) => g.type(String(i * 10), at(i * 10, 0.74), r * 0.15, { fill: look.edge, weight: 600 }));
    const hand = (v, fill, l, w) => { const p = at(v, l), q = at(v + 25, w); g.poly([p, q, at(v, -0.16), [-q[0], -q[1]]], { fill, stroke: look.edge, thick: r * 0.012 }); };
    if (was - now > 0.5) { const a = (v) => (v / 100) * TAU - Math.PI / 2, k = clamp((was - now) / 6); g.with({ alpha: 0.3 * k }, () => hand(was, look.slate, 0.64, 0.055)); if (was - now > 4) g.spin([0, 0], r * 0.62, a(was - 1.5), a(now + 2), { stroke: look.edge, width: 2.2, head: 9, alpha: clamp((was - now - 4) / 4) }); }
    hand(sent, look.straw, 0.64, 0.055); hand(now, look.slate, 0.64, 0.055);
    g.circle([0, 0], r * 0.07, { fill: look.brass, stroke: look.edge, thick: r * 0.012 });
    if (note) (note > 0 ? [["thousandths", -0.36, -0.24], ["of a second", -0.36, -0.13]] : [["thousandths of a second", 0, 0.3]]).forEach(([q, x, y]) => g.type(q, [r * x, r * y], r * 0.078, { fill: look.edge, italic: true, weight: 600 }));
    if (tags > 0.01) for (const [v, text] of [[sent, "sent"], [now, "now"]]) { const q = at(v, 1.13 + (13 * g.px) / r); g.label(text, q, { size: 17, bold: true, color: ink, alpha: tags, anchor: q[0] < -r * 0.3 ? "end" : q[0] > r * 0.3 ? "start" : "middle" }); }
  });
}
/** The line of places as a brass rod through the page points pts. Every `each` points there is a mark, 1,000 km from the last. */
export function rod(g, look, pts, each, { alpha = 1 } = {}) {
  const w = 5 * g.px, side = (i, k) => add(pts[i], perp(unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]))), k * g.px), marks = range(Math.floor((pts.length - 1) / each) + 1, (i) => [side(i * each, -8), side(i * each, 8)]);
  return g.with({ alpha }, () => { g.line(marks, { stroke: look.edge, width: 4.6, cap: "butt" }).line(marks, { stroke: shade(look.brass, 0.25), width: 2.2, cap: "butt" }).line(pts, { stroke: look.edge, thick: w + 2.4 * g.px }).line(pts, { stroke: look.brass, thick: w }).line(pts.map((_, i) => side(i, -1.2)), { stroke: shade(look.brass, 0.5), width: 1.2 }); });
}
/** The screw that sets the phone's clock: v from `lo` (slow) to `hi` (fast), in thousandths of a second. */
export const TURN = 30, dialAt = (v, c, r) => polar(r, rad((v - 0.7) * TURN - 90), c);
export function dial(g, look, c, r, v, [big, small] = []) {
  const tip = dialAt(v, c, r * 0.8), u = unit(sub(tip, c)), n = perp(u);
  for (const [d, k] of [[0.16, 0.09], [0.1, 0.12]]) g.circle(add(c, [r * d, r * d]), r * 1.14, { fill: look.shadow, alpha: k });
  g.circle(c, r * 1.14, { fill: g.linear(add(c, [-r, -r]), add(c, [r, r]), [[0, shade(look.brass, 0.5)], [0.45, look.brass], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.3 }).circle(c, r * 1.03, { stroke: shade(look.brass, 0.5), thick: r * 0.014, alpha: 0.8 });
  g.circle(c, r, { fill: g.radial(c, r, [[0, shade(look.paper, 0.35)], [0.8, look.paper], [1, shade(look.paper, -0.12)]]), stroke: look.edge, width: 1.1 });
  g.line(range(46, (i) => [dialAt(-1.5 + i / 10, c, r * 0.94), dialAt(-1.5 + i / 10, c, r * (i % 5 ? 0.87 : 0.79))]), { stroke: look.edge, thick: r * 0.018, cap: "butt" });
  g.type("slow", add(c, [-r * 0.62, r * 0.1]), r * 0.2, { fill: look.edge, italic: true, weight: 600 }).type("fast", add(c, [r * 0.62, r * 0.1]), r * 0.2, { fill: look.edge, italic: true, weight: 600 });
  if (big) g.type(big, add(c, [0, r * 0.5]), r * 0.3, { fill: look.edge, weight: 700 }).type(small, add(c, [0, r * 0.74]), r * 0.16, { fill: look.edge, italic: true, weight: 600 });
  g.poly([tip, add(c, n, r * 0.07), add(c, u, -r * 0.26), add(c, n, -r * 0.07)], { fill: look.slate, stroke: look.edge, width: 1.1 }).circle(c, r * 0.1, { fill: look.brass, stroke: look.edge, width: 1.1 });
}
/** A phone standing on the ground at page point p, h high, turned by rot. rests: 0-1, whether it casts a shadow there. unsure: 0-1 is the size of the pale ring around the dot on its map. */
export function phone(g, look, p, h, o = {}) {
  const { rot = 0, unsure = 0, rests = 1 } = o, w = h * 0.5, r = h * 0.075;
  return g.with({ at: p, rot }, () => {
    g.poly([[-w / 2, 0], [w / 2, 0], [w * 1.05, h * 0.09], [w * 0.1, h * 0.09]], { fill: look.shadow, alpha: 0.28 * rests });
    g.rect(-w / 2, -h, w, h, { r, fill: g.linear([-w / 2, 0], [w / 2, 0], [[0, shade(look.slate, 0.3)], [0.2, look.slate], [1, shade(look.slate, -0.4)]]), stroke: look.edge, width: 1.3 });
    const s = [-w * 0.43, -h * 0.955, w * 0.86, h * 0.91], X = (u, v) => [s[0] + u * s[2], s[1] + v * s[3]], dot = X(0.5, 0.46); g.rect(...s, { r: r * 0.7, fill: look.paper, stroke: look.edge, width: 0.9 });
    const q = r * 0.7, round = [[1, 0, -90], [1, 1, 0], [0, 1, 90], [0, 0, 180]].flatMap(([a, b, from]) => range(7, (i) => polar(q, rad(from + i * 15), [s[0] + (a ? s[2] - q : q), s[1] + (b ? s[3] - q : q)]))); // the glass has round corners, and the map fills it
    g.with({ clip: round }, () => { g.poly([X(0, 0.62), X(0.4, 0.7), X(0.62, 0.86), X(1, 0.9), X(1, 1), X(0, 1)], { fill: look.sea }).poly([X(0.62, 0), X(1, 0), X(1, 0.34), X(0.74, 0.26)], { fill: look.meadow }).line([[X(0, 0.3), X(0.5, 0.46), X(1, 0.4)], [X(0.36, 0), X(0.5, 0.46), X(0.46, 0.74)]], { stroke: look.straw, thick: h * 0.045 });
      g.circle(dot, h * lerp(0.075, 0.4, unsure), { fill: look.route, alpha: 0.24, stroke: look.route, width: 1 }).circle(dot, h * 0.04, { fill: look.route, stroke: look.paper, thick: h * 0.012 }); });
    g.poly(round, { stroke: look.edge, width: 0.9 });
  });
}
