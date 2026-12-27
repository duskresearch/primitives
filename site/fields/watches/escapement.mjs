import { TAU, clamp, lerp, mesh, mod, part, phase, polar, rad, range, smooth, through as curve, turn } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { ESC, TRAIN, balance, bar, escPlaces, escapement, hairspring, pinion, reach, wheel } from "./parts.mjs";
import { fork, light, steps } from "./_escapement.mjs";

// One number runs the page: n, counted in ticks. A tick falls on every whole n, and escapement(n) solves the wheel, the fork and the balance from it.
const AMP = 270, D = 180 / Math.PI, LOW = -60; // the balance swings this many degrees each way, and hangs this far under the fork
const lay = (tall) => { const dir = rad(tall ? 97 : -10), f = rad(tall ? -60 : 148); return { dir, f, ...escPlaces([0, 0], dir), F: polar(reach(TRAIN.fourth, TRAIN.escape), f) }; };
const pitchOf = (s, tall) => (tall ? Math.min(90, s.pitch + 36) : s.pitch);
const run = (q) => (q < 5.8 ? 5 * q : q < 6.2 ? 29 + 5 * (q - 5.8) - 6.25 * (q - 5.8) ** 2 : 30); // five ticks a second, coming to rest after 30
const beats = (s, env) => { const q = env?.since?.run ?? Infinity; return s.n + (Number.isFinite(q) ? run(q) : 0); };
const swingOf = (n) => -AMP * Math.sin(Math.PI * n);
const GRIP = 91.5;

export default {
  ask: "What happens inside a watch when it ticks?",
  live: true, still: 0.4,
  opening: { n: -0.3, pitch: 80, yaw: 0, dim: 0, mark: 0 },
  frame: [-150, -86, 300, 188], tall: [-120, -130, 220, 290], room: [0, 0, 1, 1],
  title: { set: { n: -2.32, pitch: 50 }, frame: [-214, -108, 464, 290], tall: [-130, -244, 246, 384], room: [0, 0, 1, 1], at: "bl" },
  beats: [
    { say: "The mainspring never stops pushing this wheel. A small ruby stone stands in front of one tooth and holds it still.", at: "bl", set: { dim: 0.75 }, frame: [-132, -84, 262, 164], room: [0, 0, 1, 1], tallRoom: [0, 0.03, 1, 0.87], tall: [-62, -66, 124, 130] },
    { say: "The balance swings in. Its ruby pin drops into the slot of the fork and knocks the fork over.", at: "br", set: { n: -0.036, pitch: 64 }, frame: [44, -10, 124, 78], room: [0, 0, 1, 1], tallRoom: [0, 0.03, 1, 0.87], tall: [-54, -156, 76, 104] },
    { say: "At the other end of the fork, the stone slides out from in front of the tooth. The wheel is free.", at: "bl", set: { n: -0.0188, dim: 1.05 }, frame: [2, 6, 64, 40], room: [0, 0, 1, 1], tallRoom: [0, 0.03, 1, 0.87], tall: [-6, -66, 44, 54] },
    { say: "The tooth springs forward and shoves the slanted end of the stone aside. The shove runs down the fork, kicks the balance on its way, and tips a second stone into the path of the wheel.", at: "bl", set: { n: -0.002, dim: 0.2 }, frame: [-70, -92, 300, 188], room: [0, 0, 1, 1], tallRoom: [0, 0.03, 1, 0.87], tall: [-130, -244, 246, 384] },
    { size: "l", say: "The tick you hear is a steel tooth slamming into a ruby.", at: "tr", set: { n: 0.045, dim: 1.07 }, frame: [11, -43.5, 66, 41], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], tall: [-48, -86, 46, 99] },
    { say: "The wheel is still pushed, but the second stone holds it. The balance swings on alone until a thin blue spring pulls it back.", at: "bl", set: { n: 0.5, pitch: 58 }, frame: [-132, -88, 384, 240], room: [0, 0, 1, 1], tallRoom: [0, 0.03, 1, 0.87], tall: [-128, -240, 226, 300] },
    { say: "Back through the middle, the fork tips the other way, and the wheel steps again. Two ticks have moved the white dot by one tooth.", at: "r", set: { n: 1.06, dim: 1.07, mark: 1, pitch: 90 }, frame: [-64, -92, 230, 144], room: [0, 0, 1, 1], tallRoom: [0, 0.03, 1, 0.87], tall: [-62, -80, 124, 146] },
    { say: "The mainspring gives the push, but the balance says when. Every swing takes almost exactly a fifth of a second, and lets the mainspring down by one equal step.", at: "tr", set: { n: 3.7, pitch: 34, yaw: 24 }, frame: [-148, -142, 408, 255], room: [0, 0, 1, 1], tallRoom: [0, 0.15, 1, 1], tall: [-130, -206, 246, 344] },
  ],
  play: { say: "Swing the balance by hand and count the ticks that bring the white dot back to its ring. Then let it run and count again at true speed.", at: "bl", set: { n: 0.14, pitch: 74, yaw: 0, dim: 0, mark: 1 }, frame: [-196, -120, 470, 294], room: [0, 0, 1, 1], tallRoom: [0, 0.05, 1, 0.79], tall: [-130, -244, 246, 384] },
  handles: [{
    key: "n", min: 0, max: 30, label: "Swing of the balance, in ticks", from: 9,
    value: (s, env) => { const k = Math.floor(beats(s, env) + 1e-6); return k >= 30 ? "30 ticks, and the white dot is back in its ring" : `${k} of 30 ticks, the white dot has moved ${k / 2} of 15 teeth`; },
    at: (s, env) => { const { dir, B } = lay(env.tall), p = rad(pitchOf(s, env.tall)), q = polar(GRIP, dir + rad(swingOf(beats(s, env))), B); return [q[0], -q[1] * Math.sin(p) - (LOW + 9) * Math.cos(p)]; },
    // The wheel never goes back. Once a tick is over, pulling the balance the other way starts the next one.
    drag: ([x, y], s, env) => {
      const { dir, B } = lay(env.tall), p = rad(pitchOf(s, env.tall)), v = [x - B[0], -(y + (LOW + 9) * Math.cos(p)) / Math.sin(p) - B[1]];
      const to = clamp(mod((Math.atan2(v[1], v[0]) - dir) * D + 180, 360) - 180, -150, 150), k = Math.round(s.n), u = s.n - k, side = Math.abs(k % 2) ? -1 : 1;
      if (Math.abs(to - swingOf(s.n)) > 200) return s.n;
      const next = Math.asin((-to * side) / AMP) / Math.PI, n = u >= 0.04 && next < 0.04 ? k + 1 - next : k + next;
      return n > 30 ? n - 30 : n < 0 ? n + 30 : n;
    },
  }],
  buttons: [{ name: "run", label: "Let it run", from: 9, lasts: 6.2, says: "The balance swings on its own, and at every swing the wheel takes half a step and ticks" }],
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look, t, tall } = env, n = beats(s, env), e = escapement(n, AMP), { dir, f, P, B, F } = lay(tall), w = space(g, { yaw: tall ? 0 : s.yaw, pitch: pitchOf(s, tall) });
    const k = Math.round(n), even = Math.abs(k % 2) < 0.5, L = e.lever * D * (even ? 1 : -1), fell = phase(L, 4.4, 5.9), a = e.wheel - rad(12 * k), W = e.wheel + dir - TAU / 4;
    // what lies under the fork sinks into the dark when it would crowd a close view
    const sink = (d) => ({ ...look, ...Object.fromEntries(["gold", "steel", "brass", "blue", "ruby", "edge", "shadow"].map((c) => [c, mix(look[c], look.ground, d)])) }), low = s.dim > 0.004 ? sink(s.dim * 0.92) : look, seen = clamp((1.05 - s.dim) / 0.25); // and in the closest views it is gone
    hairspring(w, low, { at: [...B, LOW - 16], angle: e.balance, stud: dir + rad(tall ? 40 : 60), r: [13, 60], thick: 1.3, alpha: seen });
    balance(w, low, { at: [...B, LOW], angle: e.balance, dir: dir + Math.PI, rollerZ: 0, alpha: seen });
    // the last brass wheel of the train, and the escape wheel it drives ten times faster
    const a4 = -e.wheel / 10, toE = f + Math.PI;
    bar(w, look, [...F, -40], [...F, -4], 4.4, { layer: -16 });
    wheel(w, look, { at: [...F, -24], teeth: TRAIN.fourth.teeth, m: TRAIN.fourth.m, angle: a4 });
    pinion(w, look, { at: [0, 0, -28], leaves: 8, m: TRAIN.escape.lm, angle: mesh(a4, 80, 8, toE) });
    bar(w, look, [0, 0, -12], [0, 0, 0], 4.6, { layer: -11 });
    steps(w, look, { at: [0, 0, 0], angle: W, cast: 14 });
    bar(w, look, [0, 0, 5], [0, 0, 15], 2.6, { layer: 5.3 });
    // a dab of white paint on one tooth
    const dot = (turnBy) => polar(38.4, rad(55.6) + turnBy + dir - TAU / 4);
    w.paint([0, 0, 5.2], () => {
      const c = w.p([...dot(e.wheel), 5.2]), y = Math.sin(rad(pitchOf(s, tall)));
      if (s.mark > 0.004) { const to = e.wheel * s.mark; g.line(range(25, (i) => w.p([...dot((to * i) / 24), 5.2])), { stroke: look.enamel, thick: 0.75, cap: "butt" }).ellipse(w.p([...dot(0), 5.2]), 1.45 * s.mark, 1.45 * y * s.mark, { fill: look.ground, stroke: look.enamel, width: 1.6 }); }
      g.ellipse(c, 1.5, 1.5 * y, { fill: look.enamel, stroke: look.edge, width: 0.8 });
    }, { layer: 5.6 });
    fork(w, look, { at: [...P, 0], dir, lever: e.lever, cast: 10 });
    // the push: around the brass wheel, out along the escape wheel, to the tooth that is being held or is pushing
    // It stops behind the tooth, so that the tooth itself stays in view.
    const here = dir + rad(even ? -30 : 30) + a, there = dir + rad(even ? 30 : -30), start = f;
    let end = lerp(here, there, fell) - rad(7.4); while (end < start + 0.6) end += TAU; while (end > start + 0.6 + TAU) end -= TAU;
    light(w, look, range(121, (i) => [...polar(60, toE + rad(150) * (1 - i / 120), F), -16.5]), { thick: 3.4, run: t * 22, gap: 44, layer: -16.4 });
    light(w, look, range(221, (i) => { const u = i / 220; return [...polar(lerp(9, 38, smooth(u) * 0.35 + u * 0.65), lerp(start, end, u)), 5.4]; }), { thick: 1.9, run: t * 30, gap: 34, layer: 5.5 });
    // while a tooth slides across the slanted end of a stone, the push runs on through the fork and into the balance
    const through = phase(L, -3.5, -1.6) * (1 - phase(L, 3, 5.2));
    if (through > 0.004) {
      const flip = even ? 1 : -1, Q = dir - TAU / 4 + e.lever, local = [[23.2, -12.4], [25.6, -6.4], [21, -2.2], [13, 0.6], [6, 2.2], [1.6, 8], [0, 20], [0, 34], [0, 48], [0, 59]].map(([x, y]) => [...turn([x * flip, y], Q).map((v, i) => v + P[i]), 7.4]);
      const pin = dir + Math.PI + e.balance, round = range(61, (i) => [...polar(lerp(ESC.pin, 91, smooth(i / 60)), pin - flip * rad(78) * (i / 60) ** 0.8, B), lerp(6, LOW + 10, i / 60)]);
      light(w, look, curve(local, 9), { thick: 2.3, run: t * 34, gap: 30, alpha: through, layer: 7.6 });
      light(w, low, round, { thick: 2.6, run: t * 34, gap: 34, alpha: through * clamp(1 - s.dim), layer: -4, tail: 0.45 });
    }
    // the hit that you hear
    const hit = part(n - k, 0.026, 0.034) * (1 - phase(n - k, 0.036, 0.2));
    if (hit > 0.01) w.paint([0, 0, 8], () => g.glow(w.p([...polar(46, there), 8]), 15, look.wind, 0.75 * hit), { layer: 9 });
    w.done();
  },
  notes: {
    answer: "The mainspring pushes a toothed wheel, and a small fork blocks it. Each time the balance swings through the middle, it tips the fork. One tooth slips past and kicks the balance on its way, then another tooth hits the fork's other stone and stops. That hit is the tick.",
    meet: [["At your ear", "One tick is really three small knocks: the pin meeting the fork, the tooth meeting the slanted stone, and the wheel stopping. They come so close together that you hear one."], ["Pendulum clocks", "The same idea, much larger. The pendulum rocks a steel anchor, and each swing lets the wheel under it move by half a tooth."], ["Typewriters", "A spring pulls the paper along all the time. Every letter lets it move by one space, through a part that is also called an escapement."], ["Old watches", "Thomas Mudge, a London watchmaker, invented a fork like this in the 1750s and put it in a clock. The first watch to have one was probably Queen Charlotte's, made by 1770. Nearly every wind-up watch still uses one."]],
    number: ["432,000", "The ticks in one day for a watch that beats five times a second."],
    wrong: ["The balance drives the wheels.", "The wheels drive the balance. The mainspring supplies all the push, and the balance only decides when the next bit of it gets through."],
    about: { name: "Lever escapement", wiki: "https://en.wikipedia.org/wiki/Lever_escapement" }, see: ["watches/balance-wheel", "watches/gear-train"],
  },
};
