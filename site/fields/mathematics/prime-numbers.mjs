import { clamp, hash, lerp, part, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { R, SUN, ball, blockShadow, shadowOf, trail } from "./parts.mjs";

// The numbers 2 to 121 as pegs, six to a boxwood bar. End to end the bars make a line, side by side they make a board.
// The ball stands on the lowest peg still up and jumps along by that many. A peg it lands on is pressed flat.
const D = 40, ROWS = 20, LAST = 121, UP = 21, DOWN = 2.4, PEG = 14.6, THICK = 20, P = [2, 3, 5, 7, 11], NEXT = [3, 5, 7, 11, 13];
const least = (n) => { for (let q = 2; q * q <= n; q++) if (n % q === 0) return q; return n; }, LEAST = range(LAST + 1, (n) => (n < 2 ? 0 : least(n))); // smallest number that goes into n evenly
const NUM = range(ROWS * 6, (i) => i + 2);

/** Where the bar holding row r lies: in line (fold 0), or stacked into a board (fold 1). They all step toward the reader, then slide across one after another. */
const bar = (r, fold) => { const late = r ? (0.4 * (r - 1)) / (ROWS - 2) : 0; return [r * 6 * D * (1 - smooth(part(fold, 0.2 + late, 0.46 + late))), (9.5 - r * smooth(part(fold, 0, 0.22))) * D]; };
const spot = (n, fold) => { const i = n - 2, r = Math.floor(i / 6), b = bar(r, fold); return [b[0] + ((i % 6) - 2.5) * D, b[1], 0]; };

// The story runs on one number, u. In stage i the ball jumps by P[i]: slowly at first, then to the end of the board, then home to the next peg still up.
const total = (p) => Math.floor(LAST / p) - 1, hopsAt = (f, p) => (f < 0.5 ? f * 12 : 6 + (total(p) - 6) * part(f, 0.5, 0.9) ** 1.6);
const stage = (u) => { const i = Math.min(P.length - 1, Math.floor(u)), f = u - i; return { i, f, p: P[i], hops: hopsAt(f, P[i]) }; };
/** How far peg n has been pressed, 0 to 1, at u. */
function pressed(n, u) { const q = LEAST[n], i = P.indexOf(q); if (q === n || i < 0) return 0; const s = stage(u); return s.i > i ? 1 : s.i < i ? 0 : clamp((s.hops - (n / q - 1)) / 0.15 + part(s.f, 0.9, 0.93)); }
/** The same for the reader's own ball: rolling past a prime drops its multiples, near ones first. */
const rolled = (n, at) => (LEAST[n] === n ? 0 : smooth(part(at, LEAST[n] + 0.06 + 0.004 * n, LEAST[n] + 0.32 + 0.004 * n)));
/** How far down peg n is now. When the board is handed over the pegs change one after another. */
const sunk = (n, s) => smooth(lerp(pressed(n, s.u), rolled(n, s.at), smooth(part(s.hand, (0.3 * n) / LAST, 0.7 + (0.3 * n) / LAST))));

export default {
  ask: "How can you find the prime numbers without testing each one?",
  opening: { yaw: 22, turn: 56, pitch: 40, fold: 0, u: 0, arcs: 1, slant: 0, perch: 0, hand: 0, at: 2 },
  frame: [-290, -420, 480, 300], tall: [-408, -366, 290, 330],
  thumb: 0, strip: [2, 3, 5, 8],
  title: { set: { fold: 1, yaw: 48, turn: 12, pitch: 46, u: 5, arcs: 0, perch: 1 }, room: [0, 0, 1, 1], frame: [-372, -196, 720, 450], tall: [-196, -330, 392, 560], tallRoom: [0, 0.03, 1, 0.68] },
  beats: [
    { say: "Line up the whole numbers from 2, each on a peg of its own.", at: "br", room: [0, 0, 1, 1] },
    { say: "Stand on 2 and jump by twos. Every peg you land on is a multiple of 2, so press it flat.", at: "br", room: [0, 0, 1, 1], set: { u: 0.458 } },
    { say: "The next peg still up is 3. No smaller jump can land on it. That is what makes a number prime.", at: "br", room: [0, 0, 1, 1], set: { u: 1 }, frame: [-293, -300, 262, 164], tall: [-400, -235, 176, 200] },
    { say: "Now jump by threes. Some of those pegs are down already, and the rest go down. The next peg, 4, is flat, and so is every peg that fours could reach.", at: "tl", room: [0, 0, 1, 1], set: { u: 1.29 }, frame: [-290, -478, 576, 360], tall: [-408, -366, 290, 330] },
    { say: "Cut the line into rows of six, and the primes line up.", size: "l", at: "tr", room: [-0.02, 0.08, 0.95, 1.08], set: { fold: 1, turn: 12, yaw: 64, pitch: 38, u: 2, arcs: 0 }, frame: [-424, -262, 520, 325], tall: [-206, -312, 412, 620] },
    { say: "Twos and threes fill four columns, so from 5 on, every prime stands in one of the two lanes left. Jump by fives, then by sevens. They cut across the lanes on a slant.", at: "tr", room: [-0.07, 0, 0.93, 1], set: { fold: 1, turn: 12, yaw: 40, pitch: 50, u: 3.787, arcs: 0, slant: 1 }, frame: [-150, -176, 432, 270], tall: [-140, -170, 280, 380] },
    { say: "Next is 11. It lands on 22, 33, 44, all flat already, because each is also a multiple of something smaller. The first peg it can press is 11 times 11.", at: "tr", room: [0, 0, 1, 1], set: { fold: 1, turn: 12, yaw: 61, pitch: 52, u: 4.8955, arcs: 0 }, frame: [-20, -100, 520, 325], tall: [-60, -16, 270, 300], tallRoom: [0, 0.2, 1, 1] },
    { say: "Next would be 13. Its first new peg is 13 times 13, or 169, and this board ends at 121. So the 30 pegs still up are all primes.", at: "tr", room: [0, 0.07, 0.93, 1], set: { fold: 1, turn: 12, yaw: 58, pitch: 46, u: 5, arcs: 0 }, frame: [-414, -262, 828, 520], tall: [-206, -312, 412, 620] },
    { say: "Back in one line, you never tested a number. The jumps pressed down every multiple of something smaller, so a peg no jump lands on can only be prime.", at: "br", room: [0, 0, 1, 1], set: { u: 5 }, frame: [-290, -524, 720, 450], tall: [-408, -500, 370, 480] },
  ],
  play: { say: "Roll the ball from peg to peg. Every number it passes drops its multiples. Find the last one that changes anything.", at: "tr", room: [0, 0.07, 0.93, 1], set: { fold: 1, turn: 12, yaw: 58, pitch: 46, u: 5, arcs: 0, hand: 1, at: 3 }, frame: [-414, -262, 828, 520], tall: [-206, -312, 412, 620] },
  handles: [{ key: "at", min: 2, max: 19, label: "Number the ball stands on", value: (s) => `The ball is on ${Math.round(s.at)}, and ${NUM.filter((n) => rolled(n, s.at) < 0.5).length} pegs are still up`, from: 10, at: (s, env) => { const w = view(s, env); return w.p(behind(ballAt(s), w)); }, drag: (p, s, env) => nearest(p, s, env) }],
  draw(g, s, env) {
    if (s.perch > 0 && !env.tall) s = { ...s, fold: s.fold ** 3 }; // leaving the title, the board opens early so it never slides under the words
    const { look } = env, w = view(s, env, g), yaw = rad(w.yaw), [vx0, vy0, vx1, vy1] = env.view, face = [Math.cos(yaw), -Math.sin(yaw)], se = Math.sin(rad(s.pitch)), ce = Math.cos(rad(s.pitch));
    const inView = (q, m) => q[0] > vx0 - m && q[0] < vx1 + m && q[1] > vy0 - m && q[1] < vy1 + m, tint = { 2: look.indigo, 3: look.rose, 5: look.pine, 7: look.brass, 11: mix(look.indigo, look.rose, 0.5) };
    // ---- the bars
    const shape = [[-3 * D + 0.6, -D / 2 + 0.8], [3 * D - 0.6, -D / 2 + 0.8], [3 * D - 0.6, D / 2 - 0.8], [-3 * D + 0.6, D / 2 - 0.8]], tops = [], whole = shape.map(([x, y]) => [x, Math.sign(y) * (D / 2 + 0.4)]);
    for (let r = 0; r < ROWS; r++) {
      const b = bar(r, s.fold), c = w.p([...b, 0]); if (!inView(c, 170)) continue;
      tops.push(shape.map(([x, y]) => w.p([b[0] + x, b[1] + y, 0])));
      blockShadow(w, look, whole, THICK, { at: [...b, -THICK] });
      w.extrude({ shape, h: THICK, at: [...b, -THICK], color: shade(look.box, (hash(r, 2) - 0.5) * 0.09), gloss: 0.08, width: 1.1, depth: 1e5 + w.depth([...b, 0]), layer: -1 });
      w.decal([...b, 0], [1, 0, 0], [0, -1, 0], () => {
        g.line(range(9, (i) => { const y = -D * 0.44 + i * D * 0.11, x = -3 * D + 2 + hash(i + r * 9, 3) * 150, l = 30 + 90 * hash(i + r * 9, 4); return [[x, y], [Math.min(3 * D - 2, x + l), y + 0.5]]; }), { stroke: shade(look.box, -0.32), width: 0.7, alpha: 0.5 });
        g.line([[-3 * D + 2, -D / 2 + 2], [3 * D - 2, -D / 2 + 2]], { stroke: shade(look.box, 0.7), width: 1, alpha: 0.7 });
      }, { layer: -1 });
    }
    const t = stage(s.u);
    if (s.slant > 0) for (const p of [5, 7]) {
      const at = t.p > p ? 99 : t.p === p ? t.hops + 1 : 0, color = tint[p];
      for (let m = 1; m < at && p * (m + 1) <= LAST; m++) {
        const A = spot(p * m, s.fold), C = spot(p * (m + 1), s.fold); if (Math.abs(A[0] - C[0]) > D * 1.5) continue;
        const f = clamp(at - m), a = w.p(A), b = w.p([lerp(A[0], C[0], f), lerp(A[1], C[1], f), 0]); if (!inView(a, 60)) continue;
        w.paint([0, 0, 0], () => { g.line([a, b], { stroke: look.edge, thick: 13, alpha: s.slant }); g.line([a, b], { stroke: color, thick: 10.5, alpha: s.slant }); }, { layer: -0.5 });
      }
    }
    // ---- pegs, farthest first
    const pegs = [];
    for (const n of NUM) { const q = spot(n, s.fold), c = w.p(q); if (!inView(c, 60)) continue; const d = sunk(n, s); pegs.push({ n, q, c, d, h: lerp(UP, DOWN, d), z: w.depth(q) }); }
    pegs.sort((a, b) => b.z - a.z);
    const q = behind(ballAt(s), w), sh = shadowOf(q, 0), under = w.p([q[0] + face[0] * (sh[0] - q[0]), q[1] + face[1] * (sh[0] - q[0]), 0]);
    w.paint([0, 0, 0], () => {
      if (tops.length) g.with({ clip: tops }, () => { g.ellipse(under, R * 1.2, R * se, { fill: look.shadow, alpha: 0.42 }); for (const k of pegs) g.with({ at: k.c, scale: [1, se] }, () => g.line([[0, 0], [SUN * k.h, 0]], { stroke: look.shadow, thick: 2 * PEG, alpha: 0.42 })); });
      for (const k of pegs) peg(g, look, k, w, face, se, ce, tint[LEAST[k.n]]);
    }, { layer: 0 });
    // ---- the lines left by earlier jumps, then the one being made. A line is drawn from its first peg and reeled in again, never faded.
    const far = 2 + (vx1 + 100) / D + 14, line = s.arcs * (1 - smooth(part(s.fold, 0, 0.35))), board = s.fold > 0.999;
    if (!s.perch) for (let i = 0; i <= t.i; i++) {
      const p = P[i], now = i === t.i, home = now ? part(t.f, 0.9, 1) : 1, hops = now ? t.hops : total(p), done = home >= 1, end = Math.min(hops, Math.ceil(far / p));
      const h1 = done ? end * smooth(part(line, 0.1 * i, 0.6 + 0.1 * i)) : board ? hops : end, h0 = done ? 0 : board ? lerp(Math.max(0, hops - 3), hops, smooth(part(home, 0, 0.6))) : hops * smooth(part(s.fold, 0, 0.3));
      if (h1 - h0 < 0.01) continue;
      const pts = [], N = 44 + 2 * p; for (let j = Math.floor(h0); j < h1; j++) { const e0 = Math.max(0, h0 - j), e1 = Math.min(1, h1 - j), n = Math.max(2, Math.ceil(N * (e1 - e0))); for (let k = pts.length ? 1 : 0; k <= n; k++) pts.push(w.p(behind(leap(p, j, lerp(e0, e1, k / n), s), w))); }
      w.paint([0, 0, 0], () => trail(g, look, pts, { color: board ? look.point : mix(look.point, tint[p], smooth(home)), thick: 4 }), { layer: 2 });
    }
    w.paint([0, 0, 0], () => ball(g, look, w.p(q)), { layer: 3 });
    w.done();
  },
  notes: {
    answer: "Write the numbers down from 2. The first one still standing is prime, so strike out all its other multiples, then move to the next one standing and do it again. Whatever is never struck is prime. Up to 121 you only need the multiples of 2, 3, 5, 7 and 11.",
    meet: [
      ["Ancient Greece", "The method is called the sieve of Eratosthenes, after the librarian of Alexandria who also measured the size of the Earth."],
      ["Cicadas", "Some American cicadas come out of the ground every 13 or 17 years. Both are primes, and one idea is that this helps them dodge predators with shorter cycles."],
      ["Locks on the web", "RSA, a common way to protect websites and messages, relies on two huge primes. Multiplying them is quick. Getting them back from the answer is not."],
      ["The largest known", "In October 2024 a volunteer on a shared search found a prime with 41,024,320 digits. It is 136,279,841 twos multiplied together, minus 1."],
    ],
    number: ["25", "There are 25 primes up to 100, and 168 up to 1,000. They thin out as numbers grow, but they never stop."],
    wrong: ["1 is a prime number.", "A prime has exactly two numbers that go into it evenly, 1 and itself. The number 1 has only one. Jump by ones and you would strike everything."],
    about: { name: "Prime number", wiki: "https://en.wikipedia.org/wiki/Prime_number" }, see: ["computing/public-key", "mathematics/pascals-triangle"],
  },
};

/** On a phone the line and the board are turned to run up the screen. On a phone held sideways the board moves over for the words. Leaving the title, the drawing hangs a little low so the page stays full. */
function view(s, env, g) {
  const yaw = env.tall ? s.turn : s.yaw, over = env.h < 480 && !env.tall && !env.thumb ? part(s.fold, 0.98, 1) * part(s.u, 3.9, 4.8) * (1 - s.perch) : 0;
  const w = space(g ?? { look: env.look }, { yaw, pitch: s.pitch, at: [-100 * over, 24 * over + 110 * Math.sin(Math.PI * s.perch) ** 2] }); w.yaw = yaw; return w;
}
const high = (n, s) => lerp(UP, DOWN, sunk(n, s));
/** Jump j of the ball when it goes by p: e from 0 to 1. It presses the peg it stands on, then flies. */
function leap(p, j, e, s) {
  const a = p * (j + 1), b = a + p, A = spot(a, s.fold), B = spot(b, s.fold), hold = 0.15, hit = j > 0 && LEAST[a] === p, from = hit ? lerp(UP, DOWN, clamp(e / hold)) : LEAST[a] < p ? DOWN : UP, to = LEAST[b] < p ? DOWN : UP, v = clamp((e - hold) / (1 - hold)), far = Math.hypot(B[0] - A[0], B[1] - A[1]);
  return [lerp(A[0], B[0], v), lerp(A[1], B[1], v), lerp(from, to, v) + R + 4 * Math.min(150, 6 + far * 0.4) * v * (1 - v)];
}
const BACK = 12.5, behind = (q, w) => [q[0] + BACK * Math.sin(rad(w.yaw)), q[1] + BACK * Math.cos(rad(w.yaw)), q[2]]; // on the far edge of the peg, clear of its number
function ballAt(s) {
  if (s.perch > 0) { const a = spot(2, 0), b = spot(61, 1), k = smooth(s.perch); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), UP + R + 150 * Math.sin(Math.PI * k)]; } // the title: on 61, then one long jump to the start
  const t = stage(s.u), home = smooth(part(t.f, 0.9, 1)), j = Math.min(total(t.p) - 1, Math.floor(t.hops)); let q = leap(t.p, j, t.hops - j, s);
  if (home > 0) { const b = [...spot(NEXT[t.i], s.fold).slice(0, 2), UP + R]; q = q.map((v, i) => lerp(v, b[i], home) + (i === 2 ? 170 * Math.sin(Math.PI * home) : 0)); }
  if (s.hand > 0) { const n = Math.floor(s.at), f = s.at - n, a = spot(n, s.fold), b = spot(n + 1, s.fold), h = [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(high(n, s), high(n + 1, s), f) + R + 24 * Math.sin(Math.PI * f)]; q = q.map((v, i) => lerp(v, h[i], smooth(s.hand)) + (i === 2 ? 90 * Math.sin(Math.PI * smooth(s.hand)) : 0)); }
  return q;
}
/** The number nearest the pointer, sliding smoothly along each bar. */
function nearest(p, s, env) { const w = view(s, env); let best = 2, bd = Infinity; for (let v = 2; v <= 19; v += 0.1) { const n = Math.floor(v + 1e-9), f = v - n; if ((n - 2) % 6 === 5 && f > 0.05) continue; const a = spot(n, 1), b = spot(n + 1, 1), q = w.p([lerp(a[0], b[0], f), lerp(a[1], b[1], f), 12]), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = v; } } return best; }

function peg(g, look, k, w, face, se, ce, color) {
  const [x, y] = k.c, r = PEG, top = y - k.h * ce, c = mix(look.plaster, color, k.d), px = r / g.px;
  g.ellipse([x, y], r + 1.3, (r + 1.3) * se, { fill: shade(look.box, -0.55) }); // the hole it sits in
  const side = [...range(17, (i) => { const a = (i / 16) * Math.PI; return [x + r * Math.cos(a), y + r * se * Math.sin(a)]; }), ...range(17, (i) => { const a = Math.PI - (i / 16) * Math.PI; return [x + r * Math.cos(a), top + r * se * Math.sin(a)]; })];
  g.poly(side, { fill: px > 5 ? g.linear([x - r, 0], [x + r, 0], [[0, shade(c, -0.1)], [0.25, shade(c, 0.12)], [0.6, shade(c, -0.16)], [1, shade(c, -0.42)]]) : shade(c, -0.15), stroke: look.edge, width: 1 });
  g.ellipse([x, top], r, r * se, { fill: shade(c, lerp(0.1, 0.02, k.d)), stroke: look.edge, width: 1.05 });
  if (px > 7) g.ellipse([x, top], r * 0.84, r * 0.84 * se, { stroke: shade(c, 0.6), width: 0.9, alpha: 0.6 });
  if (px > 5) { const n = String(k.n), size = n.length > 2 ? 11.5 : n.length > 1 ? 14.5 : 17; g.with({ at: [x, top], scale: [1, se] }, () => g.type(n, [0, size * 0.05], size, { weight: 600, fill: k.d > 0.5 ? (color === look.rose || color === look.brass ? look.edge : look.plaster) : look.indigo, alpha: lerp(1, 0.86, k.d) })); }
}
