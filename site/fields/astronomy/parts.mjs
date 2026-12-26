// Objects shared by the Astronomy drawings. All of them stand in `space` from engine/solid.mjs:
//   x to the right, y away from you, z up, which is north of the orbits. pitch 0 looks from the side. pitch 90 looks straight down
//   on the north pole, and then everything orbits and spins counterclockwise, as it really does.
// Sizes: Earth r 100, Moon r 27 (true to each other), Sun r 200 (far too small, on purpose). Sunlight comes from the left unless you
// pass `sun`, a point in space: every ball then lights itself from there. Call w.done() to paint.
import { P, TAU, add, clamp, dist, hash, lerp, perp, polar, rad, range, ring, smooth, spread, sub, through, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, space, turned, unit3 } from "../../engine/solid.mjs";

export const TILT = 23.4, EARTH = 100, MOON = 27, SUN = 200, FAR = [-1e6, 0, 0];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** The direction of a place on a globe, from its latitude and longitude in degrees. */
export const dir = (la, lo) => { const c = Math.cos(rad(la)); return [c * Math.cos(rad(lo)), c * Math.sin(rad(lo)), Math.sin(rad(la))]; };

// ---- How any ball is seen: its middle and radius on the page, its own axes, and where its light comes from.
function ball(w, { at = [0, 0, 0], r = 100, sun = FAR, turn = [] }) {
  const o = w.p([0, 0, 0]), e = AXES.map((v) => { const q = w.p(v); return [q[0] - o[0], o[1] - q[1]]; }), k = Math.hypot(e[0][0], e[1][0], e[2][0]), c = w.p(at), R = r * k;
  const see = (n) => [(n[0] * e[0][0] + n[1] * e[1][0] + n[2] * e[2][0]) / k, (n[0] * e[0][1] + n[1] * e[1][1] + n[2] * e[2][1]) / k, dot3(n, w.eye)], F = AXES.map((v) => see(turned(v, turn)));
  return { c, R, see, own: ([x, y, z]) => [0, 1, 2].map((i) => F[0][i] * x + F[1][i] * y + F[2][i] * z), L: see(unit3(add3(sun, at, -1))), page: ([x, y]) => [c[0] + x * R, c[1] - y * R] };
}
// A shape lying on the ball, cut off where the ball turns away. pts are directions as seen (x right, y up, z toward you).
function cut(pts) {
  const s = pts.findIndex((p) => p[2] >= 0), n = pts.length, out = []; if (s < 0) return null;
  let left = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[(s + i) % n], b = pts[(s + i + 1) % n]; if (a[2] >= 0) out.push(a);
    if (a[2] >= 0 !== b[2] >= 0) { const t = a[2] / (a[2] - b[2]), x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), q = Math.atan2(y, x); if (a[2] >= 0) { left = q; out.push([Math.cos(q), Math.sin(q)]); } else { let d = q - left; d -= TAU * Math.round(d / TAU); const m = Math.ceil(Math.abs(d) / 0.06); for (let j = 1; j <= m; j++) out.push([Math.cos(left + (d * j) / m), Math.sin(left + (d * j) / m)]); } }
  }
  return out;
}
const lies = (g, b, rings, o) => { const all = rings.map((r) => cut(r.map(b.own))).filter((r) => r && r.length > 2).map((r) => r.map(b.page)); if (all.length) g.poly(all, o); return all; };
// The visible pieces of a line drawn on the ball. test(direction) can keep only part of it.
const runs = (b, pts, test = () => true) => { const out = []; let cur = []; for (const p of pts) { const v = b.own(p); if (v[2] >= 0 && test(v)) cur.push(b.page(v)); else { if (cur.length > 1) out.push(cur); cur = []; } } if (cur.length > 1) out.push(cur); return out; };
// The part of the ball where the Sun stands lower than s (the sine of its height). s 0 is the exact edge of night.
function dusk(b, s) {
  const lx = Math.hypot(b.L[0], b.L[1]) < 1e-3 ? 1e-3 : b.L[0], ly = b.L[1], lz = b.L[2], h = Math.hypot(lx, ly), q = Math.sqrt(1 - s * s), k = (-s * lz) / (q * h), disc = ring([0, 0], 1, 90);
  const at = (f) => { const c = (q * Math.cos(f)) / h, v = (q * Math.sin(f) * lz) / h; return [s * lx - c * ly - v * lx, s * ly + c * lx - v * ly]; };
  if (k >= 1) return lz < s ? [disc] : null;
  if (k <= -1) { const inner = range(72, (i) => at((i / 72) * TAU)); return lz < 0 ? [inner] : [disc, inner]; }
  const f = Math.asin(k), edge = range(49, (i) => at(lerp(f, Math.PI - f, i / 48))), e = edge.at(-1), back = Math.atan2(-ly, -lx), half = Math.acos(clamp(-(e[0] * lx + e[1] * ly) / h, -1, 1));
  return [[...edge, ...range(41, (i) => polar(1, back + half * (1 - i / 20)))]];
}
function night(g, look, b, deep, soft = 0.17) {
  if (deep <= 0) return; const D = clamp(deep, 0, 0.985), fill = mix(look.edge, look.ground, 0.4), n = Math.round(clamp((b.R / g.px) * soft, 2, 48));
  // light that lies in the page has a straight edge of night, and one gradient draws it
  if (Math.abs(b.L[2]) < 4e-3) { const u = [b.L[0], -b.L[1]], at = (h) => add(b.c, u, h * b.R); return g.circle(b.c, b.R, { fill: g.linear(at(soft), at(-soft), range(17, (i) => [i / 16, alpha(fill, D * smooth(i / 16))])) }); }
  // otherwise thin sheets of shade. Each one darkens the ground by the same small step, so no edge shows, and together they fall as smoothly as a real sunset
  for (let i = 0; i < n; i++) { const d = dusk(b, 2 * soft * Math.sin(Math.asin(1 - (2 * i + 1) / n) / 3)); if (d) g.poly(d.map((r) => r.map(b.page)), { fill, alpha: D / (n - D * i), rule: "evenodd" }); }
}
// Light caught along the sunlit edge, fading outward over `wide` radii.
function halo(g, b, color, wide, a) {
  const h = Math.hypot(b.L[0], b.L[1]) || 1e-6, u = [b.L[0] / h, -b.L[1] / h], side = clamp(h * 1.6), n = Math.round(clamp((b.R * wide) / g.px / 2, 2, 12)), th = (b.R * wide) / n;
  for (let i = 0; i < n; i++) { const k = a * (1 - i / n) ** 2.2, R = b.R + (i + 0.5) * th, o = { thick: th * 1.08, blend: "screen" }; if (side > 0.02) g.circle(b.c, R, { ...o, stroke: g.linear(add(b.c, u, -R), add(b.c, u, R), [[0.48, alpha(color, 0)], [0.75, alpha(color, k * 0.7 * side)], [1, alpha(color, k * side)]]) }); if (side < 0.98) g.circle(b.c, R, { ...o, stroke: color, alpha: k * 0.45 * (1 - side) }); }
}
const blob = (la, lo, h, wd, seed = 1, n = 44) => range(n, (i) => { const a = (i / n) * TAU, k = 1 + 0.15 * wobble(i * 0.3, seed) * Math.min(1, i / 6, (n - i) / 6); return dir(clamp(la + h * k * Math.sin(a), -89, 89), lo + (wd * k * Math.cos(a)) / Math.max(0.25, Math.cos(rad(la)))); });

// ---- The Earth. Real coastlines (Natural Earth, public domain), about half a degree fine.
const COAST = "000b0k0c1809220a1h0d1i0g1a0i1n0h1v0j1d0m170q1l0p1w0r1y0u3o0x3r0v4f0t490z4n0x500x520z5s0w660y6a10691a6s1h6t1g6k1e6k1c6d186m0x630r5q0r5x0o5o0n5r0k6s0e780h7m0g8f0j8d0l810l800n8u0s950v940x9f11a011af14am12ar14bi13bw17c514d11cdf18dk19du18ds10dw0ze414eb15em1aeu1aew1cez1afc19fj1afq1dfw1agb1cgo19gu1bhi1chi1dhn1ai31aia17il17iz13ji11j30sja0mj00miw0ijf0cjx0b 68206e1z681x5z1z5v2262206523 jm2qjo2pjm2kjj2kjf2fj92g jp30ju2wjx2xjq2pjq2sjo2tjp2xjl33 0043jx42jy430044 cs49ct45cr45cm3mcj3lcg3mcf3tch3wch44cn47cq4c hz48i346i53yia3vii3kii39ib2wi52ui22whz2uht2whr30ho31ho33hm31ho36hk32hh37hb39h038gv34go34gh32ge34gg38gd3egb3kgb3lgc3jgb3ngc3sgc3rgh3vgq3xgu43gw42gv43gz48h248h746h94bhd4chc4dhd4ehj4chl4chm4bhj46hs41hv46hw4ehy4e g14mg64ngf4jg54kfv4mfw4o hg4yhh4uhj4thp4xi14si74oi64li94iie4fi84gi14lhx4hhq4khn4jhp4lho4phf4the4shc4uhf4whc4wh94yhd4z gy53gv50go50gq4xgv4zgr4wgu4pgs4pgt4rgr4rgq4vgp4ugp4pgn4pgn4tgm4ugo51gq53 fw4oft4ofp4sfh54fb5afb5bff5afs50fr4zfw4u gk54gm52gk52gg4sge4sgb4ug44ug251g354g654g755ga56gi5egm5bgj56 h15hh15eh05dh05fgz5egz5bgw5cgv5ggu5fgs5egt5ggz5igz5k gr61gs61gt5ygr5tgw5sgw5pgv5qgp5sgq5tgo5ugo5xgp5wgp61 5l6a5w655o645q655n675e695a685f6a hu72ht6yhm6xhk6vhi6xha6whc6uh96qh76vhd6zhj6zhl73hn72hr74ht7ahv7bhw78 i07gi37hi37fhy7chv7dhu7bhs7bhs7dhv7fhw7j 6w7t6u7s727p727l707m707o6x7m6v7n6p7n6t7t6w7v 9u899s879w879u84a37xa37v9q7s9t7v9p7w9s7x9r7z9u809q849p839o869q89 978p998m8z8j8q8k8s8l8o8m8s8m8n8n8p8p8v8n 008u0b8p0b8q0g8q0k8o0f8n0e8l038o008mk08mjv8ljy8hjn8fjh8cje8dj38cj088j287j082iq7uio86j38ej58hiw8div8gip8fik8cim8aif8aif8bic8bhw8ahi81ho80hs80hv7who7lhi7fhf7ehd7fh378h772h66yh16xh071h272gx74gz77gx78gq76gs79gr7agk76gj75gm73gt73gm6ygs6rgr6kgl6dgg6ag667g565g467g167fw64fv62g25vg35rg25nfu5hfu5kfr5lfp5ofm5pfm5rfk5rfi5ifq5bfs53fn56fk5dfh5hfh5gfi5nfe5yfb5vf85wf960f36af16af168eu67et64ek5xeh5weg5leb5ge35we167dx66dp6fdf6ed76fd56id16hcv6kcs6oco6ocu6ecu6gcv6gcw6cd06cd56hd66cdc69d864d762d35ycx5xcw5vcp5scf5pcd5yc667c56bbx6kby6nbw6jbt6obz6ac268c361c75wcf5pcd5nch5lcu5ocu5lcn58c94vc64rc64jc94eca47c844by3wbz3obt3lbt3fbo3abg34b934b332b034b039au3iat3sao40ao47ar4caq4jao4qai4yak56ah5aaf59ac59a95d9w599r5a9k599b5f965m935o915t94609268976h9h6o9h6t9o709w6ya371aj73am72al6wb26pb46sb76ubm6qbx6rc071bt70bj71bg77bm7abv7cc57acb7bcb7dc17ic67nby7lc17ibw7hbt7jbv7kbp7lbj7dbm7abh78be7abb79bc78b979bc74ba73ba71b772b379b37caq7jap7gb178ay79ay76aw74av78ai7had7ea67ea67ca27aa0759w719p709n729i729h7e9k7f9w7f9x7g9y7k9r7p9x7p9w7s9y7ra37sa97yag7zah86al87aj83am80ap81as80az82b381b782b787bc86bb8abm8cbk8dba8cb78db78ibf8mbc8ob08hay8fb28caw84aq83al8bah89ab89aa8gb28wbk8ybr8xbq8vc98sc88pbu8pc28kc28mc78lcc8pcg8ocf8tcl8scl8pcz8ucz8sda8udc8tdd8wdt8sdp8ydw92e290e18oe68se28ze592e98yeb91ej8zeh93eu94eu96fm99ft9bfy99g699gc98g394gu92gv93h293hb8yhd90hs8zht92ib90ii8yiu8yiy8vjc8vjf8tjh8wjx8v cq7bct79cq76cq73cx71d072cy7ad17acz7ccy7cct7hcy7jcy7mcu7mcl7h 4z8v558q598w5f8v5h8r5d8p588p4u8g4r8a4u8a4v865f825g7z5k7u5n7x5k815r855n8a5p8c5o8h5w8h658e658a69886f8d6k856t816x7w6o7s6b7s627m6e7q6g7p6e7o6f7k6l7k6n7m6o7k6d7f6c7h6f7j6a7i637e647b5x7a607a5w7a5u765t775u755s725r765r745q745t6z5h6r5k6i5j6e5h6g5c6o526p526n506m4s6n4n6l4l6j4k694n634r604w614y634z665667525w5a5w5d5v5c5m5h5i5l5j5q5h5u5m605p625o605n615i625k615m645o685l6e5k6k5l6j5l6j5k6u5c705c7558785377507b507b4y7c4z7i4x7j4v7s4u814q834l824i7v4a7t407q3s7o3q7d3m7a3f70336w326r346u2y6q2v6j2u6k2r6e2q6e2o6g2o6d2i692h692f6d2e66276823622261205t255t2b5w2e5t2f5v2k5y2j5z2n5x2o5v2m5x2y6137643w61415s475k4m5h4o5h4r5k4v5i4w5i4y5q585o5h5l5i5i5e595k555r4y5s4r5w4n5v49614564446a3x6f3o6r3m6s3n6o3x6b3w6a3s6d3r6g3m6j3o6l3h6u3b6x3379337o367o377m367q2x7u2k881u8e1l8a1n8f17840u8119871a8a1089108b0w8c0s8f0v8i128k128m0u8l0o8n0v8p118o0q8t1b8z2f8u2w8x308v338w338v398w3m8u3o8t3l8s3w8s3y8r408t448u4d8r4j8s4l8t4o8r4s8u4n8w4q90 3o923u913w92408z3z9245914e8v4b8u428u3p8t3k8u3h8w3r8x3g8x3k8z3d8z 579258915f945i905o925w8z608z688w6a8u668t6k8q6g8m688p6f8j6e8h668j6c8g5u8l5n8l5o8n5w8n5y8r5m8w538x509053935894 d78xcz8ycv90d897du99d995d391 679m6k9l629g5q9f5t9d5k9a5o9a5j985199539c5a9b549d5a9f569h5g9h559h4x9k5l9m 8i9n8u9l899k8q9k8q9i949k9c9j8w9g919g8z9a8t998x958p938r908m918s8x8l8z8j8w8r8w7s8n7m8h7l8c7i8c7b8e758j708q768w6z8v6z8y758x6w8z6t956l986798619a6a9b5y9d6d9f689g6n9k779l7j9j7e9l7l9m";
let LAND; const lands = () => (LAND ??= COAST.split(" ").map((s) => { const q = range(s.length / 4, (i) => [parseInt(s.slice(i * 4, i * 4 + 2), 36) / 2 - 180, parseInt(s.slice(i * 4 + 2, i * 4 + 4), 36) / 2 - 90]), lo = q.reduce((a, p) => a + p[0], 0) / q.length, la = q.reduce((a, p) => a + p[1], 0) / q.length; return { pts: q.map(([x, y]) => dir(y, x)), seam: q.map((p) => Math.abs(p[0]) > 179.4), kind: la < -62 || (la > 70 && lo > -60 && lo < -20) ? "ice" : la > 40 && la < 43 && lo > 49 && lo < 54 ? "lake" : "land" }; }));
const DRY = [[23, 8, 9, 24], [23, 45, 8, 11], [-25, 132, 9, 14], [42, 85, 6, 20], [36, -110, 7, 8], [-24, 20, 7, 6], [31, 62, 6, 9], [-32, -68, 14, 4]], GREEN = [[-5, -61, 11, 14], [1, 20, 8, 12], [58, 100, 8, 42], [55, -100, 7, 26], [38, -82, 8, 7], [52, 22, 8, 16], [18, 101, 10, 7], [28, 113, 8, 9], [0, 113, 5, 6], [21, 80, 8, 5]];
const taper = (n, mid, wide) => { const c = range(n, (i) => mid(i / (n - 1))), side = (s) => c.map((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = (s * wide * Math.sin(Math.PI * clamp(i / (n - 1), 0.02, 0.98)) ** 0.7) / h; return [p[0] - (b[1] - a[1]) * k, p[1] + (b[0] - a[0]) * k]; }); return [...side(1), ...side(-1).reverse()]; };
const CLOUDS = [
  ...range(34, (i) => { const la = [-54, 4, 47, -40, 60, -10, 33, -47][i % 8] + spread(i, 41) * 6, lo = hash(i, 43) * 360, bend = -Math.sign(la) * 0.012 * hash(i, 45), tip = 0.2 * spread(i, 49), k = Math.cos(rad(la)); return range(3 + Math.floor(hash(i, 46) * 5), (j) => { const l = 5 + 15 * hash(i * 9 + j, 47), x = spread(i * 9 + j, 48) * 7, y = la + (j - 2.5) * 1.5; return taper(11, (u) => { const v = x + (u - 0.5) * 2 * l; return [lo + v / k, y + tip * v + bend * v * v]; }, 0.45 + 0.75 * hash(i * 9 + j, 50)); }); }).flat(),
  ...[[24, -52, 7], [-20, 78, 6.5], [17, 134, 6], [-44, -110, 8]].flatMap(([la, lo, R]) => range(3, (arm) => taper(22, (u) => { const a = Math.sign(la) * (-u * 4.6 + (arm * TAU) / 3), r = R * (0.06 + 0.94 * u); return [lo + (r * Math.cos(a)) / Math.cos(rad(la)), la + r * Math.sin(a)]; }, R * 0.15))),
].map((c) => c.map(([lo, la]) => dir(la, lo)));
const CITIES = [[40.7, -74], [34, -118], [41.9, -87.6], [29.8, -95.4], [33.7, -84.4], [25.8, -80.2], [19.4, -99.1], [43.7, -79.4], [4.7, -74], [-12, -77], [-23.5, -46.6], [-22.9, -43.2], [-34.6, -58.4], [-33.4, -70.7], [51.5, 0], [48.9, 2.3], [40.4, -3.7], [52.5, 13.4], [41.9, 12.5], [41, 29], [55.8, 37.6], [30, 31.2], [6.5, 3.4], [-26.2, 28], [-1.3, 36.8], [24.7, 46.7], [35.7, 51.4], [24.9, 67], [28.6, 77.2], [19, 72.9], [13, 80.2], [22.6, 88.4], [13.8, 100.5], [1.3, 103.8], [-6.2, 106.8], [14.6, 121], [22.3, 114.2], [31.2, 121.5], [39.9, 116.4], [37.6, 127], [35.7, 139.7], [34.7, 135.5], [-33.9, 151.2], [-37.8, 145]];
const own = ({ tilt = TILT, lean = 180, spin = 0 }) => [["z", spin - lean], ["y", tilt], ["z", lean]];
/** A place on the Earth `E` (the same object you pass to earth), `up` units above the ground, as a point in space. */
export const onEarth = (E, la, lo, up = 0) => add3(E.at ?? [0, 0, 0], turned(dir(la, lo), own(E)), (E.r ?? EARTH) + up);
/** The spin that turns longitude `lo` to face the point `to` in space. facing(E, 0, sun) makes it noon in Greenwich. */
export const facing = (E, lo, to) => { const d = add3(to, E.at ?? [0, 0, 0], -1), v = turned(d, [["z", -(E.lean ?? 180)], ["y", -(E.tilt ?? TILT)], ["z", E.lean ?? 180]]); return (Math.atan2(v[1], v[0]) * 180) / Math.PI - lo; };
/** Sine of the Sun's height above the horizon at a place: 1 straight overhead, 0 at sunrise, negative at night. Also how strongly sunlight lands. */
export const sunHeight = (E, la, lo) => dot3(turned(dir(la, lo), own(E)), unit3(add3(E.sun ?? FAR, E.at ?? [0, 0, 0], -1)));
/** Hours of daylight at a latitude when the Sun stands over latitude `over` (23.4 in June, -23.4 in December). */
export const daylight = (la, over) => (24 / Math.PI) * Math.acos(clamp(-Math.tan(rad(la)) * Math.tan(rad(over)), -1, 1));

/** The Earth. o: { at, r, sun, tilt (23.4), lean (the compass direction in the orbit plane its north end leans toward, in degrees:
 *  180 leans left, 0 leans right), spin (degrees, counterclockwise), axis 0-1 (brass axle), grid 0-1 (latitude lines), clouds 0-1,
 *  cities 0-1 (lights on the night side), night 0-1 (how dark), air 0-1, alpha, layer } */
export function earth(w, look, o = {}) {
  const { g } = w, { at = [0, 0, 0], r = EARTH, axis = 0, grid = 0, clouds = 1, cities = 0, night: deep = 0.9, air = 1 } = o, b = ball(w, { ...o, at, r, turn: own(o) }), q = b.R / g.px, north = b.own([0, 0, 1]);
  const rod = (s, front) => { if (axis <= 0 || north[2] * s >= 0 !== front) return; const a = add(b.c, [north[0] * s, -north[1] * s], b.R * (front ? 0.985 : 0.9)), e = add(b.c, [north[0] * s, -north[1] * s], b.R * lerp(1, 1.36, axis)); g.line([a, e], { stroke: look.edge, thick: b.R * 0.034 + 2 * g.px, cap: "butt", alpha: axis }).line([a, e], { stroke: look.brass, thick: b.R * 0.034, cap: "butt", alpha: axis }).line([add(a, [-b.R * 0.007, 0]), add(e, [-b.R * 0.007, 0])], { stroke: shade(look.brass, 0.5), thick: b.R * 0.008, cap: "butt", alpha: axis }); g.circle(e, b.R * 0.034, { fill: shade(look.brass, 0.12), stroke: look.edge, width: 1, alpha: axis }); };
  return w.paint(at, () => g.with({ alpha: o.alpha }, () => {
    rod(1, false); rod(-1, false);
    if (air > 0) halo(g, b, mix(look.sea, look.cream, 0.4), 0.13, 0.8 * air);
    const lit = [b.c[0] + b.L[0] * b.R * 0.55, b.c[1] - b.L[1] * b.R * 0.55];
    g.circle(b.c, b.R, { fill: g.radial(b.c, b.R * 1.5, [[0, shade(look.sea, 0.24)], [0.45, look.sea], [1, shade(look.sea, -0.34)]], lit) });
    if (q > 26) {
      const all = lands(), shape = (k) => all.filter((l) => l.kind === k).map((l) => l.pts);
      if (q > 50) lies(g, b, shape("land"), { stroke: shade(look.sea, 0.3), thick: b.R * 0.022, alpha: 0.42 });
      const L = lies(g, b, shape("land"), { fill: look.land });
      if (L.length && q > 50) g.with({ clip: L }, () => { for (const [i, d] of DRY.entries()) lies(g, b, [blob(...d, i + 3)], { fill: mix(look.land, look.cream, 0.42), alpha: 0.8 }); for (const [i, d] of GREEN.entries()) lies(g, b, [blob(...d, i + 23)], { fill: mix(look.land, look.sea, 0.42), alpha: 0.62 }); });
      lies(g, b, shape("lake"), { fill: look.sea }); lies(g, b, shape("ice"), { fill: shade(look.cream, -0.04) });
      if (q > 50) for (const l of all) if (l.kind !== "lake") g.line(runs(b, [...l.pts, l.pts[0]].map((p, i) => (l.seam[i % l.pts.length] ? null : p)).filter(Boolean)), { stroke: look.edge, width: 0.9, alpha: 0.62 });
      if (grid > 0) { g.line([-60, -30, 0, 30, 60].flatMap((la) => runs(b, range(121, (i) => dir(la, i * 3)))), { stroke: look.cream, width: 0.8, alpha: 0.34 * grid }); g.line(range(12, (i) => i * 30).flatMap((lo) => runs(b, range(51, (i) => dir(-75 + i * 3, lo)))), { stroke: look.cream, width: 0.7, alpha: 0.2 * grid }); }
      if (clouds > 0) { if (q > 60) g.with({ at: [-b.L[0] * b.R * 0.014, b.L[1] * b.R * 0.014], alpha: 0.2 * clouds }, () => lies(g, b, CLOUDS, { fill: look.edge })); lies(g, b, CLOUDS, { fill: look.cream, alpha: 0.9 * clouds }); }
    }
    night(g, look, b, deep);
    if (cities > 0 && q > 40) for (const [i, [la, lo]] of CITIES.entries()) { const v = b.own(dir(la, lo)), k = -dot3(v, b.L); if (v[2] < 0.08 || k < 0.02) continue; const p = b.page(v), a = cities * clamp(k * 7) * clamp(v[2] * 3), s = b.R * (0.011 + 0.009 * hash(i, 61)); g.glow(p, s * 3.4, look.light, 0.5 * a).circle(p, s * 0.55, { fill: look.light, alpha: a }); for (let j = 0; j < 4; j++) g.circle(add(p, polar(s * (1.1 + 1.6 * hash(i * 9 + j, 62)), hash(i * 9 + j, 63) * TAU)), s * 0.26, { fill: look.light, alpha: a * 0.75 }); }
    g.circle(b.c, b.R, { stroke: look.edge, width: q > 40 ? 1.2 : 0.8 });
    if (air > 0) halo(g, { ...b, R: b.R * 0.985 }, mix(look.sea, look.cream, 0.75), 0.015, 0.7 * air);
    rod(1, true); rod(-1, true);
  }), { layer: o.layer });
}
/** A circle of latitude on the Earth `E`, drawn over it. The sunlit part and the night part take their own colors.
 *  o: { day, dark (colors), thick (world units), alpha, over (how far above the ground) } */
export function latitude(w, look, E, la, o = {}) {
  const { g } = w, b = ball(w, { ...E, r: E.r ?? EARTH, turn: own(E) }), pts = range(361, (i) => dir(la, i)), { thick = (E.r ?? EARTH) * 0.022, alpha: a = 1 } = o;
  return w.paint(E.at ?? [0, 0, 0], () => { for (const [c, test] of [[o.dark ?? mix(look.cream, look.ground, 0.55), (v) => dot3(v, b.L) < 0], [o.day ?? look.light, (v) => dot3(v, b.L) >= 0]]) { const l = runs(b, pts, test); g.line(l, { stroke: look.edge, thick: thick + 2 * g.px, alpha: a * 0.7, cap: "butt" }).line(l, { stroke: c, thick, alpha: a, cap: "butt" }); } }, { layer: E.layer, nudge: -(E.r ?? EARTH) * 0.01 });
}

// ---- The Moon, with its real dark plains and best known craters. Longitude 0 is the middle of the side we see.
const SEAS = [[33, -17, 16, 18], [28, 17, 9.5, 11], [9, 31, 11, 13], [17, 59, 6.5, 8.5], [-6, 51, 12, 8], [-15, 35, 5.5, 5.5], [22, -53, 21, 14], [1, -46, 16, 15], [-20, -16, 9, 12], [-24, -39, 6.5, 6.5], [-9, -24, 6, 7], [57, -4, 3.4, 19], [13, 4, 4, 5], [8, -31, 7, 8], [2, 0, 3, 4], [27, 148, 4.5, 4.5], [-19, -93, 4.5, 4.5], [-34, 164, 4, 5], [-20, 129, 2.6, 2.6]];
const NAMED = [[-43, -11, 2, 1], [10, -20, 2, 1], [8, -38, 1.1, 1], [24, -47, 1.1, 1], [52, -9, 2, 0], [-58, -14, 4, 0], [-9, -2, 2.8, 0], [-9, 61, 2.4, 0], [-11, 26, 2, 0], [-25, 60, 3, 0], [-44, -55, 3.6, 0], [-5, -68, 3, 0], [46, 44, 2, 0], [-34, 5, 3, 0], [-41, 14, 2.6, 0]];
const inSea = (la, lo) => SEAS.some(([a, o, h, k]) => ((la - a) / h) ** 2 + (((lo - o) * Math.cos(rad(a))) / k) ** 2 < 1);
const PITS = [...NAMED, ...range(430, (i) => { const la = (Math.asin(spread(i, 71)) * 180) / Math.PI, lo = spread(i, 72) * 180; return [la, lo, 0.7 + 4.2 * hash(i, 73) ** 5, 0]; }).filter(([la, lo], i) => !inSea(la, lo) || i % 9 === 0)].map(([la, lo, r, rays]) => ({ v: dir(la, lo), r: Math.sin(rad(r)), rays }));
/** The Moon. o: { at, r, sun, earth (a point: the near side always faces it), or turn (degrees, if it should not), night 0-1, alpha, layer } */
export function moon(w, look, o = {}) {
  const { g } = w, { at = [0, 0, 0], r = MOON, earth: to = [0, 0, 0], night: deep = 0.94 } = o, a = o.turn ?? (Math.atan2(to[1] - at[1], to[0] - at[0]) * 180) / Math.PI, b = ball(w, { ...o, at, r, turn: [["z", a]] }), q = b.R / g.px, C = look.moon;
  return w.paint(at, () => g.with({ alpha: o.alpha }, () => {
    const lit = [b.c[0] + b.L[0] * b.R * 0.5, b.c[1] - b.L[1] * b.R * 0.5]; halo(g, b, look.cream, 0.05, 0.3);
    g.circle(b.c, b.R, { fill: g.radial(b.c, b.R * 1.45, [[0, shade(C, 0.22)], [0.5, C], [1, shade(C, -0.24)]], lit) });
    if (q > 9) lies(g, b, SEAS.map((s, i) => blob(...s, i + 90)), { fill: mix(shade(C, -0.36), look.ground, 0.14), alpha: 0.62 });
    if (q > 30) for (const p of PITS) {
      const v = b.own(p.v), k = dot3(v, b.L), s = p.r * b.R; if (v[2] < 0.04 || k < -0.06 || s < 0.9 * g.px) continue;
      const c = b.page(v), rot = Math.atan2(-v[1], v[0]), t = [b.L[0] - v[0] * k, -(b.L[1] - v[1] * k)], low = clamp(1.05 - k), d = add(c, t, -s * 0.3 * low);
      if (p.rays && q > 60) g.poly(range(26, (i) => { const f = (i / 26) * TAU + hash(i, 81) * 0.3, out = (h, m) => b.page(b.own(unit3(add3(p.v, unit3([-Math.cos(h) * p.v[1] - Math.sin(h) * p.v[2] * p.v[0], Math.cos(h) * p.v[0] - Math.sin(h) * p.v[2] * p.v[1], Math.sin(h) * (1 - p.v[2] ** 2)]), p.r * m)))); return [out(f - 0.05, 1.2), out(f, 3 + 13 * hash(i, 82) ** 2), out(f + 0.05, 1.2)]; }), { fill: shade(C, 0.6), alpha: 0.4 });
      g.ellipse(c, s * v[2], s, { fill: shade(C, -0.42), alpha: 0.3 + 0.5 * low }, rot).ellipse(d, s * 0.8 * v[2], s * 0.8, { fill: shade(C, p.rays ? 0.3 : 0.06), alpha: 0.8 }, rot);
      if (s > 2.5 * g.px) { const f = Math.atan2(-t[1], -t[0]), e = range(13, (i) => { const z = f + lerp(-1.2, 1.2, i / 12) - rot, x = s * v[2] * Math.cos(z), y = s * Math.sin(z); return add(c, [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)]); }); g.line(e, { stroke: shade(C, 0.6), thick: s * 0.13, alpha: 0.35 + 0.5 * low }); }
    }
    night(g, look, b, deep, 0.1); g.circle(b.c, b.R, { stroke: look.edge, width: q > 30 ? 1.1 : 0.8 });
  }), { layer: o.layer });
}
/** The Moon as we see it from Earth, face on, at page point c. phase in degrees: 0 new, 90 first quarter (right half lit), 180 full, 270 last quarter. */
export const moonSeen = (g, look, c, r, phase, o = {}) => moon(space(g, { yaw: 0, pitch: 0, at: c }), look, { r, earth: [0, -1, 0], sun: [Math.sin(rad(phase)) * 1e6, Math.cos(rad(phase)) * 1e6, 0], ...o }).done();

// ---- The Sun
const GRAIN = range(1100, (i) => { const u = Math.sqrt(hash(i, 11)) * 0.985, f = hash(i, 12) * TAU, z = Math.sqrt(1 - u * u); return { p: [u * Math.cos(f), u * Math.sin(f)], f, z, s: 0.007 + 0.011 * hash(i, 13) }; });
const SPOTS = [[-0.42, 0.3, 0.05], [-0.31, 0.27, 0.026], [0.36, -0.24, 0.042], [0.46, -0.2, 0.02], [0.1, 0.36, 0.018]];
const ARMS = [[24, 0.4, 2.5], [152, 0.42, 2.75], [196, 0.36, 2.35], [226, 0.24, 1.75], [322, 0.38, 2.5], [352, 0.2, 1.9], [62, 0.22, 1.6]].map(([d, h, t]) => [rad(d), h, t]);
const HAIR = range(560, (i) => { const f = ((i + 0.6 * spread(i, 21)) / 560) * TAU; let best = null; for (const [a, h, t] of ARMS) { let d = f - a; d -= TAU * Math.round(d / TAU); if (Math.abs(d) < h && (!best || Math.abs(d) / h < Math.abs(best.d) / best.h)) best = { a, h, t, d }; } const end = best ? 1 + (best.t - 1) * (1 - 0.72 * (Math.abs(best.d) / best.h) ** 0.8) * (0.6 + 0.4 * hash(i, 22)) : 1.12 + 0.42 * hash(i, 23); return range(15, (j) => { const r = lerp(1, end, j / 14), u = best ? clamp((r - 1) / (best.t - 1)) : 0; return polar(r, -(best ? best.a + best.d * (1 - u) ** 0.75 : f + 0.1 * (r - 1) * Math.sin(2 * f))); }); });
/** The Sun's faint outer light, which shows only when something covers the disc. c and R are on the page. o: { strength 0-1 } */
export function corona(g, look, c, R, { strength = 1 } = {}) {
  if (strength <= 0) return g; const C = mix(look.cream, look.light, 0.35), on = (k, a) => alpha(k, a * strength);
  g.glow(c, R * 3.1, mix(look.cream, look.sea, 0.25), 0.3 * strength);
  g.circle(c, R * 1.7, { fill: g.radial(c, R * 1.7, [[0, on(C, 0.95)], [0.05, on(C, 0.8)], [0.22, on(C, 0.36)], [0.55, on(C, 0.1)], [1, on(C, 0)]], c, R * 0.98), blend: "screen" });
  return g.line(HAIR.map((h) => h.map((p) => add(c, p, R))), { stroke: g.radial(c, R * 2.8, [[0, on(C, 0.95)], [0.12, on(C, 0.75)], [0.5, on(C, 0.34)], [1, on(C, 0.04)]], c, R), width: 0.9, cap: "butt" });
}
/** The Sun. o: { at, r, corona 0-1, shine 0-1 (glow around it), spots 0-1, flares 0-1, layer } */
export function sun(w, look, o = {}) {
  const { g } = w, { at = [0, 0, 0], r = SUN, shine = 1, spots = 1, flares = 1 } = o, b = ball(w, { at, r }), { c, R } = b, q = R / g.px;
  return w.paint(at, () => g.with({ alpha: o.alpha }, () => {
    if (shine > 0) g.glow(c, R * 3.4, look.sun, 0.42 * shine).glow(c, R * 1.9, look.light, 0.5 * shine);
    corona(g, look, c, R, { strength: o.corona ?? 0 });
    if (flares > 0 && q > 40) for (const [f, sp, k] of [[207, 0.12, 0.13], [198, 0.05, 0.05], [121, 0.075, 0.09], [313, 0.1, 0.1], [52, 0.06, 0.07], [84, 0.035, 0.04]]) for (let i = 0; i < 5; i++) { const m = 1 - i * 0.16; g.line(range(25, (j) => { const h = (Math.PI * j) / 24; return polar(R * (0.99 + k * (1 - i * 0.2) * Math.sin(h)), rad(f) + sp * (m * 0.35 + 0.65) * Math.cos(h) + (0.5 - 0.12 * i) * k * Math.sin(h) ** 2, c); }), { stroke: shade(look.rust, i % 2 ? 0.05 : 0.3), thick: R * 0.007, alpha: 0.9 * flares }); }
    g.circle(c, R, { fill: g.radial(c, R, [[0, mix(look.sun, look.light, 0.85)], [0.5, mix(look.sun, look.light, 0.5)], [0.82, look.sun], [0.96, mix(look.sun, look.rust, 0.45)], [1, mix(look.sun, look.rust, 0.7)]]) });
    if (q > 50) for (const [m, col, a] of [[0, shade(look.light, 0.4), 0.3], [1, look.rust, 0.16]]) g.poly(GRAIN.filter((_, i) => i % 2 === m).map((n) => range(6, (k) => { const h = (k / 6) * TAU, x = n.s * n.z * Math.cos(h) * (1 + 0.3 * Math.sin(k * 2.4 + n.f)), y = n.s * 1.5 * Math.sin(h); return [c[0] + R * (n.p[0] + x * Math.cos(n.f) - y * Math.sin(n.f)), c[1] + R * (n.p[1] + x * Math.sin(n.f) + y * Math.cos(n.f))]; })), { fill: col, alpha: a });
    if (spots > 0 && q > 40) for (const [x, y, s] of SPOTS) { const p = [c[0] + x * R, c[1] - y * R], z = Math.sqrt(1 - x * x - y * y), f = Math.atan2(-y, x), fringe = (k) => range(40, (i) => { const h = (i / 40) * TAU, m = k * s * R * (1 + 0.1 * Math.sin(h * 3 + x * 30) + 0.05 * Math.sin(h * 5)), X = m * z * Math.cos(h), Y = m * Math.sin(h); return add(p, [X * Math.cos(f) - Y * Math.sin(f), X * Math.sin(f) + Y * Math.cos(f)]); }); g.poly(fringe(1.25), { fill: look.rust, alpha: 0.3 * spots }).poly(fringe(1), { fill: look.rust, alpha: 0.75 * spots }).poly(fringe(0.55), { fill: shade(look.rust, -0.72), alpha: spots }); }
    if (shine > 0) g.circle(c, R * 1.004, { stroke: mix(look.sun, look.light, 0.7), thick: R * 0.01, alpha: 0.8 * shine });
  }), { layer: o.layer });
}

// ---- Light and shadow, drawn straight on the page (get page points with w.p)
/** Sunlight from a to b, engraved in fine lines. o: { half and half2 (half its width at each end), gap and gap2 (a shadow down its middle, half its width),
 *  rays (how many lines; leave it out and they keep about 7 pixels apart at any zoom), alpha, body (0-1, how solid), t (seconds, sends bright pulses along it), dash (their spacing) } */
export function sunbeam(g, look, a, b, o = {}) {
  const { half = 20, half2 = half, gap = 0, gap2 = gap, alpha: A = 1, body = 1, t, dash = 260 } = o, L = dist(a, b); if (L < 1e-6 || A <= 0) return g;
  const d = unit(sub(b, a)), n = perp(d), H = (u) => lerp(half, half2, u), at = (k, u) => add(add(a, d, L * u), n, k * H(u)), side = (s) => [add(a, n, s * half), add(b, n, s * half2), add(b, n, s * Math.min(gap2, half2)), add(a, n, s * Math.min(gap, half))];
  // rays come in halves of halves, so that zooming fades new ones in between the old
  const lv = clamp(Math.log2((half + half2) / (6.5 * g.px)), 1, 8), N = 2 ** Math.floor(lv), K = o.rays ? range(o.rays, (i) => [o.rays === 1 ? 0 : lerp(-1, 1, i / (o.rays - 1)), 1, i]) : [...range(N + 1, (i) => [-1 + (2 * i) / N, 1, i]), ...range(N, (i) => [-1 + (2 * i + 1) / N, lv % 1, -1])];
  const run = (k) => { const g0 = gap - Math.abs(k) * half, g1 = gap2 - Math.abs(k) * half2; if (g0 <= 0 && g1 <= 0) return [0, 1]; if (g0 > 0 && g1 > 0) return null; const u = g0 / (g0 - g1); return g0 > 0 ? [u, 1] : [0, u]; };
  const lines = K.map(([k, w, i]) => ({ k, w, i, r: gap || gap2 ? run(k) : [0, 1] })).filter((q) => q.r), W = mix(look.light, look.cream, 0.4);
  return g.with({ alpha: A }, () => {
    for (const p of gap || gap2 ? [side(1), side(-1)] : [[at(-1, 0), at(-1, 1), at(1, 1), at(1, 0)]]) g.poly(p, { fill: mix(look.light, look.sun, 0.6), alpha: 0.2 * body, blend: "screen" });
    for (const j of [0, 1, 2]) for (const [on, q] of [[1, lines.filter((l) => l.w === 1)], [lv % 1, lines.filter((l) => l.w < 1)]]) { const m = q.filter((l) => Math.floor(hash(Math.round((l.k + 1) * 512), 6) * 3) === j); if (m.length && on > 0.02) g.line(m.map((l) => [at(l.k, l.r[0]), at(l.k, l.r[1])]), { stroke: look.light, width: 0.9, alpha: [0.28, 0.46, 0.7][j] * on * Math.min(1, body * 1.2), blend: "screen", cap: "butt" }); }
    if (t != null) for (const l of lines) if (l.i >= 0 && (o.rays || N < 8 || l.i % (N / 8 > 4 ? 4 : 2) === 1)) { const p = [at(l.k, l.r[0]), at(l.k, l.r[1])], head = t * dash * 0.28 + hash(Math.round((l.k + 1) * 512), 5) * dash - l.r[0] * L; for (const [len, th, al] of [[0.3, 1.2, 0.35], [0.13, 1.7, 0.55], [0.03, 2.4, 1]]) g.line(p, { stroke: W, thick: th * g.px, alpha: al * Math.min(1, body * 1.2), dash: [dash * len, dash * (1 - len)], dashAt: dash * len - head, cap: "butt" }); }
  });
}
/** A shadow narrowing (or widening) from a to b. ra and rb are half its width at each end, soft adds the paler outer shadow at b. */
export function shade2(g, look, a, b, ra, rb, { alpha: A = 0.85, soft = 0 } = {}) {
  const n = perp(unit(sub(b, a))), q = (r0, r1) => [add(a, n, r0), add(b, n, r1), add(b, n, -r1), add(a, n, -r0)];
  if (soft) for (let i = 4; i > 0; i--) g.poly(q(ra, lerp(rb, soft, i / 4)), { fill: look.edge, alpha: A * 0.16 });
  return g.poly(q(ra, rb), { fill: look.edge, alpha: A });
}

// ---- Orbits. Kepler's laws, solved exactly.
/** An orbit around the point `at`. a: half its long side. e: 0 circle to 1. peri: direction of the nearest point, in degrees.
 *  Gives at(m) for a time m (0 nearest, 0.5 farthest, 1 back again): { p, r, v (velocity, 1 is the speed of a circle this size), angle };
 *  pts(m0, m1) along the path; sweep(m0, m1), the slice between two times. Equal times make slices of equal area. */
export function orbit({ a, e = 0, peri = 0, at: f = [0, 0, 0] }) {
  const b = a * Math.sqrt(1 - e * e), c = Math.cos(rad(peri)), s = Math.sin(rad(peri)), put = (x, y) => [x * c - y * s, x * s + y * c, 0];
  const ecc = (m) => { const M = m * TAU; let E = M + e * Math.sin(M); for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; }, spot = (E) => add3(f, put(a * (Math.cos(E) - e), b * Math.sin(E)));
  const at = (m) => { const E = ecc(m), k = 1 / (1 - e * Math.cos(E)), p = spot(E); return { p, r: a * (1 - e * Math.cos(E)), v: put(-Math.sin(E) * k, (b / a) * Math.cos(E) * k), angle: Math.atan2(p[1] - f[1], p[0] - f[0]) }; };
  const pts = (m0 = 0, m1 = 1, n = 160) => { const A = ecc(m0), B = ecc(m1); return range(n + 1, (i) => spot(lerp(A, B, i / n))); };
  return { a, b, e, near: a * (1 - e), far: a * (1 + e), focus: f, center: add3(f, put(-a * e, 0)), at, pts, sweep: (m0, m1, n = 40) => [f, ...pts(m0, m1, n)] };
}
/** Draws a path through space in short pieces, so balls can hide the part behind them. o: { stroke, width or thick, alpha, dashes (true for a broken line) } */
export function path(w, look, pts, o = {}) { const n = pts.length - 1, m = o.dashes ? 1 : 3; for (let i = 0; i < n; i += m) if (!o.dashes || i % 2 === 0) w.line(pts.slice(i, i + m + 1), { stroke: look.cream, width: 1.3, cap: "butt", ...o }); return w; }

// ---- Other worlds
const BANDS = { jupiter: [[62, 40, -0.12], [27, 14, -0.42], [6, -6, 0.3], [-10, -23, -0.36], [-38, -46, -0.16], [-60, -90, -0.2]], saturn: [[60, 38, -0.1], [24, 10, -0.18], [-14, -26, -0.16], [-50, -90, -0.14]], venus: [[50, 34, 0.14], [16, 4, 0.12], [-18, -34, 0.1]] };
const MARKS = { mars: [[[2, 70, 13, 11], [-28, 20, 9, 30], [-12, -70, 7, 26], [-30, -138, 8, 30], [46, -20, 6, 20], [5, -128, 9, 15]], [[88, 0, 9, 9], [-88, 0, 6, 6]]] };
/** A planet. o: { kind: "mars" | "jupiter" | "saturn" | "venus" | "mercury", at, r, sun, spin, tilt, lean, night, alpha, layer }. Give the size you need: planets are not to scale. */
export function planet(w, look, o = {}) {
  const { g } = w, { kind = "mars", at = [0, 0, 0], r = 60, night: deep = 0.9 } = o, C = { mars: look.rust, jupiter: mix(look.brass, look.cream, 0.45), saturn: mix(look.sun, look.cream, 0.4), venus: mix(look.light, look.cream, 0.35), mercury: shade(look.moon, -0.18) }[kind], turn = own({ tilt: { mars: 25, saturn: 27, jupiter: 3, venus: 3, mercury: 0 }[kind], lean: 0, ...o }), b = ball(w, { ...o, at, r, turn }), q = b.R / g.px;
  const near = Math.atan2(dot3(turned([0, 1, 0], turn), w.eye), dot3(turned([1, 0, 0], turn), w.eye));
  const rings = (back) => { if (kind === "saturn") for (const [k0, k1, c] of [[1.24, 1.5, shade(C, -0.42)], [1.52, 1.93, shade(C, 0.12)], [2.02, 2.26, shade(C, -0.2)]]) { const side = (k) => range(61, (i) => { const [x, y] = polar(k, near + (back ? Math.PI : 0) + lerp(-Math.PI / 2, Math.PI / 2, i / 60)); return b.page(b.own([x, y, 0])); }); g.poly([...side(k1), ...side(k0).reverse()], { fill: c, stroke: c, width: 0.6 }); g.line([side(k0), side(k1)], { stroke: look.edge, width: 0.7, alpha: 0.5 }); } };
  return w.paint(at, () => g.with({ alpha: o.alpha }, () => {
    rings(true); halo(g, b, mix(C, look.cream, 0.4), 0.09, 0.45);
    g.circle(b.c, b.R, { fill: g.radial(b.c, b.R * 1.45, [[0, shade(C, 0.24)], [0.5, C], [1, shade(C, -0.3)]], [b.c[0] + b.L[0] * b.R * 0.5, b.c[1] - b.L[1] * b.R * 0.5]) });
    if (q > 7) for (const [hi, lo, k] of BANDS[kind] ?? []) { const row = (la, s) => { const a = range(181, (i) => dir(la + (q > 30 ? 1.5 * wobble(i * 0.35, hi + 200 + s) * Math.min(1, i / 8, (180 - i) / 8) : 0), i * 2)).map(b.own), at0 = a.findIndex((v, i) => v[2] >= 0 && a[(i + 179) % 180][2] < 0); return at0 < 0 ? a.filter((v) => v[2] >= 0) : range(180, (i) => a[(at0 + i) % 180]).filter((v) => v[2] >= 0); }, A = row(hi, 0), B = row(Math.max(-89, lo), 9); if (A.length + B.length > 6) g.poly([...A, ...B.reverse()].map(b.page), { fill: shade(C, k), alpha: 0.75 }); }
    if (q > 10 && MARKS[kind]) { lies(g, b, MARKS[kind][0].map((m, i) => blob(...m, i + 140)), { fill: shade(C, -0.42), alpha: 0.5 }); lies(g, b, MARKS[kind][1].map((m, i) => blob(...m, i + 150)), { fill: look.cream, alpha: 0.9 }); }
    if (kind === "jupiter" && q > 14) lies(g, b, [blob(-22, 60, 6, 11, 160)], { fill: look.rust, alpha: 0.85 });
    if (kind === "mercury" && q > 22) for (const p of PITS.slice(15, 120)) { const v = b.own(p.v); if (v[2] > 0.05 && p.r * b.R > g.px) g.ellipse(b.page(v), p.r * b.R * v[2], p.r * b.R, { fill: shade(C, -0.35), alpha: 0.5 }, Math.atan2(-v[1], v[0])); }
    night(g, look, b, deep); g.circle(b.c, b.R, { stroke: look.edge, width: q > 30 ? 1.1 : 0.8 }); rings(false);
  }), { layer: o.layer });
}
/** A comet, tails and all. at and sun are points in space. o: { r (its glowing head), tail (length), v (velocity from orbit().at(m).v: dust trails behind it), layer } */
export function comet(w, look, o = {}) {
  const { g } = w, { at = [0, 0, 0], r = 12, tail = 200, sun: s = FAR, v = [0, 0, 0] } = o, c = w.p(at), d = unit(sub(c, w.p(s))), z = w.p([0, 0, 0]), vp = sub(w.p(v), z), lag = add([0, 0], vp, -0.3 / (Math.hypot(...vp) || 1)), n = perp(d);
  return w.paint(at, () => g.with({ alpha: o.alpha }, () => {
    if (tail > r) {
      const dust = (k, L) => range(23, (i) => { const u = (i / 22) ** 1.7; return add(add(add(c, d, u * L - r * 0.3), lag, u * u * L * (0.55 + 0.25 * k)), n, k * (r * 0.8 * Math.sqrt(clamp(u * 14)) + u * L * 0.11)); }), fade = (col, a) => g.radial(c, tail, [[0, alpha(col, a)], [0.25, alpha(col, a * 0.62)], [0.6, alpha(col, a * 0.18)], [0.97, alpha(col, 0)]]);
      g.poly([...dust(-1, tail), ...dust(1, tail).reverse()], { fill: fade(look.light, 0.42), blend: "screen" }).poly([...dust(-0.55, tail), ...dust(0.6, tail).reverse()], { fill: fade(look.cream, 0.36), blend: "screen" });
      g.line(range(23, (i) => dust(lerp(-0.96, 0.96, i / 22), tail * (0.62 + 0.38 * hash(i, 171)))), { stroke: fade(look.cream, 0.85), width: 0.9 });
      g.line(range(7, (i) => { const k = (i - 3) / 3; return [add(c, n, k * r * 0.45), add(add(c, d, tail * (1.12 - 0.22 * Math.abs(k))), n, k * (r * 0.5 + tail * 0.035))]; }), { stroke: g.radial(c, tail * 1.12, [[0, alpha(mix(look.sea, look.cream, 0.45), 0.9)], [1, alpha(look.sea, 0)]]), width: 1.1 });
    }
    g.glow(c, r * 4.6, look.cream, 0.6).circle(c, r, { fill: g.radial(c, r, [[0, look.cream], [0.45, alpha(look.cream, 0.7)], [1, alpha(look.cream, 0)]]) });
    const rock = range(16, (i) => polar(r * 0.36 * (1 + 0.24 * spread(i, 175)), (i / 16) * TAU, c)); if (r / g.px > 9) g.poly(through(rock, 4, true), { fill: g.linear(add(c, d, -r * 0.4), add(c, d, r * 0.4), [[0, shade(look.moon, 0.2)], [0.5, shade(look.moon, -0.3)], [1, shade(look.moon, -0.8)]]), stroke: look.edge, width: 1 });
  }), { layer: o.layer });
}

// ---- Stars
/** Radius in screen pixels for a star of a given magnitude. The area of the dot is in proportion to the light we get. */
export const starSize = (mag, k = 1) => 3.2 * k * 10 ** (-0.2 * (mag - 1.5));
/** One star at page point p. o: { mag or size (pixels), color, glow 0-1, rays (length in pixels of a cross of light), alpha } */
export function star(g, look, p, o = {}) {
  const { size = starSize(o.mag ?? 2), color = look.cream, glow = 0.5, rays = 0, alpha: a = 1 } = o, r = size * g.px;
  if (glow) g.glow(p, r * 5, color, glow * a);
  if (rays) for (let i = 0; i < 4; i++) { const d = polar(1, (i * TAU) / 4), n = perp(d); g.poly([add(p, n, r * 0.42), add(p, d, rays * g.px * (i % 2 ? 0.8 : 1)), add(p, n, -r * 0.42)], { fill: color, alpha: 0.8 * a }); }
  return g.circle(p, r, { fill: mix(color, shade(look.cream, 0.7), 0.35), alpha: a });
}
/** The far stars. They stay put on the screen however the camera moves, because they are so far away. o: { n, alpha, seed, t (seconds, makes them twinkle), drift [x, y] in screens } */
export function starfield(g, look, o = {}) {
  const [x0, y0, x1, y1] = g.env.view, { n = 150, alpha: a = 1, seed = 0, t = 0, drift = [0, 0] } = o, m = (v) => v - Math.floor(v);
  if (a <= 0) return g;
  for (let i = 0; i < n; i++) { const k = hash(i, seed + 3), c = hash(i, seed + 4); g.circle([lerp(x0, x1, m(hash(i, seed + 1) - drift[0])), lerp(y0, y1, m(hash(i, seed + 2) - drift[1]))], (0.45 + 1.25 * k ** 5) * g.px, { fill: c > 0.88 ? look.light : c < 0.12 ? mix(look.sea, look.cream, 0.6) : look.cream, alpha: a * (0.22 + 0.6 * k) * (0.86 + 0.14 * Math.sin(t * (0.8 + k) + i * 2.4)) }); }
  return g;
}
/** Real stars: [name, right ascension in hours, declination in degrees, magnitude, distance in light years]. */
export const SKY = {
  cassiopeia: [["Caph", 0.153, 59.15, 2.27, 54.7], ["Schedar", 0.675, 56.54, 2.24, 228], ["Navi", 0.945, 60.72, 2.47, 550], ["Ruchbah", 1.43, 60.24, 2.68, 99], ["Segin", 1.907, 63.67, 3.37, 410]],
  orion: [["Betelgeuse", 5.919, 7.41, 0.5, 550], ["Rigel", 5.242, -8.2, 0.13, 860], ["Bellatrix", 5.419, 6.35, 1.64, 250], ["Saiph", 5.796, -9.67, 2.07, 650], ["Alnitak", 5.679, -1.94, 1.77, 1260], ["Alnilam", 5.604, -1.2, 1.69, 2000], ["Mintaka", 5.533, -0.3, 2.23, 1200], ["Meissa", 5.585, 9.93, 3.33, 1100]],
  dipper: [["Alkaid", 13.792, 49.31, 1.86, 104], ["Mizar", 13.399, 54.93, 2.04, 83], ["Alioth", 12.9, 55.96, 1.77, 83], ["Megrez", 12.257, 57.03, 3.31, 80], ["Phecda", 11.897, 53.69, 2.44, 83], ["Merak", 11.031, 56.38, 2.37, 80], ["Dubhe", 11.062, 61.75, 1.79, 123]],
};
/** Lines that join each figure, as pairs of positions in the list. */
export const JOIN = { cassiopeia: [[0, 1], [1, 2], [2, 3], [3, 4]], orion: [[0, 2], [0, 4], [2, 6], [4, 5], [5, 6], [4, 3], [6, 1], [0, 7], [2, 7]], dipper: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] };
/** Flattens stars around a center [hours, degrees], as you would see them looking up (east to the left, north up). `from` moves the observer: [hours, degrees, light years] from the Sun.
 *  Returns [{ name, p: [x, y] in degrees, mag }]; multiply p by your scale. */
export function chart(stars, center, from) {
  const v = (h, d, k = 1) => dir(d, h * 15).map((x) => x * k), C = v(...center), E = unit3([-C[1], C[0], 0]), N = [-C[2] * E[1], C[2] * E[0], C[0] * E[1] - C[1] * E[0]], O = from ? v(...from) : [0, 0, 0];
  return stars.map(([name, h, d, mag, ly = 1e9]) => { const q = add3(v(h, d, ly), O, -1), D = Math.hypot(...q), u = q.map((x) => x / D), k = 180 / Math.PI / dot3(u, C); return { name, p: [-dot3(u, E) * k, -dot3(u, N) * k], mag: mag + 5 * Math.log10(D / ly) }; });
}

// ---- Someone looking
/** A marker post on a globe: a brass pin with a red head. at from onEarth(E, la, lo), up is the direction it stands in (at minus the middle of the globe). */
export function pin(w, look, at, up, o = {}) { const { h = 16, r = 3.4, color = look.rust } = o, u = unit3(up), e = add3(at, u, h), hid = dot3(u, w.eye) < -0.02; return hid ? w : w.paint(at, () => { const a = w.p(at), b = w.p(e); w.g.line([a, b], { stroke: look.edge, thick: r * 0.5 + 2 * w.g.px, cap: "butt" }).line([a, b], { stroke: look.brass, thick: r * 0.5, cap: "butt" }).circle(b, r, { fill: w.g.radial(b, r, [[0, shade(color, 0.4)], [0.5, color], [1, shade(color, -0.3)]], add(b, [-r * 0.3, -r * 0.35])), stroke: look.edge, width: 1 }); }, { layer: (o.layer ?? 0) + 0.5 }); }
/** A person standing at page point `at` (under the feet), h tall, looking up toward the page point `to`. o: { color, point 0-1 (raises an arm toward it), rim (color of the light on their edge) } */
export function watcher(g, look, at, h, to, o = {}) {
  const { color = look.edge, point = 0, rim } = o, k = h / 100, s = to[0] < at[0] ? -1 : 1, up = clamp(Math.atan2(at[1] - 88 * k - to[1], Math.abs(to[0] - at[0])), -0.2, 1.35), q = (pts) => pts.map(([x, y]) => [at[0] + s * x * k, at[1] - y * k]);
  const coat = through([[-7.6, 42], [-6.7, 54], [-7, 66], [-7.4, 74], [-5.4, 80], [-1, 82.5], [4, 80.5], [6.6, 74], [6.2, 64], [6.1, 54], [7.2, 42], [0, 41]], 6, true), leg = (x, b) => [[x - 4, 48], [x + 4, 48], [x + 2.7 + b, 4], [x + 7 + b, 1.7], [x + 7.2 + b, 0], [x - 2.8 + b, 0], [x - 3.2 + b * 0.8, 20]];
  const paint = (d, c) => { g.poly(q(leg(-2.9, -1.6)).map((p) => add(p, d)), { fill: c }).poly(q(leg(3, 1.8)).map((p) => add(p, d)), { fill: c }).poly(q(coat).map((p) => add(p, d)), { fill: c });
    const n = [0.6, 82], hd = add(n, polar(10.4, Math.PI / 2 - up * 0.36)); g.line(q([[0, 78], hd]).map((p) => add(p, d)), { stroke: c, thick: 6 * k }); g.with({ at: add(q([hd])[0], d), rot: -s * up * 0.55 }, () => g.poly(through([[-7 * s, -1], [-5.4 * s, -7], [0.4 * s, -8.8], [5.8 * s, -5.4], [6.6 * s, -1.2], [7.8 * s, 1.1], [6.3 * s, 2.6], [5.2 * s, 6.6], [0, 8], [-5 * s, 5.6]].map(([x, y]) => [x * k * 0.8, y * k * 0.8]), 5, true), { fill: c }));
    const arm = (a) => { const e = add([1.6, 74], [Math.cos(a), Math.sin(a)], 15), f = add(e, [Math.cos(a + 0.12), Math.sin(a + 0.12)], 17); g.line(q(through([[1.6, 74], e, f], 6)).map((p) => add(p, d)), { stroke: c, thick: 4.6 * k }); }; arm(lerp(-1.45, up, smooth(point))); g.line(q(through([[-3.4, 75], [-6, 60], [-3.6, 44]], 6)).map((p) => add(p, d)), { stroke: c, thick: 4.6 * k }); };
  if (rim) paint([s * 1.1 * k, -0.9 * k], rim); paint([0, 0], color);
  return g;
}
/** A brass telescope on a wooden tripod. at: a point on the ground in space. aim: compass direction in degrees (0 is right). up: how high it points, in degrees. s: 1 makes it 100 units tall. */
export function telescope(w, look, { at = [0, 0, 0], aim = 0, up = 40, s = 1, layer } = {}) {
  const top = add3(at, [0, 0, 86 * s]), turn = [["y", 90 - up], ["z", aim]], put = (z) => add3(top, turned([0, 0, z * s], turn)), tube = (z0, prof, color, creases) => w.lathe({ at: put(z0), turn, profile: prof.map(([r, z]) => [r * s, z * s]), color, n: 40, creases, layer });
  for (const a of [aim + 40, aim + 160, aim + 280]) { const f = add3(at, [Math.cos(rad(a)) * 34 * s, Math.sin(rad(a)) * 34 * s, 0]); w.tube({ points: [f, add3(at, [Math.cos(rad(a)) * 3 * s, Math.sin(rad(a)) * 3 * s, 80 * s])], r: 2.3 * s, color: shade(look.brass, -0.42), layer }); }
  w.cylinder({ at: add3(at, [0, 0, 77 * s]), r: 7 * s, h: 8 * s, color: shade(look.brass, -0.2), layer });
  tube(-52, [[2.6, 0], [3.6, 2], [3.6, 7], [2.8, 9], [2.8, 18]], look.brass, [1, 2]); tube(-34, [[5, 0], [5, 22]], look.brass); tube(-12, [[6.2, 0], [6.2, 3], [7, 4], [7, 58], [8.6, 60], [8.6, 72]], look.brass, [1, 2, 3, 4]);
  return w;
}
export { alpha, mix, shade, space };
