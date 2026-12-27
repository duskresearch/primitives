import { add, clamp, deg, dist, lerp, mod, perp, phase, rad, range, sub, unit as dir, upto } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { apart, cord, drawEarth, earth, greatCircle, pin, place, vec } from "./parts.mjs";
import { R, aim, cross, dot, outline, piece, slerp, sum, times, tunnel, unit, view } from "./_great-circle.mjs";

// New York to Tokyo, two ways. The red way lies in a plane through the middle of the Earth. The yellow way is the straight line on a
// Mercator map. On the globe it follows a smaller circle to within a third of a degree, and that circle is what is drawn there.
const KM = 6371, FROM = [-73.9, 40.7], MID = -150, TOKYO = [139.7 - 360 - MID, 35.7], LEAN = 18, SLAB = 0.26, THIN = 0.2; // Tokyo as degrees from the middle of the map, the slices leaned by 18 degrees, their thickness in globe radii
const rope = (g, look, pts, color, thick) => cord(g, color ? { ...look, route: color } : look, pts, { thick });
const mercator = (f) => Math.log(Math.tan(Math.PI / 4 + rad(f) / 2)), back = (y) => deg(2 * Math.atan(Math.exp(y)) - Math.PI / 2);
const HERE = [R * rad(FROM[0] - MID), -R * mercator(FROM[1])]; // New York on the flat map
/** Where Tokyo is on the flat map. It keeps a little way off New York, so there is always a trip to look at. */
const spot = (s) => { const p = [R * rad(s.tl), -R * mercator(s.tf)], d = sub(p, HERE), l = Math.hypot(...d); return l < 90 ? add(HERE, l < 1e-6 ? [0, 1] : dir(d), 90) : p; };
const km = (pts) => pts.slice(1).reduce((s, q, i) => s + rad(apart(pts[i], q)) * KM, 0), round = (v) => (Math.round(v / 50) * 50).toLocaleString("en-US") + " km";

/** Everything that follows from where the two cities are. */
function routes(s) {
  const at = spot(s), to = [MID + deg(at[0] / R), back(-at[1] / R)], a = vec(FROM), b = vec(to), red = greatCircle(FROM, to, 120), y0 = mercator(FROM[1]), y1 = mercator(to[1]), flat = range(121, (i) => [lerp(FROM[0], to[0], i / 120), back(lerp(y0, y1, i / 120))]);
  const m = unit(sum(a, b)), n0 = unit(cross(a, b)), n = n0[1] < 0 ? times(n0, -1) : n0, x = cross(n, m), c = times(sum(a, b), 0.5), half = Math.hypot(...sum(a, b, -1)) / 2, H = Math.asin(half); // chord: middle and half length. x runs along it, to the right on the page
  const far = sum(vec(flat[60]), c, -1), w = unit(sum(far, x, -dot(far, x))), up = dot(far, w), side = dot(far, x), yc = (up * up + side * side - half * half) / (2 * up), rr = Math.hypot(half, yc); // the yellow circle goes through both cities and the middle of the yellow line
  const N = cross(w, x), d = dot(c, N), end = Math.atan2(half, -yc), sd = Math.sign(dot(a, x)) || 1;
  return { to, a, b, red, flat, m, n, x, c, H, w, N, d, yc, rr, end, small: (t) => sum(sum(c, x, sd * rr * Math.sin(t)), w, yc + rr * Math.cos(t)), big: (t) => sum(times(m, Math.cos(t)), x, sd * Math.sin(t)) };
}
/** From the front with north up, or turned so the red way faces you, tipped by `tip` degrees to look into the cut. */
function facing(s, q) {
  const to = view(q.n, q.m, s.tip), e0 = vec([MID, 32]); if (s.face <= 0) return aim(e0, unit(sum([0, 1, 0], e0, -e0[1])));
  const e = unit(slerp(e0, to.e, s.face)), up = sum(times(unit(sum([0, 1, 0], e0, -e0[1])), 1 - s.face), to.up, s.face); return aim(e, unit(sum(up, e, -dot(up, e))));
}
const arcOf = (f, a, b, n = 60) => range(n + 1, (i) => f(lerp(a, b, i / n)));

export default {
  ask: "Why does the short way from New York to Tokyo go over Alaska?",
  opening: { map: 0, face: 1, tip: 0, open: 0, ring: 0, cut: 0, pair: 0, behind: 0, tunnel: 0, yellow: 1, beads: 0, names: 1, km: 0, tl: TOKYO[0], tf: TOKYO[1] },
  frame: [-330, -395, 660, 360], tall: [-303, -592, 624, 1171],
  thumb: 0, strip: [1, 3, 4, 7],
  title: { set: { tip: 33, open: 0.72, ring: 1, yellow: 0, names: 0 }, frame: [-214, -300, 428, 545], tall: [-174, -290, 348, 540], room: [0.47, 0.075, 0.985, 0.985], tallRoom: [0, 0.07, 1, 0.815] },
  beats: [
    { say: "On a map, the straight line from New York to Tokyo crosses the Pacific. The red line bends up over Alaska, and it is nearly 2,000 kilometers shorter.", at: "bl", set: { map: 1, face: 0, km: 1 }, tallRoom: [0, 0, 1, 0.86] },
    { say: "Lift both lines off the map and lay them on a globe.", at: "r", set: { face: 0 }, frame: [-212, -212, 424, 460], tall: [-168, -215, 336, 470], tallRoom: [0, 0.13, 1, 0.93] },
    { say: "Turn the globe, and the red line is dead straight. The yellow one bends.", size: "l", at: "bl", set: { km: 1 }, frame: [-200, -46, 400, 196], tall: [-168, -215, 336, 470], tallRoom: [0, 0.1, 1, 0.9] },
    { say: "Let the red line run on. It goes all the way around and cuts the Earth into two equal halves. That makes it a great circle.", at: "l", set: { tip: 16, open: 0.42, ring: 1 }, frame: [-212, -262, 424, 500], tall: [-168, -262, 336, 507], tallRoom: [0, 0.08, 1, 0.885] },
    { say: "Cut a slice along each line. The red cut goes through the middle of the Earth, so its slice is as wide as the Earth. The yellow line is very nearly a flat cut too, but it misses the middle, and its slice is smaller.", at: "bl", set: { tip: 16, open: 0.42, ring: 1, cut: 1, pair: 1 }, frame: [-214, -236, 780, 470], tall: [-206, -216, 412, 740], tallRoom: [0, 0.075, 1, 0.815] },
    { say: "Slide the small slice behind the big one and line up the cities. The smaller circle bulges farther out between them, so the yellow way is longer.", at: "r", set: { tip: 16, open: 0.42, ring: 1, cut: 1, pair: 1, behind: 1 }, frame: [-212, -256, 424, 480], tall: [-168, -250, 336, 470], tallRoom: [0, 0.08, 1, 0.86] },
    { say: "A straight tunnel would be shortest of all. The bigger the circle, the closer its edge stays to the tunnel. No circle on the Earth is bigger than a great circle, so no way over the ground is shorter.", at: "bl", set: { tip: 16, open: 0.42, ring: 1, cut: 1, pair: 1, behind: 1, tunnel: 1, km: 1 }, frame: [-176, -262.5, 352, 176], tall: [-162, -252, 324, 470], tallRoom: [0, 0.07, 1, 0.83] },
    { say: "Beads mark every 1,000 kilometers: 10 on red, 12 on yellow. The great circle is the short way, and it runs over Alaska. It only looks bent because this flat map stretches the far north.", at: "bl", set: { map: 1, face: 0, beads: 1, km: 1 }, frame: [-330, -395, 660, 360], tall: [-303, -592, 624, 1130], tallRoom: [0, 0, 1, 0.83] },
  ],
  play: { say: "Drag Tokyo until the red line and the yellow line become one. Then find the place where the red line saves the most.", at: "bl", set: { map: 1, face: 0, beads: 1, km: 1 }, frame: [-584, -455, 1168, 594], tall: [-303, -592, 624, 1171], tallRoom: [0, 0, 1, 0.86] },
  handles: [{ keys: ["tl", "tf"], ranges: [[-74, 77], [-25, 44]], label: ["Tokyo, east and west", "Tokyo, north and south"], value: (s) => { const q = routes(s), [r, y] = [q.red, q.flat].map((l) => Math.round(km(l) / 50) * 50), n = (v) => v.toLocaleString("en-US"); return `${n(r)} kilometers by the red line, ${n(y)} by the yellow. ${y > r ? `Red saves ${n(y - r)}` : "The two are the same length"}`; }, from: 9, at: spot, drag: (p) => ({ tl: deg(p[0] / R), tf: back(-p[1] / R) }) }],
  draw(g, now, env) {
    // On the way to the map: close or fill up the globe, turn north up, peel, stretch. On the way to the slices: close, open the lid by its front edge, pare it down.
    const { look, tall } = env, u = now.map, filled = u > 0 && now.cut > 0, fill = filled ? phase(u, 0.1, 0.28) : 0, shut = 1 - phase(u, 0, 0.2), k = 1 - phase(u, 0.2, 0.4), level = 1 - phase(u, 0.24, 0.4), sides = LEAN - 90;
    const s = u > 0 ? { ...now, face: (filled ? now.face : clamp(now.face / 0.8)) * k, open: filled ? 0 : now.open * shut, cut: filled ? 1 : 0, tip: filled ? sides : now.tip * k, ring: now.ring * (1 - phase(u, 0, 0.25)) } : now;
    const q = routes(s), peel = phase(u, 0.4, 0.74), stretch = phase(u, 0.64, 1), thick = lerp(5.2, 4.4, u), straw = look.straw, yellow = u > 0 ? q.flat : arcOf(q.small, q.end, -q.end, 80).map((v) => place(unit(v)));
    const lines = [], string = (color, w) => (_, pts) => rope(g, look, pts, color, w), px = g.px;
    if (s.yellow > 0.02) lines.push({ pts: yellow.slice(0, Math.max(2, Math.ceil(yellow.length * s.yellow))), draw: string(straw, thick) });
    if (s.cut > 0 || s.open > 0.002) { if (!filled) halves(g, look, s, q, { lines, thick, tall }); else if (fill < 1) refill(g, look, s, q, { lines, thick, fill, u, tall }); }
    if ((s.open <= 0.002 && s.cut <= 0) || (filled && fill >= 1)) {
      const V = facing(s, q), W = earth({ r: R, lon: peel > 0 || s.face <= 0 ? MID : V.lon, lat: V.lat * level, roll: peel > 0 || s.face <= 0 ? 0 : V.roll, peel, stretch }), a = W.p(FROM), b = W.p(q.to), size = u > 0.5 ? 1 : 0.8;
      if (s.ring > 0.01) lines.push({ pts: arcOf(q.big, q.H, 2 * Math.PI - q.H, 180).map(place), draw: string(null, thick * 0.72) });
      lines.push({ pts: q.red, draw: string(null, thick) }); drawEarth(g, look, W, { lines, shadow: 1, light: level });
      if (s.beads > 0) for (const pts of [q.flat, q.red]) beads(g, look, W, pts, s.beads * phase(u, 0.9, 1));
      if (W.front(FROM) && W.front(q.to)) { for (const p of [a, b]) pin(g, look, p, { h: 34 * size, color: look.brass }); names(g, look, a, b, s.names, tall); }
      const red = q.red.map((p) => W.p(p)), flat = (u > 0 ? q.flat : yellow).map((p) => W.p(p)), here = W.p([-153, 64.8]), near = Math.min(...red.concat(flat).map((p) => dist(p, here))) / px;
      if (u > 0.95) g.label("Alaska", here, { size: 14, bold: true, alpha: (u - 0.95) * 20 * s.names * phase(near, 14, 24) });
      if (s.km > 0.01) { const o = { size: tall || g.env.low ? 14 : 17, bold: true, alpha: s.km * (u > 0 ? phase(u, 0.94, 1) : phase(s.face, 0.9, 1)) * phase(dist(a, b) / px, 105, 145), color: shade(look.paper, 0.3), halo: shade(look.sea, -0.12) }; tag(g, round(km(q.red)), red, flat, thick, o, 0.5); tag(g, round(km(q.flat)), flat, red, thick, o, 0.76); }
    }
  },
  notes: {
    answer: "Because the Earth is round and the map is flat. The shortest way over a ball follows a great circle, a circle that cuts the ball into two equal halves. Between New York and Tokyo it climbs to 70 degrees north and crosses the top of Alaska. Most flat maps stretch the north, so this short way looks long and bent.",
    meet: [
      ["The map on the seat in front", "Flights between Europe and California show a line that climbs over Greenland. The route follows a great circle, nudged aside to catch or dodge the wind."],
      ["Facing Mecca", "Many Muslims in New York pray toward the northeast, although Mecca lies farther south than New York. The great circle to Mecca leaves the city that way."],
      ["The equator", "It is a great circle, and every line from pole to pole is half of one. The other lines of latitude are smaller circles, so following one east or west is a detour."],
      ["An orange", "Slice it through the middle and you get the widest round it has. Any other slice is smaller."],
    ],
    number: ["10,850", "Kilometers from New York to Tokyo by the great circle. Along the straight line on the map it is 12,800."],
    wrong: ["The straight line on the map is the shortest way.", "On most world maps, only along the equator, or due north and south. Anywhere else the map has stretched the ground, and the shortest way comes out bent."],
    about: { name: "Great circle", wiki: "https://en.wikipedia.org/wiki/Great_circle" }, see: ["cartography/mercator-projection", "cartography/latitude-and-longitude"],
  },
};

/** The globe cut along the red circle. As `cut` goes to 1 the lid closes, opens by its front edge, and is pared down to a slice while the lower half drops away. */
function halves(g, look, s, q, { lines, thick, tall }) {
  const V = view(q.n, q.m, s.tip), shut = 1 - phase(s.cut, 0, 0.2), lift = -s.open * 0.62 * R * Math.cos(rad(s.tip)) * shut, far = R * (tall ? 3.8 : 2.6), drop = phase(s.cut, 0.2, 0.66) * far, turned = phase(s.cut, 0.2, 0.74), L = view(q.n, q.m, lerp(s.tip, LEAN - 90, turned)), deep = lerp(1, SLAB, phase(s.cut, 0.42, 0.8)), onLid = s.cut > 0.2;
  g.shadow([24, R * 1.08], R * 1.05, R * 0.16, 0.42 * (1 - phase(s.cut, 0.2, 0.5)));
  const ropes = (W) => { rope(g, look, upto(arcOf(q.big, q.H, 2 * Math.PI - q.H, 120).map(W.on), s.ring), null, thick * 0.72); };
  if (drop < far) g.with({ at: [0, drop] }, () => { piece(g, look, V, q.n, -1, 0, { lines, dim: shut }); if (!onLid) { ropes(V); route(g, look, V, q, thick); cities(g, look, V, q, s.names, tall); } });
  if (s.pair > 0.6) smaller(g, look, s, q, L, { thick, tall });
  if (s.cut > 0.7) foot(g, look, L, q.n, 0, [0, 0], phase(s.cut, 0.7, 1));
  g.with({ at: [0, lift] }, () => piece(g, look, L, q.n, 0, deep));
  if (onLid) { ropes(L); if (s.tunnel > 0) tunnel(g, look, L.on(q.a), L.on(q.b), s.tunnel); route(g, look, L, q, thick); cities(g, look, L, q, s.names * phase(s.cut, 0.8, 1), tall, 1, 7 * phase(s.tunnel, 0, 0.12)); if (s.km > 0.01) lengths(g, look, s, q, L, tall); }
}
/** From the slice back to a whole globe: the rest of the Earth grows out of both of its faces. */
function refill(g, look, s, q, { lines, thick, fill, u, tall }) {
  const V = facing(s, q); g.shadow([24, R * 1.08], R * 1.05, R * 0.16, 0.42 * fill); foot(g, look, V, q.n, 0, [0, 0], 1 - phase(u, 0, 0.12));
  if (u < 0.14) smaller(g, look, { ...s, sink: phase(u, 0, 0.13) }, q, V, { thick, tall });
  piece(g, look, V, q.n, -fill, lerp(SLAB, 1, fill), { lines }); if (fill <= 0) { const back = 1 - phase(u, 0, 0.1); if (back > 0.01) rope(g, look, upto(arcOf(q.big, q.H, 2 * Math.PI - q.H, 120).map(V.on), back), null, thick * 0.72); tunnel(g, look, V.on(q.a), V.on(q.b), back); } route(g, look, V, q, thick); cities(g, look, V, q, 0, tall, 1);
}
const route = (g, look, V, q, thick) => rope(g, look, arcOf(q.big, q.H, -q.H).map(V.on), null, thick);
/** The slice cut along the yellow line: from behind the big one out to its side, then back behind it with the cities in line. */
const HOME = (tall) => (tall ? [26, 356] : [382, 42]);
function smaller(g, look, s, q, L, { thick, tall }) {
  const V = view(q.N, q.w, LEAN - 90), mid = V.on(times(q.N, q.d)), lean = Math.cos(rad(LEAN)), out = phase(s.pair, 0.62, 1), b = s.behind ?? 0, side = HOME(tall), over = [0, -R * lean * (dot(q.c, q.m) + q.yc)], sink = (s.sink ?? 0) * R * 0.5;
  const at = [lerp(lerp(0, side[0], out), over[0], phase(b, 0, 0.8)), lerp(lerp(0, side[1], phase(s.pair, 0.6, 0.94)), over[1], phase(b, 0.25, 1)) + sink];
  foot(g, look, V, q.N, q.d, at, out * (1 - phase(b, 0, 0.5)));
  g.with({ at: sub(at, mid) }, () => {
    const body = piece(g, look, V, q.N, q.d, q.d + THIN), hides = outline(L, q.n, 0, SLAB).map((p) => sub(p, sub(at, mid)));
    g.with({ clip: body }, () => { for (let o = 20; o > 1; o -= 2.4) g.poly(hides.map((p) => [p[0] + o * 0.5, p[1] - o * 0.1]), { fill: look.shadow, stroke: look.shadow, thick: o * 1.3, alpha: 0.052 }); });
    rope(g, look, arcOf(q.small, q.end, 2 * Math.PI - q.end, 90).map(V.on), look.straw, thick * 0.6); rope(g, look, arcOf(q.small, q.end, -q.end, 80).map(V.on), look.straw, thick);
    for (const p of [q.a, q.b]) pin(g, look, V.on(p), { h: 26, color: look.brass });
    if (b < 0.02) names(g, look, V.on(q.a), V.on(q.b), s.names * phase(s.pair, 0.94, 1), tall, 1);
  });
}
/** The shadow at the foot of a standing slice. */
const foot = (g, look, V, N, d, [x, y], k) => { const r = Math.sqrt(1 - d * d), b = y + R * r * Math.cos(rad(LEAN)); g.shadow([x + R * r * 0.12, b + 2], R * r * 0.92, R * 0.1, 0.34 * k); g.shadow([x + 4, b], R * r * 0.42, R * 0.045, 0.5 * k); };
const cities = (g, look, V, q, a, tall, inside = 0, drop = 0) => { for (const p of [q.a, q.b]) pin(g, look, V.on(p), { h: 26, color: look.brass }); names(g, look, V.on(q.a), V.on(q.b), a, tall, inside, drop); };
/** City names: under the pins on a globe or map, inside the edge on a slice. */
function names(g, look, a, b, k, tall, inside = 0, drop = 0) {
  const px = g.px, sd = Math.sign(a[0] - b[0]) || 1, size = g.env.low ? 13 : tall ? 14 : 15, [v0, , v1] = g.env.view, seen = k * (inside ? phase(dist(a, b) / px, 140, 180) : 1); if (seen <= 0.01) return;
  for (const [p, t, m] of [[a, "New York", sd], [b, "Tokyo", -sd]]) { const w = (t.length * size * 0.3 + 8) * px; g.label(t, inside ? [p[0] - m * 24 * px, p[1] + drop + 15 * px] : [clamp(p[0] + 4 * px * m, v0 + w, v1 - w), p[1] + 4 + 15 * px], { size, bold: true, alpha: seen, ...(inside ? { anchor: m > 0 ? "end" : "start", color: look.edge } : { anchor: "middle", color: shade(look.paper, 0.3), halo: shade(look.sea, -0.12) }) }); }
}
/** The three lengths, on the slices: over the yellow edge, under the red edge, under the tunnel. */
function lengths(g, look, s, q, L, tall) {
  const px = g.px, lean = R * Math.cos(rad(LEAN)), top = L.on(q.m)[1], c = L.on(q.c)[1], gap = (tall ? 13 : 18) * px, o = { size: tall ? 15 : g.env.low ? 15 : 19, bold: true, alpha: s.km * phase(s.tunnel, 0.9, 1), color: look.edge };
  g.label(round(km(q.flat)), [0, c - lean * (q.yc + q.rr) - THIN * R * Math.sin(rad(LEAN)) - gap * 0.9], o); g.label(round(km(q.red)), [0, top + 0.045 * lean + gap], o); g.label(round(2 * Math.sin(q.H) * KM), [0, c + 5.2 + gap * (g.env.low ? 0.62 : 1)], o);
}
/** A length written beside a line, where it stands farthest from the other line. Where the two lines are one, it goes `along` the line, and on the near side if the page ends too soon. */
function tag(g, text, pts, other, thick, o, along) {
  const px = g.px, a = pts[0], b = pts.at(-1), n0 = perp(dir(sub(b, a))), off = (p) => (p[0] - a[0]) * n0[0] + (p[1] - a[1]) * n0[1], mean = (l) => l.reduce((v, p) => v + off(p), 0) / l.length, part = mean(pts) - mean(other), sd = Math.sign(part) || 1, n = n0.map((v) => v * sd);
  const best = Math.abs(part) < 9 * px ? pts[Math.round((pts.length - 1) * along)] : pts.slice(20, -20).reduce((m, p, i) => { const v = off(p) * sd - Math.abs(i - 40) * 0.02; return v > m.v ? { v, p } : m; }, { v: -1e9 }).p, w = text.length * o.size * 0.29 * px, gap = thick / 2 + 6 * px + Math.abs(n[0]) * w + Math.abs(n[1]) * o.size * 0.55 * px, p = add(best, n, gap), [v0, , v1] = g.env.view;
  g.label(text, p[0] + w > v1 - 6 * px || p[0] - w < v0 + 6 * px ? add(best, n, -gap) : p, o);
}
/** A bead every 1,000 kilometers. */
function beads(g, look, W, pts, a) {
  let run = 0, next = 1000; for (let i = 1; i < pts.length; i++) { const d = rad(apart(pts[i - 1], pts[i])) * KM; while (run + d >= next) { const t = (next - run) / d, p = W.p([0, 1].map((j) => lerp(pts[i - 1][j], pts[i - 1][j] + (j ? pts[i][1] - pts[i - 1][1] : mod(pts[i][0] - pts[i - 1][0] + 180, 360) - 180), t))); g.circle(p, 4.6, { fill: look.paper, stroke: look.edge, width: 1.2, alpha: a }); next += 1000; } run += d; }
}
