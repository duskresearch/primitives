import { P, TAU, add, clamp, dist, lerp, mod, perp, phase, range, smooth, sub, through, turn, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { bee, skin } from "./parts.mjs";

// The carmine bee-eater of the field, large enough to count its feathers. 1 unit is 1 cm. On the bird a point is [ahead, out along the wing, up].
const RATE = 0.3, WAVE = 92, SPAN = 21.6, CUT = 12.2; // beats a second (slowed), cm flown in one beat, wing length, where the wing is sliced
const rad = (d) => (d * Math.PI) / 180;
const now = (s, t) => { const T = t * RATE, d = mod(T + 0.5, 1) - 0.5; return s.ph + 0.5 * Math.sign(d) * Math.abs(2 * d) ** (1 / Math.max(1e-4, 1 - s.hold)); };

// ---------------------------------------------------------------- how the wing moves. ph 0 is the top of the beat, 0.25 halfway down, 0.75 halfway up
const folded = (ph) => { const p = mod(ph - 0.3, 1) + 0.3; return smooth((p - 0.54) / 0.24) * (1 - smooth((p - 0.88) / 0.22)); }, HAND = rad(33);
/** On the way up the hand swings back at the wrist and the long feathers close like a fan. For a point w along the bone: how far out it ends up, how far back, and how far it has turned. */
const bent = (w, f) => { if (w <= 4.6 || f < 1e-3) return [w, 0, 0]; const L = w - 4.6, T = HAND * f; let o = 4.6, b = 0; for (let i = 0; i < 8; i++) { const a = T * smooth((L * (i + 0.5)) / 44.8); o += (L / 8) * Math.cos(a); b += (L / 8) * Math.sin(a); } return [o, b, T * smooth(L / 5.6)]; };
/** A point of the wing: w cm out from the shoulder, a cm ahead of the bone, up cm above its surface. */
function onWing(ph, w, a, side, up = 0) {
  const q = TAU * ph, [W, back, turned] = bent(w, folded(ph)), A = a * Math.cos(turned), out = W + a * Math.sin(turned), arm = rad(7 + 39 * Math.cos(q)), hand = arm + rad(24 * Math.sin(q)), i = Math.min(out, 7.4), o = Math.max(0, out - 7.4), u = Math.max(0, w) / SPAN;
  const tilt = rad(-20 * Math.sin(q) * (0.35 + 0.65 * u)), sweep = u ** 1.2 * (-4.2 * Math.cos(q) + (5.1 - 1.1 * Math.cos(q)) * Math.sin(2 * q)) - back;
  return [1.4 + A * Math.cos(tilt) - up * Math.sin(tilt) + sweep, side * (1.6 + i * Math.cos(arm) + o * Math.cos(hand)), 1 + i * Math.sin(arm) + o * Math.sin(hand) + A * Math.sin(tilt) + up * Math.cos(tilt)];
}
const eye = (s) => { const h = rad(s.heading), p = rad(s.pitch), c = rad(4), C = Math.cos(h), S = Math.sin(h); return ([a, w, z]) => { const A = a * Math.cos(c) - z * Math.sin(c), Z = a * Math.sin(c) + z * Math.cos(c), X = A * C - w * S, Y = A * S + w * C; return [X, -Y * Math.sin(p) - Z * Math.cos(p)]; }; };
/** A drift or a push worked out from the side, [ahead, down], laid on the page for the way the bird is seen. */
const laid = (s, [x, y]) => { const h = rad(s.heading), p = rad(s.pitch); return [x * Math.cos(h), y * Math.cos(p) - x * Math.sin(h) * Math.sin(p)]; };
/** Where the slice of wing at w is on the page, at phase ph, for a reader who flies along (air 0) or stands still (air 1). */
const path = (E, s, w, now, at) => add(E(onWing(at, w, -1.2, -1)), laid(s, [(at - now) * WAVE * s.air, 0]));
/** The push of the air on that slice: always square to the way it moves, strong on the way down and slack on the way up. */
const SIDE = { heading: 0, pitch: 0, air: 1 }, E0 = eye(SIDE);
const grip = (ph) => 0.56 + 0.43 * Math.sin(TAU * (ph - 0.05));
const push = (w, ph) => { const e = 0.004, d = sub(path(E0, SIDE, w, ph, ph + e), path(E0, SIDE, w, ph, ph - e)), v = [d[0] / (2 * e * WAVE), d[1] / (2 * e * WAVE)], k = grip(ph) * (v[0] ** 2 + v[1] ** 2), n = unit([v[1], -v[0]]); return { v, f: [n[0] * k, n[1] * k] }; };

// ---------------------------------------------------------------- feathers
const LEAD = through([[0, 4], [3.6, 5.4], [7.4, 5.9], [13, 3.6], [18, -0.2], [21.3, -4]], 6), TRAIL = through([[0.2, -5], [3.6, -7], [7.6, -7.9], [11.8, -7.7], [15.6, -7], [18.8, -6.1], [21.6, -4.5]], 6);
const along = (L, u) => { const q = clamp(u) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(q)); return P(L[i], L[i + 1], q - i); }, across = (w) => { let i = 1; while (i < LEAD.length - 1 && LEAD[i][0] < w) i++; const a = LEAD[i - 1], b = LEAD[i]; return lerp(a[1], b[1], clamp((w - a[0]) / (b[0] - a[0]))); };
const blade = (a, b, wide, tip = 1) => skin(range(9, (i) => { const t = i / 8, p = P(a, b, t); return add(p, perp(unit(sub(b, a))), -0.35 * Math.sin(Math.PI * t)); }), (t) => wide * Math.min(0.45 + t * 1.6, 1) * Math.sqrt(Math.max(0.02, 1 - clamp((t - 0.8) / 0.2) ** 2 * tip)));
const FLIGHT = range(22, (i) => { const j = i - 12, end = along(TRAIL, j < 0 ? (i / 11) * 0.42 : lerp(0.47, 1, j / 9)), w = j < 0 ? end[0] * 0.92 : lerp(7.4, 14.6, j / 9); return blade([w, across(w) - 2.2], end, j === 9 ? 0.62 : 1.02); }); // 12 on the arm and 10 on the hand, as in the living bird
const COVERTS = range(17, (i) => { const u = i / 16, w = lerp(0.4, 15.5, u), top = across(w) - 1.1, deep = lerp(6.6, 3.6, u); return blade([w - 0.2, top], [w + lerp(0, 2.4, u), top - deep], 0.86); });
const SMALL = range(14, (i) => { const u = i / 13, w = lerp(0.4, 12.4, u), top = across(w) - 0.3; return blade([w, top], [w + 0.3 + u, top - lerp(3.4, 2.2, u)], 0.82); });

function wing(g, look, E, ph, side, o = {}) {
  const ghost = (c) => mix(c, look.ground, o.fade ?? 0), V = ([w, a]) => E(onWing(ph, w, a, side)), edge = ghost(look.edge), corners = [V([3, 5]), V([14, 1]), V([9, -7])], turnd = (corners[1][0] - corners[0][0]) * (corners[2][1] - corners[0][1]) - (corners[1][1] - corners[0][1]) * (corners[2][0] - corners[0][0]), top = turnd * side < 0;
  const red = side > 0 ? shade(look.carmine, -0.14) : look.carmine, pink = mix(look.carmine, look.bone, side > 0 ? 0.36 : 0.5), base = ghost(top ? red : pink), dark = ghost(top ? look.coal : mix(look.coal, pink, 0.35)), order = (L) => (top ? [...L].reverse() : L), O = { stroke: edge, width: 0.9 };
  const all = [...LEAD, ...range(25, (i) => P(along(TRAIL, 1 - i / 24), along(LEAD, 1 - i / 24), 0.2))].map(V);
  g.poly(all, { fill: base, ...O, width: 1.3 });
  for (const [i, F] of order(FLIGHT.map((f, i) => [i, f]))) {
    const pts = F.outline.map(V), tip = [...F.left.slice(6), ...F.right.slice(6).reverse()].map(V);
    g.poly(pts, { fill: ghost(shade(top ? red : pink, 0.05 - 0.05 * (i % 3))), ...O }).poly(tip, { fill: dark, alpha: top ? 0.92 : 0.7 }).line(range(8, (k) => V(F.at(k / 8 + 0.05))), { stroke: edge, width: 0.7, alpha: 0.55 });
  }
  if (top) { for (const F of order(COVERTS)) g.poly(F.outline.map(V), { fill: ghost(shade(red, 0.06)), ...O, width: 0.8 }); for (const F of order(SMALL)) g.poly(F.outline.map(V), { fill: ghost(shade(red, 0.15)), ...O, width: 0.7 }); }
  else for (const F of order(COVERTS)) g.poly(F.outline.map(V), { fill: ghost(shade(pink, 0.12)), ...O, width: 0.7 });
  const arm = skin(LEAD.map(([w, a]) => V([w, a - 0.45 * (1 - 0.7 * clamp(w / SPAN))])), (t) => 0.62 * (1 - 0.75 * t) * Math.sqrt(clamp(t * 14)) * Math.sqrt(clamp((1 - t) * 14))); g.poly(arm.outline, { fill: base, ...O, width: 1.1 });
}
function body(g, look, E, fade) {
  const c = (k) => mix(k, look.ground, fade), O = { stroke: c(look.edge), width: 1.3 }, red = c(look.carmine), blue = c(mix(look.river, look.bone, 0.22)), pink = c(mix(look.carmine, look.bone, 0.42));
  const line = (list) => { const q = through(list.map(([a, h]) => E([a, 0, h])), 6), w = through(list.map((v) => [v[2], 0]), 6).map((v) => v[0]); return skin(q, (t) => { const v = t * (w.length - 1), i = Math.min(w.length - 2, Math.floor(v)); return lerp(w[i], w[i + 1], v - i); }).outline; };
  for (const [z, l] of [[0.5, -14.6], [0.2, -15], [-0.1, -14.8]]) g.poly(line([[-7, z * 0.6, 0.8], [-11, z, 1.05], [l, z * 1.6, 0.75]]), { fill: shade(red, z ? -0.08 : 0.04), ...O, width: 1 });
  g.poly(line([[-8, 0.1, 0.8], [-15, 0, 0.62], [-19, 0, 0.42], [-24.5, 0.1, 0.03]]), { fill: shade(red, -0.12), ...O, width: 1 });
  const B = line([[-9.5, 0, 1.4], [-6, 0, 2.7], [-1, 0, 3.7], [3, 0.3, 3.3], [5.6, 0.9, 2.8], [7.8, 1.2, 2.7], [9.6, 1, 1.8], [10.4, 0.8, 0.9]]);
  const bill = through([[9.4, 1, 0.95], [12.4, 0.6, 0.55], [15.6, -0.7, 0.12]].map(([a, h]) => E([a, 0, h])), 6); g.poly(line([[9.4, 1, 0.95], [12.4, 0.6, 0.55], [15.6, -0.7, 0.12]]), { fill: c(look.coal), ...O }).line(bill.slice(2), { stroke: c(mix(look.coal, look.bone, 0.4)), width: 0.8 });
  g.poly(B, { fill: red, ...O, width: 1.6 });
  g.with({ clip: B }, () => {
    g.poly(line([[-9, -2.6, 1.2], [-2, -3.6, 1.7], [4, -2.2, 1.4], [8, -0.8, 1]]), { fill: pink, alpha: 0.85 });
    g.poly(line([[5.4, 1.4, 4.4], [7, 1.5, 4.4], [12, 1, 4]]), { fill: blue }).poly(line([[-10, 0, 3], [-8, 0, 3], [-6.4, 0, 3]]), { fill: blue });
    for (let r = 0; r < 7; r++) for (let k = 0; k < 6; k++) { const a = -5.2 + r * 1.5, h = -2.6 + k + (r % 2) * 0.5, p = E([a, 0, h]); g.arc(p, 0.62, rad(110), rad(250), { stroke: c(look.edge), width: 0.8, alpha: 0.35 }); }
    g.poly(line([[5.4, 1.2, 0.4], [7.8, 1.5, 0.8], [11, 1, 0.5]]), { fill: c(look.coal) });
  });
  const y = E([8, 0, 1.75]); g.circle(y, 0.58, { fill: c(shade(look.carmine, -0.35)), stroke: c(look.coal), width: 1 }).circle(y, 0.3, { fill: c(look.coal) }).circle(add(y, [-0.16, -0.18]), 0.12, { fill: c(look.bone) });
}
/** A push: a solid arrow whose length is the push. Its head shrinks with it, so a push of nothing is nothing. */
function force(g, a, b, color, thick, edge, rim = 0) {
  const l = dist(a, b); if (l < 0.05) return; const d = unit(sub(b, a)), n = perp(d), h = Math.min(thick * 3.1, l * 0.55), w = Math.min(thick, l * 0.3) / 2, m = add(b, d, -h), fade = smooth(l * 1.6 - 0.4); if (fade <= 0) return;
  const S = [add(a, n, w), add(m, n, w), add(m, n, w * 2.7), b, add(m, n, -w * 2.7), add(m, n, -w), add(a, n, -w)];
  if (color === null) return void g.poly(S, { fill: g.look.bone, alpha: 0.3 * rim }).poly(S, { stroke: edge, width: 1.5, dash: [6, 5], alpha: rim }); // the outline of a push that has gone
  if (rim > 0) { const r = clamp((l / g.px) * 0.08, 3, 7); g.poly(S, { stroke: edge, width: r + 2, join: "round", alpha: fade * rim }).poly(S, { stroke: g.look.bone, width: r, join: "round", alpha: fade * rim }); } // a pale rim, so red reads on red
  g.poly(S, { fill: color, stroke: edge, width: 1.2, alpha: fade, join: "round" });
}
/** The cut end of the wing: thick at the front, thin at the back, a little hollow below. */
const slice = (E, ph, k = 1) => { const c0 = across(CUT), c1 = -7.6, th = (u) => (2.3 * Math.sqrt(u) * (1 - u) ** 0.85 + 0.04) * k, arch = (u) => 1.1 * Math.sin(Math.PI * u ** 0.8), at = (u, z) => E(onWing(ph, CUT, lerp(c0, c1, u), -1, z)); return { at, ring: [...range(33, (i) => { const u = (i / 32) ** 2; return at(u, arch(u) + th(u) * 0.6); }), ...range(33, (i) => { const u = (1 - i / 32) ** 2; return at(u, arch(u) - th(u) * 0.4); })] }; };

export default {
  ask: "Wings beat up and down. What pulls a bird forward?",
  live: true, still: 0,
  opening: { ph: 0.3, hold: 0, heading: 0, pitch: 14, air: 0, trail: 0, cut: 0, fade: 0, wind: 0, push: 0, split: 0, many: 0, sum: 0, prey: 0, was: 0, steep: 0 },
  frame: [-27, -24, 50, 44], tall: [-27, -26, 48, 52],
  title: { set: { ph: 0.2, heading: -20, pitch: 62, prey: 1, air: 1, trail: 0.27, steep: 34 }, room: [0.03, 0.05, 0.98, 0.86], frame: [-40, -26, 66, 44], tall: [-24, -30, 42, 60], at: "bl" },
  beats: [
    { say: "A bee-eater flies past. Follow the tip of one wing and it draws a wave through the air.", at: "bl", set: { ph: 0.42, air: 1, trail: 1 }, frame: [-116, -30, 138, 58], tall: [-50, -40, 68, 84] },
    { say: "Fly along beside the bird and the wave folds up into a loop. Down and forward, then up and back. When it flies slowly the two paths cross, and the loop is a figure eight.", at: "l", set: { ph: 0.4, trail: 1 }, frame: [-25, -21, 42, 38], tall: [-17, -23, 34, 44] },
    { say: "Slice the wing across and look at the cut end. On the way down its front edge tips low, and it slides down a slope of air.", at: "bl", set: { ph: 0.25, hold: 0.9, pitch: 7, cut: 1, fade: 0.8, air: 1, wind: 0.5 }, frame: [-9, -9.6, 24, 13], tall: [-7.5, -13, 16, 21] },
    { say: "The slanted wing throws the air it passes down and a little back. The air pushes the wing the other way, up and a little forward.", at: "tl", set: { ph: 0.25, hold: 0.9, pitch: 7, cut: 1, fade: 0.8, air: 1, wind: 1, push: 1 }, frame: [-20, -17, 42, 27], tall: [-13, -19, 27, 34] },
    { say: "Part of that push lifts, and the rest pulls the bird along.", at: "bl", size: "l", set: { ph: 0.25, hold: 0.9, pitch: 7, cut: 1, fade: 0.8, air: 1, push: 1, split: 1 }, frame: [-12, -16.5, 30, 22], tall: [-9.5, -21, 27, 32] },
    { say: "On the way up the push leans backward. So the bird half folds its wing, the air slips past, and the push shrinks to almost nothing.", at: "l", set: { ph: 0.88, hold: 0.9, heading: -26, pitch: 60, push: 1, was: 1 }, frame: [-23, -25, 42, 41], tall: [-19, -25, 36, 44] },
    { say: "Look at the push all along the wave. On most of the way down it is big and leans forward. On most of the way up it is small and leans back.", at: "bl", set: { ph: 0.42, air: 1, trail: 1, many: 1 }, frame: [-122, -38, 146, 64], tall: [-68, -56, 86, 104] },
    { say: "Lay the pushes of one beat end to end. They climb, and they drift ahead. The strongest ones lean forward, and the folded wing keeps the backward ones small.", at: "l", set: { ph: 0.42, air: 1, trail: 1, many: 1, sum: 1 }, frame: [-30, -53, 60, 68], tall: [-24, -56, 46, 76] },
  ],
  play: { say: "Take the wingtip around its loop. Find the places where the push leans back, and the one where it all but disappears.", at: "l", set: { ph: 1.2, hold: 1, heading: -14, pitch: 13, push: 1, trail: 1, air: 0, many: 0, sum: 0 }, frame: [-25, -27, 45, 44], tall: [-18, -30, 36, 52] },
  handles: [{ key: "ph", min: 0, max: 3, from: 9, label: "Where the wing is in its beat", value: (s) => { const q = ((s.ph % 1) + 1) % 1, f = push(CUT, q).f, k = Math.round((100 * Math.hypot(...f)) / MOST); return `The wing is on its way ${q < 0.5 ? "down" : "up"}. The push is ${k} percent of its strongest and leans ${f[0] > 0 ? "forward" : "backward"}.`; }, at: (s) => path(eye(s), s, SPAN, s.ph, s.ph), drag: (p, s) => { const E = eye(s); let best = s.ph, near = Infinity; for (let i = -30; i <= 30; i++) { const q = clamp(s.ph + i / 150, 0, 3), d = dist(p, path(E, s, SPAN, q, q)) + Math.abs(i) * 0.012; if (d < near) { near = d; best = q; } } return best; } }],
  thumb: 0, strip: [1, 2, 5, 7],
  draw(g, s0, env) {
    const s = env.tall && s0.steep ? { ...s0, heading: s0.heading - s0.steep } : s0, { look } = env, ph = now(s, env.t ?? 0), E = eye(s), tip = (q) => path(E, s, SPAN, ph, q), [vx0] = env.view;
    if (s.prey > 0) g.with({ at: [E([24, 0, -1.4])[0] + (1 - s.prey) * 60, E([24, 0, -1.4])[1] + 0.5 * Math.sin((env.t ?? 0) * 2)], rot: -0.2, scale: 0.2 }, () => bee(g, look, { wings: 0.8 + 0.2 * Math.sin((env.t ?? 0) * 40) }));
    const near = () => {
      if (s.cut <= 0) return wing(g, look, E, ph, -1, { fade: s.fade });
      const R = (w, a) => E(onWing(ph, w, a, -1)), inner = [...[-2, 2, 5, 7.4, CUT].map((w) => R(w, 13)), ...[CUT, 7.4, 5, 2, -2].map((w) => R(w, -13))], outer = [...[CUT, 16, 20, 26].map((w) => R(w, 13)), ...[26, 20, 16, CUT].map((w) => R(w, -13))];
      g.with({ clip: inner }, () => wing(g, look, E, ph, -1, { fade: s.fade }));
      const go = phase(s.cut, 0.1, 1); if (go < 1) g.with({ at: [go * go * 26, go * 44], rot: go * 0.7 }, () => g.with({ clip: outer }, () => wing(g, look, E, ph, -1, { fade: s.fade * 0.4 })));
    };
    wing(g, look, E, ph, 1, { fade: s.fade }); body(g, look, E, s.fade); near();
    // the shoulder feathers that lie over the root of the wing
    { const c = (k) => mix(k, look.ground, s.fade), tuft = skin(through([[6.2, -1.8, 1.5], [2.6, -2.5, 1.8], [-1.6, -2.1, 1.5], [-6, -1.3, 0.8]].map(E), 6), (t) => 1.25 * Math.sin(Math.PI * clamp(0.01 + 0.98 * t)) ** 0.8); g.poly(tuft.outline, { fill: c(look.carmine), stroke: c(look.edge), width: 0.8 }).line(range(5, (i) => range(7, (k) => tuft.at(0.24 + i * 0.13 + 0.04 * Math.sin((Math.PI * k) / 6), (k / 3 - 1) * 0.9))), { stroke: c(look.edge), width: 0.7, alpha: 0.45 }); }
    // the path of the wingtip, a pale thread that is thickest where it is new
    if (s.trail > 0) { const back = lerp(1.02, clamp((14 - vx0) / WAVE + 0.4, 1.1, 3.4) * (1 - 0.8 * s.sum), s.air) * s.trail, n = Math.round(120 * Math.max(1, back)), T = range(n + 1, (i) => tip(ph - back * (1 - i / n))), w = Math.max(0.24, g.px * 1.9); g.poly(skin(T, (t) => w * (0.35 + 0.65 * t) * smooth(t * 14)).outline, { fill: look.bone, stroke: look.edge, width: 0.9 }); }
    const { v, f: raw } = push(CUT, ph), f = laid(s, raw), C = P(E(onWing(ph, CUT, 1.4, -1, 0.7)), E(onWing(ph, CUT, 1.4, 1, 0.7)), smooth(s.was)), dir = unit(laid(s, v));
    if (s.wind > 0) { // the road the slice has cut through still air, and the air it has thrown aside, moving away from that road ever since
      const back = 0.2 * smooth(s.wind * 2), road = (q) => add(path(E, s, CUT, ph, q), sub(C, path(E, s, CUT, ph, ph))), T = range(41, (i) => road(ph - back * (1 - i / 40))); g.line(range(13, (i) => road(ph + 0.02 + i * 0.012)), { stroke: look.ink, width: 1.5, dash: [5, 5], alpha: smooth(s.wind * 3) });
      const N = 34, blow = smooth(s.wind * 2 - 1); if (blow > 0) for (let j = Math.floor(ph * N); j > (ph - 0.2) * N; j--) { const q = j / N, age = ph - q, f0 = push(CUT, q).f, a = road(q), l = -(1.2 + 26 * age) * blow * Math.min(1, age * 50) * smooth((0.2 - age) * 16); force(g, a, add(a, unit(f0), l * Math.hypot(...f0)), look.bone, 0.62, look.edge); }
      g.poly(skin(T, (t) => 0.2 * smooth(t * 3)).outline, { fill: look.bone, stroke: look.edge, width: 0.9 });
    }
    if (s.cut > 0) { const S = slice(E, ph, smooth(s.cut * 3)); g.poly(S.ring, { fill: mix(look.carmine, look.bone, 0.5), stroke: look.edge, width: 1.8 }).hatch(S.ring, { gap: 0.5, slope: 1, stroke: look.carmine, width: 1, alpha: 0.75 }); for (const [u, r] of [[0.12, 0.31], [0.245, 0.25]]) g.circle(S.at(u, 1.1 * Math.sin(Math.PI * u ** 0.8) + 0.09), r * smooth(s.cut * 3), { fill: look.bone, stroke: look.edge, width: 1.1 }); }
    if (s.cut > 0 && s.wind > 0) { const a = add(C, dir, 9), b = add(C, dir, 14); g.arrow(a, P(a, b, clamp(s.wind * 2)), { stroke: look.ink, thick: 0.24, head: 0.9 / g.px }); }
    if (s.push > 0) {
      const k = 11.5 * s.push, b = add(C, f, k), H = [b[0], C[1]], U = [C[0], b[1]], q = s.split;
      if (q > 0) { const up = phase(q, 0, 0.6), fw = phase(q, 0.4, 1); g.line([U, b], { stroke: look.edge, width: 1.1, dash: [4, 4], alpha: up }).line([H, b], { stroke: look.edge, width: 1.1, dash: [4, 4], alpha: fw }); force(g, C, P(C, U, up), look.bone, 0.85, look.edge); force(g, C, P(C, H, fw), look.river, 1.15, look.edge); g.label("holds it up", add(U, [-1.6, 1.2]), { size: 16, anchor: "end", color: look.ink, alpha: smooth(q * 3 - 2) }); g.label("pulls it ahead", add(H, [0.8, -1.3]), { size: 16, anchor: "start", color: look.ink, alpha: smooth(q * 3 - 2) }); }
      if (s.was > 0) { const e = add(C, laid(s, push(CUT, 0.36).f), 11.5 * smooth(s.was)); force(g, C, e, null, 1.25, look.edge, smooth(s.was * 2 - 1)); g.label("on the way down", add(e, env.tall ? [4, -1.6] : [1.2, -0.6]), { size: 16, anchor: env.tall ? "end" : "start", color: look.ink, alpha: smooth(s.was * 3 - 2) }); }
      force(g, C, b, look.carmine, lerp(1.25, 0.75, q), look.edge, 1 - clamp(s.cut * 2)); g.circle(C, 0.34, { fill: look.coal });
    }
    if (s.many > 0) many(g, look, s, ph, E, vx0);
  },
  notes: {
    answer: "The downstroke does the pulling. A bird's wing moves down and forward with its front edge tipped low, so it throws air down and slightly back. The air pushes it up and slightly forward. On the upstroke the wing folds and pushes little, so over a whole wingbeat the forward pull wins.",
    meet: [
      ["Hummingbirds", "A hovering hummingbird lays the figure eight on its side and gets lift from both halves of the beat, so it can stay in one spot."],
      ["Airplane propellers", "A propeller blade is a wing turned to face forward, so nearly all of its push goes into pulling the airplane ahead."],
      ["Penguins", "They fly underwater with the same beat. Water holds them up, so their wings can pull forward on the way up as well as down."],
      ["Pigeons taking off", "The clap you hear is the wings meeting above the back at the top of a very large beat."],
    ],
    number: ["10", "Long feathers on the outer part of most birds' wings. They reach farthest, move fastest and do most of the pulling."],
    wrong: ["Birds row through the air, pushing it straight back with their wings.", "The wing moves down and forward. It is the slant of the wing that sends air back and pulls the bird ahead."],
    about: { name: "Bird flight", wiki: "https://en.wikipedia.org/wiki/Bird_flight" }, see: ["animals/swimming", "animals/gaits", "animals/flocking"],
  },
};
/** The pushes of the last beats standing on the wave. sum: those of one whole beat slide together, tail to tip, and leave one push. */
function many(g, look, s, ph, E, vx0) {
  const N = 14, late = [], first = Math.ceil((ph - 3.2) * N), last = Math.floor(ph * N), k = 15, one = range(N, (i) => i / N), scale = 0.24, start = E([-1, 0, 3.4]);
  const stack = []; let p = start; for (const q of one) { const f = push(SPAN * 0.86, q).f, b = add(p, f, k * scale); stack.push([p, b]); p = b; }
  for (let j = first; j <= last; j++) {
    const q = j / N, a = path(E, s, SPAN, ph, q), f = push(SPAN * 0.86, q).f, grow = clamp((ph * N - j) / 1.5) * smooth(s.many * 4 - 3 * clamp((ph - q) / 3)), age = j - (last - N + 1), i = mod(j, N), m = age < 0 ? 0 : phase(s.sum, 0.3 * (i / N), 0.3 * (i / N) + 0.4), b = add(a, f, k * Math.max(grow, m)); if (a[0] < vx0 - 20 && (age < 0 || s.sum <= 0)) continue;
    if (age < 0) { force(g, a, P(a, b, 1 - phase(s.sum, 0, 0.6)), look.carmine, 1.5, look.edge); continue; }
    const [c, d] = stack[i], up = [0, -9 * Math.sin(Math.PI * m)]; late.push([add(P(a, c, m), up), add(P(b, d, m), up), lerp(1.5, 0.95, m)]);
  }
  // the same journey made in two steps: all the way up, then ahead
  const top = [start[0], p[1]], rise = phase(s.sum, 0.6, 0.84), ahead = phase(s.sum, 0.8, 1); force(g, start, P(start, top, rise), look.bone, 1.5, look.edge); force(g, top, P(top, p, ahead), look.river, 1.9, look.edge);
  const say = smooth(s.sum * 8 - 7); if (say > 0) { g.label("holds it up", add(P(start, top, 0.72), [-2, 0]), { size: 16, anchor: "end", color: look.ink, alpha: say }); g.label("pulls it ahead", add(P(top, p, 0.5), [0, -4.4]), { size: 16, anchor: "middle", color: look.ink, alpha: say }); }
  for (const [a, b, k2] of late) force(g, a, b, look.carmine, k2, look.edge);
}
const MOST = Math.max(...range(100, (i) => Math.hypot(...push(CUT, i / 100).f))); // the strongest push of the beat
