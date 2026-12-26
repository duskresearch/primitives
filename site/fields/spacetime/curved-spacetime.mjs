import { TAU, clamp, lerp, mod, part, rad, range, smooth } from "../../engine/math.mjs";
import { alpha } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { facing } from "../astronomy/parts.mjs";
import { earth, flash, sheet, star, stars, throwPath, well } from "./parts.mjs";
import { column, equator, jet, lerp3, wire } from "./_curved-spacetime.mjs";

// The Sun stands at the middle of the sheet and the Earth in front of it, at HOME. The bend is drawn far stronger than it is, or nothing would show.
// Every path is worked out from the bend with throwPath, both ways in time from the place where it is thrown.
const RS = 30, R0 = 300, SUN = 88, BALL = 30, OUT = 760, HOME = [0, -R0];
const ROUND = Math.sqrt(RS / 2 / R0 / (1 - (1.5 * RS) / R0)), YEAR = TAU * Math.sqrt((2 * R0 ** 3) / RS); // the speed that closes the path, and how long one turn takes
const LOOP = 24, PASS = 8, RUN = 20, BACK = 1.8, STILL = 0.2; // seconds: once around, once across the page, a throw, the way home, the clock at rest
const COIL = 175, TRUE = 63241 * R0; // how tall a year is drawn: first a handy height, then as far as light goes in a year, 63,241 times the way to the Sun
const REACH = 190, LEAN = -110, TURN = 27; // the arrow at the speed that closes the path, where the Earth's axis leans (toward us, all year long), and the usual turn of the camera
const MARKS = [...range(6, (i) => [i + 1, i ? `${i + 1} years` : "1 year", 90]), ...range(5, (i) => [((i + 1) * 480) / 31557600, `${(i + 1) * 8} minutes`, 1e6])]; // how far along, its name, and from which height of a year it shows
/** The path of an Earth thrown along x, from `lead` to the left of HOME. way: 1 the path to come, -1 the path so far. */
const flown = (rs, s, way, years) => { const a = Math.atan2(-R0, -s.lead), c = Math.cos(a), n = Math.sin(a), k = way * s.speed * ROUND, d = way * s.side * ROUND, dt = years > 2 ? 16 : 12; return throwPath({ rs, r: Math.hypot(s.lead, R0), angle: a, out: k * c - d * n, around: -k * n - d * c, steps: Math.min(6000, Math.ceil((years * YEAR) / dt) + 1), dt }); };
/** Where the Earth is `far` along a path. */
const when = (pts, far) => { let i = pts.findIndex((p) => p.far >= far); if (i < 1) i = i ? pts.length - 1 : 1; const a = pts[i - 1], b = pts[i], u = clamp((far - a.far) / (b.far - a.far || 1)); return spot([lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u)]); };
const spot = (p) => ({ p, r: Math.hypot(...p) }), box = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];
// aim: 0 looks at the Sun, 1 at the Earth. ahead, behind: years of path. pass: the Earth crosses the page. live: it circles. rise: 0.5 is a spring, 1 the true height of a year.
const REST = { aim: 0, yaw: TURN, pitch: 40, up: 0, reach: 900, sun: 1, speed: 1, side: 0, lead: 0, ahead: 0.503, behind: 0.503, live: 1, pass: 0, rise: 0, marks: 0, fly: 0, plain: 0, pull: 0 };
const SPRING = { yaw: 58.5, pitch: 13, live: 0, rise: 0.5, ahead: 6.5, behind: 0 }, GLOBE = { aim: 1, yaw: TURN, reach: 1, sun: 0, speed: 1.6, ahead: 0, behind: 0, live: 0 }, FLY = { speed: 1.6, lead: 900, ahead: 0.9, live: 0, pass: 1 };

export default {
  ask: "Why does Earth circle the Sun when there is no rope between them?",
  live: true, still: STILL,
  opening: REST,
  frame: box(860, 620), tall: box(620, 760),
  title: { set: { ...SPRING, pitch: 24 }, frame: box(700, 780, 0, -214), tall: box(640, 860, 0, -300), room: [0.43, 0, 0.98, 1] },
  beats: [
    { say: "Two planes leave the equator, one in South America and one in Africa. Both fly due north, and neither one ever turns.", at: "l", set: { ...GLOBE, pitch: 18, fly: 0.34 }, frame: box(70, 64, 2, 2), tall: box(62, 72) },
    { say: "At the pole they meet. Nothing pulled them together. The ground is round, and on round ground straight paths run into each other.", at: "tl", set: { ...GLOBE, pitch: 34, fly: 1 }, frame: box(46, 30, -11, -15), tall: box(34, 44, 0, -11) },
    { say: "Let this sheet stand for space. With no Sun on it, Earth would sail straight on forever.", at: "tl", set: { ...FLY, pitch: 34, sun: 0 }, frame: box(740, 400, 90, 110), tall: box(330, 440, 30, 30) },
    { say: "The Sun is so heavy that it bends space and time around it. As on round ground, a path that goes straight ahead no longer looks straight. It swings past the Sun.", at: "tl", set: { ...FLY, plain: 1 }, frame: box(900, 540, 20, 0), tall: box(640, 860, 30, 0) },
    { say: "At the right speed, straight ahead comes all the way around.", at: "tr", size: "l", set: { yaw: 45, pitch: 24, up: 34 }, frame: box(700, 420, 0, 20), tall: box(640, 700) },
    { say: "That is an orbit. A ring does not look straight, but this picture leaves out time. Let time run up the page, and the ring opens into a spring.", at: "l", set: { ...SPRING, marks: 1 }, frame: box(760, 740, 30, -270), tall: box(810, 940, 70, -330) },
    { say: "Light sets the scale: a year up the page counts as far as light goes in a year. Drawn that way, one turn is taller than 10,000 of these screens. What you see of it is a straight line.", at: "l", set: { ...SPRING, marks: 1, rise: 1 } },
    { say: "The Sun bends space and time a little. Earth goes straight ahead through that bend, and a year is so long that the little bend adds up to one full turn.", at: "r", set: { yaw: 0, pitch: 70 }, frame: box(790, 700, 45), tall: box(660, 760) },
  ],
  play: { say: "Drag the arrow to aim, then throw Earth. Find the slowest throw that still misses the Sun.", at: "l", set: { yaw: 45, pitch: 56, up: 20, live: 0, ahead: 7.014, behind: 0, speed: 0.9975, side: 0.3, pull: 1 }, frame: box(940, 800), tall: box(950, 1000, 35) },
  handles: [{ key: "speed", keys: ["speed", "side"], ranges: [[0.4, 1.6], [-0.6, 0.6]], label: ["Speed of the throw", "Throw away from the Sun or toward it"], from: 9, value: (s) => `Thrown at ${Math.round(Math.hypot(s.speed, s.side) * 100)} percent of the speed that goes around in a ring, ${Math.abs(s.side) < 0.02 ? "straight along the ring" : `${Math.round((Math.atan2(Math.abs(s.side), s.speed) * 180) / Math.PI)} degrees ${s.side > 0 ? "away from" : "toward"} the Sun`}`, at: (s, env) => { const { w, W } = scene(null, s, env); return w.p(tip(s, W)); }, drag: (p, s, env) => { const { w, W } = scene(null, s, env), q = lift(w, p, W.z(R0) + 4); return { speed: q[0] / REACH, side: -(q[1] + R0) / REACH }; } }],
  buttons: [{ name: "go", label: "Throw", from: 9, lasts: RUN + BACK, says: (s) => { const way = flown(RS, s, 1, s.ahead); return way.some((p) => p.r < SUN * 0.98) ? "Earth falls into the Sun" : way.at(-1).r > 1500 ? "Earth sails far away from the Sun" : Math.hypot(s.speed - 1, s.side) < 0.03 ? "Earth goes around the Sun in a ring": "Earth misses the Sun and keeps going around, on an oval that turns a little every time"; } }],
  draw(g, s, env) {
    const { look: K, t, view } = env, set = scene(g, s, env), { W, bend, steep } = set, rs = Math.max(RS * bend, 0.02), years = s.behind * (1 - clamp(s.rise * 8)), ahead = flown(rs, s, 1, Math.max(s.ahead, 0.9)), behind = flown(rs, s, -1, Math.max(years, 0.01)), full = s.ahead * YEAR;
    let { w } = set;
    // ---- where the Earth is: crossing the page, going around, or thrown by the reader
    const slant = Math.cos(rad(s.yaw)), half = (view[2] - view[0]) / 2 / slant, off = ((view[0] + view[2]) / 2 - w.p([...HOME, 0])[0]) / slant, i0 = ahead.findIndex((q) => q.p[0] > -1e-6), mid = i0 < 1 ? 0 : lerp(ahead[i0 - 1].far, ahead[i0].far, ahead[i0 - 1].p[0] / (ahead[i0 - 1].p[0] - ahead[i0].p[0]));
    const across = lerp(off - half - 80, (off + half + 80) * (1 + 0.45 * bend), mod((t - STILL) / PASS + 0.42, 1)) / (s.speed * ROUND), around = (mod((t - STILL) / LOOP + 0.5, 1) - 0.5) * YEAR * s.live * (1 - smooth(part(s.pull, 0, 0.5))) * (1 - smooth(part(s.rise, 0, 0.3)));
    let far = mid + lerp(around, across, s.pass), q = far >= 0 ? when(ahead, far) : when(behind, -far), hit = 0;
    if (env.since.go < RUN + BACK) {
      const gone = (p) => { const c = w.p([...p.p, 0]); return c[0] < view[0] - 80 || c[0] > view[2] + 80 || c[1] < view[1] - 80 || c[1] > view[3] + 80; }, i = ahead.findIndex((p) => p.far > full || p.r < SUN * 0.98 || gone(p)), end = ahead[i < 0 ? ahead.length - 1 : i], over = (Math.min(end.far, full) * RUN) / full, lost = end.far <= full && i > 0, home = smooth(part(env.since.go, over + (lost ? 0.5 : 0), over + BACK));
      far = (env.since.go * full) / RUN; hit = end.r < SUN && env.since.go > over ? 1 - part(env.since.go, over, over + 0.9) : 0;
      q = env.since.go < over ? when(ahead, far) : spot(lerp2(lost ? [off - half - 80, -R0] : end.p, HOME, home));
    }
    const seat = (p, up = 0) => [...p.p, W.z(p.r) + up];
    if (s.aim > 0) { // on the way to the globe and back, the camera keeps the Earth on the page
      const e = w.p(seat(q, BALL)), move = [0, 1].map((k) => { const d = view[k + 2] - view[k], m = (view[k + 2] + view[k]) / 2, most = d * lerp(0.62, Math.max(0.33, 0.2 + BALL / d), clamp(s.aim * 3.5)); return m + clamp(e[k] - m, -most, most) - e[k]; });
      w = space(g, { ...set.o, at: [set.at[0] + move[0], set.at[1] + move[1]] });
    }
    const page = w.p([0, 0, 0]), near = ([x, y]) => x * Math.sin(rad(s.yaw)) + y * slant < 0, roof = (page[1] - view[1]) / steep + 200, tall = s.rise <= 0.5 ? COIL * smooth(s.rise * 2) : COIL * (TRUE / COIL) ** smooth(part(s.rise, 0.5, 1));
    stars(g, K, { alpha: 0.8 * (1 - part(s.reach, 200, 700)) });
    sheet(w, K, { wells: bend > 0.01 ? [W] : [], center: [0, lerp(0, -R0, s.aim), 0], reach: s.reach, alpha: clamp(s.reach / 300), minor: 1 });
    // ---- the Sun, coming down from above the page, and its column through time
    const drop = (1 - smooth(part(s.sun, 0, 0.5))) * ((page[1] + 3.2 * SUN - view[1]) / steep), sunAt = [0, 0, W.z(0) + SUN + drop];
    if (s.sun > 0.005) { column(w, K, { at: sunAt, r: SUN, high: Math.min(roof, tall * s.ahead), layer: 1.9 }); star(w, K, { at: sunAt, r: SUN / Math.hypot(slant, Math.sin(rad(s.yaw)) * w.eye[2]), t, layer: 2 }); } // star() measures its radius along x, which shrinks as the camera turns
    // ---- the path, on the sheet or up through time. It fades away at the edge of the sheet, and at an end that is still open
    const ink = (c) => g.radial(page, lerp(1150, 580, s.pull), [[0, c], [lerp(0.55, 0.84, s.pull), c], [1, alpha(c, 0)]]), lifted = lerp(4, BALL, clamp(s.rise * 8)), a = when(ahead, full), b = when(behind, years * YEAR), open = clamp((Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) + tall * s.ahead) / 150), flying = env.since.go < RUN;
    if (s.plain > 0.01) w.paint([0, 0, 0], () => g.line(range(36, (i) => -160 + i * 36).map((x) => w.p([x, -R0, W.z(Math.hypot(x, R0)) + 3])), { stroke: ink(K.ink), width: 1.7, dash: [3, 7], alpha: 0.8 * s.plain }), { layer: 0 });
    for (const [list, long, other] of [[ahead, s.ahead, years > 0.02 && behind.slice(1, 6).reverse()], [behind, years, ahead.slice(1, 6).reverse()]]) if (long > 0.0005) {
      let run = [], key = null, before = other ? other.map((p) => w.p(seat(p, lifted))) : []; const flush = ([f, d, dim], on) => { const pts = run, lead = before; if (pts.length > 1) w.paint([0, 0, 0], () => wire(g, K, pts, { ink, r: lerp(3.4, 2.6, s.pull) * (1 - 0.6 * s.aim), alpha: (1 - (d / 9) * open) * (dim ? 0.4 : 1), lead, on }), { layer: f ? 3 : 1 }); };
      for (const p of list) {
        const u = p.far / (long * YEAR), k = [near(p.p), open > 0.05 ? Math.floor(clamp((u - 0.88) / 0.12) * 9) : 0, flying && p.far > far], c = w.p(seat(p, lifted + (list === ahead ? (tall * p.far) / YEAR : 0)));
        if (key && k.some((v, i) => v !== key[i])) { run.push(c); flush(key, true); before = run.slice(-6, -1); run = []; } run.push(c); key = k;
        if (u > 1 || p.r < SUN * 0.98 || (list === ahead && (tall * p.far) / YEAR > roof)) break;
      }
      flush(key, open < 0.05);
    }
    for (const [n, name, from] of MARKS) { const k = s.marks * smooth(part(tall, from, from * 2)), z = n * tall; if (k > 0.01 && z < roof - 200 - 90 * g.px && n < s.ahead) { const c = w.p([...HOME, W.z(R0) + BALL + z]); w.paint([0, 0, 0], () => g.dot(c, 4, K.bone, { stroke: K.edge, width: 1.2, alpha: k }).label(name, [from < 1e3 ? page[0] + R0 + 16 * g.px : c[0] + 14 * g.px, c[1]], { anchor: "start", alpha: k, size: 15 }), { layer: 5 }); } }
    // ---- the Earth, and its shadow on the sheet, falling away from the Sun
    const at = seat(q, BALL), lit = smooth(part(s.sun, 0.3, 1)), E = { at, r: BALL, lean: LEAN, sun: lerp3([-1800, -2600, 2400], sunAt, lit), clouds: 1 - s.aim, cities: 1, night: 0.7, alpha: clamp((q.r - SUN * 0.92) / BALL), layer: near(q.p) ? 3.5 : 1.5 };
    E.spin = facing(E, -21, [at[0] - Math.sin(rad(TURN)) * 1000, at[1] - Math.cos(rad(TURN)) * 1000, at[2]]) + (1 - s.aim) * (mod(t * 10 + 180, 360) - 180);
    const cast = part(s.reach, 200, 700); if (cast > 0) w.paint(at, () => {
      const d = [q.p[0] / q.r, q.p[1] / q.r], on = (a, b) => { const x = q.p[0] + d[0] * a - d[1] * b, y = q.p[1] + d[1] * a + d[0] * b; return w.p([x, y, W.z(Math.hypot(x, y)) + 1]); };
      g.with({ alpha: lit * E.alpha * cast }, () => g.poly([on(0, -BALL * 0.9), ...range(9, (i) => on(230, BALL * (i / 4 - 1) * 0.6)), on(0, BALL * 0.9)], { fill: g.linear(on(0, 0), on(230, 0), [[0, alpha(K.shadow, 0.75)], [1, alpha(K.shadow, 0)]]) }));
      g.with({ alpha: (1 - lit) * cast }, () => g.shadow(w.p([at[0] + 12, at[1] - 4, at[2] - BALL]), BALL * 1.2, BALL * 0.7, 0.9));
    }, { layer: -1 });
    earth(w, K, E);
    if (hit > 0) w.paint(at, () => { const o = w.p(sunAt), c = ahead.filter((p) => p.r > SUN * 0.9).map((p) => [p, w.p(seat(p, BALL))]).find(([p, c]) => p.r < SUN || (!near(p.p) && Math.hypot(c[0] - o[0], c[1] - o[1]) < SUN))?.[1]; if (c) flash(g.glow(c, 70 + 150 * (1 - hit), K.light, hit), K, c, 4 + 12 * hit, { alpha: clamp(hit * 2) }); }, { layer: 3.6 }); // where it goes into the Sun, or behind its edge
    const big = clamp((BALL / g.px - 90) / 60); if (big > 0) { equator(w, K, E, big); for (const lo of [-51, 9.4]) jet(w, K, E, lerp(2, 82.6, s.fly), lo, { alpha: big }); }
    const pull = smooth(part(s.pull, 0.45, 1)); if (pull > 0.01) { const foot = [...HOME, W.z(R0) + 4]; w.paint(foot, () => g.arrow(w.p(foot), w.p(lerp3(foot, tip(s, W), pull)), { stroke: K.ember, thick: 8 }), { layer: 3.4 }); }
    w.done();
  },
  notes: {
    answer: "Earth circles the Sun because the Sun bends space and time around it. This is called curved spacetime. Nothing tugs on Earth. It goes straight ahead, as anything does when it is left alone, but straight ahead through bent space and time leans toward the Sun. Over a whole year that small lean adds up to one full turn.",
    meet: [["Long flights", "The shortest way from New York to Tokyo crosses the far north of Alaska. On a flat map that route looks bent. Stretch a string between the two cities on a globe, and you see it is the straight one."], ["The Space Station", "Astronauts float because the station and everyone in it are coasting along the same path. Nothing presses them against the floor."], ["Four little spheres", "In 2004 a satellite carried four spinning balls of quartz around Earth, some of the roundest things ever made. In a year they tipped by a tiny angle, because the space and time they crossed are bent."]],
    number: ["43″", "How much farther Mercury's oval path turns in a hundred years than Newton's gravity can explain: about a hundredth of a degree. Bent space and time account for all of it. The drawing bends them five million times more, so the turning shows as petals."],
    wrong: ["A planet rolls around the dip in the sheet like a marble in a bowl.", "A marble rolls because gravity pulls it down, so that would explain gravity with gravity. And the sheet only shows bent space. Time is bent as well, and for something as slow as a planet, that does nearly all of the steering."],
    about: { name: "Curved spacetime", wiki: "https://en.wikipedia.org/wiki/Curved_spacetime" }, see: ["spacetime/equivalence-principle", "cartography/great-circle", "astronomy/newtons-cannonball", "spacetime/gravitational-lensing"],
  },
};
/** The bent sheet and the camera. Everything on the page is measured from the point the camera looks at. */
function scene(g, s, env) {
  const kit = g ?? { look: env?.look ?? { ink: "#000", edge: "#000" } }, bend = smooth(part(s.sun, 0.45, 1)), W = well({ rs: Math.max(RS * bend, 0.02), r: SUN, out: OUT }), o = { yaw: s.yaw, pitch: s.pitch + (env?.tall ? s.up : 0) }, c = space(kit, o).p(lerp3([0, 0, 0], [...HOME, W.z(R0) + BALL], s.aim)), at = [-c[0], -c[1]];
  return { w: space(kit, { ...o, at }), W, bend, steep: Math.cos(rad(o.pitch)), o, at };
}
const lerp2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], tip = (s, W) => [s.speed * REACH, -R0 - s.side * REACH, W.z(R0) + 4];
/** The point at height z that is drawn at p on the page. */
const lift = (w, p, z) => { const o = w.p([0, 0, z]), a = w.p([1, 0, z]), b = w.p([0, 1, z]), u = [a[0] - o[0], a[1] - o[1]], v = [b[0] - o[0], b[1] - o[1]], d = u[0] * v[1] - u[1] * v[0], q = [p[0] - o[0], p[1] - o[1]]; return [(q[0] * v[1] - q[1] * v[0]) / d, (u[0] * q[1] - u[1] * q[0]) / d]; };
