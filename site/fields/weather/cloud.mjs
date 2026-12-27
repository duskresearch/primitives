import { TAU, clamp, hash, lerp, phase, polar, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { R0, cloud, cloudBase, drop, heat, house, land, lift, middle, onLand, parcel, person, shine, string, swell, tag, tree } from "./parts.mjs";

// 100 units are 1 km of height. A hot afternoon: 25 degrees at the ground, with a dew point of 15.
const T0 = 25, DEW = 15, PUFF = 6, BASE = cloudBase(T0, DEW), AT = BASE + 0.13, HOR = -26;
/** A parcel whose middle is km high: how warm it is, how wide, how much of its water shows. The swelling is drawn PUFF times too large. */
const state = (km, dew) => { const a = lift(km, T0, dew), r = R0 * (1 + PUFF * (swell(km, a.T, T0) - 1)); return { ...a, r, knot: -100 * km + r * 1.27, fog: clamp(a.drops / 0.6) ** 0.5 }; };
// other parcels over the same fields: where each stands, and how high it gets
const FLOCK = [[-205, 0.74], [-140, 1.62], [-72, 2.05], [76, 0.98], [140, 1.6], [208, 0.8]];
// clouds away to the horizon: place, how many times farther than the nearest, width, height, seed
const DECK = [[-560, 6.4, 470, 170, 5], [250, 6.4, 520, 170, 8], [1130, 6.4, 480, 180, 2], [-1240, 6.4, 480, 180, 9], [-300, 4.1, 450, 180, 4], [600, 4.1, 480, 200, 7], [1330, 4.1, 440, 180, 5], [-1080, 4.1, 480, 180, 8], [170, 2.7, 440, 190, 9], [-760, 2.7, 460, 200, 2], [900, 2.7, 450, 200, 4], [-660, 1.75, 420, 190, 7], [560, 1.6, 420, 200, 5]];

const floorSays = (air) => (s) => `${air} air. The floor of every cloud over the fields now stands ${Math.round(cloudBase(T0, air === "Dry" ? 10 : 18) * 100) * 10} meters up`;

export default {
  ask: "Why are puffy clouds flat underneath?",
  live: true, still: 1.2,
  opening: { km: 0.55, dew: DEW, gx: 0, tags: 0, ring: 0, near: 0, shell: 0, dust: 0, flock: 0, level: 0, grow: 0, up: 1, cx: 0, deck: 0, day: 0, tagged: 19, seed: 1 },
  frame: [-95, -120, 190, 124], tall: [-62, -128, 124, 160],
  title: { set: { grow: 1, up: 0, km: 0.95, gx: 134, tagged: 14 }, room: [0.17, 0, 1, 0.62], frame: [-215, -352, 430, 198], tall: [-72, -398, 262, 438] },
  beats: [
    { say: "Sunlight warms a field, and the field warms the air on top of it. A parcel of that air, marked here by a red skin, lifts off.", at: "r", set: { grow: 1, day: 1 } },
    { say: "Higher up, less air presses on it, so it swells past its old size, the dashed ring. Pushing the air around it aside uses up some of its warmth. (The swelling is drawn six times too large.)", at: "l", set: { grow: 1, km: 0.98, ring: 1 }, frame: [-46, -138, 92, 104], tall: [-42, -143, 84, 104] },
    { say: "The higher it climbs, the cooler it gets. It loses about 1°C for every 100 meters (5.5°F for every 1,000 feet).", at: "r", set: { grow: 1, km: 1.2, tags: 1 }, frame: [-64, -164, 128, 172], tall: [-60, -166, 120, 182] },
    { say: "Then it gets too cold to keep all its water hidden. Drops appear, and the parcel turns white inside.", at: "l", set: { grow: 1, km: AT, dust: 0.6 }, frame: [-36, -179, 74, 62], tall: [-37, -182, 74, 100] },
    { say: "Each drop needs something to settle on. Specks of salt, smoke and dust are always floating in the air. (Real ones are about a hundred times smaller than the drops they grow.)", at: "bl", flood: "cloud", set: { km: AT, dust: 1, near: 1, shell: 1 }, frame: [-4.2, -100 * AT - 1.75, 8.4, 3.7], tall: [-1.75, -100 * AT - 3.9, 3.5, 7.6] },
    { say: "All over these fields the air starts out about as warm and as damp. So every parcel turns white at the same height.", at: "bl", set: { km: 1.4, flock: 1, level: 1, up: 0, tagged: 0 }, frame: [-262, -258, 524, 312], tall: [-104, -300, 208, 340] },
    { say: "That height is the floor of the cloud.", size: "l", at: "bl", set: { km: 1.4, flock: 1, grow: 1, up: 0, tagged: 0 }, frame: [-150, -218, 300, 126], tall: [-104, -300, 208, 340] },
    { say: "All the clouds over a summer plain stand on that one level, as if on a sheet of glass. Under it the air is still warm enough to hide its water. Above it the air is too cold.", at: "bl", set: { km: 0.8, gx: 175, grow: 1, up: 0, deck: 1, tagged: 0, cx: -90 }, frame: [-400, -300, 800, 354], tall: [-40, -345, 236, 385] },
  ],
  play: { say: "Pull the parcel up and stop where it turns white. You have found the floor. Now make the air damp or dry, and find it again.", at: "bl", set: { km: 0.95, gx: 96, grow: 1, up: 0, deck: 1, tagged: 36, cx: -190 }, frame: [-330, -300, 660, 354], tall: [-22, -330, 220, 370] },
  choices: true, buttons: [{ name: "dry", label: "Dry air", from: 9, lasts: 1.6, set: { dew: 10 }, says: floorSays("Dry") }, { name: "damp", label: "Damp air", from: 9, lasts: 1.6, set: { dew: 18 }, says: floorSays("Damp") }],
  handles: [{ key: "km", min: 0.7, max: 2.5, label: "Height of the parcel, in kilometers", from: 9, keeps: true, value: (s) => { const a = lift(s.km, T0, s.dew); return `${Math.round(s.km * 100) * 10} meters up, ${Math.round(a.T)} degrees Celsius, ${a.drops > 0 ? "white with drops" : "still clear"}`; }, at: (s) => [s.gx, state(s.km, s.dew).knot], drag: (p, s) => { let a = 0.7, b = 2.5; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (state(m, s.dew).knot > p[1]) a = m; else b = m; } return a; } }],
  draw(g, s, env) {
    const { look, view: v } = env, t = env.t, base = cloudBase(T0, s.dew), macro = v[2] - v[0] < 40, me = state(s.km, s.dew), calm = env.hands ? 0 : 1 - smooth(clamp(s.near * 6));
    if (!macro) {
      sky(g, look, v, s.deck); if (s.deck > 0) glass(g, look, v, 100 * base, phase(s.deck, 0.3, 1));
      for (const [i, [x, d, w, h, seed]] of DECK.entries()) { if (s.deck <= 0) break; const k = 1 - phase(s.deck, 0.03 * i, 0.55 + 0.034 * i), at = [x / d + Math.sign(x) * k * 520, HOR - (100 * base + HOR) / d]; if (i && DECK[i - 1][1] !== d) veil(g, look, v, s.deck); if (at[0] + w / d / 2 > v[0] && at[0] - w / d / 2 < v[2]) cloud(g, look, { at, w: w / d, h: h / d, seed }); }
      if (v[3] > -40) country(g, look, s, t, v);
    }
    // parcels that are still below the floor stand in front, the rest go up into the cloud
    const others = FLOCK.map(([x, km], i) => { const w = [0.12, 0.06, 0, 0.3, 0.35, 0.38][i], p = phase(s.flock, w, w + 0.62), k = lerp(0.5, km, p); return { x: x + Math.sign(x) * (1 - p) * 330 + calm * Math.sin(t * 0.5 + i * 2) * 1.4, ...state(k, s.dew), km: k, i }; }).filter((q) => s.flock > 0 && Math.abs(q.x) < 470);
    const rise = smooth(s.grow);
    for (const q of others) rope(g, look, q.x, q.knot, q.i, 2.6);
    const X = s.gx + calm * Math.sin(t * 0.45) * 1.5; if (!macro) rope(g, look, X, me.knot, 9, 3);
    const words = env.tall ? 0 : phase(s.flock * s.grow - s.level - s.deck, 0.8, 1); if (words > 0) { const y0 = lerp(v[1], v[3], 0.77), y1 = lerp(v[1], v[3], 0.87); g.rect(v[0], y0, 0.53 * (v[2] - v[0]), v[3] - y0 + 1, { fill: g.linear([0, y0], [0, y1], [[0, alpha(look.ground, 0)], [1, alpha(look.ground, words)]]) }); } // the strings end in haze above the large line
    if (s.level > 0) g.line([[lerp(v[2], v[0], smooth(s.level)) - 5, -100 * base], [v[2] + 5, -100 * base]], { stroke: shade(look.cloud, 0.6), width: 2.2, dash: [2, 8], cap: "round", alpha: 0.95 });
    if (rise > 0) { const w = 430, h = 222; cloud(g, look, { at: [s.cx + s.up * 90, -100 * base - 420 * s.up], w, h, seed: s.seed, humps: 3, grow: s.grow }); }
    for (const q of others) parcel(g, look, { at: [q.x, q.knot], r: q.r, fog: q.fog, clear: 0.24, t }), milk(g, look, [q.x, q.knot], q.r, q.fog);
    if (s.tags > 0) { // a tag left on the string where the air had that warmth
      const p = smooth(s.tags), km = 0.5, at = [bend(X, me.knot, 9, km * 100), -100 * km], q = smooth(clamp(s.tags * 1.5)); if (q > 0.02) tag(g, look, { at, size: 20 * q, T: lift(km, T0, s.dew).T, swing: 0.04 * Math.sin(t * 0.9) });
      g.label(`${km * 1000} m`, [at[0] + 12, at[1] + 4], { size: 18, serif: true, anchor: "start", alpha: p });
      g.label(`${(Math.round(s.km * 20) * 50).toLocaleString("en-US")} m`, [X + me.r + 5, -100 * s.km], { size: 18, serif: true, anchor: "start", alpha: p });
    }
    parcel(g, look, { at: [X, me.knot], r: me.r, fog: me.fog * (1 - smooth(s.near)), dust: s.dust * (1 - smooth(s.near)), t, clear: lerp(0.2, 0.94, smooth(s.near)), was: s.ring > 0 ? R0 * lerp(me.r / R0, 1, smooth(s.ring)) : 0 });
    milk(g, look, [X, me.knot], me.r, me.fog * (1 - 0.75 * smooth(s.near)));
    if (s.tagged > 1 && !macro) tag(g, look, { at: [X, me.knot], size: s.tagged, T: me.T, swing: 0.05 * Math.sin(t * 0.8) });
    if (s.near > 0) { const c = middle([X, me.knot], me.r), n = smooth(clamp(s.near * 1.25)), w = look.cloud; g.circle(c, me.r * 0.98, { fill: g.radial(c, me.r * 0.98, [[0, alpha(w, n)], [0.6, alpha(w, n)], [0.93, alpha(w, 0.5 * n)], [1, alpha(w, 0)]]) }); } // inside a cloud everything is white
    if (s.near > 0) specks(g, look, [X, -100 * s.km], s, t);
  },
  notes: {
    answer: "Because rising air turns to cloud at one height. As air climbs it swells and cools, and at a certain height it is too cold to keep all its water hidden. Tiny drops form on specks of dust. Air over one area starts out much the same, so it all turns white at the same level.",
    meet: [["Summer afternoons", "Puffy clouds with flat floors are called cumulus. Their floor often climbs through the day as the ground gets hotter."], ["Glider pilots", "They steer for those flat floors, because a fresh one marks a column of air going up."], ["Fog", "Fog is a cloud whose floor is on the ground. On a clear night the ground cools, and the air on top of it cools too, without rising."], ["Ship tracks", "Specks in the smoke of ships give drops more places to form. From space you can see bright lines of cloud drawn along the routes."]],
    number: ["125 m", "How much higher the floor of a puffy cloud is for each degree Celsius between the air temperature and the dew point at the ground (about 230 feet for each degree Fahrenheit)."],
    wrong: ["Clouds are made of water vapor.", "Water vapor is invisible. What you see is drops of liquid water, each much thinner than a hair, or tiny crystals of ice."],
    about: { name: "Cumulus cloud", wiki: "https://en.wikipedia.org/wiki/Cumulus_cloud" }, see: ["weather/dew-point", "weather/rain", "flight/thermal"],
  },
};

/** The white of the drops, seen through the skin. */
function milk(g, look, at, r, fog) {
  if (fog <= 0) return; const c = middle(at, r), w = shade(look.cloud, 0.55); g.circle([c[0], c[1] - r * 0.02], r * 0.95, { fill: g.radial(c, r * 0.95, [[0, alpha(w, 0.78 * fog)], [0.55, alpha(w, 0.62 * fog)], [0.86, alpha(w, 0.24 * fog)], [1, alpha(w, 0)]], [c[0] - r * 0.12, c[1] - r * 0.16]) });
}
/** Where the string is, sideways, at a height h above the field. */
const bend = (x, knot, seed, h) => { const u = clamp(h / -knot); return x + 9 * clamp(-knot / 90) * Math.sin(u * Math.PI * 1.5 + seed) * Math.sin(u * Math.PI); };
const rope = (g, look, x, knot, seed, thick) => string(g, look, range(41, (i) => { const h = (-knot * i) / 40; return [bend(x, knot, seed, h), -h - (i ? 0 : 6)]; }), thick);
/** Distant hills along the horizon. */
function sky(g, look, v, deck) {
  if (v[3] < -70) return; const c = mix(look.ground, look.cold, 0.3), hills = (k, h, y, f) => g.poly([[v[0] - 5, 0], ...range(81, (i) => { const x = lerp(v[0] - 5, v[2] + 5, i / 80); return [x, y - h * (0.5 + 0.5 * Math.sin(x * 0.013 + k) * Math.cos(x * 0.0071 + k * 2))]; }), [v[2] + 5, 0]], { fill: f }); hills(1, 20, HOR - 1, mix(c, look.ground, 0.4)); hills(4, 11, HOR, c);
}
/** The level all the clouds stand on, as a sheet of glass running to the horizon. */
function glass(g, look, v, base, k) {
  const y = (d) => HOR - (base + HOR) / d, w = shade(look.cloud, 0.6);
  g.poly([[v[0] - 5, y(1)], [v[2] + 5, y(1)], [v[2] + 5, HOR], [v[0] - 5, HOR]], { fill: g.linear([0, y(1)], [0, HOR], [[0, alpha(w, 0.05 * k)], [0.75, alpha(w, 0.42 * k)], [1, alpha(w, 0.15 * k)]]) });
  g.line([1, 1.35, 1.9, 2.8, 4.4, 8].map((d) => [[v[0] - 5, y(d)], [v[2] + 5, y(d)]]), { stroke: w, width: 1.1, alpha: 0.6 * k });
}
/** The haze between one row of clouds and the next. */
const veil = (g, look, v, deck) => g.rect(v[0] - 5, HOR - 120, v[2] - v[0] + 10, 124, { fill: g.linear([0, HOR - 120], [0, HOR], [[0, alpha(look.ground, 0)], [1, alpha(look.ground, 0.42 * deck)]]) });
function country(g, look, s, t, v) {
  land(g, look, { x0: -900, x1: 900, cut: 40, patch: 52, seed: 6, dry: 0.45 });
  const put = (f, x, z, o) => x > v[0] - 40 && x < v[2] + 40 && f(g, look, { at: onLand(x, z), ...o });
  for (let i = 0; i < 30; i++) if (i !== 14 && i !== 15) put(tree, -640 + i * 44 + spread(i, 12) * 16, 0.93, { h: 6 + 5 * hash(i, 13), seed: i, kind: i % 4 === 1 ? "poplar" : "round" });
  if (s.day > 0) { g.with({ alpha: s.day }, () => { shine(g, look, { x0: -70, x1: 40, y0: -210, y1: -2, slant: 0.55, n: 6, t }); heat(g, look, { x0: -46, x1: 52, y: -4, h: 26, n: 9, t }); }); }
  put(house, -82, 0.62, { w: 17, kind: "barn" }); put(house, -116, 0.7, { w: 14 }); put(tree, -57, 0.6, { h: 15, seed: 3 }); put(tree, 66, 0.5, { h: 19, seed: 5 }); put(tree, -150, 0.75, { h: 25, kind: "poplar", seed: 2 }); put(tree, -143, 0.7, { h: 21, kind: "poplar", seed: 4 });
  put(house, 268, 0.6, { w: 16, kind: "church" }); put(house, 296, 0.5, { w: 13 }); put(tree, -250, 0.4, { h: 16, seed: 8 }); put(tree, -234, 0.55, { h: 13, seed: 9 }); put(person, 40, 0.2, { h: 9 });
}
/** Three specks with water settling on them: a grain of sea salt, a clump of soot, a flake of dust. */
function specks(g, look, [x, y], s, t) {
  const tall = g.env.tall, k0 = smooth(clamp(s.near * 3)), e = look.edge, spots = tall ? [[-0.35, -2.4, 0], [0.4, -0.1, 1], [-0.3, 2.3, 2]] : [[-2.75, 0.12, 0], [0.05, -0.32, 1], [2.8, 0.2, 2]];
  // drops farther off, out of focus
  for (let i = 0; i < 46; i++) { const c = [x + spread(i, 51) * 9 + 0.05 * Math.sin(t * 0.4 + i), y + spread(i, 52) * 6 + 0.05 * Math.cos(t * 0.35 + i * 2)], r = 0.1 + 0.42 * hash(i, 53) ** 2; g.circle(c, r, { fill: g.radial(c, r, [[0, alpha(mix(look.sea, look.ground, 0.6), 0.34)], [0.7, alpha(mix(look.sea, look.ground, 0.6), 0.28)], [1, alpha(mix(look.sea, look.ground, 0.6), 0)]]), alpha: k0 * 0.85 }); }
  for (const [dx, dy, kind] of spots) {
    const c = [x + dx + 0.03 * Math.sin(t * 0.6 + kind * 2), y + dy + 0.04 * Math.cos(t * 0.5 + kind)], p = phase(s.shell, 0.2 + kind * 0.12, 0.76 + kind * 0.12), r = lerp(0.12, [1.12, 0.98, 1.05][kind], p), q = 0.36;
    g.with({ alpha: k0 }, () => {
      drop(g, look, { at: c, r });
      if (kind === 0) { const a = [c[0], c[1] + 0.04], P = (u, w) => [a[0] + u * q, a[1] + w * q]; const top = [P(-0.86, -0.42), P(0, -0.9), P(0.86, -0.42), P(0, 0.06)], L = [P(-0.86, -0.42), P(0, 0.06), P(0, 1), P(-0.86, 0.5)], R = [P(0, 0.06), P(0.86, -0.42), P(0.86, 0.5), P(0, 1)], w = look.cloud; g.poly(L, { fill: mix(w, look.ground, 0.25), stroke: e, width: 1.2 }).poly(R, { fill: mix(w, look.storm, 0.55), stroke: e, width: 1.2 }).poly(top, { fill: shade(w, 0.7), stroke: e, width: 1.2 }).line([[P(-0.45, -0.42), P(0, -0.66), P(0.4, -0.42)], [P(-0.6, 0.2), P(-0.3, 0.36)]], { stroke: mix(w, look.storm, 0.5), width: 1 }); }
      if (kind === 1) for (let i = 0; i < 17; i++) { const m = polar(q * 0.52 * Math.sqrt(hash(i, 41)), hash(i, 42) * TAU), z = q * (0.2 + 0.1 * hash(i, 43)), o = [c[0] + m[0] * 1.15, c[1] + m[1] * 0.85]; g.circle(o, z, { fill: g.radial(o, z * 1.2, [[0, mix(look.storm, look.night, 0.35)], [1, shade(look.night, -0.25)]], [o[0] - z * 0.4, o[1] - z * 0.4]), stroke: shade(look.night, -0.4), width: 0.9 }); }
      if (kind === 2) { const F = range(9, (i) => { const n = (i / 9) * TAU, z = q * (0.78 + 0.42 * hash(i, 46)); return [c[0] + Math.cos(n) * z * 1.2, c[1] + Math.sin(n) * z * 0.85]; }); g.poly(F, { fill: g.linear([c[0] - q, c[1] - q], [c[0] + q, c[1] + q], [[0, shade(look.soil, 0.4)], [0.5, look.soil], [1, shade(look.soil, -0.35)]]), stroke: e, width: 1.2 }).line([[F[6], [c[0] - q * 0.1, c[1] - q * 0.1], F[2]], [[c[0] - q * 0.1, c[1] - q * 0.1], F[0]]], { stroke: shade(look.soil, -0.45), width: 1 }); }
    });
    g.label(["Salt", "Soot", "Dust"][kind], [c[0] + (tall ? 1.45 : 0), c[1] + (tall ? 0 : 1.5)], { size: 21, serif: true, italic: true, alpha: phase(s.near, 0.75, 1), anchor: tall ? "start" : "middle" });
  }
}
