// A hand pump over a deep well, cut open. Every stroke is worked out from the air left in the pipe: it thins, the air outside pushes the water up, and at ten meters the two are even.
import { TAU, clamp, hash, lerp, phase, range, solve, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bend, collar, depth, drop, flap, jet, jetPath, pan, pipe, round, splash, tube, turned, water, wave } from "./parts.mjs";

// ---- In the well, 50 units are a meter. The pump is drawn at twice that size, and the pipe is drawn wide so the water shows.
const M = 50, H = 10.33 * M; // H is the column of water that ordinary air can hold up
const RB = 28, RP = 10, K = (RB / RP) ** 2, S = 64, Y0 = 0.4, TH = 14, YS = 92, YB = -12; // barrel, pipe, how many times wider, stroke, lowest piston, its thickness, height of the spout, floor of the barrel
const STEP = 40, LAST = 24, FOOT = 650, END = 694;
const lift = (w) => Y0 + (S * (1 - Math.cos(Math.PI * w))) / 2; // height of the piston after w half strokes: 0 down, 1 up, 2 down
const memo = new Map(), deep = (d) => Math.round(d * 2) / 2; // the pump is worked out for every centimeter of depth
/** The whole life of the pump for a well d units deep, half stroke by half stroke. Volumes are counted in centimeters of pipe. */
function strokes(d) {
  const key = deep(d); if (memo.has(key)) return memo.get(key);
  const L = key, high = (v) => (v <= L ? v : L + (v - L) / K); let np = L, nb = K * Y0, W = 0, A = 0, out = 0, thru = 0, vf = 0, vp = 0; const list = [];
  for (let i = 0; i <= LAST * STEP; i++) {
    const w = i / STEP, y = lift(w), V = L + K * y, up = Math.ceil(w) % 2 === 1, dead = Math.max(1e-6, L - W); let f = 0, p = 0, q = 0, Pp = W < L ? np / dead : 1 - high(W) / H, Pb = nb / Math.max(1e-3, V - Math.max(L, W));
    if (up && (W >= L || Pb <= Pp + 1e-6)) { // the bottom flap can open: one body of air, and water until the push is even
      const n = np + nb, even = (v) => (1 - high(v) / H) * (V - v) - n; let a = W, b = V;
      if (even(W) > 1e-6) { for (let j = 0; j < 40; j++) { const c = (a + b) / 2; even(c) > 0 ? (a = c) : (b = c); } f = a - W > 0.02 ? 1 : 0; W = a; }
      const P = V - W > 0.5 ? n / (V - W) : 1 - high(W) / H; Pp = Pb = P; np = W < L ? P * (L - W) : 0; nb = P * (V - Math.max(L, W));
    } else if (!up) { const room = V - Math.max(L, W); if (room <= 0) { A += W - V; thru += W - V; W = V; nb = 0; Pb = 1; p = 1; } else if (Pb > 1) { nb = room; Pb = 1; p = 1; } }
    const cap = K * (YS - y - TH); if (A > cap) { q = A - cap; out += q; A = cap; }
    vf += (f - vf) * 0.3; vp += (p - vp) * 0.3; const move = Math.min(1, 2.4 * Math.abs(Math.sin(Math.PI * w)));
    list.push({ y, h: high(W), Pp: clamp(Pp), Pb: clamp(Pb), top: A / K, out: out / K, thru: thru / K, q: (q / K) * STEP / 100, vf: vf * move, vp: vp * move });
  }
  if (memo.size > 60) memo.clear(); memo.set(key, list); return list;
}
const blend = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], t)]));
const after = (w, d) => { const l = strokes(d), u = clamp(w, 0, LAST) * STEP, i = Math.min(l.length - 2, Math.floor(u)); return blend(l[i], l[i + 1], u - i); };
const pump = (s, t = 0) => { const a = s.run < 1 ? after(s.work, s.d * M) : null, b = s.run > 0 ? after(20 + ((t * 0.62) % 2), s.d * M) : null; return a && b ? blend(a, b, s.run) : a ?? b; };

// ---- The handle: a lever on a pin, a short link, and the rod
const PIN = [-38, -216], ARM = 44, LINK = 26, ROD = 134, LONG = 142, DROOP = 0.26;
const end = (a) => [PIN[0] + ARM * Math.cos(a), PIN[1] - ARM * Math.sin(a)], joint = (a) => { const e = end(a); return e[1] + Math.sqrt(LINK * LINK - e[0] * e[0]); };
const lean = (y) => solve((a) => joint(a) - (YB - y - TH - ROD), -1.1, 1.1);
const grip = (a, r = LONG) => [PIN[0] - r * Math.cos(a + DROOP * (r / LONG)), PIN[1] + r * Math.sin(a + DROOP * (r / LONG))];

// ---- Drawing
/** Air, as dots. As thick as the air is: at half the push there are half as many. */
function air(g, look, [x0, y0, x1, y1], P, t, o = {}) {
  const { cx = 10, cy = 10, a = 1, floor: fl, fade } = o, v = g.env.view, c = g.ctx, r = Math.max(1.15, 0.95 * g.px); if (a <= 0 || y1 <= y0) return;
  const i0 = Math.floor(Math.max(x0, v[0]) / cx), i1 = Math.ceil(Math.min(x1, v[2]) / cx), j0 = Math.floor(Math.max(y0, v[1]) / cy), j1 = Math.ceil(Math.min(y1, v[3]) / cy);
  c.save(); c.globalAlpha *= a; c.fillStyle = look.foam; c.beginPath();
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const n = i * 173 + j * 7919, f = hash(n, 1) * TAU, x = (i + 0.5 + 0.7 * (hash(n, 2) - 0.5)) * cx + 1.8 * Math.sin(t * (0.8 + hash(n, 3)) + f), y = (j + 0.5 + 0.7 * (hash(n, 4) - 0.5)) * cy + 1.8 * Math.cos(t * (0.7 + hash(n, 5)) + f);
    const k = clamp((P * 1.12 - hash(n, 6)) * 9) * clamp(Math.min(x - x0, x1 - x, y - y0, (fl ?? y1) - y) / 3) * (fade ? fade(x, y) : 1); if (k <= 0.02) continue; c.moveTo(x + r * k, y); c.arc(x, y, r * k, 0, TAU);
  }
  c.fill(); c.restore();
}
/** The push of the air on a patch of water. Its length is the push. */
function push(g, look, x, y, P, a) { const l = 74 * P; if (l < 2 || a <= 0) return; const k = Math.min(1, l / 26); g.poly([[x - 2.4 * k, y - l], [x + 2.4 * k, y - l], [x + 2.4 * k, y - 13 * k], [x + 6.6 * k, y - 13 * k], [x, y], [x - 6.6 * k, y - 13 * k], [x - 2.4 * k, y - 13 * k]], { fill: look.brass, stroke: look.edge, width: 1.1, alpha: a }); }
function well(g, look, surf, t) {
  const [vx0, vy0, vx1, vy1] = g.env.view, soil = mix(look.ground, look.edge, 0.56);
  g.rect(-126, 4, 252, END, { fill: mix(look.ground, look.edge, 0.3) });
  for (let j = Math.max(0, Math.floor(vy0 / 40)); j < Math.min(18, Math.ceil(vy1 / 40)); j++) { g.line([[-126, j * 40 + 12], [126, j * 40 + 12]], { stroke: look.edge, width: 0.9, alpha: 0.3 }); for (let i = -2; i < 3; i++) { const x = i * 62 + (j % 2) * 31; if (Math.abs(x) < 125) g.line([[x, j * 40 + 12], [x, j * 40 + 52]], { stroke: look.edge, width: 0.9, alpha: 0.24 }); } }
  water(g, look, [-126, surf - 6, 126, END + 6], { level: surf, t, amp: 1.5, over: 420 });
  for (const m of [-1, 1]) { const far = m < 0 ? vx0 - 40 : vx1 + 40; g.poly([[m * 144, 5], [far, 5], [far, 1300], [0, 1300], [0, END], [m * 144, END]], { fill: soil }); }
  for (let i = 0; i < 90; i++) { const m = i % 2 ? 1 : -1, x = m * (170 + hash(i, 1) ** 1.5 * 170), y = 34 + hash(i, 2) * 720, r = 4 + 11 * hash(i, 3); if (x < vx0 - 20 || x > vx1 + 20 || y < vy0 - 20 || y > vy1 + 20) continue; g.poly(range(8, (k) => [x + Math.cos((k / 8) * TAU) * r * (0.8 + 0.4 * hash(i * 9 + k, 4)), y + Math.sin((k / 8) * TAU) * r * 0.62 * (0.8 + 0.4 * hash(i * 9 + k, 5))]), { fill: shade(soil, 0.08), stroke: shade(look.ground, 0.12), width: 0.8, alpha: 0.75 }); }
  for (const m of [-1, 1]) for (let j = 0; j < 18; j++) { const y = 14 + j * 39; if (y > vy1 || y + 39 < vy0) continue; const wd = 22 + 8 * hash(j, m + 5), c = shade(look.porcelain, -0.3 - 0.16 * hash(j, m + 8) - (y > surf ? 0.12 : 0)), x = m < 0 ? -126 - wd : 126; g.rect(x, y, wd, 38, { r: 3, fill: c, stroke: look.edge, width: 1.1 }).line([[x + 3, y + 3], [x + wd - 3, y + 3]], { stroke: shade(c, 0.35), width: 1, alpha: 0.7 }); }
  for (const m of [-1, 1]) { const far = m < 0 ? vx0 - 40 : vx1 + 40; g.line([[m * 152, 5], [far, 5]], { stroke: shade(look.deep, -0.12), thick: 7, cap: "butt" }); for (let i = 0; i < 90; i++) { const x = m * (168 + i * 9 + hash(i, 3) * 6); if (x > vx1 + 5 || x < vx0 - 5) continue; const q = 5 + 8 * hash(i, 5 + m); g.line([[x, 4], [x + 3 * (hash(i, 9) - 0.5), 2 - q]], { stroke: mix(look.deep, look.water, 0.35 * hash(i, 7)), thick: 1.5 }); } }
}

export default {
  ask: "A piston at the top of a pipe brings up water from far below. What makes the water climb?",
  live: true, still: 1.05,
  opening: { work: 0, d: 6, run: 0, air: 1, sky: 1, arrows: 0, dye: 1, deep: 0, rise: 0 },
  frame: [-225, -335, 450, 970], tall: [-232, -335, 464, 790],
  title: { set: { run: 1, dye: 0, sky: 0 }, at: "l", frame: [-184, -322, 356, 420], tall: [-172, -330, 336, 420], room: [0.42, 0.06, 1, 1] },
  beats: [
    { say: "A pipe runs from the pump down to water, six meters below. Nobody has pumped yet, so the water stands level inside the pipe and out. The pump is drawn double size.", at: "l", set: { deep: 1 }, frame: [-225, -335, 450, 970], tall: [-232, -335, 464, 790] },
    { say: "Air has weight, and it leans on the water. On a patch the size of a fingernail it presses with about one kilogram, or two pounds. The air in the pipe presses as hard as the air outside, so nothing moves.", at: "r", set: { arrows: 1 }, frame: [-152, 160, 304, 230], tall: [-122, 160, 244, 240] },
    { say: "Push the handle down and the piston goes up. The air in the pipe spreads out and thins, so it presses less. The air outside wins, and pushes the water up the pipe.", at: "l", set: { work: 1, arrows: 1, rise: 1 }, frame: [-225, -335, 450, 970], tall: [-232, -335, 464, 790] },
    { say: "One more stroke and the water is in the pump. As the piston comes down, the bottom flap shuts, so nothing runs back. The flap in the piston swings open and the water slips through.", at: "l", set: { work: 3.6, sky: 0 }, frame: [-52, -128, 200, 144], tall: [-52, -128, 104, 136] },
    { say: "Up again. The piston's flap shuts, and the water on top of it is carried to the spout. Below, the air is already pushing up the next load.", at: "r", set: { work: 4.62, sky: 0 }, frame: [-188, -318, 354, 344], tall: [-130, -262, 294, 300] },
    { say: "In a twelve-meter well,\nthe water climbs\nten meters and stops.", at: "l", size: "l", set: { run: 1, d: 12, arrows: 1, deep: 1, rise: 1 }, frame: [-225, -335, 450, 1032], tall: [-240, -335, 480, 1032] },
    { say: "Ten meters of water presses as hard as the air outside, so it climbs no higher. The piston never pulled it up. It took the air out of the pipe, and the weight of the air outside did the lifting.", at: "r", set: { run: 1, d: 12, arrows: 1 }, frame: [-156, -44, 312, 236], tall: [-112, -44, 224, 250] },
  ],
  play: { say: "Work the handle until water pours. Then drag the water in the well lower, and find the depth where no pumping helps.", at: "l", set: { run: 0, d: 6, work: 1, arrows: 1, deep: 1, rise: 1, dye: 1 }, frame: [-225, -335, 450, 1032], tall: [-240, -335, 480, 1032], low: { at: "bl" } },
  handles: [
    { key: "work", min: 0, max: LAST, label: "Strokes of the handle", onward: true, from: 8, value: (s) => { const m = after(s.work, s.d * M), to = (deep(s.d * M) - m.h) / M, n = Math.ceil(s.work / 2 - 0.01); return s.work < 0.02 ? `Nobody has pumped yet, and the water is ${s.d.toFixed(1)} meters below the pump` : `${n === 1 ? "1 stroke" : `${n} strokes`}, and ${m.out > 0.05 ? "water has poured from the spout" : to <= 0 ? "the water is in the pump" : `the water is ${(m.h / M).toFixed(1)} meters up the pipe, with ${to < 0.1 ? "less than 0.1" : to.toFixed(1)} to go`}`; }, at: (s, env) => grip(lean(pump(s, env.t).y), LONG - 10),
      drag: ([x, y], s) => { const a = clamp(Math.atan2(y - PIN[1], Math.max(8, PIN[0] - x)) - DROOP, lean(Y0), lean(Y0 + S)), h = YB - TH - ROD - joint(a), f = Math.acos(clamp(1 - (2 * (h - Y0)) / S, -1, 1)) / Math.PI; let best = s.work, cost = Infinity; const back = s.work % 1 > 0.6 ? 30 : 4; /* a stroke that is most of the way done stays done when the hand turns early */ for (let k = 0; k <= LAST / 2; k++) for (const w of [2 * k - f, 2 * k + f]) { if (w < 0 || w > LAST) continue; const c = w >= s.work ? w - s.work : back * (s.work - w); if (c < cost) { cost = c; best = w; } } return best; } },
    { key: "d", min: 3, max: 12, label: "Depth of the water, in meters", from: 8, value: (s) => `The well water is ${s.d.toFixed(1)} meters down, and ${Math.min(s.d, after(s.work, s.d * M).h / M).toFixed(1)} meters of water stand in the pipe`, at: (s) => [82, YB + s.d * M] },
  ],
  draw(g, s, env) {
    const { look, px } = env, t = env.t ?? 0, m = pump(s, t), D = s.d * M, surf = YB + D, iron = look.iron, dark = mix(look.ground, look.edge, 0.62);
    const y = m.y, under = YB - y, over = under - TH, b = Math.min(Math.max(0, m.h - D), y), pipeTop = Math.max(YB, surf - m.h), wetTop = over - m.top, a = lean(y);
    well(g, look, surf, t);
    // ---- the air, thick outside and thin inside
    if (s.air > 0) {
      if (s.sky > 0) air(g, look, [-420, -430, 420, -2], 1, t, { a: 0.5 * s.air * s.sky, fade: (x, yy) => clamp((420 - Math.abs(x)) / 240) * clamp((yy + 430) / 220) });
      air(g, look, [-124, 16, -15, surf], 1, t, { a: 0.8 * s.air }); air(g, look, [15, 16, 124, surf], 1, t, { a: 0.8 * s.air });
    }
    // ---- the pipe
    const path = [[0, FOOT], [0, YB + 3]];
    pipe(g, look, path, { bore: 2 * RP, wall: 4.5, from: surf, over: 420, full: clamp((FOOT - pipeTop) / (FOOT - YB - 3), 0.001, 1), flow: 0 });
    air(g, look, [-RP, YB + 4, RP, pipeTop], m.Pp, t, { cx: 5, cy: 14, a: 0.95 * s.air });
    if (pipeTop > YB + 1) g.line([[-RP, pipeTop], [RP, pipeTop]], { stroke: look.foam, thick: 1.8, cap: "butt" });
    for (const c of [150, 345, 540]) collar(g, look, [0, c], [0, 1], { r: 19, long: 16 });
    turned(g, look, [[15, 0], [15, 22], [12, 27], [3, 29]], look.brass, { at: [0, FOOT - 6] });
    // ---- the deck, with the gap that lets the air in
    for (const [x0, x1] of [[-168, -112], [-56, 168]]) { g.rect(x0, 0, x1 - x0, 14, { fill: g.linear([0, 0], [0, 14], [[0, shade(look.timber, 0.3)], [0.25, look.timber], [1, shade(look.timber, -0.35)]]), stroke: look.edge, width: 1.3 }); g.line(range(3, (i) => [[x0 + 5, 4 + i * 3.4], [x1 - 6 - 9 * i, 4.6 + i * 3.4]]), { stroke: shade(look.timber, -0.5), width: 0.8, alpha: 0.55 }); }
    // ---- the barrel, cut open
    g.shadow([4, 1], 58, 5, 0.6);
    g.rect(-RB, -134, 2 * RB, 122, { fill: g.linear([-RB, 0], [RB, 0], [[0, shade(dark, -0.25)], [0.3, shade(dark, 0.1)], [1, shade(dark, -0.3)]]) });
    if (b > 0.05) g.rect(-RB, YB - b, 2 * RB, b, { fill: depth(g, look, YB - b - 8, 260) });
    air(g, look, [-RB, under, RB, YB - b], m.Pb, t, { cx: 10, cy: 10, a: 0.9 * s.air });
    if (b > 0.05 && b < y - 0.4) g.line([[-RB, YB - b], [RB, YB - b]], { stroke: look.foam, thick: 1.6, cap: "butt" });
    if (m.top > 0.05) { const n = 13, line = range(n, (i) => { const x = -RB + (i / (n - 1)) * 2 * RB; return [x, wetTop + wave(x * 3, t * 2, 0.7) * clamp(m.top / 6)]; }); g.poly([...line, [RB, over + 0.5], [-RB, over + 0.5]], { fill: depth(g, look, wetTop, 260) }).line(line, { stroke: look.foam, thick: 1.6, cap: "butt" }); }
    // the spout, and what runs out of it
    const mouth = [82, -97], thin = clamp(m.q * 1.5) ** 0.5 * clamp(m.q * 30), pool = -20 - Math.min(19, m.out * 0.035), stream = jetPath(mouth, 14, pool, 1, 24), wet = clamp(m.q * 12);
    if (thin > 0.02) jet(g, look, stream, { thick: 13 * thin, v: 120, t, broken: 0.9 });
    // the trough
    g.shadow([112, 1], 60, 4, 0.5);
    pan(g, look, [[60, -45], [60, -8], [154, -8], [154, -45]], { wall: 8, color: look.timber, lip: false, level: pool, t, amp: 0.8 + wet, over: 90, glints: 0 });
    if (thin > 0.02) { jet(g, look, stream, { thick: 13 * thin, v: 120, t, broken: 0.9 }); splash(g, look, [stream.at(-1)[0], pool], { size: 8 * thin, t, alpha: thin }); }
    for (const x of [68, 146]) g.rect(x - 4, -46, 8, 46, { fill: round(g, [x - 4, 0], [x + 4, 0], shade(look.timber, -0.15), 0.6), stroke: look.edge, width: 1 });
    tube(g, look, bend([[RB - 0.4, -113], [82, -113], [82, -91]], 22), 21, iron); turned(g, look, [[10.5, 0], [13, 0], [13, 5], [11.5, 7]], iron, { at: [82, -95] });
    // the walls and the floor of the barrel
    const cut = (q) => g.poly(q, { fill: shade(iron, -0.02), stroke: look.edge, width: 1.3 }).hatch(q, { stroke: shade(iron, -0.5), gap: 5, alpha: 0.6, width: 0.9 });
    cut([[-RB, -134], [-RB - 7, -134], [-RB - 7, YB], [-RB, YB]]); cut([[RB, YB - YS], [RB + 7, YB - YS], [RB + 7, YB], [RB, YB]]); cut([[RB, -134], [RB + 7, -134], [RB + 7, -123], [RB, -123]]);
    if (wetTop < YB - YS - 0.05) g.rect(RB - 0.5, Math.max(-122, Math.min(wetTop, YB - YS)), 9, Math.max(0, YB - YS - wetTop) + 0.2, { fill: look.water });
    cut([[-44, YB], [-RP, YB], [-RP, 0], [-44, 0]]); cut([[RP, YB], [44, YB], [44, 0], [RP, 0]]);
    for (const x of [-39.5, 39.5]) g.rect(x - 4, YB - 4.5, 8, 4.5, { r: 1, fill: round(g, [x - 4, 0], [x + 4, 0], look.brass), stroke: look.edge, width: 1 });
    if (m.h >= D - 0.5) g.rect(-RP + 0.3, YB, 2 * RP - 0.6, 5, { fill: depth(g, look, YB - b - 8, 260) });
    // the bottom flap
    flap(g, look, [-14, YB - 2.4], 27.5, 0, m.vf, { swing: -0.95, thick: 3.4 });
    // ---- the piston: a hole through it, and a flap on top
    const block = (x0, x1) => { g.rect(x0, over, x1 - x0, TH, { fill: round(g, [-RB, 0], [RB, 0], look.brass, 0.85), stroke: look.edge, width: 1.2 }); for (const k of [3.4, 8.6]) g.rect(x0, over + k, x1 - x0, 2.6, { fill: shade(look.timber, -0.5), stroke: look.edge, width: 0.7 }); };
    turned(g, look, [[3.4, 0], [3.4, ROD - 4]], shade(iron, 0.15), { at: [0, over - ROD + 4] });
    g.rect(7.5, over, 14, TH, { fill: m.top > 0.05 ? depth(g, look, wetTop, 260) : dark }); block(-RB + 0.6, 7.5); block(21.5, RB - 0.6);
    turned(g, look, [[5, 0], [8, 6]], look.brass, { at: [-0.5, over - 6] });
    flap(g, look, [24, over - 2.2], 18.5, Math.PI, m.vp, { swing: 0.95, thick: 3.2, face: -1 });
    // ---- cap, bracket, link and handle
    g.poly([[-35, -136], [-14, -138], [-31, -216], [-45, -216]], { fill: g.linear([-45, 0], [-18, 0], [[0, shade(iron, 0.3)], [0.4, iron], [1, shade(iron, -0.4)]]), stroke: look.edge, width: 1.3 });
    turned(g, look, [[7, 0], [8, 3], [8, 7], [20, 10], [31, 15], [38, 18], [38, 25]], iron, { at: [0, -157] });
    const J = [0, joint(a)], E = end(a), bar = through([E, [lerp(E[0], PIN[0], 0.5), lerp(E[1], PIN[1], 0.5)], PIN, grip(a, 40), grip(a, 80), grip(a, 116), grip(a)], 6);
    g.line([J, E], { stroke: look.edge, thick: 8 + 2.4 * px, cap: "round" }).line([J, E], { stroke: shade(iron, 0.2), thick: 8, cap: "round" });
    tube(g, look, bar, 10, iron);
    const G = range(9, (i) => grip(a, LONG - 40 + i * 5.4)), g1 = G.at(-1); g.line(G, { stroke: look.edge, thick: 15 + 2.4 * px, cap: "round" }); tube(g, look, G, 15, look.timber, { width: 1 }); g.circle(g1, 7.5, { fill: g.radial(g1, 8, [[0, shade(look.timber, 0.4)], [0.6, look.timber], [1, shade(look.timber, -0.4)]], [g1[0] - 2.5, g1[1] - 3]) });
    for (const [p, r] of [[PIN, 8.5], [J, 5.5], [E, 5.5]]) g.circle(p, r, { fill: g.radial(p, r, [[0, shade(look.brass, 0.6)], [0.55, look.brass], [1, shade(look.brass, -0.4)]], [p[0] - r * 0.3, p[1] - r * 0.35]), stroke: look.edge, width: 1.2 }).circle(p, r * 0.3, { fill: look.edge });
    // ---- the push of the air, and how far the water has climbed
    if (s.arrows > 0) { for (const x of [-98, -60, 60, 98]) push(g, look, x, surf - 1, 1, s.arrows); if (D > m.h + 4) push(g, look, 0, pipeTop - 9, m.Pp, s.arrows); }
    const size = env.tall ? 14 : 16, dim = (x, y0, y1, text, k, side) => { if (k <= 0 || Math.abs(y1 - y0) < 30) return; g.line([[[x, y0], [x, y1]], [[x - 7, y0], [x + 7, y0]], [[x - 7, y1], [x + 7, y1]]], { stroke: look.ink, width: 1.2, alpha: k * 0.8 }).label(text, [x + side * 10 * px, (y0 + y1) / 2], { size, anchor: side < 0 ? "end" : "start", color: look.ink, alpha: k }); };
    const meters = (v) => (v / M).toFixed(1).replace(".0", "") + " m";
    dim(-182, YB, surf, meters(D), s.deep, -1); dim(182, pipeTop, surf, meters(Math.min(m.h, D)), s.rise, 1);
    // ---- the red drop rides the top of the water
    const shown = s.dye * Math.abs(1 - 2 * s.run) * (s.run > 0.5 ? clamp((s.d - 10.4) * 1.5) : 1);
    if (shown > 0) {
      const r = Math.min(9.5, Math.max(6.6, 6.6 * px)), c = clamp((m.thru - 20.5) / 29), o1 = clamp(m.out / 9), o2 = clamp((m.out - 9) / 15); let at = [lerp(0, 14.5, phase(b, 2, 30)), m.h < D ? pipeTop : YB - b];
      if (c > 0) at = [14.5, lerp(Math.min(YB - b, under), wetTop, c)];
      if (o1 > 0) { const q = bend([[14.5, YB - YS - 3], [82, -110], mouth], 20), u = o1 * (q.length - 1), i = Math.min(q.length - 2, Math.floor(u)), e = [lerp(q[i][0], q[i + 1][0], u - i), lerp(q[i][1], q[i + 1][1], u - i)]; at = [lerp(14.5, e[0], clamp(o1 * 5)), lerp(at[1], e[1], clamp(o1 * 5))]; }
      if (o2 > 0) { const e = stream[Math.round(o2 ** 0.6 * 24)]; at = [e[0] + 26 * clamp((m.out - 24) / 8), e[1]]; }
      drop(g, look, at, r, { alpha: shown });
    }
  },
  notes: {
    answer: "The weight of the air outside. Raising the piston gives the air in the pipe more room, so it thins and presses less on the water below. The air over the well still presses with full force, and pushes water up the pipe. It can hold up about ten meters of water and no more.",
    meet: [
      ["A drinking straw", "Your mouth does the piston's job. It thins the air in the straw, and the air in the room pushes the drink up."],
      ["Village wells", "Most real suction pumps give up at about seven meters, because they leak a little. For deeper wells, the piston is hung far down the pipe, close to the water."],
      ["Italy, 1630", "A siphon in Genoa would not carry water over a hill. Galileo knew that pumps gave up at about ten meters too, and puzzled over it. Years later his last helper, Torricelli, worked out why and thought up the first mercury barometer."],
    ],
    number: ["10.3 m", "The tallest column of water that ordinary air can hold up at sea level."],
    wrong: ["A pump sucks water up.", "Nothing pulls on the water. The pump removes air from the pipe, and the air outside pushes the water in."],
    about: { name: "Hand pump", wiki: "https://en.wikipedia.org/wiki/Hand_pump" }, see: ["water/check-valve", "water/siphon", "water/hydraulic-ram"],
  },
};
