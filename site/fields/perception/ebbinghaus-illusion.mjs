import { TAU, add, lerp, phase, polar, rad, range } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { card, disc } from "./parts.mjs";

// Every orange disc on this page has the radius ME. The dark ones come in two sets: six giants and eight small ones.
// A ring is a chain of discs. Pulled from the bottom, it unrolls onto the shelf and stands in line.
const ME = 46, BIG = 72, WIDE = 152, SMALL = 17, NEAR = 74, SHELF = WIDE + BIG;
// standing on the shelf, an orange disc has its middle at y = FLOOR. From the close-up on (low: 1) it stays there, and the rings form around it
const FLOOR = SHELF - ME, middle = (s) => [0, FLOOR * s.low];
const HOME = [371, SHELF - NEAR - SMALL], HOME_TALL = [0, 340];
// disc k of a chain of n around c. pulled counts the discs that have left the ring, way is -1 for a line running left, 1 for right.
const chain = (k, n, c, ring, step, pulled, way) => { const j = k - pulled; return j >= 0 ? polar(ring, TAU / 4 + (way * j * TAU) / n, c) : [c[0] - way * j * step, c[1] + ring]; };
// the ring in the reader's hands can't be tighter than its discs allow
const reach = (s) => Math.max(s.dist, ME + s.size + 4, s.size * 2.65 + 3);

export default {
  ask: "Why does a disc look smaller among big neighbors?",
  opening: { up: 0, roll: 0, low: 0, away: 0, card: 0, swap: 0, size: SMALL, dist: NEAR, twin: 0 },
  frame: [-206, -262, 700, 498], tall: [-232, -226, 464, 676],
  title: { set: { up: 1 }, frame: [-150, -254, 730, 456], tall: [-230, -246, 460, 690], at: "br", room: [0, 0, 1, 1] },
  beats: [
    { say: "Two orange discs sit among dark ones. The one with big neighbors looks smaller.", at: "r", room: [0, 0, 1, 1], set: {} },
    { say: "Lay a card over the page with two holes in it. The neighbors are gone, and the discs match. They are the same size.", at: "bl", set: { card: 1 }, frame: [-250, -262, 744, 516], tall: [-246, -238, 492, 706] },
    { size: "l", say: "Beside giants, the orange disc is a runt. Beside runts, it is a giant.", at: "tr", set: { roll: 1 }, frame: [-272, 40, 650, 226], tall: [-206, 30, 420, 250] },
    { say: "The closer you come, the bigger its picture in your eye.", at: "tr", room: [0, 0, 1, 1], set: { roll: 1, low: 1 }, frame: [-122, 92, 252, 158], tall: [-84, 76, 152, 196] },
    { say: "Step back and it shrinks, and its neighbors shrink along with it. The comparison never changes, so that seems to be what the brain goes by.", at: "r", set: { away: 1, low: 1 }, room: [0, 0, 1, 1], frame: [-98, 40, 530, 336], tall: [-172, -12, 344, 400] },
    { say: "Trade the giants for small neighbors. Now the disc wins the comparison, so the brain sees it swell. The disc itself has not changed.", at: "r", room: [0, 0, 1, 1], set: { away: 1, low: 1, swap: 1 } },
  ],
  play: { say: "The orange discs are equal. Pull one dark disc in or out, and size another by its edge, until they look equal too.", at: "r", room: [0, 0, 1, 1], set: { away: 1, low: 1, swap: 1, size: 48, dist: 146, twin: 1 }, frame: [-254, -80, 774, 490], tall: [-228, -48, 456, 660] },
  handles: [
    { key: "dist", min: 66, max: 190, label: "Distance of the dark discs", from: 7, value: (s) => `The gap to the dark discs is ${Math.round((50 * (reach(s) - ME - s.size)) / ME)} percent of the orange disc's width`, at: (s) => polar(reach(s), rad(-67.5), middle(s)) },
    { key: "size", min: 8, max: 62, label: "Size of the dark discs", from: 7, value: (s) => `Each dark disc is ${Math.round((100 * s.size) / ME)} percent as wide as the orange one`, at: (s) => polar(reach(s) + s.size, rad(112.5), middle(s)) },
  ],
  thumb: 0, strip: [1, 2, 3, 6],
  draw(g, s, { look, view, tall }) {
    const [x0, , x1] = view, q = s.roll, dark = look.petrol;
    // ---- the shelf comes up from below
    const gone = 1 - lerp(phase(q, 0, 0.35), phase(q, 0.68, 0.97), s.low), away = gone * (tall ? 900 : 420), under = 1 - phase(away, 0, 24);
    if (q > 0) {
      const y = SHELF + away, w = look.wood, top = shade(w, 0.28);
      g.rect(x0 - 5, y + 36, x1 - x0 + 10, 26, { fill: g.linear([0, y + 36], [0, y + 62], [[0, alpha(look.shadow, 0.34)], [1, alpha(look.shadow, 0)]]) });
      g.rect(x0 - 5, y - 9, x1 - x0 + 10, 17, { fill: top, stroke: look.edge, width: 1.1 }).rect(x0 - 5, y + 8, x1 - x0 + 10, 28, { fill: g.linear([0, y + 8], [0, y + 36], [[0, shade(w, 0.06)], [1, shade(w, -0.2)]]), stroke: look.edge, width: 1.2 });
      g.line([[x0 - 5, y + 9.4], [x1 + 5, y + 9.4]], { stroke: shade(w, 0.55), width: 1.2, alpha: 0.8 });
      for (let i = 0; i < 5; i++) g.line(range(60, (k) => { const x = lerp(-620, 760, k / 59); return [x, y + 14 + i * 4.6 + 1.5 * Math.sin(x / 71 + i * 1.9) + 0.9 * Math.sin(x / 23 + i)]; }), { stroke: shade(w, -0.38), width: 0.8, alpha: 0.5 });
      for (const [x, k] of [[-256, 1], [31, 0.8], [402, 1.1]]) g.ellipse([x, y + 23], 9 * k, 3.4 * k, { stroke: shade(w, -0.45), width: 0.9, alpha: 0.7 }).ellipse([x, y + 23], 4 * k, 1.5 * k, { fill: shade(w, -0.45), alpha: 0.7 });
    }
    const foot = (p, r) => { if (q > 0.3) g.shadow([p[0] + r * 0.12, SHELF + 1], r * 0.62, 4.5, 0.55 * under * phase(q, 0.3, 0.6) * phase(p[1] + r, SHELF - 26, SHELF)); };

    // ---- the six giants, and the disc in their middle
    const pulled = lerp(-0.5, 5 + (ME + BIG + 6) / 150, phase(q, 0.1, 0.86)), flee = phase(s.swap, 0, 0.66) * 620, off = [60, -52, -96, -135, 180, 120]; // each giant leaves its own way, clear of the words
    if (flee < 600) for (let k = 0; k < 6; k++) { let p = chain(k, 6, [0, 0], WIDE, 150, pulled, -1); if (flee) p = polar(flee, rad(off[k]), p); p = add(p, middle(s), 1 - phase(q, 0.7, 1)); foot(p, BIG); disc(g, look, p, BIG, { color: dark, lift: 5 }); }
    const drop = phase(q, 0.72, 0.95), me = [0, lerp(middle(s)[1], FLOOR, drop)];
    foot(me, ME); disc(g, look, me, ME, { lift: 4 });

    // ---- the eight small ones, and the disc in theirs
    if (s.away < 0.999) {
      const start = tall ? HOME_TALL : HOME, x = lerp(lerp(start[0], HOME[0], phase(q, 0, 0.3)), 2 * ME + 26, phase(q, 0.55, 0.95)) + s.away * 900;
      const c = [x, lerp(start[1], HOME[1], phase(q, 0.08, 0.36)) - (tall ? 0 : 232 * phase(s.up, 0.42, 1))], out = lerp(-0.5, 7 + (ME + SMALL + 5) / 38, phase(q, 0.16, 0.9));
      for (let k = 0; k < 8; k++) { const p = chain(k, 8, c, NEAR, 38, out, 1); foot(p, SMALL); disc(g, look, p, SMALL, { color: dark, lift: 1.6 }); }
      const p = [c[0], lerp(c[1], FLOOR, drop)]; foot(p, ME); disc(g, look, p, ME, { lift: 4 });
    }

    // ---- small neighbors arrive around the first disc, and stay for the reader
    if (s.swap > 0) for (let k = 0; k < 8; k++) disc(g, look, polar(lerp(680, reach(s), phase(s.swap, 0.2 + 0.02 * k, 0.86 + 0.02 * k)), rad(22.5 + 45 * k), middle(s)), s.size, { color: dark, lift: Math.min(5, 0.4 + s.size * 0.07) });
    if (s.twin > 0) { const k = 1 - phase(s.twin, 0.2, 1); disc(g, look, tall ? [420 * k, 372 + FLOOR] : [388 + 560 * k, FLOOR - 128], ME, { lift: 4 }); }

    // ---- the card, with two round holes a finger wider than the discs
    if (s.card > 0) {
      const k = 1 - phase(s.card, 0, 1), hole = ME + 7;
      g.with({ at: [-1120 * k, -210 * k], rot: rad(-13 * k) }, () => {
        const holes = [[0, 0, hole], [...(tall ? HOME_TALL : HOME), hole]], box = tall ? [-238, -228, 476, 684] : [-240, -234, 724, 478];
        card(g, look, box, holes, { lift: 9 });
        g.rect(box[0] + 13, box[1] + 13, box[2] - 26, box[3] - 26, { stroke: look.rule, width: 1.2 }).rect(box[0] + 17, box[1] + 17, box[2] - 34, box[3] - 34, { stroke: look.rule, width: 0.8 });
        for (const c of holes) { const ring = (d) => range(72, (i) => polar(hole, (i / 72) * TAU, add(c, d))); g.with({ clip: ring([0, 0]) }, () => { for (const d of [[2.5, 3.6], [4.4, 6.4]]) g.poly([[add(c, [-90, -90]), add(c, [90, -90]), add(c, [90, 90]), add(c, [-90, 90])], ring(d)], { fill: look.shadow, alpha: 0.17, rule: "evenodd" }); }).circle(c, hole, { stroke: look.edge, width: 1.1 }); } // the card's shadow falls into its holes
      });
    }
  },
  notes: {
    answer: "The picture of a disc in your eye grows and shrinks as you move, so the brain can't judge size from that picture alone. It seems to compare the disc with what sits beside it. Among big neighbors the disc loses and looks smaller. Among small ones it wins and looks bigger. In the Ebbinghaus illusion, nearby edges may tug on each other too.",
    meet: [["Engagement rings", "Jewelers set a ring of tiny stones around a diamond, called a halo, to make the one in the middle look bigger."], ["Chicks", "Chicks four days old fall for it. They were trained to find food by a big or a small disc, and the neighbors fooled them too."], ["Young children", "Under the age of seven or so, children are fooled much less than adults. The habit of comparing grows with age."], ["Psychology books", "Many call it the Titchener circles. Edward Titchener put the figure, credited to Hermann Ebbinghaus, in front of English readers in 1901."]],
    number: ["5 to 10%", "About how much the two discs seem to differ to adults. It depends on the layout and on how you ask."],
    wrong: ["Only the size of the neighbors matters.", "Distance matters too. Small discs crowded in close make the middle one look bigger. Push them away and the effect fades, and it can even turn around."],
    about: { name: "Ebbinghaus illusion", wiki: "https://en.wikipedia.org/wiki/Ebbinghaus_illusion" }, see: ["color/simultaneous-contrast", "optics/simultaneous-contrast", "cartography/map-scale"],
  },
};
