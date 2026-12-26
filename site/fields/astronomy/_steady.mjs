// On a long zoom the stage slides the middle of the picture in equal steps while the scale changes by equal factors,
// so the thing you are zooming in on can leave the page halfway. This says how far to move the drawing back, so that
// the middle travels with the zoom, as it does when you lean in toward one spot. At rest it is always [0, 0].
import { poses, room } from "../../engine/stage.mjs";
import { clamp } from "../../engine/math.mjs";

const fit = (p, { w, h, tall }) => { const m = clamp(w * 0.034, 20, 52), [x, y, fw, fh] = tall ? p.tall : p.frame, S = room(p, w, h, m, tall), k = Math.min(S[2] / fw, S[3] / fh); return { k, x: x + fw / 2 + (w / 2 - S[0] - S[2] / 2) / k, y: y + fh / 2 + (h / 2 - S[1] - S[3] / 2) / k }; };
const memo = new WeakMap();

/** The move to give to g.with({ at }). study is the page itself. */
export function steady(env, study) {
  if (env.thumb) return [0, 0];
  if (!memo.has(study)) memo.set(study, poses(study));
  const list = memo.get(study), i = clamp(Math.floor(env.pos), 0, list.length - 2), A = fit(list[i], env), B = fit(list[i + 1], env), z = Math.log(B.k / A.k);
  if (Math.abs(z) < 0.05) return [0, 0];
  const u = clamp(-Math.log(env.px * A.k) / z), v = clamp((1 / A.k - env.px) / (1 / A.k - 1 / B.k));
  return [(B.x - A.x) * (u - v), (B.y - A.y) * (u - v)];
}
