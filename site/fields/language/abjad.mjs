// Three black letters that never move, and a ribbon of breath that finds its own way through them. Where the ribbon goes is the vowel: over is a, under is i, across the front is u.
import { clamp, lerp, phase, range, ring, smooth, TAU } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { brush, sheet } from "./parts.mjs";

// ---- The word mlk in Kufic, the squared Arabic hand of the oldest Qurans. It runs from right to left: mim, lam, kaf. The baseline is y = 0.
const WIDE = { mim: 520, lam: 218, kr: -70, kl: -520, top: -345, a: -226, i: 128, ry: 190, arm: [214, 330, 246], H: 62, say: 1, flag: 830 }, TALL = { mim: 408, lam: 150, kr: -92, kl: -420, top: -640, a: -360, i: 186, ry: 440, arm: [182, 286, 390], H: 76, say: 1.15, flag: 930 };
const flip = (p, way) => { let a = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); return a * way > 0 ? p : [...p].reverse(); };
const bend = (cx, cy, r, a, b) => range(9, (i) => { const t = lerp(a, b, i / 8); return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
const cut = ({ mim, lam, kr, kl, top, arm }) => [
  flip([[kl - 40, 22], [kl - 10, -22], [mim, -22], [mim, 22]], 1),
  flip(ring([mim, -36], 58, 56), 1), flip(ring([mim + 1, -41], 17, 30), -1),
  flip([[lam - 22, 20], [lam - 22, top + 24], [lam + 22, top], [lam + 22, 20]], 1),
  flip([[kr, 0], ...bend(kr - 48, -80, 48, 0, -Math.PI / 2), [kl + arm[0], -128], [kl + arm[1], -arm[2]], [kl + arm[1], -arm[2] - 74], [kl + 84, -84], ...bend(kr - 62, -64, 20, -Math.PI / 2, 0), [kr - 42, 0]], 1),
];
const INKED = { wide: cut(WIDE), tall: cut(TALL) };
function letters(g, look, tall) {
  const P = tall ? INKED.tall : INKED.wide, all = (o) => g.poly(P, o);
  g.with({ at: [9, 13] }, () => all({ fill: look.shadow, alpha: 0.32 })); g.with({ at: [3.5, 5] }, () => all({ fill: look.edge, stroke: look.edge, width: 1.4 }));
  all({ fill: look.night, stroke: look.edge, width: 2.6 }); all({ fill: shade(look.night, 0.34) }); // the bright edge is on the upper left
  g.with({ clip: P }, () => g.with({ at: [2.6, 3.2] }, () => all({ fill: look.night })));
}

// ---- The breath. A path through the letters, with a station number q: 0 to 1 on its way in, 1 to 2 through the word, 2 to 3 round the end and back as a flag that carries the word.
const pick = (list, v) => { const i = clamp(Math.floor(v), 0, list.length - 2); return lerp(list[i], list[i + 1], smooth(clamp(v - i))); };
const mid = (W) => [(W.mim - 58 + W.lam + 22) / 2, (W.lam - 22 + W.kr) / 2];
const lane1 = (W, v) => pick([W.a, -108, W.i], v), lane2 = (W, v) => pick([W.a, -108, -52, W.i], v), wide2 = (v) => pick([46, 46, 8, 46], v);
function path(W, v1, v2, { ry = W.ry, rx = 105, off = 0, thin = 12, fly = 0, H = W.H } = {}) {
  const [c1, c2] = mid(W), y1 = lane1(W, v1), y2 = lane2(W, v2) + (Math.abs(v2 - 2) < 1 ? off * (1 - Math.abs(v2 - 2)) : 0), w2 = lerp(thin, 46, (wide2(v2) - 8) / 38), my = -44 + off, out = [], x0 = W.mim + 130, x1 = W.kl - 30;
  const S = [[x0, my, thin], [W.mim - 10, my, thin], [c1 + 14, y1, 46], [c1 - 14, y1, 46], [W.lam, (y1 + y2) / 2, thin], [c2 + 14, y2, w2], [c2 - 14, y2, w2], [W.kr - 14, -53 + off, thin], [x1, -53 + off, thin]];
  for (let i = 0; i < 170; i++) { const u = i / 170, d = (1 - u) * 1500; out.push([x0 + d, my + Math.sin(d / 190 + off / 14) * 62 * smooth(clamp(d / 500)), thin + 13 * Math.sin(d / 95) ** 2 * smooth(clamp(d / 300)), u]); }
  for (let i = 0, k = 0; i < 250; i++) { const x = lerp(x0, x1, i / 250); while (k < S.length - 2 && x < S[k + 1][0]) k++; const u = clamp((S[k][0] - x) / (S[k][0] - S[k + 1][0])), v = S[k + 1][2] > S[k][2] ? smooth(clamp(u * 1.9)) : 1 - smooth(clamp((1 - u) * 1.9)); out.push([x, lerp(S[k][1], S[k + 1][1], smooth(u)), lerp(S[k][2], S[k + 1][2], v), 1 + i / 250]); /* wide before it climbs */ }
  const cy = -53 + off + ry, arcL = Math.PI * ((rx + ry) / 2), all = arcL + W.flag;
  for (let i = 0; i <= 190; i++) {
    const d = (i / 190) * all, t = (d / arcL) * Math.PI, bent = d < arcL ? [x1 - rx * Math.sin(t), cy - ry * Math.cos(t)] : [x1 + d - arcL, cy + ry];
    out.push([lerp(bent[0], x1 - d * 1.5, fly), lerp(bent[1], -53 + off + Math.sin(d / 170) * 54 * smooth(clamp(d / 260)), fly), lerp(lerp(thin, H, smooth(clamp((d - arcL + 14) / 125))), thin + 13 * Math.sin(d / 95) ** 2 * smooth(clamp(d / 300)), fly), 2 + i / 190]);
  }
  return out;
}
/** The ribbon has no corners to trip over: through the word its edges are measured straight up and down, round the end across the way it runs. */
function breath(g, look, pts, from, to) {
  const p = pts.filter((q) => q[3] >= from && q[3] <= to); if (p.length < 3) return; const open = clamp((3 - to) / 0.06), start = clamp(from / 0.06), A = [], B = [], M = [];
  p.forEach(([x, y, w, q], i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], k = Math.max(0.2, w * lerp(1, smooth(clamp((to - q) / 0.05)), open) * lerp(1, smooth(clamp((q - from) / 0.05)), start));
    const n = q < 2 ? [0, -1] : [-t[1], t[0]]; A.push([x + n[0] * k, y + n[1] * k]); B.push([x - n[0] * k, y - n[1] * k]); M.push([x, y]);
  });
  const shape = [...A, ...[...B].reverse()], shine = [[], []]; M.forEach((m, i) => { const e = A[i][1] < B[i][1] ? A[i] : B[i]; shine[p[i][3] < 2 || e === A[i] ? 0 : 1].push([lerp(e[0], m[0], 0.3), lerp(e[1], m[1], 0.3)]); });
  g.with({ at: [7, 10] }, () => g.poly(shape, { fill: look.shadow, alpha: 0.26 })); g.poly(shape, { fill: look.breath, stroke: look.edge, width: 1.4, join: "round" });
  g.line(shine.filter((l) => l.length > 1), { stroke: shade(look.breath, 0.62), width: 1.5, alpha: 0.6, cap: "butt" });
}

// ---- What each reading says. The first number is the vowel after m (a, u, i), the second the one after l (a, u, none, i).
const A = ["a", "u", "i"], B = ["a", "u", "", "i"];
const SENSE = { "0,0": "angel", "0,2": "owning", "0,3": "king", "1,2": "kingship", "1,3": "was owned", "2,2": "property" };
const spoken = (s) => { const i = Math.round(s.v1), j = Math.round(s.v2); return `m${A[i]}l${B[j]}k, ${SENSE[i + "," + j] ?? "no common word"}`; };
const near = (v) => smooth(clamp(1.9 - 3.8 * Math.abs(v - Math.round(v))));
function sayWord(g, look, W, v1, v2, ry, off, a, free = true) {
  if (!free && (v1 > 0.5 || (v2 > 0.5 && v2 < 2.5))) return; // between two screens only the two words of the story show
  const i = Math.round(v1), j = Math.round(v2), y = -53 + off + 2 * ry, x = W.kl + 28, z = 98 * W.say, name = "m" + A[i] + "l" + B[j] + "k", means = SENSE[i + "," + j] ?? "no common word", k = a * near(v1) * near(v2); if (k <= 0.01) return;
  g.with({ alpha: k }, () => { g.type(name, [x, y + 2], z, { fill: look.ink, italic: true, weight: 600, anchor: "start" }).type(means, [x + g.measure(name, z, { italic: true, weight: 600 }) + 38, y + 4], 64 * W.say, { fill: look.ink, anchor: "start" }); });
}
const crest = (g, look, W, v1, v2, a, grip = 0) => { const [c1, c2] = mid(W), o1 = grip * (v1 > 1.5 ? 82 : -82), o2 = grip * (v2 > 2 ? 82 : -82); g.type(A[Math.round(v1)], [c1, lane1(W, v1) - 3 + o1], 74, { italic: true, weight: 600, fill: look.ink, alpha: a * near(v1) }); if (Math.round(v2) !== 2) g.type(B[Math.round(v2)], [c2, lane2(W, v2) - 3 + o2], 74, { italic: true, weight: 600, fill: look.ink, alpha: a * near(v2) }); };

export default {
  ask: "How can anyone read a word when its vowels are not written?",
  opening: { v1: 0, v2: 3, from: 0, to: 3, fly: 0, names: 1, say: 1, dots: 0, page: 0, fam: 0, grip: 0 },
  frame: [-700, -400, 1330, 810], tall: [-590, -670, 1100, 1600],
  title: { set: { fly: 1, names: 0, say: 0 }, frame: [-520, -390, 1130, 600], tall: [-250, -690, 740, 960], room: [0.1, 0.04, 1.03, 0.8], at: "bl" },
  beats: [
    { say: "Arabic runs from right to left. This word has three letters, m then l then k. All are consonants, and the vowels are missing.", at: "bl", set: { from: 0, to: 0.02, say: 0 }, frame: [-590, -370, 1230, 520], tall: [-480, -670, 960, 800] },
    { say: "A reader breathes the vowels back in. With an a after the m and an i after the l, it says malik. That means king.", at: "l", set: {}, frame: [-690, -400, 1290, 810], tall: [-590, -670, 1100, 1600] },
    { say: "Lift one vowel and the king turns into an angel.", size: "l", at: "tl", set: { v2: 0 }, frame: [-810, -455, 1420, 865], tall: [-590, -670, 1100, 1600] },
    { say: "The ink is the same for both. Early scribes who wanted no mistakes added the vowels as red dots: above is a, below is i, to the left is u. Children's books and the Quran still mark them, now with small strokes.", at: "r", set: { v2: 0, from: 3, names: 0, say: 0, dots: 1 }, frame: [190, -250, 480, 400], tall: [195, -240, 340, 420] },
    { say: "Everyday writing leaves the marks out, and the other words decide. A king wears a crown. An angel has wings.", at: "bl", set: { from: 1, to: 2, names: 0, say: 0, page: 1 }, frame: [-1330, -560, 3900, 1900], tall: [-960, -800, 1640, 2720] },
    { say: "King, kingship, property. The consonants hold the idea all three share, to own and to rule. The rest of the sentence tells a reader which vowels to breathe back in.", at: "l", set: { names: 0, fam: 1 }, frame: [-800, -400, 1420, 1110], tall: [-650, -670, 1150, 1740] },
  ],
  play: { say: "Pull the breath over or under the ink. Find the king, the angel and four more. Some paths make no word at all.", at: "l", set: { v1: 1, v2: 2, names: 1, fam: 0, grip: 1 }, frame: [-690, -400, 1290, 810], tall: [-590, -670, 1100, 1600] },
  handles: [
    { key: "v1", min: 0, max: 2, label: "The vowel after m: a, u or i", value: spoken, from: 7, step: 1, glide: true, at: (s, env) => { const W = env?.tall ? TALL : WIDE; return [mid(W)[0], lane1(W, s.v1)]; } },
    { key: "v2", min: 0, max: 3, label: "The vowel after l: a, u, none or i", value: spoken, from: 7, step: 1, glide: true, at: (s, env) => { const W = env?.tall ? TALL : WIDE; return [mid(W)[1], lane2(W, s.v2)]; } },
  ],
  draw(g, s, env) {
    const { look, tall } = env, W = tall ? TALL : WIDE, f = s.fam;
    // ---- two lines of a story. The word stays where it was and a strip of paper slides in under it.
    const strip = (dx, dy, words) => {
      const y0 = tall ? -760 : -540, h = tall ? 1270 : 870; sheet(g, look, -3600 + dx, y0 + dy, 8200, h);
      if (tall) g.type(words[0], [W.kl - 74 + dx, 22 + dy], 260, { base: "alphabetic", anchor: "end", fill: look.ink }).type(words[1], [-880 + dx, 420 + dy], 260, { base: "alphabetic", anchor: "start", fill: look.ink });
      else g.type(words[0], [W.kl - 110 + dx, 22 + dy], 330, { base: "alphabetic", anchor: "end", fill: look.ink }).type(words[1], [W.mim + 150 + dx, 22 + dy], 330, { base: "alphabetic", anchor: "start", fill: look.ink });
    };
    const one = lerp(tall ? 4700 : 6600, 0, phase(s.page, 0.06, 0.86)), two = lerp(tall ? -5900 : -6400, 0, phase(s.page, 0.2, 1)), dy = tall ? 1380 : 990; // from right beside the page
    if (s.page > 0) { strip(one, 0, ["The", "wore a crown."]); strip(two, dy, ["The", "had wings."]); }
    // ---- the breath, and the two readings that join it
    const ry = lerp(W.ry, tall ? 300 : 176, f), rx = lerp(105, 70, f), H = lerp(W.H, tall ? 66 : 54, f), thin = lerp(12, 7.5, f), off = -17 * f;
    const main = path(W, s.v1, s.v2, { ry, rx, H, thin, off, fly: s.fly });
    if (f > 0) { const kin = [[2, 2, 2], [1, 2, 1]]; for (const [v1, v2, k] of kin) { const o = -17 + 17 * k, r = ry + (tall ? 104 : 86) * k, go = lerp(0, 3, phase(f, 0.12 * k, 0.7 + 0.15 * k)); breath(g, look, path(W, v1, v2, { ry: r, rx: rx + 50 * k, H, thin, off: o }), 0, go); const a = phase(f, 0.8, 1); g.type(A[v1], [mid(W)[0], lane1(W, v1) - 3], 74, { italic: true, weight: 600, fill: look.ink, alpha: phase(f, 0.45, 0.6) }); sayWord(g, look, W, v1, v2, r, o, a); } }
    breath(g, look, main, s.from, s.to);
    crest(g, look, W, s.v1, s.v2, phase(s.to, 1.35, 1.75) * (1 - phase(s.from, 1.05, 1.5)) * (1 - phase(s.fly, 0.3, 1)), s.grip);
    sayWord(g, look, W, s.v1, s.v2, ry, off, s.say * phase(s.to, 2.75, 3) * (1 - phase(s.from, 1.4, 2)) * (1 - phase(s.fly, 0, 0.3)), env.hands);
    letters(g, look, tall);
    if (s.page > 0) g.with({ at: [two, dy] }, () => { breath(g, look, path(W, 0, 0), 1, 2); crest(g, look, W, 0, 0, 1); letters(g, look, tall); });
    // ---- the names of the letters, read from the right
    if (s.names > 0 && !env.thumb) [["m", W.mim, 0], ["l", W.lam, 0.2], ["k", (W.kr + W.kl) / 2, 0.4]].forEach(([c, x, a]) => g.type(c, [x, 78], 74, { italic: true, fill: look.ink, alpha: phase(s.names, a, a + 0.6) }));
    // ---- a reed pen adds the dots: below, in front, above
    if (s.dots > 0) {
      const x = W.mim, D = [[x - 4, 80, "i", [54, 0]], [x - 118, -66, "u", [-50, 0]], [x - 4, -152, "a", [-54, 0]]], ink = shade(look.lining, 0.02), T = [0.42, 0.64, 0.86];
      D.forEach(([a, b, c, o], i) => { const k = phase(s.dots, T[i] - 0.03, T[i] + 0.07); if (k > 0) g.circle([a, b], 24 * Math.sqrt(k), { fill: g.radial([a, b], 24, [[0, shade(ink, 0.14)], [0.8, ink], [1, shade(ink, -0.14)]]), stroke: look.edge, width: 1.3 }).type(c, [a + o[0], b + o[1] - 4], 56, { italic: true, weight: 600, fill: look.ink, alpha: phase(s.dots, T[i] + 0.02, T[i] + 0.13) }); });
      const way = [[x + 700, -900], [D[0][0], D[0][1]], [D[1][0], D[1][1]], [D[2][0], D[2][1]], [x + 34, -176]], at = [0, ...T, 1.0]; let i = 0; while (i < 3 && s.dots > at[i + 1]) i++;
      const u = phase(s.dots, at[i] + (i ? 0.05 : 0), at[i + 1]), hop = i && i < 3 ? -46 * Math.sin(Math.PI * u) : 0; brush(g, look, [lerp(way[i][0], way[i + 1][0], u), lerp(way[i][1], way[i + 1][1], u) + hop], { turn: 0.62, k: 0.9, pen: true });
    }
  },
  notes: {
    answer: "The reader already knows the spoken words and puts the vowels back while reading. In Arabic and Hebrew the consonants carry the main idea of a word, the vowels adjust it, and the rest of the sentence shows which reading fits. A script that writes the consonants and leaves most vowels out is called an abjad.",
    meet: [
      ["Text messages", "You can read \"txt me tmrw\" for the same reason. The consonants of a word give away more than its vowels do."],
      ["Hebrew", "Hebrew writes the same three consonants for king and says melekh. Newspapers in Israel print almost no vowel marks, and children learn with them."],
      ["The name", "Abjad comes from the first letters in the old order of the Arabic alphabet: alif, ba, jim, dal. Alphabet comes from the Greek alpha and beta in the same way."],
      ["Long vowels", "Arabic does write nearly all its long vowels, with letters that can also be consonants. The short ones are left to the reader."],
    ],
    number: ["28", "Letters in Arabic. All of them can be consonants, and three also stand for long vowels."],
    wrong: ["Without vowels, anyone could read the word any way they like.", "The sentence usually narrows it to one. The angel is an accident of spelling: malak comes from another group of words, about sending messages."],
    about: { name: "Abjad", wiki: "https://en.wikipedia.org/wiki/Abjad" }, see: ["language/vowel", "language/consonant", "language/alphabet", "language/morpheme"],
  },
};
