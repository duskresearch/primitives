import { clamp, hash, lerp, part, phase, polar, rad, range } from "../../engine/math.mjs";
import { add3, space, turned } from "../../engine/solid.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { rail, tile } from "./parts.mjs";

// A name is turned into a number (A is 1 up to Z is 26, all added together), and the last digit of that number is the shelf.
// The beads do the sum: they fill rows of ten, and column c of the rows stands right above shelf c, so the last bead points at the shelf.
const NAMES = ["GRACE", "ADA", "ALAN", "LINUS", "KEN", "TIM", "MARIE"], value = (ch) => ch.charCodeAt(0) - 64, sum = (name) => [...name].reduce((a, ch) => a + value(ch), 0), SUM = NAMES.map(sum), col = (n) => (n + 9) % 10;
const CX = 110, BEAD = 21, STEPUP = 22, SMALL = 10.5, X = (c) => (c - 4.5) * CX; // shelves and beads share the same columns
const RACK = { deep: 124, back: 226, front: 84 }, CARD = [34, 84, 206], FORE = -13, FAR = 1700, Z0 = 300, POST = 5 * CX + 48, ROW = (env) => (env.tall ? 62 : 47), ZT = (env) => Z0 + 34 + 7.5 * ROW(env); // the lower beam of the abacus is at Z0, and ZT is its top wire
// The crowd in the last beat: a first name and an initial, never the same card twice. On the front rack every card stands on the shelf its own letters add up to.
const FIRST = "ABE BEA CAL DAN IDA GIA HAL BEN LEA MIA NED EVA JACK HEDY JEAN JOAN EDITH RADIA ANITA GUIDO CLAUDE JOHN DONALD TONY BLAISE KAREN LYNN BRIAN MARY PETER ROBIN VINT OLGA PRIYA OMAR LEILA CHEN KOFI NINA IVAN ROSA SARA TARIQ UMA".split(" ");
const load = (r, shelf) => { const u = hash(shelf + 131 * r + 7, 5); return u < 0.37 ? 0 : u < 0.74 ? 1 : u < 0.92 ? 2 : 3; }; // how often a shelf is empty or shared when there is one card for each shelf on average
const CROWD = (() => {
  const pool = range(100, () => []); FIRST.forEach((a) => range(26, (k) => pool[(sum(a) + k + 1) % 100].push(a + " " + String.fromCharCode(65 + k))));
  const take = (list, seed) => (list.length ? list.splice(Math.floor(hash(seed, 8) * list.length), 1)[0] : null), one = range(100, (k) => (SUM.includes(k) ? [] : range(load(0, k), (i) => take(pool[k], k * 3 + i)).filter(Boolean))), rest = pool.flat();
  return [one, ...[1, 2, 3, 4].map((r) => range(100, (k) => range(load(r, k), (i) => take(rest, r * 400 + k * 3 + i))))];
})();
const rods = (env, n = 5) => (env.tall ? [0, 900] : [-POST + 90 - n * (n > 3 ? 131 : 115), 40]); // where the letters on their rods stand: beside the abacus, or above it on a phone
const spell = (vals) => vals.map((v) => String.fromCharCode(64 + clamp(Math.round(v), 1, 26))).join("");
const bead = (j, env) => [X(j % 10), 0, ZT(env) - Math.floor(j / 10) * ROW(env)];
const own = (s) => (s.own > 0 ? [s.l1, s.l2, s.l3] : [...NAMES[0]].map(value));
const big = (s, env) => (env.tall && s.own > 0 ? 1.75 : 1), rodX = (i, n, k = 1) => (i - (n - 1) / 2) * 116 * k; // on a phone the three letters you can slide are larger
const foot = (k) => 70 + (k - 1) * 40, grip = (s, env, i) => { const [x, z] = rods(env, 3), k = big(s, env); return [x + rodX(i, 3, k), -10, z + foot(k) + s["l" + (i + 1)] * STEPUP - 16 * k]; };
const BLANK = { look: { ink: "#000", edge: "#000" } };

// A beat: its words and their place, the view (yaw and pitch), the blocks of space [x0, x1, z0, z1, y0, y1] to keep in the picture on a desktop and on a phone, and the state.
const see = (yaw, pitch, list) => { const w = space(BLANK, { yaw, pitch }), q = list.flatMap(([x0, x1, z0, z1, y0 = -92, y1 = 80]) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [w.p([x, y, z0]), w.p([x, y, z1])]))), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys); return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; };
const beat = (say, at, [yaw, pitch], wide, tall, set, rest) => ({ say, at, set: { yaw, pitch, ...set }, frame: see(yaw, pitch, wide), tall: see(yaw, pitch, tall), ...rest });
const ALL = [[-616, 616, -26, 752]], TOP = [0.02, 0.17, 0.98, 0.97], LOW = [0.03, 0.105, 0.97, 0.84], POURED = { hang: 1, pour: 1 }, PINE = { flood: "pine" };

export default {
  ask: "How can a computer find one name among a million without looking through them?",
  thumb: 0, strip: [2, 3, 6, 8],
  opening: { yaw: 0, pitch: 18, hang: 0, pour: 0, put: 0, look: 0, many: 0, lift: 0, own: 0, clear: 1, l1: 19, l2: 1, l3: 13 },
  title: beat(undefined, "bl", [-28, 20], ALL, [[-616, 160, -26, 865]], { ...POURED, put: 7, look: 1, clear: 0 }, { room: [0.425, 0.13, 0.985, 0.95], tallRoom: [0.03, 0.095, 1, 0.64] }),
  beats: [
    beat("Grace's card needs one of these ten shelves. Put it on any of them, and later somebody has to search the rack for it.", "tr", [-26, 30], [[-576, 576, -26, 226], [-160, -120, 250, 470]], [[-400, 210, -26, 470]], {}, { room: [0.02, 0.13, 0.98, 0.965], tallRoom: TOP }),
    beat("Let the name decide. A is worth 1, B is worth 2, and so on up to 26 for Z. Each letter gets that many beads.", "l", [-16, 14], [[-1492, -846, -26, 600]], [[-330, 330, 900, 1500]], { hang: 1 }, { ...PINE, room: [0.37, 0.135, 0.985, 0.95] }),
    beat("Now pour the beads into rows of ten. GRACE makes 34, which is three full rows and four more.", "tr", [-20, 18], [[-616, 616, 226, 752]], [[-616, 616, 100, 1500]], POURED, { ...PINE, room: [0.02, 0.215, 0.985, 1], tallRoom: TOP }),
    beat("The last bead hangs above shelf 4, and that is where the card goes.", "l", [-20, 18], [[-616, 330, -26, 752]], [[-616, 120, -26, 865]], { ...POURED, put: 1 }, { ...PINE, room: [0.36, 0.125, 1, 0.97] }),
    beat("Every name gets its shelf this way. It is called hashing, and the rack is a hash table.", "r", [-28, 26], ALL, [[-616, 330, -26, 865]], { ...POURED, put: 6 }, { ...PINE, room: [0.015, 0.13, 0.64, 0.965] }),
    beat("Count her letters again, and they lead straight to Grace.", "l", [-20, 22], [[-430, 380, -26, 640]], [[-616, 60, -26, 865]], { ...POURED, put: 6, look: 1 }, { ...PINE, size: "l", room: [0.41, 0.05, 1.05, 0.965] }),
    beat("Marie comes to 46, and shelf 6 already holds Ada. They share it. To find Marie you check two cards, still not the whole rack.", "tr", [-28, 28], [[-190, 330, -26, 226]], [[-140, 260, -26, 226]], { ...POURED, put: 7, lift: 1 }, { room: [0.02, 0.26, 0.98, 1.03], tallRoom: TOP }),
    beat("More names get more shelves, about one for each card. The name still says where to look, so a million names usually take no longer than ten.", "tr", [-30, 30], [[-900, 900, -26, 226]], [[-420, 90, -26, 226]], { ...POURED, put: 7, look: 1, many: 1, lift: 1 }, { room: [0, 0.19, 1, 0.82], tallRoom: [0, 0.31, 1, 0.68] }),
  ].map((b) => ({ tallRoom: LOW, ...b })),
  play: beat("Slide the letters to spell another name. Find one that has to share a shelf with Ada and Marie.", "tr", [-18, 18], [[-1040, 616, -26, 752]], [[-616, 616, -26, 1760]], { look: 0, many: 0, lift: 0, own: 1 }, { room: [0.03, 0.245, 0.985, 0.985], tallRoom: [0.02, 0.185, 0.98, 0.985] }),
  handles: range(3, (i) => ({ key: "l" + (i + 1), min: 1, max: 26, step: 1, from: 9, label: ["First", "Second", "Third"][i] + " letter, from A to Z", value: (s) => { const v = own(s).map(Math.round), t = v.reduce((a, b) => a + b, 0); return `${spell(v)} makes ${t}, so it goes on shelf ${t % 10}`; }, at: (s, env) => space(BLANK, { yaw: s.yaw, pitch: s.pitch }).p(grip(s, env, i)) })),
  draw(g, s, env) {
    if (s.clear < 1) s = { ...s, ...POURED, put: 7, look: 1 }; // from the cover to the first step, the full rack is emptied and only Grace stays
    const { look } = env, view = { yaw: s.yaw, pitch: s.pitch }, k = Math.floor(s.put + 1e-6), f = s.put - k, vals = own(s), ours = s.own > 0;
    // the number of beads at this moment: Grace first, then each name in turn, and Grace again when we look for her
    const n = ours ? vals.reduce((a, b) => a + b, 0) : lerp(k < 1 ? SUM[0] : lerp(SUM[k - 1], SUM[Math.min(k, 6)], phase(f, 0, 0.35)), SUM[0], phase(s.look, 0, 0.7));
    // the abacus comes down from above the page, or from its side on a phone when the letters are up there
    const off = s.clear < 1 ? phase(s.clear, 0, 0.6) : s.own > 0 ? 1 - phase(s.own, 0.3, 0.74) : Math.max(1 - phase(s.pour, 0, 0.24), phase(s.lift, 0.4, 0.95)), side = env.tall && s.pour < 1, up = side ? [1700 * off, 0, 0] : [0, 0, 1500 * off], here = off < 1;
    const away = ours ? 1 - phase(s.own, 0.36, 0.84) : Math.max(1 - phase(s.hang, 0, 0.4), phase(s.put, 0, 0.4)), floor = space(g, view); // how far the letters are from their place
    // with more names the rack gets longer. Two full lengths of shelf slide in from the sides and join it. Before the last screen they drop off the page
    const leave = ours ? 1900 * (1 - phase(s.many, 0.42, 0.64)) : 0, gap = ours ? 0 : 1700 * (1 - phase(s.many, 0.04, 0.42)), parts = s.many > 0.01 ? [[-31, -1, -gap], [0, 9, 0], [10, 68, gap]] : [[0, 9, 0]], shelves = parts.map(([a, b, dx], i) => ({ a, b, dx, r: 0, at: floor.p([dx, a ? -leave : 0, 0]), left: i ? clamp((gap + leave) / 200) : 1, right: i < parts.length - 1 ? clamp((gap + leave) / 200) : 1 }));
    if (parts.length < 2) shelves[0].left = shelves[0].right = 1;
    soft(floor, look, shelves.map(({ a, b, dx, left, right }) => [X(a) - 55 - 26 * left + dx, X(b) + 55 + 26 * right + dx, ...[-79, 79].map((y) => y - (a ? leave : 0))]));
    if (!env.tall && away < 1) { const x = rods(env, vals.length)[0] - (ours ? 0 : 1000 * away), h = vals.length * 58 + 15; soft(floor, look, [[x - h, x + h, -48, 48]], ours ? 1 - away : 1); } floor.done();
    if (here) abacus(g, look, view, env, up, false);
    beads(g, look, view, s, env, n, up, vals, false);
    const named = names(s, env, n, vals), high = (q) => s.many > 0 && q.at[2] >= 90; // a card that travels over the rack is painted after it
    for (const part of shelves) rack(g, look, view, s, env, part, named.filter((q) => !high(q) && (parts.length < 2 || (q.at[0] > X(part.a) - 55 && q.at[0] < X(part.b) + 55))));
    if (here) abacus(g, look, view, env, up, true);
    const over = space(g, view); for (const q of named) if (high(q)) card(over, look, q.at, q.name, q.hot, q.shade ? { color: paper(look, q.shade[0], 0, q.shade[1]) } : q); over.done();
    if (s.pour > 0.9 && off === 0) aim(g, look, view, s, env, n, phase(s.pour, 0.9, 1));
    letters(g, look, view, s, env, vals, away);
    beads(g, look, view, s, env, n, up, vals, true);
    if (!ours && s.put < 0.9) { const w = space(g, view), q = held(s, env); card(w, look, q.at, NAMES[0], 1, q); w.done(); }
    // and more racks of 100 shelves come up from below, already full, one in front of the other
    for (let r = 1; r < 5 && s.many > 0.3; r++) rack(g, look, view, s, env, { a: -31, b: 68, r, at: space(g, view).p([0, -r * 470 - 1900 * (1 - phase(s.many, 0.3 + r * 0.05, 0.68 + r * 0.05)), 0]), left: 1, right: 1 }, []);
  },
  notes: {
    answer: "It works out the place from the name itself. The letters are turned into numbers and mixed into one number, and that number says which shelf to try first. While the rack stays the same size, a name always gives the same shelf, so nearly all the other shelves are left alone. With enough shelves, a look or two finds the card.",
    meet: [
      ["Signing in", "A website can find your account among millions by working out its place from the name you typed."],
      ["Spelling checkers", "A word is looked up by hashing it. If its shelf is empty, no such word is in the list."],
      ["The coat check", "A numbered ticket sends the attendant straight to one hook. In a hash table the name itself is the ticket."],
      ["Programming languages", "The dictionary in Python and the Map in JavaScript are built on this idea, so a great many programs use it all day."],
    ],
    number: ["1953", "The year Hans Peter Luhn of IBM described the idea in a note to his colleagues. He suggested putting things that land on the same shelf into a short list."],
    wrong: ["The computer looks through everything, only very fast.", "Almost never. It works out one shelf and checks the cards there, usually one or two. Real programs stir the letters more than this page does, so that ADA and DAA seldom share a shelf."],
    about: { name: "Hash table", wiki: "https://en.wikipedia.org/wiki/Hash_table" }, see: ["computing/memory", "computing/binary-search", "internet/hash", "mathematics/pigeonhole-principle"],
  },
};

/** The soft shadow of blocks that stand on the floor, a little toward the reader and away from the light. Blocks in one list share one shadow. */
const soft = (w, look, blocks, k = 1) => w.paint([blocks[0][0], blocks[0][3], 0], () => { for (let i = 0; i < 12; i++) w.g.poly(blocks.map(([x0, x1, y0, y1]) => [[x1, y0, -90], [x1, y1, 0], [x0, y1, 90], [x0, y0, 180]].flatMap(([x, y, a]) => range(5, (j) => { const [u, v] = polar(3 + i * 5.5, rad(a + j * 22.5), [x + 14, y - 24]); return w.p([u, v, -26]); }))), { fill: look.shadow, alpha: 0.037 * k }); }, { layer: -1 });
const seen = (w, k) => { const q = w.p([X(k), 0, 100]), v = w.view; return q[0] > v[0] - 200 && q[0] < v[2] + 200 && q[1] > v[1] - 200 && q[1] < v[3] + 200; };

/** A length of rack, from shelf a to shelf b: back board, then walls and cards together, then the front board with the numbers. `left` and `right` are its end caps, which slide in where two lengths meet. */
function rack(g, look, eye, s, env, { a, b, r, at, left, right }, named) {
  const x0 = X(a) - CX / 2 - 14 * left, x1 = X(b) + CX / 2 + 14 * right, W = x1 - x0, m = (x0 + x1) / 2, { deep, back, front: H } = RACK, first10 = r === 0 && a === 0, view = { ...eye, at }, start = () => { const w = space(g, view); w.view = env.view; return w; };
  let w = start();
  if (r) soft(w, look, [[x0 - 12, x1 + 12, -deep / 2 - 17, deep / 2 + 17]]);
  w.box({ at: [m + 6 * (right - left), 0, -26], size: [W + 12 * (left + right), deep + 34, 26], color: look.plum, layer: 1, width: 1.2 }).box({ at: [m, deep / 2 - 6, 0], size: [W, 12, back], color: shade(look.plum, -0.25), layer: 2, width: 1.2 }).done();
  w = start();
  for (let k = a; k <= b + 1; k++) if (seen(w, k)) w.box({ at: [X(k) - CX / 2, 0, 0], size: [7, deep - 12, back - 26], color: shade(look.plum, 0.06) });
  for (const q of named) card(w, look, q.at, q.name, q.hot, q.shade ? { color: paper(look, q.shade[0], 0, q.shade[1]) } : q);
  if (s.many > 0.01) for (let k = a; k <= b; k++) {
    const list = CROWD[r][31 + k]; if (!list.length || !seen(w, k)) continue;
    if (!first10) list.forEach((name, i) => card(w, look, slot(k, i, list.length), name, 0, { color: paper(look, k, r, i) }));
  }
  w.done(); w = start();
  const o = [0, -deep / 2 - 12, H / 2], more = first10 ? phase(s.many, 0.3, 0.5) : 1;
  w.box({ at: [m, -deep / 2 - 6, 0], size: [W, 12, H], color: look.plum, width: 1.2 }).decal(o, [1, 0, 0], [0, 0, -1], () => { for (let k = a; k <= b; k++) if (seen(w, k)) {
    const x = X(k); g.rect(x - 34, -22, 68, 44, { fill: look.copper, stroke: look.edge, width: 1, r: 4 }).rect(x - 28, -16, 56, 32, { fill: look.cream, stroke: shade(look.copper, -0.5), width: 0.8 });
    const t = String(31 + k + 100 * r), first = t.slice(0, -1), slide = first ? more : 0; // with more shelves the digits before the last one count too
    g.type(t.at(-1), [x + 7.6 * first.length * slide, 2], 31, { fill: look.ink, weight: 550 }); if (slide > 0) g.type(first, [x - 7.6 * slide, 2], 31, { fill: look.ink, weight: 550, alpha: slide });
  } }, { nudge: -9000 });
  w.done();
}
const paper = (look, k, r, i) => shade(look.cream, -0.1 * hash(k + 131 * r, i + 2)); // no two cards are quite the same shade

/** One card, standing on edge like a book, with its name down the front. `at` is the middle of its foot, or its center when `lie` tips it onto its side (0 to 1). */
function card(w, look, [x, y, z], name, hot, o = {}) {
  const { g } = w, c = mix(o.color ?? look.cream, look.signal, clamp(+hot)), a = o.alpha ?? 1, [b, , L] = CARD, warm = clamp(+hot), T = [["y", -90 * (o.lie ?? 0)]], mid = [x, y, z + L / 2]; if (a < 0.01) return;
  const long = turned([0, 0, 1], T), wide = turned([1, 0, 0], T), D = w.depth([x, y - FORE, mid[2]]);
  w.box({ at: add3(mid, long, -L / 2), size: CARD, turn: T, color: c, depth: D, alpha: a, width: 1.1 });
  const q = [x, y - CARD[1] / 2, z + L / 2];
  if (b / g.px > 7) w.decal(q, long.map((v) => -v), wide.map((v) => -v), () => g.with({ alpha: a }, () => { g.rect(-L / 2 + 6, -b / 2 + 5, L - 12, b - 10, { stroke: shade(c, lerp(-0.28, 0.35, warm)), width: 0.8, r: 3 }); g.type(name, [-L / 2 + 15, 1.5], name.length > 7 ? 18 : name.length > 5 ? 20.5 : 25, { fill: mix(look.ink, look.cream, phase(warm, 0.4, 0.6)), weight: 600, anchor: "left", track: name.length > 5 ? 0.5 : 2 }); }), { nudge: D - 0.5 - w.depth(q) });
}
/** Where card i of n stands on shelf k. */
const slot = (k, i = 0, n = 1) => [X(k) + (i - (n - 1) / 2) * 35, FORE, 0];

/** Grace's card on its way: held over the rack, then a name label under the beads, then down onto its shelf. */
const HELD = [-140, -100, 262];
function held(s, env) {
  const [rx, rz] = rods(env), b = [rx, -92, (env.tall ? rz + 50 : rz + 15) - CARD[2] / 2], h = phase(s.hang, 0, 0.6), over = [X(3), -80, ZT(env) + 60], u = phase(s.put, 0, 0.5), d = phase(s.put, 0.45, 1);
  return { lie: s.put > 0 ? 1 - u : h, at: [0, 1, 2].map((i) => (s.put > 0 ? lerp(lerp(b[i], over[i], u), [X(3), FORE, 0][i], i === 1 ? phase(d, 0.6, 0.95) : d) : lerp(HELD[i], b[i], h))) };
}
/** A trip over the rack: up out of one shelf, along, and down onto another. u runs 0 to 1. */
const trip = (from, to, u, lane) => { const up = phase(u, 0, 0.3) * (1 - phase(u, 0.74, 1)); return [lerp(from[0], to[0], phase(u, 0.12, 0.84)), lerp(lerp(from[1], to[1], u), -80, clamp(up * 2)), lane * up]; };
// When the rack grows, a hundred shelves count the last two digits, so the cards move to new ones. Each: the shelf it goes to, when it leaves and lands, and how high it travels, so that no two of them meet.
const MOVES = { ADA: [0.14, 0.74, 460], ALAN: [0.42, 0.84, 300], LINUS: [0.1, 0.7, 460], KEN: [0.46, 0.88, 300], TIM: [0.12, 0.64, 300], MARIE: [0.16, 0.6, 250] };
/** Where the named cards are, and how red each one is. They are put away one after another. */
function names(s, env, n, vals) {
  const p = s.put, m = s.own > 0 ? clamp((s.many - 0.38) / 0.62) : s.many, ours = s.own > 0, t = Math.round(n), room = ours ? 1 - clamp(2 * Math.abs(n - t)) : 0, back = phase(s.look, 0.35, 0.6), out = [];
  NAMES.forEach((name, i) => {
    if (i === 0 && p < 1 && !ours) { if (p >= 0.9) out.push({ ...held(s, env), name, hot: 1 }); return; }
    const c = col(SUM[i]), f = clamp(p - i), twin = SUM.filter((v, j) => col(v) === c && (j < 6 || p > 6)).length, share = twin > 1 && !ours ? 1 + phase(p, 6.4, 6.7) : twin; let q = slot(c, name === "MARIE" ? 1 : 0, share + (ours && col(t) === c ? room : 0));
    if (f <= 0) return;
    if (f < 1) { const late = i === 6 ? 0.2 : 0.34, d = phase(f, late, 1); if (f < late) return; q[1] = lerp(-80, FORE, phase(d, 0.6, 0.95)); q[2] = lerp(i === 6 ? 1000 : ZT(env) - 60, 0, d); }
    if (i === 0) { q[2] += (62 + 40 * m) * phase(s.look, 0.4, 1); if (s.clear < 1) range(3, (j) => (q[j] = lerp(q[j], HELD[j], phase(s.clear, 0.3, 1)))); }
    else if (s.clear < 1) q[2] += FAR * phase(s.clear, 0.05 * i, 0.05 * i + 0.55);
    else if (m > 0) { const [a, b, lane] = MOVES[name]; q = trip(q, slot(SUM[i] - 31), clamp((m - a) / (b - a)), lane); }
    const turn = clamp(1 - Math.max(0, p - i - 1) * 4) * (1 - phase(s.own, 0, 0.45)); // the card that is being put away is the red one
    out.push({ at: q, name, hot: i ? turn * (i === 6 && s.many === 0 && s.clear === 1 ? 1 : 1 - back) : Math.max(turn * (1 - phase(p, 1, 1.25)), back) });
  });
  if (m > 0.4) range(10, (k) => CROWD[0][31 + k].forEach((name, i, all) => { const a = 0.42 + 0.014 * k, to = slot(k, i, all.length), u = clamp((m - a) / 0.44); if (u > 0) out.push({ at: trip([to[0] + (k < 3 ? -1900 : 1900), -80, 0], to, 0.3 + 0.7 * u, k < 3 ? 460 : 240), name, hot: 0, shade: [k, i] }); }));
  if (!ours) return out;
  const taken = SUM.filter((v) => col(v) === col(t)).length, to = slot(col(t), taken, taken + 1); if (s.own < 0.72) return out;
  out.push({ at: add3(trip([to[0] + 1900, -80, 0], to, lerp(0.3, 1, part(s.own, 0.72, 1)), 240), [0, 0, 260 * Math.abs(n - t)]), name: spell(vals), hot: 1 });
  return out;
}

/** The abacus: eight copper wires in a plum frame that stands around the rack. It is painted in two goes, because the rack stands in front of one post and behind the other. */
function abacus(g, look, view, env, [dx, , dz], front) {
  const w = space(g, view), zt = ZT(env) + 40 + dz, zb = Z0 + dz, at = (x, z) => [x + dx, 0, z], fine = { stroke: shade(look.plum, 0.4), width: 0.9, alpha: 0.75 };
  const post = (q) => { w.box({ at: at(q * POST, -26 + dz), size: [58, 116, 18], color: look.plum, layer: 1, width: 1.3 }).box({ at: at(q * POST, -8 + dz), size: [30, 60, zt - dz + 8], color: look.plum, layer: 2, width: 1.3 }); };
  const beam = (z, layer) => w.box({ at: at(0, z), size: [layer > 2 ? 2 * POST + 72 : 2 * POST - 30, 60, 26], color: look.plum, layer, width: 1.3 }).decal([dx, -30, z + 13], [1, 0, 0], [0, 0, -1], () => g.rect(-POST + 24, -7, 2 * POST - 48, 14, { ...fine, r: 4 }), { layer: layer + 0.1 });
  if (front) { post(1); beam(zt, 3); } else { post(-1); beam(zb - 26, 0); for (let r = 0; r < 8; r++) rail(w, look, [at(-POST + 14, ZT(env) + dz - r * ROW(env)), at(POST - 14, ZT(env) + dz - r * ROW(env))], { r: 3.4, depth: -5 }); }
  w.done();
}
/** The beads in rows of ten. While they pour, each one flies from its letter to its place on the wires. */
function beads(g, look, view, s, env, n, up, vals, flying) {
  const w = space(g, view), whole = Math.ceil(n - 1e-3), [rx, rz] = rods(env), from = [];
  if (s.pour <= 0) return;
  if (s.pour < 1 && s.own <= 0) vals.forEach((v, i) => { for (let b = 0; b < v; b++) from.push([rx + rodX(i, vals.length), 0, rz + 70 + (b + 0.5) * STEPUP]); });
  for (let j = 0; j < whole; j++) {
    const q = add3(bead(j, env), from.length ? [0, 0, 0] : up), u = from.length ? phase(s.pour, 0.12 + (j / whole) * 0.45, 0.5 + (j / whole) * 0.45) : 1, a = from[j] ?? q, last = j === whole - 1, part = last ? clamp(n - j) : 1;
    if (u < 1 !== flying || (u <= 0 && from.length)) continue;
    w.sphere({ at: u < 1 ? [lerp(a[0], q[0], u), lerp(a[1], q[1], u), lerp(a[2], q[2], u) + 120 * Math.sin(Math.PI * u)] : q, r: lerp(SMALL, BEAD, u) * lerp(0.5, 1, part), color: last ? look.signal : look.amber, depth: -j });
  }
  w.done();
}
/** The line from the last bead down to its shelf. */
function aim(g, look, view, s, env, n, alpha) {
  const w = space(g, view), t = Math.round(n), q = bead(t - 1, env), full = s.own > 0 || s.look > 0.5 || s.put >= 1;
  if (Math.abs(n - t) < 0.02 && alpha > 0) g.line([w.p([q[0], 0, q[2] - BEAD - 5]), w.p([q[0], 0, full ? CARD[2] + 62 * phase(s.look, 0.4, 1) + 4 : 90])], { stroke: look.signal, thick: 3.6, dash: [3, 11], alpha });
}

/** The letters, each on a copper rod, as high as its number. `away` takes the stand off the page. */
function letters(g, look, view, s, env, vals, away) {
  const ours = s.own > 0, drop = env.tall || ours; // the first stand slides in from the left, the second is let down from above
  if (away >= 1) return;
  const w = space(g, view), n = vals.length, [xs, zs] = rods(env, n), S = big(s, env), x0 = xs - (drop ? 0 : 1000 * away), z0 = zs + (drop ? 1100 * away : 0), W = n * 116 * S + 30, up = 26 * STEPUP + 70 * S, H = env.tall ? 40 : zs + 96, low = env.tall ? z0 + 30 : z0 - zs - 26, line = [x0, -48, low + H / 2];
  w.box({ at: [x0, 0, low], size: [W, 96, H], color: look.plum, depth: 200, width: 1.2 }).decal(line, [1, 0, 0], [0, 0, -1], () => g.rect(-W / 2 + 9, 9 - H / 2, W - 18, H - 18, { stroke: shade(look.plum, 0.4), width: 0.9, alpha: 0.75, r: 5 }), { nudge: 199 - w.depth(line) });
  vals.forEach((v, i) => {
    const x = x0 + rodX(i, n, S), h = v * STEPUP * (s.own > 0 ? 1 : s.hang), base = z0 + foot(S), num = clamp(Math.round(v), 1, 26), ch = String.fromCharCode(64 + num);
    rail(w, look, [[x, 0, z0 + 70], [x, 0, base + up + 30]], { r: 5 * S, depth: 3 });
    if (s.own > 0) for (let m = 1; m <= 26; m++) w.line([[x - (m % 5 ? 8 : 14) * S, 0, base + m * STEPUP], [x + (m % 5 ? 8 : 14) * S, 0, base + m * STEPUP]], { stroke: look.edge, width: 1, alpha: 0.65, depth: 2 });
    if (s.pour < 1 && s.own <= 0) for (let b = 0; b < v; b++) { const j = vals.slice(0, i).reduce((p, q) => p + q, 0) + b, all = vals.reduce((p, q) => p + q, 0); if (b + 0.5 < v * s.hang && s.pour < 0.12 + (j / all) * 0.45) w.sphere({ at: [x, 0, base + (b + 0.5) * STEPUP], r: SMALL, color: j === all - 1 ? look.signal : look.amber, depth: 1 - b * 0.01 }); }
    tile(w, look, { at: [x, -8, base + h + 1 + 44 * S], size: [88 * S, 88 * S], depth: -2, cast: 0.5 });
    if (s.own > 0) w.cylinder({ at: [x, -10, base + h - 25 * S], r: 16 * S, h: 18 * S, color: look.copper, gloss: 0.3, depth: -2.5 });
    const q = [x, -17, base + h + 1 + 44 * S]; w.decal(q, [1, 0, 0], [0, 0, -1], () => g.type(ch, [-5 * S, 0], (num === 13 || num === 23 ? 54 : 63) * S, { fill: look.ink }).type(String(num), [30 * S, 31 * S], 19 * S, { fill: look.ink, weight: 600 }), { nudge: -3 - w.depth(q) });
  });
  w.done();
}
