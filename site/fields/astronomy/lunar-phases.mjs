import { add, deg, lerp, mod, phase, polar, rad, range, unit } from "../../engine/math.mjs";
import { alpha, mix } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { TILT, earth, sun, sunbeam, watcher } from "./parts.mjs";
import { sky } from "./_sky.mjs";
import { OUT, SYNODIC, TRACK, country, dial, evening, relief } from "./_lunar-phases.mjs";

// The Sun is far to the right and never moves. `A` is how far the Moon has gone around Earth, seen from above the north pole:
// 0 is on the Sun's side (new Moon), 90 is a quarter of the way around (right half lit), 180 is the far side (full Moon).
// The light comes from the right on this page, because that is where it comes from in a northern evening sky.
const D = 150, R = 30, E0 = 38, GROUND = 260, HOME = 45, SUNWARD = [1, 0, 0], LOW = -R;
const spot = (A, d = D) => [d * Math.cos(rad(A)), -d * Math.sin(rad(A))], around = (from, to) => mod(to - from + 180, 360) - 180;
const dayOf = (A) => Math.min(29, Math.round((mod(A, 360) / 360) * SYNODIC)), litOf = (A) => 50 * (1 - Math.cos(rad(A)));
const FACE = (tall) => (tall ? [0, 424, 120] : [-434, 36, 150]);
/** What part of the Moon's edge faces Earth, and what part of that is in sunlight: the middle and half the width, as angles around the Moon. */
const facing = (A) => [A + 180, 90], lit = (A) => (A <= 180 ? [(A + 540) / 2, A / 2] : [(A + 540) / 2, (360 - A) / 2]);
const curve = (c, r, [m, h], k) => range(41, (i) => { const f = rad(m + h * k * (i / 20 - 1)); return [c[0] + r * Math.cos(f), c[1] - r * Math.sin(f)]; });

/** Where every Moon is: the one that moves, and the ones it leaves behind on its way around. */
function moons(s) {
  const gone = 360 * s.lap, all = [{ a: mod(s.A + gone, 360), lead: true }];
  if (gone > 0 && s.join < 1) for (let i = 0; i < 8; i++) { const from = HOME + 45 * i, a = mod(from + around(from, s.A) * s.join, 360); if (gone > 45 * i + 0.5 && Math.abs(around(a, all[0].a)) > 0.5) all.push({ a, i: (i + 1) % 8 }); }
  return all;
}

export default {
  ask: "Half of the Moon is always in sunlight. So why do we often see only a thin slice of it?",
  live: true, still: 0, thumb: 0,
  opening: { yaw: 0, pitch: 0, A: HOME, hold: 1, up: 0, sight: 0, line: 0, lap: 0, join: 0, face: 0, stand: 0, big: 0 },
  frame: [-45, -40, 90, 80], tall: [-31, -46, 62, 80],
  title: { set: { yaw: 52 }, room: [0, 0, 1, 1], frame: [-77, -37, 110, 69], tall: [-25, -44, 57, 80], tallRoom: [0, 0.06, 1, 0.68] },
  beats: [
    { say: "The Sun lights the half of the Moon that faces it. The other half is in the dark. Outside an eclipse it is always half and half.", at: "l", tallRoom: [0, 0.09, 1, 0.86] },
    { say: "This is where day meets night on the Moon. It is not Earth's shadow. It is the edge of the Moon's own night.", at: "bl", room: [0, 0, 1, 1], frame: [-15, 3.1, 35, 21.9], tall: [-10, -17, 21, 37], tallRoom: [0, 0, 1, 0.82] },
    { say: "From the Sun's side, the Moon is always full.", size: "l", at: "r", set: { yaw: -88 }, frame: [-37.5, -35, 75, 70], tall: [-31, -46, 62, 80], tallRoom: [0, 0.09, 1, 0.86] },
    { say: "Now come around behind Earth. From here the Moon's bright half points away from us, and only a thin edge of it shows.", at: "bl", set: { yaw: 60, pitch: 27, hold: 0, up: 1 }, room: [0, 0, 1, 1], frame: [-140, -122, 280, 200], tall: [-86, -136, 172, 240], tallRoom: [0, 0.06, 1, 0.84] },
    { say: "Look down from above. From Earth we see the half of the Moon inside the white curve. Only the red part of it is in sunlight.", at: "l", set: { pitch: 90, hold: 0, up: 1, sight: 1, line: 1 }, room: [0.35, 0, 1, 1], frame: [-276, -258, 489, 470], tall: [-60, -205, 250, 300], tallRoom: [0, 0.06, 1, 0.82] },
    { say: "The Moon circles Earth in about a month, always lit from the same side. The red part grows until it fills the curve, then it shrinks again.", at: "l", set: { pitch: 90, hold: 0, up: 1, sight: 1, line: 1, lap: 1 }, room: [0.35, 0.075, 1, 0.985], frame: [-258, -258, 516, 516], tall: [-258, -262, 516, 524], tallRoom: [0, 0.12, 1, 0.84] },
    { say: "Turn each Moon to show the face we see from Earth. These are the phases, from new Moon to full Moon and back.", at: "l", set: { pitch: 90, hold: 0, up: 1, line: 1, lap: 1, face: 1 }, room: [0.35, 0.075, 1, 0.985], frame: [-258, -258, 516, 516], tall: [-258, -262, 516, 524], tallRoom: [0, 0.12, 1, 0.84] },
    { say: "Here are five sunsets from one month. Opposite the Sun, the Moon shows us its whole lit half. Near the Sun, that half faces away from us, and a thin slice is all we see.", at: "bl", set: { pitch: 90, hold: 0, up: 1, lap: 1, face: 1, stand: 1 }, room: [0, 0.075, 1, 0.8], frame: [-300, -258, 660, 300], tall: [-256, -286, 550, 800], tallRoom: [0, 0.085, 1, 0.82] },
  ],
  play: { say: "Push the Moon around Earth, and find the one place where none of its lit half faces us.", at: "tl", set: { stand: 0, face: 0, sight: 1, line: 1, join: 1, big: 1, A: 110 }, room: [0, 0.075, 1, 0.985], frame: [-600, -258, 858, 516], tall: [-258, -262, 516, 850], tallRoom: [0, 0.195, 1, 0.985] },
  handles: [{ key: "A", min: 0, max: 360, label: "How far the Moon has gone around Earth, in degrees", from: 9, value: (s) => `Day ${dayOf(s.A)}. ${Math.round(litOf(s.A))} percent of the side we see is lit, ${litOf(s.A) < 1 ? "so the Moon is new" : litOf(s.A) > 99 ? "so the Moon is full" : s.A < 180 ? "and it is growing" : "and it is shrinking"}`, at: (s) => spot(s.A), drag: (p) => mod(deg(Math.atan2(-p[1], p[0])), 360) }],
  draw(g, s, env) {
    const { look, t, tall } = env, px = g.px, M = [D * Math.cos(rad(s.A)), D * Math.sin(rad(s.A)), 0], view = { yaw: s.yaw, pitch: s.pitch }, q = space(g, view).p(M), held = 1 - phase(1 - s.hold, 0.5, 1), w = space(g, { ...view, at: [-q[0] * held, -q[1] * held] });
    const o = w.p([0, 0, 0]), d = add(w.p([1, 0, 0]), o, -1), flat = Math.max(w.eye[2], 0.01), z = LOW - 430 * (1 - s.up), open = s.up > 0;
    sky(g, look, { t, n: 170 });
    // sunlight: a beam as wide as the Moon while it is alone, then one as wide as the dial
    const along = Math.hypot(d[0], d[1]), from = (c, far) => add(c, unit(d), far);
    if (s.up < 1) sunbeam(g, look, from(w.p(M), 900 * along), w.p(M), { half: R * 0.99, t, alpha: phase(along, 0.05, 0.5) * 0.9 * (1 - phase(s.up, 0.2, 0.7)) });
    // It lies in the plane of the dial. On a phone it fills the page, and the dial throws a shadow behind it
    if (open && s.stand < 1) g.with({ at: w.p([0, 0, z]), scale: [1, flat] }, () => { const fill = tall ? (1 - s.big) * (1 - s.stand) : 0, half = 0.985 * OUT * lerp(2.4, 1 + 1.3 * fill, phase(s.pitch, 40, 88)), far = polar(1500, -rad(s.yaw)), k = { t, alpha: 0.85 * phase(s.up, 0.5, 1) * (1 - s.stand) }; sunbeam(g, look, far, [0, 0], { half, ...k }); if (half > 0.99 * OUT && tall) sunbeam(g, look, [0, 0], far.map((x) => -x), { half, gap: 0.985 * OUT, ...k }); });
    if (open && tall) { const [x0, y0, x1, y1] = env.view, at = (k) => lerp(y0, y1, k); g.rect(x0, at(0.72), x1 - x0, y1 - at(0.72), { fill: g.linear([0, at(0.72)], [0, at(0.82)], [[0, alpha(look.ground, 0)], [1, look.ground]]) }); }
    const all = moons(s), big = lerp(E0, GROUND, s.stand), ball = (a) => [D * Math.cos(rad(a)), D * Math.sin(rad(a)), 0];
    if (open) {
      if (s.stand > 0) { const S = space(g, { yaw: 0, pitch: 0, at: [lerp(760, 268, s.stand), 6] }); sun(S, look, { r: 76, spots: 0, flares: 0 }); S.done(); }
      const on = dial(w, look, { z, yaw: s.yaw, dusk: s.stand, feet: [...all.map((m) => [D, m.a, R]), ...(s.stand < 0.5 ? [[0, 0, E0]] : [])] });
      if (s.stand > 0) evening(g, look, s.stand, t);
      // Earth's view of the Moon: two threads that touch its edges, and a pointer at the day
      if (s.line > 0) { const put = (a, q, h = 0) => w.p([q * Math.cos(rad(a)), q * Math.sin(rad(a)), h]), h = Math.asin(R / D), a = all[0].a, rim = (m) => put(a + m * deg(h), D * Math.cos(h) * phase(s.line, 0.75, 1)), tip = lerp(TRACK[1] - 30, TRACK[1] + 9, phase(s.line, 0.85, 1)); g.poly([o, rim(1), rim(-1)], { fill: look.cream, alpha: 0.13 }).line([[o, rim(1)], [o, rim(-1)]], { stroke: look.cream, width: 1.4, alpha: 0.75 }).poly([put(a, tip, z), put(a - 2.6, tip - 13, z), put(a + 2.6, tip - 13, z)], { fill: look.rust, stroke: look.edge, width: 1.1 }); }
    }
    // far things first
    const things = all.map((m) => ({ d: w.depth(ball(m.a)), draw: () => month(g, look, s, m, w.p(ball(m.a))) }));
    if (open) things.push({ d: s.stand > 0 ? -1e9 : 0, draw: () => { const E = space(g, { ...view, at: add(o, [0, s.stand * big]) }); if (s.stand > 0) country(g, look, big, s.stand); earth(E, look, { at: [0, 0, z + E0], r: big, sun: [1e6, 0, 0], tilt: TILT, lean: 90, spin: 20, cities: 0.9 * (1 - s.stand) }); E.done(); if (s.stand > 0.02) watcher(g, look, [0, 1], (tall ? 46 : 40) * s.stand, spot(45), { color: look.edge, rim: mix(look.light, look.sun, 0.4) }); } });
    things.sort((a, b) => b.d - a.d).forEach((k) => k.draw());
    if (s.big > 0) { const [x, y, r] = FACE(tall), at = tall ? [x, lerp(y + 700, y, s.big)] : [lerp(x - 700, x, s.big), y], a = mod(s.A, 360), k = { alpha: phase(s.big, 0.8, 1) }; seen(g, look, at, r, a); g.label("The Moon you see from Earth", [at[0], tall ? at[1] - r - 17 * px : at[1] + r + 20 * px], { size: 15, bold: true, ...k }).label(`Day ${dayOf(a)}: ${Math.round(litOf(a))}% lit`, [at[0], at[1] + r + (tall ? 18 : 42) * px], { size: 15, ...k }); }
  },
  notes: {
    answer: "Because the half that is lit is not always the half we can see. The Sun lights the side that faces it. We see the side that faces Earth. When the Moon is close to the Sun in our sky, those two sides barely overlap, and a thin slice is left.",
    meet: [
      ["A faint dark side", "Look at a thin crescent after sunset. You can often make out the rest of the Moon, lit very faintly by sunlight that bounced off Earth."],
      ["A Moon in the daytime", "The first half Moon after a new Moon rises around noon. That is why you can spot it in a blue afternoon sky."],
      ["Seen from Australia", "People there look north to find the Moon, so they see it the other way up. A growing Moon is lit on the left."],
      ["The phases of Venus", "Venus has phases too. Galileo saw them through his telescope in 1610, a sign that Venus circles the Sun."],
    ],
    number: ["29.5", "Days from one new Moon to the next, on average. It is where the idea of a month comes from."],
    wrong: ["Earth's shadow covers part of the Moon and makes the phases.", "Earth's shadow points away from the Sun, and in most months the Moon passes above or below it. When the Moon does cross the shadow, we see an eclipse of the Moon, and it is over in a few hours."],
    about: { name: "Lunar phase", wiki: "https://en.wikipedia.org/wiki/Lunar_phase" }, see: ["astronomy/eclipses", "astronomy/tidal-locking", "perception/moon-illusion", "mathematics/sphere"],
  },
};

/** The Moon as Earth sees it when it has gone `a` degrees around. The thinner the Moon, the more light Earth sends back to its dark side. */
function seen(g, look, at, r, a) { const w = space(g, { yaw: 90 - a, pitch: 0, at }); relief(w, look, { r, sun: SUNWARD, turn: a + 180, dark: lerp(0.9, 0.96, (1 - Math.cos(rad(a))) / 2) }); w.done(); }
/** One Moon on its way around, as the view shows it, or turned (face) to show the side we see from Earth. */
function month(g, look, s, { a, lead, i }, P) {
  const f = phase(s.face, 0.07 * Math.round(a / 45), 0.07 * Math.round(a / 45) + 0.42), arcs = phase(s.sight, 0.7, 1) * (1 - phase(f, 0, 0.3)), arc = ([m, h], r) => curve(P, R + r, [m + s.yaw, h], arcs), up = lerp(s.yaw, mod(270 - a, 360) - 180, f);
  const w = space(g, { yaw: up, pitch: lerp(s.pitch, 0, f) });
  // in the sky, the bright side always points along the path to the Sun
  g.with({ at: P, rot: rad(90 - a) * s.stand }, () => { relief(w, look, { r: R, sun: SUNWARD, turn: a + 180 }); w.done(); });
  if (arcs > 0) g.line(arc(facing(a), 4.6), { stroke: look.edge, thick: 3.4, cap: "butt" }).line(arc(facing(a), 4.6), { stroke: look.cream, thick: 2, cap: "butt" }).line(arc(lit(a), 4.8), { stroke: look.edge, thick: 6.4, cap: "butt" }).line(arc(lit(a), 4.8), { stroke: look.rust, thick: 5, cap: "butt" });
}
