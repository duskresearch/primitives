import { TAU, clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { NAMES, air, bead, note, pin, ratio } from "./parts.mjs";
import { voices } from "./_sound.mjs";
import { FOOT, T, back, chest, pipe, walls, wind } from "./_standing-wave.mjs";

// The air column is L long and open at both ends. d is the distance down from the open top.
// Wave up: a cos(k d + w), wave down: a cos(k d - w), with k = n pi / L. Together: 2 a cos(k d) cos(w), which never travels.
const L = 520, W = 50, CUT = 36, SIDE = 172;
// two octaves of the C major scale, standing shoulder to shoulder
const RANK = []; for (const [i, n] of [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24].entries()) { const q = ratio(n), v = W / q ** 0.62, last = RANK[i - 1]; RANK.push({ q, v, l: L / q, name: "CDEFGAB"[i % 7], x: last ? last.x + last.v + v + 32 : 0 }); }
const END = RANK[14].x + 80;
const AMP = 32, up = (d, k, w) => Math.cos(k * d + w), down = (d, k, w) => Math.cos(k * d - w);
const LOW = 130.81; // the note of the longest pipe, the C below middle C
const WHOLE = { frame: [-222, -580, 444, 742], tall: [-212, -610, 424, 790] };

export default {
  ask: "How does an organ pipe hold one steady note?",
  live: true, still: 1.4,
  opening: { n: 3, run: 1, cut: 1, rank: 0, red: 1, blue: 1, sum: 0, pins: 0, beads: 0, link: 0, room: 0, all: 0, w: 0, both: 1, len: 1 },
  ...WHOLE,
  title: { set: { rank: 1, cut: 0, red: 0, blue: 0, n: 1 }, at: "tr", room: [0, 0, 1, 1], frame: [-100, -616, END + 170, 836], tall: [-78, -510, 430, 800], tallRoom: [0, 0.25, 1, 1] },
  beats: [
    { say: "Saw a pipe in half. A thin sheet of air blows up through the slot and hits the lip. It flips in and out, and shakes the air inside.", at: "r", set: { red: 0, blue: 0, both: 0 }, frame: [-150, -112, 230, 156], tall: [-105, -165, 200, 240] },
    { say: "Each shake runs up the pipe as a wave. The red string shows it. Where it leans right, the air has moved up. Where it leans left, down.", at: "l", set: { blue: 0, both: 0 }, ...WHOLE },
    { say: "At the open top the packed air bursts out into the room, and thin air is left behind. That sends a wave back down, in blue.", at: "r", set: { room: 1 }, frame: [-215, -640, 430, 250], tall: [-215, -660, 430, 420] },
    { say: "Now two waves run at once, one up and one down. The white string adds them together at every height. It no longer travels. It swings in place.", at: "l", set: { sum: 1 }, ...WHOLE },
    { say: "At the pins, red and blue cancel, and the air stays still.", size: "l", at: "r", room: [0, 0, 0.53, 1], set: { sum: 1, pins: 1, link: 1 }, frame: [-222, -400, 444, 280], tall: [-212, -460, 424, 420] },
    { say: "Between the pins the air rushes up and down. It moves most halfway between two pins, and at the two open ends, where nothing holds it back.", at: "l", set: { pins: 1, beads: 1, red: 0, blue: 0 }, frame: [-200, -585, 400, 690], tall: [-170, -610, 340, 720] },
    { say: "Only a wave that fits the pipe comes back in step with itself, trip after trip. All others die away. The longest that fits has one still point, and it makes the pipe's own note.", at: "r", set: { n: 1, pins: 1, beads: 1 }, ...WHOLE },
    { say: "The length of the pipe sets the wave, and the wave sets the note. Half the pipe holds half the wave. It swings twice as fast, and you hear the next C.", at: "tr", set: { n: 1, pins: 1, beads: 1, red: 0, blue: 0, rank: 1, all: 1 }, frame: [-100, -545, END + 170, 775], room: [0, 0, 1, 1], tall: [-68, -640, 930, 1040], tallRoom: [0, 0.2, 1, 0.9] },
  ],
  play: { say: "Push the red wave up until red and blue cancel from top to bottom. Then pull the top of the pipe down, and the note climbs.", at: "r", set: { n: 3, sum: 1, pins: 1, link: 1, run: 0, w: 0.12, red: 1, blue: 1, rank: 0, all: 0, beads: 0 }, ...WHOLE },
  handles: [
    { key: "w", min: 0, max: 1, label: "How far the red wave has moved up the pipe", from: 9, at: (s) => { const l = L * s.len; return [-SIDE + AMP, (2 * l * (1 - s.w)) / s.n - l]; }, drag: (p, s) => 1 - ((p[1] + L * s.len) * s.n) / (2 * L * s.len), value: (s) => { const c = Math.cos(TAU * s.w); return Math.abs(c) < 0.12 ? "Red and blue cancel from top to bottom" : `The air at the open top has moved ${Math.round(Math.abs(c) * 100)} percent of the way ${c > 0 ? "up" : "down"}`; } },
    { key: "len", min: 0.5, max: 1, label: "Length of the pipe", from: 9, at: (s) => [0, -L * s.len - 7], drag: (p) => -(p[1] + 7) / L, value: (s) => `The pipe is ${Math.round(s.len * 131)} centimeters long and swings ${Math.round((3 * LOW) / s.len)} times a second` },
  ],
  thumb: 5, strip: [0, 3, 5, 6],
  audioLabel: "Hear the pipe",
  audio(ac, out) { // a pipe holds a wave that fits it, so between two of them there is no tone
    const v = voices(ac, out, 2, "soft"), more = voices(ac, out, 2, "soft");
    return { update(s) { const own = LOW / s.len, one = 1 - smooth(part(s.n, 1, 1.5)); v.set(0, own, one); v.set(1, own * 3, 0.7 * smooth(part(s.n, 2.5, 3))); more.set(0, own * 2, 0.6 * s.all); more.set(1, own * 4, 0.35 * s.all); }, stop() { v.stop(); more.stop(); } };
  },
  draw(g, s, env) {
    const { look, t } = env, l = L * s.len, turn = s.run * (env.still ? 0.09 : (t * 0.21) % 1) + s.w, w = TAU * turn, k = (s.n * Math.PI) / l, big = lerp(46, 30, clamp((s.n - 1) / 2));
    chest(g, look, -110, END + 60, env.view[3]);
    // each letter names the note that sounds. With three still points the long pipe plays G, so its letter is there only when it plays its own C, or when the reader has hold of it.
    const third = s.n > 2, sounds = third ? NAMES[Math.round(12 * Math.log2(3 / s.len)) % 12] : "C", known = third ? (1 - s.run) * smooth(part(s.n, 2.4, 3)) : 1 - smooth(part(s.n, 1, 1.5));
    for (const [i, o] of RANK.entries()) { const a = (i ? smooth(part(s.rank, 0.6, 1)) : known) * (i % 7 ? 1 - 0.45 * s.all : 1); if (a > 0.01) note(g, i ? o.name : sounds, [o.x, FOOT + 50], 40, { fill: shade(look.ivory, -0.02), alpha: a }); }
    // the other pipes are lifted out of the case one after another, nearest first, and set back in the same way. Only the three that play C are blown.
    if (s.rank > 0.01) for (const [i, o] of [...RANK.entries()].slice(1).reverse()) {
      const lift = 1500 * smooth(part(1 - s.rank, 0.02 + i * 0.03, 0.72 + i * 0.015)); if (o.x - o.v - T > env.view[2] || FOOT - lift + 30 < env.view[1]) continue;
      g.with({ at: [0, -lift] }, () => (s.cut < 0.99 ? pipe(g, look, o.x, o.l, o.v, o.v * 0.72) : open(g, look, s, env, o.x, o.l, o.v, o.v * 0.72, Math.PI / o.l, TAU * (env.still ? 0.09 : t * 0.21 * o.q), i % 7 ? 0 : 46 / o.q)));
    }
    // the first pipe turns its mouth to the side, then its front half slides off to the left
    const off = smooth(part(s.cut, 0.3, 0.92)), bare = s.cut > 0.3; if (bare) open(g, look, s, env, 0, l, W, CUT, k, w, big);
    if (s.cut < 0.99) g.with({ at: [-560 * off, 26 * off] }, () => pipe(g, look, 0, L, W, CUT, smooth(part(s.cut, 0, 0.34)), bare ? 0.34 * clamp(off * 8) : 0.34));
    // the two waves, as strings lying on either side of the pipe. Red runs in from the bottom, blue from the top.
    for (const [on, X, f, col, dir] of [[s.red, -SIDE, up, look.string, -1], [s.blue, SIDE, down, look.cobalt, 1]]) { const q = smooth(part(on, 0.3, 1)); if (q > 0.004) {
      const [u0, u1] = dir < 0 ? [1 - q, 1] : [0, q], p = range(66, (i) => { const d = lerp(u0, u1, i / 65) * l; return [X + AMP * f(d, k, w), d - l]; }), ar = smooth(part(on, 0.75, 1));
      g.line([[X, u1 * l - l], [X, u0 * l - l]], { stroke: look.ink, width: 1, alpha: 0.4, dash: [2, 6] });
      g.line(p.map(([a, b]) => [a + 6, b + 9]), { stroke: look.shadow, thick: 6, alpha: 0.26 }); yarn(g, look, p, col);
      if (ar > 0.02) g.arrow([X - dir * 60, -l / 2 - dir * 34], [X - dir * 60, -l / 2 + dir * 34], { stroke: col, thick: 4, alpha: ar });
    } }
    if (s.link > 0.01) for (let j = 0; j < s.n; j++) { const d = ((j + 0.5) * l) / s.n, y = d - l, a = [-SIDE + AMP * up(d, k, w), y], b = [SIDE + AMP * down(d, k, w), y], wide = lerp(W + 34, SIDE, smooth(part(s.link, 0.3, 0.75))), r = 8 * smooth(part(s.link, 0.6, 1)); g.line([[-wide, y], [wide, y]], { stroke: look.ink, width: 1, alpha: 0.45 * clamp(s.link * 5), dash: [3, 5] }); if (r > 0.3) { g.line([[-SIDE, y], a], { stroke: look.string, thick: r * 0.4 }).line([[SIDE, y], b], { stroke: look.cobalt, thick: r * 0.4 }); bead(g, look, a, r, look.string); bead(g, look, b, r, look.cobalt); } }
    // the pins come in from the left. One that no longer has a still point to mark goes out the same way.
    if (s.pins > 0.01) for (let j = 0; j < 3; j++) { const go = smooth(part(s.pins, j * 0.12, 0.7 + j * 0.12)) * (j ? smooth(part(s.n, j + 0.5, j + 1)) : 1); if (go > 0.003) stop(g, look, -900 * (1 - go), Math.min(1, (j + 0.5) / s.n) * l - l, W, lerp(20, 1, smooth(s.all))); }
  },
  notes: {
    answer: "In a pipe like this, a wave runs up, and the open end sends one back down. Where the two always cancel, the air stays still. Where they always agree, it swings the most. This is a standing wave. Only one that fits the length of the pipe can last, so the length picks the note.",
    meet: [
      ["Organ stops", "A stop is a row of pipes with one kind of sound. Most carry a number in feet, the length of an open pipe that would play their lowest note. For an 8 foot stop that is about 2.4 meters. A pipe with a lid on top needs only half as much."],
      ["A flute", "It is a pipe open at both ends. Lifting a finger opens a hole, which acts like a new, nearer end, and the note goes up."],
      ["Microwave ovens", "Waves bounce between the metal walls and leave spots that stay cool. That is why the food turns."],
      ["Lasers", "Light runs back and forth between two mirrors, and only waves that fit the gap keep growing."],
    ],
    number: ["60 cm", "Roughly how long an open pipe must be to sound middle C. Organ builders call it a 2 foot pipe."],
    wrong: ["An organ pipe sounds because wind rushes up through it.", "The wind comes in at the slot, and much of it spills straight out again by the lip. The sound is the air in the pipe swinging in place."],
    about: { name: "Standing wave", wiki: "https://en.wikipedia.org/wiki/Standing_wave" }, see: ["music/harmonics", "music/reed"],
  },
};

/** One sawn pipe with its air at this moment. k: turns of the wave along the pipe, w: turn in time, big: farthest an air speck moves, 0 in a pipe that is not blown. */
function open(g, look, s, env, X, l, v, cutup, k, w, big) {
  const c = Math.cos(w), top = -l, small = Math.max(7, v * 0.2);
  const move = (d) => big * lerp(0.75, 0.5, s.both) * (up(d, k, w) + s.both * down(d, k, w)); // how far the air at d has moved up: the sum of the two waves
  back(g, look, X, l, v, cutup);
  // the room near the open end
  if (s.room > 0.01) g.with({ alpha: s.room }, () => air(g, look, ([x, y]) => { const dx = x - X, dy = Math.min(0, y - top), r2 = (dx * dx + dy * dy) / (v * v), f = (big * c) / (1 + r2 * 0.9), m = Math.hypot(dx, dy) || 1; return [f * (dx / m) * clamp(m / v) * 0.8, f * (y < top ? dy / m : 0)]; }, { area: [X - 190, top - 170, X + 190, top + 120], step: 10, skip: ([x, y]) => y > top - 2 && Math.abs(x - X) < v + 14, fade: ([x, y]) => 1 - smooth((Math.hypot(x - X, y - top) - 70) / 100) }));
  const inside = [[X - v, top], [X + v, top], [X + v, 0], [X - v, 0]];
  g.with({ clip: inside }, () => air(g, look, ([, y]) => [0, -move(clamp(y - top, 0, l))], { area: [X - v - 4, top - big, X + v + 4, big + 6], step: small, r: small * 0.18, color: look.ivory }));
  walls(g, look, X, l, v, cutup, { flip: Math.sin(w + 0.4), blown: big > 0 });
  if (X === 0) wind(g, look, X, env.still ? 0.3 : env.t, 0.7);
  // amber beads ride on the air. They drop in through the open top, the lowest first.
  if (s.beads > 0.01 || X) { const N = l > 300 ? 12 : l > 200 ? 8 : 6; for (let i = N; i >= 0; i--) { const d = (i / N) * l, r = v * 0.2 * smooth(part(Math.abs(Math.cos(k * d)), 0, 0.16)), y = top + d - move(d) - (X ? 0 : 900 * (1 - smooth(part(s.beads, 0.4 * (1 - i / N), 0.6 + 0.4 * (1 - i / N))))); if (r < 0.3 || y > -v * 0.28 || y < env.view[1] - 900) continue; bead(g, look, [X, y], r, look.amber); } }
  if (X) stop(g, look, X, -l / 2, v, 1);
  if (s.sum > 0.01 && !X) { const p = (m) => range(66, (i) => { const d = (i / 65) * l * smooth(s.sum); return [X + 21 * 2 * Math.cos(k * d) * m, top + d]; }); for (const m of [-1, -0.6, 0.6, 1]) g.line(p(m), { stroke: look.ivory, width: 1.2, alpha: 0.4 }); yarn(g, look, p(c), look.ivory); }
}
/** A brass pin through both walls, where the air never moves. */
function stop(g, look, x, y, v, more = 20) {
  const R = v + 7 + more, r = lerp(5.4, 8, more / 20), th = lerp(3.4, 4.6, more / 20);
  g.line([[x - R, y], [x + R, y]], { stroke: look.edge, thick: th + 2 }).line([[x - R, y], [x + R, y]], { stroke: look.brass, thick: th }).line([[x - R, y - th * 0.26], [x + R, y - th * 0.26]], { stroke: shade(look.brass, 0.7), thick: th * 0.26 }); pin(g, look, [x - R, y], r); pin(g, look, [x + R, y], r);
}
/** A string lying on the page, lit from the left. */
const yarn = (g, look, p, color) => g.line(p, { stroke: look.edge, thick: 5.4 + 2.2 * g.px }).line(p, { stroke: color, thick: 5.4 }).line(p.map(([x, y]) => [x - 1.3, y - 0.6]), { stroke: shade(color, 0.6), thick: 1.1, alpha: 0.8 });
