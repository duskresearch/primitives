import { clamp, hash, lerp, phase, polar, range, smooth, spread, through, along, length } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { brass, cloud, cold, crowd, frontAt, house, land, lift, onLand, parcel, person, R0, rain, sock, string, tag, thermometer, tree, warm, wind } from "./parts.mjs";

// The country runs along y = 0. The tank and the weather map hang above it, off the page until the camera goes there.
const H = 170, LEN = 270, WARM = 26, COOL = 14, DEW = 18, HERE = 215; // depth and length of the cold air, the two temperatures (C), the damp, and where the parcel waits
const hill = (x) => 7 * Math.sin(x / 210 + 0.6) + 4 * Math.sin(x / 83), O = { hill, depth: 26 };
const TANK = [1900, 56], END = 1150, MX = 130, MAP = (tall) => [MX, tall ? -1400 : -960];
const tempAt = (nose, x) => lerp(WARM, COOL, smooth(clamp((nose - x) / 170)));
/** Where the parcel hangs: on the ground until the wedge gets under it. */
const rides = (nose) => Math.min(-hill(HERE) - 30, frontAt({ nose, h: H, len: LEN })(HERE) - 10 - 60 * smooth(clamp((nose - HERE) / 260))), climbed = (nose) => Math.max(0, -rides(nose) / 100 - 0.3);

export default {
  ask: "Why can a warm day turn cold and wet within an hour?",
  live: true, still: 1.1,
  opening: { nose: -1500, wet: 0, gate: 0, flow: 0, dark: 0 },
  frame: [-640, -470, 1280, 540], tall: [-300, -560, 600, 640],
  title: { set: { nose: 255, wet: 1 }, at: "tl", frame: [-570, -520, 960, 590], tall: [20, -588, 400, 646], room: [0, 0.1, 1, 1], tallRoom: [0, 0.27, 1, 1] },
  beats: [
    { say: "A warm, damp afternoon. The thermometer by the house says 26 °C (79 °F), and the wind sock hangs limp.", at: "tl", frame: [-84, -88, 210, 114], tall: [-22, -196, 145, 252], room: [0, 0.15, 1, 1], tallRoom: [0, 0.2, 1, 1] },
    { say: "Behind the hills, cold air is coming. Its specks are packed closer together than the ones in warm air, so it is heavier.", at: "tr", set: { nose: -210 }, frame: [-430, -190, 330, 225], tall: [-390, -322, 220, 378], tallRoom: [0, 0.2, 1, 1] },
    { say: "Try it in a fish tank. Cold water on one side, warm water on the other, and a gate to keep them apart.", at: "tl", set: { nose: -210 }, frame: [1575, -345, 650, 425], tall: [1735, -455, 330, 541], room: [0, 0.25, 1, 1], tallRoom: [0, 0.24, 1, 1] },
    { say: "Lift the gate, and the cold water slides in under the warm.", size: "l", at: "tl", set: { nose: -210, gate: 1, flow: 1 }, room: [0, 0.25, 1, 1], tallRoom: [0, 0.24, 1, 1] },
    { say: "Air does the same across a whole country. The cold air is heavier, so it drives in like a wedge, and the warm air has nowhere to go but up. (A real wedge is far flatter: about 100 km long for each km of height.)", at: "tl", set: { nose: 330 }, frame: [-330, -378, 900, 438], tall: [60, -478, 330, 535], room: [0, 0.22, 1, 1], tallRoom: [0, 0.25, 1, 1] },
    { say: "Rising cools the warm air, until the water hidden in it shows as drops. Cloud piles up all along the edge, and it rains.", at: "r", set: { nose: 330, wet: 1 }, frame: [70, -330, 350, 320], tall: [60, -548, 330, 604] },
    { say: "From above, that edge is a line that can run for 1,000 kilometers. It is called a front. Weather maps draw it with teeth that point the way the cold is going.", at: "l", set: { nose: 330, wet: 1 }, frame: [MX - 352, MAP(false)[1] - 255, 600, 500], tall: [MX - 312, MAP(true)[1] - 310, 560, 620] },
    { say: "When the front reaches the house, the thermometer drops to 14 °C (57 °F), the wind blows hard and rain pours. One push did all of it: heavy cold air sliding in under the warm.", at: "tl", flood: "night", set: { nose: 330, wet: 1, dark: 1 }, frame: [-84, -92, 210, 118], tall: [-22, -196, 145, 252], room: [0, 0.17, 1, 1], tallRoom: [0, 0.22, 1, 1] },
  ],
  play: { say: "Drag the front edge of the cold air across the country. Stop where the house is cold and the parcel is still warm.", at: "tl", set: { nose: 330, wet: 1, dark: 0 }, frame: [-430, -520, 960, 590], tall: [-140, -910, 540, 970], room: [0, 0.08, 1, 1], tallRoom: [0, 0.17, 1, 1] },
  handles: [{ key: "nose", min: -120, max: 400, label: "Position of the front edge of the cold air", from: 9, value: (s) => { const km = climbed(s.nose); return `The house is at ${Math.round(tempAt(s.nose, 60))} degrees, and the parcel ${km < 0.05 ? "still rests on the ground in warm air" : `has been lifted ${km.toFixed(1)} kilometers, to ${Math.round(lift(km, WARM, DEW).T)} degrees`}`; }, at: (s) => [s.nose, -hill(s.nose) - 9] }],
  draw(g, s, env) {
    const v = env.view, t = env.t ?? 0;
    g.flood(g.linear([0, -900], [0, 40], [[0, env.look.ground], [0.55, env.look.ground], [1, mix(env.look.ground, env.look.paper, 0.42)]]));
    if (v[3] > 10) bench(g, env.look);
    if (v[3] > -620 && v[0] < END + 60) country(g, env.look, s, env, t);
    if (v[2] > TANK[0] - 420) tank(g, env.look, s, env);
    if (v[1] < MAP(env.tall)[1] + 320 && v[0] < 700) map(g, env.look, env);
  },
  notes: {
    answer: "Cold air is packed tighter than warm air, so it is heavier. When a mass of cold air moves in, it slides along the ground and pushes the warm air up. Rising cools the warm air until its water turns to cloud and rain. The cold, the wind and the rain often arrive together, along one edge called a front.",
    meet: [
      ["A long wall of cloud", "From the ground, a cold front often looks like a dark shelf from one end of the sky to the other. The wind turns cool as it passes over, and the rain follows within minutes."],
      ["The day after a storm", "The deep blue sky behind a front is the cold air itself. It is dry and sinking, so cloud has little to form from."],
      ["An open fridge", "Cold air spills out along the floor and reaches your feet first, for the same reason."],
      ["Weather maps", "Cold fronts are drawn in blue with triangles. Warm fronts are red with half circles. Norwegian forecasters named them fronts around 1919, after the battle lines of World War I."],
    ],
    number: ["1 in 100", "How steep a cold front is. It rises about one kilometer for every hundred along the ground, and that is enough to build a thunderstorm."],
    wrong: ["It rains because cold and warm air crash into each other.", "The rain comes from the lifting. The cold air slides under the warm air and raises it, and rising air cools until its water comes out."],
    about: { name: "Cold front", wiki: "https://en.wikipedia.org/wiki/Cold_front" }, see: ["weather/cloud", "weather/thunderstorm", "water/buoyancy", "cooking/convection"],
  },
};

function country(g, look, s, env, t) {
  const v = env.view, { nose } = s, F = frontAt({ nose, h: H, len: LEN }), W = warm(look), far = clamp((env.px - 0.34) * 14), L = Math.max(-1400, v[0] - 60), Rt = Math.min(END + 18, v[2] + 60), here = clamp((1350 - (v[0] + v[2]) / 2) / 600), T = tempAt(nose, 60);
  // warm air: thin, golden, over everything the cold has not reached
  const top = range(61, (i) => { const x = lerp(L, Rt, i / 60); return [x, Math.min(F(x), -hill(x))]; });
  if (here > 0) g.with({ alpha: here }, () => {
  g.poly([[L, -430], [v[2] + 60, -430], [v[2] + 60, 16], [Rt, 16], ...[...top].reverse()], { fill: g.linear([0, -430], [0, 0], [[0, alpha(look.sun, 0)], [0.5, alpha(look.sun, 0.16)], [1, alpha(W, 0.4)]]) });
  // far hills
  for (const [a, k, y0] of [[1, 0.62, 44], [2, 0.42, 26]]) g.poly([[L, 10], ...range(71, (i) => { const x = lerp(L, Rt, i / 70); return [x, 10 - smooth(clamp((END - x) / 420)) * (36 + y0 * (0.55 + 0.45 * Math.sin(x / (150 / a) + a * 2)) - 5 * Math.sin(x / 37 + a))]; }), [Rt, 10]], { fill: mix(shade(look.grass, -0.2), look.ground, k), stroke: mix(look.edge, look.ground, k), width: 0.9 });
  });
  // the cloud grows out of the air the wedge has lifted
  const grown = s.wet * smooth(clamp((nose + 220) / 520)), high = env.tall ? 480 : 400, pour = s.wet * smooth(clamp((nose + 120) / 260)), base = -104;
  if (grown > 0.01) { const swell = [0.18 + 0.82 * grown ** 0.7, grown ** 0.85]; g.with({ at: [nose - 350, base], scale: swell }, () => cloud(g, look, { at: [0, 0], w: 420, h: 212, seed: 9, humps: 3, gloom: 0.8, dark: 0.1 })); g.with({ at: [nose - 130, base], scale: swell }, () => cloud(g, look, { at: [0, 0], w: 440, h: high, seed: 6, humps: 3, gloom: 1, dark: 0.12 })); }
  const K = 13, spot = (x, y) => clamp((y + 330) / 200) * 0.75 * clamp((END - x) / 380) * clamp(((y - v[1]) / (v[3] - v[1]) - 0.2) * 6);
  crowd(g, look, { x0: L - (L % K), x1: Rt, y0: -340, y1: 0, gap: K, r: clamp(env.px * 2, 0.62, 1.4), color: shade(W, -0.32), keep: (x, y) => (y < F(x) - 4 && y < -hill(x) - 24 ? spot(x, y) : 0), drift: [Math.sin(t * 0.4) * 3, Math.cos(t * 0.33) * 2], alpha: 0.75 * (1 - 0.6 * grown) * here });
  g.shadow([lerp(L, END, 0.5), 54], (END - L) * 0.52, 9, 0.5); land(g, look, { x0: -1500, x1: END, hill, depth: 26, cut: 52, patch: 52, seed: 5, dry: 0.35 });
  { const e = -hill(END); g.poly([[END, e], [END + 18.2, e - 26], [END + 18.2, 26], [END, 52]], { fill: g.linear([0, -30], [0, 52], [[0, shade(look.soil, -0.3)], [1, shade(look.soil, -0.45)]]), stroke: look.edge, width: 1.3 }); }
  const blow = smooth(clamp((nose - 20) / 120)), bend = 0.24 * blow, set = [];
  for (let i = -26; i < 23; i++) { const x = i * 48 + 26 * spread(i, 6), z = 0.35 + 0.6 * hash(i, 7); if (Math.abs(x) < 88 || Math.abs(x - HERE) < 34 || x < L || x > Rt) continue; set.push([z, () => tree(g, look, { at: onLand(x, z, O), h: 20 + 11 * hash(i, 8), kind: hash(i, 9) > 0.6 ? "poplar" : "round", seed: i + 40, lean: 0.2 * smooth(clamp((nose - x) / 120)) })]); }
  set.push([0.62, () => tree(g, look, { at: onLand(-52, 0.62, O), h: 46, kind: "round", seed: 3, lean: bend }) ], [0.9, () => tree(g, look, { at: onLand(-86, 0.9, O), h: 40, kind: "poplar", seed: 8, lean: bend })], [0.5, () => house(g, look, { at: onLand(-26, 0.5, O), w: 50 })], [0.52, () => sock(g, look, { at: onLand(76, 0.52, O), h: 58, blow: lerp(0.1, 1, blow), dir: 1, t })], [0.95, () => house(g, look, { at: onLand(-318, 0.9, O), w: 32, kind: "church" })], [0.94, () => house(g, look, { at: onLand(330, 0.8, O), w: 34, kind: "barn" })]);
  set.sort((a, b) => b[0] - a[0]).forEach((q) => q[1]());
  thermometer(g, look, { at: onLand(44, 0.2, O), h: 48, T, stake: 11, lo: 0, hi: 40, face: true }); person(g, look, { at: onLand(16, 0.12, O), h: 27, wind: blow });
  // the warm air slides up the slope
  const up = clamp((nose + 260) / 200) * far; if (up > 0) for (const [i, lift0] of [[0, 16], [1, 52], [2, 92]]) wind(g, look, range(30, (j) => { const x = nose + 120 - 17.5 * j; return [x, Math.min(-30, F(x)) - lift0 * (1 - 0.3 * (j / 29)) - 8]; }), { t: t + i * 2.1, n: 3, long: 0.2, speed: 0.1, thick: 5.5, seed: i, color: shade(W, 0.12), alpha: 0.85 * up });
  mass(g, look, { nose, t: t * 0.6, alpha: lerp(0.66, 1, far), few: s.dark });
  if (pour > 0) g.with({ clip: [[L, -700], [Rt, -700], ...range(41, (i) => { const x = lerp(Rt, L, i / 40); return [x, -hill(x)]; })] }, () => rain(g, look, { x0: nose - 570, x1: nose - 30, y0: base - 4, y1: 4, t, n: 480, slant: 0.16, alpha: 0.8 * pour, thick: 1.5, long: 0.06 }));
  const under = smooth(s.dark) * smooth(clamp((v[3] + 330) / 300)); if (under > 0.01) storm(g, look, under, T, t, v); // only below the cloud
  // the parcel waits in the warm air, and the wedge lifts it straight up
  const y = rides(nose), km = climbed(nose), a = lift(km, WARM, DEW), foot = [HERE, -hill(HERE) - 14], at = [HERE + 5 * Math.sin(t * 0.5), y + 14];
  string(g, look, [foot, [HERE, (foot[1] + at[1]) / 2], at], 3.4); g.circle(foot, 3, { fill: brass(look), stroke: look.edge, width: 1.1 });
  parcel(g, look, { at, r: R0 * (1 + 0.035 * km), fog: clamp((a.drops ?? 0) / 1.6), lean: 0.05 * Math.sin(t * 0.7), t }); tag(g, look, { at, size: 24, T: a.T, swing: 0.08 * Math.sin(t) });
}

/** The cold air: a wedge of crowded specks sliding right along the ground. Close up the specks stay small, and few 0-1 makes room for the rain. */
function mass(g, look, { nose, t, alpha: a, few }) {
  const F = frontAt({ nose, h: H, len: LEN }), low = (x) => -hill(x), f = (x) => Math.min(F(x), low(x)), v = g.env.view, L = Math.max(-1500, v[0] - 10), c = cold(look), gap = 8; if (L >= nose || a <= 0) return;
  const T = range(81, (i) => { const x = lerp(L, nose, 1 - (1 - i / 80) ** 1.7); return [x, f(x)]; });
  g.with({ alpha: a }, () => { g.poly([...T, ...[...T].reverse().map(([x]) => [x, low(x)])], { fill: g.linear([0, -H], [0, 0], [[0, alpha(c, 0.3)], [1, alpha(c, 0.62)]]) });
    crowd(g, look, { x0: L - (L % gap) - gap, x1: nose, y0: -H, y1: 0, gap, r: clamp(g.px * 2.4, 0.42, 1.2), color: shade(c, -0.35), keep: (x, y) => (y > f(x) + 4 && y < low(x) - 1.6 ? 0.95 : 0), drift: [(t * 9) % 1e5, 0], alpha: 0.75 * (1 - 0.55 * few) });
    g.line(T, { stroke: look.edge, thick: 2.6 * g.px + 0.8 }).line(T, { stroke: shade(c, 0.12), thick: 0.8 + g.px }); });
}
/** The front is over the house: the sky goes dark, the windows are lit, and rain comes down hard on the wind. */
function storm(g, look, k, T, t, v) {
  const n = look.night, at = onLand(-26, 0.5, O), w = 50, pale = mix(look.cloud, look.ground, 0.3);
  g.flood(g.linear([0, v[1]], [0, v[3]], [[0, alpha(n, 0.94 * k)], [0.24, alpha(n, 0.8 * k)], [0.5, alpha(n, 0.42 * k)], [0.8, alpha(n, 0.3 * k)], [1, alpha(n, 0.5 * k)]]));
  for (const x of [0.2, 0.84]) { const q = (a, b) => [at[0] + (0.4 + 0.62 * a) * w, at[1] + (-0.06 * x - 0.34 * b) * w]; g.poly([q(x - 0.07, 0.38), q(x + 0.07, 0.38), q(x + 0.07, 0.72), q(x - 0.07, 0.72)], { fill: shade(look.sun, 0.35), stroke: look.edge, width: 1.2, alpha: k }).glow(q(x, 0.55), 15, look.sun, 0.75 * k); }
  // rain kicks up from the ground, but not off the wall of the house
  const hop = []; for (let i = 0; i < 90; i++) { const q = mod01(t * 2.1 + hash(i, 41)), p = onLand(lerp(v[0], v[2], hash(i, 42 + Math.floor(t * 2.1 + hash(i, 41)))), hash(i, 43) * 0.9, O), r = 0.8 + 1.9 * q; if (p[0] > at[0] - 3 && p[0] < at[0] + 54 && p[1] < at[1] - 1) continue; for (const e of [-1, 0.25, 1]) hop.push([[p[0] + e * r * 0.5, p[1] - r * 0.7 * (1 - q)], [p[0] + e * r, p[1] - r * 1.25 * (1 - q * q) - 0.2]]); }
  g.line(hop, { stroke: pale, width: 1.2, alpha: 0.6 * k, cap: "round" });
  g.with({ alpha: 0.85 * k }, () => thermometer(g, look, { at: onLand(44, 0.2, O), h: 48, T, stake: 11, lo: 0, hi: 40, face: true }));
  g.with({ alpha: 0.6 * k }, () => sock(g, look, { at: onLand(76, 0.52, O), h: 58, blow: 1, dir: 1, t }));
  g.with({ alpha: 0.9 * k }, () => person(g, look, { at: onLand(16, 0.12, O), h: 27, wind: 1, coat: mix(look.storm, n, 0.35) }));
  // near rain, long and slanted
  const top = Math.max(lerp(v[1], v[3], g.env.tall ? 0.2 : 0.26), -112), S = 0.34, lines = [[], []]; for (let i = 0; i < 230; i++) { const z = hash(i, 31), Lg = 9 + 15 * hash(i, 32), Hh = v[3] - top, y = top - 26 + mod01(hash(i, 33) + t * (1.5 + 0.6 * hash(i, 34))) * (Hh + 10), x = lerp(v[0] - 60, v[2] + 10, hash(i, 35)) + S * (y - top), end = Math.min(y + Lg, -hill(x) - z * 24); if (end - y > 1.5 && y > top) lines[i & 1].push([[x, y], [x + S * (end - y), end]]); }
  g.line(lines[0], { stroke: pale, width: 1.7, alpha: 0.62 * k, cap: "round" }).line(lines[1], { stroke: pale, width: 1.1, alpha: 0.42 * k, cap: "round" });
}
const mod01 = (x) => x - Math.floor(x);

/** The long bench everything stands on: the model of the country, and beside it the tank. */
function bench(g, look) {
  const v = g.env.view, a = v[0] - 20, b = v[2] + 20, wood = mix(look.soil, look.paper, 0.12), rim = look.edge, y = 14; if (v[3] < y) return;
  g.rect(a, y, b - a, 72, { fill: g.linear([0, y], [0, y + 72], [[0, shade(wood, 0.02)], [1, shade(wood, 0.24)]]), stroke: rim, width: 1.4 });
  for (let i = Math.floor(a / 40); i < b / 40; i++) { const x = (i + hash(i, 3)) * 40, Y = y + 5 + 62 * hash(i, 4); g.line([[x, Y], [x + 60, Y - 1.2], [x + 130, Y]], { stroke: shade(wood, -0.32), width: 0.8, alpha: 0.5 }); }
  g.rect(a, y + 72, b - a, 15, { fill: shade(wood, -0.25), stroke: rim, width: 1.4 }).rect(a, y + 87, b - a, Math.max(10, v[3] - y), { fill: shade(wood, -0.6) });
}
/** A glass tank. The gate lifts, and the two waters trade places: the cold runs along the floor and the warm along the top, half the depth each. */
function tank(g, look, s, env) {
  const [cx, floor] = TANK, A = 310, D = 318, x0 = cx - A, x1 = cx + A, y0 = floor - D, dx = 46, dy = -30, C = cold(look), W = mix(warm(look), look.paper, 0.16), rim = look.edge, wood = mix(look.soil, look.paper, 0.12);
  g.shadow([cx + 36, floor + 3], A * 1.1, 17, 0.6);
  // back and right panes
  g.poly([[x0 + dx, y0 + dy - 26], [x1 + dx, y0 + dy - 26], [x1 + dx, floor + dy], [x0 + dx, floor + dy]], { fill: alpha(look.cloud, 0.35), stroke: rim, width: 1 });
  const f = s.flow, reach = Math.max(0.0001, Math.min(1, f * 1.25)), rest = phase(f, 0.8, 1), t = env.t ?? 0, half = (q) => Math.sqrt(Math.max(0, 1 - q ** 5));
  const face = (n = 121) => range(n, (i) => { const x = lerp(-1, 1, i / (n - 1)), q = x / reach; let h = q <= -1 ? 1 : q >= 1 ? 0 : q < 0 ? 1 - 0.5 * half(-q) : 0.5 * half(q); h = lerp(h, 0.5, rest); const roll = 0.05 * Math.sin(Math.PI * clamp(f * 1.05)) * clamp(1.05 - Math.abs(q)) * Math.sin(x * 34 + 2 * Math.sin(x * 9)); return [cx + x * A, floor - D * clamp(h + roll + rest * 0.006 * Math.sin(x * 7 + t * 0.8))]; });
  // vertical fronts need points on the jump itself
  const line = (() => { const P = face(241), out = []; P.forEach((p, i) => { if (i && Math.abs(p[1] - P[i - 1][1]) > 30) { const m = (p[0] + P[i - 1][0]) / 2; out.push([m, P[i - 1][1]], [m, p[1]]); } out.push(p); }); return out; })();
  const back = line.map(([x, y]) => [x + dx, y + dy]), body = (c, k) => g.linear([0, y0], [0, floor], [[0, alpha(shade(c, 0.14), k)], [1, alpha(shade(c, -0.12), k)]]);
  g.poly([[x0, y0], [x1, y0], [x1 + dx, y0 + dy], [x0 + dx, y0 + dy]], { fill: shade(W, 0.25) });
  const split = cx - A * Math.min(1, reach) * (f > 0.002 ? 1 : 0); if (split > x0 + 1) g.poly([[x0, y0], [split, y0], [split + dx, y0 + dy], [x0 + dx, y0 + dy]], { fill: shade(C, 0.3) });
  g.poly([[x0, y0], [x1, y0], [x1, floor], [x0, floor]], { fill: body(W, 0.96) }).poly([...line, [x1, floor], [x0, floor]], { fill: body(C, 1) });
  const m = Math.max(2, line.findIndex((p) => p[1] > floor - 1) + 1 || line.length); g.poly([...line.slice(0, m), ...back.slice(0, m).reverse()], { fill: mix(shade(C, 0.36), W, 0.22) }); g.line(line.slice(0, m), { stroke: shade(C, 0.55), width: 2.4 });
  const yr = line.at(-1)[1]; g.poly([[x1, y0], [x1 + dx, y0 + dy], [x1 + dx, floor + dy], [x1, floor]], { fill: shade(W, -0.24) }).poly([[x1, yr], [x1 + dx, yr + dy], [x1 + dx, floor + dy], [x1, floor]], { fill: shade(C, -0.3) });
  // streaks of dye drawn out by the flow
  for (let i = 0; i < 22; i++) { const u = lerp(-0.92, 0.92, hash(i, 12)) * reach, warmSide = i & 1, y = warmSide ? 0.62 + 0.32 * hash(i, 13) : 0.07 + 0.3 * hash(i, 13), w = 34 + 60 * hash(i, 14); g.line(range(9, (k) => [cx + u * A * 0.8 + (k / 8 - 0.5) * w, floor - D * y + 2.5 * Math.sin(k * 0.8 + i)]), { stroke: warmSide ? shade(W, 0.45) : shade(C, 0.4), width: 1.6, alpha: 0.6 * phase(f, 0.25, 0.8) }); }
  // the gate, with its handle
  const gy = -phase(s.gate, 0, 0.62) * 900, gate = () => { g.poly([[cx - 5, floor + gy], [cx + 5, floor + gy], [cx + 5 + dx, floor + dy + gy], [cx + 5 + dx, y0 + dy - 34 + gy], [cx + 5, y0 - 34 + gy], [cx - 5, y0 - 34 + gy]], { fill: shade(wood, -0.18), stroke: rim, width: 1.4 }).rect(cx - 5, y0 - 34 + gy, 10, D + 34, { fill: shade(wood, 0.3), stroke: rim, width: 1.3 }); g.line([[cx + 10, y0 - 40 + gy], [cx + 10, y0 - 62 + gy], [cx + dx - 6, y0 + dy - 48 + gy], [cx + dx - 6, y0 + dy - 26 + gy]], { stroke: rim, thick: 10, cap: "round" }).line([[cx + 10, y0 - 40 + gy], [cx + 10, y0 - 62 + gy], [cx + dx - 6, y0 + dy - 48 + gy], [cx + dx - 6, y0 + dy - 26 + gy]], { stroke: brass(look), thick: 7, cap: "round" }); };
  gate();
  // the front glass: rim, corner posts, one long reflection
  g.poly([[x0, y0 - 26], [x1, y0 - 26], [x1, floor], [x0, floor]], { stroke: rim, width: 2 }).line([[[x0, y0 - 26], [x0 + dx, y0 + dy - 26], [x1 + dx, y0 + dy - 26], [x1, y0 - 26]], [[x1 + dx, y0 + dy - 26], [x1 + dx, floor + dy], [x1, floor]]], { stroke: rim, width: 1.6 });
  g.line([[x0, y0], [x1, y0], [x1 + dx, y0 + dy]], { stroke: shade(look.cloud, 0.7), width: 1.6 }).poly([[x0 + 40, y0 - 20], [x0 + 92, y0 - 20], [x0 + 34, floor - 14], [x0 + 12, floor - 14], [x0 + 12, y0 + 90]], { fill: alpha(shade(look.cloud, 0.8), 0.17) }).line([[x0 + 5, y0 - 20], [x0 + 5, floor - 6]], { stroke: shade(look.cloud, 0.9), width: 2.4, alpha: 0.7 });
}

// ---- The weather map. Pressure is a low plus a trough along the front, so the lines of equal pressure kink where they cross it, as they do on real maps.
const LOW = [70, -150], LINE = through([[70, -150], [128, -92], [132, -10], [84, 82], [0, 160], [-110, 214]], 14), MILD = through([[70, -150], [170, -138], [262, -104], [345, -52]], 14), STEP = 13; // the cold front, and the warm one ahead of it
const field = (x, y) => { let d = 1e9; for (let i = 0; i < LINE.length; i += 2) d = Math.min(d, (LINE[i][0] - x) ** 2 + (LINE[i][1] - y) ** 2); return 1021 - 31 * Math.exp(-((x - LOW[0]) ** 2 + (y - LOW[1]) ** 2 * 1.3) / 52000) - 5.5 * Math.exp(-Math.sqrt(d) / 48) - 0.01 * y + 3 * Math.exp(-((x + 270) ** 2 + (y - 90) ** 2) / 22000); };
let bars; const isobars = () => (bars ??= (() => { const nx = 52, ny = 40, X = (i) => -338 + i * STEP, Y = (j) => -260 + j * STEP, V = range(ny + 1, (j) => range(nx + 1, (i) => field(X(i), Y(j)))), out = []; for (let p = 988; p <= 1024; p += 4) { const segs = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], h = []; for (let k = 0; k < 4; k++) { const [a, b] = [q[k], q[(k + 1) % 4]], va = V[a[1]][a[0]], vb = V[b[1]][b[0]]; if (va < p !== vb < p) { const u = (p - va) / (vb - va); h.push([lerp(X(a[0]), X(b[0]), u), lerp(Y(a[1]), Y(b[1]), u)]); } } for (let k = 0; k + 1 < h.length; k += 2) segs.push([h[k], h[k + 1]]); } if (segs.length) out.push({ p, segs }); } return out; })());
function map(g, look, env) {
  const w = 326, h = 250, C = cold(look), P = look.paper, rim = look.edge, sheet = [[-w, -h], [w, -h + 3], [w - 2, h], [-w + 2, h - 2]];
  g.with({ at: MAP(env.tall), rot: -0.035 }, () => {
    g.poly(sheet.map(([x, y]) => [x + 9, y + 13]), { fill: look.shadow, alpha: 0.35 }).poly(sheet, { fill: g.linear([-w, -h], [w, h], [[0, shade(P, 0.35)], [1, shade(P, -0.06)]]), stroke: rim, width: 1.5 });
    g.with({ clip: [[-w + 14, -h + 14], [w - 14, -h + 16], [w - 15, h - 14], [-w + 15, h - 15]] }, () => {
      // land, coast and rivers in the pale inks of a printed map
      const coast = through([[-340, 176], [-250, 190], [-196, 236], [-120, 250], [-60, 230], [30, 236], [90, 214], [150, 226], [196, 180], [222, 110], [270, 74], [340, 40]], 10);
      g.poly([[-340, -270], [340, -270], ...[...coast].reverse()], { fill: mix(look.grass, P, 0.66) }).poly([...coast, [340, 270], [-340, 270]], { fill: mix(look.sea, P, 0.62) }); for (let k = 1; k < 4; k++) g.line(coast.map(([x, y]) => [x + k * 2, y + k * 5.5]), { stroke: look.sea, width: 0.8, alpha: 0.5 / k }); g.line(coast, { stroke: shade(look.sea, -0.4), width: 1.3 });
      for (const r of [[[-200, -240], [-176, -150], [-206, -60], [-160, 30], [-176, 120], [-150, 244]], [[230, -240], [206, -150], [236, -60], [214, 40], [228, 104]]]) g.line(through(r, 10), { stroke: look.sea, width: 1.5, alpha: 0.65 });
      // cold side and warm side
      const sideC = [...LINE, [-110, 270], [-340, 270], [-340, -270], [340, -270], ...[...MILD].reverse()], sideW = [...LINE, [-110, 270], [340, 270], ...[...MILD].reverse()]; g.poly(sideC, { fill: alpha(C, 0.17) }).poly(sideW, { fill: alpha(look.sun, 0.17) });
      for (const { p, segs } of isobars()) g.line(segs, { stroke: look.storm, width: p % 8 ? 0.9 : 1.5, alpha: 0.8, cap: "round" });
      const label = (txt, at, size, o = {}) => g.type(txt, at, size, { fill: look.ink, anchor: "middle", ...o });
      label("L", [LOW[0] - 34, LOW[1] + 16], 48, { weight: 700, fill: shade(look.storm, -0.35) }); label("H", [-262, 104], 48, { weight: 700, fill: shade(look.storm, -0.35) });
      for (const [x, y, T] of [[-196, -104, 11], [-90, -62, 12], [-40, 60, 13], [-226, 14, 9], [-120, 130, 14], [30, -6, 14], [196, -196, 13], [226, -66, 24], [262, 10, 26], [184, 60, 26], [110, 150, 27]]) { g.circle([x, y], 3.4, { fill: P, stroke: look.ink, width: 1.4 }); label(`${T}°`, [x + 20, y + 5], 17, { weight: 600, fill: T > 20 ? shade(warm(look), -0.42) : shade(C, -0.3) }); }
      // the warm front ahead, drawn lighter, with the half circles maps use
      { const c = shade(warm(look), -0.12), all = length(MILD); g.line(MILD, { stroke: c, thick: 3.6 }); for (let i = 0; i < 5; i++) { const { p, dir } = along(MILD, (i + 0.7) / 5.2), a = Math.atan2(dir[1], dir[0]); g.wedge(p, all / 32, a - Math.PI, a, { fill: c }); } }
      house(g, look, { at: [84, 34], w: 24 }); // our house, with the front just past it
      // the front, with a tooth every 50 on the side it is heading for
      g.line(LINE, { stroke: shade(C, -0.1), thick: 6, cap: "round", join: "round" }); const all = length(LINE), n = Math.round(all / 52); for (let i = 0; i < n; i++) { const { p, dir } = along(LINE, (i + 0.6) / n), a = Math.atan2(dir[1], dir[0]), N = [Math.sin(a), -Math.cos(a)]; g.poly([[p[0] - dir[0] * 13, p[1] - dir[1] * 13], [p[0] + dir[0] * 13, p[1] + dir[1] * 13], [p[0] + N[0] * 23, p[1] + N[1] * 23]], { fill: shade(C, -0.1), stroke: shade(C, -0.5), width: 1 }); }
    });
    g.rect(-w + 14, -h + 14, 2 * w - 28, 2 * h - 28, { stroke: rim, width: 1.2 }).rect(-w + 10, -h + 10, 2 * w - 20, 2 * h - 20, { stroke: rim, width: 0.7 });
    // folds
    for (const x of [-109, 109]) g.poly([[x, -h], [x + 26, -h], [x + 26, h], [x, h]], { fill: g.linear([x, 0], [x + 26, 0], [[0, alpha(look.shadow, 0.2)], [1, alpha(look.shadow, 0)]]) }).line([[x, -h], [x, h]], { stroke: shade(P, 0.7), width: 1.2, alpha: 0.7 }); g.poly([[-w, 0], [w, 0], [w, 20], [-w, 20]], { fill: g.linear([0, 0], [0, 20], [[0, alpha(look.shadow, 0.16)], [1, alpha(look.shadow, 0)]]) });
  });
}
