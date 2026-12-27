// A row of five cards whose letters are laid in two-sided tiles, and a brass shutter with a door for every tile. The key says which doors open, and the tiles behind them turn over.
import { add3, shade, space, turned as turned3 } from "../../engine/solid.mjs";
import { along, clamp, hash, length, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { alpha as see } from "../../engine/color.mjs";
import look from "./look.mjs";
import { KEY, MESSAGE, VIEW, cable, card, facing, floor, heading, hover, key, link, port, stand, stop } from "./parts.mjs";
import { HOME, KK, LETTER, TILES, bench, doors, placeOf, plane, shutter, shutterKey, tileCard, wall, wave } from "./_encryption.mjs";

const flat = space({ look: { ink: "#000", edge: "#000" } }, VIEW), F = (x, y) => floor(flat, [x, y]), TILT = [["x", -24], ["y", -18], ["z", 5]], GUESS = "tulip", TOOTH = 2, RIGHT = KEY.charCodeAt(TOOTH) - 97, WRONG = 14, GAP = 168;
// two worlds: a wide one for a wide screen, a tall one for a phone. In each: your bench, your friend's, the road between them, and off the road the strangers' pile of copies, their bench and their wall of keys. big is the key of the last screen
const WIDE = { side: 0, you: [0, 0], friend: [2140, 60], road: [[330, 20], [660, 260], [1010, 420], [1390, 270], [1880, 160]], bends: [0.05, 0.06, -0.06, -0.05], pile: [1235, 530], den: [1250, 832], wall: { at: [2012, 660], cols: 19, rows: 7, right: [5, 3], from: [420, 0] }, big: { at: [1600, 243], k: 4.4, turn: 0 } };
const TALL = { side: 1, you: [0, 0], friend: [0, 1930], road: [[10, 440], [100, 700], [-92, 985], [118, 1270], [20, 1640]], bends: [-0.06, 0.08, -0.08, 0.12], pile: [-118, 1168], den: [-420, 985], wall: { at: [-396, 1650], cols: 17, rows: 9, right: [8, 4], from: [0, 160] }, big: { at: [150, 2400], k: 4.2, turn: 90 } };
for (const L of [WIDE, TALL]) { L.cables = L.road.slice(1).map((p, i) => cable(F(...L.road[i]), F(...p), L.bends[i])); L.path = L.cables.flat(); L.long = length(L.path); L.stop2 = length(L.cables.slice(0, 2).flat()); }
// what each shutter does, and when: yours, your friend's, and the one the strangers have
const YOURS = { in: [2.1, 2.5], key: [2.42, 2.74], open: [2.68, 2.98], turn: [[3.4, 4.3, 4, 0.56], [4.44, 4.53], [4.6, 4.68], [4.75, 4.83], [4.9, 5.08]], slide: [[4.33, 4.44], [4.53, 4.6], [4.68, 4.75], [4.83, 4.9], [5.1, 5.28]] };
const THEIRS = { in: [8.28, 8.46], key: [8.42, 8.56], open: [8.54, 8.64], turn: [[8.64, 8.72], [8.78, 8.86], [8.92, 9.14], [9.26, 9.38], [9.5, 9.62]], slide: [[8.72, 8.78], [8.86, 8.92], [9.16, 9.26], [9.38, 9.5], [9.62, 9.9]] };
const GUESSED = { in: [6.42, 6.58], key: [6.53, 6.68], open: [6.66, 6.76], turn: [[6.76, 6.87]], slide: [[6.87, 6.99]] };
const leave = (i) => 5.06 + i * 0.05 + (i === 4 ? 0.05 : 0), reach = (i) => 8.05 + i * 0.05;

export default {
  ask: "How can strangers carry a message they cannot read?",
  opening: { d: 0, tooth: RIGHT },
  frame: [560, 90, 960, 500], tall: [-215, 620, 430, 740],
  title: { set: { d: 0.45 }, at: "tl", frame: [1850, -147, 520, 340], tall: [-120, 1555, 270, 420], room: [0.12, 0.13, 1, 1], tallRoom: [0.04, 0.24, 0.98, 0.9] },
  beats: [
    { say: "Your message passes through machines that belong to strangers. Any of them can turn a card over and read it.", at: "bl", room: [0, 0, 1, 1], set: { d: 1 }, frame: [606, 84, 700, 437], tall: [-215, 620, 430, 740] },
    { say: "So many message apps scramble it before it leaves your phone. The h is made of small tiles, coral on one side and cream on the other.", at: "l", set: { d: 2 }, frame: [-300, -110, 264, 238], tall: [-75, -330, 150, 190] },
    { say: "A brass shutter slides over it, with a door for every tile. Push in the key, and about half of the doors open. The teeth decide which ones.", at: "l", set: { d: 3 }, frame: [-300, -205, 300, 320], tall: [-100, -355, 285, 330] },
    { say: "Every tile behind an open door turns over.", at: "l", set: { d: 4 }, frame: [-297, -65, 110, 100], tall: [-42, -330, 84, 115] },
    { say: "The shutter counts the cards, and with each number the key opens other doors. The two l's come out different, and nobody can tell that they were the same letter.", at: "bl", set: { d: 5 }, frame: [-60, -212, 350, 345], tall: [-100, -150, 290, 480] },
    { say: "Now the message is encrypted, and strangers may carry it. They can copy it and keep it for years. They still see where it is going, but not what it says.", at: "l", set: { d: 6 }, frame: [880, 190, 420, 380], tall: [-190, 790, 390, 420] },
    { say: "They can own the same shutter, too. But a key they guessed opens other doors, so other tiles turn, and the card is as scrambled as before.", at: "r", set: { d: 7 }, frame: [1150, 612, 300, 330], tall: [-522, 800, 300, 360] },
    { say: "All that is left is to try every key. This small kind can be cut in 12 million ways. The kind in your phone can be cut in more ways than there are atoms in everyone alive.", at: "l", set: { d: 8 }, frame: [1738, 522.5, 290, 260], tall: [-541, 1455, 290, 390] },
    { say: "Your friend has the same key. A tile that turns twice is back where it began.", size: "l", at: "l", set: { d: 9 }, frame: [1843, -170, 400, 360], tall: [-120, 1700, 300, 400] },
    { say: "Strangers carried every tile of your message. Only the key says which ones to turn, and the key never went along the cable.", at: "bl", set: { d: 10 }, frame: [1812, -170, 730, 390], tall: [-150, 1560, 340, 700] },
  ],
  play: { say: "One tooth of this key is wrong, and that spoils all five cards. Slide it until the word comes back. Being close does not help.", at: "br", set: { d: 11, tooth: WRONG }, frame: [1702, -114, 850, 484], tall: [-120, 1570, 400, 690] },
  handles: [{ key: "tooth", min: 0, max: 25, step: 1, glide: true, label: "How deep the third tooth is cut, from a to z", from: 11, value: (s) => { const v = Math.round(s.tooth), c = String.fromCharCode(97 + v); return v === RIGHT ? `Cut to ${c}. All five cards are clear, and they say hello.` : `Cut to ${c}. All five cards are still scrambled.`; }, at: (s, env) => { const B = (env.tall ? TALL : WIDE).big, a = (B.turn * Math.PI) / 180, x = 119.75 * B.k, y = (28 - 0.68 * s.tooth) * B.k; return [B.at[0] + x * Math.cos(a) + y * Math.sin(a), B.at[1] - x * Math.sin(a) + y * Math.cos(a)]; } }],
  thumb: 0, strip: [2, 4, 6, 9],
  draw(g, s, env) {
    const { look, tall, view } = env, { d } = s, L = tall ? TALL : WIDE, { side } = L, w = space(g, VIEW), near = ([x, y], rx, ry = rx) => x + rx > view[0] && x - rx < view[2] && y + ry > view[1] && y - ry < view[3], reachOf = side ? [230, 560] : [460, 280];
    // one bench: laid(i, turns) puts a card on it, if the reader can see that place
    const at = (home, color, o = {}) => { const q = plane(w, hover(w, home, 0), TILT); bench(q, look, { side, color, layer: 5, ...o }); return { q, laid: (i, turns, card) => { const p = q.p(...placeOf(side, i), 6); if (near(w.p(p), 80, 90)) tileCard(w, look, { at: p, tilt: TILT, bits: LETTER[MESSAGE[i]], turns: turns(), n: i + 1, seed: i, layer: 6, ...card }); } }; };
    if (near(L.road[2], side ? 330 : 1000, side ? 1000 : 420)) road(w, look, L, d);
    // your end: the letters go in, noise comes out
    if (near(L.you, ...reachOf)) { const { q, laid } = at(L.you, look.navy, { tags: MESSAGE }), run = shutterAt(d, YOURS, side); for (let i = 0; i < 5; i++) if (d < leave(i)) laid(i, () => turned(i, (j) => wave(run.on[i], j, side), d > 1.55 && d < 2.12 && i === 0 ? peek(d) : null)); if (d > 2.05 && d < 8) cover(q, look, run, side, look.navy); }
    for (let i = 0; i < 5; i++) if (d >= leave(i) && d < 8.4) travel(w, look, L, i, d);
    // the strangers: a pile of copies, a bench with one place, a wall of keys
    if (near(L.den, 360, 420) && d > 5.2 && d < 8) {
      const { q, laid } = at(L.den, look.sky, { tags: "2", from: 2, to: 3.1 }), run = shutterAt(d, GUESSED, side, { word: GUESS, first: 2, last: 2, home: 3.1, nth: () => 2, keep: true }), wrong = doors(GUESS, 2);
      if (d > 6.4) laid(2, () => Float32Array.from(doors(KEY, 2), (b, j) => b + wrong[j] * wave(run.on[0], j, side)), { bits: LETTER.e, n: 2, seed: 1, color: look.sky }); if (d > 6) cover(q, look, run, side, look.sky, { word: GUESS, color: look.sky });
    }
    if (d > 5.74 && d <= 6.4) copy(w, look, L, d);
    const c = L.wall.at.map((v, k) => v + L.wall.from[k] * (1 - phase(d, 7, 7.6))); if (near(c, 460, 460) && d > 7 && d < 9) wall(plane(w, hover(w, c, 0), [["x", -10], ["y", -10], ["z", 3]]), look, { ...L.wall, word: KEY, sway: 9 * (1 - phase(d, 7.4, 8)) * Math.cos((d - 8) * 14), layer: 5 });
    // your friend's end: the same doors, the same tiles, the letters again
    if (near(L.friend, ...reachOf) || d > 10) {
      const e = d < 1.5 ? 9 : d, { q, laid } = at(L.friend, look.mint), run = shutterAt(e, THEIRS, side), v = toothAt(s), a = Math.floor(v), f = v - a;
      for (let i = 0; i < 5; i++) if (e >= reach(i) + 0.26) laid(i, () => { if (e < 9.95) return turned(i, (j) => 1 + wave(run.on[i], j, side)); const A = doors(cutTo(a), i + 1), B = doors(cutTo(Math.min(25, a + 1)), i + 1); return Float32Array.from(doors(KEY, i + 1), (b, j) => b + lerp(A[j], B[j], wave(f, j, side))); });
      if (e > 8.2) cover(q, look, run, side, look.mint, { bare: e > 10.02 });
      if (d > 10) bigKey(w, q, look, L, s, side);
    }
    w.done();
  },
  notes: {
    answer: "Many message apps scramble the message before it leaves your phone, which is called encryption. A key decides which small parts are flipped, about half of them, in no order anyone can see. Strangers carry every part but can't tell which to flip back. Your friend's phone has the same key, flips the same parts again, and the message is whole.",
    meet: [
      ["A phone that erases itself", "Everything stored on your phone is scrambled. To wipe it, the phone throws away the key. What stays on the chip is noise that nobody can turn back into photos."],
      ["The hotline between Washington and Moscow", "From 1963 its messages were scrambled with paper tapes of random holes, each tape as long as the message and used only once. A code like that can't be broken, however long you try."],
      ["Wi-Fi at home", "Your neighbors' phones can pick up the radio waves your router sends. The password helps make a key, and without it those waves are noise."],
    ],
    number: ["1 in 2", "The share of tiles that turn over. If it were 1 in 10, you could still read the letter. At 9 in 10 you could read it too, with its colors swapped. Half is the one amount that hides the letter."],
    wrong: ["A code is safe as long as nobody knows how it works.", "Phones use recipes that anyone can look up, and experts have tried to break them in public for many years. The doors on this page follow one of them, called ChaCha20. The key is the only secret, and each conversation gets a new one."],
    about: { name: "Encryption", wiki: "https://en.wikipedia.org/wiki/Encryption" }, see: ["internet/key-exchange", "computing/public-key", "computing/bit", "internet/hash"],
  },
};
const cutTo = (v) => KEY.slice(0, TOOTH) + String.fromCharCode(97 + v) + KEY.slice(TOOTH + 1);
/** How often each tile of card i has been turned: times(j) if there is a door open for it, never if not. more: turns to add, one for each tile. */
const turned = (i, times, more) => Float32Array.from(doors(KEY, i + 1), (b, j) => (b ? times(j) : 0) + (more ? more[j] : 0));
/** The two lowest rows of the h turn over and back, one tile after another, to show that they have two sides. */
const peek = (d) => Float32Array.from({ length: TILES }, (_, j) => (j < TILES - 30 ? 0 : smooth(1.5 * phase(d, 1.6, 2) * (1 - phase(d, 2, 2.1)) - 0.13 * (j % 15) - 0.1 * ((j / 15) & 1))));

/** Where a shutter is on its bench at time d, how far its key is in, which doors stand open, which cards are done and the number it shows. first and last are the places it covers, home is where it waits. */
function shutterAt(d, T, side, { word = KEY, first = 0, last = 4, home = HOME, nth = (i) => i + 1, keep } = {}) {
  const on = T.turn.map(([a, b, m, u]) => (m == null ? part(d, a, b) : d < m ? u * part(d, a, m) : lerp(u, 1, part(d, m, b)))), go = T.slide.map((t) => part(d, ...t)), k = go.findLastIndex((u) => u > 0), u = k < 0 ? 0 : go[k], end = k === last - first, start = part(d, ...T.open), now = nth(first + Math.max(0, k)), A = doors(word, now), B = k < 0 || (end && keep) ? A : end ? new Uint8Array(TILES) : doors(word, nth(first + k + 1));
  return { on, pos: lerp(home, first, phase(d, ...T.in)) + go.reduce((a, u, i) => a + smooth(u) * (i === last - first ? home - last : 1), 0), count: k < 0 || end ? now : now + smooth(u), lift: 1 - phase(d, ...T.key), open: Float32Array.from(A, (a, j) => (k < 0 ? a * wave(start, j, side) : lerp(a, B[j], wave(u, j, side)))) };
}
/** The shutter and its key, on the bench. bare: the key has been taken out. */
function cover(q, look, run, side, color, { word = KEY, color: metal, bare } = {}) {
  const [u, v] = placeOf(side, run.pos); shutter(q, look, { u, v, side, color, open: run.open, count: run.count, layer: 7 });
  if (!bare && run.lift < 1) shutterKey(q, look, { u, v, side, lift: 5 * run.lift, word, color: metal, layer: 7 });
}

/** The cable, the strangers' stops, and what they do with a card. */
function road(w, look, L, d) {
  L.cables.forEach((c, i) => link(w, look, { points: c, trim: [i ? 75 : 0, i < 3 ? 75 : 0] }));
  for (const i of [1, 2, 3]) { const at = F(...L.road[i]); stop(w, look, { at, ports: [port(L.cables[i - 1], true), port(L.cables[i])], point: heading(at, L.cables[i][3]) }); }
  const f = F(...L.pile); if (d > 4) w.shadow(f, 88, 88, 0.6); if (d > 4) range(6, (j) => card(w, look, { at: [f[0], f[1], 6 + 12.2 * j], turn: 1, letter: "", tilt: flatOn(j), color: look.sky, layer: 3 }));
  if (d < 2) { const lead = L.stop2 + (d < 1 ? -170 * (1 - smooth(d)) : 1500 * (d - 1) ** 2); for (let i = 0; i < 5; i++) { const s = lead + (1 - i) * GAP, turn = i === 1 ? phase(d, 0.62, 0.95) * (1 - phase(d, 1.06, 1.3)) : 0; if (s <= 0 || s >= L.long) continue; const { foot, at } = spot(w, L, s, 34 * turn); w.shadow(foot, 64, 42, 0.55); tileCard(w, look, { at, n: i + 1, turn, bits: LETTER[MESSAGE[i]], seed: i, layer: 3 }); } }
}
/** The place on the road after s of cable: the point on the floor, and the middle of a card held above it, higher over a stop. */
function spot(w, L, s, up = 0) { const p = along(L.path, clamp(s / L.long)).p, m = Math.min(...[1, 2, 3].map((k) => { const q = F(...L.road[k]); return Math.hypot(q[0] - p[0], q[1] - p[1]); })), z = 12 + 24 * smooth(1.5 - m / 60) + up; return { foot: [p[0], p[1], 0], at: stand(w, [p[0], p[1], z], 62) }; }
const leadAt = (L, d) => (d < 6 ? lerp(-260, L.stop2, 1 - (1 - part(d, 5.1, 6)) ** 2) : lerp(L.stop2, L.long + 4 * GAP, smooth(part(d, 6, 8)))), blend = (a, b, t) => a.map((v, k) => lerp(v, b[k], t));
/** A scrambled card on its way: off your bench, along the cable, onto your friend's. */
function travel(w, look, L, i, d) {
  const off = smooth(part(d, leave(i), leave(i) + 0.32)), on = smooth(part(d, reach(i), reach(i) + 0.26)), over = i === 1 ? phase(d, 5.6, 5.76) * (1 - phase(d, 6.08, 6.3)) : 0, home = on > 0 ? L.friend : L.you, t = on > 0 ? on : 1 - off;
  const { foot, at } = spot(w, L, clamp(leadAt(L, d) + (1 - i) * GAP, L.side ? 165 : 1, L.long - 1), 34 * over), q = plane(w, hover(w, home, 0), TILT), P = q.p(...placeOf(L.side, i), 6 + 160 * Math.sin(t * Math.PI));
  if (t < 0.02) w.shadow(foot, 64, 42, 0.55);
  tileCard(w, look, { at: blend(at, P, t), n: i + 1, turn: Math.max(over, smooth((t - 0.3) / 0.6)), tilt: TILT.map(([a, v]) => [a, v * t]), bits: LETTER[MESSAGE[i]], turns: turned(i, () => 1), seed: i, layer: t > 0.02 ? 8 : 3 });
}
const flatOn = (j) => [["z", (hash(j, 3) - 0.5) * 30], ["x", -44]];
/** The strangers' copy of card 2: it comes off the card, lands on the pile, and later goes to their bench. */
function copy(w, look, L, d) {
  const down = phase(d, 5.76, 5.96), up = phase(d, 6.04, 6.4), f = F(...L.pile), top = [f[0], f[1], 6 + 12.2 * 6], from = spot(w, L, L.stop2, 34).at, P = plane(w, hover(w, L.den, 0), TILT).p(0, 0, 6), lift = (t, h) => h * Math.sin(Math.PI * t), at = up > 0 ? blend(top, P, up) : blend(from, top, down);
  tileCard(w, look, { at: [at[0], at[1], at[2] + lift(up, 120) + lift(down, 46)], n: 2, turn: 1, tilt: [...flatOn(6).map(([a, v]) => [a, v * down * (1 - up)]), ...TILT.map(([a, v]) => [a, v * up])], color: look.sky, bits: LETTER.e, turns: turned(1, () => 1), seed: 1, layer: up > 0 ? 8 : 3 });
}
/** The tooth is cut wrong only once the key is out where the reader can see it. */
const toothAt = (s) => (s.d < 11 ? lerp(RIGHT, s.tooth, phase(s.d, 10.7, 11)) : s.tooth);
/** The key in the reader's hand: it is drawn out of the lock, turns and comes close. Its letters are cut into it, one over each tooth. */
function bigKey(w, q, look, L, s, side) {
  const out = phase(s.d, 10.02, 10.3), t = phase(s.d, 10.22, 10.8), [u, v] = placeOf(side, HOME), far = 101 + 90 * out, a = side ? q.p(u + 55 + far, v, 27.5) : q.p(u, v + 66 + far, 27.5), b = hover(w, L.big.at, 300), tooth = toothAt(s), cuts = [...KEY].map((c, i) => (i === TOOTH ? tooth : c.charCodeAt(0) - 97));
  const at = blend(a, b, t), k = lerp(KK, L.big.k, t), tilt = [["z", lerp(side ? 180 : -90, L.big.turn, t)], ...TILT.map(([x, n]) => [x, n * (1 - t)])], T = facing(w, tilt), face = add3(at, turned3([0, 0, 1], T), 4.5 * k);
  key(w, look, { at, k, tilt, word: cuts.map((n) => ({ charCodeAt: () => 97 + n })), layer: 9, shadow: t > 0.02 });
  w.decal(face, turned3([1, 0, 0], T), turned3([0, -1, 0], T), (g) => g.with({ scale: k }, () => { if (t > 0.02) polish(g, look, cuts, t); cuts.forEach((n, i) => { const c = String.fromCharCode(97 + Math.round(n)), p = [93.75 + 13 * i, 9.6], o = { italic: true, weight: 600, base: "alphabetic" }; g.type(c, [p[0] + 0.3, p[1] + 0.4], 11, { ...o, fill: shade(look.brass, 0.55) }).type(c, p, 11, { ...o, fill: shade(look.brass, -0.62) }); }); }), { layer: 9.5 });
}
/** Close up, the key is polished metal: light on its upper left edges, dark along the lower ones, and a sheen across the ring and the blade. The outline is the one key() cuts. */
function polish(g, look, cuts, k) {
  const deep = cuts.map((n) => 6 + (n / 25) * 17), a0 = Math.asin(9 / 40), ring = Array.from({ length: 41 }, (_, i) => { const a = lerp(a0, 2 * Math.PI - a0, i / 40); return [40 * Math.cos(a), 40 * Math.sin(a)]; });
  const teeth = deep.map((c, i) => [86 + i * 13, -34 + deep[i]]).flatMap(([x, y]) => [[x + 2.5, y], [x + 13, y]]), shape = [...ring, [80, -9], [84, -11], ...teeth, [154, -9], [162, -4], [162, 4], [156, 9]].map(([x, y]) => [x, -y]), hole = Array.from({ length: 49 }, (_, i) => [-3 + 23 * Math.cos((i / 24) * Math.PI), 23 * Math.sin((i / 24) * Math.PI)]);
  g.with({ clip: shape, alpha: k }, () => {
    g.poly([shape, hole], { rule: "evenodd", fill: g.linear([-26, -34], [22, 40], [[0, see(look.paper, 0.5)], [0.3, see(look.paper, 0)], [0.44, see(look.paper, 0.3)], [0.56, see(look.paper, 0)], [1, see(shade(look.brass, -0.7), 0.42)]]) });
    g.poly([[39, -9.4], [163, -9.4], [163, 34], [78, 34], [78, 10], [39, 9.4], [39.8, 4], [40, 0], [39.8, -4]], { fill: g.linear([0, -9], [0, 32], [[0, see(look.paper, 0.42)], [0.13, see(look.paper, 0.06)], [0.3, see(shade(look.brass, -0.7), 0)], [1, see(shade(look.brass, -0.7), 0.42)]]) });
    for (const [d, c, a] of [[0.75, look.paper, 0.75], [-0.75, shade(look.brass, -0.72), 0.6]]) g.poly(shape.map(([x, y]) => [x + d, y + d]), { stroke: c, thick: 1.1, alpha: a }).arc([-3, 0], 23.6, (d > 0 ? -0.25 : 0.75) * Math.PI, (d > 0 ? 0.75 : 1.75) * Math.PI, { stroke: c, thick: 1.1, alpha: a * 0.8 });
  });
}
