// Beat rate. A wheel paints a stroke on moving paper at every tick, so the paper shows how finely it cuts a second, what a flick of the wrist costs it, and how long it runs.
// The wheel's size follows from its rate, and every late stroke is worked out from the swing itself (see _beat-rate.mjs).
import { TAU, clamp, lerp, mod, polar, rad, smooth } from "../../engine/math.mjs";
import { onPlane } from "./parts.mjs";
import { PAPER, bend, cut, fold, pile, post, rig, sizeOf, swing } from "./_beat-rate.mjs";

const HIT = 1 - 0.0307, LAND = HIT / 5, QUARTER = -Math.PI / 2, F = [0.4, 4.1, 0.8]; // the turn comes a moment before the brush reaches the paper
/** Seconds of watch time that a flick costs the picture: the clock stops while the watch turns, runs five times slower, and picks up again. In all four seconds, which is a whole number of swings at every rate. */
const lag = (v) => { const [a, b, c] = F, e = clamp(v - a - b, 0, c); return clamp(v, 0, a) + 0.8 * clamp(v - a, 0, b) + 0.8 * (e - (e * e) / (2 * c)); };
/** The time on the paper, the flick if there was one, and pace: how fast the clock runs just now. */
function clock(s, env) {
  const t = env.t, run = lerp(fold(t), mod(t + 5, 10) / 5 - 1, s.slow), u = env.since.flick ?? Infinity;
  if (s.play > 0.5 && u < 1e6) {
    const n = s.rate * (t - u) + 0.2, v = u - (0.2 + mod(HIT - n, 2)) / s.rate; if (v <= 0) return { tau: run };
    const up = QUARTER * smooth(v / 0.36); return { tau: fold(t - lag(v)), pace: v < F[0] ? 0 : 0.2 + 0.8 * clamp((v - F[0] - F[1]) / F[2]), hit: { ago: (v - lag(v)) * s.rate, turn: up }, turn: up * (1 - smooth((v - 7) / 2.4)) };
  }
  const tau = lerp(s.tau, run, s.live), turn = QUARTER * s.twist;
  return s.twist > 0.001 ? { tau, hit: { ago: Math.max(0, tau * 5 - HIT), turn }, turn } : { tau };
}
/** The way the paper runs: in waves, or down onto a pile whose top is `down` below the brush, or anything in between. */
function route({ wave: k, first, piles: p }, down = 200) {
  const W = [[first, 0], [160, 42 * k], [240, -84 * k], [240, 84 * k], [240, -84 * k], [240, 84 * k], [240, -84 * k]], D = [[40, 0], [64, -90], [Math.max(1, down - 71.3), 0], [48, 90], [118, 0], [0, 0], [0, 0]];
  return bend(W.map((w, i) => [lerp(w[0], D[i][0], p), lerp(w[1], D[i][1], p)]));
}
const FOUR = [[6, -96, 112], [8, -192, 216], [10, -288, 312]], TALL4 = [[6, 92, 62], [8, 184, 120], [10, 276, 176]];

export default {
  ask: "Why do some watches tick five times a second and others ten?",
  live: true, still: 0.7, thumb: 3, strip: [1, 3, 5, 8],
  opening: { yaw: 6, pitch: 38, tau: LAND, live: 1, slow: 1, rate: 5, twist: 0, grid: 0, ghost: 0, wave: 1, first: 120, reach: 168, two: 1, bx: 176, by: 190, shift: 0, ty: 84, tx: 128, tz: 96, ts: 0, piles: 0, run: 0, four: 0, play: 0, way: 0 },
  frame: [-190, -150, 380, 300], tall: [-170, -200, 340, 400],
  title: { frame: [-262, -176, 750, 468], room: [0, 0, 1, 1], tall: [-124, -296, 330, 714], tallRoom: [0, 0, 1, 1], set: {} },
  beats: [
    { say: "This wheel swings back and forth inside a watch, and the watch ticks at every swing. Here a brush marks each tick on a strip of paper that moves at a steady speed. Everything is shown five times slower.", at: "bl", frame: [-146, -122, 480, 300], room: [0, 0, 1, 1], tall: [-128, -282, 290, 628], tallRoom: [0, 0, 1, 1], set: { yaw: -20, ty: 66, pitch: 42, two: 0, first: 200 } },
    { say: "From one long line to the next is one second. This wheel cuts it into five equal pieces, and the second hand takes one step for each.", at: "l", frame: [-196, -286, 360, 225], room: [0, 0, 1, 1], tall: [-48, -318, 160, 346], tallRoom: [0, 0, 1, 1], set: { yaw: 80, ty: 78, pitch: 28, wave: 0, two: 0 } },
    { say: "This smaller wheel has the same spring. It is easier to turn, so it swings twice as fast and cuts the second into ten. Ten small steps look smoother than five.", at: "tr", frame: [-130, -158, 700, 437], room: [0, 0, 1, 1], tall: [-118, -300, 322, 697], tallRoom: [0, 0, 1, 1], set: { yaw: 0, pitch: 76, wave: 0, two: 1, bx: 34, by: 198, shift: 0.05, ty: -90, tx: 124, tz: 150, ts: -0.324 } },
    { say: "Now flick your wrist. The watch turns, paper and all, but the wheel hangs on a thin spring and stays behind. The brush has a quarter turn farther to go.", at: "r", frame: [-186, -166, 640, 400], room: [0, 0, 1, 1], tall: [-180, -330, 340, 736], tallRoom: [0, 0, 1, 1], set: { yaw: 0, ty: -180, pitch: 74, wave: 0, two: 0, live: 0, tau: LAND, twist: 1, way: 1 } },
    { say: "The next stroke lands late, and so does every stroke after it. The gold marks show where they belong. The watch has lost a fiftieth of a second.", at: "r", frame: [-112, 112, 320, 200], room: [0, 0, 1, 1], tall: [-65, -308, 130, 281], tallRoom: [0, 0, 1, 1], set: { yaw: 0, ty: -180, pitch: 80, wave: 0, live: 0, tau: LAND + 0.3, twist: 1, ghost: 1, grid: 1, two: 0 } },
    { say: "Flick the small wheel the same way. Its brush has as far to go but moves twice as fast, so it loses only half as much.", at: "l", frame: [-168, 106, 330, 206], room: [0, 0, 1, 1], tall: [-44, -330, 182, 394], tallRoom: [0, 0, 1, 1], set: { yaw: 0, ty: -180, tx: 94, tz: -34, ts: -0.1, pitch: 80, wave: 0, live: 0, tau: LAND + 0.3, twist: 1, ghost: 1, grid: 1, two: 1, bx: 100, by: 34, shift: -0.1 } },
    { size: "l", say: "Swing twice as fast on the same mainspring, and the watch stops in half the time.", at: "l", frame: [-497, -134, 1080, 675], room: [0, 0, 1, 1], tall: [-128, -150, 476, 1030], tallRoom: [0, 0, 1, 1], set: { yaw: -62, ty: -438, tx: 204, tz: 0, pitch: 26, wave: 0, piles: 1, run: 1, two: 1, bx: 350, by: 0 } },
    { say: "Each swing takes the same small push from the mainspring. A fast watch takes knocks better, a slow one runs longer and wears less, and the maker has to choose. Here are four at full speed, marked with their swings a second.", at: "tl", frame: [-652, -178, 910, 569], room: [0, 0, 1, 1], tall: [-98, -312, 434, 939], tallRoom: [0, 0, 1, 1], set: { yaw: -14, ty: -450, pitch: 42, slow: 0, two: 0, four: 1 } },
  ],
  play: { say: "Slide the rim to change the speed, then flick your wrist. Find the wheel whose late strokes land closest to the gold.", at: "l", frame: [-443, -204, 778, 486], room: [0, 0, 1, 1], tall: [-152, -455, 420, 909], tallRoom: [0, 0, 1, 1], set: { yaw: 0, ty: -270, pitch: 70, slow: 0, four: 0, play: 1, ghost: 1, grid: 1, wave: 0 } },
  draw(g, s, env) {
    const K = env.look, tall = env.tall, { tau, hit, turn = 0, pace = 1 } = clock(s, env), low = (tall ? -500 : -410) - 1900 * (1 - smooth(s.piles)), away = 1100, stop = smooth((s.run - 0.44) / 0.1) * s.piles;
    const one = (rate, x, y, o = {}) => {
      const top = low + 260 * Math.min(s.run, rate < 7 ? 1 : 0.5), up = -2300 * (1 - smooth(clamp((s.piles - 0.45) / 0.55))), path = route(tall ? { ...s, wave: s.wave * 0.5 } : s, PAPER.z - top); // seen from in front, a steeper wave would turn the paper edge-on
      rig(g, K, { pitch: s.pitch, yaw: tall ? s.ty : s.yaw, reach: s.reach, grid: s.grid, ghost: s.ghost, turn, folds: s.piles > 0.01, blur: (1 - s.slow) * s.live * smooth((pace - 0.2) / 0.8), rate, x, y, n: rate * tau, hit, path, ...o,
        under: (w, { r, Y }) => { if (s.piles > 0.01) { if (s.piles > 0.45) post(w, K, { Y, reach: s.reach, low: (tall ? -500 : -410), up }); pile(w, K, { R: r + PAPER.reach + 98, Y, low, top, long: 132 }); } if (s.way > 0.01 && rate === s.rate) way(w, K, s, r, Y); },
        more: s.four > 0.01 ? (w, { Y }) => cut(w, K, String(rate), { Y, alpha: s.four }) : undefined });
    };
    if (s.four > 0.002) for (const [rate, x, y] of tall ? TALL4 : FOUR) { const o = away * (1 - smooth(s.four)); one(rate, x + (tall ? o : 0), y + (tall ? 0 : o)); }
    if (s.two > 0.002) { const T = tau + (tall ? s.ts : s.shift), n = 10 * lerp(T, 0.25, stop); one(10, (tall ? s.tx : s.bx) + away * (1 - smooth(s.two)), tall ? s.tz : s.by, { n, amp: 1 - stop, hit: hit && { ...hit, ago: Math.max(0, 10 * T - HIT) } }); }
    one(s.rate, 0, 0);
  },
  handles: [{ key: "rate", min: 4, max: 12, step: 1, glide: true, label: "Swings a second", from: 9, value: (s) => `${Math.round(s.rate)} swings a second, a flick costs ${Math.round((1000 * swing(HIT + 6, { ago: 6, turn: QUARTER }).late) / s.rate)} thousandths of a second`, at: (s) => { const p = polar(sizeOf(s.rate) + 9, rad(125)); return [p[0], -p[1] * Math.sin(rad(s.pitch))]; } }],
  buttons: [{ name: "flick", label: "Flick your wrist", from: 9, lasts: 10 }],
  audioLabel: "Hear the ticks",
  audio(ac, out) {
    // one tick is three knocks: the wheel's pin meets the lever, a tooth pushes the lever across, the lever lands. They fall within the 52 degrees where the wheel and the lever touch
    const long = Math.floor(ac.sampleRate * 0.06), buf = ac.createBuffer(1, long, ac.sampleRate), d = buf.getChannelData(0), gap = 52 / (270 * Math.PI * 5) / 2, last = {};
    for (let i = 0, q = 1; i < long; i++) { q = (q * 16807) % 2147483647; for (const [j, a] of [0.3, 0.45, 1].entries()) { const k = i / ac.sampleRate - j * gap; if (k > 0) d[i] += 0.6 * a * ((q / 1073741823.5 - 1) * Math.exp(-k * 1300) + 0.4 * Math.sin(TAU * 4700 * k) * Math.exp(-k * 330)); } }
    /** Books the next tick of a wheel that has made n swings and makes v of them each second. A smaller wheel ticks higher. */
    const tick = (id, n, v, loud = 1) => {
      const at = ac.currentTime + (1 - mod(n, 1)) / v; if (!(v > 0.1) || at > ac.currentTime + 0.12 || at < (last[id] ?? -1) + 0.4 / v) return;
      const b = ac.createBufferSource(), e = ac.createGain(); last[id] = at; b.buffer = buf; b.playbackRate.value = 0.8 + 0.2 * id; e.gain.value = loud; b.connect(e).connect(out); b.start(at);
    };
    return { update(s, env) {
      const { tau, hit, pace = 1 } = clock(s, env), go = pace * (1 - 0.8 * s.slow) * (s.live > 0.99), n = s.rate * tau;
      tick(s.rate / 5, n - swing(n, hit).late, s.rate * go, s.four > 0.5 ? 0.5 : 1);
      if (s.two > 0.9 && s.run < 0.4) tick(2, 10 * (tau + (env.tall ? s.ts : s.shift)), 10 * go, 0.7);
      if (s.four > 0.9) for (const [rate] of FOUR) tick(rate / 5, rate * tau, rate * go, 0.4);
    } };
  },
  notes: {
    answer: "The number of swings a second is the beat rate, and each maker chooses it. A faster wheel cuts the second into smaller steps, so the second hand moves more smoothly and a knock costs less time. But every swing uses a little of the push stored in the mainspring and wears the parts. A fast watch runs down sooner, or needs a bigger spring.",
    meet: [
      ["An advert for a watch", "28,800 is the number of swings in an hour, which makes eight a second. 18,000 makes five, and 36,000 makes ten."],
      ["The watch repairer's bench", "A timing machine listens to a watch and makes a mark for every tick. The old ones printed the marks on a paper strip. A level row means the watch is right, and a sloping one means it runs fast or slow."],
      ["An American bomber in the 1940s", "Navigators timed their speed over the ground with a stopwatch that ticked forty times a second. They called it the jitterbug."],
      ["Your own wrist", "Clapping, running and hammering all jolt a watch. Some jolts make the next tick late and some make it early, so part of the damage cancels out."],
    ],
    number: ["691,200", "Swings in one day, in a watch that makes eight a second. In ten years that comes to about two and a half billion."],
    wrong: ["A watch that ticks faster always keeps better time.", "Speed helps with knocks. It does nothing about thick old oil, a tired mainspring or a watch that was set badly. A slow watch in good order keeps better time than a neglected fast one."],
    about: { name: "Vibrations per hour", wiki: "https://en.wikipedia.org/wiki/Vibrations_per_hour" },
    see: ["watches/sweep-second-hand", "watches/balance-wheel", "watches/isochronism", "motion/moment-of-inertia"],
  },
};

/** The way the brush still has to go: to the place where the paper was, drawn as an outline, and from there a quarter turn more in gold. */
function way(w, K, s, r, Y) {
  const R = r + PAPER.reach, old = Y - QUARTER * s.twist, a = s.way * smooth(s.twist);
  w.paint([0, 0, PAPER.z], () => onPlane(w, [0, 0, PAPER.z], (g) => {
    g.with({ rot: old }, () => g.line([[R + 52, -42], [R - 14, -42], [R - 14, 42], [R + 52, 42]], { stroke: K.soft, width: 1.4, dash: [5, 6], alpha: 0.8 * a }));
    g.arc([0, 0], R, old + 0.45, old, { stroke: K.soft, width: 1.6, alpha: a }); if (s.twist > 0.1) g.spin([0, 0], R, old, Y + 0.02, { stroke: K.brass, width: 3, head: 15, alpha: a });
  }), { layer: PAPER.z + 0.2 });
}
