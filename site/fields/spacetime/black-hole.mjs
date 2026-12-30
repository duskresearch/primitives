import { TAU, clamp, lerp, mod, part, polar, range, ring, smooth } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { blackHole, stars } from "./parts.mjs";
import { C, RS, WAYS, burst, current, drift, flower, life } from "./_black-hole.mjs";

const EVERY = 3.2; // seconds from one flash to the next
const share = (s) => { const r = Math.hypot(s.lx, s.ly); return r <= RS ? 0 : burst(r).free.filter(Boolean).length / WAYS; }; // how much of a flash gets away
export default {
  ask: "Why can nothing get out of a black hole, not even light?",
  live: true, still: 0.62,
  opening: { top: 0, lx: 820, ly: 0, lamp: 0, line: 0, rose: 0, hand: 0, calm: 0, broad: 0 },
  frame: [-900, -520, 1800, 1040], tall: [-520, -620, 1040, 1300],
  title: { frame: [-720, -470, 1500, 900], tall: [-430, -560, 860, 1100], room: [0.18, 0, 1.1, 0.86] },
  beats: [
    { say: "Gas whirls around a black hole, so hot that it glows. From the middle comes no light at all.", at: "bl", frame: [-330, -330, 900, 500], tall: [-300, -480, 640, 900] },
    { say: "Go in past the gas and look down from above. Space itself falls into the hole, like a river toward a waterfall, faster and faster.", at: "tl", set: { top: 1 }, frame: [-520, -290, 860, 500], tall: [-300, -450, 600, 870] },
    { say: "Set off a flash far out, where the river is slow. The light grows into a ring and drifts a little as it goes. Most of it gets away.", at: "bl", set: { top: 1, lamp: 1 }, frame: [-180, -300, 1220, 560], tall: [-190, -1000, 700, 1150] },
    { say: "Closer in, the river runs faster and drags the ring along. The red part of the light will never get out.", at: "r", set: { top: 1, lamp: 1, lx: 190, calm: 1 }, frame: [-60, -150, 370, 300], tall: [-140, -262, 340, 440] },
    { say: "At this line, the river runs as fast as light.", size: "l", at: "r", set: { top: 1, lx: 100, line: 1, calm: 1, broad: 1 }, frame: [-56, -92, 210, 184], tall: [-122, -160, 244, 330] },
    { say: "Set off a flash right on it. The light sent straight out stays where it is. All the rest is swept in.", at: "l", set: { top: 1, lamp: 1, lx: 100, line: 1, calm: -1 }, frame: [3, -44, 124, 88], tall: [-44, -124, 124, 170] },
    { say: "Past the line the river is faster than light. The whole ring is carried inward, even the side that set out the other way.", at: "bl", set: { top: 1, lamp: 1, lx: 74, line: 1 }, frame: [-44, -47, 158, 88], tall: [-40, -104, 98, 134] },
    { say: "The line is called the event horizon. Nothing can move through space faster than light, so nothing the river has carried past it can ever swim back out.", at: "r", set: { top: 1, lamp: 1, lx: 100, line: 1, rose: 1, calm: 1 }, frame: [-138, -128, 276, 256], tall: [-122, -190, 244, 380] },
  ],
  play: { say: "Drag the lamp toward the hole. Find the last place where some of its light still gets out.", at: "l", set: { top: 1, lamp: 1, lx: 160, ly: -70, line: 1, rose: 0, hand: 1, calm: -1 }, frame: [-250, -230, 500, 460], tall: [-245, -300, 490, 620] },
  handles: [{ key: "lx", keys: ["lx", "ly"], ranges: [[-225, 225], [-200, 200]], label: ["Lamp, left and right", "Lamp, up and down"], from: 9, at: (s) => [s.lx, s.ly], drag: (p) => ({ lx: p[0], ly: p[1] }), value: (s) => { const k = Math.round(share(s) * 100); return Math.hypot(s.lx, s.ly) <= RS ? "The lamp is past the line, and none of its light gets out" : `The lamp is outside the line, and ${k < 1 ? "less than 1" : k} percent of the light around it gets out`; } }],
  strip: [1, 3, 5, 8],
  draw(g, s, env) {
    const { look: K, t, view: [x0, y0, x1, y1] } = env;
    // ---- the way in: the camera tips over the gas, then falls through the dark middle. The river comes to light inside that dark, and the gas rushes off the page
    const over = smooth(part(s.top, 0, 0.55)), size = RS * 9 ** (part(s.top, 0.4, 1) ** 1.6), dark = 2.6 * size, seen = smooth(part(s.top, 0.46, 0.85)), wide = Math.max(...[[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((q) => Math.hypot(...q)));
    if (dark < wide) { stars(g, K, {}); blackHole(g, K, { at: [0, 0], rs: size, pitch: lerp(8, 76, over), t }); }
    const within = (fn) => (dark < wide ? g.with({ clip: ring([0, 0], dark * 0.997, 120) }, fn) : fn());
    if (seen > 0.005) within(() => { g.circle([0, 0], Math.min(dark, wide) + 10, { fill: K.ground, alpha: seen }); stars(g, K, { alpha: 0.25 * seen }); current(g, K, t, { alpha: seen, calm: env.tall ? 0 : s.calm, broad: s.broad }); });
    // the line draws itself, from the side where the flash will be
    if (s.line > 0.005) g.arc([0, 0], RS, -Math.PI * s.line, Math.PI * s.line, { stroke: K.ink, width: 1.6 + 1.2 * s.broad, alpha: 0.9 });
    // ---- the lamp and its flashes. A flash opens out of its lamp, and on the last screen one lamp after another falls in
    const r = Math.max(9, Math.hypot(s.lx, s.ly)), a = Math.atan2(s.ly, s.lx) - (env.tall ? 1.2 * (1 - s.hand) : 0), p = polar(r, a), beat = mod(t, EVERY) * C, L = life(r), ages = range(4, (k) => beat + k * EVERY * C).filter((q) => q < L), turn = (k) => (k ? smooth(part(s.rose, (Math.min(k, 9 - k) - 1) * 0.15, (Math.min(k, 9 - k) - 1) * 0.15 + 0.55)) : s.lamp);
    for (let k = 8; k > 0; k--) flower(g, K, polar(RS, a + (k / 9) * TAU), { alpha: clamp(turn(k) * 5), grown: turn(k), ages, rays: 0.7, thick: 1.7 });
    flower(g, K, p, { alpha: clamp(s.lamp * 5), grown: s.lamp, ages });
    const R = 9 * g.px, lamp = (q, al, hot) => g.with({ at: q, alpha: al }, () => { g.glow([0, 0], R * (2.4 + 3 * hot), K.light, 0.5 + 0.4 * hot); g.circle([0, 0], R, { fill: K.brass, stroke: K.edge, width: 1.2 }).circle([0, 0], R * 0.62, { fill: mix(K.light, "#fffaf0", 0.3 + 0.7 * hot), stroke: K.edge, width: 0.8 }); });
    for (let j = 0; j < 9; j++) if (turn(j) > 0.01) for (let k = -1; k < 3; k++) { const age = beat + k * EVERY * C, q = drift(r, age); if (q < 12) continue; const al = turn(j) * (age < 0 ? smooth((age + 46) / 30) : 1 - smooth((age - 8) / Math.max(24, L * 0.8))); if (al > 0.01) lamp(polar(q, a + (j / 9) * TAU), al, clamp(1 - Math.abs(age) / 9)); }
  },
  notes: {
    answer: "Space falls into a black hole like a river running toward a waterfall. Far away it is slow. At a line called the event horizon it falls as fast as light can go, and past that line it is faster. Nothing can move through space faster than light, so whatever crosses the line is carried in.",
    meet: [["The first picture", "In 2017 radio telescopes around the world looked together at the galaxy M87. In 2019 astronomers showed the picture: a glowing ring around a black hole. It is about 6.5 billion times as heavy as the Sun."], ["The middle of our galaxy", "A black hole as heavy as 4 million Suns sits there. Stars swing around it, and the closest known ones move at thousands of kilometers a second."], ["Dead stars", "When a very heavy star runs out of fuel, its middle falls in on itself. If enough is left over, a black hole is born."], ["The river", "Space has no color and no streaks, and there are other ways to picture all this. But the speed of the river at every distance here comes straight from Einstein's equations."]],
    number: ["9 mm", "How small a ball you would have to squeeze the whole Earth into, measured from its middle to its edge, before light could no longer leave it."],
    wrong: ["A black hole sucks in everything around it.", "From far away it pulls no harder than a star of the same weight. If a black hole as heavy as the Sun took the Sun's place, Earth would go on circling it as before."],
    about: { name: "Black hole", wiki: "https://en.wikipedia.org/wiki/Black_hole" }, see: ["spacetime/gravitational-lensing", "spacetime/slow-clocks", "spaceflight/orbit", "astronomy/tides"],
  },
};
