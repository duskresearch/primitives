// One Chinese mark, first scratched into bone as a picture of a tree, then brushed on a scroll that unrolls to show what else the tree can do.
import { clamp, hash, lerp, phase, range, through, unit, perp, sub, add } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { brush, even, ribbon } from "./parts.mjs";
import { flying } from "./_compound.mjs";

// ---- The four strokes of the tree in a box of 100, each a line of [x, y, half width]. NEW is the brushed mark, OLD the one cut in bone 3,000 years ago: branches up, roots down.
const NEW = {
  trunk: [[43.5, 5, 0.4], [46, 10, 4], [49, 16, 5.6], [49.8, 24, 4.6], [49.8, 40, 4], [49.6, 58, 3.9], [49.8, 76, 4.2], [50.4, 89, 4.9], [50, 95, 3.6], [48.6, 98, 0.4]],
  arms: [[14, 30.5, 0.5], [18, 34.5, 4.4], [25, 35.4, 4], [36, 34.4, 3.2], [50, 33.4, 3.1], [63, 32.4, 3.3], [72, 31.4, 4.3], [79, 32.6, 3.9], [84, 35, 0.5]],
  left: [[48.5, 36, 2], [44, 43, 3.4], [37, 52, 3.9], [28, 62, 4.2], [18, 71, 3.8], [9, 77.5, 2.4], [3, 80, 0.4]],
  right: [[51, 36, 0.8], [55, 44, 2.4], [62, 53, 4], [71, 62, 5.8], [80, 69.5, 7], [89, 74.5, 5.2], [97, 76.5, 0.4]],
};
const OLD = {
  trunk: range(10, (i) => [50 + 0.8 * Math.sin(i * 1.3), lerp(3, 98, i / 9), [0.3, 1.1, 1.4, 1.5, 1.5, 1.5, 1.5, 1.4, 1.1, 0.3][i]]),
  arms: [[21, 9, 0.3], [23, 20, 1.2], [29, 31, 1.4], [39, 40, 1.5], [50, 43.5, 1.6], [61, 40, 1.5], [71, 31, 1.4], [77, 20, 1.2], [79, 9, 0.3]],
  left: [[50, 58, 1.5], [44, 60, 1.5], [36, 65, 1.5], [29, 73, 1.4], [25, 82, 1.3], [22.5, 90, 1], [21.5, 96, 0.3]],
  right: [[50, 58, 1.5], [56, 60, 1.5], [64, 65, 1.5], [71, 73, 1.4], [75, 82, 1.3], [77.5, 90, 1], [78.5, 96, 0.3]],
};
const DOT = [[51, 38, 0.8], [54, 42, 2], [58, 47, 3], [62, 53, 4], [66.5, 59, 4.6], [71, 64.5, 3.4], [73, 69, 0.4]]; // a tree on the left pulls its last stroke in to make room
const WATER = [[[13, 15, 0.4], [18, 19, 2.8], [23, 24.5, 4.4], [27, 30, 3.6], [28, 34, 0.4]], [[4, 41, 0.4], [10, 43.5, 3], [17, 49, 4.8], [23, 55, 3.8], [25.5, 60, 0.4]], [[6, 78, 0.6], [10, 83, 4.4], [15, 85.5, 5.6], [19.5, 79, 3.8], [23.5, 70, 1.7], [25.5, 63, 0.3]]];
const SEVEN = [[23, 13, 0.4], [26, 19, 4.6], [35, 21, 4], [50, 20, 3.5], [64, 17.5, 4], [73, 16.5, 5.2], [74, 24, 4.6], [67, 38, 4], [58, 56, 4.2], [51, 74, 4.8], [47.5, 88, 5.4], [45, 95, 0.6]];

/** One stroke. f turns a point of the box into a point of the page and k is the size of its half width. to: how much of it is written. hair: the marks the hairs of the brush leave, seen up close. */
function stroke(g, pts, f, k, color, { dry = 0, lit = null, edge = null, hair = 0, to = 1 } = {}) {
  const all = through(pts, 7).map(([x, y, w]) => [...f([x, y]), Math.max(0.1, w) * k]), q = to < 1 ? all.slice(0, Math.max(3, Math.ceil(all.length * to))) : all, n = q.length, N = q.map((p, i) => perp(unit(sub(q[Math.min(n - 1, i + 1)].slice(0, 2), q[Math.max(0, i - 1)].slice(0, 2)))));
  const side = (v) => q.map((p, i) => add(p.slice(0, 2), N[i], p[2] * v)), shape = [...side(1), ...side(-1).reverse()];
  if (lit) g.with({ at: [2.6, 3.4] }, () => g.poly(shape, { fill: lit })); g.poly(shape, { fill: color, stroke: edge ?? color, width: edge ? 1.6 : 0.6, join: "round" });
  if (hair > 0) for (let j = 0; j < 9; j++) g.line(side(-0.82 + 0.205 * j + 0.1 * (hash(j, 3) - 0.5)).slice(1 + Math.floor(n * 0.16 * hash(j, 4)), n - 1 - Math.floor(n * 0.2 * hash(j, 6))), { stroke: shade(color, j % 2 ? 0.26 : -0.34), width: 1.3, alpha: hair * (0.22 + 0.34 * hash(j, 7)) });
  if (dry > 0) for (const [v, a, b] of [[-0.55, 0.6, 0.95], [-0.1, 0.72, 0.97], [0.42, 0.66, 0.93]]) { const s = side(v).slice(Math.floor(n * a), Math.floor(n * b)); if (s.length > 2) g.line(s, { stroke: shade(color, 0.42), width: 1.3, alpha: 0.6 * dry }); }
}
const blend = (a, b, u) => a.map((p, i) => p.map((v, j) => lerp(v, b[i][j], u)));
/** The tree. at is the middle of its box, size the height. sx and sy squeeze it, dot shortens the last stroke. */
function tree(g, look, at, size, { old = 0, sx = 1, sy = 1, dot = 0, color = look.night, fat = 1, edge = null, lit = null } = {}) {
  const k = size / 100, f = ([x, y]) => [at[0] + (x - 50) * k * sx, at[1] + (y - 50) * k * sy], o = { dry: old < 0.4 && !edge ? 1 : 0, lit, edge, hair: lit || edge ? 0 : clamp((size / g.px - 430) / 240) };
  const right = dot ? blend(NEW.right, DOT, dot) : NEW.right; for (const [n, p] of [["arms", NEW.arms], ["trunk", NEW.trunk], ["left", NEW.left], ["right", right]]) stroke(g, old ? blend(p, OLD[n], old) : p, f, k * fat, color, { ...o, dry: n === "left" || n === "right" ? o.dry : 0 });
  if (edge) for (const [n, p] of [["arms", NEW.arms], ["trunk", NEW.trunk], ["left", NEW.left], ["right", right]]) stroke(g, p, f, k * fat, color);
}

// ---- The scroll. It runs to the right on a wide screen and down on a phone. Station n is the place of the n-th mark.
const SIZE = 560, GAP = 780, put = (tall, n, x = 0, y = 0) => (tall ? [x, n * GAP + y] : [n * GAP + x, y]);
// rolled: how much of the beginning has been rolled up again, the way a long scroll is read.
function scroll(g, look, tall, end, slide, pull, rolled = 0) {
  const a0 = -430 + slide - pull * 1100, a = a0 + rolled, b = end + slide, H = 470, R = (u0, v0, u1, v1, o) => (tall ? g.rect(v0, u0, v1 - v0, u1 - u0, o) : g.rect(u0, v0, u1 - u0, v1 - v0, o)), silk = mix(look.lining, look.skin, 0.55), L = (u, v) => (tall ? [v, u] : [u, v]);
  R(a - 40 + 14, -H + 20, b + 10, H + 22, { fill: look.shadow, alpha: 0.3 }); R(a - 60, -H, b, H, { fill: silk, stroke: look.edge, width: 1.4 });
  for (let i = Math.max(0, Math.floor((-2600 - a0) / 90), Math.ceil(rolled / 90)); i < (b - a0) / 90; i++) for (const v of [-H + 33, H - 33]) if (a0 + i * 90 + 30 < b - 20) g.circle(L(a0 + i * 90 + 30, v), 9, { stroke: shade(silk, 0.32), width: 1.4 }).circle(L(a0 + i * 90 + 30, v), 2.6, { fill: shade(silk, 0.32) });
  R(a, -H + 66, b, H - 66, { fill: look.bone, stroke: look.edge, width: 1.1 });
  g.with({ clip: [L(a, -H + 66), L(b, -H + 66), L(b, H - 66), L(a, H - 66)] }, () => g.line(range(Math.ceil((b - a0) / 26), (i) => { const u = a0 + i * 26, v = lerp(-H + 80, H - 100, hash(i, 2)), t = hash(i, 4) * 6; return [L(u, v), L(u + 20 * Math.cos(t), v + 20 * Math.sin(t))]; }), { stroke: shade(look.bone, -0.32), width: 1, alpha: 0.4 }));
  const rod = (u, w) => { R(u - w, -H - 46, u + w, H + 46, { fill: shade(look.hollow, 0.06), stroke: look.edge, width: 1.3, r: 6 }); R(u - w - 5, -H - 4, u + w + 5, H + 4, { fill: tall ? g.linear([0, u - w], [0, u + w], [[0, shade(silk, 0.34)], [0.4, silk], [1, shade(silk, -0.4)]]) : g.linear([u - w, 0], [u + w, 0], [[0, shade(silk, 0.34)], [0.4, silk], [1, shade(silk, -0.4)]]), stroke: look.edge, width: 1.3 }); };
  R(b + 16, -H + 14, b + 50, H + 18, { fill: look.shadow, alpha: 0.3 }); rod(b + 4, 25); if (rolled > 0) rod(a - 64, 34);
}
/** An ox's shoulder blade, with the cracks a hot rod left in it. */
const BLADE = through([[-150, 720], [-196, 560], [-214, 330], [-300, 90], [-404, -190], [-430, -430], [-330, -560], [-90, -610], [190, -590], [372, -500], [390, -330], [300, -80], [232, 200], [212, 470], [236, 660], [170, 790], [20, 812], [-100, 790]], 8, true);
function blade(g, look, dy) {
  const c = mix(look.bone, look.breath, 0.13), E = look.edge, at = (p) => [p[0], p[1] + dy], pts = BLADE.map(at); g.poly(pts.map(([x, y]) => [x + 22, y + 32]), { fill: look.shadow, alpha: 0.34 }).poly(pts.map(([x, y]) => [x + 5, y + 9]), { fill: shade(c, -0.42), stroke: E, width: 1.5 });
  g.poly(pts, { fill: g.linear([-420, -500 + dy], [380, 500 + dy], [[0, shade(c, 0.3)], [0.4, c], [1, shade(c, -0.14)]]), stroke: E, width: 1.6 }).with({ clip: pts }, () => {
    g.line(through([[-330, -640], [-316, -330], [-236, -20], [-150, 280], [-120, 820]].map(at), 8), { stroke: shade(c, -0.26), thick: 26, alpha: 0.3 }).line(through([[-318, -640], [-304, -330], [-224, -20], [-138, 280], [-108, 820]].map(at), 8), { stroke: shade(c, 0.6), thick: 7, alpha: 0.7 });
    for (let i = 0; i < 70; i++) g.ellipse(at([lerp(-420, 390, hash(i, 1)), lerp(-600, 800, hash(i, 2))]), 1.6 + 3 * hash(i, 3), 1 + 1.2 * hash(i, 3), { fill: shade(c, -0.4), alpha: 0.4 }, hash(i, 5) * 3);
    for (const [x, y, k, m] of [[262, -430, 1, -1], [-338, -300, 0.9, 1], [150, 420, 1, -1]]) { const o = at([x, y]); g.circle(o, 66 * k, { fill: g.radial(o, 66 * k, [[0, mix(c, look.skin, 0.5)], [1, c]]), alpha: 0.7 }); g.line([[[x - 3, y - 92 * k], [x + 3, y - 40 * k], [x - 2, y], [x + 4, y + 50 * k], [x, y + 98 * k]].map(at), [[x, y - 8], [x + 24 * m * k, y - 20 * k], [x + 44 * m * k, y - 25 * k], [x + 66 * m * k, y - 40 * k]].map(at)], { stroke: shade(look.skin, -0.3), width: 2 }); }
  });
}
// On a phone the ribbon of the wash mark comes out from behind the foot of the tree and keeps clear of the drops.
const DOWN = [[72, 60], [70, 170], [20, 250], [-86, 318], [-146, 400], [-144, 470], [-122, 552], [-54, 620], [40, 640], [320, 640], [450, 640], [700, 640]];
/** What readers say. Ribbons leave the mark and open into flags: list is [[word, note], ...]. */
function voices(g, look, tall, n, list, u, { at = [0, 0], fade = 1, down = null, soon = false } = {}) {
  const m = list.length; if (u <= 0) return; const o = put(tall, n, ...at);
  (tall ? [...list].reverse() : list).forEach(([a, b], i) => {
    const nth = tall ? m - 1 - i : i, go = phase(u, 0.16 * nth, 1 - 0.16 * (m - 1 - nth)), y = m === 1 ? (tall ? 640 : 0) : tall ? 910 - i * 172 : -290 + i * 235, x = m === 1 ? (down ? -150 : -250) : -300 + i * 88; if (go <= 0) return;
    const c = tall ? down ?? [[0, 20], [x * 0.55, 120], [x, Math.min(330, y - 330)], [x + 2, y - 205], [x + 26, y - 96], [x + 96, y - 20], [x + 190, y], [320, y], [450, y], [700, y]] : soon ? [[20, 0], [90, -5], [170, -6], [280, 0], [620, 0], [1200, 0], [1950, 0]] : [[20, y * 0.08], [180, y * 0.3], [360, y * 0.86], [540, y], [900, y], [1300, y], [1950, y]], q = even(through(c, 12), 7), k = Math.max(3, Math.round(q.length * go)), p = q.slice(0, k).map((v) => add(v, o)), full = q.length * 7 - (tall ? 250 : 0), flat = tall ? (m === 1 ? 0.62 : 0.66) : soon ? 0.1 : 0.24, near = tall ? [0.2, 0.06] : soon ? [0.055, 0.03] : [0.13, 0.04];
    ribbon(g, look, p, { w: (j) => { const d = (j * 7) / full; return lerp(7 + 5 * Math.sin(d * 40) ** 2, 74, phase(d, flat - near[0], flat + near[1])) * lerp(phase(k - j, 0, 9), 1, phase(go, 0.93, 1)); }, cast: [8, 12] });
    const s = phase(go, 0.86, 1) * fade, X = tall ? x + (down ? 172 : 186) : soon ? 268 : 500, T = tall ? 78 : 104, w = g.measure(a, T, { italic: true, weight: 600 });
    if (s > 0) g.with({ at: o, alpha: s }, () => { if (a) g.type(a, [X, y + 1], T, { anchor: "start", italic: true, weight: 600, fill: look.ink }); g.type(b, [X + (a ? w + (tall ? 24 : 36) : 0), y + 6], tall ? 47 : 62, { anchor: "start", fill: look.ink }); });
  });
}
// ---- One extra stroke on the tree makes other words. Where it sits decides which. Above the arms its length matters too. At the foot it says root, long or short.
const ARM = 34.5;
function reading(y, l) {
  const mid = Math.min(Math.abs(y - 26.5), Math.abs(y - 60)) / 2.2, len = y < 26.5 ? Math.abs(l - ARM) / 1.4 : 9;
  return [y < 26.5 ? (l > ARM ? ["mò", "tip"] : ["wèi", "not yet"]) : y > 60 ? ["běn", "root"] : ["", "no such mark"], clamp(Math.min(mid, len))];
}

export default {
  ask: "How do you read a mark that does not show its sound?",
  opening: { old: 0, bone: 0, paper: 1, pull: 0, more: 0, drops: 0, bird: 0, brush: 0, voice: 0, end: 0, wash: 0, wet: 0, seven: 0, row: 0, five: 0, hy: 80, hl: 16 },
  frame: [-430, -400, 860, 800], tall: [-400, -430, 800, 960],
  title: { set: { bird: 1, pull: 1 }, frame: [-300, -310, 640, 610], tall: [-310, -350, 640, 700], room: [0.36, 0.05, 1, 0.97], at: "bl", flood: "bone" },
  beats: [
    { say: "Three thousand years ago this was a picture of a tree, scratched into an ox's shoulder bone. The branches reach up and the roots reach down.", at: "r", set: { old: 1, bone: 1, paper: 0 }, frame: [-430, -400, 860, 800], tall: [-370, -400, 740, 840] },
    { say: "About a thousand years later, clerks writing fast with a brush squared the marks off. The two branches became one straight stroke. It still means tree, or wood.", at: "l", room: [0.335, 0.075, 0.985, 0.975], set: { brush: 1, more: 230 }, frame: [-505, -530, 1195, 1060], tall: [-400, -500, 800, 1240] },
    { say: "Nothing in it shows a sound. A reader in Beijing says {zh:mù}, one in Hong Kong says {yue:muk}, one in Tokyo says {ja:ki}. The mark carries the meaning, and each reader says the word.", at: "br", room: [0, 0, 1, 1], set: { voice: 1 }, frame: [-368, -625, 2000, 1250], tall: [-430, -480, 930, 1510] },
    { say: "Marks can be joined to make new ones. Two trees are woods. Three are a forest.", at: "tl", set: { end: 2 }, frame: [-500, -530, 2560, 1060], tall: [-560, -470, 1120, 2570] },
    { say: "Most Chinese marks pair a hint of meaning with a hint of sound. Three drops say water. The tree is only here for its sound, {zh:mù}. Together they make {zh:mù}, to wash.", at: "br", room: [0, 0, 1, 1], flood: "bone", set: { end: 3, wash: 1, wet: 1, drops: 1, more: 965 }, frame: [1890, -340, 1250, 700], tall: [-362, 2080, 716, 1000] },
    { say: "You read this way too.", size: "l", at: "br", room: [0, 0, 1, 1], set: { end: 4, wash: 1, wet: 1, seven: 1 }, frame: [2752, -625, 2000, 1250], tall: [-430, 2940, 930, 1460] },
    { say: "The 7 belongs in this row. Nothing in it spells seven. You learned it whole, and now your memory says the word. Readers of Chinese do that with about three thousand marks.", at: "tl", set: { end: 4, wash: 1, wet: 1, row: 1 }, frame: [520, -540, 3100, 1080], tall: [-560, 1100, 1120, 2510], tallRoom: [0, 0.262, 1, 0.985] },
  ],
  play: { say: "The green stroke marks the foot of the tree and makes root. Move it and stretch it. Two more words hide at the top.", at: "br", room: [0, 0, 1, 1], set: { end: 5, wash: 1, wet: 1, drops: 0, seven: 0, row: 0, five: 1 }, frame: [3532, -625, 2000, 1250], tall: [-400, 3676, 800, 1180] },
  handles: [{ keys: ["hy", "hl"], ranges: [[13, 88], [11, 44]], label: ["How far down the trunk the stroke sits", "How long the stroke is"], value: (s) => { const [a, b] = reading(s.hy, s.hl)[0]; return `The stroke sits ${s.hy < 26.5 ? "above the arms" : s.hy > 60 ? "at the foot" : "in the middle of the trunk"} and is ${s.hl > ARM ? "longer" : "shorter"} than the arms. ${a ? `The mark says ${a}, ${b}` : "There is no such mark"}`; }, from: 8, at: (s, env) => put(env?.tall, 5, (s.hl * SIZE) / 100, ((s.hy - 50) * SIZE) / 100),
    drag: (p, s, env) => { const [cx, cy] = put(env?.tall, 5); return { hy: clamp(50 + ((p[1] - cy) * 100) / SIZE, 13, 88), hl: clamp(((p[0] - cx) * 100) / SIZE, 11, 44) }; } }],
  draw(g, s, env) {
    const { look, tall } = env, wet = shade(mix(look.leaf, look.night, 0.62), 0.16), N = (n, x, y) => put(tall, n, x, y), open = s.end < 2 ? 2 * phase(s.end / 2, 0.4, 1) : s.end, end = open * GAP + (tall ? 440 : 395) + s.pull * 1100 + s.more, slide = -(1 - phase(s.paper, 0, 0.5)) * 2300, leaf = shade(look.leaf, -0.04), rolled = tall ? 1640 * phase(s.row, 0, 0.6) : 0;
    // ---- the first tree twice: brushed on the scroll, and cut in the bone. Each stays on what it was written on, and the branches bend or straighten on the paper.
    if (s.paper > 0) { scroll(g, look, tall, end, slide, s.pull, rolled); if (s.end <= 0) tree(g, look, tall ? [0, slide] : [slide, 0], SIZE, { old: phase(s.old, 0.06, 0.5) }); }
    if (s.bone > 0) { const dy = (1 - phase(s.bone, 0.2, 0.8)) * 2300; blade(g, look, dy); tree(g, look, [0, dy], SIZE, { old: 1, color: shade(look.skin, -0.42), lit: shade(look.bone, 0.6) }); }
    voices(g, look, tall, 0, [["mù", "Beijing"], ["muk", "Hong Kong"], ["ki", "Tokyo"]], s.end > 0 ? phase(s.voice, 0.6, 1) : s.voice); // ribbons are back in the mark before the scroll opens over their place
    if (s.end > 2) voices(g, look, tall, 3, [["mù", "to wash"]], phase(s.drops, 0.62, 1), { at: tall ? [0, 0] : [70, 0], down: DOWN, soon: true });
    if (s.end > 3) voices(g, look, tall, 4, [["seven", "London"], ["sept", "Paris"], ["siete", "Madrid"]], s.end < 4 ? phase(s.seven, 0.7, 1) : phase(s.seven, 0.35, 1), { at: [68, tall ? 30 : 0] });
    const [say, sure] = reading(s.hy, s.hl); if (s.end > 4) voices(g, look, tall, 5, [say], phase(s.five, 0.7, 1), { fade: sure });
    if (s.voice > 0 || s.end > 0) tree(g, look, [0, 0], SIZE); // over the ribbons that come out of it
    // ---- the rest is already written. The scroll only has to open.
    const lim = end - 30, head = Math.max(420, rolled - 430), clip = tall ? [[-700, head], [700, head], [700, lim], [-700, lim]] : [[420, -700], [lim, -700], [lim, 700], [420, 700]];
    const seven = ([x, y]) => add(N(4), [(x - 50) * 6.2, (y - 50) * 6.2]);
    if (s.end > 0) g.with({ clip }, () => {
      const tag = (n, t, a = 1) => a > 0 && g.type(t, N(n, 0, 352), 62, { italic: true, fill: look.ink, alpha: a });
      tree(g, look, N(1, -132, 6), SIZE, { sx: 0.6, dot: 1, fat: 0.88 }); tree(g, look, N(1, 124, 0), SIZE, { sx: 0.72, fat: 0.92 });
      if (s.end > 1) { tree(g, look, N(2, 0, -142), SIZE * 0.52, { sx: 1.16, fat: 1.3 }); tree(g, look, N(2, -142, 132), SIZE * 0.52, { sx: 0.94, dot: 1, fat: 1.26 }); tree(g, look, N(2, 134, 132), SIZE * 0.52, { sx: 1.1, fat: 1.3 }); }
      tag(1, "woods"); if (s.end > 1) tag(2, "forest", 1 - phase(s.more, 200, 700)); tag(3, "to wash", phase(s.row, 0.5, 1)); tag(4, "seven", phase(s.row, 0.5, 1));
      if (s.end > 2) {
        const u = phase(s.wash, 0.1, 0.5), gold = phase(s.wash, 0.45, 0.65), c = mix(look.night, look.breath, gold), k = SIZE / 100, [cx, cy] = N(3);
        tree(g, look, N(3, 74 * u, 0), SIZE, { sx: lerp(1, 0.72, u), color: c, fat: lerp(1, 0.95, u), edge: gold > 0 ? look.edge : null });
        WATER.forEach((w, i) => { const f = 1 - phase(s.wet, 0.14 * i + 0.2, 0.62 + 0.14 * i); const at = ([x, y]) => [cx + (x - 50) * k - 40 - f * 260, cy + (y - 50) * k - f * f * 900]; stroke(g, w, at, k, wet, { edge: look.edge }); stroke(g, w, at, k, wet); if (i === 2) g.ellipse(at([14.1, 81.7]), 3 * k, 1.85 * k, { fill: wet }); }); // the last drop turns so sharply that its edge folds over itself
      }
      if (s.end > 3) { const to = s.end < 4 ? phase(s.end - 3, 0.36, 0.7) : 1; if (to > 0) stroke(g, SEVEN, seven, 6.2, look.night, { dry: to < 1 ? 0 : 1, to }); }
      if (s.end > 4) tree(g, look, N(5), SIZE);
    });
    if (s.end > 0) g.with({ alpha: phase(s.end, 0.2, 1) }, () => g.type("tree", N(0, 0, 352), 62, { italic: true, fill: look.ink }));
    if (s.five > 0) { const h = s.hl, y = s.hy, f = 1 - phase(s.five, 0.3, 0.9); stroke(g, [[-h, y - 1.8, 0.3], [-h + 2.2, y + 0.6, 2.6], [-h + 5, y + 1.4, 3.7], [-h * 0.4, y + 0.8, 3], [h * 0.3, y - 0.2, 3], [h - 6, y - 1, 3.9], [h - 2.4, y - 0.4, 3], [h, y + 1.2, 0.3]], ([a, b]) => add(N(5), [(a * SIZE) / 100 + f * 900, ((b - 50) * SIZE) / 100 - f * 500]), SIZE / 100, leaf, { edge: look.edge }); }
    // ---- a bird that takes the mark at its word, and the brush that wrote it
    if (s.bird > 0) { const u = 1 - s.bird; flying(g, look, [150 + 900 * u, -125 - 620 * u * (0.4 + 0.6 * u)], 1.02, { flip: u < 0.02, air: (u - 0.02) * 14, beat: u * 52 }); }
    if (s.brush > 0) { const u = 1 - phase(s.brush, 0.3, 1); brush(g, look, [268 + 700 * u, 152 - 700 * u], { turn: tall ? 0.14 : 0.4, k: 1.15 }); }
    if (s.end > 3 && s.end < 4) { // the 7 is written while the reader looks on
      const e = s.end - 3, q = through(SEVEN, 7), j = phase(e, 0.36, 0.7) * (q.length - 1), a = q[Math.floor(j)], b = q[Math.ceil(j)], f = j % 1, off = 1 - phase(e, 0.06, 0.36) + phase(e, 0.72, 1);
      brush(g, look, add(seven([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]), [1500, -1100], off), { turn: tall ? 0.2 : 0.4, k: 1.3 });
    }
  },
  notes: {
    answer: "You learn it whole, the way you learned 7. A logogram stands for a word or a meaningful piece of one, so the reader supplies the sound from memory. People with different languages can read the same mark aloud as different words. Many Chinese marks also contain a part that hints at the sound.",
    meet: [
      ["Your keyboard", "The marks &, $, % and @ are logograms. The & began as the two letters of the Latin word {la:et}, which means and."],
      ["Phone screens", "Most people in China type the sound in Latin letters, and the phone offers the marks that match. They pick the right one by eye."],
      ["Mountains and fire", "Put the mark for fire in front of the mark for mountain and you have the word for volcano, in Chinese and in Japanese."],
      ["Family names", "{zh:Lin}, a common family name, is written with the two trees. It means woods."],
    ],
    number: ["3,000", "About how many marks a person needs to read a Chinese newspaper."],
    wrong: ["Chinese marks are little pictures.", "A few hundred began that way. Most are built from two parts, one that hints at the meaning and one that hints at the sound."],
    about: { name: "Logogram", wiki: "https://en.wikipedia.org/wiki/Logogram" }, see: ["language/syllabary", "language/alphabet", "language/morpheme", "language/compound"],
  },
};
