// A planet with a website's cabinet on one side and your phone on the other. Light runs along the rim between them, to scale.
// trips is how many legs the light has done (four trips there and back are 8), wind lays the legs end to end, km is how far from you the copy is, src is who answers: 0 California, 1 the copy. named puts names on the drawers.
import { clamp, lerp, mod, part, phase, polar, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { phone } from "./parts.mjs";
import { slab } from "./_hash.mjs";
import { GLASS, KM, R, SPAN, card, legs, on, picture, planet, seat, tower } from "./_cache.mjs";

const NEAR = 20, GAP = 12.5, TRIPS = 4, apart = (km) => lerp(GAP, SPAN, part(km, NEAR, KM)); // two things side by side need some room, so the near end is drawn a little apart
const middle = (s, tall) => lerp(tall ? -15 : -98, -90 - SPAN / 2 + GAP / 2, s.near), angle = (s, tall, back) => middle(s, tall) + SPAN / 2 - back; // where something stands: degrees back from your phone
// ---- what is asked for, in order. The last one is new, and the cabinet is full
const PAGES = ["news", "maps", "cats", "songs", "chess", "bread"], ASKED = [4, 0, 1, 2, 3, 5, 3, 1, 0, 5, 2, 0], NEW = "goats", lastAsked = (i, q) => { let l = -9; ASKED.forEach((p, n) => { if (p === i && n <= q) l = n; }); return l; };
const OLDEST = PAGES.map((_, i) => i).reduce((a, b) => (lastAsked(b, 99) < lastAsked(a, 99) ? b : a));

export default {
  ask: "How can a page from the far side of the world open in a blink?",
  live: true, still: 2.2,
  opening: { trips: 0, wind: 0, km: NEAR, src: 0, near: 0, copy: 0, next: 0, named: 0, full: 0, stale: 0, many: 0 },
  frame: [-660, -800, 1200, 560], tall: [240, -770, 580, 1210],
  title: { set: { trips: 8, wind: 1 }, frame: [-648, -825, 1484, 928], tall: [-228, -800, 1060, 1400], room: [0, 0, 1, 1] },
  beats: [
    { say: "Say a website lives in a cabinet in California. You are in Amsterdam, 8,800 kilometers away.", at: "tl" },
    { say: "You tap a link. Light runs through the glass of the cable at 200,000 kilometers a second. Even if the cable is perfectly straight, there and back takes almost a tenth of a second.", at: "tl", set: { trips: 2 } },
    { say: "One trip is not enough. Two go on saying hello and agreeing on a key. One gets the page, and one more gets its picture. That adds up to a third of a second.", at: "tl", set: { trips: 8 } },
    { say: "Laid end to end, the four trips circle the Earth 1¾ times.", size: "l", at: "l", set: { trips: 8, wind: 1 }, frame: [-760, -800, 1520, 1560], tall: [-735, -800, 1470, 1520] },
    { say: "No computer can hurry the light, so the page moves closer. The first time anyone in your city asks for it, a cabinet nearby keeps a copy.", at: "r", room: [0, 0.05, 0.625, 1], set: { trips: 8, near: 1, copy: 1 }, frame: [-275, -850, 445, 310], tall: [-190, -870, 340, 330] },
    { say: "The next person gets the copy. Their four trips add up to 160 kilometers. Light does that in about a thousandth of a second.", at: "r", set: { trips: 8, near: 1, copy: 1, next: 1 }, frame: [-320, -890, 560, 360], tall: [-260, -900, 460, 420] },
    { say: "The cabinet has only so many drawers. The brighter the drawer, the more recently somebody asked. When a new page comes in, the darkest one is emptied for it.", at: "l", set: { trips: 8, src: 1, near: 1, copy: 1, named: 1, full: 1 }, frame: [-175, -806, 250, 216], tall: [-192, -830, 236, 280] },
    { say: "A copy can go out of date, so each one has a time limit. When it runs out, the cabinet asks California whether the page has changed.", at: "tl", set: { trips: 8, src: 1, copy: 1, full: 1, stale: 1 }, frame: [-660, -900, 1200, 660], tall: [240, -770, 580, 1210] },
    { say: "Big websites keep copies in hundreds of cities. One long trip fills each cabinet, and while the copy is there and not too old, the light only has to cross town.", at: "l", set: { copy: 1, many: 1, src: 1, trips: 8 }, frame: [-700, -800, 1420, 1460], tall: [-330, -790, 1060, 1450] },
  ],
  play: { say: "The quickest blink takes about a tenth of a second. Drag the copy along the cable until the page beats it.", at: "l", set: { trips: 8, wind: 1, copy: 1, src: 1, km: 5200 }, frame: [-760, -830, 1520, 1590], tall: [-350, -800, 1120, 1480] },
  handles: [{ key: "km", min: NEAR, max: 7300, label: "How far the copy is from the phone, in kilometers", from: 10, value: (s) => { const way = 8 * s.km, t = way / GLASS; return `The copy is ${Math.round(s.km).toLocaleString("en-US")} kilometers away. The light goes ${(way / 40000).toFixed(way < 4000 ? 3 : 2)} times around the Earth, and the page opens in ${t.toFixed(t < 0.01 ? 3 : 2)} seconds`; }, at: (s, env) => polar(R + 60, rad(angle(s, env.tall, apart(s.km))), [0, 0]) }],
  draw(g, s, env) {
    g.flood(env.look.ground);
    const { look, tall, t } = env, a = (back) => angle(s, tall, back), spot = apart(s.km), away = lerp(SPAN, spot, phase(s.src, 0, 0.65)), by = lerp(75, 2 * GAP, smooth(s.next)), km = lerp(KM, s.km, s.src); // where the copy stands, and how far the light goes
    planet(g, look, middle(s, tall) + 90, s.many);
    // ---- the cable, and the light in it
    const run = range(61, (i) => polar(R + 4, rad(a((SPAN * i) / 60)), [0, 0])); g.line(run, { stroke: look.edge, thick: 11 + 2 * g.px }).line(run, { stroke: look.sky, thick: 11 }).line(run.map(([x, y]) => [x * 1.003, y * 1.003]), { stroke: shade(look.sky, 0.5), thick: 2.6 });
    if (s.trips > 0.01) legs(g, look, { from: a(0), apart: lerp(away, km / 111.19, s.wind), n: s.trips, wind: s.wind, beads: [[s.trips, 1 - phase(s.trips, 7.4, 8)], [mod(t * 0.55, 8), phase(s.trips, 7.4, 8)]].map(([q, k]) => [q, k * part(away, 22, 34) * (1 - phase(s.near, 0.1, 0.4))]) });
    if (s.next > 0.01) legs(g, look, { from: a(by), apart: by - GAP, n: 8 * part(s.next, 0.5, 1), dir: 1 });
    if (s.stale > 0.44) legs(g, look, { from: a(GAP), apart: SPAN - GAP, n: 2 * part(s.stale, 0.44, 0.92), low: 30, step: 26 });
    // ---- what stands on the planet
    const page = (q) => picture(q, look, 80, 62), plain = (open, up, has = true) => range(6, (i) => (i === 1 ? { open: 0.62 * open, up, page: has ? page : null } : {})), named = phase(s.named, 0, 0.16);
    // a copy of the page goes from one cabinet to the other: straight up out of its drawer, along the cable, and down into the new one
    const u = part(s.copy, 0.02, 0.98), lift = 72 * phase(Math.min(u, 1 - u), 0, 0.2), way = phase(u, 0.12, 0.88), going = u > 0 && u < 1, here = lerp(SPAN, spot, way);
    on(g, a(SPAN), 0.72, (w) => { tower(w, look, { color: look.paper, drawers: plain(1, 0) }); if (going && u <= 0.12) card(w, look, seat(1, 0.62, lift), page, { cut: 24 + lift }); });
    if (s.copy > 0.001) on(g, a(spot), 0.72, (w) => {
      tower(w, look, { color: look.mint, ground: phase(s.copy, 0.2, 0.3), drawers: s.named > 0.001 ? lru(look, page, named, s.full) : plain(phase(s.copy, 0.3, 0.6), u >= 1 ? 0 : lift, u >= 0.88) });
      if (s.named > 0.3 && s.full > 0.7) thrown(w, look, part(s.full, 0.7, 0.92), phase(s.stale, 0, 0.7));
      if (s.stale > 0.004) timer(w, look, s.stale, tall ? 1500 : 900);
    }, (tall ? 1300 : 520) * (1 - phase(s.copy, 0, 0.3)));
    if (going && u > 0.12 && u < 0.88) on(g, a(here), 0.72, (w) => card(w, look, seat(1, 0.62, lift), page));
    const secs = (s.trips * km) / GLASS, done = part(s.trips, 7.5, 8);
    on(g, a(0), 0.5, (w) => phone(w, look, { at: [0, 0, 250], color: look.navy, screen: (q) => screen(q, look, a(0) + 90, secs, done, phase(km, 450, 260)) }));
    if (s.next > 0.01) on(g, a(by), 0.5, (w) => phone(w, look, { at: [0, 0, 250], color: look.sky, screen: (q) => screen(q, look, a(by) + 90, (8 * NEAR) / GLASS, part(s.next, 0.8, 1), 1) }));
  },
  notes: {
    answer: "The page comes from nearby. A cabinet of computers in or near your city kept a copy the last time somebody asked. From California to Amsterdam and back, light in a cable takes almost a tenth of a second, and a page needs several such trips. Across town they are too short to notice. A store of copies like this is called a cache.",
    meet: [
      ["Your browser", "Pages and pictures you have seen are kept on your own phone for a while. That is why going back is quicker than going there was."],
      ["Films at home", "Netflix puts boxes inside the buildings of internet companies, filled with the films it expects people nearby to watch. Most films start their trip there."],
      ["Inside a computer", "The processor keeps a few numbers right beside it, because fetching them from main memory takes about a hundred times as long."],
      ["A corner shop", "It stocks what the neighbors buy most, so nobody has to go to the warehouse for milk."],
    ],
    number: ["1.75 laps", "How far around the Earth light goes for one page, when four trips run between Amsterdam and California. With a copy 20 kilometers away it is 160 kilometers."],
    wrong: ["Clearing the cache makes a phone faster.", "It usually makes pages slower for a while, because every copy has to come the whole way again. It helps when a copy is out of date or broken."],
    about: { name: "Cache (computing)", wiki: "https://en.wikipedia.org/wiki/Cache_(computing)" }, see: ["internet/fiber", "spacetime/speed-of-light", "cartography/great-circle", "computing/memory"],
  },
};

/** Your phone: the page once it has come, and how long the light has been on its way. It turns its screen when it lies on its side. */
function screen(g, look, lean, secs, done, near) {
  const side = smooth(part(lean, 52, 74)), W = lerp(216, 456, side), H = lerp(456, 216, side), x = -lerp(g.measure("0.00", 84), g.measure("0.000", 84), near) / 2; // the number makes room for one more digit before it needs it
  g.with({ rot: rad(-90 * side) }, () => {
    g.with({ at: [lerp(0, -112, side), lerp(-78, 0, side)] }, () => { g.poly(slab(176, 136, 8.2), { fill: shade(look.paper, -0.1) }); if (done > 0.01) g.with({ alpha: done }, () => picture(g, look, 176, 136)); });
    g.with({ at: [lerp(0, 92, side), lerp(92, 0, side)] }, () => g.type(secs.toFixed(near < 1 ? 2 : 3), [x, 14], 84, { fill: look.edge, anchor: "left", base: "alphabetic" }).type("seconds", [0, 58], 34, { fill: look.edge, italic: true, base: "alphabetic" }));
  });
}
/** The drawers with their names on, and a run of requests. The glow of a drawer fades with every request that was for something else. on: 0 is the plain cabinet. */
function lru(look, page, on, u) {
  const q = 6 + part(u, 0.16, 0.6) * 5.999, n = Math.floor(q), f = q - n, into = phase(u, 0.82, 1);
  return PAGES.map((name, i) => {
    const hit = ASKED[n] === i, cold = (m) => Math.exp(-Math.max(0, q - lastAsked(i, m) - 1) / 4.2), glow = hit ? lerp(cold(n - 1), 1, phase(f, 0, 0.5)) : cold(n), was = i === 1 ? 0.62 * (1 - on) : 0, ask = hit ? 0.4 * Math.sin(Math.PI * f) : 0;
    if (i !== OLDEST) return { name, on, ink: on, glow, open: Math.max(was, ask * on), page: was > 0.004 ? page : words(look, name) };
    return { name: u < 0.86 ? name : NEW, on, ink: on * (u < 0.86 ? 1 - phase(u, 0.72, 0.8) : phase(u, 0.9, 1)), glow: lerp(glow, 1, into), open: Math.max(ask, 0.62 * phase(u, 0.6, 0.7)) * on, page: u <= 0.7 ? words(look, name) : u > 0.82 ? words(look, NEW) : null, up: u > 0.82 ? 460 * (1 - into) : 0 };
  });
}
const words = (look, text) => (g) => g.type(text, [0, -8], 30, { fill: look.edge, base: "alphabetic" });
/** The page nobody asked for, on its way out: up from its drawer, over the side and down to the foot of the cabinet. Later the wind takes it. */
function thrown(w, look, u, blow) {
  if (blow >= 1) return; const v = lerp(u, smooth(u), 0.6), o = seat(OLDEST), B = (a, b, c, d) => a * (1 - v) ** 3 + 3 * b * (1 - v) ** 2 * v + 3 * c * (1 - v) * v * v + d * v ** 3;
  card(w, look, [B(0, 0, -150, -122) - 300 * blow, o[1], B(o[2], o[2] + 110, o[2] + 130, 44) + 640 * blow * (0.4 + 0.6 * blow)], words(look, PAGES[OLDEST]), { lean: -24 * v - 130 * blow, dim: 0.2 * v });
}
/** A kitchen clock that comes down onto the roof of the cabinet. The mint part is the time the copy has left. When it runs out the cabinet asks, and the answer winds it up again. */
function timer(w, look, u, high) {
  const drop = high * (1 - phase(u, 0, 0.24)) ** 2, z = 250 + drop + 66, R = 56, left = u > 0.92 ? part(u, 0.92, 1) : 1 - part(u, 0.2, 0.44), end = rad(-90 + (1 - left) * 360), o = { layer: 5, gloss: 0.4 };
  if (drop < 200) w.decal([4, 4, 250.4], [1, 0, 0], [0, 1, 0], (g) => g.ellipse([0, 0], 52, 26, { fill: look.edge, alpha: 0.34 * (1 - drop / 200) }), { layer: 5, nudge: 90 });
  for (const x of [-32, 32]) w.cylinder({ at: [x, 0, z - 66], r: 5, h: 26, color: shade(look.brass, -0.2), n: 20, depth: 60, ...o });
  w.cylinder({ at: [0, 0, z + R - 4], r: 7, h: 15, color: look.brass, n: 24, depth: 50, ...o }).cylinder({ at: [0, -17, z], axis: "y", r: R, h: 34, color: look.brass, n: 64, depth: 40, ...o });
  w.decal([0, -17.5, z], [1, 0, 0], [0, 0, -1], (g) => {
    g.circle([0, 0], R - 8, { fill: look.paper, stroke: shade(look.brass, -0.45), thick: 2 }); if (left > 0.004) g.poly([[0, 0], ...range(49, (i) => polar(R - 15, lerp(end, end + rad(left * 360), i / 48), [0, 0]))], { fill: shade(look.mint, -0.15) });
    g.line(range(12, (i) => [polar(R - 14, (i / 12) * Math.PI * 2, [0, 0]), polar(R - 10, (i / 12) * Math.PI * 2, [0, 0])]), { stroke: look.edge, thick: 1.8 }).line([polar(-8, end, [0, 0]), polar(R - 17, end, [0, 0])], { stroke: look.edge, thick: 4.4, cap: "round" }).circle([0, 0], 5.5, { fill: look.edge });
  }, { layer: 6 });
}
