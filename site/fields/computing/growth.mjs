// Three jobs on one list of names, on a painted board with a counter sunk in every hole. A raised counter is one step.
// Finding a name by halving makes a stack, reading the list makes a row, and everybody writing to everybody makes a square.
// x runs along the list, y runs away from you into the square, z is up. One name takes U units.
import { TAU, clamp, lerp, part, phase, polar, rad, range } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { mix, shade } from "../../engine/color.mjs";

const U = 40, RAD = 15.6, THICK = 9, SUNK = 9, BACK = 0.95 * U, ROW = -0.98 * U, EDGE = -1.72 * U, CARD = 47, WANT = 2, X = (i) => (i + 0.5) * U, Y = (j) => BACK + (j + 0.5) * U;
const NAMES = "Ada Ben Cleo Dev Eva Finn Gus Hana Ivo Jin Kofi Lena Max Nia Omar Pia Quin Rosa Sam Tess Uma Vik Wen Xavi Yara Zoe".split(" ");
const MILLION = Math.log2(1e6), need = (n) => Math.ceil(Math.log2(n) - 1e-9); // how many looks halving needs for n names
/** Which look throws away name i when there are 2^m names and we want WANT. 99 is never. */
const lost = (i, m) => { let lo = 0, hi = 2 ** m; for (let q = 0; q < m; q++) { const mid = (lo + hi) / 2 - 1; if (WANT <= mid) { if (i > mid && i < hi) return q; hi = mid + 1; } else { if (i <= mid && i >= lo) return q; lo = mid + 1; } } return 99; };
const middle = (q, m) => { let lo = 0, hi = 2 ** m, mid = 0; for (let k = 0; k <= q; k++) { mid = (lo + hi) / 2 - 1; if (WANT <= mid) hi = mid + 1; else lo = mid + 1; } return mid; };
const eyeOf = (s, env) => (env.tall ? { yaw: s.ty, pitch: s.tp } : { yaw: s.yaw, pitch: s.pitch }); // on a phone the list runs more steeply down the page
const comma = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",");
const drop = (t) => (t < 0.84 ? 1 - (t / 0.84) ** 2 : 0.012 * Math.sin(((t - 0.84) / 0.16) * Math.PI)); // falls, lands and gives one small bounce

export default {
  ask: "Why does one job stay quick when the list gets long, and another never end?",
  // lg: the list has 2^lg names. more: eight more names come up. fall: how many looks have been taken. quad: the steps for the eight new names. n: names in the list on the last screen
  opening: { yaw: -14, pitch: 20, ty: -24, tp: 38, near: 1, lg: 3, more: 0, quad: 0, fall: 0, stack: 0, row: 0, sq: 0, fresh: 0, edge: 0, num: 0, big: 120, auto: 0, n: 12 },
  frame: [-112, -78, 446, 150], tall: [-46, -418, 372, 612],
  title: { set: { yaw: -27, pitch: 38, ty: -40, tp: 46, near: 0, lg: 6, stack: 6, row: 1, sq: 1 }, frame: [-90, -290, 800, 560], tall: [-100, -330, 560, 640], room: [0.24, 0.02, 1.02, 0.9], tallRoom: [0.02, 0.07, 1.2, 0.68] },
  beats: [
    { say: "Eight names stand in order. To find Cleo, look at the one in the middle, Dev. Cleo comes before Dev, so the second half can go.", set: { fall: 1, stack: 1 } },
    { say: "Look in the middle of what is left, and again. Three looks leave one name. Each look is one step, and each step is one counter.", at: "br", set: { fall: 3, stack: 3 }, frame: [-106, -74, 280, 140], tall: [-44, -210, 256, 421] },
    { say: "Reading the whole list aloud is another job. Every name takes a step, so eight names take eight.", set: { stack: 3, row: 1 }, frame: [-112, -78, 446, 150], tall: [-46, -418, 372, 612] },
    { say: "Now everybody writes a note to everybody else. Each name gets a whole line of steps, and the lines fill a square. The gaps are there because nobody writes to themselves.", at: "l", set: { yaw: -38, pitch: 42, ty: -22, tp: 54, stack: 3, row: 1, sq: 1 }, frame: [-125, -205, 540, 400], tall: [-50, -504, 466, 766] },
    { say: "Double the list. Finding a name takes only one more look, because the first look throws out half the names.", at: "br", set: { yaw: -16, pitch: 22, more: 1, fall: 1, stack: 4, fresh: 1, row: 1, sq: 1 }, frame: [-110, -150, 760, 220], tall: [-52, -560, 480, 789] },
    { say: "Reading takes twice as many steps. The notes take about four times as many, because the square is twice as wide and twice as deep.", at: "l", set: { yaw: -38, pitch: 42, ty: -18, tp: 58, more: 1, quad: 1, stack: 4, row: 1, sq: 1, fresh: 1 }, frame: [-150, -372, 964, 690], tall: [-52, -1068, 822, 1352] },
    { say: "At 64 names, finding one takes 6 steps, reading takes 64, and the notes take 4,032.", at: "l", set: { yaw: -38, pitch: 42, ty: -20, tp: 62, lg: 6, more: 1, quad: 1, stack: 6, row: 1, sq: 1, num: 1, big: 300 }, frame: [-420, -1420, 4080, 2700], tall: [-250, -3250, 2700, 4440], room: [0.33, 0.08, 1.2, 0.97] },
    { say: "Take a million names and one step a second. Finding one takes 20 seconds. Reading them all takes 12 days.", set: { yaw: -30, pitch: 30, ty: -30, tp: 30, near: 0, lg: MILLION, stack: 20, row: 1, sq: 1 }, at: "l", frame: [-120, -215, 440, 310], tall: [-112, -326, 280, 460] },
    { say: "The notes take 32,000 years.", size: "l", at: "l", set: { yaw: -21, pitch: 47, ty: -19, tp: 50, near: 1, lg: MILLION, stack: 20, row: 1, sq: 1 }, frame: [-1690, -1750, 4000, 2500], room: [0, 0, 1, 1], tall: [-90, -1930, 1300, 2813], tallRoom: [0, 0, 1, 1] },
    { say: "Lena joins. Finding a name still takes four looks, because each look throws out half the list. But she writes to everybody and everybody writes to her, and the next name will add even more.", at: "l", set: { yaw: -38, pitch: 46, ty: -20, tp: 56, lg: Math.log2(12), stack: 4, row: 1, sq: 1, edge: 1 }, frame: [-150, -330, 740, 610], tall: [-52, -790, 650, 1069] },
  ],
  play: { say: "Pull the copper bookend. Find the longest list that still takes four looks.", at: "l", set: { yaw: -38, pitch: 42, ty: -20, tp: 56, stack: 4, row: 1, sq: 1, num: 1, big: 74, auto: 1, n: 12 }, frame: [-196, -350, 772, 650], tall: [-62, -790, 700, 1086] },
  handles: [{ key: "n", min: 2, max: 17, step: 1, glide: true, label: "Names in the list", from: 11, value: (s) => { const N = Math.round(s.n); return `${N} names: ${need(N)} ${need(N) > 1 ? "looks" : "look"} to find one, ${N} steps to read them, ${N * (N - 1)} notes`; }, at: (s, env) => space(blank, eyeOf(s, env)).p([s.n * U + 12, 0, 60]) }],
  thumb: 6, strip: [2, 4, 6, 9],
  draw(g, s, env) {
    const { look, view, px, tall } = env, bare = space(g, eyeOf(s, env)), auto = s.auto > 0.5, n = lerp(2 ** s.lg, s.n, s.auto), m = s.more > 0.5 ? 4 : 3, hill = tall ? [lerp(-1.8, 2.7, s.near) * U, lerp(-0.4, -6, s.near) * U] : [-1.95 * U, -0.3 * U]; // on a phone the stack stands in front of the list
    // while the camera zooms, everything moves over a little if that is what it takes to keep the stack on the page
    const slip = Math.max(0, view[0] + 18 * px - bare.p([...hill, -18])[0] + 26), w = slip ? space(g, { ...eyeOf(s, env), at: [slip, 0] }) : bare;
    // how far name i has come up, and how far the counter for a note from i to j has
    const here = (i) => lerp(clamp(n - i), phase(n - i, 0.2, 0.8), s.auto), next = (i) => i > 7 && i < 16, named = (i) => Math.max(here(i), next(i) ? phase(s.more, (i - 8) * 0.055, (i - 8) * 0.055 + 0.15) : 0);
    const note = (i, j) => { const k = Math.max(i, j), a = 0.52 * Math.min(1, i / 8) + 0.024 * Math.min(8, j), old = here(k) * phase(s.sq, a, a + 0.26); if (k >= 16 || s.quad <= 0) return old; const b = i > 7 ? (i - 8) * 0.045 + j * 0.013 : 0.42 + i * 0.035 + (j - 8) * 0.013; return Math.max(old, phase(s.quad, b, b + 0.2)); };
    const read = (i) => Math.max(here(i) * phase(s.row, 0.24 + 0.065 * Math.min(8, i), 0.46 + 0.065 * Math.min(8, i)), next(i) ? phase(s.quad, 0.42 + (i - 8) * 0.045, 0.62 + (i - 8) * 0.045) : 0);
    // which cells are on the page
    const ca = bare.p([1, 0, 0]), cb = bare.p([0, 1, 0]), det = ca[0] * cb[1] - ca[1] * cb[0], back = ([x, y]) => [(x * cb[1] - y * cb[0]) / det, (ca[0] * y - ca[1] * x) / det];
    const corners = [[view[0], view[1]], [view[2], view[1]], [view[2], view[3]], [view[0], view[3]]].map(([x, y]) => back([x - slip, y])), xs = corners.map((q) => q[0]), ys = corners.map((q) => q[1]), size = Math.max(64, Math.ceil(n));
    const i0 = Math.max(0, Math.floor(Math.min(...xs) / U) - 1), i1 = Math.min(size, Math.ceil(Math.max(...xs) / U) + 1), j0 = Math.max(0, Math.floor((Math.min(...ys) - BACK) / U) - 1), j1 = Math.min(size, Math.ceil((Math.max(...ys) - BACK) / U) + 1);
    const wide = Math.min(size * U, X(i1 + 3)), deep = Math.min(size * U, Y(j1 + 3)), rim = 11, pale = mix(look.amber, look.cream, 0.78 * Math.max(s.fresh, phase(s.edge, 0.6, 1)));
    // how new a counter is, 0 to 1. On the last screen it is always the last name to join whose steps are pale
    const isNew = (i, j) => { const q = Math.max(i, j); return auto ? clamp(n - q) * clamp(1 - (n - q - 1) * 2) : s.edge > 0 ? +(q === rim) : +(s.fresh > 0 && q > 7); };
    // the board, its shadow on the page, its seams, and the slot the names stand in
    const x0 = -0.4 * U, x1 = wide + 0.4 * U, y1 = BACK + deep + 0.4 * U, line = (a, b) => [w.p([...a, 0]), w.p([...b, 0])];
    w.paint([0, 0, 0], () => g.poly([[x0, EDGE], [x1, EDGE], [x1, y1], [x0, y1]].map((q) => { const p = w.p([...q, -18]); return [p[0] + 12, p[1] + 16]; }), { fill: look.shadow, alpha: 0.24 }), { layer: -3 });
    w.box({ at: [(x0 + x1) / 2, (EDGE + y1) / 2, -18], size: [x1 - x0, y1 - EDGE, 18], color: look.plum, layer: -2, width: 1.3 });
    w.paint([0, 0, 0], () => {
      const seams = [...range(Math.floor(i1 / 8) + 1, (k) => k * 8).filter((k) => k > i0 && k < size).map((k) => [[k * U, EDGE], [k * U, y1]]), ...range(Math.floor(j1 / 8) + 1, (k) => k * 8).filter((k) => k > j0 && k < size).map((k) => [[x0, BACK + k * U], [x1, BACK + k * U]])];
      g.line(seams.map(([a, b]) => line(a, b)), { stroke: shade(look.plum, -0.5), width: 1.2 }).line(seams.map(([a, b]) => line(a, b).map(([x, y]) => [x + 1.3 * px, y + 1.1 * px])), { stroke: shade(look.plum, 0.24), width: 0.8 });
      g.poly([[0.03 * U, -4], [wide - 0.03 * U, -4], [wide - 0.03 * U, 5], [0.03 * U, 5]].map((q) => w.p([...q, 0])), { fill: shade(look.plum, -0.6), stroke: shade(look.plum, 0.2), width: 0.8 });
      g.line([[x0 + 1.6, y1], [x0 + 1.6, EDGE + 1.6], [x1, EDGE + 1.6]].map((q) => w.p([...q, 0])), { stroke: shade(look.plum, 0.42), width: 1.1, alpha: 0.8 });
    }, { layer: -1 });
    // the square, far lines first. Name i writes to name j, and nobody writes to themselves
    w.paint([0, 0, 0], () => { for (let j = j1 - 1; j >= j0; j--) { const list = []; for (let i = i0; i < i1; i++) list.push([X(i), Y(j), i === j ? 0 : note(i, j), isNew(i, j)]); counters(w, look, list, pale); } }, { layer: 0 });
    w.paint([0, 0, 0], () => { const all = range(i1 - i0, (k) => [X(k + i0), ROW, read(k + i0), isNew(k + i0, 0)]); counters(w, look, all.filter((q) => q[2] < 0.5), pale); }, { layer: 0 });
    // the names
    for (let i = i0; i < i1; i++) {
      const e = named(i); if (e <= 0) continue; const q = lost(i, m), far = Math.abs(i - middle(Math.min(q, m - 1), m)); let lift = 0;
      for (let k = 0; k < m; k++) if (middle(k, m) === i) lift = Math.max(lift, phase(s.fall, k + 0.36, k + 0.54) * (k === m - 1 ? 1 : 1 - phase(s.fall, k + 1.2, k + 1.36)));
      card(w, look, i, (CARD + 10 * lift) * e, q > 9 ? 0 : drop2(part(s.fall, q + 0.56 + far * 0.028, q + 0.8 + far * 0.028)), NAMES[i] ?? "", px);
    }
    w.paint([0, 0, 0], () => { const all = range(i1 - i0, (k) => [X(k + i0), ROW, read(k + i0), isNew(k + i0, 0)]); counters(w, look, all.filter((q) => q[2] >= 0.5), pale); }, { layer: 3 });
    const end = auto ? n : Math.max(n, 8 + 8 * phase(s.more, 0, 0.6)); if (end * U < wide) bookend(w, look, end * U + 5);
    // the stack, on a base of its own. Every look drops one more counter on it
    w.paint([0, 0, 0], () => { const q = w.p([...hill, -18]), se = w.eye[2]; g.poly(circle(48).map(([a, b]) => { const far = a * 12 + (b / se) * 16 > 0 ? 1 : 0; return [q[0] + 26 * a + 12 * far, q[1] + 26 * se * b + 16 * far]; }), { fill: look.shadow, alpha: 0.24 }); }, { layer: -3 });
    w.cylinder({ at: [...hill, -18], r: 26, h: 18, color: look.plum, layer: 0, width: 1.3 });
    const lo = Math.floor(n), looks = auto ? lerp(need(lo), need(lo + 1), part(n - lo, 0.25, 0.75)) : s.stack, last = Math.ceil(n - 1e-6), newLook = !auto ? +(s.fresh > 0) : need(last) > need(last - 1) ? 1 : last > 2 && need(last - 1) > need(last - 2) ? clamp(1 - (n - last + 1) * 2) : 0, top = w.p([...hill, 0])[1], high = auto ? 50 : Math.max(60, (top - view[1]) / Math.cos(rad(eyeOf(s, env).pitch)) + 30);
    w.paint([0, 0, 0], () => { const count = Math.ceil(looks - 1e-6); for (let k = 0; k < count; k++) { const u = clamp(looks - k), t = auto ? u : part(u, 0.3, 0.66); if (t > 0) counters(w, look, [[...hill, 1, k === count - 1 ? newLook : 0, k * (THICK + 0.7) + high * drop(t)]], pale, true); } }, { layer: 4 });
    // how many steps each job took, lettered on the ground. The numbers slide out from under the board
    if (s.num > 0.01) {
      const big = s.big, o = { fill: look.ink }, out = phase(s.num, 0.6, 1), from = [x0 + big * 0.7, EDGE + big * 0.7], N = Math.round(auto ? n : Math.max(n, 8 + 8 * s.more));
      w.decal([N * U * 0.5, lerp(from[1], EDGE - big * 0.6, out), -18], [1, 0, 0], [0, -1, 0], () => g.type(comma(N), [0, 0], big, o), { layer: -2.5 });
      w.decal([lerp(from[0], x0 - big * 0.6, out), BACK + N * U * 0.5, -18], [0, 1, 0], [1, 0, 0], () => g.type(comma(N * (N - 1)), [0, 0], big, o), { layer: -2.5 });
      w.decal([lerp(from[0], hill[0] - big * 0.36 - 14, out), lerp(from[1], hill[1] - big * 0.5 - 14, out), -18], [1, 0, 0], [0, -1, 0], () => g.type(String(auto ? need(N) : Math.round(s.stack)), [0, 0], big, o), { layer: -2.5 });
    }
    w.done();
  },
  notes: {
    answer: "It depends on what a longer list adds to the work. Finding a name by halving needs one more step when the list doubles. Reading every name needs twice the steps. A job that pairs everybody with everybody needs four times the steps, so it soon takes longer than anyone can wait. Programmers describe this growth with big O notation.",
    meet: [["Finding a contact", "A phone can find one name among a million in about 20 looks, as long as the names are kept in order."], ["Group chats", "Ten people can form 45 pairs. A hundred people can form 4,950."], ["Planning a route", "Trying every order for a delivery round grows faster still. Ten stops can be put in 3,628,800 orders."], ["Big O", "Programmers write these three as O(log n), O(n) and O(n²), and use them to compare methods before building anything."]],
    number: ["20", "The looks it takes to find one name among a million by halving. For two million names it takes 21."],
    wrong: ["A faster computer fixes a slow method.", "It helps less than you would think. A computer 100 times as fast lets everybody write to everybody on a list only 10 times as long."],
    about: { name: "Big O notation", wiki: "https://en.wikipedia.org/wiki/Big_O_notation" }, see: ["computing/binary-search", "computing/merge-sort", "economics/compound-interest"],
  },
};
const blank = { look: { ink: "#000", edge: "#000" } };
const drop2 = (t) => (t < 0.78 ? (t / 0.78) ** 2 : 1 - 0.05 * Math.sin(((t - 0.78) / 0.22) * Math.PI)); // a card tips over, claps down and settles
const RING = new Map(), circle = (n) => RING.get(n) ?? RING.set(n, range(n, (i) => polar(1, (i / n) * TAU))).get(n);
/** A line of counters. list: [x, y, how far up (0 sunk in its hole, 1 standing on the board), how new it is, height under it]. Counters at the same height are drawn together, so four thousand of them stay quick. */
function counters(w, look, list, pale, solo) {
  const { g } = w, size = RAD / g.px, n = size > 60 ? 64 : size > 22 ? 36 : size > 9 ? 20 : 12, half = n >> 1, c = circle(n), se = Math.abs(w.eye[2]), ce = Math.sqrt(1 - se * se), dark = shade(look.plum, -0.54), groups = new Map();
  for (const q of list) { const k = Math.round(q[2] * 24) * 7 + Math.round(q[3] * 6); groups.has(k) ? groups.get(k).push(q) : groups.set(k, [q]); }
  const ring = (q, z, k, dx = 0, dy = 0) => { const p = w.p([q[0], q[1], (q[4] ?? 0) + z]), r = RAD * k; return c.map(([a, b]) => [p[0] + a * r + dx, p[1] + b * r * se + dy]); };
  for (const [key, all] of [...groups].sort((a, b) => a[0] - b[0])) for (let from = 0; from < all.length; from += 64) {
    const some = all.slice(from, from + 64), up = Math.floor(key / 7) / 24, z = lerp(-SUNK, THICK, up), full = mix(look.amber, pale, (key % 7) / 6), color = z >= 0 ? full : mix(mix(look.plum, look.amber, 0.13), full, clamp(up * 2) ** 1.4);
    if (z < 0) { // down in its hole: the far wall shows as a dark crescent above it
      const deep = (-z * ce) / (RAD * se);
      g.poly(some.map((q) => ring(q, 0, 1)), { fill: dark }); g.poly(some.map((q) => { const p = w.p([q[0], q[1], 0]); return [...range(half + 1, (i) => { const a = (i / half) * Math.PI; return [p[0] + RAD * Math.cos(a), p[1] + RAD * se * Math.sin(a)]; }), ...range(half + 1, (i) => { const a = (i / half) * Math.PI, v = Math.sin(a); return [p[0] - RAD * Math.cos(a), p[1] + RAD * se * Math.min(deep - v, v)]; })]; }), { fill: color });
      if (size > 8) g.line(some.map((q) => ring(q, 0, 1.03).slice(0, half)), { stroke: shade(look.plum, 0.26), width: 0.8 });
      continue;
    }
    const wall = shade(mix(color, look.copper, 0.55), -0.22), pen = size > 9 ? { stroke: look.edge, width: size > 24 ? 1.1 : 0.7 } : {};
    if (!solo && size > 5) g.poly(some.map((q) => ring(q, 0, 1.02, RAD * 0.3 * up, RAD * 0.24 * up)), { fill: shade(look.plum, -0.6), alpha: 0.62 });
    g.poly(some.map((q) => { const p = w.p([q[0], q[1], q[4] ?? 0]), h = z * ce; return [...range(half + 1, (i) => { const a = (i / half) * Math.PI; return [p[0] + RAD * Math.cos(a), p[1] + RAD * se * Math.sin(a)]; }), ...range(half + 1, (i) => { const a = (i / half) * Math.PI; return [p[0] - RAD * Math.cos(a), p[1] - h - RAD * se * Math.sin(a)]; })]; }), { fill: wall, ...pen });
    g.poly(some.map((q) => ring(q, z, 1)), { fill: shade(color, 0.05), ...(size > 9 ? { stroke: look.edge, width: size > 24 ? 0.9 : 0.5 } : {}) });
    if (size > 12) g.poly(some.map((q) => ring(q, z, 0.74)), { fill: shade(color, -0.04), stroke: shade(color, -0.4), width: 0.8 });
    if (size > 30) g.line(some.map((q) => ring(q, z, 0.87).slice(Math.round(n * 0.52), Math.round(n * 0.84))), { stroke: shade(color, 0.6), width: 1.2, alpha: 0.85 });
  }
}
/** A name card in the slot. h: how much of it is above the board. flat: 0 stands, 1 has fallen toward the reader and shows its dark back. */
function card(w, look, i, h, flat, text, px) {
  if (h < 1) return; const { g } = w, a = U * 0.415, r = Math.min(4, h / 2), T = rad(90 * flat), out = [0, -Math.sin(T), Math.cos(T)], face = [0, -Math.cos(T), -Math.sin(T)], at = [X(i), 2.5, 5 * Math.sin(T)], front = w.faces(face), n = front ? face : face.map((v) => -v), layer = 1 + i * 1e-6;
  const lit = shade(front ? look.cream : look.pine, lerp(-0.34, 0.24, clamp((n[0] * w.light[0] + n[1] * w.light[1] + n[2] * w.light[2] + 0.35) / 1.35)));
  if (flat < 0.98) w.paint([0, 0, 0], () => { const k = h * Math.cos(T) * 0.5; g.poly([[-a, -3, 0], [a, -3, 0], [a + k, -3 - k * 0.42, 0], [-a + k, -3 - k * 0.42, 0]].map(([x, y]) => w.p([X(i) + x, y, 0])), { fill: shade(look.plum, -0.75), alpha: 0.42 }); }, { layer: 0.5 });
  if (i === WANT) w.extrude({ shape: [[-3, h - 4], [a - 3.5, h - 4], ...range(5, (k) => polar(4, (k / 4) * Math.PI / 2, [a - 7.5, h + 4.5])), ...range(5, (k) => polar(4, Math.PI / 2 + (k / 4) * Math.PI / 2, [1, h + 4.5]))], h: 2.4, at: [at[0], at[1] - 0.6 * Math.cos(T), at[2] - 0.6 * Math.sin(T)], turn: [["x", 90 + 90 * flat]], color: look.signal, top: shade(look.signal, front ? 0.04 : -0.1), smooth: true, layer: layer - 5e-7 });
  w.extrude({ shape: [[-a, 0], [a, 0], ...range(5, (k) => polar(r, (k / 4) * Math.PI / 2, [a - r, h - r])), ...range(5, (k) => polar(r, Math.PI / 2 + (k / 4) * Math.PI / 2, [-a + r, h - r]))], h: 5, at, turn: [["x", 90 + 90 * flat]], color: look.cream, top: lit, smooth: true, layer });
  if ((2 * a) / px < 15) return;
  const o = [0, 1, 2].map((k) => at[k] + out[k] * (h - CARD / 2) + (front ? face[k] * 5 : 0)), v = front ? out.map((q) => -q) : out;
  w.decal(o, [1, 0, 0], v, () => g.with({ clip: [[-a, -CARD], [a, -CARD], [a, Math.max(0, h - CARD / 2)], [-a, Math.max(0, h - CARD / 2)]] }, () => {
    if (front) { if (text) g.type(text, [0, -6], Math.min(13.6, 13.6 * (2 * a - 5.5) / g.measure(text, 13.6)), { fill: look.ink }); g.line([[[-a + 5, 7], [a - 5, 7]], [[-a + 5, 13], [a - 9, 13]]], { stroke: shade(lit, -0.3), width: 0.9 }); } else g.rect(-a + 3.4, -CARD / 2 + 3.4, 2 * a - 6.8, CARD - 6.8, { stroke: mix(look.pine, look.cream, 0.42), width: 0.9, r: 2.5 });
  }), { layer: layer + 5e-7 });
}
/** The copper bookend that marks the end of the list. */
function bookend(w, look, x) {
  const at = [x, 9, 0], layer = 1.5; w.extrude({ shape: [[0, 0], [34, 0], ...range(13, (k) => { const a = (k / 12) * Math.PI / 2; return [34 - 27 * Math.sin(a), 50 - 45 * Math.cos(a)]; }), [0, 50]], h: 18, at, turn: [["x", 90]], color: look.copper, smooth: true, layer });
  w.sphere({ at: [x + 7, 0, 59], r: 9.5, color: look.copper, layer: layer + 0.01 });
}
