// What the LED page is made of: the lamp cut open, the chip as a block whose heights are energies, the waves it throws off, and the white disc they meet on.
// One number, E, is the drop in electronvolts. It sets the height of the wall (KE units for every electronvolt), the length of the wave (1240 / E) and the color.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, cubic, lerp, part, range, smooth, upto } from "../../engine/math.mjs";
import { alpha, mix, shade, wavelength } from "../../engine/color.mjs";
import { electron, hole } from "./parts.mjs";

export const KE = 52, A = 152, D = 92, DEEP = 200, SEAM = 24, R = 9.5;
const ROWS = [75, 45, 15, -15, -45, -75], ORDER = [2, 5, 0, 3, 1, 4], EVERY = 0.6, ROUND = EVERY * ROWS.length, SPEED = 460, LANDS = 0.17;
/** How far a wave gets in one round of its row. */
export const ROUNDTRIP = ROUND * SPEED;
export const nm = (E) => 1240 / E;
/** The color the eye gives that light. The engine's spectrum is printed ink, so the long end is brought closer to the red of a lamp that glows. */
export const lightOf = (E) => mix(wavelength(nm(E)), "#ee3529", 0.88 * smooth(part(nm(E), 598, 628)));
/** How much of this light the eye can see: 1 between red and violet, 0 past both ends. */
export const seen = (E) => smooth(part(nm(E), 385, 415)) * (1 - smooth(part(nm(E), 690, 745)));

/** Where each row of electrons is in its round, 0 to 1. An electron that has gone over the wall always finishes its fall, whatever the push does next. */
export const clock = (seed = 0) => {
  const first = ORDER.map((o) => (0.12 + seed + o / ROWS.length) % 1); let last = null, at = first.slice(), wait = first.map(() => 0);
  return (t, flow, hands, still) => {
    if (still) return { at: first, go: flow, flow };
    const dt = last == null ? 0 : t - last; last = t; if (!hands && flow < 0.01) at = first.slice(); if (!(dt > 0 && dt < 1.1)) return { at, go: flow, flow };
    const n = dt / ROUND;
    at = at.map((p, i) => {
      if (!hands) return (p + n * flow) % 1;
      if (flow > 0.5) { if (wait[i] > 0) { wait[i] -= dt; return p; } return (p + n) % 1; }
      if (p === 0) return 0; if (p < 0.03) return Math.max(0, p - n); if (p + n < 1) return p + n; wait[i] = ORDER[i] * EVERY; return 0;
    });
    return { at: at.slice(), go: hands ? 1 : flow, flow };
  };
};

// ---- the way of one electron. u counts places: -4 is inside the minus contact, -3 to 0 the queue on the high side, 0.45 the edge of the wall,
// 1 to 4 the four empty places on the low side, 5 inside the plus contact. Returns x, height, and the height of the floor under it.
const fall = (p) => (p < 0.06 ? 0.45 * smooth(p / 0.06) : p < LANDS ? 0.45 + 0.55 * part(p, 0.06, LANDS) : 1 + smooth(part(p, 0.32, 0.4)) + smooth(part(p, 0.46, 0.54)) + smooth(part(p, 0.6, 0.68)) + smooth(part(p, 0.74, 0.92)));
const place = (u, hi, lo) => {
  if (u <= -3) return [lerp(-138, -110, smooth(part(u, -3.5, -3))), hi + lerp(-13, R, smooth(part(u, -4, -3.45))), hi];
  if (u <= 0) return [-38 + 24 * u, hi + R, hi];
  if (u < 0.3) { const k = u / 0.3; return [lerp(-38, -12, k), lerp(hi, lo, part(k, 0.5, 1) ** 2) + R, lo]; }
  if (u < 0.45) return [lerp(-12, 3, (u - 0.3) / 0.15), lo + R, lo];
  if (u < 1) { const k = (u - 0.45) / 0.55; return [lerp(3, 18, k), lerp(lo + R, R * 0.7, k * k), 0]; }
  if (u < 4) return [18 + 28 * (u - 1), R * 0.7 + 11 * Math.sin(Math.PI * (u % 1)), 0];
  const k = part(u, 4, 4.6); return [lerp(102, 138, k), k < 1 ? R * 0.7 + 11 * Math.sin(Math.PI * k) : lerp(R * 0.7, -13, part(u, 4.6, 5)), 0];
};

/** The chip. V is the push in volts, wall 0 to 1 raises the wall, tell 1 marks what is left to climb and 2 the fall as well, crowd 0 to 1 brings the electrons in, hot is the glow of a chip in its lamp. Returns the waves it has thrown off, to be drawn later. */
export function chip(g, K, { at = [0, 0], yaw = 0, pitch = 0, E, V = 0, wall = 1, hot = 0, crowd = 1, beat, t = 0, deep = DEEP, tell = 0 }) {
  const w = space(g, { yaw, pitch, at }), P = (x, y, z) => w.p([x, y, z]), hi = KE * V, lo = KE * E * wall, color = lightOf(E), vis = seen(E), go = beat.go, on = beat.flow * vis, fine = clamp((0.75 - g.px) / 0.35), signs = clamp((1.12 - g.px) / 0.1);
  const nC = shade(mix(K.iron, K.teal, 0.55), -0.3), pC = shade(mix(K.iron, K.vermilion, 0.4), -0.36), wC = mix(shade(K.glass, -0.42), color, 0.45 * on);
  const quad = (pts, n, c, low) => { const q = pts.map((p) => w.p(p)), f = w.tone(n, c); g.poly(q, { fill: low ? g.linear(q[0], q[3], [[0, shade(f, 0.06)], [0.5, shade(f, -0.16)], [1, shade(f, low)]]) : f, stroke: K.edge, width: 1.1 }); return q; };
  const top = (x0, x1, z, c, d = D) => quad([[x0, -d, z], [x1, -d, z], [x1, d, z], [x0, d, z]], [0, 0, 1], c), front = (x0, x1, z0, z1, c, low = -0.5) => quad([[x0, -D, z1], [x1, -D, z1], [x1, -D, z0], [x0, -D, z0]], [0, -1, 0], c, low), side = (x, z0, z1, c, low = -0.5) => quad([[x, -D, z1], [x, D, z1], [x, D, z0], [x, -D, z0]], [1, 0, 0], c, low);
  const flat = pitch > 1, turned = yaw < -1, sign = (x, z, plus) => { if (signs > 0) { const s = 6; g.line([[P(x - s, -D, z), P(x + s, -D, z)], ...(plus ? [[P(x, -D, z - s), P(x, -D, z + s)]] : [])], { stroke: K.edge, thick: 2.6, alpha: 0.8 * signs }); } };
  // atoms of the crystal, in rows, on the cut face
  const atoms = (x0, x1, z1, c) => { if (fine > 0.01) for (let x = x0 + 9; x < x1 - 4; x += 16.6) for (let z = -deep + 12; z < z1 - 6; z += 16.6) g.circle(P(x, -D, z), 1.7, { fill: shade(c, 0.35), alpha: 0.3 * fine * part(z1 - z, 6, 20) }); };
  if (pitch > 6) g.shadow(P(10, 0, -deep), 265, 70, 0.9 * part(pitch, 6, 20));
  if (on > 0.01) g.glow(P(10, 0, 40), 430, color, 0.26 * on);
  const flash = beat.at.map((p) => go * vis * (p < 0.09 ? 0 : p < LANDS ? 0.55 * part(p, 0.09, LANDS) : Math.exp(-(p - LANDS) * ROUND * 3.4)));
  const shine = (q, k) => g.with({ clip: q }, () => ROWS.forEach((y, i) => flash[i] > 0.02 && g.glow(P(12, y, 14), 120, color, k * flash[i])));
  // the low side, with its empty places
  if (turned) side(A, -deep, -42, pC); front(0, A, -deep, 0, pC); atoms(0, A, 0, pC);
  if (flat) { const q = top(0, A, 0, pC); if (on > 0) { g.poly(q, { fill: g.linear(P(0, 0, 0), P(A * 0.8, 0, 0), [[0, alpha(color, 0.5 * on)], [1, alpha(color, 0)]]), blend: "screen" }); shine(q, 0.6); } }
  if (turned) side(A, -42, 0, K.brass, -0.3); front(A - 28, A, -42, 0, K.brass, -0.3); sign(A - 14, -21, true);
  if (flat) { top(A - 28, A, 0, K.brass); top(A - 24, A - 4, 0, K.edge, D - 8); w.decal([0, 0, 0], [1, 0, 0], [0, -1, 0], (d) => { for (const y of ROWS) for (let i = 0; i < 4; i++) hole(d ?? g, K, [18 + 28 * i, -y], 9.4); }); w.done(); }
  // the high side
  front(-A, -SEAM, -deep, hi, nC); atoms(-A + 28, -SEAM, hi, nC); front(-A, -A + 28, hi - 42, hi, K.brass, -0.3); sign(-A + 14, hi - 21, false);
  if (flat) { top(-A, -SEAM, hi, nC); top(-A, -A + 28, hi, K.brass); top(-A + 4, -A + 24, hi, K.edge, D - 8); }
  if (turned && hi > lo) { const q = side(-SEAM, lo, hi, nC, -0.2); shine(q, 0.25); }
  const volts = smooth(part(V, 0.2, 0.7)) * smooth(part(P(-124, -D, 0)[0] - g.env.view[0], -6, 8)); if (volts > 0.01) { w.decal([0, -D, 0], [1, 0, 0], [0, 0, -1], (d) => (d ?? g).type(`${V.toFixed(1)} V`, [-84, -hi + 80], 36, { fill: K.ink, alpha: 0.92 * volts, anchor: "middle", weight: 500 })); w.done(); }
  // electrons
  const ball = (u, y, k) => {
    const [x0, z, floor] = place(u, hi, lo), still = u > -3 && u <= 0 ? 1 : 0, x = x0 + still * 0.7 * Math.sin(t * 2.3 + k * 2.1 + y), sunk = z - floor; if (sunk < -R * 0.9 || !flat) return;
    const c = P(x, y, z), dull = smooth(part(u, 0.97, 1.35)), pal = dull > 0 ? { ...K, charge: mix(K.charge, shade(mix(K.charge, K.vermilion, 0.24), -0.26), dull) } : K, minus = clamp((R / g.px - 8) / 1.2), paint = () => { electron(g, pal, c, R, { glow: 0.8 * (1 - dull), sign: false }); if (minus > 0) g.line([[c[0] - R * 0.45, c[1]], [c[0] + R * 0.45, c[1]]], { stroke: K.edge, thick: R * 0.2, alpha: 0.85 * minus }); };
    if (u < 0.3 || u > 1) g.ellipse(P(x + 3, y, floor), R * 0.95, R * 0.95 * Math.sin((pitch * Math.PI) / 180), { fill: K.shadow, alpha: 0.42 * part(sunk, 0, R * 0.7) });
    if (u > 0.5 && u < 1.35 && vis > 0) { // the way it fell, in the color of the light it gives off
      const u0 = Math.max(0.45, u - 0.42), u1 = Math.min(u, 1), q = range(13, (i) => { const [a, b] = place(lerp(u0, u1, i / 12), hi, lo); return P(a, y, b); }), e = (m) => q.map((c, i) => [c[0] + m * R * 0.5 * (i / 12) ** 1.2, c[1]]);
      if (u1 > u0) g.poly([...e(1), ...e(-1).reverse()], { fill: g.linear(q[0], q[12], [[0, alpha(color, 0)], [1, alpha(mix(color, K.charge, 0.35), 0.45 * go * vis)]]), blend: "screen" });
    }
    if (sunk > R * 0.6) return paint();
    const y1 = P(x, y, floor)[1] + R * 0.8 * Math.sin((pitch * Math.PI) / 180); g.with({ clip: [[c[0] - 40, y1 - 60], [c[0] + 40, y1 - 60], [c[0] + 40, y1], [c[0] - 40, y1]] }, paint);
  };
  const all = ROWS.flatMap((y, i) => range(5, (k) => {
    const p = beat.at[i], flow = k ? -k + smooth(part(p, 0.06 + 0.06 * k, 0.18 + 0.06 * k)) : fall(p), home = lerp(-4, -k, smooth(part(crowd, 0.1 * k + 0.03 * i, 0.45 + 0.1 * k + 0.03 * i)));
    return [lerp(home, flow, go), y, k];
  }));
  const over = hi >= lo - 1; for (const [u, y, k] of all) if (!over && u <= 0.15) ball(u, y, k);
  // the wall at the seam
  front(-SEAM, 0, -deep, lo, wC); if (turned && lo > 0.5) { const q = side(0, 0, lo, wC, -0.35); if (on > 0) { g.poly(q, { fill: g.linear(P(0, 0, 0), P(0, 0, lo), [[0, alpha(color, 0.75 * on)], [1, alpha(color, 0.12 * on)]]), blend: "screen" }); shine(q, 0.75); } }
  if (flat) top(-SEAM, 0, lo, wC);
  if (hot > 0.01) { g.poly([P(-A, -D, 0), P(A, -D, 0), P(A, -D, -deep), P(-A, -D, -deep)], { fill: g.linear(P(-A, -D, 0), P(A, -D, 0), [[0, alpha(color, 0.35 * hot)], [0.46, alpha(color, 0.95 * hot)], [1, alpha(color, 0.4 * hot)]]), blend: "screen" }); g.poly([P(-SEAM, -D, 0), P(0, -D, 0), P(0, -D, -deep), P(-SEAM, -D, -deep)], { fill: mix(color, K.ink, 0.86), alpha: hot }); g.glow(P(-SEAM / 2, -D, -deep / 2), 330, color, 0.8 * hot); }
  for (const [u, y, k] of all) if (over || u > 0.15) ball(u, y, k);
  if (tell > 0 && flat) { // two different lengths: the battery shortens the climb, and only the crystal changes the fall
    const mark = (x, a, b, words, k, end) => { if (k < 0.01) return; const p = P(x, -D - 3, a), q = P(x, -D - 3, b), c = 5 * g.px; g.line([[p, q], [[p[0] - c, p[1]], [p[0] + c, p[1]]], [[q[0] - c, q[1]], [q[0] + c, q[1]]]], { stroke: K.ink, width: 1.8, alpha: k, cap: "butt" }).label(words, end ? [q[0] + 4 * g.px, Math.min(q[1], P(-70, ROWS[0], hi + 2 * R)[1]) - 13 * g.px] : [p[0] + 4 * g.px, p[1] + 19 * g.px], { size: 15, bold: true, anchor: end ? "end" : "start", alpha: k, halo: K.edge }); };
    mark(-SEAM - 9, hi, lo, `${Math.max(0, E - V).toFixed(1)} V to climb`, clamp(tell) * part(lo - hi, 9, 16), true); mark(9, 0, lo, `falls ${E.toFixed(1)} eV`, clamp(tell - 1) * part(lo, 20, 40), false);
  }
  return beat.at.map((p, i) => ({ from: P(18, ROWS[i], 12), d: (p - LANDS) * ROUND * SPEED, wave: nm(E) * 0.1, color, vis, a: go })).filter((q) => q.a > 0.01);
}

/** The way a wave takes: a bent line through four control points, and straight on from there. at(s) is the point s along it and the direction there. */
export const way = (c) => {
  const pts = cubic(...c, 40), far = [0]; for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const n = pts.length - 1; let i = 1;
  return { len: far[n], at: (s) => { while (i < n && far[i] < s) i++; while (i > 1 && far[i - 1] > s) i--; const a = pts[i - 1], b = pts[i], l = far[i] - far[i - 1] || 1, k = (s - far[i - 1]) / l; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), (b[0] - a[0]) / l, (b[1] - a[1]) / l]; } };
};
/** One speck of light: a wave that has gone d along its path. Its length on the page is a tenth of a unit for every nanometer, and all of them travel equally fast. */
export function ribbon(g, K, { path, d, wave, color, vis, a, stop = 1e5, gone = [1050, 1290], amp = 20, thick = 10 }) {
  const fade = a * (1 - smooth(part(d, ...gone))), long = Math.min(268, wave * 4.2), N = g.px < 0.4 ? 230 : 110; if (d <= 0 || fade < 0.01 || d - long > stop) return;
  const pts = range(N + 1, (i) => { const q = i / N, s = clamp(d - long + long * q, 0, stop), e = Math.sin(Math.PI * q) ** 1.1 * part(s, 0, 40) * part(stop - s, 0, 60), y = amp * e * Math.sin(((q - 1) * long * TAU) / wave), [x0, y0, ux, uy] = path.at(s); return [x0 - uy * y, y0 + ux * y, e]; });
  const v = g.env.view, near = pts.some((p) => p[0] > v[0] - 40 && p[0] < v[2] + 40 && p[1] > v[1] - 40 && p[1] < v[3] + 40); if (!near) return;
  const body = (k) => { const side = (m) => pts.map((p, i) => { const b = pts[Math.min(N, i + 1)], c = pts[Math.max(0, i - 1)], dx = b[0] - c[0], dy = b[1] - c[1], l = Math.hypot(dx, dy) || 1, h = (m * k * thick * Math.min(1, p[2] * 6) * (0.22 + 0.78 * p[2])) / 2; return [p[0] - (dy / l) * h, p[1] + (dx / l) * h]; }); return [...side(1), ...side(-1).reverse()]; };
  if (vis > 0.01) { for (let k = 1.4; k < 5; k += 0.3) g.poly(body(k), { fill: color, alpha: 0.03 * fade * vis, blend: "screen" }); g.poly(body(1), { fill: color, alpha: fade * vis }); g.poly(body(0.32), { fill: mix(color, K.ink, 0.62), alpha: 0.9 * fade * vis }); }
  if (vis < 0.99) g.line(pts.filter((p) => p[2] > 0.02), { stroke: K.soft, width: 1.8, dash: [5, 5], alpha: 0.8 * fade * (1 - vis) }); // light the eye can't see
}

/** A disc of thin porcelain on a brass rod, let down from above. The light arrives behind it and glows through. Where the three pools lie over each other they add up to white. */
export const pools = (at, tall) => (tall ? [0.7, 2.79, 4.89] : [3.67, 1.57, -0.52]).map((a) => [at[0] + 45 * Math.cos(a), at[1] + 45 * Math.sin(a)]);
/** How far the disc still has to come. It is in place at half. */
export const away = (k) => 1700 * (1 - smooth(part(k, 0, 0.5)));
export function disc(g, K, { at, k, colors, tall, spots }) {
  if (k < 0.005) return; const come = away(k), c = tall ? [at[0] + come, at[1]] : [at[0], at[1] - come], r = 150, on = smooth(part(k, 0.38, 0.54)), base = shade(K.porcelain, -0.74);
  const rod = () => [[0, shade(K.brass, -0.2)], [0.35, shade(K.brass, 0.4)], [1, shade(K.brass, -0.55)]], o = { stroke: K.edge, width: 1.1 }; // from above, or from the side on a phone, clear of the words at the top
  if (tall) g.rect(c[0] + r - 10, c[1] - 7, 3010, 14, { fill: g.linear([0, c[1] - 7], [0, c[1] + 7], rod()), ...o }); else g.rect(c[0] - 7, c[1] - r - 3000, 14, 3010, { fill: g.linear([c[0] - 7, 0], [c[0] + 7, 0], rod()), ...o });
  if (on > 0) g.glow(c, 420, K.ink, 0.2 * on);
  g.circle([c[0] + 6, c[1] + 7], r, { fill: shade(K.porcelain, -0.85), stroke: K.edge, width: 1.2 });
  g.circle(c, r, { fill: g.linear([c[0] - r, c[1] - r], [c[0] + r, c[1] + r], [[0, shade(base, 0.16)], [1, shade(base, -0.25)]]), stroke: K.edge, width: 1.2 }); g.arc(c, r - 4, Math.PI * 0.95, Math.PI * 1.6, { stroke: shade(K.porcelain, 0.1), width: 1.4, alpha: 0.7 });
  if (on > 0) g.with({ clip: range(60, (i) => [c[0] + (r - 5) * Math.cos((i / 60) * TAU), c[1] + (r - 5) * Math.sin((i / 60) * TAU)]) }, () => spots.map((q) => [q[0] + c[0] - at[0], q[1] + c[1] - at[1]]).forEach((q, i) => g.circle(q, 88, { fill: g.radial(q, 88, [[0, alpha(colors[i], on)], [0.86, alpha(colors[i], 0.96 * on)], [1, alpha(colors[i], 0)]]), blend: "screen" })));
}

// ---- The lamp, lying with its dome to the right, cut open along the middle. The chip sits at 0, 0. Half a millimeter is about 260.
const DOME = [[-2420, -1508], [-1900, -1508], [-1900, -1300], ...range(41, (i) => { const a = -Math.PI / 2 + (Math.PI * i) / 40; return [750 + 1300 * Math.cos(a), 1300 * Math.sin(a)]; }), [-1900, 1300], [-1900, 1345], [-2420, 1345]];
const HOLDER = [[236, -470], [236, 470], [90, 560], [-700, 940], [-1330, 940], [-1500, 790], [-14000, 790], [-14000, 530], [-1500, 530], [-1200, 340], [-640, -90], [-350, -390], [-170, -470]], POST = [[-60, -690], [-60, -950], [-330, -1010], [-1250, -950], [-1480, -790], [-14000, -790], [-14000, -530], [-1350, -530], [-900, -640], [-330, -650]];
const BOWL = [[-A, -160], [236, -400], [236, 400], [-A, 160]], GOLD = cubic([-190, -950], [140, -1250], [620, -520], [A + 6, -8], 40);
/** lit 0 to 1. skin is the clear plastic, off once we are inside it. slide moves the metal away to the left, and the gold wire lets go first. */
export function lamp5(g, K, { at, lit, color, skin = 1, slide = 0, inside }) {
  const tin = shade(K.iron, 0.24), c = K.glass, go = smooth(part(slide, 0.12, 1)), near = clamp((7 - g.px) / 3.5), calm = lerp(1, 0.3, near);
  g.with({ at }, () => {
    if (skin > 0.01 && lit > 0.01) {
      g.glow([300, 0], 3300, color, 0.36 * lit * skin * calm);
      for (let j = 0; j < 9; j++) g.glow([1500 + 640 * j, 0], 900 + 260 * j, color, 0.27 * lit * skin * calm * (1 - j / 9.6)); // the beam, widening as it leaves the round end
    }
    if (skin > 0.01) { g.poly(DOME, { fill: g.linear([0, -1300], [0, 1300], [[0, shade(c, 0.1)], [0.15, mix(c, K.ground, 0.7)], [0.5, mix(c, K.ground, 0.88)], [0.85, mix(c, K.ground, 0.7)], [1, shade(c, 0.1)]]), alpha: 0.4 * skin, blend: "screen" }); if (lit > 0.01) g.poly(DOME, { fill: g.radial([100, 0], 2700, [[0, alpha(color, 0.75 * lit)], [0.3, alpha(color, 0.42 * lit)], [0.65, alpha(color, 0.24 * lit)], [1, alpha(color, 0.12 * lit)]]), alpha: skin * calm, blend: "screen" }); }
    g.with({ at: [-5600 * go ** 3, 0] }, () => {
      for (const [S, y0, y1] of [[POST, -1010, -530], [HOLDER, -470, 940]]) { g.poly(S, { fill: g.linear([0, y0], [0, y1], [[0, shade(tin, 0.3 - 0.3 * near * lit)], [0.12, shade(tin, -0.3 * near * lit)], [0.55, shade(tin, -0.24 - 0.3 * near * lit)], [1, shade(tin, -0.55 - 0.2 * near * lit)]]), stroke: K.edge, width: 1.3 }); if (lit > 0.01) g.poly(S, { fill: g.radial([200, 0], 1500, [[0, alpha(color, 0.8 * lit * calm)], [0.4, alpha(color, 0.4 * lit * calm)], [1, alpha(color, 0.06 * lit)]]), blend: "screen" }); }
      for (const m of [-1, 1]) { const lip = [[236, m * 470], [236, m * 400], [-A, m * 160], [-A - 40, m * 160], [-A - 40, m * 210], [150, m * 470]]; g.poly(lip, { fill: shade(tin, 0.1), stroke: K.edge, width: 1 }); if (near > 0) g.hatch(lip, { gap: 17, slope: 0.9, stroke: K.edge, width: 0.9, alpha: 0.5 * near }); }
      g.poly([[-A - 40, -210], [-A, -160], [-A, 160], [-A - 40, 210]], { fill: shade(tin, 0.1), stroke: K.edge, width: 1 });
      g.poly(BOWL, { fill: g.linear([0, -400], [0, 400], [[0, shade(tin, -0.6)], [0.4, shade(tin, -0.2)], [0.75, shade(tin, 0.35)], [1, shade(tin, 0.05)]]), stroke: K.edge, width: 1.1 });
      if (lit > 0.01) g.poly(BOWL, { fill: g.radial([0, 0], 470, [[0, alpha(mix(color, K.ink, 0.25 * (1 - near)), lit)], [0.45, alpha(color, 0.8 * lit)], [1, alpha(color, 0.3 * lit)]]), blend: "screen" });
    });
    g.with({ at: [-at[0], -at[1]] }, inside);
    g.with({ at: [-5600 * go ** 3, 0] }, () => { const k = 1 - smooth(part(slide, 0, 0.16)), l = k > 0.99 ? GOLD : upto(GOLD, Math.max(0.02, k)); g.line(l, { stroke: K.edge, thick: 24 }); g.line(l, { stroke: K.brass, thick: 17 }); g.line(l.map(([x, y]) => [x - 2, y - 4]), { stroke: shade(K.brass, 0.5), thick: 4 }); g.circle(l.at(-1), 22, { fill: g.radial([l.at(-1)[0] - 7, l.at(-1)[1] - 8], 30, [[0, shade(K.brass, 0.6)], [1, shade(K.brass, -0.3)]]), stroke: K.edge, width: 1 }); });
    if (lit > 0.01) { g.glow([60, 0], 1250, color, 0.75 * lit * lerp(1, 0.62, near)); g.glow([0, 0], 420, mix(color, K.ink, 0.5 - 0.3 * near), 0.75 * lit * lerp(1, 0.6, near)); }
    if (skin > 0.01) { const hi = shade(c, 0.6), al = skin * 0.4 * (1 - 0.8 * near); g.line([[-1720, -1010], [640, -1010]], { stroke: hi, thick: 92, alpha: al, cap: "round" }); g.arc([750, 0], 1040, -1.35, -0.42, { stroke: hi, thick: 74, alpha: al, cap: "round" }); g.line([[-1720, 1130], [800, 1130]], { stroke: hi, thick: 30, alpha: al * 0.6, cap: "round" }); g.line([[-2330, -1400], [-1990, -1400]], { stroke: hi, thick: 60, alpha: al, cap: "round" }); g.line([[-1900, -1300], [-1900, 1300]], { stroke: c, width: 1, alpha: 0.5 * skin }); g.poly(DOME, { stroke: mix(shade(c, 0.15), color, 0.5 * lit), width: 1.6, alpha: 0.95 * skin }); }
  });
}
