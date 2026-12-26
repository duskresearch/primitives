import { space } from "../../engine/solid.mjs";
import { TAU, clamp, hash, lerp, mod, part, polar, range, smooth } from "../../engine/math.mjs";
import { FLOOR, MID, N, ORDER, OUT, RING, SEAT, THICK, angleOf, chip, colorOf, inShade, pie, runner, seatAt, wheel } from "./_wheel.mjs";

// The bet: one coin on one number out of 37. A win gives back PAYS coins, your own included. Everything on the page is worked out from these.
const PAYS = 36, MINE = ORDER.indexOf(23), UP = 27, SLICE = TAU / N;
// 37,000 spins, each landing in one of 37 pockets by chance, counted at steps on the way (run 0 is 37 spins, run 3 is 37,000)
const LEVELS = 60, COUNTS = (() => { const n = Array(N).fill(0), out = []; let i = 0; for (let k = 0; k <= LEVELS; k++) { const upto = Math.round(N * 10 ** ((3 * k) / LEVELS)); for (; i < upto; i++) n[Math.floor(hash(i, 23) * N)]++; out.push(n.map((v) => v / (upto / N))); } return out; })();
const share = (i, run) => { const x = clamp(run / 3) * LEVELS, a = Math.min(LEVELS - 1, Math.floor(x)); return lerp(COUNTS[a][i], COUNTS[a + 1][i], x - a); }; // 1 means exactly its fair share
/** The place of a coin in the tower on 23, when the block under it stands up high. Coin c is on its way to pocket c, so the first to leave is on top and the coin you bet is at the bottom. */
const tile = (layer, up) => [...polar((MID + OUT) / 2, angleOf(MINE)), RING + up + layer * THICK];
/** Coins drop onto the tower one after another. bet counts the ones that have landed. */
const drop = (layer, bet) => 420 * (1 - (layer ? part(bet, Math.max(1, layer - 5), layer + 1) : part(bet, 0.35, 1)) ** 2);
/** Then they are dealt, one to a pocket. AIR is how much of the dealing a coin spends flying. */
const AIR = 0.2, dealt = (c, deal) => { const go = ((c - 1) / 35) * (1 - AIR), u = part(deal, go, go + AIR), a = tile(PAYS - c, UP), b = seatAt(c); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u) + 190 * u * (1 - u)]; };
/** A slice slides around the ring to the empty pocket, the short way. Slices from close by get there first. */
const slide = (c, cut) => { const way = c > N / 2 ? c - N : c, d = ((Math.abs(way) - 1) / 18) * 0.55, u = smooth(part(cut, d, d + 0.45)); return { u, at: [...polar(SEAT, angleOf(way * (1 - u))), FLOOR + 17 * Math.min(1, 6 * u, 6 * (1 - u))], turn: Math.PI / 2 + SLICE * way * u }; };
const last = (pays) => seatAt(pays, Math.sin(Math.PI * mod(pays, 1)) * 3.4), tilt = (s, env) => (env.tall ? s.up : s.pitch);

export default {
  ask: "What is a bet worth before the wheel stops?",
  live: true, still: 1.2,
  // pitch is how steeply the wheel is seen, up the same on a phone
  opening: { pitch: 58, up: 68, spin: 0, land: 0, mark: 0, bet: 0, deal: 0, cut: 0, pays: PAYS, post: 1, face: 0, tower: 0, run: 0 },
  frame: [-262, -240, 524, 466], tall: [-210, -245, 420, 480],
  title: { set: { pitch: 38, up: 46, spin: 1 }, room: [0.29, 0.05, 1, 0.83], frame: [-256, -172, 400, 338], tall: [-200, -200, 330, 380], tallRoom: [0, 0.09, 1, 0.8] },
  beats: [
    { say: "The ball can stop in any of 37 pockets, and each is as likely as the next. You put a one-dollar coin on 23.", at: "l", room: [0.36, 0.1, 0.985, 0.98], tallRoom: [0, 0.07, 1, 0.9], set: { mark: 1, bet: 1 } },
    { say: "If the ball stops there, you get 36 coins, your own included.", at: "l", set: { mark: 1, bet: PAYS, land: 1, pitch: 34, up: 36 }, frame: [-160, -274, 236, 216], tall: [-150, -285, 200, 250], tallRoom: [0, 0.08, 1, 0.8] },
    { say: "If it stops anywhere else, you get nothing. While the ball is still running, the bet is worth something in between.", at: "tl", room: [0.28, 0.11, 1, 0.98], set: { mark: 1, bet: PAYS, pitch: 30, up: 42 }, frame: [-262, -274, 524, 426], tall: [-170, -274, 340, 446], tallRoom: [0, 0.2, 1, 0.96] },
    { say: "Share the 36 coins out among the pockets. Every pocket is as likely as 23, so each should get the same.", at: "tl", room: [0.28, 0.11, 1, 0.98], set: { mark: 1, bet: PAYS, pitch: 38, up: 50, deal: 0.24 }, frame: [-262, -278, 524, 446], tall: [-170, -278, 340, 474], tallRoom: [0, 0.2, 1, 0.96] },
    { say: "With 36 coins and 37 pockets, the coins run out one pocket early. The zero gets nothing.", at: "bl", set: { bet: PAYS, deal: 1, pitch: 50, up: 34, post: 0 }, frame: [-110, 54, 220, 140], tall: [-64, -118, 128, 262], tallRoom: [0, 0.07, 1, 0.9] },
    { say: "Take a thin slice from each coin to fill it. Now every pocket holds the same: 36/37 of a coin.", at: "bl", set: { bet: PAYS, deal: 1, cut: 1, pitch: 50, up: 34, post: 0 }, frame: [-110, 54, 220, 140], tall: [-64, -118, 128, 262], tallRoom: [0, 0.07, 1, 0.9] },
    { say: "Before the wheel stops, your dollar is worth about 97 cents.", size: "l", at: "l", room: [0.36, 0.1, 0.985, 0.98], set: { bet: PAYS, deal: 1, cut: 1, pitch: 72, up: 76, post: 0, face: 1 }, frame: [-262, -262, 524, 520], tall: [-210, -262, 420, 520], tallRoom: [0, 0.07, 1, 0.9] },
    { say: "That is the expected value of the bet, and no spin ever pays it. You get 36 coins or none. After 370 spins, the taller numbers have come up more often.", at: "l", room: [0.345, 0.1, 0.985, 0.98], set: { bet: PAYS, deal: 1, cut: 1, post: 0, face: 1, tower: 1, run: 1, pitch: 40, up: 54 }, frame: [-262, -232, 524, 402], tall: [-210, -270, 420, 480], tallRoom: [0, 0.07, 1, 0.9] },
    { say: "After 37,000 spins they are nearly level. A dollar on 23 every time costs $37,000 and, on average, wins back $36,000, because a win pays 36 coins and comes once in 37 spins.", at: "l", room: [0.345, 0.1, 0.985, 0.98], set: { bet: PAYS, deal: 1, cut: 1, post: 0, face: 1, tower: 1, run: 3, pitch: 40, up: 54 }, frame: [-262, -232, 524, 402], tall: [-210, -270, 420, 480], tallRoom: [0, 0.02, 1, 0.8] },
  ],
  play: { say: "Drag the last coin around the wheel to change what a win pays. Find the one payout that makes the bet fair.", at: "l", room: [0.36, 0.1, 0.985, 0.98], set: { bet: PAYS, deal: 1, cut: 0, tower: 0, run: 0, pitch: 66, up: 74 }, frame: [-262, -262, 524, 510], tall: [-210, -262, 420, 520], tallRoom: [0, 0.07, 1, 0.9] },
  handles: [{ key: "pays", label: "What a win pays, in coins", min: 1, max: 37, step: 1, glide: true, from: 10, value: (s) => `${Math.round(s.pays)} ${Math.round(s.pays) === 1 ? "coin" : "coins"} for a win, so the bet is worth ${Math.round((100 * s.pays) / N)} cents for each dollar`, at: (s, env) => { const p = last(s.pays), a = (tilt(s, env) * Math.PI) / 180; return [p[0], -(p[1] * Math.sin(a) + (p[2] + THICK) * Math.cos(a))]; } }],
  thumb: 4, strip: [1, 2, 4, 7],

  draw(g, s, env) {
    const { look, t } = env, w = space(g, { yaw: 0, pitch: tilt(s, env) }), k = smooth(part(s.spin, 0.4, 1)), turn = (mod(t * 0.35 + Math.PI, TAU) - Math.PI) * k, high = smooth(s.tower), up = UP * smooth(part(s.mark, 0, 0.24));
    const held = s.deal > 0.999, cut = s.cut, pile = held ? 0 : s.deal > 0 ? Math.max(0, PAYS - 1 - Math.floor((s.deal * 35) / (1 - AIR))) : Math.floor(s.bet + 1e-6), rise = (i) => Math.max(i === MINE ? up : 0, high * (env.tall ? 84 : 62) * share(i, s.run));
    const cents = Math.round((100 * s.pays) / N), face = (q) => q.with({ alpha: smooth(part(s.face, 0, 0.35)) }, () => q.type(`${cents}¢`, [0, -8], 88, { fill: look.ink, weight: 500 }).type(cents >= 100 ? "a fair bet" : "for each dollar", [0, 42], 21, { fill: look.ink }));
    wheel(w, look, { turn, named: s.mark > 0 ? MINE : -1, pile, post: s.post, face, rise });
    runner(w, look, -t * 1.5 - 0.5, angleOf(MINE) + turn, smooth(s.land));
    // the coins: a tower on 23, then one to a pocket
    const count = held ? Math.floor(s.pays + 1e-6) : PAYS;
    for (let c = 1; c <= count; c++) {
      const layer = PAYS - c, high = held || s.deal > 0 ? 0 : drop(layer, s.bet); if (high > 419) continue;
      const p = held ? seatAt(c) : s.deal > 0 ? dealt(c, s.deal) : tile(layer, up + high), flying = !held && p[2] > FLOOR + 1 && (s.deal > 0 || high > 0);
      chip(w, look, p, { top: held || s.deal > 0 || high > 0 || layer === Math.floor(s.bet + 1e-6) - 1, floor: flying ? RING : null, gap: clamp(cut * 40), under: colorOf(look, c), dim: held && s.tower > 0 ? inShade(p, rise) : 0 });
      if (cut > 0.001) { const q = slide(c, cut); pie(w, look, q.at, q.turn - SLICE / 2, q.turn + SLICE / 2, { width: q.u > 0.99 ? 0.5 : 0.8 }); }
    }
    if (held && mod(s.pays, 1) > 0.001) chip(w, look, last(s.pays), { floor: RING });
    w.done();
  },

  notes: {
    answer: "Expected value is what a bet is worth on average, worked out before you know the result. Multiply each result by its chance and add them up. A win of 36 coins that comes 1 time in 37 is worth 36/37 of a coin, whatever happens on the next spin.",
    meet: [["An unfinished game", "In 1654 Blaise Pascal and Pierre de Fermat wrote letters about how to share the money when a game is stopped halfway. The idea of expected value grew out of their answer."], ["The American wheel", "It has a second zero and pays the same 36 coins. That makes 38 pockets, so a dollar bet is worth about 95 cents."], ["Raffle tickets", "If 500 tickets are sold and the prize is $300, each ticket is worth 60 cents, whatever it cost."], ["Insurance", "Most people pay in more than they get back. It can still be worth it, because one bad year could cost more than they have."]],
    number: ["97¢", "What a dollar bet on one number is worth on a wheel with a single zero."],
    wrong: ["The expected value is what you should expect to get.", "You can never get 97 cents here. A spin pays 36 coins or nothing. The expected value is the average over a great many spins, and one spin can land far from it."],
    see: ["mathematics/independence", "mathematics/galton-board"],
    about: { name: "Expected value", wiki: "https://en.wikipedia.org/wiki/Expected_value" },
  },
};
