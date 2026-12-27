// Cards piled up in front of cabinets. The thickness of a card is how long its question takes, so the height of a pile is how long the wait is.
// way: 0 one cabinet, 1 dealt in turn, 2 to the lowest pile, 3 the same with one cabinet silent. n is how many cabinets, t how far into the rush.
// Between one way of dealing and the next the rush runs backward until every card is in line again, and then the same cards are dealt the other way.
import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ADDRESS, VIEW, cabinet, cable, floor, heading, link, port, stop, swing } from "./parts.mjs";
import { EVERY, LATE, MINE, RUSH, SILENT, WORK, deal, wait, worst } from "./_load-balancer.mjs";
import { slab } from "./_hash.mjs";

const GATE = 200, UP = 10, BACK = 150, DOOR = [0, -400, 0], FLY = 0.42, START = 1.3, flat = space({ look: { ink: "#000", edge: "#000" } }, VIEW), P = (x, y, z = 0) => flat.p([x, y, z]);
const DX = (tall) => (tall ? 152 : 200), X = (c, n, dx) => (c - (n - 1) / 2) * dx; // the cabinets stand closer together on a phone
const away = (row) => 1700 * (1 - smooth(part(row, 0.04, 0.46))), EMPTY = -0.45, LASTS = 2.8; // the moment before the first card sets off, and how long a button takes to deal them all
const longest = (way, n, t = LATE) => range(RUSH).reduce((a, i) => (i * EVERY <= t || t >= LATE ? Math.max(a, wait(way, n, i)) : a), 0) / 10, told = (s) => longest(Math.round(s.way), Math.round(s.n)).toFixed(1);

export default {
  ask: "How can one web address answer a million people at once?",
  opening: { way: 0, n: 5, t: LATE, row: 0, tag: 1, all: 0 },
  frame: [-420, -1060, 840, 1240], tall: [-270, -1040, 540, 1220],
  title: { set: { tag: 0, t: 9.55 }, at: "tl", frame: [-560, -1062, 760, 475], tall: [-250, -1030, 460, 780], room: [0, 0, 1, 1], tallRoom: [0, 0.27, 1, 1] },
  beats: [
    { say: "A website answers from a cabinet like this, one card at a time, from the bottom of the pile. Each card is somebody's question, and a thick one takes longer.", at: "l", set: { t: 1.3 }, frame: [-230, -260, 480, 380], tall: [-142, -290, 316, 420] },
    { say: "Now forty people ask within a second. The height of the pile is the wait. The coral card is yours, and it has 14 seconds of work underneath it.", at: "r", frame: [-300, -1090, 600, 1180], room: [0.08, 0.01, 0.66, 0.99], tall: [-270, -1080, 540, 1260] },
    { say: "So the website sets up more cabinets behind one door, and the address over it stays the same. The door deals the cards out in turn, like playing cards.", at: "l", set: { way: 1, row: 1 }, frame: [-923, -458, 1470, 919], tall: [-342, -430, 748, 940], room: [0, 0, 1, 1] },
    { say: "Every cabinet got eight cards, but some got thick ones. Your card landed on the tallest pile, while the cabinet two places to its left is almost done.", at: "tr", set: { way: 1, row: 1 }, frame: [-290, -548, 900, 562], tall: [-225, -400, 480, 560], room: [0, 0, 1, 1] },
    { say: "A better door looks first, and picks the lowest pile.", size: "l", at: "l", set: { way: 2, row: 1 }, frame: [-600, -130, 760, 475], tall: [-372, -330, 505, 660], room: [0, 0, 1, 1] },
    { say: "The same forty cards come out nearly level. Your wait drops from 4.5 seconds to 1.9.", at: "tr", set: { way: 2, row: 1 }, frame: [-350, -548, 900, 562], tall: [-225, -345, 480, 560], room: [0, 0, 1, 1] },
    { say: "Every few seconds the door also asks each cabinet whether it is still there. When one stays silent, the door deals its waiting cards again. A card that was being answered may have to be sent once more.", at: "l", set: { way: 3, row: 1 }, frame: [-480, -330, 760, 560], tall: [-315, -370, 590, 780] },
    { say: "The address leads to the door, and the door shares out the work, so no cabinet stands idle while another has a tower to get through. When the crowd grows, the website adds more cabinets.", at: "l", set: { way: 2, row: 1 }, frame: [-980, -400, 1640, 1025], room: [0, 0, 1, 1], tall: [-345, -390, 690, 940] },
  ],
  play: { say: "Pull the last cabinet along to add another, and try both ways of dealing. Get the longest wait under 1.5 seconds.", at: "l", buttons: "left", set: { way: 1, row: 1, all: 1, tag: 0, t: LATE }, frame: [-990, -520, 1636, 1022], tall: [-415, -500, 880, 1000], room: [0.05, 0, 1, 1] },
  buttons: [{ name: "turn", label: "Deal in turn", from: 9, lasts: LASTS, set: { way: 1 }, says: (s) => `The cards are dealt in turn, and the longest wait is ${longest(1, Math.round(s.n)).toFixed(1)} seconds` }, { name: "low", label: "Lowest pile", from: 9, lasts: LASTS, set: { way: 2 }, says: (s) => `Each card goes to the lowest pile, and the longest wait is ${longest(2, Math.round(s.n)).toFixed(1)} seconds` }],
  handles: [{ key: "n", min: 3, max: 6, step: 1, label: "How many cabinets", from: 9, keeps: true, value: (s) => `${Math.round(s.n)} cabinets, and the longest wait is ${told(s)} seconds`, at: (s, env) => P(X(s.n - 1, s.n, DX(env.tall)), BACK, 262) }],
  thumb: 7, strip: [2, 3, 4, 6],
  draw(g, s, env) {
    g.flood(env.look.ground);
    const { look } = env, dx = DX(env.tall), w = space(g, VIEW), lo = [Math.floor(s.way + 1e-6), Math.floor(s.n + 1e-6)], ways = s.way - lo[0] > 1e-4, u = ways ? s.way - lo[0] : Math.max(0, s.n - lo[1]), a = [lo[0], ways ? Math.round(s.n) : lo[1]], b = ways ? [lo[0] + 1, a[1]] : [a[0], a[1] + (u > 1e-4 ? 1 : 0)], n = lerp(a[1], b[1], u);
    const again = ways && lo[0] < 2, then = u < 0.5 ? a : b, A = deal(...(again ? then : a)), B = deal(...(again ? then : b)), silent = clamp(s.way - 2);
    // a button takes the cards back at once and then deals them again, one by one, in its own time
    const pressed = Math.min(env.since?.turn ?? Infinity, env.since?.low ?? Infinity), on = pressed < LASTS && (again || u < 1e-4), dealt = pressed < 0.35 ? (again && u >= 0.5 ? EMPTY : lerp(s.t, EMPTY, smooth(pressed / 0.35))) : lerp(EMPTY, s.t, part(pressed, 0.35, LASTS)), rewound = again ? lerp(EMPTY, s.t, smooth(part(Math.abs(u - 0.5), 0.02, 0.5))) : s.t, t = !on ? rewound : again && u < 0.5 ? Math.min(rewound, dealt) : dealt;
    // where a card lies: on its pile in one way of dealing, on its pile in the other, or on its way from one to the other. It lies there from the moment it lands
    const rest = (i) => {
      const now = Math.max(t, i * EVERY), [p, q] = [[A[i], a[1]], [B[i], b[1]]].map(([o, m]) => ({ x: X(o.c, m, dx), z: Math.max(0, o.start - now), h: clamp(o.end - now, 0, WORK[i]) })), f = smooth((a[0] ? u : part(u, 0.3, 1)) * 1.5 - 0.5 * hash(i, 5));
      return { i, x: lerp(p.x, q.x, f), y: 0, z: 9 + lerp(p.z, q.z, f) * UP + (p.x === q.x ? 0 : 160 * Math.sin(Math.PI * f)), h: lerp(p.h, q.h, f) * UP };
    };
    // ---- the cabinets. Only the middle one is there at first. The others come in from both sides, one after another
    const count = Math.max(a[1], b[1]), mid = (a[1] - 1) >> 1, spots = range(count, (c) => ({ c, x: X(c, n, dx) + Math.sign(c - mid) * 1500 * (1 - smooth(part(s.row, 0.04 * Math.abs(c - mid), 0.42 + 0.04 * Math.abs(c - mid)))), there: s.row > 0.01 || c === mid }));
    for (const { c, x, there } of spots) {
      if (!there) continue; const off = c === SILENT ? silent : 0, k = c >= a[1] ? u : 1; if (k < 0.02) continue;
      cabinet(w, look, { at: [x, BACK, (k - 1) * 250], color: off > 0.02 ? mix(look.navy, look.edge, 0.55 * off) : look.navy, on: range(6, (i) => (off > (i + 1) / 8 ? 0 : i % 3 !== 1 ? 1 : 0)) });
      w.extrude({ at: [x, 0, 0], shape: slab(124, 148, 14, 4), h: 9, smooth: true, color: look.brass, gloss: 0.3, layer: 0, depth: w.depth([x, 0, 0]) + 60 }); w.shadow([x + 14, -14, 0], 120, 130, 0.42);
    }
    // ---- the cards: on the piles, in the air, and in line on the way to the door. The first picture has none in the air, so the next one sets off when the reader goes on
    const far = away(s.row), drawn = range(WORK.length, (i) => {
      const late = i * EVERY - t, to = rest(i); if (late <= 0) return to; const f = 1 - late / (i * EVERY > START ? Math.min(FLY, i * EVERY - START) : FLY), y0 = DOOR[1] - GATE, queue = Math.max(0, late - FLY);
      if (f <= 0) { const y = y0 - queue * 560; return y < -1500 || s.row < 0.02 ? null : { i, x: DOOR[0], y: y - far, z: lerp(46, 12, smooth(queue / EVERY)), h: WORK[i] * UP }; }
      return { i, x: lerp(DOOR[0], to.x, f), y: lerp(y0, 0, f) - far * (1 - f) ** 3, z: lerp(46, to.z, f) + 4 * f * (1 - f) * (90 + to.z * 0.4), h: WORK[i] * UP };
    }).filter(Boolean);
    for (const c of drawn) card(w, look, c);
    // ---- the door
    if (s.row > 0.05) door(w, look, { deals: [[A, a[1]], [B, b[1]]], u, n, count, t, dx, row: s.row, silent });
    if (s.all > 0.01) board(w, look, again || on ? longest(...then, t) : lerp(wait(...a, worst(...a)), wait(...b, worst(...b)), u) / 10, smooth(s.all), env.tall);
    const mine = drawn.find((c) => c.i === MINE); if (mine && s.tag > 0.51) tag(w, look, mine, (again ? wait(...then) : lerp(wait(...a), wait(...b), u)) / 10, part(s.tag, 0.5, 1), env.tall && then[0] === 1);
    w.done();
  },
  notes: {
    answer: "Behind the address there are many computers doing the same job. The first one a question meets, the load balancer, only decides who should answer. If it sends each question to whoever has the least work waiting, no computer stands idle while another has a long line, and that usually evens out the wait.",
    meet: [
      ["Airports", "One long line that feeds every check-in desk does the same job. The next person always goes to the first desk that is free."],
      ["Supermarkets", "Separate lines are cards dealt in turn. One full cart in front of you and the other line moves faster."],
      ["Ticket sales", "When a big concert goes on sale, the site switches on more cabinets that morning and switches them off again at night. The address never changes."],
      ["Call centers", "Your call usually goes to whoever has been free the longest, and the number you dialed belongs to nobody in particular."],
    ],
    number: ["3 seconds", "is all that five cabinets need for the forty cards when each card goes to the lowest pile. One cabinet alone needs 15."],
    wrong: ["Twice as many cabinets make every answer twice as fast.", "They cut the time a card waits, but not the time it takes to answer. A question that needs one second still needs one second. If nobody is waiting, more cabinets change nothing."],
    about: { name: "Load balancing (computing)", wiki: "https://en.wikipedia.org/wiki/Load_balancing_(computing)" }, see: ["computing/queue", "internet/cache", "internet/congestion-control", "statistics/mean-and-median"],
  },
};

/** One card lying flat. Its thickness is the work left in it. */
function card(w, look, { i, x, y, z, h }) {
  if (h < 0.4) return; const mine = i === MINE, long = WORK[i] > 5, c = mine ? look.coral : long ? [shade(look.sky, -0.22), shade(look.paper, -0.06), mix(look.sky, look.navy, 0.45), shade(look.sky, 0.06), mix(look.sky, look.paper, 0.55)][Math.floor(hash(i, 21) * 5)] : [look.paper, look.sky, shade(look.paper, -0.14)][Math.floor(hash(i, 3) * 3)], dx = 14 * (hash(i, 11) - 0.5), dy = 12 * (hash(i, 12) - 0.5), r = 5 * (hash(i, 13) - 0.5);
  w.extrude({ at: [x + dx, y + dy, z], turn: [["z", r]], shape: slab(100, 124, 9, 3), h, smooth: true, color: c, width: 0.9, depth: w.depth([x, y, z + h / 2]) });
  w.decal([x + dx, y + dy, z + h + 0.2], [Math.cos((r * Math.PI) / 180), Math.sin((r * Math.PI) / 180), 0], [Math.sin((r * Math.PI) / 180), -Math.cos((r * Math.PI) / 180), 0], (g) => { g.rect(-36, -46, 24, 24, { r: 3, fill: shade(c, mine ? 0.4 : -0.24) }); g.line([[[-36, 4], [36, 4]], [[-36, 20], [36, 20]], [[-36, 36], [8, 36]]], { stroke: shade(c, mine ? 0.45 : -0.3), thick: 4, cap: "round" }); }, { nudge: w.depth([x, y, z + h / 2]) - w.depth([x + dx, y + dy, z + h + 0.2]) - 0.3 });
}
/** The door: a big stop under a sign with the address on it. It comes in along the floor with its line of cards behind it. Then a cable runs out to every cabinet. The pointer turns to whoever gets the next card before that card sets off. */
function door(w, look, { deals, u, n, count, t, dx, row, silent }) {
  const q = (t + FLY) / EVERY, gone = Math.floor(q), aim = ([D, m]) => { const [p, o] = [gone, gone + 1].map((i) => heading(DOOR, [X(D[clamp(i, 0, D.length - 1)].c, m, dx), -74, 0])); return swing(p, o, smooth(part(q - gone, 0.4, 0.8))); };
  const points = range(count, (c) => cable(DOOR, [X(c, n, dx), -82, 0], 0)), Y = DOOR[1] - away(row), inn = cable([0, Y - 1300, 0], [0, Y, 0], 0), run = smooth(part(row, 0.4, 0.62));
  link(w, look, { points: inn, trim: [0, 118], r: 9, color: look.sky });
  points.forEach((p, c) => { const k = run * clamp(n - c); if (k > 0.02) link(w, look, { points: p, trim: [118, (1 - k) * (Math.hypot(X(c, n, dx), DOOR[1] + 82) - 118)], r: 6, color: c === SILENT ? mix(look.sky, shade(look.navy, -0.2), silent) : look.sky }); });
  stop(w, look, { at: [0, Y, 0], k: 1.6, ports: [port(inn, true), ...points.filter((p, c) => n - c > 0.5).map((p) => port(p))], point: swing(aim(deals[0]), aim(deals[1]), smooth(u)) });
  for (const x of [-122, 122]) w.cylinder({ at: [x, Y, 0], r: 7, h: 190, color: look.brass, n: 24, gloss: 0.4 });
  w.box({ at: [0, Y, 190], size: [276, 14, 58], color: look.navy, layer: 2 }); w.decal([0, Y - 7.5, 219], [1, 0, 0], [0, 0, -1], (g) => { g.poly(slab(262, 45, 5), { fill: look.paper, stroke: look.edge, width: 1 }).type(ADDRESS, [0, 11], 33, { fill: look.edge, base: "alphabetic" }); }, { layer: 3 });
}
/** The board on the last screen: it stands on the floor in front of the row and shows the longest wait on two flaps, like the ones in a station. It slides in from the right. */
function board(w, look, secs, here, tall) {
  const K = tall ? 1.42 : 1.12, [X0, Y0] = tall ? [446, -532] : [408, -498], x = X0 + 1900 * (1 - here), W = 300 * K, H = 152 * K, [one, two] = secs.toFixed(1).split("."), ink = look.edge;
  w.shadow([x + 26, Y0 - 26, 0], W * 0.62, 90 * K, 0.55);
  for (const side of [-1, 1]) w.box({ at: [x + side * W * 0.36, Y0, 0], size: [16 * K, 74 * K, 10 * K], color: look.brass, layer: 1.5 });
  w.box({ at: [x, Y0, 10 * K], size: [W, 20 * K, H], color: look.brass, gloss: 0.3, layer: 2 });
  w.decal([x, Y0 - 10 * K - 0.5, 10 * K + H / 2], [1, 0, 0], [0, 0, -1], (g) => g.with({ scale: K }, () => {
    g.poly(slab(284, 136, 9), { fill: look.navy, stroke: ink, width: 1.1 }).type("Longest wait", [-123, -34], 32, { fill: look.paper, base: "alphabetic", anchor: "left" });
    for (const [n, cx] of [[one, -95], [two, -27]]) { // each flap is split across the middle, and its lower half leans out a little
      const f = (a, b) => [[cx - 27, a], [cx + 27, a], [cx + 27, b], [cx - 27, b]]; g.rect(cx - 30, -17, 60, 74, { r: 5, fill: ink }).poly(f(-13, 19), { fill: shade(look.paper, -0.07) }).poly(f(21, 53), { fill: look.paper });
      g.type(n, [cx, 43], 66, { fill: ink, base: "alphabetic", weight: 500 }).line([[cx - 27, 20], [cx + 27, 20]], { stroke: shade(look.paper, -0.45), thick: 1.3 }); for (const e of [-1, 1]) g.rect(cx + e * 28.5 - 2, 14, 4, 12, { r: 1, fill: look.brass });
    }
    g.circle([-61, 41], 5, { fill: look.brass, stroke: ink, width: 0.8 }).type("seconds", [18, 43], 33, { fill: look.paper, base: "alphabetic", anchor: "left", italic: true });
  }), { layer: 3 });
}
/** A paper tag on a string, tied to your card, with its wait on it. On a phone it hangs to the left when your card is near the right edge. */
function tag(w, look, { x, y, z, h }, secs, alpha, left) {
  const m = left ? -1 : 1;
  w.paint([x, y, z], () => { const g = w.g, a = left ? w.p([x - 44, y + 14, z + h / 2]) : w.p([x + 50, y - 20, z + h / 2]), e = left ? [a[0] - 30, a[1] - 66] : [a[0] + 50, a[1] - 62], line = range(13, (i) => { const t = i / 12; return [lerp(a[0], e[0], t), lerp(a[1], e[1], t) + (left ? 26 : 60) * t * (1 - t)]; }), text = `${secs > 9.95 ? secs.toFixed(0) : secs.toFixed(1)} seconds`, R = 38 + g.measure(text, 31); g.with({ alpha }, () => { // as long as its words
    const body = [[-19, -11], [-4, -26], [R - 4, -26], [R, -22], [R, 22], [R - 4, 26], [-4, 26], [-19, 11]].map(([u, v]) => [e[0] + m * u, e[1] + v]); g.poly(body.map(([u, v]) => [u + 5, v + 7]), { fill: look.shadow, alpha: 0.4 }).poly(body, { fill: look.paper, stroke: look.edge, width: 1.1 });
    g.circle(e, 7.5, { fill: look.brass, stroke: look.edge, width: 0.9 }).circle(e, 3.6, { fill: look.edge }).line(line, { stroke: look.edge, thick: 5 }).line(line, { stroke: look.coral, thick: 2.6 }).type(text, [left ? e[0] - R + 16 : e[0] + 20, e[1] + 10], 31, { fill: look.edge, base: "alphabetic", anchor: "left" }).circle(a, 5, { fill: look.coral, stroke: look.edge, width: 1 });
  }); }, { layer: 6 });
}
