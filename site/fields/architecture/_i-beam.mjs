// The steel for the I-beam page: 100 square centimeters of it, whatever the shape. Section sizes in centimeters, which are also page units.
import { clamp, hash, lerp, polar, range, spread } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { page, yard } from "./parts.mjs";

export const AREA = 100, LONG = 600, TONS = 2;
/** The outline of the section when it is h high, from a solid square (h = 10) to a rolled I-beam (h = 45). u runs across, v runs up from its underside. */
export function section(h) {
  const k = clamp((h - 10) / 35), b = lerp(10, 19, k), tf = lerp(2.5, 1.46, k), r = 2.1 * clamp(k * 3), tw = (AREA - 2 * b * tf - (4 - Math.PI) * r * r) / (h - 2 * tf), a = b / 2, c = tw / 2, R = Math.min(r, Math.max(0, a - c)), q = [], up = (x, v0, v1, n) => range(n + 1, (i) => [x, lerp(v0, v1, i / n)]);
  q.push([-a, 0], [a, 0], ...up(a, 0, tf, 2).slice(1), ...range(7, (i) => { const p = polar(R, -Math.PI / 2 - (i / 6) * (Math.PI / 2), [c + R, tf + R]); return p; }), ...up(c, tf + R, h - tf - R, 10).slice(1, -1), ...range(7, (i) => polar(R, Math.PI - (i / 6) * (Math.PI / 2), [c + R, h - tf - R])), ...up(a, h - tf, h, 2));
  const half = q.slice(1), out = [...half, ...half.map(([x, v]) => [-x, v]).reverse()].filter((p, i, all) => { const n = all[(i + 1) % all.length]; return Math.hypot(p[0] - n[0], p[1] - n[1]) > 1e-4; });
  let I = 0; out.forEach((p, i) => { const n = out[(i + 1) % out.length], y0 = p[1] - h / 2, y1 = n[1] - h / 2; I += ((y0 * y0 + y0 * y1 + y1 * y1) * (p[0] * y1 - n[0] * y0)) / 12; });
  return { shape: out, h, b, tf, tw, I: Math.abs(I) };           // I is in centimeters to the fourth power: how stiff the shape is
}
// ---- Bending, in tons and meters: two tons on the middle and the steel's own weight, 78.5 kilograms for each meter
const L = LONG / 100, OWN = 0.0785, EI = (I) => (210e9 / 9810) * I * 1e-8;
export const moment = (x) => (TONS * Math.min(x, L - x)) / 2 + (OWN * x * (L - x)) / 2;
/** How far the beam sinks, in centimeters, at x meters from one end. */
export const sink = (x, I) => { const q = Math.min(x, L - x); return (100 * ((TONS * q * (3 * L * L - 4 * q * q)) / 48 + (OWN * x * (L ** 3 - 2 * L * x * x + x ** 3)) / 24)) / EI(I); };
/** Push (+) or pull (-) at height v and place x, against the hardest the solid bar ever feels. */
const WORST = (moment(L / 2) * 5) / section(10).I;
export const strain = (S, x, v) => (moment(clamp(x, 0, L)) * (v - S.h / 2)) / S.I / WORST;

const E = [0.24, -1, 0.14];                                         // toward the reader, in the field's view
/** Draws the beam. o: { S: section, turn: degrees it is swung away from the page, from, to: the part of its length drawn (cm from one end), at: [x, y, z] of its middle, sag: how many times too big, tint: 0-1, color, n } Returns put(s, u, v): the page point of any place on it. */
export function beam(g, look, o) {
  const { S, turn = 0, from = 0, to = LONG, at = [0, 0, 0], sag = 10, tint = 0, color = look.iron, n = Math.max(1, Math.round((to - from) / 6)) } = o, a = (turn * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), w = yard(g), I = S.I;
  const put = (s, u, v) => page([at[0] + (s - LONG / 2) * ca - u * sa, at[1] + (s - LONG / 2) * sa + u * ca, at[2] + v - (sag ? sag * sink(clamp(s / 100, 0, L), I) : 0)]), heat = (c, s, v) => { const q = tint ? strain(S, s / 100, v) * tint : 0; return mix(c, q > 0 ? look.load : look.pull, clamp(Math.abs(q))); };
  const N = S.shape.length, ss = range(n + 1, (i) => lerp(from, to, i / n)), faces = [], fold = [];
  S.shape.forEach((p, i) => { const q = S.shape[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nu = (q[1] - p[1]) / l, nv = -(q[0] - p[0]) / l, nn = [-nu * sa, nu * ca, nv], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], see = nn[0] * E[0] + nn[1] * E[1] + nn[2] * E[2] > 1e-3; faces.push({ p, q, m, see, nu, nv, c: mix(w.tone(nn, color, 0.25), color, 0.3), d: m[0] * (-sa * E[0] + ca * E[1]) + m[1] * E[2] }); });
  faces.forEach((f, i) => { const e = faces[(i + N - 1) % N], bend = f.nu * e.nu + f.nv * e.nv; f.line = (f.see || e.see) && (f.see !== e.see || bend < 0.75); });
  for (const f of [...faces].sort((x, y) => x.d - y.d)) {
    if (f.see) { const c = tint ? g.linear(put(from, ...f.m), put(to, ...f.m), range(13, (j) => [j / 12, heat(f.c, lerp(from, to, j / 12), f.m[1])])) : f.c; g.poly([...ss.map((s) => put(s, ...f.p)), ...ss.map((s) => put(s, ...f.q)).reverse()], { fill: c, stroke: c, width: 0.7 }); }
    if (f.line) g.line(ss.map((s) => put(s, ...f.p)), { stroke: look.edge, width: 1.1 }); const next = faces[(faces.indexOf(f) + 1) % N]; if (next.line) g.line(ss.map((s) => put(s, ...f.q)), { stroke: look.edge, width: 1.1 });
  }
  // the end that faces the reader: a sawn cut, lighter than the rolled skin
  for (const [s, k] of [[from, -1], [to, 1]]) if (k * (ca * E[0] + sa * E[1]) > 0.02) {
    const ring = S.shape.map((p) => put(s, ...p)), cut = shade(color, 0.26), rows = 24; g.poly(ring, { fill: cut });
    g.with({ clip: ring }, () => {
      if (tint) for (let j = 0; j < rows; j++) { const v0 = (S.h * j) / rows, v1 = (S.h * (j + 1)) / rows, c = heat(cut, s, (v0 + v1) / 2); g.poly([put(s, -30, v0), put(s, 30, v0), put(s, 30, v1), put(s, -30, v1)], { fill: c, stroke: c, width: 0.7 }); }
      const px = 1 / g.px; if (px > 4) g.line(range(150, (i) => { const u = spread(i, 1) * S.b * 0.52, v = hash(i, 2) * S.h, l = 0.4 + hash(i, 3) * 1.4; return [put(s, u, v), put(s, u + l, v + l * 0.7)]; }), { stroke: look.linen, width: 1, alpha: 0.34 });
    });
    g.poly(ring, { stroke: look.edge, width: 1.4 });
  }
  return put;
}
