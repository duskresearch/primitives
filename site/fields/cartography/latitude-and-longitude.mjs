import { clamp, deg, lerp, part, phase, rad, range, upto } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { apart, cord, drawEarth } from "./parts.mjs";
import { ARM, FOLLOW, R, arm, dial, equator, fan, flag, foot, knob, planted, plus, pointer, see, trails } from "./_latitude-and-longitude.mjs";

// A desk globe that measures. The brass arm swings to `al` degrees east of Greenwich and its red pointer slides to `af` degrees north.
// Nothing fades: the paper ring lifts off over the top, the arm parks behind the globe, flags drop in from above, and red lines are drawn and rewound.
const HOME = [-90, 30], CAIRO = [31.2, 30], LONDON = [0, 51.5], PINS = 176, LAP = 481.2 / 360; // PINS: the meridian of the pale pins that show the spin. LAP: the arm goes once around and on to Cairo
const CITIES = [["New Orleans", ...HOME], ["Cairo", ...CAIRO], ["London", -0.1, 51.5], ["Nairobi", 36.8, -1.3], ["Sydney", 151.2, -33.9], ["Tokyo", 139.7, 35.7], ["Rio de Janeiro", -43.2, -22.9], ["Buenos Aires", -58.4, -34.6], ["Lima", -77, -12], ["Mumbai", 72.9, 19.1], ["Moscow", 37.6, 55.8], ["Reykjavik", -21.9, 64.1], ["Cape Town", 18.4, -33.9], ["Singapore", 103.8, 1.4], ["Anchorage", -149.9, 61.2], ["Honolulu", -157.9, 21.3], ["Mexico City", -99.1, 19.4], ["Perth", 115.9, -32], ["Null Island", 0, 0], ["New York", -74, 40.7]];

export default {
  ask: "How can two numbers name any place on Earth?",
  opening: { spin: -398, tilt: 22, follow: 0, al: HOME[0] - 360, af: HOME[1], ring: 0, trails: 0, up: 0, laid: 0, zero: 0, round: 0, line: 0, flag: 0, fly: 1, cairo: 0, poles: 0, first: 1, second: 0, play: 0 },
  frame: [-262, -264, 524, 600], tall: [-205, -270, 410, 600],
  thumb: 0, strip: [2, 3, 6, 7],
  title: { set: { spin: -38, ring: 1, second: 1 }, frame: [-272, -250, 544, 600], tall: [-222, -262, 444, 620], room: [0.4, 0.1, 0.985, 0.975], tallRoom: [0, 0.07, 1, 0.79] },
  beats: [
    { say: "A ball has no corner to start counting from. But the Earth spins, and two points stay in place while everything else goes around: the poles.", at: "r", set: { spin: -218, al: -398, trails: 1, poles: 1, first: 0 }, frame: [-222, -256, 444, 530], tall: [-212, -262, 424, 600], tallRoom: [0, 0.07, 1, 0.86] },
    { say: "Halfway between the poles runs the equator. The brass arm counts from there: 0 at the equator, 90 at either pole. Each step is one degree.", at: "l", set: { af: 0 }, frame: [-250, -254, 400, 400], tall: [-242, -262, 300, 520], tallRoom: [0, 0.07, 1, 0.87] },
    { say: "From the side, the steps are angles at the middle of the Earth. New Orleans is 30 degrees up. That is its latitude, and a whole ring of places shares it.", at: "bl", set: { spin: -360, tilt: 0, up: 1, flag: 1 }, frame: [-254, -166, 373, 190], tall: [-242, -262, 291, 522], tallRoom: [0, 0.07, 1, 0.9] },
    { say: "One number can't tell New Orleans from Cairo.", size: "l", at: "l", set: { spin: -390, al: CAIRO[0], laid: 1, flag: 1, cairo: 1 }, frame: [-212, -256, 460, 530], tall: [-212, -262, 424, 600], tallRoom: [0, 0.07, 1, 0.82] },
    { say: "The second count goes around the globe, and nothing on a spinning ball says where to begin. In 1884, countries met and voted, 22 to 1, for the line through Greenwich, in London.", at: "r", set: { spin: -400, tilt: 30, al: 140, zero: 1 }, frame: [-92, -244, 300, 330], tall: [-112, -262, 320, 560], tallRoom: [0, 0.07, 1, 0.9] },
    { say: "Now look straight down on the North Pole. New Orleans is a quarter of a turn west of Greenwich. Its longitude is 90 degrees west.", at: "l", set: { spin: -360, tilt: 90, al: HOME[0], ring: 1, zero: 1, round: 1, flag: 1, second: 1 }, frame: [-274, -274, 548, 548], room: [0.39, 0.125, 0.985, 0.985], tall: [-275, -290, 400, 580], tallRoom: [0, 0.07, 1, 0.9] },
    { say: "Latitude picks one ring, and longitude picks one line from pole to pole. The two cross only once, at one place on Earth.", at: "r", set: { spin: -442, tilt: 30, al: -262, laid: 1, line: 1, flag: 1, fly: -1, second: 1 }, frame: [-196, -228, 414, 396], room: [0.034, 0.12, 0.61, 1], tall: [-112, -262, 224, 560], tallRoom: [0, 0.07, 1, 0.9] },
  ],
  play: { say: "Drag the red pointer until both numbers on the foot read 0. Then hunt for cities. A flag goes up at each one.", at: "l", set: { spin: -360, tilt: 14, follow: 1, al: HOME[0], ring: 1, laid: 0, line: 0, fly: 1, play: 1 }, frame: [-274, -258, 548, 606], room: [0.38, 0.1, 0.985, 0.975], tall: [-214, -262, 428, 600], tallRoom: [0, 0.07, 1, 0.83] },
  handles: [{ keys: ["al", "af"], ranges: [[-175, 175], [-60, 78]], fine: 138 /* one degree of latitude to a key, so both numbers can stop at 0 */, label: ["Longitude", "Latitude"], value: (s) => { const say = (v, a, b) => { const n = Math.round(v); return n ? `${Math.abs(n)} degrees ${n > 0 ? a : b}` : "0 degrees"; }, city = CITIES.find((c) => apart(c.slice(1), [s.al, s.af]) < 2.2); return `${say(s.af, "north", "south")}, ${say(s.al, "east", "west")}${city ? `, at ${city[0]}` : ""}`; }, from: 8, at: (s) => see(s).to([s.al, s.af]), drag: (p, s) => {
    // turn the page point back into two angles: the globe follows the arm, so only part of the longitude shows as an angle on the page
    const { ct, st } = see(s), x = p[0] / R, y = -p[1] / R; let d = rad((1 - FOLLOW) * s.al), f = rad(s.af);
    for (let i = 0; i < 24; i++) { const c = Math.cos(d) * st; f = lerp(f, Math.asin(clamp(y / Math.hypot(ct, c), -1, 1)) + Math.atan2(c, ct), 0.6); d = lerp(d, Math.asin(clamp(x / Math.max(0.2, Math.cos(f)), -0.94, 0.94)), 0.6); }
    const at = [deg(d) / (1 - FOLLOW), deg(f)], city = CITIES.find((c) => apart(c.slice(1), at) < 2.2); // a city near the tip catches it
    return { al: city ? city[1] : at[0], af: city ? city[2] : at[1] };
  } }],
  draw(g, s, env) {
    const { look } = env, V = see(s), { E, to, split } = V, here = [s.al, s.af], front = V.near(here), px = g.px, lines = equator(look), late = (v, a = 0.55) => phase(v, a, 1), size = env.tall ? 14 : 16;
    const lift = 3.4 * (1 - s.ring) ** 1.6, above = deg(Math.asin(clamp(lift / 1.12))), parked = Math.abs(V.turn) > 179.4, open = phase(s.up, 0.5, 1), red = (thick) => (_, pts) => cord(g, look, pts, { thick }), dim = (thick, a) => (_, pts) => g.line(pts, { stroke: look.shadow, thick, alpha: a, cap: "butt" }), down = (l) => range(61, (i) => [l, 90 - i * 3]);
    foot(g, look, V, s);
    if (s.ring > 0) dial(g, look, V, V.lon + 90, V.lon + 270, lift);
    if (!parked) { arm(g, look, V, s.al, -90, split); if (!front) pointer(g, look, V, here); lines.push({ pts: down(s.al + 5), draw: dim(13, 0.24) }); }
    if (s.ring > 0 && s.tilt < 80) lines.push({ pts: range(121, (i) => [i * 3, -7]), draw: dim(12, 0.2 * clamp(1 - lift)) });
    if (s.laid > 0) lines.push({ pts: range(121, (i) => [HOME[0] + 3 * i * Math.min(1, s.laid * LAP), HOME[1]]), draw: red(4) });
    if (s.zero > 0) lines.push({ pts: upto(down(0), s.zero), draw: red(3.6) });
    if (s.line > 0) lines.push({ pts: upto(down(HOME[0]), s.line), draw: red(4) });
    drawEarth(g, look, E, { shadow: 0, lines, grid: 1.3 });
    for (const [, ...q] of CITIES) if (V.near(q)) g.circle(to(q), Math.min(2.4, 3 * px), { fill: look.edge });
    if (s.trails > 0) trails(g, look, V, PINS);
    // two cards laid on the globe: latitude opens up from the equator, and the arm itself opens longitude as it leaves Greenwich
    const high = Math.min(s.af, HOME[1] * open), turned = HOME[0] * part(s.round, 14 / 23, 1); // the arm passes Greenwich 14/23 of the way from 140 east to 90 west
    if (high > 0.5) { g.line([to([s.al, 0], ARM[0]), to([s.al, 0])], { stroke: look.edge, width: 1.8 }); fan(g, look, range(Math.round(high) + 1, (i) => to([HOME[0], i], 0.995)), open > 0.99 && "30°"); if (s.tilt < 1) for (const l of equator(look)) for (const r of E.runs(l.pts)) l.draw(g, r.pts); g.circle([0, 0], 3.4, { fill: look.edge }); }
    if (turned < -0.5) { fan(g, look, range(Math.round(-turned) + 1, (i) => to([-i, 0], 0.995)), s.round > 0.99 && "90°"); cord(g, look, [[0, 0], to([0, 0], 0.995)], { thick: 3.6 }); }
    // ---- the instrument again, in front
    if (!parked) { arm(g, look, V, s.al, split, Math.max(above, split)); if (front && s.af < above) pointer(g, look, V, here); }
    if (s.ring > 0) dial(g, look, V, V.lon - 90, V.lon + 90, lift);
    if (!parked) { arm(g, look, V, s.al, Math.max(above, split), 90); if (front && s.af >= above) pointer(g, look, V, here); }
    if (s.poles > 0) flag(g, look, V.axis.map((v) => v * -1.12), "South Pole", late(s.poles), size);
    knob(g, look, V);
    if (s.poles > 0) flag(g, look, V.axis.map((v) => v * 1.19), "North Pole", late(s.poles), size);
    // ---- names, on paper flags. In the last beat a flag stands up at any city the pointer comes near
    const free = phase(s.play, 0.98, 1), near = (q) => phase(apart(q, here), 4, 2.6), drop = (v) => (1 - late(v, 0.5)) ** 2;
    if (s.zero > 0 && !s.play) planted(g, look, to(LONDON), "Greenwich", { drop: drop(s.zero), size });
    if (s.cairo > 0) planted(g, look, to(CAIRO), "Cairo", { turn: -1, cast: 0, h: 50, drop: drop(s.cairo), size });
    if (s.flag > 0 && V.near(HOME)) planted(g, look, to(HOME), "New Orleans", { turn: s.fly, h: 67 - 9 * s.fly + 26 * s.cairo, up: lerp(1, near(HOME), free), drop: drop(s.flag), size });
    for (const [name, ...q] of CITIES.slice(1)) if (free > 0) planted(g, look, to(q), name, { turn: q[0] < 10 ? 1 : -1, up: near(q) * free, size });
    if (s.line > 0) for (const [t, q, off, anchor] of [["30° N", [-45, 30], [0, -18], "middle"], ["90° W", [-90, -8], [16, 0], "start"]]) g.label(t, plus(to(q), off.map((v) => v * px)), { size, anchor, bold: true, color: shade(look.paper, 0.3), halo: shade(look.sea, -0.12), alpha: late(s.line, 0.72) });
  },
  notes: {
    answer: "Each number is an angle. Latitude says how far a place is above or below the equator, up to 90 degrees. Longitude says how far around it is from the line through Greenwich, up to 180 degrees east or west. A latitude is a ring and a longitude is a line from pole to pole, and the two cross only once.",
    meet: [
      ["The dot on your phone's map", "Hold a finger on a spot and the map gives two numbers, latitude first. When software loses track of a place, it often files it at 0, 0. Map makers call that patch of empty sea Null Island."],
      ["Time zones", "The Earth turns 15 degrees of longitude every hour. So most time zones are about 15 degrees wide, bent to follow borders."],
      ["The courtyard at Greenwich", "Visitors stand with one foot on each side of a metal strip that marks zero. The zero line that phones use runs about 100 meters east of it."],
      ["Ships before radio", "Sailors could read latitude from the height of the noon sun. Longitude needed a clock that kept good time at sea, or exact tables of the Moon, and nobody had either until the 1700s."],
    ],
    number: ["111 km", "The distance north or south for each degree of latitude. A quarter of the way around the Earth is about 10,000 kilometers, shared out over 90 degrees."],
    wrong: ["A degree of longitude is the same distance everywhere.", "It is about 111 kilometers wide only at the equator. The lines draw together toward the poles, so at 60 degrees north a degree is half as wide."],
    about: { name: "Geographic coordinate system", wiki: "https://en.wikipedia.org/wiki/Geographic_coordinate_system" }, see: ["cartography/great-circle", "cartography/dead-reckoning"],
  },
};
