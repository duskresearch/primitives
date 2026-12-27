// The Cells page: one line of descent, always red. It starts as a chromosome in a cell that is splitting, unwinds into DNA, is copied,
// passes down a family of cells, is read inside one of them, ends up in a moth, runs down the generations on a tree trunk,
// and is followed back through the rings of a log to the first cells of all.
import { TAU, add, clamp, cubic, dist, hash, lerp, noise2, perp, phase, polar, range, smooth, spread, sub, through, unit, unlerp } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ENZYME, bark, bird, cellBody, chromosome, crowd, descent, dividing, duplex, enzyme, enzymePocket, fall, folding, forkLines, forked, gate, grain, letterKey, living, lumps, moth, near, nucleus, organelles, ribosome, ringlet, skin, spindle, strand, track, tube, wingMark, wingScales, wingShape, within } from "./parts.mjs";

// ---- Where things are, from the top of the page down
const TILT = 0.56, SET = [[-45, 0.8], [-15, 1.2], [20, 0.9], [47, 0.7]]; // the four chromosomes: how far off the middle, how long
const FORK = [0, 830], ROAD = track(through([[146, 73], [176, 132], [158, 212], [94, 296], [28, 400], [0, 520], [0, 640], FORK], 14));
// the thread leaves the chromosome in tight loops, which open until it runs straight
const IN = (() => { const pts = [], run = [0], way = []; let turn = 0; for (let s = 0; s < ROAD.L; ) { const q = ROAD.at(s), k = 1 - phase(s, 30, 250), n = perp(q.dir), p = add(add(q.p, n, 9 * k * Math.sin(turn)), q.dir, 8 * k * (Math.cos(turn) - 1)); if (pts.length) run.push(run.at(-1) + dist(p, pts.at(-1))); pts.push(p); way.push(s); const ds = k > 0 ? 0.6 : 5; turn += (TAU / lerp(10, 40, 1 - k)) * ds; s += ds; }
  const T = track(pts), along = (d) => { let a = 0, b = run.length - 1; while (b - a > 1) { const m = (a + b) >> 1; run[m] <= d ? (a = m) : (b = m); } return way[a]; }; return { ...T, wire: run[way.findIndex((s) => s > 236)], r: (d) => 1.9 + 22.1 * smooth((along(d) - 130) / 400) ** 1.4 }; })();
const LINES = forkLines({ at: FORK, down: 560, spread: 150 }), OOPS = LINES.left.at(20.4 * 8.16).p, taper = (d) => 24 * Math.exp(-1.75 * smooth((d - 430) / 170));
const LOOSE = (() => { const out = [add(OOPS, [33, 37])], arms = [LINES.left, LINES.right].flatMap((T) => range(60, (i) => T.at((T.L * i) / 59).p)).concat( range(20, (i) => [0, FORK[1] - i * 12])); for (let i = 0; out.length < 24 && i < 900; i++) { const p = [lerp(-215, 215, hash(i, 4)), lerp(FORK[1] - 90, FORK[1] + 520, hash(i, 5))]; if (arms.every((q) => dist(p, q) > 52) && out.every((q) => dist(p, q) > 46)) out.push(p); } return out; })();
// the family of cells: x, y, radius, parent, does it carry the change, is it on our line
const KIN = [[-150, 1480, 92, -1, 0, 1], [150, 1480, 92, -1, 0, 0], [-228, 1748, 68, 0, 0, 0], [-72, 1748, 68, 0, 1, 1], [72, 1748, 68, 1, 0, 0], [228, 1748, 68, 1, 0, 0], ...[-262, -187, -112, -37, 37, 112, 187, 262].map((x, i) => [x, 1968, 36, 2 + (i >> 1), i === 2 || i === 3 ? 1 : 0, i === 3 ? 1 : 0])];
// inside the big cell
const HULL = through([[0, 2290], [330, 2330], [500, 2520], [470, 2860], [400, 3050], [440, 3250], [290, 3430], [0, 3480], [-300, 3430], [-520, 3200], [-560, 2850], [-470, 2480], [-280, 2320]], 12, true), WALL = track([...HULL, HULL[0]]);
const CORE = through([[-160, 2440], [0, 2480], [66, 2620], [58, 2850], [40, 3030], [48, 3170], [0, 3280], [-160, 3320], [-330, 3260], [-420, 3040], [-410, 2720], [-310, 2500]], 12, true), SHELL = track([...CORE, CORE[0]]);
const DEEP = [25, 45].map((d) => CORE.map((p, i, all) => add(p, perp(unit(sub(all[(i + 1) % all.length], all.at(i - 1)))), d))); // the nucleus again, smaller, for its shading
const MIST = range(9, (k) => range(60, (i) => [-430 + i * 9, 2450 + k * 108 + 46 * noise2(i * 0.13, k, 5)])).flatMap((l) => l.reduce((out, p) => { if (within(CORE, p)) out.at(-1).push(p); else if (out.at(-1).length) out.push([]); return out; }, [[]]).filter((q) => q.length > 1)); // the rest of the DNA, out of focus
const GENE = track(through([[-37, 1996], [-40, 2150], [-54, 2340], [-70, 2500], [-70, 2850], [-62, 3080], [-20, 3290], [26, 3480], [48, 3620], [50, 3760]], 14)), plump = (d) => { const y = GENE.at(d).p[1]; return 24 * Math.exp(-1.9 * (1 - phase(y, 2250, 2470)) - 1.9 * phase(y, 3230, 3440)); };
const NOTE = track(cubic([-62, 2776], [30, 2786], [20, 2690], [140, 2690], 40).concat([[424, 2690]])), RIB = [215, 2690], BALL = [374, 2548];
const nearest = (T, p) => { let best = 0, e = 1e9; for (let d = 0; d < T.L; d += 3) { const k = dist(T.at(d).p, p); if (k < e) { e = k; best = d; } } return best; };
const DOOR = nearest(WALL, [420, 3105]), HOLES = [DOOR, nearest(WALL, [480, 2760]), WALL.L * 0.53, WALL.L * 0.42].map((d) => [d, 34]), doorway = WALL.at(DOOR), PORE = nearest(SHELL, [66, 2700]);
const WORKER = { at: [205, 3110], size: 160, rot: -0.12 }, POCKET = enzymePocket(WORKER);
const GIANT = [50, 3850], BIG = 470, WINGS = [true, false].flatMap((hind) => [true, false].map((flip) => ({ hind, clip: wingShape({ at: GIANT, size: BIG, hind, flip }), root: add(GIANT, [flip ? -10 : 10, hind ? -8 : -34]) }))); // the moth, large
// the moths on the trunk: each row is a generation. P pale, D black, x taken by a bird. FROM: who each one's parent is, by place in the row above
const M = 150, TOP = 4500, ROWS = [["Dx", "P", "D", "P", "P"], ["P", "P", "D", "P", "P"], ["P", "P", "D", "D", "Px"], ["P", "P", "D", "D", "D"], ["Px", "D", "D", "D", "D"], ["D", "D", "D", "D", "D"]], FROM = [[], [1, 1, 2, 3, 4], [0, 1, 2, 2, 3], [0, 1, 2, 3, 3], [0, 2, 3, 3, 4], [1, 1, 2, 3, 4]], OURS = [2, 2, 3, 3, 2, 2];
const perch = (j, i) => [50 + (i - 2) * 172 + spread(i + j * 5, 1) * 14, TOP + j * 205 + spread(i + j * 5, 2) * 16], soot = (y) => smooth(unlerp(TOP + 285, TOP + 490, y)) * (1 - 0.85 * smooth(unlerp(TOP + 1110, TOP + 1300, y)));

// ---- The log. Its rings are time: the bark is now, the middle is four billion years ago. Ages below are in billions of years
const HUB = [50, 6540], RIM = 600, far = (age) => RIM * (1 - age / 4), spot = (age, deg) => polar(far(age), (deg / 180) * Math.PI, HUB);
const TIPS = { snail: 215, jellyfish: 192.3, mushroom: 169.6, daisy: 146.8, fern: 124.1, seaweed: 101.4, slipper: 78.7, archaeon: 56, bacterium: 33.2, fish: 10.4, bird: -12.3, hand: -35, moth: 270 }; // where each one sits on the rim, in degrees
const KEYS = [[0, 270], [0.74, 270], [0.86, 262], [1.25, 228], [1.55, 186], [1.8, 146], [2.7, 98], [3.9, 60]], bent = (a) => { const i = Math.max(1, KEYS.findIndex((k) => k[0] >= a)), [p, q] = [KEYS[i - 1], KEYS[i]]; return lerp(q[1], p[1], 1 - clamp((a - p[0]) / (q[0] - p[0]))) ; };
const main = (a) => { let s = 0; for (let k = -5; k <= 5; k++) s += bent(clamp(a + k * 0.04 * Math.min(1, a), 0, 3.9)); return s / 11; };
/** A line from (age, angle) back in time to where it joins another, like a stream joining a river: points [age, x, y]. Ages below 0 are outside the bark. */
const limb = (a0, t0, a1, t1, n = 80, p = 3.4) => range(n + 1, (i) => { const u = i / n, a = lerp(a0, a1, u); return [a, ...spot(a, lerp(t0, t1, u ** p))]; }), OUT = -0.27, MEET = main(0.6) - 360, yours = (a) => lerp(-32, MEET, ((a + 0.5) / 1.1) ** 5), green = (a) => lerp(TIPS.daisy, main(1.7), ((a - OUT) / (1.7 - OUT)) ** 3.4);
const HOME = range(240, (i) => { const a = lerp(-0.52, 3.9, i / 239); return [a, ...spot(a, main(a))]; }), YOURS = limb(-0.5, -32, 0.6, MEET, 110, 5);
const JOIN = { bird: [0.32, yours(0.32)], fish: [0.43, yours(0.43)], snail: [0.55, main(0.55)], jellyfish: [0.7, main(0.7)], mushroom: [1.25, main(1.25)], daisy: [1.7, main(1.7)], fern: [0.45, green(0.45)], seaweed: [1, green(1)], slipper: [1.5, green(1.5)], archaeon: [2.6, main(2.6)], bacterium: [3.9, 60] };
const LIMBS = Object.entries(JOIN).map(([k, [a, t]]) => limb(OUT, TIPS[k], a, t));
// near the bark every line has close relatives, which split off it not long ago
const TWIGS = Object.keys(TIPS).flatMap((k, i) => range(9, (j) => { const a = 0.05 + 0.032 * j + 0.02 * hash(j, i), [b, t] = JOIN[k] ?? [0.6, 270], at = k === "hand" ? yours(a) : lerp(TIPS[k], t, ((a - OUT) / (b - OUT)) ** 3.4), tip = k === "hand" ? yours(0) : TIPS[k]; return limb(0, tip + (j % 2 ? 1 : -1) * (1.6 + 23 * a), a, at, 12, 1.7); }));
const ring = (r, k = 1) => range(121, (i) => { const a = (i / 120) * TAU; return polar(r * (1 + 0.012 * k * noise2(Math.cos(a) * 1.7 + 3, Math.sin(a) * 1.7 + 3, 12)), a, HUB); }), GROWTH = range(58, (i) => ring(RIM * ((i + 0.4 + 0.5 * hash(i, 6)) / 58), 1 + 0.4 * hash(i, 7)));
const upTo = (L, age) => { const out = []; for (let i = 0; i < L.length; i++) { const [a, x, y] = L[i]; if (a <= age) out.push([x, y]); else { if (i) { const [b, X, Y] = L[i - 1], u = (age - b) / (a - b); if (u > 0) out.push([lerp(X, x, u), lerp(Y, y, u)]); } break; } } return out; };

const DONE = { neck: -0.25, unwind: 1, copy: 1, gap: 0, kin: 1, fold: 1 };
export default {
  flow: true, live: true, still: 2.2,
  ask: "Every cell alive today came from another cell. Yours go back nearly four billion years.",
  opening: { neck: 0.5, unwind: 0, copy: 0, gap: 420, kin: 0, fold: 0, back: 0 },
  frame: [-232, -206, 464, 372], tall: [-172, -204, 344, 408],
  title: { set: {}, frame: [-232, -206, 464, 372], tall: [-166, -269, 332, 538], tallRoom: [0, 0.055, 1, 0.765] },
  stops: [
    { stop: "Copying", say: "This cell has split in two, and each half got a full set of instructions. They are written on long threads, coiled up tight for the move.", go: 0, set: { neck: -0.25, unwind: 1 }, frame: [-130, -122, 480, 548], tall: [-120, -112, 380, 500], at: "l" },
    { say: "To copy a thread, a cell unzips it. Each old strand picks up new letters, and in each place one letter fits best, so the two copies come out the same.", set: { neck: -0.25, unwind: 1, copy: 0.86, gap: 192 }, frame: [-190, 716, 380, 420], tall: [-172, 690, 344, 450], at: "r" },
    { say: "About once in ten billion letters, a wrong one slips in and stays. This black G sits where an A belongs.", set: { neck: -0.25, unwind: 1, copy: 1, gap: 100 }, frame: [OOPS[0] - 66, OOPS[1] - 46, 132, 92], tall: [OOPS[0] - 44, OOPS[1] - 48, 88, 100], at: "br" },
    { say: "Each copy gets its own cell, and those cells split in turn. The dark ones have the mistake on both strands, so every cell that comes from them will have it too.", set: { ...DONE, fold: 0 }, frame: [-310, 1360, 620, 660], tall: [-306, 1360, 612, 680], at: "r" },
    { stop: "Building", say: "The letters are a recipe. The cell sends out a copy, and a machine reads it three letters at a time. Each three adds one link to a chain, and the chain folds itself into a protein.", go: 1, set: DONE, frame: [-122, 2440, 702, 420], tall: [-130, 2370, 570, 460], at: "r" },
    { say: "Proteins do the work. The green one is a gate in the skin of the cell. The yellow one takes the pale molecules that come in and turns them black.", set: DONE, frame: [-90, 3010, 540, 270], tall: [-66, 2365, 495, 865], at: "bl", on: "jelly" },
    { stop: "Evolving", say: "Each scale on this wing was made by one cell. In this moth a bigger mistake, a stray piece of DNA about 22,000 letters long, has turned them black.", go: 2, set: DONE, frame: [GIANT[0] - 200, GIANT[1] - 140, 400, 290], tall: [GIANT[0] - 36, GIANT[1] - 150, 240, 310], at: "l" },
    { say: "Most peppered moths were pale. In 1848 a black one was a rare find in Manchester, England. On clean bark, birds saw the black ones first, and fewer of them lived to leave young.", set: DONE, frame: [-1050, TOP - 170, 1252, 560], tall: [-590, TOP - 190, 720, 560], at: "bl" },
    { say: "Then smoke from the mills turned the trees black, and birds found the pale ones first. By 1895, about 98 of every 100 peppered moths there were black.", set: DONE, frame: [-400, TOP + 360, 1130, 760], tall: [-400, TOP + 330, 900, 860], at: "l" },
    { say: "Go back along the moth's line and you reach a place where it meets your own, more than 500 million years ago.", set: { ...DONE, back: 0.6 }, frame: [-70, HUB[1] - 800, 790, 500], tall: [-10, HUB[1] - 800, 700, 620], at: "bl", on: "cream", room: [0, 0.08, 1, 0.83] },
    // on a phone the frame is a band below the log, at the height of the words, so the log keeps the same distance above them on short and long screens
    { say: "Further back, every living thing joins in. For most of those billions of years, nearly all life was single cells, splitting in two.", set: { ...DONE, back: 3.9 }, frame: [HUB[0] - 775, HUB[1] - 800, 1550, 1580], tall: [HUB[0] - 745, HUB[1] + 1014, 1490, 214], at: "l", tallRoom: [0, 0.91, 1, 0.99] },
  ],
  draw(g, s, env) {
    const { look } = env, see = (y0, y1) => near(env, -1e5, y0, 1e5, y1);
    if (see(TOP - 520, HUB[1] - 380)) trunk(g, look, env);
    if (see(HUB[1] - 800, HUB[1] + 820)) log(g, look, env, s);
    if (see(3600, 4200)) giant(g, look);
    if (see(1990, 3780)) factory(g, look, env, s);
    if (see(1370, 2010)) family(g, look, env, s);
    if (see(700, 1400)) copying(g, look, env, s);
    const lean = env.tall ? 0.54 * smooth(s.neck / 0.5) : 0; // on a phone the cell stands up to fill the page, and swings back as it splits
    if (see(-300, 330)) splitting(g, look, env, s, lean);
    // the thread that joins the first cell to its DNA lies over both
    if (s.unwind > 0 && see(40, 860)) g.with({ at: polar(where(s.neck, 15) - where(-0.25, 15), TILT + lean), rot: lean }, () => duplex(g, look, { line: IN, r: IN.r, to: IN.L * s.unwind, wire: IN.wire, b: look.stain, flat: (d) => phase(d, IN.L - 200, IN.L - 90) }));
  },
};

// neck: 0.5 is the title, 0 is when the last thread of skin parts, and below 0 the halves drift away from each other
const apart = (neck) => 28 * smooth(-neck / 0.25), where = (neck, y, c = dividing(150, neck).c) => lerp(60 - y * 0.12, c + 4 - y * 0.2 + apart(neck), smooth(1 - neck / 0.5)); // how far from the middle a chromosome has got
function splitting(g, look, env, s, lean) {
  const { t } = env, D = dividing(150, s.neck + 0.012 * Math.sin(t * 0.9) * phase(s.neck, 0.1, 0.4)), away = apart(s.neck), tail = 0.115 * (1 - smooth(-s.neck / 0.12)), done = 1 - phase(s.neck, 0, 0.36), pole = D.c + D.r * 0.44;
  const threads = SET.map(([y, k], i) => ({ y: y * lerp(1, 0.86, done), k, x: where(s.neck, Math.abs(y), D.c) - away + Math.sin(t * 0.8 + i) * 0.8, c: i === 1 ? look.line : look.stain }));
  const inside = () => {
    for (const k of [-1, 1]) organelles(g, look, { at: [k * D.c, 0], r: D.r, n: 7, seed: k + 4, from: k > 0 ? -1.75 : 1.4, arc: 3.5, inner: 0.62 });
    spindle(g, look, { poles: [[-pole, 0], [pole, 0]], to: threads.flatMap((c) => [[[-c.x, c.y], 0], [[c.x, c.y], 1]]), belly: 74 * lerp(0.9, 1, s.neck), alpha: 1 - done, loose: 18 });
    for (const j of [0, 2, 3, 1]) { const c = threads[j]; chromosome(g, look, { at: [0, c.y], size: 64 * c.k, open: c.x, trail: 0.86, color: c.c, thick: 13.5, seed: j }); }
  };
  g.with({ rot: TILT + lean }, () => {
    if (s.neck > 0.012) cellBody(g, look, D.shape, { r: D.r, inside });
    else for (const k of [-1, 1]) g.with({ at: [k * away, 0] }, () => cellBody(g, look, range(90, (i) => polar(D.r * (1 + 0.012 * noise2(Math.cos((i / 90) * TAU) * 2 + 5 * k, Math.sin((i / 90) * TAU) * 2, 3) + tail * Math.exp(-(((i / 90 - (k > 0 ? 0.5 : i > 45 ? 1 : 0)) / 0.035) ** 2))), (i / 90) * TAU, [k * D.c, 0])), { r: D.r, inside }));
  });
}

function copying(g, look, env, s) {
  if (s.copy <= 0) return; const { t } = env, a = phase(s.copy, 0.1, 0.5);
  // loose letters drift in the water around the fork until one fits
  LOOSE.forEach((q, i) => { const b = "ACGT"[i % 4], p = [q[0] + 5 * Math.sin(t * 0.5 + i), q[1] + 5 * Math.cos(t * 0.43 + i * 2)], r = i * 1.7 - (i ? 0 : 2.3) + 0.25 * Math.sin(t * 0.6 + i), h = b === "A" || b === "G" ? 13 : 10.5; letterKey(g, look, b, add(p, polar(-h, r)), add(p, polar(h, r)), 3.1, { text: true, alpha: a }); });
  forked(g, look, { lines: LINES, parent: false, r: taper, gap: s.gap, to: LINES.left.L * s.copy, ladder: 415, wrong: { 20: "G" } });
}

function family(g, look, env, s) {
  const { t } = env, show = (i) => (i < 2 ? phase(s.kin, 0, 0.3) : i < 6 ? phase(s.kin, 0.25, 0.6) : phase(s.kin, 0.55, 0.9));
  KIN.forEach(([x, y, r, up, bad, on], i) => { if (up < 0) return; const [X, Y, R] = KIN[up], k = show(i), c = on ? look.line : look.stain; if (k > 0) duplex(g, look, { line: track(fall([X, Y + R * 0.3], [x, y], 0.62)), r: 4.2, a: c, b: mix(c, look.cream, 0.5), alpha: k, keys: false }); });
  KIN.forEach(([x, y, r, , bad, on], i) => {
    const k = show(i), q = r * (0.7 + 0.3 * k), c = on ? look.line : look.stain; if (k <= 0) return;
    const shape = range(64, (j) => { const a = (j / 64) * TAU; return polar(q * (1 + 0.035 * noise2(Math.cos(a) * 1.3 + i * 3, Math.sin(a) * 1.3 + t * 0.12, 7)), a, [x, y]); });
    g.with({ alpha: clamp(k * 2) }, () => cellBody(g, look, shape, { r: q, seed: i, mark: bad * 0.85, inside() {
      if (r > 40) organelles(g, look, { at: [x, y], r: q, n: 6, seed: i + 20, inner: 0.62 }); nucleus(g, look, { at: [x, y], r: q * 0.46, seed: i, threads: false });
      const [u, v] = [[3, 2], [2, 3], [4, 3], [3, 4]][i % 4]; tube(g, look, range(80, (j) => { const a = (j / 79) * TAU * 0.93 + i, p = [0.28 * Math.sin(u * a + i * 0.9), 0.28 * Math.sin(v * a)], w = i * 2.4; return [x + q * (p[0] * Math.cos(w) - p[1] * Math.sin(w)), y + q * (p[0] * Math.sin(w) + p[1] * Math.cos(w))]; }), q * 0.06, c, { width: 0.8 });
      if (bad) g.circle([x + q * 0.12, y - q * 0.1], q * 0.085, { fill: look.soot, stroke: look.cream, width: 1.2 });
    } }));
  });
}

function factory(g, look, env, s) {
  const { t } = env, lilac = mix(look.stain, look.jelly, 0.62), pink = mix(look.line, look.cream, 0.32), wheat = (i) => [shade(look.wheat, -0.16), look.wheat, mix(look.wheat, look.skin, 0.3), shade(look.wheat, 0.2), look.wheat][Math.floor(hash(i, 9) * 5)];
  g.poly(HULL.map((p) => add(p, [12, 18])), { fill: look.shadow, alpha: 0.22 }).poly(HULL, { fill: g.linear([-400, 2300], [450, 3450], [[0, shade(look.jelly, 0.3)], [0.6, look.jelly], [1, mix(look.jelly, look.skin, 0.12)]]) });
  crowd(g, look, { box: [-580, 2280, 520, 3490], keep: (p) => within(HULL, p) && !within(CORE, p) }); // a cell is packed with proteins, so the empty parts are full of faint ones
  // the nucleus, with pores in its wall. One pore is where the message goes out
  g.poly(CORE, { fill: mix(lilac, look.stain, 0.23) }).poly(DEEP[0], { fill: mix(lilac, look.stain, 0.1) }).poly(DEEP[1], { fill: lilac }).line(MIST, { stroke: look.stain, thick: 7, alpha: 0.13 });
  g.line(SHELL.pts, { stroke: look.edge, thick: 20 }).line(SHELL.pts, { stroke: mix(look.stain, look.cream, 0.42), thick: 17.5 }).line(SHELL.pts, { stroke: mix(look.stain, look.cream, 0.75), thick: 5 });
  for (let i = 0; i < 15; i++) { const q = SHELL.at((PORE + (i * SHELL.L) / 15) % SHELL.L), w = i ? 9 : 25; if (near(env, q.p[0] - 50, q.p[1] - 50, q.p[0] + 50, q.p[1] + 50)) g.with({ at: q.p, rot: Math.atan2(q.dir[1], q.dir[0]) }, () => { g.rect(-w, -11, w * 2, 22, { fill: lilac }); for (const k of [-1, 1]) lumps(g, look, [[k * (w + 5), 7, 7.5], [k * (w + 5), -7, 7.5]], mix(look.stain, look.cream, 0.36)); }); }
  skin(g, look, { line: WALL, holes: HOLES, t }); for (const [d] of HOLES) { const q = WALL.at(d); if (near(env, q.p[0] - 90, q.p[1] - 90, q.p[0] + 90, q.p[1] + 90)) gate(g, look, { at: q.p, rot: Math.atan2(q.dir[1], q.dir[0]), open: 1 }); }
  // our line, thin outside the cell and at full size inside it
  duplex(g, look, { line: GENE, r: plump, b: mix(look.line, look.cream, 0.5), text: false });
  if (near(env, -160, 2380, 520, 2880)) {
    const f = s.fold, end = NOTE.L * phase(f, 0, 0.45), k = phase(f, 0.25, 0.5), note = (from, to) => strand(g, look, { line: NOTE, r: 21, from, to, side: 1, text: false, a: pink });
    note(0, end); g.line(range(Math.floor(end / 21.42), (i) => { const p = (d) => { const q = NOTE.at(d); return add(q.p, perp(q.dir), 33); }; return [p(i * 21.42 + 2.5), p(i * 21.42 + 18.5)]; }), { stroke: look.edge, thick: 2.2, alpha: 0.85, cap: "butt" }); // a bar under every three letters
    lumps(g, look, range(24, (i) => { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 24); return [-66 + Math.cos(a) * d * 40, 2776 + Math.sin(a) * d * 46, 10 + 3 * hash(i, 5)]; }).reverse(), look.teal, { alpha: phase(f, 0, 0.1) });
    if (k > 0) {
      ribosome(g, look, { at: RIB, part: "back", alpha: k }); if (end > 330) note(180, Math.min(end, 350)); ribosome(g, look, { at: RIB, part: "front", alpha: k });
      // the chain leaves the machine and folds up
      const T = track(cubic([RIB[0], RIB[1] - 108], [RIB[0] - 6, RIB[1] - 176], [RIB[0] + 26, BALL[1] - 6], [BALL[0] - 64, BALL[1] + 4], 14)), fold = phase(f, 0.4, 1), loose = range(62, (i) => T.at(T.L * clamp(1 - i * 0.024)).p);
      const beads = (pts, a = 1) => { g.line(pts, { stroke: look.edge, thick: 5 + 2 * g.px, alpha: a }); lumps(g, look, pts.map((p, i) => [...p, 8.6 + 1.4 * hash(i, 8), wheat(i)]), look.wheat, { alpha: a }); };
      beads(range(Math.round(14 * phase(f, 0.35, 0.6)), (i) => { const q = T.at(((i + 0.5) / 14) * T.L); return add(q.p, perp(q.dir), 3 * Math.sin(i * 1.4 + t)); })); if (fold > 0.05) beads(folding(ENZYME, loose, fold, { at: BALL, gap: 14.4 }), clamp(fold * 3));
    }
  }
  if (near(env, 40, 2950, 520, 3340)) {
    // pale molecules come in by the gate, one after another, and leave the yellow protein black
    const T = 5.2, n = [doorway.dir[1], -doorway.dir[0]], out = add(doorway.p, n, 120), into = add(doorway.p, n, -75), one = (u) => { const go = (a, b, k) => add(a, [b[0] - a[0], b[1] - a[1]], smooth(k)); return u < 0.25 ? go(out, into, u / 0.25) : u < 0.5 ? go(into, POCKET, (u - 0.25) / 0.25) : u < 0.7 ? POCKET : go(POCKET, [250, 3232], (u - 0.7) / 0.3); }, us = [0, 1 / 3, 2 / 3].map((k) => (t / T + k) % 1);
    for (let i = 0; i < 9; i++) ringlet(g, look, { at: add(doorway.p, [95 + 100 * hash(i, 21) + 4 * Math.sin(t + i), -130 + 260 * hash(i, 22) + 4 * Math.cos(t * 0.8 + i)]), r: 11, rot: i + t * 0.1 });
    for (let i = 0; i < 22; i++) grain(g, look, { at: [(i < 13 ? 100 : 196) + 232 * ((i % 13) + 0.5 * hash(i, 61)) / 13 + 2 * Math.sin(t * 0.7 + i), (i < 13 ? 3226 : 3259) + 14 * spread(i, 62)], r: 9 + 5 * hash(i, 63), seed: i });
    const held = us.reduce((m, u) => Math.max(m, phase(u, 0.44, 0.52) * (1 - phase(u, 0.68, 0.74))), 0); enzyme(g, look, { ...WORKER, grip: held });
    for (const u of us) ringlet(g, look, { at: one(u), r: 13, rot: u * 6, dark: phase(u, 0.52, 0.68), alpha: Math.min(clamp(u * 14), clamp((1 - u) * 14)) });
  }
}

function giant(g, look) {
  descent(g, look, add(GIANT, [0, 90]), add(perch(0, 2), [0, -28]), { on: true, wide: 6 });
  for (const [d, a] of [[7, 0.2], [15, 0.14], [25, 0.08]]) for (const w of WINGS) g.poly(w.clip.map((p) => add(p, [d * 0.6, d * 0.8])), { fill: look.edge, alpha: a });
  // the pattern of a wing is a mosaic: every scale has one color. In this moth nearly all of them are black
  WINGS.forEach(({ hind, clip, root }, i) => { if (i > 1) g.poly(clip.map((p) => add(p, [3, 7])), { fill: look.edge, alpha: 0.4 }); wingScales(g, look, { clip, root, size: 13, color: (p, k) => { const h = hash(k, 2), m = wingMark(p, { at: GIANT, size: BIG, hind }); return h < 0.035 ? mix(look.soot, look.cream, 0.5) : m > 0.45 || h < 0.25 ? look.soot : mix(look.soot, h < 0.6 ? look.stain : look.bark, 0.34); } }); });
  moth(g, look, { at: GIANT, size: BIG, dark: 1, part: "body" });
}

function trunk(g, look, env) {
  const { t } = env, sees = (y) => near(env, -1e5, y - 260, 1e5, y + 130), wood = (y) => mix(mix(look.bark, look.cream, 0.3), look.soot, soot(y) * 0.8);
  for (const [x, y, d] of [[-400, TOP + 200, -1], [500, TOP + 610, 1]]) if (near(env, x - 420, y - 330, x + 420, y + 80)) tube(g, look, cubic([x - d * 40, y + 60], [x + d * 40, y + 14], [x + d * 130, y + 14], [x + d * 300, y - 10]), 26, wood(y));
  bark(g, look, { x: [-400, 500], y: [TOP - 430, HUB[1] - 380], soot, lichen: 0.66, size: 135 });
  if (near(env, -500, TOP - 520, 600, TOP - 340)) { // the top end is sawn off, like the bottom end, and shows its rings
    const top = [50, TOP - 430], wood = mix(look.wheat, look.cream, 0.66), oval = (k, w = 0) => range(91, (i) => { const a = (i / 90) * TAU, r = k * (1 + w * noise2(Math.cos(a) * 1.7 + 3, Math.sin(a) * 1.7 + 3, 12)); return [top[0] + 459 * r * Math.cos(a), top[1] + 62 * r * Math.sin(a)]; });
    g.poly(oval(1), { fill: look.bark, stroke: look.edge, width: 1.4 }).poly(oval(0.955), { fill: g.linear([top[0] - 440, 0], [top[0] + 440, 0], [[0, shade(wood, 0.35)], [0.6, wood], [1, shade(wood, -0.16)]]), stroke: shade(look.bark, -0.3), width: 1.2 }).line(range(17, (i) => oval(0.93 * ((i + 0.6 * hash(i, 6) + 0.3) / 17), 0.03)), { stroke: shade(look.wheat, -0.2), width: 0.9, alpha: 0.5 });
  }
  // who came from whom. The line of a moth a bird took ends there
  ROWS.forEach((row, j) => row.forEach((_, i) => { if (!j || (OURS[j] === i && OURS[j - 1] === FROM[j][i])) return; const a = perch(j - 1, FROM[j][i]), b = perch(j, i); if (sees(b[1])) descent(g, look, add(a, [0, 32]), add(b, [0, -28]), { wide: 3.4, color: mix(look.stain, look.cream, 0.15 + 0.7 * soot((a[1] + b[1]) / 2)) }); }));
  descent(g, look, add(GIANT, [0, 90]), add(perch(0, 2), [0, -28]), { on: true, wide: 6 }); range(5, (j) => descent(g, look, add(perch(j, OURS[j]), [0, 30]), add(perch(j + 1, OURS[j + 1]), [0, -28]), { on: true, wide: 6 })); descent(g, look, add(perch(5, 2), [0, 30]), [HUB[0], HUB[1] - RIM - 120], { on: true, wide: 6 });
  ROWS.forEach((row, j) => row.forEach((k, i) => {
    const at = perch(j, i), rot = spread(i + j * 7, 9) * 0.16; if (!sees(at[1])) return;
    if (!k[1]) return moth(g, look, { at, size: M, dark: k[0] === "D" ? 1 : 0, rot, lift: 0.05 + 0.05 * Math.sin(t * 1.3 + i * 2 + j) });
    g.with({ at, rot }, () => { for (const hind of [true, false]) for (const flip of [true, false]) g.poly(wingShape({ size: M, hind, flip }), { stroke: soot(at[1]) > 0.5 ? look.cream : look.edge, width: 1.3, dash: [3, 4], alpha: 0.8 }); });
  }));
  const meal = (dark) => (p) => moth(g, look, { at: add(p, [2, 13]), size: 40, dark, rot: 0.5, shadow: 0 });
  if (near(env, -760, TOP - 160, -300, TOP + 310)) bird(g, look, { at: [-545, TOP + 194], size: 375, lean: 0.05 * Math.sin(t * 0.8), hold: meal(1) });
  if (near(env, 420, TOP + 270, 960, TOP + 720)) bird(g, look, { at: [660, TOP + 604], size: 375, flip: true, lean: 0.05 * Math.sin(t * 0.7 + 2), hold: meal(0) });
}

function log(g, look, env, s) {
  const { t, tall } = env, age = s.back, wood = mix(look.wheat, look.cream, 0.66), out = ring(RIM + 34).map((p, i) => polar(4 * spread(i % 120, 3), i, p));
  for (const [d, a] of [[30, 0.08], [20, 0.1], [10, 0.14]]) g.poly(out.map((p) => add(p, [d * 0.7, d])), { fill: look.shadow, alpha: a });
  g.poly(out, { fill: look.bark, stroke: look.edge, width: 1.4 }).line(range(150, (i) => [polar(RIM + 8, (i / 150) * TAU, HUB), polar(RIM + 18 + 14 * hash(i, 4), (i / 150) * TAU + 0.012 * spread(i, 5), HUB)]), { stroke: shade(look.bark, -0.5), width: 1.4, alpha: 0.7 });
  g.poly(ring(RIM + 6), { fill: g.radial(HUB, RIM, [[0, shade(wood, -0.18)], [0.55, wood], [1, shade(wood, 0.35)]]), stroke: shade(look.bark, -0.3), width: 1.4 }).line(GROWTH, { stroke: shade(look.wheat, -0.2), width: 0.9, alpha: 0.42 });
  g.line([1, 2, 3].map((b) => ring(far(b), 0.2)), { stroke: shade(look.bark, -0.1), width: 2, alpha: 0.9 });
  // every line goes back in time at the same pace, and stops where it meets another
  const lines = (list) => list.map((L) => upTo(L, age)).filter((l) => l.length > 1), ours = lines([YOURS, HOME]);
  g.line(lines(TWIGS), { stroke: mix(look.stain, wood, 0.35), thick: 2.4 }).line(lines(LIMBS), { stroke: look.stain, thick: 4.8 });
  for (const [c, w, a] of [[look.edge, 11, 1], [look.line, 8.4, 1], [shade(look.line, 0.45), 2, 0.7]]) g.line(ours, { stroke: c, thick: w, alpha: a });
  if (age > 0.56) { const p = spot(0.6, MEET), k = phase(age, 0.56, 0.6) * (1 - phase(age, 1, 2)); g.circle(p, 19 * k, { fill: look.jelly, stroke: look.edge, width: 1.4 }).circle(p, 8 * k, { fill: look.line, stroke: look.edge, width: 1 }); }
  for (const b of [1, 2, 3]) g.label(b === 1 && !tall ? "1 billion years ago" : `${b} billion`, spot(b, 278 + b * 4), { size: 14, halo: wood, alpha: phase(age, 1.2, 2.4) });
  // the first cell of all, splitting in two
  const D = dividing(30, 0.45 + 0.05 * Math.sin(t), 0.02); g.with({ at: HUB, rot: TILT }, () => cellBody(g, look, D.shape, { r: D.r, shadow: false, grain: 0, rim: 0.09, inside() { for (const k of [-1, 1]) g.circle([k * D.c, 0], 8, { stroke: look.edge, thick: 5.4 }).circle([k * D.c, 0], 8, { stroke: look.line, thick: 3.6 }); } }));
  for (const [name, deg] of Object.entries(TIPS)) { const at = polar(RIM + (tall ? 84 : 104), (deg / 180) * Math.PI, HUB); living(g, look, name, { at: add(at, [0, 3 * Math.sin(t * 0.9 + deg)]), size: tall ? 138 : 150, dark: name === "moth" ? 1 : 0, flip: Math.cos((deg / 180) * Math.PI) > 0.2 && name !== "hand" }); }
}
