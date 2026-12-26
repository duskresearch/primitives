// Frames worked out from the things themselves: the rectangle on the page that holds a few points in space.
import { space } from "../../engine/solid.mjs";
import look from "./look.mjs";
/** fit({ yaw, pitch }, [[x, y, z], ...], grow) gives [x, y, width, height]. grow: extra on every side, a number or [left, top, right, bottom]. */
export const fit = (view, points, grow = 0) => {
  const w = space({ look }, view), q = points.map((p) => w.p(p)), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), [l, t, r, b] = Array.isArray(grow) ? grow : [grow, grow, grow, grow];
  const x = Math.min(...xs) - l, y = Math.min(...ys) - t; return [x, y, Math.max(...xs) + r - x, Math.max(...ys) + b - y].map(Math.round);
};
/** The eight corners of a box. */
export const corners = ([x0, y0, z0], [x1, y1, z1]) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z])));
/** From a point on the page back to [x, y] in space, at height z. */
export const onto = (w, [px, py], z) => { const o = w.p([0, 0, z]), a = w.p([1, 0, z]), b = w.p([0, 1, z]), u = [a[0] - o[0], a[1] - o[1]], v = [b[0] - o[0], b[1] - o[1]], d = u[0] * v[1] - u[1] * v[0], X = px - o[0], Y = py - o[1]; return [(X * v[1] - Y * v[0]) / d, (u[0] * Y - u[1] * X) / d]; };
