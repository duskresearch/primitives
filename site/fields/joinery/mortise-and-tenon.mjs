// One corner of a chair: the back leg (maple) and the seat rail (cherry). 1 unit is half a millimeter here.
// x runs along the rail, away from the leg. The leg's face is x = 0. The floor of the slot is z = 0.
import { add3, space, turned } from "../../engine/solid.mjs";
import { clamp, deg, lerp, part, phase, range, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { box, carve, cast, chalk, chalkArrow, mallet, prism, timbers, tree, turning, warm } from "./parts.mjs";

const D = 90, H = 70, LOW = -20, TOP = 90, LONG = 780, CUT = 150, MID = 35, FOOT = -760, CREST = 900, UP = [["y", -90]];
const cherry = { wood: "cherry", rings: tree({ at: [20, -70], gap: 7, seed: 2 }) }, maple = { wood: "maple", rings: tree({ at: [24, -120], gap: 9, seed: 3 }) };

// ---- The wood. Leg boxes are given in the room's own x, y, z, then laid along the grain
const legBox = (x0, x1, y0, y1, z0, z1) => box(z0, z1, y0, y1, -x1, -x0), full = (l) => l.filter(([a, b, c, d, e, f]) => b - a > 0.01 && d - c > 0.01 && f - e > 0.01);
const legOf = (loose, y0 = -30, y1 = 30, z0 = FOOT, z1 = CREST) => { const r = H + loose; return full([[-D, 0, y0, y1, z0, Math.min(0, z1)], [-D, 0, y0, y1, Math.max(r, z0), z1], [-D, 0, y0, Math.min(-10, y1), Math.max(0, z0), Math.min(r, z1)], [-D, 0, Math.max(10, y0), y1, Math.max(0, z0), Math.min(r, z1)]]).map((b) => legBox(...b)); };
const railOf = (x1 = LONG, y0 = -30, y1 = 30, z0 = LOW, z1 = TOP) => full([[0, x1, y0, y1, z0, z1], [-D, 0, Math.max(-10, y0), Math.min(10, y1), Math.max(0, z0), Math.min(H, z1)]]).map((b) => box(...b));
const memo = {}, made = (key, loose, make) => (memo[key + Math.round(loose * 2)] ??= make(Math.round(loose * 2) / 2)); // the slot opens in half steps, each cut once
const RAIL = railOf(), REST = [box(CUT, LONG, -30, 30, LOW, TOP)], BACK = [...railOf(CUT, 0), ...REST], FRONT = railOf(CUT, -30, 0);
// the peg hole: in the tongue it sits nearer the shoulder than in the leg, by 1 mm (OFF) plus the 1 mm (gap) that the joint still stands open
const PX = -45, OFF = 2, bore = (a, b, r = 8) => prism(range(16, (i) => [a + r * Math.cos((i / 16) * TAU), b + r * Math.sin((i / 16) * TAU)]), "y", -40, 40), inLeg = bore(MID, -PX), inRail = bore(PX + OFF, MID);
const LEGS = { bb: carve(legOf(0, 0, 30, FOOT, MID), inLeg), fb: carve(legOf(0, -30, 0, FOOT, MID), inLeg), ft: carve(legOf(0, -30, 0, MID, CREST), inLeg), f: legOf(0, -30, 0) };
const RAILS = { low: carve(railOf(LONG, -30, 30, LOW, MID), inRail), top: railOf(LONG, 0, 30, MID, TOP), ft: railOf(LONG, -30, 0, MID, TOP) };
const LEGLOW = carve(legOf(0, -30, 30, FOOT, MID), inLeg), TIP = 96, PEG = [turning([[0, 7], [3, 7.8], [66, 7.8], [TIP, 4.6]], 16)];

// ---- The rest of the chair, and which way each piece leaves
const across = (x0, x1, y0, y1, z0, z1) => ({ blocks: [box(y0, y1, -x1, -x0, z0, z1)], turn: [["z", 90]] }), far = 760, away = [0, 3400, 0], out = [3400, 0, 0], tint = (i) => tree({ at: [30 - 22 * i, -60 - 9 * i], gap: 7, seed: 10 + i });
const CHAIR = [
  { ...maple, blocks: legOf(0), turn: UP, at: [0, far, 0], go: away }, { ...cherry, blocks: RAIL, at: [0, far, 0], go: away },
  { ...maple, blocks: [legBox(LONG, LONG + 80, -30, 30, FOOT, TOP)], turn: UP, go: out }, { ...maple, blocks: [legBox(LONG, LONG + 80, -30, 30, FOOT, TOP)], turn: UP, at: [0, far, 0], go: add3(away, out, 0.5) },
  { wood: "maple", rings: tint(1), blocks: [box(0, LONG, -16, 16, -470, -410)], go: out }, { wood: "maple", rings: tint(2), blocks: [box(0, LONG, -16, 16, -470, -410)], at: [0, far, 0], go: away },
  { wood: "maple", rings: tint(3), ...across(LONG + 10, LONG + 66, 30, far - 30, LOW, TOP), go: add3(away, out, 0.5) }, { wood: "maple", rings: tint(4), ...across(-72, -16, 30, far - 30, LOW, TOP), go: away },
  ...[[330, 420], [520, 610], [710, 830]].map(([a, b], i) => ({ wood: "walnut", rings: tint(5 + i), ...across(-60, -32, 30, far - 30, a, b), go: away })),
  { wood: "walnut", blocks: [box(0.5, LONG + 100, -46, far + 46, TOP, TOP + 24)], go: [0, 0, 3000] },
].map((p) => ({ at: [0, 0, 0], turn: [], ...p }));

// ---- The mechanics
/** How far the rail droops before its tongue jams: its underside rests on the lip of the slot, and its tip comes up against the roof, or its lower shoulder against the leg. */
const droop = (s) => { const A = Math.hypot(s.deep, H), up = Math.atan2(s.deep, H) - Math.acos(clamp((H + s.loose) / A, 0, 1)); return s.lean * clamp(Math.min(up, Math.atan2(D - s.deep, -LOW)), 0, 0.3); };
/** The rail's place, and how many times harder than the weight the tip is squeezed: long arm over short arm. */
const pose = (s) => { const a = droop(s), turn = [["y", deg(a)]], at = [(D - s.deep) * Math.cos(a), 0, -(D - s.deep) * Math.sin(a)], put = (p) => add3(at, turned(p, turn)); return { a, turn, at, put, tip: put([-D, 0, H]), heel: put([-D, 0, 0]), times: put([s.hang, 0, LOW])[0] / Math.max(6, -put([-D, 0, H])[0]) }; };

/** The two pushes in words: the heel carries the weight as well, so it is always one weight more. */
const times = (v) => (v < 2.5 ? `${Math.round(v * 10) / 10}` : `${Math.round(v)}`), pushes = (s) => { const t = pose(s).times; return [times(t), t < 2.5 ? `${Math.round(t * 10) / 10 + 1}`.slice(0, 3) : times(t + 1)]; };
const said = (s) => `The tip pushes ${pushes(s)[0]} times as hard as the weight pulls, the heel ${pushes(s)[1]} times`;

const see = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
const cube = (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [[x, y, z0], [x, y, z1]]));
const fit = (yaw, pitch, pts, [l, t, r, b] = [0, 0, 0, 0]) => { const w = see({ yaw, pitch }), q = pts.map(w.p), lo = (i) => Math.min(...q.map((p) => p[i])), hi = (i) => Math.max(...q.map((p) => p[i])); return [lo(0) - l, lo(1) - t, hi(0) - lo(0) + l + r, hi(1) - lo(1) + t + b]; };
const LEAN = 17, tipped = (p, a) => add3([-D, 0, FOOT], turned(add3(p, [D, 0, -FOOT]), [["y", -a]])), ALL = [...cube(-D, 0, -30, far + 30, FOOT, CREST), ...cube(LONG, LONG + 90, -40, far + 40, FOOT, TOP)];
const cutaway = { yaw: -12, pitch: 13, cut: 1 }, inside = { frame: fit(-12, 13, cube(-D, 268, 0, 0, -196, 160)), tall: fit(-12, 13, cube(-D, 290, 0, 0, -215, 165)) }, close = { frame: fit(-12, 13, cube(-D - 8, 122, 0, 0, -92, 152)), tall: fit(-12, 13, cube(-D - 4, 96, 0, 0, -105, 160)) };

export default {
  ask: "Why doesn't a chair come apart when you lean back in it?",
  opening: { yaw: -36, pitch: 24, deep: D, loose: 0, lean: 0, load: 0, force: 0, cut: 0, low: 1, slice: 0, peg: 0, gap: 0, hang: 215, rest: 0, tip: 0 },
  frame: [0, 0, 1, 1], tall: [0, 0, 1, 1],
  title: { set: { yaw: -42, pitch: 27, deep: -26 }, frame: fit(-42, 27, cube(-D, 210, -30, 30, -60, 130)), room: [0.54, 0.02, 1.06, 0.98], tall: fit(-42, 27, cube(-D, 200, -30, 30, -110, 150)), at: "bl" },
  beats: [
    { say: "Tip a chair back, and it pries at one corner, where the red seat rail meets the back leg. There are no screws in it.", at: "r", set: { yaw: -28, pitch: 15, rest: 1, tip: LEAN }, frame: fit(-28, 15, ALL.map((p) => tipped(p, LEAN))), tall: fit(-28, 15, ALL.map((p) => tipped(p, LEAN))) },
    { say: "Pull that corner apart. The rail ends in a tongue, called the tenon. The leg has a slot to match, called the mortise.", at: "br", set: { yaw: 44, pitch: 25, deep: -92 }, frame: fit(44, 25, cube(-D, 250, -30, 30, -20, 100)), tall: fit(44, 25, cube(-D, 230, -30, 30, -110, 160)) },
    { say: "Slide the tongue in until its shoulders, the ledges around it, meet the leg. Cut the front away, and you can see it fill the slot.", at: "l", set: { ...cutaway, low: 0 }, ...inside },
    { say: "Now give it a short tongue in a loose slot, and hang a weight. The rail droops until the tongue jams.", at: "l", set: { ...cutaway, low: 0, deep: 40, loose: 5, lean: 1, load: 1 }, ...inside },
    { say: "The tip of the tongue pushes up on the leg, nine times as hard as the weight pulls. Its heel, at the mouth of the slot, carries the weight too. It pushes down ten times as hard.", at: "l", set: { ...cutaway, low: 0, deep: 40, loose: 5, lean: 1, load: 1, force: 1 }, ...close },
    { say: "Give it a deep tongue. With a longer grip, it pushes only a third as hard.", size: "l", at: "l", set: { ...cutaway, low: 0, deep: 84, loose: 5, lean: 1, load: 1, force: 1 }, ...close },
    { say: "Look down through the middle. Leg, tongue, leg: three layers, each a third of the thickness, so none of them is the weak one.", at: "br", set: { yaw: 8, pitch: 66, cut: 1, slice: 1 }, frame: fit(8, 66, cube(-D, 78, -30, 30, MID, MID), [20, 16, 0, 26]), tall: fit(8, 66, cube(-D, 34, -30, 30, MID, MID), [6, 40, 0, 50]) },
    { say: "A hole runs through all three layers for a peg. In the tongue it sits two millimeters off, shown in blue.", at: "l", set: { yaw: 90, pitch: 66, cut: 1, slice: 1, peg: 0.5, gap: 2 }, frame: fit(90, 66, cube(-D, 12, -150, 34, MID, MID), [0, 8, 0, 14]), tall: fit(90, 66, cube(-D, 60, -104, 34, MID, MID), [0, 0, 0, 24]) },
    { say: "The peg can get through only by dragging the joint tight.", at: "l", set: { yaw: 70, pitch: 56, cut: 1, slice: 1, peg: 0.66, gap: 2 }, frame: fit(70, 56, cube(-78, 16, -72, 48, MID, MID)), tall: fit(70, 56, cube(-88, 40, -58, 46, MID, MID), [0, 30, 0, 40]) },
    { say: "Lean back again. The tongue is too deep to tip, and the peg won't let it slide. Unless somebody knocks the peg out, the only way out is to break the wood.", at: "l", set: { yaw: 34, pitch: 17, rest: 1, peg: 1, gap: 2, tip: 9 }, frame: fit(34, 17, ALL.map((p) => tipped(p, 9))), tall: fit(34, 17, ALL.map((p) => tipped(p, 9))) },
  ],
  play: { say: "Slide the rail and the weight. Find where the tip pushes only as hard as the weight pulls.", at: "l", set: { ...cutaway, rest: 0, tip: 0, peg: 0, gap: 0, slice: 0, low: 0, deep: 58, hang: 190, loose: 5, lean: 1, load: 1, force: 1 }, ...inside },
  handles: [
    { key: "deep", min: 38, max: 88, label: "How deep the tongue sits in the slot", from: 11, value: said, at: (s) => see(s).p(pose(s).put([26, 0, 36])) },
    { key: "hang", min: 42, max: 215, label: "How far from the leg the weight hangs", from: 11, value: said, at: (s) => see(s).p(add3(pose(s).put([s.hang, 0, LOW]), [0, -35, -103])) },
  ],
  thumb: 0, strip: [1, 2, 6, 8],

  draw(g, s, env) {
    if (s.gap > 0) s = { ...s, deep: s.deep - s.gap * (1 - part(s.peg, 0.58, 0.64)) }; // the peg closes the last of the gap at the shoulder
    const w = see(s, g), { look } = env, r = pose(s), whole = s.cut < 0.001 && s.slice < 0.001, rail = { ...cherry, turn: r.turn, at: r.at }, leg = { ...maple, turn: UP, at: [0, 0, 0] };
    warm(LATER, 24);
    const side = (e) => [-1500 * phase(e, 0.08, 1) ** 1.5, -60 * phase(e, 0, 1), 0], lift = (e) => [0, 900 * phase(e, 0.25, 0.8), 900 * phase(e, 0, 0.7)], list = [];
    if (whole) list.push({ ...leg, blocks: made("leg", s.loose, legOf) }, { ...rail, blocks: RAIL });
    else if (s.slice < 0.001) {
      const o = side(s.cut); list.push({ ...leg, blocks: made("back", s.loose, (c) => legOf(c, 0, 30)) }, { ...rail, blocks: BACK });
      if (s.cut < 0.999) list.push({ ...leg, blocks: LEGS.f, at: o }, { ...rail, blocks: FRONT, at: add3(r.at, o) });
    } else {
      const u = lift(s.slice), o = add3(side(s.cut), u), f = side(s.cut * (1 - s.low)), joined = f[0] === 0;
      if (joined) list.push({ ...leg, blocks: LEGLOW }); else list.push({ ...leg, blocks: LEGS.bb }, { ...leg, blocks: LEGS.fb, at: f });
      list.push({ ...rail, blocks: joined ? RAILS.low : LOWBACK }); if (!joined) list.push({ ...rail, blocks: LOWFRONT, at: add3(r.at, f) });
      if (s.slice < 0.999) list.push({ ...leg, blocks: made("bt", s.loose, (c) => legOf(c, 0, 30, MID, CREST)), at: u }, { ...rail, blocks: RAILS.top, at: add3(r.at, u) });
      if (s.slice < 0.999 && s.cut < 0.999) list.push({ ...leg, blocks: LEGS.ft, at: o }, { ...rail, blocks: RAILS.ft, at: add3(r.at, o) });
    }
    // the peg, driven in from the near side. Once the wood is whole again, only its end shows
    const head = lerp(-420, -36, s.peg < 0.5 ? 1 - (1 - s.peg * 2) ** 2 * 1 - 0.22 * 1 * clamp(s.peg * 2) : lerp(0.78, 1, part(s.peg, 0.56, 0.66)));
    if (s.peg > 0.001 && s.cut < 0.999 + s.slice) {
      if (whole) list.push({ wood: "walnut", blocks: STUB, turn: [["z", 90]], at: [PX, Math.min(-36, head), MID] });
      else if (s.slice > 0.001) list.push({ wood: "walnut", blocks: PEG, turn: [["z", 90]], at: [PX, head, MID] }, ...mallet({ at: [PX, head - 260 * (1 - phase(s.peg, 0.5, 0.57)) - 1700 * part(s.peg, 0.66, 0.84) ** 1.6, MID], turn: [["x", -90], ["z", -90]], head: [118, 58, 84] }));
      else list.push({ wood: "walnut", blocks: PEG, turn: [["z", 90]], at: add3([PX, Math.min(-36, head), MID], side(s.cut)) }); // it leaves with the front of the leg
    }
    CHAIR.forEach((p, i) => { const e = 1 - part(s.rest, 0.3 + 0.03 * i, 0.62 + 0.03 * i); if (e < 0.999) list.push({ ...p, at: add3(p.at, p.go, e * e) }); });
    const lean = s.tip * phase(s.rest, 0.55, 1), put = lean > 0.01 ? list.map((p) => ({ ...p, turn: [...p.turn, ["y", -lean]], at: tipped(p.at, lean) })) : list;
    if (s.rest > 0.2) cast(w, look, put, FOOT, { soft: 50, strength: 0.34 * phase(s.rest, 0.4, 0.95) });
    if (s.load > 0.001) rope(w, look, s, r, false);
    timbers(w, look, put);
    if (s.load > 0.001) rope(w, look, s, r, true);
    // blue: the room left in the slot, and the pushes, drawn to one scale
    if (s.cut > 0.99 && s.slice < 0.001 && r.a > 0.002) {
      const y = -0.08, [tx, , tz] = r.tip, [hx, , hz] = r.heel, roof = H + s.loose, q = r.put([-D + s.deep - H * Math.tan(r.a), 0, H]);
      chalk(w, look, [[[tx, y, tz], [tx, y, roof], [0, y, roof], [0, y, q[2]]], [[hx, y, hz], [hx, y, 0], [0, y, 0]]], { alpha: clamp(r.a * 40) });
      const k = 6 * s.force, up = r.times * k, down = (r.times + 1) * k, x = tx + 3;
      if (s.force > 0.05) { chalkArrow(w, look, [x, y, roof + 2], [x, y, roof + 2 + up], { thick: 6 }); chalkArrow(w, look, [-5, y, -2], [-5, y, -2 - down], { thick: 6 });
        const a = clamp(s.force * 3 - 2), o = { size: 20, color: look.edge, alpha: a, bold: true }; w.label(`${pushes(s)[0]}×`, [x, y, roof + 2 + up], { ...o, shift: [0, -14] }); w.label(`${pushes(s)[1]}×`, [-5, y, -2 - down], { ...o, shift: [0, 18] }); }
    }
    // the crescent by which the two halves of the peg hole miss each other
    const miss = phase(s.slice, 0.9, 1) * (1 - part(s.peg, 0.57, 0.61)) * phase(s.peg, 0.1, 0.4); if (miss > 0 && !whole) { const z = MID + 0.1, X = PX + OFF + D - s.deep; chalk(w, look, [[[PX + 8, -10, z], [X + 8, -10, z], [X + 8, 10, z], [PX + 8, 10, z]]], { alpha: miss }); }
    w.done();
  },
  notes: {
    answer: "The seat rail ends in a tongue, the tenon, that fills a slot in the back leg, the mortise. When you lean back, the rail tries to tip, but the tongue jams against the wood above and below it. A peg or glue keeps it from sliding out, so the wood itself carries the strain.",
    meet: [
      ["Stonehenge", "The lintels sit on knobs of stone carved on top of the uprights. They are mortise and tenon joints, borrowed from carpentry."],
      ["A well near Leipzig", "Its oak frame was locked with wedged tenons by farmers who felled the trees about 7,100 years ago, with stone tools."],
      ["Old barns", "The posts and beams are held with wooden pegs. A barn can be knocked apart, moved and pegged together again."],
      ["Paneled doors", "The rails that cross a wooden door end in tenons hidden in its upright sides."],
    ],
    number: ["1/3", "The usual thickness of a tenon, as a share of the rail it is cut from. The two walls of the slot get a third each."],
    wrong: ["Glue is what holds a chair together.", "Glue helps, but it mostly keeps the tongue from working loose. The tongue pressing on the walls of its slot is what stops the rail from tipping."],
    about: { name: "Mortise and tenon", wiki: "https://en.wikipedia.org/wiki/Mortise_and_tenon" }, see: ["mechanics/leverage", "joinery/dowel", "architecture/truss"],
  },
};

const STUB = [turning([[0, 7], [3, 7.8], [6, 7.8]], 16)], LOWBACK = carve(RAILS.low, box(-D - 1, CUT, -31, 0, LOW - 1, MID + 1)), LOWFRONT = carve(railOf(CUT, -30, 0, LOW, MID), inRail);
const LATER = [{ ...maple, blocks: made("leg", 0, legOf) }, { ...cherry, blocks: RAIL }, ...CHAIR, { ...cherry, blocks: BACK }, { ...maple, blocks: made("back", 0, (c) => legOf(c, 0, 30)) }, { ...maple, blocks: LEGLOW }, { ...cherry, blocks: RAILS.low }];

/** A cast iron weight on a loop of rope over the rail. The far strand goes behind the wood. */
function rope(w, look, s, r, near) {
  const x = s.hang + 700 * (1 - s.load), y = 32, front = -lerp(2, 32, phase(x, 138, 152)), top = r.put([x, near ? front : y, TOP + 1.5]), under = r.put([x, near ? front : y, LOW - 1]), ring = add3(r.put([x, 0, LOW]), [0, 0, -52]), hemp = mix(look.sapwood, look.walnut, 0.3), o = { twist: 7, outline: look.edge };
  if (!near) return w.paint(ring, () => w.g.cord([under, ring].map(w.p), 5, hemp, o), { layer: -0.5 });
  w.done(); const iron = shade(look.steel, -0.55);
  w.lathe({ profile: [[33, 0], [35, 3], [35, 50], [31, 56], [10, 60], [7, 68]], at: add3(ring, [0, 0, -78]), color: iron, gloss: 0.35 }).tube({ points: range(20, (i) => add3(ring, [9 * Math.cos((i / 20) * TAU), 0, -4 + 9 * Math.sin((i / 20) * TAU)])), r: 2.6, closed: true, color: iron });
  return w.paint(ring, () => w.g.cord([r.put([x, y, TOP + 1.5]), top, under, ring].map(w.p), 5, hemp, o), { layer: 2 });
}
