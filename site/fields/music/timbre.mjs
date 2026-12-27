import { TAU, clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cast, steel, violin } from "./parts.mjs";
import { clock, voices } from "./_sound.mjs";

// Every sound is a ribbon in space: x runs along it, z is up, and y is depth. The parts of a sound stand behind it, one after another.
// From the front you see waves. Walk around to the end and the same ribbons run toward you, each one as tall as it is strong.
const PERIOD = 250, PARTS = 8, SIX = range(6, (i) => "h" + (i + 1));
// How much of each harmonic, with the first as 1. The bow drags a string into a sawtooth, and the nth harmonic of a sawtooth is 1/n as strong.
// The flute is a real one playing the A at 440, read off a spectrum measured at the University of New South Wales (dB below the first).
const BOW = range(PARTS, (i) => 1 / (i + 1)), FLUTE = [0, 0, 7.5, 13.5, 20.5, 29.5, 28.5, 26.5].map((d) => 10 ** (-d / 20));
// The spectrum doesn't say how the parts line up in time, which the ear hardly notices, so these shifts are chosen to draw well.
const LINED = [0, -1.6, -0.5, 2, 0, 0, 0, 0], NONE = range(PARTS, () => 0);
const one = (n, a, ph, x) => a * Math.sin(n * x + ph), total = (mix, ph) => (x) => mix.reduce((y, a, i) => (a ? y + one(i + 1, a, ph[i], x) : y), 0);
/** The whole sawtooth, its corners rounded a little, as a real string's are. */
const TEETH = range(501, (i) => { const x = (i / 500) * TAU; let y = 0; for (let n = 1; n <= 36; n++) { const u = (Math.PI * n) / 37; y += (Math.sin(n * x) / n) * (Math.sin(u) / u); } return y; });
const SAW = (x) => { const u = (((x / TAU) % 1) + 1) % 1 * 500, i = Math.floor(u); return lerp(TEETH[i], TEETH[Math.min(500, i + 1)], u - i); };

// The two instruments take turns: for half of every ROUND the red ribbon runs and sounds while the blue one holds still, then the other way around.
const ROUND = 5, run = (x) => { const v = 1 / 0.85, u = clamp(x); return u < 0.15 ? (v * u * u) / 0.3 : u > 0.85 ? 1 - (v * (1 - u) ** 2) / 0.3 : v * (u - 0.075); };
const turns = (t, s) => { const c = Math.floor(t / ROUND), u = t / ROUND - c, on = (x) => lerp(1, x > 0 && x < 1 ? smooth(clamp(Math.min(x, 1 - x) / 0.1)) : 0, s.turns); return { red: lerp(t, ROUND * (c + run(u * 2)), s.turns), blue: lerp(t, ROUND * (c + run(u * 2 - 1)), s.turns), loudRed: on(u * 2), loudBlue: on(u * 2 - 1) }; };

// long: 1 when ribbons run off the page, 0 when they are cut short to be looked at. born: 1 when they start at their instrument.
const OPEN = { open: 1, away: 1, long: 0, born: 0 }, TURNED = { ...OPEN, yaw: -42, pitch: 32, size: 74, ry: 0, fy: 1800 }, END = { ...OPEN, yaw: -78, pitch: 12, sum: 0, bar: 1, gate: 1, wide: 50, step: 92, size: 156, ry: 0 };
const STILL = { vx: 120, vy: 40, vk: 2.1, tvx: 120, flx: 640, fly: -330, flk: 2.1, flr: -0.3, tflx: 640, born: 0, turns: 1 };
const GATES = { at: "tr", room: [0, 0, 1, 1], frame: [-440, -242, 895, 558], tall: [-446, -560, 902, 1230], tallRoom: [0, 0.17, 1, 0.83] };
export default {
  ask: "How can you tell a violin from a flute when they play the same note?",
  live: true, still: 1.2, thumb: 0, strip: [2, 3, 5, 6],
  opening: { yaw: -7, pitch: 13, vx: -455, vy: -165, vk: 1.3, tvx: -290, flx: -300, fly: 200, flk: 2, flr: 0, tflx: -175, away: 0, shown: 1, long: 1, born: 1, rule: 0, open: 0, sum: 1, bar: 0, gate: 0, rx: 0, ry: -185, fx: 0, fy: 200, step: 66, wide: 34, size: 56, turns: 0, mine: 0, h1: 1, h2: 0.6, h3: 0, h4: 0.35, h5: 0, h6: 0 },
  frame: [-560, -390, 1160, 740], tall: [-300, -420, 620, 860], tallRoom: [0, 0.06, 1, 0.82],
  title: { set: { ...STILL, shown: 0 }, frame: [-520, -390, 1130, 700], tall: [-190, -480, 620, 900], tallRoom: [0, 0, 1, 0.8] },
  beats: [
    { say: "A violin and a flute take turns on the same note. Each sound is drawn here as a ribbon that rises and falls as the sound swings.", at: "bl", set: { turns: 1 } },
    { say: "Both ribbons repeat in step, 440 times a second. That makes them the same note. But one has teeth, and the other rolls like hills.", at: "bl", set: { rule: 1, away: 1, born: 0 }, frame: [-330, -350, 660, 690], tall: [-210, -340, 420, 680] },
    { say: "Pull the violin's ribbon apart, and out come smooth waves.", size: "l", at: "tr", set: TURNED, frame: [-470, -545, 900, 825], room: [0, 0, 1, 1], tall: [-470, -640, 940, 1240], tallRoom: [0, 0.14, 1, 1] },
    { say: "The first swings once for each tooth. The next swings twice, then three times, and so on. These waves are its harmonics.", at: "bl", set: { ...TURNED, yaw: -20, pitch: 30, step: 96, size: 62 }, frame: [-300, -20, 600, 372], tall: [-190, -250, 380, 640] },
    { say: "Walk around to the end, and the ribbons run toward you through brass gates. The taller the gate, the stronger the harmonic.", ...GATES, set: { ...END, fy: 0, fx: -1800 } },
    { say: "Now send the flute through the same gates. It fills the first and overflows the next two. From the fifth on, its waves are less than half as tall as those of the violin string.", ...GATES, set: { ...END, rx: -1800, fy: 0 } },
    { say: "That mix is called timbre, said TAM-ber. Your ear blends the harmonics into one sound. Each instrument has its own mix, and that helps you tell them apart.", at: "bl", set: STILL, frame: [-700, -420, 1640, 860], tall: [-190, -480, 620, 960] },
  ],
  play: { say: "Pull the six ribbons up or down to mix a sound of your own. The front one is all of them together. Try to give it teeth.", at: "tl", set: { ...OPEN, yaw: -42, pitch: 30, sum: 1, bar: 0, ry: -1800, fy: -1800, size: 92, wide: 44, step: 94, mine: 1 }, frame: [-500, -575, 1010, 955], room: [0, 0, 1, 1], tall: [-432, -600, 934, 1150], tallRoom: [0, 0.15, 1, 0.86] },
  audioLabel: "Hear violin and flute",
  audio(ac, out) { // the A of 440 swings a second, with the harmonics that are drawn
    const v = voices(ac, out, 2), own = voices(ac, out, 1), there = (x, y) => 1 - smooth(part(Math.hypot(x, y), 400, 1000)); v.shape(0, BOW); v.shape(1, FLUTE);
    return { update(s, env) { const o = turns(clock(ac, env), s), full = 0.62 + 0.38 * s.turns, mine = SIX.map((h) => s[h]); v.set(0, 440, full * o.loudRed * there(s.rx, s.ry)); v.set(1, 440, full * o.loudBlue * there(s.fx, s.fy)); own.shape(0, mine); own.set(0, 440, 0.75 * s.mine * clamp(mine.reduce((a, b) => a + b, 0))); }, stop() { v.stop(); own.stop(); } };
  },
  handles: SIX.map((key, i) => ({ key, min: 0, max: 1, label: `Strength of harmonic ${i + 1}`, from: 8, value: (s) => `${Math.round(s[key] * 100)} percent. This wave swings ${440 * (i + 1)} times a second`, at: (s, env) => grip(turn({ look: env.look }, s, env.tall, 0), s, i, env.tall) })),
  draw(g, s, env) {
    const { look, view, tall } = env, o = turns(env.t, s), k = TAU / PERIOD, seen = (y) => y > view[1] - 700 && y < view[3] + 700, L = reach(s, tall), at = (time) => (x) => x * k - TAU * time * 0.14, big = { ...s, size: s.size * (tall ? 1 + 2.1 * s.bar : 1) };
    const X = tall ? [s.tvx, s.tflx] : [s.vx, s.flx], from = (x) => lerp(-L, x, s.born), out = (c, whole, amounts, ph, aside, y, x, time) => { if (seen(y) && Math.abs(aside) < 1750) sound(g, turn(g, s, tall, y, aside), c, whole, amounts, ph, big, [from(x), L], at(time)); };
    if (s.rule > 0.01) g.line(range(9, (i) => { const x = (i - 4) * PERIOD + ((env.t * 0.14 * PERIOD) % PERIOD); return [[x, s.ry - 190], [x, s.fy + 190]]; }), { stroke: look.ink, width: 1.1, alpha: 0.5 * s.rule, dash: [2, 7] });
    if (s.shown > 0.01) g.with({ at: [900 * (1 - s.shown), 0] }, () => { out(look.string, SAW, BOW, NONE, s.rx, s.ry, X[0], o.red); if (s.fx > -1 || s.sum < 0.01) out(look.cobalt, total(FLUTE, LINED), FLUTE, LINED, s.fx, s.fy, X[1] - 14, o.blue); });
    if (s.gate > 0.01) gates(g, turn(g, s, tall, 1100 * (1 - smooth(s.gate))), look, big, L, tall);
    if (s.mine > 0.01) { const mine = SIX.map((h) => s[h]), sum = total(mine, NONE), top = Math.max(...range(90, (i) => Math.abs(sum((i / 90) * TAU)))), w = turn(g, s, tall, 0); sound(g, w, look.amber, (x) => sum(x) * Math.min(1, 1.5 / Math.max(top, 1e-6)), mine, NONE, big, [-L, L], (x) => x * k - holdAt(tall)); }
    if (s.away < 0.99) g.with({ at: [-1700 * s.away, 0] }, () => { violin(g, look, { at: [X[0], s.vy], k: s.vk, t: env.t * 0.55, amp: 2.2 * o.loudRed }); flute(g, look, { at: [X[1], s.fly], k: s.flk, rot: s.flr }); });
  },
  notes: {
    answer: "Both sounds repeat at the same rate, so they are the same note. But each is a mix of harmonics, faster swings that fit inside the slow one. A bowed string is rich in high harmonics, and a flute has few strong ones. Your ear blends the mix into one sound, its timbre, and knows it.",
    meet: [
      ["[Vowels](/language/vowel)", "Sing one long note and slide from ee to oo. The note stays the same. Your mouth changes which harmonics come out strongest."],
      ["A violin mute", "It is a small clip that sits on the bridge. Its extra weight holds back the high harmonics most, so the violin sounds softer and darker."],
      ["An electric organ", "On a Hammond organ the player slides small bars in and out. Each one adds more or less of a single smooth wave, much like the ribbons on the last screen here."],
      ["The first moment", "The scrape of the bow and the puff of breath count too. When researchers [cut the start off](https://doi.org/10.1121/1.1919317) recorded notes, listeners found it harder to name the instrument. The ribbons here show only the steady part that follows."],
    ],
    number: ["1/5", "The strength of a bowed string's fifth harmonic next to its first. The eighth is 1/8. On a flute playing the same A, the fifth is weaker still. A violin's wooden body then makes some harmonics stronger and others weaker."],
    about: { name: "Timbre", wiki: "https://en.wikipedia.org/wiki/Timbre" }, see: ["music/harmonics", "music/bow", "music/sound-wave"],
  },
};

/** How far a ribbon runs to each side, and the space it stands in. A phone sees it closer to end on, so it fills the taller page. */
const reach = (s, tall) => lerp(lerp(tall ? 640 : 460, 150, s.bar), tall ? 700 : 1250, s.long);
const turn = (g, s, tall, y, x = 0) => space(g, { yaw: tall ? s.yaw - lerp(30, 0, s.bar) * Math.sin(Math.PI * clamp(-s.yaw / 90)) : s.yaw, pitch: tall ? s.pitch * lerp(1.45, 1.15, s.bar) : s.pitch, at: [x, y] });
const deep = (s, i, count) => ((i + 1) * s.step - ((count + 1) / 2) * s.step) * s.open; // where part i stands
// On the last screen the ribbons hold still. Each grip sits on the crest of its ribbon nearest the reader, and pulling it makes that whole ribbon taller or flatter.
const holdAt = (tall) => (TAU / PERIOD) * (reach({ long: 0, bar: 0 }, tall) - 46) - Math.PI / 2; // puts a crest of the first ribbon just inside the near end
const crest = (i, tall) => { const n = i + 1, end = reach({ long: 0, bar: 0 }, tall) - 12, top = (m) => ((Math.PI / 2 + TAU * m) / n + holdAt(tall)) * (PERIOD / TAU); let m = 40; while (top(m) > end) m--; return top(m); };
const grip = (w, s, i, tall) => w.p([crest(i, tall), deep(s, i, 6) + s.wide / 2, s.size * s[SIX[i]]]);
/** A sound and its parts, back to front. While it opens, every part starts out as a copy of the whole. */
function sound(g, w, c, whole, amounts, ph, s, [x0, x1], phase) {
  const rise = (x) => lerp(1, smooth(clamp((x - x0) / 230)), s.born), last = deep(s, 0, amounts.length), full = (x) => s.size * rise(x) * whole(phase(x)), split = smooth(s.open), lag = -phase(0) / TAU;
  if (s.open > 0.01) for (let i = amounts.length - 1; i >= 0; i--) { const part = (x) => s.size * one(i + 1, amounts[i], ph[i], phase(x)); ribbon(g, w, mix(c, g.look.ivory, 0.1), split > 0.999 ? part : (x) => lerp(full(x), part(x), split), last + i * s.step * s.open, x0, x1, split < 0.999 ? 28 : amounts[i] > 0.001 ? Math.max(36, (i + 1) * 12) : 2, lag, s); }
  if (s.sum > 0.01) ribbon(g, w, c, full, last - 1.7 * s.step * s.open - (1 - s.sum) * 1300, x0, x1, 50, lag, s);
}
/** One ribbon standing on its edge in the air, painted from the far end to the near end. It has `per` pieces in each repeat, and they travel with the wave. */
function ribbon(g, w, c, z, y, x0, x1, per, lag, s) {
  const edge = g.look.edge, [vx0, vy0, vx1, vy1] = g.env.view, off = (a, b, c, d) => Math.max(a[0], b[0], c[0], d[0]) < vx0 || Math.min(a[0], b[0], c[0], d[0]) > vx1 || Math.max(a[1], b[1], c[1], d[1]) < vy0 || Math.min(a[1], b[1], c[1], d[1]) > vy1, dx = PERIOD / per, on = (((lag * PERIOD - x0) % dx) + dx) % dx, xs = [x0, ...range(Math.ceil((x1 - x0 - on) / dx), (i) => x0 + on + i * dx).filter((x) => x > x0 + 0.5 && x < x1 - 0.5), x1];
  const pts = xs.map((x) => { const h = z(x); return { x, h, a: w.p([x, y, h]), b: w.p([x, y + s.wide, h]) }; });
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], r = pts[i + 1]; if (off(p.a, p.b, r.a, r.b)) continue; const d = (r.h - p.h) / (r.x - p.x), l = Math.hypot(d, 1), up = [-d / l, 0, 1 / l], top = w.faces(up), f = mix(top ? w.tone(up, c) : shade(w.tone(up.map((v) => -v), c), -0.12), c, 0.2 * s.bar);
    g.poly([p.a, r.a, r.b, p.b], { fill: f, stroke: f, width: 0.8 }).line([[p.a, r.a], [p.b, r.b]], { stroke: edge, width: 1.1 });
  }
}
/** Eight brass gates on a rail, each as tall as the violin makes that harmonic. The ribbons come out through them. */
function gates(g, w, look, s, L, tall) {
  const first = deep(s, 0, PARTS), last = deep(s, PARTS - 1, PARTS) + s.wide, x = L + 9, floor = -s.size - (tall ? 40 : 24), deepRail = tall ? 74 : 46, m = tall ? 9 : 8, r = tall ? 5.2 : 3.6, base = [x - 24, x + 24];
  // the rail
  const face = (pts, k) => g.poly(pts.map((p) => w.p(p)), { fill: shade(look.rosewood, k), stroke: look.edge, width: 1.3 }), a = first - 34, b = last + 34;
  face([[base[0], a, floor], [base[1], a, floor], [base[1], b, floor], [base[0], b, floor]], 0.3); face([[base[1], a, floor], [base[1], b, floor], [base[1], b, floor - deepRail], [base[1], a, floor - deepRail]], -0.12);
  g.line([w.p([base[1], a, floor - 3]), w.p([base[1], b, floor - 3])], { stroke: shade(look.rosewood, 0.6), width: 1.2, alpha: 0.7 });
  g.line(range(4, (i) => range(40, (j) => w.p([base[1], lerp(a + 6, b - 6, j / 39), floor - deepRail * (0.2 + i * 0.2) + Math.sin(j * 0.8 + i * 2) * 1.4]))), { stroke: shade(look.rosewood, -0.5), width: 0.7, alpha: 0.4 });
  // the gates, and their numbers on the front of the rail
  const rod = (list, k = 1) => g.line(list, { stroke: look.edge, thick: 2 * r * k + 2.4 * g.px, join: "round", cap: "butt" }).line(list, { stroke: look.brass, thick: 2 * r * k, join: "round", cap: "butt" }).line(list.map(([u, v]) => [u - r * 0.32 * k, v - r * 0.3 * k]), { stroke: shade(look.brass, 0.72), thick: r * 0.5 * k, join: "round", cap: "butt" });
  BOW.forEach((h, i) => {
    const y0 = deep(s, i, PARTS) - m, y1 = y0 + s.wide + 2 * m, z = h * s.size + m, P = (y, v) => w.p([x, y, v]);
    for (const y of [y0, y1]) { const p = P(y, floor); g.ellipse(p, r * 2.4, r * 1.1, { fill: shade(look.brass, -0.2), stroke: look.edge, width: 1 }); }
    rod([P(y0, -z), P(y1, -z)], 0.7); rod([P(y0, floor), P(y0, z), P(y1, z), P(y1, floor)]);
    g.type(String(i + 1), w.p([base[1], (y0 + y1) / 2, floor - deepRail * 0.52]), deepRail * 0.62, { fill: look.ivory });
  });
}
/** A concert flute seen from above, in millimeters. The origin is the far end of its foot, and the head lies to the left. */
function flute(g, look, { at, k, rot }) {
  const S = mix(steel(look), look.ivory, 0.52), tube = (x0, x1, r) => g.rect(x0, -r, x1 - x0, 2 * r, { r: 1.5, fill: g.linear([0, -r], [0, r], [[0, shade(S, -0.15)], [0.22, shade(S, 0.75)], [0.5, S], [0.85, shade(S, -0.42)], [1, shade(S, -0.2)]]), stroke: look.edge, width: 1.2 });
  g.with({ at, scale: k, rot }, () => {
    cast(g, look, [[-670, -9], [0, -9], [0, 9], [-670, 9]], [12, 17], 0.42);
    tube(-670, -655, 8.4); tube(-655, -430, 9); tube(-452, -428, 10.4); tube(-428, -112, 9.5); tube(-116, -96, 10.6); tube(-96, 0, 9.5); tube(-6, 0, 10.4);
    // the lip hole on its raised rest
    g.ellipse([-606, 1], 24, 13.5, { fill: g.linear([0, -13], [0, 13], [[0, shade(S, 0.6)], [0.5, shade(S, 0.1)], [1, shade(S, -0.4)]]), stroke: look.edge, width: 1.2 }).ellipse([-606, 0], 6.4, 5.4, { fill: shade(look.ebony, -0.4), stroke: look.edge, width: 1 });
    // rod and key cups
    g.line([[-400, 9.5], [-122, 9.5]], { stroke: look.edge, thick: 5 }).line([[-400, 9.5], [-122, 9.5]], { stroke: shade(S, 0.2), thick: 3.6 }).line([[-90, 9.5], [-12, 9.5]], { stroke: look.edge, thick: 5 }).line([[-90, 9.5], [-12, 9.5]], { stroke: shade(S, 0.2), thick: 3.6 });
    for (const [x, r] of [[-392, 5], [-372, 6], [-350, 7.6], [-329, 7.6], [-308, 7.6], [-286, 7.8], [-262, 7.8], [-236, 8], [-211, 8], [-186, 8], [-160, 8.2], [-134, 8.2], [-80, 8.6], [-54, 8.6], [-27, 8.6]]) g.circle([x + 1.6, 1.6], r, { fill: look.shadow, alpha: 0.4 }).circle([x, -0.6], r, { fill: g.radial([x, -0.6], r, [[0, shade(S, 0.7)], [0.6, shade(S, 0.12)], [1, shade(S, -0.28)]], [x - r * 0.4, -0.6 - r * 0.45]), stroke: look.edge, width: 1.1 }).circle([x, -0.6], r * 0.45, { stroke: shade(S, -0.45), width: 0.8 });
  });
}
