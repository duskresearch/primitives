import { TAU, clamp, lerp, mod, part, polar, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { HOP, clock, doppler, earth, flash, person, ruler, ship, slow, stars, tint } from "./parts.mjs";

// One flash of light swells like a bubble, HOP units in every second. The Earth and the ship were both at its middle when it left.
// `seat` chooses who is looking: 0 the Earth, 1 the ship. Everything in between is a real view too, from something moving at a speed in between.
// The bubble is the same in every one of them. Only what is inside it moves.
const LAPS = 7.5, R0 = (HOP * 40075) / 299792 / TAU; // the Earth at the scale of the bubble: light goes around it 7.5 times in one second
const ENTER = 1500; // how far behind the Earth the ship comes from, off the page
const LONG = 0.42, h = 70 * LONG; // the size of the ship, and one hop of the small flash in its cabin: half the way from the lamp to the mirror
/** The speeds of the ship and of the Earth in the view we have now. */
const seen = (s) => { const u = Math.tanh(Math.atanh(s.v) * s.seat); return { u, w: (s.v - u) / (1 - s.v * u) }; };
/** The flash in the cabin, p = 0 when it leaves the lamp, 1 at the mirror, 2 back at the lamp. b: speed of the ship in this view. All times in ticks, all places from the middle of the ship on board. */
function trip(p, b) {
  const q = slow(b), t1 = (2 * q) / (1 - b), t2 = 4 / q, t = p < 1 ? p * t1 : lerp(t1, t2, p - 1), x1 = -h + h * t1;
  return { q, t, t1, t2, x: p < 1 ? -h + h * t : x1 - h * (t - t1), x1, lamp: -h + b * h * t, mid: -h + h * q + b * h * t };
}
/** Seconds since the flash left. It plays again and again while someone is watching, and stands at five in a still picture. */
const LOOP = 5.4, age = (s, { t, since }) => { const go = Math.min(since.ship ?? Infinity, since.home ?? Infinity); if (go < 60) return clamp(1.3 + go, 1.3, 5); return lerp(s.T, Number.isFinite(since.beat) ? 1.3 + mod(t, LOOP) : 5, s.run); };
const place = (s, env) => { const { u, w } = seen(s), R = HOP * age(s, env); return { u, w, R, ship: [w * R, 0], home: [-u * R, 0] }; };

const DIVE = Math.log2(47.6); // `near` doubles the size of everything around the Earth each time it grows by one. A zoom of the page itself would lose sight of the Earth on the way
const WIDE = { frame: [-430, -285, 1090, 545], tall: [-190, -570, 815, 1120] };
export default {
  ask: "Why can't you catch up with a beam of light?",
  live: true, still: 3.2,
  thumb: 4, strip: [1, 3, 4, 7],
  opening: { v: 0.6, seat: 0, T: 5, run: 0, globe: 0, near: 0, crew: 1, rod: 0, lead: 0, cabin: 0, p: 0, trace: 1 },
  ...WIDE,
  title: { set: { T: 2.3 }, frame: [-290, -130, 600, 420], tall: [-95, -300, 385, 600], room: [0.34, 0.02, 1, 0.9] },
  beats: [
    { say: "A flash of light could circle the Earth seven and a half times in one second. Here it runs at its real speed.", at: "l", set: { globe: 1, crew: 0, T: 2.3, near: DIVE }, frame: [-300, -209, 600, 419], tall: [-252, -329, 504, 658] },
    { say: "A lamp flashes on Earth. Its light swells like a bubble, one mark farther every second, the same in every direction.", at: "bl", set: { crew: 0, run: 1, rod: 1 }, frame: [-655, -320, 1310, 620], tall: [-150, -540, 775, 1120] },
    { say: "A ship leaves with the flash and chases it at six tenths of its speed. After five seconds the light is two marks ahead of the ship, which is drawn far too big.", at: "bl", set: { run: 1, rod: 1, lead: 1 }, ...WIDE },
    { say: "Seen from the ship, after five seconds on its own clock, the light is five marks ahead.", size: "l", at: "bl", set: { run: 1, rod: 1, lead: 1, seat: 1 }, frame: WIDE.frame, tall: [-420, -520, 1045, 1040] },
    { say: "It looks redder from there, and no slower. Send a flash to a mirror and back: four marks in four ticks of the clock on board. That is one mark per tick.", at: "bl", set: { seat: 1, cabin: 1, p: 2 }, frame: [-60, -31, 120, 60], tall: [-36, -44, 72, 88] },
    { say: "From Earth, the ship is shorter and its mirror is running away. The flash needs four ticks to catch it.", at: "tl", set: { cabin: 1, p: 1 }, frame: [-62, -43, 208, 104], tall: [-36, -44, 134, 172] },
    { say: "The lamp comes to meet the flash, so the way back takes one tick. That makes five marks in five ticks, while the slow clock on board counts four.", at: "tl", set: { cabin: 1, p: 2 }, frame: [-62, -43, 224, 104], tall: [-36, -44, 152, 172] },
    { say: "Both count one mark per tick. The faster you fly, the slower your clock and the shorter your ship, so light always leaves you at full speed.", at: "l", set: { v: 0.9, rod: 1, lead: 1, trace: 0.25 }, frame: [440, -120, 230, 250], tall: [390, -230, 300, 400] },
  ],
  play: { ...WIDE, say: "Try to catch the light. Drag the ship as fast as you like, then see it from the ship.", at: "bl", set: { v: 0.8, rod: 1, lead: 1, trace: 1 } },
  buttons: [{ name: "ship", label: "See it from the ship", from: 9, lasts: 3.7, set: { seat: 1 }, says: "The bubble swells around the ship. After five seconds on the ship's clock the light is five marks ahead, red in front and blue behind." }, { name: "home", label: "See it from Earth", from: 9, lasts: 3.7, set: { seat: 0 }, says: (s) => `The bubble swells around the Earth. After five seconds the light is ${(5 - 5 * s.v).toFixed(1)} marks ahead of the ship.` }],
  handles: [{ key: "v", min: 0, max: 0.95, label: "Speed of the ship, as a share of the speed of light", from: 9, keeps: true, value: (s) => `${Math.round(s.v * 100)} percent of the speed of light. After five seconds the light is ${s.seat > 0.5 ? "five marks ahead, by the ship's own clock" : `${(5 - 5 * s.v).toFixed(1)} marks ahead, seen from Earth`}`, at: (s, env) => place(s, env).ship, drag: (p, s, env) => ({ v: Math.abs(p[0]) / place(s, env).R, seat: 0 }) }],
  draw(g, s, env) {
    const { look, t } = env, P = place(s, env), loop = mod(t, LOOP), wide = 1 - s.cabin, fade = s.run > 0 && Number.isFinite(env.since.beat) ? lerp(1, smooth(loop / 0.4) * (1 - smooth((loop - 4.6) / 0.7)), s.run) : 1;
    const zoom = 2 ** s.near; g.with({ scale: zoom }, () => bubble(g, look, P.R, P.u, fade * wide, s.trace));
    const p = s.p * part(s.cabin, 0.5, 1), B = trip(p, P.w), own = B.t * B.q, x = lerp(P.ship[0], B.mid, s.cabin);
    stars(g, look, { alpha: 0.9, pan: [-900 * P.u - 400 * s.cabin * p * (1 - s.seat), 0] });
    if (wide > 0.01) g.with({ alpha: wide, scale: zoom }, () => home(g, look, P.home, s, env));
    if (s.rod > 0.001) g.with({ scale: zoom }, () => g.with({ at: [0, 1400 * (1 - smooth(s.rod))] }, () => { // the ruler of whoever is looking, with a mark for every second of light. It comes up from below the page
      const y = 84, k = env.tall ? 1.6 : 1; ruler(g, look, { at: [0, y], len: R5, n: 5, high: 24 * k });
      for (let i = 1; i <= 5; i++) g.type(String(i), [i * HOP - 11 * k, y + 13 * k], 17 * k, { fill: look.edge, weight: 600 });
      if (s.lead < 0.01 || P.R <= P.ship[0]) return; // how far the light is ahead. The bar reaches back from the light to the ship
      const l = 72, a = clamp(s.lead * 10) * fade, end = Math.sqrt(P.R ** 2 - l * l), from = lerp(end, P.ship[0], smooth(s.lead)), c = tint(look, (1 + P.u) / slow(P.u)); g.glow([(from + end) / 2, l], (end - from) * 0.6, c, 0.1 * a); g.line([[from, l], [end, l]], { stroke: c, thick: 5, alpha: a, cap: "butt" }).line([[from, l - 9], [from, l + 9]], { stroke: c, thick: 3, alpha: a });
    }));
    // diving at the Earth, the camera leaves the ship behind on the right. Later the ship flies in from the left and passes the Earth with the flash
    if (s.crew > 0.001 && s.near < 2.2) g.with({ scale: zoom }, () => {
      const at = [x - ENTER * (1 - smooth(part(s.crew, 0, 0.6))), 0], open = smooth(part(s.cabin, 0.28, 0.95)), sq = slow(P.w), a = lerp(fade, 1, s.seat);
      ship(g, look, { at, size: LONG, squash: sq, alpha: a, bay: open > 0 ? 1 : 0, within: (q) => cabin(q, look, own, B.t - own) }); if (open > 0) hatch(g, look, at, sq, open, a);
    });
    if (s.cabin > 0.5) g.with({ alpha: part(s.cabin, 0.5, 0.62), at: [x - B.mid, 0] }, () => trail(g, look, s, p, B, env.tall));
  },
  notes: {
    answer: "However fast you chase a beam of light through empty space, it still leaves you at full speed. Speed is distance divided by time, and both change as you move. Your clock slows, your ship shrinks and your “now” shifts, by the right amount to keep light at 299,792 kilometers per second. You never gain on it.",
    meet: [
      ["Geneva, 1964", "Physicists at CERN timed light given off by particles that were themselves moving at more than 99.9 percent of light speed. The light went no faster than any other light."],
      ["Finding your way by phone", "Your phone times radio signals from satellites, and radio travels at the speed of light. A timing error of one millionth of a second makes a distance wrong by 300 meters."],
      ["Calls to the Moon", "When Mission Control spoke to the Apollo astronauts, the answer took about 2.5 seconds to come back. That is the light time there and back."],
      ["The meter", "Since 1983 a meter has been defined as the distance light covers in 1/299,792,458 of a second."],
    ],
    number: ["299,792", "Kilometers that light covers in one second through empty space. Everyone who measures it gets this number, however they are moving."],
    wrong: ["If you fly toward a lamp, your speed adds to the speed of its light.", "It hits you at the speed of light, as always. What changes is the color. Fly toward the lamp and its light looks bluer, fly away and it looks redder."],
    about: { name: "Speed of light", wiki: "https://en.wikipedia.org/wiki/Speed_of_light" }, see: ["spacetime/light-clock", "spacetime/simultaneity", "spacetime/length-contraction", "astronomy/light-year"],
  },
};

const R5 = 5 * HOP, BEAM = 6, OUT = BEAM, BACK = BEAM + 14; // BEAM: the height of the lamp in the cabin. The flash leaves level with it and comes back lower down
const PANE = [[-88, -44], [-80, -50], [80, -50], [88, -44], [88, 42], [80, 48], [-80, 48], [-88, 42]];
/** The side of the ship slides back toward the tail, portholes and all, and shows the cabin. k: 0 shut, 1 open. Shut, it cannot be told from the hull. */
function hatch(g, look, at, sq, k, a) {
  if (k > 0.999) return; const bone = look.bone;
  g.with({ at, scale: [LONG * sq, LONG], alpha: a }, () => g.with({ clip: PANE }, () => g.with({ at: [-182 * k, 0] }, () => {
    g.rect(88, -52, 9, 102, { fill: g.linear([88, 0], [97, 0], [[0, alpha(look.shadow, 0.6)], [1, alpha(look.shadow, 0)]]) });
    g.rect(-92, -52, 182, 102, { fill: g.linear([0, -62], [0, 62], [[0, shade(bone, -0.05)], [0.22, shade(bone, 0.4)], [0.5, bone], [1, shade(bone, -0.5)]]) }).line([[90, -52], [90, 50]], { stroke: look.edge, width: 1.3 });
    for (const x of [-62, 0, 62]) g.circle([x, -6], 21, { fill: look.brass, stroke: look.edge, width: 1.1 }).circle([x, -6], 15.5, { fill: g.linear([x, -22], [x, 10], [[0, mix(look.sea, look.ground, 0.55)], [1, look.ground]]), stroke: look.edge, width: 1 }).arc([x, -6], 11.5, rad(195), rad(255), { stroke: look.ink, thick: 1.8, alpha: 0.55 });
  })));
}
/** Inside the ship: a lamp, a mirror two marks away, a ruler between them, a clock and somebody to read it. */
function cabin(g, look, own, behind) {
  person(g, look, { at: [-36, 41], h: 78, pose: "stand" });
  counter(g, look, { at: [34, -24], r: 17, hand: own / 12, lost: behind / 12 });
  for (const x of [-70, 70]) g.rect(x - 2.5, BEAM, 5, 26, { fill: shade(look.brass, -0.25), stroke: look.edge, width: 1 });
  ruler(g, look, { at: [-70, 34], len: 140, n: 2, high: 9.4 });
  g.circle([-72, BEAM], 7.5, { fill: look.brass, stroke: look.edge, width: 1.1 }).circle([-70.5, BEAM], 4.4, { fill: look.light });
  g.rect(70, BEAM - 9, 7, 32, { fill: look.brass, stroke: look.edge, width: 1.1, r: 1.5 }).rect(69, BEAM - 7, 3.4, 28, { fill: shade(look.steel, 0.4), stroke: look.edge, width: 0.9 });
}
/** The way the flash has gone, with a numbered bead for every tick, and what Earth measures it with: a clock, and a ruler that starts where the lamp stood when the flash left. */
function trail(g, look, s, p, B, tall) {
  const y0 = OUT * LONG, y1 = BACK * LONG, turn = B.x1, pts = [[-h, y0], [lerp(-h, turn, Math.min(p, 1)), y0]], back = p > 1 ? [[turn, y0], [turn, y1], [B.x, y1]] : [], a = smooth(part(s.seat, 0.6, 0) * part(s.cabin, 0.5, 1));
  if (a > 0.001) g.with({ at: [0, 130 * (1 - a)] }, () => {
    g.with({ at: [-h, 48], scale: LONG }, () => { ruler(g, look, { len: 350, n: 5, high: 21 }); for (let i = 1; i <= 5; i++) g.type(String(i), [i * 70 - 8, 12.5], 14, { fill: look.edge, weight: 600 }); });
    const c = tall ? [-h + 24, 88] : [-h - 18, 31], r = tall ? 21 : 13; counter(g, look, { at: c, r, hand: B.t / 12 }); g.label("On Earth", [c[0], c[1] + r * 1.2 + 14 * g.px], { size: 15 });
  });
  if (a > 0.5) g.with({ alpha: part(a, 0.5, 1) }, () => g.circle([-h - 0.8, BEAM * LONG], 7.5 * LONG, { stroke: look.light, width: 1.4, dash: [4, 4] }).line([[-h, BEAM * LONG + 4], [-h, 45]], { stroke: look.light, width: 1.4, dash: [4, 5] }));
  for (const [m, al] of [[7, 0.06], [3.5, 0.14], [1, 1]]) g.line([pts, ...(back.length ? [back] : [])], { stroke: look.light, thick: 0.75 * m, alpha: al, blend: m > 1 ? "screen" : undefined });
  flash(g, look, [B.x, p > 1 ? y1 : y0], 1.5);
  const r = clamp(10 * g.px, 2.3, 2.9);
  for (let i = 1; i <= 5; i++) { const k = part(B.t, i - 0.25, i); if (k <= 0) break; const out = i <= B.t1 + 0.01, x = out ? -h + i * h : turn - (i - B.t1) * h, y = out ? y0 : y1; g.with({ at: [x, y], scale: k, alpha: k }, () => g.circle([0, 0], r, { fill: shade(look.light, 0.25), stroke: look.edge, width: 1.3 }).type(String(i), [0, r * 0.04], r * 1.4, { fill: look.edge, weight: 700 })); }
}
/** A clock that counts ticks: the hand moves one number for each. */
function counter(g, look, o) { clock(g, look, { ...o, numerals: false }); if (o.r / g.px > 20) for (let i = 1; i <= 12; i++) { const at = polar(o.r * 0.66, (i / 12) * TAU - Math.PI / 2, o.at); if (Math.abs(o.hand * 12 - i) < 0.35) g.circle(at, o.r * 0.13, { fill: look.bone }); g.type(String(i), at, o.r * 0.21, { fill: shade(look.ground, -0.15), weight: 600 }); } }
/** A shell of light seen from outside. Its color shifts for a viewer moving at u; its size never does. */
function bubble(g, look, R, u, a, trace) {
  if (a < 0.01 || R < 1) return;
  const col = (k, r = R) => g.linear([-r, 0], [r, 0], range(13, (i) => [i / 12, alpha(tint(look, (1 + u * (i / 6 - 1)) / slow(u)), k)])), hide = (k) => alpha(look.ground, k);
  g.circle([0, 0], R, { fill: col(0.46), alpha: a }).circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, hide(1)], [0.3, hide(0.97)], [0.55, hide(0.86)], [0.75, hide(0.66)], [0.88, hide(0.42)], [0.96, hide(0.18)], [1, hide(0)]]) });
  g.circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, alpha(look.web, 0.2)], [0.6, alpha(look.web, 0.13)], [1, alpha(look.web, 0.1)]]), alpha: a });
  // where the bubble was after one second, two, three and four: evenly spaced, for whoever is looking
  for (let i = 1; i < 5; i++) { const k = part(R - i * HOP, 0, 70) * clamp(trace * 4 - 4 + i) * a, r = i * HOP; if (k > 0.01) for (const [w, al] of [[28, 0.012], [22, 0.014], [17, 0.017], [12.5, 0.022], [8.5, 0.03], [5, 0.05], [2, 0.34]]) g.circle([0, 0], r, { stroke: col(al, r), thick: w, alpha: k }); }
  for (const [w, k] of [[34, 0.018], [29, 0.018], [24, 0.02], [19.5, 0.022], [15.5, 0.026], [12, 0.032], [9, 0.045], [6, 0.08], [2.6, 1]]) g.circle([0, 0], R, { stroke: col(k), thick: w, alpha: a, blend: w > 3 ? "screen" : undefined });
}
/** The Earth at its true size next to the bubble, and the seven and a half laps light makes around it in a second. */
function home(g, look, at, s, { t, since, view }) {
  const px = g.px, edge = Math.min(at[0] - view[0], view[2] - at[0]), w = space(g, { yaw: 0, pitch: 20, at }), k = Number.isFinite(since.beat) ? mod(t, 4) : 3, run = clamp(k), glow = 1 - 0.75 * smooth((k - 2.2) / 1.6), P = (l) => { const r = R0 * lerp(1.2, 2.25, l / LAPS), a = -0.6 - l * TAU; return [r * Math.cos(a), r * Math.sin(a), 0]; };
  g.glow(at, Math.max(R0 * 3, 16 * px), look.sea, 0.5);
  earth(w, look, { r: R0, spin: 200 + t * 2, sun: [-900, -700, 500], layer: 0 });
  if (s.globe > 0.01) {
    const n = Math.max(1, Math.round(LAPS * run * 72)), pts = range(n + 1, (i) => P((LAPS * run * i) / n)), runs = [[], []]; let cur = null, was = null;
    for (const q of pts) { const side = q[1] > 0 ? 0 : 1; if (side !== was) { if (cur) cur.push(q); cur = [q]; runs[side].push(cur); was = side; } else cur.push(q); }
    for (const side of [0, 1]) w.paint([0, 0, 0], () => g.with({ alpha: s.globe * glow }, () => { const L = runs[side].map((l) => l.map(w.p)); for (const [m, a] of [[9, 0.05], [4.5, 0.1], [2.2, 0.2], [1, 1]]) g.line(L, { stroke: look.light, thick: 0.034 * m, alpha: a, blend: m > 1 ? "screen" : undefined, cap: "butt" }); }), { layer: side ? 2 : -2 });
    if (k < 1.6 || !Number.isFinite(since.beat)) { const e = w.p(pts.at(-1)); w.paint([0, 0, 0], () => flash(g, look, e, 0.075, { alpha: s.globe }), { layer: pts.at(-1)[1] > 0 ? -1 : 3 }); }
  }
  w.done(); g.label("Earth", [at[0], at[1] - 22 * px], { size: 13, alpha: Math.min(1 - s.globe - part(R0 / px, 4, 12), part(edge / px, 24, 40)) });
}
