import { clamp, easeIn, hash, lerp, mod, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { BODY, bed, cast, corners, ink, landings, setBlock, setLine, sheet } from "./parts.mjs";

// Leading is there for the eye's longest jump: from the end of one line back to the start of the next.
// A jump misses by a share of its own length, so the patch where it may land grows with the line. Lines that touch the patch turn red.
const TEXT = "Reading feels smooth, but the eye does not glide. It hops. It lands on a word, rests for about a quarter of a second, and hops on to the next one. At the end of the line it makes the longest jump of all, back across the whole column to a place it has not seen clearly yet. It aims for the start of the next line, and it has very little to go by. If the lines are packed close together, the rows above and below look like good places to land too. So you read the same line twice, or skip one, and lose the thread. Give the lines some air and the next one stands out on its own, with a strip of white above it and another below. The eye runs home along that strip. Nobody who reads a well set page ever thinks about the white between the lines. They turn the page and go on reading. Printers worked this out by hand, one strip of metal at a time. They pulled a proof, held it at arm's length, and looked at how gray the page was and whether the lines still read as lines. Too little white and the page turned into a dark slab. Too much and it fell into stripes, each line alone on its own shelf. Somewhere between the two the eye stopped noticing the lines and followed the words instead. The next time you lose your place, look at the gaps before you blame yourself. A wide page with tight lines will do it to anyone. Slide a finger down the left edge as you read and the trouble goes away, because now the eye has something to aim for. Children do this when they learn, and so does anyone reading a long column of numbers. A ruler works as well. The printer's strip of lead is the same trick, built into the page, so that nobody needs a finger. It costs paper, and on a cheap book that was a good reason to leave it out.";
const NEWS = "A gray cat that had been missing since Monday was found asleep yesterday in a drawer of capital letters at the Mill Street print shop. The printer, who had searched the roof, the cellar and the coal shed, said he only looked in the drawer because he needed a W. The cat was lying on it. She had been shut in overnight and seemed to have enjoyed it. Nothing was broken, though the letters were warm, and several of them had moved to the wrong boxes. It took two apprentices most of the morning to put them back in order. This paper went to press four hours late as a result, and we are sorry for any word in it that begins with the wrong letter. The cat has been given a box of her own under the window, lined with old proofs. She is said to prefer the drawer. Readers who have lost a gray cat with one white foot may call at the shop on any day but Sunday. Please knock loudly, because the press is noisy and the printer is a little deaf. In other news, the bridge at Low Mill is closed until Friday while its railings are painted green. Carts should go round by the church. The mayor asks that nobody lean on the railings until Saturday, and has promised to pay for one coat, which was his own.";
const S = 100, DN = BODY.down * S, FROM = 2, TO = 3, MISS = 0.05, LONG = 0.085; // the line the eye leaves, the line it wants, and how far it may miss across and along the jump
const set = (m) => { const b = setBlock(TEXT, { measure: m }); return { m, b, words: b.flatMap((l, n) => l.words.map((w) => ({ w, l, n, x: w.x }))), hops: [FROM, TO].map((n) => landings(b[n]).map((q) => q.x)) }; };
const DESK = [1250, 1700, 2150, 2600].map(set), PHONE = [900, 1250, 1600, 1950].map(set), PY = 700, MIDX = 20; // PY: the first baseline on the page, MIDX: half the height of a small letter
const settings = (tall) => (tall ? PHONE : DESK);
/** Where a word stands when the lines are m long. The text runs like a ribbon through the column: what leaves on the right comes in on the left, one line down. */
const ribbon = (a, b, i, f) => lerp(a.words[i].n * a.m + a.words[i].x, b.words[i].n * b.m + b.words[i].x, f);
/** One jump home: from the last stop on a line to the first stop on the next, and the patch where it may land. */
const flight = (from, to) => { const len = Math.hypot(from[0] - to[0], from[1] - to[1]); return { from, to, turn: Math.atan2(from[1] - to[1], from[0] - to[0]), rx: len * LONG, ry: len * MISS }; };
/** The page for a line length m (0 to 3) and a leading. The lines open first, and then there is room for the strips. */
function jump(s, tall) {
  const L = settings(tall), i = Math.min(2, Math.floor(s.m)), f = s.m - i, a = L[i], b = L[i + 1], up = 1000 * (1 - phase(s.pan, 0.05, 0.5)), lead = lerp(S, s.lead, phase(s.open, 0, 0.5)), y = (n) => PY + up + n * lead;
  return { a, b, f, y, lead, F: flight([lerp(a.hops[0].at(-1), b.hops[0].at(-1), f), y(FROM) - MIDX], [lerp(a.hops[1][0], b.hops[1][0], f), y(TO) - MIDX]), edge: lerp(a.m, b.m, f) };
}
const within = (s, env) => { const { F, lead } = jump(s, env?.tall); return F.ry > lead - 19 ? "three lines are" : "one line is"; };
// ---- The strips as they lie between printed lines: as thick as the leading is more than the type
const LEFT = [40, 18, 54, 24, 12, 30, 96, 20, 60, 34, 16];
// ---- A newspaper to the left of the page: three narrow columns, set tight
const COL = 1150, GUT = 120, NX = -6280, NLEAD = 104, colX = (i) => NX + 170 + i * (COL + GUT), EDGE = colX(2) + COL + 170, column = (text) => setBlock(text, { measure: COL, justify: 1, lead: NLEAD }), STORY = column(NEWS), HALF = Math.ceil(STORY.length / 2);
const COLS = [column(TEXT).slice(0, HALF), STORY.slice(0, HALF), STORY.slice(HALF)], HEADS = [[0, COL, ["How the eye", "gets home"]], [1, 2 * COL + GUT, ["Missing cat found", "among the capitals"]]].map(([c, w, rows]) => { const size = (100 * w) / Math.max(...rows.map((t) => setLine(t).w)); return { x: colX(c), w, size, rows: rows.map((t) => setLine(t, { size })) }; });
const HOPS = [FROM, TO].map((n) => landings(COLS[2][n]).map((q) => colX(2) + q.x)), rowY = (n) => PY + n * NLEAD, HOME = flight([HOPS[0].at(-1), rowY(FROM) - MIDX], [HOPS[1][0], rowY(TO) - MIDX]);
// ---- The metal: ten lines and the strips between them, x along the lines, y from line to line, seen from the end
const T = 34, ROWS = 11, H = BODY.tall * S, UP = BODY.up * S;
const OUT = [330, 120, 370, 250, 60, 430, 190, 560, 90, 380, 0], RED = Object.fromEntries(range(90, (i) => [i, 1]));

export default {
  ask: "Why do lines of text need space between them?",
  live: true, still: 1.62,
  opening: { yaw: 52, pitch: 34, out: 0, pan: 0, lead: 150, open: 0, strip: 0, m: 3, eye: 0, patch: 0 },
  frame: [-760, -640, 1560, 900], tall: [-560, -640, 900, 940],
  title: { set: { out: 1 }, frame: [-900, -560, 1500, 860], tall: [-640, -640, 900, 1000], room: [0, 0, 1, 1] },
  beats: [
    { say: "To keep lines of metal type apart, printers slid strips of lead between them. The space is still called leading, and it rhymes with wedding.", at: "br", set: { yaw: 66, pitch: 25 }, frame: [-520, -250, 660, 330], tall: [-440, -330, 480, 470] },
    { say: "Slide the strips out and the lines close up. At the end of each line your eye has to jump all the way back and find the next one.", at: "tl", flood: "paper", set: { pan: 1, eye: 1 }, frame: [-90, PY - 110, 2780, 1080], tall: [-90, PY - 110, 2130, 3500] },
    { say: "It never lands in exactly the same place, and a long jump misses by more. Packed this tight, three lines lie inside the patch where it may land.", at: "l", flood: "paper", set: { pan: 1, eye: 1, patch: 1 }, frame: [-200, PY + 10, 1000, 540], tall: [-70, PY - 60, 700, 720] },
    { say: "Slide the strips back in, and only one line is in reach.", size: "l", at: "l", flood: "paper", set: { pan: 1, eye: 1, patch: 1, open: 1, strip: 1 }, frame: [-210, PY + 40, 1150, 740], tall: [-130, PY - 60, 860, 900] },
    { say: "A newspaper can pack its lines tight. Its columns are narrow, so the jump home is short and the miss is small.", at: "r", flood: "paper", set: { pan: 1, eye: 1, patch: 1, open: 1, strip: 1 }, frame: [EDGE - 2860, PY - 1110, 2900, 2900], tall: [colX(2) - 130, PY - 1000, 1440, 2350], room: [0, 0, 0.63, 1] },
    { say: "On paper the strips leave white, and the white is there for the jump home. The longer the line, the bigger the miss, and the more white your eye needs to land on the right one.", at: "tl", flood: "paper", set: { pan: 1, eye: 1, patch: 1, open: 1 }, frame: [-120, PY - 120, 2810, 1080], tall: [-120, PY - 110, 2160, 3500] },
  ],
  play: { say: "Find the thinnest strip that keeps the red to one line. Then pull in the right edge, and find it again.", at: "tl", flood: "paper", set: { strip: 1, lead: 160 }, frame: [-150, PY - 120, 2960, 1180], tall: [-150, PY - 110, 2260, 3500], low: { frame: [-150, PY - 120, 2960, 1560] } },
  handles: [
    { key: "lead", min: 102, max: 200, label: "Thickness of the strips between the lines", value: (s, env) => `The strips are ${Math.round(s.lead - S)} percent of the type size thick, and ${within(s, env)} within reach`, from: 7, at: (s, env) => { const j = jump(s, env.tall); return [-LEFT[6] + 34, j.y(6) + DN + (j.lead - S) / 2]; } },
    { key: "m", min: 0, max: 3, step: 1, glide: true, label: "Length of the lines", value: (s, env) => `Lines of about ${Math.round(jump(s, env.tall).edge / 38)} letters, and ${within(s, env)} within reach`, from: 7, at: (s, env) => { const j = jump(s, env.tall); return [j.edge + 60, j.y(0) - MIDX]; } },
  ],
  strip: [0, 3, 4, 5],
  draw(g, s, env) {
    const { look, view, px, t, tall } = env, red = look.vermilion;
    if (s.pan > 0) g.flood(alpha(look.paper, s.pan));
    // ---- metal, until the page has gone past it
    if (s.pan < 0.99) { // the strips go, the lines close up, and the block slides away over the top
      const k = phase(s.pan, 0, 0.55), w = space(g, { yaw: lerp(s.yaw, 0, k), pitch: lerp(s.pitch, 90, k), at: [0, 330 * phase(s.pan, 0.06, 0.4) - 3300 * easeIn(phase(s.pan, 0.46, 1))] }), end = ROWS - 1, open = T * (1 - phase(s.pan, 0.34, 0.56)), rows = range(ROWS, (n) => ({ line: DESK[3].b[n], x: 0, y: UP + n * (S + open) })), far = rows[end].y + DN, go = 6400 * easeIn(phase(s.pan, 0, 0.4));
      const strips = range(ROWS, (n) => ({ x0: -OUT[n] * s.out - go, x1: 2600 - go, t: n === end || go > 6300 ? 0 : T, h: 70, color: mix(look.lead, look.steel, 0.55) }));
      cast(w, look, [corners(0, 0, 2600, far, H * 0.88), ...strips.slice(0, end).map((q, n) => q.x0 < -1 && q.t && corners(q.x0, rows[n].y + DN, Math.min(1, q.x1), rows[n].y + DN + T, 70)).filter(Boolean)], { strength: 0.24 });
      bed(w, look, rows, { strips, layer: 1, hot: (n) => (n === 1 ? Object.fromEntries(Object.keys(RED).map((i) => [i, red])) : null) });
      w.done();
    }
    if (s.pan < 0.05) return;
    if (s.pan > 0.9 && view[0] < EDGE + 200) newspaper(g, look, s, view, t, px);
    if (view[2] < -330) return;
    // ---- the page
    const J = jump(s, tall), { a, b, f, y, F } = J, u = phase(s.patch, 0, 0.92), drawn = phase(s.eye, 0.5, 1);
    patch(g, F, u, look.paper, red, () => {
      const T = J.lead - S, laid = []; if (T < 0.8 || s.strip < 0.001) return laid;
      for (let n = 0; n < Math.round(lerp(a.b.length, b.b.length, f)) - 1; n++) {
        const y0 = y(n) + DN, q = (n * 3) % 4, k = phase(s.strip, 0.4 + 0.05 * q, 0.82 + 0.06 * q); if (y0 > view[3] + 20) break; if (y0 + T < view[1] - 20 || k <= 0) continue;
        const off = (1 - k) * Math.max(0, view[2] + 160), x0 = off - LEFT[n % 11], x1 = off + J.edge + 40 + OUT[(n * 5) % 11] * 0.25; if (x0 > view[2]) continue;
        bar(g, look, x0, y0, x1, T, n); laid.push([[x0, y0], [x1, y0], [x1, y0 + T], [x0, y0 + T]]);
      }
      return laid;
    });
    if (drawn > 0) g.line([F.from, spot(F, drawn)], { stroke: red, width: 2.4, cap: "round" }); // the jump lies under the letters
    const quiet = mix(look.ink, look.paper, 0.42 * s.eye);
    const wide = J.edge, moving = f > 0.001 && f < 0.999, one = (q, x, n) => {
      const yy = y(n); if (yy < view[1] - 40 || yy - 80 > view[3] || x > view[2] || x + q.w.w < view[0]) return;
      const k = reach(F, u, x, q.w.w, yy);
      ink(g, look, { ...q.l, words: [q.w] }, [x - q.w.x, yy], { fill: mix(n === FROM || n === TO ? look.ink : quiet, red, k) });
    }, text = () => a.words.forEach((q, i) => {
      const at = ribbon(a, b, i, f) + 1e-6, n = Math.floor(at / wide), x = at - n * wide; one(q, x, n); if (moving && x + q.w.w > wide) one(q, x - wide, n + 1);
    });
    if (moving) g.with({ clip: [[-3, view[1] - 50], [wide + 3, view[1] - 50], [wide + 3, view[3] + 50], [-3, view[3] + 50]] }, text); else text();
    if (s.eye > 0) { const L = settings(tall)[Math.round(s.m)], still = clamp(1 - 9 * Math.abs(s.m - Math.round(s.m))); eye(g, look, L.hops, [y(FROM) - MIDX, y(TO) - MIDX], t, still * drawn, px); }
  },
  notes: {
    answer: "At the end of a line the eye jumps back and must land on the start of the next line. The jump is long and nearly flat, and it never lands in exactly the same place. Leading, or line spacing, puts enough white between the lines that only one of them is within reach. Longer lines need more of it.",
    meet: [["Newspapers", "Narrow columns make short jumps, so the lines can be set close together and more news fits on the page."], ["Double-spaced essays", "The extra room is for the teacher's pen. For reading alone it is more than the eye needs."], ["Web pages", "Accessibility rules ask that a page still works when a reader sets the lines one and a half times the type size apart."], ["A finger on the page", "Children who are learning to read slide a finger down the lines. It gives the eye something to aim at. How far a reader misses varies, and the red patch here is an estimate."]],
    number: ["3°", "The slope of the eye's jump home on a line of 60 letters with ordinary leading. It is so nearly flat that a small miss up or down finds the wrong line."],
    wrong: ["Leading is the empty strip between two lines.", "In metal it was. Today it is measured from one baseline to the next, so it counts the height of the letters too. Ten point type on twelve point leading leaves two points of extra white."],
    about: { name: "Leading", wiki: "https://en.wikipedia.org/wiki/Leading" }, see: ["typography/measure", "typography/tracking", "optics/blind-spot"],
  },
};

const spot = (F, u) => [lerp(F.from[0], F.to[0], u), lerp(F.from[1], F.to[1], u)];
/** Where the eye may land, wider the farther it has come. over() draws what lies on the paper there and says where, so that the red shows on it as well. */
function patch(g, F, u, ground, red, over) {
  const p = spot(F, u), n = [-Math.sin(F.turn) * F.ry * u, Math.cos(F.turn) * F.ry * u], cone = () => g.poly([F.from, [p[0] + n[0], p[1] + n[1]], [p[0] - n[0], p[1] - n[1]]], { fill: g.linear(F.from, p, [[0, alpha(red, 0.05)], [1, alpha(red, 0.15)]]) }), oval = (o) => g.ellipse(p, F.rx * u, F.ry * u, o, F.turn), on = u > 0.01;
  if (on) { cone(); oval({ fill: mix(ground, red, 0.2) }); }
  const laid = over?.() ?? []; if (!on) return;
  if (laid.length) g.with({ clip: laid }, () => { // cone and patch in one shape, so that no seam shows on the metal
    const c = Math.cos(F.turn), e = Math.sin(F.turn), far = range(25, (i) => { const v = Math.PI * (0.5 + i / 24), x = F.rx * u * Math.cos(v), y = F.ry * u * Math.sin(v); return [p[0] + x * c - y * e, p[1] + x * e + y * c]; });
    g.poly([F.from, ...far], { fill: g.linear(F.from, p, [[0, alpha(red, 0.05)], [0.85, alpha(red, 0.16)], [1, alpha(red, 0.24)]]) });
  });
  oval({ stroke: red, width: 1.6 });
}
/** How firmly a word lies inside the patch: 0 outside, 1 inside. */
function reach(F, u, x, w, y) {
  const p = spot(F, u), c = Math.cos(-F.turn), n = Math.sin(-F.turn); if (u < 0.01 || Math.abs(y - p[1]) > F.ry + 60) return 0; let best = 9;
  for (const q of [0, 0.25, 0.5, 0.75, 1]) for (const v of [-38, -MIDX, -2]) { const dx = x + w * q - p[0], dy = y + v - p[1]; best = Math.min(best, Math.hypot((dx * c - dy * n) / (F.rx * u + 1), (dx * n + dy * c) / (F.ry * u + 1))); }
  return clamp((1.02 - best) / 0.09);
}
/** The eye: it hops along one line, jumps home, and starts on the next. hops: where it stops on each of the two lines. */
function eye(g, look, hops, ys, t, live, px) {
  if (live <= 0) return; const pts = hops.flatMap((row, n) => row.map((x) => [x, ys[n]])), home = hops[0].length, HOP = 0.16, one = HOP + 0.3, now = mod(t, pts.length * one), i = Math.floor(now / one), v = smooth((now - i * one - 0.3) / HOP);
  const at = (i, v) => { const A = pts[i], B = pts[Math.min(i + 1, pts.length - 1)]; return [lerp(A[0], B[0], v), lerp(A[1], B[1], v) - 4 * v * (1 - v) * (i === home - 1 ? 0 : 58)]; };
  for (let j = 0; j < pts.length - 1; j++) if (j !== home - 1) g.line(range(15, (e) => at(j, e / 14)), { stroke: look.vermilion, width: 1.3, dash: [2, 5], alpha: live * 0.75, cap: "round" });
  const size = Math.max(11, 3.4 * px) * 1.75 * clamp(now * 5) * clamp((pts.length * one - now) * 5); if (size > 0.1) g.circle(at(i, v), size, { fill: look.vermilion, stroke: look.paper, width: 2.2, alpha: live });
}
/** A strip of lead lying flat, seen from above. */
function bar(g, look, x0, y0, x1, T, n) {
  const c = mix(look.lead, look.steel, 0.35), w = x1 - x0; if (T > 5) g.rect(x0 + 6, y0 + 6, w, T, { fill: look.shadow, alpha: 0.2 });
  g.rect(x0, y0, w, T, { fill: g.linear([0, y0], [0, y0 + T], [[0, shade(c, 0.5)], [0.14, shade(c, 0.24)], [0.32, shade(c, 0.05)], [0.86, shade(c, -0.05)], [1, shade(c, -0.26)]]), stroke: T / g.px > 5 ? look.edge : shade(c, -0.4), width: clamp(T / g.px / 9, 0.4, 1) });
  if (T > 14) g.line(range(9, (i) => { const x = x0 + w * hash(i, n + 40), y = y0 + T * (0.25 + 0.55 * hash(i, n + 41)); return [[x, y], [Math.min(x1 - 4, x + 30 + 90 * hash(i, n + 42)), y + 1.5]]; }), { stroke: shade(c, -0.34), width: 0.7, alpha: 0.45 });
}
/** The newspaper: its right half, with the eye at work in the last column. */
function newspaper(g, look, s, view, t, px) {
  const news = mix(look.paper, look.lead, 0.1), red = look.vermilion, end = PY + HALF * NLEAD + 260, top = PY - 1500, quiet = mix(look.ink, news, 0.36), base = PY - 250, big = HEADS[1].size, roof = base - big * 1.8;
  sheet(g, look, NX, top, EDGE - NX, end - top, { fill: news, lift: 0 });
  g.rect(colX(0), roof - 26, EDGE - 170 - colX(0), 13, { fill: look.ink }).line([[colX(0), roof - 2], [EDGE - 170, roof - 2]], { stroke: look.ink, width: 1.1 });
  for (const h of HEADS) h.rows.forEach((l, n) => ink(g, look, l, [h.x + (h.w - l.w) / 2, base - (1 - n) * h.size * 0.98]));
  for (const h of HEADS) g.line([[h.x + h.w / 2 - 150, PY - 140], [h.x + h.w / 2 + 150, PY - 140]], { stroke: look.ink, width: 1.2 });
  g.line([[[colX(1) - GUT / 2, roof + 60], [colX(1) - GUT / 2, end - 200]], [[colX(2) - GUT / 2, PY - 80], [colX(2) - GUT / 2, end - 200]]], { stroke: look.ink, width: 0.9, alpha: 0.7 });
  patch(g, HOME, s.patch, news, red); g.line([HOME.from, HOME.to], { stroke: red, width: 2.4, cap: "round" });
  COLS.forEach((rows, c) => rows.forEach((l, n) => { const y = rowY(n), x = colX(c); if (y < view[1] - 40 || y - 80 > view[3] || x > view[2] || x + COL < view[0]) return; const here = c === 2 && (n === FROM || n === TO); ink(g, look, l, [x, y], { fill: (w) => mix(here ? look.ink : quiet, red, c === 2 ? reach(HOME, s.patch, x + w.x, w.w, y) : 0) }); }));
  eye(g, look, HOPS, [rowY(FROM) - MIDX, rowY(TO) - MIDX], t, 1, px);
}
