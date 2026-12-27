import { clamp, lerp, part, range } from "../../engine/math.mjs";
import { DEEP, LOFT, ROOMS, SIDE, cordEnd, inHeap, inRoom, inRow, notch, plates, room, shell, tray } from "./_bayes-theorem.mjs";
import { dot } from "./parts.mjs";

// 24 dots stand for everything you believe about where the keys are. A clue takes away the dots that don't fit it.
// The state holds how carefully each room has been searched (0 to 1) and whether the clink has been heard.
const DOTS = ROOMS.flatMap((r) => range(r.n, (k) => ({ r, k })));
// the order in which dots land in the tray during the story, then the rest
const LAND = [["hall", 7], ["hall", 6], ["hall", 5], ["hall", 4], ["hall", 3], ["hall", 2], ["hall", 1], ["sitting", 3], ["bed", 3], ["sitting", 2], ["bed", 2], ["sitting", 1], ["bed", 1]];
const rest = DOTS.filter((d) => !LAND.some(([key, k]) => key === d.r.key && k === d.k)).reverse(); DOTS.forEach((d) => { const i = LAND.findIndex(([key, k]) => key === d.r.key && k === d.k); d.slot = i >= 0 ? i : LAND.length + rest.indexOf(d); });
/** How far a dot has gone: 0 in its room, 1 in the tray. */
function gone({ r, k, slot }, s) {
  const wide = Math.min(1 / r.n, 0.2), out = (r.n - k) / r.n, searched = part(s[r.key], out - wide, out - 0.004);
  const left = Math.round(r.n * (1 - s[r.key])), keep = Math.round(left * r.fits), from = 0.08 + clamp((slot - 6) / 7) * 0.62;
  return Math.max(searched, k >= keep && k < left ? part(s.clink, from, from + 0.22) : 0);
}
const inTray = (d, s) => { const a = inRow(d.slot), b = inHeap(d.r, d.k); return [lerp(a[0], b[0], s.extra), lerp(a[1], b[1], s.extra)]; };
/** Out over the edge of the floor, then down in front of the house. */
function path(d, u, s) {
  const a = inRoom(d.r, d.k), b = inTray(d, s), edge = [a[0], d.r.y - 2]; if (u < 0.28) return [a[0], lerp(a[1], edge[1], (u / 0.28) ** 2)];
  const v = (u - 0.28) / 0.72; return [lerp(edge[0], b[0], v), lerp(edge[1], b[1], 0.25 * v + 0.75 * v * v)];
}
/** Which dots have gone, and how many are left in the house. */
const tally = (s) => { const u = DOTS.map((d) => gone(d, s)), extra = s.extra > 0.5 ? 1 : 0; return { u, extra, left: u.filter((v) => v < 0.5).length + extra, still: (r) => DOTS.filter((d, i) => d.r === r && u[i] < 0.5).length }; };
const called = (r) => ({ sitting: "sitting room", bath: "bathroom", bed: "bedroom" })[r.key] ?? r.key;
const HOUSE = [-205, -548, 410, 625], TALL = [-200, -550, 400, 622];

export default {
  ask: "How should a new clue change what you believe?",
  opening: { hall: 0, kitchen: 0, sitting: 0, bath: 0, bed: 0, clink: 0, loft: 0, extra: 0, plate: 1, shelf: 1 },
  frame: HOUSE, tall: TALL, thumb: 0, strip: [1, 2, 4, 6],
  title: { set: { plate: 0, shelf: 0 }, room: [0.575, 0.045, 0.96, 1.1], frame: [-200, -548, 400, 625], tall: [-200, -552, 400, 560] },
  beats: [
    { say: "The keys are lost somewhere in this house. Share out 24 dots, more of them to the likelier rooms. The hall gets eight, the kitchen six, and the loft none at all.", at: "l", room: [0.36, 0.03, 0.97, 1.02], set: {}, frame: [-200, -550, 400, 566], tall: TALL },
    { say: "Search the hall. No keys. A search like that would find them three times out of four, so three out of four of its dots go.", at: "l", set: { hall: 0.75 }, frame: [-198, -150, 236, 226], tall: [-196, -212, 206, 296] },
    { say: "Nobody has been in the kitchen. It still has its six dots, but now that is six of 18. Its chance has gone up from 25 percent to 33.", at: "r", set: { hall: 0.75 }, frame: [-140, -276, 340, 352], tall: TALL },
    { say: "Then a clue: the keys clinked when they fell. Tiles always clink. Bare wood does half the time, and a rug one time in four. Each room keeps the dots that fit.", at: "r", set: { hall: 0.75, clink: 1 }, frame: [-196, -392, 392, 330], tall: [-186, -404, 262, 372] },
    { say: "The bathroom has tiles too, so the clue fits it as well as the kitchen. The kitchen still leads six to two, because it started ahead.", at: "r", set: { hall: 0.75, clink: 1 }, frame: [-14, -278, 210, 276], tall: [-8, -282, 200, 284] },
    { say: "The keys were in the loft, where you gave them no chance.", size: "l", at: "tl", room: [0.37, 0.09, 1.07, 1.02], set: { hall: 0.75, clink: 1, loft: 1 }, frame: [-116, -549, 232, 190], tall: [-114, -550, 200, 344] },
    { say: "When a clue comes, start with the dots you had. Keep each room's dots as far as they fit the clue, then count again. That is Bayes' theorem. Dots are only ever taken away, so a belief that starts at zero stays at zero.", at: "l", set: { hall: 0.75, clink: 1, loft: 1 }, frame: HOUSE, tall: TALL },
  ],
  play: { say: "Now the loft has one dot, worth 4 percent. Pull the lamp cords to search the other rooms, and find what it takes to make that dot worth 50.", at: "l", set: { hall: 0, clink: 0, loft: 1, extra: 1 }, frame: HOUSE, tall: TALL },
  handles: ROOMS.map((r) => ({ key: r.key, min: 0, max: 1, label: `How carefully the ${called(r)} is searched`, value: (s) => { const { still, left, extra } = tally(s); const n = still(r); return `The ${called(r)} has ${n ? `${n} of its ${r.n}` : "none of its"} dots left, and the loft is worth ${Math.round((100 * extra) / left)} percent`; }, from: 8, at: (s) => cordEnd(r, s[r.key]), drag: (p) => notch(r, (p[1] - cordEnd(r, 0)[1]) / 30) })),
  draw(g, s, { look, thumb, tall }) {
    const { u, extra, left, still } = tally(s), share = (n) => (s.plate > 0.5 && !thumb ? Math.round((100 * n) / left) + "%" : "");
    const color = (d) => (d.r.red ? look.red : look.blue);
    g.shadow([14, 2], SIDE * 1.22, 30, 0.5);
    for (const r of ROOMS) {
      room(g, look, r, s[r.key], share(still(r)));
      for (const [i, d] of DOTS.entries()) if (d.r === r && u[i] === 0) dot(g, look, inRoom(r, d.k), { color: color(d), shadow: d.k < (r.n === 8 ? 4 : r.n > 2 ? 3 : 2) ? 1 : 0 });
    }
    shell(g, look, s.loft, true, share(extra));
    if (s.extra > 0) dot(g, look, [LOFT.dot[0], LOFT.dot[1] - 30 * (1 - s.extra)], { color: look.ochre, alpha: s.extra, shadow: 1 });
    g.with({ at: [0, tall ? 0 : 130 * (1 - s.shelf)] }, () => tray(g, look, () => { DOTS.map((d, i) => [d, u[i]]).filter((e) => e[1] >= 1).sort((a, b) => b[0].slot - a[0].slot).forEach(([d]) => dot(g, look, inTray(d, s), { color: color(d) })); }));
    DOTS.forEach((d, i) => { if (u[i] > 0 && u[i] < 1) dot(g, look, path(d, u[i], s), { color: color(d) }); });
    plates(g, look); // last, so a falling dot never hides a number
  },
  notes: {
    answer: "Treat a belief as shares. Give each possibility a share for how likely it seemed before the clue. Then keep each share only as far as the clue fits it, and compare what is left. That is Bayes' theorem. A possibility can become more likely with no direct evidence, because its rivals lost ground.",
    meet: [
      ["Lost submarines", "When USS Scorpion vanished in 1968, searchers mapped the odds across the sea floor and kept changing the map as the search went on. It was found that year."],
      ["Spam filters", "Many early filters worked this way. Each word in a message is a clue that moves the odds that the message is junk."],
      ["A doctor's questions", "Every answer you give removes some illnesses and leaves others standing. The common ones start ahead."],
    ],
    number: ["0", "No clue can raise a belief that starts here. Any share of nothing is still nothing, so leave a little room for whatever might be true."],
    wrong: ["Strong evidence tells you the answer by itself.", "Evidence only moves a starting point. Two rooms can fit the same clue equally well and still end with different chances, because they began with different chances."],
    about: { name: "Bayes' theorem", wiki: "https://en.wikipedia.org/wiki/Bayes%27_theorem" }, see: ["statistics/false-positives", "statistics/p-value"],
  },
};
