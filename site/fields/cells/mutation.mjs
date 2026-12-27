// One wrong letter, followed from the slip that made it to every cell that inherits it. The tree is an egg's first eight splits, 1 cell to 256, each cell smaller than the last, as in a real embryo.
// The letters are the real ones around the change behind most blue eyes: chromosome 15, place 28,120,472, where A became G.
import { add, clamp, dist, hash, lerp, mod, P, phase, polar, range, ring, smooth, spread, sub, TAU, through, turn } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { steady } from "./_mutation.mjs";
import { PAIR, cellBody, dividing, letterKey, near, nucleus, tube } from "./parts.mjs";

const ENDS = 8, BIG = 44, size = (k) => BIG * 2 ** (-k / 3), OUT = [0, 92, 166, 232, 290, 342, 394, 446, 510];
const spot = (k, i) => polar(OUT[k] + (k === ENDS ? (i % 2 ? 11 : -11) : 0), ((i + 0.5) / 2 ** k - 0.5) * TAU);
const KIN = 1500, EYE = [3020, 0], IRIS = 330, ENTRY = Math.PI - 0.42, ENTRIES = [ENTRY, Math.PI + 0.3]; // the child's tree, and the eye, further along the red line. The change comes into the eye twice, once from each parent
// ---- the letters: nine rungs, the changed one in the middle
const NEW = [..."TTAAATGTC"], OLD = NEW.map((c) => PAIR[c]), SLIP = NEW.map((c, i) => (i === 4 ? "G" : c)), FIT = SLIP.map((c) => PAIR[c]);
const bent = (i, on) => (on ? 0.6 * Math.exp(-(((i - 4) / 0.75) ** 2)) : 0);
/** One strand with its letters. x: where it stands. dir: which way the letters point. made: how much of it is built, for a new strand. bulge: a letter in it doesn't fit. */
function side(g, look, x, y, w, S, dir, made = 1, bulge = false) {
  const p = w * 0.34, h = p * 0.37, at = (i) => y + (i - 4) * p, k = made < 1 ? clamp((made - 0.3) / 0.62) * 9 : 9;
  S.l.forEach((c, i) => {
    const u = made < 1 ? clamp(((8 - i + 0.5) - k) / 2.2) : 0, f = c === "A" || c === "G" ? 0.56 : 0.44, bad = i === 4 && S.bad, off = bent(i, bulge) * p, a = [x - dir * off, at(i)], b = [x + dir * (2 * w * f - (bulge && bad ? w * 0.2 : 0)), at(i)];
    if (!u) return void letterKey(g, look, c, a, b, h, { text: true, color: bad ? look.soot : undefined });
    const e = smooth(u), m = P(a, b, 0.5), home = [x + dir * w * (0.4 + 1.5 * spread(i, 71)), y - w * (2.15 + 0.95 * hash(i, 72))], q = P(m, home, e), v = turn([(b[0] - a[0]) / 2, 0], e * 3.4 * spread(i, 73)), al = phase(made, 0.02, 0.16);
    if (al > 0) g.with({ alpha: al }, () => { g.circle(sub(q, v), w * 0.15, { fill: S.c, stroke: look.edge, width: 1 }); letterKey(g, look, c, sub(q, v), add(q, v), h, { text: true, color: bad ? look.soot : undefined }); });
  });
  const pts = range(37, (j) => 8.6 - (j / 36) * 9.2).filter((i) => i > 8.6 - k * (9.2 / 9)).map((i) => [x - dir * bent(i, bulge) * p, at(i)]);
  if (pts.length > 1) tube(g, look, pts, w * 0.3, S.c, { width: 1.3 });
}
const pair = (g, look, c, w, L, R, bulge) => { side(g, look, c[0] - w, c[1], w, L, 1); side(g, look, c[0] + w, c[1], w, R, -1, 1, bulge); };
const SEP = 1.42;
/** A piece of DNA being copied: the old strands part, and each gets a new partner on the inside. u 0 to 1. */
function copying(g, look, c, w, L, R, forL, forR, u, bulge) {
  const o = phase(u, 0, 0.36) * SEP * w; side(g, look, c[0] - o - w, c[1], w, L, 1); side(g, look, c[0] + o + w, c[1], w, R, -1);
  if (u > 0) { side(g, look, c[0] - o + w, c[1], w, forL, -1, u, bulge); side(g, look, c[0] + o - w, c[1], w, forR, 1, u); }
}
/** All the cells of one tree. G: how many splits have happened. root: [k, i], the first cell with the change on both strands. red: [k] => i, the line we follow. */
function tree(g, env, { T, lad = 0, gone = 0, root: [K, I], at = [0, 0], from = 3 }) {
  const G = T <= 2 ? T : 2 + (T - 2) * 3; // the first two splits are shown slowly, the other six quickly
  const { look } = env, whole = Math.floor(G + 1e-9), part = G - whole, seen = (p, r) => near(env, p[0] - r + at[0], p[1] - r + at[1], p[0] + r + at[0], p[1] + r + at[1]);
  const dark = (k, i) => k >= K && i >> (k - K) === I, trail = (k) => (K === 0 ? 127 >> (ENDS - k) : k <= K ? I >> (K - k) : ((I + 1) << (k - K)) - 1), now = (k, i) => (k <= whole ? spot(k, i) : k === whole + 1 ? P(spot(k - 1, i >> 1), spot(k, i), k < 3 ? phase(part, 0.75, 1) : smooth(part)) : null);
  const jelly = [look.jelly, mix(look.jelly, mix(look.soot, look.stain, 0.42), 0.8)], skin = [look.skin, mix(look.skin, look.soot, 0.88)], core = [mix(look.stain, look.jelly, 0.42), mix(look.stain, look.soot, 0.8)];
  // the lines of descent, then the cells from the outside in, so that new ones come out from under their parents
  const lines = [[], []], red = []; for (let k = 1; k <= Math.min(ENDS, whole + 1); k++) for (let i = 0; i < 2 ** k; i++) { const p = now(k, i), q = spot(k - 1, i >> 1); if (seen(p, 60) || seen(q, 60)) (i === trail(k) ? red : lines[dark(k, i) ? 1 : 0]).push([q, p]); }
  g.line(lines[0], { stroke: mix(look.stain, look.skin, 0.5), thick: 2 }).line(lines[1], { stroke: look.soot, thick: 3 }); if (red.length) g.line(red, { stroke: look.edge, thick: 5 + 1.6 * g.px }).line(red, { stroke: look.line, thick: 5 });
  for (let k = Math.min(ENDS, whole + 1); k >= from; k--) for (const d of [0, 1]) {
    const cells = []; let mine = null; for (let i = 0; i < 2 ** k; i++) if (dark(k, i) === !!d) { const p = now(k, i); if (seen(p, 30)) { cells.push(p); if (i === trail(k)) mine = p; } } if (!cells.length) continue;
    const r = k > whole ? lerp(size(k - 1) * 0.86, size(k), smooth(part)) : size(k), n = r / g.px > 26 ? 40 : 18, pen = clamp((r / g.px) * 0.1, 0.45, 1.1), put = (dx, dy, q) => cells.map((p) => ring([p[0] + dx * r, p[1] + dy * r], q * r, n));
    g.poly(put(0.13, 0.17, 1), { fill: look.shadow, alpha: 0.28 }).poly(put(0, 0, 1), { fill: skin[d], stroke: look.edge, width: pen }).poly(put(-0.04, -0.05, 0.9), { fill: shade(skin[d], 0.28) }).poly(put(0, 0, 0.84), { fill: shade(jelly[d], -0.1) }).poly(put(-0.05, -0.06, 0.77), { fill: jelly[d] }).poly(put(-0.2, -0.24, 0.44), { fill: shade(jelly[d], 0.3), alpha: 0.6 });
    if (r > 9 * g.px) { const bits = cells.flatMap((p, j) => range(5, (m) => ring(polar(r * 0.64, m * 1.26 + j * 0.7, p), r * (0.05 + 0.03 * hash(m + j, 5)), 8))); g.poly(bits, { fill: d ? look.soot : look.wheat, stroke: look.edge, width: 0.7 }); }
    g.poly(put(0, 0, 0.42), { fill: core[d], stroke: look.edge, width: pen * 0.8 }).poly(put(-0.09, -0.11, 0.24), { fill: shade(core[d], 0.24) }); if (mine) g.circle(mine, r * 0.42, { fill: look.line, stroke: look.edge, width: 1 }).circle(add(mine, [-0.1 * r, -0.12 * r]), r * 0.2, { fill: shade(look.line, 0.35) });
  }
  // the first cells are big enough to look into
  const w = (k) => size(k) * (k === 1 ? lerp(0.34, 0.245, phase(G, 1, 1.15)) : 0.245), strands = { P: { l: OLD, c: look.stain }, Q: { l: NEW, c: mix(look.stain, look.cream, 0.4) }, N: { l: SLIP, c: look.line, bad: 1 }, M: { l: OLD, c: mix(look.stain, look.cream, 0.62) }, F: { l: FIT, c: mix(look.stain, look.cream, 0.62) }, O: { l: NEW, c: mix(look.stain, look.cream, 0.62) } };
  const holds = [[["P", "Q"]], [["P", "N"], ["M", "Q"]], [["P", "O"], ["F", "N"], ["M", "O"], ["M", "Q"]]], body = (k, c, shape, d, shadow = true) => cellBody(g, look, shape.map((p) => add(p, c)), { r: size(k), seed: k + 3, shadow, color: mix(look.jelly, mix(look.soot, look.stain, 0.4), d), mark: d * 0.5 });
  const round = (k, i) => dividing(size(k), 1, 0.012, k * 3 + i).shape, two = (k, i, c, a) => { const [L, R] = holds[k][i].map((n) => strands[n]); pair(g, look, c, w(k), L, R, k === 1 && i === 0); };
  for (let k = Math.min(2, whole); k >= 0; k--) for (let i = 0; i < 2 ** k; i++) {
    const c = spot(k, i); if (!seen(c, size(k) * 2.4)) continue; const old = G > k + 0.5, d = dark(k, i) ? 1 : 0, show = phase(lad, 0.25, 0.6), stays = k < 2 && old ? Math.max(1 - phase(gone, 0.05, 0.42), k ? phase(T, 1.8, 2.25) : phase(T, 1.4, 1.8)) : 1; if (stays < 0.01) continue; // a cell that splits is gone. The tree keeps its place
    g.with({ at: [c[0] * (1 - stays), c[1] * (1 - stays)], scale: stays }, () => { body(k, c, round(k, i), d);
    if ((k < 2 && old) || show < 1) nucleus(g, look, { at: c, r: size(k) * 0.42, seed: k * 2 + i, open: k < 2 && old ? 0 : show }); if (i === trail(k) && ((k < 2 && old) || show < 1) && !lad) g.circle(c, size(k) * 0.2, { fill: look.line, stroke: look.edge, width: 1 }); });
    if (!show || (k < 2 && old)) continue; const act = k < 2 ? clamp((G - k) / 0.5) : 0;
    g.with({ alpha: show }, () => { if (!act) return two(k, i, c); const [L, R] = holds[k][i].map((n) => strands[n]), [a, b] = [holds[k + 1][i * 2], holds[k + 1][i * 2 + 1]]; copying(g, look, c, w(k), L, R, strands[a[1]], strands[b[0]], act, k === 0); });
  }
  // a cell pinching in two, with a copy in each half
  if (whole < 2 && part > 0.5) for (let i = 0; i < 2 ** whole; i++) {
    const k = whole, c = spot(k, i), a = spot(k + 1, i * 2), b = spot(k + 1, i * 2 + 1), ax = Math.atan2(b[1] - a[1], b[0] - a[0]), v = (part - 0.5) * 2, D = dividing(size(k), 1 - phase(v, 0, 0.5), 0.012, k * 3 + i), move = phase(v, 0.5, 1), sc = lerp(w(k), w(k + 1), phase(v, 0, 0.5)), show = phase(lad, 0.25, 0.6);
    const mid = [-1, 1].map((q, j) => P(add(c, turn([q * D.c, 0], ax)), j ? b : a, move)); if (move <= 0) { body(k, c, through(D.shape.map((p) => turn(p, ax)), 4, true), 0); const two = phase(v, 0.42, 0.5); if (two) g.with({ alpha: two }, () => mid.forEach((m, j) => body(k + 1, m, round(k + 1, i * 2 + j), 0, false))); } else mid.forEach((m, j) => body(k + 1, m, round(k + 1, i * 2 + j), dark(k + 1, i * 2 + j) ? phase(move, 0.05, 1) : 0));
    const o = phase(v, 0, 0.35); g.with({ alpha: show }, () => mid.forEach((m, j) => { const [L, R] = holds[k + 1][i * 2 + j].map((n) => strands[n]); pair(g, look, P([c[0] + (j ? 1 : -1) * SEP * w(k), c[1]], m, o), sc, L, R, k === 0 && j === 0); }));
  }
}
/** An iris, close up. blue: 0 brown, 1 blue. The change runs around from the side where the red line comes in. */
const THREADS = range(210, (i) => { const a = (i / 210) * TAU + 0.02 * spread(i, 81), r0 = 108 + 8 * hash(i, 82), r1 = IRIS * (0.9 + 0.05 * hash(i, 83)); return { a, i, pts: through(range(6, (j) => polar(lerp(r0, r1, j / 5), a + (0.035 * spread(i * 7 + j, 84) * Math.sin((j / 5) * Math.PI)), EYE)), 4), tone: hash(i, 85) }; });
function iris(g, look, blue) {
  const c = EYE, BR = mix(look.bark, look.wheat, 0.16), BL = "#6f9dbd", turned = (a) => phase(blue * 1.35 - Math.min(...ENTRIES.map((e) => Math.abs(mod(a - e + Math.PI, TAU) - Math.PI))) / Math.PI, 0, 0.35), col = (a, k) => shade(mix(shade(BR, -0.28), BL, turned(a)), k);
  g.circle(add(c, [12, 16]), IRIS + 12, { fill: look.shadow, alpha: 0.3 }).circle(c, IRIS + 14, { fill: look.cream, stroke: look.edge, width: 1.4 });
  for (let i = 0; i < 72; i++) g.wedge(c, IRIS, (i / 72) * TAU - 0.004, ((i + 1) / 72) * TAU + 0.004, { fill: col(((i + 0.5) / 72) * TAU, -0.42) });
  for (const f of THREADS) g.line(f.pts, { stroke: col(f.a, -0.14 + 0.5 * f.tone), thick: 3.2 + 3.4 * hash(f.i, 86) }); for (const f of THREADS) if (f.i % 2) g.line(f.pts.slice(0, 13), { stroke: col(f.a, 0.42 + 0.2 * f.tone), thick: 2, alpha: 0.8 });
  const collar = through(range(46, (i) => polar(172 + 13 * spread(i, 87) + (i % 2 ? 7 : -7), (i / 46) * TAU, c)), 5, true); for (let i = 0; i < 46; i++) g.line(collar.slice(i * 5, i * 5 + 6), { stroke: col((i / 46) * TAU, 0.5), thick: 5, alpha: 0.75 });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + 0.1 * spread(i, 88), r = 196 + 78 * hash(i, 89); g.with({ at: polar(r, a, c), rot: a }, () => g.ellipse([0, 0], 15 + 9 * hash(i, 90), 4.5 + 2 * hash(i, 91), { fill: col(a, -0.5), alpha: 0.6 })); }
  g.circle(c, IRIS - 9, { stroke: look.edge, thick: 24, alpha: 0.34 }).circle(c, IRIS - 3, { stroke: look.edge, thick: 10, alpha: 0.5 }).circle(c, IRIS, { stroke: look.edge, width: 1.4 });
}
function pupil(g, look) {
  g.circle(EYE, 116, { fill: look.soot, stroke: look.edge, width: 1.4 }).circle(EYE, 109, { fill: shade(look.soot, -0.35) });
  const pane = (a, b, r0, r1) => [...range(9, (i) => polar(r1, lerp(a, b, i / 8), EYE)), ...range(9, (i) => polar(r0, lerp(b, a, i / 8), EYE))]; for (const [a, b, r0, r1] of [[-2.62, -2.36, 74, 122], [-2.32, -2.04, 74, 122], [-2.62, -2.36, 127, 178], [-2.32, -2.04, 127, 178]]) g.poly(pane(a, b, r0, r1), { fill: look.cream, alpha: 0.93 });
}
/** The first pictures, for the camera. */
const SHOTS = [
  { frame: [-520, -520, 1040, 1040], tall: [-520, -520, 1040, 1040], room: [0.425, 0.075, 1.095, 1.105], tallRoom: [-0.11, 0.1, 1.31, 0.76] },
  { frame: [-37, -22, 46, 37], tall: [-31, -24, 31, 44], room: [0.034, 0.07, 0.966, 0.83], tallRoom: [0.05, 0.06, 0.95, 0.81] },
  { frame: [-40, -80, 80, 146], tall: [-42, -79, 84, 158], room: [0.36, 0, 1, 1], tallRoom: [0, 0.07, 1, 0.77] },
  { frame: [-9, -109, 37, 29.5], tall: [0, -111, 25, 35], room: [0.034, 0.07, 0.966, 0.83], tallRoom: [0.05, 0.06, 0.95, 0.81] },
  { frame: [-520, -520, 1040, 1040], tall: [-520, -520, 1040, 1040], room: [-0.03, 0.06, 0.61, 0.96], tallRoom: [-0.35, 0.13, 1.03, 0.77] },
];
const rootOf = (s) => { const k = clamp(Math.round(s.k), 0, ENDS); return [k, clamp(Math.floor(s.a * 2 ** k), 0, 2 ** k - 1)]; };

export default {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "How does one copying mistake end up in millions of people?",
  // T: how far the splitting has come. lad: look inside the first cells. k, a: the first cell with the full change. out: the red line leaves the tree. blue: the eye
  opening: { T: 4, lad: 0, k: 2, a: 0.3, out: 0, blue: 0, tag: 0, gone: 0 },
  frame: [-540, -540, 1080, 1080], tall: [-540, -540, 1080, 1080],
  title: { set: {}, ...SHOTS[0] },
  beats: [
    { say: "This cell is copying its DNA. The purple strand is old. The red one is being built to match it, letter by letter. Across from this T there should be an A, but a G got in.", at: "bl", set: { T: 0.345, lad: 1 }, ...SHOTS[1], flood: "jelly" },
    { say: "The cell finds and fixes nearly every slip. About one letter in ten billion stays wrong, and this is the one. Then the cell splits, and only one of the two new cells gets the G.", at: "l", set: { T: 0.7, lad: 1, gone: 1 }, ...SHOTS[2] },
    { say: "When that cell copies its DNA, the strands part and the G is the pattern. A C fits it. The new pair closes without a bump, so there is nothing left to notice.", at: "br", set: { T: 1.35, lad: 1, gone: 1 }, ...SHOTS[3], flood: "jelly" },
    { say: "The G is now copied as carefully as any other letter.", at: "r", size: "l", set: { lad: 0, tag: 1 }, ...SHOTS[4] },
    { say: "Most changes make no difference that anyone can see. Some break a protein that the cell needs. A few turn out to help.", at: "r", set: { lad: 0 }, frame: [318, -118, 222, 190], tall: [345, -120, 195, 240] },
    { say: "Most changes end with the body they began in. But if a changed cell becomes an egg or a sperm, and a child grows from it, every cell of the child has the letter.", at: "bl", set: { lad: 0, out: 1 }, frame: [450, -480, 1240, 760], tall: [985, -520, 688, 1040], tallRoom: [0, 0.09, 1, 0.79] },
    { say: "Probably more than 17,000 years ago, an A became a G. Children who get it from both parents usually have blue eyes. A mistake is copied as well as any letter, so most blue-eyed people today carry this one.", at: "l", set: { lad: 0, out: 2, blue: 1 }, frame: [EYE[0] - 352, -352, 704, 712], tall: [EYE[0] - 385, -434, 573, 867], room: [0.4, 0.06, 1, 1.03], tallRoom: [0, 0.08, 1, 0.79] },
  ],
  play: { say: "Drag the first changed cell. The earlier the mistake, the more cells inherit it. Find the place where not one cell is spared.", at: "l", set: { out: 0, blue: 0, k: 2, a: 0.3, T: 4, lad: 0, tag: 1 }, frame: [-560, -560, 1180, 1120], tall: [-530, -540, 1060, 1080], tallRoom: [0.01, 0.28, 0.99, 0.76] },
  handles: [{ keys: ["k", "a"], ranges: [[0, 8], [0, 0.9999]], key: "k", min: 0, max: 8, label: ["How many divisions come before the mistake", "Which cell of that ring has the mistake"], from: 8, at: (s) => spot(...rootOf(s)), value: (s) => { const k = rootOf(s)[0]; return k ? `The mistake comes after ${k} ${k > 1 ? "splits" : "split"}, and ${2 ** (ENDS - k)} of 256 cells inherit it` : "The mistake is in the egg itself, and all 256 cells inherit it"; }, drag: ([x, y]) => { const r = Math.hypot(x, y); let k = 0; OUT.forEach((o, i) => { if (Math.abs(o - r) < Math.abs(OUT[k] - r)) k = i; }); return { k, a: clamp(mod(Math.atan2(y, x) / TAU + 0.5, 1), 0, 0.9999) }; } }],
  thumb: 0, strip: [1, 3, 4, 7],
  draw(g, s, was) {
    const move = steady(SHOTS, was), env = { ...was, view: was.view.map((v, i) => v - move[i % 2]) }; g.with({ at: move }, () => {
    const { look } = env, root = rootOf(s), show = (x0, x1) => near(env, x0, -640, x1, 640);
    // ---- the red line leaves this body and starts another
    const a = spot(ENDS, 127), road = [a, [700, 26], [900, -46], [1150, -30], [1340, 22], [KIN, 0]];
    const leave = (pts, n) => { if (n <= 0) return; const p = through(pts, 14), q = p.slice(0, Math.max(2, Math.ceil(p.length * n))); g.line(q, { stroke: look.edge, thick: 9 + 1.6 * g.px }).line(q, { stroke: look.line, thick: 9 }).line(q.map((m) => add(m, [-1.4, -2])), { stroke: shade(look.line, 0.5), thick: 1.8, alpha: 0.7 }); };
    if (show(480, KIN)) leave(road, phase(s.out, 0, 0.55));
    const kinEnd = [KIN + spot(ENDS, 127)[0], spot(ENDS, 127)[1]];
    const eye = show(EYE[0] - 360, EYE[0] + 360) && s.out > 0, into = (e) => [[IRIS + 10, 0], [270, 0.018], [200, -0.016], [112, 0]].map(([r, d]) => polar(r, e + d, EYE)); if (eye) iris(g, look, phase(s.blue, 0.62, 1));
    if (show(KIN + 480, EYE[0])) leave([kinEnd, [KIN + 590, 70], [KIN + 690, 184], [EYE[0] - 640, 206], [EYE[0] - 460, 176], ...into(ENTRY)], phase(s.out, 1, 1.55));
    if (show(EYE[0] - 1000, EYE[0])) leave([[EYE[0] - 860, -760], [EYE[0] - 730, -450], [EYE[0] - 545, -250], [EYE[0] - 425, -160], ...into(ENTRIES[1])], phase(s.out, 1.1, 1.66));
    if (eye) pupil(g, look);
    if (show(-560, 560)) tree(g, env, { T: s.T, lad: s.lad, gone: s.gone, root });
    if (show(KIN - 560, KIN + 560) && s.out > 0) g.with({ at: [KIN, 0] }, () => tree(g, env, { T: 4, root: [0, 0], at: [KIN, 0] }));
    const said = phase(s.tag, 0.6, 1); if (said > 0) { const [k, i] = root, n = 2 ** (ENDS - k), t = ((i + 0.5) / 2 ** k - 0.5) * TAU, up = k === 0 ? -Math.PI / 4 : Math.cos(t) < 0 ? (Math.sin(t) < 0 ? -1 : 1) * Math.PI * 0.72 : t, x = Math.cos(up); g.label(`${n} of 256 cells`, env.tall ? [(env.view[0] + env.view[2]) / 2, -556] : polar(556, up), { size: 25, alpha: said, serif: true, anchor: env.tall || Math.abs(x) < 0.25 ? "middle" : x > 0 ? "start" : "end", halo: true }); }
    });
  },
  notes: {
    answer: "When a cell copies its DNA, about one letter in ten billion comes out wrong and stays. The next copy is made from that letter, so the mistake gets a partner that fits and looks normal. If it is in an egg or a sperm, every cell of the child has it, and the child can pass it on. A slip like this is called a mutation.",
    meet: [
      ["In you", "You were born with about 60 to 70 letters that neither of your parents has. Most of them make no difference."],
      ["Blue eyes", "There is no blue pigment in a blue eye. A child with the letter from both parents makes little brown pigment, and the clear layer that is left scatters blue light, much as the sky does."],
      ["Fruit", "A nectarine is a peach without the fuzz. One changed gene leaves it out, and the tree must get that change from both parents."],
      ["Every flu season", "A flu virus does not check its copying. It changes so fast that the vaccine is reviewed twice a year."],
    ],
    number: ["About 1", "letter stays wrong each time a cell copies all of its DNA. That is roughly one in 10 billion."],
    wrong: ["Mutations are rare disasters.", "Everyone carries millions of old ones and dozens of new ones. Most do nothing, some do harm, and a few help. Without them, no living thing could have changed."],
    about: { name: "Mutation", wiki: "https://en.wikipedia.org/wiki/Mutation" }, see: ["cells/dna", "cells/natural-selection", "computing/parity-bit", "weather/blue-sky"],
  },
};
