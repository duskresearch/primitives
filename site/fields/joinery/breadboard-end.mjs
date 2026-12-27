import { clamp, lerp, phase, polar, range } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { box, carve, cast, chalk, MOVES, prism, rod, sliced, timbers, trace, tree, warm } from "./parts.mjs";

// Millimeters, at true scale. A cherry tabletop 950 wide and 28 thick, glued up from five boards that run along x and end at x = 0. The walnut end piece is 100 wide and runs across.
// wet: points of moisture since the table was made. Indoors a year swings about 4 points, so summer is +2 and winter is -2.
const HALF = 475, T = 28, END = 100, FAR = -1350, NEAR = -640, PEG = [-382, 0, 382], PX = 46, r = 5, SLOT = 5, E = MOVES.cherry.t;
const R = Math.PI / 180, flat = (p, s) => { const a = s.yaw * R, b = s.pitch * R; return [p[0] * Math.cos(a) - p[1] * Math.sin(a), -(p[0] * Math.sin(a) + p[1] * Math.cos(a)) * Math.sin(b) - p[2] * Math.cos(b)]; };
const page = (p, s) => { const o = flat([s.x, s.y, s.z], s), q = flat(p, s); return [q[0] - o[0], q[1] - o[1]]; };
const F = (w, h, dx = 0, dy = 0) => [-w / 2 + dx, -h / 2 + dy, w, h];

// ---- the top. Every board has its bark side up, so all five curl the same way. The second one can split along y = -205
const CRACK = -205, BOARDS = [[-HALF, -300, -8], [-300, CRACK, 12], [CRACK, -110, 107], [-110, 105, -20], [105, 290, 14], [290, HALF, -10]];
const hole = (y, long) => prism([...range(9, (i) => polar(r, Math.PI + (i / 8) * Math.PI, [PX, y - long])), ...range(9, (i) => polar(r, (i / 8) * Math.PI, [PX, y + long]))], "z", 0, T);
const tongues = [[-452, -312, -382, SLOT], [-60, 60, 0, 0], [312, 452, 382, SLOT]].map(([a, b, y, long]) => ({ a, b, cut: carve([box(12, 78, a, b, 9, 19)], hole(y, long)) }));
const board = ([a, b, off], i) => { const mid = i === 1 || i === 2 ? CRACK : (a + b) / 2, rings = tree({ at: [mid + (i === 2 ? 12 : off), -46], gap: 8.5, seed: i === 2 ? 1 : i, sway: 9, taper: 0.08 }), body = [box(FAR, NEAR, a, b, 0, T), box(NEAR, 0, a, b, 0, T)], lip = [box(0, 12, Math.max(a, -455), Math.min(b, 455), 9, 19)], tongue = tongues.filter((t) => t.a >= a && t.b <= b).flatMap((t) => t.cut);
  return { blocks: [...body, ...lip, ...tongue], bent: [...sliced([box(FAR, 0, a, b, 0, T)], "y", i === 1 || i === 2 ? 2 : 4), ...lip, ...tongue], rings, i }; };
const TOPS = BOARDS.map(board);
// ---- the end piece, whose own x runs along y. The lower two thirds hold the slots for the tongues, the lid is the rest
const own = (x0, x1, y0, y1, z0, z1) => box(y0, y1, -x1, -x0, z0, z1), across = [["z", 90]], RING = tree({ at: [-24 - END / 2, -70], gap: 7, seed: 12, sway: 9, taper: 0.03 });
const TRAY = carve([own(0, END, -HALF, HALF, 0, 19)], own(-1, 12, -463, 463, 9, 20), [own(5, 80, -464, -300, 9, 20), own(5, 80, -61, 61, 9, 20), own(5, 80, 300, 464, 9, 20)]);
const LID = carve([own(0, END, -HALF, HALF, 19, T)], ...PEG.map((y) => prism(range(14, (i) => polar(r, (i / 14) * Math.PI * 2, [y, -PX])), "z", 18, T + 1)));
const PEGS = PEG.map((y, i) => ({ blocks: [rod(0, T + 0.6, r, { n: 14, ease: 0 })], top: [rod(19, T + 0.6, r, { n: 28, ease: 0.5 })], wood: "maple", rings: tree({ at: [3 * i - 4, -14], gap: 2.4, seed: 60 + i }), y }));
const LATER = [...TOPS, { blocks: TRAY, wood: "walnut", rings: RING }, { blocks: LID, wood: "walnut", rings: RING }, ...PEGS, ...TOPS.map((t) => ({ blocks: t.bent, rings: t.rings }))];

/** The curl of a board cut 46 above the heart of the tree, after it has dried by eight points: the rings pull straight, and the edges rise. */
const DRY = 8, BEND = (2 * (1 - (1 - MOVES.cherry.t * DRY) / (1 - MOVES.cherry.r * DRY))) / (46 + T / 2);
/** Where a point across the top goes. The middle peg holds y = 0. hold: 1 if the whole end is glued. If something stops a side from shrinking, the wood splits there, widest at the end. */
const lost = (wet, hold) => (hold > 0 ? hold * HALF * Math.max(0, -E * wet) : Math.max(0, -E * wet * -PEG[0] - SLOT)), sideways = (y, x, s) => y * (1 + E * s.wet) + (clamp((x - NEAR) / -NEAR) ** 1 * lost(s.wet, s.glued) * (y <= CRACK - 0 ? -1 : s.glued > 0 ? 1 : 0));

/** A tall page looks along the table from its corner, so that the wide top fills it: ty and tp turn and tip the camera there. */
const seen = (s, env) => (env?.tall ? { ...s, yaw: s.yaw + s.ty, pitch: s.pitch + s.tp } : s), width = (s) => 2 * HALF * E * s.wet;

export default {
  ask: "Why does an old table have a strip across its end?",
  opening: { yaw: -50, pitch: 42, x: -120, y: 0, z: 28, pull: 0, curl: 0, wet: 0, glued: 0, lid: 0, bowl: 1, ty: 0, tp: 0 },
  frame: F(980, 620), tall: F(760, 860),
  title: { set: { x: -170, y: 40 }, room: [0.34, -0.08, 1.04, 0.57], frame: F(900, 520), tall: F(700, 800) },
  beats: [
    { say: "Pull the strip off, and a wide tabletop starts to curl. As wood dries, its rings try to straighten, and they bend the board with them. Blue shows where it was flat.", at: "bl", set: { yaw: -80, pitch: 17, x: 0, y: 0, z: 50, pull: 1, curl: 1, bowl: 0, ty: 9, tp: 8 }, frame: F(1080, 350, 0, -30), tall: F(980, 900, 0, -290) },
    { say: "Put it back, and the top lies flat. The strip has its grain running across the table, and wood is much stiffer along its grain.", at: "bl", set: { yaw: -58, pitch: 27, x: -30, bowl: 0, tp: 9 }, frame: F(900, 470), tall: F(860, 800, 0, -280) },
    { say: "But in summer the top swells wider, shown in blue. The strip does not grow longer, so the top sticks out past it.", at: "bl", set: { yaw: -30, pitch: 56, x: 2, y: -470, z: 14, wet: 2, bowl: 0 }, frame: F(110, 64), tall: F(90, 106, 0, -12) },
    { say: "Glue the strip on, and a dry winter can split the top.", at: "r", size: "l", set: { yaw: -25, pitch: 54, x: -22, y: -222, z: 28, wet: -4, glued: 1, bowl: 0, ty: -37 }, frame: F(223, 196, 60, 0), tall: F(260, 320, 0, -24) },
    { say: "So the strip is held another way. Saw it open, and lift away the upper half. Three tongues reach in from the top, and a peg goes through each one.", at: "bl", set: { yaw: -80, pitch: 50, x: 10, y: 0, z: 60, lid: 0.45, bowl: 0, ty: 14 }, frame: F(1040, 400), tall: F(900, 900, 0, -330) },
    { say: "Only the middle peg fits tight. The outer holes are long slots, so the top can slide past its pegs as it swells and shrinks. The blue is the room left.", at: "br", set: { yaw: -80, pitch: 56, x: 60, y: -380, z: 19, wet: 2, lid: 1, bowl: 0 }, frame: F(170, 92, 0, 7), tall: F(96, 122) },
    { say: "The strip holds the top flat, and the slots let it change width, so nothing splits. By winter the strip sticks out instead. You can feel that step with your thumb.", at: "r", set: { yaw: 30, pitch: 40, x: 24, y: -470, z: 14, wet: -2, bowl: 0 }, frame: F(150, 110), tall: F(130, 150, 0, -10) },
  ],
  play: { buttons: "left", say: "Drag the edge of the top to dry it out. Find the point where the peg runs out of slot and the top splits.", at: "br", set: { yaw: -76, pitch: 54, x: 6, y: -352, z: 19, wet: 2, lid: 1, bowl: 0 }, frame: F(330, 180, 0, 8), tall: F(290, 330, 0, -40) },
  handles: [{ key: "wet", min: -13, max: 5, from: 8, label: "How damp the top is", value: (s) => { const mm = Math.round(width(s)); return lost(s.wet, 0) > 0.04 ? `The top has shrunk ${-mm} millimeters and split` : mm ? `The top is ${Math.abs(mm)} ${Math.abs(mm) === 1 ? "millimeter" : "millimeters"} ${mm > 0 ? "wider" : "narrower"} than the strip` : "The top is as wide as the strip"; }, at: (s) => page([-26, sideways(-HALF, 0, s), T], s) }],
  choices: true, buttons: [{ name: "winter", label: "Winter", from: 8, lasts: 1.2, set: { wet: -2 } }, { name: "summer", label: "Summer", from: 8, lasts: 1.2, set: { wet: 2 } }],
  thumb: 0,
  draw(g, now, env) {
    const s = seen(now, env), { look } = env, o = flat([s.x, s.y, s.z], s), w = space(g, { yaw: s.yaw, pitch: s.pitch, at: [-o[0], -o[1]] });
    warm(LATER, 24);
    const k = BEND * phase(s.curl, 0.25, 1), bent = k > 1e-7, still = !bent && Math.abs(s.wet) < 1e-4, split = lost(s.wet, s.glued) > 0.04;
    const warp = still ? undefined : bent ? ([x, y, z]) => { const a = y * k, q = 1 / k - z; return [x, q * Math.sin(a), 1 / k - q * Math.cos(a)]; } : null;
    // the two halves of the second board part company only once the split has opened
    const tops = TOPS.map((t) => ({ blocks: bent ? t.bent : t.blocks, rings: t.rings, at: [0, 0, 0], warp: warp === null ? ([x, y, z]) => [x, sideways(y, x, { ...s, y: 0 }) + (t.i === 2 && y === CRACK && split ? seam(x, s) : 0), z] : warp }));
    const pegs = 1 - phase(s.pull, 0, 0.35), away = 4200 * phase(s.pull, 0.22, 1) ** 1.8, off = phase(s.lid, 0, 1), rise = 900 * off ** 1.5, list = [...tops];
    if (away < 4190) {
      list.push({ blocks: TRAY, wood: "walnut", rings: RING, at: [away, 0, 0], turn: across });
      if (rise < 890) list.push({ blocks: LID, wood: "walnut", rings: RING, at: [away, 0, rise], turn: across });
      if (pegs > 0.004) PEGS.forEach((p, i) => list.push({ blocks: p.blocks, wood: "maple", rings: p.rings, at: [PX, p.y, 760 * (1 - pegs) ** 1.5 * (1 + 0.12 * i)], turn: [["y", -90]] }));
    }
    cast(w, look, list.slice(0, 7), -150, { soft: 70, strength: 0.24 }); timbers(w, look, list); w.done();
    if (split) { const up = (x, k, z = T) => w.p([x, sideways(CRACK, x, s) + k * seam(x, s), z]), into = [up(NEAR, 0), up(0, 0), ...(off > 0.9 ? [up(0, 0, 19), up(12, 0, 19), up(12, 1, 19), up(0, 1, 19)] : []), up(0, 1)]; w.paint([0, 0, 0], () => g.poly(into, { fill: shade(look.walnut, -0.62) }), { layer: 1 }).done(); } // dark, looking down into the split
    if (bent) { trace(w, look, FLAT, { alpha: phase(s.curl, 0.6, 1), width: 1.8 }); w.done(); }
    blue(w, look, s, off); w.done();
    if (off > 0.25) { timbers(w, look, PEGS.map((p) => ({ blocks: p.top, wood: "maple", rings: p.rings, at: [PX, p.y, 0], turn: [["y", -90]] }))); w.done(); } // the pegs stand in front of the blue
    if (s.bowl > 0.002) bowl(w, look, 2400 * (1 - s.bowl) ** 1.7);
  },
  notes: {
    answer: "The strip is called a breadboard end. It keeps a wide tabletop from curling, because its grain runs across the table and wood is stiff along its grain. The top still swells and shrinks across its width, so only the middle is fixed tight. The outer pegs sit in long slots that let the top slide.",
    meet: [["Bread boards", "The joint is named after wooden boards for cutting bread, which had a strip at each end to keep them flat."], ["Farmhouse tables", "Long tables often have pegs showing in a row near each end. The slots they pass through are hidden inside."], ["Drawing boards", "A drawing board has to stay flat and keep a true edge for the T-square, so many had a strip across each end."]],
    number: ["9 mm", "How much wider a cherry tabletop 95 centimeters across gets between a dry winter and a damp summer."],
    wrong: ["If the strip no longer lines up with the top, the table is badly made.", "It is a sign that the joint is working. The top has changed width with the season, and the strip has let it."],
    about: { name: "Wood warping", wiki: "https://en.wikipedia.org/wiki/Wood_warping" }, see: ["joinery/wood-movement", "joinery/frame-and-panel", "joinery/dowel"],
  },
};
const FLAT = { blocks: [box(-3, 0, -HALF, HALF, 0, T)] };
/** Both halves of the split board share the line y = CRACK: this puts the inner half's side of it back where the rest of that half is. */
const seam = (x, s) => clamp((x - NEAR) / -NEAR) * lost(s.wet, s.glued) * (s.glued > 0 ? 2 : 1);
/** Blue: how far the top sticks out past the strip, and the room left at each end of a slot. */
function blue(w, look, s, off) {
  const e = sideways(-HALF, 0, s), shapes = [];
  if (e < -HALF - 0.05 && !s.pull) shapes.push([[-500, -HALF, T], [0, -HALF, T], [0, e, T], [-500, e, T]], [[0, -HALF, 0], [0, e, 0], [0, e, T], [0, -HALF, T]]);
  if (e > -HALF + 0.05 && !s.pull && !s.glued) shapes.push([[-0.1, -HALF, 0], [-0.1, e, 0], [-0.1, e, T], [-0.1, -HALF, T]]); // the end piece's own shoulder, seen from behind
  if (off > 0.25) for (const y of [PEG[0], PEG[2]]) {
    const c = sideways(y, PX, s), ring = (cy, a, b) => range(13, (i) => [...polar(r, lerp(a, b, i / 12), [PX, cy]), 19]);
    if (c + SLOT - y > 0.12) shapes.push([...ring(c + SLOT, 0, Math.PI), ...ring(y, Math.PI, 0)]);
    if (y - (c - SLOT) > 0.12) shapes.push([...ring(c - SLOT, Math.PI, 2 * Math.PI), ...ring(y, 2 * Math.PI, Math.PI)]);
  }
  if (shapes.length) chalk(w, look, w.eye[0] > 0 ? shapes.filter((q) => q[0][0] !== -0.1) : shapes);
}
/** A turned maple bowl of cherries, left on the table. */
function bowl(w, look, up) {
  const at = [-280, -60, T + up];
  if (up < 260) w.paint([at[0], at[1], T], () => w.g.shadow(w.p([at[0] + 26, at[1] + 6, T]), 118, 78, 0.34 * (1 - up / 260)));
  w.lathe({ at, profile: [[46, 0], [50, 6], [84, 22], [108, 50], [114, 72], [109, 73], [102, 52], [76, 28], [30, 16], [0.1, 15]], open: true, inside: shade(look.maple, -0.16), n: 32, color: look.maple, gloss: 0.3 }).done();
  range(13, (i) => { const q = i < 8 ? polar(62, i * 0.785, [0, 0]) : i < 12 ? polar(28, i * 1.57 + 0.5, [0, 0]) : [0, 0]; w.sphere({ at: [at[0] + q[0], at[1] + q[1], at[2] + (i < 8 ? 46 : i < 12 ? 62 : 74)], r: 17, color: shade(look.cherry, -0.12 - 0.1 * (i % 3)), gloss: 0.8 }); }); w.done();
}
