import { TAU, add, clamp, hash, lerp, phase, polar, rad, range, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ball, beaker, bond, glass, liquid, molecule, pack, sign } from "./parts.mjs";

// Eleven glasses of red cabbage juice, pH 2 to 12, in the colors the real dye takes. A lens shows the same speck of water in each:
// a cube 255 nm wide, which holds 1 spare hydrogen at pH 7 and exactly 10 ** (7 - pH) of them anywhere else.
const JUICE = ["#c8374a", "#cf5478", "#b85a93", "#97589f", "#765aa3", "#5a62a8", "#4377ab", "#398d9d", "#419c7e", "#84ae58", "#c6bd50"], LEMON = "#f0d552";
const GAP = 72, X = (n) => (n - 7) * GAP, LEVEL = -190, R = 95, CY = -150, W = 2 * R + 26;
const inside = (n) => [Math.round(10 ** (7 - n)), Math.round(10 ** (n - 7))]; // [spare, missing] in the speck
const DOT = [10, 6.6, 3.5, 1.75, 0.74, 0.31], word = (n) => n.toLocaleString("en-US");
const dots = (n, seed) => range(n, (i) => { const a = i * 2.39996 + seed, r = R * (n > 10 ? 1.01 : 0.86) * Math.sqrt((i + 0.5) / n); return [Math.cos(a) * r + ((hash(i, seed) - 0.5) * 80) / Math.sqrt(n), Math.sin(a) * r + ((hash(i, seed + 1) - 0.5) * 80) / Math.sqrt(n)]; });
const FEW = [[[-26, -22]], dots(10, 3).map(([a, b]) => [a * 0.8, b * 0.8]), dots(100, 5)], SPRITE = new Map();
/** A swarm too big to redraw on every frame is painted once, dot by dot, and kept. */
function swarm(look, el, L) {
  if (typeof OffscreenCanvas === "undefined") return null;
  const key = el + L; if (SPRITE.has(key)) return SPRITE.get(key);
  const q = 5.6, c = new OffscreenCanvas(2 * R * q + 40, 2 * R * q + 40), x = c.getContext("2d"), n = 10 ** L, r = DOT[L] * q, mid = c.width / 2, body = el === "H" ? look.hydrogen : look.oxygen;
  if (L === 3) for (const [a, b] of dots(n, 7)) { x.fillStyle = look.edge; x.beginPath(); x.arc(mid + a * q, mid + b * q, r + 1.6, 0, TAU); x.fill(); x.fillStyle = body; x.beginPath(); x.arc(mid + a * q, mid + b * q, r, 0, TAU); x.fill(); x.fillStyle = mix(body, look.cream, 0.6); x.beginPath(); x.arc(mid + a * q - r * 0.3, mid + b * q - r * 0.35, r * 0.3, 0, TAU); x.fill(); }
  else for (let i = 0; i < n; i++) { const a = hash(i, 21) * TAU, d = Math.sqrt(hash(i, 22)) * (R - 1) * q, s = hash(i, 23); if (i % 97 === 0) x.fillStyle = shade(body, (hash(i, 24) - 0.6) * 0.34); x.fillRect(mid + Math.cos(a) * d - r, mid + Math.sin(a) * d - r, r * (1.6 + 0.8 * s), r * (1.6 + 0.8 * s)); }
  SPRITE.set(key, { c, w: c.width / q }); return SPRITE.get(key);
}
const crowd = pack((p) => Math.hypot(p[0], p[1]) > 34 && !(p[0] > -170 && p[0] < -45 && Math.abs(p[1] - 12) < 46) && !(p[0] > 34 && p[0] < 206 && Math.abs(p[1] + 8) < 52), [-260, -110, 540, 220], 36, 9);
const TILE = pack(() => true, [10, 10, 520, 200], 36, 19); // more of the same water, all around, for when the camera pulls out
// the acid of a lemon, true in every atom, and the dye of red cabbage: three flat rings
const put = () => { const atoms = [], bonds = []; return { atoms, bonds, add: (el, p, z = 0, to) => { atoms.push({ el, p: [p[0] * 10, p[1] * 10, z] }); if (to != null) bonds.push([to, atoms.length - 1]); return atoms.length - 1; } }; };
const go = (p, a, d) => [p[0] + Math.cos(rad(a)) * d, p[1] + Math.sin(rad(a)) * d], CC = 18.8, CO = 17.5, OH = bond("O", "H").d / 10, CH = 14.4;
const OA = [-74.8, -0.8], HA = go(OA, 12, OH);
const citric = (held) => { const m = put(), c1 = [-90, 8], c2 = go(c1, 210, CC), c3 = go(c2, 150, CC), c4 = go(c3, 210, CC), c5 = go(c4, 150, CC), a = m.add("C", c1), o = m.add("O", OA, 0, a); m.add("O", go(c1, 78, 14), 0, a); if (held) m.add("H", HA, 0, o);
  const b = m.add("C", c2, 0, a), c = m.add("C", c3, 0, b), d = m.add("C", c4, 0, c), e = m.add("C", c5, 0, d); for (const [i, p] of [[b, c2], [d, c4]]) { m.add("H", go(p, -110, 11), 80, i); m.add("H", go(p, -70, 11), -80, i); }
  const o3 = go(c3, 150, CO), h = m.add("O", o3, 40, c); m.add("H", go(o3, 118, OH), 40, h); const k = go(c3, 55, CC), f = m.add("C", k, -30, c); m.add("O", go(k, 45, 14), -30, f); const ok = go(k, 125, CO), g = m.add("O", ok, -30, f); m.add("H", go(ok, 95, OH), -30, g);
  m.add("O", go(c5, 95, 14), 0, e); const oe = go(c5, 205, CO), j = m.add("O", oe, 0, e); m.add("H", go(oe, 170, OH), 0, j); return m; };
const O7 = [58, -14], LAND = go(O7, 172, OH);
const dye = (held, tone, pale) => { const m = put(), C = { r: 112, c: tone }, O = { r: 100, c: shade(tone, -0.3) }, H = { r: 72, c: mix(tone, pale, 0.5) }, hx = (c, n) => go(c, -(30 + 60 * n), CO), A = go(go(O7, 30, CO), 30, CO), P = [A[0] + CO * 1.732, A[1]], c2 = hx(P, 0), B = go(go(c2, -30, CO), -30, CO);
  const a = range(6, (n) => m.add(C, hx(A, n))), o1 = m.add(O, hx(P, 1), 0, a[0]), t = m.add(C, c2, 0, o1), u = m.add(C, hx(P, 5), 0, t), v = m.add(C, hx(P, 4), 0, u); m.bonds.push([v, a[5]]); a.forEach((i, n) => m.bonds.push([i, a[(n + 1) % 6]]));
  const b = range(6, (n) => m.add(C, hx(B, n))); b.forEach((i, n) => m.bonds.push([i, b[(n + 1) % 6]])); m.bonds.push([t, b[3]]);
  const arm = (i, p, d, oh) => { if (!oh) return m.add(H, go(p, d, CH), 0, i); const q = go(p, d, CO), o = m.add(O, q, 0, i); return m.add(H, go(q, d + 48, OH), 0, o); };
  const o7 = m.add(O, O7, 0, a[2]); if (held) m.add("H", LAND, 0, o7); arm(a[1], hx(A, 1), -90); arm(a[3], hx(A, 3), 150); arm(a[4], hx(A, 4), 90, 1); arm(u, hx(P, 5), 30, 1); arm(v, hx(P, 4), 90); arm(b[0], hx(B, 0), -30, 1); arm(b[1], hx(B, 1), -90, 1); arm(b[2], hx(B, 2), -150); arm(b[4], hx(B, 4), 90); arm(b[5], hx(B, 5), 30); return m; };
const S = 0.15, HOME = [X(2), -98], M = (p) => [HOME[0] + p[0] * S, HOME[1] + p[1] * S], fr = (x, y, w, h) => [HOME[0] + x * S, HOME[1] + y * S, w * S, h * S];
const at = (n, w = 330) => [X(n) - w / 2, -285, w, 330], onPhone = (n, w = 240) => [X(n) - w / 2, -285, w, 334];

/** Half a lemon. f 1: its cut face looks at us. Smaller: it tips over and the round back shows. */
function lemon(g, look, c, r, f, turn) {
  const pith = mix(look.cream, LEMON, 0.18), flesh = mix(LEMON, look.cream, 0.3), h = r * 1.12 * Math.sqrt(Math.max(0, 1 - f * f));
  g.with({ at: c, rot: rad(turn) }, () => {
    if (h > 0.5) { const back = range(41, (i) => { const a = Math.PI * (1 + i / 40), tip = Math.exp(-(((i - 20) / 3) ** 2)) * r * 0.16; return [Math.cos(a) * r, Math.sin(a) * h - tip * (h / r)]; });
      g.poly(back, { fill: g.radial([-r * 0.35, -h * 0.62], r * 1.5, [[0, mix(LEMON, look.cream, 0.55)], [0.4, LEMON], [1, mix(LEMON, look.wood, 0.55)]]), stroke: look.edge, width: 1.4 });
      for (let i = 0; i < 26; i++) { const a = Math.PI * (1.08 + 0.84 * hash(i, 31)), d = 0.35 + 0.55 * hash(i, 32); g.circle([Math.cos(a) * r * d, Math.sin(a) * h * d], r * 0.022, { fill: shade(LEMON, -0.24), alpha: 0.6 * clamp(h / r) }); } }
    g.ellipse([0, 0], r, r * f, { fill: LEMON, stroke: look.edge, width: 1.4 }).ellipse([0, 0], r * 0.92, r * f * 0.92, { fill: pith });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.12, b = a + TAU / 10 - 0.09, m = (a + b) / 2, p = (q, d) => [Math.cos(q) * r * d, Math.sin(q) * r * f * d]; g.poly([p(m, 0.1), p(a, 0.72), p(a + 0.05, 0.79), p(m, 0.82), p(b - 0.05, 0.79), p(b, 0.72)], { fill: shade(flesh, i % 2 ? 0 : -0.05), stroke: mix(LEMON, look.wood, 0.3), width: 0.7 }); g.line([p(m - 0.08, 0.32), p(m - 0.12, 0.66)], { stroke: look.cream, width: 1.2, alpha: 0.7 }); }
  });
}
function tomato(g, look, c, r) {
  g.shadow([c[0] + 5, c[1] + r * 0.9], r * 1.05, 5, 0.4).ellipse(c, r, r * 0.88, { fill: g.radial([c[0] - r * 0.35, c[1] - r * 0.35], r * 1.5, [[0, mix(look.oxygen, look.flame, 0.5)], [0.4, shade(look.oxygen, 0.04)], [1, shade(look.oxygen, -0.42)]]), stroke: look.edge, width: 1.4 }).ellipse([c[0] - r * 0.42, c[1] - r * 0.4], r * 0.2, r * 0.1, { fill: look.cream, alpha: 0.65 }, -0.6);
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.86, b = [c[0] + 2, c[1] - r * 0.76]; g.poly([add(b, [-3, 0]), [b[0] + Math.cos(a) * r * 0.3 - 2, b[1] + Math.sin(a) * r * 0.12], [b[0] + Math.cos(a) * r * 0.64, b[1] + Math.sin(a) * r * 0.16 + 4], [b[0] + Math.cos(a) * r * 0.3 + 2, b[1] + Math.sin(a) * r * 0.12 + 5], add(b, [3, 2])], { fill: shade(look.leaf, i % 2 ? -0.1 : 0.06), stroke: look.edge, width: 1 }); }
  g.line([[c[0] + 2, c[1] - r * 0.76], [c[0] + 5, c[1] - r * 1.08]], { stroke: look.edge, thick: 5 }).line([[c[0] + 2, c[1] - r * 0.76], [c[0] + 5, c[1] - r * 1.07]], { stroke: look.leaf, thick: 3 });
}
function soap(g, look, c) {
  const [x, y] = c, s = mix(look.wax, look.leaf, 0.12); g.shadow([x + 6, y + 1], 52, 5, 0.4);
  g.rect(x - 44, y - 34, 88, 34, { r: 11, fill: g.linear([0, y - 34], [0, y], [[0, shade(s, 0.1)], [0.6, s], [1, shade(s, -0.26)]]), stroke: look.edge, width: 1.4 }).ellipse([x, y - 32], 38, 8, { fill: shade(s, 0.32), stroke: shade(s, -0.25), width: 0.9 });
  g.type("SOAP", [x, y - 10], 13, { fill: shade(s, -0.36), anchor: "middle", weight: 600, track: 2 }).type("SOAP", [x + 0.7, y - 9.2], 13, { fill: look.cream, anchor: "middle", weight: 600, track: 2, alpha: 0.5 });
}

export default {
  ask: "What does the pH number measure?",
  live: true, still: 1.3,
  opening: { p: 7, lens: 0, squeeze: 0, red: 1, hop: 1, pass: 1, tell: 0, all: 0, slide: 0 },
  frame: [-450, -285, 880, 350], tall: [-355, -300, 350, 400],
  title: { set: { p: 5, lens: 1, hop: 0, pass: 0 }, frame: [-610, -357, 654, 409], tall: [-289, -345, 290, 394], at: "l", room: [0, 0, 1, 1] },
  beats: [
    { say: "Red cabbage juice is violet. Squeeze a lemon into it, and it turns red.", at: "l", set: { squeeze: 1, red: 0.45, hop: 0, pass: 0 }, frame: [X(2) - 90, -345, 210, 385], tall: [X(2) - 110, -345, 220, 392] },
    { say: "Lemon juice carries an acid. An acid is a molecule that lets go of a hydrogen easily.", at: "bl", flood: "night", set: { squeeze: 1, red: 0.45, hop: 0, pass: 0 }, frame: fr(-172, -38, 215, 92), tall: fr(-120, -62, 150, 150) },
    { say: "The hydrogen leaves its electron behind, so it has a plus charge. A water molecule picks it up. That water now carries one spare hydrogen.", at: "r", flood: "night", set: { squeeze: 1, red: 0.45, pass: 0 }, frame: fr(-88, -46, 124, 92), tall: fr(-88, -62, 122, 130) },
    { say: "Water soon hands a spare on. When the dye in the cabbage catches one, the dye turns from violet to red.", at: "bl", flood: "night", set: { squeeze: 1, red: 0.6 }, frame: fr(-24, -54, 236, 104), tall: fr(-22, -92, 172, 180) },
    { say: "In this model of one tiny speck from glass 7, a water molecule has handed a hydrogen to another. One now has a spare (ivory). The other has one missing (red). All the ordinary water is left out.", at: "bl", room: [0, 0.09, 1, 0.76], set: { p: 7, lens: 1, tell: 1 }, frame: at(7), tall: onPhone(7) },
    { say: "One glass to the left, the same speck holds ten spares. Each glass after that holds ten times as many as the last.", at: "br", room: [0, 0.09, 1, 0.8], set: { p: 6, lens: 1, tell: 1 }, frame: at(6), tall: onPhone(6) },
    { say: "With lemon, 100,000.", size: "l", hint: "The dots are drawn smaller to fit.", at: "l", set: { p: 2, lens: 1, tell: 1 }, frame: [X(2) - 104, -280, 250, 250], tall: onPhone(2, 230) },
    { say: "Soap goes the other way. It takes hydrogens from the water, so hardly any spares are left. Now it is water with one missing that crowds the speck.", at: "br", room: [0, 0.09, 1, 0.76], set: { p: 10, lens: 1, tell: 1 }, frame: at(10), tall: onPhone(10) },
    { say: "The number under each glass is its pH. It says how acid the water is, in steps of ten. One step lower means about ten times as many spare hydrogens in the same water.", at: "bl", set: { p: 10, all: 1 }, frame: [-410, -262, 820, 310], tall: [-256, -320, 368, 372], room: [0, 0.13, 1, 0.78] },
  ],
  play: { say: "The speck of lemon has 100,000 spares. Slide the lens to the glass with 100,000 missing.", at: "bl", set: { p: 4, lens: 1, tell: 1, all: 0, slide: 1 }, frame: [-470, -276, 990, 335], tall: [-150, -345, 300, 394], room: [0, 0.13, 1, 0.86] },
  handles: [{ key: "p", min: 2, max: 12, step: 1, glide: true, label: "Which glass the lens is over, by its pH", from: 10, value: (s) => { const n = Math.round(s.p), [a, b] = inside(n); return `pH ${n}, ${n === 7 ? "1 spare hydrogen and 1 missing" : n < 7 ? `${word(a)} spare hydrogens` : `${word(b)} missing`}`; }, at: (s, env) => add([lensX(s, env.tall), CY], polar(env.tall ? 132 : 182, rad(45))) }],
  thumb: 6, strip: [1, 4, 7, 9],
  draw(g, s, { look, view, t, tall, low, px }) {
    const lx = lensX(s, tall), move = lx - X(s.p), wide = (view[2] - view[0]) / (tall ? 1 : 1.6), deep = 1 - phase(Math.log(wide), Math.log(70), Math.log(205)); // deep: the camera is down among the molecules
    if (deep < 1) g.with({ at: [move, 0] }, () => this.row(g, s, look, [view[0] - move, view[1], view[2] - move, view[3]], t));
    if (deep > 0) this.small(g, s, look, t, deep, view);
    if (s.lens > 0.002) this.lens(g, { p: s.p + ((1 - s.lens) * 620) / GAP }, look, [lx + (1 - s.lens) * 620, CY + (1 - s.lens) * 380], t); // it shows the glass it is over, on its way in and out as well
    if (s.tell > 0) { const e = s.p + ((1 - s.lens) * 620) / GAP, n = Math.round(e), [a, b] = inside(n), k = n > 12 ? 0 : s.tell * phase(s.lens, 0.85, 1) * phase(0.5 - Math.abs(e - n), 0.12, 0.4); g.label(n === 7 ? "1 spare, 1 missing" : n < 7 ? `${word(a)} spare` : `${word(b)} missing`, [lx + (1 - s.lens) * 620, -264 + (1 - s.lens) * 380 - (low ? 8 * px : 0)], { size: 19, bold: true, alpha: k }); }
    if (s.all > 0) for (let n = 2; n <= 12; n++) g.label(n < 8 ? word(10 ** (7 - n)) : (10 ** (7 - n)).toFixed(n - 7), [X(n) + move, -246 - (low && n % 2 ? 14 * px : 0) - (1 - phase(s.all, 0.3 + n * 0.03, 0.62 + n * 0.03)) * 260], { size: tall ? 12 : clamp(GAP / px / 5.4, 12, 15), bold: true, alpha: phase(Math.min(X(n) + move - view[0], view[2] - X(n) - move) / px, 14, 30) });
  },
  row(g, s, look, [x0, , x1], t) {
    // the shelf, with the pH of each glass carved in its edge
    const wood = look.wood, a = x0 - 20, w = x1 - x0 + 40; g.shadow([(x0 + x1) / 2, 47], w * 0.6, 9, 0.28);
    g.rect(a, -20, w, 20, { fill: g.linear([0, -20], [0, 0], [[0, shade(wood, 0.06)], [1, shade(wood, 0.22)]]) }).rect(a, 0, w, 38, { fill: g.linear([0, 0], [0, 38], [[0, shade(wood, 0.02)], [0.12, shade(wood, -0.08)], [1, shade(wood, -0.3)]]) });
    for (let i = 0; i < 7; i++) g.line(range(60, (j) => { const x = a + (w * j) / 59; return [x, 5 + i * 4.8 + 2.4 * wobble(x * 0.006, 40 + i)]; }), { stroke: shade(wood, -0.42), width: 0.8, alpha: 0.4 });
    g.line([[a, -20], [a + w, -20]], { stroke: look.edge, width: 1.3 }).line([[a, 0], [a + w, 0]], { stroke: mix(wood, look.cream, 0.5), width: 1.6 }).line([[a, 38], [a + w, 38]], { stroke: look.edge, width: 1.6 });
    for (let n = 2; n <= 12; n++) { const x = X(n); if (x < x0 - 60 || x > x1 + 60) continue; g.type(String(n), [x + 0.8, 28.9], 25, { fill: mix(wood, look.cream, 0.45), anchor: "middle", weight: 600 }).type(String(n), [x, 28], 25, { fill: mix(wood, look.edge, 0.78), anchor: "middle", weight: 600 }); }
    for (let n = 2; n <= 12; n++) {
      const x = X(n); if (x < x0 - 60 || x > x1 + 60) continue; const c = JUICE[n - 2], V = beaker({ at: [x, -7], w: 27, h: 226, round: 7, thick: 2.6 }), lemony = n === 2 && s.red < 1;
      g.shadow([x + 7, -6], 34, 5, 0.42).ellipse([x + 17, -4], 28, 3.4, { fill: shade(c, 0.15), alpha: 0.55 }); glass(g, look, V, { part: "back" }); liquid(g, look, V, { level: LEVEL, color: lemony ? JUICE[4] : c, strength: 0.95, t, calm: 1 });
      if (lemony) g.with({ clip: [[x - 27, LEVEL], [x + 27, LEVEL], [x + 27, -14], [x + 20, -7], [x - 20, -7], [x - 27, -14]] }, () => { // red sinks through the violet in fingers
        for (const [k, reach] of [[0.45, 1.14], [1, 1]]) { const y = lerp(LEVEL - 40, 46, s.red * reach), front = range(41, (i) => { const u = i / 40, f = 0.5 + 0.5 * Math.cos(u * TAU * 2.6 + 0.7 + 0.35 * Math.sin(t * 0.5)); return [x - 27 + 54 * u + 2.4 * Math.sin(u * 14 + t * 0.6), y + 46 * f ** 2.4 * (0.6 + 0.6 * hash(Math.round(u * 2.6), 8)) - 14 + 3 * Math.sin(t * 0.7 + u * 7)]; }); g.poly([[x - 40, LEVEL - 2], [x + 40, LEVEL - 2], ...front.reverse()], { fill: mix(JUICE[4], JUICE[0], k) }); }
      });
      g.rect(x - 26, LEVEL, 52, -LEVEL - 9, { r: 6, fill: g.linear([x - 26, 0], [x + 26, 0], [[0, alpha(look.cream, 0.02)], [0.24, alpha(look.cream, 0.24)], [0.42, alpha(look.cream, 0)], [0.72, alpha(look.edge, 0)], [1, alpha(look.edge, 0.26)]]) });
      glass(g, look, V, { part: "front", glints: [[0.1, 0.33]] });
    }
    tomato(g, look, [X(4) + 3, -20], 29); soap(g, look, [X(10) + 2, 6 - 3]);
    const q = phase(s.squeeze, 0, 1), on = phase(s.squeeze, 0.75, 1), c = [X(2) - 6 + 8 * q - 46 * Math.sin(Math.PI * q), lerp(-22, -280, q)]; if (q < 0.5) g.shadow([X(2), 6], 34, 5, 0.4 * (1 - 2 * q)); lemon(g, look, c, lerp(29, 36, q), lerp(1, 0.36, q), lerp(-8, 14, q));
    if (on > 0) for (let i = 0; i < 2; i++) { const u = (t / 1.7 + i / 2) % 1, y0 = -262, y = u < 0.45 ? y0 + 4 * u : y0 + 1.8 + (LEVEL - y0) * ((u - 0.45) / 0.55) ** 2, r = 3.6 * on * phase(u, 0, 0.42), x = X(2) - 3; g.poly([[x, y - r * 2.1], ...range(13, (j) => polar(r, -0.5 + (j / 12) * (Math.PI + 1), [x, y])), [x, y - r * 2.1]], { fill: mix(LEMON, look.cream, 0.35), stroke: look.edge, width: 0.9 }); }
  },
  small(g, s, look, t, deep, [x0, y0, x1, y1]) {
    const k = 0.1 * S, { hop, pass } = s, dark = mix(mix(JUICE[4], look.night, 0.5), shade(JUICE[0], -0.52), pass * 0.85), warm = phase(pass, 0.8, 1), come = 150 * (1 - phase(pass, 0, 0.5));
    g.flood(g.linear([0, y0], [0, y1], [[0, shade(dark, 0.1)], [0.5, dark], [0.82, mix(dark, look.night, 0.85)], [1, look.night]]), { alpha: deep }).with({ alpha: deep }, () => {
      const a = [(x0 - HOME[0]) / S, (y0 - HOME[1]) / S], b = [(x1 - HOME[0]) / S, (y1 - HOME[1]) / S], inks = [mix(look.hydrogen, look.ground, 0.2), mix(look.oxygen, look.cream, 0.2)];
      const big = (10 * S) / g.px > 26, ox = [], hy = [], ctx = g.ctx, many = (list, r, c) => { for (const [d, q, color] of [[0, 1, shade(c, -0.28)], [-0.08, 0.86, c], [-0.2, 0.55, shade(c, 0.16)]]) { ctx.fillStyle = color; ctx.beginPath(); for (const [x, y] of list) { ctx.moveTo(x + d * r + q * r, y + d * r); ctx.arc(x + d * r, y + d * r, q * r, 0, TAU); } ctx.fill(); } };
      for (let i = Math.floor((a[0] + 260) / 540); i <= (b[0] + 260) / 540; i++) for (let j = Math.floor((a[1] + 110) / 220); j <= (b[1] + 110) / 220; j++) if (i || j) TILE.forEach((p, n) => { // whole molecules while they are large, one sweep of ink for each tone once they are small
        const c = [p[0] - 260 + i * 540 + 2 * wobble(t * 0.8 + n, 5), p[1] - 110 + j * 220 + 2 * wobble(t * 0.8 + n, 6)]; if (c[0] < a[0] - 20 || c[0] > b[0] + 20 || c[1] < a[1] - 20 || c[1] > b[1] + 20) return; const w = hash(n + i * 7 + j * 13, 8) * 360 + 14 * wobble(t * 0.7 + n * 2, 7);
        if (big) return void g.with({ alpha: 0.2 }, () => molecule(g, look, "water", { at: M(c), k, turn: w, quiet: 0.5 })); ox.push(M(c)); hy.push(M(go(c, w - 52.25, OH)), M(go(c, w + 52.25, OH))); });
      if (!big) { ctx.save(); ctx.globalAlpha *= 0.2; many(hy, 7.2 * S, inks[0]); many(ox, 10 * S, inks[1]); ctx.restore(); }
      g.with({ alpha: 0.2 }, () => crowd.forEach((p, i) => molecule(g, look, "water", { at: M(add(p, [2 * wobble(t * 0.8 + i, 5), 2 * wobble(t * 0.8 + i, 6)])), k, turn: hash(i, 8) * 360 + 14 * wobble(t * 0.7 + i * 2, 7), quiet: 0.5 })));
      const flyA = hop > 0.001 && hop < 0.999, flyB = pass > 0.001 && pass < 0.999, h = phase(hop, 0.1, 0.8), j = phase(pass, 0.46, 0.86), arc = (a, b, u, up) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - up * Math.sin(Math.PI * u)];
      molecule(g, look, citric(hop <= 0.001), { at: M([0, 0]), k, quiet: 0.12 });
      // water: its two hydrogens open a little to make room for the third, and one of the old ones moves on
      const w = put(), o = w.add("O", [0, 0]), angle = lerp(52.25, 60, h); w.add("H", go([0, 0], lerp(angle, 75.5, j), OH), 0, o); if (pass <= 0.001) w.add("H", go([0, 0], -angle, OH), 0, o); if (hop >= 0.999) w.add("H", go([0, 0], 180, OH), 0, o);
      molecule(g, look, w, { at: M([0, 0]), k });
      molecule(g, look, dye(pass >= 0.999, mix(shade(JUICE[5], 0.3), shade(JUICE[0], 0.12), warm), look.cream), { at: M([come, -come * 0.12]), k });
      if (flyA) ball(g, look, "H", M(arc(HA, [-OH, 0], h, 9)), k); if (flyB) ball(g, look, "H", M(arc(go([0, 0], -60, OH), LAND, j, 8)), k);
      const mark = (p, n, a) => { if (a > 0.01) sign(g, look, M(p), 3.6 * S, n, { alpha: a }); }; mark(OA, -1, h); mark([0, 0], 1, h * (1 - j));
    });
  },
  lens(g, s, look, c, t) {
    const [x, y] = c, n0 = Math.floor(s.p), wood = shade(look.wood, -0.18), br = look.brass;
    g.with({ at: [x + 13, y + 17], alpha: 0.2 }, () => g.circle([0, 0], R + 11, { fill: look.shadow }).with({ rot: rad(45) }, () => g.rect(R, -11, 170, 22, { r: 11, fill: look.shadow })));
    g.with({ at: c, rot: rad(45) }, () => {
      g.rect(R + 6, -7, 38, 14, { fill: g.linear([0, -7], [0, 7], [[0, shade(br, 0.3)], [0.4, shade(br, 0.5)], [0.6, br], [1, shade(br, -0.45)]]), stroke: look.edge, width: 1.3 });
      g.poly([[R + 40, -9], [R + 60, -11], [R + 110, -9.5], [R + 160, -13], [R + 172, -8], [R + 174, 0], [R + 172, 8], [R + 160, 13], [R + 110, 9.5], [R + 60, 11], [R + 40, 9]], { fill: g.linear([0, -13], [0, 13], [[0, shade(wood, 0.1)], [0.28, shade(wood, 0.34)], [0.55, wood], [1, shade(wood, -0.45)]]), stroke: look.edge, width: 1.4 }); g.rect(R + 38, -10, 7, 20, { fill: shade(br, 0.18), stroke: look.edge, width: 1.1 });
    });
    const disc = range(97, (i) => polar(R, (i / 96) * TAU, c));
    g.with({ clip: disc }, () => {
      g.circle(c, R, { fill: mix(look.ground, look.cream, 0.4) });
      for (const n of [n0, n0 + 1]) { const m = [x + (n - s.p) * W, y]; if (n < 2 || n > 12 || Math.abs(m[0] - x) > R + W / 2 + 4) continue; const col = JUICE[n - 2], h = W / 2 - 8;
        g.rect(m[0] - h, y - R - 4, 2 * h, 2 * R + 8, { fill: g.radial([m[0] - 20, y - 30], R * 1.5, [[0, shade(col, 0.12)], [0.6, col], [1, shade(col, -0.22)]]) });
        for (const q of [-1, 1]) g.line([[m[0] + q * h, y - R - 6], [m[0] + q * h, y + R + 6]], { stroke: look.edge, thick: 6.6 }).line([[m[0] + q * h, y - R - 6], [m[0] + q * h, y + R + 6]], { stroke: mix(look.glass, look.water, 0.16), thick: 4.6 }).line([[m[0] + q * h - 0.8, y - R - 6], [m[0] + q * h - 0.8, y + R + 6]], { stroke: look.cream, thick: 1.4 });
        inside(n).forEach((count, e) => { if (!count) return; const el = e ? "O" : "H", L = Math.round(Math.log10(count)), r = DOT[L];
          if (L < 3) FEW[L].forEach((p, i) => { const f = 5 - L * 1.4, d = [(e && !L ? [34, 26] : p)[0] + f * wobble(t * 0.5 + i * 3, 11 + e), (e && !L ? [34, 26] : p)[1] + f * wobble(t * 0.5 + i * 3, 13 + e)], q = add(m, d); ball(g, look, el, q, r / (e ? 100 : 72)); if (L < 2) sign(g, look, q, r * 0.45, e ? -1 : 1, { color: e ? look.cream : look.oxygen }); });
          else { const sw = swarm(look, el, L); if (!sw) return void g.circle(m, R, { fill: e ? look.oxygen : look.hydrogen, alpha: 0.3 }); const a = 0.03 * wobble(t * 0.3, 15); g.with({ at: [m[0] + 1.6 * wobble(t * 0.5, 16), m[1] + 1.6 * wobble(t * 0.5, 17)], rot: a }, () => g.ctx.drawImage(sw.c, -sw.w / 2, -sw.w / 2, sw.w, sw.w)); } }); }
      g.circle(c, R, { fill: g.radial(c, R, [[0, alpha(look.edge, 0)], [0.8, alpha(look.edge, 0)], [1, alpha(look.edge, 0.4)]]) }).arc(c, R - 11, rad(192), rad(252), { stroke: look.cream, thick: 5, alpha: 0.62, cap: "round" }).arc(c, R - 11, rad(260), rad(267), { stroke: look.cream, thick: 5, alpha: 0.62, cap: "round" });
    });
    // the brass ring: a bright edge beside a dark band, and a knurled rim
    g.circle(c, R + 5, { stroke: look.edge, thick: 13 }).circle(c, R + 5, { stroke: g.linear([x - R, y - R], [x + R, y + R], [[0, shade(br, 0.52)], [0.3, shade(br, 0.16)], [0.55, shade(br, -0.32)], [0.8, br], [1, shade(br, 0.3)]]), thick: 10.4 }).circle(c, R + 2.2, { stroke: shade(br, -0.5), thick: 1.6, alpha: 0.8 }).arc(c, R + 7, rad(170), rad(285), { stroke: look.cream, thick: 1.7, alpha: 0.85, cap: "round" });
  },
  notes: {
    answer: "The pH number says how acid water is. It follows the spare hydrogens in it, in steps of ten. A spare hydrogen, also called a hydrogen ion, has lost its electron and rides on a water molecule. Pure water at room temperature has a pH of 7. Each step down means about ten times as many. Lemon juice, at 2, has about 100,000 times as many as pure water.",
    meet: [["Your stomach", "Its juice has a pH of about 1.5 to 2, as acid as lemon juice or up to three times more. The stomach grows itself a fresh lining every few days."], ["Hydrangeas", "Many blue ones turn pink when the soil is less acid, because the plant then takes up less aluminum."], ["Swimming pools", "The water is kept between 7 and 7.8. Above that the chlorine works badly, and below it the pipes start to corrode."], ["The sea", "Its pH has gone from about 8.2 to 8.1 since the 1700s. That small step means about a quarter more spare hydrogens."]],
    number: ["10×", "About how many times more spare hydrogens there are for each step down in pH. Two steps make 100 times, three make 1,000. This fits best when little is dissolved in the water."],
    wrong: ["A drink with pH 3 is a little more acid than one with pH 4.", "It has about ten times as many spare hydrogens. The scale counts steps of ten, so small differences in the number are large ones in the glass."],
    about: { name: "pH", wiki: "https://en.wikipedia.org/wiki/PH" }, see: ["chemistry/hydrogen-bond", "chemistry/solubility", "chemistry/osmosis"],
  },
};
/** Where the lens is. On a phone the row slides under it, so that every glass can be reached. */
function lensX(s, tall) { return lerp(X(s.p), (s.p - 7) * 12 - 34, tall ? s.slide : 0); }
