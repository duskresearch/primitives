// A picture cut into sixteen pieces, passed around a crowd of phones that lie in rings around the one that had it first. Every second in it is worked out in _peer-to-peer.mjs.
// t is the second of the shared sending. one is the clock when the first phone does everything itself. alone says which of the two is running: halfway between them both clocks stand at zero, so one runs back before the other starts. cut lifts the sixteen pieces apart. off: the first phone is switched off. rare points out one piece. pair points out two friends. here brings the crowd in from outside. air: how high and how large the pieces fly, and from halfway on how far the screens under them dim. rings: how big the crowd is.
import { space } from "../../engine/solid.mjs";
import { clamp, hash, lerp, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade, alpha as see } from "../../engine/color.mjs";
import { PHONE, VIEW } from "./parts.mjs";
import { plane, slab } from "./_hash.mjs";
import { PH, PIECES, PW, RINGS, STEP, INNER, block, crowd, flower, spot } from "./_peer-to-peer.mjs";

const LEFT = 16, RARE = 3, ONE = 24.5, BODY = slab(PHONE.w, PHONE.h, 34, 8), GLASS = slab(216, 456, 23, 8), NOTCH = slab(52, 12, 6, 3).map(([x, y]) => [x, y - 213]), GRID = [...range(3, (i) => [[(i - 1) * PW, -228], [(i - 1) * PW, 228]]), ...range(3, (i) => [[-108, (i - 1) * PH], [108, (i - 1) * PH]])], STEEP = { ...VIEW, pitch: 68 }, flats = [VIEW, STEEP].map((v) => space({ look: { ink: "#000", edge: "#000" } }, v)), P = (tall, x, y) => flats[tall ? 1 : 0].p([x, y, 0]); // a phone held upright looks down more steeply, so the round crowd fills its tall page
const DOWN = (294 * Math.PI) / 180, edgeAt = (rings) => INNER + rings * STEP + 30; // the way that points straight down the page, and how far out the crowd reaches

export default {
  ask: "How can a hundred people download a file almost as fast as ten?",
  opening: { t: 0, one: 0, alone: 0, cut: 0, off: 0, rare: 0, pair: 0, here: 1, rings: 3, clocks: 0, air: 0 },
  frame: [-330, -330, 660, 600], tall: [-260, -330, 520, 600],
  title: { set: { t: 17.5, air: 0.5 }, frame: [-2658, -419, 3543, 2215], tall: [-760, -1900, 1500, 2800], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "One phone has a picture that a lot of people want. Cut it into sixteen pieces, and say that sending one piece takes a second.", at: "l", set: { cut: 1, here: 0 } },
    { say: "Sixty-four friends ask for it, and the first phone serves them one by one, 16 seconds each. After 24 seconds only one has the whole picture. The last will wait 17 minutes.", at: "r", set: { alone: 1, one: ONE }, frame: [-1200, -1400, 3100, 2700], tall: [-1220, -1860, 2440, 3700] },
    { say: "So the first phone sends each piece only once and asks everybody to pass it on. In the first second 1 piece is in the air. Then it is 2, then 4, 8 and 16, and now 32 are on their way.", at: "l", set: { t: 5.5 }, frame: [-1900, -1400, 3100, 2700], tall: [-1220, -1860, 2440, 3700] },
    { say: "Neither of these two has heard from the first phone yet. Each has a piece the other is missing, so they swap.", at: "bl", set: { t: 9.5, pair: 1 }, frame: [-340, -1090, 700, 500], tall: [-290, -1330, 600, 900] },
    { say: "Soon sixty pieces\nare in the air\nat once.", size: "l", at: "r", set: { t: 13.5, air: 1 }, frame: [-60, -930, 1860, 1500], tall: [-900, -1750, 1800, 3150] },
    { say: "After 16 seconds the first phone has sent every piece once. It can switch off now. The whole picture is out there, even though nobody else has all of it.", at: "bl", set: { t: 16.5, off: 1 }, frame: [-900, -700, 1800, 1130], tall: [-620, -1050, 1240, 2100] },
    { say: "One piece has very few copies. Everybody asks for the rarest piece first, so second by second it goes from 1 copy to 2, then 4, 8 and 16.", at: "r", set: { t: 19.5, off: 1, rare: 1 }, frame: [-1200, -1400, 3100, 2700], tall: [-1220, -1860, 2440, 3700] },
    { say: "After 24 seconds everybody has the picture. A single sender gets slower with each person who asks. Here each person who asks is one more sender.", at: "l", set: { t: 24, off: 1 }, frame: [-1840, -1180, 2800, 2360], tall: [-1220, -1860, 2440, 3700] },
  ],
  play: { say: "Shrink the crowd to 9 friends,\nthen pull it out to 110.\nHow many seconds does that add?\nSend the picture again to check.", at: "l", set: { t: 99, off: 1, clocks: 1 }, frame: [-2460, -1840, 4920, 3560], room: [0.32, 0.02, 0.98, 0.98], tall: [-2430, -3240, 4860, 5300] },
  buttons: [{ name: "send", label: "Send it again", from: 9, lasts: 7, says: (s) => `All ${friends(s)} friends have the whole picture after ${crowd(friends(s), LEFT).done} seconds` }],
  handles: [{ key: "rings", min: 1, max: 4, step: 1, label: "Size of the crowd", from: 9, keeps: true, value: (s) => `${friends(s)} friends. If they pass it on it takes ${crowd(friends(s), LEFT).done} seconds, and from one phone ${late(friends(s))}`, at: (s, env) => { const r = edgeAt(s.rings); return P(env.tall, r * Math.cos(DOWN), r * Math.sin(DOWN)); } }],
  thumb: 6, strip: [1, 3, 4, 8],
  draw(g, s, env) {
    g.flood(env.look.ground);
    const { look, view } = env, w = space(g, env.tall ? STEEP : VIEW), whole = Math.max(1, Math.ceil(s.rings - 1e-6)), grow = smooth(1 - (whole - s.rings)), n = RINGS[Math.min(4, whole) - 1], C = crowd(n, LEFT), since = env.since?.send ?? Infinity, t = Math.min(C.done, since < Infinity ? since * 4 : s.t * clamp(1 - 2 * s.alone)), sec = Math.floor(t + 1e-6), f = t - sec, off = s.off * smooth(part(t, LEFT, LEFT + 0.5)), alone = s.alone > 0.5, one = Math.max(0, 2 * s.one - ONE), cut = clamp(2 * s.cut - 1);
    const inner = n - (whole > 1 ? RINGS[whole - 2] : 0), at = C.P.map((p, i) => { const out = (i > n - inner && whole > 1 ? (1 - grow) * 2600 : 0) + (i ? (1 - smooth(s.here)) * 2200 : 0); return { ...p, x: p.x + Math.cos(p.a) * out, y: p.y + Math.sin(p.a) * out }; });
    const seen = ({ x, y }) => { const [a, b] = w.p([x, y, 0]); return a > view[0] - 300 && a < view[2] + 300 && b > view[1] - 300 && b < view[3] + 300 + 500 * s.air; };
    // ---- the floor: a soft pool of light under the crowd, and its edge
    const R = edgeAt(lerp(whole - 1, whole, grow));
    plane(w, [0, 0, 0], [1, 0, 0], [0, -1, 0], () => { g.circle([0, 0], R * 1.25, { fill: g.radial([0, 0], R * 1.25, [[0, see(look.sky, 0.3)], [0.6, see(look.sky, 0.12)], [1, see(look.sky, 0)]]) }); if (s.clocks > 0.01) g.circle([0, 0], R, { stroke: look.sky, width: 1.4, alpha: 0.7 * s.clocks }); });
    // ---- the phones
    const order = at.map((p, i) => i).filter((i) => seen(at[i])).sort((a, b) => at[b].y - at[a].y);
    for (const i of order) {
      const p = at[i], got = range(PIECES, (k) => (!i || (alone ? (i - 1) * PIECES + k < Math.floor(one) : C.at[i][k] <= sec) ? 1 : 0));
      if (cut > 0 && !i) got.fill(1 - smooth(clamp(cut * 3)));
      lay(w, g, look, p, { body: i === 0 ? mix(look.flash, look.navy, off) : i === 30 || i === 31 ? mix(look.sky, look.mint, s.pair) : look.sky, got, dark: i === 0 ? off : 0, dim: i ? 0.6 * part(s.air, 0.5, 1) : 0, rare: i ? s.rare : s.rare * (1 - off) });
    }
    // the rare piece shines. Its light travels with it, so nothing switches on when it lands
    const shine = (p, a) => { if (a > 0.01) g.glow(p, 230, look.flash, 0.9 * a); };
    if (s.rare > 0.01) for (const i of order) if (!i || C.at[i][RARE] <= sec) shine(w.p([...slot(at[i], RARE), 24]), i ? s.rare : s.rare * (1 - off));
    // ---- pieces on their way. Where one is pointed out, the others that would cross it stay out of the picture
    const PAIR = [30, 31], over = (q) => !PAIR.includes(q.from) && PAIR.some((i) => { const a = at[q.from], b = at[q.to], c = at[i]; if (!c) return false; const l = Math.hypot(b.x - a.x, b.y - a.y) || 1, h = clamp(((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) / l / l); return Math.hypot(a.x + (b.x - a.x) * h - c.x, a.y + (b.y - a.y) * h - c.y) < 330; });
    const fly = (from, to, k, u, size = 1) => { if (size < 0.02) return; const A = slot(at[from], k), B = slot(at[to], k), e = smooth(u), far = Math.hypot(A[0] - B[0], A[1] - B[1]), turn = at[from].a + (((at[to].a - at[from].a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * e; const side = (Math.sin(Math.PI * e) * 46) / (far || 1), o = [lerp(A[0], B[0], e) + (B[1] - A[1]) * side, lerp(A[1], B[1], e) - (B[0] - A[0]) * side, 26 + Math.sin(Math.PI * e) * (60 + far * 0.32) * (1 + 1.2 * s.air)]; if (k === RARE) shine(w.p([o[0], o[1], o[2] - 2]), s.rare * smooth(e * 3)); piece(w, g, look, o, turn, k, size * (1 + (0.35 + 0.35 * s.air) * Math.sin(Math.PI * e)), k === RARE ? s.rare : 0); };
    if (!alone && C.sends[sec] && t < C.done) for (const q of C.sends[sec]) if (f > 0 && (seen(at[q.from]) || seen(at[q.to]))) fly(q.from, q.to, q.piece, part(f, 0.04 * hash(q.to, 3), 0.94), (q.piece === RARE ? 1 : 1 - smooth(s.rare)) * (over(q) ? 1 - smooth(s.pair) : 1));
    if (alone) { const j = Math.floor(one); fly(0, Math.floor(j / PIECES) + 1, j % PIECES, one - j); }
    if (cut > 0) for (let k = 0; k < PIECES; k++) { const [x, y] = spot(k), c = smooth(cut), q = slot(at[0], 0, [x * (1 + 0.34 * c), y * (1 + 0.16 * c)]); piece(w, g, look, [q[0], q[1], 24 + 70 * c + 26 * c * hash(k, 4)], at[0].a, k, 1, 0, true); }
    if (s.clocks > 0.01) clocks(g, look, env, n, sec, s.clocks);
  },
  notes: {
    answer: "The file is cut into pieces, and everybody who has a piece passes it on while still collecting the rest. With one sender the work grows with every person who asks. In a crowd each new person is one more sender, so ten times as many people need only a little longer. Sharing like this is called peer to peer.",
    meet: [
      ["Big free downloads", "Whole operating systems such as Linux are offered this way. Thousands of strangers hand each other the pieces, and the people who made it pay for very little sending."],
      ["Game updates", "Some game shops let the computers in one house or on one network pass an update to each other, so it comes in from outside only once."],
      ["Gossip", "One person calls a friend. Then both call somebody new, and then all four do. After ten rounds more than a thousand people know, and nobody has made more than ten calls."],
    ],
    number: ["24 s", "for 64 friends, against 17 minutes with one sender. For 110 friends the crowd needs 25 seconds, and one sender almost half an hour."],
    wrong: ["Somebody in the middle still has to keep the whole file.", "Nobody has to. As long as each piece is somewhere in the crowd, the file is complete, even at a moment when no single phone holds all of it. It is lost when the last copy of any one piece goes away."],
    about: { name: "Peer-to-peer", wiki: "https://en.wikipedia.org/wiki/Peer-to-peer" }, see: ["computing/growth", "cells/cell-division", "animals/ant-trail", "internet/packets"],
  },
};

/** How many friends the crowd has, and how long one phone would need to serve them all. */
const friends = (s) => RINGS[clamp(Math.round(s.rings), 1, 4) - 1], late = (n) => { const m = n * PIECES; return `${Math.floor(m / 60)} min${m % 60 ? ` ${m % 60} s` : ""}`; };
/** Where piece k of a phone lies on the floor. */
const slot = (p, k, q = spot(k)) => { const c = Math.cos(p.a), d = Math.sin(p.a); return [p.x + q[0] * d - q[1] * c, p.y - q[0] * c - q[1] * d]; };
/** Something flat and thick lying on the floor or hovering over it: its side, and then its top through draw. */
function block3(w, g, o, u, v, shape, T, side, draw) {
  const on = (z) => shape.map(([x, y]) => w.p([o[0] + x * u[0] + y * v[0], o[1] + x * u[1] + y * v[1], o[2] + z])), a = on(0), b = on(T), N = a.length; let l = 0, r = 0; a.forEach((q, i) => { if (q[0] < a[l][0]) l = i; if (q[0] > a[r][0]) r = i; });
  // the outline of the whole thing: along the near edge of its foot, and back along the far edge of its top
  const along = (pts, i, j) => range(((j - i + N) % N) + 1, (k) => pts[(i + k) % N]), low = (pts) => pts.reduce((m, q) => m + q[1], 0) / pts.length, near = low(along(a, l, r)) > low(along(a, r, l));
  g.poly(near ? [...along(a, l, r), ...along(b, r, l)] : [...along(a, r, l), ...along(b, l, r)], { fill: side, stroke: g.look.edge, width: 1.3 }); plane(w, [o[0], o[1], o[2] + T], u, v, draw);
}
/** A phone lying on its back, its top pointing away from the middle. got says how much of each piece it has. */
function lay(w, g, look, p, { body, got, dark, dim, rare }) {
  const u = [Math.sin(p.a), -Math.cos(p.a), 0], v = [-Math.cos(p.a), -Math.sin(p.a), 0], T = 22, full = got.every((x) => x > 0.99), none = got.every((x) => x < 0.01);
  plane(w, [p.x + 16, p.y - 20, 0], u, v, () => g.poly(BODY, { fill: look.shadow, alpha: 0.45 }));
  block3(w, g, [p.x, p.y, 0], u, v, BODY, T, shade(body, -0.42), () => {
    g.poly(BODY, { fill: body, stroke: look.edge, width: 1 }).poly(GLASS, { fill: look.edge });
    g.with({ clip: GLASS }, () => {
      if (!none) flower(g, look, range(PIECES).filter((k) => got[k] > 0.01));
      if (!full) { const empty = mix(look.navy, look.edge, 0.35); g.poly(range(PIECES).filter((k) => got[k] < 0.01).map((k) => block(k)), { fill: empty }); got.forEach((x, k) => { if (x >= 0.01 && x < 0.99) g.poly(block(k), { fill: empty, alpha: 1 - x }); }); g.line(GRID, { stroke: look.edge, thick: 3 }); }
      if (rare > 0.01) { g.poly(range(PIECES).filter((k) => k !== RARE).map((k) => block(k)), { fill: look.navy, alpha: 0.72 * rare }); if (got[RARE] > 0.5) g.poly(block(RARE, 3), { stroke: look.flash, thick: 8, alpha: rare }); }
      if (dim > 0.01) g.poly(GLASS, { fill: look.navy, alpha: dim });
      if (dark > 0.01) g.poly(GLASS, { fill: look.edge, alpha: dark });
    });
    g.poly(NOTCH, { fill: look.edge });
  });
}
/** One loose piece, a little block with its part of the flower on top. */
function piece(w, g, look, at, a, k, scale, lit, crisp) {
  const u = [Math.sin(a) * scale, -Math.cos(a) * scale, 0], v = [-Math.cos(a) * scale, -Math.sin(a) * scale, 0], [x, y] = spot(k), S = block(k, 1.5), up = at[2] - 22;
  const o = (z, d = 0) => [at[0] - x * u[0] - y * v[0] + d, at[1] - x * u[1] - y * v[1] - d, z];
  const high = crisp ? 0 : smooth(up / 110), soft = w.p([at[0] + up * 0.3, at[1] - up * 0.3, 23]); // low down the shadow has an edge, and higher up it is a soft pool
  if (high < 0.99) plane(w, o(23, up * 0.3), u, v, () => g.poly(S, { fill: look.shadow, alpha: (0.4 / (1 + up / 260)) * (1 - high) }));
  if (high > 0.01) g.shadow(soft, 74 * scale, 60 * scale, (0.62 * high) / (1 + up / 600));
  block3(w, g, o(at[2]), u, v, S, 12, shade(look.paper, -0.3), () => { g.with({ clip: S }, () => flower(g, look, [k])); g.poly(S, { stroke: lit ? look.flash : look.edge, ...(lit ? { thick: 7 } : { width: 1 }) }); });
}
/** The two clocks on the last screen. */
function clocks(g, look, env, n, sec, a) {
  const [x0, y0, x1, y1] = env.view, W = x1 - x0, H = y1 - y0, k = env.tall ? W / 390 : W / 1440, x = x0 + (env.tall ? 20 : 49) * k, y = env.tall ? y0 + 106 * k : y0 + 0.745 * H, z = (env.tall ? 36 : 76) * k, q = env.tall ? 175 * k : 0;
  if (env.low) { // a phone held sideways: the two clocks stand side by side under the words
    const px = g.px, X = x0 + env.low * px, Y = y0 + (env.safe - 32) * px; [[`${sec} s`, `${n} friends pass it on`, look.flash, 0], [late(n), "one phone sends it all", look.ink, 148]].forEach(([time, who, fill, dx]) => { g.type(time, [X + dx * px, Y], 26 * px, { fill, anchor: "left", base: "alphabetic", alpha: a }).type(who, [X + dx * px, Y + 17 * px], 12 * px, { fill: look.ink, anchor: "left", base: "alphabetic", alpha: a, font: '"Libre Franklin", sans-serif' }); }); return;
  }
  const say = (t, p, size, fill, font) => g.type(t, p, size, { fill, anchor: "left", base: "alphabetic", alpha: a, ...(font ? { font: '"Libre Franklin", sans-serif' } : {}) });
  say(`${sec} s`, [x, y], z, look.flash); say(`${n} friends pass it on`, [x, y + z * (env.tall ? 0.45 : 0.36)], z * (env.tall ? 0.38 : 0.24), look.ink, 1);
  say(late(n), [x + q, y + (env.tall ? 0 : z * 1.4)], z, look.ink); say("one phone sends it all", [x + q, y + z * (env.tall ? 0.45 : 1.76)], z * (env.tall ? 0.38 : 0.24), look.ink, 1);
}
