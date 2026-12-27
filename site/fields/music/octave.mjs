import { P, TAU, add, clamp, lerp, mod, part, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cast, note, pin, ratio, string } from "./parts.mjs";
import { finger } from "./_harmonics.mjs";
import { clock, note as pitch, plucks, steps, voices } from "./_sound.mjs";

// A small harp of 22 strings, three octaves of white-key notes, seen from the side. One unit is a millimeter.
// Every string is as long as its note asks for: 720 mm divided by how much faster it swings. The board rises evenly, so the neck has to curve.
const N = 22, GAP = 24, SLOPE = 0.8, LONG = 720, STEPS = [0, 2, 4, 5, 7, 9, 11];
const semis = (i) => 12 * Math.floor(i / 7) + STEPS[i % 7], X = (i) => -GAP * i, base = (i) => -SLOPE * GAP * i, long = (i) => LONG / ratio(semis(i));
const neckAt = (x) => (x <= 0 ? SLOPE * x - LONG * 2 ** (x / 168) : -LONG - 2.17 * Math.min(x, 50) + 0.0217 * Math.min(x, 50) ** 2);   // the same curve between the strings, leveled off past the last one
const ROW = 140, SLOW = 0.42, WAVE = 150;                    // the blue string's distance from the red one, swings a second, paper drawn during one red swing
/** How many times faster the string swings when only this much of it is left. Whole numbers catch the finger, so that a hand can find them. */
const speed = (stop) => { const f = 1 / stop, n = Math.round(f); return Math.abs(f - n) < 0.02 * n ? n : f; };
// On the harp the strings are plucked one after another: the four red ones, or a walk up from one C to the next.
const PACE = 0.5, WALK = 11, REDS = 0.7, ROUND = 6, LOWC = pitch(-21);
const since = (t, i, pace, of) => mod(t - i * pace, of * pace), rise = (age) => clamp(age / 0.05);
const NAMES = ["C", "C sharp", "D", "D sharp", "E", "F", "F sharp", "G", "G sharp", "A", "A sharp", "B"];
/** Tipped coordinates (along the string to its shared end at 0, then across) to the page. On a phone the strings stay upright. */
const tipped = (a) => ([x, y]) => [x * Math.sin(a) - y * Math.cos(a), x * Math.cos(a) + y * Math.sin(a)];
const angle = (s, tall) => (tall ? 0 : (s.tip * Math.PI) / 2);

export default {
  ask: "Why do a low C and a high C sound like the same note?",
  live: true, still: 1.15, thumb: 0, strip: [1, 3, 6, 8],
  opening: { body: 1, names: 0, ring: 0, tip: 0, blue: 0, copy: 0, wave: 0, halves: 0, quarters: 0, nest: 0, swell: 0, halving: 0, ruler: 0, finger: 0, stop: 0.5 },
  frame: [-640, -870, 790, 1085], tall: [-640, -870, 790, 1085],
  title: { set: { ring: 1 }, frame: [-600, -720, 710, 610], room: [0.27, 0.0, 1, 1], tall: [-560, -850, 690, 1010], tallRoom: [0, 0.05, 1, 0.76] },
  beats: [
    { say: "Harp makers dye some strings so the player can find them. Every red string plays a note called C.", at: "l", set: { ring: 1 }, tallRoom: [0, 0.07, 1, 0.84] },
    { say: "Count up from a red string: C, D, E, F, G, A, B. The eighth string is C again. That step from C to C is an octave.", at: "bl", set: { names: 1 }, frame: [-318, -158, 480, 300], room: [0, 0, 1, 1], tall: [-215, -350, 290, 480], tallRoom: [0, 0, 1, 0.86] },
    { say: "Go up one octave on this harp, and the string is half as long. All that halving is what curves its neck.", at: "l", set: { halving: 1, ring: 0.6 }, frame: [-600, -805, 650, 900], room: [0.3, 0, 1, 1], tall: [-600, -850, 720, 960], tallRoom: [0, 0.07, 1, 0.84] },
    { say: "Lift two neighboring Cs out of the harp. The high one, now blue, is half as long, and it swings twice as fast.", at: "bl", set: { body: 0, tip: 1, blue: 1, copy: 1, ring: 1 }, frame: [-785, -190, 850, 531], room: [0, 0, 1, 1], tall: [-250, -770, 360, 830], tallRoom: [0, 0.05, 1, 0.84] },
    { say: "The paper records every swing. There are two blue ones for each red one, so they always finish together.", at: "bl", set: { body: 0, tip: 1, blue: 1, ring: 1, wave: 1 }, frame: [-395, -150, 890, 556], room: [0, 0, 1, 1], tall: [-265, -470, 400, 920], tallRoom: [0, 0, 1, 0.86] },
    { say: "At the same time, the red string swings in two halves. Each half is as long as the blue string, and it moves the same way.", at: "bl", set: { body: 0, tip: 1, blue: 1, ring: 1, halves: 1 }, frame: [-765, -160, 810, 506], room: [0, 0, 1, 1], tall: [-245, -760, 330, 790], tallRoom: [0, 0.04, 1, 0.85] },
    { say: "Quarters of the red string match halves of the blue one, and so on. The blue string adds nothing that your ear has not already heard.", at: "bl", set: { body: 0, tip: 1, blue: 1, ring: 1, halves: 1, quarters: 1 }, frame: [-405, -66, 450, 278], tall: [-215, -400, 290, 500], tallRoom: [0, 0, 1, 0.86] },
    { say: "The high C was inside the low C all along.", size: "l", at: "bl", set: { body: 0, tip: 1, blue: 1, ring: 1, halves: 1, quarters: 1, nest: 1, swell: 1 }, frame: [-765, -218, 810, 506], room: [0, 0, 1, 1], tall: [-160, -760, 320, 790], tallRoom: [0, 0.04, 1, 0.82] },
  ],
  play: { say: "Slide the finger along the string.\nFind every place where each red\npeak meets a blue one.\nOne of them is not a C.", at: "br", set: { halves: 0, quarters: 0, swell: 0, wave: 1, ruler: 1, finger: 1 }, frame: [-768, -276, 1110, 694], room: [0, 0, 1, 1], tall: [-230, -760, 400, 1060], tallRoom: [0, 0.085, 1, 0.84] },
  handles: [{ key: "stop", min: 0.25, max: 1, label: "Length of string left to swing", from: 9, value: (s) => `${Math.round(s.stop * 100)} percent of the string is left. It swings ${+speed(s.stop).toFixed(1)} times as fast as the whole string, and the note is ${NAMES[Math.round(12 * Math.log2(1 / s.stop)) % 12]}`, at: (s, env) => tipped(angle(s, env.tall))([-LONG * s.stop, 74]) }],
  // on the harp the strings are plucked. Lying side by side they hold their notes, and every part that joins the swing adds its own overtone
  audioLabel: "Hear the strings",
  audio(ac, out) {
    const v = voices(ac, out, 2), pick = plucks(ac, out), on = steps(ac), FULL = [1, 0.62, 0.4, 0.34, 0.2, 0.16, 0.1, 0.1];
    return { update(s, env) {
      const t = clock(ac, env), harp = clamp(2 * s.body * (1 - s.tip) - 1), all = Math.max(s.nest, s.finger), hold = s.tip > 0.5 ? s.ring * smooth(2 * s.tip - 1) : 0;
      if (harp > 0.1 && s.names > 0.5) on("walk", t / PACE, 1 / PACE, (when, k) => { const i = mod(k, WALK); if (i < 8) pick(LOWC * ratio(semis(i)), { when, loud: 0.8 * harp, long: 2.4 }); });
      else if (harp > 0.1 && s.ring > 0.3) on("reds", t / REDS, 1 / REDS, (when, k) => { const i = mod(k, ROUND); if (i < 4) pick(LOWC * 2 ** i, { when, loud: (0.85 - 0.17 * i) * harp, long: 3 }); });
      v.shape(0, FULL.map((a, i) => a * Math.max(all, i === 0 ? 1 : i === 1 ? Math.max(0.35, s.halves) : i === 3 ? Math.max(0.2, s.quarters) : 0.25)));
      v.shape(1, [1, 0.55, 0.3, 0.2].map((a, i) => a * Math.max(all, i === 0 ? 1 : i === 1 ? Math.max(0.35, s.quarters) : 0.3)));
      v.set(0, LOWC, hold * lerp(0.8, 0.6, s.finger)); v.set(1, LOWC * speed(s.stop), hold * 0.55);
    }, stop: v.stop };
  },
  draw(g, s, env) {
    const { look, t } = env, q = mod(t * SLOW, 8), a = angle(s, env.tall), M = tipped(a), dim = 1 - 0.72 * s.halving, row = ROW * (1 - smooth(s.nest)), f = speed(s.stop);
    const high = mix(look.string, look.cobalt, s.blue), swell = lerp(13, 46 * (1 + 1.1 * s.swell), s.tip) * s.ring;
    const plucked = (i) => { const old = since(t, i / 7, REDS, ROUND); return lerp(0.5 + 0.62 * Math.exp(-1.3 * old) * rise(old), 1, s.tip); };   // the red strings, one after another
    const step = (i) => (i > 7 ? 0 : s.names * Math.exp(-1.5 * since(t, i, PACE, WALK)) * rise(since(t, i, PACE, WALK)));                  // the walk from C to C
    const amp = -swell * plucked(0) - 9 * step(0) * (1 - s.tip), amp7 = -swell * lerp(0.75 * plucked(7), Math.sqrt(s.stop), s.tip) - 9 * step(7) * (1 - s.tip);
    const away = [0, 1400 * (1 - s.body)];                   // the harp slides out from behind the two strings and leaves them hanging
    if (s.body > 0.01) g.with({ at: away }, () => { body(g, look); for (let i = N - 1; i > 0; i--) if (i !== 7) harpString(g, look, i, i % 7 ? 12 * step(i) : 13 * s.ring * plucked(i), t * SLOW, i % 7 ? dim : 1); });
    if (s.names > 0.01) for (let i = 0; i < 18; i++) note(g, "CDEFGAB"[i % 7], [X(i) + 1, base(i) + 38 + away[1]], (i % 7 ? 21 : 28) * (1 + 0.32 * step(i)), { fill: i % 7 ? look.ink : shade(look.string, -0.22), alpha: s.names });
    // the two Cs, on the harp or lying side by side
    const A = M([0, 0]), B = M([-LONG, 0]), c0 = P([X(7), base(7)], M([0, row]), s.tip), c1 = P([X(7), base(7) - long(7)], M([-LONG * s.stop, row]), s.tip);
    if (s.body > 0.97) for (const [i, p] of [[0, B], [7, c1]]) g.with({ alpha: clamp((s.body - 0.97) / 0.03) }, () => { g.cord([p, [X(i) + 7, neckAt(X(i)) - 34]], thickOf(i), look.string, { light: 0.4, outline: 0.8 }); pin(g, look, [X(i) + 7, neckAt(X(i)) - 34], 6.4); });
    const copy = smooth(part(s.copy, 0.72, 1)); if (copy > 0.01) { const p = M([-LONG / 2 - 9, ROW]), e = M([-LONG, ROW]); g.with({ alpha: copy * 0.4 }, () => { g.cord([p, M([-LONG + 8, ROW])], 8, high, { light: 0.4, outline: 0.8 }); g.circle(e, 8, { fill: look.brass, stroke: look.edge, width: 1 }); }); }
    const guide = Math.max(copy, s.halves) * smooth(s.tip) * clamp(1 - 3 * s.nest); if (guide > 0.01) g.line([-LONG, -LONG / 2, 0].slice(copy > s.halves ? 0 : 1).map((x) => [M([x, x === -LONG / 2 && copy > s.halves ? 60 : 18]), M([x, ROW - 18])]), { stroke: look.ink, width: 1.2, alpha: 0.5 * guide, dash: [2, 5] });
    if (s.wave > 0.01) paper(g, look, M, s, q, high, env, f, row);
    if (s.ruler > 0.01) ruler(g, look, M, s);
    const w0 = lerp(thickOf(0), 10, s.tip), w1 = lerp(thickOf(7), 9, s.tip), sh = [lerp(4, 6, s.tip), lerp(5, 10, s.tip)], press = smooth(part(s.finger, 0.62, 1));
    // the whole swing, and then the halves and the quarters that go on inside it. Where the finger presses, they die away
    const low = (k) => {
      string(g, look, A, B, { modes: [[1, 1]], amp: amp * k, t: q, thick: w0, live: 0, blur: lerp(1, 0.45, s.halves) });
      g.with({ alpha: 1 - 0.55 * s.halves }, () => string(g, look, A, B, { modes: [[1, 1]], amp: amp * k, t: q, thick: w0, ghosts: 0, shadow: sh }));
      for (const [n, on, wide, c, thick] of [[2, s.halves, 0.707, look.cobalt, w0], [4, s.quarters, 0.42, look.ivory, w0 * 0.9]]) if (on > 0.003) g.with({ alpha: smooth(clamp(on * 3)) }, () => string(g, look, A, B, { modes: [[n, 1]], amp: amp * wide * k * on, t: q, thick, color: c, shadow: sh, blur: n === 2 ? 1 - 0.45 * s.quarters : 1 }));
    };
    if (press > 0) {
      const side = (x0, x1) => [M([x0, -400]), M([x1, -400]), M([x1, 400]), M([x0, 400])], at = -LONG * s.stop;
      if (press < 1) g.with({ clip: side(at, 60), alpha: 1 - press }, () => low(1 - press));
      g.with({ clip: side(-LONG - 60, at) }, () => low(1 - press));
    } else low(1);
    string(g, look, c0, c1, { modes: [[1, 1]], amp: amp7, t: q * f, thick: w1, color: press > 0.5 && f === 1 ? look.string : high, shadow: sh, blur: 1 - 0.45 * s.quarters });
    if (s.quarters > 0.003) g.with({ alpha: smooth(clamp(s.quarters * 3)) }, () => string(g, look, c0, c1, { modes: [[2, 1]], amp: amp * 0.42 * s.quarters, t: q * 2, thick: w1 * 0.9, color: look.ivory, shadow: sh }));
    for (const p of [c0, c1, A, B]) if (p !== c1 || press < 1) g.with({ alpha: p === c1 ? 1 - press : 1 }, () => pin(g, look, p, lerp(3.8, 11, s.tip)));
    if (s.halving > 0.01) g.with({ at: away }, () => halving(g, look, s.halving));
    if (s.finger > 0.01) finger(g, look, M, [-LONG * s.stop, 6 + 760 * (1 - smooth(clamp(s.finger / 0.75)))]);
  },
  notes: {
    answer: "On this harp the high C string is half as long as the low one, so it swings twice as fast. But the low string also swings in halves, quarters and other parts at the same time. Every swing in the high C is already going on inside the low C. The two sounds blend so well that we give them the same name.",
    meet: [
      ["A family singing together", "When a man and a child sing the same tune, the child usually sings an octave higher. Most people still call it singing the same notes."],
      ["A guitar's twelfth fret", "It sits halfway along the string. Press there and the note is one octave above the open string."],
      ["A piano", "The black and white keys make a pattern that repeats every twelve keys. Each repeat is one octave."],
      ["A real harp", "Its longest strings are thicker or wrapped in wire, so they can sound low without being twice as long each time. Otherwise the harp would be far too tall to play."],
    ],
    number: ["2 to 1", "One octave up always means twice as many swings a second. The A that orchestras tune to swings 440 times a second. The A above it swings 880 times, and the A below it 220."],
    wrong: ["An octave is a step of eight notes.", "It is a step of seven. The name comes from the Latin for eighth, because people counted the note they started on as the first. In between, a piano has twelve small steps."],
    about: { name: "Octave", wiki: "https://en.wikipedia.org/wiki/Octave" }, see: ["music/harmonics", "music/consonance", "music/fret"],
  },
};

const wood = (look) => mix(look.spruce, look.amber, 0.38), thickOf = (i) => lerp(4.6, 2, i / (N - 1));
function harpString(g, look, i, amp, q, alpha) {
  const c = i % 7 === 0 ? look.string : i % 7 === 3 ? look.ebony : look.ivory, a = [X(i), base(i)], b = [X(i), base(i) - long(i)], w = thickOf(i), up = [X(i) + 7, neckAt(X(i)) - 34];
  g.with({ alpha }, () => {
    g.line([add(a, [9, 4]), add(b, [9, 12])], { stroke: look.shadow, thick: w, alpha: 0.22, cap: "butt" });
    g.cord([b, up], w, c, { light: 0.4, outline: 0.8 });
    if (amp > 0.1) string(g, look, a, b, { modes: [[1, 1]], amp: amp * (long(i) / LONG) ** 0.45, t: q * ratio(semis(i)), thick: w, color: c, ghosts: 13 }); else g.cord([a, b], w, c, { light: 0.4, outline: 0.8 });
  });
  pin(g, look, up, 6.4); pin(g, look, b, 3.8); g.circle(a, 3.4, { fill: look.brass, stroke: look.edge, width: 1 });
}
/** Half of each C string, carried along the slope of the board to the top of the next one. */
function halving(g, look, a) {
  for (let i = 0; i < N - 1; i += 7) {
    const k = smooth(part(a, 0.25 + 0.03 * i, 0.68 + 0.015 * i)), m = [X(i), base(i) - long(i) / 2], n = P(m, [X(i + 7), base(i + 7) - long(i + 7)], k), dot = { fill: look.ivory, stroke: look.edge, width: 1.4, alpha: smooth(clamp(a * 4 - 0.4)) };
    if (k > 0) g.line([m, n], { stroke: look.ink, thick: 2.4, dash: [9, 7], cap: "butt" }).circle(n, 8, dot); g.circle(m, 8, dot);
  }
}
/** A strip of paper that runs out from under a bar and records the swings: red for the whole string, blue for the shorter one. */
function paper(g, look, M, s, q, high, env, f, r1) {
  const far = env.tall ? 760 : 900, x0 = 46, off = (1 - smooth(s.wave)) * 900, one = 1 - r1 / ROW, top = -70, low = r1 + lerp(54, 66, one), at = (x, y) => M([x + off, y]), sheet = [at(x0, top), at(far, top), at(far, low), at(x0, low)];
  g.with({}, () => {
    cast(g, look, sheet, [10, 14], 0.36); g.poly(sheet, { fill: mix(look.ivory, look.spruce, 0.12), stroke: look.edge, width: 1.1 });
    const peaks = range(9, (i) => WAVE * (Math.ceil(-q) + i + q)).filter((d) => d > 4);
    g.line(peaks.map((d) => [at(x0 + d, top + 1), at(x0 + d, low - 1)]), { stroke: look.ink, width: 1.1, alpha: 0.38 });
    const trace = (row, A, k, c, w) => g.line(range(480, (i) => { const d = (i / 479) * (far - x0); return at(x0 + d, row - A * Math.cos(TAU * k * (q - d / WAVE))); }), { stroke: c, thick: w, cap: "butt" });
    const tall = 44, lift = lerp(31, 44, one); trace(0, tall, 1, look.string, 5.4); if (f > 1) trace(r1, lift, f, high, 4.6);
    for (const d of peaks) { const k = d / WAVE - q, near = Math.abs(f * k - Math.round(f * k)); if (near < 0.035) for (const r of one > 0.5 ? [0] : [0, r1]) g.circle(at(x0 + d, r - (r ? lift : tall)), 7.5, { fill: look.brass, stroke: look.edge, width: 1.3 }); }
    const bar = [at(x0 - 9, top - 12), at(x0 + 9, top - 12), at(x0 + 9, low + 12), at(x0 - 9, low + 12)]; cast(g, look, bar, [5, 8], 0.4); g.poly(bar, { fill: g.linear(bar[0], bar[1], [[0, shade(look.brass, 0.1)], [0.35, shade(look.brass, 0.6)], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.2 });
  });
}
/** Where to hold the string for every letter. The marks crowd together, twice as close after each C. */
function ruler(g, look, M, s) {
  const at = (x, y) => M([x, y - 330 * (1 - smooth(clamp(s.ruler / 0.85)))]), face = [at(-LONG - 30, -170), at(-132, -170), at(-132, -78), at(-LONG - 30, -78)];
  g.with({}, () => {
    cast(g, look, face, [9, 13], 0.36); g.poly(face, { fill: g.linear(face[0], face[3], [[0, shade(look.spruce, 0.42)], [1, shade(look.spruce, 0.05)]]), stroke: look.edge, width: 1.2 });
    for (let i = 0; i < 15; i++) {
      const x = -LONG / ratio(semis(i)), c = i % 7 === 0, on = Math.abs(12 * Math.log2(LONG / -x / speed(s.stop))) < 0.35;
      g.line([at(x, -79), at(x, c ? -120 : -92)], { stroke: c ? look.string : look.ink, thick: c ? 3.4 : 1.8, cap: "butt" });
      note(g, "CDEFGAB"[i % 7], at(x, c ? -142 : -107), c ? 42 : lerp(29, 13, i / 13) * (on ? 1.2 : 1), { fill: c || on ? shade(look.string, -0.15) : look.ink });
    }
  });
}
/** The frame of the harp: sound box below, pillar on the right, neck on top, all in one light wood. */
function body(g, look) {
  const W = wood(look), dark = look.rosewood, far = -556, near = 34, b = (x) => x * SLOPE;
  const box = [[near + 42, b(near)], [far, b(far)], [far - 30, b(far) + 8], [far - 24, b(far) + 58], ...range(14, (i) => { const u = (i + 1) / 15; return [lerp(far - 24, near + 30, u), lerp(b(far) + 58, 152, u) + 26 * Math.sin(Math.PI * u)]; }), [near + 42, 156]];
  const xs = range(61, (i) => lerp(-524, 92, i / 60)), up = (x) => neckAt(x) - 58 - 16 * Math.sin((Math.PI * (x + 600)) / 700);
  const neck = [...[...xs].reverse().map((x) => [x, neckAt(x) + 13]), ...through([[-526, neckAt(-524) + 14], [-544, -474], [-556, -440]], 6), [-592, -434], ...through([[-600, -470], [-606, -520], [-598, neckAt(-560) - 66], [-560, up(-560)]], 8), ...xs.filter((x) => x > -548).map((x) => [x, up(x)]), ...through([[92, up(92)], [106, -826], [115, -806], [115, -786], [106, -768], [92, neckAt(92) + 13]], 6).slice(1, -1)];
  const post = [...through([[40, -770], [43, -560], [46, -300], [42, -60], [38, 40], [30, 156]], 12), ...through([[94, 156], [88, 40], [92, -60], [97, -300], [92, -560], [84, -770]], 12)];
  const foot = [...through([[-58, 184], [-70, 179], [-75, 168], [-70, 157], [-58, 152]], 6), ...through([[116, 152], [128, 157], [133, 168], [128, 179], [116, 184]], 6)];
  for (const p of [box, post, foot, neck]) cast(g, look, p, [15, 20], 0.36);
  const grain = (shape, lines, c) => g.with({ clip: shape }, () => g.line(lines, { stroke: shade(c, -0.36), width: 0.8, alpha: 0.4 }));
  g.poly(box, { fill: g.linear([-250, -200], [-335, -92], [[0, shade(W, 0.2)], [0.4, W], [1, shade(W, -0.24)]]), stroke: look.edge, width: 1.4 });
  grain(box, range(16, (i) => range(30, (j) => { const u = j / 29, x = lerp(far - 40, near + 50, u); return [x, b(x) + 12 + i * lerp(4, 11, u) + Math.sin(u * 14 + i) * 1.4]; })), W);
  g.poly([[near + 42, b(near) - 2], [far - 22, b(far) - 6], [far - 28, b(far) + 7], [near + 42, b(near) + 15]], { fill: g.linear([-260, -216], [-268, -204], [[0, shade(look.spruce, 0.5)], [1, shade(look.spruce, 0.1)]]), stroke: look.edge, width: 1.2 });
  g.line([[near + 42, b(near) + 22], [far - 24, b(far) + 13]], { stroke: dark, thick: 3 });
  g.poly(post, { fill: g.linear([40, 0], [96, 0], [[0, shade(W, 0.05)], [0.28, shade(W, 0.42)], [0.55, W], [1, shade(W, -0.34)]]), stroke: look.edge, width: 1.4 });
  grain(post, range(6, (i) => range(30, (j) => { const y = lerp(-770, 156, j / 29); return [44 + i * 9 + 5 * Math.sin((Math.PI * clamp((y + 770) / 830)) ), y]; })), W);
  g.poly(foot, { fill: g.linear([0, 152], [0, 184], [[0, shade(dark, 0.24)], [1, shade(dark, -0.2)]]), stroke: look.edge, width: 1.4 });
  g.poly(neck, { fill: g.linear([0, -640], [34, -490], [[0, shade(W, 0.3)], [0.5, W], [1, shade(W, -0.2)]]), stroke: look.edge, width: 1.4 });
  grain(neck, range(9, (i) => range(70, (j) => { const x = lerp(-612, 112, j / 69); return [x, neckAt(x) + 8 - i * 8.6]; })), W);
}
