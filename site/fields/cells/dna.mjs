// One thread becomes two. A ring splits the pairs, the thread spins ahead of it, and loose letters swim up between the arms to the only place they fit.
// Everything is worked out from one number, f: which letter the ring has reached.
// New letters can only join one end of a strand. So the copy on the ring's own strand grows in one run toward the ring, and the other is made
// in short pieces that grow away from it, each until it meets the piece before. Here a piece is 8 letters. In your cells it is about 200.
import { add, clamp, cubic, dist, hash, lerp, phase, range, sub, TAU, turn } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { DNA, PAIR, SEQ, duplex, letterAt, letterKey, lumps, near, track } from "./parts.mjs";

const R = DNA.r, STEP = DNA.rise, TW = TAU / DNA.turn, A = 110, BACK = [...SEQ].map((c) => PAIR[c]).join("");
const PIECE = 8, pieceOf = (i) => Math.floor((i - 2) / PIECE) * PIECE + 2; // where the piece that letter i belongs to begins
const SOFT = 70; // over this length the ladder turns back into a twist
const angleOf = (s, env) => ((env.tall ? s.stand : s.tilt) * Math.PI) / 180;
const wideOf = (s, env) => (env.tall ? s.wide * 0.8 : s.wide);
/** One arm of the fork, lying along x: k 1 is the lower arm, which keeps the red strand. */
const arm = (f, k, W) => { const x = f * STEP, l = W / 112; return [...cubic([x, 0], [x + 118 * l, 0], [x + 104 * l, k * W], [x + 270 * l, k * W], 44), [x + 1500, k * W]]; };
/** The same arm, cut so that its first letter is a whole one. The letters then keep their places while the ring moves. */
function cutArm(pts, skip) {
  if (skip <= 0) return [add(pts[0], [skip, 0]), ...pts];
  let d = 0, i = 1; for (; i < pts.length; i++) { const l = dist(pts[i - 1], pts[i]); if (d + l > skip) break; d += l; }
  const u = (skip - d) / dist(pts[i - 1], pts[i]); return [add(pts[i - 1], sub(pts[i], pts[i - 1]), u), ...pts.slice(i)];
}
const ringAt = (s, env) => { const T = track(arm(s.f, 1, wideOf(s, env))), q = T.at(20); return { c: add(q.p, [-q.dir[1], q.dir[0]], R), dir: q.dir }; };

/** The two strands run on from the closed thread into the arms without a joint. */
function seam(g, look, M, T, x, side, color) {
  const pts = [...range(7, (i) => M([x - 18 + i * 3, side * R])), ...range(12, (i) => { const q = T.at(i * 1.8); return M(add(q.p, [-q.dir[1], q.dir[0]], side * R)); })], w = Math.max(R * 0.3, Math.min(R * 0.46, 1.7 * g.px)), o = 2 * g.px * Math.min(1, R / g.px / 9), off = (k) => pts.map(([x, y]) => [x - 0.6 * w * k, y - 0.8 * w * k]), cap = "butt";
  g.line(pts.slice(2, -4), { stroke: look.edge, thick: w + o, cap }).line(pts.slice(1, -3), { stroke: shade(color, -0.12), thick: w, cap }).line(off(0.12).slice(0, -2), { stroke: shade(color, 0.12), thick: w * 0.62, cap }).line(off(0.24), { stroke: shade(color, 0.6), thick: w * 0.16, cap });
}

export default {
  ask: "How does one thread of DNA become two that match?",
  live: true, still: 0.4,
  // hub: the point the thread turns around. f: where the ring is. first, last: the ends of the piece. calm: how much is unrolled ahead of the ring, ladder: behind it. gapA: how far behind the ring the new strand on the red one ends, gapB: how far behind it a new piece starts on the other.
  opening: { f: 14, first: -100, last: 90, calm: 40, ladder: 150, gapA: 92, gapB: 40, wide: 112, tilt: 27, stand: 78, hub: 0, away: 0, ring: 1 },
  frame: [-230, -170, 520, 360], tall: [-150, -190, 300, 420],
  title: { set: {}, frame: [-190, -150, 470, 330], tall: [-150, -150, 300, 400], room: [0, 0, 1, 1] },
  beats: [
    { say: "DNA is two long strands wound around each other. It is so thin that 40,000 of them side by side are about as wide as one hair.", at: "br", set: { f: 72, tilt: -38, stand: 118, calm: 0 }, frame: [-105, -72, 210, 130], tall: [-62, -80, 124, 160] },
    { say: "Unwind it and you get a ladder. Each rung is two letters that meet in the middle. There are four kinds, A, T, G and C, and each is a small molecule.", at: "bl", set: { f: 72, tilt: 0, stand: 90, calm: 1200, last: 25 }, frame: [-78, -34, 190, 74], tall: [-38, -50, 76, 124] },
    { say: "A pairs with T, and G with C. Other pairs fit badly. So if you have one strand, you know what the other should say.", at: "r", set: { f: 72, tilt: 0, stand: 90, calm: 1200, last: 25, hub: 176 }, frame: [146, -27, 61, 54], tall: [-27, 118, 54, 92] },
    { say: "To make a copy, a ring of protein slides along one strand and pulls the pairs apart, the way a slider opens a zipper.", at: "l", set: { f: -25, last: 25, tilt: -90, stand: 90, calm: 70, ladder: 1200, gapA: 1000, gapB: 1000, hub: -204 }, frame: [-354, -240, 300, 330], tall: [-120, -314, 240, 330] },
    { say: "Now every letter has lost its partner. Loose letters drift by, and in each place the right one sticks best.", at: "bl", set: { f: -25, last: 25, tilt: 0, stand: 90, calm: 70, ladder: 215, gapA: 96, gapB: 40, hub: -204 }, frame: [-156, -8, 190, 140], tall: [-128, -164, 130, 170] },
    { say: "Each old strand rebuilds the half it lost.", size: "l", at: "l", set: { f: -25, tilt: 0, stand: 90, calm: 70, ladder: 150, gapA: 96, gapB: 40, wide: 118, away: 1 }, frame: [58, -160, 400, 320], tall: [-140, 58, 280, 380], room: [0, 0.02, 1, 0.98] },
    { say: "That makes two threads, each half old and half new. They match almost perfectly, letter for letter, because every letter fits one partner best.", at: "bl", set: { f: -25, tilt: 0, stand: 90, calm: 70, ladder: 1400, gapA: 96, gapB: 40, wide: 46, away: 1 }, frame: [70, -76, 210, 152], tall: [-64, 90, 128, 196], room: [0, 0.07, 1, 0.77] },
  ],
  play: { say: "Pull the ring from one end to the other. The thread ahead has to spin to unwind. Go all the way and you have two.", at: "bl", set: { f: -4, first: -14, last: 21, tilt: 0, stand: 90, calm: 34, ladder: 108, gapA: 56, gapB: 34, wide: 82, away: 0 }, frame: [-248, -114, 486, 226], tall: [-112, -250, 224, 484] },
  handles: [{ key: "f", min: -28, max: 23, label: "The ring, along the thread", from: 8, value: (s) => { const n = Math.round(clamp(21 - s.f, 0, 35)); return n === 0 ? "One thread, still closed" : n === 35 ? "Two threads that match" : `${n} of 35 pairs are open`; }, at: (s, env) => turn(ringAt(s, env).c, angleOf(s, env)), drag: (p, s, env) => clamp((turn(p, -angleOf(s, env))[0] - 19) / STEP, -28, 23) }],
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look } = env, a = angleOf(s, env), W = wideOf(s, env), hub = [env.tall ? 0 : s.hub, 0], M = (p) => turn(p, a, hub), swing = (v) => turn(v, a), pale = (c) => mix(c, look.cream, 0.5), { f, first, last } = s;
    const n0 = Math.ceil(f - 1 / 3), skip = (n0 - f) * STEP, lower = arm(f, 1, W), upper = arm(f, -1, W);
    // ---- the ring, seen from the side. It runs on one strand, and the other passes outside it
    const r = ringAt(s, env), over = [-r.dir[1], r.dir[0]], balls = range(6, (j) => { const t = (j / 6) * TAU + f * TW * 0.5; return { z: Math.sin(t), p: M(add(add(r.c, over, 27 * Math.cos(t)), r.dir, 9 * Math.sin(t))) }; }).sort((p, q) => p.z - q.z);
    const half = (front) => s.ring > 0 && lumps(g, look, balls.filter((b) => (b.z >= 0) === front).flatMap((b) => [[...add(b.p, swing(r.dir), 13), 9.5, mix(look.teal, look.cream, 0.34)], [...b.p, 14 + b.z]]), mix(look.teal, look.cream, front ? 0.12 : 0), { width: 1.2 });
    half(false);
    // ---- the two copies. X: the letter a new piece starts at now, B: where the newest piece begins, grown: how many letters it has
    const legs = [[upper, -1, look.stain, s.gapB, BACK], [lower, 1, look.line, s.gapA, SEQ]], X = f + s.gapB / STEP, B = Math.ceil((X - 2) / PIECE) * PIECE + 2, grown = B - X, flatTo = Math.max(s.ladder + 30, s.gapB + 138);
    for (const [pts, side, color, gap, seq] of legs) {
      const line = track(cutArm(pts, skip).map(M)), to = Math.min(line.L, (last - n0) * STEP - 1); if (to <= 2) continue;
      const L1 = side < 0 ? flatTo : s.ladder, o = { line, r: R, start: n0, seq, side, a: color, b: pale(color), from: first > n0 ? (first - n0) * STEP + STEP * 0.9 : 0, to, flat: (d) => 1 - phase(d + skip, L1, L1 + SOFT) }, D = (B - n0) * STEP;
      duplex(g, look, { ...o, bFrom: Math.max(side < 0 ? D + PIECE * STEP : gap - skip, 0) });
      if (side < 0 && D < to) duplex(g, look, { ...o, aFrom: 1e9, bFrom: D, bTo: D + (grown + 0.34) * STEP, from: Math.max(o.from, D - STEP), to: Math.min(to, D + (grown + 1.4) * STEP) });
    }
    // ---- the thread that is still closed. It is turned so that it always reaches the ring unrolled, which makes it spin as the ring comes
    const L = (f + A) * STEP;
    if (f > first) {
      const flat = (d) => 1 - phase(L - d, s.calm, s.calm + SOFT); let turnTo = 0; const m = Math.floor(L / STEP);
      for (let i = 0; i <= m; i++) turnTo += TW * (1 - flat(i * STEP)) * (i < m ? 1 : L / STEP - m);
      duplex(g, look, { line: track([M([-A * STEP, 0]), M([f * STEP, 0])]), r: R, start: -A, a: look.line, b: look.stain, flat, phase: -turnTo, from: (first + A) * STEP + STEP * 0.9, to: Math.min(L, (last + A) * STEP - 1) });
    }
    if (s.calm > 14 && f > first + 2 && f < last - 3) for (const [pts, side, color] of legs) seam(g, look, M, track(pts), f * STEP, side, color);
    // ---- loose letters. Each is on its way to one place on one arm, up the channel between the two
    const h = R * 0.34 * 0.37, room = W - R - 20, t = env.t ?? 0;
    for (const [pts, side, color, gap, seq] of legs) {
      const T = track(pts), up = side < 0, done = up ? B + PIECE - 1 : Math.ceil(f + gap / STEP - 1 / 3) - 1;
      for (let i = Math.min(done, Math.ceil(last) - 1); i > done - 64 && i >= first; i--) {
        const d = (i + 1 / 3 - f) * STEP, b0 = pieceOf(i), v = up ? X - b0 + i - b0 : (gap - d) / STEP; if (v <= 0) continue;
        const q = T.at(Math.max(d, 0)), n = [-q.dir[1], q.dir[0]], x = letterAt(i, seq), y = PAIR[x], fa = x === "A" || x === "G" ? 0.56 : 0.44;
        const pa = add(q.p, n, side * R), pb = add(q.p, n, -side * R), j = add(pa, sub(pb, pa), fa), c0 = [(pb[0] + j[0]) / 2, (pb[1] + j[1]) / 2], u = 1 - (1 - clamp(v / 5.5)) ** 2.4, k = i + (side > 0 ? 0 : 500);
        const sway = [4 * Math.sin(t * 0.7 + k * 2.1), 4 * Math.cos(t * 0.9 + k * 1.3)], home = [f * STEP + (up ? gap + 70 : gap) + 36 + v * 34 + 14 * (hash(k, 3) - 0.5) + sway[0], side * lerp(9, room, hash(k, 4)) + sway[1]];
        const c = M([lerp(c0[0], home[0], u) + s.away * 1100 * phase(u, 0, 0.14), lerp(c0[1], home[1], u)]); if (!near(env, c[0] - 20, c[1] - 20, c[0] + 20, c[1] + 20)) continue;
        const half1 = turn([(j[0] - pb[0]) / 2, (j[1] - pb[1]) / 2], a + u * ((hash(k, 5) - 0.5) * 4.4 + 0.18 * Math.sin(t * 0.8 + k))), tail = sub(c, half1);
        g.circle(tail, R * 0.17, { fill: pale(color), stroke: look.edge, width: 1 }); letterKey(g, look, y, tail, add(c, half1), h, { dim: 0.02, text: true });
      }
    }
    half(true);
  },
  notes: {
    answer: "DNA is two strands held together by pairs of letters, and each letter fits one partner best: A with T, G with C. When the strands are pulled apart, each one works as a pattern for the half it lost. Loose letters fill the empty places, and one thread becomes two that match. Biologists call this copying replication.",
    meet: [
      ["In one cell", "The DNA in one human cell is about two meters long. It fits in a ball about a hundredth of a millimeter wide."],
      ["How long it takes", "One ring opens only 20 to 50 letters a second. Your cells open their DNA at thousands of places at once, and copy six billion letters in about eight hours."],
      ["Crime labs and virus tests", "A PCR machine does the same thing with heat. It pulls the strands apart, lets new letters fill in, and repeats. After 30 rounds one piece can become a billion."],
      ["Made in pieces", "New letters can only join one end of a strand. So one copy is made in a single run, and the other in short pieces that are joined up afterward."],
    ],
    number: ["2 nm", "The width of DNA, whatever its letters say. The right pairs all have the same width. A wrong pair usually changes the shape, but a few slip through."],
    wrong: ["The cell keeps the original and makes a copy beside it.", "The original is split between the two. Each copy has one old strand and one new one. Matthew Meselson and Franklin Stahl showed this in 1958."],
    about: { name: "DNA replication", wiki: "https://en.wikipedia.org/wiki/DNA_replication" }, see: ["cells/mutation", "objects/zipper", "computing/parity-bit"],
  },
};
