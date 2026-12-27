// A cut pot of water and a torch that can be carried round it. The heat and the flow are solved ahead of time in _convection.mjs
// (warm water swells, so it is lighter, so it is pushed up). This file reads them back, draws the heat as bands and lets streaks ride the flow.
import { clamp, hash, lerp, part, phase, polar, range, smooth, spread, TAU } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { AB, PM, SPOTS, START, STEADY, TM, WIDE } from "./_convection.mjs";
import { POT, cast, flameShape, roundStops, steam, vessel } from "./parts.mjs";

const H = 228, FOOT = -8, HALF = (WIDE / 2) * H, TOP = FOOT - H, LAST = START.length; // the water: y from TOP to FOOT, x from -HALF to HALF
const NX = 81, NY = 47, MX = 73, MY = 40; // points in the heat map and in the flow map once they are smoothed
const code = Object.fromEntries([...AB].map((c, i) => [c, i])), B = AB.length;

// ---- Reading the solution back
const bend = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const soft = (a, b, c, d, t) => { const u = 1 - t; return (u * u * u * a + (3 * t * t * t - 6 * t * t + 4) * b + (3 * u * u * u - 6 * u * u + 4) * c + t * t * t * d) / 6; }; // rounder than bend, for the edges of the heat
function finer(src, nx, ny, mx, my, bend = soft) {
  const at = (i, j) => src[clamp(j, 0, ny - 1) * nx + clamp(i, 0, nx - 1)], out = new Float32Array(mx * my);
  for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) {
    const x = (i / (mx - 1)) * (nx - 1), y = (j / (my - 1)) * (ny - 1), a = Math.min(nx - 2, Math.floor(x)), b = Math.min(ny - 2, Math.floor(y)), row = (k) => bend(at(a - 1, k), at(a, k), at(a + 1, k), at(a + 2, k), x - a);
    out[j * mx + i] = bend(row(b - 1), row(b), row(b + 1), row(b + 2), y - b);
  }
  return out;
}
const whole = (src, n, ny, sign) => { const m = n * 2 - 1, out = new Float32Array(m * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < m; i++) out[j * m + i] = i < n ? src[j * n + i] : sign * src[j * n + m - 1 - i]; return out; };
const even = (T) => T.map((v, n) => { const i = n % NX; return (T[i ? n - 1 : n] + 2 * v + T[i < NX - 1 ? n + 1 : n]) / 4; }); // takes the point off the tip of a plume
const kept = new Map();
/** One solved moment: heat (0 to 1, as a square root) and flow. set 0: after lighting, set 1: settled. */
function solved(set, k) {
  const key = set * 100 + k; if (kept.has(key)) return kept.get(key);
  const [t, p] = (set ? STEADY : START)[k], T = Float32Array.from(t, (c) => code[c] / (B - 1)), S = Float32Array.from({ length: p.length / 2 }, (_, i) => ((code[p[2 * i]] * B + code[p[2 * i + 1]]) / (B * B - 1) - 0.5) * 2 * PM);
  const one = set ? { T: finer(T, 41, 24, NX, NY), S: finer(S, 25, 14, MX, MY, bend) } : { T: finer(whole(T, 21, 24, 1), 41, 24, NX, NY), S: finer(whole(S, 13, 14, -1), 25, 14, MX, MY, bend) };
  one.T = even(even(one.T)); kept.set(key, one); return one;
}
const flip = ({ T, S }) => { const a = new Float32Array(T.length), b = new Float32Array(S.length); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) a[j * NX + i] = T[j * NX + NX - 1 - i]; for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) b[j * MX + i] = -S[j * MX + MX - 1 - i]; return { T: a, S: b }; };
const blend = (a, b, k) => (k < 1e-4 ? a : { T: a.T.map((v, i) => v + (b.T[i] - v) * k), S: a.S.map((v, i) => v + (b.S[i] - v) * k) });
/** The water with the flame at u: -3 to 3 under the pot, 4 and 5 up its right side, 6 to 8 above the water. */
const settled = (u) => { const a = Math.abs(u), k = Math.min(STEADY.length - 2, Math.floor(a)), w = blend(solved(1, k), solved(1, k + 1), a - k); return u < 0 ? flip(w) : w; };
function water(time, u) {
  if (time >= LAST) return settled(u);
  const k = Math.floor(time), a = solved(0, Math.min(k, LAST - 1)); return blend(a, k + 1 < LAST ? solved(0, k + 1) : settled(u), time - k);
}
const pick = (F, nx, ny, x, y) => { const a = clamp((x / HALF + 1) / 2, 0, 0.9999) * (nx - 1), b = clamp((FOOT - y) / H, 0, 0.9999) * (ny - 1), i = Math.floor(a), j = Math.floor(b), p = a - i, q = b - j, n = j * nx + i; return (F[n] * (1 - p) + F[n + 1] * p) * (1 - q) + (F[n + nx] * (1 - p) + F[n + nx + 1] * p) * q; };
const heatAt = (w, x, y) => pick(w.T, NX, NY, x, y);
const E = 4.5, PACE = 0.0024; // PACE only sets how fast the film of the flow is played
const flow = (w, x, y) => { const s = (p, q) => pick(w.S, MX, MY, p, q); return [((s(x, y - E) - s(x, y + E)) / (2 * E)) * H * H * PACE, ((s(x + E, y) - s(x - E, y)) / (2 * E)) * H * H * PACE]; };

// ---- One spoonful of water, on a path the settled flow really takes: up the middle, out, down the left side and back
const TRIP = (() => { const w = settled(0), pts = []; let p = [-5, -26]; for (let i = 0; i < 4000; i++) { pts.push(p); const v = flow(w, ...p), m = [p[0] + v[0] * 0.01, p[1] + v[1] * 0.01], q = flow(w, ...m); p = [p[0] + q[0] * 0.02, p[1] + q[1] * 0.02]; if (i > 200 && p[1] > -70 && p[0] > -15) break; } pts.forEach((q) => { q[0] = Math.max(-196, q[0]); q[1] = clamp(q[1], TOP + 24, -26); }); const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, L }; })();
const ride = (k) => { const d = clamp(k) * TRIP.L.at(-1), i = Math.max(1, TRIP.L.findIndex((v) => v >= d)), t = part(d, TRIP.L[i - 1], TRIP.L[i]); return [0, 1].map((c) => lerp(TRIP.pts[i - 1][c], TRIP.pts[i][c], t)); };
const SPOON = 13, swell = (v) => 1 + 0.18 * clamp((v * v * TM) / 0.8); // boiling water takes 4 percent more room. Drawn ten times over, that is 40 percent more area
const CROWD = range(46 * 25, (n) => { const i = n % 46, j = Math.floor(n / 46); return { p: [(i - 22.5 + (j % 2) * 0.5) * 5 + 0.7 * spread(n, 1), -10.5 - j * 4.35 + 0.6 * spread(n, 2)], a: TAU * hash(n, 3), n }; });

// ---- The torch. Where its mouth is and how it leans, at each stop of u
const G = 60, STOPS = [[0, 0, G, 0], [1, SPOTS[1][0] * H, G, 0], [2, SPOTS[2][0] * H, G, 0], [3, SPOTS[3][0] * H, G + 2, -0.12], [3.5, 262, 22, -0.85], [4, 291, FOOT - 0.3 * H, -Math.PI / 2], [5, 296, FOOT - 0.62 * H, -Math.PI / 2], [5.4, 306, -282, -1.95], [5.7, 238, -350, -2.75], [6, SPOTS[6][0] * H, TOP - G, -Math.PI], [7, SPOTS[7][0] * H, TOP - G, -Math.PI], [8, 0, TOP - G, -Math.PI]];
const torchAt = (u) => { const a = Math.abs(u), i = clamp(STOPS.findIndex((q) => q[0] > a) - 1, 0, STOPS.length - 2), k = a >= 8 ? STOPS.length - 2 : i, S = (n) => STOPS[clamp(n, 0, STOPS.length - 1)], t = part(a, S(k)[0], S(k + 1)[0]), [x, y, r] = [1, 2, 3].map((c) => bend(S(k - 1)[c], S(k)[c], S(k + 1)[c], S(k + 2)[c], t)); return u < 0 ? { at: [-x, y], rot: -r } : { at: [x, y], rot: r }; };
const gripAt = (u, HOLD = 138) => { const { at, rot } = torchAt(u); return [at[0] - Math.sin(rot) * HOLD, at[1] + Math.cos(rot) * HOLD]; };
const CAN = [[-13, 84], [-30, 96], [-37, 112], [-37, 268], [-30, 276], [30, 276], [37, 268], [37, 112], [30, 96], [13, 84]];

const POSE = { frame: [-262, -352, 524, 500], tall: [-262, -372, 524, 560] };
export default {
  ask: "A flame only touches the bottom of a pot. How does the water at the top get hot?",
  live: true, still: 1.7,
  opening: { time: LAST, u: 0, trip: 0, ring: 1, small: 0, haze: 1 },
  ...POSE,
  title: { set: { time: 12, trip: 0.17, haze: 0 }, frame: [-286, -352, 548, 474], tall: [-250, -372, 500, 560], room: [0.43, 0.02, 1.065, 1] },
  beats: [
    { say: "The flame heats the copper, and the copper heats the water.", at: "l", set: { time: 1.4, haze: 0 }, ...POSE },
    { say: "Hot molecules jostle harder and push each other apart. The spoonful in the ring swells. (By the time it boils, by 4 percent. Drawn here ten times over.)", at: "bl", flood: "water", on: "ground", set: { time: 5, haze: 0, small: 1 }, frame: [-56, -43, 88, 52], tall: [-24, -62, 48, 64] },
    { say: "So the hot water is lighter than the cool water around it. The cool water sinks in underneath and pushes it up, the way water pushes up a cork.", at: "tr", flood: "water", set: { time: 9, haze: 0, trip: 0.105 }, frame: [-84, -152, 250, 156], tall: [-86, -178, 172, 190] },
    { say: "At the top it spreads out and gives its heat to the air. Now it is cool and heavy again, so it sinks down the side and slides back to the flame. That is convection.", at: "r", set: { trip: 0.66 }, ...POSE },
    { say: "Hold the flame above, and nothing turns. The top can boil while the bottom stays cold.", size: "l", at: "l", set: { u: 8, trip: 1 }, frame: [-262, -500, 524, 520], tall: [-250, -500, 500, 540] },
    { say: "Cool water is heavier, so it keeps sinking under the hot water and pushing it up. The hot water carries its heat to the top.", at: "r", set: { trip: 0.235 }, frame: [-70, -330, 330, 330], tall: [-120, -330, 250, 400] },
  ],
  play: { say: "Carry the flame around the pot. Make the water turn the other way, then find the place where it stops turning.", at: "l", set: { u: 1.9, ring: 0 }, frame: [-268, -470, 738, 670], tall: [-262, -450, 640, 660], low: { frame: [-268, -470, 738, 725] } },
  handles: [{ key: "u", min: -3, max: 8, label: "Where the flame is, from under the left side to above the water", from: 7, at: (s, env) => gripAt(s.u, env.tall ? 52 : 138),
    value: (s) => { const a = Math.abs(s.u), side = s.u < 0 ? "left" : "right"; return a < 0.5 ? "The flame is under the middle. The water rises there and turns in two loops" : a < 3.5 ? `The flame is under the ${side} side. The water rises on the ${side} and sinks on the other side` : a < 5.7 ? `The flame is beside the pot. Hot water climbs the ${side} wall` : "The flame is above the water. The top is hot, the bottom is cold and nothing turns"; } }],
  thumb: 0, strip: [2, 3, 4, 5],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, w = water(s.time, s.u), wide = Math.max(env.view[2] - env.view[0], 0.62 * (env.view[3] - env.view[1]));
    g.flood(look.ground);
    legs(g, look, true); vessel(g, look, { shape: POT, part: "shadow" });
    if (s.small > 0) g.rect(env.view[0], 0, env.view[2] - env.view[0], Math.max(0, env.view[3]), { fill: look.ground, alpha: s.small }); // open ground for the words
    legs(g, look); vessel(g, look, { shape: POT, part: "back" });
    // the water: its surface, then bands of heat
    const warmth = (v) => ramp([look.water, look.water, look.water, mix(look.water, look.white, 0.3), mix(look.water, look.white, 0.72), mix(look.white, look.heat, 0.1), mix(look.white, look.heat, 0.3), mix(look.white, look.heat, 0.55), mix(look.white, look.heat, 0.82), look.heat, shade(look.heat, -0.16)], v);
    const lid = range(33, (i) => [lerp(-HALF, HALF, i / 32), heatAt(w, lerp(-HALF, HALF, i / 32), TOP + 2)]);
    g.ellipse([0, TOP], 222, 22, { fill: g.linear([-HALF, 0], [HALF, 0], lid.map(([, v], i) => [i / 32, mix(warmth(v), look.white, 0.32)])), stroke: shade(look.water, -0.45), width: 1 });
    const pool = [[-225, TOP], [225, TOP], [221, -34], [214, -14], [196, -5], [-196, -5], [-214, -14], [-221, -34]];
    g.with({ clip: pool }, () => {
      g.poly(pool, { fill: warmth(0) }); bands(g, w.T, env.view, (v) => warmth(v), look);
      const far = 75 * s.small ** 2; if (wide < 150 + far) crowd(g, look, s, w, t, 1 - smooth(part(wide, 100 + far, 150 + far)), env);
      streaks(g, look, w, t, (1 - s.small) * 0.95, env.view, 1 - smooth(part(env.view[2] - env.view[0], 300, 380)));
    });
    g.line([[-224, TOP], [224, TOP]], { stroke: look.white, width: 1.6, alpha: 0.9 });
    if (s.ring > 0.01) {
      const c = ride(s.trip), r = SPOON * swell(heatAt(w, ...c)), pen = Math.max(1.1, Math.min(3.4, 11 * g.px));
      g.with({ alpha: s.ring }, () => g.circle(c, r, { stroke: look.edge, thick: pen + 2 * g.px }).circle(c, r, { stroke: look.yolk, thick: pen }));
    }
    const bottom = Math.abs(s.u) <= 3.5 ? 1 - smooth(part(Math.abs(s.u), 3, 3.5)) : 0;
    vessel(g, look, { shape: POT, part: "front", warmth: bottom * smooth(part(s.time, 0, 3)) });
    if (s.haze > 0.01) steam(g, look, { at: [0, TOP - 14], w: 330, h: 190, n: 5, t, alpha: s.haze * 0.75 });
    torch(g, look, torchAt(s.u), t);
  },
  notes: {
    answer: "The flame heats the water at the bottom of the pot. Hot water swells a little, so it is lighter than the cool water around it. The cool water sinks underneath and pushes it up. At the top it cools, grows heavier and sinks again. This turning, called convection, carries heat through the whole pot.",
    meet: [
      ["Miso soup", "Leave a bowl to stand and the cloudy miso gathers into slowly moving patches. Soup cooled at the surface is sinking between patches of warm soup coming up."],
      ["A fan oven", "The fan blows hot air past the food instead of waiting for it to rise. That is why recipes ask for about 15 to 20 °C (25 to 35 °F) less."],
      ["The seaside", "On a sunny day the land warms the air above it. That air rises, and cool air from over the water slides in underneath. That is the breeze on the beach."],
      ["Under your feet", "The rock deep inside the Earth is solid, yet hot enough to creep. It turns over as slowly as fingernails grow, and carries the continents along."],
    ],
    number: ["40 g", "How much lighter a liter of water is at 100 °C than at 20 °C. That small difference turns the whole pot."],
    wrong: ["Heat rises.", "Warm water and warm air rise, because something cooler and heavier pushes them up. Heat itself moves toward anything colder, in any direction. It runs sideways along a pan handle and down through a steak."],
    about: { name: "Convection", wiki: "https://en.wikipedia.org/wiki/Convection" }, see: ["cooking/conduction", "water/buoyancy", "weather/sea-breeze", "flight/thermal"],
  },
};

/** Bands of equal heat, printed one over the next, each with a fine line at its edge. */
function bands(g, T, [vx0, vy0, vx1, vy1], color, look) {
  const x0 = Math.max(-HALF, vx0), x1 = Math.min(HALF, vx1), y0 = Math.min(FOOT, vy1), y1 = Math.max(TOP, vy0); if (x1 <= x0 || y0 <= y1) return;
  const cell = Math.max((x1 - x0) / 120, (y0 - y1) / 90), nx = Math.ceil((x1 - x0) / cell), ny = Math.ceil((y0 - y1) / cell), X = (i) => x0 + ((x1 - x0) * i) / nx, Y = (j) => y0 - ((y0 - y1) * j) / ny, V = new Float32Array((nx + 1) * (ny + 1));
  const rows = range(NY, (j) => range(nx + 1, (i) => { const a = ((X(i) / HALF + 1) / 2) * (NX - 1), k = clamp(Math.floor(a), 0, NX - 2), at = (m) => T[j * NX + clamp(m, 0, NX - 1)]; return soft(at(k - 1), at(k), at(k + 1), at(k + 2), a - k); }));
  for (let j = 0; j <= ny; j++) { const b = ((FOOT - Y(j)) / H) * (NY - 1), k = clamp(Math.floor(b), 0, NY - 2), at = (m) => rows[clamp(m, 0, NY - 1)], [p, q, r, s] = [at(k - 1), at(k), at(k + 1), at(k + 2)]; for (let i = 0; i <= nx; i++) V[j * (nx + 1) + i] = soft(p[i], q[i], r[i], s[i], b - k); }
  T = V;
  for (let n = 0; n < 11; n++) {
    const lv = 0.24 + n * 0.06, fill = [], edge = [];
    for (let j = 0; j < ny; j++) {
      let run = -1; const shut = (i) => { if (run >= 0) fill.push([[X(run), Y(j)], [X(i), Y(j)], [X(i), Y(j + 1)], [X(run), Y(j + 1)]]); run = -1; };
      for (let i = 0; i < nx; i++) {
        const q = j * (nx + 1) + i, a = T[q], b = T[q + 1], c = T[q + nx + 2], d = T[q + nx + 1], k = (a > lv) + (b > lv) + (c > lv) + (d > lv);
        if (k === 4) { if (run < 0) run = i; continue; }
        shut(i); if (!k) continue;
        const P = [[X(i), Y(j), a], [X(i + 1), Y(j), b], [X(i + 1), Y(j + 1), c], [X(i), Y(j + 1), d]], poly = [], cut = [];
        for (let e = 0; e < 4; e++) { const p = P[e], r = P[(e + 1) % 4]; if (p[2] > lv) poly.push([p[0], p[1]]); if (p[2] > lv !== r[2] > lv) { const m = (lv - p[2]) / (r[2] - p[2]), z = [p[0] + (r[0] - p[0]) * m, p[1] + (r[1] - p[1]) * m]; poly.push(z); cut.push(z); } }
        fill.push(poly); if (cut.length === 2) edge.push(cut);
      }
      shut(nx);
    }
    if (!fill.length) continue;
    const c = color(lv + 0.05); g.poly(fill, { fill: c }); if (edge.length) g.line(edge, { stroke: shade(c, -0.22), width: 0.9, alpha: 0.6 });
  }
}
/** Pale streaks, each carried along the flow for a few seconds. A long streak is fast water, a dot is still water. */
function streaks(g, look, w, t, a, [, vy0, , vy1], quiet) {
  if (a <= 0.01) return; const LIFE = 3.4, STEP = 0.1;
  for (let i = 0; i < 74; i++) {
    const c = t / LIFE + hash(i, 11), age = (c - Math.floor(c)) * LIFE, n = Math.floor(c) % 7; let p = [HALF * 0.95 * spread(i * 7 + n, 12), lerp(TOP + 8, FOOT - 8, hash(i * 7 + n, 13))];
    const track = [p]; for (let d = 0; d < age - 1e-6; ) { const h = Math.min(STEP, age - d), v = flow(w, ...p), q = flow(w, p[0] + (v[0] * h) / 2, p[1] + (v[1] * h) / 2); p = [clamp(p[0] + q[0] * h, -HALF + 3, HALF - 3), clamp(p[1] + q[1] * h, TOP + 3, FOOT - 3)]; track.push(p); d += h; }
    const tail = track.slice(-7), m = tail.length - 1, hush = 1 - quiet * (1 - smooth(part((p[1] - vy0) / (vy1 - vy0), 0.24, 0.34))), f = a * hush * smooth(part(age, 0, 0.7)) * smooth(part(LIFE - age, 0, 0.7)); if (f < 0.01) continue; // no streaks behind the words
    const long = Math.hypot(p[0] - tail[0][0], p[1] - tail[0][1]); if (long < 2) { g.circle(p, 1.3, { fill: look.white, alpha: f }); continue; }
    const edge = (e) => tail.map((q, k) => { const u = tail[Math.max(0, k - 1)], z = tail[Math.min(m, k + 1)], d = Math.hypot(z[0] - u[0], z[1] - u[1]) || 1; return [q[0] - (e * 1.3 * (k / m) * (z[1] - u[1])) / d, q[1] + (e * 1.3 * (k / m) * (z[0] - u[0])) / d]; }), dir = Math.atan2(p[1] - tail[m - 1][1], p[0] - tail[m - 1][0]);
    g.poly([...edge(-1), ...range(7, (k) => polar(1.3, dir - Math.PI / 2 + (k / 6) * Math.PI, p)), ...edge(1).reverse()], { fill: g.linear(tail[0], p, [[0, alpha(look.white, 0)], [1, look.white]]), alpha: f });
  }
}
/** Water molecules. The ones in the spoonful push outward as they warm, and the rest make room for exactly that much. */
function crowd(g, look, s, w, t, a, env) {
  if (a <= 0.01) return; const c = ride(s.trip), k = swell(heatAt(w, ...c)), grow = (k * k - 1) * SPOON * SPOON, [x0, y0, x1, y1] = env.view;
  for (const { p, a: turnBy, n } of CROWD) {
    const dx = p[0] - 0.5, dy = p[1] - c[1], r = Math.hypot(dx, dy) || 1e-6, far = r < SPOON ? r * k : Math.sqrt(r * r + grow * Math.exp(-((r / 60) ** 2))), at = [c[0] + (dx / r) * far, c[1] + (dy / r) * far];
    if (at[0] < x0 - 4 || at[0] > x1 + 4 || at[1] < y0 - 4 || at[1] > y1 + 4) continue;
    const v = heatAt(w, ...at) ** 2, shake = 0.12 + 1.05 * v, q = [at[0] + shake * Math.sin(t * (7 + 3 * hash(n, 5)) + n * 2.1), at[1] + shake * Math.cos(t * (6 + 3 * hash(n, 6)) + n * 1.3)], aim = turnBy + 0.5 * Math.sin(t * 2.2 + n) * (0.3 + v);
    g.with({ alpha: a }, () => {
      for (const e of [-0.912, 0.912]) g.circle(polar(1.55, aim + e, q), 0.86, { fill: look.white, stroke: look.edge, width: 1.1 });
      g.circle(q, 1.5, { fill: g.radial(q, 1.5, [[0, mix(look.flame, look.white, 0.62)], [0.6, mix(look.flame, look.white, 0.2)], [1, shade(look.flame, -0.2)]], [q[0] - 0.5, q[1] - 0.6]), stroke: look.edge, width: 1.2 });
    });
  }
}
/** An open iron stand, so the flame can go anywhere under the pot. */
function legs(g, look, shadow) {
  const leg = (e) => [[e * 150, 0], [e * 262, 0], [e * 266, 12], [e * 284, 420], [e * 268, 420], [e * 249, 13], [e * 156, 12]];
  if (shadow) return cast(g, look, [leg(1), leg(-1)]);
  for (const e of [-1, 1]) { g.poly(leg(e), { fill: g.linear([e * 267 - 12, 0], [e * 267 + 14, 0], roundStops(look.iron)), stroke: look.edge, width: 1.3 }); g.rect(e > 0 ? 148 : -262, 0, 114, 12, { r: 4, fill: g.linear([0, 0], [0, 12], [[0, shade(look.iron, 0.34)], [0.4, look.iron], [1, shade(look.iron, -0.35)]]), stroke: look.edge, width: 1.3 }); }
}
/** A cook's gas torch. at: its mouth. It points up at rot 0. */
function torch(g, look, { at, rot }, t) {
  const c = Math.cos(rot), n = Math.sin(rot), out = (p) => [at[0] + p[0] * c - p[1] * n, at[1] + p[0] * n + p[1] * c], lit = [(-0.8 * c - 0.6 * n) * 37, 0], from = lit[0] <= 0 ? -1 : 1; // the light stays at the upper left as the torch turns
  const barrel = (r, col) => g.linear([from * r, 0], [-from * r, 0], roundStops(col));
  cast(g, look, [[...CAN, [13, 60], [18, 60], [18, 46], [11, 46], [9, 0], [-9, 0], [-11, 46], [-18, 46], [-18, 60], [-13, 60]].map(out)], { by: [14, 18] });
  g.with({ at, rot }, () => {
    for (const [i, [x, h, k]] of [[-6, 44, 13], [6, 44, 13], [0, 66, 19]].entries()) { const flick = h * (0.94 + 0.08 * Math.sin(t * 11 + i * 2.2) * Math.sin(t * 7.3 + i)); g.poly(flameShape([x, 3], flick, k, x * 1.3 + 1.6 * Math.sin(t * 5 + i)), { fill: g.linear([0, 0], [0, -h], [[0, look.flame], [0.6, mix(look.flame, look.water, 0.45)], [1, mix(look.water, look.white, 0.35)]]), stroke: look.flame, width: 1, alpha: 0.95 }); }
    g.poly(flameShape([0, 3], 32, 9, 0), { fill: mix(look.water, look.white, 0.78) });
    g.poly(CAN, { fill: barrel(37, mix(look.flame, look.edge, 0.12)), stroke: look.edge, width: 1.4 });
    g.rect(-37, 146, 74, 66, { fill: barrel(37, look.white), stroke: look.edge, width: 1 }); g.poly(flameShape([0, 205], 48, 26, 0), { fill: look.flame, stroke: look.edge, width: 0.9 }).poly(flameShape([0, 205], 24, 13, 0), { fill: look.white });
    g.rect(-13, 58, 26, 28, { r: 2, fill: barrel(13, look.iron), stroke: look.edge, width: 1.2 }); g.rect(-19, 44, 38, 16, { r: 3, fill: barrel(19, look.butter), stroke: look.edge, width: 1.2 });
    g.line(range(9, (i) => [[-15.5 + i * 3.9, 46.5], [-15.5 + i * 3.9, 57.5]]), { stroke: shade(look.butter, -0.45), width: 0.9 });
    g.poly([[-9, 0], [9, 0], [11, 44], [-11, 44]], { fill: barrel(11, look.butter), stroke: look.edge, width: 1.2 }); g.rect(-1.8, 21, 3.6, 13, { r: 1.8, fill: look.edge });
    g.line([[-9.6, 6], [9.6, 6]], { stroke: shade(look.butter, -0.4), width: 0.9 });
  });
}
