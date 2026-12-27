import { add, clamp, lerp, P, perp, phase, range, sub, TAU, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ribbon, sheet, word } from "./parts.mjs";

// Four marks climb from a picture (a = 0), by way of the sign in Phoenician ink (a = 0.5), to a Roman letter (a = 1).
// Each mark is one set of strokes the whole way up. It leaves a copy of itself on the picture and on the papyrus.
const GAP = 330, rows = (tall) => (tall ? 610 : 440), BAND = 190;
const xOf = (pos) => (pos - 3) * GAP;
// The places of r, o, m and a in the four words. Between two words the letters ride a wheel, each half as high as the way it has to go, so no two ever meet.
const WORDS = [[0, 1, 2, 3], [3, 2, 1, 0], [2, 3, 0, 1], [0, 3, 2, 1]];
function trade(s) {
  const p = [s.pr, s.po, s.pm, s.pa]; let best = null;
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const A = WORDS[i], B = WORDS[j], d = A.map((a, k) => B[k] - a), u = clamp(d.reduce((q, v, k) => q + v * (p[k] - A[k]), 0) / d.reduce((q, v) => q + v * v, 0)), miss = p.reduce((q, v, k) => q + (v - A[k] - d[k] * u) ** 2, 0);
    if (!best || miss < best.miss - 1e-9) best = { A, B, d, u, miss };
  }
  const { A, B, d, u } = best, far = Math.max(...d.map(Math.abs)), up = Math.sin(Math.PI * u), lane = far > 1 ? 200 : 250;
  return {
    old: u < 0.5 ? A : B, // the papyrus and the pictures drop off the page and come back in the new order
    sunk: phase(Math.min(u, 1 - u), 0, 0.42), size: 1 - (far > 1 ? 0.4 : 0.22) * up,
    seat: d.map((v, k) => [xOf(p[k] + (v / 2) * (1 - Math.cos(Math.PI * u)) - v * u), up * ((far > 2 ? 150 : far > 1 ? 100 : 40) - (v / 2) * lane)]),
  };
}
const ONE = { roma: "a head, an eye, water, an ox", amor: "an ox, water, an eye, a head", ramo: "a head, an ox, water, an eye" };

export default {
  ask: "How did a drawing of an ox become the letter A?",
  opening: { a: 0, b: 0, side: 0, pap: 0, rib: 0, name: 0, greek: 0, rest: 0, out: 0, pr: 0, po: 1, pm: 2, pa: 3 },
  frame: [-240, -230, 480, 430], tall: [-230, -260, 460, 480],
  title: { set: { a: 1, side: 1 }, frame: [-180, -203, 755, 368], tall: [-215, -590, 430, 775], at: "bl" },
  beats: [
    { say: "The letter A rolls over and lands on an ox. Its two legs are the horns, and its point is the nose.", at: "l", set: {} },
    { say: "Between 3,500 and 4,000 years ago, people from Canaan living in Egypt and Sinai wrote with this ox. They used it for a sound, the first one in their word for ox, alp: a small catch in the throat.", at: "br", set: { name: 1 }, frame: [-150, -190, 720, 370], room: [0, 0.08, 1, 0.98], tall: [-190, -230, 380, 540] },
    { say: "About 3,000 years ago the Phoenicians wrote it with three strokes of ink, lying on its side.", at: "r", set: { a: 0.5, name: 1, pap: 1 }, frame: [-330, -650, 660, 850], tall: [-240, -830, 480, 1040] },
    { say: "The ox is gone. The sound is still there.", size: "l", at: "bl", set: { a: 0.5, name: 1, pap: 1, out: 1 }, frame: [-300, -650, 860, 430], tall: [-240, -830, 480, 580] },
    { say: "Greek had no use for that catch in the throat. So the Greeks gave the mark to the next sound in the name, the vowel a, and in time they stood it upright.", at: "tl", set: { a: 1, name: 1, greek: 1, pap: 1, rib: 1, out: 1 }, frame: [-300, -1125, 900, 440], tall: [-240, -1420, 480, 800] },
    { say: "Other pictures made the same journey. A head became R, an eye became O, and water became M.", at: "r", set: { a: 1, b: 1, pap: 1, rib: 1, rest: 1 }, frame: [-1205, -1135, 1420, 1360], tall: [-1205, -1450, 1420, 1680] },
    { say: "Side by side they spell {es:Roma}, one mark for each sound.", at: "tl", set: { a: 1, b: 1, pap: 1, rib: 1, rest: 1 }, frame: [-1165, -1080, 1340, 560], tall: [-1205, -1450, 1420, 1680] },
    { say: "Put the same marks in another order and they spell {es:amor}, the Spanish word for love.", at: "tl", set: { a: 1, b: 1, pap: 1, rib: 1, rest: 1, pa: 0, pm: 1, po: 2, pr: 3 } },
    { say: "Once a mark only has to stand for a sound, nobody needs the picture. A few dozen marks, for vowels and consonants alike, can write any word, even one that is new today.", at: "bl", set: { a: 1, b: 1, pap: 1, rib: 1, rest: 1, pm: 0, pa: 1, pr: 2, po: 3, out: 1 }, frame: [-1205, -1090, 1420, 980], tall: [-1205, -1450, 1420, 1080] },
  ],
  play: { say: "Pull the A all the way down. Then press a word and try to read it from the pictures alone.", at: "l", set: { a: 1, b: 1, pap: 1, rib: 1, rest: 1, out: 0 }, frame: [-1205, -1135, 1420, 1360], tall: [-1205, -1450, 1420, 1680] },
  choices: true, buttons: [["roma", "Roma, the city", WORDS[0]], ["amor", "Amor, love", WORDS[1]], ["ramo", "Ramo, a branch", WORDS[3]]].map(([name, label, [pr, po, pm, pa]]) => ({ name, label, says: (s) => (s.a > 0.6 ? `The letters change places and spell ${label.split(",")[0]}` : `The pictures change places: ${ONE[name]}`), from: 10, lasts: 1.4, set: { pr, po, pm, pa } })),
  handles: [{ key: "a", min: 0, max: 1, keeps: true, label: "How far the marks have come, from picture to letter", value: (s) => (s.a > 0.97 ? "All four are Roman letters" : s.a > 0.55 ? "The signs are turning into letters" : s.a > 0.45 ? "All four are Phoenician signs in ink" : s.a > 0.03 ? "The marks are lifting off their pictures" : "All four are pictures again"), from: 10, at: (s, env) => { const [x, y] = trade(s).seat[3]; return [x, y - s.a * 2 * rows(env.tall)]; }, drag: (p, s, env) => clamp((trade(s).seat[3][1] - p[1]) / (2 * rows(env.tall)), 0, 1) }],
  draw(g, s, env) {
    const { look, tall } = env, R = rows(tall), x0 = xOf(0) - 175, x1 = 175, T = trade(s), away = 2600 * (1 - s.pap), gone = 2600 * (1 - s.rib), deep = tall ? 2000 : 950, low = deep * T.sunk;
    if (s.pap > 0) papyrus(g, look, x0 - away, -R - BAND + low, x1 - x0, BAND * 2);
    if (s.rib > 0) { const y = -2 * R; g.with({ at: [-gone, 0] }, () => ribbon(g, look, range(60, (i) => [lerp(x0 - 30, x1 + 30, i / 59), y]), { w: BAND, cast: [10, 14], light: 0 })); g.line([[x0 - 30 - gone, y - BAND], [x0 - 30 - gone, y + BAND]], { stroke: look.edge, width: 1.3 }).line([[x1 + 30 - gone, y - BAND], [x1 + 30 - gone, y + BAND]], { stroke: look.edge, width: 1.3 }); for (const e of [-1, 1]) g.line([[x0 - 30 - gone, y + e * (BAND - 13)], [x1 + 30 - gone, y + e * (BAND - 13)]], { stroke: shade(look.breath, -0.35), width: 1.4, alpha: 0.7 }); }
    const step = clamp(s.a) * phase(s.pap, 0, 0.5); if (s.name > 0) name(g, look, [(tall ? 14 + 330 * Math.sin(TAU * step) ** 2 : 360) + 900 * (1 - s.name), (tall ? 262 : 10) - R * 2 * step], s.greek);
    // a picture rises into its place, then its mark climbs, a little later in each column from right to left
    const cols = [[person, markR], [eye, markO], [water, markM], [ox, markA]].map(([art, mark], i) => {
      const j = 2 - i, own = i === 3, come = own ? 1 : phase(s.rest, 0.1 * j, 0.42 + 0.1 * j), left = phase(own ? s.out : clamp(s.out + s.b - 1), 0.09 * i, 0.7 + 0.09 * i);
      return { art, mark, own, x: xOf(T.old[i]), rise: deep * (1 - come), low: deep * Math.min(1, 1 - come + left + T.sunk), seat: T.seat[i], a: own ? s.a : s.a * phase(s.b, 0.4 + 0.1 * j, 0.78 + 0.1 * j) };
    }).filter((c) => c.own || s.rest > 0);
    for (const c of cols) { // the picture, then the copies the mark has left behind
      if (c.low < deep) g.with({ at: [c.x, c.low] }, () => { c.art(g, look); if (c.a > 0.0005) c.mark(g, look, 0); });
      if (c.a > 0.5) g.with({ at: [c.x - away, low - R] }, () => c.mark(g, look, 0.5));
    }
    for (const c of cols) { const k = c.own ? s.side : 0, to = tall ? [0, -400] : [405, 0]; g.with({ at: [lerp(c.seat[0], to[0], k), lerp(c.seat[1] + c.rise - 2 * R * c.a, to[1], k)], scale: T.size }, () => c.mark(g, look, c.a)); }
  },
  notes: {
    answer: "People from Canaan living in Egypt and Sinai used a drawing of an ox head for the first sound of their word for ox. The Phoenicians wrote it on its side. The Greeks gave it to a vowel and stood it upright. A set of marks like these, for single sounds, is an alphabet.",
    meet: [["The word alphabet", "It is the first two Greek letters, alpha and beta. Behind them stand the older words for ox and house."], ["Phone keypads", "A Greek, a Russian and an English keyboard look different, but most of their letters go back to the same Phoenician signs."], ["Korean", "Hangul was made on purpose in the 1440s. The shapes of its basic consonants show what the tongue, lips and throat do."]],
    number: ["22", "Letters in the Phoenician alphabet, every one a consonant. The Greeks turned a few they had no use for into vowels."],
    wrong: ["Every letter in English stands for one sound.", "English has 26 letters for about 44 sounds, so some letters do several jobs and some sounds need two, such as sh. Spanish and Finnish come much closer to one mark for each sound."],
    about: { name: "Alphabet", wiki: "https://en.wikipedia.org/wiki/Alphabet" }, see: ["language/abjad", "language/vowel", "typography/serif", "typography/stroke-contrast"],
  },
};

// ---- the marks. Each fits a box about 300 high around 0,0.
const mixP = (A, B, t) => A.map((p, i) => P(p, B[i], t));
/** An ink stroke whose width changes along the way. */
function ink(g, look, pts, w, ends = 1) {
  const n = pts.length, A = [], B = []; for (let i = 0; i < n; i++) { const d = perp(unit(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]))), k = w(i / (n - 1)) / 2; A.push(add(pts[i], d, k)); B.push(add(pts[i], d, -k)); }
  g.poly([...A, ...B.reverse()], { fill: look.night, stroke: look.night, width: 0.6 }); if (ends) { g.circle(pts[0], w(0) / 2, { fill: look.night }); g.circle(pts[n - 1], w(1) / 2, { fill: look.night }); }
}
/** A box that cuts the ends of the strokes level once the mark is a Roman letter. */
const level = (sv, low = null) => { const t = lerp(-240, -154, sv), b = low ?? lerp(260, 158, sv); return [[-260, t], [260, t], [260, b], [-260, b]]; };
/** The small foot of a Roman letter. It spreads out from the end of a stroke of width w. */
const foot = (g, look, [x, y], w, u, half = 36, up = 1, lean = 0) => { if (u <= 0) return; const h = lerp(w / 2, half, u); g.poly([[x - h, y], [x - h, y - 7 * up * u], [x - w * 0.54 + lean, y - 26 * up], [x + w * 0.54 + lean, y - 26 * up], [x + h, y - 7 * up * u], [x + h, y]], { fill: look.night, stroke: look.night, width: 0.6 }); };
function markA(g, look, a) {
  const m = clamp(a * 2), late = clamp(a * 2 - 1), sv = phase(a, 0.8, 1), side = (e) => through(mixP([[0, -150], [44, -70], [73, 48], [128, 112], [103, 192]], [[-9 * sv, -150 - 24 * sv], [28, -75], [56, 0], [84, 75], [112 + 9 * sv, 150 + 24 * sv]], m).map(([x, y]) => [x * e, y]), 10);
  g.with({ rot: -Math.PI * (1 - a) }, () => g.with({ clip: level(sv) }, () => {
    const thin = lerp(23, 15, late), fat = lerp(23, 36, late), tip = (u, w) => (u > 0.55 ? lerp(w, lerp(7, w, m), (u - 0.55) / 0.45) : w), bar = lerp(lerp(78, 150, m), 74, late), y = lerp(lerp(50, 24, m), 58, late);
    ink(g, look, side(-1), (u) => tip(u, thin), a < 0.8); ink(g, look, side(1), (u) => tip(u, fat), a < 0.8); 
    ink(g, look, [[-bar, y], [0, y], [bar, y]], () => lerp(21, 15, late)); foot(g, look, [-113, 158], thin, sv, 33, 1, 7.5); foot(g, look, [113, 158], fat, sv, 42, 1, -7.5);
  }));
}
function markR(g, look, a) {
  const m = clamp(a * 2), late = clamp(a * 2 - 1), sv = phase(a, 0.8, 1), sx = lerp(-1, 1, phase(a, 0.5, 0.95));
  const bowl = through(mixP([[-72, -92], [-52, -148], [10, -168], [62, -132], [72, -84], [98, -38], [70, -18], [58, 34], [-22, 46]], [[-70, -146], [-20, -147], [32, -138], [64, -108], [72, -70], [60, -32], [26, -10], [-20, -4], [-70, -2]], m), 8);
  g.with({ scale: [Math.abs(sx) < 0.03 ? 0.03 : sx, 1] }, () => {
    const st = lerp(22, 34, late), top = lerp(lerp(-100, -146, m), -150, late); ink(g, look, bowl, (u) => lerp(22, 15 + 21 * Math.sin(Math.PI * u) ** 2, late)); ink(g, look, through(mixP([[-73, top], [-78, -30], [-62, 60], [-50, 160]], [[-70, top], [-70, -50], [-70, 50], [-70, 150]], m), 8), () => st, a < 0.8);
    const L = phase(a, 0.55, 0.95); if (a > 0.5) g.with({ clip: level(sv) }, () => ink(g, look, mixP([[-70, 0], [-70, 70], [-70, 146]], [[-8, -4], [52, 74], [112 + 20 * sv, 152 + 26 * sv]], L), () => lerp(20, 32, L), a < 0.8));
    foot(g, look, [-70, 158], st, sv, 42); foot(g, look, [-70, -154], st, sv, 38, -1); foot(g, look, [117, 158], 38, sv, 34, 1, -20);
  });
}
function markO(g, look, a) {
  const m = clamp(a * 2), late = clamp(a * 2 - 1), rx = lerp(lerp(132, 92, m), 136, late), ry = lerp(lerp(66, 92, m), 148, late), wx = lerp(22, 38, late), wy = lerp(22, 16, late), pw = lerp(1.45, 1, m);
  const at = (X, Y) => range(120, (i) => { const q = (i / 120) * TAU, sn = Math.sin(q); return [X * Math.cos(q), Y * Math.sign(sn) * Math.abs(sn) ** pw]; }); g.poly([at(rx + wx / 2, ry + wy / 2), at(rx - wx / 2, ry - wy / 2)], { fill: look.night, rule: "evenodd" });
  if (m < 1) { const r = lerp(13, 92, m), w = lerp(26, 22, m); g.circle([0, 0], r, { stroke: look.night, thick: w }); }
}
function markM(g, look, a) {
  const m = clamp(a * 2), late = clamp(a * 2 - 1), sv = phase(a, 0.8, 1), key = [[[-141, 20], [-94, -26], [-47, 20], [0, -26], [47, 20], [94, -26], [141, 20]], [[-125, 10], [-88, -92], [-48, 4], [-8, -92], [32, 4], [74, -96], [34, 150]], [[-126, 150], [-111, 0], [-96, -148], [0, 96], [96, -148], [111, 0], [126, 150]]];
  if (m < 1) { const flat = mixP(key[0], key[1], m), soft = through(key[0], 10), hard = range(soft.length, (i) => { const j = Math.min(5, Math.floor(i / 10)), u = (i - j * 10) / 10; return P(flat[j], flat[j + 1], u); }); const bend = through(flat, 10); g.line(hard.map((p, i) => P(bend[i] ?? p, p, m)), { stroke: look.night, thick: 22, cap: "round", join: "round" }); return; }
  const q = mixP(key[1], key[2], late), W = [16, 16, 37, 16, 36, 36]; W.forEach((w, i) => { const k = lerp(22, w, late), on = (p, o) => add(p, unit(sub(p, o)), 26 * sv), mid = i === 2 || i === 3; g.with({ clip: level(sv, mid ? lerp(230, 106, sv) : null) }, () => { ink(g, look, [i === 1 || i === 5 ? q[i] : on(q[i], q[i + 1]), P(q[i], q[i + 1], 0.5), i === 0 || i === 4 ? q[i + 1] : on(q[i + 1], q[i])], () => k, 0); for (const j of [i, i + 1]) if (a < 0.8 || (j > 0 && j < 6)) g.circle(q[j], Math.min(k, 22) / 2 * (j === 1 || j === 5 ? 1 : 1 - 0.5 * sv), { fill: look.night }); }); });
  foot(g, look, [q[0][0], 158], 16, sv, 33, 1, 1.5); foot(g, look, [q[6][0], 158], 36, sv, 33, 1, -1.5);
}

// ---- the pictures
function ox(g, look) {
  const E = look.edge, hide = mix(look.bone, look.lining, 0.42), both = (f) => { f(-1); f(1); }, flip = (q, e) => q.map(([x, y]) => [x * e, y]);
  both((e) => { const q = through(flip([[66, -58], [100, -67], [138, -54], [158, -25], [130, -16], [98, -20], [70, -34]], e), 7, true); g.poly(q, { fill: shade(hide, e > 0 ? -0.2 : -0.04), stroke: E, width: 1.4 }).poly(through(flip([[86, -48], [114, -52], [143, -31], [114, -27]], e), 7, true), { fill: mix(look.tongue, hide, 0.35) }); });
  both((e) => { const line = through(flip([[60, -50], [104, -78], [130, -116], [122, -160], [102, -200]], e), 10), n = line.length, A = [], B = []; line.forEach((p, i) => { const d = perp(unit(sub(line[Math.min(n - 1, i + 1)], line[Math.max(0, i - 1)]))), k = lerp(24, 3, (i / (n - 1)) ** 1.1); A.push(add(p, d, k)); B.push(add(p, d, -k)); }); g.poly([...A, ...B.reverse()], { fill: g.linear([-130 * e, 0], [130 * e, 0], [[0, look.bone], [1, shade(look.bone, e > 0 ? -0.22 : 0.1)]]), stroke: E, width: 1.4 }); g.line(range(5, (i) => { const j = 4 + i * 4, d = perp(unit(sub(line[j + 1], line[j - 1]))), k = lerp(24, 3, (j / (n - 1)) ** 1.1) * 0.9; return [add(line[j], d, k), add(line[j], d, -k)]; }), { stroke: shade(look.bone, -0.45), width: 1, alpha: 0.7 }); });
  const face = through([[0, -84], [52, -80], [82, -56], [74, -14], [56, 48], [50, 92], [60, 118], [48, 150], [0, 168], [-48, 150], [-60, 118], [-50, 92], [-56, 48], [-74, -14], [-82, -56], [-52, -80]], 8, true);
  g.poly(face, { fill: g.linear([-80, -60], [90, 60], [[0, shade(hide, 0.24)], [0.5, hide], [1, shade(hide, -0.24)]]), stroke: E, width: 1.6 });
  g.with({ clip: face }, () => { g.poly(through([[0, -70], [22, -30], [18, 40], [30, 96], [0, 110], [-30, 96], [-18, 40], [-22, -30]], 8, true), { fill: shade(look.bone, 0.1), alpha: 0.85 }).poly(through([[-64, 112], [-34, 92], [0, 98], [34, 92], [64, 112], [60, 176], [-60, 176]], 8, true), { fill: mix(look.tongue, look.bone, 0.42), stroke: shade(look.tongue, -0.3), width: 1 }); });
  both((e) => { g.poly(through(flip([[14, 118], [26, 112], [32, 122], [20, 130]], e), 7, true), { fill: look.hollow }); g.poly(through(flip([[20, 2], [30, -9], [44, -6], [44, 7], [30, 11]], e), 7, true), { fill: look.hollow, stroke: E, width: 1 }).circle([32 * e - 3, -3], 3, { fill: look.bone }); });
  g.line(through([[-28, 146], [0, 153], [28, 146]], 8), { stroke: E, width: 1.6 }); g.poly(through([[-40, -78], [-22, -104], [0, -96], [24, -106], [40, -78], [24, -50], [10, -62], [0, -40], [-12, -60], [-26, -48]], 7, true), { fill: shade(hide, -0.42), stroke: E, width: 1.3 });
}
function eye(g, look) {
  const E = look.edge, lid = (X, Y) => range(100, (i) => { const q = (i / 100) * TAU, sn = Math.sin(q); return [X * Math.cos(q), Y * Math.sign(sn) * Math.abs(sn) ** 1.45]; });
  g.poly(lid(156, 98), { fill: g.linear([-100, -90], [120, 90], [[0, shade(look.tongue, 0.26)], [1, shade(look.tongue, -0.1)]]), stroke: E, width: 1.5 }); const white = lid(132, 66); g.poly(white, { fill: look.bone, stroke: E, width: 1.3 });
  g.with({ clip: white }, () => { g.circle([0, 0], 58, { fill: look.leaf, stroke: E, width: 1.4 }).line(range(36, (i) => { const q = (i / 36) * TAU; return [[26 * Math.cos(q), 26 * Math.sin(q)], [53 * Math.cos(q), 53 * Math.sin(q)]]; }), { stroke: shade(look.leaf, 0.45), width: 1.2, alpha: 0.7 }).circle([-22, -24], 9, { fill: shade(look.bone, 0.5) }); });
  g.line(range(9, (i) => { const x = -104 + i * 26, y = -66 * (1 - (x / 132) ** 2) ** 0.72 - 12; return through([[x, y], [x * 1.1 - 3, y - 18], [x * 1.26 - 4, y - 32]], 6); }), { stroke: look.hollow, thick: 5, cap: "round" });
}
function water(g, look) {
  const E = look.edge, wave = (y, k = 0) => range(61, (i) => { const x = -141 + i * 4.7; return [x, y - 3 - 23 * Math.cos(((x - 0) / 94) * TAU + k)]; }), C = [mix(look.leaf, look.bone, 0.62), mix(look.leaf, look.bone, 0.42), mix(look.leaf, look.bone, 0.2), look.leaf];
  const cloth = [...wave(-78), ...wave(122).reverse()]; g.poly(cloth.map((p) => add(p, [4, 6])), { fill: look.shadow, alpha: 0.22 }).poly(cloth, { fill: C[0] }); g.with({ clip: cloth }, () => [[0, 1], [48, 2], [88, 3]].forEach(([y, c]) => g.poly([...wave(y), [150, 170], [-150, 170]], { fill: C[c], stroke: E, width: 1.3 })));
  g.poly(cloth, { stroke: E, width: 1.5 }).line([[-64, 6, 38], [60, 14, 46], [100, 26, 58]].map(([y, a, b]) => wave(y + 3).slice(a, b)), { stroke: shade(look.leaf, 0.75), width: 1.6, alpha: 0.7 });
}
function person(g, look) {
  const E = look.edge, c = mix(look.skin, look.tongue, 0.34), face = through([[52, 176], [66, 90], [82, -20], [82, -96], [54, -152], [-10, -174], [-62, -140], [-74, -92], [-76, -66], [-104, -34], [-98, -22], [-78, -16], [-84, -4], [-76, 4], [-80, 14], [-68, 22], [-66, 44], [-40, 58], [-12, 56], [2, 80], [-4, 130], [-28, 176]], 7, true);
  g.poly(face, { fill: g.linear([-90, -60], [90, 60], [[0, shade(c, 0.26)], [0.5, c], [1, shade(c, -0.26)]]), stroke: E, width: 1.5 });
  const mop = through([[-68, -122], [-40, -172], [20, -190], [78, -160], [104, -92], [104, 0], [96, 74], [62, 84], [44, 40], [34, -30], [22, -86], [-20, -112]], 8, true); g.poly(mop, { fill: g.linear([0, -180], [100, 60], [[0, shade(look.lining, 0.12)], [1, shade(look.lining, -0.3)]]), stroke: E, width: 1.5 }); g.with({ clip: mop }, () => g.line(range(8, (i) => through([[-30 + i * 14, -200], [34 + i * 10, -90], [52 + i * 7, 90]], 8)), { stroke: shade(look.lining, -0.5), width: 1.1, alpha: 0.7 }));
  g.line(through([[-62, -72], [-52, -64], [-38, -66], [-30, -74]], 8), { stroke: look.hollow, thick: 4 }).line(through([[-68, -92], [-50, -102], [-26, -96]], 8), { stroke: look.hollow, thick: 5 });
}
function papyrus(g, look, x, y, w, h) {
  const c = mix(look.bone, look.breath, 0.16); sheet(g, look, x, y, w, h, { color: c });
  g.line(range(26, (i) => { const v = y + 8 + (i * (h - 16)) / 25; return [[x + 4, v], [x + w - 4, v + ((i * 7) % 5) - 2]]; }), { stroke: shade(c, -0.3), width: 0.8, alpha: 0.32 }).line(range(Math.round(w / 34), (i) => [[x + 14 + i * 34, y + 4], [x + 12 + i * 34 + ((i * 5) % 7), y + h - 4]]), { stroke: shade(c, -0.3), width: 0.8, alpha: 0.2 });
}
/** The name of the ox. Its first sound is the pale piece. In Greek the catch in the throat drops off, and the a is first. */
function name(g, look, at, greek) {
  const z = 72, wh = 66, wa = 146, fall = phase(greek, 0, 0.6), turn = phase(greek, 0.25, 0.95), sy = Math.max(0.015, Math.abs(Math.cos(Math.PI * turn)));
  g.with({ at: [at[0], at[1]] }, () => {
    if (fall < 1) { const q = [-wa / 2 - wh / 2 + 34, 1500 * fall * fall]; word(g, look, "", q, { size: z, w: wh, color: look.bone, turn: -1.3 * fall }); g.with({ at: q, rot: -1.3 * fall }, () => g.type("ʾ", [0, 62], 170, { fill: look.ink })); };
    g.with({ at: [34, 0], scale: [1, sy] }, () => { if (turn < 0.5) word(g, look, "alp", [0, 0], { size: z, w: wa }); else { word(g, look, "a", [-wa / 2 - 2, 0], { size: z, w: 58, color: look.bone }); word(g, look, "lpha", [wa / 2 - 33, 0], { size: z, w: 172 }); } });
  });
}
