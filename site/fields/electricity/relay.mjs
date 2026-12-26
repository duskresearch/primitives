// Two loops that never touch. The copper one runs through a telegraph key and a coil, the white one through a lamp and a copper bridge.
// An iron lever, hinged on the frame of the magnet, carries the push from one to the other. Everything follows from how far the lever is down.
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, mod, part, rad, range, smooth, turn, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { taps, when } from "../music/_sound.mjs";
import { BRIDGE, CELL, LAMP, VIEW, bridge, cell, coil, coilEnds, electron, lamp, post, route, slab, spark, tie, wire } from "./parts.mjs";

const RATE = 5, HX = -102, HZ = 240, BX = 350, REST = Math.atan(BRIDGE.rise / (BX - HX)); // hinge, bridge, and the angle at which the lever rests
const COIL = { at: [70, 0, 52], r: 60, h: 160, turns: 12, thick: 11 }, CORE = 240, KEY = [-150, -470, 0], A1 = [-150, 640, 0], A2 = [570, 640, 0], LA = [290, 640, 0];
const se = Math.sin(rad(VIEW.pitch)), ce = Math.cos(rad(VIEW.pitch)), P = ([x, y, z]) => [x, -y * se - z * ce], up3 = (o, q) => [o[0] + q[0], o[1] + q[1], o[2] + q[2]];
const ends = coilEnds(COIL), kr = tie(up3(KEY, [98, 34, 14])), kl = tie(up3(KEY, [-98, 34, 14])), TIP = 34; // how far the knob of the key travels

// ---- both loops, in the order the electrons take them
const W = (() => {
  const m1 = P(up3(A1, CELL.minus)), p1 = P(up3(A1, CELL.plus)), m2 = P(up3(A2, CELL.minus)), p2 = P(up3(A2, CELL.plus)), a = P(up3(LA, LAMP.minus)), b = P(up3(LA, LAMP.plus)), c1 = P([BX + 95, 0, 34]), c0 = P([BX - 95, 0, 34]), t = P(ends.top), f = P(ends.foot), r = P(kr), l = P(kl), hi = p1[1] - 46;
  return {
    toCoil: route([m1, [m1[0], m1[1] - 40], [-34, m1[1] - 40], [-34, t[1]], t], 26), toKey: route([f, [r[0], f[1]], r], 26), home: route([l, [-338, l[1]], [-338, hi], [p1[0], hi], p1], 34),
    toBridge: route([m2, [m2[0], m2[1] - 40], [700, m2[1] - 40], [700, c1[1]], c1], 34), toLamp: route([c0, [179, c0[1]], [179, a[1]], a], 22), back: route([b, [446, b[1]], [446, hi], [p2[0], hi], p2], 26),
  };
})();

/** The back row rises by up (it waits above the page on the title, and stands higher on a phone); the key sits lower by low. */
const shift = (l, up, low, aside = 0) => l.map(([x, y]) => [x < -300 ? x - aside : x, y < -214 ? y - up : y > 60 ? y + low : y]);
const LOW = (env) => (env?.tall ? 230 : 0), blade = (tip) => { const a = rad(12) * (1 - tip) - rad(1); return ([x, z]) => { const [u, v] = turn([x - 46, z], -a); return [KEY[0] + 46 + u, 52 + v]; }; };
const knobAt = (tip, env) => { const [x, z] = blade(tip)([-150, 30]), q = P([x, KEY[1], z]); return [q[0], q[1] + LOW(env)]; };

// ---- Morse: S O S. A dot is one beat long, a dash three.
const BEAT = 0.17, SOS = (() => { let u = 0; const out = []; for (const c of ["...", "---", "..."]) { for (const d of c) { const n = d === "." ? 1 : 3; out.push([u * BEAT, (u + n) * BEAT]); u += n + 1; } u += 2; } return { out, lasts: u * BEAT }; })();
/** Where everything is: key and lever, each 0 (up) to 1 (down). The magnet needs the key; the lever can also be pushed by hand. */
function state(s, since = Infinity) {
  let key = s.key; if (since < SOS.lasts) key = Math.max(0, ...SOS.out.map(([a, b]) => smooth(part(since, a - 0.03, a + 0.03)) * (1 - smooth(part(since, b, b + 0.05)))));
  const tip = clamp(key / 0.6), mag = smooth(part(key, 0.6, 0.76)), down = Math.max(smooth(part(key, 0.7, 1)) * (1 - s.hold) ** 2, s.push); // the nearer the iron, the harder the pull
  return { key, tip, mag, down, lift: 1 - down, on: smooth(part(down, 0.9, 1)) };
}
const lever = (down) => { const a = REST * (1 - down); return ([x, z]) => { const [u, v] = turn([x, z], a); return [HX + u, HZ + v]; }; };

export default {
  live: true, still: 1.7,
  ask: "How can a current in one loop light a lamp in another, when no wire joins them?",
  opening: { key: 0, hold: 0, push: 0, bench: 1, sky: 0, off: 0, cross: 0 }, // sky lifts batteries and lamp out of a close-up, off moves the far wires aside, cross dims all but the lever
  frame: [-352, -690, 1068, 960], tall: [-362, -1100, 1088, 1620],
  title: { set: { bench: 0 }, frame: [-186, -322, 590, 372], tall: [-206, -330, 400, 400], room: [0.322, 0.06, 1, 0.8], tallRoom: [0, 0.09, 1, 0.72] },
  beats: [
    { say: "Press the brass key and the lamp comes on. Follow the wires. The key is in the copper loop and the lamp is in the white one, and nothing joins them.", set: { key: 1 }, at: "l", frame: [-352, -690, 1068, 960], tall: [-362, -1100, 1088, 1620] },
    { say: "The key closes the copper loop. Electrons go around and around the coil, and that turns the iron bar inside it into a magnet.", set: { key: 1, hold: 1, sky: 1, off: 1 }, at: "tl", room: [0, 0, 1, 1], frame: [-375, -358, 702, 439], tall: [-190, -335, 356, 430] },
    { say: "The magnet pulls the\niron lever down with a click.", size: "l", set: { key: 1, sky: 1, off: 1 }, at: "tl", room: [0, 0, 1, 1], frame: [-375, -365, 702, 439], tall: [-197, -350, 380, 400] },
    { say: "At its far end the lever pushes a copper bridge down onto two contacts. Now the white loop is closed too, and its electrons run.", set: { key: 1, sky: 1, off: 1 }, at: "br", frame: [140, -276, 370, 336], tall: [214, -330, 272, 410] },
    { say: "Let go of the key and the magnet dies. The spring at the short end pulls the lever back up, the bridge lifts, and the white loop is open again.", set: { sky: 1 }, at: "br", frame: [-426, -330, 986, 610], tall: [-352, -345, 770, 860], room: [0.02, 0.05, 0.98, 0.98], tallRoom: [0, 0.09, 1, 0.78] },
    { say: "The first current makes a magnet, and the magnet moves the lever that closes the second loop. Only that push crosses over. So a weak current, safe to touch, can switch one strong enough to start a truck.", set: { key: 1, cross: 1 }, at: "r", frame: [-352, -690, 1068, 960], tall: [-362, -1100, 1088, 1620] },
  ],
  play: { say: "Press the key to light the lamp. Then find a way to light it without the key.", at: "l", set: { key: 0, hold: 0, push: 0, bench: 1, sky: 0, cross: 0 }, frame: [-352, -690, 1068, 960], tall: [-362, -1100, 1088, 1620] },
  handles: [
    { key: "key", min: 0, max: 1, label: "How far the key is pressed", from: 7, value: (s, env) => { const q = state(s, env?.since?.sos); return `The key is ${q.tip > 0.98 ? "down" : "up"}, the lever is ${q.down > 0.9 ? "down" : "up"}, the lamp is ${q.on > 0.5 ? "lit" : "dark"}`; }, at: (s, env) => knobAt(state(s, env?.since?.sos).tip, env), drag: (p, s, env) => clamp((p[1] - knobAt(0, env)[1]) / TIP) },
    { key: "push", min: 0, max: 1, label: "How far the lever is pushed down by hand", from: 7, value: (s, env) => { const q = state(s, env?.since?.sos); return `The lever is ${q.down > 0.98 ? "all the way" : `${Math.round(q.down * 100)} percent of the way`} down, the lamp is ${q.on > 0.5 ? "lit" : "dark"}`; }, at: (s, env) => { const [x, z] = lever(state(s, env?.since?.sos).down)([500, 22]); return P([x, 0, z]); }, drag: (p) => { const [x, z] = lever(0)([500, 22]); return clamp((p[1] - P([x, 0, z])[1]) / 48); } },
  ],
  buttons: [{ name: "sos", label: "Send S O S", from: 7, lasts: SOS.lasts + 0.3, set: { key: 0, push: 0 }, says: "The lever clicks down and up nine times, and the lamp spells S O S" }],
  audioLabel: "Hear it click",
  audio(ac, out) { // iron on iron when the lever lands, a softer knock when the spring has pulled it back
    const tap = taps(ac, out), lands = when(() => { tap({ hz: 1900, loud: 0.8 }); tap({ hz: 520, loud: 0.5 }); }), back = when(() => tap({ hz: 1150, loud: 0.4 }));
    return { update(s, env) { const q = state(s, env.since?.sos); lands(q.down, 0.96); back(1 - q.down, 0.96); } };
  },
  draw(g, s, env) {
    const { look: K, t, view } = env, hid = 1 - smooth(s.bench), low = LOW(env) + 420 * hid, up = (env.tall ? 430 : 0) + 620 * Math.max(hid, smooth(s.sky)), q = state(s, env.since?.sos), r1 = q.mag > 0.5 ? RATE * t : 0, r2 = q.on > 0.5 ? RATE * t : 0, cotton = shade(K.porcelain, -0.08), far = 500 * Math.max(hid, smooth(s.off)), white = (l) => wire(g, K, shift(l, up, low, far), { run: r2, color: cotton }), copper = (l) => wire(g, K, shift(l, up, low, far), { run: r1 });
    const has = (x0, y0, x1, y1) => view[2] > x0 && view[0] < x1 && view[3] > y0 && view[1] < y1, w = space(g, VIEW), wb = space(g, { ...VIEW, at: [0, -up] }), wk = space(g, { ...VIEW, at: [0, low] }), backRow = has(-360, -720 - up, 720, -180 - up);
    // ---- the back row: battery, lamp, battery, then every wire that passes behind the lever
    if (backRow) { lamp(wb, K, { at: LA, lit: q.on * 0.95, run: r2, posts: false }); wb.done(); cell(wb, K, { at: A1, posts: false }); cell(wb, K, { at: A2, posts: false }); wb.done(); }
    if (has(190, -100, 520, 60)) { bridge(w, K, { at: [BX, 0, 0], part: "block" }); w.done(); }
    copper(W.toCoil); copper(W.home); white(W.toLamp); white(W.toBridge); white(W.back);
    if (backRow) { for (const x of [-90, 90]) post(wb, K, { at: up3(LA, [x, 0, 38]) }); for (const c of [A1, A2]) { post(wb, K, { at: up3(c, [0, 0, 398]) }); post(wb, K, { at: up3(c, [60, -14, 380]) }); } wb.done(); }
    // ---- the magnet: coil and core on an iron frame
    if (has(-200, -340, 180, 60)) {
      const iron = shade(K.iron, -0.12); slab(w, { at: [-15, 0, 0], size: [354, 116, 9], r: 22, color: shade(K.porcelain, -0.1), layer: -3 }); slab(w, { at: [-15, 0, 9], size: [340, 104, 9], r: 17, color: K.porcelain, rim: 0.03, layer: -2.9 });
      w.box({ at: [20, 0, 18], size: [260, 72, 13], color: iron, layer: -2 }).box({ at: [HX, 0, 18], size: [16, 72, HZ - 18], color: iron, layer: -1 });
      const pole = mix(shade(K.iron, 0.1), K.teal, 0.75 * q.mag); coil(w, K, { ...COIL, run: r1, core: null, layer: 0 });
      w.cylinder({ at: [70, 0, 231], r: 27, h: CORE - 231, color: pole, rim: 0.08, layer: 0.5 }); w.done();
      if (q.mag > 0.01 && q.lift > 0.02) pull(g, K, q);
      copper(W.toKey);
    }
    if (has(-340, 60 + low, 0, 300 + low)) key(wk, K, q, r1, low);
    if (s.cross > 0.01) { g.flood(alpha(K.ground, 0.46 * smooth(s.cross))); const c = P(up3(LA, LAMP.heart)); g.glow([c[0], c[1] - up], 190, mix(K.vermilion, K.charge, 0.6), 0.75 * q.on * smooth(s.cross)); }
    // ---- the switch, and the lever over both
    if (has(150, -400, 560, 60)) {
      bridge(w, K, { at: [BX, 0, 0], lift: q.lift, rod: 126, run: r2, part: "works" }); w.done();
      if (q.lift > 0.015 && q.lift < 0.3 && (q.mag > 0.01 || s.push > 0)) for (const x of [-95, 95]) spark(g, K, P([BX + x, 0, 66]), P([BX + x, 0, 66 + BRIDGE.rise * q.lift]), { k: 0.8, seed: Math.floor(t * 14) + (x > 0 ? 7 : 0), thick: 1.3 });
    }
    if (has(-220, -400, 560, 60)) beam(w, K, q);
  },
  notes: {
    answer: "The first current runs through a coil, and that makes the coil a magnet. The magnet pulls down an iron lever. The far end of the lever presses a copper bridge onto two contacts, and that closes the second loop. Current never passes from one loop to the other. Only the push of the lever does.",
    meet: [
      ["Starting a car", "The key or button switches only a small current. A relay closes the path to the starter, which can draw more than a hundred amps."],
      ["A real bug", "In 1947 people at Harvard found a moth stuck in a relay of their Mark II computer. Engineers already called faults bugs, so they taped it into the logbook as the first actual case of a bug being found."],
      ["The telegraph", "A signal grew faint after many kilometers of wire. At each station it had strength enough to move a relay, and the relay sent it on with a fresh battery."],
      ["The click in the wall", "Many thermostats switch a boiler with a relay. The click you hear is the iron lever landing."],
    ],
    number: ["0", "The number of wires that join the two loops. Only a moving piece of iron passes the message on."],
    wrong: ["The small current is made bigger and sent on to the lamp.", "The small current goes back to its own battery. The lamp runs on a second current from a battery of its own."],
    about: { name: "Relay", wiki: "https://en.wikipedia.org/wiki/Relay" }, see: ["electricity/electromagnet", "electricity/transistor", "computing/logic-gate", "mechanics/leverage"],
  },
};

/** Across the air gap: short lines from the lever to the core, shorter as it closes. */
function pull(g, K, q) {
  const at = lever(q.down); for (const x of [-21, -10.5, 0, 10.5, 21]) { const top = P([70 + x, -14, at([70 + x - HX, 0])[1]]), foot = P([70 + x, -14, CORE]), bow = x * 0.35; g.line([top, [top[0] + bow, (top[1] + foot[1]) / 2], foot], { stroke: mix(K.teal, K.ink, 0.6), width: 2.4, alpha: q.mag, cap: "round" }); }
}
function beam(w, K, q) {
  const at = lever(q.down), iron = shade(K.iron, 0.08), g = w.g, D = 58, bar = (pts, d, color, layer, o = {}) => w.extrude({ at: [0, d / 2, 0], shape: pts.map(at), h: d, turn: [["x", 90]], color, layer, ...o });
  // the spring at the short end, from the tail of the lever down to the base
  const tail = at([-52, 2]), foot = [HX - 52, 24]; w.cylinder({ at: [foot[0], 0, 18], r: 8, h: 8, color: K.brass, layer: 0.6 });
  w.paint([foot[0], 0, 100], () => g.spring(P([foot[0], 0, foot[1]]), P([tail[0], 0, tail[1]]), { turns: 15, r: 11, color: K.brass, thick: 3.4 }), { layer: 0.7 });
  const nose = range(9, (i) => { const a = -Math.PI / 2 + (i / 8) * Math.PI; return [492 + 8 * Math.cos(a), 8 + 8 * Math.sin(a)]; });
  bar([[-66, 0], ...nose, [-66, 16]], D, iron, 3, { smooth: false });
  const pin = P([HX, -36, HZ + 3]); w.done();
  g.line([[-65, 15], [491, 15]].map((p) => { const [x, z] = at(p); return P([x, -D / 2, z]); }), { stroke: shade(iron, 0.45), width: 1.4, alpha: 0.8 }); // light along the near edge
  // hinge pin and its bracket on the near side, and the bolt that holds the pushrod
  g.poly([[pin[0] - 15, pin[1] + 34], [pin[0] - 15, pin[1]], ...range(13, (i) => { const a = Math.PI + (i / 12) * Math.PI; return [pin[0] + 15 * Math.cos(a), pin[1] + 15 * Math.sin(a)]; }), [pin[0] + 15, pin[1] + 34]], { fill: g.linear([pin[0] - 15, 0], [pin[0] + 15, 0], [[0, shade(K.brass, 0.2)], [0.35, K.brass], [1, shade(K.brass, -0.4)]]), stroke: K.edge, width: 1.3 });
  g.circle(pin, 7.5, { fill: g.radial(pin, 8, [[0, shade(K.iron, 0.6)], [1, shade(K.iron, -0.3)]], [pin[0] - 3, pin[1] - 3]), stroke: K.edge, width: 1.1 }).circle([pin[0], pin[1] + 25], 3.4, { fill: shade(K.iron, 0.2), stroke: K.edge, width: 0.9 });
  const [bx, bz] = at([BX - HX, 16]); w.cylinder({ at: [bx, 0, bz], r: 13, h: 9, n: 6, color: K.brass }); w.done();
}
/** The telegraph key: a brass lever on a porcelain block. */
function key(w, K, q, run, low) {
  const Q = (p) => { const [x, y] = P(p); return [x, y + low]; }, A = (p) => up3(KEY, p), g = w.g, brass = K.brass, at = blade(q.tip);
  slab(w, { at: KEY, size: [256, 106, 14], r: 20, color: K.porcelain, rim: 0.03, layer: -2 });
  for (const x of [-1, 1]) { w.box({ at: A([x * 66 + (x > 0 ? 6 : -4), 34, 14]), size: [70, 12, 3], color: brass, layer: -1 }); post(w, K, { at: A([x * 98, 34, 14]), layer: -0.5 }); }
  w.cylinder({ at: A([-46, 0, 14]), r: 11, h: 24, color: brass, layer: 0 }).cylinder({ at: A([-46, 0, 38]), r: 8, h: 5, color: shade(K.iron, 0.3), layer: 0.1 });
  w.box({ at: A([46, 20, 14]), size: [30, 9, 50], color: brass, layer: 0 }); 
  w.extrude({ at: [0, KEY[1] + 11, 0], shape: [[-150, -5], [86, -5], [86, 6], [-150, 6]].map(at), h: 22, turn: [["x", 90]], color: brass, gloss: 0.5, layer: 1 });
  const [kx, kz] = at([-150, 6]); w.cylinder({ at: [kx, KEY[1], kz - 1], r: 9, h: 11, color: brass, layer: 1.2 }).lathe({ at: [kx, KEY[1], kz + 9], profile: [[18, 0], [30, 5], [32, 11], [28, 16], [0, 19]], color: K.vermilion, creases: [], layer: 1.3 });
  w.box({ at: A([46, -20, 14]), size: [30, 9, 50], color: brass, layer: 2 }); w.done();
  const pin = Q(A([46, -25, 52])); g.circle(pin, 6, { fill: shade(K.iron, 0.25), stroke: K.edge, width: 1 });
  if (q.tip > 0.98) for (let i = 0; i < 4; i++) { const u = (i + mod(run, 1)) / 4, [x, z] = at([lerp(26, -40, u), 6]); electron(g, K, Q([x, KEY[1] - 2, z]), 4.2); }
}
