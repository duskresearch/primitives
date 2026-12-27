// The Textiles page: one blue yarn, led by a needle. It is spun, woven, knitted, knotted and sewn, and at the end it holds a dress together.
import { TAU, add, clamp, dist, lerp, mod, part, phase, rad, range, smooth, solve, sub, unit } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { CELL, LOOP, NEEDLE, R, STITCH, ball, bend, cloth, dusk, fibers, form, frame, knit, long, nails, needle, on, overhand, pin, pinRise, stitch, woven, yarn, yarns } from "./parts.mjs";

// ---- From the ball to the weaving
const WV = { cols: 11, rows: 21, at: [-10, 770] }, W = woven(WV), X1 = WV.at[0] + 240, Y1 = WV.at[1] + 300;
const lead = bend([[134, -26], [146, 14], [152, 86], [118, 190], [26, 286], [-44, 384], [-52, 446], [4, 500], [58, 548], [68, 600], [48, 641], [0, 656], [-48, 664], [-71, 692], [-65, 734, 8], [-46, 766, 8], [-22, 770, 6]], 16);
const cutAt = lead.findIndex((p) => p[1] > 520), A = lead.slice(0, cutAt + 1), S0 = 358; // A holds the stretch that is opened into hairs, around S0
const Q = [276, 1200, 0], B = [...lead.slice(cutAt), ...W.one, ...bend([[X1 + 24, Y1, 6], [X1 + 52, Y1 + 24, 3], [X1 + 60, Y1 + 70, 0], Q], 10)], LA = long(A), LB = long(B), TAIL = B.slice(-9), LT = long(TAIL); // the knitting starts on the last stretch of the weaving, so the join doesn't show
const WEFT = W.warps.length, weaving = [...W.warps.map((pts) => ({ pts, wool: true })), { pts: B, start: LA }];

// ---- Knitting. A loop keeps its length when it is pulled wide, so it has to get shorter.
const COLS = 6, ROWS = 8, PY = 1470, KX = 140, one = (w, h) => long(knit({ cols: 3, rows: 1, w, h, n: 24 })), L0 = one(...LOOP), WIDE = 62, LOW = solve((h) => one(WIDE, h) - L0, 12, 40, 24);
const memo = (f, m = new Map()) => (...a) => { const k = a.join(); if (!m.has(k)) { if (m.size > 400) m.clear(); m.set(k, f(...a)); } return m.get(k); }, step = (v, n) => Math.round(v * n) / n;
const knitting = memo((kn, pull) => { // kn: rows made so far, pull: 0 to 1
  const w = lerp(LOOP[0], WIDE, pull), h = lerp(LOOP[1], LOW, pull), rows = clamp(Math.ceil(kn - 1e-6), 1, ROWS), p = (kn - rows + 1) * (COLS + 1.2), back = (rows - 1) % 2, N = 14;
  const at = [KX - (COLS * w) / 2, PY + pinRise(h) + (rows - 1) * h], all = knit({ cols: COLS, rows, at, w, h, pin: true, n: N, grow: (c) => (back ? p - (COLS - c) : p - c) / 1.2 });
  const made = all.slice(0, Math.max(2, all.length - COLS * N - 1 + Math.round(clamp(p / COLS) * COLS * N) + 1)), end = made.at(-1), tip = made[0];
  return { made, tip, list: [{ pts: made }, { pts: [...TAIL, ...bend([TAIL[0], Q, [Q[0] - 9, Q[1] + 34, 0], [lerp(Q[0], end[0], 0.36) + 6, Q[1] + 96, 0], [lerp(Q[0], end[0], 0.8), PY - 88, -4], [lerp(Q[0], end[0], 0.97), PY - 30, -9], [end[0], end[1], -9]], 10).slice(11)], start: LA + LB - LT }] };
});

// ---- The knot, and on to the dress
const KNOT = [130, 2140], HALF = 160, C = [410, 2930], round = memo((kn, pull, tight, sway) => { // sway: the loose end swings out from under the knitting
  const [x, y] = knitting(kn, pull).tip, k = overhand({ at: KNOT, tight, size: HALF }), to = (a, b) => [lerp(a[0], b[0], sway), lerp(a[1], b[1], sway)], a = bend([[x + 1, y, -3], [x - 15, y + 5, -2], to([x - 29, y + 30], [x - 14, y + 26]), to([x - 22, y + 70], [54, y + 48]), to([28, y + 138], [142, y + 80]), to([126, y + 200], [170, y + 146]), [140, lerp(y, KNOT[1] - HALF, 0.82)], [...k[0].slice(0, 2)]], 12);
  const b = bend([k.at(-1), [152, 2400], [190, 2560], [198, 2740], [226, 2888], [...on(SEAM, 5).p, -3]], 14), pts = [...a.slice(0, -1), ...k, ...b.slice(1)];
  return { list: [{ pts }], in: long([...a.slice(0, -1), ...k]), all: long(pts) };
});

// ---- The dress. The skirt is a flat fan of cloth: too long at the hem to lie flat around her, so it has to fall in folds.
const TALL = 720, FOLDS = 11, wide = (v) => 147 + 62 * (1 - Math.exp(-6 * v)) + 215 * v ** 1.35;
const skirt = (th, w) => { const v = clamp(w), r = wide(v) * (1 + 0.16 * smooth((v - 0.1) / 0.9) * Math.cos(FOLDS * th + 0.5)), d = r * Math.cos(th); return [C[0] + r * Math.sin(th), C[1] + TALL * v + d * (0.075 + 0.045 * v), d]; };
const around = (v) => { let l = 0; for (let i = 1; i <= 360; i++) { const p = skirt(rad(i / 4 - 0), v), q = skirt(rad((i - 1) / 4), v); l += Math.hypot(p[0] - q[0], p[2] - q[2]); } return l; };
const A0 = around(0), FAN = (around(1) - A0) / TALL, RHO = A0 / FAN; // the flat pattern: a fan of FAN radians each side, starting RHO from its center
const lay = (p, q) => { const x = (p - q) * Math.SQRT1_2, y = (p + q) * Math.SQRT1_2; return [(Math.atan2(x, y) / FAN) * (TAU / 4), (Math.hypot(x, y) - RHO) / TALL]; }; // threads p and q run at 45 degrees to its middle
const EDGE = rad(89), NS = 84, NV = 12, th = (i) => lerp(-EDGE, EDGE, i / NS), light = (t, v) => { const a = skirt(t - 0.01, v), b = skirt(t + 0.01, v), n = unit([a[2] - b[2], b[0] - a[0]]); return clamp(n[0] * -0.6 + n[1] * 0.8, -0.3, 1); };
const strips = range(NS, (i) => { const m = th(i + 0.5), side = (t) => range(NV + 1, (k) => skirt(t, k / NV)); return { i, m, d: skirt(m, 1)[2], ring: [...side(th(i)), ...side(th(i + 1)).reverse()], hem: [skirt(th(i), 1), skirt(th(i + 1), 1)], top: skirt(m, 0), foot: skirt(m, 1), lit: range(5, (k) => light(m, k / 4)), lines: [] }; }).sort((a, b) => a.d - b.d);
{ const by = []; strips.forEach((s) => { by[s.i] = s; }); const far = Math.ceil((RHO + TALL) / 20) * 20;
  for (const flip of [0, 1]) for (let p = -far; p <= far; p += 20) { let cur = null, was = -1; for (let q = -far; q <= far; q += 13) { const [t, v] = flip ? lay(q, p) : lay(p, q), i = Math.floor(((t + EDGE) / (2 * EDGE)) * NS), ok = v >= 0 && v <= 1 && i >= 0 && i < NS, pt = ok && skirt(t, v); if (ok && cur) { cur.push(pt); if (i !== was) { by[was].lines.push(cur); cur = [pt]; } } else if (ok) cur = [pt]; else { if (cur?.length > 1) by[was].lines.push(cur); cur = null; } was = ok ? i : -1; } } }
const reach = range(41, (k) => range(NS + 1, (i) => skirt(th(i), k / 40)).reduce(([a, b], p) => [p[0] < a[0] ? p : a, p[0] > b[0] ? p : b], [[1e9], [-1e9]])), outline = [...reach.map((r) => r[0]), ...range(NS + 1, (i) => skirt(th(i), 1)), ...reach.map((r) => r[1]).reverse()];
const folds = range(NS * 6, (i) => lerp(-EDGE, EDGE, (i + 0.5) / (NS * 6))).flatMap((t0) => { const dx = (t, v) => skirt(t + 0.004, v)[0] - skirt(t - 0.004, v)[0], e = EDGE / (NS * 6); if (dx(t0 - e, 1) * dx(t0 + e, 1) > 0) return []; const line = []; let t = t0; for (let v = 1; v > 0; v -= 0.025) { let hit = null; for (let j = 0; j < 9 && hit == null; j++) for (const m of [t - j * e, t + j * e]) if (dx(m - e, v) * dx(m + e, v) <= 0) { hit = m; break; } if (hit == null) break; t = hit; line.push(skirt(t, v)); } return [{ line, i: clamp(Math.floor(((t0 + EDGE) / (2 * EDGE)) * NS), 0, NS - 1) }]; }); // the edge of every fold, from the hem up to where it begins
const half = bend([[0, -330], [44, -342], [76, -384], [93, -441], [122, -428], [152, -413], [146, -372], [151, -322], [179, -268], [187, -204], [173, -130], [153, -48], [148, 4]], 8).map(([x, y]) => [x, y]), waist = range(21, (i) => skirt(rad(lerp(88, -88, i / 20)), 0)).map((p) => [p[0] - C[0], p[1] - C[1] + 17]);
const BODICE = [...half, ...waist, ...half.map(([x, y]) => [-x, y]).reverse()];
// the seam: round the waist, down one side, back along the hem
const SEAM = [...range(40, (i) => skirt(rad(lerp(-76, 62, i / 39)), 0)).map((p) => [p[0], p[1] + 5]), ...range(40, (i) => skirt(rad(62), lerp(0.02, 0.955, i / 39))), ...range(240, (i) => skirt(rad(lerp(62, -84, i / 239)), 0.962))], LS = long(SEAM), MANY = Math.floor(LS / STITCH), GAP = STITCH - 32;
const hidden = (p) => strips.some((s) => { const [a, b] = s.hem; return s.d > p[2] + 22 && Math.min(a[0], b[0]) < p[0] - 1 && Math.max(a[0], b[0]) > p[0] + 1; });
const holes = range(MANY, (k) => { const a = on(SEAM, k * STITCH + 4), b = on(SEAM, k * STITCH + 36), t = SEAM.reduce((m, p) => (dist(p, a.p) < dist(m, a.p) ? p : m)); return { a: a.p, b: b.p, off: t[1] > C[1] + TALL * 0.9 && (hidden(t) || (k * STITCH > 900 && Math.abs(a.p[0] - b.p[0]) < 24)) }; });
const LAST = holes.at(-1).b, HANG = bend([[...LAST, 0], [LAST[0] - 10, LAST[1] + 22, 6], [LAST[0] - 17, LAST[1] + 64, 6], [LAST[0] - 12, LAST[1] + 104, 6]], 10);

function dress(g, look, [x0, y0, x1, y1]) {
  const near = clamp((1700 - ((x1 - x0) * (y1 - y0)) / CELL ** 2) / 600); // single threads once fewer than about 1,500 are in view
  const c = look.linen, tone = (k) => (k < 0.62 ? dusk(look, c, (0.62 - k) * 0.62) : shade(c, (k - 0.62) * 0.75)), ends = (o) => ({ ...o, stroke: look.edge, width: 1.3 });
  form(g, look, C, { drop: 900 });
  g.shadow([C[0] + 14, C[1] + 916], 340, 30, 0.32);
  if (near < 1) for (const s of strips) {
    const paint = g.linear(s.top, s.foot, s.lit.map((k, i) => [i / 4, tone(k)])); g.poly(s.ring, { fill: paint, stroke: paint, width: 0.8 });
    if (near < 1) g.line(s.lines, { stroke: dusk(look, c, 0.72), width: 0.7, alpha: 0.34 }); g.line(s.hem, { stroke: look.edge, width: 1.3 }); for (const f of folds) if (f.i === s.i) g.line(f.line, { stroke: look.edge, width: 1.1, alpha: 0.75 });
  }
  if (near > 0) {
    cloth(g, look, { cols: 150, rows: 150, map: (u, v) => { const [t, y] = lay(u * CELL - 400, v * CELL - 400); return skirt(clamp(t, -1.6, 1.6), y); }, clip: outline, alpha: near, detail: 4 });
    for (const s of strips) if (s.lit.some((k) => k < 0.6)) g.poly(s.ring, { fill: g.linear(s.top, s.foot, s.lit.map((k, i) => [i / 4, alpha(look.shadow, clamp((0.62 - k) * 0.5) * near)])) });
  }
  g.line([reach.map((r) => r[0]), reach.map((r) => r[1])], { stroke: look.edge, width: 1.3 });
  g.with({ at: C }, () => {
    g.with({ clip: BODICE.map(([x, y]) => [x + 3, y + 9]) }, () => g.poly(BODICE.map(([x, y]) => [x + 3, y + 9]), { fill: look.shadow, alpha: 0.2 }));
    g.poly(BODICE, { fill: c }); for (const [detail, a] of [[1e3, near < 1], [4, near]]) if (a) cloth(g, look, { cols: 40, rows: 47, map: (u, v) => [(u - 20) * CELL, v * CELL - 446], clip: BODICE, detail, alpha: +a });
    g.with({ clip: BODICE }, () => { g.with({ at: [-C[0], -C[1]] }, () => round3(g, look, -460, 480)); for (const m of [-1, 1]) g.line(bend([[m * 62, 20], [m * 70, -60], [m * 80, -170]]), { stroke: dusk(look, c, 0.75), width: 1.1, alpha: 0.8 }); g.line(waist.map(([x, y]) => [x, y - 24]), { stroke: dusk(look, c, 0.6), width: 0.9, alpha: 0.5 }); });
    g.poly(BODICE, ends({}));
  });
}
const round3 = (g, look, y, h) => g.rect(C[0] - 200, C[1] + y, 400, h, { fill: g.linear([C[0] - 172, 0], [C[0] + 172, 0], [[0, alpha(look.shadow, 0.26)], [0.2, alpha(look.shadow, 0.04)], [0.42, alpha(look.shadow, 0)], [0.7, alpha(look.shadow, 0.1)], [1, alpha(look.shadow, 0.42)]]) });

export default {
  flow: true, cover: 0, thumb: 0,
  ask: "Look closely at your sleeve. It is thread crossing thread, thousands of times over.",
  opening: { u: 0 },
  frame: [-165, -153, 335, 324], tall: [-165, -165, 335, 380],
  title: { set: {}, frame: [-165, -153, 335, 324], tall: [-165, -165, 335, 380], room: [0.28, 0.115, 0.98, 0.99] },
  stops: [
    { stop: "Fiber", go: 0, say: "This yarn is only short hairs, lying side by side. Loose like this, they slide apart at the first pull.", set: { u: 1 }, frame: [-46, 236, 150, 98], tall: [-14, 226, 80, 116], at: "tl", room: [0.3, 0, 1, 1] },
    { say: "Twist them and they wrap around each other. Now a pull squeezes them together, and the yarn holds.", set: { u: 2 }, frame: [-40, 232, 130, 88], tall: [-6, 236, 64, 96], at: "br", room: [0, 0, 1, 1] },
    { stop: "Weave", go: 1, say: "The yarn goes over one thread and under the next. On the way back it does the opposite.", set: { u: 3 }, frame: [-100, 676, 440, 500], tall: [-66, 648, 352, 490], at: "l" },
    { say: "Each thread is held in place by the ones that cross it. Nothing is glued or tied.", set: { u: 4 }, frame: [104, 876, 110, 74], tall: [122, 862, 72, 100], at: "bl", room: [0, 0, 1, 1] },
    { stop: "Knit", go: 2, say: "Knitting needs no second set of threads. One yarn pulls each new loop through the loop before.", set: { u: 5 }, frame: [-90, 1400, 470, 400], tall: [-44, 1396, 334, 430], at: "r" },
    { say: "Pull, and every loop opens wider. That is why a sweater stretches every way, while a woven bedsheet gives mostly on the slant.", set: { u: 6 }, frame: [78, 1566, 128, 85], tall: [98, 1548, 92, 124], at: "br", room: [0, 0, 1, 1] },
    { stop: "Knots", go: 3, say: "In this knot, the yarn crosses itself. The end goes around, then out through its own loop.", set: { u: 7 }, frame: [-20, 2030, 300, 330], tall: [18, 2030, 210, 330], at: "r" },
    { say: "Pull, and the loop bites down on the yarn inside it. The harder you pull, the harder it grips.", set: { u: 8 }, frame: [80, 2098, 100, 84], tall: [92, 2090, 76, 104], at: "l" },
    { stop: "Stitches", go: 4, say: "A needle carries the yarn down through two layers of cloth and up again. Two pieces become one.", set: { u: 9 }, frame: [C[0] - 132, C[1] - 52, 212, 132], tall: [C[0] - 150, C[1] - 104, 170, 220], at: "bl", room: [0, 0, 1, 1] },
    { stop: "Shape", go: 5, say: "The seam was the waist of a dress. Above it the threads run straight up and down, and below it they run on a slant, so the cloth gives, swings and falls in folds.", set: { u: 10 }, frame: [C[0] - 440, C[1] - 570, 880, 1500], tall: [C[0] - 472, C[1] - 570, 880, 1500], at: "l" },
  ],
  draw(g, s, env) {
    const { look, view } = env, u = s.u, near = (y0, y1) => view[3] > y0 && view[1] < y1, lift = { shadow: 6 }, big = { shadow: 6, size: 1.12 };

    // ---- the ball and the spinning
    if (near(-200, 560)) {
      const open = u < 1 ? smooth(u) : 1 - phase(u, 1, 1.92), a = S0 - 134, b = S0 + 134, fade = 62, loose = (x) => open * Math.exp(-(((x - S0) / 40) ** 2));
      if (near(-200, 200)) g.shadow([26, 152], 150, 26, 0.42);
      if (open > 0.002) { // the last of the twist: a tight yarn swells up inside the bundle, and the loose hairs sink into it
        const core = smooth(clamp(1 - open / 0.16)), bed = range(48, (i) => add(on(A, lerp(a + fade, b - fade, i / 47)).p, [3.3, 5.1])); g.line(bed, { stroke: look.shadow, thick: R * 2.7, alpha: 0.09, cap: "butt" }).line(bed, { stroke: look.shadow, thick: R * 1.9, alpha: 0.14, cap: "butt" }); // the same shadow yarn() throws, so it never changes while the hairs close
        yarn(g, look, A, { ...lift, to: a + fade }); yarn(g, look, A, { ...lift, from: b - fade }); if (core > 0.02) yarn(g, look, A, { r: R * core, turn: R * 9, from: a + fade, to: b - fade, fuzz: 0 });
        g.with({ alpha: clamp(open / 0.07) }, () => fibers(g, look, A, { from: a, to: b, fade, loose, pull: (x) => open * 15 * Math.tanh((x - S0) / 16), count: 120 }));
      } else yarn(g, look, A, lift);
      if (near(-200, 200)) ball(g, look, [0, 0], 150, { spin: u * 70 });
    }

    // ---- where the needle is
    const woven1 = u < 3 ? 0.6 * part(u, 2.04, 3) : u < 4 ? lerp(0.6, 0.74, part(u, 3, 4)) : lerp(0.74, 1, part(u, 4, 4.36)), feed = part(u, 4.36, 4.55), kn = step(u < 5 ? 4.5 * part(u, 4.6, 5) : lerp(4.5, ROWS, part(u, 5, 5.7)), 40), pull = step(phase(u, 5.55, 6), 40);
    const tight = step(phase(u, 7.05, 7.9), 48), sewn = u < 9 ? 2.45 * part(u, 8.8, 9) : lerp(2.45, MANY, part(u, 9, 9.94)), hang = part(u, 9.94, 10);

    // ---- weaving
    if (near(505, 1220)) {
      const D = feed > 0 ? LB - LT + 0.1 : woven1 * LB, to = { [WEFT]: D }, h = on(B, D);
      frame(g, look, WV); weaving.forEach((y) => { if (y.wool) y.color = look.wool; });
      yarns(g, look, weaving, { ...lift, to, between: woven1 > 0 && woven1 < 1 ? [{ z: D > 300 && h.p[1] < Y1 + 4 ? 0 : 99, draw: () => needle(g, look, h.p, h.dir, { size: 1.12 }) }] : [] }); nails(g, look, WV);
    }

    // ---- knitting, and the end that hangs from it
    const K = knitting(kn, pull), way = round(kn, pull, tight, step(phase(u, 6.02, 6.4), 40)), out = u < 6.1 ? 66 * part(u, 4.55, 4.62) : u < 7 ? lerp(66, way.in + 26, part(u, 6.1, 7)) : u < 8 ? way.in + lerp(26, 60, part(u, 7, 8)) : lerp(way.in + 60, way.all, part(u, 8, 8.8));
    const stick = () => g.with({ alpha: phase(u, 3.3, 3.9) }, () => pin(g, look, [360, PY], [-80, PY]));
    const lead2 = K.list[1], fed = feed > 0 ? lerp(LT, long(lead2.pts), feed) : 0;
    if (feed > 0 && near(1140, PY + 380)) yarns(g, look, K.list, { ...lift, to: [kn > 0 ? 1e9 : 0, fed], between: [{ z: 0, draw: () => stick() }] });
    else if (near(PY - 40, PY + 40)) stick();
    if (feed > 0 && feed < 1) { const h = on(lead2.pts, fed); needle(g, look, h.p, h.dir, big); }
    if (out > 0 && near(PY, C[1] + 60)) { if (near(C[1] - 480, C[1] + 60)) dress(g, look, view); yarns(g, look, way.list, { ...lift, to: [out] }); if (sewn <= 0) { const h = on(way.list[0].pts, out); needle(g, look, h.p, h.dir, big); } }
    else if (near(C[1] - 580, C[1] + 960)) dress(g, look, view);

    // ---- sewing
    if (sewn > 0) {
      holes.slice(0, Math.ceil(sewn)).forEach((k, i) => { const m = Math.min(k.a[1], k.b[1]); if (!k.off && m < view[3] + 20 && Math.max(k.a[1], k.b[1]) > view[1] - 20) stitch(g, look, k.a, k.b, { to: clamp(((sewn - i) * STITCH) / 32) }); });
      if (hang > 0) { yarn(g, look, HANG, { ...lift, to: long(HANG) * hang }); const h = on(HANG, long(HANG) * hang); needle(g, look, h.p, h.dir, big); }
      else { const D = Math.min(sewn * STITCH + 4, LS - 1), h = on(SEAM, D), gaps = range(5, (i) => (Math.floor(D / STITCH) + i) * STITCH + 4 - D), show = gaps.map((a) => [clamp((a + 14) / NEEDLE), clamp((a + 46) / NEEDLE)]).filter(([a, b]) => b > a); // it shows wherever a stitch will lie. The eye end is 14 behind the middle of the eye
        if (R / g.px > 3.5) for (const a of gaps) for (const [x, m] of [[a, 1], [a + 32, -1]]) if (x > 4 && x < 94 && D + x < LS) { const q = on(SEAM, D + x), k = clamp((96 - x) / 12); g.with({ at: q.p, rot: Math.atan2(q.dir[1], q.dir[0]), scale: k }, () => g.ellipse([m * R * 0.1, 0], R * 1.25, R * 1.3, { fill: look.shadow, alpha: 0.16 }).ellipse([m * R * 0.35, 0], R * 0.8, R * 1.06, { fill: dusk(look, look.linen, 0.92) })); }
        needle(g, look, h.p, h.dir, { show, shadow: 3 }); }
    }
  },
};
