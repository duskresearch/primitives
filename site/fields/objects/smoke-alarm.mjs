import { add, along, clamp, dot, gauss, hash, hit, lerp, phase, perp, polar, rad, range, sub, TAU, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cast, coil, screw } from "./parts.mjs";

// A smoke alarm on a ceiling, seen from below, 10 units to the millimeter. The dark chamber is centered on [0, 0], the whole alarm on BODY.
// Inside the chamber everything is computed: which specks the beam lights, which of those the sensor can see, and how much light that adds up to.
const BODY = [200, 120], HORN = [420, 365], RIN = 196, ROUT = 250, SIDE = -52, VANES = 30, N = 430;
const vane = (i) => { const a = (i / VANES) * TAU; return { a: a + 0.12, pts: [polar(RIN + 4, a), polar(224, a + 0.25), polar(ROUT, a)] }; };
const vanes = range(VANES, vane), walls = vanes.flatMap((v) => [[v.pts[0], v.pts[1]], [v.pts[1], v.pts[2]]]);
const apart = (a, b) => Math.abs(((a - b + Math.PI * 5) % TAU) - Math.PI);
// room light coming at the wall, stopped by the first bent wall it meets
const roomRays = range(9, (i) => { const from = polar(560, rad(98 + i * 7.4)), aim = polar(120, rad(112 + i * 5)), d = unit(sub(aim, from)); let best = 1e9; for (const [a, b] of walls) { const h = hit(from, d, a, b); if (h && h.t < best) best = h.t; } return [from, add(from, d, best)]; });
const beamHalf = (x) => lerp(11, 21, clamp((x + 186) / 380));
const beamAt = (p) => (p[0] < -186 || p[0] > 197 ? 0 : clamp(1.5 - 1.25 * (p[1] / beamHalf(p[0])) ** 2));
const seen = (p, eye, dir) => { const d = sub(p, eye), l = Math.hypot(...d); return clamp((dot(d, dir) / l - 0.945) / 0.03); };
const cloudAt = (d) => [lerp(96, -96, d), lerp(400, -400, d)];
const specks = (c, wide, t) => range(N, (i) => [c[0] + gauss(i, 1) * wide + 5 * Math.sin(t * (0.5 + hash(i, 3)) + i), c[1] + gauss(i, 2) * wide + 5 * Math.cos(t * (0.4 + hash(i, 4)) + i * 2)]);
const gather = (ps, eye, dir) => ps.reduce((sum, p) => sum + beamAt(p) * seen(p, eye, dir), 0);
const eye0 = polar(178, rad(SIDE)), FULL = gather(specks([0, 0], 95, 0), eye0, unit(sub([0, 0], eye0)));
/** How much light the sensor gets, 0 to 1, with the smoke at d on its way. The horn starts at about a third. */
const glowAt = (d) => clamp((gather(specks(cloudAt(d), 95, 0), eye0, unit(sub([0, 0], eye0))) / FULL) * 1.05);
const tell = ({ drift }) => { const y = cloudAt(drift)[1], on = glowAt(drift) > 0.32; return `The smoke is ${y > 250 ? "below the black box" : y > 70 ? "inside, below the beam" : y > -70 ? "in the beam" : y > -250 ? "inside, above the beam" : "above the black box"}. The horn is ${on ? "sounding" : "quiet"}`; };
// the way air takes round the bent walls, one path for each gap that the close view shows
const AIRS = range(6, (q) => { const a = ((q + 7.5) / VANES) * TAU; return through([polar(330, a - 0.02), polar(275, a), polar(ROUT, a), polar(237, a + 0.125), polar(224, a + 0.25), polar(212, a + 0.125), polar(196, a), polar(160, a - 0.03), polar(118, a - 0.05)], 6); });
/** A stroke that swells from nothing to its head. */
function comet(g, pts, thick, o) { const n = pts.length - 1, side = (m) => pts.map((p, k) => add(p, perp(unit(sub(pts[Math.min(n, k + 1)], pts[Math.max(0, k - 1)]))), m * thick * 0.5 * (k / n) ** 0.7)); g.poly([...side(1), ...range(7, (i) => { const d = sub(pts[n], pts[n - 1]), a = Math.atan2(d[1], d[0]); return polar(thick / 2, a + Math.PI / 2 - (i * Math.PI) / 6, pts[n]); }), ...side(-1).reverse()], o); }
/** Smoke from something out of sight: a ribbon of thin threads that sways more the higher it gets. */
function ribbon(g, from, to, t, color, { sway = 90, w = 60, a = 1, seed = 0 } = {}) {
  const M = 46, strand = (j) => range(M + 1, (i) => { const u = i / M, k = j / 21 - 0.5; return [lerp(from[0], to[0], u ** 1.3) + sway * Math.sin(u * Math.PI) * Math.sin(u * 7 - t * 0.9 + seed) + k * w * (0.35 + 1.5 * Math.sin(u * 4.2 - t * 0.5 + seed * 2) ** 2) , lerp(from[1], to[1], u) + k * 22 * Math.sin(u * 9 + seed)]; });
  const all = range(22, strand), fade = g.linear([0, from[1]], [0, to[1]], [[0, alpha(color, 0.5)], [0.82, alpha(color, 0.42)], [1, alpha(color, 0)]]);
  for (let j = 0; j < 21; j++) g.poly([...all[j], ...[...all[j + 1]].reverse()], { fill: fade, alpha: a * (0.25 + 0.75 * Math.sin(j * 0.9 + seed) ** 2) * (0.4 + 0.6 * Math.sin(((j + 0.5) / 21) * Math.PI)) });
}

export default {
  ask: "How does a smoke alarm notice smoke?",
  live: true, still: 2.2,
  opening: { pitch: -90, off: 1, lid: 1, dark: 1, room: 0, lamp: 1, sensor: 1, side: SIDE, drift: -1, wide: 95, rays: 0, land: 0, horn: 0, wisp: 0, cone: 1 },
  frame: [-300, -280, 600, 560], tall: [-290, -300, 580, 640],
  title: { set: { pitch: -36, off: 0, lid: 0, dark: 0, lamp: 0, sensor: 0, wisp: 1 }, frame: [-560, -400, 1520, 1250], tall: [-540, -420, 1480, 1760], at: "bl" },
  beats: [
    { say: "Take the cover off. Inside are a battery, a horn, and a small black box with slots all around it.", set: { pitch: -66, lid: 0, dark: 0, lamp: 0, sensor: 0 }, frame: [-560, -640, 1520, 1500], tall: [-315, -640, 950, 1560], at: "l" },
    { say: "The slots are lined with bent walls. Air can turn the corners. Light cannot, so the inside stays black.", set: { room: 1, lamp: 0, sensor: 0 }, frame: [-262, 70, 300, 210], tall: [-250, 60, 220, 270], at: "tr", flood: "night" },
    { say: "A small lamp sends a beam across the dark. The light is infrared, which eyes cannot see, so here it is drawn in yellow.", set: { sensor: 0 }, frame: [-290, -280, 580, 560], tall: [-280, -330, 520, 720], at: "l", flood: "night" },
    { say: "A sensor, the blue part, sits off to one side. The beam goes past it, so it stares into black.", set: {}, frame: [-70, -260, 320, 290], tall: [-120, -260, 340, 400], at: "r", flood: "night" },
    { say: "Smoke drifts in. Every speck in the beam throws light out in all directions.", set: { drift: 0.5, wide: 95, rays: 1, cone: 0.2 }, frame: [-52, -40, 106, 80], tall: [-40, -56, 80, 112], at: "bl", flood: "night" },
    { say: "A little of that light lands on the sensor.", size: "l", set: { drift: 0.5, land: 1 }, frame: [-272, -262, 470, 420], tall: [-150, -260, 380, 420], at: "l", flood: "night" },
    { say: "A sensor facing the lamp would be dazzled all day. Thin smoke dims the beam by less than one part in a hundred, too little to trust.", set: { drift: 0.5, side: 0 }, frame: [-290, -280, 580, 560], tall: [-285, -290, 570, 600], at: "r", flood: "night" },
    { say: "In the dark, even a faint glow stands out. Smoke lights up in the beam, the sensor sees it, and the horn goes off.", set: { drift: 0.5, land: 1, horn: 1, dark: 0 }, frame: [-505, -500, 1420, 1260], tall: [-315, -430, 960, 1240], at: "l" },
  ],
  play: { say: "Drag the smoke through the black box. Find out where it sets off the horn.", set: { drift: 0.24, land: 1, horn: 1, dark: 0 }, frame: [-330, -330, 1330, 940], tall: [-310, -340, 950, 1000], at: "r" },
  handles: [{ key: "drift", min: 0, max: 0.84, label: "Where the smoke is", from: 9, value: tell, at: (s) => cloudAt(s.drift) }],
  draw(g, s, { look, t, px, view }) {
    const w = space(g, { yaw: 0, pitch: s.pitch }), smoke = mix(look.cream, look.plum, 0.34), haze = mix(look.plum, look.cream, 0.34), flatOn = (z) => [[0, 0, z], [1, 0, 0], [0, 1, 0]];
    const c = cloudAt(s.drift), ps = specks(c, s.wide, t), eye = polar(178, rad(s.side)), dir = unit(sub([0, 0], eye)), facing = phase(Math.abs(s.side), 14, 3);
    const there = 1 - phase(c[1], 560, 820), dimmer = lerp(0.5, 1, s.cone);
    const signal = Math.max(clamp((gather(ps, eye, dir) / FULL) * 1.05) * s.lamp, 0.99 * facing * s.lamp), ring = phase(s.horn, 0.7, 1) * phase(signal, 0.22, 0.42), tick = t % 4, beat = ring * (tick < 3 && tick % 1 < 0.5 ? 1 : 0), thick = lerp(1.7, 1, s.dark); // three beeps and a rest, the fire signal of American homes
    g.flood(look.ground); s = { ...s, room: phase(s.room, 0.4, 1) }; // daylight arrives once the lights are down
    // ---- the alarm on the ceiling
    if (s.dark < 1) {
      const rim = range(72, (i) => w.p([BODY[0] + 700 * Math.cos((i / 72) * TAU), BODY[1] + 700 * Math.sin((i / 72) * TAU), 0]));
      cast(g, look, [rim], { by: [46, 58] });
      w.cylinder({ at: [...BODY, -60], r: 700, h: 60, color: look.cream, layer: 0 });
      w.decal(...flatOn(-60.5), (d) => d.circle(BODY, 699, { fill: d.linear([-300, -400], [700, 640], [[0, shade(look.cream, 0.3)], [1, shade(look.cream, -0.12)]]), stroke: look.edge, width: 1.3 }), { layer: 0.5 });
      w.cylinder({ at: [...BODY, -74], r: 640, h: 14, color: shade(look.mint, -0.5), layer: 1 });
      w.decal(...flatOn(-75), (d) => {
        const L = shade(look.mint, -0.16); d.line([[[480, 60], [480, 150], [250, 150]], [[440, 60], [440, 130], [235, 130]], [[420, 200], [300, 200], [180, 260]], [[-250, 60], [-330, 140], [-330, 330], [-120, 520]], [[-200, 190], [-250, 300], [-60, 480], [120, 480], [240, 400]], [[190, -200], [260, -330], [320, -330]], [[100, -260], [160, -420], [0, -440]]], { stroke: L, thick: 9, cap: "round" });
        d.with({ clip: range(72, (i) => polar(640, (i / 72) * TAU, BODY)) }, () => { const o = { fill: look.edge, alpha: 0.34 }; d.circle([34, 42], 268, o).circle([HORN[0] + 26, HORN[1] + 32], 176, o).rect(377, -340, 240, 440, o); });
        for (const p of [[-330, 330], [-120, 520], [-330, 140], [180, 260], [0, -440], [250, 150], [235, 130]]) d.circle(p, 13, { fill: look.brass, stroke: look.edge, width: 0.9 });
        for (const [x, y, a] of [[-255, 395, 45], [60, 640, 0], [160, 580, 90], [-120, -430, -30]]) d.with({ at: [x, y], rot: rad(a) }, () => { d.line([[-62, 0], [62, 0]], { stroke: look.steel, thick: 6 }); d.rect(-36, -13, 72, 26, { r: 11, fill: look.cork, stroke: look.edge, width: 1 }); for (const [k, q] of [[-18, look.plum], [-4, look.hot], [12, look.brass]]) d.rect(k, -13, 7, 26, { fill: q }); });
        d.rect(-60, 330, 150, 84, { r: 5, fill: look.night, stroke: look.edge, width: 1.1 }); for (let i = 0; i < 6; i++) for (const y of [318, 414]) d.rect(-48 + i * 23, y, 9, 12, { fill: look.steel, stroke: look.edge, width: 0.6 }); d.circle([-44, 346], 6, { fill: shade(look.night, 0.4) });
        for (const a of [40, 160, 250]) screw(d, look, polar(600, rad(a), BODY), 22, a);
      }, { layer: 2 });
      w.box({ at: [465, -160, -280], size: [240, 440, 204], color: look.plum, layer: 3 });
      w.decal(...flatOn(-281), (d) => { d.rect(345, -380, 240, 380, { fill: d.linear([345, -300], [585, -200], [[0, shade(look.plum, 0.16)], [0.3, look.plum], [1, shade(look.plum, -0.42)]]), stroke: look.edge, width: 1.1 }).rect(345, -340, 240, 12, { fill: look.brass }).rect(345, -318, 240, 5, { fill: look.brass }); for (const [x, r] of [[405, 19], [525, 29]]) d.rect(x - r, 60, r * 2, 17, { r: 3, fill: d.linear([x - r, 0], [x + r, 0], [[0, shade(look.steel, 0.5)], [0.5, look.steel], [1, shade(look.steel, -0.4)]]), stroke: look.edge, width: 1 }); d.rect(345, 0, 240, 60, { fill: d.linear([345, 0], [585, 0], [[0, shade(look.brass, 0.3)], [0.4, look.brass], [1, shade(look.brass, -0.25)]]), stroke: look.edge, width: 1.1 }); d.type("9V", [465, -140], 118, { fill: look.cream, weight: 700, anchor: "middle" }); d.type("+", [405, 39], 50, { fill: look.edge, anchor: "middle" }); d.type("−", [525, 39], 50, { fill: look.edge, anchor: "middle" }); }, { layer: 4 });
      const j = 5 * beat * Math.sin(t * 90);
      w.cylinder({ at: [HORN[0] + j, HORN[1], -170], r: 176, h: 96, color: shade(look.cream, -0.12), layer: 3 });
      w.decal(...flatOn(-171), (d) => d.with({ at: [HORN[0] + j, HORN[1]] }, () => { d.circle([0, 0], 150, { fill: d.linear([-100, -120], [100, 130], [[0, shade(look.brass, 0.4)], [0.5, look.brass], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.2 }).circle([0, 0], 98, { fill: d.linear([-70, -80], [70, 80], [[0, mix(shade(look.cream, 0.1), look.hot, 0.55 * ring)], [1, mix(shade(look.cream, -0.22), look.hot, 0.8 * ring)]]), stroke: look.edge, width: 1 }).circle([0, 0], 60 + 12 * beat * Math.sin(t * 40), { stroke: shade(look.cream, -0.4), width: 1 }); d.line([[0, -98], [0, -150]], { stroke: look.edge, thick: 5 }); d.dot([0, -92], 4, look.steel); }), { layer: 4 });
      w.cylinder({ at: [0, 0, -230], r: 268, h: 156, color: shade(look.night, 0.12), layer: 3 });
      if (s.pitch > -88) { const n = 44; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, u = [Math.cos(a), Math.sin(a), 0]; if (Math.sin(a) > -0.12) continue; const q = (b, z) => [270 * Math.cos(a + b), 270 * Math.sin(a + b), z]; w.face([q(-0.035, -100), q(0.035, -100), q(0.035, -205), q(-0.035, -205)], { fill: shade(look.night, -0.5), layer: 4 }); } }
    }
    w.paint([0, 0, -231], () => { if (s.dark > 0) g.flood(look.night, { alpha: s.dark }); }, { layer: 5 });
    // ---- the chamber, from below
    w.decal(...flatOn(-231), (d) => {
      const nightIn = look.night, metal = shade(look.dusk, 0.12);
      if (s.room > 0) { roomRays.forEach(([a, b], i) => { const e = [lerp(a[0], b[0], s.room), lerp(a[1], b[1], s.room)]; d.line([a, e], { stroke: look.glow, thick: 13, alpha: 0.16, cap: "butt" }).line([a, e], { stroke: look.glow, thick: 4.5, alpha: 0.92, cap: "butt" }); if (s.room > 0.9) d.glow(e, 17, look.glow, 0.8 * (s.room - 0.9) * 10); }); }
      d.circle([0, 0], 268, { fill: d.radial([0, 0], 268, [[0, shade(nightIn, -0.32)], [0.7, shade(nightIn, -0.2)], [0.74, alpha(nightIn, 0.0)], [1, alpha(nightIn, 0)]]) });
      if (s.dark < 1) d.circle([0, 0], 268, { fill: shade(nightIn, -0.05), alpha: 1 - s.dark, stroke: look.edge, width: 1.4 });
      // smoke as a soft body, dim outside the beam
      const many = lerp(7, 26, s.cone); for (let i = 0; i < many; i++) { const p = [c[0] + gauss(i, 71) * s.wide * 0.8 + 14 * Math.sin(t * 0.5 + i), c[1] + gauss(i, 72) * s.wide * 0.8 + 14 * Math.cos(t * 0.4 + i)], r = s.wide * (0.55 + 0.5 * hash(i, 73)); d.circle(p, r, { fill: d.radial(p, r, [[0, alpha(smoke, 0.1 * there * thick)], [1, alpha(smoke, 0)]]), alpha: Math.min(1, many - i) }); }
      // the beam: faint by itself, bright wherever smoke crosses it
      const x1 = lerp(-186, 212, s.lamp), band = (k) => [[-186, -beamHalf(-186) * k], [x1, -beamHalf(x1) * k], [x1, beamHalf(x1) * k], [-186, beamHalf(-186) * k]];
      if (s.lamp > 0.002) d.with({ clip: range(72, (i) => polar(RIN + 10, (i / 72) * TAU)) }, () => {
        for (const [k, a] of [[1.5, 0.05], [1.36, 0.05], [1.22, 0.06], [1.08, 0.07], [0.94, 0.07], [0.8, 0.07], [0.66, 0.07], [0.52, 0.07], [0.38, 0.07], [0.24, 0.07]]) d.poly(band(k), { fill: d.linear([-186, 0], [197, 0], [[0, alpha(look.glow, a * 1.7 * dimmer)], [1, alpha(look.glow, a * dimmer)]]) });
        for (const [cut, from] of [[1.34, 0], [1.12, 1], [0.86, 2]]) d.with({ clip: band(cut) }, () => { const most = lerp(16, 46, s.cone); for (let i = from; i < most; i += 3) { const p = [c[0] + gauss(i, 81) * s.wide + 10 * Math.sin(t * 0.6 + i), c[1] + gauss(i, 82) * s.wide * 0.7]; if (Math.abs(p[1]) > 70 || p[0] < view[0] - 60 || p[0] > view[2] + 60) continue; const r = 34 + 26 * hash(i, 83); d.circle(p, r, { fill: d.radial(p, r, [[0, alpha(look.glow, 0.5)], [1, alpha(look.glow, 0)]]), alpha: phase(Math.abs(p[1]), 70, 40) * lerp(0.6, 1, s.cone) * Math.min(1, most - i) }); } });
        });
      const e = phase(s.lamp, 0.9, 1); if (e > 0) d.circle([204, 0], 52, { fill: d.radial([204, 0], 52, [[0, alpha(look.glow, 0.5 * e)], [1, alpha(look.glow, 0)]]) });
      // what the sensor can see
      const eyeA = rad(s.side), out = s.sensor; if (out > 0) { const f = 0.33, cone = [eye, polar(360 * out, eyeA + Math.PI - f, eye), polar(360 * out, eyeA + Math.PI, eye), polar(360 * out, eyeA + Math.PI + f, eye)]; d.with({ clip: range(60, (i) => polar(RIN + 2, (i / 60) * TAU)) }, () => d.poly(cone, { fill: d.radial(eye, 340, [[0, alpha(shade(look.blue, 0.35), 0.4 * out * s.cone)], [1, alpha(shade(look.blue, 0.2), 0.07 * out * s.cone)]]) })); }
      // the specks
      const lit = ps.map(beamAt).map((b, i) => (ps[i][0] < x1 ? b * s.lamp : 0));
      const inView = (p) => s.pitch > -89.9 || (p[0] > view[0] - 8 && p[0] < view[2] + 8 && p[1] > view[1] - 8 && p[1] < view[3] + 8);
      ps.forEach((p, i) => { if (!inView(p)) return; const r = 1.3 + 1.5 * hash(i, 5); if (lit[i] > 0) d.circle(p, r * 3.4, { fill: d.radial(p, r * 3.4, [[0, alpha(look.glow, 0.7 * lit[i])], [1, alpha(look.glow, 0)]]) }); d.circle(p, r, { fill: mix(smoke, look.cream, lit[i]), alpha: Math.min(1, lerp(0.4 * thick, 1, lit[i])) * there }); });
      if (s.rays > 0) ps.forEach((p, i) => { if (lit[i] < 0.3 || i % 2 || !inView(p)) return; const run = (t * 0.7 + hash(i, 6)) % 1; d.line(range(12, (k) => { const a = (k / 12) * TAU + i, r0 = 3 + 25 * run; return [polar(r0, a, p), polar(r0 + 6.5, a, p)]; }), { stroke: mix(look.glow, look.cream, 0.5), thick: 0.7, alpha: s.rays * lit[i] * Math.sin(run * Math.PI) * 0.95, cap: "round" }); });
      if (s.land > 0) ps.forEach((p, i) => { const v = lit[i] * seen(p, eye, dir) * s.land; if (v < 0.05) return; const u = (t * 0.55 + hash(i, 7)) % 1, m = (k) => [lerp(p[0], eye[0], k), lerp(p[1], eye[1], k)]; d.line([p, eye], { stroke: look.glow, thick: 1, alpha: 0.2 * v }).line([m(u), m(Math.min(1, u + 0.12))], { stroke: look.glow, thick: 2.6, alpha: 0.9 * v * Math.sin(u * Math.PI), cap: "round" }); });
      // the bent walls. They stand aside for the lamp and the sensor
      for (const v of vanes) {
        const k = Math.min(phase(apart(v.a, Math.PI), 0.16, 0.3), Math.max(1 - out, phase(apart(v.a, eyeA), 0.235, 0.275))); if (k <= 0.01) continue; const bare = mix(metal, look.glow, 0.42 * e * phase(apart(v.a, 0), 0.32, 0.05)), m = (p) => { const r = Math.hypot(...p); return [(p[0] / r) * lerp(ROUT, r, k), (p[1] / r) * lerp(ROUT, r, k)]; }, pts = v.pts.map(m);
        d.line(pts, { stroke: look.edge, thick: 13, cap: "round", join: "round" }).line(pts, { stroke: bare, thick: 9.5, cap: "round", join: "round" }).line(pts.map((p) => add(p, [-1.6, -2])), { stroke: shade(bare, 0.32), thick: 1.8, cap: "round", join: "round" });
      }
      d.circle([0, 0], 259, { stroke: shade(look.night, 0.22), thick: 6 });
      // air finds the way round
      if (s.room > 0) AIRS.forEach((path, i) => { for (let j = 0; j < 3; j++) { const u = (t * 0.15 + j / 3 + hash(i, 9)) % 1; if (u > 0.03) comet(d, range(29, (k) => along(path, lerp(Math.max(0, u - 0.26), u, k / 28)).p), 4.2, { fill: look.mint, alpha: s.room * Math.sin(u * Math.PI) ** 0.5 }); } });
      // the lamp
      d.circle([-190, 0], 40, { fill: d.radial([-190, 0], 40, [[0, alpha(look.glow, 0.6 * s.lamp)], [1, alpha(look.glow, 0)]]) });
      d.rect(-268, -29, 58, 58, { r: 4, fill: d.linear([0, -29], [0, 29], [[0, shade(look.steel, 0.4)], [0.4, look.steel], [1, shade(look.steel, -0.42)]]), stroke: look.edge, width: 1.2 });
      d.poly([[-212, -24], [-198, -24], ...range(13, (i) => polar(24, -Math.PI / 2 + (i * Math.PI) / 12, [-198, 0])), [-198, 24], [-212, 24]], { fill: d.radial([-196, 0], 34, [[0, mix(shade(look.cream, -0.3), look.cream, s.lamp)], [0.6, mix(shade(look.cream, -0.45), look.glow, s.lamp)], [1, mix(shade(look.cream, -0.55), look.brass, s.lamp)]]), stroke: look.edge, width: 1.2 });
      // the sensor: blue, with a dark window that fills with whatever light arrives
      if (out > 0) d.with({ at: polar(lerp(560, 0, phase(out, 0, 1)), eyeA), rot: eyeA }, () => {
        const G = signal * clamp(s.land + facing); const gr = 70 + 60 * facing; if (G > 0) d.circle([178, 0], gr, { fill: d.radial([178, 0], gr, [[0, alpha(look.glow, (0.6 + 0.3 * facing) * G)], [1, alpha(look.glow, 0)]]) });
        d.rect(196, -44, 70, 88, { r: 6, fill: d.linear([196, 0], [266, 0], [[0, look.blue], [1, shade(look.blue, -0.3)]]), stroke: look.edge, width: 1.4 }).rect(204, -36, 8, 72, { r: 3, fill: shade(look.blue, 0.4) });
        d.poly([[200, -36], ...range(17, (i) => { const a = -Math.PI / 2 - (i * Math.PI) / 16; return [200 + 30 * Math.cos(a), 36 * Math.sin(a)]; }), [200, 36]], { fill: d.radial([186, 0], 46, [[0, mix(shade(look.night, -0.3), look.cream, G)], [0.7, mix(shade(look.night, -0.1), look.glow, G)], [1, mix(shade(look.blue, -0.2), look.glow, G * 0.7)]]), stroke: shade(look.blue, 0.45), width: 2 });
        d.line(range(7, (i) => { const a = Math.PI + 0.35 + i * 0.11; return [200 + 24 * Math.cos(a), 29 * Math.sin(a)]; }), { stroke: look.cream, width: 2, alpha: 0.7, cap: "round" });
      });
    }, { layer: 6 });
    if (s.lid < 1) { const x = -1700 * s.lid ** 1.5; w.cylinder({ at: [x, 0, -262], r: 272, h: 32, color: shade(look.night, 0.16), layer: 7 }); w.decal([x, 0, -263], [1, 0, 0], [0, 1, 0], (d) => { d.circle([0, 0], 236, { stroke: shade(look.night, 0.4), width: 1.2 }).circle([0, 0], 96, { fill: shade(look.night, -0.3), stroke: shade(look.night, 0.4), width: 1 }); for (let i = 0; i < 3; i++) screw(d, look, polar(190, 0.6 + (i * TAU) / 3), 17, 30 + i * 50); }, { layer: 8 }); }
    // ---- the cover, dropping away
    if (s.off < 1) {
      const z = -5200 * s.off ** 1.7, x = BODY[0] + 260 * s.off, y = BODY[1], n = 46, at = (a, r, h) => [x + r * Math.cos(a), y + r * Math.sin(a), z + h];
      w.cylinder({ at: [x, y, z - 160], r: 712, h: 118, color: look.cream, layer: 9 });
      w.cylinder({ at: [x, y, z - 236], r: 640, h: 78, color: shade(look.night, 0.06), layer: 10 });
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (Math.sin(a) < 0.12) w.box({ at: at(a, 676, -238), size: [58, 17, 82], turn: [["z", (a * 180) / Math.PI]], color: look.cream, layer: 11 + (1 - Math.sin(a)) * 0.4 }); }
      w.lathe({ at: [x, y, z], profile: [[0, -369], [560, -369], [640, -350], [694, -306], [712, -236]], color: mix(shade(look.cream, 0.7), look.cork, 0.22), layer: 12 });
      w.decal([x, y, z - 369.5], [1, 0, 0], [0, 1, 0], (d) => { d.circle([0, 0], 562, { fill: d.linear([-380, -400], [380, 420], [[0, shade(look.cream, 0.35)], [0.5, look.cream], [1, shade(look.cream, -0.14)]]) }); d.circle([0, 0], 470, { stroke: shade(look.cream, -0.3), width: 1.1 }); for (let r = 0; r < 4; r++) for (let i = 0; i < 9 + r * 2; i++) { const a = rad(28) + (i / (8 + r * 2)) * rad(96); d.circle(polar(214 + r * 48, a), 12, { fill: shade(look.edge, 0.06) }); } d.circle([-250, -150], 17, { fill: d.radial([-250, -150], 17, [[0, look.glow], [0.6, look.hot], [1, shade(look.hot, -0.3)]]), stroke: look.edge, width: 1 }); }, { layer: 13 });
      w.cylinder({ at: [x, y, z - 398], r: 112, h: 30, color: look.mint, layer: 14 });
      w.decal([x, y, z - 398.5], [1, 0, 0], [0, 1, 0], (d) => { d.circle([0, 0], 111, { fill: d.linear([-70, -80], [70, 80], [[0, shade(look.mint, 0.35)], [1, shade(look.mint, -0.12)]]), stroke: look.edge, width: 1.1 }); d.type("TEST", [0, 20], 58, { fill: shade(look.mint, -0.62), weight: 700, anchor: "middle", track: 3 }); }, { layer: 15 });
    }
    w.done();
    // the horn's sound
    if (ring > 0.01) { const h = w.p([...HORN, -171]); for (let i = 0; i < 9; i++) { const u = ((t - Math.floor(i / 3) - (i % 3) * 0.17 + 8) % 4) / 1.9; if (u < 1) g.circle(h, 180 + 700 * u, { stroke: look.cream, thick: lerp(16, 5, u), alpha: ring * 0.9 * Math.min(1, u * 6) * (1 - u) ** 0.6 }); } }
    if (s.wisp > 0) { const e = w.p([BODY[0] - 250, BODY[1] - 640, -215]), f = w.p([BODY[0] + 210, BODY[1] - 660, -215]), k = 1500 * (1 - s.wisp); ribbon(g, [e[0] + 60, view[3] + 90 + k], [e[0], e[1] + k], t, haze, { seed: 1, w: 120, a: s.wisp }); ribbon(g, [f[0] - 160, view[3] + 140 + k], [f[0], f[1] + k], t, haze, { seed: 3.4, sway: 150, w: 170, a: s.wisp }); }
  },
  notes: {
    answer: "One common kind of smoke alarm, or smoke detector, watches a black box for light. In this kind, called photoelectric, a lamp shines a beam across the box, past a sensor that sits off to one side. With clean air the sensor sees almost nothing. When smoke drifts in, its specks scatter some of the light sideways onto the sensor, and that sets off the horn.",
    meet: [["Hot showers", "Drops of steam scatter light the way smoke does. That is why an alarm close to a bathroom door can go off for no fire. Go outside all the same, and wait until an adult says it is safe."], ["Sunbeams", "Dust floating through a dark room lights up in a ray of sun. The alarm watches for the same thing."], ["The tiny blink", "In many alarms the lamp in the black box flashes for an instant about every ten seconds, which helps one battery last. A slow blink you can see often means that the alarm has power. A chirp usually means that it needs a new battery, or is too old."], ["The other kind", "Ionization alarms do not use light. They watch smoke disturb a tiny electric current in air. They are quicker with fast flames and slower with smoldering ones."]],
    number: ["85 dB", "How loud a home smoke alarm must be, measured 3 meters away."],
    wrong: ["Smoke blocks the light.", "In this kind of alarm it does the opposite. The sensor starts in the dark, and smoke brings light to it."],
    about: { name: "Smoke detector", wiki: "https://en.wikipedia.org/wiki/Smoke_detector" }, see: ["weather/blue-sky", "chemistry/combustion", "objects/lighter"],
  },
};
