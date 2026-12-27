// One wire cut open along its length: thick copper, thin tungsten, thick copper. Electrons are spread evenly through the metal and the same
// number passes every section each second, so they must speed up where the wire is thin. Each electron runs from one atom to the next,
// slowly at first and then faster, and gives the atom it meets a kick. On a phone the whole wire stands upright.
import { clamp, hash, lerp, mod, phase, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { electron, ember, ion } from "./parts.mjs";
import { tally } from "./_circuit.mjs";

const HC = 150, HT = 61, END = 1000, SEAM = 266, R = 14, r = 5.6, AREA = 1600; // half-widths, atom, electron, and the room each electron has (copper frees one per atom)
// The heat a thin wire must shed grows as resistivity ÷ width³ for the same current. Tungsten's resistivity rises with heat, so T goes about as width^-1.07.
const kelvin = (w) => 2700 * w ** -1.07, MELT = 3695, WMELT = (MELT / 2700) ** (-1 / 1.07);
const half = (x, w) => { const a = Math.abs(x), pinch = clamp((WMELT + 0.012 - w) / 0.024), gap = 34 * phase(WMELT - w, 0.004, 0.13); let t = HT * w; if (pinch > 0 && a < 90) t *= lerp(1, a <= gap ? 0 : Math.sqrt(clamp((a - gap) / 34)), pinch); return a < 226 ? t : lerp(t, HC, phase(a, 226, 330)); };
// Copper packs its atoms in close hexagons. Tungsten's rows are shifted by half in a slightly squarer pattern.
const COLS = [...range(17, (i) => ({ x: (i - 8) * 31.1, cu: 0, row: 44, odd: i % 2 })), ...[-1, 1].flatMap((s) => range(21, (i) => ({ x: s * (283 + i * 34.6), cu: 1, row: 40, odd: i % 2 })))].sort((a, b) => a.x - b.x);
const NODES = range(4, (p) => COLS.map((c, i) => i).filter((i) => !COLS[i].cu || i % 4 === p || i === 0 || i === COLS.length - 1)); // where an electron can hit: every column of tungsten, one in four of copper
const count = tally();
/** An atom. Cold it is a ball lit from the upper left, like every other solid. Hot it gives off its own light: brightest in the middle, no dark side. */
function atom(g, K, c, hot, light, kick) {
  const sun = (x) => mix(K.vermilion, K.charge, x), heat = (cold, end) => (hot < 0.45 ? mix(cold, K.vermilion, hot / 0.45) : mix(K.vermilion, end, (hot - 0.45) / 0.55)), I = K.iron; // gray, then dull red, then orange
  if (hot > 0.3) g.glow(c, R * 2.3, light, 0.34 * hot + 0.3 * kick);
  g.circle(c, R, { fill: g.radial(c, R * 1.02, [[0, heat(shade(I, 0.45), shade(sun(0.8), 0.6))], [0.35, heat(shade(I, 0.08), shade(sun(0.66), 0.2 + 0.4 * kick))], [0.8, heat(shade(I, -0.3), sun(0.36 + 0.2 * kick))], [1, heat(shade(I, -0.42), sun(0.12))]], [c[0] - R * 0.36 * (1 - hot), c[1] - R * 0.42 * (1 - hot)]), stroke: mix(K.edge, shade(K.vermilion, -0.62), hot), width: 1 });
  if (R / g.px > 10) g.line([[[c[0] - R * 0.3, c[1]], [c[0] + R * 0.3, c[1]]], [[c[0], c[1] - R * 0.3], [c[0], c[1] + R * 0.3]]], { stroke: K.edge, thick: R * 0.11, alpha: 0.6 });
}

export default {
  ask: "Why does the wire in a lamp glow while the wires that feed it stay cool?",
  live: true, still: 1.4,
  opening: { from: -700, to: 700, flow: 1, wide: 1, trail: 0, temp: 0, halo: 1 },
  frame: [-600, -250, 1200, 500], tall: [-190, -400, 380, 620],
  title: { set: { from: -420, to: 96 }, frame: [-505, -235, 900, 470], tall: [-172, -430, 344, 610], room: [0, 0, 1, 0.8] },
  beats: [
    { say: "Thick copper wire feeds a thin tungsten wire, like the one in a lamp. The same current runs through all of it. Only the thin part glows.", set: { from: -500, to: -500 }, frame: [-560, -230, 1120, 460], tall: [-190, -420, 380, 640], at: "bl" },
    { say: "Open up the copper. Its atoms sit in rows and stay put. Loose electrons wander between them, about one for every atom.", set: { from: -900, to: -330, flow: 0 }, frame: [-800, -172, 400, 336], tall: [-165, -760, 330, 410], at: "bl" },
    { say: "Now push. Each electron speeds up until it bumps into an atom that has shaken out of line, and the atom shakes harder. The harder its atoms shake, the hotter the wire.", set: { trail: 1 }, frame: [-560, 34, 200, 128], tall: [22, -590, 140, 190], at: "bl" },
    { say: "The thin wire has to pass the same number every second. So it takes a harder push, and the electrons hand over more energy on the way.", set: { trail: 0.6 }, frame: [-450, -185, 480, 300], tall: [-162, -450, 324, 470], at: "tr", room: [0, 0.06, 1, 1], tallRoom: [0, 0.19, 1, 1] },
    { say: "Bump after bump, the tungsten atoms shake until they glow.", size: "l", set: { trail: 0.6, halo: 0.5 }, frame: [-190, -76, 380, 150], tall: [-78, -130, 156, 240], at: "bl", room: [0, 0.06, 1, 0.64] },
    { say: "Resistance is how much push a wire takes to pass the same current. Wide copper takes hardly any, so little of it turns to heat. Thin tungsten takes a lot, and it glows.", set: { trail: 0.4 }, frame: [-20, -170, 560, 340], tall: [-172, 40, 344, 540], at: "br" },
  ],
  play: { say: "Squeeze the thin wire. The same number of electrons has to get through, so it takes more push and makes more heat. Find where it melts.", set: { from: -390, to: 390, temp: 1 }, frame: [-470, -235, 940, 470], tall: [-238, -390, 476, 690], at: "bl" },
  handles: [{ key: "wide", min: 0.6, max: 2.45, label: "Width of the thin wire", from: 7, value: (s) => { const T = kelvin(s.wide); return T >= MELT ? "Melted. No current runs" : `${Math.round(s.wide * 100)} percent as wide as in a lamp, ${(Math.round((T - 273) / 20) * 20).toLocaleString("en-US")} °C`; }, at: (s, env) => (env.tall ? [-HT * s.wide, 128] : [128, -HT * s.wide]) }],
  draw(g, s, env) {
    const { look: K, t, tall, view } = env, P = tall ? (x, y) => [y, x] : (x, y) => [x, y], w = s.wide, sees = (p, m) => p[0] > view[0] - m && p[0] < view[2] + m && p[1] > view[1] - m && p[1] < view[3] + m;
    const blown = clamp((WMELT + 0.006 - w) / 0.012), flow = s.flow * (1 - blown), T = Math.min(kelvin(w), MELT), lit = s.flow * lerp(clamp((T - 800) / 1900) ** 0.7, 0.16, blown), white = clamp((T - 2700) / 1000) * (1 - blown) * s.flow;
    const hot = shade(ember(K, lit), 0.4 * white), light = mix(K.vermilion, K.charge, 0.42), rate = 6.4 * flow, [run] = count(t, [rate], env.thumb);
    // ---- room in the metal, measured from the middle. Even spacing in room is even spacing of electrons
    const dx = 5, B = [0]; for (let x = dx; x <= END; x += dx) B.push(B.at(-1) + dx * (half(x, w) + half(x - dx, w)));
    const room = (x) => { const a = Math.min(Math.abs(x) / dx, B.length - 1), i = Math.min(Math.floor(a), B.length - 2); return Math.sign(x) * lerp(B[i], B[i + 1], a - i); };
    const place = (q) => { const a = Math.abs(q); let lo = 0, hi = B.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B[m] <= a) lo = m; else hi = m; } return Math.sign(q) * dx * (lo + clamp((a - B[lo]) / (B[hi] - B[lo] || 1))); };
    // ---- light around the hot part
    if (lit > 0.01) for (const x of [-220, -110, 0, 110, 220]) if (sees(P(x, 0), 260)) g.glow(P(x, 0), (270 + 40 * white) * s.halo, light, (0.29 + 0.1 * white) * lit);
    const edge = (x0, x1, sg) => range(Math.max(2, Math.ceil((x1 - x0) / 8) + 1), (i, _, n = Math.max(2, Math.ceil((x1 - x0) / 8) + 1)) => { const x = lerp(x0, x1, i / (n - 1)); return P(x, sg * half(x, w)); });
    const body = (x0, x1) => [...edge(x0, x1, -1), ...edge(x0, x1, 1).reverse()], parts = Math.min(half(0, w), 1) < 0.6 ? [[-END, 0], [0, END]] : [[-END, END]];
    const cuIn = mix(shade(K.copper, -0.62), K.edge, 0.5), wIn = mix(shade(K.iron, -0.74), mix(shade(K.vermilion, -0.6), K.edge, 0.4), lit * 0.95);
    for (const [a, b] of parts) g.poly(body(a, b), { fill: g.linear(P(-330, 0), P(330, 0), [[0, cuIn], [0.09, cuIn], [0.105, wIn], [0.895, wIn], [0.91, cuIn], [1, cuIn]]) });
    // ---- electrons, each on its way from one atom to the next
    const N = 2 * Math.ceil((HC * 2 * END) / AREA), kicks = new Map(), list = [], open = [s.from - 40, s.to + 40];
    const meet = (i, c, base) => { // where electron i strikes column c: the top or foot of the nearest atom
      const C = COLS[c], h = half(C.x, w), y = clamp(base + 0.55 * (hash(i * 7 + 5, c) - 0.5), -1, 1) * Math.max(0, h - 20), off = C.odd * 0.5; let q = Math.round(y / C.row - off), ya = (q + off) * C.row; if (Math.abs(ya) > h - 8) { q -= Math.sign(ya); ya = (q + off) * C.row; }
      let sg = hash(i + 11, c * 3) < 0.5 ? -1 : 1; if (Math.abs(ya + sg * (R + r)) > h - r) sg = ya > 0 ? -1 : 1; return { at: [C.x - 0.3 * (R + r), ya + sg * 0.95 * (R + r)], sg, key: c * 100 + q + 50 };
    };
    for (let i = 0; i < N; i++) {
      const A = (mod(i + run, N) - N / 2) * AREA; if (Math.abs(A) > B.at(-1) - 1) continue;
      const x = place(A); if (x < open[0] - 90 || x > open[1] + 90 || !sees(P(x, 0), 330)) continue;
      const nodes = NODES[i % 4]; let j = 1; while (j < nodes.length - 1 && COLS[nodes[j]].x < x) j++;
      const base = 2 * mod(i * 0.61803 + 0.2, 1) - 1, a = meet(i, nodes[j - 1], base), b = meet(i, nodes[j], base), A0 = room(COLS[nodes[j - 1]].x), A1 = room(COLS[nodes[j]].x), u = clamp((A - A0) / (A1 - A0 || 1));
      const go = (v) => { const e = 0.28 * v + 0.72 * v * v; return [lerp(a.at[0], b.at[0], e), lerp(a.at[1], b.at[1], e) + a.sg * 7 * Math.sin(Math.PI * e)]; }, p = go(u), idle = 1 - 0.75 * flow;
      p[0] += 5 * idle * Math.sin(t * (1.9 + hash(i, 1)) + i); p[1] += 5 * idle * Math.sin(t * (2.3 + hash(i, 2)) + i * 2.4);
      list.push({ i, p, go, u }); if (rate > 0.1) { const since = (u * (A1 - A0)) / AREA / rate, k = Math.exp(-since * 5) * flow; if (k > (kicks.get(a.key) ?? 0)) kicks.set(a.key, k); }
    }
    // ---- atoms, shaking: the faster the electrons are driven, the harder each blow (hard)
    for (const sg of [0]) for (const [a, b] of parts) g.with({ clip: body(a, b) }, () => COLS.forEach((C, c) => {
      if (C.x < open[0] || C.x > open[1] || C.x < a - 20 || C.x > b + 20 || !sees(P(C.x, 0), 200)) return; const h = half(C.x, w), off = C.odd * 0.5;
      for (let q = -5; q <= 5; q++) {
        const y = (q + off) * C.row; if (Math.abs(y) > h + 4 || h < 6) continue; const id = c * 100 + q + 50, kick = kicks.get(id) ?? 0, hard = clamp(HT / h, 0.35, 1.7), amp = (C.cu ? 0.35 * s.flow : 2.5 * lit + 1.5 * white) + 3.6 * hard * kick, f = 21 + 9 * hash(id, 4);
        const p = P(C.x + amp * Math.sin(t * f + id), y + amp * Math.sin(t * f * 1.13 + id * 1.7)); if (!sees(p, R + 4)) continue;
        if (C.cu) ion(g, K, p, R, { hot: 0.8 * hard * kick }); else atom(g, K, p, clamp(lit + 0.2 * white), light, lit * kick);
      }
    }));
    // ---- the last hop of each electron, then the electrons
    if (s.trail > 0.01) for (const { go, u, p } of list) if (u > 0.05 && sees(P(...p), 120)) g.line([...range(10, (n) => P(...go((n / 10) * u))), P(...p)], { stroke: mix(K.charge, K.vermilion, 0.25), thick: 1.5, alpha: 0.5 * s.trail, cap: "round" });
    for (const { p } of list) if (sees(P(...p), 20)) electron(g, K, P(...p), r, { glow: 0.7, a: 1, sign: true });
    // ---- the cut edges, and the skin where the wire is still whole
    const lip = (x0, x1, col) => { if (x1 - x0 < 1) return; for (const sg of [-1, 1]) g.line(edge(x0, x1, sg), { stroke: K.edge, thick: 6.5 }).line(edge(x0, x1, sg), { stroke: sg < 0 ? shade(col, 0.18) : shade(col, -0.22), thick: 4 }); };
    const wCol = mix(K.iron, hot, clamp(lit * 1.6)), gapped = parts.length > 1 ? 34 * phase(WMELT - w, 0.004, 0.13) + 1 : 0;
    lip(Math.max(s.from, -END), Math.min(s.to, -SEAM), K.copper); lip(Math.max(s.from, SEAM), Math.min(s.to, END), K.copper);
    if (gapped) { lip(Math.max(s.from, -SEAM), Math.min(s.to, -gapped), wCol); lip(Math.max(s.from, gapped), Math.min(s.to, SEAM), wCol); } else lip(Math.max(s.from, -SEAM), Math.min(s.to, SEAM), wCol);
    const skin = (x0, x1, col, round, metal) => { // a stack of ever narrower, ever lighter bands makes it round
      if (x1 - x0 < 0.5) return; const bow = (x, k, on) => (on ? range(25, (i) => { const y = Math.cos((i / 24) * Math.PI), X = x + 0.17 * half(x, w) * Math.sqrt(Math.max(0, 1 - y * y)); return P(X, half(X, w) * y * k); }) : [P(x, half(x, w) * k), P(x, -half(x, w) * k)]);
      const F = [[1, -0.52], [0.93, -0.36], [0.84, -0.22], [0.73, -0.08], [0.6, 0.04], [0.46, 0.14], [0.32, 0.24], [0.18, 0.36]], n = Math.max(2, Math.ceil((x1 - x0) / 7) + 1);
      const own = metal ? 0 : lit, lean = -0.42 * (1 - 0.8 * own); // hot metal is lit by itself, evenly from the middle out
      for (const [k, tone] of F) { const at = (x, sg) => { const h = half(x, w), m = lean * h * (1 - k); return P(x, m + sg * h * k); }, from = (sg) => { const m = lean * (1 - k); return round[0] ? x0 + 0.17 * half(x0, w) * Math.sqrt(Math.max(0, 1 - (m + sg * k) ** 2)) : x0; }, up = range(n, (i) => at(lerp(from(-1), x1, i / (n - 1)), -1)), dn = range(n, (i) => at(lerp(x1, from(1), i / (n - 1)), 1));
        const h1 = half(x1, w), h0 = half(x0, w), cap = (x, h, a, b, on) => (on ? range(25, (i) => { const y = Math.cos((i / 24) * Math.PI) * (a > 0 ? -1 : 1), m = lean * h * (1 - k), v = (m + y * h * k) / h, X = x + 0.17 * h * Math.sqrt(Math.max(0, 1 - v * v)); return P(X, v * half(X, w)); }) : []);
        const shape = [...up, ...cap(x1, h1, 1, 0, round[1]), ...dn, ...(round[0] ? cap(x0, h0, 1, 0, true).reverse() : [])];
        g.poly(shape, { fill: metal ? shade(col, tone) : mix(shade(col, tone * 0.7), shade(mix(K.vermilion, K.charge, lerp(0.86, 0.3, k)), lerp(0.62, 0.02, k)), own ** 1.5), stroke: k === 1 ? K.edge : undefined, width: 1.4 }); }
      if (round[1]) g.line(cap2(x1), { stroke: shade(col, 0.5), width: 1.6, alpha: 0.8 }); if (round[0]) g.line(cap2(x0), { stroke: shade(col, 0.5), width: 1.6, alpha: 0.8 });
      function cap2(x) { return bow(x, 1, true); }
    };
    const shut = s.to - s.from < 1, f = shut ? END : s.from, o = Math.max(s.to, f);
    skin(Math.max(-SEAM - 4, -END), shut ? SEAM + 36 : Math.min(f, SEAM), wCol, [false, f < SEAM && o > f + 1], false); skin(Math.max(o, -SEAM), SEAM + 36, wCol, [o > -SEAM && o > f + 1, false], false);
    skin(-END, Math.min(f, -SEAM), K.copper, [false, f >= -SEAM || o > f + 1], true); if (o < -SEAM) skin(Math.max(o, -END), -SEAM, K.copper, [o > f + 1, true], true); skin(shut ? SEAM : Math.max(o, SEAM), END, K.copper, [true, false], true);
    if (lit > 0.01) for (const x of [-180, -90, 0, 90, 180]) if (sees(P(x, 0), 150)) g.glow(P(x, 0), 150, shade(light, 0.2), 0.12 * lit * s.halo);
    if (s.temp > 0.01) g.label(blown > 0.5 ? "Melted" : `${(Math.round((T - 273) / 20) * 20).toLocaleString("en-US")} °C`, tall ? [-196, 0] : [0, -192], { size: tall ? 16 : 21, bold: true, alpha: s.temp });
  },
  notes: {
    answer: "Moving electrons keep bumping into atoms that have shaken out of line, and leave them shaking harder. The harder they shake, the hotter the wire. The thin tungsten wire has to pass as many electrons each second as the thick copper. That takes a harder push, so more energy turns to heat there every second. It gets hot enough to glow, and the copper stays cool.",
    meet: [["[A toaster](/objects/toaster)", "Its ribbons are nichrome, an alloy that resists about 60 times as much as copper of the same size. They glow while the cord stays cool."], ["A fuse", "A thin strip of metal made to melt first. When too much current flows, it opens the loop before the wires in the wall get hot."], ["A coiled extension cord", "A long thin cord warms up when it carries a lot of current. Coiled up it can't shed the heat and may catch fire, so the label says to unroll it. An electric heater should never run on one at all."], ["Mercury in 1911", "Heike Kamerlingh Onnes cooled it to about −269 °C and its resistance vanished. It was the first superconductor."]],
    number: ["14×", "How much more a tungsten filament resists at 2,400 °C than at room temperature. Atoms that already shake are harder to get past."],
    wrong: ["Resistance uses up the current, so less comes out of the thin wire.", "The same number of electrons leaves the thin wire as enters it. They hand over energy, and none of them is lost."],
    about: { name: "Electrical resistance and conductance", wiki: "https://en.wikipedia.org/wiki/Electrical_resistance_and_conductance" }, see: ["electricity/circuit", "electricity/series-and-parallel", "chemistry/crystal-lattice"],
  },
};
