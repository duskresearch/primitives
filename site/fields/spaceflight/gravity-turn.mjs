import { clamp, hash, lerp, phase, range, rad } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { booster, craft, earth, gantry, onPage, plume, rocket, ship, smoke, STACK, stars, tower, trail, upper } from "./parts.mjs";
import { climb, coast, CUT, KICK, LIGHT, R, SPLIT, when } from "./_gravity-turn.mjs";

/** How a launch with this first tip ends. */
const fate = (kick) => { const after = coast(kick), end = climb(kick).at(-1); return after.lands ? (end.v < 7.76 && kick < KICK ? "Too little. It climbs high and falls back." : kick < 2.6 ? "A little too much. It dips back into the air." : "Too much. It meets the sea.") : after.low > LOW ? "It goes all the way around." : "It dips back into the air."; };
const L = Math.log, PAD = L(10000), LOW = 100; // PAD: page units in a kilometer when the pad is drawn as large as the rocket. Below LOW km the air ends an orbit

export default {
  ask: "Why does a rocket lean over when it is trying to go up?",
  live: true, still: 0.3,
  // T: seconds since launch. lK: page units in a kilometer (its logarithm). S: size of the rocket. follow 1: the camera flies with it, otherwise the pad stands at [ax, ay]. kick: the first tip, in degrees
  opening: { T: 3, lK: PAD, S: 1, follow: 1, ax: 0, ay: 0, kick: KICK, plumb: 0, speed: 0, pull: 0, wind: 0, many: 0, up: 0, dots: 0, rest: 0, lit: 0 },
  frame: [-330, -580, 720, 800], tall: [-260, -570, 520, 800],
  title: { set: { T: 112, lK: L(11.5), S: 0.62 }, frame: [-330, -255, 600, 680], tall: [-310, -250, 590, 700], at: "r", room: [0, 0.03, 0.55, 1] },
  beats: [
    { say: "A rocket leaves the ground going straight up.", at: "r", set: {} },
    { say: "Seconds later it tips its nose over by about two degrees. After that small tip, it can leave the steering to gravity.", at: "l", set: { T: 20, plumb: 1 }, frame: [-105, -575, 270, 262], tall: [-95, -580, 225, 300] },
    { say: "Now the rocket is moving up and a little sideways. The arrow is its speed.", at: "r", set: { T: 55, lK: L(60), S: 0.56, speed: 1 }, frame: [-190, -560, 520, 610], tall: [-170, -570, 460, 620] },
    { say: "Gravity pulls straight down. Add ten seconds of that pull, and the arrow has swung over a little. Every second it swings a little more.", at: "r", set: { T: 55, lK: L(60), S: 0.56, speed: 1, pull: 1 }, frame: [-60, -560, 400, 420], tall: [-50, -560, 350, 440] },
    { say: "The rocket points the way it is moving, so the air always meets it nose first. Hit from the side at this speed, it would break.", at: "br", set: { T: 85, lK: L(40), S: 1.4, wind: 1 }, frame: [40, -720, 620, 400], tall: [130, -740, 420, 520] },
    { say: "The engines push the way the rocket points, and gravity keeps bending that way over. The whole climb becomes one smooth curve.", at: "r", set: { T: 152, lK: L(7.6), S: 0.3, follow: 0, many: 1 }, frame: [-110, -610, 760, 660], tall: [-70, -650, 760, 790] },
    { say: "Send this rocket only up, and it reaches space, then falls straight back down.", size: "l", at: "r", set: { T: 176, lK: L(2.5), S: 0.36, follow: 0, up: 1 }, frame: [-290, -640, 840, 700], tall: [-290, -670, 740, 830] },
    { say: "To stay up at this height it needs almost 8 kilometers (5 miles) a second of sideways speed. Most of the climb is spent on that. The dots are 20 seconds apart.", at: "tr", set: { T: CUT, lK: L(0.64), S: 0.34, follow: 0, up: 2, dots: 1, lit: 0.6 }, frame: [-60, -230, 890, 330], tall: [-20, -330, 800, 520] },
    { say: "It leans over because up only gets it there. Going sideways this fast, it falls and the ground curves away beneath it. The engine is off, and it stays up.", at: "r", set: { T: 2350, lK: L(0.0355), S: 0.24, follow: 0, ay: -R * 0.0355, up: 2 }, frame: [-285, -285, 570, 570], tall: [-150, -300, 420, 600] },
  ],
  play: { say: "Drag the rocket to find the first tip that takes it all the way around. A quarter of a degree more or less, and it misses.", at: "tl", set: { kick: 3.25, lit: 0.6, T: 240, lK: L(0.64), S: 0.3, follow: 0, ax: 0, ay: 0, dots: 0, up: 2, rest: 1 }, frame: [-60, -270, 850, 370], tall: [-20, -330, 800, 520] },
  handles: [{ key: "kick", min: 1.5, max: 4, step: 0.25, glide: true, label: "First tip, in degrees", value: (s) => `First tip ${s.kick.toFixed(2)} degrees. ${fate(s.kick)}`, from: 10, at: (q) => { const s = settle(q), o = setup(s, null); return onPage(o, [0, 0, o.z + 95]); } }],
  thumb: 0, strip: [1, 4, 6, 9],
  draw(g, now0, env) {
    const s = settle(now0), { look, px, view, t } = env, K = Math.exp(s.lK), o = setup(s, null), { P, now, tilt } = o, T = s.T, path = climb(s.kick), after = coast(s.kick), far = 1 - phase(s.lK, L(0.75), L(1.6)), near = phase(s.lK, L(0.75), L(1.6));
    const top = P(0, R)[1], floor = (x) => { const X = clamp((x - o.pad[0]) / K, -R, R); return o.pad[1] - (Math.sqrt(R * R - X * X) - R) * K; };
    stars(g, look, { t, n: 170, clear: ([, y]) => clamp((floor(0) - y) / (30 * K) + 0.1 * near + far) });

    // the sky near the ground at dusk, the land by the pad and the sea
    if (far > 0.01) earth(g, look, { c: P(0, 0), r: R * K, clouds: 1 - s.lit / 0.6, sun: [-0.88, 0.3, lerp(0.2, -0.16, phase(s.lK, L(0.036), L(0.4))) + s.lit], alpha: far });
    if (near > 0.01) g.with({ alpha: near }, () => {
      const [x0, y0, x1, y1] = view, hz = floor((x0 + x1) / 2), sky = mix(look.sea, look.air, 0.15), H = 46 * K, dim = lerp(1, 0.3, phase(s.lK, L(30), L(1500)));
      const C = P(0, 0), rise = (h, stops) => (K < 200 ? g.radial(C, R * K + h, stops, C, R * K) : g.linear([0, hz], [0, hz - h], stops)); // the glow follows the curve of the ground
      if (y0 < hz) { g.rect(x0, y0, x1 - x0, y1 - y0, { fill: rise(H, [0, 0.12, 0.28, 0.5, 0.75, 1].map((u) => [u, alpha(sky, 0.62 * dim * Math.exp(-u * 3.4) * (1 - u))])) }); g.rect(x0, y0, x1 - x0, y1 - y0, { fill: rise(9 * K, [[0, alpha(look.fire, 0.3 * dim * dim)], [0.4, alpha(look.flame, 0.12 * dim * dim)], [1, alpha(look.flame, 0)]]) }); }
      if (y1 > hz - 5) {
        const xs = range(41, (i) => lerp(x0 - 5, x1 + 5, i / 40)), edge = xs.map((x) => [x, floor(x)]), deep = Math.max(y1 - hz, 60 * px), coastX = P(0.9, R)[0];
        g.poly([...edge, [x1 + 5, y1 + 5], [x0 - 5, y1 + 5]], { fill: g.linear([0, hz], [0, hz + deep], [[0, mix(look.sea, look.ground, 0.25)], [0.25, mix(look.sea, look.ground, 0.62)], [1, mix(look.sea, look.ground, 0.9)]]) });
        g.line(range(70, (i) => { const v = hash(i, 5) ** 1.7, y = hz + 4 * px + v * deep, x = lerp(x0, x1, hash(i, 6)), w = (6 + 46 * v) * px; return x - w < coastX + v * deep * 0.6 ? null : [[x - w, y], [x + w, y]]; }).filter(Boolean), { stroke: look.air, width: 1, alpha: 0.2 });
        if (coastX > x0) { const land = mix(look.char, look.ground, 0.35), e2 = edge.filter((p) => p[0] < coastX), c = clamp(coastX, x0 - 5, x1 + 5); g.poly([...e2, [c, floor(c)], ...(coastX < x1 ? range(13, (i) => { const v = (i + 1) / 13; return [coastX + deep * (0.55 * v + 0.05 * Math.sin(v * 9)), hz + v * deep]; }) : [[x1 + 5, y1 + 5]]), [x0 - 5, y1 + 5]], { fill: g.linear([0, hz], [0, hz + deep], [[0, mix(land, look.foil, 0.16)], [1, shade(land, -0.4)]]) }); }
        for (let i = 0; i < 26; i++) { const x = P(-1.6 - 60 * hash(i, 11) ** 1.4, R)[0], y = floor(x) + (2 + 34 * hash(i, 12) ** 2) * px; if (x > x0 && K < 200) { g.glow([x, y], 9 * px, look.fire, 0.5); g.circle([x, y], 1.2 * px, { fill: look.fire }); } }
        g.line(edge, { stroke: look.air, width: 1.3, alpha: 0.75 });
      }
    });

    // the pad
    const pad = phase(s.lK, L(500), L(2600)), kk = K / 10000, foot = P(0, R), puffs = { at: foot, w: 460 * kk, h: 235 * kk, light: [foot[0], foot[1] - 60 * kk], reach: 360 * kk, n: 100, grow: 0.7 + 0.3 * phase(T, 0, 5), lit: 1 - 0.75 * phase(T, 6, 30), alpha: pad, t };
    if (pad > 0.01 && foot[1] - 700 * kk < view[3]) { g.with({ alpha: pad }, () => craft(g, { at: [foot[0], foot[1]], scale: kk, yaw: 12, pitch: 5 }, (w) => gantry(w, look, { at: [-104, 0, 0], arms: 0 }))); smoke(g, look, { ...puffs, part: "back" }); }

    // lines that measure: the edge of space, the height of the orbit
    const wide = Math.max(phase(s.up, 0.3, 1) * (1 - phase(s.up, 1.1, 1.6)), 0), arcAt = (h, a, b) => range(61, (i) => { const q = lerp(a, b, i / 60) / R; return P((R + h) * Math.sin(q), (R + h) * Math.cos(q)); });
    if (wide > 0.01) { g.line(arcAt(100, -34, 96), { stroke: look.air, width: 1.2, dash: [3, 6], alpha: 0.8 * wide }); g.label("Space starts\n100 km up", [P(-34, R + 100)[0] - 12, P(0, R + 100)[1] - 2], { size: 14, anchor: "end", color: look.air, alpha: wide }); }
    if (s.rest > 0.01) g.line(arcAt(200, 0, 2000), { stroke: look.air, width: 1.1, dash: [3, 6], alpha: 0.6 * s.rest });

    // the path flown so far, with its reflection in the sea
    const flown = path.filter((p) => p.t <= T).map((p) => P(p.x, p.y)); if (T > CUT) flown.push(...after.pts.slice(0, Math.floor((T - CUT) / 2)).map(([x, y]) => P(x, y))); flown.push(o.tail);
    const thin = flown.filter((_, i) => i % 3 === 0 || i === flown.length - 1), shine = near * phase(s.lK, L(3.5), L(7)) * (1 - phase(s.lK, L(30), L(90)));
    if (shine > 0.01) for (const [w, a] of [[34, 0.05], [16, 0.07], [6, 0.12]]) g.line(thin.map(([x, y]) => [x, floor(x) + (floor(x) - y) * 0.3]), { stroke: g.linear([foot[0], 0], [o.tail[0], 0], [[0, look.flame], [0.45, alpha(look.flame, 0.6)], [1, alpha(look.flame, 0)]]), width: w, alpha: a * shine * 1.5, blend: "screen", cap: "butt" });
    if (s.rest > 0.01) { const rest = [...path.filter((p) => p.t >= T).map((p) => P(p.x, p.y))]; if (rest.length > 1) g.line(rest, { stroke: look.flame, width: 2, alpha: 0.75 * s.rest }); const q = after.pts.map(([x, y]) => P(x, y)); if (q.length > 1) g.line(q, { stroke: look.flame, width: 2, dash: [7, 6], alpha: 0.95 * s.rest }); if (after.lands) { const e = q.at(-1); g.glow(e, 26, look.flame, s.rest).glow(e, 10, look.fire, s.rest); } }
    trail(g, look, thin, { width: lerp(3.4, 2.8, far), tail: 0.7 });
    if (s.dots > 0.01) for (let i = 1; i * 20 < T && i * 20 < CUT; i++) { const p = when(path, i * 20); g.circle(P(p.x, p.y), 2.8 * px, { fill: look.fire, alpha: phase(s.dots * 22 - i, 0, 1) }); }

    // the rocket that only goes up
    if (s.up > 0.01 && s.up < 1.99) {
      const h = 205 * (s.up < 1 ? Math.sin(phase(s.up, 0.1, 1) * Math.PI / 2) : 1 - phase(s.up, 1, 1.8) ** 2), pale = { ...look, flame: look.hull }, x = -34, base = P(x, R), p = P(x, R + h), a = 1 - phase(s.up, 1.6, 1.9), c = { at: p, rot: 0, scale: s.S * 1.05, yaw: 24, pitch: 8 }, z = STACK.upper;
      g.line([base, P(x, R + (s.up < 1 ? h : 205))], { stroke: look.hull, width: 2.4, alpha: 0.85 * a });
      g.with({ alpha: a }, () => craft(g, c, (w) => { upper(w, pale, { at: [0, 0, 0] }); ship(w, pale, { at: [0, 0, STACK.ship - z], wings: 0, bell: false }); }));
      const k = phase(s.up, 0.75, 1) * a; if (k > 0.15) g.arrow([p[0] - 34, p[1] - 10], [p[0] - 34, p[1] - 10 + 120 * k], { stroke: look.fire, width: 3.6, head: 14 });
    }

    // the same rocket at equal distances along the curve
    if (s.many > 0.01) { let run = 0, last = 0; for (let i = 1; i < path.length && path[i].t < 128; i++) { run += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y) * 7.6; if (run - last > 196) { last = run; const q = path[i], a = s.many * phase(T, q.t + 4, q.t + 16); if (a > 0.01) g.with({ alpha: a }, () => craft(g, { at: P(q.x, q.y), rot: q.lean, scale: 0.27, yaw: 20, pitch: 8 }, (w) => rocket(w, look, { burn: 1 }))); } } }

    if (s.plumb > 0.01) g.line([[0, 0], [0, -640]], { stroke: look.air, width: 1.6, dash: [9, 6], alpha: s.plumb });
    fly(g, look, s, o, t);
    if (pad > 0.01 && foot[1] - 300 * kk < view[3]) smoke(g, look, { ...puffs, part: "front" });

    const nose = onPage(o, [0, 0, STACK.top]);
    if (s.plumb > 0.01) { const r = 505; g.arc([0, 0], r, -Math.PI / 2, -Math.PI / 2 + rad(tilt), { stroke: look.fire, width: 2.4, alpha: s.plumb }); g.label("straight up", [-6, -548], { size: 14, anchor: "end", color: look.air, alpha: s.plumb }).label(`${Math.round(tilt)}°`, [nose[0] + 12, nose[1] + 22], { size: 20, anchor: "start", color: look.fire, alpha: s.plumb }); }
    if (s.speed > 0.05) { // 900 units for each kilometer a second
      const F = 900, u = [Math.sin(rad(now.lean)), -Math.cos(rad(now.lean))], a = [nose[0] + u[0] * 8, nose[1] + u[1] * 8], v = now.v * F * phase(s.speed, 0.1, 1), b = [a[0] + u[0] * v, a[1] + u[1] * v], fall = 0.0098 * 10 * F * phase(s.pull, 0, 0.6), c = [b[0], b[1] + fall], turn = phase(s.pull, 0.4, 1), e = [b[0], lerp(b[1], c[1], turn)];
      if (v > 14) g.arrow(a, b, { stroke: look.flame, width: 4, head: 16, alpha: 1 - 0.55 * turn }); if (turn > 0.02) g.arrow(a, e, { stroke: look.flame, width: 4.4, head: 17, alpha: turn });
      if (fall > 12) g.arrow(b, c, { stroke: look.hull, width: 3, head: 13 });
      g.label("speed", [(a[0] + b[0]) / 2 - 16, (a[1] + b[1]) / 2 - 6], { size: 16, anchor: "end", color: look.fire, alpha: phase(s.speed, 0.6, 1) }).label("gravity,\n10 seconds", [c[0] + 14, (b[1] + c[1]) / 2 - 8], { size: 15, anchor: "start", alpha: phase(s.pull, 0.4, 0.8) });
    }
    if (s.rest > 0.01) { g.label(`First tip: ${s.kick.toFixed(2)}°\n${fate(s.kick)}`, env.tall ? [0, -430] : [-44, -212], { size: 16, anchor: "start", alpha: phase(s.rest, 0.55, 0.9) }); }
  },
  notes: {
    answer: "Staying in a low orbit takes sideways speed, almost 8 kilometers a second, far more than climbing to that height does. So a rocket tips over slightly soon after launch and lets gravity do most of the work of bending its path. Its engines keep pushing along that path, and it meets the thick air nose first.",
    meet: [
      ["Long exposure photographs", "Leave a camera's shutter open during a night launch and the whole turn is one bright curve, bending out to sea."],
      ["Launches from Florida", "Most rockets lean east because the ground there already moves east at about 1,470 kilometers an hour. That speed comes free."],
      ["The radio call Max Q", "It marks the moment the air pushes hardest on the rocket, about a minute or so after launch."],
      ["The Moon", "With no air to worry about, the top half of the Apollo lander leaned over about ten seconds after lifting off."],
    ],
    number: ["100 km", "Where space starts, by the usual count. Getting that high is the smaller part of the job. Getting up to speed is the rest."],
    wrong: ["Rockets go straight up until they reach space, and then they float.", "They spend most of the flight speeding up sideways. A rocket that stopped at that height would drop straight back down."],
    about: { name: "Gravity turn", wiki: "https://en.wikipedia.org/wiki/Gravity_turn" }, see: ["spaceflight/orbit", "astronomy/newtons-cannonball", "sports/projectile-arc", "spaceflight/staging"],
  },
};
/** On the way to the last screen the ship first runs back along its orbit to the climb. Only then does the first tip change, so the path swings while the reader looks at it. */
const settle = (s) => (s.rest > 0 ? { ...s, T: lerp(2350, 240, phase(s.rest, 0, 0.6)), kick: KICK + ((s.kick - KICK) * phase(s.rest, 0.6, 1)) / s.rest } : s);
/** Where everything is: P turns kilometers into the page, and { at, rot, scale, yaw, pitch } places the rocket. z is the height on the rocket that sits on the path. */
function setup(s) {
  const K = Math.exp(s.lK), path = climb(s.kick), T = Math.min(s.T, path.at(-1).t); let now = when(path, T);
  if (s.T > CUT) { const { pts } = coast(s.kick), i = clamp((s.T - CUT) / 2, 0, Math.max(0, pts.length - 2)), a = pts[Math.floor(i)], b = pts[Math.floor(i) + 1] ?? a, k = i - Math.floor(i); now = { ...now, x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), h: 200, lean: (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI }; if (now.lean < 0) now.lean += 360; }
  const pad = [lerp(s.ax, -now.x * K, s.follow), lerp(s.ay, (now.y - R) * K, s.follow)], P = (x, y) => [pad[0] + x * K, pad[1] - (y - R) * K], z = lerp(lerp(0, STACK.upper, phase(s.T, SPLIT, 215)), STACK.ship, phase(s.T, CUT + 10, CUT + 160)), p = P(now.x, now.y), a = rad(now.lean);
  return { P, now, pad, z, tilt: now.lean, tail: p, at: [p[0] - Math.sin(a) * z * s.S, p[1] + Math.cos(a) * z * s.S], rot: now.lean, scale: s.S, yaw: 20, pitch: 8 };
}
/** The rocket itself, in as many pieces as it has at this moment, with its fire and the air that streams past. */
function fly(g, look, s, o, t) {
  const T = s.T, two = phase(T, LIGHT, 168) * (1 - phase(T, CUT - 6, CUT + 4)), away = (T - SPLIT) * 9, vac = clamp(o.now.h / 75), place = (z) => onPage(o, [0, 0, z]), S = s.S, one = { ...o, scale: S };
  if (s.wind > 0.01) g.with({ at: o.at, rot: rad(o.rot), scale: S }, () => { // the air, parted by the nose
    const body = (z) => 40 * phase(-z, -505, -385), lines = range(26, (i) => { const sd = i % 2 ? 1 : -1, x0 = 5 + 15 * Math.floor(i / 2); return range(40, (j) => { const z = lerp(800, 60, j / 39); return [sd * Math.sqrt(x0 * x0 + body(z) ** 2 * 1.25), -z]; }); });
    for (const [i, l] of lines.entries()) g.line(l, { stroke: look.air, width: 1.7, alpha: s.wind * 0.75 * (1 - Math.floor(i / 2) / 14), dash: [26 + 40 * hash(i, 3), 16 + 30 * hash(i, 4)], dashAt: -t * 190 - i * 37 });
  });
  if (T < SPLIT) { plume(g, look, { at: place(2), rot: o.rot, r: 25 * S, len: Math.min(lerp(330, 420, vac) * S, T < 8 ? Math.max(20 * S, o.now.h * Math.exp(s.lK) * 0.92) : 1e9), vac: vac * 0.8, power: 1, t }); craft(g, one, (w) => rocket(w, look, { burn: 1 })); return; }
  const gone = 1 - phase(T, 190, 225); if (gone > 0.01) g.with({ alpha: gone }, () => craft(g, one, (w) => booster(w, look, { at: [0, 0, -away] })));
  if (two > 0.01) plume(g, look, { at: place(STACK.upper), rot: o.rot, r: 14.5 * S, len: 280 * S, vac: 1, power: two, t });
  const left = 1 - phase(T, CUT + 60, CUT + 240), drop2 = Math.max(0, T - CUT - 8) * 1.4;
  if (left > 0.01) g.with({ alpha: left }, () => craft(g, one, (w) => upper(w, look, { at: [0, 0, STACK.upper - drop2], burn: two, bell: away > 1 })));
  craft(g, one, (w) => ship(w, look, { at: [0, 0, STACK.ship], wings: phase(T, CUT + 120, CUT + 600), bell: drop2 > 1 }));
  const tipA = 1 - phase(T, 190, 225); if (tipA > 0.01) g.with({ alpha: tipA }, () => craft(g, one, (w) => tower(w, look, { at: [0, 0, STACK.tower + Math.max(0, T - 180) * 7] })));
}
