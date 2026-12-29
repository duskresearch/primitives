// The first screen can be played with. Any piece can be taken up, rolled, thrown or put on top of another, and when it is let go it falls like the thing it is.
// A hand holds a piece by its middle and level (fall.mjs), and moves it over what it is held above: on a screen nobody can see that a piece hangs a little in front of another or behind it.
import { STEP, reach, world } from "./fall.mjs"; import { PIECES, axes, dot, meets } from "./solids.mjs";
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), low = PIECES.map(({ kind: k, size: [a, b, c] }) => (k === 0 ? Math.min(a, b, c) : k === 1 ? Math.min(a, b) : k === 2 ? 29 : k === 3 ? a : c));
/** Which piece is under a point of the page, in a picture that is there (S, as story.mjs worked it out)? */
export const under = (S, [x, y]) => { const a = (x - S.at[0]) / S.k, b = (S.at[1] - y) / S.k, o = [0, 1, 2].map((i) => S.V.R[i] * a + S.V.U[i] * b + S.V.E[i] * 2000), d = S.V.E.map((v) => -v); let best = null; for (let i = 0; i < PIECES.length; i++) { const A = axes(S.Q[i]), lay = (v) => [dot(v, A[0]), dot(v, A[1]), dot(v, A[2])], c = dot(sub(S.P[i], o), d); if ((!best || c < best.c) && meets(i, lay(sub(o, S.P[i])), lay(d))) best = { i, c }; } return best && best.i; };
/** How far the pieces may go when we look from e = [yaw, pitch, scale, x, y]: across the page as far as the words and the margin leave room, and into it as far as the table looks like a table. */
export const room = (e, tall) => { const s = Math.sin((e[1] * Math.PI) / 180) * e[2], [l, r, near, far] = tall ? [54, 332, 470, 336] : [655, 1340, 690, 393]; return { a: [(l - e[3]) / e[2], (r - e[3]) / e[2]], b: [-Math.min(200, Math.max(40, near - e[4]) / s), Math.min(300, (e[4] - far) / s)] }; };
/** pose: { P, Q }, how the pieces lie. walls: { a, b }, how far they may go, if not as on the first screen. S, in the calls below: the picture that is there, as story.mjs worked it out */
export function hands({ pose, tall, V, walls }) {
  const X = world(pose.P, pose.Q, { R: [V.R[0], V.R[1], 0], ...(walls ?? (tall ? { a: [-130, 134], b: [-120, 235] } : { a: [-126, 195], b: [-125, 260] })) }); let left = 0;
  const line = (S, [x, y]) => { const a = (x - S.at[0]) / S.k, b = (S.at[1] - y) / S.k; return [0, 1, 2].map((i) => S.V.R[i] * a + S.V.U[i] * b + S.V.E[i] * 2000); }, d = (S) => S.V.E.map((v) => -v);
  const point = (j) => PIECES[j].kind === 3 || (PIECES[j].kind === 2 && X.A[j][2][2] > 0.3); // nothing stands on a ball or on the tip of a cone, but the ring goes over them
  return {
    over: (S, q) => X.under(line(S, q), d(S)),
    take(S, q) { const i = X.under(line(S, q), d(S)); if (i === null) return false; X.wake(i); const p = [...X.p[i]]; X.held = { i, r: [0, 0, 0], to: p, from: p, q, deep: 0, over: null, pass: 0, up: false }; X.still = 0; return true; },
    /** Up the page lifts it. Down the page, once it touches the table, brings it nearer. Held above other pieces, it goes over the one that is next below it on the screen: nearer or farther by as much as it takes, while it stays under the pointer. */
    move(S, q) {
      const H = X.held; if (!H) return; const x = (q[0] - H.q[0]) / S.k, y = (H.q[1] - q[1]) / S.k, E = S.V.E, R = S.V.R, ce = Math.hypot(E[0], E[1]), F = [-E[0] / ce, -E[1] / ce, 0], Z = [0, 0, 1], i = H.i, at = (deep) => add(add(H.from, R, x), F, deep), up = (deep) => H.from[2] + (y - deep * E[2]) / ce, foot = reach(i, X.A[i], [0, 0, -1]), half = reach(i, X.A[i], R);
      if (y > 12) H.up = true; let best = null; for (let j = 0; j < PIECES.length; j++) { if (j === i || (point(j) && PIECES[i].kind !== 4)) continue; const v = sub(X.p[j], at(0)), aside = dot(v, R), deep = dot(v, F), top = X.p[j][2] + reach(j, X.A[j], Z), wide = reach(j, X.A[j], R), gap = up(deep) - foot - top; if (Math.abs(aside) > wide + half + 12 || gap < (H.up ? -Math.min(54, foot + 8) : -14)) continue; /* to point at the top of a piece is to mean "on this" */ const far = Math.max(0, gap) + Math.abs(aside) * 0.6 + (Math.abs(aside) > wide + half * 0.3 ? 60 : 0) - (j === H.over ? 14 : 0); /* one that it only comes near is lifted over in time, but one right below comes first */ if (!best || far < best.far) best = { far, deep, aside, top, j }; }
      const was = H.deep; if (best) { H.over = best.j; H.deep = best.deep; } else if (H.over !== null) { const j = H.over, v = sub(X.p[j], at(0)); if (Math.abs(dot(v, R)) < reach(j, X.A[j], R) + half) H.deep = dot(v, F) - reach(j, X.A[j], F.map((q) => -q)) - reach(i, X.A[i], F) - 4; H.over = null; } // pulled down below its top: in front of it
      if (Math.abs(H.deep - was) > 12) H.pass = 0.4;
      const near = best && Math.abs(best.aside) < 26 ? best.aside * 0.8 : 0, clear = !best ? 0 : PIECES.reduce((m, _, j) => { if (j === i) return m; const v = sub(X.p[j], at(H.deep)); return Math.abs(dot(v, R)) < reach(j, X.A[j], R) + half + 12 && Math.abs(dot(v, F)) < reach(j, X.A[j], F) + reach(i, X.A[i], F) && up(H.deep) > X.p[j][2] - 10 ? Math.max(m, X.p[j][2] + reach(j, X.A[j], Z)) : m; }, best.top), z = Math.max(up(H.deep), best ? clear + foot + 7 : 0), least = low[i] * 0.9, under = Math.max(0, least - z), t = add(at(H.deep), R, near); H.to = [t[0] + (E[0] / ce) * ((under * ce) / E[2]), t[1] + (E[1] / ce) * ((under * ce) / E[2]), Math.min(460, Math.max(least, z))];
    },
    /** A piece that is let go quietly goes straight down. One that is thrown flies. */
    drop() { const H = X.held; if (H && Math.hypot(...X.v[H.i]) < 320) { X.v[H.i] = [0, 0, Math.min(0, X.v[H.i][2])]; X.w[H.i] = X.w[H.i].map((v) => v * 0.1); X.eased = { i: H.i, left: 0.7 }; } X.held = null; },
    get held() { return !!X.held; }, world: X, get still() { return X.still > 0.35; },
    run(dt) { left = Math.min(left + dt, 0.05); while (left >= STEP) { X.step(); left -= STEP; } return { P: X.p, Q: X.q }; },
  };
}
