import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, lerp, mod, part, polar, rad, range, smooth, smoother, turn as turned } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SPRING, TRAIN, circle, crossings, mainspring, onPlane, reach, rounded, screw, slab, springPath, springTurns, wheel } from "./parts.mjs";
import { walls } from "./_ratchet.mjs";

// Everything is counted in hours. The drum turns once in eight hours and has eight notches, so a notch is an hour, and so is an eighth of a turn of the post.
const STEP = TAU / 8, WALL = 107, RIM = 115, DEEP = 4.4, HOOK = rad(90), ALL = (springTurns(1) - springTurns(0)) * 8;
/** How many notches the outer end has passed once `n` hours are wound into a spring that began an hour short of full. It waits, then goes all at once. */
const passed = (n) => (n <= 0 ? 0 : Math.floor(n) + smoother(part(n % 1, 0.9, 0.98)));
/** The same, but late and slow: how far the view goes after it. */
const chased = (n) => (n < 1 ? 0 : Math.floor(n) - 1 + smoother(part(n % 1, 0.03, 0.42)));
// The weight swings on its pivot, and every swing either way winds in a quarter of an hour. ("sway" adds up the swings.)
const SWING = 1.15, swing = (t) => Math.sin((Math.PI * t) / SWING), sway = (t) => { const x = t / SWING, k = Math.floor(x + 0.5); return (2 * k + (k % 2 ? -1 : 1) * Math.sin(Math.PI * x)) / 2; };
const LAP = 3.8, wound = (s, t) => s.fill + s.loop * part(s.fill, 0.8, 1) * mod(t / LAP, 1) + s.tick * mod(sway(t) / 4, 2) + s.run * mod(sway(t) / 4, 8);
/** Where everything stands: the foot of the strip, the hours in the spring, the pull on the strip, and how far the drawing has been turned to follow. */
const stand = (s, t) => { const n = wound(s, t), gone = passed(n), back = -STEP * chased(n) * s.follow, limit = lerp(36.1, 24.1, s.weak), hours = limit - 1 + n - gone; return { back, foot: HOOK + STEP * (s.gone + gone) + back, x: mod(s.gone + gone, 1) * 45, hours, pull: n < 0 ? 0 : smooth(part(n % 1, 0.3, 0.9)) * (1 - part(n % 1, 0.92, 0.98)) }; };

// The wall of the drum, bitten eight times: a long slope the foot slides down, then a step that holds it
const BITE = [...range(22, (i) => [-20 + (i * 12) / 21, smooth(i / 21)]), ...range(6, (i) => [-7 + i * 0.8, 1]), ...range(9, (i) => [-2.3 + i * 0.1, Math.sqrt(1 - (i / 11) ** 2) * 0.32 + 0.68]), ...range(9, (i) => [-1.3 + (i * 1.3) / 8, 0.86 * (1 - i / 8) ** 0.92])];
const NOTCHED = range(8, (i) => [...BITE.map(([d, k]) => polar(WALL + DEEP * k, HOOK + i * STEP + rad(d))), ...range(24, (j) => polar(WALL, HOOK + i * STEP + rad(0.9 + j)))]).flat();
const OUTER = circle(RIM, 200), HAND = rad(190);
// The drum of a watch that is wound by hand has a hook on its wall instead
const HOOKED = [...range(13, (i) => polar(WALL - 7 * (1 - i / 12) ** 1.5, HAND + rad(i * 1.5))), ...range(170, (i) => polar(WALL, HAND + rad(20 + i * 2)))];
const ARC = 216, FOOT = 4;
/** The outline of the stiff strip, from its weld around to its foot and back. */
function strip(a, thick, open) {
  const lift = FOOT * (a.x < 25 ? clamp(a.x / 1.6) : 1 - part(a.x, 32.8, 44.4)), r = WALL - 0.15 - thick / 2, n = 200, out = [], inn = [], mid = [], psi = (i) => (i < 130 ? lerp(ARC, 7, i / 129) : lerp(7, -7.4, (i - 129) / (n - 130)));
  let at = polar(r, a.foot + rad(ARC)), b = a.foot + rad(ARC - 90), last = ARC; // walked along when it is out of the drum and free to open
  for (let i = 0; i < n; i++) {
    const p = psi(i), off = -lift * (1 - smooth(p / 42)) - 1.5 * a.pull * smooth(part(p, 4, 70)), toe = FOOT * smooth(part(-p, 0.1, 1.7)), end = part(-p, 5.6, 7.4), round = 1.8 * (1 - Math.sqrt(1 - end * end)), heel = 1.1 * smooth(part(-p, -6, 7));
    if (open < 0.001) { const q = a.foot + rad(p); mid.push(polar(r + off + heel / 2, q)); out.push(polar(r + off + thick / 2 + toe - round, q)); inn.push(polar(r + off - thick / 2 + heel + round, q)); continue; }
    const ds = r * rad(last - p), k = (1 - open * 0.62 * smooth(part(ARC - p, 14, 120))) / r; b -= k * ds; at = add(at, polar(ds, b)); last = p;
    const N = polar(1, b + Math.PI / 2); mid.push(add(at, N, heel / 2)); out.push(add(at, N, thick / 2 + toe - round)); inn.push(add(at, N, -thick / 2 + heel + round));
  }
  return { ring: [...inn, ...out.reverse()], mid };
}
/** The ribbon, taken in a little so that its last coil lies inside the strip. */
function ribbon(a, wind, thick, per) {
  const end = a.foot + rad(ARC - 13), path = springPath(wind, end, per), n = path.length, top = WALL - 0.15 - thick - 1.55 - 1.5 * a.pull;
  return path.map((p, i) => { const r = Math.hypot(...p), far = top - 4 * ((n - 1 - i) / per), k = -1.1 * Math.log(Math.exp(-r / 1.1 + far / 1.1) + 1) + far; return [(p[0] * k) / r, (p[1] * k) / r]; });
}
/** The last turn of the ribbon, drawn with a line around it that stays thin from close by. */
function lastTurn(w, look, at, pts, thin) {
  const side = (k) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / l) * k, p[1] + ((b[0] - a[0]) / l) * k]; });
  walls(w, look, [[...side(-1.45), ...side(1.45).reverse()]], { at, h: SPRING.high, color: look.blue, layer: at[2] + 25.9 });
  const top = [at[0], at[1], at[2] + SPRING.high];
  w.paint(top, () => onPlane(w, top, (g) => g.line(pts, { stroke: look.edge, thick: SPRING.thick + 2 * thin, cap: "butt" }).line(pts, { stroke: shade(look.blue, 0.16), thick: SPRING.thick, cap: "butt" }).line(pts, { stroke: shade(look.blue, 0.72), thick: SPRING.thick * 0.26, alpha: 0.75, cap: "butt" })), { layer: at[2] + 26 });
}
/** The pull, a line of light along the strip. It fades out at the heel, where the wall takes over. */
function light(w, look, pts, run, a, layer) {
  w.paint(pts[60], () => {
    const { g } = w, q = pts.map((p) => w.p(p)), n = q.length, fade = (c) => g.linear(q[n - 1], q[n - 30], [[0, alpha(c, 0)], [1, c]]), o = { cap: "butt", join: "bevel" }, gap = 46;
    for (const [k, c] of [[3.6, 0.08], [2, 0.16]]) g.line(q, { ...o, stroke: fade(look.wind), thick: 1.1 * k, alpha: c * a, blend: "screen" });
    const m = g.px < 0.06 ? 20 : 8; // up close a pulse fades in more steps
    for (let i = 0; i < m; i++) { const u = i / (m - 1), L = lerp(0.74, 0.1, u); g.line(q, { ...o, stroke: fade(shade(look.wind, 0.2 + u * 0.7)), thick: 1.1 * lerp(0.9, 0.5, u), dash: [gap * L, gap * (1 - L)], dashAt: gap * L * 0.5 - run, alpha: (2.7 / m) * a }); }
  }, { layer });
}
const page = (s, x, y) => turned([x, y], -rad(s.yaw));
// The other drum stands to one side of this one. While the view goes from one to the other they move close together, so that both are in the picture on the way.
const beside = (s) => polar(lerp(360, 256, 4 * s.hand * (1 - s.hand)) + 560 * (1 - smooth(part(s.hand, 0.1, 0.5))), rad(77)), between = (s) => polar(lerp(360, 256, 4 * s.hand * (1 - s.hand)) * s.hand, rad(77));
const view = (s) => { const v = { yaw: s.yaw, pitch: s.pitch }, b = between(s), o = space({ look: {} }, v).p([s.fx + b[0], s.fy + b[1], s.fz]); return { ...v, at: [-o[0], -o[1]] }; };
const aim = (p, s, z) => { const v = view(s), k = rad(s.yaw), e = rad(s.pitch), X = p[0] - v.at[0], Y = (v.at[1] - p[1] - z * Math.cos(e)) / Math.sin(e); return Math.atan2(-X * Math.sin(k) + Y * Math.cos(k), X * Math.cos(k) + Y * Math.sin(k)); };
const post = (s, t) => { const a = stand(s, t); return a.foot + rad(ARC - 13) + TAU * springTurns(a.hours / ALL); };
const PIVOT = polar(reach(TRAIN.barrel, TRAIN.center), rad(-175)), KEYZ = 45, WING = 47;
const TOP = polar(WALL, HOOK), near = { fx: TOP[0], fy: TOP[1], fz: 36 }, next = { fx: -TOP[1] * 0.70711, fy: TOP[1] * 0.70711, fz: 36 };

export default {
  ask: "Why can't you overwind a self-winding watch?",
  live: true, still: 2.4,
  opening: { yaw: 0, pitch: 90, fx: 0, fy: 0, fz: 40, fill: 0.5, gone: 0, loop: 0, tick: 0, run: 0, follow: 0, weak: 0, hand: 0, lid: 0, out: 0, open: 0, weight: 0, push: 0, hour: 0, key: 0, tell: 0 },
  frame: [-124, -124, 248, 248], tall: [-124, -124, 248, 260],
  title: { set: { yaw: 148, fill: 1, loop: 1, follow: 1, push: 1 }, frame: [-98, 5, 162, 108], tall: [-76, 10, 130, 122] },
  beats: [
    { say: "In a watch you wind by hand, the outer end of the spring is hooked to the drum. When the coils are packed tight, the key stops. Force it, and something can break.", at: "r", set: { yaw: 148, hand: 1, lid: 1 }, frame: [-86, -92, 214, 184], tall: [-94, -128, 220, 256] },
    { say: "Nobody feels that stop in a self-winding watch. A weight inside swings whenever you move, and each swing winds the spring a little more. It goes on all day, far more slowly than here.", at: "l", set: { yaw: 148, tick: 1, lid: 1, weight: 1 }, frame: [-147, -135, 498, 454], tall: [-63, -150, 304, 502] },
    { say: "So here the outer end isn't hooked. The ribbon ends in a thicker strip that springs wide open when it is free. Squeezed into the drum, it presses on the wall.", at: "bl", set: { yaw: 255, pitch: 50, out: 1, open: 1 }, frame: [-428, -146, 562, 268], tall: [-182, -320, 360, 440] },
    { say: "Eight shallow notches run down the wall. A small foot at the tip of the strip rests in one of them. The fuller the spring, the harder it pulls on that foot.", at: "bl", set: { ...near, yaw: 363, pitch: 64, fill: 0.68, push: 1 }, frame: [-26, -8, 48, 24], tall: [-9, -13, 31, 40] },
    { say: "When the spring is full, it pulls its own end loose.", size: "l", at: "tl", set: { ...near, yaw: 342, pitch: 64, push: 1, fill: 1, loop: 1, follow: 1 }, frame: [-107, -18, 132, 60], tall: [-97, -4, 112, 110] },
    { say: "The foot slides along the wall and drops into the next notch. The spring is an eighth of a turn looser now. That costs one hour of running, and the other 35 stay in.", at: "bl", set: { ...next, yaw: 297, pitch: 64, fill: 2, hour: 1 }, frame: [-107, -41, 132, 80], tall: [-97, -48, 112, 126] },
    { say: "The weight can swing all day. The spring fills, slips and fills again, and it never gets tight enough to break.", at: "r", set: { yaw: 335, fill: 2.1, run: 1, weight: 1, push: 1 }, frame: [-293, -181, 438, 378], tall: [-196, -213, 304, 502] },
  ],
  play: { say: "Turn the key to the left and try to get 37 hours into the spring. It slips before that. Then fit a weaker strip and find where it gives way.", at: "l", set: { yaw: 508, fill: -2.6, gone: 10, run: 0, weight: 0, push: 0, key: 1, tell: 1 }, frame: [-122, -148, 268, 288], tall: [-126, -150, 252, 296] },
  handles: [{
    keys: ["fill", "gone"], ranges: [[-4, 1], [0, 4000]], label: ["Turn of the key", null], from: 8,
    value: (s) => { const m = Math.round(stand(s, 0).hours * 60), lost = Math.max(0, Math.round(s.gone + passed(s.fill)) - 10); return `${Math.floor(m / 60)} hours and ${m % 60} minutes in the spring. The outer end has slipped ${lost} ${lost === 1 ? "notch" : "notches"}`; },
    at: (s) => space({ look: {} }, view(s)).p([...polar(WING, post(s, 0)), KEYZ + 8]),
    // the watch's own click lets the key go forward only
    drag: (p, s) => { const n = s.fill + Math.max(0, ((mod(aim(p, s, KEYZ + 8) - post(s, 0) + Math.PI, TAU) - Math.PI) * 8) / TAU), k = Math.max(0, Math.floor(n)); return { fill: n - k, gone: s.gone + k }; },
  }],
  buttons: [{ name: "weak", label: "Fit a weaker strip", from: 8, lasts: 1, set: { weak: 1, fill: -3 } }, { name: "stiff", label: "Fit the stiff strip", from: 8, lasts: 1, set: { weak: 0, fill: -3 } }],
  thumb: 5, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look, t } = env, w = space(g, view(s)), a = stand(s, t), thick = lerp(5.6, 3.4, s.weak), wind = a.hours / ALL, turn = post(s, t), out = smoother(part(s.out, 0, 0.7)), open = smoother(part(s.open, 0.45, 1)), z = 10 * (1 - out) + 150 * out * (1 - out), side = env.tall ? page(s, -46, 262) : page(s, -292, 0), here = [side[0] * out, side[1] * out];
    if (s.weight > 0.2) weight(w, look, s, t);
    if (s.hand > 0.004) byHand(w, look, s, t);
    drum(w, look, [0, 0], NOTCHED, a.back);
    const lid = smooth(s.lid), body = strip(a, thick, open), hue = mix(look.blue, look.wind, 0.42);
    if (lid < 0.995) {
      const o = { at: [...here, z], h: SPRING.high, color: hue, shine: 0, width: 2 };
      walls(w, look, [body.ring], { ...o, layer: z + 25.8 });
      const close = g.px < 0.25, per = close ? clamp(Math.round(24 / g.px), 80, 240) : clamp(Math.round(27 / g.px), 44, 90), all = ribbon(a, wind, thick, per), cut = close ? Math.round(per * 0.98) : 0;
      mainspring(w, look, { at: [...here, z], wind, path: cut ? all.slice(0, -cut) : all });
      if (cut) lastTurn(w, look, [...here, z], all.slice(-cut - 2), Math.min(0.55, 2.2 * g.px));
      slab(w, look, [body.ring], { ...o, sides: "in", layer: z + 26.2 });
      w.paint([...here, z + 26.2], () => onPlane(w, [...here, z + 26.2], (q = w.g) => { const m = body.mid, o = { thick: 0.6, alpha: 0.5, cap: "butt" }, c = shade(hue, 0.7); q.line(m.slice(0, 121), { ...o, stroke: c }).line(m.slice(120, 160), { ...o, stroke: q.linear(m[120], m[159], [[0, c], [1, alpha(c, 0)]]) }); }), { layer: z + 26.3 });
    }
    centre(w, look, [0, 0], turn);
    rim(w, look, [0, 0], NOTCHED, a.back);
    if (lid > 0.004) slab(w, look, LID, { at: [...page(s, 0, 380 * (1 - lid)), 40 + 420 * (1 - lid)], h: 4, angle: a.back, grooves: [104, 100, 38, 30], cast: 6 });
    if (s.push > 0.004) light(w, look, body.mid.slice(20, 158).map((p) => [...add(p, here), z + 26.6]), t * 26, s.push * (0.25 + 0.75 * a.pull), z + 26.4);
    if (s.push * a.pull > 0.02 && out < 0.2) { const k = s.push * a.pull * (1 - 5 * out), p = [...polar(WALL + 2, a.foot - rad(0.7)), 40.1]; w.paint(p, () => onPlane(w, p, (q = w.g) => q.circle([0, 0], 8, { fill: q.radial([0, 0], 8, [[0, alpha(look.wind, 0.9 * k)], [0.3, alpha(look.wind, 0.4 * k)], [1, alpha(look.wind, 0)]]), blend: "screen" })), { layer: 41 }); }
    if (s.hour > 0.004) hour(w, look, smooth(s.hour));
    if (s.key > 0.1) { const k = 1 - smoother(part(s.key, 0.15, 1)); key(w, look, page(s, 510 * k, 190 * k), turn, 60 * k); }
    if (s.tell > 0.02 && !env.thumb) tell(w, look, a, Math.round(s.gone + passed(s.fill)) - 10, smooth(part(s.tell, 0.5, 1)));
    w.done();
  },
  notes: {
    answer: "The outer end of the spring isn't hooked to its drum. It carries a stiff strip that presses on the wall and rests in a shallow notch. When the spring is full, it pulls harder than the strip can hold, and the end slips to the next notch. The weight goes on winding, but the spring never gets any tighter.",
    meet: [
      ["Self-winding watches", "Wind one by its crown and you never come to a stop. Once it is full you may hear a faint click. That is the end of the spring dropping into a notch."],
      ["Gas caps", "The cap on a car's fuel tank clicks once it is tight. A ratchet inside it slips, so you can't crush the seal."],
      ["Cordless drills", "The numbered collar sets how hard the clutch holds before it slips and rattles."],
      ["Fishing reels", "When a fish pulls too hard, the spool slips and lets out line. The line doesn't snap."],
    ],
    number: ["1 hour", "What one notch lets go in this watch. The drum turns once in eight hours and has eight notches, so each slip gives back an eighth of a turn. The other 35 hours stay in the spring."],
    wrong: ["A self-winding watch stops winding when it is full.", "The weight goes on swinging, and the post goes on turning. What gives way is the far end of the spring, which slips a notch each time the pull gets too strong."],
    about: { name: "Automatic watch", wiki: "https://en.wikipedia.org/wiki/Automatic_watch" }, see: ["watches/automatic-rotor", "watches/barrel", "watches/mainspring"],
  },
};
const LID = [circle(113, 120), circle(12, 40)], SQUARE = [rounded([[-10, -10], [10, -10], [10, 10], [-10, 10]], 2)], POST = [circle(SPRING.post, 80)];
/** The toothed foot of the drum, its dark floor and the inside of its wall. */
function drum(w, look, [x, y], ring, angle) {
  wheel(w, look, { at: [x, y, 0], teeth: 80, m: 3, spokes: 0, bore: 106, h: 9, angle, color: mix(look.brass, look.edge, 0.3), grooves: [] });
  slab(w, look, [ring], { at: [x, y, 3], h: 6.2, color: mix(look.brass, look.edge, 0.62), shine: 0.8, angle, light: false });
  w.paint([x, y, 9.3], () => onPlane(w, [x, y, 9.3], (g) => g.circle([0, 0], 112, { fill: g.radial([0, 0], 112, [[0, alpha(look.shadow, 0)], [0.8, alpha(look.shadow, 0)], [0.94, alpha(look.shadow, 0.5)], [1, alpha(look.shadow, 0.85)]]) })), { layer: 9.35 });
  walls(w, look, [OUTER, ring], { at: [x, y, 9], h: 31, sides: "in", angle, layer: 9.6 });
}
/** The top of the wall, over everything inside it. */
function rim(w, look, [x, y], ring, angle) { slab(w, look, [OUTER, ring], { at: [x, y, 9], h: 31, sides: "out", angle, grooves: [112.3, 113.7] }); }
/** The steel post in the middle, with its square end. */
function centre(w, look, [x, y], angle) { slab(w, look, POST, { at: [x, y, 9], h: 28, color: look.steel, shine: 0.7, angle, grooves: [22], layer: 36.1 }); slab(w, look, SQUARE, { at: [x, y, 37], h: 18, color: look.steel, angle, layer: 40.6 }); }
/** The other watch: a plain wall with a hook, a full spring, and a key that has come to its stop. */
function byHand(w, look, s, t) {
  const at = beside(s), k = mod(t, 2.6), try1 = smooth(part(k, 0.1, 0.5)) * (1 - smooth(part(k, 1.5, 1.8))), turn = rad(2.4) * try1, wind = lerp(0.72, 1, smooth(s.hand)), end = HAND - rad(4.6), per = 96;
  drum(w, look, at, HOOKED, 0);
  const path = springPath(wind, end, per).map((p, i, all) => { const b = (all.length - 1 - i) / per, r = Math.hypot(...p), q = r - 5.7 * (1 - smooth(part(b * 360, 3, 66))); return [(p[0] * q) / r, (p[1] * q) / r]; });
  const fold = [...range(13, (i) => add(polar(101.1, end), polar(2.8, end + Math.PI + (i / 12) * Math.PI))), polar(103.9, HAND - rad(0.9))];
  mainspring(w, look, { at: [...at, 10], wind, path: [...path, ...fold] });
  const p = end + TAU * springTurns(wind) + turn;
  centre(w, look, at, p); rim(w, look, at, HOOKED, 0); key(w, look, at, p, 0);
}
/** A winding key with two wings. The square of the post comes up through it. */
const BOW = [[...range(41, (i) => add([WING, 0], polar(19, rad(-142 + i * 7.1)))), [17, 8], ...range(9, (i) => polar(17, rad(35 + i * 13.75))), [-17, 8], ...range(41, (i) => add([-WING, 0], polar(19, rad(38 + i * 7.1)))), [-17, -8], ...range(9, (i) => polar(17, rad(215 + i * 13.75))), [17, -8]], circle(9, 40).map((p) => add(p, [WING, 0])), circle(9, 40).map((p) => add(p, [-WING, 0])), [[-10.5, 10.5], [10.5, 10.5], [10.5, -10.5], [-10.5, -10.5]]];
function key(w, look, [x, y], angle, up) { slab(w, look, BOW, { at: [x, y, KEYZ + up], h: 8, color: look.gold, angle, cast: 10 }); if (up < 1) slab(w, look, SQUARE, { at: [x, y, 53], h: 2.6, color: look.steel, angle }); }
/** The weight: half a disc with a heavy gold rim, hung on a ring of small steel balls. */
const HALF = [[...range(61, (i) => polar(262, rad(180 + i * 3))), ...range(25, (i) => polar(40, rad(i * 7.5)))], ...crossings(6, 66, 204, 26).slice(3)], HEAVY = [[...range(61, (i) => polar(263, rad(180 + i * 3))), ...range(61, (i) => polar(214, rad(360 - i * 3)))]];
function weight(w, look, s, t) {
  const z = -70, at = add(PIVOT, polar(620 * (1 - smoother(part(s.weight, 0.22, 1))), rad(172))), angle = rad(-s.yaw + 14 + 34 * swing(t));
  slab(w, look, HALF, { at: [...at, z], h: 8, color: look.nickel, shine: 0.6, angle });
  slab(w, look, HEAVY, { at: [...at, z + 8], h: 10, color: mix(look.gold, look.nickel, 0.08), angle });
  w.paint([...at, z + 9], () => onPlane(w, [...at, z + 9], (q = w.g) => {
    q.circle([0, 0], 31, { fill: look.steel, stroke: look.edge, width: 1 }).circle([0, 0], 26, { fill: look.shadow, stroke: look.edge, width: 1 });
    for (const i of range(7)) { const p = polar(20.4, angle / 2 + (i / 7) * TAU); q.circle(p, 5, { fill: q.radial([p[0] - 1.4, p[1] + 1.6], 6.4, [[0, shade(look.steel, 0.8)], [0.4, look.steel], [1, shade(look.steel, -0.6)]]) }); }
  }), { layer: z + 9 });
  screw(w, look, { at: [...at, z + 9], r: 15, h: 3, turn: 0.9 });
  w.paint([...at, z + 18], () => onPlane(w, [...at, z + 18], (q = w.g) => { for (const r of [258, 219]) q.arc([0, 0], r, angle + Math.PI, angle + TAU, { stroke: shade(look.gold, -0.42), width: 0.9, alpha: 0.6 }); }), { layer: z + 18.1 });
}
/** The two notches the foot went between, and what that is worth. */
function hour(w, look, k) {
  const at = (r, q) => w.p([...polar(r, q), 40]), a = HOOK + STEP, b = HOOK + 2 * STEP, R = 121, mid = (a + b) / 2;
  w.paint([0, 0, 41], (g = w.g) => g.with({ alpha: k }, () => {
    const o = { stroke: look.ink, thick: 0.45, cap: "butt" }; g.line(range(41, (i) => at(R, lerp(a, b, i / 40))), o).line([[at(R - 4.4, a), at(R + 3, a)], [at(R - 4.4, b), at(R + 3, b)]], o);
    const m = at(R + 7.6, mid), e = at(R + 7.6, mid + 0.01), f = at(R + 7.6, mid - 0.01); g.type("1 hour", m, 8.4, { italic: true, fill: look.ink, rot: Math.atan2(f[1] - e[1], f[0] - e[0]) });
  }), { layer: 60 });
}
/** What the key has put in, and what has stayed. */
function tell(w, look, a, lost, k) {
  const g = w.g, m = Math.round(a.hours * 60), [X, Y] = g.env.tall ? [122, -8] : [140, 0];
  w.paint([0, 0, 0], () => g.with({ alpha: k }, () => { g.type(`${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`, [X, Y - 126], 15, { anchor: "right", fill: look.ink }); g.type("in the spring", [X, Y - 112], 9, { anchor: "right", italic: true, fill: look.soft }); if (lost > 0) g.type(`${lost} h let go`, [X, Y - 100], 9, { anchor: "right", italic: true, fill: look.soft }); }), { layer: 90 });
}
