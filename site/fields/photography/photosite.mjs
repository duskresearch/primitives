// One cell of a sensor, cut down the middle. 100 units are one cell, about six thousandths of a millimeter. The surface of the silicon is y = 0.
import { TAU, clamp, hash, lerp, phase, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { colorAt, lookAt, mosaic, photo, PLACE, shot, toneAt, tones } from "./parts.mjs";

const RL = 60, SAG = 24, BASE = -30, FULL = 50000, SIZE = 0.5; // the lens on top: its radius, its height, where it sits. SIZE: one cell of our picture, in mm on the sensor
const LAMP = lookAt({ f: 50, at: [0, PLACE.eye, 0], rise: 4, pan: 0 }, PLACE.light), C0 = 12, R0 = 4; // our cell lies on the shaded side of the lighthouse wall, one step right of its lowest window
const TILE = 222, MM = 100 / SIZE, OX = -(C0 + 0.5) * 100, OY = TILE - (R0 + 0.5) * 100, spot = (x, y) => [OX + x * MM, OY + y * MM]; // where a point of the picture lies once the rows are laid together

// ---- The well, the pocket beside it, and a place for every bead
const WELL = [[-40, 9], [40, 9], [40, 60], [13, 74], [13, 106], [-40, 106]], B = 3.5;
const SLOTS = []; for (let j = 0, y = 106 - B - 0.6; y > 14; j++, y -= 6.15) { const right = y > 72 ? 12 : y > 58 ? lerp(38, 12, (y - 58) / 14) : 39, n = Math.floor((right + 39) / 7.05 - (j % 2 ? 0.5 : 0)), x0 = -39 + B + (j % 2 ? 3.5 : 0) + 0.4; const row = range(n, (i) => [x0 + i * 7.05 + (hash(i, j) - 0.5) * 0.5, y + (hash(j, i + 7) - 0.5) * 0.4, hash(i + 3, j + 50)]); SLOTS.push(...row.sort((a, b) => a[2] - b[2])); } // they land in any order
const ROWS = SLOTS.reduce((a, [, y], i) => (i && Math.abs(y - SLOTS[i - 1][1]) < 3 ? a : [...a, i]), []);
/** How high the pile stands with this many beads, rising evenly from row to row. */
const pile = (many) => { let r = ROWS.length - 1; while (r > 0 && ROWS[r] > many) r--; const n = (ROWS[r + 1] ?? SLOTS.length) - ROWS[r]; return 106 - B - 0.6 - 6.15 * (r - 1 + clamp((many - ROWS[r]) / n)); };
const POCKET = [24, 76, 20, 34], crowd = (i) => { const n = 7, c = i % n, r = Math.floor(i / n), rows = Math.ceil(SLOTS.length / n); return [POCKET[0] + 3 + (c + (r % 2) * 0.4) * 2.25, POCKET[1] + POCKET[3] - 3 - (r / rows) * (POCKET[3] - 5)]; };
/** The way of a bit of light that comes straight down at x: bent by the lens, then by the flat silicon. */
function ray(x, deep) {
  const y0 = BASE + (RL - SAG) - Math.sqrt(RL * RL - x * x), a = Math.asin(x / RL), d = a - Math.asin(Math.sin(a) / 1.6), x1 = x + Math.tan(d) * y0 , d2 = Math.asin((Math.sin(d) * 1.6) / 4);
  return [[x, y0], [x1, 0], [x1 - Math.tan(d2) * deep, deep]];
}
const dome = (k = 1) => range(33, (i) => { const x = lerp(-48, 48, i / 32); return [x * k, BASE + (RL - SAG) - Math.sqrt(Math.max(0, RL * RL - x * x))]; });

export default {
  ask: "What does one pixel of a camera do with light?",
  live: true, still: 2.1,
  opening: { fill: 0, lum: 1, rays: 0, atoms: 0, shut: 0, gate: 0, row: 0, pic: 0, pick: 0, cx: (C0 + 0.5) * SIZE, cy: (R0 + 0.5) * SIZE, more: 0 },
  frame: [-54, -120, 108, 290], tall: [-54, -110, 108, 280],
  title: { set: { fill: 0.63, rays: 1 }, frame: [-54, -96, 108, 190], tall: [-53, -122, 106, 236], at: "bl", room: [0.44, 0, 0.98, 1] },
  beats: [
    { say: "Light falls on a photosite, one cell of a camera's sensor, cut open here. The clear dome on top bends it inward, away from the dark walls.", at: "l", set: { rays: 1 }, frame: [-58, -98, 116, 108], tall: [-54, -104, 108, 124] },
    { say: "Below lies silicon, with its electrons in pairs between the atoms. One bit of light can knock one of them loose.", at: "r", set: { rays: 0, atoms: 1 }, frame: [-16.5, 22, 33.5, 25], tall: [-11, 18, 24, 32] },
    { say: "The loose electrons gather at the bottom of the well for as long as the shutter is open. Each bead stands for about 400 of them.", at: "l", set: { fill: 0.315 }, frame: [-52, -62, 104, 186], tall: [-52, -76, 104, 200] },
    { say: "Twice the light, twice the pile.", size: "l", at: "r", set: { fill: 0.63 }, frame: [-52, -62, 104, 186], tall: [-52, -76, 104, 200] },
    { say: "Its neighbors are filling too, each under its own small piece of the picture, here a lighthouse. The white wall fills a well, and the dark window leaves one almost empty.", at: "bl", set: { fill: 0.63, row: 1 }, frame: [-555, -345, 1000, 520], tall: [-205, -345, 310, 530] },
    { say: "The shutter closes and a gate drops, so the electrons crowd into a small pocket. The harder they push there, the higher the count.", at: "l", set: { fill: 0.63, shut: 1, gate: 1, lum: 0 }, frame: [-52, -84, 104, 254], tall: [-52, -84, 104, 260] },
    { say: "Every cell hands over one number. Give each number its shade, lay the rows together, and the numbers are a picture.", at: "r", set: { fill: 0.63, shut: 1, gate: 1, lum: 0, pic: 1, row: 1 }, frame: [-5050, -3030, 7600, 5200], tall: [-3420, -2800, 3900, 5150] },
  ],
  play: { say: "Drag the red square to the darkest cell in the picture. Then keep the shutter open for 1/15 second and find a well that is still not full.", at: "bl", room: [0.02, 0.09, 0.98, 0.725], set: { row: 1, pic: 1, pick: 1, fill: 0.63, gate: 0, shut: 1, lum: 1 }, frame: [-5050, -3030, 11000, 5200], tall: [-5050, -3100, 7600, 11300] },
  handles: [{ key: "cx", keys: ["cx", "cy"], ranges: [[-17.7, 17.7], [-11.7, 11.7]], keeps: true, label: ["Where in the picture the cell sits, from left to right", "Where in the picture the cell sits, from top to bottom"], from: 8, value: (s, env) => `This cell has caught ${taken(env.look, s, s.more).toLocaleString("en-US")} electrons of the 50,000 it can hold`, at: (s) => spot(...square(s)), drag: (p) => ({ cx: clamp((p[0] - OX) / MM, -17.7, 17.7), cy: clamp((p[1] - OY) / MM, -11.7, 11.7) }) }],
  choices: true, buttons: [["once", "1/60 second", 0], ["twice", "1/30 second", 1], ["long", "1/15 second", 2]].map(([name, label, more]) => ({ name, label, from: 8, lasts: 1, set: { more }, says: (s, env) => `The shutter stays open for ${label}, and the cell in the square catches ${taken(env.look, s, more).toLocaleString("en-US")} electrons` })),
  thumb: 0, strip: [1, 2, 4, 7],
  draw(g, s, env) {
    const { look, view: v, t } = env, S = shot(look), max = toneAt(S, ...LAMP), caught = (x, y) => clamp((toneAt(S, x, y) / max) * 2 ** s.more), col = (c) => [(C0 + c + 0.5) * SIZE, (R0 + 0.5) * SIZE], pic = phase(s.pic, 0.35, 1);
    const n = 14, pic0 = phase(s.pic, 0.28, 0.72); if (s.row > 0 && s.pic < 0.002) sky(g, look, S, s.row, v);
    if (pic < 1 && s.pick < 0.5) for (let c = -n; c <= n; c++) {
      if (c && s.row < 0.002) continue;
      const x = c * 100 + Math.sign(c) * (1 - (s.pic > 0 ? phase(s.row, c < 0 ? 0.22 : 0.04, c < 0 ? 0.36 : 0.26) : phase(s.row, 0, 0.8))) * (900 + Math.abs(c) * 40); if (x + 52 < v[0] || x - 52 > v[2]) continue;
      const own = c === 0 ? s.fill : caught(...col(c)) * (s.pic > 0 ? 1 : phase(s.row, 0.25, 1)), out = phase(s.pic, 0, 0.3);
      g.with({ at: [x, 0] }, () => cell(g, look, { fill: own, lum: s.lum * (c === 0 ? 1 : 0.3 + own), rays: c === 0 ? s.rays : 0, atoms: c === 0 ? s.atoms : 0, gate: s.gate, t: t + hash(c + 50, 3) * 9, seed: c + 40, tile: s.pic > 0 ? { color: colorAt(S, ...col(c)), a: out } : null }));
    }
    if (s.shut > 0) curtain(g, look, s.shut, v, s.pic);
    if (s.pic > 0.28) whole(g, look, S, s, v, phase(s.pic, 0.34, 1), pic0);
    if (s.pick > 0) picked(g, look, s, env, caught);
  },
  notes: {
    answer: "It catches light and counts it. Under a tiny lens lies a well in the silicon. Each bit of light that sinks in can knock one electron loose, and the electrons gather while the shutter is open. Then they are counted, and the number is the brightness of one dot in the picture. The cell is called a photosite.",
    meet: [["Your phone", "A dozen cells like the one drawn here fit across a hair. Those in a phone can be six times narrower and catch little light, so at night it adds groups of four or more together."], ["Stars", "A telescope can keep its sensor open for minutes. The pile grows slowly until a galaxy too faint for the eye shows up in the count."], ["Solar panels", "Light knocks electrons loose in silicon there too. A panel lets them run through a wire and do work. A camera keeps them and counts."]],
    number: ["50,000", "Electrons that one cell of a large camera sensor can hold, more or less. Then it is full, and more light makes no difference."],
    wrong: ["A pixel sees color.", "The well only counts. Color comes from a red, green or blue filter laid over each cell, which these drawings leave out."],
    about: { name: "Image sensor", wiki: "https://en.wikipedia.org/wiki/Image_sensor" }, see: ["photography/bayer-filter", "photography/dynamic-range", "photography/noise"],
  },
};
const square = (s) => [(Math.floor(s.cx / SIZE) + 0.5) * SIZE, (Math.floor(s.cy / SIZE) + 0.5) * SIZE];
/** Electrons in the cell under the square, with the shutter open for `more` doublings. */
const taken = (look, s, more) => { const S = shot(look); return Math.round(FULL * clamp((toneAt(S, ...square(s)) / toneAt(S, ...LAMP)) * 2 ** more)); };
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** One cell from its lens to its counter. */
function cell(g, look, { fill, lum, rays = 0, atoms = 0, gate, t, seed, tile, read = false }) {
  const px = g.px, close = 1 / px, chip = mix(mix(look.sea, look.dusk, 0.16), look.edge, 0.3), oxide = mix(look.sea, look.film, 0.45), line = { stroke: look.edge, width: 1.3 };
  const open = phase(gate, 0, 0.3), moved = (i) => phase(gate, 0.26 + 0.42 * (i / SLOTS.length), 0.52 + 0.46 * (i / SLOTS.length)), many = fill * SLOTS.length;
  // light above the lens, and the clear layer under it
  if (rays > 0) beams(g, look, rays);
  g.rect(-50.3, BASE, 100.6, 30, { fill: g.linear([0, BASE], [0, 0], [[0, mix(oxide, look.paper, 0.12)], [1, mix(oxide, chip, 0.45)]]), alpha: 0.5 }).line([[-50, BASE], [50, BASE]], { stroke: mix(oxide, look.paper, 0.3), width: 1, alpha: 0.6 });
  g.poly([...dome(), [48, BASE], [-48, BASE]], { fill: g.linear([-30, -54], [34, -26], [[0, mix(oxide, look.paper, 0.72)], [0.36, mix(oxide, look.paper, 0.16)], [0.8, mix(oxide, look.sea, 0.5)], [1, mix(oxide, look.light, 0.45)]]), alpha: 0.6 }); if (close > 1.2) g.line(dome(0.955).slice(2, 31).map(([x, y]) => [x, y + 1.9]), { stroke: g.linear([-46, 0], [46, 0], [[0, alpha(look.paper, 0.7)], [0.5, alpha(look.paper, 0.05)], [1, alpha(look.light, 0.75)]]), thick: 1.1 }); g.line(dome(), { stroke: mix(look.film, look.paper, 0.7), width: 2.2 });
  if (close > 1.2) g.line(range(12, (i) => { const x = lerp(-38, -12, i / 11); return [x * 0.93, BASE + (RL - SAG) - Math.sqrt(RL * RL - x * x) + 3.4]; }), { stroke: look.paper, thick: 1.5, alpha: 0.75 });
  // silicon
  g.rect(-50.3, 0, 100.6, 118, { fill: g.linear([-20, 0], [20, 118], [[0, shade(chip, 0.16)], [0.5, chip], [1, shade(chip, -0.3)]]) });
  g.poly(WELL, { fill: g.linear([0, 9], [0, 106], [[0, mix(chip, look.edge, 0.35)], [1, mix(chip, look.edge, 0.86)]]), stroke: mix(chip, look.film, 0.5), width: 1.4, join: "round" });
  if (many > 0) { const top = pile(many), gone = moved(many * 0.5); g.with({ clip: WELL, alpha: (1 - gone) * clamp(many / 8) }, () => g.rect(-42, top - 30, 86, 138, { fill: g.linear([0, top - 30], [0, 106], [[0, alpha(look.light, 0)], [0.4, alpha(look.light, 0.2)], [1, alpha(look.light, 0.36)]]) })); }
  g.rect(...POCKET, { r: 3, fill: mix(chip, look.edge, 0.86), stroke: mix(chip, look.film, 0.5), width: 1.4 }); if (gate > 0.3) g.rect(...POCKET, { r: 3, fill: look.light, alpha: 0.3 * phase(gate, 0.3, 1) * Math.min(1, fill * 3) });
  if (open > 0) g.rect(11.6, 92, 14, 13, { fill: mix(chip, look.edge, 0.86), alpha: open });
  // walls between the cells, and the dark lids on them
  for (const k of [-1, 1]) { g.poly(box(k < 0 ? -50.3 : 46.5, 0, 3.8, 112), { fill: shade(look.edge, 0.05) }).poly(box(k < 0 ? -50.3 : 38, -5, 12.3, 5), { fill: g.linear([0, -5], [0, 0], [[0, shade(look.silver, -0.45)], [1, shade(look.silver, -0.75)]]), ...line }); }
  if (atoms > 0) lattice(g, look, atoms, t);
  // the beads
  const paint = mix(look.light, look.leather, 0.22), hollow = B * close < 1.1; if (many > 0.2) {
    if (hollow) { const y = pile(many) - B, k = 1 - moved(many * 0.6); if (k > 0) g.with({ clip: WELL }, () => g.rect(-42, y, 86, 110 - y, { fill: paint, alpha: k })); if (gate > 0.4) g.rect(...POCKET, { r: 3, fill: paint, alpha: phase(gate, 0.4, 1) }); }
    else { for (let i = 0; i < Math.min(SLOTS.length, many); i++) { const a = SLOTS[i], u = moved(i), b = crowd(i), grow = clamp((many - i) / 4), drop = Math.min(a[1] - 14, 30 * (1 - grow) ** 1.6), q = u < 0.55 ? [lerp(a[0], 18, Math.max(0, u) / 0.55), lerp(a[1] - drop, 98.5, phase(u, 0, 0.5))] : [lerp(18, b[0], (u - 0.55) / 0.45), lerp(98.5, b[1], (u - 0.55) / 0.45)], r = lerp(B, 2.5, u); bead(g, look, q, r, i, Math.min(1, grow * 5), close); } }
  }
  // the gate: a sluice between the well and the pocket
  g.with({ clip: box(10, 60, 18, 66) }, () => g.rect(14.6, 76 + open * 31, 7, 31, { r: 1, fill: g.linear([14, 0], [22, 0], [[0, shade(look.leather, 0.2)], [1, shade(look.leather, -0.25)]]), ...line }));
  // wires, and the counter
  g.rect(-50.3, 118, 100.6, 54, { fill: g.linear([0, 118], [0, 172], [[0, mix(look.edge, look.dusk, 0.26)], [1, mix(look.edge, look.dusk, 0.12)]]) }).line([[-50, 118], [50, 118]], { stroke: look.edge, width: 1.4 });
  g.line([[[34, 110], [34, 125], [42, 125], [42, 148], [36, 148]], [[18, 118], [18, 128]], [[-50, 124], [-44, 124]], [[-50, 166.5], [50, 166.5]]], { stroke: look.edge, thick: 3.2, cap: "butt" }).line([[[34, 110], [34, 125], [42, 125], [42, 148], [36, 148]], [[18, 118], [18, 128]], [[-50, 166.5], [50, 166.5]]], { stroke: look.brass, thick: 2, cap: "butt" }).rect(9, 118.6, 18, 4.4, { fill: shade(look.brass, 0.1), ...line });
  g.rect(-38, 131, 74, 28, { r: 3, fill: g.linear([0, 131], [0, 159], [[0, shade(look.silver, 0.15)], [1, shade(look.silver, -0.4)]]), ...line });
  const count = String(Math.round(Math.min(1, fill) * FULL * (read ? 1 : phase(gate, 0.42, 1)))).padStart(5, "0"), first = count.search(/[1-9]/); for (let i = 0; i < 5; i++) { const x = -34.5 + i * 13.6; g.rect(x, 134.5, 12.6, 21, { r: 1, fill: g.linear([0, 134], [0, 156], [[0, shade(look.edge, 0.02)], [0.5, shade(look.edge, 0.16)], [1, look.edge]]) }); if (close > 0.35) g.type(count[i], [x + 6.3, 145.2], 16, { font: "Libre Franklin, Arial, sans-serif", weight: 500, fill: first < 0 || i < first ? mix(look.edge, look.soft, 0.5) : look.light }); }
  if (tile && tile.a > 0) g.rect(-50.4, 172, 100.8, 100 * tile.a, { fill: tile.color });
  if (lum > 0.01 && close > 0.8) falling(g, look, lum, t, seed, many, atoms);
}
function bead(g, look, q, r, i, a, close) { const c = mix(look.light, look.leather, 0.14 + 0.28 * hash(i, 6)); g.circle(q, r, { fill: c, stroke: mix(c, look.edge, 0.65), width: r * close > 5 ? 1 : 0.6, alpha: a }); if (r * close > 2) g.circle([q[0] - r * 0.3, q[1] - r * 0.34], r * 0.32, { fill: look.paper, alpha: 0.85 * a }); }
/** Steady light through the lens: every line follows the real bend in the glass and at the silicon. */
function beams(g, look, k) {
  const xs = range(13, (i) => lerp(-46.5, 46.5, i / 12)), P = xs.map((x) => [[x, -420], ...ray(x, 70)]), L = P[0], R = P[12], fade = g.linear([0, -30], [0, 70], [[0, alpha(look.light, 0.3)], [0.3, alpha(look.light, 0.5)], [1, alpha(look.light, 0)]]);
  g.with({ alpha: k }, () => { g.poly([[-46.5, -420], ...range(27, (i) => ray(lerp(-46.5, 46.5, i / 26), 1)[0]), [46.5, -420]], { fill: alpha(look.light, 0.17) }).poly([...L.slice(1), ...R.slice(1).reverse(), ...range(27, (i) => ray(lerp(46.5, -46.5, i / 26), 1)[0])], { fill: fade }); g.line(P, { stroke: g.linear([0, -30], [0, 70], [[0, look.light], [0.35, look.light], [1, alpha(look.light, 0)]]), width: 1.5, alpha: 0.85 }); });
}
/** Single bits of light come down, sink in, and each leaves a loose electron that drops onto the pile. */
function falling(g, look, lum, t, seed, many, atoms) {
  const top = Math.min(100, pile(many) - 5), a = lum * (1 - phase(atoms, 0, 0.55)); if (a <= 0.01) return;
  for (let i = 0; i < 20; i++) {
    const u = (hash(i, seed) + t * 0.3) % 1, x = lerp(-46, 46, hash(i, seed + 90)), deep = clamp(6 - 16 * Math.log(1 - 0.9 * hash(i, seed + 7)), 8, Math.max(10, Math.min(54, top - 6))), [p, q, r] = ray(x, deep), show = i / 20 < lum ? 1 : clamp(lum * 20 - i); if (show <= 0) continue;
    if (u < 0.5) { const path = [[x, -190], p, q, r], w = u / 0.5, len = [190 + p[1], Math.hypot(q[0] - p[0], q[1] - p[1]), deep], all = len[0] + len[1] + len[2], at = (d) => { d = clamp(d, 0, all); for (let k = 0; k < 3; k++) { if (d <= len[k] || k === 2) { const f = d / len[k]; return [lerp(path[k][0], path[k + 1][0], f), lerp(path[k][1], path[k + 1][1], f)]; } d -= len[k]; } }; const d = all * w, tail = range(9, (k) => at(d - 26 * (1 - k / 8))); g.line(tail, { stroke: g.linear(tail[0], tail[8], [[0, alpha(look.light, 0)], [1, look.light]]), width: 2.4, alpha: a * show * Math.min(1, w * 5) }).dot(at(d), 2.4, look.paper, { alpha: a * show * Math.min(1, w * 5) }); }
    else { const w = (u - 0.5) / 0.5, f = clamp(1 - w * 5), y = lerp(deep, Math.max(top, deep + 1), w * w), e = r[0] + Math.sin(w * 9 + i) * 1.6 * (1 - w); if (f > 0) g.glow(r, 9, look.light, 0.6 * f * a * show); if (y > 9) bead(g, look, [clamp(e, -36, y < 57 ? 36 : lerp(36, 9, clamp((y - 57) / 15))), y], 1.7, i, a * show * Math.min(1, w * 8, (1 - w) * 8), 1 / g.px); }
  }
}
/** Silicon, thousands of times closer: every atom shares a pair of electrons with each of its four neighbors. */
function lattice(g, look, k, t) {
  const D = 5, O = [0, 34], out = (q) => clamp((18.6 - Math.hypot(q[0] - O[0], (q[1] - O[1]) * 1.05)) / 5), u = (t / 5) % 1, hit = [O[0] + D / 2, O[1]], atom = mix(look.sea, look.silver, 0.32), e = mix(look.light, look.leather, 0.3);
  g.with({ alpha: phase(k, 0.35, 1) }, () => {
    for (let j = -4; j <= 4; j++) for (let i = -5; i <= 5; i++) { const q = [O[0] + i * D, O[1] + j * D]; for (const [dx, dy] of [[1, 0], [0, 1]]) { const m = [q[0] + (dx * D) / 2, q[1] + (dy * D) / 2], a = out(m); if (a <= 0) continue; const hole = i === 0 && j === 0 && dx; g.line([[q[0] + dx * 1.3, q[1] + dy * 1.3], [q[0] + dx * (D - 1.3), q[1] + dy * (D - 1.3)]], { stroke: look.film, thick: 0.9, alpha: a * 0.2 }); for (const s of [-1, 1]) if (!(hole && s > 0)) g.circle([m[0] + s * dy * 0.42 , m[1] + s * dx * 0.42], 0.33, { fill: mix(e, look.film, 0.45), alpha: a }); else { const back = Math.max(clamp(1 - u / 0.3) > 0 ? 1 : 0, phase(u, 0.94, 1)); g.circle([m[0], m[1] + 0.42], 0.33, { fill: mix(e, look.film, 0.45), alpha: a * back }).circle([m[0], m[1] + 0.42], 0.42, { stroke: look.light, width: 1.4, dash: [3, 3], alpha: a * (1 - back) }); } } const a = out(q); if (a > 0) g.circle(q, 1.3, { fill: g.radial(q, 1.35, [[0, shade(atom, 0.5)], [0.5, atom], [1, shade(atom, -0.5)]], [q[0] - 0.45, q[1] - 0.5]), stroke: look.edge, width: 1.1, alpha: a }); }
    // the bit of light, a small wave, and the electron it sets free
    const wave = (d) => { const p = [lerp(hit[0] - 5.5, hit[0], d / 26), hit[1] - 26 + d]; return [p[0] + Math.sin(d * 2.6) * 0.62, p[1]]; }, head = clamp(u / 0.3) * 26; if (u < 0.36) { const from = Math.max(0, head - 9 * clamp((0.36 - u) / 0.06)), pts = range(50, (i) => wave(lerp(from, head, i / 49))); if (head - from > 0.3) g.line(pts, { stroke: g.linear(pts[0], pts[49], [[0, alpha(look.light, 0)], [0.4, look.light], [1, look.paper]]), width: 3.4 }); }
    const f = u < 0.3 ? 0 : clamp(1 - (u - 0.3) / 0.22); if (f > 0) g.glow(hit, 3 + 4 * (1 - f), look.light, 0.9 * f);
    if (u > 0.3) { const w = (u - 0.3) / 0.7, way = (w) => [hit[0] - 2.5 * Math.sin(Math.min(1, w * 2.4) * 1.57) + Math.sin(w * 11) * 0.35, hit[1] + 0.42 + 30 * w ** 1.5], q = way(w), a = Math.min(1, (1 - w) * 6); g.line(range(18, (i) => way(w * lerp(Math.max(0, 1 - 0.3 / w), 1, i / 17))), { stroke: e, width: 1.4, alpha: 0.5 * a, dash: [2, 4] }); g.glow(q, 2.4, look.light, 0.5 * a); bead(g, look, q, 0.72, 3, a, 1 / g.px); }
  });
}
/** The red curtain, seen from its edge, slides over the cells and shuts out the light. */
function curtain(g, look, k, v, pic) {
  const y = -78 - 9000 * phase(pic, 0.05, 0.6), x1 = v[2] + 40, x0 = lerp(v[2] + 60, v[0] - 60, phase(k, 0.02, 0.5)); if (pic > 0.62) return; g.rect(x0, y + 7, x1 - x0, 8, { fill: look.shadow, alpha: 0.4 }).rect(x0, y, x1 - x0, 8, { r: 2, fill: g.linear([0, y], [0, y + 8], [[0, shade(look.leather, 0.28)], [0.4, look.leather], [1, shade(look.leather, -0.4)]]), stroke: look.edge, width: 1.4 });
}
/** The rows laid together. They spread up and down from ours until the picture is whole. */
function whole(g, look, S, s, v, k, k0) {
  const [x0, y0] = spot(-18, -12), [x1, y1] = spot(18, 12), up = lerp(TILE - 50, y0, k), low = lerp(TILE + 50, y1, k), tone = s.more > 0 ? toneOf(look, s.more) : (c) => c, rim = 150 * phase(k, 0.7, 1);
  if (rim > 1) { const H = low - up + 2 * rim; g.rect(x0 - rim + 50, up - rim + 90, x1 - x0 + 2 * rim, H, { fill: look.shadow, alpha: 0.5 * (rim / 150) }); g.rect(x0 - rim, up - rim, x1 - x0 + 2 * rim, H, { fill: g.linear([x0, y0], [x1, y1], [[0, shade(look.paper, 0.25)], [1, shade(look.paper, -0.08)]]) }); }
  const r = [Math.max(-18, (v[0] - OX) / MM), Math.max(-12, (Math.max(v[1], up) - OY) / MM), Math.min(18, (v[2] - OX) / MM), Math.min(12, (Math.min(v[3], low) - OY) / MM)]; if (r[2] <= r[0] || r[3] <= r[1]) return;
  const l = lerp(-50, x0, k0), e = lerp(50, x1, k0); g.with({ clip: box(l, up, e - l, low - up) }, () => g.with({ at: [OX, OY], scale: MM }, () => mosaic(g, look, S, SIZE, [r[0] + 1e-4, r[1] + 1e-4, r[2] - 1e-4, r[3] - 1e-4], { tone })));
}
const kept = new Map(), toneOf = (look, more) => { const k = Math.round(more * 20) / 20; if (!kept.has(k)) kept.set(k, tones(look, { stops: k })); return kept.get(k); };
/** The cell under the red square, drawn large beside the picture. */
function picked(g, look, s, env, caught) {
  const q = square(s), [x, y] = spot(...q), k = phase(s.pick, 0, 1), tall = env.tall, F = tall ? 27 : 20.5, at = tall ? [-1250, spot(0, 12)[1] + 2000 + (1 - k) * 9000] : [4250 + (1 - k) * 9000, spot(0, 0)[1] - 60 * F], fill = caught(...q);
  const d = 84, eyes = tall ? [[x - d, y + d, at[0] - 50 * F, at[1] - 46 * F], [x + d, y + d, at[0] + 50 * F, at[1] - 46 * F]] : [[x + d, y - d, at[0] - 50 * F, at[1] - 34 * F], [x + d, y + d, at[0] - 50 * F, at[1] + 172 * F]];
  const [a, b] = eyes; g.poly([[a[0], a[1]], [a[2], a[3]], [b[2], b[3]], [b[0], b[1]]], { fill: g.linear([x, y], at, [[0, alpha(look.leather, 0.04 * k)], [0.6, alpha(look.leather, 0.12 * k)], [1, alpha(look.leather, 0.3 * k)]]) }); for (const e of eyes) g.line([[e[0], e[1]], [e[2], e[3]]], { stroke: look.leather, thick: 13, alpha: 0.85 * k });
  g.rect(x - d, y - d, 2 * d, 2 * d, { stroke: look.edge, thick: 92, alpha: k }).rect(x - d, y - d, 2 * d, 2 * d, { stroke: look.leather, thick: 64, alpha: k });
  g.with({ at, scale: F }, () => cell(g, look, { fill, lum: 0.1 + 0.9 * fill, gate: 0, t: env.t, seed: 77, read: true }));
}
/** The piece of the picture that falls on our row of cells, as large as they are. It comes down from above. */
function sky(g, look, S, row, v) {
  const y = -330 - (1 - phase(row, 0.25, 0.9)) * 700, h = 210, mm = h / MM; if (y + h + 95 < v[1]) return;
  const x0 = Math.max(-18, (v[0] - OX) / MM - 0.1), x1 = Math.min(18, (v[2] - OX) / MM + 0.1), mid = (R0 + 0.5) * SIZE;
  g.with({ clip: box(v[0] - 9, y, v[2] - v[0] + 18, h) }, () => g.with({ at: [OX, y + h / 2 - mid * MM], scale: MM }, () => photo(g, look, S, [x0, mid - mm / 2, x1 - x0, mm], { crop: [x0, mid - mm / 2, x1 - x0, mm] })));
  for (let c = Math.floor(v[0] / 100); c <= v[2] / 100 + 1; c++) { const q = [(C0 + c + 0.5) * SIZE, mid], a = toneAt(S, ...q); g.poly(box(c * 100 - 46, y + h, 92, 95), { fill: g.linear([0, y + h], [0, y + h + 95], [[0, alpha(colorAt(S, ...q), 0.6 * a ** 0.6)], [1, alpha(colorAt(S, ...q), 0)]]) }); }
  g.line([[v[0] - 9, y + h], [v[2] + 9, y + h]], { stroke: look.edge, width: 2 }).line([[v[0] - 9, y], [v[2] + 9, y]], { stroke: look.edge, width: 2 });
}
