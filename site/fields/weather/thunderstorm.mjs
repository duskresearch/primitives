// A storm from its first warm breath to its last rain. 100 units are 1 km up. Ground air is 30 C with a dew point of 20 C, on a day when
// the air outside cools 7.2 degrees a km up to 11 km and no further. Cloud base, the height where a parcel floats by itself and the flat top all follow from that.
import { add, along, clamp, hash, lerp, perp, phase, range, smooth, solve, spread, through, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { KM, R0, bolt, cloud, cloudBase, cold, drop, house, ice, land, lift, middle, onLand, parcel, person, rain, sock, string, swell, tag, tower, tree, warm, wind, heat } from "./parts.mjs";

const T0 = 30, DEW = 20, BASE = cloudBase(T0, DEW), outside = (km) => T0 - 7.2 * Math.min(km, 11), inside = (km) => lift(clamp(km, 0, 14), T0, DEW), TOP = solve((k) => inside(k).T - outside(k), 9, 13.5);
const B = -BASE * KM, H = (TOP - BASE) * KM, STORM = { at: [0, B], w: 620, h: H, anvil: 700, seed: 3 };
const hill = (x) => 7 * Math.sin(x * 0.0105 + 0.4) + 4 * Math.sin(x * 0.026 + 1), on = (x, z) => onLand(x, z, { hill });
/** Where the parcel is, sideways, at each height. drift carries it out along the flat top. */
const X = (km) => 92 + 118 * Math.exp(-km / 1.1) + 16 * Math.sin(km * 0.7);
const spot = (km, drift = 0) => [X(km) + 640 * drift, -km * KM + 30 * drift - 14 * Math.exp(-km * 4) - (km < 0.6 ? hill(X(km)) * (1 - km / 0.6) : 0)];
// the two currents: warm air in along the ground from the right, up, and out at the top. Cold air down with the rain.
const UP = through([[1500, -34], [900, -38], [520, -44], [300, -74], [168, -190], [112, -420], [96, -700], [112, -940], [230, -1100], [480, -1146], [860, -1142]], 44), DOWN = through([[-52, -700], [-84, -520], [-104, -320], [-108, -140], [-106, -10]], 14);
const wideUp = (u) => lerp(46, 128, phase(u, 0.28, 0.6)) * lerp(1, 0.5, phase(u, 0.72, 0.9)), upTo = (km) => { for (let i = 40; i <= 100; i++) if (-along(UP, i / 100).p[1] >= km * KM) return i / 100; return 1; };
function outline(P, W, a, b, n = 190, ca = 0.07, cb = 0.05) {
  const L = range(n + 1, (i) => { const u = lerp(a, b, i / n), q = along(P, u), e = Math.sqrt(clamp((b - u) / cb)) * (a > 0 ? Math.sqrt(clamp((u - a) / ca)) : 1); return [q.p, perp(q.dir), (W(u) / 2) * e]; });
  return [...L.map(([p, m, w]) => add(p, m, w)), ...L.reverse().map(([p, m, w]) => add(p, m, -w))];
}
const ribbon = (g, P, W, a, b, o, far = 0, ca = 0.07, cb = 0.05) => { if (b - a <= 0.01) return null; const S = outline(P, W, a, b, g.px < 0.7 ? 420 : 220, ca, cb); const Q = far ? lifted(S, far) : S; g.poly(Q, o); return Q; };
/** The hole cut in the front of the cloud, unzipped from the bottom up. */
const hole = (open, k, mid, e = 0) => { const W = (v) => lerp(286, 232, phase(v, 0, 0.55)) * lerp(1, 0.44, phase(v, 0.5, 1)), n = clamp(Math.ceil((open / 0.45) * 150), 2, 150), side = (s) => range(n + 1, (i) => { const v = i / 150, z = phase(open, v * 0.45, v * 0.45 + 0.55), lump = 13 * Math.abs(Math.sin(v * 27 + s)) ** 0.7 + 5 * wobble(v * 21 + s * 9, 5); return [mid + s * k * Math.max(0, W(v) * Math.sqrt(clamp((1 - v) / 0.1)) + e + lump) * z, B - v * k * H * 0.92 - e * k * v]; }); return [...side(-1), ...side(1).reverse()]; };
/** Cold air on the ground, running out both ways from under the rain. far: how far its nose has gone. */
const POOL = -106, deep = (x, far) => { const q = far - Math.abs(x - POOL); if (q <= 0) return 0; const R = Math.min(far, 52); return 80 * phase(far, 0, 360) * Math.sqrt(Math.max(0, 1 - (1 - Math.min(q, R) / R) ** 2)) * (0.7 + 0.24 * Math.exp(-(((q - 70) / 56) ** 2)) * phase(far, 200, 420)); };
const pool = (far) => range(161, (i) => { const x = POOL + Math.sin(((i - 80) / 80) * (Math.PI / 2)) * far; return [x, -hill(x) - 5 - deep(x, far)]; });
/** The warm air near the ground, lifted wherever cold air has slid in beneath it. */
const lifted = (S, far) => { const n = S.length, h = n / 2, top = (i) => S[i][1] < S[n - 1 - i][1]; return S.map(([x, y], i) => { if (y < -330 || !(i < h ? top(i) : S[i][1] < S[n - 1 - i][1])) return [x, y]; const q = far - Math.abs(x - POOL), b = 80 * phase(far, 0, 360) * phase(q, -45, 75) * (0.7 + 0.24 * Math.exp(-(((q - 70) / 56) ** 2)) * phase(far, 200, 420)) + hill(x) + 34, d = (b + y) / 9; return [x, d < -7 ? y : y - 9 * Math.log(1 + Math.exp(Math.min(d, 60)))]; }); };
/** What is left of a cloud that dries up from below: a ragged underside of the same round lobes. */
function ragged(g, look, { mid, k, y, v, big }) {
  const white = shade(look.cloud, 0.45), blue = mix(look.ground, look.storm, 0.42), dusk = mix(look.storm, look.ground, 0.1), S = 0.8 * clamp(1 - v / 0.62) ** 1.7, tone = (a) => mix(mix(white, blue, a), dusk, S), rim = mix(look.edge, look.storm, 0.12), w = (lerp(286, 232, phase(v, 0, 0.55)) * lerp(1, 0.44, phase(v, 0.5, 1)) + 30) * k, n = 12, puffs = [];
  for (const i of [0, 11, 3, 8, 5, 1, 10, 6, 2, 9, 4, 7]) {
    const r = lerp(28, 66, i % 11 ? hash(i, 131) ** 1.2 : 0.62) * big * Math.max(0.5, k), x = mid + lerp(-w, w, i / (n - 1)) + 9 * spread(i, 122), c = y - r * 0.22 + 20 * spread(i, 126) * big, all = [[x, c, r], ...range(8, (j) => { const a = -0.35 + (j / 7) * (Math.PI + 0.7); return [x + Math.cos(a) * r * 0.86, c + Math.sin(a) * r * 0.84, r * (0.24 + 0.2 * hash(i * 13 + j, 124))]; })]; if (r < 1) continue;
    puffs.push([x, c, r, all]);
  }
  for (const [, , , all] of puffs) for (const [a, b, q] of all) g.circle([a, b], q + 1.4 * g.px, { fill: rim });
  for (const [x, c, r, all] of puffs) {
    for (const [a, b, q] of all) g.circle([a, b], q + 0.75 * g.px, { fill: mix(tone(0.62), rim, 0.42) }); const paint = g.radial([x, c], r * 1.7, [[0, tone(0.04)], [0.4, tone(0.16)], [0.75, tone(0.42)], [1, tone(0.62)]], [x - r * 0.5, c - r * 0.7]); for (const [a, b, q] of all) g.circle([a, b], q, { fill: paint });
  }
}

/** A parcel let go at a height: warmer than the air around it, it floats up. Colder, it sinks. */
const flights = new Map(), flight = (h0) => { const k = h0.toFixed(2); if (!flights.has(k)) { if (flights.size > 60) flights.clear(); let km = h0, v = 0; const A = [km]; for (let i = 1; i < 1300; i++) { v += (0.62 * (inside(km).T - outside(km)) - 1.25 * v) * 0.01; km += v * 0.01; if (km < 0.5) { km = 0.5; v = 0; } A.push(km); } A.top = A.findIndex((q) => q > TOP - 0.5) * 0.01; flights.set(k, A); } return flights.get(k); };
/** How big the cloud is, as a share of the full tower, when its top is a little above the parcel. */
const grown = (km) => clamp((km - BASE) / (TOP - BASE) + 0.09 * phase(km, BASE, BASE + 0.5));
/** Every number of the storm. On the last screen, after the button, they come from the flight of the parcel. */
function now(s, env) {
  const T = env?.since?.go ?? Infinity; if (!env?.hands && T === Infinity) return s;
  const own = T < Infinity ? 1 : phase(s.mine, 0.5, 1), still = { ...s, rise: lerp(s.rise, grown(s.km), own), spread: lerp(s.spread, phase(s.km, 10.6, TOP), own), out: lerp(s.out, 0, own) };
  if (T === Infinity) return still;
  const F = flight(s.km), km = F[Math.min(F.length - 1, Math.floor(T * 100))], q = { ...still, km }; let high = 0; for (let i = 0; i <= Math.min(F.length - 1, T * 100); i += 5) high = Math.max(high, F[i]);
  if (F.top < 0) return { ...q, rise: grown(high) * (1 - phase(T, 0.4, 2.4)) };
  const t = T - F.top; return { ...q, rise: Math.max(grown(high), 1 * phase(t, 0, 0.5)), spread: phase(t, -0.3, 1.4), out: 0.62 * phase(t, 0.1, 2.6), down: phase(t, 0.7, 2.3), pool: phase(t, 2, 4.6), cut: phase(t, 2.7, 4.9), thin: phase(t, 4, 6.4), open: 1 - phase(t, 5, 6.3), gone: phase(t, 5.6, 8.2) };
}
const WIDE = { frame: [-600, -1340, 1500, 1400], tall: [-390, -1340, 960, 1400], tallRoom: [0, 0.07, 1, 0.8] };

export default {
  ask: "Why does a thunderstorm end on its own, often within the hour?",
  live: true, still: 2.2,
  opening: { km: 0.12, size: 0.042, rise: 0, spread: 0, out: 0, open: 0, feed: 0, down: 0, pool: 0, cut: 0, thin: 0, gone: 0, twin: 0, warmth: 0, mine: 0, full: 0, dry: 0 },
  ...WIDE,
  title: { set: { km: 7.4, size: 0.05, rise: 1, spread: 1, open: 1, feed: 1, full: 1, down: 1, pool: 0.12 }, at: "l", frame: [-560, -1225, 1420, 1275], room: [0.47, 0.08, 1.16, 1.02], tall: [-400, -1230, 840, 1290] },
  beats: [
    { say: "On a hot, damp day the ground warms the air above it. One parcel of it, marked here by a red skin, gets a push from a hill or a breeze and starts to rise.", set: { km: 0.32, size: 0.15, warmth: 1 }, frame: [92, -186, 300, 200], tall: [96, -246, 200, 236], at: "r" },
    { say: "It cools as it climbs. Soon its hidden water shows as drops, and a cloud begins. Each drop that forms gives a little heat back.", set: { km: 1.52, size: 0.24, rise: 0.17 }, frame: [2, -272, 230, 186], tall: [20, -276, 176, 216], at: "l" },
    { say: "So the parcel stays warmer than the air outside at the same height. Warm air floats, and it goes up like a cork in water. The cloud goes up with it.", set: { km: 6, size: 0.1, rise: 0.54, twin: 1 }, frame: [-250, -860, 760, 560], tall: [-90, -850, 620, 660], at: "r" },
    { say: "At 11 kilometers (7 miles) the air outside stops getting colder. A little higher, the parcel is no warmer than its surroundings. It stops rising and spreads out flat.", set: { km: TOP, size: 0.085, rise: 1, spread: 1, out: 0.36, twin: 1 }, frame: [-470, -1330, 1780, 640], tall: [-70, -1360, 1290, 1190], at: "tl", room: [0.02, 0.27, 0.99, 1.12] },
    { say: "Cut the storm open. Drops and ice in it have grown too heavy to float. They fall beside the warm air going up, and drag air down with them.", set: { km: TOP, out: 0.62, rise: 1, spread: 1, open: 1, feed: 1, down: 1, pool: 0.1 }, ...WIDE, at: "l", room: [0.27, 0.08, 1.04, 1.02] },
    { say: "Some of the rain evaporates on the way down. That chills the air, the way drying sweat chills your skin, and cold air is heavy.", set: { km: TOP, out: 0.62, rise: 1, spread: 1, open: 1, feed: 1, down: 1, pool: 0.24, dry: 1 }, frame: [-350, -500, 480, 520], tall: [-250, -520, 310, 540], at: "l" },
    { say: "The cold air hits the ground and runs out from under the storm. You feel it as a sudden cool gust, a few minutes before the rain.", set: { km: TOP, out: 0.62, rise: 1, spread: 1, open: 1, feed: 1, down: 1, pool: 0.69, cut: 0.12 }, frame: [368, -150, 282, 176], tall: [418, -196, 150, 196], at: "tr" },
    { say: "It slides beneath the warm air and lifts it off the ground. With nothing warm coming in, no new drops form and the rain runs out.", set: { km: TOP, out: 0.62, rise: 1, spread: 1, open: 1, feed: 1, down: 1, pool: 1, cut: 0.6, thin: 0.6 }, frame: [-800, -1340, 1500, 1400], tall: [-390, -1340, 960, 1400], at: "r", room: [-0.04, 0.08, 0.76, 1.02] },
    { say: "A storm’s own rain cuts off the warm air that feeds it.", size: "l", set: { km: TOP, out: 0.62, rise: 1, spread: 1, open: 0, feed: 1, down: 1, pool: 1, cut: 1, thin: 1, gone: 0.86 }, frame: [-560, -1340, 1500, 1400], tall: [-390, -1340, 960, 1400], at: "l", room: [0.27, 0.08, 1.04, 1.02] },
  ],
  play: { say: "Drag the parcel lower and let go. Too low, and it sinks back. Find the lowest height from which it still climbs by itself and makes a storm.", set: { mine: 1, km: 6.4, size: 0.055, open: 1, feed: 1, twin: 1, rise: grown(6.4), spread: 0, out: 0, down: 0, pool: 0, cut: 0, thin: 0, gone: 0 }, frame: [-600, -1425, 1500, 1575], tall: [-390, -1450, 960, 1590], low: { frame: [-600, -1860, 1500, 2020] }, tallRoom: [0, 0.07, 1, 0.8], at: "l", room: [0.27, 0.08, 1.04, 1.02] },
  handles: [{ key: "km", min: 0.7, max: 12, label: "Height of the parcel, in kilometers", from: 10, value: (s) => { const a = Math.round(inside(s.km).T), b = Math.round(outside(s.km)); return `${s.km.toFixed(1)} kilometers up. The parcel is at ${a} degrees and the air outside at ${b}, so it will ${flight(s.km).top < 0 ? "sink" : s.km > TOP - 0.5 ? "stay up there" : "float up"}`; }, at: (s, env) => { const q = now(s, env), v = env?.view; return middle(spot(q.km, q.out), v ? (v[3] - v[1]) * 0.055 : 60); } }],
  buttons: [{ name: "go", label: "Let go", from: 10, lasts: 12.5, says: (s) => (flight(s.km).top < 0 ? "The parcel sinks back to the ground and its little cloud is gone" : "The storm grew to 12 kilometers, rained, and cut off its own warm air. Only its flat top is left") }],
  thumb: 0, strip: [2, 3, 5, 8],
  draw(g, s0, env) {
    const { look, view, t, px } = env, s = now(s0, env), VH = (view[3] - view[1]) * (env.tall ? 0.72 : 1), hot = warm(look), ice0 = cold(look), wet = s.rise > 0.01;
    const under = B - 0.68 * phase(s.gone, 0, 0.95) * H * s.rise, below = [[view[0] - 50, under], [view[2] + 50, under], [view[2] + 50, 200], [view[0] - 50, 200]];
    // far fair-weather clouds, all with their floors at the same height as the storm's
    for (const [x, w, h, k] of [[-820, 170, 58, 5], [-520, 110, 36, 8], [830, 150, 52, 9], [1130, 200, 74, 4], [1430, 120, 40, 7]]) cloud(g, look, { at: [x, B], w, h, seed: k });
    // it grows as real ones do, keeping its shape, over the place where the parcel rises
    const k = s.rise, mid = lerp(X(Math.min(s.km, 3)), 0, phase(k, 0.1, 1)); const rest = s.gone > 0.005 ? { clip: [[view[0] - 60, view[1] - 60], [view[2] + 60, view[1] - 60], [view[2] + 60, under], [view[0] - 60, under]] } : {}; if (wet) g.with(rest, () => tower(g, look, { ...STORM, at: [mid, B], w: STORM.w * k, h: H * k, spread: s.spread * phase(k, 0.93, 1) }));

    const head = s.feed * lerp(upTo(Math.min(s.km, 11.3)), 1, Math.max(s.full, phase(s.km, 11.2, 11.8))), rainy = s.down > 0.01, rainEnd = lerp(-690, -14, s.down), strength = (1 - 0.6 * s.thin) * (1 - phase(s.gone, 0, 0.7)), nose = 40 + 900 * s.pool - 106, stub = s.cut > 0.1 ? solve((u) => along(UP, u).p[0] - nose - 30, 0, 0.5) : 0, tail = s.cut > 0.12 ? lerp(stub, 0.98, ((s.cut - 0.12) / 0.88) ** 1.7) : 0, gap = tail - stub, broken = tail > 0 && gap > 0.0005; // the cold air parts the warm at its own front edge
    const dried = 0.99 * phase(s.gone, 0, 0.75), wideDown = (u) => lerp(70, 210, phase(u, 0, 0.5)) * (1 - 0.25 * s.thin) * (1 - 0.45 * phase(dried, 0.3, 1)), shaft = rainy && s.down - dried > 0.02 ? outline(DOWN, wideDown, 0.004 + dried, s.down) : null;
    const far = 40 + 900 * s.pool, cool = s.pool > 0.02 && s.gone < 1, P = cool ? pool(far) : null, over = cool ? [[view[0] - 60, view[1] - 60], [view[0] - 60, 240], [P[0][0], 240], ...P, [P.at(-1)[0], 240], [view[2] + 60, 240], [view[2] + 60, view[1] - 60]] : null;
    const crest = along(DOWN, dried).p[1], full = 1 - phase(dried, 0, 0.2), last = 1 - phase(dried, 0.55, 0.95);
    const currents = () => {
      if (shaft) { g.poly(shaft, { fill: g.linear([0, crest], [0, 0], [[0, alpha(mix(ice0, look.ground, 0.35), 0.75 * full)], [0.5, alpha(mix(ice0, look.ground, 0.17), lerp(0.4, 0.82, full) * last)], [1, alpha(ice0, 0.88 * last)]]), stroke: full > 0.99 ? shade(ice0, -0.4) : g.linear([0, crest], [0, 0], [[0, alpha(shade(ice0, -0.4), full)], [0.6, alpha(shade(ice0, -0.4), last)]]), width: 1.1 }); for (const d of [-52, 0, 52]) wind(g, look, DOWN.map(([x, y]) => [x + d * phase(-y, 700, 300), y]), { t, n: 3, thick: 13, long: 0.16, speed: 0.22, color: mix(ice0, look.cloud, 0.55), alpha: 0.8 * phase(s.down, 0.6, 1) * strength, seed: d + 60 }); }
      g.with(over ? { clip: over } : {}, () => {
      if (broken) ribbon(g, UP, wideUp, 0, stub, { fill: alpha(hot, 0.9), stroke: shade(hot, -0.45), width: 1.1 }, cool ? far : 0, 0.07, Math.min(0.05, gap));
      if (head > tail) { const band = ribbon(g, UP, (u) => wideUp(u) * lerp(1, lerp(0.42, 1, phase(k, 0.1, 0.7)), phase(u, 0.24, 0.42)), broken ? tail : 0, head, { fill: g.linear([0, 0], [0, -1150], [[0, alpha(hot, 0.92)], [0.6, alpha(mix(hot, look.sun, 0.4), 0.88)], [1, alpha(mix(look.sun, look.cloud, 0.55), 0.8)]]), stroke: shade(hot, -0.45), width: 1.1 }, cool ? far : 0, broken ? Math.min(0.07, gap) : 0.07); if (band) g.with({ clip: band }, () => { for (const d of [-26, 0, 26]) wind(g, look, UP.slice(0, Math.max(80, Math.ceil(head * (UP.length - 1)))).map(([x, y]) => [x + d * phase(-y, 60, 260) * phase(1150 + y, 0, 260), y + (y > -80 ? d * 0.3 : 0)]), { t, n: 4, thick: 12, long: 0.1, speed: 0.13, color: mix(look.sun, look.cloud, 0.62), alpha: 0.9 * phase(head, 0.12, 0.4), seed: d + 30 }); }); }
      });
    };
    // where the hail and the ice crystals have pulled the charge apart it jumps between them, once every few seconds
    const u = (((t - 2.12) % 6.5) + 6.5) % 6.5, spark = (u < 0.08 ? u / 0.08 : Math.exp((0.08 - u) * 3.6)) * phase(s.down, 0.6, 1) * phase(s.open, 0.6, 1) * (1 - phase(s.cut, 0, 0.3));
    if (s.open > 0.01 && wet) {
      const skin = hole(s.open, k, mid, 14), room = hole(s.open, k, mid);
      g.with({ clip: [[view[0], view[1]], [view[2], view[1]], [view[2], under], [view[0], under]] }, () => {
        g.poly(skin, { fill: g.linear([-300, 0], [300, 0], [[0, mix(look.cloud, look.storm, 0.42)], [1, shade(look.cloud, 0.6)]]), stroke: look.edge, width: 1.4 });
        g.poly(room, { fill: g.linear([0, B], [0, B - H], [[0, mix(look.storm, look.night, 0.62)], [0.5, mix(look.storm, look.night, 0.2)], [1, mix(look.storm, look.ground, 0.35)]]), stroke: look.edge, width: 1.2 });
        g.with({ clip: room }, () => {
          for (let i = 0; i < 150; i++) g.circle([spread(i, 31) * 290, B - hash(i, 32) * H * 0.95], (1.4 + 2.2 * hash(i, 33)) * Math.max(1, px * 0.6), { fill: look.cloud, alpha: 0.32 });
          if (spark > 0.02) g.glow([10, -830], 330, look.cloud, 0.62 * spark);
          currents();
          if (spark > 0.02) bolt(g, look, { from: [-74, -640], to: [64, -1040], seed: 14, thick: 4.6, glow: 0.75, rough: 0.24, alpha: Math.min(1, spark * 1.35) });
          if (rainy) { if (shaft) g.with({ clip: shaft }, () => rain(g, look, { x0: -205, x1: 5, y0: -690, y1: Math.min(rainEnd, B + 4), t, slant: -0.04, n: 120, long: 0.05, thick: 1.5, alpha: 0.75 * strength })); for (let i = 0; i < 15; i++) { const v = (hash(i, 41) + t * (0.05 + 0.03 * hash(i, 42))) % 1, y = lerp(-840, -430, v); if (y < rainEnd) ice(g, look, { at: [-70 + spread(i, 43) * 62, y], r: 8 + 5 * hash(i, 44), kind: "pellet", alpha: clamp(Math.min(v, 1 - v) * 6) * phase(s.down, 0, 0.3) * strength }); } }
          const hold = phase(s.open, 0.5, 1) * (1 - s.cut); for (let i = 0; i < 12; i++) { const v = (hash(i, 51) + t * 0.035) % 1, y = lerp(-520, -1120, v); if (-y < s.rise * H - B - 90) ice(g, look, { at: [100 + spread(i, 52) * 92, y], r: 9 + 5 * hash(i, 53), rot: t * 0.3 * spread(i, 54) + i, alpha: hold * clamp(Math.min(v, 1 - v) * 6) }); }
        });
      });
    }
    if (s.gone > 0.005 && wet) ragged(g, look, { mid, k, y: under, v: (B - under) / H, big: phase(s.gone, 0, 0.16) });
    // the country, and everything that happens under the cloud
    land(g, look, { x0: -4000, x1: 5000, hill, cut: 460, patch: 46, seed: 2 });
    if (rainEnd > B || head > 0.02) g.with({ clip: below }, () => { currents(); if (rainEnd > B && shaft) g.with({ clip: shaft }, () => rain(g, look, { x0: -218, x1: 8, y0: B, y1: rainEnd, t, slant: -0.03, n: 90, long: 0.2, thick: 1.5, alpha: strength })); });
    const gust = phase(far, 520, 640);
    if (s.dry > 0) for (let i = 0; i < 26; i++) { const v = (hash(i, 111) + t * (0.055 + 0.02 * hash(i, 112))) % 1, y = lerp(-590, -14, v), x = -106 + 22 * clamp((-y - 140) / 380) + spread(i, 113) * lerp(58, 84, v), r = lerp(12.5, 2.6, v ** 0.8) * (0.7 + 0.55 * hash(i, 114)) * phase(s.dry, 0.35 * hash(i, 115), 0.65 + 0.35 * hash(i, 115)); if (r > 0.4) drop(g, look, { at: [x, y], r, flat: 0.5 * (1 - v), alpha: clamp(Math.min(v * 12, (1 - v) * 9)) }); }
    if (cool) { const a = 1 - 0.55 * s.gone, floor = [...P].reverse().map(([x]) => [x, -hill(x) - 3]), joint = shaft && s.down > 0.97 && s.gone < 0.02 ? 105 * (1 - 0.25 * s.thin) : 0; g.poly([...P, ...floor], { fill: g.radial([POOL, -20], far, [[0, alpha(ice0, 0.86 * a)], [0.35, alpha(ice0, 0.7 * a)], [1, alpha(ice0, 0.56 * a)]]) }); for (const side of joint ? [P.filter(([x]) => x < POOL - joint), P.filter(([x]) => x > POOL + joint)] : [P]) if (side.length > 1) g.line(side, { stroke: shade(ice0, -0.35), width: 1.5, join: "round" }); g.with({ clip: [...P, ...floor] }, () => { for (const d of [18, 38, 58]) for (const k of [1, -1]) wind(g, look, range(30, (i) => { const x = -106 + k * (i / 29) * far; return [x, -hill(x) - d - 7]; }), { t, n: 4, thick: 6, long: 0.13, speed: 0.17, color: mix(ice0, look.cloud, 0.7), alpha: 0.8 * a * phase(s.pool, 0.08, 0.3), seed: d + k }); }); }
    if (s.warmth > 0) heat(g, look, { x0: 60, x1: 460, y: (x) => -hill(x) - 13, h: 42, n: 14, t, alpha: s.warmth, thick: 2 });
    const breeze = lerp(-0.4 - 0.5 * phase(s.rise, 0.3, 1), 1, gust), bend = 0.09 * breeze + 0.02 * Math.sin(t * 2.3) * Math.abs(breeze);
    const at = spot(s.km, s.out), turn = 1.6 * phase(s.out, 0, 0.2) * phase(s.km, 6, 10), foot = 0.12 + 1.1 * phase(s.km, 1.6, 3), way = [[1700, -26 - hill(1700)], [1100, -24 - hill(1100)], ...range(15, (i) => { const x = 700 - i * 25; return [x, -22 - hill(x)]; })], c = spot(foot), d = spot(foot + 0.05), deepest = Math.max(0, -c[1] - 26), bow = [c[0] + ((c[0] - d[0]) * deepest) / (c[1] - d[1]), c[1] + deepest];
    string(g, look, [...way, ...range(20, (i) => bend3(way.at(-1), bow, c, (i + 1) / 20))], 3);
    if (px < 2.2) {
      for (const [x, z, h, kind, k] of [[-300, 0.8, 16, "round", 1], [22, 0.86, 17, "round", 2], [58, 0.9, 20, "poplar", 3], [262, 0.92, 21, "round", 4], [292, 0.84, 17, "round", 9], [384, 0.9, 24, "poplar", 5], [398, 0.86, 21, "poplar", 6], [560, 0.8, 18, "round", 7], [640, 0.9, 20, "round", 8]]) tree(g, look, { at: on(x, z), h: h * 1.25, kind, seed: k, lean: bend * (1 + 0.3 * hash(k, 3)) });
      house(g, look, { at: on(322, 0.62), w: 26, kind: "barn" }); house(g, look, { at: on(118, 0.75), w: 17 }); house(g, look, { at: on(590, 0.6), w: 20, kind: "church" });
      sock(g, look, { at: on(470, 0.5), h: 44, blow: clamp(Math.abs(breeze)), dir: breeze < 0 ? -1 : 1, t }); person(g, look, { at: on(436, 0.28), h: 25, flip: true, coat: look.sea, wind: -1.6 * gust * (0.9 + 0.1 * Math.sin(t * 5)) });
      if (gust > 0) for (let i = 0; i < 16; i++) { const u = (hash(i, 71) + t * 0.32) % 1, x = lerp(230, 540, u); if (x < -106 + far) g.ellipse([x, -hill(x) - 16 - 54 * hash(i, 72) - 7 * Math.sin(u * 14 + i)], 1.9, 0.9, { fill: mix(look.grass, look.soil, hash(i, 73)), stroke: look.edge, width: 0.8, alpha: gust * clamp(Math.min(u, 1 - u) * 7) }, t * 4 + i); }
    }
    // the parcel, and beside it the same amount of air from outside the cloud
    const q = inside(s.km), r = Math.max(R0 * swell(s.km, q.T, T0) * 0.9, VH * s.size), size = Math.max(VH * lerp(0.085, 0.074, s0.mine), r * 0.72);
    if (s.twin > 0.01 && (!env.since || !(env.since.go < Infinity))) {
      const x = at[0] + (env.tall ? lerp(1, 0.78, s0.mine) : 1) * lerp(330, lerp(env.tall ? 740 : 800, 400, s0.mine), phase(s.km, 7, 11.5)) + (1 - smooth(s.twin)) * VH, c = middle([x, at[1]], r);
      g.circle(c, r, { fill: alpha(ice0, 0.2) }); for (let i = 0; i < 60; i++) { const n = i * 2.39996 + 0.05 * t, d = r * 0.93 * Math.sqrt((i + 0.5) / 60); g.circle([c[0] + d * Math.cos(n), c[1] + d * Math.sin(n)], r * 0.024, { fill: ice0 }); }
      g.circle(c, r, { stroke: shade(ice0, -0.25), width: 1.8, dash: [6, 5] }); tag(g, look, { at: [x, c[1] + r], size, T: outside(s.km), swing: 0.03 * Math.sin(t + 2) }); g.label("outside air", [c[0], c[1] - r - 9 * px], { size: 14, italic: true, serif: true, color: look.ink });
    }
    const trail = [...range(41, (i) => spot(lerp(foot, s.km - turn, i / 40))), ...(turn > 0 ? range(24, (i) => bend3(spot(s.km - turn), spot(s.km), spot(s.km, s.out), (i + 1) / 24)) : [])];
    string(g, look, trail, 3); const lean = 0.06 * Math.sin(t * 0.8) - 0.1 * phase(s.km, 0, 0.6) * (1 - phase(s.km, 1, 2)) + 0.12 * s.out;
    parcel(g, look, { at, r, fog: phase(s.km, BASE * 0.96, BASE + 0.35), dust: phase(s.km, 0.7, BASE), lean, t }); tag(g, look, { at, size, T: q.T, swing: 0.04 * Math.sin(t * 1.1) - lean * 0.5 });
    if (s.km > BASE && VH < 300) for (const [x, y, k] of [[-64, -26, 5.6], [-78, -58, 3.6], [66, -78, 4.4], [84, -40, 6.2], [56, -10, 3.2], [-52, -92, 4]]) drop(g, look, { at: [at[0] + x, at[1] + y + 2 * Math.sin(t + x)], r: k * phase(s.km, BASE, 1.5), speck: true, alpha: phase(300 - VH, 0, 40) });
  },
  notes: {
    answer: "A thunderstorm lives on warm, damp air rising into it. As that air cools, its water turns to drops and ice. When these grow too heavy they fall, dragging air down with them, and rain evaporating into that air makes it cold. The cold air spreads along the ground, cuts off the warm supply, and the storm rains itself out.",
    meet: [
      ["The gust before the rain", "That sudden cool wind is air that was a few kilometers up some minutes earlier. The rain dragged it down, and drops evaporating into it kept it cold."],
      ["The flat top", "The top of a tall storm spreads out like a blacksmith's anvil, and is named after it. It is made of ice and can reach far ahead of the rain."],
      ["Storms that last", "When the wind high up is much stronger than the wind below, the storm leans over and its rain falls clear of the rising air. Then it can live for hours."],
      ["Airliners", "Pilots steer around storm clouds because air going up and air going down pass close beside each other inside."],
    ],
    number: ["12 km", "The height of this storm, about 7.5 miles. That is a little higher than airliners fly. In the tropics some reach 18 km (11 miles)."],
    wrong: ["A storm stops when its cloud runs out of water.", "It stops when its supply of warm air is cut off. While that air keeps coming, it brings new water with it."],
    about: { name: "Thunderstorm", wiki: "https://en.wikipedia.org/wiki/Thunderstorm" }, see: ["weather/lightning", "weather/front", "weather/cloud", "flight/ridge-lift"],
  },
};
/** A soft corner from a to c, pulled toward b. */
const bend3 = (a, b, c, u) => [0, 1].map((j) => (1 - u) ** 2 * a[j] + 2 * u * (1 - u) * b[j] + u * u * c[j]);
