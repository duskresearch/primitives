import { TAU, add, clamp, lerp, mod, part, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { clock, note as pitch, plucks, steps } from "./_sound.mjs";
import { NAMES, cast, fretAt, note, pin, string } from "./parts.mjs";

// A guitar neck lying across the page, nut at the left, on a phone standing with the nut at the top. Real proportions, three units to a millimeter.
// Along the neck x runs from the nut. Across it, string 3 (G) is red and string 4 (B) is blue. The origin of the page is the fifth fret, between the two.
const K = 3, END = 650 * K, gapAt = (x) => lerp(8.5, 11.6, clamp(x / END)) * K, across = (i, x) => -(i - 2.5) * gapAt(x), fret = (n) => fretAt(n) * K;
/** Where a finger presses for fret n, a little behind the wire. */
const press = (n) => (n < 1 ? lerp(-7, press(1), n) : fret(n) - 0.38 * (fret(n) - fret(n - 1)));
const rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const HOME = [press(5), across(3.5, press(5))];
const turn = (s, tall) => (tall ? Math.PI / 2 - s.tilt * 0.9 : s.tilt), M = (s, tall, p) => rot([p[0] - HOME[0], p[1] - HOME[1]], turn(s, tall));
const half = (x) => 2.5 * gapAt(x) + 15, finger = (i, n) => [press(n), across(i, press(n))];
/** Each grip sits on its own string, beside its note: red on the nut side, blue on the other, so both stay in reach when the notes meet. */
const grip = (s, env, i, n) => M(s, env.tall, [press(n) + (i === 3 ? -31 : 31), across(i, press(n))]);
// ---- Time. A finger walks up one string, a semitone or a whole tone at a step, and rests at the top. Two notes together are plucked every PLUCK seconds.
// Each walk is set so that a still picture shows it at the top. walk() gives the fret, the fret it came from, how far along the hop is, and the seconds since the string was last plucked.
const PLUCK = 3.2, SEMIS = { list: range(13), pace: 0.44, rest: 5 }, TONES = { list: [0, 2, 4, 6], pace: 0.66, rest: 4 };
const count = (w, t) => t / w.pace + w.list.length, at = (w, k) => w.list[Math.min(mod(k, w.list.length + w.rest), w.list.length - 1)];
const walk = (w, t) => { const q = count(w, t), k = Math.floor(q), to = at(w, k), from = at(w, k - 1), u = clamp(((q - k) * w.pace) / 0.17), over = mod(k, w.list.length + w.rest) - w.list.length + 1; return { from, to, u, f: lerp(from, to, smooth(u)), since: (q - k + Math.max(0, over)) * w.pace }; };
/** Where both fingers are now, and how strongly the strings still swing. */
const now = (s, t) => { const h = walk(SEMIS, t), w = walk(TONES, t), ring = (u) => (0.25 + 0.75 * Math.exp(-0.9 * u)) * smooth(clamp(u / 0.05)); return { h, w, a: s.a + s.hops * (h.f - s.a) + s.tones * (w.f - s.a), swing: lerp(lerp(ring(mod(t, PLUCK)), ring(h.since), s.hops), ring(w.since), s.tones) }; };
const BODY = (() => { const p = through([[325, 0], [325, 52], [331, 94], [357, 126], [399, 140], [443, 135], [485, 122], [517, 117.5], [551, 123], [591, 143], [631, 167], [665, 182], [720, 184]].map(([x, y]) => [x * K, -y * K]), 8); return [...p, ...[...p].reverse().map(([x, y]) => [x, -y])]; })();
// the two swings as cords, below the neck, or beside it on a phone. One red swing is LONG units.
const BRAID = [0, 345], SIDE = [310, -300], LONG = 200, AMP = 138, R = Math.SQRT2, MEET = 5 * LONG - 5, RING = 17;

export default {
  ask: "Why does this pair of notes sound as if it has to move?",
  live: true, still: 0.3, thumb: 0, strip: [2, 4, 6, 7],
  opening: { a: 4, b: 6, two: 1, tilt: 0, hops: 0, tones: 0, inner: 0, outer: 0, lean: 0, night: 0, body: 0, cords: 0, tell: 0 },
  frame: [-300, -190, 600, 380], tall: [-180, -230, 360, 460],
  title: { set: { tilt: 0.2 }, room: [0, 0, 1, 1], frame: [-262, -102, 460, 287], tall: [-105, -165, 210, 330] },
  beats: [
    { say: "Press a guitar string at one fret after another and the note climbs in small equal steps, called semitones. After twelve of them you reach the same note again, one octave higher.", at: "bl", set: { a: 12, two: 0, hops: 1, body: 1 }, frame: [-520, -235, 1180, 520], tall: [-250, -500, 500, 1080] },
    { say: "Now go up two semitones at a time. Each of these bigger steps is a whole tone. Three of them make a tritone. It lands on fret six, six steps out of twelve, halfway through the octave.", at: "bl", set: { a: 6, two: 0, tones: 1, body: 1 }, frame: [-520, -235, 1180, 520], tall: [-250, -500, 500, 1080] },
    { say: "Here is one on two strings. Red plays B, and blue plays F, six semitones higher.", at: "tl", frame: [-190, -118, 450, 255], tall: [-140, -230, 280, 500] },
    { say: "Follow both swings from the same pin. Blue swings 1.414 times for each red swing, the square root of two. After five red and seven blue, they nearly cross together.", at: "bl", set: { cords: 1 }, frame: [-50, BRAID[1] - 195, 1130, 440], tall: [SIDE[0] - 215, SIDE[1] - 60, 430, 1160] },
    { say: "Blue gets there first. No pair of small numbers comes close enough to 1.414, so the two swings never settle into step.", at: "r", set: { cords: 1 }, room: [0, 0, 1, 1], frame: [MEET - 42, BRAID[1] - 24, 104, 48], tall: [SIDE[0] - 24.5, SIDE[1] + MEET - 39, 49, 80] },
    { say: "Something else pulls harder. Each note is one fret from a place to rest. B leans up toward C. F leans down toward E.", at: "bl", flood: "ebony", set: { inner: 1, lean: 1, night: 1 }, frame: [-150, -84, 300, 180], tall: [-85, -150, 170, 300] },
    { say: "Slide each in by one fret, and the tension is gone.", size: "l", at: "tl", flood: "ebony", set: { inner: 1, a: 5, b: 5, night: 1 }, frame: [-165, -120, 330, 200], tall: [-95, -170, 190, 330] },
    { say: "Or step both out, to A sharp and F sharp, and they settle there too. Rest is one small step away on either side. So many songs end by taking that step that your ear waits for it.", at: "bl", flood: "ebony", set: { outer: 1, a: 3, b: 7, night: 1 }, frame: [-260, -120, 540, 260], tall: [-120, -260, 240, 540] },
  ],
  play: { say: "Try to lose the tension by sliding both notes the same way. It follows. Then move them one fret in opposite directions.", at: "bl", set: { a: 4, b: 6, outer: 0, night: 0, body: 1, tell: 1 }, frame: [-300, -180, 580, 345], tall: [-90, -240, 224, 470] },
  handles: [["a", 3, 3, 6, "red", 7], ["b", 4, 4, 7, "blue", 11]].map(([key, i, min, max, color, open]) => ({ key, min, max, step: 1, label: `Fret of the ${color} note`, from: 9, at: (s, env) => grip(s, env, i, s[key]), value: (s) => `Fret ${Math.round(s[key])}, ${NAMES[(open + Math.round(s[key])) % 12]}. The notes are ${gap(s)} semitones apart` })),
  audioLabel: "Hear the notes",
  audio(ac, out) { // the open strings are G, 14 semitones below the A of 440, and B, 10 below
    const pick = plucks(ac, out), on = steps(ac), RED = -14, BLUE = -10; let a0 = null, b0 = null;
    return { update(s, env) {
      const t = clock(ac, env), one = s.hops > 0.5 ? SEMIS : s.tones > 0.5 ? TONES : null, a = Math.round(s.a), b = Math.round(s.b);
      if (one) { on("walk", count(one, t), 1 / one.pace, (when, k) => { if (mod(k, one.list.length + one.rest) < one.list.length) pick(pitch(RED + at(one, k)), { when, loud: 0.95, long: 1.8 }); }); a0 = null; return; }
      const both = (when) => { pick(pitch(RED + a), { when, loud: 0.85, long: 4 }); pick(pitch(BLUE + b), { when, loud: 0.85 * s.two, long: 4 }); };
      on("pair", t / PLUCK, 1 / PLUCK, both);
      if (a0 != null && a !== a0) pick(pitch(RED + a), { loud: 0.7, long: 3 }); if (b0 != null && b !== b0) pick(pitch(BLUE + b), { loud: 0.7, long: 3 }); a0 = a; b0 = b;
    }, stop() {} };
  },
  draw(g, s, env) {
    const { look, view, tall, t } = env; const cords = clamp(s.cords * 3), body = clamp(s.body * 3); // drawn in full for most of the camera's move, never half there
    // on the way back into the dark the cords rise behind the neck, so the camera never crosses empty ground
    const near = 4 * s.cords * s.night; if (cords > 0.01) g.with({ alpha: cords, at: tall ? [-100 * near, 0] : [0, -78 * near] }, () => braid(g, look, view, tall, 1 - near)); if (s.cords > 0.99) return;
    const lean = s.lean * 0.13 * (0.5 - 0.5 * Math.cos(t * 2.1)), { h, w: tone, a: a1, swing } = now(s, t), a = a1 + lean, b = s.b - lean, m = (p) => M(s, tall, p), w = turn(s, tall), down = (p) => rot(p, -w), n = 4 + s.b - a1;
    g.with({ rot: w, alpha: clamp(3 - 3 * s.cords) }, () => g.with({ at: [-HOME[0], -HOME[1]] }, () => {
      neck(g, look, down, tall ? 1 : -1, 1 - s.night, body);
      for (const i of [0, 1, 2, 5]) wire(g, look, i, down);
      if (s.two < 1) g.with({ alpha: 1 - s.two }, () => wire(g, look, 4, down));
      const sky = shade(look.cobalt, 0.34); for (const [i, f, c, r, al] of [[4, b, sky, 2 ** (n / 12), s.two], [3, a, look.string, 1, 1]]) if (al > 0.01) g.with({ alpha: al }, () => { const x = fret(f), A = [0, across(i, 0)], B = [x, across(i, x)], C = [END, across(i, END)], sh = down([4, 6]); g.line([add(A, sh), add(C, sh)], { stroke: shade(look.ebony, -0.6), thick: 4.6, alpha: 0.4, cap: "butt" }).cord([A, B], 4.4, c, { outline: 0.9, light: 0.5 }); string(g, look, B, C, { modes: [[1, 13 * swing]], t: t * 0.5 * r, thick: 4.4, color: c, ghosts: 13, blur: 0.8 }); });
      g.rect(-13, -half(0), 13, 2 * half(0), { fill: g.linear([-13, 0], [0, 0], [[0, shade(look.ivory, 0.3)], [1, shade(look.ivory, -0.16)]]), stroke: look.edge, width: 1.2 });
    }));
    // empty rings where the notes can rest, and the way there
    for (const [on, list] of [[s.inner, [[3, 5], [4, 5]]], [s.outer, [[3, 3], [4, 7]]]]) if (on > 0.01) g.with({ alpha: on }, () => { for (const [i, f] of list) g.circle(m(finger(i, f)), 13.2, { stroke: shade(look.brass, 0.25), thick: 2.4 }); });
    if (s.lean > 0.01) g.with({ alpha: s.lean }, () => { for (const [i, from, to] of [[3, a, 5], [4, b, 5]]) { const p = finger(i, from), q = finger(i, to), d = Math.sign(to - from); g.arrow(m([p[0] + d * 19, p[1]]), m([q[0] - d * 15, q[1]]), { stroke: look.ivory, thick: 3 }); } });
    // the steps, counted in hops along the neck. They run out from the nut one by one, and a red marker hops them in time with the finger.
    const top = (x, h = 0) => m([x, -half(x) - 14 - h]), shown = (v, i, of) => clamp(smooth(v) * (of + 0.5) - i); // one line that runs on, so only one hop is ever half drawn
    const hop = (f0, f1, h, v, o) => { if (v > 0.01) g.line(range(25, (i) => { const u = (i / 24) * v; return top(lerp(press(f0), press(f1), u), h * Math.sin(Math.PI * u)); }), { cap: "round", ...o }); }, foot = (f, r, c) => { if (r > 0.4) g.circle(top(press(f)), r, { fill: c, stroke: look.edge, width: 1.1 }); };
    const marker = (q, h, v) => { const u = smooth(q.u); g.circle(top(lerp(press(q.from), press(q.to), u), q.to > q.from ? h * Math.sin(Math.PI * u) : 0), 9.5 * v, { fill: look.string, stroke: look.edge, width: 1.2 }); };
    if (s.hops > 0.01) { range(12, (i) => hop(i, i + 1, 38, shown(s.hops, i, 12), { stroke: look.ink, thick: 3.4 })); range(13, (i) => foot(i, 5 * clamp(4 * shown(s.hops, i - 1, 12) - 3), look.ivory)); marker(h, 38, smooth(clamp(2 * s.hops - 1))); }
    if (s.tones > 0.01) { range(6, (i) => hop(i * 2, i * 2 + 2, 92, shown(s.tones, i, 6), { stroke: i < 3 ? look.string : look.soft, thick: i < 3 ? 7 : 3.4 })); range(7, (i) => foot(i * 2, (i === 3 ? 14 : 6.5) * clamp(4 * shown(s.tones, i - 1, 6) - 3), i === 3 ? look.brass : look.ivory)); marker(tone, 92, smooth(clamp(2 * s.tones - 1))); }
    const names = s.hops + s.tones; if (names > 0.01) range(13, (i) => { const x = press(i), on = i === Math.round(a1); note(g, NAMES[(7 + i) % 12], m([x, half(x) + 34]), 27, { fill: on ? look.string : look.ink, alpha: clamp(3 * shown(names, i - 1, 12) - 2) * (i % 2 ? 1 - 0.65 * s.tones : 1) }); });
    // the two fingers. On the last screen each one slides out a brass knob along its string to hold it by.
    if (s.tell > 0.01) for (const [i, f, c] of [[4, b, look.cobalt], [3, a, look.string]]) { const o = finger(i, f), e = (i === 3 ? -31 : 31) * smooth(s.tell), q = m([o[0] + e, across(i, press(f))]), z = m(o); g.circle(add(q, [3, 5]), 9.5, { fill: shade(look.ebony, -0.6), alpha: 0.5 }).line([z, q], { stroke: look.edge, thick: 8 }).line([z, q], { stroke: shade(c, 0.1), thick: 5.6 }); pin(g, look, q, 9.5, mix(look.brass, look.ivory, 0.25)); }
    for (const [i, f, open, c, al] of [[4, b, 11, look.cobalt, s.two], [3, a, 7, look.string, 1]]) if (al > 0.01) g.with({ alpha: al * clamp(3 - 3 * s.cords) }, () => { const p = m(finger(i, f)), r = 13.2; g.circle(add(p, [4, 6]), r, { fill: shade(look.ebony, -0.6), alpha: 0.5 }).circle(p, r, { fill: g.radial(p, r, [[0, shade(c, 0.42)], [0.6, c], [1, shade(c, -0.24)]], add(p, [-5, -6])), stroke: shade(c, -0.55), width: 1.2 }).circle(p, r - 2.2, { stroke: look.ivory, thick: 0.8, alpha: 0.55 }); note(g, NAMES[(open + Math.round(f)) % 12], p, 15.5, { fill: look.ivory }); });
    if (s.tell > 0.01) { const n6 = gap(s), p = add(tall ? [63, -196] : [view[0] + 0.033 * (view[2] - view[0]), -122], tall ? [240 * (1 - smooth(s.tell)), 0] : [-520 * (1 - smooth(s.tell)), 0]), o = { fill: n6 === 6 ? look.string : look.ink, anchor: "start" }; g.type(String(n6), p, tall ? 56 : 66, o).type("semitones", add(p, tall ? [1, 36] : [40, 10]), tall ? 13.5 : 30, o); }
  },
  notes: {
    answer: "Two notes six semitones apart make a tritone, half of an octave. On a guitar their swings never settle into step, and each note is one small step from a pair that sounds settled. Composers have followed the tritone with that small step for hundreds of years, so the ear waits for it.",
    meet: [
      ["The end of a blues verse", "The last chord before the return home is usually a seventh chord. It has a tritone inside, and it slides to the next chord by the small step."],
      ["Maria, from West Side Story", "The first two notes of the name are a tritone. The third moves up one semitone and rests."],
      ["Black Sabbath", "The song that gave the band its name is built on a slow tritone, and heavy metal has used the sound ever since."],
      ["Purple Haze", "Jimi Hendrix opens the song by hammering a tritone."],
    ],
    number: ["1.414", "How many times the higher note swings for each swing of the lower one. It is the square root of two, because two tritones on top of each other double the speed."],
    wrong: ["The medieval church banned the tritone as the devil in music.", "Singers did avoid it, and later writers gave it that name. But the first writers known to use the nickname for this gap date from around 1700, and there is no good evidence that any singer was punished."],
    about: { name: "Tritone", wiki: "https://en.wikipedia.org/wiki/Tritone" }, see: ["music/consonance", "music/octave", "music/equal-temperament", "music/major-triad"],
  },
};
/** How many semitones apart the two notes are. */
const gap = (s) => 4 + Math.round(s.b) - Math.round(s.a);
/** The body behind, then the ebony board with its brass frets and ivory dots. lit is the side of the board that faces the light. */
function neck(g, look, down, lit, day, body) {
  const sh = down([17, 25]);
  if (body > 0.01) g.with({ alpha: body }, () => {
  cast(g, look, BODY, sh, 0.36 * day); g.poly(BODY, { fill: g.linear([325 * K, lit * 400], [500 * K, -lit * 400], [[0, shade(look.spruce, 0.3)], [0.5, look.spruce], [1, shade(look.spruce, -0.18)]]) });
  g.with({ clip: BODY }, () => { const gap = Math.max(9.6, 5 * g.px), n = Math.floor(1100 / gap); g.line(range(n, (i) => [[325 * K, -550 + (i + 0.5) * gap], [720 * K, -550 + (i + 0.5) * gap + ((i * 7) % 5) - 2]]), { stroke: shade(look.spruce, -0.34), width: 0.8, alpha: 0.3 }); for (const [r, c] of [[57, look.ebony], [64, look.ivory], [50, look.ivory], [43.5, shade(mix(look.ebony, look.rosewood, 0.3), -0.35)]]) c === look.ebony ? g.circle([481 * K, 0], r * K, { stroke: c, thick: 40 }) : r < 45 ? g.circle([481 * K, 0], r * K, { fill: c }) : g.circle([481 * K, 0], r * K, { stroke: c, thick: 4 }); for (const [w, c] of [[17, look.ebony], [15.4, look.ivory], [12, look.ebony], [10.6, look.rosewood]]) g.poly(BODY, { stroke: c, thick: w * K }); });
  g.poly(BODY, { stroke: look.edge, width: 1.4 });
  });
  // head, then the board
  const head = [[0, -half(0)], [-70, -half(0) - 20], [-560, -half(0) - 34], [-560, half(0) + 34], [-70, half(0) + 20], [0, half(0)]], end = 432 * K, board = [[0, -half(0)], [end, -half(end)], [end, half(end)], [0, half(0)]];
  cast(g, look, head, down([14, 20]), 0.36 * day); g.poly(head, { fill: g.linear([0, lit * 110], [0, -lit * 110], [[0, shade(look.rosewood, 0.2)], [1, shade(look.rosewood, -0.22)]]), stroke: look.edge, width: 1.3 });
  cast(g, look, board, down([14, 20]), 0.4 * day); g.poly(board, { fill: g.linear([0, lit * 90], [0, -lit * 90], [[0, shade(look.ebony, 0.17)], [0.35, shade(look.ebony, 0.02)], [1, shade(look.ebony, -0.24)]]) });
  g.with({ clip: board }, () => g.line(range(46, (i) => { const y = -92 + i * 4.1, x = ((i * 137) % 300) - 100; return [[x, y], [x + 700 + ((i * 53) % 400), y + ((i * 3) % 5) - 2]]; }), { stroke: shade(look.ebony, -0.4), width: 0.9, alpha: 0.5 })); g.poly(board, { stroke: look.edge, width: 1.3 });
  for (const n of [3, 5, 7, 9, 12, 15]) for (const y of n === 12 ? [-gapAt(fret(12)), gapAt(fret(12))] : [0]) { const p = [(fret(n) + fret(n - 1)) / 2, y]; g.circle(p, 9.5, { fill: g.radial(p, 9.5, [[0, shade(look.ivory, 0.2)], [0.7, look.ivory], [1, shade(look.ivory, -0.24)]]), stroke: shade(look.ebony, -0.5), width: 1.1 }); }
  const s = down([3.4, 5]); for (let n = 1; n <= 18; n++) { const x = fret(n), w = half(x); g.line([[x + s[0], -w], [x + s[0], w]], { stroke: shade(look.ebony, -0.6), thick: 7, alpha: 0.55, cap: "butt" }).line([[x, -w], [x, w]], { stroke: look.edge, thick: 7.4, cap: "butt" }).line([[x, -w], [x, w]], { stroke: look.brass, thick: 5.6, cap: "butt" }).line([[x - 0.9, -w], [x - 0.9, w]], { stroke: shade(look.brass, 0.62), thick: 1.5, cap: "butt" }); }
}
function wire(g, look, i, down) { const a = [0, across(i, 0)], b = [END, across(i, END)], w = (2 - i * 0.2) * 1.9, s = down([4, 6]); g.line([add(a, s), add(b, s)], { stroke: shade(look.ebony, -0.6), thick: w, alpha: 0.4, cap: "butt" }).cord([a, b], w, i < 3 ? shade(look.brass, 0.1) : shade(look.ivory, -0.12), { outline: 0.7, light: 0.4, twist: i < 3 && w / g.px > 4 ? 3.4 : 0 }); }
/** Seen close up, a cord shows its round side: darker away from the light, with a soft edge to its shine. */
function round(g, p, T, c, sh, k) {
  const m = Math.hypot(...sh), d = [sh[0] / m, sh[1] / m], side = (e) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], s = Math.sign(n[0] * d[0] + n[1] * d[1]) || 1; return [q[0] + n[0] * s * e * T, q[1] + n[1] * s * e * T]; });
  for (const [e, w, v] of [[0.28, 0.44, 0.16], [0.34, 0.32, 0.18], [0.41, 0.18, 0.24]]) g.line(side(e), { stroke: shade(c, -0.6), thick: w * T, alpha: v * k, cap: "butt" });
  g.line(side(-0.2), { stroke: shade(c, 0.5), thick: 0.34 * T, alpha: 0.2 * k, cap: "butt" });
}
/** Both swings drawn out as cords from one pin. A helix each, so they pass over and under. */
function braid(g, look, view, tall, count = 1) {
  g.with({ at: tall ? SIDE : BRAID, rot: tall ? Math.PI / 2 : 0 }, () => {
    const to = (tall ? view[3] - SIDE[1] : view[2]) + 30, from = Math.max(0, (tall ? view[1] - SIDE[1] : view[0]) - 30), T = 8.5, sh = tall ? [11, -8] : [8, 11], one = (r) => (x) => [x, -AMP * Math.sin((TAU * x * r) / LONG)], deep = (r) => (x) => Math.cos((TAU * x * r) / LONG), red = one(1), blue = one(R), n = Math.ceil((to - from) / 1.6);
    if (n < 2) return; g.line([[Math.max(from, 0), 0], [Math.min(to, MEET + RING), 0]], { stroke: look.ink, width: 1, dash: [2, 6], alpha: 0.55 });
    const xs = range(n + 1, (i) => lerp(from, to, i / n)), top = [], close = clamp((0.34 - g.px) / 0.16); for (const x of xs) top.push(top.length && Math.abs(red(x)[1] - blue(x)[1]) < 70 ? top.at(-1) : deep(1)(x) > deep(R)(x)); for (const f of [red, blue]) g.line(xs.map((x) => add(f(x), sh)), { stroke: look.shadow, thick: T, alpha: 0.24 });
    for (const x of [MEET]) g.circle([x + sh[0] * 0.5, sh[1] * 0.5], RING, { stroke: look.shadow, thick: 5, alpha: 0.3 }).circle([x, 0], RING, { stroke: look.edge, thick: 5 + 2 * g.px }).circle([x, 0], RING, { stroke: look.brass, thick: 5 }).circle([x, 0], RING - 1.6, { stroke: shade(look.brass, -0.3), thick: 1.2 }).arc([x, 0], RING + 0.9, 3.3 - (tall ? Math.PI / 2 : 0), 4.9 - (tall ? Math.PI / 2 : 0), { stroke: shade(look.brass, 0.7), thick: 1.2 });
    for (let i = 0; i < n; ) { const over = top[i]; let j = i + 1; while (j < n && top[j] === over) j++; const part = xs.slice(Math.max(0, i - 1), Math.min(n + 1, j + 2)); for (const k of over ? [1, 0] : [0, 1]) { const p = part.map(k ? blue : red), c = k ? look.cobalt : look.string; g.cord(p, T, c, { light: 0.5 }); if (close > 0.01) round(g, p, T, c, sh, close); } i = j; }
    for (const [r, c, y, m] of [[1, look.string, -AMP - 30, 5], [R, look.cobalt, AMP + 30, 7]]) range(m, (i) => { const x = ((i + 1) * LONG) / r; g.type(String(i + 1), [x, y], 32, { fill: c, alpha: clamp(count), rot: tall ? -Math.PI / 2 : 0 }); });
    pin(g, look, [0, 0], 13);
  });
}
