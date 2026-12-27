import { clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R, ball, force } from "./parts.mjs";
import { column, cup, fell, jumper, share, wind } from "./_terminal-velocity.mjs";

// A flash every twentieth of a second. V: the speed at which air holds a thing up, in cm per second.
// A paper cup of 0.33 g settles at 125, and n of them, one in another, at 125 times the square root of n. A steel ball this size would need 7,950.
const FLASH = 0.05, V = 125, BALL = 7950, MAN = 5556, CHUTE = 556, W = 5.4; // W: how long the weight of one cup is drawn
const MY = 140, T0 = 1, Y0 = fell(T0, V); // how high the skydiver hangs, and the flash at which one cup and a stack, both settled, pass the same point
const step = (env) => (env.tall ? 4.4 : 9), mx = (env) => (env.tall ? 118 : 210); // each picture is set this far to the right of the last
const clock = (s, env) => (env.hands && env.since.go < 60 ? Math.min(s.t, T0 - 0.02 + env.since.go / 10) : s.t);
const steep = (n) => V * Math.sqrt(n), drop = (u, n) => fell(u, steep(n)) - fell(T0, steep(n)) + Y0;

export default {
  ask: "Why does a falling thing stop speeding up?",
  live: true, still: 0.7,
  opening: { t: 0.35, fan: 1, ball: 1, gaps: 0, air: 0, push: 0, all: 1, wind: 0, n: 1, tags: 0, sky: 0, man: 0, chute: 0, pitch: -20 },
  frame: [-19, -6.5, 32, 41], tall: [-16, -6, 26, 42],
  title: { set: {}, frame: [-15.2, -11.25, 84.7, 52.9], tall: [-5.6, -6, 43, 70], at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0.07, 1, 0.87] },
  beats: [
    { say: "A steel ball and a paper cup start to fall at the same moment. A flash catches them every twentieth of a second.", at: "r", set: { t: 0.25, fan: 0 }, frame: [-19, -6.5, 32, 41], tall: [-16, -6, 26, 42] },
    { say: "Slide the pictures apart. The ball falls farther from each flash to the next, so its path keeps bending down. It is still speeding up.", at: "tr", set: { t: 0.35, gaps: 1 }, frame: [-15, -7, 86, 69], tall: [-10, -5, 44, 74], room: [0.02, 0.06, 0.98, 1], tallRoom: [0, 0.18, 1, 1] },
    { say: "The cup speeds up only at first. Then it falls the same distance every time, and its path turns into a straight line. It has settled at walking pace.", at: "l", set: { t: 0.45, gaps: 1, ball: 0 }, frame: [7.1, -1.6, 80, 50], tall: [9.5, 2.5, 34.5, 57], room: [0, 0, 1, 1], tallRoom: [0, 0.05, 1, 0.85] },
    { say: "To fall, the cup has to shove air out of its way. The blue is the air it shoves from one flash to the next. The faster it falls, the more there is, and the harder it gets shoved.", at: "tr", set: { t: 0.45, air: 1, ball: 0 }, frame: [-6, -9, 62, 43], tall: [-4.5, -4, 33.5, 56], room: [0, 0, 1, 1], tallRoom: [0, 0.225, 1, 1] },
    { say: "The air pushes back. That push grows with every flash, while the weight of the cup stays the same.", at: "tr", set: { t: 0.45, push: 1, ball: 0 }, frame: [3, -8, 64, 44], tall: [12, 7, 35, 60], room: [0, 0, 1, 1], tallRoom: [0, 0.18, 1, 1] },
    { say: "Now the two are equal, and the cup stops speeding up.", size: "l", at: "l", set: { t: 0.45, push: 1, all: 0, wind: 1, ball: 0 }, frame: [75.2, 40.68, 11.6, 11.2], tall: [35.1, 40.2, 9, 13] },
    { say: "Nothing is left over to speed it up or slow it down. It keeps the speed it has, flash after flash. That speed is its terminal velocity.", at: "bl", set: { t: 0.95, push: 1, ball: 0 }, frame: [103.6, 62, 72, 56], tall: [55.5, 66, 39, 58], room: [0, 0, 1, 1], tallRoom: [0, 0.05, 1, 0.84] },
    { say: "Four cups, one inside another, weigh four times as much. They settle at twice the speed: twice the air, shoved twice as hard, is four times the push.", at: "l", set: { t: 1.15, push: 1, all: 0, air: 1, n: 4, tags: 1, ball: 0 }, frame: [175, 108, 40, 67], tall: [82, 107, 28, 68], room: [0.36, 0, 1, 1] },
    { say: "A person is far heavier for their size. Air has to rush past at about 200 kilometers an hour to hold up that weight.", at: "l", flood: "sea", set: { t: 1.15, n: 4, sky: 1, man: 1, wind: 1, all: 0, ball: 0 }, frame: [210 - 128, MY - 112, 262, 258], tall: [118 - 98, MY - 130, 200, 300] },
    { say: "A parachute shoves far more air, so 20 kilometers an hour is enough. Any fall through air that lasts long enough settles at the speed where the air pushes as hard as the weight pulls.", at: "r", flood: "sea", set: { t: 1.15, n: 4, sky: 1, man: 1, chute: 1, wind: 1, pitch: -13, all: 0, ball: 0 }, frame: [210 - 400, MY - 840, 800, 1050], tall: [118 - 370, MY - 850, 740, 1080] },
  ],
  play: { say: "Drag the stack down to nest more cups, then drop them again. Four fall twice as fast as one. See how many it takes to fall three times as fast.", at: "r", set: { sky: 0, man: 2, wind: 0, air: 1, tags: 1 }, frame: [187, 102, 48, 73.5], tall: [82, 104, 32, 70], room: [0, 0, 1, 1] },
  handles: [{ key: "n", min: 1, max: 9, step: 1, label: "Cups in the stack", from: 11, value: (s) => { const n = Math.round(s.n), kmh = (steep(n) * 0.036).toFixed(1).replace(".0", ""); return n === 1 ? `One cup settles at ${kmh} kilometers an hour` : `${n} cups settle at ${kmh} kilometers an hour, ${Math.sqrt(n).toFixed(1).replace(".0", "")} times as fast as one`; }, at: (s, env) => { const t = clock(s, env); return [(step(env) * t) / FLASH, drop(t, s.n) - 1.5]; } }],
  buttons: [{ name: "go", label: "Drop them again, ten times slower", from: 11, lasts: 1.7 }],
  strip: [2, 4, 6, 10],
  draw(g, s, env) {
    const { look } = env, v = env.view, t = clock(s, env), D = step(env), up = part(s.sky, 0, 0.55) ** 1.5 * (v[3] - v[1]) * 1.5 + 3000 * part(s.sky, 0.6, 1) ** 2, BX = lerp(-9.5, -9.8 - D / 2, s.fan); // the skydiver has fallen farther, so the cups rise out of the picture and the skydiver comes up into it
    if (s.sky > 0) g.flood(look.sea, { alpha: smooth(part(s.sky, 0.2, 0.8)) });
    /** Where a thing is after u seconds: straight down, or each picture set to the right of the last. */
    const at = (u, y, x = 0) => [x + ((s.fan * u) / FLASH) * D, y - up], past = range(Math.floor(t / FLASH + 1e-6) + 1, (k) => k).filter((k) => k * FLASH < t - 1e-6);
    // the streaks of air keep clear of the words beside them: right is 1 when those are on the right, 0 when they are on the left
    const clear = (right) => (p) => { if (env.tall) return 1; const W1 = (v[2] - v[0]) * 0.34, x = right < 0.5 ? p[0] - v[0] - W1 : v[2] - W1 - p[0], q = Math.abs(p[1] - (v[1] + v[3]) / 2) / (v[3] - v[1]) - 0.1; return 1 - Math.abs(right * 2 - 1) * (1 - smooth(clamp(Math.max(x / W1 / 0.16, q / 0.06)))); };
    const cx = at(t, drop(t, s.n)); if (s.wind > 0 && s.man === 0) wind(g, look, { at: [cx[0], cx[1] - 1], wide: 3.6, speed: V, t: env.t, a: s.wind * 0.85, n: env.tall ? 26 : 54, width: 1.5, clear: clear(0) });
    // the ball, until it has dropped out of the picture
    if (s.ball > 0) { const out = (1 - s.ball) ** 1.6 * 130, spot = (u) => at(u, fell(u, BALL) + out, BX);
      for (const k of past) { const p = spot(k * FLASH); if (s.gaps > 0) gap(g, look, p, spot((k + 1) * FLASH)[1], s.gaps); ball(g, look, { at: [p[0], p[1] - R], color: mix(look.steel, look.cream, 0.5) }); }
      const b = spot(t); ball(g, look, { at: [b[0], b[1] - R], color: shade(look.steel, -0.12) }); }
    // the cup, and the stack once there is one
    for (const n of s.n > 1 ? [1, s.n] : [1]) {
      const vel = steep(n), main = n === s.n, side = env.tall ? -1.6 * s.all : 0;
      for (const k of past) {
        const u = k * FLASH, p = at(u, drop(u, n)), next = at(Math.min(t, u + FLASH), drop(Math.min(t, u + FLASH), n))[1], j = clamp(k > 12 ? k - 20 : k, 0, 9); if (p[0] < v[0] - 9 || p[1] < v[1] - 30 || p[1] > v[3] + 9) continue;
        if (s.air > 0) column(g, look, p, (next - p[1]) * smooth(part(s.air, j * 0.06, j * 0.06 + 0.45)), k);
        if (s.gaps > 0) gap(g, look, p, next, s.gaps);
        if (main && s.push > 0) pushes(g, look, [p[0] + side, p[1]], n, share(u, vel), part(s.push, j * 0.05, j * 0.05 + 0.5) * s.all, !env.tall && k === 5 && D > 130 * g.px ? part(s.push, 0.8, 1) * part(s.all, 0.8, 1) : 0);
        cup(g, look, p, { n, pale: 1 });
      }
      const p = at(t, drop(t, n)); if (s.push > 0) pushes(g, look, [p[0] + side, p[1]], n, share(t, vel), part(s.push, 0.5, 0.95) * (main ? 1 : part(1 - s.all, 0.4, 1) * part(drop(t, s.n) - drop(t, 1), 9, 15)), main ? part(s.push, 0.8, 1) : 0);
      cup(g, look, p, { n, shadow: (1 - part(s.sky, 0, 0.3)) * (main ? 1 : clamp(s.n - 1)) });
      if (s.tags > 0 && !(main && n === 1 && s.n > 1) && (main || s.n >= 1.5)) g.label(`${Math.round(n)} cup${n > 1.5 ? "s" : ""}\n${(vel * 0.036).toFixed(1).replace(".0", "")} km/h`, [p[0] + 3.6 + 12 * g.px, p[1] - 2.6 - 0.41 * (n - 1)], { size: 15, anchor: "start", color: look.ink, alpha: part(s.tags, 0.8, 1) * (main ? 1 : part(Math.abs(drop(t, s.n) - drop(t, 1)) / g.px, 38, 52)) });
    }
    // the skydiver, at the same scale: 170 cm tall
    if (s.man > 0 && s.man < 2) {
      const MX = mx(env) + 700 * part(s.man, 1.2, 2) ** 2, y = MY + (env.tall ? 175 : 125) * (1 - part(s.man, 0, 0.7)) ** 1.5;
      wind(g, look, { at: [MX, y - s.chute * 520], wide: lerp(88, 330, s.chute), speed: lerp(MAN, CHUTE, smooth(s.chute)), t: env.t, a: s.wind * 0.5, n: env.tall ? 18 : 34, width: 1.5, clear: clear(s.chute) });
      pushes(g, look, [MX, y + lerp(34, 88, s.chute)], 1, 1, part(s.man, 0.4, 0.9), part(s.man, 0.8, 1) * (1 - part(s.man, 1, 1.3)), 88 / W);
      jumper(g, look, { at: [MX, y], open: s.chute, pitch: s.pitch });
    }
  },
  notes: {
    answer: "Because air pushes back harder the faster a thing falls. Its weight stays the same, but the push of the air grows until it is as big as the weight. After that nothing is left to speed the fall up, so it goes on at one steady speed, called terminal velocity.",
    meet: [["Rain", "A raindrop 3 millimeters wide settles at about 8 meters a second. Without air, a drop from one kilometer up would hit you at 140."], ["Indoor skydiving", "A fan blows air up a tall tube at close to 200 kilometers an hour, and you float in it. It is the same balance, with the air moving instead of you."], ["A jump from 39 kilometers", "Up there the air is so thin that Felix Baumgartner fell faster than sound in 2012. Lower down, thicker air slowed him long before he opened his parachute."], ["A kitchen", "Drop one paper baking cup from one meter, and four nested cups from two meters. They land almost together."]],
    number: ["200 km/h", "About how fast a person falls lying flat on the air. Diving head first, held as straight as a dart, speed skydivers pass 500."],
    wrong: ["A skydiver shoots up when the parachute opens.", "It only looks that way on film, because the person with the camera is still falling at full speed. The jumper is still going down, and slowing."],
    about: { name: "Terminal velocity", wiki: "https://en.wikipedia.org/wiki/Terminal_velocity" }, see: ["motion/free-fall", "spaceflight/parachute", "weather/rain", "flight/glide-ratio"],
  },
};
/** How far it falls before the next flash: a line from one picture down to the level of the next. */
function gap(g, look, [x, y], to, a) { const e = lerp(y, to, smooth(a)); if (e - y > 0.05) g.line([[[x, y], [x, e]], [[x - 0.8, e], [x + 0.8, e]]], { stroke: look.edge, width: 1.3 }); }
/** The weight of n cups, and the push of the air on them, side by side. Both to the same scale. */
function pushes(g, look, [x, y], n, k, a, name = 0, big = 1) {
  if (a <= 0) return; const L = W * n * smooth(a) * big, off = 1.15 * big, top = y + 0.7 * big, wide = Math.min(0.85 * big, 34 * g.px), thick = (l) => Math.min(wide, l * 0.32), side = off + wide * 0.95 + 9 * g.px;
  force(g, look, { at: [x + off, top], dir: [0, 1], size: 1, per: L, color: look.edge, thick: thick(L) }); force(g, look, { at: [x - off, top + L * k], dir: [0, -1], size: k, per: L, thick: thick(L * k) });
  if (name > 0.01) g.label("Air", [x - side, top + L * k * 0.62], { size: 15, anchor: "end", color: look.ink, alpha: name }).label("Weight", [x + side, top + L * 0.38], { size: 15, anchor: "start", color: look.ink, alpha: name });
}
