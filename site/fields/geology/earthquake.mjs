import { add, clamp, dist, hash, lerp, mod, phase, range, smooth, spread, sub, TAU, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { pine, river } from "./parts.mjs";
import { house, inRoom, shaken } from "./_earthquake.mjs";

// The land is seen straight from above, so a circle on the ground is a circle on the page. 2.4 units are one kilometer.
// The fast wave runs 6 km a second and the slow one 3.5, so each second between them means 8.4 km.
const S = 2.4, FAST = 6, SLOW = 3.5, PER = 1 / (1 / SLOW - 1 / FAST), RATE = 4, START = 1.4, R = 60;
// Three houses, 100, 50 and 150 km from the break at 0,0. The second set stands taller, for phones.
const HOMES = [[[-215, -107], [95, -73], [330, 144]], [[-110, -213], [97, -71], [95, 347]]], homes = (tall) => HOMES[tall ? 1 : 0];
const A = HOMES[0][0], T = HOMES[1][0], near = (h, [x, y, w, d]) => [h[0] + x, h[1] + y, w, d];
const wait = (h, x) => dist(h, x) / S / PER;
// Two circles cross in two places, and each is the mirror image of the other in the line through the two houses.
const twin = (x, a, b) => { const d = unit(sub(b, a)), v = sub(x, a), k = v[0] * d[0] + v[1] * d[1]; return [2 * (a[0] + d[0] * k) - x[0], 2 * (a[1] + d[1] * k) - x[1]]; };

// The land: plowed fields, an orchard whose rows point at the break, a few woods. Worked out once for each shape of screen.
const lands = [];
const landOf = (tall) => (lands[tall ? 1 : 0] ??= (() => {
  const H = homes(tall), e = unit(sub([0, 0], H[0])), n = [-e[1], e[0]], c7 = Math.cos(-0.14), s7 = Math.sin(-0.14), cells = [], rows = [], woods = [], trees = [];
  const node = (i, j) => { const k = i * 57 + j * 131, x = i * 96 + spread(k, 1) * 22, y = j * 72 + spread(k, 2) * 16; return [x * c7 - y * s7, x * s7 + y * c7]; };
  const free = (p, yard = 27) => { if (H.some((h) => dist([h[0], h[1] + (yard < 40 ? -20 : 0)], p) < yard) || Math.hypot(...p) < 15) return false; const v = sub(p, H[0]), a = v[0] * e[0] + v[1] * e[1], b = v[0] * n[0] + v[1] * n[1]; return !(a > 54 && a < 186 && b > -18 && b < 103); };
  for (let j = -10; j < 11; j++) for (let i = -12; i < 13; i++) {
    const k = (i + 20) * 41 + j + 20, raw = [node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)], mid = [0, 1].map((d) => (raw[0][d] + raw[1][d] + raw[2][d] + raw[3][d]) / 4), q = raw.map((p) => add(mid, sub(p, mid), 0.95)), what = hash(k, 3);
    cells.push({ mid, tone: hash(k, 7), edge: q.flatMap((p, d) => range(6, (u) => [lerp(p[0], q[(d + 1) % 4][0], u / 6), lerp(p[1], q[(d + 1) % 4][1], u / 6)])) });
    if (what > 0.9) { for (let u = 0; u < 5; u++) for (let v = 0; v < 4; v++) { const a = (u + 0.5 + 0.3 * spread(k + u, v)) / 5, b = (v + 0.6 + 0.3 * spread(k + v, u + 9)) / 4, p = [lerp(lerp(q[0][0], q[1][0], a), lerp(q[3][0], q[2][0], a), b), lerp(lerp(q[0][1], q[1][1], a), lerp(q[3][1], q[2][1], a), b)]; if (free(p, R + 12) && free([p[0], p[1] - 14], R + 8) && Math.hypot(p[0], p[1]) > 120 && Math.hypot(...sub(p, twin([0, 0], H[0], H[1]))) > 70) woods.push({ p, h: 13 + 5 * hash(k + u * 7, v) }); } continue; }
    if (what > 0.8) continue;
    const d = unit(hash(k, 5) > 0.45 ? sub(q[1], q[0]) : sub(q[3], q[0])), m = [-d[1], d[0]], off = q.map((p) => p[0] * m[0] + p[1] * m[1]), gap = 6.4 + 2.2 * hash(k, 6), lo = Math.min(...off), hi = Math.max(...off);
    for (let o = lo + gap * 0.6; o < hi - 1; o += gap) {
      const cut = []; for (let w = 0; w < 4; w++) { const a = off[w] - o, b = off[(w + 1) % 4] - o; if (a * b < 0) { const u = a / (a - b), p = q[w], r = q[(w + 1) % 4]; cut.push([lerp(p[0], r[0], u), lerp(p[1], r[1], u)]); } }
      if (cut.length < 2) continue; const far = dist(cut[0], cut[1]), N = Math.max(1, Math.round(far / 6)); let run = []; const end = () => { if (run.length > 1) { const a = run[0], b = run.at(-1); rows.push({ pts: run, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], half: dist(a, b) / 2 }); } run = []; };
      for (let u = 0; u <= N; u++) { const p = [lerp(cut[0][0], cut[1][0], u / N), lerp(cut[0][1], cut[1][1], u / N)]; free(p) ? run.push(p) : end(); } end();
    }
  }
  // an orchard is plowed both ways, so the ground between its trees is a grid
  const plow = (a0, a1, b0, b1) => { const a = add(add(H[0], e, a0), n, b0), b = add(add(H[0], e, a1), n, b1), N = Math.round(dist(a, b) / 5); rows.push({ pts: range(N + 1, (u) => [lerp(a[0], b[0], u / N), lerp(a[1], b[1], u / N)]), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], half: dist(a, b) / 2 }); };
  for (let j = -0.5; j < 6; j++) { plow(58, 182, j * 17 - 4.6, j * 17 - 4.6); plow(58, 182, j * 17 + 4.6, j * 17 + 4.6); } for (let i = 59.75; i < 184; i += 12.5) plow(i, i, -14, 99);
  for (let j = -0.5; j < 6; j++) for (let i = 66; i < 178; i += 12.5) trees.push({ p: add(add(H[0], e, i), n, j * 17), k: trees.length });
  return { cells, rows, woods, trees, water: tall ? [[-460, 40], [-230, 70], [-130, 130], [-30, 146], [60, 122], [170, 150], [290, 120], [520, 160]] : [[236, -520], [214, -330], [232, -200], [198, -70], [226, 40], [206, 170], [160, 300], [196, 560]] };
})());
// How far the waves W carry the ground at x, y, and how bright each wave is there: [right, down, fast, slow].
// Seen in a train (close up) or as two rings that have come Rp and Rs from the break.
const LP = 80, LS = LP * (SLOW / FAST);
const moved = (W, x, y) => {
  const rx = x - W.x, ry = y - W.y, r = Math.hypot(rx, ry) || 1e-6, ux = rx / r, uy = ry / r; let a = 0, b = 0, wp = 0, ws = 0;
  if (W.aP > 0.002) { const f = (TAU * r) / LP - W.beat; a += W.aP * 7 * Math.sin(f); wp += W.aP * Math.max(0, -Math.cos(f)); }
  if (W.aS > 0.002) { const f = (TAU * r) / LS - W.beat; b += W.aS * 8.8 * Math.sin(f); ws += W.aS * (0.3 + 0.7 * Math.sin(f) ** 2); }
  if (W.run > 0.002) { const k = W.run * Math.min(1.25, Math.sqrt(130 / r)) * clamp(r / 30) * (1 - smooth((r - 390) / 110)), p = (W.Rp - r) / 44, q = (W.Rs - r) / 27;
    if (p > 0 && p < 3) { const h = k * Math.min(1, p * 5) * Math.exp(-1.7 * p); a += 5 * h * Math.sin(TAU * p); wp += h * 1.5; } if (q > 0 && q < 4) { const h = k * Math.min(1, q * 5) * Math.exp(-1.2 * q); b += 7.5 * h * Math.sin(TAU * q); ws += h * 1.6; } }
  return [x + ux * a - uy * b, y + uy * a + ux * b, Math.min(1, wp), Math.min(1, ws)];
};
const stirs = (W, [x, y], half) => { if (W.aP > 0.002 || W.aS > 0.002) return true; if (W.run < 0.002) return false; const r = Math.hypot(x - W.x, y - W.y); return (W.Rp - r > -half && W.Rp - r < 132 + half) || (W.Rs - r > -half && W.Rs - r < 108 + half); };

// Up close the furrows are bent at more places, so they stay smooth.
const finer = (pts, k, closed) => k < 2 ? pts : pts.flatMap((p, i) => { const q = pts[i + 1] ?? (closed ? pts[0] : null); return q ? range(k, (u) => [lerp(p[0], q[0], u / k), lerp(p[1], q[1], u / k)]) : [p]; });

// The wait as a banded rod, one band a second. bent 0: it lies along the dial, 1: it is straight and starts at the doorstep.
function rod(g, look, at, w, bent, ang, day) {
  if (w < 0.03) return; const arc = (w / 60) * TAU, long = lerp(R * arc, w * PER * S, bent), turn = lerp(arc, 0, bent), a0 = lerp(0, ang, bent), from = [at[0], at[1] - R * (1 - bent)], n = 3, pts = [from]; let p = from; const N = Math.ceil(w) * n, ends = [0];
  const cap = { cap: "butt" }; for (let i = 0; i < N; i++) { const u0 = Math.min(w, i / n) / w, u1 = Math.min(w, (i + 1) / n) / w, a = a0 + turn * (u0 + u1) / 2, d = (u1 - u0) * long; p = [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d]; pts.push(p); if ((i + 1) % n === 0) ends.push(i + 1); }
  const thick = lerp(6.4, 5.6, bent), red = mix(look.lava, look.rust, day);
  g.line(pts.map(([x, y]) => [x + 1.6, y + 2.6]), { stroke: look.edge, thick, alpha: 0.3, ...cap }).line([add(pts[0], unit(sub(pts[0], pts[1])), 1.1 * g.px), ...pts, add(pts.at(-1), unit(sub(pts.at(-1), pts.at(-2))), 1.1 * g.px)], { stroke: look.edge, thick: thick + 2.4 * g.px, ...cap });
  for (let k = 0; k + 1 < ends.length; k++) g.line(pts.slice(ends[k], ends[k + 1] + 1), { stroke: k % 2 ? look.cream : red, thick, cap: "butt" });
  g.line(pts.map(([x, y]) => [x - 0.4, y - 0.9]), { stroke: shade(look.cream, 0.5), thick: thick * 0.16, alpha: 0.5 });
}
// A dial around each house: sixty seconds, filled while the house waits.
function dial(g, look, at, w, on, day) {
  const c = mix(look.cream, look.edge, day), n = Math.round(60 * on), at2 = (s, r) => [at[0] + r * Math.sin((s / 60) * TAU), at[1] - r * Math.cos((s / 60) * TAU)]; if (!n) return;
  g.wedge(at, R + 5, -Math.PI / 2, on * TAU - Math.PI / 2, { fill: mix(mix(look.basalt, look.edge, 0.45), mix(look.ground, look.cream, 0.5), day), alpha: 0.9 });
  if (w > 0.02) g.wedge(at, R, -Math.PI / 2, (w / 60) * TAU - Math.PI / 2, { fill: mix(look.lava, look.rust, day * 0.5), alpha: 0.4 });
  g.line(range(n, (i) => [at2(i, R - (i % 5 ? 2.5 : 5)), at2(i, R + 3.2)]), { stroke: c, width: 1.1, alpha: 0.75 });
}
function crack(g, look, at, open, { day, hot, found }) {
  if (open < 0.02) return; const n = 11, d = [Math.cos(-1.02), Math.sin(-1.02)], v = [-d[1], d[0]], spine = range(n, (i) => add(add(at, d, lerp(-30, 30, i / (n - 1)) * open), v, spread(i, 31) * 3.6 * open)), side = (k) => spine.map((p, i) => add(p, v, k * open * 3.7 * Math.sin((Math.PI * i) / (n - 1)) * (0.6 + 0.7 * hash(i, 12 + k)))), shape = [...side(1), ...side(-1).reverse()];
  if (hot > 0.01) g.glow(at, 70, look.lava, 0.8 * hot);
  if (found > 0.01) g.circle(at, 92, { fill: g.radial(at, 92, [[0, alpha(look.quartz, 0.95 * found)], [0.4, alpha(look.quartz, 0.42 * found)], [1, alpha(look.quartz, 0)]]) });
  g.poly(shape, { fill: look.edge, stroke: mix(mix(look.cream, look.lava, hot), look.edge, day), width: 1.4 });
}
// A pin that marks a place that fits. lift: how high above the land it still is.
function pin(g, look, at, lift) {
  if (lift > 560) return; const far = lift * 0.5, L = 33; g.line([add(at, [far, far * 0.6]), add(at, [far + 17, far * 0.6 + 10])], { stroke: look.edge, thick: 1.8, alpha: 0.35 * clamp(1 - lift / 300), cap: "round" }).ellipse(add(at, [far + 19, far * 0.6 + 11]), 7, 4.4, { fill: look.edge, alpha: 0.35 * clamp(1 - lift / 300) }, 0.5);
  const c = [at[0], at[1] - lift - L]; g.line([[at[0], at[1] - lift], c], { stroke: look.edge, thick: 2.6, cap: "round" }).circle(c, 9, { fill: g.radial([c[0] - 3, c[1] - 3.4], 12.5, [[0, shade(look.quartz, 0.5)], [0.4, look.quartz], [1, shade(look.quartz, -0.45)]]), stroke: look.edge, width: 1.4 });
}
const all = { fall: 1, sec: 12, out: 1 }, map = { ...all, day: 1, dial: 1, kept: 1 };
export default {
  ask: "How can you tell how far away an earthquake was?",
  live: true, still: 2.15,
  // p, q: the jolt and the shaking in the kitchen. out: 1 outside the house. aP, aS: the waves close up. run: the rings. h1, h2, h3: each house's rod, 1 unrolled, 2 swung round.
  opening: { p: 0, q: 0, sec: 0, fall: 0, out: 0, aP: 0, aS: 0, run: 0, dial: 0, day: 0, kept: 0, h1: 0, h2: 0, h3: 0, aim: 0, pins: 0, crack: 0, found: 0, left: 0, right: 0, top: 0, dare: 0, one: 0, bx: 0, by: 0 },
  frame: inRoom(A, [-205, -133, 410, 256]), tall: inRoom(T, [-100, -186, 190, 270]),
  title: { set: { q: 0.85 }, frame: inRoom(A, [-205, -133, 410, 256]), tall: inRoom(T, [-100, -186, 190, 270]), room: [0, 0, 1, 1], flood: "edge" },
  beats: [
    { say: "A jolt rattles the kitchen at 4:31 in the morning.", flood: "edge", room: [0, 0, 1, 1], set: { p: 1 }, frame: inRoom(A, [-75, -92, 262, 164]), tall: inRoom(T, [-34, -112, 145, 165]) },
    { say: "Twelve seconds of quiet.", at: "l", flood: "edge", room: [0, 0, 1, 1], set: { sec: 12 }, frame: inRoom(A, [-262, -84, 154, 96]), tall: inRoom(T, [-190, -80, 84, 96]) },
    { say: "Then the whole room swings, and the glass goes over the edge.", flood: "edge", room: [0, 0, 1, 1], set: { q: 1, sec: 12, fall: 1 }, frame: inRoom(A, [-150, -122, 330, 206]), tall: inRoom(T, [-100, -170, 185, 230]) },
    { say: "The jolt came through the ground as a wave. It squeezes the land and lets it go, so the trees crowd together and pull apart.", at: "tr", flood: "basalt", room: [0, 0, 1, 1], set: { ...all, aP: 1, top: 0.6 }, frame: near(A, [-72, -82, 262, 164]), tall: near(T, [-66, -72, 205, 290]) },
    { say: "The second wave is slower and stronger. It shakes the land from side to side, here drawn far larger than life.", at: "tr", flood: "basalt", room: [0, 0, 1, 1], set: { ...all, aS: 1, top: 1 }, frame: near(A, [-14, -46, 205, 128]), tall: near(T, [-34, -58, 150, 215]) },
    { say: "Both waves leave the break in the rock at the same moment. The fast one pulls ahead, so a house farther away waits longer for the slow one.", flood: "basalt", set: { ...all, run: 1, dial: 1, crack: 1 }, frame: [-300, -185, 715, 405], tall: [-180, -290, 375, 710] },
    { say: "Each second of waiting\nmeans about 8 kilometers.", size: "l", at: "tl", set: { ...map, h1: 1, top: 1, one: 1 }, frame: near(A, [-74, -70, 345, 140]), tall: near(T, [-70, -75, 345, 190]) },
    { say: "The first house waited 12 seconds, so the break is about 100 kilometers away, somewhere on this circle. The houses are drawn far too large.", at: "l", set: { ...map, h1: 2, left: 1 }, frame: near(A, [-250, -250, 632, 500]), tall: near(T, [-252, -300, 504, 504]) },
    { say: "The second house draws a circle too. The break has to be on both, and they cross in two places.", at: "r", set: { ...map, h1: 2, h2: 2, aim: 1, pins: 1, right: 1 }, frame: [-292, -232, 520, 330], tall: [-185, -338, 380, 400] },
    { say: "The third circle runs through only one of them. The slow wave falls farther behind with every kilometer, so three waits are usually enough to find the break.", set: { ...map, h1: 2, h2: 2, h3: 2, aim: 1, pins: 1, crack: 1, found: 1 }, frame: [-300, -235, 715, 455], tall: [-190, -290, 400, 710] },
  ],
  play: { say: "Two houses leave two places that fit. Move the break until there is only one.", set: { h3: 0, bx: 0, by: 34, found: 0.4, dare: 1 }, frame: [-300, -268, 715, 490], tall: [-190, -306, 405, 720] },
  handles: [{ keys: ["bx", "by"], ranges: [[-80, 150], [-110, 35]], from: 11, keeps: true, label: ["Where the rock breaks, from left to right", "Where the rock breaks, up and down"], at: (s) => [s.bx, s.by], // on a phone the second pin must stay below the bar at the top
    drag: (p, s, env) => { let x = p[0]; if (env?.tall) while (x < 60 && twin([x, clamp(p[1], -110, 35)], ...HOMES[1])[1] < -246) x += 1; return { bx: x, by: p[1] }; },
    value: (s, env) => { const x = [s.bx, s.by], H = homes(env?.tall), w = H.map((h) => Math.round(wait(h, x))), one = s.h3 > 1.5 || dist(x, twin(x, H[0], H[1])) < 12; return `The first house waits ${w[0]} seconds, the second ${w[1]}, the third ${w[2]}. ${one ? "Only one place fits" : "Two places fit"}`; } }],
  buttons: [{ name: "third", label: "Ask the third house", from: 11, lasts: 2, set: { h3: 2 }, says: "The third circle runs through one of the two places, and the other pin is gone" }, { name: "two", label: "Use only two", from: 11, lasts: 2, set: { h3: 0 }, says: "The third circle rolls back up and the second pin returns" }, { name: "slip", label: "Let the rock break", from: 11, lasts: 12, says: "Two rings run out from the break and each house counts its wait" }],
  thumb: 6, strip: [3, 6, 8, 10],
  draw(g, s, { look, view, t, tall, since, still }) { // for somebody who asked for less motion the clocks have run out already, so all three waits can be compared
    const H = homes(tall), X = [s.bx, s.by], day = s.day, bg = mix(mix(look.basalt, look.ground, day), look.lava, 0.2 * Math.sin(Math.PI * day)), slip = since?.slip ?? Infinity, going = slip <= 12, tau = going ? slip * 5 : mod(t * RATE + START, 52), last = going ? 52 : 45;
    const W = { x: X[0], y: X[1], aP: s.aP, aS: s.aS, beat: t * 5 + 1.1, Rp: tau * FAST * S, Rs: tau * SLOW * S, run: (going ? 1 : s.run) * (1 - smooth((tau - last) / 6)) };
    const [x0, y0, x1, y1] = view, sees = ([x, y], r) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r, inside = s.out <= 0, cuts = g.px < 0.3 ? 3 : g.px < 0.45 ? 2 : 1; g.flood(bg);
    const full = H.map((h) => wait(h, X)), live = H.map((h, i) => { const w = clamp(tau - dist(h, X) / S / FAST, 0, full[i]); return going ? Math.max(w, full[i] * (1 - smooth(slip / 0.35)), full[i] * smooth(slip - 11)) : lerp(w * (1 - smooth((tau - 48) / 3.4)), full[i], smooth(Math.max(s.kept, still ? s.run : 0) * 2.6)); });
    const stage = [s.h1, s.h2, s.h3].map((h) => [smooth((h - 0.3) / 0.7), smooth(h - 1)]), ang = H.map((h, i) => { const a = Math.atan2(X[1] - h[1], X[0] - h[0]); if (i !== 1) return i ? a : a * s.aim;
      // until the third house speaks, the second rod points at the other place that fits
      const Y = twin(X, H[0], H[1]), b = Math.atan2(Y[1] - h[1], Y[0] - h[0]); return b + (mod(a - b + Math.PI, TAU) - Math.PI) * stage[2][1]; });
    const stand = [];
    if (!inside) {
      const Q = landOf(tall), tones = [look.moss, look.ochre, mix(look.moss, look.ochre, 0.5), look.cream, look.rust], ground = (c) => mix(mix(bg, c.tone < 0.12 ? look.sea : tones[Math.floor(c.tone * 5)], lerp(0.09, 0.26, day) * (0.6 + 0.8 * hash(c.tone * 999, 2))), look.edge, 0.12 * (1 - day) * hash(c.tone * 99, 4));
      for (const c of Q.cells) if (sees(c.mid, 85)) { const f = ground(c); g.poly(stirs(W, c.mid, 75) ? finer(c.edge, cuts + 1, true).map(([x, y]) => { const p = moved(W, x, y); return [p[0], p[1]]; }) : c.edge, { fill: f }); }
      // the land between the two rings has felt the jolt and is waiting
      if (W.run > 0.01 && W.Rp > 2) { const k = W.run * (1 - smooth((W.Rp - 520) / 260)); g.circle(X, W.Rp, { fill: g.radial(X, W.Rp, [[0, alpha(look.lava, 0)], [SLOW / FAST - 0.002, alpha(look.lava, 0)], [SLOW / FAST, alpha(look.lava, 0.26 * k)], [1, alpha(look.lava, 0.05 * k)]]) });
        // each front drags a glowing band behind it
        for (const [r, c, deep, a] of [[W.Rp, look.cream, 46, 0.42], [W.Rs, look.lava, 40, 0.62]]) if (r > 2) g.circle(X, r, { fill: g.radial(X, r, [[0, alpha(c, 0)], [Math.max(0.001, 1 - deep / r), alpha(c, 0)], [1, alpha(c, a * k * (1 - smooth((r - 430) / 150)))]]) }); }
      const base = [], fast = [[], [], []], slow = [[], [], []];
      for (const r of Q.rows) { if (!sees(r.mid, r.half + 8)) continue; if (!stirs(W, r.mid, r.half)) { base.push([r.pts[0], r.pts.at(-1)]); continue; }
        const pts = finer(r.pts, cuts).map((p) => moved(W, p[0], p[1])); base.push(pts); for (const [list, k] of [[fast, 2], [slow, 3]]) { let on = -1, a = 0; for (let i = 0; i < pts.length; i++) { const v = i + 1 < pts.length ? Math.min(3, Math.floor((pts[i][k] + pts[i + 1][k]) * 1.75)) - 1 : -1; if (v !== on) { if (on >= 0) list[on].push(pts.slice(a, i + 1)); on = v; a = i; } } } }
      const furrow = mix(mix(look.basalt, look.cream, 0.2), mix(look.ground, look.rust, 0.42), day); g.line(base, { stroke: furrow, width: 1.1 });
      [fast, slow].forEach((list, k) => list.forEach((l, i) => l.length && g.line(l, { stroke: mix(furrow, k ? look.lava : look.cream, 0.45 + 0.27 * i), width: 1.4 + 0.5 * i })));
      if (Q.water) river(g, look, Q.water, { width: 10, map: ([x, y]) => moved(W, x, y).slice(0, 2), t, bank: mix(bg, look.ochre, lerp(0.16, 0.5, day)), alpha: lerp(0.62, 0.9, day), line: 0.8 });
      // the fronts themselves, fading as they spread
      for (const [r, c, w] of [[W.Rp, look.cream, 3], [W.Rs, look.lava, 5]]) if (r > 3 && W.run > 0.01) g.circle(X, r, { stroke: c, width: w, alpha: W.run * Math.min(1, r / 40) * lerp(1, 0.72, clamp(r / 400)) * (1 - smooth((r - 420) / 200)) });
      // quiet ground under the words
      const hush = (k, a, b) => k > 0 && g.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { fill: g.linear(a, b, [[0, alpha(bg, 0.94 * k)], [0.62, alpha(bg, 0.86 * k)], [1, alpha(bg, 0)]]) }), wide = x1 - x0, high = y1 - y0;
      if (!tall) { hush(s.left, [x0, 0], [x0 + wide * 0.42, 0]); hush(s.right, [x1, 0], [x1 - wide * 0.42, 0]); } hush(s.top, [0, y0], [0, y0 + high * (tall ? 0.34 : 0.46)]);
      crack(g, look, X, s.crack, { day, hot: W.run * Math.exp(-tau / 3), found: s.found });
      H.forEach((h, i) => dial(g, look, h, live[i], s.dial, day));
      H.forEach((h, i) => { const c = stage[i][1], r = full[i] * PER * S; if (c > 0.001) g.wedge(h, r, ang[i] - TAU * c, ang[i], { fill: look.cream, alpha: 0.17 }); });
      if (s.dare > 0) { const d = unit(sub(H[1], H[0])), k = s.dare * (1 - smooth((dist(X, twin(X, H[0], H[1])) - 6) / 46)) * (1 - stage[2][1]); if (k > 0.01) g.line([add(H[0], d, -400), add(H[1], d, 500)], { stroke: look.quartz, width: 2.4, dash: [7, 6], alpha: k }); }
      H.forEach((h, i) => { const c = stage[i][1], r = full[i] * PER * S; if (c > 0.001) g.arc(h, r, ang[i] - TAU * c, ang[i], { stroke: look.edge, thick: 3.9, alpha: 0.9 }).arc(h, r, ang[i] - TAU * c, ang[i], { stroke: look.rust, thick: 2.7 }); });
      // a rod that runs up the page starts under the house, so no stump shows below the door
      if (s.dial > 0.9) H.forEach((h, i) => g.with({ clip: [[h[0] - 900, h[1] - 900], [h[0] + 900, h[1] - 900], [h[0] + 900, h[1] + 400 - 403.6 * stage[i][0] * clamp(-6 * Math.sin(ang[i]))], [h[0] - 900, h[1] + 400 - 403.6 * stage[i][0] * clamp(-6 * Math.sin(ang[i]))]] }, () => rod(g, look, h, going && stage[i][0] < 0.5 ? live[i] : lerp(live[i], full[i], stage[i][0]), stage[i][0], ang[i], day)));
      const dusk = mix(look.moss, look.basalt, 0.4 * (1 - day));
      for (const { p, k } of Q.trees) if (sees(p, 24)) { const m = moved(W, p[0], p[1]); stand.push([m[1], () => { const c = mix(mix(shade(dusk, 0.08 * spread(k, 4)), look.cream, m[2] * 0.62), look.lava, m[3] * 0.62), r = 5.1 + 0.6 * spread(k, 2), at = [m[0], m[1] - 6.5], leaf = range(24, (i) => { const a = (i / 24) * TAU, q = r * (1 + 0.05 * Math.sin(3 * a + k) + 0.045 * Math.sin(5 * a + k * 2.3)); return [at[0] + q * Math.cos(a), at[1] + q * 0.95 * Math.sin(a)]; });
        g.ellipse([m[0] + 4, m[1] + 1.2], 6, 2.6, { fill: look.edge, alpha: 0.32 }, 0.3).line([[m[0], m[1]], [m[0], m[1] - 5]], { stroke: look.edge, thick: 1.3 }).poly(leaf, { fill: shade(c, -0.3), stroke: look.edge, width: 1.1 }).ellipse([at[0] - 1.1, at[1] - 1.3], r * 0.68, r * 0.62, { fill: c }).ellipse([at[0] - 1.9, at[1] - 2.2], r * 0.34, r * 0.28, { fill: shade(c, 0.24) }); }]); }
      const calm = ([x, y]) => 1 - (tall ? 0 : s.left * (1 - smooth(((x - x0) / wide - 0.33) / 0.05)) + s.right * (1 - smooth(((x1 - x) / wide - 0.33) / 0.05))) - s.top * (1 - smooth(((y - y0) / high - 0.3) / 0.08));
      for (const { p, h } of Q.woods) { const still = calm(p); if (still > 0.02 && sees(p, 24)) { const m = moved(W, p[0], p[1]); stand.push([m[1], () => g.with({ alpha: Math.min(1, still) }, () => pine(g, look, [m[0], m[1]], h, { color: mix(mix(mix(mix(look.moss, look.basalt, 0.42), look.basalt, 0.35 * (1 - day)), look.cream, m[2] * 0.5), look.lava, m[3] * 0.5) }))]); } }
    }
    const P = Math.max(s.p, 0.8 * s.aP), q = Math.max(s.q, 0.75 * s.aS);
    H.forEach((h, i) => { if (i && inside) return; const m = moved(W, h[0], h[1]), ring = inside ? 0 : m[3] * W.run, k = shaken(t + i, Math.max(P, inside ? 0 : m[2] * W.run), Math.max(q, ring)), own = i ? 0 : 1 - s.out; stand.push([h[1], () => house(g, look, [m[0] + k.dx * own * 0.059, m[1] + k.dy * own * 0.059], { day, m: { ...k, sec: i ? 0 : s.sec, fall: i ? 0 : s.fall }, roof: [look.rust, mix(look.rust, look.ochre, 0.45), mix(look.slate, look.basalt, 0.2)][i], open: i ? 1 : lerp(9, 1, phase(s.out, 0, 0.24)) })]); });
    if (s.pins > 0) { const down = (k) => 600 * (1 - phase(s.pins, k, k + 0.22)) ** 2, Y = twin(X, H[0], H[1]); stand.push([X[1] + 0.1, () => pin(g, look, X, down(0.7))], [Y[1], () => pin(g, look, Y, down(0.78) + 600 * smooth((stage[2][1] - 0.6) / 0.4))]); }
    stand.sort((a, b) => a[0] - b[0]).forEach((f) => f[1]());
    if (inside) return;
    const ink = mix(look.cream, look.ink, day), big = R / g.px, say = (h, i, text, y, o) => { // beside the rod where the rod would cross it, else under the door
      const sn = Math.sin(ang[i]), x = ((y - 0.5 * o.size * g.px) * Math.cos(ang[i])) / Math.max(0.08, sn), room = text.length * o.size * 0.28 * g.px + 5, push = lerp(Math.max(0, x + room), Math.min(0, x - room), smooth(x / 16 + 0.5)); g.label(text, [h[0] + push * stage[i][0] * smooth(sn * 8), h[1] + y], { color: ink, halo: alpha(mix(look.ground, look.cream, 0.5), smooth(day * 6 - 5)), ...o }); };
    H.forEach((h, i) => { const w = live[i], k = clamp(s.dial * 6 - 5) * clamp(w * 3) * smooth((y0 + (y1 - y0) * (tall ? lerp(0.8, 0.95, s.top) : 0.9) - h[1] - 30) / 24) * smooth((x1 - h[0] - 14) / 20); if (k > 0) say(h, i, `${Math.round(w)} s`, tall ? 27 : 25, { size: tall ? 15 : clamp(big * 0.22, 13, 21) + 9 * s.one, bold: true, alpha: k }); const c = clamp(stage[i][0] * 2 - 1); if (c > 0) say(h, i, `${Math.round(dist(h, X) / S)} km`, tall ? 27 + Math.max(16.5, 15.5 * g.px) : lerp(42, 34, s.one), { size: tall ? 12 : 14 + 4 * s.one, alpha: Math.min(c, k) * (tall ? 1 : smooth((big - 56) / 10)) }); });
    if (s.one > 0) { const a = add(H[0], [Math.cos(ang[0]), Math.sin(ang[0])], 9 * PER * S), b = [a[0] + PER * S, a[1]], y = a[1] + 10; g.line([[[a[0] + 0.6, y - 3], [a[0] + 0.6, y + 3]], [[b[0] - 0.6, y - 3], [b[0] - 0.6, y + 3]], [[a[0] + 0.6, y], [b[0] - 0.6, y]]], { stroke: look.ink, width: 1.4, alpha: smooth(s.one * 3 - 2) }).label("8 km", [(a[0] + b[0]) / 2, y + 7 + 7 * g.px], { size: tall ? 13 : 17, bold: true, color: look.ink, alpha: smooth(s.one * 3 - 2) }); }
    if (s.run > 0 && !going) { const at = (r) => { const a = tall ? 1.85 : -0.1; return [X[0] + (r + 7 * g.px) * Math.cos(a), X[1] + (r + (tall ? 14 : 7) * g.px) * Math.sin(a)]; }, k = W.run * smooth(s.run * 3 - 2), o = { size: tall ? 13 : 15, anchor: tall ? "middle" : "start", bold: true }; for (const [r, name, c] of [[W.Rp, "fast", look.cream], [W.Rs, "slow", mix(look.lava, look.cream, 0.25)]]) g.label(name, add(at(r), [0, !tall && W.Rp - W.Rs < 46 * g.px ? (name === "slow" ? 15 : -5) * g.px : 0]), { ...o, color: c, alpha: k * smooth((r - 40) / 30) * (1 - smooth((r - 375) / 55)) }); g.label("the break", [X[0], X[1] + 34 + 8 * g.px], { size: tall ? 13 : 15, color: ink, alpha: k * s.crack }); }
  },
  notes: {
    answer: "An earthquake sends out two waves at once. The fast one, the P wave, squeezes the ground and arrives as a jolt. The slower one, the S wave, shakes it from side to side. The farther they travel, the longer the wait between them: about 8 kilometers for each second. Three waits, from three places, show where the rock broke.",
    meet: [["Warnings on phones", "Sensors near the break feel the fast wave and send out an alert. The message outruns the slow wave, so people farther away get a few seconds, sometimes tens of seconds, to get under a table. Near the break it can come too late."], ["Dogs", "Few people notice the fast wave when it is small. Many animals do, so a dog may jump up seconds before the shaking starts."], ["Thunderstorms", "Lightning works the same way. The flash comes first and the thunder falls behind, about 3 seconds for each kilometer."], ["The middle of the Earth", "The slow wave can't cross liquid. It never comes straight through to the far side of the planet, which is how people learned that the outer core is melted."]],
    number: ["8 km", "How far away the break is for each second between the jolt and the shaking. It works up to about 200 kilometers. Farther off, the waves dive through deeper rock and speed up."],
    wrong: ["The jolt was a small earthquake, and the big one came after it.", "Both come from one break, at the same moment. The jolt is its fast wave and the shaking is its slow one."],
    about: { name: "Earthquake", wiki: "https://en.wikipedia.org/wiki/Earthquake" }, see: ["geology/fault", "weather/lightning", "cartography/gps"],
  },
};
