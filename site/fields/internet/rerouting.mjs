// A sea chart, an anchor on a chain, and the cables on the floor. The anchor parts one cable, and the message goes around.
// ax, ay: where the anchor stands, -1 to 1 across the sea. up: how far it hangs above the floor. hook: it has the cable, snap: the cable has parted.
// know: how far the news has traveled from the break, in cables. The two stops at its ends notice first (0 to 1), then their neighbors (1 to 2), and so on.
import { space } from "../../engine/solid.mjs";
import { add, clamp, dist, hash, lerp, mod, part, rad, range, smooth, sub } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { MESSAGE, STOP, VIEW, bitsOf, heading, stop, swing } from "./parts.mjs";
import { F, LAND, R, anchor, caught, chart, depths, gapOf, ground, later, nearest, onRoad, pose, pulled, slip, wire } from "./_rerouting.mjs";
import { pocket } from "./_routing.mjs";

const MAIN = 1, LONE = 9;
export const WIDE = plan({
  stops: [[-690, 20], [-170, -70], [704, -150], [-64, -372], [-400, 262], [70, 196], [446, 122], [-452, -318]],
  isles: [[1, 128, 4], [3, 104, 9], [4, 118, 12], [5, 122, 21], [6, 112, 33], [7, 96, 41], [[318, 440], 56, 17]], banks: [[[-560, -170], 150, 5], [[-190, -215], 150, 6], [[-120, 120], 130, 7], [[500, -30], 120, 2], [[313, 280], 70, 3], [[-450, -62], 74, 4]],
  coasts: [{ from: [-560, -1300], to: [-590, 1300], back: [[-1500, 0], [0, 0], [-1700, 1300], [-1700, -1300]], seed: 3 }, { from: [610, -1300], to: [590, 1300], back: [[1500, 0], [0, 0], [1900, 1300], [1900, -1300]], seed: 8 }],
  links: [[0, 1], [1, 2], [0, 4], [4, 5], [5, 1], [5, 6], [6, 2], [1, 3], [3, 2], [1, 7]], bends: [0.03, -0.02, -0.06, 0.05, 0.04, -0.03, 0.05, -0.04, 0.1, 0.06],
  goal: 2, mid: [0, 30], reach: [500, 400], mine: [-840, 70], friend: [858, -96], seed: 5, clear: [[80, -55], [-405, -136], [-205, 123]],
});
export const TALL = plan({
  stops: [[-196, 470], [-226, -60], [262, -262], [-80, -430], [10, 336], [-30, 120], [250, 66], [292, 410]],
  isles: [[1, 112, 4], [3, 92, 9], [4, 96, 12], [5, 96, 21], [6, 100, 33], [7, 84, 41]],
  coasts: [{ from: [-900, -60], to: [520, 860], back: [[-900, 1500], [0, 0], [520, 1900], [-900, 1900]], seed: 3 }, { from: [60, -640], to: [640, -120], back: [[900, -900], [0, 0], [1400, -120], [1400, -1400], [60, -1400]], seed: 8 }],
  links: [[0, 1], [1, 2], [0, 4], [4, 5], [5, 1], [5, 6], [6, 2], [1, 3], [3, 2], [5, 7]], bends: [0.05, 0.02, -0.06, 0.05, 0.04, -0.03, 0.05, -0.04, -0.06, -0.05],
  goal: 2, mid: [0, 0], reach: [320, 420], mine: [-330, 500], friend: [330, -330], seed: 5, clear: [[-70, -180], [126, -256]],
});
function plan(o) {
  const C = chart(o), flat = space({ look: { ink: "#000", edge: "#000" } }, VIEW), spot = (k, u) => flat.p([...onRoad(C.roads[k], C.roads[k].long * u).slice(0, 2), 0]);
  return later(Object.assign(C, o, { page: o.stops, hit: spot(MAIN, 0.52), lone: spot(LONE, 0.5) }), "soundings", () => depths(C, [-1000, -620, 1000, 640], o.clear ?? [], o.seed));
}
/** The state is the same for both charts: 0 is the long cable, 1 the lone one, and by hand ax and ay go anywhere. */
const box = ([x, y], w, h, dx = 0, dy = 0) => [x - w / 2 + dx, y - h / 2 + dy, w, h];
const ALL = [-930, -570, 1860, 1162], ALLT = [-390, -640, 780, 1180];

export default {
  ask: "An anchor cuts the cable your message is in. So how does it still arrive?",
  live: true, still: 1.2, thumb: 0, strip: [1, 4, 6, 10],
  opening: { ax: 0, ay: 0, at: 0, up: 0, hook: 0, snap: 0, know: 0, here: 0, busy: 1, crowd: 0 },
  frame: ALL, tall: ALLT,
  title: { flood: "deep", set: { up: 46, hook: 1 }, frame: box(WIDE.hit, 616, 385, -8, -44), tall: box(TALL.hit, 215, 290, 0, -80), room: [0, 0, 1, 1] },
  beats: [
    { say: "Almost everything you send across an ocean goes by cable, along the floor of the sea. Inside, your message is flashes of light.", at: "bl", flood: "deep", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.78], set: { up: 1500 }, frame: ALL, tall: ALLT },
    { say: "Your phone hands the message to the nearest stop. There, a pointer shows it the best cable to take, and so does the next stop, and the next.", at: "br", flood: "deep", room: [0, 0, 1, 1], set: { up: 1500 }, frame: [-930, -190, 620, 388], tall: [-392, 60, 390, 480] },
    { say: "Then a ship drops its anchor in the wrong place.", at: "bl", flood: "deep", set: { up: 0 }, frame: box(WIDE.hit, 860, 540, 0, -100), tall: box(TALL.hit, 460, 640, 0, -100) },
    { say: "The cable snaps, and whatever was inside is lost.", size: "l", at: "bl", flood: "deep", room: [0, 0, 1, 1], set: { up: 52, hook: 1, snap: 1 }, frame: box(WIDE.hit, 430, 269, 0, 0), tall: box(TALL.hit, 180, 240, 0, -10) },
    { say: "Nobody has to report it. All day long the stops tell each other \"still here\". Now nothing comes out of this cable, and its lamp goes dark.", at: "bl", flood: "deep", room: [0, 0, 1, 1], set: { hook: 1, snap: 1, know: 0.45, here: 1, busy: 0 }, frame: box(WIDE.page[1], 800, 500, 90, 14), tall: box(TALL.page[1], 380, 520, 30, 0) },
    { say: "The stop crosses that cable off and tells its neighbors. They tell theirs, and one pointer after another turns to the best way left.", at: "br", flood: "deep", set: { hook: 1, snap: 1, know: 1.55, busy: 0 }, frame: box(WIDE.page[1], 1120, 700, 200, 60), tall: box(TALL.page[1], 560, 820, 190, 40) },
    { say: "Your phone hears nothing back, so it sends the message again. This time the pointers lead it around the break.", at: "bl", flood: "deep", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.78], set: { hook: 1, snap: 1, know: 5 }, frame: ALL, tall: ALLT },
    { say: "Everyone else's messages go around too. The cables that are left fill up, and pages load slowly until a repair ship has joined the ends.", at: "br", flood: "deep", set: { hook: 1, snap: 1, know: 5, crowd: 1, up: 1500 }, frame: box(WIDE.page[5], 480, 300, 190, -20), room: [0, 0, 1, 1], tall: box(TALL.page[5], 460, 640, 80, -60) },
    { say: "An island with one cable has no other cable to turn to. When a volcano broke Tonga's in 2022, a few slow satellite links had to do for five weeks, until a ship had mended it.", at: "bl", flood: "deep", room: [0, 0, 1, 1], set: { at: 1, hook: 1, snap: 1, know: 5, up: 1500 }, frame: box(WIDE.page[7], 500, 312, 70, 62), tall: box(TALL.page[7], 330, 430, -84, -130) },
    { say: "Your message gets here by the cables that are left, because every stop tells the others which ones still work.", at: "br", flood: "deep", room: [0, 0, 1, 1], set: { hook: 1, snap: 1, know: 5 }, frame: box(WIDE.page[2], 640, 400, -6, -34), tall: box(TALL.page[2], 330, 450, -46, -26) },
  ],
  play: { say: "Drag the anchor onto any cable and try to stop your message. One cut leaves a stop with no way out. Find it.", at: "bl", flood: "deep", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.78], set: { hook: 1, snap: 1, know: 5 }, frame: ALL, tall: ALLT },
  handles: [{ keys: ["ax", "ay"], ranges: [[-1, 1], [-1, 1]], label: ["Anchor, left and right", "Anchor, up and down"], value: told, from: 11, at: (s, env) => add(place(env.tall ? TALL : WIDE, s), [10, -58]), drag: (p, s, env) => { const C = env.tall ? TALL : WIDE; return { ax: (p[0] - 10 - C.hit[0]) / C.reach[0] / 2, ay: (p[1] + 58 - C.hit[1]) / C.reach[1] / 2 }; } }],
  draw,
  notes: {
    answer: "Every stop on the internet knows which of its cables work, and passes that on to its neighbors. When an anchor cuts a cable, the stops at both ends notice, cross it off and tell the others. Each one then points to the best way that is left, so the next messages go around. Finding a new way around is called rerouting.",
    meet: [["A cable cut near you", "When a digger cuts the street cable, your phone can switch from Wi-Fi to the mobile network. It has two ways out, and one of them still works."], ["The eastern Mediterranean", "On 30 January 2008 two cables near Alexandria were cut within hours. Reports put the loss at 70 percent in Egypt and 60 percent in India, and the cables that were left filled up."], ["A cable ship", "It finds both ends on the sea floor, lifts them on board, joins in a new piece and lays the cable down again."]],
    number: ["99%", "of the data that crosses the oceans goes through cables on the sea floor. Only a small part goes by satellite."],
    wrong: ["Somebody in a control room picks the new way.", "Nobody has to. The stops tell each other what still works, and each one turns its own pointer. After a big cut, engineers may step in later to share out the load."],
    about: { name: "Submarine communications cable", wiki: "https://en.wikipedia.org/wiki/Submarine_communications_cable" },
    see: ["internet/routing", "internet/fiber", "internet/packets"],
  },
};

/** The last screen in words: what the anchor lies on, and what your message does about it. */
function told(s, env) {
  const C = env?.tall ? TALL : WIDE, A = F(...place(C, s)), all = C.roads.map((r) => nearest(r, A).d), d = Math.min(...all), k = all.indexOf(d), legs = (way) => `Your message arrives over ${way.legs.length} cables`;
  if (d > 40) return `The anchor lies on the open sea floor. ${legs(C.old)}`;
  return `The anchor has cut ${k === LONE ? "the only cable of one stop, and that stop is dark" : C.old.legs.some((l) => l.k === k) ? "the cable your message was in" : "a cable your message was not in"}. ${legs(C.ways[k][5])}`;
}
/** The page point under the anchor. It cannot stand on land. */
function place(C, s) {
  let p = [lerp(C.hit[0], C.lone[0], s.at) + s.ax * C.reach[0] * 2, lerp(C.hit[1], C.lone[1], s.at) + s.ay * C.reach[1] * 2]; p = p.map((v, i) => clamp(v, C.mid[i] - C.reach[i], C.mid[i] + C.reach[i]));
  for (const l of C.land) if (l.a) { const d = sub(p, l.p), r = Math.hypot(d[0], d[1] / 0.75), min = l.a * 1.12 + 26; if (r < min) p = add(l.p, r < 1 ? [min, 0] : d, r < 1 ? 1 : min / r); }
  for (let n = 0; n < 30 && C.dry(F(...p)); n++) p = p.map((v, i) => lerp(v, C.mid[i], 0.06));
  return p;
}

/** The face of a stop that has gone dark: the dial, and the edge of its paper that shows below it. */
const DARK = (() => { const d = sub(F(0, 1), F(0, 0)), h = 4.5 * Math.cos(rad(VIEW.pitch)), low = [d[0] * h, -d[1] * h]; return range(72, (i) => { const a = (i / 72) * 2 * Math.PI, p = [54.4 * Math.cos(a), 54.4 * Math.sin(a)]; return p[0] * low[0] + p[1] * low[1] > 0 ? add(p, low) : p; }); })();
const SPEED = 150, SLOT = 88, BIT = 9.4; // how fast the light runs on this chart, the length of road for one burst, and for one flash
function draw(g, s, env) {
  const { look, view, t } = env, C = env.tall ? TALL : WIDE, w = space(g, VIEW), steel = mix(look.sky, look.navy, 0.3);
  g.flood(look.deep); ground(g, w, look, C, C.soundings);
  // ---- the anchor, and the cable it has. Between one story place and the next it is lifted clear of the floor.
  const here = place(C, s), A = F(...here), all = C.roads.map((r) => nearest(r, A)), k = all.reduce((b, q, i) => (q.d < all[b].d ? i : b), 0), { s: s0, d } = all[k], road = C.roads[k], trip = env.hands ? 0 : Math.min(dist(here, C.hit), dist(here, C.lone)), free = smooth(part(trip, 90, 8)), up = s.up + trip * 1.4;
  const hook = smooth(part(s.hook, 0, 0.5)) * smooth(part(d, 104, 60)) * smooth(part(up, 260, 80)) * free, snap = smooth(part(s.snap, 0.5, 1)) * smooth(part(d, 60, 22)) * free, held = Math.max(hook, snap), P = pose(w, { at: A, up, lean: 11 }), shape = caught(road, s0, P.crook, hook * (1 - smooth(snap * 1.2))), know = s.know * smooth(part(snap, 0.3, 1)), gone = smooth(part(snap, 0, 0.3)), cut = snap > 0.01 ? k : -1;
  const step = (h) => smooth(part(know - h, 0.5, 0.95)), turned = (i) => (cut < 0 ? 0 : step(C.hops[k][i])), dark = cut < 0 ? 0 : smooth(part(know, 0, 0.35));
  // the road our message takes, by the pointers as they are at this moment: the one before the last pointers turned, and the one after
  const h = Math.min(5, Math.floor(know)), now = cut < 0 || h < 1 ? C.old : C.ways[k][h - 1], then = cut < 0 ? C.old : C.ways[k][h], u = step(h); let same = 0; now.legs.every((l, i) => l.k === then.legs[i]?.k && (same = l.q + C.roads[l.k].long));
  const over = C.old.legs.find((l) => l.k === k)?.back, reach = Math.max(now.legs.some((l) => l.k === k) ? 1 - u : 0, then.legs.some((l) => l.k === k) ? u : 0);
  C.roads.forEach((r, i) => { if (i !== k || held < 0.01) wire(w, look, r, steel); });
  if (held >= 0.01) pulled(w, look, road, s0, shape, { snap, color: steel, light: gone * reach * (1 - dark) * spill(C, k, s0, t), flip: over });
  w.shadow([A[0], A[1], 0], 78, 58, 0.7 * (1 - smooth(part(up, 0, 500)))); if (up < 1400) anchor(w, look, P, { top: view[1] });
  // ---- the stops, with a lamp at every cable
  C.at.forEach((at, i) => {
    const p = w.p(at); if (p[0] < view[0] - 120 || p[0] > view[2] + 120 || p[1] < view[1] - 120 || p[1] > view[3] + 160) return;
    const D = w.depth(at), to = (next) => (next[i] < 0 ? null : C.port(i, C.next[i].find(([b]) => b === next[i])[1])), a = i === C.goal ? heading(at, F(...C.friend)) : to(C.open.next), b = i === C.goal || cut < 0 ? a : to(C.shut[k].next), v = turned(i), top = [at[0], at[1], at[2] + 33];
    stop(w, look, { at, ports: C.ports[i], point: b == null ? (v > 0.5 ? null : a) : swing(a, b, v), mast: i === C.home, lit: 0.12 });
    C.next[i].forEach(([, n], m) => { const q = rad(C.ports[i][m]), on = n === k ? 1 - dark : 1, z = [at[0] + Math.cos(q) * (STOP - 5), at[1] + Math.sin(q) * (STOP - 5), at[2] + 36]; w.sphere({ at: z, r: 7, color: mix(look.navy, look.flash, on), gloss: 0.4 * on, depth: D - 6, width: 1 }).paint(z, () => g.glow(w.p(z), 24, look.flash, 0.6 * on), { nudge: D - 7 - w.depth(z) }); });
    if (b == null && v > 0) w.decal(top, [1, 0, 0], [0, -1, 0], (q) => q.poly(DARK, { fill: look.deep, alpha: 0.76 * v }), { nudge: D - 5 - w.depth(top) });
  });
  const phone = (at, color) => pocket(w, look, { at: [...F(...at).slice(0, 2), LAND], color, screen: (q) => { q.rect(-10, -112, 104, 58, { r: 27, fill: look.coral }); q.type(MESSAGE, [42, -73], 33, { fill: look.paper, base: "alphabetic" }); } });
  phone(C.mine, look.navy); phone(C.friend, look.mint);
  // ---- light in the cables, in bursts of eight flashes. Every third burst on our road is a letter of our message, and the others are other people's.
  const spot = (n, x) => { const [X, Y, Z] = n === k && held >= 0.01 ? shape(x) : onRoad(C.roads[n], x); return [X, Y, Z + R]; }, layerOf = (n, x) => (n === k && held >= 0.01 ? ((x > s0) !== !!over ? 3.3 : 1.8) : 0.6);
  const lane = (n, way) => { const l = way.legs.find((x) => x.k === n); return l ? { back: l.back, off: l.q, ours: true } : { back: false, off: 400 * hash(n), ours: false }; };
  const shine = (n, { back, off, ours }, a) => {
    const L = C.roads[n].long, q = SPEED * t - off, hole = back ? L - s0 : s0, sg = back ? -1 : 1;
    for (let i = Math.ceil((q - L - SLOT) / SLOT); i * SLOT < q; i++) {
      const head = q - i * SLOT, mine = ours && mod(i, 3) === 0, x = back ? L - head : head, color = mine ? look.coral : look.flash, A = a * (n === k ? (head > hole ? 1 - gone : 1) * (1 - dark) : 1) * (mine ? 1 : 0.72 * s.busy * (n === k ? 1 - gone : 1) * (hash(i, n) < 0.34 + (ours ? s.crowd : 0) ? 1 : 0)); if (A < 0.02) continue;
      const bits = mine ? bitsOf(MESSAGE[mod(i / 3, 5)]) : range(8, (m) => (m % 7 === 0 || hash(m, i, n) > 0.45 - 0.2 * s.crowd ? 1 : 0)), runs = [];
      bits.forEach((on, m) => { const e = x - sg * m * BIT; if (!on || e < STOP + 18 || e > L - STOP - 18 || (n === k && snap > 0.01 && Math.abs(e - s0) < 6 + gapOf(road) * snap)) return; const p = w.p(spot(n, e)), z = w.p(spot(n, e - sg * BIT * 0.62)); const y = layerOf(n, e); if (runs.at(-1)?.m === m - 1 && runs.at(-1).y === y) Object.assign(runs.at(-1), { m, l: [...runs.at(-1).l, p, z] }); else runs.push({ m, y, l: [p, z] }); });
      for (const y of new Set(runs.map((o) => o.y))) { const l = runs.filter((o) => o.y === y).map((o) => o.l); w.paint(spot(n, clamp(x, 0, L)), () => { for (const o of l) for (let m = 0; m < o.length; m += 4) g.glow(o[m], R * 4, color, 0.42 * A); g.line(l, { stroke: color, thick: R * 1.25, alpha: A }).line(l, { stroke: mix(color, look.paper, 0.65), thick: R * 0.5, alpha: A }); }, { layer: y }); }
    }
  };
  C.roads.forEach((r, n) => { const a = lane(n, now), b = lane(n, then); if (a.ours === b.ours && a.off === b.off) shine(n, b, 1); else { shine(n, a, 1 - u); shine(n, b, u); } });
  // ---- what the stops tell each other
  if (s.here > 0.02) C.next[1].forEach(([, n], m) => { if (n === k && cut >= 0) return; const r = C.roads[n], span = r.long - 220, on = (q) => onRoad(r, r.i === 1 ? q : r.long - q), lift = 1100 * (1 - smooth(part(s.here, 0.08 * m, 0.7 + 0.08 * m))); const v = mod((t * 62) / span + m * 0.37 + (env.tall ? 0.06 : 0.1), 1); slip(w, look, { at: on(lerp(span + 110, 110, v)), text: "still here", dir: w.p(on(100))[0] > w.p(on(200))[0] ? 1 : -1, k: 0.86 * smooth((Math.min(v, 1 - v) * span) / 16), lift }); });
  if (cut >= 0 && know > 1 && know < 3.9) C.next.forEach((list, i) => list.forEach(([j, n]) => { const from = C.hops[k][i], f = part(know - 1 - from, 0.05, 1); if (n === k || C.hops[k][j] <= from || f <= 0 || f >= 1) return; const r = C.roads[n], x = lerp(110, r.long - 110, f); slip(w, look, { at: onRoad(r, r.i === i ? x : r.long - x), text: "cut", dir: C.page[j][0] > C.page[i][0] ? 1 : -1, k: smooth(Math.min(f, 1 - f) * 6) }); }));
  w.done();
}
/** How much of the message is running out of the broken end at this moment. */
function spill(C, k, s0, t) { const leg = C.old.legs.find((l) => l.k === k); if (!leg) return 0.4; const q = leg.q + (leg.back ? C.roads[k].long - s0 : s0), d = mod(SPEED * t - q, 3 * SLOT); return 0.3 + 0.7 * Math.exp(-(((d > 1.5 * SLOT ? d - 3 * SLOT : d) - 38) ** 2) / 3600); }
