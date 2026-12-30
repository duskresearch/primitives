import { clamp, lerp, mod, part, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { HOP, flash, lightClock, person, sheet, stars, tint } from "./parts.mjs";
import { rockets, satellite } from "./_slow-clocks.mjs";

// One pull for the whole page, far stronger than Earth's: over a rise of TALL, a clock gains half as much again.
// A clock at height z runs at (1 + PULL z), counted from the lowest one. The rocket speeds up at exactly the rate that feels like this.
const SIZE = 0.75, TICK = HOP * SIZE, TALL = 324, PULL = 0.5 / TALL, RUN = 92, RISE = TALL / 6, DEEP = 120, CROWN = 268 * SIZE, END = 6.5 * RUN + 16, FOOT = END + 76;
const rate = (z) => (1 + PULL * z) / 1.5; // against the clock on the top step
const YAW = 22, PITCH = 13, LOOP = 36; // seconds. Every clock on the stairs makes an even number of ticks in 36
const behind = (step) => 60 * (1 - rate(treadAt(step))); // minutes lost in an hour of the top clock
const treadAt = (u) => { const i = Math.floor(u + 0.5), f = u + 0.5 - i; return RISE * clamp(i - 1 + smooth(clamp(f / 0.36)), 0, 6); }; // height of the stairs at step u, eased over each edge
// The rocket seen by someone who floats beside it. Tail and nose each keep a steady push. Lengths and times in units of 1 / PULL.
const R0 = 1 / PULL, e1 = Math.exp(TICK * PULL), LEAVE = [0, (e1 - 1 / e1) / 2], MEET = [0.625, (2.25 * e1 - 1 / e1) / 2]; // the second flash leaves one tick after the first
const ROCKET = { tail: (T) => (Math.hypot(1, T) - 1) * R0, nose: (T) => (Math.hypot(1.5, T) - 1) * R0, light: (T, k) => (Math.hypot(1, LEAVE[k]) - 1 + T - LEAVE[k]) * R0, leave: LEAVE, meet: MEET, cut: MEET[0] }, RX = 1400, RY = -60;
const dials = (T, k) => ((k ? 1.5 * Math.asinh(T / 1.5) : Math.asinh(T)) * R0) / TICK / 12;
const SKY = [250, -1200], AWAY = 760; // AWAY: how far things slide to leave the page on the right;

export default {
  ask: "Why does a clock near the ground run slower than one higher up?",
  live: true, still: 2.35,
  opening: { hour: 1, foot: 0, send: 0, who: 0, fly: 0, run: 0, second: 0, sky: 0, one: 0, step: 0, tape: 0, gone: 0 },
  frame: [-60, -560, 700, 600], tall: [-70, -480, 420, 520],
  title: { set: {}, frame: [-20, -592, 610, 612], tall: [-46, -372, 268, 392], at: "tl", room: [0.2, 0.04, 1, 1], tallRoom: [0, 0.27, 1, 0.97] },
  beats: [
    { say: "Put a clock on every step. Set them all to twelve, and start them at the same moment.", at: "tl", set: { hour: 0 }, frame: [-40, -588, 650, 603], tall: [-46, -430, 330, 470], room: [0.1, 0.05, 0.98, 0.99], tallRoom: [0, 0.2, 1, 0.97] },
    { say: "An hour later, the lowest clock is 20 minutes behind.", size: "l", at: "tl", set: { hour: 1 }, frame: [-54, -330, 420, 330], tall: [-46, -270, 190, 300], tallRoom: [0, 0.26, 1, 0.97] },
    { say: "On Earth the gap is far smaller, but it is real. Every day, the clocks in navigation satellites gain 38 millionths of a second on ours.", at: "br", set: { sky: 1, foot: 1, send: 1 }, frame: [SKY[0] - 430, SKY[1] - 270, 860, 540], tall: [SKY[0] - 70, SKY[1] - 230, 470, 700] },
    { say: "Stand a clock at the foot of the wall. With every tick it sends a flash of light straight up.", at: "r", set: { foot: 1, send: 1 }, frame: [505, -298, 215, 262], tall: [548, -345, 170, 360] },
    { say: "The clock at the top ticks three times for every two flashes that come in. No flash gets lost on the way. The clock below must be ticking slower.", at: "r", set: { foot: 1, send: 1, tape: 1 }, frame: [400, -628, 330, 452], tall: [500, -616, 330, 480] },
    { say: "Put both clocks in a rocket that keeps speeding up, seen here moment by moment. While a flash climbs to the nose, the nose pulls away, so the flash comes in late.", at: "bl", set: { foot: 1, send: 1, fly: 1, run: 1 }, frame: [RX - 110, RY - 520, 1190, 640], tall: [RX - 124, RY - 640, 676, 860] },
    { say: "The next flash has a faster nose to catch, so it comes in later still. The two leave one tick apart and arrive one and a half apart.", at: "bl", set: { foot: 1, send: 1, who: 1, fly: 1, run: 1.5, second: 1 }, frame: [RX - 110, RY - 672, 1660, 962], tall: [RX - 124, RY - 720, 890, 1010] },
    { say: "The ground pushes up on you the way that rocket's floor would. Light climbing away from it comes in late too, and the lower you stand, the slower your time runs.", at: "r", set: { foot: 1, send: 1, who: 1, run: 1.5, second: 1, gone: 1 }, frame: [540, -330, 330, 350], tall: [585, -335, 215, 380] },
  ],
  play: { say: "Carry the clock up the stairs until it loses only ten minutes an hour. The red slice is the time it has lost.", at: "tl", set: { one: 1, step: 0, foot: 0, send: 0, who: 0 }, frame: [-40, -588, 650, 603], tall: [-46, -545, 640, 560], room: [0.1, 0.05, 0.98, 0.97], tallRoom: [0, 0.27, 1, 0.87] },
  handles: [{ key: "step", min: 0, max: 5.2, label: "Step the clock stands on", from: 9, value: (s) => `Step ${Math.round(s.step)} of 6. In an hour on the top step, this clock falls ${Math.round(behind(s.step))} minutes behind`, at: (s) => view().p([s.step * RUN, -40 * SIZE, treadAt(s.step) + 50 * SIZE]) }],
  buttons: [{ name: "hour", label: "Run it for an hour", from: 9, lasts: 5, says: (s) => `The clock on the top step has gone once around. The other one is ${Math.round(behind(s.step))} minutes behind.` }],
  draw(g, s, env) {
    const { look: K, t } = env, w = view(g), beat = (mod(t / LOOP + 0.5, 1) - 0.5) * LOOP, crowd = 1 - s.one;
    stars(g, K, { alpha: 0.75 * Math.max(s.sky, s.fly) });
    const ground = clamp(1 - s.sky);
    sheet(w, K, { center: [300, 0, 0], reach: 1100, alpha: 0.8 * ground, minor: 1 });
    stairs(w, K, crowd);
    const passed = env.since.hour < 60 ? clamp(env.since.hour / 5) : s.hour, dial = (z) => ({ ticks: beat * rate(z), hand: passed * rate(z), lost: passed * (1 - rate(z)) });
    // for the last screen, the clocks in between are lifted off the stairs by their rings, one after another
    for (let i = 6; i >= 1; i--) { const z = i * RISE, up = i === 6 ? 0 : smooth(part(s.one, 0.05 * (5 - i), 0.75 + 0.05 * (5 - i))); if (up < 0.999) lightClock(w, K, { at: [i * RUN, 0, z + 1250 * up], size: SIZE, ...dial(z), layer: 10 - i }); }
    const z0 = treadAt(s.step), aside = AWAY * (1 - smooth(part(s.foot, 0, 0.62))); lightClock(w, K, { at: [s.step * RUN, 0, z0], size: SIZE, ...dial(z0), layer: s.step > 0.01 ? 12 : 10 });
    if (s.foot > 0.003) lightClock(w, K, { at: [FOOT + aside, 0, 0], size: SIZE, ...dial(0), layer: 11 });
    if (s.send > 0.003) { catcher(w, K, smooth(s.send)); if (s.tape > 0.003) tape(w, K, t, smooth(s.tape)); flashes(w, K, t, part(s.send, 0.5, 1)); }
    if (s.who > 0.003) someone(w, K, aside);
    w.done();
    if (s.sky > 0.02) satellite(g, K, [SKY[0] + 170, SKY[1] - 40], t, 0.12, env.tall);
    // when their story is told, all the rockets take off together
    rockets(g, K, { ...ROCKET, step: ROCKET.cut / (env.tall ? 2 : 4), wide: env.tall ? 214 : 236 }, { x: RX, y: RY - 1700 * s.gone ** 2, run: s.run, second: s.second, bars: clamp(1 - s.gone * 6), t, alpha: s.fly > 0.01 ? 1 : 0, dials });
  },
  notes: {
    answer: "The ground pushes up on you like the floor of a rocket that keeps speeding up. In that rocket, light from the floor reaches the nose late, because the nose keeps pulling away. The same happens above the ground. Fewer flashes arrive than the top clock ticks, so the clock below runs slower. Physicists call this gravitational time dilation.",
    meet: [["Satellite navigation", "Height makes a satellite's clock gain 45 millionths of a second a day, and its speed takes back 7. Engineers correct for the rest. Left alone it would come to 38 millionths of a second a day, and light covers 11 kilometers in that time."], ["Your own body", "Your head ages faster than your feet. Over a lifetime of standing up, the gap comes to less than a millionth of a second."], ["A tower in Tokyo", "Researchers put one very exact clock on the ground and another [450 meters up the Skytree](https://doi.org/10.1038/s41566-020-0619-8). The upper one ran faster, by as much as Einstein said."], ["The middle of the Earth", "Time runs slowest at the center. Since the Earth formed, its core has aged about two and a half years less than its surface."]],
    number: ["33 cm", "How little a clock had to be lifted for its gain to be measured, in [an American laboratory](https://www.nist.gov/news-events/news/2010/09/nist-pair-aluminum-atomic-clocks-reveal-einsteins-relativity-personal-scale) in 2010.", "NIST clocks at different heights"],
    wrong: ["Gravity drags on the parts of the clock and slows it down.", "Every kind of clock slows by the same amount, and so do candles, heartbeats and melting ice. It is time that runs slower."],
    about: { name: "Gravitational time dilation", wiki: "https://en.wikipedia.org/wiki/Gravitational_time_dilation" }, see: ["spacetime/equivalence-principle", "spacetime/light-clock", "motion/reference-frames", "watches/beat-rate"],
  },
};
const view = (g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: YAW, pitch: PITCH });
/** Six slabs of blue stone, each one step high. */
function stairs(w, K, crowd) {
  const stone = mix(K.ground, K.web, 0.5), { g } = w, F = -DEEP / 2;
  for (let i = 1; i <= 6; i++) {
    const x0 = (i - 0.5) * RUN, z0 = (i - 1) * RISE;
    w.extrude({ shape: [[x0, F], [END, F], [END, -F], [x0, -F]], h: RISE, at: [0, 0, z0], color: mix(stone, K.steel, 0.06), layer: -3 + i * 0.1 });
    w.paint([0, 0, 0], () => {
      const lip = [w.p([x0, F, z0 + RISE]), w.p([x0, -F, z0 + RISE])], along = [w.p([x0, F, z0 + RISE]), w.p([i < 6 ? x0 + RUN : END, F, z0 + RISE])];
      g.line(range(6, (j) => x0 + 46 + (i % 2) * 58 + j * 116).filter((x) => x < END - 20).map((x) => [w.p([x, F, z0]), w.p([x, F, z0 + RISE])]), { stroke: K.edge, width: 0.9, alpha: 0.6 });
      const c = w.p([i * RUN, 0, z0 + RISE]); g.with({ clip: [[x0, F], [i < 6 ? x0 + RUN : END, F], [i < 6 ? x0 + RUN : END, -F], [x0, -F]].map(([x, y]) => w.p([x, y, z0 + RISE])) }, () => g.with({ at: c, scale: [1, 0.4] }, () => g.glow([0, 0], 120, K.light, 0.1 + 0.24 * (i === 6 ? 1 : crowd))).shadow([c[0] + 6, c[1] + 2], 46, 13, 0.6 * (i === 6 ? 1 : crowd)));
      g.line([lip, along], { stroke: mix(K.steel, K.light, 0.35), width: 1.3, alpha: 0.75 });
    }, { layer: -3 + i * 0.1 + 0.05 });
  }
  // the foot of the block sinks into the dark
  w.paint([0, 0, 0], () => { const a = w.p([0, F, TALL]), b = w.p([0, F, 0]), front = [[RUN / 2, 0], ...range(6, (i) => [[(i + 0.5) * RUN, i * RISE], [(i + 0.5) * RUN, (i + 1) * RISE]]).flat(), [END, TALL], [END, 0]].map(([x, z]) => w.p([x, F, z])); g.poly(front, { fill: g.linear([0, b[1]], [0, a[1]], [[0, alpha(K.ground, 0.62)], [0.6, alpha(K.ground, 0.12)], [1, alpha(K.ground, 0)]]) }); }, { layer: -2 });
}
/** Flashes climbing beside the wall, one for every tick of the clock at its foot. Light covers one TICK per tick of whichever clock is nearest, so the gaps grow on the way up. */
function flashes(w, K, t, a) {
  const c = (TICK * PULL) / 1.5, every = 1.5, top = Math.log(1.5) / c;
  const z = (age) => (Math.exp(c * age) - 1) / PULL;
  w.paint([FOOT, 0, 0], () => { const { g } = w; for (let j = 0; j * every < top + 0.6; j++) { const age = mod(t, every) + j * every, h = z(Math.min(age, top)), fade = age > top ? 1 - (age - top) / 0.6 : 1, q = w.p([FOOT, 0, CROWN + h]), tail = w.p([FOOT, 0, CROWN + Math.max(0, h - 44)]), col = tint(K, 1 + PULL * h); if (fade <= 0) continue; g.with({ alpha: a * fade }, () => { g.poly([[q[0] - 4.5, q[1]], [q[0] + 4.5, q[1]], tail], { fill: g.linear(q, [tail[0], tail[1] + 0.1], [[0, alpha(col, 0.9)], [1, alpha(col, 0)]]) }); flash(g, K, q, 5, { k: 1 + PULL * h }); }); } }, { layer: 13 });
}
/** Somebody standing beside the clock, and the push of the ground under them. */
function someone(w, K, aside) {
  const at = w.p([FOOT + 92 + aside, -8, 0]); w.paint([FOOT + 92 + aside, -8, 0], () => { const { g } = w; g.shadow([at[0] + 6, at[1] + 1], 34, 8, 0.7); person(g, K, { at, h: 158, pose: "stand", face: -1 }); g.arrow([at[0], at[1] + 62], [at[0], at[1] + 10], { stroke: K.light, thick: 5 }); }, { layer: 12 });
}
/** A brass arm on the top clock that holds a ring where the flashes come in. a: how far it has slid out. */
function catcher(w, K, a) {
  const z = TALL + CROWN - 8, x = 6 * RUN; w.paint([x, 0, z], () => { const { g } = w, p = w.p([x + 6, 0, z]), q = w.p([lerp(x + 6, FOOT - 19, a), 0, z]), c = w.p([lerp(x, FOOT, a), 0, z + 8]); g.with({ alpha: clamp(a * 12) }, () => { for (const [th, col] of [[6.4, K.edge], [4.4, K.brass]]) g.line([p, q], { stroke: col, thick: th, cap: "butt" }).ellipse(c, 19, 8, { stroke: col, thick: th }); g.line([[p[0], p[1] - 1.2], [q[0], q[1] - 1.2]], { stroke: shade(K.brass, 0.5), thick: 1 }); }); }, { layer: 12.5 });
}
/** A paper tape that runs out of the ring, as in the old time laboratories: a black stroke for every tick of the clock at the top, a red dot for every flash that comes in. k: how much of it hangs out. */
function tape(w, K, t, k) {
  const c = (TICK * PULL) / 1.5, late = Math.log(1.5) / c, L = 540 * k, S = 30, H = 14, o = w.p([FOOT, 0, TALL + CROWN]), X = o[0] + 38, P = (u, v) => [X + u, o[1] + v + 38 * (u / 330) ** 2], n = 40;
  w.paint([FOOT, 0, TALL], () => {
    const { g } = w, edge = (v) => range(n + 1, (i) => P((i / n) * L, v)), paper = [...edge(-H), ...edge(H).reverse()];
    g.poly(paper, { fill: g.linear([X, 0], [X + 400, 0], [[0, shade(K.bone, -0.3)], [0.07, K.bone], [0.5, shade(K.bone, 0.25)], [1, shade(K.bone, -0.2)]]), stroke: K.edge, width: 1.3 });
    g.with({ clip: paper }, () => {
      g.line(edge(0.5), { stroke: shade(K.bone, -0.3), width: 1 });
      for (let i = 0; i * S < L + S; i++) { const u = (t - Math.floor(t) + i) * S; g.line([P(u, -H + 3.6), P(u, -1.6)], { stroke: shade(K.ground, -0.2), thick: 3, cap: "butt" }); }
      for (let i = 0, a = mod(t - late, 1.5); (a + i * 1.5) * S < L + S; i++) g.circle(P((a + i * 1.5) * S, 7.4), 4.2, { fill: tint(K, 1.5) });
    });
    // the brass box that prints it
    const y = o[1]; g.line([[o[0] + 17, y], [X - 14, y]], { stroke: K.edge, thick: 7, cap: "butt" }).line([[o[0] + 17, y], [X - 14, y]], { stroke: K.brass, thick: 4.6, cap: "butt" });
    g.rect(X - 16, y - 20, 20, 40, { r: 3, fill: g.linear([X - 16, 0], [X + 4, 0], [[0, shade(K.brass, 0.35)], [0.4, K.brass], [1, shade(K.brass, -0.4)]]), stroke: K.edge, width: 1.3 }).line([[X - 10, y - 14], [X - 10, y + 14]], { stroke: shade(K.brass, 0.7), thick: 1.4, alpha: 0.7 });
  }, { layer: 12.6 });
}
