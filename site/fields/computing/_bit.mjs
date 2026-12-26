// The number card on the bit and adder pages. It turns over the way the bits do, so a new number always comes round on the back of the old one.
import { tile } from "./parts.mjs";

/** How far a row of bits is through its change, 0 to 1. The bit that is furthest from rest decides, and the leftmost one if they turn together. A row at rest gives 1. */
export const midway = (bits) => { let u = 1, far = 1e-4; for (const b of bits) { const m = Math.min(b, 1 - b); if (m > far + 1e-3) { far = m; u = b; } } return u; };
/** card(w, look, { u, text, ...as for a tile }): u from 0 to 1 is one turn, edge on at a half. Change the text there. open: 0 is edge on, 1 is facing us */
export function card(w, look, { u = 1, open = 1, at, h = 16, ...o }) {
  if (open <= 0) return;
  const tip = (Math.atan2(w.eye[2], -w.eye[1]) * 180) / Math.PI; // the camera looks down, so the card is edge on a little before or after a quarter turn
  const a = open < 1 ? -(1 - open) * (90 + tip) : u < 0.5 ? 2 * u * (90 - tip) : -2 * (1 - u) * (90 + tip);
  tile(w, look, { ...o, at, h: h * Math.min(1, open * 5), turn: Math.abs(a) > 0.01 ? [["x", a]] : [] });
}
