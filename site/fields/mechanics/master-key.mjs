import { TAU, clamp, lerp, phase } from "../../engine/math.mjs";
import look from "./look.mjs";
import { MASTER, ROOMS, X, board, endOn, section, turned } from "./_master-key.mjs";

const PIN = X(2), DEG = TAU / 360, GONE = { own: 1, km: 1, k1: 1, k2: 1 }, WALL = -1000, SIDE = { frame: [-155, -190, 455, 380], tall: [-152, -230, 440, 470] }; // the key board hangs WALL to the left of the door, and the camera walks from one to the other
/** The keys in door j: its own, the master, and on the last screen key 1 or key 2 in both doors at once. */
const keysIn = (s, j) => [{ cuts: ROOMS[j], k: s.own, name: String(j + 1) }, { cuts: MASTER, k: s.km }, { cuts: ROOMS[0], k: s.k1, name: "1" }, { cuts: ROOMS[1], k: s.k2, name: "2" }].filter((q) => q.k < 0.99);
const spin = (s, j) => turned(ROOMS[j], keysIn(s, j), s.twice, s.turn * DEG);
/** Doors slide out from behind the first: one, then two, then three. */
const place = (s, j) => [0, (Math.min(j, s.doors) - s.doors / 2) * 232];
/** The door whose key the reader holds: door 2 for key 2, otherwise door 1. */
const held = (s) => (s.k2 < 0.5 ? 1 : 0);
const grip = (s) => { const j = held(s), a = place(s, j); return [a[0] - 84, a[1] + 50 + 60 * Math.cos(spin(s, j))]; };

export default {
  ask: "How can one key open every room, when each room's own key opens only that room?",
  opening: { ...GONE, twice: 1, turn: 0, line: 0, ends: 0, twin: 0, doors: 0 },
  ...SIDE,
  title: { set: {}, room: [0.425, 0, 1, 1], frame: [WALL - 506, -452, 828, 900], tallRoom: [0, 0, 1, 0.8], tall: [WALL - 176, -452, 502, 870] },
  beats: [
    { say: "Each steel key opens one room. The brass key opens all of them. Yet up close it is a key like any other, with five cuts.", at: "bl", on: "wood", flood: look.wood, set: {}, frame: [WALL + 10 - 342, -380, 684, 440], tall: [WALL + 75 - 180, -395, 360, 420] },
    { say: "Here is an ordinary lock in a door, both cut open. Each pin is split in two. The right key lifts every split to one line, and the bronze plug around it can turn.", at: "l", set: { own: 0, twice: 0, line: 1 }, ...SIDE },
    { say: "Any other key leaves the splits too high or too low. The pins cross the line, and the plug is stuck.", at: "l", set: { km: 0, twice: 0, line: 1 } },
    { say: "The locksmith splits every pin a second time.", size: "l", at: "r", room: [0, 0, 0.6, 1], on: "wood", flood: look.wood, set: { own: 0, twice: 1, line: 1 }, frame: [131, -72, 156, 150], tall: [PIN - 70, -90, 140, 190] },
    { say: "Now each pin has a thin brass slice in it. Seen from the end, the room key holds this pin's upper split at the edge of the plug, and the slice turns with the plug.", at: "r", room: [0, 0, 0.62, 1], set: { own: 0, ends: 1 }, frame: [PIN - 128, -106, 256, 252], tallRoom: [0, 0.07, 1, 0.8], tall: [PIN - 92, -152, 190, 292] },
    { say: "The master key lifts this pin higher. That puts the lower split at the edge, and the slice stays behind.", at: "bl", room: [0, 0, 1, 0.8], set: { own: 0, ends: 1, twin: 1 }, frame: [PIN - 235, -112, 470, 252], tallRoom: [0, 0.05, 1, 0.84], tall: [PIN - 112, -236, 224, 480] },
    { say: "All five pins have two splits now. The room key brings one split in every pin to the line, and the plug turns.", at: "l", set: { own: 0, line: 1, turn: 34 }, frame: [-152, -120, 412, 250], tall: SIDE.tall },
    { say: "The master key brings the other split in every pin to the line, and the plug turns again.", at: "l", set: { km: 0, line: 1, turn: 34 } },
    { say: "Each door has one set of splits that fits only its own key.", at: "r", set: { own: 0, doors: 2 }, frame: [-150, -350, 530, 710], tall: [-158, -350, 546, 710] },
    { say: "The other set is the same in every door. One key, cut to fit that set, turns in them all.", at: "r", set: { km: 0, doors: 2, turn: 40 } },
  ],
  play: { say: "Turn the key by its edge. It fits only one of these doors. Find the key that turns in both.", at: "r", set: { ...GONE, k1: 0, doors: 1, turn: 0 }, frame: [-156, -232, 536, 480], tall: [-158, -232, 546, 480] },
  handles: [{ key: "turn", min: 0, max: 80, label: "Turn of the key, in degrees", from: 11, value: (s) => { const j = held(s), n = Math.round(spin(s, j) / DEG); return s.km < 0.5 ? `The master key is turned ${n} degrees in both doors` : `Key ${j + 1} is turned ${n} degrees in door ${j + 1} and stuck in door ${2 - j}`; }, at: (s) => grip(s), drag: (p, s) => Math.acos(clamp((p[1] - place(s, held(s))[1] - 50) / 60)) / DEG }],
  choices: true, buttons: [["one", "Key 1", "k1"], ["two", "Key 2", "k2"], ["all", "Master key", "km"]].map(([name, label, k]) => ({ name, label, from: 11, lasts: 1.4, set: { k1: 1, k2: 1, km: 1, [k]: 0, turn: 0 } })),
  draw(g, s, { tall, view }) {
    if (view[0] < WALL + 530) g.with({ at: [WALL, 0] }, () => board(g, look, {}));
    // The side view and the end view are two cuts through the same pin, so the lock turns around that pin to face us. Then the plug turns, and a second lock slides out from behind.
    const face = phase(s.ends, 0, 0.55) * (TAU / 4), c = Math.cos(face), n = Math.sin(face), part = phase(s.twin, 0.45, 1), roll = 50 * DEG * phase(s.ends, 0.5, 1);
    if (view[2] > -170 && c > 0.012) g.with({ at: [PIN * (1 - c), 0], scale: [c, 1] }, () => { for (const j of [2, 1, 0].filter((k) => k < s.doors + 0.99)) section(g, look, { at: place(s, j), room: ROOMS[j], keys: keysIn(s, j), twice: s.twice, turn: s.turn * DEG, line: s.line, cut: phase(s.doors, 0, 1), slab: phase(s.ends, 0, 0.5), name: s.doors > 0.5 ? String(j + 1) : null }); });
    if (n > 0.012) g.with({ at: [PIN * (1 - n), 0], scale: [n, 1] }, () => { for (const m of part > 0 ? [1, 0] : [0]) endOn(g, look, { at: tall ? [PIN, (m ? 1 : -1) * 118 * part] : [PIN + (m ? 1 : -1) * 118 * part, 0], room: ROOMS[0], i: 2, cuts: m ? MASTER : ROOMS[0], master: !!m, turn: roll, top: tall ? lerp(-146, -92, part) : -146 }); });
  },
  notes: {
    answer: "The master key is an ordinary key. The locks are the unusual part, because every pin is split at two heights. The room's own key brings the first set of splits level, and the master key brings the second. Each door has a different first set, and all the doors share the second.",
    meet: [
      ["Hotels", "The key on the housekeeper's ring is cut to fit the splits every room shares. The guest's key fits the splits in one room."],
      ["Schools and offices", "Large buildings add more levels. One key opens a floor, and the key above it opens every floor."],
      ["The front door of an apartment building", "The same trick turned around. Every resident's own key opens the one lock they share."],
      ["Locks with two cylinders", "A safer and more expensive lock has two cylinders in it, one for the room's key and one for the master key."],
    ],
    number: ["32", "Five pins with two splits each line up in 2 × 2 × 2 × 2 × 2 ways. So 32 different keys fit each lock on this page, though only two were meant to. Extra splits make a lock easier to pick."],
    wrong: ["A master key has a special shape that beats any lock.", "It only opens locks that were built for it. In an ordinary lock, with one split in each pin, it is one more wrong key."],
    about: { name: "Master keying", wiki: "https://en.wikipedia.org/wiki/Master_keying" }, see: ["mechanics/pin-tumbler-lock", "mechanics/lever-lock", "mechanics/combination-lock"],
  },
};
