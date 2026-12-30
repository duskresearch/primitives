import { TAU, add, clamp, lerp, mod, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { electron, fork, plus } from "./parts.mjs";
import { taps, voices, steps } from "../music/_sound.mjs";

// A shelf that turns into a staircase of sixteen steps along x. The quartz lies on the shelf, a wheel stands on every step, a watch stands at the foot.
const W = 42, DROP = 17, DEEP = 34, TOP = 15 * DROP + 14, LONG = 78, FOOT = [-150, 0, TOP + 9]; // LONG: the whole fork. FOOT: where its base is
const HZ = (i) => 32768 / 2 ** i, high = (i) => (15 - i) * DROP + 14, wheel = (i) => 14.5 + 0.4 * i, DIAL = [16 * W + 100, 0, 14 + 86];
const on = ([yaw, pitch], [x, y, z = 0]) => { const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)); return [x * c - y * s, -((x * s + y * c) * Math.sin(rad(pitch)) + z * Math.cos(rad(pitch)))]; };
const see = (k, p, w, h, u = 0.5, v = 0.5) => { const c = on(k, p); return [c[0] - u * w, c[1] - v * h, w, h]; };
const A = { yaw: -30, pitch: 44, yawT: -52, pitchT: 46 }, B = { yaw: -30, pitch: 62, yawT: -58, pitchT: 60 }, S = { yaw: -17, pitch: 19, yawT: -57, pitchT: 27 };
const d = (q) => [q.yaw, q.pitch], t = (q) => [q.yawT, q.pitchT], MID = [FOOT[0] + 30, 0, TOP];
/** How many seconds the hand has counted. With the last step taken out it counts the beats of the step before, two for every second. */
const counted = (s, time) => { const one = Math.floor(time), two = Math.floor(time * 2), slip = (x) => { const e = clamp(x / 0.09); return e < 1 ? 1.25 * Math.sin((e * Math.PI) / 2) ** 2 - 0.25 * e ** 4 : 1; }; return lerp(one - 1 + slip(time - one), one - 1 + mod(two - one, 60) + slip((time * 2 - two) / 2), smooth(s.cut)); };
const name = (i) => HZ(i).toLocaleString("en-US");

export default {
  ask: "How does a cheap watch keep such good time?",
  live: true, still: 0.36,
  opening: { ...A, can: 1, rice: 1, swing: 0, charge: 0, blur: 0, pick: 9, picked: 0, cut: 0 },
  frame: see(d(A), MID, 210, 131, 0.5, 0.5), tall: see(t(A), MID, 120, 180, 0.5, 0.5),
  title: { set: {}, frame: see(d(A), [FOOT[0] + 22, -20, TOP], 226, 141, 0.45, 0.71), tall: see(t(A), [FOOT[0] + 26, -16, TOP], 138, 230, 0.5, 0.62), at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "This steel can is about as long as a grain of rice. There is one in almost every watch that runs on a battery.", set: { yaw: -14, pitch: 68, yawT: -62, pitchT: 66 }, frame: see([-14, 68], [FOOT[0] + 22, -20, TOP], 186, 116, 0.46, 0.65), tall: see([-62, 66], [FOOT[0] + 24, -20, TOP], 122, 176, 0.5, 0.5), at: "tr", room: [0, 0, 1, 1] },
    { say: "Slide the can off, and there is a tiny fork inside, cut from quartz.", set: { can: 0, rice: 0 }, frame: see(d(A), [FOOT[0] + 34, 0, TOP + 9], 168, 105, 0.48, 0.5), tall: see(t(A), [FOOT[0] + 30, 0, TOP + 9], 96, 140, 0.5, 0.5), at: "br", room: [0, 0, 1, 1] },
    { say: "Charge makes quartz bend, and bent quartz pushes charge back. So with one small nudge for each swing, a chip keeps the fork swinging. (Slowed down here, and drawn far too wide.)", set: { ...B, can: 0, rice: 0, swing: 1, charge: 1 }, frame: see(d(B), [FOOT[0] + 54, 0, TOP + 11], 92, 57, 0.4, 0.44), tall: see(t(B), [FOOT[0] + 52, 0, TOP + 11], 48, 68, 0.5, 0.5), at: "br", room: [0, 0, 1, 1] },
    { say: "Its shape sets its pace. This fork is cut to swing 32,768 times a second, and a tired battery hardly changes that.", set: { ...B, can: 0, rice: 0, blur: 1 }, frame: see(d(B), [FOOT[0] + 30, -4, TOP + 9], 196, 122, 0.36, 0.42), tall: see(t(B), [FOOT[0] + 30, 0, TOP + 9], 100, 150, 0.5, 0.5), at: "tr", room: [0, 0, 1, 1] },
    { say: "A chip counts the beats and passes on every second one. The next step does the same, and the next. (A real chip does it with switches. Here they are wheels.)", set: { ...S, can: 0, rice: 0, blur: 1 }, frame: see(d(S), [70, 0, TOP - 40], 430, 269, 0.5, 0.36), tall: see(t(S), [70, 0, TOP - 30], 230, 340, 0.5, 0.46), at: "bl", room: [0, 0, 1, 1] },
    { say: "Near the bottom the eye can follow. Four turns a second, then two, then one, and the hand takes a step.", set: { ...S, can: 0, rice: 0, blur: 1 }, frame: see(d(S), [16 * W, 0, 70], 340, 212, 0.52, 0.58), tall: see(t(S), [16 * W + 20, 0, 80], 230, 330, 0.5, 0.5), at: "tl", room: [0, 0, 1, 1] },
    { say: "Halve 32,768 fifteen times,\nand exactly one is left.", size: "l", set: { ...S, can: 0, rice: 0, blur: 1 }, frame: see(d(S), [420, 0, 130], 930, 581, 0.5, 0.5), tall: see(t(S), [391, 0, 146], 508, 760, 0.5, 0.46), at: "tr", room: [0, 0, 1, 1] },
  ],
  play: { say: "Slide down the stairs to the first beat you can count. Then take out the last step and see what the watch does.", set: { picked: 1 }, frame: see(d(S), [420, 0, 130], 930, 581, 0.5, 0.5), tall: see(t(S), [391, 0, 146], 508, 760, 0.5, 0.33), at: "tr", room: [0, 0, 1, 1] },
  buttons: [{ name: "out", label: "Take out the last step", from: 8, set: { cut: 1 }, says: "The last wheel is gone. The hand now jumps twice for every real second, so the watch runs double" }, { name: "back", label: "Put it back", from: 8, set: { cut: 0 }, says: "The last wheel is back, and the hand steps once a second" }],
  handles: [{ key: "pick", min: 0, max: 15, step: 1, glide: true, label: "The step you are on, from the top of the stairs to the bottom", from: 8, keeps: true,
    value: (s) => { const i = Math.round(s.pick); return `Step ${i + 1} of 16, ${name(i)} ${i === 15 ? "beat" : "beats"} a second. ${HZ(i) > 16 ? "Too fast to see" : HZ(i) > 4 ? "A flicker" : "Slow enough to count"}`; },
    at: (s, env) => on(env.tall ? t(s) : d(s), [(s.pick + 0.5) * W, -DEEP / 2, high(s.pick)]),
    drag: (p, s, env) => { const k = env.tall ? t(s) : d(s), a = on(k, [0.5 * W, -DEEP / 2, high(0)]), b = on(k, [15.5 * W, -DEEP / 2, high(15)]), v = [b[0] - a[0], b[1] - a[1]]; return clamp((15 * ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1])) / (v[0] ** 2 + v[1] ** 2), 0, 15); } }],
  audioLabel: "Hear the beat",
  audio(ac, out) { const v = voices(ac, out, 1, "soft"), tap = taps(ac, out), at = steps(ac); return { update(s, env) { const i = s.picked > 0.5 ? Math.round(s.pick) : 15, f = i === 15 && s.cut > 0.5 ? 2 : HZ(i), time = env.still ? ac.currentTime : env.t ?? ac.currentTime; v.set(0, Math.max(f, 40), f > 40 && f < 17000 ? (f > 6000 ? 0.12 : 0.5) : 0); if (f <= 40) at("beat" + f, time * f, f, (when) => tap({ hz: 1500, when, loud: 0.7 })); }, stop() { v.stop(); } }; },
  draw(g, s, env) {
    const { look: K, tall, t: time, view } = env, yaw = tall ? s.yawT : s.yaw, pitch = tall ? s.pitchT : s.pitch, k = [yaw, pitch], stone = mix(K.graphite, K.silicon, 0.3), w = space(g, { yaw, pitch }), wide = view[2] - view[0];
    g.flood(K.ground);
    // shelf, stairs and floor, from the back to the front of what the eye meets
    const seen = (x0, x1) => { const a = on(k, [x0, 0, 0]), b = on(k, [x1, 0, TOP + 60]); return Math.max(a[0], b[0]) > view[0] - 80 && Math.min(a[0], b[0]) < view[2] + 80; };
    g.with({}, () => { const q = on(k, [330, -40, 0]); g.shadow([q[0], q[1] + 20], 620, 90, 0.4); });
    w.box({ at: [-560, -26, 0], size: [1120, DEEP + 52, TOP], color: stone, layer: 0 });
    for (let i = 0; i < 16; i++) if (seen(i * W - 20, i * W + 60)) w.box({ at: [(i + 0.5) * W, 0, 0], size: [W, DEEP, high(i)], color: mix(stone, K.ground, 0.02 * i), layer: 1 + i * 0.1 });
    w.box({ at: [16 * W + 115, 0, 0], size: [230, DEEP, 14], color: mix(stone, K.ground, 0.3), layer: 3 });
    if (wide > 230) for (let i = 0; i < 16; i++) if (seen(i * W, i * W + W)) w.decal([(i + 0.5) * W, -DEEP / 2 - 0.2, high(i)], [1, 0, 0], [0, 0, -1], () => g.type(name(i), [0, high(i) < 20 ? 9.6 : 11], 8.6, { font: `"Libre Franklin", sans-serif`, weight: 700, anchor: "middle", fill: K.shell }), { layer: 5 });
    // the wheels: all of them follow one count, the seconds since the page opened
    for (let i = 0; i < 16; i++) if (seen(i * W - 20, i * W + 60)) this.turning(g, w, K, i, time, s);
    this.watch(g, w, K, s, time);
    w.done();
    if (view[0] < on(k, [40, 0, TOP])[0]) this.crystal(g, s, env, yaw, pitch);
    if (s.picked > 0) { const i = Math.round(s.pick), c = on(k, [(s.pick + 0.5) * W, 0, high(s.pick) + 2 * wheel(s.pick) + 16]); g.label(`${name(i)} a second`, add(c, tall ? [s.pick > 11 ? -56 : 26, 0] : [-27 * clamp(s.pick - 12.6, 0, 3), -10 - 14 * clamp(s.pick - 12.6, 0, 3)]), { size: tall ? 19 : 28, serif: true, color: K.ink, alpha: s.picked, halo: K.ground, anchor: tall && s.pick > 11 ? "end" : "start" }); }
  },
  /** Step i: a wheel, half pale and half dark, that turns 32,768 / 2^i times a second at its true speed. What the eye can't follow is drawn as a blur. */
  turning(g, w, K, i, time, s) {
    const gone = i === 15 ? s.cut : 0, r = wheel(i), x = (i + 0.5) * W, z = high(i) + r + 1.5 + 1500 * gone * gone, f = HZ(i), smear = smooth(clamp((f - 1.5) / 22)), here = s.picked * clamp(1 - Math.abs(s.pick - i)), a = -Math.PI / 2 + TAU * mod(time * f, 1), dark = mix(K.graphite, K.silicon, 0.16), pale = mix(K.silicon, K.shell, 0.75);
    w.box({ at: [x, 0, high(i)], size: [8, 10, r * 0.7], color: shade(K.copper, -0.25), layer: 1.95 + i * 0.1 });
    w.cylinder({ at: [x, -4, z], axis: "y", r, h: 8, n: 48, color: mix(K.silicon, K.edge, 0.2), layer: 2 + i * 0.1 });
    w.decal([x, -4.1, z], [1, 0, 0], [0, 0, -1], () => {
      g.circle([0, 0], r * 0.94, { fill: dark }); if (smear < 1) g.with({ alpha: 1 - smear }, () => g.poly([...range(25, (j) => [r * 0.94 * Math.cos(a + (Math.PI * j) / 24), r * 0.94 * Math.sin(a + (Math.PI * j) / 24)])], { fill: pale }));
      if (smear > 0) { g.circle([0, 0], r * 0.94, { fill: mix(dark, pale, 0.5), alpha: smear }); for (let j = 1; j < 5; j++) g.circle([0, 0], (r * 0.94 * j) / 5, { stroke: pale, width: 0.9, alpha: 0.25 * smear }); }
      if (here > 0) g.circle([0, 0], r * 0.99, { stroke: K.coral, thick: 2.6, alpha: here });
      g.circle([0, 0], r * 0.94, { stroke: K.edge, width: 1.1 }).arc([0, 0], r * 0.97, Math.PI * 1.02, Math.PI * 1.6, { stroke: K.ink, width: 1.3, alpha: 0.7 }).circle([0, 0], r * 0.15, { fill: K.copper, stroke: K.edge, width: 1 });
    }, { layer: 2.05 + i * 0.1 });
  },
  watch(g, w, K, s, time) {
    const [x, , z] = DIAL, R = 74, u = [1, 0, 0], v = [0, 0, -1];
    w.shadow([x, 0, 14], 80, 20, 0.6); w.cylinder({ at: [x, -9, z], axis: "y", r: 86, h: 18, n: 96, color: K.silicon, layer: 4 }); w.cylinder({ at: [x + 86, 0, z], axis: "x", r: 7, h: 9, n: 32, lines: 2, color: K.silicon, layer: 4.1 });
    w.decal([x, -9.2, z], u, v, () => {
      g.circle([0, 0], 82, { fill: g.linear([-60, -60], [60, 60], [[0, shade(K.silicon, 0.4)], [0.5, shade(K.silicon, -0.1)], [1, shade(K.silicon, -0.45)]]) }).circle([0, 0], R + 2, { fill: K.edge }).circle([0, 0], R, { fill: g.linear([-50, -50], [50, 50], [[0, shade(K.shell, 0.22)], [1, shade(K.shell, -0.08)]]) });
      g.arc([1.5, 2.5], R - 1.5, Math.PI, Math.PI * 1.55, { stroke: K.edge, thick: 3.5, alpha: 0.18 });
      for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, big = i % 5 === 0, p = [Math.sin(a), -Math.cos(a)]; g.line([[p[0] * (R - 4), p[1] * (R - 4)], [p[0] * (R - (big ? 14 : 8.5)), p[1] * (R - (big ? 14 : 8.5))]], { stroke: K.edge, thick: big ? 2.4 : 0.9, cap: "butt" }); }
      const F = `"Libre Franklin", sans-serif`; for (const [n, a] of [["12", 0], ["3", 90], ["9", 270]]) g.type(n, [48 * Math.sin(rad(a)), -48 * Math.cos(rad(a))], 16, { font: F, weight: 700, anchor: "middle", base: "middle", fill: K.edge }); g.type("QUARTZ", [0, 32], 7.6, { font: F, weight: 700, anchor: "middle", fill: K.edge, track: 1.4 });
      const hand = (a, l, th, c, back = 10) => { const q = [Math.sin(a), -Math.cos(a)]; g.line([[-q[0] * back + 1.2, -q[1] * back + 2], [q[0] * l + 1.2, q[1] * l + 2]], { stroke: K.edge, thick: th, alpha: 0.25, cap: "butt" }).line([[-q[0] * back, -q[1] * back], [q[0] * l, q[1] * l]], { stroke: c, thick: th, cap: "butt" }); };
      hand(rad(304), 36, 5.6, K.edge); hand(rad(48), 56, 4, K.edge); hand((counted(s, time) / 60) * TAU, 63, 1.8, K.coral, 18); g.circle([0, 0], 4.4, { fill: K.coral, stroke: K.edge, width: 1 }).circle([0, 0], 1.3, { fill: K.edge });
      g.with({ clip: range(60, (i) => [R * Math.cos((i / 60) * TAU), R * Math.sin((i / 60) * TAU)]) }, () => g.poly([[-90, 10], [10, -90], [34, -90], [-90, 34]], { fill: K.ink, alpha: 0.13 }));
    }, { layer: 4.2 });
  },
  /** The can, the grain of rice and the fork. They lie along x, so they get a space of their own, turned a quarter around. */
  crystal(g, s, env, yaw, pitch) {
    const { look: K, t: time } = env, w = space(g, { yaw: yaw - 90, pitch }), at = [0, FOOT[0], TOP + 9], bend = s.swing * Math.sin(TAU * 0.62 * time);
    const ground = (v, x, y, rx, ry, k) => { v.decal([x, y, TOP + 0.1], [1, 0, 0], [0, 1, 0], () => g.with({ scale: [rx, ry] }, () => g.circle([0, 0], 1, { fill: g.radial([0, 0], 1, [[0, alpha(K.shadow, k)], [0.55, alpha(K.shadow, 0.75 * k)], [1, alpha(K.shadow, 0)]]) }))); v.done(); };
    ground(w, 5, FOOT[0] + LONG * 0.36, 24, LONG * 0.8, 0.75);
    const n = s.blur > 0 ? 5 : 1; for (let j = 0; j < n; j++) { const v = space(g, { yaw: yaw - 90, pitch }), b = bend + Math.cos((Math.PI * (j + 0.5)) / n) * s.blur * 0.75; g.with({ alpha: n > 1 && j ? 0.42 * clamp(s.blur * 3) : 1 }, () => { fork(v, K, { at, long: LONG, bend: b }); v.done(); }); }
    if (s.charge > 0) { // the charge that the chip puts on the metal, a quarter of a swing ahead
      const v = space(g, { yaw: yaw - 90, pitch }), q = Math.cos(TAU * 0.62 * time), W0 = LONG * 0.24, S0 = LONG * 0.055, root = LONG * 0.36; for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const u = 0.1 + i * 0.125, x = (e * (W0 + S0)) / 4 + (e * bend * LONG * 0.045 * (u * u * (3 - u))) / 2, p = v.p([x, FOOT[0] + root + (LONG - root) * u, at[2] + LONG * 0.05 + 0.6]), m = e * q; electron(g, K, p, 1.35, { k: s.charge * smooth(clamp(m * 2)), glow: 0.4 }); plus(g, K, p, 1.35, { k: s.charge * smooth(clamp(-m * 2)) }); }
    }
    const off = 1 - s.can; if (off < 0.995) { const v = space(g, { yaw: yaw - 90, pitch }), L = LONG * 1.12, y0 = FOOT[0] + 260 * off * off, r = LONG * 0.18; v.cylinder({ at: [0, y0, at[2] + LONG * 0.025], axis: "y", r, h: L, n: 56, color: K.silicon, gloss: 0.5 }); v.cylinder({ at: [0, y0 + L, at[2] + LONG * 0.025], axis: "y", r: r * 0.9, h: 1.6, n: 56, color: shade(K.silicon, 0.1) }); v.done(); }
    if (s.rice > 0) { // a long grain, a little fatter toward the end where the germ was
      const v = space(g, { yaw: yaw - 83, pitch }), k = rad(7), y = FOOT[0] - 4 - 330 * (1 - s.rice) ** 2, x = 43, q = [x * Math.cos(k) + y * Math.sin(k), y * Math.cos(k) - x * Math.sin(k)], prof = range(33, (i) => { const u = 0.5 - 0.5 * Math.cos((Math.PI * i) / 32); return [Math.max(0.05, 10.5 * clamp(1 - Math.abs(2 * u - 1) ** 3.4) ** 0.5 * (0.92 + 0.16 * Math.sin(Math.PI * (u - 0.15)))), u * 88]; });
      ground(v, q[0] + 5, q[1] + 44, 17, 54, 0.75); v.lathe({ at: [q[0], q[1], TOP + 10.5], axis: "y", profile: prof, n: 40, color: mix(K.shell, K.ink, 0.35), gloss: 0.4 }); v.done(); }
  },
  notes: {
    answer: "Inside is a tiny fork cut from quartz, which rings 32,768 times a second. Charge makes quartz bend, and bent quartz pushes charge back, so a chip can keep the quartz crystal swinging. The chip halves that beat fifteen times, and one tick a second is left. The fork's shape sets its pace, so it hardly drifts.",
    meet: [["Your wrist", "An ordinary quartz watch gains or loses about 15 seconds in a month."], ["Christmas, 1969", "Seiko put the first quartz wristwatch on sale in Tokyo on 25 December 1969."], ["Gas lighters", "Press the button and a small hammer hits a piece of ceramic. It gives a push of charge, as bent quartz does, strong enough to make a spark."]],
    number: ["32,768", "Swings in a second. It is fifteen 2s multiplied together, and a little too fast for the ear to hear."],
    about: { name: "Quartz clock", wiki: "https://en.wikipedia.org/wiki/Quartz_clock" }, see: ["watches/balance-wheel", "devices/digital-sound"],
  },
};
