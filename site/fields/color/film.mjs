// The Color page: one drop of blue paint. It falls behind a phone and turns into dots of light, lands in yellow and turns green,
// is taken apart grain by grain, splits in two, and is painted back into one color.
// `u` is the place in the story. It is a whole number at each stop, and every movement is computed from it.
import { space } from "../../engine/solid.mjs";
import { P, TAU, add, clamp, dist, dot, hash, lerp, mod, part, phase, polar, rad, range, smooth, spread, sub, through, unit } from "../../engine/math.mjs";
import { mix, shade, wavelength } from "../../engine/color.mjs";
import palette from "./look.mjs";
import { PAINT, STRANDS, at as reads, bead, beadShape, blot, brush, dish, dotsShow, drop, dropColor, dropShape, eye, grain, hangingDrop, loadedBrush, neckOf, paint, phone, pixels, seen, sheet, strands, stroke, swirl } from "./parts.mjs";

// ---- Where everything stands
const R = 60, LET_GO = 0.12, SCREEN = { at: [-46, 416], w: 264, h: 552 }, FOOT = SCREEN.at[1] + SCREEN.h / 2, SEEN = FOOT - 24; // at the first stop the drop is halfway out from under the phone
const DISH = { at: [-98, 1140], r: 240, h: 74, level: 0.62 }, OFF = 0.42, LANDS = [0, DISH.at[1] - 24], HIT = 1.62, SUNK = HIT + 0.13, FLAT = 0.53; // FLAT: how tall a height looks in the dish, seen from 58 degrees above
const CARD = [240, 1700], HALF = 116, HANGS = [CARD[0], CARD[1] - 235], DOME = { w: 108, h: 62 }, FALLS = 2.74;
const SHEETS = CARD[1] + 250;

// ---- A drop on its way from one shape to another keeps its paint and changes its outline
const even = (l, n = 97) => { const run = [0]; for (let i = 1; i < l.length; i++) run.push(run[i - 1] + dist(l[i], l[i - 1])); let k = 1; return range(n, (i) => { const s = (run.at(-1) * i) / (n - 1); while (k < l.length - 1 && run[k] < s) k++; return P(l[k - 1], l[k], clamp((s - run[k - 1]) / (run[k] - run[k - 1] || 1))); }); };
const HANGING = (() => { let shape; try { hangingDrop({ look: palette, poly(l) { shape = l; throw 0; } }, palette, { at: [0, 0], r: R, swell: 1 }); } catch (e) { if (e !== 0) throw e; } return even(shape); })(); // the outline of a drop about to fall
const wet = (g, look, shape, o, over = 1) => { g.with({ clip: shape, alpha: over }, () => drop(g, look, { ...o, width: 0.01 })); g.poly(shape, { stroke: look.edge, width: 1.2 }); };

// ---- The blue drop: let go, past the phone, into the yellow
/** The outline round a set of points. */
const hull = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => l.reduce((h, q) => { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); return h; }, []); return [...half(p).slice(0, -1), ...half([...p].reverse()).slice(0, -1)]; };
const slope = (1.2 * SEEN) / (1 - LET_GO), late = (LANDS[1] - R * FLAT - SEEN - slope * (HIT - 1)) / (HIT - 1) ** 2;
const fall = (u) => (u < LET_GO ? 0 : u < 1 ? SEEN * ((u - LET_GO) / (1 - LET_GO)) ** 1.2 : SEEN + slope * (u - 1) + late * (u - 1) ** 2);
const SHARE = 0.2; // one part blue to four parts yellow
const stirred = (u) => 1.5 * phase(u, 1.77, 2) + 1.5 * phase(u, 2.02, 2.24), mixed = (u) => phase(u, 2.02, 2.24);

/** The brush: it lets the drop go, comes back to stir, carries the green down to the card, and at the end paints. { tip, angle, press, drag } */
const [DX, DY] = DISH.at, STIR = 2.24, PATH = [[1.5, [340, DY - 420], 34], [1.77, [40, DY - 24], 28], [STIR, [40, DY - 24], 22], [2.36, [168, DY + 96], 18], [2.5, [222, DY + 262], 14], [2.57, [HANGS[0], HANGS[1] - 96], 10], [2.8, [HANGS[0], HANGS[1] - 96], 10], [3, [CARD[0] + 230, CARD[1] - 620], 12]];
function brushAt(u) {
  if (u > 1.77 && u < STIR) { const w = TAU * 0.6667 * stirred(u); return { tip: [DX + 138 * Math.cos(w), LANDS[1] + 116 * Math.sin(w)], angle: lerp(28, 22, part(u, 1.77, STIR)), press: 0.3 }; }
  let k = 0; while (k < PATH.length - 2 && u > PATH[k + 1][0]) k++;
  const [u0, p, a] = PATH[k], [u1, q, b] = PATH[k + 1], t = smooth(part(u, u0, u1));
  return { tip: P(p, q, t), angle: lerp(a, b, t), press: 0.3 * (u < STIR ? part(u, 1.7, 1.77) : 1 - part(u, STIR, 2.3)) };
}

// ---- Inside the green: grains packed in the dome, one blue to every four yellow, and the path one bundle of light takes among them
// (bent a little where it enters and leaves the paint, because light does that)
const IN = unit([0.5, 0.87]), OUT = unit([0.8, -0.6]), within = ([x, y]) => [x / 1.5, Math.sign(y) * Math.sqrt(1 - (x / 1.5) ** 2)], GR = 5.8;
const roof = (x) => { const c = clamp(Math.abs((x - CARD[0]) / DOME.w)) ** (1 / 0.86); return CARD[1] - DOME.h * Math.sqrt(1 - c * c) ** 0.62; };
const leaves = (p, d) => { let l = 0; while (l < 120 && p[1] + d[1] * l > roof(p[0] + d[0] * l)) l += 0.25; return add(p, d, l); };
// Two flat facets, one on a yellow grain and one on a blue. Each strand is traced on its own: in, off one facet, off the other, and out.
const V = add(CARD, [-15, -33]), W = add(CARD, [13, -28.5]), ACROSS = unit(sub(W, V)), bisect = (a, b) => unit(add(unit(a), unit(b))), back = (d) => [-d[0], -d[1]];
const HITS = [{ v: V, n: bisect(back(within(IN)), ACROSS), blue: false }, { v: W, n: bisect(back(ACROSS), within(OUT)), blue: true }].map((h) => { const t = [-h.n[1], h.n[0]], shape = [[-4.6, 0], [4.8, 0], [7.4, 4.6], [5.6, 10.6], [-1.6, 12.8], [-7, 7.4]].map(([a, d]) => add(add(h.v, t, a), h.n, -d)); return { ...h, shape, p: add(h.v, h.n, -6), r: 7 }; });
const meet = (p, d, h) => add(p, d, dot(sub(h.v, p), h.n) / dot(d, h.n));
const A = leaves(V, back(within(IN))), Z = leaves(W, within(OUT));
const trail = (o) => { const a = leaves(add(add(A, [IN[1], -IN[0]], o), IN, 30), back(IN)), v = meet(add(A, [IN[1], -IN[0]], clamp(o, -3, 3)), within(IN), HITS[0]), w = meet(v, ACROSS, HITS[1]), z = leaves(w, within(OUT)); return [add(a, IN, -330), a, v, w, z, add(z, OUT, 158 + (Z[0] - z[0]) * OUT[0] + (Z[1] - z[1]) * OUT[1])]; };
const TRAIL = trail(0);
const nearLine = (p, a, b) => { const d = sub(b, a), t = clamp(dot(sub(p, a), d) / dot(d, d)); return dist(p, add(a, d, t)); };
const GRAINS = (() => {
  const dome = beadShape([0, 0], DOME.w - GR * 1.1, DOME.h - GR * 1.2), top = (x) => dome.reduce((m, q) => (Math.abs(q[0] - x) < 6 ? Math.min(m, q[1]) : m), 0), out = [], s = 12.8;
  for (let j = 0; j < 6; j++) for (let i = -9; i <= 9; i++) {
    const n = j * 31 + i + 9, q = [(i + (j % 2) / 2) * s + spread(n, 1) * 1.1, -GR * 1.08 - j * s * 0.83 + spread(n, 2) * 0.7]; if (Math.abs(q[0]) > DOME.w - 8 || q[1] < top(q[0])) continue;
    const p = add(CARD, q); if (HITS.some((h) => dist(h.p, p) < GR * 2.3) || [1, 2, 3].some((k) => nearLine(p, TRAIL[k], TRAIL[k + 1]) < GR * 1.04 + 2.6) || (p[0] > V[0] - 9 && p[0] < W[0] + 9 && p[1] < V[1])) continue;
    out.push({ p, blue: mod(i + 2 * j, 5) === 1, r: GR * (0.92 + 0.16 * hash(n, 8)), seed: n });
  }
  return [...out, ...HITS.map((h, i) => ({ ...h, seed: 43 + i }))];
})();
// A strand stops at the first grain that sends back less than a tenth of it.
const goes = (nm) => HITS.findIndex((h) => reads(h.blue ? PAINT.blue : PAINT.yellow, nm) < 0.1);

// ---- The two sheets, and the stroke that joins the halves
const SPOT = 52, apart = (tall) => (tall ? 90 : 136), bar = (k) => through([[CARD[0] - k - 12, SHEETS + 1], [CARD[0] - k * 0.44, SHEETS - 5], [CARD[0] + k * 0.44, SHEETS + 4], [CARD[0] + k + 16, SHEETS - 2]], 30);

export default {
  flow: true,
  ask: "Color happens in three places: in light, in things, and in your head. One drop of paint goes through all three.",
  opening: { u: 0 },
  frame: [-95, -168, 190, 238], tall: [-74, -150, 148, 222],
  title: { set: { u: 0 }, room: [0.15, 0, 1, 0.82], tallRoom: [0, 0, 1, 0.62] },
  cover: 0, thumb: 0,
  stops: [
    { stop: "Mixing", say: "Add light and you head for white. On a screen the drop is only red, green and blue dots. Where all three shine together, you see white.", go: 0, set: { u: 1 }, frame: [-84, SEEN - 92, 194, 170], tall: [-78, SEEN - 118, 150, 206], at: "r" },
    { say: "Mix colored paints and you head for black. Each paint swallows part of the light, so the mixture sends back less than the yellow did.", set: { u: 2 }, frame: [DX - 232, DY - 206, 470, 400], tall: [DX - 166, DY - 370, 372, 590], at: "l", tallRoom: [0, 0.07, 1, 0.82] },
    { stop: "Making color", say: "A thing has the color of the light it sends back. All the colors go in. Green comes out.", go: 1, set: { u: 3 }, frame: [CARD[0] - 126, CARD[1] - 266, 374, 330], tall: [CARD[0] - 122, CARD[1] - 518, 378, 540], at: "r", tallRoom: [0.02, 0.07, 0.98, 0.745] },
    { say: "These are the grains inside, drawn huge. Yellow ones swallow blue light. Blue ones swallow red. Green is what both let go.", set: { u: 4 }, frame: [CARD[0] - 84, CARD[1] - 82, 168, 92], tall: [CARD[0] - 46, CARD[1] - 124, 92, 142], at: "bl", room: [0, 0, 1, 0.8], tallRoom: [0, 0.07, 1, 0.8] },
    { stop: "Seeing color", say: "The eye compares more than it measures. Half the drop dried on blue, half on yellow, and now they seem to be two different greens.", go: 2, set: { u: 5 }, frame: [CARD[0] - 330, SHEETS - 341, 660, 413], tall: [CARD[0] - 150, SHEETS - 412, 300, 649], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Paint one stroke across both. It is the same green from end to end. The difference was made in your head.", set: { u: 6 }, frame: [CARD[0] - 277, SHEETS - 252, 554, 346], tall: [CARD[0] - 150, SHEETS - 306, 300, 649], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  ],
  draw(g, s, env) {
    const { look, view, tall } = env, u = s.u, near = (x0, y0, x1, y1) => view[0] < x1 && view[2] > x0 && view[1] < y1 && view[3] > y0;
    const y = fall(u), stir = seen(paint({ blue: lerp(1, SHARE, mixed(u)), yellow: 1 - lerp(1, SHARE, mixed(u)) }));

    // ---- the blue drop, and the brush that let it go
    if (u < LET_GO) loadedBrush(g, look, { at: [0, 0], r: R, swell: lerp(0.72, 1, part(u, 0, LET_GO)), angle: 9, scale: 1.4 });
    else {
      const m = phase(u, LET_GO, LET_GO + 0.11), t = 0.8 * (1 - phase(u, LET_GO, 0.4)), k = 1 + 0.05 * Math.sin(u * 46) * phase(u, 0.2, 0.4) * (1 - phase(u, 0.4, 0.95));
      if (m < 1) { const to = even(dropShape(R, t)), shape = HANGING.map((q, i) => add(P(q, to[i], m), [0, y])); g.poly(shape, { fill: look.blue }); wet(g, look, shape, { at: [0, y], r: R, tail: t * m }); }
      if (u < 1) brush(g, look, { tip: [-1.4, -90 - 150 * phase(u, LET_GO, 0.55)], angle: 9, scale: 1.4 });
      if (m >= 1 && u < 1.3) drop(g, look, { at: [0, y], r: R, tail: t, squash: [k, 1 / k] });
    }
    // ---- the phone: what is behind it, built again out of three colors of light
    if (near(-200, 110, 130, 900) && u < 2) phone(g, look, { ...SCREEN, at: add(SCREEN.at, [0, 270 * (1 - phase(u, 0.04, 0.62)) - 320 * phase(u, 1.32, 1.9)]), inside: (box) => {
      const pitch = SCREEN.w / 42, k = dotsShow(g, pitch), back = look.ground;
      if (k < 1) { g.rect(...box, { fill: back }); drop(g, look, { at: [0, y], r: R }); }
      pixels(g, look, { box, pitch, alpha: k, color: (a, b) => dropColor(look, a, b, { at: [0, y], r: R, back }) });
    } });

    // ---- the dish of yellow
    const B = brushAt(u);
    if (near(-360, DY - 250, 170, DY + 250)) {
      const w = space(g, { yaw: 0, pitch: 58, at: add(DISH.at, [-300 * phase(u, 2.5, 2.95), 0]) }), sunk = part(u, HIT, SUNK);
      dish(w, look, { ...DISH, at: [0, 0, 0], top: (h, Q) => {
        swirl(h, look, { r: Q, share: SHARE, size: 0.3 * sunk ** 0.5, off: OFF, turns: stirred(u), blend: mixed(u), splash: 0 });
        const ring = part(u, HIT, HIT + 0.3); if (ring > 0 && ring < 1) for (const d of [0, 0.22]) h.circle([OFF * Q, 0], Q * (0.3 + 0.5 * (ring - d)), { stroke: look.cream, width: 2, alpha: 0.7 * (1 - ring) * (ring > d) });
      } }); w.done();
    }
    if (u > 1.1 && u <= HIT) g.with({ clip: [[-90, FOOT], [90, FOOT], [90, FOOT + 900], [-90, FOOT + 900]] }, () => drop(g, look, { at: [0, y], r: R }));
    // going under: the part of the ball still above the paint, seen from above
    if (u > HIT && u < SUNK) {
      const h = R * (1 - 2 * part(u, HIT, SUNK)), c = [LANDS[0], LANDS[1] - h * FLAT], cut = Math.sqrt(R * R - h * h), rim = range(48, (i) => (i / 48) * TAU);
      const above = hull([...rim.filter((a) => h - R * Math.sin(a) * FLAT > 0).map((a) => polar(R, a, c)), ...rim.map((a) => [LANDS[0] + cut * Math.cos(a), LANDS[1] + cut * 0.848 * Math.sin(a)])]);
      if (above.length > 2) { g.with({ clip: above }, () => drop(g, look, { at: c, r: R })); g.poly(above, { stroke: look.edge, width: 1.2 }); }
    }
    // ---- the card, the green dome on it, and the light
    const fold = phase(u, 4.1, 4.3), lift = -330 * smooth(part(u, 4.42, 4.95)), C = add(CARD, [0, lift]), tilt = rad(27) * fold;
    if (u > 2.3 && u < 5 && near(CARD[0] - 300, C[1] - 420, CARD[0] + 300, C[1] + 120)) {
      const shine = part(u, 2.88, 2.995), close = phase(u, 3.02, 3.45), clear = phase(u, 3.2, 3.55), gone = 1 - phase(u, 4.0, 4.1), eyeAt = add(TRAIL.at(-1), OUT, 26);
      const landed = u > FALLS + 0.1, squeeze = phase(u, FALLS + 0.1, FALLS + 0.2), dome = { w: lerp(52, DOME.w, squeeze), h: lerp(108, DOME.h, squeeze) - 7 * Math.sin(squeeze * Math.PI * 2) * (1 - squeeze) }, split = phase(u, 4.12, 4.26);
      // the card, in two halves from the crease
      for (const side of fold > 0 ? [-1, 1] : [0]) g.with({ at: C, rot: side * tilt }, () => { const x0 = side > 0 ? 0 : -HALF, L = side ? HALF : 2 * HALF; g.rect(x0 + 3, 9, L, 5, { fill: look.shadow, alpha: 0.22 }).rect(x0, 0, L, 9, { fill: g.linear([0, 0], [0, 9], [[0, look.cream], [1, shade(look.cream, -0.12)]]), stroke: look.edge, width: 1.2 }); });
      if (landed && split <= 0) {
        if (clear > 0) { g.poly(beadShape(CARD, dome.w, dome.h), { fill: mix(look.cream, look.green, 0.16) }); g.with({ alpha: clear }, () => { for (const q of GRAINS) if (near(q.p[0] - q.r, q.p[1] - q.r, q.p[0] + q.r, q.p[1] + q.r)) grain(g, look, { at: q.p, r: q.r, color: q.blue ? look.blue : look.yellow, seed: q.seed, shape: q.shape }); }); }
        // one bundle of light, thinner as we come closer, so it can pass between the grains
        const slim = 0.125 ** close;
        if (shine > 0) STRANDS.forEach((nm, i) => {
          const pts = trail((i - 2.5) * 8.6 * slim), k = goes(nm), path = k < 0 ? pts : pts.slice(0, k + 3), run = (l) => l.reduce((a, p, q) => (q ? a + dist(p, l[q - 1]) : 0), 0), t = clamp((shine * run(pts)) / run(path));
          strands(g, look, { pts: path, nms: [nm], thick: 6.8 * slim, arrow: k < 0, alpha: gone, reach: () => t }); if (clear > 0.3 && k >= 0) g.circle(path.at(-1), 7.4 * slim, { fill: wavelength(nm), alpha: gone });
        });
        bead(g, look, { at: CARD, ...dome, color: look.green, clear: clear * gone });
        if (close < 1) g.with({ at: eyeAt, rot: rad(-37), alpha: phase(u, 2.8, 2.92) * (1 - phase(u, 3.1, 3.26)) }, () => eye(g, look, { at: [0, 0], r: 46, face: -1 }));
      }
      // folded, the dome parts at the crease and runs both ways
      if (split > 0) for (const side of [-1, 1]) {
        const t = part(u, 4.18, 4.42), x = side * (lerp(0, 40, split) + 100 * t ** 1.7), ball = phase(t, 0.345, 0.92), over = phase(ball, 0.55, 1); if (Math.abs(x) > HALF + 14) continue;
        // it draws itself together as it runs, and is round by the time it leaves the edge
        const c = add(C, [x * Math.cos(tilt) + side * 42 * Math.sin(tilt), Math.abs(x) * Math.sin(tilt) - 42 * Math.cos(tilt)]), onCard = ([a, d]) => add(C, [a * Math.cos(tilt) - side * d * Math.sin(tilt), side * a * Math.sin(tilt) + d * Math.cos(tilt)]);
        if (ball <= 0) { g.with({ at: C, rot: side * tilt }, () => g.with({ clip: [[0, 40], [0, -120], [side * 400, -120], [side * 400, 40]] }, () => bead(g, look, { at: [x, 0], w: lerp(DOME.w, 58, split), h: lerp(DOME.h, 54, split), shine: 1 - phase(t, 0.1, 0.34) }))); continue; }
        const shape = beadShape([x, 0], 58, 54).map((q, i) => P(onCard(q), polar(42, Math.PI / 2 + side * tilt + (TAU * i) / 64, c), ball));
        g.poly(shape, { fill: g.linear(add(c, [-30, -40]), add(c, [24, 42]), [[0, shade(look.green, 0.16)], [0.4, look.green], [1, shade(look.green, -0.32)]]) }); wet(g, look, shape, { at: c, r: 42, color: look.green }, over);
      }
    }
    // the green drop on its way down to the card
    if (u > 2.57 && u < FALLS) { const r = lerp(26, R, phase(u, 2.57, 2.7)), swell = lerp(0.5, 1, part(u, 2.62, FALLS)); loadedBrush(g, look, { at: [HANGS[0], HANGS[1] - 98 + neckOf(r, swell).rise], r, color: look.green, swell, angle: 10, scale: 1.4 }); }
    else if (u >= FALLS && u < FALLS + 0.1) { const t = (u - FALLS) / 0.1; drop(g, look, { at: [HANGS[0], lerp(HANGS[1], CARD[1] - R, t * t)], r: R, color: look.green, tail: 0.8 * (1 - t) }); }
    if (u > 1.5 && u < 3.05 && !(u > 2.57 && u < FALLS)) {
      const inPaint = phase(u, 1.75, 1.79) * (1 - phase(u, STIR, STIR + 0.04)); if (inPaint > 0) g.shadow(add(B.tip, [12, 6]), 34, 13, 0.6 * inPaint);
      brush(g, look, { ...B, load: u < 1.78 ? look.blue : stir, scale: 1.4, drag: 1 });
    }

    // ---- the two sheets
    if (u > 4.1) {
      const come = 1 - phase(u, 4.08, 4.5), H = tall ? 600 : 330, W = 600, mid = SHEETS + (tall ? 140 : 0), k = apart(tall), LEFT = [CARD[0] - k, SHEETS], RIGHT = [CARD[0] + k, SHEETS], BAR = bar(k), rest = tall ? [150, -30] : [98, 6], paintOn = (p, side) => {
        const t0 = 4.406, from = add(CARD, [side * 135, 42]), t = part(u, t0, 4.76), hit = t >= 1;
        if (u < t0) return; if (!hit) { drop(g, look, { at: [lerp(from[0], p[0], clamp(t * 2)), lerp(from[1] - 20, p[1], t * t)], r: 42, color: look.green, tail: 0.5 * part(t, 0, 0.25) * (1 - t) }); return; }
        const grow = part(u, 4.76, 4.82); blot(g, look, { at: p, r: SPOT * lerp(0.75, 1, smooth(grow)), color: look.green, seed: side + 3, rough: 0.025, wet: 1 - phase(u, 4.88, 4.99), edge: null });
      };
      sheet(g, look, { at: [CARD[0] - W / 2 - 640 * come, mid], w: W, h: H, color: look.blue, rot: 0, lift: 5, fibers: 0 });
      sheet(g, look, { at: [CARD[0] + W / 2 + 640 * come, mid], w: W, h: H, color: look.yellow, rot: 0, lift: 5, fibers: 0 });
      paintOn(LEFT, -1); paintOn(RIGHT, 1);
      const go = part(u, 5.3, 5.88); if (go > 0) stroke(g, look, { pts: BAR, width: 52, color: look.green, upto: go, dry: 0.12, tone: 0, seed: 4 });
      if (u > 5.02) { const a = phase(u, 5.04, 5.28), off = phase(u, 5.86, 6), p = go > 0 ? BAR[Math.floor(go * (BAR.length - 1))] : add(BAR[0], [-160 * (1 - a), -330 * (1 - a)]); brush(g, look, { tip: add(p, [-30 + rest[0] * off, 4 + rest[1] * off]), angle: 30, load: look.green, press: 0.75 * phase(u, 5.24, 5.32) * (1 - off), drag: 1, scale: 1.05 }); }
    }
  },
};
