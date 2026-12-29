// What the pieces make by themselves for somebody who has been here before: a train, a lamp, a palace, a film camera. The first two are those of the story.
import { PIECES, turnQ } from "./solids.mjs";
export const set = (S) => ({ P: PIECES.map((p) => [...S[p.id][0]]), Q: PIECES.map((p) => turnQ(S[p.id].slice(1))) });
/** A hall with a dome, and a tower beside it. It stands by itself: whoever takes the ball off has taken the dome off. */
export const palace = () => set({ box: [[-14, 30, 45]], ring: [[-14, 30, 99]], ball: [[-14, 30, 143]], rod: [[104, 34, 88]], cone: [[104, 34, 205]], cube: [[-124, 52, 25]], disc: [[-40, -100, 15]], wheel: [[-40, -100, 45], ["z", 40]] });
/** A film camera on its stand. turned: how far the two reels have gone, in degrees */
export const camera = (turned = 0) => set({ ring: [[0, 0, 9]], rod: [[0, 0, 106]], box: [[0, 0, 239]], disc: [[-56, 0, 338], ["x", 90], ["y", turned]], wheel: [[56, 0, 338], ["x", 90], ["y", turned]], cone: [[163, 0, 239], ["y", -90]], ball: [[-112, 74, 43]], cube: [[118, -46, 25], ["z", 24]] });
