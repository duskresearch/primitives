import { TAU, clamp, hash, lerp, mod, part, phase, polar, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { fullAt, tag, warm } from "./parts.mjs";

// One unit is a millimeter. A tumbler of tea on a table: y = 0 is the table, TEA is the top of the tea.
const TOP = -150, TEA = -116, SQ = 0.15, ROOM = 22, R = (y) => 33 - (y * 7) / 150, IX = 11, WEB = [470, -250];
/** The place on the outside of the glass at turn a from the front, at height y. */
const on = (a, y, r = R(y)) => [r * Math.sin(a), y + r * SQ * Math.cos(a)];
/** How wet the glass gets: nothing until the glass is colder than the dew point. */
const wetness = (T, dew) => clamp((dew - T) / 6);
/** The lower the ice goes, the colder the tea. */
const chill = (up) => lerp(4, ROOM, part(up, 0, 52) ** 0.9);
const TRACKS = [[-0.62, -96, -20, 3.5], [0.12, -88, -34, 3.9], [0.72, -104, -48, 3.3], [-0.2, -60, -8, 3.2]];
const BEADS = (() => { const out = []; for (let i = 0; i < 6000 && out.length < 640; i++) {
  const a = spread(i, 1) * 1.45, y = lerp(TEA + 3, -4, hash(i, 2)), r = i < 90 ? 2.5 + 1.5 * hash(i, 3) : i < 700 ? 1.3 + 1.1 * hash(i, 3) : 0.45 + 0.7 * hash(i, 3);
  if (a < -0.95 && y > -88 && y < -54) continue;
  if (out.every((b) => Math.hypot((b.a - a) * 36, b.y - y) > (b.r + r) * 1.03)) out.push({ a, y, r, s: hash(i, 4) });
} return out; })();

export default {
  ask: "Where does the water on a cold glass come from?",
  live: true, still: 2.35,
  opening: { T: 4, dew: 10, lift: 0, pick: 1, cut: 0, airy: 0, fly: 0, film: 0, web: 0, haze: 0 },
  frame: [-118, -222, 250, 262], tall: [-88, -225, 180, 268],
  title: { set: {}, at: "l", frame: [-92, -222, 205, 236], room: [0.29, 0, 0.98, 1], tall: [-78, -218, 150, 232] },
  beats: [
    { say: "This glass of tea is as warm as the room. The outside of it is dry.", at: "r", set: { T: ROOM, lift: 62, pick: 0 }, frame: [-96, -290, 196, 306], tall: [-88, -296, 180, 338] },
    { say: "Ice goes in and the tea turns cold. Soon the outside of the glass is covered in drops.", at: "r", set: { T: 4, pick: 0 }, frame: [-92, -229, 186, 246], tall: [-84, -240, 170, 282] },
    { say: "The tea is brown but the drops are clear, so nothing leaked through. And they stop where the cold tea stops.", at: "l", set: { T: 4 }, frame: [-43, -127, 58, 44], tall: [-41, -130, 40, 54] },
    { say: "The water was in the air. In this room about one molecule in every 80 is water, drawn here in blue. It is far too small to see.", at: "r", set: { T: 4, cut: 1, airy: 1 }, frame: [-66, -84, 33, 20], tall: [-59, -90, 27, 39] },
    { say: "Water molecules keep landing on the glass and shaking loose again. On warm glass they leave as fast as they land, so it stays dry. (Only the water is drawn now.)", at: "l", set: { T: ROOM, cut: 1, fly: 1 }, frame: [-46.6, -76.6, 14.2, 12.2], tall: [-42.4, -78.6, 9.6, 16] },
    { say: "Cold glass gives them less of a shake, so fewer get away.", at: "l", set: { T: 4, cut: 1, fly: 1, film: 0.3 } },
    { say: "More land than leave, and the water piles up into a drop.", size: "l", at: "l", set: { T: 4, cut: 1, fly: 1, film: 1 } },
    { say: "The temperature where the piling up begins is called the dew point. In this room it is 10°C (50°F). At that moment the glass starts to mist over.", at: "r", set: { T: 9.8 }, frame: [-92, -216, 150, 150], tall: [-80, -218, 126, 190] },
    { say: "On a clear night, spider silk and grass lose their heat to the sky. Once they are colder than the dew point, water from the air lands on them faster than it can leave. That is dew.", at: "r", set: { web: 1 }, frame: [WEB[0] - 106, WEB[1] - 112, 226, 222], tall: [WEB[0] - 100, WEB[1] - 128, 200, 262] },
  ],
  play: { say: "Lift the ice until the glass dries, then lower it until the first mist shows. Try again in damp air. Does it ever mist in dry air? (The blue specks are the water.)", at: "r", set: { T: chill(9), lift: 9, pick: 0, haze: 1, web: 0 }, frame: [-98, -291, 196, 304], room: [0, 0, 0.62, 1], tall: [-90, -290, 184, 332] },
  choices: true, buttons: [{ name: "dry", label: "Dry air", from: 10, lasts: 1.2, says: "Few specks of water are left in the air, and the glass stays dry however low the ice goes", set: { dew: 1 } }, { name: "damp", label: "Damp air", from: 10, lasts: 1.2, says: "The air is full of blue specks, and the glass mists over while it is still at 17 degrees", set: { dew: 17 } }],
  handles: [{ key: "lift", min: 0, max: 62, label: "Height of the ice, in millimeters", from: 10, value: (s) => { const T = chill(s.lift), w = wetness(T, s.dew); return `The tea is at ${Math.round(T)} degrees and the glass is ${w <= 0 ? "dry" : w < 0.25 ? "misting over" : "covered in drops"}`; }, keeps: true, at: (s) => [IX, TEA - 4 - s.lift - 66], drag: (p) => TEA - 4 - 66 - p[1] }],
  draw(g, s, env) {
    const { look, view: v } = env, t = env.t, T = env.hands ? chill(s.lift) : s.T, wet = wetness(T, s.dew), near = v[2] - v[0] < 130;
    if (s.web > 0) garden(g, look, s.web);
    // the table and all that stands on it sinks off the page once the garden has come
    const sink = 330 * phase(s.web, 0.5, 0.97); if (s.web < 0.98) g.with({ at: [0, sink] }, () => table(g, look, [v[0], v[1] - sink, v[2], v[3] - sink]));
    if (v[0] > 330) return;
    if (s.haze > 0) specks(g, look, s, t, v);
    g.with({ at: [0, sink] }, () => glass(g, look, s, T, wet, near));
    if (s.cut > 0) wall(g, look, s, T, t, v);
  },
  notes: {
    answer: "It comes out of the air. Air always carries some water as single molecules too small to see. They land on the glass and shake loose again. When the glass is colder than the dew point, they land faster than they leave, so water piles up into drops.",
    meet: [["A cold can", "The water that lands gives up heat as it settles. A film a tenth of a millimeter thick warms a can of drink by about 5°C (9°F)."], ["Glasses in winter", "Walk indoors from the cold and your lenses are below the dew point of the room. They fog until they warm up."], ["Sticky days", "Above a dew point of about 18°C (65°F) most people feel sticky, because the air is so full of water that sweat is slow to dry."], ["Air conditioners", "Their cold coils sit below the dew point, so they pull water out of the room. That is what drips from a window unit or runs out of the drain pipe."]],
    number: ["1 in 80", "About how many of the molecules in the air of a mild room are water. On a hot, damp day it can be 1 in 30."],
    wrong: ["The water seeps out through the glass.", "Glass does not let water through. The drops come from the air around it, which is why a glass of iced tea sweats clear water."],
    about: { name: "Dew point", wiki: "https://en.wikipedia.org/wiki/Dew_point" }, see: ["weather/cloud", "chemistry/hydrogen-bond", "chemistry/pressure-and-boiling", "plants/leaf-veins"],
  },
};

const teas = (look) => { const tea = mix(look.sun, look.soil, 0.62); return { tea, dark: mix(shade(look.soil, -0.35), tea, 0.35), light: mix(look.sun, tea, 0.35) }; };
/** A cream-painted table: its top and its front edge. */
function table(g, look, v) {
  const top = mix(look.cloud, look.paper, 0.35), a = v[0] - 5, b = 1400, e = look.edge; if (v[3] < -30) return;
  g.poly([[a, -30], [b - 16, -30], [b, 34], [a, 34]], { fill: g.linear([0, -30], [0, 34], [[0, shade(top, -0.1)], [1, shade(top, 0.25)]]), stroke: e, width: 1.2 });
  g.line([[-15, -0.25], [6, 0.02], [20, 0.2]].map(([y]) => [[a, y], [b - 16 + ((y + 30) / 64) * 16, y]]), { stroke: shade(top, -0.4), width: 0.9 });
  g.line(range(46, (i) => { const x = -260 + hash(i, 61) * 900, y = -28 + hash(i, 62) * 60; return [[x, y], [x + 8 + 30 * hash(i, 63), y + 0.2]]; }), { stroke: shade(top, -0.22), width: 0.7, alpha: 0.5 });
  g.rect(a, 34, b - a, 15, { fill: g.linear([0, 34], [0, 49], [[0, shade(top, -0.08)], [1, shade(top, -0.3)]]), stroke: e, width: 1.2 });
}
/** The water in the air, as specks. How many is in step with the vapor pressure at the dew point. */
function specks(g, look, s, t, v) {
  const n = 11 * fullAt(s.dew), c = mix(look.sea, look.cold, 0.4); g.with({ alpha: s.haze }, () => { for (let i = 0; i < n; i++) { const x = -330 + mod(hash(i, 51) * 700 + t * (2 + 3 * hash(i, 53)), 700), y = -420 + mod(hash(i, 52) * 400 + t * spread(i, 54) * 3, 400), k = clamp(n - i); if (y > -34) continue; if (!g.env.tall && (x - v[0]) / (v[2] - v[0]) > 0.63 && Math.abs((y - v[1]) / (v[3] - v[1]) - 0.5) < 0.1) continue; g.circle([x, y], (1.05 + 0.45 * hash(i, 55)) * k, { fill: c, alpha: 0.8 }); } });
}
const half = (r, y, a = Math.PI, b = 0, n = 33) => range(n, (i) => { const q = lerp(a, b, i / (n - 1)); return [r * Math.cos(q), y + r * SQ * Math.sin(q)]; });
const tub = (y0, y1, inset = 0) => [[-R(y0) + inset, y0], ...half(R(y1) - inset, y1), [R(y0) - inset, y0]];
function glass(g, look, s, T, wet, near) {
  const { tea, dark, light } = teas(look), rim = look.edge, W = 2.6, pale = shade(look.cloud, 0.5), body = tub(TEA, -12, W), top = TEA - 4 - s.lift;
  // its shadow, with the light that came through the tea lying inside it
  g.shadow([34, 5], 74, 13, 0.5).shadow([0, 3], 38, 7, 0.55); g.ellipse([58, 6], 38, 6.4, { fill: g.radial([52, 6], 40, [[0, alpha(shade(look.sun, 0.15), 0.85)], [0.55, alpha(light, 0.5)], [1, alpha(light, 0)]]) });
  const pud = smooth(part(wet, 0.7, 1)); if (pud > 0) g.ellipse([0, 1.4], 33 + 12 * pud, 5 + 3.6 * pud, { fill: alpha(mix(look.sea, look.cloud, 0.62), 0.75), stroke: mix(rim, look.sea, 0.4), width: 1 }).line(half(33 + 10.4 * pud, 1.4, 2.6, 1.5).map(([x, y]) => [x, 1.4 + (y - 1.4) * 1.18]), { stroke: pale, width: 1.6, alpha: 0.9 });
  g.poly([...half(R(TOP), TOP, Math.PI, TAU), ...tub(TOP, 0).reverse()], { fill: alpha(mix(look.ground, look.cloud, 0.55), 0.42) });
  g.line(half(R(TOP), TOP, Math.PI, TAU), { stroke: rim, width: 1.1 });
  // the thick foot of the glass
  g.poly([...half(R(-12) - W, -12), ...half(R(0), 0, 0, Math.PI)], { fill: g.linear([-33, 0], [33, 0], [[0, mix(look.storm, look.cloud, 0.35)], [0.16, pale], [0.3, light], [0.55, mix(look.cloud, light, 0.4)], [0.8, tea], [0.93, pale], [1, look.storm]]) });
  // the tea and what stands in it
  g.poly(body, { fill: g.linear([-36, 0], [36, 0], [[0, dark], [0.1, tea], [0.3, light], [0.55, tea], [0.86, mix(tea, dark, 0.6)], [0.95, light], [1, dark]]) }).poly(body, { fill: g.linear([0, TEA], [0, -12], [[0, alpha(look.sun, 0.2)], [1, alpha(dark, 0.42)]]) });
  g.with({ clip: body }, () => { rod(g, look, T, tea); ice(g, look, top, tea, 0.52); });
  const rs = R(TEA) - W; g.ellipse([0, TEA], rs, rs * SQ, { fill: g.linear([-rs, 0], [rs, 0], [[0, mix(tea, dark, 0.3)], [0.35, mix(light, look.cloud, 0.32)], [1, tea]]), stroke: mix(rim, dark, 0.4), width: 1 });
  const above = [[-90, -420], [90, -420], [90, TEA], ...half(rs, TEA, 0, Math.PI).map(([x, y]) => [x, TEA + (y - TEA) * 0.35]), [-90, TEA]];
  g.with({ clip: above }, () => { rod(g, look, T); ice(g, look, top, tea, 0); }); pick(g, look, top - s.pick * 330);
  g.line(half(rs, TEA), { stroke: mix(light, look.cloud, 0.55), width: 1.8 }); 
  // cold glass: first a mist, then drops, then drops so heavy that they run
  const mist = smooth(clamp(wet * 32)) * (1 - 0.6 * wet), band = [...half(R(TEA), TEA), ...half(R(0), 0, 0, Math.PI)]; if (mist > 0) g.poly(band, { fill: g.linear([0, TEA], [0, 0], [[0, alpha(look.cloud, 0)], [0.09, alpha(look.cloud, 0.46 * mist)], [0.8, alpha(look.cloud, 0.36 * mist)], [1, alpha(look.cloud, 0.1 * mist)]]) });
  if (wet > 0 && s.cut < 0.99) g.with({ alpha: 1 - phase(s.cut, 0.55, 0.99) }, () => beads(g, look, wet, tea, near));
  // the walls, the front of the rim and two long reflections
  for (const k of [-1, 1]) g.poly([[k * R(TOP), TOP], [k * (R(TOP) - W), TOP], [k * (R(-12) - W), -12], [k * R(0), 0]], { fill: alpha(mix(look.cloud, look.storm, k < 0 ? 0.15 : 0.45), 0.5) }).line([[k * (R(TOP) - W), TOP + 1], [k * (R(-12) - W), -12]], { stroke: rim, width: 0.8, alpha: 0.6 }).line([[k * R(TOP), TOP], [k * R(0), 0]], { stroke: rim, width: 1.5 });
  g.line(half(R(0), 0), { stroke: rim, width: 1.6 }).line(half(R(-12) - W, -12), { stroke: rim, width: 0.8, alpha: 0.55 });
  const streak = (a0, a1, y0, y1, o) => g.poly([on(a0, y0), on(a1, y0), on(a1, y1), on(a0, y1)], { fill: g.linear([0, y0], [0, y1], [[0, alpha(pale, 0.75 * o)], [1, alpha(pale, 0.12 * o)]]) }); streak(-0.98, -0.8, -145, -20, 0.75); streak(-0.74, -0.7, -145, -40, 0.7); streak(1.12, 1.2, -140, -16, 0.6);
  g.line(half(R(TOP) - 0.9, TOP), { stroke: rim, thick: 2.1 + 2 * g.px }).line(half(R(TOP) - 0.9, TOP), { stroke: mix(look.cloud, look.ground, 0.25), thick: 2.1 }).line(half(R(TOP) - 0.9, TOP, 2.7, 1.7), { stroke: shade(look.cloud, 0.8), thick: 1.1 });
  lemon(g, look, [41, -157], 20);
}
/** A lab thermometer leaning on the rim, with a paper tag tied to its end. */
function rod(g, look, T, under) {
  const a = [15, -17], b = [-59, -206], u = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), hot = warm(look), c = under ? mix(look.cloud, under, 0.42) : look.cloud;
  g.with({ at: a, rot: u }, () => {
    g.line([[0, 0], [L, 0]], { stroke: look.edge, thick: 5 + 2 * g.px, cap: "round" }).line([[0, 0], [L, 0]], { stroke: mix(c, look.ground, 0.25), thick: 5, cap: "round" }).line([[4, -1.5], [L, -1.5]], { stroke: shade(c, 0.6), thick: 0.9 });
    g.line(range(46, (i) => [[22 + i * 3.6, 0.6], [22 + i * 3.6, i % 5 ? 1.7 : 2.4]]), { stroke: look.edge, width: 0.8 });
    g.line([[0, 0], [22 + (T + 5) * 3.6, 0]], { stroke: hot, thick: 1.5, cap: "butt" }).line([[-0.5, 0], [6, 0]], { stroke: hot, thick: 3.6, cap: "round" });
  });
  if (!under) tag(g, look, { at: b, size: 46, T, swing: 0.1 });
}
/** One block of clear ice. It floats with a twelfth of its height above the tea. */
function ice(g, look, top, tea, under) {
  const w = 34, h = 58, d = 9, x = IX - 21, c = (k) => mix(mix(look.ground, look.cloud, k), tea, under), e = mix(look.edge, look.storm, 0.4), al = 0.8;
  g.with({ at: [IX, top], rot: 0.05 }, () => g.with({ at: [-IX, 0] }, () => {
    const F = [[x, 3], [x + w, 3], [x + w, h], [x, h]], S = [[x + w, 3], [x + w + d, -2], [x + w + d, h - 6], [x + w, h]], U = [[x, 3], [x + d, -2], [x + w + d, -2], [x + w, 3]];
    g.poly(F, { fill: g.linear([x, 0], [x + w, h], [[0, alpha(shade(c(0.95), 0.4), al)], [0.5, alpha(c(0.5), al * 0.7)], [1, alpha(c(0.75), al)]]) }).poly(S, { fill: alpha(shade(c(0.3), -0.14), al) }).poly(U, { fill: alpha(shade(c(1), 0.6), 0.92) });
    for (let i = 0; i < 9; i++) { const y = 14 + i * 4.2, q = 2 + 5 * Math.sin((i / 8) * Math.PI); g.ellipse([x + w * 0.5 + spread(i, 8) * 3, y], q, 3.4, { fill: shade(look.cloud, 0.4), alpha: 0.2 }); }
    g.line([[[x + 5, 12], [x + 11, 20], [x + 9, 31]], [[x + w - 5, h - 8], [x + w - 12, h - 17], [x + w - 10, h - 24]], [[x + 11, 20], [x + 17, 22]]], { stroke: shade(look.cloud, 0.7), width: 1.2, alpha: 0.8 });
    g.poly([F, S, U], { stroke: e, width: 1.1, alpha: 0.85 }).line([[x + 1.4, h - 3], [x + 1.4, 5], [x + w - 2, 5]], { stroke: shade(look.cloud, 0.8), width: 1.8, alpha: 0.85 });
  }));
}
/** An ice pick: steel spike, brass collar, turned handle. */
function pick(g, look, y) {
  if (y < -480) return; const steel = mix(look.storm, look.cloud, 0.45), e = look.edge, x = IX, y0 = y - 36;
  g.poly([[x - 0.4, y + 3], [x - 1.7, y0], [x + 1.7, y0], [x + 0.4, y + 3]], { fill: g.linear([x - 1.6, 0], [x + 1.6, 0], [[0, shade(steel, 0.6)], [0.45, steel], [1, shade(steel, -0.45)]]), stroke: e, width: 1 });
  const P = [[2.6, 0], [3.1, -2], [3.1, -7], [4.2, -9], [6.2, -18], [7, -30], [6.6, -42], [5, -52], [5.6, -56], [4.4, -61], [0, -62.5]], S = [...P.map(([r, k]) => [x - r, y0 + k]), ...[...P].reverse().map(([r, k]) => [x + r, y0 + k])], wood = look.soil;
  g.poly(S, { fill: g.linear([x - 7, 0], [x + 7, 0], [[0, shade(wood, 0.12)], [0.28, shade(wood, 0.42)], [0.6, wood], [1, shade(wood, -0.42)]]), stroke: e, width: 1.4 }).rect(x - 3.1, y0 - 7, 6.2, 5, { fill: g.linear([x - 3, 0], [x + 3, 0], [[0, look.sun], [0.3, shade(look.sun, 0.6)], [1, mix(look.sun, look.soil, 0.8)]]), stroke: e, width: 1 });
  g.line([-14, -16.5, -50].map((k) => range(9, (i) => { const u = i / 4 - 1, r = k < -40 ? 5.2 : 5.3; return [x + u * r, y0 + k + 0.9 * Math.sqrt(1 - u * u)]; })), { stroke: shade(wood, -0.5), width: 1, alpha: 0.8 });
}
/** A lemon wheel on the rim: ten wedges, pith and peel. */
function lemon(g, look, at, r) {
  const y = look.sun, e = look.edge, pith = shade(look.paper, 0.45); g.with({ at, rot: 0.24 }, () => {
    g.circle([1.6, 0.8], r, { fill: mix(y, look.soil, 0.45), stroke: e, width: 1.4 }).circle([0, 0], r, { fill: g.linear([-r, -r], [r, r], [[0, shade(y, 0.25)], [1, shade(y, -0.08)]]), stroke: e, width: 1.2 }).circle([0, 0], r * 0.9, { fill: pith });
    for (let i = 0; i < 10; i++) { const m = (i + 0.5) * (TAU / 10), k = TAU / 20 - 0.05, S = [polar(r * 0.1, m), polar(r * 0.74, m - k), polar(r * 0.82, m - k * 0.72), polar(r * 0.835, m), polar(r * 0.82, m + k * 0.72), polar(r * 0.74, m + k)]; g.poly(S, { fill: g.radial([0, 0], r * 0.84, [[0, shade(y, 0.5)], [1, shade(y, 0.12)]]), stroke: mix(y, look.soil, 0.35), width: 0.8, join: "round" }).line(range(3, (j) => [polar(r * (0.3 + 0.1 * j), m + (j - 1) * k * 0.55), polar(r * 0.72, m + (j - 1) * k * 0.62)]), { stroke: shade(y, 0.7), width: 1, alpha: 0.75 }); }
    g.poly([[-1, r + 1], [1, r + 1], [0.7, r * 0.12], [-0.7, r * 0.12]], { fill: mix(look.ground, look.edge, 0.55) });
  });
}
function beads(g, look, wet, tea, near) {
  const pale = shade(look.cloud, 0.7), runs = TRACKS.map(([a, y0, y1, r], i) => ({ a, y0, r, y: lerp(y0, y1, phase(wet, 0.7 + i * 0.05, 0.86 + i * 0.045)) })), dk = mix(look.edge, look.sea, 0.55), mid = mix(look.sea, look.ground, 0.62);
  for (const q of runs) if (q.y > q.y0 + 1) g.line([on(q.a, q.y0), on(q.a, q.y)], { stroke: g.linear(on(q.a, q.y0), on(q.a, q.y), [[0, alpha(shade(tea, 0.12), 0)], [0.5, alpha(shade(tea, 0.12), 0.3)], [1, alpha(shade(tea, 0.12), 0.5)]]), thick: q.r * 1.5 * Math.cos(q.a), cap: "butt" });
  const one = (a, y, r, k = 1) => { const c = on(a, y), rx = r * Math.max(0.36, Math.cos(a)), ry = r * k, big = r / g.px > 5; if (r / g.px < 0.5) return;
    g.ellipse(c, rx, ry, big ? { fill: g.radial(c, r * 1.25, [[0, alpha(dk, 0.66)], [0.4, alpha(mid, 0.66)], [0.78, alpha(mix(mid, pale, 0.72), 0.86)], [1, alpha(pale, 0.97)]], [c[0] - rx * 0.4, c[1] - ry * 0.5]), stroke: alpha(look.edge, 0.75), width: near ? 1.2 : 0.8 } : { fill: alpha(mix(mid, pale, 0.45), 0.8), stroke: alpha(look.edge, 0.55), width: 0.7 });
    g.ellipse([c[0] - rx * 0.36, c[1] - ry * 0.42], rx * 0.2, ry * 0.17, { fill: pale, alpha: 0.95 }); if (big) g.arc([c[0], c[1]], Math.min(rx, ry) * 0.74, 0.35, 1.35, { stroke: pale, width: Math.max(1, (r / g.px) * 0.11), alpha: 0.85 }); };
  for (const b of BEADS) { let k = clamp(wet * 1.35 - b.s * 0.35) ** 0.6; for (const q of runs) if (Math.abs(b.a - q.a) * 36 < q.r + b.r * 0.6 && b.y > q.y0 - 2) k *= clamp((b.y - q.y) / 5); if (k > 0.02) one(b.a, b.y, b.r * k); }
  for (const q of runs) one(q.a, q.y, q.r * clamp(wet * 1.6) ** 0.6, 1.18);
}

// ---- The edge of the glass, enlarged until single molecules show
/** One water molecule: an oxygen and two hydrogens, 104.5 degrees apart. */
function water(g, look, at, r, turn, o = 1) {
  g.with({ at, rot: turn, alpha: o }, () => { const lx = -0.35 * Math.cos(turn) - 0.4 * Math.sin(turn), ly = 0.35 * Math.sin(turn) - 0.4 * Math.cos(turn), ball = (c, q, col) => g.circle(c, q, { fill: g.radial(c, q * 1.2, [[0, shade(col, 0.55)], [0.55, col], [1, shade(col, -0.35)]], [c[0] + q * lx, c[1] + q * ly]), stroke: look.edge, width: 1.1 }); for (const k of [-1, 1]) ball(polar(r * 0.98, k * 0.912), r * 0.6, look.cloud); ball([0, 0], r, look.sea); });
}
const AIR = 1360, WS = 3701, YC = -70.4, HIGH = 4.2, DEEP = 3.8, SEATS = (() => { const out = []; for (let j = 0; j < 6; j++) for (let i = -6; i <= 6; i++) { const y = (i + (j % 2) * 0.5) * 0.78 + spread(i * 9 + j, 21) * 0.1, d = 0.42 + j * 0.66; if (d < DEEP * Math.sqrt(Math.max(0, 1 - (y / HIGH) ** 2)) + 0.1) out.push({ y, d, j, h: hash(i * 7 + j, 22) }); } return out.map((q) => ({ ...q, o: (q.j + q.h) / 6 })); })();
function wall(g, look, s, T, t, v) {
  const { tea, dark, light } = teas(look), E = (y) => -R(y), y0 = v[1] - 2, y1 = v[3] + 2, pane = mix(look.cloud, look.ground, 0.5), c = clamp((T - 4) / 18), k = smooth(part(s.cut, 0.4, 1));
  g.with({ alpha: k }, () => {
    g.poly([[E(y0) + 2.8, y0], [E(y0) + 160, y0], [E(y1) + 160, y1], [E(y1) + 2.8, y1]], { fill: g.linear([-34, 0], [-20, 0], [[0, tea], [1, light]]) });
    const P = [[E(y0), y0], [E(y0) + 2.8, y0], [E(y1) + 2.8, y1], [E(y1), y1]]; g.poly(P, { fill: mix(mix(pane, look.cold, 0.34), mix(pane, look.sun, 0.42), c) }).hatch(P, { gap: 0.62, slope: 1, stroke: look.edge, width: 0.8, alpha: 0.3 }).line([P[0], P[3]], { stroke: look.edge, width: 1.8 }).line([P[1], P[2]], { stroke: look.edge, width: 1.3 });
  });
  const tiny = clamp((0.12 - g.px) / 0.04), said = s.fly * clamp((0.042 - g.px) / 0.014); // molecules and their arrows shrink away as the reader backs off
  if (said > 0) g.label(`Glass\n${Math.round(T)}°C`, [E(YC) + 1.4, YC + 2.6], { size: 20, alpha: said, serif: true });
  // air: pairs of nitrogen or oxygen, and one water in eighty. The crowd comes in from the left and bounces off the glass. The far ones are smaller and paler
  if (s.airy > 0 && tiny > 0) { const X0 = -104, ink = mix(look.edge, look.ground, 0.4), wet = []; for (let i = 0; i < AIR; i++) {
    const w = i % 80 === 7, y = -101 + mod(hash(i, w ? WS : 31) * 62 + t * spread(i, 33) * 2.4, 62), span = E(y) - 0.9 - X0, q = mod(hash(i, w ? WS + 1 : 32) * 2 * span + t * (1.2 + 1.8 * hash(i, 34)), 2 * span), late = 0.4 * hash(i, 37), x = X0 + (q < span ? q : 2 * span - q) - 84 * (1 - phase(s.airy, late, late + 0.6)), n = hash(i, 35) * TAU + t * spread(i, 36);
    if (x < v[0] - 1 || y < v[1] - 1 || y > v[3] + 1) continue; if (w) { wet.push([x, y, n]); continue; }
    const f = i / AIR, r = lerp(0.25, 0.41, f), c = mix(look.ground, look.cloud, lerp(0.42, 0.92, f)), d = polar(r * 0.6, n), k = d[1] > 0 ? -1 : 1, line = mix(ink, look.ground, 0.55 * (1 - f));
    for (const e of [k, -k]) g.circle([x + d[0] * e, y + d[1] * e], r, { fill: e === k ? c : shade(c, -0.07), stroke: line, width: 0.9, alpha: tiny }); g.circle([x + d[0] * k - r * 0.3, y + d[1] * k - r * 0.34], r * 0.26, { fill: shade(look.cloud, 0.7), alpha: 0.75 * tiny * f });
  } for (const [x, y, n] of wet) water(g, look, [x, y], 0.62, n, tiny); }
  if (s.fly <= 0 || tiny <= 0) return;
  const come = -26 * (1 - phase(s.fly, 0, 1)) * (1 - clamp(s.film * 4)), near = (x, y) => (g.env.tall ? 1 : smooth(clamp((x - E(y) + 10.2) / 1.8))), seen = tiny * clamp(s.fly * 6); // the water comes in from the left as well
  // molecules land at a rate set by the air and leave at a rate set by the glass
  const lands = fullAt(s.dew), leaves = Math.min(1, fullAt(T) / lands), depth = (y) => DEEP * s.film * Math.sqrt(Math.max(0, 1 - ((y - YC) / HIGH) ** 2));
  if (s.film > 0) g.with({ at: [come, 0], alpha: seen }, () => g.poly([...range(41, (i) => { const y = YC + lerp(-HIGH, HIGH, i / 40); return [E(y) - depth(y) - 0.42 * s.film * Math.sqrt(Math.max(0, 1 - ((y - YC) / HIGH) ** 2)) ** 0.5, y]; }), [E(YC + HIGH), YC + HIGH], [E(YC - HIGH), YC - HIGH]], { fill: alpha(mix(look.sea, look.ground, 0.4), 0.32) }));
  for (const q of SEATS) { const p = smooth(part(s.film, q.o * 0.84, q.o * 0.84 + 0.16)); if (p <= 0) continue; const y = YC + q.y, to = [E(y) - q.d, y], from = [E(y) - 16 - 5 * q.h, y + (q.h - 0.5) * 12], X = lerp(from[0], to[0], p); if (near(X, y) > 0.01) water(g, look, [come + X + 0.02 * Math.sin(t * 3 + q.h * 40), lerp(from[1], to[1], p) + 0.02 * Math.cos(t * 2.6 + q.h * 30)], 0.36, q.h * TAU + (1 - p) * 4, seen * clamp(p * 8) * near(X, y)); }
  const N = 12; for (let i = 0; i < N; i++) {
    const u = mod(t / 8 + i / N, 1), y = YC + spread(i, 41) * 3.4, x = E(y) - depth(y) - 0.42, a = [x - 9.6, y - 3.4 + 4.2 * hash(i, 42)], b = [x - 9.6, y + 4 * spread(i, 43)], go = clamp((leaves - (mod(i * 5, N) + 0.5) / N) * 8 + 0.5), wig = 0.03 * Math.sin(t * 9 + i * 2);
    const w0 = u < 0.38 ? [lerp(a[0], x, u / 0.38), lerp(a[1], y, u / 0.38)] : u < 0.55 ? [x, y + wig] : [lerp(x, b[0], ((u - 0.55) / 0.38) * go), lerp(y, b[1], ((u - 0.55) / 0.38) * go)], at = [w0[0] + come, w0[1]], o = seen * (u > 0.93 ? (1 - u) / 0.07 : 1) * near(w0[0], y), dir = u < 0.38 ? [w0[0] - a[0], w0[1] - a[1]] : u < 0.55 ? null : [x - b[0], y - b[1]];
    if (dir && (u < 0.38 || go > 0.5)) { const L = Math.hypot(...dir) || 1, tail = Math.min(2.6, L), e = u < 0.38 ? [at[0] - (dir[0] / L) * tail, at[1] - (dir[1] / L) * tail] : [at[0] + (dir[0] / L) * Math.min(2.6, x - w0[0]), at[1] + (dir[1] / L) * Math.min(2.6, x - w0[0])]; g.line([e, at], { stroke: g.linear(e, at, [[0, alpha(look.sea, 0)], [1, alpha(look.sea, 0.75)]]), thick: 0.3, alpha: o, cap: "butt" }); }
    water(g, look, at, 0.36, hash(i, 44) * TAU + t * (u < 0.38 || u > 0.55 ? spread(i, 45) * 1.5 : 0.1), o);
  }
  const L = 5.2, y2 = YC - 5.3, y3 = YC + 5.4, x2 = E(y2) - 0.5; g.arrow([x2 - L, y2], [x2, y2], { stroke: look.cold, thick: 0.26, alpha: said }).arrow([x2, y3], [x2 - L * leaves, y3], { stroke: look.cold, thick: 0.26, alpha: said });
  const tall = g.env.tall, tag = (name, x, y, len) => g.label(name, tall ? [x - len / 2, y - 0.55] : [x - len - 0.25, y], { size: 17, anchor: tall ? "middle" : "end", alpha: said }); tag("Landing", x2, y2, L); tag("Leaving", x2, y3, L * leaves);
}

// ---- A garden web at dawn
/** The garden comes in from the right, and stalks rise in front of it as the reader passes. */
function garden(g, look, k) {
  const go = 1 - phase(k, 0, 0.72); g.with({ at: [go * 330, 0] }, () => web(g, look, smooth(part(k, 0.45, 1))));
  for (const [i, [x, top, lean]] of [[96, -236, 16], [142, -300, -14], [176, -190, 20], [214, -330, 12], [252, -262, -18], [282, -210, 14]].entries()) stalk(g, look, x, top + 420 * (1 - phase(k, 0.02 + i * 0.035, 0.3 + i * 0.04)), lean, 4.6, i % 3 === 2 ? shade(look.grass, -0.12) : look.grass, true);
}
function stalk(g, look, x, top, lean, w, c, ear, back) {
  const e = look.edge, foot = top + 520, P = range(25, (i) => { const u = i / 24; return [x + lean * u * u, foot + (top - foot) * u]; });
  if (back) g.line(P, { stroke: c, thick: w }); else g.line(P, { stroke: e, thick: w + 2.4 * g.px }).line(P, { stroke: c, thick: w }).line(P.map(([a, b]) => [a - w * 0.24, b]), { stroke: shade(c, 0.35), thick: w * 0.24 });
  if (ear) for (let i = 0; i < 26; i++) { const u = i / 25, s = i % 2 ? 1 : -1, y = top - 8 + u * 58, q = x + lean * (1 - 0.2 * u) + s * 3.4; g.line([[q, y], [q + s * 11, y - 24]], { stroke: back ? c : mix(look.soil, look.sun, 0.4), width: 0.9 }); g.ellipse([q, y], 2.5, 5.6, { fill: back ? c : g.linear([q - 3, 0], [q + 3, 0], [[0, shade(look.sun, 0.35)], [1, mix(look.sun, look.soil, 0.5)]]), stroke: back ? undefined : e, width: 0.9 }, s * 0.36); }
}
const RAYS = range(26, (i) => (i / 26) * TAU + spread(i, 71) * 0.05), TURNS = 15, ringR = (a) => { const c = Math.cos(a), k = Math.sin(a); return 92 * (1 + 0.1 * k) / Math.hypot(c * 0.98, k * 1.0); };
const HUB = [WEB[0] - 4, WEB[1] - 10], spoke = (i, r) => [HUB[0] + Math.cos(RAYS[i % 26]) * r, HUB[1] + Math.sin(RAYS[i % 26]) * r];
const THREADS = range(TURNS * 26, (n) => { const i = n % 26, q = (m) => { const f = m / 26 / TURNS; return lerp(0.15, 0.97, f) * ringR(RAYS[m % 26]); }, a = spoke(i, q(n)), b = spoke(i + 1, q(n + 1)), L = Math.hypot(b[0] - a[0], b[1] - a[1]); return range(9, (k) => { const u = k / 8, sag = 0.34 * L * u * (1 - u); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + sag]; }); });
const DEW = THREADS.flatMap((p, n) => { const L = Math.hypot(p[8][0] - p[0][0], p[8][1] - p[0][1]), m = Math.max(1, Math.round(L / 4.3)); return range(m, (k) => { const u = ((k + 0.5) / m) * 8, j = Math.floor(u), f = u - j; return [lerp(p[j][0], p[j + 1][0], f), lerp(p[j][1], p[j + 1][1], f), 0.95 + 0.75 * hash(n * 7 + k, 72) ** 1.5 + (k === Math.floor(m / 2) && L > 11 ? 0.55 : 0)]; }); });
const ANCHORS = [[-128, -118], [-30, -150], [96, -132], [112, 30], [70, 150], [-112, 96]].map(([x, y]) => [WEB[0] + x, WEB[1] + y]);
function web(g, look, k) {
  const silk = shade(look.cloud, 0.5), e = look.edge, green = look.grass;
  const far = mix(look.ground, look.grass, 0.32); for (const [x, y, l] of [[-86, 40, 22], [-34, 66, -14], [44, 60, 18]]) stalk(g, look, WEB[0] + x, WEB[1] + y, l, 4, far, true, true);
  stalk(g, look, WEB[0] - 142, WEB[1] - 150, 12, 4.8, green, true); stalk(g, look, WEB[0] + 128, WEB[1] - 118, -18, 4.8, green, true);
  const F = ANCHORS.flatMap((a, i) => { const b = ANCHORS[(i + 1) % 6], m = [(a[0] + b[0]) / 2 + (HUB[0] - (a[0] + b[0]) / 2) * 0.16, (a[1] + b[1]) / 2 + (HUB[1] - (a[1] + b[1]) / 2) * 0.16]; return range(10, (j) => { const u = j / 10, w = (1 - u) ** 2, z = 2 * u * (1 - u), q = u * u; return [w * a[0] + z * m[0] + q * b[0], w * a[1] + z * m[1] + q * b[1]]; }); });
  const reach = (i) => { const n = RAYS[i], d = [Math.cos(n), Math.sin(n)]; let best = 160; for (let j = 0; j < F.length; j++) { const a = F[j], b = F[(j + 1) % F.length], ex = b[0] - a[0], ey = b[1] - a[1], D = d[0] * ey - d[1] * ex; if (Math.abs(D) < 1e-6) continue; const qx = a[0] - HUB[0], qy = a[1] - HUB[1], r = (qx * ey - qy * ex) / D, u = (qx * d[1] - qy * d[0]) / D; if (r > 0 && u >= 0 && u <= 1) best = Math.min(best, r); } return best; };
  const spokes = range(26, (i) => [HUB, spoke(i, reach(i))]), ties = ANCHORS.map((a, i) => [a, [a[0] + (a[0] - HUB[0]) * 0.1, a[1] + (a[1] - HUB[1]) * 0.1]]), all = [...spokes, [...F, F[0]], ...ties];
  g.line(all, { stroke: mix(e, look.ground, 0.15), width: 2.8 }).line(all, { stroke: silk, width: 1.5 }).line(THREADS, { stroke: mix(e, look.ground, 0.45), width: 1.7 }).line(THREADS, { stroke: silk, width: 0.9 });
  const strung = [...DEW, ...all.flatMap((l, n) => l.slice(1).flatMap((q, j) => { const p = l[j], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.floor(L / 6.5); return range(Math.max(m, 1), (i) => { const u = (i + 0.5) / Math.max(m, 1); return [lerp(p[0], q[0], u), lerp(p[1], q[1], u), 1.05 + 0.8 * hash(n * 31 + j * 5 + i, 73)]; }); }).filter(([x, y]) => Math.hypot(x - HUB[0], y - HUB[1]) > 92))];
  const c = g.ctx, lay = (col, f, dx, dy) => { c.beginPath(); for (const [x, y, r] of strung) { const q = r * k * f; c.moveTo(x + dx * r + q, y + dy * r); c.arc(x + dx * r, y + dy * r, q, 0, TAU); } c.fillStyle = col; c.fill(); };
  if (k > 0.01) { lay(mix(e, look.sea, 0.35), 1.28, 0, 0); lay(mix(look.sea, look.ground, 0.3), 1.0, 0, 0); lay(shade(look.cloud, 0.6), 0.74, 0.12, 0.24); lay(shade(look.cloud, 0.95), 0.32, -0.36, -0.4); }
  // the spider waits at the middle with its head down
  const [x, y] = HUB, b = mix(look.soil, look.night, 0.35); g.line([[-1, -0.62, -13, -15], [-1, -0.2, -15, -5], [-1, 0.4, -11, 9], [-1, 0.75, -7, 17]].flatMap(([, , a, d]) => [-1, 1].map((s) => [[x, y + 2.5], [x - s * a * 0.62, y + 2 + d * 0.32 - 3], [x - s * a, y + 2 + d]])), { stroke: b, thick: 1.05, cap: "round", join: "round" });
  g.ellipse([x, y - 4.4], 4.6, 6.2, { fill: g.radial([x, y - 4], 7, [[0, mix(look.soil, look.sun, 0.35)], [1, b]], [x - 2, y - 7]), stroke: e, width: 1.2 }).ellipse([x, y + 3.2], 2.7, 3.3, { fill: b, stroke: e, width: 1.1 }).line([[[x, y - 9], [x, y - 1]], [[x - 2.4, y - 6], [x + 2.4, y - 6]]], { stroke: shade(look.cloud, 0.3), width: 1.6, dash: [2, 1.6] });
}
