// One road for the breath, from the throat to the lips, and three places to shut it. A candle in front of the lips shows what gets out.
// s.g walks through the shapes of the mouth in GATES. s.out counts puffs: 0 to 2 is the first one, 2 to 4 the next.
import { P, TAU, add, clamp, lerp, mod, part, range, smooth, sub, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { REST, SOUNDS, even, head, lipsOf, ribbon, tract, utter } from "./parts.mjs";
import { gust, neck, puff } from "./_consonant.mjs";

const OPEN = { ...REST, lip: 17, jaw: 0.3, voice: 0 }, AH = SOUNDS.uh;
const GATES = [SOUNDS.p, OPEN, SOUNDS.t, SOUNDS.k, SOUNDS.s, SOUNDS.m, OPEN];
const blend = (a, b, u) => Object.fromEntries(Object.keys(REST).map((k) => [k, lerp(a[k], b[k], u)]));
const walk = (list, x) => { const i = clamp(Math.floor(x), 0, list.length - 2); return blend(list[i], list[i + 1], smooth(clamp(x - i))); };
const CANDLE = [-300, 34], NEARER = [-246, 34], FOOT = 236; // on a phone the candle stands closer, so more of the head fits
// The road of the breath outside, from between the teeth to off the page. far(i) says how far point i is in front of the lips: below 4.5 it is still between them.
const far = (i) => i * 2 - 19.5, FAR = 756;
// ---- the word topic: a stop with the tip of the tongue, one with the lips, one with the back of the tongue
const SAY = utter([["to", "t ah"], ["pic", "p i k"]]), REACH = 1360, SPELL = ["t", "o", "p", "i", "c"], END = SAY.total + 0.1;
const burst = (q) => { let y = 0; for (const x of SAY.sounds) if (x.kind === "consonant" && q > x.b - 0.03) y = Math.max(y, clamp((q - x.b + 0.03) / 0.012) * Math.exp(-Math.max(0, q - x.b + 0.018) / 0.03)); return y; };
// ---- the tongue tip under the reader's finger: open, then nearly shut, then shut
const tipPose = (k) => (k < 0.8 ? blend(AH, SOUNDS.s, k / 0.8) : blend(SOUNDS.s, SOUNDS.t, (k - 0.8) / 0.2));
const TIP = (k) => [tipPose(k).tx, tipPose(k).ty];
/** Push on the flame through a gap this wide: the lungs press the same all the time, so a gap a few millimeters wide gives the hardest jet. */
const jet = (gap) => { const a = Math.max(0, gap - 0.8) / 7; return (2 * a) / (1 + a * a); };
const BEAT = 2.1; // seconds a button's sound takes
/** What a pressed button does to the mouth, from the pose it was in: shut the gate, hold, let go. */
function pressed(since, from) {
  for (const [k, shape] of [["p", SOUNDS.p], ["t", SOUNDS.t], ["k", SOUNDS.k]]) if (since?.[k] < BEAT) { const q = since[k], shut = smooth(part(q, 0, 0.3)) * (1 - smooth(part(q, 0.7, 0.8))); return { q, name: k, pose: blend(q < 0.5 ? from : AH, shape, shut), press: smooth(part(q, 0.25, 0.65)), out: 2 * part(q, 0.6, 1.7) }; }
  return null;
}

export default {
  ask: "How can shutting your mouth make a sound?",
  live: true, still: 0.4,
  opening: { g: 0, press: 0, out: 0, hiss: 0, candle: 1, say: 0, lift: 0, ready: 0 },
  frame: [-60, -95, 270, 230], tall: [-60, -120, 260, 300],
  title: { set: { g: 1, press: 0, out: 0.66 }, at: "tl", frame: [-430, -300, 700, 575], tall: [-340, -300, 500, 640], tallRoom: [0, 0.2, 1, 1], room: [0.02, 0, 1.02, 1.02] },
  beats: [
    { say: "Breath climbs the throat and meets two shut lips. It has nowhere to go. For a moment there is silence.", at: "l", set: { g: 0, press: 1 }, frame: [-48, -88, 250, 262], tall: [-50, -120, 256, 320] },
    { say: "The lips spring apart, and the crowded air bursts out as p.", size: "l", at: "tl", set: { g: 1, press: 1, out: 0.62 }, frame: [-372, -92, 510, 270], tall: [-344, -190, 404, 490], tallRoom: [0, 0.18, 1, 1], room: [0.03, 0.29, 1, 1.07] },
    { say: "The tongue can shut the same road. Press its tip against the ridge behind the top teeth, let go, and the burst is t.", at: "l", set: { g: 2, press: 1, out: 2 }, frame: [-30, -58, 138, 108], tall: [-34, -80, 140, 170] },
    { say: "Raise the back of the tongue and the road is shut further in, against the soft part of the roof. That burst is k.", at: "l", set: { g: 3, press: 1, out: 4 }, frame: [-40, -100, 268, 250], tall: [-34, -120, 246, 300] },
    { say: "Leave a gate open by a crack and the breath squeezes through in a thin, fast jet. It breaks on the teeth and hisses. That is s.", at: "bl", set: { g: 4, press: 1, out: 6, hiss: 1, candle: 0 }, frame: [-113, -52, 170, 106], tall: [-74, -80, 124, 170], room: [0.02, 0.06, 0.98, 1] },
    { say: "Shut the lips, but open the door at the back of the nose, and the breath hums out that way. That is m.", at: "l", set: { g: 5, out: 6, hiss: 2, candle: 0 }, frame: [-112, -165, 340, 300], tall: [-100, -180, 312, 350] },
    { say: "Say topic. The tip of the tongue shuts the road, then the lips, then the back of the tongue. A shut gate is silent. What you mostly hear is the crowded air let go.", at: "tl", set: { g: 6, out: 6, hiss: 2, candle: 0, say: 1 }, frame: [-890, -150, 1110, 400], tall: [-412, -320, 490, 560], tallRoom: [0, 0.2, 1, 1], room: [0.02, 0.2, 1, 1] },
  ],
  play: { say: "Lift the tip of the tongue slowly and find the place where the breath hisses. Then press a letter to let one go at the candle.", at: "bl", set: { g: 6, press: 1, out: 6, hiss: 2, ready: 1, say: 2, candle: 1 }, frame: [-400, -140, 620, 420], tall: [-340, -300, 500, 600], tallRoom: [0, 0.06, 1, 0.78], room: [0.02, 0.09, 1, 0.8] },
  handles: [{ key: "lift", min: 0, max: 1, label: "How high the tip of the tongue is", value: (s) => (s.lift > 0.95 ? "The tip is pressed to the ridge. Nothing gets out, and the flame stands still" : s.lift > 0.6 ? "The tip almost touches the ridge. The breath hisses out as s and pushes the flame over" : "The tip is low. The breath runs out freely over the tongue"), from: 8, at: (s) => TIP(s.lift) }],
  buttons: ["p", "t", "k"].map((name) => ({ name, label: name, from: 8, lasts: BEAT, set: { lift: 0 }, says: { p: "The lips shut, the air crowds up behind them, then the puff of p knocks the flame flat", t: "The tip of the tongue shuts the road, then the puff of t knocks the flame flat", k: "The back of the tongue shuts the road, then the puff of k knocks the flame flat" }[name] })),
  thumb: 0, strip: [1, 2, 4, 7],
  draw(g, s, env) {
    const { look, t, since } = env, go = s.ready > 0.98 ? pressed(since, tipPose(s.lift)) : null, wax = env.tall ? NEARER : CANDLE, now = Math.min(s.say, 1) * END, word = smooth(part(s.say, 0, 0.06)) * (1 - smooth(part(s.say, 0.96, 1)));
    let pose = go ? go.pose : blend(walk(GATES, s.g), tipPose(s.lift), smooth(s.ready)); if (s.say > 0) pose = blend(pose, SAY.pose(Math.min(now, SAY.total - 0.05)), word);
    const T = tract(pose), M = lipsOf(T), [gate, gap] = narrowest(T), press = go ? go.press : s.press, shut = 1 - smooth(clamp((gap - 1.2) / 12)), thin = lerp(smooth(clamp((gap - 0.9) / 6)), 1, Math.max(pose.velum, pose.voice));
    // ---- how much gets out, d units in front of the lips. A jet of air spreads about a fifth of a unit to each side for every unit it travels.
    const burstAt = mod(s.out, 2) || (s.out > 0 ? 2 : 0), o = go ? go.out : s.out > 2 ? 2 * part(burstAt / 2, 0.36, 0.7) : burstAt > 0.66 ? Math.min(2, 0.66 + (burstAt - 0.66) * 1.9) : burstAt, P1 = puff(o), wide = (d, k = 1) => Math.min(76, 5 + 0.2 * d) * k;
    // a pressed letter cuts the steady stream off: its end drifts away, and when the letter is over a new front runs out from the lips
    const open = s.ready * (go ? 1 : smooth(clamp((gap - 0.9) / 4))), torn = smooth(clamp((17 - gap) / 9)) * (go ? 1 - part(go.q, 0, 0.2) : 1), flows = (d) => (!go ? 1 : go.q < 0.9 ? smooth(clamp((d - 1800 * (go.q - 0.12) + 90) / 90)) : smooth(clamp((1500 * (go.q - 1.45) - d) / 90)));
    const hiss = s.hiss < 1 ? part(s.hiss, 0.52, 1) : s.hiss, hissing = (d) => (hiss <= 0 || hiss >= 2 ? 0 : smooth(clamp((hiss * 700 - d) / 60)) * smooth(clamp((d - 700 * (hiss - 1) + 120) / 120)));
    const cx = wax[0] - 760 * (1 - smooth(s.candle)), D = -cx - 12, lean = clamp(P1.at(D) + 0.4 * hissing(D) + 0.62 * open * jet(gap) * flows(D));
    // between the teeth and the lips the breath is as wide as the gap lets it be, and only outside does it spread
    const mouth = inside(T, Math.max(0.03, thin)), R0 = mouth(-14.5)[1];
    const root = (d, w) => (d < 4.5 ? mouth(-10 - d)[1] : w(d) + (R0 - w(4.5)) * (1 - smooth(clamp((d - 4.5) / 46))));
    const road = range(FAR, (i) => { const d = far(i); return [-10 - d, d < 4.5 ? mouth(-10 - d)[0] : lerp(M.p[1], 5, smooth(clamp((d - 4.5) / 60)))]; });
    // ---- the breath outside
    const D0 = (i) => Math.max(0, far(i)), gusts = [];
    if (P1.at(P1.front * 0.7) > 0.01) gusts.push({ w: (i) => root(far(i), wide) * P1.at(D0(i)), rag: (i) => clamp(D0(i) / 80), t, seed: 3 });
    if (hiss > 0 && hiss < 2) gusts.push({ w: (i) => root(far(i), (d) => Math.min(44, 3.6 + 0.17 * d)) * hissing(D0(i)), rag: (i) => clamp(D0(i) / 34), t: t * 1.5, seed: 11, fizz: 1 });
    if (open > 0.01) gusts.push({ w: (i) => { const d = far(i), full = lerp(27 * (1 - 0.16 * (0.5 + 0.5 * Math.cos(d / 2.3 - t * 7))), Math.min(40, 4 + 0.17 * d), torn); return open * flows(d) * (d < 4.5 ? mouth(-10 - d)[1] : lerp(R0, full, smooth(clamp((d - 4.5) / 90)))); }, rag: (i) => torn * clamp(D0(i) / 70), t: t * 1.5, seed: 11 });
    // an open mouth with nothing much to say still breathes: the ribbon runs out past the lips and ends in a point
    const calm = smooth(clamp((gap - 1) / 5)), sigh = (i) => { const d = far(i); return calm * (d < 4.5 ? mouth(-10 - d)[1] : R0 * (1 - smooth(clamp((d - 4.5) / 64)))); };
    if (calm > 0.02 && !(s.say > 0 && s.say <= 1)) { const joined = gusts.find((o) => range(34, (i) => o.w(i)).every((w) => w > 0.25)); if (joined) { const w = joined.w; joined.w = (i) => Math.max(w(i), sigh(i)); } else gusts.unshift({ w: sigh, rag: () => 0, t, seed: 4 }); }
    const fine = env.px < 0.2 ? 4 : env.px < 0.4 ? 2 : 1, seen = fine > 1 ? road.slice(0, Math.max(44, Math.ceil((60 - env.view[0]) / 2))) : road; // up close the edges are cut finer
    for (const o of gusts) gust(g, look, seen, { ...o, fine });
    const seat = env.tall ? 128 : 205, riding = (d, text, a) => a > 0.01 && g.type(text, [-10 - d, 4], env.tall ? 48 : 56, { fill: look.ink, alpha: a, italic: true });
    if (P1.front > 120) { const d = Math.max(Math.min(P1.front - 78, seat), P1.front - 505 + seat); riding(d, go ? go.name : "ptk"[Math.min(2, Math.floor(s.out / 2 - 1e-6))], clamp((P1.front - 150) / 60) * P1.at(d)); }
    if (s.ready > 0.5) riding(seat + 8, "s", smooth(clamp((torn - 0.55) / 0.3)) * smooth(clamp((gap - 2.4) / 2)));
    if (s.say > 0 && s.say < 2) spoken(g, look, road, s, now, t, env.tall ? 580 : REACH, s.say <= 1 ? sigh : () => 0);
    if (s.candle > 0.004) candle(g, look, [cx, wax[1]], lean, t, env.view[0]);
    // ---- the head, with the air that piles up behind a shut gate
    head(g, look, pose, { buzz: t * 9, breath: Math.max(0.03, thin) }); neck(g, look, ribbon, 640, 342);
    if (pose.velum > 0.05) hum(g, look, pose.velum, pose.voice, t * 9);
    // when the nose is shut off, the back wall of the throat bulges forward and meets the soft part of the roof
    const seal = 1 - smooth(clamp(pose.velum * 3)); if (seal > 0.01) { const k = 7.4 * seal, bump = through([[182.2, -61], [183.6 - k * 0.3, -54], [184.6 - k * 0.75, -46], [185.2 - k * 0.9, -36], [185.6 - k * 0.85, -26], [185.8 - k * 0.4, -16], [186, -7]], 6); g.poly([...bump, [187, -7], [186, -40], [183.2, -61]], { fill: shade(look.skin, -0.05) }).line(bump, { stroke: look.edge, width: 1.3 }); }
    const full = smooth(clamp(Math.max(1 - thin, press * shut) * 4)) * smooth(clamp((0.7 - pose.voice) / 0.4)); if (full > 0.004) g.with({ alpha: clamp(full * 5) }, () => dam(g, look, T, gate, press * shut, full, thin, mouth, t));
    // the last stretch once more on top of the head, so the breath runs out between the lips in one piece
    if (gusts.length && gap > 1) g.with({ clip: [[-30, -40], [-7, -40], [-7, 50], [-30, 50]] }, () => { for (const o of gusts) gust(g, look, road.slice(0, 30), { ...o, fine, cast: null }); });
  },
  notes: {
    answer: "A consonant is made by getting in the way of the breath. To say p, the lips shut and air crowds up behind them in silence. When they spring apart it bursts out, and the burst is the sound. The tongue shuts the same road for t and k. A gate left open by a crack makes a hiss.",
    meet: [
      ["A strip of paper", "Hold a strip of thin paper in front of your lips and say pin, then spin. In most English accents pin makes the paper jump and spin hardly moves it. The p after an s has almost no puff."],
      ["A microphone", "The round screen in front of a singer breaks up the puff of a p or b. Without it, the air thumps the microphone and the recording booms."],
      ["A ventriloquist", "You can say t, k and s with your lips held still. You can't say a real p, b or m that way, so ventriloquists trade them for sounds made with the tongue."],
      ["A blocked nose", "With a cold the nose is shut, so the hum of m has no way out. My comes out closer to by."],
    ],
    number: ["0.1 s", "About how long the lips stay shut in the middle of a word such as topic."],
    wrong: ["The sound of p is made by closing the lips.", "Closing them makes silence. In pin, the sound comes when they open and the trapped air gets away."],
    about: { name: "Consonant", wiki: "https://en.wikipedia.org/wiki/Consonant" }, see: ["body/lungs", "water/check-valve", "music/sound-wave"],
  },
};
/** Where the road is narrowest, as a station of the mouth, and how wide it is there. The tip of the tongue is measured straight to the roof. */
function narrowest(T) {
  let best = [19, 99]; T.way.forEach((q, i) => { if (i >= 19 && i !== 33 && i !== 34 && q.room < best[1]) best = [i, q.room]; });
  let tip = 99; for (const a of T.tongue) if (a[0] > 8 && a[0] < 46 && a[1] < 34) for (const b of T.roof) if (b[0] < 60) tip = Math.min(tip, Math.hypot(a[0] - b[0], a[1] - b[1]));
  return tip < best[1] ? [33, tip] : best;
}
/** The breath between the tongue and the lips, on the same smoothed line that head() draws: how low it runs at x, and half its width. */
function inside(T, k) {
  let L = through(T.way.slice(-9).map((q) => [...q.p, Math.min(11, q.room * 0.34)]), 6); for (let n = 0; n < 3; n++) L = L.map((q, i) => (i < 3 || i > L.length - 4 ? q : q.map((_, j) => (L[i - 3][j] + L[i - 2][j] + L[i - 1][j] + q[j] + L[i + 1][j] + L[i + 2][j] + L[i + 3][j]) / 7)));
  return (x) => { let i = L.length - 1; while (i > 1 && L[i - 1][0] < x) i--; const a = L[i - 1], b = L[i], u = clamp((x - a[0]) / (b[0] - a[0] || 1)); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u) * k]; };
}
// The way out through the nose: off the breath in the throat, up behind the soft part of the roof, over it and out at the nostril.
const NOSTRIL = even(through([[163, 62], [173, 36], [176.5, 8], [175, -14], [172, -34], [172, -62], [150, -84], [100, -86], [50, -84], [8, -72], [-14, -60], [-24, -44], [-46, -28], [-84, -16]], 8), 1.1);
/** The hum of m on its way through the nose. It ripples like the voice below it, because it is the same breath. */
function hum(g, look, open, voice, buzz) {
  const n = NOSTRIL.length, w = (i) => 8.4 * open * smooth(clamp(i / 26)) * smooth(clamp((n - 1 - i) / 50)) * (1 - 0.3 * voice * (0.5 - 0.5 * Math.cos((i * 1.1 * TAU) / 10.5 - buzz)) ** 2) + 0.3;
  ribbon(g, look, NOSTRIL, { w });
  const root = NOSTRIL.slice(0, 48), side = (sx, end) => root.map((p, i) => { const k = sx * open * Math.max(0, w(i) / open + lerp(1.5, -0.9, smooth(clamp((i - end) / 5)))); return add(p, [0.95 * k, 0.32 * k]); }); // no line where the branch leaves the stem
  g.poly([...side(1, 18), ...side(-1, 33).reverse()], { fill: look.breath });
}
/** Air crowding up behind a shut gate: it fills the road from the throat to the place where nothing gets through. */
function dam(g, look, T, gate, k, full, thin, mouth, t) {
  const low = range(16, (i) => { const y = lerp(640, 190, i / 15), h = lerp(6.4, 11, smooth(clamp((y - 194) / 44))); return { p: [149.5, y], room: 2 * h, h, out: [149.5 + h, y], in: [149.5 - h, y] }; });
  // where the gate is open by a crack, the last stations close in on the jet that leaves it
  const across = (x) => unit([(mouth(x + 1.5)[0] - mouth(x - 1.5)[0]) / 3, -1]); // square to the jet
  const ajar = gate > 30 ? clamp(thin * 4) : 0, q = [...low, ...T.way.slice(0, gate + 1).map((w, i) => { const u = ajar * [1, 0.6, 0.2][gate - i]; if (!u) return w; const [y] = mouth(w.p[0]), p = add(w.p, [0, (y - w.p[1]) * u]), o = sub(w.out, w.p), n = across(w.p[0]), s = o[0] * n[0] + o[1] * n[1] < 0 ? -1 : 1, dir = unit(P(unit(o), [n[0] * s, n[1] * s], u)); return { ...w, p, out: add(p, dir, w.room / 2), in: add(p, dir, -w.room / 2), jet: u, s }; })];
  // and the crowded air runs on into the jet for a little way, so the two are one piece
  const tip = q.at(-1); if (ajar > 0 && tip.p[0] > 14) for (let x = tip.p[0] - 3; x > Math.max(2, tip.p[0] - 13); x -= 3) { const p = [x, mouth(x)[0]], n = across(x); q.push({ p, room: 2, h: mouth(x)[1], out: add(p, n, tip.s ?? 1), in: add(p, n, -(tip.s ?? 1)) }); }
  const narrow = (w) => Math.min(11, w.room * 0.34), half = (w, i) => w.h ?? [6.4, 6.8, 8.6, 10.2][i - 16] ?? lerp(lerp(narrow(w), w.room * 0.475, full * k * smooth(clamp((i - 19) / 6))), mouth(w.p[0])[1], w.jet ?? 0);
  const side = (key) => q.map((w, i) => (w.room < 0.1 ? w.p : P(w.p, w[key], (2 * half(w, i)) / w.room))), A = through(side("out"), 5), B = through(side("in"), 5), body = [...A, ...[...B].reverse()];
  g.poly(body, { fill: look.breath });
  g.with({ clip: body }, () => { for (let j = 0; j < 7; j++) { const f = (j + 1) / 8; g.line(through(q.map((w, i) => add(P(P(w.p, w.out, (2 * half(w, i)) / w.room), P(w.p, w.in, (2 * half(w, i)) / w.room), f), [0, 1.1 * clamp(half(w, i) / 7) * Math.sin(i * 0.9 + j * 2 - t * 2.2)])).slice(1, ajar > 0 ? q.length - [5, 2, 4, 1, 3, 5, 3][j] : undefined), 4), { stroke: shade(look.breath, j % 2 ? -0.32 : 0.45), width: 1.3, alpha: 0.6 * k }); } });
  g.line([A, B], { stroke: look.edge, width: 1.3 });
}
/** The word topic on its way out. The sound said first is farthest away, and a shut gate leaves only a thread. */
function spoken(g, look, road, s, now, t, reach, sigh) {
  const gone = 1500 * Math.max(0, s.say - 1), w = (x) => { const d = x - gone, q = now - d / reach; if (q < -0.02 || d < 0) return 0; const v = q < SAY.total ? SAY.loud(q) : 0; return Math.max(1.3, ((reach < 1000 ? 126 : 92) * Math.max(0, v - 0.05) * (1 - 0.13 * (0.5 + 0.5 * Math.cos(d / 2.3 - t * 6)))), (reach < 1000 ? 76 : 58) * burst(q)) * smooth(clamp((q + 0.02) / 0.02)) * lerp(0.3, 1, smooth(clamp(d / 70))); };
  gust(g, look, road, { w: (i) => Math.max(w(far(i)), sigh(i)), rag: (i) => clamp(1.4 * burst(now - (far(i) - gone) / reach)), t, seed: 5 });
  SAY.sounds.forEach((x, i) => { const q = x.kind === "vowel" ? (x.a + x.b) / 2 : x.b + 0.002, d = (now - q) * reach; if (d > 30) g.type(SPELL[i], [-10 - d - gone, reach < 1000 ? 172 : 158], reach < 1000 ? 56 : 80, { fill: x.kind === "vowel" ? look.soft : look.ink, italic: x.kind !== "vowel", alpha: clamp((d - 30) / 24) }); });
}
/** A candle in its dish. lean: 0 stands up, 1 is blown nearly flat, away from the lips. */
function candle(g, look, at, lean, t, left) {
  const [x, y] = at, base = [x, y + FOOT - CANDLE[1]], w = space(g, { yaw: 0, pitch: 14, at: base }), r = 21, h = (base[1] - y - 6) / Math.cos((14 * Math.PI) / 180);
  g.shadow([x + 26, base[1] + 16], 110, 17, 0.42);
  w.lathe({ profile: [[0, 0], [62, 0], [84, 10], [88, 20], [82, 21], [60, 9], [30, 7], [29, 34], [25, 34], [24, 6], [0, 6]], color: look.night, gloss: 0.35 });
  w.cylinder({ at: [0, 0, 7], r, h: h - 7, color: look.bone, gloss: 0.12, layer: 1 }); w.done();
  g.poly(through([[x - 21, y + 5], [x - 20, y + 34], [x - 15, y + 62], [x - 11, y + 60], [x - 11, y + 38], [x - 6, y + 30], [x - 4, y + 9]], 6, true), { fill: shade(look.bone, 0.22), stroke: look.edge, width: 0.9 });
  const flick = 0.035 * Math.sin(t * 5.1) + 0.025 * Math.sin(t * 8.3 + 1), L = 92 * (1 - 0.22 * lean) * (1 + 0.05 * Math.sin(t * 6.2) + 0.1 * lean * Math.sin(t * 17)), wick = [x, y - 6];
  const mid = []; let p = add(wick, [0, 1]); for (let i = 0; i <= 26; i++) { const u = i / 26; mid.push(p); const a = (lean * 1.5 + flick) * smooth(clamp(u * 2.4)) - lean * 0.35 * smooth(clamp((u - 0.55) * 2)) + 0.12 * lean * Math.sin(u * 9 - t * 14); p = add(p, [-Math.sin(a), -Math.cos(a)], L / 26); }
  const tear = (k) => (i) => k * 15.5 * Math.pow(Math.sin(Math.PI * Math.pow(i / 26, 0.62)), 0.9) * (1 - 0.18 * lean) + 0.2, shape = (k, n) => { const f = tear(k), pts = mid.slice(0, n), A = [], B = []; pts.forEach((c, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1]], q = Math.hypot(...d) || 1, u = [-d[1] / q, d[0] / q]; A.push(add(c, u, f(i * (26 / (n - 1))))); B.push(add(c, u, -f(i * (26 / (n - 1))))); }); return through([...A, ...B.reverse()], 3, true); };
  const lit = 0.55 * smooth(clamp((x - left) / 40)); if (lit > 0.01) g.glow(mid[9], 92, mix(look.lining, look.bone, 0.45), lit); // no stray glow at the edge of the page once the candle is out of sight
  g.line(through([add(wick, [0, 9]), wick, add(wick, [-2 - 5 * lean, -9])], 5), { stroke: look.edge, thick: 3, cap: "round" });
  g.poly(shape(1, 27), { fill: g.linear(wick, mid[26], [[0, mix(look.lining, look.night, 0.3)], [0.3, look.lining], [1, shade(look.lining, 0.25)]]), stroke: look.edge, width: 1.1 }).poly(shape(0.6, 19), { fill: shade(look.bone, 0.35) });
}
