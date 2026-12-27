import { P, TAU, add, clamp, dist, lerp, phase, rad, range, ring as circle, sub } from "../../engine/math.mjs";
import { move } from "./_camera.mjs";
import { HANGS, HILL, HORIZON, START, STAND, longEnd, lunarGround, lunarSky, turned } from "./_tidal-locking.mjs";
import { EARTH, MOON, dir, earth, facing, mix, moon, path, shade, space } from "./parts.mjs";
import { sky } from "./_sky.mjs";

// Earth sits at 0,0,0 and the Moon stands D behind it along y, so with yaw 0 and pitch 0 we look at the Moon from Earth.
// `hold` keeps the Moon in the middle of the page. `top` scenes look straight down on the orbit with Earth at the right, or at the top on a phone.
const MOONS = 12, STEP = 360 / MOONS, DEEP = 180 / Math.PI;
const LOOP = { frame: [-292, -232, 584, 450], tall: [-216, -232, 432, 500] };
const above = { yaw: 450, pitch: 90, top: 1, earth: 1 };

export default {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "Why do we only ever see one side of the Moon?",
  live: true, still: 0,
  opening: { yaw: 0, pitch: 0, top: 0, hold: 1, D: 250, earth: 0, month: 0, lock: 0, pin: 0, big: 1, ground: 0, egg: 0, pulls: 0, spinning: 0, time: -1, groove: 0, lit: 0.6 },
  title: { set: { pin: 1, big: 1.25, yaw: -24, pitch: 7, lit: 0.8 }, frame: [-36, -17.6, 50, 31.6], tall: [-29, -34, 58, 60] },
  frame: [-24, -20, 48, 40], tall: [-20, -24, 40, 48],
  beats: [
    { say: "The Moon shows us the same face every night. Stick a pin in the middle of it, and from Earth the pin hardly moves.", at: "bl", set: { pin: 1, big: 0.7, yaw: -9, pitch: 5, lit: 1.2 }, frame: [-26, -17, 52, 30], tall: [-22, -30, 44, 56] },
    { say: "This is the back, with hardly any dark plains. Nobody had seen it until 1959, when a Soviet spacecraft flew around behind the Moon and took its picture.", at: "l", set: { pin: 1, yaw: 180 }, frame: [-28.5, -29.5, 57, 57], tall: [-29, -36, 58, 64] },
    { say: "Suppose the Moon did not turn at all. The pin would keep pointing the same way, and in one month we would see every side.", at: "l", set: { yaw: 345, pitch: 50, hold: 0, earth: 1, month: 1, pin: 1, big: 1.9, lit: 0.25 }, ...LOOP },
    { say: "The pin always faces us, so the Moon turns once a month.", size: "l", at: "l", set: { yaw: 345, pitch: 50, hold: 0, earth: 1, month: 1, lock: 1, pin: 1, big: 1.9, lit: 0.25 }, ...LOOP },
    { say: "Stand on the near side, well in from the edge, and Earth never rises or sets. It spins and has phases, but it stays in one part of the sky.", at: "bl", set: { yaw: 345, pitch: 20, earth: 1, month: 0, lock: 1, pin: 1, ground: 1 }, frame: [-12, -8, 24, 15], tall: [-8, -12, 16, 24] },
    { say: "Earth caused this. It pulls harder on the near end of the Moon than on the far end, and that stretches the Moon. The real stretch is far too small to see.", at: "l", set: { ...above, D: 196, egg: 1, pulls: 1 }, room: [0.35, 0, 1, 1], frame: [-42, -58, 166, 116], tall: [-52, -120, 104, 172] },
    { say: "Long ago the Moon turned faster. Rock bends slowly, so the long end was always late and got carried past us. Earth kept pulling it back.", at: "l", set: { ...above, D: 196, pin: 1, egg: 1, pulls: 1, spinning: 1, time: 0 }, frame: [-49, -49, 114, 98], tall: [-48, -78, 96, 130] },
    { say: "The red line follows the pin, from the inside out. Round and round it goes, then slower. It rocks from side to side and settles, pointing at Earth.", at: "l", set: { ...above, D: 262, pin: 1, egg: 1, spinning: 1, time: 1, groove: 1 }, frame: [-112, -112, 290, 224], tall: [-116, -225, 232, 330] },
    { say: "Earth stretched the Moon and kept pulling on the long end, until the Moon could no longer turn past us.", at: "r", set: { time: 1, yaw: 338, pitch: 14, D: 332, hold: 0, earth: 1, lock: 1, pin: 1, big: 1.5, lit: 0.35 }, frame: [-70, -125, 240, 190], tall: [-60, -130, 210, 270] },
  ],
  play: { say: "Spin the Moon, and count how often the pin passes Earth before it is caught. Or pull the end of the red line back and turn it by hand.", at: "l", set: { ...above, D: 262, hold: 1, pin: 1, big: 1, lit: 0.6, egg: 1, spinning: 1, time: 1, groove: 1 }, frame: [-112, -112, 290, 224], tall: [-116, -225, 232, 330] },
  buttons: [{ name: "spin", label: "Spin the Moon", from: 10, lasts: 11, set: { time: 1 }, says: "The Moon spins more and more slowly, until the pin is caught facing Earth" }],
  handles: [{ key: "time", min: 0, max: 1, from: 10, label: "The end of the red line, from the first turn to the last",
    value: (s) => { const past = Math.max(0, Math.floor(-turned(s.time) / TAU + 0.5)), a = Math.abs(((turned(s.time) * DEEP + 540) % 360 + 360) % 360 - 180); return `${s.time > 0.995 ? "The Moon is caught, and the pin points at Earth" : `The pin points ${Math.round(a)} degrees away from Earth, with ${past} full ${past === 1 ? "turn" : "turns"} to go`}`; },
    at: (s, env) => trackAt(s, env, clamp(s.time)), drag: (p, s, env) => { let best = s.time, d = 1e9; for (let u = Math.max(0, s.time - 0.07); u <= Math.min(1, s.time + 0.07) + 1e-9; u += 0.002) { const q = dist(trackAt(s, env, u), p) + 30 * Math.abs(u - s.time); if (q < d) { d = q; best = u; } } return best; } }],
  thumb: 8, strip: [1, 4, 7, 8],
  draw(g, s0, env) {
    const { look, t, tall, since } = env, go = move(this, env), { i: n, u: q, A, B } = go, creep = (t * 5) % STEP, swing = phase(q, 0.06, 1);
    const s = n === 2 ? { ...s0, yaw: lerp(A.state.yaw, B.state.yaw, swing), pitch: lerp(A.state.pitch, B.state.pitch, swing), month: swing } : s0; // from behind the Moon we draw back first and swing around second
    const { yaw, pitch, D } = stand(s, tall), M = [0, D, 0], bare = space(g, { yaw, pitch }), c0 = bare.p(M), sun = sees({ yaw, pitch }, -0.74, 0.34, s.lit);
    // the scene on the ground is drawn in its own units, around the middle of the page
    const U = tall ? env.w / 560 : Math.max(env.w / 2000, env.h / 900), [x0, y0, x1, y1] = env.view, here = { at: [(x0 + x1) / 2, (y0 + y1) / 2], scale: U * env.px };
    const hangs = HANGS(tall), up = (E) => [add(E.c, hangs.at, U / E.k), (hangs.r * U) / E.k], hill = (E) => [add(E.c, [STAND(tall)[0], HORIZON(tall) + HILL], U / E.k), (HILL * U) / E.k];
    // the ground is the top of the Moon: one rigid place, drawn once we are near enough to make it out
    const ground = (ball) => { const near = ball.r / HILL / (U * env.px), k = phase(near, 0.1, 0.34); return { k, draw: () => { if (k > 0) g.with({ at: ball.at, scale: ball.r / HILL, alpha: k }, () => g.with({ at: [-STAND(tall)[0], -HORIZON(tall) - HILL] }, () => lunarGround(g, look, env, near))); } }; };
    sky(g, look, { t, n: 170 });
    if (n === 4) { // the twelve Moons close up into one, we come down behind it, and it widens into the ground
      const v = stand(A.state, tall), six = [0, -v.D, 0], down = phase(q, 0.2, 0.97), open = 1 - phase(q, 0, 0.45), ball = go.from(space(g, v).p(six), MOON, ...hill(B), down), land = ground(ball);
      g.with(here, () => lunarSky(g, look, env, phase(q, 0.35, 0.85)));
      const low = { yaw: v.yaw, pitch: lerp(v.pitch, 4, phase(q, 0.08, 0.6)) }, spots = range(MOONS, (i) => 180 + (i * STEP + creep - 180) * open), some = (far) => g.with({ at: ball.at, scale: ball.r / MOON }, () => g.with({ clip: far || open > 0 ? undefined : sharp(ball.r / env.px) }, () => {
        const w = space(g, { ...low, at: space(g, low).p(six).map((c) => -c) }), at = (o) => dir(0, 90 + o).map((c) => c * v.D);
        if (far) track(w, look, at, spots, v.D, (i) => (i === MOONS - 1 ? 1 - phase(q, 0, 0.12) : 1));
        ring(w, look, at, (open > 0 ? spots : [180]).filter((o) => Math.abs(o - 180) > 90 === far), { ...s, lock: 1 }, sees(low, -0.74, 0.34, A.state.lit), (o) => 270 + o, 1 - phase(q, 0, 0.2)); w.done(); if (!far) dusk(g, look, phase(q, 0.45, 0.75));
      }));
      some(true); globe(g, look, t, go.from([0, 0], EARTH, ...up(B), phase(q, 0.15, 0.92)), v, phase(q, 0.15, 0.92), A.state.lit); if (land.k < 1) some(false);
      return land.draw();
    }
    // close behind the Moon, Earth looks small enough to hide. As we draw back it comes out and takes its true size
    const f = n === 2 ? 0.22 ** (1 - phase(q, 0, 0.8)) : 1, near = (m) => m.map((v, j) => M[j] + (v - M[j]) * f);
    // the Moon sits at C on the page, and the rest follows from that. hold 1 keeps the Moon in the middle, 0 keeps Earth there.
    // Near the end the Moon goes straight across, so that its track stays off the words
    const both = add(go.shift, c0, f * (1 - s.hold)), rest = ({ state: v }) => { const o = stand(v, tall); return v.hold ? [0, 0] : space(g, o).p([0, o.D, 0]); };
    const C = n === 5 ? [0, 0] : n < 8 ? both : P(go.from(rest(A), 1, rest(B), 1).at, both, tall ? 0.5 : 0), w = space(g, { yaw, pitch, at: sub(C, c0) }), p = w.p;
    if (n === 5) { // back up from the ground
      const v = stand(B.state, tall), k = phase(q, 0.04, 0.9); g.with(here, () => lunarSky(g, look, env, 1 - phase(q, 0.1, 0.55)));
      globe(g, look, t, go.from(...up(A), space(g, v).p([0, v.D, 0]).map((c) => -c), EARTH, k), v, 1 - k, B.state.lit);
    } else if (n > 2 || (n === 2 && q > 0)) { const E = { at: near([0, 0, 0]), r: EARTH * f, sun, lean: 30, clouds: 0.9, cities: 0.6 }; E.spin = facing(E, -30, [-2e3, -9e3, 0]) + t * 5; earth(w, look, E); }

    if (s.month > 0) { // a month of Moons. One runs all the way around and leaves the others behind it. Then they creep along together, one place every few seconds
      const run = n === 2 ? 330 * phase(q, 0.55, 0.97) : 330, c = n === 2 ? creep * phase(q, 0.85, 1) : creep, at = (o) => near(dir(0, 90 + o).map((v) => v * D)), spots = range(MOONS, (i) => Math.min(i * STEP, run) + c);
      track(w, look, at, spots, D * f, (i) => (i === MOONS - 1 && n === 2 ? phase(q, 0.9, 1) : 1));
      ring(w, look, at, spots.filter((o, i) => i === 0 || o > spots[i - 1] + 0.01), s, sun, (o) => 270 + (o - c >= 180 ? o - 360 : o) * s.lock, s.lock); w.done(); return;
    }
    // how far the Moon has turned past the line to Earth
    const pressed = since?.spin, run = pressed < 1e5 ? pressed : null, u = run != null ? clamp(run / 10) : clamp(s.time), w0 = n > 7 ? 0 : s.spinning * (1 - phase(s.time, 0, 0.15)), free = rad(((t * 34 + 180) % 360 - 180) * w0);
    const e = 0.26 * (n === 5 ? phase(q, 0.55, 1) : s.egg), a = (u > 0 ? turned(u) : START * s.spinning) + free, long = lerp(0, longEnd(u), s.spinning), face = 270 + a * DEEP;
    // the pin flies in along its own line, and its shadow comes to meet it
    const lift = n === 6 ? 150 * (1 - phase(q, 0.12, 0.66)) ** 1.6 : 0, nail = { ...s, pin: n === 6 ? +(q > 0) : n === 5 ? 0 : s.pin, lift }, off = lift ? space(g, stand(B.state, tall)).p(dir(0, face)).map((v) => v * lift) : [0, 0];
    if (e <= 0 && n !== 5) { moon(w, look, { at: M, sun, turn: face, night: 0.8 }); stick(w, look, M, face, nail, off); w.paint(M, () => cast(w, look, M, face, sun, nail, 1), { layer: 0.4 }); w.done(); return; }
    w.done();
    const ball = n === 5 ? go.from(...hill(A), [0, 0], MOON, phase(q, 0.03, 0.88)) : { at: [0, 0], r: MOON }, land = n === 5 ? ground(ball) : { k: 0 };
    if (land.k < 1) g.with({ at: ball.at, scale: ball.r / MOON }, () => {
      const to = (h) => { const v = bare.p(dir(0, h * DEEP + 270)); return [v[0], v[1]]; }, reach = (h) => { const k = Math.cos(h - long), m = Math.sin(h - long), x = MOON * (1 + e), y = MOON * (1 - e * 0.45); return (x * y) / Math.hypot(y * k, x * m); };
      const axis = to(long), rot = Math.atan2(axis[1], axis[0]), line = n === 6 ? phase(q, 0.25, 0.9) : 1;
      if (n === 6 || n === 7) g.line([add(C, to(0), MOON * 0.2), add(C, to(0), lerp(MOON * 0.2, D - EARTH, line))], { stroke: look.cream, width: 1.1, dash: [3, 6], alpha: 0.7 * (n === 7 ? 1 - phase(q, 0, 0.4) : 1) });
      if (n > 6) groove(g, look, C, (h) => to(h + free), n === 7 ? u : n === 8 ? 1 - phase(q, 0, 0.55) : run != null ? u : Math.min(u, phase(q, 0.35, 1)), D, n === 9 && q > 0.99);
      const needle1 = needle(w, look, M, face, reach(a), nail, off); if (needle1.away) needle1.draw();
      // the Moon, stretched along its long end. The rock turns inside the shape
      g.with({ at: C, rot }, () => g.with({ scale: [1 + e, 1 - e * 0.45] }, () => { const v = space(g, { yaw: yaw + rot * DEEP, pitch }), S = [Math.cos(rot), Math.sin(rot)], lx = -0.74 * S[0] - 0.34 * S[1], ly = 0.74 * S[1] - 0.34 * S[0]; const body = () => { moon(v, look, { at: [0, 0, 0], turn: face, night: lerp(0.8, 0.7, s.egg), sun: sees({ yaw: yaw + rot * DEEP, pitch }, lx, -ly, s.lit) }); v.done(); }; if (n === 5) g.with({ clip: sharp(ball.r / env.px) }, body); else body(); if (n === 5) dusk(g, look, 1 - phase(q, 0.3, 0.6)); }));
      if (s.top < 0.5) cast(w, look, M, face, sun, nail, 1 - phase(s.egg, 0, 0.4)); if (!needle1.away) needle1.draw();
      const tug = n === 5 ? phase(q, 0.72, 1) : n === 7 ? 1 - phase(q, 0, 0.5) : s.pulls;
      if (tug > 0.02) for (const k of [1, -1]) { // Earth's pull on each end, from the real law, drawn to one scale
        const o = add(C, axis, k * MOON * (1 + e)), O = p([0, 0, 0]), d = sub(O, o), L = Math.hypot(...d), pull = (2.4 * MOON * 160 ** 2) / L ** 2 * 0.46 * tug; rod(g, look, add(o, d, 2.5 / L), d.map((v) => (v / L) * pull)); }
      if (n === 6 || (n === 7 && q < 0.16)) { const h0 = Math.atan2(to(rad(100))[1], to(rad(100))[0]), h = (k) => h0 - rad(74) * k; g.spin(C, MOON * 1.62, h(n === 7 ? phase(q, 0, 0.16) : 0), h(n === 6 ? phase(q, 0.6, 1) : 1), { stroke: look.cream, width: 2, head: 12, alpha: n === 6 ? phase(q, 0.64, 0.72) : 1 - phase(q, 0.1, 0.16) }); }
    });
    if (n === 5) land.draw();
  },
  notes: {
    answer: "Long ago the Moon turned faster. Earth's pull stretched it a little, and the slow rock always carried the long end past the line to Earth. Earth pulled it back, again and again, like a brake. Now the Moon turns exactly once on each trip around us, so one side always faces us. This is called tidal locking.",
    meet: [["Pluto and Charon", "This pair has locked each other. From one side of Pluto, its big moon Charon hangs in the sky and never sets. From the other side it can never be seen."], ["Mercury", "The Sun has slowed Mercury to exactly three turns for every two trips around it."], ["Your next day", "The Moon is braking Earth too. The day grows longer by about 2 thousandths of a second every hundred years."], ["The big moons of Jupiter", "Io, Europa, Ganymede and Callisto all keep one side toward their planet."]],
    number: ["59%", "How much of the Moon can be seen from Earth over time. Its path is a little stretched and tilted, so it seems to nod and shake its head, which lets us peek around the edges."],
    wrong: ["The far side of the Moon is always dark.", "It gets as much sunlight as the near side, about two weeks of day and then two weeks of night. When our Moon looks new and black, the far side is in full sun."],
    about: { name: "Tidal locking", wiki: "https://en.wikipedia.org/wiki/Tidal_locking" }, see: ["astronomy/tides", "mechanics/pendulum", "astronomy/lunar-phases", "spaceflight/orbit"],
  },
};

/** Where we look from, and how far away the Moon is drawn. On a phone the orbit stands upright, and the two draw closer while the view swings, so that both stay on the page. */
const stand = (s, tall) => ({ yaw: s.yaw + (tall ? 360 - 270 * s.top : 0), pitch: s.pitch + (tall ? 20 * s.month : 0), D: tall ? lerp(s.D, 186, s.month) * (1 - 1.4 * s.top * (1 - s.top) * (1 - s.pulls)) : s.D });
/** A light direction given on the page (right, up, toward us), turned into the space of a view. */
const sees = ({ yaw, pitch }, x, y, z) => { const Y = rad(yaw), T = rad(pitch); return [Math.cos(Y) * x + Math.sin(Y) * Math.sin(T) * y - Math.sin(Y) * Math.cos(T) * z, -Math.sin(Y) * x + Math.cos(Y) * Math.sin(T) * y - Math.cos(Y) * Math.cos(T) * z, Math.cos(T) * y + Math.sin(T) * z].map((v) => v * 1e6); };
/** The Moon has no air. As it grows to r pixels, this trims away the glow around it, so that its edge is sharp by the time it is the horizon. */
const sharp = (r) => circle([0, 0], MOON * lerp(1.6, 1.001, phase(r, 160, 620)), 420);
/** Where the red line is at time u, on the page of the last screen. */
const trackAt = (s, env, u) => { const o = stand(s, env.tall), v = space({ look: env.look }, { yaw: o.yaw, pitch: o.pitch }).p(dir(0, turned(u) * DEEP + 270)); return [v[0], v[1]].map((c) => c * trackR(o.D, u)); }, trackR = (D, u) => lerp(44, D - EARTH - 1, u);
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit3 = (a) => { const L = Math.hypot(...a); return a.map((v) => v / L); };
/** Earth, one ball all the way between its place in space (k 0) and its place in the lunar sky (k 1). v is where space looks from. */
const globe = (g, look, t, { at, r }, v, k, lit) => {
  const o = { yaw: lerp(v.yaw, 360 * Math.round(v.yaw / 360), k), pitch: lerp(v.pitch, 0, k) }, w = space(g, { ...o, at }), E = { at: [0, 0, 0], r, sun: sees(o, lerp(-0.74, -0.86, k), lerp(0.34, 0.12, k), lerp(lit, 0.5, k)), lean: lerp(30, -155, k), clouds: lerp(0.9, 1, k), cities: lerp(0.6, 0.8, k) };
  E.spin = facing(E, lerp(-30, -28, k), [lerp(-2e3, 0, k), -9e3, 0]) + t * 5; earth(w, look, E); w.done();
};
/** From close by, the Moon is as gray as the ground we are about to stand on. */
const dusk = (g, look, k) => { if (k > 0) g.circle([0, 0], MOON * 1.001, { fill: mix(look.cream, look.ground, 0.34), blend: "multiply", alpha: 0.75 * k }); };
/** The Moons at the given spots on the orbit, with their pins. A spot is how many degrees it is past the first one. */
const ring = (w, look, at, spots, s, sun, turn, sight) => { const O = at(0).map((v, j) => (v + at(180)[j]) / 2); for (const o of spots) { const m = at(o), f = turn(o), on = (d) => w.p(m.map((v, j) => O[j] + (v - O[j]) * d)), D = Math.hypot(...m.map((v, j) => v - O[j])); moon(w, look, { at: m, sun, turn: f, night: lerp(0.8, 0.72, s.month > 0 && s.earth < 1 ? s.month : 1) }); if (sight > 0) w.paint(m.map((v, j) => (v + O[j]) / 2), () => w.g.line([on(104 / D), on((D - 50) / D)], { stroke: look.cream, width: 1, dash: [2, 6], alpha: 0.5 * sight })); stick(w, look, m, f, s); } };
/** The orbit between them. part says how much of each stretch is drawn. */
const track = (w, look, at, spots, D, part) => { const skip = 2 * Math.asin(MOON / (2 * D)) * DEEP; for (const [i, o] of spots.entries()) { const a = o + skip, b = (spots[i + 1] ?? spots[0] + 360) - skip, e = lerp(a, b, part(i)); if (e > a) path(w, look, range(13, (j) => at(lerp(a, e, j / 12))), { alpha: 0.7, width: 1.2 }); } };
/** How tall the pin is. */
const stands = (s) => 12.4 + 2.4 * s.big;
/** The pin in the middle of the near side of a Moon at m that is turned by `turn` degrees. Its foot stands r from the middle. off moves it on the page while it flies in. */
const needle = (w, look, m, turn, r, s, off = [0, 0]) => {
  const up = dir(0, turn), on = (d) => m.map((v, i) => v + up[i] * d), R = lerp(1.7 * s.big, 2.6, s.top) * s.pin, wide = Math.max(R * 0.36, 1.5 * w.g.px);
  const draw = () => w.g.with({ at: off }, () => { const a = w.p(on(r)), b = w.p(on(r + lerp(stands(s), 11, s.top) * s.pin)), q = sub(b, a), L = Math.hypot(...q) || 1, turnUp = q[0] > 0 ? 1 : -1, side = [(turnUp * q[1]) / L, (-turnUp * q[0]) / L]; w.g.line([a, b], { stroke: look.edge, thick: wide + 2 * w.g.px, cap: "butt" }).line([a, b], { stroke: shade(look.brass, -0.12), thick: wide, cap: "butt" }).line([add(a, side, wide * 0.2), add(b, side, wide * 0.2)], { stroke: shade(look.brass, 0.5), thick: wide * 0.26, cap: "butt" }).circle(b, R, { fill: w.g.radial(b, R, [[0, shade(look.rust, 0.4)], [0.5, look.rust], [1, shade(look.rust, -0.3)]], add(b, [-R * 0.3, -R * 0.35])), stroke: look.edge, width: 1 }); });
  return { away: dot3(up, w.eye) < 0, foot: on(r), draw: s.pin > 0 ? draw : () => {} };
};
/** The same pin on a round Moon, sorted with the rest. When it leans away, the Moon hides its foot and its head shows past the edge. */
const stick = (w, look, m, turn, s, off) => { const n = needle(w, look, m, turn, MOON, s, off); w.paint(n.foot, n.draw, { layer: n.away ? -0.5 : 0.5 }); };
/** The shadow of the pin. Each point of it is found by following the sunlight past the pin until it meets the rock. */
const cast = (w, look, m, turn, sun, s, k) => {
  const up = dir(0, turn), q = Math.hypot(...sun), v = sun.map((c) => -c / q), L = stands(s) * s.pin, H = MOON + (s.lift ?? 0), R = 1.7 * s.big * s.pin, seen = k * phase(dot3(up, w.eye), 0.5, 0.9); if (seen <= 0 || s.pin <= 0) return;
  const land = (o) => { const b = dot3(o, v), d = b * b - dot3(o, o) + MOON * MOON; return d < 0 ? null : w.p(o.map((c, i) => m[i] + c + v[i] * (-b - Math.sqrt(d)))); };
  const side = unit3([v[1], -v[0], 0]), over = [v[1] * side[2] - v[2] * side[1], v[2] * side[0] - v[0] * side[2], v[0] * side[1] - v[1] * side[0]], tip = up.map((c) => c * (H + L));
  const hides = R / Math.sqrt(1 - dot3(up, v) ** 2 + 1e-4), stem = range(25, (i) => land(up.map((c) => c * (H + ((L - hides) * i) / 24)))).filter(Boolean), head = range(28, (i) => { const f = (i / 28) * TAU; return land(tip.map((c, j) => c + R * (Math.cos(f) * side[j] + Math.sin(f) * over[j]))); });
  w.g.line(stem, { stroke: look.edge, thick: R * 0.36, cap: "butt", alpha: 0.4 * seen }); if (head.every(Boolean)) w.g.poly(head, { fill: look.edge, alpha: 0.4 * seen });
};
const rod = (g, look, p, k) => { const L = Math.hypot(...k), wide = Math.min(3.4, L * 0.22), h = Math.min(3 * wide, L * 0.5), d = k.map((v) => v / L), n = [-d[1], d[0]], q = add(p, k), b = add(q, d, -h); g.poly([add(p, n, wide / 2), add(b, n, wide / 2), add(b, n, wide * 1.4), q, add(b, n, -wide * 1.4), add(b, n, -wide / 2), add(p, n, -wide / 2)], { fill: look.light, stroke: look.edge, width: 1 }); };
/** The track of the pin while the spin runs down, up to time u: a red wire, laid from the inside out. The oldest turns are the darkest. */
function groove(g, look, C, to, u, D, faint) {
  const at = (q) => add(C, to(turned(q)), trackR(D, q)), pts = (a, b) => { const m = Math.max(2, Math.ceil((b - a) * 900)); return range(m + 1, (i) => at(lerp(a, b, i / m))); }, wide = Math.max(1.5, 2.3 * g.px), tone = (k) => mix(mix(look.rust, look.ground, 0.5), shade(look.rust, 0.06), k);
  if (faint && u < 0.999) g.line(pts(u, 1), { stroke: look.cream, width: 1, alpha: 0.2 });
  if (u <= 0.001) return;
  g.line(pts(0, u), { stroke: look.edge, thick: wide + 3 * g.px });
  const N = 24; for (let i = 0; i < N && i / N < u; i++) { const a = i / N, b = Math.min(u, (i + 1) / N), l = pts(a, Math.min(u, b + 0.002)); g.line(l, { stroke: tone(phase((a + b) / 2, 0, 0.75)), thick: wide, cap: "round" }); }
  g.line(pts(0, u).map((p) => add(p, [-wide * 0.16, -wide * 0.2])), { stroke: shade(look.rust, 0.5), thick: wide * 0.24, alpha: 0.55 });
  if (u < 0.999) g.circle(at(u), Math.max(wide * 1.5, 5 * g.px), { fill: mix(look.rust, look.light, 0.5), stroke: look.edge, width: 1 });
}
