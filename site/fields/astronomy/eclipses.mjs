import { P, add, clamp, lerp, mod, perp, phase, rad, range, ring, smoother, sub, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { EARTH, MOON, earth, facing, moon, path, sunbeam } from "./parts.mjs";
import { move } from "./_camera.mjs";
import { sky } from "./_sky.mjs";
import { LEAN, RIGHT, TRUE, YEARK, around, blackSun, copper, footprint, hull, onGround, redMoon, redShare, tip, underneath, wedge, year, yearAt } from "./_eclipses.mjs";

// Sunlight runs along x, from the left. The Moon's shadow is as far from the Sun line as the Moon is, whatever the distance.
// These are the new Moons of 2027. Each one finds the Moon 30.67 degrees farther along the wave of its leaning path.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Aug", "Sep", "Oct", "Nov", "Dec"], TOP = TRUE * Math.sin(rad(LEAN)), wave = (i) => TOP * Math.sin(rad(-3.2 + (i - 1) * 30.67)), GAP = 217;
const cell = (i, tall) => (tall && i > 6 ? [(i - 10.5) * GAP, 860] : [(i - 4) * GAP, 0]);
const SEEN = { yaw: 52, pitch: -12, hz: 14 }, RED = [[2900, -20], [1130, 240]], BIG = 220, Y = [yearAt(RED[0]), yearAt(RED[1], true)], box = (o, k, [x, y, w, h]) => [o[0] + x * k, o[1] + y * k, w * k, h * k];
// On the last screen the Moon is drawn far too close, and Earth's shadow is squeezed together by as much. So where the full Moon stands, the shadow is as wide as it is in life: 72 where Earth is 100.
const TIP = 21700 * (330 / TRUE), DEEP = (x) => EARTH * (1 - x / TIP), RIDE = 2, SIDE = (tall) => (tall ? 62 : 46), LOW = -7;
/** Where the Moon is: m degrees past new, on a path that leans, plus whatever the reader's hand adds: up or down only. A push across the light would run along the shadow on the page, where nobody can see it leave. */
const moonAt = (s) => { const a = rad(180 + s.m), z = rad(s.lean); return [s.D * Math.cos(a) * Math.cos(z), s.D * Math.sin(a), -s.D * Math.cos(a) * Math.sin(z) + s.hz]; };
/** The last screen's way around Earth, in degrees past new. A button sends the Moon on, always the way the real one goes. Where it had got to is kept from frame to frame, so a second press on the way takes over from there. */
const trip = { name: "", t: 0, m: 0, a: 0, b: null };
function ride(s, { since, pos, still }) {
  if (still) return 180 * s.far; // no movement wanted, or the page is only measuring its words: the trip on the screen must not notice
  const name = ["newMoon", "fullMoon"].find((k) => since[k] < Infinity) ?? "", t = since[name] ?? Infinity;
  if (name && (name !== trip.name || t < trip.t)) { trip.a = mod(trip.m, 360); trip.b = name === "fullMoon" ? 180 : 0; while (trip.b < trip.a - 0.01) trip.b += 360; }
  if (pos < 9.5) trip.b = null; // the reader has scrolled on
  return Object.assign(trip, { name, t, m: trip.b !== null && t < RIDE ? lerp(trip.a, trip.b, smoother(t / RIDE)) : 180 * s.far }).m;
}
/** On a phone the ring hangs under the Moon, or the ring and the finger would hide the red that the reader has to judge. */
const below = (env, k = 1) => (env?.tall || env?.low ? MOON * k + 21 * env.px : 0);
const eyes = (g, s) => space(g ?? { look: { ink: "#000" } }, { yaw: s.yaw, pitch: s.pitch }), LIT = [-1e6, 0, 0];

const study = {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "Why isn't there an eclipse every month?",
  live: true, still: 0,
  opening: { yaw: 0, pitch: 0, D: 330, m: 0, lean: 0, hz: 14, beam: 1, half: 240, path: 0, level: 0, ground: 0, row: 0, red: 0, into: 0, year: 0, rot: 0, name: 0, far: 0 },
  frame: [-400, -150, 560, 300], tall: [-300, -300, 420, 600],
  title: { set: { yaw: 40, pitch: -12, half: 140 }, frame: [-285, -128, 400, 235], tall: [-268, -260, 372, 500] },
  beats: [
    { say: "The Moon drags a cone of shadow behind it through space.", at: "bl", set: { half: 330 }, frame: [-366, -56, 262, 100], tall: [-368, -110, 175, 270] },
    { say: "Where the point touches Earth it makes a dark spot, often between 100 and 300 kilometers wide.", at: "bl", set: { ...SEEN, half: 330 }, frame: [-128, -88, 170, 100], tall: [-104, -88, 84, 126] },
    { say: "Stand in the spot and the Sun goes out at midday: a total solar eclipse. The Sun is about 400 times wider than the Moon and about 400 times farther away, so the Moon fits right over it.", at: "bl", on: "edge", set: { ...SEEN, half: 330, ground: 1 }, frame: [-109, -72, 122, 72], tall: [-92, -72, 60, 91] },
    { say: "The Moon passes between us and the Sun once a month. So its shadow ought to land on us every month.", at: "r", room: [0.03, 0.06, 0.66, 0.95], set: { pitch: 90, m: 360, path: 1, rot: 1 }, frame: [-400, -370, 760, 740], tall: [-345, -400, 690, 800] },
    { say: "Now look from the side. The Moon's path leans by 5 degrees, so the Moon rides a little high. The shadow still seems to hit.", at: "bl", set: { m: 360, path: 1, lean: LEAN, hz: 0, level: 1, half: 190 }, frame: [-385, -132, 720, 314], tall: [-372, -330, 490, 620] },
    { say: "But the real Moon is 30 Earths away. That far out, 5 degrees is a miss.", size: "l", at: "bl", set: { m: 360, D: TRUE, lean: LEAN, hz: 0, path: 1, level: 1, name: 1, rot: 0.6, half: 960 }, frame: [-6250, -1180, 6900, 2160], tall: [-3900, -5500, 4500, 6100] },
    { say: "These are the new Moons of 2027, seen from the Sun. Most pass above us or below us. Only two of them put a shadow on Earth.", at: "bl", set: { yaw: 90, m: 360, D: TRUE, lean: LEAN, hz: 0, beam: 0, row: 1 }, frame: [-990, -610, 2850, 1230], tall: [-990, -600, 1630, 2050] },
    { say: "At full Moon, Earth is in the middle. Most months its shadow misses too. A hit is a lunar eclipse. With the whole Moon inside, its only light comes through Earth's air, which scatters much of the blue and lets red pass.", at: "l", set: { yaw: 90, m: 360, D: TRUE, lean: LEAN, hz: 0, beam: 0, row: 1, red: 1, into: 1 }, frame: [RED[0][0] - 242, RED[0][1] - 242, 484, 484], tall: [RED[1][0] - 160, RED[1][1] - 262, 320, 540] },
    { say: "The path keeps its lean all year, drawn steeper here. About twice a year it crosses our level nearly in line with the Sun, and a shadow can land. Most months the Moon is too high or low.", at: "bl", set: { beam: 0, yaw: 90, m: 360, D: TRUE, lean: LEAN, hz: 0, year: 1 }, frame: box(Y[0], YEARK, [-1330, -640, 2660, 1330]), tall: box(Y[1], YEARK, [-250, -1120, 1560, 2250]) },
  ],
  play: { say: "Drag the new Moon until its dark shadow lands on Earth: a solar eclipse. Then send it around to full Moon and make a lunar one that turns only half the Moon red.", at: "bl", set: { yaw: SIDE(), pitch: LOW, beam: 1, half: 200, m: 0, D: 330, lean: 0, year: 0, hz: 114 }, frame: [-262, -177, 524, 354], tall: [-184, -196, 368, 392], low: { frame: [-262, -150, 524, 306] } },
  handles: [{ key: "hz", min: -120, max: 120, from: 10, keeps: true, label: "Moon up and down", value: told, at: (s, env) => { if (!(env?.pos > 9 && env.w)) return eyes(null, s).p(moonAt(s)); const { e, z } = arrive(s, env, move(study, env)), M = eyes(null, z).p(moonAt(z)); return add(add(e.at, M, e.r / EARTH), [0, below(env, e.r / EARTH)]); }, drag: (p, s, env) => { const w = eyes(null, { ...s, yaw: SIDE(env?.tall) }); return (p[1] - below(env) - w.p(moonAt({ ...s, hz: 0 }))[1]) / w.p([0, 0, 1])[1]; } }],
  choices: true, buttons: [
    { name: "newMoon", label: "New Moon", from: 10, lasts: RIDE, set: { far: 0 }, says: "New Moon. The Moon stands between the Sun and Earth" },
    { name: "fullMoon", label: "Full Moon", from: 10, lasts: RIDE, set: { far: 1 }, says: "Full Moon. Earth stands between the Sun and the Moon" },
  ],
  thumb: 0, strip: [1, 3, 7, 9],
  draw(g, s, env) {
    const { look, t, tall } = env, go = move(this, env), { i: n, u } = go, rot = tall ? (s.rot * Math.PI) / 2 : 0, q = { ...s, D: 330 * (TRUE / 330) ** ((s.D - 330) / (TRUE - 330)) };
    const on = (at, k, fn) => g.with({ at, scale: k }, () => fn({ ...env, view: env.view.map((v, j) => (v - at[j % 2]) / k) }));
    const px = g.px, fine = (a, fn) => { const p = g.px; if (tall || env.h < 480) g.px = p * lerp(1, 0.45, a); fn(); g.px = p; }; // finer coastlines where Earth is small on a phone
    sky(g, look, { t, n: 190, alpha: 1 - 0.4 * s.beam });
    if (s.year > 0 && n < 9) return on(go.shift, 1, (env) => { // back from the red Moon until the whole year shows, while the Sun goes around behind it
      const a = phase(u, 0, 0.3), sw = phase(u, 0.25, 0.8);
      year(g, look, env, { at: Y[+tall], light: a, line: a, ring: phase(u, 0.65, 0.95), nearest: false });
      redMoon(g, look, RED[+tall], BIG, 1 - phase(u, 0, 0.45), { swing: Math.PI * sw, pitch: tip(tall) * sw });
    });
    if (n === 9) { // down to the Earth on the right, whose Moon is then yours to drag
      s.m = ride(s, env); s.hz += s.m * 1e-9; /* the page asks for the grip's sentence again when its number changes, and the sentence also depends on the side the Moon is on */ const { e, a, v, z } = arrive(s, env, go), E = { lean: lerp(180, 140, a), clouds: lerp(0.7, 1, a), air: lerp(0.7, 1, a), cities: 0.8 * a };
      E.spin = RIGHT.spin + (mod(facing({ lean: 140 }, 33, LIT) - RIGHT.spin + 180, 360) - 180) * a;
      if (u < 1) year(g, look, env, { ...around(e, v.yaw, v.pitch, 1 + 5 * phase(u, 0.15, 1)), light: 1 - phase(u, 0.4, 0.75), line: 1 - phase(u, 0.4, 0.75), ring: 1 - phase(u, 0, 0.3), less: 2 });
      return on(e.at, e.r / EARTH, (env) => fine(1 - u, () => space3(g, z, env, eyes(g, z), E, 1 - phase(u, 0.35, 0.65))));
    }
    if (n === 3) Object.assign(q, { ground: 1 - phase(u, 0, 0.5), m: 360 * phase(u, 0.5, 1), path: 1, trail: phase(u, 0.5, 1) }); // out of the spot, and then a month goes by
    if (n === 6) Object.assign(q, { yaw: 90 * (1 - (1 - Math.min(1, u / 0.8)) ** 2), beam: 1 - phase(u, 0, 0.4), level: 1 - phase(u, 0, 0.3), path: 1 - phase(u, 0, 0.5), name: 1 - 2 * u });
    on(go.shift, 1, (env) => {
      const w = eyes(g, q), open = phase(s.row, 0.15, 0.95), M = moonAt(q), dark = q.ground > 0 && hole(env, turn(w.p([-Math.sqrt(EARTH ** 2 - q.hz ** 2), 0, q.hz]), rot), q.ground);
      if (s.row > 0) row(g, q, env, open, rot, 0);
      if (!dark?.all && !(s.row === 1 && env.view[0] > 120)) g.with({ rot }, () => fine(s.row, () => space3(g, q, env, w)));
      if (q.level > 0) g.label("5°", turn(w.p(arcAt(q, 0.5, 14 * px)), rot), { size: 15, bold: true, color: mix(look.rust, look.light, 0.45), alpha: phase(q.level, 0.7, 1) });
      if (q.name > 0.6) for (const [name, p, o] of [["Moon", w.p(M), tall ? [30, -8] : [0, -20]], ["Earth", [0, 0], tall ? [-32, 14] : [0, 40]]]) g.label(name, add(turn(p, rot), o, px), { alpha: phase(q.name, 0.75, 1), size: 14 });
      if (s.row > 0) row(g, q, env, open, rot, 1);
      if (s.red > 0) redMoon(g, look, RED[+tall], BIG, phase(s.into, 0.5, 1));
      if (dark) dark.draw(g, look, env);
    });
  },
  notes: {
    answer: "The Moon's path around Earth leans about 5 degrees. The Moon is so far away that most months its shadow passes above or below Earth. About twice a year, the path crosses Earth's level nearly in line with the Sun. Only then can a new Moon make a solar eclipse, or a full Moon a lunar one, partial or total.",
    meet: [["Luxor, August 2, 2027", "The Moon covers the Sun here for more than six minutes. No total eclipse on easily reached land lasts longer until 2114."], ["Under a tree", "Never look at a partly covered Sun without eclipse glasses. Look at the ground under a tree instead. The gaps between the leaves work as pinhole cameras and cover it with small crescent Suns."], ["A ring of fire", "When the Moon is at the far end of its orbit the tip of its shadow stops short of Earth. The Moon then looks too small, and a bright ring is left around it."], ["The whole night side", "Anyone who can see the Moon can watch a lunar eclipse, and it is safe with bare eyes. The edge of the shadow is always round, which Aristotle took as evidence that Earth is a ball."]],
    number: ["400×", "The Sun is about 400 times wider than the Moon and about 400 times farther away, so the two look the same size from here."],
    wrong: ["An eclipse of the Sun is rare.", "At least two happen somewhere on Earth every year. What is rare is standing in the right place: any one town waits about 375 years, on average, for the Sun to be covered completely."],
    about: { name: "Eclipse", wiki: "https://en.wikipedia.org/wiki/Eclipse" }, see: ["optics/pinhole-camera", "astronomy/lunar-phases", "weather/blue-sky"],
  },
};
export default study;

/** The grip in words: whose shadow, and how far in. The share is measured on the very shape that is painted red, as the reader sees it. Whether the eclipse is total, partial or none at all is decided where the edges meet. */
function told(s, env) {
  const M = moonAt(s), off = Math.abs(M[2]), way = M[2] > 0 ? "above" : "below";
  if (M[0] > 0) { const p = redShare(eyes(null, { yaw: SIDE(env?.tall), pitch: LOW }), M, DEEP(M[0])), n = Math.min(99, Math.max(1, Math.round(p * 100))); return off <= DEEP(M[0]) - MOON ? "The whole Moon is in Earth's dark shadow and has turned red. This is a total lunar eclipse" : off < DEEP(M[0]) + MOON ? `${Math.abs(p - 0.5) < 0.02 ? "Half" : p < 0.01 ? "Less than 1 percent" : `About ${n} percent`} of the Moon is in Earth's dark shadow and has turned red. The rest is still in sunlight` : `The Moon passes ${way} Earth's dark shadow and stays bright`; }
  return off < EARTH ? "The Moon's dark shadow lands on Earth. This is a total solar eclipse" : `The Moon's dark shadow passes ${way} Earth. Only its pale edge touches`;
}
/** The way down from the whole year to the Earth on its right. e: that Earth's place and radius on the page. z: the numbers its Moon stands by. */
function arrive(s, { tall }, { u, from }) {
  const e = from(RIGHT.at(Y[+tall]), RIGHT.r, [0, 0], EARTH), a = phase(u, 0.05, 0.95), v = { yaw: SIDE(tall) * a, pitch: lerp(tip(tall), LOW, a) }, k = phase(u, 0.5, 1); // whoever scrolls back takes the Moon back to new on the way
  return { e, a, v, z: { ...s, ...v, last: phase(u, 0.1, 0.6), m: s.m > 180 ? 360 - (360 - s.m) * k : s.m * k, D: lerp(RIGHT.D, 330, a), lean: lerp(RIGHT.lean, 0, a), path: 1 - phase(u, 0.4, 0.75), beam: phase(u, 0.3, 0.7), level: 0, row: 0, name: 0 } };
}
/** A place on the arc that shows the lean: k 0 is on Earth's level, 1 on the Moon's path, `more` is farther out. The angle stays the same however far away the Moon is. */
const arcAt = (s, k, more = 0) => { const r = s.D * 0.7 + more, a = rad(s.lean * k); return [-r * Math.cos(a), 0, r * Math.sin(a)]; };
/** The dark spot on the ground opens into the sky you would see from inside it. The spot is the black Sun, from far away. */
function hole({ view: [x0, y0, x1, y1], tall }, spot, o) {
  const { S, R } = blackSun(tall), W = x1 - x0, H = y1 - y0, k = tall ? W / 560 : H / 900, small = 1.9, r = small * ((R * k) / small) ** o, at = P(spot, add([(x0 + x1) / 2, (y0 + y1) / 2], S, k), (r - small) / (R * k - small)), wide = r * (1 + 14 * o ** 2.2);
  const all = wide > Math.hypot(Math.max(at[0] - x0, x1 - at[0]), Math.max(at[1] - y0, y1 - at[1]));
  return { all, draw(g, look, env) {
    const scene = () => g.with({ at: add(at, S, -r / R), scale: r / R }, () => underneath(g, look, env)); if (all) return scene();
    g.circle(at, wide * 1.4, { fill: g.radial(at, wide * 1.4, [[0, look.edge], [0.7, alpha(look.edge, 0.9)], [0.84, alpha(look.edge, 0.4)], [1, alpha(look.edge, 0)]]) }); // the pale outer shadow, spreading ahead of the dark
    g.with({ clip: ring(at, wide, 120) }, scene);
  } };
}
/** Sunlight, Earth, the Moon and its shadow. EO: other settings for Earth. dim: how strongly the shadows show before the sunlight does. */
function space3(g, s, env, w, EO, dim = 0) {
  const { look, t, tall } = env, p = w.p, M = moonAt(s), E = { at: [0, 0, 0], sun: LIT, lean: lerp(140, 227, s.row), cities: 0.8 }; E.spin = facing(E, 33, LIT); Object.assign(E, EO);
  const [vx0, vy0, vx1, vy1] = env.view, f = Math.max(0.05, Math.hypot(...p([1, 0, 0]))), far = Math.hypot(Math.max(-vx0, vx1), Math.max(-vy0, vy1)) / f, dash = Math.max(260, 330 * g.px); // the light always runs off the page
  const L = (s.D - EARTH) * 1.17, thin = (d) => Math.max(0, MOON * (1 - d / L)), off = Math.hypot(M[1], M[2]), lands = M[0] < 0 && off < EARTH, ground = -Math.sqrt(Math.max(0, EARTH ** 2 - off ** 2)), core = Math.max(1.6, thin(ground - M[0]) * 0.5), x0 = (-dash * Math.ceil((Math.max(900, s.D * 1.6, Math.min(far, 9000)) * f) / dash)) / f, x1 = Math.min(20000, Math.max(900, s.D * 1.5, far));
  const front = s.last && s.m % 360 ? w.depth(M) < 0 : M[0] < 0 || !s.last; // the Moon and its shadow pass in front of Earth on the way out and behind it on the way back
  const cut = (a, b, ra, rb, al = 1) => { const A = p(a), B = p(b), l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < 1) return; const n = [-(B[1] - A[1]) / l, (B[0] - A[0]) / l]; g.poly([add(A, n, ra), add(B, n, rb), add(B, n, -rb), add(A, n, -ra)], { fill: look.ground, alpha: al * s.beam }); };
  if (dim > 0) { wedge(g, w, [0, 0, 0], [1, 0, 0], 538, EARTH, EARTH * lerp(0.8, 1 - 538 / TIP, s.last ?? 0), { fill: look.ground, alpha: dim }); wedge(g, w, M, [1, 0, 0], 588, MOON, 1.3, { fill: look.edge, alpha: dim }); }
  if (s.beam > 0) {
    sunbeam(g, look, p([x0, 0, 0]), p([x1, 0, 0]), { half: s.half * (tall ? 2.2 : 1), alpha: s.beam, t, dash });
    const d = x1 - M[0], pale = () => { if (M[0] < 0 || s.last) for (let i = 5; i > 0; i--) cut(M, [M[0] + d, M[1], M[2]], MOON, lerp(thin(d), lerp(MOON, 55, d / (s.D - EARTH)), i / 5), 0.13); }; // the pale outer shadow
    if (s.last) { pale(); const x2 = Math.min(x1, TIP); for (let i = 8; i > 0; i--) cut([0, 0, 0], [x1, 0, 0], EARTH, EARTH * lerp(Math.max(0, 1 - x1 / TIP), 1 + x1 / TIP, i / 8), 0.083); cut([0, 0, 0], [x2, 0, 0], EARTH, EARTH * (1 - x2 / TIP)); } // Earth has a pale outer shadow too
    else { cut([0, 0, 0], [x1, 0, 0], EARTH, EARTH * (1 - x1 / 21700)); pale(); } // Earth's own shadow is 217 Earths long
    const end = lands ? ground : M[0] + L, away = s.last && s.m % 360, slip = clamp((off - EARTH) / 2.5);
    if (lands) w.paint(M, () => { const a = p(M), b = p([ground, M[1], M[2]]), n = perp(unit(sub(b, a))); g.poly(hull([add(a, n, MOON), add(a, n, -MOON), ...onGround(w, M[1], M[2], core)]), { fill: look.ground, alpha: s.beam }).poly(onGround(w, M[1], M[2], core), { fill: shade(look.edge, -0.5), stroke: look.ground, width: 0.8, alpha: s.beam }); }, { layer: 1 });
    else if (!s.last) w.paint(M, () => cut(M, [end, M[1], M[2]], MOON, thin(end - M[0])), { layer: 1 });
    else for (const [layer, al] of away ? [[front ? 1 : -0.5, 1]] : [[-0.5, 1], [1, 1 - slip]]) if (al > 0) w.paint(M, () => cut(M, [M[0] + s.D, M[1], M[2]], MOON, 0, al), { layer }); // the point always reaches as far as Earth. Once it misses it soon lies behind Earth's edge, and never across the ground
  }
  earth(w, look, E);
  if (M[0] < 0) w.paint(M, () => footprint(g, look, w, M[1], M[2], s.beam, lands ? core : 4), { layer: 0.5 });
  if (s.level > 0) w.line([[x0, 0, 0], [x1, 0, 0]], { stroke: look.sea, width: 1.4, dash: [4, 6], alpha: s.level, layer: 1.2 });
  if (s.path > 0) path(w, look, range(1 + 144 * (s.trail ?? 1), (i) => moonAt({ ...s, m: i * 2.5 })), { alpha: 0.85 * s.path, stroke: look.cream, width: 1.4, layer: s.level > 0 ? 1.2 : -1 });
  if (s.level > 0) w.paint(M, () => g.line(range(13, (k) => p(arcAt(s, k / 12))), { stroke: look.rust, width: 3, cap: "butt", alpha: phase(s.level, 0.7, 1) }), { layer: 1.3 });
  if (s.name > 0.6) { const h = M[2] - thin(-M[0]); w.paint(M, () => g.arrow([0, -EARTH - 3 * g.px], [0, -h + 2 * g.px], { both: true, stroke: mix(look.rust, look.light, 0.15), width: 2.2, alpha: phase(s.name, 0.8, 1) }), { layer: 3 }); }
  moon(w, look, { at: M, sun: LIT, layer: s.last ? (front ? 2 : 0) : M[0] < 0 ? 2 : 0 });
  if (s.last && M[0] > 0) w.paint(M, () => copper(g, look, w, M, DEEP(M[0]), 2 * EARTH - DEEP(M[0])), { layer: front ? 2 : 0, nudge: -1 });
  w.done();
}
/** A year of new Moons, dealt out from the one we were looking at: open 0 has them all in one place, 1 in a row. part 0: the Earths. part 1: the Moons, riding along the wave, and the names. */
function row(g, s, env, open, rot, part) {
  const { look, tall } = env, px = g.px, k = (i) => 4 + (i - 4) * open, at = (i) => cell(i, tall).map((v) => v * open), high = (i) => wave(k(i)) + (i === 7 ? (14 - wave(7)) * open : 0), hit = (i) => i === 1 || i === 7, [x0, y0, x1, y1] = env.view, deal = range(13).filter((i) => { const [x, y] = at(i); return i !== 4 && x > x0 - 130 && x < x1 + 130 && y > y0 - 700 && y < y1 + 700; }).sort((a, b) => Math.abs(b - 4) - Math.abs(a - 4)); // from the outside in
  if (!part) {
    for (const [i0, i1] of tall ? [[0, 6], [7, 12]] : [[0, 12]]) { const c = cell(i0, tall); g.line(range((i1 - i0) * 8 + 9, (j) => { const i = i0 - 0.5 + j / 8; return [(c[0] + (i - i0) * GAP) * open, c[1] * open - wave(k(i))]; }), { stroke: look.moon, width: 1.2, dash: [2, 6], alpha: 0.8 * phase(open, 0.5, 1) }); }
    if (tall || env.h < 480) g.px = px * 0.45;
    for (const i of deal) g.with({ at: at(i), rot }, () => { const w = eyes(g, s), E = { at: [0, 0, 0], sun: LIT, lean: 180 - (287 + i * 29.1 - 450) }; earth(w, look, { ...E, spin: facing(E, i === 1 ? -48 : i === 7 ? 33 : 33 + i * 100, LIT) }); w.done(); }); // Earth's lean turns against the Sun through the year
    g.px = px; return;
  }
  if (tall || env.h < 480) g.px = px * 0.45;
  for (const i of deal) g.with({ at: at(i), rot }, () => { const w = eyes(g, s); moon(w, look, { at: [moonAt(s)[0], 0, high(i)], sun: LIT }); w.done(); });
  g.px = px;
  MONTHS.forEach((name, i) => { const c = at(i), a = phase(open, 0.6 + i * 0.02, 0.76 + i * 0.02); if (hit(i)) g.circle([c[0], c[1] - high(i)], MOON * 1.7, { stroke: look.rust, width: 2.2, alpha: a }); g.label(GAP < 27 * px ? name[0] : name, [c[0], c[1] + 150], { alpha: a, size: tall ? 12 : 14, bold: hit(i), color: hit(i) ? mix(look.rust, look.light, 0.35) : look.soft }); });
}
