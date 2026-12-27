import { clamp, lerp, mod, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { NAMES, cast, isBlack, keyAt, keys, note, ratio } from "./parts.mjs";
import { note as hertz, voices } from "./_sound.mjs";

// A piano that punches one hole in a strip of paper for every swing of a note. Seen from above. Middle C sits at x = 0 to 47.
// The paper comes out of the rail behind the keys and runs up the page. RED is the space between two holes of middle C.
const K = 2, W = 23.5 * K, FRONT = 164 * K, RAIL = -66, RED = 75, HOLE = 15.5, SHEET = 760;
const white = (i) => [0, 2, 4, 5, 7, 9, 11][mod(i, 7)] + 12 * Math.floor(i / 7);
/** The middle note against the lowest, and how many red swings pass before all three notes meet. Pure tuning. */
const MID = { 1: [16 / 15, 30, 32, 45], 2: [9 / 8, 8, 9, 12], 3: [6 / 5, 10, 12, 15], 4: [5 / 4, 4, 5, 6], 5: [4 / 3, 6, 8, 9] }, near = (m) => clamp(Math.round(m), 1, 5);
/** The same between two keys, while the middle note slides. BOTH: red swings after which the chord on either side has met. */
const BOTH = [0, 120, 40, 20, 12, 12], low = (m) => clamp(Math.floor(m + 1e-6), 1, 5), middle = (m) => lerp(MID[low(m)][0], MID[Math.min(5, low(m) + 1)][0], clamp(m - low(m)));
const FLATS = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
/** The names of the three notes, spelled as a musician would. */
const names = (s) => { const R = Math.round(s.root), M = near(s.mid), list = M > 1 && (R === 2 || R === 4 || (R === 1 && M === 3)) ? NAMES : FLATS; return [0, M, 7].map((n) => list[mod(R + n, 12)]); };
const say = (n) => n.replace("♯", " sharp").replace("♭", " flat");
/** The keyboard from A, like a real one, w white keys to the left of middle C and n to the right. The long one lies under the cheek and is uncovered as the cheek slides left. */
const board = (w, n) => ({ at: [-w * W, 0], k: K, from: white(-w), whites: w + n });
/** Where a finger rests for semitone n, also between two keys while a note slides. */
const spot = (n) => { const b = { at: [0, 0], k: K, from: 0 }, a = Math.floor(n + 1e-6), f = clamp(n - a), p = keyAt(a, b), q = keyAt(a + 1, b); return [lerp(p[0], q[0], f), lerp(p[1], q[1], f)]; };

export default {
  ask: "Why do these three notes sound like one?",
  live: true, still: 0.4, thumb: 0, strip: [1, 3, 4, 6],
  opening: { root: 0, mid: 4, low: 0, hops: 0, roll: 1, count: 0, nums: 0, big: 0 },
  frame: [-110, -420, 560, 800], tall: [-90, -520, 500, 930],
  title: { room: [0.45, 0, 1, 1], frame: [-122, -360, 520, 610], tall: [-104, -470, 420, 720] },
  beats: [
    { say: "Press C on a piano, count up four keys, black ones too, and press E. Three more keys land on G. The three notes together are a major triad.", at: "tl", tallRoom: [0, 0.23, 1, 0.8], set: { roll: 0, hops: 1 }, frame: [-140, -108, 680, 492], tall: [-60, -90, 420, 480] },
    { say: "Start on D and the count still holds, four and then three.", at: "tl", tallRoom: [0, 0.23, 1, 0.8], set: { roll: 0, hops: 1, root: 2 }, frame: [-100, -108, 680, 492], tall: [-20, -90, 420, 480] },
    { say: "Now the piano punches a hole in a strip of paper at every swing of a string. Higher notes swing faster, so their holes sit closer together.", at: "l", tallRoom: [0, 0, 1, 0.77], frame: [-105, -450, 560, 830], tall: [-90, -330, 420, 730] },
    { say: "Four red,\nfive amber,\nsix blue.\nThen all three\nland together.", size: "l", at: "r", set: { count: 1 }, frame: [-80, -600, 490, 420], tall: [-80, -870, 400, 560] },
    { say: "Lower the middle note by one key, and all three meet only once in ten red swings. This is a minor triad, and many people hear it as darker.", at: "l", room: [0, 0, 1, 1], set: { mid: 3, count: 1 }, frame: [-811, -880, 1776, 1110], tall: [-90, -880, 420, 1110] },
    { say: "Raise it again, and they meet as often as a low C swings, two octaves down. That deep string already has all three ringing inside it, so your ear puts them back together.", at: "r", room: [0, 0, 1, 1], set: { low: 1, nums: 1 }, frame: [-800, -858, 2080, 1300], tall: [-690, -760, 1010, 1220] },
  ],
  play: { say: "Slide the amber key and find the spot where the brass lines crowd closest. Slide the red key to start somewhere new.", at: "r", room: [0, 0, 1, 1], set: { low: 0, mid: 5, big: 1 }, frame: [-300, -880, 2080, 1300], tall: [-90, -620, 480, 1140], low: { frame: [-70, -390, 900, 780] } },
  handles: [
    { key: "root", min: 0, max: 5, step: 1, label: "The lowest note", from: 7, at: (s) => spot(s.root), value: (s) => names(s).map(say).join(", ") },
    { key: "mid", min: 1, max: 5, step: 1, label: "Keys from the lowest note up to the middle one", from: 7, at: (s) => spot(s.root + s.mid), value: (s) => { const M = near(s.mid); return `${M} up from ${say(names(s)[0])}, on ${say(names(s)[1])}. All three meet once in ${MID[M][1]} red swings`; } },
  ],
  // the keys that are down, held, in the pure tuning of the paper. The low C comes in when its key does
  audioLabel: "Hear the chord",
  audio(ac, out) {
    const v = voices(ac, out, 3, [1, 0.42, 0.2, 0.12, 0.07]), deep = voices(ac, out, 1, "string"), C = hertz(-9);
    return { update(s) { const f = C * ratio(s.root); [1, middle(s.mid), 1.5].forEach((r, i) => v.set(i, f * r, 0.75)); deep.set(0, C / 4, 0.55 * clamp((s.low - 0.8) * 5)); }, stop() { v.stop(); deep.stop(); } };
  },
  draw(g, s, env) {
    const { look, view, t, tall, px } = env, tone = [[s.root, look.string], [s.root + s.mid, look.amber], [s.root + 7, look.cobalt]], down = {}, paint = {};
    // a key takes on its color as it goes down
    for (const [n, c] of [...tone, ...(s.low > 0.002 ? [[-24, look.brass]] : [])]) for (const m of [Math.floor(n + 1e-6), Math.floor(n + 1e-6) + 1]) { const d = clamp(1 - Math.abs(n - m) * 1.4); if (d > (down[m] ?? 0)) { down[m] = d; paint[m] = mix(isBlack(m) ? look.ebony : look.ivory, c, clamp(d * 2.5)); } }
    // the paper comes out of the rail, and rolls back into it
    const k = clamp((s.roll - 0.25) / 0.75); if (k > 0) paper(g, look, s, view, t, tone, k < 1 ? SHEET * k : 1600, k < 1 ? SHEET * (1 - k) : 0);
    // the rail the paper comes out of, and the keys
    const right = clamp(Math.ceil((view[2] + 90) / W), 12, 46), x0 = lerp(-2, -16, clamp(s.low)) * W - 26, x1 = right * W + 26;
    const rail = (y1) => g.with({ clip: [[x0 - 3, RAIL - 3], [x1, RAIL - 3], [x1, y1], [x0 - 3, y1]] }, () => {
      g.rect(x0, RAIL, x1 - x0, -8 - RAIL, { fill: g.linear([0, RAIL], [0, -8], [[0, shade(look.rosewood, 0.3)], [0.4, look.rosewood], [1, shade(look.rosewood, -0.34)]]), stroke: look.edge, width: 1.2 });
      const xs = [x0, ...range(Math.floor(x1 / 40) - Math.floor(x0 / 40), (j) => (Math.floor(x0 / 40) + 1 + j) * 40), x1]; g.line(range(7, (i) => xs.map((x) => [x, RAIL + 6 + i * 8 + Math.sin(x * 0.02 + i * 2) * 1.3])), { stroke: shade(look.rosewood, -0.4), width: 0.8, alpha: 0.4 });
    });
    cast(g, look, [[x0, RAIL], [x1, RAIL], [x1, FRONT + 6], [x0, FRONT + 6]], [15, 22], 0.4);
    g.rect(x0, RAIL, 26, FRONT + 8 - RAIL, { fill: g.linear([x0, 0], [x0 + 26, 0], [[0, shade(look.rosewood, 0.24)], [0.5, look.rosewood], [1, shade(look.rosewood, -0.3)]]), stroke: look.edge, width: 1.2 }); rail(0);
    g.with({ clip: [[x0 + 26, RAIL], [x1, RAIL], [x1, FRONT + 60], [x0 + 26, FRONT + 60]] }, () => keys(g, look, { ...board(s.low > 0.002 ? 16 : 2, right), down, paint }));
    if (s.hops > 0.01) { hops(g, look, s); if (s.hops < 0.3) rail(-18); }
    // names under the keys that are down, and how many swings each makes before they all meet
    const big = tall ? 0 : clamp(s.big), few = s.nums * (1 - clamp(big * 3)), F = Math.max(40, 23 * px), N = Math.max(34, 19 * px), y1 = FRONT + 8 + F * 0.7, y2 = y1 + F * 0.42 + N * 0.75, meet = MID[near(s.mid)], dark = (c) => (c === look.amber ? shade(look.amber, -0.42) : c), called = names(s);
    const xs = tone.map(([n]) => spot(n)[0]); for (const i of [0, 1]) { const push = (F * 1.2 - (xs[i + 1] - xs[i])) / 2; if (push > 0) { xs[i] -= push; xs[i + 1] += push; } } // neighbors step aside for each other
    tone.forEach(([, c], i) => { const x = xs[i]; note(g, called[i], [x, y1], F, { fill: dark(c) }); if (few > 0.01) g.type(String(meet[i + 1]), [x, y2], N, { fill: dark(c), alpha: few }); });
    // the count itself, set large over the words. It slides in from the side of the page
    if (big > 0.01) { let x = (env.low ? 450 : 1064) + (1 - smooth(big)) * 1500; const size = env.low ? 100 : 152, y = env.low ? -330 : -560; [[meet[1], look.string], [":", look.ink], [meet[2], dark(look.amber)], [":", look.ink], [meet[3], look.cobalt]].forEach(([q, c]) => { const word = String(q), o = { fill: c, anchor: "start" }; g.type(word, [x, q === ":" ? y - 12 : y], size, o); x += g.measure(word, size, o) + 20; }); }
    const deep = clamp((s.low - 0.88) * 9); if (deep > 0.01) { const x = spot(-24)[0], o = { fill: shade(look.brass, -0.42), alpha: deep }; note(g, "C", [x, y1], F, o); g.type("1", [x, y2], N, o); }
  },
  notes: {
    answer: "The three notes of a major triad swing 4, 5 and 6 times in the same moment, then meet and start again. No other three notes packed this close meet so soon. The meetings come so fast that the ear hears them as smooth, and the chord blends as if one deep string had made it.",
    meet: [
      ["Do, mi, sol", "The first, third and fifth notes of the scale you sing are a major triad."],
      ["Bugle calls", "A bugle has no keys. It plays the few notes its tube allows, and three of them in a row are a major triad."],
      ["Kumbaya", "The song starts by climbing a major triad, one note at a time."],
      ["The Blue Danube", "The famous waltz tune starts by climbing the three notes of a major triad, then waits on the top one."],
    ],
    number: ["4 : 5 : 6", "The swings of the three notes in the same moment when they are tuned pure, as on the paper here. A piano uses equal steps, so its middle note swings about 5.04 times, a little fast."],
    wrong: ["A major chord is a happy chord.", "The steps between the notes are what make it major. The mood comes from speed, rhythm and what you have heard before. Plenty of sad songs are full of major chords."],
    about: { name: "Major chord", wiki: "https://en.wikipedia.org/wiki/Major_chord" }, see: ["music/minor-triad", "music/harmonics", "music/polyrhythm", "music/equal-temperament"],
  },
};
/** The count: four steps, then three, touching every key, black ones too. The red counter slides out from under the rail, and the others hop on from it, one key at a time. */
function hops(g, look, s) {
  const P = 7 * clamp((s.hops - 0.25) / 0.75), home = spot(s.root), red = [home[0], lerp(RAIL + 28, home[1], smooth(clamp(s.hops / 0.25)))], stand = (i) => (i <= 0 || P <= 0 ? red : spot(s.root + Math.min(i, P)));
  range(Math.ceil(P), (i) => { const c = i < 4 ? look.amber : look.cobalt, a = stand(i), b = stand(i + 1); g.line([[a[0] + 5, a[1] + 8], [b[0] + 5, b[1] + 8]], { stroke: look.shadow, thick: 6, alpha: 0.3 }).cord([a, b], 6, c, { light: 0.4 }); });
  for (let i = P > 0 ? 7 : 0; i >= 0; i--) { if (i > Math.ceil(P)) continue; const p = stand(i), c = i === 0 ? look.string : i <= 4 ? look.amber : look.cobalt, r = 14.5; g.circle([p[0] + 4, p[1] + 6], r, { fill: look.shadow, alpha: 0.35 }).circle(p, r, { fill: g.radial(p, r, [[0, shade(c, 0.42)], [0.6, c], [1, shade(c, -0.2)]], [p[0] - 5, p[1] - 6]), stroke: look.edge, width: 1.2 }); if (i) g.type(String(i <= 4 ? i : i - 4), [p[0], p[1] + 0.5], 20, { fill: i <= 4 ? look.ink : look.ivory, weight: 600 }); }
}
/** The strip of paper with its holes. Every hole is one swing, and a brass line lies wherever all the notes land together. long: how much of it is out, back: how far it has been pulled back in */
function paper(g, look, s, view, t, tone, long, back) {
  const sc = 1 / ratio(s.root), q = (t * 34) % (120 * RED), x0 = lerp(-74, -712, clamp(s.low)), x1 = 402, box = [[x0, RAIL - long], [x1, RAIL - long], [x1, RAIL + 4], [x0, RAIL + 4]], far = Math.min(long, RAIL - view[1] + 40) + back;
  cast(g, look, box, [12, 17], 0.36); g.poly(box, { fill: g.linear([x0, 0], [x1, 0], [[0, shade(look.ivory, 0.35)], [0.7, look.ivory], [1, shade(look.ivory, -0.06)]]), stroke: look.edge, width: 1 });
  g.with({ clip: box }, () => {
    // a pale stripe above every black key, and the small holes that feed the paper along
    for (let n = Math.ceil((x0 / W / 7) * 12); n < 18; n++) if (isBlack(n)) { const x = spot(n)[0]; if (x - 14 > x0 + 24 && x + 14 < x1 - 24) g.rect(x - 13.5, RAIL - far, 27, far, { fill: look.cobalt, alpha: 0.075 }); }
    for (const x of [x0 + 13, x1 - 13]) for (let d = (q * sc) % 25; d < far; d += 25) g.circle([x, RAIL - d + back], 3.6, { fill: shade(look.ground, -0.12), stroke: shade(look.ivory, -0.4), width: 0.7 });
    // while the middle note slides, its holes are counted from the last place where both chords meet, so they never race
    const m = near(s.mid), P = MID[m][1] * RED, sure = smooth(clamp(1 - Math.abs(s.mid - m) * 2.2)), both = BOTH[low(s.mid)] * RED, from = Math.floor(q / both) * both;
    const lines = (each, fn, start = 0) => { for (let i = Math.floor((q - start) / each); (q - start - i * each) * sc < far; i--) { const y = RAIL - (q - start - i * each) * sc + back; if (y < RAIL + 30) fn(y, i); } };
    const gone = (1 - sure) * (x1 - x0), a = x0 + 28 - gone, b = x1 - 28 - gone; // the brass lines are rods that slide out to the left when the chord changes
    if (sure > 0) lines(P, (y) => g.line([[a, y + 3], [b, y + 3]], { stroke: look.shadow, thick: 5, alpha: 0.2 }).line([[a, y], [b, y]], { stroke: look.edge, thick: 5.4 }).line([[a, y], [b, y]], { stroke: look.brass, thick: 3.8 }).line([[a, y - 0.9], [b, y - 0.9]], { stroke: shade(look.brass, 0.6), thick: 1 }));
    const rates = [[1, MID[m][1]], [middle(s.mid), MID[m][2], from], [1.5, MID[m][3]]], hole = (p, c, r) => g.circle(p, r, { fill: shade(c, -0.34) }).with({ clip: range(36, (i) => [p[0] + r * Math.cos((i / 36) * 6.2832), p[1] + r * Math.sin((i / 36) * 6.2832)]) }, () => g.circle([p[0] + 2.2, p[1] + 3], r, { fill: c })).circle(p, r, { stroke: look.edge, width: 1.1 });
    const show = s.count * sure;
    tone.forEach(([n, c], k) => { const x = spot(n)[0], [r, many, start] = rates[k]; lines(RED / r, (y, i) => { hole([x, y], c, HOLE); if (show > 0.01) g.type(String(mod(i - 1, many) + 1), [x, y + 0.5], 20, { fill: k === 1 ? look.ink : look.ivory, weight: 600, alpha: show }); }, start); });
    if (s.low > 0.002) lines(4 * RED, (y) => hole([spot(-24)[0], y], look.brass, HOLE));
  });
}
