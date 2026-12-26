// A road at the end of a hot day. First through the eyes of someone walking it, with the Sun at its true size next to a truck
// 800 meters away. Then from the side, with the length of the road squeezed 110 times so the bend in the light can be seen.
import { P, add, clamp, dist, hash, lerp, perp, phase, range, rad, smooth, solve, sub, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { light, ray } from "./parts.mjs";
import { AIR, EYE, F, H, seen, sight, steepest, thin, truck, truckSide, walker } from "./_mirage.mjs";

const HALF = 3.7, SUN = [6, -62], SR = 0.00465 * F, LANE = -1.75, SY = 70, FAR = 1500, HOT = 55, TOP = steepest(HOT), DH = thin(HOT), CONE = [1.75, 335];
const POSTS = range(14, (i) => 55 + Math.floor(i / 2) * 137.5), shore = (road, ahead) => (ahead ? EYE / steepest(road) : steepest(road) * F); // where the water starts: on the page, or in meters ahead
const smoothIn = (u) => 1 - (1 - u) ** 1.5; // more points where it bends
/** The side view: sx units to a meter along the road and 70 to a meter up. A phone squeezes the road harder. */
const views = new Map(), viewAt = (tall) => { const sx = tall ? 0.42 : 0.62; if (views.has(sx)) return views.get(sx);
  const at = (x, y) => [x * sx, -y * SY];
  /** Light on its way to the walker, as a path from the far end of the road to the eye. */
  const bent = (b, far = FAR, n = 54) => { const r = sight(b, DH), pts = range(n + 1, (i) => { const u = i / n, x = u < 0.5 ? lerp(far, r.turn, smoothIn(u * 2)) : lerp(r.turn, 0, 1 - smoothIn(2 - u * 2)); return at(x, r.y(x)); }); return Object.assign(pts, { index: pts.map(() => 1), on: [], face: [], end: "stop" }); };
  const fan = range(11, (i) => bent(TOP * lerp(0.6, 0.965, i / 10))), patch = [EYE / (TOP * 0.965), EYE / (TOP * 0.6)].map((x) => x * sx);
  // the truck is drawn in its own true shape, so each of its points is as far away as the place it is drawn at
  const X = tall ? 336 : 496, sent = [[1.4, 2.76, "light"], [0, 1.1, "glass"]].map(([x, y, c]) => { const p = [X + x * SY, -y * SY], d = p[0] / sx, b = solve((q) => sight(q, DH).y(d) - y, TOP * 0.36, TOP * 0.99); return { c, path: bent(b, d), back: [at(0, EYE), at(d, EYE - b * d)] }; });
  // One wave in the bend. Its pieces are set at equal times: the squeezed path is exactly the path of light in air whose index falls
  // toward the road, so that index sets the spacing.
  const r = sight(TOP * 0.54, DH), m = (TOP * 0.54 * SY) / sx, co = 1 / Math.sqrt(1 + m * m), m2 = ((TOP * SY) / sx) ** 2; let T = 0, was = null;
  const wave = range(601, (i) => { const x = lerp(r.turn + 330, r.turn - 330, i / 600), y = r.y(x), p = at(x, y), n = Math.sqrt(1 - m2 * co * co * Math.exp(-y / H)); if (was) T += n * dist(p, was); was = p; return { p, T }; });
  const v = { sx, at, X, fan, patch, sent, wave, long: Math.max(...fan.map((f) => f.reduce((q, p, i) => q + (i ? dist(p, f[i - 1]) : 0), 0))) }; views.set(sx, v); return v; };
const LOOKS = [0.5, 0.75, 0.96, 1.25, 1.75, 2.8].map((k) => ({ k, r: sight(TOP * k, DH) })), WIDE = 26;

export default {
  ask: "Why does a hot road look wet when it is dry?",
  live: true, still: 0.5,
  opening: { side: 0, truck: 800, road: HOT, walk: 0, air: 0, sky: 0, patch: 0, wave: 0, two: 0, steep: 0, temp: 0 },
  frame: [-190, -150, 400, 280], tall: [-120, -190, 240, 330],
  title: { set: { walk: 60 }, frame: [-136, -128, 262, 222], tall: [-76, -142, 172, 262] },
  beats: [
    { say: "On a hot day the road ahead looks wet. The truck has a reflection, and so does the Sun.", at: "bl", set: {}, frame: [-250, -160, 500, 290], tall: [-128, -190, 256, 330] },
    { say: "Walk toward the water and it backs away. The red cone was standing in it. Now the road around that cone is dry.", at: "bl", set: { walk: 140 } },
    { say: "Here is the same road from the side, squeezed so short that every slope looks steep. The Sun has baked it, so the air touching it is the hottest.", at: "tl", set: { side: 1, air: 1 }, frame: [-60, -190, 640, 270], tall: [-34, -150, 186, 226] },
    { say: "Light from low in the sky slants down toward the road. It never lands. The hot air bends it back up, into your eye.", at: "tl", set: { side: 1, air: 0.55, sky: 1 }, frame: [-60, -250, 620, 330], tall: [-36, -152, 215, 240] },
    { say: "Hot air is thinner, so light moves through it slightly faster. The lower end of each wave gets ahead, and the wave swings upward.", at: "tl", set: { side: 1, air: 1, sky: 2, wave: 1 }, frame: [218, -80, 150, 88], tall: [158, -92, 82, 112] },
    { say: "The water is a piece of sky,\nlying on the road.", size: "l", at: "tl", set: { side: 1, air: 0.4, sky: 3, wave: 2, patch: 1 }, frame: [-60, -190, 420, 250], tall: [-36, -142, 222, 230] },
    { say: "Your eye cannot tell that light was bent, so it looks straight back along the last stretch. The path from the truck's roof dips under the path from its headlight, and you see the roof below the headlight.", at: "tl", set: { side: 1, air: 0.4, sky: 4, wave: 2, two: 1 }, frame: [-60, -262, 700, 470], tall: [-36, -262, 494, 500] },
    { say: "Hot air can only turn light that is almost level. Look down more steeply and you see plain asphalt. However far you walk, the water starts the same distance ahead.", at: "tl", set: { side: 1, air: 0.4, sky: 4, wave: 2, steep: 1 }, frame: [-60, -190, 420, 250], tall: [-36, -142, 222, 230] },
  ],
  play: { say: "Bring the truck closer until its reflection is gone. Then drag the edge of the water, and find how near it comes on the hottest road.", at: "bl", set: { side: 0, temp: 1, air: 0, steep: 0 }, frame: [-250, -160, 500, 290], tall: [-128, -190, 256, 330] },
  handles: [
    { key: "truck", min: 300, max: 1200, label: "Distance to the truck, in meters", value: (s) => { const up = sight(steepest(s.road) * 0.999, thin(s.road)).y(s.truck); return `The truck is ${Math.round(s.truck / 10) * 10} meters away, ${s.truck < shore(s.road, 1) || up < 0.3 ? "with no reflection" : up < 3.45 ? `and its lowest ${up.toFixed(1)} meters are reflected` : "and all of it is reflected"}`; }, from: 9, at: (s) => [((LANE + 0.2) * F) / s.truck, ((EYE - 1.5) * F) / s.truck - 6] },
    { key: "road", min: 40, max: 70, label: "Temperature of the road, in degrees Celsius", value: (s) => `The road is at ${Math.round(s.road)} degrees Celsius, and the water starts ${Math.round(shore(s.road, 1) / 10) * 10} meters ahead`, from: 9, at: (s) => [s.truck < 420 ? 74 : 40, shore(s.road)] },
  ],
  draw(g, s, env) {
    // the page sinks into the road and comes out beside it: one long drawing, the view ahead above and the view from the side below
    const k = smooth(clamp(s.side)), [x0, y0, x1, y1] = env.view, tall = y1 - y0, seam = y1 - k * tall;
    const shown = (dy, a, b, scene) => g.with({ clip: [[x0 - 9, a], [x1 + 9, a], [x1 + 9, b], [x0 - 9, b]] }, () => g.with({ at: [0, dy] }, () => scene(g, s, { ...env, view: [x0, y0 - dy, x1, y1 - dy] })));
    if (k < 1) shown(-k * tall, y0 - 9, seam + 0.5, ahead);
    if (k > 0) shown((1 - k) * tall, seam, y1 + 9, across);
    if (k > 0 && k < 1) { const c = env.look.ground, d = tall * 0.2 * clamp(k * 6) * clamp((1 - k) * 6); g.rect(x0 - 9, seam - d, x1 - x0 + 18, 2 * d, { fill: g.linear([0, seam - d], [0, seam + d], [[0, alpha(c, 0)], [0.4, c], [0.6, c], [1, alpha(c, 0)]]) }); }
  },
  notes: {
    answer: "The wet patch is a mirage, a piece of sky seen in the wrong place. The road heats the air that touches it, and hot air bends light upward. Light from low in the sky dips toward the road, curves back up and enters your eye from below. Your eye follows it straight back, so it puts that bright sky on the road.",
    meet: [
      ["Desert lakes", "The lake that thirsty travelers see is real light from the real sky, so a camera photographs it too."],
      ["Sunsets at sea", "When the water is warmer than the air, a second Sun rises out of the sea to meet the first, and the two join in the shape of a vase."],
      ["Ships in the sky", "Over cold water the layers are the other way up. Light bends downward, and a ship can seem to float above the horizon."],
      ["Barbecues", "Things seen through the air above a fire wobble for the same reason. Each rising blob of hot air bends light its own way."],
    ],
    number: ["0.4°", "The steepest you can look down and still see water, when the road is 25 degrees Celsius hotter than the air. That is less than the width of the Moon, so the water starts about 250 meters ahead."],
    wrong: ["A mirage is a trick of the mind.", "It is light that took a bent path. The picture that reaches your eye is real, and only the place you put it is wrong."],
    about: { name: "Mirage", wiki: "https://en.wikipedia.org/wiki/Mirage" }, see: ["optics/refraction", "weather/blue-sky", "internet/fiber"],
  },
};

const dusk = (look) => [[0, mix(look.light, look.enamel, 0.2)], [0.1, mix(look.enamel, look.light, 0.45)], [0.3, mix(look.ground, look.enamel, 0.62)], [0.62, mix(look.ground, look.enamel, 0.2)], [1, look.ground]];
/** The sky above the horizon at y = 0, with the Sun and the far hills. */
function sky(g, look, x0, x1, height, sun = 1) {
  g.rect(x0, -height * 3, x1 - x0, height * 3, { fill: g.linear([0, 0], [0, -height], dusk(look)) });
  if (sun) g.glow(SUN, SR * 3.4, look.light, 0.55).circle(SUN, SR, { fill: g.linear([0, SUN[1] - SR], [0, SUN[1] + SR], [[0, mix(look.light, look.ink, 0.35)], [1, mix(look.light, look.enamel, 0.32)]]) });
  const hill = (seed, h, c) => g.poly([[x0, 0.5], ...range(141, (i) => { const x = lerp(-420, 420, i / 140); return [x, -h * clamp(0.12 + 0.75 * Math.abs(wobble(x / 74, seed)) + 0.3 * wobble(x / 21, seed + 3) * 0.6, 0.02, 1) * smooth((Math.abs(x - 6) - 48) / 170)]; }), [x1, 0.5]], { fill: c });
  hill(5, 42, mix(look.ground, look.enamel, 0.5)); hill(11, 24, mix(look.ground, look.enamel, 0.3));
}
const waveAt = (W, T) => { let i = 1; while (i < W.length - 1 && W[i].T < T) i++; const a = W[i - 1], b = W[i], d = unit(sub(b.p, a.p)); return { p: P(a.p, b.p, clamp((T - a.T) / (b.T - a.T))), n: perp([-d[0], -d[1]]) }; }; // n points down, toward the road
/** What the walker sees. One radian is F units, so everything keeps its true size against everything else. */
function ahead(g, s, { look, view: [x0, y0, x1, y1], t, px }) {
  const D = thin(s.road), S = shore(s.road), a = Math.min(x0, -420), b = Math.max(x1, 420), low = Math.max(y1, 200) + 4;
  sky(g, look, a, b, 330);
  const side = (Y, k = 1) => (HALF * k * Y) / EYE, wave = (Y) => (0.35 + (1.9 * Y) / S) * Math.sin(Y * 0.42 - t * 5.2) * (0.7 + 0.3 * Math.sin(Y * 0.13 + t * 2.3));
  // sand, with ripples and stones that stay where they are while you walk
  g.rect(a, 0, b - a, low, { fill: g.linear([0, 0], [0, 250], [[0, mix(shade(look.brass, -0.18), look.enamel, 0.35)], [0.2, shade(look.brass, -0.36)], [0.55, shade(look.brass, -0.62)], [1, look.ground]]) });
  for (let i = 0; i < 260; i++) { const z = 34 + ((((i * 5.7 - s.walk) % 1480) + 1480) % 1480), Y = (EYE * F) / z, sd = hash(i, 1) > 0.5 ? 1 : -1, x = sd * (HALF + 0.7 + hash(i, 2) ** 1.6 * 26), X = (x * F) / z; if (Y > low || X < x0 - 60 || X > x1 + 60) continue;
    const r = ((0.08 + 0.26 * hash(i, 3) ** 3) * F) / z; hash(i, 4) > 0.45 ? g.line([[X - r * 6, Y], [X - r, Y - r * 0.18], [X + r * 7, Y + r * 0.1]], { stroke: shade(look.brass, -0.6), width: 1, alpha: 0.5 }) : g.poly([[X - r, Y], [X - r * 0.8, Y - r * 0.5], [X - r * 0.1, Y - r * 0.85], [X + r * 0.7, Y - r * 0.5], [X + r, Y]], { fill: shade(look.brass, -0.6) }).poly([[X - r * 0.8, Y - r * 0.5], [X - r * 0.1, Y - r * 0.85], [X + r * 0.7, Y - r * 0.5], [X, Y - r * 0.4]], { fill: shade(look.brass, 0.05), alpha: 0.8 }); }
  // asphalt
  g.poly([[0, 0], [side(low), low], [-side(low), low]], { fill: g.linear([0, 0], [0, 260], [[0, mix(look.deep, look.brass, 0.4)], [0.3, mix(look.deep, look.iron, 0.42)], [0.6, mix(look.ground, look.iron, 0.2)], [1, look.ground]]) });
  const paint = g.linear([0, 40], [0, 150], [[0, alpha(look.bone, 0.75)], [1, alpha(look.bone, 0)]]); g.poly([[0, 0], [side(low), low], [side(low, 0.955), low]], { fill: paint }).poly([[0, 0], [-side(low), low], [-side(low, 0.955), low]], { fill: paint });
  for (let i = 0; i < 90; i++) { const z = i * 12 - (s.walk % 12), n = z < 1 ? 0 : (EYE * F) / z, f = (EYE * F) / (z + 4); if (z < 20 || n < S * 0.8) continue; const w = 0.09; g.poly([[(-w * F) / z, n], [(w * F) / z, n], [(w * F) / (z + 4), f], [(-w * F) / (z + 4), f]], { fill: look.light, alpha: 0.75 }); }
  // the pool: sky, seen where the road should be
  const n = 26, edge = range(61, (i) => { const u = i / 30 - 1, Y = S * (1 + 0.035 * wobble(u * 9 + t * 0.5, 2) + 0.022 * Math.sin(u * 31 + t * 2.1) - 0.05 * Math.abs(u) ** 6); return [u * side(Y), Y]; });
  g.with({ clip: [[0, 0], ...edge] }, () => {
    for (let i = 0; i < n; i++) { const Y0 = (S * 1.08 * i) / n, Y1 = (S * 1.08 * (i + 1)) / n; g.with({ clip: [[a, Y0], [b, Y0], [b, Y1 + 0.35], [a, Y1 + 0.35]] }, () => g.with({ at: [wave((Y0 + Y1) / 2), 0], scale: [1, -1] }, () => sky(g, look, a - 9, b + 9, 330))); }
    g.rect(a, 0, b - a, S * 1.1, { fill: g.linear([0, 0], [0, S * 1.1], [[0, alpha(look.ground, 0)], [0.7, alpha(look.ground, 0.05)], [1, alpha(look.ground, 0.3)]]) });
  });
  g.with({ clip: [[0, 0], ...edge] }, () => { for (let i = 0; i < 26; i++) { const Y = S * (0.18 + 0.8 * hash(i, 31)), w = side(Y) * (0.08 + 0.22 * hash(i, 32)), c = side(Y) * 1.7 * (hash(i, 33) - 0.5) + 3 * Math.sin(t * 1.3 + i); g.ellipse([c, Y], w, 0.35 + 0.35 * hash(i, 34), { fill: i % 3 ? look.ink : mix(look.enamel, look.ground, 0.4), alpha: 0.32 * (0.55 + 0.45 * Math.sin(t * 2.2 + i * 2.7)) }); } });
  g.line(edge.slice(3, 58), { stroke: mix(look.light, look.ink, 0.4), width: 1.2, alpha: 0.7 });
  for (let i = 0; i < 9; i++) { const Y = S * (1.05 + 0.034 * i) + Math.sin(t * 1.7 + i * 2.2) * 0.7, w = side(Y) * (0.32 - 0.026 * i) * (0.7 + 0.3 * Math.sin(t * 2.6 + i * 1.9)), c = side(Y) * 0.62 * Math.sin(i * 2.4 + 0.6); g.ellipse([c, Y], Math.max(1, w), 0.55, { fill: mix(look.enamel, look.light, 0.6), alpha: 0.6 - i * 0.055 }); }
  // things on the road, the farthest first
  const list = [...POSTS.map((z, i) => ({ z: z - s.walk, i })), { z: s.truck }, { z: CONE[1] - s.walk, cone: 1 }].filter((q) => q.z > 24).sort((p, q) => q.z - p.z);
  for (const q of list) q.cone ? seen(g, D, q.z, CONE[0], 1.1, (k) => cone(k, look), { wave, n: 20 }) : q.i == null ? seen(g, D, q.z, LANE, 3.45, (k) => truck(k, look), { wave, n: 26 }) : seen(g, D, q.z, (q.i % 2 ? 1 : -1) * (HALF + 0.75), 1.16, (k) => post(k, look), { wave, n: 14 });
  if (s.temp > 0) { g.label(`Road ${Math.round(s.road)} °C`, [Math.min(Math.max(side(S) * 0.6, 76 + 38 * px), x1 - 52 * px), S + 34 * px], { size: 15, bold: true, alpha: s.temp, halo: mix(look.ground, look.iron, 0.25) }); g.label(`${Math.round(s.truck / 10) * 10} m away`, [(LANE * F) / s.truck, -((3.45 - EYE) * F) / s.truck - 18 * px], { size: 15, bold: true, alpha: s.temp, color: look.edge }); }
}
function post(g, look) {
  g.rect(-0.1, -1.15, 0.2, 1.17, { fill: g.linear([-0.1, 0], [0.1, 0], [[0, shade(look.bone, -0.1)], [1, shade(look.bone, -0.5)]]), stroke: look.edge, width: 1, r: 0.03 }).rect(-0.1, -0.98, 0.2, 0.2, { fill: shade(look.iron, -0.5) });
}
function cone(g, look) {
  const red = look.enamel, w = (y) => lerp(0.29, 0.06, (y - 0.08) / 0.98), tone = (c, y) => g.linear([-w(y), 0], [w(y), 0], [[0, shade(c, 0.16)], [0.4, c], [1, shade(c, -0.5)]]), band = (a, b, c) => g.poly([[-w(a), -a], [w(a), -a], [w(b), -b], [-w(b), -b]], { fill: tone(c, a) });
  band(0.08, 1.06, red); band(0.4, 0.58, look.bone); band(0.74, 0.86, look.bone); g.poly([[-w(0.08), -0.08], [w(0.08), -0.08], [0.06, -1.06], [-0.06, -1.06]], { stroke: look.edge, width: 1 }).rect(-0.4, -0.09, 0.8, 0.1, { fill: shade(red, -0.3), stroke: look.edge, width: 1 });
}

/** The road from the side: heat, bent light, and what the eye makes of it. */
function across(g, s, { look, view: [x0, y0, x1, y1], t, tall }) {
  g.rect(x0 - 9, y0 - 9, x1 - x0 + 18, y1 - y0 + 18, { fill: look.ground });
  const V = viewAt(tall), { at } = V, eye = at(0, EYE), hot = H * SY, a = x0 - 4, b = x1 + 4;
  g.rect(a, -520, b - a, 520, { fill: g.linear([0, 0], [0, -300], [[0, mix(look.ground, look.enamel, 0.24)], [0.45, mix(look.ground, look.enamel, 0.08)], [1, look.ground]]) });
  const sun = [640 + 900 * smooth(s.two), -205], near1 = clamp(1 - Math.abs(1 - s.wave)); if (s.two < 1) g.with({}, () => g.glow(sun, 330, look.light, 0.5).circle(sun, 74, { fill: g.linear([0, -280], [0, -130], [[0, mix(look.light, look.ink, 0.3)], [1, mix(look.light, look.enamel, 0.3)]]) }));
  // the ground, cut through: asphalt, gravel, sand
  g.rect(a, 38, b - a, 240, { fill: g.linear([0, 38], [0, 104], [[0, mix(shade(look.brass, -0.6), look.ground, 0.45)], [1, look.ground]]) }).rect(a, 15, b - a, 24, { fill: mix(shade(look.brass, -0.6), look.ground, 0.35), stroke: look.edge, width: 1 });
  const near = range(340).map((i) => [i, -230 + i * 4.4 + hash(i, 5) * 5]).filter(([, x]) => x > a && x < b);
  for (const [i, x] of near) { const r = 1.4 + hash(i, 6) * 2.4; g.ellipse([x, 20 + hash(i, 7) * 14], r, r * 0.7, { fill: shade(look.bone, -0.3 - 0.3 * hash(i, 8)), stroke: look.edge, width: 0.7 }, hash(i, 9) * 3); }
  g.rect(a, 0, b - a, 16, { fill: g.linear([0, 0], [0, 16], [[0, mix(look.iron, look.enamel, 0.16 + 0.2 * s.air)], [0.3, shade(look.iron, -0.34)], [1, shade(look.iron, -0.6)]]), stroke: look.edge, width: 1.2 });
  for (const [i, x] of near) g.circle([x, 3.5 + hash(i, 10) * 10], 0.5 + hash(i, 11) * 0.7, { fill: hash(i, 12) > 0.5 ? shade(look.iron, 0.15) : look.edge, alpha: 0.7 });
  // heat: the same curve that bends the light, and the air itself, thinner where it is hotter
  if (s.air > 0) {
    g.with({ blend: "screen" }, () => g.rect(a, -hot * 5, b - a, hot * 5, { fill: g.linear([0, 0], [0, -hot * 5], range(9, (i) => [i / 8, alpha(look.enamel, 0.62 * s.air * Math.exp(-(i / 8) * 5) * (1 - i / 8))])) }));
    for (let i = 0; i < 2700; i++) { const x = -230 + hash(i, 21) * 980, h = hash(i, 22) * 150, k = Math.exp(-h / hot); if (x < a || x > b || -h < y0 || hash(i, 23) > 1 - 0.74 * k) continue; const j = 0.7 + 2.6 * k; g.circle([x + j * Math.sin(t * (1.6 + 3 * k) + i * 2.1), -h + j * 0.8 * Math.cos(t * (1.9 + 3 * k) + i * 1.3) - 1.2], 0.72, { fill: mix(look.glass, look.enamel, clamp(k * 1.25)), alpha: s.air * (0.75 - 0.5 * smooth((h - 70) / 80)) * (1 - near1 * smooth((h - 46) / 16)) }); }
  }
  if (s.two > 0) {
    // it drives in from the right, then sends its light. Where the eye puts it: the two paths, followed straight back, say how far down its roof and its headlight are
    const [[, roof], [, lamp]] = V.sent.map((q) => q.back[1]), k = (roof - lamp) / ((2.76 - 1.1) * SY), low = roof - k * 2.76 * SY, x = V.X + (1 - phase(s.two, 0, 0.7)) * 760, sent = phase(s.two, 0.6, 1), dip = phase(s.two, 0.8, 1);
    if (dip > 0) g.with({ clip: [[a, 0.6], [b, 0.6], [b, y1 + 4], [a, y1 + 4]] }, () => g.with({ at: [x, low], scale: [SY, -SY * k], alpha: 0.3 * dip }, () => truckSide(g, look)));
    g.with({ at: [x, 0], scale: SY }, () => truckSide(g, look));
    if (sent > 0) for (const q of V.sent) { ray(g, look, q.path, { color: look[q.c], width: 2.6, reach: sent > 0.995 ? Infinity : sent * V.long, strength: clamp(sent * 6) }); if (dip > 0) g.line([q.back[0], P(q.back[0], q.back[1], dip)], { stroke: look[q.c], width: 1.5, dash: [5, 7], alpha: 0.8 }); g.circle(q.path[0], 4 * clamp(sent * 5), { fill: look[q.c], stroke: look.edge, width: 1 }); }
  }
  // the beam: 0 to 1 it arrives, 1 to 2 it runs on into the eye, 2 to 3 the next one arrives, 3 to 4 that one runs on too
  if (s.sky > 0 && s.sky < 4 && s.sky !== 2) { const f = s.sky % 2, whole = f === 1; light(g, look, V.fan, { reach: f < 1 && f > 0 && !whole ? f * V.long : Infinity, from: f > 1 ? (f - 1) * V.long : 0, lines: 0.5, strength: 0.95 }); }
  if (s.patch > 0) g.with({ alpha: s.patch }, () => {
    g.poly([eye, [V.patch[0], 0], [V.patch[1], 0]], { fill: look.light, alpha: 0.13 }).line(V.patch.map((x) => [eye, [x, 0]]), { stroke: look.light, width: 1.6, dash: [5, 7] });
    g.with({ blend: "screen" }, () => g.glow([(V.patch[0] + V.patch[1]) / 2, 0], 74, look.light, 0.5)); g.rect(V.patch[0], -1.4, V.patch[1] - V.patch[0], 4.4, { fill: g.linear([V.patch[0], 0], [V.patch[1], 0], [[0, mix(look.enamel, look.light, 0.6)], [0.5, mix(look.light, look.ink, 0.4)], [1, mix(look.enamel, look.light, 0.6)]]), r: 2 });
  });
  if (s.steep > 0) g.with({}, () => { const x = (EYE / TOP) * V.sx; g.rect(x, -1.4, (b - x) * phase(s.steep, 0.45, 1), 4.4, { fill: g.linear([x, 0], [x + 260, 0], [[0, mix(look.light, look.ink, 0.35)], [1, mix(look.enamel, look.light, 0.5)]]) }); });
  // lines of sight go out from the eye one after another, the most level first
  if (s.steep > 0) LOOKS.forEach(({ r }, j) => { const out = phase(s.steep, 0.3 + 0.07 * j, 0.62 + 0.07 * j); if (out <= 0) return; const end = Math.min(r.lands, FAR) * out, pts = range(161, (i) => { const x = lerp(0, end, i / 160); return at(x, Math.max(0, r.y(x))); }), up = r.lands === Infinity, c = up ? look.light : look.enamel; g.beam(pts, c, { thick: 2.4 * g.px, alpha: clamp(out * 6), glow: 1.4 }); if (!up) g.circle(pts.at(-1), 3.4 * phase(out, 0.9, 1), { fill: c, stroke: look.edge, width: 1 }); });
  if (s.wave > 0 && s.wave < 2) g.with({}, () => {
    const half = WIDE / 2, off = (q, k) => add(q.p, q.n, k * half), all = V.wave.filter((_, i) => i % 6 === 0).map((q, i, l) => { const d = unit(sub(l[Math.min(i + 1, l.length - 1)].p, l[Math.max(i - 1, 0)].p)); return { p: q.p, n: perp([-d[0], -d[1]]) }; }), end = V.wave.at(-1).T, T0 = phase(s.wave, 1, 1.62) * end, T1 = phase(s.wave, 0.38, 1) * end, part = all.filter((_, i) => { const T = V.wave[i * 6].T; return T >= T0 && T <= T1; }); if (part.length < 2) return; // crests march in from the right and out to the left
    g.with({ blend: "screen" }, () => g.poly([...part.map((q) => off(q, -1)), ...part.map((q) => off(q, 1)).reverse()], { fill: look.light, alpha: 0.2 }));
    const gap = 11.5, run = (t * 7) % gap; for (let T = run; T < end; T += gap) { const edge = Math.min(T - T0, T1 - T); if ((T0 > 0 || T1 < end) && edge <= 0) continue; const q = waveAt(V.wave, T); g.line([off(q, -1), off(q, 1)], { stroke: look.light, thick: 2.5, cap: "round", alpha: T0 > 0 || T1 < end ? clamp(edge / 40) : 1 }); }
    // the same stretch of time, measured along the top ends and along the bottom ends
    const mid = end / 2, span = range(25, (i) => waveAt(V.wave, mid + lerp(-46, 46, i / 24)));
    const told = phase(near1, 0.75, 1); if (told > 0) for (const k of [-1.32, 1.32]) { const l = span.map((q) => off(q, k)), c = k > 0 ? mix(look.enamel, look.light, 0.25) : look.glass; g.with({ alpha: told }, () => g.arrow(l.at(-3), l.at(-1), { stroke: c, width: 3.4, head: 16 }).line(l.slice(0, -2), { stroke: c, width: 3.4, cap: "butt" }).circle(l[0], 1.3, { fill: c })); }
  });
  if (x0 < 60) g.with({}, () => { g.shadow([-3, 1], 26, 4, 0.6); g.with({ at: [1, 0], scale: SY }, () => walker(g, look)); });
}
