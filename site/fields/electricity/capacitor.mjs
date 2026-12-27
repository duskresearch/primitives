// Two plates that never touch. A battery crowds electrons onto the lower one and draws as many off the upper one, and each pair holds
// itself in place across the gap. The number that fits is 1560 / gap: halve the gap and twice as many stay.
import { clamp, hash, lerp, mod, phase, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { CELL, LAMP, beads, cell, electron, hole, lamp, post, route, wire } from "./parts.mjs";

const RAD = 140, T = 15, C = [0, 168], REACH = 74, SWING = 40 * (Math.PI / 180); // the plates, then the two-way switch
const fits = (gap) => 1560 / gap;
const arm = (sw, d = REACH) => [C[0] + d * Math.sin(sw * SWING), C[1] + d * Math.cos(sw * SWING)];

// ---- The clock of the loop. Filling is slow, because the way through the battery resists a lot. Emptying through the lamp takes a fifth of that.
const SLOW = 0.95, FAST = 0.17, filled = (x, T0) => (x <= 0 ? 0 : (1 - Math.exp(-Math.min(x, T0) / SLOW)) / (1 - Math.exp(-T0 / SLOW))), gone = (x) => (x <= 0 ? 0 : 1 - Math.exp(-x / FAST)), flash = (x) => (x <= 0 ? 0 : (1 - Math.exp(-x / 0.045)) * Math.exp(-x / 0.36) * 1.32);
const ROUND = 6;
function cycle(t, N) {
  const c = Math.floor(t / ROUND), x = t - c * ROUND, f = filled(x - 0.2, 3.3), h = gone(x - 3.95);
  return { n: N * (f - h), sw: -1 + 2 * phase(x, 3.7, 3.95) - 2 * phase(x, 5.6, 5.95), lit: flash(x - 3.95), into: N * (c + f), out: N * (c + h) };
}
function press(D, N) { // the button: swing over, flash, swing back, fill again
  const h = gone(D - 0.25), f = filled(D - 2, 2.7);
  return { n: N * (1 - h + (D > 2 ? f - (1 - h) : 0)), sw: -1 + 2 * phase(D, 0, 0.25) - 2 * phase(D, 1.55, 1.95), lit: flash(D - 0.25), into: N * f, out: N * h };
}
function now(s, env) {
  const N = fits(s.gap), D = env.since?.flash ?? Infinity; if (D < 4.7) return press(D, N);
  const a = s.auto, L = a > 0 ? cycle(env.t, N) : { n: 0, sw: 0, lit: 0, into: 0, out: 0 }, n = N * s.fill;
  return { n: lerp(n, L.n, a), sw: lerp(s.sw, L.sw, a), lit: L.lit * a, into: lerp(n, L.into, a), out: L.out * a };
}

// ---- Where things stand. On a phone the battery and the lamp move under the plates.
const LAY = {
  wide: { cell: [-430, 250], lamp: [430, 277], node: -290, feed: (m) => [m, [-290, m[1]], [-290, arm(-1)[1]], arm(-1)], back: (p) => [[0, -290], [-560, -290], [-560, p[1]], p], over: (m) => [arm(1), m], home: (p) => [p, [600, p[1]], [600, -290], [0, -290]] },
  tall: { cell: [-172, 690], lamp: [182, 690], node: -290, feed: (m) => [m, [m[0], arm(-1)[1]], arm(-1)], back: (p) => [[0, -290], [-296, -290], [-296, p[1]], p], over: (m) => [arm(1), [arm(1)[0], 312], [8, 312], [8, m[1]], m], home: (p) => [p, [320, p[1]], [320, -290], [0, -290]] },
};
// Where the electrons stand. From above, the newest is in the middle, where the wire comes in, and the others make room. Seen from the side (row = 1) each
// takes a place of its own along the plate, so that no pair hides another. slot counts the empty places from the middle of the rim outward.
const spots = (n, row) => range(Math.ceil(n), (i) => {
  const back = n - i - 0.0001, q = RAD * 0.88 * Math.sqrt(Math.max(0, back) / Math.max(n + 0.5, 7)), a = i * 2.39996 + 1.60, e = phase(back, 0, 1);
  const x = RAD * 0.85 * (2 * mod(0.5 + i * 0.618034, 1) - 1) * e, y = (2 * hash(i, 5) - 1) * 0.8 * Math.sqrt(RAD * RAD - x * x) * e;
  return { q: [lerp(q * Math.cos(a), x, row), lerp(q * Math.sin(a), y, row)], a: clamp(back * 1.4), slot: (i % 2 ? 1 : -1) * Math.ceil(i / 2) };
});

function stack(w, K, gap, n, pull) {
  const g = w.g, se = w.eye[2], list = spots(n, pull).sort((p, q) => q.q[1] - p.q[1]), up = gap + T;
  // an empty place sits in the rim of the upper plate, and from the side it hangs clear of the rim. It belongs to no electron: charge can move about on each plate
  const empty = ({ q: [x, y], slot }) => { const b = ((270 + slot * 4.7) * Math.PI) / 180, r = w.p([RAD * Math.cos(b), RAD * Math.sin(b), up + T / 2]), h = w.p([-x, -Math.sqrt(RAD * RAD - x * x), up]); return [lerp(r[0], h[0], pull), lerp(r[1], h[1] + 12 - (y / RAD) * 4.5, pull)]; };
  const sheen = (z, layer) => w.paint([0, 0, z], () => { const c = w.p([0, 0, z]); if (se < 0.02) return; g.ellipse(c, RAD - g.px, RAD * se - g.px, { fill: g.linear([c[0] - RAD, c[1] - RAD * se], [c[0] + RAD, c[1] + RAD * se], [[0, alpha(K.ink, 0.24)], [0.4, alpha(K.ink, 0.02)], [0.5, alpha(K.ink, 0.17)], [0.58, alpha(K.edge, 0)], [1, alpha(K.edge, 0.36)]]) }); for (const q of [0.3, 0.52, 0.74, 0.93]) g.ellipse(c, RAD * q, RAD * se * q, { stroke: K.edge, width: 0.7, alpha: 0.2 }); }, { layer });
  w.cylinder({ at: [0, 0, 0], r: RAD, h: T, color: K.iron, rim: 0.04, n: 110, layer: 0 }); sheen(T, 1);
  w.paint([0, 0, T], () => { const c = w.p([0, 0, T]); g.with({ clip: range(60, (i) => [c[0] + RAD * Math.cos(i / 60 * 6.2832), c[1] + RAD * se * Math.sin(i / 60 * 6.2832)]) }, () => g.ellipse([c[0] + 16, c[1] + 6 * se], RAD * 0.98, RAD * se * 0.96, { fill: K.edge, alpha: 0.42 * clamp((130 - gap) / 70 + 0.35) })); }, { layer: 1.2 });
  w.paint([0, 0, T], () => {
    for (const { q, a } of list) { const p = w.p([...q, T + 8]); g.ellipse([p[0] + 3, p[1] + 7 * w.eye[1] * -1 + 1], 8.5, 1.2 + 7 * se * 0.5, { fill: K.edge, alpha: 0.4 * a }); }
    // the pull between the plates: even lines from one to the other, the closer together the stronger it is
    if (pull > 0 && n > 0.5) { const step = (RAD * 0.21 * gap) / 120, m = Math.floor((RAD * 0.93) / step); g.line(range(2 * m + 1, (i) => { const x = (i - m) * step; return [w.p([x, 0, T]), w.p([x, 0, up])]; }), { stroke: K.ink, width: 1.2, alpha: 0.42 * pull ** 3, dash: [2, 5] }); }
    for (const { q, a } of list) electron(g, K, w.p([...q, T + 8]), 7.8 * (0.4 + 0.6 * a), { a, glow: 0.8 });
  }, { layer: 2 });
  for (const a of [158, 22]) { const x = RAD * 0.94 * Math.cos((a * Math.PI) / 180), y = RAD * 0.94 * Math.sin((a * Math.PI) / 180); w.paint([x, y, gap / 2], () => { const p = w.p([x, y, T]), q = w.p([x, y, up]); g.line([p, q], { stroke: mix(K.glass, K.ink, 0.2), thick: 9, alpha: 0.42, cap: "butt" }).line([p, q].map(([m, b]) => [m - 2, b]), { stroke: K.ink, thick: 1.6, alpha: 0.5, cap: "butt" }); }, { layer: 1.5 }); }
  w.cylinder({ at: [0, 0, up], r: RAD, h: T, color: K.iron, rim: 0.04, n: 110, layer: 4 }); sheen(up + T, 5);
  w.paint([0, 0, up], () => { for (const m of list) { const c = empty(m), r = lerp(5, 7.2, pull) * (0.4 + 0.6 * m.a); g.circle(c, r, { fill: K.edge, alpha: m.a }); hole(g, K, c, r, { a: m.a }); } }, { layer: 5.5 });
  w.cylinder({ at: [0, 0, up + T], r: 13, h: 7, color: K.brass, n: 6, layer: 6 });
}
/** A round porcelain switch with one arm and two contacts. */
function twoWay(g, K, sw, run) {
  const on = phase(Math.abs(sw), 0.9, 1), tip = arm(sw, 122), hub = arm(sw, 100);
  g.shadow([C[0] + 6, C[1] + 10], 96, 92, 0.5).circle(C, 92, { fill: shade(K.porcelain, -0.34), stroke: K.edge, width: 1.4 }).circle([C[0] - 1, C[1] - 2], 88, { fill: g.linear([-70, C[1] - 70], [70, C[1] + 70], [[0, shade(K.porcelain, 0.28)], [0.5, K.porcelain], [1, shade(K.porcelain, -0.22)]]) }).circle([C[0] - 1, C[1] - 2], 77, { stroke: shade(K.porcelain, -0.36), width: 1.1 });
  for (const x of [-1, 1]) { const p = [C[0] + x * 62, C[1] - 4]; g.circle(p, 7, { fill: shade(K.brass, -0.1), stroke: K.edge, width: 1 }).line([[p[0] - 4.6, p[1] + 2.6 * x], [p[0] + 4.6, p[1] - 2.6 * x]], { stroke: K.edge, thick: 1.8 }); }
  return () => {
    for (const k of [-1, 1]) { const p = arm(k); g.circle([p[0] + 1.5, p[1] + 2.5], 14, { fill: K.shadow, alpha: 0.35 }).circle(p, 13.5, { fill: g.linear([p[0] - 12, p[1] - 12], [p[0] + 12, p[1] + 12], [[0, shade(K.brass, 0.5)], [0.5, K.brass], [1, shade(K.brass, -0.45)]]), stroke: K.edge, width: 1.2 }); }
    g.with({ at: [3, 6], alpha: 0.4 }, () => g.line([C, hub], { stroke: K.shadow, thick: 17, cap: "round" }));
    g.line([C, hub], { stroke: K.edge, thick: 17 + 2.4 * g.px, cap: "round" }).line([C, hub], { stroke: shade(K.copper, -0.16), thick: 17, cap: "round" }).line([[C[0] - 2.4, C[1] - 2], [hub[0] - 2.4, hub[1] - 2]], { stroke: shade(K.copper, 0.2), thick: 9, cap: "round" });
    if (on > 0) beads(g, K, [arm(sw), C], { run, a: on, gap: 24 });
    g.circle(C, 14, { fill: g.linear([-12, C[1] - 12], [12, C[1] + 12], [[0, shade(K.brass, 0.55)], [0.5, K.brass], [1, shade(K.brass, -0.45)]]), stroke: K.edge, width: 1.2 }).line([[C[0] - 8, C[1] + 5], [C[0] + 8, C[1] - 5]], { stroke: K.edge, thick: 2.6 });
    g.circle(tip, 17, { fill: g.radial(tip, 18, [[0, shade(K.vermilion, 0.5)], [0.5, K.vermilion], [1, shade(K.vermilion, -0.45)]], [tip[0] - 6, tip[1] - 7]), stroke: K.edge, width: 1.3 });
  };
}

const ALL = { frame: [-585, -312, 1210, 626], tall: [-306, -300, 636, 1050] };
export default {
  live: true, still: 5.86,
  ask: "How can two plates that never touch hold on to electricity?",
  opening: { gap: 120, fill: 1, sw: 0, pitch: 22, pull: 0, auto: 0, bat: 0, bulb: 0, high: 0 },
  frame: [-580, -310, 760, 630], tall: [-306, -300, 636, 1050],
  title: { at: "tl", set: { gap: 78, pitch: 17, high: 1 }, frame: [-150, -178, 300, 226], tall: [-122, -200, 244, 270], room: [0.14, 0.3, 1.1, 1.06], tallRoom: [0.24, 0.27, 1.3, 1] },
  beats: [
    { say: "One wire goes to the lower plate, another to the upper one. Between them is a gap that no electron can cross.", set: { fill: 0, high: 1 }, frame: [-150, -205, 300, 516], tall: [-175, -235, 350, 550], at: "r" },
    { say: "Swing the arm over to a battery. It pushes electrons onto the lower plate and draws the same number off the upper one.", set: { sw: -1, bat: 1 }, frame: [-580, -310, 740, 626], tall: [-306, -300, 480, 1040], at: "r" },
    { say: "The electrons below and the empty places above pull on each other. Nothing can cross the gap, so the pull holds them on their two plates.", set: { sw: -1, bat: 1, pitch: 4, pull: 1 }, frame: [-100, -162, 200, 184], tall: [-66, -162, 132, 184], at: "bl" },
    { say: "Bring the plates closer with the battery still on, and the pull gets stronger. At half the gap, twice as many fit.", set: { sw: -1, bat: 1, pitch: 4, pull: 1, gap: 60 }, frame: [-100, -140, 200, 184], tall: [-66, -146, 132, 184] },
    { say: "Unhook the battery, and the charge stays.", size: "l", set: { gap: 60, high: 0.4 }, frame: [-150, -150, 300, 470], tall: [-150, -190, 300, 480], room: [0.54, 0.045, 1.02, 0.94], at: "bl" },
    { say: "A lamp gives the electrons an easy way around the gap. They run off the lower plate, and the same number move onto the upper one and fill its empty places, almost all at once, in one bright flash.", set: { gap: 60, auto: 1, bat: 1, bulb: 1 }, ...ALL, at: "bl" },
  ],
  play: { say: "Drag the upper plate, then fire the flash. Find the gap that gives the brightest one, and the gap that barely glows.", set: { gap: 60, sw: -1, auto: 0, fill: 1, bat: 1, bulb: 1, pitch: 22, pull: 0 }, ...ALL, at: "bl" },
  handles: [{ key: "gap", min: 56, max: 200, label: "Gap between the plates", from: 7, keeps: true, value: (s) => `At this gap, ${Math.round(fits(s.gap))} electrons fit on the lower plate`, at: (s) => { const a = (s.pitch * Math.PI) / 180; return [0, RAD * Math.sin(a) - (s.gap + 1.5 * T) * Math.cos(a)]; }, drag: ([, y], s) => { const a = (s.pitch * Math.PI) / 180; return (RAD * Math.sin(a) - y) / Math.cos(a) - 1.5 * T; } }],
  buttons: [{ name: "flash", label: "Fire the flash", from: 7, lasts: 4.7, says: "The stored electrons rush through the lamp, and it flashes" }],
  thumb: 0, strip: [2, 3, 4, 6],
  draw(g, s, env) {
    const { look: K, view: v } = env, S = now(s, env), L = env.tall ? LAY.tall : LAY.wide, node = L.node - 900 * s.high, at = (o) => ({ yaw: 0, pitch: s.pitch, at: o }), N = fits(s.gap), k = clamp((N - 7.8) / 20), lit = clamp(S.lit * lerp(0.36, 1, k));
    const GO = env.tall ? 640 : 1100, dc = -GO * (1 - s.bat), dl = GO * (1 - s.bulb), slide = (d, f) => g.with({ at: [d, 0] }, f), moved = (d, b) => [b[0] + d, b[1], b[2] + d, b[3]];
    const has = ([x0, y0, x1, y1]) => v[2] > x0 && v[0] < x1 && v[3] > y0 && v[1] < y1, pt = (o, q) => space(g, at(o)).p(q), stand = (o, f) => { const w = space(g, at(o)); f(w); w.done(); };
    const minus = pt(L.cell, CELL.minus), plus = pt(L.cell, CELL.plus), lm = pt(L.lamp, LAMP.minus), lp = pt(L.lamp, LAMP.plus), foot = pt([0, 0], [0, 0, 2]), top = pt([0, 0], [0, 0, s.gap + 2 * T + 5]);
    const cellSeen = has(moved(dc, [L.cell[0] - 110, L.cell[1] - 420, L.cell[0] + 110, L.cell[1] + 50])), lampSeen = has(moved(dl, [L.lamp[0] - 420, L.lamp[1] - 640, L.lamp[0] + 420, L.lamp[1] + 340]));
    if (lit > 0.01) g.glow([L.lamp[0], L.lamp[1] - 252], 900, mix(K.vermilion, K.charge, 0.6), 0.5 * lit * lit);
    if (lampSeen) slide(dl, () => stand(L.lamp, (w) => lamp(w, K, { lit, run: S.out })));
    if (cellSeen) slide(dc, () => stand(L.cell, (w) => cell(w, K, { posts: false })));
    const works = twoWay(g, K, S.sw, S.n), run = (pts, n, r = 40) => wire(g, K, route(pts, r), { run: n });
    run([C, foot], S.n); if (s.bat > 0) slide(dc, () => { run(L.feed(minus), S.into); run(L.back(plus), S.into); }); if (s.bulb > 0) slide(dl, () => { run(L.over(lm), S.out); run(L.home(lp), S.out); });
    stand([0, 0], (w) => stack(w, K, s.gap, S.n, s.pull));
    wire(g, K, [top, [0, node - 5]], { run: S.n });
    works();
    if (lampSeen) slide(dl, () => stand(L.lamp, (w) => { for (const x of [-90, 90]) post(w, K, { at: [x, 0, 38] }); }));
    if (cellSeen) slide(dc, () => stand(L.cell, (w) => { post(w, K, { at: [0, 0, 398] }); post(w, K, { at: [60, -14, 380] }); }));
    stand([0, node], (w) => post(w, K, { at: [0, 0, -10], r: 13, h: 28 }));
  },
  notes: {
    answer: "A battery crowds electrons onto one plate and draws the same number off the other. The electrons can't cross the gap, but they pull on the empty places on the far side, and that pull holds both on their plates. Give them a path around the gap and they all go at once.",
    meet: [
      ["Camera flash", "The whine you hear before a flash is ready comes from the circuit that fills its capacitor. Filling takes seconds. The flash is over in about a thousandth of one. Never open a flash: it holds its charge with the battery out, and the shock can hurt you badly."],
      ["Defibrillators", "A capacitor fills from a battery, then sends a jolt through a person's chest in about a hundredth of a second. It halts a heart that only quivers, so that a steady beat can take over."],
      ["Touch screens", "Under the glass is a grid of tiny capacitors. A fingertip changes how much charge they hold, and that tells the phone where you touched."],
      ["Computer memory", "Each bit in a computer's main memory is a capacitor too small to see. It leaks, so every one is read and filled again many times a second."],
    ],
    number: ["2 ×", "Halve the gap and the same battery fits twice the charge."],
    wrong: ["Charge flows through a capacitor.", "Nothing crosses the gap. Electrons pile up on one side while others leave the far side, so the wires carry charge and the gap doesn't."],
    about: { name: "Capacitor", wiki: "https://en.wikipedia.org/wiki/Capacitor" }, see: ["electricity/battery", "electricity/static-charge", "computing/memory", "weather/lightning"],
  },
};
