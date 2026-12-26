// Objects shared by the Weather drawings: one red parcel of air with its tag, clouds, land, sea, sun, storm and instruments.
// SCALE: 100 units are 1 km of height. y runs down the page, the ground is y = 0 and the sky is negative. Sideways is not to scale.
// Houses, trees and the parcel are drawn far larger than life so they can be seen: a parcel at the ground has a radius of 26.
// LIGHT comes from the upper left everywhere. RED (look.parcel) is only ever the parcel and its string. Warm air is `warm`, cold air is `cold`.
import { P, TAU, add, along, clamp, dist, hash, lerp, mod, part, perp, polar, rad, range, smooth, spread, sub, through, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

export const KM = 100, R0 = 26;
/** Colors mixed from the palette, so every page mixes them the same way. */
export const warm = (look) => mix(look.sun, look.parcel, 0.42), cold = (look) => look.cold, wheat = (look) => mix(look.sun, look.paper, 0.55), brass = (look) => mix(look.sun, look.soil, 0.45);

// ---- The physics of a parcel. Heights in km, temperatures in Celsius, pressure in hPa, water in grams per kilogram of air.
/** Air pressure at a height in the standard atmosphere. 1013 at the sea, about 500 at 5.5 km. */
export const pressure = (km) => (km < 11 ? 1013.25 * (1 - 0.0225577 * km) ** 5.25588 : 226.32 * Math.exp(-(km - 11) / 6.3416));
/** The most water vapor air can hold, as a pressure (Bolton 1980), and as grams per kilogram. */
export const fullAt = (T) => 6.112 * Math.exp((17.67 * T) / (T + 243.5));
export const holds = (T, km = 0) => { const e = fullAt(T); return (622 * e) / (pressure(km) - e); };
/** The temperature at which air holding `water` g/kg is full. */
export const dewPoint = (water, km = 0) => { const e = (water * pressure(km)) / (622 + water), l = Math.log(e / 6.112); return (243.5 * l) / (17.67 - l); };
/** Move a parcel { km, T, water, drops } up or down by dkm. Rising it cools 9.8 degrees a km, or less once its water shows, because
 *  forming drops gives heat back. Sinking, it warms 9.8 a km (its drops are taken to have rained out unless keep is true). */
export function move(a, dkm, keep = false) {
  const n = Math.max(1, Math.ceil(Math.abs(dkm) / 0.04)), d = dkm / n; let { km, T, water, drops = 0 } = a;
  for (let i = 0; i < n; i++) {
    km += d;
    if (d < 0 && !(keep && drops > 0)) { T -= 9.8 * d; continue; }
    const K = T + 273.15, r = holds(T, km) / 1000, wet = water >= holds(T - 9.8 * Math.max(d, 0), km) - 1e-9 || (keep && drops > 0);
    T -= (wet ? (9.81 * (1 + (2.501e6 * r) / (287 * K))) / (1004 + (2.501e6 ** 2 * r * 0.622) / (287 * K * K)) * 1000 : 9.8) * d;
    const h = holds(T, km); if (water > h) { drops += water - h; water = h; } else if (keep && drops > 0) { const q = Math.min(drops, h - water); drops -= q; water += q; }
  }
  return { km, T, water, drops };
}
/** Lift air from the ground to a height. T and dew are its temperature and dew point at the ground. Remembered, so it is cheap to call. */
const lifted = new Map();
export const lift = (km, T = 20, dew = 10) => { const k = `${km.toFixed(2)}|${T}|${dew}`; let v = lifted.get(k); if (!v) { if (lifted.size > 4000) lifted.clear(); lifted.set(k, (v = move({ km: 0, T, water: holds(dew) }, Math.max(0, +km.toFixed(2))))); } return v; };
/** The height, in km, where rising air starts to make cloud. */
export const cloudBase = (T = 20, dew = 10) => { let a = 0, b = 8; const w = holds(dew); for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (holds(T - 9.8 * m, m) > w) a = m; else b = m; } return a; };
/** How much wider a parcel is at a height than it was at the ground: it swells as the air around it presses less. */
export const swell = (km, T = 20 - 6.5 * km, T0 = 20) => (((pressure(0) / pressure(km)) * (T + 273.15)) / (T0 + 273.15)) ** (1 / 3);

// ---- The parcel
const skin = (r, n = 96) => range(n, (i) => { const a = (i / n) * TAU, s = Math.max(0, Math.sin(a)); return [r * Math.cos(a) * (1 - 0.15 * s ** 1.6), r * Math.sin(a) * (1 + 0.15 * s * s)]; });
/** The middle of a parcel whose knot is at `at`. */
export const middle = (at, r, lean = 0) => [at[0] + Math.sin(lean) * r * 1.27, at[1] - Math.cos(lean) * r * 1.27];
/** One parcel of air, marked by a thin red skin. o: { at: its knot, r: radius, fog 0-1 (its water showing inside as drops), dust 0-1 (the specks they
 *  form on), lean (radians), was: a radius drawn as a dashed line around it, t: seconds, clear 0-1 (how far you see through it, default 0.2), alpha }. Returns its middle. */
export function parcel(g, look, { at, r = R0, fog = 0, dust = 0, lean = 0, was = 0, t = 0, clear = 0.2, alpha: a = 1 }) {
  const c = middle(at, r, lean), red = look.parcel, rim = mix(shade(red, -0.5), look.edge, 0.35), S = skin(r), solid = 1 - clear;
  g.with({ at: c, rot: lean, alpha: a }, () => {
    const lip = [[-0.05, 1.13], [-0.035, 1.18], [-0.085, 1.26], [0.085, 1.26], [0.035, 1.18], [0.05, 1.13]].map(([x, y]) => [x * r, y * r]);
    g.poly(lip, { fill: shade(red, -0.22), stroke: rim, width: 1.2 }).line([[-0.05 * r, 1.175 * r], [0.05 * r, 1.175 * r]], { stroke: rim, thick: r * 0.022 });
    // the far wall, then what is inside, then the near wall
    g.poly(S, { fill: alpha(shade(red, -0.1), 0.42 * solid + 0.1) });
    if (fog > 0) g.circle([0, 0.04 * r], r * 0.99, { fill: g.radial([0, 0.1 * r], r, [[0, alpha(look.cloud, 0.5 * fog)], [0.7, alpha(look.cloud, 0.36 * fog)], [1, alpha(look.cloud, 0.04)]]) });
    const seeds = 420, shown = seeds * Math.max(fog, dust), big = r / g.px > 150;
    const spot = (i) => { const q = polar(r * 0.93 * Math.sqrt(hash(i, 3)), hash(i, 4) * TAU), w = r * 0.012; return [q[0] + Math.sin(t * 0.5 + i) * w, q[1] + Math.cos(t * 0.43 + i * 1.7) * w + r * 0.03]; };
    g.poly(S, { fill: g.radial([0, 0], r * 1.2, [[0, alpha(mix(red, look.sun, 0.24), 0.66 * solid + 0.05)], [0.42, alpha(mix(red, look.sun, 0.07), 0.8 * solid + 0.06)], [0.72, alpha(red, 0.9 * solid + 0.06)], [0.88, alpha(shade(red, -0.2), 0.98)], [1, alpha(shade(red, -0.42), 1)]], [-0.3 * r, -0.34 * r]) });
    if (shown > 0) for (let i = 0; i < shown; i++) {
      const q = spot(i), k = clamp((fog * seeds - i) / 40), s = r * (0.008 + 0.019 * hash(i, 5) ** 2) * (0.35 + 0.65 * k);
      if (k > 0) { g.circle(q, s, { fill: alpha(shade(look.cloud, 0.3), 0.92), stroke: big ? alpha(rim, 0.55) : undefined, width: 0.8 }); if (big) g.circle([q[0] - s * 0.32, q[1] - s * 0.34], s * 0.26, { fill: shade(look.cloud, 0.95) }).arc(q, s * 0.72, 0.3, 1.5, { stroke: look.storm, width: 1, alpha: 0.7 }); }
      if (i < dust * seeds) g.circle(q, Math.max(r * 0.0042, g.px * 0.6), { fill: look.edge, alpha: 0.85 * (1 - 0.72 * k) });
    }
    g.with({ clip: S }, () => {
      g.circle([0.42 * r, 0.52 * r], r * 0.86, { fill: g.radial([0.42 * r, 0.52 * r], r * 0.86, [[0, alpha(warm(look), 0.62)], [0.5, alpha(warm(look), 0.22)], [1, alpha(warm(look), 0)]]) }); // light gathered on the far side
      const win = (a0, a1, r0, r1, n = 18) => [...range(n + 1, (i) => polar(r * r1, lerp(a0, a1, i / n))), ...range(n + 1, (i) => polar(r * r0, lerp(a1, a0, i / n)))];
      g.poly(win(rad(196), rad(243), 0.68, 0.86), { fill: g.linear([-r * 0.85, -r * 0.2], [-r * 0.3, -r * 0.8], [[0, alpha(shade(look.cloud, 0.6), 0.25)], [0.6, alpha(shade(look.cloud, 0.6), 0.85)], [1, alpha(shade(look.cloud, 0.6), 0.6)]]) });
      g.poly(win(rad(250), rad(257), 0.7, 0.85, 6), { fill: alpha(shade(look.cloud, 0.6), 0.6) });
      g.line(range(25, (i) => polar(r * 0.93, lerp(rad(8), rad(78), i / 24))), { stroke: shade(look.sun, 0.4), thick: r * 0.022, alpha: 0.34, cap: "round" });
    });
    g.poly(S, { stroke: rim, width: 1.3 });
  });
  if (was > 0) g.with({ at: c, rot: lean, alpha: a }, () => g.poly(skin(was), { stroke: shade(look.cloud, 0.4), width: 1.6, dash: [2, 7] }));
  return c;
}
/** The string: a line of points the parcel has traveled. thick is in screen pixels, so it can be followed at any zoom. */
export const string = (g, look, pts, thick = 3) => { if (pts.length < 2) return g; const w = thick * g.px; return g.line(pts, { stroke: mix(shade(look.parcel, -0.5), look.edge, 0.35), thick: w + 2 * g.px, cap: "butt" }).line(pts, { stroke: look.parcel, thick: w, cap: "butt" }).line(pts, { stroke: shade(look.parcel, 0.35), thick: w * 0.3, cap: "butt", alpha: 0.7 }); };
/** The paper tag that hangs from the knot and says how warm the parcel is. o: { at: the knot, size: its height, T: Celsius, swing: radians, cord } */
export function tag(g, look, { at, size = 22, T = 20, swing = 0, cord = 0.34, alpha: a = 1 }) {
  const s = size, box = [[-0.13, 0], [0.13, 0], [0.32, 0.17], [0.32, 0.9], [-0.32, 0.9], [-0.32, 0.17]].map((p) => [p[0] * s, (p[1] + cord) * s]), n = Math.round(T), F = Math.round(T * 1.8 + 32), sign = (v) => String(v).replace("-", "\u2212") + "\u00b0", rim = look.edge;
  g.with({ at, rot: swing, alpha: a }, () => {
    g.with({ at: [s * 0.035, s * 0.045] }, () => g.poly(box, { fill: look.shadow, alpha: 0.28 }));
    g.poly(box, { fill: g.linear([-0.32 * s, cord * s], [0.32 * s, (cord + 0.9) * s], [[0, shade(look.paper, 0.45)], [0.6, look.paper], [1, shade(look.paper, -0.1)]]), stroke: rim, width: 1.2 });
    const h = [0, (cord + 0.13) * s]; g.circle(h, s * 0.066, { fill: look.soil, stroke: rim, width: 1 }).circle(h, s * 0.032, { fill: shade(look.soil, -0.55) });
    g.line(range(13, (i) => [Math.sin((i / 12) * Math.PI) * s * 0.02, (h[1] * i) / 12]), { stroke: rim, thick: s * 0.028 }).line(range(13, (i) => [Math.sin((i / 12) * Math.PI) * s * 0.02, (h[1] * i) / 12]), { stroke: look.paper, thick: s * 0.014 });
    g.type(sign(n), [s * (n < 0 ? 0 : 0.035), (cord + 0.41) * s], s * (n <= -10 ? 0.31 : 0.37), { fill: look.ink, track: -s * 0.008 }).type("Celsius", [0, (cord + 0.605) * s], s * 0.105, { fill: look.ink, italic: true, weight: 500 });
    g.line([[-0.22 * s, (cord + 0.69) * s], [0.22 * s, (cord + 0.69) * s]], { stroke: look.ink, thick: s * 0.006 }).type(sign(F) + " Fahrenheit", [0, (cord + 0.785) * s], s * 0.082, { fill: look.ink, italic: true, weight: 500 });
  });
}

// ---- Clouds: heaps of round lobes, lit from the upper left, each lobe carrying smaller ones along its top.
const heaps = new Map(), keep = (map, key, make, max = 80) => { let v = map.get(key); if (!v) { if (map.size > max) map.clear(); map.set(key, (v = make())); } return v; };
const lobe = (x, y, r, i, seed, u) => { const a = [[x, y, r]], n = 9; for (let k = 0; k < n; k++) { const an = rad(150 + (240 * (k + 0.6 * hash(i * 31 + k, seed))) / n), q = r * (0.24 + 0.24 * hash(i * 17 + k, seed + 1)); a.push([x + Math.cos(an) * r * 0.86, y + Math.sin(an) * r * 0.86, q]); } return { x, y, r, u, a }; };
/** Lobes filling a shape one unit high and w wide. top(x) is its height at x from -1 to 1. Lobes are small along the skyline and large lower down. */
function heap({ w, top, seed = 1, big = 0.25, small = 0.085, tries = 420 }) {
  const all = [], H = w / 2, room = (x, z) => { let m = top(x / H) - z; for (const d of [-0.12, 0.12]) m = Math.min(m, Math.hypot(d * Math.min(1, H), Math.max(0, top(x / H + d) - z))); return m; };
  for (let x = -H * 0.99, i = 0; x < H; i++) { const t = top(x / H), r = Math.min(small * (0.75 + 0.7 * hash(i, seed + 5)), t * 0.62 + 0.012); if (t > 0.02) all.push([x, Math.max(r * 0.2, t - r * 0.8), r]); x += r * 1.35; }
  for (let i = 0; i < tries; i++) { const x = spread(i, seed + 6) * H, t = top(x / H), z = t * hash(i, seed + 7) ** 1.15 * 0.96, m = room(x, z); if (m < small * 0.5) continue; const r = clamp(m * (0.62 + 0.3 * hash(i, seed + 8)), small * 0.7, big * (0.72 + 0.5 * hash(i, seed + 9)) * (1 - 0.35 * z)); if (all.every((q) => dist([x, z], q) > 0.6 * (r + q[2]) || (r > q[2] * 1.7 && dist([x, z], q) > r * 0.7))) all.push([x, z, r]); }
  const out = all.map(([x, z, r], i) => ({ s: z + r * 0.55 + 0.05 * spread(i, seed + 3), L: lobe(x, -z, r, i, seed, z) })).sort((a, b) => b.s - a.s).map((q) => q.L);
  out.core = [[-H * 0.93, 0], ...range(61, (i) => { const x = lerp(-0.93, 0.93, i / 60); return [x * H, -Math.max(0, top(x) - small * 0.9)]; }), [H * 0.93, 0]]; return out;
}
const trace = (c, list, k, f, e = 0) => { for (const [x, y, r] of list) { const q = Math.max(0, r * k + e); c.moveTo(f * x + q, y); c.arc(f * x, y, q, 0, TAU); } };
/** Paint lobes. dark 0-1 turns them to storm cloud, floor is their flat bottom, flash [x, y, radius, strength] lights them from inside. */
function billow(g, look, lobes, { w, h = 1, dark: D = 0, floor = 0, f = 1, k = 1, rise, flash, gloom = 0 }) {
  const c = g.ctx, white = shade(look.cloud, 0.45), blue = mix(look.ground, look.storm, 0.42), dusk = mix(look.storm, look.night, 0.4 * D), rim = mix(look.edge, look.storm, 0.12);
  c.save(); c.beginPath(); c.rect(-w * 2, -h * 3, w * 4, h * 3 + floor); c.clip();
  // outlines are the same circles filled a hair larger: far quicker than stroking them
  c.beginPath(); for (const L of lobes) { const K = rise == null ? k : clamp((rise * 1.14 - L.u) / 0.14); if (K > 0) trace(c, L.a, K, f, 1.4 * g.px); } c.fillStyle = rim; c.fill();
  if (lobes.core && k > 0.98) g.poly(lobes.core.map(([x, y]) => [f * x, rise == null ? y : Math.max(y, Math.min(0, 0.1 - rise))]), { fill: D > 0 ? mix(mix(white, blue, 0.7), mix(dusk, look.night, 0.5), D) : mix(white, blue, 0.7) });
  for (const L of lobes) {
    const K = rise == null ? k : clamp((rise * 1.14 - L.u) / 0.14), X = f * L.x, R = L.r * K, q = clamp(0.02 + 0.72 * clamp(1 - L.u / h) ** 2.6 + 0.42 * clamp(X / w + 0.12)); if (R <= 0) continue;
    let hi = mix(shade(look.cloud, 0.9), mix(white, blue, 0.36), q), body = mix(white, blue, 0.06 + 0.56 * q), lo = mix(mix(white, blue, 0.5), look.storm, 0.06 + 0.5 * q);
    const S = Math.max(D, gloom * clamp(1 - L.u / (h * 0.62)) ** 1.7); if (S > 0) { hi = mix(hi, mix(dusk, look.ground, 0.22), S * 0.84); body = mix(body, dusk, S * 0.92); lo = mix(lo, mix(dusk, look.night, 0.72), S * 0.94); }
    if (flash) { const e = flash[3] * clamp(1 - dist([X, L.y], flash) / flash[2]) ** 1.4; if (e > 0) { hi = mix(hi, shade(look.cloud, 0.8), e); body = mix(body, mix(look.cloud, look.ground, 0.35), e * 0.85); lo = mix(lo, look.storm, e * 0.7); } }
    c.beginPath(); trace(c, L.a, K, f, 0.75 * g.px); c.fillStyle = mix(lo, rim, 0.34 * clamp(0.25 + L.u * 2)); c.fill();
    c.beginPath(); trace(c, L.a, K, f); c.fillStyle = g.radial([X, L.y], R * 1.75, [[0, hi], [0.28, mix(hi, body, 0.4)], [0.62, body], [1, lo]], [X - R * 0.5, L.y - R * 0.75]); c.fill();
  }
  c.restore();
  const cut = [...(lobes.core && floor === 0 && (rise ?? k) > 0.2 ? [[lobes.core[0][0], -lobes.core[0][0]]] : []), ...lobes.flatMap((L) => L.a.map(([x, y, r]) => { const d = floor - y, q = r * (rise == null ? k : clamp((rise * 1.14 - L.u) / 0.14)); return Math.abs(d) < q ? [f * x - Math.sqrt(q * q - d * d), f * x + Math.sqrt(q * q - d * d)] : null; }))].filter(Boolean).sort((a, b) => a[0] - b[0]), runs = []; // the flat bottom
  for (const s of cut) { const e = runs.at(-1); if (e && s[0] <= e[1]) e[1] = Math.max(e[1], s[1]); else runs.push([...s]); }
  if (runs.length) g.line(runs.map(([a, b]) => [[a, floor], [b, floor]]), { stroke: rim, width: 1.4 });
}
const inUnits = (F, at, h) => F && [(F[0] - at[0]) / h, (F[1] - at[1]) / h, F[2] / h, F[3]];
/** A heap cloud with a flat bottom. o: { at: the middle of its base, w, h, seed (each seed is another cloud), humps (3), dark 0-1, gloom 0-1 (only its lower half goes dark: a rain cloud), grow 0-1, flip, alpha, flash: [x, y, reach, 0-1] } */
export function cloud(g, look, { at, w = 200, h = 90, seed = 1, humps = 3, dark = 0, gloom = 0, grow = 1, flip = false, alpha: a = 1, flash }) {
  if (grow <= 0.01 || a <= 0) return;
  const wide = w / h, L = keep(heaps, `c${seed}|${wide.toFixed(2)}|${humps}`, () => {
    const tall = Math.floor(hash(1, seed + 22) * humps), T = range(humps, (i) => ({ x: humps < 2 ? 0 : lerp(-0.5, 0.48, i / (humps - 1)) + 0.1 * spread(i, seed + 20), w: 0.36 + 0.18 * hash(i, seed + 21), h: i === tall ? 1 : 0.5 + 0.32 * hash(i, seed + 23) }));
    return heap({ w: wide, seed, top: (x) => Math.max(0.36 * Math.max(0, 1 - Math.abs(x) ** 2.4) ** 0.8, ...T.map((q) => q.h * Math.max(0, 1 - ((x - q.x) / q.w) ** 2) ** 0.6)) });
  });
  g.with({ at, scale: h * smooth(grow), alpha: a }, () => billow(g, look, L, { w: wide, dark, gloom, f: flip ? -1 : 1, flash: inUnits(flash, at, h) }));
}
/** The storm tower, 10 or more km tall. o: { at: the middle of its base, w: width of the column, h, anvil: how far the flat top reaches to the right (less to the left), rise 0-1 (it climbs), spread 0-1 (the anvil flows out), dark, flash, seed, alpha } */
export function tower(g, look, { at, w = 420, h = 1080, anvil = 620, rise = 1, spread: out = 1, dark = 0, flash, seed = 3, alpha: a = 1 }) {
  const wide = w / h, L = keep(heaps, `t${seed}|${wide.toFixed(3)}`, () => { const T = [[0.02, 0.6, 1], [-0.3, 0.5, 0.86], [0.42, 0.42, 0.79], [-0.58, 0.36, 0.6], [0.66, 0.32, 0.5], [-0.8, 0.2, 0.3], [0.86, 0.15, 0.22]]; return heap({ w: wide * 1.12, seed, big: 0.1, small: 0.036, tries: 1500, top: (x) => Math.max(...T.map(([c, q, t]) => t * Math.max(0, 1 - Math.abs((x - c) / q) ** 3) ** 0.34)) }); });
  const e = smooth(out) * clamp((rise - 0.8) / 0.2), white = shade(look.cloud, 0.45), D = dark, dusk = mix(look.storm, look.night, 0.5);
  if (e > 0) g.with({ alpha: a * clamp(e * 3) }, () => {
    const E = anvil * e, W = anvil * 0.58 * e, [x, y] = at, T = -h * 0.985;
    const top = (X) => y + T - h * 0.012 * Math.cos((X / E) * 1.3) + h * 0.003 * Math.sin(X * 0.031), reach = (s) => (s > 0 ? E : W) + w * 0.3;
    // the flat top thins to an edge at both ends, and its underside sweeps down into the column
    const under = (s) => range(29, (i) => { const u = i / 28, X = s * reach(s) * (1 - u) + s * w * 0.12 * u; return [x + X, top(X) + h * (0.088 * u ** 0.75 + 0.13 * u ** 5) + h * 0.005 * Math.sin(u * 21 + s) * Math.sin(u * Math.PI)]; });
    const S = [...range(41, (i) => { const X = lerp(-reach(-1), reach(1), i / 40); return [x + X, top(X)]; }), ...under(1), ...under(-1).reverse()];
    const wisp = (i) => { const s = i % 3 ? 1 : -1, X = s * reach(s) * (0.93 + 0.13 * hash(i, seed + 65)), L = reach(s) * (0.1 + 0.12 * hash(i, seed + 66)), Y = top(X) + h * (0.003 + 0.0075 * Math.floor(i / 1.5)), e = (k) => h * 0.0042 * Math.sin((k / 12) * Math.PI) ** 0.8; return [...range(13, (k) => [x + X + s * L * (k / 12 - 0.5), Y - e(k)]), ...range(13, (k) => [x + X + s * L * (0.5 - k / 12), Y + e(k) + h * 0.001])]; };
    const hi = mix(shade(look.cloud, 0.8), mix(look.storm, look.ground, 0.4), D * 0.8), lo = mix(mix(white, look.storm, 0.36), dusk, D * 0.85);
    for (let i = 0; i < 6; i++) g.poly(wisp(i), { fill: mix(hi, lo, 0.25), stroke: look.edge, width: 0.9 });
    g.poly(S, { fill: g.linear([0, y + T], [0, y + T + h * 0.2], [[0, hi], [0.22, mix(hi, lo, 0.4)], [0.5, lo], [1, mix(lo, look.storm, 0.4)]]), stroke: look.edge, width: 1.3 });
    g.with({ clip: S }, () => g.line(range(30, (i) => { const s = i % 3 ? 1 : -1, v = hash(i, seed + 61), u0 = hash(i, seed + 62) * 0.6; return range(14, (j) => { const u = lerp(u0, u0 + 0.4, j / 13), X = s * reach(s) * (1 - u); return [x + X, top(X) + h * (0.004 + v * (0.084 * u ** 0.75 + 0.12 * u ** 5))]; }); }), { stroke: mix(lo, look.storm, 0.5), width: 0.9, alpha: 0.5 }));
  });
  g.with({ at, scale: h, alpha: a }, () => billow(g, look, L, { w: wide, dark, rise, gloom: 0.85, flash: inUnits(flash, at, h) }));
}

// ---- What falls and what flashes
/** Rain. o: { x0, x1, y0 (cloud base), y1 (ground), t: seconds, n: streaks, slant: how far it drifts per unit it falls, thick: pixels, alpha } */
export function rain(g, look, { x0, x1, y0, y1, t = 0, n = 160, slant = 0.1, thick = 1.3, alpha: a = 1, seed = 1, long = 0.07 }) {
  const H = y1 - y0, W = x1 - x0; if (H <= 0 || a <= 0) return;
  g.poly([[x0, y0], [x1, y0], [x1 + slant * H, y1], [x0 + slant * H, y1]], { fill: g.linear([0, y0], [0, y1], [[0, alpha(look.storm, 0.4 * a)], [0.6, alpha(look.storm, 0.24 * a)], [1, alpha(look.storm, 0.1 * a)]]) });
  for (const [k, w, c] of [[0, 0.7, mix(look.sea, look.ground, 0.25)], [1, 1, mix(look.sea, look.ink, 0.35)]]) g.line(range(n / 2, (i) => { const j = i * 2 + k, L = H * long * (0.6 + 0.8 * hash(j, seed)), y = y0 + mod(hash(j, seed + 1) * H + t * H * (0.55 + 0.25 * k + 0.12 * hash(j, seed + 4)), H), x = x0 + hash(j, seed + 2) * W + slant * (y - y0), e = Math.min(y1, y + L); return [[x, y], [x + slant * (e - y), e]]; }), { stroke: c, width: thick * w, alpha: a * (k ? 0.8 : 0.6), cap: "butt" });
}
/** One water drop as it really falls: a ball when small, flat underneath when large. o: { at, r, flat 0-1, speck: show the dust it formed on } */
export function drop(g, look, { at, r = 10, flat = 0, speck = false, alpha: a = 1 }) {
  const S = range(64, (i) => { const n = (i / 64) * TAU, c = Math.cos(n), s = Math.sin(n); return [r * c * (1 + 0.16 * flat), r * s * (s > 0 ? 1 - 0.5 * flat : 1 - 0.06 * flat)]; }), w = mix(look.sea, look.ground, 0.38);
  g.with({ at, alpha: a }, () => {
    g.poly(S, { fill: g.linear([0, -r], [0, r], [[0, shade(w, -0.22)], [0.45, w], [0.85, shade(w, 0.55)], [1, shade(w, 0.75)]]) });
    g.with({ clip: S }, () => { g.circle([0, 0], r * 1.18, { fill: g.radial([0.1 * r, 0.16 * r], r * 1.14, [[0, alpha(look.cloud, 0.34)], [0.62, alpha(look.cloud, 0.06)], [0.84, alpha(look.sea, 0.35)], [1, alpha(shade(look.sea, -0.5), 0.8)]]) }); g.line(range(17, (i) => polar(r * 0.8, rad(lerp(24, 128, i / 16))).map((v, j) => v * (j ? 1 - 0.42 * flat : 1.06))), { stroke: shade(look.cloud, 0.6), thick: r * 0.075, alpha: 0.6 }); });
    if (speck) g.circle([0, r * 0.05], r * 0.09, { fill: look.edge, alpha: 0.75 });
    g.poly(S, { stroke: mix(look.edge, look.sea, 0.2), width: 1.2 }).ellipse([-0.4 * r, -0.44 * r], r * 0.2, r * 0.13, { fill: shade(look.cloud, 0.9), alpha: 0.95 }, -0.7);
  });
}
/** Ice in a storm. kind "crystal" is a light six-armed flake, "pellet" a heavier lump of soft hail. charge -1 or 1 writes its sign. */
export function ice(g, look, { at, r = 10, kind = "crystal", rot = 0, charge = 0, alpha: a = 1 }) {
  g.with({ at, alpha: a }, () => {
    if (kind === "pellet") { const B = range(40, (i) => polar(r * (0.92 + 0.1 * wobble(i * 0.5, 7) * Math.sin((i / 40) * Math.PI)), (i / 40) * TAU)); g.poly(B, { fill: g.radial([0, 0], r * 1.15, [[0, shade(look.cloud, 0.9)], [0.6, look.cloud], [1, mix(look.cloud, look.storm, 0.55)]], [-r * 0.4, -r * 0.45]), stroke: look.edge, width: 1.1 }); for (let i = 0; i < 9; i++) g.circle(polar(r * 0.68 * Math.sqrt(hash(i, 5)), hash(i, 6) * TAU), r * (0.06 + 0.07 * hash(i, 8)), { fill: mix(look.cloud, look.storm, 0.3) }); }
    else { const arm = [[[0, 0], [r, 0]], ...[0.42, 0.66, 0.85].flatMap((u, i) => [-1, 1].map((s) => [[r * u, 0], [r * (u + [0.26, 0.2, 0.1][i]), s * r * [0.3, 0.21, 0.1][i]]]))], all = range(6, (k) => arm.map((l) => l.map(([x, y]) => { const n = rot + (k * TAU) / 6; return [x * Math.cos(n) - y * Math.sin(n), x * Math.sin(n) + y * Math.cos(n)]; }))).flat(); const c = mix(look.edge, look.storm, 0.35); g.line(all, { stroke: c, thick: r * 0.1 + 1.8 * g.px }).line(all, { stroke: shade(look.cloud, 0.7), thick: r * 0.1 }); g.poly(range(6, (k) => polar(r * (charge ? 0.46 : 0.2), rot + (k * TAU) / 6)), { fill: shade(look.cloud, 0.7), stroke: c, width: 1 }); }
    if (charge) { const c = kind === "pellet" ? look.ink : look.edge, k = r * (kind === "pellet" ? 0.36 : 0.25), w = r * (kind === "pellet" ? 0.15 : 0.12); g.line([[-k, 0], [k, 0]], { stroke: c, thick: w }); if (charge > 0) g.line([[0, -k], [0, k]], { stroke: c, thick: w }); }
  });
}
const bolts = new Map();
/** Lightning from one point to another. o: { from, to, seed, grow 0-1 (it reaches down), glow 0-1, thick: core width in units, branches 0-1, rough }. Returns its main line. */
export function bolt(g, look, { from, to, seed = 1, grow = 1, glow = 1, thick = 3, branches = 1, rough = 0.2, alpha: a = 1 }) {
  const B = keep(bolts, [from, to, seed, rough].join(), () => {
    const split = (A, C, n, s) => { let p = [A, C]; for (let k = 0; k < n; k++) p = p.flatMap((q, i) => { if (i === p.length - 1) return [q]; const b = p[i + 1], d = dist(q, b), m = P(q, b, 0.38 + 0.24 * hash(i, s + k * 13)); return [q, add(m, perp(unit(sub(b, q))), spread(i, s + k * 17 + 3) * d * rough)]; }); return p; };
    const main = split(from, to, 6, seed), L = dist(from, to), dir = unit(sub(to, from)), forks = range(7, (i) => { const j = Math.floor(lerp(6, 54, (i + hash(i, seed + 40)) / 7)), n = rad(24 + 26 * hash(i, seed + 41)) * (hash(i, seed + 42) > 0.5 ? 1 : -1), d = [dir[0] * Math.cos(n) - dir[1] * Math.sin(n), dir[0] * Math.sin(n) + dir[1] * Math.cos(n)]; return { at: j / 64, pts: split(main[j], add(main[j], d, L * (0.12 + 0.22 * hash(i, seed + 43)) * (1 - 0.4 * (j / 64))), 4, seed + 50 + i) }; });
    return { main, forks };
  });
  const cut = (p, u) => p.slice(0, Math.max(2, Math.ceil(p.length * clamp(u)))), light = mix(look.cloud, look.sun, 0.25), all = [[cut(B.main, grow), 1], ...B.forks.filter((f) => branches > 0 && f.at < grow).map((f) => [cut(f.pts, (grow - f.at) * 4), 0.45 * branches])];
  if (a <= 0 || grow <= 0) return B.main;
  for (const [p, k] of all) for (const [w, q] of range(11, (i) => [22 * 0.8 ** i, 0.016 + 0.0075 * i])) g.line(p, { stroke: light, thick: thick * w * Math.sqrt(k), alpha: q * glow * a * k, blend: "screen", cap: "round", join: "round" });
  for (const [p, k] of all) g.line(p, { stroke: shade(light, 0.8), thick: thick * k, alpha: a, join: "miter" });
  return B.main;
}

// ---- The country under the sky, cut like a model so you see the earth or the water below it
/** A point on the surface: x along the page, z from 0 (front edge) to 1 (back edge). Use it to stand things on the land. */
export const onLand = (x, z = 0, { hill = () => 0, depth = 26 } = {}) => [x + z * depth * 0.7, -hill(x) - z * depth];
/** A strip of country. o: { x0, x1, hill(x): height of the ground in units, depth 26, cut: the y where the drawing of the earth ends, patch: width of a field,
 *  dry 0-1, sand: [[from, to], ...] stretches with no fields, seed }. Do not move it with g.with: it draws only what is in view. */
export function land(g, look, o) {
  const { x0, x1, hill = () => 0, depth = 26, cut = 46, patch = 40, dry = 0, sand = [], seed = 1 } = o, v = g.env.view, a = Math.max(x0, v[0] - depth - 20), b = Math.min(x1, v[2] + 20); if (a >= b || v[3] < -depth - 60) return;
  const at = (x, z) => onLand(x, z, { hill, depth }), step = Math.max((b - a) / 90, 1), xs = range(Math.ceil((b - a) / step) + 1, (i) => Math.min(b, a + i * step)), beach = (x) => sand.some(([p, q]) => x >= p && x <= q), plain = mix(look.grass, wheat(look), dry * 0.75), dune = mix(look.paper, look.sun, 0.18), rim = look.edge;
  g.poly([...xs.map((x) => at(x, 0)), ...[...xs].reverse().map((x) => at(x, 1))], { fill: plain, stroke: rim, width: 1.3 });
  const kinds = [look.grass, shade(look.grass, 0.22), shade(look.grass, -0.18), wheat(look), mix(look.soil, look.grass, 0.35), mix(look.grass, look.sun, 0.32), shade(wheat(look), -0.14)], rows = [0, 0.34, 0.62, 0.84, 1];
  for (let i = Math.floor(a / patch) - 1; i <= Math.ceil(b / patch); i++) for (let r = 3; r >= 0; r--) {
    const e = (k) => clamp((k + 0.3 * spread(k, seed + r * 7) + 0.5 * (r % 2)) * patch, x0, x1), p = Math.max(e(i), a), q = Math.min(e(i + 1), b); if (q - p < 0.5 || beach((p + q) / 2)) continue;
    const n = i * 5 + r, c = mix(kinds[Math.floor(hash(n, seed + 1) * kinds.length)], wheat(look), dry * 0.6), z0 = rows[r], z1 = rows[r + 1], X = range(7, (k) => lerp(p, q, k / 6));
    g.poly([...X.map((x) => at(x, z0)), ...[...X].reverse().map((x) => at(x, z1))], { fill: c, stroke: mix(c, look.edge, 0.55), width: 1 });
    if (patch / g.px > 60) { const m = Math.round(4 + 6 * hash(n, seed + 2)), way = hash(n, seed + 3) > 0.4; g.line(way ? range(m, (k) => { const x = lerp(p, q, (k + 0.5) / m); return [at(x, z0 + 0.02), at(x, z1 - 0.02)]; }) : range(4, (k) => X.map((x) => at(x, lerp(z0, z1, (k + 0.6) / 4.4)))), { stroke: mix(c, look.edge, 0.4), width: 0.8, alpha: 0.6 }); }
  }
  for (const [p, q] of sand) { const X = xs.filter((x) => x >= p && x <= q); if (X.length < 2) continue; g.poly([...X.map((x) => at(x, 0)), ...[...X].reverse().map((x) => at(x, 1))], { fill: dune, stroke: mix(dune, rim, 0.5), width: 1 }); g.line(range(Math.min(200, (q - p) * 0.8), (i) => { const w = at(lerp(p, q, hash(i, seed + 11)), hash(i, seed + 12)); return [w, [w[0] + 1.6, w[1] - 0.1]]; }).filter((l) => l[0][0] > a && l[0][0] < b), { stroke: shade(dune, -0.42), width: 1, alpha: 0.6 }); }
  // the cut face: turf, dark topsoil, earth with stones
  const top = xs.map((x) => at(x, 0)), low = (d, w) => xs.map((x) => { const y = -hill(x) + d + w * 0.6 * Math.sin(x * 0.033 + seed * 2.1) + w * 0.4 * Math.sin(x * 0.081 + seed * 4.7 + d); return [x, Math.min(cut, y)]; }), face = (pts, fill) => g.poly([...top, ...[...pts].reverse()], { fill });
  face(xs.map((x) => [x, cut]), g.linear([0, 0], [0, cut], [[0, shade(look.soil, 0.12)], [0.55, look.soil], [1, shade(look.soil, -0.22)]]));
  for (const [d, k] of [[0.34, -0.1], [0.62, -0.2]]) { const y = low(Math.max(10, cut) * d, 5); g.poly([...y, [b, cut], [a, cut]], { fill: shade(look.soil, k), alpha: 0.5 }).line(y, { stroke: shade(look.soil, -0.45), width: 0.9, alpha: 0.7 }); }
  for (let i = Math.floor(a / 9); i < b / 9; i++) { const x = (i + hash(i, seed + 6)) * 9, d = 7 + hash(i, seed + 7) * (cut - 9), r = 0.7 + 2.1 * hash(i, seed + 8) ** 2, y = -hill(x) + d; if (y + r > cut - 1 || x < a || x > b || r < g.px * 1.6) continue; const S = mix(look.storm, look.paper, 0.3 + 0.5 * hash(i, seed + 9)); g.ellipse([x, y], r * 1.4, r, { fill: S, stroke: rim, width: 0.9 }, spread(i, seed + 10) * 0.4); if (r / g.px > 4) g.line([[x - r * 0.7, y - r * 0.3], [x - r * 0.1, y - r * 0.6]], { stroke: shade(S, 0.6), width: 1.2 }); }
  const under = low(5, 1.6), turf = low(1.5, 0.7); g.poly([...top, ...[...under].reverse()], { fill: shade(look.soil, -0.45) }).poly([...top, ...[...turf].reverse()], { fill: beach((a + b) / 2) ? dune : shade(plain, -0.3) }).line(top, { stroke: rim, width: 1.3 }).line([[top[0], [a, cut]], [top.at(-1), [b, cut]], [[a, cut], [b, cut]]], { stroke: rim, width: 1.3 });
}
/** Water with a cut front. o: { x0, x1, depth 26 (as the land beside it), hill: the same as the land's, so the water ends at its bed (or cut: a flat bottom), t, swell: height of the waves, clear 0-1 } Draw the land first: it shows through. */
export function sea(g, look, { x0, x1, depth = 26, hill, cut = 60, t = 0, swell = 1, clear = 0.18 }) {
  const v = g.env.view, a = Math.max(x0, v[0] - depth - 20), b = Math.min(x1, v[2] + 20); if (a >= b) return;
  const s = depth * 0.7, wave = (x) => Math.sin(x * 0.11 - t * 1.5) * swell + Math.sin(x * 0.047 + t * 0.9) * swell * 0.6, N = Math.min(220, Math.max(40, Math.ceil((b - a) / 2))), X = range(N + 1, (i) => lerp(a, b, i / N)), top = X.map((x) => [x, wave(x)]), rim = mix(look.edge, look.sea, 0.15);
  g.poly([...top, [b + s, -depth], [a + s, -depth]], { fill: g.linear([0, 0], [0, -depth], [[0, mix(look.sea, look.ground, 0.22)], [1, mix(look.sea, look.ground, 0.55)]]), stroke: rim, width: 1.2 });
  g.line(range(Math.min(260, (b - a) * 0.5), (i) => { const n = Math.floor(a / 400) * 1000 + i, z = hash(n, 71) ** 1.5 * 0.94 + 0.03, x = a + hash(n, 72) * (b - a), w = (3 + 7 * hash(n, 73)) * (1 - 0.6 * z), o = Math.sin(t * 1.2 + n) * 1.2; return [[x + z * s + o, -z * depth], [x + z * s + w * 0.5 + o, -z * depth - 0.5 * (1 - z)], [x + z * s + w + o, -z * depth]]; }).filter((l) => l[2][0] < b + s), { stroke: shade(look.sea, 0.75), width: 1.1, alpha: 0.6 });
  const bed = X.map((x, i) => [x, hill ? Math.max(top[i][1], -hill(x)) : cut]), low = hill ? Math.max(...bed.map((p) => p[1]), 1) : cut;
  g.poly([...top, ...[...bed].reverse()], { fill: g.linear([0, 0], [0, low], [[0, alpha(mix(look.sea, look.ground, 0.24), 1 - clear)], [0.3, alpha(look.sea, 1 - clear * 0.7)], [1, alpha(look.deep, 1 - clear * 0.3)]]) });
  g.line(range(4, (k) => X.map((x) => [x, wave(x + k * 9) * (0.8 - k * 0.16) + (k + 1) ** 1.5 * low * 0.055]).filter((p, i) => p[1] < bed[i][1])).filter((l) => l.length > 1), { stroke: shade(look.sea, 0.6), width: 0.9, alpha: 0.32 });
  g.line(top, { stroke: shade(look.cloud, 0.6), width: 3.4 }).line(top, { stroke: rim, width: 1.2 }).line(bed, { stroke: rim, width: 1.2 });
}
/** kind: "round", "poplar", "pine" or "palm". at is the foot, h the height, lean how far the wind bends it (radians). */
export function tree(g, look, { at, h = 6, kind = "round", lean = 0, seed = 1, dry = 0 }) {
  const c = mix(shade(look.grass, -0.24 + 0.16 * hash(seed, 81)), wheat(look), dry * 0.35), rim = mix(look.edge, look.grass, 0.12), big = h / g.px > 26, hi = shade(c, 0.3), lo = shade(c, -0.36);
  g.shadow([at[0] + h * 0.16, at[1] + h * 0.01], h * 0.42, h * 0.07, 0.34);
  g.with({ at, rot: lean, scale: h }, () => {
    const trunk = (w, top) => g.poly([[-w, 0], [w, 0], [w * 0.6, -top], [-w * 0.6, -top]], { fill: shade(look.soil, -0.25), stroke: rim, width: 0.9 }), crown = (list) => { for (const [x, y, r] of list) g.circle([x, y], r + 1.1 * g.px, { fill: rim }); for (const [x, y, r] of list) { if (big) g.circle([x, y], r + 0.5 * g.px, { fill: lo }); g.circle([x, y], r, { fill: g.radial([x, y], r * 1.6, [[0, hi], [0.5, c], [1, lo]], [x - r * 0.45, y - r * 0.6]) }); } };
    if (kind === "poplar") { trunk(0.022, 0.2); const S = range(40, (i) => { const n = (i / 40) * TAU, k = Math.sin(n); return [Math.cos(n) * (0.105 - 0.03 * Math.max(0, -k)) * (1 + 0.1 * spread(i, seed)), -0.55 + k * 0.44 + 0.012 * spread(i, seed + 1)]; }); g.poly(S, { fill: g.linear([-0.11, 0], [0.11, 0], [[0, hi], [0.4, c], [1, lo]]), stroke: rim, width: 1 }); if (big) g.line(range(12, (i) => { const y = -0.18 - 0.07 * i, x = 0.05 * spread(i, seed + 2); return [[x, y], [x + 0.012, y - 0.06], [x + 0.03, y - 0.09]]; }), { stroke: lo, width: 0.9, alpha: 0.7 }); }
    else if (kind === "pine") { trunk(0.025, 0.2); for (let i = 3; i >= 0; i--) { const y = -0.1 - i * 0.2, w = 0.27 - i * 0.052; g.poly([[0, y - 0.34], [w, y], [w * 0.4, y - 0.025], [0, y + 0.015], [-w * 0.4, y - 0.025], [-w, y]], { fill: g.linear([-w, 0], [w, 0], [[0, hi], [0.5, c], [1, lo]]), stroke: rim, width: 0.9 }); } }
    else if (kind === "palm") { const T = range(13, (i) => [0.12 * Math.sin((i / 12) * 1.5), -0.76 * (i / 12)]); g.line(T, { stroke: rim, thick: 0.042 + 2 * g.px }).line(T, { stroke: look.soil, thick: 0.042 }); const o = T.at(-1); g.line(range(6, (i) => { const [x, y] = T[2 * i + 1]; return [[x - 0.02, y], [x + 0.02, y - 0.008]]; }), { stroke: rim, width: 0.8, alpha: 0.7 });
      for (const [n, L, k] of [[-2.5, 0.42, 0], [-0.62, 0.42, 0], [-1.95, 0.36, 0.14], [-1.15, 0.36, 0.14], [-3.0, 0.4, -0.12], [-0.1, 0.4, -0.12], [-1.55, 0.3, 0.2]]) { const m = 14, q = range(m, (i) => { const u = i / (m - 1); return [o[0] + Math.cos(n) * L * (u - 0.12 * u * u), o[1] + Math.sin(n) * L * u + L * 1.25 * u * u * (0.55 + 0.45 * Math.abs(Math.cos(n)))]; }), wide = (i) => 0.062 * Math.sin(((i + 0.6) / m) * Math.PI) ** 0.7 * (i % 2 ? 1 : 0.62), leaf = [...q.map((p, i) => add(p, [0, -1], 0.012 * Math.sin((i / (m - 1)) * Math.PI))), ...[...q].reverse().map((p, i) => add(p, [Math.sign(Math.cos(n)) * 0.012, 1], wide(m - 1 - i)))]; g.poly(leaf, { fill: shade(c, k), stroke: rim, width: 0.9 }); }
      for (const [x, y] of [[-0.02, 0.02], [0.022, 0.028]]) g.circle([o[0] + x, o[1] + y], 0.024, { fill: shade(look.soil, -0.2), stroke: rim, width: 0.8 }); }
    else { trunk(0.045, 0.4); crown([[-0.15, -0.5, 0.17], [0.17, -0.48, 0.17], [-0.02, -0.42, 0.17], [-0.1, -0.72, 0.17], [0.12, -0.7, 0.18], [0.02, -0.84, 0.14], [0.0, -0.6, 0.18]].map(([x, y, r], i) => [x + 0.03 * spread(i, seed + 3), y + 0.03 * spread(i, seed + 4), r * (0.9 + 0.25 * hash(i, seed + 5))])); }
  });
}
/** A small building. kind: "house", "barn" or "church". at is its front corner on the ground, w its width. */
export function house(g, look, { at, w = 8, kind = "house", flip = false, roof }) {
  const W = kind === "barn" ? mix(look.soil, look.paper, 0.12) : look.paper, R = roof ?? (kind === "house" ? mix(look.soil, look.storm, 0.25) : look.storm), rim = look.edge, near = w / g.px > 30;
  g.shadow([at[0] + (flip ? -0.5 : 0.5) * w + w * 0.12, at[1] + w * 0.01], w * 0.72, w * 0.12, 0.42);
  g.with({ at, scale: [flip ? -w : w, w] }, () => {
    const f = 0.4, b = 0.62, H = kind === "church" ? 0.42 : 0.34, G = kind === "barn" ? 0.26 : 0.3, k = -0.06, o = { stroke: rim, width: 1.1 }, L = flip ? -0.24 : 0.24, wall = (q, c) => g.poly(q, { fill: c, ...o });
    wall([[f, 0], [f + b, k], [f + b, k - H], [f, -H]], shade(W, flip ? 0.2 : -0.2)); wall([[0, 0], [f, 0], [f, -H], [f / 2, -H - G], [0, -H]], shade(W, flip ? -0.2 : 0.2));
    wall([[f + 0.03, -H + 0.035], [f + b + 0.03, k - H + 0.035], [f / 2 + b, k - H - G - 0.02], [f / 2, -H - G - 0.02]], shade(R, L > 0 ? -0.06 : 0.16)); g.line([[-0.035, -H + 0.045], [f / 2, -H - G - 0.02]], { stroke: rim, thick: 0.05 }).line([[-0.03, -H + 0.04], [f / 2, -H - G - 0.02]], { stroke: shade(R, 0.1), thick: 0.026 });
    if (near) g.line(range(5, (i) => { const u = (i + 1) / 6, x = lerp(f / 2, f + 0.03, u), y = lerp(-H - G - 0.02, -H + 0.035, u); return [[x, y], [x + b, y + k]]; }), { stroke: shade(R, -0.4), width: 0.8, alpha: 0.7 });
    const pane = shade(look.night, 0.05); if (kind === "barn") g.poly([[f * 0.28, 0], [f * 0.72, 0], [f * 0.72, -H * 0.7], [f * 0.28, -H * 0.7]], { fill: shade(W, -0.35), stroke: look.paper, width: 1.2 }); else { g.rect(f * 0.38, -H * 0.56, f * 0.25, H * 0.56, { fill: shade(look.soil, -0.3), ...o }); for (const x of [0.2, 0.52, 0.84]) g.poly([[f + b * (x - 0.07), k * x - H * 0.38], [f + b * (x + 0.07), k * x - H * 0.38], [f + b * (x + 0.07), k * x - H * 0.72], [f + b * (x - 0.07), k * x - H * 0.72]], { fill: pane, stroke: rim, width: 0.8 }); }
    if (kind === "house") { const x = f / 2 + b * 0.62, y = -H - G + k * 0.62; wall([[x, y + 0.05], [x + 0.09, y + 0.05], [x + 0.09, y - 0.15], [x, y - 0.15]], shade(look.soil, 0.05)); }
    if (kind === "church") { const x = -0.24, q = 0.26, T = 0.86; wall([[x, 0], [x + q, 0], [x + q, -T], [x, -T]], shade(W, flip ? -0.12 : 0.24)); wall([[x + q, 0], [x + q + 0.09, k * 0.3], [x + q + 0.09, -T + k * 0.3], [x + q, -T]], shade(W, flip ? 0.1 : -0.24)); wall([[x - 0.03, -T], [x + q + 0.02, -T], [x + q / 2 + 0.05, -T - 0.62]], shade(R, 0.2)); wall([[x + q + 0.02, -T], [x + q + 0.12, -T + k * 0.4], [x + q / 2 + 0.05, -T - 0.62]], shade(R, -0.2)); g.poly([[x + 0.08, -T * 0.72], [x + 0.18, -T * 0.72], [x + 0.18, -T * 0.86], [x + 0.13, -T * 0.91], [x + 0.08, -T * 0.86]], { fill: pane, stroke: rim, width: 0.8 }); }
  });
}
/** A person seen from a distance, for scale. at is between the feet, h the height. */
export function person(g, look, { at, h = 18, flip = false, coat, wind = 0 }) {
  const C = coat ?? look.storm, rim = look.edge, o = { stroke: rim, width: 1.1 };
  g.shadow([at[0] + h * 0.06, at[1]], h * 0.24, h * 0.045, 0.4);
  g.with({ at, scale: [flip ? -h : h, h] }, () => {
    for (const x of [-0.055, 0.05]) g.poly([[x - 0.032, 0], [x + 0.055, 0], [x + 0.036, -0.03], [x + 0.034, -0.4], [x - 0.036, -0.4]], { fill: shade(look.night, x < 0 ? 0.12 : 0), ...o });
    g.poly(through([[-0.1, -0.32], [-0.115, -0.52], [-0.11, -0.74], [-0.07, -0.815], [0, -0.835], [0.065, -0.815], [0.105, -0.74], [0.112 + 0.05 * wind, -0.52], [0.13 + 0.12 * wind, -0.31]], 6), { fill: g.linear([-0.12, 0], [0.13, 0], [[0, shade(C, 0.24)], [0.5, C], [1, shade(C, -0.25)]]), ...o });
    g.poly(through([[-0.075, -0.77], [-0.125, -0.62], [-0.1, -0.45], [-0.062, -0.45], [-0.075, -0.6], [-0.04, -0.72]], 6), { fill: shade(C, 0.12), ...o }).line([[0.0, -0.8], [0.012, -0.34]], { stroke: rim, width: 0.8, alpha: 0.6 });
    g.rect(-0.026, -0.865, 0.056, 0.06, { fill: shade(look.soil, 0.2) }).ellipse([0.006, -0.915], 0.056, 0.068, { fill: shade(look.soil, 0.32), ...o }).poly(through([[-0.05, -0.9], [-0.066, -0.95], [-0.03, -0.992], [0.03, -0.992], [0.06, -0.95], [0.02, -0.945], [-0.02, -0.93]], 5, true), { fill: shade(look.soil, -0.5), ...o });
  });
}

// ---- Light, air and wind
/** The Sun, with fine engraved rays. */
export function sun(g, look, { at, r = 20, rays = 1, t = 0, alpha: a = 1 }) {
  g.with({ at, alpha: a }, () => {
    g.circle([0, 0], r * 3.4, { fill: g.radial([0, 0], r * 3.4, [[0, alpha(shade(look.sun, 0.5), 0.75)], [0.3, alpha(shade(look.sun, 0.5), 0.5)], [1, alpha(shade(look.sun, 0.6), 0)]]) });
    if (rays > 0) for (let i = 0; i < 48; i++) { const n = (i / 48) * TAU + t * 0.02, L = r * (1.22 + rays * [0.86, 0.3, 0.5, 0.3][i % 4]), w = r * 0.024; g.poly([polar(r * 1.16, n - w / r), polar(r * 1.16, n + w / r), polar(L, n)], { fill: shade(look.sun, -0.18) }); }
    g.circle([0, 0], r, { fill: g.radial([0, 0], r * 1.1, [[0, shade(look.sun, 0.7)], [0.6, shade(look.sun, 0.16)], [1, shade(look.sun, -0.06)]], [-r * 0.3, -r * 0.35]), stroke: mix(look.soil, look.edge, 0.3), width: 1.3 });
  });
}
/** Sunlight as slanted bands from y0 down to y1 (a number, or a function of x). o: { x0, x1 where it lands, slant, n: bands, t } */
export function shine(g, look, { x0, x1, y0, y1 = 0, slant = 0.5, n = 7, t = 0, alpha: a = 1 }) {
  const end = typeof y1 === "function" ? y1 : () => y1, c = shade(look.sun, 0.5), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w, q = w * 0.27, L = x - q, R = x + q; g.poly([[L - slant * (end(L) - y0), y0], [R - slant * (end(R) - y0), y0], [R, end(R)], [L, end(L)]], { fill: g.linear([0, y0], [0, end(x)], [[0, alpha(c, 0)], [0.3, alpha(c, 0.42 * a)], [1, alpha(c, 0.72 * a)]]), blend: "screen" });
    g.line(range(5, (k) => { const u = mod(k / 5 + t * 0.16 + hash(i, 91), 1), v = Math.min(1, u + 0.07), Y = (s) => lerp(y0, end(x), s); return [[x - slant * (end(x) - Y(u)), Y(u)], [x - slant * (end(x) - Y(v)), Y(v)]]; }), { stroke: shade(look.cloud, 0.7), width: 1.8, alpha: 0.8 * a }); }
}
/** Warmth leaving the ground: wavy lines that climb and fade. o: { x0, x1, y (a number or a function of x), h, n, t } */
export function heat(g, look, { x0, x1, y = 0, h = 30, n = 9, t = 0, alpha: a = 1, thick = 1.6 }) {
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n), Y = typeof y === "function" ? y(x) : y; for (let k = 0; k < 2; k++) { const u = mod(k / 2 + t * 0.22 + hash(i, 95), 1), len = 0.3, pts = range(16, (j) => { const v = clamp(lerp(clamp(u * (1 + len) - len), clamp(u * (1 + len)), j / 15)); return [x + Math.sin(v * 13 + i) * h * 0.045, Y - v * h]; }); g.line(pts, { stroke: warm(look), width: thick, alpha: a * Math.sin(u * Math.PI) }); } }
}
/** Specks of air. o: { x0, x1, y0, y1, gap: average distance between specks, keep(x, y): 0-1, how crowded it is there, color(x, y), r, drift: [x, y] moved so far (it wraps) } */
export function crowd(g, look, { x0, x1, y0, y1, gap = 8, keep: dense = () => 1, color, r = 1, drift = [0, 0], seed = 1, alpha: a = 0.8 }) {
  const c = typeof color === "function" ? color : () => color ?? look.soft, by = new Map(), W = Math.ceil((x1 - x0) / gap), H = Math.ceil((y1 - y0) / gap);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const n = i + j * 997, x = x0 + mod((i + 0.5 + 0.8 * spread(n, seed) * 0.5) * gap + drift[0], W * gap), y = y0 + mod((j + 0.5 + 0.8 * spread(n, seed + 1) * 0.5) * gap + drift[1], H * gap), k = clamp((dense(x, y) - hash(n, seed + 2)) * 9); if (k <= 0 || x > x1 || y > y1) continue; const q = c(x, y); by.has(q) || by.set(q, []); by.get(q).push([x, y, r * k * (0.8 + 0.4 * hash(n, seed + 3))]); }
  const x = g.ctx; g.with({ alpha: a }, () => { for (const [q, list] of by) { x.beginPath(); trace(x, list, 1, 1); x.fillStyle = q; x.fill(); } });
}
/** Air running from where it is crowded to where there is room. o: { x0, x1, y0, y1, rows, n: specks in a row, k: how much more crowded the left end is (0 even, 3 strong), t, speed }
 *  The specks are never lost or added: where they are fewer they move faster, as real air does. */
export function rush(g, look, { x0, x1, y0, y1, rows = 20, n = 46, k = 2.4, t = 0, speed = 0.02, r = 1.3, color, alpha: a = 0.8, seed = 1 }) {
  const list = [], out = (u) => (Math.abs(k) < 0.01 ? u : (Math.exp(k * u) - 1) / (Math.exp(k) - 1));
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const m = j * 131 + i, u = mod((i + 0.9 * hash(m, seed)) / n + t * speed, 1), q = clamp(u * 12) * clamp((1 - u) * 12); list.push([lerp(x0, x1, out(u)), lerp(y0, y1, (j + 0.5 + 0.8 * spread(m, seed + 1) * 0.6) / rows), r * q * (0.8 + 0.4 * hash(m, seed + 2))]); }
  const c = g.ctx; g.with({ alpha: a }, () => { c.beginPath(); trace(c, list, 1, 1); c.fillStyle = color ?? look.soft; c.fill(); });
}
/** Wind along a path of points: tapered streaks that run from tail to head. o: { t, n, long 0-1 (share of the path), speed (paths a second), thick: units, color, alpha, still: no motion } */
export function wind(g, look, path, { t = 0, n = 4, long = 0.22, speed = 0.12, thick = 3, color, alpha: a = 1, seed = 1 } = {}) {
  const pts = path.length < 24 ? through(path, 10) : path, D = [0]; for (let i = 1; i < pts.length; i++) D.push(D[i - 1] + dist(pts[i - 1], pts[i])); const all = D.at(-1), c = color ?? shade(look.cloud, 0.5);
  const at = (u) => { const w = clamp(u) * all; let i = 1; while (i < D.length - 1 && D[i] < w) i++; return P(pts[i - 1], pts[i], clamp((w - D[i - 1]) / (D[i] - D[i - 1] || 1))); };
  for (let i = 0; i < n; i++) { const u = mod(i / n + t * speed + 0.13 * hash(i, seed), 1) * (1 + long), Q = range(21, (k) => at(u - long + (long * k) / 20)); if (dist(Q[0], Q[20]) < thick * 0.4) continue; const e = clamp((1 + long - u) / long) * clamp(u / long), N = Q.map((p, k) => { const d = sub(Q[Math.min(20, k + 1)], Q[Math.max(0, k - 1)]); return perp(unit(d)); }), w = (k) => (thick / 2) * (k / 20) ** 0.8 * (0.4 + 0.6 * e) + 0.3 * g.px;
    const S = [...Q.map((p, k) => add(p, N[k], w(k))), ...range(7, (k) => { const h = Math.atan2(N[20][1], N[20][0]) - (Math.PI * (k + 1)) / 8; return polar(w(20), h, Q[20]); }), ...[...Q].reverse().map((p, k) => add(p, N[20 - k], -w(20 - k)))]; g.poly(S, { fill: c, alpha: a * (0.25 + 0.75 * e) }); }
}
/** The sloping top of a mass of cold air: height (as y) at x. nose is its front edge, h how deep it gets, len how quickly. */
export const frontAt = ({ nose, h = 160, len = 260 }) => (x) => (x >= nose ? 0 : -h * (1 - Math.exp(-(nose - x) / len)) ** 0.6);
/** A cold front: a wedge of cold, crowded air sliding right along the ground. o: { nose, x0: where it leaves the page, h, len, hill (as the land's), t, alpha } */
export function wedge(g, look, { nose, x0, h = 160, len = 260, hill = () => 0, t = 0, alpha: a = 1, gap = 9 }) {
  const F = frontAt({ nose, h, len }), low = (x) => -hill(x), f = (x) => Math.min(F(x), low(x)), v = g.env.view, L = Math.max(x0, v[0] - 10), c = cold(look); if (L >= nose || a <= 0) return;
  const T = range(81, (i) => { const x = lerp(L, nose, 1 - (1 - i / 80) ** 1.7); return [x, f(x)]; });
  g.with({ alpha: a }, () => { g.poly([...T, ...[...T].reverse().map(([x]) => [x, low(x)])], { fill: g.linear([0, -h], [0, 0], [[0, alpha(c, 0.3)], [1, alpha(c, 0.62)]]) });
    crowd(g, look, { x0: L - mod(L, gap), x1: nose, y0: -h, y1: 0, gap, r: gap * 0.15, color: shade(c, -0.35), keep: (x, y) => (y > f(x) + gap * 0.5 && y < low(x) - gap * 0.2 ? 0.95 : 0), drift: [mod(t * 9, 1e5), 0], alpha: 0.75 });
    g.line(T, { stroke: look.edge, thick: 2.6 * g.px + 0.8 }).line(T, { stroke: shade(c, 0.12), thick: 0.8 + g.px }); });
}

// ---- Instruments
/** A wall thermometer. o: { at: its foot, h: height, T, lo -20, hi 40, step 10, stake: how far a stake reaches below the foot, face: draw the numbers }. Returns the page y of the top of the column. */
export function thermometer(g, look, { at, h = 40, T = 20, lo = -20, hi = 40, step = 10, stake = 0, face = true }) {
  const w = h * 0.29, y = (v) => -h * lerp(0.2, 0.9, (v - lo) / (hi - lo)), liquid = warm(look), rim = look.edge, b = [0, -h * 0.12], r = h * 0.05;
  g.with({ at }, () => {
    if (stake) g.poly([[-h * 0.03, -h * 0.05], [h * 0.03, -h * 0.05], [h * 0.03, stake * 0.8], [0, stake], [-h * 0.03, stake * 0.8]], { fill: look.soil, stroke: rim, width: 1.1 });
    g.rect(-w / 2 + h * 0.018, -h + h * 0.02, w, h, { r: w * 0.3, fill: look.shadow, alpha: 0.28 }).rect(-w / 2, -h, w, h, { r: w * 0.3, fill: g.linear([-w / 2, 0], [w / 2, 0], [[0, shade(look.paper, 0.4)], [1, shade(look.paper, -0.1)]]), stroke: rim, width: 1.3 }).circle([0, -h * 0.955], h * 0.012, { fill: brass(look), stroke: rim, width: 0.9 });
    for (let v = lo; v <= hi; v += step / 5) { const m = v % step === 0; g.line([[w * 0.16, y(v)], [w * (m ? 0.34 : 0.26), y(v)]], { stroke: look.ink, width: m ? 1.1 : 0.7 }); if (m && face) g.type(String(v).replace("-", "\u2212"), [-w * 0.12, y(v)], h * 0.05, { fill: look.ink, anchor: "right" }); }
    const q = h * 0.016; g.line([[0, b[1]], [0, -h * 0.93]], { stroke: rim, thick: q * 2 + 2 * g.px }).line([[0, b[1]], [0, -h * 0.93]], { stroke: shade(look.cloud, 0.3), thick: q * 2 });
    g.line([[0, b[1]], [0, y(clamp(T, lo, hi))]], { stroke: liquid, thick: q * 1.5, cap: "butt" }).circle(b, r, { fill: g.radial(b, r * 1.1, [[0, shade(liquid, 0.45)], [0.6, liquid], [1, shade(liquid, -0.25)]], [b[0] - r * 0.35, b[1] - r * 0.4]), stroke: rim, width: 1.2 }).line([[-q * 0.5, b[1] - r], [-q * 0.5, -h * 0.92]], { stroke: shade(look.cloud, 0.9), thick: q * 0.4, alpha: 0.8 });
  });
  return at[1] + y(clamp(T, lo, hi));
}
/** A brass barometer. o: { at: middle, r, hPa, lo, hi: the ends of its scale } */
export function barometer(g, look, { at, r = 40, hPa = 1013, lo = 950, hi = 1050, set }) {
  const M = brass(look), rim = look.edge, an = (v) => rad(lerp(135, 405, (v - lo) / (hi - lo))), every = hi - lo > 200 ? 100 : 10;
  g.shadow([at[0] + r * 0.08, at[1] + r * 0.12], r * 1.2, r * 1.18, 0.4);
  g.with({ at }, () => {
    g.circle([0, 0], r, { fill: g.linear([-r, -r], [r, r], [[0, shade(M, 0.55)], [0.45, M], [1, shade(M, -0.4)]]), stroke: rim, width: 1.4 }).circle([0, 0], r * 0.9, { fill: g.linear([-r, -r], [r, r], [[0, shade(M, -0.4)], [1, shade(M, 0.4)]]), stroke: rim, width: 0.9 });
    g.circle([0, 0], r * 0.84, { fill: g.radial([0, 0], r * 0.9, [[0, shade(look.paper, 0.4)], [0.8, look.paper], [1, shade(look.paper, -0.14)]], [-r * 0.2, -r * 0.3]), stroke: rim, width: 1.1 }).arc([0, 0], r * 0.76, an(lo), an(hi), { stroke: look.ink, width: 1 });
    for (let v = lo; v <= hi; v += every / 10) { const m = v % every === 0, k = v % (every / 2) === 0; g.line([polar(r * 0.76, an(v)), polar(r * (m ? 0.67 : k ? 0.69 : 0.72), an(v))], { stroke: look.ink, width: m ? 1.4 : 0.8 }); if (m && (every === 100 || v % 20 === 10 || hi - lo <= 60)) g.type(String(v), polar(r * 0.555, an(v)), r * 0.1, { fill: look.ink }); }
    g.type("hPa", [0, r * 0.5], r * 0.1, { fill: look.ink, italic: true });
    const hand = (v, c, L, w) => { const n = an(v), p = perp([Math.cos(n), Math.sin(n)]); g.poly([polar(r * L, n), add(polar(r * 0.05, n), p, r * w), add(polar(-r * 0.2, n), p, r * w * 1.6), add(polar(-r * 0.2, n), p, -r * w * 1.6), add(polar(r * 0.05, n), p, -r * w)], { fill: c, stroke: rim, width: 0.9 }); };
    if (set != null) hand(set, M, 0.7, 0.014); g.with({ at: [r * 0.015, r * 0.025], alpha: 0.25 }, () => hand(clamp(hPa, lo, hi), look.shadow, 0.72, 0.02)); hand(clamp(hPa, lo, hi), look.ink, 0.72, 0.02);
    g.circle([0, 0], r * 0.055, { fill: M, stroke: rim, width: 1 }).poly([...range(13, (i) => polar(r * 0.8, rad(lerp(196, 262, i / 12)))), ...range(13, (i) => polar(r * 0.62, rad(lerp(256, 202, i / 12))))], { fill: shade(look.cloud, 0.8), alpha: 0.3 });
  });
}
/** A windsock on a pole. o: { at: foot of the pole, h, blow 0-1 (0 hangs, 1 stands straight out), dir 1 right or -1 left, t } */
export function sock(g, look, { at, h = 30, blow = 1, dir = 1, t = 0 }) {
  const L = h * 0.62, n = 20, hang = lerp(1.35, 0.06, smooth(blow)), rim = look.edge, o = [at[0], at[1] - h * 0.95]; let p = [o[0] + dir * h * 0.03, o[1]], mid = [p]; for (let i = 0; i < n; i++) { const u = i / n, a = hang * (0.55 + 0.6 * u) + Math.sin(t * 5 - u * 5) * 0.12 * u * (0.3 + blow); p = [p[0] + dir * Math.cos(a) * (L / n), p[1] + Math.sin(a) * (L / n)]; mid.push(p); }
  g.shadow([at[0] + h * 0.03, at[1]], h * 0.12, h * 0.025, 0.4).line([at, [at[0], at[1] - h]], { stroke: rim, thick: h * 0.028 + 2 * g.px }).line([at, [at[0], at[1] - h]], { stroke: shade(look.cloud, 0.1), thick: h * 0.028 }).circle([at[0], at[1] - h], h * 0.025, { fill: brass(look), stroke: rim, width: 1 });
  const R = (i) => h * lerp(0.082, 0.045, i / n), N = mid.map((q, i) => perp(unit(sub(mid[Math.min(n, i + 1)], mid[Math.max(0, i - 1)])))), up = mid.map((q, i) => add(q, N[i], -R(i))), dn = mid.map((q, i) => add(q, N[i], R(i)));
  for (let b = 0; b < 5; b++) { const i0 = b * 4, i1 = i0 + 4, c = b % 2 ? look.paper : warm(look), q = [...up.slice(i0, i1 + 1), ...dn.slice(i0, i1 + 1).reverse()]; g.poly(q, { fill: g.linear(up[i0], dn[i0], [[0, shade(c, 0.25)], [0.5, c], [1, shade(c, -0.3)]]), stroke: rim, width: 1.1 }); }
  g.ellipse(mid[0], h * 0.022, R(0), { fill: shade(warm(look), -0.45), stroke: rim, width: 1.1 }, Math.atan2(N[0][1], N[0][0]) - Math.PI / 2);
}

// ---- The Earth from far away, and a hurricane from above
const COAST = "000b0k0c1809220a1h0d1i0g1a0i1n0h1v0j1d0m170q1l0p1w0r1y0u3o0x3r0v4f0t490z4n0x500x520z5s0w660y6a10691a6s1h6t1g6k1e6k1c6d186m0x630r5q0r5x0o5o0n5r0k6s0e780h7m0g8f0j8d0l810l800n8u0s950v940x9f11a011af14am12ar14bi13bw17c514d11cdf18dk19du18ds10dw0ze414eb15em1aeu1aew1cez1afc19fj1afq1dfw1agb1cgo19gu1bhi1chi1dhn1ai31aia17il17iz13ji11j30sja0mj00miw0ijf0cjx0b 68206e1z681x5z1z5v2262206523 jm2qjo2pjm2kjj2kjf2fj92g jp30ju2wjx2xjq2pjq2sjo2tjp2xjl33 0043jx42jy430044 cs49ct45cr45cm3mcj3lcg3mcf3tch3wch44cn47cq4c hz48i346i53yia3vii3kii39ib2wi52ui22whz2uht2whr30ho31ho33hm31ho36hk32hh37hb39h038gv34go34gh32ge34gg38gd3egb3kgb3lgc3jgb3ngc3sgc3rgh3vgq3xgu43gw42gv43gz48h248h746h94bhd4chc4dhd4ehj4chl4chm4bhj46hs41hv46hw4ehy4e g14mg64ngf4jg54kfv4mfw4o hg4yhh4uhj4thp4xi14si74oi64li94iie4fi84gi14lhx4hhq4khn4jhp4lho4phf4the4shc4uhf4whc4wh94yhd4z gy53gv50go50gq4xgv4zgr4wgu4pgs4pgt4rgr4rgq4vgp4ugp4pgn4pgn4tgm4ugo51gq53 fw4oft4ofp4sfh54fb5afb5bff5afs50fr4zfw4u gk54gm52gk52gg4sge4sgb4ug44ug251g354g654g755ga56gi5egm5bgj56 h15hh15eh05dh05fgz5egz5bgw5cgv5ggu5fgs5egt5ggz5igz5k gr61gs61gt5ygr5tgw5sgw5pgv5qgp5sgq5tgo5ugo5xgp5wgp61 5l6a5w655o645q655n675e695a685f6a hu72ht6yhm6xhk6vhi6xha6whc6uh96qh76vhd6zhj6zhl73hn72hr74ht7ahv7bhw78 i07gi37hi37fhy7chv7dhu7bhs7bhs7dhv7fhw7j 6w7t6u7s727p727l707m707o6x7m6v7n6p7n6t7t6w7v 9u899s879w879u84a37xa37v9q7s9t7v9p7w9s7x9r7z9u809q849p839o869q89 978p998m8z8j8q8k8s8l8o8m8s8m8n8n8p8p8v8n 008u0b8p0b8q0g8q0k8o0f8n0e8l038o008mk08mjv8ljy8hjn8fjh8cje8dj38cj088j287j082iq7uio86j38ej58hiw8div8gip8fik8cim8aif8aif8bic8bhw8ahi81ho80hs80hv7who7lhi7fhf7ehd7fh378h772h66yh16xh071h272gx74gz77gx78gq76gs79gr7agk76gj75gm73gt73gm6ygs6rgr6kgl6dgg6ag667g565g467g167fw64fv62g25vg35rg25nfu5hfu5kfr5lfp5ofm5pfm5rfk5rfi5ifq5bfs53fn56fk5dfh5hfh5gfi5nfe5yfb5vf85wf960f36af16af168eu67et64ek5xeh5weg5leb5ge35we167dx66dp6fdf6ed76fd56id16hcv6kcs6oco6ocu6ecu6gcv6gcw6cd06cd56hd66cdc69d864d762d35ycx5xcw5vcp5scf5pcd5yc667c56bbx6kby6nbw6jbt6obz6ac268c361c75wcf5pcd5nch5lcu5ocu5lcn58c94vc64rc64jc94eca47c844by3wbz3obt3lbt3fbo3abg34b934b332b034b039au3iat3sao40ao47ar4caq4jao4qai4yak56ah5aaf59ac59a95d9w599r5a9k599b5f965m935o915t94609268976h9h6o9h6t9o709w6ya371aj73am72al6wb26pb46sb76ubm6qbx6rc071bt70bj71bg77bm7abv7cc57acb7bcb7dc17ic67nby7lc17ibw7hbt7jbv7kbp7lbj7dbm7abh78be7abb79bc78b979bc74ba73ba71b772b379b37caq7jap7gb178ay79ay76aw74av78ai7had7ea67ea67ca27aa0759w719p709n729i729h7e9k7f9w7f9x7g9y7k9r7p9x7p9w7s9y7ra37sa97yag7zah86al87aj83am80ap81as80az82b381b782b787bc86bb8abm8cbk8dba8cb78db78ibf8mbc8ob08hay8fb28caw84aq83al8bah89ab89aa8gb28wbk8ybr8xbq8vc98sc88pbu8pc28kc28mc78lcc8pcg8ocf8tcl8scl8pcz8ucz8sda8udc8tdd8wdt8sdp8ydw92e290e18oe68se28ze592e98yeb91ej8zeh93eu94eu96fm99ft9bfy99g699gc98g394gu92gv93h293hb8yhd90hs8zht92ib90ii8yiu8yiy8vjc8vjf8tjh8wjx8v cq7bct79cq76cq73cx71d072cy7ad17acz7ccy7cct7hcy7jcy7mcu7mcl7h 4z8v558q598w5f8v5h8r5d8p588p4u8g4r8a4u8a4v865f825g7z5k7u5n7x5k815r855n8a5p8c5o8h5w8h658e658a69886f8d6k856t816x7w6o7s6b7s627m6e7q6g7p6e7o6f7k6l7k6n7m6o7k6d7f6c7h6f7j6a7i637e647b5x7a607a5w7a5u765t775u755s725r765r745q745t6z5h6r5k6i5j6e5h6g5c6o526p526n506m4s6n4n6l4l6j4k694n634r604w614y634z665667525w5a5w5d5v5c5m5h5i5l5j5q5h5u5m605p625o605n615i625k615m645o685l6e5k6k5l6j5l6j5k6u5c705c7558785377507b507b4y7c4z7i4x7j4v7s4u814q834l824i7v4a7t407q3s7o3q7d3m7a3f70336w326r346u2y6q2v6j2u6k2r6e2q6e2o6g2o6d2i692h692f6d2e66276823622261205t255t2b5w2e5t2f5v2k5y2j5z2n5x2o5v2m5x2y6137643w61415s475k4m5h4o5h4r5k4v5i4w5i4y5q585o5h5l5i5i5e595k555r4y5s4r5w4n5v49614564446a3x6f3o6r3m6s3n6o3x6b3w6a3s6d3r6g3m6j3o6l3h6u3b6x3379337o367o377m367q2x7u2k881u8e1l8a1n8f17840u8119871a8a1089108b0w8c0s8f0v8i128k128m0u8l0o8n0v8p118o0q8t1b8z2f8u2w8x308v338w338v398w3m8u3o8t3l8s3w8s3y8r408t448u4d8r4j8s4l8t4o8r4s8u4n8w4q90 3o923u913w92408z3z9245914e8v4b8u428u3p8t3k8u3h8w3r8x3g8x3k8z3d8z 579258915f945i905o925w8z608z688w6a8u668t6k8q6g8m688p6f8j6e8h668j6c8g5u8l5n8l5o8n5w8n5y8r5m8w538x509053935894 d78xcz8ycv90d897du99d995d391 679m6k9l629g5q9f5t9d5k9a5o9a5j985199539c5a9b549d5a9f569h5g9h559h4x9k5l9m 8i9n8u9l899k8q9k8q9i949k9c9j8w9g919g8z9a8t998x958p938r908m918s8x8l8z8j8w8r8w7s8n7m8h7l8c7i8c7b8e758j708q768w6z8v6z8y758x6w8z6t956l986798619a6a9b5y9d6d9f689g6n9k779l7j9j7e9l7l9m"; // Natural Earth, public domain, about one degree fine
let LANDS; const lands = () => (LANDS ??= COAST.split(" ").map((s) => { const q = range(s.length / 4, (i) => [parseInt(s.slice(i * 4, i * 4 + 2), 36) / 2 - 180, parseInt(s.slice(i * 4 + 2, i * 4 + 4), 36) / 2 - 90]), lo = q.reduce((n, p) => n + p[0], 0) / q.length, la = q.reduce((n, p) => n + p[1], 0) / q.length; return { q, kind: la < -62 || (la > 70 && lo > -60 && lo < -20) ? "ice" : la > 40 && la < 43 && lo > 49 && lo < 54 ? "lake" : "land" }; }));
/** Where a place falls on a globe drawn with globe(). o: the same { at, r, lat, lon }. Returns [x, y, front]: front is above 0 when the place faces you. */
export function onGlobe({ at = [0, 0], r = 100, lat = 20, lon = 0 }, la, lo, up = 0) { const p = rad(la), l = rad(lo - lon), t = rad(lat), X = Math.cos(p) * Math.sin(l), Y = Math.sin(p), Z = Math.cos(p) * Math.cos(l), y = Y * Math.cos(t) - Z * Math.sin(t), z = Y * Math.sin(t) + Z * Math.cos(t); return [at[0] + (r + up) * X, at[1] - (r + up) * y, z]; }
/** The Earth. o: { at, r, lat, lon: the place in the middle of the disc (lat 90 looks straight down on the North Pole), grid 0-1 }. The Earth turns toward the east: make lon smaller as time passes. */
export function globe(g, look, o) {
  const { at = [0, 0], r = 100, grid = 1 } = o, disc = range(121, (i) => polar(r, (i / 120) * TAU, at)), rim = look.edge;
  g.circle(at, r * 1.05, { fill: alpha(shade(look.cloud, 0.5), 0.35) }).circle(at, r, { fill: g.radial(at, r * 1.1, [[0, mix(look.sea, look.ground, 0.38)], [0.55, look.sea], [1, look.deep]], [at[0] - r * 0.35, at[1] - r * 0.4]) });
  g.with({ clip: disc }, () => {
    for (const { q, kind } of lands()) { const P3 = q.map(([lo, la]) => onGlobe(o, la, lo)); if (P3.every((p) => p[2] < 0)) continue; const S = P3.map((p) => { if (p[2] >= 0) return p; const d = Math.hypot(p[0] - at[0], p[1] - at[1]) || 1; return [at[0] + ((p[0] - at[0]) / d) * r * 1.01, at[1] + ((p[1] - at[1]) / d) * r * 1.01]; }); g.poly(S, { fill: kind === "ice" ? look.cloud : kind === "lake" ? look.sea : mix(look.grass, look.paper, 0.28), stroke: mix(rim, look.grass, 0.2), width: 1 }); }
    if (grid > 0) { const run = (f) => { const out = []; let cur = []; for (let i = 0; i <= 90; i++) { const p = f(i / 90); if (p[2] > 0) cur.push(p); else if (cur.length) { out.push(cur); cur = []; } } if (cur.length) out.push(cur); return out; }; g.line([...range(12, (k) => run((u) => onGlobe(o, lerp(-90, 90, u), k * 30))), ...[-60, -30, 0, 30, 60].map((la) => run((u) => onGlobe(o, la, u * 360)))].flat(), { stroke: shade(look.cloud, 0.3), width: 0.9, alpha: 0.42 * grid }); }
    g.circle(at, r * 1.02, { fill: g.radial(at, r * 1.25, [[0, alpha(look.cloud, 0.12)], [0.5, alpha(look.night, 0)], [0.85, alpha(look.night, 0.32)], [1, alpha(look.night, 0.62)]], [at[0] - r * 0.4, at[1] - r * 0.45]) });
  });
  g.circle(at, r, { stroke: rim, width: 1.4 });
}
const INFLOW = 0.36, gales = new Map();
/** The path air takes into a hurricane, from outside to the wall of the eye. o: { at, r, eye 0.1, from: start angle in radians, squash }. It runs counterclockwise, as storms north of the equator do. */
export const inflow = ({ at, r, eye = 0.1, from = 0, squash = 1, out = 1.05, inn = 1.5, n = 160 }) => { const A = Math.log(out / (eye * inn)) / INFLOW; return range(n + 1, (i) => { const u = (i / n) * A, q = r * out * Math.exp(-INFLOW * u); return [at[0] + q * Math.cos(from - u), at[1] + q * Math.sin(from - u) * squash]; }); };
/** A hurricane from above. o: { at: its eye, r, eye: size of the eye (0.1 of r), turn: radians turned so far, squash: 1 from straight above, less from an angle, seed, alpha } */
export function cyclone(g, look, { at, r = 100, eye = 0.1, turn = 0, squash = 1, seed = 1, alpha: a = 1 }) {
  const puffs = keep(gales, `${seed}|${eye}`, () => {
    const out = [], put = (q, n, s, i, z) => out.push({ q, n, s, z, kids: range(4, (k) => { const b = (k / 4) * TAU + hash(i * 7 + k, seed); return [0.72 * Math.cos(b), 0.72 * Math.sin(b), 0.46 + 0.24 * hash(i * 11 + k, seed + 1)]; }) }); let i = 0;
    for (const [n0, reach, wide, many] of [[0.3, 1.02, 0.17, 150], [3.35, 0.97, 0.16, 135], [1.9, 0.74, 0.13, 70], [5.0, 0.68, 0.12, 60]]) for (let k = 0; k < many; k++) { const u = (k + hash(i, seed + 2)) / many, q0 = 0.27, th = u * Math.log(reach / q0) / INFLOW, w = wide * (1 - 0.72 * u) * (0.35 + reach), q = q0 * Math.exp(INFLOW * th) + spread(i, seed + 3) * w, s = lerp(0.058, 0.024, u) * (0.7 + 0.7 * hash(i, seed + 4)); if (q - s * 1.3 > eye * 1.05) put(q, n0 + th, s, i++, q); }
    for (let k = 0; k < 78; k++) { const q = Math.sqrt(lerp((eye * 1.6) ** 2, 0.34 ** 2, (k + 0.5) / 78)), s = Math.min(lerp(0.046, 0.064, hash(i, seed + 5)), (q - eye * 1.05) / 1.3); put(q, k * 2.39996, s, i++, q); }
    for (let k = 0; k < 26; k++) put(eye * (1.3 + 0.12 * hash(k, seed + 6)), (k / 26) * TAU, eye * (0.24 + 0.1 * hash(k, seed + 7)), i++, -1);
    return out.filter((p) => p.z < 0 || p.q === p.z || p.q > 0.3).sort((p, q) => q.z - p.z); // arm puffs under the disc are never seen
  });
  const c = g.ctx, white = shade(look.cloud, 0.5), blue = mix(look.ground, look.storm, 0.45), v = g.env.view, place = (p, e, f) => { const n = p.n - turn, X = at[0] + p.q * r * Math.cos(n), Y = at[1] + p.q * r * Math.sin(n) * squash, R = p.s * r, m = R * 1.43; if (X + m > v[0] && X - m < v[2] && Y + m > v[1] && Y - m < v[3]) f(X, Y, R); };
  g.with({ alpha: a }, () => {
    g.line(range(34, (i) => { const n = hash(i, seed + 12) * TAU - turn * 0.6, q0 = 0.5 + 0.35 * hash(i, seed + 13); return range(14, (k) => { const u = k / 13, q = r * (q0 + 0.42 * u); return [at[0] + q * Math.cos(n + u * 0.55), at[1] + q * Math.sin(n + u * 0.55) * squash]; }); }), { stroke: white, thick: r * 0.006, alpha: 0.2 });
    const ringed = (p, X, Y, R, e) => { c.moveTo(X + R + e, Y); c.arc(X, Y, R + e, 0, TAU); for (const [x, y, s] of p.kids) { c.moveTo(X + x * R + s * R + e, Y + y * R); c.arc(X + x * R, Y + y * R, s * R + e, 0, TAU); } };
    const edge = puffs.filter((p) => p.z < 0 || p.q > 0.31); // only these can show an outline or a shadow
    c.beginPath(); for (const p of edge) place(p, 0, (X, Y, R) => ringed(p, X + r * 0.02, Y + r * 0.03, R, 0)); c.fillStyle = alpha(look.night, 0.32); c.fill(); // shadow on the sea
    c.beginPath(); for (const p of edge) place(p, 0, (X, Y, R) => ringed(p, X, Y, R, 1.3 * g.px)); c.fillStyle = mix(look.edge, look.storm, 0.2); c.fill();
    for (const p of puffs) place(p, 0, (X, Y, R) => { const wall = p.z < 0 ? 0.5 + 0.5 * Math.cos(p.n - turn - 3.9) : 0, k = p.z < 0 ? 0.12 + 0.6 * wall : 0.1 + 0.34 * clamp(1 - Math.abs(p.q - 0.3) * 3) * 0.4 + 0.2 * hash(Math.floor(p.n * 40), 3); c.beginPath(); ringed(p, X, Y, R, 0.6 * g.px); c.fillStyle = mix(mix(white, blue, 0.75), look.storm, 0.35); c.fill(); c.beginPath(); ringed(p, X, Y, R, 0); c.fillStyle = g.radial([X - R * 0.6, Y - R * 0.7], R * 2.4, [[0, mix(shade(look.cloud, 0.9), blue, k * 0.5)], [0.4, mix(white, blue, k)], [1, mix(white, blue, 0.55 + k * 0.6)]]); c.fill(); });
  });
}
