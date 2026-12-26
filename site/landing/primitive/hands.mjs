// The first screen can be played with. Any piece can be taken up, rolled, thrown or put on top of another, and when it is let go it falls like the thing it is.
import { STEP, world } from "./fall.mjs"; import { PIECES, REACH, axes, dot } from "./solids.mjs";
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), low = PIECES.map(({ kind: k, size: [a, b, c] }) => (k === 0 ? Math.min(a, b, c) : k === 1 ? Math.min(a, b) : k === 2 ? 29 : k === 3 ? a : c));
/** pose: { P, Q }, how the pieces lie. S, in the calls below: the picture that is there, as story.mjs worked it out */
export function hands({ pose, tall, V }) {
  const X = world(pose.P, pose.Q, { R: [V.R[0], V.R[1], 0], ...(tall ? { a: [-130, 134], b: [-120, 235] } : { a: [-126, 195], b: [-125, 260] }) }); let left = 0;
  const line = (S, [x, y]) => { const a = (x - S.at[0]) / S.k, b = (S.at[1] - y) / S.k; return [0, 1, 2].map((i) => S.V.R[i] * a + S.V.U[i] * b + S.V.E[i] * 2000); }, d = (S) => S.V.E.map((v) => -v);
  return {
    over: (S, q) => X.under(line(S, q), d(S)),
    take(S, q) { const i = X.under(line(S, q), d(S)); if (i === null) return false; const o = line(S, q), far = dot(sub(X.p[i], o), d(S)), p = add(o, d(S), far - Math.min(REACH[i], 40) * 0.6), v = sub(p, X.p[i]), A = X.A[i]; X.held = { i, r: [dot(v, A[0]), dot(v, A[1]), dot(v, A[2])], to: p, from: p, q }; X.still = 0; return true; },
    /** Up the page lifts it. Down the page, once it touches the table, brings it nearer. */
    move(S, q) { const H = X.held; if (!H) return; const x = (q[0] - H.q[0]) / S.k, y = (H.q[1] - q[1]) / S.k, E = S.V.E, ce = Math.hypot(E[0], E[1]), up = H.from[2] + y / ce, least = low[H.i] * 0.7, under = Math.max(0, least - up), t = add(H.from, S.V.R, x); H.to = [t[0] + (E[0] / ce) * ((under * ce) / E[2]), t[1] + (E[1] / ce) * ((under * ce) / E[2]), Math.min(420, Math.max(least, up))]; },
    drop() { X.held = null; },
    get held() { return !!X.held; }, get still() { return X.still > 0.35; },
    run(dt) { left = Math.min(left + dt, 0.05); while (left >= STEP) { X.step(); left -= STEP; } return { P: X.p, Q: X.q }; },
  };
}
