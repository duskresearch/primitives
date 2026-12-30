import { TAU, add, clamp, lerp, phase, range, smooth, smoother, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bird, head, lipsOf, ribbon, tract, utter } from "./parts.mjs";

// The breath leaves the lips and keeps going left, so a sound made at time a is now (q - a) * SPEED units away. Its width is its loudness.
const SPEED = 1300, H = 98, NAN = [["ba", "b uh", 1.05], ["na", "n a", 1.35], ["na", "n uh", 1.05]], HUSH = ["", "hush"];
const order = (j) => { const w = ["p", "a", "n", "t"]; w.splice(j, 0, "l"); return w; };
const SAY = range(5, (j) => utter([...NAN, HUSH, ...NAN, HUSH, ["plant", order(j).join(" "), 1.3], HUSH]));
const S = SAY[1], syl = (i) => S.syllables[i], START = syl(8).a, END = syl(8).b;
const WORDS = [[syl(0).a, syl(2).b], [syl(4).a, syl(6).b], [START, END]];
const LETTER = { b: "b", uh: "a", n: "n", a: "a", p: "p", l: "l", t: "t" };
const sounds = (j, w) => SAY[j].sounds.filter((x) => x.key !== "hush" && (x.a + x.b) / 2 > WORDS[w][0] && (x.a + x.b) / 2 < WORDS[w][1]);
// a slot counts as a summit when the l is louder than both its neighbors
const SUMMIT = range(5, (j) => { const L = sounds(j, 2).map((x) => x.loud), a = L[j - 1] ?? 0, b = L[j + 1] ?? 0; return L[j] > a && L[j] > b ? 1 : 0; });
const mixOf = (l) => { const j = Math.min(3, Math.floor(clamp(l, 0, 4))); return [j, j + 1, smoother(clamp(l - j))]; };

function voice(l) {
  const [a, b, u] = mixOf(l);
  const loud = (q) => (q < 0 || q > S.total ? 0 : q > START && q < END ? lerp(SAY[a].loud(q), SAY[b].loud(q), u) : S.loud(q));
  const floor = (q) => { let f = 5; for (const [x, y] of WORDS) f = Math.max(f, 5 + 10 * smooth(clamp((q - x + 0.02) / 0.03)) * smooth(clamp((y + 0.02 - q) / 0.03))); return f; };
  return { loud, half: (q) => Math.max(floor(q), H * loud(q)) };
}
const path = (d) => [-14 - d, 4 - 114 * smooth(clamp((d - 20) / 400))];
const slope = (d) => Math.atan2(path(d - 4)[1] - path(d + 4)[1], 8);
const SWELL = 2.1, grow = (d, tall) => (tall ? lerp(1, SWELL, smooth(clamp((d - 150) / 330))) : 1); // fuller on a phone, which has the height for it
const hopOf = (a, tall) => (a === 1 ? (tall ? 450 : 225) : 128 * (tall ? SWELL : 1)); // the l jumps from slot to slot, and clears the bird when it crosses the a
const taper = (d) => smooth(clamp(d / 90));

function letters(g, look, q, l, tall) {
  const [a, b, u] = mixOf(l);
  for (let w = 0; w < 3; w++) {
    const A = sounds(a, w), B = sounds(b, w), used = new Set();
    for (const x of A) {
      const i = B.findIndex((y, i) => y.key === x.key && !used.has(i)); used.add(i); const y = B[i];
      const tc = lerp((x.a + x.b) / 2, (y.a + y.b) / 2, u), d = (q - tc) * SPEED; if (d < 8) continue;
      const big = grow(d, tall), hop = w === 2 && x.key === "l" ? Math.sin(Math.PI * u) * hopOf(a, tall) : 0, p = path(d), k = Math.max(48, x.loud * H * 1.85) * taper(d) * lerp(1, big, 0.8);
      g.type(LETTER[x.key], [p[0], p[1] - hop + k * 0.02], k, { fill: look.ink, rot: slope(d) });
    }
  }
}

const HAND = through([[80, 118], [72, 103], [40, 99], [0, 97], [-52, 99], [-112, 104], [-168, 118], [-216, 146], [-242, 188], [-262, 262], [-280, 340], [-284, 420], [-170, 420], [-168, 340], [-164, 268], [-150, 214], [-118, 184], [-70, 160], [-20, 145], [40, 137], [74, 130]], 7, true);
const THUMB = through([[-150, 196], [-104, 176], [-60, 178], [-22, 172], [10, 160], [22, 168], [12, 182], [-22, 196], [-66, 210], [-110, 222], [-146, 230]], 7, true);
function hand(g, look, at, rot) {
  const c = mix(look.skin, look.tongue, 0.62), E = look.edge;
  g.with({ at, rot }, () => {
    g.poly(HAND.map((p) => add(p, [9, 14])), { fill: look.shadow, alpha: 0.26 });
    g.poly(HAND, { fill: g.linear([-120, 90], [-60, 330], [[0, shade(c, 0.3)], [0.35, c], [1, shade(c, -0.22)]]), stroke: E, width: 1.5 });
    g.poly(THUMB, { fill: g.linear([-60, 170], [-60, 226], [[0, shade(c, 0.2)], [1, shade(c, -0.1)]]), stroke: E, width: 1.3 });
    g.line([[[-34, 101], [-31, 108], [-33, 115]], [[22, 100], [24, 106], [22, 112]], [[-112, 107], [-104, 112], [-98, 121]]].map((l) => through(l, 5)), { stroke: shade(c, -0.55), width: 1.1, alpha: 0.7 });
    g.poly(through([[80, 116], [73, 105], [56, 103], [54, 108], [66, 114]], 5, true), { fill: mix(look.bone, c, 0.35), stroke: E, width: 0.9 });
    g.poly(through([[20, 167], [12, 161], [-2, 166], [2, 172], [14, 174]], 5, true), { fill: mix(look.bone, c, 0.35), stroke: E, width: 0.9 });
    const cuff = [[-292, 300], [-282, 292], [-150, 300], [-146, 312], [-130, 700], [-126, 1500], [-370, 1500], [-326, 700]]; g.poly(cuff, { fill: g.linear([-300, 300], [-150, 330], [[0, shade(look.leaf, 0.2)], [0.5, look.leaf], [1, shade(look.leaf, -0.25)]]), stroke: E, width: 1.5 });
    g.line([[-296, 326], [-146, 334]], { stroke: shade(look.leaf, -0.5), width: 1.1, dash: [5, 4] });
  });
}

// the hand is drawn over the chest, with the sleeve running down off the page
const LAND = [[0.28, 0.5], [0.52, 0.78], [0.78, 1]];
function perch(g, look, x, y, e, i, k = 0.62, from = [420 + 60 * i, 520]) { // e: 0 far off, 1 sitting
  if (e <= 0) return; const u = 1 - e, hopIn = Math.sin(Math.PI * e) * 26;
  g.with({ at: [x + u * from[0], y + 2 - u * from[1] - hopIn], rot: -0.5 * u }, () => bird(g, look, [0, 0], k, { flip: true, awake: 1, sing: phase(e, 0.8, 1) * (i % 2 ? 0.25 : 0.7) }));
}

const rippled = (w, x, t) => w - 6 * clamp((w - 16) / 30) * (0.5 + 0.5 * Math.cos((x * TAU) / 14 + t * 5));
/** The buzz of the voice, printed faintly across the breath. */
const buzz = (g, look, D, at, half) => g.line(D.filter((_, i) => i % 3 === 0).map((d, i) => { const w = half(d), p = at(d), k = w > 22 ? w * lerp(0.5, 0.86, (i * 7 % 10) / 10) : 0; return [[p[0], p[1] - k], [p[0], p[1] + k]]; }).filter(([a, b]) => b[1] > a[1]), { stroke: shade(look.breath, -0.3), width: 1, alpha: 0.34 });
/** Banana comes back on a ribbon of its own and stops above plant, so the two can be counted side by side. */
function again(g, look, view, V, two, t, tall) {
  if (two < 0.003) return; const k = tall ? SWELL : 1, [a, z] = WORDS[1], mid = (a + z) / 2, y = path(900)[1] - (tall ? 630 : 352), X = -807 - 2500 * (1 - phase(two, 0, 0.74)), end = X + 1500, x0 = view[0] - 40, x1 = Math.min(view[2] + 40, end); if (x1 - x0 < 8) return;
  const half = (x) => { const q = mid + (x - X) / SPEED; return rippled((q > a - 0.3 && q < z + 0.3 ? V.half(q) : 5) * k, x, t) * smooth(clamp((end - x) / 90)); }, n = Math.ceil((x1 - x0) / 3), D = range(n + 1, (i) => lerp(x0, x1, i / n));
  ribbon(g, look, D.map((x) => [x, y]), { w: (i) => half(D[i]), cast: [8, 12] }); buzz(g, look, D, (x) => [x, y], half);
  for (const s of sounds(1, 1)) { const x = X + ((s.a + s.b) / 2 - mid) * SPEED, size = Math.max(48, s.loud * H * 1.85) * lerp(1, k, 0.8); g.type(LETTER[s.key], [x, y + size * 0.02], size, { fill: look.ink }); }
  sounds(1, 1).filter((s) => s.kind === "vowel").forEach((s, i) => { const x = X + ((s.a + s.b) / 2 - mid) * SPEED; perch(g, look, x, y - half(x), phase(two, 0.58 + i * 0.1, 0.8 + i * 0.1), i, (i === 1 ? 0.72 : 0.54) * (tall ? 1.4 : 1)); });
}

export default {
  ask: "Why does “banana” take three beats, and “plant” only one?",
  live: true, still: 0.4,
  opening: { q: 1.15, l: 1, hand: 1, b0: 1, b1: 0, b2: 0, two: 0 },
  frame: [-965, -378, 1330, 830], tall: [-335, -400, 600, 1000],
  title: { set: { q: 1.12, hand: 0 }, frame: [-1500, -325, 830, 345], tall: [-1290, -540, 510, 700], at: "bl", room: [0, 0.02, 1, 0.72] },
  beats: [
    { say: "Rest the back of your hand under your chin.", set: {}, at: "l", room: [0, 0, 1, 1] },
    { say: "Say banana, and hold the second n. Your tongue shuts the mouth, and a thin voice leaks out through the nose.", set: { q: 1.712 }, frame: [-560, -316, 760, 476], tall: [-215, -250, 400, 500], at: "tl", room: [0, 0, 1, 1] },
    { say: "Let go, and the jaw drops for the last vowel. It drops three times in banana, and the voice swells three times.", set: { q: 1.87, b1: 1 }, frame: [-965, -378, 1330, 830], tall: [-800, -965, 875, 1700], at: "l", room: [0, 0, 1, 1] },
    { say: "Now say plant. Five sounds, but the jaw drops only once.", size: "l", set: { q: 3.02, b2: 1 }, at: "bl", room: [0, 0, 1, 1] },
    { say: "Quiet sounds climb to the a and fall away from it, so all five share one hill. One hill is one beat.", set: { q: 3.3, b2: 1 }, frame: [-1215, -325, 780, 350], tall: [-1180, -560, 740, 820], at: "tl" },
    { say: "Put the l in front of the p, and an English speaker opens the mouth twice. The hill breaks in two, and so does the beat.", set: { q: 3.3, b2: 1, l: 0 }, frame: [-1215, -310, 640, 330], tall: [-1185, -540, 530, 800], at: "br" },
    { say: "Banana has three loud vowels, so the voice climbs three hills. In plant, one vowel carries the other four sounds. That makes one hill, and one beat.", set: { q: 3.3, b2: 1, two: 1 }, frame: [-1205, -690, 850, 715], tall: [-1200, -1100, 805, 1250], at: "l", room: [0.33, 0.03, 1, 1] },
  ],
  play: { say: "Slide the l through plant. In only two places does it leave you with a single bird. Find them.", set: { q: 3.3, b2: 1, l: 4, two: 0 }, frame: [-1225, -345, 800, 390], tall: [-1185, -620, 750, 900], at: "bl" },
  handles: [{ key: "l", min: 0, max: 4, step: 1, glide: true, label: "Where the l sits in the word", from: 8, value: (s) => { const j = Math.round(s.l); return `${order(j).join("")}: ${SUMMIT[j] ? "two hills, two beats" : "one hill, one beat"}`; }, at: (s, env) => { const k = env.tall ? 1.95 : 1, [a, b, u] = mixOf(s.l), c = (j) => { const x = sounds(j, 2).find((x) => x.key === "l"); return (x.a + x.b) / 2; }, p = path((s.q - lerp(c(a), c(b), u)) * SPEED); return [p[0], p[1] + 66 * k - Math.sin(Math.PI * u) * hopOf(a, env.tall)]; } }],
  strip: [2, 3, 4, 7],
  draw(g, s, { look, view, t, tall }) {
    const { q, l } = s, V = voice(l), pose = S.pose(q - 0.013), open = S.loud(q); pose.jaw = clamp(0.05 + 0.82 * open ** 1.4, 0, 0.95);
    { const n = smooth(clamp((pose.velum - 0.45) / 0.4)); pose.tx -= n; pose.ty -= n; } // for n the tip goes where t has it, or tract() finds a gap beside it and the breath is not stopped
    const near = view[2] > -480, T = near ? tract(pose) : null, M = near ? lipsOf(T) : { p: [-14, 4], root: 5 };
    const from = Math.max(0, -view[2] - 40), to = Math.min(-view[0] + 40, 2100), n = Math.ceil((to - from) / 3), D = range(n + 1, (i) => lerp(from, to, i / n));
    const half = (d) => { const then = q - d / SPEED; return lerp(Math.min(M.root, 9), rippled(V.half(then) * grow(d, tall), -d, t), taper(d)); };
    const pts = D.map((d) => (d < 60 ? add(M.p, [-d + (M.shut ? 0 : 5), (path(d)[1] - M.p[1]) * smooth(d / 60)]) : path(d)));
    const B = tall ? 1.4 : 1, breath = (cast) => {
      ribbon(g, look, pts, { w: (i) => half(D[i]), cast });
      buzz(g, look, D.filter((d) => d > 60), (d) => path(d), half); letters(g, look, q, l, tall);
      // a bird for every summit
      [s.b0, s.b1].forEach((b, w) => sounds(1, w).filter((x) => x.kind === "vowel").forEach((x, i) => { const d = (q - (x.a + x.b) / 2) * SPEED, p = path(d); if (d > 20 && p[0] > view[0] - 200) perch(g, look, p[0], p[1] - half(d), w ? phase(b, ...LAND[i]) : b, i, (i === 1 ? 0.72 : 0.54) * lerp(1, B, clamp((d - 150) / 330))); }));
      const [a, b, u] = mixOf(l), at = (j, key) => { const x = sounds(j, 2).find((x) => x.key === key); return (x.a + x.b) / 2; }, spot = (key) => { const d = (q - lerp(at(a, key), at(b, key), u)) * SPEED; return [path(d), half(d), d]; };
      const [p, w, d] = spot("a"); if (d > 20) perch(g, look, p[0], p[1] - w, phase(s.b2, 0.62, 1), 0, 0.72 * B);
      const [p2, w2, d2] = spot("l"), on = lerp(SUMMIT[a], SUMMIT[b], u) * phase(s.b2, 0.7, 1); if (d2 > 20) perch(g, look, p2[0], p2[1] - w2, on, 1, 0.54 * B, [70, 900]); // from straight above, clear of the other bird
    };
    breath([8, 12]); again(g, look, view, V, s.two, t, tall);
    if (near) {
      head(g, look, pose, { buzz: t * 9, chest: 0.6 });
      // what leaves by the nose joins the breath from behind
      if (pose.velum > 0.05) g.with({ clip: [[view[0] - 9, view[1] - 9], [-47, view[1] - 9], [-47, view[3] + 9], [view[0] - 9, view[3] + 9]] }, () => breath(null));
      const rest = tract({ ...pose, jaw: 0.05 }).chin, drop = T.chin[1] - rest[1], u = 1 - smooth(s.hand); if (s.hand > 0.001) hand(g, look, [-160 * u + drop * 0.35, drop * 0.88 + 520 * u], -0.05 * open);
    }
  },
  notes: {
    answer: "A syllable is usually one opening of the mouth: a loud vowel sound with quieter sounds gathered around it. Banana opens the mouth three times, so it has three syllables. Plant has five sounds but only one vowel. The others climb up to it and fall away from it, so they all fit into a single beat.",
    meet: [["A baby at seven months", "“Ba-ba-ba” is a jaw going up and down while the voice stays on. Babies babble in syllables before they have a single word."], ["Strengths", "One beat, with one vowel in the middle of eight consonant letters. Few English syllables carry more."], ["Button", "Many people say the second half with no vowel at all. The n is the loudest sound left, so it makes the beat by itself."], ["Russian", "The word for forehead has a form, {ru:lba}, that begins with an l before a b and still counts as one beat. Each language sets its own limits."]],
    number: ["6", "Syllables an English speaker reads out in a second. In [the same study](https://doi.org/10.1353/lan.2011.0057), Japanese speakers managed nearly eight.", "Speech rates in English and Japanese"],
    wrong: ["Longer words always have more syllables.", "Letters don’t count. “Strengths” has nine letters and one syllable. “Area” has four letters and three."],
    about: { name: "Syllable", wiki: "https://en.wikipedia.org/wiki/Syllable" }, see: ["language/vowel", "language/stress", "music/pulse", "language/syllabary"],
  },
};
