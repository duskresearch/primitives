import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, lerp, mesh, mod, part, polar, rad, range, smooth, smoother } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { BARREL, SPRING, TRAIN, bar, barrel, circle, mainspring, pinion, push, ratchet, reach, rounded, seated, slab, springPath, springTurns, wheel } from "./parts.mjs";

// Two turns run the whole page: how far the post has gone, and how far the drum has gone. The spring is wound by the difference.
const HOOK = rad(150), N0 = springTurns(0), FULL = springTurns(1) - N0, DIR = rad(-24), NEXT = polar(reach(TRAIN.barrel, TRAIN.center), DIR);
const CLICK = rad(284), HELD = (seated(HOOK + TAU * (4.2 + N0), CLICK) - HOOK) / TAU - N0, LINED = 10 - N0; // wound until the click sits behind a tooth, and wound so that both hooks stand on one line
// While it runs, the drum turns steadily, once in 40 seconds. A hand winds the post in ten short twists that keep up with it.
const LAP = 40, TWISTS = 10, laps = (t) => mod(t / LAP, 1), twists = (t) => { const k = laps(t) * TWISTS; return (Math.floor(k) + smoother(part(k % 1, 0.12, 0.6))) / TWISTS; };
const turned = (s, t) => { const drum = s.drum + s.run * laps(t), post = clamp(s.post + s.run * s.hand * twists(t) - drum, 0, FULL) + drum; return { drum: HOOK + TAU * drum, post: HOOK + TAU * (post + N0), wind: (post - drum) / FULL }; };
const pitchOf = (s, env) => s.pitch + (env?.tall ? s.rise : 0); // a phone looks down more steeply, so that the round drum fills its tall page
const see = (s, env) => { const v = { yaw: s.yaw, pitch: pitchOf(s, env) }, o = space({ look: {} }, v).p([s.fx, s.fy, s.fz]); return { ...v, at: [-o[0], -o[1]], lean: rad(env?.tall ? s.lean * 0.36 : s.lean) }; };
/** The angle around the post of a point on the page, at height z. */
const aim = (p, s, z, env) => { const v = see(s, env), k = rad(s.yaw), e = rad(pitchOf(s, env)), X = p[0] - v.at[0], Y = (v.at[1] - p[1] - z * Math.cos(e)) / Math.sin(e); return Math.atan2(-X * Math.sin(k) + Y * Math.cos(k), X * Math.cos(k) + Y * Math.sin(k)); };
const KEYZ = 45, WING = 47, RIM = 110, NOTCH = rad(-100);
/** The key is turned by its wings, the drum by a mark on its edge. Each handle adds the angle the finger has gone since the last frame. */
const grip = (key, z, r, where) => ({ key, min: 0, max: 40, from: 8, at: (s, env) => space({ look: {} }, see(s, env)).p([...polar(r, where(turned(s, 0))), z]), by: (p, s, env) => s[key] + (mod(aim(p, s, z, env) - where(turned(s, 0)) + Math.PI, TAU) - Math.PI) / TAU });
const KEY = grip("post", KEYZ + 8, WING, (a) => a.post), DRUM = grip("drum", BARREL.high, RIM, (a) => a.drum + NOTCH);

const held = (s) => { const h = Math.round(turned(s, 0).wind * FULL * 8); return h >= Math.round(FULL * 8) ? "The spring is full, with 36 hours in it" : h < 1 ? "The spring is empty" : `The spring holds ${h} of 36 hours`; };

export default {
  ask: "Why doesn't a watch stop while you wind it?",
  live: true, still: 5.4,
  opening: { yaw: -14, pitch: 34, rise: 0, lean: 0, fx: 0, fy: 0, fz: 20, apart: 0, lid: 0, post: 2.2, drum: 0, run: 0, hand: 0, key: 0, next: 0, ends: 0, push: 0, hold: 0, tooth: 0 },
  frame: [-130, -96, 260, 190], tall: [-128, -120, 256, 260],
  title: { set: { yaw: -20, pitch: 30, lean: -64, apart: 1, lid: 1, fz: 190 }, frame: [-214, -190, 392, 306], tall: [-136, -238, 272, 440] },
  beats: [
    { say: "The spring of a watch sits in a brass drum called the barrel. The ring of teeth around its foot drives all the wheels.", at: "tl", set: { yaw: -30, pitch: 24, rise: 34, fz: 0 }, frame: [-124, -84, 248, 116], tall: [-98, -176, 196, 340] },
    { say: "The spring is one long steel ribbon. A hook in the wall of the drum holds its outer end. A hook on the post in the middle holds its inner end.", at: "l", set: { yaw: -22, pitch: 66, fx: 62 * Math.cos(HOOK), fy: 62 * Math.sin(HOOK), fz: 36, post: LINED, ends: 1 }, frame: [-88, -68, 158, 134], tall: [-68, -106, 136, 212] },
    { say: "Winding turns only the post. The drum stands still, and the coils pack around the middle.", at: "l", set: { yaw: -6, pitch: 56, rise: 14, post: HELD, key: 1 }, frame: [-128, -128, 256, 236], tall: [-102, -146, 204, 300] },
    { say: "Then a small click drops behind a tooth, so the post can't turn back. The bent ribbon still pushes to open, and the only thing it can move is the drum.", at: "l", set: { yaw: 24, pitch: 46, rise: 14, post: HELD, drum: 0.683, push: 1, hold: 1 }, frame: [-122, -108, 222, 200], tall: [-102, -146, 204, 300] },
    { say: "Eighty teeth on the drum turn a small gear with ten. The drum goes around once in eight hours, the small gear once an hour. Here they run 720 times too fast.", at: "bl", set: { yaw: -10, pitch: 40, rise: 18, fx: 60, post: HELD, drum: 1.4, lid: 1, next: 1, run: 1 }, frame: [-226, -112, 398, 226], tall: [-122, -148, 244, 320] },
    { say: "Now wind it while it runs. The post and the drum turn the same way. The ribbon is taken in at the post and let out at the wall, so the drum never stops pushing the next wheel.", at: "r", set: { yaw: -16, pitch: 64, fx: 0, post: HELD, drum: 1.4, next: 1, run: 1, hand: 1, key: 1 }, frame: [-126, -126, 262, 250], tall: [-112, -124, 236, 330] },
    { say: "One end fills the spring while the other end drives the watch.", size: "l", at: "l", set: { yaw: -148, pitch: 36, fx: NEXT[0] * 0.89, fy: NEXT[1] * 0.89, fz: 6, post: HELD, drum: 1.4, next: 1, run: 1, hand: 1, key: 1, tooth: 1 }, frame: [-32, -32, 62, 60], tall: [-30, -40, 60, 86] },
  ],
  play: { say: "Turn the key until it stops. Then turn the drum until the spring has nothing left to give.", at: "l", set: { yaw: -16, pitch: 60, rise: 6, fx: 0, fy: 0, fz: 20, post: 5, drum: 2, next: 1, run: 0, hand: 0, key: 1, tooth: 0 }, frame: [-126, -126, 262, 250], tall: [-112, -124, 236, 330] },
  handles: [
    // the click lets the post go forward only, and the spring stops both when it is full or empty
    { ...KEY, label: "The post", asHand: true, fine: 200, onward: true, value: (s) => `The post has turned ${(turned(s, 0).post / TAU - HOOK / TAU - N0).toFixed(1)} times. ${held(s)}`, drag: (p, s, env) => clamp(KEY.by(p, s, env), s.post, s.drum + FULL) },
    { ...DRUM, label: "The drum", asHand: true, fine: 200, value: (s) => `The drum has turned ${s.drum.toFixed(1)} times. ${held(s)}`, drag: (p, s, env) => clamp(DRUM.by(p, s, env), s.post - FULL, s.post) },
  ],
  thumb: 2, strip: [2, 3, 4, 6],
  draw(g, s, env) {
    const { look, t } = env, v = see(s, env), a = turned(s, t), c = Math.cos(v.lean), q = Math.sin(v.lean), was = g.env.view;
    // the whole stack can lean. The parts decide what is off the page from env.view, so that has to lean the other way
    if (v.lean) { const P = [[0, 1], [2, 1], [2, 3], [0, 3]].map(([i, j]) => [was[i] * c + was[j] * q, was[j] * c - was[i] * q]), X = P.map((p) => p[0]), Y = P.map((p) => p[1]); g.env.view = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; }
    g.with({ rot: v.lean }, () => {
      const w = space(g, v), up = smoother(s.apart), H = BARREL.high, lid = smooth(s.lid), high = lerp(lerp(760, 0, lid), 330, up), ribbon = 10 + 165 * up, top = ribbon + SPRING.high;
      barrel(w, look, { at: [0, 0, 0], angle: a.drum, wind: a.wind, spring: false, postAngle: a.post, post: 15 });
      bar(w, look, [0, 0, 9], [0, 0, 36], BARREL.post, { layer: 9.7, cap: false });
      if (up > 0.01) { const o = { alpha: 0.7 * up, thick: 0.8, layer: 60 }; bar(w, look, [0, 0, 56], [0, 0, ribbon], 1.1, { ...o }); bar(w, look, [0, 0, ribbon + SPRING.high], [0, 0, high + H], 1.1, { ...o, layer: ribbon + SPRING.high + 0.1 }); }
      if (lid < 0.995 || up > 0.01) { // while it sinks into the drum, the part above the rim is in front of the wall and the rest is behind it
        const o = { wind: a.wind, angle: a.drum, path: springPath(a.wind, a.drum, g.px < 0.17 ? 170 : 96) };
        if (ribbon < H) mainspring(w, look, { ...o, at: [0, 0, ribbon], layer: 36 }); if (top > H) mainspring(w, look, { ...o, at: [0, 0, Math.max(ribbon, H)], high: Math.min(top - H, SPRING.high), layer: top });
        slab(w, look, OUTER, { at: [0, 0, 28], h: 12.2, angle: a.drum, color: look.brass, layer: 40.3 }); slab(w, look, INNER, { at: [0, 0, 28], h: 9.6, angle: a.post, color: shade(look.steel, 0.12), layer: 37.6 });
      }
      if (lid > 0.004) slab(w, look, LID, { at: [0, 0, H + high], h: 4, angle: a.drum, grooves: [104, 100, 38, 30], cast: up > 0.1 ? 0 : 8 + 18 * smooth(part(high, 0, 60)) * (1 - smooth(part(high, 60, 200))) });
      if (s.next > 0.004) { const k = smoother(s.next), low = -24 - 560 * (1 - k); const o = { angle: mesh(a.drum, TRAIN.barrel.teeth, TRAIN.center.leaves, DIR) };
        const slid = 260 * smooth(part(s.tooth, 0.1, 0.9)), deep = 26 + (env.tall ? -15 : 150) * s.tooth, rod = (from, h, r, more) => slab(w, look, [circle(r, 48)], { ...o, at: [...NEXT, from], h, color: look.steel, ...more });
        rod(low - deep - 6, 6, 2); rod(low - deep, deep, 4); wheel(w, look, { ...o, at: [...NEXT, low - slid], teeth: TRAIN.center.teeth, m: TRAIN.center.m }); rod(low + 7 - slid, 6, 10); rod(low + 13 - Math.min(slid, 13), 8 + Math.min(slid, 13), 5, { color: shade(look.steel, -0.3) });
        pinion(w, look, { ...o, at: [...NEXT, low + 21], leaves: TRAIN.center.leaves, m: TRAIN.center.lm }); rod(low + 37, 12, 3); }
      if (s.key > 0.004) key(w, look, a.post, s.key);
      if (s.hold > 0.004) holder(w, look, a.post, s.hold);
      if (s.push > 0.004) push(w, look, [...springPath(a.wind, a.drum, 42).map((p) => [...p, 10 + SPRING.high + 0.4])], { thick: 2, run: t * 30, gap: 150, alpha: s.push, layer: 38 });
      if (s.ends > 0.004) ends(w, look, a, smooth(part(s.ends, 0.3, 1)));
      w.done();
    });
    g.env.view = was;
  },
  notes: {
    answer: "The spring has two ends, and each has its own job. Winding turns a post that pulls in the inner end. The outer end is hooked to a toothed drum and keeps pushing it around. Both turn the same way, so the drum goes on driving the wheels while the post fills the spring.",
    meet: [
      ["Mechanical watches", "Nearly every one has this drum. Some have two, so that they run for longer."],
      ["Wind-up kitchen timers", "Twisting the dial winds a spring like this one. When you let go, the spring turns the dial back to zero."],
      ["Old spring clocks", "In some, winding took the push off the wheels. They needed a second small spring to keep them going until the winding was done."],
    ],
    number: ["3 turns", "How far the drum goes in a whole day. In the same day, the wheel that carries the seconds hand goes around 1,440 times."],
    wrong: ["The part you wind is the part that drives the watch.", "The post only fills the spring. The drum around it does the driving, pulled along by the spring's outer end."],
    about: { name: "Barrel", wiki: "https://en.wikipedia.org/wiki/Barrel_(horology)" }, see: ["watches/mainspring", "watches/slipping-spring", "watches/ratchet"],
  },
};
const LID = [circle(BARREL.drum, 120), circle(12, 40)];
/** A winding key with two wings. The square of the post comes up through it. */
const SQUARE = [rounded([[-10, -10], [10, -10], [10, 10], [-10, 10]], 2)];
const BOW = [[...range(41, (i) => add([WING, 0], polar(19, rad(-142 + i * 7.1)))), [17, 8], ...range(9, (i) => polar(17, rad(35 + i * 13.75))), [-17, 8], ...range(41, (i) => add([-WING, 0], polar(19, rad(38 + i * 7.1)))), [-17, -8], ...range(9, (i) => polar(17, rad(215 + i * 13.75))), [17, -8]], add2(circle(9, 40), WING), add2(circle(9, 40), -WING), [[-10.5, 10.5], [10.5, 10.5], [10.5, -10.5], [-10.5, -10.5]]];
function add2(ring, x) { return ring.map((p) => [p[0] + x, p[1]]); }
/** The key comes in over the rim, then drops onto the post. k: 0 away, 1 seated. */
function key(w, look, angle, k) {
  const y = 420 * (1 - smoother(part(k, 0, 0.75))), up = 60 * (1 - smoother(part(k, 0.45, 1)));
  slab(w, look, BOW, { at: [0, y, KEYZ + up], h: 8, color: look.gold, angle, cast: 10 + up * 0.3 }); if (up < 8) slab(w, look, SQUARE, { at: [0, 0, 53 + up], h: 2.6 - up * 0.3, color: look.steel, angle });
}
/** The ratchet wheel that fits on the square of the post, and the click that holds it. It slides in from the right and settles. */
function holder(w, look, angle, k) {
  const x = 460 * (1 - smoother(part(k, 0.3, 0.9))), z = 42 + 34 * (1 - smoother(part(k, 0.7, 1))), top = z + 7;
  ratchet(w, look, { at: [x, 0, z], angle, click: CLICK, h: 7, spokes: 6, cast: 7 });
  if (top < 55) slab(w, look, SQUARE, { at: [0, 0, top], h: 55 - top, color: look.steel, angle, layer: top + 0.4 });
}
/** The hooks are small teeth that come up through the ribbon near its ends. Each leans away from the pull. */
const INNER = [rounded([[21, -4.4], [27, -3.6], [30.6, 1.4], [31, 3.6], [27, 3], [21, 3.6]].map(([r, v]) => polar(r, rad(-9) + v / r)), 0.8)], OUTER = [rounded([[109, 5], [104.6, 3.6], [101, -0.8], [100.2, -3.4], [104, -3], [109, -4.6]].map(([r, v]) => polar(r, rad(3.6) + v / r)), 0.8)];
/** The two ends of the ribbon light up, brightest at the hook. */
function ends(w, look, a, k) {
  const path = springPath(a.wind, a.drum, 170).map((p) => [...p, 10 + SPRING.high + 0.2]), tail = (pts, long) => { let l = 0; const out = [pts[0]]; for (let i = 1; i < pts.length && l < long; i++) { l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); out.push(pts[i]); } return out; };
  w.paint([0, 0, 36], (g = w.g) => { for (const [pts, long] of [[path, 58], [[...path].reverse(), 92]]) { const P = tail(pts, long).map((p) => w.p(p)); g.glow(P[0], 17, look.wind, 0.55 * k); for (let i = 1; i <= 8; i++) for (const [thick, alpha] of [[8, 0.03], [2.9, 0.24]]) g.line(P.slice(0, Math.max(2, Math.ceil((P.length * i) / 8))), { stroke: look.wind, thick, alpha: alpha * k, cap: "butt", join: "bevel" }); } }, { layer: 36.2 });
}
