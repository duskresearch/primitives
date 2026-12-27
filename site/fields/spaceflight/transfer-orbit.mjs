import { clamp, lerp, phase, range, rad } from "../../engine/math.mjs";
import { alpha, clock, craft, earth, mix, onPage, orbit, plume, ship, stars, trail } from "./parts.mjs";

// One unit of the map is 63.71 km, so the Earth is 100 wide from the middle. Times are in seconds.
const U = 63.71, MU = 398600 / U ** 3, E = 100, R1 = (6371 + 400) / U, R2 = (6371 + 10000) / U;
const V = (r) => Math.sqrt(MU / r) * U, V1 = V(R1), V2 = V(R2), VP = Math.sqrt(2 * MU * (1 / R1 - 1 / (R1 + R2))) * U, VA = (VP * R1) / R2, DV = VP - V1; // kilometers a second
const other = (r, v) => { const w = 2 / r - (v / U) ** 2 / MU; return w <= 0 ? Infinity : 2 / w - r; }; // the opposite end of the path for a ship at r going sideways at v
/** The clock angle where the ship fires first. A phone held upright turns the map, so that the far side is at the top of the page. */
const spot = (s, env) => 250 - (env?.tall ? 50 * s.turn : 0);
/** The path after the first push. */
const first = (dv, F) => { const far = other(R1, V1 + dv); return far >= R1 ? orbit({ near: R1, far, top: F, mu: MU }) : orbit({ near: far, far: R1, top: F + 180, mu: MU }); };
/** The path after the second push, k from 0 to 1. */
const second = (far, k, F) => { const va = Math.sqrt(2 * MU * (1 / far - 1 / (R1 + far))) * U, near = other(far, lerp(va, V(far), k)); return orbit({ near: Math.min(near, far - 1e-3), far, top: F, mu: MU }); };
const conic = (dv, F) => { const v = V1 + dv, p = (R1 * v / U) ** 2 / MU, e = p / R1 - 1; return range(200, (i) => { const f = i * 0.9, r = p / (1 + e * Math.cos(rad(f))); return r > 0 && r < 4000 ? clock(F + f, r) : null; }).filter(Boolean); };
const kmUp = (r) => (Math.round((r * U - 6371) / 100) * 100).toLocaleString("en-US");
/** What the first push leads to: "home", "low", "short", "there", "past" or "gone". */
const fate = (dv) => { const far = other(R1, V1 + dv); return !Number.isFinite(far) || far > 6000 ? "gone" : far < E ? "home" : far < R1 ? "low" : Math.abs(far - R2) < 1 ? "there" : far < R2 ? "short" : "past"; };
/** Close to the right push the arrow catches, so that a finger can find it. */
const snap = (dv) => (Math.abs(dv - DV) < 0.06 ? DV : dv);
/** The end of the push arrow: 40 units for each kilometer a second, starting past the ship's nose. */
const tip = (dv, F) => { const p = clock(F, R1), a = rad(F + 90), n = 20 + dv * 40; return [p[0] + Math.sin(a) * n, p[1] - Math.cos(a) * n]; };

export default {
  ask: "How does a ship climb to a higher orbit?",
  live: true, still: 0.4,
  // tilt 90 looks straight down on the map. go: 0 at the first push, 1 at the top, past 1 on the high circle. b1, b2: how much of each push is done. out: firing the wrong way
  opening: { tilt: 90, turn: 0, go: 0, b1: 0, b2: 0, dv: DV, out: 0, fire: 0, big: 0.42, high: 1, ahead: 0, dots: 0, gauge: 0, family: 0, spots: 0, push: 0 },
  frame: [-268, -268, 536, 536], tall: [-196, -276, 392, 552],
  title: { set: { tilt: 25, go: 0.63, b1: 1, ahead: 1, big: 0.45 }, frame: [-222, -132, 484, 250], tall: [-124, -190, 296, 380], at: "bl", room: [0, 0.01, 1, 0.765] },
  beats: [
    { say: "This ship is on a low circle around the Earth. It has to reach the high one. (The ship is drawn far too big.)", at: "bl", set: { tilt: 13, go: 0.1, big: 0.62 }, frame: [-170, -82, 330, 168], tall: [-158, -130, 270, 290], room: [0, 0.06, 1, 0.88] },
    { say: "Pointing up and firing does not work. The path only shifts to one side, and a little over half a lap later it runs into the Earth.", at: "r", set: { out: 1, fire: 1, high: 0 }, frame: [-146, -140, 290, 280], tall: [-148, -160, 280, 320] },
    { say: "The ship has to point forward, along its path. It fires for a few minutes and speeds up from 7.7 to 9.1 kilometers a second.", at: "l", set: { b1: 0.55, fire: 1, ahead: 1, big: 0.3 }, frame: [-150, -38, 110, 110], tall: [-146, -42, 100, 118] },
    { say: "A push here lifts the path on the far side.", size: "l", at: "r", set: { b1: 1, ahead: 1, turn: 1, fire: 0.8 }, frame: [-268, -268, 536, 536], tall: [-196, -276, 392, 552] },
    { say: "With the engine off, the ship coasts up and slows down, like a ball thrown in the air. The dots are ten minutes apart.", at: "tl", set: { b1: 1, ahead: 1, turn: 1, go: 0.62, dots: 1, big: 0.5 }, room: [0, 0, 1, 1], frame: [-340, -326, 576, 360], tall: [-180, -276, 330, 420] },
    { say: "At the top it is too slow to stay. It needs 4.9 kilometers a second here and has 3.8. Left alone, it would fall back to the low circle and climb again.", at: "l", set: { b1: 1, ahead: 1, turn: 1, go: 1, gauge: 1, big: 0.34 }, frame: [188, -138, 104, 108], tall: [46, -306, 122, 142] },
    { say: "The ship fires forward a second time, and the low side lifts until the path is a circle. Up here it flies slower than when it began, because climbing used up speed.", at: "l", set: { b1: 1, turn: 1, go: 1, b2: 1, family: 1, fire: 1 }, frame: [-268, -268, 536, 536], tall: [-196, -276, 392, 552] },
    { say: "The path always comes back to the spot where the engine stopped, so one push can only lift the opposite side. Lifting all of it takes two.", at: "bl", set: { tilt: 31, b1: 1, b2: 1, go: 1.36, spots: 1, big: 0.5 }, frame: [-262, -152, 524, 300], tall: [-122, -220, 384, 440] },
  ],
  play: { say: "Reach the high circle in two pushes. Pull the arrow until the path touches it, then fire again on the far side.", at: "l", set: { tilt: 90, turn: 1, go: 0, b1: 1, b2: 0, spots: 0, ahead: 1, push: 1, dv: 0.9, big: 0.42 }, frame: [-280, -274, 560, 548], tall: [-196, -276, 392, 562] },
  handles: [{ key: "dv", min: -0.3, max: 3.6, label: "First push, in kilometers a second", from: 9, at: (s, env) => tip(snap(s.dv), spot(s, env)),
    drag: (p, s, env) => { const [a, b] = [tip(0, spot(s, env)), tip(1, spot(s, env))], d = [b[0] - a[0], b[1] - a[1]]; return snap(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)); },
    value: ({ dv }, _env, s = { dv: snap(dv) }) => `${Math.abs(s.dv).toFixed(2)} kilometers a second ${s.dv < 0 ? "slower" : "faster"}. ${{ gone: "The ship never comes back", home: "The path runs into the Earth", low: "The far side sinks", there: "The far side touches the high circle", short: `The far side is ${kmUp(other(R1, V1 + s.dv))} kilometers up, short of the high circle`, past: `The far side is ${kmUp(other(R1, V1 + s.dv))} kilometers up, past the high circle` }[fate(s.dv)]}` }],
  buttons: [{ name: "again", label: "Fire again on the far side", from: 9, lasts: 5, says: ({ dv }, _env, s = { dv: snap(dv) }) => ({ low: "The ship fires again and is back on the low circle", gone: "The ship flies away from the Earth and never reaches a far side", home: "The path still runs into the Earth", there: "The ship fires at the top, and its path becomes the high circle" }[fate(s.dv)] ?? `The ship fires on the far side, and its path becomes a circle ${kmUp(other(R1, V1 + s.dv))} kilometers up`) }],
  thumb: 0, strip: [2, 4, 6, 7],
  draw(g, s, env) {
    const { look, px, view, tall } = env, F = spot(s, env), tilt = tall ? lerp(s.tilt, 90, 0.3) : s.tilt, k = Math.sin(rad(tilt)), Q = ([x, y]) => [x, y * k];
    if (s.push > 0.97) s = { ...s, dv: snap(s.dv) };
    let { go, b2, fire } = s; const dv = s.dv * s.b1, T = env.since?.again ?? Infinity, open = Number.isFinite(other(R1, V1 + dv)) && other(R1, V1 + dv) < 6000, safe = other(R1, V1 + dv) >= E;
    if (s.push > 0.5 && Number.isFinite(T) && safe) { go = open ? phase(T, 0, 2.9) : clamp(T / 5) * 0.999; if (open) { b2 = phase(T, 3.1, 4.7); fire = b2 > 0 && b2 < 1 ? 1 : 0; } }
    const one = open ? first(dv, F) : null, far = open ? Math.max(one.far, R1 + 0.01) : 0, two = open && b2 > 0.001 ? second(Math.max(far, R1 + 0.5), b2, F) : null, half = one ? one.period / 2 : 0;
    // where the ship is
    const flee = one ? null : conic(dv, F), up0 = dv >= 0 ? 0 : half; // a softer push starts the ship at the high end of its path
    let now; if (!one) { const f = flee[Math.floor(clamp(go) * (flee.length - 2))], f2 = flee[Math.floor(clamp(go) * (flee.length - 2)) + 1]; now = { p: f, rot: (Math.atan2(f2[0] - f[0], f[1] - f2[1]) * 180) / Math.PI }; } else now = go <= 1 ? one.at(up0 + go * half) : (two ?? one).at((two ?? one).period * (0.5 + (go - 1) * 0.5));
    const line = (pts, o) => { // the far half goes behind the Earth
      const cut = []; let cur = [], side = null; for (const p of pts) { const b = p[1] > 0; if (side !== null && b !== side) { cur.push(p); cut.push([side, cur]); cur = []; } cur.push(p); side = b; } if (cur.length > 1) cut.push([side, cur]); return cut.map(([b, c]) => [b, c.map(Q), o]);
    }, all = [], add = (pts, o) => all.push(...line(pts, o)), circ = (r) => range(181, (i) => clock(i * 2, r));
    if (s.high > 0) add(circ(R2), { stroke: s.push > 0.9 && fate(s.dv) === "there" ? look.fire : look.hull, width: s.push > 0.9 && fate(s.dv) === "there" ? 3.4 : 2, alpha: 0.72 * s.high * (1 - 0.6 * s.gauge) });
    add(circ(R1), { stroke: look.hull, width: 1.5, alpha: 0.6 });
    if (one && s.ahead > 0.01) add(one.path(0, one.period, 240), { stroke: look.flame, width: 2.8, dash: [9, 6], alpha: s.ahead * (1 - b2) });
    if (s.family > 0.01) for (const [i, w] of [0, 0.22, 0.46, 0.72].entries()) if (b2 > w) add(second(far, w, F).path(0, undefined, 200), { stroke: look.flame, width: 1.4, alpha: 0.6 * s.family * phase(b2, w, w + 0.25) * (0.5 + i * 0.15) });
    if (two && b2 > 0.001) add(two.path(0, two.period, 240), { stroke: look.flame, width: lerp(1.8, 3, b2), alpha: 0.95 * phase(b2, 0, 0.1) });
    if (flee) add(flee, { stroke: look.flame, width: 2.8, dash: [9, 6], alpha: 0.95 });
    const flown = one && go > 0.004 ? [...one.path(up0, up0 + Math.min(go, 1) * half, 120), ...(go > 1 && two ? two.path(two.period / 2, two.period * (0.5 + (go - 1) * 0.5), 100) : [])] : null;
    const glow = flown ? line(flown, null) : [], paint = (behind) => { for (const [b, c, o] of all) if (b === behind) g.line(c, o); for (const [b, c] of glow) if (b === behind) { for (const w of [20, 15, 11, 7.5]) g.line(c, { stroke: look.flame, width: w, alpha: 0.045, blend: "screen", cap: "butt", join: "round" }); trail(g, look, c, { width: 3.8, tail: 0.75, glow: 0 }); } };
    // dots at equal times: ten minutes
    const dots = s.dots > 0.01 && one ? range(Math.floor((Math.min(go, 1) * half) / 600) + 1, (i) => one.at(i * 600).p) : [], pip = (behind) => { for (const p of dots) if (p[1] > 0 === behind) g.circle(Q(p), 5 * px, { fill: look.fire, stroke: look.edge, width: 1.4, alpha: s.dots }); };

    stars(g, look, { t: env.t, n: 160 });
    // the room between the two circles, lit at its rim like a glass dish
    if (s.high > 0) g.with({ scale: [1, k], alpha: s.high * (1 - 0.55 * s.gauge) }, () => g.circle([0, 0], R2, { fill: g.radial([0, 0], R2, [[0, alpha(look.sea, 0.34)], [0.4, alpha(look.sea, 0.2)], [0.72, alpha(look.sea, 0.13)], [0.93, alpha(look.sea, 0.24)], [1, alpha(look.sea, 0.5)]]) }));
    paint(true); pip(true);
    earth(g, look, { c: [0, 0], r: E, over: [-tilt, -70], roll: F - 250, sun: [-0.72, 0.5, 0.48] });
    for (const [half, a] of [[72, 0.45], [62, 0.6], [50, 0.8]]) g.arc([0, 0], E, rad(35 - half), rad(35 + half), { stroke: mix(look.edge, look.ground, 0.6), width: 2.2, alpha: a, cap: "butt" }); // a clean edge on the night side
    paint(false); pip(false);

    const heading = (r) => { const a = rad(r); return (Math.atan2(Math.sin(a), Math.cos(a) * k) * 180) / Math.PI; }, mark = Q(clock(F, R1)), top = Q(clock(F + 180, far));
    if (s.out > 0.01) { // the same push, straight away from the Earth: worked out from the same gravity
      const e = DV / V1, n = 220, pts = []; for (let i = 0; i <= n; i++) { const f = i, r = R1 / (1 + e * Math.cos(rad(90 + f))); if (r < E) break; pts.push(clock(F + f, r)); } const cut = pts.slice(0, Math.max(2, Math.round(pts.length * phase(s.out, 0.25, 1)))).map(Q), end = cut.at(-1);
      g.line(cut, { stroke: look.flame, width: 3.2, dash: [9, 6], alpha: phase(s.out, 0.2, 0.4) }); const hit = phase(s.out, 0.92, 1); if (hit > 0) { g.glow(end, 26, look.flame, hit).glow(end, 11, look.fire, hit); }
    }
    // the spots where the engine fired
    const fired = (p, a) => { if (a > 0.01) g.glow(p, 26 * px, look.fire, 0.8 * a).circle(p, 6.5 * px * Math.min(1, a * 1.6), { fill: look.fire, stroke: look.edge, width: 1.4 }); };
    fired(mark, Math.max(s.spots > 0.5 ? 1 : s.spots * 2, s.push)); if (b2 > 0) fired(top, Math.max(0, s.spots * 2 - 1) * b2);

    const rot = heading(now.rot) - 90 * phase(s.out, 0, 0.4), P = Q(now.p);
    if (s.gauge > 0.01) { // speed arrows, 9 units for each kilometer a second
      const a = rad(now.rot), d = [Math.sin(a), -Math.cos(a)], n = [-d[1], d[0]], K = 9 * phase(s.gauge, 0.2, 1), from = (o) => [P[0] - n[0] * o, P[1] - n[1] * o]; if (K > 2) for (const [v, o, c, t, low] of [[VA, 12.5, look.flame, "has 3.8", 1], [V2, 18.5, look.hull, "needs 4.9", 0]]) { const A = from(o), B = [A[0] + d[0] * v * K, A[1] + d[1] * v * K]; g.arrow(A, B, { stroke: c, width: 5, head: 17 }); g.label(t, tall ? (low ? [B[0] + 5 * px, B[1] + 14 * px] : [B[0] + 9 * px, B[1] - 2 * px]) : low ? [B[0] - 8 * px, B[1] + 14 * px] : [B[0] + 10 * px, B[1] + 4 * px], { size: 18, bold: true, color: low ? look.flame : c, alpha: phase(s.gauge, 0.6, 1), anchor: low && !tall ? "end" : "start" }); }
    }
    craftAt(g, look, P, rot, s.big, fire, env);
    if (s.push > 0.01) { // the arrow in the reader's hand, and how high the far side is, written beside it
      const a = tip(0, F), b = tip(s.dv, F), f = fate(s.dv), inside = ([x, y], w) => [clamp(x, view[0] + (tall ? 14 : 20) * px, view[2] - w * px), clamp(y, view[1] + 84 * px, view[3] - 40 * px)];
      if (Math.abs(s.dv) > 0.12) g.arrow(a, b, { stroke: look.fire, width: 4.6, head: 16, alpha: s.push });
      g.label(`${s.dv < 0 ? "−" : "+"}${Math.abs(s.dv).toFixed(2)} km/s`, tall ? [Math.max(b[0], view[0] + 56 * px), b[1] + 34 * px] : [b[0] - 24 * px, b[1]], { size: 16, bold: true, color: look.fire, anchor: tall ? "middle" : "end", alpha: s.push });
      if (["low", "short", "there", "past"].includes(f)) { // how high: measured from the ground to the far side of the path
        const p = clock(F + 180, E + 3), q = clock(F + 180, other(R1, V1 + s.dv) - 3), n = clock(F + 90, 4), end = (c) => [[c[0] - n[0], c[1] - n[1]], [c[0] + n[0], c[1] + n[1]]], gap = Math.hypot(q[0] - p[0], q[1] - p[1]) / px, m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        g.line([[p, q], end(p), end(q)], { stroke: look.fire, width: 1.6, alpha: s.push * phase(gap, 14, 40) });
        g.label(`${kmUp(other(R1, V1 + s.dv))} km up`, tall ? [m[0] - 14 * px, Math.max(m[1] + 2 * px, view[1] + 84 * px)] : inside([gap < 120 ? q[0] + 12 * px : m[0] + 6 * px, m[1] + (gap < 120 ? -10 : 26) * px], 120), { size: 16, bold: f === "there", color: f === "there" ? look.fire : look.ink, anchor: tall ? "end" : gap < 120 ? "start" : "middle", halo: look.ground, alpha: s.push }); return;
      }
      const e = f === "gone" ? conic(s.dv, F).find((p) => p[0] > view[2] - 170 * px || p[1] < view[1] + 90 * px || p[0] < view[0] + 20 * px) ?? [0, 0] : clock(F + 180, E + 14), words = f === "gone" ? "never comes back" : "hits the Earth";
      g.label(words, tall ? inside([e[0] - 20 * px, e[1] - (f === "gone" ? 70 : 22) * px], 150) : inside([e[0] + 14 * px, e[1] - 6 * px], 170), { size: 16, color: look.ink, anchor: "start", halo: look.ground, alpha: s.push }); }
  },
  notes: {
    answer: "With a strong engine, a ship does it in two burns, both forward along its path. The first burn stretches the circle into an oval whose far side touches the higher orbit. The ship coasts up to that point and slows on the way. The second burn there lifts the low side, and the oval becomes a circle.",
    meet: [
      ["TV satellites", "Many are dropped off on a long oval by their rocket and fire their own engine at the top to round it into a circle 35,786 kilometers up."],
      ["Trips to Mars", "The same half oval, drawn around the Sun, takes about nine months. The planets line up for it every 26 months."],
      ["The space station", "Thin air drags the station a little lower every day. Now and then a docked ship pushes it forward, and the orbit rises by a kilometer or two."],
      ["Coming home", "Fire backward and it works the other way. The far side of the path drops into the air."],
    ],
    number: ["2", "Burns to go from one circle to another. Walter Hohmann, a German engineer, published this route in 1925."],
    wrong: ["To go higher, point up and fire.", "That tilts the path to one side and makes part of it lower. To raise an orbit, push forward along it."],
    about: { name: "Hohmann transfer orbit", wiki: "https://en.wikipedia.org/wiki/Hohmann_transfer_orbit" }, see: ["astronomy/eccentricity", "astronomy/equal-areas", "spaceflight/rendezvous", "spaceflight/orbit"],
  },
};
function craftAt(g, look, p, rot, k, fire, env) {
  if (k < 0.02) return; const a = rad(rot), o = { at: [p[0] - Math.sin(a) * 40 * k, p[1] + Math.cos(a) * 40 * k], rot, scale: k, yaw: 28, pitch: 14 };
  if (fire > 0.01) plume(g, look, { at: onPage(o, [0, 0, 0]), rot, r: 8 * k, len: 150 * k, vac: 0.85, power: fire, t: env.t });
  craft(g, o, (w) => ship(w, look, { burn: fire }));
}
