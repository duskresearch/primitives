// The diaphragm as a real surface in space, and one plane that can cut it, the ribs and the body open. Units and origin as in parts.mjs:
// x right on the page, y away from us (the person's back), z up.
import { space } from "../../engine/solid.mjs";
import { add, clamp, hash, lerp, mod, phase, range, smooth, spread, TAU, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { domeLine, lungColor, lungs, spine, track, wax } from "./parts.mjs";

// from the middle to the edge, toward the breastbone and toward the spine: [y, down], breathed out and pulled flat
const FRONT = [through([[0, 240], [-90, 228], [-190, 236], [-262, 275], [-292, 330]], 10), through([[0, 252], [-95, 258], [-190, 270], [-266, 300], [-298, 340]], 10)];
const BACK = [through([[0, 240], [90, 232], [168, 266], [212, 380], [226, 560]], 10), through([[0, 252], [90, 264], [164, 308], [210, 420], [226, 560]], 10)];
const pick = (L, u) => { const v = clamp(u) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(v)), k = v - i; return [lerp(L[i][0], L[i + 1][0], k), lerp(L[i][1], L[i + 1][1], k)]; };
const blend = (P, k) => P[0].map((p, i) => [lerp(p[0], P[1][i][0], k), lerp(p[1], P[1][i][1], k)]);
/** The surface at one breath: at(rho 0 middle to 1 edge, angle) gives [x, y, z]. Angle 0 points to the page's right, a quarter turn to the back. */
export function surface(fill) {
  const line = domeLine(fill), L = line.slice(0, 51).reverse(), R = line.slice(50), F = blend(FRONT, fill), B = blend(BACK, fill);
  return (rho, th) => { const c = Math.cos(th), q = Math.sin(th), C = pick(c < 0 ? L : R, rho), D = pick(q < 0 ? F : B, rho); return [C[0] * Math.abs(c), D[0] * Math.abs(q), -(C[1] * c * c + D[1] * q * q)]; };
}
const hump = (th, at, w) => { let d = Math.abs(th - at) % TAU; if (d > Math.PI) d = TAU - d; return Math.exp(-((d / w) ** 2)); };
/** Where the tendon ends and the muscle begins: three lobes, like a clover leaf. */
const leaf = (th) => 0.3 + 0.13 * hump(th, -Math.PI / 2, 0.62) + 0.23 * hump(th, 0.24, 0.42) + 0.25 * hump(th, Math.PI - 0.2, 0.46);
const NA = 112, NM = 11, NT = 7;
const dot2 = (p, n) => p[0] * n[0] + p[1] * n[1];

// ribs, from the spine around to the front. The last stretch is cartilage
const WIDE = [366, 414, 444, 464, 480, 496, 512, 520, 516, 500], DEEP = [196, 236, 268, 292, 308, 318, 322, 322, 318, 300];
const breastY = (z) => lerp(-214, -316, clamp((400 - z) / 640));
const RIBS = [];
range(10, (k) => {
  const zb = 492 - 70 * k, zl = zb - 92 - 13 * k, zf = zl - 70 - 5 * k, zs = 372 - 86 * k, end = k < 7 ? -83 : [-70, -58, -44][k - 7], from = RIBS[k - 1]?.[54];
  let P = range(65, (i) => { const t = i / 64, an = (lerp(84, end, t) * Math.PI) / 180, z = t < 0.5 ? lerp(zb, zl, t / 0.5) : lerp(zl, zf, (t - 0.5) / 0.28), p = [WIDE[k] * Math.cos(an), (an > 0 ? 268 : DEEP[k]) * Math.sin(an), z]; if (t < 0.76) return p;
    const goal = k < 7 ? [40, breastY(zs), zs] : from, q = (t - 0.76) / 0.24, a = [WIDE[k] * Math.cos((lerp(84, end, 0.76) * Math.PI) / 180), DEEP[k] * Math.sin((lerp(84, end, 0.76) * Math.PI) / 180), lerp(zl, zf, 0.93)], out = 1 + 0.08 * Math.sin(Math.PI * q); return [0, 1, 2].map((d) => lerp(a[d], goal[d], q) * (d === 1 ? out : 1)); });
  for (let j = 0; j < 14; j++) P = P.map((p, i) => (i && i < 64 ? p.map((v, q) => (P[i - 1][q] + 2 * v + P[i + 1][q]) / 4) : p));
  RIBS.push(P);
});
const STERNUM = through([[-46, 408], [-58, 372], [-40, 316], [-34, 200], [-42, 40], [-44, -120], [-26, -196], [-12, -262], [0, -286], [12, -262], [26, -196], [44, -120], [42, 40], [34, 200], [40, 316], [58, 372], [46, 408], [0, 398]], 3, true).map(([x, z]) => [x, breastY(z) - 14 * Math.cos(x / 40), z]);

/** Everything on the page. s: yaw, pitch, cage (0 above the page, 1 in place), cut (0 whole, 1 sliced through the middle, always square to us),
 *  lung (0 above the page, 1 resting on the dome), room (how strongly the space gained shows), hold (the fastened edge lit up). */
export function chest(g, look, s, fill, env) {
  const w = space(g, { yaw: s.yaw, pitch: s.pitch }), at = surface(fill), eye = w.eye, m = Math.hypot(eye[0], eye[1]) || 1, n = [eye[0] / m, eye[1] / m], cut = clamp(s.cut), off = lerp(420, 0, cut), u = [-n[1], n[0]], turn = w.p([u[0], u[1], 0])[0] >= w.p([0, 0, 0])[0] ? 1 : -1, across = u.map((v) => v * turn);
  const a0 = Math.atan2(across[1], across[0]), side = Math.abs(Math.sin((s.yaw * Math.PI) / 180)), front = Math.abs(Math.cos((s.yaw * Math.PI) / 180)), up = (1 - s.cage) * 1500, bone = look.bone, high = (p) => { const q = w.p(p); return [q[0], q[1] - up]; };
  const lineAt = (f, k = 60) => { const S = f === fill ? at : surface(f); return range(2 * k + 1, (i) => { const r = (i - k) / k; return S(Math.abs(r), r < 0 ? a0 + Math.PI : a0); }); };
  const flat = (y, z) => w.p([0, y, z]);
  // the half of the cage behind the plane, then the one in front
  const rib = (near) => { if (s.cage < 0.01) return; RIBS.forEach((R, k) => { for (const sd of [-1, 1]) {
    const P = R.map(([x, y, z]) => [x * sd * (1 + 0.03 * fill), y, z + 14 * fill * smooth((250 - y) / 500)]), e = P.map((p) => dot2(p, n)), runs = []; let run = null; const discs = [];
    P.forEach((p, i) => { const inIt = near ? e[i] > 0 && e[i] <= off : e[i] <= 0; if (i) { const lim = near ? [0, off] : [0]; for (const L of lim) if ((e[i - 1] - L) * (e[i] - L) < 0) { const q = P[i - 1].map((v, j) => lerp(v, p[j], (L - e[i - 1]) / (e[i] - e[i - 1]))); if (run) { run.pts.push(q); } else run = { pts: [q], i }, runs.push(run); if (L === off && cut > 0.02) discs.push(q); if (!inIt) run = null; } } if (inIt) { if (!run) runs.push((run = { pts: [], i })); run.pts.push(p); } else run = null; });
    for (const r of runs) if (r.pts.length > 1) { const p = r.pts.map(high), c = mix(bone, look.body, near ? 0.06 : 0.42); g.line(p, { stroke: look.edge, thick: 23 + 2.4 * g.px }).line(p, { stroke: shade(c, -0.3), thick: 23 }).line(p.map((q) => [q[0] - 1, q[1] - 3.5]), { stroke: c, thick: 13 }).line(p.map((q) => [q[0] - 2, q[1] - 6]), { stroke: shade(c, 0.35), thick: 3.4, alpha: 0.75 }); }
    for (const q of discs) { const p = high(q); g.ellipse(p, 13, 20, { fill: bone, stroke: look.edge, width: 1.3 }).ellipse(p, 8, 14.5, { fill: mix(bone, look.muscle, 0.55) }); for (let j = 0; j < 9; j++) g.dot([p[0] + 5 * (hash(j, k) * 2 - 1), p[1] + 10 * (hash(j, k + 20) * 2 - 1)], 1.1, shade(bone, 0.1)); }
  } }); };
  const plane = (pts) => pts.map(([y, z]) => flat(y, z));
  const sag = s.yaw > 0.4 && s.torso > 0.01;
  // the body from the side, in the plane of the cut: it is edge on when we face the person and opens as we walk around
  let cavity, S0;
  if (sag) {
    const now = range(41, (i) => (i < 21 ? at(1 - i / 20, -Math.PI / 2) : at((i - 20) / 20, Math.PI / 2))), S = surface(0), was = range(41, (i) => (i < 21 ? S(1 - i / 20, -Math.PI / 2) : S((i - 20) / 20, Math.PI / 2)));
    let lost = 0; for (let i = 1; i < 41; i++) lost += ((was[i][2] - now[i][2] + was[i - 1][2] - now[i - 1][2]) / 2) * (now[i][1] - now[i - 1][1]);
    const swell = lost / 330, belly = (z) => -swell * Math.sin(Math.PI * clamp((-330 - z) / 660)) ** 2; S0 = now;
    const skin = (b) => through([[-150, 1300], [-140, 760], [-134, 600], [-190, 500], [-292, 330], [-362, 120], [-376, -40], [-356, -210], [-344, -340], [-352, -500], [-362, -660], [-352, -820], [-322, -980], [-300, -1300], [-300, -2300]], 6).map(([y, z]) => [y + b * belly(z), z]), skinF = skin(1);
    const skinB = through([[384, -2300], [384, -1300], [402, -1060], [350, -880], [288, -700], [282, -560], [330, -330], [380, -40], [388, 200], [330, 420], [210, 560], [164, 760], [164, 1300]], 6);
    wax(g, plane([...skinF, ...skinB]), look.body, { depth: 30, steps: 4, width: 1.4 }); g.line(plane(skinF), { stroke: shade(look.body, 0.42), width: 2 });
    if (s.room > 0.01 && fill > 0.02) g.line(plane(skin(0).filter((p) => p[1] < -300 && p[1] > -1010)), { stroke: look.ink, width: 2, dash: [7, 6], alpha: 0.85 * s.room * phase(fill, 0, 0.15) }); cavity = { now, wall: (z) => -308 + belly(z) - (z < -380 ? 6 : 0), back: (z) => 168 - 26 * smooth((-300 - z) / 300) + 60 * smooth((-760 - z) / 240) };
  }
  if (s.cage > 0.01) { const o = w.p([0, 262, 0]); const wide = sag ? front : lerp(0.72, 1, front); if (wide > 0.03) g.with({ at: [o[0], o[1] - up], scale: [wide, 1] }, () => spine(g, look, { y0: -640, y1: 700, dim: 0.34 }));
    if (sag) for (let z = 620; z > -1300; z -= 75) { const c = mix(bone, look.body, 0.3), v = (P) => wax(g, plane(through(P, 4, true).map(([y, q]) => [y, z + q])), c, { depth: 9 * side, width: 1.1 }); v([[262, 4], [310, -6], [352, -34], [360, -52], [340, -52], [300, -36], [262, -34]]); v([[196, 26], [230, 22], [266, 27], [262, 0], [267, -28], [230, -23], [195, -27], [200, 0]]); } }
  rib(false);
  // the sheet
  const items = [], cutM = [], cutT = [], warm = mix(look.muscle, look.blood, 0.26 * clamp(fill)), tend = mix(bone, look.muscle, 0.1);
  const RHO = (j, i) => { const e = leaf(TAU * (i / NA)); return j <= NT ? (e * j) / NT : lerp(e, 1, (j - NT) / NM); }, G = range(NT + NM + 1, (j) => range(NA, (i) => at(RHO(j, i), TAU * (i / NA)))), sees = (p) => p[0] * eye[0] + p[1] * eye[1] + p[2] * eye[2];
  for (let j = 0; j < NT + NM; j++) for (let i = 0; i < NA; i++) {
    const k = (i + 1) % NA, Q = [G[j][i], G[j][k], G[j + 1][k], G[j + 1][i]], e = Q.map((p) => dot2(p, n) - off); if (e.every((v) => v > 0)) continue;
    const mus = j >= NT, a = [Q[2][0] - Q[0][0], Q[2][1] - Q[0][1], Q[2][2] - Q[0][2]], b = [Q[3][0] - Q[1][0], Q[3][1] - Q[1][1], Q[3][2] - Q[1][2]]; let N = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...N) || 1, mid = [0, 1, 2].map((q) => (Q[0][q] + Q[1][q] + Q[2][q] + Q[3][q]) / 4); N = N.map((v) => v / l); if (N[2] < 0 || (Math.abs(N[2]) < 0.05 && dot2(N, mid) < 0)) N = N.map((v) => -v);
    const out = sees(N) > 0; let P = Q;
    if (e.some((v) => v > 0)) { P = []; const seg = []; Q.forEach((p, q) => { const r = (q + 1) % 4; if (e[q] <= 0) P.push(p); if (e[q] > 0 !== e[r] > 0) { const x = p.map((v, d) => lerp(v, Q[r][d], e[q] / (e[q] - e[r]))); P.push(x); seg.push(x); } }); if (seg.length > 1) (mus ? cutM : cutT).push(seg); }
    const base = mus ? shade(warm, -0.16 + 0.2 * hash(i, 3)) : shade(tend, -0.05 + 0.07 * hash(i * 7 + (j >> 1), 5)), c = out ? w.tone(N, base, mus ? 0.1 : 0.16) : shade(w.tone(N.map((v) => -v), base), -0.34);
    items.push({ d: sees(mid), f: () => { const q = P.map(w.p); g.poly(q, { fill: c, stroke: c, width: 0.8 }); if (P === Q) { const v = q.map((_, r) => q[r]); g.line([v[0], v[3]], { stroke: shade(c, -0.42), width: 0.8, alpha: mus ? 0.7 : 0.28 }); if (mus) g.line([[lerp(v[0][0], v[1][0], 0.5), lerp(v[0][1], v[1][1], 0.5)], [lerp(v[3][0], v[2][0], 0.5), lerp(v[3][1], v[2][1], 0.5)]], { stroke: out ? shade(c, 0.24) : shade(c, -0.2), width: 0.8, alpha: 0.6 }); if (j === NT) g.line([v[0], v[1]], { stroke: shade(bone, -0.1), width: 2, alpha: 0.7 }); } } });
  }
  // three holes: the big vein through the tendon, the food pipe through the muscle, the aorta behind it all
  for (const [r, th, dr, da] of [[0.29, Math.PI - 0.8, 0.062, 0.25], [0.6, 1.32, 0.085, 0.09]]) { const ring = (k, o = 0) => range(28, (i) => { const p = at(r + dr * k * Math.cos((i / 28) * TAU), th + da * k * Math.sin((i / 28) * TAU)); return [p[0], p[1], p[2] + o]; }), mid = at(r, th); if (dot2(mid, n) < off) items.push({ d: sees(mid) + 26, f: () => g.poly(ring(1.3).map(w.p), { fill: shade(r < 0.5 ? tend : warm, 0.2), stroke: look.edge, width: 0.9 }).poly(ring(1).map(w.p), { fill: look.deep, stroke: shade(warm, -0.6), width: 1 }) }); }
  // the tendon that binds the edge to the ribs: a cord with a fringe of short fibers
  range(NA, (i) => { const th = TAU * (i / NA), p = at(1, th), n1 = at(1, TAU * ((i + 1) / NA)); if (dot2(p, n) > off || dot2(n1, n) > off) return; const c = mix(shade(bone, -0.22), shade(bone, 0.3), s.hold); items.push({ d: sees(p) + (dot2(p, n) > 0 ? 20 : -20), f: () => { const a = w.p(p), b = w.p(n1);
    const fr = phase(dot2(p, n), 30, 150); if (fr > 0.02) g.line([0, 0.33, 0.67].map((k) => { const m = (d) => lerp(p[d], n1[d], k), l = fr * (5 + 16 * hash(i * 3 + Math.round(k * 3), 9)); return [w.p([m(0), m(1), m(2)]), w.p([m(0) * 1.012, m(1) * 1.02, m(2) - l])]; }), { stroke: mix(c, look.muscle, 0.35 * (1 - s.hold)), thick: 2.6, cap: "round" }); const v = [(b[0] - a[0]) * 0.16, (b[1] - a[1]) * 0.16], A = [a[0] - v[0], a[1] - v[1]], B = [b[0] + v[0], b[1] + v[1]]; g.line([a, b], { stroke: look.edge, thick: 11 + 5 * s.hold + 2.4 * g.px, cap: "butt" }).line([A, B], { stroke: shade(c, -0.2), thick: 11 + 5 * s.hold, cap: "butt" }).line([[A[0], A[1] - 2], [B[0], B[1] - 2]], { stroke: shade(c, 0.12), thick: 5 + 5 * s.hold, cap: "butt" }); } }); });
  items.sort((a, b) => a.d - b.d).forEach((q) => q.f());
  if (sag) {
    const { now, wall, back } = cavity, zAt = (y) => { let i = 1; while (i < now.length - 1 && now[i][1] < y) i++; const [a, b] = [now[i - 1], now[i]]; return lerp(a[2], b[2], clamp((y - a[1]) / (b[1] - a[1] || 1))); };
    // the lung, resting on the sheet
    const foot = range(25, (i) => { const y = lerp(-284, 196, i / 24); return [y, zAt(y) + 11]; }), top = through([[206, -330], [226, -120], [230, 120], [190, 320], [110, 440], [20, 486], [-70, 440], [-170, 300], [-250, 110], [-288, -80], [-292, -230]], 6).map(([y, z]) => [y, Math.max(z, zAt(y) + 11)]), pink = mix(lungColor(look), look.body, 0.12);
    wax(g, plane([...foot, ...top]), pink, { depth: 40 * side, steps: 5, width: 1.3 });
    g.line(plane(through([[150, 340], [60, 160], [-60, -20], [-190, -190]], 8).map(([y, z]) => [y, Math.max(z, zAt(y) + 14)])), { stroke: shade(pink, -0.5), width: 1.6, alpha: 0.8 });
    // liver and stomach right under it, then the gut: soft, but it cannot be squashed smaller, so what the sheet pushes down comes out in front
    const room = (a, b) => { const z0 = zAt(lerp(-250, 150, a)) - 20, z = lerp(z0, -1240, b); return [lerp(wall(z) + 6, back(z) - 8, a), z]; }, shape = (P, c, o) => wax(g, plane(through(P, 7, true).map(([a, b]) => room(clamp(a), Math.max(0, b * 0.77)))), c, { depth: o * side, steps: 4, width: 1.3 });
    g.poly(plane([...range(21, (i) => room(i / 20, 0.02)), ...range(21, (i) => room(1, 0.02 + (i / 20) * 0.98)), ...range(21, (i) => room(0, 1 - (i / 20) * 0.98))]), { fill: mix(look.deep, look.body, 0.35), stroke: look.edge, width: 1 });
    // one long tube, folded back and forth
    const gut = mix(look.muscle, bone, 0.34), rows = 9, G = range(rows * 24, (i) => { const r = Math.floor(i / 24), q = (i % 24) / 23, u = r % 2 ? 1 - q : q; return [lerp(0.09, 0.91, 0.5 - 0.5 * Math.cos(Math.PI * lerp(0.06, 0.94, u))), 0.366 + r * 0.0685 + 0.015 * Math.sin(u * 9 + r * 2.1) + 0.012 * (q - 0.5)]; }), R = 41, line = through(G.filter((_, i) => i % 3 === 0 || i % 24 === 23).map(([a, b]) => room(a, b)), 4);
    g.line(plane(line), { stroke: look.edge, thick: 2 * R * side + 3 * g.px, cap: "round", join: "round" }); for (const [k, o, c] of [[1, 0, shade(gut, -0.34)], [0.86, 3, shade(gut, -0.1)], [0.62, 7, shade(gut, 0.08)], [0.26, 14, shade(gut, 0.3)]]) g.line(plane(line.map((p) => [p[0] - o, p[1] + o])), { stroke: c, thick: 2 * R * k * side, cap: "round", join: "round" });
    shape([[0.5, 0.33], [0.64, 0.25], [0.8, 0.12], [0.95, 0.09], [1, 0.22], [0.93, 0.36], [0.74, 0.43], [0.55, 0.42]], mix(look.muscle, bone, 0.14), 22);
    shape([[0.0, 0.05], [0.2, 0], [0.5, 0], [0.76, 0], [0.9, 0.035], [0.84, 0.13], [0.66, 0.22], [0.42, 0.29], [0.2, 0.39], [0.04, 0.43], [0, 0.26]], shade(mix(look.muscle, look.spent, 0.5), -0.3), 26);
    const br = [[-12, 380], [14, 372], [8, 200], [10, 0], [8, -190], [4, -280], [-8, -270], [-12, -120], [-13, 100], [-10, 300]]; wax(g, plane(through(br, 5, true).map(([y, z]) => [breastY(z) - 8 + y - 8 * fill, z + 12 * fill])), mix(bone, look.body, 0.08), { depth: 6 * side, width: 1.2 });
  }
  if (s.lung > 0.01 && front > 0.05) { const o = w.p([0, 0, 0]); const wide = smooth(clamp((front - 0.42) / 0.58)); if (wide > 0.004) g.with({ at: [o[0], o[1] - (1 - s.lung) * 1500], scale: [wide, 1], alpha: clamp(wide / 0.05) }, () => { lungs(g, look, { fill }); air(g, look, fill); }); }
  // the cut edge
  if (cutM.length + cutT.length) {
    const now = lineAt(fill), len = (L) => L.reduce((q, p, i) => (i ? q + Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1], p[2] - L[i - 1][2]) : 0), 0), th = 21 * (cut > 0.98 ? len(lineAt(0)) / len(now) : 1), M = cutM.map((q) => q.map(w.p)), T = cutT.map((q) => q.map(w.p)), all = [...M, ...T]; if (cut > 0.995) { const S = (a, r0, r1) => range(31, (i) => w.p(at(lerp(r0, r1, i / 30), a))), l0 = leaf(mod(a0, TAU)), l1 = leaf(mod(a0 + Math.PI, TAU)); M.length = T.length = all.length = 0; M.push(S(a0, l0, 1), S(a0 + Math.PI, l1, 1)); T.push([...S(a0, 0, l0).reverse(), ...S(a0 + Math.PI, 0, l1).slice(1)]); all.push(...M, ...T); }
    if (s.room > 0.01 && Math.abs(fill) > 0.01) { const was = lineAt(0).map(w.p); g.poly([...was, ...now.map(w.p).reverse()], { fill: look.ink, alpha: 0.2 * s.room }); g.line(was, { stroke: look.ink, width: 2, dash: [7, 6], alpha: 0.85 * s.room * phase(Math.abs(fill), 0, 0.15) }); }
    g.line(all, { stroke: look.edge, thick: th + 2.6 * g.px }); g.line(M, { stroke: shade(warm, -0.12), thick: th }).line(T, { stroke: shade(tend, -0.14), thick: th }); g.line(M, { stroke: shade(warm, 0.3), thick: th * 0.42 }).line(T, { stroke: shade(tend, 0.25), thick: th * 0.42 });
  }
  rib(true);
  if (s.cage > 0.01 && front > 0.02) { let P = STERNUM.map(([x, y, z]) => [x, y - 8 * fill, z + 12 * fill]), e = P.map((p) => dot2(p, n) - off); if (e.some((v) => v > 0)) { const q = []; P.forEach((p, i) => { const r = (i + 1) % P.length; if (e[i] <= 0) q.push(p); if (e[i] > 0 !== e[r] > 0) q.push(p.map((v, d) => lerp(v, P[r][d], e[i] / (e[i] - e[r])))); }); P = q; } if (P.length > 3) wax(g, P.map(high), mix(bone, look.body, 0.05), { depth: 9, width: 1.3 }); }
  return w;
}

/** The windpipe cut open from the front, with a little air in it. Where the air is depends only on how full the lungs are, so it runs in and out with the dome. */
const PIPES = [[[0, -1500], [0, -480], [2, -262], [44, -212], [128, -168]], [[0, -1500], [0, -480], [2, -262], [-42, -212], [-122, -168]]].map((p) => track(through(p, 14)));
function air(g, look, fill) {
  const c = mix(look.bone, look.muscle, 0.14), up = [[0, -1500], [0, -738]];
  g.line(up, { stroke: look.edge, thick: 54 + 2.4 * g.px, cap: "butt" }).line(up, { stroke: shade(c, -0.3), thick: 54, cap: "butt" });
  g.line(range(45, (i) => range(9, (k) => { const v = k / 4 - 1; return [27 * v, -1492 + i * 17 + 5 * (1 - v * v)]; })), { stroke: c, thick: 10, cap: "butt" });
  const ways = PIPES.map((T) => range(60, (i) => T.at(T.L - 1210 + (i / 59) * 1186).p));
  g.line(ways, { stroke: look.edge, thick: 21 + 2.2 * g.px, cap: "round" }).line(ways, { stroke: look.deep, thick: 21, cap: "round" });
  const L = PIPES[0].L, N = 46, run = 1190; for (let i = 0; i < N; i++) { const T = PIPES[i % 2], d = mod((i / N) * run + fill * 520, run), q = T.at(T.L - run + d - 6), k = clamp((run - d) / 34); g.circle(add(q.p, [6 * spread(i, 41), 0]), 5.2 * (0.8 + 0.4 * hash(i, 42)) * k, { fill: mix(look.vein, look.ink, 0.62) }); }
}
