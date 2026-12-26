import { TAU, clamp, hash, lerp, mod, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { SANS } from "../../engine/draw.mjs";
import { CELL, LAMP, cell, electron, lamp, lead, post as stud, slab } from "./parts.mjs";

// One ring of iron, two separate coils. Both coils have the same step from turn to turn, so the height of a coil is its voltage: one volt a turn.
// Units: the ring is 484 wide and 520 high. x right, y away, z up. The mains cycle is slowed a hundred times (50 a second becomes one in two seconds).
const X = 200, HALF = 42, TOP = 520, LX = 545, FLOOR = -20;       // the legs stand at x = -200 and 200, the lamp at LX
const FOOT = 110, STEP = 12.5, R = 72, THICK = 11.5, PER = 22;      // first turn, height of a turn, radius, wire, electrons in one turn
const SHORT = 8, FULL = 24, MAG = 0.9;                              // turns on the left, most turns on the right, swing of the charge that only magnetizes
const lid = (n) => FOOT + STEP * n + 18;                            // top of the spool's upper cheek
/** A lamp is not a plain resistor: its current grows with the 0.55 power of the voltage. swing of the charge on the lamp's side, in electrons. */
const swing = (n) => 1.5 * (Math.max(0, n) / FULL) ** 0.55;

/** A camera frame of w by h around a point of the object, for a given view. */
const look = (yaw, pitch, [x, y, z], w, h) => { const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), k = Math.sin(rad(pitch)); return [x * c - y * s - w / 2, -(x * s + y * c) * k - z * Math.cos(rad(pitch)) - h / 2, w, h].map((v) => Math.round(v)); };

export default {
  ask: "How can electricity cross from one wire to another when the two never touch?",
  live: true, still: 0.33,
  opening: { turns: FULL, yaw: -33, pitch: 24, lean: 0, inside: 0, steady: 0, sweep: 0 },
  frame: look(-12, 20, [120, 0, 235], 1240, 640), tall: look(-52, 20, [150, 0, 228], 690, 700),
  title: { set: {}, frame: look(-33, 24, [-40, 0, 250], 600, 700), tall: look(-33, 24, [0, 0, 255], 560, 640), room: [0.462, 0.04, 1.012, 1], tallRoom: [0, 0.27, 1, 0.97], at: "tl" },
  beats: [
    { say: "Charge swings back and forth in the short coil. A lamp on the long coil lights up, though its wire never touches the other one.", at: "bl", set: { yaw: -12, pitch: 20, lean: -40 } },
    { say: "Charge that swings makes a magnet that keeps flipping. The iron is full of tiny magnets, and they all turn with it, the whole way around the ring.", at: "l", set: { turns: 0, yaw: 20, pitch: 16, inside: 1 }, frame: look(20, 16, [-150, 0, 290], 400, 430), tall: look(20, 16, [-150, 0, 300], 400, 480) },
    { say: "Loop a wire once around the far leg. Each time the magnets flip, they push the charge in the wire. One turn gets a push of one volt.", at: "tl", room: [0, 0, 1, 1], set: { turns: 1, yaw: -24, pitch: 24, inside: 1 }, frame: look(-24, 24, [135, 0, 161], 270, 281), tall: look(-24, 24, [205, 0, 200], 330, 400) },
    { say: "With a battery\nthe magnets freeze,\nand the push is gone.", size: "l", at: "bl", room: [0.03, 0.08, 0.97, 0.68], set: { turns: 1, yaw: 0, pitch: 14, lean: -48, inside: 1, steady: 1 }, frame: look(0, 14, [48, 0, 240], 1340, 560), tall: look(-48, 14, [37, 0, 250], 920, 740) },
    { say: "Swing it again and wind on more turns. Each one gets its own one volt, and the volts add up. Twenty-four turns light the lamp.", at: "bl", set: { yaw: -26, pitch: 19, inside: 1 }, frame: look(-26, 19, [345, 0, 195], 620, 560), tall: look(-26, 19, [330, 0, 230], 500, 560) },
    { say: "Not one electron crosses. The flipping magnets carry the push over. The long coil pushes three times as hard as the short one, so it moves only a third as much charge.", at: "tl", room: [0.02, 0.25, 0.98, 0.97], tallRoom: [0, 0.2, 1, 0.94], set: { yaw: 0, pitch: 26, lean: -52, inside: 1, sweep: 1 }, frame: look(0, 26, [30, 0, 210], 1320, 640), tall: look(-52, 26, [0, 0, 215], 830, 800) },
  ],
  play: { say: "Slide the end of the wire until the lamp gets 12 volts. Then use a battery, and count how many times the lamp blinks.", at: "tl", set: { turns: 18, yaw: -16, pitch: 20, lean: 0, inside: 1 }, frame: look(-16, 20, [19, 0, 232], 1380, 650), tall: look(-16, 20, [320, 0, 230], 640, 700), room: [0, 0.21, 1, 0.875] },
  buttons: [{ name: "battery", label: "Use a battery", from: 7, lasts: 5 }, { name: "swinging", label: "Swing it again", from: 7, lasts: 2 }],
  handles: [{ key: "turns", min: 0, max: FULL, step: 1, glide: true, keeps: true, label: "Turns on the lamp's coil", from: 7, value: (s, env) => { const n = Math.round(s.turns), q = env?.since ?? {}; if ((q.battery ?? Infinity) < Math.min(1e6, q.swinging ?? Infinity)) return `${n} ${n === 1 ? "turn" : "turns"}. With a battery the push is gone`; return `${n} ${n === 1 ? "turn, 1 volt" : `turns, ${n} volts`}`; }, at: (s, env) => { const f = look(s.yaw + (env?.tall ? s.lean : 0), s.pitch, [X + R + 40, 0, FOOT + STEP * s.turns], 0, 0); return [f[0], f[1]]; }, drag: (p, s, env) => { const f = look(s.yaw + (env?.tall ? s.lean : 0), s.pitch, [X + R + 40, 0, FOOT], 0, 0); return (f[1] - p[1]) / Math.cos(rad(s.pitch)) / STEP; } }],
  thumb: 0, strip: [2, 3, 5, 6],
  draw(g, s, env) {
    const { look: K } = env, n = clamp(s.turns, 0, FULL), now = state(s, env, n), view = { yaw: s.yaw + (env.tall ? s.lean : 0), pitch: s.pitch }, cellIn = Math.max(phase(s.steady, 0, 1), now.cellIn), bx = lerp(-1500, -510, cellIn); // on a phone the camera swings around, so the wide object stands deeper and larger
    const w = space(g, view), front = w.eye[0] >= 0 ? 1 : -1;
    w.shadow([0, 0, FLOOR], 330, 120, 0.6); w.shadow([LX, 0, FLOOR], 150, 60, 0.5);
    slab(w, { at: [0, 0, FLOOR], size: [560, 150, 20], r: 14, color: K.porcelain, layer: 0 });
    const sunk = 471 * phase(cellIn, 0, 0.9); ruler(w, K, -1, sunk); ruler(w, K, 1, sunk); // a turn is worth a volt only while the charge swings, so the rulers sink into their feet when the battery comes
    iron(w, K, n, front);
    if (s.inside > 0.001) magnets(w, K, n, now.flux, s.inside);
    winding(w, K, -1, SHORT, now.left); winding(w, K, 1, n, now.right);
    // wires. Electrons that run down through a coil count as positive, on both sides
    const up = FOOT + STEP * SHORT, z = FOOT + STEP * n, lay = FLOOR + 6, o = { thick: THICK };
    const top = (q, z) => [bx + q[0], q[1], z], [r1, y1, r2, y2] = env.tall ? [150, 70, 150, 0] : [130, 0, 165, -130]; // where the two wires climb, clear of the battery from either camera
    supply(w, K, bend([[-X - R, 0, up], [-312, 0, up], [-312, 0, lay], [bx + r1, y1, lay], [bx + r1, y1, 468], top(CELL.minus, 468), top(CELL.minus, CELL.minus[2] + FLOOR)]), -now.left, 2.35);
    supply(w, K, bend([[-X - R, 0, FOOT], [-287, -34, FOOT], [-292, -130, lay], [bx + r2, y2, lay], [bx + r2, y2, 506], top(CELL.plus, 506), top(CELL.plus, CELL.plus[2] + FLOOR)]), now.left, 2.36);
    if (cellIn > 0.001) { const b = space(g, { yaw: 0, pitch: s.pitch, at: w.p([bx, 0, FLOOR]) }); b.shadow([0, 0, 0], 130, 52, 0.6); cell(b, K, { posts: false }); b.done(); // its label always faces the reader
      stud(w, K, { at: top([0, 0], 398 + FLOOR), layer: 2.5 }); stud(w, K, { at: top([60, -14], 380 + FLOOR), layer: 2.5 }); }
    const P = LAMP.plus, M = LAMP.minus, at = [LX, 0, FLOOR], post = (q) => [at[0] + q[0], q[1], at[2] + q[2]];
    lead(w, K, bend([post(M), [LX - 138, 0, post(M)[2]], [LX - 138, 0, lay], [312, 0, lay], [312, 0, z], [X + R, 0, z]]), { ...o, run: now.right, layer: 2.35 });
    lead(w, K, bend([[LX + 165, -130, lay], [LX + 165, 0, lay], [LX + 165, 0, post(P)[2]], post(P)]), { ...o, run: now.right, layer: 2.6 });
    lead(w, K, bend([[X + R, 0, FOOT], [287, -34, FOOT], [292, -130, lay], [330, -130, lay]]), { ...o, run: now.right, layer: 2.36 });
    w.done();
    const l = space(g, view); lamp(l, K, { at, lit: now.lit, run: -now.right }); l.done();
    const f = space(g, view); lead(f, K, bend([[330, -130, lay], [LX + 165, -130, lay]]), { ...o, run: now.right });
    f.done();
    // out of the battery by one wire and back by the other
    if (cellIn > 0.5 && !env.tall) for (const [x, y, k] of [[bx + 111, 0, 1], [bx + 185, -130, -1]]) { const h = 48 * phase(cellIn, 0.6, 1), z = 250; if (h > 1) g.arrow(f.p([x, y, z + k * h]), f.p([x, y, z - k * h]), { stroke: K.ink, width: 2.4, head: 9 }); }
    // how far the charge goes in each wire, measured from the same numbers that move it
    const wide = s.sweep * (1 - cellIn); if (wide > 0.001) for (const [x, a] of [[env.tall ? -392 : -405, Math.hypot(n / SHORT * swing(n), MAG)], [LX - 20, swing(n)]]) {
      const h = a * 20 * wide; if (h > 1) g.arrow(f.p([x - h, -186, lay]), f.p([x + h, -186, lay]), { stroke: K.ink, width: env.tall ? 1.8 : 2.4, head: env.tall ? 5 : 9, both: true, alpha: clamp(wide * 3) });
    }
  },
  notes: {
    answer: "Magnetism makes the crossing. Charge swinging in the first coil keeps flipping the magnetism of an iron ring. The flipping magnetism pushes charge in every turn of wire around that ring, the second coil included. More turns collect more push, so the number of turns sets the voltage.",
    meet: [["A phone charger", "The transformer inside is about the size of a sugar cube. It can be that small because its magnetism flips around a hundred thousand times a second."], ["The hum of a substation", "Iron changes length very slightly each time it is magnetized. In a big transformer that happens 100 or 120 times a second, and you can hear it."], ["An electric toothbrush", "One coil sits in the stand and the other in the handle. The battery charges through solid plastic."], ["Power lines", "Transformers raise the voltage to hundreds of thousands of volts. The same power then needs far less current, and the wires waste less of it as heat."]],
    number: ["99%", "How much of the power that enters a large transformer comes out the other side. The rest warms the copper and the iron."],
    wrong: ["Electricity flows through the iron from one coil to the other.", "The wires are insulated, and no charge crosses. The charge in the second coil was there all along. Changing magnetism sets it moving."],
    about: { name: "Transformer", wiki: "https://en.wikipedia.org/wiki/Transformer" }, see: ["electricity/ac-and-dc", "electricity/generator", "mechanics/leverage", "mechanics/gear-ratio"],
  },
};

/** Everything that changes with time: how strongly the iron is magnetized (-1 to 1), how far the charge has moved on each side, how hot the lamp is. */
function state(s, env, n) {
  const t = env.t ?? 0, w = Math.PI, I = swing(n), ratio = n / SHORT, hot = (n / FULL) ** 1.7;
  const { battery: b = Infinity, swinging: q = Infinity } = env.since, cell = env.hands && b < 1e6 && b < q, back = env.hands && b < 1e6 && q < b ? 1 - Math.exp(-q / 0.35) : 1;
  let flux = lerp(Math.sin(w * t), 1, s.steady), flow = lerp(-MAG * Math.cos(w * t), 1.5 * mod(t, 8), s.steady), lit = hot * (1 - s.steady) * (0.94 + 0.06 * Math.cos(2 * w * t));
  if (back < 1) { flux = lerp(1, flux, back); lit *= back; }
  const near = phase(-s.yaw, 8, 15); // a battery left standing slides out again when the reader scrolls back
  if (cell) { // the old supply lets go in half a second, then the battery is joined on
    const before = [flux, flow, lit], off = Math.exp(-b / 0.12), on = Math.max(0, b - 0.7), gone = 1 - Math.exp(-on / 0.45);
    flux = flux * off + gone; flow = flow * off + 1.5 * on; lit = lit * Math.exp(-b / 0.16) + hot * 1.55 * (Math.exp(-on / 0.42) - Math.exp(-on / 0.09)) * (on > 0 ? 1 : 0);
    [flux, flow, lit] = [flux, flow, lit].map((v, i) => lerp(before[i], v, near));
  }
  const cellIn = env.hands && b < 1e6 ? near * (b < q ? phase(b, 0, 0.7) : 1 - phase(q, 0, 0.6)) : 0;
  // the push on the right follows the change of flux, so the charge there moves as the flux does. The left coil has to supply that, and the magnetizing too
  return { flux, right: I * flux, left: ratio * I * flux + flow, lit: clamp(lit), cellIn };
}
/** A wire from the short coil to whatever drives it. Its electrons are counted from the coil, so they keep their places while the battery slides in. */
function supply(w, K, pts, run, layer) {
  w.tube({ points: pts, r: THICK / 2, color: K.copper, layer, width: 1 }); const v = w.g.env.view, r = THICK * 0.34; let s = 20 * mod(run, 1), walked = 0;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = Math.hypot(...b.map((c, j) => c - a[j])) || 1e-6; for (; s <= walked + d; s += 20) { const q = a.map((c, j) => lerp(c, b[j], (s - walked) / d)), c = w.p(q.map((e, j) => e + w.eye[j] * THICK * 0.2)); if (c[0] > v[0] - 9 && c[0] < v[2] + 9 && c[1] > v[1] - 9 && c[1] < v[3] + 9) w.paint(q, () => electron(w.g, K, c, r, { glow: 0.45 }), { nudge: -THICK * 1.1, layer }); } walked += d; }
}
/** Corners in space, rounded. Long runs are cut into short pieces, so each piece sorts with the electrons on it. */
function bend(P, r = 26) {
  const out = [P[0]], go = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])) || 1;
  for (let i = 1; i < P.length - 1; i++) { const [a, b, c] = [P[i - 1], P[i], P[i + 1]], u = Math.min(0.499, r / far(a, b)), v = Math.min(0.499, r / far(b, c)), p = go(b, a, u), q = go(b, c, v); for (let j = 0; j <= 8; j++) out.push(go(go(p, b, j / 8), go(b, q, j / 8), j / 8)); }
  out.push(P.at(-1));
  return out.flatMap((p, i) => { if (!i) return [p]; const q = out[i - 1], m = Math.max(1, Math.ceil(far(q, p) / 22)); return range(m, (j) => go(q, p, (j + 1) / m)); });
}
/** The ring, a stack of thin sheets. It is drawn in two pieces, one before the coils and one after, so the coils sit around its legs. */
function iron(w, K, n, front) {
  const c = K.iron, o = { h: HALF * 2, axis: "y", at: [0, -HALF, 0], color: c, gloss: 0.25 }, a = X - HALF, b = X + HALF, l = lid(SHORT), r = lid(n), seam = shade(c, -0.5);
  w.extrude({ ...o, shape: [[-b, 0], [-b, -l + 8], [-a, -l + 8], [-a, -84], [a, -84], [a, -r + 8], [b, -r + 8], [b, 0]], layer: 1 });
  w.extrude({ ...o, shape: [[-b, -l], [-b, -TOP], [b, -TOP], [b, -r], [a, -r], [a, -TOP + 84], [-a, -TOP + 84], [-a, -l]], layer: 3 });
  const ys = range(11, (i) => lerp(-HALF, HALF, (i + 1) / 12)), low = [], high = [], e = front * b, foot = front > 0 ? r : l;
  for (const y of ys) { low.push([[-a, y, 84], [a, y, 84]], [[e, y, 0], [e, y, foot]]); high.push([[-b, y, TOP], [b, y, TOP]], [[e, y, foot], [e, y, TOP]]); if (front > 0) high.push([[-a, y, l], [-a, y, TOP - 84]]); else high.push([[a, y, r], [a, y, TOP - 84]]); }
  w.line(low, { stroke: seam, width: 0.8, alpha: 0.75, layer: 1.05 }); w.line(high, { stroke: seam, width: 0.8, alpha: 0.75, layer: 3.05 });
  // the sheets are cut at 45 degrees where they meet, so the magnetism turns the corner in one piece of iron after another
  const y = -HALF - 0.3; for (const k of [-1, 1]) { w.line([[k * b, y, TOP], [k * a, y, TOP - 84]], { stroke: seam, width: 1, layer: 3.06 }); w.line([[k * b, y, 0], [k * a, y, 84]], { stroke: seam, width: 1, layer: 1.06 }); }
  for (const k of [-1, 1]) for (const [z, L] of [[24, 1.4], [TOP - 24, 3.4]]) w.cylinder({ at: [k * (b - 24), -HALF - 7, z], r: 9.5, h: 7, n: 6, axis: "y", color: K.brass, layer: L }).cylinder({ at: [k * (b - 24), -HALF - 11, z], r: 4.5, h: 5, axis: "y", color: K.brass, layer: L + 0.05 });
}
/** The tiny magnets of the iron, enlarged, in two rows that turn the corners together. dir is the way the magnetism runs when the flux is at its height. */
const RING = [[X + 19, 23], [X - 19, 61]].flatMap(([a, lo], row) => {
  const hi = TOP - lo, out = [], put = (x, z, dir) => out.push({ x, z, dir, far: Math.hypot(x + X, (z - 160) * 0.8) / 640, i: out.length + row * 97 }), inset = row ? 42 : 48, m = row ? 7 : 8, k = row ? 8 : 9;
  for (let i = 0; i < m; i++) { const x = lerp(-a + inset, a - inset, i / (m - 1)); put(x, lo, 0); put(x, hi, Math.PI); }
  for (let i = 0; i < k; i++) { const z = lerp(lo + inset, hi - inset, i / (k - 1)); put(-a, z, -Math.PI / 2); put(a, z, Math.PI / 2); }
  if (row) for (const [x, z, d] of [[-a, hi, -0.75], [-a, lo, -0.25], [a, lo, 0.25], [a, hi, 0.75]]) put(x, z, d * Math.PI);
  return out;
});
function magnets(w, K, n, flux, show) {
  const g = w.g, y = -HALF - 0.6, l = lid(SHORT), r = lid(n), a = X - HALF + 7, b = X + HALF - 7, open = show * 1.7 * 640; // the front opens from the short coil outward, the way the magnetism goes around the ring
  const hole = range(65, (i) => w.p([-X + open * Math.cos((i / 64) * TAU), y, 160 + open * 1.25 * Math.sin((i / 64) * TAU)]));
  const pane = (pts, layer) => w.paint([0, y, 0], () => g.with({ clip: hole }, () => g.poly(pts.map(([x, z]) => w.p([x, y, z])), { fill: shade(K.iron, -0.66), alpha: 0.9 })), { layer });
  pane([[-b, 7], [-b, 120], [-a, 120], [-a, 77], [a, 77], [a, 120], [b, 120], [b, 7]], 1.2); pane([[-b, l], [-b, TOP - 7], [b, TOP - 7], [b, r], [a, r], [a, TOP - 77], [-a, TOP - 77], [-a, l]], 3.2);
  for (const m of RING) {
    const high = m.z > 230 || (m.z > 95 && Math.abs(m.x) > 100), edge = m.x < 0 ? l : r, k = clamp((show * 1.7 - m.far) * 3) * (m.z > 95 && Math.abs(m.x) > 120 && m.z < TOP - 90 ? clamp((m.z - edge - 15) / 12) : 1); if (k < 0.01) continue;
    const open = Math.acos(clamp(flux * 0.985, -1, 1)) * (hash(m.i, 3) > 0.5 ? 1 : -1), A = m.dir + open + (hash(m.i, 5) - 0.5) * 0.12, c = Math.cos(A), d = Math.sin(A), H = 17.5, W = 4.6;
    const P = (u, v) => w.p([m.x + u * c - v * d, y - 1, m.z + u * d + v * c]);
    w.paint([m.x, y - 1, m.z], () => {
      g.poly([P(H, 0), P(0, W), P(0, -W)], { fill: K.vermilion, stroke: K.edge, width: 0.9, alpha: k }).poly([P(-H, 0), P(0, W), P(0, -W)], { fill: shade(K.porcelain, -0.08), stroke: K.edge, width: 0.9, alpha: k });
      const up = c > 0 ? 1 : -1; g.poly([P(H, 0), P(0, up * W), P(0, 0)], { fill: shade(K.vermilion, 0.24), alpha: k }).poly([P(-H, 0), P(0, up * W), P(0, 0)], { fill: shade(K.porcelain, 0.35), alpha: k }).circle(P(0, 0), 1.9, { fill: K.brass, stroke: K.edge, width: 0.7, alpha: k });
    }, { layer: high ? 3.3 : 1.3 });
  }
}
/** One coil on its spool, wound from the foot up. A turn that is not finished yet is a smaller loop that opens out from the outer side of the leg. */
function winding(w, K, side, n, run) {
  const g = w.g, at = side * X, cheek = { r: R + 21, h: 12, color: K.porcelain, rim: 0.1 }, high = STEP * n, S = 48, whole = Math.floor(n + 1e-6), part = n - whole;
  w.cylinder({ ...cheek, at: [at, 0, FOOT - 18], layer: 2 }).cylinder({ at: [at, 0, FOOT - 6], r: R - 6, h: high + 12, color: shade(K.porcelain, -0.35), layer: 2.2 }).cylinder({ ...cheek, at: [at, 0, FOOT + high + 6], layer: 2.4 });
  w.sphere({ at: [at + side * R, 0, FOOT], r: THICK / 2, color: K.copper, edge: null, layer: 2.355 }); // where the coil's lower end turns off, the bend is round
  const spot = (u) => { const f = u > whole ? part : 1, a = (side > 0 ? 0 : Math.PI) - u * TAU, r = R * f, x = at + side * R * (1 - f); return { q: [x + r * Math.cos(a), r * Math.sin(a), FOOT + STEP * (u > whole ? whole + (u - whole) * part : u)], f: Math.cos(a) * w.eye[0] + Math.sin(a) * w.eye[1] }; };
  const turns = whole + (part > 0.004 ? 1 : 0), pts = range(turns * S + 1, (i) => { const v = spot(i / S); return { ...v, p: w.p(v.q) }; });
  const cut = (ok) => { const out = []; let c = []; for (const v of pts) if (ok(v.f)) c.push(v.p); else { if (c.length > 1) out.push(c); c = []; } if (c.length > 1) out.push(c); return out; };
  const m = w.p([at, 0, 0])[0], tone = (list) => g.linear([m - R, 0], [m + R, 0], list.map(([t, v]) => [t, shade(K.copper, v)]));
  const skins = [[1, 0, tone([[0, -0.45], [0.3, -0.26], [0.7, -0.4], [1, -0.62]])], [0.74, 0.08, tone([[0, -0.2], [0.3, 0.06], [0.65, -0.08], [1, -0.42]])], [0.2, 0.2, tone([[0, 0], [0.3, 0.5], [0.6, 0.28], [1, -0.2]])]];
  const lay = (q) => { g.line(q, { stroke: K.edge, thick: THICK + 2.2 * g.px, cap: "butt" }); for (const [f, o, c] of skins) g.line(q.map(([x, y]) => [x, y - THICK * o]), { stroke: c, thick: THICK * f, cap: "butt" }); };
  w.paint([at, 0, 0], () => cut((f) => f < 0.03).forEach(lay), { layer: 2.1 });
  w.paint([at, 0, 0], () => {
    cut((f) => f > -0.16).forEach(lay); const v = g.env.view, shift = mod(-run, 1);
    for (let j = 0; j < turns * PER; j++) { const b = spot((j + shift) / PER); if (b.f < 0.05) continue; const c = w.p(b.q); if (v && (c[0] < v[0] - 9 || c[0] > v[2] + 9 || c[1] < v[1] - 9 || c[1] > v[3] + 9)) continue; electron(g, K, c, THICK * 0.34 * lerp(0.72, 1, clamp(b.f * 3)), { glow: 0.45 }); }
  }, { layer: 2.3 });
}
/** A porcelain ruler beside each coil. The marks are one turn apart, and one turn is one volt. */
function ruler(w, K, side, sunk = 0) {
  const x = side * 350, y = 14, g = w.g, ink = mix(K.edge, K.iron, 0.12);
  const foot = 9 * clamp((471 - sunk) / 40); if (foot < 0.05) return; w.box({ at: [x, y + 4, FLOOR], size: [58, 30, foot], color: K.brass, layer: 0.4 }); if (sunk > 470) return; w.box({ at: [x, y + 4, FLOOR + 9], size: [44, 7, 471 - sunk], color: K.porcelain, layer: 0.5 });
  if (w.faces([0, -1, 0])) w.decal([x, y, -sunk], [1, 0, 0], [0, 0, -1], () => g.with({ clip: [[-30, -600], [30, -600], [30, 11 - sunk], [-30, 11 - sunk]] }, () => {
    g.line(range(FULL + 1, (i) => { const z = -FOOT - i * STEP; return [[side * -22, z], [side * -(i % 4 ? 15 : 10), z]]; }), { stroke: ink, width: 1.1 });
    for (let i = 0; i <= FULL; i += 4) g.type(String(i), [side * 5, -FOOT - i * STEP], 17, { fill: ink, font: SANS, weight: 600, base: "middle" });
    g.type("VOLTS", [0, -437], 11.5, { fill: ink, font: SANS, weight: 600, track: 0.8 });
  }), { layer: 0.6 });
}
