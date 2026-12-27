import { P, add, along, clamp, cubic, dot, length, lerp, perp, phase, polar, rad, range, sub, turn, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cast, cloth, cut, dropColor, finger, pinShape, pucker, rivet, wire } from "./parts.mjs";

// The pin is one wire of fixed length. `stage` runs its life backward: 0 fastened in cloth, 0.42 a bare pin, 0.64 no cap, 1 a straight wire.
const L = 520, GAP = 5, LOOP = 27 * 3 * Math.PI, IN = [150, 372], T = 9, POINT = L - 70, LIT = unit([-0.5, -0.86]);
// Marks at equal distances along the wire: twelve on the loop, and as many as the same spacing gives on a bare corner
const STEP = LOOP / 12, CORNER = 13, BENT = 4.5;
/** Winding: the wire wraps round a peg, and the free end swings one and a half times around it */
function shape(open, wind) {
  const th = rad(27 * open); if (wind >= 1) return { ...pinShape(open), th };
  const full = 3 * Math.PI - th, sweep = Math.max(0.003, full * wind), r = LOOP / full, n = 90;
  const coil = range(n + 1, (i) => polar(r + GAP - (2 * GAP * wind * i) / n, -Math.PI / 2 - (sweep * i) / n)), a0 = coil.at(-1), e = -Math.PI / 2 - sweep, dir = [Math.sin(e), -Math.cos(e)];
  const on = (d) => add(a0, dir, d + LOOP * (1 - wind)), arm = range(41, (i) => on(((L - 6) * i) / 40));
  return { still: [[L + 18, coil[0][1]], coil[0]], coil, arm, tip: arm.at(-1), on, dir, th };
}
/** How open the pin is on the last screen: held where you put it, or springing after you let go. Under the cap it stays. */
const kept = (arm) => arm < 0.035;
const held = (s, since) => { const t = since?.go ?? Infinity, a = s.arm; return !Number.isFinite(t) ? a : kept(a) ? 0 : 1 + (a - 1) * Math.exp(-4.2 * t) * Math.cos(21 * t); };
const openness = (s, env) => lerp(phase(s.stage, 0, 0.16) * (1 - Math.max(phase(s.squeeze, 0.6, 1), phase(s.share, 0, 0.45))), held(s, env?.since), s.mine);
/** Cloth cut with pinking shears: a zigzag edge does not fray */
const pinked = (x0, y0, x1, y1, k = 15) => { const side = (a, b) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / k), v = perp(unit(sub(b, a))); return range(n, (i) => [P(a, b, i / n), add(P(a, b, (i + 0.5) / n), v, -k * 0.5)]).flat(); }; return [...side([x0, y0], [x1, y0]), ...side([x1, y0], [x1, y1]), ...side([x1, y1], [x0, y1]), ...side([x0, y1], [x0, y0])]; };
const FRONT = pinked(-185, -116, 122, 574), REAR = pinked(-95, -74, 212, 646);

/** The sharpened end: the wire ground to a long, slightly rounded point. pts run down its middle, in page directions. */
function spike(g, look, pts, color) {
  const n = pts.length - 1, at = pts.map((p, i) => ({ p, n: perp(unit(sub(pts[Math.min(i + 1, n)], pts[Math.max(i - 1, 0)]))), w: (T / 2) * (1 - (i / n) ** 1.6) }));
  const band = (off, half) => [...at.map((q) => add(q.p, q.n, q.w * (dot(q.n, LIT) * off + half))), ...[...at].reverse().map((q) => add(q.p, q.n, q.w * (dot(q.n, LIT) * off - half)))];
  g.poly(band(0, 1), { fill: shade(color, -0.12) }).poly(band(0.24, 0.56), { fill: shade(color, 0.1) }).poly(band(0.44, 0.13), { fill: shade(color, 0.62) });
  const out = 0.6 * g.px; g.line([[...at.slice(0, -1).map((q) => add(q.p, q.n, q.w + out)), at[n].p, ...at.slice(0, -1).reverse().map((q) => add(q.p, q.n, -q.w - out))]], { stroke: look.edge, width: 1.2 });
}
/** The bare wire. It is drawn in page directions whatever way the pin is turned (a), so the light always falls from the upper left. */
function pinWire(g, look, S, { a = 0, color = look.blue, by = [9, 13], hide, marks } = {}) {
  const R = (pts) => pts.map((p) => turn(p, a)), [h0, h1] = hide ?? [0, 0], on = (x, y) => R(range(17, (i) => S.on(lerp(x, y, i / 16)))), first = on(0, h1 > h0 ? Math.min(h0, POINT) : POINT), rest = h1 > h0 && h1 < POINT ? on(h1, POINT) : null;
  const m = Math.round((S.coil.length - 1) * 0.497), one = S.coil.length < 40, coil = R(S.coil), still = R(S.still), tip = R(range(17, (i) => S.on(lerp(POINT - 3, L - 6, i / 16)))), c = dropColor("any", look);
  const whole = marks ? [...S.coil, ...range(30, (i) => S.on(((L - 90) * (i + 1)) / 30))] : null, size = marks ? length(whole) : 0, turnover = marks && !one ? length(S.coil.slice(0, m + 1)) - 3.5 : 0; // the seam between the first and the second time round lies under a band
  const bands = (under) => { for (const d of marks ?? []) if (d < size - 4 && d < turnover === under) { const w = 3.1 * clamp((size - d) / 70); wire(g, look, R(range(5, (i) => along(whole, (d + w * (i / 2 - 1)) / size).p)), { color: look.cream }); } };
  g.with({ rot: -a }, () => {
    const sh = (p, end) => g.line(p.map((q) => add(q, by)), { stroke: c, thick: T, cap: "butt" });
    sh([...still, ...coil, ...first]); if (rest) sh(rest);
    if (h0 < POINT) { const o = turn(S.on(POINT), a), e = tip.at(-1), v = perp(unit(sub(e, o))); g.poly([add(add(o, by), v, T / 2), ...tip.slice(8).map((p, i) => add(add(p, by), v, (T / 2) * (1 - ((i + 8) / 16) ** 1.6))), add(add(tip[8], by), v, (-T / 2) * 0.67), add(add(o, by), v, -T / 2)], { fill: c }); }
    if (!one) { wire(g, look, [still[0], ...coil.slice(0, m + 4)], { color }); bands(true); }
    wire(g, look, [...(one ? [still[0], ...coil] : coil.slice(m)), ...first.slice(1)], { color }); bands(false);
    if (rest) wire(g, look, rest, { color });
    if (h0 < POINT) spike(g, look, tip, color);
  });
}
const capOut = () => [...cubic([L - 34, -42], [L - 10, -54], [L + 44, -50], [L + 44, 0], 18), ...cubic([L + 44, 0], [L + 44, 50], [L - 10, 54], [L - 34, 42], 18)];
const RIM = [...capOut(), [L - 27, 26], [L - 10, 23.2], [L - 1, 22.4], ...cubic([L + 6, 25], [L + 24, 27], [L + 30, 14], [L + 30, -4], 10), ...cubic([L + 30, -4], [L + 30, -26], [L + 24, -37], [L + 4, -37], 10), [L - 27, -37]];
/** The front of the brass cap, lit from the upper left of the page */
function capFront(g, look, a) {
  const v = turn([-20, -44], -a), lip = cubic([L - 34, 42], [L - 20, 19], [L - 20, -19], [L - 34, -42], 12), b = look.brass, pressed = (k) => cubic([L - 2 + k[0], -24 + k[1]], [L + 24 + k[0], -20 + k[1]], [L + 24 + k[0], 20 + k[1]], [L - 2 + k[0], 24 + k[1]], 16);
  g.poly([...capOut(), ...lip], { fill: g.linear([L + v[0], v[1]], [L - v[0], -v[1]], [[0, shade(b, 0.42)], [0.3, b], [0.75, shade(b, -0.16)], [1, shade(b, -0.36)]]), stroke: look.edge, width: 1.5 });
  g.line(lip.map((p) => add(p, [8, 0])), { stroke: shade(b, -0.4), width: 0.9 }).line(pressed([0, 0]), { stroke: shade(b, -0.45), width: 1.1 }).line(pressed(turn([1.6, 2.2], -a)), { stroke: shade(b, 0.62), width: 1 });
}

export default {
  ask: "Why does a safety pin have a loop in its wire?",
  opening: { stage: 0, squeeze: 0, hold: 0, twin: 0, share: 0, cut: 0, peg: 0, arm: 0.45, mine: 0, rot: 26, lean: 58 },
  frame: [-40, -112, 690, 490], tall: [-64, -236, 462, 720],
  title: { at: "tr", room: [0, 0, 1, 1], tall: [-66, -40, 424, 640], tallRoom: [0, 0.215, 1, 1] },
  beats: [
    { say: "A safety pin starts as one straight wire, sharpened at one end.", at: "bl", set: { stage: 1, peg: 1, rot: 13, lean: 62 }, frame: [-780, -270, 850, 420], tall: [-385, -712, 430, 760] },
    { say: "Wind the middle once and a half around a peg, and the wire has a loop with an arm on each side. Left alone, the arms stand apart.", at: "bl", set: { stage: 0.64, peg: 1, rot: -8, lean: 62 }, frame: [-50, -130, 620, 330], tall: [-75, -62, 370, 590] },
    { say: "Press the arms together and the loop winds a little tighter. It pushes back the whole time.", at: "l", set: { stage: 0.64, squeeze: 1, hold: 1, rot: 0, lean: 0 }, frame: [-70, -190, 370, 340], tall: [-60, -190, 330, 360] },
    { say: "A wire with no loop gets the same press. It stays shut.", at: "r", size: "l", set: { stage: 0.64, twin: 1, rot: 0, lean: 90 }, frame: [-60, -72, 640, 570], tall: [-430, -46, 476, 610] },
    { say: "The loop shares the bend among twelve white bands, so each bit of wire bends a little and springs back. The corner has only two, so it bends too far and stays.", at: "l", set: { stage: 0.64, twin: 1, share: 1, squeeze: 1, rot: 0, lean: 90 }, frame: [-54, -56, 214, 190], tall: [-103, -48, 150, 240] },
    { say: "A brass cap on the other arm catches the point. The loop keeps pushing the point into the side of the cap, so it can't slip out.", at: "r", set: { stage: 0.42, squeeze: 1, cut: 1, rot: 0, lean: 90 }, frame: [424, -78, 156, 168], tall: [-66, 374, 130, 210] },
    { say: "Push the point through cloth, tuck it under the cap, and it holds. The loop is a spring, and you have to press harder than it does to get the point out.", at: "tl", set: { rot: 6, lean: 50 }, frame: [96, -112, 540, 370], tall: [66, 122, 326, 440] },
  ],
  play: { say: "Press the arm in, then let go. Stop too soon and it springs open. Find the place where it stays.", at: "bl", set: { stage: 0.42, mine: 1, rot: -10, lean: 62 }, frame: [-50, -160, 650, 360], tall: [-70, -62, 420, 640] },
  handles: [{ key: "arm", min: 0, max: 1, label: "How far the arm is open", from: 8, value: (s) => kept(s.arm) ? "Shut. The point is inside the cap" : `${Math.round(27 * s.arm)} degrees open, and the loop is pushing back`, at: (s, env) => turn(shape(openness(s, env), 1).on(440), rad(env.tall ? s.lean : s.rot)) }],
  buttons: [{ name: "go", label: "Let go", from: 8, lasts: 1.6, says: (s) => kept(s.arm) ? "Nothing moves. The cap keeps the point" : "The arm springs wide open, trembles and stops" }],
  strip: [2, 3, 5, 6],
  draw(g, s, env) {
    const { look } = env, rot = env.tall ? s.lean : s.rot, a = rad(rot), open = openness(s, env), st = s.stage, wind = 1 - phase(st, 0.66, 0.94), S = shape(open, wind), by = (x, y, more = 0) => turn([x, y], -a - more);
    const slid = phase(st, 0.12, 0.42) * 1700, off = phase(st, 0.44, 0.64), color = look.blue;
    g.with({ rot: a }, () => {
      // two scraps of cloth hang on the moving arm, and slide off along it
      const mid = 261, in0 = IN[0] + slid, in1 = IN[1] + slid, through = in0 < 500, lie = (S.th ?? 0) - rad(rot * 0.8);
      if (slid < 1699) g.with({ at: S.on(mid + slid), rot: lie }, () => {
        cloth(g, look, REAR, { color: look.mint, stripe: null, weave: 5, cast: by(14, 18, lie) });
        cast(g, look, [FRONT], { by: by(9, 12, lie), on: look.mint }); cloth(g, look, FRONT, { gap: 46, weave: 5, dir: Math.PI / 2 });
      });
      if (through && slid < 1699) pucker(g, look, { on: S.on, from: in0, to: Math.min(in1, 511), thick: T });
      // the same marks on both wires run in along the arm and stop where the wire bends
      const run = (1 - phase(s.share, 0.5, 1)) * 620, marks = (n, whole) => (s.share > 0.5 ? range(n, (i) => whole / 2 + (i - (n - 1) / 2) * STEP + run) : undefined);
      // the same wire without a loop. After the press it stays almost shut
      if (s.twin > 0) {
        const k = phase(s.twin, 0.5, 0.92), y = lerp(env.tall ? 300 : 318, env.tall ? 81 : 98, phase(s.share, 0.4, 0.85)) + (1 - k) * 620, r = CORNER, th = rad(BENT), sw = Math.PI - th, bend = range(31, (i) => polar(r, -Math.PI / 2 - (sw * i) / 30, [0, y])), e = bend.at(-1), dir = [Math.cos(th), Math.sin(th)], ghost = [Math.cos(rad(27)), Math.sin(rad(27))], on = (d) => add(e, dir, d), was = env.tall ? 190 : 300, seen = 1 - phase(s.share, 0, 0.3);
        g.line([add(e, ghost, 40), add(e, ghost, was)], { stroke: look.soft, thick: 3, dash: [2, 13], cap: "round", alpha: phase(s.twin, 0.85, 1) * 0.8 * seen });
        if (!env.tall) g.with({ at: add(e, ghost, was + 32), rot: -a }, () => g.label("before", [0, 0], { size: 17, italic: true, serif: true, color: look.soft, alpha: phase(s.twin, 0.9, 1) * seen }));
        pinWire(g, look, { still: [[L + 18, y - r], [0, y - r]], coil: bend, on }, { a, color: look.steel, marks: marks(2, r * sw) });
      }
      // the back of the cap, the wire, then the front of the cap
      const away = [off * 620, -off * 130], inside = s.cut > 0;
      if (off < 1) g.with({ at: away, rot: off * 0.5 }, () => { cast(g, look, [capOut()], { by: by(9, 13, off * 0.5), on: "any" }); if (inside) g.poly(capOut(), { fill: g.linear([0, -48], [0, 48], [[0, mix(look.brass, look.plum, 0.78)], [1, mix(look.brass, look.plum, 0.5)]]), stroke: look.edge, width: 1.4 }); });
      pinWire(g, look, S, { a, color, hide: through ? [Math.min(in0, 475), in1] : undefined, marks: marks(12, LOOP) });
      if (off < 1) g.with({ at: away, rot: off * 0.5 }, () => {
        if (inside) { cast(g, look, [RIM], { by: by(3, 5), on: "any" }); cut(g, look, RIM, look.brass, { gap: 6 }); }
        if (s.cut < 1) g.with({ at: [260 * s.cut ** 1.5, 30 * s.cut - 10 * clamp(s.cut * 5)], rot: s.cut * 0.5 }, () => { if (inside) cast(g, look, [capOut()], { by: by(14, 20, s.cut * 0.5), on: "any" }); capFront(g, look, a); });
      });
      // the push on the point, as long as the loop is wound: 27 degrees shut, nothing when it stands open
      if (s.cut > 0) { const x = L - 13, len = 27 * (1 - open) * 1.05; g.arrow([x, 20 - len], [x, 20], { stroke: look.cream, thick: 5.5, head: 14, alpha: phase(s.cut, 0.75, 1) * phase(1 - open, 0.8, 1) }); }
      // the peg stands up inside the loop, and is lifted out toward us and away
      if (s.peg > 0) { const up = 1 - s.peg, lift = phase(up, 0, 0.3), go = phase(up, 0.12, 0.8), at = turn([-760 * go, -560 * go], -a), k = 1 + 0.4 * lift, disc = range(40, (i) => polar(16.5 * k, (i / 40) * 6.2832, at)); cast(g, look, [disc], { by: by(9 + 34 * lift, 13 + 44 * lift), on: "any" }); g.with({ at, rot: -a, scale: k }, () => rivet(g, look, [0, 0], 16.5, look.brass)); }
      if (s.hold > 0) {
        const far = (1 - phase(s.hold, 0.28, 0.6)) * 620, x = 236, p = S.on(x), n = perp(S.dir ?? [1, 0]); finger(g, look, { at: [x + 6, -32 - T / 2 - far], rot: 8, cast: [10, 14], on: "any" });
        g.with({ at: add(add(p, n, T / 2), [0, far]), scale: [-1, 1] }, () => finger(g, look, { rot: -172 - 27 * open, cast: [-10, 14], on: "any" })); // mirrored, so that it is lit from the left as well
      }
    });
  },
  notes: {
    answer: "The loop is the spring. When you shut the pin, the whole loop shares the bending, so every bit of wire bends only a little and can spring back. That push holds the point inside the cap. A sharp bend would take all the strain in one short corner, and the wire would stay bent.",
    meet: [["Clothespins and mousetraps", "Both use the same trick. A coil of wire is twisted a little tighter, and pushes back until you let it."], ["Bronze Age cloaks", "More than three thousand years ago, Greeks closed their clothes with a brooch called a fibula. It was a pin that bent around and caught its own point."], ["Punk", "In the 1970s, British punks wore safety pins as decoration. Johnny Rotten said the first ones were there to hold his torn clothes together."], ["Diapers", "Pins made for babies have an extra cover that locks over the cap, so that a small hand cannot press the arm free."]],
    number: ["$400", "What Walter Hunt was paid for his patent on the safety pin in 1849. He had bent it from a single piece of wire, to pay back a debt of 15 dollars."],
    wrong: ["The cap holds the pin shut by itself.", "It needs the loop. The loop keeps pushing the point into the side of the cap. Without that push, the point would slip out."],
    about: { name: "Safety pin", wiki: "https://en.wikipedia.org/wiki/Safety_pin" }, see: ["mechanics/spring", "objects/click-pen"],
  },
};
