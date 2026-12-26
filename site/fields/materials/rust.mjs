// Two bolts on a wet windowsill, iron on the left and aluminum on the right, cut open so that one screen shows both walls and the air between them.
// Rust takes three times the room of the iron it came from here (dense oxide about 2, damp rust 6 to 7). When a scale is thick enough it comes off, and the iron below starts again.
import { TAU, add, clamp, hash, lerp, phase, range, smooth, spread, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

// ---- The bolts stand on their heads. 20 units are a millimeter: 10 mm thick, thread cut every 1.5 mm
const FE = -230, AL = 230, R = 100, TOP = -520, CUT = -200, HEAD = 240, SILL = 370, HW = 196, SWELL = 3, EAT = 8.7;
const tri = (u) => 1 - Math.abs(2 * (u - Math.floor(u)) - 1);
const radius = (y) => (y < TOP + 16 ? R - 34 + 18 * ((y - TOP) / 16) : y < CUT ? R - 18 * tri((y - CUT) / 30) : R);
const NICK = -10, YS = [...range(128, (i) => lerp(TOP, HEAD, i / 127)), ...range(17, (i) => NICK - 24 + i * 3)].sort((a, b) => a - b);

// ---- Rust. t counts scales: about one comes off for every step of 1
const EDGES = [-1, 1].map((side) => { const e = [TOP]; for (let i = 0; e.at(-1) < HEAD - 24; i++) e.push(e.at(-1) + 30 + 26 * hash(i, 40 + side)); e[e.length - 1] = HEAD; return e; });
const due = (id, k) => (k <= 0 ? 0 : k + 0.32 * hash(id * 11 + k, 5));                          // when scale number k comes off
const last = (id, t) => { let k = 0; while (due(id, k + 1) <= t) k++; return k; };
const eaten = (y, t, side, q) => EAT * t * (0.95 + 0.3 * wobble(y / 60, 20 + side)) * (q ? q.base + (side > 0 ? q.more : 0) * Math.exp(-(((y - q.y0) / q.wide) ** 2)) : 1); // iron gone at this height

const notch = (y) => 20 * Math.max(0, 1 - Math.abs(y - NICK) / 22), deep = (y, t, side, q) => eaten(y, t, side, q) + (q && side > 0 ? q.nick * notch(y) : 0);  // and with the scratch

/** Where the drop on the iron hangs: on the scale that is growing now. */
function hangs(t, q, y) { const E = EDGES[1], i = Math.max(0, E.findIndex((e) => e >= y) - 1), id = i * 3 + 2, T0 = due(id, last(id, t)), mid = (E[i] + E[i + 1]) / 2; return FE + radius(mid) - deep(mid, t, 1, q) + SWELL * Math.max(0, eaten(mid, t, 1, q) - eaten(mid, T0, 1, q)); }
function beads(g, look, list) { for (const { p, r, side, a = 1 } of list) { // water that clings to a wall
  const q = [[0, -1.1], [0.36, -0.86], [0.72, -0.36], [0.86, 0.2], [0.7, 0.72], [0.34, 0.98], [0, 1.05]].map(([x, y]) => [x * r * side, y * r]), shape = "M" + q[0] + q.slice(1).map((v, i) => { const u = q[i], m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; return ` Q${u} ${m}`; }).join("") + ` L${q.at(-1)} Z`, c = look.water;
  g.with({ at: p, alpha: a }, () => { g.poly(shape, { fill: g.linear([0, -r], [r * 0.7 * side, r], [[0, alpha(shade(c, 0.1), 0.9)], [0.55, alpha(shade(c, 0.4), 0.72)], [1, alpha(shade(c, 0.72), 0.86)]]), stroke: look.edge, width: 1.2 }).line([[0.2, -0.8], [0.4, -0.62], [0.56, -0.3]].map(([x, y]) => [x * r * side, y * r]), { stroke: look.spark, thick: r * 0.1, alpha: side > 0 ? 0.6 : 1 }); }); } }

/** One wall of the iron: every scale on it, those that are falling, and the drop that rides on the wettest one. */
function scales(g, look, t, side, q, { view, x0 = FE, wet = 1, drop } = {}) {
  const E = EDGES[side < 0 ? 0 : 1], wall = (y, tt) => x0 + side * (radius(y) - deep(y, tt, side, q));
  for (let i = 0; i < E.length - 1; i++) { const a = E[i], b = E[i + 1], id = i * 3 + side + 1, now = last(id, t); if (b < view[1] - 700 || a > view[3] + 40) continue;
    for (let k = Math.max(1, now - 1); k <= now + 1; k++) {
      const T0 = due(id, k - 1), T1 = due(id, k), tt = Math.min(t, T1), f = (t - T1) / 0.62; if (tt <= T0 || f > 1) continue;
      const mid = (a + b) / 2, made = (y) => SWELL * (eaten(y, tt, side, q) - eaten(y, T0, side, q)), th = made(mid), split = phase(th, 7, 20), n = 11; if (th < 0.15) continue;
      const ys = range(n, (j) => lerp(a, b, j / (n - 1))), lip = (y, j) => made(y) * (1 - split * 0.5 * Math.abs((2 * j) / (n - 1) - 1) ** 5) * (1 + 0.12 * split * spread(id * 9 + j + k, 6));
      const inn = ys.map((y) => [wall(y, tt), y]), out = ys.map((y, j) => [wall(y, tt) + side * lip(y, j), y]), at = (s) => inn.map((p, j) => add(p, [out[j][0] - p[0], 0], s));
      const peel = phase(t, T1 - 0.16, T1), fall = clamp(f), piv = [wall(b, tt), b - 2], rot = side * (0.13 * peel + 1.5 * fall + 0.8 * fall * spread(id + k, 8)), c = mix(look.rust, look.clay, 0.25 * hash(id + k * 5, 9)), way = 1050 * fall * fall, ledge = Math.max(0, HEAD - 4 - b), out1 = clamp(way - ledge, 0, 84), go = [side * (3 * peel + 46 * smooth(fall * 1.6) + out1), way - out1];
      g.with(fall > 0 ? { clip: [[-5e3, -5e3], [5e3, -5e3], [5e3, SILL + 3], [-5e3, SILL + 3]] } : {}, () => g.with({ at: add(piv, go), rot }, () => g.with({ at: [-piv[0], -piv[1]] }, () => {
        g.poly([...inn, ...[...out].reverse()], { fill: g.linear(inn[5], out[5], [[0, mix(look.rust, look.fire, 0.42)], [0.4, c], [1, shade(c, -0.36)]]), stroke: look.edge, width: 1.1, join: "round" });
        if (th > 5) g.line([0.3, 0.55, 0.78].map((s, j) => at(s + 0.05 * spread(id + j, 3)).slice(j % 2, 11 - (j % 2 ? 0 : 1))), { stroke: shade(c, -0.45), width: 0.9, alpha: 0.7 }).line(at(0.93).slice(1, 8), { stroke: shade(c, 0.35), width: 1, alpha: 0.6 });
        if (split > 0.05) g.line([[inn[0], out[0]], [inn.at(-1), out.at(-1)]], { stroke: look.spark, width: 1.6 * split, alpha: split });
        if (drop && drop.y > a && drop.y <= b && fall < 1) { const come = phase(t, T0 + 0.02, T0 + 0.24); if (come > 0 || k === 1) beads(g, look, [{ p: [out[5][0] - side * 1.5, drop.y - (k === 1 ? 0 : 420 * (1 - come)) + drop.off], r: drop.r, side }]); }
      })));
    } }
}
const BLOTS = range(330, (i) => ({ u: spread(i, 1), y: lerp(TOP + 10, SILL, hash(i, 2)), r: 9 + 25 * hash(i, 3) ** 2, at: 0.95 * hash(i, 4), k: hash(i, 5), i }));
const DEW = [FE, AL].map((x, j) => range(24, (i) => ({ x: x + R * 0.86 * spread(i, 30 + j), y: lerp(-190, 225, hash(i, 32 + j)), r: 3 + 8 * hash(i, 34 + j) ** 2 })));
const CHIPS = range(70, (i) => ({ x: FE + 330 * spread(i, 50) * (0.55 + 0.45 * hash(i, 51)), r: 6 + 13 * hash(i, 52), at: 6 * hash(i, 53) + 0.9, i }));

function walls(iron, t, q, left, right) { const x = iron ? FE : AL, w = (side) => YS.map((y) => [x + side * (radius(y) - (iron ? deep(y, t, side, q) : q && side < 0 ? q.nick * notch(y) : 0) + (side < 0 ? -left : right)), y]); return [...w(-1), ...w(1).reverse()]; }
function front(g, look, iron, t) { // the near half, uncut
  const x = iron ? FE : AL, age = iron ? clamp(t / 1.3) : 0, base = iron ? look.steel : look.tin, c = mix(base, look.rust, 0.92 * age), body = walls(iron, t, null, 0, 0).map(([a, y]) => [a + (iron ? Math.sign(a - x) * age * 7 * (0.6 + 0.6 * wobble(y / 17, a > x ? 3 : 8)) : 0), y]), k = 1 - 0.62 * age;
  g.poly(body, { fill: g.linear([x - R, 0], [x + R, 0], [[0, shade(c, -0.3)], [0.1, shade(c, 0.1 * k)], [0.27, shade(c, 0.78 * k)], [0.4, shade(c, 0.12)], [0.6, shade(c, -0.12)], [0.8, shade(c, -0.52)], [0.93, shade(c, -0.36)], [1, shade(c, -0.6)]]), stroke: look.edge, width: 1.7 });
  g.with({ clip: body }, () => { for (let i = 0; i < 11; i++) { const y = CUT - 30 * i; g.line([[x - R, y + 7], [x + R, y - 7]], { stroke: shade(c, -0.55), thick: 7, alpha: 0.75 - 0.25 * age }).line([[x - R, y - 7], [x + R * 0.2, y - 13]], { stroke: shade(c, 0.6 * k), thick: 3, alpha: 0.7 * k }); } });
  const h = [[x - HW, HEAD], [x + HW, HEAD], [x + HW, SILL - 14], [x + HW - 26, SILL], [x - HW + 26, SILL], [x - HW, SILL - 14]]; g.poly(h, { fill: c, stroke: look.edge, width: 1.7 });
  for (const [a, b, l] of [[-HW, -98, 0.16], [-98, 98, 0.42], [98, HW, -0.42]]) { const m = (a + b) / 2; g.poly([[x + a, HEAD], [x + b, HEAD], [x + b, SILL - 14], ...range(9, (i) => { const u = i / 8; return [x + lerp(b, a, u), SILL - 14 + 13 * Math.sin(u * Math.PI)]; })], { fill: g.linear([x + a, HEAD], [x + b, SILL], [[0, shade(c, l * k + 0.08)], [0.5, shade(c, l * k)], [1, shade(c, l * k - 0.14)]]), stroke: look.edge, width: 1 }); if (m < 10) g.line([[x + a + 4, HEAD + 4], [x + b - 4, HEAD + 4]], { stroke: shade(c, 0.7 * k), width: 1.4, alpha: 0.8 }); }
  if (iron && age > 0) g.with({ clip: [body, h] }, () => { for (const m of BLOTS) { const on = phase(age, m.at * 0.8, m.at * 0.8 + 0.2); if (on <= 0) continue; const wide = m.y > HEAD ? HW : R, p = [x + wide * Math.sin(m.u * 1.5), m.y], s = m.r * on, z = range(8, (j) => { const a = (j / 8) * TAU, w = s * (0.7 + 0.5 * hash(m.i * 8 + j, 6)); return [p[0] + w * Math.cos(a) * (0.5 + 0.5 * Math.cos(m.u * 1.4)), p[1] + w * Math.sin(a) * 1.15]; }), d = -0.32 * Math.max(0, m.u) + 0.12 * Math.max(0, -m.u), tone = mix([shade(look.rust, -0.42), look.rust, look.clay, mix(look.rust, look.fire, 0.36)][Math.floor(m.k * 4)], look.rust, 0.15);
    g.poly(z.map((v) => add(v, [2.4, 3.4])), { fill: shade(look.rust, -0.62), alpha: 0.75 }).poly(z, { fill: shade(tone, d) }); if (s > 14) g.line(z.slice(4, 7), { stroke: shade(tone, 0.4), width: 1.2, alpha: 0.7 }); } });
}
function section(g, look, iron, t, q) { // the far half, its cut face toward us
  const x = iron ? FE : AL, c = iron ? mix(look.steel, look.spark, 0.24) : mix(look.tin, look.spark, 0.2); const w = walls(iron, t, q, 0, 0);
  const h = [[x - HW, HEAD], [x + HW, HEAD], [x + HW, SILL - 14], [x + HW - 26, SILL], [x - HW + 26, SILL], [x - HW, SILL - 14]], pen = { stroke: look.edge, width: 1.7, join: "round" }, tone = { fill: g.linear([x - R, -200], [x + R, 300], [[0, shade(c, 0.12)], [1, shade(c, -0.1)]]) };
  g.poly(h, { ...tone, ...pen }).poly(w, { ...tone, ...pen }).poly([[-1, -6], [1, -6], [1, 8], [-1, 8]].map(([u, v]) => [x + u * (R - (iron ? eaten(HEAD, t, u, q) : 0) - 2), HEAD + v]), { fill: tone.fill }); g.hatch([w, h], { gap: 13, slope: iron ? 1 : -1, stroke: shade(c, -0.4), width: 0.8, alpha: 0.42 });
}
/** The clear skin on the aluminum, on the wall that faces us in the gap. thick is drawn thousands of times too large. */
function skin(g, look, thick, nick, heal) { if (thick < 0.05) return; const f = (y) => nick * notch(y), ys = YS;
  for (const s of [-1, 1]) { const n = (y) => (s < 0 ? f(y) : 0), k = (y) => thick * (n(y) > 0.01 ? heal : 1), a = ys.map((y) => [AL + s * (radius(y) - n(y)), y]), b = ys.map((y, i) => [a[i][0] + s * k(y), y]);
    g.poly([...a, ...[...b].reverse()], { fill: mix(look.glass, look.spark, 0.25), alpha: 0.95 }).line(b, { stroke: look.edge, width: 1.2 }).line(b.map((p, i) => [lerp(p[0], a[i][0], 0.4), p[1]]), { stroke: look.spark, width: 1.4, alpha: 0.95 }); } }

const OLD = 5.7, moment = (s, since, going) => { // how far the rust has come, and the scratch it started from
  const damp = phase(s.wet, 0.3, 0.92), nick = going ? phase(since, 0.55, 0.8) : 0, heal = going ? phase(since, 0.85, 1.15) : 1, t = going ? s.t + 4.6 * damp * smooth((since - 1.1) / 5.6) : s.t, k = phase(s.play, 0.25, 0.95); return { nick, heal, t, k, q: k > 0 ? { base: lerp(1, 0.16, k), more: k, y0: NICK, wide: 62, nick } : null }; };
export default {
  ask: "Why does iron rust away when aluminum doesn't?",
  opening: { t: OLD, cut: 0, skin: 7, wet: 1, line: 0, dims: 0, play: 0 },
  frame: [-560, -560, 1120, 1060], tall: [-450, -560, 900, 1060],
  title: { frame: [-930, -420, 1420, 887], tall: [-440, -540, 880, 1040], room: [0, 0, 1, 1], tallRoom: [0, 0.03, 1, 0.8], at: "l" },
  beats: [
    { say: "Two bolts have stood on a wet windowsill for years. The iron one is brown and coming apart. The aluminum one still shines.", set: {}, frame: [-470, -560, 940, 1010], tall: [-450, -560, 900, 1020], at: "l" },
    { say: "Go back to the first day and cut both of them open. The metal is bright, right to the edge.", set: { t: 0, cut: 1, skin: 0 }, frame: [-470, -420, 940, 800], tall: [-440, -430, 880, 820], at: "r" },
    { say: "Rain leaves a drop on each. On the aluminum, oxygen from the air makes a clear, tight skin in an instant. (It is drawn thousands of times too thick.)", set: { t: 0.2, cut: 1 }, frame: [-300, -190, 600, 375], tall: [-250, -250, 500, 560], room: [0, 0, 1, 1], at: "bc" },
    { say: "On the iron, water and oxygen make rust. It takes up several times the room of the iron it came from. (The dashed line was the edge on the first day.)", set: { t: 0.93, cut: 1, line: 1, dims: 1 }, frame: [-262, -78, 200, 160], tall: [-226, -92, 150, 210], at: "r" },
    { say: "It swells,\nit cracks,\nand it falls\naway.", size: "l", set: { t: 1.33, cut: 1, line: 1 }, frame: [-222, -180, 540, 338], tall: [-222, -300, 400, 560], room: [0, 0, 1, 1], at: "tc" },
    { say: "That leaves bare iron, and the next drop starts all over again.", set: { t: 4.3, cut: 1, line: 1 }, frame: [-398, -150, 300, 270], tall: [-320, -260, 380, 540], at: "r" },
    { say: "Rust lets go of the iron, so water always gets back in. The skin on aluminum holds on and keeps it out.", set: { t: OLD, cut: 1, line: 0 }, frame: [-470, -440, 940, 890], tall: [-450, -470, 900, 930], at: "l" },
  ],
  play: { say: "Scratch both bolts\nand wait a few years.\nThen pull the drops away\nfrom the scratches\nand try again.", set: { t: 0.16, play: 1 }, frame: [-300, -190, 600, 375], tall: [-250, -250, 500, 560], room: [0, 0, 1, 1], at: "tc" },
  handles: [{ key: "wet", min: 0, max: 1, label: "Where the drops hang", value: (s) => (s.wet > 0.75 ? "A drop hangs on each scratch, so the iron can rust" : s.wet > 0.3 ? "The drops have moved below the scratches, and rust is slow" : "The walls are dry, so nothing rusts"), from: 8, at: (s, env) => { const y = NICK + (1 - s.wet) * 150, since = env.since?.scratch ?? Infinity, m = moment(s, since, since < 1e5); return [hangs(m.t, m.q, y) + 10, y]; } }],
  buttons: [{ name: "scratch", label: "Scratch both", from: 8, lasts: 7, says: (s) => (s.wet > 0.6 ? "The aluminum has closed over its scratch. The iron is eaten in deep behind its own" : "Both scratches are still small, because there is no water on them") }],
  draw(g, s, env) {
    const { look, view, px } = env, since = env.since?.scratch ?? Infinity, going = env.hands && since < 1e5, wide = view[2] - view[0], old = clamp(s.t / 5), { nick, heal, t, k, q } = moment(s, since, going);
    // ---- the sill, wet
    if (view[3] > SILL - 10) { const y1 = SILL + 128, c = look.wood, a = view[0] - 20, b = view[2] + 20;
      g.rect(a, SILL, b - a, y1 - SILL, { fill: g.linear([0, SILL], [0, SILL + 150], [[0, shade(c, 0.1)], [0.3, c], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1.6 }).rect(a, y1, b - a, 26, { fill: g.linear([0, y1], [0, y1 + 26], [[0, alpha(look.shadow, 0.5)], [1, alpha(look.shadow, 0)]]) });
      for (const i of range(14)) { const x = a + ((i + 0.7 * hash(i, 71)) / 14) * (b - a), w = 5 + 6 * hash(i, 72); g.poly([[x - w, y1], [x - w * 0.8, y1 + w], [x, y1 + w * 1.7], [x + w * 0.8, y1 + w], [x + w, y1]], { fill: shade(look.water, 0.35), stroke: look.edge, width: 1 }); }
      g.line(range(11, (i) => range(26, (j) => [lerp(a, b, j / 25), SILL + 14 + i * 11 + 5 * wobble(j / 5 + i, 60 + (i % 3))])), { stroke: shade(c, -0.4), width: 0.9, alpha: 0.45 });
      for (const [x, k] of [[FE, -0.55], [AL, 0.3]]) g.poly([[x - HW + 20, SILL], [x + HW - 20, SILL], [x + HW - 50, SILL + 60], [x - HW + 50, SILL + 60]], { fill: g.linear([0, SILL], [0, SILL + 60], [[0, alpha(shade(k < 0 ? mix(look.steel, look.rust, clamp(s.t)) : look.tin, k), 0.55)], [1, alpha(c, 0)]]) });
      if (old > 0) g.poly(range(30, (i) => { const u = (i / 30) * TAU; return [FE + 26 + (270 + 40 * wobble(i, 4)) * Math.cos(u), SILL + 26 + (24 + 7 * wobble(i, 7)) * Math.sin(u)]; }), { fill: shade(look.rust, -0.25), alpha: 0.5 * old });
      g.line([[a, SILL], [b, SILL]], { stroke: look.edge, width: 1.6 }).line([[a, SILL + 4], [b, SILL + 4]], { stroke: look.spark, width: 1.3, alpha: 0.55 });
      for (const m of CHIPS) { const on = clamp((s.t - m.at) * 3); if (on > 0 && s.t > 1) g.poly(range(6, (j) => { const u = (j / 6) * TAU + m.i, w = m.r * on * (0.7 + 0.5 * hash(m.i * 6 + j, 3)); return [m.x + w * 1.3 * Math.cos(u), SILL - 2 - m.r * 0.18 + Math.min(4, w * 0.42 * Math.sin(u))]; }), { fill: mix(look.rust, [look.edge, look.clay, look.fire][m.i % 3], 0.24), stroke: look.edge, width: 0.8 }); } }
    // ---- cut open, the far halves
    if (s.cut > 0) {
      section(g, look, true, t, q); section(g, look, false, t, q); skin(g, look, 7 * smooth(s.skin / 7), nick, heal);
      const drop = { y: NICK, off: (1 - s.wet) * 150, r: 27 };
      scales(g, look, t, -1, q, { view }); scales(g, look, t, 1, q, { view, drop: s.cut > 0.9 && t > 0.01 ? drop : null });
      beads(g, look, [...(s.skin > 6.8 || s.t > 0 ? [{ p: [AL - R - 7 + 1, NICK + drop.off - 300 * (1 - clamp(s.t / 0.12))], r: 27, side: -1 }] : [])]);
      if (s.t > 0.05 && k < 0.05) beads(g, look, [[-150, 11], [118, 14], [170, 8], [-96, 7]].map(([y, r]) => ({ p: [AL - R - 6, y - 300 * (1 - clamp(s.t / 0.16))], r, side: -1 })));
      if (s.line > 0) { g.line([[FE + R, lerp(-60, -200, s.line)], [FE + R, lerp(-60, HEAD, s.line)]], { stroke: look.ink, width: 1.4, dash: [6, 6], alpha: s.line }); }
      if (s.dims > 0.02) { const y = 56, a = FE + R - eaten(y, t, 1, q), L = SWELL * eaten(y, t, 1, q), o = { size: 15, alpha: s.dims };
        g.arrow([a, 34], [FE + R, 34], { stroke: look.ink, width: 1.6, head: 6, both: true, alpha: s.dims }).label("iron used up", [a - 5, 34], { ...o, anchor: "end" }).arrow([a, 62], [a + L * 0.97, 62], { stroke: look.spark, width: 1.8, head: 7, both: true, alpha: s.dims }).label("rust made", [a - 5, 62], { ...o, anchor: "end" }); }
    }
    // ---- the near halves, which slide away
    if (s.cut < 1) { const d = 1500 * s.cut ** 1.6; for (const iron of [true, false]) g.with({ at: [iron ? -d : d, 0] }, () => { front(g, look, iron, s.t); const D = DEW[iron ? 0 : 1]; for (const b of D) if (!iron || Math.abs(b.x - FE) < R - 14 - eaten(b.y, s.t, b.x < FE ? -1 : 1)) g.circle([b.x, b.y], b.r, { fill: alpha(shade(look.water, 0.45), 0.55), stroke: look.edge, width: 0.8 }).circle([b.x - b.r * 0.3, b.y - b.r * 0.34], b.r * 0.26, { fill: look.spark }); }); }
    // ---- two nails scratch the walls
    if (going && since < 1.5) for (const side of [-1, 1]) { const push = phase(since, 0.4, 0.8) * (1 - phase(since, 0.85, 1.1)), y = NICK + 330 * (1 - phase(since, 0, 0.4)) + 330 * phase(since, 1.1, 1.5), x = side * (108 + 41 * push), l = -side; const c = look.steel;
      g.poly([[x, y], [x + l * 26, y - 7], [x + l * 96, y - 7], [x + l * 96, y - 15], [x + l * 103, y - 15], [x + l * 103, y + 15], [x + l * 96, y + 15], [x + l * 96, y + 7], [x + l * 26, y + 7]], { fill: g.linear([0, y - 8], [0, y + 8], [[0, shade(c, 0.2)], [0.3, shade(c, 0.6)], [0.6, c], [1, shade(c, -0.5)]]), stroke: look.edge, width: 1.3 }); }
  },
  notes: {
    answer: "Iron, water and oxygen make rust, and rust takes up several times the room of the iron it came from. So it cracks, flakes off and bares fresh iron to the next drop. Aluminum joins with oxygen too, but its skin is thin and tight and stays on, so air and water can't reach the metal below.",
    meet: [
      ["Stainless steel", "Mix at least 10.5 percent chromium into steel and it grows a tight skin of its own, much as aluminum does. Scratch it, and the skin comes back."],
      ["Cracked concrete", "Steel bars that rust inside a wall swell so much that they push the concrete off from the inside."],
      ["Aluminum foil", "A kitchen roll of foil has this skin on both sides. Salt or acid can still get through it, so tomato sauce eats holes in foil."],
      ["Mars", "The planet is red because its dust is full of iron that has joined with oxygen."],
    ],
    number: ["5 nm", "The skin on aluminum after several years. Twenty thousand of them would be as thick as a sheet of paper."],
    wrong: ["Aluminum doesn't react with air.", "It reacts faster than iron does. The skin it makes is what stops it."],
    about: { name: "Rust", wiki: "https://en.wikipedia.org/wiki/Rust" }, see: ["materials/reinforced-concrete", "chemistry/combustion", "chemistry/reaction-rate", "electricity/battery"],
  },
};
