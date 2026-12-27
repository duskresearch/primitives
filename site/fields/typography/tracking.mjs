import { clamp, easeIn, lerp, phase, range, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { glyph, outline, pencil, print, setLine } from "./parts.mjs";

// One line, "modern art", set nine times over. Each row has a little more tracking than the row under it,
// so every gap grows by an equal step from row to row, and the white between two letters opens up the page like a blade.
// Blue is always that white. All rows end at x = 0. Row 0 is the one the story follows.
const TEXT = "modern art", S = 100, ROWS = 9, TOP = ROWS - 1, R = 4, N = 5, ADV = [...TEXT].map((c) => glyph(c).adv), LAST = TEXT.length - 1, WIDE = ADV.reduce((a, b) => a + b, 0);
const SHAPE = Object.fromEntries([...new Set(TEXT)].map((c) => [c, outline(c, [0, 0], S)]));
const pitch = (tall) => (tall ? 100 : 80);    // from row to row
/** Where each letter of the line starts, ending at x = 0, for a tracking t in parts of the size. */
const starts = (t) => { let x = -(WIDE + LAST * t) * S; return ADV.map((a) => { const at = x; x += (a + t) * S; return at; }); };
const inkEnd = (i, xs) => xs[i] + glyph(TEXT[i]).box[2] * S, inkStart = (i, xs) => xs[i] + glyph(TEXT[i]).box[0] * S;
// the white between the two words, and the mean white between two letters, as seen
const GAPS = [0, 1, 2, 3, 4, 7, 8], outer = (xs) => [inkEnd(5, xs), inkStart(7, xs)], mean = (xs) => GAPS.reduce((sum, i) => sum + inkStart(i + 1, xs) - inkEnd(i, xs), 0) / GAPS.length;

// ---- The small print. It is eleven units tall, and the line from the fan lands in the middle of it.
const TINY = 11, GAP = 15.4, GAIN = 0.37, MAG = 8;     // GAIN: how far ink spreads past an edge, the same at every size
const SMALL = ["A label on a museum wall is read from two steps", "away. At that distance its letters are tiny, and", "the white between them is a very fine thread.", "Print the two words modern art this small and", "the ink creeps in from both sides until some of", "the letters touch. A little more space after each", "one lets the white of the paper through again."], PRE = 20, HOME = [-150, 70];
const small = (t) => { const pre = setLine(SMALL[3], { size: TINY, track: t }).glyphs[PRE + N].x; return SMALL.map((text, n) => ({ n, x: HOME[0] - pre, y: HOME[1] + (n - 3) * GAP, line: setLine(text, { size: TINY, track: t }) })); };
const fanTop = (s, tall) => (tall ? lerp(-0.085, s.top, 0.52) : s.top);   // a narrower fan on a phone
const rowTrack = (s, n, tall) => lerp(s.tr, fanTop(s, tall), n / TOP);
/** The left edge of the fan, where the two grips sit. */
const side = (s, n, tall) => [lerp(starts(rowTrack(s, 0, tall))[0], starts(rowTrack(s, TOP, tall))[0], n / TOP) - 20, -n * pitch(tall) - 22];
const spoken = (t) => `${Math.abs(Math.round(t * 100))} percent of the type size ${t < 0 ? "taken from" : "added to"} every gap. ${t < -0.03 ? "The r and n touch, and modern reads as modem" : t > 0.25 ? "The two words fall apart into letters" : "It reads as modern art"}`;

export default {
  ask: "How much space should go between letters?",
  opening: { tr: -0.085, top: 0.42, lift: 0, gone: 0, rays: 0, marks: 0, twin: 0, mate: 0, pair: 0, small: 0, lens: 0, st: 0, head: 0, edge: 0 },
  frame: [-715, -556, 720, 570], tall: [-611, -880, 618, 900],
  title: { set: { gone: 1 }, room: [0.215, 0.1, 0.935, 0.985] },
  beats: [
    { say: "Between every two letters stands a sliver of white. It keeps each letter from touching the next.", at: "bl", set: { tr: 0, lift: 1, marks: 1 }, frame: [-460, -112, 480, 160], tall: [-326, -100, 150, 130] },
    { say: "Squeeze the line, and modern turns into modem.", size: "l", at: "tl", room: [0, 0.26, 1, 1], set: { lift: 1, twin: 1 }, frame: [-382, -80, 322, 104], tall: [-452, -350, 372, 390] },
    { say: "Going up, each line gets one more equal step of white after every letter. Opening all the gaps together like this is tracking.", at: "bl", room: [0.33, 0.1, 0.955, 0.985], set: { tr: 0, top: 0.39, rays: 1 }, frame: [-800, -716, 806, 736], tall: [-597, -880, 604, 900] },
    { say: "Go too far and the words fall apart. The white between them was six and a half letter gaps wide. Now it is a little over two.", at: "tl", room: [0.02, 0.22, 0.98, 0.98], set: { tr: 0.62, top: 0.9, lift: 1, marks: 1, pair: 1, mate: 1 }, frame: [-1012, -290, 1022, 330], tall: [-452, -345, 460, 390] },
    { say: "Print the line small. Ink creeps a hair past every edge, whatever the size, and here that hair is enough to close a gap.", at: "tl", room: [0, 0.17, 1, 1], set: { tr: 0, lift: 1, small: 1, lens: 1 }, frame: [-330, -10, 360, 164], tall: [-235, -20, 170, 180] },
    { say: "Put a little space after every letter and the white comes back.", at: "tl", room: [0, 0.17, 1, 1], set: { tr: 0, lift: 1, small: 1, lens: 1, st: 0.075 }, frame: [-224, -3, 148, 136], tall: [-219, 0, 138, 150] },
    { say: "Small type gets a little more white, and large type a little less. Letters need enough to stay apart, and far less than the gap between words, or the words break up.", at: "bl", room: [0.03, 0.1, 0.97, 0.81], set: { tr: 0, lift: 1, small: 1, lens: 1, st: 0.075, head: 1 }, frame: [-440, -100, 460, 238], tall: [-282, -112, 262, 262] },
  ],
  play: { say: "Pull either end of the fan. Find the line where modern turns into modem, and the one where the words fall apart.", at: "bl", room: [0.196, 0.1, 0.955, 0.975], set: { tr: -0.085, top: 0.5, rays: 1, lift: 0, small: 0, lens: 0, st: 0, head: 0, edge: 1 }, frame: [-1024, -722, 1030, 742], tall: [-722, -880, 730, 900] },
  handles: [
    { key: "top", min: -0.085, max: 0.6, label: "Tracking of the top line", value: (s, env) => spoken(rowTrack(s, TOP, env?.tall)), from: 8, at: (s, env) => side(s, TOP, env.tall) },
    { key: "tr", min: -0.1, max: 0.17, label: "Tracking of the bottom line", value: (s) => spoken(s.tr), from: 8, at: (s, env) => side(s, 0, env.tall) },
  ],
  strip: [0, 2, 4, 6],
  draw(g, s, env) {
    const { look, view, px, tall } = env, P = pitch(tall), seen = (x, w, y, h) => x + w > view[0] && x < view[2] && y + h > view[1] && y < view[3];
    // Row 1 has two more parts to play: the normal line to compare with (mate), and the headline over the small print (head).
    const head = phase(s.head, 0.05, 0.92), kept = tall ? Math.max(s.mate, s.twin) : s.mate, mate = s.lift < 1 ? phase(kept, 0.5, 1) : phase(kept, 0, 0.5), gone = tall ? 0 : s.gone;
    const X = range(ROWS, (n) => starts(n === 1 ? lerp(lerp(rowTrack(s, n, tall), 0, mate), -0.025, head) : rowTrack(s, n, tall)));
    const Y = range(ROWS, (n) => (n === 1 ? lerp(lerp(-P, tall ? -260 : -210, mate), -26, head) : -n * P) - (n > 6 ? 300 * gone : 0) - (n ? 1500 * easeIn(clamp(s.lift * 1.7 - 0.7 * (1 - n / TOP))) * (n === 1 ? (1 - head) * (1 - clamp(kept * 2.5)) : 1) : 0));
    // the white between the letters, opening from the bottom row up
    if (s.rays > 0) for (let i = 0; i < LAST; i++) if (i !== 6) blade(g, look, i, X, P, clamp(s.rays * (1 - clamp(s.pair * 1.6)) * 1.8 - 0.09 * (LAST - i)));
    if (s.edge > 0) { const a = side(s, -0.4, tall), b = side(s, TOP + 0.6, tall); pencil(g, look, a, [lerp(a[0], b[0], s.edge), lerp(a[1], b[1], s.edge)], { width: 1.8 }); }
    // the rows of the fan
    const inked = (i) => (i === R || i === N ? look.vermilion : look.ink);
    for (let n = TOP; n >= 1; n--) if (Y[n] + 20 > view[1]) [...TEXT].forEach((c, i) => { if (c === " " || !seen(X[n][i] - 5, 95, Y[n] - 72, 80)) return; if (n === 1 && S / px > 92) print(g, look, c, [X[n][i], Y[n]], S, { fill: inked(i) }); else g.with({ at: [X[n][i], Y[n]] }, () => g.poly(SHAPE[c], { fill: inked(i) })); });
    // ---- the small print, and the line that shrinks into it
    const z = phase(s.small, 0, 0.72), lines = z > 0 ? small(s.st) : null, size = lerp(S, TINY, z);
    if (z < 1) {
      const q = lines?.[3].line.glyphs, x3 = lines?.[3].x;
      [...TEXT].forEach((c, i) => { if (c === " ") return; const x = z ? lerp(X[0][i], x3 + q[PRE + i].x, z) : X[0][i], y = lerp(0, HOME[1], z), fill = inked(i); if (!seen(x - 5, size, y - size, size * 1.3)) return; if (size / px > 150) print(g, look, c, [x, y], size, { fill }); else g.poly(outline(c, [x, y], size), { fill, stroke: fill, thick: GAIN * 2 }); });
    }
    const letters = (mag, F, inside) => { // the paragraph, or what a lens at F shows of it. Its lines come in from both sides, and the fourth makes room for the two words
      for (const { n, x, y, line } of lines) for (const q of line.glyphs) {
        if (q.ch === " ") continue; const its = n === 3 && q.i >= PRE && q.i < PRE + 10; if (its && z < 1) continue;
        const from = n === 3 ? (q.i < PRE ? -1 : 1) : n % 2 ? 1 : -1, away = its ? 0 : 1 - phase(s.small, 0.24 + 0.05 * n, 0.66 + 0.05 * n), gx = x + q.x + from * (view[2] - view[0]) * away, p = [F[0] + (gx - F[0]) * mag, F[1] + (y - F[1]) * mag]; if (!inside(p, TINY * mag)) continue;
        const fill = its && (q.i === PRE + R || q.i === PRE + N) ? look.vermilion : look.ink; g.poly(outline(q.ch, p, TINY * mag), { fill, stroke: fill, thick: GAIN * 2 * mag, join: "round" });
      }
    };
    if (z > 0) letters(1, [0, 0], (p, k) => seen(p[0], k, p[1] - k, k * 1.3));
    // ---- the gaps of one line, and how many of them fit between its two words
    const down = phase(s.pair, 0.3, 0.8), clear = 1 - clamp(s.small * 6); // to count them, they hang under the line
    if (s.marks > 0) for (const i of GAPS) slab(g, look, inkEnd(i, X[0]), inkStart(i + 1, X[0]), 0, phase(s.marks, 0.3 + 0.055 * i, 0.54 + 0.055 * i) * clear, down);
    if (s.pair > 0) for (const [n, late] of [[1, 0], [0, 0.12]]) {
      if (n) for (const i of GAPS) slab(g, look, inkEnd(i, X[1]), inkStart(i + 1, X[1]), Y[1], phase(s.pair, 0.6 + 0.02 * i, 0.8 + 0.02 * i) * clear, 1);
      const [a, b] = outer(X[n]), one = mean(X[n]); if (one > 1) for (let k = 0; k * one < b - a; k++) slab(g, look, a + k * one, Math.min(b, a + (k + 1) * one), Y[n], phase(s.pair, 0.6 + late + 0.02 * k, 0.78 + late + 0.01 * k) * clear, 1, k % 2 ? 0.26 : 0.6);
    }
    // ---- the loupe
    if (s.lens > 0) {
      const u = phase(s.lens, 0.25, 0.96), F = [HOME[0] + 0.4 + 330 * (1 - u), HOME[1] - 2.6 + 190 * (1 - u) ** 1.4], r = 56;
      loupe(g, look, F, r, () => letters(MAG, F, (p, k) => Math.abs(p[0] + k * 0.3 - F[0]) < r + k * 0.6 && Math.abs(p[1] - k * 0.3 - F[1]) < r + k * 0.6));
    }
  },
  notes: {
    answer: "In text like this, enough to keep the letters from running together, and much less than the gap between words. A word holds together because its letters sit closer to each other than to the next word. Small type needs a little extra, because spreading ink closes its thin gaps first. Setting this for a whole line is called tracking.",
    meet: [["Maps", "The name of a sea or a desert is often stretched out letter by letter, so the word reaches across the whole area it names."], ["Old German books", "Blackletter type had no italic. To stress a word, printers put extra space between its letters."], ["Eye charts", "The charts made for the most exact eye tests leave a full letter's width between letters. Closer neighbors make each letter harder to name."], ["Signs in capitals", "A font spaces its capitals to stand beside small letters. In a row of their own they look cramped, so designers open them up."]],
    number: ["5 to 10%", "The extra space designers often add between capitals, as a share of the type size. On capitals 2 centimeters tall, that is about 1.5 to 3 millimeters."],
    wrong: ["Tracking and kerning are the same thing.", "Tracking changes every gap in a line by one equal amount. Kerning changes the gap between one particular pair."],
    about: { name: "Letter spacing", wiki: "https://en.wikipedia.org/wiki/Letter_spacing" }, see: ["typography/kerning", "typography/leading"],
  },
};

/** The white after letter i, from the bottom row to as far up as u says. Where two letters touch there is none. */
function blade(g, look, i, X, P, u) {
  if (u <= 0) return;
  const j = i === 5 ? 7 : i + 1, a = [inkEnd(i, X[0]), inkEnd(i, X[TOP])], b = [inkStart(j, X[0]), inkStart(j, X[TOP])], at = (e, n) => [lerp(e[0], e[1], n / TOP), -n * P - 22];
  const g0 = b[0] - a[0], g8 = b[1] - a[1], gap = (n) => lerp(g0, g8, n / TOP), none = (-g0 * TOP) / (g8 - g0 || 1e-9);
  let n0 = -36 / P, n1 = lerp(n0, TOP + 50 / P, u); if (gap(n0) <= 0 && gap(n1) <= 0) return;
  if (gap(n0) < 0) n0 = none; if (gap(n1) < 0) n1 = none; if (n1 <= n0) return;
  g.poly([at(a, n0), at(b, n0), at(b, n1), at(a, n1)], { fill: alpha(look.pencil, i === 5 ? 0.16 : 0.34) });
  g.line([[at(a, n0), at(a, n1)], [at(b, n0), at(b, n1)]], { stroke: look.pencil, width: 1, alpha: 0.7, cap: "butt" });
}
/** One gap of a line whose baseline is at y, filled in with blue. down lowers it from between the letters to under the line. */
function slab(g, look, a, b, y, u, down = 0, k = 0.55) {
  if (u <= 0 || b <= a) return;
  const y0 = y + lerp(-44 * u, 11, down), y1 = y + lerp(14 * u, 11 + 24 * u, down);
  g.rect(a, y0, b - a, y1 - y0, { fill: alpha(look.pencil, k) }).line([[[a, y1], [a, y0]], [[b, y1], [b, y0]]], { stroke: look.pencil, width: 1, cap: "butt" });
}
/** A brass loupe lying on the page. inside() draws what the glass shows. */
function loupe(g, look, c, r, inside) {
  const o = r + 9.5, at = (k, a) => [c[0] + k * Math.cos(a), c[1] + k * Math.sin(a)];
  for (let i = 4; i > 0; i--) g.circle([c[0] + 4.5, c[1] + 5.5], o + i * 1.3, { fill: look.shadow, alpha: 0.075 });
  g.circle(c, o, { fill: g.linear(at(o, -2.36), at(o, 0.78), [[0, shade(look.brass, 0.5)], [0.35, look.brass], [1, shade(look.brass, -0.38)]]), stroke: look.edge, width: 1.4 });
  g.line(range(150, (i) => { const a = (i / 150) * TAU; return [at(o - 2.4, a), at(o - 0.4, a)]; }), { stroke: shade(look.brass, -0.55), width: 0.9, alpha: 0.7 });
  g.circle(c, o - 2.7, { stroke: shade(look.brass, -0.45), width: 0.9 });
  g.arc(c, o - 3.4, -2.9, -1.7, { stroke: shade(look.brass, 0.8), width: 1.6, alpha: 0.9, cap: "round" });
  g.with({ clip: range(97, (i) => at(r, (i / 96) * TAU)) }, () => { g.circle(c, r + 1, { fill: look.paper }); inside(); g.circle(c, r, { fill: g.radial(c, r, [[0, alpha(look.pencil, 0)], [0.8, alpha(look.pencil, 0.03)], [1, alpha(look.pencil, 0.22)]]) }); g.circle([c[0] + 1.4, c[1] + 1.8], r + 1.4, { stroke: look.shadow, thick: 3.4, alpha: 0.28 }); g.arc(c, r - 4.5, -2.8, -1.95, { stroke: mix(look.paper, look.pencil, 0.08), thick: 3, alpha: 0.95, cap: "round" }).arc(c, r - 4.5, -1.82, -1.7, { stroke: look.paper, thick: 3, alpha: 0.9, cap: "round" }); });
  g.circle(c, r, { stroke: look.edge, width: 1.3 });
  [..."8×"].forEach((ch, i) => { const a = Math.PI / 2 - (i - 0.5) * 0.046; g.with({ at: at(r + 3.5, a), rot: a - Math.PI / 2 }, () => g.type(ch, [0, 1.3], 3.9, { weight: 600, fill: shade(look.brass, -0.65), anchor: "middle" })); });
}
