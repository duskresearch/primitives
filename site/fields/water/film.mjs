// The Water page: one drop, dyed red, from a spout above the roof down through a house and out under a boat.
// The house is one section drawing. The pipe hangs straight down x = 0, and everything else is placed from it.
import { P, add, along, clamp, cubic, dist, hash, lerp, length, part, phase, range, smooth, through, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { BOAT, bend, boat, bubbles, collar, drop, earth, floatValve, floor, hanging, jet, jetPath, offset, pan, pipe, pocket, pushes, rings, round, screw, smell, speedAt, splash, tap, tapMouth, tube, turned, vat, wall, water, wave } from "./parts.mjs";

// ---- Where things stand
const SPOUT = -122, R0 = 17, BALL = SPOUT + 2.3 * R0; // the mouth of the spout, and the drop hanging from it
const TANK = { at: [-80, 300], r: 175, h: 320, level: 268 }, TOP = TANK.at[1] - TANK.level, RISER = -218; // TOP: the water that feeds the whole house
const LEFT = [-190, -148], RIGHT = [790, 830], ROOF = 372, FLOORS = [606, 914, 1240], WASH = 1990;
const TAPS = FLOORS.map((y) => { const at = [0, y - 160], m = tapMouth(at), v = speedAt(at[1] - TOP), path = jetPath(m, v, y - 70); return { at, v, path, land: path.at(-1), floor: y }; }); // each jet leaves as fast as its depth allows
const MOUTH = [0, 1345], CIS = [[-78, 1366], [-78, 1582], [312, 1582], [312, 1366]], LOW = 1505, SHUT = 1388;
const BASIN = 600, BOWL = through([[482, 1700], [486, 1745], [530, 1778], [600, 1786], [670, 1778], [714, 1745], [718, 1700]], 8), WEIR = 1867.5;
const FEED = bend([[270, 1580], [270, 1634], [BASIN, 1634], [BASIN, 1700]], 30).slice(0, -1).concat([[BASIN, 1672]]), TRAP = bend([[BASIN, 1786], [BASIN, 1935], [500, 1935], [500, 1855], [390, 1855], [390, 2090], [20, 2090], [20, 2440]], 46);
const CREST = (length(TRAP.slice(0, TRAP.findIndex((p) => p[0] < 465 && p[1] < 1856))) + 8) / length(TRAP), SUMP = 2486, PIT = 2650, CANAL = 2245, BED = 2535, S = { at: [95, 2530], a: 0.52, long: 860, r: 74, core: 20, pitch: 128, wall: 13 }, co = Math.cos(S.a), si = Math.sin(S.a), low = (x) => S.at[1] - (x - S.at[0]) * Math.tan(S.a) + (S.r + S.wall + 12) / co;
const LIP = [S.at[0] + S.long * co + S.r * si, S.at[1] - S.long * si + S.r * co], OUT = jetPath([LIP[0], LIP[1] - 6], 118, CANAL, 1, 16), SHIP = [1830, CANAL], KEEL = CANAL + 88;

// ---- The drop's path, as pieces with a cost each. s.d is how much of it the drop has covered.
const PATH = {}; let END = 0;
const piece = (name, pts, w = 1) => { const a = END; END += length(pts) * w; PATH[name] = { a, b: END, pts }; };
const line = (u) => pocket(S.at, S, 0).world(u, S.r - 12);
piece("fall", [[0, BALL], [0, TOP]], 1.6); piece("sink", [[0, TOP], [0, 300]], 1.2); piece("main", [[0, 300], MOUTH], 0.55);
piece("tank", through([MOUTH, [17, 1358], [34, 1400], [52, 1462], [96, 1522], [180, 1540], [246, 1548], FEED[0]], 8), 0.9); piece("feed", FEED, 0.6); piece("bowl", [FEED.at(-1), TRAP[0]], 0.8);
piece("trap", TRAP.slice(0, 13), 1.1); piece("drain", TRAP.slice(12), 0.42); piece("pit", through([TRAP.at(-1), [22, SUMP + 18], [46, 2548], line(6)], 8), 0.6);
piece("screw", [line(6), line(S.long - 8)], 0.8); piece("pour", [line(S.long - 8), ...OUT], 1); piece("canal", through([OUT.at(-1), [980, CANAL + 80], [1140, 2390], [1480, 2404], [SHIP[0] + 18, KEEL + 80]], 10), 0.8);
const at = (name, u = 1) => lerp(PATH[name].a, PATH[name].b, u), ORDER = Object.values(PATH);
const where = (d) => { const p = ORDER.find((q) => d <= q.b) ?? ORDER.at(-1); return along(p.pts, clamp((d - p.a) / (p.b - p.a))).p; };
/** How many turns the screw has made. While the drop is inside, the two move together, so it stays in its pocket. */
const turns = (d) => (lerp(6, S.long - 8, (d - PATH.screw.a) / (PATH.screw.b - PATH.screw.a)) - 13) / S.pitch;

export default {
  flow: true, live: true, still: 6, cover: 0, thumb: 0,
  ask: "Water always tries to run down and level out. The pipes in a house make use of both.",
  opening: { d: 0, fill: 0, push: 0, trail: 0 },
  frame: [-58, -176, 116, 114], tall: [-32, -178, 64, 122],
  title: { room: [0, 0, 1, 1] },
  stops: [
    { stop: "Pressure", say: "Follow the red drop into a tank on the roof. The deeper the water, the harder it pushes, so the iron hoops crowd together near the bottom.", go: 0, set: { d: at("sink", 0.72), push: 1 }, frame: [-275, -70, 460, 400], tall: [-275, -130, 460, 520], at: "r" },
    { say: "The same water feeds a faucet on every floor. The lowest one has the most water above it, so it shoots the farthest.", set: { d: at("main", 0.84) }, frame: [-200, 368, 1040, 900], tall: [-60, 372, 860, 900], at: "l" },
    { stop: "Stopping", say: "Water comes in until the tank is full. The brass ball rides up on the water, and its arm pushes a plug into the pipe.", go: 1, set: { d: at("tank", 0.72), fill: 1 }, frame: [-110, 1280, 460, 330], tall: [-100, 1195, 430, 470], at: "r" },
    { say: "The drain bends, so a little water stays in it after every use. Smells from below can't get past that.", set: { d: at("trap", 0.74), fill: 1 }, frame: [340, 1690, 400, 330], tall: [362, 1690, 268, 330], at: "l" },
    { stop: "Lifting", say: "Down in the cellar the only way out is up. A screw turns inside a tube and carries the drop to the canal.", go: 2, set: { d: at("screw", 0.36), fill: 1 }, frame: [-60, 2030, 1010, 620], tall: [-20, 1950, 760, 740], at: "br" },
    { say: "Look at one turn of the screw. Its water is always sliding down to the lowest spot, and the turning keeps moving that spot uphill.", set: { d: at("screw", 0.6), fill: 1 }, frame: [430, 2126, 300, 230], tall: [480, 2170, 210, 260], at: "tl", room: [0, 0.16, 1, 1] },
    { stop: "Floating", say: "The boat pushes water aside, and the water pushes back. It pushes harder where it is deeper, so the push from below holds the boat up.", go: 3, set: { d: at("canal"), fill: 1 }, frame: [SHIP[0] - 316, 1960, 650, 520], tall: [SHIP[0] - 290, 1930, 620, 560], at: "tl", room: [0.38, 0.09, 1, 1] },
    { say: "Something had to push the water up to the roof. From there it found its own way down, until the screw gave it a second lift.", set: { d: at("canal"), fill: 1, trail: 1 }, frame: [-1000, -200, 4600, 2890], tall: [-290, -210, 2210, 2960], at: "tr", room: [0, 0.075, 1, 1] },
  ],
  draw(g, s, env) {
    const { look, view, t } = env, D = s.d, near = (y0, y1, x0 = -1e9, x1 = 1e9) => view[3] > y0 && view[1] < y1 && view[2] > x0 && view[0] < x1, on = (name) => clamp((D - PATH[name].a) / (PATH[name].b - PATH[name].a));
    const flow = 170;

    // ---- the ground the house stands in, and the canal beside it
    if (near(1940, 1e9)) {
      const [x0, , x1, y1] = view, deep = Math.max(y1, BED) + 40; if (s.trail > 0) town(g, look, x1, s.trail); canal(g, look, t, x1);
      earth(g, look, [[Math.min(x0, -400) - 20, WASH], [LEFT[0], WASH], [LEFT[0], PIT + 40], [LEFT[1], PIT], [205, PIT], [205, low(205)], [840, low(840)], [868, BED], [Math.max(x1, 900) + 20, BED], [Math.max(x1, 900) + 20, deep], [Math.min(x0, -400) - 20, deep]], { stones: 90 });
    }
    // ---- the pipe that brings the water up from the street, and the spout at its end
    if (near(-240, WASH + 100, -260)) { tube(g, look, [...bend([[RISER, WASH + 60], [RISER, -148], [0, -148], [0, -100]], 18, 40).slice(0, -1), [0, SPOUT - 4]], 25, look.brass); if (view[3] > 500) for (const y of [500, 900, 1300, 1700]) collar(g, look, [RISER, y], [0, 1], { r: 17, long: 20, color: look.iron }); }
    // ---- the house
    wall(g, look, [LEFT[0], ROOF, LEFT[1], PIT + 40]); wall(g, look, [RIGHT[0], ROOF, RIGHT[1], WASH + 38]); wall(g, look, [830, low(840) + 4, 868, BED + 60]);
    if (near(ROOF - 40, ROOF + 60)) { wall(g, look, [LEFT[0] - 26, ROOF, RIGHT[1] + 26, ROOF + 26]); }
    for (const y of [...FLOORS, WASH]) floor(g, look, LEFT[1], RIGHT[0], y);

    // ---- the tank on the roof
    if (near(-230, 420)) {
      const leg = (x) => { g.rect(x - 7, 322, 14, 50, { fill: round(g, [x - 7, 0], [x + 7, 0], look.iron), stroke: look.edge, width: 1.2 }); }; for (const x of [-230, -140, 70]) leg(x);
      g.line([[[-230, 366], [-140, 328]], [[-140, 366], [-230, 328]]], { stroke: look.edge, thick: 5 }).line([[[-230, 366], [-140, 328]], [[-140, 366], [-230, 328]]], { stroke: look.iron, thick: 3 });
      vat(g, look, TANK.at, { ...TANK, cut: [-0.25, 1], n: 10, t, part: "back" });
      const ring = part(D, PATH.fall.b, PATH.fall.b + 110); rings(g, look, [0, TOP], 88, ring, 0.12);
      if (D > PATH.fall.b + 60) { const u = (t * 0.42) % 1, y = SPOUT + 6 + 720 * (u * 0.62) ** 2, hit = SPOUT + 6 + 720 * 0.47 ** 2; if (y < TOP) g.circle([0, y], 5, { fill: shade(look.water, 0.3), stroke: look.edge, width: 1 }).circle([-1.6, y - 1.8], 1.3, { fill: look.foam }); else rings(g, look, [0, TOP], 60, (y - hit) / 150, 0.12); }
      vat(g, look, TANK.at, { ...TANK, cut: [-0.25, 1], n: 10, t, part: "front" });
      g.rect(-268, 305, 376, 17, { fill: g.linear([0, 305], [0, 322], [[0, shade(look.timber, 0.24)], [1, shade(look.timber, -0.2)]]), stroke: look.edge, width: 1.2 });
      // the push of the water on the wall, as long as the water is deep
      if (s.push > 0) for (let i = 1; i < 8; i++) { const h = i * 33, y = TOP + h; g.arrow([106, y], [106 + h * 0.4, y], { stroke: look.foam, thick: 4, alpha: part(s.push, 0.5 + i * 0.03, 0.7 + i * 0.03) }); }
    }
    // ---- the main, with a tap on every floor
    if (near(290, MOUTH[1] + 20)) {
      pipe(g, look, [[0, 296], [0, MOUTH[1]]], { from: TOP, over: 900, flow: flow * (1 - 0.94 * s.fill), t }); for (const y of [338, ROOF + 13, ...FLOORS.map((q) => q + 24)]) collar(g, look, [0, y]);
      for (const q of TAPS) if (near(q.at[1] - 60, q.floor + 20)) {
        const tub = [q.land[0] + 8, q.floor - 2]; vat(g, look, tub, { r: 64, h: 76, level: 70, n: 3, wall: 7, staves: 16, band: 5, t, bands: [12, 38, 62] });
        jet(g, look, q.path, { v: q.v, thick: 13, t, broken: 0.86 }); splash(g, look, [q.land[0], q.floor - 71], { size: 13 + q.v * 0.006, t: t + q.v }); tap(g, look, q.at);
      }
    }
    // ---- the tank that fills itself
    if (near(1280, 1690)) {
      const level = lerp(LOW, SHUT, s.fill); pan(g, look, CIS, { level, t }); if (s.fill < 0.98) bubbles(g, look, [-60, level + 12, 100, 1570], { t, n: 18, alpha: 0.9 * (1 - s.fill) });
      pipe(g, look, FEED, { from: level, flow: 60, t }); collar(g, look, [270, 1604]); turned(g, look, [[20, 0], [22, 2], [22, 12], [17, 16], [17, 22]], look.brass, { at: [BASIN, 1662] });
      floatValve(g, look, { at: MOUTH, level, shut: SHUT, t }); collar(g, look, [0, MOUTH[1] - 20], [0, 1], { r: 24, long: 14 });
    }
    // ---- the basin and its bend
    if (near(1660, 2500)) {
      const run = range(2, (i) => [BASIN, lerp(1686, 1752, i)]); pan(g, look, BOWL, { level: 1752, t, amp: 1 }); jet(g, look, run, { v: 150, thick: 15, t, broken: 2 }); splash(g, look, [BASIN, 1752], { size: 11, t, n: 9 });
      pipe(g, look, TRAP, { bore: 34, level: WEIR, from: WEIR, between: [0, CREST], t });
      const past = TRAP.slice(TRAP.findIndex((q) => q[0] < 465 && q[1] < 1856) - 1), film = offset(past, -14.5); g.line(film, { stroke: shade(look.water, 0.1), thick: 5, cap: "butt" }).line(film, { stroke: look.foam, thick: 1.4, alpha: 0.7, dash: [30, 22, 12, 34], dashAt: -t * 120 }); jet(g, look, range(2, (i) => [BASIN, lerp(1802, WEIR, i)]), { v: 170, thick: 13, t, broken: 2 }); jet(g, look, range(2, (i) => [34.5, lerp(2440, SUMP, i)]), { v: 160, thick: 5, t, broken: 2 });
      smell(g, look, past.slice(0, past.findIndex((q) => q[1] > 2070)).reverse(), { t, n: 4, size: 15 });
      collar(g, look, [BASIN, 1806], [0, 1], { r: 29 }); collar(g, look, [390, 1950], [0, 1], { r: 29 }); collar(g, look, [390, WASH + 20], [0, 1], { r: 29 });
    }
    // ---- the screw
    if (near(1980, PIT + 60, -400, 1000)) { wall(g, look, [LEFT[1], PIT, 228, PIT + 34]); g.poly([[205, low(205) + 2], [228, low(228) + 2], [228, PIT + 1], [205, PIT + 1]], { fill: shade(look.porcelain, -0.18), stroke: look.edge, width: 1.2 }); }
    if (near(1980, PIT, -400, 1000)) {
      const n = turns(D); g.with({ clip: [[LEFT[1], SUMP - 6], [205, SUMP - 6], [205, PIT], [LEFT[1], PIT]] }, () => water(g, look, [LEFT[1], SUMP, 205, PIT], { level: SUMP, t }));
      screw(g, look, S.at, { ...S, turn: n, t, pool: SUMP });
      jet(g, look, OUT, { v: 118, thick: 26, t, broken: 0.9 }); splash(g, look, [OUT.at(-1)[0], CANAL], { size: 20, t });
    }
    // ---- the boat
    if (near(1700, 2700, 1000)) {
      const bob = wave(SHIP[0], t, 2.4), tilt = 0.006 * Math.sin(t * 0.8); boat(g, look, [SHIP[0], CANAL + bob], { tilt, smoke: t }); water(g, look, [868, CANAL, Math.max(view[2], 1900), BED], { level: CANAL, t, amp: 3, alpha: 0.32 });
      pushes(g, look, BOAT.map(([x, y]) => [x + SHIP[0], y + CANAL + bob]), CANAL, { long: 0.62, gap: 44, thick: 4 });
    }
    // ---- the drop, and the red it leaves behind
    const px = g.px, r = Math.max(9.5, 8 * px); let d0 = 0;
    for (const q of ORDER) { if (q.a > D) break; const u = clamp((D - q.a) / (q.b - q.a)), pts = upto(q.pts, u); if (pts.length > 1) { const old = Math.exp(-(D - Math.min(D, q.b)) / 260) * 0.4; g.line(pts, { stroke: look.dye, width: 2.6, alpha: Math.max(old, s.trail * 0.95), cap: "round" }); } }
    const p = where(D), u = on("fall");
    if (u < 1 && near(-260, 100)) {
      hanging(g, look, p, lerp(R0, 9.5, smooth(u)), { free: 0.5 + 0.5 * part(u, 0, 0.16), mixed: part(u, 0.12, 0.9), age: 0.34 + 0.3 * (1 - Math.exp(-t / 16)), t });
    } else drop(g, look, p, r);
    if (near(-240, 320)) spout(g, look, u);
  },
};
/** The brass spout over the tank. What is left of the neck springs back into a small cap of water once the drop has gone. */
function spout(g, look, u) {
  if (u > 0.03) { const k = 6 + 5 * Math.exp(-u * 18) * Math.cos(u * 60); g.poly(range(25, (i) => { const a = (i / 24) * Math.PI; return [12 * Math.cos(a), SPOUT - 1 + k * Math.sin(a)]; }), { fill: g.linear([-8, SPOUT - 2], [8, SPOUT + 10], [[0, look.deep], [1, shade(look.water, 0.2)]]), stroke: mix(look.water, look.foam, 0.5), width: 1.2 }); }
  turned(g, look, [[12.5, 0], [14.6, 0.8], [15.4, 2.4], [15.4, 5.6], [14.6, 7.2], [13.4, 8]], look.brass, { at: [0, SPOUT - 8] });
}
function canal(g, look, t, x1) { water(g, look, [860, CANAL, Math.max(x1, 1900) + 20, BED + 10], { level: CANAL, t, amp: 3 }); }
/** The far side of the canal, a row of gabled houses, seen only when the camera is a long way back. */
function town(g, look, x1, a) {
  const tone = (k) => mix(look.ground, look.water, k); let x = 880;
  for (let i = 0; x < x1 + 60; i++) {
    const w = 190 + 90 * hash(i, 1), h = 470 + 330 * hash(i, 2), y = CANAL - h, m = x + w / 2, kind = Math.floor(hash(i, 3) * 3), gable = kind === 0 ? [[x, y], [m, y - w * 0.55], [x + w, y]] : kind === 1 ? range(5, (k) => k).flatMap((k) => [[x + k * w * 0.09, y - k * 26], [x + k * w * 0.09, y - (k + 1) * 26]]).concat(range(5, (k) => 4 - k).flatMap((k) => [[x + w - k * w * 0.09, y - (k + 1) * 26], [x + w - k * w * 0.09, y - k * 26]])) : cubic([x, y], [x + w * 0.3, y], [x + w * 0.18, y - 110], [x + w * 0.36, y - 120], 12).concat(cubic([x + w * 0.64, y - 120], [x + w * 0.82, y - 110], [x + w * 0.7, y], [x + w, y], 12));
    g.poly([[x, CANAL + 6], ...gable, [x + w, CANAL + 6]], { fill: tone(0.07 + 0.05 * hash(i, 4)), alpha: a });
    for (let f = 0; f * 105 < h - 130; f++) for (let c = 0; c < 3; c++) g.rect(x + w * (0.2 + c * 0.3) - 14, y + 34 + f * 105, 28, 52, { fill: hash(i * 31 + f * 7 + c, 9) > 0.86 ? alpha(look.brass, 0.75) : tone(0.03), alpha: a });
    x += w + 3;
  }
}
