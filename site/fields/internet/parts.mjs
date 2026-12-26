// Objects shared by The internet drawings.
//
// THE IDEA: a packet is a postcard. One side is the outside: its number and the address it is going to. The other side is the message.
// Anyone along the way can turn it over, so a private message is scrambled before it leaves.
//
// THE SCALE: a card is 100 wide and 124 tall. A stop is 124 across, a phone 240 by 480, a cabinet 130 wide and 250 high.
// Everything is solid and lives in a space() from engine/solid.mjs: const w = space(g, VIEW) ... w.done().
// VIEW looks down on the blue floor from the front, a little from the right. Lay things out in page units with
//   floor(w, [X, Y])         the point on the floor that appears at X, Y on the page (y grows down the page)
//   hover(w, [X, Y], near)   the same place on the page, `near` units closer to the reader, so it paints over things behind it
//   stand(w, floorPoint, h)  h units straight up the page from a floor point: where the middle of an upright card goes
// Cards, phones and keys face the reader unless you give them a tilt: [["x", deg], ["y", deg], ["z", deg]] in their own axes.
import { TAU, add, clamp, dist, lerp, mod, part, polar, rad, range, smooth, sub, through, unit } from "../../engine/math.mjs";
import { add3, turned } from "../../engine/solid.mjs";
import { alpha as see, mix, shade } from "../../engine/color.mjs";

export const VIEW = { yaw: -24, pitch: 46 };
export const CARD = { w: 100, h: 124, t: 12 }, STOP = 62, PHONE = { w: 240, h: 480, t: 22 }, CABINET = { w: 130, d: 104, h: 250, rows: 6 };

// ---- The message, and what is done to it. Every page uses the same one, so the letters and numbers always agree.
export const MESSAGE = "hello", KEY = "xmckl", ADDRESS = "203.0.113.7"; // an address kept for examples: it belongs to nobody
/** Slide each letter down the alphabet by the matching letter of the key (a = 0, b = 1 ...). dir -1 undoes it. scramble("hello") is "eqnvz". */
export const scramble = (text, key = KEY, dir = 1) => [...text].map((c, i) => { const a = c.charCodeAt(0) - 97; return a < 0 || a > 25 ? c : String.fromCharCode(97 + mod(a + dir * (key.charCodeAt(i % key.length) - 97), 26)); }).join("");
export const SCRAMBLED = scramble(MESSAGE);
/** One letter as eight flashes (1) and gaps (0), the way it is really stored. */
export const bitsOf = (char) => range(8, (i) => (char.charCodeAt(0) >> (7 - i)) & 1);
/** The next step from every stop toward `goal`, by the shortest total length of cable. stops: [[x, y], ...], links: [[i, j], ...], cut: links that are down (indexes).
 *  Gives { next: [index or -1, ...], far: [distance, ...] }. A stop needs only its own entry of `next`: nobody holds the whole map. */
export function routes(stops, links, goal, cut = []) {
  const far = stops.map(() => Infinity), next = stops.map(() => -1), todo = new Set(stops.keys()); far[goal] = 0;
  while (todo.size) {
    let a = -1; for (const i of todo) if (a < 0 || far[i] < far[a]) a = i; todo.delete(a); if (far[a] === Infinity) break;
    links.forEach(([i, j], k) => { if (cut.includes(k)) return; const b = i === a ? j : j === a ? i : -1; if (b < 0) return; const d = far[a] + dist(stops[a], stops[b]); if (d < far[b]) { far[b] = d; next[b] = a; } });
  }
  return { next, far };
}
/** The stops a message passes from `from` to the goal, following `next`. */
export const walk = (next, from) => { const out = [from]; while (next[out.at(-1)] >= 0 && out.length < 99) out.push(next[out.at(-1)]); return out; };

// ---- Placing things
const seen = (w) => ({ pitch: Math.asin(clamp(w.eye[2], -1, 1)), yaw: Math.atan2(-w.eye[0], -w.eye[1]) });
/** The turn that makes a flat thing face the reader, after its own tilt. */
export const facing = (w, tilt = []) => { const v = seen(w); return [...tilt, ["x", 90 - (v.pitch * 180) / Math.PI], ["z", (-v.yaw * 180) / Math.PI]]; };
export const floor = (w, [X, Y], z = 0) => { const v = seen(w), o = w.p([0, 0, z]), k = w.p([Math.cos(v.yaw), -Math.sin(v.yaw), z])[0] - o[0], u = (X - o[0]) / k, d = (o[1] - Y) / k / Math.sin(v.pitch), c = Math.cos(v.yaw), s = Math.sin(v.yaw); return [u * c + d * s, -u * s + d * c, z]; };
export const hover = (w, at, near = 0) => add3(floor(w, at), w.eye, near);
export const stand = (w, p, h) => add3(p, turned([0, 1, 0], facing(w)), h);
const slab = (W, H, r, n = 6) => { const x = W / 2, y = H / 2; return [[x - r, y - r, 0], [r - x, y - r, 90], [r - x, r - y, 180], [x - r, r - y, 270]].flatMap(([a, b, d]) => range(n + 1, (i) => polar(r, rad(d + (90 * i) / n), [a, b]))); };
/** A flat thing with a front and a back. draw(g) gets y down, 0,0 in the middle. */
function sheet(w, { at, turn, shape, holes, t, color, side, depth, layer = 0, alpha, gloss, front, back, width }) {
  const n = turned([0, 0, 1], turn), D = depth ?? w.depth(at), face = n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2];
  w.extrude({ at: add3(at, n, -t / 2), turn, shape, holes, h: t, smooth: true, color, side, gloss, depth: D, layer, alpha, width });
  const draw = face > 0.02 ? front : face < -0.02 ? back : null; if (!draw) return w;
  const k = Math.sign(face), o = add3(at, n, (k * t) / 2);
  return w.decal(o, turned([k, 0, 0], turn), turned([0, -1, 0], turn), (g) => (alpha == null ? draw(g) : g.with({ alpha }, () => draw(g))), { nudge: D - w.depth(o) - 0.3, layer });
}
const round = (x, y, W, H, r) => slab(W, H, r).map(([a, b]) => [a + x + W / 2, b + y + H / 2]);

/** The shadow of one or more flat things that float side by side, as one shape, so it is not darker where they overlap. */
function cast(w, look, list, layer, alpha = 1, depth) {
  const shape = list.map(({ at, turn = 0, tilt = [], k = 1, outline }) => { const wide = Math.max(0.06, Math.abs(Math.cos(Math.PI * turn))), T = facing(w, tilt), c = add3(at, turned([13 * k, -17 * k, 0], facing(w))), u = turned([1, 0, 0], T), v = turned([0, -1, 0], T); return (outline ?? slab(CARD.w * k * wide, CARD.h * k, 9 * k)).map(([x, y]) => w.p(add3(add3(c, u, x), v, y))); });
  if (shape.length) w.paint(list[0].at, () => w.g.poly(shape, { fill: look.shadow, alpha: 0.34 * alpha }), { nudge: depth == null ? 0 : depth - w.depth(list[0].at), layer });
}
/** shadows(w, look, cards, layer): one shadow under several floating cards that overlap. Give it the same settings you give card(), and a layer below theirs. */
export const shadows = (w, look, cards, layer = 0, alpha = 1) => cast(w, look, cards, layer, alpha);

// ---- 1. The card: one piece of a message
/** card(w, look, { at: its middle, n: its number, letter, turn: 0 shows the outside (number and address), 1 shows the message, half way is edge on,
 *    tilt, color (coral for ours, sky or mint for anyone else's), address, k: size, layer, depth, alpha, shadow: true for one that floats just above something }) */
export function card(w, look, s) {
  const { at, n = 1, letter = "h", turn = 0, tilt = [], color = look.coral, address = ADDRESS, k = 1, pale = color !== look.coral && color !== look.navy, layer, alpha, shadow } = s, { w: W, h: H, t } = CARD, T = facing(w, [["y", 180 * (1 - turn)], ...tilt]), rim = shade(color, -0.24);
  if (alpha != null && alpha < 0.01) return w;
  if (shadow) cast(w, look, [s], layer, alpha, (s.depth ?? w.depth(at)) + 1);
  return sheet(w, {
    at, turn: T, shape: slab(W * k, H * k, 9 * k), t: t * k, color, side: shade(color, -0.12), depth: s.depth, layer, alpha, gloss: 0.25,
    front: (g) => g.with({ scale: k }, () => { g.poly(slab(W - 14, H - 14, 5), { stroke: rim, thick: 1.3 }); g.type(letter, [0, 27], 108, { fill: pale ? look.edge : look.paper, weight: 500, base: "alphabetic" }); }),
    back: (g) => g.with({ scale: k }, () => {
      const L = [[-26, -52], [26, -52], [38, -40], [38, 21], [-38, 21], [-38, -40]]; // a luggage label, corners clipped
      g.poly(L, { fill: look.paper, stroke: rim, thick: 1.1 }).circle([0, -44], 2.6, { fill: rim });
      g.type(String(n), [0, 12], 66, { fill: look.edge, weight: 500, base: "alphabetic" });
      g.type(address, [0, 34], 12.6 * Math.min(1, 11.5 / address.length), { fill: pale ? look.edge : look.paper, font: '"Libre Franklin", sans-serif', weight: 600 });
      g.line([[-38, 46], [38, 46]], { stroke: pale ? look.edge : look.paper, thick: 1, alpha: 0.6 });
    }),
  });
}

// ---- 2. The rack that holds the pieces in order
const PITCH = 112;
/** Where the middle of card i (0 first) stands. It takes the same { at, count } as the rack. */
export const rackSlot = (w, { at, count = 5 }, i) => add3(stand(w, at, CARD.h / 2 + 14), turned([1, 0, 0], facing(w)), (i - (count - 1) / 2) * PITCH);
/** rack(w, look, { at: the floor point under its middle, count, layer }): a long tray with one numbered place for each piece. Draw the cards at rackSlot(...). */
export function rack(w, look, s) {
  const { at, count = 5, layer = 0 } = s, W = count * PITCH + 34, c = stand(w, at, 0), D = w.depth(at), flat = facing(w);
  w.shadow([at[0], at[1], 0], W * 0.56, 90, 0.5);
  sheet(w, { at: add3(stand(w, at, 24), w.eye, -16), turn: flat, shape: slab(W, 62, 12), t: 20, color: shade(look.navy, -0.12), depth: D + 20, layer });
  return sheet(w, { at: add3(c, w.eye, 18), turn: flat, shape: slab(W, 48, 10), t: 24, color: look.navy, gloss: 0.3, depth: D - 20, layer, front: (g) => {
    g.poly(slab(W - 10, 38, 7), { stroke: look.brass, thick: 1.4 });
    for (let i = 0; i < count; i++) { const x = (i - (count - 1) / 2) * PITCH; g.poly(slab(38, 25, 5).map((p) => add(p, [x, 0])), { fill: look.paper, stroke: look.edge, width: 0.9 }).type(String(i + 1), [x, 7.6], 23, { fill: look.edge, base: "alphabetic" }); }
  } });
}

// ---- 3. Stops and the cables between them
/** The line a cable takes over the floor from one stop to the next. bend is how far it bows, as a share of its length. */
export function cable(a, b, bend = 0, n = 18) { const d = sub(b, a), m = [-d[1], d[0]]; return range(n + 1, (i) => { const t = i / n; return [...add(add(a, d, t), m, bend * 4 * t * (1 - t)), 0]; }); }
/** The way a cable leaves the stop at its start (or at its end), in degrees on the floor: what stop() wants in `ports` and `point`. */
export const port = (points, end = false) => { const q = end ? [...points].reverse() : points, i = q.findIndex((p) => dist(p, q[0]) > STOP); return heading(q[0], q[Math.max(1, i)]); };
/** hose(w, look, { points in the space, r: 7, color, layer, alpha }): a round cable lit from the upper left. The long middle lies under whatever stands on the floor; each end sorts by depth, so it meets the socket it goes into. */
export function hose(w, look, { points, r = 7, color = look.sky, layer = 0, alpha }) {
  const q = points.map(w.p), M = q.length - 1, n = q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(M, i + 1)], L = dist(a, b) || 1, m = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], lean = -0.5 * m[0] - 0.86 * m[1]; return [m[0] * lean, m[1] * lean]; });
  const dark = shade(color, -0.26), lite = shade(color, 0.3), K = Math.round(clamp((r / w.g.px) * 0.5, 4, 12)), end = Math.max(1, Math.round(M * 0.12));
  // where two pieces meet, each paler stripe runs a pixel further than the one under it, so the join does not show
  const piece = (i0, i1, at) => w.paint(at, () => {
    const g = w.g, idx = range(i1 - i0 + 1, (i) => i + i0), longer = (l, by) => { const e = l.length - 1; if (i0 > 0 && i1 === M) l[0] = add(l[0], unit(sub(l[0], l[1])), by); if (i1 < M && !i0) l[e] = add(l[e], unit(sub(l[e], l[e - 1])), by); return l; };
    g.line(idx.map((i) => q[i]), { stroke: look.edge, thick: 2 * r + 2 * g.px, cap: "butt", alpha });
    for (let k = 0; k < K; k++) { const u = k / (K - 1), off = 0.46 * u * r; g.line(longer(idx.map((i) => [q[i][0] + n[i][0] * off, q[i][1] + n[i][1] * off]), (k + 1.2) * g.px), { stroke: mix(dark, lite, u), thick: 2 * r * (1 - 0.86 * u ** 0.8), cap: "butt", alpha }); }
  }, { layer });
  if (M < 4) return piece(0, M, points.reduce((a, b) => (w.depth(b) > w.depth(a) ? b : a)));
  piece(end - 1, M - end + 1, points.reduce((a, b) => (w.depth(b) > w.depth(a) ? b : a)));
  return piece(0, end, points[1]) && piece(M - end, M, points[M - 1]);
}
/** link(w, look, { points: from cable(), trim: how far from each end it starts, [from, to] or one number for both (the rim of a stop unless you say 0), r, color, cut: 0 whole to 1 parted, cutAt: where along it, alpha }): a cable lying on the floor. When cut, both ends curl back and show their copper. */
export function link(w, look, s) {
  const { r = 7, color = look.sky, cut = 0, cutAt = 0.5, layer = 0, alpha, trim = STOP + 13 } = s, points = trimmed(s.points, trim), N = points.length - 1, up = (p) => [p[0], p[1], p[2] + r];
  const lay = (pts) => { w.line(pts.map((p) => add3(p, [7, -7, 0])), { stroke: look.shadow, thick: r * 2.2, alpha: 0.3 * (alpha ?? 1), layer: Math.min(layer, 0) - 1, cap: "butt" }); hose(w, look, { points: pts.map(up), r, color, layer, alpha }); };
  if (cut <= 0.01) { lay(points); return w; }
  const c = smooth(cut), long = points.slice(1).reduce((q, p, i) => q + dist(p, points[i]), 0), gap = (r * (0.6 + 4.6 * c)) / long, at = (u) => { const x = clamp(u) * N, i = Math.min(N - 1, Math.floor(x)); return points[i].map((v, k) => lerp(v, points[i + 1][k], x - i)); };
  for (const sd of [-1, 1]) {
    // the sleeve, bent up and aside, then seven copper wires splayed from its end
    const end = clamp(cutAt + sd * gap), body = range(13, (i) => at(lerp(sd < 0 ? 0 : 1, end, i / 12))), tip = body.at(-1), d = unit(sub(tip, body.at(-2))), m = [-d[1], d[0]], go = (p, f, x, z) => add3(p, [(d[0] * f + m[0] * x) * r, (d[1] * f + m[1] * x) * r, z * r]);
    const curl = through([body.at(-2), tip, go(tip, 1.2, 0.3 * c, 0.4 * c), go(tip, 2.1, 1.1 * c, 1.3 * c)], 8).slice(9), e = curl.at(-1), out = [d[0] * 0.75 + m[0] * 0.66, d[1] * 0.75 + m[1] * 0.66], side = [-out[1], out[0]];
    lay([...body, ...curl]);
    for (let k = 0; k < 7; k++) { const x = (k - 3) / 3, L = r * (1.9 + ((k * 3) % 4) * 0.22) * c, q = (f, wide, z) => up(add3(e, [(out[0] * f + side[0] * x * wide) * L, (out[1] * f + side[1] * x * wide) * L, z * L])); w.tube({ points: through([up(add3(e, [side[0] * x * r * 0.5, side[1] * x * r * 0.5, 0])), q(0.5, 0.42, 0.16), q(1, 0.85, 0.1 + ((k * 2) % 5) * 0.12)], 4), r: r * 0.15, color: look.brass, layer, width: 0.8 }); }
  }
  return w;
}
function trimmed(pts, cut) { const [c0, c1] = Array.isArray(cut) ? cut : [cut, cut], one = (q, cut) => { if (!cut) return q; const i = q.findIndex((p) => dist(p, q[0]) > cut); if (i < 1) return q; const a = dist(q[i - 1], q[0]), b = dist(q[i], q[0]), t = (cut - a) / (b - a || 1); return [q[i - 1].map((v, k) => lerp(v, q[i][k], t)), ...q.slice(i)]; }; return one([...one(pts, c0)].reverse(), c1).reverse(); }
/** stop(w, look, { at: floor point, ports: [degrees, ...] the way each cable leaves, point: degrees the pointer shows, or null for none, name, k: size, lit: 0 to 1, mast: true for one that also talks by radio }): a place that passes messages on.
 *  Degrees are measured on the floor: use heading(a, b) for the way from one floor point to another. */
export function stop(w, look, s) {
  const { at, ports = [], point = null, name, k = 1, lit = 0, mast = false, layer = 0 } = s, R = STOP * k, D = w.depth(at), h = 26 * k, z = at[2] ?? 0, up = (v) => [at[0], at[1], z + v * k];
  w.shadow([at[0] + 9 * k, at[1] - 9 * k, z], R * 1.5, R * 1.5, 0.55);
  for (const a of ports) w.cylinder({ at: add3(up(11), [Math.cos(rad(a)), Math.sin(rad(a)), 0], R - 3 * k), axis: "x", turn: [["z", a]], r: 11 * k, h: 17 * k, color: look.brass, n: 24, gloss: 0.4, layer });
  w.cylinder({ at: up(0), r: R, h, color: look.navy, n: 72, gloss: 0.2, depth: D, layer }).cylinder({ at: up(26), r: R - 2 * k, h: 4 * k, color: look.brass, n: 72, gloss: 0.4, depth: D - 1, layer }).cylinder({ at: up(28), r: R - 9 * k, h: 4 * k, color: mix(look.paper, look.flash, lit * 0.8), n: 72, depth: D - 2, layer });
  w.decal(up(32), [1, 0, 0], [0, -1, 0], (g) => { g.line(range(48, (i) => [polar((i % 4 ? 46.5 : 43) * k, (i / 48) * TAU), polar(50 * k, (i / 48) * TAU)]), { stroke: look.navy, width: 0.8, alpha: 0.7 }); if (name) g.type(name, [0, 30 * k], 15 * k, { fill: look.edge }); }, { nudge: D - 3 - w.depth(up(32)), layer });
  if (mast) for (const a of [55, 125]) { const q = add3(up(30), [Math.cos(rad(a)), Math.sin(rad(a)), 0], R - 5 * k); w.cylinder({ at: q, r: 3.4 * k, h: 104 * k, color: look.navy, n: 16, depth: D - 2.5, layer }).sphere({ at: add3(q, [0, 0, 106 * k]), r: 7 * k, color: look.brass, depth: D - 2.6, layer }); }
  if (point != null) w.extrude({ at: up(33), turn: [["z", point]], shape: [[-26, -4.5], [16, -4.5], [16, -13], [42, 0], [16, 13], [16, 4.5], [-26, 4.5], [-32, 0]].map((p) => p.map((v) => v * k)), h: 5 * k, color: look.brass, gloss: 0.5, depth: D - 4, layer }).cylinder({ at: up(38), r: 8 * k, h: 5 * k, color: look.navy, n: 32, depth: D - 5, layer });
  return w;
}
export const heading = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
/** Turn from one heading to another the short way. t from 0 to 1 */
export const swing = (a, b, t) => a + (mod(b - a + 180, 360) - 180) * t;

// ---- 4. The two ends of a conversation
/** phone(w, look, { at: its middle, tilt, color: the case (navy for you, mint for your friend), screen: (g) => {} drawn on a 216 by 456 screen with 0,0 in the middle, layer, depth }) */
export function phone(w, look, s) {
  const { at, tilt = [], color = look.navy, screen, layer, depth, glow = 1 } = s, { w: W, h: H, t } = PHONE;
  return sheet(w, { at, turn: facing(w, tilt), shape: slab(W, H, 34, 10), t, color, gloss: 0, depth, layer, width: 1.2, front: (g) => {
    g.poly(slab(W - 8, H - 8, 30, 10), { stroke: shade(color, 0.35), thick: 1.4 });
    g.poly(slab(216, 456, 23, 10), { fill: mix(look.edge, look.paper, glow), stroke: look.edge, width: 1.1 });
    if (screen) g.with({ clip: slab(216, 456, 23, 10) }, () => screen(g));
    g.poly(slab(52, 12, 6).map((p) => add(p, [0, -213])), { fill: look.edge });
  } });
}
/** laptop(w, look, { at: floor point under its middle, turn: degrees on the floor, color, screen: (g) => {} drawn on a 296 by 186 screen with 0,0 in the middle }) */
export function laptop(w, look, s) {
  const { at, turn = 0, color = look.navy, screen, layer = 0 } = s, T = [["z", turn]], on = (p) => add3(turned(p, T), at), D = w.depth(at), lid = [["x", 74], ["z", turn]], n = turned([0, 0, 1], lid), back = on([0, 104, 14]), mid = add3(back, turned([0, 105, 0], lid));
  w.shadow([at[0], at[1], 0], 230, 180, 0.5);
  w.extrude({ at: on([0, 0, 0]), turn: T, shape: slab(320, 212, 16), h: 14, smooth: true, color, gloss: 0.2, depth: D, layer });
  w.decal(on([0, 0, 14]), turned([1, 0, 0], T), turned([0, -1, 0], T), (g) => { for (let r = 0; r < 5; r++) for (let c = 0; c < 12; c++) g.rect(-141 + c * 23.7, -86 + r * 21, 20.5, 17.5, { r: 3, fill: shade(color, 0.22), stroke: look.edge, width: 0.7 }); g.rect(-46, 30, 92, 58, { r: 6, fill: shade(color, 0.12), stroke: look.edge, width: 0.8 }); }, { nudge: D - 1 - w.depth(on([0, 0, 14])), layer });
  return sheet(w, { at: add3(mid, n, 5), turn: lid, shape: slab(320, 210, 14), t: 10, color, gloss: 0.3, depth: D + 60, layer, front: (g) => { g.poly(slab(296, 186, 6), { fill: look.paper, stroke: look.edge, width: 1.1 }); if (screen) g.with({ clip: slab(296, 186, 6) }, () => screen(g)); } });
}
/** Radio: rings that spread over the floor. waves(w, look, { at: floor point, r: how far they reach, t: clock, gap, alpha }) */
export function waves(w, look, { at, r = 420, t = 0, gap = 70, speed = 60, color = look.sky, alpha = 0.7, thick = 3, from = 30 }) {
  for (let a = from + mod(t * speed, gap); a < r; a += gap) w.line(range(91, (i) => [at[0] + a * Math.cos((i / 90) * TAU), at[1] + a * Math.sin((i / 90) * TAU), 0]), { stroke: color, thick, alpha: alpha * smooth((a - from) / 60) * (1 - a / r) ** 0.8, layer: -1 });
  return w;
}

// ---- 5. Machines that keep things
/** Where drawer i (0 at the top) of a cabinet is, pulled out by `out` units. The middle of its front. */
export const drawerAt = ({ at, turn = 0 }, i, out = 0) => add3(turned([0, -CABINET.d / 2 - out, CABINET.h - 28 - i * 37], [["z", turn]]), at);
/** cabinet(w, look, { at: floor point under its middle, turn, color, open: { 2: 0.7 } how far drawers are out (0 to 1), names: ["a", ...] for the drawers, on: [0 or 1 for each lamp], plain: true for one far away, layer }) */
export function cabinet(w, look, s) {
  const { at, turn = 0, color = look.navy, open = {}, names = [], on = [], plain = false, layer = 0, alpha } = s, { w: W, d, h, rows } = CABINET, T = [["z", turn]], D = w.depth(add3(at, [0, 0, h / 2])), u = turned([1, 0, 0], T), f = add3(turned([0, -d / 2, h / 2], T), at);
  if (!plain) w.shadow([at[0] + 12, at[1] - 12, 0], W * 0.95, W * 0.8, 0.5);
  w.box({ at, turn: T, size: [W, d, h], color, gloss: 0.15, depth: D, layer, alpha });
  if (!w.faces(turned([0, -1, 0], T))) return w;
  const front = (g, i, x = 0) => { const y = -h / 2 + 28 + i * 37; g.poly(round(-W / 2 + 9, y - 15, W - 18, 31, 4), { fill: shade(color, 0.13), stroke: look.edge, width: 0.8 }); g.poly(round(-W / 2 + 17, y - 8, 52, 16, 2.5), { fill: look.paper, stroke: look.edge, width: 0.6 }); if (names[i]) g.type(names[i], [-W / 2 + 43, y + 4.6], 13.5, { fill: look.edge, base: "alphabetic" }); g.circle([20, y], 5.4, { fill: look.brass, stroke: look.edge, width: 0.8 }); g.circle([42, y], 3.6, { fill: on[i] ?? (i % 2) ? look.flash : shade(color, -0.4), stroke: look.edge, width: 0.6 }); };
  w.decal(f, u, [0, 0, -1], (g) => g.with({ alpha }, () => { for (let i = 0; i < rows; i++) if (!(open[i] > 0)) front(g, i); else g.poly(round(-W / 2 + 9, -h / 2 + 13 + i * 37, W - 18, 31, 4), { fill: look.edge }); }), { nudge: D - 0.5 - w.depth(f), layer });
  for (const i in open) if (open[i] > 0) { const out = open[i] * 84, z = h - 43 - i * 37, c = add3(turned([0, -d / 2 - out / 2, z], T), at); w.box({ at: c, turn: T, size: [W - 18, out, 30], color: shade(color, 0.1), top: shade(color, -0.35), depth: D - 2, layer }); const q = add3(drawerAt(s, +i, out), [0, 0, 0]); w.decal(add3(q, [0, 0, -(h / 2 - 28 - i * 37)]), u, [0, 0, -1], (g) => front(g, +i), { nudge: D - 3 - w.depth(add3(q, [0, 0, -(h / 2 - 28 - i * 37)])), layer }); }
  return w;
}

// ---- 6. The cable under the sea, and light in glass
/** seaCable(w, look, { at: where the black sleeve ends, turn: [["z", deg]] (it runs toward its own +x), r, back: length of whole cable behind, bare: 0 to 1 how far the layers are stripped,
 *    flashes: (strand, u) => 0 to 1 the light in a strand at u (0 at the copper, 1 at its tip), tint: (strand) => color of that light, reach: how long the strands are,
 *    gather: true when they close up again to enter a second cable, strands: false for that second one }): sleeve, steel wires, copper tube, jelly tube, eight strands of glass.
 *  A real one is about 2 centimeters thick in the deep sea. The strands are drawn about ten times too thick, or they would not show. */
export function seaCable(w, look, s) {
  const { at, turn = [], r = 17, back = 60, bare = 1, flashes, tint, layer = 0, reach = 1, gather = false, strands = true } = s, on = (p) => add3(turned(p, turn), at), D = w.depth(at), steel = mix(look.sky, look.paper, 0.5), b = smooth(bare), x1 = r * 1.9 * b, x2 = x1 + r * 1.5 * b, x3 = x2 + r * 1.1 * b, tip = x3 + r * 4.2 * b * reach;
  const pipe = (x0, len, R, color, lift, gloss = 0.5) => { if (len > 0.01) w.cylinder({ at: on([x0, 0, 0]), axis: "x", turn, r: R, h: len, color, gloss, n: 96, depth: D - lift, layer }); };
  if (b > 0.01) {
    // from the tip back to the sleeve, so each layer covers the start of the one inside it
    const y = (i, u) => { const a = (i / 8) * TAU + 0.3, k = r * (0.13 + (gather ? 0.5 * Math.sin(Math.PI * u) ** 1.4 : 0.62 * u ** 1.7)); return [lerp(x3, tip * (gather ? 1 : 1 - 0.05 * ((i * 3) % 4)), u), Math.cos(a) * k * 1.25, Math.sin(a) * k * 0.9]; };
    if (strands) for (let i = 0; i < 8; i++) { const m = y(i, 0.5), q = w.depth(on(m)), c = w.depth(on([m[0], 0, 0])); w.paint(on(m), () => glass(w.g, look, range(33, (j) => w.p(on(y(i, j / 32)))), r * 0.135, flashes && ((u) => flashes(i, u)), tint?.(i), reach > 1.5 ? 120 : 72), { nudge: D - 1.5 + ((q - c) / r) * 0.2 - q, layer }); }
    pipe(0, x3, r * 0.3, mix(look.mint, look.paper, 0.25), 1, 0.3); pipe(0, x2, r * 0.44, look.brass, 2, 0.4);
    // eighteen steel wires, laid with a twist
    const N = 18, R1 = r * 0.7, rw = r * 0.119, M = 12, ways = (p) => { const n = turned([0, p[1], p[2]], turn); return [(n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2]) / R1, n[2] / R1]; };
    pipe(0, x1, R1 - rw, shade(steel, -0.45), 3, 0);
    for (let i = 0; i < N; i++) {
      const pt = (u) => { const a = (i / N) * TAU + u * 0.8; return [x1 * u, Math.cos(a) * R1, Math.sin(a) * R1]; }, pts = range(M + 1, (j) => pt(j / M)), q = pts.map((p) => w.p(on(p))), see1 = ways(pt(0.5))[0]; if (see1 < -0.5) continue;
      w.paint(at, () => { const g = w.g; g.line(q, { stroke: look.edge, thick: rw * 2 + 2 * g.px, cap: "butt" }); for (let j = 0; j < M; j++) { const [f, up] = ways(pt((j + 0.5) / M)), l = clamp(up * 0.75 + f * 0.45), over = j < M - 1 ? 1.5 : 1; g.line([q[j], [lerp(q[j][0], q[j + 1][0], over), lerp(q[j][1], q[j + 1][1], over)]], { stroke: shade(steel, lerp(-0.42, 0.06, l)), thick: rw * 2, cap: "butt" }).line([q[j], q[j + 1]].map((p) => [p[0], p[1] - rw * 0.5]), { stroke: shade(steel, 0.75), thick: rw * 0.42, alpha: 0.85 * l, cap: "butt" }); } const e = q[M]; g.circle(e, rw * 0.98, { fill: shade(steel, -0.12), stroke: look.edge, width: 1 }); }, { nudge: D - 4 - see1 - w.depth(at), layer });
    }
  }
  pipe(-back, back, r, shade(look.navy, -0.2), 3.5, 0.35);
  if (b > 0.01) { const e = on([0, 0, 0]); w.decal(e, turned([0, 1, 0], turn), turned([0, 0, -1], turn), (g) => { g.circle([0, 0], r, { fill: g.linear([0, -r], [0, r], [[0, mix(look.navy, look.sky, 0.42)], [1, mix(look.navy, look.sky, 0.1)]]), stroke: look.edge, width: 1.1 }).circle([0, 0], r * 0.84, { fill: look.edge, alpha: 0.75 }); }, { nudge: D - 3.6 - w.depth(e), layer: w.faces(turned([1, 0, 0], turn)) ? layer : -9 }); }
  return w;
}
/** A strand of glass seen from outside, along page points, with light in it. thick: how wide, lit: (u) => 0 to 1 along it, color: of the light. */
export function glass(g, look, pts, thick, lit, color = look.flash, steps = 72) {
  g.line(pts, { stroke: look.edge, thick: thick + 2 * g.px, cap: "butt" }).line(pts, { stroke: mix(look.sky, look.paper, 0.3), thick, cap: "butt" }).line(pts.map((p) => [p[0], p[1] - thick * 0.2]), { stroke: look.paper, thick: thick * 0.2, alpha: 0.85, cap: "butt" });
  if (!lit) return g; const n = pts.length - 1, at = (u) => { const v = clamp(u) * n, k = Math.min(n - 1, Math.floor(v)); return [lerp(pts[k][0], pts[k + 1][0], v - k), lerp(pts[k][1], pts[k + 1][1], v - k)]; };
  for (let j = 0; j < steps; j++) { const a = lit((j + 0.5) / steps); if (a < 0.02) continue; const p = at(j / steps), q = at((j + 1.12) / steps); g.line([p, q], { stroke: color, thick, alpha: a, cap: "butt" }).line([p, q], { stroke: mix(color, look.paper, 0.7), thick: thick * 0.45, alpha: a, cap: "butt" }).glow(at((j + 0.5) / steps), thick * 2.6, color, 0.13 * a); }
  const e = lit(0.995); if (e > 0.02) g.glow(pts[n], thick * 5, color, 0.6 * e).circle(pts[n], thick * 0.5, { fill: look.paper, alpha: e });
  return g;
}
/** Where light goes in a strand of glass cut open along its length: a zigzag from x0 to x1, turning back each time it meets the wall of the core. half: half the width of the core. slant: degrees from the wall. */
export function zigzag({ x0, x1, half, slant = 24, start = 0 }) { const step = half / Math.tan(rad(slant)), out = [[x0, start]]; let x = x0, y = start, d = 1; while (x < x1) { const nx = x + Math.abs(d * half - y) / Math.tan(rad(slant)), e = d * half; if (nx >= x1) { out.push([x1, lerp(y, e, part(x1, x, nx))]); break; } out.push([nx, e]); x = nx; y = e; d = -d; if (step <= 0) break; } return out; }
/** strand(g, look, { x0, x1, y, half }): a strand of glass cut open along its length, flat on the page. The bright core is what the light stays in. Draw the light over it. */
export function strand(g, look, { x0, x1, y = 0, half = 40, wall = half * 1.1 }) {
  const all = half + wall; g.rect(x0, y - all, x1 - x0, all * 2, { fill: g.linear([0, y - all], [0, y + all], [[0, see(look.sky, 0.5)], [0.25, see(look.sky, 0.22)], [0.8, see(look.sky, 0.2)], [1, see(look.sky, 0.42)]]), stroke: look.sky, width: 1.2 });
  return g.rect(x0, y - half, x1 - x0, half * 2, { fill: g.linear([0, y - half], [0, y + half], [[0, see(look.paper, 0.34)], [0.3, see(look.sky, 0.3)], [1, see(look.paper, 0.22)]]), stroke: mix(look.sky, look.paper, 0.6), width: 1 });
}

// ---- 7. Keys and seals
/** key(w, look, { at: the middle of its ring, tilt (["z", deg] turns it on the page), k: size, color, word: the five letters its teeth are cut from, layer, shadow }): deeper cuts are later letters, so two keys match only if their words do. It points along its own +x. */
export function key(w, look, s) {
  const { at, tilt = [], k = 1, color = look.brass, word = KEY, layer, depth, alpha, shadow } = s, cuts = [...word].map((c) => 6 + ((c.charCodeAt(0) - 97) / 25) * 17), x0 = 86, teeth = cuts.flatMap((c, i) => { const x = x0 + (cuts.length - 1 - i) * 13; return [[x + 13, -34 + cuts[cuts.length - 1 - i]], [x + 2.5, -34 + cuts[cuts.length - 1 - i]], [x + 2.5, -12]].slice(0, 2); });
  const a0 = Math.asin(9 / 40), ring = range(41, (i) => polar(40, lerp(a0, TAU - a0, i / 40))), shape = [...ring, [x0 - 6, -9], [x0 - 2, -11], ...[...teeth].sort((a, b) => a[0] - b[0]), [x0 + 68, -9], [x0 + 76, -4], [x0 + 76, 4], [x0 + 70, 9]].map((p) => p.map((v) => v * k)), hole = range(36, (i) => polar(23 * k, (i / 36) * TAU, [-3 * k, 0]));
  if (shadow) cast(w, look, [{ at, tilt, k, outline: shape.map(([x, y]) => [x, -y]) }], layer, alpha, (depth ?? w.depth(at)) + 1);
  return sheet(w, { at, turn: facing(w, tilt), shape, holes: [hole], t: 9 * k, color, gloss: 0.5, depth, layer, alpha, front: (g) => g.with({ scale: k }, () => { g.circle([-3, 0], 31.5, { stroke: shade(color, -0.32), thick: 1.4 }); g.line([[44, 0], [150, 0]], { stroke: shade(color, -0.35), thick: 2 }).line([[44, -4.5], [152, -4.5]], { stroke: shade(color, 0.5), thick: 1.4, alpha: 0.8 }); }) });
}
/** seal(w, look, { at, r, tilt, color, mark: a letter or two pressed into it, layer }): a disc of pressed wax with a frilled edge. The mark says whose it is. */
export function seal(w, look, s) {
  const { at, r = 40, tilt = [], color = look.brass, mark = "", layer, depth, alpha } = s, N = 144;
  return sheet(w, { at, turn: facing(w, tilt), shape: range(N, (i) => { const a = (i / N) * TAU; return polar(r * (0.95 + 0.05 * Math.cos(a * 18)), a); }), t: r * 0.24, color, gloss: 0.4, depth, layer, alpha, front: (g) => { g.circle([0, 0], r * 0.74, { fill: shade(color, -0.1), stroke: shade(color, -0.4), thick: r * 0.035 }).arc([0, 0], r * 0.77, 0.3, 2.6, { stroke: shade(color, 0.4), thick: r * 0.035 }); g.type(mark, [0, r * 0.27], r * 0.84, { fill: shade(color, -0.5), base: "alphabetic" }); } });
}
export { see };
