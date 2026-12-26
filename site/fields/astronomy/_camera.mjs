// The engine slides its camera in a straight line while the zoom runs by ratio. On a long zoom, something that is on the page at both ends
// leaves it on the way. This works out where to put the drawing so that every move is a straight zoom.
import { clamp, lerp, part, smooth } from "../../engine/math.mjs";
import { poses, room } from "../../engine/stage.mjs";

/** The move under way. i: the screen it left. u: how far the numbers have blended, 0 to 1.
 *  shift: nudge the drawing by this and it heads straight toward one point on the page. It is zero at both ends, so no screen changes.
 *  A and B: the two screens. k is dots per page unit, c the page point in the middle, state the numbers. */
export function move(study, { pos, w, h, tall, thumb }) {
  const all = poses(study), i = clamp(Math.floor(pos), 0, all.length - 2), u = smooth(part(clamp(pos - i), 0.16, 0.84)), m = clamp(w * 0.034, 20, 52);
  const [A, B] = [all[i], all[i + 1]].map((p) => { const [x, y, fw, fh] = tall ? p.tall : p.frame, S = thumb ? [w * 0.05, h * 0.05, w * 0.9, h * 0.9] : room(p, w, h, m, tall), k = Math.min(S[2] / fw, S[3] / fh); return { k, c: [x + fw / 2 + (w / 2 - S[0] - S[2] / 2) / k, y + fh / 2 + (h / 2 - S[1] - S[3] / 2) / k], state: p.state }; });
  const k = A.k ** (1 - u) * B.k ** u, zoom = (r, e) => (Math.abs(r - 1) < 0.02 ? e : (r ** e - 1) / (r - 1));
  /** Something at page point a, ra wide, when the move starts and at b, rb wide, when it ends. Gives the place and width it has now, or at e of the way. */
  const from = (a, ra, b, rb, e = u) => { const P = ra * A.k, Q = rb * B.k, f = zoom(Q / P, e); return { r: (P ** (1 - e) * Q ** e) / k, at: [0, 1].map((j) => lerp(A.c[j], B.c[j], u) + lerp((a[j] - A.c[j]) * A.k, (b[j] - B.c[j]) * B.k, f) / k) }; };
  return { i, u, from, A, B, shift: from([0, 0], 1, [0, 0], 1).at };
}
