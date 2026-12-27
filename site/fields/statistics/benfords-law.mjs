import { clamp, lerp, phase, polar, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { bins, dot, rod } from "./parts.mjs";
import { COUNTRY, FACE, FIRST_RING, GROWTH, PEOPLE, PLATE, RACK, RACK_TALL, RIM, RING, TOWN, YEAR, angle, dial, digitAt, even, first, inBins, onDial, plate } from "./_benfords-law.mjs";

// On a desktop the list runs off the bottom of the page.
const PLACES = [["India", PEOPLE[0]], ["Brazil", 211140729], ["Mexico", 129739759], ["Kenya", 55339003], ["Netherlands", 17877117], ["Iceland", 385663], ["Tuvalu", 9816]];
const KNOB = 0.6, comma = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",");
const pickColor = (look, d) => (d === 1 ? look.red : look.blue);

/** A sign with a country's name and how many people live there. The first digit is painted. */
function card(g, look, y, [name, n]) {
  const all = comma(n), size = 52, w = 398, rest = all.slice(1), d = first(n);
  g.shadow([8, y + 47], w * 0.5, 14, 0.4).rect(-w / 2, y - 46, w, 92, { r: 5, fill: g.linear([0, y - 46], [0, y + 46], [[0, shade(look.wood, 0.28)], [0.4, look.wood], [1, shade(look.wood, -0.24)]]), stroke: look.edge, width: 1.3 });
  g.rect(-w / 2 + 8, y - 38, w - 16, 76, { r: 2, fill: look.cream, stroke: look.edge, width: 1 });
  g.type(name, [-w / 2 + 22, y - 23], 19, { fill: look.ink, italic: true, anchor: "left" });
  g.type(all[0], [-w / 2 + 22, y + 13], size, { fill: pickColor(look, d), weight: 600, anchor: "left" }).type(rest, [-w / 2 + 22 + g.measure(all[0], size, { weight: 600 }), y + 13], size, { fill: look.ink, anchor: "left" });
  dot(g, look, [w / 2 - 32, y], { r: 13, color: pickColor(look, d), shadow: 1 });
}

const WHOLE = [-RIM - 8, -RIM - 32, 2 * RIM + 16, 2 * RIM + 40];

export default {
  ask: "Why do so many numbers start with 1?",
  opening: { cards: 0, bins: 0, drop: 0, rod: 0, dial: 0, town: 0, year: 0, on: 0, turn: 0, count: 0, knob: 0 },
  frame: WHOLE, tall: WHOLE, thumb: 0, strip: [1, 2, 4, 5],
  title: { set: { dial: 1, on: 1 }, room: [0.53, 0.135, 1.06, 0.965], frame: [-RIM, -RIM, 2 * RIM, 2 * RIM], tall: [-RIM * 0.52, -RIM - 50, RIM * 1.6, 2 * RIM + 66] },
  beats: [
    { say: "Take every country's population, and look only at the first digit.", at: "l", set: { cards: 1 }, room: [0.36, 0.085, 0.965, 1], frame: [-206, -46, 412, 466], tallRoom: [0.05, 0.095, 0.95, 0.72], tall: [-199, -46, 398, 594] },
    { say: "Here are 217 countries and territories, one bead each, dropped into bins by first digit. If the digits came up evenly, every bin would fill to the brass rod. But 68 numbers start with 1, and only eight start with 9.", at: "r", set: { bins: 1, drop: 1, rod: 1 }, frame: [-318, -256, 636, 560], tall: [-228, -500, 456, 812] },
    { say: "A town of 1,000 people grows 6 percent a year. Each bead is a year. Its size starts with a 1 for 12 years, and with a 9 for only two. Then it is back to 1.", at: "l", set: { dial: 1, town: 1, year: 40, drop: 1, rod: 1 }, frame: WHOLE, tall: [-RIM * 0.6, -RIM - 24, RIM * 1.68, 2 * RIM + 40] },
    { say: "Getting from 1 to 2 means doubling. From 9 to 10 takes only a ninth more.", size: "l", at: "r", set: { dial: 1, town: 1, year: 51 }, frame: [-118, -RIM - 10, RIM + 190, RIM + 50], tall: [-106, -RIM - 24, RIM + 114, 570] },
    { say: "Now give every country its own place on the dial. They run from about 10,000 people to more than a billion, so they land all the way around. The widest slice catches the most.", at: "l", set: { dial: 1, year: 51, on: 1, count: 1 }, frame: WHOLE, tall: [-RIM * 0.8, -RIM - 20, RIM * 1.6, 2 * RIM + 40] },
    { say: "A thing that grows by the same percent every year spends longest between a 1 and a 2. That slice is 30 percent of the way around. The slice for 9 is less than 5 percent.", at: "r", set: { dial: 1, year: 51, on: 1, count: 1 }, frame: [-150, -RIM - 14, RIM + 164, RIM + 120], tall: [-112, -RIM + 30, RIM + 106, 600] },
  ],
  play: { say: "Turn the brass knob to multiply every population by the same number. An even share of 1s would be 24. Find out how close you can get.", at: "l", set: { dial: 1, year: 51, on: 1, turn: 0.176, count: 1, knob: 1 }, frame: WHOLE, tall: WHOLE },
  handles: [{ key: "turn", min: 0, max: 0.97, label: "Number every population is multiplied by", value: (s) => `Every population times ${(10 ** s.turn).toFixed(1)}, and ${COUNTRY.filter((c) => digitAt(c.t + s.turn) === 1).length} of ${COUNTRY.length} start with 1`, from: 7, at: (s) => polar(RIM - 1, angle(KNOB + s.turn)) }],
  draw(g, s, { look, view, tall }) {
    const B = tall ? RACK_TALL : RACK, left = -(B.n * B.wide) / 2;
    if (s.cards > 0) PLACES.forEach((p, i) => { const u = smooth(phase(s.cards, i * 0.07, 0.5 + i * 0.07)); if (u > 0) g.with({ at: [0, (1 - u) * 900] }, () => card(g, look, i * 108, p)); });
    const low = (1 - smooth(s.bins)) * (tall ? 1000 : 860), high = (1 - smooth(s.dial)) * -1100, inside = ([x, y]) => x > view[0] - 12 && x < view[2] + 12 && y > view[1] - 12 && y < view[3] + 12;
    if (s.bins > 0) g.with({ at: [0, low] }, () => {
      bins(g, look, { at: [left, 240], n: B.n, wide: B.wide, high: B.high });
      range(9, (i) => g.type(String(i + 1), [left + (i + 0.5) * B.wide, 284], B.type, { fill: i ? look.ink : look.red, weight: 600 }));
      for (const c of COUNTRY) {
        const at = 0.72 * (c.order / COUNTRY.length), fall = phase(s.drop, at, at + 0.28), b = inBins(c, B), q = [b[0], b[1] - (1 - fall * fall) * 1100];
        if (fall > 0 && inside([q[0], q[1] + low])) dot(g, look, q, { color: pickColor(look, c.digit), shadow: 0 });
      }
      if (s.rod > 0) rod(g, look, [left - 14, even(B)], [-left + 14, even(B)], { r: 4, alpha: s.rod });
    });
    if (s.dial > 0) g.with({ at: [0, high] }, () => {
      dial(g, look);
      if (s.knob > 0) { const a = angle(KNOB + s.turn), k = polar(RIM - 1, a); g.with({ alpha: s.knob }, () => { g.line([polar(FACE - 2, a), k], { stroke: look.edge, thick: 11, cap: "butt" }).line([polar(FACE - 2, a), k], { stroke: look.brass, thick: 8, cap: "butt" }); dot(g, look, k, { r: 17, color: look.brass, shadow: 1 }); }); }
      // the town: a bead for each year, and a hand that turns with its size
      const here = phase(s.town, 0.5, 1), hand = angle(s.year * YEAR);
      if (here > 0) { for (const c of TOWN) { const u = clamp(s.year + 1 - c.y); if (u > 0) dot(g, look, c.at, { r: 10 * Math.min(1, u * 1.6) * here, color: pickColor(look, digitAt(c.t)), shadow: 1 }); } rod(g, look, polar(PLATE - 12, hand), polar(lerp(PLATE - 10, FACE - 72, here), hand), { r: 4.6 }); }
      // the countries: each bead rolls straight in from outside until it meets the middle or another bead
      let landed = 0;
      if (s.on > 0) for (const c of COUNTRY) {
        const at = 0.72 * (c.order / COUNTRY.length), v = phase(s.on, at, at + 0.28), u = 1 - (1 - v) ** 2, r = lerp(FACE + 520, FIRST_RING + c.ring * RING, u), q = polar(r, angle(c.t + s.turn)), d = digitAt(c.t + s.turn);
        if (v > 0.9 && d === 1) landed++;
        if (v > 0 && inside([q[0], q[1] + high])) dot(g, look, q, { color: pickColor(look, d), shadow: 1 });
      }
      const count = phase(s.count, 0.5, 0.75);
      plate(g, look, [
        { big: "1", ink: look.red, alpha: (1 - phase(s.town, 0, 0.3)) * (1 - phase(s.count, 0, 0.3)) },
        { big: comma(1000 * GROWTH ** Math.round(s.year)), small: "people", alpha: here },
        { big: String(landed), small: "start with 1", over: s.knob > 0.5 ? `× ${(10 ** s.turn).toFixed(1)}` : "", alpha: count },
      ]);
    });
  },
  notes: {
    answer: "To go from 1,000 to 2,000, a number has to double. To go from 9,000 to 10,000, it needs only a ninth more. So a town that grows by the same share each year has a size starting with 1 for longer than with any other digit. In many lists that run from small to huge, about 30 percent start with 1 and fewer than 5 percent with 9.",
    meet: [
      ["Dirty pages, 1881", "Astronomer Simon Newcomb noticed that in books of number tables, the first pages were the most worn. People were looking up numbers that start with 1 more than any others."],
      ["Frank Benford, 1938", "The physicist gathered 20,229 numbers, from river areas to street addresses, and found the same pattern. The law took his name."],
      ["Made-up accounts", "Invented numbers often share out their first digits too evenly. Auditors compare a company's books with this pattern to decide where to look harder."],
    ],
    number: ["30.1%", "How much of the dial starts with 1. For 9 it is 4.6 percent."],
    wrong: ["Every list of numbers does this.", "The numbers have to come in many sizes, from hundreds to millions, say. Adult heights don't. In centimeters nearly all of them start with 1, and in feet most start with 5."],
    about: { name: "Benford's law", wiki: "https://en.wikipedia.org/wiki/Benford%27s_law" }, see: ["statistics/p-value"],
  },
};
