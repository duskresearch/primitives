// The Mathematics page: one point rolls down a long table, seen from a single height, and its line is never broken.
// `u` is the place in the story, a whole number at each stop. Everything on the table is worked out from where the point is.
import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, lerp, mod, part, phase, polar, rad, range, smooth, through } from "../../engine/math.mjs";
import { mix, ramp, shade } from "../../engine/color.mjs";
import { ON, R, binAt, choose, disc, facing, hoop, inset, lineShadow, paper, path3, pegboard, pin, pinTop, point, polygon, surface, threads, tile, torus, tosses, trail3, wayDown } from "./parts.mjs";

const PITCH = 56, S = Math.sin(rad(PITCH)), C = Math.cos(rad(PITCH)), Z = R;
const seen = ([x, y, z]) => [x, -(y * S + z * C)]; // table to page

// ---- 0. The star board: 48 pins, and the point always goes to the 19th pin along
const N = 48, SKIP = 19, PINS = range(N, (i) => [...polar(132, -Math.PI / 2 + (i * TAU) / N), 18]), PEGS = PINS.map((p) => pinTop(p)), stop = (c) => PEGS[mod(c * SKIP, N)];

// ---- 1. The floor: hexagons with sides 100 long, corner toward the reader
const L = 100, F = [0, -480], W3 = Math.sqrt(3) * L, corner = polygon(6, L, 90, F), hexAt = (q, r) => [F[0] + W3 * (q + r / 2), F[1] + 1.5 * L * r];
const TILES = []; for (let r = -2; r <= 1; r++) for (let q = -5; q <= 5; q++) { const c = hexAt(q, r), d = Math.hypot(c[0] - F[0] - 90, c[1] - F[1] + 40); if ((q || r) && c[0] > -270 && c[0] < 540) TILES.push({ c, d, tone: mod(q - r, 3) }); }
TILES.sort((a, b) => a.d - b.d);
const up = 10, onFloor = [[0, -158, Z], [0, F[1] + 2 * L, up], ...range(7, (i) => [...corner[i % 6], up]), ...[5, 4, 3].map((i) => [...corner[i], up]), [0, F[1] - 2 * L, up], [W3 / 2, F[1] - 2.5 * L, up], [W3 / 2, F[1] - 3.5 * L, up], [0, F[1] - 4 * L, up]];

// ---- 2. The coil: a point going around a circle while the circle moves along. Then the circle goes around too: the ring
const AX = -150, HIGH = 190, r1 = 58, BIG = 175, LAPS = 14, PITCHY = (TAU * BIG) / LAPS, Y0 = F[1] - 4 * L - 150, YT = Y0 - 13.25 * PITCHY, RING = [AX + BIG, YT, r1];
const axis = (y) => ({ x: AX, z: HIGH - (HIGH - r1) * phase(-y, -(YT + 4.4 * PITCHY), -(YT + 0.6 * PITCHY)), r: r1 });
const around = (y) => ((y - YT) / -PITCHY) * TAU; // the angle around the circle; it is a whole number of turns where the ring begins
const coilAt = (y) => { const { x, z, r } = axis(y), a = around(y); return [x - r * Math.cos(a), y, z + r * Math.sin(a)]; };
const ringAt = (k, r = r1 + 1.6) => { const f = Math.PI + k * TAU, a = k * LAPS * TAU, q = BIG + r * Math.cos(a); return [RING[0] + q * Math.cos(f), RING[1] + q * Math.sin(f), r1 + r * Math.sin(a)]; };
const lead = through([[0, F[1] - 4 * L, up], [0, F[1] - 4 * L - 45, Z], [-6, Y0 + 62, 16], [-44, Y0 + 26, 74], [-106, Y0 + 9, 128], coilAt(Y0), coilAt(Y0 - 4)], 14).slice(0, -14); // off the table and up onto the circle
const coil = range(13.25 * 40 + 1, (i) => coilAt(Y0 - (i / 40) * PITCHY)), ring = range(LAPS * 40 + 1, (i) => ringAt(i / (LAPS * 40)));

// ---- 3. The peg board, propped up a little steeper than the table
const TILT = 72, BOARD = { at: [0, 0, 0], rows: 8, high: 286, number: choose, foot: (k) => choose(8, k) }, BX = 70, end = YT - 450, HOME = add(seen([BX, end, Z]), [0, 115.5]);
const TURNS = [0, 0, 1, 0, 0, 1, 0, 0], BIN = 2, LIP = [[0, 112, 29], [0, 92, 29], [0, 78, 28], [0, 67, 10]];
const out = through([[ring.at(-1)[0], YT, r1], [ring.at(-1)[0] + 1, YT - 90, 30], [ring.at(-1)[0] + 14, YT - 180, Z], [-130, YT - 285, Z], [BX - 60, YT - 350, Z], [BX - 8, YT - 398, Z], [BX, end, Z]], 14);

// ---- The whole way, and the places on it that matter
const START = PEGS[0], over = [START, [0, -141, 30], [0, -152, 24], [0, -160, Z + 1]];
const pts = [...over, ...onFloor.slice(1), ...lead.slice(1), ...coil.slice(1), ...ring.slice(1), ...out.slice(1)], WAY = path3(pts), mark = (i) => WAY.part(i), i0 = over.length, l0 = i0 + onFloor.length - 2, c0 = l0 + lead.length - 1, t0 = c0 + coil.length - 1, e0 = t0 + ring.length - 1;
const DROP = path3([...LIP, ...wayDown(BOARD, TURNS, 0).slice(1)]);
const KEY = [[0.3, 0], [0.55, mark(i0)], [0.72, mark(i0 + 1)], [1, mark(i0 + 7)], [1.35, mark(i0 + 10)], [2, mark(l0 - 3) + 0.004], [2.12, mark(l0)], [2.3, mark(c0)], [3, mark(c0 + 8.3 * 40)], [3.42, mark(t0)], [4, lerp(mark(t0), mark(e0), 9.25 / LAPS)], [5, lerp(mark(t0), mark(e0), 13.2 / LAPS)], [5.1, mark(e0)], [5.42, 1]];
const where = (u) => { let k = 0; while (k < KEY.length - 2 && u > KEY[k + 1][0]) k++; return lerp(KEY[k][1], KEY[k + 1][1], part(u, KEY[k][0], KEY[k + 1][0])); };
const falling = (u) => 0.56 * part(u, 5.42, 6) + 0.44 * part(u, 6, 6.25);

// ---- The others: 160 balls, each with its own eight turns
const CROWD = (() => { const n = Array(9).fill(0); n[BIN] = 1; return range(160, (i) => { const turns = tosses(i, 8, 4).map((q) => 1 - q), k = turns.reduce((a, b) => a + b, 0), j = n[k]++; return { k, j, from: 6.12 + 0.0034 * i, turns }; }); })();
const ways = new Map(), wayOf = (i) => { if (!ways.has(i)) ways.set(i, path3(wayDown(BOARD, CROWD[i].turns, CROWD[i].j))); return ways.get(i); };

export default {
  flow: true, live: true, still: 2,
  ask: "Give a point a rule to follow and it draws a shape. Change the rule and it draws another.",
  opening: { u: 0 },
  frame: [-160, -140, 320, 270], tall: [-150, -170, 300, 340],
  title: { set: { u: 0 }, frame: [-174, -152, 320, 240], tall: [-106, -148, 232, 284] },
  cover: 0, thumb: 0,
  stops: [
    { stop: "Shapes", say: "Six equal steps, with a sixth of a turn after each one, bring the point back to where it began.", go: 0, set: { u: 1 }, frame: [-120, 288, 240, 206], tall: [-105, 268, 210, 236], at: "l" },
    { say: "Repeat that shape and it covers a floor. Three corners always meet, and together they leave no gap.", set: { u: 2 }, frame: [-268, 130, 800, 560], tall: [-225, 236, 460, 640], at: "l" },
    { stop: "Curves", say: "Now the point goes around a circle while the circle moves forward. Its shadow flattens all that turning into a wave.", go: 1, set: { u: 3 }, frame: [-230, 951, 330, 400], tall: [-228, 911, 322, 450], at: "r" },
    { stop: "Surfaces", say: "Carry the circle around a bigger circle and it sweeps out a ring.", go: 2, set: { u: 4 }, frame: [-225, 1491, 500, 440], tall: [-222, 1425, 496, 500], at: "l" },
    { say: "Two turns reach every spot on it: one around the hole, one around the tube.", set: { u: 5 }, frame: [-230, 1549, 214, 29], room: [0.03, -0.08, 0.64, 0.12], tall: [-222, 1541, 214, 290], at: "r" },
    { stop: "Counting", say: "At each peg the point goes left or right. The number on a peg counts the ways to reach it. It is the sum of the numbers right above it.", go: 3, set: { u: 6 }, frame: [-226, 2077, 520, 448], tall: [-150, 2097, 440, 470], at: "l" },
    { stop: "Chance", say: "One drop is anybody's guess. With a hundred and sixty more, a shape appears, because most of the ways down lead near the middle.", go: 4, set: { u: 7 }, frame: [-218, 2068, 576, 776], tall: [-218, 2091, 576, 790], at: "l" },
    { say: "There are 256 ways down, and 28 of them end where this point did. Before it fell, that was all anyone could know.", set: { u: 8 }, frame: [-214, 2686, 226, 182], tall: [-142, 2641, 180, 224], at: "l" },
  ],
  draw(g, s, env) {
    const { look, view, t } = env, u = s.u, near = (y0, y1) => view[1] < y1 && view[3] > y0, w = space(g, { yaw: 0, pitch: PITCH }), at = where(u), pos = WAY.at(at);
    // ---- the star board
    const leave = smooth(part(u, 0.04, 0.3)), H = t * 0.42 + 7, c = Math.floor(H), f = H - c, run = [0, 1, 2].map((j) => lerp(stop(c)[j], stop(c + 1)[j], f)), free = [0, 1, 2].map((j) => lerp(run[j], stop(c + 1)[j], leave)), lift = [0, 1, 2].map((j) => lerp(run[j], START[j], leave) + (j === 2 ? 40 * Math.sin(Math.PI * leave) : 0));
    if (near(-260, 220)) {
      disc(w, look, { r: 150, ticks: 0 });
      const tone = (age) => ramp([shade(look.point, 0.06), look.point, shade(look.point, -0.12), mix(look.point, look.indigo, 0.3)], age / N), list = [];
      for (let k = N - 1; k >= 0; k--) { const a = stop(c - k), b = stop(c - k + 1); if (k) list.push([w.p(a), w.p(b), tone(k)]); else list.unshift([w.p(free), w.p(b), tone(N - 1)]), list.push([w.p(a), w.p(free), tone(0)]); }
      w.paint([0, 0, 40], () => threads(g, look, list, { thick: 2 }), { nudge: -200 });
      PINS.forEach((p) => pin(w, look, p, { nudge: -260 }));
    }
    if (u < 0.3) point(w, look, add3(lift, [0, 0, 4]), { floor: 18, layer: 3 });
    // ---- the floor
    if (near(100, 900)) {
      for (let i = 0; i < 6; i++) { const k = part(at, mark(i0 + 1 + i), mark(i0 + 2 + i)), h = smooth(k); if (k > 0) { const a = corner[i], b = corner[(i + 1) % 6]; const m = [(F[0] + a[0] + b[0]) / 3, (F[1] + a[1] + b[1]) / 3]; tile(w, look, inset([F, a, b], 4).map((q) => [q[0] - m[0], q[1] - m[1]]), { at: [...m, 46 * (1 - h)], h: up, text: i + 1, size: 34, color: i % 2 ? look.rose : look.plaster, alpha: clamp(k * 3) }); } }
      TILES.forEach((q, i) => { const k = part(u, 1.02 + 0.55 * (q.d / 560), 1.3 + 0.55 * (q.d / 560)); if (k > 0) tile(w, look, inset(polygon(6, L), 5), { at: [...q.c, 60 * (1 - smooth(k))], h: up, color: [look.plaster, look.indigo, look.rose][q.tone], alpha: clamp(k * 3) }); });
    }
    // ---- the coil and its shadow, the circle that carries the point
    const y = clamp(pos[1], YT, Y0), inCoil = at > mark(c0) && at <= mark(t0), k = part(at, mark(t0), mark(e0));
    if (near(780, 1860)) {
      const py = (Y0 + YT) / 2 + 62 - 700 * (1 - smooth(part(u, 1.98, 2.4))), px = AX + 0.7 * HIGH; // the sheet slides in from below
      if (u > 1.98) paper(w, look, { at: [px, py, 0], size: [186, 640] }), w.line([[px, py + 320, 0.2], [px, py - 320, 0.2]], { stroke: look.rule, width: 1, depth: 7e5, layer: -1 });
    }
    // ---- the line itself, only the piece in view
    const piece = (p, q, o, dim) => { const A = mark(p), B = Math.min(at, mark(q)); if (B <= A) return; const cut = WAY.cut(A, B), ys = cut.map((v) => seen(v)[1]); if (!near(Math.min(...ys) - 80, Math.max(...ys) + 80)) return; if (dim) lineShadow(w, look, [...cut, ...(dim.on ?? [])], dim); trail3(w, look, cut, o); };
    const wave = { alpha: 0.62, thick: 5, nudge: 6e5, color: look.indigo, layer: -1 }, last = c0 + 520 - 170;
    piece(0, l0, { layer: 1, step: 99 }); piece(l0, last, { layer: 0.5 }); piece(last, t0, { layer: -0.5 });
    if (at > mark(l0) && near(600, 1860)) lineShadow(w, look, WAY.cut(mark(l0), Math.min(at, mark(t0))), wave); piece(e0, pts.length - 1, {}, { nudge: 1e5, on: at < 1 ? [] : [[BX, end - 45 * part(u, 5.42, 5.5), Z]] }); // and its shadow runs on to the foot of the board
    if (inCoil) { const q = axis(y); hoop(w, look, range(48, (i) => { const e = (i / 48) * TAU; return [q.x + q.r * Math.cos(e), y, q.z + q.r * Math.sin(e)]; }), { nudge: 2, thick: 4, layer: 0.5, alpha: part(at, mark(c0), mark(c0 + 14)) }); }
    // ---- the ring
    if (k > 0 && near(seen(RING)[1] - 260, seen(RING)[1] + 330)) {
      const f0 = 0.5, skin = torus(BIG, r1, RING), n = Math.ceil(k * LAPS * 48), wound = range(n + 1, (i) => (k * i) / n);
      surface(w, look, skin, { u: [f0, f0 + k], nu: Math.max(4, Math.round(140 * k)), nv: 72, shut: [k > 0.9999, true], back: shade(look.rose, -0.1), solid: k > 0.9999 || ((q) => q > f0 + 0.05 && q < f0 + k - 0.22), view });
      lineShadow(w, look, range(61, (i) => [...polar(BIG, (f0 + (k * i) / 60) * TAU, RING), r1]), { thick: 2 * r1 * 1.05, alpha: 0.3, layer: -0.8 });
      trail3(w, look, wound.map((q) => ringAt(q)), { nudge: ON, show: (p, i) => facing(w, skin, f0 + wound[i], wound[i] * LAPS) });
      if (k < 0.9999) hoop(w, look, range(48, (i) => torus(BIG, r1 + 1, RING)(f0 + k, i / 48)), { thick: 6, nudge: 44 });
    }
    if (u >= 0.3 && at < 1) point(w, look, k > 0 && k < 1 ? ringAt(k, r1 + R) : pos, { floor: inCoil ? 0 : k > 0 && k < 1 ? null : pos[2] - Z, nudge: k > 0 && k < 1 && facing(w, torus(BIG, r1, RING), 0.5 + k, k * LAPS) ? 80 : inCoil ? 26 : 4, layer: at < mark(l0) ? 3 : k > 0 ? 0 : 0.5 });
    w.done();
    // ---- the board
    const home = add(HOME, [0, 560 * (1 - smooth(part(u, 4.3, 5.25)))]); // it slides up as the point gets near
    if (near(home[1] - 200, home[1] + 900)) {
      const v = space(g, { yaw: 0, pitch: TILT, at: home }), d = falling(u), here = DROP.at(d), row = clamp((-here[1] + 40) / 50.2, 0, 8);
      pegboard(v, look, { ...BOARD, upto: u < 5.42 ? 0 : u < 6 ? row + 1 : 9 });
      if (d > 0) trail3(v, look, DROP.cut(0, d), { nudge: 2, closed: true }); // no round ends, so it carries on from the line on the table
      if (at >= 1) point(v, look, here, { floor: Math.max(0, here[2] - R), layer: 2 });
      CROWD.forEach((q, i) => { const e = part(u, q.from, q.from + 0.3); if (e <= 0) return; const p = e < 1 ? wayOf(i).at(e ** 1.25) : binAt(BOARD, q.k, q.j); point(v, look, p, { floor: e < 1 ? 0 : null, color: look.plaster, alpha: clamp(e * 12) }); });
      v.done();
    }
  },
};
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
