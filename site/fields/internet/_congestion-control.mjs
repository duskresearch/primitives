// Drawing for the Congestion control page: the crowded stop, the tray of notes, and the rows of piles.
import { add3, space } from "../../engine/solid.mjs";
import { along, clamp, lerp, length, mod, part, phase, polar, rad, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { MESSAGE, VIEW, cable, card, floor, link, port, rack, rackSlot, stand, stop } from "./parts.mjs";
export { VIEW, link };

export const N = 28, T = 18, LINE = (tall) => (tall ? 7 : 14), ROOM = 8; // trips, the thickness of a card, piles to a line, cards that fit on the stop
export const flat = space({ look: { ink: "#000", edge: "#000" } }, VIEW), F = (x, y) => floor(flat, [x, y]);
const STEP = 122;
/** How far down the page the two senders stand, below the one. */
export const under = (tall) => (tall ? 1900 : 1270);
const BELOW = [false, true].map((tall) => F(0, under(tall)));

// ---- The rule
/** Two senders and one cable. Each trip gives what was sent and whether the cable overflowed. first 0 leaves the second sender out. */
const known = new Map();
function trips(cap, first) {
  const name = cap * 100 + first; if (known.has(name)) return known.get(name);
  let a = 1, b = first ? Math.min(first, cap - 1) : 0; const out = [];
  for (let i = 0; i < N; i++) { const over = a + b > cap; out.push({ a, b, over }); if (over) { a = Math.max(1, Math.floor(a / 2)); b = first ? Math.max(1, Math.floor(b / 2)) : 0; } else { a++; if (first) b++; } }
  known.set(name, out); return out;
}
/** The same while a grip slides from one whole number to the next: part of one plan and part of the other. */
function plan(cap, first) {
  const c = Math.floor(cap + 1e-6), f = Math.floor(first + 1e-6), u = clamp(cap - c), v = clamp(first - f), four = [[c, f, (1 - u) * (1 - v)], [c + 1, f, u * (1 - v)], [c, f + 1, (1 - u) * v], [c + 1, f + 1, u * v]].filter((q) => q[2] > 1e-4);
  if (four.length === 1) return trips(c, f).map((q) => ({ ...q, over: +q.over }));
  return range(N, (i) => four.reduce((o, [x, y, k]) => { const q = trips(x, y)[i]; return { a: o.a + q.a * k, b: o.b + q.b * k, over: o.over + q.over * k }; }, { a: 0, b: 0, over: 0 }));
}
export const finish = (s) => { const { a, b } = trips(Math.round(s.cap), Math.round(s.first)).at(-1); return a === b ? `After 28 trips both send ${a}.` : `After 28 trips blue sends ${b} and coral ${a}, one card apart.`; };

// ---- Where the piles stand
export const spot = (i, tall, two) => { const r = Math.floor(i / LINE(tall)), o = two ? BELOW[+tall] : [0, 0], gap = two ? (tall ? 474 : 540) : 430; return [(i - r * LINE(tall)) * STEP + r * gap * 0.4452 + o[0], -r * gap + o[1], 0]; };
/** The two posts of a line, for as many piles as have come. They stand behind the piles, so a pile that is too tall hides the wire. */
export const ends = (r, tall, n, two) => { const a = spot(r * LINE(tall), tall, two), k = clamp(n - r * LINE(tall), 1, LINE(tall)); return [[a[0] - 118, a[1] + 78], [a[0] + (k - 1) * STEP + 118, a[1] + 78]]; };
// The page rests at these numbers of trips. Between two of them the piles come one after another, and each has stopped before the page does.
const RESTS = { one: [0, 5, 14, N], two: [0, 3, 4, 14, N] };
/** How far pile i has come, and how far the card it lost has gone. */
function when(n, rests, i) {
  const k = rests.findIndex((v) => i < v), a = rests[k - 1], b = rests[k], K = b - a, W = K > 1 ? 0.4 : 1, t = part(n, a, b), t0 = K > 1 ? ((i - a) / (K - 1)) * (1 - W) : 0, end = t0 + W;
  return { come: part(t, t0, end), gone: i < b - 1 ? part(t, end, Math.min(1, end + 0.3)) : rests[k + 1] ? part(n, b, b + (rests[k + 1] - b) * (rests[k + 1] - b > 1 ? 0.25 : 0.62)) : 0 };
}

const RIM = range(4).flatMap((q) => range(4, (i) => polar(9, rad(q * 90 + i * 30), [[41, 53], [-41, 53], [-41, -53], [41, -53]][q])));
/** A card lying flat. */
const lay = (w, at, color, o = {}) => w.extrude({ at, shape: RIM, h: T - 3, smooth: true, color, side: shade(color, 0.02), width: 0.9, ...o });
const on = (w, at, turn, depth, draw, o) => { const c = Math.cos(rad(turn)), q = Math.sin(rad(turn)); w.decal(at, [c, q, 0], [q, -c, 0], draw, { nudge: depth + 0.01 - w.depth(at), ...o }); };
const face = (w, look, at, text, depth, color, alpha = 1) => on(w, at, 0, depth, (g) => g.with({ alpha }, () => g.poly([[-26, -46], [26, -46], [36, -36], [36, 46], [-36, 46], [-36, -36]], { fill: look.paper, stroke: shade(color, -0.3), thick: 1.2 }).type(text, [0, 5], 66, { fill: look.edge })));
/** The other side of a lost card: a letter of somebody's message. */
const mark = (w, look, at, turn, text, depth, color, ours, o = {}) => on(w, at, turn, depth, (g) => g.with({ alpha: o.alpha }, () => g.rect(-42, -54, 84, 108, { r: 5, stroke: shade(color, -0.3), thick: 1.4 }).type(text, [0, 26], 96, { fill: ours ? look.paper : look.edge, base: "alphabetic" })), { layer: o.layer });

/** One pile for each trip, coral below and blue on top. Piles slide in from the front of the table. Two senders have a wire at the most the cable can carry. */
export function row(w, look, { n, cap, first, two, tall, view }) {
  const rests = two ? RESTS.two : RESTS.one, L = LINE(tall), count = tall ? N : two ? N - 2 : N - 2, all = two ? plan(cap, first) : trips(cap, 0).map((q) => ({ ...q, over: +q.over })), P = [];
  // how far in front of its place a pile still is: it starts below the foot of the page
  const away = (i, come, h) => { if (come >= 1) return 0; const p = w.p(spot(i, tall, two)); return Math.max(0, (view[3] + h * T * 0.7 + 70 - p[1]) / 0.657) * (1 - come) ** 2.6; };
  for (let i = 0; i < count; i++) {
    const { come, gone } = when(n, rests, i); if (come <= 0) continue; const q = all[i], a = Math.round(q.a), b = Math.round(q.b), [x, y0] = spot(i, tall, two), y = y0 - away(i, come, a + b), p = w.p([x, y, 0]);
    P[i] = { x, y, D: w.depth([x, y, 0]) }; if (p[0] < view[0] - 160 || p[0] > view[2] + 160 || p[1] < view[1] - 260 || p[1] > view[3] + 380) continue;
    pile(w, look, { x, y, a, b, i, lost: q.over * gone, over: q.over });
  }
  if (two) for (let r = 0; r * L < count; r++) {
    const lead = when(n, rests, r * L).come; if (lead <= 0) break;
    const dy = away(r * L, lead, 14), [a, b] = ends(r, tall, Math.min(n, count), two).map(([x, y]) => [x, y - dy]), h = cap * T, D0 = w.depth([a[0] + 118, a[1] - 78, 0]), at = (x) => D0 + ((x - a[0] - 118) * -0.283 + 44);
    const stops = [a[0]]; for (let x = a[0] + 118; x < b[0] - 60; x += STEP) stops.push(x); stops.push(b[0]);
    // in pieces, so that each is behind the piles beside it and in front of the line above
    for (let j = 1; j < stops.length; j++) { const u = [stops[j - 1], a[1]], v = [stops[j], a[1]], d = at(Math.max(stops[j - 1], a[0] + 118)), o = { depth: d, cap: "butt" }; w.line([[...u, h], [...v, h]], { stroke: look.edge, thick: 7.4, ...o }).line([[...u, h], [...v, h]], { stroke: look.brass, thick: 4.8, ...o, depth: d - 0.01 }).line([[...u, h + 1.2], [...v, h + 1.2]], { stroke: shade(look.brass, 0.5), thick: 1.5, ...o, depth: d - 0.02 }); }
    for (const p of [a, b]) { const d = at(p === a ? a[0] + 118 : b[0] - 118) - 0.1; w.shadow([...p, 0], 34, 34, 0.6); w.cylinder({ at: [...p, 0], r: 16, h: 8, color: look.navy, n: 32, depth: d }).cylinder({ at: [...p, 8], r: 5, h: h + 6, color: look.brass, gloss: 0.5, n: 20, depth: d - 0.1 }).sphere({ at: [...p, h + 18], r: 10, color: look.brass, depth: d - 0.2 }); }
  }
}
/** A pile. A lost card is pulled out from inside it, clears the front and falls to the floor. The cards above it settle. */
function pile(w, look, { x, y, a, b, i, lost, over }) {
  const top = w.depth([x, y, 0]); let e = 0; const next = () => top - 0.004 * ++e, sink = T * phase(lost, 0.5, 0.76), color = b ? look.sky : look.coral, loses = over > 0.001;
  w.shadow([x + 14, y - 14, 0], 105, 110, 0.55);
  const put = (j, c, low = 0) => lay(w, [x, y, j * T - low], c, { depth: next() });
  // the coral cards, the one that is lost among them, then the blue ones
  const inner = loses ? (b ? a - 1 : a - 2) : a; let down = 0;
  for (let j = 0; j < a; j++) { if (j === inner) { if (b) band(w, look, x, y - 53, (a - 1) * T - 3, a, next()); drawn(w, look, x, y, j, look.coral, i, 0, lost, next); down += sink; } else put(j, look.coral, down); }
  if (b && !loses) band(w, look, x, y - 53, a * T - 3, a, next());
  for (let j = 0; j < b; j++) { if (loses && j === b - 2) { drawn(w, look, x, y, a + j - down / T, look.sky, i, 1, lost, next); down += sink; } else put(a + j, look.sky, down); }
  face(w, look, [x, y, (a + b) * T - 3 - down], String(b || a), next(), color);
}
/** A card on its way out of the pile: lost goes from 0, in its place, to 1, on the floor in front. */
function drawn(w, look, x, y, j, c, i, blue, lost, next) {
  const far = blue ? 182 : 158, out = far * (0.35 * lost + 0.65 * smooth(lost)), fall = clamp((out - 108) / (far - 108)), q = [x + (blue ? 12 : -44) * fall, y - out, j * T * (1 - fall ** 2)], turn = (blue ? -24 : 28) * fall, dull = mix(c, look.navy, 0.3 * fall);
  if (fall > 0) w.shadow([q[0], q[1], 0], 80, 80, 0.45 * fall);
  lay(w, q, dull, { turn: [["z", turn]], depth: next() }); mark(w, look, [q[0], q[1], q[2] + T - 3], turn, blue ? "yarn"[i % 4] : MESSAGE[i % 5], next(), dull, !blue);
}
/** A paper band around the coral cards, with their number on it. */
function band(w, look, x, y, h, n, depth) { if (h < 4) return; const o = [x, y - 9.2, h / 2]; w.decal(o, [1, 0, 0], [0, 0, -1], (g) => { g.rect(-21, -h / 2, 42, h, { fill: look.paper, stroke: look.edge, width: 0.9 }); g.with({ scale: [1.15, 1.35] }, () => g.type(String(n), [0, 1], Math.min(40, h * 0.88), { fill: shade(look.coral, -0.2), weight: 600 })); }, { nudge: depth + 0.01 - w.depth(o) }); }

// ---- The stop, with a thick cable in and a thin one out. The thin one runs on, past the two senders and off the page
const HUB = F(-2300, 40), K = 2.05, IN = cable(F(-3260, -250), HUB, 0.05, 30), TOP = 34 * K, GONE = [false, true].map((tall) => { const y = under(tall); return through([[-2300, 40], [-1900, 235], [-1560, 262], [-1270, 400], [-1070, 640], [-960, 860], [-850, y * 0.86], [-830, y * 1.12], [-760, y * 1.9]], 12).map((p) => F(...p)); });
export const TRAY = [F(-800, 150), F(-700, 150)]; // where the tray stands, and where on a tall screen
const NAVE = [IN, ...GONE].map(length), INTO = 70 * K, EVERY = 1.25;
const hue = (look, n) => [look.coral, look.sky, look.paper, look.sky, look.coral, look.paper, look.sky][mod(n * 3 + 1, 7)];
/** A card riding on a cable, d along it. It shrinks into the socket at one end and grows out of the one at the other. */
function ride(w, look, points, len, d, n, k, view) {
  const last = points !== IN, e = smooth(Math.min(d - (last ? INTO : 0), len - (last ? 0 : INTO) - d) / 64); if (e < 0.03) return;
  const p = [...along(points, d / len).p, 0], q = w.p(p); if (view && (q[0] < view[0] - 90 || q[0] > view[2] + 90 || q[1] < view[1] - 60 || q[1] > view[3] + 120)) return; const c = hue(look, n);
  w.shadow(p, 60 * k, 40 * k, 0.5); card(w, look, { at: stand(w, [p[0], p[1], 34], 62 * k * e), n: 1 + mod(n * 5, 9), color: c, address: c === look.coral ? undefined : `198.51.100.${10 + mod(n * 37, 200)}`, k: k * e, layer: 3 });
}
/** The thin cable, and what the stop has passed on. */
export function OUT(w, look, t, view, tall) {
  const points = GONE[+tall], M = NAVE[1 + tall], many = Math.floor((M - INTO) / 256); link(w, look, { points, trim: [75 * K, 0], r: 6 });
  for (let i = 0; i < many; i++) ride(w, look, points, M, INTO + mod(t / EVERY / 2 + i, many) * 256, i - Math.floor((t / EVERY / 2 + i) / many) * many, 0.72, view);
}
/** The stop whose pile is filling up. Two cards come in for each one that leaves. */
export function crowded(w, look, s, t) {
  const D = w.depth(HUB), level = Math.min(ROOM, Math.ceil(s.fill - 1e-6));
  link(w, look, { points: IN, trim: [0, 75 * K], r: 19 }); stop(w, look, { at: HUB, k: K, ports: [port(IN, true), port(GONE[0])] });
  for (const [x, y] of [[-62, 74], [62, 74]]) post(w, look, x, y, D - 9);
  // the newest card comes down onto the pile
  for (let j = 0; j < level; j++) { const f = clamp(s.fill - j), z = TOP + j * T + 170 * (1 - f) ** 2, a = clamp(f * 5), d = D - 10 - j * 0.02; lay(w, [HUB[0], HUB[1], z], hue(look, j), { depth: d, alpha: a }); if (j > level - 3) face(w, look, [HUB[0], HUB[1], z + T - 3], String(j + 1), d - 0.01, hue(look, j), a); }
  for (const [x, y] of [[-62, -74], [62, -74]]) post(w, look, x, y, D - 11);
  for (let i = 0; i < 7; i++) { const u = t / EVERY + i; ride(w, look, IN, NAVE[0], NAVE[0] - INTO - mod(-u, 7) * 128, Math.floor(u / 7) * 7 - i, 0.72); }
  // cards that no longer fit: two on the floor, and one on its way down
  if (s.fill > ROOM) [[-10, -290, 24], [150, -235, -30], [-150, -250, -12]].forEach(([x, y, turn], i) => {
    const turnOut = part(s.fill, ROOM + i * 0.2, ROOM + 0.6 + i * 0.2), u = mod(t / EVERY / 6 + i / 3 + 0.3, 1), v = part(u, 0, 0.42) * turnOut, z = lerp(TOP + ROOM * T + 6, 0, v ** 2), r = Math.sin((v * Math.PI) / 2), q = [HUB[0] + x * r, HUB[1] + y * r, z], n = i + 3, c = n % 3 ? look.sky : look.coral, alpha = clamp(turnOut * 6) * (1 - part(u, 0.86, 1)); if (alpha <= 0) return;
    w.shadow([q[0], q[1], 0], 80, 80, 0.4 * v * alpha); lay(w, q, c, { turn: [["z", turn * v]], layer: 2, alpha, depth: w.depth(q) }); mark(w, look, [q[0], q[1], q[2] + T - 3], turn * v, c === look.coral ? MESSAGE[n % 5] : "yarn"[n % 4], w.depth(q) - 0.5, c, c === look.coral, { layer: 2, alpha });
  });
}
function post(w, look, x, y, depth) { w.cylinder({ at: [HUB[0] + x, HUB[1] + y, TOP], r: 5, h: ROOM * T + 6, color: look.brass, gloss: 0.5, n: 20, depth }).sphere({ at: [HUB[0] + x, HUB[1] + y, TOP + ROOM * T + 12], r: 8.5, color: look.brass, depth: depth - 0.1 }); }

/** The tray on the sender's side. The notes come down the cable, spread out and drop into their places. The fifth never comes. */
export function notes(w, look, at, back) {
  const D = w.depth(at), page = w.p(at), o = F(0, 0), move = (p, x, y) => { const q = F(x, y); return [p[0] + q[0] - o[0], p[1] + q[1] - o[1], p[2]]; };
  link(w, look, { points: through([[page[0] + 250, page[1] - 1300], [page[0] + 96, page[1] - 800], [page[0] - 6, page[1] - 380], [page[0], page[1]]], 10).map((p) => F(...p)), trim: [0, 4], r: 7, layer: -0.5 });
  rack(w, look, { at, count: 6 });
  [0, 1, 2, 3, 5].forEach((i, k) => { const u = part(back, 0.2 + k * 0.1, 0.6 + k * 0.1); if (u <= 0) return; const v = 1 - (1 - u) ** 2, slot = rackSlot(w, { at, count: 6 }, i), side = -(i - 2.5) * 112 * (1 - smooth(part(v, 0.5, 0.9))) + 150 * (1 - v) ** 2; card(w, look, { at: move(slot, side, -900 * (1 - v)), n: i + 1, color: look.mint, address: "got it", depth: D - k * 0.05 }); });
}
