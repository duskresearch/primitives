// A lamp 100 mm up, a film 50 mm up, paper on the table. The lamp is a point, so the picture on the paper is exactly twice the size of the film.
// Every ray below the film carries the light that spot of film lets through, worked out from the photograph itself.
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, part, phase, polar, range, smooth, TAU } from "../../engine/math.mjs";
import { alpha, lab, mix, shade } from "../../engine/color.mjs";
import { colorAt, filmPath, photo, shaft, shot, strip, tones } from "./parts.mjs";

const LAMP = 100, Z = 50, CARD = 24, RC = 7.5, BIG = LAMP / (LAMP - Z), CAST = LAMP / (LAMP - CARD);
/** Film with a little more bite than the eye: the brightest sky comes out nearly black. */
const bite = (L) => 0.2 + 0.74 * clamp((L - 0.2) / 0.62) ** 1.12;
/** How much of the lamp gets through the film where the scene had this color: 1 is clear film. */
const lets = (c) => (1 - 0.94 * clamp((bite(clamp(lab(c)[0])) - 0.2) / 0.74)) ** 1.7;
const COLS = 40, ROWS = [10.5, 6, 1.5, -3, -7.5, -11];
let rows; const light = (S) => (rows ??= ROWS.map((y) => range(COLS, (i) => { const x = -18 + ((i + 0.5) * 36) / COLS; return lets(colorAt(S, x, -y)); })));
const view = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
/** Where the card hangs, coming in from the right as s.card goes to 1. */
const cardAt = (s) => [s.cx + 120 * (1 - smooth(s.card)), s.cy - 30 * (1 - smooth(s.card))];

export default {
  ask: "Why does film turn a bright sky dark and a dark jetty pale?",
  opening: { yaw: -22, pitch: 44, cover: 1, scene: 0, lamp: 0, px: 0, py: 0, glow: 0, dev: 0, copies: 0, card: 0, cx: 9, cy: -8.5 },
  frame: [-52, -86, 104, 116], tall: [-46, -88, 92, 120],
  title: { set: { lamp: 1, dev: 1 }, frame: [-50, -76, 100, 104], tall: [-45, -92, 90, 124], at: "bl", room: [0.36, 0.04, 1, 1] },
  beats: [
    { say: "The evening sky sends a lot of light into the camera. The jetty and the rocks send very little.", at: "l", set: { yaw: 0, pitch: 90, cover: 0, scene: 1, px: 190, dev: 1 }, frame: [-18.6, -12.6, 34, 25.2], tall: [-10.8, -12.6, 18.4, 25.2] },
    { say: "Where light fell, a bath turns the film to silver, in specks so fine that they look black. The sky comes out dark and the jetty clear, and that is a negative.", at: "bl", room: [0, 0.05, 1, 0.76], set: { yaw: 0, pitch: 90, cover: 0.7, scene: 1, px: 190, dev: 1 }, frame: [-27, -18.5, 52, 37], tall: [-12.5, -17.6, 23, 35.2] },
    { say: "Now shine a lamp through the film. The black silver holds the light back, and the clear parts let it through.", at: "r", set: { lamp: 1, pitch: 34, yaw: -30, px: 190 }, frame: [-29, -66, 58, 54], tall: [-25, -72, 50, 66] },
    { say: "Under it lies paper coated with silver salts, like the film. The most light lands below the clear parts, so the jetty shines.", at: "l", set: { lamp: 1, glow: 1, pitch: 52, yaw: -16 }, frame: [-42, -37, 80, 63], tall: [-38, -51, 68, 84] },
    { say: "A bath darkens the paper wherever light fell, and the evening returns.", size: "l", at: "r", set: { dev: 1, pitch: 52, yaw: -16 }, frame: [-48, -53, 99, 85], tall: [-38, -51, 68, 84] },
    { say: "Developed film is black where light fell, so it turns bright things dark. The paper works the same way and turns them back, print after print.", at: "l", set: { yaw: 0, pitch: 90, dev: 1, px: 14, py: -49, copies: 1 }, frame: [-34, -19, 100, 101], tall: [-28, -20, 86, 108] },
  ],
  play: { say: "Move the card until the person on the jetty is gone from the print. Then find the spot where the card hardly matters, because the film blocks that light already.", at: "bl", room: [0.3, 0.03, 0.99, 0.85], set: { lamp: 1, dev: 1, card: 1, px: 0, py: 0, copies: 0, pitch: 46, yaw: -20 }, frame: [-44, -84, 90, 112], tall: [-43, -90, 86, 118] },
  handles: [{ key: "cx", keys: ["cx", "cy"], ranges: [[-25, 25], [-16, 11]], min: -25, max: 25, label: ["Where the card hangs in the light, from side to side", "Where the card hangs in the light, up and down"], from: 7, value: (s, env) => { const x = (s.cx * CAST) / BIG, y = (-s.cy * CAST) / BIG; return Math.abs(x) > 18 || Math.abs(y) > 12 ? "The card shades only the white border of the print" : `The film lets ${Math.round(100 * lets(colorAt(shot(env.look, {}), x, y)))} percent of the light through here, and the card stops it`; }, at: (s) => view(s).p([...cardAt(s), CARD]),
    drag: (p, s) => { const w = view(s), o = w.p([0, 0, CARD]), a = w.p([1, 0, CARD]), b = w.p([0, 1, CARD]), u = [a[0] - o[0], a[1] - o[1]], v = [b[0] - o[0], b[1] - o[1]], q = [p[0] - o[0], p[1] - o[1]], D = u[0] * v[1] - u[1] * v[0]; return { cx: (q[0] * v[1] - q[1] * v[0]) / D, cy: (u[0] * q[1] - u[1] * q[0]) / D }; } }],
  strip: [2, 3, 4, 5],
  draw(g, s, env) {
    const { look } = env, w = view(s, g), S = shot(look, {}), neg = tones(look, { negative: 1, curve: bite }), pos = tones(look, { gray: 1, curve: bite }), [cx, cy] = cardAt(s), sx = cx * CAST, sy = cy * CAST;
    g.flood(look.ground);
    // the scene itself, in color, lying where the film will unroll over it
    if (s.scene > 0.004) w.decal([125 * (1 - phase(s.scene, 0, 0.62)), 0, 0], [1, 0, 0], [0, -1, 0], () => g.with({}, () => { photo(g, look, S, [-18, -12, 36, 24]); g.rect(-18, -12, 36, 24, { stroke: look.edge, width: 1.2 }); }), { layer: -2 });
    // the paper: what it holds (dev), and the light lying on it (glow)
    // The bath runs over it from left to right once the lamp is out, and the picture comes up behind the edge of the water.
    const lit = s.glow * (1 - phase(s.dev, 0, 0.3)), bath = part(s.dev, 0.3, 1), run = lerp(-46, 74, bath), wet = bath > 0 && bath < 1;
    const toned = (dev, seen = new Map()) => (c) => { let v = seen.get(c); if (v) return v; const base = mix(look.paper, pos(c), dev), T = lets(c), dim = mix(base, look.ground, 0.62 * lit); v = mix(dim, mix(mix(base, look.light, 0.55), look.paper, 0.35 * T), lit * T); seen.set(c, v); return v; };
    const paper = (x, y, turn, layer, own, z = 0) => { const c = Math.cos(turn), n = Math.sin(turn), rim = mix(look.paper, look.ground, 0.62 * lit * own); w.decal([x, y, z], [c, n, 0], [n, -c, 0], () => { for (const [k, a] of [[1, 0.35], [2.4, 0.22], [4.4, 0.12]]) g.rect(-40 + k * 0.6, -28 + k, 80, 56, { fill: look.shadow, alpha: a, r: k }); g.rect(-40, -28, 80, 56, { fill: g.linear([-40, -28], [40, 28], [[0, shade(rim, 0.2)], [0.6, rim], [1, shade(rim, -0.1)]]), stroke: look.edge, width: 1.1 }); if (!own || !wet) photo(g, look, S, [-36, -24, 72, 48], { tone: own ? toned(bath) : pos });
      if (own && wet) {
        const e = Math.min(36, run), far = clamp(run - 32, -36, 36); g.rect(-36, -24, 72, 48, { fill: look.paper }); if (e > -36) { photo(g, look, S, [-36, -24, e + 36, 48], { crop: [-18, -12, (e + 36) / 2, 24], tone: toned(1) }); if (e > far) g.rect(far, -24, e - far + 0.3, 48, { fill: g.linear([run - 32, 0], [run, 0], [[0, alpha(look.paper, 0)], [0.55, alpha(look.paper, 0.45)], [1, look.paper]]) }); }
        const edge = range(29, (i) => { const y = -28 + i * 2; return [run + 2.2 * Math.sin(y * 0.16 + 1) + 0.8 * Math.sin(y * 0.47), y]; }), film = (d, a) => g.poly([...edge, ...edge.map(([x, y]) => [x - d, y]).reverse()], { fill: g.linear([run, 0], [run - d, 0], [[0, alpha(mix(look.sea, look.paper, 0.45), a)], [1, alpha(look.sea, 0)]]) });
        g.with({ clip: [[-40, -28], [40, -28], [40, 28], [-40, 28]] }, () => { film(34, 0.42); film(5, 0.5); g.line(edge.map(([x, y]) => [x + 0.7, y]), { stroke: look.edge, thick: 0.8, alpha: 0.22 }).line(edge, { stroke: mix(look.paper, look.silver, 0.2), thick: 0.7, alpha: 0.95 }); });
      }
      if (own && s.card > 0.01) g.with({ clip: [[-36, -24], [36, -24], [36, 24], [-36, 24]] }, () => { const r = RC * CAST * 1.2; g.circle([sx, -sy], r, { fill: g.radial([sx, -sy], r, [[0, look.paper], [0.7, look.paper], [0.84, alpha(look.paper, 0.6)], [1, alpha(look.paper, 0)]]) }); });
      g.rect(-36, -24, 72, 48, { stroke: look.edge, width: 0.8, alpha: 0.7 }); }, { layer }); };
    if (s.copies > 0.01) { const a = smooth(part(s.copies, 0.35, 1)), b = smooth(part(s.copies, 0.2, 0.85)); paper(s.px + 9 * b + 230 * (1 - b), s.py - 3 * b, -0.17 * b, -1.6, 0); paper(s.px + 3 * a + 230 * (1 - a), s.py - 1 * a, 0.075 * a, -1.3, 0); }
    if (s.px < 180) paper(s.px, s.py, 0, -1, 1);
    // light below the film, row by row from the back
    const on = phase(s.lamp, 0.3, 1) * (1 - phase(s.pitch, 56, 70));
    if (on > 0.004) ROWS.forEach((y, j) => { const back = y * BIG > sy, T = light(S)[j]; w.paint([0, y, Z / 2], () => g.with({ blend: "screen" }, () => {
      for (let i = 0; i < COLS; i++) { const a = T[i] * on * 0.62; if (a < 0.02) continue; const x0 = -18 + (i * 36) / COLS, x1 = x0 + 36 / COLS, hid = Math.hypot((x0 + x1) / 2 * BIG - sx, y * BIG - sy) < RC * CAST && s.card > 0.01, end = hid ? (Z - CARD) / Z : 1, down = (x) => w.p([x * lerp(1, BIG, end), y * lerp(1, BIG, end), Z * (1 - end)]), P0 = w.p([x0, y, Z]), P1 = w.p([x1, y, Z]);
        g.poly([P0, P1, down(x1), down(x0)], { fill: g.linear(P0, down(x0), [[0, alpha(look.light, a)], [1, alpha(look.light, a * (hid ? 0.8 : lerp(0.14, 0.3, lit)))]]) }); }
    }), { layer: back ? 1 : 1.6 }); });
    // the card on its wire
    if (s.card > 0.004) { w.tube({ points: [[cx + RC - 0.6, cy, CARD + 0.4], [cx + 34, cy - 7, CARD + 0.6], [cx + 150, cy - 34, CARD + 2]], r: 0.42, color: look.silver, layer: 1.3 }); w.cylinder({ at: [cx, cy, CARD], r: RC, h: 0.7, color: look.leather, gloss: 0.1, layer: 1.35 }); w.decal([cx, cy, CARD + 0.75], [1, 0, 0], [0, -1, 0], () => { if (on > 0) g.circle([0, 0], RC * 0.96, { fill: alpha(look.light, 0.2 * on) }); g.circle([0, 0], RC * 0.82, { stroke: shade(look.leather, 0.35), width: 0.9, alpha: 0.7 }); }, { layer: 1.4 }); }
    // the film
    // the strip comes in from the left. Its cut end stops just past the frame that lies over the scene
    const end = lerp(-75, 21.5, smooth(s.cover)), path = filmPath([[-170, Z], [170, Z]]), tele = shot(look, { f: 85, pan: 9 }), wide = shot(look, { f: 35 }), own = (q) => () => photo(g, look, q, [-18, -12, 36, 24], { tone: neg }), flat = phase(s.pitch, 66, 90);
    if (s.cover > 0.004) {
      if (flat > 0.01) w.decal([0, 0, Z - 1], [1, 0, 0], [0, -1, 0], () => { for (const [k, a] of [[0.4, 0.3], [0.9, 0.2], [1.7, 0.12]]) g.rect(end - 160, -17.5 + k, 160 + k, 35, { fill: look.shadow, alpha: a * flat }); }, { layer: 2.9 });
      strip(w, look, path, { s1: 170 + end, layer: 3, edge: 1, frames: [{ s: 56, draw: own(tele), label: "20A" }, { s: 94, draw: own(S), label: "21" }, { s: 132, draw: own(wide), label: "21A" }, { s: 170, draw: own(S), label: "22" }] });
      if (on > 0.01) w.decal([0, 0, Z + 0.1], [1, 0, 0], [0, -1, 0], () => g.rect(-18, -12, 36, 24, { fill: look.light, alpha: 0.1 * on, blend: "screen" }), { layer: 3.1 });
    }
    // light above the film, and the lamp
    const tip = range(12, (i) => { const [x, y] = polar(2.6, (i / 12) * TAU); return [x, y, LAMP]; }), gate = [[-18, 12, Z], [18, 12, Z], [18, -12, Z], [-18, -12, Z]];
    if (on > 0.004) { shaft(w, look, tip, gate, { strength: 0.42 * on, layer: 2.95, streaks: 7, dust: 26 }); }
    const up = 260 * phase(s.pitch, 52, 80); if (up < 259) lampShade(w, look, up, on);
    w.done();
  },
  notes: {
    answer: "Where light falls on film, a bath of developer leaves silver, in specks so fine that they look black. The brightest parts of a scene become its darkest parts, and that is a negative. Shine a lamp through it onto paper that works the same way. Little light gets through the black parts, so the paper stays pale there, and the scene is right again.",
    meet: [
      ["X-ray pictures", "Bones look white because they stop more of the rays than flesh does. The film behind them gets little light and stays clear, and nobody bothers to print it."],
      ["Movies", "For most of cinema's history the film in the camera was a negative. Theaters showed prints made from copies of it."],
      ["Dodging", "Printers hold a small card on a wire in the light to keep part of a picture from going too dark. Photo editing programs still use a card on a stick as the sign for it."],
      ["The first one", "The oldest negative known to survive shows a window at Lacock Abbey in England. William Henry Fox Talbot made it in August 1835."],
    ],
    number: ["2 flips", "One on the film and one on the paper. Any even number of flips brings the scene back."],
    about: { name: "Negative (photography)", wiki: "https://en.wikipedia.org/wiki/Negative_(photography)" }, see: ["photography/latent-image", "color/complementary-colors", "cinema/frame-rate", "perception/figure-and-ground"],
  },
};
/** An enamel shade with a bulb in it, hanging with its opening at height z. */
function lampShade(w, look, away, on) {
  const z = LAMP, y = away;
  w.lathe({ at: [0, y, z - 2], profile: [[0, 0.5], [13, 0], [13.4, 0.9], [12.4, 4.5], [9, 9.5], [4.6, 12.5], [4, 13.5], [3.7, 19], [2.6, 20.6], [0, 20.8]], color: mix(look.sea, look.silver, 0.28), gloss: 0.5, layer: 5 });
  w.tube({ points: [[0, y, z + 18], [0, y, z + 90]], r: 0.6, color: shade(look.film, -0.5), layer: 4.9 });
  if (on > 0.01) w.paint([0, y, z], () => { const c = w.p([0, y, z - 2]); w.g.glow([c[0], c[1] + 3], 27, look.light, 0.85 * on); }, { layer: 4.8 });
}
