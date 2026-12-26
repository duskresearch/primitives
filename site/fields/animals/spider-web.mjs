import { add, clamp, lerp, P, part, polar, range, rad, smooth, unit } from "../../engine/math.mjs";
import { alpha, mix } from "../../engine/color.mjs";
import { ANG, beside, FLY, fly, glue, LEN, nearest, REACH, silk, spider, SPOKE, stems, SWING, weave } from "./_spider-web.mjs";

// A garden spider's web at its real size, 1 unit to the millimeter, on an evening when the sun goes down and leaves her in the dark.
const HANG = [0, 5], COME = unit([-0.86, 0.5]), OUT = polar(1, ANG[SPOKE]);
/** How far the fly drags the web: a hard hit that stretches it, and then its weight. h: 0 when it touches, 1 when it hangs still. */
const drag = (h) => { const k = h < 0.3 ? Math.sin((h / 0.3) * 1.571) : 1 - smooth(part(h, 0.3, 0.8)) - 0.12 * Math.sin(Math.PI * part(h, 0.7, 1)), w = smooth(part(h, 0.2, 1)); return [COME[0] * 17 * k + HANG[0] * w, COME[1] * 17 * k + HANG[1] * w]; };
/** The crossing the close-up looks at: one turn of the spiral nearer the hub than the fly. */
const crossing = (W) => { const { j, r } = nearest(FLY), i = W.X.length, at = (k) => [W.X[k], W.Y[k]]; let k = j; while (k + 28 < i && Math.hypot(...[0, 1].map((q) => at(k + 28)[q])) < r - 8.5) k += 28; const c = at(k), along = unit([at(k + 1)[0] - c[0], at(k + 1)[1] - c[1]]); const back = unit([at(k - 1)[0] - c[0], at(k - 1)[1] - c[1]]); return { c, along, back, foot: add(c, along, 0.42), from: unit(add([OUT[0], OUT[1]], along, 0.62)) }; };
const M = crossing(weave({ pull: HANG })), see = (w, h, k = 0.2) => [M.c[0] + M.along[0] * k - w / 2, M.c[1] + M.along[1] * k - h / 2, w, h];
/** Her body and feet, q from 0 to 1 while she turns toward the fly and from 1 to 2 while she runs out to it. Each foot stands still on a dry line until its turn to step. */
function gait(q, W) {
  const to = add(W.fly, unit(W.fly), -13), aim = Math.atan2(W.fly[1], W.fly[0]), T = 3, R = 5, end = T + R, cyc = q < 1 ? q * T : T + (q - 1) * R;
  const body = (c) => (c < T ? { at: [0, 0], heading: lerp(Math.PI / 2, aim, smooth(c / T)) } : { at: P([0, 0], to, smooth((c - T) / R)), heading: aim });
  const stand = (i, c) => { const b = body(clamp(c, 0, end)), [a, r] = REACH[i >> 1]; return nearest(polar(r + [2, -3.5][i] * clamp(c / T) || r, b.heading + rad(a) * (i % 2 ? 1 : -1), b.at)); };
  const feet = range(8, (i) => { const off = (((i >> 1) + i) % 2) * 0.5 + 0.04, k = Math.floor(cyc - off), u = cyc - off - k, plant = (m) => { const f = stand(i, m < 0 ? 0 : m + off + 0.65); return W.at(f.j, f.r); }, a = plant(k - 1), b = plant(k), v = smooth(part(u, 0, 0.42)); return { p: P(a.p, b.p, v), amp: lerp(a.amp, b.amp, v) }; });
  return { ...body(cyc), feet };
}
const MOST = Math.max(...gait(0, weave({ shake: 1 })).feet.map((f) => f.amp)); // the strongest shake a foot feels in the story: full red
const cutNow = ({ hands, since }) => { const { cut = Infinity, mend = Infinity } = since; return !hands || cut === Infinity ? 0 : mend < cut ? 1 - smooth(part(mend, 0, 0.5)) : smooth(part(cut, 0, 0.4)); };
const inWeb = (p, tall) => { const [a, b, v] = beside(p), r = Math.hypot(...p), k = clamp(r, 34, Math.min(tall ? 82 : 200, 0.9 * lerp(LEN[a], LEN[b], v))) / r; return [p[0] * k, p[1] * k]; };
const NAMES = ["front", "second", "third", "back"], feel = (s, env) => gait(0, weave({ f: inWeb([s.fx, s.fy], env.tall), pull: HANG, cut: cutNow(env), shake: 1, t: 0 })).feet.map((f, i) => [f.amp, `${NAMES[i >> 1]} foot on the ${i % 2 ? "left" : "right"}`]).sort((a, b) => b[0] - a[0]);

export default {
  ask: "How does a spider that can hardly see find the fly?",
  live: true, still: 0.42,
  opening: { left: 0, right: 0, sun: 0, hit: 0, shake: 0, go: 0, wrap: 0, fx: FLY[0], fy: FLY[1] },
  frame: [-36, -36, 72, 72], tall: [-34, -40, 68, 84],
  title: { flood: "night", set: { sun: 1 }, frame: [-86, -84, 172, 172], tall: [-74, -92, 148, 190], room: [-0.08, 0, 0.58, 1], tallRoom: [0, 0, 1, 0.8], at: "br" },
  beats: [
    { say: "A garden spider hangs head down in the middle of her web. She has eight eyes and can hardly see, so she keeps every foot on a line.", at: "l", flood: "night", set: { left: 1 } },
    { say: "A fly runs into the web. The web stretches, gives, and holds on.", at: "bl", flood: "night", set: { hit: 0.65 }, frame: [13, -69.5, 48, 27.5], tall: [23, -74, 31, 42] },
    { say: "Only the thread that winds around is sticky, with its glue in small beads. The straight lines have none.", at: "r", flood: "night", set: { hit: 1, right: 1 }, frame: see(1.7, 1.45, 0.25), tall: see(1.15, 1.45, 0.25) },
    { say: "The fly kicks and buzzes, and the straight lines are pulled so tight that they carry the shaking to the middle. The line under the fly shakes hardest.", at: "l", flood: "night", set: { hit: 1, shake: 1, left: 1 }, frame: [-30, -84, 112, 108], tall: [-32, -86, 108, 122] },
    { say: "The foot on that line feels it most.", size: "l", at: "l", flood: "night", set: { hit: 1, shake: 1, left: 1 }, frame: [-23, -36, 52, 50], tall: [-23, -36, 48, 58] },
    { say: "That foot tells her which way to go. She turns to face the fly, and tugs the line to feel what hangs on it.", at: "br", flood: "night", set: { hit: 1, shake: 0.8, go: 1 }, frame: [-46, -76, 150, 88], tall: [-24, -82, 92, 112] },
    { say: "She runs out along the dry line and wraps the fly in silk without ever seeing it. Its own kicks ran down the line to her foot, and she followed them back.", at: "r", flood: "night", set: { hit: 1, go: 2, wrap: 1, right: 1 }, frame: [0, -90, 72, 68], tall: [4, -96, 72, 88] },
  ],
  play: { say: "Drop the fly anywhere. The reddest foot feels it most. Then cut a line, hang the fly on the far side of the cut, and see whether one foot still stands out.", at: "r", flood: "night", set: { hit: 1, shake: 1, go: 0, wrap: 0, right: 0, left: 0 }, frame: [-104, -98, 224, 208], tall: [-84, -92, 168, 200] },
  handles: [{ keys: ["fx", "fy"], ranges: [[-100, 100], [-95, 118]], label: ["The fly, from left to right", "The fly, up and down"], from: 8, keeps: true, at: (s, env) => weave({ f: inWeb([s.fx, s.fy], env.tall), pull: HANG, cut: cutNow(env) }).fly, drag: (p, s, env) => { const q = inWeb(add(p, HANG, -1), env.tall); return { fx: q[0], fy: q[1] }; },
    value: (s, env) => { const f = feel(s, env); return `Her ${f[0][1]} feels it most, ${(f[0][0] / f[1][0]).toFixed(1)} times as much as the ${f[1][1]}`; } }],
  buttons: [{ name: "cut", label: "Cut a line", from: 8, lasts: 0.6, says: (s, env) => { const [a, b] = feel(s, env), r = a[0] / b[0]; return `One line is cut. Now her ${a[1]} feels the fly most, ${r < 1.5 ? "but only a little more than" : `${r.toFixed(1)} times as much as`} the ${b[1]}`; } }, { name: "mend", label: "Mend it", from: 8, lasts: 0.6, says: "The line is whole again" }],
  thumb: 5, strip: [1, 2, 4, 7],
  draw(g, s, env) {
    const { look, t, hands, tall, view: [x0, y0, x1, y1] } = env, hot = mix(look.carmine, look.ember, 0.22), shake = smooth(part(s.shake, 0.4, 1)), h = part(s.hit, 0.5, 1), stuck = s.hit >= 0.5, down = 1 - s.sun;
    g.flood(look.night);
    if (s.sun > 0.01) g.circle([4, 8 + 330 * smooth(down)], 66, { fill: look.ember });
    stems(g, look, s.sun);
    const f = hands ? inWeb([s.fx, s.fy], tall) : FLY, W = weave({ f, pull: stuck ? drag(h) : [0, 0], cut: cutNow(env), shake: stuck ? shake : 0, t });
    silk(g, look, W, { hot, light: s.sun, view: env.view });
    const G = gait(s.go, W), tug = s.go > 0.9 && s.go < 1.3 ? 0.7 * Math.max(0, Math.sin(t * 5)) ** 6 : 0;
    if (s.go > 1) g.line([[0, 0], polar(12, G.heading + Math.PI, G.at)], { stroke: look.bone, width: 1.2 }); // the safety line she trails
    // the fly comes in from the upper right, sticks, and struggles
    const flown = 1 - part(s.hit, 0, 0.5), j = stuck ? shake : 0, at = stuck ? W.fly : add(add(FLY, COME, -150 * flown), [0, 6 * Math.sin(flown * 9)]), head = Math.atan2(COME[1], COME[0]) - 0.34 * smooth(h) + 0.09 * j * Math.sin(t * 9);
    const K = stuck && !hands ? crossing(W) : null, C = K?.foot, near = (a, r) => polar(r, head + a, at);
    const X = stuck ? (h === 1 && !hands && !j ? M : K ?? crossing(W)) : null; if (X) glue(g, look, X, "thread");
    if (s.hit > 0) fly(g, look, { at, heading: head, buzz: Math.max(stuck ? 0 : 1, j * (0.6 + 0.4 * Math.sin(t * 5))), t, hot, wrap: s.wrap, way: K?.from, feet: stuck ? [near(-0.6, 7.2), near(0.65, 7), near(-1.55, 6.2), near(1.5, 6.4), near(-2.4, 6), near(2.4, 6.2)].map((p, i) => (C && i === 0 ? P(p, C, smooth(h * 3)) : p)) : null });
    if (X) glue(g, look, X, "foot");
    // the web sinks into the dark where the words stand
    if (!tall) for (const [k, X, d] of [[s.left, x0, 1], [s.right, x1, -1]]) if (k > 0) { const w = x1 - x0; g.with({ alpha: k }, () => g.rect(d > 0 ? x0 : x1 - 0.5 * w, y0, 0.5 * w, y1 - y0, { fill: g.linear([X, 0], [X + d * 0.5 * w, 0], [[0, look.night], [0.62, alpha(look.night, 0.94)], [1, alpha(look.night, 0)]]) })); }
    const full = lerp(MOST, Math.max(...G.feet.map((q) => q.amp)), 0.6 * (1 - part(s.go, 0, 0.5))); // far from her, or past a cut, every foot feels less. The one that feels most is still red
    spider(g, look, { at: tug ? add(G.at, polar(tug, G.heading + Math.PI)) : G.at, heading: G.heading, feet: G.feet.map((q) => q.p), lit: G.feet.map((q) => (W.shake * q.amp) / full), shook: G.feet.map((q) => { const e = unit(q.p); return [-e[1] * q.amp * SWING * W.shake, e[0] * q.amp * SWING * W.shake]; }), dusk: 0.9 * smooth(s.sun), hot });
  },
  notes: {
    answer: "She feels it. An orb web is a net of tight, dry lines that meet in the middle, with a sticky thread wound around them. A struggling fly shakes the line it hangs on hardest. The spider waits with a foot on eight of the lines, and the foot that shakes most tells her which way to run.",
    meet: [["A blade of grass", "Touch a garden spider's web gently with the tip of a grass stem and make it tremble. She may turn, or come out to see what she caught."], ["A new web most days", "The glue dries out and dust settles on it, so many orb spiders eat the old web and spin another. The silk gets used again."], ["Feet that let go", "Her legs have branching hairs and a coating that glue doesn't hold well, so she can cross the sticky thread when she has to."], ["Stronger than steel", "Weight for weight, the silk in the straight lines is stronger than steel."]],
    number: ["25 to 30", "Straight lines in the web of a grown garden spider. She needs only eight of them, one for each foot, to know where to go."],
    wrong: ["The whole web is sticky.", "Only the thread that winds around is. The straight lines are dry, and those are the ones she runs on."],
    about: { name: "Spider web", wiki: "https://en.wikipedia.org/wiki/Spider_web" }, see: ["music/standing-wave", "architecture/suspension-bridge", "music/resonance", "animals/echolocation"],
  },
};
