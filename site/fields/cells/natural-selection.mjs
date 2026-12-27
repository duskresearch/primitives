import { clamp, hash, gauss, lerp, noise2, phase, range, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

// The flock is a hill of finch heads, one column for each depth of beak. 1 mm is 2 units.
const MM = 2, PITCH = 84, LEDGE = 35, BASE = [2, 4, 9, 10, 9, 4, 2], D = (c) => 7 + 0.8 * c, X = (c) => (c - 3) * PITCH;
const MIX = [[3, 0, 6, 1, 5, 2, 4], [2, 5, 0, 4, 6, 3, 1], [4, 1, 3, 5, 2], [2, 5, 1, 4, 3], [3, 4, 2], [4, 2, 3], [2, 4, 3], [4, 3, 2], [3, 2, 4], [3]];
const A = BASE.flatMap((n, c) => range(n, (r) => { const row = MIX[r], w = row.length, slot = row.indexOf(c) + (7 - w) / 2, id = c * 17 + r * 5; return { c, r, slot, id, d: D(c) + 0.36 * spread(id, 3) }; }));
// The dry year: a deep beak cracks more of the hard seeds, and luck does the rest. The 6 with the best meals live.
A.slice().sort((a, b) => b.d + 1.35 * gauss(b.id, 8) - a.d - 1.35 * gauss(a.id, 8)).forEach((b, i) => { b.lives = i < 6; });
const COLS = range(11, (i) => i - 2), LIVE = COLS.map((c) => A.filter((b) => b.lives && b.c === c).length), kin = A.filter((b) => b.lives);
for (const c of COLS) A.filter((b) => b.c === c && b.lives).sort((a, b) => a.r - b.r).forEach((b, i) => { b.home = i; });
const normal = (m, sd, n) => { const w = COLS.map((c) => Math.exp(-((D(c) - m) ** 2) / (2 * sd * sd))), t = w.reduce((a, b) => a + b, 0); return w.map((v) => (n * v) / t); };
const mean = kin.reduce((a, b) => a + b.d, 0) / 6, NEXT = 9.4 + 0.8 * (mean - 9.4);                    // chicks keep about four fifths of the difference
const whole = (w, floor = 0) => { const n = w.map((v, i) => Math.max(Math.floor(v), floor ? floor[i] : 0)); let left = 40 - n.reduce((a, b) => a + b, 0); w.map((v, i) => [v - n[i], i]).sort((a, b) => b[0] - a[0]).slice(0, Math.max(0, left)).forEach(([, i]) => n[i]++); return n; };
const AFTER = whole(normal(NEXT, 1.2, 40), LIVE), BACK = whole(normal(NEXT - 1, 1.15, 40)), FIRST = COLS.map((c) => BASE[c] ?? 0);
/** The flock after many dry years with one kind of seed. o: the depth of beak that opens it best. */
const settle = (o) => { const meals = 31 * Math.exp(-((o - 9.4) ** 2) / 6.08); return normal(9.4 + 2.7 * Math.tanh((o - 9.4) * 0.36), 1.05, 40 * clamp((meals - 1.2) / 3)); };

/** A finch from the shoulders up, facing right. at: the root of its beak. d: depth of the beak in mm. k: units to a mm. print: only its pale outline. gape: 0 to 1. */
function finch(g, look, { at, d, k = MM, id = 0, print = false, gape = 0, turn = 0, haze = 0, young = 0, hold }) {
  const fine = clamp((k / g.px - 4) / 5), line = look.edge, dusk = mix(look.soot, look.bark, 0.12), c = (v) => (haze ? mix(v, dusk, haze) : v);
  // the black ones are old males. Every finch of this kind hatches brown
  const dark = lerp(hash(id, 5) < 0.27 ? 0.72 + 0.2 * hash(id, 6) : 0.3 * hash(id, 6), 0.05 + 0.15 * hash(id, 6), young), coat = c(mix(mix(look.bark, look.wheat, 0.12 * hash(id, 7)), look.soot, dark)), breast = c(mix(mix(look.bark, look.cream, 0.66), look.soot, dark * 0.86)), horn = c(mix(mix(look.wheat, look.cream, 0.3), look.bark, 0.12 + 0.12 * hash(id, 9)));
  const yt = -0.57 * d, yb = 0.43 * d, L = 10.2 + 0.15 * d, top = Math.min(yt - 0.5, -5);
  g.with({ at, scale: k, rot: turn }, () => {
    const body = through([[-1, yt - 0.2], [-4, Math.min(-8.7, top - 1.6)], [-9, Math.min(-10.7, top - 2.6)], [-14.6, -10], [-19.2, -6], [-21.8, 0.2], [-25.4, 7], [-30, 15], [-33, 27], [-33, 66], [7, 66], [8.6, 34], [8.4, 24], [6.4, 15.6], [2.6, 9.4], [-0.9, yb + 0.5]], 7, true);
    const lower = [[-2.4, 1.5], [L * 0.2, 0.5], [L * 0.88, 1.3], [L * 0.66, yb * 0.55 + 0.7], [L * 0.28, yb * 0.95], [-0.9, yb + 0.4]], upper = [[-1.2, yt], [L * 0.22, yt * 1.02], [L * 0.6, yt * 0.72], [L * 0.88, yt * 0.24], [L, 1.5], [L * 0.8, 0.35], [L * 0.3, 0.2], [-2.4, 1.6], [-2, yt * 0.4]];
    if (print) return g.poly([body, through(upper, 5, true), through(lower, 5, true)], { fill: mix(look.ground, look.cream, 0.5) });
    g.poly(body, { fill: g.linear([-20, -8], [4, 26], [[0, shade(coat, 0.2)], [0.5, coat], [1, shade(coat, -0.25)]]) });
    g.poly(through([[-1.4, yb + 0.3], [2.2, 9.6], [5.9, 15.6], [7.8, 24], [7.4, 62], [-14, 62], [-14.5, 27], [-12, 16], [-8.6, 9], [-5, 4.6]], 6, true), { fill: g.linear([-10, 6], [5, 26], [[0, breast], [1, shade(breast, -0.22)]]) });
    // feathers lie away from the beak
    const n = Math.round(lerp(34, 640, fine)), one = [], two = [];
    for (let i = 0; i < n; i++) { const x = lerp(-24, 2.5, hash(i, id + 41)), y = lerp(-9.4, 21, hash(i, id + 42)); if (y < -8.6 + (x + 9) ** 2 * 0.045 || x < -19.6 - Math.max(0, y) * 0.28 + 1.5 || x > -2.6 + Math.max(0, y - 7) * 0.55 || Math.hypot(x + 5.6, y + 4) < 3) continue; const q = Math.atan2(y + 3 + Math.max(0, y) * 1.4, x - 5), l = lerp(1.6, 1.25, fine) + lerp(1, 0.7, fine) * hash(i, 43); (i % 4 ? one : two).push([[x, y], [x + Math.cos(q + 0.12) * l * 0.55, y + Math.sin(q + 0.12) * l * 0.55], [x + Math.cos(q) * l, y + Math.sin(q) * l]]); }
    g.line(one, { stroke: shade(coat, -0.42), thick: lerp(0.42, 0.17, fine), alpha: 0.62, cap: "round" }).line(two, { stroke: shade(coat, 0.45), thick: lerp(0.34, 0.15, fine), alpha: 0.6, cap: "round" });
    g.line(through([[-20, -2], [-17.9, -6.1], [-13.9, -8.9], [-9, -9.6]], 8), { stroke: shade(coat, 0.55), thick: lerp(0.9, 0.5, fine), alpha: 0.36, cap: "round", join: "round" });
    g.poly(body, { stroke: line, width: 1.3 });
    // the beak, in two halves that meet along a line running down to the corner of the mouth
    g.with({ at: [-2.4, 1.6], rot: gape * 0.42 }, () => g.with({ at: [2.4, -1.6] }, () => { const p = through(lower, 7, true); g.poly(p, { fill: g.linear([0, 0], [0, yb], [[0, shade(horn, -0.05)], [1, shade(horn, -0.34)]]), stroke: line, width: 1.2 }); }));
    g.with({ at: [-2.4, 1.6], rot: gape * -0.13 }, () => g.with({ at: [2.4, -1.6] }, () => {
      const p = through(upper, 7, true); g.poly(p, { fill: g.linear([0, yt], [1.5, 1.6], [[0, shade(horn, 0.38 * (1 - haze))], [0.45, horn], [1, shade(horn, -0.2)]]), stroke: line, width: 1.2 });
      g.line(through([[0.4, yt * 0.86], [L * 0.3, yt * 0.85], [L * 0.62, yt * 0.56], [L * 0.84, yt * 0.16]], 6), { stroke: c(look.cream), thick: 0.45, alpha: 0.75, cap: "round" });
      g.ellipse([1.5, yt * 0.46], 0.75, 0.4, { fill: line, alpha: 0.8 }, -0.35);
      if (fine) g.line(range(4, (i) => through([[2.6 + i * 1.3, yt * (0.8 - i * 0.05)], [3.3 + i * 1.3, yt * 0.4], [2.9 + i * 1.3, -0.3]], 5)), { stroke: shade(horn, -0.4), thick: 0.13, alpha: 0.55 * fine });
      // the coat runs out onto the root of the beak, and a few hairs with it
      g.poly(through([[-3.4, yt + 0.5], [-1.2, yt + 0.12], [0.1, yt * 0.8], [0.7, yt * 0.45], [0.1, yt * 0.12], [-1.7, 1.2], [-3.6, 0.9], [-4, yt * 0.4]], 6, true), { fill: g.linear([-4, 0], [-1.4, 0], [[0, alpha(coat, 0)], [1, shade(coat, -0.12)]]) });
      g.line(range(11, (i) => { const q = (i + 0.7 * hash(i, id + 5)) / 11, y = lerp(yt + 0.5, 0.4, q), b = 0.9 * Math.sin(q * Math.PI); return [[-1.9 + b - hash(i, id + 6), y - 0.15], [-0.2 + b + 0.7 * hash(i, id), y + 0.12]]; }), { stroke: shade(coat, -0.4), thick: 0.16, alpha: 0.75, cap: "round" });
    }));
    hold?.([L * 0.68, 0.9 + gape * 2.1]);
    g.circle([-5.6, -4], 2, { fill: shade(coat, -0.35), alpha: 0.75 }).circle([-5.6, -4], 1.5, { fill: look.edge, stroke: c(mix(look.bark, look.cream, 0.5)), width: 0.9 }).circle([-6.1, -4.6], 0.45, { fill: c(look.cream) });
  });
}
/** A hard seed with four spines, like the ones on Daphne Major. size: width in units. split: 0 whole, 1 cracked open. */
function burr(g, look, at, size, split = 0, rot = 0, pale = 0) {
  const shell = mix(mix(look.wheat, look.bark, 0.62), mix(look.wheat, look.cream, 0.35), pale), half = [[0, -0.42], [0.2, -0.36], [0.62, -0.72], [0.42, -0.14], [0.46, 0.02], [0.8, 0.3], [0.38, 0.27], [0.24, 0.38], [0, 0.42], [-0.05, 0.12], [0.05, -0.1]];
  g.with({ at, scale: size, rot }, () => { for (const s of [-1, 1]) g.with({ at: [s * split * 0.26, split * (s > 0 ? 0.1 : 0)], rot: s * split * 0.5, scale: [s, 1] }, () => {
    if (split > 0.02) g.ellipse([0.08, 0.02], 0.17, 0.3, { fill: look.cream, stroke: look.edge, width: 0.9 });
    g.poly(half, { fill: g.linear([-0.3 * s, -0.4], [0.4 * s, 0.4], [[0, shade(shell, 0.35)], [0.5, shell], [1, shade(shell, -0.35)]]), stroke: look.edge, width: 1.1, join: "round" });
    g.line([[[0.14, -0.26], [0.22, 0.02], [0.14, 0.26]], [[0.3, -0.18], [0.36, 0.04], [0.28, 0.2]]], { stroke: shade(shell, -0.5), thick: 0.035, cap: "round" });
  }); });
}
const pip = (g, look, p, r, a = 0) => g.ellipse(p, r * 1.25, r, { fill: g.radial([p[0] - r * 0.4, p[1] - r * 0.4], r * 1.6, [[0, shade(look.wheat, 0.35)], [1, shade(look.wheat, -0.25)]]), stroke: look.edge, width: 0.9 }, a);
/** The top of the ledge, and the red line over the flock: the heights of the columns run together into one hill, lifted until it clears every head. */
const LIP = (x) => { const q = x / 30, i = Math.floor(q), a = (n) => 3.5 * noise2(n * 0.6, 1, 5); return LEDGE + lerp(a(i), a(i + 1), q - i); };
const hill = (n, ROW) => {
  const top = n.map((v) => clamp(v) * 62 + ROW * Math.max(0, v - 1)), SD = 0.62, b = (x) => top.reduce((s, h, i) => (h ? s + h * Math.exp(-(((x - X(COLS[i]) + 8) / PITCH / SD) ** 2) / 2) : s), 0) / (SD * 2.5066), near = (v) => 1 - Math.exp(-v / 45);
  let lift = 0; top.forEach((h, i) => { if (h > 1) for (const [dx, dy] of [[-27, -20], [-16, 2], [10, -34]]) { const v = b(X(COLS[i]) + dx); lift = Math.max(lift, ((h + dy + 4 - v) / Math.max(0.35, near(v))) * clamp(h / 62)); } });
  return (x) => { const v = b(x); return v + lift * near(v); };
};
const seedX = (o) => X(3) + ((o - 9.4) / 0.8) * PITCH, seedZ = (o) => 24 + (o - 7.4) * 5.6;

export default {
  ask: "How can the beaks of a whole flock change, when no bird's beak does?",
  opening: { mix: 0, held: 0, dry: 0, grow: 0, flip: 0, crest: 0, big: 0, deep: 0, hand: 0, o: 11.4, beg: 0, lit: 0 },
  frame: [-300, -425, 600, 530], tall: [-290, -870, 575, 1045],
  title: { set: { mix: 1 }, frame: [-330, -262, 560, 392], tall: [-225, -590, 450, 750] },
  beats: [
    { say: "Two finches sit side by side on one small island in the Galápagos. The left one has a thin beak, the right one a deep beak. Their chicks will grow beaks like theirs.", on: "soot", set: { mix: 1, deep: 1, lit: 1 }, frame: [-218, -38, 186, 80], tall: [-222, -92, 185, 150] },
    { say: "The thin beak is fine for small, soft seeds. The deep one can also crack this hard, spiny one.", on: "soot", at: "br", set: { mix: 1, deep: 1, held: 1, lit: 1 }, frame: [-182, -30, 140, 72], tall: [-206, -66, 168, 130] },
    { say: "Line up the whole flock by beak, thinnest on the left. Most birds are somewhere in the middle.", at: "l", set: { crest: 1 }, frame: [-300, -440, 600, 550], tall: [-290, -870, 575, 1045] },
    { say: "In 1977 it hardly rained. The small seeds were eaten first, and the big, hard ones were left. Most of the flock starved. Of the few that lived, most had deep beaks.", at: "l", set: { dry: 1, crest: 1 } },
    { say: "When the rain came back, those few had chicks, and the chicks grew deep beaks too. Most of the thin beaks had starved, so few of the chicks were theirs.", at: "br", on: "soot", set: { dry: 1, grow: 0.42, crest: 1, deep: 1, beg: 1 }, frame: [-130, -165, 390, 215], tall: [-60, -330, 290, 370] },
    { say: "The flock got deeper beaks, and not one bird's beak changed.", at: "r", size: "l", set: { dry: 1, grow: 1, crest: 1 }, frame: [-225, -440, 620, 550], tall: [-235, -900, 640, 1075], room: [0, 0.07, 0.6, 0.97] },
    { say: "In 2004 it went the other way. A bigger finch had helped eat up the big seeds, so this time more of the thin beaks lived. Food decides who has chicks, and chicks take after their parents.", at: "bl", on: "soot", set: { dry: 1, grow: 1, flip: 1, crest: 1, big: 1, deep: 1 }, frame: [-330, -480, 890, 588], tall: [-250, -1010, 780, 1075] },
  ],
  play: { say: "Drag the seed (it is drawn large) and see who is left after many dry years. Find the seed that only the big finch can eat.", at: "bl", on: "soot", set: { dry: 1, grow: 1, flip: 1, crest: 1, big: 1, hand: 1, deep: 1 }, frame: [-330, -560, 1010, 645], tall: [-415, -1300, 1060, 1365] },
  handles: [{ key: "o", min: 8, max: 14.4, label: "How big and hard the seed is", from: 8, value: (s) => { const n = Math.round(settle(s.o).reduce((a, b) => a + b, 0)); return `A seed for a beak ${s.o.toFixed(1)} millimeters deep. ${n ? `${n} ${n === 1 ? "bird of the flock is" : "birds of the flock are"} left` : "Only the big finch is left"}`; }, at: (s) => [seedX(s.o), LEDGE - seedZ(s.o) * 0.42] }],
  draw(g, s, { look, view, px, tall }) {
    const ROW = tall ? lerp(74, 57, s.mix) : 42, sort = 1 - s.mix, foot = lerp(LEDGE + (tall ? 120 : 72), LEDGE + 520, s.deep);
    // how many birds stand in each column once the dry year is over
    const now = settle(s.o), n = COLS.map((c, i) => { const j = i / 10, up = phase(s.grow, 0.05 * j, 0.95 + 0.05 * j); return lerp(lerp(lerp(LIVE[i], AFTER[i], up), BACK[i], phase(s.flip, 0.25 + 0.2 * j, 0.8 + 0.2 * j)), now[i], s.hand); });
    const birds = [], prints = [], fallen = (b) => (b.lives ? 0 : phase(s.dry, 0.1 + 0.42 * hash(b.id, 12), 0.55 + 0.42 * hash(b.id, 12))), stands = (b) => -ROW * A.reduce((h, q) => h + (q.c === b.c && q.r < b.r ? 1 - fallen(q) : 0), 0);
    for (const b of A) {
      const go = phase(sort, 0.02 * b.r, 0.8 + 0.02 * b.r), x = lerp(X(b.slot), X(b.c), go);
      if (s.dry > 0) prints.push({ ...b, at: [X(b.c), -ROW * b.r] });
      // the starved sink out of the flock and leave their pale places behind. The living come down to the ledge
      if (b.lives) { const i = b.c + 2, y = s.dry > 0 ? stands(b) : -ROW * b.r; if (s.grow > 0 && n[i] < b.home + 0.02) continue; birds.push({ ...b, at: [x, s.grow > 0 && n[i] < b.home + 1 ? y + (b.home ? ROW : 90) * (1 - (n[i] - b.home)) : y], z: b.r }); }
      else { const out = fallen(b); if (out < 0.995) birds.push({ ...b, at: [x, s.dry > 0 ? lerp(stands(b), 150, out) : -ROW * b.r], z: b.r }); }
    }
    COLS.forEach((c, i) => { for (let r = LIVE[i]; r < n[i] - 0.02; r++) { const id = c * 31 + r * 7 + 400, part = Math.min(1, n[i] - r), y = -ROW * (r - 1 + part) + (r === 0 ? (1 - part) * 60 : 0); birds.push({ c, r, id, d: D(c) + 0.36 * spread(id, 3), at: [X(c), y], z: 20 + r, k: MM * (1 - 0.13 * s.beg), young: s.beg, gape: s.beg * (0.4 + 0.6 * hash(id, 2)), turn: -0.22 * s.beg * hash(id, 14) }); } });
    birds.sort((a, b) => b.z - a.z || a.c - b.c);
    g.with({ clip: [[view[0], view[1]], [view[2], view[1]], [view[2], LEDGE + 40], [view[0], LEDGE + 40]] }, () => {
      for (const b of prints) finch(g, look, { ...b, print: true });
      for (const b of birds) {
        if (b.at[0] < view[0] - 60 || b.at[0] > view[2] + 80 || b.at[1] < view[1] - 100 || b.at[1] > view[3] + 40) continue;
        const thin = b.r === 0 && b.c === 0 && !b.home && b.id === 0, strong = b.r === 0 && b.c === 6 && b.id === 102, k = phase(s.held, 0.3, 0.75);
        finch(g, look, { ...b, haze: s.lit * (b.r ? Math.min(0.66, 0.34 + 0.14 * b.r) : 0), gape: b.gape ?? (thin ? 0.42 * k : strong ? k * 0.8 : 0), hold: thin && k > 0 ? (p) => pip(g, look, [p[0] + 2 + (1 - k) * 2, p[1] + (1 - k) * 15 - 0.5], 1.25) : strong && k > 0 ? (p) => burr(g, look, [p[0] + (1 - k) * 4 - 1.5, p[1] + (1 - k) * 15], 6, phase(s.held, 0.72, 1), 0.2) : undefined });
      }
    });
    // the ledge of black lava they sit behind
    const x0 = Math.floor(view[0] / 30) * 30 - 30, m = Math.ceil((view[2] - x0) / 30) + 2, edge = (y, a, q) => range(m, (i) => [x0 + i * 30, y + a * noise2((x0 / 30 + i) * 0.6, q, 5)]), rock = mix(look.soot, look.bark, 0.08), up = edge(LEDGE, 3.5, 1), low = edge(foot, 9, 7);
    const line = () => { // the red line runs along the ledge and over the flock. The pale hill is where the flock stood before the dry year
      if (!(s.crest > 0)) return; const H = hill(COLS.map((c, i) => lerp(FIRST[i], n[i], phase(s.dry, 0.3, 1))), ROW), a = Math.floor(view[0] / 6) * 6 - 24, end = lerp(view[0] - 30, view[2] + 30, s.crest), pts = []; for (let x = a; x < end; x += 6) pts.push([x, LIP(x) - 3 - H(x)]); pts.push([end, LIP(end) - 3 - H(end)]); if (pts.length < 2) return;
      g.line(pts, { stroke: look.edge, thick: 5 + 1.8 * px, cap: "round", join: "round" }).line(pts, { stroke: look.line, thick: 5, cap: "round", join: "round" }).line(pts.map(([x, y]) => [x - 0.6, y - 1.2]), { stroke: shade(look.line, 0.5), thick: 1, alpha: 0.7 });
    };
    if (s.deep < 1) g.poly([...low, ...low.map((p) => [p[0], p[1] + 9]).reverse()], { fill: look.shadow, alpha: 0.2 * (1 - s.deep) });
    g.poly([...up, ...low.slice().reverse()], { fill: g.linear([0, LEDGE], [0, LEDGE + 90], [[0, shade(rock, 0.16)], [0.22, rock], [1, shade(rock, -0.1)]]), stroke: look.edge, width: 1.3 });
    g.line(up.map(([x, y]) => [x, y + 2.2]), { stroke: mix(look.bark, look.cream, 0.35), thick: 1.4, alpha: 0.55 });
    const holes = []; for (let i = Math.floor(view[0] / 13) - 1; i <= view[2] / 13; i++) for (let j = 0; j < 6; j++) if (hash(i * 7 + j, 61) < 0.5) holes.push([(i + hash(i * 7 + j, 62)) * 13, LEDGE + 9 + (j + hash(i * 7 + j, 63)) * 10, 0.8 + 2.2 * hash(i * 7 + j, 64) ** 2]);
    for (const [x, y, r] of holes) if (r > px * 0.7) g.ellipse([x, y], r * 1.3, r, { fill: shade(rock, -0.45) }).arc([x, y], r * 1.1, 0.2, 2.2, { stroke: shade(rock, 0.5), width: 0.8, alpha: 0.5 });
    line();
    if (s.big > 0) g.with({ clip: [[view[0], view[1]], [view[2], view[1]], ...up.map(([x, y]) => [x, y + 0.6]).reverse()] }, () => finch(g, look, { at: [lerp(452, 606, s.hand), lerp(190, -34, s.big)], d: 16.2, k: MM * 1.36, id: 60, gape: 0.5, hold: (p) => burr(g, look, p, 6.4, 0, 0.3) }));
    // seeds along the ledge. The birds take the small ones first
    const gone = 1 - Math.max(0, 1 - s.dry * 1.5), hide = Math.max(phase(s.grow, 0, 0.3), s.hand);
    range(46, (i) => { const x = -330 + i * 15 + 9 * spread(i, 71), c = clamp(Math.round((x - 14) / PITCH + 3), 0, 6), t = phase(gone, 0.55 * hash(i, 72), 0.55 * hash(i, 72) + 0.4), r = (1.5 + 1.1 * hash(i, 73)); if (t < 0.99) pip(g, look, [lerp(x, X(c) + 16, t), lerp(LEDGE - r * 0.7, 6, t) - 34 * Math.sin(t * Math.PI)], r * (1 - 0.75 * phase(t, 0.7, 1)), 0.5 * spread(i, 74)); });
    range(8, (i) => { const x = -292 + i * 84 + 14 * spread(i, 81), sink = phase(s.flip + s.hand + s.deep * s.dry, 0.1 + i * 0.05, 0.5 + i * 0.05), y = LEDGE - 6.5 - s.held * 0; if (sink < 1) burr(g, look, [x + sink * 760, y - 6 * Math.abs(Math.sin(sink * 22)) * (1 - sink)], 15, 0, (i % 3) * 0.3 - 0.2 + sink * 40); });
    if (s.hand > 0) { const x = seedX(s.o) + (1 - s.hand) * 900, z = seedZ(s.o), y = LEDGE - z * 0.42; g.shadow([x, LEDGE + 1], z * 0.6, 4, 0.5); if (s.o < 8.6) pip(g, look, [x, LEDGE - z * 0.4], z * 0.42); else burr(g, look, [x, y], z, 0, 0.16 + (1 - s.hand) * 9, 1); }
  },
  notes: {
    answer: "Beaks in a flock are never all alike, and chicks take after their parents. When food changes, some birds can eat and others starve. Only the living have chicks, so the next flock is made from the winners' beaks. Each bird keeps the beak it grew. The flock as a whole shifts. Charles Darwin called this natural selection.",
    meet: [["Germs", "An antibiotic kills the bacteria it can kill. The few it can't are the ones that multiply, and in time the drug can stop working."], ["The Galápagos", "Peter and Rosemary Grant began measuring the finches of one small island, Daphne Major, in 1973. They saw beaks shift within a few years."], ["Dogs", "People did the choosing here. Pick the smallest pups to breed from, again and again, and a wolf's line ends in a chihuahua."], ["Weeds", "A field sprayed with the same weedkiller every year can end up full of the few plants that could stand it."]],
    number: ["1977", "The dry year on Daphne Major when the flock's beaks shifted, in time for [two scientists to measure it](https://doi.org/10.1126/science.214.4516.82)."],
    wrong: ["Birds grew deeper beaks because they needed them.", "Needing a deep beak grows nothing. Some birds already had one, by chance and by birth, and they were the ones that lived."],
    about: { name: "Natural selection", wiki: "https://en.wikipedia.org/wiki/Natural_selection" }, see: ["cells/mutation", "cells/camouflage", "animals/predators-and-prey"],
  },
};
