// A machine that decides. Two discs hold up a bar. When the bar drops into their notches, a toothed rod rolls a third disc below.
// With a clamp the bar stays level, so both notches must be up (AND). Without it the bar can tip, so one is enough (OR). A third disc put in the other way up gives the opposite answer (NOT).
// The third disc is the same kind of disc as the first two, so it can hold up the next bar, and gates can be joined into a tree.
import { clamp, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { mix } from "../../engine/color.mjs";
import { R } from "./parts.mjs";
import { AHEAD, FLOOR, SIDE, THICK, bar, beam, disc, drop, holder, notchAt, posts } from "./_logic-gate.mjs";

const GAP = 176, STEP = 345, rodOf = (tall) => (tall ? 318 : 285); // between two discs, between two machines, and the drop to the third disc
const L = -185, RIGHT = STEP + L, LOW = FLOOR - THICK, V = -26; // the two ends of a foot, its underside, and the side we look from. Feet of neighbors touch.
const CASES = [[0, 0], [1, 0], [0, 1], [1, 1]], keys = range(4, (k) => ["a" + k, "b" + k]);
const TREE = [[0, 0], [1, 0], [0, 0], [1, 1]];
const set = (list) => Object.fromEntries(list.flatMap(([a, b], k) => [["a" + k, a], ["b" + k, b]]));
/** Where machine k stands: in a row, or two by two on a phone. In the tree they always stand in a row. */
const HIGH = 585, home = (k, tall, tree) => (!tall ? [(k - 1.5) * STEP, 0] : tree ? [(k - 0.5) * STEP, 0] : [((k % 2) - 0.5) * STEP, k > 1 ? -HIGH : 0]);
// a phone can look at the tree from further round, so that it is narrow and tall like the screen
const blank = { look: { ink: "#000", edge: "#000" } }, view = (s, tall) => ({ yaw: s.yaw + (tall ? s.round : 0), pitch: s.pitch }), cam = (s, tall) => space(blank, view(s, tall));
const around = (yaw, pitch, pts) => { const q = pts.map(space(blank, { yaw, pitch }).p), x = q.map((p) => p[0]), y = q.map((p) => p[1]), x0 = Math.min(...x), y0 = Math.min(...y); return [x0, y0, Math.max(...x) - x0, Math.max(...y) - y0]; };
/** The same view of one machine, wide and tall: corners [x0, z top, x1, z bottom] from the middle of its two discs. They can depend on the length of the rod. */
const at1 = (wide, high = wide, k = 1) => { const f = (tall, of) => { const [x, z] = home(k, tall), [a, b, c, d] = of(rodOf(tall)); return around(V, 18, [[x + a, 0, z + b], [x + c, 0, z + d]]); }; return { frame: f(false, wide), tall: f(true, high) }; };
const whole = (r) => [L, 104, RIGHT, -r + LOW];

// ---- Signals. A switch runs from 0 (off) to 4 (on), and a change runs down the tree in order. On the way up (dir 1) its disc turns between 0 and 1, its notch lets the bar down between 1 and 2, and the bars of the next storeys fall between 2 and 3, and 3 and 4.
// On the way back (dir -1) the disc at the top still moves first. Its rim pushes the bar up as it turns, and the storeys below follow at once.
const pass = (or, a, b) => lerp(Math.min(a, b), Math.max(a, b), phase(or, 0.5, 1)), lift = (x, n, dir) => (dir > 0 ? drop(x - 1 - n) : 1 - smooth(part(4 - x, 0.15 + 0.2 * n, 1.1 + 0.2 * n))), state = (x, dir) => ({ turn: smooth(clamp(dir > 0 ? x : (x - 2.7) / 1.3)), free: lift(x, 0, dir) });
// Under the last lines of the story one switch at a time flips by itself: the fifth on, the first on, the fifth off, the first off. The red switch goes off, on, and then stays on.
const RIPPLE = 3.6, chain = (t) => { const k = Math.floor(t / RIPPLE) % 4, u = 4 * part(t % RIPPLE, 0.8, 3); return { a0: [0, u, 4, 4 - u][k], a2: [u, 4, 4 - u, 0][k], dir: k < 2 ? 1 : -1 }; };
// A grip lets go of its number in a quarter of a second, too fast to follow. While the clock runs, the machine takes its own time over it.
const hand = { on: false, t: 0, dir: 1, x: {}, goal: {}, was: {} };
/** How far the disc of one switch has turned. The page also asks this about places a grip could go, so it only looks and changes nothing. */
const turned = (s, key) => (hand.on && keys.flat().every((k) => s[k] === hand.was[k]) ? state(hand.x[key], hand.dir) : state(4 * s[key], 1)).turn;
function signals(s, t) {
  const all = keys.flat(), by = s.hand > 0.999, dt = t - hand.t, held = by && hand.on;
  if (held && dt > 0 && dt < 0.25) {
    for (const k of all) { const g = +(s[k] > 0.5), d = g ? 1 : -1; if (g === hand.goal[k]) continue; hand.goal[k] = g; if (d === hand.dir) continue;
      hand.dir = d; for (const q of all) if (q !== k) hand.x[q] = 4 * hand.goal[q]; const x = hand.x[k]; hand.x[k] = d > 0 ? Math.max(0, (x - 2.7) / 1.3) : x >= 1 ? 4 : 2.7 + 1.3 * x; }
    for (const k of all) hand.x[k] += clamp(4 * hand.goal[k] - hand.x[k], -3.2 * dt, 2.3 * dt);
  } else if (!held || dt !== 0 || all.some((k) => s[k] !== hand.was[k])) { hand.dir = 1; for (const k of all) { hand.x[k] = 4 * s[k]; hand.goal[k] = +(s[k] > 0.5); } }
  for (const k of all) hand.was[k] = s[k]; hand.t = t; hand.on = by;
  const m = phase(s.big, 0.9, 1), c = chain(t); return { dir: m > 0 ? c.dir : hand.dir, X: keys.map((q) => q.map((k) => (m > 0 && k in c ? lerp(hand.x[k], c[k], m) : hand.x[k]))) };
}
// Some screens run by a clock: first a disc turns, then its notch lets the bar down. When it turns back, its rim lifts the bar right away.
const move = (from, to, u) => (from === to ? { turn: to, free: to } : to ? { turn: smooth(part(u, 0, 0.45)), free: drop(part(u, 0.45, 0.8)) } : { turn: 1 - smooth(part(u, 0, 0.45)), free: 1 - smooth(part(u, 0, 0.28)) });
const clock = (t, list, every) => { const k = Math.floor(t / every), n = list.length; return move(list[k % n], list[(k + 1) % n], part(t - k * every, every - 1.3, every)); };
const LOOP = [[1, 0], [1, 1], [0, 1], [0, 0]], blend = (a, b, u) => (u ? { turn: lerp(a.turn, b.turn, u), free: lerp(a.free, b.free, u) } : a);

const HX = home(0, false)[0], TX = home(0, true)[0], rw = rodOf(false), rt = rodOf(true);
const row = { yaw: -20, pitch: 12, row: 1 }, four = { frame: around(-20, 12, [[HX + L, 0, 104], [HX + 3 * STEP + RIGHT, 0, -rw + LOW]]), tall: around(-20, 12, [[TX + L, 0, 104], [TX + STEP + RIGHT, 0, -HIGH - rt + LOW]]), room: [0.045, 0.125, 0.965, 0.775], tallRoom: [0.02, 0.115, 0.97, 0.845] };
const half = { frame: around(V, 18, [[HX + L, 0, 104], [HX + STEP + RIGHT, 0, -2 * rw + LOW]]), tall: around(-32, 18, [[TX + L, 0, 104], [TX + STEP + RIGHT, 0, -2 * rt + LOW]]), room: [0.04, 0.11, 0.62, 0.96], tallRoom: [0.02, 0.115, 0.98, 0.865] };
export default {
  ask: "How can two switches decide a third?",
  live: true, still: 0, thumb: 0, strip: [1, 3, 7, 10],
  opening: { yaw: V, pitch: 18, round: 0, ...set([[0, 0], [0, 0], [0, 0], [0, 0]]), or: 0, card: 1, row: 0, net: 0, big: 0, not: 0, first: 0, run: 0, roll: 0, flip: 0, hand: 0 },
  ...at1(whole),
  title: { set: { a1: 1, or: 1, card: 2, run: 1 }, ...at1((r) => [L, 104, RIGHT, -r - 74], (r) => [L + 14, 104, RIGHT - 8, -r + LOW]), room: [0.4, 0.085, 0.97, 1.05], tallRoom: [0.03, 0.105, 0.98, 0.815] },
  beats: [
    { say: "A copper bar rests on two switches. Both are off, and so is the red one below.", at: "r", room: [0.04, 0.13, 0.6, 0.94], tallRoom: [0.03, 0.115, 0.99, 0.85] },
    { say: "Turn one on and its notch comes up. The bar stays where it is, because the other switch still holds it up.", at: "l", set: { a1: 1 }, ...at1(() => [-165, 104, 165, -120], () => [-158, 104, 158, -372]), tallRoom: [0, 0.115, 1, 0.83] },
    { say: "Turn both on, and the falling bar turns on the red switch.", at: "r", set: { a1: 1, b1: 1 }, ...at1(whole), tallRoom: [0.03, 0.115, 0.99, 0.85] },
    { say: "A rod under the bar does the turning. It has teeth, and they roll the red switch over on the way down.", at: "l", set: { a1: 1, b1: 1, roll: 1 }, ...at1((r) => [-186, -r + 74, 22, -r - 112], (r) => [-172, -r + 140, 26, -r - 124]), room: [0.385, 0.06, 0.96, 0.96], tallRoom: [0, 0.1, 1, 0.84] },
    { say: "Two switches can stand in only four ways. This bar falls in one of them, when both are on. That is called an AND gate.", at: "bl", set: { ...set(CASES), ...row, card: 0 }, ...four },
    { say: "Take off the clamp that kept the bar level. The bar can tip, so one notch is enough to let it down.", at: "r", set: { ...set(CASES), or: 1 }, ...at1(() => [-165, 104, 200, -110], (r) => [-176, 104, 140, -r - 60]), tallRoom: [0, 0.12, 1, 0.83] },
    { say: "This time three of the four ways turn on the red switch. One or the other or both will do. That is an OR gate.", at: "bl", set: { ...set(CASES), ...row, or: 1, card: 2 }, ...four },
    { say: "Put the red switch in the other way up. It starts on, and a falling bar turns it off. Every answer is flipped, and that is called NOT.", at: "l", set: { or: 1, card: 2, not: 1, first: 1, flip: 1 }, ...at1(whole, whole, 0), room: [0.4, 0.115, 0.96, 0.95], tallRoom: [0.03, 0.115, 0.99, 0.815] },
    { say: "The answer is a switch too, so it can hold up the next bar.", size: "l", at: "l", set: { ...set(TREE), or: 1, card: 2, net: 1 }, frame: around(V, 18, [[HX - SIDE - 90, 0, -82], [HX + STEP + 20, 0, -rw + LOW]]), room: [0.38, 0.122, 0.99, 0.922], tall: around(V, 18, [[TX - SIDE - 86, 0, -62], [TX + STEP - 10, 0, -rt - 400]]), tallRoom: [0, 0.09, 1, 0.9] },
    { say: "Each bar falls or stays up by the two switches under it, so one flip at the top can run all the way down. Enough gates, joined up, can follow any yes-or-no rule.", at: "l", set: { ...set(TREE), or: 1, card: 2, net: 1, big: 1, round: -27 }, frame: around(V, 18, [[HX + L, 0, 104], [HX + 3 * STEP + RIGHT, 0, -3 * rw + LOW]]), room: [0.34, 0.105, 0.97, 0.985], tall: around(V - 27, 18, [[TX + L, 0, 104], [TX + 3 * STEP + RIGHT, 0, -3 * rt + LOW]]), tallRoom: [0.03, 0.105, 0.955, 0.86] },
  ],
  play: { say: "Flip one more switch at the top so that the red one turns on. Two of the three will do it, and one won't.", at: "r", set: { big: 0, hand: 1, round: -6 }, ...half },
  handles: [0, 1].flatMap((k) => [0, 1].map((i) => {
    const key = keys[k][i], mid = (env) => { const [x, z] = home(k, env.tall); return [x + (i - 0.5) * GAP, 0, z]; };
    return { key, min: 0, max: 1, step: 1, glide: true, from: 11, label: `Top switch ${k * 2 + i + 1}`, value: (s) => `Top switch ${k * 2 + i + 1} is ${s[key] > 0.5 ? "on" : "off"}. The red switch is ${Math.max(s.a0, s.b0) > 0.5 && Math.max(s.a1, s.b1) > 0.5 ? "on" : "off"}`, at: (s, env) => cam(s, env.tall).p(notchAt(mid(env), turned(s, key))), drag: (p, s, env) => +(p[1] < cam(s, env.tall).p(mid(env))[1] + (s[key] > 0.5 ? 10 : -10)) };
  })),
  draw(g, s, env) {
    const { look, tall, t = 0 } = env, ROD = rodOf(tall), w = space(g, view(s, tall)), run = phase(s.run, 0.6, 1), roll = phase(s.roll, 0.7, 1), flip = phase(s.flip, 0.7, 1), big = s.big, net = s.net;
    // what every top switch is doing, and what its gate passes on
    const { X, dir } = signals(s, t), own = X.map((q) => q.map((x) => state(x, dir))), next = X.map(([a, b]) => pass(s.or, a, b));
    own[1] = own[1].map((v, i) => blend(blend(v, clock(t, LOOP.map((q) => q[i]), 2.6), run), clock(t, [1, 0], 2.4), roll)); own[0] = own[0].map((v, i) => blend(v, clock(t, [0, i ? 0 : 1], 2.4), flip));
    const outs = own.map((q) => { let r; const f = [q[0].free, q[1].free], level = Math.min(...f), tip = phase(s.or, 0.5, 1); r = (lerp(level, f[0], tip) + lerp(level, f[1], tip)) / 2; return clamp(2 * r); });
    // machines come in from the sides, one after another
    const come = (u, from, late = 0) => (1 - phase(u, 0.06 * late, 0.82 + 0.06 * late)) * from, far = range(4, (k) => (k === 1 ? come(1 - s.first, 1400) : k === 0 ? come(Math.min(1, s.row + s.first + net), -1400) : tall && !net ? come(s.row, k === 2 ? -1200 : 1200, k - 1) : come(Math.max(s.row, big), 1500, net ? 0 : k - 1)));
    const place = range(4, (k) => { const [x, z] = home(k, tall, net > 0); return [x + far[k], z]; }), seen = far.map((x, k) => Math.abs(x) < (k < 2 ? 1399 : 1199));
    const third = (x, z, n, on, u) => disc(w, look, { at: [x - SIDE, -n * AHEAD, z - ROD], on, color: mix(look.signal, look.amber, u), hot: u < 0.5, third: true }), foot = (x0, x1, z) => beam(w, look, x0, x1, z - ROD);
    const shade = (x, z, k) => { if (k < 0.01) return; const c = w.p([x + (L + RIGHT) / 2, 0, z - ROD + LOW]); g.shadow([c[0] + 16, c[1] + 12], 180, 42, 0.5 * k); };
    range(4, (k) => {
      if (!seen[k]) return; const [x, z] = place[k], at = [x, 0, z];
      shade(x, z, 1 - phase(net, 0, 0.35));
      posts(w, look, x, z, ROD); beam(w, look, x - 130, x + 130, z); holder(w, look, x, z, ["AND", "", "OR"], s.card); foot(x + L, x + RIGHT, z);
      own[k].forEach((v, i) => disc(w, look, { at: [x + (i - 0.5) * GAP, 0, z], on: v.turn }));
      bar(w, look, { at, gap: GAP, free: own[k].map((v) => v.free), or: s.or, off: phase(s.or, 0.05 * k, 0.8 + 0.05 * k), rod: ROD });
      const over = k ? 0 : phase(s.not, 0, 0.45); // the disc is put in the other way up
      third(x, z, 1, lerp(outs[k], 1 - outs[k], over), +(net > 0 && over < 0.5));
      if (!k && s.not > 0.001) holder(w, look, x - SIDE + 1300 * (1 - phase(s.not, 0.1, 0.9)), z - ROD, ["NOT"]);
    });
    // the gates that answers feed: the storey below comes up from under the page, and the bar comes in from the side and settles
    if (net > 0) {
      const c = (home(0, tall)[0] + home(1, tall)[0]) / 2 - SIDE, rise = (u, from = -800) => from * (1 - phase(u, 0.1, 0.8)), arrive = (u, from) => [from * (1 - phase(u, 0.2, 0.85)), 46 * (1 - phase(u, 0.85, 1))], ends = next.map((v) => lift(v, 1, dir));
      const storey = (x, n, free, or, low, slip, slide, u, not) => { // slip: how far the beam with its name still has to come
        const z = -n * ROD; posts(w, look, x, z, ROD, low); holder(w, look, x + slip, z, [or ? "OR" : "AND"]); shade(x, z + low, 1 - u);
        const a = bar(w, look, { at: [x, -n * AHEAD, z], gap: n * STEP, free, or, rod: ROD, slide, low }); third(x, z + low, n + 1, not ? 1 - a.out : a.out, u);
      };
      storey(c, 1, ends.slice(0, 2), 0, rise(net), arrive(net, -1500)[0], arrive(net, -1500), big); foot(c + L, c + RIGHT, rise(net) - ROD);
      if (big > 0) {
        const dx = far[2], d = c + 2 * STEP + dx, f = c + STEP - SIDE, over = [[0, 1], [2, 3]].map(([i, j], k) => { const v = lift(pass(0, next[i], next[j]), 2, dir); return k ? 1 - v : v; });
        storey(d, 1, ends.slice(2), 0, 0, 0, [0, 0], 1, true); foot(c + RIGHT + dx, d + RIGHT, -ROD); holder(w, look, d - SIDE, -2 * ROD, ["NOT"]);
        storey(f, 2, over, 1, rise(big, -1500), dx, arrive(big, 1900), 0); foot(f + L, f + RIGHT, rise(big, -1500) - 2 * ROD);
      }
    }
    w.done();
  },
  notes: {
    answer: "Each switch holds a bar up or lets it fall. In an AND gate both must let go before the third switch turns on. In an OR gate one is enough. A NOT turns the answer around. The third switch is like the other two, so gates can be joined to follow any rule made of yes and no.",
    meet: [
      ["A microwave oven", "It starts when the door is shut and you press the button. If either one is missing, nothing happens. That is an AND gate."],
      ["The light inside a car", "Open the left door or the right door and the light comes on. That is an OR gate."],
      ["Inside a chip", "Real gates have no bars or teeth. They are made of transistors, tiny switches that electricity turns on and off. An AND gate on a chip usually takes six of them."],
    ],
    number: ["4,100", "An early version of the computer for the Apollo Moon flights had about 4,100 chips, each with one gate. Every gate was the same kind, an OR gate with its answer flipped. Joined in the right way, that one kind can do the work of all the others."],
    wrong: ["OR means one or the other, but not both.", "In a restaurant, soup or salad means pick one. An OR gate is on for one, for the other and also for both. The gate that is on for only one of the two is a different kind, called XOR."],
    about: { name: "Logic gate", wiki: "https://en.wikipedia.org/wiki/Logic_gate" }, see: ["computing/adder", "computing/bit", "electricity/transistor"],
  },
};
