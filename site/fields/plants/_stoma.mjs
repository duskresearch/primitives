// Where the pores of skin() in parts.mjs are, so that things can go in and out of them. The same sums as there: pore 0 at 0,0, before the skin is turned.
import { hash, mod, rad, range, spread } from "../../engine/math.mjs";
const HEX = 58, corner = (q, r, i) => { const x = Math.sqrt(3) * HEX * (q + r / 2), y = 1.5 * HEX * r, a = rad(60 * i - 30), p = [x + HEX * Math.cos(a), y + HEX * Math.sin(a)], id = Math.round(p[0] * 3.1) * 7919 + Math.round(p[1] * 3.1) * 104729; return [p[0] + 13 * spread(id, 1), p[1] + 13 * spread(id, 2)]; };
const hole = (q, r) => mod(q - r, 3) === 0 && ((q === 0 && r === 0) || hash(q * 131 + r * 7, 3) > 0.42);
export const PORES = range(17, (j) => range(33, (i) => [i - 16, j - 8])).flat().filter(([q, r]) => hole(q, r)).map(([q, r]) => {
  const cs = range(6, (i) => corner(q, r, i)); return q || r ? { c: [0, 1].map((k) => cs.reduce((a, p) => a + p[k], 0) / 6), turn: Math.PI * spread(q * 57 + r * 131, 9) * 0.8 } : { c: [0, 0], turn: 0 };
}).filter((p) => Math.hypot(...p.c) < 620);
