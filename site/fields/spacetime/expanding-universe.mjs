import { space } from "../../engine/solid.mjs";
import { lerp, mod, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, ramp } from "../../engine/color.mjs";
import { NOW, OTHER, SQ, SUN, US, field, firstLight, headOf, hub, nearest, pin, size, squares } from "./_expanding-universe.mjs";

const STILL = 0.4, LOOP = 9.6, LATER = 40; // seconds, seconds, and billions of years from now when the button stops
/** The last 4.57 billion years played over and over: 0 is when the Sun was born, 1 is now. It holds on now, runs back, and grows again. */
const replay = (t) => { const q = mod(t - STILL, LOOP); return q < 2 ? 1 : q < 4 ? 1 - smooth((q - 2) / 2) : smooth((q - 4.3) / 5.2); };
const B = (env) => OTHER[env.tall ? 1 : 0], [DX, DY] = [OTHER[0][0], -OTHER[0][1]], [PX, PY] = [OTHER[1][0], -OTHER[1][1]]; // where the other galaxy lies on a page and on a phone
/** On the last screen the pin goes where the reader drags it, as far as these edges. Halfway along both ranges is a galaxy, so the pin starts in one. */
const REACH = (env) => { const [x0, y0, x1, y1] = env.view, [a, b, c, d] = env.tall ? [0.08, 0.2, 0.74, 0.6] : [0.05, 0.24, 0.9, 0.74], [x, y] = env.tall ? [SQ, -3 * SQ] : [DX, DY]; return [[lerp(x0, x1, a), x, lerp(x0, x1, c)], [lerp(y0, y1, b), y, lerp(y0, y1, d)]]; };
const place = ([a, m, b], v) => (v < 0.5 ? lerp(a, m, v * 2) : lerp(m, b, v * 2 - 1)), unplace = ([a, m, b], p) => (p < m ? (p - a) / (m - a) / 2 : 0.5 + (p - m) / (b - m) / 2);
/** The place that stands still, on the sheet. A galaxy close to the reader's pin catches its point. */
const held = (s, env) => {
  const m = smooth(s.move), base = [lerp(US[0], B(env)[0], m), lerp(US[1], B(env)[1], m)]; if (s.free < 0.001) return base;
  const [X, Y] = REACH(env), p = [place(X, s.hu), -place(Y, s.hv)], { c, d } = nearest(...p), k = smooth((54 - d) / 26); return [lerp(base[0], lerp(p[0], c.x, k), s.free), lerp(base[1], lerp(p[1], c.y, k), s.free)];
};
/** The sheet, turned and tilted around the pin, so the pin stays put on the page. */
const sheet = (g, s, env, [x, y]) => { const yaw = env.tall ? s.yawT : s.yaw, pitch = env.tall ? s.pitchT : s.pitch, Y = rad(yaw), c = Math.cos(Y), n = Math.sin(Y); return space(g, { yaw, pitch, at: [x - (x * c - y * n), -y + (x * n + y * c) * Math.sin(rad(pitch))] }); };
const pose = (s) => ({ size: s.big, side: s.lean, lift: 260 * Math.sin(Math.PI * smooth(s.move)), out: smooth(s.out) });
const FLAT = { look: { ink: "#000", edge: "#000" } }, grip = (s, env) => { const h = held(s, env); return headOf(sheet(FLAT, s, env, h), h, pose(s)); };

export default {
  ask: "If every far galaxy is moving away from us, are we at the center?",
  live: true, still: STILL, thumb: 0, strip: [1, 2, 4, 7],
  opening: { back: 0, run: 1, move: 0, free: 0, hu: 0.5, hv: 0.5, out: 0, big: 2.2, lean: 1, yaw: 0, pitch: 90, yawT: 0, pitchT: 90, cloth: 0, open: 0, many: 0, name: 0, title: 0, side: 0, over: 0 },
  frame: [-860, -430, 1440, 900], tall: [-235, -440, 520, 1125],
  title: { set: { title: 1 }, frame: [-860, -430, 1440, 900], tall: [-235, -440, 520, 1125], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "A brass pin holds our galaxy still. Every far galaxy is moving away from it, and its streak shows how far it has come since the Sun was born.", at: "r", set: { name: 1, side: 1, big: 1.4 }, frame: [-300, -250, 800, 500], tall: [-170, -300, 380, 822], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Pin a different galaxy, and they all move away from that one. So do we.", size: "l", at: "bl", set: { move: 1, name: 1, big: 1.9 }, frame: [-525, -690, 2100, 1312], tall: [-230, -900, 680, 1472], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Rule space into squares. Each galaxy, drawn far too big here, stays in its own square, and the squares are what grows. Gravity holds a galaxy together, so it keeps its size.", at: "tl", set: { move: 1, cloth: 1, yaw: 18, pitch: 50, yawT: 62, pitchT: 56, over: 1, big: 1.3, lean: -1 }, frame: [DX - 430, DY - 330, 880, 550], tall: [PX - 200, PY - 430, 420, 909], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Every square grows by the same strip, painted here in light. The near galaxy has one strip between it and the pin. The far one has three, so it leaves three times as fast.", at: "br", set: { move: 1, cloth: 1, open: 1, yaw: 16, pitch: 60, yawT: 62, pitchT: 60, big: 0.95, lean: -1 }, frame: [DX - 110, DY - 260, 640, 400], tall: [PX - 110, PY - 420, 330, 714], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Run it backward, and every gap closes at once.", at: "bl", set: { move: 1, cloth: 1, open: 0.12, back: 0.35, run: 0, yaw: 16, pitch: 60, yawT: 62, pitchT: 60, out: 1, big: 0.95, lean: -1 }, frame: [DX - 330, DY - 230, 640, 400], tall: [PX - 165, PY - 380, 330, 714], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "At the start all of space was packed with hot, glowing gas. It had no middle, because it was everywhere.", at: "l", flood: "light", set: { move: 1, back: 1, run: 0, out: 1 }, frame: [DX - 1080, DY - 620, 1440, 900], tall: [PX - 400, PY - 260, 520, 1125], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
    { say: "Space grows between all the far galaxies at once, so each one sees the others leave. Every place looks like the center, and none of them is.", at: "bl", set: { move: 1, out: 1, many: 1 }, frame: [DX - 1000, DY - 625, 2000, 1250], tall: [PX - 440, PY - 900, 880, 1904], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  ],
  play: { say: "Drag the pin and try to find a galaxy that comes closer instead of leaving. Then let space go on growing.", at: "bl", set: { free: 1, run: 0, name: 1, big: 1.8, out: 0, many: 0 }, frame: [-400, -800, 1900, 1188], tall: [-270, -760, 620, 1342], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  handles: [{ keys: ["hu", "hv"], ranges: [[0, 1], [0, 1]], label: ["Where the pin stands, from left to right", "Where the pin stands, from bottom to top"], from: 8, value: (s, env) => { const [x, y] = held(s, env), far = Math.hypot(x, y) / SQ * 1.4; return far < 0.7 ? "The pin is back in the Milky Way, and every streak points away from it" : `The pin is ${Math.round(far)} billion light-years from the Milky Way, and every streak points away from the pin`; }, at: grip, drag: (p, s, env) => { const h = held(s, env), o = grip(s, env), [X, Y] = REACH(env); return { hu: unplace(X, p[0] - o[0] + h[0]), hv: unplace(Y, p[1] - o[1] - h[1]) }; } }],
  buttons: [{ name: "grow", label: "Let space grow", from: 8, lasts: 8, says: "40 billion years from now the galaxies have drifted so far apart that the pinned one stands almost alone" }],
  draw(g, s, env) {
    const { look, t, view: [x0, y0, x1, y1] } = env, on = env.since.grow, later = Number.isFinite(on) ? LATER * smooth(on / 8) : 0, h = held(s, env), w = sheet(g, s, env, h);
    const age = Math.max(1.5, lerp(NOW, 1.5, smooth(s.back / 0.62)) - SUN * s.run * (env.still ? 0 : 1 - replay(t - 0.7 * env.pos))) + later, a = size(age), was = size(Math.min(age, Math.max(NOW, age) - SUN)), glow = smooth((s.back - 0.3) / 0.42), [bx, by] = B(env);
    const heart = w.p([...h, 0]), lit = (1 - s.many) * (1 - s.cloth) * (1 - s.out) * (1 - (0.8 * later) / LATER), hue = [mix(look.web, look.ember, 0.4), mix(look.light, look.ember, 0.35), look.light];
    g.flood(lit > 0.01 ? g.radial(heart, 0.8 * Math.min(x1 - x0, y1 - y0), range(11, (i) => [i / 10, mix(look.ground, ramp(hue, (1 - i / 10) ** 5), 0.5 * lit * (1 - i / 10) ** 2)])) : look.ground);
    squares(w, look, { held: h, a, was, open: s.open, reach: 1500 * s.cloth, row: [bx / SQ, by / SQ], before: [[2, 1], [-2, 0], [1, -2]].map(([i, j]) => [bx / SQ + i, by / SQ + j]), show: smooth((s.cloth - 0.75) / 0.25) * (1 - smooth(s.open / 0.2)), alpha: Math.min(1, s.cloth * 4) * (1 - glow) });
    firstLight(w, look, h, a, glow, t);
    if (s.many > 0.01) for (let I = -4; I <= 6; I++) for (let J = -4; J <= 6; J++) { const c = hub(I, J), p = w.p([c.x, c.y, 0]); if (p[0] > x0 - 200 && p[0] < x1 + 200 && p[1] > y0 - 200 && p[1] < y1 + 200) g.glow(p, 190, look.brass, 0.42 * s.many).glow(p, 60, look.light, 0.6 * s.many); }
    field(w, look, { held: h, a, was, many: s.many, rest: s.open, calm: 0.6 * s.cloth, dim: 0.8 * s.open, keep: (i, j) => j === by / SQ && [0, 1, 3].includes(i - bx / SQ), alpha: 1 - smooth(glow * 1.6) });
    w.done();
    // calm ground under words that don't stand at the bottom
    const W = x1 - x0, H = y1 - y0, stops = [[0, alpha(look.ground, 0.96)], [0.5, alpha(look.ground, 0.84)], [1, alpha(look.ground, 0)]], veil = (k, box, from, to) => env.tall || k < 0.01 || g.rect(...box, { fill: g.linear(from, to, stops), alpha: k });
    veil(s.side, [x1 - W * 0.44, y0, W * 0.45, H], [x1, 0], [x1 - W * 0.44, 0]); veil(s.over, [x0, y0, W, H * 0.42], [0, y0], [0, y0 + H * 0.42]);
    if (s.back > 0.6 && !env.tall) g.with({ at: [x0 + W * 0.18, y0 + H / 2], scale: [1, 0.52], alpha: smooth((s.back - 0.6) / 0.4) }, () => g.circle([0, 0], W * 0.3, { fill: g.radial([0, 0], W * 0.3, [[0, alpha(look.light, 0.94)], [0.55, alpha(look.light, 0.8)], [1, alpha(look.light, 0)]]) }));
    if (s.title > 0.01) env.tall ? g.rect(x0, y1 - H * 0.48, W, H * 0.49, { fill: g.linear([0, y1], [0, y1 - H * 0.48], stops), alpha: s.title }) : g.with({ at: [x0 + W * 0.2, y1 - H * 0.06], scale: [1, 0.46], alpha: s.title }, () => g.circle([0, 0], W * 0.56, { fill: g.radial([0, 0], W * 0.56, [[0, alpha(look.ground, 0.95)], [0.55, alpha(look.ground, 0.8)], [1, alpha(look.ground, 0)]]) }));
    pin(g, w, look, h, pose(s));
    if (s.name > 0.01) { const p = w.p([h[0] + a * (US[0] - h[0]), h[1] + a * (US[1] - h[1]), 0]); g.label("Milky Way", [p[0], p[1] + 62 + 14 * env.px], { alpha: s.name * smooth((Math.min(p[0] - x0, x1 - p[0]) / env.px - 45) / 40), color: look.ink, size: 14, halo: alpha(look.ground, 0.8 * smooth(Math.hypot(...h) / 200)) }); }
    if (later > 0.5) { const p = w.p([...h, 0]); g.label(`${Math.round(later)} billion years from now`, [p[0], p[1] + 84 + 14 * env.px], { alpha: smooth(later / 3), color: look.ink, size: 15 }); }
  },
  notes: {
    answer: "No. The whole universe is expanding. Space is growing between all the far galaxies at once, so every one of them sees the others move away, as we do. Twice as far means twice as much growing space in between, so distant galaxies leave faster. Run time backward and all of space is packed together, with no middle for us to be in.",
    meet: [
      ["Raisin bread", "As dough rises, every raisin moves away from every other one, and the pairs farthest apart part the fastest. The bread has a crust, though, and nobody has ever found an edge to space."],
      ["An old television", "Between channels, an old set shows flickering static. A little of that static is light from the hot beginning, stretched into radio waves and still arriving from every direction."],
      ["Maps of the whole sky", "The famous oval map with blue and orange speckles shows the first light to get free, about 380,000 years after the beginning. Galaxies grew where the gas was slightly denser."],
      ["Close to home", "Gravity holds the Milky Way, Andromeda and more than a hundred small galaxies around them together, so they don't grow apart. Earth, your house and you don't grow either."],
    ],
    number: ["40%", "About how much wider the gaps between far galaxies have grown since the Sun was born, 4.6 billion years ago."],
    wrong: ["The Big Bang was an explosion that went off in one spot.", "An explosion has a middle, and it throws things out into empty space. The Big Bang happened to all of space at once. The place where you are sitting was part of it, and so was every other place."],
    about: { name: "Expansion of the universe", wiki: "https://en.wikipedia.org/wiki/Expansion_of_the_universe" }, see: ["spacetime/redshift", "astronomy/light-year", "cartography/map-scale", "computing/growth"],
  },
};
