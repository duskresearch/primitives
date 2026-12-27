// A web of stops with nobody in charge. Every stop holds one thing: which cable is the next step for each address.
// one, stream, train, signs, door: cards and signs that come down from above the page (0 to 1). way: how far the coral has run along the road.
// u: where our one card is, in cables from your own stop (0). news: how many steps the word has traveled from your friend's stop. gx, gy: where your friend's phone is, -1 to 1 across the web.
import { space } from "../../engine/solid.mjs";
import { TAU, add, along, clamp, dist, lerp, mod, part, phase, range, smooth, sub, unit, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ADDRESS, MESSAGE, VIEW, cable, card, stand, swing, waves } from "./parts.mjs";
import { F, dial, heading, pocket, roads, sign, steps, trip, web } from "./_routing.mjs";

// Two webs, one for a wide page and one for a phone. S is the gate, the stop where your cable comes in. reach: how far the friend's phone can be carried, and how far down the page the middle of that is. far: how far along their cables the two strangers' signs stand. start: the first slips do not leave in step, and none of them hides behind your friend's phone.
const GX = 0.66, GY = -0.6, OTHER = [["198.51.100", "198.51.100.24"], ["192.0.2", "192.0.2.60"]], S = 1;
const WIDE = lay({ area: [-900, -860, 1240, 860], gate: [-470, 30], home: [-318, -6], other: [-560, -430], fan: [[-20, -262], [226, -190], [316, 14], [232, 214], [-26, 268]], keep: ([x, y]) => x > -240 - (y < -200 ? 420 : 0) - (y > 380 ? 160 : 0), out: [7, 5], far: [0.38, 0.6], start: { 33: -0.3, 19: 0.12, 13: 0.2, 22: -0.1, 42: -0.16 }, seed: 291 }, [720, 350, 0], [-196, 62]);
const TALL = lay({ area: [-640, -980, 640, 760], gate: [-50, 190], home: [-140, 262], other: [-620, 90], fan: [[-268, -66], [-142, -236], [136, -222], [290, -44], [244, 150]], keep: ([x, y]) => y < 40 || (x > 330 && y < 260), out: [6, 4], far: [0.48, 0.52], start: { 19: 0.44, 21: 0.24, 24: -0.12, 27: 0.08 }, seed: 310 }, [290, 400, -80], [180, 66]);
function lay(o, reach, mine) {
  const friend = [GX * reach[0], GY * reach[1] + reach[2]], W = web({ ...o, goal: add(friend, [-128, -26]) }), goal = nearest(W, friend)[0][0], road = trip(W, goal);
  return { ...W, reach, goal, road, mine, out: o.out, far: o.far, start: o.start };
}
/** The stops nearest to a point, with how much each one counts: one stop, or two or three while the phone passes between them. */
function nearest(W, p) { const d = W.page.map((q, i) => (i === 0 || i === 2 ? Infinity : dist(q, p))), m = Math.min(...d), list = d.map((v, i) => [i, smooth(1 - (v - m) / 18)]).filter(([, a]) => a > 0.001), all = list.reduce((s, [, a]) => s + a, 0); return list.map(([i, a]) => [i, a / all]).sort((a, b) => b[1] - a[1]); }
const box = (W, i, w, h, dx = 0, dy = 0) => [W.page[i][0] - w / 2 + dx, W.page[i][1] - h / 2 + dy, w, h];

export default {
  ask: "How does a message find its way when no machine knows the whole road?",
  live: true, still: 5.5,
  opening: { u: 2, one: 0, stream: 0, signs: 0, door: 0, aim: 1, num: 0, news: 14, train: 0, way: 0, gx: GX, gy: GY },
  frame: box(WIDE, S, 700, 480), tall: box(TALL, S, 400, 560),
  title: { set: { stream: 1 }, frame: box(WIDE, S, 430, 280, 10, -42), tall: box(TALL, S, 330, 470), room: [0.32, 0.02, 1, 0.98], tallRoom: [0, 0.05, 1, 0.75] },
  beats: [
    { say: "Your message leaves on a card with an address. The first stop is the box that gives you Wi-Fi. It knows two ways: home, and everywhere else.", at: "bl", set: { u: 0.62, one: 1, door: 1 }, frame: box(WIDE, 0, 660, 350, 48, -36), tall: box(TALL, 0, 390, 500, 50, -120) },
    { say: "The next stop reads only the address on the card.", at: "bl", room: [0, 0, 1, 1], set: { u: 1, one: 1, aim: 0 }, frame: box(WIDE, S, 423, 265, -42, -62), tall: box(TALL, S, 250, 370, 0, -80) },
    { say: "The stop keeps a list: the first part of an address, and the cable that leads there. This card is for 203.0.113.7, so the pointer swings to 203.0.113.", at: "bl", room: [0, 0, 1, 1], set: { u: 1, one: 1, signs: 1 }, frame: box(WIDE, S, 762, 476, 68, 6), tall: box(TALL, S, 410, 500, 0, -60) },
    { say: "The next card is for somebody else, and the pointer swings again. A big stop can do this billions of times a second.", at: "br", set: { stream: 1, signs: 1 }, frame: box(WIDE, S, 760, 470, 118, 14), tall: box(TALL, S, 480, 640, 0, -20) },
    { say: "Once a card has gone, the stop forgets it. The next stop reads the address again and passes it one step closer.", at: "bl", set: { u: 2, one: 1 }, frame: box(WIDE, WIDE.road[2], 900, 520, -128, 0), tall: box(TALL, TALL.road[2], 440, 620) },
    { say: "No stop has a map\nof the whole internet.\nEach list gives only the next step.", size: "l", at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.76], set: { train: 1, way: 1 }, frame: [-1200, -507, 1950, 1219], tall: [-385, -620, 770, 1130] },
    { say: "The pointers set themselves.\nThe stop beside your friend\ntells every neighbor that it\nis one step away.", at: "bl", room: [0, 0, 1, 1], set: { num: 1, news: 1.55 }, frame: [-104, -455, 847, 530], tall: box(TALL, TALL.goal, 480, 640, 0, -45) },
    { say: "Each neighbor adds one and\npasses the news on. Soon every\nstop has a number, and its pointer\nturns to the lowest one beside it.", at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.76], set: { num: 1, news: 9 }, frame: [-1060, -560, 1750, 1094], tall: [-385, -620, 770, 1130] },
    { say: "Every stop passes the card to a\nlower number. The lowest one is beside\nyour friend, so each step has to\nbring it closer.", at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.78], set: { num: 1, news: 14, train: 1, way: 1 }, frame: [-1200, -507, 1950, 1219], tall: [-385, -620, 770, 1130] },
  ],
  play: { say: "Carry your friend's phone to another\nstop, and every pointer turns.\nThe highest number your own stop\ncan show is 7. Find it.", at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.76], set: { num: 1, news: 14, train: 1, way: 1 }, frame: [-1200, -507, 1950, 1219], tall: [-385, -620, 770, 1130] },
  handles: [{ key: "gx", keys: ["gx", "gy"], min: -1, max: 1, ranges: { gx: [-1, 0.93], gy: [-0.64, 1] }, label: ["Where your friend is, from left to right", "Where your friend is, from top to bottom"], value: (s, env) => { const W = env?.tall ? TALL : WIDE; return `Your friend is ${steps(W, nearest(W, [s.gx * W.reach[0], s.gy * W.reach[1] + W.reach[2]])[0][0]).far[0] + 1} steps from you`; }, from: 10, at: (s, env) => { const { reach } = env.tall ? TALL : WIDE; return [s.gx * reach[0], s.gy * reach[1] + reach[2] - 106]; }, drag: (p, s, env) => { const { reach } = env.tall ? TALL : WIDE; return { gx: clamp(p[0] / reach[0], -1, 0.93), gy: clamp((p[1] + 106 - reach[2]) / reach[1], -0.64, 1) }; } }],
  thumb: 0, strip: [1, 3, 7, 9],
  draw(g, s, env) {
    g.flood(env.look.ground);
    const { look, t, view, tall } = env, w = space(g, VIEW), W = tall ? TALL : WIDE, { road } = W, spot = [s.gx * W.reach[0], s.gy * W.reach[1] + W.reach[2]], goals = nearest(W, spot), here = F(...spot), [main, sure] = goals[0], tell = steps(W, main);
    const seen = (p, m = 170) => p[0] > view[0] - m && p[0] < view[2] + m && p[1] > view[1] - m && p[1] < view[3] + m;

    // ---- the cables, and in coral the way from you to your friend
    roads(w, look, W.roads.filter((_, k) => W.links[k].some((i) => seen(W.page[i], 320))));
    const used = new Map(); for (const [goal, a] of goals) { const list = trip(W, goal); for (let i = 1; i < list.length; i++) { const id = `${list[i - 1]},${list[i]}`; used.set(id, [(used.get(id)?.[0] ?? 0) + a, i, part(s.way * list.length, i - 1, i)]); } } // the coral runs from you to your friend, one cable after another
    for (const [id, [a, m, run]] of used) { const [i, j] = id.split(",").map(Number), pts = W.go(i, j); if (run > 0.02) roads(w, look, [upto(pts, run)], { color: look.coral, alpha: smooth(a), layer: -0.4, shadow: false }); if (s.train > 0.02) rider(w, look, pts, mod(t * 0.5, 1), 0.66 * smooth(a), { letter: MESSAGE[mod(Math.floor(t * 0.5) - m, 5)], turn: 1, come: part(s.train, 0.06 * m, 0.62 + 0.06 * m) }); } // h goes first, so it is always the one in front
    for (const [i, a] of goals) { const pts = cable(W.at[i], here, 0, 12); if (dist(W.page[i], spot) > 90) roads(w, look, [upto(pts, lerp(0, 1, smooth(a)))], { trim: [75, 0], color: mix(look.sky, look.coral, smooth(part(s.way, 0.82, 1))), layer: -0.4 }); }

    // ---- the stops. Each has its number and its pointer once the news has reached it
    const dealt = deal(W, t);
    W.at.forEach((at, i) => {
      if (!seen(W.page[i])) return;
      let x = 0, y = 0; for (const [goal, a] of goals) { const h = ((goal === i ? heading(at, here) : steps(W, goal).turn[i]) * Math.PI) / 180; x += a * Math.cos(h) + a * (1 - a) * 0.05; y += a * Math.sin(h) - a * (1 - a) * 0.08; }
      let turn = (Math.atan2(y, x) * 180) / Math.PI; const rank = tell.far[i] + 1, got = phase(s.news, rank - 0.12, rank + 0.12);
      if (i === S) { turn = swing(swing(turn, heading(at, W.at[W.out[0]]), 1 - s.aim), dealt.turn, s.stream); }
      dial(w, look, { at, ports: [...W.ports[i], ...goals.filter(([k, a]) => k === i && a > 0.5).map(() => heading(at, here))], turn, num: s.num, show: phase(s.news, rank + 0.1, rank + 0.45), text: String(rank), say: got * Math.abs(2 * sure - 1), mast: i === 0, lit: s.num * got * clamp(1.25 - rank * 0.25) });
    });
    // the news on its way: each stop tells the neighbors that have not heard
    if (s.num > 0.5 && s.news < 13) for (const [a, b] of W.links) for (const [i, j] of [[a, b], [b, a]]) { const r = tell.far[i] + 1, u = s.news - r; if (tell.far[j] === tell.far[i] + 1 && u > 0.1 && u < 0.95 && seen(W.page[i])) word(w, look, along(W.go(i, j), lerp(0.24, 0.84, clamp(part(u, 0.1, 0.95) + (i === W.goal ? W.start[j] ?? 0 : 0)))).p, r, smooth(Math.min(u - 0.1, 0.95 - u) * 9)); }

    // ---- the signs at two stops
    if (s.signs > 0.02) signs(w, look, W, S, [[road[2], "203.0.113", look.coral], [W.out[0], OTHER[0][0], look.sky, W.far[0]], [W.out[1], OTHER[1][0], look.paper, W.far[1]]], s.signs); if (s.door > 0.02) signs(w, look, W, 0, [[S, "everywhere else"]], s.door, tall ? -1 : 1);
    // ---- you, at your own stop, and your friend
    if (seen(W.page[0], 420)) { waves(w, look, { at: W.at[0], r: 330, t, gap: 62, speed: 40, from: 90, alpha: 0.6 * (1 - s.stream), thick: 2.6 }); const p = F(...add(W.page[0], W.mine)); pocket(w, look, { at: p, color: look.navy, screen: (q) => bubble(q, look) }); if (s.door > 0.02) sign(w, look, { at: F(W.page[0][0] + W.mine[0] * 0.5, W.page[0][1] + 96), text: "home", k: s.door, wide: 74 }); }
    pocket(w, look, { at: here, screen: (q) => bubble(q, look, -1) });
    // ---- our card, and the cards at the busy stop
    if (s.one > 0.02) { const k = clamp(Math.floor(s.u), 0, road.length - 2); rider(w, look, W.go(road[k], road[k + 1]), s.u - k, 0.84, { come: s.one }); }
    if (s.stream > 0.02) for (const c of dealt.cards) rider(w, look, c.road, c.u, lerp(0.84, 0.72, tall ? s.signs : 0) * c.k, { ...c, come: part(s.stream, 0.05 * mod(c.i, 6), 0.7 + 0.05 * mod(c.i, 6)) });
    w.done();
  },
  notes: {
    answer: "It is handed from stop to stop. Each stop, called a router, looks up the address in its own list and sends the message down one cable, to a neighbor that is closer. Most big routers fill their lists by swapping news: which addresses they can reach, or which of their cables work. A small one at home sends whatever leaves the house to one place. This is called routing.",
    meet: [
      ["The box with the blinking lights", "Your router at home has about the shortest list there is. If an address isn't in your house, the message goes to your internet company."],
      ["Traceroute", "Type traceroute and a website's name into the Terminal on a Mac (tracert on Windows). Most of the stops on the way answer, one after another."],
      ["YouTube, February 2008", "Pakistan wanted to block YouTube at home. By mistake the news got out that the way to YouTube led through Pakistan, stops all over the world believed it, and YouTube went dark."],
    ],
    number: ["1 million", "About how many lines the list of a big stop holds. There are four billion addresses of this kind, so each line stands for a whole group."],
    wrong: ["The road is planned before the message leaves.", "Only the address is fixed. Every stop picks the next cable for itself, so two cards from the same message can take different roads. Between companies, who pays whom can count for more than the shortest way."],
    about: { name: "Routing", wiki: "https://en.wikipedia.org/wiki/Routing" }, see: ["internet/rerouting", "internet/domain-name", "animals/ant-trail"],
  },
};

/** One of our cards, or somebody else's, u of the way along a cable. It rises over the stops so the dial stays in view. come: how far it has come down from above the page. bow: how far it swings out to the side, so that it goes around the dial and not across it. */
const RIGHT = sub(F(1, 0), F(0, 0));
function rider(w, look, road, u, k, { color = "coral", address = ADDRESS, n = "h", letter, turn = 0, come = 1, bow = 0, from = 0 } = {}) {
  if (k < 0.04 || come < 0.02) return; const lift = 1300 * (1 - smooth(come)); const q = along(road, clamp(u)).p, p = bow ? add(q, RIGHT, bow * Math.sin(Math.PI * clamp(dist(q, from ? road[0] : road.at(-1)) / 190) ** 0.8)) : q, d = Math.min(dist(p, road[0]), dist(p, road.at(-1))), up = 16 + 72 * smooth(1.35 - d / 95);
  w.shadow([p[0] + 6, p[1] - 6, 0], 60 * k, 40 * k, 0.55 * clamp(1 - lift / 300)); card(w, look, { at: stand(w, [p[0], p[1], 0], up + 62 * k + lift), n, letter, turn, color: look[color], address, k, layer: 3 });
}
/** How far a card swings aside when its cable leaves the busy stop toward the reader. */
const around = (W, i) => { const v = unit(sub(W.page[i], W.page[S])); return smooth((v[1] - 0.6) / 0.25) * (v[0] < -0.3 ? -62 : 96); };
/** The cards that come through the busy stop, one every T seconds: ours, then two strangers'. */
function deal(W, t) {
  const T = 1.7, now = t / T, kinds = [[W.road[2], {}, MESSAGE], [W.out[0], { color: "sky", address: OTHER[0][1] }, "lunch"], [W.out[1], { color: "paper", address: OTHER[1][1] }, "music"]], from = [W.go(0, S), W.go(2, S)], way = (n) => kinds[mod(n, 3)], turn = (n) => heading(W.at[S], W.go(S, way(n)[0])[3]);
  const cards = range(6, (i) => Math.floor(now) - 2 + i).map((n) => { const a = now - n, came = from[+(mod(n, 3) > 0)], d = 205 * (a - 0.32 * smooth(a / 0.62 + 0.22)), [to, c, text] = way(n), out = W.go(S, to), L = dist(came[0], came.at(-1)), M = dist(out[0], out.at(-1)); return { ...c, i: n, n: text[mod(Math.floor(n / 3), 5)], road: d < 0 ? came : out, u: d < 0 ? 1 + d / L : d / M, k: smooth(d < 0 ? (L + d - 20) / 70 : (M - d - 20) / 70), from: d < 0 ? 0 : 1, bow: d < 0 ? around(W, mod(n, 3) ? 2 : 0) : around(W, to) }; });
  const q = now + 0.42, m = Math.floor(q); return { cards, turn: swing(turn(m - 1), turn(m), phase(q - m, 0, 0.34)) };
}
/** Signs beside the cables of one stop: next to a cable that runs up or down the page, and under one that runs across it. */
function signs(w, look, W, i, list, k, hand) { const c = W.page[i]; list.forEach(([to, text, color, far = 0.46], j) => { const d = sub(W.page[to], c), up = Math.abs(d[1]) > Math.abs(d[0]) * 0.6, down = up && d[1] > 0, p = add(c, d, i ? (up && !down ? 0.52 : far) : 0.5), wide = 34 + text.length * 10, side = hand ?? (d[0] < 0 ? -1 : 1); sign(w, look, { at: F(p[0] + (up ? side * (wide / 2 + (down ? 44 : 18)) : 0), p[1] + (down ? 34 : up ? 22 : 104)), text, color, k: part(k, 0.12 * j, 0.7 + 0.12 * j), wide }); }); }
/** A slip that says how many steps its sender is from your friend. */
function word(w, look, p, n, k) { if (k < 0.04) return; const at = stand(w, [...p, 0], 40); w.shadow([...p, 0], 26 * k, 18 * k, 0.5); w.sphere({ at, r: 21 * k, color: look.mint, gloss: 0.2 }); w.paint(at, () => w.g.type(String(n), [w.p(at)[0], w.p(at)[1] + 9.5 * k], 29 * k, { fill: look.edge, base: "alphabetic", weight: 600 }), { nudge: -1 }); }
function bubble(g, look, side = 1) { g.rect(side > 0 ? -40 : -84, -60, 124, 58, { r: 26, fill: look.coral }).type(MESSAGE, [side > 0 ? 22 : -22, -20], 38, { fill: look.paper, base: "alphabetic" }).rect(-84, 168, 168, 36, { r: 18, stroke: look.navy, thick: 3, alpha: 0.4 }); }
