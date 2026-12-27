import { TAU, clamp, lerp, mod, part, polar, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { clock, steps, taps } from "./_sound.mjs";

// Two drums locked on one axle roll along a strip of paper. Each peg on a rim is a note and leaves a mark where it lands.
// The pegs stand PEG proud of the rim, so one turn covers TAU * ROLL of paper, and marks j/n of a turn apart stay evenly spaced.
const R = 86, PEG = 6, ROLL = R + PEG, ONCE = TAU * ROLL, TURN = 3.2, LANE = 92, DEEP = 46, HALF = 158, DOT = 13;
const gcd = (a, b) => (b ? gcd(b, a % b) : a), WORDS = [[0, "nice"], [2, "cup"], [3, "of"], [4, "tea"]];
/** Where a drum stands along the paper. A drum that is not needed has rolled back the way it came, and has taken its marks with it. */
const rolled = (on) => -960 * (1 - smooth(clamp(1.35 * on)));

export default {
  ask: "How can one hand play three beats while the other plays two?",
  live: true, still: 0.26, thumb: 0, strip: [2, 3, 5, 6],
  opening: { three: 3, two: 2, red: 1, blue: 1, yaw: 28, tallYaw: 44, pitch: 26, steps: 0, join: 0 },
  frame: [-250, -245, 430, 360], tall: [-190, -280, 350, 440],
  title: { at: "tl", frame: [-235, -258, 400, 330], tall: [-172, -262, 324, 400], room: [0.34, 0.1, 1, 1], tallRoom: [0, 0.24, 1, 1] },
  beats: [
    { say: "Start with three. This drum has three pegs, evenly spaced, and each one leaves a red mark as it rolls. One turn, three notes.", at: "tl", set: { blue: 0, yaw: 14, tallYaw: 58, pitch: 22 }, frame: [-575, -205, 750, 330], tall: [-205, -225, 345, 440], room: [0, 0.2, 1, 1] },
    { say: "This one has two pegs, so a turn leaves two blue marks. They are even as well, only farther apart.", at: "bl", set: { red: 0, yaw: -26, tallYaw: -52, pitch: 30 }, frame: [-556, -232, 720, 320], tall: [-286, -328, 402, 470], room: [0, 0.04, 1, 0.84] },
    { say: "Now lock both drums to one axle, so they have to turn together. At the start of every turn, a red peg and a blue peg land side by side.", at: "tl", set: {}, frame: [-300, -240, 500, 390], tall: [-190, -280, 350, 440] },
    { say: "Look straight down at the paper and cut one turn into six equal steps. Red lands on every second step. Blue lands on every third.", at: "bl", set: { yaw: 0, tallYaw: 90, pitch: 90, steps: 1 }, frame: [-720, -190, 850, 380], tall: [-185, -160, 370, 780] },
    { say: "Together the hands play one pattern: “nice cup of tea”.", size: "l", at: "tl", set: { yaw: 0, tallYaw: 90, pitch: 90, steps: 1, join: 1 }, frame: [-690, -166, 712, 332], tall: [-170, -106, 340, 660], room: [0, 0.37, 1, 0.98], low: { frame: [-952, -386, 923, 593] } },
    { say: "Neither hand speeds up or slows down. Both split the same turn into even parts, one into three and one into two, so they meet again at every start.", at: "tr", set: { yaw: -50, tallYaw: -58, pitch: 24 }, frame: [-250, -255, 470, 360], tall: [-200, -300, 370, 470], room: [0, 0.31, 0.9, 1] },
  ],
  play: { say: "Change the pegs. In one of these pairs the blue drum never lands on its own, and the two rhythms melt into one. Find it.", at: "tl", set: { yaw: 24, tallYaw: 52, pitch: 48, steps: 1, join: 0 }, frame: [-460, -250, 680, 470], tall: [-210, -270, 390, 520], tallRoom: [0, 0.16, 1, 0.82] },
  choices: true, buttons: [
    { name: "p32", label: "3 and 2", from: 7, lasts: 0, says: "Three red marks and two blue ones in six steps. They land together once a turn", set: { three: 3, two: 2 } }, { name: "p43", label: "4 and 3", from: 7, lasts: 0, says: "Four red marks and three blue ones in twelve steps. They land together once a turn", set: { three: 4, two: 3 } },
    { name: "p42", label: "4 and 2", from: 7, lasts: 0, says: "Four red marks and two blue ones in four steps. Every blue mark lands beside a red one", set: { three: 4, two: 2 } }, { name: "p54", label: "5 and 4", from: 7, lasts: 0, says: "Five red marks and four blue ones in twenty steps. They land together once a turn", set: { three: 5, two: 4 } },
  ],
  // a high block for red and a lower one for blue. Their pitches are three to two as well
  audioLabel: "Hear the drums",
  audio(ac, out) {
    const tap = taps(ac, out), on = steps(ac);
    return { update(s, env) { const u = clock(ac, env) / TURN; for (const [id, n, hz, here] of [["red", s.three, 810, s.red], ["blue", s.two, 540, s.blue]]) { const m = Math.round(n), loud = clamp(here * 4 - 3); if (loud > 0.05) on(id, u * m, m / TURN, (when, k) => tap({ hz, when, loud: loud * (k % m ? 0.6 : 0.8), soft: 0.12 })); } }, stop() {} };
  },
  draw(g, s, env) {
    const { look, view } = env, u = env.t / TURN, w = space(g, { yaw: env.tall ? s.tallYaw : s.yaw, pitch: s.pitch }), P = (x, y, z = 0) => w.p([x, y, z]);
    const long = Math.max(900, view[2] - view[0], view[3] - view[1]) * 1.6, A = [[s.three, look.string, -LANE, s.red], [s.two, look.cobalt, LANE, s.blue]];
    // ---- the paper, and the steps ruled on it
    const strip = (q) => [P(-long, -q), P(long, -q), P(long, q), P(-long, q)];
    g.poly(strip(HALF).map(([x, y]) => [x + 5, y + 10]), { fill: look.shadow, alpha: 0.35 }).poly(strip(HALF), { fill: g.linear(P(0, -HALF), P(0, HALF), [[0, shade(look.ivory, 0.2)], [0.5, look.ivory], [1, shade(look.ivory, -0.07)]]), stroke: look.edge, width: 1.1 });
    const a = Math.round(s.three), b = Math.round(s.two), N = (a * b) / gcd(a, b), turns = range(Math.ceil((2 * long) / ONCE) + 2, (k) => Math.floor(u - long / ONCE) + k), X = (v) => (v - u) * ONCE;
    for (const k of turns) {
      g.line([P(X(k), -HALF), P(X(k), HALF)], { stroke: look.edge, thick: 2.6, alpha: lerp(0.28, 0.85, s.steps), cap: "butt" });
      if (s.steps > 0.01) { g.line(range(N - 1, (i) => [P(X(k + (i + 1) / N), -HALF), P(X(k + (i + 1) / N), HALF)]), { stroke: look.edge, thick: 0.9, alpha: 0.45 * s.steps, cap: "butt" });
        if (N <= 20) range(N, (i) => { const q = P(X(k + i / N) + 11, HALF - 13); g.type(String(i + 1), q, N > 12 ? 10.5 : 13, { fill: look.edge, alpha: 0.75 * s.steps }); }); }
    }
    // ---- the marks: a peg prints only when it touches the paper
    for (const [n, color, y, on] of A) { const m = Math.round(n), size = DOT * grown(n), dx = rolled(on), v = u + dx / ONCE; if (on < 0.003) continue; for (const k of turns) range(m, (j) => {
      const at = k + j / m, x = X(at); if (x > dx + 0.5 || x < -long) return; const age = v - at, disc = (q) => range(28, (i) => P(...polar(q, (i / 28) * TAU, [x, y])));
      if (age < 0.16) for (const e of [0, 0.35]) { const f = clamp(age / 0.16 - e); if (f > 0) g.poly(disc(DOT + 46 * f), { stroke: color, width: 2.2 * (1 - f), alpha: 1 - f }); }
      g.poly(disc(size), { fill: color, alpha: 0.96 }).poly(disc(size * 0.72), { stroke: shade(color, 0.3), width: 1, alpha: 0.55 });
    }); }
    // ---- both hands as one pattern, down the middle
    if (s.join > 0.01) for (const k of turns) for (const [i, word] of WORDS) { const x = X(k + i / 6); if (x > 0) continue; const hit = [i % 2 ? null : look.string, i % 3 ? null : look.cobalt], come = 0.1 * i, reach = smooth(part(s.join, come, come + 0.34)), o = { alpha: smooth(part(s.join, come + 0.2, come + 0.55)) }; // a line grows from each mark to its word, one word after another
      if (reach > 0) { if (hit[0]) g.line([P(x, -LANE + DOT), P(x, lerp(-LANE + DOT, -20, reach))], { stroke: hit[0], thick: 3 }); if (hit[1]) g.line([P(x, LANE - DOT), P(x, lerp(LANE - DOT, 20, reach))], { stroke: hit[1], thick: 3 }); }
      const c = P(x, 0), size = 27, wide = word.length * size * 0.23 + 7; g.rect(c[0] - wide, c[1] - 16, wide * 2, 32, { r: 12, fill: look.ivory, ...o }).type(word, [c[0], c[1] + 1], size, { fill: look.edge, ...o }); }
    // ---- the drums, farthest first. Each has its own stub of axle. When both are in place, the axle runs through and locks them
    const axle = (x, y0, y1) => { const q = space(g, { yaw: env.tall ? s.tallYaw : s.yaw, pitch: s.pitch }); q.cylinder({ at: [x, y0, ROLL], axis: "y", r: 8, h: y1 - y0, color: look.brass, gloss: 0.5, n: 32 }).done(); };
    const [front, back] = A, out = DEEP / 2 + 34, xf = rolled(front[3]), xb = rolled(back[3]), lock = smooth(part(Math.min(front[3], back[3]), 0.8, 1));
    for (const [, , y, on] of A) if (on > 0.003) g.shadow(P(rolled(on) + 16, y - 4), 92, 26 + 30 * w.eye[2], 0.75);
    if (back[3] > 0.003) { axle(xb, LANE, LANE + out); drum(g, look, w, back, u, xb); axle(xb, LANE - out, LANE - DEEP / 2); }
    if (front[3] > 0.003) { axle(xf, -LANE, lerp(-LANE + out, LANE - DEEP / 2, lock)); drum(g, look, w, front, u, xf); axle(xf, -LANE - out, -LANE - DEEP / 2); }
  },
  notes: {
    answer: "Both hands share one stretch of time. Cut it into six small steps. Three even notes fall on every second step, two even notes on every third. They start together, land apart, and meet again when the stretch comes around. Players learn the result, called a polyrhythm, as one pattern instead of counting two.",
    meet: [["Drumming in Ghana", "Ewe ensembles lay patterns of three and patterns of two over the same bell, and dancers can move to either one."], ["Chopin", "In the Fantaisie-Impromptu the right hand plays four notes in the time the left hand plays three."], ["A musical fifth", "Speed three against two up to 300 and 200 beats a second and the ear stops hearing beats. It hears two notes a fifth apart."]],
    number: ["6", "Steps in a turn, the smallest number that both three and two divide evenly. Four against three needs 12."],
    wrong: ["Each hand has to ignore the other.", "The hands lean on each other. Each note has a fixed place between the other hand's notes, and that is what a player practices, slowly at first."],
    about: { name: "Polyrhythm", wiki: "https://en.wikipedia.org/wiki/Polyrhythm" }, see: ["music/syncopation", "music/meter", "music/consonance"],
  },
};
/** Pegs shrink away and come back when their number changes. */
const grown = (n) => smooth(1 - 2 * Math.abs(n - Math.round(n)));

function drum(g, look, w, [n, color, y], u, x0) {
  const m = Math.round(n), C = [x0, y, ROLL], pegs = range(m, (j) => -Math.PI / 2 + TAU * (j / m - mod(u + x0 / ONCE, 1))), near = C[1] - DEEP / 2, dx = w.eye[0], dz = w.eye[2], size = grown(n);
  g.with({}, () => {
    const peg = (a, layer) => w.cylinder({ at: [x0 + (R - 3) * Math.cos(a), C[1], ROLL + (R - 3) * Math.sin(a)], turn: [["y", 90 - (a * 180) / Math.PI]], r: DOT * size, h: PEG + 3, n: 28, color, gloss: 0.4, layer });
    for (const a of pegs) if (size > 0.05) peg(a, dx * Math.cos(a) + dz * Math.sin(a) > -0.12 ? 3 : -3);
    // shell and hoops
    w.cylinder({ at: [x0, C[1] - DEEP / 2 + 8, ROLL], axis: "y", r: R - 3, h: DEEP - 16, n: 96, color: mix(color, look.edge, 0.12), gloss: 0.3, layer: 1 });
    for (const [e, l] of [[DEEP / 2 - 9, 0], [-DEEP / 2, 2]]) w.cylinder({ at: [x0, C[1] + e, ROLL], axis: "y", r: R, h: 9, n: 96, color: look.spruce, gloss: 0.2, layer: l });
    // the skin, with the notes joined up in the order they fall
    w.decal([x0, near - 0.2, ROLL], [1, 0, 0], [0, 0, -1], () => {
      const at = (q, a) => [q * Math.cos(a), -q * Math.sin(a)], ink = { stroke: color, thick: 5, join: "round" };
      g.circle([0, 0], R - 9, { fill: g.radial([0, 0], R, [[0, shade(look.ivory, 0.4)], [0.7, look.ivory], [1, shade(look.ivory, -0.16)]], [-28, -34]), stroke: look.edge, width: 1.1 }).circle([0, 0], R - 13, { stroke: shade(look.ivory, -0.3), width: 0.8 });
      const V = pegs.map((a) => at(R - 23, a)); if (m === 2) g.line(V, ink); else g.poly(V, { ...ink, fill: mix(look.ivory, color, 0.12) });
      pegs.forEach((a, j) => { g.circle(V[j], 11 * size, { fill: color, stroke: look.edge, width: 1 }).type(String(j + 1), [V[j][0], V[j][1] + 0.5], 14 * size + 0.1, { fill: look.ivory, weight: 600 }); });
      g.circle([0, 0], 15, { fill: g.radial([0, 0], 15, [[0, shade(look.brass, 0.5)], [1, shade(look.brass, -0.2)]], [-5, -6]), stroke: look.edge, width: 1 });
    }, { layer: 4 }).done();
  });
}
