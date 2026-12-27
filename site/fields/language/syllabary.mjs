// A tray of wooden type: one block for every syllable of Japanese, sorted by consonant and vowel. Three blocks fly out to write a word. Beside it lies the tray of 26 letters, and around both the tray English would need for its syllables.
import { clamp, hash, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { utter } from "./parts.mjs";
import { along, spoken } from "./_stress.mjs";
import { KANA } from "./_syllabary.mjs";

// ---- The order Japanese children learn: a column for each consonant, a row for each vowel. A space is a place with no mark.
const VOWEL = "aiueo", CONS = ["", "k", "s", "t", "n", "h", "m", "y", "r", "w", "n"], COLS = ["あいうえお", "かきくけこ", "さしすせそ", "たちつてと", "なにぬねの", "はひふへほ", "まみむめも", "や ゆ よ", "らりるれろ", "わ   を", "ん  ゛゜"];
const GHOST = { "9,1": "ゐ", "9,3": "ゑ" }, ODD = { si: "shi", ti: "chi", tu: "tsu", hu: "fu", wo: "o" }; // two marks dropped in 1946, and five sounds that have drifted away from their places
const P = 104, spot = (i, j, tall) => (tall ? [j * P, i * P] : [i * P, j * P]), nameOf = (i, j) => (i === 10 ? "n" : ODD[CONS[i] + VOWEL[j]] ?? CONS[i] + VOWEL[j]);
const ALL = COLS.flatMap((c, i) => [...c].map((k, j) => ({ k, i, j }))).filter((b) => b.k !== " ");
const RIM = 74, LIP = 118; // the wood around the tray, and its deeper front edge
const box = (tall) => { const [w, h] = tall ? [4 * P, 10 * P] : [10 * P, 4 * P]; return [-56, -56, w + 56, h + 60]; };

function block(g, look, x, y, z, { k = 1, color = look.bone, mark, name = "", show = 0 } = {}) {
  g.rect(x - 41 * k + 5 + z * 0.55, y - 41 * k + 9 + z * 0.6, 84 * k, 90 * k, { r: 9 * k, fill: look.edge, alpha: lerp(0.5, 0.3, clamp(z / 40)) });
  g.with({ at: [x, y - z], scale: k }, () => {
    g.rect(-43, -43, 86, 95, { r: 8, fill: g.linear([0, 40], [0, 52], [[0, shade(color, -0.22)], [1, shade(color, -0.42)]]), stroke: look.edge, width: 1.3 });
    g.rect(-43, -43, 86, 86, { r: 8, fill: g.linear([-43, -43], [43, 43], [[0, shade(color, 0.3)], [0.5, color], [1, shade(color, -0.09)]]), stroke: look.edge, width: 1.1 });
    g.line([[-38, 30], [-38, -38], [32, -38]], { stroke: shade(color, 0.7), width: 1.3, alpha: 0.8 });
    const s = lerp(0.078, 0.064, show), top = lerp(0, -9, show);
    if (KANA[mark]) g.with({ at: [-500 * s, -505 * s + top], scale: s }, () => g.poly(KANA[mark], { fill: look.night }));
    else if (mark === "゛") g.line([[[-10, -12], [0, 6]], [[6, -17], [16, 1]]], { stroke: look.night, thick: 6.5 }); else if (mark === "゜") g.circle([2, -5], 10, { stroke: look.night, thick: 5 }); else if (mark) g.type(mark, [0, 1], 66, { fill: look.night, weight: 600 });
    if (show > 0) g.type(name, [0, 32], 21, { italic: true, weight: 600, fill: look.ink, alpha: show });
  });
}
/** An empty wooden tray around the hollow [x0, y0, x1, y1]. */
function wooden(g, look, [x0, y0, x1, y1], rim, lip) {
  const X = x0 - rim, Y = y0 - rim, w = x1 - x0 + 2 * rim, h = y1 - y0 + rim + lip, wood = look.skin;
  g.rect(X + 14, Y + 26, w, h, { r: 20, fill: look.shadow, alpha: 0.4 }).rect(X, Y, w, h + 14, { r: 18, fill: shade(wood, -0.45), stroke: look.edge, width: 1.6 }).rect(X, Y, w, h, { r: 18, fill: g.linear([X, Y], [X + w, Y + h], [[0, shade(wood, 0.24)], [0.45, wood], [1, shade(wood, -0.16)]]), stroke: look.edge, width: 1.4 });
  g.with({ clip: [[X, Y], [X + w, Y], [X + w, Y + h], [X, Y + h]] }, () => g.line(range(26, (i) => { const y = Y + ((i + 0.5) / 26) * h; return range(9, (j) => [X + (j / 8) * w, y + 5 * Math.sin(j * 1.1 + i * 1.7) + 4 * hash(i, 3)]); }), { stroke: shade(wood, -0.4), width: 1, alpha: 0.45 }));
  g.line([[X + 12, Y + h - 16], [X + 12, Y + 12], [X + w - 16, Y + 12]], { stroke: shade(wood, 0.5), width: 1.4, alpha: 0.6 });
  g.rect(x0, y0, x1 - x0, y1 - y0, { r: 10, fill: look.hollow, stroke: look.edge, width: 1.6 }).with({ clip: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] }, () => g.line([[x0, y1], [x0, y0], [x1, y0]], { stroke: look.edge, thick: 26, alpha: 0.6 }));
  g.line([[x0 + 8, y1], [x1, y1], [x1, y0 + 8]], { stroke: shade(wood, 0.45), width: 1.5, alpha: 0.8 });
}
/** The tray of syllables. litC and litV say how brightly each letter on the rim glows. */
function tray(g, look, tall, litC, litV, plaque) {
  const [x0, y0, x1, y1] = box(tall); wooden(g, look, [x0, y0, x1, y1], RIM, LIP);
  const put = (c, x, y, l) => c && g.type(c, [x, y], lerp(40, 54, l), { italic: true, weight: 600, fill: mix(shade(look.bone, -0.16), look.breath, l) });
  CONS.slice(0, 10).forEach((c, i) => { const [a, b] = spot(i, 0, tall); tall ? put(c, x0 - RIM / 2, b, litC(i)) : put(c, a, y0 - RIM / 2, litC(i)); });
  [...VOWEL].forEach((c, j) => { const [a, b] = spot(0, j, tall); tall ? put(c, a, y0 - RIM / 2, litV(j)) : put(c, x0 - RIM / 2, b, litV(j)); });
  if (plaque) g.type(plaque[0], [(x0 + x1) / 2, y1 + LIP / 2 + 2], tall ? 50 : 60, { fill: plaque[2] ? look.breath : look.bone, italic: true, weight: 600, alpha: plaque[1] });
}

// ---- The word tsunami, spoken above the tray
const SAY = utter([["tsu", "t s oo", 1], ["na", "n ah", 1.1], ["mi", "m ee", 1.05]]), PICK = [[3, 2], [4, 0], [6, 1]], END = SAY.total;
const AIR = { wide: { x0: -60, x1: 1100, y: -1130, h: 178, k: 2.75, by: -760, type: 118 }, tall: { x0: -84, x1: 500, y: -700, h: 170, k: 1.6, by: -356, type: 82 } };

// ---- The tray of letters to its right, and sprint: six of its blocks, one for each sound, for one swell of breath. No letter comes twice, because the tray has only one of each.
const ABC = [..."abcdefghijklmnopqrstuvwxyz"], WORD = [..."sprint"], ONE = utter([["sprint", "s p r i n t", 1.7]]);
const LET = { wide: { at: [1560, 0], n: 6, rows: 5, mid: 1820, reach: 640, y: -716, h: 170, type: 124, by: -356, gap: 208, k: 2 }, tall: { at: [820, 0], n: 5, rows: 6, mid: 1028, reach: 300, y: -590, h: 160, type: 72, by: -332, gap: 101, k: 1.03 } };
function letters(g, look, tall, k, t, view, sea) {
  const off = 1100 * (1 - phase(Math.max(k, sea), 0, 0.45)); g.with({ at: [off, 0] }, () => abc(g, look, tall, k, t, view[2] - off, sea)); // it waits off the page until it is needed
}
function abc(g, look, tall, k, t, right, sea) {
  const L = tall ? LET.tall : LET.wide, [ox, oy] = L.at, home = (c) => { const i = ABC.indexOf(c); return [ox + (i % L.n) * P, oy + Math.floor(i / L.n) * P]; }; if (right < ox - 130) return;
  const m = 26 * phase(sea, 0.6, 1); if (m > 0) g.rect(ox - 104 - m, oy - 104 - m, (L.n - 1) * P + 208 + 2 * m, (L.rows - 1) * P + 240 + 2 * m, { fill: look.hollow, stroke: look.edge, width: 1.2 }); // the place it is let into the great tray
  wooden(g, look, [ox - 56, oy - 56, ox + (L.n - 1) * P + 56, oy + (L.rows - 1) * P + 60], 48, 62);
  if (k > 0.24) spoken(g, look, ONE, { x0: L.mid - L.reach, x1: L.mid + L.reach, y: L.y, h: L.h, ends: 1.5, sharp: 1.35, out: lerp(0, ONE.total, clamp((k - 0.22) / 0.76)), t, print: [["sprint", ONE.syllables[0].peak, L.type, { italic: true, weight: 600 }]] });
  const go = WORD.map((_, i) => phase(k, 0.05 * i, 0.62 + 0.05 * i));
  ABC.forEach((c) => { const i = WORD.indexOf(c); if (i < 0 || go[i] <= 0) block(g, look, ...home(c), 0, { mark: c }); });
  WORD.map((c, i) => [c, i]).filter(([, i]) => go[i] > 0).sort((a, b) => go[a[1]] - go[b[1]]).forEach(([c, i]) => { const f = go[i], [x, y] = home(c); block(g, look, lerp(x, L.mid + (i - (WORD.length - 1) / 2) * L.gap, f), lerp(y, L.by, f), 40 * Math.sin(Math.PI * f) + 6 * f, { mark: c, k: lerp(1, L.k, f), color: mix(look.bone, look.breath, smooth(clamp(f * 3))) }); });
}

const FIVE = (j, tall) => (tall ? [[18, -575], [208, -575], [398, -575], [113, -365], [303, -365]][j] : [20 + j * 250, -400]); // na ni nu ne no, lifted out of the tray

// ---- The blocks an English tray would need. Blank, because nobody ever made them.
const SEA = 1480, FAR = 88 * P; // the bottom of that tray, and how far it reaches to the sides
function sea(g, look, tall, k, view) {
  const [x0, y0, x1, y1] = box(tall), a = x0 - RIM - 26, b = x1 + RIM + 26, c = y0 - RIM - 26, d = y1 + LIP + 82, F = FAR;
  const slab = (x, y, w, h, dx, dy, u, lip) => {
    if (u <= 0 || w <= 0 || h <= 0) return; const far = 1 - u;
    g.with({ at: [dx * far, dy * far] }, () => g.rect(x - (dx > 0 ? 90 : 0), y - (dy > 0 ? 90 : 0), w + (dx ? 90 : 0), h + (dy ? 90 : 0), { fill: look.hollow, stroke: look.edge, width: 1.4 }).with({ clip: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }, () => {
      const vx = [view[0] - dx * far - P, view[2] - dx * far + P], vy = [view[1] - dy * far - P, view[3] - dy * far + P], from = (o, v) => o + Math.max(0, Math.floor((v - o) / P)) * P, X = [], Y = [], S = [];
      for (let q = from(x, vx[0]); q <= Math.min(x + w, vx[1]); q += P) X.push([[q, y], [q, y + h]]);
      const oy = y; for (let q = from(oy, vy[0]); q <= Math.min(y + h, vy[1]); q += P) { Y.push([[x, q], [x + w, q]]); S.push([[x, q - 16], [x + w, q - 16]]); }
      g.rect(x, y, w, h, { fill: shade(look.bone, 0.04) }); const T = [[], []]; // worn blocks and new ones
      X.forEach(([[u]]) => Y.forEach(([[, v]]) => { const q = hash(Math.round(u / P) * 13 + 7 * Math.round(v / P), 4); if (q < 0.3) T[q < 0.13 ? 0 : 1].push([[u, v], [u + P, v], [u + P, v + P], [u, v + P]]); }));
      if (T[0].length) g.poly(T[0], { fill: shade(look.bone, -0.13) }); if (T[1].length) g.poly(T[1], { fill: shade(look.bone, 0.4) });
      g.line(S, { stroke: shade(look.bone, -0.32), thick: 18, cap: "butt" }).line(X, { stroke: look.hollow, thick: 17, cap: "butt" }).line(Y, { stroke: look.hollow, thick: 17, cap: "butt" });
    }));
    if (lip) g.with({ at: [0, dy * far] }, () => { const B = y + h, a = Math.max(x, view[0] - 60), b = Math.min(x + w, view[2] + 60), W = look.skin; g.rect(a, B + 160, b - a, 44, { fill: look.shadow, alpha: 0.4 }).rect(a, B, b - a, 172, { fill: shade(W, -0.45), stroke: look.edge, width: 1.4 }).rect(a, B, b - a, 142, { fill: g.linear([0, B], [0, B + 142], [[0, shade(W, 0.2)], [1, shade(W, -0.08)]]), stroke: look.edge, width: 1.2 }).line([[a, B + 9], [b, B + 9]], { stroke: shade(W, 0.5), width: 1.4, alpha: 0.7 }).line(range(4, (i) => range(40, (j) => [lerp(a, b, j / 39), B + 32 + i * 30 + 5 * Math.sin(j * 0.9 + i * 2)])), { stroke: shade(W, -0.4), width: 1, alpha: 0.45 }); });
  };
  slab(a - F, c - 52 * P, b - a + 2 * F, 52 * P, 0, -F, phase(k, 0.25, 0.95)); slab(a - F, d, b - a + 2 * F, Math.ceil((SEA - d) / P) * P, 0, F, phase(k, 0.3, 1), true); slab(a - F, c, F, d - c, -F, 0, phase(k, 0.05, 0.75)); slab(b, c, F, d - c, F, 0, phase(k, 0.15, 0.85));
}

/** What the front edge of the tray says about the place in column i, row j, and the same in words for somebody who can't see it. */
function says(i, j) {
  const a = CONS[i], b = VOWEL[j], here = COLS[i][j] ?? " ", n = nameOf(i, j);
  if (i === 10) return here === "ん" ? ["n, the one mark with no vowel"] : here === "゛" ? ["k + \u201c = g", "Two small strokes turn k into g"] : here === "゜" ? ["h + \u00b0 = p", "A small circle turns h into p"] : ["empty"];
  if (!a) return [b + ", a vowel by itself"];
  return here !== " " ? [a + " + " + b + " = " + n, a + " and " + b + " make " + n + (ODD[a + b] ? ", a sound that has drifted" : "")] : GHOST[i + "," + j] ? [a + b + ", dropped in 1946"] : ["no " + a + b + " in Japanese"];
}
const GRIP = 47; // the hand holds the block by its front edge, so the mark stays in sight
const near = (s) => [clamp(Math.round(s.c), 0, 10), clamp(Math.round(s.r), 0, 4)];

export default {
  ask: "Why does Japanese need 46 marks when English manages with 26 letters?", live: true, still: 0.4,
  opening: { lift: 0, fly: 0, voice: 0, col: 0, spell: 0, sea: 0, tilt: 0, c: 4, r: 0, hold: 0 },
  frame: [-150, -150, 1340, 780], tall: [-140, -140, 700, 1370],
  title: { set: { lift: 1, tilt: 1 }, frame: [-800, -240, 1600, 1000], tall: [-75, -232, 570, 900], room: [0, 0, 1, 1], at: "bl" },
  beats: [
    { say: "Say tsunami slowly. The breath swells three times, once for each syllable.", at: "tl", set: { voice: 1 }, frame: [-100, -1360, 1240, 450], tall: [-96, -930, 608, 1090] },
    { say: "Japanese can write one mark for each swell.", at: "tl", set: { voice: 1, fly: 1 }, frame: [-150, -1350, 1340, 760], tall: [-96, -930, 608, 1090] },
    { say: "Na, ni, nu, ne and no all begin with n, but no part of the marks says so. Each of these marks is one whole syllable.", at: "tl", set: { col: 1 }, frame: [-150, -590, 1340, 730], tall: [-90, -720, 596, 820] },
    { say: "Nearly every Japanese syllable is a vowel with one consonant in front, or none. There are so few that 46 marks and some small extras write them all.", at: "bl", set: {}, frame: [-170, -170, 1380, 830], tall: [-150, -150, 716, 1400] },
    { say: "English packs more into one swell of breath. Sprint is a single syllable with six sounds, and each sound gets a letter.", at: "tl", set: { spell: 1 }, frame: [1140, -922, 1360, 1030], tall: [718, -790, 620, 980] },
    { say: "English syllables would need thousands of blocks. Spelling by sound takes only 26.", size: "l", at: "bl", set: { sea: 1, c: 1, r: 1 }, frame: [-1200, -1250, 4740, 3340], tall: [-420, -1560, 2060, 3260] },
  ],
  play: { say: "Slide the lifted block. Five marks no longer sound the way their places say. Find them.", at: "bl", set: { hold: 1, c: 1, r: 1, sea: 0 }, frame: [-170, -170, 1380, 830], tall: [-140, -140, 700, 1370] },
  handles: [{ keys: ["c", "r"], ranges: [[0, 10], [0, 4]], label: ["The consonant", "The vowel"], from: 7, value: (s) => { const q = says(...near(s)); return q[1] ?? q[0]; }, at: (s, env) => { const [x, y] = spot(s.c, s.r, env?.tall); return [x, y + GRIP]; },
    drag: ([x, y], s, env) => { const [a, b] = env?.tall ? [(y - GRIP) / P, x / P] : [x / P, (y - GRIP) / P]; return { c: clamp(a, 0, 10), r: clamp(b, 0, 4) }; } }],
  draw(g, s, env) {
    const { look, tall } = env, lean = (tall ? -0.13 : 0.17) * s.tilt, air = tall ? AIR.tall : AIR.wide, pr = { x0: air.x0, x1: air.x1, y: air.y, h: air.h, ends: 1.5, from: 0.06, to: END, sharp: 1.45 }, over = along(SAY, pr);
    const [ci, ri] = near(s), close = (i, j) => smooth(clamp(1.55 - 1.7 * Math.hypot(i - s.c, j - s.r))) * s.hold;
    if (s.sea > 0) sea(g, look, tall, s.sea, env.view);
    letters(g, look, tall, s.spell, env.t, env.view, s.sea);
    // ---- the breath of the word, let out from left to right
    if (s.voice > 0.24) spoken(g, look, SAY, { ...pr, out: lerp(0.06, END, clamp((s.voice - 0.22) / 0.76)), t: env.t, print: SAY.syllables.map((q, i) => [q.text, q.peak - 0.008 * i, air.type, { italic: true, weight: 600 }]) });
    g.with({ at: [520 - 520 * Math.cos(lean) + 200 * Math.sin(lean), 200 - 520 * Math.sin(lean) - 200 * Math.cos(lean)], rot: lean }, () => {
      // ---- what the front edge of the tray says about the block in hand
      const n4 = (i) => (i === 4 ? s.col : 0), settle = clamp(3 - 6 * Math.max(Math.abs(s.c - ci), Math.abs(s.r - ri)));
      tray(g, look, tall, (i) => Math.max(n4(i), s.hold * (i === ci ? 1 : 0)), (j) => s.hold * (j === ri && ci < 10 ? 1 : 0), s.hold > 0 ? [says(ci, ri)[0], s.hold * settle, ODD[CONS[ci] + VOWEL[ri]] && ci < 10] : null);
      for (const [q, k] of Object.entries(GHOST)) { const [i, j] = q.split(",").map(Number), [x, y] = spot(i, j, tall); g.with({ at: [x - 34, y - 34], scale: 0.068 }, () => g.poly(KANA[k], { fill: mix(look.hollow, look.bone, 0.3) })); }
      if (s.hold > 0 && (COLS[ci][ri] ?? " ") === " ") { const [x, y] = spot(ci, ri, tall); g.rect(x - 43, y - 43, 86, 86, { r: 9, stroke: look.breath, width: 2.4, alpha: s.hold * settle }); }
      const rows = ALL.map((b) => {
        const w = PICK.findIndex(([i, j]) => i === b.i && j === b.j), [x, y] = spot(b.i, b.j, tall), up = close(b.i, b.j), col = b.i === 4 ? phase(s.col, 0.1 * b.j, 0.6 + 0.1 * b.j) : 0, f = w < 0 ? 0 : phase(s.fly, 0.14 * w, 0.72 + 0.14 * w), l = w < 0 ? 0 : s.lift, lit = Math.max(up, smooth(clamp(col * 3)), l, smooth(clamp(f * 3)));
        const sky = w < 0 ? [x, y] : [over(SAY.syllables[w].peak), air.by], five = col > 0 ? FIVE(b.j, tall) : [x, y], go = Math.max(f, col), K = lerp(lerp(1, air.k, f), tall ? 1.7 : 2.3, col);
        return { b, x: lerp(lerp(x, sky[0], f), five[0], col), y: lerp(lerp(y, sky[1], f), five[1], col), z: 30 * Math.max(up, l) + 40 * Math.sin(Math.PI * go) + 6 * go, o: { mark: b.k, k: K * (1 + 0.42 * up + 0.05 * l), color: mix(look.bone, look.breath, lit), name: nameOf(b.i, b.j), show: b.k === "゛" || b.k === "゜" ? 0 : Math.max(up, col) } };
      });
      rows.sort((p, q) => p.z - q.z || p.b.j - q.b.j).forEach((r) => block(g, look, r.x, r.y, r.z, r.o));
    });
  },
  notes: {
    answer: "Nearly every one of these marks, called hiragana, stands for a whole syllable, such as ka or mi. Japanese has few different syllables, because most are one consonant and one vowel. Forty-six basic marks and some small additions cover them all. A long syllable takes an extra mark. English has thousands of different syllables, so letters for sounds suit it better. A set of marks for syllables is a syllabary.",
    meet: [
      ["Karaoke", "Four syllables in Japanese, ka ra o ke, so four marks. English speakers often say it with an ee in the middle, but there is none in the word."],
      ["Cherokee", "Around 1821 Sequoyah, who could not read any other language, finished a syllabary for Cherokee. It has 85 marks today and is still in use."],
      ["Borrowed words", "Japanese has no way to write a t alone, so strike becomes su to ra i ku. One English syllable turns into five beats."],
      ["Two sets", "Japanese has a second set of 46 marks for the same syllables, katakana, used mostly for words from other languages. Most sentences mix in kanji, marks from China. Kanji write main words such as moon, and hiragana the endings and small words."],
    ],
    number: ["46", "Basic marks in the hiragana. Two strokes added at the corner turn ka into ga, ta into da."],
    wrong: ["Japanese hiragana is an alphabet.", "An alphabet has letters for single sounds. In hiragana nearly every mark is a whole syllable. Only one, n, is a consonant on its own, and it takes a beat to itself."],
    about: { name: "Syllabary", wiki: "https://en.wikipedia.org/wiki/Syllabary" }, see: ["language/syllable", "language/logogram", "language/alphabet", "language/vowel"],
  },
};
