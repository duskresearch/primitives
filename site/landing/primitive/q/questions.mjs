// The questions, as they are in site/landing/questions: the words are part of the drawing. They are fetched when the reader comes near the lamp.
import { Page } from "./stage.mjs"; import * as hole from "./scenes/hole.mjs"; import * as zipper from "./scenes/zipper.mjs"; import { glyph } from "./type.mjs"; import { ASKS } from "./asks.mjs"; import { select } from "./select.mjs";
export { hole }; const SCENES = [hole, zipper];
/** The page they are drawn on, on the canvas that the pieces were on. */
export function open(canvas, film) { select(film); return new Page(canvas); }
/** Everything that is worked out once is worked out ahead, a little at a time: the outlines of the letters, and while the reader holds still a first drawing of each. */
export async function ready(S, rest, pause) { const c = document.createElement("canvas"), T = new Page(c); T.size(S.w, S.h, S.safe, 0.02); T.calm = true; let n = 0; for (const q of ASKS) for (const l of T.letters(q.id)) { glyph(l.id); if (++n % 6 === 0) await rest(); }
  for (const i of ASKS.keys()) { if (!(await pause())) return; T.begin(); SCENES[i].draw(T, SCENES[i].still); } }
/** Draws question i. u: how much of it has passed, b: how much of the passage to the next, still: as one picture. Says whether something in it moves by itself. */
export function draw(S, { i, u, b }, still) {
  S.begin(); S.clear(); S.top = S.band = S.grip = null; S.menu = 1; const q = SCENES[i], next = SCENES[i + 1];
  if (still) { q.draw(S, q.still); return false; } if (b <= 0) { q.draw(S, u); return !!q.live; } if (next) { next.enter(S, b); return !!(q.live || next.live); } q.leave(S, b); return b < 0.62;
}
/** What was drawn ahead is let go. */
export const free = () => zipper.free();
/** From the ball to the first of them. */
export function arrive(S, v) { S.begin(); S.clear(); S.top = S.band = S.grip = null; S.menu = 1; hole.enter(S, v); return true; }
export { actOf } from "./scenes/zipper.mjs";
