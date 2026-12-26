// Objects shared by the Language drawings.
import { P, TAU, add, along, clamp, cubic, dist, hash, hit, lerp, length, perp, polar, rad, range, ring, smooth, sub, through, turn, unit } from "../../engine/math.mjs";
import { SERIF } from "../../engine/draw.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

// ---- 1. Speech: the sounds of a word, how long each lasts, how loud it is, and what the mouth does
/**
 * A pose of the mouth, in the units of the head (2 = 1 mm). REST is the neutral one, SOUNDS has about 35 more.
 * jaw: 0..1 how far it drops. lip: the gap between the lips. round: 0..1 pushed forward. tuck: 0..1 lower lip under the teeth.
 * bx, by: middle of the tongue's round body. tx, ty: its tip. velum: 0 shuts off the nose, 1 opens it. voice: 0..1 the folds buzz.
 */
export const REST = { jaw: 0.14, lip: 9, round: 0, bx: 106, by: 28, tx: 28, ty: 15, velum: 0, voice: 1, tuck: 0 };
const V = (loud, long, o) => ({ kind: "vowel", loud, long, ...REST, ...o }), C = (loud, long, o) => ({ kind: "consonant", loud, long, ...REST, ...o });
export const SOUNDS = {
  ee: V(0.86, 0.17, { bx: 80, by: 13, jaw: 0.12, lip: 12 }), i: V(0.84, 0.1, { bx: 88, by: 19, jaw: 0.2, lip: 14 }), e: V(0.92, 0.12, { bx: 92, by: 29, jaw: 0.45, lip: 22 }), a: V(1, 0.16, { bx: 102, by: 42, jaw: 0.8, lip: 34, ty: 30 }),
  ah: V(1, 0.18, { bx: 130, by: 46, jaw: 0.92, lip: 36, tx: 36, ty: 34 }), aw: V(0.95, 0.18, { bx: 130, by: 34, jaw: 0.6, lip: 22, round: 0.7, tx: 38, ty: 28 }), oo: V(0.82, 0.19, { bx: 127, by: 14, jaw: 0.24, lip: 9, round: 1, tx: 44, ty: 20 }), o: V(0.92, 0.12, { bx: 128, by: 26, jaw: 0.45, lip: 15, round: 0.85, tx: 42, ty: 25 }),
  u: V(0.8, 0.1, { bx: 118, by: 20, jaw: 0.3, lip: 13, round: 0.6, tx: 38, ty: 18 }), uh: V(0.62, 0.07, { bx: 108, by: 26, jaw: 0.3, lip: 16 }), er: V(0.88, 0.2, { bx: 106, by: 24, jaw: 0.28, lip: 14, round: 0.25, tx: 42, ty: -2 }),
  m: C(0.34, 0.09, { lip: 0, velum: 1, jaw: 0.1 }), n: C(0.34, 0.08, { tx: 24, ty: -15, velum: 1, by: 24 }), ng: C(0.32, 0.09, { bx: 128, by: 2, velum: 1, jaw: 0.2, lip: 14 }),
  p: C(0.03, 0.1, { lip: 0, voice: 0 }), b: C(0.12, 0.08, { lip: 0 }), t: C(0.03, 0.1, { tx: 23, ty: -16, voice: 0, by: 24 }), d: C(0.12, 0.07, { tx: 23, ty: -16, by: 24 }), k: C(0.03, 0.1, { bx: 128, by: 1, voice: 0, jaw: 0.2 }), g: C(0.12, 0.08, { bx: 128, by: 1, jaw: 0.2 }),
  f: C(0.16, 0.1, { tuck: 1, lip: 1.5, voice: 0 }), v: C(0.26, 0.07, { tuck: 1, lip: 1.5 }), th: C(0.24, 0.06, { tx: 8, ty: 3, lip: 13, jaw: 0.18 }), thin: C(0.14, 0.1, { tx: 8, ty: 3, lip: 13, jaw: 0.18, voice: 0 }), s: C(0.24, 0.12, { tx: 21, ty: -9, by: 24, voice: 0, lip: 11, jaw: 0.06 }), z: C(0.3, 0.1, { tx: 21, ty: -9, by: 24, lip: 11, jaw: 0.06 }),
  sh: C(0.26, 0.12, { tx: 36, ty: -20, bx: 92, by: 18, voice: 0, round: 0.6, lip: 13, jaw: 0.08 }), h: C(0.12, 0.07, { voice: 0, jaw: 0.4, lip: 20 }), l: C(0.44, 0.08, { tx: 24, ty: -15, bx: 114, by: 30 }), r: C(0.44, 0.08, { tx: 46, ty: -18, by: 28, round: 0.5, lip: 11 }), w: C(0.4, 0.07, { bx: 127, by: 11, round: 1, lip: 5, jaw: 0.14 }), y: C(0.44, 0.06, { bx: 78, by: 9 }),
  hush: { kind: "rest", loud: 0, long: 0.6, ...REST, voice: 0, lip: 2, jaw: 0.04 },
};

/**
 * utter([["moon", "m oo n"], ["light", "l a i t", 0.8]])  one entry per syllable: its text, its sounds (keys of SOUNDS), and its stress (1 is normal, 1.4 is stressed).
 * Gives { total, sounds, syllables, loud(t), pose(t), voice(t) }. Times are seconds at a normal speaking pace; slow them down where you use them.
 */
export function utter(list, { rest = 0 } = {}) {
  const sounds = [], syllables = []; let t = 0;
  for (const [text, keys, stress = 1] of list) { const a = t; let peak = a; for (const key of keys.split(" ")) { const S = SOUNDS[key], long = S.long * (S.kind === "vowel" ? stress : 1); sounds.push({ ...S, key, a: t, b: t + long, syl: syllables.length, loud: S.kind === "vowel" ? Math.min(1.15, S.loud * (0.55 + 0.45 * stress)) : S.loud }); if (S.kind === "vowel" && S.loud * long > (SOUNDS[sounds.find((q) => q.a === peak)?.key]?.loud ?? 0) * 0.01) peak = t + long / 2; t += long; } syllables.push({ text, a, b: t, peak }); }
  if (rest) { sounds.push({ ...SOUNDS.hush, key: "hush", a: t, b: t + rest, syl: -1 }); t += rest; }
  const total = t, at = (q, hold) => { q = ((q % total) + total) % total; let i = sounds.findIndex((x) => q < x.b); if (i < 0) i = sounds.length - 1; const S = sounds[i], m = (S.a + S.b) / 2, n = sounds.length, j = q < m ? (i + n - 1) % n : (i + 1) % n, N = sounds[j], half = (S.b - S.a) / 2, away = Math.abs(q - m) / half; return [S, N, 0.5 * smooth((away - hold) / (1 - hold))]; };
  return { total, sounds, syllables, loud: (q) => { const [a, b, u] = at(q, 0.1); return lerp(a.loud, b.loud, u); }, voice: (q) => { const [a, b, u] = at(q, 0.5); return lerp(a.voice, b.voice, u); }, pose: (q) => { const [a, b, u] = at(q, 0.3), o = {}; for (const k in REST) o[k] = lerp(a[k], b[k], u); return o; } };
}
/** mouthAt(a, b, u)  the pose a share u of the way from sound a to sound b, given as keys: mouthAt("ee", "ah", 0.5). */
export const mouthAt = (a, b, u) => Object.fromEntries(Object.keys(REST).map((k) => [k, lerp(SOUNDS[a][k], SOUNDS[b][k], clamp(u))]));
/** The sentence the field page follows. */
export const SENTENCE = [["The", "th uh", 0.8], ["moon", "m oo n", 1.25], ["light", "l a i t", 0.9], ["woke", "w o u k", 1.05], ["the", "th uh", 0.8], ["birds", "b er d z", 1.25]];

// ---- 2. The head, cut in half, facing left. Two units are one millimeter; 0,0 is where the lips meet.
const HINGE = [186, -88], jawTurn = (p, k) => turn(p, -rad(13) * k, HINGE);
const ROOF = [[2, -4], [14, -9], [27, -19], [44, -34], [70, -43], [100, -46], [126, -43]]; // gum ridge and hard palate, seen from below
const velum = (k) => ({ under: [[126, -43], [142, -43], lerpP([160, -44], [152, -24], k), lerpP([172, -34], [160, 0], k), lerpP([173, -14], [162, 20], k)], over: [lerpP([179, -20], [169, 19], k), lerpP([179, -44], [168, -6], k), lerpP([166, -56], [160, -30], k), [142, -56], [126, -55]] });
const lerpP = (a, b, t) => P(a, b, clamp(t));
const WALL = [[182, -62], [185, -40], [186, 0], [186, 60], [184, 110], [176, 150], [167, 178]]; // back of the throat, down to the folds
const FRONT = [[133, 178], [134, 160], [140, 142], [146, 120]]; // front of the voice box
const smoothRoof = through(ROOF, 6);
/**
 * tract(pose)  the inside of the mouth as geometry, for labels, arrows and grips. Outlines: roof, tongue, lipU, lipL. Points: tip, teeth, chin.
 * way: the breath's path from the folds to the lips, as stations { p, room, out, in }. room is the gap there, and under 1.8 the breath is stopped.
 */
export function tract(o = {}) {
  const s = { ...REST, ...o }, vel = velum(s.velum), under = through(vel.under, 6), roof = [...smoothRoof.slice(0, -1), ...under], R = 46, c = [s.bx, s.by], tip = [s.tx, s.ty];
  const roofAt = (x) => { for (let i = 1; i < roof.length; i++) if (roof[i][0] >= x && roof[i - 1][0] <= x) return lerp(roof[i - 1][1], roof[i][1], (x - roof[i - 1][0]) / (roof[i][0] - roof[i - 1][0] || 1)); return -40; };
  // the tongue: a round body, a blade that reaches for the tip, and a root tied to the bone in the neck
  const a0 = rad(28), a1 = -Math.PI * 0.80, body = range(9, (i) => polar(R, lerp(a0, a1, i / 8), c)), last = body.at(-1), blade = [lerp(last[0], tip[0] + 10, 0.55), lerp(last[1], tip[1], 0.55) - 2];
  const floor = [[52, 44], [30, 34]].map((p) => jawTurn(p, s.jaw)), chinIn = jawTurn([34, 62], s.jaw), curl = [tip[0] + 7, tip[1] + 9];
  const spine = [[150, 118], [156, 96], ...body, blade, tip, curl, P(curl, floor[0], 0.62), floor[0], chinIn, [92, 100], [128, 116]];
  const tongue = through(spine, 5, true).map(([x, y]) => [Math.min(x, 180), x < 176 && y < 24 ? Math.max(y, roofAt(clamp(x, 3, 172)) + 0.8) : y]);
  // lips
  const push = 13 * s.round, L = Math.max(0, s.lip), teeth = jawTurn([9, 3], s.jaw), chin = jawTurn([-7, 58], s.jaw), tk = s.tuck * 9, base = [5, L + 30];
  const upper = [[-1, -37], [-9 - push * 0.7, -25], [-14 - push, -14], [-12 - push, -4], [-4 - push * 0.8, -0.5], [5, -5], [9, -20], [8, -34]], lower = [[7, L + 5], [-3 - push * 0.8 + tk, L + 0.5], [-10 - push + tk, L + 5], [-11 - push + tk * 0.8, L + 14], [-5 - push * 0.4, L + 25], base, [10, L + 22]];
  const lipU = through(upper, 5, true), lipL = through(lower, 5, true);
  // stations: straight cuts across the airway, from the folds to the lips
  const inner = [...FRONT, ...tongue], ends = [], O = [118, 40];
  const cast = (from, d) => { let best = null; for (let i = 1; i < tongue.length; i++) { const h = hit(from, d, tongue[i - 1], tongue[i]); if (h && (!best || h.t < best.t)) best = h; } return best?.p; };
  for (let y = 178; y > 44; y -= 12) { const w = wallAt(y), f = cast([w, y], [-1, 0]); ends.push([[w, y], [Math.max(y > 120 ? frontAt(y) : 0, f?.[0] ?? frontAt(y)), y]]); }
  for (let a = 0; a >= -82; a -= 9) { const d = [Math.cos(rad(a)), Math.sin(rad(a))], far = add(O, d, 160); let out = null; for (const line of [WALLUP, roof]) for (let i = 1; i < line.length; i++) { const h = hit(O, d, line[i - 1], line[i]); if (h && (!out || h.t < out.t)) out = h; } const p = out?.p ?? far, f = cast(add(p, d, -0.4), [-d[0], -d[1]]); ends.push([p, f && dist(f, p) < 90 ? f : add(p, d, -20)]); }
  for (let x = 116; x > 14; x -= 8.5) { const y = roofAt(x), f = cast([x, y + 0.4], [0, 1]), low = lerp(teeth[1] + 4, floor[1][1], clamp((x - 14) / 40)); ends.push([[x, y], [x, f && f[1] < low + 60 ? f[1] : low]]); }
  ends.push([[9, 2], [10, Math.max(teeth[1], 8)]]); ends.push([[-4 - push * 0.8, -0.5], [-3 - push * 0.8 + tk, L + 0.5]]); ends.push([[-15 - push, -7], [-14 - push, L + 7]]);
  const way = ends.map(([a, b]) => ({ p: P(a, b, 0.5), room: dist(a, b), out: a, in: b }));
  return { s, roof, vel, tongue, tip, teeth, chin, base, lipU, lipL, floor, way, push, L, inner };
}
const WALLUP = [[182, -62], [185, -40], [186, 0], [186, 60]];
const wallAt = (y) => { for (let i = 1; i < WALL.length; i++) if (WALL[i][1] >= y) return lerp(WALL[i - 1][0], WALL[i][0], (y - WALL[i - 1][1]) / (WALL[i][1] - WALL[i - 1][1])); return 167; };
const frontAt = (y) => { for (let i = 1; i < FRONT.length; i++) if (FRONT[i][1] <= y) return lerp(FRONT[i - 1][0], FRONT[i][0], (FRONT[i - 1][1] - y) / (FRONT[i - 1][1] - FRONT[i][1])); return 146; };
const FORK = 452, CHEST = [[336, 280], [364, 326], [426, 362], [506, 392], [566, 438], [596, 510], [598, 580], [578, 630], [542, 664], [522, 716], [514, 790], [513, 850], [508, 884], [490, 904], [456, 910], [320, 913], [150, 914], [-20, 913], [-156, 910], [-190, 904], [-208, 884], [-213, 850], [-214, 790], [-222, 716], [-242, 664], [-278, 630], [-298, 580], [-296, 510], [-266, 438], [-206, 392], [-126, 362], [-30, 342], [60, 322], [108, 276]];
// skin, from the upper lip over the crown to the nape
const BROW = [[6, -10], [-7, -22], [-7, -36], [-6, -45], [-20, -49], [-38, -54], [-48, -64], [-46, -78], [-34, -104], [-21, -134], [-9, -158], [-8, -174], [-15, -192], [-16, -222], [-8, -262], [14, -304], [52, -342], [104, -368], [166, -376], [230, -364], [288, -332], [330, -282], [350, -220], [350, -158], [336, -100], [318, -52], [310, -8], [312, 40], [318, 90]];
const NOSE = [[-22, -53], [-13, -70], [-16, -88], [-8, -118], [14, -140], [52, -146], [92, -140], [126, -124], [152, -112], [178, -92], [182, -62], [168, -58], [142, -57], [126, -56], [80, -58], [44, -52], [18, -46], [2, -46], [-6, -52]];

/**
 * head(g, look, pose, o)  the head cut in half. pose is any entry of SOUNDS, or a blend of two (see mouthAt), or your own numbers.
 * o: { cut: y where the neck ends (default 330), breath: 0..1 (the ribbon through it), buzz: phase of the voice, brain: false leaves it out,
 *      chest: 0..1 adds shoulders and lungs below, that full of air. The whole bust then runs from y = -376 to 914, x = -298 to 598 }
 */
export function head(g, look, pose = {}, o = {}) {
  const T = tract(pose), { s } = T, full = o.chest != null, { cut = full ? FORK : 330, breath = 1 } = o, body = full ? CHEST : null, E = look.edge, W = 1.3;
  const chinLine = [[-8, 58], [0, 80], [20, 94], [50, 102], [84, 110]].map((p, i) => jawTurn(p, s.jaw * [1, 1, 1, 0.8, 0.4][i]));
  const fold = P([-1, T.L + 32], jawTurn([1, 38], s.jaw), 0.5), front = [[-3, T.L + 10], [-6, T.L + 20], fold, ...chinLine, [106, 124], [113, 144], [107, 164], [104, 180], [112, 200], [117, 236], [118, cut - 20], [118, cut]];
  const back = [[322, 140], [326, 200], [328, 260], [330, cut]].filter((p) => p[1] <= cut);
  const outline = [...(full ? through([...BROW, ...back.slice(0, 2), ...body, ...front.slice(0, -3).reverse()], 8) : [...through([...BROW, ...back], 8), ...through([...front].reverse(), 8)]), [8, T.L + 6], [9, 0]];
  const mass = (d = [0, 0]) => outline.map((p) => add(p, d));
  g.poly(mass([10, 12]), { fill: look.shadow, alpha: 0.28 });
  g.poly(outline, { fill: g.linear([-20, -360], [330, 200], [[0, shade(look.skin, 0.13)], [0.45, look.skin], [1, shade(look.skin, -0.22)]]), stroke: E, width: W });
  if (full) g.with({ clip: outline }, () => lungs(g, look, o.chest));
  if (o.brain !== false) brain(g, look, cut - (full ? 90 : 0));
  for (let i = 0; i < 7; i++) {
    const y = -50 + i * 52, x = 218 + Math.sin(i * 0.55) * 7, B = [[x - 22, y], [x + 20, y - 2], [x + 17, y + 20], [x + 21, y + 40], [x - 21, y + 42], [x - 17, y + 20]]; if (y + 42 > cut - (full ? 90 : 0)) break;
    bone(g, look, roundOff(B, 6), 0.18); if (y + 52 < cut) g.poly(roundOff([[x - 19, y + 43], [x + 19, y + 41], [x + 19, y + 49], [x - 19, y + 51]], 3.5), { fill: shade(look.tongue, -0.2), stroke: E, width: 0.9 });
    if (i) bone(g, look, through([[x + 44, y + 4], [x + 58, y + 6], [x + 84, y + 26 + i * 1.5], [x + 88, y + 38 + i * 1.5], [x + 78, y + 38 + i], [x + 46, y + 22]], 5, true), 0.18);
  }
  // nose
  g.poly(through(NOSE, 6, true), { fill: look.hollow, stroke: E, width: W });
  for (const q of [[[26, -58], [60, -66], [104, -66], [140, -70], [130, -80], [84, -82], [44, -78], [24, -70]], [[40, -88], [84, -94], [128, -92], [120, -103], [84, -108], [48, -102]], [[74, -116], [112, -114], [108, -124], [82, -126]]]) flesh(g, look, through(q, 6, true));
  // the space of the mouth and throat
  const hollow = [...T.roof.map((p) => p), ...through([...T.vel.under.slice(-1), ...T.vel.over.slice(0, 2), ...WALLUP], 5), ...through(WALL.slice(3), 6), [166, 200], [166, cut], [132, cut], [132, 200], ...through(FRONT, 5), [150, 100], [120, 96], jawTurn([40, 56], s.jaw), jawTurn([20, 30], s.jaw), T.teeth, [2 - T.push * 0.8, T.L + 3], [-4 - T.push * 0.8, -2]];
  g.poly(hollow, { fill: look.hollow, stroke: E, width: W });
  // windpipe rings
  for (let y = 214; y < cut - 6; y += 19) for (const x of [126, 170]) bone(g, look, roundOff([[x - 4, y], [x + 4, y], [x + 4, y + 11], [x - 4, y + 11]], 3.6));
  // bone: palate, jaw, neck
  bone(g, look, through([[12, -14], [27, -23], [44, -38], [70, -47], [100, -50], [128, -47], [130, -53], [100, -56], [70, -55], [40, -49], [14, -47], [6, -36]], 5, true));
  bone(g, look, through([[13, 12], [20, 30], [30, 60], [30, 84], [14, 88], [0, 74], [2, 50], [6, 24]].map((p) => jawTurn(p, s.jaw)), 5, true));
  tooth(g, look, [[5, 5], [3, -8], [7, -26], [15, -26], [16, -8], [10, 4]]); tooth(g, look, [[6, 2], [5, 14], [10, 30], [17, 30], [17, 14], [12, 3]].map((p) => jawTurn(p, s.jaw)));
  // tongue, with the fibers of the muscle fanning from the chin
  g.poly(T.tongue, { fill: g.linear([60, -40], [130, 110], [[0, shade(look.tongue, 0.16)], [0.5, look.tongue], [1, shade(look.tongue, -0.24)]]), stroke: E, width: W });
  const from = jawTurn([36, 60], s.jaw); g.with({ clip: T.tongue }, () => g.line(range(13, (i) => { const a = lerp(-2.0, 0.22, i / 12), e = add(from, [Math.cos(a), Math.sin(a)], 190); return cubic(from, add(from, [Math.cos(a - 0.2), Math.sin(a - 0.2)], 50), add(from, [Math.cos(a - 0.1), Math.sin(a - 0.1)], 100), e, 10); }), { stroke: shade(look.tongue, -0.4), width: 0.9, alpha: 0.5 }));
  bone(g, look, roundOff([[120, 108], [138, 104], [140, 116], [122, 120]], 6));
  // soft palate
  flesh(g, look, through([...T.vel.under, ...T.vel.over], 6, true));
  // lid of the voice box, its walls, and the two folds
  flesh(g, look, through([[146, 118], [150, 96], [158, 74], [165, 66], [167, 74], [160, 96], [154, 120]], 6, true));
  bone(g, look, through([[122, 140], [131, 134], [132, 160], [130, 192], [122, 194], [118, 168]], 5, true)); bone(g, look, through([[172, 176], [180, 168], [182, 196], [172, 206]], 5, true));
  if (breath > 0) wind(g, look, T, { ...o, cut }); if (full && breath > 0) g.line(TREE.filter((b) => b.n === 6).map((b) => [[149.5, FORK - 14], b.pts[0], b.pts[1]]), { stroke: look.breath, thick: 18, cap: "butt" });
  const gap = lerp(7, 1 + 2.4 * (0.5 + 0.5 * Math.cos(o.buzz ?? 0)), s.voice); for (const [x, d] of [[132, 1], [167, -1]]) flesh(g, look, through([[x, 168], [149.5 - d * gap, 176], [149.5 - d * gap, 181], [x, 194]], 4, true));
  for (const q of [T.lipU, T.lipL]) flesh(g, look, q, 0.1);
  return T;
}
const roundOff = (q, r) => { const out = []; for (let i = 0; i < q.length; i++) { const a = q[(i + q.length - 1) % q.length], b = q[i], c = q[(i + 1) % q.length], u = add(b, unit(sub(a, b)), r), v = add(b, unit(sub(c, b)), r); for (let k = 0; k <= 5; k++) { const t = k / 5; out.push(P(P(u, b, t), P(b, v, t), t)); } } return out; };
const bone = (g, look, pts, dim = 0) => { const c = mix(look.bone, look.skin, dim); return g.poly(pts, { fill: c, stroke: look.edge, width: 1.1 }).with({ clip: pts }, () => g.line([...pts, pts[0]].map((p) => add(p, [-2.2, -2.4])), { stroke: shade(c, -0.3), thick: 2.6, alpha: 0.45 })); };
/** Brain, stem and cord, printed tone on tone so they never compete with the breath. */
const CEREBRUM = through([[14, -196], [8, -240], [34, -298], [98, -340], [168, -350], [238, -332], [296, -290], [322, -232], [314, -186], [276, -164], [226, -166], [190, -182], [150, -168], [96, -166], [48, -170]], 8, true);
function brain(g, look, cut) {
  const c = shade(look.skin, 0.12), d = shade(look.skin, -0.34), n = CEREBRUM.length;
  g.line(through([[196, -178], [206, -132], [232, -84], [252, -40], [254, 60], [256, cut]], 8), { stroke: g.linear([0, cut - 60], [0, cut], [[0, d], [1, shade(look.skin, -0.14)]]), thick: 21, cap: "butt" }).line(through([[196, -178], [206, -132], [232, -84], [252, -40], [254, 60], [256, cut]], 8), { stroke: g.linear([0, cut - 60], [0, cut], [[0, c], [1, shade(look.skin, -0.14)]]), thick: 18, cap: "butt" });
  g.poly(CEREBRUM, { fill: c, stroke: d, width: 1.2 });
  const cb = through([[214, -150], [250, -160], [296, -150], [318, -122], [300, -94], [262, -84], [232, -104]], 7, true); g.poly(cb, { fill: c, stroke: d, width: 1.2 });
  const root = [226, -124]; for (let i = 0; i < 7; i++) { const a = lerp(-0.62, 0.72, i / 6), e = polar(76 - Math.abs(i - 3) * 6, a, root); g.with({ clip: cb }, () => g.line([root, e], { stroke: d, width: 1.4, alpha: 0.8 }).line([0.5, 0.72, 0.9].flatMap((t) => [-1, 1].map((k) => [P(root, e, t), polar(13, a + k * 0.75, P(root, e, t))])), { stroke: d, width: 1, alpha: 0.7 })); }
  g.with({ clip: CEREBRUM }, () => {
    for (let i = 0; i < 25; i++) { const j = Math.floor(((i + 0.5 * hash(i, 4)) / 25) * n), p = CEREBRUM[j], inw = unit(sub([168, -236], p)), side = perp(inw), L = 30 + 34 * hash(i, 2), pts = range(9, (k) => add(add(p, inw, (L * k) / 8), side, Math.sin(k * 0.95 + i * 2.1) * 6.5 * (k / 8 + 0.3))); const e = pts.at(-1), dir = hash(i, 7) > 0.5 ? 1 : -1; g.line(through([...pts, add(add(e, side, dir * 13), inw, 5), add(add(e, side, dir * 21), inw, -5)], 4), { stroke: d, width: 1.5, alpha: 0.75 }); }
    const cc = through([[84, -214], [78, -236], [92, -262], [134, -280], [184, -280], [226, -262], [244, -234], [238, -220]], 8); g.line(cc, { stroke: d, thick: 17 }).line(cc, { stroke: shade(look.skin, 0.3), thick: 14 });
    g.ellipse([170, -216], 34, 21, { fill: shade(look.skin, 0.2), stroke: d, width: 1.2 }, 0.1);
    g.line(through([[60, -200], [54, -240], [74, -282], [130, -306], [192, -306], [246, -284], [272, -246]], 8), { stroke: d, width: 1.5, alpha: 0.75 });
  });
}
const tooth = (g, look, pts) => g.poly(through(pts, 5, true), { fill: shade(look.bone, 0.4), stroke: look.edge, width: 1.1 });
const flesh = (g, look, pts, k = 0) => { const ys = pts.map((p) => p[1]), a = Math.min(...ys), b = Math.max(...ys); g.poly(pts, { fill: g.linear([0, a], [0, b], [[0, shade(look.tongue, 0.2 + k)], [0.55, shade(look.tongue, k)], [1, shade(look.tongue, -0.2 + k)]]), stroke: look.edge, width: 1.1 }); };
const sampleAt = (line, want) => { for (let i = 1; i < line.length; i++) { const d = dist(line[i - 1], line[i]); if (want <= d || i === line.length - 1) { const u = clamp(want / (d || 1)); return line[i].map((v, j) => lerp(line[i - 1][j], v, u)); } want -= d; } return line[0]; };
/** The ribbon of breath inside the head: from the windpipe, between the folds, past the tongue, out of the lips or the nose. */
function wind(g, look, T, { cut = 330, buzz = 0, breath = 1 }) {
  const { way, s } = T, shut = way.findIndex((q, i) => i > 8 && q.room < 1.8), open = shut < 0 ? way : way.slice(0, shut), low = range(8, (i) => ({ p: [149.5, lerp(cut, 190, i / 7)], w: 11 }));
  const pts = [...low, ...open.map((q, i) => ({ p: q.p, w: Math.min(11, q.room * 0.34) * (shut < 0 ? 1 : smooth(clamp((open.length - i) / 5))) }))];
  let line = through(pts.map((q) => [...q.p, q.w]), 6); for (let k = 0; k < 3; k++) line = line.map((q, i) => (i < 3 || i > line.length - 4 ? q : q.map((_, j) => (line[i - 3][j] + line[i - 2][j] + line[i - 1][j] + q[j] + line[i + 1][j] + line[i + 2][j] + line[i + 3][j]) / 7)));
  const all = length(line), N = Math.ceil(all / 1.1), run = range(N + 1, (i) => { const u = i / N, q = sampleAt(line, u * all), up = clamp((all * u - (cut - 184)) / 12); return { p: [q[0], q[1]], w: Math.max(0.5, q[2]) * breath * (1 - 0.34 * s.voice * up * clamp((all * (1 - u)) / 18) * (0.5 - 0.5 * Math.cos((all * u * TAU) / 10.5 - buzz)) ** 2) }; });
  ribbon(g, look, run.map((q) => q.p), { w: (i) => run[i].w });
  if (s.velum > 0.05) { const n = through([[172, -30], [172, -62], [150, -84], [100, -86], [50, -84], [8, -72], [-14, -60], [-24, -44], [-46, -28], [-84, -16]], 8); ribbon(g, look, n, { w: (i, u) => 5.5 * s.velum * smooth(clamp(i / 10)) * smooth(clamp((1 - u) * 5)) + 0.3 }); }
}

/** The lungs, seen from the front, with the breath running out of every branch into the windpipe. */
const LUNG = [[[104, 402], [122, 424], [128, 470], [124, 540], [122, 620], [112, 700], [96, 770], [40, 800], [-40, 818], [-112, 826], [-132, 770], [-122, 680], [-92, 570], [-46, 470], [20, 410], [66, 394]], [[196, 402], [178, 424], [172, 470], [178, 540], [204, 600], [216, 660], [204, 720], [214, 776], [272, 802], [344, 820], [414, 826], [434, 770], [424, 680], [394, 570], [346, 470], [280, 410], [234, 394]]].map((q) => through(q, 6, true));
const TREE = (() => {
  const out = [], grow = (p, a, L, w, n, side) => { const pts = range(5, (i) => { const u = i / 4; return add(p, [Math.cos(a + 0.18 * side * u), Math.sin(a + 0.18 * side * u)], L * u); }), e = pts.at(-1); out.push({ pts, w, n }); if (n > 0) for (const k of [-1, 1]) { const b = a + k * lerp(0.4, 0.62, hash(out.length, 3)); grow(e, b, L * lerp(0.62, 0.95, clamp(Math.sin(b))) * lerp(0.92, 1.06, hash(out.length, 4)), w * 0.76, n - 1, k); } };
  grow([149.5, FORK - 6], Math.PI * 0.77, 96, 10, 6, -1); grow([149.5, FORK - 6], Math.PI * 0.23, 96, 10, 6, 1); return out.sort((a, b) => a.n - b.n);
})();
function lungs(g, look, full) {
  const k = lerp(0.955, 1.03, full), E = look.edge, grow = (p) => [150 + (p[0] - 150) * k, 400 + (p[1] - 400) * k];
  const under = through([[-240, 890], [-170, 858], [-112, 840], [-40, 832], [40, 814], [100, 790], [150, 800], [204, 792], [270, 814], [344, 834], [414, 840], [472, 858], [540, 890]].map(grow), 8); // the diaphragm, pulled flat to fill the lungs and arched up as they empty
  g.line(under, { stroke: E, thick: 15 }).line(under, { stroke: shade(look.tongue, -0.32), thick: 12.4 });
  for (const [i, q] of LUNG.entries()) {
    const pts = q.map(grow); g.poly(pts, { fill: g.linear([0, 390], [0, 830], [[0, shade(look.tongue, 0.12)], [0.5, look.tongue], [1, shade(look.tongue, -0.2)]]), stroke: E, width: 1.4 });
    g.with({ clip: pts }, () => { g.line([through(i ? [[186, 470], [270, 560], [350, 690], [424, 790]] : [[120, 560], [40, 590], [-60, 640], [-130, 720]], 6), ...(i ? [] : [through([[122, 566], [30, 640], [-40, 740], [-80, 830]], 6)])].map((l) => l.map(grow)), { stroke: shade(look.tongue, -0.45), width: 1.6, alpha: 0.7 });
      for (const b of TREE) { const L = b.pts.map(grow); g.line(L, { stroke: E, thick: b.w * 2 + 2.4 * g.px, cap: "round" }); } for (const b of TREE) g.line(b.pts.map(grow), { stroke: look.breath, thick: b.w * 2, cap: "round" }); });
  }
  for (const b of TREE.filter((x) => x.n === 6)) g.line(b.pts.map(grow), { stroke: E, thick: b.w * 2 + 14 }).line(b.pts.map(grow), { stroke: look.hollow, thick: b.w * 2 + 11 }).line(b.pts.map(grow), { stroke: look.breath, thick: b.w * 2 });
}
/** folds(g, look, at, r, open)  the two folds of the throat from above, front at the top. open: 0 pressed together, 1 wide for breathing in. */
export function folds(g, look, at, r, open = 0) {
  const E = look.edge, k = r / 100;
  g.with({ at, scale: k }, () => {
    g.circle([6, 9], 100, { fill: look.shadow, alpha: 0.3 }).poly(through([[0, -112], [58, -84], [92, -30], [94, 36], [62, 88], [0, 100], [-62, 88], [-94, 36], [-92, -30], [-58, -84]], 8, true), { fill: look.skin, stroke: E, width: 1.4 });
    const wall = through([[0, -84], [44, -58], [66, -10], [62, 40], [34, 72], [0, 78], [-34, 72], [-62, 40], [-66, -10], [-44, -58]], 8, true); g.poly(wall, { fill: look.hollow, stroke: E, width: 1.3 });
    g.with({ clip: wall }, () => {
      g.ellipse([0, 24], 9 + 30 * open, 50, { fill: g.radial([0, 24], 52, [[0, look.breath], [1, shade(look.breath, -0.3)]]), alpha: clamp(open * 3 + 0.15) });
      for (const sx of [-1, 1]) { const gap = 1 + 40 * open, bow = 5 * Math.sin(Math.PI * clamp(open * 4)) * (open < 0.25 ? 1 : 0); flesh(g, look, through([[0, -86], [sx * (1.5 + gap * 0.25 + bow), -40], [sx * (1.5 + gap * 0.62 + bow), 4], [sx * (1.5 + gap), 46], [sx * (20 + gap), 60], [sx * 80, 50], [sx * 84, -20], [sx * 50, -80]], 7, true)); g.poly(through([[0, -84], [sx * (0.8 + gap * 0.25 + bow), -40], [sx * (0.8 + gap * 0.62 + bow), 4], [sx * (0.8 + gap), 46], [sx * (11 + gap), 44], [sx * (12 + gap * 0.62), 0], [sx * (9 + gap * 0.25), -44]], 7, true), { fill: shade(look.bone, -0.04), stroke: E, width: 1.1 }); bone(g, look, through([[sx * (1 + gap), 44], [sx * (14 + gap), 40], [sx * (26 + gap), 56], [sx * (16 + gap), 72], [sx * (3 + gap), 66]], 6, true)); }
    });
    bone(g, look, through([[0, -106], [52, -78], [82, -30], [86, 24], [78, 26], [72, -26], [44, -68], [0, -92], [-44, -68], [-72, -26], [-78, 26], [-86, 24], [-82, -30], [-52, -78]], 8, true));
  });
}

// ---- 3. The ribbon of breath
/**
 * ribbon(g, look, pts, { w, color, lining, cast })  a strip along points. w is half its width: a number, or a function of (index, 0..1).
 * A negative width shows the back of the ribbon, so w: (i, u) => 20 * Math.cos(u * 6) twists it. cast: [dx, dy] adds a shadow on the page.
 */
export function ribbon(g, look, pts, o = {}) {
  const { w = 12, color = look.breath, lining = look.lining, cast, light = 0.7 } = o, n = pts.length; if (n < 2) return;
  const W = typeof w === "function" ? w : () => w, A = [], B = [], K = []; let lean = 0;
  for (let i = 0; i < n; i++) { const d = perp(unit(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]))), k = W(i, i / (n - 1)); K.push(k); A.push(add(pts[i], d, Math.abs(k))); B.push(add(pts[i], d, -Math.abs(k))); lean += -d[0] * 0.6 - d[1]; }
  if (cast) g.poly([...A, ...[...B].reverse()].map((p) => add(p, cast)), { fill: look.shadow, alpha: 0.24 });
  const runs = []; let a = 0; for (let i = 1; i <= n; i++) if (i === n || (K[i] < 0) !== (K[a] < 0)) { runs.push([a, Math.min(i, n - 1), K[a] < 0]); a = i; }
  for (const back of [true, false]) for (const [p, q, neg] of runs) if (neg === back && q > p) {
    const c = neg ? lining : color, U = A.slice(p, q + 1), D = B.slice(p, q + 1), top = lean > 0 ? U : D; g.poly([...U, ...[...D].reverse()], { fill: c, stroke: c, width: 0.5 });
    g.line([U, D], { stroke: look.edge, width: 1.3, cap: "butt" }); if (light) g.line(top.map((e, i) => P(e, pts[p + i], 0.42)), { stroke: shade(c, 0.6), width: 1.5, alpha: light * 0.8, cap: "butt" });
  }
}
/** even(pts, step)  the same line cut into equal steps, which is what a rippling ribbon needs. */
export const even = (pts, step = 5) => { const L = length(pts), n = Math.ceil(L / step), out = [pts[0]]; let i = 1, a = 0; for (let k = 1; k <= n; k++) { const want = (L * k) / n; while (i < pts.length - 1 && a + dist(pts[i - 1], pts[i]) < want) a += dist(pts[i - 1], pts[i++]); const d = dist(pts[i - 1], pts[i]) || 1; out.push(P(pts[i - 1], pts[i], clamp((want - a) / d))); } return out; };
/** What the lips let out: where the breath leaves them, and its half width there (0.3 when something in the mouth stops it). */
export const lipsOf = (T) => { const end = T.way.at(-1), shut = T.way.some((c, i) => i > 8 && c.room < 1.8); return { p: end.p, shut, root: shut ? 0.3 : Math.min(11, end.room * 0.34) }; };
/** swell(say, q, d, { t, reach, root })  half width of the breath d units outside the lips, q seconds into the speech: as wide as the sound was loud when it left. t moves the ripple. */
export const swell = (say, q, d, { t = 0, reach = 330, root = 0.3 } = {}) => { const then = q - d / reach, w = 29 * say.loud(then) + 14.5 * (say.loud(then - 0.03) + say.loud(then + 0.03)); return lerp(root, Math.max(3, w - 5.5 * say.voice(then) * clamp(w / 24) * (0.5 + 0.5 * Math.cos((d * TAU) / 14 - t * 5))), smooth(clamp(d / 110))); };
/**
 * speak(g, look, say, q, pts, { t })  the breath outside the head, along any line that starts at the lips and leaves to the left. Draw it before head(g, look, say.pose(q), ...).
 * The field page speaks at PACE 0.42: q = env.t * 0.42.
 */
export function speak(g, look, say, q, pts, { t = 0, cast = [8, 12] } = {}) {
  const M = lipsOf(tract(say.pose(q))), line = even(pts, 2).map((p, i) => (i < 30 ? P(add(M.p, [(M.shut ? 0 : 5) - i * 2, 0]), p, smooth(i / 30)) : p)); ribbon(g, look, line, { w: (i) => swell(say, q, i * 2, { t, root: M.root }), cast });
}
/**
 * print(g, look, say, o)  a spoken word laid out flat: the ribbon's width is its loudness from moment to moment, with the voice's ripple drawn on it.
 * o: { x0, x1, y, h (half height at full loudness), from, to (seconds, default all of it), t (moves the ripple), color, ends: smallest half height }
 * printAt(say, o) gives x(seconds) and w(seconds), for labels and grips.
 */
export const printAt = (say, { x0 = 0, x1 = 600, h = 70, from = 0, to = say.total, ends = 5 }) => ({ x: (q) => lerp(x0, x1, (q - from) / (to - from)), w: (q) => Math.max(ends, h * say.loud(q)) });
export function print(g, look, say, o = {}) {
  const { x0 = 0, x1 = 600, y = 0, from = 0, to = say.total, t = 0, color = look.breath, cast = [7, 10] } = o, m = printAt(say, o), n = Math.max(40, Math.round((x1 - x0) / 3.2)), T = range(n + 1, (i) => lerp(from, to, i / n));
  const buzz = (q, x) => 1 - 0.16 * say.voice(q) * (0.5 + 0.5 * Math.cos((x * TAU) / 13 - t * 7));
  ribbon(g, look, T.map((q) => [m.x(q), y]), { w: (i) => m.w(T[i]) * buzz(T[i], m.x(T[i])), color, cast, light: 0 });
  grain(g, look, T.map((q) => [m.x(q), m.w(q) * buzz(q, m.x(q)), say.voice(q)]), y, t, color);
}
/** Fine upright lines on a printed voice, tall where it is loud. q is a list of [x, half height, voice 0..1]. */
export const grain = (g, look, q, y, t, color) => g.line(q.filter((_, i) => i % 2).map(([x, w, v], i) => { const k = w * lerp(0.35 + 0.5 * hash(i, 3), 0.3 + 0.55 * Math.abs(Math.cos((x * Math.PI) / 13 - t * 3.5)), v); return [[x, y - k], [x, y + k]]; }), { stroke: shade(color, -0.42), width: 1.1, alpha: 0.62, cap: "butt" });

// ---- 4. Words
/** Width of a word tile at this type size. */
export const wordWidth = (g, text, size = 56) => g.measure(text, size) + size * 0.62;
/**
 * word(g, look, text, at, o)  a word, or a piece of one, on a cut length of ribbon. at is its center.
 * o: { size: type size (default 56), color, left / right: "flat", "tab" (a tongue that sticks out) or "slot" (the notch it fits), lift: 0..1 off the page, turn: radians, dim: 0..1 }
 * Pieces of one word meet slot to tab: put their centers half the sum of their wordWidth apart. Gives { w, h }.
 */
export function word(g, look, text, at, o = {}) {
  const { size = 56, color = look.breath, left = "flat", right = "flat", lift = 0, dim = 0, alpha: a = 1, w = wordWidth(g, text, size), italic = false } = o, h = size * 1.34, e = size * 0.17, x = w / 2, y = h / 2, c = mix(color, look.ground, dim);
  const side = (kind, sx) => { const d = kind === "tab" ? e : kind === "slot" ? -e : 0; const p = [[sx * x, -y]]; if (d) p.push([sx * x, -y * 0.3], [sx * (x + d), -y * 0.46], [sx * (x + d), y * 0.46], [sx * x, y * 0.3]); p.push([sx * x, y]); return sx > 0 ? p : p.reverse(); };
  const shape = [...side(right, 1), ...side(left, -1)];
  g.with({ at: add(at, [-lift * 5, -lift * 9]), rot: o.turn ?? 0, alpha: a }, () => {
    g.poly(shape.map((p) => add(p, [3 + lift * 13, 5 + lift * 19])), { fill: look.shadow, alpha: 0.32 - 0.1 * lift });
    g.poly(shape, { fill: g.linear([0, -y], [0, y], [[0, shade(c, 0.22)], [0.16, c], [0.84, c], [1, shade(c, -0.16)]]), stroke: look.edge, width: 1.3 });
    g.type(text, [0, size * 0.04], size, { fill: inkFor(look, c), italic });
  });
  return { w, h };
}
const inkFor = (look, c) => (c === look.breath || c === look.bone || c === look.ground || lightish(c) ? look.ink : look.bone);
const lightish = (c) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 150; };
/** phrase(g, look, ["the", "birds"], at, o) a row of word tiles centered on at. o.gap is the space between. Extra options per word: ["birds", { color }]. Gives each word's center. */
export function phrase(g, look, words, at, o = {}) {
  const { size = 56, gap = size * 0.16 } = o, list = words.map((q) => (Array.isArray(q) ? q : [q, {}])), W = list.map(([t]) => wordWidth(g, t, size)), all = W.reduce((a, b) => a + b, 0) + gap * (W.length - 1); let x = at[0] - all / 2;
  return list.map(([t, x1], i) => { const c = [x + W[i] / 2, at[1]]; x += W[i] + gap; word(g, look, t, c, { ...o, ...x1, size }); return c; });
}

// ---- 5. Things a sentence is about
/** moon(g, look, at, r, { lit: 0..1 }) */
const SEAS = [[-0.34, -0.36, 0.27, 0.2], [0.1, -0.44, 0.17, 0.13], [0.34, -0.2, 0.2, 0.17], [-0.46, 0.06, 0.19, 0.27], [0.52, 0.12, 0.12, 0.16], [-0.12, 0.3, 0.2, 0.14], [0.2, 0.14, 0.17, 0.12]];
export function moon(g, look, at, r, { lit = 1 } = {}) {
  const c = mix(mix(look.night, look.skin, 0.35), look.bone, lit); if (lit > 0.02) g.circle(at, r * 2.1, { fill: g.radial(at, r * 2.1, [[0.4, alpha(look.bone, 0.34 * lit)], [0.62, alpha(look.bone, 0.13 * lit)], [1, alpha(look.bone, 0)]]) });
  g.circle(at, r, { fill: g.radial(at, r, [[0, shade(c, 0.12)], [0.75, c], [1, shade(c, -0.16)]], add(at, [-r * 0.3, -r * 0.35])), stroke: look.edge, width: 1.3 });
  g.with({ clip: ring(at, r - 1) }, () => { for (const [x, y, a, b] of SEAS) g.ellipse(add(at, [x * r, y * r]), a * r, b * r, { fill: shade(c, -0.2), alpha: 0.55 }, x); for (let i = 0; i < 9; i++) { const p = polar(r * Math.sqrt(hash(i, 5)) * 0.92, TAU * hash(i, 6), at), q = r * (0.025 + 0.04 * hash(i, 8)); g.circle(p, q, { fill: shade(c, -0.12), alpha: 0.8 }).arc(p, q, 2.4, 5.4, { stroke: shade(c, -0.4), width: 1, alpha: 0.7 }); } });
}
/** bird(g, look, at, k, { awake: 0..1, sing: 0..1, flip, color })  a songbird facing right, its feet at `at`. About 150 units long at k = 1. Asleep it tucks down. */
export function bird(g, look, at, k = 1, { awake = 1, sing = 0, flip = false, color = look.leaf } = {}) {
  const E = look.edge, a = smooth(awake), c = color, neck = [30, -78], tilt = lerp(0.5, -0.12 - 0.34 * sing, a), gape = 0.42 * sing;
  g.with({ at, scale: [flip ? -k : k, k] }, () => {
    g.line([[[-6, -14], [-7, 2]], [[10, -14], [10, 2]], [[-13, 3], [0, 2]], [[4, 3], [17, 2]]], { stroke: shade(look.lining, -0.25), thick: 3.2 });
    g.with({ rot: lerp(0.1, -0.05, a) }, () => {
      const tail = through([[-38, -40], [-62, -26], [-104, -6], [-110, 4], [-98, 5], [-60, -8], [-30, -18]], 5, true); g.poly(tail, { fill: shade(c, -0.22), stroke: E, width: 1.2 }).line([[[-96, -2], [-50, -24]], [[-90, 1], [-44, -18]]], { stroke: shade(c, -0.55), width: 1, alpha: 0.7 });
      const body = through([[-42, -34], [-30, -58], [-2, -78], [26, -86], [46, -74], [50, -50], [40, -24], [18, -9], [-10, -9], [-32, -18]], 7, true); g.poly(body, { fill: g.linear([-10, -86], [10, -6], [[0, shade(c, 0.16)], [0.55, c], [1, shade(c, -0.2)]]), stroke: E, width: 1.3 });
      g.with({ clip: body }, () => g.poly(through([[52, -72], [40, -52], [30, -30], [12, -14], [0, 0], [60, 4], [70, -50]], 6, true), { fill: mix(look.lining, look.breath, 0.35) }).line(range(16, (i) => { const p = [22 + 26 * hash(i, 1), -18 - 40 * hash(i, 2)]; return [p, add(p, [3, 4])]; }), { stroke: E, width: 1, alpha: 0.4 }));
      g.with({ at: neck, rot: tilt }, () => {
        for (const [s, y] of [[-1, -1], [1, 1]]) g.with({ at: [22, -9], rot: s * gape }, () => g.poly([[-4, 0], [-3, y * 6], [21, y * 1.2], [24, 0]], { fill: look.breath, stroke: E, width: 1.1 }));
        const h = through([[-30, 6], [-26, -18], [-8, -34], [14, -30], [26, -14], [24, 2], [8, 16], [-12, 20]], 7, true); g.poly(h, { fill: g.linear([0, -34], [0, 18], [[0, shade(c, 0.2)], [1, c]]), stroke: E, width: 1.3 });
        g.poly(through([[-22, 14], [-20, -8], [0, -20], [20, -8], [20, 6], [4, 22], [-12, 26]], 6, true), { fill: c });
        if (a > 0.45) g.circle([9, -13], 4.6, { fill: look.bone, stroke: E, width: 1 }).circle([10, -13], 2.6, { fill: E }); else g.arc([9, -15], 5, 0.3, 2.8, { stroke: E, width: 1.7 });
      });
      const wing = through([[-46, -26], [-30, -52], [0, -64], [18, -52], [16, -36], [-6, -24], [-40, -14], [-66, -8]], 7, true); g.poly(wing, { fill: g.linear([0, -64], [-20, -10], [[0, shade(c, 0.06)], [1, shade(c, -0.3)]]), stroke: E, width: 1.3 });
      g.with({ clip: wing }, () => g.line([0, 1, 2, 3].map((i) => cubic([12 - i * 5, -46 + i * 5], [-10 - i * 4, -36 + i * 5], [-34, -26 + i * 4], [-66, -10 + i * 2], 12)), { stroke: shade(c, -0.6), width: 1.1, alpha: 0.75 }));
    });
  });
}
/** branch(g, look, pts, thick) a twig with leaves, for birds to sit on. */
export function branch(g, look, pts, thick = 12) {
  const line = through(pts, 10), c = shade(look.skin, -0.12), leafAt = (u, side, L) => { const a = along(line, u), d = unit(add(a.dir, perp(a.dir), side * 0.9)), n = perp(d), tip = add(a.p, d, L), m = add(a.p, d, L * 0.45), q = through([a.p, add(m, n, L * 0.2), tip, add(m, n, -L * 0.2)], 6, true); g.poly(q, { fill: shade(look.leaf, side > 0 ? -0.1 : 0.12), stroke: look.edge, width: 1.1 }).line([a.p, tip], { stroke: shade(look.leaf, -0.5), width: 1, alpha: 0.7 }); };
  for (const [u, s, L] of [[0.1, 1, 46], [0.2, -1, 40], [0.44, 1, 44], [0.66, 1, 40], [0.8, -1, 44], [0.92, 1, 40]]) leafAt(u, s, L);
  ribbon(g, look, line, { w: (i, u) => thick * (0.5 - 0.3 * u), color: c, light: 0.3 });
}

// ---- 6. Writing
const NASKH = '"Geeza Pro", "Noto Naskh Arabic", "Traditional Arabic", "Times New Roman", serif', MINCHO = '"Hiragino Mincho ProN", "Songti SC", "Noto Serif CJK JP", "Yu Mincho", "SimSun", serif';
const fontFor = (s) => (/[\u0590-\u08ff]/.test(s) ? NASKH : /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(s) ? MINCHO : SERIF);
// Strokes in the order a hand makes them, in a box 100 high. Brush strokes carry their own half width: [x, y, w]. Pen strokes use a slanted nib.
const INK = {
  "月": { w: 100, brush: [[[29, 9, 4.6], [30, 14, 3.4], [30, 44, 3.6], [27, 68, 3.8], [19, 84, 2.8], [8, 95, 0.5]], [[30, 13, 2.2], [52, 12, 2.1], [72, 10.5, 2.8], [78, 11, 5], [78, 18, 4], [77, 50, 3.8], [77, 82, 4.4], [75, 91, 4.2], [70, 91, 2.6], [62, 84, 0.5]], [[32, 37, 2.6], [50, 36, 2], [74, 35, 2.4]], [[30, 61, 2.6], [50, 60, 2], [74, 59, 2.4]]] },
  "日": { w: 100, brush: [[[27, 12, 4.8], [28, 18, 3.6], [28, 60, 3.6], [28, 92, 4]], [[28, 15, 2.2], [60, 13.5, 2.2], [70, 12.5, 3], [75, 14, 5], [75, 24, 4], [74, 60, 3.8], [74, 94, 4.2]], [[29, 50, 2.6], [50, 49, 2], [72, 48.5, 2.3]], [[29, 87, 2.6], [50, 86, 2.1], [73, 85.5, 2.4]]] },
  "山": { w: 100, brush: [[[49, 8, 5], [50, 16, 4], [50, 50, 3.8], [50, 84, 4]], [[17, 42, 4.4], [18, 50, 3.4], [18, 80, 3.4], [20, 86, 3.4], [50, 85, 2.3], [80, 84, 2.6]], [[81, 38, 4.8], [82, 46, 3.6], [82, 70, 3.6], [82, 93, 3.8]]] },
  "木": { w: 100, brush: [[[12, 34, 3.4], [20, 33.5, 2.2], [60, 31, 2.3], [82, 29, 4], [90, 31, 1.4]], [[49, 6, 5], [50, 14, 3.8], [50, 60, 4], [50, 95, 3.4]], [[48, 34, 3], [38, 52, 3.2], [24, 68, 2.4], [8, 80, 0.5]], [[52, 34, 1], [64, 52, 2.8], [78, 66, 4.8], [94, 76, 1]]] },
  "人": { w: 100, brush: [[[50, 8, 5], [50, 24, 4], [44, 48, 3.8], [30, 72, 3], [8, 92, 0.5]], [[50, 34, 1], [58, 54, 2.8], [72, 74, 5], [84, 86, 5], [95, 90, 1]]] },
  "つ": { w: 100, brush: [[[8, 40, 4], [16, 40, 3.2], [38, 29, 3.2], [60, 23, 3.8], [79, 28, 4.6], [88, 43, 5], [83, 61, 4.8], [66, 76, 3.8], [40, 87, 0.8]]] },
  "き": { w: 100, brush: [[[23, 26, 4], [31, 27, 3], [56, 21, 2.8], [75, 14, 3.4]], [[17, 46, 4], [26, 47, 3], [54, 40, 2.8], [81, 31, 3.4]], [[41, 5, 4], [47, 14, 3.4], [58, 38, 3.6], [71, 58, 4.4], [73, 63, 3.6], [62, 61, 2], [50, 58, 0.7]], [[29, 66, 1.4], [24, 75, 3.4], [31, 88, 4], [50, 94, 3.8], [74, 91, 1.6]]] },
  "قمر": { w: 128, nib: 0.96, pen: 9.5, strokes: [[[113, 53], [103, 55], [94, 50], [90, 41], [95, 31], [105, 28], [113, 34], [116, 46], [115, 58], [107, 66], [95, 67], [84, 67]], [[91, 67], [83, 65], [75, 56], [66, 51], [57, 55], [54, 63], [62, 68], [90, 67]], [[66, 68], [54, 68], [45, 65], [39, 57], [36, 50], [39, 62], [36, 76], [24, 88], [5, 93]]], dots: [[96, 13], [112, 13]] },
};
/**
 * sign(g, look, text, at, size, { t, color })  any mark in any script, inked, centered on at. size is the height of its box.
 * t from 0 to 1 writes it. The signs in INK are drawn stroke by stroke with a brush or pen; everything else is set in type and wiped on.
 * Gives { w, tip }: the width, and where the brush is now (null when it is off the page).
 */
export const signWidth = (g, text, size) => (INK[text] ? (INK[text].w / 100) * size : g.measure(text, size * 0.86, { font: fontFor(text) }));
export function sign(g, look, text, at, size, { t = 1, color = look.night } = {}) {
  const G = INK[text], k = size / 100, W = signWidth(g, text, size), rtl = fontFor(text) === NASKH;
  if (!G) { const u = clamp(t), x0 = at[0] - W / 2 - size * 0.1, w = (W + size * 0.2) * u; g.with({ clip: [[rtl ? x0 + W + size * 0.2 - w : x0, at[1] - size], [rtl ? x0 + W + size * 0.2 : x0 + w, at[1] - size], [rtl ? x0 + W + size * 0.2 : x0 + w, at[1] + size], [rtl ? x0 + W + size * 0.2 - w : x0, at[1] + size]] }, () => g.type(text, at, size * 0.86, { font: fontFor(text), fill: color })); return { w: W, tip: u > 0 && u < 1 ? [rtl ? x0 + W + size * 0.2 - w : x0 + w, at[1]] : null }; }
  const strokes = G.brush ?? G.strokes, L = strokes.map((q) => length(q) + 14), sum = L.reduce((a, b) => a + b, 0) + (G.dots?.length ?? 0) * 16, o = [at[0] - W / 2, at[1] - size / 2]; let left = clamp(t) * sum, tip = null; const put = (p) => [o[0] + p[0] * k, o[1] + p[1] * k];
  strokes.forEach((q, i) => {
    const u = clamp(left / (L[i] - 14)); if (left > 0 && left < L[i] && t < 1) tip = -1; left -= L[i]; if (u <= 0) return; const all = through(q, 10), n = Math.max(2, Math.ceil(all.length * u)), pts = all.slice(0, n); if (tip === -1) tip = put(pts.at(-1));
    if (G.brush) pts.forEach((p, j) => { const a = pts[Math.max(0, j - 1)], m = Math.max(1, Math.ceil(dist(a, p) / 0.45)); for (let e = 1; e <= m; e++) { const c = a.map((v, z) => lerp(v, p[z], e / m)); g.ellipse(put(c), c[2] * k * 1.24, c[2] * k * 0.84, { fill: color }, 0.66); } });
    else { const v = [Math.cos(G.nib) * G.pen * 0.5 * k, Math.sin(G.nib) * G.pen * 0.5 * k]; const quads = []; for (let j = 1; j < pts.length; j++) { const a = put(pts[j - 1]), b = put(pts[j]), q4 = [add(a, v), add(b, v), add(b, v, -1), add(a, v, -1)], turnWay = (b[0] - a[0]) * v[1] - (b[1] - a[1]) * v[0]; quads.push(turnWay > 0 ? q4 : q4.reverse()); } g.poly(quads, { fill: color, stroke: color, width: Math.max(0.6, (2 * k) / g.px) }); }
  });
  for (const d of G.dots ?? []) { if (left > 0) { const s = 6.6 * k * Math.min(1, left / 8), c = put(d); g.poly([[c[0] - s, c[1]], [c[0], c[1] - s], [c[0] + s, c[1]], [c[0], c[1] + s]], { fill: color }); if (left < 16 && t < 1) tip = c; } left -= 16; }
  return { w: W, tip };
}
/** brush(g, look, tip, { turn, k, pen })  a writing brush with its tip on the page, leaning by turn radians. pen: true gives a cut reed instead. */
export function brush(g, look, tip, { turn: a = 0.5, k = 1, pen = false } = {}) {
  const E = look.edge, wood = mix(look.breath, look.skin, 0.36), body = (d) => g.with({ at: add(tip, d), rot: a, scale: k }, () => { const c = d[0] ? null : 1; const f = (col) => (c ? { fill: col, stroke: E, width: 1.3 } : { fill: look.shadow, alpha: 0.24 });
    if (pen) g.poly([[-3, 0], [3.4, -2], [9, -34], [9, -330], [-9, -330], [-9, -34]], f(wood));
    else { g.poly(through([[0, 0], [-6, -16], [-12, -40], [-11, -64], [11, -64], [12, -40], [7, -18]], 6, true), f(look.night)); g.poly([[-11, -62], [11, -62], [9, -78], [-9, -78]], f(look.lining)); g.rect(-8.5, -400, 17, 322, f(wood)); }
    if (c) { const y0 = pen ? -330 : -400; g.rect(-5, y0 + 4, 3, pen ? 290 : 314, { fill: shade(wood, 0.5), alpha: 0.7 }).line([0.3, 0.62].map((u) => [[-8.5, lerp(y0, -80, u)], [8.5, lerp(y0, -80, u)]]), { stroke: shade(wood, -0.4), width: 1.4 }); if (!pen) g.line([[[-4, -14], [-6, -58]], [[2, -14], [2, -58]]], { stroke: shade(look.night, 0.3), width: 1, alpha: 0.7 }); } });
  body([16 * k, 18 * k]); body([0, 0]);
}
/** sheet(g, look, x, y, w, h, { color })  a sheet of handmade paper with a little weight. */
export function sheet(g, look, x, y, w, h, { color = look.bone } = {}) {
  g.rect(x + 7, y + 10, w, h, { fill: look.shadow, alpha: 0.3 }).rect(x, y, w, h, { fill: g.linear([x, y], [x + w, y + h], [[0, shade(color, 0.12)], [1, shade(color, -0.06)]]), stroke: look.edge, width: 1.2 });
  g.with({ clip: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }, () => g.line(range(46, (i) => { const p = [x + w * hash(i, 11), y + h * hash(i, 12)], a = hash(i, 13) * TAU, L = Math.min(w, h) * 0.03; return [p, add(p, [Math.cos(a), Math.sin(a)], L)]; }), { stroke: shade(color, -0.35), width: 0.9, alpha: 0.4 }));
}
