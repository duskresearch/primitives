import { clamp, lerp, smooth } from "../../engine/math.mjs";

// One key of a grand piano from the side, in millimeters. x runs away from the pianist, y runs up. The key turns on a pin at 0, 0.
// Everything follows from how far the key is down (press, 0 to 1): the key lifts the lever, the lever lifts the jack, the jack lifts the hammer
// until the toe of the jack meets a fixed button. Then the jack tips and its corner slips out from under the hammer's roller.
export const DIP = 0.0476, LEVER = [216, 38], JACK = [112, 44], POST = 62, TOE = [-11, 3], HINGE = [97, 125.4], SHANK = 130, NOSE = 58.1, WIRE = 185, ROLL = 5, REST = -0.361, HELD = -0.116;
const LET = 0.82, BUTTONX = JACK[0] + TOE[0];
export const rot = ([x, y], a, [cx, cy] = [0, 0]) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; };
export const keyTurn = (press) => press * DIP;
/** Turn of the lever that the key's brass screw pushes up. */
export const leverTurn = (press) => { const a = keyTurn(press); return -Math.asin((120 * Math.sin(a) + 25 * (Math.cos(a) - 1)) / 96); };
const foot = (press) => rot(JACK, leverTurn(press), LEVER);
const toeUp = (a) => TOE[0] * Math.sin(a) + TOE[1] * Math.cos(a);
export const BUTTON = [BUTTONX, foot(LET)[1] + toeUp(leverTurn(LET))];
/** The jack leans with the lever until its toe meets the button. After that the button holds the toe down, and the jack tips. */
export function jackTurn(press) {
  const a = leverTurn(press), J = foot(press); if (J[1] + toeUp(a) <= BUTTON[1] + 1e-9) return a;
  const M = Math.hypot(...TOE), g = Math.atan2(-TOE[0], TOE[1]); return Math.max(a, Math.acos(clamp((BUTTON[1] - J[1]) / M, -1, 1)) - g);
}
export const roller = (h) => { const u = [Math.cos(h), Math.sin(h)]; return [HINGE[0] + 17 * u[0] + 9 * u[1], HINGE[1] + 17 * u[1] - 9 * u[0]]; };
const local = (press, tip, h) => { const J = foot(press), K = roller(h), dx = K[0] - J[0], dy = K[1] - J[1], c = Math.cos(tip), s = Math.sin(tip); return [dx * c + dy * s, dy * c - dx * s]; };
export const EDGE = local(LET, leverTurn(LET), -0.015)[0] + 0.35; // how far the top of the jack reaches under the roller
/** Room between the jack and the roller. Below 0 they would overlap. */
const free = (press, tip, h) => { const [s, y] = local(press, tip, h), over = s - EDGE; if (over >= ROLL) return 1; if (over <= 0) return y - POST - ROLL; return y < POST ? over - ROLL : Math.hypot(over, y - POST) - ROLL; };
const bisect = (f, a, b) => { for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return b; };
/** Where the jack holds the hammer when the key is pressed slowly. */
export const held = (press) => Math.max(press > LET ? HELD : REST, bisect((h) => free(press, jackTurn(press), h), REST - 0.12, 0.03));
/** The whole action. fly: 0 the hammer rides on the jack, 1 it has thrown itself at the string, 2 it is caught, 3 the key has been let go. */
export function action(press, fly = 0) {
  const f = ((fly % 3) + 3) % 3; let hammer, jack = jackTurn(press);
  if (f <= 1) hammer = lerp(held(press), 0, f); else if (f <= 2) hammer = lerp(0, HELD, smooth(f - 1)); else hammer = lerp(HELD, REST, f - 2);
  if (f > 1.6 && free(press, jack, hammer) < 0) jack = bisect((a) => free(press, a, hammer), jack, jack + 0.5);
  const tail = 290 * keyTurn(press), damper = Math.max(0, tail - 6.2);
  return { press, key: keyTurn(press), lever: leverTurn(press), jack, hammer, damper, foot: foot(press) };
}
/** Halfway between two moments, for a soft change from one to the other. */
export const blend = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? a[n].map((v, i) => lerp(v, b[n][i], k)) : lerp(a[n], b[n], k)])));
/** One stroke in slow motion, q seconds after it starts: { press, fly, rung: seconds since the hammer hit } */
export const STROKE = 3.6;
export function stroke(q) {
  if (!(q >= 0) || q >= STROKE) return { press: 0, fly: 0, rung: -1 };
  const press = q < 0.75 ? smooth(q / 0.75) ** 1.3 : 1 - smooth((q - 2.6) / 0.5), fly = q < 0.5 ? 0 : q < 0.66 ? (q - 0.5) / 0.16 : q < 1.02 ? 1 + (q - 0.66) / 0.36 : q < 2.6 ? 2 : q < 3.1 ? 2 + smooth((q - 2.6) / 0.5) : 3;
  return { press, fly, rung: q < 0.66 ? -1 : q - 0.66 };
}
/** Seconds into a stroke when the hammer lands. */
export const STRUCK = 0.66;
/** The last moment of the stroke, slowed down for the close-up. The jack lets go with 2 mm to go, the hammer coasts, lands at HIT and bounces into the back check. */
export const LOOP = 3.8, HIT = 1.05;
export function slow(t) {
  const q = ((t % LOOP) + LOOP) % LOOP, low = 0.5; let A;
  if (q < 0.55) A = action(lerp(low, LET, 1 - (1 - q / 0.55) ** 2)); else if (q < HIT) A = action(LET, (q - 0.55) / (HIT - 0.55)); else if (q < 2.9) A = action(lerp(LET, 1, smooth((q - HIT) / 0.4)), 1 + clamp((q - HIT) / 0.65)); else A = blend(action(1, 2), action(low), smooth((q - 2.9) / (LOOP - 2.9)));
  return { A, rung: q < HIT ? -1 : q - HIT };
}
