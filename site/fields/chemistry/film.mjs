// The Chemistry page: one oxygen atom and everything it holds on to. It becomes water, freezes, boils over a lamp, runs down the neck of a retort,
// pulls salt apart, goes up a root and the stem of a sprig of mint, lets go of its hydrogen in a leaf, burns in a candle flame and ends as water again. Nothing about the atom itself changes.
// Every number comes from s.p, the place in the story: 0 is the title, 2 is water, 2.8 the crystal, 3 the ice over its lamp, 4 boiling, 5 the neck, 6 salt, 7 the leaf, 8 the flame, 9 the whole table.
import { add, along, clamp, cubic, dist, dot, hash, length, lerp, mod, perp, phase, polar, rad, range, smooth, sub, through, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { SALT, atom, ball, beaker, bond, candle, chain, cork, glass, iceSheet, jar, lamp, lid, liquid, molecule, openMolecule, pack, saltBlock, shiver, table, tripod, tumble } from "./parts.mjs";

/** A path to fly along: where it is and which way it points at u 0-1. It turns evenly, so whatever flies beside it never twitches. */
const route = (knots) => { const pts = through(knots, 24), N = 400, P = range(N + 1, (i) => along(pts, i / N).p), D = P.map((_, i) => unit(sub(P[Math.min(N, i + 7)], P[Math.max(0, i - 7)]))); return (u) => { const x = clamp(u) * N, i = Math.min(N - 1, Math.floor(x)), f = x - i; return { p: lerpP(P[i], P[i + 1], f), dir: unit(lerpP(D[i], D[i + 1], f)) }; }; };
const lerpP = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
const A = 0.06, OH = bond("O", "H").d, OO = bond("O", "O", 2).d, CO = bond("C", "O", 2).d, WATER = 52.25; // one unit of the atoms' own scale, in this scene
// ---- The retort: a round bulb whose long neck runs down to the right
const B = [0, -470], R = 180, N0 = [120, -640], NL = 640, U = unit([580, 268]), V = perp(U), half = (s) => lerp(56, 15, clamp(s / NL) ** 0.8), neck = (s, k = 0) => add(add(N0, U, s), V, k * half(s)); // k: -1 is the upper wall, 1 the lower
const BULB = { at: B, thick: 7, wall: range(61, (i) => polar(R, Math.PI * 1.12 - (i / 60) * Math.PI * 1.24, B)).map(([x, y]) => [Math.min(x, 165), y]) };
const RETORT = { at: B, thick: 7, glints: [[0.405, 0.455], [0.465, 0.473], [0.1, 0.22]], wall: [...range(20, (i) => neck(NL - i * 31, -1)), ...through([neck(42, -1), [100, -702], [10, -690], polar(R, rad(-114), B)], 10).slice(1), ...range(60, (i) => polar(R, rad(-118 - i * 3.72), B)), ...cubic(polar(R, rad(-341), B), [164, -553], [176, -566], neck(118, 1), 12), ...range(17, (i) => neck(140 + i * 31.2, 1))] };
const TIP = neck(NL, 0), BELL = jar({ at: [905, 0], w: 330, h: 760, thick: 7 }), JAR = { ...BELL, wall: [...BELL.wall.slice(0, 2), ...through(BELL.wall.slice(2, -2), 6), ...BELL.wall.slice(-2)] }, CUP = beaker({ at: [758, 0], w: 108, h: 215, round: 20, thick: 6 }), WET = -168, STEM = [[850, -10], [848, -120], [838, -250], [826, -400], [838, -520], [848, -610]], WICK = [1085, -196], LAND = [1160, -652];

// ---- Ice, and where each of its molecules goes when it melts
const inBulb = (p, g = 0) => dist(p, B) < R - 13 - g && p[0] < 150 - g, SHEET = iceSheet(12, 9).map((m) => ({ ...m, at: add([4, -393], m.at, A) })).filter((m) => inBulb(m.at) && m.at[1] > -492), OURS = SHEET.reduce((b, m, i) => (!(m.c % 2) && dist(m.at, [-100, -402]) < dist(SHEET[b].at, [-100, -402]) ? i : b), SHEET.findIndex((m) => !(m.c % 2)));
const P0 = SHEET[OURS].at, POOL = pack((p) => inBulb(p, 2), [-170, -470, 340, 180], 17.2, 7).sort((a, b) => b[1] - a[1]).slice(0, SHEET.length), TOP = Math.min(...POOL.map((p) => p[1])) - 9;
const ICED = (() => { const free = new Set(POOL.keys()); return [...SHEET].map((m, i) => i).sort((a, b) => SHEET[b].at[1] - SHEET[a].at[1]).reduce((out, i) => { let b = -1; for (const j of free) if (b < 0 || dist(POOL[j], SHEET[i].at) < dist(POOL[b], SHEET[i].at)) b = j; free.delete(b); const m = SHEET[i], d = dist(m.at, P0); out[i] = { ...m, to: POOL[b] ?? m.at, from: d > 1 && d < 110 ? add(m.at, m.at[0] < P0[0] - 10 ? unit([-0.15, m.at[1] < P0[1] ? -1 : 1]) : unit(sub(m.at, P0)), 62 + 30 * hash(i, 75)) : null, due: 2.24 + d * 0.0016 }; return out; }, []); })();
const RANK = new Map([...ICED.keys()].sort((a, b) => ICED[a].to[1] - ICED[b].to[1]).map((i, r) => [i, r / ICED.length])); // the ones on top leave first
const LEAVE = 0.24, LOW = POOL.map((q) => q[1]).sort((a, b) => a - b)[Math.floor(LEAVE * POOL.length)] - 9, levelAt = (p) => lerp(TOP, LOW, phase(p, 3.66, 4.4)); // the share that boils away, and where that leaves the surface

// The one stream of steam. u 0-1 is how long a molecule has been on its way, lane 0-1 where it flies across the stream. It is fast and wide until it meets the cool wall, then it
// settles there and creeps, so the same flow packs close together. It climbs over our atom (me) on its way, and never leaves the glass.
const STEAM = route([[0, -436], [16, -560], [70, -648], [180, -620], neck(180), neck(330, 0.2), neck(480, 0.55), neck(NL, 0.5)]), fair = (n) => mod(n * 0.618034 + 0.21, 1), FALL = 0.064; // FALL: the last share of the trip, in a drop that hangs from the neck and then falls
const steam = (u, lane, i, t, me) => { const s = u < 0.42 ? u * 1.476 : 0.62 + (u - 0.42) * 0.655, q = STEAM(s), n = dot(sub(q.p, N0), U), w = s < 0.3 ? lerp(118, 38, s / 0.3) : half(Math.max(0, n)) * 0.66; const over = me[1] < -350 ? 17 * Math.exp(-(((n - dot(sub(me, N0), U)) / 15) ** 2)) : 0, at = lerpP(aside(add(q.p, perp(q.dir), (lane * 2 - 1) * w + 5 * wobble(t * 0.5 + i, 9)), me), add(neck(n, 0.95), V, -8 - 5 * hash(i, 92) - over), phase(n, 230, 380)); if (n < 60) return at; const off = dot(sub(at, neck(n)), V), room = half(n) - 10; return add(at, V, clamp(off, -room, room) - off); };

// ---- Salt in the tumbler. The corner the water is working on is the upper right one
const BLOCK = { at: [738, -8], yaw: -22, pitch: 16, n: [9, 3, 6] }, SODIUM = [820, -96], CHLORIDE = [744, -121];
const cornerOf = () => { const w = space({ look: {} }, { yaw: BLOCK.yaw, pitch: BLOCK.pitch, at: BLOCK.at, scale: A }); return w.p([((BLOCK.n[0] - 1) / 2) * SALT, (-(BLOCK.n[1] - 1) / 2) * SALT, (BLOCK.n[2] - 1 + 0.6) * SALT]); }, CORNER = cornerOf();
const COAT = [268, 330, 32, 95], SPOT = 205, COATED = [20, 92, 164, 236, 308]; // degrees: where water sits around a sodium ion (oxygen inward, ours at SPOT) and around a chloride ion (hydrogen inward)
const swayOf = (t) => [wobble(t * 0.5, 16) * 2, wobble(t * 0.45, 17) * 2]; // the loose sodium drifts a little, and whatever holds it drifts along
// The way into the mint: out from behind the salt, onto a root, up the stem, and then either off along the rib of the big leaf (INTO) or on to the top (OVER)
const onLeaf = (base, tip) => { const L = dist(base, tip), u = unit(sub(tip, base)), n = perp(u); return (x, k = 0) => add(add(base, u, x * L), n, k - 0.09 * L * Math.sin(Math.PI * x)); }, LEAF = [[826, -400], [990, -462]], RIB = onLeaf(...LEAF), STALK = through(STEM, 10);
const ROOTS = [[[848, -86], [838, -75], [824, -64], [812, -53], [804, -39], [802, -18]], [[849, -60], [841, -51], [831, -37], [824, -20], [825, -7]], [[850, -34], [844, -26], [840, -9]], [[852, -72], [857, -57], [855, -38], [858, -17]]].map((r) => through(r, 8));
const RISE = [...through([[766, -36], [784, -36], [800, -39], [812, -53], [824, -64], [838, -75], [846, -89], [847.6, -106]], 8), ...STALK.filter((q) => q[1] < -112 && q[1] > -397)], BASE = length([...RISE, LEAF[0]]), INTO = [...RISE, ...range(24, (i) => RIB(i * 0.04))], OVER = [...RISE, ...STALK.filter((q) => q[1] <= -397), [849, -632], [851, -670]];
const up = (path, s) => along(path, s / length(path)).p, upTo = (y) => length(RISE.slice(0, RISE.findIndex((q) => q[0] > 805 && q[1] <= y) + 1)); // s: units along the way. FLIP: where it is clear of the salt
const FLIP = 34, CLIMB = [[6.12, upTo(-50) - 14], [6.15, upTo(-53)], [6.2, upTo(-75)], [6.25, upTo(-106)], [6.34, upTo(-106) + 50], [6.52, upTo(-106) + 155], [6.72, BASE], [6.8, BASE + 46], [6.9, BASE + 75], [7, BASE + 93]], climb = (p) => { let i = 0; while (i < CLIMB.length - 2 && p > CLIMB[i + 1][0]) i++; const [a, b] = [CLIMB[i], CLIMB[i + 1]]; return lerp(a[1], b[1], clamp((p - a[0]) / (b[0] - a[0]))); };
const SEA = pack((p) => dist(p, SODIUM) > 34 && dist(p, CHLORIDE) > 42 && !(p[0] > 676 && p[0] < 802 && p[1] > -92) && Math.abs(p[0] - 849) > 9 && COAT.every((a) => dist(p, polar(36, rad(a), CORNER)) > 13) && dist(p, [836, -73]) > 17 && dist(p, [812, -53]) > 12 && dist(p, [803, -67]) > 18, [662, WET + 12, 192, -WET - 26], 18.5, 21);
const nearest = (q, n) => [...SEA.keys()].sort((a, b) => dist(SEA[a], q) - dist(SEA[b], q)).slice(0, n), [NEXT] = nearest(polar(42, rad(SPOT), SODIUM), 1), SPLASH = nearest([752, WET + 16], 4); // the one that takes our place at the sodium when we leave, and the four that fall in with us

// ---- The way our atom goes: [p, x, y]
const Q = [911, -428], KEYS = [[2.9, ...P0], [3.26, ...P0], [3.5, ...ICED[OURS].to], [3.74, ICED[OURS].to[0] + 16, TOP + 6], [4, ICED[OURS].to[0] + 62, -566], [4.2, 92, -652], [4.35, 190, -622], [4.5, ...neck(170, 0)], [4.76, ...neck(310, 0.35)], [5, ...neck(424, 0.6)], [5.34, ...neck(NL - 6, 0.2)], [5.4, TIP[0] + 4, TIP[1] + 14], [5.6, TIP[0] + 5, WET + 8], [5.8, 770, -128], [6, ...polar(10.2, rad(SPOT), SODIUM)], [6.05, 801.5, -86], [6.1, 803.5, -67], ...CLIMB.slice(1, 8).map(([p, s]) => [p, ...up(INTO, s)]), [6.9, 892, -431], [7, ...Q], [7.24, 944, -400], [7.5, 984, -326], [7.76, 1048, -264], [8, 1108, -286], [8.2, 1100, -362], [8.5, 1112, -500], [8.78, 1146, -620], [9, ...LAND]];
const follow = (K, p) => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const [a, b, c, d] = [K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(K.length - 1, i + 2)]], h = c[0] - b[0], u = clamp((p - b[0]) / h), u2 = u * u, u3 = u2 * u; return range(b.length - 1, (n) => { const j = n + 1, m0 = ((c[j] - a[j]) / (c[0] - a[0] || 1)) * h, m1 = ((d[j] - b[j]) / (d[0] - b[0] || 1)) * h; return (2 * u3 - 3 * u2 + 1) * b[j] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[j] + (u3 - u2) * m1; }); }, track = (p) => follow(KEYS, p);
const TRAIL = range(621, (i) => ({ p: 2.9 + i * 0.01, at: track(2.9 + i * 0.01) }));

// ---- Its mate: a second water that goes up the mint ahead of ours. In the leaf both let go of their hydrogens and the two oxygens join. In the flame they part, and each takes two hydrogens from the wax
const PAIR = 18, waxAt = (y, t) => [WICK[0] - 6 + 5 * Math.sin(y * 0.055 + t * 0.25), y]; // where the column of wax gas stands at height y
const SPOTS = [[-9, 16], [-20, -14], [2, -25], [30, -21]].map((v) => add(Q, v)), kept = (i, t) => add(SPOTS[i], [wobble(t * 0.8 + i, 33) * 1.6, wobble(t * 0.7 + i, 34) * 1.6]); // where the leaf keeps the four hydrogens
const APART = [[7.7, ...add(track(7.7), polar(OO * A, rad(PAIR + 182)))], [7.86, 1058, -298], [8, 1050, -326], [8.2, 1062, -402], [8.5, 1092, -522], [8.78, 1130, -630], [9, LAND[0] - 16, LAND[1] + 4]];
const mateAt = (p) => (p >= 7.7 ? follow(APART, p) : lerpP(up(INTO, Math.max(upTo(-75) - 3, climb(p) + 27)), add(track(p), polar(lerp(26, OO * A, phase(p, 6.84, 6.99)), rad(PAIR + 182 * phase(p, 7.04, 7.7)))), phase(p, 6.72, 6.9)));
const T0 = SHEET[OURS].turn[0][1], IN = SPOT + 360 * Math.round((T0 + 750 - SPOT) / 360), ROLL = [[3.1, T0], [5.6, T0 + 750], [5.9, IN], [6.06, IN], [6.78, IN + 335], [7, IN + 335]]; // which way its two hydrogens point: at the sodium straight away from it, in the leaf behind it
const rolls = (p, t) => [p < 7.4 ? follow(ROLL, p)[0] + lerp(5 * wobble(t * 6, 6), lerp(12, 5, phase(p, 5.7, 5.95)) * wobble(t, 2), phase(p, 3.1, 3.3)) : 60 + (p - 8) * 120 + 6 * wobble(t, 3), p < 7.4 ? 40 + 243 * phase(p, 6.15, 6.78) + 14 * wobble(t * 0.7, 61) * (1 - phase(p, 6.6, 6.78)) : 95 + (p - 8) * 85 + 10 * wobble(t * 0.8, 62)];
/** The two oxygens (who: ours, then its mate) and four hydrogens. by: whose it is, u 0-1: how far it has gone from where it was to where it is going, on: near enough to be held. */
function company(p, t) {
  const who = [add(track(p), swayOf(t), phase(p, 5.86, 5.98) * (1 - phase(p, 6.01, 6.08))), mateAt(p)], turns = rolls(p, t), held = (i) => polar(OH * A, rad(turns[i >> 1] + (i % 2 ? WATER : -WATER)), who[i >> 1]);
  return { who, H: range(4, (i) => { const by = i >> 1, first = p < 7.4, u = first ? phase(p, 6.79 + 0.015 * i, 6.93 + 0.015 * i) : phase(p, 7.79 + 0.02 * i, 7.93 + 0.02 * i), at = first ? lerpP(held(i), kept(i, t), u) : lerpP(waxAt(by ? -262 : -236, t), held(i), u); return { at, by, u, on: dist(at, who[by]) < 10.3 }; }) };
}
/** The water the mint drinks, { i, s, at, size }: two that follow ours into the leaf, and a line of others that passes on up the stem. */
function sap(p, t) {
  const c = climb(p), front = clamp((p - 6.28) / 0.72) ** 2.4, all = length(OVER), out = [];
  if (p > 6.12) for (let j = 1; j < 3; j++) { const s = Math.min(BASE + (j < 2 ? 0.3 : 0.13) * dist(...LEAF), c - 25 * j); if (s > 0) out.push({ i: j + 40, s, at: up(INTO, s), size: 1 }); }
  if (front > 0) for (let i = 0; i < 9; i++) { const v = mod(i / 9 + t * 0.02, 1), s = (v - 1.06 * (1 - front)) * all; if (s > 0) out.push({ i, s, at: up(OVER, s), size: front < 1 ? smooth((1 - v) * 14) : 1 }); }
  return out;
}

const near = ([x, y, w, h]) => [P0[0] + x * A, P0[1] + y * A, w * A, h * A]; // a frame in the atom's own units, around the place it starts from
export default {
  flow: true, live: true, still: 2, cover: 0, thumb: 0,
  ask: "Everything you can touch is made of atoms. Chemistry is what happens when they trade or share electrons.",
  opening: { p: 0 },
  frame: near([-250, -168, 352, 276]), tall: near([-150, -226, 252, 330]),
  title: { room: [0.2, 0.09, 0.93, 0.98], tallRoom: [0.0, 0.08, 1, 0.68] },
  stops: [
    { say: "An oxygen atom, drawn as a ball cut open. Gold beads stand for its electrons. The outer layer has eight places. Two are empty, so it holds on to any atom that can fill them.", set: { p: 1 }, frame: near([-108, -78, 216, 172]), tall: near([-86, -112, 172, 224]), at: "l", room: [0.35, 0.05, 0.99, 1.05] },
    { stop: "Bonding", go: 0, say: "Two hydrogen atoms bring one electron each. Every pair in an overlap is shared, so both atoms count it. All the layers are full now, and the three hold together as water.", set: { p: 2 }, frame: near([-186, -112, 372, 278]), tall: near([-184, -150, 368, 350]), at: "l" },
    { say: "The hydrogen side of one water molecule pulls on the oxygen side of the next. In ice that pull locks them into rings of six, and each one stays in its place.", set: { p: 2.8 }, frame: [-184, -482, 182, 160], tall: [P0[0] - 52, P0[1] - 62, 104, 128], at: "l" },
    { stop: "Changing state", go: 1, say: "The whole piece of ice, in glass, over a lamp. Heat makes every molecule in it shake. (They are drawn millions of times too big.)", set: { p: 3 }, frame: [-196, -690, 392, 520], tall: [-190, -690, 380, 520], at: "l" },
    { say: "Shaken harder, they slip past each other, and the ice has melted. Shaken harder still, the fastest tear loose and fly off as steam.", set: { p: 4 }, frame: [-190, -640, 322, 250], tall: [-118, -690, 180, 250], at: "l" },
    { say: "The long glass neck is cool. There the molecules slow down, catch hold of each other again, and drip.", set: { p: 5 }, frame: [391, -522, 432, 270], tall: [408, -610, 330, 452], at: "l", room: [0, 0, 1, 1] },
    { stop: "Dissolving", go: 2, say: "The oxygen end of a water molecule is slightly negative, the hydrogen end slightly positive. One end pulls at the sodium in salt, the other at the chloride, and the salt comes apart.", set: { p: 6 }, frame: [716, -156, 152, 142], tall: [724, -164, 142, 158], at: "r" },
    { stop: "Reacting", go: 3, say: "Mint drinks the water. Its leaves use sunlight to pull off the hydrogen, and keep that to make sugar. The oxygen atoms pair up and leave, as the gas we breathe.", set: { p: 7 }, frame: [822, -500, 172, 132], tall: [838, -500, 142, 176], at: "r" },
    { say: "In a flame, hot molecules hit each other hard enough to come apart. Wax is carbon and hydrogen, and oxygen takes hold of both.", flood: "night", set: { p: 8 }, frame: [992, -372, 186, 196], tall: [1010, -386, 150, 200], at: "l" },
    { say: "Our atom leaves the flame with two hydrogens from the wax. On the cool glass it settles into a drop, and it is water again.", set: { p: 9 }, frame: [1050, -752, 176, 158], tall: [1098, -742, 118, 150], at: "r" },
    { say: "The atom never changed, only its partners.", size: "l", set: { p: 9 }, frame: [-230, -790, 1480, 822], tall: [560, -810, 690, 860], at: "tl", tallRoom: [0, 0.22, 1, 0.97] },
  ],
  draw(g, s, env) {
    const { look, view, t } = env, p = s.p, sees = (x0, y0, x1, y1) => view[2] > x0 && view[0] < x1 && view[3] > y0 && view[1] < y1, c = company(p, t), night = phase(p, 7.32, 7.62) * (1 - phase(p, 8.12, 8.45));
    if (p < 2.96) { if (p > 2.04) scene(g, env, p, c, sees, night); return opened(g, env, p); }
    if (night > 0) g.flood(look.night, { alpha: night });
    scene(g, env, p, c, sees, night);
  },
};

/** The first part: the atom by itself, opened, then joined by two hydrogens, then closed. */
function opened(g, env, p) {
  const { look } = env, gone = phase(p, 0.1, 0.85), flat = phase(p, 1.0, 1.28), pitch = lerp(48, 90, flat), turn = lerp(90, SHEET[OURS].turn[0][1], phase(p, 2.06, 2.38)), shut = phase(p, 2.06, 2.5), sh = 1 - phase(p, 2.02, 2.4), gap = 520 * (1 - phase(p, 1.28, 1.7)) ** 1.4;
  if (gone < 1) lid(g, look, "O", { at: add(P0, [((env.tall ? -62 : -148) - 130 * gone) * A, ((env.tall ? -124 : -66) - 300 * gone) * A]), k: A, pitch: -38, rot: -24 - 20 * gone });
  if (p < 1.28) atom(g, look, "O", { at: P0, k: A, pitch, turn, shadow: sh, places: [[29.75, 0], [74.75, 1], [-74.75, 0], [-29.75, 1], [105.25, 1], [150.25, 1], [209.75, 1], [254.75, 1]].map(([a, on]) => ({ a, on })) });
  else openMolecule(g, look, "water", { at: P0, k: A, turn, gap, open: 1 - shut, shadow: sh });
}

/** Everything on the table. */
function scene(g, env, p, c, sees, night) {
  const { look, view, t } = env, me = c.who[0], gas = p > 6.72 ? fire(p, t, c.who) : [], heat = phase(p, 3.1, 3.7), W = (at, turn, { alpha: a = 1, beside = 0, ...o } = {}) => mol(g, look, "water", { at: lerpP(aside(at, me), at, beside), turn, quiet: 1, ...o }, a), day = 1 - night;
  if (sees(-1e4, -30, 1e4, 60)) { table(g, look, 0, { deep: 46, back: 30 }); g.rect(env.view[0] - 2, 62.6, env.view[2] - env.view[0] + 4, 900, { fill: g.linear([0, 62], [0, 260], [[0, shade(look.wood, -0.5)], [1, shade(look.wood, -0.36)]]) }); }
  const trail = (a, b) => { const L = TRAIL.filter((q) => q.p > a && q.p < Math.min(b, p)).map((q) => q.at); if (L.length > 1) g.line(L, { stroke: look.oxygen, width: 2.6, dash: [0.1, 8], alpha: 0.85 }); };
  // ---- the retort over its lamp
  if (sees(-250, -720, 720, 40)) {
    const lit = lerp(0.5, 1, heat) * phase(p, 2.4, 2.9), inside = phase(p, 2.04, 2.4), front = lerp(-284, -545, phase(p, 3.12, 3.56)), lvl = Math.max(front, levelAt(p)); // front: how far up the ice has melted
    tripod(g, look, { at: [0, 0], w: 100, h: 318, part: "back" }); lamp(g, look, { at: [0, 0], s: 1.4, lit, burn: 96, t });
    glass(g, look, RETORT, { part: "back", fill: 0.3 * inside });
    if (front > -478) g.with({ alpha: inside, clip: BULB.wall }, () => { const top = through([[-180, -478], [-120, -494], [-60, -486], [-4, -498], [58, -487], [120, -495], [180, -480]], 6); g.poly([...top, [190, front + 2], [-190, front + 2]], { fill: g.linear([-120, -500], [120, -290], [[0, alpha(look.cream, 0.75)], [0.5, alpha(look.glass, 0.7)], [1, alpha(mix(look.glass, look.water, 0.35), 0.7)]]) }).line(top, { stroke: look.cream, width: 2 }); });
    if (p > 3.12) liquid(g, look, BULB, { level: lvl, t, calm: 1 - 0.9 * heat });
    if (heat > 0.6) for (let i = 0; i < 11; i++) { const u = mod(t * (0.32 + 0.2 * hash(i, 71)) + hash(i, 72), 1), y = lerp(-300, lvl + 4, u), x = (hash(i, 73) - 0.5) * 200 * Math.sqrt(1 - ((y - B[1]) / R) ** 2) + 5 * Math.sin(u * 9 + i), r = (3 + 8 * u) * (0.6 + 0.6 * hash(i, 74)); g.circle([x, y], r, { fill: alpha(look.glass, 0.55), stroke: look.cream, width: 1.3, alpha: phase(heat, 0.6, 1) * smooth(u * 8) }); }
    ICED.forEach((m, i) => {
      if (i === OURS) return; const melt = smooth((m.at[1] - front) / 45), came = m.from ? 1 - (1 - clamp((p - m.due) / 0.2)) ** 3 : 1; if (came <= 0) return;
      if (came < 1) return W(lerpP(m.from, m.at, came), [...m.turn, ["z", (hash(i, 76) * 2 - 1) * 170 * (1 - came)]], { beside: 1 });
      const rank = RANK.get(i), fly = rank > LEAVE ? 0 : clamp((p - 3.62 - 2.1 * rank) / 0.75); if (fly >= 1) return;
      const hot = 0.5 + 1.5 * clamp((p - 3) / 0.3), roam = (4 + 3 * heat) * melt, at = add(add(lerpP(m.at, m.to, melt), shiver(i, t, hot * (1 - melt))), [wobble(t * 1.3 + i, 2) * roam, wobble(t * 1.2 + i, 4) * roam]);
      const T = tumble(i, t, 1.4, 5), tilt = wobble(t * 6 + i, 6) * 5 * hot * (1 - melt); W(fly ? lerpP(at, steam(0.03 + 0.97 * fly, fair(rank * ICED.length), i, t, me), smooth(fly * 5)) : at, melt > 0 ? [...m.turn, ...T.map(([a, d]) => [a, (mod(d + 180, 360) - 180) * melt])] : [...m.turn, ["z", tilt]], { beside: Math.max(1 - melt, smooth(fly * 5)), alpha: smooth((1 - fly) * 14) });
    });
    if (heat > 0.5) { // steam: up from the water, over the shoulder and down the neck, where it settles on the lower wall
      const late = 1.06 * (1 - phase(p, 4.05, 4.95)); // the ones that keep the stream going rise out of the water one after another
      const film = range(23, (i) => 250 + (i * (NL - 250)) / 22), wetness = phase(p, 3.9, 4.6); if (wetness > 0) {
        g.poly([...film.map((q) => neck(q, 0.98)), ...[...film].reverse().map((q) => add(neck(q, 0.98), V, -(3 + 13 * smooth((q - 250) / 260)) * (0.86 + 0.2 * Math.sin(q * 0.07 - t * 1.6))))], { fill: alpha(look.water, 0.62), stroke: shade(look.water, 0.5), width: 1.2, alpha: wetness });
      }
      if (late < 1) for (let i = 0; i < 32; i++) {
        const v = mod(i / 32 + t * 0.022, 1), u = v - late, w = (u - 1 + FALL) / FALL; if (u <= 0) continue; const end = steam(Math.min(1, u / (1 - FALL)), fair(i), i + 200, t, me), T = tumble(i, t, 1.6, 8);
        if (w <= 0) { W(end, T, { beside: 1, alpha: smooth(u * 26) * (late > 0 ? smooth((1 - v) * 26) : 1) }); continue; }
        const q = [TIP[0] + 5, TIP[1] + 6 + 400 * Math.max(0, w - 0.35) ** 1.6], a = smooth((1 - w) * 9) * (1 - phase(p, 5.2, 5.3) * (1 - smooth((Math.abs(q[1] - me[1]) - 28) / 22))); // each one ends in a drop of its own, and makes room for ours
        drop(g, look, q, 11 * smooth(w * 3) * a, 1); W(lerpP(end, q, smooth(w * 5)), T, { beside: 1, alpha: a });
      }
    }
    trail(2.9, 5.37);
    glass(g, look, RETORT, { part: "front" }); cork(g, look, { at: [-52, -671], w: 21, h: 34, turn: -18 });
    tripod(g, look, { at: [0, 0], w: 100, h: 318, part: "front" });
  }
  // ---- the bell jar and what stands in it
  if (sees(560, -800, 1260, 40)) {
    if (day > 0.01) glass(g, look, JAR, { part: "back", fill: 0.34 * day });
    if (p > 6.15 && p < 7.4) { const a = phase(p, 6.15, 6.5) * (1 - phase(p, 7.1, 7.4)); g.with({ alpha: a, clip: JAR.wall }, () => { for (const [x, w] of [[676, 34], [734, 20], [776, 48], [846, 16]]) g.poly([[x, -790], [x + w, -790], [x + w + 330, -20], [x + 330, -20]], { fill: g.linear([0, -760], [0, -140], [[0, alpha(look.cream, 0.75)], [0.55, alpha(look.cream, 0.5)], [1, alpha(look.cream, 0)]]) }); }); }
    for (const m of gas) if (!m.front) cluster(g, look, m); // oxygen comes out from behind the leaf
    glass(g, look, CUP, { part: "back" }); liquid(g, look, CUP, { level: WET, t, strength: 0.55 });
    if (sees(640, -190, 880, 0)) salt(g, env, p, me, W);
    if (p > 5.06) splash(g, env, p, me);
    mint(g, env, p, c, W);
    trail(5.37, 7.62);
    glass(g, look, CUP, { part: "front" });
    const dark = phase(p, 7.55, 7.92) * (1 - phase(p, 8.08, 8.4)); // away from the candle the room goes dark, which also keeps the ground behind the words calm
    if (dark > 0) g.rect(view[0] - 2, view[1] - 2, 1014 - view[0], view[3] - view[1] + 4, { fill: g.linear([905, 0], [1010, 0], [[0, look.night], [1, alpha(look.night, 0)]]), alpha: dark });
    burning(g, env, p, c, night, gas);
    trail(7.62, 9.1);
    drops(g, env, p, W);
    if (day > 0.01) glass(g, look, JAR, { part: "front", alpha: lerp(0.4, 1, day) });
  }
  if (p >= 2.96) ours(g, env, p, c);
  // the neck comes in through a cork in the side of the jar. Our atom passes behind it
  if (sees(500, -500, 720, -330)) g.with({ at: neck(501), rot: Math.atan2(U[1], U[0]) }, () => { const h = half(501) + 8; g.rect(-19, -h - 5, 38, h * 2 + 10, { r: 4, fill: g.linear([0, -h], [0, h], [[0, shade(look.wood, 0.42)], [0.5, shade(look.wood, 0.16)], [1, shade(look.wood, -0.2)]]), stroke: look.edge, width: 1.3 }); for (let i = 0; i < 9; i++) g.ellipse([hash(i, 31) * 30 - 15, (hash(i, 32) - 0.5) * h * 1.8], 1.8, 1.1, { fill: shade(look.wood, -0.4), alpha: 0.6 }); });
}
/** One molecule at the film's scale. size 0-1 is how far it has come in; it grows and shrinks instead of turning to glass. */
const mol = (g, look, kind, o, size = 1) => size > 0.12 && molecule(g, look, kind, { k: A * (0.35 + 0.65 * smooth((size - 0.12) / 0.6)), ...o }), aside = (q, me, r = 21) => { const d = dist(q, me); return d > r * 2.4 ? q : add(me, d < 0.01 ? [0, 1] : unit(sub(q, me)), d + r * Math.exp(-((d / r) ** 2))); };

/** A falling drop: round below, drawn to a point above. */
const drop = (g, look, at, r, a) => r > 0.5 && g.poly([...range(25, (i) => polar(r, rad(-35 + (i / 24) * 250), at)), ...cubic(polar(r, rad(215), at), add(at, [-r * 0.42, -r * 1.1]), add(at, [-r * 0.08, -r * 1.5]), add(at, [0, -r * 1.85]), 8), ...cubic(add(at, [0, -r * 1.85]), add(at, [r * 0.08, -r * 1.5]), add(at, [r * 0.42, -r * 1.1]), polar(r, rad(-35), at), 8)], { fill: alpha(look.water, 0.55), stroke: shade(look.water, -0.3), width: 1.4, alpha: a });
/** Our atom and its mate, each with the hydrogens it holds just now. Ours keeps its full color. */
function ours(g, env, p, { who, H }) {
  const { look } = env, small = phase(100 * A / g.px, 13, 6), quiet = lerp(lerp(1, 0.4, phase(p, 6.12, 6.4)), 1, phase(p, 8.4, 8.9)); if (small > 0) g.circle(who[0], 15 * g.px, { stroke: look.oxygen, width: 2, alpha: small });
  const group = (heads, quiet, own) => { const at = who[heads[0]], put = (el, q) => ({ el, p: [(q[0] - at[0]) / A, (q[1] - at[1]) / A, 0] }), atoms = heads.map((h) => put("O", who[h])), bonds = heads.length > 1 ? [[0, 1]] : []; for (const h of H) if (h.on && heads.includes(h.by)) { bonds.push([heads.indexOf(h.by), atoms.length]); atoms.push(put("H", h.at)); } molecule(g, look, { atoms, bonds }, { at, k: A, quiet, own }); };
  if (dist(...who) < 12) group([0, 1], quiet, 0); else { group([1], quiet); group([0], 0); }
}

/** The drop our molecule falls in. The four that share it fly out from behind the cork to join it, and stay in the water where it lands. */
function splash(g, env, p, me) {
  const { look, t } = env, a = phase(p, 5.31, 5.4), under = phase(p, 5.56, 5.7), x = lerp(me[0], TIP[0] + 5, phase(p, 5.4, 5.5)), ring = phase(p, 5.57, 5.82);
  if (under < 1) g.with({ clip: [[600, -460], [900, -460], [900, WET], [600, WET]] }, () => drop(g, look, [x, me[1] + 80 * under], 30 * a, 1));
  if (ring > 0 && ring < 1) for (const r of [6 + 40 * ring, 3 + 22 * ring]) g.ellipse([x, WET], r, r * 0.15, { stroke: look.cream, width: 2, alpha: 1 - ring });
  [[1, 19], [15, 8], [-17, 4], [2, -21]].forEach((v, i) => { const q = SEA[SPLASH[[3, 1, 0, 2][i]]], come = clamp((p - 5.06 - 0.035 * i) / 0.32), u = phase(p, 5.56 + 0.02 * i, 5.8 + 0.02 * i), way = come < 1 ? along([neck(501), neck(540, -0.32), neck(NL - 6, -0.3), add([x, me[1]], v)], come).p : lerpP(add([x, me[1]], v), add(q, [wobble(t * 0.7 + i, 14) * 4, wobble(t * 0.6 + i, 15) * 4]), u); if (come > 0) mol(g, look, "water", { at: aside(way, me, lerp(12, 21, u)), turn: tumble(i, t, 0.8, 41), quiet: 1 }); });
}

/** The crystal at the bottom of the tumbler, one sodium ion coming away in a coat of water, and the rest of the water. */
function salt(g, env, p, me, W) {
  const { look, t } = env, off = phase(p, 5.62, 5.97), big = 67 * A / g.px > 9, [nx, , nz] = BLOCK.n, w = space(g, { yaw: BLOCK.yaw, pitch: BLOCK.pitch, at: BLOCK.at, scale: A });
  const gone = (x, y, z) => (z === nz - 1 && (x > nx - 2 || (x === nx - 2 && y === 0) || x === 0)) || (z === nz - 2 && x === nx - 1 && y === 0);
  roots(g, look); g.shadow([744, -6], 74, 7, 0.4);
  const ion = lerpP(CORNER, SODIUM, off), c = add(ion, swayOf(t), off), d = add(CHLORIDE, [wobble(t * 0.4, 18) * 3, wobble(t * 0.4, 19) * 3]), take = phase(p, 6.14, 6.42), facing = SPOT + 5 * wobble(t * 0.8, 22);
  SEA.forEach((q, i) => { if (SPLASH.includes(i)) return; const at = add(q, [wobble(t * 0.7 + i, 14) * 4, wobble(t * 0.6 + i, 15) * 4]), T = tumble(i, t, 0.5, 21); if (i !== NEXT) return W(at, T); W(lerpP(at, polar(10.2, rad(facing), c), take), [["z", facing * take], ...T.map(([k, a]) => [k, (mod(a + 180, 360) - 180) * (1 - take)])], { quiet: 1 - 0.45 * take }); });
  for (const m of sap(p, t)) if (m.s < FLIP) W(m.at, tumble(m.i, t, 0.4, 37), { alpha: m.size });
  saltBlock(w, look, { n: BLOCK.n, k: A, gone, sign: big }).done();
  COAT.forEach((a, i) => { const b = a + 5 * wobble(t * 0.8 + i + 1, 22); W(add(c, polar(10.2 + 26 * (1 - phase(p, 5.6 + i * 0.05, 5.85 + i * 0.05)), rad(b))), [["z", b + 8 * wobble(t + i, 23)]], { quiet: 0.55, beside: 1 }); });
  ball(g, look, "Na+", c, A, { sign: big });
  COATED.forEach((a, i) => { const b = a + 5 * wobble(t * 0.7 + i, 24); W(add(d, polar(19.6, rad(b))), [["z", b + 180 - 52.25]]); }); ball(g, look, "Cl-", d, A, { sign: big });
}

/** White roots, as mint grows them in a glass of water. */
function roots(g, look) {
  const pale = mix(look.cream, look.leaf, 0.1), thread = (r, w) => { const side = (s) => r.map((q, i) => add(q, perp(unit(sub(r[Math.min(i + 1, r.length - 1)], r[Math.max(i - 1, 0)]))), s * lerp(w, 0.7, i / (r.length - 1)))); g.poly([...side(1), ...side(-1).reverse()], { fill: pale, stroke: look.edge, width: 1 }); };
  ROOTS.forEach((r, n) => { for (const [i, x] of [0.36, 0.52, 0.66, 0.8, 0.9].entries()) { const { p: q, dir } = along(r, x), a = Math.atan2(dir[1], dir[0]) + ((i + n) % 2 ? 0.95 : -0.95), l = (13 - 7 * x) * (0.8 + 0.5 * hash(i, n + 80)); thread(through([q, polar(l * 0.55, a, q), add(polar(l, a, q), [0, l * 0.16])], 5), 1); } thread(r, n ? 1.7 : 2.3); });
}

/** A sprig of mint. One leaf is big enough to look into: water comes in along its rib, the hydrogen stays and the oxygen leaves in pairs. */
function mint(g, env, p, { H }, W) {
  const { look, t } = env, c = look.leaf, stem = STALK, sips = sap(p, t).filter((m) => m.s >= FLIP), drink = (m) => W(m.at, tumble(m.i, t, 0.4, 37), { quiet: lerp(1, 0.45, smooth((m.s - FLIP) / 60)), alpha: m.size });
  const leaf = (base, tip, wide, tone, big) => { const L = dist(base, tip), at = onLeaf(base, tip), hw = (x) => wide * Math.sin(Math.PI * clamp(x) ** 0.78) ** 0.85, teeth = 15, edge = (s) => range(teeth * 4 + 1, (i) => { const x = i / (teeth * 4), f = (x * teeth) % 1; return at(x, s * hw(x) * (1 + 0.075 * (f - 0.5) * (x > 0.06 ? 1 : 0))); }), rib = range(21, (i) => at(i / 20, 0)), up = edge(-1), down = edge(1);
    g.poly([...rib, ...[...up].reverse()], { fill: shade(c, tone + 0.13) }).poly([...rib, ...[...down].reverse()], { fill: shade(c, tone - 0.08) });
    const veins = range(7, (i) => 0.1 + i * 0.115).flatMap((x) => [-1, 1].map((s) => range(9, (j) => { const v = j / 8; return at(x + 0.13 * v, s * hw(x + 0.13 * v) * 0.93 * v ** 1.12); }))); g.line(veins, { stroke: shade(c, tone - 0.38), width: big ? 2.4 : 1.1, alpha: 0.7 }); if (big) g.line(veins.map((v) => v.map((q) => add(q, [0.5, 0.7]))), { stroke: shade(c, tone + 0.38), width: 1.2, alpha: 0.6 });
    g.poly([...up, ...[...down].reverse()], { stroke: look.edge, width: 1.3 }).line(rib, { stroke: shade(c, tone - 0.3), thick: L * 0.022 }).line(rib, { stroke: shade(c, tone + 0.45), thick: L * 0.012 }); return { at, hw }; };
  for (const [b, e, w, tone] of [[[842, -545], [922, -600], 23, -0.12], [[842, -545], [772, -604], 22, -0.02], [[830, -458], [742, -500], 27, -0.1], [[832, -330], [900, -330], 17, -0.14], [[834, -310], [768, -335], 18, -0.04]]) leaf(b, e, w, tone);
  g.line(stem, { stroke: look.edge, thick: 9 + 2.2 * g.px }).line(stem, { stroke: shade(c, -0.02), thick: 9 }).line(stem.map((q) => add(q, [2.7, 0])), { stroke: shade(c, -0.24), thick: 3.2 }).line(stem.map((q) => add(q, [-1.9, 0])), { stroke: shade(c, 0.45), thick: 1.5, alpha: 0.85 }).line(stem.map((q) => add(q, [0.5, 0])), { stroke: shade(c, -0.3), width: 0.9, alpha: 0.6 });
  g.ellipse([STEM[0][0] + 0.2, STEM[0][1] + 2], 4.4, 1.9, { fill: shade(c, 0.5), stroke: look.edge, width: 1.1 }, -0.35);
  for (const m of sips) if (m.at[1] < -556) drink(m); // the top leaves hide where they go
  for (const [a, b, w, tone] of [[[848, -608], [884, -662], 16, 0.05], [[848, -608], [812, -660], 16, 0.12], [[848, -606], [850, -676], 13, 0.2]]) leaf(a, b, w, tone);
  leaf(...LEAF, 45, 0, true); for (const m of sips) if (m.at[1] >= -556) drink(m);
  if (p > 6.79) H.forEach((h, i) => { if (p >= 7.4 || !h.on) ball(g, look, "H", p < 7.4 ? h.at : kept(i, t), A); });
}

/** The air in the jar and the flame. Wax rises out of the melted pool, five carbons and twelve hydrogens to a molecule, and eight oxygen molecules take each one apart from the top: five carry off a carbon each, and
 * three split so that each half can take two hydrogens. So 5 CO2 and 6 H2O leave at the top, no atom is lost, and none changes size. Oxygen comes from the leaf, straight across (lane 0) or round the far side (lane 1). */
const AIR = [route([[925, -436], [947, -392], [966, -346], [994, -308], [1030, -290], [1066, -292]]), route([[940, -450], [1000, -545], [1100, -600], [1196, -500], [1192, -350], [1150, -262], [1112, -254], [1090, -280]])];
const WAX = chain(5), EACH = 13.2, TAKES = [[5, 6, 7, 8], [], [9, 10, 11, 12], [], [], [13, 14, 15, 16], [], []], HEAD = [0, 0, 1, 1, 2, 3, 3, 4], LANE = [0, 1, 0, 0, 1, 0, 1, 0], BEAT = WAX.atoms.map((a, i) => (i < 5 ? [1, 3, 4, 6, 7][i] : TAKES.findIndex((h) => h.includes(i)))); // beat by beat: the hydrogens taken (none means the carbon goes), which carbon is on top, the lane the oxygen comes by
const due = (n, e) => EACH * (n + 1.853 + e / 8), lerp3 = (a, b, u) => a.map((v, i) => lerp(v, b[i], u)); // when beat e of wax molecule n happens, in seconds
const waxAtom = (n, i, t) => { const y = -157 - 58 * (t / EACH - n), [x0, y0, z0] = WAX.atoms[i].p.map((v) => v * A), a = rad(30 * wobble(t * 0.6 + n, 52)), b = rad(80 + 16 * wobble(t * 0.4 + n, 53)), x = x0 * Math.cos(a) + z0 * Math.sin(a); return [waxAt(y, t)[0] + x * Math.cos(b) - y0 * Math.sin(b), y + x * Math.sin(b) + y0 * Math.cos(b), z0 * Math.cos(a) - x0 * Math.sin(a)]; };
function fire(p, t, keep) { // beside the leaf the hot gas leans off the page, clear of the words, and straightens as the flame comes into view
  const late = 1.06 * (1 - phase(p, 6.72, 7)), bend = 1.5 * (1 - phase(p, 7.4, 7.78)), low = 150 * (1 - phase(p, 6.88, 6.99)), out = [], now = t / EACH;
  for (let n = Math.floor(now - 4.2); n <= now + 0.9; n++) {
    const left = WAX.atoms.flatMap((a, i) => (t < due(n, BEAT[i]) ? [i] : [])); if (now > n && left.length && p > 6.95) out.push({ front: 1, wax: 1, quiet: 0, atoms: left.map((i) => ({ el: WAX.atoms[i].el, q: waxAtom(n, i, t) })), bonds: WAX.bonds.filter(([a, b]) => left.includes(a) && left.includes(b)).map((b) => b.map((i) => left.indexOf(i))) });
    TAKES.forEach((heads, e) => {
      const T = due(n, e), s = t - T, id = n * 8 + e, sign = id % 2 ? 1 : -1, turn = 0.9 * s * sign, lean = 0.7 * Math.sin(0.8 * s), axis = [Math.cos(turn) * Math.cos(lean), Math.sin(turn) * Math.cos(lean), Math.sin(lean)], on = add(waxAtom(n, HEAD[e], t), [0, -12]); // s: seconds since the oxygen arrived
      if (s < 0) { const u = 1 + s * (LANE[e] ? 0.03 : 0.045) - late; if (u <= 0) return; const q = AIR[LANE[e]](u), home = smooth((u - 0.82) / 0.18), c = lerpP(add(add(q.p, perp(q.dir), (fair(id) * 2 - 1) * 24 * Math.sin(Math.PI * u)), [0, 3 * wobble(t * 0.8 + id, 56)]), on, home); out.push({ front: u > 0.74, c, free: smooth((u - (LANE[e] ? 0.5 : 0)) / 0.08) * (1 - smooth((u - 0.72) / 0.2)), quiet: 0.3 * (1 - home), atoms: [1, -1].map((k) => ({ el: "O", q: [c[0] + (k * axis[0] * OO * A) / 2, c[1] + (k * axis[1] * OO * A) / 2, (k * axis[2] * OO * A) / 2] })), bonds: [[0, 1]] }); return; }
      const S = waxAtom(n, HEAD[e], T), u = smooth(s / 0.6), go = (k) => { const rise = 24.5 * s - 19 * (1 - Math.exp(-s)) + k * 6 * smooth(s / 3), w = (((((id * 5 + k * 3) % 12) + 12) % 12) / 11 - 0.5) * 170 * (rise / 350) ** 2, e = Math.max(0, rise - 45); return [S[0] + w + (bend * e * e) / (e + 25) + 5 * wobble(t + id + k, 59) * smooth(s / 2), S[1] - rise + low, 0]; }, more = (c, atoms, bonds) => { const size = smooth((c[1] + 660) / 26); if (size > 0.12 && p > 6.95) out.push({ front: 1, c, free: smooth((s - 0.6) / 1.4) * size, quiet: 0.25 * smooth(s / 2), size, atoms, bonds }); };
      if (s > 17) return; if (!heads.length) { const c = go(0); more(c, [{ el: "C", q: lerp3(waxAtom(n, HEAD[e], t), c, u) }, ...[1, -1].map((k) => ({ el: "O", q: lerp3([on[0] + (k * OO * A) / 2, on[1], 0], c.map((v, j) => v + k * axis[j] * CO * A), u) }))], [[0, 1], [0, 2], [1, 2]]); return; }
      const byX = [...heads].sort((a, b) => waxAtom(n, b, T)[0] - waxAtom(n, a, T)[0]); [1, -1].forEach((k) => { const c = add(go(k), [k * lerp((OO * A) / 2, 10, u), -12]), a = 90 + k * 40 * s; more(c, [{ el: "O", q: [...c, 0] }, ...(k > 0 ? byX.slice(0, 2) : byX.slice(2)).map((h, j) => ({ el: "H", q: lerp3(waxAtom(n, h, t), [...polar(OH * A, rad(a + (j === (k > 0 ? 0 : 1) ? -WATER : WATER)), c), 0], smooth(s / 0.7)) }))], [[0, 1], [0, 2]]); });
    });
  }
  const loose = out.filter((m) => m.c), at = spaced(loose.map((m) => m.c), loose.map((m) => m.free), keep, 23); loose.forEach((m, i) => { m.move = sub(at[i], m.c); }); return out;
}
/** Draws one of them: atoms by their places in the scene. */
const cluster = (g, look, { atoms, bonds, quiet, move = [0, 0], size = 1 }) => { const o = atoms[0].q; molecule(g, look, { atoms: atoms.map(({ el, q }) => ({ el, p: q.map((v, j) => (v - (j < 2 ? o[j] : 0)) / A) })), bonds }, { at: add(o, move), k: A * (0.35 + 0.65 * size), quiet }); };
/** In a gas no two molecules stay side by side: moves points about r apart, and away from the ones in keep, which stay put. Two that cross slip past each other without a jump. */
const spaced = (pts, free, keep, r) => pts.map((a, i) => { let m = a; const push = (b, k) => { const d = dist(a, b); if (d > 0 && d < r) m = add(m, unit(sub(a, b)), (r - d) * k * free[i] * (1 - Math.exp(-((d / 9) ** 2)))); }; if (free[i] > 0) { pts.forEach((b, j) => j !== i && push(b, 0.7 * free[j])); keep.forEach((b) => push(b, 1)); } return m; });

/** The candle, lit when the oxygen gets to it, and what goes on in its flame. Some of the wax's hydrogen goes to our atom and its mate. */
function burning(g, env, p, { H }, night, gas) {
  const { look, t } = env, loose = (far) => p >= 7.4 && H.forEach((h) => { if (h.u > 0 && !h.on && h.u > 0.5 === far) ball(g, look, "H", h.at, A); }); candle(g, look, { at: [WICK[0], 0], w: 34, h: 190, burn: 158, t, glow: night, lit: phase(p, 6.88, 6.98) });
  loose(false); const from = waxAt(-187, t)[0], lip = (a) => range(13, (i) => [from + 14 * Math.cos(a + (i / 12) * Math.PI), -187 + 2.8 * Math.sin(a + (i / 12) * Math.PI)]), wet = { stroke: shade(look.wax, -0.45), width: 1.4, alpha: phase(p, 6.88, 6.98) }; // the ring in the melted wax where it rises
  g.line(lip(Math.PI), wet).with({ clip: [[1000, -400], [1170, -400], [1170, -187], ...lip(0), [1000, -187]] }, () => { for (const m of gas) if (m.wax) cluster(g, look, m); }).line(lip(0), wet); for (const m of gas) if (m.front && !m.wax) cluster(g, look, m); loose(true);
}

/** Where the new water settles, inside the cool dome. */
function drops(g, env, p, W) {
  const { look, t } = env; if (p < 7.3) return; // there before the camera gets to them
  // each drop follows the curve of the glass and sags a little downhill. The big one is ours
  for (const [deg, r] of [[-70, 8], [-62, 15], [-53, 10], [-37, 50], [-20, 13], [-13, 8], [-6, 14], [1, 9]]) {
    const at = (u, k = 1) => { const a = rad(deg) + (u * r) / 300, q = [905 + 328 * Math.cos(a), -496 + 262 * Math.sin(a)], n = unit([-Math.cos(a) / 328, -Math.sin(a) / 262]); return add(q, n, k * r * 0.86 * Math.max(0, 1 - Math.abs(u) ** 2.3) ** 0.62 * (1 + 0.16 * u)); }, U = range(49, (j) => Math.sin((j / 48 - 0.5) * Math.PI));
    g.poly([...U.map((u) => at(u)), ...[...U].reverse().map((u) => at(u, 0))], { fill: g.linear(at(0, 0), at(0), [[0, alpha(look.water, 0.42)], [1, alpha(look.water, 0.72)]]), stroke: shade(look.water, -0.35), width: 1.2 }).line(range(13, (j) => (r > 30 ? at(0.3 + 0.36 * (j / 12), 0.8) : at(-0.72 + 0.4 * (j / 12), 0.76))), { stroke: look.cream, thick: Math.min(1.6, r * 0.07), cap: "round", alpha: 0.9 });
  }
  for (let i = 0; i < 2; i++) W(add(LAND, [[8, 17], [-9, 23]][i]), tumble(i, t, 0.4, 64));
}
