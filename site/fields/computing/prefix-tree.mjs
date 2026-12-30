import { clamp, dist, lerp, part, phase, polar, rad, range, smooth, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { bit, tile } from "./parts.mjs";
import { BIG, BUDS, CE, EIGHT, GOAL, NEAR, RAILS, ROWS, SMALL, TILES, bend, girth, left } from "./_prefix-tree.mjs";

const REACH = Math.max(...[...BIG.values()].map((n) => Math.hypot(...n.at))), T = 112, NODES = [...SMALL.values()].filter((n) => n.k), LETTERS = EIGHT.join("").length, STORY = EIGHT.indexOf(GOAL);
const all = { join: 5, marks: 1 }, solid = { ...all, yaw: -20 }, FOUR = NEAR.length === 4 ? "four" : NEAR.length;
const WHOLE = { at: "tl", frame: [-235, -360, 1510, 960], tall: [-165, -715, 825, 1555], room: [0.115, 0.115, 0.955, 0.98], tallRoom: [0.05, 0.265, 0.95, 0.975] };
export default {
  ask: "How does a phone know your word before you finish it?",
  opening: { join: 0, marks: 0, walk: 0, word: STORY, dim: 0, offer: 0, wide: 0, aside: 0, yaw: 0 }, // aside moves the drawing out from under the title
  frame: [-70, -485, 540, 1050], tall: [-70, -560, 540, 1170],
  title: { set: { ...all, walk: 4, wide: 1, aside: 1 }, frame: [-14400, -9000, 28800, 18000], tall: [-9000, -19500, 18000, 39000], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: `Here are eight words a phone knows. Spelled out one by one, they take ${LETTERS} letters.`, at: "r", room: [0.034, 0.12, 0.64, 0.965], tallRoom: [0.05, 0.085, 0.95, 0.8], set: { yaw: -32 } },
    { say: "All eight begin with s and t. Keep one s and one t, and let the words share them.", at: "r", room: [0.034, 0.12, 0.578, 0.965], tallRoom: [0.05, 0.085, 0.95, 0.8], set: { join: 2, yaw: -26 }, frame: [-235, -480, 1110, 1080], tall: [-160, -590, 720, 1250] },
    { say: `Do the same wherever the letters still agree. ${LETTERS} letters are now ${NODES.length}, and the rows have become the branches of a prefix tree.`, set: { join: 5, yaw: -20 }, ...WHOLE },
    { say: "One word can end inside another. A gold mark says star is a whole word, though stare and start go on.", at: "r", room: [-0.052, 0, 0.588, 1], set: solid, frame: [690, -415, 620, 600], tall: [175, -735, 560, 1075], tallRoom: [0.05, 0.065, 0.95, 0.825] },
    { say: "Now type s, t, o. Each letter takes one step along the copper, onto the branch that carries it.", set: { ...solid, walk: 3 }, ...WHOLE },
    { say: "Every word that starts with sto hangs past this point, and no others do. After three letters the phone has a list to offer.", at: "l", set: { ...solid, walk: 3, dim: 1, offer: 1 }, frame: [320, -210, 1220, 740], tall: [158, -738, 846, 1586], tallRoom: [0.05, 0.075, 0.95, 0.785] },
    { say: "This is the same kind of tree with 1,023 words in it. Every gold dot is the end of a word.", at: "r", set: { ...all, wide: 1 }, frame: [-7700, -9000, 19400, 18000], tall: [-6700, -12900, 13400, 25800], tallRoom: [0.05, 0.06, 0.95, 0.85] },
    { say: "Each letter shuts every branch but one.", size: "l", at: "bl", set: { ...all, walk: 2, dim: 1, wide: 1 }, frame: [-3600, -4300, 17500, 8900], room: [0, 0.04, 1, 0.84], tall: [-700, -9000, 12400, 17600] },
    { say: `After s and t, ${left("st")} words are left. After o and r, only ${FOUR}. The phone can show all ${FOUR}, and if it knows your word, yours is one of them.`, at: "bl", set: { ...all, walk: 4, dim: 1, wide: 1 }, frame: [3900, -1180, 6700, 2900], tall: [5950, -3200, 4000, 6000] },
  ],
  play: { say: "One of these words has two longer words growing out of it. Pull the red end there.", set: { ...solid, walk: 3, dim: 1, offer: 1, wide: 0 }, ...WHOLE, frame: [-235, -360, 1790, 960], low: { frame: [-235, -360, 1790, 1240] }, room: [0.05, 0.1, 0.95, 0.97], tall: [-165, -715, 1050, 1555], tallRoom: [0.05, 0.225, 0.95, 0.965] },
  handles: [{ keys: ["walk", "word"], ranges: [[0, 5], [0, 7]], label: ["Letters typed", "Which word"], from: 10, value: said, at: grip, drag: nearest }],
  thumb: 0, strip: [1, 3, 6, 8],
  draw(g, s, env) {
    const { at, k } = placed(s, env), view = env.view.map((v, i) => (v - at[i % 2]) / k);
    g.with({ at, scale: k }, () => scene(g, s, env, view)); if (!env.tall && !env.thumb) sink(g, env);
  },
  notes: {
    answer: "It can keep its words in a prefix tree, also called a trie, where words that start the same way share the same path. Each letter you type is one step along a branch. Every word that can still follow hangs past the point you have reached, and the phone offers the likeliest of those first.",
    meet: [["Search boxes", "Lists of suggestions that change with every key are often read from a prefix tree, or a close relative of it."], ["Old phone menus", "Press 2, then 1, then 3. Each key shuts every branch but one, the way a letter does here."], ["Internet addresses", "Routers match the front part of an address against a tree of known starts, and send the packet toward the longest one that fits."], ["Word games", "A program that hunts for words on a letter board drops a path the moment no word starts that way."]],
    number: [(BIG.size - 1).toLocaleString("en-US"), `Letters in the large tree, which holds 1,023 words. Spelled out one by one, the same words take ${[...BIG.values()].reduce((a, n) => a + (n.end ? n.k : 0), 0).toLocaleString("en-US")}.`],
    wrong: ["More words make each word slower to find.", "The number of steps is the number of letters. Adding words adds branches somewhere else, and a search never walks down those."],
    about: { name: "Trie", wiki: "https://en.wikipedia.org/wiki/Trie" }, see: ["computing/hash-table", "computing/binary-search", "internet/packets"],
  },
};
/** What the red path says, for somebody who can't see it. */
function said(s) { const key = EIGHT[clamp(Math.round(s.word), 0, 7)].slice(0, Math.floor(s.walk + 0.02)), rest = EIGHT.filter((w) => w.startsWith(key)); return key ? `${key} typed, ${rest.length === 1 ? "one word" : rest.length + " words"} left: ${rest.join(", ")}` : "Nothing typed, and all eight words are left"; }
function scene(g, s, env, view) {
  const { look } = env, L = layout(s, env.tall), word = EIGHT[clamp(Math.round(s.word), 0, 7)], w = space(g, { yaw: s.yaw, pitch: 18 }), typed = word.slice(0, Math.floor(s.walk + 0.02));
  const bloom = opened(s, env, view);
  if (bloom < Infinity) { if (bloom > 24) { big(g, look, s, view, 1); iris(g, env, view, bloom * env.px); } } else if (s.wide > 0.55) big(g, look, s, view, phase(s.wide, 0.55, 0.9));
  // how much a letter has been shut out by the letters typed so far
  const shut = (key) => { let d = 0; for (let j = 1; j <= word.length; j++) if (!key.startsWith(word.slice(0, j)) && !word.startsWith(key)) d = Math.max(d, phase(s.walk, j - 0.35, j)); return d * s.dim; };
  // the phone slides in from the left, holding the wires that plug into the first letters
  const slip = s.join > 0 && s.join < 0.8 ? (1 - phase(s.join, 0, 0.8)) * (L.root.p[0] + L.root.size - view[0] / Math.cos(rad(s.yaw))) : 0;
  const seen = new Set(), rails = [], show = 1 - phase(s.wide, 0.7, 0.95);
  const at3 = ([x, y]) => [x, 0, -y / CE], put = (pts, d, fn) => w.paint([0, 0, 0], () => fn(pts.map((p) => w.p(at3(p)))), { nudge: d });
  EIGHT.forEach((each, i) => { for (let k = 1; k <= each.length; k++) {
    const key = each.slice(0, k), P = L.at(i, k), id = P.done ? key : i + key; if (seen.has(id)) continue; seen.add(id);
    const on = word.startsWith(key), red = on ? phase(s.walk, k - 0.3, k) : 0, out = shut(key), a = (on ? (k === word.length ? Math.max(show, phase(s.walk, k - 0.8, k - 0.3)) : 1) : show) * (1 - 0.72 * out);
    // a rail stops behind the next tile, or at the rim of the gold mark if the last tile is not there yet
    const up = k > 1 ? L.at(i, k - 1) : L.root, half = P.size / 2, mark = on && k === word.length ? (1 - a) * phase(s.walk, 3.6, 4) * s.wide : 0, tuck = lerp(half * (1 - 0.7 * s.wide), 73, mark), Q = [up.p[0] + up.dir[0] * up.size * (k > 1 ? 0.5 : 0.2), up.p[1] + up.dir[1] * up.size * (k > 1 ? 0.5 : 0.2)], E = [P.p[0] - P.dir[0] * tuck, P.p[1] - P.dir[1] * tuck];
    if (k > 1 ? E[0] - Q[0] > 3 : s.join > 0) rails.push({ line: k > 1 || !slip ? bend(Q, up.dir, E, P.dir, 28) : bend(Q, up.dir, E, P.dir, 28).map(([x, y]) => [x - slip, y]), thick: lerp(14, girth(BIG.get(key).words), s.wide), a: on ? 1 : show, out, fill: on ? part(s.walk, k - 0.85, k - 0.15) : 0 });
    const face = { text: P.ch, type: T * 0.78, color: mix(look.cream, look.signal, red), ink: mix(look.ink, look.cream, red), alpha: a };
    if (s.wide) put([P.p], -50, ([q]) => g.with({ at: q, scale: P.size / T }, () => tile(space(g, { yaw: s.yaw, pitch: 18 }), look, face).done())); else tile(w, look, { at: at3(P.p), ...face });
    if (s.marks > 0 && SMALL.get(key).end && s.wide < 0.9) { const m = at3([P.p[0] + half * 0.86, P.p[1] - half * 0.8]); bit(w, look, { at: [m[0], -14, m[2]], r: 21 * (0.6 + 0.4 * s.marks), mark: 0, notch: false, alpha: s.marks * a * show, depth: w.depth(m) - 60 }); }
    if (s.offer > 0 && SMALL.get(key).end) { const near = s.offer * (1 - phase(shut(key), 0, 0.6)) * (key.startsWith(typed) ? 1 : 0), tip = !SMALL.get(key).kids.length; put([[P.p[0] + (tip ? half + 44 : 0), P.p[1] + (tip ? 4 : -half - 40)]], -500, ([q]) => g.type(key, q, tip ? 84 : 58, { anchor: tip ? "left" : "center", italic: true, alpha: near, fill: look.ink })); }
  } });
  rails.sort((a, b) => a.fill - b.fill).forEach((r, i) => {
    const copper = mix(look.copper, shade(look.ground, -0.14), r.out), edge = mix(look.edge, shade(look.ground, -0.3), r.out);
    if (s.wide < 0.6) put(r.line, 900, (q) => g.line(q.map(([x, y]) => [x + 7, y + 13]), { stroke: look.shadow, thick: r.thick * 1.1, alpha: 0.17 * r.a * (1 - r.out), cap: "butt" }));
    put(r.line, 700 - i, (q) => g.with({ alpha: r.a }, () => g.cord(q, r.thick, copper, { edge: mix(edge, shade(copper, -0.5), s.wide), light: 0.45 * (1 - s.wide) })));
    if (r.fill > 0) put(r.line, 500 - i, (q) => g.cord(upto(q, r.fill), Math.max(r.thick * 1.25, 5 * g.px), look.signal, { light: 0.4 }));
  });
  // the phone every word starts from, with what has been typed so far
  if (s.join > 0) {
    const z = L.root.size * 1.3, [x, , c] = at3([L.root.p[0] - slip, L.root.p[1]]), d = w.depth([x, 0, c]) - 5, W = z * 0.62, H = z * 1.2, u = z * 0.06;
    w.extrude({ shape: [[W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2], [-W / 2, -H / 2]].flatMap(([a, b], n) => range(7, (m) => polar(u * 1.5, rad((n - 1) * 90 + m * 15), [a - Math.sign(a) * u * 1.5, b - Math.sign(b) * u * 1.5]))), h: z * 0.16, at: [x, z * 0.08, c], turn: [["x", 90]], color: look.plum, smooth: true, depth: d });
    w.decal([x, -z * 0.08, c], [1, 0, 0], [0, 0, -1], () => {
      g.rect(-W / 2 + u, -H / 2 + u, W - 2 * u, H - 2 * u, { fill: look.cream, stroke: shade(look.plum, -0.5), width: 0.9, r: u * 0.8 });
      if (typed) g.type(typed, [-W / 2 + u * 2, -H * 0.18], z * 0.17, { anchor: "left", fill: look.ink });
      const e = -W / 2 + u * 2.3 + (typed ? g.measure(typed, z * 0.17) : 0); g.line([[e, -H * 0.26], [e, -H * 0.1]], { stroke: look.signal, thick: z * 0.018, cap: "butt" });
      for (const k of [0, 1, 2]) g.line([[-W / 2 + u * 2, H * (0.12 + k * 0.1)], [W / 2 - u * 2, H * (0.12 + k * 0.1)]], { stroke: shade(look.cream, -0.2), thick: z * 0.05, cap: "butt" });
    }, { nudge: d - 1 - w.depth([x, -z * 0.08, c]) });
  }
  w.done();
}
/** On a wide screen the words of screens 7, 8 and 9 stand where the large tree passes. The paper closes over it a little before they arrive and opens after they have gone, so that no branch shows through them. A phone has a strip of its own for the words. */
function sink(g, { look, pos, view: [x, y, x1, y1], w, px }) {
  const clear = `${look.ground}00`, em = clamp(0.016 * w, 17, 25), near = (i) => 1 - smooth(part(Math.abs(pos - i), 0.5, 0.64)), top = y1 - (0.034 * w + 9.2 * em) * px, side = x + 0.625 * w * px;
  const cover = (from, to, solid, box, alpha) => { if (alpha > 0) g.rect(...box, { fill: g.linear(from, to, [[0, clear], [solid, look.ground], [1, look.ground]]), alpha }); };
  cover([x, top], [x, y1], 0.62, [x, top, x1 - x, y1 - top], 0.95 * Math.max(near(8), near(9)));
  if (pos < 7) cover([side, y], [side + 40 * px, y], 0.99, [side, y, x1 - side, y1 - y], phase(pos, 6.5, 6.56) * (1 - phase(pos, 6.7, 6.8)));
}
/** How far the large tree is open, in screen pixels from the phone outward. It folds back into the phone as the title leaves, and unfolds again on the way to screen 7, never past the edge of the words that are arriving. */
function opened(s, { tall, w, h, px }, [x, y]) {
  if (s.wide === 0 || s.wide === 1 || (early(s) && !s.aside)) return Infinity;
  if (s.aside) return (REACH * (tall ? Math.min(w / 18000, h / 39000) : Math.min(w / 28800, h / 18000)) + 40) * (1 - part(1 - s.wide, 0, 0.34)) ** 2;
  return (tall ? h - 38 - 0.185 * w + y / px : 0.65 * w + x / px) * phase(s.wide, 0.48, 0.74) + 60 * phase(s.wide, 0.95, 1);
}
function iris(g, { look, px }, [x, y, x1, y1], r) { g.rect(x, y, x1 - x, y1 - y, { fill: g.radial([0, 0], r, [[Math.max(0, 1 - (40 * px) / r), `${look.ground}00`], [1, look.ground]]) }); }
/** How far the letters have gone to their places in the large tree. On the way out of the title and into the last screen they are home again early, before the new words arrive. */
const early = (s) => s.aside > 0 || s.dim + s.wide > 1.001, spread = (s) => (s.aside ? phase(s.wide, 0.34, 0.68) : early(s) ? phase(s.wide, 0.25, 0.6) : phase(s.wide, 0, 0.5));
/** Where the whole drawing is moved, in page units: out from under the title, over the words that leave screen 6, and along with the camera as it comes back to the small tree for the last screen. On a wide screen it also waits for the old words to go before it slides across, and is there before the new ones come. */
const SLIDE = [0, 0, -259, 520, -520, 145]; // how far the camera slides on the way from each screen to the next
function moved(s, { tall, thumb, w, h, px, pos }) {
  if (s.aside) return thumb ? [0, 0] : tall ? [0, -s.aside * 0.17 * h * px] : [phase(s.aside, 0.3, 1) * 0.2215 * w * px, -s.aside * 0.087 * h * px];
  if (!tall && !s.wide) { const i = Math.floor(pos), f = pos - i; return [(SLIDE[i] ?? 0) * (phase(f, 0.16, 0.84) - phase(f, 0.36, 0.64)), 0]; }
  if (!tall && !early(s) && s.wide < 1) return [0, -100 * phase(s.wide, 0, 0.09) * (1 - phase(s.wide, 0.3, 0.5)) * px];
  const u = early(s) ? (1 - spread(s)) * s.wide : 0; return tall ? [7590 * u, 880 * u] : [6590 * u, 415 * u];
}
/** On a phone that lies on its side the small tree draws in toward the bottom, to leave the words above it free. */
function placed(s, env) {
  const at = moved(s, env), { tall, thumb, h, pos = 0, view: [x, y, x1, y1] } = env, near = Math.max(...[3, 5, 10].map((i) => 1 - phase(Math.abs(pos - i), 0.45, 0.95))), k = tall || thumb || !(h < 480) ? 1 : 1 - 0.22 * near;
  return { k, at: [lerp(x, x1, 0.64) * (1 - k) + at[0] * k, lerp(y, y1, 0.975) * (1 - k) + at[1] * k] };
}
/** Where each letter of each word stands, for the current numbers. Page units. */
function layout(s, tall) {
  const DX = tall ? 158 : 320, DZ = (tall ? 245 : 137) * CE, ROW = (tall ? 140 : 126) * CE, gaps = range(5, (k) => lerp(118, DX, k ? phase(s.join, k - 1, k - 0.12) : 1)), xs = []; gaps.forEach((v, k) => xs.push(k ? xs[k - 1] + v : 0));
  const far = (key, near, size) => { const b = BIG.get(key), u = spread(s); return { p: [lerp(near[0], b.at[0], u), lerp(near[1], b.at[1], u)], dir: [lerp(1, b.dir[0], u), lerp(0, b.dir[1], u)], size: size * ((b.k && b.mine ? lerp(b.size, 640 - 45 * b.k, phase(s.walk, b.k - 1, b.k)) : b.size) / size) ** u, ch: b.ch }; };
  const z = (n) => (n.row - (ROWS - 1) / 2) * DZ, root = far("", [-(tall ? 118 : 190), z(SMALL.get("s"))], T); if (s.wide) root.dir = [1, 0];
  return { root, at(i, k) { const key = EIGHT[i].slice(0, k), m = phase(s.join, k - 1, k - 0.12); return { ...far(key, [xs[k - 1], lerp((i - 3.5) * ROW, z(SMALL.get(key)), m)], T), done: m >= 1 }; } };
}
/** The end of the red path. */
function tip(s, tall) {
  const L = layout(s, tall), i = clamp(Math.round(s.word), 0, 7), n = EIGHT[i].length, k = clamp(s.walk, 0, n), a = Math.floor(Math.min(k, n - 0.001)), A = a ? L.at(i, a) : L.root, B = L.at(i, a + 1);
  return upto(bend(A.p, A.dir, B.p, B.dir, 24), Math.max(0.001, k - a)).at(-1);
}
/** Where to hold it: the end of the red path as the turned drawing shows it, on the lower edge of a tile so that the letter stays in view. */
function grip(s, env) {
  const p = tip(s, env.tall), a = rad(s.yaw), near = clamp(1 - Math.abs(s.walk - Math.round(s.walk)) * 3), { at, k } = placed(s, env);
  return [at[0] + k * p[0] * Math.cos(a), at[1] + k * (p[1] - p[0] * Math.sin(a) * Math.sin(rad(18))) + (Math.round(s.walk) ? Math.max(T * 0.5 * k, 30 * env.px) * near : 0)];
}
/** The place in the tree nearest to the pointer. A shared branch keeps the word that was already chosen. */
function nearest(p, s, env) {
  const now = clamp(Math.round(s.word), 0, 7); let best = { walk: s.walk, word: now }, d = Infinity;
  for (const i of [now, ...range(8)]) for (let k = 0; k <= EIGHT[i].length * 20; k++) { const walk = k / 20, e = dist(grip({ ...s, walk, word: i }, env), p); if (e < d - 0.5) { d = e; best = { walk, word: i }; } }
  return best;
}
/** The tree of 1,023 words, drawn flat and in bundles. It fades by turning the color of the paper, so crossings stay clean. */
function big(g, look, s, view, a) {
  if (a <= 0.01) return;
  const px = g.px, near = phase(s.walk, 3.6, 4) * s.dim, dim = range(6, (j) => phase(s.walk, j + 0.6, j + 1) * s.dim), inView = (n) => n.at[0] > view[0] - n.size && n.at[0] < view[2] + n.size && n.at[1] > view[1] - n.size && n.at[1] < view[3] + n.size;
  const gone = shade(look.ground, -0.12), fade = (c) => mix(look.ground, c, a), edge = (j) => fade(mix(shade(look.copper, -0.55), shade(look.ground, -0.2), dim[j]));
  const crosses = (l) => { const p = l[0], q = l.at(-1), m = 700; return Math.max(p[0], q[0]) > view[0] - m && Math.min(p[0], q[0]) < view[2] + m && Math.max(p[1], q[1]) > view[1] - m && Math.min(p[1], q[1]) < view[3] + m; };
  const seen = RAILS.map((r) => ({ ...r, lines: r.lines.filter(crosses) })).filter((r) => r.lines.length);
  for (const r of seen) { const rim = 1.4 * phase(r.thick / px, 1.3, 2.6) * (1 - dim[r.group]); if (rim > 0.05) g.line(r.lines, { stroke: edge(r.group), thick: r.thick + rim * px, cap: "butt", join: "bevel" }); }
  for (const r of seen) g.line(r.lines, { stroke: fade(mix(look.copper, gone, dim[r.group])), thick: Math.max(r.thick, px * 0.7), cap: "butt", join: "bevel" });
  BUDS.forEach((rings, j) => { const own = j > 3 && near ? [] : rings.filter(([q]) => q[0] > view[0] - 150 && q[0] < view[2] + 150 && q[1] > view[1] - 150 && q[1] < view[3] + 150); if (own.length) g.poly(own, { fill: fade(mix(look.amber, gone, dim[j])), stroke: edge(j), width: 0.7, join: "bevel", alpha: 1 - dim[j] * Math.max(near, clamp((12 - px) / 4)) }); });
  for (const n of TILES) { const z = n.size; if (z / px < 5 || !inView(n) || (n.end && z / px < 9) || (near && n.group > 3)) continue; const k = dim[n.group], c = mix(look.cream, look.ground, k * 0.72); g.rect(n.at[0] - z / 2, n.at[1] - z / 2, z, z, { fill: fade(c), stroke: fade(mix(look.edge, shade(look.ground, -0.3), k)), width: 0.9, r: z * 0.12 }); if (z / px > 8) g.type(n.ch, [n.at[0], n.at[1] + z * 0.04], z * 0.86, { fill: fade(mix(look.ink, shade(look.ground, -0.45), k)) }); }
  if (near) g.with({ alpha: a }, () => { for (const n of NEAR) g.circle(n.at, 74, { fill: look.amber, stroke: look.edge, width: 1 }).circle(n.at, 52, { stroke: shade(look.amber, -0.35), width: 1 }).type(n.key, [n.at[0] + 170, n.at[1] + 10], 250, { anchor: "left", italic: true, alpha: near }); });
}
