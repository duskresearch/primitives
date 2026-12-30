// Two tennis shots that land on the same spot at the same speed and angle: one flat, one with topspin.
// The bounce is the shared bounce(): the clay drags on whatever part of the ball slides over it. The topspin shot is flown backward through real air to the racket.
import LOOK from "./look.mjs";
import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, hash, lerp, part, polar, range, smooth, sub } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { BALLS, G, ball, bounce, fly, net, on, paint, push, racket, spun, trail } from "./parts.mjs";

const R = BALLS.tennis.r, VX = 1500, VZ = -850, FLASH = 0.008, TOP = 4000, rad4 = (rpm) => (rpm * TAU) / 60, kmh = (v) => `${Math.round(v * 0.036)} km/h`, court = mix(LOOK.clay, LOOK.ground, 0.4);
// the topspin shot, from the landing back to the racket
const BACK = fly({ kind: "tennis", from: [0, 0, R], v: [VX, 0, VZ], spin: [0, rad4(TOP), 0], dt: -1 / 480, until: (p, v) => v[2] > 0 && p[2] < 112 }).pts.reverse(), T0 = BACK[0].t, HIT = BACK[0].p, NET = HIT[0] + 1189, LINE = HIT[0] + 2377;
const came = (t) => { const i = clamp((t - T0) * 480, 0, BACK.length - 1.0001), n = Math.floor(i); return [0, 1, 2].map((k) => lerp(BACK[n].p[k], BACK[n + 1].p[k], clamp(i - n))); };
const LONG = fly({ kind: "tennis", from: HIT, v: BACK[0].v }); // the same hit with no spin
/** Where a ball with this spin is, t seconds after it lands. */
const where = (t, rpm) => { if (t <= 0) return came(t); const { v } = bounce([VX, 0, VZ], [0, rad4(rpm), 0]); return [v[0] * t, 0, R + v[2] * t - (G * t * t) / 2]; };
const leaves = (rpm) => bounce([VX, 0, VZ], [0, rad4(rpm), 0]).v[0], slips = (rpm) => VX - rad4(rpm) * R;
const turned = (w, t, rpm) => spun(on(w, [0, 1, 0]), t < 0 ? rad4(rpm) * t : bounce([VX, 0, VZ], [0, rad4(rpm), 0]).spin[1] * t, spun([0, 1, 0], 0.5));

// The racket stands 19 meters from the landing. So the camera can walk over to it, it is drawn close to the first landing, and then the whole court comes up under it from below the page (w: 1).
const PALE = -0.11, SHOT = [190, 0, 130];
const OPEN = { yaw: -8, pitch: 9 }, RACK = { yaw: 52, pitch: 10 }, WIDE = { yaw: -30, pitch: 25 }, UPRIGHT = { yaw: -64, pitch: 34 }, SIDE = { yaw: -36, pitch: 16 };
const flat2 = (v, p) => space({ px: 1, look: LOOK }, v).p(p), here = (v) => sub(flat2(RACK, SHOT), flat2(v, HIT)); // where the page has to put the court so that its racket stays in one place while the camera swings around it
const COURT = here(WIDE), COURT_TALL = here(UPRIGHT), moved = ([x, y, w, h], c) => [x + c[0], y + c[1], w, h];
// stand and side turn the camera on a phone only, so that the long flight fits an upright page
const view = (s, env) => (env?.tall ? { yaw: s.yaw + s.stand * (UPRIGHT.yaw - WIDE.yaw) + s.side * (SIDE.yaw - OPEN.yaw), pitch: s.pitch + s.stand * (UPRIGHT.pitch - WIDE.pitch) + s.side * (SIDE.pitch - OPEN.pitch) } : { yaw: s.yaw, pitch: s.pitch });
/** A frame w by h with the space point p at x, y of the way across it. */
const see = (v, p, w, h, x = 0.5, y = 0.5) => { const q = space({ px: 1, look: LOOK }, v).p(p); return [q[0] - w * x, q[1] - h * y, w, h]; };
const start = (env) => (env?.tall ? -0.024 : -0.032), RING = 2.05 * R, named = (rpm) => (Math.abs(rpm) < 60 ? "no spin" : `${(Math.round(Math.abs(rpm) / 100) * 100).toLocaleString("en-US")} turns a minute of ${rpm > 0 ? "topspin" : "backspin"}`), dial = (rpm) => ((-90 + (rpm / 6000) * 200) * Math.PI) / 180;

export default {
  ask: "Why does a tennis ball with topspin shoot off the court so fast?",
  opening: { ...OPEN, stand: 0, side: 0, w: 0, half: 15, t: -0.05, rpm: 0, all: -1, pale: 0, arrows: 0, b: T0, spin: TOP, speeds: 0, ring: 0, brush: 0, arrowsB: 0 },
  frame: see(OPEN, [0, 0, 16], 140, 62), tall: see(OPEN, [0, 0, 20], 84, 110),
  title: { set: { t: 0, rpm: TOP, all: 0.045, side: 1 }, frame: see(OPEN, [1, 0, 4.7], 46, 27), tall: see(SIDE, [-1, 0, 8], 31, 40), at: "bl" },
  beats: [
    { say: "Hit flat, a tennis ball comes in with no spin. The pale balls show where it was, every 8 thousandths of a second.", set: { t: -0.012, all: -0.02, side: 1 }, frame: see(OPEN, [-21, 0, 13.5], 92, 44), tall: see(SIDE, [-27, 0, 12], 58, 78), at: "bl" },
    { say: "When it lands, every part of it is still moving forward, the underside too. So it skids and throws clay ahead of it, and the clay rubs back.", set: { t: 0, arrows: 1 }, frame: see(OPEN, [3.2, 0, 1.6], 22, 14.5), tall: see(OPEN, [3.4, 0, 1.4], 16.5, 18), at: "tr" },
    { say: "That rubbing takes more than a third of its speed. It climbs away slowly, and the pale balls bunch up.", set: { t: 0.0575, speeds: 1, side: 1 }, frame: see(OPEN, [1, 0, 16.5], 114, 52), tall: see(SIDE, [8, 0, 9], 82, 98), at: "br" },
    { say: "Now the racket brushes\nup the back of the ball.", size: "l", set: { ...RACK, t: 0.0575, brush: 1 }, frame: see(RACK, [SHOT[0], -10, SHOT[2] - 8], 98, 64), tall: see(RACK, [SHOT[0], -8, SHOT[2] - 8], 73, 88, 0.56, 0.45), at: "l" },
    { say: "The ball flies off turning forward. That is topspin. It bends the path down, so a hard shot drops inside the line. The faint path, with no spin, lands too long. The balls are drawn big here.", set: { ...WIDE, stand: 1, w: 1, half: 411, t: PALE, b: -0.3 }, frame: moved(see(WIDE, [-560, 0, 30], 2500, 1150), COURT), tall: moved(see(UPRIGHT, [-560, 0, 60], 1560, 2100), COURT_TALL), at: "tl" },
    { say: "The ball flies forward while the spin carries its underside backward. The two nearly cancel, so the underside almost stands still on the clay.", set: { w: 1, t: PALE, b: 0, arrowsB: 1 }, frame: moved(see(OPEN, [5.6, 0, 1.6], 25, 16), COURT), tall: moved(see(OPEN, [5.4, 0, 1.4], 20.5, 22), COURT_TALL), at: "tr" },
    { say: "The pale ball landed at the same speed and angle, with no spin. The other lands like a wheel that is already rolling. Almost nothing skids, so almost nothing slows it.", set: { w: 1, t: 0.0575, pale: 1, b: 0.041, speeds: 1, side: 1 }, frame: moved(see(OPEN, [4, 0, 16.5], 124, 54), COURT), tall: moved(see(SIDE, [13, 0, 14], 92, 104), COURT_TALL), at: "bl" },
  ],
  play: { say: "Drag the grip around the ball to spin it either way. Find the spin that sends it off faster than it came.", set: { w: 1, t: 0.0575, pale: 1, b: 0.041, speeds: 1, side: 1, ring: 1, arrowsB: 0 }, frame: moved(see(OPEN, [7, 0, 18], 138, 60), COURT), tall: moved(see(SIDE, [12, 0, 15], 96, 108), COURT_TALL), at: "bl" },
  handles: [{ key: "spin", min: -3000, max: 6000, label: "Spin, in turns a minute. Topspin is positive and backspin is negative", from: 8, value: (s) => `${named(s.spin)}. The ball comes in at ${Math.round(VX * 0.036)} kilometers an hour and leaves at ${Math.round(leaves(s.spin) * 0.036)}`, at: (s, env) => polar(RING, dial(s.spin), add(flat2(view(s, env), where(start(env), 0)), env?.tall ? COURT_TALL : COURT)) }],
  draw(g, s, env) {
    const { look } = env, px = g.px, eye = view(s, env), hit = here(eye), at = !(s.w > 0) ? [0, 0] : s.b <= -0.3 ? [hit[0], hit[1] + 45 * (1 - smooth(clamp(s.w / 0.25)))] : env.tall ? COURT_TALL : COURT, w = space(g, { ...eye, at }), side = s.w > 0 && s.b > -0.3 ? w : space(g, { ...eye, at: hit }), [x0, , x1] = env.view, k = Math.cos((eye.yaw * Math.PI) / 180);
    const wide = clamp((s.half - 15) / 396), H = 15 * (411 / 15) ** wide, big = 9 ** wide, BED = env.tall ? 50 : 3.9; // the court widens, and the ball grows, in step with a camera that pulls back
    // a ball stays on the clay until the line has left the page. On its way in to the second landing it keeps its place on the screen while the camera follows it down
    const late = (t, T) => (t > 0 && t < T ? T * part(t / T, 0.35, 1) : t), tA = late(s.t, 0.0575), tB = s.b > -0.3 && s.b < 0 ? (-0.3 * (0.01 ** (1 + s.b / 0.3) - 0.01)) / 0.99 : late(s.b, 0.041);
    // the court, cut like a cake: red brick dust, a dark layer of clinker, and broken stone
    for (const [z, h, c] of [[-4.4 - BED, BED, mix(look.steel, look.coal, 0.35)], [-4.4, 3.2, shade(look.coal, 0.08)], [-1.2, 1.2, court]]) w.box({ at: [-400, 0, z], size: [3700, 2 * H, h], color: c, edge: look.edge, layer: 0, depth: 1e5 - z });
    w.done();
    const off = H * Math.abs(Math.sin((eye.yaw * Math.PI) / 180)) + 6, xs = (gap) => { const a = Math.floor((x0 - at[0] - off) / k / gap), b = Math.ceil((x1 - at[0] + off) / k / gap); return b - a > 260 ? [] : range(b - a, (i) => a + i); }, square = clamp((47 - Math.abs(eye.yaw)) / 9), stones = square * clamp((0.38 - px) / 0.12), dust = square * clamp((0.3 - px) / 0.12);
    if (stones > 0 && H < 60 && Math.abs(eye.yaw) < 48) {
      const sets = [[], [], [], []], speck = (p, r, i) => range(6, (j) => { const a = (j / 6) * TAU + hash(i, 4), q = r * (0.74 + 0.42 * hash(i * 7 + j, 5)); return [p[0] + q * Math.cos(a), p[1] + q * 0.8 * Math.sin(a)]; });
      const stone = (i, j, gap, z, r, n) => sets[hash(n, 6) > 0.5 ? 0 : 1].push(speck(w.p([(i + (j % 2) * 0.5 + 0.34 * hash(n, 1)) * gap, -H, z - 0.16 * gap * hash(n, 2)]), gap * (r + 0.17 * hash(n, 3)), n));
      for (const i of xs(1.55)) for (let j = 0; j < 2; j++) stone(i, j, 1.55, -5.35 - j * 1.6, 0.34, i * 2 + j + 9000);
      if (BED > 4) for (const i of xs(3.2)) for (let j = 0; j < 16; j++) stone(i, j, 3.2, -9.9 - j * 2.75, 0.36, i * 16 + j + 40000);
      if (dust > 0) for (const i of xs(1.1)) { const n = i + 5000; sets[2].push(speck(w.p([(i + hash(n, 1)) * 1.1, -H, -1.7 - 2.3 * hash(n, 2)]), 0.12 + 0.14 * hash(n, 3), n)); for (let j = 0; j < 5; j++) { const m = n * 5 + j; sets[3].push(speck(w.p([(i + hash(m, 1)) * 1.1, -H + ((j + hash(m, 2)) / 5) * 2 * H, 0]), 0.05 + 0.1 * hash(m, 3), m)); } }
      const paints = [shade(look.steel, -0.12), shade(look.steel, 0.12), shade(look.coal, 0.28), shade(court, -0.34)];
      sets.forEach((l, i) => { for (let j = 0; j < l.length; j += 60) g.poly(l.slice(j, j + 60), { fill: paints[i], stroke: i < 2 ? look.edge : undefined, width: 0.7, alpha: i < 2 ? stones : dust * (i === 3 ? 0.7 : 1) }); });
    }
    // chalk lines and the net, seen on the whole court
    const L = (p, q, wide) => paint(g, look, w.p, [p, q], { wide }), Y = Math.min(H, 411), far = clamp((H - 60) / 200);
    for (const [x, wide] of [[HIT[0], 10], [LINE, 10], [NET - 640, 5], [NET + 640, 5]]) L([x, -Y], [x, Y], Math.max(wide, 2.4 * px));
    if (far > 0) { for (const y of [-Y, Y]) L([HIT[0], y], [LINE, y], Math.max(5, 2.4 * px)); L([NET - 640, 0], [NET + 640, 0], Math.max(5, 2.4 * px)); const y = lerp(H, 502, far); net(w, look, { from: [NET, -y, 0], to: [NET, y, 0] }); w.done(); }

    const disc = (c, a, b, o) => g.poly(range(36, (i) => w.p([c[0] + a * Math.cos((i / 36) * TAU), c[1] + b * Math.sin((i / 36) * TAU), 0])), o);
    const dim = (p, r, a) => { const q = [p[0] + 0.62 * (p[2] - R), 0.3 * (p[2] - R)]; if (Math.abs(q[1]) < H && a > 0.01) disc(q, r * (1 + p[2] / 160), r * (1 + p[2] / 160), { fill: look.shadow, alpha: (0.5 * a) / (1 + Math.max(0, p[2] - R) / 40) }); };
    const flat = (t) => Math.max(0, 1 - Math.abs(t) / 0.0045), pale = 0.5 * s.pale;
    /** The mark a landing leaves, and the clay it throws. Both grow with how fast the underside slides. */
    const scar = (t, rpm, a) => {
      if (t < -0.0016 || a < 0.01) return; const slip = slips(rpm), c = clamp((t + 0.0016) / 0.0016), slide = (slip / VX) * 3 * c, tm = t < 0 ? 0.0042 * c : t + 0.0042, fade = a * clamp((0.05 - tm) / 0.03);
      disc([slide / 2, 0], (2 + Math.abs(slide) / 2) * c, 1.9 * c, { fill: shade(court, -0.42), alpha: 0.55 * a });
      const n = Math.round(clamp(Math.abs(slip) / VX, 0, 1.6) * 170); if (fade <= 0 || n < 16) return;
      const grain = range(n, (i) => { const v = Math.sign(slip) * (120 + 1750 * hash(i, 11) ** 1.3), up = 60 + 900 * hash(i, 12) ** 2, y = (hash(i, 13) - 0.5) * 560, on = (u) => w.p([Math.sign(slip) * 1.9 + v * u, y * u - 0.7, Math.max(0.05, up * u - (G * u * u) / 2)]); return { at: on(tm), was: on(tm - Math.min(0.34 * tm, 0.0016)), r: 0.035 + 0.15 * hash(i, 14) ** 2.2, i }; });
      g.line(grain.map((q) => [q.was, q.at]), { stroke: shade(court, 0.16), thick: 0.07, alpha: 0.5 * fade });
      for (const m of [0, 1]) g.poly(grain.filter((q) => q.i % 2 === m).map((q) => range(5, (j) => polar(q.r * (0.7 + 0.6 * hash(q.i * 5 + j, 15)), (j / 5) * TAU, q.at))), { fill: m ? shade(court, 0.2) : shade(court, -0.3), stroke: look.edge, width: 0.4, alpha: fade });
    };
    /** One shot: the ball at time t and its earlier moments. `upto` also shows the ones still to come. */
    const shot = (t, rpm, upto, ghost, a, first) => {
      if (a < 0.01) return; const lo = Math.max(first, -0.075), to = Math.max(t, upto), n0 = Math.ceil(lo / FLASH - 1e-6), few = a * clamp((2 - big) * 1.5);
      const old = range(Math.max(0, Math.floor(to / FLASH + 1e-6) - n0 + 1), (i) => (n0 + i) * FLASH).map((q) => [q, Math.max(clamp((t - q) / 0.005 - 0.35), upto > t ? clamp((upto - q) / 0.004) * clamp((q - t) / 0.005) : 0)]).filter((q) => q[1] * few > 0.01);
      for (const [q, k1] of old) dim(where(q, rpm), R, k1 * few * 0.5);
      if (first !== T0 || s.w > 0) dim(where(t, rpm), R * big, a);
      for (const [q, k1] of old) ball(g, look, { at: w.p(where(q, rpm)), r: R, kind: "tennis", turn: turned(w, q, rpm), ghost: Math.min(0.72, 0.42 + ghost * 0.45), alpha: k1 * few, squash: 0.22 * flat(q), pitch: eye.pitch });
      const p = [...where(t, rpm)]; p[2] += R * (big - 1); ball(g, look, { at: (first === T0 ? side : w).p(p), r: R * big, kind: "tennis", turn: turned(w, t, rpm), ghost, alpha: a, squash: 0.22 * flat(t), pitch: eye.pitch });
    };
    /** How fast the top, the middle and the underside are moving, all to one scale. */
    const speeds = (rpm, a) => {
      if (a < 0.01) return; const rim = rad4(rpm) * R, u = 5.4 / VX, o = w.p([0, 0, R]);
      [[VX + rim, [o[0], o[1] - R * 0.94]], [VX, o], [VX - rim, [o[0], w.p([0, -7, 0])[1]]]].forEach(([v, p], i) => {
        const c = smooth(part(a, i * 0.2, 0.55 + i * 0.2)), len = v * u * c; if (c < 0.02) return; g.circle(p, 0.2, { fill: look.chalk, stroke: look.edge, width: 1.1, alpha: c }); push(g, look, p, [len, 0], { color: look.chalk, thick: 0.42 });
        g.label(kmh(v), [p[0] + Math.max(len, 0.2) + 12 * px, p[1]], { anchor: "start", size: 15, color: look.chalk, alpha: smooth(part(a, 0.6 + i * 0.12, 0.76 + i * 0.12)) });
      });
    };
    // in flight over the whole court
    const sky = clamp((big - 1.5) / 4); if (sky > 0) { const m = { every: 0.05, thick: 4.6 * px }, e = LONG.end.p; trail(g, look, w.p, LONG, { ...m, alpha: 0.42 * sky, thick: 3.4 * px }); disc(e, 26, 26, { fill: look.shadow, alpha: 0.35 * sky }); ball(g, look, { at: w.p([e[0], 0, R * big]), r: R * big, kind: "tennis", ghost: 0.55, alpha: sky }); trail(g, look, w.p, { at: (t) => came(t + T0), T: tB - T0 }, { ...m, alpha: sky }); }

    scar(tA, s.rpm, 1 - s.pale * 0.75); scar(tB, s.spin, big < 1.5 ? 1 : 0);
    shot(tA, s.rpm, s.all, pale, clamp((s.t - PALE - 0.004) / 0.03) * (s.w > 0 ? clamp(s.pale * 5) : 1), -1);
    if (s.brush > 0 || s.w > 0) shot(tB, s.spin, -1, 0, 1, T0); // seen from behind the player, the ball is on the far side of the strings
    // the racket brushes up behind the ball, and swings on through when the ball has gone
    if (s.brush > 0.001) {
      const pose = (u) => ({ at: [HIT[0] - 1.3 - R - 62 * u, 0, HIT[2] + 1 - 58 * u + 16 * u * u], turn: [["z", -90], ["x", -90], ["y", -4 + 20 * u]] }), swing = s.w > 0 ? -0.7 * (1 - s.brush) : 0.95 * (1 - smooth(part(s.brush, 0.5, 0.97)));
      for (const u of [0.95, 0.62, 0.3]) { const a = clamp((u - swing) / 0.14) * lerp(0.85, 0.5, u) * (s.w > 0 ? clamp(s.brush * 5 - 4) : 1); if (a > 0.01) g.with({ alpha: a }, () => { racket(side, look, { ...pose(u), ghost: 0.35 + 0.4 * u }); side.done(); }); }
      g.with({ alpha: clamp(s.brush * 5) }, () => { racket(side, look, pose(swing)); side.done(); });
    }
    const twirl = (c, r, a, b, al, th, color = look.clay) => al > 0.01 && g.spin(c, r, a, b, { stroke: color, width: th / px, head: Math.max(9, (3.4 * th) / px), alpha: al });
    twirl(side.p(HIT), R * 1.75, -2.9, -0.3, smooth(part(s.brush, s.w > 0 ? 0.95 : 0.86, 1)), 0.6, look.chalk); twirl(w.p(where(0, 0)), R * 1.34, 2.75, 4.2, part(s.arrowsB, 0.8, 1), 0.28); twirl(w.p(where(tA, 0)), R * 1.5, 2.8, 4.75, clamp(s.all * 22), 0.42);
    speeds(s.rpm, part(s.arrows, 0.8, 1)); speeds(s.spin, part(s.arrowsB, 0.8, 1)); // once the ball is down

    // hands: the ball before it lands, with its spin drawn around it
    const c = w.p(where(start(env), 0)); if (s.ring > 0.01) {
      const a = dial(s.spin); ball(g, look, { at: c, r: R, kind: "tennis", turn: spun([0, 0, 1], -(a + Math.PI / 2), spun([0, 1, 0], 0.5)), alpha: s.ring });
      g.circle(c, RING, { stroke: look.chalk, width: 1.2, alpha: 0.4 * s.ring, dash: [4, 5] }); if (Math.abs(s.spin) > 160) g.arc(c, RING, Math.min(-Math.PI / 2, a), Math.max(-Math.PI / 2, a), { stroke: look.clay, thick: 1.15, alpha: s.ring, cap: "butt" });
      g.label(Math.abs(s.spin) < 60 ? "no spin" : `${(Math.round(Math.abs(s.spin) / 100) * 100).toLocaleString("en-US")} turns a minute\n${s.spin > 0 ? "topspin" : "backspin"}`, [c[0] + RING + 20 * px, c[1] - 26 * px], { anchor: "start", size: 15, color: look.chalk, alpha: part(s.ring, 0.5, 1) });
    }
    const tag = (text, t, rpm, a, dy) => { const p = w.p(where(t, rpm)); g.label(text, [Math.min(p[0], x1 - 40 * px), p[1] + dy * R + (dy > 0 ? (env.tall ? 21 : 15) : -9) * px], { size: 16, color: look.chalk, alpha: a }); };
    if (s.speeds > 0.01) { const o = smooth(part(s.speeds, 0.5, 1)), p = w.p(where(start(env), 0)); if (s.ring < 0.99) g.label(kmh(VX), [p[0] + 1.7 * R, p[1] - 14 * px], { anchor: "start", size: 16, color: look.chalk, alpha: o * clamp(1 - 3 * s.ring) }); tag(kmh(leaves(0)), tA, s.rpm, o * (1 - 0.2 * s.pale), -1.15); if (tB > 0) tag(kmh(leaves(s.spin)), tB, s.spin, o, s.spin < 0 ? -1.15 : 1.15); }
  },
  notes: {
    answer: "A ball without spin skids when it lands, and the court rubs back and slows it. Topspin turns the underside of the ball backward while the ball flies forward. The two nearly cancel, so the underside hardly slides. It lands like a wheel that is already rolling, loses little speed, and shoots off at a flat angle.",
    meet: [
      ["Airplane tires", "The wheels hang still until they touch the runway. They skid until they are turning fast enough, and that is the puff of smoke at every landing."],
      ["Pool", "Hit the cue ball above its middle and it rolls on after it strikes another ball. Players call it follow, and it is topspin on cloth."],
      ["Table tennis", "The ball weighs 2.7 grams, so air bends its path easily. A topspin loop dips onto the table, then jumps forward off it."],
      ["Red clay", "Clay is crushed brick, a rough surface that rubs harder than grass. That is why a flat shot slows down so much in Paris and skids on through at Wimbledon."],
    ],
    number: ["3,200", "Turns a minute: the average spin of Rafael Nadal's forehand, [measured from high-speed film](https://www.insidetennis.com/2009/08/john-yandell-san-franciscos-pioneer-researcher-cuttingedge-videographer-unique-perspective/) by the tennis researcher John Yandell.", "The spin of Rafael Nadal’s forehand, from John Yandell’s films"],
    wrong: ["Topspin itself makes the ball bounce higher.", "At the same speed and angle, a topspin ball rises no higher than a flat one. It keeps more of its forward speed, so it leaves at a flatter angle. Heavy topspin shots do climb high, because they arc up and then drop steeply onto the court."],
    about: { name: "Topspin", wiki: "https://en.wikipedia.org/wiki/Topspin" }, see: ["sports/magnus-effect", "mechanics/static-friction", "wheels/contact-patch"],
  },
};
