// One thread goes in, a hundred viruses come out. Virus and cell are drawn at one true scale, 1 unit = 1 nanometer, and one number, T, is the
// time since landing in minutes. Everything inside the cell is worked out from it: what has been cut up, copied, built and put together.
// The red thread in the cell is drawn at its full length, 57,460 nm (169,000 letters, a third of a nanometer each). The virus stands at [0, 0].
import { add, clamp, cubic, dist, hash, lerp, part, polar, range, smooth, spread, sub, TAU, through, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { crowd, lumps, near, ribosome, track, within } from "./parts.mjs";
import { CUT, FEET, folded, helix, paints, reach, tangle, thread, turnOf, virus } from "./_virus.mjs";

// ---- the cell: a rod 2,000 long and 760 thick, leaning so that the virus stands upright on its rounded end. u runs along it, v across it
const R = 380, LEN = 1240, FAT = 29, LONG = 57460, ARC = 56, S = (t) => smooth(clamp(t));
const lean = (deg) => { const f = (deg * Math.PI) / 180, d = [Math.cos(f), Math.sin(f)], n = [-d[1], d[0]]; return { f, d, n, W: (u, v) => [u * d[0] + v * n[0], R + u * d[1] + v * n[1]], UV: ([x, y]) => [x * d[0] + (y - R) * d[1], x * n[0] + (y - R) * n[1]] }; };
const FLAT = lean(20), STEEP = lean(62), inCell = (u, v, m) => Math.hypot(u - clamp(u, 0, LEN), v) < R - FAT - m;
const READ = [505, 165], COPY = [990, -10], BUILD = [640, 0]; // where the cell reads, where it copies, and where the parts come together
/** The burst: everything is carried out through the upper side, away from the wall that stays. */
const spill = (u, v, b) => [u + b * (u - 560) * 0.28 * S((u - 60) / 500) * (u > 560 ? S((70 - v) / 220) : 1), 350 - (350 - v) * (1 + 0.64 * b * S((u - 235) / 430))];

const stray = (x, y, k = 0) => { const a = Math.atan2(y, x), r = Math.hypot(x, y), edge = 0.92 + 0.045 * Math.sin(3 * a + 1 + k) + 0.06 * Math.sin(4 * a + 2.4 - k) + 0.05 * Math.sin(7 * a + k * 2); return r < edge ? 0 : 4 + 9 * (r - edge); };
const soft = (w, a, n = 9) => range(n, (i) => [(w * (n - i)) / n, a]); // shade that deepens toward an edge
const cache = {};
/** Everything that has a fixed place in the cell, worked out once for each lean. */
function world(tall) {
  if (cache[tall]) return cache[tall]; const G = tall ? STEEP : FLAT, { W, UV } = G, ball = tall ? [30, 10, 335, 305] : [62, 26, 358, 300], home = ([x, y]) => { const [u, v] = UV([x, y]); return stray((u - ball[0]) / ball[2], (v - ball[1]) / ball[3]) + (inCell(u, v, 14) ? 0 : 6 + Math.hypot(u - ball[0], v - ball[1]) / 40); };
  const a0 = W(READ[0] - 215, READ[1] - 36), a1 = W(READ[0] + 215, READ[1] - 46), seg = through(range(8, (i) => W(READ[0] - 215 + (430 * i) / 7, READ[1] - 40 + [4, -3, 1, 4, 0, -4, 0, -6][i])), 12), walk = tangle([0, 62], [0.2, 1], LONG - 1000, home, 3), end = walk.at(-1), pre = sub(end, walk.at(-3)), link = cubic(end, add(end, pre, 6), add(a0, sub(a1, a0), -0.3), seg[0], 40);
  const red = [[0, 38], [0, 50], ...walk], line = [...link, ...seg.slice(1)];
  const own = tangle(W(620, -60), [1, 0.4], 21000, (p) => { const [u, v] = UV(p); return stray((u - 885) / 350, v / 250, 2.2); }, 11), bits = range(66, (i) => own.slice(i * 40, i * 40 + 41));
  const spots = []; for (let i = 0; i < 62; i++) { let best = null; for (let k = 0; k < 12; k++) { const q = [-330 + 1900 * hash(i * 13 + k, 61), -330 + 660 * hash(i * 13 + k, 62)]; if (!inCell(...q, 26) || (!tall && Math.abs(W(...q)[0]) < 190 && W(...q)[1] < 128) || (Math.abs(q[0] - READ[0]) < 200 && Math.abs(q[1] - READ[1]) < 90)) continue; const s = Math.min(999, ...spots.map((p) => dist(p, q))); if (!best || s > best.s) best = { q, s }; } if (best) spots.push(best.q); }
  // a hundred new viruses in three layers, the deepest first, and four in front that the story looks at while they are put together
  const mid = W(...BUILD), crew = (tall ? [[-66, -150], [66, -150], [-66, 146], [66, 146]] : [[-240, -8], [-82, -8], [80, -8], [242, -8]]).map((o, i) => { const [u, v] = UV(add(mid, o)); return { u, v, rot: 0, layer: 3, t: [22, 20.96, tall ? 20.38 : 20.32, 17.8][i], id: 200 + i }; }), pop = [];
  const taken = [...crew.map((o) => { const [x, y] = W(o.u, o.v); return [x - 68, y - 138, x + 68, y + 138]; }), ...(tall ? [] : [[mid[0], mid[1] + 110, mid[0] + 310, mid[1] + 240]])], free = (p) => taken.every((k) => p[0] < k[0] || p[1] < k[1] || p[0] > k[2] || p[1] > k[3]), aside = spots.map((q) => (free(W(...q)) ? q : null));
  spots.forEach((q, i) => { if (aside[i]) return; const c = W(...q); for (let r = 20; r < 460 && !aside[i]; r += 14) for (let k = 0; k < 18 && !aside[i]; k++) { const p = polar(r, (k * TAU) / 18 + i, c), z = UV(p); if (free(p) && inCell(...z, 26) && aside.every((o) => !o || dist(o, z) > 58)) aside[i] = z; } aside[i] ??= q; });
  // and beside the last virus a few of them are left loose in the water, clear of its legs and of the words
  const star = W(...spill(crew[3].u, crew[3].v, 1)), seats = (tall ? [[84, -72], [-76, 30], [62, 158], [-34, 176]] : [[-101, -42], [82, -64], [166, 92], [-134, 86]]).map((o) => add(star, o)), away = aside.map((q) => W(...spill(...q, 1))), apart = away.map((p) => { const d = sub(p, star), m = Math.hypot(...d) || 1; return m < 420 ? sub(add(star, d, (430 + m / 4) / m), p) : [0, 0]; });
  for (const z of seats) { let n = -1; away.forEach((p, i) => { if (!p.used && (n < 0 || dist(p, z) < dist(away[n], z))) n = i; }); away[n].used = true; apart[n] = sub(z, away[n]); }
  [34, 34, 28].forEach((n, layer) => { const mine = []; for (let i = 0; i < n; i++) { let best = null; for (let k = 0; k < 40; k++) { const id = layer * 5000 + i * 41 + k, q = [-340 + 1920 * hash(id, 71), -340 + 680 * hash(id, 72)], rot = TAU * hash(id, 73), up = turn([0, -1], rot), c = W(...q), h = add(c, up, 56), e = add(c, up, -108); if (!inCell(...UV(h), 52) || !inCell(...UV(e), 34)) continue; const m = [h, add(c, up, -52)], s = Math.min(999, ...mine.flatMap((o) => o.m.flatMap((a) => m.map((b) => dist(a, b))))); if (!best || s > best.s) best = { u: q[0], v: q[1], rot, m, s, c }; }
    if (best) { mine.push(best); const by = sub(best.c, mid), close = tall ? Math.abs(by[0]) < 300 && Math.abs(by[1]) < 470 : Math.abs(by[0]) < 460 && Math.abs(by[1]) < 290; pop.push({ ...best, layer, id: layer * 40 + i, t: close ? 24 + 4.4 * hash(i, 75 + layer) : 16.7 + 11.7 * ((i * 0.618 + layer * 0.21) % 1) }); } } });
  return (cache[tall] = { G, red, line, own, bits, spots, aside, apart, crew, pop: [...pop, ...crew] });
}
const hero = (tall) => { const { G, crew } = world(tall), h = crew[3]; return G.W(...spill(h.u, h.v, 1)); }; // where one of the hundred ends up
const box = ([x, y], w, h, dx = 0, dy = 0) => [x - w / 2 + dx, y - h / 2 + dy, w, h];
const WIDE = { frame: [-385, -250, 1945, 1440], tall: [-385, -262, 1362, 2125], room: [0, 0.03, 1, 0.99] };

export default {
  ask: "How does a virus make more of itself?",
  live: true, still: 0.6,
  // T: minutes since landing. coat: the front of the head cut away. cut: the front of the cell drawn off. knob: 0 the knobs this virus fits, 1 a different shape. watch: the stopwatch. calm: the others drift clear of one
  opening: { T: 0, coat: 0, cut: 0, knob: 0, watch: 0, calm: 0 },
  frame: [-140, -278, 280, 352], tall: [-122, -280, 244, 380],
  title: { set: {}, at: "tl", room: [0.3, 0.02, 1, 1], tallRoom: [0, 0.2, 1, 1] },
  beats: [
    { say: "A virus lands on a bacterium, a single cell that lives in the gut. The cell is ten times as long as the virus.", at: "tr", set: {}, ...WIDE },
    { say: "Inside its coat is one long thread of DNA, the instructions for building this virus. It has nothing that can carry them out.", at: "r", set: { coat: 1 }, frame: [-50, -250, 100, 92], tall: [-48, -268, 96, 128], room: [0, 0, 0.7, 1] },
    { say: "Each foot fits a knob on the cell's skin.", at: "l", set: { coat: 1, cut: 1, T: 0.15 }, frame: [-150, -58, 108, 92], tall: [-140, -66, 76, 104], room: [0.3, 0, 1, 1] },
    { say: "With its feet locked on, the tail squeezes to less than half its length and drives a hard tube through the wall.", at: "bc", on: "jelly", set: { coat: 1, cut: 1, T: 0.5 }, frame: [-92, -106, 184, 160], tall: [-96, -196, 192, 292] },
    { say: "The thread shoots in, and the empty coat stays outside. Stretched out, the thread is 280 times as long as the virus.", at: "l", set: { coat: 1, cut: 1, T: 1.5 }, frame: [-382, -200, 1130, 990], tall: [-385, -230, 960, 1330], room: [0.375, 0, 1, 1] },
    { say: "For twelve minutes there is no new virus in the cell. There are only the instructions, and the cell reads them as if they were its own.", at: "bl", flood: "jelly", set: { coat: 1, cut: 1, T: 6 }, frame: box(FLAT.W(READ[0] - 13, READ[1]), 246, 132), tall: box(STEEP.W(...READ), 172, 236, 5, 2) },
    { say: "The first tools it builds cut up the cell's own DNA, the plum thread. The pieces go into copies of the red one, again and again.", at: "bl", flood: "jelly", set: { coat: 1, cut: 1, T: 12.9 }, frame: box(FLAT.W(...COPY), 600, 322, -42, -4), tall: box(STEEP.W(...COPY), 350, 560) },
    { say: "Next it builds heads, tails and legs, and they lock together. A motor packs one thread into each head, then the tail goes on, then the legs.", at: "br", flood: "jelly", set: { coat: 1, cut: 1, T: 20 }, frame: box(FLAT.W(...BUILD), 590, 276, 0, 4), tall: box(STEEP.W(...BUILD), 262, 560, 0, -4) },
    { say: "Half an hour after one thread went in, a hundred viruses come out.", size: "l", at: "l", set: { coat: 1, cut: 1, T: 30 }, frame: [-385, -330, 1430, 1470], tall: [-385, -330, 1500, 2100], room: [0.33, 0, 1, 1] },
    { say: "None of them can build anything alone. A virus brings the instructions, and only a living cell has the machines to carry them out.", at: "r", set: { coat: 1, cut: 1, T: 30, calm: 1 }, frame: box(hero(false), 250, 284, 2, 10), tall: box(hero(true), 226, 320, 4, 4), room: [0.02, 0, 0.7, 1] },
  ],
  play: { say: "Turn the watch through half an hour. Then change the knobs, so the virus can't hold on, and find out what the cell does with the same time.", at: "l", set: { T: 0, calm: 0, watch: 1 }, frame: [-385, -250, 2065, 1440], tall: [-440, -330, 1430, 2250], room: [0.37, 0, 0.985, 0.97] },
  buttons: [
    { name: "other", label: "Change the knobs", from: 11, lasts: 2.8, set: { knob: 1 }, says: (s) => `The knobs turn black and pointed. The virus loses its grip and drifts off. ${tells({ ...s, knob: 1 })}` },
    { name: "same", label: "Put them back", from: 11, lasts: 2.8, set: { knob: 0 }, says: (s) => `The knobs are round again, and the virus holds on. ${tells({ ...s, knob: 0 })}` },
  ],
  handles: [{ key: "T", min: 0, max: 30, keeps: true, label: "The hand of the stopwatch, in minutes since landing", from: 11, value: (s) => tells(s), at: (s, env) => { const { c, r } = dial(env); return polar(r * 0.8, (s.T / 30) * TAU - Math.PI / 2, c); }, drag: (p, s, env) => { const { c } = dial(env), t = ((((Math.atan2(p[1] - c[1], p[0] - c[0]) + Math.PI / 2) / TAU) % 1 + 1) % 1) * 30; return s.T > 21 && t < 9 ? 30 : s.T < 9 && t > 21 ? 0 : t; } }],
  thumb: 0, strip: [2, 5, 8, 9],
  draw(g, s, env) {
    const { look, view, px } = { ...env, px: g.px }, t = env.t ?? 0, shape = S(part(s.knob, 0, 0.24)), T = s.T * (1 - S(part(s.knob, 0.04, 0.5))), K = S(part(s.knob, 0.46, 0.74)), H = s.T * S(part(s.knob, 0.7, 1)), /* new knobs undo it all in order: the infection runs back, the virus lets go, and then the cell has its own half hour */ X = world(env.tall), { G } = X, { W, UV, f } = G, b = part(T, 28.7, 30) ** 0.8, out = lerp(-R - 60, LEN + R + 60, S(s.cut)), seen = (c, r) => near(env, c[0] - r, c[1] - r, c[0] + r, c[1] + r);
    g.flood(look.ground);
    // ---- the outline. When nothing holds it up, the cell grows, pinches in the middle and becomes two
    const len = LEN + 130 * part(H, 0, 22), pin = S(part(H, 15, 28.5)), waist = len / 2, girth = (u) => { const e = Math.max(0, pin * R - Math.abs(u - waist)); return u < 0 ? Math.sqrt(Math.max(0, R * R - u * u)) : u > len ? Math.sqrt(Math.max(0, R * R - (u - len) ** 2)) : Math.sqrt(Math.max(0, R * R - e * e)); };
    const run = [...range(ARC, (i) => -R * Math.cos((i / ARC) * (Math.PI / 2))), ...[...range(62, (i) => (len * i) / 61), ...(pin > 0 ? range(41, (i) => waist + pin * R * Math.sin(((i - 20) / 20) * (Math.PI / 2))) : [])].sort((p, q) => p - q), ...range(ARC, (i) => len + R * Math.sin(((i + 1) / ARC) * (Math.PI / 2)))], ring = [...run.map((u) => [u, -girth(u)]), ...run.slice(1, -1).reverse().map((u) => [u, girth(u)])];
    const P = ring.map(([u, v]) => W(u, v)), N = P.map((p, i) => { const d = unit(sub(P[(i + 1) % P.length], P[(i + P.length - 1) % P.length])); return [d[1], -d[0]]; }), off = (k) => P.map((p, i) => add(p, N[i], -k));
    tails(g, look, W, girth, t, view);
    if (b < 1) for (const [k, a] of soft(58, 0.042, 7)) g.poly(P.map(([x, y]) => [x + k * 0.6, y + k * 0.8]), { fill: look.shadow, alpha: a * (1 - b) });
    // ---- inside
    if (out > -R - 50) {
      const inner = off(FAT - 3); g.poly(b > 0 ? ring.map((q, i) => { const [u, v] = UV(inner[i]); return W(...spill(u, v, v < 0 ? b : b * 0.05)); }) : inner, { fill: look.jelly, alpha: 1 - b });
      if (b < 1) g.with({ alpha: 1 - b }, () => { g.with({ clip: inner }, () => { for (const [k, a] of soft(190, 0.036, 6)) g.line([...inner, inner[0]], { stroke: look.skin, thick: k, alpha: a }); }); crowd(g, look, { box: [-420, -20, 1700, 2100], gap: 50, seed: 4, keep: (p) => (pin > 0 ? within(inner, p) : inCell(...UV(p), 12)) }); });
      // the cell's own machines
      const step = S(part(T, 13, 17.5)), at = X.spots.map((q, i) => { let [u, v] = [lerp(q[0], X.aside[i][0], step), lerp(q[1], X.aside[i][1], step)]; if (H > 0) { u = u * (len / LEN) + (Math.abs(u - LEN / 2) < 90 ? (u < LEN / 2 ? -95 : 95) * pin : 0); const m = Math.max(0, girth(u) - 58); v = clamp(v, -m, m); } const p = W(...spill(u, v, b)); return s.calm * b > 0 ? add(p, X.apart[i], S(s.calm) * b) : p; }).filter((c) => seen(c, 20)); if (px < 0.62) at.forEach((c, i) => ribosome(g, look, { at: c, scale: 0.13, rot: hash(i, 9) * TAU })); else { const dots = (o, w, c) => g.line(at.map((p, i) => { const q = polar(o, hash(i, 9) * TAU + 1.57, p); return [q, [q[0] + 0.01, q[1]]]; }), { stroke: c, thick: w }); const big = mix(look.stain, look.cream, 0.46), low = mix(look.stain, look.cream, 0.26); dots(-5, 21, look.edge); dots(6, 18, look.edge); dots(-5, 19, big); dots(6, 16, low); }
      // the cell's own DNA. Left alone it is copied and shared out. With the virus in charge it is cut to pieces and used up
      if (H > 0) for (const k of [-1, 1]) { const m = S(part(H, 3, 24)), c = waist * (1 + 0.5 * k * m) + (1 - m) * (885 - LEN / 2), sq = lerp(1, 0.78, m); thread(g, look, [X.own.map((p) => { const [u, v] = UV(p); return W(c + (u - 885) * sq, v); })], look.stain); if (m === 0) break; }
      else { const list = X.bits.map((q, i) => { const keep = 1 - part(T, 5.2 + 2.4 * hash(i, 21), 10.5 + 6 * hash(i, 22)); if (keep < 0.03) return null; const go = 1 - keep, m = 20 + Math.round(12 * spread(i, 25) * go), h = 20.5 * keep, a = Math.max(0, Math.round(m - h)), z = Math.min(q.length, Math.round(m + h) + 1), d = [go * 34 * spread(i, 23) + 3 * go * Math.sin(t * 0.7 + i), go * 34 * spread(i, 24) + 3 * go * Math.cos(t * 0.6 + i * 2)]; return q.slice(a, z).map((p) => add(p, d)); }).filter((q) => q && q.length > 1); thread(g, look, list, look.stain); }
      if (T > 0.5) guest(g, look, env, X, T, t);
      // ---- the new viruses, deepest first
      if (T > 12) { const C = [0.6, 0.34, 0, 0].map((k) => paints(look, mix(look.jelly, look.ground, b), k * (1 - 0.6 * b))), star = X.crew[3], [sx, sy] = W(...spill(star.u, star.v, b)); for (const o of X.pop) born(g, look, env, o, { a: T - o.t, b, t, W, C: C[o.layer], calm: o === star ? 0 : s.calm * b, star: [sx, sy], own: o === star ? s.calm : 0, seen }); }
    }
    // ---- the wall: an outer skin, a gap with a net in it, and an inner skin. It breaks into pieces at the end
    const cutAt = (u) => ARC + Math.round((61 * u) / LEN), marks = [cutAt(255), cutAt(600), cutAt(880), cutAt(1150), ARC + 62 + ARC / 2], hub = W(...spill(X.crew[3].u, X.crew[3].v, 1)), move = marks.slice(0, -1).map((i, k) => { const m = Math.round((i + marks[k + 1]) / 2), [u, v] = ring[m], c = P[m], there = W(...spill(u, v, b)), d = sub(there, hub), to = add(there, unit(d), 900 * s.calm * b), rot = b * [-0.5, 0.35, -0.3, 0.75][k]; return (p) => add(turn(p, rot, c), sub(to, c)); }), stay = (p) => p, piece = (i) => { for (let k = 0; k < 4; k++) if (i >= marks[k] && i < marks[k + 1]) return move[k]; return stay; };
    const wall = (idx, go, closed, px = g.px) => { const strip = (a, c, fill) => { const o = idx.map((i) => go(add(P[i], N[i], -a))), q = idx.map((i) => go(add(P[i], N[i], -c))); closed ? g.poly([...o, o[0], q[0], ...q.slice(1).reverse(), q[0]], { fill }) : g.poly([...o, ...q.reverse()], { fill }); }, line = (k, w, c = look.edge) => { const l = idx.map((i) => go(add(P[i], N[i], -k))); g.line(closed ? [...l, l[0]] : l, { stroke: c, width: w }); }, close = part(1 / px, 2.4, 3.6), fat = mix(look.skin, mix(look.cream, look.wheat, 0.3), close);
      strip(7, 22, mix(look.jelly, look.cream, 0.6)); strip(0, 7, fat); strip(22, 29, fat); line(14.5, 1, mix(look.skin, look.jelly, 0.3)); line(0, 1.5); line(7, 0.8); line(22, 0.8); line(29, 1.2); if (!closed) for (const i of [idx[0], idx.at(-1)]) g.line([go(P[i]), go(add(P[i], N[i], -29))], { stroke: look.edge, width: 1.2 });
      if (close > 0) { const heads = [], hairs = [], net = []; idx.forEach((i) => { const j = (i + 1) % P.length; if (!seen(go(P[i]), 60)) return; const L = dist(P[i], P[j]), n = 2 * Math.round(L / 1.6); for (let k = 0; k < n; k++) { const q = k / n, p = add(P[i], sub(P[j], P[i]), q), m = [lerp(N[i][0], N[j][0], q), lerp(N[i][1], N[j][1], q)]; if (!seen(go(p), 32)) continue; for (const o of [0.5, 6.5, 22.5, 28.5]) { const c = go(add(p, m, -o)); heads.push([c, [c[0] + 0.01, c[1]]]); } for (const o of [0, 22]) hairs.push([go(add(p, m, -o - 1)), go(add(p, m, -o - 3.3))], [go(add(p, m, -o - 3.7)), go(add(p, m, -o - 6))]); if (k % 2) net.push([go(add(p, m, -13)), go(add(p, m, -16))]); } });
        g.with({ alpha: close }, () => { g.line(hairs, { stroke: shade(look.wheat, -0.05), thick: 0.3 }).line(net, { stroke: mix(look.skin, look.edge, 0.2), thick: 0.45 }).line(heads, { stroke: look.edge, thick: 1.02 }).line(heads, { stroke: look.skin, thick: 0.78 }); }); } };
    if (b > 0) { for (let k = 0; k < 4; k++) wall(range(marks[k + 1] - marks[k] + 1, (i) => marks[k] + i), move[k]); wall([...range(P.length - marks[4], (i) => marks[4] + i), ...range(marks[0] + 1)], stay); } else wall(range(P.length), stay, true);
    if (out < LEN + R + 50) hide(g, look, { W, P, girth, out, len, K: shape, px, view });
    knobs(g, look, { P, N, K: shape, px, piece, seen, stay });
    // ---- the virus that landed
    const k = S(part(T, 0.18, 0.45)), lift = lerp(36, 4, S(part(T, 0.08, 0.32))), C = paints(look), n = [1.2 * Math.sin(t * 0.8) * (1 - part(T, 0, 0.3)) + K * (env.tall ? -262 : 420 + 2 * H), -(lift + reach(k)) + K * (env.tall ? -25 : 20 - H) + K * 5 * Math.sin(t * 0.7)], rot = (env.tall ? -K : K) * (0.62 + 0.05 * Math.sin(t * 0.5)), loose = folded(1, t, 5);
    const lander = { at: n, rot, C, k, cut: lerp(50, CUT, S(s.coat)), fill: 1 - part(T, 0.5, 1.5), grip: part(T, 0, 0.13) * (1 - K), pins: S(part(T, 0.25, 0.45)), foot: (j) => { const x = FEET[j], c = Math.sqrt(R * R - x * x), y = R - c * (1 + 4.6 / R), w = [(x * (1 + 4.6 / R) - n[0] * (1 - K)) / Math.cos(turnOf(j)), y - (-(lift + reach(k)))], l = loose(j); return [lerp(w[0], l[0], K), lerp(w[1], l[1], K)]; } }; if (seen(n, 260)) virus(g, look, lander);
    const shown = part(s.watch, 0.45, 1); if (shown > 0) { lens(g, look, env, shown, (f) => { g.circle([0, R], R - 26, { fill: look.jelly }); wall(range(P.length).filter((i) => dist(P[i], f) < 80), stay, false, g.px); knobs(g, look, { P, N, K: shape, px: g.px, piece, seen: (c) => dist(c, f) < 60, stay }); virus(g, look, { ...lander, bare: true }); }); watch(g, look, env, s.T, shown); }
  },
  notes: {
    answer: "A virus gets a living cell to do the work. It is a coat with instructions inside, and it has no machines to carry them out. It puts the instructions into a cell, and the cell's own machines follow them. Copies of the instructions pile up, and so do new coats to hold them, until new viruses spill out, often by the hundred.",
    meet: [
      ["A kitchen blender, 1952", "Alfred Hershey and Martha Chase let viruses land on bacteria, then shook the empty coats off in a blender. The cells made new viruses all the same. So the instructions had to be in the thread, the DNA."],
      ["In seawater", "A milliliter of seawater, about 20 drops, holds around ten million viruses. Most of them attack bacteria and leave people alone, as this one does."],
      ["Medicine from viruses", "In Tbilisi, Georgia, doctors have treated infections with viruses that kill bacteria since the 1920s. Each kind fits the knobs of only a few bacteria."],
      ["The H in H1N1", "It stands for hemagglutinin, the part a flu virus uses to grip the cells in your nose and throat."],
    ],
    number: ["57,000", "Nanometers of thread, packed into a head 120 nanometers long. The motor that winds it in can pull in 2,000 letters of DNA a second."],
    wrong: ["Antibiotics will clear up a cold.", "Colds are caused by viruses. Antibiotics jam machines that bacteria live by, and a virus has none of those."],
    about: { name: "Virus", wiki: "https://en.wikipedia.org/wiki/Virus" }, see: ["body/vaccine", "cells/dna", "cells/protein-folding"],
  },
};
/** The state of things in one sentence, for somebody who can't see the drawing. */
function tells(s) {
  const m = Math.round(s.T), at = `${m} ${m === 1 ? "minute" : "minutes"} after landing.`; if (s.knob > 0.5) return `${at} ${m < 15 ? "The cell is whole, and the virus drifts beside it" : m < 28 ? "The cell is pinching in the middle" : "The cell has split into two healthy cells"}`;
  const n = world(false).pop.filter((o) => o.t < s.T).length; return `${at} ${m < 1 ? "The virus stands on the cell" : m < 10 ? "The thread is in the cell, and there is no new virus yet" : n === 0 ? "The thread is being copied, and there is no new virus yet" : m < 29 ? `${n} new ${n === 1 ? "virus is" : "viruses are"} finished inside the cell` : "The cell has burst, and a hundred viruses are drifting out"}`;
}
/** The virus's own thread at work in the cell: poured in, read, and copied. */
function guest(g, look, env, X, T, t) {
  const { W, f } = X.G, px = g.px, N = X.red.length, M = X.line.length, fed = part(T, 0.5, 1.5) * (N + M), back = 0.44 * S(part(T, 14.5, 19)), pale = (c) => mix(c, look.jelly, back), /* once heads are being filled, what is left of it lies behind them */ gone = Math.floor(part(T, 14.5, 27.6) * N), tones = [mix(look.line, look.edge, 0.2), mix(look.line, look.edge, 0.08), look.line, mix(look.line, look.cream, 0.12)], size = 475;
  for (let i = 0, k = 0; i < N; i += size, k++) { const a = Math.max(i, gone), z = Math.min(i + size + 1, N, Math.floor(fed) + 1); if (z - a > 1) thread(g, look, [X.red.slice(a, z)], pale(tones[Math.min(3, Math.floor((k / (N / size)) * 4))])); }
  const more = fed - N, last = part(T, 26, 28.4); if (more > 1 && last < 1) { const l = track(X.line); helix(g, look, l, Math.min(l.L, (more / M) * l.L) * (1 - last), pale(look.line)); }
  // a ring runs along the thread and copies it into a message. The cell's machines climb on behind it, and the first one on has built the most
  const go = part(T, 1.6, 4.6), [au, av] = READ, away = part(T, 25, 27); if (go > 0 && away < 1 && near(env, ...box4(W(au, av), 330))) g.with({ alpha: 1 - away }, () => {
    const x = lerp(-172, 98, S(go)), sag = (q) => -16 + 17 * Math.sin(Math.PI * clamp((q + 190) / (x + 190 || 1)) ** 0.8), tape = through([...range(9, (i) => W(au + lerp(-190 + 30 * go, x - 12, i / 8), av + 4 + sag(lerp(-190, x - 12, i / 8)) * 0.7)), W(au + x - 2, av - 24), W(au + x, av - 37)], 6), red = mix(look.line, look.cream, 0.55), T0 = track(tape), w = Math.max(1.1, 1.2 * px);
    if (px < 0.4) g.line(range(Math.floor(T0.L / 1.1), (i) => { const q = T0.at(i * 1.1); return [q.p, add(q.p, [q.dir[1], -q.dir[0]], 2)]; }), { stroke: shade(red, -0.28), thick: 0.5 }); g.line(tape, { stroke: look.edge, thick: w + 1.6 * px }).line(tape, { stroke: red, thick: w });
    const spots = [28, -22, -72, -122], beads = [52, 34, 19, 8]; spots.forEach((sx, i) => {
      const on = S(part(x - sx, 26, 70)); if (on <= 0) return; const d = clamp(((sx + 160) / (x + 160)) * 0.97) * T0.L, q = T0.at(d), a = Math.atan2(q.dir[1], q.dir[0]), c = add(q.p, turn([0, (1 - on) * 60], f)), dn = (r, e) => add(c, turn([e, r], a)); g.with({ alpha: part(on, 0, 0.4) }, () => {
        ribosome(g, look, { at: c, scale: 0.135, rot: a + Math.PI, part: "back" }); const n = Math.round(beads[i] * lerp(0.4, 1, on)), loose = i > 1 ? 11 : 8, ball = 1.5 * Math.sqrt(Math.max(0, n - loose)), pts = range(n, (j) => { const k = n - 1 - j; if (k < loose) return dn(14 + k * 1.75, 1.5 * Math.sin(k * 0.9 + t * 0.8 + i)); const m = k - loose, r = 1.5 * Math.sqrt(m + 0.4), an = m * 2.4 + i; return dn(14 + loose * 1.75 + ball + Math.sin(an) * r, Math.cos(an) * r + 1.5 * Math.sin((loose - 1) * 0.9 + t * 0.8 + i)); });
        lumps(g, look, pts.map((p, j) => [...p, 1.45, j % 5 === 2 ? mix(look.wheat, look.skin, 0.55) : j % 3 ? look.wheat : mix(look.wheat, look.cream, 0.4)]), look.wheat, { width: 1 }); ribosome(g, look, { at: c, scale: 0.135, rot: a + Math.PI, part: "front" }); }); });
    const o = W(au + x, av - 40); lumps(g, look, range(19, (i) => { const m = 18 - i, q = polar(2.35 * Math.sqrt(m), m * 2.4 + 0.6); return [...add(o, turn([q[0] * 1.12, q[1] * 0.92], f)), 3.1]; }), mix(look.teal, look.cream, 0.2), { width: 1.2 });
  });
  // copying. A fork starts at the far end and runs back along the thread, and two threads trail behind it. Each of those gets a fork of its own
  const tip = lerp(420, 1290, S(part(T, 7, 9.4))) - 890 * part(T, 15.5, 21), fork = [[10, 11.1, 722, 118, 98], [10.4, 11.7, 830, 100, 50], [10.8, 12.2, 926, 84, 25.5], [11.2, 12.7, 1012, 66, 12.8], [11.6, 13.1, 1088, 48, 6.6]].map(([a, z, x, w, h]) => ({ x: lerp(1310, x, S(part(T, a, z))), w, h })); if (tip < 425) return;
  const v = (l, u) => fork.reduce((y, { x, w, h }, k) => y + ((l >> (4 - k)) & 1 ? 1 : -1) * h * S((u - x) / w) + (u > x ? 2.2 * S((u - x) / w) * Math.sin(u * 0.03 + ((l >> (4 - k)) & 15) * 1.7 + k + t * 0.4) : 0), COPY[1] + 5 * Math.sin(u * 0.012)), leaf = range(32, (l) => { const z = Math.max(421, tip - 95 * hash(l, 51) * S((tip - fork[4].x) / 120)), n = Math.max(2, Math.ceil((z - 420) / 9)); return range(n + 1, (i) => { const u = lerp(420, z, i / n); return W(u, v(l, u)); }); });
  thread(g, look, leaf, pale(look.line)); fork.forEach(({ x }, k) => { const a = part(1296 - x, 8, 70) * part(tip - x, -6, 14); if (a > 0) for (let i = 0; i < 2 ** k; i++) { const l = i << (5 - k), c = W(x + 5, v(l, x)); if (near(env, c[0] - 12, c[1] - 12, c[0] + 12, c[1] + 12)) lumps(g, look, [[-3.4, -4.6], [3.4, -4.6], [-4.6, 0], [4.6, 0], [-3.4, 4.6], [3.4, 4.6], [0, 0]].map(([p, q]) => [...add(c, turn([p, q], f)), 3.5]), pale(mix(look.teal, look.cream, 0.24)), { alpha: a }); } });
}
const box4 = ([x, y], r) => [x - r, y - r, x + r, y + r];
/** One new virus, from the first tile of its coat to the last leg. a: minutes until it is finished, below 0 while it is being built. */
function born(g, look, env, o, { a, b, t, W, C, calm, star, own, seen }) {
  const shell = part(a, -3.6, -2.7); if (shell <= 0) return; let c = W(...spill(o.u, o.v, b)); c = add(c, [Math.sin(t * 0.5 + o.id) * 2.5 * (1 + 2 * b), Math.cos(t * 0.43 + o.id * 1.7) * 2.5 * (1 + 2 * b)]);
  const end = W(LEN + 0.707 * R, -0.707 * R), shy = S(part(dist(c, end), 190, 20)); if (shy > 0) c = add(c, sub(W(-0.75, -0.66), W(0, 0)), b * 170 * shy); /* clear of the broken end of the wall */
  if (calm > 0) { const d = sub(c, star), m = Math.hypot(...d) || 1; c = add(star, [d[0] / m, d[1] / m], m + calm * 700 * Math.exp(-m / 900)); } if (!seen(c, 190)) return;
  const rot = o.rot + b * 1.3 * spread(o.id, 31) * (o.id === 203 ? 0.3 : o.layer === 3 ? 0.9 : 1) * S((150 - o.v) / 240) + own * -0.12 + b * 0.05 * Math.sin(t * 0.4 + o.id), side = o.layer === 3 ? 1 : hash(o.id, 33) < 0.5 ? -1 : 1, neck = add(c, turn([0, 6], rot)), slide = 1 - S(part(a, -1.25, -0.97)), rise = 1 - S(part(a, -1.02, -0.75)), fill = part(a, -2.6, -1.3), motor = S(part(a, -2.9, -2.62)) * (1 - S(part(a, -1.3, -1.1))), fine = [0, 0, 1 - part(g.px, 0.46, 0.62), 1][o.layer], open = b * S((o.u - 200) / 450) * S((250 - o.v) / 190) * [0.1, 0.3, 1, 1][o.layer];
  if (motor > 0 && fine) g.with({ at: neck, rot, alpha: Number(fine) }, () => { const y = (1 - motor) * 70, rope = through([[0, 2], [0, 40], [-5, 90], [7, 140], [-7, 195], [4, 250], [0, 310]], 10), l = track(rope), end = (1 - fill) * 300; g.with({ at: [0, y], alpha: part(motor, 0, 0.35) }, () => { const w = Math.max(2, 1.4 * g.px), pts = [...range(Math.max(2, Math.ceil(end / 6)), (i) => l.at(Math.min(end, i * 6)).p), l.at(end).p]; if (end > 3) g.line(pts, { stroke: C.edge, thick: w + 1.6 * g.px, join: "round" }).line(pts, { stroke: C.red, thick: w }).line(pts.map(([x, z]) => [x - 0.4, z - 0.3]), { stroke: C.pale, thick: w * 0.28 }); lumps(g, look, [[-7, 5, 5], [7, 5, 5], [-3.6, 7, 5.4], [3.8, 7, 5.4], [0, 13, 4.2], [-6, 13, 3.8], [6, 13, 3.8]], mix(look.teal, look.cream, 0.2)); }); });
  virus(g, look, { at: neck, rot, C, shell, fill, made: part(a, -3.2, -2.3), drop: [side * 74 * slide, 32 * rise - 24 * slide, side * 0.32 * slide], on: (j) => part(a, -0.72 + j * 0.1, -0.5 + j * 0.1), foot: folded(open, t, o.id, [32, 36, 48, 54][o.layer]), fine, deep: o.layer < 2, crowd: [1, 0.7, 0.2, 0.2][o.layer], rings: o.layer === 3 });
}
/** The near side of the cell, still in place to the right of `out`: rose, round, and covered in knobs. */
let studs; function hide(g, look, { W, P, girth, out, len, K, px, view }) {
  studs ??= range(52, (i) => range(30, (j) => [-R + 6 + (i + 0.5 + 0.42 * spread(i * 31 + j, 41)) * 38.4, ((j + 0.5 + 0.42 * spread(i * 31 + j, 42)) / 30 - 0.5) * Math.PI])).flat();
  const skin = mix(look.skin, look.jelly, 0.42), half = [W(out, -700), W(3000, -700), W(3000, 700), W(out, 700)]; g.with({ clip: half }, () => {
    const o = W(0, 0), side = sub(W(0, 1), o), sun = -0.6 * side[0] - 0.8 * side[1], rose = mix(skin, look.skin, 0.45); // one light, from the upper left, worked out across a round rod and then a little along it
    g.poly(P, { fill: g.linear(W(len / 2, -R), W(len / 2, R), range(13, (i) => { const x = i / 6 - 1, lit = sun * x + 0.55 * Math.sqrt(1 - x * x) - 0.34; return [i / 12, lit > 0 ? mix(rose, look.cream, lit * 0.95) : shade(rose, lit * 0.36)]; })) }).poly(P, { fill: g.linear(W(-R, 0), W(len + R, 0), [[0, alpha(look.cream, 0.2)], [0.35, alpha(look.cream, 0)], [0.55, alpha(shade(look.skin, -0.4), 0)], [1, alpha(shade(look.skin, -0.4), 0.42)]]) }); g.with({ clip: P }, () => {
      const loop = [...P, P[0]]; g.line(loop.map(([x, y]) => [x + 9, y + 12]), { stroke: look.cream, thick: 16, alpha: 0.2 }); for (const [w, a] of soft(150, 0.034, 7)) g.line(loop.map(([x, y]) => [x + w * 0.1, y + w * 0.12]), { stroke: shade(look.skin, -0.45), thick: w, alpha: a });
      const dots = studs.map(([u, a]) => (u < out - 10 || Math.abs(a) > 1.33 ? null : W(u * (len / LEN), girth(u * (len / LEN)) * Math.sin(a) * 0.985))).filter((p) => p && p[0] > view[0] - 9 && p[0] < view[2] + 9 && p[1] > view[1] - 9 && p[1] < view[3] + 9), dab = (w, c, o = 0, al = 1) => g.line(dots.map(([x, y]) => [[x + o, y + o * 1.3], [x + o + 0.01, y + o * 1.3]]), { stroke: c, thick: w, alpha: al }), teal = mix(look.teal, look.soot, K);
      dab(11, look.edge, 1.4, 0.28); dab(9.4, mix(teal, look.edge, 0.5)); dab(8, teal); if (px < 0.8) dab(2.6, shade(teal, 0.6), -1.5, part(1 / px, 1.25, 2));
    });
    g.poly(P, { stroke: look.edge, width: 1.7 });
  });
  if (out > -R) { const u = Math.min(out, len + R - 1), h = girth(u); [[0, look.skin], [7, mix(look.jelly, look.cream, 0.6)], [22, look.skin]].forEach(([o, c], i) => g.poly([W(u + o, -h), W(u + o + [7, 15, 7][i], -h), W(u + o + [7, 15, 7][i], h), W(u + o, h)], { fill: c, stroke: look.edge, width: 0.9 })); }
}
/** The knobs along the edge. The virus was made to fit the round ones. */
function knobs(g, look, { P, N, K, px, piece, seen, stay }) {
  const L = track([...P, P[0]]), n = P.length, list = FEET.map((x) => { const y = R - Math.sqrt(R * R - x * x); return { p: [x, y], n: [x / R, (y - R) / R], go: stay }; }), o0 = L.pts.reduce((m, p, i) => (dist(p, [0, 0]) < dist(L.pts[m], [0, 0]) ? i : m), 0), s0 = range(o0, (i) => dist(P[i], P[i + 1])).reduce((a, b) => a + b, 0) - Math.sign(P[o0][0]) * dist(P[o0], [0, 0]); let k = 0, run = 0; const ends = P.map((p, i) => { const r = run; run += dist(p, P[(i + 1) % n]); return r; });
  for (const dir of [-1, 1]) for (let d = 152; d < L.L / 2 - 20; d += 44) { const at = (((s0 + dir * d) % L.L) + L.L) % L.L, q = L.at(at); k = 0; while (k < n - 1 && ends[k + 1] <= at) k++; if (q.p) list.push({ p: q.p, n: [q.dir[1], -q.dir[0]], go: piece(k) }); }
  const col = mix(look.teal, look.soot, K), M = px < 0.6 ? 28 : 12, use = list.filter((q) => seen(q.go(q.p), 20)), form = use.map(({ p, n: m, go }) => range(M, (i) => { const a = (i / M) * TAU, r = lerp(4.6, 5.4 / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) + 0.6, K); return go(add(add(p, m, 4.6 + 1.2 * K + r * Math.cos(a)), [-m[1], m[0]], r * Math.sin(a))); })); if (!use.length) return;
  const stem = use.map(({ p, n: m, go }) => [go(add(p, m, 3)), go(add(p, m, -9))]); g.line(stem, { stroke: look.edge, thick: 5.4 + 2 * px, cap: "butt" }).line(stem, { stroke: shade(col, -0.2), thick: 5.4, cap: "butt" }).poly(form, { fill: col, stroke: look.edge, width: px < 0.6 ? 1.3 : 0.9 });
  if (px < 0.8) g.with({ alpha: part(1 / px, 1.25, 2) }, () => { g.line(use.map(({ p, n: m, go }) => { const c = add(go(add(p, m, 4.8)), [-1.3, -1.6]); return [c, [c[0] + 0.01, c[1]]]; }), { stroke: shade(col, 0.55), thick: 2.6, alpha: 0.85 * (1 - K) }); });
}
/** The whips a gut bacterium swims with, on the far side. */
function tails(g, look, W, girth, t, view) {
  for (const [u, v, a, i] of [[420, 0.97, 1.05, 0], [980, 0.97, 0.62, 1], [1545, 0.8, 0.2, 2]]) { const e = [Math.cos(a), Math.sin(a)], p = W(u, girth(u) * v), d = sub(W(e[0], e[1]), W(0, 0)), n = [-d[1], d[0]], pts = range(70, (k) => { const s = k * 30; return add(add(p, d, s - 20), n, 105 * S(s / 420) * Math.sin(s * 0.0062 - t * 1.1 + i * 2)); }).filter(([x, y]) => x < view[2] + 80 && y < view[3] + 80 && y > view[1] - 80); if (pts.length > 1) g.line(pts, { stroke: look.edge, thick: 19 + 2 * g.px }).line(pts, { stroke: mix(look.skin, look.bark, 0.35), thick: 19 }).line(pts.map(([x, y]) => [x - 3, y - 4]), { stroke: mix(look.skin, look.cream, 0.45), thick: 4.5, alpha: 0.8 }); }
}
// ---- the stopwatch. One turn is half an hour
const dial = (env) => (env.tall ? { c: [-150, 1545], r: 200 } : spotOn(env, env.low ? 0.6 : 0.75, 0.089));
const spotOn = ({ view: [x0, y0, x1, y1] }, y, r) => ({ c: [lerp(x0, x1, 0.175), lerp(y0, y1, y)], r: r * (y1 - y0) });
/** A lens over one foot, in the same brass. It shows what the foot holds, and what it can't. */
function lens(g, look, env, on, inside) {
  const { c, r } = env.tall ? { c: [716, 22], r: 214 } : spotOn(env, 0.255, 0.106), x = FEET[env.tall ? 0 : 3], away = (1 - S(on)) * (env.tall ? 1500 : -0.45 * (env.view[2] - env.view[0])), q = 1 + 5 / R, f = [x * q, R - Math.sqrt(R * R - x * x) * q], near = 26, at = [c[0] + away, c[1]], gold = mix(look.wheat, look.cream, 0.2), out = r * 1.1;
  const show = part(on, 0.8, 1), D = dist(f, at), a = Math.atan2(at[1] - f[1], at[0] - f[0]), w = Math.acos(clamp((near - out) / D, -1, 1)), side = [-1, 1].map((k) => [polar(near, a + k * w, f), polar(out, a + k * w, at)]);
  if (show > 0) g.with({ alpha: show }, () => g.poly([side[0][0], side[0][1], side[1][1], side[1][0]], { fill: look.cream, alpha: 0.32 }).line(side, { stroke: look.soft, width: 0.9, alpha: 0.7 }).circle(f, near, { stroke: look.ink, width: 1.4 }));
  g.with({ at }, () => { g.shadow([r * 0.09, r * 0.13], r * 1.18, r * 1.16, 0.34); g.circle([0, 0], out, { fill: g.linear([-r * 0.7, -r * 0.75], [r * 0.7, r * 0.75], [[0, shade(gold, 0.6)], [0.4, gold], [0.62, shade(gold, -0.12)], [1, shade(gold, -0.45)]]), stroke: look.edge, width: 1.6 }).circle([0, 0], r * 1.03, { fill: g.linear([-r * 0.6, -r * 0.6], [r * 0.6, r * 0.6], [[0, shade(gold, -0.42)], [1, shade(gold, 0.5)]]) }); });
  g.with({ clip: range(80, (i) => polar(r, (i / 80) * TAU, at)) }, () => {
    g.circle(at, r * 1.02, { fill: mix(look.ground, look.cream, 0.35) }); g.with({ at, scale: r / near }, () => g.with({ at: [-f[0], -f[1]] }, () => inside(f)));
    for (const [k, o] of soft(r * 0.2, 0.05, 5)) g.circle(at, r, { stroke: look.edge, thick: k, alpha: o }); g.arc(at, r * 0.87, Math.PI * 1.08, Math.PI * 1.4, { stroke: look.cream, thick: r * 0.035, alpha: 0.6, cap: "round" });
  }); g.circle(at, r, { stroke: look.edge, width: 1.3 });
}
function watch(g, look, env, T, on) {
  const { c, r } = dial(env), at = [c[0] - (1 - S(on)) * (env.tall ? 1500 : 0.45 * (env.view[2] - env.view[0])), c[1]], gold = mix(look.wheat, look.cream, 0.2); g.with({ at }, () => {
    g.shadow([r * 0.09, r * 0.13], r * 1.08, r * 1.06, 0.34); const cap = (a, w, h, k) => g.with({ rot: a }, () => { g.rect(-w * 0.32, -r * 1.12, w * 0.64, r * 0.2, { fill: shade(gold, -0.3), stroke: look.edge, width: 1 }).rect(-w / 2, -r * (1.1 + h), w, r * h, { r: r * 0.025, fill: g.linear([-w / 2, 0], [w / 2, 0], [[0, shade(gold, 0.45)], [0.4, gold], [1, shade(gold, -0.4)]]), stroke: look.edge, width: 1.2 }); if (k) g.line(range(5, (i) => [[-w / 2 + (w * (i + 1)) / 6, -r * (1.09 + h)], [-w / 2 + (w * (i + 1)) / 6, -r * 1.11]]), { stroke: look.edge, width: 0.8, alpha: 0.6 }); }); cap(0, r * 0.3, 0.13, 1); cap(0.62, r * 0.16, 0.09, 0);
    g.circle([0, 0], r, { fill: g.linear([-r * 0.7, -r * 0.75], [r * 0.7, r * 0.75], [[0, shade(gold, 0.6)], [0.4, gold], [0.62, shade(gold, -0.12)], [1, shade(gold, -0.45)]]), stroke: look.edge, width: 1.6 }).circle([0, 0], r * 0.89, { fill: g.linear([-r * 0.6, -r * 0.6], [r * 0.6, r * 0.6], [[0, shade(gold, -0.42)], [1, shade(gold, 0.5)]]) }).circle([0, 0], r * 0.85, { fill: look.cream, stroke: look.edge, width: 1 });
    if (T > 0.05) g.wedge([0, 0], r * 0.83, -Math.PI / 2, -Math.PI / 2 + (Math.min(T, 29.999) / 30) * TAU, { fill: look.wheat, alpha: 0.3 });
    g.line(range(60, (i) => { const a = (i / 60) * TAU; return [polar(r * 0.82, a), polar(r * (i % 2 ? 0.785 : i % 10 ? 0.755 : 0.72), a)]; }), { stroke: look.ink, width: 1 }); for (let i = 1; i <= 6; i++) g.type(String(i * 5), polar(r * 0.585, (i / 6) * TAU - Math.PI / 2, [0, r * 0.065]), r * 0.18, { fill: look.ink, anchor: "middle" });
    g.with({ rot: (T / 30) * TAU }, () => { const h = [[-r * 0.025, r * 0.2], [r * 0.025, r * 0.2], [r * 0.018, -r * 0.7], [0, -r * 0.78], [-r * 0.018, -r * 0.7]]; g.poly(h.map(([x, y]) => [x + r * 0.02, y + r * 0.03]), { fill: look.edge, alpha: 0.2 }).poly(h, { fill: look.soot }); }); g.circle([0, 0], r * 0.06, { fill: gold, stroke: look.edge, width: 1.1 }).circle([-r * 0.015, -r * 0.018], r * 0.02, { fill: shade(gold, 0.7) });
  });
}
