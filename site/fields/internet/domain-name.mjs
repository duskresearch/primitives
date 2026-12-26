// A name is three pieces of coral with brass dots between them. Behind each piece stands the cabinet that has a drawer with that word on it.
// `n` is the clock of one search: 0 the laptop asks, 1 the helper has the question, 1 to 2 the first cabinet, 2 to 3 the second, 3 to 4 the third, 4 to 5 the number goes home.
import { space } from "../../engine/solid.mjs";
import { clamp, length, lerp, part, phase, range, smooth, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { ADDRESS, CABINET, VIEW, cabinet, cable, drawerAt, floor, heading, hover, laptop, link, port, stand, stop, swing } from "./parts.mjs";
import { note } from "./_domain-name.mjs";

const flat = space({ look: { ink: "#000", edge: "#000" } }, VIEW), F = (x, y) => floor(flat, [x, y]);
// In the order they are asked. x, y: the floor point under each cabinet, on a wide page and on a phone. row: the drawer that opens. w: the width of the block in front.
const TOWER = [
  { word: "org", roof: "", row: 2, w: 156, names: ["com", "net", "org", "es", "in", "jp"], wide: [0, 0], tall: F(95, 0) },
  { word: "example", roof: "org", row: 3, w: 300, names: ["un", "w3", "gnu", "example", "ietf", "eff"], wide: [-282, 0], tall: F(-112, -238) },
  { word: "www", roof: "example", row: 2, w: 206, names: ["mail", "shop", "www", "news", "help", "ftp"], wide: [-588, 0], tall: F(128, -476) },
];
const NAME = "www.example.org", H = 98, DEEP = 46, FRONT = -150;
const HOME = { wide: { stop: F(-436, 214), top: F(-742, 226) }, tall: { stop: F(-186, 128), top: F(76, 446) } };
const spots = (tall) => { const k = tall ? "tall" : "wide"; return { cabs: TOWER.map((c) => ({ ...c, at: [c[k][0], c[k][1], 0] })), stop: HOME[k].stop, top: HOME[k].top }; };
const OUT = 0.95;

export default {
  ask: "How does a name like www.example.org find the right computer?",
  live: true, still: 0.5,
  opening: { n: 4, a: 1, b: 1, c: 1, open: 0, net: 1 }, // open: every drawer stands out, as on the title. net: the helper and the laptop have come in
  frame: [-930, -410, 1040, 730], tall: [-300, -700, 560, 1040],
  title: { set: { net: 0, n: 0.25, open: 1 }, frame: [-740, -422, 870, 645], tall: [-342, -640, 566, 740], room: [0.03, 0, 1, 1], tallRoom: [0, 0.075, 1, 0.795] },
  beats: [
    { say: "You type a name. Computers can only reach each other by number, so your laptop has to ask for one.", at: "l", set: { n: 0.25 }, frame: [-905, -56, 380, 300], tall: [-96, 128, 280, 448] },
    { say: "The question goes to a helper, often a machine at your internet company. Its job is to go and find out.", at: "br", room: [0, 0, 1, 1], set: { n: 1 }, frame: [-855, -73, 726, 454], tall: [-290, -100, 400, 640] },
    { say: "The helper reads the name from its end, the last piece first.", at: "bl", set: { n: 1, b: 0, c: 0 }, frame: [-300, -74, 380, 220], tall: [-120, -170, 290, 440] },
    { say: "The first cabinet knows only the endings of names. Its org drawer says where to go next: the org cabinet.", at: "r", set: { n: 1.49, b: 0, c: 0 }, frame: [-190, -240, 280, 290], tall: [-110, -260, 300, 350] },
    { say: "The org cabinet knows who looks after\neach name in front of org. Its example\ndrawer points on to one more cabinet.", at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.16, 1, 1], set: { n: 2.49, a: 0, c: 0 }, frame: [-484, -350, 720, 450], tall: [-306, -510, 320, 440] },
    { say: "That one belongs to example.org itself,\nand it has the number.", at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.13, 1, 1], set: { n: 3.49, a: 0, b: 0 }, frame: [-740.5, -431, 398, 249], tall: [-76, -652, 306, 320] },
    { say: "No cabinet holds\nthe whole list. Each one\nonly knows the next step.", size: "l", at: "br", room: [0, 0, 1, 1], set: { n: 4 }, frame: [-930, -462, 1130, 915], tall: [-300, -700, 560, 1040] },
    { say: "Read from its end, the name opened one drawer after another, and the last one held the number. The helper keeps a copy, so the next answer comes at once.", at: "br", room: [0, 0, 1, 1], set: { n: 5 }, frame: [-962, -146, 957, 598], tall: [-262, -40, 480, 640] },
  ],
  play: { say: "Ask for the first time, and the question goes to all three cabinets. Ask again and see where the answer comes from.", at: "br", room: [0, 0, 1, 1], set: { n: 5 }, frame: [-930, -440, 1120, 905], tall: [-300, -700, 560, 1040] },
  buttons: [{ name: "first", label: "Ask for the first time", from: 9, lasts: 9, says: "The question went to all three cabinets, one after another. The last one had the number, and the page has opened. The helper keeps a copy." }, { name: "again", label: "Ask again", from: 9, lasts: 2.6, says: "The helper answered from its copy. No cabinet was asked, and the page opened at once." }],
  thumb: 7, strip: [2, 4, 6, 7],
  draw(g, s, env) {
    g.flood(env.look.ground);
    const { look, tall, t } = env, w = space(g, VIEW), { cabs, stop: S0, top: L0 } = spots(tall), off = F(-560 * (1 - s.net), 420 * (1 - s.net)), away = (p) => [p[0] + off[0], p[1] + off[1], 0], S = away(S0), L = away(L0), run = search(s, env), { n } = run, bright = [s.a, s.b, s.c];

    // ---- the cables on the floor
    const road = cabs.map((c) => cable(S, [c.at[0], c.at[1] - CABINET.d / 2])), home = cable(S, L);
    const grown = part(s.net, 0.4, 1); if (grown > 0.005) road.forEach((p) => { const all = length(p); link(w, look, { points: upto(p, lerp(80, all, grown) / all).map((q) => [q[0], q[1], 0]), trim: [75, 0] }); }); link(w, look, { points: home, trim: [75, 158] });

    // ---- the three cabinets, each with the drawer that has the next piece of the name on it
    cabs.forEach((c, k) => {
      const out = OUT * Math.max(phase(n, k + 1.26, k + 1.42), run.shut), D = w.depth([c.at[0], c.at[1], CABINET.h / 2]), one = { at: c.at, names: c.names, on: range(6, (i) => +(i === c.row && out > 0.02)), open: out > 0 ? { [c.row]: out } : {} };
      cabinet(w, look, one);
      // the name on its roof. The first one has none, so it gets a dot
      w.decal([c.at[0], c.at[1], CABINET.h], [1, 0, 0], [0, -1, 0], (q) => (c.roof ? q.type(c.roof, [0, 12], c.roof.length > 4 ? 35 : 50, { fill: look.paper, base: "alphabetic" }) : q.circle([0, 0], 14, { fill: look.brass, stroke: look.edge, width: 1 })), { nudge: D - 5 - w.depth([c.at[0], c.at[1], CABINET.h]) });
      const up = Math.max(phase(n, k + 1.36, k + 1.48), phase(run.shut, 0.35, 1)); if (up > 0.01) { const p = drawerAt(one, c.row, out * 84); note(w, look, { at: stand(w, [p[0], p[1] + 18, p[2]], k === 2 ? 33 : 48), k: 0.74, rise: up, depth: D - 2.4, color: look.mint, ...reply(k, cabs) }); }
    });
    // ---- the name
    cabs.forEach((c, k) => { block(w, look, [c.at[0], c.at[1] + FRONT, 0], c, bright[k]); if (k) { const b = cabs[k - 1], x = (c.at[0] + c.w / 2 + b.at[0] - b.w / 2) / 2, p = tall ? [c.at[0] + c.w / 2 + 24, c.at[1] + FRONT, 17] : [x, c.at[1] + FRONT, 17]; w.shadow([p[0] + 5, p[1] - 5, 0], 26, 22, 0.6); w.sphere({ at: p, r: 17, color: mix(look.ground, look.brass, lerp(0.45, 1, Math.max(bright[k], bright[k - 1]))) }); } });

    // ---- the helper, and its pointer
    const to = [0, 1, 2].map((k) => port(road[k])), back = port(home), aim = swing(swing(swing(to[0], to[1], phase(n, 1.95, 2.12)), to[2], phase(n, 2.95, 3.12)), back, phase(n, 3.98, 4.14));
    stop(w, look, { at: S, ports: [...to, back], point: run.again != null ? back : run.shut > 0 ? swing(to[0], back, run.shut) : aim, lit: run.lit });
    // ---- the laptop
    const loaded = run.page; laptop(w, look, { at: L, screen: (q) => browser(q, look, loaded, n < 0.4 ? t : 0) });
    if (run.copy > 0.02) { const rise = run.copy < 1 ? phase(run.copy, 0.2, 1) : 1, p = stand(w, [S[0], S[1], 34], lerp(34, 96, rise)); note(w, look, { at: p, k: 0.74, rise, layer: 2, color: look.mint, shadow: true, ...reply(2, cabs) }); }
    traveler(w, look, run, cabs, S, L);
    w.done();
  },
  notes: {
    answer: "Your computer asks a helper, called a resolver, which reads the name from the end. One machine knows who looks after org. That one knows who looks after example.org. And that one knows the number for www.example.org. The resolver passes the number on and keeps a copy for next time. Together these machines are called the Domain Name System, or DNS.",
    meet: [
      ["Moving a website", "The name stays the same and only the number in the last drawer changes. Old copies can hang around for hours, so some visitors see the old site for a while."],
      ["Before 1983", "Every name on the network sat in one file, kept at SRI, a research institute in California. Everybody copied that file, and it could not keep up."],
      ["When a site is down", "The site may be fine and its last cabinet unreachable. Once the old copies run out, nobody can look up the number, and the name goes nowhere."],
      ["This page", "Your device asked its helper about primitiv.es. The ending es belongs to Spain, and the helper most likely still remembered which cabinet looks after it."],
    ],
    number: ["13", "The number of names for the first cabinet, the letters a to m. Behind them stand about two thousand copies all over the world, so one is usually near."],
    wrong: ["One big computer keeps the list of every name.", "No single machine has it. The list is shared out over a huge number of machines, and each one looks after its own names. Nobody has to tell the rest about a new one."],
    about: { name: "Domain Name System", wiki: "https://en.wikipedia.org/wiki/Domain_Name_System" }, see: ["computing/prefix-tree", "internet/routing", "internet/cache"],
  },
};

/** How far the search is. On the last screen the buttons run it. shut: the drawers left open by the search before, sliding home. */
function search(s, env) {
  const { first = Infinity, again = Infinity } = env.hands ? env.since : {}, at = (n, shut) => ({ n, shut, copy: n > 4.14 ? 1 : shut, lit: Math.max(shut, phase(n, 4.05, 4.4)), page: Math.max(shut, phase(n, 4.9, 5)) });
  if (first < 60) return at(Math.min(5, Math.max(0, first - 0.45) / 1.7), 1 - phase(first, 0, 0.42));
  if (again < 60) { const u = Math.min(1, again / 2.4); return { ...at(5, 0), again: u, page: phase(u, 0.95, 1) }; }
  return s.open > 0 ? { ...at(s.n, s.open), copy: 0, lit: 0, page: 0 } : at(s.n, 0);
}
/** What the note in drawer k says: where the next cabinet is, or the number. */
const reply = (k, cabs) => { if (k === 2) return { number: ADDRESS }; const a = flat.p(cabs[k].at), b = flat.p(cabs[k + 1].at); return { arrow: Math.atan2(b[1] - a[1], b[0] - a[0]), text: cabs[k + 1].roof }; };
/** The question on its way out and the reply on its way back. */
function traveler(w, look, { n, again }, cabs, S, L) {
  const dial = stand(w, [S[0], S[1], 34], 96), desk = stand(w, [L[0], L[1] - 20, 20], 46), fly = (a, b, u, h) => { const v = smooth(u), p = a.map((c, i) => lerp(c, b[i], v)); return stand(w, p, h * Math.sin(Math.PI * v)); };
  const ask = { color: look.coral, ask: NAME }, answer = (k) => ({ color: look.mint, ...reply(k, cabs) }), put = (at, face, turn = 1, rise = 1) => note(w, look, { at, k: 0.74, turn, rise, layer: 3, shadow: true, ...face });
  // a question comes up out of the laptop, and the number sinks into it
  if (again != null) { const f = part(again, 0.4, 0.52); return again < 0.46 ? put(fly(desk, dial, again / 0.4, 60), ask, 1 - 2 * f, part(again, 0, 0.06)) : again < 0.98 && put(fly(dial, desk, part(again, 0.52, 0.9), 60), answer(2), 2 * f - 1, 1 - part(again, 0.9, 0.98)); }
  if (n < 1) return put(fly(desk, dial, part(n, 0.3, 0.95), 60), ask, 1, phase(n, 0, 0.16));
  if (n >= 4) return n < 4.98 && put(fly(dial, desk, part(n, 4.15, 4.85), 60), answer(2), 1, 1 - part(n, 4.85, 4.98));
  const k = Math.floor(n) - 1, u = n - k - 1, c = cabs[k], p = drawerAt(c, c.row, 84 * OUT), side = hover(w, [w.p(p)[0] - 96, w.p(p)[1] - 74], 200);
  // it turns over at the cabinet, and the other side is the reply. Back at the helper it turns again for the next question
  if (u < 0.5) return put(fly(dial, side, part(u, 0.1, 0.34), 40), ask, k ? part(u, 0, 0.09) : 1);
  const f = part(u, 0.5, 0.62);
  return put(fly(side, dial, part(u, 0.6, 0.9), 40), f < 0.5 ? ask : answer(k), Math.abs(1 - 2 * f) * (k < 2 ? 1 - part(u, 0.91, 1) : 1));
}
/** One piece of the name, cut from a solid block. */
function block(w, look, at, { word, w: W }, on) {
  const color = mix(shade(look.ground, -0.22), look.coral, lerp(0.16, 1, on)), face = [at[0], at[1] - DEEP / 2, H / 2];
  w.shadow([at[0] + 6, at[1] - 6, 0], W * 0.66, 62, 0.55).box({ at, size: [W, DEEP, H], color, gloss: 0.1 });
  w.decal(face, [1, 0, 0], [0, 0, -1], (g) => g.rect(-W / 2 + 7, -H / 2 + 7, W - 14, H - 14, { r: 5, stroke: shade(color, -0.24), thick: 1.4 }).type(word, [0, 16.5], 76, { fill: mix(look.sky, look.paper, on), alpha: lerp(0.5, 1, on), base: "alphabetic" }), { nudge: w.depth(at) - w.depth(face) - 40 });
}
/** The laptop's screen: the name in the bar at the top, and the page once its number is known. It fills from the top. */
function browser(g, look, loaded, t) {
  g.rect(-148, -93, 296, 34, { fill: shade(look.paper, -0.12) }).rect(-134, -87, 268, 22, { r: 11, fill: look.paper, stroke: look.edge, width: 0.8 }).type(NAME, [-120, -71.5], 16, { fill: look.edge, anchor: "left", base: "alphabetic", font: '"Libre Franklin", sans-serif', weight: 600 });
  const x = -120 + g.measure(NAME, 16, { font: '"Libre Franklin", sans-serif', weight: 600 }) + 4; if (t % 1.1 < 0.6 && !loaded) g.line([[x, -84], [x, -68]], { stroke: look.coral, thick: 2 });
  if (loaded > 0.01) g.with({ clip: [[-148, -58], [148, -58], [148, -58 + 152 * loaded], [-148, -58 + 152 * loaded]] }, () => { g.rect(-120, -40, 104, 104, { fill: look.mint, stroke: look.edge, width: 0.8 }).circle([-68, 12], 30, { fill: look.brass, stroke: look.edge, width: 0.8 }); range(6, (i) => g.line([[4, -34 + i * 18], [4 + [112, 96, 108, 70, 104, 52][i], -34 + i * 18]], { stroke: look.navy, thick: i ? 5 : 11, alpha: i ? 0.4 : 1 })); });
}
