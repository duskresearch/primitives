// A river seen from straight above, wandering across its valley. Nothing here is drawn by hand: every course is worked out from the one before, by the rule that water cuts hardest on the outside of a bend.
import { along, clamp, hash, lerp, noise2, phase, range, smooth, spread, TAU, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { river, strata } from "./parts.mjs";

// ---- The river model (Howard and Knutson, 1984). Each stretch of bank moves outward at a speed set by how sharply the river bends there and just upstream.
const WIDE = 20, STEP = 10, TOP = -900, END = 900, STEPS = 620, KEEP = 5, REACH = 26, APART = 450; // no two bends come near each other in the first 450 steps, so nobody has to look
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const root = (x, y) => Math.sqrt(x * x + y * y);
function evolve() { // plain arrays of numbers, used over and over, because this runs while the page opens
  const many = 1600, row = () => new Float64Array(many), K = row(), L = row(), M = row(), S = row(); let X = row(), Y = row(), U = row(), V = row(), n = 0;
  for (let y = TOP; y <= END; y += STEP) { let x = 0; for (let k = 0; k < 9; k++) x += 5 * (hash(k, 3) - 0.5) * Math.sin((y - TOP) / (60 + 38 * k) + hash(k, 4) * TAU); X[n] = x * Math.min(1, (y - TOP) / 200) * Math.min(1, (END - y) / 200); Y[n++] = y; }
  const points = (a, b) => { const P = new Array(b - a); for (let i = a; i < b; i++) P[i - a] = [X[i], Y[i]]; return P; }, frames = [points(0, n)], cuts = [], close = WIDE * 1.1;
  for (let t = 1; t <= STEPS; t++) {
    let long = 0; for (let i = 1; i < n; i++) L[i] = root(X[i - 1] - X[i], Y[i - 1] - Y[i]);
    for (let i = 1; i < n - 1; i++) { M[i] = root(X[i + 1] - X[i - 1], Y[i + 1] - Y[i - 1]) || 1; K[i] = (2 * ((X[i] - X[i - 1]) * (Y[i + 1] - Y[i]) - (Y[i] - Y[i - 1]) * (X[i + 1] - X[i]))) / (L[i] * L[i + 1] * M[i] || 1); long += L[i]; }
    const slow = (long / (END - TOP)) ** (-2 / 3); let acc = 0, wt = 0; // a winding river is less steep, so it works more slowly
    U[0] = X[0]; V[0] = Y[0]; U[n - 1] = X[n - 1]; V[n - 1] = Y[n - 1];
    for (let i = 1; i < n - 1; i++) { const e = Math.exp(-L[i] / REACH); acc = acc * e + K[i] * L[i]; wt = wt * e + L[i]; const R = (((2.5 * acc) / wt - K[i]) * WIDE * 2 * slow * Math.min(1, i / 14, (n - 1 - i) / 14)) / M[i]; U[i] = X[i] + (Y[i + 1] - Y[i - 1]) * R; V[i] = Y[i] - (X[i + 1] - X[i - 1]) * R; }
    [X, U] = [U, X]; [Y, V] = [V, Y];
    if (t % KEEP === 0 && t > APART) for (let i = 0; i < n; i++) for (let j = i + 7; j < n; j++) { const d = root(X[i] - X[j], Y[i] - Y[j]); if (d < close) { cuts.push({ f: t / KEEP, loop: points(i, j + 1) }); X.copyWithin(i + 1, j, n); Y.copyWithin(i + 1, j, n); n -= j - i - 1; break; } j += Math.max(0, Math.floor((d - close) / (STEP * 1.4)) - 1); } // two bends touch: the river takes the short way
    S[0] = 0; for (let i = 1; i < n; i++) S[i] = S[i - 1] + root(X[i] - X[i - 1], Y[i] - Y[i - 1]);
    const all = S[n - 1], m = Math.round(all / STEP); for (let i = 0, j = 0; i <= m; i++) { const s = (all * i) / m; while (j < n - 2 && S[j + 1] < s) j++; const u = (s - S[j]) / (S[j + 1] - S[j] || 1); U[i] = X[j] + (X[j + 1] - X[j]) * u; V[i] = Y[j] + (Y[j + 1] - Y[j]) * u; }
    n = m + 1; X[0] = U[0]; Y[0] = V[0]; X[m] = U[m]; Y[m] = V[m]; for (let i = 1; i < m; i++) { X[i] = U[i] * 0.94 + 0.03 * (U[i - 1] + U[i + 1]); Y[i] = V[i] * 0.94 + 0.03 * (V[i - 1] + V[i + 1]); }
    if (t % KEEP === 0) frames.push(points(0, n));
  }
  return { frames, cuts };
}
const { frames: F, cuts: CUTS } = evolve(), LAST = F.length - 1, CUT = CUTS[0], AT = CUT.f / LAST; // AT: when the loop we follow is cut off, on a clock from 0 to 1
const isCut = new Set(CUTS.map((c) => c.f));
/** A course as m points, evenly spaced and rounded. */
const spot = (P, u) => { const n = P.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n, i + 2)], q = f * f, h = q * f, a = 0.5 * (2 * q - f - h), b = 0.5 * (2 - 5 * q + 3 * h), c = 0.5 * (f + 4 * q - 3 * h), d = 0.5 * (h - q); return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]; };
const course = (time, m) => { const x = clamp(time) * LAST, i = Math.min(LAST - 1, Math.floor(x)), k = isCut.has(i + 1) ? 0 : x - i; return range(m + 1, (j) => { const a = spot(F[i], j / m); if (!k) return a; const b = spot(F[i + 1], j / m); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }); };
const kept = [], shape = (f) => (kept[f] ??= (() => { const P = F[f], m = Math.round(P.length * 1.5); return range(m + 1, (j) => spot(P, j / m)); })()); // worked out when it is first drawn
// ---- The bend to follow: its outermost point at every moment, traced back from the loop that is cut off
const APEX = (() => { const L = CUT.loop, neck = L[0], out = []; let a = L.reduce((p, q) => (len(q, neck) > len(p, neck) ? q : p)); const dir = Math.sign(a[0] - neck[0]); for (let f = CUT.f - 1; f >= 0; f--) { let best = null; const P = F[f], m = Math.round(P.length * 1.5); for (let j = 0; j <= m; j++) { const q = P[Math.floor((j / m) * (P.length - 1))]; if (Math.abs(q[0] - a[0]) > 60 || Math.abs(q[1] - a[1]) > 60) continue; const p = spot(P, j / m); if (len(p, a) < 34 && (!best || (p[0] - best[0]) * dir > 0)) best = p; } a = best ?? a; out[f] = a; } for (let k = 0; k < 6; k++) for (let f = 1; f < CUT.f - 1; f++) out[f] = [(out[f - 1][0] + out[f][0] * 2 + out[f + 1][0]) / 4, (out[f - 1][1] + out[f][1] * 2 + out[f + 1][1]) / 4]; return out; })();
const apexAt = (time) => { const x = clamp(time * LAST, 0, CUT.f - 1.001), i = Math.floor(x); return [lerp(APEX[i][0], APEX[i + 1][0], x - i), lerp(APEX[i][1], APEX[i + 1][1], x - i)]; };
const OUT = Math.sign(APEX[CUT.f - 1][0] - CUT.loop[0][0]); // which side is outside
// ---- The woods, worked out for the first picture that needs them: when the river first reaches each patch of ground, and when it last leaves
let grown; const trees = () => (grown ??= plant());
function plant() {
  const CELL = 8, GX = 100, GY = 150, FIRST = new Float32Array(GX * GY).fill(9), GONE = new Float32Array(GX * GY).fill(-1), cellAt = (x, y) => Math.floor(x / CELL + GX / 2) + GX * Math.floor(y / CELL + GY / 2);
  const near = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i * i + j * j <= 6) near.push(i + GX * j);
  F.forEach((_, f) => { let last = NaN; for (const [x, y] of shape(f)) { const at = cellAt(x, y); if (at === last) continue; last = at; for (const d of near) { const c = at + d; if (c < 0 || c >= GX * GY) continue; if (f / LAST < FIRST[c]) FIRST[c] = f / LAST; if (f / LAST > GONE[c]) GONE[c] = f / LAST; } } });
  const wet = (x, y) => CUTS.some((c) => c.loop.some((p) => root(p[0] - x, p[1] - y) < WIDE * 0.75)); // no tree stands in the lake
  const TREES = range(46 * 74, (k) => { const i = k % 46, j = Math.floor(k / 46), x = (i - 22.5) * 14.5 + 6.5 * spread(k, 1), y = (j - 36.5) * 14.5 + 6.5 * spread(k, 2), c = cellAt(x, y), wood = noise2(x / 90, y / 90, 8) + 0.55 * noise2(x / 34, y / 34, 9), edge = clamp((262 - Math.abs(x + 8)) / 70); return { x, y, r: 4.6 + 3.2 * hash(k, 3), first: FIRST[c] ?? 9, gone: GONE[c] ?? -1, h: hash(k, 4), on: hash(k, 5) < edge * (0.5 + 0.75 * wood), again: hash(k, 6) < 0.13 && !wet(x, y) }; }).filter((d) => d.on);
  const [ax, ay] = apexAt(0.4); for (let i = 0; i < 40; i++) { const x = ax + OUT * (24 + 15 * (i % 4) + 7 * hash(i, 161)), y = ay + (Math.floor(i / 4) - 4.5) * 15 + 7 * spread(i, 162), c = cellAt(x, y); if (hash(i, 163) < 0.68 && TREES.every((d) => Math.hypot(d.x - x, d.y - y) > 10)) TREES.push({ x, y, r: 4.8 + 3 * hash(i, 164), first: FIRST[c], gone: GONE[c], h: hash(i, 165), again: i % 7 === 0 && !wet(x, y) }); } // woods beside the bend we look at closely
  return TREES;
}

// ---- Where the bend is cut open, and the shape of its bed: shallow on the inside, deepest near the outer bank
const T1 = 0.4, C = apexAt(T1), DEPTH = 13, bed = (n) => (n < -0.5 || n > 0.5 ? 0 : n < 0.27 ? DEPTH * smooth((n + 0.5) / 0.77) ** 1.15 : DEPTH * Math.sqrt(Math.max(0, 1 - ((n - 0.27) / 0.23) ** 4)));
const BANDS = [[14, "soil"], [22, "sandstone"], [30, "conglomerate"], [60, "shale"], [120, "limestone"]];

export default {
  ask: "Why don't rivers on flat land stay straight?",
  live: true, still: 3,
  opening: { time: 0.2, flow: 0, cut: 0, now: 1 },
  frame: [-215, -330, 430, 680], tall: [-190, -330, 380, 640],
  title: { set: { time: 1 }, frame: [-215, -400, 430, 430], tall: [-195, -400, 390, 540], at: "bl", room: [0.38, 0, 1.06, 1] },
  beats: [
    { say: "This river runs almost straight. A stone here, a fallen tree there, and it has a few faint bends.", at: "l", frame: [-260, -400, 520, 560], tall: [-170, -420, 340, 560], set: { time: 0.17 } },
    { say: "In a bend the water swings wide, like people in a turning car. Long streaks are fast water, on the outside. Short ones are slow water, on the inside.", at: "bl", frame: [C[0] - 62, C[1] - 48, 124, 84], tall: [C[0] - 40, C[1] - 56, 74, 104], set: { time: T1, flow: 1 } },
    { say: "Cut the bend open. On the outside the water is deep and fast, and it digs under the bank until the bank falls in. On the inside it is shallow and slow. It drops its sand there and builds a beach.", at: "bl", frame: [C[0] - 34, C[1] - 17, 62, 41], tall: [C[0] - 21, C[1] - 22, 39, 47], set: { time: T1, flow: 1, cut: 1 } },
    { say: "One bank loses land and the other gains it. The river stays as wide as it was, but it moves sideways. The pale bands are beaches it left behind.", at: "br", frame: [C[0] - 120, C[1] - 92, 250, 190], tall: [C[0] - 98, C[1] - 100, 170, 210], set: { time: 0.6 } },
    { say: "In a sharper bend the water usually cuts harder. Bends grow into loops.", at: "l", size: "l", frame: [-240, -400, 480, 570], tall: [-200, -400, 400, 600], set: { time: AT - 0.035 } },
    { say: "Two bends meet, and in a flood the river takes the shortcut.", at: "br", frame: [CUT.loop[0][0] - 150, CUT.loop[0][1] - 74, 230, 150], tall: [CUT.loop[0][0] - 100, CUT.loop[0][1] - 92, 150, 190], set: { time: AT + 0.05, flow: 1 } },
    { say: "The old loop is left as a curved lake. But the shortcut has bends of its own, and fast water cuts the outside of every bend. Each small one makes itself bigger, and a new loop begins.", at: "r", frame: [-250, -400, 480, 570], tall: [-200, -400, 400, 600], set: { time: 1 } },
  ],
  play: { say: "Pull the bend outward and the years run by. Keep going until the loop closes on itself.", at: "l", frame: [-225, -385, 450, 450], tall: [-210, -400, 400, 520], set: { time: AT * 0.8 } },
  handles: [{ key: "time", min: 0.3, max: AT + 0.05, label: "How far the bend has grown", value: (s) => (s.time < AT ? `The bend reaches ${Math.max(1, Math.round(Math.abs(apexAt(s.time)[0] - CUT.loop[0][0]) / WIDE))} river widths out to the side` : "The loop is cut off and left as a lake, and the river runs past it"), from: 8, at: (s) => apexAt(s.time) }],
  thumb: 0, strip: [1, 3, 5, 7],

  draw(g, s, env) {
    const { look, t = 0 } = env, time = lerp(T1, s.time, phase(1 - s.cut, 0.35, 1)), f = time * LAST, see = env.view, zoom = clamp((0.34 - g.px) / 0.2), m = g.px < 0.2 ? 1300 : 900;
    const P = course(time, m), sand = mix(look.cream, look.ochre, 0.2), tones = [mix(look.cream, look.ochre, 0.16), look.ochre, mix(look.rust, look.ochre, 0.12), mix(look.slate, look.cream, 0.28), mix(look.cream, look.rust, 0.3), mix(look.moss, look.ochre, 0.22), shade(look.cream, 0.1), mix(look.rust, look.basalt, 0.26)];
    // how sharply it bends, felt from a little way upstream, and the way across the river at each point. Plus means the outside is on the right as you go down the page.
    const D = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(m, i + 1)], l = len(a, b) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), B = new Float64Array(m + 1); { let acc = 0; for (let i = 1; i < m; i++) { const l = len(P[i], P[i - 1]) || 1, e = Math.exp(-l / REACH), k = (D[i][0] * D[i - 1][1] - D[i][1] * D[i - 1][0]) / l; acc = acc * e + k * (1 - e); B[i] = Math.tanh(-acc * 46); } }
    const across = (i, n) => [P[i][0] + D[i][0] * n * WIDE, P[i][1] + D[i][1] * n * WIDE], isIn = (p, r) => p[0] > see[0] - r && p[0] < see[2] + r && p[1] > see[1] - r && p[1] < see[3] + r;

    const map = () => {
      // ---- the old courses, oldest first
      for (let c = 16, k = 0; c < f; c += 8, k++) { const L = shape(c); const fine = [c - 6, c - 4, c - 2].filter((v) => v > 40); if (fine.length) g.line(fine.map(shape), { stroke: look.edge, width: 0.7, alpha: 0.24 }); g.line(L, { stroke: look.edge, thick: WIDE + 1.6 * Math.max(g.px, 0.12), alpha: 0.5 }).line(L, { stroke: tones[(k * 3 + 1) % 8], thick: WIDE }); }
      // ---- the beach: where the river ran in the last few years, painted oldest first, so each band shows as a crescent on the inside of a bend
      const now = Math.floor(f / 1.5); for (let k = 11; k >= 0; k--) { const c = now - k; if (c < 1) continue; const age = f / 1.5 - c, L = course((c * 1.5) / LAST, 700), fade = clamp((11 - age) / 4); g.with({ alpha: fade }, () => g.line(L, { stroke: mix(look.rust, look.ochre, 0.35), thick: WIDE + 1.5 * Math.min(g.px, 0.5) }).line(L, { stroke: c % 2 ? sand : shade(sand, 0.34), thick: WIDE })); }
      // ---- loops that were cut off, slowly filling in
      for (const c of CUTS) if (f >= c.f) { const age = clamp((f - c.f) / (LAST - CUT.f)), n = 96, trim = 0.012 + 0.05 * phase(age, 0, 0.4), at = (i) => 0.5 - 0.5 * Math.cos((Math.PI * i) / n), L = range(n + 1, (i) => spot(c.loop, lerp(trim, 1 - trim, at(i)))), w = (u) => WIDE * (0.99 - 0.2 * age) * Math.sqrt(clamp(1 - (1 - clamp(Math.min(u, 1 - u) * 13)) ** 2 * phase(age, 0, 0.2))), side = (q) => L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(n, i + 1)], l = len(a, b) || 1, h = (w(at(i)) / 2) * q; return [p[0] + ((b[1] - a[1]) / l) * h, p[1] - ((b[0] - a[0]) / l) * h]; }), sh = [...side(1), ...side(-1).reverse()]; g.line(L, { stroke: sand, thick: WIDE * 1.4 }).poly(sh, { fill: mix(shade(look.sea, 0.1), mix(look.sea, look.moss, 0.42), age), stroke: look.edge, width: 1.3 }); g.line(L.filter((_, i) => at(i) > 0.075 && at(i) < 0.925), { stroke: shade(look.sea, -0.25), thick: WIDE * 0.34, alpha: 0.4, cap: "round" }); }
      // ---- woods. The river takes trees from the outer bank, and young ones come up on the beaches.
      const wood = mix(look.moss, look.basalt, 0.3), leaf = mix(look.moss, look.ochre, 0.12), seen = []; for (const d of trees()) { if (!isIn([d.x, d.y], 14)) continue; const young = d.again ? clamp((time - d.gone - 0.05) * 5) * 0.72 : 0, a = d.first < 2 ? smooth(clamp((d.first - time) * 60)) : 1, r = d.r * Math.max(a, young); if (r > 0.3) seen.push([d, r]); }
      g.poly(seen.map(([d, r]) => { const n = r / g.px > 9 ? 28 : 10; return range(n, (i) => { const a = (i / n) * TAU, q = r * (1.04 + (n > 10 ? 0.09 * Math.cos(a * 7 + d.h * 9) : 0)); return [d.x + r * 0.5 + q * Math.cos(a), d.y + r * 0.62 + q * Math.sin(a)]; }); }), { fill: look.shadow, alpha: 0.42 });
      for (const [d, r] of seen) { const lobes = r / g.px > 9 ? range(28, (i) => { const a = (i / 28) * TAU, q = r * (1 + 0.09 * Math.cos(a * 7 + d.h * 9)); return [d.x + q * Math.cos(a), d.y + q * Math.sin(a)]; }) : null, c = mix(wood, leaf, 0.75 * d.h); lobes ? g.poly(lobes, { fill: c, stroke: look.edge, width: 1.1 }) : g.circle([d.x, d.y], r, { fill: c, stroke: look.edge, width: 0.8 }); g.circle([d.x - r * 0.24, d.y - r * 0.28], r * 0.56, { fill: mix(leaf, look.cream, 0.1 + 0.2 * d.h), alpha: 0.75 }); if (lobes) g.circle([d.x - r * 0.36, d.y - r * 0.42], r * 0.24, { fill: mix(leaf, look.cream, 0.5), alpha: 0.8 }); }
      // ---- the river now: a raw cliff on the outside of each bend, deep dark water beside it, pale shallows inside
      const cliff = (q) => [...P.map((_, i) => across(i, q * 0.47)), ...P.map((_, i) => across(i, q * (0.47 + 0.15 * clamp(B[i] * q * 1.7 - 0.12)))).reverse()];
      g.line(P, { stroke: sand, thick: WIDE * 1.16 }); for (const q of [-1, 1]) g.poly(cliff(q), { fill: mix(look.rust, look.basalt, 0.62), stroke: look.edge, width: 0.9 });
      river(g, look, P, { width: WIDE, t: zoom > 0.6 ? 0 : t * 0.5, bank: null, line: 1.2 });
      const lane = (n, thick, color, a) => g.line(P.map((_, i) => across(i, n * B[i])), { stroke: color, thick: thick * WIDE, alpha: a }); lane(-0.36, 0.26, mix(look.sea, sand, 0.6), 0.55); lane(0.13, 0.66, look.sea, 0.75); lane(0.2, 0.48, shade(look.sea, -0.16), 0.6); lane(0.27, 0.28, shade(look.sea, -0.34), 0.7);
      g.line([P.map((_, i) => across(i, -0.5)), P.map((_, i) => across(i, 0.5))], { stroke: look.edge, width: 1.3 });
      // ---- streaks. Each one is the way the water goes in the same short time, so a long streak is fast water.
      const show = Math.max(zoom, s.flow * zoom); if (show > 0.02) { const lit = shade(look.sea, 0.72), S = [0]; for (let i = 1; i <= m; i++) S.push(S[i - 1] + len(P[i], P[i - 1]));
        for (let q = 0; q < 9; q++) { const n = (q - 4) * 0.103, T = [0]; for (let i = 1; i <= m; i++) T.push(T[i - 1] + (S[i] - S[i - 1]) / Math.max(0.22, 1 + 1.75 * B[i] * n * 2)); const full = T[m], many = Math.round(full / 21), gap = full / many, off = (((t * 7 + 21 * hash(q, 51)) % gap) + gap) % gap; let i = 0; const lines = []; for (let k = 0; k < many; k++) { const a = k * gap + off, b = a + 8.5, L = []; while (i < m && T[i + 1] < a) i++; if (!isIn(P[i], 26)) continue; const put = (v, j) => { const u = clamp((v - T[j]) / (T[j + 1] - T[j] || 1)), p = across(j, n), r = across(Math.min(m, j + 1), n); L.push([lerp(p[0], r[0], u), lerp(p[1], r[1], u)]); }; if (i >= m - 1) break; put(a, i); let j = i; while (j < m - 1 && T[j + 1] < b) { j++; L.push(across(j, n)); } put(Math.min(b, T[j + 1]), j); lines.push(L); } if (lines.length) g.line(lines, { stroke: lit, thick: 0.62, alpha: 0.92 * show, cap: "round" }); } }
    };

    if (s.cut < 0.002) map();
    else { // ---- the ground below the cut slides away toward the reader, and the cut face shows
      const y = C[1], gap = 150 * s.cut ** 2.4, wide = [see[0] - 60, see[2] + 60]; g.with({ clip: [[wide[0], y - 900], [wide[1], y - 900], [wide[1], y], [wide[0], y]] }, map);
      const x0 = C[0] - 150, x1 = C[0] + 150, face = [[x0, y], [x1, y], [x1, y + gap], [x0, y + gap]];
      if (gap > 0.1) g.with({ clip: face }, () => {
        strata(g, look, { layers: BANDS.map(([h, kind]) => ({ kind, h: h * 0.62 })), x0, x1, y, seed: 3, mark: 3.4, step: 3 });
        const inside = -OUT, X = (n) => C[0] + OUT * n * WIDE, hill = (d) => [...range(41, (i) => { const n = -0.5 + i / 40; return [X(n) + inside * d, y + bed(n)]; })]; // the beach: slanting beds, each one an earlier bank of sand
        g.poly([[X(-0.5) + inside * 58, y], ...range(20, (i) => [X(-0.5) + inside * (58 - i * 1.1), y + DEPTH * smooth(i / 19)]), [X(0.27), y + DEPTH], [X(0.27), y]], { fill: sand }); g.line(range(15, (k) => hill(2.6 + k * 3.7).slice(0, 29)), { stroke: mix(look.rust, look.ochre, 0.3), width: 1.2, alpha: 0.75 }); g.line([...range(20, (i) => [X(-0.5) + inside * (58 - i * 1.1), y + DEPTH * smooth(i / 19)]), [X(0.27), y + DEPTH]], { stroke: look.edge, width: 1.1 });
        range(150, (i) => { const u = hash(i, 131), v = hash(i, 132), x = X(-0.45) + inside * (u * 46 - 5), d = DEPTH * (0.06 + 0.86 * v); if (d < bed(clamp(((x - C[0]) * OUT) / WIDE, -0.5, 0.5)) + 0.5) return; g.circle([x, y + d], 0.13 + 0.16 * hash(i, 133), { fill: i % 3 ? mix(look.rust, look.ochre, 0.4) : look.cream, alpha: 0.9 }); });
        // the water, dug under the outer bank
        const wall = through([[0.27, DEPTH], [0.43, DEPTH - 0.15], [0.57, DEPTH - 1.5], [0.655, 9.2], [0.65, 6.8], [0.585, 4.6], [0.515, 3.3], [0.5, 1.9], [0.5, 0]], 8), pool = [[X(-0.5), y], ...range(56, (i) => { const n = -0.5 + (0.77 * i) / 55; return [X(n), y + bed(n)]; }), ...wall.map(([n, d]) => [X(n), y + d])];
        g.poly(pool, { fill: g.linear([X(-0.5), 0], [X(0.5), 0], [[0, mix(look.sea, sand, 0.42)], [0.35, shade(look.sea, 0.1)], [0.8, shade(look.sea, -0.28)], [1, shade(look.sea, -0.38)]]), stroke: look.edge, width: 1.9 }); g.line([[0.78, 0], [0.755, 1.6], [0.79, 2.9], [0.72, 4.8], [0.7, 6.1]].map(([n, d]) => [X(n), y + d]), { stroke: look.edge, thick: 0.2, cap: "round", alpha: 0.9 }); // the overhang has cracked, and goes next
        // water at the top goes to the outside, sinks, and comes back slowly along the bed, sweeping sand up the beach
        const loop = through([[-0.34, 1.5], [-0.05, 1.5], [0.22, 1.7], [0.39, 3.6], [0.4, 7.6], [0.27, 10.4], [0.08, 9.4], [-0.12, 6.6], [-0.3, 3.2], [-0.37, 1.9], [-0.34, 1.5]].map(([n, d]) => [X(n), y + d]), 90); g.line(range(9, (i) => { const u = (((i / 9 + t * 0.055) % 1) + 1) % 1, l = 0.055; return range(7, (k) => along(loop, (u + (k / 6) * l) % 1).p); }).filter((L) => L.every((p, k) => !k || len(p, L[k - 1]) < 3)), { stroke: shade(look.sea, 0.72), thick: 0.42, cap: "round", alpha: 0.95 });
        range(34, (i) => { const u = (((hash(i, 141) + t * (0.05 + 0.03 * hash(i, 142))) % 1) + 1) % 1, n = lerp(0.3, -0.46, u), a = smooth(clamp(u * 8)) * smooth(clamp((1 - u) * 8)); g.circle([X(n), y + bed(n) - 0.35 - 0.7 * hash(i, 143) - 0.5 * Math.abs(Math.sin(u * 17 + i))], (0.22 + 0.2 * hash(i, 144)) * a, { fill: i % 3 ? look.ochre : look.cream, stroke: look.edge, width: 0.6 }); });
        // the bank falls in, a piece at a time
        range(3, (i) => { const u = (((t * 0.09 + i / 3) % 1) + 1) % 1, go = clamp((u - 0.18) / 0.5), size = 2.3 + 0.9 * hash(i, 151), a = smooth(clamp(u * 7)) * smooth(clamp((1 - u) * 6)), x = X(0.5) + OUT * (0.7 - 3.6 * smooth(go) + i * 0.3), z = y + 1.6 + 10 * go * go, turn = -OUT * go * 1.9 + i; g.poly(range(7, (k) => { const q = (k / 7) * TAU + turn, r = size * 0.62 * (0.8 + 0.4 * hash(k + i * 9, 152)) * a; return [x + r * Math.cos(q), z + r * Math.sin(q) * 0.85]; }), { fill: mix(look.rust, look.basalt, 0.5), stroke: look.edge, width: 1.2 }); });
        g.line([[x0, y], [X(-0.5), y]], { stroke: look.edge, width: 2 }).line([[X(0.5), y], [x1, y]], { stroke: look.edge, width: 2 }).line([[X(-0.5), y], [X(0.5), y]], { stroke: look.ice, width: 2 });
      });
      g.with({ at: [0, gap] }, () => g.with({ clip: [[wide[0], y], [wide[1], y], [wide[1], y + 900], [wide[0], y + 900]] }, map)); // moved first and then clipped, so nothing from above the cut hangs over the face
    }
  },
  notes: {
    answer: "On flat, soft land a small bend makes itself bigger. Fast, deep water runs along the outside of the bend and cuts the bank away. Slow, shallow water on the inside drops sand and builds a beach. So the river moves sideways, the bend grows into a loop, called a meander, and in the end a flood may cut straight through its neck.",
    meet: [
      ["A stirred cup of tea", "Stir it and the leaves gather in the middle. The still cup slows the water along the bottom, so that water creeps inward and sweeps them there. In 1926 Albert Einstein used that cup to explain how rivers bend."],
      ["Carter Lake, Iowa", "In 1877 a flood sent the Missouri River through a shortcut. The land inside the loop ended up on the Nebraska side of the river, but it is still part of Iowa. The town on it came later."],
      ["Maps of the Mississippi", "In 1944 the geologist Harold Fisk mapped the river's old courses, one color over another. His maps now hang on walls as art."],
      ["From an airplane window", "Look for curved lakes beside a winding river, and for rows of curved ridges inside each bend. Each ridge was once the beach."],
    ],
    number: ["2 km", "How far the Missouri River moved in the flood of 1877, when it cut off the loop that is now Carter Lake."],
    wrong: ["A river bends because hills and rocks are in its way.", "Rivers bend most on wide, flat land with nothing in the way. A bend starts small and the water makes it grow."],
    about: { name: "Meander", wiki: "https://en.wikipedia.org/wiki/Meander" }, see: ["geology/delta", "motion/centripetal-force", "geology/sedimentary-rock"],
  },
};
