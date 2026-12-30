import { clamp, hash, lerp, phase, range, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { setLine, ink, landings, pencil, bracket } from "./parts.mjs";

// The opening of Alice's Adventures in Wonderland, 1865, on a roll of paper. n is the measure in letters, A the width of an average one.
const TEXT = "Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, “and what is the use of a book,” thought Alice “without pictures or conversations?” So she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her. There was nothing so very remarkable in that; nor did Alice think it so very much out of the way to hear the Rabbit say to itself, “Oh dear! Oh dear! I shall be late!” (when she thought it over afterwards, it occurred to her that she ought to have wondered at this, but at the time it all seemed quite natural); but when the Rabbit actually took a watch out of its waistcoat-pocket, and looked at it, and then hurried on, Alice started to her feet, for it flashed across her mind that she had never before seen a rabbit with either a waistcoat-pocket, or a watch to take out of it, and burning with curiosity, she ran across the field after it, and fortunately was just in time to see it pop down a large rabbit-hole under the hedge. In another moment down went Alice after it, never once considering how in the world she was to get out again. The rabbit-hole went straight on like a tunnel for some way, and then dipped suddenly down, so suddenly that Alice had not a moment to think about stopping herself before she found herself falling down a very deep well. Either the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next. First, she tried to look down and make out what she was coming to, but it was too dark to see anything; then she looked at the sides of the well, and noticed that they were filled with cupboards and book-shelves; here and there she saw maps and pictures hung upon pegs. She took down a jar from one of the shelves as she passed; it was labelled “ORANGE MARMALADE”, but to her great disappointment it was empty: she did not like to drop the jar for fear of killing somebody underneath, so managed to put it into one of the cupboards as she fell past it.";
const WORDS = TEXT.split(" ").map((t) => { const line = setLine(t); return { t, line, w: line.w }; });
const A = setLine(TEXT).w / TEXT.length, SP = setLine("a a").gaps[0].w;
const LEAD = 160, PAD = 170, TOP = -240, LONG = 5500, EYE = -20, NEAR = LEAD - 20; // NEAR: how far off the eye must be before it is on the letters of another line
const rowsOf = (env) => (env.tall ? 22 : 9), footOf = (env) => (rowsOf(env) - 1) * LEAD + 200;
const MISS = 0.05; // how far the eye may land off, up or down, for each unit it flies: an estimate, the same as on the page about leading

const kept = new Map();
/** Where every word goes when the lines are n letters wide. */
function lay(n) {
  if (kept.has(n)) return kept.get(n);
  const m = n * A, x = [], row = [], ends = [], rows = [[]]; let r = 0, end = 0;
  WORDS.forEach((w, i) => { let at = end ? end + SP : 0; if (end && at + w.w > m) { ends[r] = end; r++; rows.push([]); at = 0; } x[i] = at; row[i] = r; end = at + w.w; rows[r].push(w.t); }); ends[r] = end;
  const out = { x, row, ends: range(Math.max(22, r + 1), (i) => ends[i] ?? ends[r]), rows }; kept.set(n, out); return out;
}
const FIRST = landings(setLine(lay(120).rows[0].join(" "))), swaps = new Map();
/** The words that change lines between n letters and n + 1: how far they reach into the line they leave, and where the first of them stands in the line they join. */
function swap(n) { if (!swaps.has(n)) { const a = lay(n), b = lay(n + 1), out = [], into = []; WORDS.forEach((w, i) => { const R = a.row[i], Q = b.row[i]; if (R !== Q) { out[R] = Math.max(out[R] ?? 0, a.x[i] + w.w); into[Q] = Math.min(into[Q] ?? 1e9, b.x[i]); } }); swaps.set(n, { out, into }); } return swaps.get(n); }
/** How many line starts the eye may land on. */
const inReach = (s) => (roll(s).m * MISS > NEAR + 10 ? 3 : 1);
/** The two settings a width lies between, one letter apart, and how far a word has traveled from one to the other. */
const between = (s) => { const a = Math.floor(s.n + 1e-6); return [lay(a), lay(a + 1), phase(s.n - a, 0.15, 0.85)]; };
const roll = (s) => { const m = s.n * A, r = Math.sqrt(58 ** 2 + ((LONG - m) * 7) / Math.PI); return { m, r, x: m + PAD }; }; // the paper that is rolled up is what makes it thick
/** On a phone the camera backs away as the paper rolls out, so the roll stays in reach. */
const away = (s, env) => { const p = roll(s); return env?.tall ? lerp(1, Math.min(1, 3080 / (p.x + 2 * p.r + 60)), s.hand) : 1; };

const wide = [-360, -400, 5420, 2040];
export default {
  ask: "Why does a long line of text make you lose your place?",
  opening: { n: 62, hand: 0, focus: 0, hop: 0, fly: 0, fan: 0, path: 0, rule: 0 },
  frame: wide, tall: [-360, -330, 3000, 2080],
  title: { set: { n: 120, path: 1 }, at: "bl", room: [0, 0.105, 1, 0.7], frame: wide, tall: [2500, -400, 2520, 4180] },
  beats: [
    { say: "Your eye crosses a line in hops. At each stop it sees only about eight letters sharply, then it jumps to the next few.", at: "tl", set: { n: 120, focus: 1, hop: 3 }, frame: [-90, -252, 1480, 720], tall: [500, -252, 860, 1300], room: [0, 0.2, 1, 1] },
    { say: "This line is about 120 letters long, counting spaces. At the end of it the eye has to fly all the way back and find where the next line starts.", at: "bl", set: { n: 120, hop: 20, fly: 1 }, frame: wide, tall: [2500, -400, 2520, 4180] },
    { say: "Its aim is a little off, and the longer the jump, the bigger the miss. From this far away, the starts of three lines lie where it may land.", at: "l", set: { n: 120, hop: 20, fly: 1, fan: 1 }, frame: [-330, -270, 1290, 960], tall: [-260, -290, 800, 1100], room: [0.33, 0, 1, 1] },
    { say: "Halve the line, and the miss is about half as big.", size: "l", at: "l", set: { fly: 1, fan: 1 }, frame: [-360, -400, 3190, 2040], tall: [-320, -400, 3080, 4180], room: [0.34, 0.08, 0.98, 0.95] },
    { say: "Roll it up further and the eye must turn back after every few words. It spends its time flying, and each thought comes in crumbs.", at: "r", set: { n: 22, path: 1 }, frame: [-360, -400, 1760, 2040], tall: [-360, -400, 1760, 2900] },
    { say: "Most books keep the measure, the width of a line, between 45 and 75 letters. The eye gets a good run, and the way back is short enough to hit the right line.", at: "l", set: { fly: 1, fan: 1, rule: 1 }, frame: [-360, -660, 3560, 2320], tall: [-320, -660, 3240, 4440] },
  ],
  play: { say: "Find the longest line that turns only one start red. Then press Read, and try a width that makes the eye lose its place.", at: "bl", set: { hand: 1, n: 92, fly: 1, fan: 1, rule: 1 }, frame: [-360, -660, 5420, 2300], tall: [-360, -660, 3500, 4000] },
  handles: [{ key: "n", min: 16, max: 124, step: 1, glide: true, keeps: true, label: "Letters in a line", value: (s) => `${Math.round(s.n)} letters in a line, and ${inReach(s) > 1 ? "three line starts" : "one line start"} within reach`, from: 7, at: (s, env) => { const p = roll(s), z = away(s, env); return [(p.x + p.r) * z, 4 * LEAD * z]; } }],
  buttons: [{ name: "read", label: "Read", from: 7, lasts: 8, says: (s) => (inReach(s) > 1 ? "The eye reads the first line, flies back, and lands on the wrong line before it finds its place" : "The eye reads line after line, and finds the start of each one") }],
  thumb: 4, strip: [1, 3, 4, 5],
  draw(g, s, env) { const z = away(s, env); if (z < 0.999) g.with({ scale: z }, () => scene(g, s, env)); else scene(g, s, env); },
  notes: {
    answer: "At the end of every line your eye flies back to find the start of the next. The longer the flight, the bigger the miss, so after a long line you can land on the wrong one. Lines of 45 to 75 letters, counting spaces, keep the flight short enough to hit the right start. Typographers call line length the measure.",
    meet: [
      ["Web pages", "One accessibility guideline for the web asks that readers can get lines of 80 characters or fewer. On a wide screen, many sites leave empty margins to keep lines short."],
      ["Newspapers", "Narrow columns of about 30 letters suit quick reading. The eye drops down the column with short hops."],
      ["Scrolls", "Greek scrolls could be many meters long, yet prose was written in columns only a few centimeters wide."],
      ["Eye cameras", "Cameras that follow a reader's eyes show that the flight back often stops short and needs a small second hop, more so after long lines. How far it misses up or down varies, and the red fan here is an estimate."],
    ],
    number: ["66", "Letters in a line, counting spaces. Robert Bringhurst's handbook for typographers calls this the ideal for a page with one column."],
    wrong: ["Long lines are always slower to read.", "On a screen they can be faster. In tests, people read lines of 100 letters faster than lines of 25, partly because they scrolled less. But they understood more at 55 letters than at 100."],
    about: { name: "Line length", wiki: "https://en.wikipedia.org/wiki/Line_length" }, see: ["typography/leading", "typography/justification"],
  },
};

function scene(g, s, env) {
    const { look } = env, { m, r, x: xr } = roll(s), [a, b, t] = between(s), { px } = g, reach = m * MISS, ROWS = rowsOf(env), FOOT = footOf(env), gone = swap(Math.floor(s.n + 1e-6));
    const read = env.since?.read ?? Infinity, reading = read < Infinity ? phase(read, 0, 0.25) * (1 - phase(read, 7.3, 7.9)) : 0;
    paper(g, look, m, r, xr, FOOT);
    // every word, on its way between two settings
    const dim = Math.max(s.focus, reading * 0.9), ends = range(ROWS, (i) => lerp(a.ends[i], b.ends[i], t));
    const starts = s.fan * (1 - reading), start = (row) => { const d = Math.abs(row - 1); return d < 0.5 ? 1 : d < 1.5 ? phase(reach, NEAR + 3, NEAR + 16) : 0; };
    // a word that changes lines slips off one end of the paper and comes in at the other: under the wooden bar on the left, under the roll on the right
    const spots = WORDS.flatMap((w, i) => {
      const p = a.x[i], q = b.x[i], R = a.row[i], Q = b.row[i], one = (x, row, lead) => ({ w, x, row, y: row * LEAD, red: starts * start(row) * lead });
      if (R === Q) return R < ROWS ? [one(lerp(p, q, t), R, 1 - phase(lerp(p, q, t), 0, 60))] : [];
      return [t < 1 && R < ROWS && { ...one(p - t * (PAD + gone.out[R] + 20), R, p < 1 ? 1 - phase(t, 0, 0.3) : 0), slips: true }, t > 0 && Q < ROWS && { ...one(q + (1 - t) * (xr - gone.into[Q] + 20), Q, 0), slips: true }].filter(Boolean);
    });
    const words = (o = {}) => { for (const slips of [false, true]) { const some = spots.filter((q) => !!q.slips === slips), draw = () => some.forEach((q) => ink(g, look, q.w.line, [q.x, q.y], { fill: o.plain ? look.ink : mix(mix(look.ink, look.paper, 0.6 * dim), look.vermilion, q.red) })); if (!some.length) continue; if (slips) g.with({ clip: [[-PAD - 11, TOP], [xr - 1, TOP], [xr - 1, FOOT], [-PAD - 11, FOOT]] }, draw); else draw(); } };
    const pool = (c) => { g.circle(c, 4.3 * A, { fill: look.paper }); g.with({ clip: range(40, (i) => [c[0] + Math.cos((i / 40) * 6.2832) * 4.3 * A, c[1] + Math.sin((i / 40) * 6.2832) * 4.3 * A]) }, () => words({ plain: true })); };
    const last = ends[0] - 40;
    // the flight back, and how far off it can land
    if (s.fly > 0.004 && reading < 0.99) g.with({ alpha: 1 - reading }, () => {
      const from = [last, EYE - 6], to = [-26, LEAD + EYE], f = phase(s.fly, 0.15, 1), q = phase(s.fan, 0, 1);
      if (q > 0.004) { const x1 = lerp(from[0], to[0], q), y1 = lerp(from[1], to[1], q), h = (from[0] - x1) * MISS; g.poly([from, [x1, y1 - h], [x1, y1 + h]], { fill: look.vermilion, alpha: 0.17 }).line([[from, [x1, y1 - h]], [from, [x1, y1 + h]]], { stroke: look.vermilion, width: 1, alpha: 0.75 }); if (q > 0.9) g.line([[x1, y1 - h * phase(q, 0.9, 1)], [x1, y1 + h * phase(q, 0.9, 1)]], { stroke: look.vermilion, width: 2.6 * phase(q, 0.9, 1) }); }
      const way = back(0, last + 40); g.line(upto(way, f), { stroke: look.vermilion, width: 2.8, cap: "round" }); g.circle(way[0], 13, { fill: look.vermilion }); if (f > 0.01) g.circle(upto(way, f).at(-1), 15, { fill: look.vermilion });
    });
    // the whole way the eye goes, down the page
    if (s.path > 0.004) range(ROWS - 1, (i) => { const k = clamp(s.path * (ROWS + 1) - i, 0, 1); if (k < 0.004 || i > a.rows.length - 2) return; const way = upto(back(i, ends[i]), k), o = { stroke: look.vermilion, width: 2.4, cap: "round" }; g.line(way, o); g.circle(way.at(-1), 13, { fill: look.vermilion }); });
    words();
    // hops along the first line, about eight letters each
    const line = FIRST;
    if (s.hop > 0.004) {
      const k = clamp(s.hop, 0, line.length - 1), fits = line.filter((q, i) => i <= k + 1e-6 && q.x < m), at = Math.floor(k), u = phase(k - at, 0.35, 1), eye = [lerp(line[at].x, (line[at + 1] ?? line[at]).x, u), EYE];
      if (s.focus > 0.01) { g.with({ alpha: s.focus }, () => pool(eye)); g.circle(eye, 4.3 * A, { stroke: look.vermilion, width: 2, alpha: s.focus }); }
      line.forEach((q, i) => { const n = line[i + 1]; if (n && i < k && n.x < m) hop(g, look, [q.x, -82], [n.x, -82], clamp(k - i, 0, 1), 62); });
      fits.forEach((q) => g.circle([q.x, -82], 9.5, { fill: look.vermilion }));
    }
    if (reading > 0.004) follow(g, look, lay(Math.round(s.n)), read, reach, reading, pool, ROWS);
    if (s.rule > 0.004) ruler(g, look, s, FOOT);
}

/** The flight back from the end of row i, through the white gap, to the start of the next. */
const back = (i, end) => { const y = i * LEAD; return [...range(13, (j) => { const a = (j / 12 - 0.5) * Math.PI; return [end + 10 + 32 * Math.cos(a), y + 4 + 24 * Math.sin(a)]; }), ...range(13, (j) => { const u = j / 12, v = 1 - u; return [v * v * 26 - 2 * u * v * 30 - u * u * 26, v * v * (y + 80) + 2 * u * v * (y + 82) + u * u * (y + LEAD + EYE)]; })]; };
const hop = (g, look, a, b, k, h) => g.line(upto(range(17, (i) => { const u = i / 16; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * h]; }), k), { stroke: look.vermilion, width: 2.4, cap: "round" });

/** A long strip of paper, held by a wooden bar at the left, with the rest of it rolled up on a rod at the right. */
function paper(g, look, m, r, xr, FOOT) {
  const x0 = -PAD - 90, h = FOOT - TOP, bar = (x, y, w, l, c, up) => { g.rect(x, y, w, l, { r: Math.min(w, l) * 0.3, fill: up ? g.linear([x, 0], [x + w, 0], [[0, shade(c, 0.05)], [0.3, shade(c, 0.32)], [1, shade(c, -0.34)]]) : c, stroke: look.edge, width: 1.2 }); };
  for (let i = 5; i >= 1; i--) g.rect(x0, TOP + 6 * i, xr - x0 + 2 * r + i * r * 0.2, h + 6 * i, { fill: look.shadow, alpha: 0.055, r: 16 });
  g.rect(x0, TOP, xr - x0 + r, h, { fill: look.paper, stroke: mix(look.shadow, look.paper, 0.5), width: 0.9 });
  g.rect(xr - 190, TOP, 190, h, { fill: g.linear([xr - 190, 0], [xr, 0], [[0, look.paper], [1, shade(look.paper, -0.11)]]) });
  g.line([[[x0, TOP], [xr, TOP]], [[x0, FOOT], [xr, FOOT]]], { stroke: mix(look.shadow, look.paper, 0.4), width: 1 });
  bar(xr + r - 30, TOP - 118, 60, h + 236, look.wood, true); // the rod
  for (const y of [TOP - 142, FOOT + 100]) bar(xr + r - 46, y, 92, 42, look.wood, true);
  g.rect(xr, TOP - 6, 2 * r, h + 12, { r: 5, stroke: look.edge, width: 1.3, fill: g.linear([xr, 0], [xr + 2 * r, 0], [[0, shade(look.paper, -0.2)], [0.12, shade(look.paper, -0.03)], [0.34, shade(look.paper, 0.6)], [0.62, shade(look.paper, -0.06)], [0.9, shade(look.paper, -0.3)], [1, shade(look.paper, -0.22)]]) });
  g.line([[xr + 2 * r * 0.93, TOP - 6], [xr + 2 * r * 0.93, FOOT + 6]], { stroke: look.edge, width: 0.8, alpha: 0.45 }); // where the strip ends
  // the bar that holds the start of the strip
  const bx = x0 - 34, by = TOP - 70, bh = h + 140;
  for (let i = 4; i >= 1; i--) g.rect(bx + 5 * i, by + 5 * i, 112, bh, { fill: look.shadow, alpha: 0.08, r: 12 });
  bar(bx, by, 112, bh, look.wood, true);
  g.line(range(7, (i) => range(30, (j) => [bx + 14 + i * 14 + Math.sin(j * 0.5 + i) * 3 * hash(i, 4), by + 10 + (j / 29) * (bh - 20)])), { stroke: shade(look.wood, -0.35), width: 0.8, alpha: 0.4 });
  for (const y of [by + 60, by + bh / 2, by + bh - 60]) { g.circle([bx + 60, y + 4], 27, { fill: look.shadow, alpha: 0.35 }); g.circle([bx + 56, y], 25, { fill: g.radial([bx + 48, y - 8], 40, [[0, shade(look.brass, 0.45)], [1, shade(look.brass, -0.2)]]), stroke: look.edge, width: 1.1 }); g.line([[bx + 42, y + 10], [bx + 70, y - 10]], { stroke: shade(look.brass, -0.55), width: 2 }); }
}

/** A brass ruler that counts letters, with the comfortable range marked in blue. */
function ruler(g, look, s, FOOT) {
  const y = lerp(-1500, -500, phase(s.rule, 0, 1)), h = 112, L = 130 * A;
  for (let i = 3; i >= 1; i--) g.rect(4 * i, y + 5 * i, L, h, { fill: look.shadow, alpha: 0.09, r: 6 });
  g.rect(-20, y, L + 40, h, { r: 6, stroke: look.edge, width: 1.2, fill: g.linear([0, y], [0, y + h], [[0, shade(look.brass, 0.38)], [0.2, shade(look.brass, 0.1)], [1, shade(look.brass, -0.12)]]) });
  g.line(range(131, (i) => [[i * A, y + h], [i * A, y + h - (i % 10 ? (i % 5 ? 16 : 26) : 36)]]), { stroke: look.edge, width: 0.9 });
  range(14, (i) => g.type(String(i * 10), [i * 10 * A, y + 58], 62, { fill: look.edge, anchor: "middle" }));
  const k = phase(s.rule, 0.5, 1), p = 45 * A, q = 75 * A; if (k < 0.004) return;
  bracket(g, look, [lerp(60 * A, p, k), y - 34], [lerp(60 * A, q, k), y - 34], { width: 2.6, tick: 9 });
  for (const v of [p, q]) pencil(g, look, [v, y + h + 6], [v, lerp(y + h + 7, FOOT - 30, k)], { width: 1.5, dash: [9, 7], alpha: 0.75 });
}

/** Where the eye lands after each flight, as a share of the farthest it may miss. */
const AIM = [0, 0.94, -0.5, -0.97, 0.3, 0.9, -0.7, 0.2, -0.95, 0.6];
/** The eye at its real pace: a stop of about a quarter second, then a quick jump. After a long flight it stops short and needs a small second hop, and it may be on the wrong line. */
function follow(g, look, L, t, reach, k, pool, ROWS) {
  const stops = []; let at = 0; const stop = (x, y, r, last) => { stops.push({ p: [x, y], at, r }); at += last; };
  for (let r = 0; r < Math.min(ROWS, L.rows.length) && at < 7; r++) {
    const y = r * LEAD + EYE, off = r ? AIM[r % 10] * reach : 0, lost = Math.abs(off) > NEAR, there = y + Math.sign(off) * LEAD, all = landings(setLine(L.rows[r].join(" ")));
    if (r && L.ends[r - 1] > 40 * A) stop(all[0].x + 0.045 * L.ends[r - 1], lost ? there : y + off * 0.4, r, 0.15);
    if (lost && r + Math.sign(off) < L.rows.length) landings(setLine(L.rows[r + Math.sign(off)].join(" "))).slice(0, 2).forEach((q) => stop(q.x, there, r, 0.36));
    all.forEach((q) => stop(q.x, y, r, 0.25));
  }
  const n = stops.findLastIndex((q) => q.at <= t), a = stops[n], b = stops[n + 1], go = b ? phase(t, b.at - 0.07, b.at) : 0, p = b ? [lerp(a.p[0], b.p[0], go), lerp(a.p[1], b.p[1], go)] : a.p;
  g.with({ alpha: k }, () => {
    pool(p);
    stops.slice(Math.max(0, n - 40), n + 1).forEach((q, i, all) => { const e = all[i + 1]; if (e) { if (e.r === q.r && e.p[1] === q.p[1]) hop(g, look, [q.p[0], q.p[1] - 58], [e.p[0], e.p[1] - 58], 1, 34); else g.line([[q.p[0], q.p[1]], e.p], { stroke: look.vermilion, width: 1.6, alpha: 0.8 }); } });
    g.circle(p, 4.3 * A, { stroke: look.vermilion, width: 2.4 }); g.circle([p[0], p[1] - 58], 13, { fill: look.vermilion });
  });
}
