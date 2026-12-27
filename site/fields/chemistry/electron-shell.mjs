import { add, clamp, cubic, along, hash, lerp, phase, range, rad } from "../../engine/math.mjs";
import { electron } from "./parts.mjs";
import { BEAD, NAMES, SYM, beadAt, mist, nest, seatOf } from "./_electron-shell.mjs";

// The page takes place on the periodic table, one unit for every atom: sodium sits at 0,0 in its bottom left corner.
const COL = 310, cell = (z, tall) => { const ROW = tall ? 570 : 350; return z <= 2 ? [(z === 1 ? 0 : 7) * COL, -2 * ROW] : z <= 10 ? [(z - 3) * COL, -ROW] : [(z - 11) * COL, 0]; };
const FDIRS = [315, 45, 135, 225], MET = (tall) => (tall ? { ne: [96, 232], fl: [121, 652], hold: [120, -226] } : { ne: [275, 0], fl: [300, -285], hold: [214, -168] }); // where the two are met before they take their places, and where the lost electron is seen leaving
const road = (a, b, c, t) => (t <= 1 ? [lerp(a[0], b[0], t), lerp(a[1], b[1], t)] : [lerp(b[0], c[0], t - 1), lerp(b[1], c[1], t - 1)]);
const lifts = (s, tall) => [265 * phase(s.lift, 0.12, 1), 152 * phase(s.lift, 0, 0.82), 0].map((v) => v * (tall ? 1.25 : 1)); // a phone has room to lift them higher
const hero = (s, tall) => ({ pitch: s.pitch, lifts: lifts(s, tall), lean: s.lean * (tall ? 0.75 : 1) });
const grip = (s) => { const i = Math.floor(s.z + 1e-6), f = s.z - i, a = beadAt(s.z, i, { pitch: s.pitch }); if (f < 1e-4) return a; const b = beadAt(s.z, i + 1, { pitch: s.pitch }); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };
/** How many more electrons the outer layer of atom number n has room for. */
const gaps = (n) => (n <= 2 ? 2 : n <= 10 ? 10 : 18) - n;
/** The atom the hand chose last. down: 0 on the way up, 1 on the way down, 2 when it has come all the way to the third electron. The place of the second lies between those of the third and the fourth, so where the hand is cannot tell whether it wants to go into the first layer or past it. Where it came from can. */
const hand = { z: 11, down: 0 };
function choose(p, s) {
  if (Math.abs(s.z - hand.z) >= 1.6) Object.assign(hand, { z: Math.round(s.z), down: 1 }); // the bead slides after the hand, so its last choice counts, unless something else has set the number
  const { z } = hand, d = (n) => { if (n < 1 || n > 18) return Infinity; const q = beadAt(n, n, { pitch: s.pitch }); return Math.hypot(p[0] - q[0], p[1] - q[1]); };
  if (z === 3 && hand.down === 1 && d(3) < 0.66 * d(2)) hand.down = 2;
  let best = z, far = Infinity; // only the neighbors: the way through the layers is one long spiral
  for (const n of [z, z - 1, z + 1, ...(z === 2 && hand.down && d(4) < 40 ? [4] : [])]) { if (z === 3 && n === 2 && hand.down !== 2 && d(2) > 3) continue; if (d(n) < far - 4) { far = d(n); best = n; } }
  if (best !== z) hand.down = best < z ? 1 : 0; hand.z = best; return best;
}

export default {
  ask: "Neon reacts with nothing. Sodium has one more electron, and it can explode in water. Why?",
  opening: { pitch: 50, lift: 0, lean: 0, cups: 0, shell: 0, gone: 0, mist: 0, night: 0, neon: 0, fluor: 0, stray: 0, table: 0, aside: 0, count: 0, z: 11, name: 0 },
  frame: [-170, -150, 340, 320], tall: [-170, -190, 340, 380],
  title: { set: { lift: 1, lean: 0.42, pitch: 38 }, frame: [-165, -262, 360, 425], tall: [-156, -302, 312, 484], room: [0.47, 0.08, 0.99, 0.96] },
  beats: [
    { say: "Cut a sodium atom open, and its electrons, the gold beads, sit in layers. The ball in the middle is the nucleus, and it pulls on every one of them. It is drawn much too big.", at: "r", set: { pitch: 58 }, tall: [-158, -185, 316, 370], room: undefined },
    { say: "The first layer has room for two electrons. The second has room for eight. Both are full, so the eleventh has to start a third layer, all alone.", at: "l", set: { lift: 1, pitch: 24, count: 1 }, frame: [-165, -285, 330, 445], tall: [-158, -352, 378, 524] },
    { say: "Real electrons have no cups and no seats. Each is spread out like a mist. Drawn to scale, the first ten crowd the nucleus. The eleventh is far out, where the pull is weak.", at: "r", flood: "night", set: { pitch: 90, cups: 1, shell: 1, mist: 1, night: 1 }, frame: [-260, -250, 520, 500], tall: [-240, -300, 480, 600] },
    { say: "So sodium loses that one easily, even to water.", at: "r", set: { gone: 1, pitch: 50 }, frame: [-156, -186, 392, 366], tall: [-158, -262, 316, 440] },
    { say: "What stays behind is ten electrons in two full layers, the same ten that neon starts with. Pulling off another would take nine times the energy.", at: "bl", set: { shell: 1, gone: 2, neon: 1, pitch: 50 }, frame: [-90, -115, 490, 260], tall: [-84, -92, 300, 462] },
    { say: "Neon has no gap to fill and no electron to spare.", size: "l", at: "tl", set: { shell: 1, gone: 2, neon: 1, stray: 1, aside: 1, pitch: 66 }, frame: [140, -112, 250, 215], room: [0.36, 0.21, 1, 1.05], tall: [-29, 107, 190, 240] },
    { say: "One too few is as restless as one too many. Fluorine has a gap close to its nucleus, where the pull is strong. It tears an electron from almost anything.", at: "l", set: { shell: 1, gone: 2, neon: 1, stray: 2, aside: 1, fluor: 1, pitch: 66 }, frame: [180, -440, 240, 275], tall: [8, 465, 226, 325] },
    { say: "Set out the first eighteen atoms, a new row for each new layer. That is the top of the periodic table. The full ones, on the right, leave everything alone. One electron more starts a new row, far out and easy to lose.", at: "tc", set: { neon: 2, fluor: 2, stray: 3, table: 1, pitch: 62 }, frame: [-150, -840, 2480, 1040], tall: [-150, -1300, 2480, 1580], room: [0.03, 0.1, 0.97, 0.97] },
  ],
  play: { say: "Take hold of the last electron and lead it around. Every step adds one more, and one more plus to the nucleus, so it is a new atom each time. Find the three with no gaps.", at: "r", set: { pitch: 62, name: 1, table: 0, neon: 2, fluor: 2, stray: 3 }, frame: [-175, -165, 350, 400], tall: [-162, -190, 324, 420], room: undefined },
  handles: [{ key: "z", min: 1, max: 18, step: 1, glide: true, label: "Number of electrons", value: (s) => { const n = Math.round(s.z), left = gaps(n); return `${NAMES[n - 1]}: ${n} ${n === 1 ? "electron" : "electrons"}, ${left ? `${left} ${left === 1 ? "gap" : "gaps"} in the outer layer` : "every layer full"}`; }, from: 9, at: (s) => grip(s), drag: choose }],
  thumb: 1, strip: [0, 2, 3, 8],
  draw(g, s, env) {
    const { look, tall } = env, H = hero(s, tall), met = MET(tall), home = (n) => cell(n, tall), fall = [1500 * phase(s.cups, 0.3, 1) ** 1.4, 1500 * phase(s.cups, 0.15, 0.9) ** 1.4, 2600 * phase(s.shell, 0, 0.8) ** 1.4], z = s.z, i = Math.floor(z + 1e-6), f = z - i;
    if (s.night > 0) g.flood(look.night, { alpha: s.night });
    // the other atoms of the table rise from below the page, row by row in the order of their electrons, each with its letters under it
    const letters = (n, at, a = 1) => { if (a > 0 && !env.thumb) g.type(SYM[n - 1], add(at, [0, tall ? 238 : 186]), tall ? 98 : 46, { fill: look.ink, anchor: "middle", alpha: a }); };
    if (s.table > 0) for (let n = 1; n <= 18; n++) { if (n > 8 && n < 12) continue; const late = (0.36 * (n - 1)) / 17, q = 1 - phase(s.table, late, late + 0.5), at = add(home(n), [-260 * q, 1600 * q]); nest(g, look, n, { at, pitch: s.pitch, shadow: 0.7 }); letters(n, at); }
    const ne = road(add(met.ne, [500, -60]), met.ne, home(10), s.neon), way = Math.sign(met.fl[1] - met.ne[1]), fl = road(add(met.fl, [0, 275 * way]), met.fl, home(9), s.fluor);
    ne[1] -= 210 * Math.sin(Math.PI * clamp(s.neon - 1)); fl[1] -= 250 * Math.sin(Math.PI * clamp(s.fluor - 1)); // over the heads of the others
    if (s.neon > 0) nest(g, look, 10, { at: ne, pitch: s.pitch, shadow: Math.max(1 - clamp(s.stray - 1), clamp(s.neon - 1)) });
    if (s.fluor > 0) nest(g, look, 9, { at: fl, pitch: s.pitch, dirs: FDIRS });
    // sodium. Its beads stay behind in the air when the cups drop away
    const seat = (n) => beadAt(z, n, H), last = seat(Math.min(11, i)), flight = cubic(last, add(last, [58, -40]), add(met.hold, [-24, 74]), met.hold, 40), off = clamp(s.gone - 1), loose = off ? add(met.hold, [1300 * off, -900 * off - 160 * Math.sin(Math.PI * off)]) : along(flight, phase(s.gone, 0.1, 1)).p;
    g.with({ at: [-700 * s.aside, 0] }, () => {
    if (s.shell > 0 && s.cups < 0.5) { const cp = Math.cos(rad(s.pitch)), sp = Math.sin(rad(s.pitch)); g.shadow([10, 65 * (0.24 + 0.72 * cp)], 86, 65 * lerp(0.42, 1.28, sp), 0.42 * phase(s.shell, 0.4, 1) * (1 - 2 * s.cups)); }
    nest(g, look, z, { ...H, fall, has: (n) => s.mist === 0 && !(n === 11 && s.gone > 0), shadow: 1 - s.shell, moved: -700 * s.aside });
    if (s.gone > 0 && off < 0.4 && s.mist < 0.25) for (let k = 2; k < 34 * phase(s.gone, 0.1, 1); k += 4) g.circle(flight[k], 1.7, { fill: look.edge, alpha: 0.65 * (1 - 4 * s.mist) * (1 - off / 0.4) }); // the way it left
    if (s.mist > 0) { if (s.night > 0) g.glow([0, 0], 330, look.electron, 0.2 * s.mist * s.night ** 3).glow([0, 0], 95, look.electron, 0.55 * s.mist); mist(g, look, s.mist, (n) => (n === 11 && s.gone > 0 ? loose : seat(n))); } else {
      for (let n = 1; n <= Math.min(i, 11); n++) if (fall[seatOf(n)[0]] >= 0.5 && !(n === 11 && s.gone > 0)) electron(g, look, seat(n));
      if (s.gone > 0) electron(g, look, loose);
    }
    });
    if (f > 1e-4 && i < 18) { const to = beadAt(z, i + 1, H), k = (1 - f) ** 1.6; electron(g, look, add(to, [700 * k, -620 * k])); } // the newcomer
    // an electron with nowhere to go drifts past neon, and falls into fluorine's gap
    if (s.stray > 0) {
      const gap = add(fl, beadAt(9, 10, { pitch: s.pitch, dirs: FDIRS })), by = add(ne, [-112, -58]), hover = add(gap, [-16, -42]);
      const p = s.stray <= 1 ? along(cubic(add(by, [-1063, -462]), add(by, [-463, -362]), add(by, [-73, -142]), by, 40), s.stray).p : s.stray <= 2 ? along(cubic(by, add(by, [-6, 140 * way]), add(hover, way > 0 ? [-60, -150] : [-74, 50]), hover, 40), (s.stray - 1) ** 1.6).p : [hover[0] + 2600 * (s.stray - 2), hover[1] - 1500 * (s.stray - 2)];
      const near = clamp(1 - Math.abs(s.stray - 2) * 5); if (near > 0) g.line([hover, gap], { stroke: look.edge, width: 1.6, dash: [1.5, 5], cap: "round", alpha: near });
      electron(g, look, p);
    }
    if (env.thumb) return;
    const deepInk = look.ink;
    if (s.count > 0.02) [["2", 0], ["8", 1], ["1", 2]].forEach(([t, j]) => { const L = lifts(s, tall), cp = Math.cos(rad(s.pitch)), r = [39, 65, 149][j]; g.type(t, [L[j] * s.lean + r + 26 + 700 * (1 - phase(s.count, 0.45 + 0.1 * (2 - j), 0.8 + 0.1 * (2 - j))), -L[j] * cp + (j === 2 ? 60 : 24)], 46, { fill: deepInk, anchor: "start", alpha: clamp(s.count * 5 - 1) }); });
    if (s.mist > 0.6) { const a = clamp(s.mist * 2.5 - 1.5); g.label("the first ten", [0, 82], { size: 16, color: look.cream, anchor: "middle", alpha: a, halo: look.night }).label("the eleventh", [0, 226], { size: 16, color: look.cream, anchor: "middle", alpha: a, halo: look.night }); }
    const pair = clamp(1 - Math.abs(s.neon - 1) * 3) * clamp(1 - s.stray * 3); if (pair > 0) g.label("sodium,\none electron lost", tall ? [80 - 700 * s.aside, -14] : [-700 * s.aside, 100], { size: 15, anchor: tall ? "start" : "middle", alpha: pair }).label("neon", add(ne, [0, 128]), { size: 15, anchor: "middle", alpha: pair });
    if (s.table > 0.7) for (const n of [9, 10, 11]) letters(n, home(n), clamp(s.table * 4 - 3));
    if (s.name > 0.02) { const n = Math.round(z), show = clamp(s.name * 2.5 - 1.5), left = gaps(n), y = 206 + 60 * (1 - s.name); g.type(NAMES[n - 1], [0, y], 34, { fill: deepInk, anchor: "middle", alpha: show }).label(`${n} ${n === 1 ? "electron" : "electrons"}, ${left ? `${left} ${left === 1 ? "gap" : "gaps"}` : "no gaps"}`, [0, y + 27 + (env.low ? 5 * g.px : 0)], { size: 15, anchor: "middle", alpha: show }); }
  },
  notes: {
    answer: "Electrons fill an atom in layers, and each layer has limited room: two in the first, eight in the second. Neon's ten fill both, close to the nucleus and tightly held. Sodium's eleventh has to start a new layer far outside, where the pull is weak, so it is easily lost, even to water. That makes sodium react.",
    meet: [
      ["Neon signs", "Electricity knocks neon's electrons up to higher layers. They give off red-orange light as they drop back, and the gas is as good as new."],
      ["Street lamps", "The deep yellow of an old sodium lamp comes from that one outer electron. Electricity lifts it a little, and it glows yellow as it drops back."],
      ["Toothpaste", "The fluoride in it is fluorine that already has its extra electron. With its gap filled, it no longer tears at things."],
      ["Double-pane windows", "The space between the panes is often filled with argon, the next full atom after neon. It carries less heat than air and never reacts with the frame."],
    ],
    number: ["9×", "Pulling a second electron off sodium takes nine times the energy of the first, because the second has to come out of a full layer close to the nucleus."],
    wrong: ["Electrons circle the nucleus like planets.", "They have no paths. Each is spread out like a mist, and the layers are the distances from the nucleus where they are most often found. The third layer can hold more than eight, but the first eighteen atoms never need it."],
    about: { name: "Electron shell", wiki: "https://en.wikipedia.org/wiki/Electron_shell" }, see: ["electricity/static-charge", "color/fluorescence", "chemistry/ionic-bond"],
  },
};
