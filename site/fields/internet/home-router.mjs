// A house at night with its front taken off, and the ground cut open along the same line, so both roads of a message lie in one picture:
// through the air from the phone to the box, and through the cable under the garden and the street.
// The bars are computed from where the phone is: the distance to the box and every wall in between (`lost` in _home-router.mjs). The cable never enters that sum.
import { space, add3, turned } from "../../engine/solid.mjs";
import { clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { card, facing, phone, stand, stop } from "./parts.mjs";
import { BOX, EAR, VIEW, bars, count, digger, door, earth, ground, house, lead, line, lost, near, post, road, sky, street } from "./_home-router.mjs";

/** Where the phone goes, by its foot. walk 0 to 1: in the story, from the bedroom over the landing and halfway down the stairs. 1 to 2: in the exercise, down the stairs, out of the front door, through the garden and up to the hole in the street. */
const HALF = [408, 300, 240], legs = (pts) => ({ pts, at: pts.slice(1).reduce((l, p, i) => [...l, l[i] + Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2])], [0]) }), INSIDE = legs([[-700, 110, 670], [-90, 170, 670], [92, 300, 670], HALF]);
const outside = [0, 310].reduce((o, S) => { const { GATE, DIG } = street(S); o[S] = legs([HALF, [578, 300, 8], [700, 120, 0], [806, 110, 0], [850, 110, -30], [GATE, 110, -30], [GATE + 14, 110, -22], [DIG - 258, 110, -22]]); return o; }, {});
const spot = (walk, S) => { const { pts, at } = walk <= 1 ? INSIDE : outside[S], to = clamp(walk <= 1 ? walk : walk - 1) * at.at(-1), i = Math.max(1, at.findIndex((v) => v >= to - 1e-6)), k = (to - at[i - 1]) / (at[i] - at[i - 1]); return pts[i].map((v, j) => lerp(pts[i - 1][j], v, k)); };
const heart = ([x, , z]) => [x, z + 255], OVER = [-130, 40, 292]; // the middle of the phone in the plane of the cut, and the place of a card above the box
/** The way of a card through the air, in a low arc. */
const air = (from, to, u) => { const [a, b] = [from, to], c = [lerp(a[0], b[0], 0.62), Math.max(a[2], b[2]) + 90], v = 1 - u; return [v * v * a[0] + 2 * u * v * c[0] + u * u * b[0], lerp(a[1], b[1], u), v * v * a[2] + 2 * u * v * c[1] + u * u * b[2]]; };
const TRAY = [-610, 300, 330];
/** What the exercise remembers from one picture to the next. page: 1 while a page that has loaded is on the screen. heard: did the box hear the last tap? again: is the cable already as this button would have it? */
const mind = { page: 0, was: 0, heard: null, again: false };

const whole = (s) => s.dig > 2.5, lit = (s, env) => count(...heart(spot(s.walk, near(env))), near(env));
/** Where the phone is, in words. */
const room = (s, env) => { const S = near(env), [x, , z] = spot(s.walk, S); return z > 0.5 ? "on the stairs" : x < 700 ? "in the hall" : x < 860 ? "in the doorway" : x < street(S).GATE ? "in the garden" : "in the street"; };
const HOUSE = { frame: [-980, -1300, 1800, 1320], tall: [-960, -1330, 1250, 1400] }, ALL = { frame: [-1000, -2060, 4000, 2490], tall: [-960, -1960, 1960, 2750] };
export default {
  ask: "Why can the bars be full when nothing loads?",
  live: true, still: 0.6, thumb: 1, strip: [1, 4, 6, 8],
  opening: { walk: 0, tune: 1, call: 0, send: 0, go: 0, turn: 1, drop: 0, back: 0, wipe: 0, load: 0, fail: 0, pic: 0, sheet: 0, done: 0, dig: 0 },
  frame: HOUSE.frame, tall: HOUSE.tall,
  title: { set: { tune: 0, go: 0.4, send: 1 }, at: "tr", frame: ALL.frame, tall: [-960, -1960, 1960, 2300], room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1] },
  beats: [
    { say: "A box in the hall calls out by radio, about ten times a second. The curved bars on the phone upstairs show how strongly the phone hears the box. All four are lit.", at: "l", on: "deep", set: { call: 1 }, frame: [-960, -1290, 1250, 1340], tall: HOUSE.tall, low: { at: "bl" } },
    { say: "You tap a link. The phone puts the question on a card and sends it back through the same air.", at: "l", set: { go: 0.25, send: 1, load: 0.12 }, frame: [-780, -1250, 480, 500], tall: [-790, -1270, 520, 560] },
    { say: "The air road ends at the box. The box turns the card over to see where it has to go. That address is far outside the house.", at: "bl", on: "deep", set: { go: 1, turn: 0, load: 0.3 }, frame: [-360, -430, 700, 560], tall: [-340, -440, 680, 620] },
    { say: "So the box, called a router, drops the card into a cable. It runs under the garden and the street, then from stop to stop to the computer that has the page.", at: "tr", set: { go: 1.36, turn: 0, load: 0.5 }, frame: [-330, -1330, 3400, 2100], tall: [-230, -640, 1560, 1300], room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 0.98], low: { frame: [-300, -900, 2300, 1500] } },
    { say: "The page comes back the same way, cut into many cards: up the cable, into the box and through the air to the phone.", on: "deep", set: { go: 2.4, turn: 0, back: 1, load: 0.6 }, frame: [-900, -1300, 2050, 1380], tall: [-960, -1500, 1830, 1880], tallRoom: [0, 0.08, 1, 0.78] },
    { say: "Then an excavator bites through the cable under the street. On the house side the light goes out.", on: "deep", set: { go: 2.4, turn: 0, back: 2, load: 1, dig: 2 }, frame: [1500, -390, 1060, 870], tall: [1209, -456, 820, 1000] },
    { say: "The bars stay full.", size: "l", at: "l", set: { call: 1, go: 2.4, back: 2, wipe: 1, load: 0.18, dig: 2 }, frame: [-820, -1255, 400, 500], tall: [-800, -1270, 380, 520] },
    { say: "The next question still flies to the box, but the box has nowhere to send it. The phone waits, then gives up.", on: "deep", set: { call: 1, go: 3.4, turn: 0, drop: 1, back: 2, wipe: 1, load: 0.4, fail: 1, dig: 2 }, ...HOUSE },
    { say: "The printer is on the same home network, so a photo can still reach it. It only has to get to the box and back out into the house.", at: "l", on: "deep", set: { go: 3.4, turn: 0, drop: 1, back: 2, wipe: 1, pic: 3, sheet: 1, done: 1, dig: 2 }, frame: [-960, -1290, 1020, 1330], tall: [-960, -1300, 1050, 1340] },
    { say: "The box goes on calling whether its cable is alive or dead. The bars show how strongly the phone hears it, and they tell you nothing about the cable.", at: "tr", set: { call: 1, go: 3.4, turn: 0, drop: 1, back: 2, wipe: 1, load: 0.4, fail: 1, pic: 3, sheet: 1, dig: 2 }, ...ALL, room: [0, 0, 1, 1], tallRoom: [0, 0.19, 1, 1], low: { frame: [-960, -1900, 2900, 2300] } },
  ],
  play: { say: "Carry the phone out until it shows a page and only one bar. Then get four bars and no page.", on: "deep", set: { call: 1, walk: 1.15, go: 4.4, drop: -1, fail: 0, load: 0, dig: 3 }, frame: [-190, -800, 2420, 1290], tall: [-175, -1960, 1741, 2620], tallRoom: [0, 0.095, 1, 0.825], low: { frame: [1038, -561, 1543, 1071] } },
  handles: [{ key: "walk", min: 1, max: 2, keeps: true, label: "Where the phone is, from the stairs to the street", from: 11, at: (s, env) => { const p = space({ look: {}, px: 1 }, VIEW).p(spot(s.walk, near(env))); return [p[0], p[1] + (env?.tall || env?.low ? 34 : -41)]; }, value: (s, env) => `The phone is ${room(s, env)}, with ${lit(s, env) === 1 ? "one bar" : `${["no", "", "two", "three", "four"][lit(s, env)]} bars`}${mind.page ? " and a page on its screen" : ""}. The cable is ${whole(s) ? "whole" : "cut"}` }],
  buttons: [
    { name: "ask", label: "Tap a link", from: 11, lasts: 7, says: (s, env) => !lit(s, env) ? "The phone doesn't hear the box, so nothing leaves it" : whole(s) ? "The card goes through the air and down the cable, and the page comes back and fills the screen" : "The card gets as far as the box and falls to the floor. The phone says: no internet" },
    { name: "cut", label: "Cut the cable", from: 11, lasts: 2.6, set: { dig: 2 }, says: "The excavator tears the cable apart, and the light goes out on the side of the house. The bars stay as they were" },
    { name: "join", label: "Join it", from: 11, lasts: 2.4, set: { dig: 3 }, says: "The cable is joined with a sleeve, and it is lit all the way to the box" },
  ],
  draw(g, s, env) {
    // The numbers of the story, spread out so that one thing happens after the other: the card arrives, turns over, and only then moves on
    const trip = s.go > 2.4 ? s.go - 2.4 : s.go, q = { ...s, go: trip < 1 ? Math.min(1, trip / 0.7) : trip >= 2 || s.go < 2.4 ? trip : 1 + part(trip, 1.45, 2), turn: 1 - part(1 - s.turn, 0.62, 0.86), drop: smooth(part(s.drop, s.dig > 2 ? 0 : 0.84, 1)), pic: Math.min(2, s.pic), sheet: part(s.sheet, 0.7, 1), note: s.done > 0.5 ? "Printed" : "No\ninternet", noted: Math.max(part(s.fail, 0.86, 1), part(s.done, 0.86, 1)) };
    const { look, t, since, hands } = env, S = near(env), w = space(g, VIEW), east = space(g, { ...VIEW, at: w.p([-S, 0, 0]) }), foot = spot(s.walk, S), here = heart(foot), P = [here[0], 60, here[1]], n = bars(...here, S), on = part(n[0], 0, 0.5);
    let { dig } = s, open = part(dig, 1, 1.9), cut = part(dig, 1.02, 1.4) - part(dig, 2.35, 2.75), mend = part(dig, 2.55, 2.85), train = range(5, (i) => (s.back < 1 ? 1.22 * part(s.back, 0.35, 1) : 1.22 + 0.7 * (s.back - 1)) - 0.21 * i);
    if (!hands) Object.assign(mind, { page: 0, was: 0, heard: null }); else Object.assign(q, { note: "No\nWi-Fi", noted: mind.page ? 0 : part(on, 0.5, 0) }); // out of reach, a phone without a page says so
    if (hands && since.ask < 1e6 && (!mind.page || since.ask < 6.9 || env.still)) { // a page: the question goes out, and five cards come back
      const T = since.ask, ok = whole(s); if (T < 0.05 && mind.page) Object.assign(mind, { was: 1, page: 0 });
      if (mind.heard === null || T < 0.05 || env.still) mind.heard = on >= 0.5 || mind.page > 0; if (on < 0.5 && T < (ok ? 6.9 : 1.5) && !mind.page) mind.heard = false; // carried out of reach before the cards were through
      Object.assign(q, { go: 0, turn: 1, drop: 0, wipe: 1, load: 0.05 }); train = train.map(() => 0); mind.was *= T < 0.25 ? 1 : 0; if (env.still && !ok) mind.page = 0;
      if (!mind.heard) q.noted *= part(T, 0.5, 0.8);
      else {
        Object.assign(q, { go: smooth(part(T, 0.25, 1.45)) + (ok ? part(T, 2, 3.5) ** 1.5 : 0), turn: 1 - smooth(part(T, 1.5, 1.9)), drop: ok ? 0 : part(T, 2.3, 3.1), send: part(T, 0.1, 0.4) - part(T, 1.4, 1.8), load: Math.min(0.12 * T, 0.5) });
        if (ok) { train = range(5, (i) => part(T, 3.4 + i * 0.3, 5.5 + i * 0.3)); q.load = 0.12 * T + 0.2 * part(T, 5, 7); q.wipe = 0; if (T >= 6.9) mind.page = 1; } else if (on >= 0.5) Object.assign(q, { note: "No\ninternet", noted: part(T, 4.6, 4.9) * part(on, 0.5, 1) });
      }
    } else mind.heard = null;
    if (hands && since.cut < 1e6) { const T = since.cut; if (T < 0.05) mind.again = dig < 2.5; if (!mind.again) { dig = T < 0.7 ? 0.55 + 0.45 * part(T, 0, 0.7) : 1 + part(T, 0.7, 2.3); open = 1; cut = part(dig, 1.02, 1.4); mend = 1 - part(dig, 1, 1.08); } }
    if (hands && since.join < 1e6) { const T = since.join; if (T < 0.05) mind.again = dig > 2.5; if (!mind.again) { dig = 2 + part(T, 0, 2.2); open = 1; cut = 1 - part(dig, 2.35, 2.75); mend = part(dig, 2.55, 2.85); } }
    const alive = 1 - smooth(part(cut, 0, 0.45)), page = train.reduce((v, u) => v + smooth(part(u, 0.9, 1)), 0) * 0.2 * part(q.wipe, 0.3, 0), full = Math.max(page, mind.was * part(since.ask, 0.25, 0), mind.page * part(env.pos, 10.55, 10.9)), there = hands ? part(on, 0.5, 1) : 1; // there: a card on its way fades when the phone is carried out of reach

    g.flood(look.ground); sky(w, g, look, env.view); ground(w, g, look, S);
    const boat = (d, W, H) => picture(d, look, W, H);
    house(w, g, look, { open: door(here[0]), sheet: q.sheet, photo: boat });
    // the box from the Wi-Fi page, on its table in the hall
    g.shadow(w.p([BOX[0], BOX[1], 1]), 130, 44, 0.45); w.cylinder({ at: [BOX[0], BOX[1], 0], r: 62, h: 9, color: look.navy }).cylinder({ at: [BOX[0], BOX[1], 9], r: 12, h: 116, color: look.navy, n: 24 }).done().cylinder({ at: [BOX[0], BOX[1], 122], r: 128, h: 14, color: mix(look.brass, look.navy, 0.28), gloss: 0.2 }).done();
    lead(w, g, look, alive, t); stop(w, look, { at: BOX, k: 1.5, mast: true, ports: [0], lit: alive * 0.9 }); w.done();
    earth(w, g, look, open, S); line(w, g, look, { cut, mend, t, S }); digger(east, g, look, dig);

    // radio: the call of the box, and what the phone sends
    waves(w, g, look, EAR, here, look.sky, s.call * on, t); waves(w, g, look, here, EAR, look.coral, q.send * on, t);
    if (q.pic > 1) waves(w, g, look, EAR, [TRAY[0] + 70, TRAY[2] - 20], look.coral, s.done * smooth(part(q.pic, 1, 1.2)), t);
    const put = (at, o) => { if (at[0] < 3300) card(w, look, { at, k: 1.1, shadow: true, ...o }); w.done(); }, sway = (u) => 7 * Math.sin(u * Math.PI);
    train.forEach((u, i) => { if (u > 0.005 && u < 0.995) put(u < 0.55 ? road(1 - u / 0.55) : air(OVER, P, smooth((u - 0.55) / 0.45)), { n: i + 1, turn: 0, color: look.mint, address: "your phone", k: 0.86, alpha: there < 1 ? there : undefined, tilt: [["z", -sway(u)]] }); });
    if (q.go < 1.99 && q.go > 0.002) { const d = q.drop, fall = d * d, at = q.go < 1 ? air(P, OVER, q.go) : add3(road(q.go - 1), [345 * d, 250 * d, 90 * d * (1 - d) - 218 * fall]); put(at, { n: "?", letter: "?", turn: q.turn, tilt: [["x", -14 * smooth(d)], ["z", q.go < 1 ? sway(q.go) : 26 * Math.sin(Math.PI * d) - 7 * d]] }); }
    if (q.pic > 0.002 && q.pic < 1.99) { const at = q.pic < 1 ? air(P, OVER, q.pic) : air(OVER, TRAY, q.pic - 1), tilt = [["z", sway(q.pic)]], T = facing(w, tilt), v = part(q.pic, 0.85, 1.15); card(w, look, { at, k: 1.1, shadow: true, turn: 1 - v, n: 1, letter: "", address: "printer", tilt }); if (v < 0.5) w.decal(add3(at, turned([0, 0, 1], T), 8), turned([1 - 2 * v, 0, 0], T), turned([0, -1, 0], T), (d) => boat(d, 88, 104), { nudge: -20 }); w.done(); }

    g.shadow(w.p([foot[0], foot[1], foot[2] + 1]), 150, 34, 0.5);
    const shown = n.map((v, i) => v * Math.max(1 - part(s.tune, 0.02 + (3 - i) * 0.05, 0.1 + (3 - i) * 0.05), part(s.tune, 0.4 + i * 0.14, 0.52 + i * 0.14)));
    phone(w, look, { at: stand(w, foot, 242), glow: 0.07, screen: (d) => face(d, look, shown, q, full, boat) }); w.done(); post(w, look, S);
  },
  notes: {
    answer: "The bars show how strongly the phone hears the box in the house, and nothing else. A message goes by radio to that box, the router, and then leaves the house through a cable. When the cable fails, the box keeps calling and the bars stay full, but the question gets no further than the box.",
    meet: [["The exclamation mark", "Some phones put one beside the Wi-Fi sign. It usually means that the phone hears the box, but gets little or no answer from the internet."], ["The page that loads anyway", "Some phones switch to the cellular network when the Wi-Fi has no internet. The bars stay full, the cable stays dead, and the page arrives from a cell tower."], ["The second box", "In many homes the cable ends in a modem. It turns the signals on the line into signals that the devices at home can use. It stands beside the router, or the two share one box."], ["Digging in the street", "In the United States and Canada, phone, television and internet lines made up 51 percent of the reports of damage to buried lines in 2025."], ["A house without a cable", "In some homes the second road is a dish that talks to satellites, or a box that listens to a cell tower. It can fail in the same way, with every bar lit."]],
    number: ["10", "times a second: how often a Wi-Fi box usually calls out its name, with or without internet. On this page the calls are slowed down, and the phone, the box and the cards are much too large for the house. The garden is short, so the bars drop sooner than behind a real front door."],
    wrong: ["If nothing loads, the Wi-Fi is down.", "Wi-Fi is the short road through the air, from the phone to the box. It can work perfectly while the long road behind the box is broken."],
    about: { name: "Residential gateway", wiki: "https://en.wikipedia.org/wiki/Residential_gateway" }, see: ["internet/wi-fi", "internet/routing", "internet/fiber", "internet/domain-name"],
  },
};

/** Radio from a to b, [x, z] in the plane of the cut: arcs that set out from a, weaker with every wall they have been through. Blue on a light wall is darker than blue at night. */
function waves(w, g, look, a, b, color, alpha, t) {
  if (alpha < 0.01) return; const D = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = Math.atan2(b[1] - a[1], b[0] - a[0]), r0 = 105, r1 = D - 125, gap = 66, n = Math.ceil((r1 - r0) / gap), out = a === EAR;
  for (let i = 0; i < n; i++) {
    const r = r0 + ((i + ((t * 1.1) % 1)) * gap), x = a[0] + Math.cos(dir) * r, z = a[1] + Math.sin(dir) * r; if (r > r1) continue;
    const force = clamp((41 - (out ? lost(x, z) : lost(a[0], a[1]) - lost(x, z) + 8)) / 24, 0.1, 1), wide = Math.min(0.56, 270 / r), ends = smooth((r - r0) / 50) * smooth((r1 - r) / 60), inside = smooth((780 - x) / 60) * smooth((1340 - z) / 40);
    g.line(range(15, (j) => { const c = dir + (j / 14 - 0.5) * wide; return w.p([a[0] + Math.cos(c) * r, -20, a[1] + Math.sin(c) * r]); }), { stroke: color === look.sky ? mix(look.sky, look.ground, 0.5 * inside) : color, thick: 4 + 10 * force, alpha: alpha * ends * (0.2 + 0.8 * force) });
  }
}
/** The screen: four curved bars above, and the page below them. */
function face(g, look, lit, q, page, boat) {
  const c = [0, -58], bar = (v) => mix(mix(look.navy, look.soft, 0.16), look.paper, v);
  g.wedge(c, 27, -0.75 * Math.PI, -0.25 * Math.PI, { fill: bar(lit[0]) }); for (let i = 1; i < 4; i++) g.arc(c, 20 + i * 28, -0.75 * Math.PI, -0.25 * Math.PI, { stroke: bar(lit[i]), thick: 17, cap: "butt" });
  const X = -90, Y = -26, W = 180, H = 204; g.rect(X, Y, W, H, { r: 9, fill: mix(look.edge, look.navy, 0.75), stroke: mix(look.navy, look.soft, 0.4), width: 1 });
  if (page > 0.002) g.with({ clip: [[X, Y], [X + W, Y], [X + W, Y + H * page], [X, Y + H * page]] }, () => { g.rect(X, Y, W, H, { r: 9, fill: look.paper }); g.with({ at: [0, Y + 60] }, () => boat(g, 156, 92)); g.line([[-78, 100], [40, 100]], { stroke: look.edge, thick: 10, cap: "butt" }).line([[-78, 122], [76, 122]], { stroke: look.edge, thick: 5, cap: "butt", alpha: 0.6 }).line([[-78, 139], [70, 139]], { stroke: look.edge, thick: 5, cap: "butt", alpha: 0.6 }).line([[-78, 156], [30, 156]], { stroke: look.edge, thick: 5, cap: "butt", alpha: 0.6 }); });
  const a = q.note ? clamp(q.noted) : 0; if (a > 0.01) q.note.split("\n").forEach((l, i, all) => g.type(l, [0, 80 + (i - (all.length - 1) / 2) * 48], 50, { fill: look.paper, italic: true, alpha: a }));
  if (q.load > 0.003 && page < 0.99) g.line([[X + 10, Y + 16], [X + W - 10, Y + 16]], { stroke: mix(look.navy, look.soft, 0.4), thick: 7, alpha: part(page, 0.12, 0) * (1 - a) }).line([[X + 10, Y + 16], [X + 10 + (W - 20) * clamp(q.load), Y + 16]], { stroke: look.coral, thick: 7, alpha: part(page, 0.12, 0) * (1 - a) });
}
/** A sail on the sea at noon: the picture on the page, and the photo. */
function picture(g, look, W, H) {
  const x = -W / 2, y = -H / 2, k = Math.min(W, H) / 100; g.with({ clip: [[x, y], [x + W, y], [x + W, y + H], [x, y + H]] }, () => {
    g.rect(x, y, W, H, { fill: mix(look.sky, look.paper, 0.35) }).circle([x + W * 0.78, y + H * 0.26], 11 * k, { fill: look.flash }).rect(x, y + H * 0.62, W, H * 0.38, { fill: shade(look.mint, -0.22) });
    g.poly([[-2 * k, -38 * k], [-2 * k, 12 * k], [-34 * k, 12 * k]], { fill: look.paper, stroke: look.edge, width: 0.7 }).poly([[3 * k, -30 * k], [3 * k, 12 * k], [24 * k, 12 * k]], { fill: look.coral, stroke: look.edge, width: 0.7 }).poly([[-36 * k, 16 * k], [32 * k, 16 * k], [22 * k, 28 * k], [-26 * k, 28 * k]], { fill: look.navy, stroke: look.edge, width: 0.7 });
  }).rect(x, y, W, H, { stroke: look.edge, width: 1 });
}
