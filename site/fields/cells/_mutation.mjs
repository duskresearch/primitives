// The camera of this page zooms thirty times in and out again. The engine moves the middle of the picture evenly while it zooms, which carries a small
// subject off the page on the way. steady() says how far to shift the drawing so that every zoom heads straight for the cell it is about.
import { clamp, smooth } from "../../engine/math.mjs";

const fit = (p, env) => {
  const [x, y, w, h] = env.tall ? p.tall : p.frame, r = env.tall ? p.tallRoom : p.room, k = Math.min(((r[2] - r[0]) * env.w) / w, ((r[3] - r[1]) * env.h) / h);
  return { px: 1 / k, x: x + w / 2 + (env.w * (1 - r[0] - r[2])) / 2 / k, y: y + h / 2 + (env.h * (1 - r[1] - r[3])) / 2 / k };
};
/** shots: the title and the first beats, each with its own frame, tall, room and tallRoom. */
export function steady(shots, env) {
  const i = Math.floor(env.pos), f = env.pos - i; if (env.thumb || !f || i >= shots.length - 1) return [0, 0];
  const u = smooth(clamp((f - 0.16) / 0.68)), A = fit(shots[i], env), B = fit(shots[i + 1], env); if (Math.abs(Math.log(A.px / B.px)) < 0.05) return [0, 0];
  const share = (A.px ** (1 - u) * B.px ** u - B.px) / (A.px - B.px); // how much of the first picture is left, by width
  return [(A.x - B.x) * (1 - u - share), (A.y - B.y) * (1 - u - share)];
}
