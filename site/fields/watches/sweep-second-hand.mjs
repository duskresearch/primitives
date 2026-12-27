import { TAU, clamp, lerp, mesh, mod, phase, polar, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { TRAIN, arbor, balance, bar, bridge, circle, dial, escPlaces, escapeWheel, escapement, hairspring, hands, onPlane, palletFork, pinion, reach, slab, watchCase, wheel } from "./parts.mjs";

// The hand keeps real time. Its place comes from the solved escapement: 6% of every beat moving, the rest standing still.
// Behind it lies a long exposure: the longer the hand stood somewhere, the darker it prints.
const R = 266, IN = R * 0.645, FACE = 65, TIP = R * 0.92, MOVING = 0.061, START = 39;
const wrap = (v) => mod(v + 30, 60) - 30;
const timeOf = (s, t) => s.sec + s.run * wrap(t + START + s.turn - s.sec);
const place = (T, rate) => (escapement(T * rate).wheel / rad(12) - 1) / rate; // seconds shown by the hand
const fly = (s) => clamp(s.run * (1 - s.run) * 400); // while the page turns, the hand is carried to its next place without stepping
const rateOf = (s) => clamp(Math.round(s.rate), 1, 10);
const TH = rad(200), GO = rad(290), E = polar(reach(TRAIN.fourth, TRAIN.escape), TH), { P, B } = escPlaces(E, GO), T3 = polar(reach(TRAIN.third, TRAIN.fourth), rad(58));
const tilt = (s) => rad(s.pitch);

/** Everything the hand left on film in the last s.fan seconds. */
function exposure(w, look, s, T, rate, c, z) {
  if (s.fan < 0.01) return;
  const ink = mix(look.blue, look.edge, 0.12), flying = fly(s), now = lerp(place(T, rate), T, flying), K = Math.floor(now * rate + 1e-4), pitch = TAU / 60 / rate;
  w.paint([c[0], c[1], z], () => onPlane(w, [c[0], c[1], z], (g) => {
    const tone = (a) => g.radial([0, 0], TIP, [[0, alpha(ink, 0)], [0.3, alpha(ink, a * 0.06)], [0.55, alpha(ink, a * 0.45)], [0.84, alpha(ink, a)], [1, alpha(ink, a)]]);
    const th = (sec) => (sec / 60) * TAU - TAU / 4, bar = R * 0.0045, own = 2 * bar, wide = lerp(own, pitch * TIP, s.glide), smear = MOVING * s.even * (1 - s.glide), groups = new Map();
    // the time spent moving is spread evenly between the stops
    if (smear > 0.004) g.wedge([0, 0], TIP, th(T - s.fan), th(T), { fill: tone(clamp((smear * own) / (pitch * TIP))) });
    // A watch that ticks faster stands still for less time at each stop, so each stop prints paler. A hand that glides spreads every stop out to the next one.
    for (let j = 0; j <= s.fan * rate + 1; j++) {
      const sec = (K - j) / rate, age = T - sec; let a = clamp((s.fan + 1 / rate - age) * rate) * clamp(s.fan * 4) * lerp(clamp(1 - age / s.fan) ** 1.3, 1, s.even) * Math.min(1, 5.6 / rate) * ((own * 1.12) / Math.max(wide, own * 1.12));
      if (j === 0) a *= lerp(1, clamp(now * rate - K), flying); if (a < 0.01) continue;
      const v = th(sec), d = [Math.cos(v), Math.sin(v)], put = (r, h) => [d[0] * r - d[1] * h, d[1] * r + d[0] * h], back = 1 - s.glide, front = (r, h) => lerp(h, Math.tan(pitch) * r, s.glide), key = Math.round(a * 200);
      groups.has(key) || groups.set(key, []); groups.get(key).push([put(R * 0.05, -R * 0.008 * back), put(TIP, -bar * back), put(TIP, front(TIP, bar)), put(R * 0.05, front(R * 0.05, R * 0.008))]);
    }
    const full = tone(0.86); for (const [k, list] of groups) g.poly(list, { fill: full, alpha: k / 200 });
  }, true), { layer: z });
}

/** The rim of the dial and the case again, cut fine enough to stay round when the reader is right on top of them. */
const keep = {}, ring = (a, b) => (keep[a + "," + b] ??= [circle(a, 900), circle(b, 900)]);
function rim(w, look) {
  const ink = mix(look.edge, look.nickel, 0.18), round = (g, r, o) => g.line([...circle(r, 900), [r, 0]], o);
  slab(w, look, ring(294, 287), { at: [0, 0, 48], h: 1.2, color: look.gold, shine: 0, layer: 49.3 });
  slab(w, look, ring(288, 268), { at: [0, 0, 64], h: 2, color: look.gold, layer: 66.05 });
  w.paint([0, 0, 66], () => onPlane(w, [0, 0, 66], (g) => round(g, 281, { stroke: shade(look.gold, -0.42), width: 0.8, alpha: 0.6 })), { layer: 66.06 });
  w.paint([0, 0, FACE], () => onPlane(w, [0, 0, FACE], (g) => { // the same soft shine as the rest of the dial
    const c = g.ctx.createConicGradient?.(rad(38), 0, 0), hi = shade(look.enamel, 0.048), lo = shade(look.enamel, -0.0208);
    if (c) [[0, look.enamel], [0.1, hi], [0.14, hi], [0.27, look.enamel], [0.37, lo], [0.5, look.enamel], [0.6, hi], [0.64, hi], [0.77, look.enamel], [0.87, lo], [1, look.enamel]].forEach(([t, k]) => c.addColorStop(t, k));
    g.poly(ring(R, R * 0.875), { fill: c ?? look.enamel, rule: "evenodd" }); round(g, R, { stroke: look.edge, width: 1.1 });
  }), { layer: FACE + 0.2 });
  w.paint([0, 0, FACE], () => onPlane(w, [0, 0, FACE], (g) => {
    const tick = (n, a, b) => range(n, (i) => [polar(a, (i / n) * TAU), polar(b, (i / n) * TAU)]);
    round(g, R * 0.955, { stroke: ink, width: 0.9 }); round(g, R * 0.915, { stroke: ink, width: 0.9 }); g.line(tick(60, R * 0.915, R * 0.955), { stroke: ink, width: 0.9, cap: "butt" }).line(tick(12, R * 0.885, R * 0.955), { stroke: ink, thick: R * 0.014, cap: "butt" });
  }, true), { layer: FACE + 0.3 });
}

function movement(w, look, T) {
  const n = T * 5, e = escapement(n), a4 = -e.wheel / 10;
  bridge(w, look, { shape: circle(R + 1, 120), at: [0, 0, -62], h: 10, stripes: 22 });
  hairspring(w, look, { at: [...B, -44], angle: e.balance, stud: rad(20) });
  balance(w, look, { at: [...B, -28], angle: e.balance, dir: GO + Math.PI, rollerZ: 30, cast: 16 });
  bar(w, look, [...T3, -50], [...T3, 14], 4, { layer: -3 });
  wheel(w, look, { at: [...T3, -4], teeth: 75, m: 2, color: mix(look.brass, look.nickel, 0.62), angle: mesh(a4, 10, 75, rad(58)), cast: 30 });
  bar(w, look, [0, 0, -50], [0, 0, -8], 4, { layer: -9 });
  pinion(w, look, { at: [0, 0, -8], leaves: 10, m: 2, angle: a4 });
  wheel(w, look, { at: [0, 0, 14], teeth: 80, m: 1.7, angle: a4, cast: 14 });
  pinion(w, look, { at: [...E, 10], leaves: 8, m: 1.7, angle: mesh(a4, 80, 8, TH) });
  escapeWheel(w, look, { at: [...E, 30], angle: e.wheel + GO - TAU / 4, cast: 10 });
  bar(w, look, [...E, 35], [...E, 44], 2.6, { layer: 35.3 });
  palletFork(w, look, { at: [...P, 30], dir: GO, lever: e.lever, cast: 10 });
  bar(w, look, [0, 0, 21], [0, 0, FACE + 12], 5, { layer: 40 });
}

function watch(w, look, s, o) {
  const { T, rate, c = [0, 0], strap = 0, open = 0, quartz } = o, [x, y] = c;
  watchCase(w, look, { at: [x, y, -54], strap });
  if (open > 0.002) movement(w, look, T);
  dial(w, look, { at: [x, y, FACE - 5], r: R, inner: IN, numerals: !quartz, cast: open > 0.002 ? 20 : 0 });
  // the middle of the dial folds away like a fan
  if (open < 0.998) slab(w, look, [open < 0.002 ? circle(IN, 120) : [[0, 0], ...range(121, (i) => polar(IN, TAU / 4 - TAU * open - (TAU * (1 - open) * i) / 120)).reverse()]], { at: [x, y, FACE - 5], h: 5, color: look.enamel, shine: 0.16, cast: open > 0.002 ? 20 : 0 });
  if (quartz) w.paint([x, y, FACE], () => onPlane(w, [x, y, FACE], (g) => g.type("QUARTZ", [0, R * 0.42], R * 0.068, { weight: 500, track: 0.16, fill: mix(look.edge, look.nickel, 0.18), anchor: "middle" }), true), { layer: FACE + 0.2 });
  if (!quartz && w.g.px < 0.2) rim(w, look);
  exposure(w, look, s, T, rate, c, FACE + 0.6);
  const at = [x, y, FACE], sec = lerp(place(T, rate), T, fly(s)) + 30 * (1 - s.hand); // when only its traces matter, the hand waits half a minute ahead, out of the picture
  hands(w, look, { at, r: R, hour: 0.845, minute: 0.142 });
  hands(w, look, { at, r: R, second: sec / 60 });
}

export default {
  ask: "Why does the second hand of a wind-up watch seem to glide?",
  live: true, still: 0.4,
  opening: { yaw: 0, pitch: 90, sec: 0, run: 1, turn: 0, rate: 5, fan: 0, even: 0, glide: 0, hand: 1, open: 0, two: 0, size: 0, strap: 0 },
  frame: [-330, -230, 760, 475], tall: [-310, -330, 620, 700], room: [0, 0, 1, 1],
  title: { set: { yaw: 16, pitch: 58, fan: 13, strap: 1 }, frame: [-820, -324, 910, 569], tall: [-318, -372, 636, 640], room: [0, 0, 1, 1], at: "bl" },
  beats: [
    { say: "This hand goes around once a minute, and it seems to glide.", at: "r", set: { strap: 1, pitch: 76 }, frame: [-206, -262, 780, 488], room: [0, 0, 1, 1], tall: [-300, -340, 600, 640] },
    { size: "l", say: "Leave a camera’s shutter open for one second, and the gliding hand becomes five.", at: "br", flood: "enamel", set: { run: 0, sec: 57.992, fan: 0.99, even: 1, hand: 0 }, frame: [-125, -276, 232, 145], room: [0, 0, 1, 1], tall: [-128, -293, 110, 170] },
    { say: "If it really glided, the picture would show one even blur. But this hand spends more than nine tenths of its time standing still.", at: "br", flood: "enamel", set: { run: 0, sec: 57.992, fan: 0.99, even: 1, hand: 0, glide: 1 }, frame: [-106, -268, 152, 95], room: [0, 0, 1, 1], tall: [-112, -264, 74, 112] },
    { say: "Under the dial, the hand sits on the axle of this brass wheel. The wheel can only move when the watch ticks, five times a second. In between, wheel and hand stand still.", at: "l", set: { open: 1, pitch: 58, yaw: 0 }, frame: [-548, -208, 704, 440], room: [0, 0, 1, 1], tall: [-190, -235, 380, 400] },
    { say: "Most battery watches move the hand once a second, a full mark at a time. Your eye catches every jump.", at: "bl", set: { two: 1, fan: 5, pitch: 90 }, frame: [-320, -330, 1300, 812], room: [0, 0, 1, 1], tall: [-310, -970, 620, 1290] },
    { say: "The wind-up hand cuts the same second into five. One jump at its tip is about a quarter of a millimeter, as wide as three hairs.", at: "br", flood: "enamel", set: { run: 0, sec: 3.1, fan: 1.1, even: 0.6, hand: 0, size: 1 }, frame: [29, -269, 92, 57], room: [0, 0, 1, 1], tall: [48, -264, 50, 66] },
    { say: "In one minute it stops 300 times. The jumps are so small and come so quickly that at a glance they join into one smooth sweep. Look closely and you may still see them.", at: "l", set: { fan: 60, even: 0.75, pitch: 90, strap: 1 }, frame: [-596, -312, 890, 556], room: [0, 0, 1, 1], tall: [-300, -330, 600, 640] },
  ],
  play: { say: "Choose how many steps the hand takes in a second, and find where the jumps turn into a glide. You can pull the hand around too.", at: "r", set: { fan: 60, even: 0.35, pitch: 90, run: 1, sec: 0, hand: 1, size: 0, strap: 1 }, frame: [-232, -262, 838, 524], room: [0, 0, 1, 1], tall: [-300, -330, 600, 640] },
  handles: [{
    key: "turn", min: 0, max: 60, label: "The second hand, in seconds", from: 8, keeps: true,
    value: (s, env) => { const r = rateOf(s); return `The hand is at ${Math.floor(mod(place(timeOf(s, env?.t ?? 0), r), 60))} seconds and takes ${r} step${r === 1 ? "" : "s"} a second`; },
    at: (s, env) => { const q = polar(R * 0.7, (place(timeOf(s, env.t), rateOf(s)) / 60) * TAU - TAU / 4); return [q[0], q[1] * Math.sin(tilt(s)) - (FACE + 16) * Math.cos(tilt(s))]; },
    drag: ([x, y], s, env) => mod(((Math.atan2(y, x) + TAU / 4) / TAU) * 60 - env.t - START, 60),
  }],
  choices: true, buttons: [1, 5, 8, 10].map((r) => ({ name: `r${r}`, label: r === 1 ? "1 step" : r === 10 ? "10 steps" : String(r), from: 8, lasts: 1, set: { rate: r } })),
  thumb: 0, strip: [2, 3, 5, 7],
  draw(g, s, env) {
    const { look, t, tall } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), T = timeOf(s, t);
    watch(w, look, s, { T, rate: rateOf(s), strap: 620 * s.strap, open: s.open });
    if (s.two > 0.004) {
      const far = (1 - s.two) * 1100, plain = { ...look, gold: mix(look.nickel, look.steel, 0.55), enamel: mix(look.enamel, look.steel, 0.3) };
      watch(w, plain, s, { T, rate: 1, c: tall ? [far, 640] : [660 + far, 0], quartz: true });
    }
    if (s.size > 0.02) {
      const at = (q) => polar(TIP + 1.5, (q / 60) * TAU - TAU / 4), a = at(place(T, 5)), b = at(place(T, 5) - 0.2), ink = mix(look.edge, look.nickel, 0.18);
      w.paint([0, 0, 90], () => g.with({ alpha: s.size }, () => { for (const p of [a, b]) g.line([p, polar(TIP + 7.5, Math.atan2(p[1], p[0]))], { stroke: ink, width: 1.3 }); const u = polar(TIP + 6, Math.atan2(a[1], a[0])), v = polar(TIP + 6, Math.atan2(b[1], b[0])), m = polar(TIP + 11.9, Math.atan2(a[1] + b[1], a[0] + b[0])); g.line([u, v], { stroke: ink, width: 1.3 }).label(`${(Math.hypot(a[0] - b[0], a[1] - b[1]) / 20).toFixed(2)} mm`, m, { size: 17, bold: true, anchor: "middle", color: ink }); }), { layer: 99 });
    }
    w.done();
  },
  notes: {
    answer: "It does not glide. Nearly every wind-up watch lets its wheels move only when it ticks, five to ten times a second, so the second hand takes that many tiny steps and stands still in between. Each step is a fraction of a millimeter. At a glance, steps that small and that quick blend into one smooth sweep.",
    meet: [["Battery watches", "Most take one step a second. Moving the hand costs power, so fewer steps make a tiny battery last for years."], ["Movies", "A film shows 24 still pictures a second, and you see people walking. A quick look at a second hand works the same way."], ["Station clocks in Switzerland", "The red second hand really does glide. It gets around in about 58.5 seconds, then waits at the top for the signal that starts the next minute."], ["Seiko Spring Drive", "This wind-up watch has no tick at all. A magnet slows its last wheel to a steady speed, so its second hand glides without a stop."]],
    number: ["300", "How often the second hand stops in one minute when a watch ticks five times a second."],
    wrong: ["The second hand of a good watch never stops.", "In a watch that ticks, it stops at every tick, and it spends more than nine tenths of its time standing still."],
    about: { name: "Mechanical watch", wiki: "https://en.wikipedia.org/wiki/Mechanical_watch" }, see: ["watches/escapement", "watches/beat-rate", "watches/gear-train"],
  },
};
