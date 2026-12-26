// The coiled shell of the inner ear, its strip, and the ripple a note makes in it. 40 units are a millimeter.
import { TAU, add, clamp, lerp, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

export const LONG = 1400, CELLS = 88; // the strip, 35 mm, and how many of its 3,500 listening cells are drawn
// ---- Greenwood's map of the human ear: which note belongs to which place, counted in millimeters from the far end ------------------
export const hz = (mm) => 165.4 * (10 ** ((2.1 * mm) / 35) - 0.88);
export const placeOf = (f) => (35 * Math.log10(f / 165.4 + 0.88)) / 2.1;
/** The page's x of key k of a piano (0 is the lowest A). */
export const keyX = (k) => -LONG * (1 - placeOf(27.5 * 2 ** (k / 12)) / 35);
const dark = (k) => [1, 4, 6, 9, 11].includes(((k % 12) + 12) % 12), WHITE = range(88, (k) => k).filter((k) => !dark(k));
export const KEYS = {
  white: WHITE.map((k, i) => ({ k, x0: keyX(i ? (k + WHITE[i - 1]) / 2 : -0.7), x1: keyX(i < WHITE.length - 1 ? (k + WHITE[i + 1]) / 2 : 87.9) })),
  black: range(88, (k) => k).filter(dark).map((k) => ({ k, x0: keyX(k - 0.32), x1: keyX(k + 0.32) })),
};

// ---- The ripple --------------------------------------------------------------------------------------------------------------------
// A wave in the liquid over a strip that gets looser along the way. At each place the strip has its own note. The wave slows down and grows
// as it gets near the place that shares its note, and dies just past it (the long-wave model of the inner ear, solved with WKB).
const BETA = 30, LOSS = 0.24, NU = 700, known = new Map();
function table(mm) {
  const key = Math.round(mm * 200); if (known.has(key)) return known.get(key); if (known.size > 300) known.clear();
  const f = hz(mm), swing = [], phase = []; let re = 0, im = 0, top = 0, peak = 0;
  for (let i = 0; i <= NU; i++) {
    const own = Math.max(4, hz(35 * (1 - i / NU))), r = f / own, a = 1 - r * r, b = LOSS * r, m = Math.hypot(a, b) ** -0.5, w = -Math.atan2(b, a) / 2, kr = BETA * r * m * Math.cos(w), ki = BETA * r * m * Math.sin(w);
    re += kr / NU; im += ki / NU; const e = Math.hypot(kr, ki) ** 1.5 * Math.exp(im); swing.push(e); phase.push(re); if (e > top) [top, peak] = [e, i];
  }
  const out = { swing: swing.map((e) => e / top), phase, off: peak / NU - (1 - mm / 35) }; known.set(key, out); return out;
}
/** The ripple of the note that belongs mm millimeters from the far end. come: 0 to 1, how far it has run in from the door. */
export function ripple(mm, come) {
  const T = table(mm), front = come * 1.35, pick = (list, u) => { const v = clamp((u + T.off) * NU, 0, NU - 0.001), i = Math.floor(v); return lerp(list[i], list[i + 1], v - i); };
  const gate = (u) => (1 - smooth(clamp((u - front + 0.16) / 0.16))) * smooth(clamp(u * 60)) * smooth(clamp((0.99 - u) * 45)) * clamp(come * 2), swing = (u) => pick(T.swing, u) * gate(u), phase = (u) => pick(T.phase, u);
  // angle: how far the knocking has turned. At `crest` the hill stands at its highest
  return { swing, phase, crest: phase(1 - mm / 35), at: (u, angle) => swing(u) * Math.cos(angle - phase(u)) };
}

// ---- Looking at it from an angle ----------------------------------------------------------------------------------------------------
export const PIVOT = [-LONG * (1 - placeOf(523.25) / 35), 66, 0]; // the picture turns around one place on the strip, where the camera goes close
/** yaw turns the strip on the table, pitch 90 looks straight down. The pivot is always the origin of the page. */
export function camera(yaw, pitch) {
  const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const page = ([x, y, z]) => { const X = x * ca - y * sa, Y = x * sa + y * ca; return [X, z * cb + Y * sb, z * sb - Y * cb]; }; // right, up, toward us
  return { page, p: ([x, y, z]) => { const q = page([x - PIVOT[0], y - PIVOT[1], z]); return [q[0], -q[1]]; }, near: (p) => page(p)[2], faces: (n) => page(n)[2] > 0.02, lit: (n) => { const [x, y, z] = page(n); return clamp(0.3 + 0.72 * (-0.5 * x + 0.62 * y + 0.6 * z), 0, 1) + 0.22 * Math.max(0, -0.28 * x + 0.35 * y + 0.895 * z) ** 26; } };
}
const ramps = new Map();
/** The shades of one material. tones(color, look)(light) with light from 0 to 1.2. */
export function tones(color, look) {
  if (!ramps.has(color)) { if (ramps.size > 80) ramps.clear(); const lo = mix(shade(color, -0.62), look.ground, 0.35), hi = shade(color, 0.42); ramps.set(color, range(481, (i) => { const v = (i / 480) * 1.22; return v < 0.72 ? mix(lo, color, v / 0.72) : mix(color, hi, (v - 0.72) / 0.5); })); }
  const list = ramps.get(color); return (v) => list[Math.round(clamp(v / 1.22) * 480)];
}

// ---- The shell ----------------------------------------------------------------------------------------------------------------------
const BEND = 143, TIGHT = 0.72, RISE = 170; // radius at the door, how much of it is gone at the tip (2.75 turns in all), how high the tip stands
/** The coil, wound up (roll 0), rolling out along the table like a carpet, or straight (roll 1). Everything hangs from its outer edge. */
export function coil(g, look, cam, s) {
  // while it is round it is cut into twice as many slices, so that the light runs smoothly over it
  const fine = s.roll < 1 || s.hull > 0 ? 2 : 1, SEG = 312 * fine, front = lerp(-0.13, 1.02, s.roll), P = []; let phi = Math.PI, x = 0, y = 0, z = 0;
  for (let i = 0; i <= SEG; i++) {
    const u = i / SEG, c = smooth(clamp((u - front) / 0.13)), end = u > 0.965 ? Math.sqrt(Math.max(lerp(0.02, 0.003, c), 1 - ((u - 0.965) / 0.035) ** 2)) : 1, full = lerp(2.1 + 0.9 * u, 1, c) * (80 - 40 * u) + 30 * Math.exp(-((u / 0.035) ** 2)), D = full * end, N = [Math.sin(phi), -Math.cos(phi), 0], tuck = (c * (full - D)) / 2, wide = lerp(3, 1, c);
    P.push({ u, at: [x + N[0] * tuck, y + N[1] * tuck, z], N, T: [Math.cos(phi), Math.sin(phi)], D, m: wide * 3 * end, b: wide * (6.5 + 26 * u) * end });
    phi -= (c * LONG) / (BEND * (1 - TIGHT * u)) / SEG; x += (Math.cos(phi) * LONG) / SEG; y += (Math.sin(phi) * LONG) / SEG; z += (RISE * c) / SEG;
  }
  const bone = tones(mix(look.bone, look.muscle, 0.13), look), skin = tones(mix(look.bone, look.muscle, 0.5), look), flat = cam.lit([0, 0, 1]), on = (q, d, up = 0) => cam.p([q.at[0] + q.N[0] * d, q.at[1] + q.N[1] * d, q.at[2] + up]);
  const facing = (c) => (Math.atan2(cam.near([0, 0, 1]), cam.near(c.N)) * 180) / Math.PI;
  /** Part of the round wall between two slices, from angle a0 to a1 (0 the inner side, 90 the top, 180 the outer side), lit across. */
  const band = (p, q, top, lift, seam, ahead) => {
    const F = facing(p), G = F + ((((facing(q) - F + 180) % 360) + 360) % 360) - 180, span = (f) => (top === "all" ? [f - 90, f + 90] : top ? [Math.max(0, f - 90), Math.min(180, f + 90)] : f < 90 ? [f - 90, 0] : [180, f + 90]);
    if (!top && F < 90 !== G < 90) return;
    const spot = (c, a) => { const r = (a * Math.PI) / 180, k = Math.cos(r), n = Math.sin(r), o = c.D / 2; return cam.p([c.at[0] + c.N[0] * o * (1 + k), c.at[1] + c.N[1] * o * (1 + k), c.at[2] + o * n + lift]); }, [a0, a1] = span(F), [b0, b1] = span(G), lo = spot(p, a0), hi = spot(p, a1), lo2 = spot(q, b0), hi2 = spot(q, b1);
    const A = cam.p([p.at[0] + (p.N[0] * p.D) / 2, p.at[1] + (p.N[1] * p.D) / 2, p.at[2]]), Z = cam.p([q.at[0] + (q.N[0] * q.D) / 2, q.at[1] + (q.N[1] * q.D) / 2, q.at[2]]), go = Math.hypot(Z[0] - A[0], Z[1] - A[1]) || 1, w = [(Z[0] - A[0]) / go, (Z[1] - A[1]) / go];
    // light runs square across the tube, so that neighboring slices join without a step
    const cross = [-w[1], w[0]], tall = ((hi[0] - lo[0] + hi2[0] - lo2[0]) * cross[0] + (hi[1] - lo[1] + hi2[1] - lo2[1]) * cross[1]) / 2; if (Math.abs(tall) < 0.05) return;
    const si = 0.96 * clamp((p.u - 0.965) / 0.035), co = Math.sqrt(1 - si * si), base = [(lo[0] + lo2[0]) / 2, (lo[1] + lo2[1]) / 2], stops = range(9, (i) => { const a = lerp(a0, a1, i / 8), e0 = spot(p, a), e1 = spot(q, lerp(b0, b1, i / 8)), e = [(e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2], r = (a * Math.PI) / 180, k = Math.cos(r); return [clamp(((e[0] - base[0]) * cross[0] + (e[1] - base[1]) * cross[1]) / tall), bone(cam.lit([p.N[0] * k * co + p.T[0] * si, p.N[1] * k * co + p.T[1] * si, Math.sin(r) * co]))]; }), e = [lo2[0] - lo[0], lo2[1] - lo[1]], h = [hi2[0] - hi[0], hi2[1] - hi[1]], f = 0.9 * g.px;
    // the outside edge is dark, and so is the cut where the top comes off
    const rim = (a, b, v, cutHere, away) => { const k = (v[0] * w[0] + v[1] * w[1]) / go, al = cutHere ? seam : 1, o = [cross[0] * away, cross[1] * away]; if (al < 0.01) return; if (top && p.u > 0.955) tip.push([add(a, o), add(b, o), al]); else if (k > 0.12) g.line([add(a, o), add([b[0] + v[0] * 0.05, b[1] + v[1] * 0.05], o)], { stroke: look.edge, width: 1.7, cap: "butt", alpha: al }); }, out = Math.sign(tall) * 0.7 * g.px; rim(lo, lo2, e, top !== "all" && (top ? F < 90 : F >= 90), -out); rim(hi, hi2, h, top !== "all" && (top ? F > 90 : F < 90), out);
    if (top && q.u === 1 && tip.length) tip.push([tip.at(-1)[1], tip.at(-2)[1], tip.at(-1)[2]]); // the two sides meet
    // a slice also reaches under any neighbor painted after it, because a browser now and then drops a sliver this thin
    const past = (a, b, k) => [b[0] + 0.9 * k * (b[0] - a[0]), b[1] + 0.9 * k * (b[1] - a[1])], [back, on2] = ahead && p.u < 0.955 ? ahead : [0, 0];
    g.poly([past(lo2, lo, back), past(hi2, hi, back), on2 ? past(hi, hi2, on2) : add(hi2, w, f), on2 ? past(lo, lo2, on2) : add(lo2, w, f)], { fill: g.linear(base, [base[0] + cross[0] * tall, base[1] + cross[1] * tall], stops.sort((x, y) => x[0] - y[0])) });
  };
  const deck = (p, q, i) => {
    for (const [a, b, c] of [[(o) => o.m + o.b, (o) => o.D, bone(flat * 0.96)], [(o) => o.m, (o) => o.m + o.b, skin(flat)], [() => 0, (o) => o.m, bone(flat)]]) { const A = on(p, a(p)), B = on(p, b(p)), c2 = on(q, b(q)), d2 = on(q, a(q)), e = [d2[0] - A[0], d2[1] - A[1]], f = (0.8 * g.px) / (Math.hypot(...e) || 1); g.poly([A, B, [c2[0] + e[0] * f, c2[1] + e[1] * f], [d2[0] + e[0] * f, d2[1] + e[1] * f]], { fill: c }); g.line([[A, d2], [B, c2]], { stroke: look.edge, width: 1.1 }); }
    if (i % (3 * fine) === 0) g.line([on(p, p.m + p.b + 2), on(p, p.D - 2)], { stroke: look.edge, width: 0.8, alpha: 0.2 });
    if (i % (3 * fine) === 0) g.line([on(p, p.m), on(p, p.m + p.b)], { stroke: look.edge, width: 0.8, alpha: 0.34 });
    const k = Math.ceil((i / SEG) * CELLS - 0.5); if ((k + 0.5) / CELLS < (i + 1) / SEG && k < CELLS - 1) { const c = on(p, p.m + p.b * 0.62); g.circle([c[0], c[1] - 0.22 * p.m], 0.344 * p.m, { fill: mix(look.bone, look.muscle, 0.18), stroke: look.edge, width: 0.8 }); }
  };
  const tip = []; // the outline of the round end, which goes on after its slices
  // each turn lies on the one before it, so a slice further along the coil is painted later
  const depth = (i, up = 0) => 200 * P[i].u + cam.near([P[i].at[0] + (P[i].N[0] * P[i].D) / 2, P[i].at[1] + (P[i].N[1] * P[i].D) / 2, P[i].at[2] + up]);
  const cap = (lift) => { if (!cam.faces([1, 0, 0])) return; const r = P[0].D / 2; g.poly(range(48, (i) => (i / 48) * TAU).map((a) => cam.p([0, r + r * Math.cos(a), r * Math.sin(a) + lift])), { fill: bone(cam.lit([1, 0, 0])), stroke: look.edge, width: 1.6 }); }, lift = 1700 * smooth(s.lid) ** 1.7;
  return {
    D0: P[0].D,
    /** The strip at u: how far in from the outer edge it starts, its width, and the width of the whole shell there. */
    at: (u) => { const v = clamp(u) * SEG, i = Math.min(SEG - 1, Math.floor(v)), f = v - i, a = P[i], b = P[i + 1]; return { m: lerp(a.m, b.m, f), b: lerp(a.b, b.b, f), D: lerp(a.D, b.D, f) }; },
    /** Every piece from the back to the front: the lower half with the strip on it, and the top half, wherever it has risen to. front(): what stands before the door. */
    wound(before) {
      // far: the order of painting. ahead: how many neighbors on each side, up to three, are painted after this slice
      const seam = clamp(s.lid * 14), list = [], far = range(SEG, (i) => depth(i)); for (let i = 0; i < SEG; i++) { const ahead = [-1, 1].map((m) => { let k = 0; while (k < 3 && far[i + m * (k + 1)] > far[i]) k++; return k; }); if (s.lid <= 0) { list.push([far[i], () => band(P[i], P[i + 1], "all", 0, 0, ahead)]); continue; } list.push([far[i], () => { band(P[i], P[i + 1], false, 0, seam, ahead); deck(P[i], P[i + 1], i); }]); if (s.lid < 0.999) list.push([depth(i, lift) + lift + 3, () => band(P[i], P[i + 1], true, lift, seam, ahead)]); }
      list.push([depth(0) + 4, () => { cap(0); before(); }]); list.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
      if (tip.length) g.line(tip.map(([a, b]) => [a, b]), { stroke: look.edge, width: 1.7, cap: "round", alpha: tip[0][2] });
    },
    shelf() { const q = P.filter((_, i) => i % 2 === 0 || i > SEG - 9), hole = q.map((o) => on(o, o.m)).reverse(); g.poly([...q.map((o) => on(o, o.D)), ...hole], { fill: bone(flat * 0.96), stroke: look.edge, width: 1.4 }); g.line(P.filter((_, i) => i % (3 * fine) === 0).map((p) => [on(p, p.m + p.b + 2), on(p, p.D - 2)]), { stroke: look.edge, width: 0.8, alpha: 0.2 }); g.poly([...q.map((o) => on(o, o.m + o.b)), ...hole], { fill: look.deep }); },
    rim() { const q = P.filter((_, i) => i % 3 === 0 || i > SEG - 9), a = q.map((o) => on(o, 0)); if (s.hull < 0.999) g.poly([...a, ...q.map((o) => on(o, 0, -13 * clamp((1 - s.hull) * 4))).reverse()], { fill: bone(cam.lit([0, -1, 0]) * 0.8), stroke: look.edge, width: 1.2 }); g.poly([...a, ...q.map((o) => on(o, o.m)).reverse()], { fill: bone(flat), stroke: look.edge, width: 1.1 }); },
    hull() { const drop = -900 * (1 - s.hull) ** 1.5; if (drop < -840) return; for (let i = 0; i < SEG; i++) band(P[i], P[i + 1], false, drop, 1); if (s.hull > 0.98) cap(0); },
  };
}
