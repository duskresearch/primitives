import { TAU, add, clamp, hash, lerp, phase, polar, range, spread, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { crystal, keeper } from "./parts.mjs";
import paper from "./look.mjs";

// One yolk in a bed of salt, seen from above, then cut in half. The camera goes in twice: to a microbe on the yolk (40 times closer)
// and to the microbe's skin (20 times closer again). Space: x right, y away from the reader, z up. 4.5 units to the millimeter.
const K = 1 / 40, N = 1 / 20, PITCH = 24, rad = Math.PI / 180, HERO = [185, 0], TILT = -0.13, SKIN = [6, -60], DROP = [150, 64];
// Share of the water that is still free when c percent of the weight is salt (Robinson and Stokes). Full brine: 26 percent, 0.75.
const FREE = [[0, 1], [3.4, 0.98], [6.6, 0.96], [9.4, 0.94], [11.9, 0.92], [14.2, 0.9], [16.3, 0.88], [18.2, 0.86], [26.4, 0.753]];
const free = (c) => { const i = Math.max(1, FREE.findIndex((q) => q[0] >= Math.min(c, 26.4))), [a, p] = FREE[i - 1], [b, q] = FREE[i]; return lerp(p, q, clamp((c - a) / (b - a))); };
// the yolk loses about a third of its bulk, most of it in height
const yolkOf = (d) => ({ A: lerp(80, 76, d), C: lerp(44, 33, d), z: lerp(-8, -16, d) });
const M = [80, 8 * Math.cos(PITCH * rad)], at = (p) => add(M, p, K), skinAt = at(add(HERO, turn(SKIN, TILT)));
const near = (cx, cy, w, h) => [...add(at([cx, cy]), [w, h], -K / 2), w * K, h * K], onSkin = (dx, dy, w, h) => { const c = add(skinAt, [dx, dy], K * N); return [...add(c, [w, h], (-K * N) / 2), w * K * N, h * K * N]; }, inDrop = (cx, cy, w, h) => [...add(add(DROP, [cx, cy], K), [w, h], -K / 2), w * K, h * K];
const SECTION = { frame: [-205, -92, 410, 236], tall: [-108, -128, 216, 330] };

/** Loose salt on a plane: small cubes, each with a bright top and two gray sides. to: puts a place on the plane on the page. */
function grains(g, look, [x0, y0, x1, y1], gap, to, { k = 1, keep = () => true, flat = 1, calm = 0 } = {}) {
  const f = [[], [], []];
  for (let j = Math.floor(y0 / gap); j <= y1 / gap; j++) for (let i = Math.floor(x0 / gap); i <= x1 / gap; i++) {
    const id = i * 131 + j * 7919, p = [(i + 0.5 + 0.8 * spread(id, 1)) * gap, (j + 0.5 + 0.8 * spread(id, 2)) * gap]; if (!keep(p)) continue;
    const c = to(p), r = gap * (0.2 + 0.4 * hash(id, 3) ** 1.6) * k, a = hash(id, 4) * TAU, q = (n) => { const e = polar(r, a + (n * Math.PI) / 3); return [c[0] + e[0], c[1] + e[1] * flat]; };
    f[0].push([c, q(0), q(1), q(2)]); f[1].push([c, q(2), q(3), q(4)]); f[2].push([c, q(4), q(5), q(0)]);
  }
  const lit = [shade(look.white, 0.75), mix(look.white, look.water, 0.17), mix(look.white, look.shadow, 0.2)].map((c) => mix(c, look.white, calm * 0.8));
  f.forEach((l, i) => l.length && g.poly(l, { fill: lit[i] }));
}
const SAP = 0.24; // how light the inside of a microbe is, close up: words sit on it
/** A speck of salt with the water it holds on to: the same thing that is seen up close on the microbe's skin. */
function speck(g, look, p, k, a = 0) { g.circle(p, 6.9 * k, { fill: mix(look.water, look.white, 0.5), alpha: 0.3 }); for (let q = 0; q < 6; q++) g.circle(polar(5.6 * k, a + (q * TAU) / 6, p), 2.1 * k, { fill: mix(look.water, look.white, 0.72), stroke: shade(look.water, -0.45), width: 0.6 }); g.circle(p, 3.7 * k, { fill: shade(look.white, 0.5), stroke: look.edge, width: 0.8 }); }
/** Salt gone wet: the patch creeps outward and thins toward its edge. */
function damp(g, look, c, a, b, k) { if (k > 0) g.with({ at: c, scale: [a, b] }, () => g.poly(range(120, (i) => { const u = (i / 120) * TAU; return polar(1 + 0.045 * Math.sin(3 * u + 1) + 0.03 * Math.sin(7 * u + 2) + 0.018 * Math.sin(13 * u), u); }), { fill: g.radial([0, 0], 1.08, [[0, alpha(look.water, 0.86)], [0.6, alpha(look.water, 0.8)], [0.82, alpha(look.water, 0.55)], [1, alpha(look.water, 0.16)]]), alpha: k })); }
const rod = (r, L, dent = 0, seed = 1) => range(56, (i) => { const a = (i / 56) * TAU, k = 1 - dent * (0.1 + 0.13 * Math.sin(a * 5 + seed) + 0.07 * Math.sin(a * 9 + seed * 2)); return [r * Math.cos(a) * k + Math.sign(Math.cos(a)) * L, r * Math.sin(a) * k]; });
/** A microbe with a stiff wall outside and a soft skin inside. dry: 0 plump to 1 shrunk away from its wall. */
function bug(g, look, { at: c, rot = 0, r = 60, L = 95, dry = 0, color = look.leaf, t = 0, seed = 1, lively = 1, hairs = true, skin = true, shine = 1, flat = 0 }) {
  g.with({ at: c, rot: rot + 0.02 * lively * Math.sin(t * 1.3 + seed) }, () => {
    if (hairs) for (const e of [-0.55, 0, 0.55]) g.line(range(26, (i) => [-L - r * 0.92 - i * r * 0.1, e * r * 0.9 + r * 0.24 * Math.sin(i * 0.62 - t * 5 + e * 3) * Math.min(1, i / 7) * (1 - 0.55 * dry)]), { stroke: shade(color, -0.45), thick: 3, cap: "round" });
    const wall = rod(r + 2.6, L); g.poly(wall, { fill: mix(look.water, look.white, 0.5), alpha: 0.75 }).poly(wall, { stroke: shade(color, -0.55), width: 1.8 });
    const body = rod(r * (1 - 0.3 * dry), L * (1 - 0.2 * dry), dry, seed), b = mix(color, look.crust, dry * 0.25);
    g.poly(body, { fill: g.radial([0, 0], L + r, [[0, 0.4], [0.55, 0.12], [1, -0.16]].map(([u, k]) => [u, mix(shade(b, k), shade(b, SAP), flat)]), [-L * 0.4, -r * 0.5]) });
    if (skin) g.poly(body, { stroke: mix(look.white, b, 0.35), thick: 3.4 });
    g.line(range(70, (i) => { const u = i / 69; return [(u - 0.5) * 1.5 * L + 12 * Math.sin(i * 0.9 + seed), r * 0.4 * (1 - 0.4 * dry) * Math.sin(i * 0.55 + seed) * Math.sin(u * Math.PI) ** 0.5]; }), { stroke: shade(b, -0.4), thick: 4, alpha: 0.6, cap: "round" });
    g.line([[-L * 0.86, -r * 0.62 * (1 - 0.34 * dry)], [L * 0.2, -r * 0.66 * (1 - 0.34 * dry)]], { stroke: shade(look.white, 0.7), thick: 7 * (1 - 0.7 * dry), alpha: 0.7 * shine, cap: "round" });
  });
}
/** The skin close up: two layers of fat molecules, water crossing both ways, and salt that holds on to six waters each. */
function skinScene(g, look, s, t, show, [from, to], loose) {
  const wet = mix(look.water, look.white, 0.72), pen = { stroke: look.edge, width: 1.1 };
  g.with({ alpha: show }, () => {
    for (const half of [1, -1]) for (let x = Math.ceil(from / 17) * 17; x <= to; x += 17) keeper(g, look, { at: [x, half * -29], rot: half > 0 ? 0 : Math.PI, size: 8.4, t: t * 0.6 + x });
  });
  if (loose > 0) g.with({ alpha: show * loose }, () => {
    for (let i = 0; i < 90; i++) { const x = 330 * spread(i, 21), y = 290 * spread(i, 22); if (Math.abs(y) > 52) g.circle([x + 3 * Math.sin(t + i), y + 3 * Math.cos(t * 0.8 + i * 2)], 5.5, { fill: wet, alpha: 0.24 }); }
    const inRate = 4 * free(26.4 * s.salt);
    for (let l = 0; l < 8; l++) { const out = l % 2 === 0, x = (l - 3.5) * 66, k = out ? 1 : clamp(inRate - (l - 1) / 2); if (k <= 0.05) continue;
      for (const o of [0, 0.5]) { const u = (t * 0.11 + hash(l, 31) + o) % 1, v = out ? 1 : -1, y = v * lerp(300, -300, u), p = [x + 5 * Math.sin(u * 14 + l), y];
        g.poly([[p[0] - 8 * k, y], [p[0] + 8 * k, y], [x, y + v * 46 * k]], { fill: wet, alpha: 0.5 }).circle(p, 10.5 * k, { fill: wet, ...pen }).circle(add(p, [-3 * k, -3.4 * k]), 3 * k, { fill: shade(look.white, 0.8) }); } }
    // the count, drawn to scale: 30 long for every drop
    for (const [x, n, up] of [[-19, 4, 1], [19, inRate, -1]]) { const q = (dx, y) => [132 + x + dx, 2 - up * y], h = n * 15; g.poly([q(-6, -h), q(-6, h - 24), q(-15, h - 24), q(0, h), q(15, h - 24), q(6, h - 24), q(6, -h)], { fill: g.linear([117 + x, 0], [147 + x, 0], [[0, shade(look.white, 0.5)], [1, shade(look.white, -0.1)]]), stroke: look.edge, width: 1.4, join: "round" }); }
    for (let c = 0; c < 9; c++) for (let j = 0; j < 4; j++) { const id = c * 7 + j, come = phase(s.salt, 0.05 + 0.4 * hash(id, 41), 0.6 + 0.4 * hash(id, 41)); if (come <= 0) continue;
      if (c === 7 && j === 0) continue; const p = [(c - 4) * 66 + 4 * spread(id, 42), -92 - j * 68 - 34 * (c % 2) + 6 * spread(id, 43) - (1 - come) * 420], a0 = t * 0.25 * (id % 2 ? 1 : -1) + id;
      for (let q = 0; q < 6; q++) g.circle(polar(21, a0 + (q * TAU) / 6, p), 7.4, { fill: wet, ...pen }); g.circle(p, 13.5, { fill: g.radial(p, 13.5, [[0, shade(look.white, 0.8)], [0.6, look.white], [1, mix(look.white, look.shadow, 0.35)]], add(p, [-4, -5])), ...pen }); }
  });
}
export default {
  ask: "Why does salt stop food from going bad?",
  live: true, still: 0.6,
  opening: { pitch: 90, open: 0, heap: 0, dry: 0, flow: 0, salt: 0, limp: 0, cut: 0, drop: 0, brine: 12 },
  frame: [-214, -122, 400, 250], tall: [-104, -150, 208, 330],
  title: { flood: "white", room: [0, 0, 1, 1], frame: [-214, -122, 400, 250], tall: [-104, -150, 208, 400] },
  beats: [
    { say: "The yolk goes under more salt. Cut the bed in half and there it sits, still soft. About half of it is water.", at: "bl", set: { pitch: PITCH, open: 1, heap: 1 }, ...SECTION },
    { say: "Microbes live in the wet on its surface. This one, drawn hundreds of times too big, is a few thousandths of a millimeter long. Left alone, it would split into two, then four, and spoil the yolk within days.", at: "l", on: "water", set: { pitch: PITCH, open: 1, heap: 1 }, room: [0, 0, 1, 1], frame: near(-6, 0, 800, 500), tall: near(165, 0, 390, 470) },
    { say: "Water slips through its skin all the time. As much comes in as goes out, so the microbe stays plump.", at: "bl", on: shade(paper.leaf, SAP), set: { pitch: PITCH, open: 1, heap: 1 }, room: [0, 0, 1, 1], frame: onSkin(6, 46, 520, 325), tall: onSkin(70, 40, 330, 560) },
    { say: "Then the salt dissolves. Its specks carry a charge and wear a coat of water, so they hardly get through the fatty middle of the skin. Now less water slips in from that side, and at first more goes out than comes in.", at: "bl", on: shade(paper.leaf, SAP), set: { pitch: PITCH, open: 1, heap: 1, salt: 1 }, room: [0, 0, 1, 1], frame: onSkin(14, -4, 540, 337), tall: onSkin(70, -10, 330, 560) },
    { say: "The microbe dries out in the middle of all that wet.", size: "l", at: "r", on: "white", set: { pitch: PITCH, open: 1, heap: 1, salt: 1, limp: 1 }, room: [0, 0, 1, 1], frame: near(352, 46, 1010, 631), tall: near(150, 0, 560, 760) },
    { say: "The yolk itself loses water the same way. The salt around it turns wet, and the yolk sinks and darkens.", at: "bl", set: { pitch: PITCH, open: 1, heap: 1, dry: 0.85, flow: 1, salt: 1, limp: 1 }, frame: [-150, -76, 300, 190], tall: [-100, -128, 200, 325] },
    { say: "After a week it is firm enough to slice. Salt took water out of the yolk, and out of the microbes on it. Most of them can't grow or split when they are this dry, so the yolk keeps longer. It still belongs in the refrigerator.", at: "r", flood: "white", set: { dry: 1, salt: 1, limp: 1, cut: 1, drop: 1 }, room: [0, 0, 1, 1], frame: [-150, -112, 380, 237], tall: [-124, -120, 236, 380] },
  ],
  play: { say: "Lower the salt into the water, and find how much it takes to stop each microbe. The pink one is a salt lover. Try taking the salt away from it.", at: "bl", flood: "water", set: { dry: 1, salt: 1, limp: 1, cut: 1, drop: 1, brine: 11 }, frame: inDrop(0, -16, 700, 420), tall: inDrop(0, 0, 400, 560) },
  handles: [{ key: "brine", min: 0, max: 26, label: "Salt in the water, in percent", value: (s) => `${Math.round(s.brine)} percent salt. ${s.brine < 5 ? "The pink microbe has burst, and the other two are plump" : s.brine < 9 ? "All three microbes are alive" : s.brine < 19 ? "The long green one has shrunk away from its wall, and the other two are alive" : "Only the pink one is still plump"}`, from: 8, at: (s, env) => add(DROP, lump(s, env?.tall), K) }],
  draw(g, s, env) {
    const { look, view } = env, t = env.t ?? 0, [x0, y0, x1, y1] = view, S = Math.sin(s.pitch * rad), Q = Math.cos(s.pitch * rad), P = (x, y, z = 0) => [x, -y * S - z * Q], wide = x1 - x0;
    const { A, C, z } = yolkOf(s.dry), heap = phase(s.heap, 0.45, 1), off = 900 * s.open ** 1.6, top = (x) => 74 * heap * Math.exp(-((x / 112) ** 2)) + 3 * Math.sin(x * 0.09) * Math.min(1, Q * 2), snow = look.white, face = mix(look.white, look.shadow, 0.1);
    const raw = look.yolk, cured = mix(look.yolk, look.crust, 0.42), body = mix(raw, cured, s.dry), mid = P(0, 0, z), tallS = Math.hypot(A * S, C * Q);
    g.flood(snow);
    if (wide > 30) {
      // the bed from above, the hollow in it, and half a shell set down beside the yolk
      const gap = 9, hollow = (p) => Math.hypot(p[0], p[1]) > A + 3;
      grains(g, look, [x0 - 8, s.open > 0 ? 0 : -y1 / Math.max(S, 0.2), x1 + 8, Math.min(-y0 / Math.max(S, 0.2) + 12, 900)], gap, (p) => P(p[0], p[1]), { keep: hollow, flat: lerp(1, 0.8, Q), calm: 0.6 * s.cut });
      shell(g, look, P, Q, S);
      const pit = (o) => g.ellipse(mid, A + 15, (A + 15) * (S * 0.94 + 0.06), { fill: g.radial(mid, A + 15, [[0, alpha(look.shadow, 0.1)], [0.7, alpha(look.shadow, 0.2)], [0.84, alpha(look.shadow, 0.46)], [0.92, alpha(look.shadow, 0.2)], [1, alpha(look.shadow, 0)]], add(mid, [5, 7])), ...o });
      pit(); dome(g, look, mid, A, tallS, body, s.dry, 1 - phase(s.cut, 0.45, 0.75));
      if (s.cut > 0.45) slices(g, look, A, C, s, body);
      // the cut face: salt, a wet film, the yolk
      if (Q > 0.01) {
        const xs = range(61, (i) => lerp(x0 - 4, x1 + 4, i / 60)), D = env.tall ? 212 : 118, edge = xs.map((x) => P(x, 0, top(x))), slab = [...edge, P(x1 + 4, 0, -D), P(x0 - 4, 0, -D)];
        g.poly([...xs.map((x) => add(P(x, 0, top(x) * 0.96), [0, -13 * S * heap])), ...[...edge].reverse()], { fill: shade(snow, 0.5) });
        g.poly(slab, { fill: g.linear(P(0, 0, 60), P(0, 0, -D), [[0, face], [1, mix(face, look.shadow, 0.16)]]) });
        g.with({ clip: slab }, () => {
          grains(g, look, [x0 - 8, Math.max(-D, -y1 / Math.max(Q, 0.1) - 8), x1 + 8, 90], 8, (p) => P(p[0], 0, p[1]), { k: 1.1, calm: phase(-wide, -90, -34), flat: Math.max(Q, 0.05), keep: (p) => p[1] < top(p[0]) && Math.hypot(p[0] / A, (p[1] - z) / C) > 1.06 });
          const w = 12 + 48 * s.flow; damp(g, look, mid, A + w, (C + w) * Q, s.flow);
          g.ellipse(mid, A + 10.5, (C + 10.5) * Q, { fill: shade(look.water, -0.06) });
        });
        g.line(edge, { stroke: look.edge, width: 1.2, alpha: 0.55 * Math.min(1, Q * 3) });
        yolkFace(g, look, mid, A, C * Q, body, s.dry);
        if (s.flow > 0) for (let i = 0; i < 64; i++) { const a = hash(i, 51) * TAU, u = (t * (0.07 + 0.04 * hash(i, 52)) + hash(i, 53)) % 1, q = lerp(0.72, 1.62, u), r = 3.1 * Math.sin(u * Math.PI) * s.flow * (0.7 + 0.6 * hash(i, 54)), p = add(mid, [A * q * Math.cos(a), (C * q + (q > 1 ? 10 : 0)) * Q * Math.sin(a)]); g.circle(p, r, { fill: mix(look.water, look.white, 0.55), stroke: look.edge, width: 0.9 }); }
        // the dish, then the wall of the kitchen below it
        const b0 = P(0, 0, -D)[1], b1 = P(0, 0, -D - 13)[1]; g.rect(x0 - 5, b0, wide + 10, b1 - b0, { fill: g.linear([0, b0], [0, b1], [[0, shade(look.water, 0.35)], [0.3, look.water], [1, shade(look.water, -0.3)]]), stroke: look.edge, width: 1.3 }).rect(x0 - 5, b1, wide + 10, Math.max(0, y1 - b1) + 5, { fill: look.ground }).rect(x0 - 5, b1, wide + 10, 7 * Q, { fill: mix(look.ground, look.shadow, 0.27) });
        // salt still falling onto the heap
        if (heap > 0 && heap < 1) for (let i = 0; i < 130; i++) { const u = clamp(heap * 2.2 - 1.2 * hash(i, 61)), x = 105 * spread(i, 62) * (0.4 + 0.6 * u), p = P(x, 0, lerp(320, top(x), u ** 1.5)); if (u < 1) crystal(g, look, { at: p, r: 2 + 2.4 * hash(i, 63), rot: i + u * 4 }); }
      }
      // the near half of the bed, sliding away toward the reader
      if (s.open > 0 && off * S < y1 + 40) { const yf = off * S; g.rect(x0 - 5, yf, wide + 10, Math.max(1, y1 - yf + 5), { fill: snow });
        g.with({ clip: [[x0 - 5, yf], [x1 + 5, yf], [x1 + 5, y1 + 5], [x0 - 5, y1 + 5]] }, () => { grains(g, look, [x0 - 8, -(y1 + 8 - yf) / Math.max(S, 0.2), x1 + 8, 0], gap, (p) => add(P(p[0], p[1]), [0, yf]), { keep: hollow, flat: lerp(1, 0.8, Q), calm: 0.6 * s.cut }); g.with({ at: [0, yf] }, () => { g.ellipse(mid, A + 15, (A + 15) * S, { fill: g.radial(mid, A + 15, [[0, alpha(look.shadow, 0.1)], [0.7, alpha(look.shadow, 0.2)], [0.84, alpha(look.shadow, 0.46)], [0.92, alpha(look.shadow, 0.2)], [1, alpha(look.shadow, 0)]], add(mid, [5, 7])) }); dome(g, look, mid, A, tallS, body, s.dry, 1 - phase(s.cut, 0.45, 0.75)); if (s.cut > 0.45) slices(g, look, A, C, s, body); }); }); }
    } else if (Q > 0.5) { g.flood(mix(face, look.shadow, 0.05)); grains(g, look, [x0 - 8, -y1 / Q - 8, x1 + 8, -y0 / Q + 8], 8, (p) => P(p[0], 0, p[1]), { k: 1.1, calm: phase(-wide, -90, -34), flat: Q, keep: (p) => Math.hypot(p[0] / A, (p[1] - z) / C) > 1.06 }); damp(g, look, mid, A + 12 + 48 * s.flow, (C + 12 + 48 * s.flow) * Q, s.flow); g.ellipse(mid, A + 10.5, (C + 10.5) * Q, { fill: shade(look.water, -0.06) }); yolkFace(g, look, mid, A, C * Q, body, s.dry); }
    // on the yolk's surface: the microbes
    const grow = phase(Q, 0.45, 0.9); if (grow > 0 && wide < 420) g.with({ at: M, scale: K * grow }, () => {
      const px = 1 / g.px;
      for (let i = 0; i < 120; i++) { const y = 480 * spread(i, 72), x = -0.0006 * y * y + 40 + 330 * hash(i, 71), q = phase(s.salt, 0.5 * hash(i, 73), 0.5 + 0.5 * hash(i, 73)); if (q > 0 && px > 0.4 && px < 9) g.with({ alpha: 1 - phase(px, 4, 9) }, () => speck(g, look, [x + 60 * (1 - q), y], q * Math.min(1, 3 / px), i)); }
      for (const [i, [x, y, r, z]] of [[70, -320, 0.85, 0.82], [250, -215, -0.4, 0.66], [235, 235, 0.55, 0.78], [40, 340, -1.05, 0.8]].entries()) bug(g, look, { at: [x, y], rot: r, r: 60 * z, L: 95 * z, dry: phase(s.limp, 0.12 * i, 0.6 + 0.12 * i), t, seed: i + 3, color: mix(look.leaf, look.wood, 0.12 * i), lively: 1 - s.limp });
      const show = phase(px * N, 0.35, 1.1); bug(g, look, { at: HERO, rot: TILT, dry: s.limp, t, lively: 0, shine: 1 - show, flat: show });
      if (show > 0) { // the skin runs along the whole side of the microbe. What drifts around it is only there close up
        const O = add(HERO, turn(SKIN, TILT)), mid = turn([((x0 + x1) / 2 - M[0]) / K - O[0], ((y0 + y1) / 2 - M[1]) / K - O[1]], -TILT)[0] / N, half = Math.hypot(wide, y1 - y0) / 2 / K / N + 20;
        g.with({ at: O, rot: TILT, scale: N }, () => skinScene(g, look, s, t, show, [Math.max(-2000, mid - half), Math.min(1760, mid + half)], 1 - phase(wide / K / N, 600, 1000))); }
    });
    // a drop of water on the salt, and three microbes in it
    if (s.drop > 0) { const r = 15 * s.drop, d = DROP; g.circle(add(d, [2, 2.6]), r, { fill: look.shadow, alpha: 0.35 }).circle(d, r, { fill: g.radial(d, r, [[0, look.water], [0.84, look.water], [1, shade(look.water, -0.22)]]), stroke: look.edge, width: 1.1 }); g.with({ at: d, scale: K * s.drop }, () => pond(g, look, s, t, env)); g.arc(d, r * 0.93, 3.5, 4.5, { stroke: shade(look.white, 0.8), thick: 1, cap: "round" }); }
  },
  notes: {
    answer: "Microbes spoil food, and they need water to grow. In salting, the salt dissolves in the water on the food. A microbe's skin lets water through but keeps most of the salt out, so at first less water enters than leaves. Most microbes dry out, shrink and stop growing. The food loses water in the same way, and so it keeps longer.",
    meet: [["Salt cod", "Sailors and cooks have relied on it for centuries. Heavily salted and dried, it keeps for months, and it has to soak in fresh water for a day or more before you can eat it."], ["Jam and honey", "Sugar does the same job as salt. Honey holds so much of it that a jar can sit in a cupboard for years."], ["Pink salt ponds", "Some microbes need salt. Where the sea is dried for salt, they color the last, strongest brine pink."], ["A salted cucumber", "Salt a few slices and wait ten minutes. The puddle on the board was inside them."]],
    number: ["3/4", "How damp the air stays above brine that holds all the salt it can, compared with the air above plain water. Most bacteria that spoil food stop growing long before that, at about nine tenths."],
    wrong: ["Salt poisons the microbes.", "Mostly it dries them. They sit in liquid and still cannot take in enough water to grow. Some only wait, and start again if the salt is washed out."],
    about: { name: "Salting", wiki: "https://en.wikipedia.org/wiki/Salting_(food)" }, see: ["chemistry/osmosis", "cells/cell-membrane", "chemistry/solubility", "cooking/pickling"],
  },
};
const lump = (s, tall) => [tall ? 112 : 150, lerp(tall ? -252 : -146, tall ? -188 : -34, s.brine / 26)];
/** The yolk from above or at a slant. gloss goes as it dries. whole: 0 once slices are cut from its left side. */
function dome(g, look, c, A, h, color, dry, whole) {
  const x = lerp(-0.12 * A, -A * 1.1, whole), clip = [[c[0] + x, c[1] - h * 2], [c[0] + A * 2, c[1] - h * 2], [c[0] + A * 2, c[1] + h * 2], [c[0] + x, c[1] + h * 2]];
  g.with({ clip }, () => {
    g.ellipse(add(c, [3, 5]), A + 2, h + 2, { fill: look.edge, alpha: 0.35 });
    g.ellipse(c, A, h, { fill: g.radial(c, A * 1.05, [[0, shade(color, 0.42)], [0.35, shade(color, 0.16)], [0.72, color], [0.92, mix(color, look.crust, 0.3)], [1, mix(color, look.crust, 0.5)]], add(c, [-A * 0.36, -h * 0.4])), stroke: shade(look.crust, -0.35), width: 1.6 });
    g.ellipse(c, A * 0.955, h * 0.955, { stroke: shade(color, 0.4), thick: 1.6, alpha: 0.35 * (1 - dry) });
    const w = add(c, [-A * 0.4, -h * 0.46]); g.with({ at: w, rot: -0.72, scale: [1, Math.max(0.3, h / A)], alpha: lerp(0.95, 0.12, dry) }, () => { g.ellipse([0, 0], A * 0.27, A * 0.105, { fill: shade(look.white, 0.75) }); g.ellipse([A * 0.38, A * 0.02], A * 0.05, A * 0.04, { fill: shade(look.white, 0.75) }); });
    g.arc(c, A * 0.84, 0.5, 1.25, { stroke: shade(color, 0.55), thick: 3, alpha: 0.4 * (1 - dry) * Math.min(1, h / A), cap: "round" });
    if (dry > 0) for (let i = 0; i < 70; i++) { const p = polar(A * 0.93 * Math.sqrt(hash(i, 81)), hash(i, 82) * TAU); crystal(g, look, { at: add(c, [p[0], (p[1] * h) / A]), r: 1.7 * dry * (0.5 + hash(i, 83)), rot: i }); }
  });
}
/** Four thin slices from the left side of the cured yolk: each stands on edge at first, then lies down flat. */
function slices(g, look, A, C, s, color) {
  const u0 = phase(s.cut, 0.45, 1), amber = mix(look.yolk, look.crust, 0.3);
  if (u0 > 0) g.poly(range(25, (i) => { const a = -Math.PI / 2 + (i / 24) * Math.PI, h = A * 0.985; return [-0.12 * A - 9 * Math.cos(a) * u0, h * Math.sin(a)]; }), { fill: g.linear([0, -A], [0, A], [[0, shade(amber, 0.3)], [1, shade(amber, -0.1)]]), stroke: look.edge, width: 1.2 });
  for (let i = 3; i >= 0; i--) { const u = phase(u0, 0.12 * (3 - i), 0.62 + 0.12 * (3 - i)), x = -A * (0.3 + 0.19 * i), k = Math.sqrt(1 - (x / A) ** 2), to = [-104 - i * 31 + 24, 26 - i * 7], c = [lerp(x, to[0], u), lerp(0, to[1], u)], rx = lerp(A * 0.095, C * k * 1.12, u), ry = A * k;
    g.with({ at: c, rot: u * (0.16 + 0.11 * i) }, () => { g.ellipse([3 + 2 * u, 5], rx, ry, { fill: look.shadow, alpha: 0.4 * u }); g.ellipse([0, 0], rx, ry, { fill: g.linear([-rx, -ry], [rx, ry], [[0, shade(amber, 0.4)], [0.5, amber], [1, mix(amber, look.crust, 0.35)]]), stroke: look.edge, width: 1.2, alpha: 0.95 }); g.ellipse([-rx * 0.12, -ry * 0.1], rx * 0.6, ry * 0.62, { fill: shade(amber, 0.5), alpha: 0.3 * u }); }); }
}
/** The cut face of the yolk. The pale spot in the middle is real: it is the first bit of yolk the hen laid down. */
function yolkFace(g, look, c, A, h, color, dry) {
  g.ellipse(c, A, h, { fill: g.radial(c, A, [[0, shade(color, 0.3)], [0.6, shade(color, 0.08)], [0.95, color], [1, mix(color, look.crust, 0.35)]], add(c, [-A * 0.2, -h * 0.2])), stroke: shade(look.crust, -0.35), width: 1.5 });
  for (const q of [0.82, 0.62, 0.42]) g.ellipse(c, A * q, h * q, { stroke: mix(color, look.crust, 0.35), thick: 0.9, alpha: 0.35 }); g.ellipse(c, A * 0.13, h * 0.16, { fill: mix(color, look.butter, 0.7), alpha: 0.9 - 0.4 * dry });
}
/** Half an eggshell, standing open side up on the salt. */
function shell(g, look, P, Q, S) {
  const c = [128, 88], r = 62, H = 56, rim = range(60, (i) => { const a = (i / 60) * TAU, j = 5 * Math.abs(((i * 0.19) % 1) - 0.5) * 2 + 4 * spread(Math.floor(i / 3), 91); return P(c[0] + r * Math.cos(a) + 0.4 * j, c[1] + r * Math.sin(a), H + j); }), m = P(c[0], c[1], H), in0 = rim.map((p) => [m[0] + (p[0] - m[0]) * 0.94, m[1] + (p[1] - m[1]) * 0.94]);
  g.ellipse(add(P(c[0], c[1], 4), [15, 17]), r * 0.98, r * 0.98 * Math.max(S, 0.2), { fill: look.shadow, alpha: 0.3 });
  if (Q > 0.01) g.poly([...range(31, (i) => { const a = (i / 30) * Math.PI; return add(m, [r * Math.cos(a), Math.hypot(r * S, H * 1.02 * Q) * Math.sin(a)]); }), ...rim.slice(30)], { fill: g.linear([c[0] - r, 0], [c[0] + r, 0], [[0, shade(look.shell, 0.18)], [0.3, shade(look.shell, 0.34)], [1, shade(look.shell, -0.28)]]), stroke: look.edge, width: 1.3 });
  g.poly(rim, { fill: look.shell, stroke: look.edge, width: 1.4 }).poly(in0, { fill: g.radial(m, r, [[0, shade(look.white, 0.2)], [0.55, look.white], [1, mix(look.white, look.shadow, 0.42)]], add(m, [r * 0.3, r * 0.32 * S])), stroke: shade(look.shell, -0.3), width: 0.9 });
}
/** Three microbes in a drop, each with its real limit: about 8 percent salt, 18 percent, and one that falls apart below 6. */
function pond(g, look, s, t, env) {
  const c = s.brine, tall = env.tall, seat = tall ? [[-84, -58], [82, 52], [-76, 226]] : [[-212, -76], [-44, 74], [232, 96]], L = lump(s, tall), a = env.hands || env.view[2] - env.view[0] < 40 ? 1 : 0;
  for (let i = 0; i < 230; i++) { const q = clamp((c / 26) * 230 - i); if (q > 0) { const p = [360 * spread(i, 101) + 4 * Math.sin(t * 0.7 + i), 300 * spread(i, 102) + 4 * Math.cos(t * 0.6 + i * 3)]; speck(g, look, p, 0.95 * q, i); } }
  bug(g, look, { at: seat[0], rot: -0.2, dry: clamp((c - 7) / 7), t, lively: 2 * clamp((9 - c) / 3), seed: 2, r: 52, L: 74 });
  const gold = clamp((c - 16.5) / 7), sway = clamp((19 - c) / 3); // round ones in a bunch, like grapes
  g.with({ at: seat[1], rot: 0.05 * sway * Math.sin(t) }, () => { for (const [i, [x, y]] of [[-44, -26], [22, -46], [58, 8], [-14, 14], [-62, 34], [30, 54]].entries()) { const o = rod(31 * (1 - 0.3 * gold), 0, gold, i * 2).map((p) => add(p, [x, y])); g.circle([x, y], 33, { fill: mix(look.water, look.white, 0.5), stroke: shade(look.butter, -0.6), width: 1.5 }).poly(o, { fill: g.radial([x, y], 34, [[0, shade(look.butter, 0.5)], [0.6, look.butter], [1, shade(look.butter, -0.3)]], [x - 10, y - 12]), stroke: shade(look.butter, -0.5), width: 1 }); g.line([[x - 17, y - 13], [x - 6, y - 19]], { stroke: shade(look.white, 0.8), thick: 5, alpha: 0.8 * (1 - gold), cap: "round" }); } });
  const round = clamp((15 - c) / 8), burst = phase(clamp((6.5 - c) / 5), 0, 1), pink = shade(look.beet, 0.22), r = lerp(46, 70, round), hl = lerp(86, 0, round);
  g.with({ at: seat[2], rot: 0.22 + 0.04 * (1 - round) * Math.sin(t * 1.4) }, () => {
    const o = rod(r, hl); if (burst < 1) g.poly(o, { fill: g.radial([0, 0], r + hl, [[0, shade(pink, 0.45)], [0.6, pink], [1, shade(pink, -0.25)]], [-r * 0.4, -r * 0.5]), alpha: (1 - burst) ** 1.5 });
    for (let k = 0; k < 8; k++) { const seg = o.slice(k * 7, k * 7 + 8); if (seg.length < 8) seg.push(o[0]); const m = polar(burst * (34 + 26 * hash(k, 111)), ((k + 0.5) / 8) * TAU), w = seg[4]; g.with({ at: add(m, w), rot: burst * 0.9 * spread(k, 112) }, () => g.line(seg.map((p) => add(p, w, -1)), { stroke: shade(pink, -0.4), thick: 4.5, cap: "round" })); }
    if (burst > 0) for (let i = 0; i < 26; i++) g.circle(polar(r * (0.3 + 1.1 * burst * hash(i, 113)), hash(i, 114) * TAU), 6 * Math.min(1, burst * 3) * (0.5 + 0.5 * hash(i, 115)), { fill: pink, alpha: 0.8 });
    g.line([[-hl * 0.9 - r * 0.2, -r * 0.6], [hl * 0.2, -r * 0.64]], { stroke: shade(look.white, 0.7), thick: 7, alpha: 0.7 * (1 - burst), cap: "round" });
  });
  // the lump: rock salt on a thread, melting into streaks
  g.line([[L[0], -700], [L[0], L[1] - 40]], { stroke: look.crust, thick: 4 });
  crystal(g, look, { at: add(L, [-44, 26]), r: 34, rot: 0.3 }); crystal(g, look, { at: add(L, [40, 30]), r: 30, rot: -0.35 }); crystal(g, look, { at: L, r: 54, rot: 0.06 });
  g.label(`${Math.round(c)}% salt`, add(L, [tall ? -70 : 84, -6]), { size: 19, bold: true, anchor: tall ? "end" : "start", alpha: a });
}
