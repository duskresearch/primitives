// All the light that comes through while the shutter is open, stood up as one gold bar: as wide as the opening, as tall as the time.
// Millimeters. An 85 mm lens: f/1.4 is an opening 60.7 mm wide. `a` counts stops of opening from f/1.4, `t` stops of time from 1/125 second.
import { TAU, clamp, hash, lerp, phase, polar, rad, range, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { photo, shot, tones } from "./parts.mjs";

const F = ["1.4", "2", "2.8", "4", "5.6", "8", "11", "16"], TIME = ["1/125", "1/60", "1/30", "1/15", "1/8", "1/4", "1/2", "1"], L0 = 2.6, STEP = 17, FLOOR = -3; // FLOOR: where the bar stands, on the leaves of the iris
const across = (a) => 85 / 1.4 / 2 ** (a / 2), tallFor = (t) => L0 * 2 ** t, near = (v) => clamp(Math.round(v), 0, 7);
const VIEW = { f: 85, pan: 1.6, rise: 8.2, person: null, dog: false, boat: [-52, 0, 330] };
// The gull hangs five meters away, sharp, and drifts at 1 meter a second. The lighthouse is 140 meters away.
// The sharp zone is drawn deeper than it is. With the gull in focus at five meters, f/11 would still blur the tower by an eighth of a millimeter. That much is taken off at every opening.
const softness = (a) => Math.max(0, ((across(a) - across(6)) * 85 * (135 / 140)) / (5000 - 85)), smear = (t) => ((1000 * 85) / 5000) * (2 ** t / 125);
const lever = (a) => rad(-62 + a * STEP);
/** What stands on the page, in one sentence, for somebody who can't see it. */
const tell = (s) => { const n = Math.max(0, s.a - s.t); return `f/${F[near(s.a)]} for ${TIME[near(s.t)]} of a second at ISO ${100 * 2 ** Math.round(n)}: the gull is ${smear(s.t) < 0.3 ? "sharp" : "smeared"}, the lighthouse is ${softness(s.a) < 0.14 ? "sharp" : "soft"}, the sky is ${n > 1.4 ? "grainy" : "smooth"}${s.t - s.a > 0.6 ? ", and the picture is too bright" : ""}`; };

export default {
  ask: "How can different camera settings make equally bright pictures?",
  even: true, // the camera keeps up with the print it follows
  opening: { a: 3, t: 3, auto: 0, yaw: -16, pitch: 25, posts: 0, hang: 0, px: 122, py: -40, tags: 1, pour: 0, grow: 0 },
  frame: [-58, -86, 246, 122], tall: [-62, -68, 124, 196],
  title: { set: { posts: 1, px: 700, tags: 0, pitch: 26, yaw: -18 }, frame: [-160, -160, 318, 206], tall: [-84, -162, 172, 318], at: "tl", room: [0.02, 0.1, 0.98, 0.97], tallRoom: [0, 0.225, 1, 0.99] },
  beats: [
    { say: "Light falls through the opening in a lens for as long as the shutter stays open. Here it piles up in a glass. After 1/60 of a second there is little in it, and the picture is dark.", at: "bl", set: { t: 1, pour: 1 } },
    { say: "After 1/15 of a second the glass is full. That is enough light for a bright picture.", at: "bl", set: {} },
    { say: "Open the lens to f/1.4 and light pours in eight times as fast. This wide, low glass holds the same amount, and it is full in an eighth of the time.", at: "bl", set: { a: 0, t: 0, pitch: 34 } },
    { say: "The price of a wide opening: only one distance stays sharp.", size: "l", at: "l", set: { a: 0, t: 0, pitch: 34, px: 200, tags: 0 }, frame: [137, -86, 126, 94], tall: [-52, -40, 104, 166] },
    { say: "Close the opening down to f/11 and the light is a thin thread. The same amount now takes half a second.", at: "r", set: { a: 6, t: 6, px: -120, py: -76 }, frame: [-184, -170, 240, 206], tall: [-78, -176, 156, 302] },
    { say: "Now the lighthouse is sharp, down to its railing. But the gull kept gliding for that half second, and left a smear.", at: "r", set: { a: 6, t: 6, px: -250, py: -76, tags: 0 }, frame: [-313, -122, 126, 94], tall: [-44, -40, 104, 166] },
    { say: "To freeze the gull and keep the lighthouse sharp, use the small opening and the short time. Hardly any light gets in, so the camera multiplies what it caught by 64.", at: "l", set: { a: 6, t: 0, auto: 1, px: 122, py: -76 }, frame: [-54, -174, 240, 210], tall: [-78, -176, 156, 302] },
    { say: "Multiplying adds no light. It makes every small unevenness 64 times bigger too, and you see it as grain. This setting is called ISO.", at: "bl", set: { a: 6, t: 0, auto: 1, px: 122, py: -76, tags: 0 }, frame: [100, -108, 62, 40], tall: [15, 49, 43, 70] },
    { say: "Three pictures, equally bright. A wide opening for a short time can catch as much light as a small one for a long time. When both are small, multiplying makes up the rest.", at: "l", set: { a: 6, t: 0, auto: 1, hang: 1, px: 492, py: -40, tags: 0 }, frame: [303, -178, 252, 184], tall: [308, -268, 124, 274] },
  ],
  play: { say: "Turn the brass lever for the opening, and pull the gold up or down for the time. Try to get a sharp gull, a sharp lighthouse and a smooth sky all at once. One of them always has to give.", at: "br", set: { a: 5, t: 4, auto: 1, hang: 0, posts: 0, tags: 1, px: 166, py: -98, pitch: 25, yaw: -16, grow: 1 }, frame: [-62, -166, 316, 202], room: [0.03, 0.09, 0.96, 0.96], tall: [-74, -172, 148, 298] },
  handles: [
    { key: "a", min: 0, max: 6, label: "Opening, in stops from f/1.4", value: tell, from: 10, at: (s) => spot(s, [...polar(50, lever(s.a)), -4.5]) },
    { key: "t", min: 0, max: 6, label: "Time, in stops from 1/125 second", value: tell, from: 10, at: (s) => spot(s, [0, 0, FLOOR + tallFor(s.t)]) },
  ],
  thumb: 0, strip: [2, 3, 5, 9],
  draw(g, s, env) {
    const { look } = env, S = shot(look, VIEW), gain = s.auto * Math.max(0, s.a - s.t), post = phase(s.posts, 0, 1), side = lerp(430, 104, post), hang = (a, b) => phase(s.hang, a, b);
    const A = { a: 0, t: 0, gain: 0 }, B = { a: 6, t: 6, gain: 0 }, M = { a: s.a, t: s.t, gain };
    // three bars that hold the same light. On a phone they stand one behind the other.
    const bars = env.tall ? [[lerp(300, 34, post), 0, B, s.posts], [-32 * post, 56 * post, M, 1], [lerp(300, 34, post), 112, A, s.posts]] : [[-side, 0, A, s.posts], [side, 0, B, s.posts], [0, 0, M, 1]];
    for (const [x, y, q, on] of bars) if (on > 0.001) column(g, look, { ...s, ...q, x, y }, env);
    // the prints. On a wide screen ours hangs beside the bar, on a phone below it. At the end the other two come in: a triangle, or a column on a phone.
    const at = env.tall ? [370 * s.hang + 702 * s.posts ** 1.6, lerp(78, -40, s.hang)] : [s.px, s.py], [Ax, Ay, Bx, By] = env.tall ? [370, -222, 370, -131] : [430, -131, 368, -40];
    if (s.hang > 0) { picture(g, look, S, A, [Ax, Ay - (1 - hang(0.3, 0.9)) * 330], env); picture(g, look, S, B, [Bx + (env.tall ? (1 - hang(0.35, 1)) * 300 : 0), By + (env.tall ? 0 : (1 - hang(0.35, 1)) * 330)], env); }
    picture(g, look, S, M, at, env, env.tall ? 1 : 1 + 0.36 * s.grow);
  },
  notes: {
    answer: "Brightness depends on how much light is caught and how far it is multiplied. A wide opening for a short time can catch the same light as a small opening for a long time. If neither catches enough, a higher ISO multiplies it. The brightness matches, but blur, movement and grain do not. Opening, time and ISO together are called the exposure triangle.",
    meet: [["Portraits", "A face stands out from a soft background because the lens was opened wide, so the shutter could be quick."], ["Waterfalls", "Water turns to silk when the shutter stays open for a second or more. The opening is made small so that the picture does not go white."], ["Your phone at night", "The opening of most phone lenses cannot change. The phone holds the shutter open longer, multiplies more, and averages several pictures to hide the grain."], ["Numbers on a lens", "1.4, 2, 2.8, 4, 5.6. Each step makes the opening 1.4 times narrower, which halves its area and the light."]],
    number: ["2×", "One stop. It doubles or halves the light, so one stop wider and one stop shorter cancel out. On most cameras a stop is three clicks of the dial."],
    wrong: ["A higher ISO makes the sensor catch more light.", "The sensor catches what the opening and the time let in. ISO only sets how strongly that is turned up afterward."],
    about: { name: "Exposure", wiki: "https://en.wikipedia.org/wiki/Exposure_(photography)" }, see: ["optics/iris-diaphragm", "photography/noise", "photography/motion-blur", "optics/depth-of-field"],
  },
};
/** The page point of a point in the space of the bar, for the grips. */
const spot = (s, [x, y, z]) => { const c = Math.cos(rad(s.yaw)), n = Math.sin(rad(s.yaw)); return [x * c - y * n, -(x * n + y * c) * Math.sin(rad(s.pitch)) - z * Math.cos(rad(s.pitch))]; };
const post = (g, s) => space(g, { yaw: s.yaw, pitch: s.pitch, at: [s.x, s.y] });
const ten = (r, rot) => range(10, (i) => polar(r, (i / 10) * TAU + rot)), ring = (r, n = 72) => range(n, (i) => polar(r, (i / n) * TAU));

/** One iris ring lying flat, with its glass and the light in it. */
function column(g, look, s, env) {
  const w = post(g, s), r = across(s.a) / 2, spin = 0.16 + s.a * 0.13, L = tallFor(s.t), need = tallFor(s.a), black = mix(look.edge, look.sea, 0.2), v = env.view, at = (q, z) => w.p([q[0], q[1], z]);
  if (s.x + 60 < v[0] || s.x - 60 > v[2]) return;
  const foot = w.p([0, 0, -13]); g.shadow([foot[0] + 3, foot[1] + 3], 56, 26, 0.5);
  w.cylinder({ at: [0, 0, -13], r: 47, h: 6, inner: 34, color: shade(look.silver, -0.12), n: 96, layer: 0 }); w.cylinder({ at: [0, 0, -7], r: 45, h: 7, inner: 34, color: look.silver, lines: 2, n: 96, gloss: 0.35, layer: 2 });
  const q = lever(s.a), c = Math.cos(q), n = Math.sin(q), tab = [[44, -2.6], [51, -2.3], [53.4, 0], [51, 2.3], [44, 2.6]].map(([x, y]) => [x * c - y * n, x * n + y * c]); w.extrude({ at: [0, 0, -7], shape: tab, h: 3.4, color: look.brass, gloss: 0.4, layer: n < 0 ? 3 : 1 });
  // ten leaves, and the opening they leave
  // the near lip of the ring hides what lies lower behind it
  const lip = w.p([0, 0, 0]), dip = 34 * Math.sin(rad(s.pitch)), mouth = [...range(40, (i) => [lip[0] + 34 * Math.cos((i / 39) * Math.PI), lip[1] + dip * Math.sin((i / 39) * Math.PI)]), [lip[0] - 34, lip[1] - 900], [lip[0] + 34, lip[1] - 900]], behind = (fn) => () => g.with({ clip: mouth }, fn);
  w.paint([0, 0, -3], behind(() => {
    const rim = ring(34).map((p) => at(p, FLOOR)), hole = ten(r, spin), h = hole.map((p) => at(p, FLOOR)), lit = mix(black, look.silver, 0.3), out = range(10, (i) => polar(34, (i / 10) * TAU + spin + 1.15));
    g.poly(rim, { fill: look.edge });
    for (let i = 0; i < 10; i++) { const a0 = (i / 10) * TAU + spin + 1.15, arc = range(7, (j) => at(polar(34, a0 + (j / 6) * (TAU / 10)), FLOOR)), tone = 0.5 - 0.5 * Math.cos(a0 + 0.7); g.poly([at(hole[i], FLOOR), ...arc, at(hole[(i + 1) % 10], FLOOR)], { fill: mix(black, lit, 0.25 + 0.75 * tone), stroke: look.edge, width: 1 }); }
    g.line(range(10, (i) => [h[i], at(out[i], FLOOR)]), { stroke: mix(black, look.silver, 0.55), width: 0.8, alpha: 0.7 }); g.poly(h, { fill: look.shadow, stroke: look.edge, width: 1.2 });
    // the light warms the leaves around it
    const warm = Math.min(34, r + 13); g.with({ clip: rim }, () => g.poly(ring(warm).map((p) => at(p, FLOOR)), { fill: g.radial(at([0, 0], FLOOR), warm, [[0, alpha(look.light, 0.55)], [r / warm, alpha(look.light, 0.42)], [1, alpha(look.light, 0)]]), blend: "screen" }));
  }), { layer: 4 });
  w.line([[0, -47.1, -8], [0, -47.1, -12.2]], { stroke: look.leather, width: 3, layer: 2.6 }); // the mark the number is read against
  w.decal([0, 0, 0.05], [1, 0, 0], [0, -1, 0], () => {
    // turned metal: bright toward the light, dark away from it, with a groove on either side of the numbers
    g.poly([ring(44.9), ring(34.1)], { rule: "evenodd", fill: g.linear([-34, -30], [34, 30], [[0, alpha(look.paper, 0.75)], [0.32, alpha(look.paper, 0.1)], [0.5, alpha(look.edge, 0.16)], [0.68, alpha(look.paper, 0.12)], [1, alpha(look.edge, 0.36)]]) });
    const bow = (q, a, b) => range(40, (i) => polar(q, lerp(a, b, i / 39))); g.line([ring(43.5), ring(35.4)].map((p) => [...p, p[0]]), { stroke: look.edge, width: 0.8, alpha: 0.38 }); g.line([bow(44.5, 3.3, 5.3), bow(34.5, 0.3, 2.1)], { stroke: look.paper, width: 1.7, alpha: 0.95 });
    F.forEach((f, i) => { const a = Math.PI / 2 + rad((s.a - i) * -STEP), on = clamp(1 - Math.abs(s.a - i) * 1.4); g.type(f, polar(39.5, a), lerp(6, 7.6, on), { font: "Libre Franklin, Arial, sans-serif", weight: 600, rot: a - Math.PI / 2, fill: mix(look.edge, shade(look.leather, -0.2), on) }); });
  }, { layer: 5 });
  // the glass: as much light as a good picture needs through this opening. Gold: what has come through.
  const eight = ten(r, spin), glassy = mix(look.film, look.paper, 0.5), out = r + 0.9, G = ten(out, spin), top = need + FLOOR + 0.6, front = (p) => w.faces([p[0], p[1], 0]);
  const edges = (which) => range(10, (i) => i).filter((i) => (front(polar(1, ((i + 0.5) / 10) * TAU + spin)) ? 1 : 0) === which);
  const mid = w.p([0, 0, FLOOR + L / 2]); g.glow(mid, Math.max(r * 2.4, 26), look.light, 0.2 * (1 - clamp((L - 14) / 16))); if (L > 14) { const n = Math.round(L / 7), k = clamp((L - 14) / 16); for (let i = 0; i <= n; i++) g.glow(w.p([0, 0, FLOOR + (L * i) / n]), 30, look.light, 0.075 * k); }
  w.paint([0, 0, 1], behind(() => { for (const i of edges(0)) g.poly([at(G[i], FLOOR), at(G[(i + 1) % 10], FLOOR), at(G[(i + 1) % 10], top), at(G[i], top)], { fill: alpha(glassy, 0.05), stroke: alpha(glassy, 0.35), width: 0.9 }); }), { layer: 6 });
  w.paint([0, 0, 1], behind(() => {
    for (const i of edges(1)) { const a = ((i + 0.5) / 10) * TAU + spin, k = 0.5 + 0.5 * Math.cos(a - rad(215)), p0 = eight[i], p1 = eight[(i + 1) % 10], col = mix(mix(look.light, look.brass, 0.75), mix(look.light, look.paper, 0.35), k); g.poly([at(p0, FLOOR), at(p1, FLOOR), at(p1, FLOOR + L), at(p0, FLOOR + L)], { fill: g.linear(at(p0, FLOOR), at(p0, FLOOR + L), [[0, mix(col, look.leather, 0.16)], [0.5, col], [1, mix(col, look.paper, 0.2)]]), stroke: mix(look.brass, look.edge, 0.35), width: 0.9 }); }
    const lid = eight.map((p) => at(p, FLOOR + L)); g.poly(lid, { fill: g.linear(lid[6], lid[1], [[0, look.paper], [1, look.light]]), stroke: mix(look.brass, look.edge, 0.1), width: 1 });
  }), { layer: 7 });
  w.paint([0, 0, 1], behind(() => {
    for (const i of edges(1)) { const a = ((i + 0.5) / 10) * TAU + spin, k = 0.5 + 0.5 * Math.cos(a - rad(215)); g.poly([at(G[i], FLOOR), at(G[(i + 1) % 10], FLOOR), at(G[(i + 1) % 10], top), at(G[i], top)], { fill: alpha(look.paper, 0.03 + 0.1 * k ** 6), stroke: alpha(glassy, 0.4), width: 0.9 }); }
    g.poly(G.map((p) => at(p, top)), { stroke: glassy, width: 1.6 });
  }), { layer: 8 });
  // light on its way down into the glass, while the shutter is open
  if (s.pour > 0.01) w.paint([0, 0, 1], () => { for (let i = 0; i < 22; i++) { const p = polar((r - 1.4) * Math.sqrt(hash(i, 71)), hash(i, 72) * TAU), u = (hash(i, 73) + s.t * 0.7) % 1, z = FLOOR + L + (1 - u) * 80, long = 9 + 9 * hash(i, 74), a = s.pour * clamp(u * 3) * clamp((1 - u) * 14), A = at(p, z), B = at(p, z + long); g.line([A, B], { stroke: g.linear(A, B, [[0, alpha(mix(look.light, look.paper, 0.4), a)], [1, alpha(look.light, 0)]]), width: 2.4, cap: "round" }); } }, { layer: 7.5 });
  w.done();
  if (s.tags > 0) { const tilt = Math.sin(rad(s.pitch)), p = w.p([0, 0, Math.max(FLOOR + L, top)]), m = w.p([out, 0, top]), y = Math.min(p[1] - r * tilt, s.y - 47 * tilt) - 11 * env.px, time = `${TIME[near(s.t)]} second`, [X, Y] = env.low ? [s.x + 51 + 24 * env.px, s.y] : [Math.max(m[0], s.x + 8) + 12 * env.px, Math.min(m[1] + 22 * env.px, s.y - 47 * tilt - 8 * env.px)],
    // on a phone the two can stand at the same height, and there the second one makes room. Held sideways it stands beside the ring, below the picture
    clear = p[0] + g.measure(time, 16 * env.px, { font: '"Libre Franklin", Arial, sans-serif', weight: 450 }) / 2 + 12 * env.px, aside = env.tall ? Math.max(0, clear - X) * clamp((36 - Math.abs(Y - y) / env.px) / 10) : 0; g.label(time, [p[0] + s.pour * (r + 64 * env.px), y], { size: 16, anchor: "middle", color: look.light, alpha: s.tags }); if (s.gain > 0.5) g.label(`× ${2 ** Math.round(s.gain)}`, [X + aside, Y], { size: 34, serif: true, anchor: "start", color: look.ink, alpha: s.tags * clamp(s.gain * 2 - 1) }); }
}

// ---- The print: one dusk, one gull, three ways to get it
const UP = (p, n = 8) => through(p, n), WING = { near: [...UP([[-2.4, -0.3], [-3.3, -3], [-5.2, -5.4], [-8.2, -7], [-11.6, -7.6]]), ...UP([[-11.6, -7.6], [-8, -5.4], [-4.6, -3], [-1.2, -1.5], [2.4, -0.7]])], far: [...UP([[0.2, -0.9], [1.4, -3.6], [3.8, -5.8], [6.4, -6.8], [9.4, -6.6]]), ...UP([[9.4, -6.6], [6.8, -5.2], [4.6, -3.4], [2.9, -0.8]])] };
const TIP = { near: [...UP([[-7.9, -6.9], [-9.4, -7.4], [-11.6, -7.6]]), ...UP([[-11.6, -7.6], [-9.2, -6.2], [-7.3, -5]])], far: [...UP([[6.3, -6.75], [7.8, -6.9], [9.4, -6.6]]), ...UP([[9.4, -6.6], [7.6, -5.8], [6.2, -4.75]])] };
const BODY = through([[-7.6, 0.9], [-4.6, -0.4], [-1, -1.2], [2.4, -1.35], [4.1, -1.75], [5.3, -1.6], [5.9, -0.9], [5.5, -0.2], [4.2, 0.35], [2, 1.35], [-1, 1.6], [-4.2, 1.3], [-7.4, 1.5]], 5, true), BELLY = through([[5.4, -0.3], [3, 0.2], [-1, 0.6], [-5, 0.7], [-7.4, 1.4], [-4.2, 1.3], [-1, 1.6], [2, 1.35], [4.2, 0.35]], 5, true);
function gull(g, look, a, inked = true) { // without ink it is one of many copies in a smear, where the small marks are lost anyway
  const white = look.paper, gray = mix(look.silver, look.sea, 0.22), o = { stroke: inked ? look.edge : undefined, width: 0.9, alpha: a };
  g.poly(WING.far, { fill: shade(gray, -0.22), ...o }).poly(TIP.far, { fill: look.edge, alpha: a });
  g.poly(BODY, { fill: white, ...o }).poly(BELLY, { fill: mix(look.film, look.dusk, 0.25), alpha: a * 0.75 });
  g.poly([[5.75, -1.25], [7.1, -0.85], [7.35, -0.4], [7, -0.45], [5.75, -0.55]], { fill: mix(look.brass, look.light, 0.5), ...o }); if (inked) g.circle([6.75, -0.58], 0.17, { fill: look.leather, alpha: a }).circle([4.95, -1.12], 0.2, { fill: look.edge, alpha: a }); // the red spot on its bill is where chicks peck for food
  g.poly(WING.near, { fill: gray, alpha: a }).line(WING.near, o).poly(TIP.near, { fill: look.edge, alpha: a }).line(UP([[-7.6, -5.2], [-4.6, -3], [-1.2, -1.5], [2.42, -0.7]]), { stroke: white, thick: 0.34, alpha: a, cap: "round" }); if (inked) g.circle([-10.2, -7.1], 0.26, { fill: white, alpha: a }).circle([8.4, -6.4], 0.2, { fill: white, alpha: a });
}
const CROP = [-18, -12, 36, 24], K = 3, kept = new Map(), toned = (look, stops) => { const k = Math.round(stops * 24) / 24; if (!kept.has(k)) { if (kept.size > 40) kept.clear(); kept.set(k, tones(look, { stops: k })); } return kept.get(k); };
const OUTER = [[-61, -43], [61, -43], [61, 45], [-61, 45]], INNER = [[-54, -36], [54, -36], [54, 36], [-54, 36]];
function picture(g, look, S, { a, t, gain }, [x, y], env, big = 1) {
  const v = env.view; if (x + 64 * big < v[0] || x - 64 * big > v[2] || y + 52 * big < v[1] || y - 46 * big > v[3]) return;
  const tone = toned(look, clamp(t - a + gain, -7, 6)), m = smear(t);
  g.with({ at: [x, y], scale: big }, () => {
    for (const [k, q] of [[1, 0.28], [2, 0.2], [3.4, 0.14], [5, 0.08]]) g.rect(-61 + k * 0.5, -43 + k * 0.9, 122, 88, { fill: look.shadow, alpha: q, r: 1 + k });
    // the far view, a little larger than the window in the paper, softened before the paper goes over its edge
    g.with({ clip: OUTER }, () => { g.with({ scale: K }, () => photo(g, look, S, [-18, -12, 36, 24], { crop: CROP, tone, bleed: true })); soften(g, softness(a) * K); });
    g.with({ scale: K, clip: INNER }, () => {
      const c = { ...look }; for (const k of ["paper", "silver", "sea", "film", "dusk", "brass", "light", "leather", "edge"]) c[k] = tone(look[k]);
      const at = [-6.2, 0.4], sharp = 1 - phase(m, 0.28, 0.48), run = m; // the gull, spread over the way it went
      if (sharp < 1) { const N = clamp(Math.ceil(run / 0.2), 12, 40), cover = Math.min(0.97, 4.2 / run), each = 1 - (1 - cover) ** (1 / Math.max(1, N * Math.min(1, 4.2 / run))); for (let i = 0; i < N; i++) g.with({ at: [at[0] + run * ((i + 0.5) / N - 0.5), at[1]], scale: 0.92 }, () => gull(g, c, each * (1 - sharp ** 3), false)); drift(g, run / N, [at[0] - run / 2 - 11, Math.min(6.3, at[0] + run / 2 + 9), -6.9, 2.2]); }
      if (sharp > 0) g.with({ at, scale: 0.92 }, () => gull(g, c, sharp));
      if (gain > 0.05) grain(g, look, Math.min(1, (2 ** (gain / 2) - 1) / 7));
    });
    g.poly([OUTER, INNER], { rule: "evenodd", fill: g.linear(OUTER[0], OUTER[2], [[0, shade(look.paper, 0.25)], [0.6, look.paper], [1, shade(look.paper, -0.1)]]), stroke: look.edge, width: 0.9 });
    const s = { font: "Libre Franklin, Arial, sans-serif", weight: 600, fill: mix(look.edge, look.dusk, 0.35) }, iso = Math.round(2 ** Math.round(gain) * 100);
    g.type(`f/${F[near(a)]}`, [-54, 41], 4.6, { ...s, anchor: "left" }).type(`${TIME[near(t)]} s`, [0, 41], 4.6, s).type(`ISO ${iso}`, [54, 41], 4.6, { ...s, anchor: "right" });
  });
}
/** Out of focus, a far point spreads into a disk `wide` across. The canvas is averaged with itself, slightly moved, along three directions that cancel out. */
function soften(g, wide) {
  const c = g.ctx; if (!c.canvas || !c.getTransform) return; const m = c.getTransform(), W = wide * Math.hypot(m.a, m.b) * 0.707; if (W < 0.5) return;
  const X = [-61, 61].map((x) => m.a * x + m.e), Y = [-43, 45].map((y) => m.d * y + m.f), x0 = Math.max(0, Math.floor(X[0])), y0 = Math.max(0, Math.floor(Y[0])), w = Math.min(c.canvas.width, Math.ceil(X[1])) - x0, h = Math.min(c.canvas.height, Math.ceil(Y[1])) - y0; if (w < 2 || h < 2) return;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 0.5; c.imageSmoothingEnabled = true;
  for (let step = W / 2, i = 0; step > 0.45 && i < 6; step /= 2, i++) for (const q of [0, 1, 2]) { const u = (q * TAU) / 3 + 0.3; c.drawImage(c.canvas, x0, y0, w, h, x0 + Math.cos(u) * step, y0 + Math.sin(u) * step, w, h); }
  c.restore();
}
/** The copies of the gull stand a step apart. Averaged with itself, moved by half a step and then by a quarter, the picture between them runs together. */
function drift(g, step, [X0, X1, Y0, Y1]) {
  const c = g.ctx; if (!c.canvas || !c.getTransform) return; const m = c.getTransform(), W = step * m.a, x0 = Math.max(0, Math.ceil(Math.max(-18, X0) * m.a + m.e)), x1 = Math.min(c.canvas.width, Math.floor(X1 * m.a + m.e)), y0 = Math.max(0, Math.ceil(Y0 * m.d + m.f)), y1 = Math.min(c.canvas.height, Math.floor(Y1 * m.d + m.f)); if (W < 1 || x1 - x0 < 8 || y1 - y0 < 2) return;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 0.5; for (const k of [0.5, -0.25]) if (Math.abs(W * k) > 0.4) c.drawImage(c.canvas, x0, y0, x1 - x0, y1 - y0, x0 + W * k, y0, x1 - x0, y1 - y0); c.restore();
}
/** Chance in the count, turned up with everything else. The cells of the sensor stand in rows, so the grain does too: some cells come out too light, some too dark, some off in color. */
const CELL = 0.144, specks = [[], [], [], []]; for (let i = 0, nx = 250, ny = 166; i < nx * ny; i++) { const q = hash((i % nx) * 733 + Math.floor(i / nx) * 1217, 40), j = q < 0.17 ? 0 : q < 0.34 ? 1 : q < 0.4 ? 2 : q < 0.46 ? 3 : -1; if (j >= 0) specks[j].push([(i % nx) * CELL - 18, Math.floor(i / nx) * CELL - 12]); }
function grain(g, look, k) {
  const c = g.ctx; [[look.paper, 0.24], [look.edge, 0.18], [look.leather, 0.24], [look.sea, 0.26]].forEach(([col, a], j) => { c.save(); c.globalAlpha *= a * k; c.fillStyle = col; for (const [x, y] of specks[j]) c.fillRect(x, y, CELL, CELL); c.restore(); });
}
