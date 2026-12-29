// The story, as one function of how far the reader has scrolled. Stops: 0 the still life, 1 what a primitive is, 2 a train, 3 a lamp, 4 and 5 a lever, 6 and 7 the questions, 8 the books.
import { clamp, lerp, part, smooth, smoother } from "@engine/math.mjs"; import { AT, N, PIECES, dot, slerp, turnQ, view } from "./solids.mjs"; import { shade } from "@engine/color.mjs"; import space from "@fields/spacetime/look.mjs"; import { ASKS } from "./q/asks.mjs";
export const ASK = 6, STOPS = ASK + ASKS.length, NIGHT = shade(space.ground, -0.12); // the dark of the first question
/** How many screens of scrolling lie between each stop and the next. For a reader who wants less motion nothing moves on the way, so there it is one. */
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches; export const LONG = [0.85, 1, 1, 1.05, 0.9, 2.2, ...ASKS.map((q) => q.long)].map((v) => (CALM ? 1 : v));
/** The share of the way from the lever to the black hole in which the ball is still a ball. */
export const BALL = 0.52;
const set = (S) => ({ P: PIECES.map((p) => [...S[p.id][0]]), Q: PIECES.map((p) => turnQ(S[p.id].slice(1))) });
const B = AT, RAIL = 145, up = (d) => (d * Math.PI) / 180;
// ---- what the pieces make. t: seconds, for what moves by itself. go: 0 to 1, how much of that there is
/** Boiler, cab, funnel, steam dome, front lamp and two wheels, and the ring for smoke. rolled: how far it has gone */
export function train(t, go, rolled) {
  const beat = (t * 0.62) % 1, puff = go * Math.sin(Math.PI * clamp(beat / 0.82)) ** 0.8, shake = go * 1.3 * Math.exp(-beat * 7) * Math.sin(beat * 40), turn = (rolled / 54) * (180 / Math.PI), x = rolled, z = shake;
  return set({ box: [[-122 + x, 0, 124 + z], ["y", 90]], disc: [[-92 + x, -64, 54], ["z", -turn], ["x", 90]], wheel: [[68 + x, -64, 54], ["z", -turn], ["x", 90]], rod: [[14 + x, 0, 104 + z], ["y", 90]], cone: [[66 + x, 0, 220 + z * 1.4], ["x", 180]], ball: [[-24 + x, 0, 176 + z * 1.2]], cube: [[127 + x, 0, 104 + z]], ring: [[74 + x + 10 * puff, 0, 262 + 50 * puff + (1 - go) * 40], ["y", 4 + 15 * puff], ["z", 20 * puff]] });
}
export const lamp = () => set({ box: [[-186, 66, 45], ["z", 16]], disc: [[0, 0, 15]], wheel: [[0, 0, 45], ["z", 40]], rod: [[0, 0, 148]], cone: [[0, 0, 316]], ball: [[0, 0, 279]], cube: [[-206, 60, 115], ["z", 38]], ring: [[-94, -52, 9]] });
/** Where the cube balances the ball, and how far it can be moved: its middle stays on the rod, and it never touches the ball. */
export const CUBE = 76, RANGE = [46, 86];
/** The ball is as heavy as 2.7 cubes and stands 28.6 from the middle. The tip of the cone is no needle, so the rod also lies level for a cube that stands very nearly right. The drawing, the hand and the spoken words all ask here. */
const EVEN = 2.7 * 28.6; export const level = (x) => Math.abs(x - EVEN) < 2.3;
/** How far the rod leans for a cube at x, in degrees. */
export const leans = (x) => (level(x) ? 0 : 0.42 * (EVEN - x));
/** x and tip: where the reader has put the cube, and how far the rod leans for it.
 * The rod on the tip of the cone. The ball is 2.7 times as heavy as the cube, so it sits 2.7 times as near to the middle, and they balance. lean: degrees. away: how far the ball has rolled along the rod and off it */
function lever(t, go, away = 0, { x = CUBE, tip = 0 } = {}) {
  const roll = part(away, 0, 0.42), fell = part(away, 0.42, 0.62), gone = part(away, 0.6, 1), hand = 1 - smooth(part(away, 0, 0.12)), sway = go * 5.5 * Math.sin(t * 0.85) * (1 - part(away, 0, 0.1)) * (1 - 0.8 * Math.min(1, Math.abs(tip) / 3)), lean = lerp(sway + tip * hand, 15, smooth(part(away, 0.04, 0.34))) - 34 * smooth(part(away, 0.44, 0.75)), a = up(lean), at = (x, h) => [x * Math.cos(a) - h * Math.sin(a), 0, RAIL + x * Math.sin(a) + h * Math.cos(a)];
  const bx = lerp(-28.6, -104, roll ** 1.8), b0 = at(bx, 72), end = [-168, -14, 43], from = at(-104, 72), ball = away <= 0.42 ? b0 : [lerp(from[0], end[0], fell) - 46 * smooth(gone), lerp(0, end[1], fell) - 30 * smooth(gone), Math.max(43, from[2] - (from[2] - 43) * fell ** 2 + 13 * Math.sin(Math.PI * part(away, 0.62, 0.76)))];
  return set({ box: [[208, 196, 45], ["z", -14]], ring: [[206, 190, 99]], disc: [[-128, 236, 15]], wheel: [[-128, 236, 45], ["z", 20]], cone: [[0, 0, 29]], rod: [[0, 0, RAIL], ["y", 90 - lean]], cube: [at(lerp(CUBE, x, hand) + 30 * smooth(part(away, 0.5, 0.8)), 54), ["y", -lean]], ball: [ball, ["y", (-(bx + 28.6) / 43) * -57 - 120 * fell - 70 * gone]] });
}
// ---- from where we look, on a wide page (1440 by 900) and on a phone (390 by 844)
export const EYES = [
  { w: [24, 18, 2.48, 892, 592], p: [20, 20, 1.09, 190, 424] }, { w: [21, 17, 2.12, 992, 600], p: [17, 19, 1.06, 191, 420] }, { w: [15, 13, 2.02, 930, 776], p: [17, 14, 0.98, 188, 480] }, { w: [24, 14, 1.8, 1010, 800], p: [24, 15, 1.0, 262, 508] }, { w: [14, 12, 2.3, 930, 782], p: [14, 13, 0.92, 184, 452] }, { w: [10, 11, 2.42, 936, 786], p: [11, 12, 0.96, 186, 440] },
];
export const mixAll = (a, b, e) => a.map((v, i) => (i === 2 ? Math.exp(lerp(Math.log(v), Math.log(b[i]), e)) : lerp(v, b[i], e)));
/** How the pieces get from one arrangement to the next without ever touching: for each, a place it flies through, and how late it starts. Found by trying many ways (0 to 1: train from the still life, wide and tall, then lamp, then lever). */
import { WAYS } from "./ways.mjs";
export function fly(A, Z, u, way) { const P = [], Q = [], lag = 0.45; for (let i = 0; i < N; i++) { const [x, y, z, late] = way?.[i] ?? [0, 0, 0, 0], e = smoother(clamp(u * (1 + lag) - late * lag)), a = A.P[i], b = Z.P[i], over = way ? [x, y, z] : a.map((v, k) => (v + b[k]) / 2 + (k === 2 ? Math.min(60, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 0.4) : 0)); P.push(a.map((v, k) => (1 - e) ** 2 * v + 2 * e * (1 - e) * (2 * over[k] - (v + b[k]) / 2) + e * e * b[k])); Q.push(slerp(A.Q[i], Z.Q[i], e)); } return { P, Q }; }
/** Where stop p lies in screens of scrolling, and back. */
const SUM = LONG.reduce((s, v) => [...s, s.at(-1) + v], [0]); export const TOTAL = SUM.at(-1), scrollOf = (p) => { const i = Math.min(STOPS - 1, Math.floor(p)); return SUM[i] + (p - i) * LONG[i]; }, stopAt = (y) => { let i = 0; while (i < STOPS - 1 && y >= SUM[i + 1]) i++; return i + clamp((y - SUM[i]) / LONG[i]); };
/** Between two stops the drawing first waits, so the line can be read, then moves. The questions have a time of their own. */
export const moved = (p) => { const i = Math.min(STOPS - 1, Math.floor(p)); if (i >= ASK) return p; const [a, b] = [[0.1, 0.9], [0.24, 0.9], [0.26, 0.88], [0.26, 0.9], [0.3, 0.9], [0.22, 1]][i]; return i + clamp((p - i - a) / (b - a)); };
/** Where p is among the questions. i: which of them, u: how much of it has passed, b: how much of the passage to the next. */
export const asked = (p) => { const i = Math.min(ASKS.length - 1, Math.floor(p) - ASK), { act, long } = ASKS[i], d = clamp(p - ASK - i) * long; return { i, u: clamp(d / act), b: clamp((d - act) / (long - act)) }; };
/** Where the arrow keys and links stop, in screens: a question is shown when its drawing is well under way. */
export const SPOTS = LONG.map((_, i) => scrollOf(i) + (i < ASK ? 0 : ASKS[i - ASK].act * [0.3, 0.5][i - ASK]));
/** Everything the tracer needs at place p (stops 0 to 6). rest: the still life, home: the still life as physics left it, goal: { at, r } where the ball has to be to turn into the black hole. made: { P, Q, e, o }, what stands there instead of the story (loop.mjs), seen from e, in the light o */
export function scene(V, p, t, { rest, home, goal, life = 1, cube, made }) {
  const i = Math.min(5, Math.floor(p)), u = clamp(p - i), eyes = EYES.map((e) => (V.tall ? e.p : e.w)); let S, e = eyes[i], o = { day: 1, dusk: 0, lamp: 0, night: 0, black: 0 }; const alive = (k) => life * smooth(1 - Math.abs(p - k) * 3.2);
  if (made) { S = { P: made.P, Q: made.Q }; e = [...made.e]; Object.assign(o, made.o); }
  else if (i === 0) { S = u > 0 ? fly(home, rest, u) : home; e = mixAll(eyes[0], eyes[1], smoother(u)); }
  else if (i === 1) { S = fly(rest, train(t, alive(2), 0), u, WAYS[V.tall ? 1 : 0]); e = mixAll(eyes[1], eyes[2], smoother(u)); }
  else if (i === 2) { const roll = 74 * smooth(part(p, 2, 2.3)); S = fly(train(t, alive(2), roll), lamp(), part(u, 0.12, 1), WAYS[2]); e = mixAll(eyes[2], eyes[3], smoother(part(u, 0.1, 1))); o.dusk = smooth(part(u, 0.4, 0.94)); o.day = 1 - 0.97 * o.dusk; const on = part(u, 0.9, 1); o.lamp = smooth(on) * (on < 1 && on > 0 ? 0.72 + 0.28 * Math.sin(on * 31) : 1); }
  else if (i === 3) { S = fly(lamp(), lever(t, alive(4)), u, WAYS[3]); e = mixAll(eyes[3], eyes[4], smoother(u)); o.lamp = 1 - smooth(part(u, 0, 0.16)); o.dusk = 1 - smooth(part(u, 0.06, 0.62)); o.day = 1 - 0.97 * o.dusk; }
  else if (i === 4) { S = lever(t, life * lerp(1, 0.24, smooth(part(u, 0.3, 0.9))), 0, cube); e = mixAll(eyes[4], eyes[5], smoother(u)); }
  else { const w = part(u, 0, BALL); S = lever(t, life * 0.24, part(w, 0, 0.7), cube); /* here the reader can load it, so level has to look level */ e = [...eyes[5]]; const dark = smooth(part(w, 0.3, 0.76)); o.dusk = dark; o.day = 1 - dark; o.night = smooth(part(w, 0.55, 0.92)); o.black = smooth(part(w, 0.4, 0.85)); }
  const eye = view(e[0], e[1]); let k = e[2], at = [e[3], e[4]];
  if (i === 5) { const b = S.P[B.ball], f = smoother(part(u, 0.1 * BALL, 0.97 * BALL)), here = [at[0] + dot(b, eye.R) * k, at[1] - dot(b, eye.U) * k], K = goal.r / 43, k2 = Math.exp(lerp(Math.log(k), Math.log(K), f)), to = [lerp(here[0], goal.at[0], f), lerp(here[1], goal.at[1], f)]; k = k2; at = [to[0] - dot(b, eye.R) * k, to[1] + dot(b, eye.U) * k]; }
  // the light stands still in the room while we walk around the table
  const L = [-0.76, -0.56, 0.45], Y = view(20, 0), sun = [0, 1, 2].map((m) => Y.R[m] * L[0] - Y.E[m] * L[1] + (m === 2 ? L[2] : 0));
  return { ...S, V: eye, at, k, sun, dark: NIGHT, ...o };
}
