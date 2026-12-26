import { clamp, lerp, phase, rad, range, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cell } from "./parts.mjs";
import palette from "./look.mjs";

// A fan of eight painted blades that turn on one rivet. Angles are degrees from straight up, clockwise.
const N = 8, WIDE = 19, H = WIDE / 2, OUT = 400, MIDDLE = (N - 1) / 2, PATCH = 320; // PATCH: how far from the rivet the cell sits
const pol = (r, a) => [r * Math.sin(rad(a)), -r * Math.cos(rad(a))];

// ---- The paint. Lightness L* runs 20, 30 ... 90, the even steps of a painter's gray scale (N2 to N9)
const lightness = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), Y = 0.2126 * r + 0.7152 * g + 0.0722 * b; return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y; };
const paint = (L) => { let a = -0.2, b = 1.2; const at = (k) => (k < 0 ? shade(palette.jet, k) : k > 1 ? shade(palette.enamel, k - 1) : mix(palette.jet, palette.enamel, k)); for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (lightness(at(m)) < L) a = m; else b = m; } return at((a + b) / 2); };
const PAGE = lightness(palette.ground) / 100, level = (i, close) => lerp((i + 2) / 10, 0.6 + (i - MIDDLE) * 0.022, close);

// ---- What the eye reports. A cell adds the light in its middle and takes away the light in its ring.
/** The share of a disc of radius r that lies past an edge u away from its center. */
const past = (u, r) => (u >= r ? 0 : u <= -r ? 1 : 0.5 - (u * Math.sqrt(r * r - u * u) + r * r * Math.asin(u / r)) / (Math.PI * r * r));
/** Every edge on the fan and how much the light changes there, from left to right. */
const edges = (open, close) => range(N).flatMap((i) => { const c = (i - MIDDLE) * open, b = level(i, close); return [[c - H, b - PAGE], [c + H, PAGE - b]]; });
/** How far a cell at angle a is pushed above or below its steady rate, in units of lightness. */
const push = (list, a, r) => list.reduce((sum, [e, step]) => { const u = rad(e - a) * PATCH, q = 0.45, m = past(u, r * q), all = past(u, r); return sum + step * (m - (all - q * q * m) / (1 - q * q)); }, 0);
const REST = 0.36, rate = (s) => clamp(REST + 11 * push(edges(s.open, s.close), s.spot, s.size)); // how fast the cell fires: REST on flat gray
const GAIN = 2.5; // the amber line shows the push this many times larger, and the words say so

// ---- The amber line and the rays, worked out once for the closed fan
const TALL = 200, FOOT = OUT + 14, shut = edges(WIDE, 0), rung = (a) => clamp(Math.floor((a + 76) / WIDE), 0, N - 1);
const REPORT = range(593, (i) => { const a = -72.5 + i * 0.25; return pol(FOOT + TALL * (level(rung(a), 0) + GAIN * push(shut, a, 22)), a); });

export default {
  ask: "Why does flat gray paint look shaded where two grays meet?",
  opening: { tilt: 0, open: WIDE, near: 0, spot: H, size: 22, close: 0, rays: 0, line: 0 },
  frame: [-400, -420, 800, 460], tall: [-300, -430, 600, 640],
  title: { set: { tilt: 70 }, frame: [-42, -418, 385, 455], tall: [-48, -412, 352, 556], at: "tl", room: [0.515, 0, 1.045, 1], tallRoom: [0, 0.27, 1, 1] },
  beats: [
    { say: "Eight painted blades sit edge to edge. Each one seems to glow beside its darker neighbor and dim beside its lighter one, like the grooves of a stone column.", at: "l", set: { tilt: 38 }, frame: [-243, -425, 500, 400], tall: [-190, -415, 330, 440], room: [0.34, -0.04, 1.08, 1.12] },
    { size: "l", say: "Open the fan,\nand the shading is gone.", at: "tl", set: { open: 23 }, frame: [-533, -557, 960, 600], tall: [-190, -418, 380, 470], room: [0, 0, 1, 1] },
    { say: "It was never in the paint. Your eye added it. Many of its cells each watch a small round patch. Light in the amber middle speeds them up, light in the ring slows them down. On flat gray the two balance.", at: "tl", set: { near: 1 }, frame: [-45, -402, 200, 122], tall: [-12, -400, 130, 150], room: [0, 0.31, 1, 1] },
    { say: "Beside an edge, part of the ring lies on the darker blade. Less light holds the cell back, so it fires faster. This side looks lighter than it is.", at: "tr", set: { near: 1, spot: 1.8 }, frame: [-100, -402, 200, 122], tall: [-60, -400, 120, 150], room: [0, 0.31, 1, 1] },
    { say: "Across the edge, part of the ring lies on the lighter blade. More light holds the cell back, so it slows down. This side looks darker than it is.", at: "tl", set: { near: 1, spot: -1.8 }, frame: [-100, -402, 200, 122], tall: [-60, -400, 120, 150], room: [0, 0.31, 1, 1] },
    { say: "Here is the paint, measured. The lighter the blade, the longer its rays. They climb in level steps, one for each blade.", at: "bl", set: { rays: 1 }, frame: [-560, -615, 1120, 640], tall: [-245, -620, 490, 660], room: null },
    { say: "The amber line adds what the cells report, drawn larger so you can see it. Every edge gets a dip on its dark side and a peak on its light side.", at: "r", set: { rays: 1, line: 1, tilt: -34 }, frame: [-440, -625, 845, 560], tall: [-300, -620, 400, 500], room: [-0.16, 0.05, 0.645, 1.1] },
    { say: "An edge is where one thing stops and the next begins. Your eye seems to make edges stronger so you can find them, even between grays this close. The bands are what that looks like.", at: "l", set: { close: 1, tilt: 42 }, frame: [-232, -425, 600, 500], tall: [-215, -418, 430, 540], room: [0.35, 0.02, 1.05, 1.04] },
  ],
  play: { say: "Slide the cell to where its rays grow longest. Then pull the last blade until all the shading is gone.", at: "bl", set: { near: 1, spot: 28.5, size: 34, close: 0, tilt: 0, rays: 0, line: 0, open: WIDE }, frame: [-430, -430, 860, 490], tall: [-292, -430, 584, 480], room: null },
  handles: [
    { key: "spot", min: -62, max: 62, label: "Place of the cell along the fan, in degrees", from: 9, value: (s) => { const i = clamp(Math.round(s.spot / s.open + MIDDLE), 0, N - 1), d = s.spot - (i - MIDDLE) * s.open; const gap = Math.max(0, Math.round(s.open / 2 - Math.abs(d))); return `On blade ${i + 1} of 8, ${gap} degree${gap === 1 ? "" : "s"} from the ${d < 0 ? "darker" : "lighter"} blade beside it, firing at ${Math.round((100 * rate(s)) / REST)} percent of normal`; }, at: (s) => pol(PATCH, s.spot + s.tilt), drag: (p, s) => (Math.atan2(p[0], -p[1]) * 180) / Math.PI - s.tilt },
    { key: "open", min: WIDE, max: 23.5, label: "Angle between one blade and the next, in degrees", from: 9, value: (s) => (s.open - WIDE < 0.1 ? "The fan is closed, and every blade touches the next" : `The gaps between the blades are ${(s.open - WIDE).toFixed(1)} degrees wide`), at: (s) => pol(196, MIDDLE * s.open + s.tilt), drag: (p, s) => ((Math.atan2(p[0], -p[1]) * 180) / Math.PI - s.tilt) / MIDDLE },
  ],
  draw(g, s, env) {
    const { look } = env;
    g.with({ rot: rad(s.tilt) }, () => {
      crown(g, look, s);
      fan(g, look, s);
    });
    if (s.near > 0) {
      const k = phase(s.near, 0, 1), at = pol(lerp(900, PATCH, k), s.spot + s.tilt + 30 * (1 - k)), fires = rate(s);
      g.circle([at[0] + s.size * 0.12, at[1] + s.size * 0.18], s.size * 1.04, { fill: look.shadow, alpha: 0.16 });
      cell(g, look, at, s.size, { fires: fires * phase(s.near, 0.8, 1) });
    }
  },
  notes: {
    answer: "Cells in your eye compare each small patch with the light around it. Next to an edge that comparison is lopsided, so the lighter side is reported a little too light and the darker side too dark. The paint is flat. Flat steps like these are also called the Chevreul illusion. This classic explanation can't be the whole one. On a background that fades, the shading can vanish or flip.",
    meet: [["X-rays", "A dark band can appear beside the edge of a tooth or a bone, where nothing is wrong. Dentists learn not to mistake it for decay or a crack."], ["Early computer graphics", "Curved shapes built from flat facets showed bright and dark lines along every join. Smoother ways of shading were invented partly to get rid of them."], ["Photo editing", "The sharpen tool does the same thing on purpose. It lightens one side of each edge and darkens the other."]],
    number: ["1865", "The year Ernst Mach described bright and dark bands where a smooth fade starts or stops. Flat steps like these blades are a close cousin. The chemist Michel Chevreul wrote about them in 1839."],
    wrong: ["Each blade is painted with a soft fade.", "Every blade is one flat color. Cover the blades beside it and the fade disappears."],
    about: { name: "Mach bands", wiki: "https://en.wikipedia.org/wiki/Mach_bands" }, see: ["optics/simultaneous-contrast", "color/simultaneous-contrast", "body/nerve-impulse", "perception/hermann-grid"],
  },
};

/** One blade: straight sides, a curved end with rounded corners. more: how far it reaches under the next blade. */
function blade(c, more = 0) {
  const R = OUT, a = c - H, b = c + H, corner = (e, d) => range(19, (i) => { const t = i / 18, p = pol(R - 15, e), q = pol(R, e), z = pol(R, e + d * 2.1); return range(2, (k) => (1 - t) ** 2 * p[k] + 2 * t * (1 - t) * q[k] + t * t * z[k]); });
  const end = [...corner(a, 1), ...range(35, (i) => pol(R, lerp(a + 2.1, b - 2.1, (i + 1) / 36))), ...corner(b, -1).reverse()];
  return { end, sides: [[pol(18, a), end[0]], [pol(18, b), end.at(-1)]], shape: [pol(18, a), ...end, ...(more ? [pol(R - 15, b + more), pol(18, b + more)] : [pol(18, b)])] };
}
/** The fan. Inside it there is no line and no shadow where two blades touch, because either one would spoil the grays. */
function fan(g, look, s) {
  const gap = phase(s.open, WIDE, WIDE + 1), under = clamp(WIDE + 0.5 - s.open, 0, 0.5), all = range(N, (i) => blade((i - MIDDLE) * s.open, i < N - 1 ? under : 0)), by = (k) => all.map((b) => b.shape.map((p) => { const t = rad(-s.tilt); return [p[0] + k * (0.7 * Math.cos(t) - Math.sin(t)), p[1] + k * (0.7 * Math.sin(t) + Math.cos(t))]; }));
  g.poly(by(13), { fill: look.shadow, alpha: 0.1 }).poly(by(8), { fill: look.shadow, alpha: 0.16 }).poly(by(2.6), { fill: look.edge });
  all.forEach((b, i) => {
    const L = level(i, s.close) * 100, color = paint(L);
    g.poly(b.shape, { fill: color });
    if (gap > 0) g.line(b.sides, { stroke: look.edge, width: 1, alpha: gap });
    g.line(b.end, { stroke: look.edge, width: 1.4 });
    if (i === 0) g.line(b.sides[0], { stroke: look.edge, width: 1.4 });
    if (i === N - 1) g.line(b.sides[1], { stroke: look.edge, width: 1.4 });
    const a = (i - MIDDLE) * s.open; if (s.close < 1) g.type("N" + (i + 2), pol(92, a), 13, { rot: rad(a), fill: L < 55 ? look.enamel : look.jet, weight: 600, anchor: "middle", alpha: 0.85 * (1 - phase(s.close, 0, 0.5)) });
  });
  // the rivet: a brass washer, and a dome lit from the upper left whichever way the fan is turned
  const t = rad(-s.tilt), up = (r) => [-r * (0.6 * Math.cos(t) - 0.8 * Math.sin(t)), -r * (0.6 * Math.sin(t) + 0.8 * Math.cos(t))];
  g.circle(up(-3), 37, { fill: look.shadow, alpha: 0.3 }).circle([0, 0], 35, { fill: g.linear(up(35), up(-35), [[0, shade(look.brass, 0.5)], [0.5, shade(look.brass, 0.02)], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.4 }).circle([0, 0], 30.5, { stroke: shade(look.brass, -0.35), width: 0.9 });
  g.circle([0, 0], 20, { fill: g.radial([0, 0], 21, [[0, shade(look.brass, 0.75)], [0.35, shade(look.brass, 0.25)], [0.85, shade(look.brass, -0.3)], [1, shade(look.brass, -0.5)]], up(9)), stroke: look.edge, width: 1.1 });
}
/** Rays as long as the paint under them is light, and the line your eye reports. */
function crown(g, look, s) {
  if (s.rays > 0) g.line(range(152, (i) => { const q = i / 151, a = -75.5 + q * 151, k = phase(s.rays, q * 0.55, q * 0.55 + 0.45); return [pol(FOOT, a), pol(FOOT + TALL * level(rung(a), 0) * k, a)]; }), { stroke: look.edge, thick: 1.9, cap: "butt" });
  if (s.line > 0.02) { const pts = upto(REPORT, phase(s.line, 0.02, 1)); if (pts.length > 1) g.line(pts, { stroke: look.edge, thick: 5.4, cap: "round", join: "round" }).line(pts, { stroke: look.iris, thick: 3.6, cap: "round", join: "round" }); }
}
