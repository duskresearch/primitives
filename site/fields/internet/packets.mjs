// A word and a film want the same cable. Both are cut into numbered cards, the cards take turns, go off by different roads, and the numbers put the word back together.
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, mod, part, phase, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { ADDRESS, MESSAGE, VIEW, link, port, rack, stop, swing } from "./parts.mjs";
import { DOWN, RAIL, SLOT, along, bead, ground, label, lane, letters, page, picture, ribbons, shadows, strip, tile, winding } from "./_packets.mjs";

const FIRST = 9 * SLOT, FILM = 3000000, OTHER = "198.51.100.24", MID = 522, slot = (i) => SLOT * (i + 0.5);
const plan = (o) => { // roads for the five cards, in floor distances, and the order they come in
  const start = [MID, 430], end = [MID, 430 + o.drop], roads = o.lanes.map((l) => lane(start, o.drop, l)), due = roads.map((r, k) => r.long + o.gap * k), order = range(5).sort((a, b) => due[a] - due[b]);
  return { ...o, start, end, roads, due, order, row: end[1] + 218, home: end[1] + 218 + 480, last: Math.max(...due) + 280 };
};
const WIDE = plan({ at: winding(FIRST, 1500), drop: 590, gap: 125, half: 860, lanes: [[-700, 0, 0, 0.72], [700, 0, 0, 0.72], [20], [360], [-230]], beads: [3, 3, 1, 2, 1] });
const TALL = plan({ at: winding(FIRST, FIRST), drop: 840, gap: 60, half: 700, lanes: [[-235, -100, 2.5, 0.6], [235, 100, 2.5, 0.6], [10], [140, 65, 2.5, 0.8], [-90, -30, 2.5, 0.8]], beads: [3, 3, 1, 2, 1] });
const X0 = MESSAGE.split("").map((_, k) => WIDE.order.indexOf(k) - 2); // where each card stands in the row, -2 to 2
const xs = (s) => [s.x1, s.x2, s.x3, s.x4, s.x5];
const rank = (x, k) => x.reduce((r, v, i) => (i === k ? r : r + smooth(x[k] - v + (k > i ? 1 : 0))), -2); // the same number again when the five are all different, and a clear order when two are equal
/** Card k goes to the place nearest the hand, and the others close up. */
const move = (k, X, s) => { const x = xs(s), line = range(5).filter((i) => i !== k).sort((a, b) => rank(x, a) - rank(x, b)); line.splice(clamp(Math.round((X - MID) / 112), -2, 2) + 2, 0, k); return Object.fromEntries(line.map((i, j) => [`x${i + 1}`, j - 2])); };
const PACE = 330, LEAD = 260, REST = 2.4; // how fast the cards run on their own, how far above the first stop they start, and how long they stand before it starts again
const hop = (i, env) => { const c = mod(env.t - i * 0.05, 5) / 0.45; return !env.still && c < 1 ? 15 * Math.sin(Math.PI * c) : 0; }; // a ripple that runs up the cable
const box = (x, y, w, h) => [x - w / 2, y - h / 2, w, h];

export default {
  ask: "Why is a message cut up before it is sent, and how does it come back together?",
  live: true, still: 1, thumb: 9, strip: [1, 2, 4, 6],
  opening: { d: 0, lead: 7.75, x1: X0[0], x2: X0[1], x3: X0[2], x4: X0[3], x5: X0[4] },
  frame: [-180, -950, 1262, 930], tall: [-170, -1830, 1250, 1860],
  title: { set: { d: 0 }, room: [0, 0, 1, 1], frame: [-400, -367, 760, 475], tall: [-200, -560, 480, 560] },
  beats: [
    { say: "Suppose messages went whole. Somebody is sending a film, and your word has to wait until all of it has gone by.", at: "l", set: { d: 1 }, frame: [-180, -950, 1262, 930], tall: [-170, -1830, 1250, 1860] },
    { say: "So everything is cut into small cards, called packets, and they take turns. About three million for the film, five for you.", at: "l", set: { d: 2 }, frame: [-180, -950, 1262, 930], tall: [-170, -1830, 1250, 1860] },
    { say: "One letter on its own says nothing, so the other side of each card carries its number and the address it is going to.", at: "bl", set: { d: 3 }, frame: [360, -165, 330, 206], tall: [420, -238, 200, 296] },
    { say: "Now each card can travel alone. They don't have to take the same road, and some roads are longer.", at: "bl", set: { d: 4 }, frame: box(MID, 768, 1480, 880), tall: box(MID, 880, 730, 1130) },
    { say: "They left as 1, 2, 3, 4, 5. They come in as 3, 5, 4, 1, 2, and now the word says lolhe.", at: "bl", set: { d: 5 }, frame: box(MID, 1116, 760, 400), tall: box(MID, 1365, 640, 700) },
    { say: "But every number has a place of its own.", size: "l", at: "l", set: { d: 6 }, frame: box(MID, 1423, 700, 720), tall: box(MID, 1570, 640, 900) },
    { say: "Each card goes to its place, whatever order it came in. A late one finds its place still empty. When the last one is in, the word is whole.", at: "bl", set: { d: 7 }, frame: box(MID, 1643, 660, 330), tall: box(MID, 1598, 620, 740) },
    { say: "Cut into cards, your word could share a busy cable and take any road. Five numbers put it back together.", at: "l", set: { d: 8 }, frame: [MID - 560, 208, 1120, 1548], room: [0.33, 0.078, 1, 0.978], tall: [MID - 420, 190, 840, 1840] },
  ],
  play: { say: "Drag the cards into any order and try to spoil the word. Then find the one order where no ribbons cross.", at: "l", set: { d: 9 }, frame: box(MID, 1423, 700, 720), tall: box(MID, 1570, 640, 900) },
  handles: range(5, (k) => ({ keys: [`x${k + 1}`], ranges: [[-3, 3]], step: 1, glide: true, label: [`Card ${k + 1}, from first to last`], value: (s) => `The row says ${range(5).sort((a, b) => rank(xs(s), a) - rank(xs(s), b)).map((i) => MESSAGE[i]).join("")}, and the rack still says ${MESSAGE}`, from: 9, at: (s, env) => [MID + 112 * rank(xs(s), k), (env.tall ? TALL : WIDE).row + RAIL], drag: (p, s) => move(k, p[0], s) })),
  draw,
  notes: {
    answer: "A message is cut up so that many can share one cable. Small pieces take turns, so nobody waits for a long film to finish. Each piece, called a packet, carries its number and the address it is going to. Packets can take different roads and come in out of order. At the other end, the numbers say where each one goes. This is called packet switching.",
    meet: [
      ["A film that stops to load", "The player needs its pieces in order. If one is late, the picture waits for that number, even when later pieces are already there."],
      ["A video call that breaks up", "A call can't wait. A piece that comes too late is skipped, so you hear a short gap and the talk goes on."],
      ["Two people on one Wi-Fi", "One can download a huge game while the other sends a message. Their packets take turns, so the message slips in between."],
      ["A dropped pile of pages", "The number at the bottom of each page does the same job. It lets you put the pile back in order."],
    ],
    number: ["1,500", "bytes is usually the most that one packet holds, enough for about 250 words. A real hello would fit in one packet with lots of room to spare. The drawing cuts it into five so that you can watch the pieces."],
    wrong: ["Every packet of a message takes a different road.", "They can, but most of the time they follow each other down the same one. The internet tries to keep them together, because sorting takes time. What matters is that they are free to split up. If a cable breaks halfway through, the rest go around."],
    about: { name: "Packet switching", wiki: "https://en.wikipedia.org/wiki/Packet_switching" },
    see: ["internet/routing", "internet/congestion-control", "internet/rerouting", "computing/packet"],
  },
};

function draw(g, s, env) {
  const w = space(g, VIEW), { look } = env, d = s.d, C = env.tall ? TALL : WIDE, at = C.at, V = env.view, dark = [];
  const put = (o) => { if (!o.set) dark.push(o); tile(w, look, o); };
  if (V[1] < 60 && d < 6.5) train(); if (d > 2.9 && V[3] > 0) trip();
  shadows(w, look, dark); w.done();

  function train() { // the film and the word on one cable
    const road = [], step = clamp(env.px * 14, 7, 28), fine = clamp(Math.round(9 - 4 * env.px), 2, 7);
    for (let u = 0, p = [0, 0]; u < 20000 && p[1] > V[1] - 60; u += step) { const q = at(u); road.push((p = page(q.a, q.b))); }
    w.paint([0, 0, 0], () => { g.line(road.map(([x, y]) => [x + 8, y + 7]), { stroke: look.shadow, thick: 15, alpha: 0.3 }); for (const [c, t, o] of [[look.edge, 15, 0], [shade(look.sky, -0.26), 13.4, 0], [look.sky, 9.5, 1.2], [shade(look.sky, 0.24), 3.4, 2.6]]) g.line(road.map(([x, y]) => [x - o * 0.5, y - o]), { stroke: c, thick: t }); }, { layer: -1 });
    const settle = phase(d, 0, 0.58), mingle = phase(d, 1.22, 1.6);
    for (let j = d < 1 ? -8 : 0; j < 166; j++) { // under 0: the part of the film that goes ahead of the word, and off the end of the cable
      const ahead = j < 0, s0 = ahead ? j + 8 : j + 13, s2 = j < 4 ? 2 * j + 1 : j + 5, place = d < 1 ? lerp(slot(s0) + (s.lead - 8) * SLOT, slot(ahead ? j : j + 5), ahead ? phase(d, 0, 0.5) : settle) : lerp(slot(j + 5), slot(s2), mingle), q = at(place), p = page(q.a, q.b);
      if (p[0] < V[0] - 120 || p[0] > V[2] + 120 || p[1] < V[1] - 20 || p[1] > V[3] + 160) continue;
      const wave = clamp(j / 166), c = d < 1 ? 1 - phase(d, 0.1 + 0.35 * wave, 0.55 + 0.35 * wave) : phase(d, 1.04 + 0.5 * wave, 1.2 + 0.5 * wave);
      if (c < 0.02) { strip(w, look, at, place, j + 8); dark.push({ a: q.a, b: q.b, th: q.th, wide: SLOT }); continue; }
      const turn = s2 < 9 ? 180 * phase(d, 2.25 + 0.05 * (j % 3), 2.7 + 0.05 * (j % 3)) : 0, wide = lerp(SLOT, 100, c), film = (h, m) => picture(h, look, (x, y) => [(m * x * wide) / 100, y], j + 8, wide / 100);
      put({ a: q.a, b: q.b, z: c * hop(place / SLOT, env) + (d > 1 ? Math.sin(Math.PI * c) * 12 : 0), th: q.th - turn, wide, color: look.sky, r: 9 * c + 0.01, fine, letter: (h) => film(h, 1), number: (h) => (c < 0.6 ? film(h, -1) : label(look, look.sky, (FILM - j - (d < 1 ? 8 : 0)).toLocaleString("en-US"), OTHER, true)(h)) });
    }
    if (d > 0.5 && d < 1.06) { const c = mod(env.t, 3.4), push = env.still ? 0 : 24 * (Math.sin(Math.PI * part(c, 0, 0.3)) + Math.sin(Math.PI * part(c, 0.38, 0.68))), q = at(slot(2) + push); return put({ a: q.a, b: q.b, th: 180, wide: 500, color: look.coral, letter: letters(look, look.coral, MESSAGE) }); }
    if (d < 3.02) range(5, (k) => { const f = phase(d, 1.24 + 0.06 * k, 1.7 + 0.06 * k), wait = slot(2) + (2 - k) * 100, on = d < 1 ? lerp(slot(s.lead + 4 - k), wait, phase(d, 0, 0.5)) : lerp(wait, slot(8 - 2 * k), f), q = at(on); own(k, { a: q.a, b: q.b, z: hop(on / SLOT, env) * (d < 1 ? 1 - phase(d, 0, 0.4) : f) + (d > 1 ? 210 * Math.sin(Math.PI * f) * (k < 4 ? 1 : 0.3) : 0), th: q.th - 180 * phase(d, 2.2, 2.75) }); });
  }
  function own(k, o) { put({ ...o, color: look.coral, fine: 6, letter: letters(look, look.coral, MESSAGE[k]), number: label(look, look.coral, k + 1, ADDRESS) }); }

  function trip() { // five roads, the row they come in as, and the rack
    const roads = !env.thumb || V[1] < C.end[1] - 60; // a small picture leaves out what only its edge would show
    const spell = (C.last + LEAD) / PACE + REST, c = mod(env.t - 0.4, spell), free = env.still ? 0 : d < 4 ? phase(d, 3.8, 4) : 1, run = env.still ? C.half : Math.min(C.last, c * PACE - LEAD), faint = lerp(1, part(c, spell, spell - 0.5), free * (1 - phase(d, 4.5, 4.75)));
    const T = d < 4 ? lerp(C.half * part(d, 3.35, 4), run, free) : lerp(run, C.last, part(d, 4, 4.75)), order = xs(s), D = w.depth(ground([MID, C.home])), out = C.roads.map((r) => port(r.floor));
    const turn = clamp(T / C.gap - 0.4, 0, 4), now = Math.min(3, Math.floor(turn)), come = phase(d, 3.02, 3.22) * (1 - phase(d, 4.6, 4.9)), lead = range(9, (i) => ground([MID, lerp(8, lerp(8, C.start[1], come), i / 8)]));
    if (roads && come > 0.02) link(w, look, { points: lead, trim: [0, come > 0.99 ? 75 : 0], layer: -1.5 });
    if (d > 7.2) busy(); if (roads) stop(w, look, { at: ground(C.start), ports: d > 7.2 ? [...out, port([ground([MID, C.start[1] - 80]), ground(C.start)], true)] : come > 0.99 ? [...out, port(lead, true)] : out, point: swing(out[now], out[now + 1], phase(turn - now, 0.55, 1)) }); if (roads) stop(w, look, { at: ground(C.end), ports: C.roads.map((r) => port(r.floor, true)), point: -90 - VIEW.yaw });
    if (roads) C.roads.forEach((r, k) => { const gone = clamp(T - C.gap * k, 0, r.long), n = C.beads[k]; link(w, look, { points: r.floor }); if (gone > 90) link(w, look, { points: r.upto(gone), color: look.coral, trim: [75, gone > r.long - 75 ? 75 : 0], layer: 0.1, alpha: faint }); for (let i = 1; i <= n; i++) bead(w, look, ground(r.at((r.long * i) / (n + 1)))); });
    rack(w, look, { at: ground([MID, C.home]), count: 5, layer: 1 });
    const top = (k) => [MID + 112 * rank(order, k), C.row], foot = (k) => [MID + 112 * (k - 2), C.home - 8], turnIn = order.map((_, k) => Math.round(rank(order, k)) + 2);
    if (d > 5) ribbons(w, look, [4, 3, 2, 1, 0].map((k) => ({ top: [top(k)[0], C.row], foot: foot(k), n: k + 1, grown: phase(d, 5.25 + 0.06 * turnIn[k], 5.65 + 0.06 * turnIn[k]) })), D + 10, { x: MID - 1500 * (1 - phase(d, 5.02, 5.27)), y: C.row + RAIL, half: 296 });
    if (d > 3.02) range(5, (k) => {
      const show = (p, o) => own(k, { a: p[0], b: -p[1] / Math.sin((VIEW.pitch * Math.PI) / 180), th: 0, layer: 1, alpha: faint < 1 ? faint : undefined, ...o });
      const ahead = T - C.gap * k; // under 0: still on the cable above the first stop
      if (ahead <= 0) { const f = phase(d, 3.03 + 0.04 * k, 3.25 + 0.04 * k), y = C.start[1] + (ahead * DOWN * 125) / C.gap; return show([lerp(FIRST - slot(8 - 2 * k), MID, f), lerp(0, y, f)], { z: 14 * f + 120 * Math.sin(Math.PI * f) }); }
      const t = top(k), come = (far) => { // down its road, out of the last stop, and over onto its letter side in the row
        const deal = smooth((far + C.gap * k - C.due[k]) / 280); if (deal <= 0) return show(C.roads[k].at(far), { z: 14 });
        show([lerp(C.end[0], t[0], deal), lerp(C.end[1], t[1], deal)], { z: 14 * (1 - deal) + 60 * Math.sin(Math.PI * deal), th: 180 * deal });
      };
      const down = d < 6 ? 0 : phase(d, 6.05 + 0.1 * turnIn[k], 6.5 + 0.1 * turnIn[k]);
      if (down <= 0) return come(ahead);
      if (d > 7.2) { // the whole way in one picture: the word before it sets off, and once more as it comes in, down the same roads
        const more = C.last * phase(d, 7.2, 7.85) - C.gap * k; if (more > 0) come(more);
      }
      { const p = along(t, foot(k), down); show([p[0], lerp(p[1], C.home, down)], { z: 14 * down, th: 180, depth: D + 6 - turnIn[k], set: down > 0.75 }); }
    });
    function busy() { // the whole way in one picture starts on the busy cable: the word and the film come along it together, taking turns where there is room for it
      const y = C.start[1] - 80, step = env.tall ? 1 : 2, gap = env.tall ? 112 : SLOT, roll = 1700 * (1 - phase(d, 7.25, 7.95)), b = -y / DOWN;
      link(w, look, { points: range(9, (i) => ground([MID - 1900 + i * 475, y])), trim: 0, r: 9, layer: -1.5 }); link(w, look, { points: [ground([MID, y]), ground(C.start)], trim: [0, 75], layer: -1.6 });
      for (let i = -18; i <= 26; i++) {
        const x = MID + i * gap + roll, k = i / step + 2, z = hop(i + 18, env); if (x < V[0] - 80 || x > V[2] + 80) continue;
        if (Number.isInteger(k) && k >= 0 && k < 5) own(k, { a: x, b, z, th: 180 }); else put({ a: x, b, z, th: 180, color: look.sky, letter: (h) => picture(h, look, (u, v) => [u, v], i + 18) });
      }
    }
  }
}
