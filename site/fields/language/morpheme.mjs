import { add, clamp, lerp, phase, polar, range, smoother } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { word, wordWidth } from "./parts.mjs";

// The word "lock" is a padlock. Its body is a word tile, the o is the keyhole, and the pieces that change its meaning click into its sides.
const Z = 150, HY = Z * 0.67, E = Z * 0.17, STEP = 224, SLIDE = 92;
const ROOTS = ["lock", "read", "think", "break", "bear", "teach", "wash"];
const tick = (b) => { const i = Math.floor(b), f = b - i; return i + smoother(clamp(f)); };
// On a wide page un waits on the left of the lock and able on the right. On a phone un waits above it and able below, so the lock goes up or down to meet them.
const lockAt = (s, tall) => (tall ? [-34 * smoother(clamp(Math.abs(s.x) * 2)), s.x * 116] : [s.x * SLIDE, 0]);
const joins = (u) => [phase(u, 0, 0.46), phase(u, 0.64, 1)]; // the first piece clicks on, then the second

function shackle(g, look, o, snap, long = 0) { // o: 0 shut, 1 sprung open and swung round on its long leg
  const steel = mix(look.bone, look.night, 0.42), th = 0.72 * o, up = 86 * o, R = 94, T = 42, foot = lerp(-62, -134, snap);
  const rx = R * Math.cos(th), xc = R - rx, top = -186 - long - up, arc = range(33, (i) => { const a = Math.PI * (1 - i / 32); return [xc + rx * Math.cos(a), top - R * Math.sin(a)]; });
  const cutBack = snap > 0.02 ? 17 : 0, line = [[xc - rx, foot - up - cutBack], ...arc, [R, -40]], put = (d) => line.map((p) => add(p, d));
  if (snap > 0) { // the end that broke off is still stuck in its hole
    const stub = [[-R - T / 2, -60], [-R - T / 2, -142], [-R - 10, -151], [-R, -139], [-R + 11, -153], [-R + T / 2, -143], [-R + T / 2, -60]];
    g.with({ alpha: clamp(snap * 40) }, () => g.poly(stub, { fill: g.linear([-R - 21, 0], [-R + 21, 0], [[0, shade(steel, 0.3)], [1, shade(steel, -0.4)]]), stroke: look.edge, width: 1.5 }));
  }
  g.line(put([9, 14]), { stroke: look.shadow, thick: T, alpha: 0.22, cap: "butt" });
  g.line(line, { stroke: look.edge, thick: T + 3.4, cap: "butt" }).line(line, { stroke: steel, thick: T, cap: "butt" });
  // light from the upper left: a bright line on the left of each leg and over the bow, a dark one opposite
  // where the bar runs along the light, high on the right, both thin out and change sides
  const out = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d]; }), sun = out.map((n) => clamp((-0.72 * n[0] - 0.69 * n[1]) / 0.72, -1, 1));
  const band = (off, half, fill, alpha) => { const edge = (v) => line.map((p, i) => add(p, out[i], off * sun[i] + v * half(Math.abs(sun[i])))); g.poly([...edge(1), ...edge(-1).reverse()], { fill, alpha }); };
  band(-11.5, (k) => 8.6 * smoother(k), shade(steel, -0.42), 0.6); band(10, (k) => 2 + 4.6 * k, look.bone, 0.28); band(10, (k) => 0.8 + 2.2 * k, shade(look.bone, 0.4), 0.9);
  const fx = xc - rx, fy = foot - up; // its end: a notch for the latch, or a broken edge
  if (snap > 0.02) { const jag = [[fx - 21, fy - 18], [fx - 21, fy - 8], [fx - 10, fy - 16], [fx, fy - 4], [fx + 11, fy - 17], [fx + 21, fy - 8], [fx + 21, fy - 18]]; g.poly(jag, { fill: g.linear([fx - 21, 0], [fx + 21, 0], [[0, shade(steel, 0.3)], [0.4, steel], [1, shade(steel, -0.4)]]) }).line(jag, { stroke: look.edge, width: 1.6 }); }
  else g.line([[fx - 22, fy], [fx + 22, fy]], { stroke: look.edge, width: 1.6 }).poly([[fx + 22, fy - 12], [fx + 9, fy - 16], [fx + 9, fy - 27], [fx + 22, fy - 31]], { fill: look.hollow, stroke: look.edge, width: 1.1 });
}

function body(g, look, w) {
  const c = look.breath, x = w / 2, r = 15, side = (k) => [[k * x, HY - r], [k * x, HY * 0.3], [k * (x - E), HY * 0.46], [k * (x - E), -HY * 0.46], [k * x, -HY * 0.3], [k * x, -HY]];
  const shape = [...range(7, (i) => polar(r, (1 - i / 6) * Math.PI / 2, [x - r, HY - r])), ...side(1).slice(1), ...side(-1).reverse().slice(0, -1), ...range(7, (i) => polar(r, (1 + (1 - i / 6)) * Math.PI / 2, [-x + r, HY - r]))];
  g.poly(shape.map((p) => add(p, [5, 9])), { fill: look.shadow, alpha: 0.32 });
  // the collar the shackle goes into
  g.rect(-136, -HY - 15, 272, 24, { r: 7, fill: g.linear([0, -HY - 15], [0, -HY + 6], [[0, shade(c, 0.34)], [0.4, shade(c, -0.05)], [1, shade(c, -0.42)]]), stroke: look.edge, width: 1.4 });
  g.poly(shape, { fill: g.linear([-x * 0.7, -HY], [x * 0.5, HY * 1.5], [[0, shade(c, 0.3)], [0.3, c], [0.65, shade(c, -0.03)], [1, shade(c, -0.22)]]), stroke: look.edge, width: 1.7 });
  g.line([[-x + 6, -HY + 7], [x - 8, -HY + 7]], { stroke: shade(c, 0.62), width: 1.6, alpha: 0.9 });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const p = [sx * (x - 20), sy * (HY - 20)]; g.circle(add(p, [1.5, 2]), 8, { fill: look.edge, alpha: 0.4 }).circle(p, 7.4, { fill: g.radial(p, 8, [[0, shade(c, 0.5)], [1, shade(c, -0.25)]], add(p, [-3, -3])), stroke: look.edge, width: 1.1 }); }
  const W = g.measure("lock", Z), o = -W / 2 + g.measure("l", Z) + g.measure("o", Z) / 2, y = Z * 0.04;
  g.type("lock", [0, y], Z, { fill: look.ink });
  const ky = y + Z * 0.035; g.poly([[o - 3.4, ky], [o + 3.4, ky], [o + 7, ky + 23], [o - 7, ky + 23]], { fill: look.ink }).circle([o, ky], 8, { fill: look.ink });
  return { W, crack: -W / 2 + g.measure("lo", Z) };
}

function padlock(g, look, at, w, open, snap, cut, long) {
  g.with({ at }, () => {
    if (cut < 0.001) { shackle(g, look, open, snap, long); body(g, look, w); return; }
    const xc = -g.measure("lock", Z) / 2 + g.measure("lo", Z) + 1, zig = [[xc + 9, -HY - 40], [xc + 5, -HY + 24], [xc - 7, -40], [xc + 7, 2], [xc - 6, 44], [xc + 6, HY - 14], [xc, HY + 40]], big = 420, k = smoother(cut);
    const half = (sx, d, rot) => g.with({ at: d, rot }, () => {
      if (sx > 0) shackle(g, look, open, 0, long);
      g.with({ clip: [...zig, [sx * big, HY + 40], [sx * big, -HY - 40]] }, () => { body(g, look, w); const edge = [[xc + 6, -HY - 15], ...zig.slice(1, -1), [xc + 5, HY]]; g.line(edge, { stroke: shade(look.breath, -0.5), thick: 20 * k, cap: "butt" }).line(edge, { stroke: look.edge, width: 3.2, cap: "butt" }); });
    });
    half(1, [58 * k, -4 * k], 0.07 * k); half(-1, [-78 * k, 58 * k], -0.17 * k);
  });
}

// The chain it holds shut: steel 24 thick and links 72 apart, three times as far, as real chain is made. Links lie flat and stand on edge in turn.
const WIRE = 24, PITCH = 72, LOOP = [...range(17, (i) => polar(27, -Math.PI / 2 + (i / 16) * Math.PI, [21, 0])), ...range(17, (i) => polar(27, Math.PI / 2 + (i / 16) * Math.PI, [-21, 0]))];
/** Both ends of the chain, hooked over the bow of the shackle. o: how far the shackle is open. hold: 0 out of sight, 1 on the lock. */
function chain(g, look, at, o, long, hold, tall) {
  if (hold <= 0) return; const c = mix(look.bone, look.night, 0.52), R = 94 * Math.cos(0.72 * o), a0 = tall ? 0.66 : 0.06, bend = 0.0003, off = 1500 * (1 - hold) ** 1.5;
  const place = (d) => { const a = a0 + bend * d; return { at: [R * Math.cos(a0) + (Math.sin(a) - Math.sin(a0)) / bend, -R * Math.sin(a0) + (Math.cos(a) - Math.cos(a0)) / bend], rot: -a }; }, links = range(19, (k) => [k, place(15 + k * PITCH + off)]), loop = [...LOOP, LOOP[0], LOOP[1]], pill = { r: WIRE / 2 };
  for (const sx of [1, -1]) g.with({ at: add(at, [94 - R, -186 - long - 86 * o]), scale: [sx, 1] }, () => {
    for (const [k, p] of links) g.with({ ...p, at: add(p.at, [9 * sx, 14]) }, () => (k % 2 ? g.line(loop, { stroke: look.shadow, thick: WIRE, alpha: 0.22, cap: "butt" }) : g.rect(-60, -12, 120, 24, { ...pill, fill: look.shadow, alpha: 0.22 })));
    for (const [k, p] of links) if (k % 2) g.with(p, () => { g.line(loop, { stroke: look.edge, thick: WIRE + 3.2, cap: "butt" }).line(loop, { stroke: c, thick: WIRE, cap: "butt" }).line(loop.map((q) => add(q, [2 * sx, 4])), { stroke: shade(c, -0.4), thick: 9, alpha: 0.5, cap: "butt" }).line(loop.map((q) => add(q, [-2 * sx, -5])), { stroke: shade(look.bone, 0.3), thick: 4, alpha: 0.75, cap: "butt" }); });
    for (const [k, p] of links) if (k % 2 === 0) g.with(p, () => { g.rect(-60, -12, 120, 24, { ...pill, fill: g.linear([0, -12], [0, 12], [[0, shade(c, 0.2)], [0.22, shade(look.bone, 0.2)], [0.42, c], [1, shade(c, -0.5)]]), stroke: look.edge, width: 1.5 }); });
  });
}

/** A steel bar under the pieces that hold together. It slides out from behind them, so whatever was joined first sits on the inner one. */
function bar(g, look, x0, x1, y, drop, k, T = 11) {
  if (k <= 0) return; const c = mix(look.bone, look.night, 0.42), b = y + lerp(-14, drop, k), top = y - 40, shape = [[x0, top], [x0, b - 8], [x0 + 8, b], [x1 - 8, b], [x1, b - 8], [x1, top], [x1 - T, top], [x1 - T, b - T], [x0 + T, b - T], [x0 + T, top]];
  g.poly(shape.map((p) => add(p, [5, 9])), { fill: look.shadow, alpha: 0.3 }).poly(shape, { fill: g.linear([0, b - T], [0, b], [[0, shade(c, 0.42)], [0.45, c], [1, shade(c, -0.4)]]), stroke: look.edge, width: 1.4 });
}

const cycle = (t) => 0.5 - 0.5 * Math.cos(t * 1.5);
const meaning = (x) => (x < -0.82 ? "un, then able: a lock that can be unlocked" : x < -0.4 ? "un and lock: undo the lock" : x > 0.82 ? "able, then un: a thing that cannot be locked, with its shackle broken" : x > 0.4 ? "lock and able: it can be locked" : "three loose pieces, un, lock and able");

export default {
  ask: "What is the smallest piece of a word that still means something?",
  live: true, still: 1.75,
  opening: { un: 1, able: 1, a: 1, b: 1, gap: 44, open: 0, can: 0, cut: 0, belt: 0, load: 0, x: 0, sort: 0, long: 1, hold: 0 },
  frame: [-450, -330, 1000, 470], tall: [-430, -930, 912, 880],
  title: { set: { a: 0, b: 0, open: 1, long: 0 }, frame: [-500, -425, 1100, 560], tall: [-290, -640, 580, 1000], at: "bl", room: [0, 0.03, 1, 0.72], tallRoom: [0, 0.085, 1, 0.775] },
  beats: [
    { say: "Unlockable is one word built from three pieces. Each piece brings a meaning of its own.", set: { hold: 1 }, at: "bl" },
    { say: "Take the middle one. Say lock, and one thing comes to mind: something held shut.", set: { un: 0, able: 0, b: 0, a: 0, hold: 1 }, frame: [-215, -320, 430, 450], tall: [-215, -560, 430, 710], at: "r" },
    { say: "Cut it again, and the meaning is gone.", size: "l", set: { un: 0, able: 0, a: 0, b: 0, cut: 1 }, frame: [-262, -165, 500, 350], tall: [-272, -470, 540, 700], at: "l", room: [0.34, 0, 1, 1] },
    { say: "Lock is as small as meaning goes, and that makes it a morpheme. Un is one too. Here it means undo it, and the lock springs open.", set: { able: 0, b: 0, open: 1 }, frame: [-450, -410, 680, 560], tall: [-450, -650, 660, 700], at: "r" },
    { say: "Able means it can be done. A lock is unlockable when it can be opened.", set: { can: 1, open: 1 }, frame: [-436, -458, 940, 575], tall: [-430, -760, 912, 700], at: "r", room: [0, 0, 1, 1] },
    { say: "Swap the middle, and the same two ends build new words. In unbreakable and unreadable, un means not. A small set of pieces makes a great many words.", set: { belt: 3, load: 1, long: 0 }, frame: [-470, -345, 1040, 690], tall: [-460, -574, 1010, 1130], at: "tr", room: [0.005, 0, 0.7, 1] },
    { say: "The order of joining matters too. Fix un to lock first, and you undo the lock. Then add able: it can be unlocked.", set: { a: 0, b: 0, x: -1, sort: 1 }, frame: [-560, -395, 1010, 668], tall: [-464, -735, 912, 920], at: "bl", room: [0.02, 0.03, 0.98, 0.735] },
    { say: "Fix able to lock first, and it can be locked. Then un means not: it cannot be locked. Each piece is as small as meaning goes, and it changes whatever it joins.", set: { a: 0, b: 0, x: 1, sort: 1 }, frame: [-380, -395, 1010, 668], tall: [-464, -503, 912, 920], at: "bl", room: [0.02, 0.03, 0.98, 0.735] },
  ],
  play: { say: "Slide the lock to un first, or to able first. Make the same three pieces mean two different things.", set: { a: 0, b: 0, x: 0, sort: 1 }, frame: [-560, -400, 1160, 672], tall: [-480, -660, 940, 1170], at: "bl" },
  handles: [{ key: "x", min: -1, max: 1, label: "Which piece the lock joins first, un or able", value: (s) => meaning(s.x), from: 7, at: (s, env) => add(lockAt(s, env.tall), [0, env.tall ? 102 : 80]) }],
  draw(g, s, { look, tall, t }) {
    const turned = s.belt * (1 - phase(s.sort, 0, 0.7)), belt = tick(turned), i = Math.min(ROOTS.length - 2, Math.floor(belt)), f = belt - i, W = ROOTS.map((r) => wordWidth(g, r, Z)), wR = lerp(W[i], W[i + 1], f), wU = wordWidth(g, "un", Z), wA = wordWidth(g, "able", Z);
    const x = s.x * phase(1 - s.load, 0.45, 1), L = lockAt({ x }, tall), left = clamp(-x), right = clamp(x), order = s.sort, [l1, l2] = joins(left), [r1, r2] = joins(right);
    // how firmly each end piece is joined
    const a = Math.max(s.a, l1, r2), b = Math.max(s.b, r1, l2), slip = 40 * Math.sin(Math.PI * (turned - Math.floor(turned)));
    const jU = [-(wR + wU) / 2 - slip, 0], jA = [(wR + wA) / 2 + slip, 0];
    const to = (p) => [p[0] - L[0], p[1] - L[1]], freeU = tall ? to([lerp(-90, -328, order), lerp(-505, -385, order)]) : [jU[0] - lerp(s.gap, SLIDE + x * SLIDE, order), 0], freeA = tall ? to([lerp(70, 286, order), lerp(238, 330, order)]) : [jA[0] + lerp(s.gap, SLIDE - x * SLIDE, order), 0];
    // on a phone a loose piece moves clear of the lock first, then up or down beside it, and only then in
    const ease = (from, end, k, side) => { if (!tall) return add([lerp(from[0], end[0], k), 0], L); const by = end[0] + side * 34; return add([lerp(from[0], by, smoother(clamp(k / 0.45))) + (end[0] - by) * smoother(clamp((k - 0.74) / 0.26)), lerp(from[1], end[1], smoother(clamp((k - 0.22) / 0.52)))], L); };
    const U = add(ease(freeU, jU, a, -1), [-1100 * (1 - s.un), 60 * (1 - s.un)]), A = add(ease(freeA, jA, b, 1), [1100 * (1 - s.able), 60 * (1 - s.able)]);
    const lift = s.hold > 0 ? phase(s.open, 0, 0.4) : s.open, spring = lift + Math.sin(Math.PI * lift) * 0.16, // the shackle waits for the chain, then shuts
      snap = phase(right, 0.85, 1), undo = phase(left, 0.32, 0.5), open = Math.max(lerp(spring, cycle(t), s.can), lerp(undo + 0.16 * Math.sin(Math.PI * undo), cycle(t), l2), snap * 0.92);
    const long = tall ? 150 * s.long : 0;
    if (s.load > 0) {
      const y = (k) => (k - belt) * STEP + 1500 * (1 - s.load) * (k ? 1 : 0), end = y(ROOTS.length - 1) + 60, n = look.lining;
      const top = Math.max(y(0), y(1) - STEP); g.poly([[-84, top], [84, top], [84, end], [-84, end]], { fill: g.linear([-84, 0], [84, 0], [[0, shade(n, -0.1)], [0.4, n], [1, shade(n, -0.3)]]), stroke: look.edge, width: 1.3 });
      for (let k = 1; k < ROOTS.length; k++) word(g, look, ROOTS[k], [0, y(k)], { size: Z, left: "slot", right: "slot" });
    }
    if (order > 0.5) { // the bars that show what was joined first
      const x0 = L[0] - W[0] / 2, x1 = L[0] + W[0] / 2, y = L[1] + HY, m = left ? [x0 - wU + 24, x1 - 14, phase(left, 0.34, 0.48), phase(left, 0.88, 1)] : [x0 + 14, x1 + wA - 24, phase(right, 0.34, 0.48), phase(right, 0.88, 1)], z = tall ? 1.45 : 1;
      bar(g, look, x0 - wU + 6, x1 + wA - 6, y, tall ? 158 : 96, m[3], 11 * z); bar(g, look, m[0], m[1], y, 22 * z, m[2], 11 * z);
    }
    padlock(g, look, add(L, [0, -belt * STEP]), W[0], open, snap, s.cut, long); // on a phone it is a long-shackle lock, to use the height of the page
    const split = smoother(s.cut); // the chain rides along on the shackle and lets go once the broken half has set its leg free
    chain(g, look, add(L, [72 * split, -4 * split]), open, long, s.hold <= 0 ? 0 : s.cut > 0 ? 1 - phase(s.cut, 0.44, 0.86) : phase(s.hold, 0.2, 0.66), tall);
    word(g, look, "un", U, { size: Z, color: look.tongue, right: "tab", lift: 0.75 * (1 - smoother(clamp(a))), turn: -0.05 * (1 - a) });
    word(g, look, "able", A, { size: Z, color: look.leaf, left: "tab", lift: 0.75 * (1 - smoother(clamp(b))), turn: 0.035 * (1 - b) });
    // the meaning of the first pair stays under its own bar, and the meaning of the whole word goes under the bar around it
    const says = (text, u, one, x) => { const k = one ? phase(u, 0.36, 0.48) : phase(u, 0.9, 1); if (k > 0) g.type(text, [x, L[1] + HY + (tall ? (one ? 88 : 224) : one ? 56 : 138) - 14 * (1 - k)], tall ? (one ? 74 : 96) : one ? 44 : 58, { italic: true, fill: one ? look.soft : look.ink, alpha: k }); };
    if (order > 0.5) { const all = L[0] + (wA - wU) / 2; says("undo the lock", left, true, L[0] - wU / 2); says("can be unlocked", left, false, all); says("can be locked", right, true, L[0] + wA / 2); says("cannot be locked", right, false, all); }
  },
  notes: {
    answer: "The smallest piece of a word that means something is a morpheme. Unlockable has three: un, lock and able. Lock can stand on its own as a word, while un only works when it is joined to something. Cut any of them further and the meaning is gone. What is left is only letters and sounds.",
    meet: [["The s in cats", "One letter, one hiss of sound, and it means more than one. It is among the shortest morphemes in English."], ["Elephant", "Three beats long and still a single morpheme. No part of it means part of an elephant."], ["Words you have never read", "If someone calls a cake unshareable, you understand at once, because you know the pieces."], ["Turkish", "Endings line up one after another. {tr:Evlerimizde} is a single word for “in our houses”: house, more than one, our, in."]],
    number: ["8", "English has only eight endings that change a word’s form, such as the s in cats and the ed in walked. Old English had many more."],
    wrong: ["A morpheme is another name for a syllable.", "A syllable is a beat of sound. A morpheme is a piece of meaning. Elephant has three syllables and one morpheme. Cats has one syllable and two morphemes."],
    about: { name: "Morpheme", wiki: "https://en.wikipedia.org/wiki/Morpheme" }, see: ["ai/token", "mechanics/pin-tumbler-lock", "language/syllable", "language/compound"],
  },
};
