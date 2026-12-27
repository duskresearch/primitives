import { TAU, add, clamp, hash, lerp, part, polar, range, ring, smooth, sub, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bead, cast } from "./parts.mjs";
import { clock, steps, taps, when } from "./_sound.mjs";

// Seen from straight above: a drum, a stone wall, and the air between. One meter is U units. The drum is drawn far too large.
// The echo is computed as sound from a mirror image of the drum behind the wall, which is what a hard flat wall gives.
const U = 30, C = 343, R = 112, THICK = 92, PULL = 0.15, LOOP = 5.5; // PULL: how far the string of beads moves while sound moves 1
const ROLL = 6, BEAT = (C / ROLL) * U; // on the last screen the drum beats six times a second, so the rings follow each other 57 meters apart
const TENTH = 17.15; // meters to the wall for an echo that is a tenth of a second late
// Places are [a, b]: a runs from the drum to the wall, b along the wall. A phone turns the scene so the wall is at the top.
const place = (tall) => (tall ? ([a, b]) => [b, -a] : ([a, b]) => [a, b]);

export default {
  ask: "Why does a wall send a sound back to you?",
  live: true, still: 3.3,
  // q0 and q1: how far the sound has run, in units, at the start and the end of each loop
  opening: { d: 11, q0: 0, q1: 700, twin: 0, beads: 0, size: 0, late: 0, quiet: 0, roll: 0, end: 700, linger: 0 },
  frame: [-200, -230, 730, 460], tall: [-190, -440, 380, 610],
  title: { set: { quiet: 1 }, frame: [-56, -205, 545, 440], tall: [-172, -440, 344, 590] },
  beats: [
    { say: "Strike a drum in front of a stone wall. The skin shoves the air, and the shove runs outward as a ring of squeezed air.", at: "r", set: { q1: 385 } },
    { say: "The wall hardly budges, and the air piles up against it.", at: "r", set: { q0: 215, q1: 321, linger: 1 }, frame: [196, -105, 230, 190], tall: [-85, -436, 170, 215] },
    { say: "Squeezed twice as hard, the air pushes back the only way it can. The ring runs home in blue, and that is the echo.", at: "r", set: { q0: 318, q1: 600 }, frame: [-200, -230, 730, 460], tall: [-190, -440, 380, 610] },
    { say: "The echo grows as if a second drum stood behind the wall, equally far back.", size: "l", at: "br", set: { q1: 800, twin: 1, end: 172 }, frame: [-150, -205, 960, 420], room: [0, 0, 1, 0.8], tall: [-225, -850, 450, 1010] },
    { say: "The sound has to go there and back, so it comes late. Each stroke puts a red bead on the string, and its echo puts a blue one.", at: "r", set: { q1: 1500, beads: 1 }, frame: [-130, -128, 560, 440], tall: [-190, -455, 380, 735] },
    { say: "Sound covers 343 meters in a second, so from a wall 17 meters away the echo is a tenth of a second late. The drum is drawn far too large here.", at: "r", set: { d: TENTH, q1: 2300, beads: 1, size: 1, late: 1 }, frame: [-200, -190, 830, 600], tall: [-225, -640, 450, 1010] },
    { say: "The walls of a room hardly budge either, so the squeezed air pushes most of the sound back. It comes home so soon that your ear hears one sound.", at: "r", set: { d: 6, q1: 1500, beads: 1, size: 1, late: 1 }, frame: [-220, -210, 510, 510], tall: [-200, -310, 400, 620] },
  ],
  play: { say: "The drum now beats six times a second. Slide the wall until every echo lands on the next stroke.", at: "br", set: { d: 20, q1: BEAT, beads: 1, size: 1, late: 1, roll: 1, end: 285 }, frame: [-230, -215, 1330, 640], room: [0, 0, 1, 0.92], tall: [-250, -1040, 500, 1450], low: { at: "r" } },
  handles: [{ key: "d", min: 5.5, max: 31, label: "Distance to the wall, in meters", from: 8, at: (s, env) => place(env.tall)([s.d * U + 23, 60]), drag: (p, s, env) => ((env.tall ? -p[1] : p[0]) - 23) / U,
    value: (s) => { const late = (2 * s.d) / C; return `${Math.round(s.d)} meters away, the echo is ${late.toFixed(2)} seconds late${Math.abs(late - 1 / ROLL) < 0.004 ? " and lands on the next stroke" : ""}`; } }],
  audioLabel: "Hear the echo",
  // While the drawing is slow, a stroke and its echo sound when the drawing shows them. Once the page gives the delay in seconds, they sound that far apart.
  audio(ac, out) {
    const tap = taps(ac, out), hit = (at, loud) => { tap({ hz: 175, when: at, loud, soft: 0.35 }); tap({ hz: 330, when: at, loud: loud * 0.3, soft: 0.2 }); }, on = steps(ac);
    const home = when(() => hit(ac.currentTime, 0.4));
    return { update(s, env) {
      const u = clock(ac, env) / LOOP, q = lerp(s.q0, s.q1, u - Math.floor(u)), real = s.late > 0.5, late = (2 * s.d) / C;
      if (s.roll > 0.5) on("roll", clock(ac, env) * ROLL, ROLL, (at) => { hit(at, 0.6); hit(at + late, 0.34); });
      else if (s.q0 < 40) on("stroke", u, 1 / LOOP, (at) => { hit(at, 0.9); if (real) hit(at + late, 0.5); });
      home(real || s.q1 < 500 ? 0 : q, 2 * s.d * U - R);
    }, stop() {} };
  },
  thumb: 4, strip: [1, 2, 4, 6],
  draw(g, s, env) {
    const { look, view, t, tall } = env, pt = place(tall), D = s.d * U, u = env.still ? 0.66 : (((t / LOOP) % 1) + 1) % 1, q = lerp(s.q0, s.q1, lerp(u, 1 - (1 - u) ** 2, s.linger)), late = s.q0 / 160;
    const show = lerp((late > 0 ? lerp(1, smooth(part(u, 0, 0.07)), clamp(late)) : 1) * (1 - smooth(part(u, 0.93, 1))), 1, s.roll);
    const lift = lerp(Math.min(smooth(u / 0.09), 1 - (1 - clamp((1 - u) / 0.07)) ** 2), 1, clamp(late));
    // the mirror drum lies behind the wall, on empty paper
    const open = smooth(part(s.twin, 0.45, 1)), end = tall ? 1e5 : s.end; if (open > 0) twin(g, look, pt, D, q, open, lift, show);
    specks(g, look, view, pt, tall, D, q, show, tall ? 0 : s.quiet, s.roll, end); wall(g, look, view, pt, tall, D, end);
    // the string of beads runs down the page from under the drum
    if (s.beads > 0.01) {
      // the string is let down from the drum. With one stroke after another there is a pair of beads for each
      const foot = tall ? lerp(view[1], view[3], 0.8) : view[3] - 40, y1 = lerp(R - 6, view[3] + 20, smooth(s.beads)), on = (y) => (y > R - 16 && y < y1 - 8 ? smooth(part(y, R - 10, R + 14)) : 0) * show;
      g.line([[5, R + 6], [5, y1]], { stroke: look.shadow, thick: 5, alpha: 0.26 }).cord([[0, 0], [0, y1]], 5, look.string, { light: 0.5 });
      const pairs = range(s.roll > 0 ? 3 : 1, (k) => { const run = q + k * s.q1; return { red: R - 16 + run * PULL, blue: R - 16 + (run - 2 * D) * PULL, k: k ? smooth(part(s.roll, 0.6, 1)) : 1 }; });
      for (const { red, k } of pairs) g.with({ alpha: on(red) * k }, () => bead(g, look, [0, red], 17, look.string));
      for (const { blue, k } of pairs) g.with({ alpha: on(blue) * k }, () => bead(g, look, [0, blue], 12.5, look.cobalt));
      if (s.late > 0.01) for (const { red, blue, k } of pairs) if (blue > R + 6 && red < y1) g.dim([30, blue], [30, red], `${((2 * s.d) / C).toFixed(2)} s`, { stroke: look.ink, size: 16, halo: true, alpha: s.late * on(blue) * k * (1 - smooth(part(red, foot - 50, foot)) * s.roll) });
    }
    drumTop(g, look, [0, 0], { lift, hit: clamp(late) < 1 ? q : 1e4, from: [-0.83, -0.56] });
    if (s.size > 0.01) { const b = tall ? R + 38 : -(R + 38); g.dim(pt([0, b]), pt([D, b]), `${Math.round(s.d)} m`, { stroke: look.ink, size: 16, above: true, halo: true, alpha: s.size }); }
  },
  notes: {
    answer: "A hard wall hardly moves when sound hits it. The air bunches up against the wall, and that squeezed air pushes back, so the sound sets off the other way. It comes late because it has to travel to the wall and home again. From a wall 17 meters away or more, you easily hear it as a separate sound.",
    meet: [
      ["Lake Königssee, Bavaria", "Tour boats stop beside a cliff while a crew member plays a trumpet or flugelhorn. The rock answers each phrase."],
      ["Concert halls", "Hundreds of echoes reach your seat too soon to hear one by one. They run together and make each note last. That is reverberation."],
      ["[Thunderstorms](/weather/thunderstorm)", "A bolt is kilometers long, so the sound of its far end arrives late and rumbles. Part of the rumble is the same crack again, coming back from hills and buildings."],
      ["Medical ultrasound", "The machine sends clicks too high to hear into the body, times each echo, and draws a picture from the delays."],
    ],
    number: ["17 m", "How far a wall must be for its echo to come a tenth of a second late: 17 meters there and 17 meters back, at 343 meters a second."],
    wrong: ["The echo is a second, weaker sound made by the wall.", "The wall makes nothing. The echo is your own sound, turned around, still running at the same speed and on the same note."],
    about: { name: "Echo", wiki: "https://en.wikipedia.org/wiki/Echo" }, see: ["music/sound-wave", "animals/echolocation"],
  },
};

/** The air. Every speck is pushed by the ring from the drum and by the ring from its mirror image. Red: squeezed on the way out. Blue: squeezed on the way home. */
function specks(g, look, view, pt, tall, D, q, show, quiet, roll, end) {
  const step = tall ? 11 : 8.8, row = step * 0.866, A = 16.5 * show, W = 31, r = step * 0.16, c = g.ctx, sets = range(30, () => []), [x0, y0, x1, y1] = view, pad = 30;
  const top = tall ? Math.max(y0 - pad, -D) : y0 - pad, right = tall ? x1 + pad : Math.min(x1 + pad, D), M = pt([2 * D, 0]);
  for (let j = Math.ceil(top / row); j * row < y1 + pad; j++) for (let i = Math.ceil((x0 - pad) / step); i * step < right; i++) {
    const id = i * 7919 + j * 104729, x = (i + (j & 1) * 0.5 + (hash(id, 1) - 0.5) * 0.5) * step, y = (j + (hash(id, 2) - 0.5) * 0.5) * row; if ((tall ? -y : x) > D - 1) continue; if (y > end - 45 && hash(id, 6) < smooth(part(y, end - 45, end + 45)) * 1.05) continue;
    if (quiet > 0) { const h = Math.hypot(Math.max(0, (x - x0) / (x1 - x0) - 0.3) * 1.6, Math.max(0, 0.8 - (y - y0) / (y1 - y0))); if (hash(id, 5) < quiet * 1.08 * (1 - smooth(part(h, 0.02, 0.24)))) continue; } // room for the title
    const d1 = Math.hypot(x, y) || 1, X = x - M[0], Y = y - M[1], d2 = Math.hypot(X, Y) || 1, w1 = (q - d1) / W, w2 = (q - d2) / W;
    let k1 = 0, k2 = 0, s1 = 0, s2 = 0; // how far each ring moves this speck, and how much it squeezes it
    if (w1 > -3 && w1 < 3) { k1 = A * Math.exp(-w1 * w1) * Math.min(1, (260 / d1) ** 0.3); s1 = (-2 * w1 * k1) / W; }
    if (roll > 0) { const w = (q + BEAT - d2) / W; if (w > -3 && w < 3) { k2 = A * roll * Math.exp(-w * w) * Math.min(1, (260 / d2) ** 0.3); s2 = (-2 * w * k2) / W; } } // the echo of the stroke before
    if (w2 > -3 && w2 < 3) { k2 = A * Math.exp(-w2 * w2) * Math.min(1, (260 / d2) ** 0.3); s2 = (-2 * w2 * k2) / W; }
    const hue = s1 > s2 ? (s1 > 0.27 ? 2 : s1 > 0.1 ? 1 : 0) : s2 > 0.27 ? 4 : s2 > 0.1 ? 3 : 0, a = Math.min(5, Math.floor(smooth(0.34 + (s1 + s2) * 0.8) * 6));
    sets[hue * 6 + a].push(x + (x / d1) * k1 + (X / d2) * k2, y + (y / d1) * k1 + (Y / d2) * k2);
  }
  const ink = mix(look.ink, look.cobalt, 0.35), inks = [ink, mix(look.string, look.ink, 0.12), look.string, shade(look.cobalt, 0.02), shade(look.cobalt, 0.04)];
  sets.forEach((set, k) => { if (!set.length) return; const hue = Math.floor(k / 6), R1 = r * (hue === 2 || hue === 4 ? 1.75 : hue ? 1.3 : 1); c.beginPath(); for (let i = 0; i < set.length; i += 2) { c.moveTo(set[i] + R1, set[i + 1]); c.arc(set[i], set[i + 1], R1, 0, TAU); } c.save(); c.globalAlpha *= hue ? 0.6 + (k % 6) * 0.08 : 0.24 + (k % 6) * 0.15; c.fillStyle = inks[hue]; c.fill(); c.restore(); });
}
/** A wall of cut stone, two stones thick. */
function wall(g, look, view, pt, tall, D, end) {
  const [lo, hi] = tall ? [view[0] - 60, view[2] + 60] : [view[1] - 60, Math.min(view[3] + 60, end)], box = (a0, a1, b0, b1) => { const p = pt([a0, b0]), q = pt([a1, b1]); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])]; };
  const all = box(D, D + THICK, lo, hi), [x, y, w, h] = all, stone = mix(look.spruce, look.ivory, 0.5);
  cast(g, look, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], [16, 20], 0.42);
  g.rect(...all, { fill: shade(mix(look.spruce, look.rosewood, 0.45), -0.2), stroke: look.edge, width: 1.4 });
  for (const course of [0, 1]) for (let i = Math.floor(lo / 118) - 1; i * 118 < hi + 118; i++) {
    if (i * 118 + 90 > end + 118) break; const at = (n) => (n + course * 0.5 + (hash(n, 11 + course) - 0.5) * 0.36) * 118, half = THICK / 2; if (at(i) + 9 > end) continue; const wob = (hash(i, 14 + course) - 0.5) * 5, a0 = D + course * half + 2.5 + (course ? wob : 0), a1 = D + (course + 1) * half - 2.5 + (course ? 0 : (hash(i, 15) - 0.5) * 4), b1 = Math.min(at(i + 1) - 2.5, end - 2.5), [X, Y, W, H] = box(a0, a1, at(i) + 2.5, Math.max(at(i) + 3, b1)), col = shade(mix(stone, look.ebony, hash(i, 16 + course) * 0.13), (hash(i, 17 + course) - 0.5) * 0.24);
    g.rect(X, Y, W, H, { r: 5, fill: g.linear([X, Y], [X + W, Y + H], [[0, shade(col, 0.3)], [0.5, col], [1, shade(col, -0.17)]]), stroke: look.edge, width: 1.1 }).line([[X + 5, Y + H - 5], [X + 4, Y + 4], [X + W - 5, Y + 4]], { stroke: shade(col, 0.7), width: 1.1, alpha: 0.75 });
    g.line(range(34, (k) => { const p = [X + 5 + hash(i * 41 + k, 21 + course) * (W - 10), Y + 5 + hash(i * 41 + k, 23 + course) * (H - 10)]; return [p, add(p, [0.1, 0])]; }), { stroke: shade(col, -0.36), thick: 1.5, alpha: 0.4 }).line(range(16, (k) => { const p = [X + 6 + hash(i * 23 + k, 25 + course) * (W - 12), Y + 6 + hash(i * 23 + k, 27 + course) * (H - 12)]; return [p, add(p, [0.1, 0])]; }), { stroke: shade(col, 0.6), thick: 2.2, alpha: 0.5 });
    g.line(range(7, (k) => { const p = [X + 9 + hash(i * 9 + k, 18 + course) * (W - 22), Y + 9 + hash(i * 9 + k, 19 + course) * (H - 18)], l = 3 + hash(i * 9 + k, 20) * 6; return [p, add(p, [l, l * 0.5])]; }), { stroke: shade(col, -0.42), width: 0.9, alpha: 0.55 });
  }
}
/** A drum from above, with its stick. lift: how high the stick is held. hit: how far the sound has run. from: which way the hand is. blue: the mirror image. */
function drumTop(g, look, c, { lift = 0, hit = 1e4, from, blue = 0 }) {
  const tint = (k) => (blue ? mix(k, look.cobalt, 0.72) : k), wood = tint(look.rosewood), skin = tint(look.ivory);
  if (!blue) for (let i = 1; i < 12; i++) g.circle(add(c, [i * 1.9, i * 2.5]), R + 9, { fill: look.shadow, alpha: 0.05 });
  g.circle(c, R + 9, { fill: g.linear(add(c, [-R, -R]), add(c, [R, R]), [[0, shade(wood, 0.3)], [0.5, wood], [1, shade(wood, -0.3)]]), stroke: look.edge, width: 1.4 });
  for (let i = 0; i < 20; i++) { const p = polar(R + 5, (i / 20) * TAU + 0.08, c), v = polar(1, (i / 20) * TAU + 0.08); g.cord([add(p, v, -5), add(p, v, 5.5)], 5, tint(look.string), { light: 0.5 }); }
  g.circle(c, R - 0.5, { stroke: look.edge, thick: 4.4 }).circle(c, R - 0.5, { stroke: tint(look.brass), thick: 2.6 });
  g.circle(c, R - 3, { fill: g.radial(c, R, [[0, shade(skin, 0.35)], [0.6, skin], [1, shade(skin, -0.2)]], add(c, [-R * 0.35, -R * 0.4])), stroke: look.edge, width: 1 });
  g.with({ clip: ring(c, R - 4) }, () => {
    for (let i = 0; i < 26; i++) { const p = polar(Math.sqrt(hash(i, 31)) * R, hash(i, 32) * TAU, c); g.ellipse(p, 7 + hash(i, 33) * 20, 5 + hash(i, 34) * 9, { fill: shade(skin, -0.3), alpha: 0.045 }, hash(i, 35) * 3); }
    g.circle(c, R - 11, { stroke: shade(skin, -0.32), width: 0.9, alpha: 0.7 });
    if (hit < 420) for (const k of [0, 34, 68]) if (hit > k) g.circle(c, 8 + (hit - k) * 0.42, { stroke: shade(skin, -0.5), width: 1.5, alpha: 0.7 * (1 - hit / 420) });
  });
  // the stick: the higher it is held, the farther its shadow falls from it
  const n = [-from[1], from[0]], tip = add(add(c, from, -8), from, lift * 30), half = through([[0, 0.1], [1.2, 4], [5, 7], [11, 8], [18, 6.6], [25, 4.6], [34, 4.6], [70, 5.6], [190, 8.4], [420, 9.6], [1100, 11]], 6), shape = [...half, ...[...half].reverse().map(([l, w]) => [l, -w])].map(([l, w]) => add(add(tip, from, l), n, w * (1 + lift * 0.1))), fall = 4 + lift * 26;
  if (!blue) g.poly(shape.map((p) => add(p, [fall * 0.8, fall])), { fill: look.shadow, alpha: 0.32 - lift * 0.1 });
  const col = tint(look.spruce); g.poly(shape, { fill: g.linear(add(tip, n, 9), add(tip, n, -9), n[1] < 0 ? [[0, shade(col, 0.45)], [0.5, col], [1, shade(col, -0.3)]] : [[0, shade(col, -0.3)], [0.5, col], [1, shade(col, 0.45)]]), stroke: look.edge, width: 1.3 });
}
/** The second drum that is not there, and the part of its ring that lies behind the wall. It swings out from behind the wall like a page. open: 0 to 1 */
function twin(g, look, pt, D, q, open, lift, vis) {
  const a = open * Math.PI / 2, w = Math.max(0.02, Math.sin(a)), hinge = pt([D, 0]), c = pt([D, 0]), side = c[0] ? 0 : 1, from = side ? [-0.83, -0.56] : [0.83, -0.56], home = pt([2 * D, 0]), o = sub(home, hinge);
  const cut = [[D, -3000], [D + 6000, -3000], [D + 6000, 3000], [D, 3000]].map(pt);
  g.with({ clip: cut }, () => g.with({ at: hinge, scale: side ? [1, w] : [w, 1] }, () => {
    for (const [k, v] of [[0, 1], [110, 0.75], [220, 0.5], [330, 0.3]]) if (q - k > R) g.circle(o, q - k, { stroke: look.cobalt, thick: k ? 3.6 : 5.5, alpha: vis * v * open, dash: [15, 13] });
    g.with({ alpha: 0.62 }, () => drumTop(g, look, o, { lift, hit: q, from, blue: 1 }));
  }));
}
