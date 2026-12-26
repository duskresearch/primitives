import { clamp, lerp, phase, polar, range, ring, TAU, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { even, moon, ribbon } from "./parts.mjs";

// Each speaker's breath runs out into a loop, and the loop holds the next speaker, drawn by the same rule at a smaller size.
// depth counts the speakers around the plain sentence in the middle. Three speakers take turns, so the drawing never ends.
const WHO = ["child", "fox", "owl"], PAPER = ["ground", "rule", "bone"]; // PAPER: the color a speaker sits on
const V = {
  wide: { B: [-150, -15], rx: 308, ry: 264, n: 3, M: [232, 66], k: 0.95, c: [-156, -26], q: 0.565, core: [-10, 0], r: 205, size: 39, from: -0.66, join: [[232, 66], [204, 71], [170, 108]], a0: 0.62 },
  tall: { B: [-8, -150], rx: 234, ry: 240, n: 3, M: [34, 256], k: 0.76, c: [-8, -146], q: 0.5, core: [0, -60], r: 200, size: 31, from: -0.76, join: [[34, 256], [8, 250], [-22, 220], [-40, 150], [-62, 104]], a0: 1.84 },
};
for (const G of Object.values(V)) {
  const e = 2 / G.n, at = (a, d = 0) => { const c = Math.cos(a), s = Math.sin(a); return [G.B[0] + (G.rx - d) * Math.sign(c) * Math.abs(c) ** e, G.B[1] + (G.ry - d) * Math.sign(s) * Math.abs(s) ** e]; };
  G.F = [G.c[0] / (1 - G.q), G.c[1] / (1 - G.q)]; // the point everything shrinks toward
  G.loop = even([...range(361, (i) => at(G.a0 + 0.02 + (i / 360) * (TAU + 0.03)))], 5); G.inside = range(120, (i) => at((i / 120) * TAU, 10));
  G.tail = even(through([...G.join, at(G.a0 + 0.2), at(G.a0 + 0.32), at(G.a0 + 0.44)], 10), 3);
  G.middle = [(at(0, 27)[0] + at(Math.PI, 27)[0]) / 2, G.B[1]]; G.ring = ring(G.core, G.r, 160);
}
/** The whole sentence with n speakers around it, for somebody who hears the page. */
const told = (n) => { const all = Array.from({ length: n }, (_, i) => "the " + WHO[(n - i) % 3] + " said that ").join("") + "the moon is full"; return all[0].toUpperCase() + all.slice(1); };
const early = (x, k) => 1 - (1 - clamp(x)) ** k - clamp(x);
const HALF = 27, view = (env) => (env.tall ? V.tall : V.wide);
/** Where level n lies on the page: size and shift. Levels that have not been said yet wait far outside the page. */
function lay(G, D, n) {
  const u = D - n, k = G.q ** u, t = [G.F[0] * (1 - k), G.F[1] * (1 - k)]; if (u >= 0) return { k, t };
  const m = Math.exp(3.1 * (-u) ** 1.15), I = [G.middle[0] * k + t[0], G.middle[1] * k + t[1]]; return { k: k * m, t: [I[0] + (t[0] - I[0]) * m, I[1] + (t[1] - I[1]) * m] };
}

export default {
  ask: "What is the longest sentence you can say?",
  opening: { depth: 0, rush: 0 },
  frame: [-240, -232, 460, 464], tall: [-226, -290, 452, 470],
  title: { set: { depth: 6 }, frame: [-470, -322, 960, 580], tall: [-262, -425, 524, 800], at: "bl" },
  beats: [
    { say: "The moon is full. That is a whole sentence, and it needs nothing more.", at: "l", set: {} },
    { say: "A fox says it. Now the first sentence sits inside a second one, and not one word of it had to change.", at: "r", flood: "rule", set: { depth: 1 }, frame: [-470, -300, 970, 590], tall: [-262, -425, 524, 810] },
    { say: "An owl tells you what the fox said.", at: "l", flood: "bone", set: { depth: 2 }, frame: [-480, -300, 880, 560], tall: [-262, -425, 524, 810] },
    { say: "A child tells you what the owl said.", at: "r", set: { depth: 3 }, frame: [-470, -300, 990, 590], tall: [-262, -425, 524, 810] },
    { say: "Read it from the outside in. This is one sentence, and it holds three others.", at: "tl", set: { depth: 3 }, frame: [-440, -334, 560, 320], tall: [-222, -410, 330, 380] },
    { say: "Put a sentence inside another, and what you get is a sentence again. That one can go inside another too.", at: "r", flood: "rule", set: { depth: 4 }, frame: [-70, -190, 600, 470], tall: [-120, 0, 400, 400] },
    { say: "There is always a longer one. Whatever you say, someone can say that you said it.", size: "l", at: "tl", set: { depth: 9, rush: 1 }, frame: [-490, -398, 1000, 634], tall: [-262, -410, 524, 780] },
  ],
  play: { say: "Pull the moon out by its ring, past every speaker, until one plain sentence is left. Then push it in, and see how deep you can still read.", at: "l", set: { depth: 3, rush: 2 }, frame: [-480, -300, 880, 560], tall: [-262, -425, 524, 800] },
  handles: [{ key: "depth", min: 0, max: 6, label: "How many speakers are wrapped around the first sentence", from: 8,
    value: (s) => told(Math.round(s.depth)),
    at: (s, env) => { const G = view(env), { k, t } = lay(G, s.depth, 0); return [G.core[0] * k + t[0], (G.core[1] + G.r) * k + t[1]]; },
    drag: (p, s, env) => { const G = view(env), d = [G.core[0] - G.F[0], G.core[1] + G.r - G.F[1]], L = d[0] ** 2 + d[1] ** 2; return clamp(Math.log(Math.max(0.01, ((p[0] - G.F[0]) * d[0] + (p[1] - G.F[1]) * d[1]) / L)) / Math.log(G.q), 0, 6); } }],
  draw(g, s, env) {
    // on the way to and from the last line the speakers rush past early, so the words come in over a drawing at rest
    const { look } = env, G = view(env), D = s.depth + (s.rush <= 1 ? 5 * early(s.rush, 5.5) : -6 * early(s.rush - 1, 2.4)), top = Math.max(0, Math.ceil(D - 1e-6));
    g.flood(look[PAPER[top % 3]]); level(g, look, G, D, top, { k: 1, t: [0, 0] }, top);
  },
  notes: {
    answer: "There isn't one. A sentence such as the moon is full can sit inside a longer one: the fox said that the moon is full. The result is a sentence too, so it can go inside another. Any sentence you call the longest can be made longer by the same step. Putting a thing inside another of its own kind is called recursion.",
    meet: [["Nursery rhymes", "This is the house that Jack built grows by one more that at every verse, until one sentence holds a rat, a cat, a dog and a cow."], ["Gossip", "He told her that they knew that you were coming is three sentences deep, and most people follow it without effort."], ["The middle is harder", "Try the rat the cat the dog chased bit died. The rule is the same, but each new sentence opens inside the last, and nearly everyone loses the thread."], ["Computer programs", "A folder can hold folders, and a program can call itself. Programmers use the same word for it."]],
    number: ["No limit", "On the length of a sentence. Only breath, time and memory stop you."],
    about: { name: "Recursion", wiki: "https://en.wikipedia.org/wiki/Recursion" }, see: ["language/word-order", "computing/stack", "mathematics/pascals-triangle", "plants/branching"],
  },
};
/** Level n, and inside it everything it reports. `up` is where the level around it lies. */
function level(g, look, G, D, n, up, top) {
  const me = lay(G, D, n), k = me.k / up.k, at = [(me.t[0] - up.t[0]) / up.k, (me.t[1] - up.t[1]) / up.k], first = clamp(1 - phase(Math.max(0, D - n), 0, 0.2)); if (me.k < 0.004) return;
  g.with({ at, scale: k }, () => {
    if (n === 0) { core(g, look, G, first); return; }
    g.poly(G.inside, { fill: look[PAPER[(n - 1) % 3]] });
    g.with({ clip: G.inside }, () => level(g, look, G, D, n - 1, me, top));
    ribbon(g, look, G.loop, { w: HALF, cast: [7, 10] }); writing(g, look, G.loop, "he " + WHO[n % 3] + " said that", G.size, first, G.B[0] + G.rx * G.from);
    ribbon(g, look, G.tail, { light: 0, w: (i, u) => lerp(3.5, HALF, phase(u, 0.02, 0.8)) });
    g.with({ at: G.M, scale: G.k }, () => ({ child, fox, owl })[WHO[n % 3]](g, look));
  });
}
/** The plain sentence in the middle: the moon, with its words around it. */
function core(g, look, G, first) {
  g.circle([G.core[0] + 8, G.core[1] + 12], G.r + HALF, { fill: look.shadow, alpha: 0.24 }).circle(G.core, G.r, { fill: look.night });
  for (let i = 0; i < 26; i++) g.circle(polar(118 + ((i * 37) % 60), i * 2.4, G.core), 1 + (i % 3) * 0.6, { fill: look.bone, alpha: 0.7 });
  moon(g, look, G.core, 96); const loop = range(181, (i) => polar(G.r, Math.PI / 2 + (i / 180) * TAU, G.core)); ribbon(g, look, loop, { w: HALF });
  writing(g, look, loop, "he moon is full.", 41, first, null);
}
/** Words along the top of a loop. x is where the first letter stands, or null to center them. The first word of the sentence gets the capital. */
function writing(g, look, loop, text, size, first, x) {
  const all = "T" + text, W = [...all].map((_, i) => g.measure(all.slice(0, i + 1), size)), at = [0]; for (let i = 1; i < loop.length; i++) at.push(at[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]));
  const midY = loop.reduce((a, p) => a + p[1], 0) / loop.length; let s0; if (x == null) s0 = at.at(-1) / 2 - W.at(-1) / 2; else { let j = 1; while (j < loop.length - 1 && !(loop[j][1] < midY && loop[j - 1][0] < x && loop[j][0] >= x)) j++; s0 = at[j]; }
  let j = 0; [...all].forEach((c, i) => {
    const mid = s0 + ((W[i - 1] ?? 0) + W[i]) / 2; while (j < at.length - 2 && at[j + 1] < mid) j++; if (c === " ") return;
    const a = loop[j], b = loop[j + 1], u = (mid - at[j]) / (at[j + 1] - at[j] || 1), rot = Math.atan2(b[1] - a[1], b[0] - a[0]), p = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    if (i) g.with({ at: p, rot }, () => g.type(c, [0, size * 0.06], size, { fill: look.ink })); else g.with({ at: p, rot }, () => { if (first > 0) g.type("T", [0, size * 0.06], size, { fill: look.ink, alpha: first }); if (first < 1) g.type("t", [size * 0.1, size * 0.06], size, { fill: look.ink, alpha: 1 - first }); });
  });
}

// The speakers face left. 0,0 is where the breath leaves the mouth.
function child(g, look) {
  const E = look.edge, c = look.skin, hair = look.hollow;
  const shirt = through([[98, 112], [62, 136], [8, 166], [-28, 222], [-46, 320], [-52, 590], [-54, 1300], [374, 1300], [372, 590], [362, 304], [336, 204], [284, 154], [224, 122]], 6, true);
  g.poly(shirt, { fill: g.linear([-40, 0], [360, 0], [[0, shade(look.tongue, 0.12)], [1, shade(look.tongue, -0.22)]]), stroke: E, width: 1.4 }); g.with({ clip: shirt }, () => g.line(range(24, (i) => [[-90, 224 + i * 44], [150, 242 + i * 44], [400, 218 + i * 44]]).map((q) => through(q, 8)), { stroke: look.bone, thick: 9, alpha: 0.85 }));
  const face = through([[40, -236], [12, -206], [-1, -170], [-3, -138], [1, -116], [4, -102], [-8, -80], [-25, -54], [-22, -43], [-5, -35], [-10, -20], [-9, -8], [9, -3], [-4, 8], [-6, 18], [4, 29], [0, 46], [10, 63], [36, 73], [72, 72], [92, 88], [98, 112], [96, 134], [150, 154], [226, 140], [224, 60], [246, -60], [200, -200], [110, -250]], 6, true);
  g.poly(face, { fill: g.linear([-20, 0], [230, 60], [[0, shade(c, 0.24)], [0.5, c], [1, shade(c, -0.3)]]), stroke: E, width: 1.4 });
  g.poly(through([[66, 74], [98, 92], [100, 128], [128, 96], [150, 40], [112, 66]], 6, true), { fill: shade(c, -0.36), alpha: 0.7 });
  g.poly(through([[-8, -20], [-11, -10], [10, -3], [22, -8]], 6, true), { fill: mix(c, look.tongue, 0.5) }).poly(through([[8, -1], [-6, 9], [-6, 18], [12, 12]], 6, true), { fill: mix(c, look.tongue, 0.38) });
  g.line(through([[16, -112], [28, -103], [42, -103], [54, -112]], 8), { stroke: hair, thick: 3.4 }).line([[[20, -108], [13, -101]], [[28, -104], [24, -95]], [[37, -102], [36, -93]]], { stroke: hair, thick: 2 }).line(through([[10, -138], [28, -148], [54, -142]], 8), { stroke: hair, thick: 5 });
  const mop = through([[26, -224], [46, -284], [128, -318], [222, -296], [280, -220], [296, -110], [288, 0], [268, 74], [222, 96], [186, 74], [176, 20], [168, -36], [150, -78], [146, -128], [116, -168], [74, -196], [44, -208]], 8, true);
  g.poly(mop, { fill: g.linear([60, -300], [290, 60], [[0, shade(hair, 0.24)], [0.5, hair], [1, shade(hair, -0.3)]]), stroke: E, width: 1.4 });
  g.with({ clip: mop }, () => g.line(range(9, (i) => through([[96 + i * 9, -330], [150 + i * 15, -200 + i * 4], [172 + i * 13, -60], [186 + i * 11, 100]], 10)), { stroke: shade(hair, 0.4), width: 1, alpha: 0.6 }));
  const ear = through([[132, -88], [146, -106], [166, -100], [168, -72], [152, -44], [138, -48]], 7, true); g.poly(ear, { fill: shade(c, 0.12), stroke: E, width: 1.2 }).line(through([[142, -84], [154, -92], [160, -78], [150, -62]], 8), { stroke: shade(c, -0.45), width: 1.4 });
}
function fox(g, look) {
  const E = look.edge, c = look.lining, dark = look.hollow, W = look.bone;
  const ear = (q, col, deep) => { g.poly(through(q, 7, true), { fill: col, stroke: E, width: 1.4 }); if (deep) g.poly(through(deep, 7, true), { fill: dark }); };
  ear([[112, -112], [112, -170], [128, -236], [158, -186], [176, -128], [146, -108]], shade(c, -0.36));
  g.poly(through([[14, 6], [48, 12], [84, 20], [78, 40], [46, 38], [20, 24]], 7, true), { fill: shade(W, -0.12), stroke: E, width: 1.3 }).poly([[18, 5], [84, 8], [82, 22], [40, 18]], { fill: dark });
  const skin = through([[-8, -22], [14, -34], [56, -54], [84, -84], [116, -122], [156, -138], [204, -124], [246, -70], [276, 10], [318, 130], [352, 300], [372, 620], [380, 1300], [20, 1300], [44, 620], [58, 380], [86, 210], [100, 120], [96, 60], [78, 26], [44, 8], [8, 0], [-8, -8]], 7, true);
  g.poly(skin, { fill: g.linear([20, -120], [330, 220], [[0, shade(c, 0.18)], [0.5, c], [1, shade(c, -0.34)]]), stroke: E, width: 1.5 });
  g.with({ clip: skin }, () => {
    g.poly([[-20, -12], [22, -16], [60, -18], [92, -8], [128, 12], [172, 22], [150, 44], [178, 66], [148, 82], [170, 112], [142, 122], [158, 160], [134, 172], [146, 214], [122, 230], [132, 290], [110, 320], [118, 400], [104, 640], [96, 1300], [-20, 1300], [20, 640], [40, 0]], { fill: W });
    g.line(range(30, (i) => { const x = 186 + ((i * 47) % 130), y = -40 + ((i * 83) % 420); return [[x, y], [x + 9, y + 20]]; }), { stroke: shade(c, -0.5), width: 1.2, alpha: 0.55 });
  });
  g.poly(skin, { stroke: E, width: 1.5 }); ear([[142, -124], [152, -196], [184, -268], [216, -204], [236, -108], [192, -96]], c, [[166, -130], [172, -186], [186, -230], [204, -180], [212, -122], [190, -112]]);
  g.poly(through([[64, -62], [80, -76], [100, -74], [108, -62], [88, -58]], 7, true), { fill: dark }).circle([85, -69], 2.8, { fill: W }).line(through([[64, -62], [48, -46], [34, -34]], 6), { stroke: dark, thick: 3.4 });
  g.poly(through([[-14, -16], [-8, -27], [8, -28], [10, -16], [-2, -8]], 7, true), { fill: dark, stroke: E, width: 1.2 }).line([[-9, -21], [-2, -24]], { stroke: shade(dark, 0.6), width: 1.6 });
  for (const p of [[36, -16], [46, -10], [56, -16]]) g.circle(p, 1.8, { fill: E });
}
function owl(g, look) {
  const E = look.edge, c = look.night, W = look.bone;
  g.with({ at: [-30, 4] }, () => {
    const body = through([[-22, 10], [-44, 80], [-66, 200], [-70, 360], [-66, 640], [-62, 1300], [340, 1300], [340, 640], [336, 340], [316, 170], [268, 40], [220, 0]], 7, true); g.poly(body, { fill: g.linear([-60, 0], [330, 0], [[0, shade(c, 0.2)], [0.45, c], [1, shade(c, -0.36)]]), stroke: E, width: 1.5 });
    g.with({ clip: body }, () => { for (let r = 0; r < 20; r++) for (let i = 0; i < 9; i++) { const x = -70 + i * 38 + (r % 2) * 19, y = 82 + r * 40; if (x < 186) g.poly([[x - 17, y - 16], [x + 17, y - 16], ...range(9, (j) => [x + 17 * Math.cos((j / 8) * Math.PI), y + 17 * Math.sin((j / 8) * Math.PI)])], { fill: mix(W, c, 0.18 + 0.035 * i), stroke: shade(c, 0.1), width: 1.1 }).line([[x, y - 14], [x, y + 9]], { stroke: c, width: 1.2 }); } });
    const wing = through([[204, 40], [286, 96], [330, 220], [346, 400], [344, 640], [340, 1300], [236, 1300], [226, 640], [196, 380], [180, 180]], 7, true); g.poly(wing, { fill: shade(c, -0.14), stroke: E, width: 1.4 }).line(range(5, (i) => through([[214 + i * 20, 130 + i * 26], [226 + i * 22, 300 + i * 20], [250 + i * 18, 620], [252 + i * 17, 1280]], 8)), { stroke: shade(c, 0.35), width: 1.2, alpha: 0.7 });
    g.poly([[-16, -118], [-34, -218], [52, -168]], { fill: c, stroke: E, width: 1.4 }).poly([[138, -168], [232, -226], [204, -112]], { fill: shade(c, -0.14), stroke: E, width: 1.4 });
    const head = through([[-38, -70], [-26, -140], [30, -178], [104, -186], [176, -164], [220, -100], [226, -24], [186, 34], [110, 56], [30, 48], [-20, 18]], 8, true); g.poly(head, { fill: g.linear([-30, -180], [220, 40], [[0, shade(c, 0.26)], [0.55, c], [1, shade(c, -0.3)]]), stroke: E, width: 1.5 });
    g.with({ clip: head }, () => g.line(range(22, (i) => { const p = [40 + ((i * 53) % 170), -178 + ((i * 29) % 62)]; return [p, [p[0] + 3, p[1] + 10]]; }), { stroke: W, thick: 2.6, alpha: 0.6 }));
    for (const [x, rx, ry, e] of [[-2, 34, 62, 17], [104, 72, 72, 29]]) {
      g.ellipse([x, -66], rx, ry, { fill: mix(W, look.rule, 0.35), stroke: E, width: 1.4 }).line(range(26, (i) => { const a = (i / 26) * TAU; return [0.62, 0.9].map((q) => [x + rx * q * Math.cos(a), -66 + ry * q * Math.sin(a)]); }), { stroke: look.soft, width: 1, alpha: 0.6 });
      const q = x < 40 ? 0.62 : 1; g.ellipse([x + 2, -74], e * q * 1.18, e * 1.18, { fill: E }).ellipse([x + 1, -74], e * q, e, { fill: look.lining }).ellipse([x - 3 * q, -74], e * q * 0.6, e * 0.6, { fill: look.hollow }).circle([x - 3 * q - e * 0.22 * q, -74 - e * 0.26], e * 0.15, { fill: W });
    }
    g.poly(through([[34, 0], [48, 2], [58, 0], [50, 18], [38, 16]], 6, true), { fill: shade(W, -0.4), stroke: E, width: 1.2 }).poly(through([[24, -44], [44, -58], [60, -44], [56, -16], [34, 4], [24, 0], [24, -20]], 7, true), { fill: shade(W, -0.2), stroke: E, width: 1.4 });
  });
}
