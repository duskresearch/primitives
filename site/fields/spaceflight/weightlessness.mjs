// A room, a woman, an apple. Held up by a tower they press on each other. Let go of the tower and all three fall side by side, so nothing presses on anything.
import { P, TAU, add, clamp, hash, lerp, perp, phase, range, smooth, spread, sub, through, turn as spinAt, unit } from "../../engine/math.mjs";
import { clock, earth, mix, puff, shade, stars, trail } from "./parts.mjs";

// ---- The world. The tower is 1200 units for the 400 kilometers up to the station, and the Earth has the radius that goes with it.
const TOWER = 1200, R = (TOWER * 6371) / 400, FOOT = 99, SEA = FOOT + TOWER, MID = [0, SEA + R], UP = R + SEA, FALL = 560;
const deg = Math.PI / 180, TURN = 32; // the last screen shows the station falling around this much of the Earth, in degrees

// ---- The training flight, one small step at a time. For 22 seconds the plane follows the path of a thrown ball. Before and after, it has to pull up hard.
const G = 9.81, VX = 100, M = 0.112; // meters a second forward, units to a meter
const HALF = (() => { const out = [{ y: 0, v: 0, n: 0 }], dt = 0.05; let y = 0, v = 0; for (let i = 1; i <= 600; i++) { const t = i * dt, n = lerp(0, 1 + 0.8 * clamp(v / 7), smooth(clamp((t - 10.4) / 1.2))); v += (1 - n) * G * dt; y += v * dt; out.push({ y, v, n }); } return out; })();
const LOW = HALF.at(-1).y, big = (tall) => (tall ? 1 : 1.22); // the plane is drawn larger where there is room
const flight = (t, tall) => { const f = clamp(Math.abs(t), 0, 29.95) / 0.05, i = Math.floor(f), a = HALF[i], b = HALF[i + 1], k = f - i, w = tall ? 0.6 : 1, v = lerp(a.v, b.v, k) * Math.sign(t); return { p: [t * VX * M * w, SEA - 330 + (lerp(a.y, b.y, k) - LOW * 0.5) * M], rot: Math.atan2(v, VX * w), n: lerp(a.n, b.n, k) }; };

// ---- A person, 100 units tall, built from tapered limbs. Joints are measured from the hips. She faces right.
const POSE = {
  stand: { eN: [7, -14], hN: [21, -9], eF: [-6, -14], hF: [-3, 1], kN: [4, 23], aN: [2, 44], tN: [12, 46.5], kF: [-2, 23], aF: [-7, 44], tF: [3, 46.5] },
  float: { eN: [12, -16], hN: [25, -27], eF: [13, -21], hF: [27, -36], kN: [16, 16], aN: [5, 35], tN: [11, 44], kF: [9, 21], aF: [-7, 37], tF: [-3, 47] }, // how a body rests with no weight: knees and elbows bent, arms up in front
  fly: { eN: [17, -31], hN: [31, -41], eF: [11, -16], hF: [26, -11], kN: [12, 19], aN: [-2, 37], tN: [0, 47], kF: [3, 23], aF: [-14, 38], tF: [-16, 48] },
  sit: { eN: [-9, -14], hN: [-16, 3], eF: [10, -17], hF: [22, -12], kN: [17, -13], aN: [28, 6], tN: [38, 3], kF: [21, -8], aF: [35, 7], tF: [45, 4] },
};
const blendPose = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, P(a[k], b[k], t)]));
const cap = (a, b, ra, rb) => { const d = sub(b, a), D = Math.max(0.01, Math.hypot(...d)), th = Math.atan2(d[1], d[0]), f = Math.acos(clamp((ra - rb) / D, -1, 1)), arc = (c, r, u, v) => range(18, (i) => { const q = lerp(u, v, i / 17); return [c[0] + r * Math.cos(q), c[1] + r * Math.sin(q)]; }); return [...arc(a, ra, th + f, th + TAU - f), ...arc(b, rb, th - f, th + f)]; };
function woman(g, look, { at = [0, 0], s = 1, pose = POSE.float, turn = 0, down = 0, ghost = 0, t = 0 }) {
  const a = (turn * Math.PI) / 180, J = (p) => add(at, spinAt([p[0] * s, p[1] * s], a)), fine = s / g.px;
  const skin = shade(mix(look.foil, look.hull, 0.3), -0.12), shirt = mix(look.sea, look.air, 0.2), khaki = mix(look.steel, look.char, 0.45), sock = look.hull, hair = mix(look.edge, look.foil, 0.27);
  const limb = (p, q, ra, rb, c) => { const A = J(p), B = J(q), m = P(A, B, 0.5), r = Math.max(ra, rb) * s; let n = unit(perp(sub(B, A))); if (n[0] * -0.6 + n[1] * -0.8 < 0) n = [-n[0], -n[1]]; return { pts: cap(A, B, ra * s, rb * s), fill: g.linear(add(m, n, r), add(m, n, -r), [[0, shade(c, 0.2)], [0.42, c], [1, shade(c, -0.32)]]) }; };
  const paint = (list) => { if (ghost) return list.forEach((l) => g.poly(l.pts, { fill: ghost })); list.forEach((l) => g.poly(l.pts, { stroke: look.edge, width: fine > 2.4 ? 2.6 : 1.4, join: "round" })); list.forEach((l) => g.poly(l.pts, { fill: l.fill })); };
  const leg = (k, an, to, dim) => paint([limb(an, to, 3.7, 2.6, shade(sock, dim)), limb([0, 0], k, 7.6, 5.4, shade(khaki, dim)), limb(k, P(k, an, 0.9), 5.4, 3.9, shade(khaki, dim))]);
  const arm = (e, h, dim) => { const S = [1, -28], d = unit(sub(h, e)), n = [-d[1], d[0]], tip = (k, len, r) => limb(add(h, add([0, 0], d, 1.5)), add(add(h, d, len), n, k), r, r * 0.8, shade(skin, dim));
    paint([limb(e, h, 3.3, 2.4, shade(skin, dim)), ...(fine > 1.2 ? [tip(2.9, 6.2, 1.05), tip(1, 7.4, 1.1), tip(-0.9, 7.2, 1.05), limb(add(h, d, -0.5), add(add(h, d, 3.6), n, -4.4), 1.3, 1, shade(skin, dim))] : []), limb(h, add(h, d, 2.6), 2.7, 2.8, shade(skin, dim)), limb(S, P(S, e, 0.72), 5, 4.5, shade(shirt, dim)), limb(P(S, e, 0.75), e, 3.7, 3.3, shade(skin, dim))]); };
  arm(pose.eF, pose.hF, -0.22); leg(pose.kF, pose.aF, pose.tF, -0.2);
  // hair: every strand points away from her head when nothing pulls it down
  const C = [3.4, -44], hc = J(C), strands = range(30, (i) => { const u = lerp(-222, -44, i / 29), own = a + (u * Math.PI) / 180, root = add(hc, [Math.cos(own), Math.sin(own)], 7 * s); let dn = Math.PI / 2 + 0.12 * spread(i, 4) + a * 0.15; while (dn - own > Math.PI) dn -= TAU; while (dn - own < -Math.PI) dn += TAU; const front = i > 16 ? 0.25 : 1, len = (9 + 7 * hash(i, 3)) * s * lerp(1, front, down), dir = lerp(own + 0.18 * Math.sin(t * 0.7 + i), dn, down), bend = 0.75 * spread(i, 9) * (1 - down); const mid = range(8, (j) => { const q = j / 7; return add(root, [Math.cos(dir + bend * q), Math.sin(dir + bend * q)], len * q); }), side = [-Math.sin(dir + bend * 0.5), Math.cos(dir + bend * 0.5)]; return [...mid.map((p, j) => add(p, side, 2.1 * s * (1 - (j / 7) ** 1.6) + 0.15 * s)), ...mid.map((p, j) => add(p, side, -2.1 * s * (1 - (j / 7) ** 1.6) - 0.15 * s)).reverse()]; });
  if (ghost) strands.forEach((q) => g.poly(q, { fill: ghost })); else { strands.forEach((q) => g.poly(q, { stroke: look.edge, width: fine > 2.4 ? 2.6 : 1.2, join: "round" })); strands.forEach((q, i) => g.poly(q, { fill: shade(hair, 0.1 * hash(i, 13)) })); if (fine > 2) strands.forEach((q, i) => i % 2 && g.line(q.slice(1, 6), { stroke: shade(hair, 0.34), width: 0.8, alpha: 0.7 })); }
  paint([limb([1, -30], [2.6, -39], 3.6, 3.3, shade(skin, -0.12))]);
  paint([limb([0.5, -26.5], [0, -3], 8.8, 7.4, shirt)]); if (!ghost && fine > 1.6) g.line([J([-7.2, -4.5]), J([7.2, -4.5])], { stroke: look.edge, thick: 1.6 * s, alpha: 0.8 }).circle(J([5, -26]), 1.7 * s, { fill: look.flame, stroke: look.edge, width: 0.8 });
  const face = through([[0.4, -9], [5, -7.8], [7.6, -4.2], [7.7, -1.7], [9.9, 1.7], [8, 2.7], [8.3, 4.6], [7.4, 6], [6.9, 8.2], [3, 8.7], [-2.4, 5.6], [-7.6, 2], [-8.7, -3.6], [-5.4, -7.9]], 6, true).map((p) => J([p[0] * 0.92 + C[0], p[1] * 0.92 + C[1]]));
  paint([{ pts: face, fill: g.linear(add(hc, [-6 * s, -8 * s]), add(hc, [6 * s, 8 * s]), [[0, shade(skin, 0.18)], [0.5, skin], [1, shade(skin, -0.25)]]) }]);
  { const scalp = through([[5.8, -7.6], [3.4, -4.6], [0.6, -3.4], [-0.6, 0.2], [-3, 3.4], [-7.9, 3], [-9.6, -3.4], [-6, -9.2], [0.4, -10.6]], 6, true).map((p) => J([p[0] * 0.92 + C[0], p[1] * 0.92 + C[1]])); g.poly(scalp, { fill: ghost || hair }); if (fine > 2 && !ghost) { g.ellipse(J([C[0] - 0.4, C[1] + 1.2]), 1.5 * s, 2.1 * s, { fill: skin, stroke: look.edge, width: 0.8 }, a); g.ellipse(J([C[0] + 5.2, C[1] - 1]), 0.62 * s, 0.95 * s, { fill: look.edge }, a).line([J([C[0] + 4, C[1] - 3.4]), J([C[0] + 6.6, C[1] - 3.2])], { stroke: hair, thick: 0.6 * s, cap: "round" }).line([J([C[0] + 5.5, C[1] + 4.6]), J([C[0] + 7.1, C[1] + 4.1])], { stroke: shade(skin, -0.5), thick: 0.5 * s, cap: "round" }); } }
  leg(pose.kN, pose.aN, pose.tN, 0); arm(pose.eN, pose.hN, 0);
}
/** A path that glows softly at its edges. */
function shine(g, look, pts, o) { for (const w of [20, 15, 11, 7.5]) g.line(pts, { stroke: look.flame, width: w, alpha: 0.05, blend: "screen", cap: "butt", join: "round" }); trail(g, look, pts, { ...o, glow: 0 }); }
function apple(g, look, p, r, rot = 0) {
  g.with({ at: p, rot }, () => { const body = through(range(24, (i) => { const u = (i / 24) * TAU, k = 1 - 0.13 * Math.exp(-(((u - Math.PI * 1.5) / 0.32) ** 2)) - 0.05 * Math.exp(-(((u - Math.PI * 0.5) / 0.3) ** 2)); return [r * 1.04 * k * Math.cos(u), r * k * Math.sin(u)]; }), 2, true);
    g.poly(body, { fill: g.radial([0, 0], r * 1.15, [[0, shade(look.flame, 0.22)], [0.5, look.flame], [1, shade(look.flame, -0.42)]], [-r * 0.4, -r * 0.45]), stroke: look.edge, width: 1.3 }).line([[0, -r * 0.8], [r * 0.12, -r * 1.2], [r * 0.34, -r * 1.42]], { stroke: mix(look.foil, look.edge, 0.6), thick: r * 0.17, cap: "round" }).ellipse([-r * 0.42, -r * 0.4], r * 0.13, r * 0.26, { fill: look.hull, alpha: 0.75 }, 0.6); });
}
const pencil = (g, look, p, rot, k = 1) => g.with({ at: p, rot, scale: k }, () => g.rect(-13, -1.6, 21, 3.2, { fill: g.linear([0, -1.6], [0, 1.6], [[0, shade(look.foil, 0.3)], [1, shade(look.foil, -0.25)]]), stroke: look.edge, width: 1 }).poly([[8, -1.6], [14, 0], [8, 1.6]], { fill: look.hull, stroke: look.edge, width: 1 }).poly([[12, -0.55], [14, 0], [12, 0.55]], { fill: look.edge }).rect(-16, -1.6, 3, 3.2, { fill: look.flame, stroke: look.edge, width: 1 }));
/** A ball of water with no weight, a puddle with it. */
function water(g, look, p, r, flat, t) {
  const pts = range(40, (i) => { const u = (i / 40) * TAU, w = 1 + (1 - flat) * (0.05 * Math.sin(2 * u + t * 1.3) + 0.035 * Math.sin(3 * u - t * 1.9)); return [p[0] + r * lerp(1, 2.1, flat) * w * Math.cos(u), p[1] + r * lerp(1, 0.22, flat) * w * Math.sin(u)]; });
  g.poly(pts, { fill: g.radial(p, r * 1.1, [[0, look.air], [0.62, mix(look.air, look.sea, 0.35)], [1, mix(look.sea, look.air, 0.15)]], add(p, [r * 0.35, r * 0.4])), alpha: 0.86 }).poly(pts, { stroke: look.edge, width: 1.1 });
  g.ellipse(add(p, [-r * 0.4, -r * lerp(0.42, 0.06, flat)]), r * 0.24, r * lerp(0.15, 0.03, flat), { fill: look.hull, alpha: 0.95 }, -0.7 * (1 - flat));
}

// ---- The room, cut open: 300 wide and 172 high inside, its walls in layers.
const place = (lift, t) => { const d = (i, a) => lift * a * Math.sin(t * (0.23 + 0.07 * i) + i * 2.1); return { apple: { p: add(P([50, 72], [44, 6], lift), [d(1, 1.2), d(2, 1.2)]), rot: 0.3 * lift + d(5, 0.12) }, pencil: { p: add(P([-86, 76], [-86, -38], lift), [d(3, 3), d(4, 3)]), rot: lerp(0.03, -0.6, lift) + d(6, 0.2) }, water: { p: add(P([92, 77], [72, 41], lift), [d(7, 2.5), d(8, 2)]) } }; };
function room(g, look, { lift, turn, pose, hip, t, day = 1 }) {
  const lit = mix(look.hull, look.fire, 0.18), wall = mix(look.hull, look.steel, 0.28), fine = 1 / g.px, seam = { stroke: look.edge, width: 0.9, alpha: 0.55 }, B = [-120, -62, 120, 58], F = [-150, -86, 150, 86];
  g.rect(-163, -99, 326, 198, { r: 36, fill: g.linear([-100, -99], [120, 99], [[0, shade(look.hull, 0.12)], [0.55, look.hull], [1, shade(look.hull, -0.35)]]), stroke: look.edge, width: 1.5 }).rect(-158.5, -94.5, 317, 189, { r: 31.5, fill: look.foil, stroke: look.edge, width: 0.8 }).rect(-154, -90, 308, 180, { r: 27, fill: look.char, stroke: look.edge, width: 0.8 });
  if (fine > 0.9) range(74, (i) => { const u = i / 74, x = lerp(-128, 128, (u * 2) % 1), y = u < 0.5 ? -92.3 : 92.3; g.line([[x - 1.6, y - 1.9], [x + 1.4, y + 1.9]], { stroke: shade(look.foil, -0.5), width: 0.8, alpha: 0.7 }); });
  g.with({ clip: roundRect(-150, -86, 300, 172, 23) }, () => {
    g.poly([[F[0], F[1]], [F[2], F[1]], [B[2], B[1]], [B[0], B[1]]], { fill: g.linear([0, F[1]], [0, B[1]], [[0, shade(wall, -0.2)], [1, shade(wall, 0.02)]]) }).poly([[F[0], F[3]], [F[2], F[3]], [B[2], B[3]], [B[0], B[3]]], { fill: g.linear([-60, B[3]], [60, F[3]], [[0, mix(look.steel, look.hull, 0.2)], [1, mix(look.steel, look.char, 0.35)]]) });
    g.poly([[F[0], F[1]], [B[0], B[1]], [B[0], B[3]], [F[0], F[3]]], { fill: g.linear([F[0], 0], [B[0], 0], [[0, shade(wall, -0.42)], [1, shade(wall, -0.2)]]) }).poly([[F[2], F[1]], [B[2], B[1]], [B[2], B[3]], [F[2], F[3]]], { fill: g.linear([F[2], 0], [B[2], 0], [[0, shade(wall, -0.3)], [1, shade(wall, -0.1)]]) });
    g.rect(B[0], B[1], 240, 120, { fill: g.linear([-90, B[1]], [70, B[3]], [[0, lit], [0.5, mix(lit, wall, 0.7)], [1, shade(wall, -0.26)]]) });
    g.line([[[B[0], B[1]], [B[2], B[1]], [B[2], B[3]], [B[0], B[3]], [B[0], B[1]]], ...[[0, 1], [2, 1], [2, 3], [0, 3]].map(([i, j]) => [[F[i], F[j]], [B[i], B[j]]])], { ...seam, width: 1.2, alpha: 0.8 });
    if (fine > 0.5) {
      // lamps in the ceiling, panels in the floor, racks of drawers on the wall
      for (const x of [-78, 0, 78]) { const q = [[x - 24, B[1] - 5], [x + 24, B[1] - 5], [x + 28, B[1] - 15], [x - 28, B[1] - 15]]; g.poly(q, { fill: mix(look.fire, look.hull, 0.45), stroke: look.edge, width: 1 }); }
      g.line([-60, 0, 60].map((x) => [[x, B[3]], [x * 1.25, F[3]]]), seam).line([-60, 0, 60].map((x) => [[x, B[1]], [x, B[3]]]), { ...seam, width: 1.2 });
      const box = (x, y, w, h, c) => { g.rect(x, y, w, h, { r: 2, fill: g.linear([x, y], [x + w, y + h], [[0, shade(c, 0.1)], [1, shade(c, -0.12)]]), stroke: look.edge, width: 0.9 }); if (fine > 1.5) g.rect(x + w / 2 - 6, y + h - 4.4, 12, 1.8, { r: 0.9, fill: mix(look.steel, look.char, 0.4) }).line([[x + 1.4, y + 1.2], [x + w - 1.4, y + 1.2]], { stroke: look.hull, width: 1, alpha: 0.7 }); };
      for (const [x, y, w, h, c] of [[-115, -57, 50, 22, wall], [-115, -32, 50, 22, wall], [-115, -7, 23.5, 30, look.steel], [-88.5, -7, 23.5, 30, wall], [-115, 26, 50, 27, wall], [-55, -57, 50, 34, wall], [-55, -20, 23.5, 22, wall], [-28.5, -20, 23.5, 22, look.foil], [-55, 5, 50, 22, wall], [-55, 30, 50, 23, look.steel], [5, -57, 50, 22, wall], [5, -32, 50, 40, wall], [5, 11, 23.5, 42, wall], [31.5, 11, 23.5, 42, wall]]) box(x, y, w, h, c);
      // a screen that shows the ground track of the station
      g.rect(-52, -54, 44, 24, { r: 1.5, fill: look.char, stroke: look.edge, width: 1 }).line(range(30, (i) => [-51 + (i / 29) * 42, -42 + 7 * Math.sin((i / 29) * 9)]), { stroke: look.flame, width: 1.3 }).line([[-51, -42], [-9, -42]], { stroke: look.air, width: 0.7, alpha: 0.5 });
      // the big window
      const c = [90, -6], r = 25; g.circle(c, r + 5, { fill: g.linear([c[0] - 20, c[1] - 25], [c[0] + 20, c[1] + 25], [[0, shade(look.steel, 0.35)], [1, shade(look.steel, -0.3)]]), stroke: look.edge, width: 1.3 }).circle(c, r, { fill: look.ground, stroke: look.edge, width: 1.2 });
      g.with({ clip: range(48, (i) => [c[0] + r * Math.cos((i / 48) * TAU), c[1] + r * Math.sin((i / 48) * TAU)]) }, () => { range(9, (i) => g.circle([c[0] - 22 + 44 * hash(i, 71), c[1] - 24 + 20 * hash(i, 72)], 0.9 * g.px, { fill: look.hull, alpha: 0.8 })); const e = [c[0] + 16, c[1] + 60]; g.circle(e, 63.4, { fill: look.air, alpha: 0.3 }).circle(e, 61.4, { fill: look.air }).circle(e, 60.4, { fill: g.linear([e[0] - 40, e[1] - 60], [e[0], e[1] - 20], [[0, mix(look.sea, look.air, 0.25)], [1, look.sea]]) }); const dr = t * 0.25; g.with({ clip: range(60, (i) => [e[0] + 60.4 * Math.cos((i / 60) * TAU), e[1] + 60.4 * Math.sin((i / 60) * TAU)]) }, () => range(9, (i) => { const x = c[0] - 40 + ((i * 11 + dr) % 90), y = c[1] + 8 + 18 * hash(i, 74); g.line(through([[x, y], [x + 5, y - 1.6], [x + 10, y + 0.4], [x + 15, y - 1]], 5), { stroke: look.hull, thick: 1.1 + 1.2 * hash(i, 75), cap: "round", alpha: 0.9 }); })); });
      if (fine > 1.2) range(12, (i) => g.circle([c[0] + 27.5 * Math.cos((i / 12) * TAU + 0.2), c[1] + 27.5 * Math.sin((i / 12) * TAU + 0.2)], 0.9, { fill: look.char }));
      box(65, 30, 50, 23, wall);
      // blue rails to hold on to, and loops in the floor for feet
      for (const [a, b] of [[[-108, -8.5], [-72, -8.5]], [[-48, 28.6], [-12, 28.6]]]) g.line([a, b], { stroke: look.edge, thick: 3.6, cap: "round" }).line([a, b], { stroke: look.sea, thick: 2.6, cap: "round" }).line([add(a, [0, -0.6]), add(b, [0, -0.6])], { stroke: look.air, thick: 0.6, cap: "round" });
      for (const x of [-40, 6]) g.line(through([[x, 72], [x + 2, 67.5], [x + 14, 67.5], [x + 16, 72]], 6), { stroke: look.edge, thick: 3 }).line(through([[x, 72], [x + 2, 67.5], [x + 14, 67.5], [x + 16, 72]], 6), { stroke: look.sea, thick: 2 });
    }
    const q = place(lift, t), sh = (1 - 0.75 * lift), feet = 77;
    g.shadow([hip[0] + 4, feet], 24, 5, 0.6 * sh).shadow([q.apple.p[0], feet], 8, 2.2, 0.7 * sh);
    pencil(g, look, q.pencil.p, q.pencil.rot, 1); water(g, look, q.water.p, 9, 1 - smooth(clamp(lift * 1.4)), t);
    woman(g, look, { at: hip, pose, turn, down: 1 - smooth(clamp(lift * 1.3)), t }); apple(g, look, q.apple.p, 5.2, q.apple.rot);
    g.poly([[-150, -86], [150, -86], [150, -60], [-150, -60]], { fill: g.linear([0, -86], [0, -60], [[0, look.fire], [1, mix(look.fire, look.hull, 0.5)]]), alpha: 0.1 });
  });
  g.rect(-150, -86, 300, 172, { r: 23, stroke: look.edge, width: 1.3 });
}
const roundRect = (x, y, w, h, r) => [[x + w - r, y + r, -1], [x + w - r, y + h - r, 0], [x + r, y + h - r, 1], [x + r, y + r, 2]].flatMap(([cx, cy, k]) => range(9, (i) => { const a = ((k + i / 8) * Math.PI) / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }));

// ---- The training plane, 210 long, drawn far too big for its path.
function plane(g, look, { lift, sit, t }) {
  const body = through([[107, 6], [100, -8], [86, -20], [66, -30], [20, -33], [-50, -33], [-88, -30], [-112, -25], [-114, -20], [-96, -4], [-66, 20], [-36, 31], [40, 32], [84, 26], [102, 16]], 8, true), E = { stroke: look.edge, width: 1.4 };
  g.poly([[-84, -28], [-103, -74], [-119, -74], [-113, -24]], { fill: g.linear([-120, -60], [-84, -40], [[0, shade(look.flame, 0.1)], [1, shade(look.flame, -0.2)]]), ...E }).poly([[14, -20], [34, -20], [-6, -58], [-17, -58]], { fill: shade(look.hull, -0.42), ...E });
  g.poly(body, { fill: g.linear([-10, -34], [6, 34], [[0, shade(look.hull, 0.15)], [0.45, look.hull], [1, shade(look.hull, -0.42)]]), ...E });
  g.with({ clip: body }, () => g.poly([[-120, -17], [-62, -4], [-62, 2], [-120, -9]], { fill: look.flame }).poly([[62, -4], [110, -2], [110, 5], [62, 2]], { fill: look.flame }));
  g.poly([[87, -18.6], [96, -11], [84, -9.6], [77, -19.6]], { fill: g.linear([78, -20], [94, -8], [[0, look.air], [1, look.char]]), stroke: look.edge, width: 1.1 });
  const w = mix(look.hull, look.fire, 0.12), cut = roundRect(-62, -28.5, 124, 56, 9);
  g.poly(cut, { fill: g.linear([-40, -28], [40, 28], [[0, w], [1, shade(w, -0.3)]]), stroke: look.edge, width: 1.6 });
  g.with({ clip: cut }, () => {
    if (1 / g.px > 0.7) g.line([...range(11, (i) => [[-62 + i * 12.4, -20], [-62 + i * 12.4, 20]]), [[-62, -7], [62, -7]], [[-62, 7], [62, 7]]], { stroke: look.edge, width: 0.8, alpha: 0.28 }); // padded walls
    g.rect(-62, -28.5, 124, 8, { fill: shade(w, 0.12), stroke: look.edge, width: 0.8 }).rect(-62, 21, 124, 8, { fill: mix(look.sea, look.steel, 0.35), stroke: look.edge, width: 0.9 }); for (const x of [-40, 0, 40]) g.rect(x - 11, -26, 22, 3, { r: 1.5, fill: look.fire, stroke: look.edge, width: 0.7 });
    const pose = blendPose(blendPose(POSE.stand, POSE.sit, sit), POSE.float, lift), hip = P(P([-14, 0.4], [-16, 17.5], sit), [-10, -1], lift), d = (i) => lift * 0.8 * Math.sin(t * (0.5 + i * 0.13) + i * 2);
    g.shadow([hip[0] + 3, 22.4], 13, 2.2, 0.55 * (1 - lift)); woman(g, look, { at: add(hip, [d(1), d(2)]), s: 0.43, pose, turn: -24 * lift, down: 1 - lift, t });
    apple(g, look, add(P([22, 18.4], [23, -9], lift), [d(3), d(4)]), 3.2, 0.4 * lift); pencil(g, look, add(P([44, 20.4], [42, 8], lift), [d(5), d(6)]), lerp(0, 0.7, lift), 0.6);
  });
  g.poly(cut, { stroke: look.edge, width: 1.6 });
  g.poly([[2, 28], [44, 28], [-2, 62], [-24, 62]], { fill: g.linear([-10, 28], [10, 62], [[0, shade(look.hull, -0.05)], [1, shade(look.hull, -0.3)]]), ...E }).poly(cap([14, 47], [32, 47], 6.4, 7), { fill: g.linear([20, 40], [20, 54], [[0, shade(look.steel, 0.35)], [1, shade(look.steel, -0.4)]]), ...E }).ellipse([34.5, 47], 3, 6.4, { fill: look.char, stroke: look.edge, width: 1.1 });
}

export default {
  live: true, still: 2,
  ask: "On the space station, people and apples float. Where did gravity go?",
  opening: { lift: 1, fly: 1, turn: 62, hx: -30, hy: 2, size: 1, tower: 0, fall: 0, vel: 0, orb: 0, plane: 0, t: -52, far: 0 },
  frame: [-170, -106, 340, 212], tall: [-105, -106, 240, 212],
  title: { set: {}, frame: [-166, -102, 332, 204], tall: [-92, -108, 200, 214], room: [0.29, -0.13, 1.12, 0.7], tallRoom: [0, 0.02, 1, 0.74] },
  beats: [
    { say: "An astronaut lets go of an apple. It hangs in the air where she left it.", set: {}, frame: [-14, -38, 118, 70], tall: [-10, -40, 74, 86], at: "bl", on: "hull" },
    { say: "Gravity has not run out. The station is only 400 kilometers (250 miles) up. Next to the real size of the Earth, that is a tower this tall.", set: { tower: 1, size: 3.2, far: 1, lift: 0, fly: 0, turn: 0, hx: 0, hy: 28 }, frame: [-10500, -6450, 21000, 12600], tall: [-5200, -4500, 10400, 12600], at: "tl", room: [0, 0.1, 1, 1] },
    { say: "Stand up there and you would still weigh nine tenths of what you weigh now. She stands on the floor, and the apple drops.", set: { tower: 1, lift: 0, fly: 0, turn: 0, hx: 0, hy: 28 }, frame: [-180, -120, 360, 330], tall: [-120, -112, 240, 330], at: "l" },
    { say: "Take the tower away, and everything falls together.", size: "l", set: { tower: 0, fall: FALL, lift: 0.16, fly: 0, turn: 3, hx: 0, hy: 26, vel: 1 }, frame: [-200, -84, 400, 752], tall: [-172, -56, 344, 726], at: "r" },
    { say: "The floor drops away as fast as her feet do, so it cannot push up on them. Weight is that push. Without it, she floats.", set: { tower: 0, fall: FALL, lift: 1, fly: 0, turn: -10, hx: -12, hy: -4, vel: 1 }, frame: [-164, FALL - 90, 236, 180], tall: [-72, FALL - 84, 150, 186], at: "l" },
    { say: "Gravity is still pulling. But the station also moves sideways, at almost 8 kilometers (5 miles) a second, so it falls around the Earth and keeps missing it. Everyone inside falls beside it.", set: { tower: 0, size: 9, orb: TURN, lift: 1, fly: 1, far: 1 }, frame: [-10900, -6050, 21000, 12600], tall: [-7900, -4400, 14200, 15000], at: "tr", room: [0, 0, 1, 1] },
  ],
  play: { say: "This plane trains astronauts by flying over a hump like a thrown ball. Drag it, and find where she weighs nearly double.", at: "tl", set: { tower: 0, orb: TURN, size: 9, plane: 1, t: 2 }, frame: [-380, SEA - 590, 760, 520], tall: [-265, SEA - 580, 530, 720] },
  handles: [{ key: "t", min: -25, max: 25, label: "Seconds before or after the top of the hump", from: 7, at: (s, env) => { const f = flight(s.t, env.tall); return add(f.p, spinAt([-88 * big(env.tall), -12 * big(env.tall)], f.rot)); }, drag: (p, s, env) => { const w = VX * M * (env.tall ? 0.6 : 1), off = spinAt([-88 * big(env.tall), -12 * big(env.tall)], flight(s.t, env.tall).rot)[0]; return clamp((p[0] - off) / w, -25, 25); }, value: (s, env) => { const n = flight(s.t, env?.tall).n; return n < 0.05 ? "No weight. She floats, and so does the apple" : `She weighs ${n.toFixed(1)} times as much as usual, and stands or sits on the floor`; } }],
  draw(g, s, env) {
    const { look, view, t } = env, px = g.px, wide = view[2] - view[0], sky = s.plane;
    stars(g, look, { t, n: 190, alpha: 1 - 0.8 * smooth(sky) });
    const along = 50 * sky, top = clock(along, UP, MID), size = s.size, at = [top[0], top[1] + s.fall + (FOOT - FOOT * size) * (1 - phase(s.orb, 0, TURN))], rot = along * deg;
    if (view[3] > SEA - 900) earth(g, look, { c: MID, r: R });
    // ---- the tower, as tall as the station is high
    if (s.tower > 0.002) { const y0 = Math.max(FOOT + (1 - s.tower) * (TOWER + 200), view[1] - 90), w = 34 * size ** 0.75, base = SEA + 30, half = (y) => w * (1 + 0.9 * clamp((y - FOOT) / TOWER) ** 2), y1 = Math.min(base, view[3] + 90), step = 62;
      if (y1 > y0) { const L = [], a = FOOT + (1 - s.tower) * (TOWER + 200); if (w / px > 8) for (let k = Math.floor((y0 - a) / step); a + k * step < y1; k++) if (k >= 0) { const p = a + k * step, q = p + step; L.push([[-half(p), p], [half(q), q]], [[half(p), p], [-half(q), q]], [[-half(q), q], [half(q), q]]); }
        const rails = [-1, 1].map((k) => [[k * half(y0), Math.max(y0, a)], [k * half((y0 + y1) / 2), (y0 + y1) / 2], [k * half(y1), y1]]); if (w / px <= 8) g.poly([...rails[0], ...[...rails[1]].reverse()], { fill: look.steel });
        g.line(L, { stroke: look.edge, thick: 6 }).line(L, { stroke: shade(look.steel, -0.25), thick: 4 }); rails.forEach((q, i) => g.line(q, { stroke: look.edge, thick: 11 * (w / 34) }).line(q, { stroke: shade(look.steel, i ? -0.2 : 0.25), thick: 8.4 * (w / 34) }));
        if (a > view[1]) g.rect(-w * 2.6, a, w * 5.2, 11 * (w / 34), { fill: g.linear([-w * 2, 0], [w * 2, 0], [[0, shade(look.steel, 0.3)], [1, shade(look.steel, -0.35)]]), stroke: look.edge, width: 1.3 }); } }
    if (s.far > 0 && s.orb < 1 && s.tower > 0.9) g.with({ alpha: phase(s.far, 0.6, 1) }, () => g.dim([620, FOOT], [620, SEA], "", { above: true }).label("400 km", [900, FOOT + TOWER / 2], { anchor: "start", size: 17, color: look.ink }));
    // ---- once around: the straight way on, the way it really goes, and the fall between them
    if (s.orb > 0.5) { const u = s.orb / TURN, A = phase(u, 0.2, 0.5) * (1 - phase(sky, 0.3, 0.9)), P0 = clock(-TURN, UP, MID), T = [Math.cos(TURN * deg), -Math.sin(TURN * deg)], on = (d) => add(P0, T, UP * (d + TURN) * deg), to = lerp(-TURN - 14, 0, phase(u, 0.35, 1)) + along; if (A > 0) g.with({ alpha: A }, () => {
      g.line([P0, on(lerp(-TURN, 1.6, phase(u, 0.5, 1)))], { stroke: look.hull, width: 1.5, dash: [6, 7], alpha: 0.8 }); shine(g, look, range(80, (i) => clock(lerp(-TURN - 14, to, i / 79), UP, MID)), { width: 3.2 });
      [-20, -10, 0].forEach((d, i) => { const a = on(d), b = clock(d, UP, MID), n = unit(sub(b, a)), q = phase(u, 0.7 + 0.08 * i, 0.84 + 0.08 * i), D = (Math.hypot(...sub(b, a)) - (d ? 60 : 960)) * q; if (D / px > 6) g.arrow(a, add(a, n, D), { stroke: look.flame, width: 2.6, head: 10 }); });
      g.label("where it would go\nwithout gravity", add(on(-6), [g.env.tall ? -380 : -700, -960]), { size: 14, anchor: "end", color: look.ink, alpha: phase(u, 0.8, 1) }); }); }
    // ---- where the room was a moment ago, a moment before that, and when it was let go
    if (s.fall > 1) (env.tall ? [1, 2] : [0, 1, 2]).forEach((k) => { const y = FALL * (k / 3) ** 2, a = phase(s.fall, y + 60, y + 170) * (s.vel ? 1 : 0); if (a <= 0.01) return; const q = 0.55 + 0.2 * k, dim = (c, m = 0.4) => mix(look.ground, c, q * m); // each picture lies on top of the one before, and is a little brighter
      g.with({ alpha: a, at: [0, y] }, () => { g.rect(-163, -99, 326, 198, { r: 36, fill: g.linear([-100, -99], [120, 99], [[0, dim(look.hull, 0.62)], [1, dim(look.hull, 0.4)]]), stroke: look.edge, width: 1.3 }).rect(-150, -86, 300, 172, { r: 23, fill: dim(look.steel, 0.3), stroke: look.edge, width: 1.1 }).poly([[-150, 74], [-120, 58], [120, 58], [150, 74], [143, 82], [127, 86], [-127, 86], [-143, 82]], { fill: dim(look.steel, 0.5) }).circle([90, -6], 27, { fill: look.ground, stroke: dim(look.steel, 0.8), width: 2 }); woman(g, look, { at: [0, 28 - k * 0.7], pose: blendPose(POSE.stand, POSE.float, 0.05 * k), turn: k, down: 1, ghost: dim(look.hull, 0.95) }); g.circle([50, 72 - k * 4], 5.2, { fill: dim(look.flame, 1.15) }); }); });
    // ---- the room itself
    if (sky < 0.999) {
      const pose = blendPose(blendPose(POSE.stand, POSE.float, s.lift), POSE.fly, s.fly), bob = s.lift * Math.sin(t * 0.4), hip = [s.hx + 1.2 * bob, s.hy + 1.6 * s.lift * Math.sin(t * 0.31 + 1)];
      if (size * 300 / px > 12) { g.with({ at, rot, scale: size }, () => { if (size > 1.5 || s.far > 0) g.glow([0, 0], 250, look.fire, 0.35 * clamp(s.far * 2)); room(g, look, { lift: s.lift, turn: s.turn + 1.6 * bob, pose, hip, t }); }); }
      else g.glow(at, 9 * px, look.fire, 0.9).rect(at[0] - 163 * size, at[1] - 99 * size, 326 * size, 198 * size, { r: 30 * size, fill: look.hull });
      // equal arrows: the room, the woman and the apple all move down at one speed
      if (s.vel > 0) { const L = 30 * Math.sqrt(clamp(s.fall / FALL)) * phase(s.vel, 0.4, 1), q = place(s.lift, t); if (L > 3) for (const p of [[-134, -20], [hip[0] - 26, hip[1] - 12], [q.apple.p[0] + (s.lift > 0.5 ? 0 : 14), q.apple.p[1] + (s.lift > 0.5 ? 9 : -30)]]) g.arrow(add(at, p), add(at, [p[0], p[1] + L]), { stroke: look.edge, width: 8, head: 15 }).arrow(add(at, p), add(at, [p[0], p[1] + L]), { stroke: look.flame, width: 5, head: 13 }); }
    }
    // ---- the hump
    if (sky > 0.3 && wide < 9000) g.with({ alpha: phase(sky, 0.36, 0.62) }, () => {
      const f = flight(s.t, env.tall), seg = (a, b, n = 50) => range(n, (i) => flight(lerp(a, b, i / (n - 1)), env.tall).p), W = env.tall ? 0.6 : 1;
      range(6, (i) => { const x = (-390 + i * 158 + 34 * spread(i, 3)) * (W + 0.06), y = SEA - 118 + 46 * hash(i, 4) + (i % 2) * 22, k = 0.75 + 0.6 * hash(i, 5); g.with({ clip: [[x - 130 * k, y - 120], [x + 130 * k, y - 120], [x + 130 * k, y], [x - 130 * k, y]] }, () => [[-52, 4, 20], [48, 5, 22], [-24, -10, 27], [20, -14, 32], [2, 4, 30], [70, 8, 13], [-74, 8, 12]].forEach(([dx, dy, r], m) => puff(g, look, [x + dx * k, y + dy * k], r * k, [x - 300, y - 500], 900, mix(look.hull, look.air, 0.3), 0.3, i * 7 + m))); g.line([[x - 80 * k, y], [x + 78 * k, y]], { stroke: mix(look.steel, look.sea, 0.5), width: 1.2, alpha: 0.7 }); });
      g.line(seg(-29.9, 29.9, 120), { stroke: look.hull, width: 1.6, alpha: 0.55, dash: [3, 6] }); shine(g, look, seg(-11, 11), { width: 3.6, tail: 1 });
      const lift = phase(s.t, -10.8, -5) * (1 - phase(s.t, 10.6, 12.6)), sit = clamp((f.n - 1.15) / 0.55);
      g.with({ at: f.p, rot: f.rot, scale: big(env.tall) }, () => plane(g, look, { lift, sit: smooth(sit), t }));
      const n = f.n < 0.05 ? "no weight" : f.n > 0.9 && f.n < 1.15 ? "her usual weight" : `${f.n.toFixed(1)} times her weight`; const o = add(f.p, [70 * Math.sin(f.rot), -104 - (env.tall ? 48 : 20) * Math.abs(Math.sin(f.rot))].map((v) => v * big(env.tall))); g.label(n, [clamp(o[0], view[0] + 92 * px, view[2] - 92 * px), o[1]], { size: 17, color: f.n < 0.05 ? look.fire : look.ink, bold: true, alpha: clamp((2400 - wide) / 700) });
    });
  },
  notes: {
    answer: "Gravity is still there. At the height of the space station it is about 90 percent as strong as on the ground. Astronauts float because the station is falling freely around the Earth, and they fall with it at the same speed. The floor never pushes up on their feet, and that push is what we feel as weight. Feeling no push is called weightlessness.",
    meet: [
      ["The top of a roller coaster", "Over a sharp hill your seat drops as fast as you do. For a second nothing pushes on you, and your stomach notices."],
      ["Training planes", "Astronauts practice in planes that fly humps one after another. Each hump gives a little over 20 seconds of floating, and a hard squeeze before and after."],
      ["A drop tower in Germany", "In Bremen, scientists let experiments fall inside a tube 120 meters (390 feet) tall, with the air pumped out. They get almost five seconds without weight."],
      ["Sleeping in orbit", "Crew members tie their sleeping bags to a wall. There is no lying down, so any wall will do."],
    ],
    number: ["90%", "How strong the Earth's pull still is at the height of the space station, compared with the ground."],
    wrong: ["There is no gravity in space.", "Gravity reaches all the way to the Moon and holds it in its orbit. Floating means falling freely, with nothing holding you up."],
    about: { name: "Weightlessness", wiki: "https://en.wikipedia.org/wiki/Weightlessness" }, see: ["spaceflight/orbit", "motion/free-fall", "motion/reference-frames", "motion/terminal-velocity"],
  },
};
