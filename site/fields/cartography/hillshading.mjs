import { space } from "../../engine/solid.mjs";
import { clamp, deg, lerp, mod, range, smooth, turn, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { H, RIVER, W, X0, Y0, bumps, caught, heightAt, ink, levelOf, levels, onPieces, picture, pieces, printed, toward } from "./_hillshading.mjs";

// One valley. As a model it is lit by a lamp, and each flat piece takes a tone from how squarely it faces that lamp.
// Then the height is pressed out of it and the tones stay behind on the paper.
const BOX = [[X0, Y0], [-X0, Y0], [-X0, -Y0], [X0, -Y0]], BASE = -46, ACROSS = 16;
const up = ([x, y, z = 0], k = 1) => [x, -y, z * k];
/** A phone looks from a little higher, so that the land fills more of the screen. */
const lean = (s, env) => (env.tall ? 90 - (90 - s.pitch) * lerp(1, 0.9, smooth(clamp((s.pitch - 11) / 25))) : s.pitch);

export default {
  ask: "Why does a shaded map look as if it rises off the page?",
  opening: { yaw: 0, pitch: 90, rise: 0, tone: 1, tint: 0, fine: 1, az: 315, alt: 45, lamp: 0, rays: 0, discs: 0, turned: 0, sheet: 1 },
  frame: [-640, -480, 1280, 960], tall: [-262, -505, 525, 865],
  title: { set: { tint: 1, yaw: -20, pitch: 58 }, frame: [-560, -330, 1000, 620], tall: [-257, -482, 515, 673] },
  beats: [
    { say: "Each brown line keeps to one height as it winds through a mountain valley. The whole shape is there, but the paper still looks flat.", at: "bl", set: { tone: 0 }, room: [0, 0, 1, 1], frame: [-590, -400, 1180, 737.5], tall: [-262, -505, 525, 865] },
    { say: "Build the valley as a model out of flat pieces, and hang a lamp over the northwest, the top left corner of the map.", at: "br", set: { yaw: 40, pitch: 36, rise: 1, fine: 0, lamp: 1 }, frame: [-720, -670, 1400, 1080], tall: [-464, -612, 622, 1026] },
    { say: "A piece that faces the lamp catches nearly all of its light. A piece that leans away catches little, and stays dark.", at: "bl", set: { yaw: 40, pitch: 46, rise: 1, fine: 0, rays: 1 }, frame: [150, -40, 320, 215], tall: [205, -90, 200, 290] },
    { say: "Press the model flat, and every piece keeps its tone.", at: "l", set: { fine: 0 }, frame: [-650, -440, 1050, 880], tall: [-330, -505, 525, 865] },
    { say: "Now make the pieces smaller. As they shrink, mountains appear on the paper.", at: "bl", set: { fine: 0.5 }, room: [0, 0, 1, 1], frame: [-590, -400, 1180, 737.5], tall: [-262, -505, 525, 865] },
    { say: "Look along the sheet. The mountains are only ink.", at: "bl", size: "l", set: { yaw: -14, pitch: 11 }, frame: [-300, -122, 600, 250], tall: [-75, -118, 150, 236] },
    { say: "Move the lamp to the southeast, and for many people the land turns inside out. The river now seems to run along the top of a ridge.", at: "bl", set: { az: 135, lamp: 1 }, frame: [-400, -260, 800, 500], tall: [-210, -304, 420, 754], tallRoom: [0, 0, 1, 0.83] },
    { say: "These two cards are the same print, and one of them is upside down. We expect light to come from above, so one shows bumps and the other shows hollows.", at: "bl", set: { discs: 1, turned: 1, sheet: 0, az: 135, lamp: 1 }, frame: [-520, -262, 1040, 524], tall: [-290, -510, 580, 1020] },
    { say: "Mapmakers keep the lamp at the top left, even where the midday Sun stands in the south. We expect light from above, so pale ink looks lit, dark ink looks shaded, and the mountains rise.", at: "bl", set: { tint: 1, lamp: 1 }, frame: [-400, -260, 800, 500], tall: [-210, -286, 420, 736], tallRoom: [0, 0, 1, 0.81] },
  ],
  play: { say: "Carry the lamp around until the river climbs onto a ridge. Then find the two places where the valley nearly vanishes.", at: "bl", set: { tint: 1, lamp: 1 }, room: [0, 0, 1, 1], frame: [-590, -275, 960, 600], tall: [-262, -505, 525, 865] },
  handles: [{ key: "az", min: 0, max: 360, label: "Direction of the lamp, in degrees from north", from: 10, value: (s) => seenAs(s), at: (s, env) => overMap(s, env), drag: (p) => mod(deg(Math.atan2(p[0], -p[1])), 360) }],
  draw(g, s, env) {
    const { look } = env, w = space(g, { yaw: s.yaw, pitch: lean(s, env) }), L = toward(s.az, s.alt);
    // the map and its lamp are drawn off the top of the page while the cards lie there, and the lamp is let down on its cord
    if (s.sheet > 0.01) g.with({ at: [0, -1250 * (1 - s.sheet) ** 1.6] }, () => {
      if (s.rise > 0.004) model(g, w, look, s, L); else paper(g, w, look, s, L, env.tall);
      if (s.lamp > 0.01) { const t = smooth((s.pitch - 45) / 45), d = L.map((v) => v * (env.tall ? 560 : 900)), o = w.p(up(d)), f = overMap(s, env); lamp(g, look, t, [lerp(o[0], f[0], t), lerp(o[1], f[1], t) - 1100 * (1 - s.lamp)], lerp(1.7, 1.15, t), 1400 * Math.cos((s.pitch * Math.PI) / 180)); }
    });
    if (s.discs > 0.01) cards(g, look, s, env.tall);
  },
  notes: {
    answer: "A shaded map gives every slope the brightness it would have under a lamp at the top left. Slopes that face the lamp are pale and slopes that lean away are dark. We expect light to come from above, so we read those tones as hills and valleys, although the paper is flat. Mapmakers call this hillshading.",
    meet: [
      ["Photographs of the Moon", "A crater lit from below can look like a dome. Turn the picture upside down and it sinks back into the ground."],
      ["Buttons on a screen", "A pale top edge and a dark bottom edge make a flat rectangle look raised. Swap the two edges and it looks pressed in."],
      ["Satellite pictures", "In northern countries the Sun lights the land from the south, so valleys in these pictures can look like ridges until you turn them around."],
    ],
    wrong: ["Shaded maps show where the Sun casts shadows.", "The light is imaginary. On most of them each slope is toned by how squarely it faces a lamp in the northwest, and no mountain throws a shadow on its neighbor."],
    number: ["315\u00b0", "The usual direction of the lamp on a shaded map, counted clockwise from north. That is exactly northwest, the top left corner of a map with north at the top."],
    about: { name: "Terrain cartography", wiki: "https://en.wikipedia.org/wiki/Terrain_cartography" }, see: ["cartography/contours"],
  },
};
/** What the eye makes of the land. The river runs from the northeast to the southwest, so the light tells most when it comes from one side of it. */
const WINDS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
const seenAs = (s) => { const side = Math.cos(((s.az - 326) * Math.PI) / 180); return `Light from the ${WINDS[Math.round(s.az / 45) % 8]}: ${side > 0.35 ? "the river lies in a valley" : side < -0.35 ? "the river seems to run along a ridge" : "the valley nearly vanishes"}`; };
const overMap = (s, env) => { const [a, b] = toward(s.az, 0), q = 190; return [a * q, b * q]; };

/** The printed sheet, flat on the table. */
function paper(g, w, look, s, L, tall) {
  const c = (x, y, z = 0) => w.p([x, -y, z]), [x0, y0, x1, y1] = g.env.view, seen = ([x, y]) => { if (s.sheet < 0.999) return true; const p = c(x, y); return p[0] > x0 - 110 && p[0] < x1 + 110 && p[1] > y0 - 110 && p[1] < y1 + 110; }; // pieces off the page are not drawn
  under(g, look, (d) => BOX.map(([x, y]) => c(x + d, y + d)), 30);
  w.decal([0, 0, 0], [1, 0, 0], [0, -1, 0], () => {
    g.poly(BOX, { fill: look.paper });
    g.with({ clip: BOX }, () => {
      // the shading is wiped off from the northwest, and the lines stay on the paper
      if (s.tone < 0.999) g.with({ clip: past(1 - s.tone, -1) }, () => levels().forEach((r, i) => g.line(r, inked(look, i))));
      if (s.tone > 0.001) g.with({ clip: past(1 - s.tone, 1) }, () => tones(g, look, s, L, tall, seen));
      river(g, look, RIVER, 1);
    });
    g.poly(BOX, { stroke: look.edge, width: 1.2 });
  }).done();
}
const inked = (look, i) => ({ stroke: look.wood, thick: i % 4 === 3 ? 3 : 1.7 });
/** How far a point lies from the northwest corner toward the southeast one, 0 to 1, and all the paper on one side of that line. */
const order = ([x, y]) => ((x - X0) / W + (y - Y0) / H) / 2, past = (f, way) => [[2 * f + 3, -3], [2 * f - 3, 3], [2 * f - 3 + 9 * way, 3 + 9 * way], [2 * f + 3 + 9 * way, -3 + 9 * way]].map(([u, v]) => [X0 + u * W, Y0 + v * H]);
/** A soft shadow under a flat thing: its outline, moved a little further each time. */
const under = (g, look, at, far, a = 0.26) => { for (let i = 28; i > 0; i--) g.poly(at((far * i) / 28), { fill: look.shadow, alpha: (a * 1.6 * (29 - i)) / 406 }); };
function river(g, look, pts, a) { g.line(pts, { stroke: shade(look.sea, -0.45), thick: 11, alpha: a }).line(pts, { stroke: look.sea, thick: 8, alpha: a }).line(pts, { stroke: shade(look.sea, 0.45), thick: 2, alpha: a * 0.8 }); }

/** Tones on the flat sheet: big pieces, smaller pieces, and the finished shading, from left to right, or from top to bottom on a phone. */
function tones(g, look, s, L, tall, seen) {
  const f = clamp(s.fine) * 2, axis = tall ? 1 : 0, lo = tall ? Y0 : X0, span = tall ? H : W, edge = [1, 2, 3].map((k) => lo + span * (f <= 1 ? lerp(1, k / 4, f) : lerp(k / 4, 0, f - 1))), pic = edge[2] < -lo - 1 ? picture(look, s.az, s.alt, s.tint) : null, part = (a, b) => (tall ? [[X0, a], [-X0, a], [-X0, b], [X0, b]] : [[a, Y0], [b, Y0], [b, -Y0], [a, -Y0]]);
  [ACROSS, ACROSS * 2, ACROSS * 4].forEach((n, k) => {
    const from = k ? edge[k - 1] : lo, to = pic || k < 2 ? edge[k] : -lo; if (to - from < 1) return;
    const sheet = k ? printed(look, n, s.az, s.alt, s.tint) : null; if (sheet) g.with({ clip: part(from, to) }, () => { g.ctx.imageSmoothingQuality = "high"; g.ctx.drawImage(sheet, X0, Y0, W, H); }); if (sheet && k === 2) return;
    const byTone = new Map(), size = W / n, near = pieces(n).filter((q) => q.p[0][axis] < to + size && q.p[0][axis] > from - 2 * size && seen(q.p[0]));
    for (const q of near) { const c = ink(look, Math.round(caught(q.n, L) * 32) / 32, Math.round(q.h * 12) / 12, s.tint); byTone.has(c) ? byTone.get(c).push(q.p) : byTone.set(c, [q.p]); }
    g.with({ clip: part(from, to) }, () => { if (!sheet) for (const [c, list] of byTone) g.poly(list, { fill: c, stroke: c, width: 0.8 }); if (k < 2) g.line(near.map((q) => q.p), { stroke: look.edge, width: 0.6, alpha: 0.22 }); });
  });
  if (pic) g.with({ clip: part(edge[2], -lo) }, () => { g.ctx.imageSmoothingQuality = "high"; g.ctx.drawImage(pic, X0, Y0, W, H); });
}

/** The valley as a model of flat pieces, on its own block of ground. rise presses it flat without touching the tones. */
function model(g, w, look, s, L) {
  const all = pieces(ACROSS), k = s.rise, base = BASE * k, size = W / ACROSS, down = Math.round(H / size), at = (i, j) => { const x = X0 + i * size, y = Y0 + j * size; return [x, y, heightAt([x, y])]; }, west = w.eye[0] < 0;
  under(g, look, (d) => BOX.map(([x, y]) => w.p([x + d, -y - d, base])), 30 + 30 * k);
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < ACROSS; i++) for (const n of [0, 1]) { const q = all[(j * ACROSS + (west ? ACROSS - 1 - i : i)) * 2 + n], on = smooth((s.tone * 1.25 - order(q.p[0])) / 0.25), c = mix(look.paper, ink(look, caught(q.n, L), q.h, s.tint), on); g.poly(q.p.map((p) => w.p(up(p, k))), { fill: c, stroke: mix(c, look.edge, 0.3 * on), width: 0.9 }); }
    // the river lies on the pieces, and nearer rows cover it
    const wet = BED.filter(([, y]) => y >= Y0 + j * size - 9 && y <= Y0 + (j + 1) * size + 9).map((p) => w.p(up(p, k))); if (wet.length > 1) g.line(wet, { stroke: look.sea, thick: 10 }).line(wet, { stroke: shade(look.sea, 0.4), thick: 2.4, alpha: 0.8 });
  }
  // layers of soil and rock on the cut sides
  // the lines rise to their heights, and the pieces take their places as the light reaches them
  if (s.tone < 0.999) levels().forEach((r, i) => g.line(r.flatMap((ring) => runs(ring, (p) => order(p) > s.tone * 1.25 && inBox(p))).map((run) => run.map(([x, y]) => w.p([x, -y, levelOf(i) * k]))), inked(look, i)));
  const side = (pts, c) => { const at = (t) => pts.map(([x, y, z], i) => w.p([x, -y, lerp(z * k, base, t) + 3.4 * k * wobble(i * 0.9 + t * 9, t * 40) * (t && t < 1 ? 1 : 0)])), all = [0, 0.2, 0.42, 0.6, 0.8, 1].map(at); for (let i = 1; i < all.length; i++) g.poly([...all[i - 1], ...all[i].slice().reverse()], { fill: shade(c, [0.16, -0.02, 0.1, -0.12, -0.2][i - 1]) }); g.poly([...all[0], ...all[5].slice().reverse()], { stroke: look.edge, width: 1.1 }); }, earth = mix(look.wood, look.paper, 0.42);
  if (k > 0.02) { side(range(ACROSS + 1, (i) => at(i, down)), shade(earth, west ? -0.24 : 0.05)); side(range(down + 1, (j) => at(west ? 0 : ACROSS, down - j)), shade(earth, west ? 0.12 : -0.28)); }
  if (s.rays > 0.5) for (const part of [0, 1]) FACES.forEach((i, n) => rays(g, w, look, s.rays * 2 - 1, L, all[i], all[FACES[1 - n]], k, part));
}
/** The stretches of a line that pass a test. */
const runs = (pts, ok) => { const out = []; let run = []; for (const p of pts) { if (ok(p)) run.push(p); else { if (run.length > 1) out.push(run); run = []; } } if (run.length > 1) out.push(run); return out; };
const FACES = [338, 370], inBox = ([x, y]) => Math.abs(x) <= -X0 && Math.abs(y) <= -Y0;
let bed; const BED = { filter: (f) => (bed ??= RIVER.filter(inBox).map((p) => [...p, onPieces(p, ACROSS) + 2])).filter(f) };
/** Light arriving at one piece, and the share of it the piece catches: the cosine of the angle between its face and the lamp. */
function rays(g, w, look, a, L, q, other, k, words) {
  const [A, B, C] = q.p, share = q.n[0] * L[0] + q.n[1] * L[1] + q.n[2] * L[2], middle = A.map((e, i) => (e + B[i] + C[i]) / 3), shared = (c) => other.p.some((p) => p[0] === c[0] && p[1] === c[1]);
  if (words) return g.label(`${Math.round(share * 100)}%`, w.p(up(middle.map((m, i) => lerp(m, q.p.find(shared)[i], share < 0.5 ? 0 : 0.28)), k)), { size: 18, bold: true, alpha: a, color: share < 0.5 ? look.paper : look.ink });
  g.with({ alpha: a }, () => {
    g.poly(q.p.map((p) => w.p(up(p, k))), { stroke: look.edge, width: 2.4 });
    for (const c of [A, B, C]) { if (shared(c)) continue; const e = middle.map((m, i) => lerp(m, c[i], 0.62)), to = w.p(up(e, k)); g.beam([w.p(up(e.map((v, i) => v + L[i] * 520), k)), to], shade(look.straw, 0.35), { thick: 2.6 }); g.circle(to, 3.4, { fill: shade(look.straw, 0.7), stroke: look.edge, width: 1 }); }
  });
}

/** The same card twice: rows of round hills, toned by a lamp above the top edge. Turned over, that print is a print of hollows. */
function cards(g, look, s, tall) {
  const half = 226, inner = half - 15, frame = (h, d = 0) => [[d - h, d - h], [d + h, d - h], [d + h, d + h], [d - h, d + h]], pic = bumps(look, 84, 176, 152);
  const off = 1300 * (1 - s.discs) ** 1.6; // the cards slide in from both sides
  (tall ? [[0, -262], [0, 262]] : [[-262, 0], [262, 0]]).forEach((p, i) => g.with({ at: [p[0] + (tall ? 0 : Math.sign(p[0]) * off), p[1] + (tall ? Math.sign(p[1]) * off : 0)] }, () => g.with({ rot: i ? Math.PI * s.turned : 0 }, () => {
    const lean = i ? -Math.PI * s.turned : 0; under(g, look, (d) => frame(half).map((q) => { const m = turn([d, d], lean); return [q[0] + m[0], q[1] + m[1]]; }), 26, 0.34);
    g.poly(frame(half), { fill: look.paper, stroke: look.edge, width: 1.3 }); if (pic) g.ctx.drawImage(pic, -inner, -inner, inner * 2, inner * 2); g.poly(frame(inner), { stroke: look.edge, width: 0.8, alpha: 0.5 });
    g.poly([[0, -half + 2.5], [8, -half + 12.5], [-8, -half + 12.5]], { fill: look.route });
  })));
}
/** A small brass lamp, turned to face the middle of the land. In the side view it hangs on a cord. over: 0-1, seen from above, where its shadow falls on the paper. */
function lamp(g, look, over, p, size, hung) {
  const eye = [p[0], p[1] - 27 * size]; // the cord is tied to a ring on the lamp's back
  if (hung > 2) g.line([[eye[0], eye[1] - 6 * size], [p[0], p[1] - hung]], { stroke: look.edge, thick: 3.4 }).circle(eye, 7 * size, { stroke: look.edge, thick: 5.4 * size }).circle(eye, 7 * size, { stroke: look.brass, thick: 3 * size });
  if (over > 0.01) for (let i = 1; i < 7; i++) g.with({ at: [p[0] + 22 * size, p[1] + 34 * size], rot: Math.atan2(-p[1], -p[0]), scale: size * (0.88 + i * 0.045) }, () => g.poly([[-52, -9], [-34, -13], [-20, -15], [32, -36], [41, -14], [41, 14], [32, 36], [-20, 15], [-34, 13], [-52, 9]], { fill: look.shadow, alpha: 0.075 * over }));
  g.with({ at: p, rot: Math.atan2(-p[1], -p[0]), scale: size }, () => {
    const warm = look.straw; for (let i = 0; i < 12; i++) { const q = 1 - i * 0.07, m = 34 * Math.min(1, q + 0.25); g.poly([[34, -m], [480, -236 * q], [480, 236 * q], [34, m]], { blend: "screen", fill: g.linear([34, 0], [480, 0], [[0, alpha(warm, 0.11)], [0.4, alpha(warm, 0.05)], [1, alpha(warm, 0)]]) }); }
    g.poly([[-34, -13], [-20, -15], [32, -36], [32, 36], [-20, 15], [-34, 13]], { fill: g.linear([0, -36], [0, 36], [[0, shade(look.brass, 0.5)], [0.4, look.brass], [1, shade(look.brass, -0.5)]]), stroke: look.edge, width: 1.3 });
    g.ellipse([32, 0], 9, 36, { fill: shade(look.straw, 0.75), stroke: look.edge, width: 1.2 }); g.rect(-52, -9, 20, 18, { r: 5, fill: shade(look.brass, -0.3), stroke: look.edge, width: 1.2 });
  });
}
