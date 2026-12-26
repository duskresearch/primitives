// The deck on the riffle shuffle page: the shuffle itself, the cards bending and falling in space, the ribbons with a thread for every card, and the board they end up on.
import { clamp, hash, lerp, part, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

export const N = 52, S = 24, CARD = 40, TALL = 58, MOST = 10, MARK = 8, WIDE = N * S + CARD - S, MID = WIDE / 2;
/** One riffle, the way Gilbert, Shannon and Reeds described it: cut near the middle (52 coin flips), then drop cards from the bottom of either part, more often from the bigger one. Index 0 is the top card. */
function riffle(deck, seed) {
  let cut = 0; for (let i = 0; i < N; i++) if (hash(i, seed) < 0.5) cut++;
  let a = cut, b = N - cut; const out = [], fall = []; // fall lists the cards in the order they land
  for (let i = 0; i < N; i++) { const left = hash(i + 100, seed) * (a + b) < a; const id = left ? deck[--a] : deck[cut + --b]; fall.push({ id, left, rank: left ? cut - 1 - a : N - cut - 1 - b }); out.unshift(id); }
  const side = []; for (const f of fall) side[f.id] = f.left; // which part each card was in
  return { deck: out, fall, cut, side };
}
const kept = new Map();
/** Ten riffles of one new deck: decks[0] is in order, riffles[m] turns decks[m] into decks[m + 1], where[m][id] is a card's place. */
export function session(seed) {
  if (!kept.has(seed)) { const decks = [range(N, (i) => i)], riffles = []; for (let m = 0; m < MOST; m++) { const r = riffle(decks[m], seed * 1000 + m); riffles.push(r); decks.push(r.deck); } kept.set(seed, { decks, riffles, where: decks.map((d) => { const w = []; d.forEach((id, i) => (w[id] = i)); return w; }) }); }
  return kept.get(seed);
}
/** The runs hiding in deck m: cards that started side by side and still come in that order. run[id] says which one a card is in. */
export function runsIn(run, m) { const w = run.where[m], out = [0]; for (let id = 1; id < N; id++) out[id] = out[id - 1] + (w[id] < w[id - 1] ? 1 : 0); return out; }
/** How often an expert who sees the whole deck can tell it from a truly random one, in 100 tries. From the Bayer and Diaconis formula, worked out exactly for 52 cards. */
export const EXPERT = [100, 100, 100, 100, 100, 96, 81, 67, 58, 54, 52];
export const hue = (look, k) => (k < 0.5 ? mix(look.brass, look.rose, k * 2) : mix(look.rose, look.indigo, k * 2 - 1));

// ------------------------------------------------------------- the deck in space
// Lengths here are in tenths of a millimeter or so: a card is 230 long, 150 wide and 2.5 thick. x runs to the right, y away from the reader, z up from the table.
const L = 230, W = 150, T = 2.5, OVER = 40, STEPS = 22, HOLD = 0.92, IN = L - OVER, ROUND = 10, HALF = 0.5;
/** Where every card is at time p of riffle m. p 0: two flat packets. 0.1: thumbs lift. 0.72: all fallen. 0.88: pushed square. 1: cut again. */
function cards(run, m, p) {
  const { fall } = run.riffles[m], next = run.riffles[(m + 1) % 7], then = run.decks[m + 1], bend = smooth(part(p, 0, 0.1)), push = smooth(part(p, 0.74, 0.87)), split = smooth(part(p, 0.9, 1)), out = [];
  // when the shuffle starts over, the cards take the colors of a new deck, so match them by place and not by name
  const after = m === 6 ? null : new Map(next.fall.map((f) => [f.id, f])), place = (id) => (after ? after.get(id) : then.indexOf(id) < next.cut ? { left: true, rank: next.cut - 1 - then.indexOf(id) } : { left: false, rank: N - 1 - then.indexOf(id) });
  fall.forEach(({ id, left, rank }, b) => {
    const at = 0.1 + 0.52 * (b / N), e = part(p, at, at + 0.1) ** 2, sg = left ? -1 : 1, th = HOLD * bend * (1 - e), pts = []; let x = 0, z = 0;
    for (let i = 0; i <= STEPS; i++) {
      const u = i / STEPS, v = part(u, 0.3, 1), ang = th * (2 * v - v * v), low = lerp(rank, b, Math.max(smooth(part(u, 0.3, 0.75)) * e, push)) * T;
      if (i) { x += (Math.cos(ang) * L) / STEPS; z += (Math.sin(ang) * L) / STEPS; }
      pts.push([sg * (IN + OVER * (1 - bend) - x + Math.sin(ang) * rank * T - push * (IN - L / 2)), z + (th > 0 ? lerp(low, rank * T * Math.cos(ang), 1 - e) : low)]);
    }
    let order = b;
    if (split > 0) { const f = place(id), to = (f.left ? -1 : 1) * (L / 2), lift = f.left ? Math.sin(Math.PI * split) * 36 : 0, from = N - 1 - then.indexOf(id); for (const q of pts) { q[0] += to * split; q[1] = lerp(from, f.rank, f.left ? part(split, 0.5, 1) : 0) * T + lift; } order = f.left ? 100 + f.rank : f.rank; }
    out[id] = { id, pts: left ? pts : [...pts].reverse(), order, left, rank, held: th > 0.98 * HOLD, down: e >= 1 && split === 0 };
  });
  return out;
}
const between = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
const CORNER = range(5, (i) => [1 - Math.sin((i * Math.PI) / 8), 1 - Math.cos((i * Math.PI) / 8)]);
/** The outline of a card with rounded corners, from its two long edges. fs is the corner as a share of the first step along, fc as a share of the way across. */
function outline(A, B, fs, fc) {
  const n = A.length - 1, cap = (a, a1, b) => CORNER.map(([s, c]) => { const u = between(a, a1, s * fs), v = between(a, b, c * fc); return [u[0] + v[0] - a[0], u[1] + v[1] - a[1]]; });
  return [...cap(A[0], A[1], B[0]).reverse(), ...A.slice(1, -1), ...cap(A[n], A[n - 1], B[n]), ...cap(B[n], B[n - 1], A[n]).reverse(), ...B.slice(1, -1).reverse(), ...cap(B[0], B[1], A[0])];
}
/** Two packets riffled together, seen from low in front. */
function bent(g, look, run, see, time) {
  const m = Math.floor(time) % 7, k = see.k, list = cards(run, m, time % 1).sort((a, b) => a.order - b.order), back = m === 6 ? smooth(part(time % 1, 0.88, 0.99)) : 0, y0 = -W / 2, y1 = W / 2;
  const tone = (id) => { const own = hue(look, id / (N - 1)); return back ? mix(own, hue(look, run.where[7][id] / (N - 1)), back) : own; };
  g.poly(list.map(({ pts }) => [...pts.map(([x, z]) => see.p(x + 6 + z * 0.27, y0 - 6, 0)), ...pts.map(([x, z]) => see.p(x + 14 + z * 0.27, y1 - 8, 0)).reverse()]), { fill: look.shadow, alpha: 0.4 });
  const twin = new Map(list.map((c) => [`${c.left}${c.rank}`, c]));
  for (const { id, pts, left, rank, held, down } of list) {
    const over = twin.get(`${left}${rank + 1}`), hid = over && ((held && over.held) || (down && over.down)), c = tone(id), front = pts.map(([x, z]) => see.p(x, y0, z)), rear = pts.map(([x, z]) => see.p(x, y1, z)), a = front[0], b = front.at(-1), lit = range(6, (i) => { const j = Math.round((i / 5) * STEPS), q = Math.min(STEPS - 1, j), slope = (pts[q + 1][1] - pts[q][1]) / Math.abs(pts[q + 1][0] - pts[q][0] || 1); return [clamp((pts[j][0] - pts[0][0]) / (pts.at(-1)[0] - pts[0][0] || 1)), slope]; });
    const fill = (col) => g.linear([a[0], 0], [b[0], 0], lit.map(([q, sl]) => [q, shade(col, clamp(sl * 0.16, -0.22, 0.2))]));
    if (held && hid) { const cut = (q) => (left ? q.slice(-3) : q.slice(0, 3)); g.poly(outline(cut(front), cut(rear), left ? 0.01 : (ROUND * STEPS) / L, ROUND / W), { fill: shade(look.plaster, left ? 0.2 : -0.2), stroke: look.edge, width: 0.8 }); }
    else g.poly(outline(front, rear, (ROUND * STEPS) / L, ROUND / W), { fill: hid ? look.plaster : fill(look.plaster), stroke: look.edge, width: 0.8 });
    if (!hid) { const inner = (y) => pts.slice(1, -1).map(([x, z]) => see.p(x, y, z)); g.poly(outline(inner(y0 + 13), inner(y1 - 13), (6 * STEPS) / L, 6 / (W - 26)), { fill: fill(c), stroke: shade(c, -0.35), width: 0.7 }); }
    g.line(front, { stroke: look.edge, thick: T * k * 1.02, cap: "butt" }).line(front, { stroke: id === MARK ? mix(look.point, c, back) : back && run.where[7][id] === MARK ? mix(c, look.point, back) : c, thick: T * k * 0.7, cap: "butt" });
  }
}
/** Cards that lie flat, wherever they are and whichever way they point: { x, y, z, o (which way the top end points), wide, show (how much of it can be seen) }. */
function flat(g, look, see, list, o) {
  const { open, numbers = 0 } = o, { k, se, ce } = see, edge = (T * k * ce) / 0.866;
  const all = list.map((c) => { const [ox, oy] = c.o, spot = (u, v, z = c.z) => see.p(c.x + (ox * u * L) / 2 + (oy * v * c.wide) / 2, c.y + (oy * u * L) / 2 - (ox * v * c.wide) / 2, z); return { ...c, spot, A: [spot(-1, -1), spot(1, -1)], B: [spot(-1, 1), spot(1, 1)] }; });
  g.poly(all.map(({ spot, z }) => { const [dx, dy] = between(see.p(0, 0, 0), see.p(6 + z * 0.27 + 14 * open, -6 - 22 * open, 0), 1).map((v, i) => v - see.p(0, 0, 0)[i]); return outline([spot(-1, -1, 0), spot(1, -1, 0)], [spot(-1, 1, 0), spot(1, 1, 0)], ROUND / L, 0.07).map((q) => [q[0] + dx, q[1] + dy]); }), { fill: look.shadow, alpha: 0.4 });
  for (const { id, spot, o: [ox, oy], A, B, wide, show, top } of all) {
    const c = hue(look, id / (N - 1)), me = id === MARK, seen = top || show > 1; g.poly(outline(A, B, ROUND / L, ROUND / wide), { fill: look.plaster, stroke: look.edge, width: 0.85 });
    if (seen) {
      const iu = 1 - (2 * lerp(10.5, 13.5, open)) / L, iv = 1 - (2 * lerp(13, o.inset, open)) / wide; g.poly(outline([spot(-iu, -iv), spot(iu, -iv)], [spot(-iu, iv), spot(iu, iv)], 7 / L, 7 / wide), { fill: c, stroke: shade(c, -0.35), width: 0.7 * (1 - open) });
      if (me) { const e = 1 - 12.6 / L, f = 1 - 12.6 / wide; g.poly(outline([spot(-e, -f), spot(e, -f)], [spot(-e, f), spot(e, f)], 8 / L, 8 / wide), { stroke: look.point, thick: 11 * k }); }
      const a = numbers * part(se, 0.985, 1); if (a > 0.01 && show > 12) g.type(String(id + 1), spot(1 - (2 * o.drop) / L, 1 - (Math.min(show, wide) + o.inset) / wide), Math.min(52, (show - o.inset) * o.size) * k, { rot: Math.atan2(ox, oy), fill: id > 30 ? look.plaster : look.ink, weight: 600, alpha: a });
    }
    if (ce > 0.03) for (const [n, pts] of [[-oy, [spot(-1, 1), spot(-1, -1)]], [oy, [spot(1, 1), spot(1, -1)]], [ox, A], [-ox, B]]) if (n < -0.03) g.line(pts, { stroke: look.edge, thick: edge * 1.02, cap: "butt" }).line(pts, { stroke: me ? look.point : c, thick: edge * 0.7, cap: "butt" });
  }
}
/**
 * One deck and what becomes of it. act 0: new and in order, opened in a wide arc. 1: halfway through its first riffle. 2: woven, and opened in a ribbon along the row.
 * live (0 to 1) hands act 1 over to a shuffle that never stops; as live goes back to 0 those riffles run backward. pull(id) moves a card down the page once the ribbon is open.
 * under(end) draws what lies beneath the deck; end(id) is the point where a card's thread arrives.
 */
export function deck(g, look, run, o) {
  const { at, h, act, live = 0, t = 0, arc: { R, span, turn, mid }, numbers = 0, pull = () => 0 } = o, k = h / L, b = act - 1, ease = (u, from, to) => smooth(part(u, from, to));
  const time = b > 0 ? lerp(HALF, 0.885, part(b, 0, 0.36)) : HALF * part(act, 0.6, 1) + ease(live, 0.6, 1) * (((Math.max(0, t) / 9) % 7) - 0.16), pitch = rad(b > 0 ? 30 + 60 * ease(b, 0.36, 0.62) : 90 - 60 * ease(act, 0.16, 0.52));
  const see = { k, se: Math.sin(pitch), ce: Math.cos(pitch), p: (x, y, z) => [at[0] + k * x, at[1] - k * (y * see.se + z * see.ce)] };
  if (b > 0 ? b < 0.36 : act > 0.6) return bent(g, look, run, see, time);
  const open = b > 0 ? ease(b, 0.42, 0.88) : 1 - ease(act, 0, 0.42), split = b > 0 ? 0 : ease(act, 0.44, 0.6), cut = run.riffles[0].cut, where = run.where[b > 0 ? 1 : 0], list = range(N, (id) => {
    const q = where[id], up = N - 1 - q; let x = 0, y = 0, z, ox, oy, wide = W, step, show;
    if (b > 0) { const f = (Math.PI / 2) * ease(b, 0.36, 0.62); [ox, oy] = [-Math.cos(f), Math.sin(f)]; x = (open * (q * S + CARD / 2 - MID)) / k; y = -pull(id) / k; wide = lerp(W, CARD / k, open); step = (open * S) / k; show = step; }
    else { const a = (q / (N - 1)) * span * open, r = turn * open, c = Math.cos(r), s = Math.sin(r), X = R - R * Math.cos(a), Y = R * Math.sin(a); [x, y, ox, oy] = [X * c - Y * s - mid[0] * open, X * s + Y * c - mid[1] * open, -Math.cos(a) * c - Math.sin(a) * s, -Math.cos(a) * s + Math.sin(a) * c]; step = (R * span * open) / (N - 1); show = (step * (R + L / 2 - 40)) / R; }
    z = T * Math.min(up, wide / Math.max(step, 1e-6));
    if (split > 0) { const left = q < cut; x += (left ? -1 : 1) * (L / 2) * split; if (left) z = lerp(up, cut - 1 - q, part(split, 0.5, 1)) * T + Math.sin(Math.PI * split) * 36; }
    return { id, x, y, z, o: [ox, oy], wide, show, top: q === 0 || (split > 0 && q === cut), order: split > 0 && q < cut ? 100 + up : up };
  }).sort((a, c) => a.order - c.order);
  const by = new Map(list.map((c) => [c.id, c])); o.under?.((id) => { const { x, y, z, o: [ox, oy], wide, show } = by.get(id), v = (wide - Math.min(show, wide)) / 2; return see.p(x + (ox * L) / 2 + oy * v, y + (oy * L) / 2 - ox * v, z); });
  flat(g, look, see, list, { open, numbers, inset: b > 0 ? 3.4 / k : 9, drop: b > 0 ? 14 / k : 32, size: b > 0 ? 0.64 : 0.92 });
}

// ------------------------------------------------------------- the ribbons and the threads
/** A deck laid out in a ribbon, seen from above, the top card at the left and on top. A spot gives the left end and the middle height of a card. */
export function ribbon(g, look, spots, o = {}) {
  const { numbers = 0, h = TALL } = o, order = [...spots].sort((a, b) => b.x - a.x), r = (ROUND * h) / L;
  g.poly(order.map(({ x, y }) => [[x + 5, y - h / 2 + 7], [x + 5 + CARD, y - h / 2 + 7], [x + 5 + CARD, y + h / 2 + 7], [x + 5, y + h / 2 + 7]]), { fill: look.shadow, alpha: 0.4 });
  for (const { id, x, y } of order) {
    const c = hue(look, id / (N - 1)); g.rect(x, y - h / 2, CARD, h, { r, fill: look.plaster, stroke: look.edge, width: 0.85 }).rect(x + 3.4, y - h / 2 + 3.4, CARD - 6.8, h - 6.8, { r: r * 0.7, fill: c });
    if (id === MARK) g.rect(x + 1.6, y - h / 2 + 1.6, CARD - 3.2, h - 3.2, { r, stroke: look.point, thick: 3.2 });
    if (numbers > 0.01 && 13 / g.px > 7) g.type(String(id + 1), [x + CARD - S / 2, y - h / 2 + 14], 13, { fill: id > 30 ? look.plaster : look.ink, weight: 600, alpha: numbers });
  }
}
/** Threads from row m to the row under it, cut short at height u of the way (0 to 1). to(id) says where a thread ends. */
export function threads(g, look, run, m, gap, u, o = {}) {
  if (u <= 0.002) return g; const { thick = 3, h = TALL, to = (id) => [run.where[m + 1][id] * S + CARD - S / 2, (m + 1) * gap - h / 2] } = o, y = m * gap + h / 2;
  const path = (id) => { // the curve leaves and arrives straight down, so it is one cubic, and the part up to u is one too
    const x = run.where[m][id] * S + CARD - S / 2, e = to(id), d = (e[1] - y) / 3, p = [[x, y], [x, y + d], [e[0], y + 2 * d], e], q = [0, 1, 2].map((i) => between(p[i], p[i + 1], u)), r = [0, 1].map((i) => between(q[i], q[i + 1], u)); return "M" + p[0] + "C" + [q[0], r[0], between(r[0], r[1], u)].join(" ");
  };
  for (let id = 0; id < N; id++) if (id !== MARK) g.line(path(id), { stroke: hue(look, id / (N - 1)), thick, cap: "butt" });
  return g.line(path(MARK), { stroke: shade(look.point, -0.62), thick: thick * 2 + 2 * g.px, cap: "butt" }).line(path(MARK), { stroke: look.point, thick: thick * 2, cap: "butt" });
}

// ------------------------------------------------------------- the board
const cutIn = (g, look, text, at, size, o = {}) => g.type(text, [at[0] + size * 0.018, at[1] + size * 0.026], size, { ...o, alpha: 1, fill: shade(look.plaster, 0.9) }).type(text, at, size, { ...o, alpha: 1, fill: shade(look.plaster, -0.2) }).type(text, at, size, { ...o, fill: look.ink });
function slab(g, look, x, y, w, h) {
  const c = look.plaster; g.rect(x + 12, y + 16, w, h, { r: 16, fill: look.shadow, alpha: 0.45 }).rect(x, y, w, h, { r: 14, fill: g.linear([x, y], [x + w * 0.6, y + h], [[0, shade(c, 0.35)], [0.5, c], [1, shade(c, -0.1)]]), stroke: look.edge, width: 1.2 }).rect(x + 5, y + 5, w - 10, h - 10, { r: 10, stroke: shade(c, 0.7), width: 1.4 });
}
/** A plaster board with a groove for every deck and the count beside it, and a strip that slides out from under it and says how often the expert is right. into and side are how far each has come. count is the room for the numbers. */
export function board(g, look, o) {
  const { gap, h, rows, into = 1, side = 1, tall, count } = o, c = look.plaster, y = -h / 2 - 44, H = MOST * gap + h + 88, far = g.env.view[3] - y + 30 * g.px, edge = WIDE + 34 + count, big = tall ? 76 : 52, there = (m) => clamp((rows - m) * 4 + 1);
  const w = tall ? 200 : 178, mid = edge + w / 2 + 4, size = tall ? 96 : 68;
  if (side > 0.002) g.with({ at: [(side - 1) * (w + 20), (1 - into) * far] }, () => {
    slab(g, look, edge - 40, y + 10, w + 40, H - 20);
    if (tall) cutIn(g, look, "right", [mid, -26], 56, { italic: true }), cutIn(g, look, "in 100", [mid, 28], 56, { italic: true }); else cutIn(g, look, "right guesses", [mid, -15], 28, { italic: true }), cutIn(g, look, "in 100", [mid, 18], 28, { italic: true });
    for (let m = 1; m <= MOST; m++) cutIn(g, look, String(EXPERT[m]), [mid, m * gap + 3], size, { alpha: there(m) });
  });
  g.with({ at: [0, (1 - into) * far] }, () => {
    slab(g, look, -36, y, edge + 36, H);
    for (let m = 0; m <= MOST; m++) { const top = m * gap - h / 2 - 7; g.rect(-7, top, WIDE + 14, h + 14, { r: 9, fill: shade(c, -0.4) }).rect(-4, top + 5, WIDE + 11, h + 9, { r: 8, fill: shade(c, -0.15) }).line([[4, top + h + 15], [WIDE - 2, top + h + 15]], { stroke: shade(c, 0.8), width: 1.4 }); }
    const x = WIDE + 12 + count / 2, r = big * 0.68; g.circle([x, 7 * gap], r, { fill: g.linear([x - r, 7 * gap - r], [x + r, 7 * gap + r], [[0, shade(look.brass, 0.35)], [0.5, look.brass], [1, shade(look.brass, -0.15)]]), stroke: shade(look.brass, -0.5), width: 1 });
    for (let m = 1; m <= MOST; m++) m === 7 ? g.type("7", [x, m * gap + big * 0.05], big, { fill: look.ink }) : cutIn(g, look, String(m), [x, m * gap + big * 0.05], big, { alpha: 0.72 * there(m) });
  });
}
