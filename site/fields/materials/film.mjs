// The Materials page: one crack, going down through a block of six materials that is pulled from both sides.
import { TAU, add, along, clamp, cubic, dist, hash, length, lerp, phase, range, remap, smooth, spread, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ball, chain, crackPath, creep, creepTip, crumb, crumbs, cut, fiber, force, gash, lips, pullLines, rebar, rows, slab, stone, stones, strand, temper } from "./parts.mjs";

// ---- The block. Six layers, from the top down: where each begins
const W = 400, DEPTH = 300, Y = { glass: 0, skin: 380, steel: 560, rubber: 870, concrete: 1190, resin: 1540, end: 1840 }, BAR = Y.concrete + 212, BR = 19;
const box = (a, b) => ({ at: [-W, Y[a]], size: [2 * W, Y[b] - Y[a], DEPTH] });

// ---- What each layer is made of
const R = 9, ATOMS = rows({ at: [-W + 1.6, Y.steel - 2 - 4 * R], n: 21, m: 53, r: R, standing: true }), MID = -W + 1.6 + 25.5 * R * Math.sqrt(3); // MID lies between two standing rows
const GRAVEL = crumbs({ box: [-W, Y.skin, 2 * W, Y.steel - Y.skin], size: 27, seed: 4 }), HIT = [0, Y.skin + 0.21 * (Y.steel - Y.skin)];
const FALLS = new Set(GRAVEL.filter((c) => hash(c.i, 77) < 0.17 && Math.abs(c.p[0]) < 320).map((c) => c.i));
const KN = [8, 8], knot = (i, j) => [-W + 6 + (i * (2 * W - 12)) / 7 + (i && i < 7 ? 17 * spread(i + j * 9, 3) : 0), Y.rubber + 22 + j * 39.5 + 10 * spread(i + j * 9, 4)];
const CHAINS = range(KN[1], (j) => range(KN[0], (i) => [...(i < 7 ? [[i, j, i + 1, j]] : []), ...(j < 7 && hash(i + j * 9, 12) < 0.5 ? [[i, j, i, j + 1]] : []), ...(i < 7 && j < 7 && i !== 3 && hash(i + j * 9, 13) < 0.42 ? [[i, j, i + 1, j + 1]] : [])])).flat(2).map(([i, j, k, l], n) => ({ a: knot(i, j), b: knot(k, l), over: i === 3 && k === 4, seed: n + 3, long: i === 3 && k === 4 ? 246 + 18 * hash(n, 5) : 225 + 40 * hash(n, 5) }));
const GRIT = stones({ box: [-W - 10, Y.concrete - 6, 2 * W + 20, 362], seed: 8, big: 47, small: 5, n: 210, avoid: [[-W - 60, BAR - BR - 3, 2 * W + 120, 2 * BR + 6]] });
const THREADS = range(12, (k) => Y.resin + 17 + k * 24.2 + 1.6 * spread(k, 8)), TR = 5.6, SIZE = (k) => TR * (0.8 + 0.2 * hash(k, 9));

// ---- The way of the crack: straight down through five layers, then aside at every thread
const round = (() => { // through concrete it goes around the stones
  const n = 60, y = (i) => Y.concrete + (i / n) * (Y.resin - Y.concrete), side = new Map(); let x = range(n + 1, (i) => MID + 26 * Math.sin((i / n) * 5.2) * Math.min(1, i / 9));
  for (let k = 0; k < 60; k++) { x = x.map((v, i) => (i === 0 ? MID : lerp(v, (x[i - 1] + (x[i + 1] ?? x[i - 1])) / 2, 0.6))); for (const s of GRIT) x = x.map((v, i) => { const dy = y(i) - s.p[1], q = s.r + 4; if (i === 0 || Math.abs(dy) >= q || Math.abs(v - s.p[0]) >= Math.sqrt(q * q - dy * dy)) return v; if (!side.has(s.i)) side.set(s.i, v < s.p[0] ? -1 : 1); return s.p[0] + side.get(s.i) * Math.sqrt(q * q - dy * dy); }); }
  return x.map((v, i) => [v, y(i)]);
})();
const PATH = [...crackPath([MID + 22, 0], [MID - 4, Y.skin], { seed: 5, rough: 15, step: 13 }), ...crackPath([MID - 4, Y.skin], [MID, Y.steel], { seed: 9, rough: 9, step: 20 }).slice(1), [MID, Y.rubber], ...crackPath([MID, Y.rubber], [MID, Y.concrete], { seed: 3, rough: 5, step: 5 }).slice(1), ...round.slice(1)];
const X0 = round.at(-1)[0], RUNS = [30, 86, -142, 236], BREAKS = [], SPURS = [], ASIDE = (() => { // slanting through the glue, lying flat along a thread, then on through a break in it
  let x = X0, y0 = Y.resin; const out = [[x, y0], [x, y0 + 5]]; RUNS.forEach((run, k) => { const y = THREADS[k] - SIZE(k) - 1.2, s = Math.sign(run), n = Math.ceil(Math.abs(run) / 8); for (const u of [0.35, 0.7]) out.push([x + s * 7 * u + 2.2 * spread(k * 3 + u * 10, 31), lerp(y0, y, u)]); x += s * 7; SPURS.push(range(7, (i) => [x - s * i * (3 + 1.6 * k), y - 0.8 * hash(i + k * 9, 33)]));
    for (let i = 0; i <= n; i++) out.push([x + (run * i) / n, y - 1.5 * hash(i + k * 40, 6)]); x += run; y0 = THREADS[k] + SIZE(k) + 1; if (k < RUNS.length - 1) { BREAKS.push(x + s * 2); out.push([x + s * 2, THREADS[k]], [x + s * 3, y0]); x += s * 3; } });
  return out; })();
const GAPES = new Map(ASIDE.map((p, i) => { const a = ASIDE[Math.max(0, i - 1)], b = ASIDE[Math.min(ASIDE.length - 1, i + 1)]; return [p, clamp(Math.abs(b[1] - a[1]) / (dist(a, b) || 1))]; }));
const LAST = length(ASIDE), END = Y.resin + LAST, broke = (k) => length(ASIDE.slice(0, ASIDE.findIndex((p) => Math.abs(p[0] - BREAKS[k]) < 0.6 && Math.abs(p[1] - THREADS[k]) < 4) + 1));

const loose = (c, fall) => Math.max(0, fall - (0.4 * (dist(c.p, HIT) + 70)) / 620 - 0.04 * hash(c.i, 72)) * (1 + 0.35 * hash(c.i, 71));
const pieces = (open, d, a, b) => lips(PATH, { tip: Math.min(d, Y[b]), open, y0: Y[a], y1: Y[b] });
export const spots = { MID, X0, END, LAST, ASIDE };

export default {
  flow: true, live: true, still: 2,
  cover: 0, thumb: 10,
  ask: "Nearly every solid thing has tiny cracks in it already. What it is made of decides how far they get.",
  opening: { d: 272, pull: 0, lines: 0, squeeze: 0, burst: 0, fall: 0 },
  frame: [-1215, -200, 1825, 1140], tall: [-330, -190, 700, 820],
  title: { at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1] },
  stops: [
    { say: "A pull runs through the glass from side to side. It can't cross the crack, so it crowds together at the tip.", set: { lines: 1, pull: 0.3 }, frame: [MID - 240, 84, 480, 300], tall: [MID - 140, 62, 280, 380], at: "bl" },
    { stop: "Hard and brittle", say: "Nothing in glass can slide, so the tip stays sharp. The crack runs on, faster than a rifle bullet, and the glass is in two.", go: 0, set: { d: Y.skin, pull: 0.4 }, frame: [-500, -150, 1000, 700], tall: [-420, -190, 860, 860], at: "l" },
    { say: "The next layer is glass too, but its skin was squeezed tight when it was made. The squeeze holds the crack shut.", set: { d: Y.skin + 9, pull: 0.4, squeeze: 1 }, frame: [MID - 250, 330, 500, 260], tall: [MID - 160, 290, 320, 340], at: "br" },
    { say: "Pull harder, and the whole layer goes at once.", size: "l", set: { d: Y.steel, pull: 0.6, squeeze: 1, burst: 1, fall: 0.4 }, frame: [-575, 200, 960, 600], tall: [-330, 200, 660, 760], at: "l" },
    { stop: "Metal", say: "In soft steel, whole rows of atoms can slip. (They are drawn millions of times too big.) That pulls the sharp tip blunt, and a blunt tip crowds the pull far less.", go: 1, set: { d: Y.steel + 108, pull: 0.6, burst: 1, fall: 3 }, frame: [MID - 160, Y.steel + 6, 320, 200], tall: [MID - 110, Y.steel - 10, 220, 290], at: "bl" },
    { say: "Pull again and again, and it creeps on, far less than a hair's width at a time.", set: { d: Y.steel + 252, pull: 0.7, burst: 1, fall: 3 }, frame: [-250, Y.steel - 40, 990, 480], tall: [-190, Y.steel - 60, 380, 520], at: "r" },
    { stop: "Long chains", say: "Rubber is made of long, crumpled chains. They pull straight across the gap and hold on to both sides.", go: 2, set: { d: Y.rubber + 228, pull: 0.7, burst: 1, fall: 3 }, frame: [MID - 160, Y.rubber - 4, 440, 262], tall: [MID - 150, Y.rubber - 40, 300, 380], at: "br" },
    { stop: "Working together", say: "A harder pull gets it through to concrete, which tears easily. The steel bar doesn't, so the crack opens a hair and stops.", go: 3, set: { d: BAR - 6, pull: 0.8, burst: 1, fall: 3 }, frame: [-605, Y.concrete - 130, 930, 560], tall: [-230, Y.concrete - 180, 440, 660], at: "l" },
    { say: "Pull harder still, and it reaches fiberglass: thin glass threads set in glue. At every thread it has to turn aside, and it runs out of push.", set: { d: END, pull: 0.9, burst: 1, fall: 3 }, frame: [X0 - 190, Y.resin - 44, 440, 214], tall: [X0 - 118, Y.resin - 300, 290, 500], tallRoom: [0, 0, 1, 0.92], at: "bl" },
    { say: "One crack, six materials. It slows where atoms can slip or chains can stretch, and stops where threads turn it aside.", set: { d: END, pull: 0.9, burst: 1, fall: 3 }, frame: [-760, -160, 1660, 2050], tall: [-500, -130, 1172, 2010], tallRoom: [0, 0.06, 1, 0.86], at: "l" },
  ],
  draw(g, s, env) {
    const { look, view, px } = env, d = s.d, near = (a, b) => view[3] > a - 140 && view[1] < b + 20, t = env.t ?? 0;
    // ---- how far the two sides have moved apart at each height
    const base = (y) => { const q = d - y; if (q <= 0) return 0; const w = remapped(y); return ((w * q) / (q + 150)) * lerp(0.75, 1.25, s.pull); };
    const out = (y) => base(y) / 2, tipR = Math.min(d, Y.concrete), e = lerp(1.05, 0.55, phase(d, Y.concrete, Y.concrete + 160)), top = (0.5 / (0.5 + e)) ** 0.5 * (e / (0.5 + e)) ** e;
    const gape = (y) => { const v = clamp((y - Y.rubber) / Math.max(1, tipR - Y.rubber)); return base(y) + (d > Y.rubber ? (128 * smooth((d - Y.rubber) / 170) * v ** 0.5 * (1 - v) ** e) / top : 0); };
    const held = (y) => base(y) * (1 - 0.62 * Math.exp(-(((y - BAR) / 46) ** 2)));
    const sway = (x, y, open) => Math.sign(x - MID) * lerp(base(y) / 2, open(y) / 2, clamp(1 - Math.abs(x - MID) / W) ** 1.3);

    // ---- the pull on both sides
    const clear = env.tall ? null : [view[0] + 0.355 * (view[2] - view[0]), lerp(view[1], view[3], 0.2), lerp(view[1], view[3], 0.8)], room = (x, y) => (clear && y > clear[1] && y < clear[2] ? clamp((x - clear[0]) / 30) : 1); // an arrow gives way to the words
    const arrows = (a, b, n) => { for (const y of range(n, (i) => Y[a] + ((i + 0.5) * (Y[b] - Y[a])) / n)) { force(g, look, { at: [-W - out(y) - 12, y], dir: [-1, 0], size: (env.tall ? 0.85 : 2.2) * s.pull, wide: env.tall ? 24 : 28, alpha: room(-W - out(y) - 12 - 220 * s.pull, y) }); force(g, look, { at: [W + out(y) + 0.6 * DEPTH + 12, y - 57], dir: [1, 0], size: (env.tall ? 0.85 : 2.2) * s.pull, wide: env.tall ? 24 : 28 }); } };
    for (const [a, b] of [["glass", "skin"], ["skin", "steel"], ["steel", "rubber"], ["rubber", "concrete"], ["concrete", "resin"], ["resin", "end"]]) arrows(a, b, 1);
    if (view[3] > Y.end - 40) g.shadow([60, Y.end + 4], 620, 26, 0.5);

    // ---- fiberglass: threads across, glue between them
    if (near(Y.resin, Y.end)) {
      const run = d - Y.resin;
      slab(g, look, { ...box("resin", "end"), kind: "resin", out, draw: () => {
        for (const y of THREADS) fiber(g, look, { a: [-W - 9, y + 12.1], b: [W + 9, y + 12.1], r: TR * 0.78, back: 0.8 });
        THREADS.forEach((y, k) => { const f = k < BREAKS.length ? clamp((run - broke(k)) / 24) : 0; fiber(g, look, { a: [-W - 9, y], b: [W + 9, y], r: SIZE(k), gaps: f > 0 ? [[BREAKS[k] + W + 9 - 3.6 * f, BREAKS[k] + W + 9 + 3.6 * f]] : [] }); });
      }, side: (S) => { for (let k = 0; k < 24; k++) for (let i = 0; i < 9; i++) { const y = Y.resin + 5 + k * 12.1, z = (i + (k % 2 ? 0.75 : 0.3)) / 9.2; g.poly(range(12, (q) => S(z + (5.4 * Math.cos((q / 12) * TAU)) / DEPTH, y + 5.4 * Math.sin((q / 12) * TAU))), { fill: mix(look.glass, look.resin, 0.18), stroke: shade(look.resin, -0.6), width: 0.7 }); } } });
      SPURS.forEach((q, k) => { const f = clamp((run - (k ? broke(k - 1) : 0) - 24) / 40); if (f > 0.02) gash(g, look, upto(q, f), { open: 2.4 * f, taper: 14 }); });
      if (run > 1) gash(g, look, upto(ASIDE, Math.min(1, run / LAST)), { open: (p) => lerp(2.6, 11 - 3 * clamp((p[1] - Y.resin) / 30), GAPES.get(p) ?? 0.4) * lerp(1, 0.75, clamp((p[1] - Y.resin) / 90)), taper: 60, glow: 0.35 });
    }
    // ---- concrete, with a steel bar low down in it
    if (near(Y.concrete, Y.resin)) {
      slab(g, look, { ...box("concrete", "resin"), kind: "concrete", out, lips: pieces(held, d, "concrete", "resin"), draw: () => {
        for (let i = 0; i < 420; i++) { const p = [-W + 900 * hash(i, 61), Y.concrete + 350 * hash(i, 62)], r = 1 + 1.7 * hash(i, 63); if (r > px * 0.7) g.circle([p[0] + sway(p[0], p[1], held), p[1]], r, { fill: hash(i, 64) < 0.55 ? shade(look.concrete, -0.4) : shade(look.concrete, 0.45), alpha: 0.7 }); }
        for (const q of GRIT) { const at = [q.p[0] + Math.sign(q.p[0] - xAt(q.p[1])) * held(q.p[1]) / 2, q.p[1]]; stone(g, look, q, { at }); }
      }, side: (S) => { for (const z of [0.3, 0.72]) { const c = range(28, (q) => S(z + (BR * Math.cos((q / 28) * TAU)) / DEPTH, BAR + BR * Math.sin((q / 28) * TAU))); g.poly(c, { fill: mix(look.carbon, look.rust, 0.45), stroke: look.edge, width: 0.8 }); } } });
      const C = pieces(held, d, "concrete", "resin"); if (C) g.line([C.L, C.R], { stroke: look.edge, width: 2 });
      rebar(g, look, { a: [-W - out(BAR), BAR], b: [W + out(BAR), BAR], r: BR, rust: 0.16 });
    }
    // ---- rubber: chains tied to each other here and there
    if (near(Y.rubber, Y.concrete)) {
      const K = pieces(gape, d, "rubber", "concrete"), shift = ([x, y]) => [x + sway(x, y, gape), y], u = W + out(Y.rubber) - 0.5, v = W + out(Y.concrete) - 0.5, rect = [[-u, Y.rubber], [u, Y.rubber], [v, Y.concrete], [-v, Y.concrete]];
      slab(g, look, { ...box("rubber", "concrete"), kind: "rubber", out, lips: K, wall: mix(look.rubber, look.spark, 0.3) });
      g.with({ clip: rect }, () => { for (const pass of [false, true]) for (const c of CHAINS) if (c.over === pass) strand(g, look, chain(shift(c.a), shift(c.b), { long: c.long, seed: c.seed, t, n: px > 1.2 ? 24 : px > 0.55 ? 40 : 76 }), { thick: 7, color: c.over ? look.chain : mix(look.chain, look.rubber, 0.3 + 0.4 * hash(c.seed, 6)) }); for (const j of range(8)) for (const i of range(8)) { const p = shift(knot(i, j)); g.circle(p, 6.4, { fill: shade(look.chain, -0.45), stroke: look.edge, width: 1 }).circle(add(p, [-1.2, -1.4]), 3.4, { fill: look.chain }); } });
    }
    // ---- steel: standing rows of atoms that slip away from the tip
    if (near(Y.steel, Y.rubber)) {
      const n = Math.max(0, Math.min(d, Y.rubber) - Y.steel) / R, tip = [MID, Y.steel], last = 4 * (1 - clamp((d - Y.rubber) / 60)), go = (p, side) => { const c = n > 0 && last > 0 ? creep(p, { tip, r: R, n, last }) : { p, slid: 0 }; return { p: [c.p[0] + (side * base(p[1])) / 2, c.p[1]], slid: c.slid }; };
      const end = creepTip({ tip, r: R, n }), low = d >= Y.rubber ? Y.rubber + 60 : end[1], fresh = mix(look.steel, look.spark, 0.72), deep = shade(look.steel, -0.62);
      slab(g, look, { ...box("steel", "rubber"), kind: "steel", out, lips: pieces(base, d, "steel", "rubber"), bare: true });
      const [L, T] = [-W - out(Y.steel), Y.steel]; g.with({ clip: [[L, T], [-L, T], [W + out(Y.rubber), Y.rubber], [-W - out(Y.rubber), Y.rubber]] }, () => {
        g.poly([[L, T], [-L, T], [-L, Y.rubber], [L, Y.rubber]], { fill: deep });
        if (n > 0) { const slot = 40 * clamp(n / 3), x0 = MID - slot, x1 = MID + slot; g.rect(x0, T - 1, 2 * slot, low + 6 - T, { fill: g.linear([MID - 24, 0], [MID + 78, 0], [[0, shade(fresh, 0.15)], [0.35, fresh], [1, shade(fresh, -0.4)]]) }); g.with({ clip: [[x0, T], [x1, T], [x1, low + 6], [x0, low + 6]] }, () => g.line(range(Math.floor(n / 2) + 4, (i) => cubic([x0, T + i * 2 * R + 10], [x0 + 30, T + i * 2 * R + 4], [x0 + 60, T + i * 2 * R - 16], [x0 + 90, T + i * 2 * R - 44], 10)), { stroke: shade(fresh, -0.4), width: 1, alpha: 0.6 })); } // a line for every pull
        const now = ATOMS.map((a) => go(a.p, a.p[0] < MID ? -1 : 1)).filter((m) => m.p[0] > view[0] - 20 && m.p[0] < view[2] + 20);
        for (const m of now) g.circle(m.p, R * 1.2, { fill: deep }); for (const m of now) ball(g, look, m.p, R, look.steel, { lit: m.slid });
      });
    }
    // ---- tempered glass: a squeezed skin, a stretched middle, and then gravel
    if (near(Y.skin, Y.steel)) {
      const H = Y.steel - Y.skin, reach = s.burst * 620, calm = s.squeeze * (1 - clamp(s.burst * 6));
      slab(g, look, { ...box("skin", "steel"), kind: "glass", out, lips: pieces(base, d, "skin", "steel"), top: false, draw: () => {
        if (calm > 0) g.rect(-W - 20, Y.skin, 2 * W + 40, H, { fill: g.linear([0, Y.skin], [0, Y.steel], range(21, (i) => { const f = temper(i / 20); return [i / 20, alpha(f > 0 ? look.squeeze : look.pull, (f > 0 ? 0.72 * f : -0.62 * f) * calm)]; })) });
      } });
      if (s.burst > 0) for (const c of GRAVEL) { const k = smooth((reach - dist(c.p, HIT)) / 80); if (k <= 0) continue; const side = Math.sign(c.p[0] - xAt(c.p[1])) * base(c.p[1]) / 2, at = [c.p[0] + side, c.p[1]]; FALLS.has(c.i) && loose(c, s.fall) > 0 ? g.poly(c.shape.map((v) => add(v, [side, 0])), { fill: mix(look.bottle, look.glass, 0.22), stroke: look.edge, width: 1, alpha: k }) : crumb(g, look, c, { at, free: k, alpha: k }); }
      if (calm > 0) for (const z of [0.07, 0.5, 0.93]) for (const q of [-1, 1]) { const f = temper(z), y = Y.skin + z * H, x = tipX(d) + q * (f > 0 ? 20 + 100 * f * 1.1 * calm : 24); force(g, look, { at: [x, y], dir: [f > 0 ? -q : q, 0], size: Math.abs(f) * 1.1 * calm, kind: f > 0 ? "squeeze" : "pull", wide: 11 }); }
    }
    // ---- glass, and the lines of pull inside it
    if (near(Y.glass, Y.skin)) {
      const tip = Math.min(d, Y.skin), K = pieces(base, d, "glass", "skin");
      slab(g, look, { ...box("glass", "skin"), kind: "glass", out, lips: K, draw: () => {
        if (s.lines > 0) pullLines({ at: [tipX(tip), 0], half: tip, r: 0.5, reach: W + 40, gap: 27, n: 13 }).forEach((l, i) => { const m = (l.length - 1) / 2, k = phase(s.lines, i * 0.035, 0.55 + i * 0.035); if (k > 0) g.line(k >= 1 ? l : [upto(l.slice(0, m + 1), k), upto(l.slice(m).reverse(), k)], { stroke: look.pull, thick: 2.3, alpha: 0.95 }); });
      } });
      if (d < Y.skin + 40) g.glow([tipX(tip), tip], 60, look.spark, 0.8);
    }
    if (s.fall > 0 && s.fall < 2.95) for (const c of GRAVEL) if (FALLS.has(c.i)) { const u = loose(c, s.fall), p = [c.p[0] + spread(c.i, 73) * 110 * u, c.p[1] + 1500 * u * u]; if (u > 0 && p[1] < view[3] + 60) g.with({ at: p, scale: 1 + 3.2 * u * hash(c.i, 75) ** 2 }, () => crumb(g, look, c, { at: [0, 0], rot: spread(c.i, 74) * 5 * u })); } // some come toward us
  },
};
const WIDE = [[0, 30], [380, 26], [560, 22], [870, 19], [1190, 18], [1540, 12], [1840, 0]];
const remapped = (y) => { const i = Math.max(1, WIDE.findIndex((w) => w[0] >= y)); return remap(y, WIDE[i - 1][0], WIDE[i][0], WIDE[i - 1][1], WIDE[i][1]); };
const xAt = (y) => { const p = cut(PATH, y - 0.5, y + 0.5); return p[0]?.[0] ?? MID; }, tipX = (d) => cut(PATH, 0, Math.min(d, Y.resin)).at(-1)?.[0] ?? MID;
