// A pile that grows smoothly: whole coins, and one coin on top that thickens until it is a whole one.
import { H, R, cast, coin, group, hoop, lying, stack } from "./parts.mjs";
/** { at, n, metal, nudge, over: true when it stands on another pile, so that it is painted after that one } */
export function pile(w, look, o) {
  const { at: [x, y, z = 0], n, metal = look.copper, nudge = 0, over } = o; if (n <= 0.01) return;
  if (over) { cast(w, [...hoop([x, y, z], R), ...hoop([x, y, z + n * H], R)]); return void group(w, [x, y, z], (q) => { q.casts = [[[0, 0]]]; pile(q, look, { ...o, over: false }); }, { nudge: -46 }); }
  const N = Math.floor(n + 1e-4), f = n - N, of = typeof metal === "function" ? metal : () => metal;
  if (N > 0) stack(w, look, { at: [x, y, z], n: N, metal, loose: 0, turn: 8 });
  if (f > 0.01) { const l = lying([x, y, z + N * H], 8); l.at[2] = z + (N + f / 2) * H; coin(w, look, { ...l, h: f * H, metal: of(N), shadow: N === 0, nudge: nudge - (N * H * 0.6 + 12) * 0.4 - 2 }); }
}
