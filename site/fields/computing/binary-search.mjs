import { clamp, hash, lerp, part as run, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, ramp, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { WORDS } from "./_words.mjs";

// One unit is the thickness of one card, so a row of 1,023 cards is 1,023 units long and every block here holds the number of cards it should.
const N = WORDS.length, RIVER = WORDS.indexOf("river"), LOW = 26, HIGH = 42, X = (i) => i - (N - 1) / 2;
// LOW and HIGH: how far the camera looks down. A phone looks from higher up, so that the rows climb its narrow screen.
/** A card is W wide and H tall. Each step is RUN deep and D high. Phones get bigger cards, so the row still reads across a narrow screen. */
const size = (tall) => (tall ? { W: 270, H: 200, RUN: 282, D: 56 } : { W: 132, H: 94, RUN: 142, D: 36 });
/** Every look on the way to card t: the cards still in play, and the one in the middle. */
const looks = (t) => { const out = []; let lo = 0, hi = N - 1; for (;;) { const m = (lo + hi) >> 1; out.push({ lo, hi, m, after: t > m }); if (m === t) return out; if (t > m) lo = m + 1; else hi = m - 1; } };
const PATH = looks(RIVER), SAID = PATH.map((q) => WORDS[q.m]), OUT = PATH.map((q) => (q.hi - q.lo + 2) / 2);
/** Where a point lands on the page: x along the row, k steps down, y in front of or behind the middle of the step, z above it. */
const spot = (x, k, y, z, yaw, tall, pitch = LOW) => { const { RUN, D } = size(tall), a = rad(yaw), SN = Math.sin(rad(pitch)), CS = Math.cos(rad(pitch)), Y = y - k * RUN, c = Math.cos(a), n = Math.sin(a); return [x * c - Y * n, -((x * n + Y * c) * SN + (z - k * D) * CS)]; };
const SECTIONS = [...new Set(WORDS.map((w) => w[0]))].map((c) => [c, WORDS.findIndex((w) => w[0] === c), WORDS.findLastIndex((w) => w[0] === c)]);
/** A frame of a given size around one card of one step. */
const around = (i, k, yaw, w, h, tall, dx = 0, dy = 0, pitch = LOW) => { const p = spot(X(i), k, 0, size(tall).H / 2, yaw, tall, pitch); return [p[0] - w / 2 + dx, p[1] - h / 2 + dy, w, h]; };

/** The frame on a phone that holds these runs of cards: [first card, last card, step] */
const hold = (yaw, runs, [l, t, r, b] = [16, 16, 16, 16]) => { const { H, RUN, D } = size(1), q = runs.flatMap(([i, j, k]) => [X(i) - 16, X(j) + 16].flatMap((x) => [-RUN / 2, RUN / 2].flatMap((y) => [-D, H].map((z) => spot(x, k, y, z, yaw, 1, HIGH))))), x = q.map((p) => p[0]), y = q.map((p) => p[1]), x0 = Math.min(...x) - l, y0 = Math.min(...y) - t; return [x0, y0, Math.max(...x) + r - x0, Math.max(...y) + b - y0]; };
// ---- The shuffled row. The cards move in threes, each to a place of its own. The middle ones stay, and river lands on the wrong side of maple.
const B = N / 3, TO = (() => { const o = range(B).sort((a, b) => hash(a, 7) - hash(b, 7)), to = []; o.forEach((b, i) => { to[b] = i; }); const swap = (b, i) => { const c = to.indexOf(i); to[c] = to[b]; to[b] = i; }; swap((B - 1) / 2, (B - 1) / 2); swap(Math.floor(RIVER / 3), 88); return to; })(), FIRST = TO.indexOf(0) * 3;
/** Where the three cards of bundle b start when the row is shuffled by m, from 0 to 1 */
const moved = (b, m) => { const d = hash(b, 9) * 0.45; return lerp(b, TO[b], smooth(run(m, d, d + 0.55))) * 3; };

// on a phone the drawing sits midway between the bar and the words
const PHONE = [0.03, 0.07, 0.97, 0.86], LEAN = 60;
// the whole row, seen from its first card
const ROW = { frame: [-545, -355, 1090, 600], tall: hold(LEAN, [[0, N - 1, 0]]), tallRoom: PHONE };

export default {
  ask: "How can ten looks find one card in a thousand?",
  opening: { look: 0, want: RIVER, mess: 0, more: 0, yaw: 0, lean: 0, high: HIGH }, // yaw turns the drawing on a wide screen, lean on a phone
  frame: [-540, -250, 1080, 480], tall: [-532, -560, 1064, 960],
  title: { set: { look: 10, yaw: 38, lean: 17, high: LOW }, frame: [-478, -309, 1620, 1104], tall: [-118, -320, 1270, 2010], room: [0, 0, 1, 1], tallRoom: [0, 0.07, 1, 0.8] },
  beats: [
    { say: `Here are 1,023 cards with one word on each, in order from ${WORDS[0]} to ${WORDS.at(-1)}. The red flag marks the card we want. It says river.`, at: "bl", set: { yaw: 26, lean: LEAN }, ...ROW },
    { say: `Look at the card in the middle. It says ${SAID[0]}.`, at: "bl", set: { look: 0.5 }, frame: around(PATH[0].m, 0, 0, 560, 330, 0, 0, -30), tall: around(PATH[0].m, 0, 0, 600, 860, 1, 0, -60, HIGH), tallRoom: [0, 0.08, 1, 0.88] },
    { say: `If the cards were shuffled, river could be on either side. That look would tell you about ${SAID[0]} and nothing else.`, at: "bl", set: { look: 0.5, mess: 1, yaw: 26, lean: LEAN }, ...ROW },
    { say: `But they are in order. River comes after ${SAID[0]}, so ${SAID[0]} and every card before it are out. One look, and ${OUT[0]} cards are gone.`, at: "bl", set: { look: 1, yaw: 26, lean: LEAN }, frame: [-500, -330, 1120, 640], tall: hold(LEAN, [[0, PATH[0].m, 0], [PATH[1].lo, N - 1, 1]]), tallRoom: PHONE },
    { say: `Now look in the middle of what is left. This one says ${SAID[1]}. River comes before ${SAID[1]}, so ${OUT[1]} more are gone.`, at: "bl", set: { look: 1.5 }, frame: around(PATH[1].m, 1, 0, 680, 420, 0, 0, -40), tall: around(PATH[1].m, 1, 0, 600, 860, 1, -20, -60, HIGH), tallRoom: [0, 0.08, 1, 0.88] },
    { say: "Do it again and again. Each look leaves half of what the last one left, so the steps shrink fast.", at: "l", set: { look: 6 }, frame: [-560, -150, 1120, 800], tall: hold(0, [[190, N - 1, 0], [RIVER, RIVER, 6]]), tallRoom: [0, 0.08, 1, 0.85] },
    { say: "Go round to the other end. Seven cards are left, then three, then one.", at: "bl", set: { look: 9, yaw: -58, lean: -58, high: LOW }, frame: around(RIVER, 7.4, -58, 610, 385, 0, 4, 24), tall: around(RIVER, 8, -58, 690, 1040, 1, -40, -20), tallRoom: [0, 0.08, 1, 0.88] },
    { say: "The tenth look is river.", size: "l", at: "l", set: { look: 10, yaw: -58, lean: -58, high: LOW }, frame: around(RIVER, 9, -58, 330, 300, 0, 64, -22), tall: around(RIVER, 9, -58, 420, 640, 1, 0, -90), tallRoom: PHONE },
    { say: "The order says which half to drop, so every look throws half away. Twice as many cards take one more look. A million take twenty at most.", at: "l", set: { look: 10, more: 1 }, frame: [-1560, -282, 2110, 1300], room: [0.03, 0.09, 0.96, 0.97], tall: hold(0, [[-N - 1, N - 1, -1], [RIVER, RIVER, 9]]), tallRoom: [0.03, 0.09, 0.97, 0.85] },
  ],
  play: { say: "Slide the red card along. No card takes more than ten looks. Find the one that takes only one.", at: "l", set: { look: 10, more: 0, yaw: 0 }, frame: [-560, -196, 1120, 1120], tall: hold(0, [[0, N - 1, 0], [RIVER, RIVER, 9]], [60, 16, 60, 0]), tallRoom: [0.01, 0.085, 0.99, 0.85] },
  handles: [{ key: "want", min: 0, max: N - 1, step: 1, label: "Which card to find", from: 10, at: (s, env) => spot(X(s.want), looks(Math.round(s.want)).length - 1, 0, size(env.tall).H * 1.04 + 12, 0, env.tall, env.tall ? s.high : LOW), value: (s) => { const n = looks(Math.round(s.want)).length; return `${WORDS[Math.round(s.want)]}, found in ${n} ${n > 1 ? "looks" : "look"}`; }, drag: (p) => Math.round(p[0] + (N - 1) / 2) }],
  thumb: 7, strip: [1, 4, 7, 9],
  draw(g, s, env) {
    const { look } = env, yaw = env.tall ? s.lean : s.yaw, dim = size(env.tall), { W, H, RUN, D } = dim, want = clamp(Math.round(s.want), 0, N - 1), path = looks(want), last = path.length - 1, L = Math.min(s.look, last + 1), now = Math.min(Math.floor(L), last), u = L - now;
    const w = space(g, { yaw, pitch: env.tall ? s.high : LOW }), side = Math.abs(w.eye[0]) > 0.02 ? Math.sign(w.eye[0]) : 0, turned = phase(Math.abs(w.eye[0]), 0.2, 0.45), pad = (n) => Math.min(16, 3 + n * 0.12), place = (k) => [-k * RUN, -k * D];
    // the steps. Each slides out from under the one before, so the lower ones are painted first
    const step = (k, lo, hi, left, out = 1, dx = 0) => {
      if (out <= 0) return; const e = pad(hi - lo), [y, z] = place(k), yy = lerp(y + RUN, y, out), x0 = X(lo) - 0.5 - e + dx, x1 = X(hi) + 0.5 + e + dx, order = 50000 + k * 10, n = hi - lo + 1, t = n.toLocaleString("en-US");
      const wall = (x, y0, y1) => [[x[0], y0, 0], [x[1], y1, 0], [x[1], y1, -D], [x[0], y0, -D]].map(([a, b, c]) => { const q = w.p([a, yy + b, z + c]); return [q[0] + 12, q[1] + 20]; }), end = side > 0 ? x1 : x0, h = RUN / 2;
      w.paint([0, 0, 0], () => g.poly([wall([x0, x1], -h, -h), ...(side ? [wall([end, end], -h, h)] : [])], { fill: look.shadow, alpha: 0.2 * phase(out, 0, 0.3) }), { layer: -1 });
      w.box({ at: [(x0 + x1) / 2, yy, z - D], size: [x1 - x0, RUN, D], color: look.plum, depth: order, width: 1.1 });
      // the count goes on the side that the next step leaves open
      const mark = [left ? x0 + 12 : x1 - 12, yy - RUN / 2, z - D / 2]; const wide = x1 - x0 > 100 ? 1 : x1 - x0 > 60 ? 1 - turned : 0; if (wide) w.decal(mark, [1, 0, 0], [0, 0, -1], () => g.type(t, [0, 1], D * 0.7, { fill: shade(look.plum, 0.62), anchor: left ? "left" : "right", alpha: wide }), { nudge: order - 1 - w.depth(mark) });
      // a step too narrow for that wears its count on the end that faces us
      if (turned && wide < 1) w.decal([end, yy, z - D / 2], [0, side, 0], [0, 0, -1], () => g.type(t, [0, 1], D * 0.74, { fill: shade(look.plum, 0.62), alpha: turned }), { nudge: order - 1 - w.depth([end, yy, z - D / 2]) });
    };
    if (s.more > 0.3) { const dx = -2900 * (1 - phase(s.more, 0.3, 1)); step(-1, -N - 1, N - 1, true, 1, dx); pile(w, look, dim, -N - 1, -1, place(-1), { depth: 990, dx }); } // the other half of a row twice as long comes in from the left
    path.forEach((q, k) => { if (k <= now + 1) step(k, q.lo, q.hi, q.after, k ? phase(L, k - 0.5, k - 0.18) : 1); });
    // the cards that are out stay on the step where they were thrown away
    path.slice(0, now).forEach((q, k) => pile(w, look, dim, q.after ? q.lo : q.m, q.after ? q.m : q.hi, place(k), { depth: -k * 1000 - 10 }));
    const q = path[now], found = now === last, up = phase(u, 0.06, 0.27) * (found ? 1 : 1 - phase(u, 0.62, 0.73)), face = phase(u, 0.27, 0.42) * (found ? 1 : 1 - phase(u, 0.53, 0.62)), go = found ? 0 : phase(u, 0.73, 1), base = place(now), next = place(now + 1);
    const to = [lerp(base[0], next[0], phase(go, 0, 0.7)), lerp(base[1], next[1], go ** 2) + 26 * Math.sin(Math.PI * go) * (1 - go)], o = { mess: run(s.mess, 0.5, 1), want, flag: found ? 1 - phase(u, 0, 0.06) : 1, from: [q.lo, q.hi], part: phase(u, 0.06, 0.42) };
    // of the two halves, the one on our side stands in front of the card, and the card in front of the other
    const G = -now * 1000 - 10, moving = { ...o, depth: G - 1010 }, gap = up > 0 ? 1 : 0;
    if (up <= 0 && go <= 0) pile(w, look, dim, q.lo, q.hi, base, { ...o, depth: G }); // one block until a card comes out of it
    else for (const low of [true, false]) { const stays = found || q.after === low, cut = stays ? gap : 1, [a, b] = low ? [q.lo, q.m - cut] : [q.m + cut, q.hi], near = low === side < 0; pile(w, look, dim, a, b, stays || !go ? base : to, !go ? { ...o, depth: G - (near ? 4 : 0) } : stays ? { ...o, depth: near ? G - 1020 : G } : moving); }
    if (up > 0) card(w, look, dim, q.m, [base[0], base[1] + up * (H + 12)], face, { hot: q.m === want, depth: face > 0 ? G - 690 : G - 2, turn: rad(yaw) });
    // while the view swings round behind the steps, the drawing moves over so that the red card stays on the page
    const swing = Math.sin(Math.PI * clamp(-yaw / 58)), late = phase(s.look, 9, 10), by = env.tall ? [lerp(-207, -61, late), -336 * late] : [-190, lerp(-70, -190, late)];
    const red = w.p([X(want), -last * RUN, -last * D + H])[0] + by[0] * swing, wide = env.view[2] - env.view[0], back = env.tall && late > 0 ? Math.min(0, env.view[0] + wide * 0.46 - red) * swing : 0; // a phone has less room beside it
    g.with({ at: [by[0] * swing + back, by[1] * swing] }, () => w.done());
  },
  notes: {
    answer: "By keeping the cards in order and always looking in the middle. The middle card says which side the wanted card is on, so one look throws half of them away. 1,023 cards become 511, then 255, then 127, and after nine looks one card is left for the tenth. This is called binary search.",
    meet: [["A paper dictionary", "Open it near the middle, see that you have gone too far, and turn back. People do a rough version of this without being taught."], ["Finding a bad change", "Programmers test the middle version of a program to find the one that broke it. Git, a tool most of them use, has a command for this called bisect."], ["Guess my number", "With yes or no answers, twenty questions are enough to pick one number out of a million."], ["Databases", "Finding one row among millions takes a few steps, because an index keeps the values in order."]],
    number: ["20", "Looks are always enough to find one card among a million in order. Nineteen halvings turn 1,048,575 cards into one, and the twentieth look reads it."],
    wrong: ["Twice as many cards take twice as long to search.", "They take one more look. That holds only while the cards stay in order. In a shuffled pile you may have to look at every one."],
    about: { name: "Binary search", wiki: "https://en.wikipedia.org/wiki/Binary_search" }, see: ["computing/growth", "computing/merge-sort", "computing/prefix-tree"],
  },
};
/** The color of a card says where it belongs: copper near a, blue near z. */
const hue = (look, i) => (i < 0 ? shade(look.copper, clamp(i / 1024, -1, 0) * 0.4) : i >= N ? shade(look.blue, -clamp((i - N) / 2048) * 0.4) : ramp([look.copper, look.amber, look.cream, mix(look.cream, look.blue, 0.55), look.blue], i / (N - 1)));
/** A run of cards lo to hi standing on edge, seen from the side. */
function pile(w, look, dim, lo, hi, [y, z], { depth, dx = 0, mess = 0, want = NaN, flag = 0, from = [lo, hi], part = 1 }) {
  const { W, H } = dim;
  if (hi < lo) return; const { g } = w, x0 = X(lo) - 0.5, x1 = X(hi) + 0.5, px = g.px, n = Math.max(2, Math.ceil((hi - lo) / 90) + 1);
  const b0 = Math.floor(want / 3), red = want >= 0 ? (mess > 0 ? moved(b0, mess) + want - b0 * 3 : want) : NaN, here = red >= lo - 0.5 && red <= hi + 0.5; // where the wanted card stands now
  const paint = (k) => g.linear([x0, 0], [x1, 0], range(n, (i) => [i / (n - 1), shade(hue(look, lerp(lo, hi, i / (n - 1))), k)])), lv = Math.log2(3.2 * px), big = 2 ** Math.max(0, Math.ceil(lv)), half = lv <= 0 ? 0 : Math.ceil(lv) - lv;
  const lay = (at, v, len, k, sub, extra) => w.decal(at, [1, 0, 0], v, () => {
    const box = [[x0, 0], [x1, 0], [x1, len], [x0, len]], cut = (m, off) => { const out = []; for (let i = Math.ceil((lo - off) / m) * m + off; i <= hi; i += m) if (i > lo) out.push([[X(i) - 0.5, 0], [X(i) - 0.5, len]]); return out; };
    g.poly(box, { fill: paint(k) });
    if (mess > 0) for (let b = 0; b < B; b++) { const i = moved(b, mess), p = Math.max(lo, i), q = Math.min(hi + 1, i + 3.2); if (q > p) g.rect(X(p) - 0.5, 0, q - p, len, { fill: shade(hue(look, b * 3 + 1), k) }); }
    const fine = run(px, 0.5, 0.35); if (fine > 0) for (let i = lo; i <= hi; i++) g.rect(X(i) - 0.5, 0, 1, len, { fill: look.edge, alpha: hash(i, 3) * 0.1 * fine });
    extra?.(box);
    g.line(cut(big, 0), { stroke: look.edge, width: 0.8, alpha: 0.42, cap: "butt" }); if (half) g.line(cut(big, big / 2), { stroke: look.edge, width: 0.8, alpha: 0.42 * half, cap: "butt" });
    if (here) { const t = Math.max(1, 3 * px); g.rect(X(red) - t / 2, 0, t, len, { fill: look.signal }); }
    g.poly(box, { stroke: look.edge, width: 1.1 });
  }, { nudge: depth - sub - w.depth(at) });
  lay([dx, y - W / 2, z + H], [0, 0, -1], H, -0.05, 0.2, (box) => { if (mess > 0) return scramble(g, look, H, lo, hi, mess); g.with({ clip: box }, () => { for (const [c, i, j] of SECTIONS) {
    // a section letter sits in the middle of whatever is left of its section
    const span = (p, q) => [Math.max(i, p), Math.min(j, q)], A = span(...from), B = span(lo, hi), aw = A[1] - A[0], bw = B[1] - B[0], am = (X(A[0]) + X(A[1])) / 2, bm = (X(B[0]) + X(B[1])) / 2, had = aw > 12 && am > x0 && am < x1;
    if (bw > 12) g.type(c, [had ? lerp(am, bm, part) : bm, H * 0.54], Math.min(H * 0.62, (had ? lerp(aw, bw, part) : bw) * 1.1), { fill: look.ink, alpha: 0.85 * (had ? 1 : part) }); else if (had && part < 1) g.type(c, [am, H * 0.54], Math.min(H * 0.62, aw * 1.1), { fill: look.ink, alpha: 0.85 * (1 - part) });
  } }); });
  lay([dx, y - W / 2, z + H], [0, 1, 0], W, 0.3, 0.1);
  const side = w.eye[0] > 0.02 ? 1 : w.eye[0] < -0.02 ? -1 : 0, end = side > 0 ? hi : lo; if (side) face(w, look, dim, end, [(side > 0 ? x1 : x0) + dx, y, z], [0, side, 0], depth - 0.3, end === want, mess > 0 && end === 0 ? { i: FIRST, k: smooth(run(mess, 0.3, 0.8)) } : null); // the end card of the run shows its face when the view turns
  if (flag && here) w.paint([0, 0, 0], () => { const p = w.p([X(red), y - W / 2, z + H]), k = Math.min(1, 26 * px) * flag, T = 34 * k; g.line([p, [p[0], p[1] - T]], { stroke: look.edge, width: 1.6 }).poly([[p[0], p[1] - T], [p[0] + 26 * k, p[1] - T + 8 * k], [p[0], p[1] - T + 16 * k]], { fill: look.signal, stroke: look.edge, width: 1.1 }); }, { nudge: depth - 0.5 });
}
/** The letters on the side of the row while it is shuffled. They are printed across the edges of the cards, so each three cards take their slice of a letter along. */
function scramble(g, look, H, lo, hi, mess) {
  const mid = (N - 1) / 2; for (const [p, q] of [[0, mid - 1], [mid + 1, N - 1]]) for (const [c, i, j] of SECTIONS) {
    const s = Math.max(i, p), e = Math.min(j, q), wide = e - s; if (wide <= 12) continue;
    const at = (X(s) + X(e)) / 2, big = Math.min(H * 0.62, wide * 1.1), half = g.measure(c, big) / 2 + 2, m = (s + e) / 2;
    for (let b = Math.floor((m - half) / 3); b <= Math.floor((m + half) / 3); b++) { const to = moved(b, mess); if (to < lo - 3 || to > hi) continue; const a = Math.max(lo, to), z = Math.min(hi + 1, to + 3.05); if (z > a) g.with({ clip: [[X(a) - 0.5, 0], [X(z) - 0.5, 0], [X(z) - 0.5, H], [X(a) - 0.5, H]] }, () => g.type(c, [at + to - b * 3, H * 0.54], big, { fill: look.ink, alpha: 0.85 })); }
  }
}
/** The front of one card, with its word, the hole for the drawer's rod and a ruled line. next: another card that is sliding in over it from behind, { i, k: 0 to 1 } */
function face(w, look, { W, H }, i, [x, y, z], dir, depth, hot = false, next = null) {
  const { g } = w, at = [x, y, z], box = [[-W / 2, -H], [W / 2, -H], [W / 2, 0], [-W / 2, 0]];
  const print = (i, hot) => { const t = WORDS[i] ?? "", base = hot ? look.signal : mix(look.cream, hue(look, i), 0.08);
    g.poly(box, { fill: base, stroke: look.edge, width: 1.1 });
    g.line([[-W / 2 + 7, -H * 0.24], [W / 2 - 7, -H * 0.24]], { stroke: hot ? shade(base, 0.4) : look.copper, width: 1 });
    g.circle([0, -H * 0.12], H * 0.045, { fill: shade(base, -0.45), stroke: look.edge, width: 0.8 }).type(t, [0, -H * 0.56], Math.min(H * 0.48, (W * 1.8) / Math.max(4, t.length)), { fill: hot ? look.cream : look.ink });
  };
  w.decal(at, dir, [0, 0, -1], () => { print(i, hot); if (next?.k > 0) g.with({ clip: box }, () => g.with({ at: [(next.k - 1) * W * dir[1] * -1, 0] }, () => print(next.i))); }, { nudge: depth - w.depth(at) });
}
/** One card lifted out of the row and turned toward us. It starts with the face we can already see from this end of the row. */
function card(w, look, dim, i, [y, z], up, { hot, depth, turn }) {
  const { W, H } = dim, a = rad(90 * (1 - up)) * (turn > 0 ? -1 : 1) - turn * up, dir = [Math.cos(a), Math.sin(a), 0];
  w.paint([0, 0, 0], () => w.g.poly([[-1, 0], [1, 0], [1, H], [-1, H]].map(([k, h]) => { const p = w.p([X(i) + dir[0] * k * W * 0.5, y + dir[1] * k * W * 0.5, z + h]); return [p[0] + 5, p[1] + 9]; }), { fill: look.shadow, alpha: 0.3 * up }), { nudge: depth + 1 });
  face(w, look, dim, i, [X(i), y, z], dir, depth, hot);
}
