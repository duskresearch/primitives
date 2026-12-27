import { P, add, clamp, dist, lerp, mod, part, phase, polar, range, rad, sub, unit } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { apart, bearing, drawEarth, earth, place, reach, ringAround } from "./parts.mjs";
import { C, FOURTH, ORBIT, R, TURN, USED, angleOf, bands, calls, clock, crossing, dial, dialAt, farOf, fleet, height, phone, sat, seen } from "./_gps.mjs";

// Everything stands in one space around the Earth, at its true distances, and the reader is turned around it. HOME is where the phone is.
const HOME = [-78, 37], stand = (tilt) => { const [lon, lat] = reach(HOME, 150, tilt), m = earth({ r: R, lon, lat }).p(HOME); return { lon, lat, roll: (-Math.atan2(m[0], -m[1]) * 180) / Math.PI }; };
const SIDE = stand(80), LAST = stand(70), FACE = { lon: -74, lat: 28, roll: 0 }; // from the side, with the phone on top, and from above
const KNOB = { desk: [0.1155, 0.23, 0.112], tall: [0.76, 0.17, 0.085], small: [0.87, 0.76, 0.17], low: [0.87, 0.58, 0.155] }; // the setting dial: across, down, and its radius as a share of the page height. small is a still picture, low a phone on its side
const spot = (env, x, y) => { const [a, b, c, d] = env.view; return [lerp(a, c, x), lerp(b, d, y)]; }, knob = (env, on = 1) => { const [x, y, r] = env.tall ? KNOB.tall : env.low ? KNOB.low : env.view[3] - env.view[1] < 520 * env.px ? KNOB.small : KNOB.desk; return { c: spot(env, lerp(x > 0.5 ? 1.15 : -x - 0.1, x, on), y), r: r * (env.view[3] - env.view[1]) }; };
// how the last screen says its numbers to somebody who can't see them
const offBy = (e) => Math.round(Math.abs(e * 299.792) / 10) * 10, meets = (s) => (offBy(s.err) < 10 ? "The clock is right, and the three rings meet at the phone" : `The clock is ${Math.abs(s.err).toFixed(1)} thousandths of a second ${s.err > 0 ? "fast" : "slow"}, every distance is ${offBy(s.err)} kilometers too ${s.err > 0 ? "long" : "short"}, and the rings miss each other`);
const OVER = [-376, -234, 586, 366], NEAR = [-74, -158, 170, 268], WIDE = [0, 0, 1, 1]; // the Earth from above with all three satellites, and for a phone the rings up close
const quiet = { fleet: 0, run: 0, bands: 0, tail: 1, rest: 1, stop: 1 };

export default {
  ask: "How does your phone know where it is?",
  live: true, still: 4, thumb: 4, strip: [3, 4, 5, 9],
  opening: { ...SIDE, dark: 0, fleet: 0, run: 0, bands: 0, sights: 0, size: 34, fine: 0, tail: 0, rest: 0, waves: 0, four: 0, bead: 11, stop: 0, face: 0, ph: 62, hx: HOME[0], hy: HOME[1], hoops: 0, fan: 0, other: 0, err: 0, knob: 0 },
  frame: [-430, -430, 860, 860], tall: [-430, -430, 860, 860],
  title: { room: [0, 0, 1, 1], frame: [-450, -483, 720, 450], tall: [-173, -438, 382, 540] },
  beats: [
    { say: "About 30 GPS satellites circle the Earth, 20,000 kilometers up. Wherever you are, at least four of them are above you right now.", at: "l", flood: "slate", set: { lon: -62, lat: 14, roll: 0, dark: 1, fleet: 1, run: 1, bands: 10, tail: 1, rest: 1, sights: 1, size: 30, ph: 60 }, frame: [-430, -430, 860, 860], tall: [-240, -430, 480, 800] },
    { say: "Each one carries a very exact clock, and it keeps calling out by radio: here I am, and this is the time. It never hears from you. It does not know you exist.", at: "r", flood: "slate", set: { dark: 1, rest: 1, waves: 1, fine: 1, bead: 8, ph: 50 }, frame: [88, -407, 130, 116], tall: [94, -412, 112, 170] },
    { say: "Each call flies off at the speed of light, slowed down here 100 times. The clock inside it stands still. When it reaches your phone, it is 0.07 seconds behind.", at: "l", flood: "slate", set: { dark: 1, rest: 1, waves: 1, ph: 50 }, room: [0, 0, 1, 1], frame: [-259, -395, 533, 333], tall: [-60, -420, 250, 420] },
    { say: "Your phone compares it with its own clock. Light covers 3,000 kilometers in a hundredth of a second, so a call that is 0.07 seconds late has come 21,000 kilometers.", at: "bl", flood: "slate", set: { dark: 1, rest: 1, waves: 1, stop: 1, ph: 48, face: 1, bead: 9.2 }, room: [0, 0, 1, 1], frame: [-147, -203, 212, 132.4], tall: [-52, -289, 120.7, 199], low: { frame: [-187, -220, 212, 167] } },
    { say: "You are 21,000 kilometers from that satellite. Swing a string of that length around it, and the end draws a ring on the ground. You are somewhere on that ring.", at: "l", flood: "slate", set: { ...quiet, dark: 1, lon: -46.1, lat: -10, roll: 0, ph: 26, hoops: 1, fan: 1 }, room: [0.34, 0.03, 1, 1], frame: [-130, -345, 260, 365], tall: [-110, -345, 220, 380] },
    { say: "A second ring crosses the first in only two places.", at: "l", set: { ...quiet, ...FACE, ph: 32, size: 30, hoops: 2, other: 1 }, room: WIDE, frame: OVER, tall: NEAR },
    { say: "Only one spot lies on all three rings. You are there.", at: "l", size: "l", set: { ...quiet, ...FACE, ph: 32, size: 30, hoops: 3, other: 1 }, room: WIDE, frame: OVER, tall: NEAR },
    { say: "But the clock in a phone is a cheap one. Here it is a thousandth of a second fast. Every distance comes out 300 kilometers too long, every ring too wide, and they miss each other.", at: "bl", set: { ...quiet, ...FACE, ph: 14, size: 30, hoops: 3, err: 1, knob: 1 }, room: [0.36, 0.05, 1, 0.8], frame: [-54, -58, 100, 80], tall: [-45, -70, 90, 110] },
    { say: "All the distances are wrong by the same amount. So the phone turns its clock back until the rings meet at one point. Now it knows where it is, and it knows the exact time too.", at: "l", set: { ...quiet, ...FACE, ph: 32, size: 30, hoops: 3, knob: 1 }, room: WIDE, frame: OVER, tall: [-82, -174, 176, 290] },
    { say: "Your phone finds itself by listening. Every call comes a little late, and how late tells how far away its satellite is. A fourth satellite settles how high up you are, and only one spot in the world fits all four.", at: "l", flood: "slate", set: { ...LAST, dark: 1, ph: 74, bead: 12, hoops: 3, four: 1 }, room: [0, 0, 1, 1], frame: [-430.6, -477.3, 800, 500], tall: [-180, -450, 376, 470] },
  ],
  play: { say: "The clock is wrong again. Turn it until the rings meet. Then carry the phone somewhere else. Do they still meet?", at: "l", set: { ...quiet, ...FACE, dark: 0, four: 0, ph: 32, size: 30, hoops: 3, err: 1.4, knob: 1 }, room: WIDE, frame: OVER, tall: [-82, -190, 176, 290] },
  handles: [
    { key: "err", min: -1.5, max: 3, label: "The phone's clock, in thousandths of a second fast", from: 11, value: meets, at: (s, env) => { const k = knob(env); return dialAt(s.err, k.c, k.r * 0.8); }, drag: (p, s, env) => { const q = sub(p, knob(env).c), e = ((Math.atan2(q[0], -q[1]) * 180) / Math.PI) / TURN + 0.7; return { err: Math.abs(e) < 0.07 ? 0 : e }; } },
    { keys: ["hx", "hy"], key: "hx", ranges: [[-104, -50], [14, 50]], label: ["Where the phone is, degrees east", "Where the phone is, degrees north"], from: 11, value: (s) => `The phone is at ${Math.round(s.hy)} degrees north, ${Math.round(-s.hx)} degrees west. ${meets(s)}`, at: (s) => add(from([s.hx, s.hy]), up(s)), drag: (p, s) => { const q = under(sub(p, up(s))); return { hx: q[0], hy: q[1] }; } },
  ],
  draw(g, s, env) {
    const { look, t } = env, view = { lon: s.lon, lat: s.lat, roll: s.roll }, page = mix(look.ground, look.slate, s.dark), ink = s.dark > 0.5 ? look.paper : look.ink, E = earth({ r: R, ...view }), home = [s.hx, s.hy], me = E.p(home), size = s.size * (env.tall ? lerp(0.8, 1, s.waves) : 1), off = env.tall ? 1 + 0.5 * Math.max(s.knob, s.other) : 1; // on a phone the satellites are smaller, and up close only their strings are on the page
    const ms = lerp(t * 10, 70 + 100 * Math.round((t * 10 - 70) / 100), s.stop), thick = clamp(1.7, 4 * g.px, 7 * g.px), all = fleet(s.run * (mod(t * 0.9 + 36, 72) - 36));
    // the three satellites that find the phone: G is the place below, gam the ring around it in degrees, h how much of the ring is drawn
    const three = USED.map((k, i) => { const G = place(all[k]), gam = angleOf(farOf(apart(G, home)) + s.err * C), b = bearing(G, home), h = i ? part(s.hoops, i + 0.25, i + 1) : clamp(s.hoops); return { k, G, gam, b, h, tail: i ? s.rest : s.tail, come: i ? Math.max(1 - s.rest, phase(s.hoops, i, i + 0.32)) : 1, end: reach(G, b + 360 * h, gam) }; });
    const sats = all.map((v, k) => { const i = USED.indexOf(k), come = Math.max(s.fleet, i < 0 ? (k === FOURTH ? s.four : 0) : three[i].come), q = seen(v, view), far = ORBIT * (1 + 1.4 * (1 - come)) * off, p = [q[0] * far, q[1] * far]; return { k, v, z: q[2], p, come, back: q[2] < 0 && (s.bands > 0.05 || Math.hypot(...p) < R + size * 1.6) }; }).filter((q) => q.come > 0.01).sort((a, b) => a.z - b.z);
    const by = (k) => sats.find((q) => q.k === k), draw = (q) => sat(g, look, q.p, size * (0.86 + 0.14 * q.z), [0, 0], { pale: s.dark });
    // the tent: every string has the same length, so the ends make the ring
    const A = three[0], fan = s.fan > 0.01 ? range(48, (i) => reach(A.G, A.b + i * 7.5 * s.fan, A.gam)).map((q) => ({ q: E.p(q), near: E.front(q) })) : [], top = by(USED[0]), tent = (near) => fan.length && g.line(fan.filter((f) => f.near === near).map((f) => [top.p, f.q]), { stroke: look.straw, width: 1.5, alpha: near ? 0.9 : 0.55 });

    if (s.bands > 0.05) bands(g, look, -1, view, { wide: s.bands, ground: page });
    sats.filter((q) => q.back).forEach(draw); tent(false);
    drawEarth(g, look, E, { shadow: 0, lines: three.filter((l) => l.h > 0.004).map((l) => ({ pts: ringAround(l.G, l.gam, { from: l.b, share: l.h }), draw: (h, q) => h.cord(q, thick * 1.15, look.straw, { outline: 1.4, light: 0.55 }) })) });
    if (Math.abs(s.err) > 0.01 && s.hoops > 2.9) miss(g, look, E, three, home);
    const spotAt = (far, k) => k > 0.01 && g.circle(E.p(crossing(three[0].G, three[0].gam, three[1].G, three[1].gam, home, far)), 9 * g.px * k, { fill: look.paper, stroke: look.edge, width: 1.6 }), both = s.other * phase(s.hoops, 1.75, 2); // the two places where two rings cross
    spotAt(true, both);
    tent(true);
    if (s.sights > 0.01) for (const q of sats) { const up = phase(height(home, q.v), 4, 9) * s.sights; g.line([me, q.p], { stroke: look.straw, width: 2.2, alpha: up }); }
    const mid = add(me, [0, -s.ph * 0.5]), edge = (from) => { const u = unit(sub(from, mid)); return { u, p: add(mid, u, Math.min((s.ph * 0.25) / Math.abs(u[0] || 1e-6), (s.ph * 0.5) / Math.abs(u[1] || 1e-6))) }; };
    for (const l of three) if (l.h > 0.004) { const from = by(l.k).p; g.cord([from, P(edge(from).p, E.p(l.end), l.tail)], thick * lerp(0.3, 1, l.tail), look.straw, { outline: 1.2, light: 0.55 }); }
    for (const l of [...three, { k: FOURTH, G: place(all[FOURTH]), h: 0, tail: s.four > 0.01 ? s.rest : 1 }]) if (l.tail < 1) { const from = by(l.k).p, to = edge(from); calls(g, look, from, add(to.p, to.u, s.bead * 1.15), ms, { bead: s.bead, fine: s.fine, tail: l.tail, waves: s.waves, late: farOf(apart(l.G, home)) / C, past: dist(to.p, mid), touch: l.h > 0.004 ? null : to.p }); }
    phone(g, look, me, s.ph, { rot: lean(me), unsure: clamp(Math.abs(s.err) / 1.6) });
    spotAt(false, both * (1 - phase(s.hoops, 2.6, 3)));
    sats.filter((q) => !q.back).forEach(draw);
    if (s.bands > 0.05) bands(g, look, 1, view, { wide: s.bands, ground: page });
    if (s.face > 0.01) { const r = (env.tall ? 0.142 : 0.245) * (env.view[3] - env.view[1]), c = spot(env, lerp(-0.4, env.tall ? 0.5 : env.low ? 0.53 : 0.36, s.face), env.tall ? 0.275 : 0.43), to = add(me, env.tall ? [-s.ph * 0.1, -s.ph] : [-s.ph * 0.25, -s.ph * 0.6]), d = dist(c, to) || 1; g.line([P(c, to, (r * 1.13) / d), to], { stroke: ink, width: 1.4, dash: [2, 5], alpha: phase(s.face, 0.72, 1) }); clock(g, look, c, r, { now: ms, sent: ms - 70, tags: phase(s.face, 0.8, 1), ink }); }
    if (s.knob > 0.01) { const { c, r } = knob(env, s.knob), km = Math.round(Math.abs(s.err * 299.792) / 10) * 10; dial(g, look, c, r, s.err, km < 10 ? ["0 km", "the rings meet"] : [`${km} km`, s.err > 0 ? "too long" : "too short"]); }
  },
  notes: {
    answer: "The satellites of the Global Positioning System, or GPS, keep sending out the time by radio. Your phone sees how late each call arrives and multiplies by the speed of light, which gives the distance to each satellite. With four or more, only one place and one clock setting fit all the distances at once.",
    meet: [
      ["Thunder", "See the flash, then count until you hear it. Every 3 seconds is one kilometer. GPS measures distance the same way, with radio, which is almost a million times faster than sound."],
      ["A run in the city", "Walls bounce the radio calls, so they arrive late and seem to come from farther away. That is why a sports watch can draw your run straight through a tall building."],
      ["Cell towers and power grids", "They use GPS as a clock. A small antenna on the roof picks up the time from the satellites, so they stay in step without an atomic clock of their own."],
    ],
    number: ["30 cm", "How far light goes in a billionth of a second. A clock that is wrong by a millionth of a second puts you 300 meters off, so every GPS satellite carries atomic clocks."],
    wrong: ["GPS satellites know where you are.", "They never hear from you. Your phone listens and works out the answer by itself, even with no phone signal. If an app knows exactly where you are, it is because your phone told it."],
    about: { name: "GPS", wiki: "https://en.wikipedia.org/wiki/Global_Positioning_System" }, see: ["cartography/dead-reckoning", "spacetime/slow-clocks", "spaceflight/orbit"],
  },
};

/** The phone leans outward, so that it seems to stand on the ball. up: from its foot to its middle, on the last screen. */
const lean = (me) => Math.atan2(me[0], Math.max(45, -me[1])) * 0.7, from = earth({ r: R, ...FACE }).p, up = (s) => polar(s.ph * 0.5, lean(from([s.hx, s.hy])) - Math.PI / 2);
/** The place under a page point, seen from above. */
const under = (p) => { const X = p[0] / R, Y = p[1] / R, l = Math.max(1, Math.hypot(X, Y) * 1.02), D = Math.sqrt(Math.max(0, 1 - (X * X + Y * Y) / (l * l))), a = rad(FACE.lon), f = rad(FACE.lat), Z = (Y / l) * Math.sin(f) + D * Math.cos(f); return place([(X / l) * Math.cos(a) + Z * Math.sin(a), -(Y / l) * Math.cos(f) + D * Math.sin(f), -(X / l) * Math.sin(a) + Z * Math.cos(a)]); };
/** The space between three rings that do not meet. */
function miss(g, look, E, three, home) {
  const [a, b, c] = three, pairs = [[c, a], [a, b], [b, c]].map(([p, q]) => crossing(p.G, p.gam, q.G, q.gam, home));
  if (pairs.some((q) => !q)) return;
  const pts = three.flatMap((l, i) => { const from = bearing(l.G, pairs[i]), turn = mod(bearing(l.G, pairs[(i + 1) % 3]) - from + 180, 360) - 180; return range(25, (k) => E.p(reach(l.G, from + (turn * k) / 24, l.gam))); });
  g.poly(pts, { fill: look.route, alpha: 0.55 }); for (const q of pairs) g.circle(E.p(q), 5 * g.px, { fill: look.route, stroke: look.edge, width: 1.3 });
}
