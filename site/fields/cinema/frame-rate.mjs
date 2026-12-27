import { clamp, hash, lerp, mod, part, phase, range, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { SET, STRIP, person, pull, strip } from "./parts.mjs";

// Units: she is 140 tall and her feet are on y = 0. Two lamps stand 200 apart, and she runs that in one second (about 2.4 m).
// The same scene is one picture on a strip of film drawn at 5 times the scale used in parts.mjs, so 20 units are 1 mm of film.
const LAMP = 100, PACE = 2 * LAMP, STRIDE = 96, K = 5, MID = -87.5, PIC = [-210, MID - 152.5, 210, MID + 152.5], F = STRIP.frame * K, OFF = -STRIP.mid * K;
const FILM = 24, PRINT = 60, SLIT = 905, TRACK = OFF + STRIP.sound * K; // where sound is read, and the length of one wave of it on the film
const CAN = { r: 2560, h: 800, floor: 6300, eight: -3500, sixteen: 3500 }; // a 1,000 foot can: 256 mm across and 40 mm tall
const still = (n, fps) => -LAMP + (PACE * n) / fps;

export default {
  ask: "Why do movies run at twenty-four frames a second?",
  live: true, still: 26.705,
  opening: { fps: 8, scene: 1, run: 0, wob: 0, cans: 0 },
  frame: [-168, -246, 336, 262], tall: [-108, -262, 216, 300],
  title: { set: {}, flood: "edge", room: [0, 0, 1, 1], frame: [-352, -256, 572, 357], tall: [-108, -262, 216, 300] },
  beats: [
    { say: "She runs from one lamp to the next in one second. Show six stills of that second, one after another, and she jumps from place to place.", flood: "edge", set: { fps: 6 }, frame: [-168, -246, 336, 262], tall: [-108, -262, 216, 300] },
    { say: "Twelve stills, and each jump is half as long. Now she moves, but she runs fast, so she moves in jerks.", flood: "edge", set: { fps: 12 }, frame: [-140, -244, 270, 262], tall: [-108, -262, 216, 300] },
    { say: "At twenty-four the jumps are small enough, and she runs smoothly.", size: "l", flood: "edge", room: [0, 0, 1, 1], set: { fps: 24 }, frame: [-255, -250, 510, 319], tall: [-92, -272, 184, 292] },
    { say: "Every still gets its own frame on the film, and stops in the light for a moment. One second takes 46 centimeters of film, as far as from an adult's elbow to the fingertips.", at: "r", set: { fps: 24, scene: 0 }, frame: [-470, -500, 900, 830], tall: [-440, -640, 830, 1100] },
    { say: "Silent films were cranked by hand, and few people noticed if the speed drifted. Then sound caught on, some of it on records and some printed down the edge of the film. When the speed changed, every voice wobbled.", at: "tl", set: { fps: 24, scene: 0, run: 1, wob: 1 }, frame: [-860, SLIT - 170, 900, 350], tall: [-560, SLIT - 330, 560, 620] },
    { say: "Sound needed one fixed speed. Theaters were already running films at anything from about 21 to more than 28 frames a second. The makers of sound settled on 24.", at: "tl", set: { fps: 24, scene: 0, run: 1 } },
    { say: "Going faster costs film. Ninety minutes at 24 frames a second fill eight cans. At 48 they fill sixteen.", at: "tl", room: [0, 0, 1, 1], set: { fps: 24, scene: 0, run: 1, cans: 1 }, frame: [-6200, -7900, 12400, 15400], tall: [-6200, -8600, 12400, 17000] },
    { say: "Twenty-four stills are enough for your brain to see her run. One fixed speed keeps every voice steady, and going any faster costs more film.", flood: "edge", set: { fps: 24 }, frame: [-168, -246, 336, 262], tall: [-108, -262, 216, 300] },
  ],
  play: { say: "Drag the second still away from the first. Find the number where she stops running and starts to jump.", flood: "edge", set: { fps: 12 } },
  choices: true, buttons: [6, 12, 24, 48].map((n) => ({ name: `r${n}`, label: `${n} a second`, from: 9, lasts: 1, set: { fps: n } })),
  handles: [{ key: "fps", min: 5, max: 48, label: "Stills in one second", value: (s) => `${Math.round(s.fps)} stills a second`, from: 9, at: (s) => [still(1, s.fps), -92], drag: (p) => PACE / Math.max(1, p[0] + LAMP) }],
  draw(g, s, env) {
    const { look, t, view: v, tall } = env, wide = v[2] - v[0], high = v[3] - v[1];
    const zoom = 1 - phase(Math.sqrt(wide * high), 620, 1040), open = s.scene * zoom; // the picture fills the page, then closes to its own window
    film(g, look, s, env); const grow = lerp(1, 3, open); // as the camera pulls back, the metal window closes in around the picture
    if (s.cans > 0) cans(g, look, s.cans);
    if (open > 0.001) {
      const box = [-218 * grow, MID - 160 * grow, 218 * grow, MID + 160 * grow].map((q, i) => (i < 2 ? Math.max(q, v[i] - 4) : Math.min(q, v[i] + 4)));
      const L = tall ? 160 : 360, run = mod(t * PACE + L, tall ? 320 : 680) - L, // out of sight at both ends
        n = Math.floor(((run + LAMP) * s.fps) / PACE + 1e-6), now = still(n, s.fps);
      g.with({ clip: corners(box) }, () => g.with({ alpha: clamp(open * 4) }, () => {
        backdrop(g, look, box); posts(g, look, box, Math.round(s.fps));
        const spread = clamp(open * 2 - 1);
        if (spread > 0) for (let k = 0; k < s.fps - 0.02; k++) { if (k === n) continue; const x = still(k, s.fps), age = (now - x) / PACE, dim = age > 0 ? Math.min(0.74, 0.3 + 0.62 * age) : Math.min(0.84, 0.52 - 0.5 * age); g.with({ alpha: clamp(spread * (s.fps + 1) - k) * clamp(s.fps - k) }, () => she(g, misty(look, dim), x)); }
        g.shadow([now + 4, 1], 30, 4, 0.5); she(g, look, now);
      }));
    }
    if (v[1] < 300 && 214 * grow < Math.max(-v[0], v[2]) + 60 || 156 * grow < Math.max(MID - v[1], v[3] - MID) + 60) g.with({ at: [0, MID * (1 - grow)], scale: grow }, () => window2(g, look));
  },
  notes: {
    answer: "Twenty-four stills a second are enough for the eye to see smooth movement instead of separate pictures. When sound films caught on, from 1926, projectors needed one fixed speed, and 24 was close to what theaters already used. Going faster would have used more film, and film was expensive.",
    meet: [["Silent comedies", "Early films were shot at anything from 16 to 24 frames a second. Shown at a modern 24, the slow ones look hurried. Many comedies were also cranked slowly on purpose, so that people would scurry."], ["The Hobbit", "The 2012 film was shot at 48 frames a second. Some viewers loved the clear picture. Others said it looked like television."], ["Flicker", "A film projector usually shows each frame twice, with a flash of dark between. That makes 48 flashes a second from 24 pictures, so the screen flickers less."], ["Games", "A game draws each picture as you play. Many run at 60 a second, because your hands feel the wait between one picture and the next."]],
    number: ["456 mm", "The film that runs through a film projector in one second. A ninety-minute movie is about two and a half kilometers long. Most theaters now play a digital file instead."],
    wrong: ["The eye can't see more than 24 frames a second.", "It can. Most people notice that 48 or 60 looks smoother. Twenty-four was a compromise between the eye, the sound and the price of film."],
    about: { name: "Frame rate", wiki: "https://en.wikipedia.org/wiki/Frame_rate" }, see: ["perception/apparent-motion", "design/frame-rate", "design/zoetrope"],
  },
};
const corners = ([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]];
const she = (g, look, x) => person(g, look, { at: [x, 0], h: 140, phase: mod(x / STRIDE + 0.12, 1) });
const fog = new Map();
/** The same colors seen through the night, for the stills that are not in the light now. */
function misty(look, k) { const q = Math.round(k * 40) / 40; if (!fog.has(q)) { const to = shade(look.night, -0.3), m = {}; for (const c of ["coat", "plaster", "film", "brass", "wood", "night"]) m[c] = mix(look[c], to, q); fog.set(q, { ...look, ...m, edge: mix(look.edge, to, q * 0.62) }); } return fog.get(q); }

/** Night sky, moon, town and wet boards, filling the box. */
function backdrop(g, look, [x0, y0, x1, y1]) {
  const H = -36, w = x1 - x0;
  g.rect(x0, y0, w, H - y0 + 1, { fill: g.linear([0, -330], [0, H], [[0, shade(look.night, -0.46)], [0.5, look.night], [0.84, mix(look.night, look.light, 0.36)], [1, mix(look.coat, look.light, 0.5)]]) });
  if (g.px < 1.4) for (let i = 0; i < 90; i++) { const q = [-420 + 840 * hash(i, 11), -620 + 500 * hash(i, 12)]; if (q[1] > y0) g.circle(q, 0.5 + 0.8 * hash(i, 13), { fill: look.plaster, alpha: 0.3 + 0.5 * hash(i, 14) }); }
  SET.moon(g, look, { at: [44, -150], r: 50 });
  const c = 0.44; g.with({ at: [0, H - 97 * c], scale: c }, () => SET.town(g, look, { span: [Math.min(-1000, x0 / c - 200), Math.max(1000, x1 / c + 60)], along: 260 }));
  g.rect(x0, H, w, y1 - H, { fill: g.linear([0, H], [0, 70], [[0, mix(look.night, look.velvet, 0.55)], [0.3, shade(mix(look.night, look.velvet, 0.4), -0.34)], [1, shade(look.night, -0.6)]]) });
  if (g.px < 1.4) { g.line(range(61, (i) => { const x = (i - 30) * 24; return [[x, H], [x * 7, H + 260]]; }), { stroke: look.edge, width: 0.8, alpha: 0.45 }); for (const x of [-LAMP, LAMP]) g.ellipse([x, -4], 46, 8, { fill: look.light, alpha: 0.13 }).ellipse([x, -4], 26, 4.5, { fill: look.light, alpha: 0.16 }); }
}
/** The two lamps, one second apart, and the sign that hangs between them. */
function posts(g, look, box, n) {
  const c = shade(look.iron, -0.55), top = -236;
  for (const x of [-LAMP, LAMP]) { g.poly([[x - 7, -4], [x - 3.4, -24], [x - 2.2, top + 26], [x + 2.2, top + 26], [x + 3.4, -24], [x + 7, -4]], { fill: c, stroke: look.edge, width: 1 }); g.glow([x, top + 14], 74, look.light, 0.6); g.poly([[x - 6.5, top + 26], [x + 6.5, top + 26], [x + 10, top + 4], [x - 10, top + 4]], { fill: shade(look.light, 0.3), stroke: look.edge, width: 1 }).line([[x, top + 4], [x, top + 26]], { stroke: c, width: 1.2 }).poly([[x - 13, top + 4], [x + 13, top + 4], [x, top - 7]], { fill: c, stroke: look.edge, width: 1 }); }
  const wire = (x) => top + 1 + 5 * (1 - (x / LAMP) ** 2); g.line(range(21, (i) => { const x = -LAMP + 10 * i; return [x, wire(x)]; }), { stroke: look.edge, thick: 0.9 });
  for (const x of [-24, 24]) g.line([[x, wire(x)], [x, top + 10]], { stroke: look.edge, thick: 0.8 });
  g.rect(-36, top + 9, 72, 25, { r: 2.5, fill: look.edge }).rect(-34.5, top + 10.5, 69, 22, { r: 1.6, fill: g.linear([-34, 0], [34, 20], [[0, shade(look.plaster, 0.25)], [1, shade(look.plaster, -0.12)]]) });
  if (g.px < 1.4) { g.type(String(n), [-19, top + 22], 19, { anchor: "middle", fill: look.edge, weight: 600 }).type("stills in", [11, top + 17.6], 7.4, { anchor: "middle", fill: look.edge }).type("one second", [11, top + 25.6], 7.4, { anchor: "middle", fill: look.edge }); }
}
/** The strip, its window, and the place where the sound is read. The film loops after one second, 24 frames. */
function film(g, look, s, env) {
  const { t, view: v } = env, w = TAU / 1.9, M = (q) => 130 * q + s.wob * 130 * 0.62 * (Math.sin(w * q) / w), jump = pull(mod(t * 0.9, FILM)), run = lerp(jump, mod(M(t) / F, FILM), s.run), moved = lerp(run, Math.round(run), phase(s.scene, 0, 0.12)); // the film comes to rest on a frame before the picture opens
  const top = MID - F / 2, from = Math.max(-40, Math.floor((v[1] - top) / F) - 1), to = Math.min(60, Math.ceil((v[3] - top) / F) + 1);
  const picture = (q, j) => { const x = still(mod(j, FILM), FILM); if (q.px > 2) return tiny(q, look, x / K); q.with({ scale: 1 / K, at: [0, -MID / K] }, () => { const b = [PIC[0] - 4, PIC[1] - 4, PIC[2] + 4, PIC[3] + 4]; backdrop(q, look, b); posts(q, look, b, FILM); she(q, look, x); }); };
  g.with({ at: [OFF, top], scale: K }, () => strip2(g, look, { from, to, moved, picture }));
  // the sound, a steady tone printed as light and dark
  const a = Math.max(v[1], top + from * F), b = Math.min(v[3], top + to * F), wave = (y) => 0.5 + 0.46 * Math.sin((TAU * (y + moved * F)) / PRINT), n = Math.min(900, Math.ceil((b - a) / 4)), ys = range(n + 1, (i) => a + ((b - a) * i) / n);
  if (g.px < 9) g.rect(TRACK - 27, a, 54, b - a, { fill: mix(look.film, look.edge, 0.74), alpha: clamp((9 - g.px) / 4) }).poly([...ys.map((y) => [TRACK - 3 - 21 * wave(y), y]), ...ys.reverse().map((y) => [TRACK + 3 + 21 * wave(y), y])], { fill: look.light, alpha: clamp((9 - g.px) / 4) });
  const wide = v[2] - v[0], near = s.run * (1 - phase(wide, 1900, 4600)); if (v[3] > SLIT - 200 && near > 0.01) reader(g, look, v, (d) => Math.sin((TAU * (SLIT + M(t - d / 130))) / PRINT), near);
}
const strip2 = (g, look, o) => strip(g, look, { ...o, at: [0, 0], sound: false });
const tiny = (g, look, x) => { g.rect(-42, -31, 84, 62, { fill: look.night }).rect(-42, 10, 84, 22, { fill: shade(look.night, -0.5) }).circle([9, -12], 10, { fill: look.light }); g.poly([[x - 4, 14], [x + 4, 14], [x + 2, -6], [x - 2, -6]], { fill: look.coat }).wedge([x + 2, -12], 9, -Math.PI, 0, { fill: look.plaster }); };
/** The window that holds one frame flat, seen straight on. */
function window2(g, look) {
  const cut = (x, y, c) => [[-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c]].map((q) => [q[0], q[1] + MID]), outer = cut(440, 262, 44), hole = cut(214, 156, 22), c = look.iron;
  g.poly([outer.map((q) => [q[0] + 12, q[1] + 26]), hole], { fill: look.shadow, rule: "evenodd", alpha: 0.5 });
  g.poly([outer.map((q) => [q[0] + 5, q[1] + 11]), hole], { fill: shade(c, -0.5), stroke: look.edge, width: 1.3, rule: "evenodd" });
  g.poly([outer, hole], { fill: g.linear([-440, MID - 262], [440, MID + 262], [[0, shade(c, 0.32)], [0.4, c], [1, shade(c, -0.26)]]), stroke: look.edge, width: 1.5, rule: "evenodd" });
  g.poly(cut(418, 240, 36), { stroke: shade(c, 0.5), width: 1, alpha: 0.6 });
  g.poly([cut(246, 188, 36), hole], { fill: g.linear([-246, MID - 188], [246, MID + 188], [[0, shade(look.brass, 0.4)], [0.45, look.brass], [1, shade(look.brass, -0.35)]]), stroke: look.edge, width: 1.2, rule: "evenodd" }).poly(cut(230, 172, 29), { stroke: shade(look.brass, -0.4), width: 0.9 });
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = [x * 374, MID + y * 196], u = [18 * Math.cos(x + y * 2), 18 * Math.sin(x + y * 2)]; g.circle([q[0] + 2, q[1] + 4], 29, { fill: look.shadow, alpha: 0.5 }).circle(q, 27, { fill: g.linear([q[0] - 20, q[1] - 20], [q[0] + 20, q[1] + 20], [[0, shade(look.brass, 0.45)], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.2 }).line([[q[0] - u[0], q[1] - u[1]], [q[0] + u[0], q[1] + u[1]]], { stroke: look.edge, thick: 6 }); }
}
/** A thin line of light shines through the printed sound. What comes out, on the left, is what you hear. d is the distance the sound has come. */
function reader(g, look, v, heard, a) {
  const x = TRACK, y = SLIT, c = look.iron, end = x - 104;
  const pts = []; for (let q = end; q > Math.max(v[0] - 20, end - 1500); q -= 3) { const d = end - q; pts.push([q, y - 62 * phase(d, 0, 40) * heard(d)]); }
  if (pts.length > 1) g.with({ alpha: a }, () => g.line(pts, { stroke: look.edge, thick: 15, join: "round" }).line(pts, { stroke: look.coat, thick: 10, join: "round" }).line(pts.map((q) => [q[0] - 1, q[1] - 2]), { stroke: shade(look.coat, 0.5), thick: 2, join: "round", alpha: 0.7 }));
  const plate = [[x - 84, y - 92], [x + 62, y - 92], [x + 78, y - 76], [x + 78, y + 76], [x + 62, y + 92], [x - 84, y + 92], [x - 100, y + 76], [x - 100, y - 76]], hole = [[x - 32, y - 46], [x + 32, y - 46], [x + 32, y + 46], [x - 32, y + 46]];
  g.with({ alpha: a }, () => {
  g.poly([plate.map((q) => [q[0] + 5, q[1] + 9]), hole], { fill: shade(c, -0.6), rule: "evenodd", stroke: look.edge, width: 1.2 }).poly([plate, hole], { fill: g.linear([x - 100, y - 92], [x + 78, y + 92], [[0, shade(c, 0.34)], [0.45, c], [1, shade(c, -0.24)]]), rule: "evenodd", stroke: look.edge, width: 1.4 });
  g.poly(hole, { stroke: look.brass, thick: 7 }).poly(hole, { fill: look.edge, alpha: 0.35 });
  g.glow([x, y], 60, look.light, 0.6).rect(x - 31, y - 3.5, 62, 7, { fill: shade(look.light, 0.75) });
  g.rect(x - 116, y - 20, 34, 40, { r: 5, fill: g.linear([0, y - 20], [0, y + 20], [[0, shade(look.brass, 0.4)], [0.5, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.2 });
  for (const sy of [-72, 72]) g.circle([x + 58, y + sy], 8, { fill: look.brass, stroke: look.edge, width: 1 }).circle([x - 80, y + sy], 8, { fill: look.brass, stroke: look.edge, width: 1 });
  });
}
/** Two stacks of film cans at the true size of the strip beside them. They drop in one by one, the lowest first, and u says how far that has come. */
function cans(g, look, u) {
  const fall = (i) => 21000 * (1 - part(u, 0.36 + i * 0.027, 0.595 + i * 0.027) ** 2);
  for (const [x, n, name] of [[CAN.eight, 8, "24 a second"], [CAN.sixteen, 16, "48 a second"]]) {
    g.shadow([x, CAN.floor + 260], CAN.r * 1.25, 560, 0.7 * phase(u, 0.45, 0.62));
    const w = space(g, { yaw: 0, pitch: 11, at: [x, CAN.floor] });
    for (let i = 0; i < n; i++) { const up = fall(i), o = [70 * (hash(i, n) - 0.5), 0], c = shade(look.iron, (hash(i, 5 + n) - 0.5) * 0.22); w.cylinder({ at: [o[0], 0, i * CAN.h + up], r: CAN.r - 60, h: CAN.h * 0.42, color: shade(c, -0.22), layer: i * 2, n: 72 }).cylinder({ at: [o[0], 0, (i + 0.4) * CAN.h + up], r: CAN.r, h: CAN.h * 0.57, color: c, layer: i * 2 + 1, rim: 0.05, gloss: 0.3, n: 72 }); }
    w.done();
    for (let i = 0; i < n; i++) { const o = 70 * (hash(i, n) - 0.5) + 320 * (hash(i, 31) - 0.5), y = w.p([0, -CAN.r, (i + 0.7) * CAN.h + fall(i)])[1], dip = 34, up = [-1, -0.5, 0, 0.5, 1].map((k) => [x + o + k * 820, y - 165 - dip * k * k]); g.poly([...up, ...up.map((q) => [q[0], q[1] + 330]).reverse()], { fill: look.plaster, stroke: look.edge, width: 0.9 }); if (g.px < 60) g.type(`REEL ${i + 1}`, [x + o, y - 14], 235, { anchor: "middle", fill: look.edge, weight: 600, font: '"Libre Franklin", sans-serif' }); }
    g.label(name, [x, w.p([0, 0, n * CAN.h])[1] - 850], { size: 16, anchor: "middle", serif: true, alpha: phase(u, 0.88, 1) });
  }
}
