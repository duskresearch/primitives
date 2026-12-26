// The geometry of the iris: twelve leaves, each on a fixed pin, each with a second pin in a slot of the drive ring.
// The front page draws its own iris from it, and Optics builds the solid one (fields/optics/parts.mjs).
// Ten drawing units are about 1 mm. `open` is the diameter of the hole in millimeters, 1 to 15.6 (at 20 the leaves are tucked fully away).
import { TAU, clamp, polar, rad, turn } from "./math.mjs";

export const EDGE = 104, PIVOT = 146, PIN = 30, UNIT = 5.1, LEAVES = 12, BASE = rad(236);
export const irisRadius = (open) => open * UNIT;
export const swing = (open) => 2 * Math.asin(clamp((EDGE - open * UNIT) / (2 * PIVOT), 0, 0.5));
const LEAF = (() => {
  const p = [], at = (d, r) => p.push(polar(r, rad(d)));
  at(-6, 157); for (let d = -4; d <= 100; d += 3) at(d, 158);
  for (let i = 1; i <= 12; i++) at(100 + (40 * i) / 12, EDGE + 54 * Math.cos((Math.PI / 2) * (i / 12)));
  for (let d = 137; d >= -4; d -= 3) at(d, EDGE);
  at(-6, EDGE + 1);
  return p;
})();
/** A point of a leaf that lies along +x, turned about its pin by th and carried to place k of the ring. */
export const put = (q, k, th) => turn(turn(q, th, [PIVOT, 0]), BASE + (k * TAU) / LEAVES);
export const leafShape = (k, open) => LEAF.map((q) => put(q, k, swing(open)));
export const leafPivot = (k) => put([PIVOT, 0], k, 0);
export const leafPin = (k, open) => put([PIVOT - PIN, 0], k, swing(open));
