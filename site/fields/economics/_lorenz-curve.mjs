// A tower of coins painted as one object, so that ten towers in a row stay in order however the row is turned.
import { TAU, range } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { R, cam, cast, coin, group, hoop, lying } from "./parts.mjs";

/** at: [x, y]. parts: [[how many coins, their color], ...] from the bottom up. h: how thick one coin is. The topmost coin of a part thickens until it is whole. */
export function tower(w, look, at, parts, h) {
  const list = []; let z = 0; for (const [n, metal] of parts) { const N = Math.floor(n + 1e-4), f = n - N; for (let i = 0; i < N; i++) list.push([z + i * h, h, metal]); if (f > 0.01) list.push([z + N * h, f * h, metal]); z += n * h; }
  if (!list.length) return; const [x, y] = at, last = list.at(-1); cast(w, [...hoop([x, y, 0], R), ...hoop([x, y, z], R)]);
  group(w, [x, y, 34], (q) => {
    q.paint([x, y, 0], () => {
      const g = q.g, c = g.ctx, k = cam(q), r = R * k.k, ry = r * k.se, wide = r / g.px, m = wide > 40 ? 40 : 22, tick = wide > 14 ? range(m, (i) => ((i + 0.5) / m) * Math.PI) : [], sides = new Map(), V = g.env.view;
      for (const [z0, t, metal] of list.slice(0, -1)) {
        const a = q.p([x, y, z0]), b = q.p([x, y, z0 + t]), body = (e) => { c.beginPath(); c.ellipse(a[0], a[1], r + e, ry + e, 0, 0, Math.PI); c.ellipse(b[0], b[1], r + e, ry + e, 0, Math.PI, TAU); c.closePath(); };
        if (a[1] < V[1] - r || b[1] > V[3] + r) continue; if (!sides.has(metal)) sides.set(metal, g.linear([a[0] - r, 0], [a[0] + r, 0], [[0, shade(metal, -0.05)], [0.16, shade(metal, 0.24)], [0.3, shade(metal, 0.52)], [0.42, shade(metal, 0.1)], [0.75, shade(metal, -0.3)], [1, shade(metal, -0.5)]]));
        c.fillStyle = look.edge; body(1.1 * g.px); c.fill(); c.fillStyle = sides.get(metal); body(0); c.fill();
        if (tick.length) g.line(tick.map((s) => { const X = r * Math.cos(s), Y = ry * Math.sin(s); return [[a[0] + X, a[1] + Y - g.px * 0.6], [b[0] + X, b[1] + Y + g.px * 1.2]]; }), { stroke: shade(metal, -0.6), width: 0.8, alpha: 0.42, cap: "butt" });
        g.ellipse(b, r, ry, { fill: shade(metal, 0.2), stroke: look.edge, width: 0.7 });
      }
    });
    coin(q, look, { ...lying([x, y, 0], 8), at: [x, y, last[0] + last[1] / 2], h: last[1], metal: last[2], shadow: false, layer: 1 });
  });
}
