// The one move that each page makes in its share video, where the first guess (at the end of this file) is not its best. Everything else about the card is worked out by site/share/draw.mjs.
//   go     the stations after the title screen, one after the other: { to: a step of the page, set: numbers of the drawing, in: seconds to get there, rest: seconds it stays, press: a button to press on leaving }.
//          Without `to` (or with still: true) the camera stays where it is and only the numbers change. frame: what must be in view, in world units.
//          cut: melt into this station instead of traveling to it.
//   back   seconds of the way home. With melt instead, the last station fades into the first picture in that many seconds
//   first  seconds of the first picture before anything goes. length: seconds in all, for a drawing that only runs by its own clock
//   pose   the step that makes the picture (0, the title screen). clock: the drawing's own time in it
//   step   a step chosen by eye, written as in steps.json: "4", "3 > 4" or "2 still". "loop" lets the drawing run by its own clock
//   mark   the corner for the name of the site: tl tr br bl
//   at     the corner for the words: bl tl br tr l r. zoom and shift [right, down] move the drawing under them, as shares of the card
import { existsSync, readFileSync } from "node:fs"; const chosen = new URL("steps.json", import.meta.url);
/** Page: the step it goes to. With "still" the camera stays and only the drawing changes. "3 > 4" melts into step 3, goes on to step 4 and melts home. */
export const steps = existsSync(chosen) ? JSON.parse(readFileSync(chosen, "utf8")) : {};
export const moves = {
  "optics/rainbow": { at: "bl", zoom: 0.84, shift: [0.19, -0.11], go: [{ to: 8, frame: [-420, -470, 840, 800], in: 2.6, rest: 1.1 }], back: 2.2 },
  "objects/zipper": { go: [{ set: { S: 236, tab: 1 }, in: 1.9, rest: 0.5 }], back: 1.7, first: 0.9 },
  "spacetime/black-hole": { first: 0.8, go: [{ to: 1, in: 3.2, rest: 0.4 }], back: 2.6 },
  "chess": { first: 1, melt: 0.7, go: [{ to: 1, in: 1.7, rest: 0.2 }, { to: 3, in: 1.7, rest: 0.4 }, { to: 5, in: 1.7, rest: 0.3 }, { to: 8, in: 1.8, rest: 0.8 }] },
  "weather": { wide: 470 },
  "mechanics/pin-tumbler-lock": { go: [{ to: 7, in: 2.8, rest: 0.8 }], back: 2.2 },
  // chosen by eye
  "optics/concave-mirror": { step: "3 > 4" },
  "optics/telescope": { step: "8 > 9" },
  "optics/mirage": { step: "6 > 7" },
  "optics/blind-spot": { step: "2 > 3" },
  "perception/cafe-wall": { step: "1 > 2" },
  "music/standing-wave": { step: "7 > 8" },
  "mechanics/leverage": { step: "2 > 3" },
  "motion/energy": { step: "2 > 3" },
  "materials/tempered-glass": { step: "6 > 7" },
  "materials/slip": { step: "2 > 3" },
  "materials/concrete": { step: "4 > 5" },
  "materials/composite": { step: "5 > 6" },
  "objects/click-pen": { step: "3 > 4" },
  "body/joints": { step: "2 > 3" },
  "watches/gear-train": { step: "7 > 8" },
  "typography/serif": { step: "7 > 8" },
  "flight/propeller": { step: "3 > 4" },
  "flight/heeling-and-righting": { step: "1" },
  "textiles/satin": { step: "4 > 5" },
  "textiles/spinning": { step: "4 > 5" },
  "textiles/ply": { step: "2 > 3" },
  "internet/fiber": { step: "3 > 4" },
  "mathematics/spiral": { step: "6 > 7" },
  "voting/median-voter": { step: "2 > 5" },
  "color/fluorescence": { zoom: 0.95 },
  "music/consonance": { zoom: 0.8 },
  "music/doppler-shift": { zoom: 0.66 },
  "mechanics/flywheel": { zoom: 1.2 },
  "electricity/ac-and-dc": { at: "tr" },
  "water/water-tower": { at: "bl" },
  "animals": { zoom: 0.8 },
  "animals/slithering": { zoom: 0.95 },
  "devices/antenna": { zoom: 0.66 },
  "typography/x-height": { zoom: 0.72 },
  "wheels/freewheel": { at: "bl" },
  "computing/merge-sort": { zoom: 0.6 },
  "statistics/survivorship-bias": { zoom: 0.95 },
  "statistics/confounding": { at: "bl" },
  "ai/embedding": { zoom: 0.66 },
  "voting/plurality": { at: "tr" },
  "internet/rerouting": { at: "tr" },
  "chess/pawn": { at: "tl" },
  "sports/topspin": { at: "tr" },
  "mathematics/pigeonhole-principle": { at: "bl" },
  "voting/borda-count": { zoom: 0.6 },
  "language/abjad": { at: "tl" },
  "sports/restitution": { zoom: 0.95 },
  "astronomy/eccentricity": { zoom: 1.2 },
  "language/consonant": { zoom: 0.66 },
  "statistics/false-positives": { zoom: 0.66 },
  "voting/electoral-college": { at: "tr" },
  "internet/key-exchange": { zoom: 0.66 },
  "mathematics/tessellation": { pose: 5, step: "3 > 4" },
  "photography/bayer-filter": { pose: 8, step: "3 > 4" },
  "cinema/frame-rate": { pose: 4, step: "1 > 2" },
  "flight/roll": { pose: 9, step: "1 > 5" },
};
/** What a page does when nobody has chosen. A field travels down its whole drawing. A primitive goes to one of its steps and back: the one named in steps.json, or else the first. site/share/choose.mjs writes that file. */
export function guess(study, { restless, to }) {
  if (study.flow) { const n = study.stops.length; return { first: 0.9, melt: 0.7, go: Array.from({ length: n }, (_, i) => ({ to: i + 1, in: i ? 0.85 : 1.1, rest: 0 })) }; }
  if ((restless && !to) || to === "loop") return {}; const [step, still, then] = String(to ?? 1).split(" "); if (still === ">") return { first: 1.3, melt: 0.7, go: [{ to: +step, cut: true, in: 0.8, rest: 0.4 }, { to: +then, in: 2, rest: 1 }] }; return { go: [{ to: +step, ...(still ? { still: true } : {}), in: 2, rest: 0.8 }], back: 1.8 };
}
