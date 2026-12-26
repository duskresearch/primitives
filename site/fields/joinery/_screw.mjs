// A wood screw standing upright, drawn in order instead of sorted: the far side of the thread, the core, the near side of the thread, the head. So its edges stay clean up close.
import { TAU, lerp, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

/** The shape of the screw. len, r (neck), pitch, head (radius), thread: how much of the length is cut. Heights are measured down from the top of the head. */
export const profile = ({ len, r, pitch, head, thread }) => {
  const core = r * 0.66, tip = -len, zt = -len * (1 - thread), hs = (head - r) * 0.95 + r * 0.22;
  const root = (z) => (z > zt ? r : z > zt - pitch * 0.6 ? lerp(core, r, 1 - (zt - z) / (pitch * 0.6)) : core * Math.min(1, (Math.max(0, z - tip) / (r * 3.4)) ** 0.8));
  const crest = (z) => Math.max(root(z), Math.min(r * 1.06, root(z) + (r * 1.06 - core) * Math.min(1, Math.max(0, z - tip) / (r * 1.6))));
  return { len, r, pitch, head, core, tip, zt, hs, root, crest };
};
/** How far the screw reaches to one side (angle a) at height z, thread included. */
export const reach = (S, z, spin, a = 0) => { if (z >= S.zt || z <= S.tip) return z >= S.zt ? S.r : 0; const q = -(a / TAU) - spin / 360, k = Math.round((S.zt - z) / S.pitch - q), d = z - (S.zt - (q + k) * S.pitch), n = S.pitch * (d > 0 ? 0.2 : 0.32), t = Math.max(0, 1 - Math.abs(d) / n); return lerp(S.root(z), S.crest(z), t); };

export function screw(w, look, S, { at, spin, layer = 2, color = look.steel }) {
  const { r, pitch, head, tip, zt, hs, root, crest } = S, pt = (R, a, z) => [at[0] + R * Math.cos(a), at[1] + R * Math.sin(a), at[2] + z], P = (R, a, z) => w.p(pt(R, a, z));
  const flat = Math.hypot(w.eye[0], w.eye[1]), front = Math.atan2(w.eye[1], w.eye[0]), s0 = (spin / 360) * TAU, facing = (a) => Math.cos(a - front), M = 26;
  const slices = (g, rows, slope, c) => { for (let i = 0; i < M; i++) { const a = front - Math.PI / 2 + (i / M) * Math.PI, b = a + Math.PI / M, m = (a + b) / 2, l = Math.hypot(1, slope), n = [Math.cos(m) / l, Math.sin(m) / l, slope / l]; if (!w.faces(n)) continue; const f = w.tone(n, c, 0.55); g.poly([...rows.map(([R, z]) => P(R, a, z)), ...[...rows].reverse().map(([R, z]) => P(R, b, z))], { fill: f, stroke: f, width: 0.7 }); } };
  return w.paint(at, () => {
    const g = w.g, N = 40, up = pitch * 0.2, dn = pitch * 0.32, near = [], far = [], line = [[]], under = [[]], total = Math.floor(((zt - tip - 0.3) / pitch) * N);
    const face = (list, p, c) => { const u = p[1].map((v, k) => v - p[0][k]), v = p[3].map((e, k) => e - p[0][k]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1, o = (p[0][0] - at[0] + p[2][0] - at[0]) * n[0] + (p[0][1] - at[1] + p[2][1] - at[1]) * n[1]; n = n.map((e) => (e / l) * (o < 0 ? -1 : 1)); if (w.faces(n)) list.push([p.map(w.p), w.tone(n, c, 0.5)]); };
    for (let i = 0; i < total; i++) {
      const a = -(i / N) * TAU - s0, b = -((i + 1) / N) * TAU - s0, z = zt - (i / N) * pitch, y = zt - ((i + 1) / N) * pitch, f = facing((a + b) / 2), list = f > 0 ? near : far, A = pt(crest(z), a, z), B = pt(crest(y), b, y);
      face(list, [A, B, pt(root(y - dn), b, y - dn), pt(root(z - dn), a, z - dn)], shade(color, -0.2)); face(list, [pt(root(z + up), a, z + up), pt(root(y + up), b, y + up), B, A], shade(color, 0.2));
      if (f > -0.1) { if (!line.at(-1).length) line.at(-1).push(w.p(A)); line.at(-1).push(w.p(B)); under.at(-1).push([a, z]); } else if (line.at(-1).length) { line.push([]); under.push([]); }
    }
    const put = (list) => { for (const [q, c] of list) g.poly(q, { fill: c, stroke: c, width: 0.7 }); }, edge = { stroke: look.edge, width: 1.1 };
    put(far);
    const zs = [...range(8, (i) => lerp(-hs, zt - pitch * 0.6, i / 7)), ...range(22, (i) => lerp(zt - pitch * 0.6, tip, (i + 1) / 22))], rows = zs.map((z) => [root(z), z]);
    slices(g, rows, 0, color);
    for (const k of [-1, 1]) g.line(rows.map(([R, z]) => P(R, front + (k * Math.PI) / 2, z)), edge);
    // each turn of the thread throws a thin shadow on the core below it
    for (const u of under) { const q = u.filter(([a]) => facing(a) > 0); if (q.length < 4) continue; const low = (d) => q.map(([a, z], i) => { const k = d * Math.sin((i / (q.length - 1)) * Math.PI) ** 0.5; return P(root(z - dn - k), a, z - dn - k); }); g.poly([...low(0), ...low(pitch * 0.2).reverse()], { fill: look.edge, alpha: 0.3 }); }
    put(near); g.line(line.filter((l) => l.length > 1), { stroke: look.edge, width: 1, alpha: 0.9 });
    // the head
    const rim = r * 0.22, circle = (R, z) => range(48, (k) => P(R, (k / 48) * TAU, z)), slope = -(head - r) / (hs - rim); slices(g, [[head, -rim], [r, -hs]], slope, color); slices(g, [[head, 0], [head, -rim]], 0, shade(color, 0.1));
    for (const k of [-1, 1]) g.line([[head, 0], [head, -rim], ...(flat > 0.75 ? [[r, -hs]] : [])].map(([R, z]) => P(R, front + (k * Math.PI) / 2, z)), edge);
    g.line(range(25, (k) => P(head, front - Math.PI / 2 + (k / 24) * Math.PI, -rim)), edge);
    if (w.eye[2] <= 0) return; g.poly(circle(head, 0), { fill: w.tone([0, 0, 1], color, 0.5), stroke: look.edge, width: 1.2 }).poly(circle(head * 0.9, 0), { stroke: shade(color, 0.45), width: 0.9, alpha: 0.8 });
    const h = head * 0.62, t = head * 0.13, c = Math.cos(-s0), d = Math.sin(-s0); g.poly([[-h, -t], [-t, -t], [-t, -h], [t, -h], [t, -t], [h, -t], [h, t], [t, t], [t, h], [-t, h], [-t, t], [-h, t]].map(([x, y]) => w.p([at[0] + x * c - y * d, at[1] + x * d + y * c, at[2]])), { fill: mix(look.edge, color, 0.08) });
  }, { layer });
}
