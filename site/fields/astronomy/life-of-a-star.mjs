import { TAU, add, clamp, hash, lerp, noise2, phase, polar, rad, range, smooth, spread, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { earth, star } from "./parts.mjs";
import { calm } from "./_calm.mjs";

// The whole life is one bundle of lines. Along it runs time, across it the width of the star, and every line is one layer of its gas, followed from the cloud to the end.
// Time: 60 to 150 units (yr) are a billion years from birth until the fuel runs out. The star now is 56 units in radius. The cloud before and the ending after are stretched, and widths are squeezed.
const R0 = 56, C0 = 640, END = 430, LAST = END * 1.35, CORE = 0.36, BORN = 0.89, DIES = 1.37, swell = (x, xe) => BORN + (DIES - BORN) * Math.min(1, xe / 200) ** 2 * clamp(x / xe) ** 1.9; // how wide a star like the Sun is at birth and when its fuel runs out, in today's Suns (Schroeder and Smith 2008); 1 today. A life too short to see on the ruler shows no growth, or it would be a step

// ---- Stars of other weights (in Suns): how long the fuel lasts in billions of years, how wide they are and how hot outside. Schaller and others 1992; Baraffe and others for the lightest.
const TABLE = [[0.5, 120, 0.52, 3800], [0.8, 22, 0.8, 4900], [1, 10, 1, 5750], [1.25, 4.9, 1.25, 6400], [1.5, 2.7, 1.55, 7200], [2, 1.12, 1.85, 9000], [3, 0.35, 2.3, 12000], [5, 0.094, 3, 17000], [7, 0.043, 3.6, 20500], [10, 0.022, 4.4, 25000], [15, 0.0116, 5.6, 31000], [20, 0.0081, 6.6, 35000], [25, 0.0064, 7.4, 38000], [40, 0.0043, 10, 43000]];
function born(m) { const M = 10 ** m; let i = 0; while (i < TABLE.length - 2 && M > TABLE[i + 1][0]) i++; const A = TABLE[i], B = TABLE[i + 1], u = clamp(Math.log(M / A[0]) / Math.log(B[0] / A[0])), of = (k) => Math.exp(lerp(Math.log(A[k]), Math.log(B[k]), u)); return { M, life: of(1), wide: R0 * of(2) ** 0.6, hot: of(3) }; }
const tint = (look, T) => { const stops = [[3400, mix(look.rust, look.sun, 0.35)], [4900, look.sun], [5750, mix(look.sun, look.light, 0.55)], [7200, look.light], [9500, look.cream], [17000, mix(look.cream, look.sea, 0.3)], [43000, mix(look.cream, look.sea, 0.52)]]; let i = 0; while (i < stops.length - 2 && T > stops[i + 1][0]) i++; return mix(stops[i][1], stops[i + 1][1], clamp((T - stops[i][0]) / (stops[i + 1][0] - stops[i][0]))); };

// ---- How a cloud falls in: free fall, slow at first and then all at once. Share of its first width left after share t of the time.
const FALL = range(201, (i) => { const t = i / 200; let b = t * 1.2; for (let k = 0; k < 20; k++) { const f = (2 / Math.PI) * (b + 0.5 * Math.sin(2 * b)) - t, d = (4 / Math.PI) * Math.cos(b) ** 2 + 0.02; b = clamp(b - f / d, 0, Math.PI / 2); } return Math.cos(b) ** 2; });
const fall = (t) => { const x = clamp(t) * 200, i = Math.min(199, Math.floor(x)); return lerp(FALL[i], FALL[i + 1], x - i); };
// ---- One layer after the fuel is gone. k: where it lies, 0 the middle and 1 the surface. The inside closes, the outside opens faster and faster, and then coasts away.
const after = (k, v) => { if (k < CORE) return Math.max(0, 1 - 1.004 * smooth(clamp(v / 0.98)) ** 0.8); const far = lerp(0.9, 6.6, ((k - CORE) / (1 - CORE)) ** 0.7), n = 2.7; return v <= 1 ? 1 + far * v ** n : 1 + far * (1 + n * (v - 1)); };
// ---- A star too heavy for that: every layer thrown straight out, each in its own direction
const BLAST = range(150, (i) => ({ a: rad(lerp(-87, 87, (i + 0.5 * hash(i, 75)) / 149.5)), l: 0.45 + 0.55 * hash(i, 76) ** 0.7, h: hash(i, 77) }));
const LINES = range(47, (i) => (i - 23) / 23), ENDS = [...range(34, (i) => 1 - (1 - i / 33) ** 1.9), ...range(12, (i) => 1 + ((i + 1) / 12) ** 1.6 * 0.62)];

// ---- The cloud, face on: gas that swirls as it falls, traced through a field of slow eddies
const SWIRL = range(700, (i) => { const r = 0.12 + 0.98 * Math.sqrt(hash(i, 1)), a = hash(i, 2) * TAU; let p = polar(r, a), go = [-Math.cos(a) - 0.6 * Math.sin(a), -Math.sin(a) + 0.6 * Math.cos(a)]; const pts = [p]; for (let j = 0; j < 46; j++) { const q = (x, y) => noise2(x * 2.3 + 9, y * 2.3 + 4, 5) + 0.5 * noise2(x * 5.1, y * 5.1, 8), e = 0.01, gx = (q(p[0], p[1] + e) - q(p[0], p[1] - e)) / (2 * e), gy = -(q(p[0] + e, p[1]) - q(p[0] - e, p[1])) / (2 * e), l = Math.hypot(p[0], p[1]) || 1, f = 0.42 * clamp(l * 2.2), v = [gx * f - (p[0] / l) * 0.62 - (p[1] / l) * 0.42, gy * f - (p[1] / l) * 0.62 + (p[0] / l) * 0.42], n = Math.hypot(...v) || 1; go = [go[0] * 0.8 + (v[0] / n) * 0.2, go[1] * 0.8 + (v[1] / n) * 0.2]; const m = Math.hypot(...go) || 1, step = 0.0092 * Math.min(1, l * 9); p = [p[0] + (go[0] / m) * step, p[1] + (go[1] / m) * step]; if (l > 1.12) break; pts.push(p); } return { pts, r, h: hash(i, 3) }; });
const MOTES = range(520, (i) => ({ p: polar(1.15 * hash(i, 11) ** 0.62, hash(i, 12) * TAU), s: hash(i, 13) }));

const study = {
  ask: "What happens to a star when its fuel runs out?",
  // cloud: its radius. r: the star's radius as a power of ten, in Suns. run: how far along the bundle the star has come. back: how much of the bundle before its birth is shown
  opening: { m: 0, yr: 60, cut: 0, cloud: 900, lit: 0, r: 0, run: 0, back: 0, trail: 0, push: 0, pull: 0, fuel: 1, core: 0.25, ruler: 0, ball: 0, old: 0, ring: 0, ember: 0 },
  frame: [-560, -400, 1120, 700], tall: [-420, -620, 840, 1080],
  title: { at: "tc", set: { cloud: 0, yr: 92, run: 920 + LAST, back: 1, trail: 1, ember: 1 }, room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1], frame: [-650, -700, 2200, 1230], tall: [-480, -640, 960, 2000], low: { frame: [-1121, -1273, 3143, 1757] } },
  beats: [
    { say: "A cloud of cold gas drifts between the stars. Its own weight begins to pull it together.", at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: {}, frame: [-800, -560, 1600, 1000], tall: [-420, -640, 840, 1400] },
    { say: "The tighter it packs, the hotter it gets, and it starts to glow. In the end the middle is hot enough to turn hydrogen into helium. Now it is a star.", at: "r", set: { cloud: 200, lit: 1, ball: 1, cut: 1 }, room: [0, 0, 0.6, 1], frame: [-225, -205, 450, 410], tall: [-215, -270, 430, 540] },
    { say: "Its weight presses in from all sides. The heat of its middle presses out exactly as hard, so the star keeps its size.", at: "l", set: { cloud: 60, lit: 1, ball: 1, cut: 1, push: 1, pull: 1 }, room: [0.36, 0, 1, 1], frame: [-57, -57, 114, 114], tall: [-55, -64, 110, 128] },
    { say: "Let time run on, and the star draws a trail as wide as itself. For 10 billion years a star like the Sun changes slowly, a little wider and brighter all the time. The Sun is not halfway yet.", at: "bl", set: { cloud: 0, lit: 1, ball: 1, trail: 1, run: 600, ruler: 1 }, frame: [-78, -124, 762, 272], tall: [-196, -76, 392, 766] },
    { say: "Then its middle\nruns out of fuel.", size: "l", at: "r", set: { cloud: 0, lit: 1, ball: 1, trail: 1, run: 600, cut: 1, fuel: 0, core: 0.2, pull: 1, push: 0 }, frame: [487, -88, 196, 176], tall: [-81, 507, 162, 186] },
    { say: "With nothing to hold it up, the middle falls in and gets hotter than ever. That heat swells the outside to as much as 256 times the Sun's width, past the path Earth takes now. These sizes are true.", at: "l", set: { cloud: 0, lit: 1, ball: 1, r: Math.log10(256), run: 1030, fuel: 0, core: 0.02, old: 1 }, room: [0.36, 0, 1, 1], tallRoom: [0, 0.06, 1, 0.8], frame: [-16100, -11500, 23000, 23000], tall: [-15600, -10400, 25000, 25000] },
    { say: "The outside is now so far from the middle that the star can't hold it. It drifts off into space, glowing.", at: "r", set: { cloud: 0, lit: 1, r: Math.log10(256), yr: 150, run: 1930, fuel: 0, core: 0.02, ring: 1, ember: 1 }, room: [0, 0, 0.62, 1], tallRoom: [0, 0, 1, 0.8], frame: [-24500, -31500, 60000, 63000], tall: [-32000, -36000, 68000, 72000] },
    { say: "What stays behind is a white ember not much bigger than Earth, with half the weight of the Sun packed into it. It has no fuel left, so all it does is cool.", at: "r", set: { cloud: 0, lit: 1, yr: 150, run: 1930, fuel: 0, ring: 1, ember: 1 }, frame: [1928.92, -1.08, 3.42, 2.16], tall: [-1.0, 1928.7, 2.0, 3.3] },
    { say: "Here is the whole life, with both ends stretched and the widths squeezed to fit. A star's weight never stops pulling. When its middle is used up it falls in, the fuel around it burns fiercely, and the outside blows away.", at: "bl", set: { cloud: 0, lit: 1, yr: 150, run: 1500 + LAST, back: 1, trail: 1, fuel: 0, ember: 1, ruler: 1 }, frame: [-640, -520, 2800, 1040], tall: [-500, -640, 1000, 2840] },
  ],
  play: { say: "Pull the edge to make the star heavier from birth. Find the weight where it stops leaving an ember and explodes.", at: "bl", set: { m: 0.12 }, frame: [-640, -640, 2700, 1160], tall: [-500, -1330, 1000, 3200] },
  handles: [{ key: "m", min: Math.log10(0.5), max: Math.log10(40), label: "Weight of the star at birth", from: 10, value: (s) => { const q = born(s.m); return `${suns(q.M)}. Its fuel lasts ${years(q.life)}. ${ending(q)}`; }, at: (s, env) => { const p = [-6, -born(s.m).wide]; return env.tall ? turn(p, Math.PI / 2) : p; } }],
  draw(g, s, env) {
    const { look } = env, [x0, y0, x1, y1] = env.view, wide = s.ball > 0 && !s.back && s.r < 1; if (wide) s = { ...s, run: Math.max(0, Math.min(s.run, (env.tall ? y1 - 0.16 * (y1 - y0) : x1 - 0.03 * (x1 - x0)) - 72)) }; // the star never runs off the page ahead of us
    if (s.back > 0 && s.back < 1) s = { ...s, run: Math.min(s.run, env.tall ? y1 - lerp(0.34, 0.14, s.back) * (y1 - y0) : x1 - 0.04 * (x1 - x0)) };
    const T = env.tall ? (p) => [-p[1], p[0]] : (p) => p, here = T([s.back >= 1 ? born(s.m).life * s.yr + LAST : s.run, 0]);
    g.flood(look.ground); calm(g, look, study, { n: 190 });
    if (s.cloud > 0) cloud(g, look, s);
    if (s.trail > 0) bundle(g, look, s, env, T);
    if (s.ring > 0 && !s.back && g.px > 3) nebula(g, look, s, here);
    if (s.ember > 0) ember(g, look, s, env, here, 1 - phase(10 ** s.m, 7, 8.2));
    if (s.ball > 0) ball(g, look, s, env, here);
  },
  notes: {
    answer: "A star is held up by the heat of its middle. When the fuel runs out in a star like the Sun, the middle falls in and gets hotter, which swells the star into a red giant and drives its outside away. It leaves a white ember, called a white dwarf. A star that starts with about eight times the Sun's weight or more usually explodes.",
    meet: [
      ["Betelgeuse", "The red star in Orion's shoulder is already swollen. It is heavy enough to explode, probably within about 100,000 years."],
      ["The Ring Nebula", "A small telescope shows it as a gray smoke ring in Lyra. It is the outside of a dying star, still drifting away from the ember in the middle."],
      ["Next to Sirius", "The brightest star at night has a white ember circling it, too faint to see without a telescope. It is about as big as Earth and as heavy as the Sun."],
      ["Your blood", "The iron in it, like the oxygen you breathe, was made inside stars and scattered when they died."],
    ],
    number: ["256×", "How wide the Sun may be as a red giant, compared with today. Other estimates run lower, from about 170 times."],
    wrong: ["The Sun will end in an explosion.", "It is about eight times too light for that. It will swell, lose its outside and leave an ember."],
    about: { name: "Stellar evolution", wiki: "https://en.wikipedia.org/wiki/Stellar_evolution" }, see: ["astronomy/fusion", "color/glowing-heat", "motion/terminal-velocity", "spacetime/gravitational-waves"],
  },
};
export default study;

// Where the ending changes: stars of about eight Suns and more explode (Smartt 2009: 8, give or take 1; here every star whose label says 8), and past about 25 a black hole is left. None below 0.8 Suns has had time to run out.
const EXPLODES = 7.5, HOLE = 24.5, YOUNG = 0.795;
const suns = (M) => (M < 1.75 ? `${(Math.round(M * 10) / 10).toFixed(1).replace(".0", "")} ${M > 0.95 && M < 1.05 ? "Sun" : "Suns"}` : `${Math.round(M)} Suns`);
const years = (l) => { const y = l * 1000; return l >= 1.05 ? `about ${l > 30 ? Math.round(l / 10) * 10 : Math.round(l)} billion years` : y > 950 ? "about 1 billion years" : `about ${y >= 100 ? Math.round(y / 50) * 50 : y >= 20 ? Math.round(y / 10) * 10 : Math.round(y)} million years`; };
const ending = (q) => (q.M < YOUNG ? "That is longer than the universe has existed, so no star this light has died of old age yet." : q.M < EXPLODES ? "It ends as a white ember about as big as Earth." : q.M < HOLE ? "It usually explodes and leaves a neutron star, a ball about 20 kilometers wide." : "It often leaves a black hole.");

function cloud(g, look, s) {
  const R = s.cloud, cold = mix(look.sea, look.cream, 0.42), warm = s.lit, dim = phase(R, 58, 130) * (1 - phase(s.trail, 0, 0.3));
  g.glow([0, 0], R * 0.95, look.sea, 0.32 * dim).glow([0, 0], R * 0.42, mix(look.rust, look.sun, 0.5), 0.55 * dim);
  // eddies, brighter toward the knot in the middle
  for (const [a, b, c, w, al] of [[0.62, 9, cold, 0.9, 0.5], [0.34, 0.62, mix(cold, look.light, 0.45), 1.1, 0.7], [0, 0.34, mix(look.sun, look.light, 0.5), 1.3, 0.9]]) for (const h of [0, 1]) g.line(SWIRL.filter((q) => q.r >= a && q.r < b && (q.h > 0.5) === !!h).map((q) => q.pts.map((p) => [p[0] * R, p[1] * R])), { stroke: c, width: w * (h ? 1.35 : 0.9), alpha: al * (h ? 1 : 0.55) * dim });
  MOTES.forEach((q) => g.dot([q.p[0] * R, q.p[1] * R], 0.6 + 1.3 * q.s ** 4, q.s > 0.7 ? look.light : look.cream, { alpha: (0.3 + 0.6 * q.s) * dim }));
  if (warm < 1) { const k = 1 - warm; g.glow([0, 0], R * 0.13, look.light, 0.9 * k); }
}

/** The star at the tip of its trail: a ball cut open, with its weight pressing in and its heat pressing out. */
const GAS = 0.72, CELLS = 24, NEEDLES = range(252, (i) => { const a = ((i + 0.4 * hash(i, 93)) / 252) * TAU, r = GAS - 0.08 * hash(i, 94) ** 2; return [polar(r, a - 0.0056), polar(0.34 + 0.2 * hash(i, 91) ** 1.5, a), polar(r, a + 0.0056)]; });
const ROLLS = range(CELLS, (i) => [1, 0.76, 0.52, 0.28].map((m) => range(25, (j) => { const h = (j / 24) * TAU, c = Math.cos(h), n = Math.sin(h), p = lerp(0.55, 1, 1 - m); return polar((0.975 + GAS) / 2 + 0.112 * m * Math.sign(n) * Math.abs(n) ** p, ((i + 0.5 + 0.47 * m * Math.sign(c) * Math.abs(c) ** p) / CELLS) * TAU); }))).flat();
// A giant boils. Lines of gas run around its few huge cells, traced on the flat and then bent over the ball
const heave = (x, y) => noise2(x * 1.5 + 3, y * 1.5 + 7, 21) + 0.42 * noise2(x * 3.9, y * 3.9, 22), over = (p) => { const l = Math.hypot(...p) || 1, r = Math.sin(Math.min(l, Math.PI / 2)); return [(p[0] / l) * r, (p[1] / l) * r]; };
const BOIL = range(1050, (i) => { let p = polar(1.56 * Math.sqrt((i + 0.5) / 1050), i * 2.39996); const pts = [over(p)], hot = heave(...p); for (let j = 0; j < 26; j++) { const e = 0.01, gx = heave(p[0], p[1] + e) - heave(p[0], p[1] - e), gy = heave(p[0] - e, p[1]) - heave(p[0] + e, p[1]), n = Math.hypot(gx, gy) || 1; p = [p[0] + (gx / n) * 0.02, p[1] + (gy / n) * 0.02]; pts.push(over(p)); } return { pts, hot, h: hash(i, 35) }; }).sort((a, b) => b.hot - a.hot);
const spread_out = (list, n, gap) => { const got = []; for (const q of list) if (got.length < n && got.every((o) => Math.hypot(o[0] - q.pts[0][0], o[1] - q.pts[0][1]) > gap)) got.push(q.pts[0]); return got; }, BRIGHT = spread_out(BOIL.slice(0, 420), 13, 0.24), DULL = spread_out([...BOIL].reverse().slice(0, 420), 13, 0.24);
function ball(g, look, s, env, at) {
  const big = clamp(s.r / 2.4), R = R0 * 10 ** s.r * lerp(swell(s.run, 10 * s.yr), 1, clamp(s.r)), k = s.ball, red = mix(look.rust, look.sun, 0.12), bare = big > 0.5 ? 1 - phase(k, 0, 0.9) : 0, skin = (v) => mix(mix(v, shade(red, -0.05), smooth(clamp(s.r / 1.1))), shade(look.light, 0.3), bare), open = 1 - phase(s.r, 0, 0.5), a = clamp(k * 3), q = R / g.px;
  g.glow(at, R * 2.5, mix(look.sun, look.rust, big), 0.5 * s.lit * k).glow(at, R * 1.5, mix(look.light, look.rust, big), 0.45 * s.lit * k);
  if (s.lit <= 0) return;
  const r = R * phase(k, 0, 1);
  g.circle(at, r, { fill: g.radial(at, r, [[0, skin(mix(look.light, look.cream, 0.4))], [0.45, skin(mix(look.sun, look.light, 0.45))], [0.82, skin(mix(look.sun, look.rust, 0.12))], [1, mix(skin(mix(look.sun, look.rust, 0.5)), shade(look.rust, -0.45), big)]]), stroke: look.edge, width: 1.2, alpha: a });
  if (big > 0.2 && q > 60) { // a giant boils in a few huge cells
    const v = phase(big, 0.35, 1) * (1 - bare), G = R * phase(k, 0, 1), put = (l) => l.map((p) => [at[0] + p[0] * G * 0.995, at[1] + p[1] * G * 0.995]);
    if (v > 0) g.with({ clip: range(97, (i) => polar(G, (i / 96) * TAU, at)) }, () => {
      for (const [list, c, al] of [[DULL, shade(look.rust, -0.55), 0.6], [BRIGHT, mix(look.sun, look.light, 0.25), 0.7]]) put(list).forEach((p, i) => { const m = G * (0.24 + 0.16 * hash(i, 36)); g.circle(p, m, { fill: g.radial(p, m, [[0, alpha(c, al * v)], [0.45, alpha(c, al * 0.5 * v)], [1, alpha(c, 0)]]) }); });
      BOIL.forEach((q, i) => { q.lot ??= i < 380 ? 0 : i > 670 ? 2 : 1; });
      for (const [lot, c, al] of [[2, shade(look.rust, -0.62), 0.62], [1, shade(look.rust, -0.42), 0.5], [0, mix(look.sun, look.light, 0.55), 0.62]]) for (const h of [0, 1]) g.line(BOIL.filter((q) => q.lot === lot && (q.h > 0.6) === !!h).map((q) => put(q.pts)), { stroke: c, width: h ? 1.9 : 1, alpha: al * v });
      g.circle(at, G, { fill: g.radial(at, G, [[0, alpha(look.edge, 0)], [0.72, alpha(look.edge, 0)], [0.93, alpha(shade(look.rust, -0.75), 0.42 * v)], [1, alpha(shade(look.rust, -0.8), 0.72 * v)]]) });
    });
  }
  const cut = phase(s.cut, 0, 1) * open; if (cut > 0 && q > 12) face(g, look, s, at, R, q, 0.972 * cut, a);
  if (s.old > 0 && !env.thumb) { // sizes are true here: the star as it was, and the path of Earth
    const v = phase(s.old, 0.7, 1), O = R * (215 / 256), dir = env.tall ? rad(-104) : rad(202), dot = polar(R * 1.13, dir, at); if (v > 0) {
      g.circle(at, O, { stroke: look.cream, width: 1.3, dash: [2, 7], alpha: 0.9 * v }); const e = polar(O, dir, at); g.circle(e, 4 * g.px, { fill: look.sea, stroke: look.cream, width: 1.2, alpha: v });
      g.glow(dot, 16 * g.px, look.light, 0.7 * v).circle(dot, Math.max(R0, 1.6 * g.px), { fill: look.light, alpha: v });
      g.label("the Sun now", add(dot, env.tall ? [12 * g.px, 4 * g.px] : [-12 * g.px, 20 * g.px]), { size: 15, anchor: env.tall ? "start" : "end", color: look.cream, alpha: v }); g.label("Earth's path now", polar(O * (env.tall ? 0.9 : 0.95), dir + (env.tall ? 0.04 : -0.13), at), { size: 15, anchor: env.tall ? "middle" : "start", color: shade(look.cream, 0.5), halo: shade(look.rust, -0.3), alpha: v });
    }
  }
}

/** The star cut open. The cut widens from the middle like an iris. Dark arrows are its weight and pale ones its heat, and each is as long as the push it stands for. */
function face(g, look, s, at, R, q, wide, a) {
  const rust = look.rust, c = R * s.core, ash = shade(look.moon, -0.34), hub = (v) => mix(ash, v, s.fuel), fine = phase(q, 45, 130), warm = (v) => mix(shade(rust, -0.3), v, 0.35 + 0.65 * s.fuel), out = (list) => list.map((l) => l.map((p) => [at[0] + p[0] * R, at[1] + p[1] * R]));
  const ring = range(97, (i) => polar(R * wide, (i / 96) * TAU, at));
  g.with({ clip: ring }, () => {
    g.circle(at, R, { fill: g.radial(at, R, [[0, warm(look.light)], [s.core, warm(mix(look.sun, look.light, 0.4))], [0.42, warm(mix(look.sun, rust, 0.22))], [GAS - 0.02, shade(rust, -0.06)], [GAS + 0.01, shade(rust, -0.26)], [1, shade(rust, -0.42)]]) });
    if (fine > 0) g.poly(out(NEEDLES), { fill: shade(rust, -0.45), alpha: 0.5 * fine }).line([0.33, 0.39, 0.46, 0.54, 0.63].map((r) => range(73, (i) => polar(R * r, (i / 72) * TAU, at))), { stroke: shade(rust, -0.5), width: 0.8, alpha: 0.4 * fine }).line(out(ROLLS), { stroke: mix(rust, look.sun, 0.5), width: 0.9, alpha: 0.6 * fine });
    if (s.fuel > 0) g.glow(at, c * 2.6, look.light, 0.75 * s.fuel);
    // the two pushes pass between each other. When the heat is gone the weight reaches all the way in
    const N = 14, dart = (f, r0, r1, k) => { const d = [Math.cos(f), Math.sin(f)], P = (r, w) => [at[0] + R * (d[0] * r - d[1] * w), at[1] + R * (d[1] * r + d[0] * w)], l = r1 - r0, b = r1 - Math.sign(l) * 0.13 * Math.min(1, Math.abs(l) / 0.3); return [P(r0, 0.036 * k), P(lerp(r0, b, 0.95), 0.015 * k), P(b - Math.sign(l) * 0.012, 0.046 * k), P(r1, 0), P(b - Math.sign(l) * 0.012, -0.046 * k), P(lerp(r0, b, 0.95), -0.015 * k), P(r0, -0.036 * k)]; };
    const inner = lerp(0.345, s.core + 0.035, (1 - s.push) * (1 - s.fuel));
    if (s.pull > 0.02) g.poly(range(N, (i) => dart(((i + 0.5) / N) * TAU, 0.965, lerp(0.965, inner, s.pull), clamp(s.pull * 4))), { fill: shade(look.ground, -0.25), stroke: mix(rust, look.sun, 0.55), width: 0.9 });
    if (s.push > 0.02) g.poly(range(N, (i) => dart((i / N) * TAU, s.core + 0.012, lerp(s.core + 0.012, s.core + 0.632, s.push), clamp(s.push * 4))), { fill: shade(look.cream, 0.55), stroke: shade(rust, -0.5), width: 0.9 });
    g.circle(at, c, { fill: g.radial(at, c, [[0, hub(shade(look.cream, 0.8))], [0.6, hub(shade(look.light, 0.35))], [1, mix(shade(ash, -0.4), mix(look.light, look.sun, 0.5), s.fuel)]]), stroke: shade(rust, -0.55), width: 1.3 });
  });
  g.line(ring, { stroke: look.edge, thick: 0.02 * R, alpha: 0.7 * a }).line(ring, { stroke: mix(look.sun, look.light, 0.75), thick: 0.0095 * R, alpha: a });
}

/** The outside, drifting off: rust where hydrogen glows, blue-green nearer the hot ember, with knots of gas that trail away from it. */
const HAIR = range(760, (i) => ({ a: ((i + 0.8 * spread(i, 41)) / 760) * TAU, r: hash(i, 42), l: hash(i, 43), h: hash(i, 44) })), KNOTS = range(120, (i) => ({ a: ((i + 0.7 * spread(i, 45)) / 120) * TAU, r: hash(i, 46), l: hash(i, 47) }));
function nebula(g, look, s, at) {
  const G = R0 * 256, k = s.ring, hole = G * lerp(0, 0.98, phase(k, 0.02, 0.9)), out = G * lerp(1, 2.05, phase(k, 0, 1)), wob = (a) => 1 + 0.05 * Math.sin(2 * a + 0.7) + 0.022 * Math.sin(5 * a + 1) + 0.012 * Math.sin(11 * a), red = mix(look.rust, look.sun, 0.12), teal = mix(look.sea, look.cream, 0.32), solid = 1 - phase(k, 0.1, 0.95);
  const h = hole / out, near = phase(g.px, 3, 14); const rim = out * lerp(0.99, 1.05, phase(k, 0, 0.3)); g.circle(at, rim, { fill: g.radial(at, rim, [[0, alpha(teal, 0.08 * near)], [clamp(h * 0.86, 0, 0.97), alpha(teal, lerp(0.95, 0.26, k) * near)], [clamp(h + 0.07, 0.01, 0.98), alpha(mix(red, look.sun, 0.45), lerp(0.98, 0.5, k))], [clamp(h + 0.24, 0.02, 0.985), alpha(red, lerp(0.98, 0.42, k))], [0.99, alpha(shade(red, -0.3), lerp(0.98, 0.05, k))], [1, alpha(red, 0)]]) });
  if (solid > 0) g.circle(at, out, { stroke: shade(look.rust, -0.3), width: 1.2, alpha: solid });
  const show = phase(k, 0.15, 0.8);
  for (const [n, c, w] of [[0, look.sun, 1.1], [1, mix(look.rust, look.cream, 0.25), 0.9], [2, teal, 1]]) g.line(HAIR.filter((_, i) => i % 3 === n).map((q) => { const v = wob(q.a), r0 = (n === 2 ? lerp(hole * 0.72, hole * 1.12, q.r) : lerp(hole * 1.02, out * 0.92, q.r ** 1.3)) * v, l = out * (0.03 + 0.12 * q.l) * show; return range(6, (j) => polar(r0 + (l * j) / 5, q.a + 0.0035 * Math.sin(j * 1.1 + q.h * 9), at)); }), { stroke: c, width: w, alpha: 0.75 * show });
  g.line([0.9, 1.02, 1.3, 1.52, 1.8, 1.97].map((m) => range(181, (j) => { const a = (j / 180) * TAU; return polar(lerp(hole, out, (m - 0.9) / 1.1) * wob(a) * (1 + 0.006 * Math.sin(13 * a + m * 9)), a, at); })), { stroke: mix(look.sun, look.cream, 0.4), width: 0.8, alpha: 0.26 * show });
  for (const q of KNOTS) { const r = lerp(hole * 0.86, hole * 1.14, q.r) * wob(q.a), p = polar(r, q.a, at), w = out * 0.0065 * (0.6 + q.l), e = polar(r + out * (0.09 + 0.12 * q.l) * show, q.a, at), n = [-Math.sin(q.a) * w, Math.cos(q.a) * w]; if (show > 0) { g.poly([add(p, n), e, add(p, n, -1)], { fill: g.linear(p, e, [[0, alpha(shade(look.rust, 0.1), 0.85 * show)], [1, alpha(look.rust, 0)]]) }); g.circle(p, w, { fill: shade(look.sun, 0.35), alpha: show }); } }
}

/** What is left: a ball 0.0133 of the Sun's width across. Drawn to one scale with Earth. */
function ember(g, look, s, env, at, left) {
  if (left <= 0) return;
  const r = R0 * 0.0133, q = r / g.px, small = 1 - phase(q, 3, 14);
  const lean = clamp(Math.log(60 / g.px) / Math.log(60 / 0.12)), mid = Math.sin(Math.PI * lean); // leaning in toward it, its glare grows
  const glare = Math.sin(Math.PI * clamp(Math.log(60 / g.px) / Math.log(60 / 0.009))) * (1 - phase(q, 14, 90)) * s.ring * (1 - phase(s.back, 0, 0.7)); if (glare > 0.004) { g.glow(at, 420 * g.px, mix(look.cream, look.sea, 0.45), 0.55 * glare).line(range(90, (i) => { const a = ((i + 0.5 * spread(i, 91)) / 90) * TAU, l = 40 + 300 * hash(i, 92) ** 2; return [polar(16 * g.px, a, at), polar((16 + l * glare) * g.px, a, at)]; }), { stroke: g.radial(at, 340 * g.px, [[0, alpha(look.cream, 0.8)], [1, alpha(look.cream, 0)]]), width: 1, alpha: glare }); }
  if (small > 0) star(g, look, at, { size: Math.max(3.4 + 7 * mid, Math.min(q, 14)), rays: (30 + (env.tall ? 18 : 40) * mid) * small * clamp(s.ember * 2), color: shade(look.cream, 0.5), glow: 0.9 * small * left, alpha: clamp(s.ember * 4) * left });
  if (q < 3) return;
  const ice = mix(look.cream, look.sea, 0.16), v = 1 - small; g.glow(at, r * 3.4, mix(look.cream, look.sea, 0.35), 0.5 * v).glow(at, r * 1.7, look.cream, 0.6 * v);
  g.circle(at, r, { fill: g.radial(at, r, [[0, shade(look.cream, 0.95)], [0.55, shade(ice, 0.55)], [0.86, ice], [1, mix(look.cream, look.sea, 0.42)]]), stroke: look.edge, width: 1.2, alpha: v });
  g.line([0.985, 0.965, 0.94, 0.905, 0.86, 0.8, 0.72].map((f) => range(97, (j) => polar(r * f, (j / 96) * TAU, at))), { stroke: mix(look.sea, look.cream, 0.25), width: 0.8, alpha: 0.42 * v });
  const e = R0 * 0.00917, p = add(at, env.tall ? [0, r * 2.35] : [r * 2.2, r * 0.1]), w = space(g, { pitch: 14, at: p, scale: e / 100 }); earth(w, look, { sun: env.tall ? [0, -2e5, 9e5] : [-1e6, -3e5, 1e5], spin: 110, night: 0.8, alpha: v }); w.done();
}

/** The whole life as a bundle of lines, each one a layer of the star. */
function bundle(g, look, s, env, T) {
  const q = born(s.m), GYR = s.yr, xe = q.life * GYR, W = q.wide, e = phase(q.M, 7, 8.2), hole = phase(q.M, 23, 26), C = 430 * (1 + 0.05 * s.m), hue = tint(look, q.hot), [x0, y0, x1, y1] = env.view, near = env.tall ? y0 : x0, wide = env.tall ? y1 - y0 : x1 - x0, limit = near + wide * 1.05, L = -C0 * s.back, run = s.back >= 1 ? 1e6 : s.run + 4000 * phase(s.back, 0.86, 1);
  const Y = (k, x) => { const m = Math.abs(k); if (x <= 0) { const c = fall((x + C0) / C0), w = 1 + 0.07 * (1 - m * 0.4) * Math.sin(x * 0.012 + k * 9) * c; return k * lerp(W * BORN, C * w, c); } if (x <= xe) return k * W * swell(x, xe); return k * W * swell(xe, xe) * after(m, (x - xe) / END); };
  const xs = [...(s.back > 0 ? range(45, (i) => lerp(-C0, 0, 1 - (1 - i / 44) ** 1.5)) : []), 0.01, Math.min(xe, 1e5), ...range(6, (i) => (Math.min(xe, 1e4) * (i + 1)) / 7), ...(xe > limit ? [limit + 300] : []), ...ENDS.map((v) => xe + v * END)].sort((a, b) => a - b).filter((x) => x >= L - 1 && x <= Math.min(run, limit + 400)); if (run < 1e6 && run > (xs.at(-1) ?? 0)) xs.push(run);
  if (xs.length < 2) return;
  const span = (stops) => { const q = [...stops].sort((a, b) => a[0] - b[0]), a = q[0][0], b = q.at(-1)[0]; return g.linear(T([a, 0]), T([b, 0]), q.map(([x, c]) => [clamp((x - a) / (b - a)), c])); };
  const cold = mix(look.sea, look.cream, 0.42), red = mix(look.rust, look.sun, 0.15), hot = mix(look.cream, look.sea, 0.12), blast = mix(red, mix(look.cream, look.sea, 0.35), e), gone = xe + END * 1.6, t = s.back > 0 && s.lit > 0 ? phase(s.trail, 0.2, 0.42) : clamp(s.trail * 8), calmly = 1 - phase(q.M, 7, 7.7);
  // the body of the star behind the lines: warm all along, brighter in the middle where the fuel is
  const area = (k, from, to) => { const u = xs.filter((x) => x >= from && x <= to); return [...u.map((x) => T([x, -Y(k, x)])), ...[...u].reverse().map((x) => T([x, Y(k, x)]))]; }, solid = Math.min(run, xe + END);
  if (s.back > 0) g.poly(area(1, -C0, 0), { fill: span([[-C0, alpha(look.sea, 0)], [-C0 * 0.3, alpha(look.sea, 0.16)], [0, alpha(hue, 0.4)]]), alpha: t });
  const alone = 1 - phase(s.back, 0, 0.3), until = Math.min(run, xe); // on its own page the trail glows, begins round, and keeps the shape of the star at every billion years
  if (alone > 0) for (let x = 0; x <= until; x += W * 1.4) g.glow(T([x, 0]), W * 3, mix(hue, look.sun, 0.5), 0.13 * alone * t * clamp((until - x) / W + 0.3));
  g.with({ alpha: t }, () => {
    // round like a rope: hot down the middle, darker at the sides
    const edge = shade(mix(hue, look.rust, 0.55 * (1 - phase(q.hot, 6500, 15000))), -0.34), body = mix(hue, edge, 0.2), hub = mix(hue, shade(look.cream, 0.75), 0.72), D = W * 1.22, w0 = W * BORN, horn = mix(look.ground, blast, 0.62), across = g.linear(T([0, -D]), T([0, D]), [[0, edge], [0.16, mix(edge, body, 0.65)], [0.34, body], [0.5, hub], [0.66, body], [0.84, mix(edge, body, 0.65)], [1, edge]]);
    if (alone > 0) g.poly(range(37, (i) => { const f = Math.PI / 2 + (i / 36) * Math.PI; return T([w0 * Math.cos(f) + 0.5, w0 * Math.sin(f)]); }), { fill: across, alpha: alone }).line(range(37, (i) => { const f = Math.PI / 2 + (i / 36) * Math.PI; return T([w0 * Math.cos(f), w0 * Math.sin(f)]); }), { stroke: hue, width: 1.4, alpha: alone }).line([0.13, 0.3, 0.47, 0.63, 0.78, 0.91].flatMap((k) => [k, -k]).map((k) => [T([-w0 * Math.sqrt(1 - k * k), k * w0]), T([0, k * w0])]), { stroke: alpha(shade(edge, -0.35), 0.75), width: 1, alpha: alone, cap: "butt" });
    g.glow(T([Math.min(xe, limit) / 2, 0]), 1, hue, 0).poly(area(1, 0, Math.min(run, xe + END * 0.5 * calmly)), { fill: across });
    if (run > xe) g.poly(area(1, xe, solid), { fill: span([[xe, alpha(horn, 0)], [xe + END * 0.38, horn], [xe + END * 0.5, horn], [xe + END * lerp(0.6, 1, phase(s.back, 0.55, 0.95)), alpha(horn, 0)], [xe + END, alpha(horn, 0)]]), alpha: calmly }).poly(area(CORE - 0.001, xe, solid), { fill: span([[xe, alpha(shade(look.moon, -0.2), 0)], [xe + END * 0.16, mix(shade(look.moon, -0.2), hub, 0.3)], [xe + END * 0.6, look.cream], [xe + END, shade(look.cream, 0.7)]]), alpha: calmly });
    g.line([0.13, 0.3, 0.47, 0.63, 0.78, 0.91].flatMap((k) => [k, -k]).map((k) => xs.filter((x) => x >= 0 && x <= xe + END * 0.42 * calmly).map((x) => T([x, Y(k, x)]))).filter((l) => l.length > 1), { stroke: span([[0, alpha(shade(edge, -0.35), 0.75 * alone)], [Math.min(40, xe / 2 + 1), alpha(shade(edge, -0.35), 0.75)], [xe, alpha(shade(edge, -0.35), 0.75)], [xe + END * 0.4, alpha(edge, 0)]]), width: 1 });
  });
  const outer = span([[-C0, alpha(cold, 0)], [-C0 * 0.86, alpha(cold, 0.75)], [-C0 * 0.25, mix(cold, hue, 0.4)], [0, alpha(hue, 1 - alone)], [Math.min(60, xe / 3), alpha(hue, 0.3)], [Math.max(xe - 10, xe * 0.7), alpha(hue, 0.3)], [xe + END * 0.3, mix(blast, look.sun, 0.35 * (1 - e))], [xe + END, blast], [xe + END * 1.25, alpha(mix(blast, look.sea, 0.3), 0.7)], [gone, alpha(mix(blast, look.sea, 0.6), 0)]]), inner = span([[-C0, alpha(cold, 0)], [-C0 * 0.86, alpha(cold, 0.75)], [-C0 * 0.25, mix(cold, look.light, 0.5)], [0, alpha(shade(look.light, 0.3), 1 - alone)], [Math.min(60, xe / 3), alpha(look.light, 0.2)], [xe, alpha(look.light, 0.2)], [xe + END * 0.3, alpha(look.cream, 0.6)], [xe + END, shade(look.cream, 0.7)]]);
  LINES.forEach((k, i) => { const m = Math.abs(k), core = m < CORE, stop = calmly < 0.01 ? xe : core ? xe + END * 1.12 : gone, first = -C0 * (1 - 0.16 * hash(i, 61)), pts = xs.filter((x) => x <= stop && x >= first).map((x) => T([x, Y(k, x)])); if (pts.length > 1) g.line(pts, { stroke: core ? inner : outer, width: m > 0.99 ? 1.8 : i % 2 ? 1.25 : 0.85, alpha: t * (m > 0.99 ? 1 : i % 2 ? 0.85 : 0.6), join: "round" }); });
  if (alone > 0) for (let i = 1; i < 10 && i * GYR < until; i++) { const x = i * GYR, r = W * swell(x, xe), bow = (m) => range(31, (j) => { const f = (j / 30 - 0.5) * Math.PI; return T([x + r * m * Math.cos(f), r * Math.sin(f)]); }), v = alone * t * clamp((until - x) / (r * 1.4)); g.line(bow(0.97), { stroke: shade(look.rust, -0.3), width: 1.3, alpha: 0.5 * v }).line(bow(1), { stroke: shade(look.light, 0.4), width: 1, alpha: 0.55 * v }); }
  // birth: the moment it lights
  if (s.back > 0) { const b = T([0, 0]); g.glow(b, W * 2.6, look.light, 0.55 * s.back * t); }
  // what is left behind
  const xl = xe + END * lerp(1.05, 0.12, e); if (run > xl && xl < limit) {
    const P = T([xl, 0]), far = Math.min(run, xe + LAST, limit), px = g.px;
    if (e < 1) g.line([T([xl - 40, 0]), T([far, 0])], { stroke: shade(look.cream, 0.6), width: 2.2, alpha: t * (1 - e) });
    if (e > 0) { // a flash, bits of star thrown clear, and a neutron star that ticks as it turns, or a hole that lets nothing out
      const far = 720 * e, from = (a) => [xe, W * 1.1 * Math.sin(a)], ray = (a, r) => { const o = from(a); return T([o[0] + r * Math.cos(a), o[1] + r * Math.sin(a)]); }, heat = g.radial(P, far, [[0, shade(look.cream, 0.8)], [0.22, look.light], [0.5, look.sun], [0.78, alpha(look.rust, 0.8)], [1, alpha(look.rust, 0)]]);
      g.glow(P, 460 * e, look.sun, 0.5 * e * t).glow(P, 190 * e, shade(look.cream, 0.6), 0.95 * e * t);
      for (const n of [0, 1]) g.line(BLAST.filter((_, i) => i % 2 === n).map((b) => [ray(b.a, 0), ray(b.a, far * b.l)]), { stroke: heat, width: n ? 1.7 : 0.9, alpha: t });
      g.line([0.5, 0.53, 0.72].map((m) => BLAST.map((b) => ray(b.a, far * m * (1 + 0.03 * Math.sin(b.a * 9) + 0.02 * Math.sin(b.a * 23))))), { stroke: mix(look.cream, look.sea, 0.45), width: 1.1, alpha: 0.6 * e * t });
      BLAST.forEach((b) => { const r = far * (0.35 + 0.65 * b.h), z = (0.8 + 2.6 * hash(Math.round(b.h * 1e4), 73) ** 3) * px; g.circle(ray(b.a, r), z, { fill: b.h > 0.6 ? look.sun : look.cream, alpha: (1.05 - b.h * 0.7) * e * t }); });
      if (hole < 1) g.line([P, T([Math.min(far, xe + 900), 0])], { stroke: g.linear(P, T([xe + 900, 0]), [[0, shade(look.cream, 0.8)], [1, alpha(look.sea, 0)]]), width: 3, dash: [3, 9], alpha: e * (1 - hole) * t }), star(g, look, P, { size: 4.5, rays: 40 * e, glow: 1, color: shade(look.cream, 0.8), alpha: e * (1 - hole) });
      if (hole > 0) { const r = 36 * hole; g.glow(P, r * 3, look.sun, 0.7 * hole); g.circle(P, r, { fill: look.edge, stroke: shade(look.light, 0.5), width: 2.6 }); }
    }
  }
  // a ruler with a mark for every billion years
  if (s.ruler > 0) {
    const on = s.ruler * t, tall = env.tall, off = tall ? lerp(80, 238, s.back) : lerp(96, 330, s.back), n = Math.min(60, Math.floor(limit / GYR)), show = lerp(Math.min(s.run + 1, limit), limit, phase(s.back, 0.4, 1)), at = (x, d) => T([x, (tall ? -1 : 1) * (off + d * g.px)]);
    g.line([at(0, 0), at(Math.min(show, limit), 0)], { stroke: look.soft, width: 1.2, alpha: on }); g.line(range(n + 1, (i) => i * GYR).filter((x) => x <= show).map((x) => [at(x, 0), at(x, Math.round(x / GYR) % 5 ? 9 : 17)]), { stroke: look.soft, width: 1.2, alpha: on, cap: "butt" });
    const words = (x, t2, bold) => x <= show && x < limit - 60 && g.label(t2, at(x, tall ? 24 : 36), { size: 14, anchor: tall ? "start" : "middle", color: bold ? look.cream : look.soft, alpha: on, halo: s.back >= 1 });
    words(0, "birth", 1); words(5 * GYR, tall ? "5 billion" : "5 billion years"); words(10 * GYR, tall ? "10 billion" : "10 billion years");
    if (s.back < 1) { // the star as it is now, left standing in its own trail, and the time by which there was life on Earth
      const side = tall ? 1 : -1, mark = (x, v, text, o, r0, dy) => { if (v <= 0) return; const r = W * swell(x, xe); g.line([T([x, side * r * r0]), T([x, side * W * 1.36])], { stroke: look.cream, width: 1.3, alpha: v }); g.label(text, T([x + (tall ? dy * g.px : 0), side * (W * 1.36 + 9 * g.px)]), { anchor: tall ? "end" : "middle", alpha: v, ...o }); };
      const x = 4.6 * GYR, v = (1 - s.back) * on * phase(s.run, x + 20, x + 90), r = W * swell(x, xe), c = T([x, 0]);
      if (v > 0) g.glow(c, r * 1.5, look.light, 0.5 * v).circle(c, r, { fill: g.radial(c, r, [[0, shade(look.cream, 0.6)], [0.4, look.light], [0.8, mix(look.light, look.sun, 0.75)], [1, mix(look.sun, look.rust, 0.25)]]), stroke: look.edge, width: 1.2, alpha: v }).circle(c, r - 1.2 * g.px, { stroke: shade(look.light, 0.5), width: 1.2, alpha: v });
      mark(x, v, env.low ? "the Sun\ntoday" : "the Sun today", { size: 16, color: look.cream }, 1, 5); mark(1.1 * GYR, (1 - s.back) * on * phase(s.run, 1.1 * GYR, 1.1 * GYR + 50), tall || env.low ? "Earth has life\nby now" : "Earth has life by now", { size: 15, color: mix(look.soft, look.cream, 0.35), halo: true }, 0.93, -4);
    }
  }
  if (env.hands && !env.thumb) { // what this star is, how long it lasts and how it ends
    const at = [x0 + (env.tall ? 24 : 52) * g.px, y0 + (env.tall ? 88 : 112) * g.px], put = (text, dy, o) => g.label(text, add(at, [0, dy * g.px]), { anchor: "start", halo: true, ...o });
    put(suns(q.M), 0, { size: 27, serif: true, color: look.cream }); put(`Fuel for ${years(q.life)}`, 26, { size: 15, color: look.cream }); put(q.M < YOUNG ? "No star this light has died yet" : q.M < EXPLODES ? "Ends as an ember" : q.M < HOLE ? "Explodes, usually leaves a neutron star" : "Often leaves a black hole", 47, { size: 15, color: look.soft });
  }
}
