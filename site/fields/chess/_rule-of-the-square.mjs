// The race: a Black pawn on the a-file runs for a1, and the white king chases it. Squares here are [file, rank], 0 to 7.
export const OTHER = [7, 7]; // the black king, too far away to help
const near = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Steps a king needs to reach the corner. One slanting step covers a row and a column at once. */
export const steps = (f, r) => Math.max(f, r);
/** May the white king stand here, with the pawn on rank p? */
export const allowed = (k, p) => k[0] >= 0 && k[0] < 8 && k[1] >= 0 && k[1] < 8 && !(k[0] === 0 && k[1] === p) && !(k[0] === 1 && k[1] === p - 1) && near(k, OTHER) > 1;
/** The nearest square where he may stand. */
export function settle(k, p) { k = k.map(Math.round); if (allowed(k, p)) return k; for (const [a, b] of [[1, 0], [2, 0], [0, -1], [-1, -1], [0, 1]]) if (allowed([k[0] + a, k[1] + b], p)) return [k[0] + a, k[1] + b]; return k; }
const cache = {};
/** The whole race, pawn first, as half-moves { who, from, to, takes }. caught: did the king get it? */
export function race(k, p) {
  const key = [...k, p].join(); if (cache[key]) return cache[key];
  const out = []; let caught = false;
  for (let i = 0; i < 20; i++) {
    const next = [0, p - 1], blocked = p > 0 && k[0] === 0 && k[1] === p - 1;
    if (p > 0) { out.push({ who: "pawn", from: [0, p], to: blocked ? [0, p] : next }); if (!blocked) p--; }
    // the king takes the pawn, or the new queen, if he stands next to it. Otherwise he takes the step that leaves him closest to the corner
    if (near(k, [0, p]) === 1) { out.push({ who: "king", from: k, to: [0, p], takes: true }); caught = true; break; }
    if (p === 0) break;
    let best = null, score = Infinity;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = [k[0] + a, k[1] + b]; if (!(a || b) || !allowed(q, p)) continue; const d = steps(...q) + 0.01 * (q[0] + q[1]); if (d < score) { score = d; best = q; } }
    out.push({ who: "king", from: k, to: best }); k = best;
  }
  return (cache[key] = { list: out, caught });
}
