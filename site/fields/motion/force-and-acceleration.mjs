import { add, clamp, lerp, part, range, smooth, turn } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { FRONT, beam, cart, cartTop, cast, floor, force, marble, print, rod, screw, spring, wall, weight } from "./parts.mjs";

// One newton on one kilogram adds 100 cm/s of speed every second. A light flashes every fifth of a second, five times.
const STEP = 0.2, N = 5, T = N * STEP, gain = (F, M) => (100 * F) / M, gone = (a, t) => (a * t * t) / 2;
const H = 2.5, MY = -11.5, LONG = 21, PITCH = 6, CARD = 18, mark = (F) => 5 + 4.5 * F; // the paper is 5 cm wide. The spring gives 4.5 cm for every newton
// The first pieces are 2, 6, 10, 14 and 18 cm. A straight rod can touch all five corners, and it reaches the shelf where the speed was zero.
const SLOPE = Math.atan2(4, PITCH), ROD = 40;
/** Where weight i is: on the floor (0), on the cart (1), or on its way. xc: the middle of the cart. */
const spot = (i, p, xc) => { const e = smooth(p); return [lerp(20 + i * 6.4, xc - 0.2 + i * 6, e), lerp(6, -9.1, e) - 9 * Math.sin(Math.PI * e)]; };

/** The reader's own run: seconds since the cart was let go (-1 while it waits) and how far it has come. It brakes, then rolls back. */
const ride = (s, env) => { const go = env.since.go < 60 ? env.since.go : -1, a = gain(s.pull, 1 + s.one + s.two), t = clamp(go, 0, T); return { go, x: (gone(a, t) + (go > T ? a * T * 0.12 * (1 - Math.exp((T - go) / 0.12)) : 0)) * (1 - smooth(part(go, 1.8, 3))) }; };

/** Paper measuring tape in centimeter squares, lying along x and then turned by rot. from: the mark at its start. cap: how much longer it is than the piece before. */
function paper(g, look, { at, rot = 0, L, cap = 0, red = 1, color, words = 0, from = 0 }) {
  const a = rot ? 0 : Math.max(0, g.env.view[0] - at[0] - 1), b = rot ? L : Math.min(L, g.env.view[2] - at[0] + 1), n0 = Math.floor(a + from); if (b <= a) return;
  const cm = range(Math.ceil(b + from) - n0, (i) => i + n0), fit = (n) => clamp(n - from, a, b), sheet = (c, lit, low) => g.linear([0, -H], [0, H], [[0, shade(c, lit)], [0.2, c], [1, shade(c, low)]]);
  g.with({ at, rot }, () => {
    g.rect(a, -H, b - a, 2 * H, { fill: sheet(color, 0.28, -0.1) }); if (cap && red > 0) g.rect(L - cap, -H, cap * red, 2 * H, { fill: sheet(look.marble, 0.2, -0.12) }).line([L - cap, L - cap * (1 - red)].map((x) => [[x, -H], [x, H]]), { stroke: look.edge, width: 1 });
    g.poly(cm.filter((n) => n % 2 === 0).map((n) => [[fit(n), H - 0.75], [fit(n + 1), H - 0.75], [fit(n + 1), H], [fit(n), H]]), { fill: look.edge, alpha: 0.86 }).line([[a, H - 0.75], [b, H - 0.75]], { stroke: look.edge, width: 1, alpha: 0.8 });
    if (g.px < 0.13) for (const n of cm) if (n > 0 && n % 10 === 0 && n - from > a + 0.8 && n - from < b - (cap || 0) - 0.8) g.type(String(n), [n - from, H - 1.55], 1.05, { fill: look.edge, alpha: 0.8 });
    g.rect(a, -H, b - a, 2 * H, { stroke: look.edge, width: 1.3 });
  });
  const near = g.px < 0.035; if (words > 0 && cap / g.px > 17) g.type("+" + +cap.toFixed(1) + (near ? " cm" : ""), add(at, [-0.4, sign(L, cap)]), Math.min(near ? 1.45 : 2.1, cap * 0.66), { fill: look.cream, weight: 600, alpha: words });
}
const sign = (L, cap) => -(L - Math.min(cap / 2, 1.75)); // how high the number sits on a standing piece
/** The scale behind the spring, in newtons. */
function card(g, look, x) {
  const y0 = -8.7, y1 = -2.8, c = mix(look.wood, look.cream, 0.55); g.poly([[x, y0], [x + CARD, y0], [x + CARD + 0.5, y0 - 0.34], [x + 0.5, y0 - 0.34]], { fill: shade(c, 0.5), stroke: look.edge, width: 1.1 }).poly([[x + CARD, y0], [x + CARD + 0.5, y0 - 0.34], [x + CARD + 0.5, y1 - 0.34], [x + CARD, y1]], { fill: shade(c, -0.3), stroke: look.edge, width: 1.1 }).rect(x, y0, CARD, y1 - y0, { fill: g.linear([0, y0], [0, y1], [[0, shade(c, 0.12)], [1, shade(c, -0.08)]]), stroke: look.edge, width: 1.3 });
  g.line(range(27, (i) => [[x + mark(i / 10), -5.1], [x + mark(i / 10), -5.1 + (i % 10 ? (i % 5 ? 0.4 : 0.62) : 0.85)]]), { stroke: look.edge, width: 1.1, cap: "butt" }); for (const i of [0, 1, 2]) g.type(String(i), [x + mark(i), -3.55], 1.15, { fill: look.edge, weight: 600 }); screw(g, look, [x + CARD - 1.2, y0 + 1.1], 0.4, 0.9);
}

const near = { room: [0.034, 0.1, 0.966, 0.985], frame: [-11, -34, 84, 46], tall: [-9, -50, 46, 62] }, whole = { room: [0.034, 0.13, 0.966, 0.985], frame: [-11, -47, 84, 59], tall: [-9, -60, 46, 78] };
export default {
  ask: "What does a steady pull do?",
  thumb: 8, strip: [1, 2, 4, 8],
  opening: { t: 0.8, up: 0, b: 0, c: 0, d: 0, bx: 0, cx: 0, arrow: 0, words: 0, hand: 0, pull: 1, one: 0, two: 0 },
  frame: whole.frame, tall: whole.tall,
  title: { set: {}, frame: [17.7, -19.3, 50.5, 29.6], tall: [15.6, -46, 42, 65], tallRoom: [0, 0.24, 1, 1], at: "tl" },
  beats: [
    { say: "A spring pulls a cart. It stays stretched to the same mark all the way, so the pull never changes.", at: "tl", set: { t: 0.72, arrow: 1 }, frame: [39, -15.8, 26, 15.4], tall: [41, -18, 20, 20] },
    { say: "A light flashes five times a second. Between one flash and the next, the cart gets farther every time.", at: "bl", set: { t: T, arrow: 1 }, frame: [-6, -23.4, 94, 41.4], room: [0.034, 0.07, 0.966, 0.73], tall: [5, -58, 50, 77] },
    { say: "Cut the tape at every flash, and the pieces make a staircase.", size: "l", at: "tl", ...near, set: { t: T, up: 1 } },
    { say: "Every step is taller than the last by the same red part. In every fifth of a second the cart gains the same speed. Gaining speed is called acceleration.", at: "tl", set: { t: T, up: 1, words: 1 }, frame: [40, -29, 34, 19], tall: [8, -44, 26, 34] },
    { say: "Stretch the spring twice as far, and it pulls twice as hard. On the blue tape every red part is twice as long.", at: "tl", ...whole, set: { t: T, up: 1, words: 1, b: 1, arrow: 1 } },
    { say: "Go back to the first pull, and set a kilogram of brass on the one-kilogram cart. There is twice as much to move, and on the yellow tape the red parts are half as long.", at: "tl", ...near, set: { t: T, up: 1, words: 1, b: 1, bx: 1, c: 1, arrow: 1 } },
    { say: "Pull twice as hard on twice the load, and the first staircase is back. Without air, a heavy stone falls no faster than a light one for the same reason. It is pulled harder, but there is more of it to move.", at: "tl", ...near, set: { t: T, up: 1, words: 1, b: 1, bx: 1, c: 1, cx: 1, d: 1, arrow: 1 } },
    { say: "Any push or pull is called a force. This one keeps adding speed for as long as it lasts. Pull harder, and it adds more. Load the cart, and there is more to move, so it adds less.", at: "l", set: { t: T, up: 1, words: 1, b: 1, c: 1, d: 1, arrow: 1 }, frame: [36.6, -48.9, 38, 43.5], tall: [-5, -60, 40, 67] },
  ],
  play: { say: "Drag the ring, load the cart with the weights, then let go. Find two ways to make the new stairs touch the brass rod.", at: "tl", room: whole.room, frame: [-11, -50.5, 84, 62], tall: [-9, -63, 46, 72], tallRoom: [0.05, 0.245, 0.95, 0.815], set: { hand: 1, words: 1, pull: 1.6 } },
  handles: [
    { key: "pull", min: 0.4, max: 2.2, label: "How hard the spring pulls, in newtons", value: (s) => { const M = 1 + s.one + s.two; return `A pull of ${s.pull.toFixed(1)} newtons on ${M} ${M > 1 ? "kilograms" : "kilogram"}. Each step is ${((4 * s.pull) / M).toFixed(1)} centimeters taller than the last. On the first staircase it was 4`; }, from: 9, at: (s, env) => [ride(s, env).x + 7 + LONG / 2 + mark(s.pull) + 1.3, -6.95], drag: (p) => (p[0] - 8.3 - LONG / 2 - 5) / 4.5 },
    ...["one", "two"].map((key, i) => ({ key, min: 0, max: 1, step: 1, label: i ? "Second weight on the cart" : "First weight on the cart", from: 9, at: (s) => add(spot(i, s[key], 7), [0, -7.2]), drag: (p) => part(p[0], 20 + i * 6, 8 + i * 6) })),
  ],
  buttons: [{ name: "go", label: "Let go", from: 9, lasts: 3.2 }],
  draw(g, s, env) {
    const { look } = env, v = env.view, far = v[2] + 12, own = s.hand > 0.5, { go, x: rode } = own ? ride(s, env) : { go: -1 }, waits = own && go < 0;
    // The four runs of the story, then the reader's own. p: how far a run has come. Its tape comes in, the cart runs, the tape goes off to the right, and comes back as stairs. out: how far the stairs have slid along their groove, off the page
    const all4 = part(s.hand, 0, 0.45), four = [{ F: 1, M: 1, color: look.cream, d: 1, t: s.t, up: s.up, back: part(s.up, 0.15, 0.75), here: 1, out: all4 }, ...[[s.b, 2, 1, look.sea, 3, s.bx], [s.c, 1, 2, mix(look.brass, look.cream, 0.36), -3, s.cx], [s.d, 2, 2, mix(look.steel, look.cream, 0.35), -1, 0]].map(([p, F, M, color, d, x]) => ({ F, M, color, d, p, t: T * part(p, 0.2, 0.46), up: 0, back: part(p, 0.52, 0.86), here: part(p, 0, 0.18), gone: part(p, 0.48, 0.74), out: Math.max(all4, part(x, 0, 0.5), 1 - part(p, 0.62, 1)) }))];
    const mine = { F: s.pull, M: 1 + s.one + s.two, color: look.cream, d: 1, own, t: clamp(go, 0, T), here: part(s.hand, 0.5, 1), out: 1 - part(s.hand, 0.5, 1) }, now = own ? mine : four.findLast((r, i) => !i || r.p > 0), a = gain(now.F, now.M), ends = range(N + 1, (k) => gone(a, k * STEP));
    const pull = lerp(1 + part(s.b, 0, 0.2) - part(s.c, 0, 0.2) + part(s.d, 0, 0.2), s.pull, smooth(s.hand)), load = [Math.max(part(s.c, 0, 0.2) * (1 - s.hand), s.one), s.two];
    const X = own ? rode : gone(a, now.t) * (1 - smooth(now.back)), xc = X + 7, hook = xc + LONG / 2, tip = hook + mark(pull), free = smooth(clamp(X / 2.5));

    // The shelf and its four grooves. pieces: one run cut up. m goes from 0, still on the wall, to 1, standing
    const put = smooth(part(s.up, 0, 0.35)), rack = env.tall ? [-1, -22 - (1 - put) * (v[3] - v[1])] : [38 + (1 - put) * (v[2] - v[0]), -9], P = wall(rack);
    const pieces = (r) => { const q = gain(r.F, r.M), e = range(N + 1, (k) => gone(q, k * STEP)); return range(N, (i) => { const k = i + 1, L = e[k] - e[i], m = r.own ? (go < 0 ? 1 : smooth(part(go, k * STEP + 0.05, k * STEP + 0.6))) : r.p === undefined ? smooth(part(r.up, 0.1 + i * 0.08, 0.46 + i * 0.08)) : 1, to = P((k - 0.5) * PITCH, r.d); return { k, L, m, cap: i ? L - (e[i] - e[i - 1]) : 0, red: part(m, 0.55, 1), at: [lerp(e[i], to[0], m), lerp(MY, to[1], m) - Math.sin(Math.PI * m) * 5], rot: (-Math.PI / 2) * m, color: r.color, from: e[i] }; }); };
    const all = (own ? [mine] : four).map((r) => ({ r, list: pieces(r) })), here = all.find(({ r }) => r === now).list;

    // The tape on the wall, whole until it is cut, with a print of the marble for every flash
    const uncut = own ? go < 0 : !now.up, slide = (1 - smooth(now.here) + smooth(now.gone ?? 0)) * far, off = smooth(own ? part(go, T, T + 0.5) : part(now.up, 0, 0.5)) * far, strip = (x, from, L) => ({ at: [x, MY], from, L, color: now.color });
    const flat = [...(uncut ? [strip(slide - 3, -3, 400)] : [strip(slide - 3 - off, -3, 3), ...here.filter((q) => !q.m).map((q) => ({ ...q, at: add(q.at, [slide, 0]) })), strip(slide + ends[N] + off, ends[N], 400)]), ...(go > 2 ? [strip((1 - smooth(part(go, 2, 3))) * far - 3, -3, 400)] : [])];
    cast(g, look, flat.map(({ at: [x], L }) => [[x, MY - H], [x + L, MY - H], [x + L, MY + H], [x, MY + H]]), { off: [0.7, 0.8], strength: 0.16 }); for (const q of flat) paper(g, look, q); for (const q of flat) if (q.from === -3) screw(g, look, [q.at[0] + 0.9, MY - 1.6], 0.36, 0.5);
    for (let k = 0; k <= N; k++) { const q = here[Math.max(0, k - 1)], m = waits || now.p !== undefined ? 0 : q.m; if (k * STEP < now.t - 1e-6 && m < 0.6) print(g, look, k && m ? add(q.at, [Math.cos(q.rot) * q.L, Math.sin(q.rot) * q.L]) : [ends[k] + slide - (k ? 0 : off), MY], { alpha: (1 - part(m, 0.1, 0.6)) * (0.5 + 0.5 * clamp((ends[k] - (ends[k - 1] ?? 0)) / 6)) }); }

    floor(g, look);
    if (put > 0) {
      const o = { from: P(-3.6), to: [Math.max(v[2], rack[0]) + 9, rack[1]], thick: 3, deep: 11, seed: 5 }, grooves = [3, 1, -1, -3], lay = smooth(part(s.up, 0.8, 1)), foot = P(-H, 1), end = (th) => add(foot, [Math.cos(th) * ROD - Math.sin(th) * 0.3, -Math.sin(th) * ROD - Math.cos(th) * 0.3]);
      if (env.tall) cast(g, look, [[o.from, o.to, add(o.to, [0, 2.8]), add(o.from, [0, 2.8])]], { off: [1.6, 2.4], strength: 0.2 }); else g.shadow([o.from[0] + 37, rack[1] + 4.6], 40, 1.3, 0.45);
      beam(g, look, o); g.line(grooves.map((d) => [P(-1, d), [o.to[0], P(0, d)[1]]]), { stroke: shade(look.wood, -0.6), thick: 0.24 }).line(grooves.map((d) => [P(-1, d - 0.4), [o.to[0], P(0, d - 0.4)[1]]]), { stroke: shade(look.wood, 0.8), width: 1 });
      const over = (q) => 4 * q.k - 0.33 + sign(q.L, q.cap), row = (l, out, d) => { // over: how far the rod passes above a number
        const dx = smooth(out) * (v[2] - rack[0] + 6), q = l.map((e) => ({ ...e, at: add(e.at, [dx, 0]), words: s.words * (d < 1 || dx ? 1 : clamp((Math.abs(over(e)) - 1.4) / 0.6)) })); if (out === 1) return;
        cast(g, look, q.filter(({ L }) => L > 1.6).map(({ at, L }) => [[-H, -1.3], [H, -1.3], [H, -L], [-H, -L]].map((c) => add(at, c))), { off: [1.1, 1.3], strength: 0.17 }); for (const e of q) paper(g, look, e);
      };
      for (const d of grooves) {
        for (const { r, list } of all) if (r.d === d) { row(list.filter((q) => q.m === 1), r.out, d); for (const q of list) if (q.m > 0 && q.m < 1) paper(g, look, q); }
        if (d === 1 && go >= 0 && go < 0.4) row(pieces({ ...mine, own: 0, up: 2 }), go / 0.4, d);
        if (d === 1) { rod(g, look, add(foot, [-Math.sin(SLOPE * lay) * 0.3, -Math.cos(SLOPE * lay) * 0.3]), end(SLOPE * lay), 0.55, look.brass); screw(g, look, add(foot, [-0.1, -0.35]), 0.62, 0.6 - SLOPE * lay); }
      }
    }

    // The cart with its marble, the catch that holds it, and the spring that pulls it
    const brass = (i) => { const at = spot(i, load[i], xc), q = space(g, { ...FRONT, at }); g.shadow(add(at, [0.3, 0.1]), 3.7, 0.9, 0.4 * (1 - Math.sin(Math.PI * smooth(load[i])))); weight(q, look, { label: "1 kg" }); q.done(); };
    space(g, { ...FRONT, at: [0, 0] }).box({ at: [-7.6, 0, 0], size: [2.4, 4.4, 5.6], color: look.steel }).done();
    marble(g, look, { at: [X, MY] }); cart(g, look, { at: [xc, 0], x: X, long: LONG, high: 6 });
    space(g, { ...FRONT, at: cartTop({ at: [xc, 0], high: 6 }) }).lathe({ at: [-7, 0, 0], profile: [[1.1, 0], [1.5, 0.15], [1.75, 0.8], [1.95, 1.4], [1.8, 1.4]], n: 30, color: look.brass, gloss: 0.5 }).done();
    const A = [-7.6, -5.4]; g.poly([[-0.7, -0.42], [5, -0.42], [5, 1.5], [4.3, 1.5], [4.3, 0.38], [-0.7, 0.38]].map((q) => add(A, turn(q, -2.2 * free))), { fill: look.brass, stroke: look.edge, width: 1.2 }); screw(g, look, A, 0.6, 0.6 - free, look.steel);
    card(g, look, hook); g.line([[tip + 2.3, -6.95], [v[2] + 9, -6.95]], { stroke: look.edge, thick: 0.3 + 2.2 * g.px }).line([[tip + 2.3, -6.95], [v[2] + 9, -6.95]], { stroke: look.cream, thick: 0.3 });
    const w = space(g, { ...FRONT, at: [0, 0] }); spring(w, look, { from: [hook, 0, 7.15], to: [tip, 0, 7.15], r: 1.1, turns: 9, wire: 0.17 }).done(); g.poly([[tip - 0.16, -7], [tip + 0.16, -7], [tip, -5.15]], { fill: look.edge }).circle([tip + 1.3, -6.95], 1.15, { stroke: look.edge, thick: 0.46 + 2.4 * g.px }).circle([tip + 1.3, -6.95], 1.15, { stroke: look.brass, thick: 0.46 });
    [1, 0].forEach(brass);
    if (s.arrow > 0 || s.hand > 0) { const f = pull * Math.max(s.arrow, s.hand); force(g, look, { at: [hook + 1, -11], dir: [1, 0], size: f, per: 8, thick: 1.1, alpha: clamp(f * 2) }); }
  },
  notes: {
    answer: "It keeps adding speed if nothing holds it back. A cart pulled by a spring that is always stretched the same does not settle at one speed. It gains the same amount every second, for as long as the pull lasts. Pull twice as hard and it gains twice as much. Make the cart twice as heavy and it gains half. This is Newton's second law of motion.",
    meet: [["A full shopping cart", "The same push that sends an empty cart off at a run barely starts a full one. There is more to speed up, and more to stop at the end of the aisle."], ["The Moon rocket", "The Saturn V shut down one of its first five engines early. It had burned so much fuel, and grown so light, that the same push was speeding it up too hard."], ["The kick at takeoff", "A plane's engines go to takeoff power at the start of the runway and stay there. You are pressed into your seat the whole way, because the plane gains speed the whole way."]],
    number: ["1 newton", "About the weight of a small apple resting on your hand. Pull a kilogram that hard, with nothing in the way, and every second it goes another meter a second faster."],
    wrong: ["A steady push gives a steady speed.", "It gives a steady gain in speed. A car holds one speed on the highway because the air and the road push back as hard as the engine pushes on."],
    about: { name: "Newton's laws of motion", wiki: "https://en.wikipedia.org/wiki/Newton%27s_laws_of_motion" }, see: ["motion/free-fall", "motion/inertia", "spaceflight/rocket-thrust"],
  },
};
