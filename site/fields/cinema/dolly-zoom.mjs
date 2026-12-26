// A face in a long hall, seen through a real pinhole. The camera backs away and its lens zooms in to match, so her face holds still and the door behind her swells.
// From above, the reason: what the camera sees is a wedge, and the wedge always passes the same two marks beside her.
import { clamp, lerp, phase, range, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cameraTop, head, personTop, SET } from "./parts.mjs";

// ---- The hall, in centimeters. X is right of the lens, Y up from it, z behind her. The camera is D in front of her.
const WIDE = 80, NEAR = 60, FAR = 480, END = 900, X0 = -94, X1 = 146, MID = 26, FLOOR = -150, SPRING = 55, RISE = 85, HER = -15, DOOR = [-24, 76];
const PW = 1000, PH = 726, U = PW / WIDE, dist = (s, t) => NEAR * 2 ** clamp(s.back + s.breath * 0.75 * Math.sin(t * 0.55), 0, 3);
const mm = (D) => (24.9 * D) / WIDE; // the lens that keeps 80 cm across a 24.9 mm film picture
const VAULT = range(41, (i) => { const a = Math.PI * (1 - i / 40); return [MID + 120 * Math.cos(a), SPRING + RISE * Math.sin(a)]; }), SHAPE = [[X0, FLOOR], ...VAULT, [X1, FLOOR]];
const ARCH = [[DOOR[0], FLOOR], ...range(61, (i) => { const a = Math.PI * (1 - i / 60); return [MID + 50 * Math.cos(a), 20 + 46 * Math.sin(a)]; }), [DOOR[1], FLOOR]];

/** The picture: 1000 by 726 around 0,0. D is how far away the camera is, m is how big her face is next to the usual. */
function picture(g, look, D, m) {
  const F = m * U * D, at = (X, Y, z) => { const k = F / (D + z); return [X * k, -Y * k]; }, z0 = Math.max(-D + 22, -150), wall = mix(look.velvet, look.ground, 0.25), lit = mix(look.velvet, look.film, 0.5);
  g.rect(-PW / 2, -PH, PW, PH * 2, { fill: look.edge });
  // through the door: night, a town and the moon
  g.with({ clip: ARCH.map(([X, Y]) => at(X, Y, END)) }, () => {
    const k = F / (D + 2100); g.with({ at: at(MID, FLOOR + 60, 2100), scale: k * 2.1 }, () => SET.sky(g, look, { span: [-460, 340] }));
    g.with({ at: at(MID + 24, 20, 2100), scale: k * 1.15 }, () => SET.moon(g, look, { at: [0, 0], r: 62 }));
    g.with({ at: at(MID, FLOOR + 118, 1800), scale: (F / (D + 1800)) * 1.25 }, () => { SET.town(g, look, { span: [-260, 260], along: 700 }); g.rect(-600, 97, 1200, 400, { fill: g.linear([0, 97], [0, 170], [[0, mix(look.night, look.velvet, 0.5)], [1, shade(look.night, -0.5)]]) }); });
  });
  const face = (pts, fill, o) => g.poly(pts, { fill, stroke: fill, width: 0.6, ...o });
  // the end wall with its doorway, then the walls and the vault, one long face at a time
  g.poly([SHAPE.map(([X, Y]) => at(X, Y, END)), ARCH.map(([X, Y]) => at(X, Y, END))], { fill: mix(look.velvet, look.brass, 0.34), rule: "evenodd", stroke: look.edge, width: 1.2 });
  { const big = ARCH.map(([X, Y], i) => at(MID + (X - MID) * 1.16, i && i < ARCH.length - 1 ? 20 + (Y - 20) * 1.18 : Y, END)), hole = ARCH.map(([X, Y]) => at(X, Y, END)); g.poly([...big, ...[...hole].reverse()], { fill: g.linear(big[0], big.at(-1), [[0, shade(look.brass, 0.2)], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.2 }); }
  for (let i = 0; i < SHAPE.length - 1; i++) { const [a, b] = [SHAPE[i], SHAPE[i + 1]], n = i / (SHAPE.length - 2), tone = mix(wall, lit, i === 0 ? 0.1 : i === SHAPE.length - 2 ? 0.75 : 0.2 + 0.5 * n), P = [at(...a, z0), at(...b, z0), at(...b, END), at(...a, END)]; face(P, g.linear(at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0), at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, END), [[0, shade(tone, -0.3)], [1, shade(tone, 0.12)]])); }
  // a checkered floor, 60 cm to a tile
  const light = [], rows = [Math.ceil(z0 / 60), END / 60]; face([at(X0, FLOOR, z0), at(X1, FLOOR, z0), at(X1, FLOOR, END), at(X0, FLOOR, END)], shade(look.velvet, -0.62)); for (let j = rows[0]; j < rows[1]; j++) for (let i = 0; i < 4; i++) if ((i + j) & 1) { const x = X0 + i * 60, z = j * 60; light.push([at(x, FLOOR, z), at(x + 60, FLOOR, z), at(x + 60, FLOOR, z + 60), at(x, FLOOR, z + 60)]); }
  g.poly(light, { fill: g.linear(at(0, FLOOR, 60), at(0, FLOOR, END), [[0, mix(look.plaster, look.velvet, 0.38)], [1, mix(look.plaster, look.light, 0.2)]]) });
  face([at(DOOR[0], FLOOR, END), at(DOOR[1], FLOOR, END), at(DOOR[1] + 26, FLOOR, END - 330), at(DOOR[0] - 4, FLOOR, END - 330)], alpha(look.light, 0.2), { stroke: null });
  for (const X of [X0, X1]) g.line([at(X, -62, z0), at(X, -62, END)], { stroke: look.brass, width: 1.6, alpha: 0.8 });
  // ribs across the hall every meter and a half, each with a lamp
  const inner = SHAPE.map(([X, Y]) => [MID + (X - MID) * 0.925, Y > SPRING - 1 ? SPRING + (Y - SPRING) * 0.9 : Y]);
  for (let z = END - 30; z > z0; z -= 150) {
    const A = SHAPE.map(([X, Y]) => at(X, Y, z)), B = inner.map(([X, Y]) => at(X, Y, z)), C = inner.map(([X, Y]) => at(X, Y, z + 20)), half = Math.floor(B.length / 2) + 1;
    g.poly([...C, ...[...B].reverse()], { fill: shade(look.wood, -0.35), stroke: look.edge, width: 0.8 }).poly([...A, ...[...B].reverse()], { fill: g.linear([A[0][0], 0], [A.at(-1)[0], 0], [[0, shade(look.wood, -0.22)], [0.55, look.wood], [1, shade(look.wood, 0.26)]]), stroke: look.edge, width: 1.1 });
    const top = B[half - 1], lamp = at(MID, SPRING + RISE * 0.9 - 26, z), k = F / (D + z); if (Math.abs(lamp[1]) < PH / 2 + 90) { g.line([top, lamp], { stroke: look.edge, thick: 1.2 * k }).glow(lamp, 34 * k, look.light, 0.62).circle(lamp, 6.4 * k, { fill: g.radial(lamp, 6.4 * k, [[0, shade(look.light, 0.7)], [1, look.light]]), stroke: look.edge, width: 1 }); }
  }
}
/** Her head and shoulders, k page units to a centimeter. */
function she(g, look, k) {
  g.with({ at: [HER * k, 0], scale: k }, () => {
    const o = { stroke: look.edge, width: 1.6 }, coat = g.linear([-22, 0], [24, 0], [[0, shade(look.coat, 0.1)], [0.4, look.coat], [1, shade(look.coat, -0.42)]]);
    g.poly(through([[-7, -8], [-10.6, 2], [-10.4, 10.5], [-5, 13.4], [5, 13.4], [9.6, 10.6], [10, 2], [7, -8]], 6), { fill: shade(look.edge, 0.04), ...o });
    g.poly(through([[-7, 16], [-15, 19.4], [-21.6, 24], [-24.4, 34], [-26, 60], [-26, 140], [26, 140], [26, 60], [24, 34], [21, 24], [14.4, 19.2], [7, 16]], 6), { fill: coat, ...o });
    head(g, look, { size: 25, yaw: 12, lamps: [{ yaw: -40, pitch: 12, power: 0.92 }, { yaw: 140, pitch: 16, power: 0.4 }], fill: 0.42, fillColor: mix(look.velvet, look.night, 0.45), lines: 0.045, eyes: 1, color: mix(look.plaster, look.film, 0.14) });
    const lip = [[-1.5, 6.1], [0.7, 5.3], [1.7, 5.55], [2.7, 5.2], [4.7, 5.9], [2, 7.3]]; g.poly(through(lip, 5, true), { fill: shade(look.coat, -0.12) }).line(through([[-1.4, 6.1], [0.9, 6.2], [1.9, 6.1], [2.9, 6.15], [4.6, 5.9]], 5), { stroke: shade(look.coat, -0.65), width: 1.2 });
    for (const p of [[[-5.9, -1.9], [-3.6, -3.05], [-1.1, -2.95]], [[3.8, -2.95], [5.9, -3.1], [7.8, -2.1]]]) g.line(through(p, 6), { stroke: look.edge, thick: 0.36 });
    g.poly(through([[-5.4, -13.2], [-1, -14.35], [2.6, -14.3], [6.8, -12.9], [4, -8.8], [-2.6, -8.8]], 6, true), { fill: look.edge });
    const hair = { fill: look.edge, ...o }; // a short bob, over the ears
    g.poly(through([[1.4, -14.3], [-5.2, -13.3], [-9.8, -7.8], [-10.6, 1], [-10.5, 8.4], [-7.8, 9.6], [-7.2, 3], [-6.8, -3], [-3.4, -7.4], [1.6, -9]], 6, true), hair).poly(through([[0.6, -14.3], [6.7, -13], [10, -7.4], [10.4, 1], [10.2, 8.2], [8, 9.4], [8, 2], [7.6, -3.4], [5, -7.6], [0.8, -9]], 6, true), hair).line(through([[-8.4, -5.4], [-9.3, 0], [-9.1, 6]], 6), { stroke: mix(look.edge, look.iron, 0.6), width: 1.6, alpha: 0.8 });
    g.poly(through([[-9.4, 15.4], [-4, 17.4], [1, 18], [6, 17], [9.8, 14.8], [11.4, 18.4], [8, 22.4], [1, 24.4], [-6, 23.4], [-11.4, 19.6]], 6, true), { fill: g.linear([-11, 0], [11, 0], [[0, shade(look.brass, 0.3)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), ...o }).line([through([[-9.6, 18.4], [-2, 21], [8.8, 18]], 6), through([[-6, 22], [1, 22.6], [7, 20.8]], 6)], { stroke: shade(look.brass, -0.55), width: 1.1 });
    g.line([[1, 24.4], [0, 140]], { stroke: shade(look.coat, -0.6), width: 1.4 });
  });
}
// a phone gets a taller picture through the same lens, so the plan hangs lower
const LOW = (tall) => (tall ? 560 : PH / 2), HIGH = (tall) => (tall ? -400 : -PH / 2);

// ---- The plan from above, under the picture. She stands at PX. The camera looks right.
const Q = 0.75, PX = -135, PY = 500, top = (z, X) => [PX + z * Q, PY + X * Q], OPEN = -570;
/** Where the plan lies. A desktop has it across the page, and it moves up under the picture when the two are compared. A phone stands it upright, door at the top, and swings it down flat under the picture. */
const lay = (tall, k) => (tall ? { at: [lerp(0, -80, k), lerp(1290, 682, k)], rot: (-Math.PI / 2) * (1 - k), scale: lerp(1, 0.62, k) } : { at: [PX, PY + 125 * (1 - k)], rot: 0, scale: 1 });
const onPage = (p, { at, rot, scale }) => { const q = turn([(p[0] - PX) * scale, (p[1] - PY) * scale], rot); return [at[0] + q[0], at[1] + q[1]]; };
function plan(g, look, D, s, env) {
  const box = [top(OPEN, X0), top(END, X0), top(END, X1), top(OPEN, X1)], tiles = [], half = (z) => (WIDE / 2) * ((D + z) / D);
  g.poly(box, { fill: mix(look.ground, look.velvet, 0.5) }); for (let j = OPEN / 60 - 0.5; j < 15; j++) for (let i = 0; i < 4; i++) if ((i + Math.round(j + 20)) & 1) { const z = Math.round(j) * 60, x = X0 + i * 60; if (z >= OPEN && z + 60 <= END) tiles.push([top(z, x), top(z + 60, x), top(z + 60, x + 60), top(z, x + 60)]); }
  g.poly(tiles, { fill: mix(look.velvet, look.film, 0.42) });
  // what the camera sees
  const edge = (k) => [top(-D, 0), top(END, k * half(END))];
  g.with({ clip: box }, () => { g.poly([top(-D, 0), top(END, -half(END)), top(END, half(END))], { fill: g.linear(top(-D, 0), top(END, 0), [[0, alpha(look.light, 0.66)], [1, alpha(look.light, 0.4)]]) }); g.line([edge(-1), edge(1)], { stroke: shade(look.light, 0.3), width: 2 }); });
  // walls, cut through, with a rib every meter and a half
  const W = 15, wall = (pts) => { g.poly(pts, { fill: look.plaster, stroke: look.edge, width: 1.2 }); };
  wall([top(OPEN, X0 - W), top(END + W, X0 - W), top(END + W, DOOR[0]), top(END, DOOR[0]), top(END, X0), top(OPEN, X0)]); wall([top(OPEN, X1), top(END, X1), top(END, DOOR[1]), top(END + W, DOOR[1]), top(END + W, X1 + W), top(OPEN, X1 + W)]);
  for (let z = END - 30; z > OPEN; z -= 150) for (const [x, k] of [[X0, 1], [X1, -1]]) g.poly([top(z, x), top(z + 20, x), top(z + 20, x + 9 * k), top(z, x + 9 * k)], { fill: look.wood, stroke: look.edge, width: 1 });
  // the part of the end wall that fills the picture
  if (s.slice > 0) { const a = Math.max(X0, -half(END)), b = Math.min(X1, half(END)); g.line([top(END - 5, a), top(END - 5, b)], { stroke: look.edge, thick: 13, cap: "butt", alpha: s.slice }).line([top(END - 5, a), top(END - 5, b)], { stroke: look.light, thick: 9, cap: "butt", alpha: s.slice }); }
  // rails, the two marks of red tape, and her between them
  for (const x of [-15, 15]) g.line([top(OPEN + 10, x), top(-38, x)], { stroke: look.edge, thick: 4.4, cap: "butt" }).line([top(OPEN + 10, x), top(-38, x)], { stroke: look.iron, thick: 2.6, cap: "butt" });
  for (const k of [-1, 1]) { const p = top(0, (k * WIDE) / 2); g.with({ at: p, scale: [1, k] }, () => g.rect(-8, 0, 16, 4.6, { fill: look.coat, stroke: look.edge, width: 1 }).rect(-2.3, 4.6, 4.6, 11, { fill: look.coat, stroke: look.edge, width: 1 })); }
  g.line([top(0, -WIDE / 2), top(0, WIDE / 2)], { stroke: look.coat, width: 1.6, dash: [5, 5] });
  personTop(g, look, { at: top(0, HER), r: 13, rot: Math.PI, hat: mix(look.edge, look.night, 0.3) });
  const c = top(-D, 0); g.shadow([c[0] - 30, c[1] + 6], 44, 26, 0.6).rect(c[0] - 62, c[1] - 21, 62, 42, { r: 4, fill: look.wood, stroke: look.edge, width: 1.2 }); cameraTop(g, look, { at: [c[0] + 2, c[1]], l: 56 });
}
/** The length of the lens, beside the camera. Upright on a phone it stands to the right of the wall. */
function lensName(g, look, D, s, env, L, dy) {
  const c = top(-D, 0), text = `${Math.round(mm(D))} mm`, flat = env.tall ? clamp(s.slice * 10 - 9) : 1, p = onPage([c[0] - 62, PY + (X0 - 15) * Q], L);
  if (flat > 0) g.label(`${text} lens`, [Math.max(p[0], env.view[0] + 20 * g.px), p[1] + dy - (env.tall ? 9 * g.px : Math.min(14 * g.px, 19))], { anchor: "start", size: env.tall ? 14 : clamp(30 / g.px, 12, 17), color: look.light, alpha: flat });
  if (flat < 1) { const q = onPage([c[0] - 20, PY + (X1 + 15) * Q], L); g.label(`${text}\nlens`, [q[0] + 9 * g.px, q[1] + dy], { anchor: "start", size: 15, color: look.light, alpha: clamp(1 - s.slice * 4) }); }
}
const PIC = [-500, -363, 1000, 726], ALL = [-585, -375, 1140, 1010], BOTH = [-362, -410, 724, 1180];

export default {
  ask: "How can the hall behind her grow while her face stays the same size?",
  live: true, still: 0.4,
  opening: { back: 0.9, breath: 0, face: 1, plan: 0, slice: 0 },
  frame: PIC, tall: [-380, -400, 720, 960],
  title: { set: { breath: 1 }, room: [0.455, -0.03, 1.22, 1.03], tall: [-380, -400, 720, 960] },
  beats: [
    { say: "Start with a zoom. The lens makes the whole picture bigger, so her face and the door behind her grow together.", at: "l", set: { face: 1.7 }, frame: PIC, tall: [-440, -400, 760, 960] },
    { say: "Now zoom back out and roll the camera away from her. Her face shrinks fast. The door was far away to begin with, so it hardly changes.", at: "r", set: { back: 1.9, face: 0.5 }, frame: PIC, tall: [-370, -400, 720, 960] },
    { say: "Do both at once. Start up close with a wide lens, then roll back and zoom in to match.", at: "l", room: [0.345, -0.01, 1.12, 1.01], set: { back: 0 }, tall: [-360, -400, 710, 960] },
    { say: "Her face holds still.", size: "l", at: "l", room: [0.345, -0.01, 1.12, 1.01], set: { back: 3 } },
    { say: "Look down from above. The camera sees a wedge of the hall. Up close, with a wide lens, the wedge opens wide behind her.", at: "bl", set: { back: 0, plan: 1 }, frame: [-255, 520, 460, 262], tall: [-130, 950, 300, 480] },
    { say: "Farther back, with a long lens, the wedge is long and thin. It still passes the same two marks beside her, so she keeps her size.", at: "bl", set: { back: 3, plan: 1 }, frame: [-580, 508, 760, 256], tall: [-216, 950, 470, 790] },
    { say: "Behind her, the thin wedge takes in only a small piece of the hall. That piece has to fill the whole picture, so the door looks huge.", at: "l", set: { back: 3, plan: 1, slice: 1 }, frame: ALL, tall: BOTH },
  ],
  play: { say: "Roll the camera along the rails. Find the spot where the moon is as big as her face.", at: "r", set: { back: 1.2, plan: 1, slice: 1 }, frame: ALL, tall: BOTH },
  handles: [{ key: "back", min: 0, max: 3, label: "How far back the camera is", value: (s) => `${(dist(s, 0) / 100).toFixed(1)} meters from her, with a ${Math.round(mm(dist(s, 0)))} millimeter lens`, from: 8, at: (s, env) => { const p = top(-dist(s, 0), 0); return onPage([p[0] - 34, p[1]], lay(env?.tall, s.slice)); } }],
  thumb: 0, strip: [3, 4, 5, 7],
  draw(g, s, env) {
    const { look } = env, D = dist(s, env.t);
    const y0 = HIGH(env.tall), y1 = LOW(env.tall), box = [[-PW / 2, y0], [PW / 2, y0], [PW / 2, y1], [-PW / 2, y1]];
    g.rect(-PW / 2 - 16, y0 - 16, PW + 32, y1 - y0 + 32, { r: 14, fill: look.edge });
    g.with({ clip: box }, () => { picture(g, look, D, s.face); she(g, look, U * s.face); });
    g.rect(-PW / 2, y0, PW, y1 - y0, { stroke: mix(look.edge, look.brass, 0.7), width: 1.2 });
    if (s.plan > 0) { const L = lay(env.tall, s.slice), dy = 900 * (1 - phase(s.plan, 0, 0.55)); g.with({ at: [L.at[0], L.at[1] + dy], rot: L.rot, scale: L.scale }, () => g.with({ at: [-PX, -PY] }, () => plan(g, look, D, s, env))); lensName(g, look, D, s, env, L, dy); }
  },
  notes: {
    answer: "The camera rolls back while its lens zooms in to match. At her distance the two cancel, so her face keeps its size. Far behind her they don't. The long lens sees only a narrow piece of the hall's far end and fills the whole picture with it, so the door swells. Filmmakers call this a dolly zoom.",
    meet: [
      ["Vertigo, 1958", "Irmin Roberts, a cameraman at Paramount, worked out the move for Alfred Hitchcock's film. The stairwell was a small model laid on its side."],
      ["Jaws, 1975", "On the beach, the police chief sees the shark strike. His face stays put while the beach behind him shifts. Many people still call the move the Jaws shot."],
      ["Portraits", "A phone held close makes a nose look big and ears look small. Step back and zoom in, and the same face looks flatter and calmer."],
    ],
    number: ["8×", "On this page the camera rolls eight times farther back, from 60 centimeters to almost 5 meters, so the lens has to be eight times longer."],
    wrong: ["The zoom lens squeezes the distance.", "Only the camera's position changes how big near things look next to far ones. The zoom cuts out a piece of that view and enlarges it."],
    about: { name: "Dolly zoom", wiki: "https://en.wikipedia.org/wiki/Dolly_zoom" }, see: ["photography/perspective-compression", "photography/focal-length", "perception/ponzo-illusion", "cinema/pan-and-dolly"],
  },
};
