import { clamp, hash, lerp, phase, polar, rad, range, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SET, cameraTop, head, personTop, seen, sight } from "./parts.mjs";

// One room, measured from above (1 unit is about half a centimeter). Both prints are worked out from it: where each head falls in the picture,
// how big it is and which way it looks all come from where the camera stands.
const RAIL = 318, STAGE = 432, EYE = 208, WALL = 760, LONG = 180, WIDE = 78, ONE = 58;
const PAIR = [{ p: [-95, 0], F: [1, 0], her: 1 }, { p: [95, 0], F: [-1, 0], her: 0 }];
/** A camera on the rail at angle a. who: 0 frames both people, 1 frames one. */
function rig(a, who, target, out = 0) {
  const c = polar(RAIL + out, rad(a)), aim = [target * who, 0], l = Math.hypot(aim[0] - c[0], aim[1] - c[1]), u = [(aim[0] - c[0]) / l, (aim[1] - c[1]) / l];
  return { c, u, p: [c[0] + u[0] * 55, c[1] + u[1] * 55], rot: Math.atan2(u[1], u[0]), f: WIDE * (LONG / WIDE) ** who };
}
const see = (cam) => ([x, y], z) => { const a = x - cam.p[0], b = y - cam.p[1], d = a * cam.u[0] + b * cam.u[1], k = cam.f / Math.max(d, 1); return { x: (-a * cam.u[1] + b * cam.u[0]) * k, y: (EYE - z) * k, k, d }; };

/** The room behind them: windows on the night to the north, a papered wall with lamps to the south. */
function room(g, look, S) {
  g.rect(-43, -32, 86, 64, { fill: g.linear([0, -31], [0, 20], [[0, shade(look.night, -0.45)], [0.6, look.night], [1, mix(look.night, look.light, 0.4)]]) });
  const far = (az, up) => { const q = polar(5000, rad(az)), a = S(q, EYE); return a.d > 0 ? { ...S(q, EYE + 5000 * Math.tan(rad(up))) } : null; };
  for (let i = 0; i < 90; i++) { const s = far(190 + 160 * hash(i, 3), 3 + 24 * hash(i, 4)); if (s && Math.abs(s.x) < 43) g.circle([s.x, s.y], 0.14 + 0.2 * hash(i, 5), { fill: look.plaster, alpha: 0.7 }); }
  const m = far(300, 6.4); if (m && Math.abs(m.x) < 70) SET.moon(g, look, { at: [m.x, m.y], r: m.k * 250 });
  const roofs = []; for (let i = 0; i < 54; i++) { const a0 = 186 + i * 3.1, h = 0.4 + 2.6 * hash(i, 8), l = far(a0, h), r = far(a0 + 3.1, h), top = far(a0 + 1.55, h + 1 + 1.4 * hash(i, 9)), b = far(a0, -6), c = far(a0 + 3.1, -6); if (l && r && l.x < 50 && r.x > -50) roofs.push([[b.x, b.y], [l.x, l.y], [top.x, top.y], [r.x, r.y], [c.x, c.y]]); }
  if (roofs.length) g.poly(roofs, { fill: mix(look.night, look.edge, 0.55) });
  for (let i = 0; i < 54; i++) for (const q of [0.8, 1.9]) if (hash(i * 3 + q, 6) > 0.45) { const s = far(186 + i * 3.1 + q, 0.35); if (s && Math.abs(s.x) < 43) g.rect(s.x - s.k * 11, s.y - s.k * 14, s.k * 22, s.k * 28, { fill: look.light }); }
  const at = (az, z) => S(polar(WALL, rad(az)), z), band = (a, b, z0, z1, o) => { const p = at(a, z0), q = at(b, z0); if (p.d < 80 || q.d < 80 || (p.x > 44 && q.x > 44) || (p.x < -44 && q.x < -44)) return; const r = at(b, z1), s = at(a, z1); g.poly([[p.x, p.y], [q.x, q.y], [r.x, r.y], [s.x, s.y]], o); };
  g.rect(-43, 0, 86, 32, { fill: shade(look.night, -0.5) });
  for (let a = 0; a < 360; a += 5) {
    const open = a >= 200 && a < 340, curtain = (a >= 190 && a < 200) || (a >= 340 && a < 350), wood = shade(look.wood, -0.52);
    if (open) { band(a, a + 5, 150, 0, { fill: wood, stroke: wood, width: 0.8 }); band(a, a + 5, 700, 505, { fill: shade(look.velvet, -0.5), stroke: shade(look.velvet, -0.5), width: 0.8 }); band(a, a + 5, 158, 148, { fill: look.brass }); if (a % 20 === 0) band(a - 0.4, a + 0.4, 510, 150, { fill: shade(look.wood, -0.6) }); band(a, a + 5, 402, 394, { fill: shade(look.wood, -0.6) }); }
    else { const c = curtain ? shade(look.velvet, (a / 5) % 2 ? 0.05 : -0.25) : shade(look.velvet, (a / 5) % 2 ? -0.34 : -0.42); band(a, a + 5, 700, 0, { fill: c, stroke: c, width: 0.8 }); if (!curtain) { band(a, a + 5, 150, 0, { fill: wood, stroke: wood, width: 0.8 }); band(a, a + 5, 158, 148, { fill: look.brass }); } }
  }
  for (const az of [15, 45, 75, 105, 135, 165]) { const s = at(az, 318); if (s.d < 80 || Math.abs(s.x) > 70) continue; const k = s.k; g.glow([s.x, s.y], 150 * k, look.light, 0.6).poly([[s.x - 17 * k, s.y - 22 * k], [s.x + 17 * k, s.y - 22 * k], [s.x + 27 * k, s.y + 22 * k], [s.x - 27 * k, s.y + 22 * k]], { fill: look.light }).rect(s.x - 4 * k, s.y + 22 * k, 8 * k, 34 * k, { fill: look.brass }); }
}

/** One of the two, seated, as the camera sees them. Returns what to paint before and after the table. */
function sitter(g, look, S, cam, who) {
  const { p, F, her } = who, c = S(p, 221), k = c.k, l = Math.hypot(p[0] - cam.p[0], p[1] - cam.p[1]), d = [(p[0] - cam.p[0]) / l, (p[1] - cam.p[1]) / l], sn = -F[0] * d[1] + F[1] * d[0], cs = -(F[0] * d[0] + F[1] * d[1]);
  const yaw = (Math.atan2(sn, cs) * 180) / Math.PI, coat = her ? look.coat : look.brass, felt = her ? look.coat : shade(look.film, -0.42), Y = (z) => (EYE - z) * k, X = (v) => c.x + v * k;
  const w = Math.hypot(40 * cs, 25 * sn), dim = 0.16 * (1 - cs), side = (s) => shade(coat, lerp(-0.5, 0.1, (s * sn + 1) / 2) - dim);
  // light comes from the lamp over the table, so the side toward it is bright, and seen from behind only the edges are
  const rim = Math.max(0, -cs) * 0.85, lit = shade(coat, 0.04), cloth = g.linear([X(-w), 0], [X(w), 0], [[0, mix(side(-1), lit, rim)], [0.13, side(-1)], [0.87, side(1)], [1, mix(side(1), lit, rim)]]);
  const arm = (s) => { const N = [-F[1] * s, F[0] * s], q = (n, f, z) => { const o = S([p[0] + N[0] * n + F[0] * f, p[1] + N[1] * n + F[1] * f], z); return [o.x, o.y]; }, pts = through([q(27, -4, 174), q(34, 10, 146), q(24, 36, 141), q(13, 52, 141)], 6), near = (N[0] * 37 + F[0] * 12) * d[0] + (N[1] * 37 + F[1] * 12) * d[1] < 0;
    return { near, draw: () => { g.line(pts.slice(3), { stroke: look.edge, thick: 14.4 * k + 2.6 * g.px, cap: "round" }).line(pts, { stroke: cloth, thick: 14.4 * k, cap: "round" }); g.circle(q(12, 56, 141), 6 * k, { fill: mix(look.plaster, look.film, 0.55), stroke: look.edge, width: 1 }); } }; };
  const arms = [arm(1), arm(-1)];
  // her bob is a shell of hair around the head, open at the face. The far side of it is painted before the head, the near side after.
  const turn = Math.atan2(sn, cs), bob = (near) => { if (!her) return; const at = (a) => { const q = turn + (a * Math.PI) / 180, u = Math.abs(a - 180) / 122; return [17.4 * Math.sin(q), Math.cos(q), 204 - 6.5 * u ** 3]; }, tone = mix(look.edge, look.velvet, 0.22);
    for (let i = 0; i < 24; i++) { const a = at(58 + (i * 244) / 24), b = at(58 + ((i + 1) * 244) / 24), m = (a[1] + b[1]) / 2; if (m > 0 !== near) continue; const col = shade(tone, near ? 0.16 * m ** 4 : -0.3); g.poly([[X(a[0]), Y(236)], [X(b[0]), Y(236)], [X(b[0]), Y(b[2])], [X(a[0]), Y(a[2])]], { fill: col, stroke: col, width: 1 }); } };
  const body = () => {
    bob(false); const sz = (her ? 41 : 43) * k, on = ([f, o, u], s) => [c.x + (f * sn + o * s * cs) * sz, c.y - (u - 0.45) * sz], shows = (s, a, b) => a * cs - b * s * sn; head(g, look, { at: [c.x, c.y], size: sz, yaw, color: mix(look.plaster, look.film, 0.24), hair: her ? mix(look.edge, look.velvet, 0.22) : shade(look.wood, -0.35), lamps: [{ yaw, pitch: 20, power: 0.95 }, { yaw: -50, pitch: 26, power: 0.32 }], fill: 0.5, fillColor: mix(look.film, look.velvet, 0.3), lines: 0, eyes: 1 });
    // brows and lips lie on the planes of the head, so they turn with it
    for (const s of [1, -1]) { if (shows(s, 0.88, 0.36) > 0.1) g.line(through([[0.424, 0.062, 0.588], [0.42, 0.125, 0.612], [0.365, 0.205, 0.585]].map((q) => on(q, s)), 5), { stroke: her ? look.edge : shade(look.wood, -0.6), thick: (her ? 0.014 : 0.026) * sz, cap: "round" });
      if (her && shows(s, 1, 0.3) > 0.04) g.poly([[0.436, 0, 0.25], [0.432, 0.028, 0.258], [0.35, 0.082, 0.22], [0.405, 0.034, 0.22], [0.41, 0, 0.22]].map((q) => on(q, s)), { fill: shade(look.coat, -0.2) }).poly([[0.41, 0, 0.22], [0.405, 0.034, 0.22], [0.35, 0.082, 0.22], [0.416, 0.034, 0.184], [0.424, 0, 0.182]].map((q) => on(q, s)), { fill: shade(look.coat, 0.02) }); }
    bob(true);
    const f = 5 * sn, shape = through([[X(-10), Y(196)], [X(-w * 0.62), Y(188)], [X(-w * 0.96), Y(176)], [X(-w * 1.02 + Math.min(0, f)), Y(148)], [X(-w * 1.04), Y(70)], [X(w * 1.04), Y(70)], [X(w * 1.02 + Math.max(0, f)), Y(148)], [X(w * 0.96), Y(176)], [X(w * 0.62), Y(188)], [X(10), Y(196)]], 6, true);
    g.poly(shape, { fill: cloth, stroke: look.edge, width: 1.3 });
    const front = clamp(cs * 3), back = clamp(-cs * 3), fx = 25 * sn; // the buttons run down the front, the seam down the back
    if (front > 0) { g.line([[X(fx * 0.7), Y(190)], [X(fx), Y(168)], [X(fx), Y(80)]], { stroke: shade(coat, -0.6), width: 1.1, alpha: front }); for (const z of [166, 148, 130]) g.ellipse([X(fx + 3.4 * cs), Y(z)], 2.1 * k * Math.max(0.3, cs), 2.1 * k, { fill: her ? look.edge : look.wood, alpha: front }); }
    if (back > 0) g.line([[X(-fx * 0.8), Y(188)], [X(-fx), Y(150)], [X(-fx), Y(80)]], { stroke: shade(coat, -0.6), width: 1.1, alpha: back });
    const wrap = her ? look.brass : look.plaster, rx = her ? 15 : 13; g.poly(through([[X(-rx), Y(198)], [X(0), Y(193)], [X(rx), Y(198)], [X(rx + 1), Y(191)], [X(0), Y(184)], [X(-rx - 1), Y(191)]], 6, true), { fill: g.linear([X(-rx), 0], [X(rx), 0], [[0, shade(wrap, lerp(-0.4, 0.1, (1 - sn) / 2) - dim)], [1, shade(wrap, lerp(-0.4, 0.1, (1 + sn) / 2) - dim)]]), stroke: look.edge, width: 1 });
  };
  const hat = () => { // hats are round, so they look the same from every side. Seen from below the brim, its near edge stands higher.
    if (her) { const T = (s) => shade(felt, lerp(-0.4, 0.14, (s * sn + 1) / 2) - dim * 0.6), beret = through([[X(-24), Y(240)], [X(-20), Y(248)], [X(-9), Y(252.5)], [X(3), Y(253)], [X(15), Y(250.5)], [X(23), Y(244)], [X(24), Y(238.5)], [X(17.5), Y(233)], [X(0), Y(230.6)], [X(-17.5), Y(233)]], 7, true);
      g.line([[X(1), Y(252)], [X(2.4), Y(256.5)]], { stroke: look.edge, thick: 2.6 * k + 1.6 * g.px, cap: "round" }).line([[X(1), Y(252)], [X(2.4), Y(256.5)]], { stroke: T(0), thick: 2.6 * k, cap: "round" }).poly(beret, { fill: g.linear([X(-24), 0], [X(24), 0], [[0, T(-1)], [1, T(1)]]), stroke: look.edge, width: 1.3 });
      return g.line(through([[X(-17.6), Y(233.4)], [X(0), Y(231)], [X(17.6), Y(233.4)]], 6), { stroke: shade(felt, -0.62), thick: 2.2 * k }).line([through([[X(-15), Y(235)], [X(-19), Y(240)], [X(-19), Y(244)]], 5), through([[X(9), Y(234)], [X(15), Y(239)], [X(16), Y(244)]], 5)], { stroke: shade(felt, -0.55), width: 1, alpha: 0.6 }); }
    const z = 233, r = 26, ry = (Math.abs(z - EYE) * r * k) / c.d + 0.6 * k, tone = (s) => shade(felt, lerp(-0.42, 0.12, (s * sn + 1) / 2) - dim * 0.8), fill = g.linear([X(-18), 0], [X(18), 0], [[0, tone(-1)], [1, tone(1)]]);
    g.poly(through(her ? [[X(-18.6), Y(229)], [X(-18), Y(242)], [X(-11), Y(252)], [X(0), Y(255)], [X(11), Y(252)], [X(18), Y(242)], [X(18.6), Y(229)]] : [[X(-18), Y(232)], [X(-16), Y(250)], [X(-9), Y(260)], [X(0), Y(256.5)], [X(9), Y(260)], [X(16), Y(250)], [X(18), Y(232)]], 6), { fill, stroke: look.edge, width: 1.2 });
    g.line([[X(-18), Y(her ? 235.5 : 237)], [X(18), Y(her ? 235.5 : 237)]], { stroke: her ? look.coat : look.edge, thick: 5 * k, cap: "butt" });
    g.ellipse([X(0), Y(z)], r * k, ry, { fill: shade(felt, -0.62), stroke: look.edge, width: 1.2 }).poly([...range(21, (i) => polar(1, Math.PI + (i / 20) * Math.PI)).map(([x, y]) => [X(0) + x * r * k, Y(z) + y * ry]), ...range(21, (i) => polar(1, -(i / 20) * Math.PI)).map(([x, y]) => [X(0) + x * r * k, Y(z + 1.6) + y * ry * 0.3])], { fill });
  };
  const behind = c.d > S([0, 0], 133).d + 30;
  return { d: c.d, before: () => { if (behind) { body(); hat(); } }, after: () => { if (behind) arms.forEach((a) => a.draw()); else { arms.filter((a) => !a.near).forEach((a) => a.draw()); body(); arms.filter((a) => a.near).forEach((a) => a.draw()); hat(); } } };
}

/** What a camera takes: 84 by 61 around 0,0. */
function picture(g, look, cam) {
  const S = see(cam), q = PAIR.map((w) => sitter(g, look, S, cam, w)).sort((a, b) => b.d - a.d), t = S([0, 0], 133), r = 56 * t.k, ry = (r * (EYE - 133)) / t.d;
  const lampAt = S([0, 0], 296), k = lampAt.k; room(g, look, S); g.glow([t.x, t.y], 150 * k, look.light, 0.3); q.forEach((s) => s.before());
  const cloth = g.linear([t.x - r, 0], [t.x + r, 0], [[0, look.plaster], [1, shade(look.plaster, -0.4)]]);
  g.poly([...range(25, (i) => [t.x - r * Math.cos((i / 24) * Math.PI), t.y + ry * Math.sin((i / 24) * Math.PI)]), ...range(25, (i) => [t.x + r * 1.04 * Math.cos((i / 24) * Math.PI), t.y + 46 * t.k + (i % 2) * 1.4 * t.k + ry * Math.sin((i / 24) * Math.PI)])], { fill: cloth, stroke: look.edge, width: 1.1 });
  g.ellipse([t.x, t.y], r, ry, { fill: g.radial([t.x, t.y], r, [[0, shade(look.light, 0.55)], [1, shade(look.plaster, -0.05)]]), stroke: look.edge, width: 1.1 });
  for (const c of [[-26, 22], [26, -22]].map((p) => S(p, 134)).sort((a, b) => b.d - a.d)) g.ellipse([c.x, c.y], 10 * c.k, (10 * c.k * 75) / c.d, { fill: shade(look.night, 0.25), stroke: look.edge, width: 0.9 }).poly([[c.x - 6 * c.k, c.y - 10 * c.k], [c.x + 6 * c.k, c.y - 10 * c.k], [c.x + 4 * c.k, c.y], [c.x - 4 * c.k, c.y]], { fill: shade(look.night, 0.4), stroke: look.edge, width: 0.9 });
  const pendant = () => g.line([[lampAt.x, lampAt.y], [lampAt.x, -34]], { stroke: look.edge, width: 1.4 }).glow([lampAt.x, lampAt.y], 80 * k, look.light, 0.75).poly([[lampAt.x - 8 * k, lampAt.y - 26 * k], [lampAt.x + 8 * k, lampAt.y - 26 * k], [lampAt.x + 27 * k, lampAt.y], [lampAt.x - 27 * k, lampAt.y]], { fill: g.linear([lampAt.x - 27 * k, 0], [lampAt.x + 27 * k, 0], [[0, shade(look.brass, 0.25)], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.1 }).ellipse([lampAt.x, lampAt.y], 27 * k, 3.4 * k, { fill: look.light, stroke: look.edge, width: 0.9 });
  q[0].after(); if (q[1].d < lampAt.d - 30) pendant(); q[1].after(); if (q[1].d >= lampAt.d - 30) pendant();
}
/** A paper print of a shot, `w` wide. */
function print(g, look, [x, y], w, cam, n) {
  const k = w / 84; g.with({ at: [x, y], scale: k }, () => {
    for (let i = 0; i < 6; i++) g.rect(-44 - i * 0.5 + 1.2, -32 - i * 0.5 + 1.8, 88 + i, 70 + i, { r: 1 + i * 0.5, fill: look.shadow, alpha: 0.12 }); g.rect(-45, -33.5, 90, 72, { r: 0.8, fill: g.linear([-45, -33], [45, 38], [[0, shade(look.plaster, 0.25)], [1, shade(look.plaster, -0.12)]]), stroke: look.edge, width: 1.2 });
    g.with({ clip: [[-42, -30.5], [42, -30.5], [42, 30.5], [-42, 30.5]] }, () => picture(g, look, cam)); g.rect(-42, -30.5, 84, 61, { stroke: look.edge, width: 1.2 });
    g.type(n, [0, 35.6], 5.6, { anchor: "middle", fill: look.edge, italic: true });
  });
}
const disc = (r, n = 96) => range(n, (i) => polar(r, (i / n) * Math.PI * 2));

export default {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "Why do filmmakers keep the camera on one side of a conversation?",
  opening: { c2: 122, who: 1, two: 1, line: 0, half: 0, one: 0, apart: 0, deg: 0, up: 0, lone: 0 },
  frame: [-450, -408, 1500, 890], tall: [-420, -790, 840, 1230],
  title: { set: { c2: 112, who: 0, two: 0, line: 1, half: 1, apart: 1, lone: 1 }, frame: [-440, -440, 880, 880], tall: [-300, -440, 600, 880], room: [0.33, -0.27, 1.12, 0.84] },
  beats: [
    { say: "Two people talk over coffee. In one shot she looks right. In the next he looks left. You see them face to face.", set: { apart: 1 }, frame: [1335, -212, 600, 262], tall: [-385, -2265, 770, 1165] },
    { say: "Now swap his shot for this one. He looks right too, and the talk falls apart. He seems to speak to the wall.", set: { apart: 1, c2: 238 }, frame: [1335, -212, 600, 262], tall: [-385, -2265, 770, 1165] },
    { say: "Seen from above, neither of them has turned. The second camera went around to the far side of the table.", at: "br", room: [0, 0, 1, 1], set: { c2: 238 }, frame: [-450, -408, 1500, 890], tall: [-420, -790, 840, 1230] },
    { say: "Draw a line through them both. From this side of it, she is on the left and looks right.", at: "br", room: [0, 0, 1, 1], set: { c2: 96, who: 0, two: 0, one: 1, line: 1 }, frame: [-450, -368, 1500, 890], tall: [-420, -860, 840, 1300] },
    { say: "Carry the camera across the line until it faces the other way. Her hat slides over and hides him.", at: "l", set: { c2: 180, who: 0, two: 0, one: 1, line: 1, apart: 1 }, frame: [1330, -190, 430, 370], tall: [-160, -2010, 320, 480] },
    { say: "Left and right have swapped.", size: "l", at: "br", room: [0, 0, 1, 1], set: { c2: 268, who: 0, two: 0, one: 1, line: 1 }, frame: [-450, -408, 1500, 890], tall: [-420, -860, 840, 1300] },
    { say: "From anywhere in this half circle, 180 degrees, she looks right and he looks left. Cut between any two cameras here and the faces meet.", at: "l", set: { line: 1, half: 1, deg: 1, up: 1 }, frame: [-445, -345, 890, 800], tall: [-420, -790, 840, 1230] },
  ],
  play: { say: "Push the second camera around the rail. Find the spot where he stops facing her.", at: "br", room: [0, 0, 1, 1], set: { c2: 146, line: 1, half: 1, deg: 1, up: 0 }, frame: [-450, -408, 1500, 890], tall: [-420, -790, 840, 1230] },
  handles: [{ key: "c2", min: 86, max: 342, label: "Place of the second camera on the rail, in degrees", value: (s) => (s.c2 < 178 ? "On the same side as the first camera. He looks left, toward her" : s.c2 > 182 ? "Across the line. He looks right, away from her" : "On the line. He looks straight at the camera"), from: 8, at: (s) => polar(RAIL, rad(s.c2)) }],
  thumb: 0, strip: [1, 2, 5, 7],
  draw(g, s, { look, tall }) {
    const cam1 = rig(ONE, 1, -72, 900 * phase(s.lone, 0.05, 0.45)), cam2 = rig(s.c2, s.who, 72);
    // the stage: a round café floor of tiles, lit from the lamp over the table
    g.ellipse([14, 20], STAGE + 6, STAGE + 6, { fill: look.shadow, alpha: 0.5 }).circle([0, 0], STAGE + 9, { fill: g.linear([-300, -300], [300, 300], [[0, shade(look.wood, 0.15)], [1, shade(look.wood, -0.45)]]), stroke: look.edge, width: 1.5 });
    g.circle([0, 0], STAGE, { fill: mix(look.night, look.edge, 0.42), stroke: look.edge, width: 1.2 });
    g.with({ clip: disc(STAGE) }, () => {
      const q = 38, tiles = []; for (let i = -13; i < 13; i++) for (let j = -13; j < 13; j++) { const x = (i + j) * q, y = (i - j) * q; if (Math.hypot(x, y) < STAGE + q) tiles.push([[x - q / 2, y], [x, y - q / 2], [x + q / 2, y], [x, y + q / 2]].map(([a, b]) => [a + 0, b])); }
      const cells = []; for (let i = -24; i < 24; i++) for (let j = -24; j < 24; j++) if ((i + j) % 2 === 0) { const x = ((i + j) * q) / 2, y = ((i - j) * q) / 2; if (Math.hypot(x, y) < STAGE + q) cells.push([[x - q / 2, y], [x, y - q / 2], [x + q / 2, y], [x, y + q / 2]]); }
      g.poly(cells, { fill: mix(look.night, look.plaster, 0.1) }).poly(tiles, { fill: mix(look.night, look.plaster, 0.17), alpha: 0.6 });
      g.circle([0, 0], STAGE, { fill: g.radial([0, 0], STAGE, [[0, alpha(look.light, 0.3)], [0.45, alpha(look.light, 0.05)], [1, alpha(look.edge, 0.4)]]) });
      if (s.half > 0) g.rect(-STAGE, -STAGE, STAGE * 2, STAGE, { fill: look.edge, alpha: 0.62 * s.half });
    });
    // the rail, a circle of curved track on wooden sleepers
    g.poly(range(40, (i) => { const a = ((i + 0.5) / 40) * Math.PI * 2, u = polar(1, a), n = [-u[1] * 8, u[0] * 8]; return [[286, 1], [350, 1], [350, -1], [286, -1]].map(([r, k]) => [u[0] * r + n[0] * k, u[1] * r + n[1] * k]); }), { fill: shade(look.wood, -0.25), stroke: look.edge, width: 1 });
    for (const r of [RAIL - 16, RAIL + 16]) g.circle([0, 0], r, { stroke: look.edge, thick: 7.5 }).circle([0, 0], r, { stroke: look.iron, thick: 5 }).circle([-0.8, -0.8], r, { stroke: shade(look.iron, 0.45), thick: 1.3 });
    // half a protractor on the floor, the safe side
    if (s.deg > 0) { const n = 181 * s.deg; for (let d = 0; d <= 180; d += 5) if (d <= n) { const a = rad(180 - d), k = clamp(n - d); g.line([polar(d % 45 ? 414 : 404, a), polar(428, a)], { stroke: look.light, thick: d % 45 ? 2.2 : 4.4, alpha: k }); } g.arc([0, 0], 262, Math.PI - Math.PI * clamp(s.deg), Math.PI, { stroke: look.light, thick: 3 }); g.type("180°", [0, 244], 54, { anchor: "middle", fill: look.light, alpha: phase(s.deg, 0.5, 1) }); }
    if (s.line > 0) g.line([[-STAGE * s.line, 0], [STAGE * s.line, 0]], { stroke: look.coat, thick: 8, cap: "butt" });
    // what the cameras take in
    g.with({ clip: disc(STAGE) }, () => { if (s.two > 0.01) sight(g, look, { at: cam1.p, rot: cam1.rot, angle: seen(cam1.f), far: 700, strength: 0.4 * s.two }); sight(g, look, { at: cam2.p, rot: cam2.rot, angle: seen(cam2.f), far: 760, strength: lerp(0.34, 0.42, s.who) }); });
    // chairs, table, people
    for (const { p, F } of PAIR) { const b = [p[0] - F[0] * 8, 0], t = F[0] > 0 ? Math.PI : 0; g.shadow([b[0] + 6, 12], 54, 50, 0.5).circle(b, 42, { fill: g.linear([b[0] - 30, -30], [b[0] + 30, 30], [[0, look.wood], [1, shade(look.wood, -0.4)]]), stroke: look.edge, width: 1.2 }).arc(b, 46, t - 1.15, t + 1.15, { stroke: look.edge, thick: 12.5, cap: "round" }).arc(b, 46, t - 1.15, t + 1.15, { stroke: shade(look.wood, 0.12), thick: 10, cap: "round" }); }
    g.shadow([8, 14], 78, 74, 0.6).poly(range(96, (i) => polar(59 + 2.4 * Math.abs(Math.sin((i / 96) * Math.PI * 14)), (i / 96) * Math.PI * 2)), { fill: g.radial([-6, -8], 66, [[0, shade(look.plaster, 0.45)], [1, shade(look.plaster, -0.08)]]), stroke: look.edge, width: 1.3 }).circle([0, 0], 49, { stroke: shade(look.plaster, -0.35), width: 0.9 });
    if (s.line > 0) g.line([[-Math.min(60, STAGE * s.line), 0], [Math.min(60, STAGE * s.line), 0]], { stroke: look.coat, thick: 8, cap: "butt" });
    for (const c of [[-26, 22], [26, -22]]) g.circle([c[0] + 2, c[1] + 3], 13, { fill: look.shadow, alpha: 0.3 }).circle(c, 12.5, { fill: shade(look.night, 0.3), stroke: look.edge, width: 1.1 }).line([c, [c[0] + 9, c[1] + 6]], { stroke: shade(look.night, 0.45), thick: 3.4 }).circle(c, 7.4, { fill: shade(look.night, 0.5), stroke: look.edge, width: 1 }).circle(c, 5.6, { fill: shade(look.wood, -0.55) });
    for (const { p, F, her } of PAIR) { const coat = her ? look.coat : look.brass, X = (f, n) => [p[0] + F[0] * f, n]; for (const n of [-1, 1]) { const a = through([X(2, n * 33), X(18, n * 36), X(38, n * 24), X(50, n * 13)], 6); g.line(a, { stroke: look.edge, thick: 18 }).line(a, { stroke: shade(coat, n > 0 ? -0.28 : -0.08), thick: 15.6 }).circle(X(54, n * 12), 6, { fill: mix(look.plaster, look.film, 0.32), stroke: look.edge, width: 1 }); }
      personTop(g, look, { at: p, rot: her ? 0 : Math.PI, coat, hat: her ? look.coat : shade(look.film, -0.42) }); const felt = her ? shade(look.coat, 0.12) : shade(look.film, -0.42), r = her ? 23 : 26; if (her) g.ellipse([p[0] - 5, 0], 23, 24, { fill: mix(look.edge, look.velvet, 0.22), stroke: look.edge, width: 1.2 }); g.circle(p, r, { fill: g.linear([p[0] - r, -r], [p[0] + r, r], [[0, shade(felt, 0.25)], [1, shade(felt, -0.25)]]), stroke: look.edge, width: 1.2 }); if (her) g.line(range(8, (i) => [polar(5, i * 0.785, p), polar(16, i * 0.785 + 0.12, p)]), { stroke: shade(felt, -0.45), width: 1, alpha: 0.55 }).circle(p, 3, { fill: shade(felt, -0.3), stroke: look.edge, width: 1 }); else g.circle(p, 16.5, { fill: look.edge }).circle(p, 14, { fill: g.radial(p, 14, [[0, shade(felt, 0.35)], [1, shade(felt, -0.05)]], [p[0] - 4, -5]), stroke: look.edge, width: 0.8 }).line([[p[0] - 8, 0], [p[0] + 8, 0]], { stroke: shade(felt, -0.45), thick: 3.4, cap: "round" }); }
    // the cameras, each on its cart
    for (const [cam, a, n] of [[cam1, ONE, "1"], [cam2, s.c2, "2"]]) { if (n === "1" && s.lone > 0.44) continue;
      g.with({ at: cam.c, rot: rad(a) }, () => { g.shadow([8, 10], 62, 58, 0.55); for (const y of [-34, 34]) for (const x of [-16, 16]) g.rect(x - 5, y - 9, 10, 18, { r: 2, fill: look.brass, stroke: look.edge, width: 1.1 }); g.rect(-34, -38, 82, 76, { r: 6, fill: g.linear([-34, -38], [48, 38], [[0, shade(look.wood, 0.1)], [1, shade(look.wood, -0.35)]]), stroke: look.edge, width: 1.3 }).line([-13, 12].map((y) => [[-32, y], [46, y]]), { stroke: shade(look.wood, -0.6), width: 0.9 }); });
      cameraTop(g, look, { at: cam.p, rot: cam.rot, l: 96 }); const m = [cam.c[0] - cam.u[0] * 62, cam.c[1] - cam.u[1] * 62]; g.with({ alpha: 1 - phase(s.lone, 0.3, 0.7) }, () => g.circle(m, 18, { fill: look.plaster, stroke: look.edge, width: 1.2 }).type(n, [m[0], m[1] + 6.4], 30, { anchor: "middle", fill: look.edge })); }
    // the prints
    const o = s.one, stag = tall ? s.apart * (1 - o) : 0, U = tall ? 0 : s.up, off = tall ? [0, -1100 * s.apart] : [900 * s.apart, 0], A = tall ? [lerp(-204, 0, o) + 176 * stag, lerp(-600, -670, o) - 287 * stag] : [lerp(lerp(588, 742, o), -149, U), lerp(lerp(-90, -70, o), -205, U)], B = tall ? [lerp(204, 0, o) - 176 * stag, lerp(-600, -670, o) + 287 * stag] : [lerp(lerp(884, 742, o), 149, U), lerp(lerp(-90, -70, o), -205, U)], put = (p) => [p[0] + off[0], p[1] + off[1]], w = tall ? [370 + 270 * stag, 560] : [270, 560];
    if (o < 0.999) print(g, look, put(A), w[0], cam1, "1"); print(g, look, put(B), w[0] + (w[1] - w[0]) * o, cam2, "2");
  },
  notes: {
    answer: "Draw a line through two people who face each other. From one side of it she looks right and he looks left. From the other side it is the reverse. If every camera stays on one side, each of them keeps looking the same way, so their faces meet from shot to shot. Filmmakers call this the 180-degree rule.",
    meet: [["Sports on television", "The main cameras for a soccer match all stand along one side of the field. Your team attacks the same way on the screen until half-time."], ["Car chases", "A car that leaves at the right edge of one shot comes in at the left edge of the next. Reverse one shot and it seems to have turned back."], ["Yasujiro Ozu", "The Japanese director broke the rule again and again. From shot to shot he set his still camera on every side of the people talking, and viewers can still follow who is talking to whom."]],
    number: ["180°", "Half a circle. That is all the room the cameras get, and it is enough to film a whole conversation."],
    wrong: ["A camera must never cross the line.", "It can cross if you see it travel, because you turn around with it. The trouble comes when a cut jumps over the line and hides the trip."],
    about: { name: "180-degree rule", wiki: "https://en.wikipedia.org/wiki/180-degree_rule" }, see: ["cinema/match-cut", "photography/perspective-compression"],
  },
};
