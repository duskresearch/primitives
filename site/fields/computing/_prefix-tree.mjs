// Two trees for the prefix tree page: eight words laid out from left to right, and 1,023 words laid out in a circle.
import { cubic, lerp, polar, rad, range } from "../../engine/math.mjs";
import { WORDS } from "./_words.mjs";

export const CE = Math.cos(rad(18)); // the field looks down by 18 degrees, so a height shrinks by this much on the page
/** Every start of every word becomes one node, keyed by the letters that lead to it. */
export function grow(words) {
  const nodes = new Map([["", { key: "", k: 0, kids: [], words: 0 }]]);
  words.forEach((word) => { let up = nodes.get(""); up.words++; for (let k = 1; k <= word.length; k++) { const key = word.slice(0, k); let n = nodes.get(key); if (!n) { nodes.set(key, (n = { key, k, ch: key[k - 1], up, kids: [], words: 0 })); up.kids.push(n); } n.words++; if (k === word.length) n.end = true; up = n; } });
  return nodes;
}
/** How many letters two starts share. */
export const shared = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };

// ---- Eight words. Each word that ends on a tip gets a row, and a letter stands midway between the branches that leave it.
export const EIGHT = ["stand", "star", "stare", "start", "stone", "store", "storm", "story"];
export const SMALL = grow(EIGHT);
{ let row = 0; const place = (n) => { if (!n.kids.length) return (n.row = row++); const r = n.kids.map(place); return (n.row = (r[0] + r.at(-1)) / 2); }; place(SMALL.get("")); }
export const ROWS = 7;

// ---- 1,023 words in a circle. Letters at the same depth share a ring.
export const RING = [0, 3000, 4900, 6500, 7850, 9000, 10000, 10900, 11700, 12400, 13000, 13500];
export const BIG = grow(WORDS), GOAL = "story";
const PAD = 13, firsts = BIG.get("").kids;
{
  // every tip gets the same room, and the few we stop to read get more
  const roomy = (n) => (n.key.startsWith("stor") ? 5 : n.key.startsWith("sto") ? 1.8 : 1), tips = [...BIG.values()].reduce((sum, n) => sum + (n.k && !n.kids.length ? roomy(n) : 0), 0), step = (Math.PI * 2) / (tips + PAD * firsts.length); let a = 0;
  const place = (n) => { if (!n.kids.length) { const own = step * roomy(n); n.a = a + own / 2; a += own; n.span = own; return n.a; } const from = a, r = n.kids.map(place); n.span = a - from; return (n.a = (r[0] + r.at(-1)) / 2); };
  firsts.forEach((n, i) => { a += (step * PAD) / 2; place(n); a += (step * PAD) / 2; n.a = lerp(n.a, ((i + 0.5) / firsts.length) * Math.PI * 2, 0.86); n.span = (Math.PI * 2) / firsts.length; });
  const zero = lerp(BIG.get("s").a, BIG.get(GOAL).a, 0.8);
  for (const n of BIG.values()) { n.a = (n.a ?? zero) - zero; n.at = polar(RING[n.k], n.a); n.dir = [Math.cos(n.a), Math.sin(n.a)]; n.size = n.k === 1 ? 620 : Math.min([0, 0, 420, 250, 170][n.k] ?? 130, Math.max(46, n.span * RING[n.k] * 0.8)); n.mine = GOAL.startsWith(n.key); n.group = shared(n.key, GOAL); }
  BIG.get("").size = 620;
}
/** A rail leaves one letter and arrives at the next in the direction each of them faces. */
export const bend = (p, dp, q, dq, n = 14) => { const h = Math.abs((q[0] - p[0]) * (dp[0] + dq[0]) + (q[1] - p[1]) * (dp[1] + dq[1])) * 0.27; return cubic(p, [p[0] + dp[0] * h, p[1] + dp[1] * h], [q[0] - dq[0] * h, q[1] - dq[1] * h], q, n); };
/** A branch is as thick as the number of words it carries: the square root, so that its area adds up. */
export const girth = (words) => 24 * Math.sqrt(words);
// rails sorted into bundles that are drawn in one stroke: [group, thickness, lines]. A run of letters with no fork in it is one line
const bundles = new Map();
for (const n of BIG.values()) if (n.k && !n.mine) {
  if (n.up.line && n.up.words === n.words) { n.line = n.up.line; n.line.push(n.at); continue; }
  const t = Math.round(Math.log2(n.words) * 2), key = n.group + ":" + t; if (!bundles.has(key)) bundles.set(key, { group: n.group, thick: girth(2 ** (t / 2)), lines: [] });
  n.line = bend(n.up.k ? n.up.at : polar(200, n.a), n.up.k ? n.up.dir : n.dir, n.at, n.dir, n.k < 3 || n.group > 2 ? 16 : n.k < 4 ? 8 : 5); bundles.get(key).lines.push(n.line);
}
// a stroke costs less when its lines lie close together, so a large bundle is drawn in several strokes
export const RAILS = [...bundles.values()].sort((a, b) => a.thick - b.thick).flatMap((r) => range(Math.ceil(r.lines.length / 60), (i) => ({ ...r, lines: r.lines.slice(i * 60, i * 60 + 60) })));
const eight = range(8, (i) => polar(1, (i / 8) * Math.PI * 2 + 0.39));
export const BUDS = range(6, (g) => [...BIG.values()].filter((n) => n.end && n.group === g).map((n) => eight.map((q) => [n.at[0] + q[0] * 74, n.at[1] + q[1] * 74])));
export const TILES = [...BIG.values()].filter((n) => n.k && !n.mine);
export const NEAR = [...BIG.values()].filter((n) => n.end && n.key.startsWith("stor"));
/** How many of the 1,023 words begin this way. */
export const left = (start) => BIG.get(start)?.words ?? 0;
