import { clamp, hash, lerp, phase, range, mod, TAU, P, add, sub, unit, dist, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { moon } from "./parts.mjs";

// The sentence is the road. Everyone in it stands on their own word and walks to the left, so whoever is said first is in front.
// p: the dog behind (0) or in front (1). u: the man (0) or the moon (1). road: which sentence is underfoot. q: the Latin words as said (0) or shuffled (1).
const SET = (tall) => (tall
  ? { size: 47, band: 76, front: -186, back: 190, mid: -38, slope: 0.54, fig: 0.98, dog: 0.96, gap: 1300 }
  : { size: 78, band: 118, front: -292, back: 302, mid: -58, slope: 0, fig: 1, dog: 1.2, gap: 1900 });
const on = (S, a) => [a * Math.cos(S.slope), a * Math.sin(S.slope)]; // a place along the road, on the page
/** What the road says now, for somebody who can't see it. */
const told = (s) => { const who = s.u > 0.5 ? "moon" : "man"; return s.p > 0.5 ? `The dog walks the ${who}, out in front with the leash pulled straight` : `The ${who} walks the dog, which follows on a slack leash`; };

export default {
  ask: "How can the same five words mean two different things?",
  live: true, still: 0.7,
  opening: { p: 0, u: 0, road: 0, q: 0 },
  frame: [-560, -390, 1050, 560], tall: [-312, -440, 640, 680],
  title: { set: { p: 1 }, frame: [-560, -345, 1070, 500], tall: [-312, -310, 640, 560], at: "bl", room: [0.02, 0.05, 0.98, 0.73] },
  beats: [
    { say: "The man walks the dog. He goes in front, and the dog follows on its leash.", set: {}, at: "bl" },
    { say: "Swap two words, and the dog walks the man.", size: "l", set: { p: 1 }, tall: [-312, -330, 640, 640], at: "tl", room: [0.02, 0.1, 0.98, 0.98] },
    { say: "In English the place before walks belongs to whoever does the walking. Any name that lands there leads.", set: { p: 1 }, frame: [-560, -186, 470, 334], tall: [-330, -290, 330, 350], at: "bl" },
    { say: "The place after walks belongs to whoever gets walked. The word man is spelled the same as before. Its place put him there.", set: { p: 1 }, frame: [-10, -334, 540, 474], tall: [6, -230, 330, 420], at: "tl", room: [0, 0, 1, 1] },
    { say: "The moon walks the dog. Nobody has ever seen it happen, and you still know who leads. The places tell you, whatever words fill them.", set: { u: 1 }, frame: [-560, -390, 1050, 560], tall: [-312, -470, 640, 720], at: "tr", room: [0.02, 0.08, 0.98, 0.98] },
    { say: "Latin does it another way. {la:Vir ducit canem} says the man leads the dog, and the tag -em on the dog's word marks the one being led.", set: { road: 1 }, tall: [-312, -440, 640, 680], at: "bl" },
    { say: "So in Latin the words can trade places, and the man still leads. The tag goes wherever the dog's word goes.", set: { road: 1, q: 1 }, at: "br" },
    { say: "English had tags like that a thousand years ago, and most of them wore away. He and him still change. Man and dog don't, so English lets their places say who does what.", set: { road: 2, p: 1 }, frame: [-560, -390, 1050, 560], tall: [-312, -330, 640, 580], at: "tl", room: [0.02, 0.1, 0.98, 0.98] },
  ],
  play: { say: "Send in the moon. Then drag the dog until it is the one walking the moon.", set: { p: 0, road: 0, u: 0, q: 0 }, frame: [-560, -390, 1050, 560], tall: [-312, -440, 640, 680], at: "bl" },
  handles: [{ key: "p", min: 0, max: 1, step: 1, glide: true, keeps: true, label: "The dog, behind or in front", from: 9, value: told, at: (s, env) => { const S = SET(env.tall), c = on(S, lerp(S.back, S.front, s.p)); return [c[0] + 6, c[1] - 104 * S.dog]; } }],
  buttons: [{ name: "moon", label: "Send in the moon", from: 9, lasts: 1.6, set: { u: 1 }, says: (s) => told({ ...s, u: 1 }) }, { name: "man", label: "Bring back the man", from: 9, lasts: 1.6, set: { u: 0 }, says: (s) => told({ ...s, u: 0 }) }],
  strip: [1, 2, 5, 8],
  draw(g, s, env) {
    const { look } = env, V = env.view, t = env.t, S = SET(env.tall), { p, u } = s, tan = Math.tan(S.slope);
    country(g, look, V, S, s);
    road(g, look, V, S, s);
    // who stands where
    const actor = lerp(S.front, S.back, p), out = -Math.cos(p * Math.PI) * 1100 * phase(u, 0, 0.62), manAt = on(S, actor + out), dogAt = on(S, lerp(S.back, S.front, p)), steps = s.road * 4 + p * 2 + u * 3;
    const M = manPose({ lead: 1 - p, step: steps, t, tan }), D = dogPose({ lead: p, step: s.road * 5 + p * 3 + u * 2, t, tan });
    const world = (at, k, q) => [at[0] + q[0] * k, at[1] + q[1] * k];
    const r = 92 * S.fig, sway = 7 * Math.sin(t * 0.9), m = add(on(S, actor), [lerp(-6, 30, p), -262 * S.fig + sway - 820 * (1 - phase(u, 0.36, 1))]), knot = add(m, [lerp(26, -40, p) * S.fig, 88 * S.fig]);
    if (u > 0.3) { moon(g, look, m, r); const c = on(S, actor); g.ellipse(add(c, [0, 3]), r * 0.8 * phase(u, 0.6, 1), 7, { fill: look.bone, alpha: 0.5 }, S.slope); }
    if (u < 0.7) g.with({ at: manAt, scale: S.fig }, () => man(g, look, M));
    // the leash: one fixed length, so it hangs when they are close and pulls straight when they are not
    const ring = world(dogAt, S.dog, D.ring), hand = P(world(manAt, S.fig, M.hand), knot, phase(u, 0.36, 0.64)), full = env.tall ? 366 : 612, d = dist(ring, hand), sag = d < full ? Math.sqrt((3 * full * (full - d)) / 8) : 0, tug = 2.2 * Math.sin(t * 9) * p * clamp((d - full * 0.9) / (full * 0.1));
    const line = range(41, (i) => { const v = i / 40, q = P(ring, hand, v), y = q[1] + (4 * sag + tug * 3) * v * (1 - v); const low = q[0] * tan - 5; return [q[0], low - 11 * Math.log(1 + Math.exp((low - y) / 11))]; }); // slack lies on the road and rounds off where it meets it
    g.line(line.map((q) => add(q, [5, 7])), { stroke: look.shadow, thick: 6, alpha: 0.24 }).line(line, { stroke: look.edge, thick: 8.6 }).line(line, { stroke: look.lining, thick: 5.8 }).line(line.map((q) => add(q, [0, -1.4])), { stroke: shade(look.lining, 0.5), width: 1, alpha: 0.8 });
    if (u < 0.7) g.with({ at: manAt, scale: S.fig }, () => fist(g, look, M));
    g.with({ at: dogAt, scale: S.dog }, () => dog(g, look, D));
    g.circle(ring, 5.5, { stroke: look.edge, width: 4 }).circle(ring, 5.5, { stroke: look.bone, width: 2 });
    if (u > 0.3) g.circle(knot, 6 * phase(u, 0.36, 0.64), { fill: look.lining, stroke: look.edge, width: 1.3 });
  },
  notes: {
    answer: "In English the place of a word says what it does. The name in front of the action usually belongs to the one who acts, and the name after it to the one it happens to. Swap man and dog in “The man walks the dog” and every word stays the same, but the roles change hands.",
    meet: [
      ["Headlines", "Dog bites man is hardly news. Man bites dog is, and it uses the same three words."],
      ["Small children", "In one study, children about 17 months old heard that Cookie Monster was tickling Big Bird. Of two film clips side by side, they looked longer at the one where he was."],
      ["Japanese", "The action comes last. The man walks the dog runs in the order man, dog, walks, with a small word after each name to mark its part."],
      ["Welsh and Irish", "The action usually comes first: walks the man the dog."],
    ],
    number: ["6", "Who acts, the action and who it happens to can be put in six orders. Each of the six is the usual order in at least a few languages, and most languages use one of two: the English order or the Japanese one."],
    wrong: ["Japanese puts its words in backwards.", "More of the world’s languages put the action last, as Japanese does, than in the middle, as English does."],
    about: { name: "Word order", wiki: "https://en.wikipedia.org/wiki/Word_order" }, see: ["language/agreement", "language/recursion", "language/compound"],
  },
};

// ---- The road
/** Far hills and poplars, a shade darker than the paper. They pass more slowly than the road. */
function country(g, look, V, S, s) {
  const tan = Math.tan(S.slope), w = V[2] - V[0], far = shade(look.ground, -0.07), nearer = shade(look.ground, -0.13), base = (x) => x * tan + 6;
  const hill = (c, h, k, drift) => g.poly([[V[0] - 5, base(V[0]) + 60], ...range(49, (i) => { const x = V[0] - 5 + ((w + 10) * i) / 48, z = (x - s.road * drift) / k; return [x, base(x) - h * (0.6 + 0.3 * Math.sin(z) + 0.18 * Math.sin(z * 2.1 + 2))]; }), [V[2] + 5, base(V[2]) + 60]], { fill: c });
  hill(far, 128, 210, 160); const n = 22, gap = 128, all = n * gap;
  for (let i = 0; i < n; i++) { const x = mod(i * gap + 60 * hash(i, 1) + s.road * 330 + all / 2, all) - all / 2, h = 96 + 120 * hash(i, 2), y = base(x) - 14, b = h * 0.15; if (x < V[0] - 60 || x > V[2] + 60) continue; g.line([[x, y + 20], [x, y - h * 0.4]], { stroke: nearer, thick: 5 }).poly(through([[x, y - h], [x + b * 0.8, y - h * 0.62], [x + b, y - h * 0.3], [x, y - h * 0.08], [x - b, y - h * 0.3], [x - b * 0.8, y - h * 0.62]], 8, true), { fill: nearer }); }
  hill(nearer, 34, 120, 330);
}
const wide = (g, S, text) => g.measure(text, S.size) + S.size * 0.52;
/** A name on its own piece of cloth, laid on the road. tag: how many letters at the end carry a mark. */
function name(g, look, S, text, x, y, color, { tag = 0, lift = 0, squash = 1 } = {}) {
  const w = wide(g, S, text), h = S.size * 1.24, ink = color === look.bone ? look.ink : look.bone, z = -g.measure(text, S.size) / 2 + g.measure(text.slice(0, text.length - tag), S.size);
  g.with({ at: [x, y - lift * 5], scale: [1, squash] }, () => {
    g.rect(-w / 2 + 3 + lift * 7, -h / 2 + 4 + lift * 11, w, h, { fill: look.shadow, alpha: 0.34 }).rect(-w / 2, -h / 2, w, h, { fill: g.linear([0, -h / 2], [0, h / 2], [[0, shade(color, 0.16)], [0.2, color], [0.85, color], [1, shade(color, -0.2)]]), stroke: look.edge, width: 1.3 });
    if (tag) g.rect(z - 1, -h / 2, w / 2 - z + 1, h, { fill: g.linear([0, -h / 2], [0, h / 2], [[0, shade(look.lining, 0.2)], [0.2, look.lining], [0.85, look.lining], [1, shade(look.lining, -0.2)]]), stroke: look.edge, width: 1.3 }).line([[z + 4, -h / 2 + 5], [w / 2 - 5, -h / 2 + 5], [w / 2 - 5, h / 2 - 5], [z + 4, h / 2 - 5], [z + 4, -h / 2 + 5]], { stroke: shade(look.lining, 0.62), width: 1.1, dash: [5, 4] });
    g.type(text, [0, S.size * 0.04], S.size, { fill: ink });
  });
}
function road(g, look, V, S, s) {
  const { size, band, front, back, mid } = S, c = look.breath, L = 2600, slide = s.road * S.gap, y = band * 0.53, ink = { fill: look.ink }, near = (x) => Math.abs(x) < S.gap * 1.1, gap = size * 0.24;
  g.with({ rot: S.slope }, () => {
    g.rect(-L, 10, L * 2, band + 6, { fill: look.shadow, alpha: 0.26 }).rect(-L, 0, L * 2, band, { fill: g.linear([0, 0], [0, band], [[0, shade(c, 0.24)], [0.09, c], [0.86, c], [1, shade(c, -0.18)]]) }).line([[[-L, 0], [L, 0]], [[-L, band], [L, band]]], { stroke: look.edge, width: 1.7 });
    g.line([[[-L, 6.5], [L, 6.5]], [[-L, band - 6.5], [L, band - 6.5]]], { stroke: shade(c, -0.36), width: 1.3, dash: [9, 6], dashAt: -slide / g.px, alpha: 0.85 });
    { // The man walks the dog
      const o = slide; if (near(o)) {
        const { p, u } = s, wA = lerp(wide(g, S, "man"), wide(g, S, "moon"), u), wD = wide(g, S, "dog"), w1 = lerp(wA, wD, p), w2 = lerp(wD, wA, p), up = Math.sin(p * Math.PI);
        g.type("The", [o + front - w1 / 2 - gap, y + size * 0.04], size, { ...ink, anchor: "end" }).type("walks", [o + mid, y + size * 0.04], size, ink).type("the", [o + back - w2 / 2 - gap, y + size * 0.04], size, { ...ink, anchor: "end" });
        const flip = Math.abs(Math.cos(u * Math.PI)); name(g, look, S, u < 0.5 ? "man" : "moon", o + lerp(front, back, p), y, u < 0.5 ? look.skin : look.bone, { lift: up, squash: Math.max(0.02, flip) });
        name(g, look, S, "dog", o + lerp(back, front, p), y + up * (band * 0.5 + size * 0.95), look.leaf, { lift: up });
      }
    }
    { // Vir ducit canem
      const o = slide - S.gap; if (near(o)) { const up = Math.sin(s.q * Math.PI); g.type("ducit", [o + 4, y + size * 0.04], size, ink); name(g, look, S, "vir", o + lerp(front, back, s.q), y, look.skin, { lift: up }); name(g, look, S, "canem", o + lerp(back, front, s.q), y + up * (band * 0.5 + size * 0.95), look.leaf, { lift: up, tag: 2 }); }
    }
    { // The dog walks him
      const o = slide - 2 * S.gap; if (near(o)) { g.type("The", [o + front - wide(g, S, "dog") / 2 - gap, y + size * 0.04], size, { ...ink, anchor: "end" }).type("walks", [o + mid + size * 0.6, y + size * 0.04], size, ink); name(g, look, S, "dog", o + front, y, look.leaf); name(g, look, S, "him", o + back, y, look.skin, { tag: 1 }); }
    }
  });
}

// ---- The walkers, both facing left, feet at 0,0
/** The middle joint of a limb of two lengths. way: which side it bends to. */
function joint(a, b, l1, l2, way) { const d = Math.min(dist(a, b), l1 + l2 - 0.5), x = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), e = unit(sub(b, a)); return add(add(a, e, x), [-e[1] * way, e[0] * way], h); }
/** A tapering limb through its joints: [point, half width] ... */
function limb(g, look, list, color) {
  const pts = through(list.map((q) => q[0]), 9), w = pts.map((_, i) => { const u = (i / (pts.length - 1)) * (list.length - 1), j = Math.min(list.length - 2, Math.floor(u)); return lerp(list[j][1], list[j + 1][1], u - j); });
  const round = pts.map((_, i) => { const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)]; return P(P(a, b, 0.5), pts[i], 0.45); }), A = [], B = [];
  round.forEach((q, i) => { const d = unit(sub(round[Math.min(round.length - 1, i + 1)], round[Math.max(0, i - 1)])); A.push(add(q, [-d[1], d[0]], w[i])); B.push(add(q, [-d[1], d[0]], -w[i])); });
  g.poly([...A, ...B.reverse()], { fill: color, stroke: look.edge, width: 1.4, join: "round" });
}
function manPose({ lead: L, step, t, tan }) {
  const D = 1 - L, f = 0.32 + step * TAU, sway = Math.sin(t * 9) * 1.6 * D, foot = (i) => { const a = f + i * Math.PI, x = lerp(i ? -62 : -12, 54 * Math.cos(a), L), y = -Math.max(0, Math.sin(a)) * 24 * L; return { at: [x, y + x * tan], toe: lerp(0.5, -Math.max(0, Math.sin(a)) * 0.9, L) }; };
  const hip = [lerp(38, 0, L) + sway * 0.4, lerp(-122, -146, L) + (lerp(38, 0, L) * tan) * 0.6], S = [hip[0] + lerp(62, -10, L) + sway, hip[1] + lerp(-84, -104, L)];
  return { L, D, t, lie: Math.atan(tan), hip, S, head: add(S, [lerp(22, -8, L), lerp(-42, -44, L)]), feet: [foot(0), foot(1)], hand: add(S, [lerp(-104, 60, L), lerp(26, 84, L)]), other: add(S, [lerp(78, -40, L), lerp(18, 90, L)]) };
}
const FLESH = (look) => mix(look.bone, look.tongue, 0.34);
function man(g, look, M) {
  const { hip, S, head, feet, L, D, t } = M, E = look.edge, coat = look.skin, legs = look.night, flesh = FLESH(look);
  g.ellipse([lerp(-10, 0, L), 3], 86, 7, { fill: look.shadow, alpha: 0.3 }, M.lie);
  const leg = (i, c) => { const F = feet[i], ankle = add(F.at, [6, -13]), knee = joint(hip, ankle, 74, 72, 1); limb(g, look, [[add(hip, [i ? -4 : 5, 0]), 19], [knee, 13.5], [ankle, 9.5]], c); g.with({ at: add(F.at, [12, 0]), rot: F.toe }, () => g.poly(through([[2, -15], [-14, -15], [-26, -10], [-40, -6], [-42, 0], [4, 0]], 5, true), { fill: shade(look.edge, 0.06), stroke: E, width: 1.3 }).line([[-41, -1], [3, -1]], { stroke: mix(look.edge, look.bone, 0.4), width: 1.1 })); };
  const sleeve = (hand, way, c) => { const el = P(joint(S, hand, 54, 54, -1), joint(S, hand, 54, 54, 1), way); limb(g, look, [[add(S, [0, 6]), 14], [el, 11.5], [P(el, hand, 0.9), 9.5]], c); };
  leg(0, shade(legs, -0.24)); sleeve(M.other, D, shade(coat, -0.3)); g.circle(M.other, 9.5, { fill: shade(flesh, -0.12), stroke: E, width: 1.3 }); leg(1, legs);
  // the coat, cut in the frame of the back
  const up = unit(sub(S, hip)), fr = [up[1], -up[0]], low = unit(P([-up[0], -up[1]], unit(sub(P(feet[0].at, feet[1].at, 0.5), hip)), 0.55)), at = (f, h) => add(add(hip, fr, f), up, h), hem = (f, h) => add(add(hip, fr, f), low, h), blow = 5 * Math.sin(t * 2.3) + 12 * D;
  const side = through([at(-9, 118), at(-23, 98), at(-21, 40), at(-22, 6), add(hem(-38, 58), [blow, -blow * 0.3])], 8), face = through([add(hem(34, 56), [blow * 0.2, 0]), at(25, 8), at(24, 50), at(22, 92), at(9, 118)], 8), body = [...side, ...face];
  g.poly(body, { fill: g.linear(at(28, 60), at(-30, 40), [[0, shade(coat, 0.24)], [0.5, coat], [1, shade(coat, -0.26)]]), stroke: E, width: 1.7 });
  g.line(through([at(9, 112), at(15, 60), hem(13, 4), hem(15, 56)], 8), { stroke: shade(coat, -0.45), width: 1.3 }); for (const h of [74, 48, 22]) g.circle(at(19, h), 2.6, { fill: look.bone, stroke: E, width: 1 }); g.line([at(-2, 14), at(-15, 17)], { stroke: shade(coat, -0.5), width: 1.6 });
  // head, scarf, hat
  g.with({ at: head, rot: lerp(0.2, -0.04, L) }, () => {
    g.poly(through([[-18, -18], [-23, -4], [-35, 7], [-25, 12], [-23, 20], [-14, 29], [2, 30], [18, 18], [23, -2], [16, -22], [-4, -28]], 7, true), { fill: g.linear([-26, 0], [24, 8], [[0, shade(flesh, 0.14)], [0.6, flesh], [1, shade(flesh, -0.16)]]), stroke: E, width: 1.5 });
    g.poly(through([[-6, -26], [18, -24], [26, -4], [20, 18], [12, 20], [9, 4], [2, -8]], 6, true), { fill: shade(look.skin, -0.45), stroke: E, width: 1.2 }).ellipse([8, 4], 4.6, 6.4, { fill: shade(flesh, -0.06), stroke: E, width: 1.1 }).line([[-17, -4], [-13, -4.6]], { stroke: E, width: 2.2, cap: "round" });
    g.with({ at: [lerp(14, 0, L), lerp(-20, 0, L)], rot: lerp(0.34, 0, L) }, () => g.poly(through([[-23, -17], [-21, -42], [-4, -46], [8, -42], [22, -42], [24, -16]], 6, true), { fill: g.linear([-22, -40], [24, -20], [[0, shade(look.night, 0.25)], [1, look.night]]), stroke: E, width: 1.5 }).poly([[-23, -26], [23.5, -25], [24, -16], [-23, -17]], { fill: look.lining, stroke: E, width: 1.1 }).poly(through([[-40, -13], [-20, -19], [20, -19], [37, -16], [36, -11], [0, -13], [-38, -9]], 6, true), { fill: look.night, stroke: E, width: 1.4 }));
  });
  const n = at(0, 122), tail = range(13, (i) => { const v = i / 12; return add(n, [8 + v * lerp(80, 62, L), 2 + v * lerp(-16, 30, L) + 7 * v * Math.sin(v * 6 - t * 4.2)]); });
  limb(g, look, [0, 3, 6, 9, 12].map((i) => [tail[i], 7 + i * 0.35]), look.tongue); g.poly(through([add(n, [-19, -5]), add(n, [0, -9]), add(n, [19, -6]), add(n, [18, 8]), add(n, [-2, 12]), add(n, [-20, 7])], 6, true), { fill: look.tongue, stroke: E, width: 1.4 });
}
/** The arm that holds the leash, drawn last so the leash runs through the hand. */
function fist(g, look, M) {
  const c = look.skin, mid = P(joint(M.S, M.hand, 54, 54, -1), joint(M.S, M.hand, 54, 54, 1), M.L);
  limb(g, look, [[add(M.S, [0, 6]), 15], [mid, 12.5], [P(mid, M.hand, 0.88), 10]], shade(c, 0.12)); g.circle(M.hand, 10.5, { fill: FLESH(look), stroke: look.edge, width: 1.5 }); g.line([-3, 1, 5].map((v) => [add(M.hand, [-8, v]), add(M.hand, [-1, v + 1])]), { stroke: shade(FLESH(look), -0.4), width: 1.2 });
}
function dogPose({ lead: L, step, t, tan }) {
  const f = step * TAU, paw = (x0, i) => { const a = f + i * Math.PI, x = x0 + 30 * Math.cos(a) - 6 * L; return [x, x * tan - Math.max(0, Math.sin(a)) * 16]; }, pitch = -0.085 * L + tan * 0.75, tug = 1.5 * Math.sin(t * 9) * L, T = (q) => { const c = Math.cos(pitch), n = Math.sin(pitch), x = q[0], y = q[1] + 80; return [x * c - y * n - 7 * L + tug, x * n + y * c - 80 + 5 * L]; };
  return { L, t, T, lie: Math.atan(tan), pitch, tug, paws: [paw(-72, 0), paw(-66, 1), paw(84, 1), paw(90, 0)], ring: T([-22, -143]) };
}
function dog(g, look, D) {
  const { T, L, t, paws } = D, E = look.edge, c = look.leaf, dark = shade(c, -0.44), coat = g.linear(T([-10, -144]), T([6, -58]), [[0, shade(c, 0.26)], [0.5, c], [1, shade(c, -0.18)]]);
  g.ellipse([4, 3], 128, 7, { fill: look.shadow, alpha: 0.3 }, D.lie);
  const front = (p, col) => { const a = T([-64, -92]), w = add(p, [5, -20]), el = joint(a, w, 38, 38, -1); limb(g, look, [[a, 17], [el, 9.5], [w, 6.6], [add(p, [3, -6]), 6]], col); toes(p, col); };
  const hind = (p, col) => { const a = T([74, -98]), h = add(p, [17, -31]), k = joint(a, h, 44, 40, 1); limb(g, look, [[a, 23], [k, 14], [h, 7], [add(p, [4, -6]), 6]], col); toes(p, col); };
  const toes = (p, col) => g.poly(through([[8, -11], [-6, -12], [-15, -6], [-16, 0], [8, 0]], 5, true).map((q) => add(p, q)), { fill: col, stroke: E, width: 1.3 }).line([[-10, -5], [-5, -5.5]].map((q) => [add(p, q), add(p, [q[0] - 1, -0.5])]), { stroke: E, width: 1 });
  front(paws[0], dark); hind(paws[2], dark);
  const wag = Math.sin(t * lerp(8, 5, L)) * lerp(10, 4, L), tail = [[92, -122], [118, -138], [136, -166 + wag * 0.4], [142, -196 + wag]].map((q, i) => [T(add(q, [0, L * i * 6])), 9 - i * 2.7]); limb(g, look, tail, c);
  const torso = through([[-94, -120], [-66, -140], [-20, -139], [30, -138], [72, -140], [98, -124], [102, -100], [84, -78], [50, -78], [10, -66], [-34, -56], [-76, -64], [-100, -90]], 7, true).map(T);
  g.poly(torso, { fill: coat, stroke: E, width: 1.7 });
  front(paws[1], coat); hind(paws[3], coat);
  g.with({ clip: torso }, () => g.poly([[-108, -128], [-60, -139], [-42, -112], [-42, -50], [-110, -50]].map(T), { fill: coat }).poly([[48, -128], [96, -140], [112, -100], [96, -66], [44, -66]].map(T), { fill: coat }));
  g.line(through([[-48, -100], [-52, -80], [-66, -68]], 6).map(T), { stroke: dark, width: 1.2 }).line(through([[54, -112], [50, -94], [56, -80]], 6).map(T), { stroke: dark, width: 1.2 });
  // neck and head: held up when it follows, low and forward when it pulls
  const nape = T([-62, -134]), throat = T([-92, -92]), h = T([lerp(-126, -150, L), lerp(-184, -156, L)]);
  g.poly(through([nape, P(nape, add(h, [18, -10]), 0.6), add(h, [8, -18]), add(h, [-6, 10]), P(throat, add(h, [-2, 16]), 0.5), throat, T([-76, -84])], 7, true), { fill: coat, stroke: E, width: 1.5 });
  g.with({ clip: torso }, () => g.poly([[-52, -139], [-108, -132], [-112, -76], [-60, -70], [-44, -104]].map(T), { fill: coat }));
  g.with({ at: h, rot: lerp(0.02, -0.14, L) }, () => {
    if (L > 0) g.poly(through([[-30, 8], [-24, 8], [-20, 14 + 12 * L], [-26, 18 + 14 * L], [-32, 14 + 10 * L]], 5, true), { fill: look.tongue, stroke: E, width: 1.2 });
    g.poly(through([[16, -17], [-4, -25], [-20, -17], [-40, -9], [-60, -8], [-65, 0], [-60, 8], [-38, 12], [-16, 18], [6, 19], [20, 6]], 7, true), { fill: g.linear([0, -24], [-10, 18], [[0, shade(c, 0.26)], [0.6, c], [1, shade(c, -0.2)]]), stroke: E, width: 1.6 });
    g.ellipse([-61, -5], 6, 5, { fill: E }).line(through([[-59, 5], [-44, 9], [-27, 4]], 6), { stroke: E, width: 1.4 }).circle([-20, -7], 4, { fill: look.bone, stroke: E, width: 1.1 }).circle([-21, -7], 2.5, { fill: E });
    const flap = 5 * Math.sin(t * 9) * L; g.poly(through([[-2, -20], [12, -20], [26 + 8 * L, -2], [30 + 12 * L, 18 - 10 * L + flap], [18 + 10 * L, 24 - 10 * L + flap], [6, 8]], 7, true), { fill: shade(c, -0.36), stroke: E, width: 1.4 });
  });
  // the harness
  for (const [a, b, m] of [[[-22, -139], [-32, -46], [-12, -96]], [[-22, -139], [-116, -58], [-66, -114]]]) { const q = range(15, (i) => { const u = i / 14; return T(P(P(a, m, u), P(m, b, u), u)); }); g.with({ clip: torso }, () => g.line(q, { stroke: E, thick: 9.6, cap: "butt" }).line(q, { stroke: look.lining, thick: 7, cap: "butt" })); }
}
