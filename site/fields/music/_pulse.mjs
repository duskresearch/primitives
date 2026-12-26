// A clockwork metronome, seen from a little to the right, and a red string that runs past the tip of its arm.
// Every time the arm stands upright it ticks and leaves a bead on the string. The string moves at one steady speed, so time becomes distance.
import { clamp, hash, lerp, mod, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { bead } from "./parts.mjs";
import { clock, note, plucks, steps, taps } from "./_sound.mjs";

// ---- The clockwork. A rod with a heavy weight 60 mm below the pivot and a small one, 0.39 times as heavy, r above it.
// It swings like any pendulum: (rate of swing)^2 = g (R - m r) / (R^2 + m r^2). Two ticks to a full swing.
const G = 9.81, R = 0.06, M = 0.39, K = 850; // K: units on the page for a meter, so the whole box stands 240 tall
/** How far up the rod the small weight sits for this many beats a minute, in page units. */
export const perch = (bpm) => { const w = ((bpm / 60) * Math.PI) ** 2; return (K * (-G * M + Math.sqrt(G * G * M * M + 4 * M * w * (G * R - w * R * R)))) / (2 * M * w); };
const MARKS = [40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 63, 66, 69, 72, 76, 80, 84, 88, 92, 96, 100, 104, 108, 112, 116, 120, 126, 132, 138, 144, 152, 160, 168, 176, 184, 192, 200, 208];

// ---- The box: a pyramid with its top cut off. Front face coordinates: x across, h up the slope.
const FOOT = 24, TALL = 205, LOW = 56, HIGH = 25, BACK0 = 48, BACK1 = 22, SLOPE = Math.hypot(TALL, BACK0 - BACK1), PIVOT = 64, ROD = 152, SWING = 0.4;
const half = (h) => lerp(LOW, HIGH, h / SLOPE), VIEW = { yaw: -26, pitch: 11 };
const onFront = (x, h, off = 0) => { const u = h / SLOPE; return [x, -lerp(BACK0, BACK1, u) - off, FOOT + TALL * u]; };
/** How far sideways a line on the front must drift, for each unit down, to hang straight on the page. */
const PLUMB = (() => { const w = space({ look: {} }, VIEW), o = w.p(onFront(0, 0)), a = w.p(onFront(1, 0)), b = w.p(onFront(0, -1)); return -(b[0] - o[0]) / (a[0] - o[0]); })();
/** Where the string passes, on the page: a hair above the tip of the upright arm. */
export const LINE = (() => space({ look: {} }, VIEW).p(onFront(0, PIVOT + ROD, 2)))();
export const SPEED = 70, gapOf = (bpm) => (SPEED * 60) / bpm;
/** The brass rider on the right edge of the box, level with the small weight. */
export const rider = (bpm) => { const h = PIVOT + perch(bpm); return space({ look: {} }, VIEW).p(onFront(half(h) + 5, h, 2)); };
const riderToBpm = ([, y]) => { let a = 40, b = 200; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (rider(m)[1] < y) a = m; else b = m; } return (a + b) / 2; };

// ---- The tune: the first line of Ode to Joy. [beat, steps above C]
const TUNE = [[0, 2], [1, 2], [2, 3], [3, 4], [4, 4], [5, 3], [6, 2], [7, 1], [8, 0], [9, 0], [10, 1], [11, 2], [12, 2], [13.5, 1], [14, 1]];

/** Beats counted at time t. shift (40 to 200, ten to a beat) keeps the count steady when the reader changes the speed. */
const count = (t, bpm, shift) => (t * bpm) / 60 + (shift - 40) / 10;
/** What the reader's hand sets: a new speed, and the shift that leaves the arm and the beads where they are at this moment. */
export const setSpeed = (p, s, env) => { const bpm = Math.round(riderToBpm(p)), t = env.t || 0; return { bpm, shift: 40 + 10 * mod(count(t, s.bpm, s.shift) - (t * bpm) / 60, 16) }; };

export function scene(g, look, env, s) {
  // free: the reader sets the speed. Otherwise the string runs at 120, and at 60 every second bead is gone.
  const free = s.free > 0.5, bpm = s.bpm, u = free ? 1 : clamp((bpm - 60) / 60), now = count(env.t, free ? bpm : 120, s.shift), lean = SWING * (u * Math.sin(Math.PI * now) + (1 - u) * Math.sin((Math.PI * now) / 2));
  const w = space(g, VIEW); box(w, look, { bpm, lean, open: s.open, forces: s.forces, rider: s.rider }); w.done();
  string(g, look, env);
  // far from the box the string is held still, so the row glides the short way to its resting place
  const a = LINE[1], b = a + lerp(430, env.tall ? 165 : 122, smooth(clamp(s.pair * 1.15))), still = smooth(s.hold), rest = mod(REST - now + 8, 16) - 8, tied = smooth(part(s.pair, 0.6, 1)) * still;
  // the beat that sounds while the string is held swells for a moment
  const h = head(env.t, s.pair), show = env.still ? 0 : clamp(4 * s.hold - 3) * Math.abs(2 * s.pair - 1), swell = (row) => (n) => { const age = (h.at - n) / h.rate; return row !== h.row || age < 0 || age > 1 || n > h.last ? 0 : show * Math.min(1, age / 0.05) * Math.exp(-6 * age); };
  if (s.pair > 0.003) { if (tied > 0) threads(g, look, a, b, s.gap, tied); string(g, look, env, b); row(g, look, env, { ...HELD, y: b, gap: s.gap, swell: swell(1) }); } // the slow row comes up from below the page
  row(g, look, env, { gap: free ? gapOf(bpm) : 35, now: now + still * rest, odd: u, tune: s.tune, spans: Math.min(s.spans, smooth(clamp(2 * u - 1))), miss: s.miss * still, swell: (n) => swell(0)(n - now - rest + REST) });
}

/** A stretch of the string held still, well to the left of the box: beat 26, the tenth of the second time through, sits at x = -820. */
const HELD = { from: 26, start: -820, tune: 1 }, REST = HELD.from + (LINE[0] - HELD.start) / 35;
/** What is played while the string is held: the quick row, and when the slow row is there, the same few notes again at half the speed. */
const head = (t, pair) => { const from = HELD.from - 0.5, q = mod(t, pair < 0.5 ? 5.5 : 9.75); return pair < 0.5 ? { row: 0, at: from + 2 * q, rate: 2, last: 36 } : q < 3.25 ? { row: 0, at: from + 2 * q, rate: 2, last: 30 } : { row: 1, at: from + q - 3.25, rate: 1, last: 30 }; };

/** A tick for every red bead and a plucked note for every blue one, at the moment the drawing makes it. */
export function sound(ac, out) {
  const tap = taps(ac, out), pick = plucks(ac, out), on = steps(ac), white = [0, 2, 4, 5, 7];
  const play = (s, n, when, tick) => { if (tick && Number.isInteger(n)) tap({ hz: 1150, when, loud: 0.42 }); const it = s.tune > 0.5 && TUNE.find(([q]) => q === mod(n, 16)); if (it) pick(note(white[it[1]] - 9), { when, loud: 0.85, long: 1.8 }); };
  return { update(s, env) {
    const t = clock(ac, env), free = s.free > 0.5, bpm = free ? s.bpm : 120;
    if (s.hold > 0.6) { const h = head(t, s.pair); on("held", 2 * h.at, 2 * h.rate, (when, k) => k / 2 <= h.last && play(s, k / 2, when, true)); }
    else if (s.hold < 0.4) on("live", 2 * count(t, bpm, s.shift), bpm / 30, (when, k) => play(s, k / 2, when, free || s.bpm > 90 || k % 4 === 0));
  }, stop() {} };
}
/** Fine threads that run down from each beat of the quick row to the same beat of the slow one. */
function threads(g, look, a, b, gap, k) { for (let n = HELD.from - 6; n <= HELD.from + 12; n++) { const x = HELD.start + (n - HELD.from) * 35; g.line([[x, a], [lerp(x, HELD.start + (n - HELD.from) * gap, k), lerp(a, b, k)]], { stroke: look.brass, thick: 1.3, alpha: 0.9 }); } }

function string(g, look, env, y = LINE[1]) { const [x0, , x1] = env.view; g.line([[x0 - 9, y + 5], [x1 + 9, y + 5]], { stroke: look.shadow, thick: 4, alpha: 0.13 }).cord([[x0 - 9, y], [x1 + 9, y]], 3.4, look.string, { light: 0.5 }); }

/** One row of beads. now: the beat at the arm, which is at x = 0. With start and from, the row is held still: beat `from` sits at x = start. */
function row(g, look, env, { y = LINE[1], gap, now, start, from, odd = 1, tune, spans = 0, miss = 0, swell = () => 0 }) {
  const held = start != null, place = held ? (n) => start + (n - from) * gap : (n) => LINE[0] - (now - n) * gap, first = held ? from - Math.ceil((start - env.view[0] + 40) / gap) : Math.ceil(now - (LINE[0] - env.view[0] + 40) / gap), last = held ? from + Math.ceil((env.view[2] + 40 - start) / gap) : Math.floor(now);
  g.with({}, () => {
    const hung = -440 * (1 - smooth(spans)); // the garland is drawn in from the left, under the string
    if (spans > 0.003) for (let n = first; n < last; n++) { const a = place(n) + hung, b = place(n + 1) + hung, arc = range(17, (i) => [lerp(a, b, i / 16), y + 11.5 + Math.sin((Math.PI * i) / 16) * 8.5]); g.line(arc.map(([x, q]) => [x + 1, q + 2]), { stroke: look.shadow, thick: 2, alpha: 0.2 }); g.cord(arc, 2.2, look.brass, { light: 0.6 }); }
    if (tune > 0) for (let bar = Math.floor(first / 16) - 1; bar * 16 <= last; bar++) for (const [q, step] of TUNE) { const n = bar * 16 + q, x = place(n); if (n > (held ? 1e9 : now) || n < first - 1 || x > env.view[2] + 30) continue; const age = held ? 1 : clamp((now - n) * (gap / SPEED) * 6), late = 0.4 * hash(mod(Math.round(2 * n), 32), 7), y0 = y - 1.2 - 340 * (1 - smooth(part(tune, late, late + 0.6))), top = y0 - (24.8 + step * 9.5) * smooth(age); // the notes drop in from above, one by one, and stand on the string
      g.line([[x + 4, y0 + 2], [x + 5, top + 5]], { stroke: look.shadow, thick: 2.4, alpha: 0.18 }).line([[x, y0], [x, top]], { stroke: look.edge, thick: 3, cap: "butt" }).line([[x - 0.3, y0 - 0.5], [x - 0.3, top]], { stroke: shade(look.spruce, -0.1), thick: 1.5, cap: "butt" }); bead(g, look, [x, top], 9.4 * (1 + 0.26 * swell(n)), look.cobalt, [0, 1]); }
    for (let n = first; n <= last; n++) { const age = held ? 1 : clamp((now - n) * (gap / SPEED) * 9), late = 0.35 * hash(mod(n, 64), 4), drop = mod(n, 2) ? part(1 - odd, late, late + 0.65) : 0; if (drop < 1) bead(g, look, [place(n), y + 620 * drop * drop], 7.6 * (0.7 + 0.3 * age) * (1 + 0.26 * swell(n)), look.string, [1, 0]); // at half the speed every second bead falls off the string
      if (miss > 0 && [13, 15].includes(mod(n, 16))) g.circle([place(n), y - 35.5], 9.4, { stroke: look.cobalt, width: 1.8, dash: [4, 4], alpha: miss }); }
  });
}

function box(w, look, { bpm, lean, open, forces, rider: ride }) {
  const { g } = w, wood = look.rosewood, r = perch(bpm), O = onFront(0, 0, 0.3), D = [0, -(BACK0 - BACK1) / SLOPE, -TALL / SLOPE], U = [1, 0, 0], quad = (z0, a0, b0, z1, a1, b1) => ({ front: [[-a0, -b0, z0], [a0, -b0, z0], [a1, -b1, z1], [-a1, -b1, z1]], right: [[a0, -b0, z0], [a0, b0, z0], [a1, b1, z1], [a1, -b1, z1]] });
  w.shadow([16, -8, 0], 92, 78, 0.9);
  for (const [x, y] of [[-54, -46], [54, -46], [54, 46]]) w.cylinder({ at: [x, y, 0], r: 8, h: 7, n: 30, color: look.brass, layer: -2 });
  w.box({ at: [0, 0, 6], size: [136, 120, 11], color: wood, layer: -1 }).box({ at: [0, 0, 17], size: [124, 108, 7], color: shade(wood, 0.06), layer: -0.5 });
  const b = quad(FOOT, LOW, BACK0, FOOT + TALL, HIGH, BACK1); w.face(b.front, { color: wood, layer: 0 }).face(b.right, { color: wood, layer: 0 });
  // grain on the side, following the slope
  w.paint([LOW, 0, 0], () => { const pt = (f, z) => { const a = lerp(LOW, HIGH, z), d = lerp(BACK0, BACK1, z); return w.p([a, lerp(-d, d, f), FOOT + TALL * z]); }; g.line(range(15, (i) => { const f = (i + 0.5 + (hash(i, 2) - 0.5) * 0.7) / 15; return range(7, (j) => pt(clamp(f + 0.012 * Math.sin(j * 1.3 + i)), j / 6)); }), { stroke: shade(wood, -0.6), width: 0.8, alpha: 0.32 }); }, { layer: 0.1 });
  // the key that winds the spring
  w.cylinder({ at: [LOW - 9, 4, FOOT + 34], r: 3.4, h: 24, axis: "x", n: 24, color: look.brass, layer: 0.2 }).cylinder({ at: [LOW + 12, 4, FOOT + 34], r: 13, h: 4, axis: "x", n: 40, color: look.brass, layer: 0.3 }).cylinder({ at: [LOW + 16, 4, FOOT + 34], r: 6, h: 1, axis: "x", n: 30, color: shade(look.brass, -0.2), layer: 0.4 });
  w.box({ at: [0, 0, FOOT + TALL], size: [2 * HIGH + 7, 2 * BACK1 + 7, 6], color: shade(wood, 0.06), layer: 0.5 });
  w.decal(O, U, D, () => { front(g, look, { r, lean, open, forces, bpm }); if (ride > 0) { const h = PIVOT + r, x = half(h); g.with({ at: [x, -h], alpha: ride }, () => { g.rect(-4, -4, 17, 12, { r: 3, fill: look.shadow, alpha: 0.35 }).rect(-6, -6.5, 17, 13, { r: 3, fill: g.linear([0, -6], [0, 7], [[0, shade(look.brass, 0.5)], [0.5, look.brass], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.1 }).poly([[-6, -4.4], [-13, 0], [-6, 4.4]], { fill: look.brass, stroke: look.edge, width: 1 }); }); } }, { layer: 2 });
}

/** The front of the box, drawn flat: x across, y down, 0,0 at the middle of its foot. */
function front(g, look, { r, lean, open, forces, bpm }) {
  const wood = look.rosewood, trap = (h0, h1, inset) => [[-half(h0) + inset, -h0], [half(h0) - inset, -h0], [half(h1) - inset, -h1], [-half(h1) + inset, -h1]], cave = trap(8, SLOPE, 9), sill = PIVOT - 14;
  g.with({ clip: trap(0, SLOPE, 0) }, () => g.line(range(26, (i) => { const f = -1 + (2 * (i + 0.5 + (hash(i, 5) - 0.5) * 0.7)) / 26; return range(7, (j) => { const h = (SLOPE * j) / 6; return [f * half(h) + 0.7 * Math.sin(j * 1.2 + i), -h]; }); }), { stroke: shade(wood, -0.36), width: 0.8, alpha: 0.38 }));
  // the opening, with the shadow of its left and upper edge
  g.poly(cave, { fill: g.linear([-40, 0], [40, 0], [[0, shade(look.ebony, -0.35)], [0.35, look.ebony], [1, shade(look.ebony, 0.12)]]), stroke: look.edge, width: 1.1 });
  g.line([[cave[1][0], cave[1][1]], [cave[2][0], cave[2][1]]], { stroke: shade(wood, 0.35), width: 1.6, alpha: 0.8 });
  // the scale: every mark stands where the clockwork needs the weight to be
  const w0 = 18, a = PIVOT + 14, z = PIVOT + 126; g.rect(-w0 + 1.5, -z + 2, 2 * w0, z - a, { r: 2, fill: look.shadow, alpha: 0.5 }).rect(-w0, -z, 2 * w0, z - a, { r: 2, fill: g.linear([-w0, 0], [w0, 0], [[0, shade(look.ivory, 0.2)], [1, shade(look.ivory, -0.1)]]), stroke: look.edge, width: 1 });
  MARKS.forEach((m, i) => { const y = -PIVOT - perch(m), side = i % 2 ? 1 : -1, big = m % 20 === 0 && m > 40 && m !== 180 || m === 40 || m === 208; g.line([[side * 1.6, y], [side * (big ? 6.4 : 4.4), y]], { stroke: look.ink, width: big ? 1.4 : 0.8, cap: "butt" }); if ([40, 60, 80, 120, 208, 100, 160].includes(m)) g.type(String(m), [side * 12, y + 0.2], 5.6, { fill: Math.abs(m - bpm) < 3 ? look.string : look.ink }); });
  // heavy weight below, seen when the little door has slid down into the foot
  const arm = (dx, dy, fill) => g.with({ at: [dx, -PIVOT + dy], rot: lean }, fill), lead = R * K;
  const bob = () => { g.line([[0, 0], [0, lead]], { stroke: look.edge, thick: 4 }).line([[0, 0], [0, lead]], { stroke: shade(look.brass, 0.1), thick: 2.6 }).circle([0, lead], 14, { fill: g.radial([-5, lead - 5], 20, [[0, mix(look.ivory, look.ebony, 0.45)], [0.6, mix(look.ivory, look.ebony, 0.72)], [1, shade(look.ebony, 0.05)]]), stroke: look.edge, width: 1.2 }); };
  g.with({ clip: cave }, () => { arm(4, 4, () => g.circle([0, lead], 14, { fill: look.shadow, alpha: 0.5 })); arm(0, 0, bob); });
  if (open < 1) g.with({ clip: trap(0, SLOPE, 0) }, () => g.with({ at: [0, 1.15 * sill * open] }, () => { const d = trap(5, sill, 6); g.poly(d, { fill: g.linear([-50, 0], [50, 0], [[0, shade(wood, 0.16)], [0.5, shade(wood, 0.04)], [1, shade(wood, -0.12)]]), stroke: look.edge, width: 1.1 }).with({ clip: d }, () => g.line(range(18, (i) => { const x = -52 + i * 6 + hash(i, 9) * 3; return [[x, 0], [x + hash(i, 3) * 3 - 1.5, -25], [x, -56]]; }), { stroke: shade(wood, -0.36), width: 0.8, alpha: 0.4 })).line([d[3], d[2]], { stroke: shade(wood, 0.45), width: 1.6 }); g.ellipse([0, -27], 17, 11, { fill: g.linear([-14, -36], [14, -18], [[0, shade(look.brass, 0.45)], [0.6, look.brass], [1, shade(look.brass, -0.25)]]), stroke: look.edge, width: 1 }).ellipse([0, -27], 14, 8.4, { stroke: shade(look.brass, -0.45), width: 0.9 }); }));
  // the arm: its shadow, the rod and the small weight
  const slug = (o) => g.poly([[-8.5, -r - 9], [8.5, -r - 9], [11.5, -r + 9], [-11.5, -r + 9]], o);
  arm(6, 5, () => { g.line([[0, 0], [0, -ROD + 14]], { stroke: look.shadow, thick: 3, alpha: 0.42 }); slug({ fill: look.shadow, alpha: 0.42 }); });
  arm(0, 0, () => { g.line([[0, 4], [0, -ROD]], { stroke: look.edge, thick: 4.4 }).line([[0, 4], [0, -ROD]], { stroke: shade(look.brass, 0.12), thick: 3 }).line([[-0.6, 2], [-0.6, -ROD + 1]], { stroke: shade(look.brass, 0.65), thick: 0.8 }).circle([0, -ROD], 4, { fill: look.string, stroke: look.edge, width: 1 });
    slug({ fill: g.linear([-11, 0], [11, 0], [[0, shade(look.brass, 0.3)], [0.3, shade(look.brass, 0.6)], [0.55, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.2 }).line([[-9.8, -r], [9.8, -r]], { stroke: shade(look.brass, -0.5), width: 1 }).circle([0, -r + 4.4], 2, { fill: shade(look.brass, -0.35), stroke: look.edge, width: 0.8 }); });
  g.circle([1, -PIVOT + 1.5], 7.4, { fill: look.shadow, alpha: 0.4 }).circle([0, -PIVOT], 7, { fill: g.radial([-2, -PIVOT - 2.5], 10, [[0, shade(look.brass, 0.7)], [0.6, look.brass], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.1 }).circle([0, -PIVOT], 2, { fill: look.edge });
  // gravity pulls on both weights, drawn to scale with how heavy they are
  if (forces > 0) for (const [q, long, c] of [[lead, 36, look.string], [-r, 36 * M, look.cobalt]]) { const x = -q * Math.sin(lean), y = -PIVOT + q * Math.cos(lean); const k = 2 + long * 0.045, t = Math.min(9, long * 0.5); g.poly([[-k / 2, 0], [k / 2, 0], [k / 2, long - t], [k * 1.7, long - t], [0, long], [-k * 1.7, long - t], [-k / 2, long - t]].map(([p, q]) => [x + p + PLUMB * q, y + q]), { fill: c, stroke: look.ivory, width: 1.6, alpha: forces }); }
}
