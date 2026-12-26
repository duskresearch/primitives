// Stars that make way for the words. Beside a letter a star reads as a comma or an accent, so each one goes out
// before the words of its screen arrive, wherever on the page they stand.
import { clamp, lerp } from "../../engine/math.mjs";
import { starfield } from "./parts.mjs";

const WIDE = { l: [0, 0.35, 0.345, 0.65], r: [0.645, 0.35, 0.985, 0.65], bl: [0, 0.8, 0.53, 1], br: [0.47, 0.8, 1, 1], tl: [0, 0.07, 0.53, 0.25], tr: [0.47, 0.07, 1, 0.25], c: [0.2, 0.3, 0.8, 0.7] };
const TITLE = { bl: [0, 0.7, 0.62, 1], tl: [0, 0.08, 0.62, 0.46] }, PHONE = [0, 0.74, 1, 1], PHONE_TITLE = { bl: [0, 0.62, 1, 1], tl: [0, 0.07, 1, 0.42] };

/** How much may be drawn at a point of the page: 1 in the open, 0 where words stand. */
export function hush(env, study) {
  const [x0, y0, x1, y1] = env.view; if (env.thumb) return () => 1;
  const spots = [study.title ?? {}, ...study.beats, study.play ?? {}], i = Math.floor(env.pos), boxes = [i, i + 1].filter((n) => n >= 0 && n < spots.length).map((n) => {
    const at = spots[n].at ?? "bl", box = env.tall ? (n ? PHONE : PHONE_TITLE[at] ?? PHONE_TITLE.bl) : n ? WIDE[at] : TITLE[at] ?? TITLE.bl;
    return { box, k: 1 - clamp((Math.abs(env.pos - n) - 0.22) / 0.16) };
  }).filter((b) => b.k > 0);
  return (p) => { const x = (p[0] - x0) / (x1 - x0), y = (p[1] - y0) / (y1 - y0); let k = 1; for (const { box: [a, b, c, d], k: near } of boxes) if (x > a && x < c && y > b && y < d) k = Math.min(k, lerp(1, 0, near)); return k; };
}
/** study is the page itself: its beats say where the words go. o is passed on to starfield. */
export function calm(g, look, study, o) {
  const { env } = g; if (env.thumb) return starfield(g, look, o), g;
  const quiet = hush(env, study);
  starfield({ env, px: g.px, circle: (p, r, f) => { const k = quiet(p); if (k > 0.01) g.circle(p, r, k < 1 ? { ...f, alpha: (f.alpha ?? 1) * k } : f); } }, look, o);
  return g;
}
