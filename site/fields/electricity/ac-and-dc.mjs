import { clamp, lerp, mod, phase, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { CELL, VIEW, beads, cell, commutator, lamp, post, rotor, route, shoes, slab, wire } from "./parts.mjs";

// Two lamps that burn the same. The left one hangs on a battery, the right one on a generator. Every electron in the two straight wires leaves a trail
// that drifts up the page, like a photograph with the shutter open. The trails are plotted from the same numbers that move the electrons.
// The generator turns once in two seconds: a real one at 50 turns a second, slowed a hundred times.
const GAP = 20, SPAN = 300, SWING = 1.6, RATE = (SWING * Math.PI) / Math.SQRT2; // equal heat needs a steady current equal to the swinging one's root mean square
const RISE = 110, HIGH = 520;                                                    // how fast a trail drifts up, and how far
const LINE = -50, BACK = 106, AXIS = 125.5, ARM = 66;                            // page heights of the two wires, height of the generator's shaft, length of its crank
/** Where the two lamps stand. Side by side on a wide page, one above the other on a tall one, where far slides the two loops apart until each fills the width. */
// bat and gen: battery and generator, measured from their own lamp
const plan = (tall, far = 1) => (tall ? { dc: [lerp(190, 283, far), 0], ac: [lerp(-190, -353, far), lerp(640, 760, far)], bat: -556, gen: 604 } : { dc: [-150, 0], ac: [150, 0], bat: -592, gen: 642 });
const spun = (b) => (b < 6 ? 1080 * ease(b / 6) : 1080), ease = (u) => u * u * u * (u * (6 * u - 15) + 10);

export default {
  ask: "What is the difference between AC and DC?",
  live: true, still: 2.2,
  opening: { trail: 1, own: 0, turn: 0, far: 1, out: 0, past: 0 },
  frame: [-898, -470, 1938, 620], tall: [-502, -470, 1004, 1370],
  title: { set: { far: 0 }, frame: [-560, -394, 1120, 716], tall: [-320, -400, 640, 1170], room: [0, 0, 1, 1], tallRoom: [0, 0.06, 1, 0.83] },
  beats: [
    { say: "Two lamps burn equally bright. A battery feeds one. A generator feeds the other.", at: "bl", set: { trail: 0 } },
    { say: "The battery pushes charge out at one end and takes it back at the other. It always pushes the same way around. That is direct current, or DC.", at: "l", set: { trail: 0 }, frame: [-905, -480, 870, 625], tall: [-428, -455, 430, 580] },
    { say: "Let every electron leave a trail that drifts up the page. In the battery's wire they all keep moving on, so every trail leans the same way.", at: "bl", set: {}, frame: [-545, -240, 330, 240], tall: [-92, -330, 270, 330] },
    { say: "In the generator a coil turns between two magnets. Each side of it sweeps up past the N, then down past the S. So its push on the charge flips every half turn.", at: "r", set: { trail: 0, past: 1 }, frame: [578, -270, 440, 420], tall: [62, 480, 378, 430] },
    { say: "This charge swings in place and never gets around the loop.", size: "l", at: "bl", set: { past: 1 }, frame: [268, -240, 330, 254], tall: [-248, 430, 270, 330] },
    { say: "That is alternating current, or AC. The lamp glows all the same, because the charge heats its thin wire on the way there and on the way back.", at: "l", set: { trail: 0, past: 1 }, frame: [99, -291, 72, 62], tall: [-407, 472, 66, 76] },
    { say: "Most power stations spin, so the current in your wall swings too, about a hundred times faster than here. A battery pushes only one way, so its current never turns back.", at: "tl", set: { trail: 0.66, out: 1, past: 1 }, frame: [-898, -480, 1938, 640], tall: [-502, -470, 1004, 1370] },
  ],
  play: { say: "Turn the crank and try to send the charge all the way around the loop. Then spin it, and light the lamp.", at: "bl", set: { own: 1, turn: 505, trail: 0.8, out: 1, past: 1 }, frame: [6, -420, 1060, 570], tall: [-502, -470, 1004, 1370] },
  buttons: [{ name: "spin", label: "Spin it", from: 8, lasts: 6, says: "The charge swings back and forth and never gets around the loop, and the lamp lights" }],
  handles: [{ key: "turn", min: 0, max: 1440, label: "Turn of the crank, in degrees", from: 8, value: (s) => { const q = Math.sin(rad(s.turn)); return `Turned ${(s.turn / 360).toFixed(1)} times. ${q > 0.15 ? "The charge has moved toward the lamp" : q < -0.15 ? "The charge has moved back, away from the lamp" : "The charge is back where it started"}`; }, at: (s, env) => knob(s.turn + spun0(env), env.tall), drag: (p, s, env) => { const c = plan(env.tall).ac, a = (Math.atan2((p[1] - c[1] - hub(258)) / 0.927, p[0] - c[0] - plan(env.tall).gen) * 180) / Math.PI; return s.turn + mod(a - s.turn + 180, 360) - 180; } }],
  thumb: 0, strip: [1, 3, 4, 5],
  draw(g, s, env) { // on a phone the camera would lose the lamp on its way out of it, so the drawing slides until the lamp crosses the page evenly. Between the two loops it steps back, so that both stay in sight
    const raw = env.view, u = s.out, k = env.tall ? phase(u, 0, 0.06) * (1 - phase(u, 0.94, 1)) : 0, [x, y] = [0, 1].map((i) => k * (raw[i] + lerp([0.79, 0.425][i], [0.183, 0.738][i], u) * (raw[i + 2] - raw[i]) - [-353, 508][i]));
    const z = env.tall ? 1 - 0.5 * Math.sin(Math.PI * s.past) ** 2 : 1, c = [(raw[0] + raw[2]) / 2, (raw[1] + raw[3]) / 2], back = ([p, q]) => [c[0] + (p - c[0]) / z - x, c[1] + (q - c[1]) / z - y];
    env.view = [...back([raw[0], raw[1]]), ...back([raw[2], raw[3]])]; g.with({ at: [c[0] * (1 - z) + x * z, c[1] * (1 - z) + y * z], scale: z }, () => this.scene(g, s, env)); env.view = raw;
  },
  scene(g, s, env) {
    const { look: K, t, view: V } = env, { dc: rest, ac, bat, gen } = plan(env.tall, s.far), dc = env.tall ? rest : [rest[0] - 420 * s.own, 0], has = (x0, y0, x1, y1) => V[2] > x0 && V[0] < x1 && V[3] > y0 && V[1] < y1;
    const stand = (o, f) => { const w = space(g, { ...VIEW, at: o }); f(w); w.done(); }, run = (n, ...parts) => { wire(g, K, parts.flat()); for (const l of parts) beads(g, K, l, { run: n }); };
    // how far the charge has gone. On the battery's side it is time times speed. On the generator's side it depends only on the angle of the coil
    const b = env.hands ? env.since.spin ?? Infinity : Infinity, hand = s.turn + (b < 1e6 ? spun(b) : 0), q = (d) => (d > 0 ? SWING * Math.sin(rad(d)) : 0);
    const D = (ago) => RATE * (t - ago), A = (ago) => lerp(SWING * Math.sin(Math.PI * (t - ago)), q(hand - 180 * ago), s.own);
    const angle = (Math.atan2(lerp(Math.sin(Math.PI * t), Math.sin(rad(hand)), s.own), lerp(Math.cos(Math.PI * t), Math.cos(rad(hand)), s.own)) * 180) / Math.PI;
    const speed = b < 6 ? (1080 * 30 * (b / 6) ** 2 * (1 - b / 6) ** 2) / 6 / 180 : 0, glow = lerp(0.95 + 0.05 * Math.cos(2 * Math.PI * t), clamp(speed) ** 1.4, s.own);
    // ---- trails first, everything stands in front of them
    if (s.trail > 0.004) { trails(g, K, dc[0] - 90 - SPAN, dc[1] + LINE, 1, D, s.trail); trails(g, K, ac[0] + 90, ac[1] + LINE, -1, A, s.trail); }
    // ---- the battery and its loop. Electrons leave at minus
    const [x, y] = dc, B = x + bat, d = D(0), left = has(B - 200, y - 480, x + 140, y + 130);
    const bw = space(g, { ...VIEW, at: [B, y] }), minus = bw.p(CELL.minus), plus = bw.p(CELL.plus);
    if (has(x - 700, y - 800, x + 700, y + 500)) stand(dc, (w) => lamp(w, K, { lit: 1, run: d }));
    if (left) {
      if (has(B - 95, y - 420, B + 95, y + 40)) stand([B, y], (w) => cell(w, K, { posts: false }));
      run(d, route([minus, [B + 132, minus[1]], [B + 132, y + LINE], [x - 90 - SPAN, y + LINE]], 32), [[x - 90 - SPAN, y + LINE], [x - 90, y + LINE]]);
      run(d, route([[x + 90, y + LINE], [x + 130, y + LINE], [x + 130, y + BACK], [B - 140, y + BACK], [B - 140, plus[1] - 52], [B, plus[1] - 52], plus]));
      stand([B, y], (w) => { post(w, K, { at: [0, 0, 398] }); post(w, K, { at: [60, -14, 380] }); }); stand(dc, (w) => { for (const e of [-90, 90]) post(w, K, { at: [e, 0, 38] }); });
    }
    // ---- the generator and its loop
    const [u, v] = ac, G = u + gen, a = A(0);
    if (has(u - 700, v - 800, u + 700, v + 500)) stand(ac, (w) => lamp(w, K, { lit: glow, run: -a }));
    if (has(u - 140, v - 480, G + 250, v + 130)) {
      if (has(G - 220, v - 230, G + 220, v + 110)) stand([G, v], (w) => generator(w, K, angle, a));
      run(a, [[G - 40, v + LINE], [u + 90 + SPAN, v + LINE]], [[u + 90 + SPAN, v + LINE], [u + 90, v + LINE]]);
      run(a, route([[u - 90, v + LINE], [u - 130, v + LINE], [u - 130, v + BACK], [G + 232, v + BACK], [G + 232, v - 57], [G + 40, v - 57]]));
      stand(ac, (w) => { for (const e of [-90, 90]) post(w, K, { at: [e, 0, 38] }); });
      if (has(G - 100, v - 130, G + 100, v + 90)) stand([G, v], (w) => crank(w, K, angle));
    }
  },
  notes: {
    answer: "Direct current, or DC, always flows the same way around its loop. A battery makes it. Alternating current, or AC, swings back and forth, 50 or 60 times a second in a wall socket, because most of it comes from spinning generators. The charge in an AC wire swings in place and never travels around the loop.",
    meet: [["The brick on a laptop cable", "The wall gives AC, but chips and batteries need charge that flows one way. The brick turns one into the other."], ["Japan", "The east of the country runs at 50 swings a second and the west at 60. The first generators were bought from different makers, one German and one American."], ["Manhattan, 2007", "Thomas Edison lit part of New York with DC in 1882. The last customers on the city's DC lines were moved to AC in 2007, 125 years later."], ["Cables under the sea", "Long power cables on the seabed often carry DC. With AC, much of the current would go into charging the cable and back out, over and over."]],
    number: ["1/100 s", "How long charge moves one way before it turns back, where the current swings 50 times a second, as it does in Europe."],
    wrong: ["Electrons race from the power station to your lamp.", "In an AC wire they swing over a distance far smaller than the width of a hair. What races down the wire is the push, and it covers thousands of kilometers in the blink of an eye."],
    about: { name: "Alternating current", wiki: "https://en.wikipedia.org/wiki/Alternating_current" }, see: ["electricity/generator", "electricity/transformer", "electricity/battery", "mechanics/pendulum"],
  },
};

const hub = (y) => -AXIS * 0.9272 + y * 0.3746, spun0 = (env) => { const b = env.since?.spin ?? Infinity; return env.hands && b < 1e6 ? spun(b) : 0; };
/** The page point of the crank's handle, for an angle of the coil. */
const knob = (deg, tall) => { const { ac: c, gen } = plan(tall); return [c[0] + gen + ARM * Math.cos(rad(deg)), c[1] + hub(258) + ARM * 0.9272 * Math.sin(rad(deg))]; };
/** One line for every electron in a straight wire: where it was a moment ago, a little higher up the page for every moment. way is the direction it calls forward. */
function trails(g, K, x0, y, way, moved, tall) {
  const H = HIGH * tall, last = HIGH / RISE, n = 130, steps = range(n + 1, (i) => (i / n) * last * tall), home = Math.floor(moved(0)), from = way > 0 ? x0 : x0 + SPAN, warm = mix(K.charge, K.vermilion, 0.3);
  const fade = (c, a) => g.linear([0, y], [0, y - H], [[0, alpha(c, a)], [0.6, alpha(c, a * 0.7)], [1, alpha(c, 0)]]), soft = fade(warm, 0.2), core = fade(K.charge, 0.95), past = steps.map((a) => moved(a) - home), extra = Math.ceil(Math.max(0, ...past.map((p) => past[0] - p)));
  g.with({ clip: [[x0, y - H - 4], [x0 + SPAN, y - H - 4], [x0 + SPAN, y], [x0, y]] }, () => {
    const lines = []; for (let k = -4; k < SPAN / GAP + extra + 4; k++) lines.push(past.map((p, i) => [from + way * GAP * (k + p), y - (i / n) * H]));
    g.line(lines, { stroke: soft, thick: 8 }).line(lines, { stroke: core, thick: 2.4 });
  });
  for (const [a, b] of [[x0 - 5, x0 + 58], [x0 + SPAN + 5, x0 + SPAN - 58]]) g.rect(Math.min(a, b), y - H - 5, 63, H + 5, { fill: g.linear([a, 0], [b, 0], [[0, K.ground], [0.14, K.ground], [1, alpha(K.ground, 0)]]) });
}
/** A generator with two whole rings, so the coil's own back and forth comes straight out. The coil turns clockwise. */
function generator(w, K, angle, moved) {
  slab(w, { at: [0, -66, -14], size: [396, 312, 14], r: 16, color: shade(K.iron, -0.5), layer: -3 });
  w.box({ at: [0, 0, 0], size: [368, 150, 41], color: K.iron, layer: -2 });
  shoes(w, K, { at: [0, 0, AXIS] });
  rotor(w, K, { at: [0, 0, AXIS], angle, run: -moved });
  commutator(w, K, { at: [0, -184, AXIS], angle, whole: true });
  finish(w, K);
}
/** What makes it a made thing: light from the upper left on the painted magnets and the base, screws in the foot, the maker's plate. */
function finish(w, K) {
  const g = w.g, lit = (a, b, up, down) => g.linear(a, b, [[0, alpha(K.ink, up)], [0.45, alpha(K.ink, 0)], [0.5, alpha(K.edge, 0)], [1, alpha(K.edge, down)]]), y = -75.4, H = 77.9;
  for (const s of [-1, 1]) w.paint([s * 150, y - 1, AXIS], () => {
    const face = [...range(19, (i) => { const a = lerp(-0.787, 0.787, i / 18); return w.p([s * 110 * Math.cos(a), y, AXIS + 110 * Math.sin(a)]); }), w.p([s * 184, y, AXIS + H]), w.p([s * 184, y, AXIS - H])], x0 = s < 0 ? -184 : 78, x1 = s < 0 ? -78 : 184;
    g.poly(face, { fill: lit(w.p([x0, y, AXIS + H]), w.p([x1, y, AXIS - H]), 0.24, 0.42) });
    g.line([w.p([x0 + 1.2, y, s < 0 ? AXIS - H + 1 : AXIS + H - 1.2]), w.p([x0 + 1.2, y, AXIS + H - 1.2]), w.p([x1 - 1, y, AXIS + H - 1.2])], { stroke: K.ink, width: 1, alpha: 0.42 });
  });
  w.paint([0, y, 20], () => { const q = [w.p([-184, y, 41]), w.p([184, y, 41]), w.p([184, y, 0]), w.p([-184, y, 0])]; g.poly(q, { fill: lit(q[0], q[2], 0.16, 0.46) }).line([q[0], q[1]].map(([a, b]) => [a, b + 1]), { stroke: K.ink, width: 1, alpha: 0.4 }); }, { layer: -1.6 });
  w.paint([0, -140, 0], () => { const at = (c, a) => range(9, (i) => w.p([c + 15 * Math.cos(a - (i / 8) * (Math.PI / 2)), -206 + 15 * Math.sin(a - (i / 8) * (Math.PI / 2)), 0])), q = [w.p([-197, -76, 0]), w.p([197, -76, 0]), ...at(182, 0), ...at(-182, -Math.PI / 2)]; g.poly(q, { fill: g.linear(q[0], w.p([-197, -221, 0]), [[0, alpha(K.edge, 0.55)], [0.4, alpha(K.edge, 0.1)], [1, alpha(K.ink, 0.08)]]) }); for (const x of [-176, 176]) { const c = w.p([x, -200, 0]); g.ellipse([c[0] + 1, c[1] + 1.6], 8.5, 4, { fill: K.edge, alpha: 0.6 }).ellipse(c, 8, 3.6, { fill: g.linear([c[0] - 8, c[1] - 3], [c[0] + 8, c[1] + 3], [[0, shade(K.brass, 0.5)], [0.5, K.brass], [1, shade(K.brass, -0.4)]]), stroke: K.edge, width: 1 }).line([[c[0] - 5, c[1] + 1.2], [c[0] + 5, c[1] - 1.2]], { stroke: K.edge, thick: 1.3 }); } }, { layer: -2.6 });
  w.decal([108, y - 0.4, 20.5], [1, 0, 0], [0, 0, -1], (h) => {
    h.rect(-60, -14, 120, 28, { r: 3, fill: h.linear([-60, -14], [60, 14], [[0, shade(K.brass, 0.42)], [0.5, K.brass], [1, shade(K.brass, -0.3)]]), stroke: K.edge, width: 1 }).rect(-56, -10.6, 112, 21.2, { r: 1.5, stroke: shade(K.brass, -0.5), width: 0.7 });
    h.type("HAND GENERATOR", [0, -4.4], 9.2, { fill: K.edge, weight: 600, track: 0.4 }).type("MODEL 2 \u00b7 TURN TO THE RIGHT", [0, 5.6], 6, { fill: K.edge, weight: 500, track: 0.3 });
  }, { layer: -1.4 });
}
/** The crank, in front of the rings, on a brass bearing. */
function crank(w, K, angle) {
  const c = Math.cos(rad(angle)), s = Math.sin(rad(angle)), at = (r, y) => [r * c, y, AXIS - r * s], red = K.vermilion;
  w.box({ at: [0, -206, 0], size: [40, 26, 9], color: K.brass, layer: 0 }).box({ at: [0, -206, 9], size: [15, 12, AXIS - 9], color: K.brass, layer: 0 }).cylinder({ at: [0, -214, AXIS], r: 15, h: 16, axis: "y", color: K.brass, layer: 1 });
  w.cylinder({ at: [0, -232, AXIS], r: 6.5, h: 20, axis: "y", color: K.iron, layer: 2 });
  w.extrude({ at: [0, -232, AXIS], axis: "y", h: 7, smooth: true, color: K.iron, gloss: 0.4, layer: 3, shape: [...range(13, (i) => { const a = Math.PI / 2 + (i / 12) * Math.PI; return turn([11 * Math.cos(a), 11 * Math.sin(a)], c, s); }), ...range(13, (i) => { const a = -Math.PI / 2 + (i / 12) * Math.PI; return turn([ARM + 8 * Math.cos(a), 8 * Math.sin(a)], c, s); })] });
  w.cylinder({ at: at(ARM, -240), r: 4, h: 8, axis: "y", color: K.brass, layer: 4 }).cylinder({ at: at(ARM, -276), r: 10.5, h: 36, axis: "y", color: red, gloss: 0.5, layer: 5 });
}
const turn = ([x, y], c, s) => [x * c - y * s, x * s + y * c];
