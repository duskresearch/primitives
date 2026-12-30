import { TAU, add, clamp, hash, lerp, mod, phase, polar, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { calm } from "./_calm.mjs";
import { FLAT, country, village } from "./_light-year.mjs";
import { NEARBY } from "./_nearby.mjs";
import { earth, moon, planet, star, starSize, sun, watcher } from "./parts.mjs";

// One map, zoomed by a factor of ten again and again. Earth is always at 0,0 and every distance is counted in seconds of light.
// `z` is the zoom: 100 units on the page are 10^z light seconds. `tip` lays the map down, so a flash can stand on it as a dome of light.
const YEAR = 31557600, HOUR = 3600, LIGHT = 299792.458; // seconds in a year, seconds in an hour, kilometers in a light second
const RULER = [[1, "second"], [60, "minute"], [HOUR, "hour"], [86400, "day"], [YEAR / 12, "month"], [YEAR, "year"], [YEAR * 10, "decade"]];
const MOONWAY = 384400 / LIGHT, SUNWAY = 499, HOME = -5.9;
// Each world: how far from the Sun (Earth is 1), where on its orbit, how big it is drawn, what it is, and where its name stands (on a wide page, on a phone).
const WORLDS = [[1.524, 300, 0.7, "rust"], [5.203, 112, 7.6, "jupiter", [-1, 0], [0, -1]], [9.537, 58, 6, "saturn", [2.3, 0]], [19.19, 326, 4.8, "uranus", [0, 1]], [30.07, 13, 4.8, "neptune", [0, 1]]];
const zoom = (seconds, units) => Math.log10((seconds * 100) / units), VEGA = NEARBY.find((q) => q.name === "Vega"), PROXIMA = { ly: 4.2465, ra: 217.4 };
const PHONE = { tallRoom: [0, 0.055, 1, 0.83] };
/** The brightest star that stands on the ring, no more than half a light year inside or outside it, one with a name if there is any. null when there is none: the sky has gaps. */
const onRing = (age) => NEARBY.filter((c) => Math.abs(c.ly - age) <= 0.5).sort((a, b) => !a.name - !b.name || a.mag - b.mag)[0] ?? null;

const study = {
  ask: "How can you measure a distance in years?",
  live: true, still: 0.92,
  opening: { z: zoom(YEAR, 14), dir: 0, tip: 0, turn: -150, lean: 0, real: 0, flash: 0, far: 240, lag: 0, flow: 0, town: 0, stars: 0, names: 0, age: 0, vega: 0, goal: 0, ball: 18, sys: 0, year: 0, marks: 0, veil: 0, foot: 0 },
  frame: [-150, -150, 300, 300],
  title: { set: { flow: 1, stars: 1 }, room: [0, 0, 1, 1], frame: [-400, -190, 640, 400], tall: [-150, -235, 260, 563], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "Friends leave a house together and walk at the same speed. Five minutes later they stand in a ring around it. Five minutes away is a distance.", at: "r", set: { z: HOME, town: 1, tip: 1, veil: -1 }, room: [0, 0.06, 0.68, 1], frame: [-150, -100, 300, 190], tall: [-108, -198, 216, 362], ...PHONE },
    { say: "Light keeps to one speed too, the fastest there is. A flash leaves Earth and passes the Moon 1.3 seconds later. Here its speed is real, and so is the distance.", at: "bl", set: { z: zoom(MOONWAY, 200), tip: 1, real: 1, goal: MOONWAY, foot: 1 }, frame: [-34, -70, 262, 134], tall: [-78, -236, 156, 262], ...PHONE },
    { say: "The Sun is much farther. The same flash needs about eight minutes to get there, so the Sun is eight light minutes away. Earth and the Sun are drawn far too big.", at: "l", set: { z: zoom(SUNWAY, 200), tip: 1, dir: 16, flash: 1, goal: SUNWAY, far: 245, lag: 0.1, veil: 1 }, room: [0.4, 0.08, 1, 1], frame: [-56, -132, 292, 196], tall: [-33, -283, 260, 436], ...PHONE },
    { say: "Neptune is the farthest planet. The flash passes it after about four hours. The planets are drawn thousands of times too big, or you would not see them.", at: "bl", set: { z: zoom(4.17 * HOUR, 150), tip: 1, dir: 13, flash: 1, goal: SUNWAY * (1 + 30.07), far: 180, lag: 0, ball: 3.8, sys: 1, foot: 1 }, frame: [-160, -88, 330, 168], tall: [-33, -212, 215.5, 361], ...PHONE },
    { say: "Give light a whole year and it crosses 9.5 trillion kilometers.", size: "l", at: "l", set: { z: zoom(YEAR, 150), tip: 1, dir: 13, flash: 1, goal: YEAR, far: 172, lag: 0.52, ball: 3.8, year: 1, veil: 1 }, room: [0.375, 0.08, 1.03, 1], frame: [-165, -160, 345, 250], tall: [-45, -210, 209, 350], ...PHONE },
    { say: "That distance is one light year. The nearest star after the Sun, Proxima Centauri, is 4.2 light years away. In kilometers that is 40 trillion, so it is easier to count in light years.", at: "bl", set: { z: zoom(YEAR * PROXIMA.ly, 175), tip: 1, turn: 13 - PROXIMA.ra, flash: 1, goal: YEAR * PROXIMA.ly, far: 215, lag: 0.5, stars: 1, names: 1, foot: 1 }, frame: [-90, -130, 330, 168], tall: [-42, -260, 250, 419], ...PHONE },
    { say: "The farther away a star is, the longer its light takes to get here. Vega is 25 light years away, so the light you see from it tonight set out about 25 years ago.", at: "l", set: { z: zoom(YEAR * VEGA.ly, 210), turn: 38 - VEGA.ra, lean: 60, vega: 1, veil: 1 }, room: [0.34, 0.06, 1, 1], frame: [-75, -178, 310, 298], tall: [-98, -245, 197, 330], ...PHONE },
  ],
  play: { say: "Pull the ring out to your age. The stars on it sent tonight's light around the time you were born. Then find an age with no star on the ring.", at: "l", set: { z: zoom(YEAR * 100, 185), turn: -150, lean: 0, stars: 1, age: 37, vega: 0, marks: 1, veil: 1 }, room: [0.3, 0.07, 1.02, 1], frame: [-195, -195, 390, 390], tall: [-186, -300, 372, 624], ...PHONE },
  handles: [{ key: "age", min: 5, max: 100, step: 1, glide: true, label: "Your age, in years", value: (s) => { const n = Math.round(s.age), c = onRing(n); return `The ring is ${n} light years out. ${c ? `${c.name || "A faint star"} is ${c.ly} light years away, so the light you see from it set out around ${n} years ago` : "No star on this map stands there"}`; }, from: 8, at: (s, env) => polar(s.age * units(s, YEAR), -rad(env.tall ? 38 : 20)), drag: (p, s) => Math.hypot(p[0], p[1]) / units(s, YEAR) }],
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look, t, view, tall } = env, px = g.px, O = [0, 0], [x0, y0, x1, y1] = view, K = units(s, 1), Y = units(s, YEAR);
    // the phone looks straight down at the Moon's beat, because there the Moon stands straight above the Earth
    const f = lerp(1, FLAT, s.tip * (tall ? 1 - s.real : 1)), tilt = (Math.asin(f) * 180) / Math.PI, lay = ([x, y]) => [x, y * f], dir = s.dir + (tall ? 90 * s.real : 0), turn = s.turn + (tall ? s.lean : 0);
    const reach = Math.max(...[[0, 1], [2, 1], [0, 3], [2, 3]].map(([i, j]) => Math.hypot(view[i], view[j] / f))), rest = 1 - phase(Math.abs(env.pos - Math.round(env.pos)), 0.1, 0.32);
    const at = (sec, a) => polar(sec * K, -rad(a)), floor = (sec, a) => { const p = polar(sec * K, rad(a)); return [p[0], p[1], 0]; }, seen = (p, m = 30, r = m) => p[0] > x0 + m * px && p[0] < x1 - r * px && p[1] > y0 + 70 * px && p[1] < y1 - m * px;
    calm(g, look, study, { t, n: 170, alpha: lerp(0.8, 0.4, phase(s.z, 7, 8)) * (1 - s.town) });
    // leaving the village: the dark ground fills the page until the night side of the globe takes over
    const globe = phase(-Math.log10(0.02125 * K), -3.12, -2.82);
    if (s.z > HOME && 0.02125 * K > 655) { g.flood(mix(look.sea, look.ground, 0.8), { alpha: phase(s.z, HOME, HOME + 0.5) }); country(g, look, K, phase(s.z, HOME + 0.15, HOME + 0.9), view); }
    if (s.town > 0.01 && s.z < HOME + 2.4) village(g, look, s, t, 10 ** (HOME - s.z));

    // ---- rings of time around the Earth, each unit fading in as the last grows too fine to see
    const off = s.flow * mod(t * 0.16, 1);
    g.with({ scale: [1, f] }, () => { for (const [sec, name] of RULER) {
      const q = sec * K, l = Math.log10(q), k = phase(l, 0.62, 1.02) * (1 - phase(l, 2.5, 3)) * (name === "decade" && s.age === 0 ? 1 - s.flow : 1) * (1 - phase(s.vega, 0.08, 0.6)) * (1 + 0.7 * s.flow) * (1 - 0.6 * s.sys);
      if (k > 0.01) ripples(g, look, O, q, Math.min(reach, 95 * q), k, off, sec >= YEAR ? 10 : 0);
    } });
    if (s.flow > 0) g.glow(O, 90, look.light, 0.3 * s.flow);

    // ---- the flash: by the real clock beside the Moon, then sped up to fit each new map
    const real = phase(s.real, 0.85, 1), u = mod(t / 4.6 + s.lag, 1), quick = phase(s.flash, 0.85, 1) * (1 - phase(s.vega, 0, 0.2)), beat = mod(t + 0.35, 2.1), r = env.still && s.goal ? s.goal * K : real > 0 ? beat * K : Math.min(u * s.far, lerp(s.far, Math.min(s.far, Y), phase(s.year, 0, 1))), on = env.still && s.goal ? real + quick : real > 0 ? real * (1 - phase(beat, 1.5, 1.95)) : quick * phase(u, 0, 0.05) * (1 - phase(u, 0.9, 1));
    if (s.year > 0) dome(g, look, Y, f, s.year * phase(s.z, 7, 7.38), 1);
    dome(g, look, r, f, on);
    // the words get a quiet corner of the page
    if (s.veil && !tall) { const left = s.veil > 0, w = (x1 - x0) * (left ? 0.44 : 0.38), a = left ? x0 : x1, b = left ? x0 + w : x1 - w; g.rect(Math.min(a, b), y0, w, y1 - y0, { fill: g.linear([a, 0], [b, 0], [[0, alpha(look.ground, 0.88)], [0.62, alpha(look.ground, 0.7)], [1, alpha(look.ground, 0)]]), alpha: Math.abs(s.veil) }); }
    foot(g, look, view, tall ? 1 - s.flow - s.vega : s.foot, tall ? 0.27 : 0.36);
    if (on > 0.01) {
      const [sec, name] = RULER.filter((q) => q[0] * K <= 60).at(-1) ?? RULER[0], n = real > 0 ? 2 : Math.floor(r / K / sec + 0.03), say = real > 0 ? (r / K).toFixed(1) + " seconds" : name === "month" && n > 11 ? "1 year" : `${n} ${name}${n > 1 ? "s" : ""}`;
      const c = tall ? (real > 0 ? [0, -r - 16 * px] : [r * 0.72 + 8 * px, -r * 0.72 - 8 * px]) : real > 0 ? [r * 0.985 + 13 * px, -r * 0.17] : [r * 0.97 + 14 * px, Math.max(r * 0.24 * f, s.names * (lay(polar(PROXIMA.ly * Y, -rad(PROXIMA.ra + turn)))[1] + 58 * px))], mid = tall && real > 0;
      if (n > 0 && r > 20 * px && seen(c, 40, mid ? 40 : 84)) g.label(say, c, { anchor: mid ? "middle" : "start", size: 16, alpha: on * rest, halo: true });
    }

    // ---- Earth and Moon, at their true size and distance
    const M = lay(at(MOONWAY, dir)), moonK = phase(-s.z, -1.4, -0.7) * phase(s.z, -2.6, -1.4);
    if (moonK > 0.01) {
      g.with({ scale: [1, f] }, () => g.circle(O, MOONWAY * K, { stroke: look.moon, width: 1, alpha: 0.4 * moonK }));
      const w = space(g, { yaw: 0, pitch: 0, at: M }); moon(w, look, { r: Math.max(0.0058 * K, 2.4 * px), earth: [-10, -40, 0], alpha: moonK }); w.done(); g.label("Moon", add(M, [0, 26 * px]), { size: 15, alpha: moonK, halo: true });
      if (tall) g.dim([Math.min(-60, -152 * px), 0], [Math.min(-60, -152 * px), M[1]], "384,000 km", { size: 14, alpha: moonK * real, stroke: look.soft, halo: true }); else g.dim([0, 25], [M[0], 25], "384,000 kilometers", { size: 14, alpha: moonK * real, stroke: look.soft, halo: true });
    }
    // ---- the Sun and its planets, at their true distances
    const S = lay(at(SUNWAY, dir)), S3 = floor(SUNWAY, dir), away = Math.min(1, 10 ** (zoom(4.17 * HOUR, 150) - s.z)), ball = Math.max(s.ball * away, 3 * px), sunK = phase(s.z, 0.9, 1.9) * (1 - phase(s.z, 5.2, 6.4)), sysK = s.sys * (1 - phase(s.z, 5.4, 6.6)) * phase(s.z, 2.9, 3.8), w = space(g, { yaw: 0, pitch: tilt });
    if (sunK > 0.01) { g.with({ at: S, scale: [1, f] }, () => g.glow(O, ball * 9, look.sun, 0.5 * sunK)); sun(w, look, { at: S3, r: ball, alpha: sunK }); }
    if (sysK > 0.01) for (const [au, a, size, kind, wide, narrow = wide] of WORLDS) {
      const side = tall ? narrow : wide;
      const q = au * SUNWAY * K, p = [...add(S3, floor(au * SUNWAY, a)), 0], c = [p[0], -p[1] * f], b = size * away * (tall ? 1.4 : 1); g.with({ at: S, scale: [1, f] }, () => g.circle(O, q, { stroke: look.cream, width: 1.1, alpha: 0.42 * sysK }));
      if (kind === "jupiter" || kind === "saturn") planet(w, look, { kind, at: p, r: b, sun: S3, alpha: sysK }); else bead(g, look, c, b, { rust: look.rust, uranus: mix(look.sea, look.cream, 0.5), neptune: shade(look.sea, 0.12) }[kind], S, sysK);
      if (side) g.label(kind[0].toUpperCase() + kind.slice(1), add(c, [side[0] * b + Math.sign(side[0]) * 10 * px, side[1] * (b + 16 * px)]), { size: 15, anchor: ["end", "middle", "start"][Math.sign(side[0]) + 1], alpha: sysK * rest, halo: true, color: kind === "neptune" ? look.ink : look.soft });
    }
    g.label("Sun", add(S, [0, ball + 18 * px]), { size: 15, alpha: sunK * (1 - phase(s.z, 2.7, 3.2)), halo: true });

    // ---- the Earth: true to scale beside the Moon, larger than life beside the Sun, then a dot to find it by
    const R = 0.02125 * K, big = 1 - phase(s.z, 3.1, 3.7), dot = phase(s.z, 3.2, 3.8), near = phase(s.z, 0.3, 1.6), size = Math.max(R, lerp(4, (tall ? 20 : 27) * (1 - 0.8 * phase(s.z, 2.7, 3.6)), near) * px), sky = 1 - phase(s.vega, 0, 0.5);
    if (R < 9000 && big > 0) { const far = [-9e4, lerp(7e4, -5e4, phase(s.z, -2.6, -0.8)), 3e4]; earth(w, look, { r: size, spin: 262, tilt: 23.4, sun: far.map((v, i) => lerp(v * K, S3[i] * 50, near)), cities: 0.9 * (1 - phase(R, 400, 900)), alpha: globe * big }); }
    w.done();
    if (dot > 0.01 && sky > 0) { g.glow(O, 16 * px, s.z > 6 && !s.flow ? look.light : look.sea, 0.8 * dot * sky); g.circle(O, (s.z > 6 ? 2.6 : 3.4) * px, { fill: shade(s.z > 6 && !s.flow ? look.light : look.sea, 0.45), stroke: look.edge, width: 1, alpha: dot * sky }); }
    const under = (text, a) => g.label(text, [0, Math.max(size * big, 5 * px) + 18 * px], { size: 15, alpha: a * (1 - s.flow) * (1 - s.town) * sky, halo: true });
    under("Earth", phase(s.z, -1.2, -0.4) * (1 - phase(s.z, 2.6, 3))); under("Sun and Earth", phase(s.z, 3.6, 3.95) * (1 - phase(s.z, 4.1, 4.8)) * (1 - s.age)); under("Sun and planets", phase(s.z, 6.7, 7.2) * (1 - phase(s.z, 7.95, 8.2)));
    if (s.year > 0.01) { const a = polar(10 * px, 0), e = lay(at(YEAR, 13)), d = Math.atan2(e[1], e[0]); g.arrow(polar(a[0], d), e, { stroke: look.cream, width: 1.8, alpha: s.year * phase(s.z, 7, 7.38) }); g.with({ at: [e[0] * 0.55, e[1] * 0.55], rot: d }, () => g.label("1 light year", [0, -15 * px], { size: 18, halo: true, alpha: s.year * rest })); }

    // ---- stars, at their true distances, in the direction of their place on the sky's equator
    if (s.stars > 0) {
      const put = (q) => lay(polar(q.ly * Y, -rad(q.ra + turn))), k = s.stars * phase(s.z, 7.2, 7.85);
      for (const [i, q] of NEARBY.entries()) { const p = put(q); if (p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1) continue; const hit = s.age > 0 ? clamp((0.56 - Math.abs(q.ly - s.age)) / 0.05) : s.flow * Math.exp(-((mod(q.ly - off + 0.5, 1) - 0.5) ** 2) / 0.012); star(g, look, p, { size: clamp(starSize(q.mag, 0.92), 1.1, 4.6) * (1 + 0.3 * hit), color: hash(i, 71) > 0.6 ? look.light : look.cream, glow: 0.35 + 0.65 * hit, rays: (q.mag < 1.7 ? 15 - 4 * q.mag : 0) + 16 * hit * (s.age > 0 ? 1 : 0.35), alpha: tall ? k * clamp(((y1 - p[1]) / px - 170) / 40) : k }); }
      if (s.names > 0) { const p = put(PROXIMA), d = Math.hypot(...p), e = [p[0] / d, p[1] / d], a = put(NEARBY[0]); g.line([add(O, e, 14 * px), add(p, e, -20 * px)], { stroke: look.cream, width: 1.4, dash: [2, 7], alpha: s.names }); star(g, look, p, { size: 4, color: mix(look.rust, look.light, 0.3), glow: 1, rays: 22, alpha: s.names }); const far = tall ? "end" : "middle", w = tall ? 46 * px : 0; g.label("Proxima Centauri", add(p, [w, 32 * px]), { size: 15, halo: true, alpha: s.names * rest, anchor: far }).label("Alpha Centauri", add(a, [w - (tall ? 4 * px : 0), -30 * px]), { size: 15, halo: true, alpha: s.names * rest, anchor: far, color: look.soft }); }
    }
    if (s.vega > 0.01) arrival(g, look, polar(VEGA.ly * Y, -rad(VEGA.ra + turn)), Y, s.vega, t, env, rest);
    if (s.age > 0) {
      const q = s.age * Y, h = polar(q, -rad(tall ? 38 : 20)), rust = mix(look.rust, look.light, 0.2), k = clamp(s.age / 4), best = onRing(Math.round(s.age));
      let nameAt = null; if (!env.thumb) {
        const right = h[0] + 122 * px < x1, n = [h[0] + (right ? 16 : -20) * px, h[1] + 20 * px], wide = 106 * px; if (!right && Math.abs(n[1]) < 20 * px && n[0] - wide < -8 * px) n[1] = h[1] - 24 * px; /* on a small phone it would cover the Earth's name */ g.label(`${Math.round(s.age)} light years`, n, { anchor: right ? "start" : "end", size: 15, halo: true, alpha: k });
        if (best?.name) { // above or below its star, or on past the grip and the number when both are taken
          const b = polar(best.ly * Y, -rad(best.ra + turn)), name = `${best.name}, ${best.ly}`, half = name.length * 4 * px, x = clamp(b[0], x0 + half + 8 * px, x1 - half - 8 * px), box = [right ? n[0] : n[0] - wide, right ? n[0] + wide : n[0]], hits = (y) => (Math.abs(y - n[1]) < 20 * px && x + half + 6 * px > box[0] && x - half - 6 * px < box[1]) || (Math.abs(y - h[1]) < 34 * px && Math.abs(x - h[0]) < half + 28 * px) || (Math.abs(y) < 20 * px && x + half + 6 * px > -58 * px && x - half - 6 * px < -8 * px), side = b[1] > 0 ? 1 : -1;
          const y = [24 * side, -24 * side, 46 * side, -46 * side, 68 * side, -68 * side].map((d) => b[1] + d * px).find((y) => !hits(y)) ?? b[1] + 24 * side * px; nameAt = [x, y, half]; g.label(name, [x, y], { size: 15, halo: true, alpha: k });
        }
      }
      if (s.marks > 0) for (let n = 2; n * 10 * Y < reach; n += 2) { const p = add(polar(n * 10 * Y, -rad(96)), [0, -9 * px]); if (p[1] > y0 + 92 * px && (n * 10 - s.age) * Y > 38 * px) (best?.name && nameAt && Math.abs(nameAt[1] - p[1]) < 17 * px && Math.abs(nameAt[0] - p[0]) < nameAt[2] + 34 * px) || g.label(`${n * 10} years`, p, { alpha: s.marks, halo: true, color: look.soft, size: 13 }); }
      g.label("Earth", [-11 * px, 0], { anchor: "end", size: 14, halo: true, alpha: s.marks * k * (1 - phase(s.vega, 0, 0.3)) });
      g.circle(O, q, { fill: g.radial(O, q, [[0, alpha(look.light, 0)], [0.7, alpha(look.light, 0.03)], [1, alpha(look.light, 0.15)]]), alpha: k }).circle(O, q, { stroke: rust, width: 7, alpha: 0.2 * k }).circle(O, q, { stroke: rust, width: 2.4, alpha: k });
    }
    if (s.flow > 0) { const w = (x1 - x0) * (tall ? 1 : 0.62), h = (y1 - y0) * 0.42; g.with({ at: [x0, y1], scale: [1, h / w], alpha: s.flow }, () => g.circle(O, w, { fill: g.radial(O, w, [[0, alpha(look.ground, 0.92)], [0.55, alpha(look.ground, 0.7)], [1, alpha(look.ground, 0)]]) })); }
  },
  notes: {
    answer: "By counting how long light takes to cross it. Light goes through empty space at one speed, so a travel time fixes a distance, the way a five minute walk does. In a year light covers about 9.5 trillion kilometers (5.9 trillion miles), and that distance is a light year. The nearest star after the Sun is 4.2 of them away.",
    meet: [["Your phone's map", "Its satellites are about 20,000 kilometers up. Their radio signals move at the speed of light and take about 0.07 seconds to arrive. That delay tells the phone how far away each satellite is."], ["Lightning and thunder", "Sound needs about three seconds to cross a kilometer. Count the seconds between the flash and the bang, divide by three, and that is how many kilometers away the flash was. Count from indoors: if you can hear thunder, lightning can reach you."], ["Driving on Mars", "A radio command takes between 3 and 22 minutes to reach Mars. Nobody can steer a rover live, so drivers send it a plan for the day."], ["The Andromeda Galaxy", "It is the farthest thing most people can see with their own eyes, a faint smudge on a dark night. Its light set out about 2.5 million years ago."]],
    number: ["2.6 s", "How long a laser flash takes to reach the Moon and come back, bounced off mirrors that Apollo astronauts left there. Timing it tells us how far away the Moon is."],
    wrong: ["A light year is a very long time.", "It is a distance, like a five minute walk. The year in the name is how long light takes to cover it."],
    about: { name: "Light-year", wiki: "https://en.wikipedia.org/wiki/Light-year" }, see: ["astronomy/parallax", "spacetime/speed-of-light"],
  },
};
export default study;

/** Page units for a stretch of light time. */
const units = (s, seconds) => (seconds * 100) / 10 ** s.z;
/** The page darkens toward its foot, where the words stand. */
const foot = (g, look, [x0, , x1, y1], k, part) => { const h = (y1 - g.env.view[1]) * part; if (k > 0) g.rect(x0, y1 - h, x1 - x0, h, { fill: g.linear([0, y1], [0, y1 - h], [[0, alpha(look.ground, 0.94)], [0.45, alpha(look.ground, 0.8)], [1, alpha(look.ground, 0)]]), alpha: k }); };

/** Rings of light like ripples on a pond, bright on their outer edge. */
function ripples(g, look, c, q, R, k, off, bold) {
  const n = Math.floor(R / q - off), col = (r) => mix(look.light, look.sea, clamp(r / 260) * 0.75), stops = [];
  if (n < 1) return;
  const most = off ? 30 : 22, m = Math.min(n, most), end = (m + off) * q, S = (r, a) => stops.push([r / end, alpha(col(r), a)]); // a gradient with more stops than this is slow to paint
  for (let i = off > 0.02 ? 0 : 1; i <= m; i++) { const r = (i + off) * q, a = 0.2 * k * (1 - 0.6 * clamp(r / 420)) * (1 - 0.8 * clamp((q - 60) / 80)) * clamp((most + 0.5 - i) / 9); if (r <= 0) continue; S(Math.max(0, r - q * 0.72), 0); S(r - q * 0.02, a); S(r, 0); }
  g.circle(c, end, { fill: g.radial(c, end, stops) });
  for (let i = off > 0.02 ? 0 : 1; i <= n; i++) { const r = (i + off) * q, strong = bold && !off && i % bold === 0; g.circle(c, r, { stroke: col(r), width: strong ? 1.6 : 1, alpha: Math.min(1, k * (strong ? 0.85 : 0.5)) * (1 - 0.55 * clamp(r / 420)) }); }
}
/** One flash, seen from outside: a thin dome of light standing on the map, everywhere the same age. r: how far it has come. f: how far the map is laid down. */
function dome(g, look, r, f, k, glass = 0.45) {
  if (k <= 0.01 || r < 2 * g.px) return;
  const up = Math.sqrt(Math.max(0, 1 - f * f)), C = look.light, bright = mix(C, look.cream, 0.5), bow = (ry, a, b) => range(73, (i) => { const h = lerp(a, b, i / 72); return [r * Math.cos(h), ry * Math.sin(h)]; });
  const top = bow(r, -Math.PI, 0), front = bow(r * f, 0, Math.PI), back = bow(r * f, Math.PI, TAU), on = (la, lo) => { const c = Math.cos(la) * r; return [c * Math.cos(lo), -(c * Math.sin(lo) * f + Math.sin(la) * r * up)]; };
  g.with({ alpha: k }, () => {
    g.with({ scale: [1, f] }, () => g.circle([0, 0], r, { fill: g.radial([0, 0], r, [[0.5, alpha(C, 0)], [1, alpha(C, 0.3)]]), blend: "screen" }));
    g.poly([...top, ...front], { fill: g.radial([0, 0], r, [[0, alpha(C, 0.03)], [0.7, alpha(C, 0.06)], [0.93, alpha(C, 0.17)], [1, alpha(C, 0.34)]]), blend: "screen" });
    for (const [side, a] of [[1, 0.1], [-1, 0.24]]) g.line([...range(5, (i) => range(37, (j) => on(((i + 1) * Math.PI) / 12, (side * Math.PI * j) / 36))), ...range(12, (i) => range(19, (j) => on((j * Math.PI) / 36, (side * Math.PI * (i + 0.5)) / 12)))], { stroke: C, width: 0.8, alpha: a * glass * up, cap: "butt" });
    g.line(back, { stroke: C, width: 1.2, alpha: 0.5 }).line(top, { stroke: C, width: 6, alpha: 0.16 }).line(top, { stroke: bright, width: 1.7, alpha: 0.85 }).line(front, { stroke: C, width: 7, alpha: 0.2 }).line(front, { stroke: bright, width: 2.6 });
  });
}
/** A round world too small to show its features, lit from the point `sun`. */
const bead = (g, look, p, r, color, sun, k) => { const d = Math.hypot(sun[0] - p[0], sun[1] - p[1]) || 1, u = [(sun[0] - p[0]) / d, (sun[1] - p[1]) / d]; g.circle(p, r, { fill: g.radial(p, r * 1.5, [[0, shade(color, 0.5)], [0.42, color], [0.8, shade(color, -0.55)], [1, shade(color, -0.8)]], add(p, u, r * 0.62)), stroke: look.edge, width: 1, alpha: k }); };

/** The light of Vega on its way to somebody's eye. The pale rings are a ruler, one for each light year, and stand still. One ring in rust makes the whole journey: beside it, how long ago the light was there. Without motion it has arrived. */
function arrival(g, look, V, Y, k, t, { view, tall, still }, rest) {
  const px = g.px, blue = mix(look.sea, look.cream, 0.72), D = Math.hypot(V[0], V[1]), rust = mix(look.rust, look.light, 0.25), u = still ? 1 : Math.min(1, mod(t / 9 + 0.2, 1) / 0.76), d = Math.max(4 * px, D * u), n = Math.ceil(25 * (1 - u) - 0.02), way = [-V[0] / D, -V[1] / D], here = add(V, way, d), who = phase(k, 0.4, 0.94);
  g.with({ alpha: phase(k, 0.16, 0.8) }, () => {
    g.circle(V, D, { fill: g.radial(V, D, [[0, alpha(blue, 0.3)], [0.4, alpha(blue, 0.07)], [0.86, alpha(look.light, 0.02)], [1, alpha(look.light, 0.16)]]) });
    for (let i = 1; i <= 25; i++) { const r = i * Y; g.circle(V, r, { stroke: mix(look.light, blue, 0.5), width: 1, alpha: 0.55 * (1 - 0.5 * (r / D)) }); }
    g.line([add(V, way, 40 * px), [0, 0]], { stroke: look.cream, width: 1.3, dash: [2, 7], alpha: 0.6 });
    g.circle(V, d, { stroke: rust, width: 8, alpha: 0.2 }).circle(V, d, { stroke: rust, width: 2.6 });
    star(g, look, V, { size: 12, color: blue, glow: 1, rays: 60 });
    g.label("Vega", add(V, [0, 78 * px]), { size: 17, halo: true, alpha: rest });
  });
  // a small Earth under somebody's feet, far too large for this map
  if (n <= 0) g.glow([0, 0], 15, look.light, 0.55 * who);
  const h = 42, r = 95, feet = [0, h * 0.92], w = space(g, { yaw: 0, pitch: 20, at: [0, feet[1] + r - 0.8] }); earth(w, look, { r, spin: 200, sun: [-90, 30, -60], cities: 1, alpha: who }); w.done();
  g.with({ alpha: who }, () => watcher(g, look, feet, h, V, { color: mix(look.ground, look.moon, 0.3), point: 1, rim: mix(look.light, blue, 0.4) }));
  if (tall) foot(g, look, view, who, 0.27);
  if (n > 0) { if (d > (tall ? 106 : 34) * px) g.label(`${n} year${n > 1 ? "s" : ""} ago`, add(here, [(tall ? 16 : -14) * px, 14 * px]), { size: 16, halo: true, anchor: tall ? "start" : "end", alpha: who * rest }); } else g.label("Tonight", [(tall ? 20 : -24) * px, tall ? 26 * px : -22 * px], { size: 16, halo: true, anchor: tall ? "start" : "end", alpha: who * rest });
}
