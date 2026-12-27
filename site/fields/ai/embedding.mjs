import { clamp, hash, lerp, phase, rad, range, smooth, spread, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { halo } from "./parts.mjs";

// Real places. These words come from GloVe (Stanford, 50 numbers a word, learned from six billion words of Wikipedia and news).
// The room shows three directions out of the 50: the two that spread these groups apart the most, and the step from male words to female ones.
const DATA = { animal: "cat -27 -27 4|dog -32 -31 0|rabbit -26 -37 3|mouse -12 -23 -6", food: "bread 19 -50 -11|butter 24 -40 -2|cheese 25 -46 7", water: "river -32 13 -9|lake -41 21 2", music: "violin 83 21 1|piano 74 18 -1|flute 71 8 -2", metal: "gold -16 60 4|silver -11 54 5|bronze -2 69 1", people: "man -18 6 -18|woman -15 3 21|boy -9 -6 3|girl -8 -5 31|king -10 16 -41|queen -13 25 16" };
// which side of its ball each name stands on (left, right, top, bottom), in the order above. One row for each way of looking at the room, so that no two names meet:
// scattered at the start, from the front, from high up, and from the side of the people
const NAMES = ["llrtrlrrllrrrrlrtrrrt", "lrrrrlrtlrlrlrrrtrrlt", "tlrrrlrrlrrrlrrllrrll", "llrrrlrtlrlrlrrrlrrrl"];
const FIRST = "cat dog king queen man woman boy girl rabbit mouse river lake gold silver bronze piano violin flute bread butter cheese".split(" "); // when the room turns and two names meet, the earlier one stays
// every pair of these words that is at least 0.77 alike, measured on all 50 numbers
const ALIKE = "cat dog .92|cat rabbit .85|cat mouse .77|dog rabbit .77|bread butter .84|bread cheese .81|butter cheese .84|river lake .79|violin piano .93|violin flute .86|piano flute .85|gold silver .95|gold bronze .83|silver bronze .88|man woman .89|man boy .86|man girl .79|woman boy .86|woman girl .91|boy girl .93|king queen .78".split("|").map((q) => q.split(" "));
const C = Math.cos(rad(22)), S = Math.sin(rad(22)), K = 5.8, FLOOR = -300, RIM = 520, BALL = 17;
const WORDS = Object.entries(DATA).flatMap(([kind, l]) => l.split("|").map((q) => { const [name, x, y, z] = q.split(" "); return { name, kind, end: [(x * C - z * S) * K - 40, y * K - 20, (z * C + x * S) * K] }; })), RANK = FIRST.map((n) => WORDS.findIndex((w) => w.name === n));
const START = { cat: [-225, 140, 60], cheese: [-188, 82, 40], dog: [223, -91, -40] }, SEED = 271;
WORDS.forEach((w, i) => { const r = 110 + 320 * Math.sqrt(hash(i, SEED)), a = TAU * ((i * 0.618 + hash(SEED, 3)) % 1); w.start = START[w.name] ?? [r * Math.cos(a), r * Math.sin(a), spread(i, SEED + 300) * 130]; w.wait = i < 2 ? 0 : 0.3 * hash(i, 15); w.bend = spread(i, 16) * 70; });
const at = (n) => WORDS.find((w) => w.name === n), MAN = at("man").end, WOMAN = at("woman").end, KING = at("king").end, STEP = WOMAN.map((v, i) => v - MAN[i]);
const where = (w, learn) => { const u = smooth(clamp((learn * 1.3 - w.wait) / 1)), b = Math.sin(Math.PI * u) * w.bend, d = [w.end[0] - w.start[0], w.end[1] - w.start[1]], l = Math.hypot(...d) || 1; return [lerp(w.start[0], w.end[0], u) - (d[1] / l) * b, lerp(w.start[1], w.end[1], u) + (d[0] / l) * b, lerp(w.start[2], w.end[2], u)]; };
// a straight-on camera of our own: page = eye(point), depth grows toward the reader
const eye = (s) => { const c = Math.cos(rad(s.yaw)), q = Math.sin(rad(s.yaw)), sp = Math.sin(rad(s.pitch)), cp = Math.cos(rad(s.pitch)); return { sp, cp, p: ([x, y, z]) => [x * c - y * q, -(x * q + y * c) * sp - z * cp], d: ([x, y, z]) => -(x * q + y * c) * cp + z * sp, back: ([X, Y], e) => { const yr = -(Y * sp + e * cp); return [X * c + yr * q, -X * q + yr * c, e * sp - Y * cp]; } }; };
// all 50 numbers of three words, in twentieths
const FIFTY = { cat: [9, -10, -11, -0.3, 4, 11, -13, -14, 13, -4, 7, 15, 18, 8, 8, 5, -2, 12, -26, -4, -12, 4, 7, 9, 12, -23, -23, 7, 2, -16, 29, 4, -5, 17, -5, 6, 3, -9, 7, -19, -2, 10, -9, 14, 18, -6, 8, -25, 14, 5], dog: [2, -8, -12, -6, 14, 11, -22, -8, 23, -11, 0.1, 11, 13, 9, 10, -4, 4, 18, -24, -12, -8, 7, 15, 15, 9, -35, -21, 9, 8, -14, 31, 6, -12, 13, -2, 7, 3, -9, 5, -15, -2, 5, -13, 17, 25, -10, 1, -18, 14, 8], river: [15, 20, -5, -7, -30, -8, -26, 14, 23, -18, -3, 15, 15, -20, -32, -5, 25, -1, -14, 5, -4, -21, 16, 0.1, 13, -28, -4, 26, -6, -30, 59, -11, 7, 8, 0.1, -6, -17, -16, 28, 16, -14, -6, 1, -20, -23, -12, 5, -29, 8, -27] };
const LIST = ["cat", "dog", "river"];
// the nearest other word in this room after the step, on all 50 numbers. From any other word the step leads to nobody.
const LAND = { man: "woman", boy: "girl", king: "queen" };
const COAT = { animal: "clay", food: "bone", water: "celadon", music: "plum", metal: "brass", people: "rose" };
/** The word that holds the arrow's tail, and how firmly. */
const holder = (tail) => { let from = null, held = 0; for (const w of WORDS) { const k = 1 - Math.hypot(...w.end.map((v, j) => v - tail[j])) / 90; if (k > held) { held = k; from = w.name; } } return [from, held]; };
const FRONT = -135; // the rim's grip stands here, so that it faces the reader in the middle of its range

export default {
  ask: "How can a machine know that a cat is like a dog?",
  opening: { yaw: 60, pitch: 22, learn: 1, names: 1, dim: 0, hush: 0, fa: 0, fp: 0, axes: 0, say: 0, trail: 0, web: 0, crowd: 1, near: 0, comb: 0, arr: 0, ax: MAN[0], ay: MAN[1], az: MAN[2] },
  frame: [-448, -345, 993, 620], tall: [-308, -352, 556, 878],
  title: { set: { web: 1 }, at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.255, 1, 1] },
  beats: [
    { say: "Three numbers can give a word a place in a room. So far across, so far forward, so high.", set: { learn: 0, names: 0, crowd: 0, axes: 1, yaw: 38, pitch: 28 }, frame: [-400, -130, 520, 500], tall: [-370, -150, 430, 600], at: "tr" },
    { say: "At the start the numbers are picked at random. Cat lands beside cheese, and that means nothing.", set: { learn: 0, names: 0, yaw: 44, pitch: 40 }, frame: [-470, -370, 940, 800], tall: [-485, -400, 960, 900], at: "l" },
    { say: "Then the model reads, and counts which words turn up near each other. Cat and dog keep the same company, so step by step they are nudged closer together.", set: { learn: 0.34, names: 0, dim: 0.85, say: 1, trail: 1, yaw: 52, pitch: 48 }, frame: [-360, -190, 720, 400], tall: [-350, -260, 700, 600], at: "bl" },
    { say: "Six billion words later, animals stand with animals and rivers with lakes.", size: "l", set: { names: 2, trail: 1, pitch: 54 }, frame: [-653, -470, 1252, 783], tall: [-437, -470, 846, 1060], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.25, 1, 1] },
    { say: "These places are real, learned from Wikipedia and years of news. Of the words in this room, dog is the most like cat, then rabbit, then mouse.", set: { near: 1, names: 3, dim: 0.93, hush: 0.6, fa: 1, yaw: 47, pitch: 42 }, frame: [-130, 80, 270, 240], tall: [-134, 66, 290, 330], at: "r" },
    { say: "A room has space for three numbers. Here is the full list, 50 for each word. Cat and dog rise or dip together in 48. Cat and river match in 26, no better than tossing coins.", set: { comb: 1, names: 3, yaw: 82, pitch: 34 }, frame: [-420, -236, 850, 480], tall: [-425, -570, 850, 1130], at: "bl" },
    { say: "Directions mean something too. This is the step from man to woman.", set: { arr: 1, names: 3, hush: 0.5, dim: 0.93, fp: 1, yaw: 118, pitch: 28 }, frame: [-250, -135, 560, 420], tall: [-170, -160, 400, 480], at: "tl", room: [0.08, 0.1, 0.98, 1] },
    { say: "Take the same step from king. Measured on all 50 numbers, the nearest other word is queen.", set: { arr: 1, names: 3, hush: 0.5, dim: 0.93, fp: 1, yaw: 118, pitch: 28, ax: KING[0], ay: KING[1], az: KING[2] }, frame: [-250, -135, 560, 420], tall: [-200, -140, 400, 480], at: "tl", room: [0.08, 0.1, 0.98, 1] },
    { say: "Nobody told the machine what a cat is. It only saw which words keep the same company, and it gave those words places close together.", set: { say: 1, dim: 0.93, hush: 1 }, frame: [-180, 20, 500, 250], tall: [-198, -40, 512, 440], at: "bl" },
  ],
  play: { say: "Man and king each have a partner at this arrow's tip. Find the third word that does, then turn the room by its rim.", at: "tl", room: [0.05, 0.03, 1, 1], tallRoom: [0, 0.2, 1, 1], set: { arr: 1, say: 0, dim: 0, ax: KING[0], ay: KING[1], az: KING[2] }, frame: [-540, -345, 1080, 835], tall: [-437, -360, 846, 980] },
  handles: [
    { from: 10, keys: ["ax", "ay", "az"], ranges: [[-280, 410], [-310, 380], [-245, 190]], label: ["Move the arrow across", "Move the arrow back", "Move the arrow up"], value: (s) => { const [n, held] = holder([s.ax, s.ay, s.az]); return held < 0.4 ? "The arrow starts at no word" : LAND[n] ? `The arrow starts at ${n}, and its partner is ${LAND[n]}` : `The arrow starts at ${n}, and no partner is at its tip`; }, at: (s) => eye(s).p([s.ax, s.ay, s.az]), drag: (p, s) => { const e = eye(s); let sum = 0, dep = 0, best = null, bd = 1e9; for (const w of WORDS) { const q = e.p(w.end), d = Math.hypot(q[0] - p[0], q[1] - p[1]), k = 1 / (d * d + 60) ** 2; sum += k; dep += k * e.d(w.end); if (d < bd) { bd = d; best = w; } } const a = e.back(p, dep / sum), m = phase(1 - bd / 34, 0, 0.6), r = a.map((v, i) => lerp(v, best.end[i], m)); return { ax: r[0], ay: r[1], az: r[2] }; } },
    { from: 10, key: "yaw", min: 30, max: 88, label: "Turn the room, in degrees", value: (s) => `The room is turned ${Math.round(s.yaw)} degrees`, at: (s) => eye(s).p([RIM * Math.cos(rad(FRONT)), RIM * Math.sin(rad(FRONT)), FLOOR]), drag: (p, s) => { const e = eye(s), yr = -(p[1] + FLOOR * e.cp) / Math.max(0.1, e.sp); let a = (Math.atan2(yr, p[0]) * 180) / Math.PI - FRONT; a = ((((a - 60 + 180) % 360) + 360) % 360) - 180 + 60; return clamp(a, 30, 88); } },
  ],
  thumb: 0, strip: [2, 4, 6, 8],
  draw(g, s, { look, tall, view }) {
    const e = eye(s), tail = [s.ax, s.ay, s.az], tip = tail.map((v, i) => v + STEP[i]), sink = 1300 * phase(s.comb, 0.18, 0.84) ** 1.6;
    if (sink < 1250) g.with({ at: [0, sink] }, () => floor(g, look, e));
    const spots = WORDS.map((w) => where(w, s.learn)), cat = spots[0], comb = WORDS.map((w) => LIST.indexOf(w.name));
    // words that are not needed yet hang above the page, and go back up there when the lists come out
    const away = WORDS.map((w, i) => (i ? 1300 * (1 - phase(s.crowd, 0.3 * hash(i, 31), 0.62 + 0.38 * hash(i, 31))) : 0) + (comb[i] < 0 ? 1500 * phase(s.comb, 0.1 + 0.22 * hash(i, 33), 0.62 + 0.22 * hash(i, 33)) ** 1.5 : 0));
    // three brass rules from the middle of the floor to the cat
    if (s.axes > 0.01) {
      const o = [0, 0, FLOOR], a = [cat[0], 0, FLOOR], b = [cat[0], cat[1], FLOOR], u1 = g.px;
      const rule = (p, q, u, color, n, off) => { if (u < 0.01) return; const f = e.p(p), t = e.p(q), m = [lerp(f[0], t[0], u), lerp(f[1], t[1], u)]; g.line([f, m], { stroke: look.edge, thick: 9, cap: "round" }).line([f, m], { stroke: color, thick: 6, cap: "round" }).line([[f[0], f[1] - 1.4], [m[0], m[1] - 1.4]], { stroke: shade(color, 0.6), thick: 1.4, cap: "round" }); g.label(n, [(f[0] + t[0]) / 2 + off[0] * u1, (f[1] + t[1]) / 2 + off[1] * u1], { size: tall ? 17 : 20, bold: true, color: shade(color, 0.35), alpha: phase(u, 0.7, 1) }); };
      rule(o, a, phase(s.axes, 0, 0.4), look.celadon, `${Math.round(Math.abs(cat[0]) / 10)} across`, [34, 30]); rule(a, b, phase(s.axes, 0.3, 0.7), look.rose, `${Math.round(Math.abs(cat[1]) / 10)} forward`, tall ? [-14, 40] : [-46, 40]); rule(b, cat, phase(s.axes, 0.6, 1), look.brass, `${Math.round((cat[2] - FLOOR) / 10)} up`, [tall ? -36 : -48, 0]);
    }
    // paths the words took
    if (s.trail > 0.01) WORDS.forEach((w, i) => { const n = 26, pts = range(n + 1, (k) => e.p(where(w, (s.learn * k) / n))), lit = i === 0, c = lit ? look.spark : mix(look[COAT[w.kind]], look.ground, 0.2); for (let k = 0; k < n; k++) g.line([pts[k], pts[k + 1]], { stroke: c, thick: 1 + 3.4 * (k / n), alpha: s.trail * 0.62 * (k / n) ** 1.6 * (1 - s.dim * (w.kind === "animal" ? 0.2 : 0.8)), cap: "round" }); });
    if (s.web > 0.01) for (const [m, n, v] of ALIKE) { const i = WORDS.findIndex((w) => w.name === m), j = WORDS.findIndex((w) => w.name === n), a = e.p(spots[i]), b = e.p(spots[j]), u = phase(s.web, 0.45 + 0.2 * hash(i, 8), 0.8 + 0.2 * hash(i, 8)), c = mix(look[COAT[WORDS[i].kind]], look.ink, 0.35); if (u < 0.01) continue; const pts = [a, [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]]; halo(g, pts, c, 1.6, 0.45 * u); g.line(pts, { stroke: c, thick: lerp(0.8, 3.2, (v - 0.75) / 0.2), alpha: 0.7 * clamp(u * 3), cap: "round" }); }
    if (s.near > 0.01) for (const [n, v] of [["dog", 0.92], ["rabbit", 0.85], ["mouse", 0.77]]) { const a = e.p(cat), b = e.p(at(n).end), u = phase(s.near, 0.5, 1); const pts = [a, [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]]; halo(g, pts, look.spark, 2.5 * v, 0.6 * u); g.line(pts, { stroke: look.spark, thick: lerp(0.6, 5, (v - 0.7) / 0.25), alpha: 0.9 * clamp(u * 3), cap: "round" }); }
    // where every ball is, how lit it is, and where its name stands
    const row = tall ? 385 : 142, home = (k) => [-385, k * row - (tall ? 370 : 165)], [from, held] = holder(tail), A = Math.floor(s.names), B = Math.min(NAMES.length - 1, A + 1), turned = smooth(s.names - A);
    const all = WORDS.map((w, i) => {
      const p3 = spots[i], q0 = e.p(p3), k = comb[i], move = k < 0 ? 0 : phase(s.comb, 0.3 + 0.05 * k, 0.76 + 0.05 * k), fall = away[i] * e.cp, q = k < 0 ? [q0[0], q0[1] - fall] : [lerp(q0[0], home(k)[0], move), lerp(q0[1], home(k)[1], move) - Math.sin(Math.PI * move) * 40 - fall];
      const pair = i < 2, focus = i === 0 ? 1 - s.fp : w.kind === "animal" ? Math.max(s.fa, pair ? s.say : 0) : w.kind === "people" ? s.fp : 0, dim = s.dim * (1 - focus), lit = i === 0 ? 1 : 0, hit = s.arr > 0.5 ? phase(held, 0.2, 0.9) * phase(s.arr, 0.6, 1) * (LAND[from] === w.name ? 1 : 0) : 0;
      const r = BALL * (1 + 0.15 * lit + 0.2 * hit + (tall ? 0.7 : 0.1) * move), big = pair ? phase(s.say, 0.3, 0.9) : 0, size = (tall ? 31 : 27) + 6 * big + 4 * hit + move * (tall ? 18 : 3), wd = g.measure(w.name, size, {});
      const side = (c) => (c === "r" ? [r + 8, 0] : c === "l" ? [-r - 8 - wd, 0] : [-wd / 2, (c === "t" ? -1 : 1) * (r + size * 0.6)]), a = side(NAMES[A][i]), b = side(NAMES[B][i]), o = [lerp(lerp(lerp(a[0], b[0], turned), r + 8, big), -r, move), lerp(lerp(lerp(a[1], b[1], turned), 0, big), r + size * 0.62, move)];
      const x = q[0] + o[0], inside = 1 - clamp(Math.max(view[0] - x, x + wd - view[2], view[0] - q[0] + r, q[0] + r - view[2]) / 12); // a name that would be cut off by the page is left out
      return { w, i, p3, q, q0, move, fall, pair, dim, lit, hit, r, big, size, wd, x, y: q[1] + o[1], a: clamp(1 - dim * 1.25) * inside };
    });
    const show = new Map(); for (const i of RANK) { const m = all[i], h = m.size * 0.52; let a = m.a; for (const [j, v] of show) { const n = all[j], hn = n.size * 0.52, ox = Math.min(m.x + m.wd, n.x + n.wd) - Math.max(m.x, n.x), oy = Math.min(m.y + h / 2, n.y + hn / 2) - Math.max(m.y - h / 2, n.y - hn / 2); if (ox > 0 && oy > 0) a *= 1 - v * phase(Math.min(ox / 12, oy / 7), 0, 1); } show.set(i, a); }
    // far ones first
    for (const { i, w, p3, q, q0, move, fall, dim, lit, hit, r } of [...all].sort((a, b) => e.d(a.p3) - e.d(b.p3))) {
      if (q[1] + r < view[1] - 330 && fall > 200) continue;
      const foot = e.p([p3[0], p3[1], FLOOR]), c = mix(lit ? look.spark : look[COAT[w.kind]], look.ground, dim * 0.8);
      g.with({ alpha: 1 - (0.72 + 0.17 * s.hush) * phase(dim, 0.86, 0.93) }, () => {
        if (sink < 1250) g.with({ at: [0, sink - fall] }, () => { g.ellipse([foot[0], foot[1] + fall], 19, 19 * e.sp, { fill: look.shadow, alpha: 0.55 * (1 - clamp(fall / 400)) }).line([foot, q0], { stroke: look.edge, thick: 5.4 }).line([foot, q0], { stroke: mix(look.brass, look.ground, 0.25 + dim * 0.6), thick: 3 }).line([[foot[0] - 0.7, foot[1]], [q0[0] - 0.7, q0[1]]], { stroke: shade(look.brass, 0.4), thick: 0.8, alpha: 0.7 * (1 - dim) }).ellipse(foot, 6, 6 * e.sp, { fill: mix(look.brass, look.ground, 0.1 + dim * 0.6) }); });
        if (lit) g.glow(q, 105, look.spark, 0.5 - 0.5 * s.fp).glow(q, 48, look.spark, 0.5 - 0.5 * s.fp); else if (hit > 0.01) g.glow(q, 110, look.rose, 0.85 * hit).glow(q, 46, look.bone, 0.45 * hit);
        g.circle(q, r, { fill: g.radial(q, r * 1.05, [[0, shade(c, 0.62)], [0.22, shade(c, 0.25)], [0.6, c], [1, shade(c, -0.5 * (1 - lit * 0.7))]], [q[0] - r * 0.36, q[1] - r * 0.42]), stroke: look.edge, width: 1.3 });
      });
    }
    for (const { i, w, q, r, lit, pair, size, wd, x, y } of all) {
      const a = show.get(i); if (a < 0.01) continue;
      g.type(w.name, [x, y], size, { anchor: "start", stroke: look.ground, width: 5, alpha: 0.75 * a }).type(w.name, [x, y], size, { anchor: "start", fill: lit ? look.spark : look.ink, alpha: a });
      // the same words stand around cat and around dog
      if (pair && s.say > 0.01) { const u = phase(s.say, 0.74, 1), slide = (1 - u) * 60; for (const [t, tx, anchor] of [["she fed the", q[0] - r - 10 - slide, "end"], ["by the door", x + wd + 10 + slide, "start"]]) g.type(t, [tx, y], size, { anchor, stroke: look.ground, width: 6, alpha: 0.8 * u }).type(t, [tx, y], size, { anchor, fill: look.ink, alpha: 0.92 * u }); }
    }
    if (s.comb > 0.5) LIST.forEach((n, k) => list(g, look, s, tall, n, k, home));
    // the step from man to woman, a rod that can be carried, and a thread from its tip to the word it finds
    if (s.arr > 0.51) {
      const a = e.p(tail), b = e.p(tip), u = phase(s.arr, 0.5, 1), L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]], end = [a[0] + d[0] * L * u, a[1] + d[1] * L * u], neck = [end[0] - d[0] * 24 * u, end[1] - d[1] * 24 * u], root = [a[0] + d[0] * 15 * u, a[1] + d[1] * 15 * u];
      const goal = all.find((m) => m.hit > 0.01); if (goal) { const gap = Math.hypot(goal.q[0] - end[0], goal.q[1] - end[1]), t = goal.hit * clamp((gap - goal.r) / 12); if (t > 0.01) { const far = [lerp(end[0], goal.q[0], goal.hit), lerp(end[1], goal.q[1], goal.hit)], stop = clamp(1 - goal.r / gap), to = [lerp(end[0], far[0], stop), lerp(end[1], far[1], stop)]; halo(g, [end, to], look.rose, 2.4, 0.7 * t); g.line([end, to], { stroke: look.bone, thick: 2.4, alpha: 0.9 * t, dash: [0.1, 6], cap: "round" }); } }
      halo(g, [root, neck], look.flare, 4, 0.5 * u); g.line([root, neck], { stroke: look.edge, thick: 10 * u, cap: "round" }).line([root, neck], { stroke: look.bone, thick: 7 * u, cap: "round" }).line([[root[0] - 1.6, root[1]], [neck[0] - 1.6, neck[1]]], { stroke: look.flare, thick: 2 * u, cap: "round" });
      g.poly([end, [neck[0] + n[0] * 12 * u, neck[1] + n[1] * 12 * u], [neck[0] - n[0] * 12 * u, neck[1] - n[1] * 12 * u]], { fill: look.bone, stroke: look.edge, width: 1.2 });
    }
  },
  notes: {
    answer: "It watches the company words keep. Every word starts at a random place in a space of many numbers. Words that turn up among the same neighbors are moved closer together. Cat and dog are fed, petted and taken to the vet in similar sentences, so they end up side by side. That place is the word's embedding.",
    meet: [["Searching by meaning", "Look for cheap flights and you may find a page that says low airfares. Many search engines compare places of words, so the letters don't have to match."], ["Songs that go together", "Give every song a place by the playlists it shares with others, and the nearest songs make good suggestions."], ["Old habits of speech", "Places learned from news and books pick up their prejudices. Researchers [have found](https://doi.org/10.1073/pnas.1720347115) jobs such as nurse and engineer pulled toward women or men."], ["An idea from 1957", "The linguist J. R. Firth wrote that you shall know a word by the company it keeps."]],
    number: ["12,288", "How many numbers GPT-3 uses to place a single token. The words on this page have 50."],
    wrong: ["Someone typed in what each word means.", "The places come from reading alone. Nobody labeled cat as an animal. It ended up near the other animals because sentences use them in the same way."],
    about: { name: "Word embedding", wiki: "https://en.wikipedia.org/wiki/Word_embedding" }, see: ["ai/token", "ai/latent-space", "ai/attention"],
  },
};
// the floor of the room: a round slab of smoked glass with a brass rim
function floor(g, look, e) {
  const c = e.p([0, 0, FLOOR]), ry = RIM * e.sp, h = 20 * e.cp, side = [];
  for (let i = 0; i <= 60; i++) side.push([c[0] + RIM * Math.cos((i / 60) * Math.PI), c[1] + ry * Math.sin((i / 60) * Math.PI)]);
  g.poly([...side, ...[...side].reverse().map(([x, y]) => [x, y + h])], { fill: g.linear([c[0] - RIM, 0], [c[0] + RIM, 0], [[0, mix(look.brass, look.ground, 0.55)], [0.28, mix(look.brass, look.ground, 0.1)], [0.5, mix(look.brass, look.ground, 0.5)], [1, mix(look.brass, look.ground, 0.8)]]), stroke: look.edge, width: 1.2 });
  g.ellipse(c, RIM, ry, { fill: g.linear([c[0] - RIM, c[1] - ry], [c[0] + RIM, c[1] + ry], [[0, mix(look.smoke, look.ground, 0.68)], [0.45, mix(look.smoke, look.ground, 0.84)], [0.55, mix(look.smoke, look.ground, 0.78)], [1, mix(look.smoke, look.ground, 0.9)]]), stroke: mix(look.brass, look.ink, 0.2), width: 1.4 });
  for (const k of [0.25, 0.5, 0.75]) g.ellipse(c, RIM * k, ry * k, { stroke: mix(look.smoke, look.ground, 0.45), width: 0.9, alpha: 0.6 });
  for (let a = 0; a < 12; a++) { const q = (a / 12) * TAU, p = (r) => e.p([RIM * r * Math.cos(q), RIM * r * Math.sin(q), FLOOR]); g.line([p(0.955), p(0.985)], { stroke: look.brass, width: 1.3, alpha: 0.8 }); }
}
/** All 50 numbers of one word, as lacquered blocks on a brass rail. In the lower rows a block keeps its color where it leans the same way as the cat's, and the cat's own skyline lies over it. */
function list(g, look, s, tall, n, k, home) {
  const [hx, y] = home(k), W = 15, w = 11.6, X0 = hx + (tall ? 42 : 32), len = phase(s.comb, 0.66 + k * 0.04, 0.88 + k * 0.03), k1 = tall ? 4.4 : 2, own = [mix(look.spark, look.brass, 0.18), look.clay, look.celadon][k], dull = mix(look.smoke, look.ground, 0.62), d = [3, -2.6]; if (len < 0.005) return;
  FIFTY[n].forEach((v, i) => {
    const u = phase(len * 56 - i, 0, 6), x = X0 + i * W, H = Math.sign(v) * Math.max(6, Math.abs(v) * k1) * u, top = Math.min(y, y - H), low = Math.max(y, y - H); if (u < 0.01) return; const c = v * FIFTY.cat[i] > 0 ? own : dull;
    g.poly([[x + w, top], [x + w + d[0], top + d[1]], [x + w + d[0], low + d[1]], [x + w, low]], { fill: shade(c, -0.55), stroke: look.edge, width: 0.7 });
    if (H > 0) g.poly([[x, top], [x + d[0], top + d[1]], [x + w + d[0], top + d[1]], [x + w, top]], { fill: shade(c, 0.45), stroke: look.edge, width: 0.7 });
    g.rect(x, top, w, low - top, { fill: g.linear([x, 0], [x + w, 0], [[0, shade(c, 0.24)], [0.4, c], [1, shade(c, -0.26)]]), stroke: look.edge, width: 0.8 });
  });
  const X1 = X0 + 50 * W * len + 4; g.line([[hx + 13, y], [X1, y]], { stroke: look.edge, thick: 7.4, cap: "round" }).line([[hx + 13, y], [X1, y]], { stroke: look.brass, thick: 4.8, cap: "round" }).line([[hx + 13, y - 1.3], [X1, y - 1.3]], { stroke: shade(look.brass, 0.5), thick: 1.2, cap: "round" });
  const fly = phase(s.comb, 0.84 + k * 0.02, 0.96 + k * 0.02); if (!k || fly < 0.01) return;
  const oy = lerp(home(0)[1], y, fly), sky = FIFTY.cat.flatMap((v, i) => [[X0 + i * W - 0.4, oy - v * k1], [X0 + (i + 1) * W - 0.4, oy - v * k1]]); g.line(sky, { stroke: look.edge, width: tall ? 2.2 : 3.6, alpha: 0.8 * clamp(fly * 5) }).line(sky, { stroke: look.spark, width: tall ? 1 : 1.7, alpha: clamp(fly * 5) });
}
