import { clamp, dist, lerp, part, phase, rad, range, smooth } from "../../engine/math.mjs";
import { add3, space, turned } from "../../engine/solid.mjs";
import { alpha as see, mix, shade } from "../../engine/color.mjs";
import { bit, rail, tile } from "./parts.mjs";
import { ADDS, INK, NEED, SEES, START } from "./_neural-network.mjs";

// A loom for numbers, rigged like a ship. The ink leans on a desk at the foot of a mast. Twelve neurons stand on the lower beam, and ten digits on the top one.
// The weights are from a real network (see _neural-network.mjs). Every pose, and every number you draw, is worked out here from the ink.
const OURS = 1, SPOT = 3 * 8 + 5, TILT = 60, LEAN = [["x", TILT]], CARD = [112, 136], DISC = 26, BEAM = 40, DECK = 130; // the neuron and the disc of ink we follow. The desk leans back by TILT, and the beams hang above its top edge
const STACK = BEAM / 2 + CARD[1] + DISC * 2.2 + 6; // from the middle of a beam to the top of the discs that stand on it
const plan = (tall) => {
  const C = tall ? 54 : 52, half = 5 * C + 30, tip = 44 + 2 * half * Math.sin(rad(TILT)), low = tip + (tall ? 74 : 114), rows = tall ? [low, low + STACK + BEAM / 2 + 58] : [low], sum = rows.at(-1) + STACK + BEAM / 2 + (tall ? 150 : 236);
  return { C, half, desk: [0, 0, 44 + half * Math.sin(rad(TILT))], rows, sum, wing: tall ? 400 : 764, step: tall ? 78 : 144, card: tall ? 66 : 96, rise: tall ? 104 : 130, order: tall ? [6, 0, 5, 8, 1, 10, 9, 4, 11, 7, 3, 2] : [6, 9, 0, 4, 11, 5, 3, 1, 7, 8, 10, 2] };
};
const PLAN = [plan(false), plan(true)], of = (tall) => PLAN[+!!tall];
const onDesk = (x, y, lift, P) => add3(P.desk, turned([(x - 4) * P.C, (5 - y) * P.C, lift], LEAN)), spotAt = (i, P) => onDesk((i % 8) + 0.5, Math.floor(i / 8) + 0.5, 16, P); // x and y count discs from the top left corner of the board
const hangs = (k, P) => { const i = P.order.indexOf(k), n = 12 / P.rows.length; return [((i % n) - (n - 1) / 2) * 124, DECK, P.rows[Math.floor(i / n)]]; }, digitAt = (d, P) => [(d - 4.5) * P.step, DECK, P.sum];

/** The network, run forward. Our neuron cannot turn on before its cords are tight. */
export function run(s) {
  const x = range(80, (i) => s[`p${i}`]), sums = SEES.map((w, k) => w.reduce((a, v, i) => a + v * x[i], 0) - NEED[k]);
  const on = sums.map((v, k) => smooth(part(v, -5, 5)) * (k === OURS ? part(s.one, 0.9, 1) : 1)), totals = ADDS.map((r, d) => START[d] + r.reduce((a, v, k) => a + v * on[k], 0));
  const best = totals.indexOf(Math.max(...totals)), next = Math.max(...totals.filter((_, d) => d !== best)), ink = x.reduce((a, b) => a + b, 0);
  return { x, on, totals, best, sure: phase(totals[best] - next, 0.4, 1.6) * phase(ink, 3, 6) };
}
const lean = (s) => [["x", -s.pitch * 0.5]], upOn = (at, h, s) => add3([at[0], at[1], at[2] + BEAM / 2], turned([0, 0, 1], lean(s)), h); // cards and digits lean back to face you. upOn: a point h above the beam, along a card
const inked = (d) => Object.fromEntries(INK[d].map((v, i) => [`p${i}`, v]));
const view = (s, g, sink = 0) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch, at: [0, sink] });
const HOLD = [["y", 38], ["x", 105]], reach = turned([0, 0, 1], HOLD), nib = (s, P) => add3(onDesk(s.bx, s.by, 16, P), reach, (1 - s.pen) * 1400), grip = (s, P) => add3(nib(s, P), reach, 175); // the pencil leans to the lower right, and you hold it behind the point

// Framing: which point of the machine to look at, how many pixels a unit gets, and where that point sits on a 1440 by 900 page or a 390 by 844 phone.
const opening = { ...inked(7), yaw: -26, pitch: 16, up: 1, one: 1, all: 1, sum: 1, rest: 1, pick: 0, red: 1, veil: 0.35, names: 0, pen: 0, bx: 7.4, by: 5.2 };
const INKED = (P) => P.desk, NEURON = (P) => add3(hangs(OURS, P), [0, 0, 88]), TWELVE = (P) => [0, DECK, (P.rows[0] + P.rows.at(-1)) / 2 + 88], SEVEN = (P) => digitAt(7, P);
const shot = (set, look, [k, x, y], [K, X, Y]) => { const w = view({ ...opening, ...set }), a = w.p(look(PLAN[0])), b = w.p(look(PLAN[1])); return { set, room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], frame: [a[0] - x / k, a[1] - y / k, 1440 / k, 900 / k], tall: [b[0] - X / K, b[1] - Y / K, 390 / K, 844 / K] }; };
const { frame, tall, ...title } = shot({ yaw: -34 }, TWELVE, [0.55, 1056, 456], [0.41, 195, 340]);

export default {
  ask: "How can a machine read your handwriting by adding up ink?",
  opening, frame, tall,
  title: { ...title, frame, tall },
  beats: [
    { at: "r", say: "This is a 7, drawn on a board of 80 discs. Gold means ink, and so does the one red disc. Green means paper. The board is all the machine gets.", ...shot({ yaw: -16, pitch: 24, up: 0, one: 0, all: 0, sum: 0, rest: 0 }, INKED, [1.42, 470, 500], [0.74, 200, 400]) },
    { at: "l", say: "Above it sits one neuron. Its cords run down to the discs it cares about, and a cord pulls only when there is ink at the end of it.", ...shot({ yaw: -24, pitch: 18, up: 0, one: 0.86, all: 0, sum: 0, rest: 0 }, INKED, [0.98, 960, 672], [0.64, 190, 500]) },
    { at: "r", say: "This one cares most about the upper right, and the 7 has ink there. The pulls add up past a limit, and the neuron turns on.", ...shot({ yaw: -20, pitch: 18, up: 0, one: 1, all: 0, sum: 0, rest: 0 }, NEURON, [1.34, 580, 290], [0.98, 230, 250]) },
    { at: "tl", say: "Twelve neurons sit above the same ink. Each card shows where that neuron looks for a stroke. The machine found the strokes itself, by practicing on 30,000 digits.", ...shot({ yaw: -8, pitch: 18, sum: 0, up: 0 }, TWELVE, [0.92, 720, 390], [0.47, 195, 376]) },
    { at: "l", size: "l", say: "The next layer never sees the ink, only the strokes.", ...shot({ yaw: -28 }, TWELVE, [0.63, 1014, 630], [0.47, 195, 470]) },
    { at: "r", say: "Up here is one neuron for each digit. Gold cords pull for yes, and blue cords pull for no. All four strokes in this ink pull for 7. Every other digit gets at least one no.", ...shot({ yaw: -14, pitch: 12, pick: 1 }, SEVEN, [1.02, 496, 424], [0.6, 270, 250]) },
    { at: "l", say: "Change the ink to a 3. The upper right stroke is still there, so our neuron stays on. Others join it, and the 3 gets the highest total.", ...shot({ ...inked(3), yaw: -22, pitch: 20, veil: 0.2 }, TWELVE, [0.565, 985, 430], [0.41, 195, 350]) },
    { at: "r", say: "No disc is a 3, and no stroke is a 3 either. Each neuron adds up what is below it and turns on or stays off. Ink makes strokes, and strokes make a digit.", ...shot({ ...inked(3), yaw: -6, pitch: 28, veil: 0.15, names: 1 }, TWELVE, [0.54, 486, 440], [0.37, 195, 280]) },
  ],
  play: { at: "l", say: "Clear the board and write a digit with the pencil. Then write one that you can read and the machine can't.", ...shot({ ...inked(3), yaw: -8, pitch: 38, red: 0, pen: 1, veil: 0.1 }, TWELVE, [0.55, 960, 416], [0.35, 195, 244]) },
  handles: [{
    keys: ["bx", "by"], ranges: [[0.3, 7.7], [0.3, 9.7]], label: ["Pencil, left and right", "Pencil, up and down"], from: 9, keeps: true, value: (s) => { const { x, best } = run(s); return x.some((v) => v > 0.5) ? `The machine reads ${best}` : "The board is empty"; }, at: (s, env) => view(s).p(grip(s, of(env.tall))),
    drag(p, s, env) { // where the pencil touches the board, and every disc between there and where it was
      const P = of(env.tall), w = view(s), a = w.p(grip(s, P)), b = w.p(nib(s, P)), o = w.p(onDesk(0, 0, 16, P)), u = w.p(turned([P.C, 0, 0], LEAN)), v = w.p(turned([0, -P.C, 0], LEAN)), q = [p[0] + b[0] - a[0] - o[0], p[1] + b[1] - a[1] - o[1]], D = u[0] * v[1] - u[1] * v[0];
      const bx = clamp((q[0] * v[1] - q[1] * v[0]) / D, 0.3, 7.7), by = clamp((u[0] * q[1] - u[1] * q[0]) / D, 0.3, 9.7), out = { bx, by }, L = Math.ceil(dist([bx, by], [s.bx, s.by]) * 4) + 1;
      for (let k = 0; k <= L; k++) { const x = lerp(s.bx, bx, k / L), y = lerp(s.by, by, k / L); for (let i = 0; i < 80; i++) if (dist([(i % 8) + 0.5, Math.floor(i / 8) + 0.5], [x, y]) < 0.62) out[`p${i}`] = 1; }
      return out;
    },
  }],
  buttons: [{ name: "clear", label: "Clear the board", from: 9, lasts: 1, set: Object.fromEntries(range(80, (i) => [`p${i}`, 0])), says: "Every disc on the board is green, and the machine has no ink to read" }],
  thumb: 7, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look, tall } = env, P = of(tall), C = P.C, w = view(s, g, !tall && env.h < 520 ? 88 * g.px * phase(s.rest * (1 - s.up), 0, 1) : 0), N = run(s), // on a phone on its side the twelve hang lower, clear of the words above them
       red = (v, c) => mix(c, look.signal, v), ours = s.red, flat = (d, fn) => w.paint([0, 0, 0], fn, { nudge: d - w.depth([0, 0, 0]) });
    // ---- the mast, and the desk that leans on it with the ink
    const up = phase(s.up, 0.2, 1), last = P.rows.at(-1), tip = lerp(lerp(P.rows[0], last, phase(s.rest, 0, 0.5)), P.sum, phase(s.up, 0, 0.55)) + BEAM / 2, back = DECK + 30;
    // Every beam comes down the mast from above the page. The neighbors of our neuron wait behind its card and are dealt out to both sides, and the beam grows with them
    const far = [900 * (1 - phase(s.one, 0, 0.5)), 1000 * (1 - phase(s.rest, 0.15, 1))], mx = hangs(OURS, P)[0], reach0 = (12 / P.rows.length - 1) * 62, pad = P.wing - reach0, deal = (mx + reach0) * phase(s.rest, 0, 0.95), floor = (k) => P.rows.indexOf(hangs(k, P)[2]), shown = (k) => (k === OURS ? s.one : s.rest) > 0.01;
    const ends = P.rows.map((z, r) => (r ? [-P.wing, P.wing] : [Math.max(-P.wing, Math.min(-40, mx - deal - pad)), Math.min(P.wing, Math.max(mx + 90, mx + deal + pad))])), hang = (k) => { const [x, y, z] = hangs(k, P), r = floor(k); return [r ? x : clamp(x, mx - deal, mx + deal), y, z + far[r]]; };
    w.shadow([50, 10, 0], C * 4 + 165, 250, 0.5);
    w.lathe({ at: [0, back, 0], profile: [[92, 0], [92, 14], [70, 22], [26, 34], [18, 60]], creases: [1], color: look.plum, depth: 1200 }).cylinder({ at: [0, back, 40], r: 12, h: tip - 40, n: 28, color: look.copper, depth: 1190 }).sphere({ at: [0, back, tip + 12], r: 17, color: look.copper, depth: 1189 });
    const board = (a, b, h, lift, color, depth) => w.box({ at: add3(P.desk, turned([0, 0, lift], LEAN)), turn: LEAN, size: [a, b, h], color, depth, width: 1.3 });
    const sill = [-4 * C - 39, -P.half * 0.5 - 61.5, 20]; w.box({ at: [0, sill[1] + 55.5, 0], size: [8 * C + 130, 110, 40], color: look.plum, depth: 1120, width: 1.3 });
    if (s.names > 0.01) w.decal(sill, [1, 0, 0], [0, 0, -1], () => g.type("Ink", [0, 1], 32, { fill: look.cream, anchor: "start", alpha: s.names }), { nudge: 1119 - w.depth(sill) });
    board(8 * C + 74, 2 * P.half + 14, 30, -32, look.plum, 1110); board(8 * C + 30, 10 * C + 30, 9, -2, look.cream, 1100);
    N.x.forEach((v, i) => bit(w, look, { at: onDesk((i % 8) + 0.5, Math.floor(i / 8) + 0.5, 13, P), on: v, r: C * 0.4, turn: [["x", TILT - 90]], color: i === SPOT ? red(ours, look.amber) : undefined, depth: 1000 - i * 0.1 }));
    // ---- a cord is as thick as its weight, gold for yes and blue for no. With no ink under it, it hangs loose. It comes down from the end that adds
    const edge = w.p(onDesk(4, 0, 0, P))[1], foot = w.p(onDesk(4, 4.5, 0, P))[1], fade = (c, v) => (v >= 1 ? c : g.linear([0, edge], [0, foot], [[0, c], [1, see(c, v)]]));
    const cord = (from, to, { color, thick, alpha, tight = 1, slack = 0, line = 0, veil = 1 }) => {
      if (alpha < 0.01) return; const a = w.p(from), b = w.p(to), sag = slack * dist(a, b) * 0.18, pts = range(slack ? 13 : 2, (i) => { const u = 1 - (i / (slack ? 12 : 1)) * clamp(tight * 1.17); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + sag * 4 * u * (1 - u)]; });
      const t = Math.max(thick, lerp(1.1, 2.4, line) * g.px); if (line) g.line(pts, { stroke: look.edge, thick: t + 1.7 * g.px, alpha: alpha * line }); g.line(pts, { stroke: fade(color, veil), thick: t, alpha });
    }, eye = (at, a) => a > 0.01 && g.circle(w.p(at), 6.5, { fill: look.copper, stroke: look.edge, width: 1, alpha: a });
    const low = (k) => add3(hang(k), [0, 0, -BEAM / 2 - 5]), high = (k) => upOn(hang(k), STACK - BEAM / 2 - 3, s);
    const taut = phase(s.one, 0.35, 0.82); // the cords come down once the beam is in its place
    flat(900, () => {
      for (const k of [...range(12).filter((i) => i !== OURS), OURS]) {
        const mine = k === OURS, alone = mine ? 1 - s.all : 0, show = mine ? 1 : phase(s.all, 0, 0.12); if (!shown(k)) continue;
        const list = range(80).filter((i) => Math.abs(SEES[k][i]) > (mine ? 1 : 2) && i !== (mine ? SPOT : -1)).sort((a, b) => N.x[a] - N.x[b] || Math.abs(SEES[k][a]) - Math.abs(SEES[k][b])), at = low(k);
        for (const i of list) { const v = SEES[k][i], live = N.x[i]; cord(spotAt(i, P), at, { color: v > 0 ? look.amber : look.blue, thick: 0.9 + Math.abs(v) * 0.36, tight: mine ? taut : phase(s.all, 0.4, 1), slack: 1 - live * (mine ? s.one : 1), alpha: show * Math.max(live * lerp(0.35, 1, N.on[k]), alone * 0.45), line: alone * live, veil: lerp(1, s.veil, s.all) }); }
        if (mine) cord(spotAt(SPOT, P), at, { color: red(ours * phase(N.x[SPOT], 0.4, 0.6), look.amber), thick: lerp(3, 6, ours), tight: taut, slack: (1 - N.x[SPOT]) + (1 - s.one) * 0.5, alpha: phase(N.x[SPOT] + alone * 0.4, 0, 0.4), line: ours, veil: lerp(1, s.veil, 1 - ours) });
        eye(at, 1);
      }
    });
    // ---- beams, with a copper knob at each end. The lower one grows as more neurons come to stand on it
    const beam = (x0, x1, z, depth, alpha, name) => {
      if (alpha < 0.01) return; w.box({ at: [(x0 + x1) / 2, DECK, z - BEAM / 2], size: [x1 - x0, 34, BEAM], color: look.plum, depth, alpha, width: 1.2 }); for (const x of [x0 - 6, x1 + 6]) w.sphere({ at: [x, DECK, z], r: 12, color: look.copper, depth: depth + (x > 0 ? -0.1 : 0.1), alpha });
      if (s.names > 0.01) w.decal([x0 + 26, DECK - 17.5, z], [1, 0, 0], [0, 0, -1], () => g.type(name, [0, 1], 32, { fill: look.cream, anchor: "start", alpha: s.names }), { nudge: depth - 0.2 - w.depth([x0 + 26, DECK - 17.5, z]) });
    };
    P.rows.forEach((z, r) => beam(...ends[r], z + far[r], 700 - r * 200, (r ? s.rest : s.one) > 0.01 ? 1 : 0, r ? "" : "Strokes"));
    // ---- twelve neurons: a card that shows its weights, and a disc that says yes or no
    for (let k = 0; k < 12; k++) {
      if (!shown(k)) continue; // a card further out stands further back while they are dealt
      const foot = hang(k), D = 690 - floor(k) * 200 + (floor(k) ? 0 : Math.abs(hangs(k, P)[0] - mx) / 200), back = lean(s), top = STACK - BEAM / 2 - DISC, q = CARD[0] / 9.2, face = add3(upOn(foot, CARD[1] / 2 + 1, s), turned([0, -4.5, 0], back));
      w.cylinder({ at: upOn(foot, top - DISC * 1.5, s), turn: back, r: 4.5, h: DISC * 0.7, n: 16, color: look.copper, depth: D + 1 });
      tile(w, look, { at: upOn(foot, CARD[1] / 2 + 1, s), size: CARD, h: 8, turn: back, depth: D, cast: 0 });
      w.decal(face, [1, 0, 0], turned([0, 0, -1], back), () => SEES[k].forEach((v, i) => { const m = Math.abs(v) < 3 ? 0 : clamp(Math.abs(v) / 8), r = q * (m ? 0.26 + 0.22 * m : 0.1); g.rect(((i % 8) - 3.5) * q - r, (Math.floor(i / 8) - 4.5) * q * 1.04 - r, 2 * r, 2 * r, { fill: !m ? shade(look.cream, -0.2) : v > 0 ? shade(look.amber, -0.14) : look.blue }); }), { nudge: D - 0.05 - w.depth(face) });
      bit(w, look, { at: upOn(foot, top, s), on: N.on[k], r: DISC, turn: back, color: k === OURS ? red(ours, look.amber) : undefined, depth: D - 1 });
    }
    // ---- the second layer: ten sums of the same twelve. The more a digit gets, the higher it stands
    if (up > 0.01) {
      const fall = (1 - up) * 1000, lift = (d) => add3(digitAt(d, P), [0, 0, fall]);
      P.rows.forEach((z, r) => { for (const hot of [0, 1]) flat(hot || r === P.rows.length - 1 ? 400 - hot : 600, () => { for (let d = 0; d < 10; d++) if ((d === N.best) === !!hot) for (const k of range(12).sort((a, b) => N.on[a] - N.on[b])) {
        const v = ADDS[d][k]; if (Math.abs(v) < 0.5 || hangs(k, P)[2] !== z) continue;
        cord(high(k), add3(lift(d), [0, 0, -BEAM / 2 - 5]), { color: v > 0 ? red(hot && k === OURS ? ours : 0, look.amber) : look.blue, thick: 0.8 + Math.abs(v) * (hot ? 1.25 : 0.95), tight: phase(s.sum, 0.45, 1), alpha: phase(s.sum, 0.42, 0.5) * N.on[k] * (hot ? 1 : lerp(0.72, 0.2, s.pick)), line: hot * 0.9 });
      } if (hot) for (let d = 0; d < 10; d++) eye(add3(lift(d), [0, 0, -BEAM / 2 - 5]), 1); }); });
      beam(-P.wing, P.wing, P.sum + fall, 300, 1, "Digits");
      for (let d = 0; d < 10; d++) {
        const o = lift(d), rise = 14 + P.rise * smooth(part(N.totals[d], -7, 11)), hot = d === N.best ? N.sure : 0, H = P.card * 1.16;
        w.cylinder({ at: [o[0], o[1], o[2] + BEAM / 2], r: 6, h: rise, n: 18, color: look.copper, depth: 280 });
        tile(w, look, { at: [o[0], o[1], o[2] + BEAM / 2 + rise + H / 2], text: String(d), size: [P.card, H], h: 14, turn: lean(s), color: red(hot, look.cream), ink: mix(look.ink, look.cream, hot), depth: 270, cast: 0 });
      }
    }
    // ---- the pencil
    if (s.pen > 0.01) { const n = nib(s, P); w.lathe({ at: n, turn: HOLD, profile: [[0.5, 0], [6, 24], [21, 88]], color: look.cream, depth: 200 }).lathe({ at: n, turn: HOLD, profile: [[0.5, 0], [6.6, 25]], color: look.ink, depth: 199 }).extrude({ shape: range(6, (i) => [21.5 * Math.cos(rad(i * 60)), 21.5 * Math.sin(rad(i * 60))]), h: 200, at: add3(n, reach, 86), turn: HOLD, color: look.plum, depth: 198 }); }
    w.done();
  },
  notes: {
    answer: "The first layer adds up ink. Each of its neurons turns on when its total passes a limit, which happens when the ink matches a stroke it has learned to look for. The next layer adds up the neurons that turned on, with one total for each digit. The highest total is the answer. That is a neural network.",
    meet: [
      ["Bank checks", "A network called LeNet read the amounts written on checks. By 2001 it was handling about 20 million a day, a tenth of all the checks in the United States."],
      ["Your phone's camera", "Photos sorted by face, or a plant named from its leaf, come from networks with many more layers. Early layers find edges, and later ones find shapes."],
      ["This page", "The network here is real. It practiced on 30,000 digits that a program drew and bent out of shape. Shown 10,000 new ones, it got 9,955 right."],
    ],
    number: ["1,080", "The number of weights in the machine on this page: 80 for each of 12 neurons, then 12 for each of 10. The weakest get no cord in the drawing. Large language models have billions."],
    wrong: ["Somewhere inside, a neuron knows what a 7 looks like.", "In this network the neuron for 7 never sees the ink. All it holds is a certain mix of strokes, and most of those strokes help other digits too."],
    about: { name: "Neural network", wiki: "https://en.wikipedia.org/wiki/Neural_network_(machine_learning)" }, see: ["computing/neuron", "computing/gradient-descent", "ai/convolution", "ai/backpropagation"],
  },
};
