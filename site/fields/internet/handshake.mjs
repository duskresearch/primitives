// Two phones on two coasts. Each picks a number, sends it out and waits for it to come home. A card carries the numbers along a zigzag:
// s.p is how far the talk has got: 0 to 1 the first card crosses, 1 to 2 the answer comes back, 2 to 3 the third card crosses.
import { space } from "../../engine/solid.mjs";
import { P, add, along, clamp, dist, lerp, mod, part, phase, polar, rad, range, smooth, sub, unit } from "../../engine/math.mjs";
import { add3, turned } from "../../engine/solid.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { MESSAGE, VIEW, card, facing, hover, phone, shadows } from "./parts.mjs";

const YOURS = 20, FRIENDS = 75, OLD = 12, KNOWN = 0.86; // a number is read when its card is this far across
// where the card turns around: four points, three crossings. Side by side on a wide screen, above each other on a phone
const WIDE = { a: [-442, 6], b: [442, 6], path: [[-286, -150], [286, -50], [-286, 50], [286, 150]] }, TALL = { a: [0, 408], b: [0, -408], path: [[-112, 146], [-37, -146], [37, 146], [112, -146]] };
/** The last button: the first card is lost on its way. Its phone waits a second, sends it again, and this time all three get across. p: how far the talk has got, gone: how far the lost card has drifted, back: how much of its tape is still out, wait: how much of the second has passed. */
function lose(s, env) {
  const t = (env.hands && env.since?.lose) ?? Infinity; if (t === false || !(t < 60)) return { p: s.p };
  if (t < 0.6) return { p: s.p * (1 - phase(t, 0, 0.6)) };
  if (t < 1.9) return { p: 0.52 * phase(t, 0.7, 1.9) };
  if (t < 4) return { p: 0.52, gone: phase(t, 1.9, 3.2), back: 0.52 * (1 - phase(t, 2.1, 2.8)), wait: part(t, 2.8, 3.8), fade: phase(t, 3.8, 4) };
  const a = (t - 4) / 1.3, k = Math.min(2, Math.floor(a)); return { p: Math.min(2.98, k + smooth(part(a - k, 0, 1))), sent: 1 };
}
const place = (tall) => (tall ? TALL : WIDE), lane = (L, i, u, off = 0) => { const p = P(L.path[i], L.path[i + 1], u); return L === TALL ? [p[0] + off, p[1]] : [p[0], p[1] + off]; };
const rr = (W, H, r, n = 6) => { const x = W / 2, y = H / 2; return [[x - r, y - r, 0], [r - x, y - r, 90], [r - x, r - y, 180], [x - r, r - y, 270]].flatMap(([a, b, d]) => range(n + 1, (i) => polar(r, rad(d + (90 * i) / n), [a, b]))); };

export default {
  ask: "Why does it take three messages to start a conversation?",
  live: true, still: 0.8, thumb: 5, strip: [2, 5, 7, 9],
  opening: { p: 0, all: 0, split: 0, stale: 0, msg: 0 }, // all: the three cards are laid out on their tapes. split: the green one is two. stale: an old card turns up. msg: the message goes
  frame: [-580, -265, 1160, 530], tall: [-200, -310, 400, 620],
  title: { set: { p: 3, all: 1 }, frame: [-575, -262, 1150, 577], tall: [-190, -330, 380, 640], room: [0.1, 0.1, 0.99, 0.81] },
  beats: [
    { say: "Two phones, with an ocean in between. Neither one can see whether the other is there and listening." },
    { say: "So your phone picks a number, 20, and sends it out.", at: "r", set: { p: 0.16 }, frame: [-520, -250, 400, 330], tall: [-160, -30, 300, 400] },
    { say: "The card gets there. Your phone can't see that, so its screen stays dark. It waits for 20 to come home.", set: { p: 0.93 }, frame: [-580, -265, 1160, 530], tall: [-200, -310, 400, 620] },
    { say: "A card from some earlier conversation turns up late. It says 12, so your phone throws it away. That is why every conversation gets a new number.", at: "bl", set: { p: 0.93, stale: 1 }, frame: [-560, -250, 760, 500], tall: [-200, -90, 400, 430] },
    { say: "Then the answer comes. It says that 20 arrived. It also carries a number that your friend's phone picked, 75.", at: "l", set: { p: 1.42 }, frame: [-50, -92, 200, 176], tall: [-95, -110, 190, 240] },
    { say: "Your number came home. That proves your cards get there, and your friend's cards get back.", size: "l", at: "r", room: [0, 0, 1, 1], set: { p: 1.92 }, frame: [-598, -154, 880, 550], tall: [-200, -310, 400, 620] },
    { say: "Your friend's phone still needs the same proof. A third card takes 75 home, and the second screen lights.", at: "r", set: { p: 2.93 }, frame: [138, -170, 540, 440], tall: [-200, -330, 400, 480] },
    { say: "Both sides are sure, so the message can go. Its pieces are numbered on from 20.", set: { p: 3, msg: 1 }, frame: [-580, -265, 1160, 530], tall: [-200, -310, 400, 620] },
    { say: "Two numbers had to go out, and two had to come home. That is four jobs. The green card did two of them on one trip, so three cards were enough.", set: { p: 3, all: 1, split: 1 } },
  ],
  play: { say: "Carry the card until both screens light. Then lose the first one on its way, and wait a second.", set: { p: 0.27, all: 0, split: 0 } },
  handles: [{ key: "p", min: 0.1, max: 2.98, label: "How far the three cards have got", from: 10, value: ({ p }) => { const n = Math.floor(p), far = Math.round(100 * (p - n)); return ["The first card takes 20 across. Both screens are dark", "20 has arrived, and the answer brings it back with 75. " + (p < 1 + KNOWN ? "Both screens are still dark" : "Your screen lights"), p < 2 + KNOWN ? "Your screen is lit. The third card takes 75 home" : "75 is home, and both screens are lit"][Math.min(2, n)] + `. This card is ${far} percent of the way.`; }, at: (s, env) => { const { p, gone } = lose(s, env), L = place(env.tall), i = Math.min(2, Math.floor(p)); return gone > 0.02 ? [0, 9999] : add(lane(L, i, p - i), env.tall ? [50, 0] : [0, 74 + 10 * part(env.px, 1.6, 2.4)]); } }],
  buttons: [{ name: "lose", label: "Lose the first card", from: 10, lasts: 8, set: { p: 2.98 }, says: "The first card was lost. After a second your phone sent the same card again, and then all three got across. Both screens are lit." }], // you hold the card by an edge the tape leaves free, so the number shows
  draw(g, s0, env) {
    const run = lose(s0, env), s = { ...s0, p: run.p }, { look, view, t, tall } = env, train = mod(t * 0.13 + 0.49, 1.95) + (1 - s.msg) * (s.all > 0 ? 2 : -2), word = MESSAGE.slice(0, s.msg > 0.01 ? clamp(Math.floor((train - 0.93) / 0.2) + 1, 0, 5) : 0), L = place(tall), w = space(g, VIEW), k0 = tall ? 0.86 : 1.16;
    sea(g, look, view, tall);
    // ---- the two phones. A screen lights when its own number has come home
    const home = phase(s.p, 1 + KNOWN, 1.92), theirs = phase(s.p, 2 + KNOWN, 2.92), heard = phase(s.p, KNOWN, 0.92), T = tall ? [0, 0] : [15, -15];
    for (const [at, color, side, own, lit, other, has, far] of [[L.a, look.navy, 0, YOURS, home, FRIENDS, home, -1], [L.b, look.mint, 1, FRIENDS, theirs, YOURS, heard, 1]]) {
      const c = hover(w, at, 0), tilt = [["x", -3], ["y", T[side]], ["z", tall ? 0 : side ? 2 : -2]];
      shadows(w, look, [{ at: c, tilt, k: 1.6, outline: rr(240, 480, 34) }], -0.5);
      if (lit > 0.01) w.paint(c, () => g.glow(at, 460, look.flash, 0.34 * lit), { layer: -0.4 });
      phone(w, look, { at: c, tilt, color, glow: lit, screen: (q) => screen(q, look, { mine: side ? phase(s.p, 1, 1.08) : run.sent ? 1 : phase(s.p, 0.03, 0.12), wait: side ? 0 : run.wait ?? 0, fade: run.fade ?? 0, word: side ? word : "", come: s.msg > 0.01 ? phase(train, 0.8, 0.94) : 0, msg: side * s.msg, side, own, lit, other, has, tall, y: tall ? 132 * far : 0 }) });
    }
    // ---- the way the cards have come: a tape for each crossing. When the message goes, each phone reels in the tape that leads to it
    for (let i = 0; i < 3; i++) {
      const u = (i ? null : run.back) ?? clamp(s.p - i), from = u * phase(s.msg, 0.1 * i, 0.55 + 0.1 * i); if (u - from < 0.02) continue; const color = i === 1 ? look.mint : look.coral;
      for (const o of i === 1 && s.split > 0.01 ? [-40, 40] : [(i - 1) * 45]) tape(w, look, lane(L, i, from, o * s.split), lane(L, i, u, o * s.split), color, 0.4 + i * 0.1);
    }
    // ---- the cards
    const up = [], put = [], laid = s.all <= 0 ? 0 : s.msg > 0 ? phase(s.all, 0.3, 1) : 1; // laid out, each card waits on its own tape. It slides there out of the phone that has it
    for (let i = 0; i < 3; i++) {
      const u = Math.min(clamp(s.p - i), lerp(1, tall ? 0.5 : [0.27, 0.5, 0.73][i], laid)); if (u < 0.003 || u > 0.997) continue; // edge on, it slips in or out of a phone
      const q = lane(L, i, u, (i - 1) * 45 * s.split), turnIn = 1 - part(u, 0, 0.07), turnOut = part(u, 0.94, 1), k = k0 * lerp(1, tall ? 0.86 : 1, s.all), drift = i ? 0 : run.gone ?? 0, page = [q[0] + drift * (tall ? 300 : 190), q[1] + 3 * Math.sin(t * 1.4 + i * 2) + drift ** 1.4 * (tall ? 60 : 560)], tilt = [["y", 90 * smooth(turnOut) - 90 * smooth(turnIn)], ["z", (i === 1 ? 3 : -3) - 65 * drift]]; if (drift > 0.995) continue; // the sea takes a card that is lost
      if (i === 1 && s.split > 0.01) { for (const sd of [-1, 1]) { const o = tall ? [sd * 40 * s.split, sd * 31 * k * (1 - s.split)] : [sd * 26 * s.split, sd * lerp(31 * k, 40 + 4.5, s.split)]; put.push({ page: add(page, o), k, tilt, color: look.mint, half: true, rows: [sd < 0 ? ["got", YOURS, 0] : ["mine", FRIENDS, 1]] }); } }
      else put.push({ page, k, tilt, color: i === 1 ? look.mint : look.coral, rows: [[["mine is", YOURS, 0]], [["got", YOURS, 0], ["mine", FRIENDS, 1]], [["got", FRIENDS, 1]]][i] });
    }
    // the old card comes in from off the page, is thrown aside, and drifts away once the real answer is on its way
    if (s.stale > 0.001) { const old = s.p > 0.931 ? 1 : s.stale, away = phase(s.p, 0.935, 1.2), u = part(old, 0, 0.62), f = phase(old, 0.5, 1), a = P(tall ? [330, -190] : [190, 460], lane(L, 1, 0.94), smooth(u)), b = tall ? [92, 98] : [-150, 96]; put.push({ page: add(P(a, b, f), tall ? [away * 260, away * 60] : [away * 210, away * 480]), k: k0 * lerp(1, 0.92, f), tilt: [["z", lerp(tall ? 30 : 38, 4, smooth(u)) + lerp(0, tall ? -28 : -32, f) - 50 * away]], color: mix(look.mint, look.navy, 0.42), rows: [["got", OLD, 2]] }); }
    for (const c of put) { const at = hover(w, c.page, 60); up.push({ at, tilt: c.tilt, k: c.k, outline: rr(100 * c.k, (c.half ? 62 : 124) * c.k, 9) }); slip(w, look, { ...c, at }); }
    if (s.msg > 0.01) for (let i = 0; i < 5; i++) { const u = train - i * 0.2, k = k0 * (tall ? 0.66 : 0.92); if (u < 0.003 || u > 0.997) continue; const at = hover(w, lane(L, 2, u), 60 + i * 6), tilt = [["y", 90 * part(u, 0.93, 1) - 90 * (1 - part(u, 0, 0.07))]]; up.push({ at, k, tilt }); card(w, look, { at, n: YOURS + 1 + i, k, tilt, layer: 3 }); }
    shadows(w, look, up, 2);
    w.done();
  },
  notes: {
    answer: "Each side needs proof that its cards arrive and that answers get back. So each side sends out a number and waits for it to come home. That makes two numbers out and two numbers back. The answer and the second question share one card, so three cards do the work of four. This is the three-way handshake of TCP, a set of rules for sending data.",
    meet: [["Opening a web page", "On many sites your browser goes through this before it can ask for anything. With 80 milliseconds between you and the site and back, that is how long you wait first."], ["Radio calls", "Pilots repeat a clearance back to the tower. Hearing their own words again tells the controller that they arrived."], ["Newer sites", "Many large sites now use a faster way, called QUIC. It opens the conversation and agrees on a secret key in the same trip."], ["Hanging up", "Closing works the same way. Each side says it has finished, and waits to hear that the other got it."]],
    number: ["1 second", "How long your phone usually waits for an answer before it sends the first card again. It tries a few times, a second apart, and then waits twice as long each time."],
    wrong: ["A connection is a line held open between two machines.", "No line is held open. Most stops pass each card on and forget it. The box at home often keeps a note of who is talking to whom. The rest of the connection is a few numbers remembered at each end."],
    about: { name: "Handshake (computing)", wiki: "https://en.wikipedia.org/wiki/Handshake_(computing)" }, see: ["internet/packets", "internet/key-exchange", "computing/parity-bit"],
  },
};

/** What a phone shows: its own number, large, and below it the number it has heard from the other side. */
function screen(g, look, { mine, word, come, msg, side, own, lit, other, has, tall, y, wait, fade }) {
  const ink = (who) => (who ? mix(look.mint, shade(look.mint, -0.62), lit) : mix(look.coral, shade(look.coral, -0.12), lit)), low = tall ? [61, y] : [0, 128], big = tall ? [-39, y] : [0, -28];
  g.rect(-108, -228, 216, 456, { fill: look.flash, alpha: 0.5 * lit });
  if (msg > 0.01) { if (come > 0.001) g.with({ at: [0, 420 * (1 - Math.min(msg, come))] }, () => { const c = tall ? [0, y] : [0, -40]; g.rect(c[0] - 92, c[1] - 44, 184, 88, { r: 20, fill: look.coral, stroke: look.edge, width: 1 }).type(word, [c[0] - 74, c[1] + 2], 64, { fill: look.paper, anchor: "left" }); }); if (msg > 0.99) return g; }
  g.with({ at: [0, -430 * msg] }, () => { // the numbers roll up and away, and the message comes up after them
  g.with({ alpha: mine, at: [0, 46 * (1 - mine)] }, () => {
  g.type(String(own), [big[0], big[1]], tall ? 100 : 168, { fill: ink(side) });
  if (!tall) g.type("my number", [0, -128], 25, { fill: mix(look.sky, look.edge, lit), italic: true });
  });
  g.circle(low, tall ? 34 : 46, { stroke: mix(look.sky, look.edge, lit), thick: 2, alpha: 0.75, dash: has > 0.5 ? undefined : [3, 7] });
  if (wait > 0.001) g.arc(low, tall ? 34 : 46, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * wait, { stroke: look.coral, thick: 6, cap: "round", alpha: 1 - fade }); // it counts one second, and sends again
  if (has > 0.02) g.with({ at: low, scale: lerp(0.4, 1, has), alpha: has }, () => g.circle([0, 0], tall ? 34 : 46, { fill: look.paper, stroke: look.edge, width: 1 }).type(String(other), [0, 2], tall ? 42 : 58, { fill: side ? shade(look.coral, -0.12) : shade(look.mint, -0.62) }));
  });
}
/** A card that carries one or two numbers. A number is printed in the color of whoever picked it. */
function slip(w, look, { at, k, tilt, color, rows, half }) {
  if (k < 0.03) return; const T = facing(w, tilt), n = turned([0, 0, 1], T), D = w.depth(at), H = half ? 62 : 124, c = add3(at, n, 5 * k), rim = shade(color, -0.3);
  w.extrude({ at: add3(at, n, -5 * k), turn: T, shape: rr(100 * k, H * k, 9 * k), h: 10 * k, smooth: true, color, side: shade(color, -0.12), gloss: 0.25, depth: D, layer: 3 });
  if (n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2] < 0.03) return;
  w.decal(c, turned([1, 0, 0], T), turned([0, -1, 0], T), (g) => g.with({ scale: k }, () => {
    const two = rows.length === 2, h = two || half ? 48 : 104; if (two) g.line([[-49, 0], [49, 0]], { stroke: rim, thick: 1.2, dash: [4, 4] });
    rows.forEach(([word, num, who], i) => { const y = two ? (i ? 31 : -31) : 0, ink = [shade(look.coral, -0.1), shade(look.mint, -0.6), mix(look.edge, color, 0.35)][who], x = 40, q = h / 2, c = 8;
      g.poly([[-x + c, y - q], [x - c, y - q], [x, y - q + c], [x, y + q - c], [x - c, y + q], [-x + c, y + q], [-x, y + q - c], [-x, y - q + c]], { fill: look.paper, stroke: rim, thick: 1 });
      if (h > 60) g.circle([0, y - 43], 2.6, { fill: rim }).type(word, [0, y - 26], 18, { fill: look.edge, italic: true }).type(String(num), [0, y + 14], 70, { fill: ink });
      else g.type(word, [-23, y + 1], 14, { fill: look.edge, italic: true }).type(String(num), [16, y + 2], 42, { fill: ink }); });
  }), { nudge: D - w.depth(c) - 0.3, layer: 3 });
}
/** A strip of paper tape with a pointed end. */
function tape(w, look, a, b, color, layer) {
  const g = w.g, d = unit(sub(b, a)), m = [-d[1], d[0]], L = dist(a, b), h = Math.min(9, L / 5), n = Math.floor(L / 34), shape = [add(a, m, -h), add(add(b, d, -h), m, -h), b, add(add(b, d, -h), m, h), add(a, m, h)];
  w.paint([0, 0, 0], () => { g.poly(shape.map((p) => add(p, [9, 12], Math.min(1, L / 70))), { fill: look.shadow, alpha: 0.3 * Math.min(1, L / 70) }).poly(shape, { fill: color, stroke: look.edge, width: 1.1 });
    g.line(range(n, (i) => { const c = add(a, d, 20 + i * 34); return [add(add(c, d, -4), m, -4.5), add(c, d, 1), add(add(c, d, -4), m, 4.5)]; }), { stroke: shade(color, -0.34), thick: 1.8 }); }, { layer });
}
/** The water between the two phones, in steps as on a sea chart. On a wide page it swings to the right at the foot, so the words stand on land. */
function sea(g, look, [x0, y0, x1, y1], tall) {
  const [lo, hi] = tall ? [x0, x1] : [y0, y1], us = range(60, (i) => lerp(lo - 20, hi + 20, i / 59)), edge = (sd, off, k) => us.map((u) => { const S = tall ? 0 : smooth(part(u, 200, 385)), v = (sd < 0 ? 350 : 240) * S + sd * ((tall ? 190 : 306) - off * (tall ? 0.84 : 1 - 0.38 * S)) + 15 * Math.sin(u * 0.011 + sd * 1.7 + k * 0.4) + 8 * Math.sin(u * 0.029 + sd + k * 0.5) + 3 * Math.sin(u * 0.083 + sd * 2); return tall ? [u, v] : [v, u]; });
  [0, 1, 2, 3].forEach((k) => g.poly([...edge(-1, k * 34 + k * k * 9, k), ...edge(1, k * 34 + k * k * 9, k).reverse()], { fill: mix(shade(look.ground, -0.14), look.deep, [0.12, 0.38, 0.66, 0.94][k]) }).line([edge(-1, k * 34 + k * k * 9, k), edge(1, k * 34 + k * k * 9, k)], { stroke: k ? look.sky : look.edge, width: k ? 0.8 : 1.3, alpha: k ? 0.5 : 1 }));
}
