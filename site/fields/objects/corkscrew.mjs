import { TAU, clamp, hash, lerp, part, polar, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bottle, cast, cut, dropColor, rivet, round, roundStops, wire } from "./parts.mjs";

// The lip of the bottle is at y = 0. About 6.6 units to the millimeter: a cork 24 mm wide and 45 long, squeezed into a neck 18.5 wide.
// One number moves everything: how high the shaft stands. The gears roll on its rings, so the wings turn by that height divided by RP.
const RP = 84, TEETH = 12, PITCH = (TAU * RP) / TEETH, AXIS = 36, GX = AXIS + RP, GY = -340, WING = 520, RISE = 220, LOOP = 62, HIGH = (78 * Math.PI) / 180;
const SWELL = 71; // out of the glass a cork gets back most of its width, not all of it
const NECK = 61, FULL = 79, LONG = 300, WR = 27;
const state = (s) => { const up = RISE * (1 - s.screw) + RISE * s.lift, pop = 150 * s.pop; return { up, pop, turn: up / RP, cork: RISE * s.lift + pop, spin: (TAU * RISE * (1 - s.screw)) / LOOP }; };
const tip = (s, k = WING - 60) => { const q = state(s), a = -HIGH + q.turn; return [GX + k * Math.cos(a), GY - q.pop + k * Math.sin(a)]; };

export default {
  ask: "How does a corkscrew move a cork you cannot pull out by hand?",
  opening: { screw: 1, lift: 0, pop: 0, tool: 1, mate: 0, trail: 0 },
  frame: [-440, -800, 880, 1000], tall: [-420, -800, 840, 1060],
  title: { set: { screw: 0.88 }, frame: [-430, -870, 860, 960], tall: [-420, -820, 840, 1060], at: "bl", room: [0.3, 0, 1, 1] },
  beats: [
    { say: "A cork is wider than the neck it goes into. The glass squeezes it from every side, so it grips and will not move.", at: "r", set: { screw: 0, tool: 0, mate: 1 }, frame: [-390, -70, 510, 430], tall: [-370, -110, 500, 470] },
    { say: "Turn the handle, and the point winds down into the cork. Every loop follows it through the same narrow tunnel, so the cork stays whole.", at: "l", set: { screw: 0.62 }, frame: [-150, -150, 300, 440], tall: [-130, -190, 260, 440] },
    { say: "While the screw goes down, the two wings go up by themselves.", at: "r", set: { screw: 1 }, frame: [-430, -880, 860, 1050], tall: [-400, -880, 800, 1100] },
    { say: "Each wing ends in a gear, and its teeth sit between rings on the shaft. Rings are the same on every side, so the handle can turn and the gears still hold.", at: "l", set: { screw: 1, lift: 0.06 }, frame: [-235, -500, 470, 330], tall: [-215, -520, 430, 420] },
    { say: "Push the wings down. The gears lift the shaft, and the cork comes with it.", size: "l", at: "r", set: { lift: 0.56 }, room: [0, 0, 0.6, 1], frame: [-315, -790, 985, 1010], tall: [-330, -700, 660, 900] },
    { say: "The end of a wing travels six times as far as the cork. In return, the cork is pulled nearly six times as hard as you push.", at: "l", set: { lift: 0.8, trail: 1 }, frame: [-250, -905, 960, 1050], tall: [-130, -880, 800, 1000] },
    { say: "Out of the glass, the cork swells again, most of the way to its old width. That is why it is so hard to put back.", at: "r", set: { lift: 1 }, frame: [-310, -400, 690, 570], tall: [-140, -280, 280, 430] },
    { say: "A small tug frees the last bit. The screw held on, the long wings made your push stronger, and the cork had to slide.", at: "l", set: { lift: 1, pop: 1 }, frame: [-400, -735, 800, 1040], tall: [-360, -900, 720, 1240] },
  ],
  play: { say: "Push the wing all the way down. The cork is still a little way in, so finish with a tug.", at: "r", set: { lift: 0.3, pop: 0, trail: 0 }, frame: [-520, -880, 1180, 1140], tall: [-235, -900, 935, 1330] },
  handles: [{ key: "lift", min: 0, max: 1, label: "How far the wings are pushed down", value: (s) => { const q = state(s); return `The end of the wing has moved ${Math.round((WING * q.turn) / 66)} centimeters, the cork ${Math.round(q.cork / 6.6)} millimeters`; }, from: 9, at: (s) => tip(s), drag: (p, s) => { const q = state(s), a = Math.atan2(p[1] - GY + q.pop, Math.max(20, p[0] - GX)); return clamp(((a + HIGH) * RP) / RISE); } }],
  buttons: [{ name: "tug", label: "One last tug", says: "The cork is out of the bottle, still held by the screw.", from: 9, lasts: 1, set: { lift: 1, pop: 1 } }],
  draw(g, s0, env) {
    // the screw has to be wound out before the corkscrew can be lifted away
    const { look } = env, s = s0.tool < 1 ? { ...s0, screw: s0.screw * smooth(part(s0.tool, 0.45, 1)) } : s0, q = state(s), off = -q.pop - 1250 * (1 - smooth(part(s.tool, 0, 0.45)));
    if (s.mate > 0.01) g.with({ at: [-250 - 1200 * (1 - smooth(s.mate)), 0] }, () => { loose(g, look); if (!env.thumb) { g.dim([-FULL, 0], [FULL, 0], "24 mm", { off: -36, size: 16, above: true }); } });
    if (s.tool > 0) g.with({ at: [0, off] }, () => frame(g, look));
    bottle(g, look, { long: 1200, cast: [20, 26], on: "any" }); neck(g, look);
    plug(g, look, q, s); g.with({ clip: [[-300, off - 1500], [300, off - 1500], [300, 1300], [-300, 1300]] }, () => screw(g, look, q, s, off));
    glass(g, look);
    if (s.mate > 0.01 && !env.thumb) g.with({ alpha: part(s.mate, 0.7, 1) }, () => g.dim([-NECK, 0], [NECK, 0], "18.5 mm", { off: -36, size: 16, above: true }));
    if (s.trail > 0.01) trail(g, look, s, q);
    if (s.tool > 0) g.with({ at: [0, off] }, () => { rim(g, look); shaft(g, look, q); for (const k of [-1, 1]) wing(g, look, q, k); });
  },
  notes: {
    answer: "A corkscrew with wings holds the cork from inside and makes your push stronger. The screw winds into the cork. Each wing ends in a gear that grips rings on the shaft. Pushing a wing down turns its gear and lifts the shaft. The wings are long and the gears are small, so a long, easy push becomes a short, strong pull.",
    meet: [["A priest in England", "The Reverend Samuel Henshall was granted the first corkscrew patent in 1795."], ["Muskets", "The idea may come from the gun worm, a twisted wire for pulling a stuck bullet or charge out of a gun. It was in use by the 1630s."], ["A bar in Chicago", "Domenico Rosati came from Italy and tended bar in Chicago. In 1930 he was granted the first American patent for a corkscrew with wings."], ["The steering of a car", "Many steering wheels turn a small gear against a toothed bar. It is the same pair of parts, used to push the front wheels left and right."]],
    number: ["6×", "How much harder this corkscrew pulls than you push, if nothing rubs. Each wing is about six times as long as the distance from the middle of its gear to the rings."],
    wrong: ["The screw pulls the cork out.", "Here the screw only holds on to it. The two wings do the pulling, through the gears."],
    about: { name: "Corkscrew", wiki: "https://en.wikipedia.org/wiki/Corkscrew" }, see: ["mechanics/leverage", "mechanics/screw", "mechanics/gear-ratio"],
  },
};
const both = (h) => [...h, ...[...h].reverse().map(([x, y]) => [-x, y])];
const BORE = through([[NECK, 0], [NECK, 60], [NECK, 240], [70, 330], [114, 430], [152, 520], [160, 600], [160, 1180]], 5);
/** The bottle cut open down the middle, so that the cork can be seen. */
function neck(g, look) {
  const c = shade(look.mint, -0.62), inside = both(BORE);
  g.poly(inside, { fill: g.linear([-160, 0], [160, 0], [[0, shade(c, -0.35)], [0.5, shade(look.mint, -0.44)], [1, shade(look.mint, -0.3)]]) });
  g.with({ clip: inside }, () => g.rect(-200, 430, 400, 900, { fill: g.linear([0, 430], [0, 900], [[0, shade(look.plum, 0.06)], [1, shade(look.plum, -0.3)]]) }).ellipse([0, 430], 116, 9, { fill: shade(look.plum, 0.3), stroke: look.edge, width: 1 }));
  g.poly(inside, { stroke: look.edge, width: 1.1 });
}
/** Light on the two cut walls of glass. */
function glass(g, look) { g.line([[[-NECK - 4.5, 60], [-NECK - 4.5, 88]], [[-NECK - 5, 268], [-78, 340], [-122, 430]], [[NECK + 5, 268], [79, 345]]], { stroke: look.cream, width: 1.8, alpha: 0.65, cap: "round" }); }
const wide = (y) => lerp(NECK, SWELL, smooth(part(-y, 0, 46)));
const flecks = (g, look, w, k0) => { for (let i = 0; i < 70; i++) { const y = 10 + hash(i, 11) * (LONG - 20), u = hash(i, 12) * 2 - 1, r = 1.6 + 6 * hash(i, 13) ** 2; g.ellipse([u * (w(y) - 9), y], r, r * (0.35 + 0.5 * hash(i, 14)), { fill: shade(look.cork, -0.42), alpha: (0.3 + 0.5 * hash(i, 15)) * k0 }, hash(i, 16) * 3); } };
/** The cork in the neck, its front half cut away, with the tunnel the screw has made. It is squeezed below the lip and free above it. */
function plug(g, look, q, s) {
  const w = (y) => wide(y - q.cork), edge = [[w(0) - 8, 0], ...range(31, (i) => { const y = lerp(7, LONG - 7, i / 30); return [w(y), y]; }), [w(LONG) - 8, LONG]], body = both(edge);
  g.with({ at: [0, -q.cork] }, () => {
    g.poly(body, { fill: g.linear([-FULL, 0], [FULL, 0], [[0, shade(look.cork, 0.02)], [0.3, shade(look.cork, 0.3)], [1, shade(look.cork, -0.08)]]), stroke: look.edge, width: 1.4 });
    g.with({ clip: body }, () => { flecks(g, look, w, 1); g.line([edge, edge.map(([x, y]) => [-x, y])], { stroke: shade(look.cork, -0.35), thick: 9, alpha: 0.4 }); });
    const deep = RISE * s.screw; if (deep > 3) g.line(range(120, (i) => { const y = (deep * i) / 119; return [coilX(y) * 1, y]; }), { stroke: shade(look.cork, -0.58), thick: 21, cap: "round" });
  });
}
/** A cork that has never been in a bottle. */
function loose(g, look) {
  const body = [[-FULL + 7, 0], [FULL - 7, 0], [FULL, 9], [FULL, LONG - 9], [FULL - 7, LONG], [-FULL + 7, LONG], [-FULL, LONG - 9], [-FULL, 9]];
  cast(g, look, [body], { by: [20, 26] }); g.poly(body, { fill: g.linear([-FULL, 0], [FULL, 0], roundStops(look.cork)), stroke: look.edge, width: 1.5 }); flecks(g, look, () => FULL, 0.9);
  // stamped with a year, as corks are: the year of the first corkscrew patent
  const inkOn = shade(look.plum, -0.05); g.type("1795", [0, 150], 66, { rot: -Math.PI / 2, anchor: "middle", base: "middle", weight: 600, fill: inkOn, alpha: 0.82 }).line([[[-36, 62], [-36, 238]], [[36, 62], [36, 238]]], { stroke: inkOn, thick: 3, alpha: 0.75 });
}
/** The path of the wire, a right-handed screw. It is fixed in the cork, so each loop goes where the last one went. */
const coilX = (y) => -WR * Math.sin((TAU * y) / LOOP);
function screw(g, look, q, s, off) {
  // in the cork's own frame: from the foot of the shaft down to the point
  const top = -50 - RISE * (1 - s.screw) + (s.tool < 1 ? off + q.pop : 0), end = RISE * s.screw + (s.tool < 1 ? off + q.pop : 0), N = 220, pts = range(N + 1, (i) => { const y = lerp(top, end, i / N); return [coilX(y) * smooth(part(y, top, top + 26)), y]; }), front = (y) => Math.cos((TAU * y) / LOOP) > 0;
  const runs = []; pts.forEach((p, i) => { const f = front(p[1]); if (!runs.length || runs.at(-1).f !== f) { runs.at(-1)?.p.push(p); runs.push({ f, p: i ? pts.slice(Math.max(0, i - 2), i) : [] }); } runs.at(-1).p.push(p); });
  const last = 16, cutAt = pts[N - last][1];
  g.with({ at: [0, -q.cork] }, () => {
    const point = (dark) => { const p = pts.slice(N - last), n = p.map((a, i) => { const b = p[Math.min(last, i + 1)], c = p[Math.max(0, i - 1)], l = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1; return [-(b[1] - c[1]) / l, (b[0] - c[0]) / l]; }), e = (k) => p.map((a, i) => { const h = 7.5 * Math.sqrt(1 - i / last) * k; return [a[0] + n[i][0] * h, a[1] + n[i][1] * h]; }); g.poly([...e(1), ...e(-1).reverse()], { fill: shade(look.blue, dark ? -0.3 : 0.05), stroke: look.edge, width: 1.2 }); };
    for (const pass of [false, true]) { if (front(end) === pass) point(!pass); for (const r of runs) if (r.f === pass) { const p = r.p.filter((a) => a[1] <= cutAt + 0.6); if (p.length > 1) wire(g, look, p, { thick: 15, color: pass ? look.blue : shade(look.blue, -0.32) }); } }
  });
}
const OUT = [[108, 46], [108, -196], [128, -232], [192, -262], [216, -340], [196, -408], [128, -440], [74, -452], [74, -472]], INN = [[93, 46], [93, -190], [113, -220], [178, -250], [200, -340], [182, -396], [118, -426], [58, -438], [58, -472]];
/** The housing with its front taken off: the back wall, then the cut edge around it. */
function frame(g, look) {
  cast(g, look, [both(OUT)], { by: [20, 26], on: look.ground });
  g.poly(both(OUT), { fill: g.linear([-216, 0], [216, 0], [[0, shade(look.mint, -0.5)], [0.35, shade(look.mint, -0.34)], [1, shade(look.mint, -0.2)]]), stroke: look.edge, width: 1.3 });
  g.line([[-93, -196], [93, -196]], { stroke: shade(look.mint, -0.62), width: 1.2 });
}
function rim(g, look) {
  for (const k of [-1, 1]) for (const [a, b] of [[0, 3], [6, 8]]) { const m = (p) => [p[0] * k, p[1]]; cut(g, look, [...OUT.slice(a, b + 1).map(m), ...INN.slice(a, b + 1).reverse().map(m)], look.mint, { slope: k * 0.78 }); }
}
/** The shaft: a rod with rings around it, cut to fit the gears, and the handle on top. */
function shaft(g, look, { up, spin }) {
  const foot = -50 - up, stops = (r) => g.linear([-r, 0], [r, 0], roundStops(look.brass)), y0 = (k) => GY + k * PITCH - up;
  const hw = 86 * Math.abs(Math.cos(spin)) + 15 * Math.abs(Math.sin(spin)), hy = foot - 430;
  // the handle turns with the shaft, so it looks wide, then narrow
  const h = both(through([[0, hy - 70], [hw * 0.45, hy - 67], [hw * 0.86, hy - 54], [hw, hy - 34], [hw * 0.86, hy - 14], [hw * 0.4, hy - 2], [0, hy + 2]], 5));
  cast(g, look, [h, [[-24, hy], [24, hy], [24, foot - 330], [-24, foot - 330]]], { by: [20, 26], on: "any" });
  round(g, look, { x: -21, y: hy, w: 42, h: foot - 4 - hy, color: look.brass }); round(g, look, { x: -28, y: foot - 14, w: 56, h: 22, color: look.brass, r: 5 });
  for (let k = -1; k <= 5; k++) { const y = y0(k), t = [[AXIS + 14, 5.8], [AXIS - 15, 16.4]]; g.poly(both([[t[1][0], y - t[1][1]], [t[0][0], y - t[0][1]], [t[0][0], y + t[0][1]], [t[1][0], y + t[1][1]]]), { fill: stops(50), stroke: look.edge, width: 1.2 }); g.line([[[-50, y - 5.8], [50, y - 5.8]], [[-50, y + 5.8], [50, y + 5.8]]], { stroke: shade(look.brass, -0.5), width: 0.9 }); }
  g.rect(-21, hy, 42, 34, { fill: g.linear([0, hy], [0, hy + 34], [[0, alpha(look.edge, 0.6)], [1, alpha(look.edge, 0)]]) }); // the handle shades the top of the rod
  g.poly(h, { fill: g.linear([-hw, 0], [hw, 0], roundStops(look.plum)), stroke: look.edge, width: 1.5 }).line(range(13, (i) => { const u = lerp(-0.72, 0.1, i / 12); return [hw * u, hy - 60 + 26 * Math.max(0, -u - 0.3) ** 1.4]; }), { stroke: shade(look.plum, 0.5), width: 2, alpha: 0.8 });
}
const COG = range(TEETH, (j) => { const c = Math.PI + ((j + 0.5) * TAU) / TEETH, w = PITCH / RP; return [[RP - 17, -0.36], [RP - 15, -0.33], [RP, -0.245], [RP + 7, -0.185], [RP + 13, -0.12], [RP + 13, 0.12], [RP + 7, 0.185], [RP, 0.245], [RP - 15, 0.33], [RP - 17, 0.36]].map(([r, a]) => polar(r, c + a * w)); }).flat();
const ARM = through([[0, -34], [60, -30], [110, -27], [230, -17], [360, -20], [440, -32], [496, -31], [521, -14], [521, 14], [496, 31], [440, 32], [360, 20], [230, 17], [110, 27], [60, 30], [0, 34], [-24, 24], [-34, 0], [-24, -24]], 5, true);
const turned = (a) => ([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
/** A wing and its gear, one piece of steel turning on a pin. */
function wing(g, look, { turn }, k) {
  const spin = turned(turn), lie = turned(turn - HIGH), P = (f) => (p) => { const [x, y] = f(p); return [k * (GX + x), GY + y]; }, cog = COG.map(P(spin)), arm = ARM.map(P(lie)), hub = [k * GX, GY];
  g.with({ at: [3, 4] }, () => g.poly(cog, { fill: look.edge, alpha: 0.35 })); cast(g, look, [arm], { by: [20, 26], on: "any" });
  g.poly(cog, { fill: g.linear([hub[0] - 70, GY - 70], [hub[0] + 70, GY + 70], [[0, shade(look.steel, 0.4)], [0.5, look.steel], [1, shade(look.steel, -0.34)]]), stroke: look.edge, width: 1.4 }).circle(hub, RP - 26, { stroke: shade(look.steel, -0.4), width: 1 });
  // light comes from the upper left, whichever way the wing points
  const n = [P(lie)([0, 1]), P(lie)([0, -1])].map((p) => [p[0] - hub[0], p[1] - hub[1]]), sun = n[1][0] * -0.5 + n[1][1] * -0.86, far = P(lie)([200, -30]), near = P(lie)([200, 30]), tone = (c) => { const m = Math.abs(sun), a = shade(c, 0.45 * m + 0.05), b = shade(c, -0.34 * m), l = [[0, a], [0.45, c], [1, b]]; return g.linear(sun > 0 ? far : near, sun > 0 ? near : far, l); };
  g.poly(arm, { fill: tone(look.steel), stroke: look.edge, width: 1.5 });
  const end = ARM.filter(([x]) => x >= 398); g.poly([...ARM.filter(([x, y]) => x >= 398 && y < 0), ...ARM.filter(([x, y]) => x >= 398 && y >= 0)].map(P(lie)), { fill: tone(look.plum), stroke: look.edge, width: 1.4 });
  g.line([[110, 0], [372, 0]].map(P(lie)), { stroke: shade(look.steel, -0.42), thick: 7, cap: "round" }).line([[110, sun > 0 ? 2.6 : -2.6], [372, sun > 0 ? 2.6 : -2.6]].map(P(lie)), { stroke: shade(look.steel, 0.55), width: 1.4, cap: "round" });
  g.line([424, 438, 452, 466, 480].map((x) => [P(lie)([x, -17]), P(lie)([x, 17])]), { stroke: shade(look.plum, 0.32), width: 2, cap: "round" });
  rivet(g, look, hub, 19, look.brass);
}
/** How far the end of the wing has come, and how far the cork has: two lines, drawn to the same scale. */
function trail(g, look, s, q) {
  if (q.turn < 0.02) return; const o = { stroke: look.cream, thick: 11, cap: "round" }, x = 148;
  g.line(range(60, (i) => polar(WING, -HIGH + (q.turn * s.trail * i) / 59, [GX, GY])), o).line([[x, 0], [x, -q.cork * s.trail]], o);
}
