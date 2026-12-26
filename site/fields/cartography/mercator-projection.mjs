import { clamp, deg, lerp, part, phase, rad } from "../../engine/math.mjs";
import { boat, drawEarth, earth } from "./parts.mjs";
import { HEART, HOME, ICELAND, MAP, R, START, VOYAGE, bare, copies, course, drawPiece, face, fall, onGlobe, piece, rise, track } from "./_mercator.mjs";

const END = rise(ICELAND[1]), POLE = 3.6, ROSES = [8, 32, 54], NONE = rise(START[1]) + 0.001, LOOSE = 0.07;
const STRETCHED = { flat: 1, raise: 1, globe: 0, faces: 0, out: 1, ship: 0, to: NONE };
/** Where the reader's Greenland is. The farther north, the wider it gets, and the less room it has to move sideways. */
const held = (s) => { const k = phase(s.gy, 40, 72); return [clamp(s.gx, -76 + 24 * k, 36 - 44 * k), s.gy]; };
const place = ([l, f]) => [MAP[0] + R * rad(l - HOME), MAP[1] - R * rise(f)], grown = (f) => 1 / Math.cos(rad(f));
const LEFT = [-0.06, 0.05, 0.64, 1], RIGHT = [0.36, 0.05, 1.06, 1];
export default {
  ask: "Why does Greenland look as big as Africa?",
  opening: { lon: HOME, lat: 25, globe: 1, angle: VOYAGE, from: rise(START[1]), to: END, faces: 1, flat: 0, raise: 0, out: 0, fill: 0, climb: 0, alone: 0, gx: HEART[0], gy: HEART[1], ship: 1, pair: 0 },
  frame: [-330, -340, 660, 680], tall: [-330, -360, 660, 860],
  title: { set: { lon: -30, lat: 47, angle: 81, from: -2.6, to: POLE, ship: 0 }, frame: [-822, -285, 1005, 628], room: [0, 0, 1, 1], at: "bl", tall: [-300, -330, 600, 800] },
  beats: [
    { say: "A compass shows a sailor which way is north. Keep going at one angle from north, over sea and land, and your path curls around the globe toward the pole.", at: "r", room: LEFT, set: { lon: 8, lat: 42, angle: 70, to: POLE, ship: 0 } },
    { say: "A ship can sail from the mouth of the Amazon to Iceland on one course: 20 degrees east of north. The red needle keeps that angle at every stop.", at: "l", room: [0.34, -0.02, 1, 1], set: { ship: 0.575 }, frame: [-306, -262, 440, 420], tall: [-235, -265, 300, 400] },
    { say: "On the globe, all lines that run north meet at the pole. A chart needs them side by side, so pull them apart. Now the far north is smeared sideways, and the compasses there point the wrong way.", at: "r", room: LEFT, set: { flat: 1, globe: 0, ship: 0.575 }, frame: [400, -180, 880, 780], tall: [425, -190, 560, 760] },
    { say: "In 1569, Gerardus Mercator stretched the paper north by the same amount. Every compass is round again, and the course is one straight line you can draw with a ruler.", at: "r", room: LEFT, set: { flat: 1, raise: 1, globe: 0, ship: 0.575 }, frame: [365, -650, 930, 1270], tall: [400, -620, 880, 1220] },
    { say: "The price is size. The farther north, the more the paper was stretched. The middle of Greenland is drawn more than 3 times too long and too wide. Here is its true size, laid on top.", at: "l", room: RIGHT, set: STRETCHED, frame: [470, -560, 480, 560], tall: [490, -570, 440, 600] },
    { say: "It takes 14 Greenlands to cover Africa.", size: "l", at: "l", room: RIGHT, set: { ...STRETCHED, fill: 1 }, frame: [470, -600, 780, 1200], tall: [400, -620, 880, 1220] },
    { say: "Each red shape is Greenland. The nearer the pole, the farther apart the lines running north had to be pulled, so the more the map stretches. Africa sits on the equator and hardly grows.", at: "l", room: RIGHT, set: { ...STRETCHED, fill: 1, climb: 1 } },
  ],
  play: { say: "Drag Greenland down to the equator, then back up as far as it will go. On the globe it never changes size.", at: "r", room: [-0.02, 0.05, 0.64, 1], set: { ...STRETCHED, fill: 1, climb: 1, alone: 1, pair: 1, gx: -27, gy: 45 }, frame: [400, -668, 1230, 1290], tall: [400, -825, 900, 1275] },
  handles: [{
    keys: ["gx", "gy"], ranges: [[-76, 36], [-10, HEART[1]]], label: ["Greenland, from west to east", "Greenland, from south to north"], from: 8,
    at: (s) => place(held(s)), drag: ([x, y]) => ({ gx: HOME + deg((x - MAP[0]) / R), gy: fall((MAP[1] - y) / R) }),
    value: (s) => `Greenland is ${Math.round(Math.abs(s.gy))} degrees ${s.gy < 0 ? "south" : "north"}. The map draws it ${grown(s.gy).toFixed(1)} times as long as it is`,
  }],
  thumb: 6, strip: [2, 4, 6, 7],
  draw(g, s, env) {
    const { look, px, tall, view } = env, two = s.pair > 0, own = held(s), G = two ? [(tall ? 1110 : 1345) + 700 * (1 - s.pair), (tall ? -625 : -340) - 160 * (1 - s.pair)] : [0, 0], r = two ? R * (tall ? 0.7 : 0.88) : R;
    // the piece comes in over the globe exactly where it lies, and only then starts to lift
    const loose = clamp(s.flat / LOOSE), p = piece({ flat: part(s.flat, LOOSE, 1), raise: s.raise, lat: s.lat, at: G }), whole = track(s.angle, s.from, s.to), red = (g2, q) => s.to - s.from > 0.02 && g2.line(q, { stroke: look.edge, width: 7 }).line(q, { stroke: look.route, width: 4.4 });
    const E = earth({ at: G, r, lon: two ? -25 + 0.75 * (own[0] + 25) : s.lon, lat: two ? 8 + 0.55 * s.gy : s.lat }), stops = ROSES.map((f) => course(s.angle, rise(f))), here = course(s.angle, lerp(Math.max(s.from, rise(START[1])), Math.min(s.to, 2.4), s.ship)), next = course(s.angle, lerp(Math.max(s.from, rise(START[1])), Math.min(s.to, 2.4), s.ship) + 0.01);
    const sail = (P, size) => { if (s.ship < 0.01) return; const a = P(here), b = P(next); boat(g, look, { at: a, heading: deg(Math.atan2(b[0] - a[0], a[1] - b[1])), size }); };
    const ball = () => {
      drawEarth(g, look, E, { lines: two ? [] : [{ pts: whole, draw: red }] });
      if (two) return onGlobe(g, look, E, own);
      if (loose >= 1) return bare(g, look, E);
      for (const q of stops) face(g, look, E.p, q, 7, s.angle, { alpha: phase(E.solid(q)[2], 0.1, 0.17) });
      if (E.solid(here)[2] > 0.1) sail(E.p, 36);
    };
    const sheet = () => g.with({ alpha: loose }, () => {
      drawPiece(g, look, p, { frame: phase(s.flat, 0.9, 1), lift: Math.min(1, Math.max(0, s.flat - LOOSE) * 5), on: () => { red(g, whole.filter((q) => q[0] > -110 && q[0] < 80 && q[1] < 85).map(p)); sail(p, 40); } });
      if (s.faces > 0) stops.forEach((q, i) => { const gone = part(1 - s.faces, 0.1 * i, 0.6 + 0.1 * i), y = p(q)[1]; g.with({ at: [0, (view[3] + 90 - y) * gone * gone] }, () => face(g, look, p, q, 7, s.angle)); }); // they drop off the page when their work is done
      copies(g, look, p, s, own, view);
      if (two) { const k = grown(s.gy), x = Math.max(p(own)[0], view[0] + 84 * px), y = p([own[0], s.gy - 13])[1]; g.label(k < 1.03 ? "true size" : `${k.toFixed(1)} times too long`, [x, y + 22 * px], { size: 17, bold: true, halo: look.paper, alpha: phase(s.pair, 0.85, 1) }); }
    });
    if (!two && s.globe > 0) ball(); if (s.flat > 0) sheet(); if (two) ball();
  },
  notes: {
    answer: "Because the map was built for steering. Mercator pulled the north lines apart until they stood side by side, then stretched the paper north by the same amount to keep every angle true. The stretch grows toward the poles, so Greenland swells until it looks as large as Africa.",
    meet: [
      ["The map on your phone", "Google Maps was built on a version of this map, and so were most online maps after it. Streets cross at their true angles in every city, so a square corner looks square."],
      ["Charts for ships", "Most sea charts are still drawn this way. A navigator lays a ruler between two harbors, reads its angle from north, and has a course to steer."],
      ["The white strip at the bottom", "On a world map drawn this way, Antarctica looks like an endless coast. Its real area is a little less than half of Africa's."],
    ],
    number: ["85.05°", "The latitude where most online maps stop, north and south. The poles never fit, because the stretching there has no end. Cut at this line, the whole world makes a square."],
    wrong: ["Mercator drew the north large to make it look important.", "The sizes come from the geometry. He made the map for sailors and said so in its title. A flat map that keeps every angle true has to get sizes wrong somewhere."],
    about: { name: "Mercator projection", wiki: "https://en.wikipedia.org/wiki/Mercator_projection" }, see: ["cartography/equal-area-projections", "cartography/great-circle", "cartography/dead-reckoning"],
  },
};
