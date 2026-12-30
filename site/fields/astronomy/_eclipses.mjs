// Scenes used only by eclipses.mjs.
import { TAU, add, clamp, hash, lerp, phase, polar, rad, range, ring } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { add3, space } from "../../engine/solid.mjs";
import { EARTH, MOON, corona, earth, facing, moon, star, sun, watcher } from "./parts.mjs";

export const LEAN = 5.145, TRUE = 6033; // the lean of the Moon's path, and its real distance when Earth is 100 wide on each side
const HALF = 55; // how far the pale outer shadow reaches at Earth: 3,500 km, a little over half of Earth's radius

/** How much of the Sun is hidden at a distance u from the middle of the shadow (0 middle, 1 outer edge). Two discs of the same size sliding apart. */
const hidden = (u) => { const d = clamp(u) * 2; return (2 * Math.acos(d / 2) - (d / 2) * Math.sqrt(Math.max(0, 4 - d * d))) / Math.PI; };

/** A ring lying on the sunlit side of the Earth, around the line where the shadow lands. */
export function onGround(w, y, z, r) {
  if (Math.hypot(y, z) - r > EARTH) return null;
  return range(64, (i) => {
    let Y = y + r * Math.cos((i / 64) * TAU), Z = z + r * Math.sin((i / 64) * TAU); const h = Math.hypot(Y, Z); if (h > EARTH * 0.9995) { Y *= (EARTH * 0.9995) / h; Z *= (EARTH * 0.9995) / h; }
    let n = [-Math.sqrt(Math.max(0, EARTH * EARTH - Y * Y - Z * Z)), Y, Z]; const e = w.eye, d = n[0] * e[0] + n[1] * e[1] + n[2] * e[2];
    if (d < 0) { n = n.map((v, k) => v - e[k] * d); const l = Math.hypot(...n) || 1; n = n.map((v) => (v * EARTH) / l); }
    return w.p(n);
  });
}
/** The smallest shape around a set of points. */
export function hull(pts) {
  const q = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const o = []; for (const p of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } return o.slice(0, -1); };
  return [...half(q), ...half(q.reverse())];
}
/** The Moon's shadow where it falls on the ground: a dark middle and a pale outer shadow, as dark as the share of the Sun that is hidden. */
export function footprint(g, look, w, y, z, a = 1, core = 4) {
  if (a <= 0.01) return; const N = 56; let T = 1;
  for (let i = 0; i < N; i++) { const r = lerp(HALF, core, (i + 0.5) / N), t = 1 - 0.93 * hidden((r - core) / (HALF - core)), pts = onGround(w, y, z, r); if (pts) g.poly(pts, { fill: look.edge, alpha: a * (1 - t / T) }); T = t; }
  const pts = onGround(w, y, z, core); if (pts) g.poly(pts, { fill: shade(look.edge, -0.5), alpha: a });
}

/** The black Sun in the scene below: where it is and its radius. */
export const blackSun = (tall) => (tall ? { S: [20, -215], R: 88 } : { S: [150, -150], R: 122 });
/** Under the shadow at midday. Drawn 1440 wide, centered on 0,0. */
export function underneath(g, look, { tall, t, h }) {
  const W = 2600, H = 215, { S, R } = blackSun(tall);
  g.rect(-W, -W, 2 * W, W + H + 40, { fill: g.linear([0, -560], [0, H], [[0, shade(look.ground, -0.45)], [0.55, look.ground], [0.8, mix(look.ground, look.rust, 0.3)], [0.93, mix(look.rust, look.sun, 0.35)], [1, mix(look.sun, look.light, 0.6)]]) });
  for (let i = 0; i < 70; i++) { const p = [spreadX(i) * 1100, -640 + hash(i, 302) * 640], k = hash(i, 303); g.circle(p, 0.9 + 1.5 * k ** 4, { fill: look.cream, alpha: (0.25 + 0.6 * k) * clamp((150 - p[1]) / 320) * (0.85 + 0.15 * Math.sin(t * (1 + k) + i)) }); }
  // long bars of cloud, lit from beyond the edge of the shadow
  for (let i = 0; i < 11; i++) { const y = H - 26 - 15 * i - 6 * hash(i, 311), x = spreadX(i + 30) * 760, l = 130 + 260 * hash(i, 312), h = 2 + 4 * hash(i, 313); g.poly([...range(21, (k) => [x + lerp(-l, l, k / 20), y - h * Math.sin((k / 20) * Math.PI) * (1 + 0.4 * Math.sin(k * 1.7 + i))]), ...range(21, (k) => [x + lerp(l, -l, k / 20), y + h * 0.35 * Math.sin((k / 20) * Math.PI)])], { fill: mix(look.rust, look.ground, clamp(0.25 + i * 0.07)), alpha: 0.75 }); }
  star(g, look, [S[0] - (tall ? 118 : 330), S[1] + 150], { size: 3.2, glow: 0.9, rays: 13 }); // Venus comes out in the middle of the day
  g.glow(S, R * 4.2, mix(look.cream, look.sea, 0.35), 0.28);
  corona(g, look, S, R, { strength: 1 });
  for (const [f, sp, k] of [[207, 0.1, 0.1], [313, 0.08, 0.08], [48, 0.05, 0.06]]) for (let i = 0; i < 4; i++) g.line(range(17, (j) => { const h = (Math.PI * j) / 16; return polar(R * (0.985 + k * (1 - i * 0.22) * Math.sin(h)), rad(f) + sp * Math.cos(h) * (1 - i * 0.12), S); }), { stroke: shade(look.rust, i % 2 ? 0 : 0.25), thick: R * 0.012 });
  g.circle(S, R, { fill: g.radial(S, R, [[0, shade(look.ground, -0.55)], [0.9, shade(look.ground, -0.62)], [1, shade(look.ground, -0.3)]]) });
  const hill = (y, h, s, c) => g.poly([[-W, 2000], ...range(121, (i) => { const x = lerp(-W, W, i / 120); return [x, y - h * (0.5 + 0.35 * Math.sin(x * 0.0042 + s) + 0.15 * Math.sin(x * 0.013 + s * 3))]; }), [W, 2000]], { fill: c });
  hill(H + 14, 34, 0.4, mix(look.edge, look.rust, 0.2)); hill(H + 42, 40, 2.2, mix(look.edge, look.ground, 0.3)); hill(H + 118, 74, 4.4, look.edge);
  const rim = mix(look.cream, look.light, 0.4), at = tall ? [-26, 292] : [h < 480 ? 110 : -60, 285]; // on a phone on its side the words take the left
  watcher(g, look, at, 172, S, { color: shade(look.edge, -0.4), rim, point: 1 }); watcher(g, look, [at[0] - 74, at[1] + 6], 104, S, { color: shade(look.edge, -0.4), rim, point: 0 });
}
const spreadX = (i) => hash(i, 301) * 2 - 1;

/** The Moon in page units, at c with radius r. into: how far Earth's shadow has slid across it, 0 to 1.
 *  swing: how far the Sun has gone around it, 0 (behind us, a full Moon) to pi (behind the Moon, a new one). pitch: how far we look down on it. */
export function redMoon(g, look, c, r, into, { pitch = 0, swing = 0 } = {}) {
  if (into > 0) g.glow(c, r * 1.8, mix(look.rust, look.sun, 0.35), 0.22 * into);
  moon(space(g, { yaw: 0, pitch, at: c }), look, { r, earth: [0, -1, 0], sun: [-Math.sin(swing) * 1e6, -Math.cos(swing) * 1e6, 0], night: 0.94 * clamp(swing * 3) }).done();
  if (into <= 0) return;
  const U = r * 2.67, o = add(c, [lerp(U + r * 1.25, U * 0.42, into), lerp(-r * 0.9, -U * 0.4, into)]); // Earth's shadow is 2.7 Moons wide out there
  const deep = mix(look.rust, look.edge, 0.55), glow = mix(look.rust, look.sun, 0.35);
  g.with({ clip: ring(c, r * 1.002, 160) }, () => {
    for (let i = 0; i < 14; i++) g.circle(o, U + (r * 1.1 * (14 - i)) / 14, { fill: look.edge, alpha: 0.03 }); // the pale outer shadow
    // the dark one: light bent through our air is red, and a thin blue edge comes through the ozone
    const tint = [[0, deep], [0.3, mix(look.rust, look.edge, 0.3)], [0.55, shade(look.rust, 0.1)], [0.74, mix(look.rust, look.sun, 0.6)], [0.87, mix(look.sun, look.light, 0.5)], [0.94, look.cream], [0.98, mix(look.sea, look.cream, 0.55)], [1, look.cream]];
    g.circle(o, U * 1.012, { fill: g.radial(o, U * 1.012, tint), blend: "multiply" });
    g.circle(o, U * 1.012, { fill: g.radial(o, U * 1.012, [[0, alpha(look.rust, 0.12)], [0.4, alpha(look.rust, 0.4)], [0.7, alpha(glow, 0.42)], [0.9, alpha(look.light, 0.22)], [1, alpha(look.sea, 0)]]), blend: "screen" });
    g.circle(c, r, { fill: g.radial(c, r, [[0, alpha(look.edge, 0)], [0.8, alpha(look.edge, 0)], [1, alpha(look.edge, 0.3 * into)]]) });
  });
  g.circle(c, r * 1.004, { stroke: look.edge, thick: r * 0.012 });
}

/** The part of the Moon's sunlit face that lies less than R from the middle of Earth's shadow, as a shape on the page. It lies on the round Moon, so the edge of the shadow bends with it. */
function lit(w, M, R, r = MOON) {
  const off = Math.hypot(M[1], M[2]), to = off > 1e-6 ? [-M[1] / off, -M[2] / off] : [1, 0], e = w.eye, t0 = Math.max(-r, off - R), t1 = Math.min(r, off + R); if (t0 >= t1 - 0.01) return null;
  const c = [to[0] * (t0 + t1) / 2, to[1] * (t0 + t1) / 2], o = [c[0] + M[1], c[1] + M[2]], reach = (p, d, q) => { const b = p[0] * d[0] + p[1] * d[1]; return -b + Math.sqrt(Math.max(0, b * b - (p[0] ** 2 + p[1] ** 2 - q * q))); };
  return range(120, (i) => {
    const d = [Math.cos((i / 120) * TAU), Math.sin((i / 120) * TAU)], rim = reach(c, d, r), l = Math.min(rim, reach(o, d, R)), y = c[0] + d[0] * l, z = c[1] + d[1] * l; let n = [-Math.sqrt(Math.max(0, r * r - y * y - z * z)), y, z];
    if (l === rim) { const q = DUSK * clamp((y * e[1] + z * e[2]) / (r * 0.3)), k = Math.sqrt(1 - q * q); n = [r * q, y * k, z * k]; } // day ends in a soft edge, a little way around the ball
    const k = n[0] * e[0] + n[1] * e[1] + n[2] * e[2]; if (k < 0) { n = n.map((v, j) => v - e[j] * k); const h = Math.hypot(...n) || 1; n = n.map((v) => (v * r) / h); } // what lies behind the edge of the ball ends at the edge
    return w.p(add3(M, n));
  });
}
const DUSK = 0.1, area = (q) => (q ? Math.abs(q.reduce((s, p, i) => { const n = q[(i + 1) % q.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0)) / 2 : 0);
/** How much of the bright face the reader sees is painted red, 0 to 1. U: half the width of Earth's dark shadow where the Moon is. */
export const redShare = (w, M, U) => area(lit(w, M, U)) / area(lit(w, M, 1e4));
/** The full Moon in Earth's shadow, drawn over the bright one: red as far as it is in. U and W: half the width of the dark shadow and of the pale one, where the Moon is. */
export function copper(g, look, w, M, U, W) {
  const inside = (R) => lit(w, M, R);
  for (let i = 0; i < 8; i++) { const q = inside(lerp(W, U, (i + 0.5) / 8)); if (q) g.poly(q, { fill: look.edge, alpha: 0.035 }); } // the pale shadow hardly shows
  const N = 18, tint = (t) => ramp([mix(look.rust, look.edge, 0.12), look.rust, shade(look.rust, 0.1), mix(look.rust, look.sun, 0.22), mix(look.rust, look.sun, 0.55)], t ** 3); let was = [255, 255, 255];
  for (let i = 0; i < N; i++) { // from the edge in, each step takes a little more light away
    const q = inside(U * (1 - i / N)), c = [1, 3, 5].map((j) => parseInt(tint(1 - (i + 0.5) / N).slice(j, j + 2), 16)); if (!q) break;
    g.poly(q, { fill: `rgb(${c.map((v, j) => Math.round(Math.min(1, v / was[j]) * 255)).join(",")})`, blend: "multiply" }); was = c;
  }
  const q = inside(U); if (q) g.poly(q, { fill: mix(look.rust, look.sun, 0.3), alpha: 0.2, blend: "screen" }); // and it glows a little, as embers do
}

/** A shadow in space: from p, `len` along `away`, r0 wide on each side at p and r1 at the far end. */
export function wedge(g, w, p3, away, len, r0, r1, o) {
  const p = w.p(p3), q = w.p(p3.map((v, k) => v + away[k] * len)), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
  g.poly([add(p, n, r0), add(q, n, r1), add(q, n, -r1), add(p, n, -r0)], o);
}

// ---- Earth's whole year, with the Moon's path leaning the same way all the way around
const A = 1000, Re = 78, Ro = 262, Rm = 21, STEEP = 21, UP = [Math.cos(rad(STEEP)), 0, Math.sin(rad(STEEP))], K = 220 / Rm;
const spotOn = (E, h) => [E[0] + Ro * Math.cos(h) * UP[0], E[1] + Ro * Math.sin(h), Ro * Math.cos(h) * UP[2]]; // a place on the leaning path. K makes its Moon as big as the red one
const newMoon = (E, f) => spotOn(E, Math.atan2(-Math.sin(f), -Math.cos(f) / UP[0]));
const flat = (o) => space({ look: { ink: "#000" } }, o), spinOf = (i, E) => facing({ at: E, lean: 180 }, 20 + i * 40, [E[0] * 0.2, -4000, 900]);
/** How far we look down on the year. */
export const tip = (tall) => (tall ? 58 : 27);
/** Where the middle of the year has to be, so that its nearest Moon sits at page point `m`. */
export const yearAt = (m, tall) => { const q = flat({ yaw: 0, pitch: tip(tall), scale: K }).p(newMoon([0, -A, 0], -Math.PI / 2)); return [m[0] - q[0], m[1] - q[1]]; };
export const YEARK = K;
/** The Earth on the right of the year, as numbers: its page place and radius, and its Moon in units where Earth is 100. The last screen starts from it. */
export const RIGHT = { at: (Y) => [Y[0] + A * K, Y[1]], r: Re * K, D: (Ro * EARTH) / Re, lean: -STEEP, spin: spinOf(2, [A, 0, 0]) };
/** Puts the right-hand Earth at page point `at` with radius r, seen from yaw and pitch, and says where the middle of the year goes. */
export const around = ({ at, r }, yaw, pitch, far) => { const scale = r / Re, q = flat({ yaw, pitch, scale }).p([A * far, 0, 0]); return { at: [at[0] - q[0], at[1] - q[1]], scale, yaw, pitch, far }; };
/** o: { at, yaw, pitch, scale, far (1, or more to push the Earths apart), light, line, ring (how strongly the sunlight, the lines and the marks show), less (this Earth is drawn elsewhere), nearest (false: its Moon is drawn elsewhere) } */
export function year(g, look, env, { at, yaw = 0, pitch = tip(env.tall), scale = K, far = 1, light = 1, line = 1, ring: mark = 1, less = -1, nearest = true }) {
  const px = g.px, small = env.tall || env.h < 480 ? 0.45 : 1, a = A * far, w = space(g, { yaw, pitch, at, scale }), N = 8, on = (r, f) => w.p([r * Math.cos(f), r * Math.sin(f), 0]), [x0, y0, x1, y1] = env.view;
  // sunlight spreading out in every direction, engraved like the beam
  const fade = (c, k) => { const o = on(0, 0); return g.with({ at: o, scale: [1, Math.max(0.02, Math.abs(Math.sin(rad(pitch))))], alpha: light }, () => c(g.radial([0, 0], a * 1.42 * scale, [[0, alpha(look.light, k)], [0.62, alpha(look.light, k * 0.62)], [1, alpha(look.light, 0)]]))); };
  if (light > 0) { fade((f) => g.circle([0, 0], a * 1.42 * scale, { fill: f }), 0.2); fade((f) => g.line(range(360, (i) => { const h = (i / 360) * TAU; return [polar(150 * scale, h), polar(a * (1.2 + 0.2 * hash(i, 330)) * scale, h)]; }), { stroke: f, width: 0.9, cap: "butt" }), 0.62); }
  g.line(range(181, (i) => on(a, (i / 180) * TAU)), { stroke: mix(look.sea, look.cream, 0.4), width: 1.4, alpha: 0.85 * line });
  g.px = px * small; // finer coastlines on a phone
  sun(w, look, { r: 150, shine: 0.6 * light });
  for (let i = 0; i < N; i++) {
    const f = (i / N) * TAU - Math.PI / 2, E = [a * Math.cos(f), a * Math.sin(f), 0], hit = i % 4 === 0, away = [Math.cos(f), Math.sin(f), 0], M = newMoon(E, f), c = w.p(E), R = Ro * 2 * scale; if (i === less || c[0] + R < x0 || c[0] - R > x1 || c[1] + R < y0 || c[1] - R > y1) continue;
    const Q = range(73, (k) => spotOn(E, (k / 72) * TAU));
    for (let k = 0; k < 72; k += 2) { const low = (Q[k][2] + Q[k + 1][2]) / 2 < -1; w.line(Q.slice(k, k + 3), { stroke: hit || i === 2 ? look.cream : look.moon, width: hit ? 2 : i === 2 ? 1.4 : 1.2, alpha: (i === 2 ? 0.85 : low ? 0.42 : 1) * line, cap: "butt" }); } // the right-hand ring already looks as it does on the next screen
    // Earth's own shadow, then the Moon's, which goes over, under, or lands
    w.paint(E, () => wedge(g, w, E, away, 420, Re * scale, Re * 0.8 * scale, { fill: look.ground, alpha: line }), { nudge: 1500 });
    earth(w, look, { at: E, r: Re, sun: [0, 0, 0], lean: 180, clouds: 0.7, air: 0.7, spin: spinOf(i, E) });
    w.paint(M.map((v, k) => v + away[k] * 120), () => wedge(g, w, M, away, hit ? Ro - Re * 0.9 : Ro * 1.75, Rm * scale, (hit ? 4 : 1) * scale, { fill: hit ? shade(look.edge, -0.2) : look.edge, alpha: line }));
    if (hit) w.paint(E, () => { const s = w.p(E.map((v, k) => v - away[k] * Re)); if (i) g.circle(s, 9 * scale, { fill: look.edge }); g.circle(w.p(M), Rm * scale * 1.9, { stroke: look.rust, width: 2.2, alpha: mark }); }, { nudge: -Re * 1.5 });
    if (i || nearest) moon(w, look, { at: M, r: Rm, sun: [0, 0, 0], earth: E, layer: hit ? 1 : 0 });
  }
  w.done(); g.px = px;
}
