// The Language page: one breath, from the lungs of a speaker to the lips of a reader.
import { P, TAU, add, clamp, cubic, hash, lerp, length, part, perp, phase, polar, range, smooth, sub, through, unit, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SENTENCE, bird, branch, brush, even, head, lipsOf, moon, printAt, ribbon, sign, swell, tract, utter, word, wordWidth } from "./parts.mjs";

// ---- The sentence, spoken at less than half speed, over and over
const SAY = utter(SENTENCE, { rest: 0.6 }), END = SAY.sounds.at(-1).a, PACE = 0.42, REACH = 330; // REACH: how far the breath travels in one second of speech
// ---- Where things stand. The ribbon runs through six places, and s.d counts them: 1.5 is halfway through the second.
const Y1 = 1450, ARCH = [1800, 2700], ROWS = [2120, 2250, 2380], COIL = [0, 3170], R0 = 322, PITCH = 97, TURNS = 2.28, BAND = 43, TOP = 3620, FOOT = 5190, READER = [-40, 5900], SHEET = 224;
const uturn = (x, y, side) => range(17, (i) => add([x, y + 65], [Math.sin((i / 16) * Math.PI) * side * 65, -Math.cos((i / 16) * Math.PI) * 65]));
const STEP = 2, OUT = even(through([[-16, 4], [-70, 6], [-150, -8], [-260, -70], [-380, -150], [-520, -196], [-700, -196], [-880, -110], [-960, 60], [-930, 260], [-790, 420], [-600, 540], [-470, 670], [-410, 810], [-310, 916], [-90, 966], [200, 960], [480, 960], [760, 962], [1040, 1000], [1200, 1120], [1196, 1300], [1050, 1418], [850, Y1], [680, Y1], [640, Y1]], 14), STEP);
const coil = (u) => { const a = -0.62 + TAU * TURNS * u; return polar(R0 - PITCH * TURNS * u, a, COIL); }, SPIRAL = even(range(260, (i) => coil(i / 259)), 4);
const geo = (tall) => { const CW = tall ? 236 : 330, X = CW + (tall ? 14 : 40); return { CW, X, rows: even([...through([[-640, Y1], [-680, Y1], [-762, Y1 + 46], [-800, Y1 + 170], [-740, 1740], [-660, 1960], [-X - 100, 2086], [-X - 40, 2115], [-X + 20, ROWS[0]]], 12), [X, ROWS[0]], ...uturn(X, ROWS[0], 1), [-X, ROWS[1]], ...uturn(-X, ROWS[1], -1), ...through([[X - 90, ROWS[2]], [X - 20, ROWS[2]], [X + 56, 2392], [X + 112, 2446], [X + 122, 2530], [X + 70, 2630], [240, 2740], [196, 2860], SPIRAL[0], SPIRAL[10], SPIRAL[20]], 12)]) }; }, GEO = { true: geo(true), false: geo(false) };
const HOME = even(through([[0, FOOT - 10], [6, 5330], [120, 5500], [275, 5600], [350, 5730], [296, 5862], [130, 5908], add(READER, [16, 4])], 14), STEP);
const TALE = [["The child said", 0], ["the fox said", 1], ["the owl said", 2], ["the birds woke the moonlight", 3]];

const TOLD = { fold: 1, split: 1, swap: 1 };

export default {
  flow: true, live: true, still: 1.02, cover: 0, thumb: 0,
  ask: "You shape your breath into about ten sounds a second, and someone across the room knows what you mean.",
  opening: { d: 0.4, fold: 0, split: 0, swap: 0, ink: 0 },
  frame: [-560, -400, 1000, 700], tall: [-130, -400, 500, 640],
  title: { frame: [-150, -380, 640, 590], tall: [-118, -400, 490, 600], room: [0.46, 0.135, 1.06, 1.01] },
  stops: [
    { stop: "Sounds", say: "Each sound begins as a shape. The tongue, lips and throat move, and the stream of breath is squeezed, stopped or let through. Here it is slowed to less than half speed.", go: 0, set: { d: 0.5 }, frame: [-236, -120, 420, 260], tall: [-80, -170, 310, 330], at: "bl" },
    { say: "Two folds in the throat clap shut and spring open more than a hundred times a second. They chop the smooth breath into a buzz, and that buzz is your voice.", set: { d: 0.7 }, frame: [70, 84, 190, 190], tall: [72, 60, 170, 230], at: "l" },
    { say: "The push comes from the lungs. To speak is to breathe out slowly.", set: { d: 0.97 }, frame: [-490, 140, 1170, 800], tall: [-105, 40, 500, 930], at: "r" },
    { stop: "Words", say: "When you talk, the words run together. The breath swells once for each syllable, loud in the vowel and quiet at the edges.", go: 1, set: { d: 2.05 }, frame: [-600, Y1 - 125, 1200, 310], tall: [-446, Y1 - 260, 400, 540], at: "tl", room: [0, 0.53, 1, 1] },
    { say: "You hear separate words because you know them. Some have smaller pieces inside: moon and light, bird and s.", set: { d: 2.15, fold: 1, split: 1 }, frame: [-330, Y1 - 335, 660, 670], tall: [-240, Y1 - 320, 480, 670], at: "tr", room: [0, 0.12, 0.6, 0.99] },
    { stop: "Sentences", say: "In English the order of the words says who did what. Here the moonlight does the waking.", go: 2, set: { ...TOLD, d: 3.02, swap: 0 }, frame: [-430, 1745, 860, 975], tall: [-256, 1780, 512, 930], at: "l" },
    { say: "Swap two words and leave the rest alone. Now the birds do the waking.", set: { ...TOLD, d: 3.05 }, frame: [-430, 1745, 860, 975], tall: [-256, 1780, 512, 930], at: "r" },
    { say: "A sentence can hold another sentence, and that one can hold another. You can always add one more.", set: { ...TOLD, d: 4 }, frame: [-380, 2810, 760, 720], tall: [-368, 2710, 736, 760], at: "l" },
    { stop: "Writing", say: "The moon again, in ink. Spanish {es:luna} has one mark for each of its four sounds. Arabic qamar writes three consonants and leaves the vowels to the reader.", go: 3, set: { ...TOLD, d: 4.62, ink: 0.456 }, frame: [-280, 3700, 560, 700], tall: [-250, 3700, 500, 690], at: "l" },
    { say: "Japanese can spell tsuki with two marks, one for each syllable. Or it can use a single mark for moon. It came from China, where people read it {zh:yuè}.", set: { ...TOLD, d: 5, ink: 0.952 }, frame: [-280, 4400, 560, 780], tall: [-250, 4390, 500, 770], at: "r" },
    { say: "The writer may be far away, or long gone. Read the marks out loud and they are breath again.", set: { ...TOLD, d: 6, ink: 1 }, frame: [-490, 5520, 890, 610], tall: [-330, 5465, 710, 770], at: "r" },
  ],
  draw(g, s, env) {
    const { look, view, t, tall } = env, near = (y0, y1) => view[3] > y0 && view[1] < y1, on = (i) => clamp(s.d - i), E = GEO[tall], q = t * PACE, pose = SAY.pose(q), T = tract(pose), M = lipsOf(T), now = ((q % SAY.total) + SAY.total) % SAY.total, air = now < END ? 1 - now / END : smooth(part(now, END, SAY.total));
    // breath outside the lips: as wide as the sound was loud when it left, then it settles into a plain ribbon and turns over
    const spoken = (pts, from, still) => (i) => { const d = Math.abs(i * STEP - from), calm = smooth((d - still[0]) / (still[1] - still[0])), live = calm >= 1 ? 0 : swell(SAY, q, d, { t, reach: REACH, root: M.root }), rest = smooth(part(from ? i : pts.length - 1 - i, 0, 160)); return lerp(30, lerp(live, 30, calm) * Math.cos(calm * (d - still[0]) * 0.0088), rest); };
    const strip = (pts, W, u, o = {}) => { const n = Math.ceil(u * (pts.length - 1)) + 1; if (u <= 0) return; let a = 0, b = n - 1; while (a < b && (pts[a][1] < view[1] - 90 || pts[a][0] < view[0] - 90 || pts[a][0] > view[2] + 90)) a++; while (b > a && (pts[b][1] > view[3] + 90 || pts[b][0] < view[0] - 90)) b--; if (b - a > 1) ribbon(g, look, pts.slice(a, b + 1), { w: (i) => W(i + a), cast: [8, 12], ...o }); };

    // ---- the speaker
    if (near(-420, 1500)) {
      const W = spoken(OUT, 0, [640, 860]);
      if (view[3] > 950) strip(OUT, W, on(0)); else strip(OUT.map((p, i) => (i < 30 ? P(add(M.p, [(M.shut ? 0 : 5) - i * STEP, 0]), p, smooth(i / 30)) : p)), W, on(0));
      if (near(-420, 930)) g.with({ at: [0, tall ? -330 * phase(s.d, 2.06, 2.14) : 0] }, () => head(g, look, pose, { chest: air, buzz: t * 9 })); // on a phone the words need the room
    }
    if (near(Y1 - 420, Y1 + 460)) stream(g, look, s, env, on(1));
    // ---- who wakes whom
    if (near(Y1 - 60, 3000) && on(2) > 0) { if (near(ARCH[0] - 40, ARCH[1] + 40)) night(g, look, s, env, E); strip(E.rows, (i) => 30 + (BAND - 30) * smooth(part(i * 5, 520, 760)), on(2)); mend(g, look, -642, 14); if (near(ARCH[0], ARCH[1])) said(g, look, s, E, on(2)); } else if (near(ARCH[0] - 40, ARCH[1] + 40)) night(g, look, s, env, E);
    // ---- a sentence inside a sentence
    if (near(COIL[1] - 420, TOP + 200)) coiled(g, look, on(3), on(4));
    // ---- the reader
    if (near(FOOT, 6850)) {
      const L = HOME.length - 1, W = spoken(HOME, L * STEP, [380, 560]); strip(HOME, W, on(5));
      g.with({ at: READER, scale: [-1, 1] }, () => head(g, look, pose, { buzz: t * 9, chest: air }));
    }
    // ---- four ways to write one word
    if (near(TOP, FOOT + 200) && s.d > 3.88) { const open = phase(on(3), 0.91, 1); g.with({ scale: [lerp(0.13, 1, open), 1] }, () => scroll(g, look, s, on(4))); if (on(4) > 0) brush(g, look, hand(g, look, s.ink), { turn: 0.55, k: 1.1, pen: s.ink < 0.5 }); } // the end of the ribbon widens into a rolled scroll
  },
};

/** Hides the seam where one length of ribbon takes over from another. */
const mend = (g, look, x, w) => g.rect(x, Y1 - 29.6, w, 59.2, { fill: look.breath }).line([-30, 30].map((h) => [[x, Y1 + h], [x + w, Y1 + h]]), { stroke: look.edge, width: 1.3, cap: "butt" });
/** The sentence as one stream, swelling once a syllable, and then folded into its five words. */
function stream(g, look, s, env, u) {
  if (u <= 0) return;
  const { tall, t } = env, I = smooth(clamp(s.fold * 2)), part2 = clamp(s.fold * 2 - 1), Fy = phase(part2, 0, 0.6), F = phase(part2, 0.3, 0.86), size = 96, H = lerp(46, 60, Fy), at = printAt(SAY, { x0: -560, x1: 560, h: tall ? 150 : 104, from: 0, to: END, ends: 6 }), syl = SAY.syllables, WORDS = [[0], [1, 2], [3], [4], [5]], lean = tall ? 22 : 74;
  const box = WORDS.map((w, i) => { const W = g.measure(w.map((k) => syl[k].text).join(""), size) + size * 0.7; return { w: W, x: (i % 2 ? lean : -lean) - W / 2, y: (i - 2) * 134 }; }), shown = END * (1 - u);
  const seg = WORDS.map((w, i) => { const a = syl[w[0]].a, b = syl[w.at(-1)].b, n = Math.max(12, Math.ceil((at.x(b) - at.x(a)) / 3.2)); return range(n + 1, (k) => { const v = k / n, q = lerp(a, b, v), X = at.x(q), buzz = 1 - 0.13 * SAY.voice(q) * (0.5 + 0.5 * Math.cos((X * TAU) / 13 - t * 6)); return { q, p: [lerp(X, box[i].x + v * box[i].w, F), Y1 + box[i].y * Fy], w: lerp(at.w(q) * buzz, H, I), v: SAY.voice(q) }; }).filter((c) => c.q >= shown); }), head0 = seg[0][0], tail = seg[4].at(-1);
  for (const e of seg) if (e.length > 1) g.poly([...e.map((c) => add(c.p, [8, 12 - c.w])), ...e.map((c) => add(c.p, [8, 12 + c.w])).reverse()], { fill: look.shadow, alpha: 0.26 });
  // in from the right, out to the left
  const link = (a, b, wa, wb) => ribbon(g, look, cubic(a, [lerp(a[0], b[0], 0.5), a[1]], [lerp(a[0], b[0], 0.5), b[1]], b, 30), { w: (i, v) => lerp(wa, wb, smooth(v)), cast: [8, 12] });
  if (tail) { link([640, Y1], add(tail.p, [-0.5, 0]), 30, tail.w); mend(g, look, 634, 18); } if (u >= 1) link(add(head0.p, [0.5, 0]), [-640, Y1], head0.w, 30);
  // the back of the ribbon where it crosses from one line to the next, then the front
  if (Fy > 0 && u >= 1) for (let i = 0; i < 4; i++) { const [ax, ay] = seg[i].at(-1).p, [bx, by] = seg[i + 1][0].p, q = [[ax, ay - H], [ax, ay + H], [bx, by + H], [bx, by - H]], deep = Math.max(1, by - ay - 2 * H); g.poly(q, { fill: g.linear([0, by - H - deep], [0, by - H], [[0, shade(look.lining, -0.42)], [0.6, look.lining]]), stroke: look.edge, width: 1.2 }); }
  seg.forEach((e, i) => {
    if (e.length < 2) return; ribbon(g, look, e.map((c) => c.p), { w: (k) => e[k].w, light: 0 });
    if (I < 0.6) g.line(e.filter((_, k) => k % 2).map((c, k) => { const h = c.w * lerp(0.3 + 0.5 * hash(k + i * 40, 3), 0.3 + 0.55 * Math.abs(Math.cos((c.p[0] * Math.PI) / 13 - t * 3)), c.v); return [add(c.p, [0, -h]), add(c.p, [0, h])]; }), { stroke: shade(look.breath, -0.42), width: 1.1, alpha: 0.62 * (1 - phase(I, 0, 0.6)), cap: "butt" });
    const cap = phase(Fy, 0, 0.3); if (cap > 0) g.line([e[0], e.at(-1)].map((c) => [add(c.p, [0, -c.w]), add(c.p, [0, c.w])]), { stroke: look.edge, width: 1.3, alpha: cap });
  });
  // the pieces inside two of the words
  const cut = phase(s.split, 0.93, 1); for (const [i, before, tint] of [[1, "moon", shade(look.breath, 0.62)], [4, "bird", look.tongue]]) { const b = box[i], x = b.x + size * 0.35 + g.measure(before, size); if (cut > 0) g.rect(x, Y1 + b.y - H, b.x + b.w - x, 2 * H * cut, { fill: tint, stroke: look.edge, width: 1.3 }); }
  // the syllables wait under their swells, then step up into the words
  WORDS.forEach((w, i) => { let left = box[i].x + size * 0.35; for (const k of w) { const S = syl[k], mw = g.measure(S.text, size), c0 = [at.x(S.peak), Y1 + (tall ? 200 : 148)], c1 = [left + mw / 2, Y1 + box[i].y + size * 0.03]; left += mw; if (S.a < shown) continue; const sz = lerp(lerp(46, 58, I), size, F), p = [lerp(c0[0], c1[0], F), lerp(lerp(c0[1], Y1 + 2, I), c1[1], Fy)]; let lx = p[0] - g.measure(S.text, sz) / 2; for (const bit of k === 5 ? ["bird", "s"] : [S.text]) { g.type(bit, [lx, p[1]], sz, { anchor: "left", fill: bit === "s" ? mix(look.ink, look.bone, cut) : look.ink }); lx += g.measure(bit, sz); } } });
}

/** An arched window of night. The moon and the birds stand where their words stand: above, the one that acts. */
function night(g, look, s, env, { CW }) {
  const t = env.t, [y0, y1] = ARCH, k = s.swap, go = smooth(k), first = clamp(1 - k * 2.4), then = clamp(k * 2.4 - 1.4), win = [...range(41, (i) => polar(CW, Math.PI + (i / 40) * Math.PI, [0, y0 + CW])), [CW, y1], [-CW, y1]];
  g.poly(win.map((p) => add(p, [10, 14])), { fill: look.shadow, alpha: 0.32 }).poly(win, { fill: g.linear([0, y0], [0, y1], [[0, shade(look.night, -0.18)], [1, mix(look.night, look.skin, 0.55)]]), stroke: look.edge, width: 1.4 });
  g.with({ clip: win }, () => {
    for (let i = 0; i < 70; i++) { const p = [CW * (hash(i, 1) * 2 - 1), lerp(y0, y1, hash(i, 2))]; g.circle(p, 1 + 1.7 * hash(i, 3), { fill: look.bone, alpha: 0.35 + 0.4 * hash(i, 4) + 0.2 * Math.sin(t * 1.3 + i) }); }
    const side = Math.sin(Math.PI * go) * CW * 0.56, up = 1960, down = 2560, M = [side, lerp(up, down, go)], B = [-side, lerp(down + 42, up + 66, go)], R = 92;
    // moonlight falling
    if (first > 0) g.poly([add(M, [-R * 0.9, 20]), add(M, [R * 0.9, 20]), [CW * 0.92, y1], [-CW * 0.92, y1]], { fill: g.linear(M, [0, y1], [[0, alpha(look.bone, 0.42)], [1, alpha(look.bone, 0.1)]]), alpha: first });
    // song going down
    if (then > 0) for (const x of [-CW * 0.2, CW * 0.26]) for (let i = 0; i < 8; i++) { const u = (i / 8 + t * 0.07) % 1; g.arc(add(B, [x, -70]), 60 + 520 * u, 1.16, Math.PI - 1.16, { stroke: look.breath, thick: 5 + 5 * u, alpha: then * 0.8 * smooth(u * 5) * smooth((1 - u) * 3) }); }
    moon(g, look, M, R, { lit: Math.max(0.82, first, then * (0.88 + 0.12 * Math.sin(t * 1.4))) });
    g.with({ at: B }, () => { const w = CW + 60; branch(g, look, [[-w, 14], [-w * 0.4, -4], [w * 0.3, 8], [w, -14]], 15); const a = Math.max(first, then), z = then * (0.55 + 0.45 * Math.sin(t * 5)); bird(g, look, [-CW * 0.36, 0], 0.98, { awake: a, sing: z }); bird(g, look, [CW * 0.42, 2], 0.9, { awake: a, sing: then * (0.55 + 0.45 * Math.sin(t * 5 + 2)), flip: true }); });
  });
}
/** What the ribbon says across the window, with the two words that trade places. */
function said(g, look, s, { X, rows }, u) {
  const size = 66, go = smooth(s.swap), wT = g.measure("The ", size), wt = g.measure("the ", size), A = wordWidth(g, "moonlight", size * 0.96), B = wordWidth(g, "birds", size * 0.96), done = (y) => clamp((u - (0.36 + ((y - ROWS[0]) / 130) * 0.14)) / 0.1);
  const lay = (lead, w) => { const all = lead + w; return { lead: -all / 2, c: -all / 2 + lead + w / 2 }; }, r1 = [lay(wT, A), lay(wT, B)], r3 = [lay(wt, B), lay(wt, A)], arc = Math.sin(Math.PI * go), side = arc * (X > 300 ? 238 : 200);
  const ink = (txt, x, y) => g.type(txt, [x, y + 2], size, { anchor: "left", fill: look.ink, alpha: done(y) });
  ink("The", lerp(r1[0].lead, r1[1].lead, go), ROWS[0]); ink("woke", -g.measure("woke", size) / 2, ROWS[1]); ink("the", lerp(r3[0].lead, r3[1].lead, go), ROWS[2]);
  word(g, look, "birds", [lerp(r3[0].c, r1[1].c, go) - side, lerp(ROWS[2], ROWS[0], go)], { size: size * 0.96, color: look.leaf, lift: arc, alpha: done(lerp(ROWS[2], ROWS[0], go)), w: B });
  word(g, look, "moonlight", [lerp(r1[0].c, r3[1].c, go) + side, lerp(ROWS[0], ROWS[2], go)], { size: size * 0.96, color: look.bone, lift: arc, alpha: done(lerp(ROWS[0], ROWS[2], go)), w: A });
}
/** One sentence wound inside another, read from the outside in. */
function coiled(g, look, u, out) {
  if (u <= 0) return; const n = SPIRAL.length, m = Math.max(2, Math.ceil(n * Math.min(1, u / 0.8))), tuck = phase(u, 0.8, 1), pts = SPIRAL.slice(0, m), size = 72, tints = [look.breath, shade(look.breath, 0.3), shade(look.breath, 0.58), look.bone];
  const tip = SPIRAL.at(-1), way = unit(sub(tip, SPIRAL.at(-3))), out1 = perp(way).map((v) => -v), under = even(through([add(add(tip, way, BAND), out1, BAND - 4), add(add(tip, way, BAND), out1, 100), [0, COIL[1] + 270], [0, TOP + 40]], 14)); // where it folds and runs back beneath itself
  if (tuck > 0.01) ribbon(g, look, upto(under, Math.min(1, tuck * 1.7)), { w: BAND, color: look.lining, cast: [8, 12] });
  const adv = [], words = []; let L = 26; TALE.forEach(([txt, k], j) => { const a = L; for (const ch of txt + " ") { const w = g.measure(ch, size) + (ch === " " ? 5 : 0.6); adv.push([ch, L + w / 2]); L += w; } words.push([a - 16, L - 16, k]); });
  const stretch = ((n - 1) * 4 - 40) / L; g.line(pts.map((p) => add(p, [9, 13])), { stroke: look.shadow, thick: BAND * 2, alpha: 0.26, cap: "butt" });
  for (const [a, b, k] of words) { const i = k ? Math.floor((a * stretch) / 4) : 0, j = k === 3 ? n - 1 : Math.ceil((b * stretch) / 4); if (i < m - 1) ribbon(g, look, SPIRAL.slice(i, Math.min(m, j + 1)), { w: BAND, color: tints[k], light: 0.5 }); if (k && i < m) { const p = SPIRAL[i], d = perp(unit(sub(SPIRAL[i + 1], p))); g.line([add(p, d, BAND), add(p, d, -BAND)], { stroke: look.edge, width: 1.3 }); } }
  for (const [ch, at] of adv) { const i = Math.round((at * stretch) / 4); if (i >= m - 6 || ch === " ") continue; const d = unit(sub(SPIRAL[Math.min(n - 1, i + 2)], SPIRAL[Math.max(0, i - 2)])); g.type(ch, add(SPIRAL[i], perp(d), 3), size, { rot: Math.atan2(d[1], d[0]) }); }
  if (tuck > 0) { const a = add(tip, out1, -BAND), b = add(tip, out1, BAND), c = add(b, way, BAND * 2 * Math.min(1, tuck * 1.7)); g.poly([a, b, c], { fill: tints[3] }).line([a, c, b], { stroke: look.edge, width: 1.3 }); }
}
// what is written on the scroll, where, how large, and from when to when
const WRITE = [["luna", [0, 3868], 250, 0.05, 0.22], ["قمر", [4, 4150], 250, 0.26, 0.46], ["つ", [-104, 4530], 200, 0.54, 0.62], ["き", [104, 4530], 200, 0.63, 0.76], ["月", [0, 4912], 350, 0.78, 0.96]];
/** Where the hand is. It follows the end of the stroke, travels through the air to the next one, and changes the pen for a brush off the page. */
const WAY = new Map(), N = 600;
function hand(g, look, ink) {
  const key = Math.round(g.measure("luna", 215)); if (!WAY.has(key)) {
    const none = () => {}, mute = { measure: (...a) => g.measure(...a), px: 1, with: none, type: none, ellipse: none, poly: none }, keys = [[0, [900, 3640]], [0.5, [700, 4330]], [1, [1250, 4980]]];
    const raw = range(N + 1, (i) => { const v = i / N, w = WRITE.find((q) => v > q[3] && v < q[4]); return w ? sign(mute, look, w[0], w[1], w[2], { t: part(v, w[3], w[4]) }).tip : null; });
    for (const [v, p] of keys) raw[Math.round(v * N)] = p;
    for (let i = 1, a = 0; i <= N; i++) if (raw[i]) { for (let j = a + 1; j < i; j++) raw[j] = P(raw[a], raw[i], smooth((j - a) / (i - a))); a = i; }
    const calm = (q) => q.map((_, i) => { let x = 0, y = 0; for (let j = -4; j <= 4; j++) { const p = q[clamp(i + j, 0, N)]; x += p[0] / 9; y += p[1] / 9; } return [x, y]; }); WAY.set(key, calm(calm(raw)));
  }
  const q = WAY.get(key), v = clamp(ink) * N, i = Math.min(N - 1, Math.floor(v)); return P(q[i], q[i + 1], v - i);
}
/** The ribbon opened out into a hanging scroll. Four words for the moon: four marks, three, two, one. */
function scroll(g, look, s, u) {
  const y0 = TOP + 40, y = lerp(y0 + 60, FOOT, clamp(u * 1.1 - 0.06)), W = SHEET, wood = shade(look.skin, 0.04);
  const rod = (v) => { const w = W + 26; for (const [dx, a] of [[[9, 14], 0.28], [[0, 0], 1]]) { const f = (c) => (a < 1 ? { fill: look.shadow, alpha: a } : { fill: g.linear([0, v - 17], [0, v + 17], [[0, shade(c, 0.34)], [0.35, c], [1, shade(c, -0.4)]]), stroke: look.edge, width: 1.3 }); g.rect(-w + dx[0], v - 15 + dx[1], 2 * w, 30, { r: 4, ...f(wood) }); for (const e of [-1, 1]) g.rect(e * (w + 14) - 15 + dx[0], v - 21 + dx[1], 30, 42, { r: 10, ...f(look.bone) }); } };
  g.rect(-W + 9, y0 + 14, 2 * W, y - y0, { fill: look.shadow, alpha: 0.28 }).rect(-W, y0, 2 * W, y - y0, { fill: g.linear([-W, 0], [W, 0], [[0, shade(look.breath, -0.08)], [0.06, look.breath], [0.94, look.breath], [1, shade(look.breath, -0.1)]]), stroke: look.edge, width: 1.3 });
  g.line(range(80, (i) => { const p = [(W - 14) * (hash(i, 21) * 2 - 1), lerp(y0, y - 14, hash(i, 22))], a = hash(i, 23) * TAU; return [p, add(p, [Math.cos(a), Math.sin(a)], 11)]; }), { stroke: shade(look.breath, -0.4), width: 1, alpha: 0.4 }).line([[-W + 14, y0], [-W + 14, y], ].slice(0, 2), { stroke: look.lining, width: 1.4 }).line([[W - 14, y0], [W - 14, y]], { stroke: look.lining, width: 1.4 });
  for (const [txt, at, size, a, b] of WRITE) sign(g, look, txt, at, size, { t: part(s.ink, a, b) }); const say = (list, y, a) => list.forEach(([c, x, missing]) => g.type(c, [x, y], 44, { italic: true, fill: missing ? look.lining : look.ink, alpha: phase(s.ink, a, a + 0.03) }));
  say([["q", -96], ["a", -48, 1], ["m", 4], ["a", 56, 1], ["r", 98]], 4336, 0.4);
  say([["tsu", -100], ["ki", 108]], 4680, 0.72); say([["l", -92], ["u", -34], ["n", 34], ["a", 96]], 3996, 0.2); say([["yuè", 0]], 5132, 0.9);
  rod(y0); rod(y);
}
