import { clamp, hash, lerp, polar, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { AFTER, CHOICES, dial, scores, softmax } from "./parts.mjs";

// A slab of lacquer, sawn through the middle of seven wells. Each well is as deep as the word's score.
// Shaken beads settle by the same rule a model uses: a word's share is e to the power of (score / temperature).
const ORDER = ["cloud", "mist", "moon", "sun", "star", "coin", "spoon"], RAW = scores(AFTER, CHOICES), S = ORDER.map((v) => RAW[CHOICES.indexOf(v)]), LOW = Math.min(...S), MOON = 2, SPOON = 6, SHARE = (T) => softmax(S, T);
const BEAD = 7.7, SLOTS = range(130, (n) => { const pair = Math.floor(n / 9), k = n % 9, row = pair * 2 + (k > 4 ? 1 : 0), col = k > 4 ? k - 5 : k; return [(col - (k > 4 ? 1.5 : 2)) * 15.7, BEAD + row * 13.7]; });
const size = (tall) => tall ? { gap: 92, hw: 40.5, unit: 112, base: 104, side: 330, knob: [232, 420], kr: 54, foot: 92, tall } : { gap: 118, hw: 41.5, unit: 78, base: 84, side: 432, knob: [297, 318], kr: 64, foot: 84, tall };
const wellX = (G, i) => (i - 3) * G.gap;
/** How deep a well is. div 1 is what a model really does: the score, divided by the temperature. */
const depth = (G, s, i) => G.base + (S[i] - LOW) * G.unit * lerp(1, 1 / Math.max(0.1, s.T), s.div);
// A hundred beads. Each one but moon's last ones has a word it moves to, at the temperature where that word's share has room for it.
const MOVES = ORDER.flatMap((_, j) => j === MOON ? [] : range(20, (m) => { if (100 * SHARE(2.05)[j] < m) return null; let a = 0.02, b = 2.6; for (let k = 0; k < 40; k++) { const c = (a + b) / 2; if (100 * SHARE(c)[j] < m + 0.6) a = c; else b = c; } return { j, m, T: a }; }).filter(Boolean)).sort((a, b) => a.T - b.T).map((e, k) => ({ ...e, from: 99 - k }));
/** Shares as whole numbers out of a hundred that still add up to a hundred. */
const whole = (p) => { const f = p.map((v) => Math.floor(v * 100)), left = 100 - f.reduce((a, b) => a + b, 0), by = p.map((v, i) => [v * 100 - f[i], i]).sort((a, b) => b[0] - a[0]); for (let k = 0; k < left; k++) f[by[k % p.length][1]]++; return f; };
const STAY = 100 - MOVES.length;
/** The word for try number c: a fair draw at this temperature, best word first. Returns a place among the wells, sliding between two of them near a border. */
const FIRST = [2, 1, 3, 4, 0, 5, 6];
const draw = (c, T) => { const u = hash(c, 17), p = SHARE(T); let a = 0; for (let k = 0; k < 7; k++) { const e = a + p[FIRST[k]]; if (u < e || k === 6) { const f = k < 6 ? smooth(clamp((u - e + 0.006) / 0.006)) : 0; return { i: FIRST[k], j: FIRST[Math.min(6, k + 1)], f }; } a = e; } };
const turnFor = (T) => -135 + 135 * T, TRY = 2.6;

export default {
  ask: "What changes when you turn up a model's temperature?",
  live: true, still: 4.3,
  opening: { T: 0.02, pour: 1, div: 0, hold: 1, pick: MOON, lamp: 1, cnt: 1, calm: 0 },
  frame: [-450, -110, 900, 710], tall: [-338, -120, 676, 920],
  title: { set: { T: 1.75, hold: 1, pick: SPOON, cnt: 0 }, frame: [-445, -52, 890, 645], tall: [-338, -120, 676, 900], at: "bl", room: [0.38, 0.07, 1, 0.7] },
  beats: [
    { say: "This line needs one more word. Every word gets a score, and here a score is a well. The better the word fits, the deeper its well.", at: "r", set: { pour: 0, lamp: 0, cnt: 0 } },
    { say: "Now the model tries a hundred times, one bead for each try. At a temperature of 0 it always takes the best word, so every bead lands in the deepest well.", at: "r", set: {} },
    { say: "Turn the knob up and the slab starts to shake. Some beads leap out of the deep well and come down in others.", at: "tl", set: { T: 0.8, cnt: 0 }, frame: [-300, -50, 420, 370], tall: [-250, 60, 330, 560] },
    { say: "At 1, moon keeps 58 beads of the hundred. The rest go to words that fit a little less well.", at: "l", set: { T: 1 }, frame: [-450, -110, 900, 710], tall: [-338, -120, 676, 920] },
    { say: "At 2, the shaking reaches even the shallowest wells. The lit bead is this try, and the line comes out as a silver spoon.", at: "r", set: { T: 2, pick: SPOON }, frame: [150, -60, 290, 650], tall: [40, -70, 300, 860] },
    { say: "Inside a model nothing shakes.", size: "l", at: "tl", set: { T: 2, pick: SPOON, calm: 1 }, frame: [-450, -106, 900, 712], tall: [-338, -90, 676, 880] },
    { say: "It divides each score by the temperature. Divide by a half and the gaps between the wells double, so moon takes almost nine beads in ten.", at: "l", set: { T: 0.5, div: 1, calm: 1 }, frame: [-450, -110, 900, 1010], tall: [-338, -120, 676, 1410] },
    { say: "Divide by 2 and the gaps are half as deep, with the very same odds as the shaking gave. A word that fits less well now wins far more often, and the text gets stranger.", at: "r", set: { T: 2, div: 1, calm: 1, pick: SPOON }, frame: [-450, -110, 900, 640], tall: [-338, -120, 676, 780] },
  ],
  play: { say: "Turn the knob and find the setting where moon keeps half of the beads. The lit bead is the newest try, and it ends the line.", at: "r", set: { T: 1.6, div: 0, hold: 0, calm: 0 }, frame: [-450, -120, 900, 720], tall: [-338, -130, 676, 930] },
  handles: [{ key: "T", min: 0.02, max: 2, label: "Temperature", from: 9, value: (s) => `${s.T.toFixed(2)}. Moon gets ${whole(SHARE(s.T))[MOON]} of the hundred beads, spoon gets ${whole(SHARE(s.T))[SPOON]}`, at: (s, env) => { const G = size(env.tall); return polar(G.kr * 0.6, rad(turnFor(s.T) - 90), G.knob); } }],
  thumb: 0, strip: [0, 2, 5, 7],
  draw(g, s, env) {
    const { look } = env, G = size(env.tall), t = env.t, T = s.T, p = SHARE(T), tally = whole(p), shake = lerp(T, Math.min(T, 0.8), s.div) * (1 - s.calm), D = range(7, (i) => depth(G, s, i)), floor = Math.max(D[MOON] + G.foot, G.knob[1] + G.kr * 1.62 + 22), X = (i) => wellX(G, i), lip = 20;
    const body = mix(look.plum, look.night, 0.5), warm = clamp(T / 2), dark = shade(look.night, -0.45);
    // the slab: its top, its sawn face
    g.rect(-G.side + 10, -4, G.side * 2 + 8, floor + 96, { fill: alpha(look.shadow, 0.55), r: 4 });
    g.poly([[-G.side + 12, -lip], [G.side - 12, -lip], [G.side, 0], [-G.side, 0]], { fill: g.linear([-G.side, 0], [G.side, 0], [[0, shade(body, 0.42)], [0.6, shade(body, 0.2)], [1, shade(body, 0.05)]]), stroke: look.edge, width: 1.3 });
    const face = [[-G.side, 0], [G.side, 0], [G.side, floor], [-G.side, floor]];
    g.poly(face, { fill: g.linear([-G.side, 0], [G.side, floor], [[0, shade(body, 0.1)], [0.5, body], [1, shade(body, -0.3)]]), stroke: look.edge, width: 1.4 });
    g.hatch(face, { gap: 9, slope: 1, stroke: shade(body, 0.4), width: 0.7, alpha: 0.13 });
    g.line([[-G.side + 1, 1.4], [G.side - 1, 1.4]], { stroke: shade(body, 0.75), width: 1.2, alpha: 0.8 });
    // the wells, half of each cut away
    for (let i = 0; i < 7; i++) {
      const x = X(i), h = G.hw, d = D[i], e = 7.5, wall = mix(look.night, look.plum, 0.25);
      g.poly(`M${x - h} -6A${h} ${e} 0 0 1 ${x + h} -6L${x + h} 0L${x - h} 0Z`, { fill: dark, stroke: look.edge, width: 1 });
      const shape = `M${x - h} -6L${x + h} -6L${x + h} ${d}L${x - h} ${d}Z`;
      g.poly(shape, { fill: g.linear([x - h, 0], [x + h, 0], [[0, shade(wall, -0.7)], [0.3, shade(wall, -0.45)], [0.72, shade(wall, 0.02)], [0.9, shade(wall, 0.1)], [1, shade(wall, -0.3)]]) });
      if (warm > 0) g.poly(shape, { fill: g.linear([0, d], [0, d - 300], [[0, alpha(look.clay, 0.5 * warm)], [1, alpha(look.clay, 0)]]), blend: "screen" });
      g.poly(`M${x - h} ${d}A${h} ${e} 0 0 1 ${x + h} ${d}Z`, { fill: shade(wall, 0.12) }).line([[x - h, -6], [x - h, d], [x + h, d], [x + h, -6]], { stroke: look.edge, width: 1.5 }).line([[x - h - 1.6, 2], [x - h - 1.6, d + 1.6], [x + h + 1.6, d + 1.6]], { stroke: shade(body, 0.55), width: 0.9, alpha: 0.6 });
      const big = G.tall ? 27 : 29, y = d + 27, near = s.lamp * (i === s.pick ? s.hold : 0);
      g.type(ORDER[i], [x + 0.8, y + 1.2], big, { fill: shade(body, -0.75) }).type(ORDER[i], [x, y], big, { fill: mix(look.bone, look.spark, near) });
      if (s.cnt > 0) g.type(`${tally[i]}`, [x, y + 29], G.tall ? 26 : 22, { fill: mix(look.soft, look.bone, 0.4), alpha: s.cnt });
    }
    // the beads
    const pearl = (q, on) => { const c = on ? look.spark : mix(look.bone, look.rose, 0.15 + 0.3 * warm); if (on) g.glow(q, 60, look.spark, 0.7); g.circle(q, BEAD, { fill: g.radial([q[0] - 2.4, q[1] - 2.8], BEAD * 1.55, [[0, shade(c, 0.75)], [0.3, shade(c, 0.12)], [0.75, shade(c, -0.25)], [1, shade(c, -0.6)]]), stroke: look.edge, width: 1 }); };
    const seat = (i, n) => { const q = SLOTS[Math.max(0, Math.min(129, n))]; return [X(i) + q[0], D[i] - q[1]]; };
    /** Out of one well, over the edge and down into another. */
    const leap = (a, b, f) => { if (f <= 0) return a; if (f >= 1) return b; const far = Math.abs(a[0] - b[0]), over = -34 - far * 0.17, x = lerp(a[0], b[0], smooth(clamp((f - 0.3) / 0.4))), k = f < 0.5 ? smooth(clamp(f / 0.5)) : smooth(clamp((1 - f) / 0.5)), from = f < 0.5 ? a[1] : b[1]; return [x, lerp(from, over, Math.sin((k * Math.PI) / 2))]; };
    /** How far a bead near the top of its pile is off its seat right now. Higher is rarer, by the same rule. */
    const hop = (n, deep, room) => { if (deep > 11) return shake * 0.5 * Math.sin(t * 23 + n * 2.1); const w = 2.1 + 1.5 * hash(n, 8), beat = t * w + n * 1.7, c = Math.floor(beat / Math.PI), high = Math.min(room, -Math.log(0.03 + 0.97 * hash(n * 31 + c, 5)) * G.unit * 0.62 * shake); return high * Math.sin(beat - c * Math.PI) * (1 - deep / 12); };
    const share = MOVES.map((e) => clamp(100 * p[e.j] - e.m)), left = share.findLastIndex((f) => f > 0.6), stack = 99 - left, count = range(7, (i) => (i === MOON ? stack : MOVES.filter((e, k) => e.j === i && share[k] > 0.6).length));
    const fallIn = (n, q) => { const u = clamp(s.pour * 2.6 - (n / 100) * 1.6); return u >= 1 ? q : [q[0] + (1 - u) * 26 * (hash(n, 3) - 0.5), q[1] - (1 - u * u) * 1500]; };
    if (s.pour > 0) {
      const list = [];
      for (let n = 0; n < STAY; n++) { const q = seat(MOON, n); list.push(fallIn(n, [q[0], q[1] - hop(n, stack - 1 - n, q[1] + 50)])); }
      MOVES.forEach((e, k) => {
        const f = share[k], a = seat(MOON, e.from), b = seat(e.j, e.m); let r = f;
        if (f > 0 && f < 1) { const h = 0.34, th = Math.cos(Math.PI * f) * (1 + h / 2 + 0.02); r = lerp(clamp((Math.sin(t * 1.25 + e.j * 1.3) - th) / h + 0.5), smooth(clamp((f - 0.5) * 6 + 0.5)), s.calm); }
        const q = leap(a, b, r), still = r <= 0 ? hop(e.from, Math.max(0, stack - 1 - e.from), a[1] + 50) : r >= 1 ? hop(k + 200, Math.max(0, count[e.j] - 1 - e.m), b[1] + 50) : 0;
        list.push(fallIn(e.from, [q[0], q[1] - still]));
      });
      for (const q of list) pearl(q);
    }
    // this try: the lit bead, and the word it gives the line
    const c = Math.floor(t / TRY), f = clamp((t / TRY - c) / 0.42), spot = (d) => leap(seat(d.i, count[d.i] + 2), seat(d.j, count[d.j] + 2), d.f), A = draw(c - 1, T), B = draw(c, T), same = A.i === B.i && A.f + B.f < 0.01;
    const free = same ? spot(B) : leap(spot(A), spot(B), f), fixed = [lerp(X(MOON), X(SPOON), (s.pick - MOON) / 4), 0], hy = lerp(seat(MOON, count[MOON] + 2)[1], seat(SPOON, count[SPOON] + 2)[1], (s.pick - MOON) / 4), k = (s.pick - MOON) / 4, held = [fixed[0], hy - Math.sin(Math.PI * k) * (hy + 90)], lit = [lerp(free[0], held[0], s.hold), lerp(free[1], held[1], s.hold)];
    const word = (d) => lerp(d.i, d.j, d.f), reel = lerp(lerp(word(A), word(B), smooth(clamp((f - 0.55) / 0.45))), s.pick, s.hold);
    if (s.lamp > 0) pearl([lit[0], lit[1] - (1 - s.lamp) * 900], true);
    // the knob
    const [kx, ky] = G.knob, R = G.kr; g.circle(G.knob, R * 1.62, { fill: alpha(look.shadow, 0.28), stroke: shade(body, 0.3), width: 0.9 });
    for (let i = 0; i <= 20; i++) { const a = rad(turnFor(i / 10) - 90), main = i % 5 === 0; g.line([polar(R * 1.13, a, G.knob), polar(R * (main ? 1.27 : 1.2), a, G.knob)], { stroke: main ? look.bone : look.soft, thick: main ? 2 : 1.1, alpha: main ? 1 : 0.7 }); }
    ["0", "0.5", "1", "1.5", "2"].forEach((v, i) => g.type(v, polar(R * (G.tall ? 1.52 : 1.44), rad(turnFor(i / 2) - 90), G.knob), G.tall ? 23 : 17, { fill: look.bone }));
    dial(g, look, G.knob, R, turnFor(T), { lit: 0 }); g.type("temperature", [kx, ky + R * 1.39], G.tall ? 23 : 20, { fill: mix(look.soft, look.bone, 0.6), italic: true });
    // the line, on a bone rail under the slab, with its last word on a reel
    const y0 = floor, h = 74, type = G.tall ? 40 : 47, W2 = G.side + 8, cut = G.tall ? 176 : 236, wide = G.tall ? 134 : 168, bone = look.bone;
    g.rect(-W2, y0, W2 * 2, h, { fill: g.linear([0, y0], [0, y0 + h], [[0, shade(bone, 0.2)], [0.12, bone], [0.85, shade(bone, -0.1)], [1, shade(bone, -0.4)]]), stroke: look.edge, width: 1.4, r: 3 });
    const text = "Over the sea rose a silver", ink = mix(look.edge, look.plum, 0.18), my = y0 + h / 2; g.type(text, [cut - wide / 2 - 14, my - 1], type, { anchor: "right", fill: ink });
    const bx = [cut - wide / 2, y0 + 8, wide, h - 16]; g.glow([cut, my], wide * 0.9, look.spark, 0.4 * s.lamp);
    g.rect(bx[0] - 4, bx[1] - 4, bx[2] + 8, bx[3] + 8, { fill: shade(look.brass, -0.1), stroke: look.edge, width: 1.1, r: 3 });
    const tile = mix(shade(bone, -0.45), look.spark, s.lamp);
    g.with({ clip: [[bx[0], bx[1]], [bx[0] + wide, bx[1]], [bx[0] + wide, bx[1] + bx[3]], [bx[0], bx[1] + bx[3]]] }, () => {
      g.rect(...bx, { fill: g.linear([0, bx[1]], [0, bx[1] + bx[3]], [[0, shade(tile, -0.55)], [0.25, tile], [0.75, tile], [1, shade(tile, -0.55)]]) });
      for (let i = 0; i < 7; i++) { const dy = (i - reel) * 58; if (Math.abs(dy) < 60) g.type(ORDER[i], [cut, my - 1 + dy], type, { fill: ink, alpha: s.lamp }); }
    });
    g.rect(...bx, { stroke: look.edge, width: 1 });
  },
  notes: {
    answer: "Temperature is one number that the model divides its scores by before it turns them into odds. A low number stretches the gaps between scores, so the best word nearly always wins. A high number shrinks the gaps, so unlikely words are picked more often and the text gets stranger. The scores it starts from stay the same.",
    meet: [
      ["Building with a model", "Many services let programmers set this number, often from 0 to 2. Low suits sorting and copying facts, higher suits a list of names or story ideas."],
      ["Setting it to 0", "Nothing can be divided by 0, so at that setting the program skips the sum and takes the word with the best score every time."],
      ["Hot gas", "The formula came first from physics. In the 1800s Ludwig Boltzmann worked out how heat shares out particles between low and high energies, and the model's odds follow the same curve."],
      ["Very high settings", "Far above 2 the wells are almost level. Every word is about as likely as any other, and the text falls apart."],
    ],
    number: ["58 in 100", "How often this line ends in moon at a temperature of 1. At 0.5 it is almost nine times in ten, and at 2 about one time in three."],
    wrong: ["A higher temperature makes a model more creative.", "It only makes unlikely words more likely. Some of those are fresh, and some are mistakes."],
    about: { name: "Softmax function", wiki: "https://en.wikipedia.org/wiki/Softmax_function" }, see: ["ai/next-word", "ai/beam-search", "statistics/normal-distribution", "statistics/sampling"],
  },
};
