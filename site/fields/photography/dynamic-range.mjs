// Six spots of one evening, each over its own well. The gold is what the light has knocked loose so far: too much spills over the rim, too little is lost among the camera's own mistakes.
// The photograph is 10 units to the millimeter. Every fill is true to scale: a well holds 50,000 electrons and one bead is 300 of them.
import { clamp, hash, lerp, phase, range, TAU } from "../../engine/math.mjs";
import { alpha, lab, mix, shade, unlab } from "../../engine/color.mjs";
import { colorAt, photo, print, shot } from "./parts.mjs";

// ---- The wells, seen from the side
const W = 60, IN = 44, TOP = 40, DEEP = 170, FLOOR = TOP + DEEP, BASE = 232, R = 3.5, ACROSS = 6, LAYER = 6.1, FULL = 50000, OFF = 3 /* by how many electrons a count is usually wrong */, HOLDS = Math.floor(DEEP / LAYER) * ACROSS, EACH = FULL / HOLDS;
const PY = -124, UNDER = 300; // the middle of the photograph, and how far down a phone's second row of wells hangs
const wellX = (k) => -150 + k * W, BRONZE = range(700, (i) => 0.16 + 0.3 * hash(i, 6));
// ---- The evening. A print squeezes the light of a scene, so it is stretched back out here. The lamp is 32 times brighter again.
const SPREAD = 5.7, SPOTS = [[-11, 0.6], [-7.2, 5.5], [-4.4, 9.5], [6, -6.2], [9, 4.2], [14.4, -10.2]];
const sceneOf = (L) => L ** SPREAD * 32 ** clamp((L - 0.905) / 0.015);
const amounts = new WeakMap();
/** How many electrons each spot frees when the exposure is plain. */
const electrons = (S) => { let v = amounts.get(S); if (!v) amounts.set(S, (v = SPOTS.map(([x, y]) => sceneOf(lab(colorAt(S, x, y))[0]) * FULL))); return v; };
/** What the camera makes of a color after `ev` doublings of the light: flat white past the rim, black where the count is no bigger than its own mistake. */
function expose(ev) {
  const seen = new Map(), low = OFF / FULL; return (c) => { let v = seen.get(c); if (v) return v; const [L, a, b] = lab(c), x = sceneOf(L) * 2 ** ev, y = Math.min(1, x) * clamp((x - low) / (low * 5)) ** 0.7, n = 0.975 * y ** (1 / SPREAD), k = (n / Math.max(L, 0.05)) * (x > 1 ? x ** -1.3 : 1) * (1 - 0.72 * phase(x, 0.42, 1.05)); seen.set(c, (v = unlab([n, a * k, b * k]))); return v; };
}
const SKY = 0.403, gripY = (ev) => { const f = SKY * 2 ** ev; return f >= 1 ? TOP - Math.log2(f) * 15 : ev > -2 ? FLOOR - f * DEEP : FLOOR - 17.1 * clamp((ev + 7) / 5); };
const said = (n) => (n >= 1000 ? Math.round(n / 100) * 100 : Math.round(n)).toString().replace(/(\d)(?=(\d{3})+$)/g, "$1,");

const ALL = [-190, -256, 380, 536], ALLTALL = [-190, -264, 380, 560];
export default {
  ask: "Why does a camera turn a bright sky white, or a dark corner black, when your eyes see both?",
  live: true, still: 2.35,
  opening: { ev: 0, stairs: 0, sky: 0, one: 0 },
  frame: [-190, -150, 380, 430], tall: [-190, -150, 380, 430],
  title: { set: { ev: 4 }, frame: [-186, -210, 372, 486], tall: [-186, -190, 372, 460], room: [0.575, 0, 0.985, 0.95], at: "bl" },
  beats: [
    { say: "Light knocks electrons loose, and they pile up in tiny wells, one for each cell of the sensor. The brighter the spot, the faster its well fills. One bead here is 300 electrons.", set: { ev: 0.4 }, frame: [-188, -18, 158, 262], tall: [-188, 8, 134, 276], at: "l", room: [0.44, 0, 1, 1] },
    { say: "Now let in four times as much light. A well holds only so many. The first has run over a little, and the lamp's well was given 80 times what it can hold. Both read 50,000, and both come out the same flat white.", set: { ev: 2 }, frame: [-190, -80, 380, 365], tall: [-186, -110, 372, 400], at: "r" },
    { say: "Five electrons lie at the bottom of a dark well. Each time the camera counts them it can be off by about three, and it reads 7, then 2, then 6. Light this faint is lost in its mistakes.", set: { ev: 1.09, one: 1 }, frame: [-35.6, 205.6, 11.2, 8.2], tall: [-35.4, 202.6, 10.8, 12], at: "tr" },
    { say: "Give each well half the light of the one before, a step called a stop. After 14 stops three electrons are left, no more than the camera's mistake. Those 14 stops are its dynamic range.", set: { stairs: 1 }, frame: [-188, -60, 920, 345], tall: [-188, -26, 498, 612], at: "bl", tallRoom: [0.02, 0.1, 0.98, 0.79] },
    { say: "This evening spans 19 stops, but the camera holds only 14.", size: "l", set: { sky: 1 }, frame: ALL, tall: ALLTALL, at: "l", room: [0.4, 0.085, 0.985, 0.985] },
    { say: "The lamp fills its well 20\u00a0times over and turns plain white. The posts under the jetty free fewer electrons than the camera's mistake, and turn black.", set: { sky: 1 }, frame: [-132, -222, 208, 296], tall: [-92, -204, 184, 268], at: "l", room: [0.42, 0, 1, 1] },
    { say: "Let in 32\u00a0times more light, and the posts rise out of the black. But most of the sky spills over the rim, and its colors are gone.", set: { sky: 1, ev: 5 }, frame: [-190, -262, 380, 400], tall: ALLTALL, at: "r" },
    { say: "Let in very little, and even the lamp fits, but the jetty sinks into black. Your eyes adjust as they look around. A picture has one setting for all its wells, so it has to give something up.", set: { sky: 1, ev: -6 }, frame: ALL, tall: ALLTALL, at: "r", room: [0.015, 0.085, 0.6, 0.985] },
  ],
  play: { say: "Pull the gold up or down in the first well. Try to keep the lamp from spilling without losing the posts under the jetty. No setting does both.", set: { sky: 1, ev: 0.6 }, frame: ALL, tall: ALLTALL, at: "l", room: [0.4, 0.085, 0.985, 0.985] },
  handles: [{ key: "ev", min: -7, max: 5, label: "How much light is let in, in stops", from: 9, value: (s, env) => { const n = electrons(shot(env.look)).map((q) => q * 2 ** s.ev), white = n.filter((q) => q >= FULL).length, black = n.filter((q) => q <= OFF).length; return `The first well holds ${said(Math.min(FULL, n[0]))} electrons. Of the six, ${white || "none"} ${white === 1 ? "spills over and turns" : "spill over and turn"} white, and ${black || "none"} ${black === 1 ? "is" : "are"} lost in black`; }, at: (s) => [wellX(0), gripY(s.ev)], drag: ([, y]) => (y <= TOP ? Math.log2(1 / SKY) + (TOP - y) / 15 : y < FLOOR - 17.13 ? Math.log2((FLOOR - y) / DEEP / SKY) : -7 + (5 * (FLOOR - y)) / 17.13) }],
  thumb: 0, strip: [0, 3, 5, 7],
  draw(g, s, env) {
    const { look } = env, S = shot(look), t = env.t ?? 0, base = electrons(S), v = env.view, see = expose(Math.round(s.ev * 40) / 40), chip = mix(mix(look.sea, look.dusk, 0.22), look.edge, 0.34), lift = (1 - s.sky) * 620, two = env.tall ? 1 : 0;
    const n = range(15, (k) => { const a = k < 6 ? base[k] * 2 ** s.ev : 0, b = FULL / 2 ** k; return k < 6 ? Math.exp(lerp(Math.log(a + 1e-6), Math.log(b), s.stairs)) : b; }), slide = (1 - s.stairs) * 760, all = s.stairs > 0.002 ? 15 : 6, x = (k) => wellX(two && k > 7 ? k - 8 : k) + (k > 5 ? slide : 0), row = (k) => (two && k > 7 ? UNDER : 0);
    const each = (list, fn) => { for (const y of [0, UNDER]) { const mine = list.filter((k) => row(k) === y && x(k) + 90 > v[0] && x(k) - 90 < v[2]); if (mine.length) g.with({ at: [0, y] }, () => mine.forEach((k) => fn(k, [v[0], v[1] - y, v[2], v[3] - y]))); } }, ks = range(all, (k) => k);
    if (s.sky > 0.002) g.with({ at: [0, PY - lift] }, () => print(g, look, { w: 360, h: 240, border: 7, draw: (_, box) => photo(g, look, S, box, { tone: see }) }));
    // ---- the light: from its spot in the picture, or from high above, down into its well
    g.with({ blend: "screen" }, () => { for (let k = 0; k < all; k++) {
      const p = SPOTS[k], up = s.sky, a = k < 6 ? [lerp(wellX(k), p[0] * 10, up), lerp(-420, PY + p[1] * 10 - lift, up)] : [x(k), row(k) ? row(k) - 20 : -420], b = [x(k), TOP + row(k)], wa = lerp(IN * 0.42, 3.5, up), wb = IN * 0.42, br = clamp((Math.log2(n[k] / FULL) + 15.5) / 19), q = 0.02 + 0.42 * br ** 2.2;
      if (b[0] + 30 < v[0] || b[0] - 30 > v[2]) continue; g.poly([[a[0] - wa, a[1]], [a[0] + wa, a[1]], [b[0] + wb, b[1]], [b[0] - wb, b[1]]], { fill: g.linear(a, b, [[0, alpha(look.light, up > 0.5 ? q * 0.9 : 0)], [0.45, alpha(look.light, q * 0.75)], [1, alpha(look.light, q)]]) });
      const m = Math.round(26 * br ** 2); for (let i = 0; i < m; i++) { const u = (hash(i + k * 40, 41) + t * (0.35 + 0.2 * hash(i, 42))) % 1, o = (hash(i + k * 40, 43) - 0.5) * 1.7, at = (w) => [lerp(a[0] + o * wa, b[0] + o * wb, w), lerp(a[1], b[1], w)], f = at(u), e = at(Math.max(0, u - 0.09)), al = 0.75 * Math.min(1, u * 6) * clamp((1 - u) * 14); g.line([f, e], { stroke: g.linear(f, e, [[0, alpha(look.paper, al)], [1, alpha(look.light, 0)]]), thick: 0.9, cap: "round" }); }
    } });
    if (s.sky > 0.002) SPOTS.forEach(([a, b]) => g.circle([a * 10, PY + b * 10 - lift], 5.6, { stroke: look.edge, width: 3.4, alpha: 0.55 }).circle([a * 10, PY + b * 10 - lift], 5.6, { stroke: look.paper, width: 1.6 }));
    // ---- the silicon, cut open
    const slab = (x0, x1) => { g.rect(x0, TOP - 7, x1 - x0, 7, { fill: g.linear([0, TOP - 7], [0, TOP], [[0, shade(chip, 0.12)], [1, shade(chip, 0.34)]]), stroke: look.edge, width: 1.2 }).rect(x0, TOP, x1 - x0, BASE - TOP, { fill: g.linear([0, TOP], [0, BASE], [[0, shade(chip, 0.1)], [1, shade(chip, -0.24)]]), stroke: look.edge, width: 1.4 }); g.hatch([[x0, TOP], [x1, TOP], [x1, BASE], [x0, BASE]], { gap: 5, slope: 1, stroke: look.silver, width: 0.6, alpha: 0.1 }); };
    const late = (fn, end) => { if (all < 7) return; fn(180 + slide, (two ? 300 : 720) + end + slide); if (two) g.with({ at: [0, UNDER] }, () => fn(-180 - end + slide, 240 + end + slide)); };
    late(slab, 0); slab(-180, 180); const whole = clamp(1 - slide / 10); if (all > 6 && whole > 0) g.with({ alpha: whole }, () => slab(-180, two ? 300 : 720)); // the two blocks close up into one
    each(ks, (k, v) => well(g, look, chip, x(k), n[k], k, v, k === 2 ? 1 - phase(s.one, 0.1, 0.35) : 1));
    if (s.one > 0.002) singles(g, look, chip, wellX(2), s.one, t, env.tall);
    each(ks.filter((k) => n[k] > FULL * 1.001), (k) => spill(g, look, x(k), n[k] / FULL, k, t));
    // ---- the drain that catches what is lost, and what the camera writes down for each well
    const drain = (x0, x1) => g.rect(x0, BASE, x1 - x0, 11, { fill: g.linear([0, BASE], [0, BASE + 11], [[0, shade(look.silver, 0.1)], [0.25, shade(look.silver, -0.3)], [1, shade(look.silver, -0.62)]]), stroke: look.edge, width: 1.3 });
    late(drain, 3); drain(-183, 183); if (all > 6 && whole > 0) g.with({ alpha: whole }, () => drain(-183, two ? 303 : 723));
    each(ks, (k) => {
      const val = Math.min(FULL, n[k]), c0 = k < 6 ? see(colorAt(S, ...SPOTS[k])) : look.ground, gray = unlab([0.975 * clamp((val - 2.2) / 14) ** 0.5 * (val / FULL) ** (1 / SPREAD), 0, 0.006]), c = mix(c0, gray, s.stairs), dark = lab(c)[0] < 0.62;
      g.rect(x(k) - 26, BASE + 17, 52, 27, { r: 2, fill: c, stroke: mix(look.edge, look.silver, 0.42), width: 1.1 }).type(said(val), [x(k), BASE + 30.8], 12 + two * s.stairs, { font: "Libre Franklin, Arial, sans-serif", weight: 600, fill: dark ? look.paper : look.edge });
    });
  },
  notes: {
    answer: "Because each cell of the sensor is a well of one size. Too much light spills over, and every full well reads the same white. Too little drowns in the camera's own counting mistakes and reads black. The span between is its dynamic range. Your eyes see both because they adjust as they look around.",
    meet: [
      ["Phone cameras", "HDR mode takes several pictures in a blink, some with little light and some with a lot, and keeps the best part of each. HDR stands for high dynamic range."],
      ["A window on a sunny day", "Photograph a room and the window turns white. Set the light for the garden and the room turns black. Your eyes readjust each time they look from one to the other."],
      ["Weddings", "A white dress beside a black suit is a hard test. Many photographers set the light for the dress, because white that has spilled over cannot be brought back."],
    ],
    number: ["14 stops", "What a good modern camera can hold, from a full well down to light so faint that it is no bigger than the camera's own counting mistake. That is about 16,000 to one."],
    wrong: ["A sky that came out pure white can be darkened again later.", "If the wells were full, they all wrote down the same number. Darken it and you get flat gray, because the clouds were never recorded."],
    about: { name: "Dynamic range", wiki: "https://en.wikipedia.org/wiki/Dynamic_range" }, see: ["photography/photosite", "photography/tone-curve", "optics/eye", "photography/exposure-triangle"],
  },
};

const bead = (g, look, x, y, r, i, a = 1) => g.circle([x, y], r, { fill: mix(look.light, look.leather, BRONZE[i % 700]), stroke: mix(look.light, look.edge, 0.62), width: 0.8, alpha: a }).circle([x - r * 0.3, y - r * 0.32], r * 0.32, { fill: look.paper, alpha: 0.85 * a });

/** One well and the beads in it. */
function well(g, look, chip, x, n, k, v, few) {
  const h = IN / 2, c = 9, shape = [[x - h, TOP], [x - h, FLOOR - c], ...range(7, (i) => { const a = Math.PI - (i / 6) * (Math.PI / 2); return [x - h + c + c * Math.cos(a), FLOOR - c + c * Math.sin(a)]; }), ...range(7, (i) => { const a = Math.PI / 2 - (i / 6) * (Math.PI / 2); return [x + h - c + c * Math.cos(a), FLOOR - c + c * Math.sin(a)]; }), [x + h, TOP]];
  const num = Math.min(HOLDS, n / EACH), y = FLOOR - (num / ACROSS) * LAYER;
  g.poly(shape, { fill: g.linear([x, TOP], [x, FLOOR], [[0, mix(chip, look.edge, 0.7)], [1, look.edge]]) });
  if (num > 0.05) g.with({ clip: shape }, () => g.rect(x - h, y - 46, IN, FLOOR - y + 46, { fill: g.linear([x, y - 46], [x, y], [[0, alpha(look.light, 0)], [1, alpha(look.light, 0.26 * clamp(num / 8))]]) }));
  // less than one bead is a smaller bead, true in volume, down to a speck
  if (n < EACH) { const r = R * Math.cbrt(num); if (n > 0.6) { const c = [x - 15.1, FLOOR - r - 0.5]; if (r > 1.8) bead(g, look, ...c, r, k * 31, few); else g.circle(c, Math.max(r, 0.75), { fill: look.light, alpha: few * clamp((n - 0.6) * 2) }); } }
  else for (let i = 0; i < num; i++) {
    const row = Math.floor(i / ACROSS), grow = clamp(num - i), py = FLOOR - R - 0.3 - row * LAYER - (1 - grow) * 10, tuck = row === 0 ? 0.86 : 1, px = x + ((i % ACROSS) - (ACROSS - 1) / 2) * 7.02 * tuck + (row % 2 ? 0.8 : -0.8) * tuck + (hash(i + k * 97, 5) - 0.5) * 0.7;
    if (py > v[1] - 5 && py < v[3] + 5 && grow > 0.03) bead(g, look, px, py, R, i + k * 31, clamp(grow * 1.6));
  }
  g.line(shape, { stroke: mix(chip, look.silver, 0.55), width: 1.5 });
}

/** The floor of a dark well, close enough to see five electrons one at a time. Under it, what the camera reads each time it counts them: five, give or take about three. */
const READS = [7, 2, 6, 4, 9, 3];
function singles(g, look, chip, x, u, t, tall) {
  const r = 0.62, y = FLOOR - r, spots = [-3.9, -2.2, 0.35, 1.68, 4.1]; g.with({ alpha: phase(u, 0.36, 0.62) }, () => {
    g.rect(x - 24, FLOOR, 48, 12, { fill: g.linear([x, FLOOR], [x, FLOOR + 12], [[0, shade(chip, -0.19)], [0.4, shade(chip, -0.34)], [1, shade(chip, -0.23)]]) }).hatch([[x - 24, FLOOR], [x + 24, FLOOR], [x + 24, FLOOR + 12], [x - 24, FLOOR + 12]], { gap: 0.42, slope: 1, stroke: look.silver, width: 0.8, alpha: 0.13 }).line([[x - 13, FLOOR], [x + 13, FLOOR]], { stroke: mix(look.sea, look.silver, 0.6), width: 2.4 });
    // a little light, now and then
    for (let i = 0; i < 3; i++) { const p = (t * 0.33 + i / 3) % 1, px = x + [-3.1, -1.1, -4.8][i], py = lerp(FLOOR - (tall ? 6.4 : 12), FLOOR, p), a = 0.8 * phase(u, 0.7, 1) * clamp((1 - p) * 9) * clamp(p * 5); g.line([[px, py], [px, py - 1.9]], { stroke: g.linear([px, py], [px, py - 1.9], [[0, alpha(look.light, a)], [1, alpha(look.light, 0)]]), thick: 0.08, cap: "round" }); }
    const at = (d, i) => [x + d, y - (1 - phase(u, 0.55 + 0.04 * i, 0.72 + 0.035 * i)) * 13], c = mix(look.light, look.leather, 0.2); spots.forEach((d, i) => g.glow(at(d, i), r * 4.4, look.light, 0.5));
    spots.forEach((d, i) => { const q = at(d, i); g.ellipse([q[0] + 0.1, FLOOR], r * 0.8, 0.06, { fill: look.edge, alpha: 0.6 }).circle(q, r, { fill: g.radial(q, r * 1.05, [[0, mix(c, look.paper, 0.75)], [0.35, c], [1, shade(c, -0.45)]], [q[0] - r * 0.38, q[1] - r * 0.4]), stroke: look.edge, width: 1.4 }); });
    READS.forEach((v, i) => { const k = phase(u, 0.66 + 0.05 * i, 0.74 + 0.05 * i), cx = x + (i - 2.5) * 1.72, cy = FLOOR + 1.72 + (1 - k) * 4, tone = unlab([0.12 + 0.034 * v, 0.004, -0.012]); g.rect(cx - 0.74, cy - 0.74, 1.48, 1.48, { r: 0.09, fill: tone, stroke: mix(look.edge, look.silver, 0.42), width: 1.3 }).type(String(v), [cx, cy + 0.04], 0.92, { font: "Libre Franklin, Arial, sans-serif", weight: 600, fill: look.paper }); });
  });
}

/** What does not fit: a heap on the rim, and beads that jump it and fall past the front into the drain. */
function spill(g, look, x, over, k, t) {
  const much = clamp(Math.log2(over) / 5), heap = Math.min(1, Math.log2(over) * 2);
  g.with({ clip: [[x - 120, -120], [x + 120, -120], [x + 120, BASE + 4], [x - 120, BASE + 4]] }, () => {
    [6, 5, 3].forEach((m, row) => { const a = clamp(heap * 3 - row * 0.8) * clamp((much + 0.25) * 4 - row); if (a > 0.02) range(m, (i) => bead(g, look, x + (i - (m - 1) / 2) * 7.1, TOP - 1.5 - row * 5.9 + (1 - a) * 7, R, i + row * 9 + k, clamp(a * 2))); });
    const m = Math.round(16 + 60 * much), T = 0.98; for (let i = 0; i < m; i++) { const side = hash(i + k * 70, 51) < 0.5 ? -1 : 1, u = (hash(i + k * 70, 52) + t * 0.55) % 1, z = u * T, a = heap * clamp(z * 12), vx = side * (9 + 27 * hash(i, 53) * (0.55 + 0.45 * much)), px = x + side * (15 + 6 * hash(i, 54)) + vx * z, py = TOP - 5 - (34 + 44 * hash(i, 55)) * z + 0.5 * 560 * z * z; bead(g, look, px, py, R, i + 5, a); }
  });
}
