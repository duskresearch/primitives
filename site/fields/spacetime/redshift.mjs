import { space } from "../../engine/solid.mjs";
import { TAU, add, lerp, mod, part, rad, range, ring, smooth, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { doppler, earth, galaxy, person, stars } from "./parts.mjs";
import { FROM, HYDROGEN, NM, TO, dividers, fan, haze, hue, ribbon, sorted, spot, telescope, way } from "./_redshift.mjs";

const BEAT = 1.6, BLUE = 440, GREEN = 540, RED = 660; // seconds between two crests where light sets out, and three wavelengths in nanometers
const PULL = (12 * GREEN) / NM; // the galaxy comes and goes over 12 whole waves, so the crests stay under the dividers
const SQ = BLUE / NM, HOME = 8, ROWS = [[1, 2], [1.2, 4], [1.5, 6]]; // a square of space is one blue wave wide, and home is 8 squares away. Three moments: how much space has grown, and the square light has reached by then
const TRIP = 560, GROW = 0.5 / TRIP; // on the hill: light from this far away arrives 1.5 times as long
const swing = (t) => (mod(t / (BEAT * 6) + 0.5, 1) - 0.5) * 6, hump = (x) => smooth((2 - Math.abs(x)) / 0.75);
/** How long light has traveled, in billions of years, when it arrives k times as long (measured growth of space: 67.7 km/s per megaparsec, 31% matter). */
const years = (k) => { const n = 60, h = (k - 1) / n; let sum = 0; for (let i = 0; i < n; i++) { const a = 1 + (i + 0.5) * h; sum += h / (a * Math.sqrt(0.31 * a ** 3 + 0.69)); } return 14.45 * sum; };
const eye = (s, env) => (env.tall ? { yaw: s.yawT, pitch: s.pitchT } : { yaw: s.yaw, pitch: s.pitch }), BLANK = { look: { ink: "#000", edge: "#000" } };
/** Which way light runs on the page, and where the galaxy sits. On the hill the telescope stays put and the galaxy moves. */
const lay = (s, env) => { const v = eye(s, env), d = space(BLANK, v).p([1, 0, 0]), o = [d[0] * (TRIP - s.far), d[1] * (TRIP - s.far)]; return { v, d, o, home: [d[0] * TRIP, d[1] * TRIP] }; };
const STRIP = { nm: BLUE, grow: 0, run: 0, to: 4 * SQ, amp: 24, half: 24, pack: 1, size: 50, lean: 30, cloth: 1 }; // three waves crossing a strip of ruled space
const HILL = { yaw: -42, pitch: 37, yawT: -67, pitchT: 48, nm: BLUE, grow: GROW, to: TRIP, amp: 40, half: 44, size: 105, lean: 40, night: 1, more: 1 }; // somebody with a telescope
const seen = (nm) => (nm < 490 ? "blue" : nm < 570 ? "green" : nm < 592 ? "yellow" : nm < 622 ? "orange" : nm < 740 ? "red" : "too red to see");

export default {
  ask: "How can light leave a galaxy blue and reach us red?",
  live: true, still: 0.5,
  opening: { yaw: -30, pitch: 27, yawT: -65, pitchT: 46, nm: 400, grow: 0.8 / 950, v: 0, run: 1, hero: 1, to: 1700, back: 0, amp: 46, half: 52, gal: 1, size: 170, lean: 38, trio: 0, pack: 0, cloth: 0, later: 0, band: 0, more: 0, night: 0, board: 0, us: 0, far: TRIP },
  frame: [-190, -170, 900, 560], tall: [-200, -260, 520, 800],
  title: { frame: [-190, -190, 900, 560], tall: [-165, -165, 440, 780], tallRoom: [0, 0, 1, 1], room: [0, 0, 1, 1] },
  beats: [
    { say: "Light travels in waves. The distance from one crest to the next sets its color. Short waves look blue, and long waves look red.", at: "bl", set: { yaw: -18, pitch: 24, yawT: -18, pitchT: 24, nm: GREEN, grow: 0, run: 0, to: 700, back: 700, amp: 27, half: 34, gal: 0, trio: 1 }, frame: [-130, -200, 420, 350], tall: [-90, -190, 230, 350] },
    { say: "A moving galaxy crowds the waves ahead of it and draws out the ones behind. When it flies away from us, those longer, redder waves are the ones we catch.", at: "bl", set: { yaw: -27, pitch: 30, yawT: -66, nm: GREEN, grow: 0, v: 0.2, to: 385, back: 1000, amp: 40, half: 40, size: 130, us: 1 }, frame: [-360, -190, 800, 380], tall: [-155, -225, 390, 560], room: [0, 0.06, 1, 0.94], tallRoom: [0, 0.06, 1, 0.77] },
    { say: "Far galaxies look redder because space itself is growing.", size: "l", at: "tr", set: { ...STRIP, yaw: -26, pitch: 42, yawT: -66, pitchT: 48 }, frame: [-34, -64, 530, 308], tall: [-75, -90, 385, 480], tallRoom: [0, 0.18, 1, 0.96] },
    { say: "Here is one strip of space at three moments. Each square grows, and the wave on it grows too, one wave to a square. The light sets out blue and arrives red.", at: "tr", set: { ...STRIP, yaw: -12, pitch: 26, yawT: -50, later: 1 }, frame: [-75, -68, 900, 485], tall: [-88, -85, 705, 975], room: [0.03, 0.235, 0.97, 0.97], tallRoom: [0, 0.19, 1, 0.98] },
    { say: "Sort a galaxy's light by color and dark lines appear. Hydrogen in its stars has taken those colors out, always the same ones.", at: "tl", set: { ...STRIP, yaw: -12, pitch: 26, yawT: -50, later: 1, cloth: 0, hero: 0, gal: 0, band: 1 }, frame: [150, -60, 440, 240], tall: [-50, 150, 220, 400] },
    { say: "In light from farther galaxies the same lines sit closer to red. This is redshift, and the longer the trip, the more of it there is.", at: "bl", set: { ...HILL, night: 0, hero: 0, gal: 0, band: 1 }, frame: [-130, -30, 900, 440], tall: [-22, -112, 440, 860] },
    { say: "Space never stops growing while the light is on its way, and every wave is drawn out with it. After five billion years, the blue has turned to red.", at: "tr", set: HILL, frame: [-130, -120, 846, 584], tall: [-110, -110, 465, 704], room: [0, 0.06, 1, 1], tallRoom: [0, 0.165, 1, 0.97] },
  ],
  play: { say: "Drag the galaxy farther away. How long must its blue light travel before it gets here too red to see?", at: "tr", set: { ...HILL, board: 1 }, frame: [-310, -235, 1125, 690], tall: [-225, -336, 575, 986], room: [0, 0.06, 1, 1], tallRoom: [0, 0.165, 1, 1] },
  handles: [{ key: "far", min: 130, max: 860, label: "Distance of the galaxy", from: 8, value: (s) => { const k = 1 + GROW * s.far; return `${years(k).toFixed(1)} billion years on the way. The blue light arrives ${seen(BLUE * k)}`; }, at: (s, env) => lay(s, env).o, drag: (p, s, env) => { const { d } = lay(s, env); return TRIP - (p[0] * d[0] + p[1] * d[1]) / (d[0] ** 2 + d[1] ** 2); } }],
  thumb: 0, strip: [1, 4, 6, 7],
  draw(g, s, env) {
    const { look, t, view } = env, pos = env.pos ?? 0, { v, d, o, home } = lay(s, env), w = space(g, { ...v, at: o }), flow = s.run * swing(t);
    const Y = rad(v.yaw), sun = (at) => [0, 1, 2].map((i) => at[i] + 560 * w.eye[i] + [-Math.cos(Y), Math.sin(Y), 0.9][i] * 800); // sunlight from the upper left, wherever we stand
    stars(g, look, { alpha: 0.8, pan: [t * 5, 0] });
    // nothing fades: scenes come in from off the page and leave again. rise: how far the hill is still below us. off(j): how far strip j has gone. gx: how far the galaxy is from its place
    const rise = (1 - smooth(part(s.night, 0.05, 0.9))) * (view[3] - home[1] + 90), hill = (fn) => s.night > 0.01 && g.with({ at: [0, rise] }, fn); hill(() => ground(g, look, env, home, d, rise));
    const strips = pos < 5.5, off = (j) => (pos > 4 ? -1500 * smooth(part(1 - s.cloth, 0.05 * j, 0.74 + 0.08 * j)) : 0), gx = pos < 1 ? -PULL * (1 - s.gal) : pos < 4 ? PULL * (1 - s.gal) : strips ? off(0) : -900 * (1 - smooth(part(s.gal, 0, 0.85))), hero = pos < 4 || (strips ? s.cloth > 0.01 : s.hero > 0.01);
    // ---- one line of light, and the galaxy that sends it
    const near = (x) => lerp(1, smooth((x - 8) / 80), s.gal), stop = pos < 1 ? s.to - gx : pos < 2 ? 385 : strips ? s.to : s.far * smooth(part(s.hero, 0.1, 0.95)), back = pos < 1 ? 0 : pos < 2 ? 1000 + gx : s.back, end = (x) => lerp(1, smooth((stop - x) / 110), strips ? s.us : 1), amp = (x) => s.amp * lerp(near(x) * lerp(0.16, 1, end(x)), hump(x / SQ - 2), s.pack), half = (x) => s.half * lerp(0.2, 1, end(x));
    if (s.v > 0.01) for (const i of [3, 2, 1]) galaxy(w, look, { at: [gx + i * 105, 0, 0], r: s.size, turn: 20, lean: s.lean, seed: 2, alpha: s.gal * (s.v / 0.2) * [0, 0.34, 0.2, 0.1][i], layer: -3 });
    if (s.gal > 0.01) galaxy(w, look, { at: [gx, 0, s.pack * 24], r: s.size, turn: 20 + t * 2, lean: s.lean, seed: 2, layer: -1 });
    const line = { amp, half, flow, alpha: hero ? 1 : 0 };
    ribbon(w, look, { ...line, W: way(s.nm * doppler(s.v, 0), 0), to: back, at: [gx, 0, 0], flip: -1, amp: (x) => s.amp * near(x), half: () => s.half });
    ribbon(w, look, { ...line, W: way(s.nm * doppler(s.v, Math.PI), s.grow), to: stop, at: [gx, 0, s.pack * 34] });
    const small = env.tall ? 30 : 23, globe = (x, z, r) => { earth(w, look, { at: [x, 0, z], r, spin: 60 + t * 4, sun: sun([x, 0, z]), layer: 1 }); if (r / env.px < 26) land(w, look, [x, 0, z], r, 1); };
    if (s.us > 0.01 || (strips && s.cloth > 0.01)) globe(pos < 2 ? 415 + gx : lerp(HOME * SQ, 415, s.us) + off(0), s.pack * 24, pos < 2 ? 44 : lerp(small, 44, s.us));
    // ---- three colors side by side, measured from crest to crest
    if (s.trio > 0.01) for (const [nm, z] of [[BLUE, 1], [GREEN, 0], [RED, -1]]) {
      const away = (1 - smooth(part(s.trio, 0.1, 0.8))) * (env.tall ? 1500 : 640), Z = z * (112 + away), L = nm / NM; if (z) for (const f of [-1, 1]) ribbon(w, look, { ...line, W: way(nm), to: 700, at: [0, 0, Z], flip: f, layer: -z });
      const tip = (x) => w.p([x, -s.half, Z + s.amp + (z ? 0 : away)]); w.paint([0, -s.half, Z], () => dividers(g, look, tip(0), tip(L)), { layer: 6 });
    }
    // ---- one strip of space at three moments
    if (strips && s.cloth > 0.01) for (const [j, [a, c]] of ROWS.entries()) {
      if (j && s.later < 0.01) break;
      const k = lerp(1, a, s.later), z = -j * (env.tall ? 305 : 160) * s.later, q = SQ * k, al = j ? Math.min(1, s.later * 3) : 1, at = lerp(2, c, s.later), dx = off(j), far = pos < 4 ? lerp(-1, HOME + 1, smooth(s.cloth)) : HOME + 1, Q = (x, y, h = 0) => w.p([x * q + dx, y * q, z + h]); // the strip unrolls from the galaxy
      w.paint([300, 0, z - 40], () => g.with({ alpha: al }, () => {
        const edge = [Q(-1, -1.5), Q(far, -1.5), Q(far, 1.5), Q(-1, 1.5)]; g.poly(edge, { fill: g.linear(edge[0], edge[2], [[0, mix(look.ground, look.web, 0.34)], [1, mix(look.ground, look.web, 0.14)]]) });
        g.line([...range(Math.floor(far + 1e-6) + 2, (i) => [Q(i - 1, -1.5), Q(i - 1, 1.5)]), ...range(4, (i) => [Q(-1, i - 1.5), Q(far, i - 1.5)])], { stroke: look.web, width: 1.1, alpha: 0.9 });
        const roll = 15 * Math.sqrt(1 - (far + 1) / (HOME + 2)); if (roll > 0.3) g.line([Q(far, -1.5, roll / 2), Q(far, 1.5, roll / 2)], { stroke: look.edge, thick: roll + 2 * g.px, cap: "butt" }).line([Q(far, -1.5, roll / 2), Q(far, 1.5, roll / 2)], { stroke: mix(look.ground, look.web, 0.6), thick: roll, cap: "butt" });
        g.line([edge[0], edge[1]], { stroke: mix(look.web, look.ink, 0.5), width: 2 });
        const m = Q(at, 0); g.with({ at: m, scale: [1, 0.42] }, () => g.glow([0, 0], q * 2.4, hue(look, BLUE * k), 0.5));
      }), { layer: -4 });
      if (j) { galaxy(w, look, { at: [dx, 0, z + 24], r: s.size, turn: 20 + t * 2, lean: s.lean, seed: 2, alpha: al, layer: -1 }); ribbon(w, look, { W: way(BLUE * k), from: (at - 2) * q, to: (at + 2) * q, at: [dx, 0, z + 34], amp: (d) => s.amp * hump(d / q - at), half, alpha: al }); }
      if (j) globe(HOME * q + dx, z + 24, small);
    }
    // ---- the light of five galaxies, sorted by color. On a phone it stands upright
    if (s.band > 0.01) g.with(env.tall ? { rot: TAU / 4, scale: [1, -1] } : {}, () => {
      const high = lerp(120, 60, s.more), out = (env.tall ? view[3] : view[2]) + 150; haze(g, look, { high: high + 336 * s.more, strength: s.band * (1 - 0.3 * s.more) });
      for (const j of [4, 3, 2, 1, 0]) {
      if (j && s.more < 0.01) continue; const k = 1 + 0.125 * j * s.more, y = j * 84 * s.more, still = 1 - part(1 - s.band, 0, 0.1);
      g.with({ at: [out * (1 - smooth(part(s.band, 0.12 + 0.09 * j, 0.7 + 0.075 * j))), 0] }, () => { // each one slides in, and out again, on its own
        sorted(g, look, { at: [0, y], wide: 740, high, k, rails: j ? 0 : 1 - s.more });
        if (s.more > 0.01) { const f = space(g, { yaw: 0, pitch: 0 }); galaxy(f, look, { at: [-66 - 300 * (1 - s.more), 0, -(y + high / 2)], r: 46 / (1 + 0.22 * j), turn: 30 + j * 70, lean: 55, seed: 2 + j, stretch: k }); f.done(); }
        if (j < 4 && s.more > 0.01) g.line(HYDROGEN.slice(0, 4).flatMap((h) => { const a = h * k, b = h * (k + 0.125 * s.more); return a > FROM && b < TO ? [[[spot(a, 740), y + high], [spot(b, 740), y + 84 * s.more]]] : []; }), { stroke: look.soft, width: 1, alpha: 0.7 * s.more * still });
      });
      }
    });
    w.done();
    hill(() => watcher(g, look, s, env, home, d));
  },
  notes: {
    answer: "Light is a wave, and long waves look redder than short ones. Space between far galaxies is growing, and light crossing it grows along with it. Blue light that travels for five billion years arrives as red light. A galaxy moving away through space reddens its light too, by drawing out the waves it leaves behind.",
    meet: [
      ["The Webb telescope", "Light from the first galaxies has stretched so far on its way here that it has run off the red end of the rainbow and become infrared. The Webb telescope was built to see it."],
      ["Andromeda", "The nearest big galaxy is falling toward us, so its waves are squeezed and its dark lines sit slightly closer to blue. Almost every other galaxy shows the opposite."],
      ["Finding planets", "A planet makes its star sway a little, and the star's dark lines sway with it. In 1995 that gave away 51 Pegasi b, the first planet found around a star like the Sun."],
      ["Speed traps", "Police radar works the same way. Waves that bounce off an oncoming car come back squeezed, and the amount gives its speed."],
    ],
    number: ["1,100", "About how many times longer the oldest light in the sky has grown. It set out as the glow of hot gas, 380,000 years after the universe began, and it reaches us as microwaves."],
    wrong: ["The light is already red when it leaves the galaxy.", "It leaves as the same blue that a nearby galaxy sends. The stretching builds up on the way, a little with every million years of travel, so the light that has traveled longest arrives reddest."],
    about: { name: "Redshift", wiki: "https://en.wikipedia.org/wiki/Redshift" }, see: ["spacetime/expanding-universe", "music/doppler-shift", "optics/dispersion", "astronomy/light-year"],
  },
};

/** A few patches of land for an Earth too small to show its real ones. */
const land = (w, look, at, r, alpha) => w.paint(at, () => { const { g } = w, c = w.p(at); g.with({ alpha, clip: ring(c, r * 0.97, 32) }, () => { for (const [x, y, a, b] of [[-0.42, -0.34, 0.4, 0.27], [-0.1, -0.58, 0.34, 0.2], [0.02, 0.36, 0.22, 0.42], [0.74, -0.12, 0.26, 0.5]]) g.ellipse([c[0] + x * r, c[1] + y * r], a * r, b * r, { fill: mix(look.brass, look.sea, 0.42), alpha: x > 0.5 ? 0.45 : 0.85 }); }); }, { layer: 1.5 });
/** Where the eyepiece is, and the ground under it. */
const spotOf = (home, d) => { const u = unit(d), E = add(home, u, 150); return { u, E, G: E[1] + 100 }; };
const slope = (x, E) => 0.00016 * (x - E[0]) ** 2;
function ground(g, look, env, home, d, rise) {
  const { E, G } = spotOf(home, d), [x0, , x1, y1] = env.view, top = range(41, (i) => { const x = lerp(x0 - 5, x1 + 5, i / 40); return [x, G + slope(x, E)]; });
  if (G + rise < y1 + 60) g.poly([...top, [x1 + 5, Math.max(y1, top.at(-1)[1]) + 5], [x0 - 5, Math.max(y1, top[0][1]) + 5]], { fill: g.linear([0, G], [0, G + 170], [[0, mix(look.ground, look.web, 0.3)], [1, mix(look.ground, look.edge, 0.4)]]) }).line(top, { stroke: mix(look.web, look.ink, 0.25), width: 1.4, alpha: 0.7 });
}
/** The telescope on its legs, and somebody who has found the galaxy. For the reader's turn a prism sorts the light onto a screen that slides in, on whichever side has room. */
function watcher(g, look, s, env, home, d) {
  const { u, E, G } = spotOf(home, d), M = add(home, u, 80), k = 1 + GROW * s.far, b = s.board, left = env.tall, wide = 62, X = left ? E[0] - 390 : E[0] + 184, y1 = G + slope(X, E) - 8, y0 = y1 - (left ? 330 : 405), B = X + (left ? -1 : 1) * 620 * (1 - smooth(b));
    if (b > 0.5) fan(g, look, { E: add(E, u, 8), X: left ? X + wide : X, y0, y1, k, alpha: part(b, 0.72, 1) });
    for (const [dx, dy, c] of [[4, -6, -0.55], [-40, 0, -0.3], [38, 0, -0.42]]) { const f = [M[0] + dx, G + slope(M[0] + dx, E) + dy]; g.poly([[M[0] - 4, M[1] + 8], [M[0] + 4, M[1] + 8], [f[0] + 2.4, f[1]], [f[0] - 2.4, f[1]]], { fill: shade(look.brass, c), stroke: look.edge, width: 1.1 }); }
    g.circle([M[0], M[1] + 9], 7.5, { fill: shade(look.brass, -0.12), stroke: look.edge, width: 1.1 }); telescope(g, look, { at: home, rot: Math.atan2(u[1], u[0]) });
    if (b > 0.01) g.with({ at: [B, y0], rot: TAU / 4, scale: [1, -1] }, () => { haze(g, look, { wide: y1 - y0, high: wide, strength: 0.5 }); sorted(g, look, { wide: y1 - y0, high: wide, k, rails: 1 }); });
    const at = (x) => [x, G + slope(x, E)]; person(g, look, left ? { at: at(E[0] + 15 + 17 * b), h: 108, face: -1 } : { at: at(M[0] - 96), h: 108, face: -1, pose: "reach" });
    if (b > 0.01) { const q = add(home, d, -s.far); g.label(`${years(k).toFixed(1)} billion years on the way`, [Math.max(q[0], env.view[0] + 104 * env.px), Math.max(q[1] - s.size * 0.9, env.view[1] + (env.tall ? 0 : 92) * env.px)], { alpha: part(b, 0.6, 1), color: look.ink, size: 14 }); }
}
