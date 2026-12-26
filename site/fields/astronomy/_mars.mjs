// Where Earth and Mars really are on any day, and where Mars then sits among the stars.
// Positions come from the Jet Propulsion Laboratory's approximate orbits (made for 1800 to 2050, where they are good to a small part of a degree). The path from 1580 to 1596 runs the same numbers further back.
// Units: 100 = the average distance from Earth to the Sun. x right, y away, z north. Turned so that Mars on February 19, 2027 is straight ahead (+y).
import { mod, rad, range } from "../../engine/math.mjs";

const EARTH = [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0];
const MARS = [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343];
const PASS = 2461456.1, AHEAD = 150.45; // the day Earth passes Mars, and the direction it is seen in then
const place = (K, day) => {
  const T = (day + PASS - 2451545) / 36525, [a, e, inc, L, peri, node] = range(6, (i) => K[i] + K[i + 6] * T), w = rad(peri - node), M = rad(mod(L - peri + 180, 360) - 180), o = rad(node - AHEAD + 90), i = rad(inc);
  let u = M; for (let k = 0; k < 8; k++) u -= (u - e * Math.sin(u) - M) / (1 - e * Math.cos(u));
  const r = 100 * a, x = r * (Math.cos(u) - e), y = r * Math.sqrt(1 - e * e) * Math.sin(u), p = x * Math.cos(w) - y * Math.sin(w), q = x * Math.sin(w) + y * Math.cos(w);
  return [p * Math.cos(o) - q * Math.cos(i) * Math.sin(o), p * Math.sin(o) + q * Math.cos(i) * Math.cos(o), q * Math.sin(i)];
};
/** Days are counted from February 19, 2027. */
export const earthAt = (day) => place(EARTH, day), marsAt = (day) => place(MARS, day);
/** How Mars looks from Earth: degrees left of straight ahead (forward is left), degrees up, and how far away it is. */
export function seen(day) { const e = earthAt(day), m = marsAt(day), d = m.map((v, i) => v - e[i]), flat = Math.hypot(d[0], d[1]); return { left: (Math.atan2(-d[0], d[1]) * 180) / Math.PI, up: (Math.atan2(d[2], flat) * 180) / Math.PI, far: Math.hypot(flat, d[2]) }; }
/** Mars stops on these days and turns. */
export const STOP = [-40, 41];

/** Leo, from its real star positions: [name, degrees left, degrees up, brightness]. */
export const LEO = [["Regulus", 10.1395, 11.967, 1.4], ["Eta", 10.1222, 16.763, 3.49], ["Algieba", 10.3329, 19.842, 2.08], ["Adhafera", 10.2782, 23.417, 3.33], ["Rasalas", 9.8794, 26.007, 3.88], ["Epsilon", 9.7642, 23.774, 2.98], ["Zosma", 11.2351, 20.524, 2.56], ["Denebola", 11.8176, 14.572, 2.14], ["Chertan", 11.2373, 15.43, 3.32], ["Rho", 10.5469, 9.307, 3.85], ["Omicron", 9.6858, 9.892, 3.52]].map(([name, h, dec, mag]) => {
  const a = rad(h * 15), d = rad(dec), t = rad(23.4393), y = Math.sin(a) * Math.cos(d) * Math.cos(t) + Math.sin(d) * Math.sin(t), x = Math.cos(a) * Math.cos(d), z = Math.sin(d) * Math.cos(t) - Math.sin(a) * Math.cos(d) * Math.sin(t);
  return [name, (Math.atan2(y, x) * 180) / Math.PI - AHEAD, (Math.asin(z) * 180) / Math.PI, mag];
});
export const LION = [[5, 4], [4, 3], [3, 2], [2, 1], [1, 0], [0, 8], [8, 7], [7, 6], [6, 2], [6, 8]];
