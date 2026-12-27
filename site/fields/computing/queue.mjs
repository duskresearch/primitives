import { TAU, clamp, lerp, mod, part, phase, range } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { alpha as tint, mix, shade } from "../../engine/color.mjs";

// Twelve places for letters. The tray is a strip of fixed length, and `bend` rolls it into a ring without stretching it.
// `head` counts the letters taken out so far and `tail` counts the letters typed. Letter i always sits in place i mod 12, and never moves while it waits.
const N = 12, CELL = 112, L = N * CELL, R0 = L / TAU, OUT = 86, IN = 64, H = 30, STEP = 48, KEY = 44, TEXT = "HURRY SLOWLY NOTHING GETS LOST ";
const letter = (i) => TEXT[mod(i, TEXT.length)];
/** A point of the tray: u places from its start, `off` toward the inside of the curve. On a phone the straight tray runs down the page. */
function at(u, off, bend, tall) {
  const s = (u - N / 2) * CELL, k = (bend * TAU) / L, a = k * s, y0 = R0 * bend;
  const [x, y] = k < 1e-5 ? [s, y0 - off] : [(1 / k - off) * Math.sin(a), (1 / k - off) * Math.cos(a) - 1 / k + y0];
  return tall ? [y, -x] : [x, y];
}
// One letter follows us through the page: the H, until the N is typed.
const hotness = (i, tail) => (i === 0 ? 1 - phase(tail, 12, 13) : i === 13 ? 1 : 0);
/** Where everything is. A key leaves its place first, and then the copper hand moves on. A key lands first, and then the blue hand moves on. */
function now(s) {
  const head = clamp(s.head, 0, 99), tail = clamp(s.tail, head, head + N - 1 + (s.bend < 0.5 ? 1 : 0)), first = Math.floor(head + 1e-6), last = Math.ceil(tail - 1e-6), f = Math.max(0, head - first), t = tail - last + 1;
  return { first, last, tail, out: part(f, 0.02, 0.62), print: first + phase(f, 0.6, 0.96), fall: part(t, 0, 0.6), copper: first + phase(f, 0.45, 0.95), blue: last - 1 + phase(t, 0.6, 0.98) };
}
const eyes = (s, env) => (env.tall ? { yaw: s.yt, pitch: s.pt } : { yaw: s.yaw, pitch: s.pitch });
/** The machine that reads: it stands behind the straight tray, and behind the ring. */
const machineAt = (s, tall) => (tall ? [lerp(120, 222, s.bend), lerp(822, 392, s.bend)] : [lerp(0, 130 + s.yaw * 1.6, s.bend), lerp(206, 388, s.bend)]);

// ---- Cameras. Each one is a view and the box of world points that has to be seen.
const see = (yaw, pitch, pts) => { const w = space(BLANK(), { yaw, pitch }), q = pts.map(w.p), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys); return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; };
const BLANK = () => ({ look: { ink: "#000", edge: "#000" } });
const block = (x0, y0, x1, y1, z = 0) => [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], round = (r) => range(24, (i) => [r * Math.cos((i / 24) * TAU), r * Math.sin((i / 24) * TAU), 20]);
const ROW = { yaw: -16, pitch: 42, yt: 13, pt: 46 }, LONG = { yaw: -28, pitch: 42 }, DIAL = { yaw: 0, pitch: 54, yt: 0, pt: 74, bend: 1 }, OPEN = { ...DIAL, bend: 0.76 }, SIDE = { yaw: 24, pitch: 40, yt: 20, pt: 63, bend: 1 }, BOTH = { copper: 1, blue: 1 };
const row = (a, b, up = 0, down = 0, v = ROW) => see(v.yaw, v.pitch, block((a - 7) * CELL, -IN - down, (b - 6) * CELL, OUT + up)), rowT = (a, b, up = 0, l = 0, r = 0) => see(ROW.yt, ROW.pt, block(-IN - l, (6 - b) * CELL, OUT + r, (7 - a) * CELL + up));
const ring = (v) => see(v.yaw, v.pitch, [...round(302), [130 + v.yaw * 1.6, 455, 78]]), ringT = (v) => see(v.yt, v.pt, [...round(302), [222, 459, 78]]), bow = (v, tall) => see(tall ? v.yt : v.yaw, tall ? v.pt : v.pitch, [...range(49, (i) => [...at(i / 4, -OUT, v.bend, tall), 20]), tall ? [272, 560, 78] : [84, 412, 78]]), long = () => see(LONG.yaw, LONG.pitch, [...block(-6 * CELL, -IN, 6 * CELL, OUT), [-543, 250, 46], [75, 139, 0], [75, 273, 78], [6.6 * CELL, -190, 0]]), LOW = [0.03, 0.105, 0.97, 0.84], SIDEWAYS = [0.35, 0.135, 0.975, 0.95];

export default {
  ask: "When you type faster than the computer can keep up, where do the letters wait?",
  thumb: 0, strip: [1, 3, 5, 6],
  opening: { ...ROW, bend: 0, head: 0, tail: 5, copper: 0, blue: 0 },
  frame: row(1, 6.6, 190), tall: rowT(1, 6, 300),
  title: { set: { ...SIDE, ...BOTH, head: 12, tail: 20 }, frame: ring(SIDE), room: [0.365, 0.13, 0.985, 0.945], tall: ringT(SIDE), tallRoom: [0.03, 0.1, 0.97, 0.615] },
  beats: [
    { say: "You type HURRY while the computer is busy. The letters wait in a row, in the order they came.", at: "bl", set: {} },
    { say: "When it has a moment, the computer takes the letter that has waited longest. First in, first out. That is a queue.", at: "bl", set: { head: 0.34 } },
    { say: "Moving all the others up would be work, every time. They stay where they are instead, and a copper hand moves on to the next one.", at: "bl", set: { head: 3, copper: 1 }, frame: row(1.7, 7.3, 190, 60), tall: rowT(1, 6, 300) },
    { say: "A blue hand marks the next free place. Each new letter goes in there, and the hand moves on.", at: "bl", set: { ...BOTH, head: 3, tail: 8.54 }, frame: row(3.5, 9.4, 190, 60), tall: rowT(3.4, 9.3, 0, 150) },
    { say: "Now blue has run out of places, though the first ones stand empty again.", at: "tr", set: { ...LONG, ...BOTH, head: 8, tail: 12 }, frame: long(), room: [0.015, 0.19, 0.985, 0.965], tall: rowT(1, 12.6, 300), tallRoom: [0.03, 0.205, 0.97, 0.955] },
    { say: "So bend the row into a ring.", at: "l", size: "l", set: { ...OPEN, ...BOTH, head: 8, tail: 12 }, frame: bow(OPEN), room: [0.385, 0.135, 0.985, 0.95], tall: bow(OPEN, true) },
    { say: "After place 12 comes place 1 again. Blue puts letters in, copper takes them out, and around they go. A letter never moves while it waits.", at: "l", set: { ...DIAL, ...BOTH, head: 11.5, tail: 17 }, frame: ring(DIAL), room: SIDEWAYS, tall: ringT(DIAL) },
    { say: "When blue is one place behind copper, the ring is full, and an old PC beeps at your next key. The gap stays, because blue on top of copper means no letters are waiting.", at: "r", set: { ...SIDE, ...BOTH, head: 12, tail: 23 }, frame: ring(SIDE), room: [0.022, 0.13, 0.655, 0.95], tall: ringT(SIDE) },
    { say: "The letters wait in the ring, each in the place where it landed. Copper follows blue around and never passes it, so they come out in the order you typed them.", at: "l", set: { ...DIAL, ...BOTH, head: 30, tail: 38 }, frame: ring(DIAL), room: SIDEWAYS, tall: ringT(DIAL) },
  ].map((b) => ({ tallRoom: LOW, ...b })),
  play: { say: "Drag the blue hand to type and the copper hand to read. See if you can make one pass the other.", at: "l", set: { head: 0, tail: 5 }, room: SIDEWAYS, tallRoom: [0.03, 0.105, 0.97, 0.8] },
  handles: [["tail", "Letters typed", 88], ["head", "Letters read", 126]].map(([key, label, off]) => ({ key, min: 0, max: 60, step: 1, label, from: 10,
    value: (s) => { const { tail } = now(s), head = Math.round(s.head), n = Math.round(tail) - head; return `${key === "tail" ? Math.round(tail) + " typed" : head + " read"}, ${n === N - 1 ? "and the ring is full" : n ? n + " waiting" : "and no letters are waiting"}`; },
    at: (s, env) => { const v = now(s); return space(BLANK(), eyes(s, env)).p([...at(v[key === "tail" ? "blue" : "copper"] + 0.5, off, s.bend, env.tall), H + 14]); },
    drag: (p, s, env) => { const v = turned(p, s, env, key); return key === "tail" ? clamp(v, s.head, s.head + N - 1) : clamp(v, Math.max(0, s.tail - N + 1), s.tail); } })),
  draw(g, s, env) { g.with({ at: clear(env) }, () => scene(g, s, env)); },
  notes: {
    answer: "They wait in a queue, a row in which the first letter in is the first one out. The computer marks the front of the row and the next free place, and moves only those two marks. The row is joined into a ring, so a place is used again as soon as its letter has been taken out. It fills up only if you get too far ahead.",
    meet: [
      ["Typing ahead", "When a slow program finally wakes up, everything you typed appears at once and in order. It was waiting in a queue."],
      ["Music and video", "A player fills a ring with the next few seconds of sound while it plays the oldest ones. If the filling falls behind, the sound stops."],
      ["The printer", "Ten pages sent by three people usually come out in the order they were sent, because the jobs stand in a queue."],
      ["A stack instead", "Take the newest letter first and HURRY comes out as YRRUH. That order is good for undo and useless for typing."],
    ],
    number: ["15", "keystrokes could wait in the first IBM PC. Its ring had 16 places, and one always stayed free. If the two marks were allowed to meet when the ring was full, full would look the same as empty."],
    wrong: ["The letters shuffle forward, like people in line at a shop.", "In memory, moving things is work. Only the two marks move. Each letter is written once, read once, and stays in one place in between."],
    about: { name: "Queue (abstract data type)", wiki: "https://en.wikipedia.org/wiki/Queue_(abstract_data_type)" }, see: ["computing/stack", "computing/memory", "internet/congestion-control"],
  },
};
/** On a wide screen the ring hurries out from under words that are arriving, and waits for words that are leaving. On a phone the machine stays below them. */
const clear = ({ tall, pos = 0, px }) => { const by = (a, b, c) => phase(pos, a, b) * (1 - phase(pos, b, c)); return tall ? [0, 48 * px * by(4.36, 4.58, 5)] : [-80 * px * (by(7.42, 7.6, 8) + by(8, 8.24, 8.64)), 0]; };
function scene(g, s, env) {
    const { look, tall } = env, view = eyes(s, env), v = now(s), M = machineAt(s, tall), w = space(g, view), k = Math.sin((view.pitch * Math.PI) / 180);
    const hands = [["blue", look.blue, v.blue, H + 6, s.blue], ["copper", look.copper, v.copper, H + 17, s.copper]].map((h) => [...h.slice(0, 4), (env.pos ?? 0) > 1 ? phase(h[4], 0, 0.7) : h[4]]).map(([name, color, u, z, a]) => ({ name, color, z, a, ...hand(u, s.bend, tall, a) }));
    paper(g, w, look, M, v, s);
    machine(w, look, M); w.done();
    tray(g, w, look, s, tall, v, hands);
    const place = (i) => at(mod(i, s.bend > 0.5 ? N : 1e9) + 0.5, 0, s.bend, tall), hub = w.depth([...hands[1].hub, 0]), wait = range(Math.max(0, v.last - v.first), (j) => v.first + j).filter((i) => !(i === v.first && v.out > 0) && !(i === v.last - 1 && v.fall < 1));
    const keys = (behind) => { for (const i of wait) { const [x, y] = place(i); if (w.depth([x, y, 0]) > hub === behind) key(w, look, [x, y, H - 8], i, hotness(i, v.tail)); } w.done(); };
    keys(true);
    for (const h of hands) if (h.a > 0.002) w.extrude({ shape: h.shape, h: 8, at: [0, 0, h.z], color: h.color, gloss: 0.25, layer: h.z }).cylinder({ at: [...h.hub, h.z - 1], r: 26, h: 11, color: h.color, layer: h.z + 0.5 }).cylinder({ at: [...h.hub, h.z + 10], r: 9, h: 4, color: look.cream, layer: h.z + 0.6 });
    w.done();
    keys(false);
    // the letter coming in falls from above the page (on a phone from the side too, so it does not cover the row), and the one going out hops into the machine
    const drop = (q) => { const c = w.p([q[0], q[1], H]), r = Math.max(0, q[2] - H); if (r >= 420) return; const soft = r / 420, R = KEY * (1.05 + 0.4 * soft), a = 0.3 * (1 - soft); // the higher the letter, the softer its shadow
      g.with({ at: [c[0] + 8 + r * 0.22, c[1] + 12 + r * 0.3], scale: [1, k] }, () => g.circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, tint(look.shadow, a)], [0.86 - 0.7 * soft, tint(look.shadow, a)], [1, tint(look.shadow, 0)]]) })); };
    if (v.last > v.first && v.fall < 1) { const i = v.last - 1, up = 1 - v.fall ** 2, p = place(i), q = [p[0] + (tall ? 330 * up : 0), p[1], H - 8 + 1500 * up]; drop(q); key(w, look, q, i, hotness(i, v.tail)); w.done(); }
    if (v.last > v.first && v.out > 0 && v.out < 1) {
      const u = v.out, a = phase(u, 0, 0.88), p = place(v.first), q = [lerp(p[0], M[0], a), lerp(p[1], M[1], a), lerp(H - 8, 24, u) + 4 * 130 * u * (1 - u)], c = w.p([M[0], M[1], TOP + 16]);
      if (u < 0.8) drop(q);
      const mouth = [...range(25, (j) => [c[0] + 50 * Math.cos((j / 24) * Math.PI), c[1] + 50 * k * Math.sin((j / 24) * Math.PI)]), [c[0] - 900, c[1] - 1500], [c[0] + 900, c[1] - 1500]];
      g.with({ clip: u > 0.86 ? mouth : undefined }, () => { key(w, look, q, v.first, hotness(v.first, v.tail)); w.done(); });
    }
  }
/** Turning a pointer on the page into a count, by the shortest way around. */
function turned(p, s, env, key) {
  const { yaw, pitch } = eyes(s, env), c = Math.cos((yaw * Math.PI) / 180), q = Math.sin((yaw * Math.PI) / 180), Y = (-p[1] - (H + 14) * Math.cos((pitch * Math.PI) / 180)) / Math.sin((pitch * Math.PI) / 180), x = p[0] * c + Y * q, y = Y * c - p[0] * q;
  const a = env.tall ? Math.atan2(-y, x) : Math.atan2(x, y), u = (a / TAU) * N + N / 2 - 0.5, v = s[key]; return v + mod(u - v + N / 2, N) - N / 2;
}

/** A typewriter key: a copper ring around a dished disc. */
function key(w, look, [x, y, z], i, hot) {
  const { g } = w, r = KEY, ch = letter(i), c = mix(look.cream, look.signal, hot), D = w.depth([x, y, 0]), top = [x, y, z + 23];
  w.cylinder({ at: [x, y, z], r, h: 17, color: look.copper, gloss: 0.35, depth: D, width: 1.2 }).cylinder({ at: [x, y, z + 17], r: r * 0.87, h: 6, color: c, depth: D - 0.1 });
  w.decal(top, [1, 0, 0], [0, -1, 0], () => {
    g.circle([0, 0], r * 0.76, { fill: g.radial([0, 0], r * 0.78, [[0, shade(c, 0.12)], [0.6, c], [1, shade(c, -0.13)]], [r * 0.24, r * 0.3]), stroke: shade(c, hot > 0.5 ? -0.3 : -0.24), width: 0.8 });
    if (ch === " ") g.line([[-r * 0.38, r * 0.02], [-r * 0.38, r * 0.25], [r * 0.38, r * 0.25], [r * 0.38, r * 0.02]], { stroke: mix(look.ink, look.cream, hot), thick: r * 0.075 }); else g.type(ch, [0, r * 0.07], r * 1.12, { fill: mix(look.ink, look.cream, hot), weight: 550 });
    g.arc([0, 0], r * 0.815, 3.35, 4.75, { stroke: shade(c, 0.75), width: 1.6, alpha: 0.85 });
  }, { nudge: D - 0.2 - w.depth(top) });
}

/** The tray: a flat bar with twelve round wells and a copper cap on each end. In the ring the two caps make the clasp between place 12 and place 1. */
function tray(g, w, look, s, tall, v, hands) {
  const whole = s.bend > 0.999, pt = (u, off = 0) => at(u, off, s.bend, tall), n = 96, side = (off) => range(n + 1, (i) => pt((i / n) * N, off)), outer = side(-OUT), inner = side(IN), rings = whole ? [outer.slice(0, -1), inner.slice(0, -1)] : [[...outer, ...[...inner].reverse()]];
  const on = (r, z, dx = 0, dy = 0) => r.map(([x, y]) => { const p = w.p([x, y, z]); return [p[0] + dx, p[1] + dy]; }), tone = shade(look.plum, -0.75), f = ([x, y]) => [x, -y];
  for (const [d, a] of [[1, 0.14], [1.8, 0.1]]) g.poly(rings.map((r) => on(r, 0, 12 * d, 17 * d)), { fill: look.shadow, alpha: a, rule: "evenodd" });
  for (const h of hands) if (h.a > 0.002) g.poly([on(h.shape, 0, 14, 21), on(range(40, (i) => [h.hub[0] + 26 * Math.cos((i / 40) * TAU), h.hub[1] - 26 * Math.sin((i / 40) * TAU)]), 0, 14, 21)], { fill: look.shadow, alpha: 0.24 });
  w.extrude({ shape: rings[0], holes: rings.slice(1), h: H, color: look.plum, smooth: true, width: 1.5 }).done();
  w.decal([0, 0, H], [1, 0, 0], [0, -1, 0], () => {
    for (const off of [-OUT + 7, IN - 7]) g.line(side(off).map(f), { stroke: shade(look.plum, 0.4), width: 0.9, alpha: 0.8 });
    for (let i = 0; i < N; i++) {
      const c = f(pt(i + 0.5)), kept = range(Math.max(0, v.last - v.first), (j) => v.first + j).some((q) => mod(q, N) === i && !(q === v.first && v.out > 0) && !(q === v.last - 1 && v.fall < 1));
      g.circle(c, 50, { fill: g.linear([c[0] - 30, c[1] - 50], [c[0] + 30, c[1] + 50], [[0, shade(look.plum, -0.72)], [1, shade(look.plum, -0.36)]]), stroke: look.edge, width: 1 }).arc(c, 51, -0.2, 2.1, { stroke: shade(look.plum, 0.5), width: 1.3 });
      if (kept) g.circle([c[0] + 9, c[1] + 12], KEY + 1, { fill: tone, alpha: 0.42 });
      g.type(String(i + 1), f(pt(i + 0.5, -OUT + 20)), 22, { fill: mix(look.plum, look.cream, 0.8), weight: 600 });
    }
  }).done();
  g.with({ clip: rings.map((r) => on(r, H)), rule: "evenodd" }, () => { for (const h of hands) if (h.a > 0.002) g.poly(on(h.shape, H, 7, 10), { fill: tone, alpha: 0.4 }); });
  for (const [a, b] of [[-0.055, 0.004], [N - 0.004, N + 0.055]]) w.extrude({ shape: [pt(a, -OUT - 2), pt(b, -OUT - 2), pt(b, IN + 2), pt(a, IN + 2)], h: H + 3, color: shade(look.copper, -0.3) });
  w.done();
}

/** A hand like the hand of a clock, a thin bar that opens into a leaf. Along the straight tray it points from in front, and in the ring it turns around the middle. */
function hand(u, bend, tall, a) {
  const b = phase(bend, 0.3, 1), away = (1 - a) * 620, tip = 50 + away, p = at(u + 0.5, tip, bend, tall), q = at(u + 0.5, lerp(172, R0, b) + away, bend, tall), len = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(p[0] - q[0]) / len, (p[1] - q[1]) / len];
  const put = (l, k) => [q[0] + d[0] * l - d[1] * k, q[1] + d[1] * l + d[0] * k], wide = (l) => { const t = clamp((l - len + 64) / 64); return 6 * (1 - t) + 42 * Math.sqrt(t) * (1 - t); }, ls = [-34 * b, len - 64, ...range(16, (i) => len - 64 + 64 * ((i + 1) / 16))];
  return { hub: q, shape: [...ls.map((l) => put(l, wide(l))), ...ls.slice(0, -1).reverse().map((l) => put(l, -wide(l)))] };
}

const TOP = 62; // the height of the machine
/** The machine that reads: keys go in at the top, and the letters come out on paper. */
function machine(w, look, [x, y]) {
  const { g } = w, hole = [x, y, TOP];
  w.box({ at: [x, y, 0], size: [150, 134, TOP], color: look.plum, layer: 1, width: 1.4 });
  w.decal([x, y - 67, TOP / 2], [1, 0, 0], [0, 0, -1], () => g.rect(-66, -TOP / 2 + 8, 132, TOP - 16, { stroke: shade(look.plum, 0.4), width: 0.9, r: 4, alpha: 0.8 }), { layer: 1.1 });
  w.decal(hole, [1, 0, 0], [0, -1, 0], () => { g.rect(-68, -60, 136, 120, { stroke: shade(look.plum, 0.4), width: 0.9, r: 5, alpha: 0.8 }).circle([10, 13], 60, { fill: shade(look.plum, -0.75), alpha: 0.4 }).circle([0, 0], 52, { fill: shade(look.plum, -0.8) }); }, { layer: 1.1 });
  w.cylinder({ at: hole, r: 60, inner: 50, h: 16, color: look.copper, gloss: 0.3, layer: 1.2, width: 1.2 });
  w.cylinder({ at: [x - 92, y + 60, 24], axis: "y", turn: [["z", 180]], r: 17, h: 120, color: look.copper, gloss: 0.3, layer: 0.9, width: 1.2 });
}

/** What the computer has read so far. The tape slides out from under the roller with each letter already on it, and its torn end curls up. */
function paper(g, w, look, [mx, my], v, s) {
  const x1 = mx - 75, x0 = x1 - 84 - v.print * STEP, h = 44, y = my, curl = (x) => 46 * clamp((x0 + 96 - x) / 96) ** 2, c = (x, dy, dx = 0, sh = 0) => { const z = curl(x), p = w.p([x + dx, y + dy, z]); return [p[0] + sh * (7 + z * 0.35), p[1] + sh * (10 + z * 0.8)]; };
  const xs = range(9, (i) => x0 + i * 12), line = (sh) => [...range(11, (i) => c(x0, -h + (i / 10) * 2 * h, i % 2 ? 8 : 0, sh)), ...xs.slice(1).map((x) => c(x, h, 0, sh)), c(x1, h, 0, sh), c(x1, -h, 0, sh), ...[...xs].reverse().slice(0, -1).map((x) => c(x, -h, 0, sh))];
  g.poly(line(1), { fill: look.shadow, alpha: 0.18 });
  const a = w.p([x0, y, 0]), b = w.p([x0 + 100, y, 0]);
  g.poly(line(0), { fill: g.linear(a, b, [[0, shade(look.cream, 0.5)], [0.55, shade(look.cream, -0.1)], [1, look.cream]]), stroke: look.edge, width: 1.2 });
  w.decal([x1, y, 0], [1, 0, 0], [0, -1, 0], () => { for (let i = Math.max(0, v.first - 26); i <= v.first; i++) { if (i === v.first && v.print - i < 0.01) continue; g.type(letter(i), [-40 - (v.print - i - 0.5) * STEP, 4], 56, { fill: mix(look.ink, look.signal, hotness(i, v.tail)), weight: 550 }); } }).done();
}
