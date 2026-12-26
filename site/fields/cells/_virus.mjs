// The bodies of the Virus page, all at one true scale: 1 unit = 1 nanometer.
// T4, a virus that attacks gut bacteria. Its head is worked out from the net of proteins it is folded from: steps of 3 and 1 across the net
// (13 to an end face, 20 to a side face), 14 nm from one protein ring to the next. That net folds up into a head 86 wide and 120 tall, as measured.
import { add, clamp, dist, hash, lerp, part, polar, range, smooth, spread, TAU, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

const A = 14, EDGE = Math.sqrt(13) * A, HR = EDGE / (2 * Math.sin(Math.PI / 5)), CAP = Math.sqrt(EDGE ** 2 - HR ** 2), SKEW = Math.PI / 5 + Math.asin((3 * A * A) / (2 * HR * HR) / (2 * Math.sin(Math.PI / 5)));
const MID = Math.sqrt(28 * A * A - 2 * HR * HR * (1 - Math.cos(SKEW))), YAW = 0.36; export const TALL = 2 * CAP + MID;
const low = (k) => { const a = YAW + (k * TAU) / 5; return [HR * Math.cos(a), HR * Math.sin(a), CAP]; }, high = (k) => { const a = YAW + (k * TAU) / 5 + SKEW; return [HR * Math.cos(a), HR * Math.sin(a), CAP + MID]; };
const face = (o, a, c, end) => {
  const u = a.map((v, i) => v - o[i]), w = c.map((v, i) => v - o[i]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const m = [0, 1, 2].map((i) => (o[i] + a[i] + c[i]) / 3 - (i === 2 ? TALL / 2 : 0)), s = Math.sign(n[0] * m[0] + n[1] * m[1] + n[2] * m[2]) / Math.hypot(...n); n = n.map((v) => v * s);
  const [c0, c1] = end ? [-1, 4] : [-2, 6], det = 3 * c1 - c0, rings = []; for (let i = -6; i < 7; i++) for (let j = -1; j < 8; j++) { const p = (i * c1 - j * c0) / det, q = (3 * j - i) / det; if (p > -1e-9 && q > -1e-9 && p + q < 1 + 1e-9) rings.push({ p: o.map((v, k) => v + u[k] * p + w[k] * q), five: Math.max(p, q, 1 - p - q) > 0.999 }); }
  return { v: [o, a, c], n, rings, z: m[2], flat: [o, a, c].map(([x, , z]) => [x, -z]), lit: -0.5 * n[0] - 0.55 * n[1] + 0.67 * n[2] };
};
const FACES = range(5, (k) => [face(low(k + 1), low(k), [0, 0, 0], 1), face(low(k), low(k + 1), high(k)), face(high(k + 1), high(k), low(k + 1)), face(high(k), high(k + 1), [0, 0, TALL], 1)]).flat().sort((a, b) => a.z - b.z);
export const RINGS = (() => { const seen = new Set(), out = []; for (const f of FACES) for (const r of f.rings) { const k = r.p.map((v) => Math.round(v)).join(); if (!seen.has(k)) { seen.add(k); out.push({ ...r, n: f.n }); } } return out; })();
const FRONT = FACES.filter((f) => f.n[1] < -0.01), BACK = FACES.filter((f) => f.n[1] >= -0.01), RF = RINGS.filter((r) => r.n[1] < -0.01);
const HULL = (() => { const P = FACES.flatMap((f) => f.flat).sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (Q) => { const h = []; for (const p of Q) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 1e-6) h.pop(); h.push(p); } return h.slice(0, -1); }; return [...half(P), ...half([...P].reverse())]; })();
const INNER = HULL.map(([x, y]) => [x * 0.9, -TALL / 2 + (y + TALL / 2) * 0.93]);
/** Left and right wall of the hollow inside the head, z up from the neck. */
const walls = (z) => { const xs = []; INNER.forEach((p, i) => { const q = INNER[(i + 1) % INNER.length]; if (p[1] > -z !== q[1] > -z) xs.push(p[0] + ((q[0] - p[0]) * (-z - p[1])) / (q[1] - p[1])); }); return xs.length > 1 ? [Math.min(...xs), Math.max(...xs)] : [0, 0]; };
const GAP = 2.72, ROWS = range(40, (i) => { const z = 6.2 + i * GAP, [l, r] = walls(z); return { z, l: l + 0.9, r: r - 0.9 }; });
export const CUT = -5; // where the coat is cut open to show what is inside
const left = (poly, c) => { const out = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = p[0] <= c, b = q[0] <= c; if (a) out.push(p); if (a !== b) out.push([c, p[1] + ((q[1] - p[1]) * (c - p[0])) / (q[0] - p[0])]); }); return out; };
const HALF = FRONT.map((f) => ({ ...f, flat: left(f.flat, CUT) }));

/** The colors of a virus. far: how much of what is behind it shows, for those deeper in the cell. */
export const paints = (look, back = look.jelly, far = 0) => { const k = (c) => (far ? mix(c, back, far) : c), gold = k(look.wheat); return { gold, tone: (f) => shade(gold, clamp(f.lit * 0.62 - 0.17, -0.36, 0.42)), hollow: k(mix(look.wheat, look.edge, 0.7)), rim: k(shade(look.wheat, -0.16)), red: k(look.line), deep: k(mix(look.line, look.edge, 0.42)), pale: k(mix(look.line, look.cream, 0.5)), sheath: k(mix(look.wheat, look.cream, 0.62)), base: k(mix(look.wheat, look.bark, 0.72)), leg: k(mix(look.bark, look.edge, 0.38)), back: k(mix(look.bark, look.edge, 0.68)), edge: k(look.edge) }; };

/** The thread wound up inside the head. fill: 1 all of it, 0 none. */
function spool(g, look, C, fill, from) {
  const n = fill * ROWS.length, m = Math.min(ROWS.length - 1, Math.floor(n)), px = g.px; if (n < 0.3) return;
  const sag = (r, x) => { const t = (x - r.l) / (r.r - r.l || 1); return [x, -r.z + 3.4 * 4 * t * (1 - t)]; }, rows = ROWS.slice(0, m + 1), top = rows.at(-1), body = [...rows.map((r) => [r.l, -r.z]), ...range(9, (i) => sag(top, lerp(top.l, top.r, i / 8))), ...[...rows].reverse().map((r) => [r.r, -r.z])];
  const size = GAP / px, k = part(size, 2.2, 3), bends = size > 6 ? 12 : 5; g.poly([[0, -3.5], ...body], { fill: mix(C.deep, C.red, 0.62 * (1 - k)) }); // from far off the coils run together
  if (k > 0) {
    const list = rows.map((r, i) => { const a = Math.max(r.l, from), b = i === m ? lerp(a, r.r, clamp(n - m)) : r.r; return b - a < 1 ? null : range(bends + 1, (j) => sag(r, lerp(a, b, j / bends))); }).filter(Boolean);
    g.line(list, { stroke: C.red, thick: 2.05, alpha: k }).line(list.map((l) => l.map(([x, y]) => [x - 0.2, y - 0.55])), { stroke: mix(C.red, look.cream, 0.5), thick: 0.42, alpha: k * 0.85 });
    const tw = part(size, 9, 15); if (tw > 0) { // close up it is a double helix, one turn every 3.6 nm
      const A = [], B = []; for (const [i, l] of list.entries()) { const r = rows[i], a = l[0][0], b = l.at(-1)[0], N = Math.ceil((b - a) / 0.42); A.push(range(N, (j) => { const x = a + ((b - a) * j) / N; return add(sag(r, x), [0, 0.8 * Math.cos((x * TAU) / 3.57 + i * 1.9)]); })); B.push(range(N, (j) => { const x = a + ((b - a) * j) / N; return add(sag(r, x), [0, 0.8 * Math.cos((x * TAU) / 3.57 + i * 1.9 + 2.5)]); })); }
      g.with({ alpha: tw }, () => { g.line(list, { stroke: mix(C.deep, C.red, 0.5), thick: 2.2 }); g.line(B, { stroke: C.edge, thick: 1.02 }).line(B, { stroke: C.pale, thick: 0.72 }).line(A, { stroke: C.edge, thick: 1.12 }).line(A, { stroke: C.red, thick: 0.84 }); });
    }
  }
  g.poly(body, { fill: g.linear([-40, 0], [40, 0], [[0, alpha(C.edge, 0)], [0.55, alpha(C.edge, 0)], [1, alpha(C.edge, 0.5)]]) });
}
/** The coat, neck at [0, 0]. cut: everything of the near side right of this is taken away. shell: 0 to 1, how many of its 20 faces are in place. */
function head(g, look, C, { cut = CUT, fill = 1, shell = 1, fine, rings = true }) {
  const px = g.px, open = cut < 46;
  if (shell < 1) {
    const put = (f, i, flat, fill) => { const q = smooth(part(shell * 24 - i, 0, 4)); if (q <= 0.01 || flat.length < 3) return; const m = [f.flat[0][0] + f.flat[1][0] + f.flat[2][0], f.flat[0][1] + f.flat[1][1] + f.flat[2][1]].map((v) => v / 3), d = unit([m[0], m[1] + TALL / 2]); g.with({ at: [d[0] * (1 - q) * 22, d[1] * (1 - q) * 22], alpha: part(q, 0, 0.35) }, () => g.poly(flat, { fill, stroke: C.edge, width: 0.9 })); };
    const dark = mix(C.hollow, C.gold, 0.42 * (1 - part(shell, 0.8, 1))); BACK.forEach((f) => put(f, FACES.indexOf(f), f.flat, dark)); const r = part(shell, 0.84, 1); if (r > 0) g.with({ alpha: r }, () => g.poly([...HULL, HULL[0], ...INNER, INNER[0]], { fill: C.rim, rule: "evenodd" })); HALF.forEach((f) => put(f, FACES.indexOf(f), f.flat, C.tone(f))); return;
  }
  if (open) { g.poly(HULL, { fill: C.rim }).poly(INNER, { fill: C.hollow }); if (fine) for (const f of BACK) g.poly(f.flat.map(([x, y]) => [x * 0.9, -TALL / 2 + (y + TALL / 2) * 0.93]), { fill: shade(C.hollow, clamp(-f.lit * 0.2, -0.1, 0.16)), stroke: C.edge, width: 0.6 }); spool(g, look, C, fill, cut - (fine ? 4 : 1)); }
  if (!fine) { for (const f of cut === CUT ? HALF : FRONT) { const flat = cut === CUT ? f.flat : left(f.flat, cut); if (flat.length > 2) g.poly(flat, { fill: C.tone(f), ...(g.px < 1.6 && { stroke: shade(C.gold, -0.42), width: 0.6 }) }); } if (open) g.line([[cut, -TALL + 5 + Math.abs(cut) * 0.62], [cut, -5 - Math.abs(cut) * 0.62]], { stroke: C.edge, width: 0.9 }); g.poly(HULL, { stroke: C.edge, width: 1.1 }); return; }
  const tooth = (y) => cut + (Math.abs(((y / A) % 2) - 1) * 2 - 1) * 3.4, saw = range(41, (i) => { const y = 6 + i * 3.5; return [tooth(y), -y + 8]; }), near = () => {
    for (const f of FRONT) g.poly(f.flat, { fill: C.tone(f), stroke: shade(C.gold, -0.42), width: 0.8 });
    const one = part(A / px, 9, 15), six = part(A / px, 21, 32), L = [-0.6, -0.8];
    if (one > 0 && rings) for (const { p: [x, , z], n, five } of RF) {
      if (open && x > cut + 9) continue; const c = [x, -z], tilt = Math.max(0.3, -n[1]), a = Math.atan2(-n[2], n[0]), lit = clamp((-0.5 * n[0] - 0.55 * n[1] + 0.67 * n[2]) * 0.62 - 0.17, -0.36, 0.42), col = shade(C.gold, lit), on = (r, q, d) => add(add(c, L, d), turn([r * Math.cos(q) * tilt, r * Math.sin(q)], a));
      g.with({ alpha: one }, () => { g.ellipse(add(c, L, -0.9), 6.5 * tilt, 6.5, { fill: shade(col, -0.32) }, a); if (six < 1) g.ellipse(c, 6 * tilt, 6, { fill: shade(col, 0.1) }, a).ellipse(add(c, L, 1.6), 2.8 * tilt, 2.8, { fill: shade(col, 0.42) }, a); });
      if (six > 0) g.with({ alpha: six }, () => { const N = five ? 5 : 6; for (let k = 0; k < N; k++) { const q = (k * TAU) / N + 0.28, p = on(4.1, q, 0); g.ellipse(p, 2.55 * tilt, 2.55, { fill: g.radial(add(p, L, 0.9), 3.1, [[0, shade(col, 0.42)], [0.5, shade(col, 0.1)], [1, shade(col, -0.26)]]), stroke: shade(C.gold, -0.55), width: 0.8 }, a); } g.ellipse(on(0, 0, 0.6), 1.9 * tilt, 1.9, { fill: shade(col, five ? -0.25 : 0.36), stroke: shade(C.gold, -0.5), width: 0.8 }, a); });
    }
  };
  if (open) g.with({ clip: HULL }, () => { g.line(saw.map(([x, y]) => [x + 2.2, y + 1.6]), { stroke: C.edge, thick: 5, alpha: 0.35 }); g.with({ clip: [[-80, 20], ...saw, [-80, -150]] }, near); g.line(saw.map(([x, y]) => [x + 1.2, y]), { stroke: shade(C.gold, 0.45), thick: 2.6, join: "round" }).line([saw, saw.map(([x, y]) => [x + 2.5, y])], { stroke: C.edge, width: 1 }); }); else g.with({ clip: HULL }, near);
  g.poly(HULL, { stroke: C.edge, width: 1.5 });
}
// ---- the tail: a hard tube in a sheath of 23 rings, six proteins to a ring. k: 0 stretched out, 1 squeezed shut
const SHEATH = 92.5; export const reach = (k) => 16 + lerp(SHEATH, 42, k), TUBE = 5 + SHEATH + 3;
function tail(g, look, C, { k = 0, made = 1, fine }) {
  const H = reach(k), L = lerp(SHEATH, 42, k), R = lerp(12, 16.5, k), w = lerp(26, 30.5, k), top = 5;
  if (TUBE > H - 4) { const tip = TUBE + 9 * (1 - part(k, 0.85, 1)); g.poly([[-4.8, H - 6], [4.8, H - 6], [4.8, TUBE], [1, tip], [-1, tip], [-4.8, TUBE]], { fill: g.linear([-5, 0], [5, 0], [[0, shade(C.leg, 0.45)], [0.3, shade(C.leg, 0.62)], [1, shade(C.leg, -0.2)]]), stroke: C.edge, width: 1.1 }); if (fine) g.line(range(11, (i) => [[-4.8, H + i * 4.06], [4.8, H + 1 + i * 4.06]]).filter(([a]) => a[1] < TUBE), { stroke: C.edge, width: 0.7, alpha: 0.5 }); }
  const show = L * made, y0 = top + L - show;
  if (show > 1) {
    if (fine) { const rise = L / 23, tw = (lerp(17.2, 32.9, k) * Math.PI) / 180, list = []; g.poly([[-R * 0.9, y0], [R * 0.9, y0], [R * 0.9, top + L], [-R * 0.9, top + L]], { fill: shade(C.sheath, -0.45) });
      for (let i = 22; i >= 0; i--) { const y = top + (i + 0.5) * rise; if (y < y0) break; for (let j = 0; j < 6; j++) { const a = (j * TAU) / 6 + i * tw, z = Math.sin(a); if (z > -0.25) list.push([R * 0.8 * Math.cos(a), y, z, i]); } }
      list.sort((a, b) => b[3] - a[3] || a[2] - b[2]); for (const [x, y, z] of list) { const s = -x / R, col = shade(C.sheath, s * 0.3 - 0.1 + z * 0.12); g.ellipse([x, y], lerp(3.6, 6.2, clamp(z)) * (R / 13), Math.max(2.5, rise * 0.72), { fill: g.linear([x - 3, y - 2.6], [x + 3, y + 2.6], [[0, shade(col, 0.4)], [0.5, col], [1, shade(col, -0.24)]]), stroke: C.edge, width: Math.min(0.8, (rise / g.px) * 0.2) }, 0.2); } }
    else g.rect(-R, y0, 2 * R, show, { fill: C.sheath, stroke: C.edge, width: 1 }).rect(R * 0.25, y0, R * 0.75, show, { fill: shade(C.sheath, -0.26) }).line(range(6, (i) => [[-R, top + (L * (i + 1)) / 7], [R, top + (L * (i + 1)) / 7 + 2]]).filter((l) => l[0][1] > y0), { stroke: C.edge, width: 0.7, alpha: 0.55 });
  }
  if (made > 0.94) g.with({ alpha: part(made, 0.94, 1) }, () => g.rect(-10, -1, 20, 6.5, { r: 2.5, fill: shade(C.base, 0.12), stroke: C.edge, width: 1 }));
  const b = H - 11, plate = [[-w * 0.42, b - 2], [w * 0.42, b - 2], [w * 0.8, b + 2], [w, b + 6], [w * 0.94, H - 1], [w * 0.5, H], [-w * 0.5, H], [-w * 0.94, H - 1], [-w, b + 6], [-w * 0.8, b + 2]];
  g.poly(plate, { fill: g.linear([-w, b], [w * 0.6, H], [[0, shade(C.base, 0.3)], [0.5, C.base], [1, shade(C.base, -0.3)]]), stroke: C.edge, width: 1.2 });
  if (fine) g.line([-0.62, -0.18, 0.3, 0.74].map((u) => [[w * u * 0.62, b - 1], [w * u, b + 5.5], [w * u * 0.95, H]]), { stroke: C.edge, width: 0.9, alpha: 0.7 }).line([[-w * 0.8, b + 2.6], [w * 0.1, b - 0.2]], { stroke: shade(C.base, 0.6), width: 1.4, alpha: 0.7 });
}
// ---- six legs, each with a knee. A leg is worked out in its own upright plane and then seen from the side
const THIGH = 70, SHIN = 75; export const turnOf = (j) => ((15 + j * 60) * Math.PI) / 180, FEET = range(6, (j) => 115 * Math.cos(turnOf(j)));
const bend = (h, f) => { const d = clamp(dist(h, f), 8, THIGH + SHIN - 0.5), u = unit([f[0] - h[0], f[1] - h[1]]), m = (THIGH ** 2 - SHIN ** 2 + d * d) / (2 * d), q = Math.sqrt(Math.max(0, THIGH ** 2 - m * m)), a = [h[0] + u[0] * m + u[1] * q, h[1] + u[1] * m - u[0] * q], b = [h[0] + u[0] * m - u[1] * q, h[1] + u[1] * m + u[0] * q]; return a[1] < b[1] ? a : b; };
/** foot(j): where foot j is, [distance from the middle, height] measured from the neck. on(j): 0 to 1, whether the leg has been fitted yet. */
function legs(g, look, C, { k, foot, on, grip, fine, crowd }, front) {
  const H = reach(k), list = [];
  for (let j = 0; j < 6; j++) if (Math.sin(turnOf(j)) > 0 === front) { const q = on(j); if (q <= 0) continue; const c = Math.cos(turnOf(j)), h = [24, H - 6], f = foot(j), n = bend(h, f), off = [(1 - smooth(q)) * 95 * Math.sign(c), (1 - smooth(q)) * 34], P = ([r, y]) => [r * c + off[0], y + off[1]]; list.push({ q, h: P(h), n: P(n), f: P(f) }); }
  if (!list.length) return; const col = mix(front ? C.leg : C.back, C.sheath, crowd ? crowd * (front ? 0.3 : 0.5) * (fine ? part(g.px, 0.9, 1.4) : 1) : 0);
  if (!fine) { for (const l of list) if (l.q < 1) g.with({ alpha: part(l.q, 0, 0.3) }, () => g.line([l.h, l.n, l.f], { stroke: col, thick: 3.6, join: "round" })); const ok = list.filter((l) => l.q >= 1).map((l) => [l.h, l.n, l.f]); if (ok.length) g.line(ok, { stroke: col, thick: Math.max(2.8, 1.3 * g.px), join: "round", cap: "round" }); return; }
  for (const { q, h, n, f } of list) g.with({ alpha: part(q, 0, 0.3) }, () => {
    const d = unit([n[0] - f[0], n[1] - f[1]]), e = add(f, d, 6.4), a = Math.atan2(d[1], d[0]), s = lerp(0.75, 1.9, grip), px = g.px, rim = crowd ? mix(C.edge, col, part(px, 0.9, 1.4) * 0.8) : C.edge, line = (p, w) => { g.line(p, { stroke: rim, thick: w + 2.2 * px, cap: "round" }).line(p, { stroke: col, thick: w, cap: "round" }).line(p.map(([x, y]) => [x - w * 0.2, y - w * 0.14]), { stroke: shade(col, 0.55), thick: w * 0.24, alpha: 0.75, cap: "round" }); };
    line([h, n], 3.6); line([n, e], 2.9); g.circle(n, 3.5, { fill: g.radial(n, 3.6, [[0, shade(col, 0.6)], [0.6, col], [1, shade(col, -0.2)]], add(n, [-1.4, -1.6])), stroke: C.edge, width: 1.1 }).circle(h, 2.6, { fill: col, stroke: C.edge, width: 1 });
    const cup = range(29, (i) => polar(6, a - s + (2 * s * i) / 28, f)); line(cup, 2.6);
  });
}
/** A whole virus. at: its neck. See head(), tail() and legs() for the rest. drop: how far the tail still is from the neck, as [x, y, turn].
    bare: only the legs. deep: only the legs on the near side. crowd: 0 to 1, how pale the legs are among many. fine: 1 with every detail, 0 plain, for when it is small, and in between on the way from one to the other. */
export function virus(g, look, o) {
  const f = o.fine ?? 1; if (f < 1) whole(g, look, { ...o, fine: false }); if (f > 0) g.with({ alpha: f }, () => whole(g, look, { ...o, fine: true }));
}
function whole(g, look, o) {
  const { at, rot = 0, C, k = 0, cut = CUT, fill = 1, shell = 1, made = 1, drop = [0, 0, 0], foot, on = () => 1, grip = 0, pins = 0, fine } = o, H = reach(k);
  g.with({ at, rot }, () => {
    if (!o.deep) legs(g, look, C, { k, foot, on, grip, fine, crowd: o.crowd }, false); if (o.bare) return legs(g, look, C, { k, foot, on, grip, fine }, true);
    if (made > 0) g.with({ at: [drop[0], drop[1]], rot: drop[2], alpha: part(made, 0, 0.12) }, () => { if (pins > 0) for (const x of [-1, -0.45, 0.45, 1]) g.line([[x * 26, H - 2], [x * lerp(12, 38, pins), H + lerp(1, 5 + 1.6 * x * x, pins)]], { stroke: C.edge, thick: 2.6 }).line([[x * 26, H - 2], [x * lerp(12, 38, pins), H + lerp(1, 5 + 1.6 * x * x, pins)]], { stroke: shade(C.base, 0.35), thick: 1.5 }); tail(g, look, C, { k, made, fine }); });
    if (fine && shell >= 1) g.line([-1, -0.5, 0.45, 1].map((x) => range(9, (i) => { const u = i / 8; return [x * (9 + 27 * u), 1.5 + 13 * u * u - 5 * u]; })), { stroke: C.back, thick: 1.1, alpha: part(made, 0.9, 1) * (1 - part(Math.hypot(drop[0], drop[1]), 0, 8)) });
    head(g, look, C, { cut, fill, shell, fine, rings: o.rings }); legs(g, look, C, { k, foot, on, grip, fine, crowd: o.crowd }, true);
  });
}
/** Folded away along the tail, the way they are kept inside the cell, or hanging loose in the water. */
export const folded = (loose, t = 0, id = 0, wide = 54) => (j) => { const w = Math.sin(t * 0.9 + j * 1.7 + id) * 5; return [lerp(wide, 96 + 12 * spread(j, id + 3) + w, loose), reach(0) + lerp(0, 14 + 12 * spread(j, id + 9) + w, loose)]; };

// ---- threads. One line is one double strand, 2 nm thick
const chunk = (pts, v, m) => { const out = []; let run = []; for (const p of pts) { if (p[0] > v[0] - m && p[0] < v[2] + m && p[1] > v[1] - m && p[1] < v[3] + m) run.push(p); else { if (run.length) { run.push(p); out.push(run); } run = []; } } if (run.length > 1) out.push(run); return out; };
const soften = (p) => (p.length < 3 ? p : [p[0], ...p.slice(0, -1).flatMap((a, i) => { const b = p[i + 1]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }), p.at(-1)]);
export function thread(g, look, lines, color, { a = 1, thick = 2 } = {}) {
  const px = g.px, w = Math.max(thick, 1.35 * px); let L = lines.flatMap((l) => chunk(l, g.env.view, 40)); if (!L.length) return; if (px < 0.5) L = L.map(soften); if (px < 0.22) L = L.map(soften);
  g.line(L, { stroke: mix(color, look.edge, part(w / px, 1.2, 3.5) * 0.45 + 0.55), thick: w + 1.1 * px * Math.min(1, w / px / 2.2), alpha: a, join: "round" }).line(L, { stroke: color, thick: w, alpha: a, join: "round" }); if (w > 3.4 * px) g.line(L.map((l) => l.map(([x, y]) => [x - w * 0.16, y - w * 0.2])), { stroke: shade(color, 0.6), thick: w * 0.24, alpha: a * 0.8 });
}
/** A stretch of the same thread, which shows its two strands once it is close enough. l: a track, to: how much of it is there. */
export function helix(g, look, l, to, tone = look.line) {
  if (to < 2) return; const px = g.px, pts = range(Math.ceil(to / 6), (i) => l.at(i * 6).p); pts.push(l.at(to).p); thread(g, look, [pts], tone); const k = part(2 / px, 8, 11.5); if (k <= 0) return;
  const A = [], B = [], v = g.env.view; for (let d = 0; d <= to; d += 0.42) { const { p, dir } = l.at(d); if (p[0] < v[0] - 9 || p[0] > v[2] + 9 || p[1] < v[1] - 9 || p[1] > v[3] + 9) continue; const n = [dir[1], -dir[0]], a = (d * TAU) / 3.57; A.push(add(p, n, 0.92 * Math.cos(a))); B.push(add(p, n, 0.92 * Math.cos(a + 2.5))); } if (A.length < 2) return;
  g.with({ alpha: k }, () => { g.line(pts, { stroke: look.edge, thick: 2.9 }).line(pts, { stroke: mix(look.line, look.edge, 0.14), thick: 2.5 }); for (const [q, c, w] of [[B, mix(look.line, look.cream, 0.55), 0.8], [A, look.line, 0.96]]) g.line(q, { stroke: mix(look.line, look.edge, 0.72), thick: w + 0.3, join: "round" }).line(q, { stroke: c, thick: w, join: "round" }); });
}
/** A long thread packed into a roomy tangle: it keeps turning toward wherever it has been least. stray(p): 0 where it may go, and more the farther out it is. */
export function tangle(start, dir, length, stray, seed = 1, step = 8) {
  const seen = new Map(), key = (p) => Math.round(p[0] / 13) * 4099 + Math.round(p[1] / 13), out = [start]; let p = start, a = Math.atan2(dir[1], dir[0]), swing = 0;
  for (let i = 0; i < length / step; i++) {
    let best = null; for (let c = -3; c <= 3; c++) { const b = a + c * 0.13 + swing * 0.1, q = polar(26, b, p), far = polar(60, b + c * 0.12, p), s = (seen.get(key(q)) ?? 0) + 0.6 * (seen.get(key(far)) ?? 0) + 4 * stray(q) + 2 * stray(far) + 1.5 * hash(i * 7 + c, seed) + Math.abs(c) * 0.12; if (!best || s < best.s) best = { s, b }; }
    swing = lerp(swing, spread(i, seed + 5), 0.08); a = best.b; p = polar(step, a, p); out.push(p); const k = key(p); seen.set(k, (seen.get(k) ?? 0) + 1);
  }
  return out;
}
