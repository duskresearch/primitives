import { TAU, clamp, lerp, mod, part, rad, range, smooth, turn } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { note } from "./parts.mjs";
import { clock, voices } from "./_sound.mjs";
import { AT, EXTRA, KEYS, LONG, START, STROKE, air, lamp, more, push, route, thread, trumpet, tune } from "./_brass-valve.mjs";

// The notes carry the names a piano gives them. Trumpet players write the open note, this B flat, as C.
// The trumpet lies along x. On a phone the wide views stand it on its bell (rotated a quarter turn), and the close view turns it back.
const STEPS = ["B♭", "A", "A♭", "G", "G♭", "F", "E"], SAY = (n) => STEPS[n].replace("♭", " flat"), TAPE = 126, ZERO = -306, SPEED = 1150, WAVE = 0.085;
const spin = (s, env) => rad(env.tall ? 90 * smooth(part(s.wide, 0.24, 1)) + s.tilt * 0.4 : s.tilt), out = (p, s, env) => turn(p, spin(s, env));
const HORNS = [-350, -432, 1960, 850], HORNS_TALL = [-330, -410, 660, 1960], REST = [-338, -102, 676, 292], REST_TALL = [-186, -384, 318, 800], ROOM = [0, 0.115, 1, 0.765];
/** The camera moves its middle evenly while it zooms, and that would push the trumpet off the page halfway. This much of a step to the side keeps it in view. */
const soft = (a, b) => (a + b + Math.hypot(a - b, 70)) / 2;
function aside(s, tall) {
  const e = 1 - s.wind; if (e <= 0 || e >= 1) return 0; if (s.tape > 0) return (tall ? 800 : 960) * e * (1 - e);
  const [c0, c1, zoom] = tall ? [-47, 860, 7.1] : [97, 630, 5.6], keep = (q) => soft(c0, START[0] + (c1 - START[0]) * zoom ** (q - 1)) - lerp(c0, c1, q); return lerp(keep(0), keep(1), e) - keep(e);
}
/** Which of the two tubes sounds: 1 the short one, 0 the long one. They take turns. */
const takes = (t) => 0.5 + 0.5 * clamp(2.4 * Math.sin((TAU * t) / 3.6), -1, 1);
const pressed = (s) => { const d = [s.first, s.middle, s.last].map((p) => p > 0.5), on = d.map((p, v) => p && v + 1).filter(Boolean); return { on, n: d.reduce((a, p, v) => a + p * KEYS[v], 0), long: d.reduce((a, p, v) => a + p * EXTRA[v], LONG) }; };
const pearl = (key, v) => ({ key, value: (s) => { const { on, n, long } = pressed(s); return `${on.length ? `Down: ${on.join(" and ")}` : "All valves are up"}. The tube is ${Math.round(long / 10)} centimeters long and plays ${n - 12 * Math.log2(long / LONG) > 0.4 ? "a little above " : ""}${SAY(n)}`; }, min: 0, max: 1, step: 1, label: `Valve ${v + 1}, up or down`, from: 9, at: (s, env) => out([AT[v], -82 + STROKE * clamp(s[key])], s, env), drag: (p, s, env) => (turn(p, -spin(s, env))[1] > -75 ? 1 : 0) });

export default {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "Why does pressing a valve make a trumpet's note lower?",
  live: true, still: 0.62,
  opening: { tilt: 0, wide: 1, open: 0, first: 0, middle: 0, last: 0, cutLast: 0, cut: 0, wind: 1, twin: 0, blow: 0, waves: 0.2, tape: 0, tune: 0 },
  frame: [-300, -130, 570, 250], tall: [-110, -310, 230, 590],
  title: { at: "bl", room: [0.04, 0.085, 1, 0.735], set: { tilt: -13, tune: 1 }, frame: [-275, -160, 550, 270], tall: [-116, -300, 232, 515] },
  beats: [
    { say: "A trumpet is one long tube, wound up to fit in your hands. With its near side cut away, you can follow a red string from the lips to the bell.", at: "bl", set: { open: 1 }, frame: [-310, -112, 580, 216], tall: [-110, -310, 230, 580] },
    { say: "On its way the tube passes through three valves. Inside each is a metal plug with holes through it. While the plug is up, a straight hole carries the string on.", at: "tl", set: { open: 1, wide: 0, cutLast: 1 }, frame: [-26, -104, 246, 158], tall: [22, -98, 146, 264] },
    { say: "Press the button and the plug slides down. Now two bent holes line up instead, and they send the string out around a loop.", at: "tl", set: { open: 1, wide: 0, cutLast: 1, last: 1 }, tall: [29, -98, 153, 238] },
    { say: "Unwound, the tube is 28 centimeters longer\nwith the valve down.", size: "l", at: "bl", set: { open: 1, last: 1, cutLast: 1, wind: 0, twin: 1, waves: 0 }, frame: HORNS, tall: HORNS_TALL },
    { say: "Your buzzing lips push on the air. Each push runs to the open end, and an echo runs back. The speed is the same in both tubes, so the longer trip takes more time.", at: "bl", set: { open: 1, last: 1, cutLast: 1, wind: 0, twin: 1, blow: 1, waves: 0 } },
    { say: "Each echo sets off the next push. In the longer tube the pushes come less often, so the air swings more slowly. A slower swing is a lower note.", at: "bl", set: { open: 1, last: 1, cutLast: 1, wind: 0, twin: 1, blow: 1, waves: 1 }, frame: [100, -432, 1960, 850], tall: [-330, 60, 660, 1900] },
    { say: "Wound up again, the trumpet has three loops. The short middle one lowers the note by one piano key, the first by two, the last by three.", at: "bl", set: { open: 1, cut: 1, middle: 1, tape: 1 }, room: ROOM, frame: REST, tall: REST_TALL },
    { say: "Press two at once and their loops add up. Each push has farther to go before its echo comes back, so the air swings more slowly and the note is lower still.", at: "bl", room: ROOM, set: { open: 1, cut: 1, middle: 1, last: 1, tape: 1 } },
  ],
  play: { say: "Two ways of pressing these buttons land on nearly the same note. Find both.", at: "bl", room: ROOM, set: { first: 1, middle: 0, last: 0 } },
  handles: [pearl("first", 0), pearl("middle", 1), pearl("last", 2)],
  // the lowest note but one that the open tube plays, and lower by as much as the tube is longer
  audioLabel: "Hear the trumpet",
  audio(ac, out) {
    const v = voices(ac, out, 2, "brass"), hz = (long) => (233.08 * LONG) / long;
    return { update(s, env) {
      const t = clock(ac, env), T = tune(t), d = [s.first, s.middle, s.last].map((p, v) => p + s.tune * T.down[v] > 0.5), k = part(s.waves, 0, 0.2), turn = s.twin * takes(t);
      v.set(0, hz(d.reduce((a, p, v) => a + p * EXTRA[v], LONG)), k * lerp(1, T.loud, s.tune) * (1 - turn)); v.set(1, hz(LONG), k * turn);
    }, stop: v.stop };
  },
  draw(g, s, env) {
    const { look, t, tall } = env, a = spin(s, env), L = lamp(a), T0 = s.tune > 0 ? tune(t).down : [0, 0, 0], down = [s.first, s.middle, s.last].map((p, v) => clamp(p + s.tune * T0[v])), un = part(1 - s.wind, 0.26, 1), fat = lerp(1, tall ? 3 : 3.3, smooth(part(un, 0.3, 1))), gap = (tall ? 178 : 212) * smooth(un), W = aside(s, tall), at = tall ? [0, W] : [W, 0];
    g.with({ at, rot: a }, () => {
      if (s.tape > 0) g.with({ at: [-1500 * (1 - smooth(part(s.tape, 0.36, 1))), 0] }, () => tape(g, look, down, L));
      const one = (v, x, y, un, bare) => g.with({ at: [x, y] }, () => {
        if (s.open < 1) thread(g, look, [[lerp(-1400, START[0] + 6, smooth(part(s.open, -0.6, 0.7))), START[1]], [START[0] + 6, START[1]]], 3.2, L); // the end of the string is drawn in to the lips
        const T = trumpet(g, look, v, { un, open: s.open, cut: s.cut, cutLast: s.cutLast, L, fat, bare }), end = T.pts.at(-1), span = T.len * WAVE, hum = (x) => s.waves * (s.twin > 0 ? lerp(1, 0.62 + 0.38 * (bare ? takes(t) : 1 - takes(t)), s.twin) : 1) * 58 * smooth(x / 60) * Math.sin(TAU * ((x - (t * SPEED * WAVE) / 2) / span));
        thread(g, look, range(s.waves > 0 ? 320 : 2, (i) => { const x = s.waves > 0 ? i * 6 : i * 1900; return [end[0] - 6 + x, end[1] + hum(x)]; }), 3.2 * lerp(1, fat * 0.8, smooth(un)), L);
        if (s.blow > 0 && un > 0.9) { const at = mod(t * SPEED, 2 * T.len), back = at > T.len; const q = back ? 2 * T.len - at : at; push(g, look, T, q, 4.7 * fat, back ? mix(look.cobalt, look.ground, 0.4) : look.ivory, s.blow * (back ? 0.9 : 0.8)); air(g, look, T, q, back ? -1 : 1, fat, s.blow); }
      });
      if (s.twin > 0 && un > 0.3) one([0, 0, 0], -2500 * (1 - smooth(part(un, 0.3, 1))), -gap, 1, true); // the second tube slides in along its own length
      one(down, 0, gap, un);
    });
    if (un > 0.85) for (const [v, y] of [[[false, false, false], -gap], [down.map((p) => p > 0.5), gap]]) { const R = route(v), p = out([START[0] + R.len * 0.38, START[1] + y - 7.2 * fat - (tall ? 10 : 16) * g.px], s, env); g.label(`${Math.round(R.len / 10)} cm`, [p[0] + at[0], p[1] + at[1]], { size: 21, bold: true, alpha: part(un, 0.88, 1), anchor: tall ? "start" : "middle" }); }
  },
  notes: {
    answer: "Pressing a valve slides a metal plug that sends the air around an extra loop of tube. The tube is now longer, so each push of air from the lips takes more time to run to the open end and back. The air swings more slowly, and a slower swing is a lower note.",
    meet: [
      ["The ring on the last loop", "Three loops together come out a little too short, so the lowest notes are too high. Players put a finger in the ring and slide that loop out to add the missing bit."],
      ["The trombone", "It can do without valves. The player pulls the slide out to make the tube longer, and can stop at any length in between."],
      ["A trumpeter's C", "With no valve down, the note on the wooden rule here is the one a piano calls B flat. Players of a trumpet like this one write that note as C, so every name in their music sits two piano keys higher."],
      ["The bugle", "One fixed length of tube, no valves. Buglers change notes with their lips alone, which is why every bugle call uses the same few notes."],
    ],
    number: ["28 cm", "The tube that the third valve adds to a trumpet with about 148 centimeters of tube. It lowers the note by three piano keys."],
    wrong: ["Each valve plays its own note.", "A valve only changes the length of the tube. Every length can sound several notes, and the player picks one by how fast the lips buzz."],
    about: { name: "Brass instrument valve", wiki: "https://en.wikipedia.org/wiki/Brass_instrument_valve" }, see: ["music/standing-wave", "music/reed", "music/fret"],
  },
};
/** A wooden rule under the trumpet. The far end of the string, pulled out straight and at the same scale, stops at the name of the note. */
function tape(g, look, down, L) {
  const x0 = ZERO - 34, x1 = ZERO + more(6) + 40, W = look.spruce, now = Math.round(down.reduce((n, p, v) => n + p * KEYS[v], 0));
  for (let i = 1; i < 6; i++) g.with({ at: [-L[0] * 1.4 * i, -L[1] * 1.4 * i] }, () => g.rect(x0, TAPE, x1 - x0, 44, { r: 3, fill: look.shadow, alpha: 0.09 }));
  g.rect(x0, TAPE, x1 - x0, 44, { r: 3, fill: g.linear([0, TAPE], [0, TAPE + 44], [[0, shade(W, 0.4)], [1, shade(W, 0.05)]]), stroke: look.edge, width: 1.2 });
  g.line(range(9, (i) => [[x0 + 4, TAPE + 5 + i * 4.3], [x1 - 4, TAPE + 5.6 + i * 4.3]]), { stroke: shade(W, -0.4), width: 0.8, alpha: 0.28 });
  g.line(STEPS.map((_, i) => [[ZERO + more(i), TAPE], [ZERO + more(i), TAPE + 9]]), { stroke: look.edge, thick: 1.8, cap: "butt" });
  let x = ZERO; thread(g, look, [[-1500, TAPE - 5], [x, TAPE - 5]], 5, L); for (const v of [2, 0, 1]) { const l = EXTRA[v] * smooth(down[v]); if (l > 1) { thread(g, look, [[x, TAPE - 5], [x + l, TAPE - 5]], 5, L, look.amber); g.line([[x, TAPE - 9], [x, TAPE - 1]], { stroke: look.edge, thick: 1.4 }); } x += l; }
  g.circle([x, TAPE - 5], 6, { fill: g.radial([x, TAPE - 5], 6, [[0, shade(look.brass, 0.6)], [0.5, look.brass], [1, shade(look.brass, -0.36)]], [x - 2, TAPE - 8]), stroke: look.edge, width: 1.2 });
  STEPS.forEach((n, i) => { const p = [ZERO + more(i), TAPE + 24], up = Math.atan2(-L[1], -L[0]) - Math.atan2(0.8, 0.6); note(g, n, p, i === now ? 30 : 23, { rot: up, fill: i === now ? look.string : look.ink, weight: 600 }); });
}
