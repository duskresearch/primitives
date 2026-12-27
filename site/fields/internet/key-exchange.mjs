// Two jars of paint, one on each side of a public road. What crosses the road is seen by everyone; what is behind the screens is not.
import { add3, space } from "../../engine/solid.mjs";
import { lerp, mod, part, phase, rad, range, smooth, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import look from "./look.mjs";
import { KEY, VIEW, cable, floor, heading, hover, key, link, port, stop } from "./parts.mjs";
import { JAR, cutFrom, jar, journeys, lip, pour, screen, stand, stir, teeth, tin } from "./_key-exchange.mjs";

const flat = space({ look: { ink: "#000", edge: "#000" } }, VIEW), F = (x, y) => floor(flat, [x, y]);
// paints a reader can choose from: these are pigments, so they have colors of their own
const YELLOW = (look) => mix(look.flash, look.brass, 0.25);
const PAINTS = ["#c9387e", "#e0633f", "#e8a13c", "#b9c24a", "#5bb56c", "#3aa79a", "#7fcbe2", "#5d86d6", "#8a6cc9", "#b45ab0"], PINK = 0, BLUE = 6;
// a wide road for a wide screen, a tall one for a phone. Places are in page units: you, your friend, the strangers' stop, their copies, and so on.
// paths: for your jar and then your friend's, the way out to the middle, on to the other side, and back to be compared. off: which way things leave the page
const WIDE = { you: [-300, 30], friend: [300, 30], stop: [0, -136], tray: [[-108, 250], [0, 268], [108, 250]], tk: 0.6, big: [0, 366], end: [0, 110], tins: [[-430, 144], [430, 144]], wells: [[-432, 126], [432, 126]], wr: 70, h: 150, lift: 14, k: 1.24, k0: 0.86, bend: [0.06, -0.06],
  paths: [[[[-300, 30], [-190, 122], [-86, 80]], [[-86, 80], [0, 156], [190, 122], [300, 30]], [[300, 30], [190, 122], [90, 72]]], [[[300, 30], [190, 122], [86, 64]], [[86, 64], [8, -18], [-96, 44], [-190, 122], [-300, 30]], [[-300, 30], [-190, 122], [-90, 72]]]],
  off: { yellow: [-380, 380], tins: [-900, 900], tray: [[0, 330], [0, 330], [0, 330]], big: [0, 380] }, screens: [[[-164, -128], [-196, -60], [-160, 8], [-186, 46]], [[164, -128], [196, -60], [160, 8], [186, 46]]], keys: [[-272, 226], [0, 226], [272, 226]], names: [[-300, 130], [0, -52], [300, 130]], tag: [36, 21] };
const TALL = { you: [-112, -180], friend: [121, 268], stop: [152, -116], tray: [[-166, 188], [-116, 252], [-66, 188]], tk: 0.58, big: [-100, 236], end: [-62, 44], tins: [[42, -246], [34, 350]], wells: [[116, -236], [-62, 352]], wr: 60, h: 84, lift: 130, k: 1, k0: 1, bend: [0.1, 0.1],
  paths: [[[[-112, -180], [-114, -84], [-98, 14]], [[-98, 14], [44, 74], [121, 268]], [[121, 268], [112, 130], [82, 4]]], [[[121, 268], [104, 130], [66, -6]], [[66, -6], [10, -118], [-112, -180]], [[-112, -180], [-104, -84], [-82, 4]]]],
  off: { yellow: [-360, 360], tins: [380, -380], tray: [[0, 430], [0, 430], [-64, 430]], big: [-400, 0] }, screens: [[[-215, -58], [-160, -76], [-102, -56], [-44, -76], [10, -58]], [[22, 104], [70, 86], [118, 106], [166, 86], [214, 104]]], keys: [[104, -340], [-112, 146], [-112, 256]], names: [[-112, -36], [152, -194], [138, 368]], tag: [78, 27] };
const [ZERO, SIDE, DOWN] = [F(0, 0), F(1, 0), F(0, 1)], slide = (p, [x, y]) => p.map((v, k) => v + x * (SIDE[k] - ZERO[k]) + y * (DOWN[k] - ZERO[k])); // moves a point by so much of the page, along the floor
for (const L of [WIDE, TALL]) L.go = journeys(L, F);

export default {
  ask: "How can two people agree on a secret while everybody listens?",
  opening: { d: 0, mine: PINK, theirs: BLUE, choose: 0 },
  frame: [-470, -205, 940, 395], tall: [-215, -385, 430, 760],
  title: { set: { d: 2.27 }, frame: [-374, -228, 148, 262], tall: [-202, -430, 180, 300], room: [0.56, 0, 0.92, 1] },
  beats: [
    { say: "You and a friend want a secret that only the two of you know. But everything you send each other goes along this cable, and strangers watch it.", at: "bl", set: { d: 0 } },
    { say: "Start with a color you agree on in the open. Yellow. The strangers see it and take some too.", at: "bl", set: { d: 1 }, frame: [-470, -250, 940, 536], tall: [-215, -455, 430, 830] },
    { say: "Behind your screen, pour in a color of your own and tell nobody. Yours is pink. Your friend does the same with blue.", at: "r", set: { d: 2 }, frame: [-460, -200, 320, 330], tall: [-244, -425, 254, 356], low: { frame: [-160, -243, 320, 417] } },
    { say: "Then swap jars. Both mixes pass the strangers on the way, and the strangers copy them.", at: "bl", set: { d: 3 }, frame: [-420, -200, 840, 500], tall: [-215, -260, 430, 610] },
    { say: "So they hold the yellow and both mixes. What they want is the pink or the blue, and paint does not come apart again.", at: "bl", set: { d: 4 }, frame: [-178, 143, 356, 166], tall: [-218, 82, 194, 212] },
    { say: "Now each of you adds your secret color again, to the jar that came. Blue goes into your mix, and pink into your friend's.", at: "l", set: { d: 5 }, frame: [148, -196, 320, 330], tall: [-11, 20, 270, 380] },
    { say: "Both jars turn the same plum.", size: "l", at: "bl", set: { d: 6 }, frame: [-470, -205, 940, 506], tall: [-215, -375, 430, 745] },
    { say: "Put them side by side and look at what went in: one part yellow, one part pink, one part blue. Only the order was different, and that makes no difference to paint.", at: "bl", set: { d: 7 }, frame: [-190, -130, 380, 266], tall: [-178, -199, 356, 280] },
    { say: "The strangers can pour their two mixes together. Then the yellow is in there twice, and the color comes out wrong.", at: "l", set: { d: 8 }, frame: [-130, 166, 260, 276], tall: [-198, 68, 200, 240] },
    { say: "Phones do this with huge numbers, and the last number is the key. Mixing is quick. Even the best way anyone knows to unmix them would keep every computer on Earth busy for longer than the Earth has existed.", at: "bl", set: { d: 9 }, frame: [-470, -205, 940, 530], tall: [-215, -400, 430, 790] },
  ],
  play: { say: "Turn a tray to pick another secret color. Your key and your friend's always match. Try to make the strangers' key fit the pale outline of yours.", at: "bl", set: { d: 9, choose: 1 }, frame: [-520, -205, 1040, 530], tall: [-215, -400, 430, 812] },
  handles: [
    { key: "mine", min: 0, max: 9, label: "Your secret color", value: (s) => told(s.mine, "Your"), from: 11, at: (s, env) => knob(env, 0, s.mine) },
    { key: "theirs", min: 0, max: 9, label: "Your friend's secret color", value: (s) => told(s.theirs, "Your friend's"), from: 11, at: (s, env) => knob(env, 1, s.theirs) },
  ],
  thumb: 0, strip: [2, 4, 7, 8],
  draw(g, s, env) {
    const { look, tall } = env, { d } = s, L = tall ? TALL : WIDE, w = space(g, VIEW), at = (k) => F(...L[k]), yellow = YELLOW(look), mine = paint(s.mine), theirs = paint(s.theirs), over = tall ? 0.5 : 0;
    const you = at("you"), friend = at("friend"), mid = at("stop"), yourMix = stir([[yellow, 1], [mine, 1]]), friendMix = stir([[yellow, 1], [theirs, 1]]);
    // the road: a cable from you to your friend, and a stop in the middle that belongs to strangers
    const a = cable(you, mid, L.bend[0]), b = cable(mid, friend, L.bend[1]);
    link(w, look, { points: a, trim: [104, 75], layer: -0.7 }); link(w, look, { points: b, trim: [75, 104], layer: -0.7 }); stand(w, look, you, look.navy, [port(a)]); stand(w, look, friend, look.mint, [port(b, true)]); stop(w, look, { at: mid, ports: [port(a, true), port(b)], point: heading(mid, friend) });
    L.screens.forEach((q) => screen(w, look, q.map((p) => F(...p)), L.h));

    // the two jars: yellow first, then your own color, then across the road, then the other color
    const y1 = phase(d, 0.625, 1.3), s1 = phase(d, 1.805, 2.38), m1 = phase(d, 2.38, 2.64), s2 = phase(d, 4.615, 5.36), m2 = phase(d, 5.4, 5.92), apart = phase(d, 6.5, 6.92), late = d > 3.5;
    [[mine, look.navy, theirs], [theirs, look.mint, mine]].forEach(([own, band, adds], i) => jar(w, look, {
      at: L.go(i, d), band, layer: over, spin: (i ? -0.4 : 0.4) + d, stirred: late ? m2 : m1, wind: late ? phase(d, 4.63, 5.6) : phase(d, 1.82, 2.42), pool: late ? s2 : s1, open: apart * (1 - phase(d, 8.3, 8.8)),
      layers: !late ? [[yellow, y1], ...(s1 > 0 ? [[own, s1]] : [])] : apart > 0 ? [[yellow, 1], [own, 1], [adds, 1]] : [[stir([[yellow, 1], [own, 1]]), 2], [adds, s2]],
    }));
    // the tins that pour: yellow comes in from off the page, the secret colors stand ready and pour twice
    for (const [i, base, c] of [[0, you, mine], [1, friend, theirs]]) {
      const o = { over: base, dir: i ? -1 : 1 };
      pouring(w, look, { ...o, from: L.off.yellow[i], color: yellow, skin: look.brass, d, times: [0.16, 0.5, 0.575, 0.63, 1.25, 1.3, 1.4, 1.66], level: y1 });
      pouring(w, look, { ...o, rest: slide(F(...L.tins[i]), [L.off.tins[i] * phase(d, 5.68, 5.98), 0]), color: c, skin: i ? look.mint : look.navy, d, times: late ? [4.28, 4.52, 4.56, 4.61, 5.31, 5.36, 5.46, 5.68] : [1.48, 1.7, 1.75, 1.8, 2.33, 2.38, 2.46, 2.66], level: late ? 2 + s2 : 1 + s1 });
    }
    // the strangers: a copy of everything that crosses the road, brought in from off the page
    const came = tall ? [phase(d, 0.7, 0.98), phase(d, 2.74, 2.97), phase(d, 2.6, 2.86)] : [phase(d, 0.7, 0.98), phase(d, 2.62, 2.86), phase(d, 2.74, 2.97)];
    [[yellow, 1], [yourMix, 2], [friendMix, 2]].forEach((mix, i) => { const away = 1 - came[i] + phase(d, 6.4 + 0.07 * i, 6.74 + 0.07 * i), [x, y] = L.off.tray[i]; if (away < 0.999) jar(w, look, { at: slide(F(...L.tray[i]), [x * away, y * away]), layers: [mix], band: look.sky, k: L.tk, layer: 1 }); });
    // ... and what they get by pouring their two mixes together
    const here = phase(d, 7.12, 7.42), one = phase(d, 7.465, 7.6), two = phase(d, 7.635, 7.76), show = phase(d, 7.88, 7.98) * (1 - phase(d, 8.35, 8.8)), wrong = stir([[yellow, 2], [mine, 1], [theirs, 1]]), spot = lerp2(L.big, L.end, phase(d, 8.2, 8.9)), size = tall ? 0.86 : 1;
    if (here > 0.001) {
      const p = slide(F(...spot), L.off.big.map((v) => v * (1 - here))), c = (from, to) => mix(from, to, show);
      jar(w, look, { at: p, k: size, band: look.sky, parts: 4, layer: 1, spin: d, stirred: phase(d, 7.73, 7.86), open: show, wind: phase(d, 7.65, 7.82), pool: two, layers: d < 7.87 ? [[yourMix, 2 * one], ...(two > 0 ? [[friendMix, 2 * two]] : [])] : [[c(yourMix, yellow), 1], [c(yourMix, mine), 1], [c(friendMix, yellow), 1], [c(friendMix, theirs), 1]] });
      for (const [q, col, base, [t0, t1, t2, t3]] of [[one, yourMix, 0, [7.41, 7.47, 7.57, 7.615]], [two, friendMix, 2, [7.59, 7.64, 7.73, 7.775]]]) if (d > t0 && d < t3 + 0.04) pour(w, look, { from: [p[0], p[1], 640], to: [p[0], p[1], JAR.foot + (base + 2 * q) * JAR.part * size], color: col, head: part(d, t0, t1), tail: part(d, t2, t3), splash: phase(d, t1, t1 + 0.03) * (1 - phase(d, t3 - 0.01, t3 + 0.03)) });
    }

    // the trays a reader can turn, and a key cut from each last color, which slides out from under its jar
    if (s.choose > 0.002) L.wells.forEach((p, i) => tray(w, look, slide(F(...p), [L.off.tins[i] * (1 - smooth(s.choose)), 0]), i ? s.theirs : s.mine, i, L.wr));
    const plum = stir([[yellow, 1], [mine, 1], [theirs, 1]]);
    [[L.you, plum, 68], [spot, wrong, 57 * size], [L.friend, plum, 68]].forEach(([p, color, foot], i) => {
      const out = phase(d, 8.36 + i * 0.08, 8.82 + i * 0.07); if (out <= 0) return;
      const k = L.k * lerp(L.k0, 1, out), a = [p[0], p[1] + foot - 43 * k], b = [L.keys[i][0] - 61 * L.k, L.keys[i][1]], c = lerp2(a, b, out);
      key(w, look, { at: hover(w, c, 170), k, color, tilt: [["z", 90 * (1 - smooth(out * 1.25 - 0.2))]], word: teeth(blend(s, i === 1)), layer: -0.5, shadow: true });
      if (i === 1 && s.choose > 0.5) outline(w, look, c, k, blend(s, false), part(s.choose, 0.5, 1));
    });
    if (!env.thumb) ["You", "Strangers", "Your friend"].forEach((name, i) => { const [x, y] = L.keys[i]; w.label(name, F(...L.names[i]), { size: 15, alpha: 1 - phase(d, 1.3, 1.7) }).label(name, hover(w, [x + L.tag[0] * L.k, y - Math.max(L.tag[1] * L.k, 9 * L.k + 13 * env.px)], 170), { size: env.low ? 12.5 : 15, alpha: phase(d, 8.8, 8.98) }); });
    w.done();
  },
  notes: {
    answer: "They start from something public, and each adds a secret of their own. They swap the results, and each adds the same secret again. Both now hold the same three ingredients, so both have the same secret. A listener sees only the mixes, and no computer built so far can take a mix apart quickly.",
    meet: [
      ["The padlock in your browser", "Your phone and the site do this when they open a secure connection. It costs one trip there and back."],
      ["Messaging apps", "Signal and WhatsApp repeat the exchange as a chat goes on, so a key stolen today does not open tomorrow's messages."],
      ["Quantum computers", "A big enough one could take today's mixes apart. Many browsers and sites already add a second kind of mix that should hold up against it."],
    ],
    number: ["1976", "The year Whitfield Diffie and Martin Hellman published the idea. British code makers had found it a little earlier and kept it quiet until 1997."],
    wrong: ["To share a secret, you first need a secret way to send it.", "That was true for thousands of years. With a mix that is easy to make and hard to undo, two strangers can do it in front of anyone who only watches."],
    about: { name: "Key exchange", wiki: "https://en.wikipedia.org/wiki/Key_exchange" }, see: ["internet/encryption", "internet/certificate", "computing/public-key"],
  },
};
const NAMES = ["pink", "red", "orange", "lime", "green", "teal", "blue", "dark blue", "violet", "purple"], told = (v, whose) => `${whose} secret color is ${NAMES[mod(Math.round(v), 10)]}. Your two keys are the same, and the strangers' key is cut differently`;
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
/** The five cuts of a key made from what is in the jar. As a tray turns, the cuts slide from one color's to the next. */
function blend(s, strangers) {
  const base = [YELLOW(look), PAINTS[PINK], PAINTS[BLUE]], of = (m, t) => cutFrom(stir([[base[0], strangers ? 2 : 1], [PAINTS[mod(m, 10)], 1], [PAINTS[mod(t, 10)], 1]]), stir([[base[0], 1], [base[1], 1], [base[2], 1]]), KEY);
  const ease = (v) => { const i = Math.floor(v); return [i, smooth((v - i - 0.35) / 0.3)]; }, [m, fm] = ease(s.mine), [t, ft] = ease(s.theirs), mixed = (a, b, f) => a.map((v, i) => lerp(v, b[i], f));
  return mixed(mixed(of(m, t), of(m + 1, t), fm), mixed(of(m, t + 1), of(m + 1, t + 1), fm), ft);
}
/** The edge of your own key, drawn over the strangers' one, so that every tooth that is wrong shows. The numbers are those of key() in parts.mjs. */
function outline(w, look, [x, y], k, cuts, drawn) {
  const pts = [[78, -9], [84, -11], ...cuts.flatMap((n, i) => [[88.5 + 13 * i, (n * 17) / 25 - 28], [99 + 13 * i, (n * 17) / 25 - 28]]), [154, -9]].map(([a, b]) => [x + a * k, y - b * k]);
  w.paint(hover(w, [x, y], 170), () => w.g.line(upto(pts, drawn), { stroke: look.edge, thick: 4.6 * k, join: "round", alpha: 0.55 }).line(upto(pts, drawn), { stroke: look.flash, thick: 2.2 * k, join: "round" }), { layer: 2 });
}
/** The paint in the well nearest the pointer, sliding quickly from one to the next. */
function paint(v) { const i = Math.floor(v), f = smooth((v - i - 0.35) / 0.3); return mix(PAINTS[mod(i, 10)], PAINTS[mod(i + 1, 10)], f); }
/** A tin that comes to a jar, tips, pours and goes away again. It lifts off its place on the floor (rest), or comes in from off the page (from: how far to the side). times: comes, is there, paint leaves the lip, lands, stops leaving, stops landing, stands up straight, is gone. */
function pouring(w, look, { over, rest, from, dir, color, skin, d, times: [t0, t1, t2, t3, t4, t5, t6, t7], level }) {
  const near = part(d, t0, t1) * (1 - part(d, t6 - 0.08, t7)); if (!rest && near <= 0) return;
  const mouth = [over[0], over[1], JAR.h + 58], o = lip([0, 0, 0], dir), there = mouth.map((v, i) => v - o[i]), tip = phase(d, t1 - 0.1, t2 + 0.02) * (1 - phase(d, t5 - 0.02, t6)), aside = smooth((near - 0.2) / 0.8), up = smooth(near * 1.5);
  const at = rest ? [lerp(rest[0], there[0], aside), lerp(rest[1], there[1], aside), lerp(0, there[2], up)] : slide(there, [from * (1 - smooth(near)), 0]);
  tin(w, look, { at, color, case: skin, tip, dir, layer: 1, shadow: rest ? 1 - up : 0 });
  if (d > t2 && d < t5 + 0.05) pour(w, look, { from: lip(at, dir, 1, tip), to: [over[0], over[1], JAR.foot + 5 + level * JAR.part], color, head: part(d, t2, t3), tail: part(d, t4, t5), splash: phase(d, t3, t3 + 0.05) * (1 - phase(d, t5 - 0.01, t5 + 0.04)) });
}
const turnOf = (i, v) => (i ? 200 : 20) - v * 36;
const knob = (env, i, v) => { const L = env.tall ? TALL : WIDE, c = F(...L.wells[i]), a = rad(turnOf(i, v) + 90); return flat.p([c[0] + (L.wr + 8) * Math.cos(a), c[1] + (L.wr + 8) * Math.sin(a), 14]); };
/** A round tray of ten paints. Turn it by the knob, and a brass pointer on the floor shows which paint is yours. */
function tray(w, look, at, v, i, r) {
  const base = turnOf(i, v), put = (deg, q) => [at[0] + q * Math.cos(rad(deg)), at[1] + q * Math.sin(rad(deg)), 0], D = w.depth(at);
  w.shadow([at[0] + 8, at[1] - 8, 0], r * 1.5, r * 1.5, 0.5); w.cylinder({ at, r, h: 12, color: look.paper, gloss: 0.2, depth: D });
  w.decal([at[0], at[1], 12], [1, 0, 0], [0, -1, 0], (g) => { PAINTS.forEach((c, n) => { const a = rad(base + n * 36), p = [r * 0.72 * Math.cos(a), -r * 0.72 * Math.sin(a)]; g.circle(p, r * 0.19, { fill: c, stroke: look.edge, width: 0.9 }).arc(p, r * 0.13, 3.4, 4.7, { stroke: look.paper, thick: 2, alpha: 0.6 }); }); g.circle([0, 0], r * 0.34, { stroke: shade(look.paper, -0.3), width: 1 }); }, { nudge: D - 1 - w.depth([at[0], at[1], 12]) });
  const aim = i ? 200 : 20, tip = put(aim, r + 5), side = (o) => add3(put(aim, r + 27), [-Math.sin(rad(aim)) * o, Math.cos(rad(aim)) * o, 0]); w.extrude({ shape: [tip, side(12), side(-12)].map((p) => p.slice(0, 2)), h: 9, color: look.brass, gloss: 0.4 });
  const q = put(base + 90, r + 8); w.cylinder({ at: [q[0], q[1], 4], r: 10, h: 12, color: look.brass, gloss: 0.5, n: 28 });
}
