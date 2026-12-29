// For somebody who has been here before, the pieces build things by themselves: out of the still life a train, a lamp, a palace, a film camera, and back again. A hand on any piece ends it (client.mjs), and what lies there is the reader's.
import { part, smooth, smoother } from "@engine/math.mjs"; import { EYES, fly, lamp, mixAll, train } from "./story.mjs"; import { camera, palace } from "./builds.mjs"; import { MORE, WAYS } from "./ways.mjs";
const DAY = { day: 1, dusk: 0, lamp: 0 }, dark = (dusk, lamp) => ({ day: 1 - 0.97 * dusk, dusk, lamp }), FLY = 2.3, ROLL = 74, end = (h, T) => 1 - smooth(part(h, T - 0.6, T));
/** What is built, one after the other. T: how long it stands, in seconds. w, p: from where we look, on a wide page and on a phone. at(h, T, t): the pieces after h seconds. way: how they get there. place: the same moment in the story, for the color of the page around it */
const steps = (tall, base) => [
  { T: 3, e: tall ? EYES[0].p : EYES[0].w, at: () => base, quiet: true },
  { T: 4.8, e: tall ? [17, 14, 0.95, 184, 440] : [15, 13, 1.9, 892, 716], at: (h, T, t) => train(t, smooth(part(h, 0, 0.8)) * end(h, T), ROLL * smooth(part(h, 0.4, T - 0.3))), pan: (h, T) => (tall ? -46 : -40) * smooth(part(h, 0.4, T - 0.3)), way: WAYS[tall ? 1 : 0] },
  { T: 4.4, e: tall ? [24, 15, 0.98, 266, 450] : [24, 14, 1.62, 1092, 768], at: () => lamp(), way: WAYS[2], night: true },
  { T: 3.6, e: tall ? [22, 17, 0.98, 180, 432] : [24, 16, 1.9, 916, 664], at: () => palace(), way: MORE.palace, quiet: true },
  { T: 4.8, e: tall ? [20, 13, 0.92, 176, 464] : [20, 12, 1.72, 940, 778], at: (h, T) => camera(360 * smooth(part(h, 0.2, T - 0.2))), way: MORE.camera },
];
/** The loop, for a page of this shape. base: the still life as physics left it. at(s, t): what is there after s seconds, or null when it has gone round often enough and the still life stays. */
export function loop(tall, base, rounds = 3) {
  const L = steps(tall, base), long = L.reduce((n, l) => n + l.T + FLY, 0), last = MORE[tall ? "tall" : "wide"], eye = (l, h) => l.e.map((v, i) => (i === 3 && l.pan ? v + l.pan(h, l.T) : v));
  return { at(s, t) {
    if (s >= long * rounds) return null; let h = s % long, i = 0; while (h >= L[i].T + FLY) h -= L[i++].T + FLY; const a = L[i], z = L[(i + 1) % L.length];
    if (h < a.T) { const on = a.night ? part(h, 0, 0.45) : 0; return { ...a.at(h, a.T, t), e: eye(a, h), o: a.night ? dark(1, smooth(on) * (on < 1 ? 0.72 + 0.28 * Math.sin(on * 31) : 1)) : DAY, moves: !a.quiet && !(a.night && h > 0.6), place: a.night ? 3 : 0 }; }
    const u = (h - a.T) / FLY, o = z.night ? dark(smooth(part(u, 0.4, 0.94)), 0) : a.night ? dark(1 - smooth(part(u, 0.04, 0.55)), 1 - smooth(part(u, 0, 0.1))) : DAY;
    return { ...fly(a.at(a.T, a.T, t), z.at(0, z.T, t), u, z.way ?? last), e: mixAll(eye(a, a.T), eye(z, 0), smoother(u)), o, moves: true, place: z.night ? 2 + u : a.night ? 3 + u : 0 };
  } };
}
