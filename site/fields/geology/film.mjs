// The Geology page: one grain of quartz, followed around the rock cycle through a single block cut out of the Earth's crust.
// The block: x runs along the cut face from old land (0) to the ocean (1360), y back into the page, z up, 0 at the sea. at3([x, y, z]) gives the page.
import { P, add, along, clamp, hash, lerp, noise2, phase, range, smooth, spread, sub, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { LEAN, at3, buckled, conePath, crystals, curved, drawCrystals, drawSand, flank, frontOf, glacier, grain, groundTint, land, melt, mixLand, pine, push, river, rockColor, sand, sea, smoke, strata, teardrop, trail, under, vein, volcano } from "./parts.mjs";
import { poses, room } from "../../engine/stage.mjs";
import colors from "./look.mjs";

const under9 = (look) => mix(mix(look.slate, look.rust, 0.42), look.basalt, 0.12), BEDROCK = under9(colors); // the old rock below everything, also the paper under the words at the sandstone
const W = 1360, DEEP = 400, BASE = 620, bump = (x, a, b) => { const u = clamp((x - a) / (b - a)); return 0.5 - 0.5 * Math.cos(u * Math.PI * 2); };

// ---- The country on top, in three ages: a volcano, the mountains left after it wears down, and the folded coast
const CONE = { w: 640, h: 452, mouth: 29 }, VENT = 450, cone = conePath(CONE), coast = (y) => 985 + 24 * Math.sin(y / 66 + 0.4) + 11 * Math.sin(y / 27), COAST2 = (y) => 1160 - 9 * Math.sin(y / 74);
const plain = (x, y) => { const s = smooth((coast(y) - x) / 330); return x > coast(y) ? -3 : 3 + 43 * s + 6 * s * noise2(x / 70, y / 60, 4); };
const peak = (x, y, [cx, cy, h, r]) => { const u = clamp(1 - Math.hypot(x - cx, y - cy) / r); return h * u ** 1.15; };
const HILLS = [[262, 375, 100, 170], [650, 372, 84, 150]], PEAKS = [[520, -4, 384, 245], [318, 120, 300, 205], [140, 70, 215, 190], [338, 300, 290, 200], [528, 352, 150, 150], [100, 310, 225, 200], [210, 380, 250, 180]];
const crag = (x, y, h) => 1 + 0.13 * noise2(x / 34, y / 30, 9) * smooth(h / 90);
const ICE = through([[556, 150], [590, 168], [640, 150], [672, 105], [712, 78], [762, 92]], 12), BEDS = [215, 178, 132, 98, 72, 50], iceBed = (u) => { const k = clamp(u) * 5, i = Math.min(4, Math.floor(k)); return lerp(BEDS[i], BEDS[i + 1], k - i); }, near = (x, y) => { let k = 0, m = 1e9; for (let i = 0; i < ICE.length; i++) { const d = Math.hypot(ICE[i][0] - x, ICE[i][1] - y); if (d < m) { m = d; k = i; } } return [m, k / (ICE.length - 1)]; };
const oldLand = (x, y) => { const r = Math.hypot(x - VENT, y * 1.04), a = Math.atan2(y, x - VENT), g = 1 + 0.055 * Math.cos(a * 11 + 2 * noise2(r / 60, a * 2, 2)) * smooth(r / 70), z = cone(r * g); return Math.max(plain(x, y), z + 24 * smooth(z / 60), ...HILLS.map((q) => { const h = peak(x, y, q); return h * crag(x, y, h); })); };
const peaks = (x, y) => { let z = plain(x, y); for (const q of PEAKS) { const h = peak(x, y, q); z = Math.max(z, h * crag(x, y, h) + 26 * smooth(h / 80)); } const [m, u] = near(x, y); return m > 88 ? z : lerp(iceBed(u) - 3 + 6 * bump(m, 14, 58), z, smooth((m - 30) / 58)); };
const FOLD = { a: 975, b: 1195, mid: 1092, squeeze: 0.3, waves: 2 }, WAVE = (Math.PI * 4) / (220 * 0.7), band = (x) => smooth((x - 925) / 62) * smooth((1180 - x) / 84), crest = (X) => band(X) * (44 + 6 * (1 - Math.cos((X - FOLD.a) * WAVE))), folds = (x, y) => crest(x + 9 * Math.sin(y / 74));
const drape = (x) => smooth((x - 862) / 128) * smooth((1180 - x) / 84);
const newCoast = (x, y) => Math.max(oldLand(x, y), x > COAST2(y) ? -3 : folds(x, y));
const cols = [...range(9, (i) => i * 20), ...range(37, (i) => 180 + i * 15.7), ...range(12, (i) => 761 + i * 14.5), ...range(18, (i) => 935 + i * 14), ...range(5, (i) => 1187 + i * 43.25)], rows = range(19, (j) => DEEP * (0.62 * (j / 18) + 0.38 * (j / 18) ** 2));
const mesh = (height) => ({ nx: cols.length - 1, ny: rows.length - 1, pts: rows.map((y0, j) => cols.map((x0, i) => { const k = j * 211 + i, x = x0 + (i && i < cols.length - 1 ? 0.3 * spread(k, 3) * (cols[i + 1] - x0) : 0), y = y0 + (j && j < rows.length - 1 ? 0.3 * spread(k, 4) * (rows[j + 1] - y0) : 0); return [x, y, height(x, y)]; })) });
const OLD = mesh(oldLand), WORN = mesh(peaks), NEW = mesh(newCoast);
const ages = (d) => { if (d < 5) { const u = phase(d, 2.1, 2.86); return [[OLD, 1 - phase(u, 0, 0.62)], [WORN, phase(u, 0.24, 1)]]; } const f = phase(d, 8.25, 9), n = phase(d, 9.15, 9.85); return [[WORN, 1 - n], [NEW, n], [FOLDS, f * (1 - n)]]; };
const FOLDS = { nx: WORN.nx, ny: WORN.ny, pts: WORN.pts.map((r) => r.map(([x, y, z]) => [x, y, Math.max(z, folds(x, y) * (x < COAST2(y))) - z])) };
let kept = null; const country = (d) => { const A = ages(d).filter(([, w]) => w > 0.0005), key = A.map(([R, w]) => [OLD, WORN, NEW, FOLDS].indexOf(R) + ":" + w.toFixed(4)).join(); if (kept?.key !== key) kept = { key, R: mixLand(A) }; return kept.R; };
const heightOn = (R, x) => { const r = R.pts[0]; for (let i = 1; i < r.length; i++) if (x <= r[i][0]) return lerp(r[i - 1][2], r[i][2], (x - r[i - 1][0]) / (r[i][0] - r[i - 1][0])); return -3; };

// ---- Under the ground. Page y grows down, so depths are plain positive numbers here
const SLAB = through([[520, 880], [592, 740], [676, 612], [768, 506], [880, 402], [1000, 306], [1120, 232], [1235, 176], [1300, 142], [1400, 128], [1580, 121]], 10), onSlab = curved(SLAB), LONG = onSlab.long;
const slabAt = (x) => { for (let i = 1; i < SLAB.length; i++) if (x <= SLAB[i][0]) return lerp(SLAB[i - 1][1], SLAB[i][1], (x - SLAB[i - 1][0]) / (SLAB[i][0] - SLAB[i - 1][0])); return 121; };
const PLATE = [{ kind: "shale", h: 13, mark: 8 }, { kind: "basalt", h: 32, mark: 15 }, { color: "deep", h: 62 }], MOHO = 402;
const floor0 = (x) => (x < 1236 ? lerp(-3, 40, smooth((x - 975) / 100)) + lerp(0, slabAt(1236) - 40, smooth((x - 1186) / 50)) : slabAt(x)); // the bed of the sea before any sand arrives
const lens = (x) => bump(x, FOLD.a - 6, FOLD.b - 8) ** 0.8, LAID = [["redbed", 8, 7.6], ["sandstone", 11, 7.38], ["coal", 4.5, 7.2], ["shale", 10, 7.04], ["limestone", 16, 6.86], ["shale", 7, 6.68], ["redbed", 12, 6.5], ["conglomerate", 11, 6.32]]; // newest first: what, how thick, when it was finished
const laid = (d) => LAID.map(([kind, h, t]) => ({ kind, h: h * phase(d, t - 0.26, t) })), sunk = (d) => laid(d).reduce((s, l) => s + l.h, 0);
const shoreAt = (d) => lerp(985, 1110, phase(d, 5.45, 6.35)) + 12 * phase(d, 6.35, 7.6), topAt = (d) => { const s = shoreAt(d); return (x) => { if (x < FOLD.a + 40) return lerp(floor0(x), -3, smooth((x - FOLD.a) / 26)); const u = x - s; return u > 62 ? floor0(x) : Math.min(floor0(x), -3 + 1.05 * (u < -8 ? 0 : u > 8 ? u : (u + 8) ** 2 / 32)); }; };
const pile = (d) => { const top = topAt(Math.min(d, 7.6)), first = topAt(Math.min(d, 6.3)); return { top: (x) => Math.min(top(x), floor0(x)), layers: [...laid(d).map((l) => ({ ...l, h: (x) => l.h * lens(x) })), { kind: "sandstone", h: (x) => Math.max(0, floor0(x) - first(x)) }] }; };
const bent = (d) => { const k = phase(d, 8.2, 9); if (k <= 0) return (x, y) => [x, y]; const f = buckled({ x0: FOLD.a, x1: FOLD.b, y: 60, squeeze: FOLD.squeeze * k, waves: FOLD.waves, turn: -Math.PI / 2, limb: 0.5 }); return (x, y) => { const p = f(x, y); return [p[0], p[1] - 46 * k * band(p[0])]; }; };
const COVER = [["sandstone", 30], ["shale", 20], ["limestone", 28], ["redbed", 30], ["conglomerate", 22], ["sandstone", 26]], coverTop = (x) => lerp(-72, 34, smooth((x - 720) / 330)), taper = (x) => 1 - smooth((x - 850) / 250);

// ---- The melted rock, which cools into granite and is then lifted until it is the mountain
const HOME = [562, 322], LIFT = (() => { const top = heightOn(WORN, HOME[0]); return HOME[1] + top - 9; })(), raised = (d) => (d < 5 ? LIFT * phase(d, 2.12, 2.86) : LIFT * (1 - phase(d, 9.2, 9.7)));
const ROOM = range(40, (i) => { const a = (i / 40) * Math.PI * 2, k = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5 + 2) + 0.03 * Math.sin(a * 9); const c = Math.cos(a); return [448 + 146 * (c > 0 ? 0.985 + 0.015 * k : k) * Math.sign(c) * Math.abs(c) ** 0.74, 326 + 78 * k * Math.sin(a)]; }), DOME = (() => { const loop = through([[664, -40], [668, 70], [646, 190], [604, 282], [546, 346], [474, 372], [402, 346], [350, 282], [322, 176], [298, 70], [282, -60], [296, -210], [330, -430], [480, -470], [620, -430], [652, -210]], 8, true); return range(40, (i) => along(loop, i / 40).p); })();
const granite = (k) => ROOM.map((p, i) => P(p, DOME[i], k)), hump = (x) => Math.exp(-(((x - 470) / 235) ** 2)), dome = (up) => (x, y) => [x, y - up * 0.72 * hump(x) * smooth((MOHO - y) / 330)];
const MOSAIC = crystals({ r: 74, size: 9.5, seed: 4, wide: 1.4 }), rim = (i, q) => clamp(((q.kind === "mica" ? 56 : 72) + 7 * spread(i, 3) - Math.hypot(q.c[0] / 1.35, q.c[1])) / 18), GRAINS = sand({ w: 66, h: 38, low: 7.4, size: 2.1, seed: 5 }), thinning = (i, q) => clamp((66 - Math.abs(q.c[0])) / 12);

// ---- Where the grain has been. d counts the scenes
const RIVER = through([[756, 92], [790, 82], [824, 108], [858, 160], [880, 226], [914, 214], [926, 140], [956, 108], [982, 138], [1000, 146], [1026, 150]], 12), ground = (p) => at3([p[0], p[1], Math.max(2, plain(p[0], p[1]), lerp(BEDS.at(-1) - 2, 0, smooth((p[0] - 750) / 90)))]), iceTop = (p) => { const [, u] = near(p[0], p[1]); return at3([p[0], p[1], iceBed(u) + 7 * (1 - smooth((u - 0.76) / 0.24))]); };
const MOUTHS = [[[956, 108], [982, 138], [1006, 142], [1028, 122], [1036, 90], [1028, 60], [1046, 30], [1076, 0]], [[1000, 144], [1034, 144], [1070, 126], [1106, 136], [1150, 128]], [[1000, 144], [1018, 178], [1050, 204], [1078, 238], [1100, 290]]].map((l) => through(l, 10));
const MEET = (() => { let u = 1; while (along(RIVER, u).p[0] > 956) u -= 0.002; return u; })(); // where the river hands over to its channels
const pick = (list, u, map) => { const q = along(list, clamp(u)).p; return map(q); };
const HIDDEN = [FOLD.mid, floor0(FOLD.mid) - 6.4], buried = (d) => { const [x, y] = HIDDEN; return bent(d)(x, y + sunk(d) * lens(x)); };
const DIVE = (() => { let s = LONG * 0.5; while (onSlab(s, 5)[1] < 588) s -= 3; return s; })(), DOWN = (() => { const a = buried(9.05), s0 = LONG * 0.655; return through([a, [a[0] + 30, a[1] + 62], add(onSlab(s0, 4), [-6, -26]), ...range(7, (i) => onSlab(lerp(s0, DIVE, i / 6), 5)), add(onSlab(DIVE, 5), [-34, -10]), [628, 520], [584, 425], HOME], 10); })();
const spot = (d) => {
  if (d < 2.86) return [HOME[0], HOME[1] - raised(d)];
  const a = 0.27 * phase(d, 2.86, 3.12), top = [HOME[0] - 4 + 4 * Math.cos(a) + 16 * Math.sin(a), HOME[1] - LIFT + 16 + 4 * Math.sin(a) - 16 * Math.cos(a)];
  if (d < 3.12) return top;
  if (d < 3.5) { const u = part(d, 3.12, 3.5), a = top, b = iceTop(ICE[4]); return [lerp(a[0], b[0], smooth(u)), lerp(a[1], b[1], u) - 34 * Math.sin(u * Math.PI)]; }
  if (d < 4.4) return pick(ICE, lerp(4 / (ICE.length - 1), 1, part(d, 3.5, 4.4)), iceTop);
  if (d < 5.72) return pick(RIVER, MEET * part(d, 4.4, 5.72), ground);
  if (d < 6) return pick(MOUTHS[0], part(d, 5.72, 6), (p) => at3([p[0], p[1], lerp(plain(p[0], p[1]), 2, smooth((p[0] - 956) / 30))]));
  if (d < 6.24) { const u = part(d, 6, 6.24); return [lerp(1076, HIDDEN[0], u), lerp(-2, HIDDEN[1] + sunk(d) * lens(HIDDEN[0]), u ** 1.4)]; }
  if (d < 9.05) return buried(d);
  return along(DOWN, smooth(part(d, 9.05, 9.94))).p;
};
const part = (t, a, b) => clamp((t - a) / (b - a)), onLand = (d) => (d < 4.4 || d >= 6 ? null : d < 5.72 ? along(RIVER, MEET * part(d, 4.4, 5.72)).p : along(MOUTHS[0], part(d, 5.72, 6)).p);
const PATH = range(701, (i) => { const d = 1.3 + (i / 700) * 8.7; return { d, p: spot(d) }; }).filter((q) => (q.d < 2.8 || q.d > 3.2) && (q.d < 8.2 || q.d > 9.05)), CROSS = (() => { let d = 4.4; while (onLand(d)[0] < 884) d += 0.01; return d; })();
const been = (d) => { // where it has been. What was laid down has bent with the rock since, and the coast has risen under the old river
  const w = bent(d), k = phase(d, 8.2, 9), a = ground(onLand(CROSS)), b = w(1076, -2), over = [lerp(a[0], b[0], 0.68), a[1] - 4];
  return PATH.filter((q) => q.d < d).map(({ d: e, p }) => { if (e >= 6 && e < 8.2) return w(p[0], p[1]); if (k <= 0 || e <= CROSS || e >= 6) return p; const u = part(e, CROSS, 6); return P(p, P(P(a, over, u), P(over, b, u), u), k); });
};
const WATER = [...RIVER.map(ground), ...ICE.map(iceTop)], WOODS = range(210, (i) => ({ x: lerp(700, 978, hash(i, 1)), y: lerp(6, DEEP - 9, hash(i, 2)), h: 11 + 6 * hash(i, 3) })).filter((q) => {
  const [a, b] = at3([q.x, q.y, plain(q.x, q.y)]); q.at = [a, b]; // trees keep clear of the water, the slopes and the words
  return q.x < coast(q.y) - 14 && Math.hypot(q.x - VENT, q.y * 1.04) > 322 && near(q.x, q.y)[0] > 52 && !(q.x < 865 && q.y > 236) && !(a > 838 && a < 962 && b > -134 && b < -90) && WATER.every((p) => Math.abs(p[0] - a) > q.h * 0.3 + 8 || p[1] < b - q.h - 7 || p[1] > b + 7) && noise2(q.x / 50, q.y / 60, 8) > -0.25;
}).sort((a, b) => b.y - a.y);

const film = {
  flow: true, live: true, still: 0, cover: 0, thumb: 0, strip: [1, 3, 7, 9],
  ask: "Rock is always turning into other rock, usually too slowly for anyone to watch.",
  opening: { d: 0 },
  frame: [0, -480, 1545, 1130], tall: [130, -520, 780, 1190],
  title: { at: "tl", room: [0.285, 0.1, 1, 0.985], tallRoom: [0, 0.26, 1, 0.97] },
  stops: [
    { stop: "The rock cycle", say: "Deep under a volcano, melted rock cools for thousands of years or longer. Crystals grow until they touch and lock together. The one to follow is quartz. It is clear in real life, and colored here.", go: 0, set: { d: 1 }, frame: [533.5, 291, 101, 62], tall: [528, 286, 62, 76], at: "r", flood: "basalt", room: [0, 0, 1, 1] },
    { stop: "Plates", say: "The Earth's skin is cracked into plates that creep about as fast as fingernails grow. Here the ocean plate slides under the land. The squeeze shoves the land up, and the grain goes with it.", go: 1, set: { d: 2 }, frame: [236, -500, 1298, 1160], tall: [352, -470, 800, 850], at: "r", room: [0, 0, 0.645, 1] },
    { stop: "Erosion", say: "Millions of years of rain wear the volcano away, until the rock that cooled below it is the mountaintop. Water gets into a crack, freezes, and swells. A splinter breaks off.", go: 2, set: { d: 3 }, frame: [HOME[0] - 27, HOME[1] - LIFT - 33, 104, 64], tall: [HOME[0] - 28, HOME[1] - LIFT - 34, 58, 72], at: "r", room: [0, 0, 1, 1] },
    { say: "Snow piles up and packs into ice. Under its own weight the ice flows downhill, a little every day, carrying the splinter and grinding the valley wider as it goes.", set: { d: 4 }, frame: [440, -455, 632, 395], tall: [538, -522, 274, 593], at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "The ice melts into a river. Rain and river water slowly turn other crystals to mud. They hardly touch quartz, so it only loses its corners. Now it is a grain of sand.", set: { d: 5.1 }, frame: [836, -147, 236, 148], tall: [925, -158, 98, 212], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "At the sea the water slows down, and slow water can't carry sand. The river drops its load at its own mouth and builds new land out into the waves. That is a delta.", set: { d: 6 }, frame: [894, -243, 440, 275], tall: [1000, -262, 190, 411], at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { stop: "Layers", say: "More sand and mud settle on top, and the ground sinks under the weight. The grain is buried at the bottom. Here the deepest layer is the oldest, so the pile is a record of time.", go: 3, set: { d: 7.7 }, frame: [1000, -44, 335, 209], tall: [1030, -60, 130, 200], at: "r", flood: "sea", room: [0, 0, 1, 1] },
    { say: "Down here the grains are squeezed tight, and minerals left behind by seeping water glue them together. The sand is stone again.", set: { d: 8.05 }, frame: [HIDDEN[0] - 11, HIDDEN[1] + sunk(8) * lens(HIDDEN[0]) - 4.6, 22, 14], tall: [HIDDEN[0] - 6.5, HIDDEN[1] + sunk(8) * lens(HIDDEN[0]) - 14.2, 13, 28.1], at: "br", on: BEDROCK, room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "The plates are still pushing. Squeezed from the side, flat layers buckle like a rug shoved against a wall, and the sea floor becomes hills.", set: { d: 9 }, frame: [908, -92, 440, 275], tall: [962, -186, 175, 380], at: "r", flood: "sea", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Some of the rock is dragged down with the plate. Water squeezed out of it makes the rock above melt. The melt rises, cools, and grows new crystals. One trip can take hundreds of millions of years.", set: { d: 10 }, frame: [0, -480, 1545, 1130], tall: [240, -1130, 897, 1941], at: "tr", room: [0.01, 0.09, 0.99, 0.99], tallRoom: [0, 0, 1, 1] },
  ],
  draw(g, s, env) { const [x, y, r] = hold(s.d, env), v = env.view; if (s.d > 6 && s.d < 10) g.flood(env.look.ground); /* the sky keeps its color when the page around it changes */ g.with({ at: [x, y], scale: r }, () => scene(g, s.d, { ...env, px: env.px / r, view: [(v[0] - x) / r, (v[1] - y) / r, (v[2] - x) / r, (v[3] - y) / r] })); },
};
// The engine slides its camera in a straight line while it zooms, so on a long zoom the grain would leave the page halfway. This moves the drawing between stops, and by nothing at a stop.
// On a zoom (FOLLOW 1) the grain glides from its place on one page to its place on the next. On the others (0) it moves through the picture, and is only kept from going over the edge.
// A phone on its side (LOW) has little height to share with the words, and a very wide screen (WIDE) shows more to the left and right. Some stops have a frame of their own there.
const FOLLOW = [1, 1, 1, 0, 0, 0, 1, 1, 1, 0], WIDE = { 5: [829, -147, 351, 148], 7: [868, -44, 495, 209], 9: [838, -86, 512, 216] }, LOW = { 0: [-1094, -663, 2792, 1358], 5: [828.5, -156, 269, 131], 6: [760, -310, 740, 360], 7: [930, -20, 430, 209], 8: [HIDDEN[0] - 14.2, HIDDEN[1] + sunk(8) * lens(HIDDEN[0]) - 5.8, 28.4, 13.8], 10: [-808, -895, 3149, 1532] }; let list, move;
function hold(d, { view: v, px, w, h, tall, thumb, pos = 0 }) {
  const i = Math.floor(pos), u = pos - i, own = tall || thumb ? null : h < 480 ? LOW : w > h * 2 ? WIDE : null; list ??= poses(film).map((p) => (p.kind === "title" ? p : { ...p, kind: "stop" })); if (!own && (u <= 0 || !list[i + 1])) return [0, 0, 1];
  const key = [i, w, h, tall, thumb].join(); if (move?.key !== key) { const m = clamp(w * 0.034, 20, 52); move = { key, ends: [0, 1].map((n) => { const p = list[i + n] ?? list[i], mine = own?.[i + n], [x, y, fw, fh] = mine ?? (tall ? p.tall : p.frame), S = mine ? [0, 0, w, h] : thumb ? [w * 0.05, h * 0.05, w * 0.9, h * 0.9] : room(p, w, h, m, tall), k = Math.min(S[2] / fw, S[3] / fh); return { k, c: [x + fw / 2 + (w / 2 - S[0] - S[2] / 2) / k, y + fh / 2 + (h / 2 - S[1] - S[3] / 2) / k], q: spot(p.state.d) }; }) }; }
  const [A, B] = move.ends, e = smooth(u) * 0.5 + u * 0.5, k = A.k ** (1 - e) * B.k ** e, q = spot(d), z = Math.abs(A.k / B.k - 1) < 0.02 ? e : (1 / k - 1 / A.k) / (1 / B.k - 1 / A.k), keep = smooth(Math.min(u, 1 - u) / 0.12), soft = (o, a, b) => (Math.abs(o) < a ? o : Math.sign(o) * (a + (b - a) * Math.tanh((Math.abs(o) - a) / (b - a)))), r = own ? k * px : 1;
  return [...[0, 1].map((n) => { const now = own ? (v[n] + v[n + 2]) / 2 : lerp(A.c[n], B.c[n], e); if (FOLLOW[i]) return now - r * (q[n] - lerp((A.q[n] - A.c[n]) * A.k, (B.q[n] - B.c[n]) * B.k, e) / k); const c = lerp(A.c[n], B.c[n], z), half = (n ? h : w) / 2 / k, o = (q[n] - c) / half; return now - r * (c - keep * (soft(o, n ? 0.4 : 0.46, n ? 0.64 : 0.72) - o) * half); }), r];
}
function scene(g, d, env) {
    const { look, view, t, px } = env, R = country(d), front = frontOf(R), up = raised(d), k = d < 5 ? phase(d, 2.12, 2.86) : 1 - phase(d, 9.2, 9.7), old = d < 5 ? 1 - phase(d, 2.12, 2.7) : phase(d, 9.3, 9.9), here = spot(d), big = clamp(Math.max(env.w / 1440, env.h / 900), 1, 2), on = (a, b, y0 = -1e4, y1 = 1e4) => view[2] > a && view[0] < b && view[3] > y0 && view[1] < y1;
    const sandy = d > 7 && d < 9 ? clamp((0.07 - px) / 0.026) : 0, bedrock = under9(look), hot = d < 5 ? 1 - phase(d, 0.95, 1.7) : phase(d, 9.45, 9.9), folded = phase(d, 8.2, 9), shore = lerp(0, 1, folded), beach = (y) => lerp(coast(y), COAST2(y), shore), P0 = pile(d), warp = bent(d);
    under(g, look, 0, W, BASE, DEEP, 0.5);

    // ---- the land and the sea
    const bare = groundTint(look, { snow: d < 5 ? lerp(900, 235, phase(d, 2.92, 3.08)) : lerp(235, 900, phase(d, 9.15, 9.6)), green: lerp(150, 105, k), rock: mix(mix(look.rust, look.slate, 0.3), mix(look.cream, look.rust, 0.34), 0.6 * k) });
    const tint = (x, y, z, n) => { if (x > beach(y) + 26 && z < 2) return null; return bare(x, y, z, n); };
    if (px > 0.05) {
      land(g, look, R, { tint, key: (d > 2 && d < 3) || (d > 8.2 && d < 10) ? undefined : Math.round(d * 20) });
      if (folded > 0) hogbacks(g, look, P0, folded);
      const flows = 1 - phase(d, 8.3, 8.8); if (flows > 0) { river(g, look, RIVER, { width: (u) => lerp(8, 13, u), map: ground, t, alpha: flows }); const ox = range(17, (i) => { const a = lerp(-2.5, 0.75, i / 16); return [866 + 21 * Math.cos(a), 62 + 17 * Math.sin(a)]; }); river(g, look, ox, { width: (u) => 8.5 * (1 - Math.abs(2 * u - 1) ** 3) ** 0.6, map: ground, t: 0, alpha: flows }); }
      const edge = range(45, (i) => { const y = (i / 44) * DEEP; return at3([beach(y), y, 0]); }), out = [...edge, at3([W, DEEP, 0]), [W, 0]], shallow = (w) => [...edge, ...range(45, (i) => { const y = (1 - i / 44) * DEEP; return at3([beach(y) + w * (1 + 0.3 * Math.sin(y / 40)), y, 0]); })];
      g.poly(out, { fill: g.linear([1000, 0], [1560, -80], [[0, shade(look.sea, 0.2)], [0.5, look.sea], [1, shade(look.sea, -0.22)]]), stroke: look.edge, width: 1.1 });
      g.with({ clip: out }, () => { g.poly(shallow(32), { fill: shade(look.sea, 0.34) }).poly(shallow(14), { fill: shade(look.sea, 0.56) }); g.line(edge, { stroke: look.ice, width: 3, alpha: 0.9 });
        const w = []; for (let i = 0; i < 90; i++) { const y = hash(i, 2) * DEEP, x = lerp(1030, W, ((hash(i, 1) + t * 0.004) % 1)), l = 9 + 16 * hash(i, 3); w.push(range(7, (n) => at3([x + (n / 6) * l, y + 2.4 * Math.sin((n / 6) * Math.PI * 2 + t * 0.7 + i), 0]))); } g.line(w, { stroke: shade(look.sea, 0.45), width: 1.1, alpha: 0.75 }); });
      // the delta, seen from above
      const fan = phase(d, 5.45, 6.4) * (1 - phase(d, 8.3, 8.7)); if (fan > 0.04) g.with({ alpha: smooth((fan - 0.04) / 0.14) }, () => { const F = through([[978, 62], [984, -14], [1060, -14], [1108, -8], [1118, 30], [1100, 62], [1122, 104], [1126, 140], [1098, 166], [1102, 214], [1096, 262], [1056, 274], [1026, 232], [986, 206], [972, 150]].map((p) => [lerp(992, p[0], fan), lerp(140, p[1], Math.min(1, fan * 1.5))]), 8, true), lay = (q, z) => at3([q[0], Math.max(0, q[1]), z]), shoal = F.map((q) => add(q, unit(sub(q, [1000, 140])), 15 * fan)), ashore = (q, x, r) => (q[0] < coast(clamp(q[1], 0, DEEP)) + 10 ? [Math.min(q[0], coast(clamp(q[1], 0, DEEP))) - x, q[1]] : P([1000, 140], q, r));
        g.with({ clip: out }, () => g.poly(shoal.map((q) => lay(q, 0)), { fill: mix(shade(look.sea, 0.45), look.cream, 0.4) }).poly(F.map((q) => lay(q, 2)), { fill: mix(look.ochre, look.cream, 0.3), stroke: look.edge, width: 1.1 })).poly(F.map((q) => lay(ashore(q, 3, 0.8), 2)), { fill: mix(look.moss, look.ochre, 0.26) });
        g.with({ clip: F.map((q) => lay(ashore(q, 60, 1), 2)) }, () => { for (const [i, l] of [...MOUTHS.entries()].reverse()) river(g, look, l, { width: (u) => (i ? 8 : 12.5) * (1 + 0.5 * u), map: (p) => at3([p[0], Math.max(-6, p[1]), lerp(plain(p[0], p[1]), 2, smooth((p[0] - 956) / 30))]), t, bank: null, line: 0.9 }); }); });
      const cold = phase(d, 2.86, 3.4) * (1 - phase(d, 8.6, 9.2)); if (cold > 0) glacier(g, look, ICE.slice(0, Math.max(3, Math.round(ICE.length * lerp(0.4, 1, cold)))), { width: (u) => 40 + 14 * Math.sin(u * 3), map: iceTop, t, alpha: cold });
      if (12 / px > 4) for (const q of WOODS) if (d < 8.3 || q.x < 930) pine(g, look, q.at, q.h);
    }
    const puff = smooth((old - 0.55) / 0.45); if (puff > 0.02 && px > 0.12) smoke(g, look, [VENT + 6, -404 * old], { size: (env.tall ? clamp((-424 - view[1] - 200 * px) / 1.3, 36, 120) : lerp(175, 120, phase(d, 0.5, 2))) * puff, t, lean: env.tall ? 2 : 2.3, n: 26, speed: 0.022 });

    // ---- the cut face
    const sandTop = d > 5.45 ? topAt(Math.min(d, 7.6)) : null, wet = beach(0), bed = (x) => { const a = sandTop && folded < 1 ? Math.min(floor0(x), sandTop(x)) : floor0(x); return folded ? lerp(a, x < wet ? -40 : lerp(-2, slabAt(1236), smooth((x - wet) / (1236 - wet))), folded) : a; };
    const craggy = []; front.forEach((p, i) => { if (i && p[1] < -150 && px < 0.6) { const a = front[i - 1]; for (let n = 1; n < 5; n++) craggy.push(add(P(a, p, n / 5), [0, -k * 2.2 * hash(i * 9 + n, 7)])); } craggy.push(p); });
    const land0 = craggy.filter((p) => p[0] < wet - 4), skin = [...land0, ...range(70, (i) => { const x = lerp(Math.max(wet, land0.at(-1)[0] + 1), W, i / 69); return [x, x < wet + 2 && !sandTop ? -1 : folded > 0 && x < wet ? Math.min(0, bed(x)) : bed(x)]; })], face = [...skin, [W, BASE], [0, BASE]];
    flank(g, look, { x: W, depth: DEEP, bands: [[0, EDGE, look.sea], [EDGE, EDGE + 13, "shale"], [EDGE + 13, EDGE + 45, "basalt"], [EDGE + 45, EDGE + 107, mix(look.basalt, look.rust, 0.35)], [EDGE + 107, BASE, mix(look.rust, look.basalt, 0.18)]] });
    if (on(960, W)) sea(g, look, { x0: Math.min(wet, sandTop && !folded ? shoreAt(d) : wet) - 2, x1: W, bed: (x) => bed(x) + 6, over: 170 });
    g.with({ clip: face }, () => {
      const deep = mix(look.rust, look.basalt, 0.34); g.rect(-5, -520, W + 10, BASE + 530, { fill: g.linear([0, 380], [0, BASE], [[0, deep], [0.55, mix(look.rust, look.basalt, 0.12)], [1, mix(look.rust, look.lava, 0.5)]]) });
      if (px > 0.2) g.line(range(26, (i) => { const y = lerp(425, BASE - 8, hash(i, 1)), x = ((hash(i, 2) * W + (y > 560 ? 1 : -1) * t * 3) % W + W) % W, l = 26 + 40 * hash(i, 3); return range(9, (n) => [x + (n / 8) * l, y + 4 * Math.sin((n / 8) * 6 + i)]); }), { stroke: mix(look.rust, look.lava, 0.75), width: 1.2, alpha: 0.5 });
      // the crust of the land, down to where the plate cuts it off
      const crust = [[-5, -520], [1250, -520], [1250, slabAt(1250)], ...[...SLAB].reverse().filter((p) => p[0] < 1250 && p[1] < MOHO), [slabX(MOHO), MOHO], [-5, MOHO]], lift = dome(up);
      g.poly(crust, { fill: bedrock }); if (px > 0.03) g.with({ clip: crust }, () => { strata(g, look, { layers: [{ kind: "schist", color: bedrock, h: 372 }], x0: -5, x1: 1250, y: 34, mark: 15, warp: lift, step: 26 }); const beds = strata(g, look, { layers: COVER.map(([kind, h]) => ({ kind, h: (x) => h * taper(x) })), x0: -5, x1: 1190, y: coverTop, mark: 9, step: 6, warp: folded ? (x, y) => { const q = lift(x, y); return [q[0], q[1] - folded * drape(q[0]) * (46 + 16 * (1 - Math.cos((Math.max(q[0], FOLD.a) - FOLD.a) * WAVE)))]; } : lift, seed: 4 }); g.line([beds[0], beds.at(-1)].map((l) => l.filter((p) => taper(p[0]) > 0.02)), { stroke: look.edge, width: 1.1, alpha: 0.85 }); });
      if (px > 0.03) g.line([[-5, MOHO], [slabX(MOHO), MOHO]], { stroke: look.edge, width: 1.3 });
      // the ocean plate, sliding under
      if (on(500, W)) strata(g, look, { layers: PLATE.map((l) => (l.color ? { ...l, color: mix(look.basalt, look.rust, 0.35) } : l)), x0: 0, x1: LONG, y: 0, rough: 0.6, slide: -(t * 2.6 + d * 30), warp: (x, y) => onSlab(x, y), step: 14, seed: 8 }); g.line([range(60, (i) => onSlab((i / 59) * LONG, 0)), range(60, (i) => onSlab((i / 59) * LONG, 107))], { stroke: look.edge, width: 1.4 });

      // granite: the melted rock once it has cooled, lifted and laid bare
      const body = granite(k), top = Math.min(...body.map((p) => p[1])), low = Math.max(...body.map((p) => p[1])), stony = rockColor(look, "granite"); if (hot < 1) g.poly(body, { fill: stony }).with({ clip: body }, () => strata(g, look, { layers: range(14, (i) => ({ kind: i * 70 - 450 > top && i * 70 - 520 < low ? "granite" : "", color: stony, h: 70 })), x0: 250, x1: 690, y: -520, mark: 7, line: 0, rough: 0, step: 200, tint: () => null })).poly(body, { stroke: look.edge, width: 1.4 });
      if (old > 0.01) { const cut = [[VENT - 335, 30], ...land0.filter((p) => p[0] > VENT - 335 && p[0] < VENT + 335), [VENT + 335, 30]]; g.with({ clip: cut }, () => volcano(g, look, { at: [VENT, -12 - up * 0.72 * (d < 5 ? 1 : 0)], w: CONE.w * 1.05, h: CONE.h * 1.03, mouth: CONE.mouth, skins: 9, outline: false })); }
      const wall = phase(d, 0.35, 0.8) * (1 - phase(d, 1.2, 1.7)); if (wall > 0) g.rect(view[0] - 1, view[1] - 1, view[2] - view[0] + 2, view[3] - view[1] + 2, { fill: look.basalt, alpha: wall });
      if (hot > 0) { melt(g, look, hot < 1 ? ROOM.map((p) => P([462, 328], p, 0.1 + 0.9 * hot)) : ROOM, { t, heat: 1, bake: lerp(13, 3.5, wall) * lerp(0.5, 1, hot), alpha: clamp(hot * 7) }); /* it sets from the walls inward */ const neck = through([[VENT + 4, 268], [VENT - 5, 150], [VENT + 3, 20], [VENT - 3, -160], [VENT, -398]], 10); if (px > 0.1) vein(g, look, neck, 15, { t, alpha: hot * old, from: ROOM }); }
      const rise = d < 5 ? 1 : phase(d, 9, 9.6); if (px > 0.12 && rise > 0) for (let i = 0; i < 4; i++) { const u = (i / 4 + t * 0.018) % 1, q = [lerp(664, 500, u ** 1.2) + 10 * Math.sin(u * 7), lerp(596, 414, u)], r = 13 * smooth(u * 7) * smooth((1 - u) * 6); if (r > 2.5) melt(g, look, teardrop(q, r, 1.9, -0.32), { t: t + i * 9, bake: 5, alpha: rise }); }
      // what the river brought
      if (d > 5.45 && on(930, 1240)) { const down = sunk(d), xs = range(120, (i) => lerp(FOLD.a, FOLD.b, i / 119)).filter((x) => floor0(x) + down * lens(x) - P0.top(x) > 0.5), back = xs.map((x) => warp(x, floor0(x) + (down + 1) * lens(x))); g.poly([...xs.map((x) => warp(x, P0.top(x))), ...[...back].reverse()], { fill: look.ochre }); if (xs.length > 1) strata(g, look, { ...P0, y: P0.top, x0: xs[0], x1: xs.at(-1), warp, mark: 3.1, rough: 0.5, seed: 21, step: 3 }); g.line(back, { stroke: look.edge, width: 1.3 }); }
      if (sandy > 0) { // the first sand, close enough to see the grains. The patch bends with its bed
        const down = sunk(d), [hx, hy] = [HIDDEN[0], HIDDEN[1] + down * lens(HIDDEN[0])], bedAt = (x) => floor0(x) + (down + 1) * lens(x), xs = range(90, (i) => lerp(FOLD.a, FOLD.b, i / 89)), roofed = xs.map((x) => warp(x, P0.top(x) + down * lens(x)));
        g.with({ alpha: sandy }, () => { g.with({ clip: [...roofed, ...xs.map((x) => warp(x, bedAt(x))).reverse()] }, () => drawSand(g, look, GRAINS, { at: here, fade: thinning, warp: (x, y) => sub(warp(hx + x, hy + y + bedAt(hx + x) - bedAt(hx)), here), press: phase(d, 7.7, 8), glue: phase(d, 7.8, 8.05) })); g.line(roofed, { stroke: look.edge, width: 1.1 }); });
      }
    });
    // the splinter and the crystals it came from
    const fine = clamp((9.5 / px - 22) / 16) * phase(d, 0.42, 0.62) * (1 - phase(d, 3.5, 3.6)); if (fine > 0) {
      const cool = lerp(0.3, 1, phase(d, 0.5, 1.45)), open = phase(d, 2.86, 3.12), gone = part(d, 3.12, 3.46), pivot = add([HOME[0], HOME[1] - LIFT], [-4, 16]), split = (i, q) => (i === 0 ? d < 3.12 : q.c[0] > -5 - q.c[1] * 0.25 && q.c[1] < 14);
      g.with({ clip: granite(k), alpha: fine }, () => g.with({ clip: d < 2 ? granite(k) : face }, () => { if (open > 0) g.poly([[-14, -40], [60, -40], [60, 16], [-6, 16]].map((p) => add(p, here0(d))), { fill: look.ice }); if (open > 0) wedge(g, look, here0(d), open); drawCrystals(g, look, MOSAIC, { at: here0(d), cool, glow: 0.55 * hot, fade: rim, only: open > 0 ? (i, q) => i && !split(i, q) : undefined }); }));
      if (open > 0 && gone < 1) g.with({ at: add(pivot, [gone * 40, -Math.sin(gone * Math.PI) * 16 + gone * 60]), rot: 0.27 * open + gone * 1.6, alpha: fine * (1 - phase(gone, 0.5, 1)) }, () => g.with({ at: [-pivot[0], -pivot[1]] }, () => g.with({ clip: face }, () => drawCrystals(g, look, MOSAIC, { at: here0(d), fade: rim, only: split }))));
    }
    g.poly(face, { stroke: look.edge, width: 1.8 });
    if (k > 0.5 && px < 1) snow(g, look, land0.filter((p) => p[1] < -215), phase(k, 0.6, 1));

    // ---- pushes, the path, the grain
    const shove = phase(d, 1.5, 1.95) * (1 - phase(d, 2.2, 2.6)); if (shove > 0) { const a = onSlab(LONG * 0.665, 66), b = onSlab(LONG * 0.505, 66); push(g, look, a, b, { thick: 24, alpha: shove }); push(g, look, [HOME[0] + 120, 262], [HOME[0] + 120, 142], { thick: 24, alpha: shove }); }
    const show = clamp((px - 0.09) / 0.14), past = d > 1.4 ? been(d) : []; if (show > 0) trail(g, look, past, { alpha: show * (d < 3.5 ? 1 - fine * (1 - phase(d, 3.08, 3.3)) : 1), every: 10 * big, r: 2.1 * big });
    const lap = phase(d, 9.92, 10); if (lap > 0) for (let i = 0; i < 3; i++) grain(g, look, along(past, (t * 0.03 + i / 3) % 1).p, 6 * px * big, { worn: 1, alpha: lap }); // round and round
    const mosaic = d < 3.12 ? fine * (d < 2 ? phase(d, 0.68, 0.85) : 1 - phase(d, 3.09, 3.12)) : sandy, size = Math.max(lerp(4.6, 0.95, phase(d, 3.2, 6)) + (d > 3 ? 1.6 * (1 - phase(d, 3.12, 3.36)) : 0), px * big * lerp(11, 15, phase(d, 3.3, 4) * (1 - phase(d, 9.2, 9.9))));
    if (mosaic < 1) grain(g, look, here, size, { worn: phase(d, 4, 6), turn: d < 3.1 ? 0 : d < 6.3 ? (d - 3.1) * 3.2 : 10.2, alpha: 1 - mosaic, halo: 0.9 * clamp((px - 0.05) / 0.2) });
}
// snow on the summit: one winter's fall on top of another, thick in the hollows
function snow(g, look, line, a) {
  if (line.length < 3 || a <= 0) return; const up = line.map((p, i) => add(p, [0, -3 - 1.6 * hash(i, 5)])), low = (k) => line.map((p, i) => add(p, [0, (1.4 + 4.6 * hash(i, 6) ** 2) * k - 3 * (1 - k)])), all = [...up, ...low(1).reverse()], blue = mix(look.ice, look.sea, 0.3);
  g.with({ alpha: a }, () => { g.poly(all, { fill: look.ice }); g.with({ clip: all }, () => g.poly([...low(0.42), ...low(1.3).reverse()], { fill: blue, alpha: 0.55 }).line([low(0.05), low(0.42), low(0.74)], { stroke: mix(look.sea, look.ice, 0.35), width: 0.9, alpha: 0.6 })); g.poly(all, { stroke: look.edge, width: 1.2 }); });
}
// ice in the crack: clear blue, with the needles it froze in
function wedge(g, look, at, open) {
  const blue = mix(look.ice, look.sea, 0.24); g.poly([[-14, -40], [30, -40], [30, 16], [-8, 18]].map((p) => add(p, at)), { fill: g.linear(add(at, [0, -9]), add(at, [0, 8]), [[0, look.ice], [1, blue]]) });
  g.line(range(26, (i) => { const x = lerp(-13, 6, hash(i, 1)), y = lerp(-9, 13, hash(i, 2)), l = 1.2 + 2.4 * hash(i, 3), q = -0.5 + 1.1 * hash(i, 4); return [add(at, [x, y]), add(at, [x + l * Math.sin(q), y + l * Math.cos(q)])]; }), { stroke: mix(look.sea, look.ice, 0.45), width: 0.9, alpha: 0.6 * open });
}
// the folded coast from above: ridges running back into the page, each stripe a layer worn open
function hogbacks(g, look, pile, k) {
  const n = 58, X = range(n + 1, (i) => lerp(924, 1160, i / n)), z = (x) => 2 + crest(x) * k, back = (x) => range(15, (j) => { const y = (j / 14) * DEEP; return at3([x - 9 * Math.sin(y / 74), y, z(x)]); }), lines = X.map(back), side = (i) => (X[i + 1] - X[i]) * LEAN[1] - (z(X[i]) - z(X[i + 1])) * LEAN[0] > 0;
  const colors = range(n, (i) => { const x = (X[i] + X[i + 1]) / 2, slope = (z(X[i + 1]) - z(X[i])) / (X[i + 1] - X[i]), l = Math.hypot(slope, 1), lit = (slope * 0.62 + 0.72) / l / 1.04; let c = null; if (x > FOLD.a + 3 && x < FOLD.a + 151) { let left = 49 + 18 * (1 - Math.cos((x - FOLD.a) * WAVE)) - crest(x); for (const q of pile.layers) { left -= q.h(FOLD.a + (x - FOLD.a) / 0.7); if (left < 0) { c = rockColor(look, q.kind); break; } } } const paint = mix(mix(look.moss, look.ochre, 0.26), c ?? look.moss, c ? 0.62 : 0), v = clamp((lit - 0.7) * 1.1, -0.5, 0.3); return [v < 0 ? mix(paint, look.basalt, -v) : shade(paint, v), c]; });
  g.with({ alpha: clamp(k * 2.4 - 1.2) }, () => { for (const i of range(n, (i) => i).filter(side).sort((a, b) => X[a] * LEAN[0] + z(X[a]) * LEAN[1] - X[b] * LEAN[0] - z(X[b]) * LEAN[1])) { g.poly([...lines[i], ...[...lines[i + 1]].reverse()], { fill: colors[i][0], stroke: colors[i][0], width: 0.7 }); if (i && colors[i][1] !== colors[i - 1][1]) g.line(lines[i], { stroke: look.edge, width: 0.8, alpha: 0.55 }); if (i < n - 1 && !side(i + 1)) g.line(lines[i + 1], { stroke: look.edge, width: 1.1, alpha: 0.9 }); } });
}
const EDGE = slabAt(W);
const slabX = (y) => { for (let i = 1; i < SLAB.length; i++) if (SLAB[i][1] <= y) return lerp(SLAB[i - 1][0], SLAB[i][0], (y - SLAB[i - 1][1]) / (SLAB[i][1] - SLAB[i - 1][1])); return 0; };
const here0 = (d) => (d < 2.86 ? spot(d) : [HOME[0], HOME[1] - LIFT]);
export default film;
