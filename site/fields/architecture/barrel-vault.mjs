import { clamp, length, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { F, earth, force } from "./parts.mjs";
import { centering, H, hall, HEAD, HS, lands, ONE, props, push, r, roots, seen } from "./_barrel-vault.mjs";
import { fallen, LASTS, ready } from "./_vault-fall.mjs";

// One stone hall, 8 m wide, cut open at the front. You stand inside it, then outside and above it, then back inside.
// The roof carries nothing but its own 22 tons for each meter of length. Red is the push it makes, at the field's 2.2 units for a ton.
// ex, ez, ed: where the eye is. A phone is taller than it is wide, so there the eye also moves by tx and tz, mostly up, and the roof climbs the page.
const THIN = 100; // the wall in the beat where it goes over
const FULL = [0, 0, 1, 1];

export default {
  ask: "Why did old stone halls have such thick walls and such small windows?",
  live: true, still: 0.6, thumb: 0, strip: [2, 3, 5, 6],
  opening: { ex: 70, ez: 170, ed: 560, tx: 0, tz: 0, long: 18, thick: 200, thin: 0, win: 1, sun: 1, line: 0, out: 0, build: 0, gap: 0, prop: 0, walk: 1250, wx: 10, stand: 100 },
  frame: [-660, -960, 1320, 1080], tall: [-560, -1000, 1120, 1400],
  title: { set: {}, at: "tl", frame: [-640, -950, 1280, 1000], tall: [-440, -1130, 940, 1360], room: [0.3, 0.078, 1.035, 1.028], tallRoom: [0, 0.25, 1, 1] },
  beats: [
    { say: "One stone arch makes a doorway.", at: "l", tallRoom: FULL, set: { ex: 1500, ez: 1300, ed: 2300, tx: -300, tz: 300, long: 1, win: 0, sun: 0, walk: 50 }, frame: [-640, -1040, 1330, 1160], tall: [-512, -1931, 1083, 2344] },
    { say: "Stand another one behind it, then another, with no gaps between them, and they make a roof. It is called a barrel vault.", at: "tl", room: [0.24, 0.06, 1, 1], tallRoom: FULL, set: { ex: 1500, ez: 1300, ed: 2300, tx: -900, tz: 1100, long: 14, win: 0, sun: 0, walk: 140 }, frame: [-640, -1190, 1700, 1290], tall: [-619, -2222, 1238, 2679] },
    { say: "Builders made it one stretch at a time, over a timber frame. When the stones were in, they slid the frame along and used it again.", at: "l", tallRoom: FULL, set: { ex: 420, ez: 620, ed: 1300, tx: -170, tz: 900, long: 12, win: 0, sun: 0, build: 1, walk: 230, wx: -230 }, frame: [-620, -1000, 1240, 1080], tall: [-346, -1417, 812, 1758] },
    { say: "Every arch in the row pushes outward at its feet. Together they push on both walls, all the way along.", at: "r", tallRoom: FULL, set: { ex: 700, ez: 1250, ed: 1500, tx: 100, tz: 350, long: 14, win: 0, sun: 0, out: 1, walk: -500 }, frame: [-125, -1080, 1234, 857], room: [0, 0, 0.9, 1], tall: [-10, -1396, 812, 1758] },
    { say: "The push goes in near the top of the wall and tries to tip it over. The wall's own weight turns it down toward the ground.", at: "r", set: { ex: 0, ez: 300, ed: 900, long: 14, win: 0, sun: 0, line: 1, walk: -500 }, tallRoom: FULL, frame: [120, -640, 560, 700], tall: [156, -1081, 669, 1448] },
    { say: "Make the walls thin, and the roof pushes them over.", size: "l", at: "tl", room: [0.05, 0.225, 0.95, 1], tallRoom: FULL, set: { ex: 200, ez: 460, ed: 1300, tx: -100, tz: 800, long: 9, win: 0, sun: 0, line: 1, thin: 1, walk: -500 }, frame: [-720, -800, 1440, 850], tall: [-541, -1930, 1083, 2344] },
    { say: "A wide window takes away stone, right where the push comes down. Now the push has nothing to press against.", at: "r", tallRoom: FULL, set: { ex: 90, ez: 330, ed: 800, long: 14, win: 0, sun: 0, line: 1, gap: 1, walk: -500 }, frame: [120, -640, 560, 700], tall: [156, -1183, 669, 1448] },
    { say: "Builders kept the windows narrow and far apart, and the halls were dim.", at: "l", set: { ex: 112, ez: 184, ed: 620 }, room: [0.36, 0, 1, 1], tallRoom: FULL, frame: [-630, -640, 790, 720], tall: [-560, -1400, 780, 1688] },
    { say: "The roof pushes the walls apart for as long as it stands. With nothing else to hold them, only thick stone, with few holes in it, is heavy enough to turn that push down into the ground.", at: "l", room: [0.3, 0.085, 0.992, 0.983], tallRoom: FULL, set: { ex: 0, ez: 1400, ed: 1500, tz: 800, long: 14, sun: 0, line: 1, out: 1, walk: 230, wx: 60 }, frame: [-760, -1180, 1520, 1260], tall: [-609, -1875, 1219, 2638] },
  ],
  play: { say: "Find the thinnest wall that stands without its props.", at: "tl", room: [0.2, 0.03, 1, 1.01], tallRoom: FULL, set: { ex: 160, ez: 380, ed: 1200, tz: 1100, long: 9, win: 0, sun: 0, line: 1, out: 0, prop: 1, walk: -500 }, frame: [-820, -1050, 1750, 1270], tall: [-90, -1625, 1000, 2164] },
  buttons: [{ name: "go", label: "Take the props away", from: 10, lasts: LASTS + 0.4, set: { stand: 0 } }, { name: "again", label: "Put them back", from: 10, lasts: 1.4, set: { stand: 100 } }],
  handles: [{ key: "thick", min: 80, max: 230, label: "How thick the walls are, in centimeters", from: 10, value: (s, env) => told(s, env), at: (s) => [r + s.thick + 34, -96], drag: (p) => ({ thick: p[0] - r - 34, stand: 100 }) }],
  draw(g, s, env) {
    const { look, t } = env, back = env.since.again < Infinity ? Math.sqrt(clamp(1 - s.stand / 100)) * (LASTS + 0.4) : 0, go = back > 0.02 ? back : env.since.go, gone = go < Infinity, // putting the props back runs the fall backward
      eye = { x: s.ex + (env.tall ? s.tx : 0), z: s.ez + (env.tall ? s.tz : 0), d: s.ed };
    // the wall as the page changes it, and how long it has been falling
    const wide = s.thin > 0 ? s.thick + (THIN - s.thick) * clamp(s.thin / 0.3) : s.thick, clock = s.thin > 0.3 ? clamp((s.thin - 0.3) / 0.45) * 1.75 : gone && lands(wide) > wide ? go - 0.35 : 0, falls = clock > 0, T = falls ? Math.floor(wide / 5) * 5 : wide;
    const fall = falls ? (j) => fallen(T, Math.max(0, clock - j * 0.05)) : null, still = 1 - clamp(clock * 6);
    // while it is being built, the back half is done, a frame carries the middle and the front has only its walls.
    // The front arches are lifted off one by one, the frame slides up from the back, and last the top stones rise off it
    const b = s.build, raise = b > 0 ? (j, m) => (j < 4 ? 2000 * phase(b, 0.22 + j * 0.05, 0.5 + j * 0.05) ** 2 : j < 7 && m > 3 ? [30, 62, 100][m - 4] * ((7 - j) / 3) * smooth(phase(b, 0.66 + (6 - m) * 0.06, 0.88 + (6 - m) * 0.06)) : 0) : undefined;
    const out = smooth(phase(s.out, 0.7, 1)), extra = [...(out > 0.05 ? range(Math.ceil(s.long)).slice(s.line > 0.5 ? 1 : 0).flatMap((j) => [-1, 1].map((k) => arrow(g, look, r + T + 14, j, k, out))) : []), ...(b > 0.02 ? centering(look, 400 + 950 * (1 - smooth(phase(b, 0.04, 0.62))), eye) : []), ...(s.prop > 0.02 ? props(look, T, Math.ceil(s.long), gone ? 1 - phase(go, 0, 0.7) : 1, 1900 * (1 - smooth(phase(s.prop, 0.02, 0.9)))) : [])];
    // the wide window opens once the hall is whole again
    const gap = phase(s.gap, 0.6, 1);
    if (!falls) ready(THIN, 1.8);
    earth(g, look, [[-6000, 0], [6000, 0]], env.tall ? 1400 : 420, { grass: false });
    hall(g, look, { eye, long: s.long, T, windows: s.win, sun: s.sun, raise, gap, fall, extra, light: falls ? still : 1, walk: s.walk > 0 ? { x: s.wx, y: s.walk, h: 172, step: 0.2, shadow: s.sun * 520, coat: s.sun > 0.5 ? look.edge : look.slate } : null });
    if (s.line > 0 && still > 0) {
      // a wide window cuts the push off at its head
      const path = push(T), whole = gap > 0.01 ? length(path.filter(([, z]) => z >= lerp(250, HEAD, gap))) / length(path) : 1, low = still * (1 - phase(gap, 0, 0.35));
      for (const k of [-1, 1]) {
        const band = (q, o) => force(g, look, q.map(([x, z]) => [k * x, -z]), { tons: q.map((v) => v[2]), t, alpha: still, ...o });
        band(path, { to: Math.min(s.line, whole) }); if (gap > 0.01) band(path.filter(([, z]) => z < lerp(250, 100, gap)), { alpha: low * phase(s.line, 0.9, 1) });
        roots(g, look, path, k, F, low * phase(s.line, 0.85, 1) * (1 - s.prop));
      }
    }
    // how thick the wall is, measured in the earth under it
    if (s.prop > 0.6) { const a = still * phase(s.prop, 0.6, 0.9), y = 26 + 8 * g.px; g.dim([r, y], [r + T, y], null, { stroke: look.edge, alpha: a }).label(Math.round(s.thick) + " cm", [r - 9 * g.px, y], { size: 16, anchor: "end", color: look.ink, alpha: a }); }
    if (s.prop > 0.6) grip(g, look, [r + T, -96], still * phase(s.prop, 0.6, 0.9));
  },
  notes: {
    answer: "A barrel vault is an arch stretched into a long roof. An arch pushes outward at its feet, so the vault pushes outward along the whole length of both walls. A thin wall would tip over, and a big window would leave a gap, so the walls stayed thick and the windows small.",
    meet: [
      ["Churches from around 1100", "Many European churches of that time have a barrel vault over the main hall, walls more than a meter thick and small windows."],
      ["Taq Kasra, Iraq", "The great hall of a palace near Baghdad, about 26 meters wide. Its brick vault is about 1 meter thick at the top, and its walls are up to 7 meters thick at the base."],
      ["Old sewers and railway tunnels", "A vault under the ground needs no thick walls of its own. The earth on both sides holds its feet."],
    ],
    number: ["1.3 m", "The thinnest wall that can hold up this roof, by calculation. The hall is 8 meters wide and its walls are 4.5 meters high."],
    wrong: ["The walls were thick to carry the weight of the roof.", "Stone carries that weight easily. The walls had to be thick because the roof also pushes them outward."],
    about: { name: "Barrel vault", wiki: "https://en.wikipedia.org/wiki/Barrel_vault" }, see: ["architecture/flying-buttress", "architecture/dome", "mechanics/wedge"],
  },
};
/** What the grip has done, for somebody who can't see the drawing: where the push comes down in the wall, and whether that holds. */
function told(s, env) {
  const T = s.thick, spare = Math.round(T - lands(T)), wall = `The walls are ${Math.round(T)} cm thick`, gone = env?.since?.go < Infinity;
  return gone ? `${wall}. The props are gone, and the hall ${spare < 0 ? "has fallen" : "stands"}` : spare < 0 ? `${wall}. The push leaves the wall above the ground, and only the props hold it` : `${wall}. The push comes down ${spare} cm inside the outer face`;
}
/** The push of one arch, on the outside of a wall: 34 units long and 2.2 wide for each ton. x: its tail. j: which arch. k: 1 to the right, -1 to the left. */
function arrow(g, look, x, j, k, a) {
  const L = H * 34 * a, w = (H * 2.2) / 2, y = j * ONE + 50, pts = [[0, -w], [L - 27, -w], [L - 27, -w * 2.8], [L, 0], [L - 27, w * 2.8], [L - 27, w], [0, w]].map(([u, v]) => [k * (x + u), HS - 26 + v]);
  return { pts, y: [y, y + 1], draw: (p) => { const q = pts.map(([m, z]) => p([m, y, z])); g.poly(q, { fill: look.load, stroke: look.linen, width: Math.min(1.2, (0.12 * Math.abs(q[0][1] - q[6][1])) / g.px) }); } };
}
/** An iron ring on the wall, to pull it by. */
function grip(g, look, [x, y], a) { g.with({ alpha: a }, () => g.rect(x, y - 16, 12, 32, { fill: look.iron, stroke: look.edge, width: 1.1, r: 2 }).circle([x + 34, y], 25, { stroke: look.edge, thick: 8 + 2 * g.px }).circle([x + 34, y], 25, { stroke: look.iron, thick: 8 }).arc([x + 34, y], 26.5, 3.4, 5.2, { stroke: shade(look.iron, 0.6), thick: 1.8 })); }
