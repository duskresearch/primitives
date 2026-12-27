import { clamp, hash, lerp, part, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SANS } from "../../engine/draw.mjs";
import { space } from "../../engine/solid.mjs";
import { BALLS, G, POSES, athlete, ball, blend, body, faded, fly, mown, on, paint, shadowOf, spun } from "./parts.mjs";

// Seen from the side, in centimeters. Every kick leaves the grass at 10 meters a second, and only its angle changes.
const V = 1000, R = BALLS.soccer.r, SIDE = { yaw: 0, pitch: 10 }, REAL = 45, FAN = [15, 22.5, 30, 37.5, 52.5, 60, 67.5, 75], FLASH = [0.3, 0.6, 0.9, 1.2, 1.5], REACH = 0.3; // REACH: the box holds the first 0.3 seconds of the kick
const T = (a) => (2 * V * Math.sin(rad(a))) / G, far = (a) => (V * V * Math.sin(rad(2 * a))) / G;
/** Where the ball is after t seconds. pull: 0 without gravity, 1 with it. */
const at = (a, t, pull = 1) => { const u = pull >= 1 ? Math.min(t, T(a)) : t; return [V * Math.cos(rad(a)) * u, 0, R + V * Math.sin(rad(a)) * u - 0.5 * pull * G * u * u]; };

// The kicker plants one foot beside the ball. The other meets it at d = 0 and swings on behind it.
const COCK = { ...POSES.kick, lean: 2, side: 10, twist: -14, armL: [-24, 66, 22, 0], armR: [24, 26, 48, 10], legL: [22, 5, 18, 0], legR: [-46, 6, 78, 0] }, STRIKE = { ...POSES.kick, lean: -8, twist: 10, armL: [22, 70, 22, 5], armR: [-16, 36, 36, 0], legL: [0, 5, 10, 0], legR: [34, 4, 68, 0] };
const WATCH = { ...POSES.stand, nod: -10, look: 4, armL: [10, 14, 20, 0], armR: [6, 14, 24, 0], legL: [3, 5, 2, 0], legR: [-6, 5, 6, 0] };
/** d: seconds since the foot met the ball. After the kick she steps back and watches it go. */
const kicker = (d) => { const back = smooth(part(d, 0.32, 0.75)); return body(d < 0 ? blend(COCK, STRIKE, part(d, -0.13, 0) ** 1.4) : blend(blend(STRIKE, POSES.kick, 1 - (1 - part(d, 0, 0.16)) ** 1.5), WATCH, back), { at: [-8 - 40 * back, 28, 0], anchor: "footL", face: -3 }); };
const breeze = (a) => fly({ from: [0, 0, R], v: [V * Math.cos(rad(a)), 0, V * Math.sin(rad(a))] }), meters = (x) => (x / 100).toFixed(1), tiles = (a) => Math.round(100 * Math.sin(rad(2 * a)));

export default {
  ask: "What angle kicks a ball the farthest?",
  live: true, still: 0,
  opening: { d: 0.3, a: REAL, t: 0, pull: 1, line: 0, a2: 15, t2: 0, box: 0, b: 75, lo: 75, hi: 75, was: 0, fan: 0, fly: 0, guide: 0, names: 0 },
  frame: [-120, -190, 350, 238], tall: [-66, -270, 184, 318],
  title: { set: { fan: 1, fly: 1, t: 1.5 }, frame: [-90, -625, 1150, 705], tall: [-70, -600, 600, 900], at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.18, 1, 1] },
  beats: [
    { say: "A kick sends the ball off at 10 meters a second. (The air is left out here.)", at: "r", set: { t: 0.13 } },
    { say: "Left alone, it would go on in a straight line, the same distance in every tenth of a second.", at: "tl", room: [0, 0.03, 1, 1], set: { t: 0.9, pull: 0, line: 1 }, frame: [-110, -700, 900, 760], tall: [-60, -690, 730, 1130] },
    { say: "Gravity pulls it down from that line, by a little at first, then by more and more. That draws the curve.", at: "tl", room: [0, 0.03, 1, 1], set: { t: 0.9, line: 1 } },
    { say: "Kick it steeply and it stays up for two seconds. But it moves along slowly, and lands 5 meters away.", at: "r", set: { a: 75, t: 2 }, frame: [-120, -530, 700, 610], tall: [-66, -700, 612, 980] },
    { say: "Kick it low and it races along. But it is down in half a second, on the very same spot.", at: "bl", room: [0, 0, 1, 1], set: { a: 75, t: 2, a2: 15, t2: 0.6 }, frame: [-70, -205, 660, 400], tall: [-66, -640, 612, 940] },
    { say: "Draw the steep kick as a slanted line in a box. Its height is how fast the ball goes up, which buys time in the air. Its width is how fast it goes along the ground.", at: "l", set: { d: -0.13, a: 75, box: 1, names: 1 }, frame: [-125, -330, 330, 385], tall: [-120, -350, 280, 450] },
    { say: "The low kick was equally hard, so its line is equally long. Count the tiles in each box: height times width. Both make 50, so both balls land on the same spot.", at: "l", set: { d: -0.13, a: 75, b: 15, lo: 15, box: 1, names: 1 }, frame: [-120, -330, 450, 385], tall: [-110, -400, 420, 600] },
    { say: "The roomiest box is a square.\nThat is 45 degrees,\nand twice as far.", size: "l", at: "tr", room: [0, 0.03, 1, 1], set: { d: 0.8, a: 45, b: 45, lo: 15, t: 1.5, box: 1, was: 1 }, frame: [-100, -520, 1190, 640], tall: [-88, -560, 620, 850] },
    { say: "Tip the kick lower and it loses time in the air. Tip it higher and it loses speed along the ground. Either way, it lands short.", at: "bl", room: [0, 0, 1, 1], set: { d: 0.8, a: 45, b: 45, t: 1.5, fan: 1, fly: 7, was: 1 }, frame: [425, -245, 670, 420], tall: [450, -640, 610, 940] },
  ],
  play: { say: "Swing the corner of the box, then kick. With no air, every kick has a pale twin that lands on the same spot, except one. Find it.", at: "tr", room: [0, 0.03, 1, 1], set: { d: -0.13, a: 62, b: 62, lo: 6, hi: 84, t: 0, fan: 0, fly: 0, was: 0, box: 1, guide: 1 }, frame: [-130, -560, 1230, 680], tall: [-105, -760, 1165, 1500] },
  buttons: [{ name: "kick", label: "Kick with no air", from: 10, lasts: 2.4, says: (s) => `The ball lands ${meters(far(s.a))} meters away` }, { name: "wind", label: "Kick through air", from: 10, lasts: 2.4, says: (s) => `Air holds the ball back, and it lands ${meters(breeze(s.a).end.p[0])} meters away, short of the dashed curve` }],
  handles: [{ key: "a", min: 6, max: 84, label: "Angle of the kick, in degrees", from: 10, value: (s) => `${Math.round(s.a)} degrees, ${tiles(s.a)} tiles. The ball lands ${meters(far(s.a))} meters away, ${Math.abs(s.a - 45) < 0.6 ? "and no other kick reaches that spot" : `and so does a kick at ${Math.round(90 - s.a)} degrees`}`, at: (s) => side([REACH * V * Math.cos(rad(s.a)), 0, R + REACH * V * Math.sin(rad(s.a))]), drag: (p) => { const o = side([0, 0, R]), a = (Math.atan2(-(p[1] - o[1]) / Math.cos(rad(SIDE.pitch)), p[0] - o[0]) * 180) / Math.PI; return Math.abs(a - 45) < 1.6 ? 45 : a; } }],
  draw(g, s, env) {
    const { look, view, px } = env, w = space(g, SIDE), P = w.p, kick = env.since.kick ?? Infinity, wind = env.since.wind ?? Infinity, run = Math.min(kick, wind), going = env.hands && run < 60, d = going ? run - 0.13 : s.d;
    pitch(g, look, w, view, px);
    // where every kick lands, whatever its angle: the painted meters. Then the player, behind the ball
    const who = kicker(d), axis = on(w, [0, 1, 0]), turned = (t) => spun(axis, -t * 5.5);
    shadowOf(g, look, P, who, { strength: 0.32 }); athlete(w, look, who, { top: "chalk", bottom: "coal", band: "clay", shoe: "clay", sock: "chalk", hair: "tail" }); w.done();
    const shade0 = (p, k = 1) => { const q = P([p[0], p[1], 0]), h = clamp(1 - p[2] / 700, 0.25, 1); g.ellipse([q[0] + 3, q[1] + 1], R * (1.1 + 0.5 * (1 - h)), R * 0.3, { fill: look.shadow, alpha: 0.5 * h * k }); };
    const put = (p, t, ghost = 0, a = 1) => { ball(g, look, { at: P(p), r: R, turn: turned(t), ghost, alpha: a }); };
    const curve = (a, t0, t1, pull = 1) => range(61, (i) => P(at(a, lerp(t0, t1, i / 60), pull)));
    const thin = Math.max(2.2, 2 * px); // no line gets thinner than two pixels

    // the two kicks from before stay behind as pale lines
    if (s.was > 0.004) { const k = s.was, a = 0.5 * (1 - part(s.fan, 0.8, 1)); for (const q of [15, 75]) { g.line(curve(q, 0, T(q) * k), { stroke: look.chalk, thick: thin, alpha: a }); if (s.fan < 0.004) { shade0(at(q, T(q) * k), 0.6); put(at(q, T(q) * k), T(q) * k, 0.5); } } }

    // the fan: the same kick at eight other angles, folding out of the middle one
    if (s.fan > 0.004) { const open = Math.min(1, s.fan * 6), grown = clamp(s.fly);
      const list = FAN.map((a) => lerp(REAL, a, smooth(s.fan)));
      for (const a of list) g.line(curve(a, 0, T(a) * grown), { stroke: look.chalk, thick: thin, alpha: 0.5 * open });
      g.line(curve(REAL, 0, T(REAL) * grown), { stroke: look.clay, thick: thin * 2.1, alpha: open });
      for (const a of [...list, REAL]) shade0(at(a, FLASH[4] * s.fly), (a === REAL ? 1 : 0.6) * open);
      for (let k = FLASH.length - 1; k >= 0; k--) for (const a of [...list, REAL]) if (!k || FLASH[k - 1] * s.fly < T(a)) put(at(a, FLASH[k] * s.fly), FLASH[k] * s.fly, a === REAL ? 0 : 0.12, open);
      if (s.fly > 5) { const a = part(s.fly, 5, 7); for (const [q, text] of [[15, "15° or 75°"], [30, "30° or 60°"], [45, "45°"]]) g.label(text, P([far(q), -430, 0]), { size: q === 45 ? 20 : 15, alpha: a, color: look.ink, bold: q === 45 }); }
    }
    if (s.guide > 0.01) aim(g, look, s, P, curve, thin);

    const told = 1 - part(s.fan, 0, 0.2), hid = 1 - part(s.box, 0.5, 1), lead = []; // the balls that fly in front of the boxes
    // the kick being told, and where it was every tenth of a second
    const one = (a, t, pull, main) => {
      const end = pull >= 1 ? Math.min(t, T(a)) : t; if (end < 0.004) return;
      const best = main ? s.was : 0; g.line(curve(a, 0, end, pull), { stroke: mix(look.chalk, look.clay, best), thick: thin * (1 + 1.1 * best), alpha: (0.75 + 0.25 * best) * told });
      if (main && s.line > 0.01) { g.line([P(at(a, 0, 0)), P(at(a, end, 0))], { stroke: look.chalk, thick: thin * 0.8, dash: [16, 13], alpha: 0.8 * s.line });
        for (let k = 1; k / 10 <= end + 1e-6; k++) { const hi = P(at(a, k / 10, 0)), lo = P(at(a, k / 10, pull)), fall = lo[1] - hi[1]; g.circle(hi, 4.5, { fill: look.chalk, alpha: s.line }); if (fall > 3) g.line([hi, [lo[0], Math.max(hi[1], lo[1] - R)]], { stroke: look.clay, thick: 5, cap: "butt", alpha: s.line }); if (fall > 40) { const y = lo[1] - R - 2, z = 13; g.poly([[lo[0] - z * 0.75, y - z * 1.2], [lo[0] + z * 0.75, y - z * 1.2], [lo[0], y]], { fill: look.clay, alpha: s.line * clamp((fall - 40) / 25) }); } } }
      const n = Math.floor(end * 10 + 1e-6); for (let k = 1; k <= n; k++) if (end - k / 10 > 0.004) put(at(a, k / 10, pull), k / 10, 0.42, told * (k < 4 ? hid : 1));
      shade0(at(a, end, pull), told); if (main) lead.push([at(a, 0), 0, 0.42, told]); lead.push([at(a, end, pull), end, 0, told]);
    };
    if (told > 0.004 && !going) { if (s.t2 > 0.004) one(s.a2, s.t2, 1, false); one(s.a, s.t, s.pull, true); }
    if (s.t < 0.004 && !going) { shade0(at(s.a, 0)); lead.push([at(s.a, 0), 0, 0]); }
    if (going) { // let it go, through nothing or through real air
      const real = wind < kick, f = real ? breeze(s.a) : { T: T(s.a), at: (t) => at(s.a, t) }, t = clamp(d, 0, f.T), n = Math.floor(t * 10 + 1e-6);
      g.line(range(61, (i) => P(f.at((t * i) / 60))), { stroke: look.chalk, thick: thin * 1.5 });
      for (let k = 4; k <= n; k++) if (t - k / 10 > 0.004) put(f.at(k / 10), k / 10, 0.42);
      shade0(f.at(t)); if (t > 0.004) lead.push([at(s.a, 0), 0, 0.42]); lead.push([f.at(t), t, 0]);
      if (t >= f.T) g.label(`${meters(f.at(f.T)[0])} m`, P(env.tall ? [Math.min(f.at(f.T)[0], 975), -470, 0] : [f.at(f.T)[0] + 24, 0, 34]), { anchor: env.tall ? "middle" : "start", size: 20, bold: true, alpha: clamp((d - f.T) / 0.2) });
    }
    // the boxes stand in front of the flights, and the ball in front of them
    if (s.box > 0.01) { const up = smooth(s.box), two = !s.guide && Math.abs(s.a - s.b) > 0.3; g.line(range(41, (i) => { const a = rad(lerp(s.lo, s.hi, i / 40)); return P([REACH * V * Math.cos(a), 0, R + REACH * V * Math.sin(a) * up]); }), { stroke: look.chalk, thick: thin * 0.8, dash: [7, 8], alpha: 0.75 * clamp(up * 3) });
      for (const a of two ? [s.b, s.a] : [s.a]) cast(g, look, P, a, up); if (two) box(g, look, P, s.b, up, mix(look.air, look.ground, 0.2), part(Math.abs(s.a - s.b), 14, 30)); box(g, look, P, s.a, up, look.clay, 1); if (two) line(g, look, P, s.b, up); line(g, look, P, s.a, up); }
    for (const [p, t, ghost, a] of lead) put(p, t, ghost, a);
    if (s.names > 0.01) { const e = REACH * V, a = s.names; g.label("how fast up", P([e * Math.cos(rad(s.a)) + 11, 0, R + e * Math.sin(rad(s.a)) * 0.62]), { anchor: "start", size: 17, alpha: a }).label("how fast along", P([e * Math.cos(rad(s.a)) * 0.5, 0, R + e * Math.sin(rad(s.a)) + 4 + 13 * px]), { size: 17, alpha: a }); }
  },
  notes: {
    answer: "Without air, 45 degrees. A steep kick gives the ball plenty of time in the air but little speed along the ground. A low kick does the opposite. Distance is one multiplied by the other, and that is largest when the kick is split evenly between up and along, at 45 degrees. Physics calls anything thrown or kicked a projectile.",
    meet: [["Galileo, 1638", "He showed that a thrown thing follows a parabola, and proved what gunners already knew: 45 degrees goes farthest. He also found that angles equally far above and below 45 land on the same spot."], ["The shot put", "The best throwers let go at less than 40 degrees. The shot starts above the ground, and an arm can push it harder at a lower angle."], ["The long jump", "Jumpers take off at only about 20 degrees. Nobody can turn a full sprint into a steeper leap without losing much of the speed."], ["A garden hose", "Point the water halfway up to reach the far flower bed. Each drop is a small thrown ball."]],
    number: ["45°", "The angle that goes farthest from level ground with no air. A few degrees either way costs very little: at 40 or 50 degrees the ball still gets 98 percent as far."],
    wrong: ["45 degrees is the best angle for every throw.", "Only without air, and only when the ball lands as high as it started. Air holds back a fast ball most, so for a soccer ball kicked at 110 kilometers an hour, with no spin, the best angle is nearer 40."],
    about: { name: "Projectile motion", wiki: "https://en.wikipedia.org/wiki/Projectile_motion" }, see: ["motion/free-fall", "spaceflight/orbit", "sports/magnus-effect"],
  },
};
const side = space({ px: 1, look: {} }, SIDE).p;
/** The ground: a strip of mown grass whose stripes are one meter wide, with the meters painted on it. */
function pitch(g, look, w, [x0, y0, x1, y1], px) {
  const top = w.p([0, 250, 0])[1], strip = [[x0 - 5, top], [x1 + 5, top], [x1 + 5, y1 + 5], [x0 - 5, y1 + 5]]; if (top > y1) return;
  const gap = Math.max(3.2, 3 * px), n0 = Math.floor(x0 / gap) - 1, n1 = Math.ceil(x1 / gap) + 1, tufts = [[], []];
  for (let i = n0; i <= n1 && i - n0 < 700; i++) { const x = (i + hash(i, 1) * 0.8) * gap, h = (6 + 7 * hash(i, 2)) * Math.min(1, 5.5 / gap + 0.2), l = (hash(i, 3) - 0.4) * h * 0.8; tufts[i & 1].push([[x - 1.1, top + 2], [x + l * 0.3 - 0.4, top - h * 0.6], [x + l, top - h], [x + l * 0.4 + 0.5, top - h * 0.5], [x + 1.1, top + 2]]); }
  const base = shade(look.turf, -0.06), lit = shade(look.turf, 0.16); g.poly(tufts[0], { fill: base }).poly(tufts[1], { fill: lit });
  g.with({ clip: strip }, () => { g.poly(strip, { fill: base }); mown(g, { ...look, turf: lit }, w, { wide: 100 }); paint(g, look, w.p, [[x0 - 20, 205], [x1 + 20, 205]], { wide: 12, alpha: 0.9 });
    g.rect(x0 - 5, top, x1 - x0 + 10, y1 - top + 5, { fill: g.linear([0, top], [0, top + 160], [[0, alpha(look.shadow, 0)], [1, alpha(look.shadow, 0.28)]]) });
    const near = [[], []]; for (let j = 1; top + 14 + j * 19 < y1 + 12 && j < 60; j++) for (let i = Math.floor(x0 / 54); i * 54 < x1 && i < 40; i++) { const n = i * 61 + j * 977 + 5000; if (hash(n, 1) < 0.42) continue; const x = (i + hash(n, 2)) * 54, y = top + 14 + (j + hash(n, 3) * 0.8) * 19; for (const k of [-1, 0, 1]) { const l = k * 2.6 + (hash(n, 4 + k) - 0.5) * 2, h = 6 + 4 * hash(n, 8 + k); near[(i + j) & 1].push([[x + k - 0.8, y], [x + k + l, y - h], [x + k + 0.8, y]]); } }
    near.forEach((q, i) => { for (let n = 0; n < q.length; n += 60) g.poly(q.slice(n, n + 60), { fill: i ? shade(lit, 0.1) : shade(look.ground, -0.3), alpha: 0.5 }); });
    for (let k = Math.max(1, Math.ceil(x0 / 100)); k * 100 < x1 && k < 11; k++) { const q = w.p([k * 100, -190, 0]), whole = clamp(Math.min(x1 - q[0], q[0] - x0) / 14 - (k > 9 ? 2.8 : 1.6)); g.with({ at: q, scale: [1, 0.74] }, () => g.type(String(k), [0, 0], 56, { font: SANS, weight: 700, anchor: "middle", fill: look.chalk, alpha: whole * lerp(0.32, 0.6, clamp((px - 0.4) / 0.4)) })); } });
}
/** The box around a kick: as high as its speed up, as wide as its speed along. It is laid with tiles of one size, so tiles count the room inside. up: how far it has risen out of the grass. */
function box(g, look, P, a, up, color, count) {
  const L = REACH * V, x = L * Math.cos(rad(a)), z = L * Math.sin(rad(a)) * up, tile = (L * Math.SQRT1_2) / 10, at = (u, v) => P([u, 0, R + v]), c = [at(0, 0), at(x, 0), at(x, z), at(0, z)]; if (z < 0.5) return;
  g.poly(c, { fill: color });
  g.with({ clip: c }, () => {
    const some = [[], []], grid = []; for (let i = 0; i * tile < x; i++) { grid.push([at(i * tile, 0), at(i * tile, z)]); for (let j = 0; j * tile < z; j++) { const h = hash(i * 31 + j, 5); if (h < 0.3 || h > 0.72) some[h < 0.3 ? 0 : 1].push([at(i * tile, j * tile), at((i + 1) * tile, j * tile), at((i + 1) * tile, (j + 1) * tile), at(i * tile, (j + 1) * tile)]); } }
    for (let j = 0; j * tile < z; j++) grid.push([at(0, j * tile), at(x, j * tile)]);
    g.poly(some[0], { fill: shade(color, -0.07) }).poly(some[1], { fill: shade(color, 0.07) }).with({ at: [0.9, 0.9] }, () => g.line(grid, { stroke: shade(color, 0.3), thick: 0.8, alpha: 0.55 })).line(grid, { stroke: look.edge, thick: 1.3, alpha: 0.5 });
  });
  g.poly(c, { stroke: look.chalk, width: 2, join: "miter" });
  const n = String(tiles(a)), size = Math.min(34, x * 0.42, z * 0.5), top = smooth(part(a, 66, 71)); if (up > 0.9 && count > 0) g.type(n, at(lerp(x - 8, 8 + g.measure(n, size, { weight: 600 }), top), lerp(Math.min(17, z * 0.22), z - size * 0.9, top)), size, { fill: look.edge, anchor: "end", weight: 600, alpha: count * part(up, 0.9, 1) }); // how many tiles there are
}
/** The shadow of a box, thrown back across the grass. */
function cast(g, look, P, a, up) { const x = REACH * V * Math.cos(rad(a)), z = REACH * V * Math.sin(rad(a)) * up; g.poly([P([0, 62, 0]), P([x, 62, 0]), P([x + 0.62 * z, 62 + 0.3 * z, 0]), P([0.62 * z, 62 + 0.3 * z, 0])], { fill: look.shadow, alpha: 0.3 }); }
/** The slanted line in the box: the kick itself, always equally long. */
function line(g, look, P, a, up) {
  const x = REACH * V * Math.cos(rad(a)), z = REACH * V * Math.sin(rad(a)) * up, L = Math.hypot(x, z), u = [x / L, z / L], q = (f, n) => P([x + u[0] * f - u[1] * n, 0, R + z + u[1] * f + u[0] * n]);
  g.line([P([0, 0, R]), q(-12, 0)], { stroke: look.edge, thick: 6.4, cap: "butt", alpha: 0.5 }).poly([q(2, 0), q(-18, 9.5), q(-18, -9.5)], { stroke: look.edge, width: 1.6, alpha: 0.5 }).line([P([0, 0, R]), q(-12, 0)], { stroke: look.chalk, thick: 4.6, cap: "butt" }).poly([q(2, 0), q(-18, 9.5), q(-18, -9.5)], { fill: look.chalk });
}
/** For the reader's kick: the curve it will take, and the other angle that lands on the same spot. */
function aim(g, look, s, P, curve, thin) {
  const b = 90 - s.a; g.line(curve(b, 0, T(b)), { stroke: faded(look, 0.5).chalk, thick: thin, dash: [15, 12], alpha: s.guide }).line(curve(s.a, 0, T(s.a)), { stroke: look.chalk, thick: thin, dash: [15, 12], alpha: s.guide });
  const only = 1 - clamp((Math.abs(s.a - 45) - 0.4) / 0.8), out = REACH * V + 30 * g.px; g.ellipse(P([far(s.a), 0, 0]), R * 1.5, R * 0.42, { stroke: look.clay, width: 2.4, alpha: s.guide });
  g.label(`${Math.round(s.a)}°`, P([out * Math.cos(rad(s.a)) + 4 * g.px, 0, R + out * Math.sin(rad(s.a))]), { size: 20, bold: true, alpha: s.guide }); if (g.env.hands) g.label("no twin", P(g.env.tall ? [far(s.a) + 50, 0, 190] : [far(s.a) + 24, 0, 66]), { anchor: g.env.tall ? "end" : "start", size: 18, bold: true, alpha: only * s.guide });
}
