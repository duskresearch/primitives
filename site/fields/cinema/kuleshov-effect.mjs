// Three strips of film hang from their pins. Each starts with the same frames of the same man, and each is spliced to a different shot.
// There is one drawing of him, man(), and nothing about it depends on the page: whatever changes in his face is not on the film.
import { clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { STRIP } from "./parts.mjs";
import { black, coffin, film, house, leader, lightbox, man, soup, splice, train, woman } from "./_kuleshov-effect.mjs";

const H = STRIP.frame, Y = 114, X = (env) => (env?.tall ? 540 : 950), TOP = -3, FAR = 290, NEAR = 148, AFTER = [soup, coffin, woman], DESK = [soup, woman, train, black], SIDE = 64; // rows are 76 tall: his face down to row 1, the other shot in row 2
const at = (i, x, y, w, h) => [i * FAR + x, y, w, h], up = (i, x, y, w, h) => [i * NEAR + x, y, w, h]; // the strips hang apart on a wide page, so that words fit between them, and close together on a phone
/** A move that waits until the curtain is out of the way. */
const late = (d) => smooth(clamp((d - 0.48) / 0.52));

export default {
  ask: "How can one face look hungry, then sad, then in love, without moving?",
  opening: { far: 0, cut: 0, fan: 1, house: 0, reel: 0, you: 0, desk: 0, pick: 0 },
  frame: [-78, 6, 530, 330], tall: [-80, -60, 540, 500],
  title: { set: {}, frame: [-82, 20, 480, 208], tall: [-17, -262, 330, 490], room: [0, 0, 1, 0.7], tallRoom: [0, 0.075, 1, 0.8], at: "bl" },
  beats: [
    { say: "A man looks at something. His face gives nothing away.", at: "r", set: { far: 1 }, frame: at(0, -54, 78, 124, 72), tall: up(0, -45, 40, 90, 130), room: [0, 0, 0.645, 1] },
    { say: "Cut to a bowl of soup, and he looks hungry.", at: "r", set: { far: 1 }, frame: at(0, -75, 77, 150, 150), tall: up(0, -67, -6, 134, 234), room: [0, 0, 0.66, 1] },
    { say: "The same man, then a small coffin, and he looks sad.", at: "l", set: { far: 1 }, frame: at(1, -72, 86, 142, 132), tall: up(1, -61, 12, 122, 216), room: [0.365, 0, 1, 1] },
    { say: "The same man, then a woman in the moonlight, and he looks in love.", at: "r", set: { far: 1 }, frame: at(2, -75, 74, 150, 160), tall: up(2, -67, -6, 134, 234), room: [0, 0, 0.64, 1] },
    { say: "Cut his face out of all three strips, and lay the pieces on a light box.", at: "l", set: { far: 1, cut: 1 }, frame: [822, 32, 256, 164], tall: [444, -18, 192, 264], room: [0.36, 0.02, 0.985, 1] },
    { say: "Every line meets. It is one shot of one man, printed three times.", at: "tl", size: "l", set: { far: 1, cut: 1, fan: 0 }, frame: [846, 42, 208, 118], tall: [462, 14, 156, 230], room: [0, 0.365, 1, 1.03] },
    { say: "In the theater you see him look. Then the film cuts to soup, so you take it that he is looking at soup.", at: "bl", set: { far: 1, cut: 1, fan: 0, house: 1, reel: 1 }, frame: [840, 54, 220, 146], tall: [475, 6, 130, 200], room: [0, 0, 1, 0.8] },
    { say: "You know how it feels to be hungry, so you see it in his face. The film shows a man. The hunger comes from you.", at: "bl", set: { far: 1, cut: 1, fan: 0, house: 1, reel: 2, you: 1 }, frame: [892, 72, 116, 94], tall: [494, 24, 92, 150], room: [0, 0, 1, 0.8] },
  ],
  play: { say: "Pull the film past his face. One shot makes him look afraid, and one leaves him with nothing to feel. Find them.", at: "l", set: { far: 1, cut: 1, fan: 0, house: 0, reel: 2, you: 0, desk: 1, pick: 0 }, room: [0.375, 0, 1, 1], frame: [810, -18, 278, 264], tall: [428, -78, 224, 384] },
  handles: [{ key: "pick", min: 0, max: 3, step: 1, glide: true, label: "The shot beside his face", value: (s) => ["A bowl of soup", "A woman in the moonlight", "A locomotive coming straight at him", "Nothing but black"][Math.round(clamp(s.pick, 0, 3))], from: 9, at: (s, env) => [X(env) + SIDE, Y + H * (1.5 - s.pick)] }],
  strip: [0, 2, 3, 8],
  draw(g, s, env) {
    const { look } = env, BOX = [X(env), Y], GAP = env.tall ? NEAR : lerp(158, FAR, clamp(s.far)), v = env.view, face = (q) => man(q, look);
    const cut = clamp(s.cut), snip = smooth(clamp(cut * 4)), fall = clamp((cut - 0.12) / 0.6) ** 2 * 900, close = smooth(clamp(s.house)), desk = smooth(clamp(s.desk)), aside = SIDE * late(clamp(s.desk));
    // the rail and the strips
    if (v[0] < 670 && v[1] < 500 && s.desk < 0.5) {
      const rail = TOP * H - 28;
      range(3, (i) => {
        const x = i * GAP, pic = (q, j) => (j === TOP ? tag(q, look, i + 1) : j < 2 ? face(q) : AFTER[i](q, look)), some = (a, b, dy) => { const lo = Math.max(a, Math.floor((v[1] - dy) / H)), hi = Math.min(b, Math.ceil((v[3] - dy) / H)); if (hi > lo && x + 90 > v[0] && x - 80 < v[2]) { g.rect(x - 66, lo * H + dy, 141, (hi - lo) * H + (hi === b ? 6 : 0), { fill: look.shadow, alpha: 0.45 }); film(g, look, { at: [x, dy], from: lo, to: hi, picture: pic }); } };
        if (cut <= 0.001) some(TOP, 3, 0); else { some(TOP, 1, 0); if (fall < 899) some(2, 3, fall + 8 * snip); }
        g.line([[x, rail + 6], [x, rail + 36]], { stroke: look.edge, thick: 9 }).line([[x, rail + 6], [x, rail + 36]], { stroke: look.brass, thick: 6.5 }).circle([x, rail + 36], 6, { fill: shade(look.brass, 0.25), stroke: look.edge, width: 1.1 });
      });
      g.rect(-500, rail, 1300, 15, { fill: g.linear([0, rail], [0, rail + 15], [[0, shade(look.wood, 0.25)], [0.4, look.wood], [1, shade(look.wood, -0.4)]]), stroke: look.edge, width: 1.3 });
    }
    const tape = () => { if (snip < 1 && v[0] < 670) range(3, (i) => g.with({ alpha: 1 - snip }, () => splice(g, look, i * GAP, 2 * H))); };
    if (cut <= 0.001) tape();
    // the light box, and the three pieces on their way to it. On the last screen it is a long table, and a strip of other shots runs down it.
    if (cut > 0.001) {
      const half = env.tall ? [lerp(92, 152, desk), lerp(126, 172, desk)] : [lerp(122, 152, desk), lerp(70, 172, desk)], fan = env.tall ? [13, 66] : [33, 33]; if (v[2] > BOX[0] - 340) lightbox(g, look, [BOX[0] + 16 * desk, BOX[1]], [half[0] + 16 * desk, half[1]]);
      if (desk > 0) { const x = BOX[0] + SIDE, y = BOX[1] - H * (s.pick + 0.5) + (1 - late(clamp(s.desk))) * 420, [y0, y1] = [BOX[1] - half[1] + 14, BOX[1] + half[1] - 14], near = (j) => 1 - clamp(Math.abs(j - s.pick)), a = Math.floor((y0 - y) / H), b = Math.ceil((y1 - y) / H);
        if (b > a) g.with({ clip: [[0, y0], [2000, y0], [2000, y1], [0, y1]] }, () => { g.rect(x - 62, y0, 144, y1 - y0, { fill: look.shadow, alpha: 0.32 * desk }); film(g, look, { at: [x, y], from: a, to: b, picture: (q, j) => (DESK[j] ?? (j < 0 ? leader : black))(q, look), dim: (j) => 0.46 * (1 - near(j)), light: 1 }); for (const j of [0, 1, 2, 3]) splice(g, look, x, y + j * H); }); }
      range(3, (i) => {
        const n = 2 - i, t = smooth(clamp((cut - 0.12 - 0.1 * n) / 0.62)), f = smooth(clamp(s.fan * 1.3 - 0.15 * i)), home = [n * GAP, 1.5 * H], to = [BOX[0] + (n - 1) * fan[0] * f - aside, BOX[1] + (n - 1) * fan[1] * f], lift = Math.sin(Math.PI * t);
        g.with({ at: [lerp(home[0], to[0], t), lerp(home[1], to[1], t) - 90 * lift], rot: (n - 1) * 0.09 * f * t - 0.18 * lift }, () => { g.rect(-66 + lift * 14, -34 + lift * 26, 140, H, { r: 2, fill: look.shadow, alpha: 0.32 * clamp(t * 6) }); film(g, look, { at: [0, -H / 2], from: 0, to: 1, picture: face, alpha: 1 - 0.12 * t * f, light: t }); g.line([[[-70, -H / 2], [70, -H / 2]], [[-70, H / 2], [70, H / 2]]], { stroke: look.edge, width: 1.6, alpha: clamp(t * 6) }); });
      });
      tape();
      // two pins through the holes hold him still
      const pin = clamp((cut - 0.7) * 5) * clamp(1 - s.fan * 2); if (pin > 0) for (const [a, b, k] of [[-56.4, -9.5, 1], [56.4, -9.5, 1 - phase(s.desk, 0.3, 0.45)], [-56.4, 28.5, phase(s.desk, 0.8, 1)]]) if (k > 0) g.circle([BOX[0] - aside + a, BOX[1] + b], 3.3 * pin * k, { fill: look.brass, stroke: look.edge, width: 1.1 }).circle([BOX[0] - aside + a - 0.9 * k, BOX[1] + b - 0.9 * k], pin * k, { fill: shade(look.brass, 0.55) });
      // on the screen the film pulls down, from his face to the soup and back to his face
      if (close > 0.001) { const r = phase(s.reel, 0.62, 0.98) + phase(s.reel - 1, 0.1, 0.55); if (close > 0.55 && r > 0) g.with({ at: BOX }, () => g.with({ clip: [[-42.6, -31], [42.6, -31], [42.6, 31], [-42.6, 31]] }, () => { for (const [j, f] of [[0, man], [1, soup], [2, man]]) if (Math.abs(j - r) < 1) g.with({ at: [0, (j - r) * 63] }, () => g.with({ clip: [[-43, -31.5], [43, -31.5], [43, 31.5], [-43, 31.5]] }, () => f(g, look))); }));
        house(g, look, BOX, close, smooth(clamp(s.you * 1.4 - 0.4))); }
    }
  },
  notes: {
    answer: "A film shows a man looking, then shows something else, and you take it that he is looking at that. You ask yourself how you would feel, and you read the answer in his face. The face never changes. Yet many people find it a little hungry with the soup, and a little sad with the coffin. How strong the effect is, researchers still argue.",
    meet: [
      ["Lev Kuleshov", "The Russian filmmaker wrote that he joined one shot of the star Ivan Mozzhukhin to some soup, a girl and a child's coffin. Others remembered the shots differently, and no copy of the film is known to survive."],
      ["Alfred Hitchcock", "In an interview he showed himself squinting, then a mother with a baby, then himself smiling, and he seemed kind. With a woman in a bikini in the middle, the same smile seemed creepy."],
      ["In the laboratory", "A test with 137 viewers in 1992 did not find the effect. A careful one with 24 short films in 2016 did, though the change was modest."],
      ["Music", "Sound can do the same work. In [a study from 2017](https://doi.org/10.1177/0301006616682754), happy or sad music changed the feeling that people saw in one and the same face."],
    ],
    wrong: ["The actor is playing hunger, then sorrow, then love.", "He is playing nothing. It is the same piece of film each time, and what comes after it does the acting."],
    about: { name: "Kuleshov effect", wiki: "https://en.wikipedia.org/wiki/Kuleshov_effect" }, see: ["optics/simultaneous-contrast", "perception/ebbinghaus-illusion", "cinema/match-cut", "cinema/180-degree-rule"],
  },
};

/** The paper tag at the head of a strip. */
function tag(g, look, n) { g.rect(-43, -31.5, 86, 63, { fill: g.linear([-42, -30], [42, 30], [[0, shade(look.plaster, 0.1)], [1, shade(look.plaster, -0.2)]]) }).line([[-32, 17], [32, 17]], { stroke: shade(look.plaster, -0.4), width: 0.8 }); g.type(String(n), [0, 11], 34, { fill: mix(look.edge, look.velvet, 0.3), anchor: "middle", italic: true }); }
