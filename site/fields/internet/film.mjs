// The internet page: one word, "hello", cut into five numbered cards and followed from your phone to a friend's.
// The page is one floor seen from above. s.d is how far down the page the reader is: 0 the title, 1 the first stop, and so on.
import { space } from "../../engine/solid.mjs";
import { P, clamp, dist, hash, lerp, length, mod, part, phase, range, smooth, through, along } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { CARD, KEY, MESSAGE, SCRAMBLED, VIEW, bitsOf, cabinet, cable, card, floor, heading, hover, key, link, phone, port, rack, rackSlot, routes, scramble, seaCable, shadows, stand, stop, swing, walk, waves } from "./parts.mjs";

const flat = space({ look: { ink: "#000", edge: "#000" } }, VIEW), F = (x, y) => floor(flat, [x, y]), N = 5;
// ---- The web of stops on this side of the sea, in page units. The last one stands on the coast.
const PAGE = [[-10, 640], [-262, 770], [88, 850], [352, 742], [-420, 968], [-150, 1010], [216, 1080], [470, 965], [-330, 1222], [-40, 1250], [418, 1268], [-205, 1452], [190, 1462], [0, 1700]];
const STOPS = PAGE.map(([x, y]) => F(x, y)), GOAL = STOPS.length - 1;
const LINKS = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 5], [2, 6], [2, 3], [3, 7], [6, 7], [4, 8], [5, 8], [5, 9], [6, 9], [6, 10], [7, 10], [8, 11], [9, 11], [9, 12], [10, 12], [11, 13], [12, 13]];
const ROADS = LINKS.map(([i, j], k) => cable(STOPS[i], STOPS[j], (k % 2 ? 1 : -1) * 0.07));
const go = (i, j) => { const k = LINKS.findIndex((l) => l.includes(i) && l.includes(j)); return LINKS[k][0] === i ? ROADS[k] : [...ROADS[k]].reverse(); }, way = (list) => list.slice(1).flatMap((j, n) => go(list[n], j).slice(n ? 1 : 0));
const OPEN = routes(STOPS, LINKS, GOAL), ROUTE = walk(OPEN.next, 0), BREAK = LINKS.findIndex((l) => l.includes(ROUTE[2]) && l.includes(ROUTE[3])), SHUT = routes(STOPS, LINKS, GOAL, [BREAK]), DETOUR = [...ROUTE.slice(0, 3), ...walk(SHUT.next, ROUTE[2]).slice(1)]; // a card already past a stop obeys the next stop's pointer
const WAY = way(ROUTE), ROUND = way(DETOUR), FORK = length(way(ROUTE.slice(0, 3))), HALF = length(go(ROUTE[2], ROUTE[3])) / 2;

// ---- When. The head of the train is `h` along the road, and the cards follow GAP apart. The cable breaks while the third card is on it.
const GAP = 215, LEAD = 330, H = [-LEAD, FORK + 2 * GAP + 20, FORK + 3 * GAP + 186, length(ROUND) + 4 * GAP - 42], run = (d) => { const i = clamp(Math.floor(d), 0, 2); return lerp(H[i], H[i + 1], d - i); };
const SNAP = 1 + (HALF + 2 * GAP - (2 * GAP + 20)) / (H[2] - H[1]);

// ---- The sea: two coasts, and the cable between them. On the straight part it is cut open to show the glass.
const A = [-130, 2590], B = [300, 2866], T = 15, SEA = through([[0, 1700], [44, 1900], [70, 2090], [96, 2260], [72, 2396], [-44, 2484], [-164, 2538], A, P(A, B, 0.25), P(A, B, 0.5), P(A, B, 0.75), B, [330, 2910], [262, 2938], [140, 2950], [10, 2984], [-66, 3056], [-96, 3170], [-74, 3320], [0, 3560]], 10).map((p) => F(...p)), FAR = SEA.at(-1), iA = 70, iB = 110;
const COAST = [1812, 3440], shore = (x, y, seed) => y + 26 * Math.sin(x * 0.006 + seed * 2.1) + 13 * Math.sin(x * 0.017 + seed) + 5 * Math.sin(x * 0.051 + seed * 3);
// ---- The other side: the rack, the hall and the phone
const RACK = F(0, 3930), HALL = F(0, 4900), DOOR = [HALL[0], HALL[1] + 960, 0], PH = [0, 6420], ROWS = 5, COLS = 14, colX = (c) => (c - COLS / 2 + 0.5) * 178 + (c < COLS / 2 ? -58 : 58), rowY = (r) => (2 - r) * 292, MINE = [4, 8], BOX = [HALL[0] + colX(MINE[1]), HALL[1] + rowY(MINE[0]), 0];
const LANE = HALL[1] + rowY(MINE[0]) - 128, INTO = [RACK, DOOR, [HALL[0], LANE, 0], [BOX[0], LANE, 0]], INL = length(INTO);
const ASK = [[RACK[0], RACK[1] + 60], [FAR[0], FAR[1]], ...SEA.slice(-30, -4).reverse().map((p) => [p[0], p[1]])];
const FAN = 1.42, ROW = 1.24;

export default {
  flow: true, live: true, still: 0.6, cover: 0, thumb: 0,
  ask: "Press send and your message breaks up, crosses an ocean and comes back together before you look up.",
  opening: { d: 0 },
  frame: [-330, -300, 660, 600], tall: [-300, -300, 600, 640],
  title: { frame: [-345, -250, 690, 500], tall: [-350, -345, 700, 690], at: "bl", room: [0.27, 0.095, 1, 0.86], tallRoom: [0, 0.1, 1, 0.76] },
  stops: [
    { stop: "Finding the way", say: "The word leaves as five numbered cards. No stop on the road knows the whole map. Each one knows which cable is the next step, and its pointer shows it.", go: 0, set: { d: 1 }, frame: [-500, 610, 1010, 960], tall: [-440, 640, 880, 940], at: "l" },
    { say: "Cut a cable and the stops\nbeside it swing their pointers,\nso the next cards go around.\nCard 3 was on that cable\nand is lost.", set: { d: 2 }, frame: [-410, 930, 480, 400], tall: [-366, 900, 420, 440], at: "l" },
    { stop: "Getting there", say: "At the coast each card turns into flashes of light. They leave along a cable that lies on the floor of the sea.", go: 1, set: { d: 3 }, frame: [-280, 1535, 840, 560], tall: [-250, 1530, 500, 660], at: "br", on: "deep" },
    { say: "The cable is about as thick as a garden hose. Inside are strands of glass as thin as hairs. Light crosses the Atlantic in one of them in about three hundredths of a second.", set: { d: 4 }, frame: [-17, 2657, 193, 120], tall: [8, 2636, 150, 190], at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0.1, 1, 0.82], flood: "deep" },
    { say: "Four cards arrive and one place stays empty. The green notes that come back all say that number 3 is still missing, so your phone sends it again.", set: { d: 5 }, frame: [-330, 3490, 660, 490], tall: [-310, 3440, 620, 660], at: "l" },
    { stop: "Keeping it private", say: "Anyone along the way can turn a card over. All they find is nonsense, because your phone scrambled the letters first.", go: 2, set: { d: 6 }, frame: [-300, 3736, 600, 284], tall: [-292, 3560, 584, 460], at: "bl" },
    { stop: "At scale", say: "Your message is one of millions. They come in by one door and are shared out among thousands of cabinets. Halls like this stand near most big cities, so the last part of the trip is short.", go: 3, set: { d: 7 }, frame: [-860, 4806, 1500, 937], tall: [-330, 4560, 660, 1000], at: "bl", room: [0, 0, 1, 1] },
    { say: "Your friend's phone holds the only other key. It turns the letters back, sets the cards side by side, and the word is whole.", set: { d: 8 }, frame: [-350, 6145, 700, 540], tall: [-316, 6090, 632, 660], tallRoom: [0, 0.07, 1, 0.85], at: "r" },
  ],
  draw(g, s, env) {
    g.flood(env.look.ground);
    const { look, view, t } = env, d = s.d, near = (y0, y1) => view[3] > y0 && view[1] < y1, w = space(g, VIEW), main = w;
    if (near(COAST[0] - 80, COAST[1] + 90)) sea(g, look, view);

    // ---- your phone, and the rings it sends out
    if (near(-420, 620)) { waves(w, look, { at: F(0, 60), r: 1050, t, gap: 105, speed: 52, alpha: 0.42, thick: 2.4, from: 120 }); phone(w, look, { at: hover(w, [0, 0], 0), tilt: [["x", -5], ["y", 9], ["z", -4]], screen: (q) => composer(q, look, smooth(part(d, 0, 0.1))) }); }

    // ---- the web of stops
    // on a phone held upright the web waits below the title, and comes up while the first card is on its way
    const wait = env.tall ? 330 * (1 - phase(d, 0, 0.27)) : 0;
    if (near(500, 1860 + wait)) {
      const w = wait ? space(g, { ...VIEW, at: [0, wait] }) : main;
      const cut = phase(d, SNAP - 0.02, SNAP + 0.1), turned = phase(d, SNAP + 0.06, SNAP + 0.26);
      ROADS.forEach((points, k) => link(w, look, { points, cut: k === BREAK ? cut : 0 }));
      STOPS.forEach((at, i) => { const a = OPEN.next[i], b = SHUT.next[i], to = (j) => port(go(i, j)); stop(w, look, { at, ports: LINKS.filter((l) => l.includes(i)).map((l) => to(l[0] === i ? l[1] : l[0])).concat(i === GOAL ? [heading(at, SEA[4])] : []), point: i === GOAL ? heading(at, SEA[4]) : a === b ? to(a) : swing(to(a), to(b), turned), mast: i === 0, k: i === GOAL ? 1.25 : 1 }); });
      for (let i = 0; i < LINKS.length; i++) { const k = i; if (k === BREAK || LINKS[k].some((n) => n === 2 || n === 5 || n === 8 || n === 9)) continue; const u = mod(t * 0.09 + hash(i, 5), 1), p = along(ROADS[k], i % 2 ? u : 1 - u).p, e = smooth(Math.min(u, 1 - u) * 6); small(w, look, [...p, 0], i, 0.5 * e); }
      if (wait) w.done();
    }
    // ---- the cable under the sea
    if (near(1660, 3640)) wire(w, look, d, t);
    // ---- the far side
    if (near(3380, 4100)) { stop(w, look, { at: FAR, ports: [heading(FAR, SEA.at(-4)), heading(FAR, RACK)], point: heading(FAR, RACK), k: 1.25 }); link(w, look, { points: cable(FAR, RACK), trim: [94, 0] }); rack(w, look, { at: RACK }); }
    if (near(3900, 6150)) hall(w, look, d, t, view);
    if (near(6000, 6900)) { waves(w, look, { at: F(PH[0], PH[1] + 60), r: 1050, t: -t, gap: 105, speed: 52, alpha: 0.42, thick: 2.4, from: 120 }); phone(w, look, { at: hover(w, PH, 0), color: look.mint, tilt: [["x", -5], ["y", -9], ["z", 4]] }); const u = phase(d, 7.62, 7.96); key(w, look, { at: hover(w, [PH[0] - 92, PH[1] + 150], 90), k: 1.18, tilt: [["x", 180 * (1 - u)], ["z", -8]], layer: 2, shadow: true }); }

    // ---- the five cards
    const up = [];
    for (let i = N - 1; i >= 0; i--) { const c = where(w, i, d, t); if (!c || c.k < 0.03) continue; const page = w.p(c.at); if (page[1] < view[1] - 200 || page[1] > view[3] + 200) continue; if (c.foot) w.shadow(c.foot, 62 * c.k, 40 * c.k, 0.55); const free = !c.foot && c.layer == null; if (free) up.push(c); card(w, look, { layer: 3, shadow: !c.foot && !free, ...c, n: i + 1 }); }
    shadows(w, look, up, 2.5);
    // the note that asks for number 3
    const ask = part(d, 4.87, 5.32); if (ask > 0 && ask < 1) { const p = along(ASK, smooth(part(ask, 0.1, 1))).p, k = 0.86 * smooth(ask * 5) * (1 - smooth(part(ask, 0.82, 1))); if (k > 0.02) { w.shadow([...p, 0], 50 * k, 34 * k, 0.5); card(w, look, { at: stand(w, [...p, 34], 62 * k), n: 3, color: look.mint, address: "send again", k, layer: 3 }); } }
    w.done();
  },
};

/** Where card i is, how it is turned and what is written on it. */
function where(w, i, d, t) {
  const sway = Math.sin(t * 1.3 + i * 0.9);
  if (d < 3.6) {
    const fork = i > 2, lost = i === 2, road = fork ? ROUND : WAY, all = length(road), e = run(d) - i * GAP - (i === 4 ? 130 * smooth(part(d, SNAP, 2)) * (1 - smooth(part(d, 2, 3))) : 0), q = lost ? Math.min(e, FORK + HALF - 8) : e;
    if (q >= all) return null;
    const on = (x) => { const p = along(road, clamp(x / all)).p, m = Math.min(...STOPS.map((c, k) => dist(c, p) / (k === GOAL ? 1.25 : 1))); return [...p, 14 + 24 * smooth(1.5 - m / 60)]; };
    if (q < 0) {
      const u = clamp(1 + q / LEAD), v = smooth(u), a = (i - 2) * 15.5, r = (a * Math.PI) / 180, from = hover(w, [Math.sin(r) * 480, 452 - Math.cos(r) * 480 + sway * 3 * (1 - v)], 60 + i * 24), to = stand(w, on(0), CARD.h / 2), k = lerp(FAN, 1, v), at = from.map((c, n) => lerp(c, to[n], v));
      return { at: hoverBy(w, at, [Math.sin(v * Math.PI) * 90, 0]), letter: MESSAGE[i], turn: 1 - smooth(part(u, 0.1, 0.7)), tilt: [["z", -a * (1 - v)]], k };
    }
    const p = on(q), sink = smooth(part(q, all - 70, all)), fell = lost ? phase(d, SNAP + 0.02, SNAP + 0.2) : 0;
    const at = stand(w, [p[0], p[1], p[2] * (1 - fell)], (CARD.h / 2) * (1 - 0.45 * fell) * (1 - sink));
    return { at: fell ? hoverBy(w, at, [128 * fell, 4 * fell]) : at, foot: [p[0], p[1], 0], turn: 0, tilt: fell ? [["z", -66 * fell], ["x", -34 * fell]] : [], k: 1 - sink  , ...(fell ? { foot: null } : {}) };
  }
  // out of the cable and into the rack: 1, 2, 4, 5, and 3 once it has been sent again
  const order = [0, 1, 3, 4, 2].indexOf(i), t0 = i === 2 ? 5.24 : 4.5 + order * 0.07, slot = rackSlot(w, { at: RACK }, i);
  if (d < t0) return null;
  const letter = SCRAMBLED[i];
  if (d < 6.2) { const u = part(d, t0, t0 + 0.24), v = smooth(u), up = stand(w, [FAR[0], FAR[1], 40], 40), at = up.map((c, n) => lerp(c, slot[n], v)); return { at: hoverBy(w, at, [0, -70 * Math.sin(v * Math.PI)]), letter, turn: phase(d, 5.5 + i * 0.05, 5.74 + i * 0.05), k: lerp(0.15, 1, smooth(u * 2.4)), layer: u < 1 ? 3 : 0, depth: u < 1 ? undefined : w.depth(RACK) }; }
  // through the door and along to one cabinet
  const K = 0.92, start = 6.2 + i * 0.05, f = smooth(part(d, start, start + 0.16)), step = 176, q = lerp(-step * 4 - 60, INL + 40, 1 - (1 - part(d, 6.24, 7)) ** 2) - i * step, last = lerp(0, 1, part(d, 7, 7.3)), s = clamp(d < 7 ? q : lerp(q, INL, last), 0, INL);
  if (d < 7.12 + i * 0.05) { const p = along(INTO, s / INL).p, to = stand(w, [...p, 14], (CARD.h * K) / 2); return { at: slot.map((c, n) => lerp(c, to[n], f)), letter, turn: 1 - f, k: lerp(1, K, f), foot: f > 0.98 ? [...p, 0] : null }; }
  const u = part(d, 7.12 + i * 0.05, 7.62 + i * 0.05), v = smooth(u), p = along(INTO, s / INL).p, from = stand(w, [...p, 14], (CARD.h * K) / 2), to = hover(w, [PH[0] + (i - 2) * CARD.w * ROW, PH[1] - 50 + sway * 2], 60 + i * 2), back = Math.round(part(d, 7.66 + i * 0.03, 7.84 + i * 0.03) * (KEY.charCodeAt(i) - 97));
  return { at: hoverBy(w, from.map((c, n) => lerp(c, to[n], v)), [120 * Math.sin(v * Math.PI) * (1 - i / 5), 0]), letter: scramble(letter, String.fromCharCode(97 + back), -1), turn: smooth(part(u, 0.35, 0.9)), k: lerp(K, ROW, v) };
}
const hoverBy = (w, p, [x, y]) => { const a = F(0, 0), b = F(x, y); return [p[0] + b[0] - a[0], p[1] + b[1] - a[1], p[2]]; };
/** Somebody else's card. */
const small = (w, look, p, i, k = 0.5) => { if (k < 0.16) return; w.shadow(p, 60 * k, 40 * k, 0.5); card(w, look, { at: stand(w, [p[0], p[1], 14], 62 * k), n: 1 + (i * 7) % 9, color: [look.sky, look.paper][i % 2], address: `198.51.100.${10 + ((i * 37) % 200)}`, k }); };
/** The bottom of a messaging screen: a line to write on and the button that sends it. */
function composer(g, look, sent) { g.rect(-92, 168, 146, 38, { r: 19, stroke: look.navy, thick: 2, alpha: 0.55 }).circle([78, 187], 19 - 2 * Math.sin(sent * Math.PI), { fill: look.coral, stroke: look.edge, width: 1.1 }); }

function sea(g, look, [x0, , x1]) {
  const xs = range(70, (i) => lerp(x0 - 20, x1 + 20, i / 69)), band = (a, b, sa, sb) => [...xs.map((x) => [x, shore(x, a, sa)]), ...[...xs].reverse().map((x) => [x, shore(x, b, sb)])];
  // the edge of the land, then the floor in steps, as on a sea chart
  g.poly(band(COAST[0] - 2, COAST[0] + 40, 1, 1), { fill: shade(look.ground, -0.42) });
  [0, 1, 2, 3].forEach((k) => g.poly(band(COAST[0] + [30, 92, 178, 292][k], COAST[1] - [0, 58, 134, 236][k], 1 + k * 0.35, 5 + k * 0.35), { fill: mix(shade(look.ground, -0.18), look.deep, [0.25, 0.55, 0.8, 1][k]), stroke: look.sky, width: 0.9, alpha: 1 }));
  g.line([xs.map((x) => [x, shore(x, COAST[0], 1)]), xs.map((x) => [x, shore(x, COAST[1], 5)])], { stroke: look.edge, width: 1.3 });
}
/** The cable across the sea, opened in the middle of its straight part. */
function wire(w, look, d, t) {
  const bare = phase(d, 3.3, 3.75) * (1 - phase(d, 4.3, 4.7)), up = (p) => [p[0], p[1], T], a = up(F(...A)), b = up(F(...B)), dir = heading(a, b), all = dist(a, b), u = [Math.cos((dir * Math.PI) / 180), Math.sin((dir * Math.PI) / 180)], at = (q) => [a[0] + u[0] * q, a[1] + u[1] * q, T], c0 = all * 0.36, reach = 3, x3 = T * 4.5 * bare, tip = x3 + T * 4.2 * bare * reach, c1 = c0 + tip + x3;
  link(w, look, { points: SEA.slice(0, iA + 1).map((p) => [...p, 0]), trim: [94, 0], r: T, color: look.navy }); link(w, look, { points: SEA.slice(iB).map((p) => [...p, 0]), trim: [0, 94], r: T, color: look.navy });
  w.line([[...at(0).slice(0, 2), 0], [...at(all).slice(0, 2), 0]].map((p) => [p[0] + 8, p[1] - 10, 0]), { stroke: look.edge, thick: T * 2, alpha: 0.4, layer: -1 });
  // strand 2 carries the message: the eight bits of each scrambled letter, over and over. The others carry other people's.
  const bits = [...SCRAMBLED].flatMap((c) => [...bitsOf(c), 0, 0, 0]), other = (i) => (n) => hash(mod(n, 97) + i * 131, 3) > 0.7, lit = (i, v) => { const n = Math.floor(v * 30 - t * 5 * (1 + (i % 3) * 0.12)); return i === MAIN ? bits[mod(-n, bits.length)] : 0.8 * other(i)(n); };
  seaCable(w, look, { at: at(c0), turn: [["z", dir]], r: T, back: c0, bare, reach, gather: true, flashes: lit, tint: (i) => (i === MAIN ? look.coral : look.flash) });
  seaCable(w, look, { at: at(c1), turn: [["z", dir + 180]], r: T, back: all - c1, bare, strands: false });
  // the cards that have gone under, as short bursts of light along the cable
  if (d > 2 && d < 5.6) { const L = length(SEA); for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { if (i === 2) continue; const p = mod(t * 210 + ((i > 2 ? i - 1 : i) + k * 4) * (L / 8), L), q = along(SEA, p / L); if (bare > 0.05 && dist(q.p, at((c0 + c1) / 2)) < (c1 - c0) / 2 + 40) continue; const bt = bitsOf(SCRAMBLED[i]); bt.forEach((on, n) => { if (!on) return; const e = along(SEA, clamp((p - n * 11) / L)).p, page = w.p([...e, T]); w.paint([...e, T], () => w.g.circle(page, 4.2, { fill: mix(look.coral, look.flash, 0.35) }).glow(page, 26, look.coral, 0.55), { layer: 1 }); }); } }
}
const MAIN = 2;
/** One door, and row after row of cabinets behind it. */
function hall(w, look, d, t, view) {
  const line = (pts, o = {}) => w.line(pts, { stroke: look.sky, thick: 5, alpha: 0.75, layer: -1, ...o }), X = HALL[0], Y = HALL[1], x0 = X + colX(0) - 60, x1 = X + colX(COLS - 1) + 60;
  link(w, look, { points: cable(RACK, DOOR, 0, 30), trim: [0, 98], layer: -0.5 }); line([[DOOR[0], DOOR[1] - 90, 0], [X, LANE, 0]]); for (let r = 0; r < ROWS; r++) line([[x0, Y + rowY(r) - 128, 0], [x1, Y + rowY(r) - 128, 0]]);
  stop(w, look, { at: DOOR, ports: [heading(DOOR, RACK), heading(DOOR, INTO[2])], point: heading(DOOR, INTO[2]), k: 1.3 });
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const at = [X + colX(c), Y + rowY(r), 0], p = w.p(at), hot = r === MINE[0] && c === MINE[1]; if (p[0] < view[0] - 160 || p[0] > view[2] + 160 || p[1] < view[1] - 60 || p[1] > view[3] + 260) continue;
    cabinet(w, look, { at, color: hot ? mix(look.flash, look.paper, 0.35) : look.navy, on: range(6, (i) => (hot ? 1 : hash(r * 41 + c * 7 + i + Math.floor(t * 1.4 + hash(i + c, 9)) * 13, 4) > 0.6)), plain: !hot, open: hot ? { 3: 0.85 * phase(d, 6.75, 6.95) } : {} });
    if (hot) w.shadow(at, 150, 130, 0.5);
  }
  for (let i = 0; i < 16; i++) { const r = i % ROWS, sd = i % 2 ? 1 : -1, u = mod(t * 0.05 + hash(i, 8), 1), a = (sd > 0 ? x1 : x0) - X, p = [X + a * u, Y + rowY(r) - 128, 0]; if (r === MINE[0] && sd > 0) continue; small(w, look, p, i, 0.62 * smooth(Math.min(u, 1 - u) * 8)); }
}
