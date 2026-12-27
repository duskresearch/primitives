// The Cinema page: one ribbon of film, from the reel to the screen, in one space. The page itself is the moving camera:
// VIEW says where it looks and from which side at every half stop, and the drawing is turned to match.
import { space } from "../../engine/solid.mjs";
import { P, arc, clamp, hash, length, lerp, mod, part, phase, rad, range, smooth, through } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { DEPTH, GROUND, LENS, SET, SPROCKET, STRIP, camera, dolly, gate, intermittent, lamp, lens, path, person, pull, reel, ribbon, seats, shot, splicer, theater } from "./parts.mjs";

// ---- The path of the film, seen from the side: [x, up]
const F = STRIP.frame, PACK = 160, TOP = arc([0, 0], PACK, rad(108), rad(62), 20), X1 = 300;
const drop = [...TOP, ...through([TOP.at(-1), [205, 82], [318, -50], [352, -215], [306, -395], [284, -540], [X1, -690], [X1, -760]], 26).slice(1)];
const ZS = -1080 - ((length([...drop, [X1, -1080]]) % STRIP.hole) - STRIP.hole), C1 = [X1 - SPROCKET, ZS], FLOOR = ZS - 640; // sprocket, set so the teeth meet the holes
const under = arc(C1, SPROCKET, 0, rad(-42), 12), u1 = under.at(-1);
const loop = through([u1, [230, ZS - 130], [186, ZS - 270], [188, ZS - 420], [240, ZS - 548], [352, ZS - 624], [480, FLOOR], [540, FLOOR]], 24).slice(1);
const X2 = 2420, R2 = 120, DOWN = FLOOR - 2600, X3 = X2 - 1500;
const last = [[X2 - R2, FLOOR], ...arc([X2 - R2, FLOOR - R2], R2, Math.PI / 2, 0, 24).slice(1), [X2, DOWN + 200], ...arc([X2 - 200, DOWN + 200], 200, 0, -Math.PI / 2, 30).slice(1), ...arc([X3 + 200, DOWN + 200], 200, -Math.PI / 2, -Math.PI, 30), [X3, DOWN + 2500]];
const WAY = path([...drop, [X1, ZS], ...under.slice(1), ...loop, ...last]);
const slotAt = (x, z) => Math.floor(WAY.near(x, z) / F), midOf = (j) => WAY.at((j + 0.5) * F).p;
const G1 = midOf(slotAt(X1, -905)), J2 = slotAt(X3, DOWN + 1400), G2 = midOf(J2), CUT = slotAt(2010, FLOOR), CX = WAY.at(CUT * F).p[0], BACK = CUT + 11;

// ---- What the film shows
const SHE = 1520, START = 640, ZOOM = DEPTH.she / (SHE - START), JD = slotAt(START, FLOOR); // she stands on the track; a frame shows what the lens saw from that spot
const EYE_X = G2[0] - LENS, far = (d) => EYE_X - d, Z = G2[2]; // the lens of the last gate, and the scenery in front of it
const trainAt = (n) => 200 - 14 * (mod(n + 96, 192) - 96);
const walk = (g, look, n) => shot(g, look, { frame: n });
const closer = (g, look, n, x) => shot(g, look, { frame: n, steps: Math.min(n, JD), stand: clamp((n - JD) / 3), cam: { in: clamp(DEPTH.she - (SHE - x) * ZOOM, 0, 292), up: 4 * clamp((x - START) / 500) } });
const leaving = (g, look, i) => shot(g, look, { frame: i, cam: { in: 612, up: -44 }, show: ["sky", "town", "train", "rain"], train: 172 - i * 24, steps: 7 });
const home = (g, look, n) => shot(g, look, { frame: n, show: ["sky", "moon", "town", "train", "post", "she", "rain"], train: trainAt(n), cars: 4 });

// ---- Where the page looks from, every half stop: [x, y, up, yaw, pitch]
const VIEW = [
  [120, 0, -40, -50, 13], [300, 0, -560, -62, 11],
  [X1, 0, G1[2], -73, 7], [290, -30, -1000, -52, 12],
  [240, -90, ZS + 6, -33, 13], [420, 0, FLOOR + 60, -52, 26],
  [1130, 0, FLOOR + 60, -63, 34], [1620, 0, FLOOR + 30, -70, 42],
  [CX, 0, FLOOR, -76, 47], [1040, 0, FLOOR - 620, -60, 21],
  [far(560), 0, Z + 20, -47, 14], [far(560), 0, Z, -50, 11],
  [far(640), 0, Z - 10, -56, 9], [far(1000), 0, Z - 30, -76, 6],
  [far(1300), 0, Z - 40, -90, 3],
];
const spline = (v) => { const u = clamp(v * 2, 0, VIEW.length - 1), i = Math.min(VIEW.length - 2, Math.floor(u)), t = u - i, at = (k) => VIEW[clamp(k, 0, VIEW.length - 1)]; return at(i).map((_, j) => { const [a, b, c, d] = [at(i - 1)[j], at(i)[j], at(i + 1)[j], at(i + 2)[j]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }); };

export default {
  flow: true, live: true, still: 1.75,
  ask: "A film is a row of still pictures. Your brain adds the movement.",
  opening: { k: 0 },
  frame: [-400, -300, 800, 600], tall: [-250, -300, 500, 600],
  title: { set: { k: 0 }, frame: [-250, -295, 520, 470], tall: [-270, -300, 520, 620] },
  stops: [
    { stop: "The moving picture", say: "Each frame is a still, a little later than the one before. Show them quickly, one at a time, and she walks.", go: 0, set: { k: 1 }, frame: [-105, -120, 210, 240], tall: [-88, -120, 176, 250], at: "l" },
    { say: "A pin drops into a slotted wheel, gives it a quarter turn and leaves. The film jumps one frame, then stands still until the pin comes round again.", set: { k: 2 }, frame: [-215, -190, 400, 380], tall: [-200, -200, 360, 400], at: "r" },
    { stop: "The moving camera", say: "Roll the camera toward her and she grows in every frame. Far away she is small and alone. Up close, you are with her.", go: 1, set: { k: 3 }, frame: [-330, -330, 760, 700], tall: [-260, -330, 540, 700], at: "l" },
    { stop: "The cut", say: "She waits. A train leaves. Neither shot says she missed it. The cut does.", go: 2, set: { k: 4 }, frame: [-190, -210, 380, 420], tall: [-170, -220, 340, 440], at: "l" },
    { stop: "Light and tricks", say: "Everything in this frame was put there. The moon is a lamp, the town is painted on board, the train is a toy and the rain comes from a pipe.", go: 3, set: { k: 5 }, frame: [-460, -455, 1040, 800], tall: [-315, -470, 680, 900], at: "r" },
    { say: "Now put a lamp behind the film. The pictures run through upside down, and the lens turns them over onto the screen.", set: { k: 6 }, frame: [-560, -480, 1200, 960], tall: [-520, -460, 910, 960], at: "r" },
    { say: "Not one of these pictures moves. Your brain joins them into one walk.", size: "l", set: { k: 7 }, frame: [-490, -400, 980, 780], tall: [-400, -440, 800, 1000], at: "bl" },
  ],
  draw(g, s, env) {
    const { look, t, view } = env, k = s.k, [fx, fy, fz, turned, pitch] = spline(k), yaw = turned - (env.tall ? 10 * phase(k, 4.3, 5) * (1 - phase(k, 6.1, 7)) : 0), ca = Math.cos(rad(yaw)), sa = Math.sin(rad(yaw)), se = Math.sin(rad(pitch)), ce = Math.cos(rad(pitch));
    const w = space(g, { yaw, pitch, at: [-(fx * ca - fy * sa), (fx * sa + fy * ca) * se + fz * ce] }), tt = mod(t, 24), near = (a, b) => k > a && k < b;
    // how many frames have gone by. The film runs smoothly off the reel, stop and go through the gate
    const rate = k < 1 ? lerp(-1, 8, phase(k, 0.1, 0.9)) : lerp(8, 1, phase(k, 1.15, 1.9)) * (1 - phase(k, 2.1, 2.6)), T = tt * rate, moved = lerp(T, pull(T), phase(k, 0.2, 0.6));
    const T2 = tt * 8 * phase(k, 5.35, 5.95), moved2 = pull(T2), now = Math.round(moved2);
    const lit = (_, sf) => lerp(1, 0.25 + 0.75 * clamp(1.5 - Math.abs(sf - slotAt(X1, -905)) * 1.4), phase(k, 0.45, 0.9));

    // ---- the reel
    if (near(-1, 1.2)) { reel(w, look, { pack: PACK, angle: (moved * F) / PACK, layer: 0 }); ribbon(w, look, WAY, { from: 0, to: OFF_AT, moved, picture: (gg, j) => walk(gg, look, j), lit, layer: 2 }); w.done(); }
    // ---- gate, sprocket and star
    if (k < 3.7) {
      const q = w.p(G1); g.glow(q, 230, look.light, 0.34 * phase(k, 0.5, 0.95) * (1 - phase(k, 1.6, 2.4)));
      if (k < 2.9) ribbon(w, look, WAY, { from: OFF_AT, to: ZS_AT, moved, picture: (gg, j) => walk(gg, look, j), lit, layer: 0.9 });
      ribbon(w, look, WAY, { from: ZS_AT, to: FLOOR_AT, moved, picture: (gg, j) => walk(gg, look, j), lit: () => 0.55, layer: 0.9 });
      if (near(0.25, 2.9)) { intermittent(w, look, { at: [C1[0], 0, C1[1]], T, toward: 188 }); gate(w, look, { at: G1, layer: 1.2 }); } w.done(); g.glow(q, 105, look.light, 0.2 * phase(k, 0.5, 0.95) * (1 - phase(k, 1.6, 2.4)));
    }
    // ---- the track
    if (near(1.9, 5.4)) {
      const slide = phase(k, 3.62, 3.9), pushOff = phase(k, 3.4, 3.66), down = phase(k, 3.2, 3.42) * (1 - phase(k, 3.86, 4)), before = near(1.9, 3.66);
      const frameX = (slot) => WAY.at((slot + 0.5) * F).p[0];
      if (near(2.9, 5)) { splicer(w, look, { at: [CX, 0, FLOOR], part: "back" }); w.done(); }
      ribbon(w, look, WAY, { from: FLOOR_AT, to: CUT * F, moved, picture: (gg, j, slot) => closer(gg, look, j, frameX(slot)) });
      if (k < 3.7) ribbon(w, look, WAY, { from: CUT * F, to: (CUT + 16) * F, moved, shift: -330 * pushOff, alpha: 1 - pushOff ** 3, picture: (gg, j) => closer(gg, look, j, 2000) });
      if (k > 3.4) ribbon(w, look, WAY, { from: CUT * F, to: BACK * F, shift: 420 * (1 - slide), alpha: phase(k, 3.45, 3.6), picture: (gg, j) => leaving(gg, look, j - CUT) });
      w.done();
      const tape = phase(k, 3.82, 3.98); if (tape > 0) { const a = [CX - 40, FLOOR + 1], b = [CX + 40, FLOOR + 1], q = [[a[0], -70, a[1]], [b[0], -70, b[1]], [b[0], 70, b[1]], [a[0], 70, a[1]]].map(w.p); g.poly(q, { fill: alpha(look.plaster, 0.2 * tape), stroke: alpha(look.plaster, 0.75 * tape), width: 1 }).line([[CX, -70, FLOOR], [CX, 70, FLOOR]].map(w.p), { stroke: look.edge, width: 2 }); }
      if (near(2.9, 5)) { splicer(w, look, { at: [CX, 0, FLOOR], part: "front", down }); w.done(); }
      if (near(1.9, 4.4)) {
        const x = lerp(600, 960, phase(k, 2.2, 3.15)), foot = w.p([SHE, 0, FLOOR]);
        g.shadow(w.p([x, 0, FLOOR]), 150, 80, 0.55); const seat = dolly(w, look, { at: [x, 0, FLOOR], rolled: x }); camera(w, look, { at: [x, 0, FLOOR + seat[2]], crank: x * 2.4, reels: x * 0.8, layer: 1 }); w.done();
        g.shadow(foot, 74, 30, 0.6); person(g, look, { at: foot, h: 232, stand: 1 });
      }
    }
    // ---- the long drop, the last gate, and what stands in front of it
    if (k > 3.9) {
      const set = phase(k, 4.3, 4.92), gone = phase(k, 5.06, 5.6), beam = phase(k, 5.55, 5.9), dims = 1 - phase(k, 6.14, 6.42), aside = 1600 * phase(k, 6.26, 6.8), lands = 1500 * (1 - phase(k, 5.12, 5.7));
      const U = [0, 1, 0], V = [0, 0, -1], corner = (d, y, z) => [far(d), (y * 42 * d) / LENS, Z + (z * 30.5 * d) / LENS], four = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
      if (k > 5.12) { // the screen and its curtains are let down from the loft, and the rows of seats come up from below
        w.decal([far(DEPTH.sky), 0, Z + lands], U, V, () => theater(g, look, { w: (84 * DEPTH.sky) / LENS, on: beam, picture: () => home(g, look, now) })); w.done();
        const o = w.p([EYE_X, aside, Z]), a = beam * dims; if (a > 0) for (let i = 0; i < 9; i++) for (const e of [1, -1]) { const y0 = lerp(-1, 1, i / 9), y1 = lerp(-1, 1, (i + 1) / 9); g.poly([o, w.p(corner(DEPTH.sky, y0, e)), w.p(corner(DEPTH.sky, y1, e))], { fill: g.linear(o, w.p(corner(DEPTH.sky, 0, 0)), [[0, alpha(look.light, 0.5)], [0.3, alpha(look.light, 0.16)], [1, alpha(look.light, 0.03)]]), alpha: a * (0.35 + 0.65 * hash(i + now * 17, e + 3)), blend: "screen" }); }
        if (a > 0) for (let i = 0; i < 90; i++) { const d = 60 + 1150 * hash(i, 31), q = w.p(corner(d, hash(i, 32) * 2 - 1 + 0.02 * Math.sin(t + i), hash(i, 33) * 2 - 1 + 0.03 * Math.sin(t * 0.7 + i * 2))); g.circle(q, 0.9 + 1.6 * hash(i, 34), { fill: look.light, alpha: a * (0.2 + 0.5 * hash(i, 35)) }); }
        for (let r = 0; r < (env.tall ? 9 : 6); r++) w.decal([far(1060 - r * 90), 0, Z - 418 - r * 50 - 1000 * (1 - phase(k, 5.24 + r * 0.02, 5.72 + r * 0.02))], U, V, () => seats(g, look, { x: [-760, lerp(500, 800, phase(k, 6.1, 6.8))], rows: [[0, 74 + r * 8, r + 1]], lit: 0.25 + 0.75 * beam }));
        w.done();
      }
      if (set > 0 && gone < 1) scenery(g, w, look, { set, gone, t, corner, four });
      if (aside < 1599) { // the film, its gate and the lamp. In the end they roll off to the right
        if (k < 5.2) ribbon(w, look, WAY, { from: lerp(BACK * F, FOOT_AT, phase(k, 5, 5.2)), to: FOOT_AT, moved: moved2, picture: (gg, j) => gg.with({ scale: [-1, 1] }, () => home(gg, look, j - J2)), layer: 1 });
        ribbon(w, look, WAY, { from: FOOT_AT, to: lerp(FOOT_AT, WAY.length, phase(k, 4.14, 4.5)), moved: moved2, shift: aside, picture: (gg, j) => gg.with({ scale: [-1, 1] }, () => home(gg, look, j - J2)), layer: 1 });
        if (k > 4.16) { lens(w, look, { at: [G2[0] - 8, aside, Z], turn: [["z", 180]], k: 0.86, r: 50 }); gate(w, look, { at: [G2[0], aside, G2[2]], layer: 1.2 }); }
        w.done();
        if (k > 5.2) { const q = w.p([G2[0], aside, G2[2]]), away = 185 + 1300 * (1 - phase(k, 5.2, 5.7)), glass = lamp(w, look, { on: 0.25 + 0.75 * beam, at: [G2[0] + away, aside, Z - 1400], turn: [["z", 180]], h: 1400, tilt: 0, doors: 0.35 }), c = w.p(glass);
          g.glow(q, 150, look.light, 0.55 * beam); g.poly([w.p([glass[0], aside, Z + 34]), w.p([G2[0] + 12, aside, Z + 28]), w.p([G2[0] + 12, aside, Z - 28]), w.p([glass[0], aside, Z - 34])], { fill: look.light, alpha: 0.4 * beam, blend: "screen" }); w.done(); }
      }
    }
  },
};
const OFF_AT = WAY.near(306, -395), ZS_AT = WAY.near(X1, ZS), FLOOR_AT = WAY.near(540, FLOOR), FOOT_AT = WAY.near(X2 - 300, DOWN);

/** Everything that was put in front of the lens. Each thing comes in from its own side as set grows, and flies up out of the way as gone grows. */
function scenery(g, w, look, { set, gone, t, corner, four }) {
  const U = [0, 1, 0], V = [0, 0, -1], up = (i) => 1500 * smooth(part(gone, i * 0.06, 0.6 + i * 0.06)) - 0, come = (i) => 1 - smooth(part(set, i * 0.09, 0.5 + i * 0.09)), floor = Z - GROUND, wood = look.wood;
  const board = (d, i, draw, dy = 0, dz = 0) => { const c = come(i), a = 1 - c; if (smooth(a * 2) < 0.005) return; w.paint([far(d), 0, Z], () => { const v = far(d), o = w.p([v, dy * c, Z + dz * c + up(i)]), y = w.p([v, dy * c + 1, Z + dz * c + up(i)]), z = w.p([v, dy * c, Z + dz * c - 1 + up(i)]), px = g.px, m = [y[0] - o[0], y[1] - o[1], z[0] - o[0], z[1] - o[1]]; g.ctx.save(); g.ctx.globalAlpha *= smooth(a * 2); g.ctx.transform(...m, ...o); g.px = px / Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); draw(); g.ctx.restore(); g.px = px; }); };
  // the stage floor: its boards run straight away from the lens
  const low = floor - 900 * (1 - smooth(clamp(set * 1.8))) - 2100 * smooth(clamp(gone * 1.1)), q = (d, y) => w.p([far(d), y, low]), a = 1; g.poly([q(250, -520), q(250, 520), q(1330, 520), q(1330, -520)], { fill: g.linear(q(1330, 0), q(250, 0), [[0, shade(wood, -0.5)], [1, shade(wood, -0.18)]]), stroke: look.edge, width: 1.2, alpha: a }); g.line(range(21, (i) => [q(250, -480 + i * 48), q(1330, -480 + i * 48)]), { stroke: look.edge, width: 0.9, alpha: 0.6 * a });
  const legs = (xs, top) => { for (const x of xs) g.line([[x, top], [x, GROUND]], { stroke: shade(wood, -0.2), thick: 9, cap: "butt" }); };
  board(DEPTH.sky, 0, () => { SET.sky(g, look, { span: [-505, 505] }); g.line([[-505, -384], [505, -384]], { stroke: wood, thick: 14, cap: "butt" }).line([[[-505, -384], [-505, 101]], [[505, -384], [505, 101]]], { stroke: look.edge, width: 1.3 }); }, 0, 700);
  board(DEPTH.moon, 2, () => { g.line([[205, -158], [205, GROUND]], { stroke: look.edge, thick: 10 }).line([[205, -158], [205, GROUND]], { stroke: look.iron, thick: 7 }).poly([[165, GROUND], [205, GROUND - 40], [245, GROUND]], { stroke: look.iron, thick: 6 }); SET.moon(g, look, {}); g.circle([205, -158], 76, { stroke: look.brass, thick: 5 }); }, 0, 600);
  board(DEPTH.town, 1, () => { SET.town(g, look, { span: [-420, 420] }); g.rect(-420, GROUND - 2, 840, 9, { fill: wood, stroke: look.edge, width: 1 }); }, -900);
  board(DEPTH.train, 3, () => { legs([-300, -150, 0, 150, 300], GROUND - 22); g.rect(-330, GROUND - 26, 660, 9, { fill: wood, stroke: look.edge, width: 1 }); SET.train(g, look, { span: [-330, 330], at: trainAt(0), cars: 3 }); }, 900);
  board(DEPTH.post, 4, () => { SET.post(g, look, { span: [-200, 230] }); for (const x of [-118, 170]) g.rect(x - 24, GROUND - 8, 48, 9, { fill: wood, stroke: look.edge, width: 1 }); }, 0, 700);
  board(DEPTH.she, 5, () => { g.shadow([0, GROUND], 60, 12, 0.6); SET.she(g, look, { phase: 0 }); }, -500);
  board(DEPTH.rain, 6, () => { const y0 = -176; g.line(range(70, (i) => { const x = lerp(-190, 190, hash(i, 41)), y = lerp(y0 + 8, GROUND, mod(hash(i, 42) + t * 0.9, 1)), l = 12 + 10 * hash(i, 43); return [[x, y], [x - 1.6, Math.min(GROUND, y + l)]]; }), { stroke: look.plaster, width: 1, alpha: 0.5 }); g.line([[-215, y0], [215, y0]], { stroke: look.edge, thick: 13 }).line([[-215, y0], [215, y0]], { stroke: look.iron, thick: 10 }).line([[-215, y0 - 3], [215, y0 - 3]], { stroke: shade(look.iron, 0.4), thick: 2 }); for (const x of [-205, 205]) g.line([[x, y0], [x, GROUND]], { stroke: look.iron, thick: 6 }); for (let i = 0; i < 24; i++) g.circle([-190 + i * 16.5, y0 + 4], 1.6, { fill: look.edge }); }, 0, 600);
  const l = come(5); if (l < 1 && gone < 0.6) { w.done(); const from = lamp(w, look, { at: [far(330), -400 - 400 * l, floor + up(4)], turn: [["z", 107]], h: 210, tilt: 9, alpha: 1 - l }), a0 = w.p(from), top = w.p([far(DEPTH.she), 0, floor + 178]), low = w.p([far(DEPTH.she), 0, floor + 4]);
    const wide = w.p([from[0], from[1], from[2] + 30])[1] - a0[1]; g.poly([[a0[0], a0[1] + wide], [top[0], top[1]], [low[0], low[1]], [a0[0], a0[1] - wide]], { fill: g.linear(a0, P(top, low, 0.5), [[0, alpha(look.light, 0.42)], [1, alpha(look.light, 0.05)]]), alpha: (1 - l) * (1 - clamp(gone * 3)), blend: "screen" }); }
  w.done();
  // what the lens takes in
  const e = smooth(part(set, 0.55, 1)) * (1 - smooth(gone * 2)); if (e > 0) { const o = w.p([EYE_X, 0, Z]); for (const [y, z] of four) g.line([o, P(o, w.p(corner(DEPTH.sky, y, z)), e)], { stroke: look.light, width: 1.3, alpha: 0.85 }).line([o, P(o, w.p([G2[0], (-y * 42), Z - z * 30.5]), e)], { stroke: look.light, width: 1, alpha: 0.7 }); }
}
