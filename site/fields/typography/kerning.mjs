import { clamp, easeIn, lerp, phase, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { glyph, ink, kern, pencil, print, setLine } from "./parts.mjs";

// Four capitals, and the white between them turned into something that can be compared: blue ink in glass tubes.
// The white is measured from the letters' real outlines, row by row, from the baseline to the top of the capitals.
const WORD = [..."VAIN"], S = 100, CAP = 65.4, M = 72, W = WORD.map((c) => glyph(c).adv * S), K = [0, 1, 2].map((i) => kern(WORD[i], WORD[i + 1]));
const rowY = (j) => (-CAP * j) / M;
const side = (ch, right) => { const r = glyph(ch).rings[0]; return range(M + 1, (j) => { const y = clamp(rowY(j), -65, -0.4) / S; let v = right ? -9 : 9; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) { const x = a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); v = right ? Math.max(v, x) : Math.min(v, x); } }); return v * S; }); };
const RIGHT = WORD.map((c) => side(c, true)), LEFT = WORD.map((c) => side(c, false));
const places = (s) => { const x = [0]; [s.k1, s.k2, s.k3].forEach((k, i) => x.push(x[i] + W[i] + k * S)); return x; };
/** The white between letter i and the next one, row by row, and its area. */
const white = (x, i) => { const rows = range(M + 1, (j) => { const a = x[i] + RIGHT[i][j], b = x[i + 1] + LEFT[i + 1][j]; return b > a ? [a, b] : [(a + b) / 2, (a + b) / 2]; }); return { rows, area: rows.reduce((t, [a, b]) => t + b - a, 0) * (CAP / (M + 1)) }; };
const upTo = (rows, h) => { const f = clamp(h / CAP) * M, n = Math.floor(f), cut = rows.slice(0, n + 1).map(([a, b], j) => [a, b, rowY(j)]); if (n < M) { const u = f - n, [a, b] = rows[n], [c, d] = rows[n + 1]; cut.push([lerp(a, c, u), lerp(b, d, u), -h]); } return [...cut.map(([a, , y]) => [a, y]), ...cut.reverse().map(([, b, y]) => [b, y])]; };
const TUBE = 22, TOP = 24, DEEP = 204;      // the inside of a tube: how wide, where it starts, how deep

// ---- A page of words that need it. The second letter of each pair is red, with the distance the typeface moves it.
const LIST = "WAVE1 Tokyo1 AWAY1 Paris1 VOLT3 Yoga1 Water1 PATH1 LYNX1 Tower1 KAYAK2 Vote1 NAVY2 Type1 Wolf1 TABLE1 Yes1 AVOID1 PLAY3 Tulip1 LAVA2 Woven1 Pasta1 WALTZ1 Yak1 TIDY3 Tango1 VASE1 Yellow1 GATE2 Toast1 RIVAL3 LYRE1 WATER2 Total1 BAY2 Tennis1 LATIN2 Wagon1".split(" ").map((t) => { const i = +t.at(-1), text = t.slice(0, -1); return { text, i, k: Math.round(kern(text[i - 1], text[i]) * 1000), line: setLine(text) }; }).filter((q) => q.k < -30);
/** A quarter turn at the foot of a tube: corner 0 on the right, 1 on the left. */
const round = (x, y, r, corner) => range(9, (i) => { const t = ((corner + i / 8) * Math.PI) / 2; return [x + r * Math.cos(t), y + r * Math.sin(t)]; });
const cells = (tall) => { const [c, a, b] = tall ? [1, -5, 5] : [2, -3, 2], out = []; for (let r = a; r <= b; r++) for (let q = -c; q <= c; q++) if (r || q) out.push([q, r]); return out.slice(0, LIST.length).map((p, n) => [...p, LIST[n]]); }, CELLS = { true: cells(true), false: cells(false) };

const all = { k1: K[0], k2: K[1], k3: K[2] }, APART = 124;   // APART: how high the evenly spaced twin of the word stands above it
const full = (s) => { const x = places(s), p = [0, 1, 2].map((i) => Math.min(100, Math.round((white(x, i).area / TUBE / DEEP) * 100))); return `The three tubes are ${p[0]}, ${p[1]} and ${p[2]} percent full`; };
export default {
  ask: "Why do evenly spaced letters look uneven?",
  opening: { k1: 0, k2: 0, k3: 0, boxes: 0, fill: 0, pour: 0, tubes: 0, spec: 0, twin: 0 },
  frame: [-20, -100, 294, 150], tall: [-10, -100, 274, 200],
  title: { set: { k1: K[0], k2: 1.6, boxes: 1 }, frame: [-70, -83, 200, 125], tall: [-6, -118, 138, 182], room: [0, 0, 1, 1] },
  beats: [
    { say: "Every letter comes in a box of its own. Set the boxes side by side and the word should look even.", at: "bl", set: { boxes: 1 }, frame: [-18, -86, 290, 130], tall: [-8, -110, 270, 190] },
    { say: "V and A lean apart, so a hole opens between them. Fill each gap with blue ink, and you can see how much white it holds.", at: "tr", set: { boxes: 1, fill: 1 }, frame: [14, -84, 112, 100], tall: [10, -98, 124, 150] },
    { say: "V and A hold almost twice as much as I and N.", size: "l", at: "l", set: { boxes: 1, fill: 1, pour: 1, tubes: 1 }, frame: [-10, -84, 276, 322], tall: [-8, -84, 270, 326] },
    { say: "Slide A to the left until its tube comes down among the others. The boxes overlap, but the letters never touch. This is kerning.", at: "r", set: { ...all, boxes: 1, fill: 1, pour: 1, tubes: 1 }, frame: [-10, -84, 262, 322], tall: [-8, -84, 262, 326] },
    { say: "A typeface arrives with a long list of such pairs. The blue numbers say how far each one moves, in thousandths of the type size.", at: "bl", set: { ...all, pour: 1, spec: 1 }, frame: [-715, -590, 1670, 1010], tall: [-385, -760, 1010, 1420] },
    { say: "Your eye never sees the boxes. It sees dark letters with white between them, and it notices when one gap holds more white than the rest. Kerning evens out the white.", at: "r", set: { ...all, fill: 1, twin: 1 }, frame: [-8, -204, 270, 222], tall: [-8, -214, 270, 250] },
  ],
  play: { say: "Drag the letters until the three tubes stand level. Then see what the type designer did, by eye. The tubes come close, but they don't match.", at: "l", set: { k1: 0.16, k2: 0.05, k3: 0.24, fill: 1, pour: 1, tubes: 1, twin: 0 }, frame: [-12, -84, 322, 322], tall: [-10, -84, 322, 326] },
  handles: [1, 2, 3].map((i) => ({ key: `k${i}`, min: [-0.32, -0.04, -0.06][i - 1], max: 0.25, label: `Distance from ${WORD[i - 1]} to ${WORD[i]}`, value: full, from: 7, at: (s) => [places(s)[i] + W[i] / 2, 12] })),
  buttons: [{ name: "designer", label: "Show the designer's spacing", from: 7, lasts: 1.2, set: all, says: `The letters slide together. ${full(all)}` }],
  strip: [2, 3, 4, 6],
  draw(g, s, env) {
    const { look, view, px, tall } = env, x = places(s), gaps = [0, 1, 2].map((i) => white(x, i)), blue = look.pencil;
    const h = CAP * s.fill;
    // ---- words around it, sliding in row by row from the top
    if (s.spec > 0) for (const [q, r, w] of CELLS[!!tall]) {
      const o = tall ? (r + 5) / 10 : (r + 3) / 5, u = phase(s.spec, 0.36 + 0.26 * o, 0.86 + 0.14 * o); if (u <= 0) continue;
      const cx = 120 + q * 335 + (r ? (r % 2 ? -1 : 1) : Math.sign(q)) * 1850 * (1 - u), y = r * 158; if (cx + 250 < view[0] || cx - 250 > view[2] || y < view[1] - 60 || y - 90 > view[3]) continue;
      ink(g, look, w.line, [cx - w.line.w / 2, y], { hot: { [w.i]: look.vermilion } });
      const p = w.line.glyphs[w.i].x + cx - w.line.w / 2; g.type(`−${-w.k}`, [p, y + 43], tall ? 31 : 23, { fill: blue, anchor: "middle", weight: 500 });
    }
    if (s.spec > 0) { const u = phase(s.spec, 0.7, 1); if (u > 0) g.with({ clip: [[x[1] - 60, 18], [x[1] + 60, 18], [x[1] + 60, 18 + 48 * u], [x[1] - 60, 18 + 48 * u]] }, () => g.type(`−${Math.round(-K[0] * 1000)}`, [x[1], 43], tall ? 31 : 23, { fill: blue, anchor: "middle", weight: 500 })); }
    // ---- the boxes, and where two of them overlap
    const crates = (x, boxes) => {
      WORD.forEach((c, i) => {
        const u = clamp(boxes * 1.9 - 0.3 * i), y0 = 28, y1 = lerp(28, -72, phase(u, 0, 0.8)), a = x[i], b = x[i] + W[i], m = (a + b) / 2, v = phase(u, 0.55, 1); if (u <= 0 || a > view[2]) return;
        g.poly([[a, y0], [b, y0], [b, y1], [a, y1]], { fill: alpha(blue, 0.07) });
        pencil(g, look, [a, y0], [a, y1], { width: 1.7 }); pencil(g, look, [b, y0], [b, y1], { width: 1.7 }); pencil(g, look, [a, y0], [b, y0], { width: 1.7 });
        if (v > 0) { pencil(g, look, [a, y1], [lerp(a, m, v), y1], { width: 1.7 }); pencil(g, look, [b, y1], [lerp(b, m, v), y1], { width: 1.7 }); }
      });
      if (x[1] < x[0] + W[0] - 0.3) { const y1 = lerp(28, -72, phase(boxes * 1.9 - 0.3, 0, 0.8)), q = [[x[1], 28], [W[0], 28], [W[0], y1], [x[1], y1]]; if (y1 < 27) g.poly(q, { fill: alpha(blue, 0.16) }).hatch(q, { gap: 2.6, stroke: blue, width: 1, alpha: 0.65 }); }
    };
    if (s.boxes > 0) crates(x, s.boxes);
    // ---- the white of each gap, inked blue, and what is left of the ink once it is poured
    const pours = [0, 1, 2].map((i) => phase(s.pour, 0.42 + 0.1 * i, 0.8 + 0.1 * i)), fall = 1500 * easeIn(1 - phase(s.tubes, 0.02, 0.85));
    const wells = (gaps) => gaps.forEach(({ rows }, i) => {
      const hi = CAP * phase(s.fill, 0.12 * i, 0.76 + 0.12 * i); if (hi < 0.2) return;
      const all = upTo(rows, hi); g.poly(all, { fill: alpha(blue, 0.2) });
      const lv = hi * (1 - pours[i]); if (lv < 0.15) return; const wet = upTo(rows, lv);
      g.poly(wet, { fill: g.linear([0, -CAP], [0, 0], [[0, shade(blue, 0.16)], [1, shade(blue, -0.1)]]), stroke: shade(blue, -0.35), width: 1.1 });
      g.with({ clip: wet }, () => g.poly(wet, { stroke: shade(blue, -0.3), thick: 1.6, alpha: 0.35 }));
    });
    // ---- the letters
    const letters = (x) => WORD.forEach((c, i) => { if (x[i] < view[2] && x[i] + W[i] > view[0]) print(g, look, c, [x[i], 0], S, { fill: i === 1 ? look.vermilion : look.ink }); });
    // the same word before kerning, in its boxes, comes down from above to stand over the kerned one
    const down = phase(s.twin, 0.4, 0.96); if (down > 0.001) { const v = places({ k1: 0, k2: 0, k3: 0 }); g.with({ at: [0, lerp(Math.min(view[1] - 40, -APART), -APART, down)] }, () => { crates(v, 1); wells([0, 1, 2].map((i) => white(v, i))); letters(v); }); }
    wells(gaps); letters(x);
    // ---- the tubes
    if (s.tubes > 0) gaps.forEach(({ area }, i) => {
      const cx = (x[i] + W[i] + x[i + 1]) / 2, y0 = TOP + fall + (1 - s.tubes) * 60 * i, y1 = y0 + DEEP; if (y0 > view[3] + 40) return;
      const p = pours[i], deep = Math.min(DEEP - 1, (area * p) / TUBE), lv = y1 - deep, a = cx - TUBE / 2, b = cx + TUBE / 2, e = 2.4;
      if (p > 0 && p < 1) { const k = Math.min(1, p * 7, (1 - p) * 7) * 1.9; g.poly([[cx - k, 0], [cx + k, 0], [cx + k * 0.7, lv], [cx - k * 0.7, lv]], { fill: blue }); }
      g.shadow([cx + 5, y1 + 3.5], TUBE * 0.9, 3.4, 0.3);
      g.poly([[a, y0], [b, y0], ...round(b - 7, y1 - 7, 7, 0), ...round(a + 7, y1 - 7, 7, 1)], { fill: alpha(blue, 0.06) });
      if (deep > 0.05) {
        g.poly([[a, Math.min(lv, y1 - 7)], [b, Math.min(lv, y1 - 7)], ...round(b - 7, y1 - 7, 7, 0), ...round(a + 7, y1 - 7, 7, 1)].map(([q, v]) => [q, Math.max(v, lv)]), { fill: g.linear([a, 0], [b, 0], [[0, shade(blue, -0.24)], [0.24, shade(blue, 0.12)], [0.62, blue], [1, shade(blue, -0.3)]]) });
        g.ellipse([cx, lv], TUBE / 2, e * clamp(deep / 3), { fill: shade(blue, 0.3), stroke: shade(blue, -0.35), width: 1 });
      }
      for (let t = 1; t < 10; t++) g.line([[b - (t % 5 ? 4.5 : 8), y1 - t * 20], [b - 0.8, y1 - t * 20]], { stroke: mix(look.edge, blue, 0.35), width: 1, alpha: 0.75 });
      // glass: seen by its edges, open at the top
      const wall = [[a - 3.4, y0 - 1], [a - 1, y0 + 2.5], ...round(a + 7, y1 - 7, 8, 1).reverse(), ...round(b - 7, y1 - 7, 8, 0).reverse(), [b + 1, y0 + 2.5], [b + 3.4, y0 - 1]];
      g.line(wall, { stroke: mix(look.edge, blue, 0.4), width: 1.5 }).line([[a + 3.2, y0 + 8], [a + 3.2, y1 - 9]], { stroke: look.paper, thick: 1.8, alpha: 0.75, cap: "round" }).line([[a + 6.4, y0 + 12], [a + 6.4, y0 + 74]], { stroke: look.paper, thick: 0.8, alpha: 0.6, cap: "round" });
      g.ellipse([cx, y0 - 1], TUBE / 2 + 3.4, 2.6, { stroke: mix(look.edge, blue, 0.4), width: 1.3, fill: alpha(look.paper, 0.35) });
    });
  },
  notes: {
    answer: "Every letter sits in its own box, and boxes set side by side are evenly spaced. But the eye never sees the boxes. It sees the white between the letters. V and A lean apart and leave a large white gap, so the pair looks loose. Kerning slides such a pair together until its white comes close to the rest.",
    meet: [["Your screen", "Type AV in a book font and the two letters overlap each other's space. The font file holds a table of pairs, and software looks up each one."], ["A pope's grave", "The tomb of Pope Francis in Rome carries one word, FRANCISCVS. In 2025 its wide gaps around the A set designers talking all over the world."], ["Typewriters", "On most of them every key takes up the same width, i as much as m, so nothing can be kerned. AV leaves a hole."], ["Metal type", "The word comes from the part of a letter that hung over the edge of its metal block, as the top of an italic f did. It broke easily."]],
    number: ["13%", "How far this typeface pulls A toward V, as a share of the type size. In a headline with capitals 2 centimeters tall, that is 4 millimeters."],
    wrong: ["Letters look even when the distance between them is the same.", "The distance between I and N is far smaller than between V and A even after kerning. What comes close is the amount of white."],
    about: { name: "Kerning", wiki: "https://en.wikipedia.org/wiki/Kerning" }, see: ["typography/tracking", "photography/negative-space", "perception/figure-and-ground"],
  },
};
