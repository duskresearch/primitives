// What germination, gravitropism and phototropism share: the pair of seed leaves as they unfold, and the crescent that marks the side growing faster.
import { add, clamp, hash, lerp, range, smooth, through, turn } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

const FOLD = through([[0, 0.42], [0.08, 0.6], [0.22, 0.92], [0.45, 1], [0.75, 0.8], [0.92, 0.42], [1, 0]], 5);
const at = (L, u) => { for (let i = 1; i < L.length; i++) if (L[i][0] >= u) { const [a, b] = [L[i - 1], L[i]]; return lerp(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0] || 1))); } return 0; };
const blade = (u) => 0.026 * (1 - u) + 0.19 * Math.sin(Math.PI * clamp((u - 0.05) / 0.95) ** 0.86) ** 0.8;
const U = range(27, (i) => i / 26);
/** The two seed leaves. open 0: folded together, seen from the edge. open 1: spread out, seen from a little above. rot 0 points them up. food: 0 to 1, how much oil is left in them. */
export function pair(g, look, { at: p, rot = 0, L = 124, fat = 50, open = 0, angle = 1.3, green = 0.3, food = 0, limp = 0, tip = 0 }) {
  const k = smooth(open), base = mix(mix(mix(look.stem, look.root, 0.6), mix(look.stem, look.leaf, 0.42), green), look.soil, limp * 0.35);
  for (const s of [-1, 1]) {
    const r = rot + s * open * angle, low = turn([0, 9 * k], -r), out = U.map((u) => [s * lerp((fat / 2) * at(FOLD, u), blade(u) * L, k), -u * L]), inn = U.map((u) => [-s * blade(u) * L * k, -u * L]), mid = U.map((u) => [0, -u * L]);
    g.with({ at: p, rot: r }, () => {
      const all = [...out, ...[...inn].reverse()];
      if (k > 0.02) g.poly(all.map((q) => add(q, low)), { fill: shade(base, -0.42), stroke: look.edge, width: 1.2 });
      // light from the upper left: which half of the blade faces it changes as the leaf turns
      const lit = turn([s, 0], r), up = -0.8 * lit[0] - 0.6 * lit[1];
      g.poly([...out, ...[...mid].reverse()], { fill: shade(base, lerp(s < 0 ? 0.1 : -0.12, up * 0.17, k)) });
      if (k > 0.01) g.poly([...inn, ...[...mid].reverse()], { fill: shade(base, lerp(0, -up * 0.17, k)) });
      if (k < 1) g.poly([...out, ...[...out].reverse().map(([x, y]) => [x * 0.58, y])], { fill: s < 0 ? shade(base, 0.45) : look.edge, alpha: (s < 0 ? 0.4 : 0.2) * (1 - k) });
      if (food > 0.01) for (let i = 0; i < 46; i++) { const u = 0.13 + 0.76 * hash(i, 7 + s), w = Math.abs(out[Math.round(u * 26)][0]), q = [s * w * (0.14 + 0.7 * hash(i, 17 + s)), -u * L]; g.circle(q, (1.5 + 2.3 * hash(i, 27 + s)) * Math.min(1, food * 1.4) * (L / 124), { fill: look.petal, stroke: shade(look.petal, -0.45), width: 0.6 }); }
      g.poly(all, { stroke: look.edge, width: 1.3 });
      if (k > 0.05) { g.line(mid.slice(1, -3), { stroke: shade(base, 0.42), width: 1.5, alpha: 0.8 * k }); for (const d of [-1, 1]) g.line(U.slice(3, 20).map((u) => [d * L * 0.1 * k * Math.sin((u - 0.05) * 3.2), -u * L]), { stroke: shade(base, 0.3), width: 0.9, alpha: 0.55 * k }); }
      else g.line(mid, { stroke: shade(base, -0.45), width: 1.1 });
    });
  }
  if (tip > 0) g.with({ at: p, rot }, () => { for (const d of [-0.5, 0.5, 0]) g.with({ rot: d }, () => g.poly(through([[0, 4], [6, -8], [4.5, -20], [0, -30], [-4.5, -20], [-6, -8]].map(([x, y]) => [x * tip, y * tip]), 4, true), { fill: shade(look.coral, d < 0 ? 0.12 : d > 0 ? -0.18 : 0), stroke: look.edge, width: 1.1 })); });
}
/** Where one side of a stem or root has outgrown the other: a coral crescent on that side, as thick as the bend there is sharp. pts are evenly spaced. */
export function crescent(g, look, pts, r, { alpha = 1, gain = 2.4 } = {}) {
  if (pts.length < 12 || alpha <= 0) return; const n = pts.length, w = (i) => (Array.isArray(r) ? lerp(r[0], r[1], smooth(i / n)) : r), A = pts.map((p, i) => { const a = pts[Math.max(0, i - 3)], b = pts[Math.min(n - 1, i + 3)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); });
  const K = A.map((_, i) => { const a = A[Math.max(0, i - 4)], b = A[Math.min(n - 1, i + 4)]; let d = b - a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d / (8 * Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])); });
  const off = (i, o) => [pts[i][0] - Math.sin(A[i]) * o, pts[i][1] + Math.cos(A[i]) * o];
  for (let i = 0; i < n;) { const s = Math.sign(K[i]); let j = i; while (j < n && Math.sign(K[j]) === s) j++; if (s && j - i > 5) { const id = range(j - i, (q) => i + q); g.poly([...id.map((q) => off(q, -s * w(q) * 0.96)), ...id.reverse().map((q) => off(q, -s * w(q) * (0.96 - 1.3 * clamp(Math.abs(K[q]) * w(q) * gain - 0.02))))], { fill: look.coral, alpha }); } i = Math.max(j, i + 1); }
}
