import { clamp, hash, lerp, phase, range, ring, smooth, through, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { bird, even, moon, ribbon, word } from "./parts.mjs";

// One line of words. Every ending is a pale piece, and a red cord ties together the endings that match.
// k says which line is on the page: 0 the bird sings, 1 the birds sing, 2 los pájaros rojos cantan, 3 el pájaro de la luna roja.
const S = 56, H = 75, GAP = 9, STRIP = 74, ENDS = ["a", "o", "os", "as"];
const WIDE = { a: 406, "á": 406, b: 500, c: 412, d: 510, e: 420, g: 460, h: 520, i: 250, j: 240, l: 245, n: 525, o: 505, p: 505, r: 350, s: 360, t: 310, u: 515, T: 640 };
const typed = (t) => ([...t].reduce((a, c) => a + (WIDE[c] ?? 480), 0) / 1000) * S;
/** A word as cut pieces: "pájar|os" is a stem and its ending. */
const cut = (text) => { const q = text.split("|"); let x = 0; return q.map((t, i) => { const l = i ? 11 : 17, r = i < q.length - 1 ? 7 : i ? 13 : 17, w = typed(t) + l + r, out = { t, x, w, mid: x + l + typed(t) / 2, end: i > 0 }; x += w; return out; }); };
const span = (text) => cut(text).reduce((a, p) => a + p.w, 0), holeOf = (text) => { const e = cut(text).at(-1); return e.x + e.w / 2; };
const near = (v, i) => smooth(clamp(1 - Math.abs(v - i) * 1.5));

/** Where every word stands for these numbers: left edge, height, and what is written on it. Used by the drawing and by the grip. */
function layout(s, tall) {
  const k = s.k, eng = clamp(k), toEs = clamp(k - 1), go = clamp(k - 2), one = 1 - s.two, night = k > 2;
  const w1 = k <= 2 ? { a: "The", b: "l|os", u: phase(toEs, 0, 0.6) } : { a: "l|os", b: "el", u: phase(one, 0, 0.6) };
  const w2 = k < 1 ? { a: "bird", grow: phase(eng, 0.25, 0.75) } : k <= 2 ? { a: "bird|s", b: "pájar|os", u: phase(toEs, 0.15, 0.75) } : { a: "pájar|os", b: "pájar|o", u: phase(one, 0.15, 0.75) };
  const verb = k < 1 ? { a: "sing", grow: 1 - phase(eng, 0.25, 0.75) } : { a: "sing", b: "cant|an", u: phase(toEs, 0.35, 0.95) };
  const S1 = span("bird|s") - span("bird") - 10, wide = (q) => (q.grow != null ? span(q.a) + S1 * q.grow : lerp(span(q.a), span(q.b), q.u)), W1 = wide(w1), W2 = wide(w2), WV = wide(verb), WR = span("roj") - 10 + STRIP, room = phase(toEs, 0, 0.55);
  const x2 = W1 + GAP, xa = x2 + W2 + GAP, row = tall ? 150 : 0, from = tall ? 0 : xa;
  const A2 = [from, row], V = [from + (WR + GAP) * room, row], u = phase(go, 0.05, 0.85), late = (a, b) => 1500 * (1 - phase(go, a, b));
  const r1 = tall ? 330 : 0, xd = tall ? 0 : xa, xl = xd + span("de") + GAP, xm = xl + span("l|a") + GAP, A3 = tall ? [268, 434] : [xm + span("lun|a") + GAP, 0];
  return {
    w1: { ...w1, at: [0, 0] }, w2: { ...w2, at: [x2, 0] }, verb: { ...verb, at: [V[0], V[1] + 900 * phase(go, 0, 0.5) ** 1.6] },
    adj: { at: [lerp(A2[0], A3[0], u), lerp(A2[1], A3[1], u) + 150 * Math.sin(Math.PI * u) + 760 * (1 - phase(toEs, 0.1, 0.85))] },
    de: { a: "de", at: [xd + late(0.1, 0.75), r1] }, la: { a: "l|a", at: [xl + late(0.18, 0.85), r1] }, luna: { a: "lun|a", at: [xm + late(0.26, 0.97), r1] },
    moon: tall ? [226, 178] : [xm + 74, -205], night,
  };
}
const stripX = (L) => L.adj.at[0] + span("roj") - 10 + STRIP / 2;

export default {
  ask: "Why do words change their endings to match each other?",
  live: true, still: 0.9,
  opening: { k: 0, two: 0, end: 2, tie: 0, night: 0, sing: 1, strip: 0 },
  frame: [-40, -262, 540, 345], tall: [-56, -345, 428, 590],
  title: { set: { k: 2, two: 1, tie: 1 }, frame: [70, -262, 470, 345], tall: [-38, -345, 448, 640] },
  beats: [
    { say: "One bird sings. The word sings ends in an s.", at: "r", set: {} },
    { say: "A second bird lands, and two words change. Sing loses its s, and birds gains one.", at: "r", set: { k: 1, two: 1 } },
    { say: "In Spanish the whole line joins in. {es:Los pájaros rojos cantan} means the red birds sing, and all four words take a plural ending.", at: "bl", set: { k: 2, two: 1, tie: 1 }, frame: [-20, -262, 740, 365], tall: [-38, -345, 448, 640] },
    { say: "Spanish nouns come in two groups. {es:Pájaro}, bird, goes with o. {es:Luna}, moon, goes with a. This line says the bird of the moon, and the word for red still has no ending.", at: "bl", flood: "night", set: { k: 3, end: -1, night: 1, sing: 0 }, frame: [-20, -325, 800, 400], tall: [-50, -165, 480, 660] },
    { say: "Give it an a. The a ties it to the moon, so the moon is red.", at: "r", flood: "night", set: { k: 3, end: 0, night: 1, sing: 0, tie: 1 }, frame: [400, -325, 380, 460], tall: [60, 74, 380, 480] },
    { say: "Change that one letter to o, and the bird is red.", size: "l", at: "bl", flood: "night", set: { k: 3, end: 1, night: 1, sing: 0, tie: 1 }, frame: [-20, -325, 800, 490], tall: [-70, -165, 500, 690] },
    { say: "Red still stands next to the moon. Its ending reaches past the moon and finds the bird.", at: "bl", flood: "night", set: { k: 3, end: 1, night: 1, sing: 0, tie: 1 }, frame: [330, -70, 440, 225], tall: [60, 40, 380, 500] },
    { say: "Speech comes one word at a time, and words that belong together can land far apart. Matching endings tell the listener which ones to join.", at: "tl", flood: "night", set: { k: 3, end: 2, two: 1, night: 1, sing: 0, tie: 1 }, frame: [-20, -310, 850, 470], tall: [-70, -165, 500, 690] },
  ],
  play: { say: "Slide the strip of endings through the word for red. The color finds a home only when the endings match.", at: "bl", flood: "night", set: { k: 3, end: 0, two: 0, night: 1, sing: 0, tie: 1, strip: 1 }, frame: [-20, -325, 850, 540], room: [0.07, 0.07, 0.93, 0.79], tall: [-70, -165, 510, 880] },
  choices: true, buttons: [{ name: "one", label: "One bird", says: "One bird is left, and its word ends in o", from: 9, lasts: 1.2, set: { two: 0 }, flood: "night" }, { name: "both", label: "Two birds", says: "A second bird lands, and their word ends in os", from: 9, lasts: 1.2, set: { two: 1 }, flood: "night" }],
  handles: [{ key: "end", min: 0, max: 3, step: 1, glide: true, keeps: true, label: "Ending of the word for red: a, o, os or as", value: (s) => { const e = ENDS[Math.round(s.end)], two = s.two > 0.5; return `roj${e}, ${e === "a" ? "the moon is red" : e === "o" && !two ? "the bird is red" : e === "os" && two ? "both birds are red" : "no word has that ending, so nothing is red"}`; }, from: 9, at: (s, env) => { const L = layout(s, env.tall); return [stripX(L) + STRIP / 2, L.adj.at[1] + (s.end - 1.5) * H]; }, drag: (p, s, env) => 1.5 + (p[1] - layout(s, env.tall).adj.at[1]) / H }],
  draw(g, s, env) {
    const { look, tall, t = 0 } = env, L = layout(s, tall), k = s.k, top = -H / 2;
    if (s.night > 0) { g.flood(look.night, { alpha: smooth(s.night) }); for (let i = 0; i < 150; i++) g.circle([-700 + 2100 * hash(i, 1), -760 + 1700 * hash(i, 2)], 0.9 + 2 * hash(i, 3) ** 3, { fill: look.bone, alpha: s.night * (0.25 + 0.6 * hash(i, 4)) }); }
    // which noun the ending matches: the bird, the moon, or nothing
    const wb = k <= 2 ? 1 : near(s.end, 1) * (1 - s.two) + near(s.end, 2) * s.two, wm = k <= 2 ? 0 : near(s.end, 0) * phase(k, 2.75, 3), up = phase(clamp(k - 2), 0.15, 1);
    if (k > 2) dyedMoon(g, look, [L.moon[0] + 460 * (1 - up), L.moon[1] + 1000 * (1 - up)], tall ? 86 : 104, wm);
    // the birds stand on the words
    const kb = tall ? 1.02 : 1.12, x1 = tall ? 78 : 200, x2 = tall ? 246 : 398, away = 1 - s.two, fly = away ** 1.3, open = phase(away, 0.01, 0.2);
    const above = (y, paint) => (tall ? paint() : g.with({ clip: [[-900, -2600], [2600, -2600], [2600, y], [-900, y]] }, paint)); // a tail rests on the words and never dips between two of them
    const leap = (v) => 46 * Math.sin(Math.PI * phase(v, 0.06, 0.84)), hop = leap(k > 2 ? away : clamp(k - 1)), hop2 = k > 2 ? 0 : leap(clamp(k - 1)); // they hop while the words turn over under them
    song(g, look, [x1 + 59 * kb, top - 101 * kb - hop], 1, s.sing, t, tall ? 172 : 128);
    if (away < 1) {
      const at = [x2 + 60 * Math.sin(fly * 5) + 620 * clamp(k - 2) * fly ** 0.8, top + 4 - 1150 * fly - hop2]; song(g, look, [at[0] - 59 * kb, at[1] - 101 * kb], -1, s.sing * phase(s.two, 0.85, 1), t + 1.7, tall ? 172 : 128); // by night it comes in past the moon
      above(top + 1 + 14 * (1 - phase(k, 1.5, 1.95)), () => dyed(g, look, at, lerp(136, 250, open) * kb, wb, (color) => { wing(g, look, at, kb, open, t, shade(color, -0.3)); bird(g, look, at, kb, { flip: true, color, sing: s.sing * phase(s.two, 0.85, 1) }); wing(g, look, [at[0] + 6, at[1] + 8], kb, open, t + 0.03, color); }));
    }
    above(top + 1, () => dyed(g, look, [x1, top + 4 - hop], 136 * kb, wb, (color) => bird(g, look, [x1, top + 4 - hop], kb, { color, sing: s.sing })));
    // the words
    if (k < 3) tile(g, look, L.verb);
    if (k > 2) for (const n of ["luna", "la", "de"]) tile(g, look, L[n]);
    tile(g, look, L.w1); tile(g, look, L.w2);
    if (k > 1) red_(g, look, L.adj.at, s.end, s.strip);
    if (k < 1) { // the s goes from one word to the other
      const u = phase(k, 0.08, 0.92), a = [L.verb.at[0] + span("sing") - 10, L.verb.at[1]], b = [L.w2.at[0] + span("bird") - 10, 0], w = 47;
      const x = lerp(a[0], b[0], u) + w / 2, y = lerp(a[1], b[1], u) + 118 * Math.sin(Math.PI * u); piece(g, look, "s", [x, y], w, Math.sin(Math.PI * u), -0.5 * Math.sin(TWO * u));
    }
    // the cord, from the ending of red to the ending it matches
    const tie = s.tie * phase(k, 1.72, 2), bottom = H / 2 - 9;
    if (tie > 0.002) {
      const w2End = k <= 2 ? holeOf("pájar|os") : lerp(holeOf("pájar|os"), holeOf("pájar|o"), L.w2.u), from = [stripX(L), L.adj.at[1] + (tall ? lerp(8 - H / 2, bottom, phase(k, 2, 2.6)) : bottom)], B = [L.w2.at[0] + w2End, bottom], M = [L.luna.at[0] + holeOf("lun|a"), L.luna.at[1] + bottom], day = tall ? 1 - phase(k, 2, 2.6) : 0;
      const hang = (a, b, sag) => range(41, (i) => { const u = i / 40; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + sag * 4 * u * (1 - u)]; }), route = (q) => { const p = even(through(q, 12), 4); return range(41, (i) => p[Math.round((i / 40) * (p.length - 1))]); };
      const toB = tall ? route([from, [from[0] - 70, from[1] + 62], [90, from[1] + 50], [-42, from[1] - 70], [-46, 200], [20, 92], [B[0] - 60, 88], B]) : hang(from, B, 38 + 0.135 * Math.abs(from[0] - B[0])), toM = tall ? route([from, [from[0] - 50, from[1] + 54], [230, from[1] + 24], [206, from[1] - 60], [M[0] - 40, M[1] + 28], M]) : hang(from, M, 74);
      const loose = range(41, (i) => { const u = i / 40; return [from[0] - 92 * Math.sin(u * 2.1) + 26 * u * u, from[1] + 34 * u + 96 * u ** 2.2]; }), flat = hang(from, B, tall ? 6 : 58), low = [from[0], L.adj.at[1] + bottom], wl = clamp(1 - wb - wm);
      const near2 = k <= 2 || day > 0 ? toB.map((p, i) => (tall ? [lerp(p[0], flat[i][0], day), lerp(p[1], flat[i][1], day)] : p)) : toB;
      const main = range(41, (i) => [0, 1].map((j) => near2[i][j] * wb + toM[i][j] * wm + loose[i][j] * wl));
      const os1 = [holeOf("l|os"), bottom], an = [L.verb.at[0] + holeOf("cant|an"), L.verb.at[1] + bottom], links = k <= 2 ? [hang(os1, B, tall ? 16 : 58), main, hang(low, an, 58)] : [main];
      links.forEach((q, i) => { const u = links.length > 1 ? phase(tie, 0.2 * i, 0.6 + 0.2 * i) : tie; if (u > 0.01) { const p = upto(q, u); g.line(p.map(([x, y]) => [x + 4, y + 7]), { stroke: look.shadow, thick: 6, alpha: 0.26 }).cord(p, 6.4, look.lining, { twist: 9 }); const r = phase(u, 0.01, 0.12); knot(g, look, p[0], r); knot(g, look, p.at(-1), r); } });
    }
  },
  notes: {
    answer: "Matching endings show which words belong together. In Spanish, a noun hands its group and its number to many of the words that describe it, so {es:rojo} goes with {es:pájaro} and {es:roja} goes with {es:luna}. A listener can join the right words even when others stand between them. Grammar books call this agreement.",
    meet: [["Four words for red", "{es:Rojo}, {es:roja}, {es:rojos} and {es:rojas} all mean red. Which one a Spanish speaker says depends on the thing that is red, and on how many there are."], ["Swahili", "{sw:Kitabu kizuri} means a good book. In the plural the start of both words changes instead: {sw:vitabu vizuri}."], ["The key to the cabinets", "People sometimes say the key to the cabinets are missing. The nearest noun, cabinets, pulls the verb away from key. Psychologists use this slip to study how we build sentences."]],
    number: ["4", "Forms of the Spanish word for red. English gets by with one."],
    wrong: ["A moon is somehow female and a bird is male.", "In grammar, gender means kind. The group belongs to the word. The moon is masculine in German, {de:der Mond}, and feminine in Spanish, {es:la luna}."],
    about: { name: "Agreement (linguistics)", wiki: "https://en.wikipedia.org/wiki/Agreement_(linguistics)" }, see: ["language/word-order", "language/morpheme", "computing/parity-bit", "ai/attention"],
  },
};
const TWO = Math.PI * 2;
/** One word. It turns over in place when what is written on it changes. */
function tile(g, look, { a, b, u = 0, grow, at }) {
  const text = u < 0.5 || !b ? a : b, turn = b ? Math.max(0.015, Math.abs(Math.cos(Math.PI * u))) : 1, W = b ? lerp(span(a), span(b), u) : span(a), parts = cut(text), w = span(text);
  g.with({ at: [at[0] + W / 2, at[1]], scale: [1, turn] }, () => {
    const more = grow != null ? -10 * grow : 0; word(g, look, "", [more / 2, 0], { size: S, w: w + more });
    for (const p of parts) { if (p.end) pale(g, look, p.x - w / 2, p.w); g.type(p.t, [p.mid - w / 2, S * 0.04], S, { fill: look.ink }); }
  });
}
/** The pale piece an ending is written on. */
function pale(g, look, x, w, y = 0, h = H) {
  g.rect(x, y - h / 2, w, h, { fill: g.linear([0, y - h / 2], [0, y + h / 2], [[0, shade(look.bone, 0.3)], [0.2, look.bone], [0.84, look.bone], [1, shade(look.bone, -0.14)]]), stroke: look.edge, width: 1.3 });
}
function piece(g, look, t, at, w, lift, rot) {
  g.with({ at: [at[0] - lift * 4, at[1] - lift * 8], rot }, () => { g.rect(-w / 2 + 3 + lift * 12, -H / 2 + 5 + lift * 18, w, H, { fill: look.shadow, alpha: 0.3 - 0.08 * lift }); pale(g, look, -w / 2, w); g.type(t, [-1, S * 0.04], S, { fill: look.ink }); });
}
/** The word for red. Its ending is a strip of paper that slides through a slot in the word. */
function red_(g, look, [x, y], end, strip) {
  const W = span("roj") - 10, c = x + W + STRIP / 2, reach = lerp(H / 2, 5 * H, strip), full = [(end - 3) * H - H / 2, (end + 1 - strip) * H + H / 2], y0 = Math.max(-reach, full[0]), y1 = Math.min(reach, full[1]);
  word(g, look, "", [x + (W + STRIP) / 2, y], { size: S, w: W + STRIP }); g.type("roj", [x + 17 + typed("roj") / 2, y + S * 0.04], S, { fill: look.ink });
  g.with({ at: [c, y] }, () => {
    if (strip > 0.01) g.rect(-STRIP / 2 + 7, y0 + 10, STRIP, y1 - y0, { fill: look.hollow, alpha: 0.4 * strip });
    g.with({ clip: [[-STRIP / 2 - 1, y0 - 1], [STRIP / 2 + 1, y0 - 1], [STRIP / 2 + 1, y1 + 1], [-STRIP / 2 - 1, y1 + 1]] }, () => {
      if ((end + 1) * H < reach + H * 0.49) pale(g, look, -STRIP / 2, STRIP, (end + 1) * H);
      ENDS.forEach((t, i) => { const q = (end - i) * H, on = near(end, i); if (Math.abs(q) > reach + H * 0.49) return; pale(g, look, -STRIP / 2, STRIP, q); g.type(t, [-1, q + S * 0.04], S, { fill: look.ink, alpha: lerp(0.42, 1, on) }); });
    });
    for (const e of [-1, 1]) g.rect(-STRIP / 2 - 4, e * (H / 2 - 1) - 4, STRIP + 8, 8, { r: 2, fill: shade(look.breath, e < 0 ? 0.12 : -0.12), stroke: look.edge, width: 1.2, alpha: strip });
  });
}
const knot = (g, look, p, r) => g.circle(p, 3.4 + 3.6 * r, { fill: look.lining, stroke: look.edge, width: 1.2 }).circle([p[0] - 1.8, p[1] - 2], 1.9 * r, { fill: shade(look.lining, 0.5), alpha: 0.8 });
/** Red climbs into a thing from the word below it: paint(color) draws the thing, h is how tall it stands on at, w how far the red has come. */
const tide = (x0, x1, y) => range(33, (i) => { const x = lerp(x0, x1, i / 32); return [x, y + 3.5 * Math.sin(x / 11)]; });
function dyed(g, look, at, h, w, paint) {
  if (w < 0.999) paint(look.leaf); if (w < 0.001) return; if (w >= 0.999) return paint(look.lining);
  const y = at[1] + 12 - (h + 16) * w; g.with({ clip: [...tide(at[0] - 230, at[0] + 230, y), [at[0] + 230, at[1] + 40], [at[0] - 230, at[1] + 40]] }, () => paint(look.lining));
}
function dyedMoon(g, look, at, r, w) {
  const red = (q) => ({ ...look, bone: mix(look.bone, look.lining, 0.85 * q) }); moon(g, red(w), at, r); if (w < 0.001 || w > 0.999) return; // the glow turns with it
  g.with({ clip: ring(at, r + 0.6, 90) }, () => moon(g, look, at, r));
  const y = at[1] + r + 4 - (2 * r + 8) * w; g.with({ clip: ring(at, r + 0.6, 180).map(([a, b]) => [a, Math.max(b, y + 3.5 * Math.sin(a / 11))]) }, () => moon(g, red(1), at, r));
}
/** What a bird sings, a curl of breath. */
function song(g, look, p, dir, on, t, long = 128) {
  if (on < 0.02) return; const n = 60, L = long * on; const pts = range(n + 1, (i) => { const u = i / n; return [p[0] + dir * (9 * Math.sin(u * 3) - 78 * u * u) + 5 * Math.sin(u * 7 - t * 3) * u, p[1] - 8 - L * u ** 0.9]; });
  ribbon(g, look, pts, { w: (i, u) => on * (0.6 + 11 * Math.sin(Math.PI * u) ** 0.8 * (0.62 + 0.38 * Math.cos(u * 34 - t * 7))), cast: [5, 7] });
}
/** An open wing, folded away when the bird is down. */
function wing(g, look, at, k, open, t, color) {
  if (open < 0.02) return; const beat = open * (0.5 + 0.62 * Math.sin(t * 13)); g.with({ at: [at[0], at[1] - 58 * k], scale: [-k, k * (Math.abs(beat) < 0.04 ? 0.04 : beat)] }, () => {
    const q = through([[16, 4], [6, -44], [-34, -112], [-82, -150], [-96, -128], [-84, -84], [-56, -34], [-26, 2]], 7, true); g.poly(q, { fill: color, stroke: look.edge, width: 1.3 }).line([[[-4, -20], [-72, -128]], [[-10, -10], [-76, -96]], [[-16, -2], [-60, -52]]], { stroke: shade(color, -0.5), width: 1, alpha: 0.7 });
  });
}
