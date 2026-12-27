// A battery, a lamp and a switch on a dark board, joined into one ring. The wire is full of electrons from the start, so what matters is
// whether there is a way around. `run` counts electrons; it moves only while the ring is closed, and everywhere at once.
import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, phase, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { CELL, KNIFE, LAMP, cell, knife, lamp, slab, spark } from "./parts.mjs";
import { bend, strand, tally } from "./_circuit.mjs";
import look from "./look.mjs";

// Where things stand on the board: x right, y away, z up. A phone gets a narrower, deeper board.
const plus = (o, q) => o.map((v, i) => v + q[i]);
const WIDE = { LA: [250, 90, 0], CE: [-330, 60, 0], SW: [0, -250, 0], board: [-20, -40, 1140, 750],
  out: [[-88, 188, 10], [0, 205, 7], [80, 186, 7], [112, 140, 12]],
  back: [[-200, -254, 14], [-330, -232, 7], [-450, -150, 7], [-506, -30, 8], [-502, 50, 70], [-480, 62, 240], [-442, 62, 400], [-388, 60, 446], [-342, 60, 438]],
  front: [[200, -255, 14], [330, -210, 7], [425, -95, 7], [425, 25, 9], [385, 78, 44]], skip: [[190, -250, 14], [215, -200, 7], [185, -120, 7], [140, -50, 10], [134, 34, 44]] };
const TALL = { LA: [185, 110, 0], CE: [-213, 90, 0], SW: [0, -420, 0], board: [-10, -760, 890, 2200],
  out: [[-14, 216, 10], [24, 226, 7], [48, 205, 7], [60, 158, 14]],
  back: [[-200, -420, 14], [-292, -365, 7], [-342, -225, 7], [-356, -50, 8], [-354, 60, 70], [-344, 90, 240], [-316, 90, 400], [-267, 90, 446], [-225, 90, 438]],
  front: [[195, -418, 14], [300, -350, 7], [354, -180, 7], [350, 20, 9], [318, 94, 44]], skip: [[190, -415, 14], [228, -330, 7], [185, -180, 7], [96, -50, 10], [68, 54, 44]] };
for (const L of [WIDE, TALL]) {
  const m = plus(L.CE, CELL.minus);
  L.outPath = bend([m, plus(m, [6, 4, 32]), plus(m, [50, 22, 30]), plus(m, [94, 52, -110]), plus(m, [120, 86, -275]), ...L.out, plus(L.LA, LAMP.minus)], 26);
  L.backPath = bend([plus(L.SW, KNIFE.left), ...L.back, plus(L.CE, CELL.plus)]);
}
const tilt = (s, tall) => rad(s.pitch + (tall ? 20 * clamp((64 - s.pitch) / 40) : 0));
const flat = ([x, y, z], a) => [x, -(y * Math.sin(a) + z * Math.cos(a))];
// The loose end of the front wire: e = 0 on the lamp's far post, 1 on its near post, in between carried around the front of the lamp.
const snap = (e) => clamp((e - 0.07) / 0.86);
const endAt = (L, e) => { const k = snap(e), u = Math.sin(Math.PI * k); return [L.LA[0] + lerp(90, -90, k), L.LA[1] - 150 * u, 54 + 60 * u]; };
const frontPath = (L, e) => { const k = snap(e), u = Math.sin(Math.PI * k), n = L.front.length; return bend([plus(L.SW, KNIFE.right), ...L.front.map((p, i) => { const f = clamp((i - n + 3) / 2) * u; return [lerp(p[0], L.skip[i][0], k), lerp(p[1], L.skip[i][1], k) - 95 * f, lerp(p[2], L.skip[i][2], k) + 26 * f]; }), endAt(L, e)]); };
/** The parts of a wire that lie on the board or close above it, thrown a little to the lower right as their shadow. */
const cast = (g, K, pts, a, k = 1) => { for (const top of [9, 12, 15]) { let on = []; const lay = () => { if (on.length > 1) g.line(on, { stroke: K.shadow, thick: 15, alpha: 0.17 * k }); on = []; }; for (const [x, y, z] of pts) z < top ? on.push(flat([x + 5 + z * 0.45, y - 5 - z * 0.35, 0], a)) : lay(); lay(); } };
const WOOD = shade(mix(look.edge, look.copper, 0.2), 0.075); // the board as it looks from close up, for the ground behind the words
const count = tally(), START = 312; // the counters have been running for a while

export default {
  ask: "Why does a lamp need two wires?",
  live: true, still: 0.6,
  opening: { pitch: 24, second: 1, open: 0, end: 0, tallies: 0 },
  frame: [-580, -460, 1130, 650], tall: [-350, -430, 700, 900],
  title: { set: { pitch: 17 }, frame: [-530, -450, 1060, 600], tall: [-366, -430, 732, 850], room: [0.08, 0.045, 1, 0.742] },
  beats: [
    { say: "A battery, a lamp and one wire between them. The lamp stays dark.", set: { second: 0, pitch: 20 }, frame: [-580, -452, 1160, 628], tall: [-366, -450, 732, 900], at: "bl" },
    { say: "The wire is far from empty. Copper is full of loose electrons, from end to end, before any battery comes near it. (They dart about at random all the time. Here we draw only how they drift along.)", set: { second: 0 }, frame: [-34, -110, 68, 40], tall: [-16, -210, 60, 72], at: "bl", on: WOOD },
    { say: "The battery pushes on them. But past the lamp is a dead end, and no electron can drift on unless the one in front does too.", set: { second: 0 }, frame: [205, -225, 340, 300], tall: [150, -240, 260, 340], at: "r" },
    { say: "A second wire gives them a way back, and the lamp lights.", size: "l", set: {}, frame: [-580, -450, 1130, 640], tall: [-366, -430, 732, 900], room: [0.03, 0.24, 0.97, 0.965], at: "tr" },
    { say: "From above it is one ring, and it works like a bicycle chain. Every electron pushes the next, so all of them set off at almost the same moment.", set: { pitch: 64 }, frame: [-560, -320, 1080, 640], tall: [-386, -350, 772, 860], room: [0, 0.06, 1, 0.86], tallRoom: [0, 0.06, 1, 0.84], at: "bl" },
    { say: "Count them on each side of the lamp. As many come out as went in. The lamp takes some of their push and keeps none of them.", set: { tallies: 1 }, frame: [50, -290, 490, 340], tall: [0, -290, 400, 480], at: "r" },
    { say: "Open the switch, and the drift stops everywhere, on both sides of the gap. Each electron can drift on only if the one ahead does too, and it takes two wires to close the ring.", set: { open: 0.75 }, frame: [-260, -330, 660, 500], tall: [-260, -330, 520, 760], at: "bl" },
  ],
  play: { say: "Swing the switch open and shut. Then move the end of the wire at the lamp. One place closes the ring and still leaves the lamp dark. (With a real battery, that wire gets hot enough to burn you.)", set: { open: 0, end: 0 }, frame: [-560, -470, 1110, 670], tall: [-366, -430, 732, 900], at: "tr" },
  handles: [
    { key: "open", min: 0, max: 1, label: "How far the switch is open", from: 7, value: (s) => (s.open > 0.06 ? `${Math.round(s.open * 62)} degrees open, nothing moves and the lamp is dark` : snap(s.end) < 0.03 ? "Shut, the ring is closed and the lamp is lit" : "Shut, but the ring does not run through the lamp"), at: (s, env) => flat(KNIFE.tip(s.open, (env.tall ? TALL : WIDE).SW), tilt(s, env.tall)) },
    { key: "end", min: 0, max: 1, label: "Where the end of the wire is, from the lamp's far post to its near post", from: 8, value: (s) => { const k = snap(s.end), shut = s.open < 0.06; return k < 0.03 ? `On the far post, the lamp is ${shut ? "lit" : "dark, because the switch is open"}` : k > 0.97 ? `On the near post, ${shut ? "the electrons race around and skip the lamp" : "but the switch is open"}` : "In the air, the ring is open and the lamp is dark"; }, at: (s, env) => flat(endAt(env.tall ? TALL : WIDE, s.end), tilt(s, env.tall)) },
  ],
  draw(g, s, env) {
    const { look: K, t, tall } = env, L = tall ? TALL : WIDE, a = tilt(s, tall), w = space(g, { yaw: 0, pitch: (a * 180) / Math.PI, at: [0, 0] });
    // ---- is there a way around, and does it go through the lamp?
    const k = snap(s.end), shut = 1 - clamp((s.open - 0.015) / (env.hands ? 0.11 : 0.2)), there = phase(s.second, 0.84, 1), lit = there * shut * (1 - clamp(k / 0.03)), short = there * shut * (1 - clamp((1 - k) / 0.03));
    const [run, through] = count(t, [4 * lit + 15 * short, 4 * lit], env.thumb);
    // ---- the board, with the light of the lamp lying on it
    const [bx, by, bw, bd] = L.board, wood = mix(K.edge, K.copper, 0.2);
    slab(w, { at: [bx, by, -26], size: [bw, bd, 26], r: 30, color: wood, layer: -6 });
    w.paint([bx, by, 0], () => {
      const c = ([x, y]) => flat([bx + x * bw / 2, by + y * bd / 2, 0], a), rim = [[-0.985, -0.975], [0.985, -0.975], [0.985, 0.975], [-0.985, 0.975]].map(c), lampAt = flat(L.LA, a), se = Math.sin(a);
      g.with({ clip: rim }, () => {
        const grain = range(34, (i) => range(15, (j) => c([-1 + j / 7, -0.97 + (i + 0.7 * hash(i, 3)) / 17.4 + 0.012 * Math.sin(j * 0.8 + i * 0.9) + 0.03 * hash(i, 8) * Math.exp(-((j - 14 * hash(i, 5)) ** 2) / 5)])));
        grain.forEach((l, i) => g.line(l, { stroke: i % 3 ? shade(wood, -0.35) : shade(wood, 0.16), width: 0.8 + hash(i, 2), alpha: 0.34 }));
        if (lit > 0.01) g.with({ at: lampAt, scale: [1, se] }, () => g.glow([0, 0], 620, mix(K.vermilion, K.charge, 0.5), 0.62 * lit).glow([0, 0], 260, mix(K.vermilion, K.charge, 0.6), 0.4 * lit));
        const v = env.view, fine = clamp((190 - v[2] + v[0]) / 120); // pores of the wood, seen only from close up
        if (fine > 0) for (let i = Math.floor(v[0] / 9) - 1; i * 9 < v[2]; i++) for (let j = Math.floor(v[1] / 2.6); j * 2.6 < v[3]; j++) { const h = (k) => hash(i * 71 + j, k), x = (i + h(51)) * 9, y0 = (j + h(52)) * 2.6; g.line([[x, y0], [x + 5 + 9 * h(53), y0 + 0.3 * h(54) - 0.15]], { stroke: shade(wood, h(55) > 0.3 ? -0.45 : 0.2), thick: 0.1 + 0.2 * h(56), alpha: 0.4 * fine, cap: "round" }); }
        cast(g, K, L.outPath, a); if (s.second > 0.8) for (const l of [frontPath(L, s.end), L.backPath]) cast(g, K, l, a, phase(s.second, 0.8, 1));
      });
      for (const q of [[-0.95, -0.92], [0.95, -0.92], [0.95, 0.92], [-0.95, 0.92]]) { const p = c(q); g.ellipse(p, 9, 9 * se, { fill: K.brass, stroke: K.edge, width: 1 }).line([[p[0] - 6, p[1] + 2 * se], [p[0] + 6, p[1] - 2 * se]], { stroke: K.edge, thick: 2 }); }
    }, { layer: -5 });
    // ---- the first wire: battery, wire, lamp
    w.shadow([...L.CE.slice(0, 2), 0], 118, 118, 0.6); w.shadow([...L.LA.slice(0, 2), 0], 138, 138, 0.6);
    cell(w, K, { at: L.CE }); lamp(w, K, { at: L.LA, lit, run: through });
    const warm = (c) => mix(c, K.vermilion, 0.6 * short);
    strand(w, K, L.outPath, { run, color: warm(K.copper), hot: short });
    // ---- the far side of the lamp: a cut end until the second wire comes
    const front = frontPath(L, s.end).reverse();
    if (s.second < 1) { const stub = front.slice(0, 40); strand(w, K, stub, { run: through }); w.sphere({ at: plus(stub.at(-1), [0, 0, -1]), r: 6.6, color: shade(K.copper, 0.25), gloss: 0.3 }); }
    if (s.second > 0.005) {
      const off = [0, -1700 * (1 - phase(s.second, 0, 0.8)), 110 * (1 - phase(s.second, 0.62, 1))], mv = (l) => (s.second < 1 ? l.map((p) => plus(p, off)) : l), SW = plus(L.SW, off);
      w.shadow([SW[0], SW[1], 0], 190, 70, 0.55 * there);
      knife(w, K, { at: SW, open: s.open, run: -run });
      strand(w, K, mv(front), { run, color: warm(K.copper), hot: short }); strand(w, K, mv(L.backPath), { run, color: warm(K.copper), hot: short });
      if (k > 0) w.sphere({ at: plus(endAt(L, s.end), [0, 0, -7]), r: 9, color: K.brass, layer: 1 });
      // a small spark where the ring opens or closes
      const seed = Math.floor(t * 14), hiss = (v) => clamp(v / 0.02) * clamp((0.2 - v) / 0.1);
      const ang = rad(s.open * 62), jaw = plus(L.SW, [78, -10, 62]), blade = plus(L.SW, [-78 + 156 * Math.cos(ang), -10, 52 + 156 * Math.sin(ang)]);
      if (there > 0.99 && (k < 0.03 || k > 0.97) && hiss(s.open) > 0) w.paint(jaw, () => spark(g, K, w.p(jaw), w.p(blade), { k: hiss(s.open), seed }), { layer: 3 });
      for (const [far, x] of [[k, 90], [1 - k, -90]]) if (shut > 0.9 && hiss(far * 2.4) > 0) { const p = plus(L.LA, [x, 0, 66]); w.paint(p, () => spark(g, K, w.p(p), w.p(endAt(L, s.end)), { k: hiss(far * 2.4), seed }), { layer: 3 }); }
    }
    // ---- brass hoops that count what passes. They sit a whole number of electrons from the lamp, so both click at the same moment
    if (s.tallies > 0.01 || short > 0.01) {
      const hoop = (pts, from) => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(...pts[i].map((v, j) => v - pts[i - 1][j]))); const n = Math.round(cum.at(-1) / 20), d = (cum.at(-1) / n) * (from < 0 ? n + from : from), i = cum.findIndex((c) => c >= d), u = (d - cum[i - 1]) / (cum[i] - cum[i - 1]); return { c: pts[i].map((v, j) => lerp(pts[i - 1][j], v, u)), d: pts[i].map((v, j) => v - pts[i - 1][j]) }; };
      const n = START + Math.floor(run + 1e-6), drop = 260 * (1 - phase(s.tallies, 0, 0.9));
      if (s.tallies > 0.01) for (const [h, word, at] of [[hoop(L.outPath, -6), "in", [0, tall ? 38 : 56]], [hoop(front, 6), "out", tall ? [-44, 4] : [58, -8]]]) {
        const m = Math.hypot(...h.d), d = h.d.map((v) => v / m), hz = Math.hypot(d[0], d[1]), side = [-d[1] / hz, d[0] / hz, 0], up = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]];
        const mid = plus(h.c, [0, 0, drop]), ring = range(61, (i) => { const q = (i / 60) * Math.PI * 2; return mid.map((v, j) => v + 13.5 * (Math.cos(q) * side[j] + Math.sin(q) * up[j])); }), near = ring.map((p) => w.depth(p) < w.depth(mid));
        const from = near.findIndex((v, i) => v && !near[(i + 59) % 60]), turn = range(61, (i) => w.p(ring[(from + i) % 60])), arcs = [turn.slice(0, 31), turn.slice(30)];
        arcs.forEach((l, back) => w.paint(mid, () => g.line(l, { stroke: K.edge, thick: 6.4, cap: "butt" }).line(l, { stroke: shade(K.brass, back ? -0.35 : 0), thick: 4.6, cap: "butt" }).line(l.map(([x, y]) => [x - 0.7, y - 0.9]), { stroke: shade(K.brass, back ? -0.1 : 0.5), thick: 1.4, cap: "butt" }), { nudge: back ? 40 : -150 }));
        w.label(`${n}`, plus(h.c, [0, 0, drop]), { size: tall ? 20 : 27, bold: true, alpha: phase(s.tallies, 0.7, 1), shift: at }); w.label(word, plus(h.c, [0, 0, drop]), { size: tall ? 14 : 18, color: K.ink, alpha: phase(s.tallies, 0.7, 1), shift: [at[0], at[1] + (tall ? 21 : 30)] });
      }
      if (short > 0.01) w.label("Short circuit", plus(L.LA, [0, -190, 0]), { size: 16, bold: true, alpha: short, shift: [0, 0] });
    }
    w.done();
  },
  notes: {
    answer: "A lamp needs two wires because electrons have to go around. A wire is already full of electrons, so none can drift forward unless the ones ahead do too. One wire ends in a dead end. A second wire leads them back to the battery, the ring closes, and all of them move together. A closed ring like this is called a circuit.",
    meet: [["Birds on a power line", "A bird that sits on one wire is safe, because it gives the current no way back. A person who touches that wire while standing on the ground does, and it can kill."], ["A car's headlights", "Often one wire runs to the lamp. The way back is the steel body of the car, which is joined to the battery's minus post."], ["A flashlight", "The spring under the batteries is part of the loop. So is the strip of metal, or the metal case, that leads back up to the lamp."], ["The two pins of a plug", "One pin leads in and one leads out. In a wall outlet the electrons only shuffle back and forth, and they still need both."]],
    number: ["13 cm", "How far an electron drifts in an hour along a copper wire of 1 square millimeter that carries half an ampere. The lamp lights almost at once, because the whole ring starts together."],
    wrong: ["The lamp uses up the electricity, so less of it comes back.", "Exactly as many electrons return to the battery as leave it. The lamp turns their energy into heat and light."],
    about: { name: "Electrical network", wiki: "https://en.wikipedia.org/wiki/Electrical_network" }, see: ["electricity/battery", "electricity/resistance", "mechanics/belt-drive"],
  },
};
