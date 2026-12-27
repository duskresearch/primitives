// The mouth from inside. One hump of tongue moves about three centimeters, and every vowel is a place it stops at.
// bx, by is the middle of that hump. The rest of the mouth, and the two notes it rings with, follow from where the hump is.
import { P, TAU, add, along, clamp, dist, lerp, mod, part, polar, range, rad, smooth, through, turn, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { REST, SOUNDS, even, head, lipsOf, ribbon, tract } from "./parts.mjs";
import { air, neck } from "./_consonant.mjs";

// a word for each place, the sound in SOUNDS, its two lowest notes in hertz (men, Peterson and Barney 1952), the station where the tongue parts the air, and where its name goes
const MAP = [["beet", "ee", 270, 2290, 27, -1], ["bit", "i", 390, 1990, 26, -1], ["bet", "e", 530, 1840, 24, -1], ["bat", "a", 660, 1720, 20, -1], ["spa", "ah", 730, 1090, 15, 1], ["law", "aw", 570, 840, 15, 1], ["go", "o", 500, 900, 16, 1], ["book", "u", 440, 1020, 20, -1], ["moon", "oo", 300, 870, 19, 1], ["the", "uh", 500, 1500, 22, 1]].map(([word, key, f1, f2, gate, side]) => ({ word, f1, f2, gate, side, ...SOUNDS[key] }));
const TOP = 46, KEYS = [...Object.keys(REST), "f1", "f2", "gate", "loud"], WAVE = 150;
const inside = ([x, y]) => { const b = clamp(y, 13, 46); return [clamp(x, lerp(80, 104, (b - 13) / 33), 130), b]; };
/** Everything about the mouth from where the tongue is, and how far the lips are pushed. */
function mouth(s) {
  const i = clamp(Math.floor(s.v), 0, 7), [bx, by] = inside(P(P([MAP[i].bx, MAP[i].by], [MAP[i + 1].bx, MAP[i + 1].by], smooth(s.v - i)), [s.bx, s.by], s.free)), o = {}; let W = 0, best = null;
  for (const k of KEYS) o[k] = 0;
  for (const m of MAP) { const d = dist([bx, by], [m.bx, m.by]), w = 1 / (d * d + 0.02) ** 2; W += w; for (const k of KEYS) o[k] += w * m[k]; if (!best || d < best.d) best = { d, m }; }
  for (const k of KEYS) o[k] /= W;
  const own = o.round; o.round = s.push > 0 ? lerp(own, 1, s.push) : own * (1 + s.push); o.lip *= 1 - 0.3 * (o.round - own); o.f2 *= 1 - 0.2 * (o.round - own);
  return { ...o, bx, by, extra: o.round - own, near: best };
}
/** The voice d units from the lips: one clap of the folds rings the two rooms, then the next. */
const ring = (f1, f2, x) => { let y = 0; for (let k = 0; k < 3; k++) { const q = (mod(x, 1) + k) / 120; y += Math.exp(-220 * q) * Math.sin(TAU * f1 * q) + 0.5 * Math.exp(-260 * q) * Math.sin(TAU * f2 * q); } return y / 1.3; };
const spacing = (f) => 7000 / f; // rings of sound are drawn this far apart, so a high note has close rings
const cutAt = (T, i) => { const a = clamp(Math.floor(i), 0, T.way.length - 2), u = clamp(i - a), A = T.way[a], B = T.way[a + 1]; return [P(A.out, B.out, u), P(A.in, B.in, u)]; };
const room = (T, i0, i1) => { const n = Math.max(3, Math.ceil(i1 - i0)), q = range(n + 1, (i) => cutAt(T, lerp(i0, i1, i / n))).map(([a, b]) => { const c = P(a, b, 0.5); return [P(c, a, 0.93), P(c, b, 0.93)]; }); return through([...q.map((x) => x[0]), ...q.map((x) => x[1]).reverse()], 4, true); };
const big = (look) => shade(look.night, 0.34);
/** 1 where the big room is the one at the back (beet), 0 where the tongue pinches the throat and the big room is in front (spa). Measured on the drawing. */
const area = (p) => Math.abs(p.reduce((n, a, i) => { const b = p[(i + 1) % p.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0));
const bigBack = (T, gate) => { const a = area(room(T, 2, gate - 0.5)), b = area(room(T, gate + 0.5, T.way.length - 2.6)); return smooth(clamp((a / (a + b) - 0.38) / 0.09)); };
const SPOT = [-77, 54], TILT = -0.045; // where the stamp comes to rest, on the open page under the breath
// a bottle standing with its rim at 0,0: 60 mm wide, 175 mm tall. air is how deep the air in its body is.
const B = { r: 60, h: 350, neck: 19, long: 96, wall: 4 };
const glass = (k = 0) => { const n = B.neck - k, r = B.r - k; return through([[-n, 0], [-n, 40], [-n - 1, 72], [-n - 13, 96], [-r + 5, 116], [-r, 146], [-r, 220], [-r, B.h - 26], [-r + 5, B.h - 7 - k], [-r + 20, B.h - k]], 6).concat(through([[r - 20, B.h - k], [r - 5, B.h - 7 - k], [r, B.h - 26], [r, 220], [r, 146], [r - 5, 116], [n + 13, 96], [n + 1, 72], [n, 40], [n, 0]], 6)); };
/** The note of a bottle, from the size of its air and its neck, in hertz (Helmholtz). Sizes in units of half a millimeter. */
const bottleNote = (deep) => { const m = 0.0005, area = Math.PI * ((B.neck - B.wall) * m) ** 2, vol = Math.PI * ((B.r - B.wall) * m) ** 2 * deep * m; return (343 / TAU) * Math.sqrt(area / (vol * (B.long * m + 1.5 * (B.neck - B.wall) * m))); };

export default {
  ask: "Your throat makes the same buzz for ee and for ah. Why do they sound so different?",
  live: true, still: 0.62,
  opening: { v: 4, bx: 80, by: 13, free: 0, push: 0, mark: 0, fan: 0, stamp: 0, pins: 0, level: 0, glass: 0, rooms: 0, blow: 0 },
  frame: [-70, -95, 270, 230], tall: [-55, -120, 255, 300],
  title: { set: { v: 4 }, frame: [-62, -88, 262, 214], tall: [-50, -100, 240, 290], room: [0.37, 0.06, 1.03, 1.02] },
  beats: [
    { say: "Say ah. The jaw drops, the tongue lies low, and the breath runs out through a wide open mouth.", at: "l", set: { v: 4 }, frame: [-90, -75, 320, 290], tall: [-75, -130, 280, 330] },
    { say: "Now say ee. The throat buzzes as before, but the tongue climbs up and forward until only a narrow gap is left under the roof of the mouth.", at: "l", set: { v: 0 }, frame: [-22, -24, 170, 128], tall: [-34, -90, 165, 200] },
    { say: "Slide down from beet to bit, bet and bat, and mark the top of the tongue at each stop. There is no wall between one vowel and the next.", at: "l", set: { v: 3, mark: 4, fan: 4 }, frame: [-40, -38, 232, 180], tall: [-34, -100, 220, 260] },
    { say: "Draw the tongue back and up, through spa, law, go and book to moon. The lips push forward to help.", at: "l", set: { v: 8, mark: 9, fan: 9 }, frame: [-62, -38, 256, 190], tall: [-50, -100, 240, 270] },
    { say: "Your map of vowels is the size of a postage stamp.", size: "l", at: "bl", set: { v: 8, mark: 10, fan: 0, stamp: 1 }, frame: [-126, -26, 236, 122], tall: [-120, -94, 110, 176] },
    { say: "Blow across two bottles. The little room of air above the water rings high, and the big room rings low.", at: "tl", set: { v: 8, mark: 10, stamp: 2, level: 1, glass: 1, blow: 1 }, frame: [-620, -222, 700, 640], tall: [-560, -130, 420, 530], room: [0.04, 0.06, 1, 1.02] },
    { say: "The tongue parts the air in your mouth into two rooms. For ee, the big one at the back rings low and the little one in front rings high.", at: "l", set: { v: 0, mark: 10, stamp: 2, rooms: 1 }, frame: [-34, -51, 236, 212], tall: [-34, -90, 232, 270] },
    { say: "For ah the throat is pinched and the mouth is wide, and the two notes draw close together. The tongue changed the rooms, the rooms changed the notes, and your ear hears a new vowel.", at: "l", set: { v: 4, mark: 10, stamp: 2, rooms: 1 }, frame: [-110, -55, 330, 270], tall: [-60, -110, 262, 300] },
  ],
  play: { say: "Drag the tongue until you find moon. Then go back to beet and push the lips forward. That is the u in French {fr:tu}.", at: "l", set: { v: 0, free: 1, mark: 10, stamp: 2, pins: 1 }, frame: [-118, -38, 330, 230], tall: [-96, -120, 300, 320] },
  handles: [
    { key: "bx", keys: ["bx", "by"], ranges: [[80, 130], [13, 46]], label: ["Tongue forward or back", "Tongue high or low"], from: 9, value: (s) => { const m = mouth(s), at = m.near.d < 3 ? `The vowel of ${m.near.m.word}` : `Near the vowel of ${m.near.m.word}`; return `${at}: the two notes are about ${Math.round(m.f1 / 10) * 10} and ${Math.round(m.f2 / 10) * 10} hertz`; }, at: (s) => { const m = mouth(s); return [m.bx, m.by - TOP]; }, drag: (p) => { const q = inside([p[0], p[1] + TOP]); return { bx: q[0], by: q[1] }; } },
    { key: "push", min: -1, max: 1, label: "Lips pulled back or pushed forward", from: 9, value: (s) => { const m = mouth(s); return m.near.m.word === "beet" && m.extra > 0.55 ? "Lips pushed forward, tongue at beet: the u in French tu" : s.push > 0.3 ? "Lips pushed forward" : s.push < -0.3 ? "Lips pulled back" : "Lips at rest"; }, at: (s) => [-15 - 13 * mouth(s).round, -12] },
  ],
  thumb: 0, strip: [0, 4, 6, 7],
  draw(g, s, env) {
    const { look, t } = env, E = look.edge, m = mouth(s), T = tract({ ...m, voice: 1 - s.blow }), M = lipsOf(T), buzz = t * 9;
    // ---- two bottles, coming up from below the page
    if (s.glass > 0.004) for (const [i, x, deep, tint] of [[0, -210, 26, look.leaf], [1, -430, 236, big(look)]]) bottle(g, look, [x, 27 + 560 * (1 - smooth(part(s.glass, i * 0.18, 0.78 + i * 0.18)))], deep, tint, t, s.glass);
    // ---- the voice outside the lips: every clap of the folds, ringing with the two notes of this mouth
    const L = s.level, line = even(through([[-14, 5], [-48, lerp(1, 5, L)], [-92, lerp(-26, 5, L)], [-146, lerp(-74, 4, L)], [-215, lerp(-146, 3, L)], [-420, lerp(-370, 4, L)], [-1300, lerp(-1300, 0, L)]], 10), 1.5).map((p, i) => (i < 40 ? P(add(M.p, [5 - i * 1.5, 0]), p, smooth(i / 40)) : p));
    const seen = line.filter((p, i) => i < 60 || (p[0] > env.view[0] - 60 && p[1] > env.view[1] - 60));
    ribbon(g, look, seen, { w: (i) => { const d = i * 1.5, k = smooth(clamp(d / 85)); return lerp(M.root, lerp(28 * (0.4 + 0.6 * m.loud), 9, s.blow), k) + (1 - s.blow) * 14 * k * ring(m.f1, m.f2, t * 0.32 - d / WAVE); }, cast: [8, 12] });
    // ---- the word this place belongs to, printed on the breath
    const tu = clamp((m.extra - 0.55) / 0.3) * (m.near.m.word === "beet" ? 1 : 0), on = smooth(clamp((4.6 - m.near.d) / 2)) * (1 - s.blow) * (1 - smooth(clamp(1 - Math.abs(s.stamp - 1)))), far = env.tall ? 44 : clamp(262 * g.px, 48, 124), at = along(line, far / (line.length * 1.5));
    if (on > 0.01) for (const [text, a] of [[m.near.m.word, on * (1 - tu)], ["tu", on * tu]]) if (a > 0.01) g.type(text, at.p, env.tall ? 14 : 5 + far * 0.17, { fill: look.ink, alpha: a, rot: 0.85 * Math.atan2(-at.dir[1], -at.dir[0]) });
    // ---- the head
    head(g, look, T.s, { buzz }); neck(g, look, ribbon);
    // the top of the hump at each of its stops
    MAP.slice(0, 9).forEach((q, i) => { const u = smooth(clamp(s.fan - i)); if (u < 0.01) return; g.line(upto(range(30, (n) => polar(TOP, rad(lerp(-146, -34, n / 29)), [q.bx, q.by])), u), { stroke: look.bone, width: 1.5, alpha: 0.85, cap: "round" }); });
    // ---- the two rooms of air, filling away from the gap
    if (s.rooms > 0.004) {
      const k = smooth(s.rooms), gate = m.gate, hot = cutAt(T, gate), c = P(hot[0], hot[1], 0.5), b = bigBack(T, gate), note = (u) => m.f2 * (m.f1 / m.f2) ** u; // the bigger room always has the low note and the big bottle's color
      for (const [shape, tint, f] of [[room(T, lerp(gate - 0.6, 2, k), gate - 0.5), mix(look.leaf, big(look), b), note(b)], [room(T, gate + 0.5, lerp(gate + 0.6, T.way.length - 2.6, k)), mix(big(look), look.leaf, b), note(1 - b)]]) {
        g.poly(shape, { fill: tint, stroke: E, width: 1.2 }); const gap = spacing(f), n = Math.min(60, Math.ceil(190 / gap));
        g.with({ clip: shape }, () => { for (let i = 0; i < n; i++) { const r = (i + mod(t * 1.1, 1)) * gap; g.circle(c, r, { stroke: shade(tint, 0.62), width: 1.5, alpha: 0.85 * k * clamp(r / gap) * (1 - r / 200) }); } });
      }
      air(g, look, T, ribbon, { buzz, k: lerp(1, 0.42, k) });
    } else if (s.fan > 0.01) air(g, look, T, ribbon, { buzz });
    // ---- marks where the top of the tongue has been, then the map on its stamp
    const come = smooth(part(s.stamp, 0, 0.62)), go = smooth(part(s.stamp, 1, 1.72)), mid = [105, -17], put = (p) => add(turn(add(p, mid, -1), TILT + 0.4 * go), add(SPOT, [-300 * go, -430 * go]));
    if (s.stamp > 0.004 && s.stamp < 1.8) g.with({ at: add(SPOT, [-260 * (1 - come) - 300 * go, 40 * (1 - come) - 430 * go]), rot: TILT - 0.45 * (1 - come) + 0.4 * go }, () => stamp(g, look, mid));
    if (s.stamp < 1.8) MAP.forEach((q, i) => { const a = clamp(s.mark - i); if (a < 0.01) return; const home = [q.bx, q.by - TOP], v = smooth(part(s.stamp, 0.34 + i * 0.03, 0.68 + i * 0.03)), p = v > 0 ? add(P(home, put(home), v), [0, -30 * Math.sin(Math.PI * v)]) : home; bead(g, look, add(p, [0, -46 * (1 - smooth(a)) ** 2]), 2.1, a); if (s.stamp > 0.93 && (env.tall || g.px < 0.5)) g.label(q.word, add(p, [q.side * (env.tall ? 3.5 : 4.4), 0.3]), { size: env.tall ? 13 : 20, anchor: q.side < 0 ? "end" : "start", serif: true, italic: true, color: look.ink, alpha: clamp((s.stamp - 0.93) * 16) * (1 - clamp(go * 4)) }); });
    if (s.pins > 0.004) MAP.forEach((q, i) => { const a = part(s.pins, i * 0.05, 0.5 + i * 0.05); if (a > 0.01) bead(g, look, [q.bx, q.by - TOP - 150 * (1 - smooth(a))], 2.3, clamp(a * 5)); });
  },
  notes: {
    answer: "A vowel is an open stream of breath shaped by the tongue. The throat makes the same buzz every time. As the tongue moves, it changes the sizes of the air spaces behind and in front of it. Those spaces ring with notes of their own, and the two lowest tell your ear if it is ee, ah or oo.",
    meet: [
      ["Letters and sounds", "English writes its vowels with five or six letters, but most speakers use more than a dozen vowel sounds. Spanish uses five."],
      ["Only breath", "Breathe out ee, then ah, then oo, without your voice. Your throat has stopped buzzing, and you can still hear the note of the mouth slide down."],
      ["At the doctor", "Doctors ask for ah because it lays the tongue flat, out of the way. Say ee and the tongue climbs up and hides the throat."],
      ["An X-ray in 1917", "The phonetician Daniel Jones laid a chain of small pieces of lead along his tongue and had it X-rayed while he held four vowels. A dot on each picture marks the highest point."],
    ],
    number: ["3 cm", "About the farthest the top of the tongue moves between any two vowels in the mouth drawn here."],
    wrong: ["English has five vowels.", "It has five vowel letters, with y helping out. In many accents beet, bit, bet, bat, spa, law, go, book and moon hold nine different vowel sounds, and there are more."],
    about: { name: "Vowel", wiki: "https://en.wikipedia.org/wiki/Vowel" }, see: ["music/resonance", "music/timbre", "music/harmonics", "body/lungs"],
  },
};
function bead(g, look, p, r, a) { g.circle(add(p, [0.7, 0.9]), r, { fill: look.edge, alpha: 0.4 * clamp(a * 3) }).circle(p, r, { fill: look.bone, stroke: look.edge, width: 1.2, alpha: clamp(a * 3) }).circle(add(p, [-0.6, -0.7]), r * 0.3, { fill: shade(look.bone, 0.7), alpha: clamp(a * 3) }); }
/** A real stamp, 40 mm by 28 mm, with 14 holes to every 2 cm along its edge. Drawn around its middle. */
function stamp(g, look, mid) {
  const W = 40, H = 28, gap = 40 / 14, r = gap * 0.29, side = (n, f) => range(n, (i) => range(7, (k) => { const a = Math.PI * (1 - k / 6); return f((i + 0.5) * gap + r * Math.cos(a), r * Math.sin(a)); })).flat(), nx = Math.round((2 * W) / gap), ny = Math.round((2 * H) / gap), w = (nx * gap) / 2, h = (ny * gap) / 2;
  const edge = [[-w, -h], ...side(nx, (u, v) => [-w + u, -h + v]), [w, -h], ...side(ny, (u, v) => [w - v, -h + u]), [w, h], ...side(nx, (u, v) => [w - u, h - v]), [-w, h], ...side(ny, (u, v) => [-w + v, h - u])];
  g.poly(edge.map((p) => add(p, [2.4, 3])), { fill: look.edge, alpha: 0.38 }).poly(edge, { fill: g.linear([-w, -h], [w, h], [[0, shade(look.bone, 0.3)], [1, shade(look.bone, -0.05)]]), stroke: look.edge, width: 1 });
  const x = w - 3.6, y = h - 3.6, tone = mix(look.bone, look.leaf, 0.2);
  g.rect(-x, -y, 2 * x, 2 * y, { fill: tone, stroke: look.leaf, width: 1.4 }).line(range(26, (i) => [[-x, lerp(-y, y, (i + 0.5) / 26)], [x, lerp(-y, y, (i + 0.5) / 26)]]), { stroke: look.leaf, width: 0.7, alpha: 0.28 });
  const q = [0, 1, 2, 3, 4, 5, 6, 8].map((i) => [MAP[i].bx - mid[0], MAP[i].by - TOP - mid[1]]); g.poly(q, { fill: mix(look.bone, look.breath, 0.35), stroke: look.leaf, width: 1.6, join: "round" });
  g.type("VOWELS", [-x + 2.4, y - 3], 4.6, { fill: look.leaf, anchor: "start", track: 0.6 }).type("10", [x - 2.4, -y + 4.4], 7, { fill: look.leaf, anchor: "end" });
}
/** A bottle with its rim at `at`. The air inside is tinted, the water is clear, and the rings leave it at the note that air makes. */
function bottle(g, look, at, deep, tint, t, a) {
  const out = glass(), inn = glass(B.wall), level = 112 + deep, gap = spacing(bottleNote(deep)), E = look.edge;
  g.with({ at }, () => {
    const loud = smooth(part(a, 0.9, 1)); for (let i = 0; i < 12; i++) { const r = 16 + (i + mod((t * 34) / gap, 1)) * gap; if (r < 150 && loud > 0) g.arc([0, 0], r, rad(-158), rad(-22), { stroke: tint, width: 3, alpha: loud * (1 - (r / 150) ** 2) * clamp((r - 16) / 10) }); }
    g.shadow([26, B.h + 3], 104, 15, 0.5);
    g.poly(out.map((p) => add(p, [12, 9])), { fill: look.shadow, alpha: 0.22 }).poly(out, { fill: mix(look.ground, look.bone, 0.55) });
    g.with({ clip: inn }, () => { g.rect(-80, -4, 160, level + 4, { fill: g.linear([-60, 0], [60, 0], [[0, shade(tint, 0.2)], [0.35, tint], [1, shade(tint, -0.2)]]) }); g.rect(-80, level, 160, 400, { fill: g.linear([-60, 0], [60, 0], [[0, shade(look.bone, 0.35)], [1, mix(look.bone, look.shadow, 0.22)]]) }); g.ellipse([0, level], B.r - B.wall, 7, { fill: shade(look.bone, 0.5), stroke: mix(look.bone, look.shadow, 0.5), width: 1.1 }); });
    g.line(inn, { stroke: E, width: 0.8, alpha: 0.5 }).poly(out, { stroke: E, width: 1.5 });
    g.line(through([[-B.r + 11, 150], [-B.r + 10, 220], [-B.r + 11, B.h - 40]], 5), { stroke: shade(look.bone, 0.7), thick: 5, alpha: 0.75, cap: "round" }).line([[-B.neck + 9, 24], [-B.neck + 9, 62]], { stroke: shade(look.bone, 0.7), thick: 3, alpha: 0.75, cap: "round" });
    g.rect(-B.neck - 4, -3, 2 * B.neck + 8, 13, { r: 5, fill: mix(look.ground, look.bone, 0.75), stroke: E, width: 1.3 });
  });
}
