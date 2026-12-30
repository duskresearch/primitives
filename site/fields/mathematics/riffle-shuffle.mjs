import { lerp, part, range, smooth } from "../../engine/math.mjs";
import { CARD, EXPERT, MID, MOST, N, S, TALL, WIDE, board, deck, hue, ribbon, runsIn, session, threads } from "./_riffle.mjs";

const SEED = 3, THIRD = runsIn(session(SEED), 3), RUNS = THIRD.at(-1) + 1, WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
// gap is the distance from one deck to the next, wide the same on a phone.
const FAR = 330, WIDER = 1560, WOVEN = { gap: 195, wide: 620 }, BOARD = { gap: 126, wide: 235 };
// The board fills the left of a wide screen or the top of a phone. COUNT and TALLER leave room on it for the number of riffles.
const LEFT = [0.022, 0.118, 0.614, 0.955], PHONE = [0.02, 0.095, 0.98, 0.815], COUNT = 84, TALLER = 116, ALL = [-60, -92, WIDE + COUNT + 306, 1444], UPRIGHT = [-46, -130, WIDE + TALLER + 304, 2620];
/** The arc a new deck lies in: how far the cards are from its center, how much of a circle it covers, which way it is turned, and where its middle is, measured from the top card. Wide on a desk, standing on a phone. */
const ARC = [{ R: 735, span: 2.5, turn: -0.32, mid: [698, 270] }, { R: 615, span: Math.PI, turn: -Math.PI / 2, mid: [330, -600] }];
/** Where the deck lies while it is riffled: in the middle of the ribbons it is going to make. */
const HOME = [250, 860];
/** A frame measured on the deck itself, where a card is 230 long and the middle of the deck is 0, 0. */
const near = (tall, x, y, w, h) => { const k = (tall ? 96 : TALL) / 230; return [MID + x * k, HOME[+tall] + y * k, w * k, h * k]; };
/** How many riffles are drawn. After the button is pressed the new deck is woven from the top. Only on the last screen: a press is remembered when the reader scrolls back, and the lines there are about the first deck. */
const shown = (s, env) => s.rows * (env.hands && env.since.again < Infinity ? smooth(env.since.again / 2.8) : 1);

export default {
  ask: "How many shuffles does it take to mix a deck of cards?",
  live: true, still: 0,
  opening: { act: 2, live: 0, rows: 1, comb: 0, lanes: 0, nums: 0, board: 0, meter: 0, gap: FAR, wide: WIDER },
  frame: near(false, -858, -370, 1716, 740), tall: near(true, -425, -760, 850, 1520),
  title: { set: { act: 1, live: 1 }, at: "tl", room: [0.205, 0.33, 1, 1], tallRoom: [0, 0.24, 1, 1], frame: near(false, -190, -150, 400, 222), tall: near(true, -84, -170, 168, 246) },
  beats: [
    { say: "A new deck is in order. Each card is colored by the place it starts in, from gold at the top of the deck to blue at the bottom.", at: "bl", set: { act: 0, nums: 1 } },
    { say: "A riffle cuts the deck in two and lets the parts fall together, a card or a few at a time. Nobody decides which side drops next.", at: "bl", set: { act: 1 }, frame: near(false, -172, -154, 344, 212), tall: near(true, -70, -172, 140, 236) },
    { say: "Open the woven deck and pull the two parts away from each other. Each is still one long run, in order. The red thread follows one card.", at: "bl", set: { comb: 1, nums: 1 }, frame: [-10, -44, WIDE + 20, 520], tall: [-10, -60, WIDE + 20, 1720] },
    { say: "The next riffle cuts through the runs and weaves again. One run becomes two, then at most four, then at most eight.", at: "bl", set: { rows: 3, ...WOVEN }, frame: [-10, -91, WIDE + 20, 709], tall: [-10, -163, WIDE + 20, 2000] },
    { say: `Only ${WORDS[RUNS]} runs are hiding in this mess.`, size: "l", at: "bl", set: { rows: 3, nums: 1, lanes: 1, ...WOVEN }, frame: [-10, 504, WIDE + 20, 590], tall: [-10, 1698, WIDE + 20, 2000] },
    { say: "A truly random deck hides about 26 runs. Four riffles make at most 16, which is still too few. By the seventh there are nearly as many.", at: "r", set: { rows: 7, board: 1, ...BOARD }, frame: [-60, -92, WIDE + COUNT + 118, 1444], tall: [-46, -130, WIDE + TALLER + 92, 2620], room: LEFT, tallRoom: PHONE },
    { say: "Now let an expert look at each deck and say if it was riffled or is truly random. A blind guess is right 50 times in 100. After five riffles the expert is right 96 times. After seven, 67.", at: "r", set: { rows: 7, board: 1, meter: 1, ...BOARD }, frame: [730, 429, 830, 750], tall: [772, 1030, 850, 1450] },
    { say: "Each part stays in order as it falls, so a riffle can at most double the runs. It takes about seven to break the old order up. Each one after that about halves what is left.", at: "r", set: { rows: MOST, board: 1, meter: 1, ...BOARD }, frame: ALL, tall: UPRIGHT, room: LEFT, tallRoom: PHONE },
  ],
  play: { say: "Drag the last deck up and down to change the number of riffles. Find the single riffle that knocks the most off the expert's score.", at: "r", room: LEFT, tallRoom: [0.02, 0.085, 0.98, 0.75] },
  handles: [{ key: "rows", label: "Number of riffles", value: (s) => { const n = Math.round(s.rows); return n ? `${n} ${n === 1 ? "riffle" : "riffles"}. The expert is right ${EXPERT[n]} times in 100.` : "No riffles. The deck is in order."; }, min: 0, max: MOST, step: 1, glide: true, from: 9, keeps: true, at: (s, env) => [MID, shown(s, env) * (env.tall ? s.wide : s.gap)], drag: (p, s, env) => p[1] / (env.tall ? s.wide : s.gap) }],
  buttons: [{ name: "again", label: "Shuffle a new deck", says: (s) => { const n = Math.round(s.rows); return n ? `A new deck goes through ${n} ${n === 1 ? "riffle" : "riffles"} and ends in another order. The expert's score is still ${EXPERT[n]}.` : "A new deck lies in order, waiting for its first riffle."; }, from: 9, lasts: 3 }],
  thumb: 0, strip: [1, 2, 3, 8],

  draw(g, s, env) {
    const { look, t, tall } = env, since = env.since.again, fresh = env.hands && since < Infinity, run = session(fresh ? 4 + (Math.round((t - since) * 8) % 97) : SEED), h = tall ? 96 : TALL, thick = tall ? 5 : 3, lane = h + (tall ? 176 : 9);
    // one thing at a time: a deck closes up before the next riffle leaves it, and the board is in place before the new decks land
    const comb = smooth(part(s.comb, 0.7, 1)) * (tall ? 210 : 96), lanes = smooth(part(s.lanes, 0.6, 1)), coming = s.board > 0 && s.board < 1;
    let rows = shown(s, env), gap = tall ? s.wide : s.gap;
    if (s.comb > 0 && s.rows > 1) rows = 1 + 2 * smooth(part(s.comb, 0.7, 0));
    if (coming) { const from = WOVEN[tall ? "wide" : "gap"], to = BOARD[tall ? "wide" : "gap"]; rows = 3 + 4 * smooth(part(s.board, 0.42, 1)); gap = lerp(from, to, smooth(part(s.board, 0.05, 0.5))); }
    const apart = (id) => (run.riffles[0].side[id] ? 0 : comb), pull = (m, id) => (m === 1 && comb ? apart(id) : m === 3 && lanes ? THIRD[id] * lanes * lane : 0), row = (m) => range(N, (id) => ({ id, x: run.where[m][id] * S, y: m * gap + pull(m, id) }));

    if (s.act < 2) { // the one deck on the table, from new to woven
      const b = s.act - 1; if (b > 0.4) ribbon(g, look, row(0), { h, numbers: s.nums });
      deck(g, look, run, { at: [MID, lerp(HOME[+tall], gap, smooth(part(b, 0.4, 0.9)))], h, act: s.act, live: s.live, t, arc: ARC[+tall], numbers: s.nums, pull: apart, under: (to) => threads(g, look, run, 0, gap, smooth(part(b, 0.42, 0.66)), { h, thick, to }) }); // the threads come down from the new deck and take hold before the woven one opens
      return;
    }
    if (s.board > 0) board(g, look, { gap, h, rows, tall, count: tall ? TALLER : COUNT, into: smooth(part(s.board, 0.2, 0.75)), side: s.meter });
    if (lanes > 0.01) for (let k = 0; k < RUNS; k++) { // a line through each run that was hiding in the third deck
      const ids = range(N, (id) => id).filter((id) => THIRD[id] === k), y = 3 * gap + k * lanes * lane, at = (id) => run.where[3][id] * S + CARD / 2; g.line([[at(ids[0]), y], [at(ids.at(-1)), y]], { stroke: hue(look, ids[ids.length >> 1] / (N - 1)), thick: thick * 1.4 });
    }
    const R = Math.min(MOST, Math.floor(rows + 1e-6)), u = Math.max(0, rows - R), off = smooth(part(s.lanes, 0.4, 0.8)) * (tall ? 520 : 200), old = (m) => m < 3 && off > 0, lift = (yes, fn) => (yes ? g.with({ at: [0, -off] }, fn) : fn()); // the older decks slide up off the page and draw their threads out of the third one
    for (let m = 0; m < R; m++) lift(old(m), () => threads(g, look, run, m, gap, 1, { h, thick, to: (id) => [run.where[m + 1][id] * S + CARD - S / 2, (m + 1) * gap - h / 2 + (m === 2 ? 0 : pull(m + 1, id))] }));
    if (u > 0.001) threads(g, look, run, R, gap, u, { h, thick });
    for (let m = 0; m <= R; m++) lift(old(m), () => ribbon(g, look, row(m), { h, numbers: s.nums }));
    if (u > 0.001) ribbon(g, look, range(N, (id) => ({ id, x: lerp(run.where[R][id], run.where[R + 1][id], smooth(u)) * S, y: (R + u) * gap })), { h, numbers: s.nums });
  },
  notes: {
    answer: "About seven riffles. Each one weaves two parts of the deck together, but inside each part the cards keep their order. It takes several riffles to chop those runs into pieces. After seven, an expert who knew the starting order could tell the deck from a random one 67 times in 100. A blind guess gets 50.",
    meet: [["New decks", "A new deck comes out of its box in order, so three or four riffles are not enough. An expert can still tell almost every time."], ["Card tricks", "Shuffle a deck three times and move one card. It is out of step with every run, so a magician who knew the starting order can often find it."], ["Perfect shuffles", "Cut a deck exactly in half and weave it one card at a time, eight times over. If the top card always stays on top, every card is back where it began."], ["Blackjack", "Suits do not matter here, so there is less order to destroy. Five or six riffles do the work of seven."]],
    number: ["8 × 10⁶⁷", "About how many orders a deck of 52 cards can be in. The full number has 68 digits. After a good shuffle, the deck in your hand is almost certainly in an order no one has ever held."],
    wrong: ["If a deck looks mixed, it is mixed.", "Three riffles look like a mess, yet the deck holds at most eight runs, all still in order. A truly random deck has about 26. People are poor judges of what is random."],
    see: ["mathematics/independence", "mathematics/galton-board"],
    about: { name: "Shuffling", wiki: "https://en.wikipedia.org/wiki/Shuffling" },
  },
};
