import { clamp, hash, lerp, phase, range, TAU, P, add, polar } from "../../engine/math.mjs";
import { mix, shade, alpha } from "../../engine/color.mjs";
import { moon } from "./parts.mjs";
import { flying } from "./_compound.mjs";

// One lake. The sky is the paper, the water is ink, and the words float on it.
// m: 0 the house stands on the boat, 1 the boat floats in the house. n: how many words of "boat house door key thief" have been unrolled.
const WORDS = ["boat", "house", "door", "key", "thief"], W = { boat: 158, house: 190, door: 164, key: 134, thief: 170, red: 126, small: 180 }, SIZE = 64, H = SIZE * 1.34;
const EVERY = WORDS.reduce((a, w) => a + W[w], 0);
const run = (n) => WORDS.reduce((a, w, i) => a + W[w] * clamp(n - i), 0), rollR = (n) => Math.sqrt(121 + (EVERY - run(n)) * 1.1);
const AT = [0, 178]; // where the words float

// Where the camera looks, for each number of words: a point of the scene, and how close.
const CAM = [[-64, -50, 2.55], [8, -130, 1], [108, -100, 2.35], [156, -106, 11], [248, -84, 5]];
const SKY = [[250, -205, 52], [218, -262, 44], [380, -480, 80], [640, -760, 120], [40, -128, 176]]; // the moon, in page units
const SKY_TALL = SKY.map((v, i) => (i === 2 ? [168, -442, 56] : i === 0 ? [172, -238, 46] : v)); // on a phone the moon stands beside the chimney
const between = (list, n) => { const i = clamp(Math.floor(n) - 1, 0, list.length - 2), u = clamp(n - 1 - i); return [list[i], list[i + 1], u]; };
const mixT = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), k: lerp(a.k, b.k, u) });
const LAY = (tall) => (tall
  ? { title: { x: -6, y: 276, k: 0.88 }, titleW: { x: -6, y: 346, k: 0.7 }, twin: { x: 30, y: -72, k: 0.7 }, twinW: { x: 30, y: -28, k: 0.6 }, titleSea: -72, titleMoon: [-176, -232, 42],
      sea: -215, fleet: { x: 24, y: 366, k: 0.66 }, fleetW: { x: 24, y: 428, k: 0.66 }, red: { x: -40, y: 70, k: 0.62 }, redW: { x: -40, y: 128, k: 0.66 }, small: { x: 60, y: -130, k: 0.33 }, smallW: { x: 60, y: -86, k: 0.6 }, moon: [-120, -300, 44] }
  : { title: { x: -214, y: 122, k: 0.86 }, titleW: { x: -214, y: 200, k: 0.72 }, twin: { x: 224, y: 82, k: 0.92 }, twinW: { x: 224, y: 146, k: 0.72 }, titleSea: 82, titleMoon: [52, -226, 40],
      sea: -96, fleet: { x: 306, y: 96, k: 0.7 }, fleetW: { x: 306, y: 166, k: 0.68 }, red: { x: -318, y: 74, k: 0.62 }, redW: { x: -318, y: 142, k: 0.68 }, small: { x: -2, y: -14, k: 0.34 }, smallW: { x: -2, y: 40, k: 0.62 }, moon: [120, -236, 38] });

function stage(s, env) {
  const [a, b, u] = between(CAM, s.n), k = a[2] * (b[2] / a[2]) ** u, w = a[2] === b[2] ? u : (1 - a[2] / k) / (1 - a[2] / b[2]);
  const c = [lerp(a[0], b[0], w), lerp(a[1], b[1], w)]; if (s.m < 1) c[0] = lerp(0, c[0], s.m);
  const L = LAY(env.tall), cam = { x: -c[0] * k, y: -60 - c[1] * k, k }, main = mixT(mixT(cam, L.title, s.ti), L.fleet, s.f);
  const [p, q] = between(env.tall ? SKY_TALL : SKY, s.n), sky = p.map((v, i) => lerp(v, q[i], u)), start = (env.tall ? [196, -215, 44] : [262, -205, 52]).map((v, i) => lerp(v, sky[i], s.m));
  return { L, main, sea: lerp(lerp(cam.y, L.titleSea, s.ti), L.sea, s.f), words: mixT(mixT({ x: AT[0], y: AT[1], k: 1 }, L.titleW, s.ti), L.fleetW, s.f), moon: start.map((v, i) => lerp(lerp(v, L.titleMoon[i], s.ti), L.moon[i], s.f)) };
}
/** The row of words with its roll: how wide it is, how much it shrinks to fit, and where the roll sits. */
function row(s, tall) { const r = rollR(s.n), long = run(s.n), all = long + s.roll * 2 * r, k = Math.min(1, (tall ? 430 : 610) / all); return { r, long, all, k, x0: -all / 2 }; }

export default {
  ask: "Why is a houseboat a boat, but a boathouse a house?",
  live: true, still: 0.9,
  opening: { m: 0, n: 2, hup: 0, hw: 1, f: 0, ti: 0, roll: 0, calm: 0 },
  frame: [-480, -310, 960, 550], tall: [-268, -330, 536, 580],
  title: { set: { ti: 1 }, frame: [-478, -290, 956, 545], tall: [-250, -322, 500, 700], at: "tl", room: [0.02, 0.09, 0.98, 1], tallRoom: [0.02, 0.24, 0.98, 0.99] },
  beats: [
    { say: "A boat rocks on the lake. Its name is one short word.", set: { hup: 1, hw: 0 }, frame: [-386, -222, 772, 462], tall: [-280, -290, 560, 600], at: "tl", room: [0.02, 0.14, 0.98, 1] },
    { say: "Set a house on it, and put house in front of the word. A houseboat still floats and still rocks. It is a kind of boat.", set: {}, frame: [-452, -260, 840, 500], tall: [-280, -290, 560, 600], at: "tl", room: [0.02, 0.1, 0.98, 1] },
    { say: "A red boat, a small boat, a houseboat. In English the word in front usually tells you which one, and the last word what it is.", set: { f: 1 }, frame: [-500, -190, 1000, 400], tall: [-236, -330, 472, 800], at: "tl", room: [0.02, 0.22, 0.98, 0.98] },
    { say: "Let the two words trade places. A boathouse stands on posts and never rocks. It is a kind of house, the kind you keep a boat in.", set: { m: 1 }, frame: [-245, -310, 570, 550], tall: [-250, -330, 520, 580], at: "l" },
    { say: "The last word is the thing.", size: "l", set: { m: 1, calm: 1 }, frame: [-262, -104, 510, 350], tall: [-190, -250, 380, 520], at: "bl", flood: "night", room: [0, 0, 1, 0.84] },
    { say: "A joined word can take another. A boathouse door is a door, and all of boathouse has moved up front to say which one.", set: { m: 1, n: 3, roll: 1 }, frame: [-330, -300, 770, 540], tall: [-402, -495, 667, 780], at: "tr", room: [0, 0, 0.64, 1] },
    { say: "Add key, and now it is a key. However many words pile up in front, they only say which one. English usually saves the thing itself for last.", set: { m: 1, n: 4, roll: 1 }, frame: [-330, -300, 600, 540], tall: [-250, -340, 500, 590], at: "r" },
  ],
  play: { say: "Pull the roll to add a word, or push it back to lose one. There is one more word on it. Find out who ends up with the key.", set: { m: 1, n: 2, roll: 1 }, frame: [-330, -310, 770, 550], tall: [-250, -340, 500, 590], at: "r" },
  handles: [{ key: "n", min: 1, max: 5, step: 1, glide: true, label: "Number of words joined together", value: (s) => ["A boat rocks on the lake", "boat house: a house on posts, with a boat inside", "boat house door: a small green door", "boat house door key: a brass key on a nail", "boat house door key thief: a bird flies off with the key"][Math.round(s.n) - 1], from: 8, at: (s, env) => { const q = row(s, env.tall); return [AT[0] + (q.x0 + q.long + q.r) * q.k, AT[1]]; } }],
  strip: [2, 3, 4, 7],
  draw(g, s0, env) {
    // the roll arrives first, then the next word comes off it
    const s = s0.roll < 1 && s0.n > 2 ? { ...s0, n: 2 + (s0.n - 2) * phase(s0.roll, 0.45, 1), roll: phase(s0.roll, 0, 0.45) } : s0;
    const day = env.look, dark = s.calm, sky = mix(day.night, day.skin, 0.3), look = dark > 0 ? dusk(day, dark) : day, V = env.view, t = env.t, S = stage(s, env), { L } = S, T = S.main, sea = S.sea;
    const up = Math.max(phase(s.hup, 0.36, 1), s.n < 2 ? 1 - phase(s.n, 1.05, 1.95) : 0);
    g.flood(mix(day.ground, sky, dark)); // night falls for the one line that stands alone
    if (dark > 0) for (let i = 0; i < 90; i++) g.dot([lerp(-760, 760, hash(i, 11)), sea - 60 - 520 * hash(i, 12)], 0.7 + 1.1 * hash(i, 13), day.bone, { alpha: dark * (0.35 + 0.6 * hash(i, 14)) });
    moon(g, day, S.moon.slice(0, 2), S.moon[2]);
    // the far shore
    for (const [i, c, h] of [[0, -0.07, 46], [1, -0.15, 24]]) g.poly([[V[0], sea], ...range(61, (j) => { const x = lerp(V[0], V[2], j / 60), q = x / 130 + i * 9 + T.x / 900; return [x, sea - h * (0.55 + 0.3 * Math.sin(q) + 0.25 * Math.sin(q * 2.3 + 1))]; }), [V[2], sea]], { fill: mix(shade(day.ground, c), shade(sky, 2 * c), dark) });
    const deep = day.night, far = mix(day.night, day.ground, lerp(0.2, 0.07, dark)), pool = g.linear([0, sea], [0, sea + 190], [[0, far], [1, deep]]), top = Math.min(sea, V[3] + 9);
    g.rect(V[0] - 9, top, V[2] - V[0] + 18, Math.max(0, V[3] + 9 - top), { fill: pool });
    // everything that floats or stands in the water, back to front
    const off = (q, d) => ({ ...q, x: q.x + d }), things = [];
    if (s.ti > 0.001) things.push([off(L.twin, (1 - s.ti) * 1000), () => scene(g, look, { m: 1, n: 2, up: 0, t, bird: false, zoom: 1 })]);
    if (s.f > 0.001) things.push([off(L.small, (s.f - 1) * 900), () => rock(g, t, 1, 1, () => boat(g, look, { oar: true }))], [off(L.red, (s.f - 1) * 1000), () => rock(g, t, 2, 1, () => boat(g, look, { color: look.lining, oar: true }))]);
    things.push([T, () => scene(g, look, { m: s.m, n: s.n, up, t, bird: true, zoom: T.k })]);
    const above = [[-9999, -9999], [9999, -9999], [9999, 0], [-9999, 0]];
    for (const [q, paint] of things) if (q.y < V[3]) g.with({ at: [q.x, q.y], scale: [q.k, -q.k * 0.5] }, () => g.with({ clip: above }, paint));
    g.with({ alpha: lerp(0.8, 0.86, dark) }, () => g.rect(V[0] - 9, top, V[2] - V[0] + 18, Math.max(0, V[3] + 9 - top), { fill: pool }));
    g.line(range(74, (i) => { const u = hash(i, 4), y = sea + 6 + (u ** 1.5) * 330, x = lerp(V[0], V[2], hash(i, 5)) + 9 * Math.sin(t * 0.5 + i), l = 9 + 44 * u * (0.4 + hash(i, 6)); return y < V[3] ? bend([x - l, y], [x + l * 0.2, y - 4 - 3 * u], [x + l, y], 8) : null; }).filter(Boolean), { stroke: mix(day.night, day.ground, 0.62), width: 1.2, alpha: lerp(0.5, 0.38, dark) });
    for (const [q, paint] of things) g.with({ at: [q.x, q.y], scale: q.k }, () => g.with({ clip: above }, paint));
    if (dark > 0) for (const [x, y, r, a] of [[0, -241.6, 92, 0.6], [80.4, -121.6, 60, 0.5]]) { g.glow([T.x + x * T.k, T.y + y * T.k], r * T.k, day.breath, a * dark); g.with({ at: [T.x + x * T.k, sea - y * T.k * 0.5], scale: [1, 1.9] }, () => g.glow([0, 0], 30 * T.k, day.breath, 0.42 * dark)); } // each lamp shines back from where the water mirrors it
    // where the hulls and posts meet the water
    if (sea < V[3]) for (const [q, , ] of things) { const house = q === T ? s.m : q.x > 0 && s.ti > 0 ? 1 : 0, half = lerp(238, 214, house) * q.k; g.line([0, 1].map((j) => range(25, (i) => { const u = i / 24; return [q.x + lerp(-half, half, u) * (1 + j * 0.05), q.y + 1 + j * 5 + Math.sin(u * 21 + t * 1.6 + j) * 1.2]; })), { stroke: day.ground, width: 1.3, alpha: 0.55 * (1 - 0.6 * house) }); }
    // the words
    const wT = S.words; g.with({ at: [wT.x, wT.y], scale: wT.k }, () => words(g, day, s, env.tall));
    const pair = (q, d, a, b) => g.with({ at: [q.x + d, q.y], scale: q.k }, () => { const all = W[a] + W[b]; tile(g, look, b, [all / 2 - W[b] / 2, 0], { color: look.breath, l: -1 }); tile(g, look, a, [W[a] / 2 - all / 2, 0], { color: look.bone, r: 1 }); });
    if (s.ti > 0.001) pair(L.twinW, (1 - s.ti) * 1000, "boat", "house");
    if (s.f > 0.001) { pair(L.smallW, (s.f - 1) * 900, "small", "boat"); pair(L.redW, (s.f - 1) * 1000, "red", "boat"); }
  },
  notes: {
    answer: "In an English compound the last word usually names the thing and the word in front says which kind. A houseboat ends in boat, so it is a kind of boat, one with a house on it. A boathouse ends in house, so it is a kind of house, one that shelters a boat. Swap the two and the thing itself changes.",
    meet: [
      ["Out loud", "English speakers usually say the first part louder. A greenhouse is made of glass. A green house needs paint."],
      ["German", "German writes the whole row without a gap. The key to the front door of a house is a {de:Haustürschlüssel}: house, door, key."],
      ["French", "French often puts the thing first. A postage stamp is a {fr:timbre-poste}, a stamp for the post."],
      ["Rule breakers", "A few compounds name something neither word names. A pickpocket is not a pocket, and a redhead is a person."],
    ],
    number: ["3 ways", "English writes compounds with no gap, with a hyphen or with a space: boathouse, fire-eater, ice cream. All three are compounds."],
    about: { name: "Compound (linguistics)", wiki: "https://en.wikipedia.org/wiki/Compound_(linguistics)" }, see: ["language/morpheme", "language/word-order", "language/stress"],
  },
};

// ---- The words
/** A word on a cut length of ribbon. l and r: 1 a tab sticks out, -1 a slot is cut in, and anything between. */
function tile(g, look, text, at, { color, l = 0, r = 0, lift = 0 }) {
  const w = W[text], x = w / 2, y = H / 2, e = SIZE * 0.17, side = (sx, d) => { const p = [[sx * x, -y], [sx * x, -y * 0.3], [sx * (x + d * e), -y * 0.46], [sx * (x + d * e), y * 0.46], [sx * x, y * 0.3], [sx * x, y]]; return sx > 0 ? p : p.reverse(); };
  const shape = [...side(1, r), ...side(-1, l)];
  g.with({ at: add(at, [-lift * 3, -lift * 6]) }, () => {
    g.poly(shape.map((p) => add(p, [3 + lift * 12, 6 + lift * 20])), { fill: look.hollow, alpha: 0.42 - 0.14 * lift });
    g.poly(shape, { fill: g.linear([0, -y], [0, y], [[0, shade(color, 0.24)], [0.16, color], [0.84, color], [1, shade(color, -0.16)]]), stroke: look.edge, width: 1.4 });
    g.type(text, [0, SIZE * 0.04], SIZE, { fill: look.ink });
  });
}
function words(g, look, s, tall) {
  const thing = look.breath, which = look.bone, { m, hw } = s;
  if (m < 1 || hw < 1) { // two tiles that can trade places: house passes over, boat passes under
    const o = phase(m, 0.02, 0.32) * (1 - phase(m, 0.68, 0.98)), go = phase(m, 0.2, 0.8), a = clamp(1 - 4 * m) * hw, b = clamp(4 * m - 3), xH = lerp(-W.boat / 2 - (1 - hw) * 900, W.boat / 2, go), xB = lerp((W.house / 2) * hw, -W.house / 2, go);
    tile(g, look, "boat", [xB, o * 40], { color: mix(thing, which, m), l: -a, r: b }); tile(g, look, "house", [xH, -o * 66], { color: mix(which, thing, m), r: a, l: -b, lift: o }); return;
  }
  const q = row(s, tall), end = q.x0 + q.long; let x = q.x0; const list = WORDS.map((w, i) => { const c = x + W[w] / 2; x += W[w]; return [w, i, c]; });
  g.with({ scale: q.k }, () => {
    const cut = [[-2000, -300], [end + s.roll * q.r * 0.5 + (1 - s.roll) * 60, -300], [end + s.roll * q.r * 0.5 + (1 - s.roll) * 60, 300], [-2000, 300]];
    g.with({ clip: cut }, () => { for (const [w, i, c] of [...list].reverse()) if (s.n > i) tile(g, look, w, [c, 0], { color: mix(thing, which, phase(s.n, i + 1, i + 1.8)), l: i ? -1 : 0, r: clamp((s.n - i - 1) * 9) }); });
    if (s.roll > 0) roll(g, look, end + (1 - s.roll) * 900, q.r);
  });
}
/** What is left of the ribbon, standing on its edge. */
function roll(g, look, x, r) {
  const c = look.breath, y = H / 2 + 5, e = r * 0.36, mid = x + r, rim = (yy, a, b) => range(17, (i) => { const z = lerp(a, b, i / 16); return [mid + r * Math.cos(z), yy + e * Math.sin(z)]; });
  g.poly([...rim(-y, Math.PI, 0).map(([a, b]) => [a, -y * 2 - b]), ...rim(y, 0, Math.PI)].map((p) => add(p, [8, 10])), { fill: look.hollow, alpha: 0.42 });
  g.poly([[x, -y], [x + 2 * r, -y], ...rim(y, 0, Math.PI)], { fill: g.linear([x, 0], [x + 2 * r, 0], [[0, shade(c, -0.1)], [0.28, shade(c, 0.3)], [0.55, c], [1, shade(c, -0.36)]]), stroke: look.edge, width: 1.4 });
  g.ellipse([mid, -y], r, e, { fill: shade(c, 0.18), stroke: look.edge, width: 1.4 });
  g.line(range(80, (i) => { const u = i / 79, R = lerp(3, r, u), z = u * TAU * Math.max(1.2, r / 5.5); return [mid + R * Math.cos(z), -y + e * (R / r) * Math.sin(z)]; }), { stroke: look.lining, width: 1.1 });
}

// ---- The lake
/** Every material on the lake after dark. Only the lamps behind the windows get brighter. */
const dusk = (look, k) => ({ ...look, ...Object.fromEntries(["lining", "tongue", "skin", "leaf", "bone", "breath"].map((m) => [m, mix(look[m], look.night, 0.42 * k)])), lamp: mix(mix(look.bone, look.breath, 0.5), shade(look.breath, 0.42), k) });
const rock = (g, t, i, w, paint) => g.with({ at: [0, w * 2.6 * Math.sin(t * 1.3 + i)], rot: w * 0.014 * Math.sin(t * 1.05 + i * 2) }, paint);
const bend = (a, c, b, n = 24) => range(n + 1, (i) => { const u = i / n; return P(P(a, c, u), P(c, b, u), u); });
const STERN = [-255, -84], BOW = [272, -106], NEAR = bend(STERN, [-10, -22], BOW), FAR = bend(STERN, [0, -66], BOW), KEEL = bend(BOW, [252, -26], [192, 26], 10);
const HULL = [...NEAR, ...KEEL, [-216, 26]], down = (u) => NEAR.map(([x, y]) => [lerp(x, x * 0.9 - 6, u), lerp(y, 26, u)]);
/** A wooden boat from the side, a little above. part: "back" is the inside, "front" the near side, nothing means both. */
function boat(g, look, { color = look.leaf, part, oar = false } = {}) {
  const c = color, E = look.edge, wood = mix(look.bone, look.breath, 0.3);
  if (part !== "front") {
    g.poly([...FAR, ...[...NEAR].reverse()], { fill: shade(c, -0.55), stroke: E, width: 1.3 }); g.line(FAR, { stroke: shade(c, 0.1), thick: 5 }).line(FAR.map(([x, y]) => [x, y - 2.5]), { stroke: E, width: 1.2 });
    for (const x of [-120, 20, 140]) { const at = (list) => list.reduce((a, p) => (Math.abs(p[0] - x) < Math.abs(a[0] - x) ? p : a)), a = at(FAR), b = at(NEAR); g.poly([[a[0] - 11, a[1] + 5], [a[0] + 13, a[1] + 5], [b[0] + 13, b[1] + 6], [b[0] - 13, b[1] + 6]], { fill: shade(wood, -0.12), stroke: E, width: 1 }); }
  }
  if (part === "back") return;
  g.poly(HULL, { fill: g.linear([0, -90], [0, 16], [[0, shade(c, 0.2)], [0.5, c], [1, shade(c, -0.34)]]), stroke: E, width: 1.6 });
  g.with({ clip: HULL }, () => { g.line([0.34, 0.56, 0.78].map(down), { stroke: shade(c, -0.5), width: 1.1, alpha: 0.8 }); g.poly([...down(0.86), [260, 40], [-260, 40]], { fill: mix(look.skin, look.lining, c === look.lining ? 0 : 0.5) }); for (let i = 0; i < 26; i++) { const p = down(0.24)[Math.min(24, i)]; g.dot(p, 1.3, shade(c, -0.6)); } });
  g.line(NEAR, { stroke: E, thick: 13 }).line(NEAR, { stroke: wood, thick: 10 }).line(NEAR.map(([x, y]) => [x, y - 3]), { stroke: shade(wood, 0.55), width: 1.3 });
  g.circle([238, -70], 5, { stroke: look.bone, width: 2 });
  if (oar) { const a = [-6, -98], b = [-176, 14]; g.poly([[-128, -26], [-120, -13], [-172, 26], [-190, 12]], { fill: wood, stroke: E, width: 1.3 }).line([a, P(a, b, 0.76)], { stroke: E, thick: 8.4 }).line([a, P(a, b, 0.76)], { stroke: wood, thick: 6 }).circle([-57, -64], 6, { stroke: E, width: 2.2 }); }
}
const DOOR = [40, 94, -104], NAIL = [126, -76], GATE = [-128, 22, -106], DECK = 232, POST = 216;
/** The house, seen square on. Its floor is y 0. legs: how far the posts reach down. gate: 0 shut, 1 rolled up. */
function house(g, look, { part, legs = 0, deck = 0, gate = 0, zoom = 1 }) {
  const E = look.edge, wall = mix(look.lining, look.tongue, 0.42), trim = look.bone, roof = look.skin, wood = mix(look.bone, look.skin, 0.36), lit = look.lamp ?? mix(look.bone, look.breath, 0.5), [gx, gX, gy] = GATE;
  if (part === "back") {
    g.rect(62, -262, 26, 80, { fill: g.linear([62, 0], [88, 0], [[0, shade(roof, 0.25)], [1, shade(roof, -0.2)]]), stroke: E, width: 1.3 }).rect(57, -270, 36, 11, { fill: roof, stroke: E, width: 1.3 });
    g.rect(gx - 4, gy - 4, gX - gx + 8, 104 + legs, { fill: look.hollow }); { const rope = shade(look.bone, -0.55); g.line([[[gx + 18, -20], [gX - 26, -88]], [[gx + 26, -90], [gX - 18, -22]]], { stroke: shade(wood, -0.52), thick: 3.4 }).circle([(gx + gX) / 2, -58], 15, { stroke: E, thick: 9 }).circle([(gx + gX) / 2, -58], 15, { stroke: rope, thick: 7 }); for (const a of [0.4, 1.97, 3.54, 5.11]) g.arc([(gx + gX) / 2, -58], 15, a, a + 0.55, { stroke: shade(look.lining, -0.4), thick: 7, cap: "butt" }); }
    if (legs > 1) for (const x of [gx + 12, gX - 16]) g.rect(x - 4, -8, 8, legs + 20, { fill: shade(wood, -0.6) });
    return;
  }
  for (const x of [-146, 26, 84, 146, POST]) if (legs > 0.5) g.rect(x - 6 + (x > 0 ? 0 : 4), 3, 11, legs + 21, { fill: g.linear([x - 6, 0], [x + 5, 0], [[0, wood], [1, shade(wood, -0.35)]]), stroke: E, width: 1.2 });
  const face = [[-150, 4], [-150, -128], [0, -258], [150, -128], [150, 4]], hole = [[gx, 5], [gx, gy], [gX, gy], [gX, 5]];
  g.poly([[-150, 4], [-150, -128], [0, -258], [150, -128], [150, 4], [gX, 4], [gX, gy], [gx, gy], [gx, 4]], { fill: g.linear([-150, -220], [150, 0], [[0, shade(wall, 0.12)], [0.5, wall], [1, shade(wall, -0.14)]]), stroke: E, width: 1.6 });
  const seams = []; for (let y = -12; y > -250; y -= 14) { const h = y > -128 ? 150 : (150 * (258 + y)) / 130; if (y > gy) seams.push([[-h, y], [gx, y]], [[gX, y], [h, y]]); else seams.push([[-h, y], [h, y]]); }
  g.line(seams, { stroke: shade(wall, -0.42), width: 1.1, alpha: 0.75 }).line(seams.map((q) => q.map(([x, y]) => [x, y + 1.1])), { stroke: shade(wall, 0.4), width: 1, alpha: 0.5 });
  const near = clamp((zoom - 2.4) / 3); if (near > 0) { // the grain of the boards, only seen up close
    g.with({ alpha: near }, () => { g.line(range(60, (i) => { const x = 96 + 54 * hash(i, 1), y = -12 - 14 * Math.floor(11 * hash(i, 2)) - 2 - 10 * hash(i, 3), l = 5 + 18 * hash(i, 4); return bend([x, y], [Math.min(149, x + l / 2), y - 0.7 + 1.4 * hash(i, 7)], [Math.min(149, x + l), y], 6); }), { stroke: shade(wall, -0.34), width: 0.9, alpha: 0.6 }); for (let y = -19; y > -170; y -= 14) for (const x of [101, 146]) g.circle([x, y], 0.75, { fill: shade(wall, -0.5) }).circle([x - 0.2, y - 0.2], 0.3, { fill: shade(wall, 0.3) }); });
  }
  // the wide gate, rolled up under the roof
  g.with({ clip: hole }, () => g.with({ at: [0, -gate * 100] }, () => { g.rect(gx, gy, gX - gx, 112, { fill: shade(roof, 0.12) }); for (const i of [0, 1, 2]) { const x = gx + 10 + i * 46; g.rect(x, gy + 16, 38, 56, { fill: lit, stroke: E, width: 1.2 }).line([[[x + 19, gy + 16], [x + 19, gy + 72]], [[x, gy + 44], [x + 38, gy + 44]]], { stroke: trim, thick: 3.4 }).rect(x, gy + 16, 38, 56, { stroke: trim, thick: 4 }); } g.line([[gx, gy + 84], [gX, gy + 84]], { stroke: E, width: 1, alpha: 0.7 }); g.rect(gx, -4, gX - gx, 8, { fill: shade(roof, -0.2) }); }));
  g.line([[gx - 4, 1], [gx - 4, gy - 4], [gX + 4, gy - 4], [gX + 4, 1]], { stroke: E, thick: 10.4, cap: "butt" }).line([[gx - 4, 1], [gx - 4, gy - 4], [gX + 4, gy - 4], [gX + 4, 1]], { stroke: trim, thick: 8, cap: "butt" });
  // the small door
  const [dx, dX, dy] = DOOR; g.rect(dx - 6, dy - 7, dX - dx + 12, 7 - dy, { fill: shade(trim, -0.06), stroke: E, width: 1.4 }).rect(dx, dy, dX - dx, -dy, { fill: g.linear([dx, dy], [dX, 0], [[0, shade(look.leaf, 0.14)], [1, shade(look.leaf, -0.16)]]), stroke: E, width: 1.3 });
  for (const [x, y, w, h] of [[dx + 7, -52, 17, 42], [dX - 24, -52, 17, 42]]) g.rect(x, y, w, h, { fill: shade(look.leaf, -0.16), stroke: shade(look.leaf, -0.55), width: 1.1 }).line([[x, y + h], [x + w, y + h], [x + w, y]], { stroke: shade(look.leaf, 0.35), width: 1.1 });
  g.circle([(dx + dX) / 2, -78], 14, { fill: lit, stroke: E, width: 1.2 }).line([[[(dx + dX) / 2 - 14, -78], [(dx + dX) / 2 + 14, -78]], [[(dx + dX) / 2, -92], [(dx + dX) / 2, -64]]], { stroke: trim, thick: 2 }).circle([(dx + dX) / 2, -78], 14, { stroke: trim, thick: 3 });
  const brass = mix(look.breath, look.bone, 0.2); g.rect(dX - 9.5, -51, 6.5, 17, { r: 2, fill: brass, stroke: E, width: 1.1 }).circle([dX - 6.2, -46.5], 2.6, { fill: shade(brass, 0.2), stroke: E, width: 1 }).circle([dX - 6.2, -39.6], 0.9, { fill: E }).poly([[dX - 6.7, -39.4], [dX - 5.7, -39.4], [dX - 5.3, -36.4], [dX - 7.1, -36.4]], { fill: E });
  // floor, landing and mooring post
  const right = lerp(153, DECK, deck); g.rect(gX, 0, right - gX, 8, { fill: wood, stroke: E, width: 1.3 }).rect(-153, 0, gx + 153, 8, { fill: wood, stroke: E, width: 1.3 });
  if (deck > 0) { const y = -34 * deck; g.rect(POST - 5, y, 10, 2 - y, { fill: g.linear([POST - 5, 0], [POST + 5, 0], [[0, shade(wood, 0.15)], [1, shade(wood, -0.35)]]), stroke: E, width: 1.3 }).ellipse([POST, y], 5, 1.4, { fill: shade(wood, 0.3), stroke: E, width: 1.1 }); g.line([-10, -7, -4].map((v) => [[POST - 5.4, v * deck], [POST + 5.4, (v + 1.4) * deck]]), { stroke: look.bone, thick: 2.2 }); }
  // gable, window and roof boards
  g.circle([0, -178], 26, { fill: trim, stroke: E, width: 1.3 }).circle([0, -178], 20, { fill: lit, stroke: E, width: 1.1 }).line([[[-20, -178], [20, -178]], [[0, -198], [0, -158]]], { stroke: trim, thick: 3 });
  for (const q of [[[-184, -112], [0, -276], [0, -248], [-172, -95]], [[184, -112], [0, -276], [0, -248], [172, -95]]]) { const sx = Math.sign(q[0][0]); g.with({ clip: face }, () => g.poly(q.map((p) => add(p, [0, 11])), { fill: look.hollow, alpha: 0.3 })); g.poly(q, { fill: shade(roof, sx < 0 ? 0.2 : -0.08), stroke: E, width: 1.6 }).line([P(q[0], q[3], 0.24), P(q[1], q[2], 0.24)], { stroke: shade(roof, 0.5), width: 1.1, alpha: sx < 0 ? 0.9 : 0.4 }); }
}
/** A key, hanging from the top of its ring. */
function key(g, look, at, k, cast = 0) {
  const c = mix(look.breath, look.bone, 0.12), E = look.edge, shaft = [[-1.1, 8.4], [1.1, 8.4], [1.1, 13], [5.6, 13], [5.6, 14.6], [3.9, 14.6], [3.9, 15.6], [5.6, 15.6], [5.6, 17.6], [2.5, 17.6], [2.5, 18.6], [1.1, 18.6], [1.1, 20], [-1.1, 20]];
  const ring = [range(33, (i) => polar(4.6, (i / 32) * TAU, [0, 3])), range(33, (i) => polar(2.5, (-i / 32) * TAU, [0, 3]))];
  if (cast > 0) g.with({ at: add(at, [1.6, 2.2]), scale: k }, () => g.poly(shaft, { fill: look.hollow, alpha: 0.35 * cast }).poly(ring, { fill: look.hollow, alpha: 0.35 * cast, rule: "evenodd" }));
  g.with({ at, scale: k }, () => {
    g.poly(shaft, { fill: g.linear([-1.1, 0], [5, 0], [[0, shade(c, 0.45)], [0.22, c], [0.4, shade(c, -0.28)], [0.6, c], [1, shade(c, -0.12)]]), stroke: E, width: 1.5 });
    g.poly(ring, { fill: g.linear([-4, -1], [4, 7], [[0, shade(c, 0.5)], [0.45, c], [1, shade(c, -0.3)]]), stroke: E, width: 1.5, rule: "evenodd" });
    for (const y of [8, 10.1]) g.rect(-2, y - 0.7, 4, 1.4, { r: 0.6, fill: g.linear([-2, 0], [2, 0], [[0, shade(c, 0.4)], [0.5, c], [1, shade(c, -0.35)]]), stroke: E, width: 1.3 });
  });
}
/** House, boat and bird together. m carries them from a house on a boat to a boat in a house. */
function scene(g, look, { m, n, up, t, bird: seen, zoom }) {
  const u = phase(m, 0.3, 0.75), v = phase(m, 0.25, 0.85), afloat = 1 - phase(m, 0, 0.12), legs = 30 * phase(m, 0.55, 0.95), deck = phase(m, 0.55, 0.95), gate = phase(m, 0.6, 1);
  const B = { x: lerp(0, -66, u), k: lerp(1, 0.322, u) }, H1 = { x: lerp(-8, 0, v), y: lerp(-44, -28, v) - 340 * phase(m, 0, 0.36) * (1 - phase(m, 0.62, 1)) - up * 1150, k: lerp(0.86, 1.2, v) };
  const inHouse = (paint) => rock(g, t, 0, afloat * (1 - up), () => g.with({ at: [H1.x, H1.y], scale: H1.k }, paint)), inBoat = (paint) => g.with({ at: [B.x, 0], scale: B.k }, () => rock(g, t, 0, 1, paint)), o = { legs, deck, gate, zoom };
  if (m < 0.5) { inBoat(() => boat(g, look, { part: "back" })); if (up < 1) inHouse(() => { house(g, look, { ...o, part: "back" }); house(g, look, o); }); inBoat(() => boat(g, look, { part: "front", oar: true })); }
  else { if (up < 1) inHouse(() => house(g, look, { ...o, part: "back" })); inBoat(() => boat(g, look, { oar: true })); if (up < 1) inHouse(() => house(g, look, o)); }
  const nail = [H1.x + NAIL[0] * H1.k, H1.y + NAIL[1] * H1.k];
  const T = clamp(n - 4), k = 0.3, bill = [-61 * k, -95 * k], bow = [B.x + 226 * B.k, -99 * B.k + 2.6 * B.k * Math.sin(t * 1.3)], post = [POST * 1.2, -28 - 35 * 1.2];
  const hop = Math.max(0, phase(m, 0.1, 0.8) - phase(up, 0.05, 0.6)), reach = phase(T, 0.05, 0.5) - phase(T, 0.5, 0.95), away = phase(n, 3.12, 3.6) * (1 - phase(T, 0.5, 0.95)), rest = add(P(bow, post, m < 1 && up > 0 ? 0 : hop), [44 * away, -150 * Math.sin(hop * Math.PI) * (m < 1 ? 1 : 0.3) - 230 * away]), there = add(nail, bill, -1), at = add(P(rest, there, reach), [0, -9 * Math.sin(T * TAU) ** 2]);
  if (up < 1) key(g, look, T < 0.5 ? nail : add(at, bill), 1.2, 1 - phase(T, 0.5, 0.6));
  if (up < 1) { const peg = add(nail, [0, 0.95]); g.circle(add(peg, [0.35, 0.5]), 1.05, { fill: look.hollow, alpha: 0.4 }).circle(peg, 1.05, { fill: shade(look.skin, 0.1), stroke: look.edge, width: 1.3 }).circle(add(peg, [-0.32, -0.34]), 0.3, { fill: shade(look.skin, 0.6) }); }
  if (seen) flying(g, look, at, k, { air: 6 * Math.max(away, reach, m < 1 && up > 0 ? 0 : Math.min(hop, 1 - hop)), beat: t * 13, flip: true });
}
