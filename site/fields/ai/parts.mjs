// Objects shared by the AI drawings. One idea runs through all of them: a word is a stack of discs, and a disc's width is a number.
//   1. Words and numbers     features, numbers, near, place, attend, blend, softmax, scores, miss       no drawing, only sums
//   2. Things in a space     block (a word), totem (its numbers), bench, floor                           need a space w
//   3. Light                 rod, strand (one word looking at another)                                  flat, page points
//   4. The chime             hang (where everything is), chime (words on threads as long as their odds) flat, seen from the front
//   5. Knobs                 dial, dials                                                                flat, seen from the front
//   6. Pictures              moonrise, cells, noised, mosaic, convolve, sash, card                      flat, seen from the front
// Citron (look.spark) is only ever the word we follow. Ember is only ever a miss. s values run 0 to 1 unless a comment says otherwise.
import { TAU, add, clamp, cubic, dist, easeOut, gauss, hash, lerp, noise2, phase, polar, range, rad, smooth, spread } from "../../engine/math.mjs";
import { alpha, lab, mix, shade, unlab } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";

// ---- 1. Words and numbers. Every page computes with these, so the odds always agree.
const KINDS = "water sky light metal animal person female royal kitchen money ground grammar".split(" ");
const LEXICON = {
  sea: "water1 sky.2 light.1", rose: "sky.95 light.45 water.1", silver: "metal.95 light.45 money.4 kitchen.25", over: "grammar.9 sky.25", the: "grammar1", a: "grammar.95 water.08", in: "grammar.9 ground.2", of: "grammar.95 light.06", and: "grammar.95 person.1", on: "grammar.9 ground.25",
  moon: "sky.9 light.75 water.3 metal.4", sun: "sky.85 light1 money.1", star: "sky.95 light.7 animal.1 royal.2", light: "light1 sky.35", mist: "water.7 sky.6", cloud: "sky.85 water.4 ground.2", ship: "water.85 metal.5 ground.3", fish: "water.75 animal.75 kitchen.3 metal.15", coin: "metal.8 money1 light.15", spoon: "metal.8 kitchen1 light.15",
  river: "water.95 ground.5", lake: "water1 ground.35", rain: "water.8 sky.75", wave: "water1 light.15", boat: "water.9 metal.25 ground.3", dawn: "sky.7 light.9 ground.15",
  cat: "animal1 kitchen.1", kitten: "animal1 female.15 kitchen.15", dog: "animal1 person.12", puppy: "animal.95 person.2", horse: "animal.95 ground.35", bird: "animal.85 sky.6", gull: "animal.8 sky.5 water.5",
  man: "person1", woman: "person1 female1", king: "person1 royal1", queen: "person1 female1 royal1", boy: "person.95 animal.15", girl: "person.95 animal.15 female1", crown: "royal1 metal.6",
  fork: "metal.75 kitchen1", cup: "kitchen1 water.25", bread: "kitchen1 ground.2", soup: "kitchen1 water.5", gold: "metal1 light.4 money.75", bank: "money1 ground.45", tree: "ground1 sky.15", flower: "ground1 light.3 female.15", hill: "ground.95 sky.25", house: "ground.7 person.4 kitchen.35",
};
export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const size = (a) => Math.sqrt(dot(a, a)) || 1;
const known = new Map();
/** What a word is about: twelve numbers from 0 to 1. A word that is not in the list gets a repeatable made-up set. Do the sums with these. */
export const features = (word) => { if (Array.isArray(word)) return word; let v = known.get(word); if (v) return v; v = range(12, () => 0); const t = LEXICON[word.toLowerCase()]; if (t) for (const q of t.split(" ")) { const m = q.match(/([a-z]+)([\d.]+)/); v[KINDS.indexOf(m[1])] = +m[2]; } else { let h = 7; for (const c of word) h = (h * 31 + c.charCodeAt(0)) | 0; v = v.map((_, i) => (hash(i, h) > 0.66 ? 0.3 + 0.7 * hash(i, h + 1) : 0.05)); } known.set(word, v); return v; };
// A fixed turn of those twelve, so no single disc has a name, as in a real model. Distances between words survive it.
const TURN = (() => { const m = []; for (let i = 0; i < 12; i++) { let v = range(12, (j) => gauss(j + i * 12, 41)); for (const u of m) { const k = dot(u, v); v = v.map((x, j) => x - u[j] * k); } const l = size(v); m.push(v.map((x) => x / l)); } return m; })();
/** The twelve disc values (0 to 1) for a word or for any set of features. Similar words get similar outlines. */
export const numbers = (word) => { const f = features(word), l = Math.max(0.9, size(f)); return TURN.map((r) => 0.5 + 0.5 * Math.tanh((2.7 * dot(r, f)) / l)); };
/** How alike two words are, 0 (nothing in common) to 1 (the same). */
export const near = (a, b) => dot(features(a), features(b)) / (size(features(a)) * size(features(b)));
/** A spot on a map for a word, about -100 to 100 each way. Alike words land close, and king - man + woman lands on queen. */
const SPOTS = { water: [-78, 40], sky: [-52, -62], light: [2, -66], metal: [34, 26], animal: [-8, 92], person: [66, -40], female: [2, 30], royal: [34, -8], kitchen: [38, 62], money: [66, 34], ground: [-34, 26], grammar: [0, 0] };
export const place = (word) => features(word).reduce((p, v, i) => add(p, SPOTS[KINDS[i]], v * 0.8), [0, 0]);
/** Odds from scores. They always add up to 1. temp below 1 sharpens them, above 1 flattens them. */
export const softmax = (list, temp = 1) => { const t = Math.max(0.02, temp), m = Math.max(...list), e = list.map((v) => Math.exp((v - m) / t)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
/** How much each word in a sentence matters to one that is looking. asks: what it looks for, by kind. Adds up to 1. */
export const LOOKS = { water: 0.95, sky: 1, light: 0.3, metal: 0.35, animal: 0.4, person: 0.4, kitchen: 0.2, money: 0.3, ground: 0.2 };
export const attend = (words, asks = LOOKS, sharp = 2.6) => softmax(words.map((w) => sharp * dot(KINDS.map((k) => asks[k] ?? 0), features(w))));
/** What a word becomes after looking back: a share of itself (own) plus what it took from the others. */
export const blend = (word, words, weights, own = 0.3) => features(word).map((v, i) => v * own + words.reduce((s, w, j) => s + weights[j] * features(w)[i], 0));
/** A score for every candidate, given the features of the last word. Feed the result to softmax. */
export const scores = (state, words, sharp = 10) => words.map((w) => (sharp * dot(features(state), features(w))) / size(features(w)));
/** The loss: 0 when the right word had all the odds, larger the smaller its share. */
export const miss = (p) => -Math.log(Math.max(1e-6, p));
/** The running example. ALONE: odds if silver never looked back (coin 69%, spoon 27%). ODDS: after it looks back at sea and rose (moon 58%). */
export const SENTENCE = ["Over", "the", "sea", "rose", "a", "silver"], CHOICES = ["coin", "spoon", "cloud", "moon", "star", "mist", "sun"];
export const WEIGHTS = attend(SENTENCE), AFTER = blend("silver", SENTENCE, WEIGHTS), ALONE = softmax(scores("silver", CHOICES, 8)), ODDS = softmax(scores(AFTER, CHOICES));

// ---- 2. Things in a space
export const DISCS = 12, THICK = 11, GAP = 5, STEP = THICK + GAP, STACK = DISCS * STEP, BLOCK = [150, 112, 46], ROW = 172;
/** Radius of the disc for a value from 0 to 1. */
export const radius = (v) => 19 + 57 * clamp(v);
const COATS = ["plum", "rose", "bone", "clay", "plum", "celadon", "bone", "rose", "clay", "plum", "celadon", "bone"];
/** The color of disc i. The same place in the stack has the same color in every word, so two words can be compared disc by disc. */
export const coat = (look, i) => look[COATS[i % 12]];
const frameOf = (w) => { const o = w.p([0, 0, 0]), a = w.p([1, 0, 0]), b = w.p([0, 1, 0]), k = Math.hypot(a[0] - o[0], b[0] - o[0]), se = w.eye[2]; return { k, se, ce: Math.sqrt(Math.max(0, 1 - se * se)) }; };
/** One turned disc on the page. c: page point of the middle of its underside. over: radius of the disc above, whose light and shade fall on this one. */
const SWEEP = (() => { const a = []; for (let i = 0; i <= 20; i++) a.push((i / 20) * Math.PI); for (const e of [0.02, 0.06, 0.1]) a.push(e, Math.PI - e); return a.sort((x, y) => x - y); })();
const rim = (x, y, q, b, h, se, side) => SWEEP.map((u) => { const s = Math.sin(u) * side, f = Math.atan2((h / 2) * s, b * Math.max(se, 0.001)), r = q + b * Math.cos(f); return [x + r * Math.cos(u), y + r * se * s + (h / 2) * Math.sin(f)]; });
function disc(g, look, c, r, color, { k, se, ce, lit = 0, over = 0, under = 0, t = THICK }) {
  const [x, y] = c, R = r * k, h = t * k * ce, b = Math.min(R * 0.2, 4.5 * k), q = R - b, yt = y - h, e = (rx) => `${rx} ${Math.max(rx * se, 0.01)} 0 0 0`;
  const my = y - h / 2, front = rim(x, my, q, b, h, se, 1), back = rim(x, my, q, b, h, se, -1);
  g.poly([...front, ...back.reverse()], { fill: g.linear([x - R, 0], [x + R, 0], [[0, shade(color, -0.3)], [0.16, shade(color, 0.04)], [0.27, shade(color, 0.42)], [0.36, shade(color, 0.1)], [0.62, shade(color, -0.12)], [1, shade(color, -0.6)]]), stroke: look.edge, width: 1.1 });
  // the lower half of the edge turns away from the light, or catches the lamp from the gap below
  const low = `M${x - q} ${y}A${e(q)} ${x + q} ${y}`;
  g.poly([...front, ...SWEEP.map((u) => [x - R * Math.cos(u), my + R * se * Math.sin(u) + h * 0.12])], { fill: shade(color, -0.6), alpha: 0.34 });
  if (lit > 0 && under) g.line(low, { stroke: g.linear([x - q, 0], [x + q, 0], [[0, alpha(look.spark, 0)], [0.3, alpha(look.spark, 0.95)], [0.7, alpha(look.spark, 0.95)], [1, alpha(look.spark, 0)]]), thick: 2.6 * k, alpha: lit, cap: "butt", blend: "screen" });
  // the top face: a groove left by the tool, then shade or light from above
  if (se > 0.01) g.with({ at: [x, yt], scale: [1, se] }, () => {
    g.circle([0, 0], q, { fill: g.linear([-q, -q], [q, q], [[0, shade(color, 0.36)], [0.55, shade(color, 0.08)], [1, shade(color, -0.2)]]), stroke: shade(color, 0.5), width: 0.7 });
    if (q > 24 * k) g.circle([0, 0], q - 5.5 * k, { stroke: shade(color, -0.45), width: 0.8, alpha: 0.55 }).circle([0, 0], q - 6.6 * k, { stroke: shade(color, 0.6), width: 0.6, alpha: 0.5 });
    const o = over * k;
    if (o && lit < 1) g.circle([0, 0], q, { fill: g.radial([0, 0], o + 16 * k, [[0, alpha(look.shadow, 0.7)], [Math.min(0.96, o / (o + 16 * k)), alpha(look.shadow, 0.6)], [1, alpha(look.shadow, 0)]]), alpha: 1 - lit });
    if (lit > 0) { const far = Math.max(o, 20 * k) + 46 * k, z = Math.max(o, 14 * k) / far; g.circle([0, 0], q, { fill: g.radial([0, 0], far, [[0, alpha(mix(look.spark, look.ink, 0.35), 1)], [z * 0.9, alpha(look.spark, 0.92)], [lerp(z, 1, 0.4), alpha(look.spark, 0.36)], [1, alpha(look.spark, 0)]]), alpha: lit, blend: "screen" }); }
  });
}
/** A word as numbers: twelve discs on a rod. totem(w, look, { at: middle of its foot, nums: from numbers(), lit: a lamp inside (the word we follow),
 *  dim: sent into the background, count: how many discs are on (0 to 12, they drop on from above), cap: false leaves the rod open at the top, glow: strength of the halo, watch: index of one disc to keep while the rest go dark }) */
export function totem(w, look, s) {
  const { at = [0, 0, 0], nums, lit = 0, dim = 0, count = DISCS, cap = true, glow = 1, watch } = s, { g } = w, F = frameOf(w), { k, ce } = F;
  return w.paint([at[0], at[1], at[2] + STACK / 2], () => {
    const p = (z) => w.p([at[0], at[1], at[2] + z]), top = Math.min(DISCS, Math.ceil(count)), rs = nums.map(radius), metal = mix(mix(look.brass, look.ground, dim * 0.72), look.spark, lit);
    if (lit > 0 && glow) g.glow(p(STACK * 0.45), 235 * k, look.spark, 0.2 * lit * glow).glow(p(STACK * 0.45), 120 * k, look.spark, 0.24 * lit * glow);
    const stick = (z0, z1) => { const a = p(z0), b = p(z1), t = 7 * k; g.line([a, b], { stroke: look.edge, thick: t + 2 * g.px, cap: "butt" }).line([a, b], { stroke: metal, thick: t, cap: "butt" }); if (lit > 0) g.line([a, b], { stroke: look.spark, thick: t * 2.6, alpha: 0.4 * lit, cap: "butt", blend: "screen" }).line([a, b], { stroke: look.flare, thick: t * 0.45, alpha: 0.8 * lit, cap: "butt" }); };
    stick(0, 3);
    for (let i = 0; i < top; i++) {
      const u = clamp(count - i), drop = (1 - easeOut(u)) * 90, z = 3 + i * STEP + drop, over = i + 1 < Math.min(DISCS, count) ? rs[i + 1] : 0, off = watch != null && i !== watch ? 0.75 : 0;
      const color = mix(coat(look, i), look.ground, Math.max(dim * 0.72, off));
      g.with({ alpha: smooth(u * 2) }, () => disc(g, look, p(z), rs[i], color, { ...F, lit: lit * u, over, under: i > 0 }));
      stick(z + THICK, i + 1 < DISCS ? z + STEP + 1 : z + THICK + 8);
    }
    if (count < DISCS) stick(3 + top * STEP, STACK + 8);
    if (cap) { const c = p(STACK + 11), r = 9 * k; g.circle(c, r, { fill: g.radial(c, r * 1.05, [[0, shade(metal, 0.6)], [0.5, metal], [1, shade(metal, -0.4 * (1 - lit))]], add(c, [-r * 0.35, -r * 0.4])), stroke: look.edge, width: 1 }); if (lit > 0) g.glow(c, 40 * k, look.spark, 0.7 * lit); }
  }, { nudge: s.nudge });
}
/** Page point on the outside of disc i of a totem: side -1 left, 1 right. For handles and labels. */
export const discEdge = (w, at, nums, i, side = 1) => { const { k } = frameOf(w), p = w.p([at[0], at[1], at[2] + 3 + i * STEP + THICK / 2]); return [p[0] + side * radius(nums[i]) * k, p[1]]; };

const WIDTHS = { a: 413, b: 525, c: 408, d: 523, e: 400, f: 333, g: 458, h: 531, i: 263, j: 240, k: 496, l: 256, m: 788, n: 541, o: 498, p: 530, q: 527, r: 362, s: 336, t: 335, u: 535, v: 454, w: 709, x: 456, y: 453, z: 398, " ": 213, ".": 236, ",": 236, "'": 213, "%": 668 };
/** Width of a word set in Garamond at a size, without a canvas, so layouts and handles can use it. */
export const wordWidth = (text, type = 40) => [...text].reduce((s, c) => s + (WIDTHS[c] ?? (/[A-Z]/.test(c) ? 690 : 497)), 0) * type * 0.001;
/** A bone block with a word cut into it. block(w, look, { at: middle of its base, text, lit (turns citron: the word we follow), dim, size: [wide, deep, tall], type: lettering size, on: "front" or "top", ink, alpha, turn }) */
export function block(w, look, s) {
  const { at = [0, 0, 0], text = "", lit = 0, dim = 0, size: [x, y, z] = BLOCK, on = "front", alpha: a = 1 } = s, { g } = w, color = mix(mix(s.color ?? look.bone, look.spark, lit * 0.9), look.ground, dim * 0.62);
  const type = Math.min(s.type ?? (on === "top" ? y * 0.52 : z * 0.86), ((x - 20) / wordWidth(text || "a", 1))), ink = s.ink ?? mix(look.edge, look.plum, 0.18);
  if (lit > 0) w.paint([at[0], at[1], at[2]], () => g.glow(w.p([at[0], at[1], at[2] + z / 2]), x * 1.1, look.spark, 0.26 * lit * a), { nudge: 1e4 });
  w.box({ at, size: [x, y, z], color, alpha: a, turn: s.turn });
  if (s.turn) return w;
  const face = (h, v) => { g.with({ alpha: a }, () => {
    g.rect(-h / 2 + 5, -v / 2 + 5, h - 10, v - 10, { stroke: shade(color, -0.42), width: 0.8, alpha: 0.5, r: 1.5 });
    g.line([[-h / 2 + 1, -v / 2 + 1.2], [h / 2 - 1, -v / 2 + 1.2]], { stroke: shade(color, 0.75), width: 1.2, alpha: 0.8 * (1 - dim) });
    g.type(text, [0.8, type * -0.035 + 1.1], type, { fill: shade(color, 0.7), alpha: 0.75 }).type(text, [0, type * -0.035], type, { fill: ink });
  }); };
  return on === "top" ? w.decal([at[0], at[1], at[2] + z], [1, 0, 0], [0, -1, 0], () => face(x, y)) : w.decal([at[0], at[1] - y / 2, at[2] + z / 2], [1, 0, 0], [0, 0, -1], () => face(x, z));
}
/** A long lacquered bench for a sentence to stand on. bench(w, look, { at: middle of its base, size: [long, deep, tall] }) */
export function bench(w, look, { at = [0, 0, 0], size: [x, y, z] = [6 * ROW, 150, 26], color = mix(look.plum, look.night, 0.55), alpha: a = 1 }) {
  w.box({ at, size: [x, y, z], color, alpha: a });
  return w.decal([at[0], at[1] - y / 2, at[2] + z / 2], [1, 0, 0], [0, 0, -1], (g) => g.with({ alpha: a }, () => g.rect(-x / 2 + 7, z / 2 - 7, x - 14, 1.6, { fill: look.brass, alpha: 0.75 })));
}
/** One floor of the model: a slab of smoked glass. floor(w, look, { at: middle of its top, size: [long, deep, thick], holes: [[x, y], ...] where rods pass, lit: index of the hole with light in it }). Draw floors from the lowest up, each with its own done(). */
export function floor(w, look, { at = [0, 0, 0], size: [x, y, z] = [6 * ROW + 40, 210, 16], holes = [], lit = -1, alpha: a = 1 }) {
  const { g } = w, c = (i, j, h) => w.p([at[0] + (i * x) / 2, at[1] + (j * y) / 2, at[2] + h]), rim = mix(look.smoke, look.ink, 0.45), sx = w.eye[0] > 0 ? 1 : -1;
  return w.paint([at[0], at[1], at[2] - z / 2], () => g.with({ alpha: a }, () => {
    const top = [c(-1, -1, 0), c(1, -1, 0), c(1, 1, 0), c(-1, 1, 0)];
    g.poly(top, { fill: g.linear(top[3], top[1], [[0, alpha(look.smoke, 0.1)], [0.45, alpha(look.smoke, 0.24)], [0.52, alpha(look.smoke, 0.34)], [0.6, alpha(look.smoke, 0.2)], [1, alpha(look.smoke, 0.26)]]) });
    for (const q of [[c(-1, -1, 0), c(1, -1, 0), c(1, -1, -z), c(-1, -1, -z)], [c(sx, -1, 0), c(sx, 1, 0), c(sx, 1, -z), c(sx, -1, -z)]]) g.poly(q, { fill: g.linear(q[0], q[3], [[0, alpha(look.smoke, 0.72)], [1, alpha(look.smoke, 0.26)]]), stroke: alpha(look.edge, 0.7), width: 1 });
    g.poly(top, { stroke: rim, width: 1.2, alpha: 0.8 });
    const F = frameOf(w);
    holes.forEach((h, i) => { const q = w.p([at[0] + h[0], at[1] + h[1], at[2]]), r = 13 * F.k; g.ellipse(q, r, r * F.se, { fill: i === lit ? mix(look.spark, look.brass, 0.3) : shade(look.brass, -0.55), stroke: i === lit ? look.spark : shade(look.brass, -0.2), width: 1.2 }); if (i === lit) g.glow(q, 90 * F.k, look.spark, 0.5); });
  }), { nudge: 1e3 });
}

// ---- 3. Light. Page points, so take them from w.p(...) when they start on something in a space.
/** The soft halo around any thread of light. halo(g, points, color, thick, strength) */
export const halo = (g, pts, color, thick, a = 1, cap = "round") => { const n = Math.round(clamp(((thick * 4) / g.px) * Math.min(1, a), 6, 15)); for (let i = 0; i < n; i++) g.line(pts, { stroke: color, thick: thick * (1.4 + 11 * ((i + 0.5) / n) ** 1.7), alpha: (0.36 / n) * a, blend: "screen", cap }); };
/** The lit rod: the one thread that runs through a page. rod(g, look, points, { thick, lit, color, t: seconds, adds beads of light that travel along it, back: true makes them run the other way, tip: true for a glow where the thread ends in the open }) */
export function rod(g, look, pts, o = {}) {
  const { thick = 7, lit = 1, color = look.spark, t, back, every = 150, speed = 60, tip } = o; if (pts.length < 2) return g;
  halo(g, pts, color, thick, lit); if (tip) g.glow(pts.at(-1), thick * 8, color, 0.5 * lit);
  g.line(pts, { stroke: look.edge, thick: thick + 2 * g.px, cap: "round" }).line(pts, { stroke: mix(look.brass, color, lit), thick, cap: "round" }).line(pts, { stroke: look.flare, thick: thick * 0.4, alpha: 0.75 * lit, cap: "round" });
  if (t != null) g.line(pts, { stroke: look.flare, thick: thick * 0.95, alpha: 0.95 * lit, dash: [thick * 2.6, every - thick * 2.6], dashAt: (back ? 1 : -1) * t * speed, cap: "round" });
  return g;
}
export const STRAND = 26; // thickness of a strand that carries all of the weight
/** One word looking back at another: an arc of light from the looker's totem to the other's, as thick as the weight. Beads run toward the one that looks.
 *  strand(g, look, from, to, weight, { grow: how far it has reached, rise: how high it arches, t: seconds, color }) */
export const strandPath = (a, b, rise = 0.55) => { const h = dist(a, b) * rise + 46; return cubic(a, [lerp(a[0], b[0], 0.12), a[1] - h], [lerp(a[0], b[0], 0.88), b[1] - h], b, 44); };
export function strand(g, look, from, to, weight, { grow = 1, rise, t, color = look.spark, alpha: a = 1 } = {}) {
  const all = strandPath(from, to, rise), n = Math.max(2, Math.ceil(grow * all.length)), pts = all.slice(0, n), thick = Math.max(0.9, STRAND * weight); if (grow <= 0.02) return g;
  if (weight > 0.05) halo(g, pts, color, Math.min(8, thick * 0.8), a * 0.8);
  g.line(pts, { stroke: color, thick, alpha: lerp(0.35, 0.9, clamp(weight * 3)) * a, cap: "round" }).line(pts, { stroke: look.flare, thick: thick * 0.3, alpha: 0.6 * a, cap: "round" });
  if (t != null && weight > 0.08) g.line(pts, { stroke: look.flare, thick: thick * 0.7, alpha: 0.9 * a, dash: [thick * 0.6, 74 - thick * 0.6], dashAt: t * 46, cap: "round" });
  if (grow > 0.98) g.glow(to, 26 + thick * 2.4, color, 0.55 * a);
  return g;
}

// ---- 4. The chime: candidate words hang from a brass bar, each on a thread as long as its odds. All the threads together are always `reach` long.
export const REACH = 600, HUNG = [116, 34, 42], SPAN = 134;
/** Where everything hangs: [{ x, top, end (where the thread meets the block), foot (bottom of the block) }]. at: middle of the bar. */
export const hang = ({ at = [0, 0], odds, gap = SPAN, reach = REACH }) => odds.map((p, i) => { const x = at[0] + (i - (odds.length - 1) / 2) * gap, top = at[1] + 30, end = top + 16 + p * reach; return { x, top, end, foot: end + 11 + HUNG[2] }; });
/** chime(g, look, { at, words, odds, gap, reach, pick: index of the word that was chosen, lit: how lit it is, light: how lit the bar and threads are, extra: blank words running off each side, t: seconds, a slight sway, percent: writes each share above the bar, dim: per word (i) => 0 to 1, others: how visible the words that were not picked are, 0 to 1 }) */
export function chime(g, look, s) {
  const { at = [0, 0], words, odds, gap = SPAN, pick = -1, lit = 1, light = 1, extra = 0, t = 0, percent = 0, dim, others = 1 } = s, all = hang(s), n = words.length, half = ((n - 1) / 2 + extra) * gap + 74, view = g.env.view;
  const w = space(g, { yaw: 0, pitch: 12, at: [0, at[1]] }), put = (y) => -(y - at[1]) / Math.cos(rad(12));
  const spool = (x, on) => { const y = at[1]; g.rect(x - 11, y - 21, 22, 42, { fill: g.linear([0, y - 21], [0, y + 21], [[0, shade(look.brass, -0.1)], [0.3, shade(look.brass, 0.4)], [0.6, look.brass], [1, shade(look.brass, -0.5)]]), stroke: look.edge, width: 1, r: 2 }).rect(x - 6, y - 17, 12, 34, { fill: mix(shade(look.brass, -0.4), look.spark, on), r: 1 }); for (const k of [-3, 0, 3]) g.line([[x + k - 1.5, y - 16], [x + k + 1.5, y + 16]], { stroke: mix(look.edge, look.spark, on), width: 0.9, alpha: 0.6 }); };
  g.rect(at[0] - half, at[1] - 11, half * 2, 22, { fill: g.linear([0, at[1] - 11], [0, at[1] + 11], [[0, shade(look.brass, -0.2)], [0.28, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.6)]]), stroke: look.edge, width: 1.1 });
  if (light > 0) g.line([[at[0] - half + 6, at[1] + 8], [at[0] + half - 6, at[1] + 8]], { stroke: g.linear([at[0] - half, 0], [at[0] + half, 0], [[0, alpha(look.spark, 0)], [0.5, look.spark], [1, alpha(look.spark, 0)]]), thick: 3, alpha: light, blend: "screen" });
  const one = (x, end, text, on, p, i, faint) => {
    if (x < view[0] - 90 || x > view[2] + 90) return;
    const vis = i === pick ? 1 : others; if (vis <= 0) return spool(x, faint ? 0 : light);
    const sw = Math.sin(t * 0.7 + i * 1.9) * Math.min(3, (end - at[1]) * 0.01), xe = x + sw, L = [[x, at[1] + 16], [xe, end]];
    if (!faint) halo(g, L, look.spark, 3.6, light * 0.8 * vis);
    g.line(L, { stroke: mix(look.brass, look.spark, light * (faint ? 0.25 : 1)), thick: faint ? 1.4 : 3.4, alpha: (faint ? 0.6 : 1) * vis, cap: "butt" });
    spool(x, faint ? 0 : light);
    g.circle([xe, end + 4], 6, { stroke: look.edge, thick: 5.4, alpha: vis }).circle([xe, end + 4], 6, { stroke: faint ? shade(look.brass, -0.4) : look.brass, thick: 3.4, alpha: vis });
    const size = faint ? [84, 26, 28] : HUNG;
    block(w, look, { at: [xe, 0, put(end + 11 + size[2] * 0.978)], text, size, lit: on, dim: faint ? 0.86 : dim ? dim(i) : 0, type: 33, alpha: vis });
    if (percent > 0 && !faint) w.label(p < 0.005 ? "0%" : `${Math.round(p * 100)}%`, [x, 0, put(at[1] - 38)], { alpha: percent, size: 15 });
  };
  for (let i = 0; i < extra; i++) for (const d of [-1, 1]) one(at[0] + d * ((n - 1) / 2 + i + 1) * gap, at[1] + 40 + 14 * hash(i, d + 5), "", 0, 0, i + 20, true);
  words.forEach((word, i) => one(all[i].x, all[i].end, word, i === pick ? lit : 0, odds[i], i, false));
  w.done(); return all;
}

// ---- 5. Knobs. A model is nothing but settings like these, so many that nobody sets them by hand.
/** One knob from the front. turn: degrees, 0 points up. dial(g, look, center, radius, turn, { lit: citron pointer, hot: ember, it is being blamed, was: draws a faint mark where it pointed before, dim, color }) */
export function dial(g, look, c, r, turnTo, { lit = 0, hot = 0, was, dim = 0, color = look.bone, alpha: a = 1 } = {}) {
  const base = mix(color, look.ground, dim * 0.72), skirt = mix(look.night, look.plum, 0.35), up = rad(turnTo - 90), small = r < 26;
  return g.with({ alpha: a }, () => {
    g.circle(add(c, [r * 0.16, r * 0.24]), r * 1.12, { fill: alpha(look.shadow, 0.5) });
    if (hot > 0) g.glow(c, r * 2.6, look.ember, 0.6 * hot);
    g.circle(c, r, { fill: g.linear(add(c, [-r, -r]), add(c, [r, r]), [[0, shade(skirt, 0.3 * (1 - dim))], [1, shade(skirt, -0.4)]]), stroke: mix(look.edge, look.ember, hot), width: 1.1 + hot });
    if (!small) g.line(range(48, (i) => [polar(r * 0.985, (i / 48) * TAU + up, c), polar(r * 0.84, (i / 48) * TAU + up, c)]), { stroke: shade(skirt, 0.5), width: 1, alpha: 0.5 * (1 - dim) });
    const q = r * 0.78; g.circle(c, q, { fill: g.linear(add(c, [-q, -q]), add(c, [q, q]), [[0, shade(base, 0.45)], [0.5, base], [1, shade(base, -0.32)]]), stroke: look.edge, width: 1 });
    if (!small) g.circle(c, q * 0.8, { fill: g.linear(add(c, [q, q]), add(c, [-q, -q]), [[0, shade(base, 0.28)], [0.6, base], [1, shade(base, -0.16)]]), stroke: shade(base, -0.34), width: 0.7 });
    if (was != null) g.line([polar(r * 1.12, rad(was - 90), c), polar(r * 1.4, rad(was - 90), c)], { stroke: look.soft, thick: r * 0.07, cap: "butt" });
    const P = [polar(r * 0.16, up, c), polar(r * 0.7, up, c)]; g.line(P, { stroke: mix(mix(look.edge, look.spark, lit), look.ember, hot), thick: r * 0.15, cap: "round", alpha: 1 - dim * 0.35 });
    if (was != null) g.line([polar(r * 1.12, up, c), polar(r * 1.4, up, c)], { stroke: mix(look.spark, look.ember, hot), thick: r * 0.09, cap: "butt" });
  });
}
/** Many knobs, for a wall of them. at: the middle of the first one. turn, lit and hot are functions of (i, j). Skips the ones off the screen. dials(g, look, { at, cols, rows, gap, r, turn, lit, hot, dim, skip: (i, j) => true to leave one out }) */
export function dials(g, look, { at = [0, 0], cols, rows, gap = 64, r = 20, turn: tu = (i, j) => spread(i + j * 97, 3) * 140, lit = () => 0, hot = () => 0, dim = 0.5, skip = () => false }) {
  const [x0, y0, x1, y1] = g.env.view;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const c = [at[0] + i * gap, at[1] + j * gap]; if (c[0] < x0 - r * 2 || c[0] > x1 + r * 2 || c[1] < y0 - r * 2 || c[1] > y1 + r * 2 || skip(i, j)) continue; dial(g, look, c, r, tu(i, j), { lit: lit(i, j), hot: hot(i, j), dim }); }
  return g;
}

/** The miss: an ember bar from the right answer to the guess, with a tick standing on the right answer. Works at any angle. missBar(g, look, right, guess, { grow: 0 to 1, how far it has reached, thick, glow }) */
export function missBar(g, look, right, guess, { grow = 1, thick = 14, glow = 1, alpha: a = 1 } = {}) {
  if (grow <= 0) return g; const end = [lerp(right[0], guess[0], grow), lerp(right[1], guess[1], grow)], L = dist(right, guess) || 1, n = [(-(guess[1] - right[1]) / L) * thick * 1.45, ((guess[0] - right[0]) / L) * thick * 1.45];
  g.line([right, end], { stroke: look.edge, thick: thick + 3, cap: "butt", alpha: a }).line([right, end], { stroke: look.ember, thick, cap: "butt", alpha: a }).line([add(right, n), add(right, n, -1)], { stroke: look.ember, thick: thick * 0.29, cap: "butt", alpha: grow * a });
  if (glow) g.glow([(right[0] + guess[0]) / 2, (right[1] + guess[1]) / 2], 40 + L * 0.6, look.ember, 0.3 * grow * glow * a);
  return g;
}
/** A lacquered board for knobs to sit in, with a brass screw in each corner. board(g, look, [x, y, width, height]) */
export function board(g, look, [x, y, W, H], { color = mix(look.plum, look.night, 0.72), alpha: a = 1 } = {}) {
  return g.with({ alpha: a }, () => {
    g.rect(x + 10, y + 18, W, H, { fill: alpha(look.shadow, 0.5), r: 12 }).rect(x, y + 9, W, H, { fill: shade(color, -0.5), stroke: look.edge, width: 1, r: 12 });
    g.rect(x, y, W, H, { fill: g.linear([x, y], [x + W, y + H], [[0, shade(color, 0.14)], [0.4, color], [1, shade(color, -0.3)]]), stroke: look.edge, width: 1.2, r: 12 }).rect(x + 9, y + 9, W - 18, H - 18, { stroke: look.brass, width: 1.2, alpha: 0.55, r: 7 });
    g.line([[x + 14, y + 1.6], [x + W - 14, y + 1.6]], { stroke: shade(color, 0.6), width: 1.2, alpha: 0.7 });
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const c = [x + 26 + i * (W - 52), y + 26 + j * (H - 52)], t = rad(20 + 55 * i + 80 * j); g.circle(c, 7.5, { fill: g.linear(add(c, [-7, -7]), add(c, [7, 7]), [[0, shade(look.brass, 0.4)], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1 }).line([polar(5.4, t, c), polar(-5.4, t, c)], { stroke: look.edge, thick: 1.7 }); }
  });
}

// ---- 6. Pictures, made of small square tiles
/** The picture the running sentence ends in: a silver moon over the sea. moonrise(look)(x, y) is a color in Lab. The moon is at 0,0 with radius 1 and the horizon is at y 2.3. Any crop works. */
const SEAS = [[-0.25, -0.48, 0.3], [0.27, -0.42, 0.19], [0.42, -0.1, 0.23], [0.74, -0.26, 0.1], [-0.62, -0.12, 0.27], [-0.5, 0.12, 0.2], [-0.2, 0.42, 0.2], [-0.52, 0.42, 0.11], [0.64, 0.12, 0.14], [0.45, 0.26, 0.11]];
export const moonrise = (look) => {
  const c = Object.fromEntries(["night", "plum", "rose", "clay", "spark", "bone", "edge", "smoke", "ground"].map((k) => [k, lab(look[k])])), m = (a, b, t) => { t = clamp(t); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }, mix3 = (a, b) => m(a, b, 0.22), H = 2.3;
  const hill = (x) => H - Math.max(0, 0.62 * Math.exp(-(((x + 4.3) / 1.5) ** 2)) + 0.36 * Math.exp(-(((x + 2.5) / 0.8) ** 2)) + 0.5 * Math.exp(-(((x - 5.6) / 1.9) ** 2)) + 0.05 * noise2(x * 2.4, 1, 4) - 0.05);
  return (x, y) => {
    const d = Math.hypot(x, y);
    if (d < 1) { const sea = Math.max(...SEAS.map(([a, b, r]) => 1.25 - Math.hypot(x - a, y - b) / r)) + noise2(x * 7, y * 7, 9) * 0.35; return m(m(c.bone, c.spark, 0.34 + 0.22 * y), mix3(c.smoke, c.rose), 0.05 + 0.52 * smooth(sea * 1.5) + 0.1 * d ** 4); }
    const halo = Math.exp(-(d - 1) * 1.25);
    if (y < hill(x)) { const u = clamp((y + 3.4) / (H + 3.4)); let q = u < 0.55 ? m(c.night, c.plum, u / 0.55) : m(c.plum, m(c.rose, c.clay, 0.5), (u - 0.55) / 0.5); q = m(q, c.spark, 0.62 * halo); const I = Math.floor(x * 2), J = Math.floor(y * 2), n = I * 131 + J, near1 = (v, o, s) => Math.abs(v - (o + 0.2 + 0.6 * hash(n, s)) / 2) < 0.0552; return hash(n, 6) > 0.7 && u < 0.6 && d > 1.7 && near1(x, I, 7) && near1(y, J, 8) ? m(q, c.bone, 0.45 + 0.4 * hash(n, 9)) : q; }
    if (y < H) return m(c.edge, c.night, 0.75);
    const w = y - H, near = 0.34 + w * 0.42, wave = noise2(x * (1.5 / (0.4 + w * 0.5)), y * 7, 6), path = Math.exp(-((x / near) ** 2)) * smooth((wave + 0.62 - 0.1 * w) * 1.7);
    let q = m(m(c.rose, c.plum, 0.62), c.night, clamp(w / 2.6)); q = m(q, c.edge, 0.34 * smooth(-wave * 1.6)); return m(q, m(c.spark, c.bone, 0.35), path * (0.95 - 0.1 * w));
  };
};
/** Reads a picture into tiles: { cols, rows, lab: [[L,a,b],...] }. box is [x, y, width, height] in the picture's own units. Do this once, outside draw. */
export const cells = (picture, box, cols, rows) => ({ cols, rows, lab: range(cols * rows, (i) => picture(box[0] + (((i % cols) + 0.5) / cols) * box[2], box[1] + ((Math.floor(i / cols) + 0.5) / rows) * box[3])) });
/** How bright a tile is, 0 to 1, for pages that need plain numbers. */
export const light = (c) => clamp((c[0] - 0.12) / 0.8);
/** The real recipe for spoiling a picture: keep sqrt(1 - n) of it and add sqrt(n) of random color. n 0 is the picture, 1 is pure noise. The noise in each tile is fixed by its number, so running n from 1 to 0 takes that same noise away. */
export const noised = (c, i, n) => { if (n <= 0.0005) return c; const k = Math.sqrt(1 - n), s = Math.sqrt(n), z = 0.45; return [clamp(z + (c[0] - z) * k + gauss(i, 21) * s * 0.15, lerp(0.1, 0.24, n), 0.96), 0.02 + (c[1] - 0.02) * k + gauss(i, 22) * s * 0.034, 0.02 + (c[2] - 0.02) * k + gauss(i, 23) * s * 0.034]; };
/** Lays a picture out in tiles. mosaic(g, look, pic, { at: top left corner, size: of one tile, noise: a number or (i, col, row) => number, color: (i, col, row) => color to use instead, gap, show: (i, col, row) => 0 to 1, bed: false leaves out the dark backing }) */
export function mosaic(g, look, pic, { at = [0, 0], size: q = 20, noise = 0, color, gap = 0.03, show, bed = true } = {}) {
  const [x0, y0, x1, y1] = g.env.view, { cols, rows } = pic, a = clamp(Math.floor((x0 - at[0]) / q), 0, cols), b = clamp(Math.ceil((x1 - at[0]) / q), 0, cols), c = clamp(Math.floor((y0 - at[1]) / q), 0, rows), d = clamp(Math.ceil((y1 - at[1]) / q), 0, rows), x = g.ctx, s = q * (1 - gap), o = (q - s) / 2, fine = q / g.px > 9, hi = alpha(look.flare, 0.12), lo = alpha(look.shadow, 0.15), same = typeof noise === "number";
  if (same && pic.kept !== noise) { pic.kept = noise; pic.ink = []; }
  if (bed) g.rect(at[0] - q * 0.3, at[1] - q * 0.3, cols * q + q * 0.6, rows * q + q * 0.6, { fill: look.edge });
  for (let r = c; r < d; r++) for (let k = a; k < b; k++) {
    const i = r * cols + k, on = show ? show(i, k, r) : 1; if (on <= 0.02) continue;
    const X = at[0] + k * q + o, Y = at[1] + r * q + o, ink = () => { const L = noised(pic.lab[i], i, same ? noise : noise(i, k, r)), lift = (hash(i, 31) - 0.5) * 0.022; return unlab([L[0] + lift, L[1], L[2]]); };
    x.globalAlpha = on; x.fillStyle = color ? color(i, k, r) : same ? (pic.ink[i] ??= ink()) : ink(); x.fillRect(X, Y, s, s);
    if (fine) { x.fillStyle = hi; x.fillRect(X, Y, s, s * 0.09); x.fillRect(X, Y, s * 0.09, s); x.fillStyle = lo; x.fillRect(X, Y + s * 0.91, s, s * 0.09); x.fillRect(X + s * 0.91, Y, s * 0.09, s); }
  }
  x.globalAlpha = 1; return g;
}
/** Slides a small grid of weights over a grid of numbers. kernel is rows of numbers. Returns { cols, rows, v }: one number for each place it fits. */
export function convolve(v, cols, rows, kernel) { const n = kernel.length, C = cols - n + 1, R = rows - n + 1; return { cols: C, rows: R, v: range(C * R, (i) => { const x = i % C, y = Math.floor(i / C); let s = 0; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) s += kernel[b][a] * v[(y + b) * cols + x + a]; return s; }) }; }
/** An open brass frame to slide over a picture or a line of text. sash(g, look, [x, y, width, height] of the opening, { bar: width of the brass, tint: light on the opening }) */
export function sash(g, look, [x, y, W, H], { bar = 12, tint = 0, alpha: a = 1 } = {}) {
  const i = [[x, y], [x + W, y], [x + W, y + H], [x, y + H]], o = [[x - bar, y - bar], [x + W + bar, y - bar], [x + W + bar, y + H + bar], [x - bar, y + H + bar]];
  return g.with({ alpha: a }, () => {
    g.poly([o.map((p) => add(p, [bar * 0.5, bar * 0.8])), i.map((p) => add(p, [bar * 0.5, bar * 0.8])).reverse()], { fill: alpha(look.shadow, 0.5), rule: "evenodd" });
    if (tint) g.poly(i, { fill: alpha(look.spark, 0.16 * tint), blend: "screen" });
    [0.42, -0.16, -0.42, 0.14].forEach((k, n) => { const m = (n + 1) % 4; g.poly([o[n], o[m], i[m], i[n]], { fill: shade(look.brass, k), stroke: look.edge, width: 1 }); });
    g.poly(i, { stroke: shade(look.brass, 0.7), width: 1, alpha: 0.7 });
    for (const p of o) g.circle([lerp(p[0], x + W / 2, bar / 2 / (W / 2 + bar)), lerp(p[1], y + H / 2, bar / 2 / (H / 2 + bar))], bar * 0.17, { fill: shade(look.brass, -0.5), stroke: look.edge, width: 0.7 });
  });
}
/** A bone card with lines of type on it. card(g, look, { at: middle, size: [w, h], lines: ["...", ...], type, turn: degrees, lit, dim }) */
export function card(g, look, { at = [0, 0], size: [W, H] = [240, 150], lines = [], type = 24, turn: tu = 0, lit = 0, dim = 0, alpha: a = 1 }) {
  const paper = mix(mix(look.bone, look.spark, lit * 0.8), look.ground, dim * 0.6);
  return g.with({ at, rot: rad(tu), alpha: a }, () => {
    if (lit > 0) g.glow([0, 0], W * 0.95, look.spark, 0.32 * lit);
    g.rect(-W / 2 + 5, -H / 2 + 9, W, H, { fill: alpha(look.shadow, 0.55), r: 5 }).rect(-W / 2, -H / 2 + 4, W, H, { fill: shade(paper, -0.5), stroke: look.edge, width: 1, r: 5 });
    g.rect(-W / 2, -H / 2, W, H, { fill: g.linear([-W / 2, -H / 2], [W / 2, H / 2], [[0, shade(paper, 0.3)], [0.5, paper], [1, shade(paper, -0.12)]]), stroke: look.edge, width: 1.1, r: 5 });
    lines.forEach((l, i) => g.type(l, [-W / 2 + type * 0.9, (i - (lines.length - 1) / 2) * type * 1.3], type, { anchor: "left", fill: mix(look.edge, look.plum, 0.18) }));
  });
}
