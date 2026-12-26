// Forty cards arrive in a rush. Which cabinet gets each one, and when it is answered, is worked out once for each way of dealing them.
import { hash, lerp, mod, polar, rad, range } from "../../engine/math.mjs";
export const EVERY = 0.25, RUSH = 40, MINE = 38, LATE = 9.56; // time between cards, cards in the rush, which one is yours, and the moment most pictures show. One unit of time is a tenth of a second
/** How long each question takes to answer. Most are short, about one in four is long. The last fourteen come after the rush. */
export const WORK = range(RUSH + 14, (i) => { const seed = i < RUSH ? 845 : 10; return hash(i, seed) < 0.72 ? 1 + hash(i, seed + 77) : 8 + 4 * hash(i, seed + 77); });
const memo = new Map();
/** deal(way, n): way 0 all to one, 1 in turn, 2 to the lowest pile, 3 the same with one cabinet gone silent at the end. For each card: { c: cabinet, start, end }. */
export function deal(way, n) {
  const key = way + "/" + n; if (memo.has(key)) return memo.get(key);
  const free = Array(n).fill(0), lowest = () => free.reduce((a, v, i) => (v < free[a] ? i : a), 0), out = WORK.map((d, i) => { const t = i * EVERY, c = way === 0 ? (n - 1) >> 1 : way === 1 ? i % n : lowest(), start = Math.max(t, free[c]); free[c] = start + d; return { c, start, end: start + d }; });
  if (way === 3) { // everything still waiting at the silent cabinet is dealt again, and it gets nothing new
    const f = Array(n).fill(0); out.forEach((o, i) => { if (i * EVERY <= LATE && o.c !== SILENT) f[o.c] = Math.max(f[o.c], o.end); }); f[SILENT] = 1e9;
    out.forEach((o, i) => { if (i * EVERY > LATE || (o.c === SILENT && o.end > LATE)) { const c = f.reduce((a, v, k) => (v < f[a] ? k : a), 0), start = Math.max(LATE, f[c]), late = i * EVERY > LATE ? i * EVERY : LATE; f[c] = Math.max(start, late) + WORK[i]; out[i] = { c, start: Math.max(start, late), end: f[c] }; } });
  }
  memo.set(key, out); return out;
}
export const SILENT = 1;
/** How long a card waits before a cabinet starts on it. */
export const wait = (way, n, i = MINE) => Math.max(0, deal(way, n)[i].start - i * EVERY);
/** The card of the rush that waits longest. */
export const worst = (way, n) => range(RUSH).reduce((a, i) => (wait(way, n, i) > wait(way, n, a) ? i : a), 0);
