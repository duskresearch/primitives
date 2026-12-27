import { TAU, clamp, lerp, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { voices } from "../music/_sound.mjs";
import { hello, loud, ripple, speakerCut, thread } from "./parts.mjs";

// The loudspeaker is 200 units across and faces right (x), its magnet around [0, 0]. On a phone the whole scene is turned to face up.
// A voice is amber. A plain tone, which says nothing, is orchid.
// The wave in the wire runs toward the coil. Whatever reaches the coil is the current, the push goes up in step with it, and the cone and the air follow.
const R = 100, WIRE = 90, TALK = 62, AIR = 120, END = -98, HELLO = 400; // speeds on the page, in units a second, and how much wire one hello takes up
const clock = { t: null, q: 0 }; // how many waves have gone by, added up from frame to frame so that nothing jumps when the wave is squeezed
function count(t, lam) { const d = clock.t == null ? -1 : t - clock.t; clock.q = d < 0 || d > 0.25 ? (t * WIRE) / lam : clock.q + (d * WIRE) / lam; clock.t = t; return clock.q; }
const turned = (tall) => (tall ? -Math.PI / 2 : 0), page = ([x, y], tall) => (tall ? [y, -x] : [x, y]), back = ([x, y], tall) => (tall ? [-y, x] : [x, y]);
const hertz = (s) => 33000 / s.lam;

export default {
  ask: "How can a paper cone say your name?",
  live: true, still: 0.9,
  opening: { side: 0, cut: 0, tone: 0, lam: 250, amp: 1, flip: 0, wire: 0, air: 0, field: 0, push: 0, move: 1 },
  frame: [-150, -130, 330, 260], tall: [-134, -180, 268, 380],
  title: { set: {}, frame: [-34, -96, 336, 210], tall: [-92, -140, 222, 300], at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.1, 1, 0.98] },
  beats: [
    { say: "Cut one in half. The cone is paper, held by a soft rim so that it can move. Behind it hangs a coil of copper wire, glued to the cone.", at: "r", set: { side: 1, cut: 1 }, frame: [-132, -122, 268, 244], tall: [-122, -170, 244, 330] },
    { say: "The coil sits in a narrow slot. A ring magnet surrounds it, and the magnet's field crosses the slot from the outside to the middle.", at: "r", set: { side: 1, cut: 1, tone: 1, amp: 0, field: 1 }, frame: [-47, -100, 86, 86], tall: [-94, -54, 66, 104] },
    { say: "Current runs through the coil, and the magnet pushes the coil out. The current turns around, and the magnet pulls it in.", at: "r", set: { side: 1, cut: 1, tone: 1, field: 0.7, push: 1 }, frame: [-76, -116, 144, 144], tall: [-118, -96, 116, 176] },
    { say: "The cone goes with the coil. Going out, it squeezes the air in front. Going in, it thins the air.", at: "l", set: { side: 1, cut: 1, tone: 1, lam: 170, air: 1 }, frame: [-66, -140, 350, 280], tall: [-126, -320, 252, 400] },
    { say: "Send in a voice. Where the wave stands high, more current runs, so the push is harder and the cone goes farther. (Drawn much farther than in life.)", at: "tl", set: { side: 1, cut: 1, wire: 1, air: 0.35 }, frame: [-420, -124, 620, 248], tall: [-122, -130, 244, 400], room: [0, 0.06, 1, 1] },
    { say: "The cone copies the wire,\nand the air copies the cone.", size: "l", at: "bl", set: { side: 1, cut: 1, wire: 1, air: 1 }, frame: [-400, -190, 860, 330], tall: [-150, -290, 300, 500] },
  ],
  play: { say: "Pull the wave higher and closer together. Then swap the two wires, so every push becomes a pull, and listen for a difference.", at: "bl", set: { side: 1, cut: 1, wire: 1, air: 1, tone: 1, lam: 120, amp: 0.7 }, frame: [-390, -160, 800, 290], tall: [-180, -250, 360, 600] },
  handles: [
    { keys: ["lam", "amp"], ranges: [[30, 250], [0, 1]], label: ["Length of the wave in the wire", "Height of the wave"], from: 7, at: (s, env) => page([END - s.lam, -46 * s.amp - 8], env.tall), drag: (p, s, env) => { const [x, y] = back(p, env.tall); return { lam: END - x, amp: (-y - 8) / 46 }; }, value: (s) => s.amp < 0.05 ? "The wire carries nothing, and the cone stands still" : `The cone goes ${s.amp < 0.5 ? "a little way" : "far"} out and in, about ${Math.round(hertz(s) / 10) * 10} times a second in life` },
    { key: "flip", min: 0, max: 1, step: 1, glide: true, label: "The two wires, one way or the other", from: 7, at: (s, env) => page([-70, lerp(-17, 17, s.flip)], env.tall), value: (s) => (s.flip > 0.5 ? "Swapped: every push is a pull. It sounds the same" : "As they were") },
  ],
  audioLabel: "Hear it",
  audio(ac, out) { const v = voices(ac, out, 2, "reed"); return { update(s, env) { const t = env.t ?? 0, talk = (1 - s.tone) * s.side * loud((t * TALK) / HELLO); v.set(0, lerp(150, hertz(s), s.tone), Math.max(talk, s.tone * s.amp * Math.max(s.push, s.air)) * 0.8); v.set(1, 300, 0.3 * talk); }, stop: v.stop }; },
  draw(g, s, env) {
    const { look: K, t, tall } = env, q = count(t, s.lam), sine = (d) => s.amp * Math.sin(TAU * (q - d / s.lam)), talk = (d) => hello((t * TALK - d) / HELLO), swap = 1 - 2 * s.flip;
    const wire = (d) => lerp(talk(d), sine(d), s.tone), now = s.move * swap * wire(0), air = (r) => swap * lerp(talk((r * TALK) / AIR), sine((r * WIRE) / AIR), s.tone);
    g.flood(K.ground); g.glow([0, 0], 330, mix(K.ground, K.shell, 0.32), 0.42);
    const done = s.side > 0.999 && s.cut > 0.999, a = -150, b = lerp(a, 160, s.cut);
    if (!done) { const f = () => this.solid(g, K, s, now, tall); if (s.cut > 0) g.with({ clip: [[b, -400], [400, -400], [400, 400], [b, 400]].map((p) => page(p, tall)) }, f); else f(); }
    g.with({ rot: turned(tall) }, () => {
      if (s.air > 0) ripple(g, K, [18, 0], { dir: 0, spread: 0.98, r0: 34, r1: 34 + 440 * s.air, gap: 3.1, value: (r) => 1.25 * air(r - 34), k: s.air, color: mix(K.voice, K.field, s.tone) });
      if (s.cut > 0) { const f = () => this.section(g, K, s, now, wire); if (done) f(); else { g.with({ clip: [[-500, -400], [b, -400], [b, 400], [-500, 400]] }, f); g.beam([[b, -130], [b, 130]], K.glass, { thick: 1.2, glow: 1.5, alpha: 0.8 * clamp((1 - s.cut) * 8) }); } }
    });
  },
  /** The whole loudspeaker, turned from its front to its side. */
  solid(g, K, s, now, tall) {
    const pitch = lerp(68, 0, s.side), paper = mix(K.shell, K.skin, 0.1), p = now * R * 0.09, w0 = { layer: 0, n: 96 }; g.with({ rot: tall ? 0 : (Math.PI / 2) * s.side }, () => {
      const w = space(g, { yaw: 0, pitch, at: [0, 0] }), ring = (r, z, a = 0, b = TAU, n = 90) => range(n + 1, (i) => w.p([r * Math.cos(lerp(a, b, i / n)), r * Math.sin(lerp(a, b, i / n)), z])), front = clamp((pitch - 26) / 24);
      if (s.side < 0.5) g.shadow([10, 26], 128, 116, 0.6 * (1 - 2 * s.side));
      w.cylinder({ at: [0, 0, -49], r: 84, h: 11, color: K.silicon, ...w0 }).cylinder({ at: [0, 0, -38], r: 84, h: 28, color: K.coral, ...w0, layer: 0.1 }).cylinder({ at: [0, 0, -10], r: 84, h: 9, color: K.silicon, ...w0, layer: 0.2 });
      w.lathe({ profile: [[80, -1], [84, 10], [104, 31], [116, 33]], open: true, color: shade(K.silicon, -0.22), n: 96, creases: [], layer: 0.3 });
      w.cylinder({ at: [0, 0, 33], r: 117, inner: 103, h: 4.5, color: shade(K.silicon, -0.1), rim: 0.02, ...w0, layer: 0.4 });
      w.lathe({ at: [0, 0, p], profile: [[46, 10], [60, 16], [78, 26], [91, 35]], open: true, color: shade(paper, -0.2), inside: paper, n: 96, creases: [], layer: 0.5 });
      w.lathe({ at: [0, 0, 0], profile: range(9, (i) => { const u = i / 8; return [lerp(89.5, 104.5, u), 35 + p * (1 - u) + 7.5 * Math.sin(u * Math.PI)]; }), open: true, color: mix(K.graphite, K.silicon, 0.36), inside: mix(K.graphite, K.silicon, 0.3), gloss: 0.4, n: 96, creases: [], layer: 0.6 });
      w.lathe({ at: [0, 0, p], profile: [[0, 21.5], [14, 20.6], [28, 17.6], [40, 13], [47, 9.6]].reverse(), color: mix(paper, K.copper, 0.28), gloss: 0.25, n: 96, creases: [], layer: 0.7 });
      w.done(); if (front <= 0) return;
      // the finish of the front: pressed ribs and fibers in the paper, eight screws in the rim
      g.with({ alpha: front }, () => {
        for (const [r, z] of [[56, 14.1], [66, 19.2], [76, 24.8]]) g.line(ring(r, z + p), { stroke: shade(paper, -0.3), width: 1.1, alpha: 0.7 }).line(ring(r + 1.4, z + 0.8 + p, 0.4, 2.7), { stroke: mix(paper, K.ink, 0.8), width: 1.4, alpha: 0.8 });
        g.line(range(120, (i) => { const c = (i / 120) * TAU, u = 48 + 4 * ((i * 7) % 5), v = 72 + 3 * ((i * 11) % 6); return [w.p([u * Math.cos(c), u * Math.sin(c), 10.8 + (u - 48) * 0.5 + p]), w.p([v * Math.cos(c), v * Math.sin(c), 10.8 + (v - 48) * 0.54 + p])]; }), { stroke: shade(paper, -0.24), width: 0.7, alpha: 0.3 });
        for (let i = 0; i < 8; i++) { const c = (i / 8) * TAU + 0.2, m = w.p([110 * Math.cos(c), 110 * Math.sin(c), 37.6]), e = Math.sin((pitch * Math.PI) / 180); g.ellipse(m, 4.2, 4.2 * e, { fill: K.graphite, stroke: K.edge, width: 1 }).ellipse([m[0] - 0.4, m[1] - 0.6], 2.7, 2.7 * e, { fill: K.silicon }).line([[m[0] - 1.7, m[1] - 0.9], [m[0] + 1.5, m[1] + 0.6]], { stroke: K.edge, thick: 0.7 }); }
        g.line(ring(103.5, 37.5), { stroke: K.edge, width: 1.4 });
      });
    });
  },
  /** The half that is left behind the cut: the dark slot, the basket, and the hollow of the cone, which catches the light on its lower side. */
  behind(g, K, p) {
    const paper = mix(K.shell, K.skin, 0.1), deep = shade(mix(K.copper, K.skin, 0.4), -0.62), dim = (k) => mix(paper, deep, k), steel = K.silicon, side = (m) => through([[p + 10, m * 47], [p + 16, m * 60], [p + 26, m * 78], [p + 34, m * 90]], 8), down = (r, list) => g.linear([0, -r], [0, r], list), edge = { stroke: K.edge, width: 1 };
    g.poly([[-1, -80], [10, -84], [32, -106], [38, -106], [38, 106], [32, 106], [10, 84], [-1, 80]], { fill: down(106, [[0, shade(steel, -0.68)], [0.6, shade(steel, -0.5)], [1, shade(steel, -0.3)]]), ...edge }).rect(-38, -56, 37, 112, { fill: shade(K.graphite, -0.45) });
    g.rect(p - 30, -47, 40, 94, { fill: down(47, [[0, dim(0.95)], [1, dim(0.62)]]), ...edge });
    g.poly([...side(-1), ...side(1).reverse()], { fill: down(90, [[0, dim(0.72)], [0.5, dim(0.36)], [0.86, dim(0.06)], [1, dim(0.16)]]), ...edge });
    for (const [x, r] of [[13.6, 55], [18.8, 65], [24.4, 75], [29.8, 84]]) g.line([[p + x, -r], [p + x, r]], { stroke: deep, width: 1, alpha: 0.5 }).line([[p + x + 0.8, r * 0.1], [p + x + 0.8, r]], { stroke: mix(paper, K.ink, 0.7), width: 1, alpha: 0.5 });
    g.poly(range(25, (i) => { const a = lerp(-1, 1, i / 24); return [p + 10 + 11 * (1 - a * a), a * 47]; }), { fill: down(47, [[0, dim(0.9)], [1, dim(0.5)]]), ...edge });
    const soft = mix(K.graphite, K.silicon, 0.4), x = 35 + p * 0.8; g.poly([[x, -92], [42.4, -97], [42.4, 97], [x, 92]], { fill: g.linear([x, 0], [42.4, 0], [[0, shade(soft, -0.5)], [0.45, shade(soft, 0.12)], [1, shade(soft, -0.35)]]), ...edge }).poly([[x, -92], [42.4, -97], [42.4, 97], [x, 92]], { fill: down(97, [[0, alpha(K.edge, 0.5)], [0.6, alpha(K.edge, 0)]]) });
  },
  /** The same thing cut through the middle, with its field, its current and the wire that brings the voice. */
  section(g, K, s, now, wire) {
    const p = now * R * 0.09, swap = 1 - 2 * s.flip, flex = (m) => through([[-62, m * 17], [-68, m * 58], [-58, m * 94], [-22, m * 100], [2, m * 88], [8 + p * 0.6, m * 70], [p + 15, m * 59]], 10);
    this.behind(g, K, p);
    // two soft wires go around the magnet to the cone
    for (const m of [-1, 1]) g.line(flex(m), { stroke: K.edge, thick: 3.6 }).line(flex(m), { stroke: mix(K.copper, now * m < 0 ? K.coral : K.charge, 0.75 * Math.abs(now)), thick: 2.2 });
    speakerCut(g, K, { r: R, push: now });
    for (const m of [-1, 1]) g.rect(-72, m * 17 - 5, 13, 10, { r: 2, fill: K.copper, stroke: K.edge, width: 1.1 }).rect(-58, m * 17 - 3, 9, 6, { fill: shade(K.silicon, -0.2), stroke: K.edge, width: 1 });
    if (s.field > 0) { // the field: out of the magnet, along the steel, across the slot and home again
      const lines = range(6, (i) => { const x = -9.4 + 1.56 * i; return [[x, -57], [x, -38.6]]; });
      for (const m of [1, -1]) g.with({ scale: [1, m], alpha: s.field }, () => { for (const L of lines) { g.line(L, { stroke: K.field, thick: 2.6, alpha: 0.22, cap: "round" }).line(L, { stroke: mix(K.field, K.ink, 0.2), thick: 0.7, cap: "round" }); g.poly([[L[0][0], -45.6], [L[0][0] - 1, -48], [L[0][0] + 1, -48]], { fill: mix(K.field, K.ink, 0.4) }); } });
      for (const m of [1, -1]) g.with({ alpha: s.field }, () => { for (const [x, y, c] of [[-24, 70, "N"], [-22, 27, "S"]]) g.with({ at: [x, -m * y], rot: turnedBack(g) }, () => g.type(c, [0, 0], 13, { fill: K.shell, base: "middle", weight: 700, alpha: 0.95 })); });
    }
    // the current in every turn of the coil: coral toward you, mint away. With the field running in to the middle, a current toward you at the top is pushed out, to the right.
    const k = Math.abs(now); for (const m of [-1, 1]) for (let i = 0; i < 9; i++) { const c = [p - 29 + i * 4.2, m * 49.5], away = now * m > 0, tint = away ? K.charge : K.coral; if (k > 0.06) g.glow(c, 5, tint, 0.45 * k); g.circle(c, 1.75, { fill: mix(K.copper, tint, smooth(clamp(k * 1.5))), stroke: K.edge, width: 0.9 }); if (k > 0.15) { const e = 0.85 * k; if (away) g.line([[[c[0] - e, c[1] - e], [c[0] + e, c[1] + e]], [[c[0] - e, c[1] + e], [c[0] + e, c[1] - e]]], { stroke: K.edge, thick: 0.42 }); else g.circle(c, 0.55 * k, { fill: K.edge }); } }
    if (s.push > 0) for (const m of [-1, 1]) { const x = 58, y = m * 47, L = 25 * now, k = s.push * clamp(Math.abs(now) * 5 - 0.6); if (k > 0) g.arrow([x - L / 2, y], [x + L / 2, y], { stroke: K.ink, width: 4, head: 15, alpha: k }); }
    if (s.wire > 0) g.with({ at: [-440 * (1 - s.wire) ** 2, 0] }, () => { // the cable comes in from the side, with the voice inside it
      const X = -470, k2 = 1; g.with({}, () => {
        for (const m of [-1, 1]) { const y = m * lerp(17, -17, s.flip), arc = Math.sin(Math.PI * s.flip) * m * 16, L = through([[X, m * 62], [-170, m * 62], [-116, m * 52], [-88 - Math.abs(arc), y + arc * 0.4], [-66, y]], 12); g.line(L, { stroke: K.edge, thick: 5.4 }).line(L, { stroke: m < 0 ? K.coral : shade(K.board, 0.12), thick: 3.6 }).line(L.map(([a, b]) => [a, b - 0.9]), { stroke: K.ink, thick: 0.8, alpha: 0.35 }); }
      });
      const n = 340, pts = range(n + 1, (i) => { const x = lerp(X, END + 2, i / n), d = END - x; return [x, -46 * wire(d) * smooth(clamp((x - X) / 40))]; }); g.line([[X, 0], [END, 0]], { stroke: K.voice, width: 1, alpha: 0.3 * k2 }); const tint = mix(K.voice, K.field, s.tone); thread(g, K, pts, { thick: 2.6, glow: 1.9, k: k2, color: tint }); g.circle(pts.at(-1), 4.2, { fill: mix(tint, K.ink, 0.5), stroke: K.edge, width: 1, alpha: k2 });
      if (s.tone > 0.5) { const y = -46 * s.amp - 8; g.line([[END, y], [END - s.lam, y]], { stroke: K.ink, width: 1.2, dash: [3, 5], alpha: 0.7 * k2 * (s.tone - 0.5) * 2 }); }
    });
  },
  notes: {
    answer: "Behind the cone sits a coil of wire in the slot of a ring magnet. Current in one direction makes the magnet push the coil out, and current in the other direction pulls it in. The coil is glued to the cone, so the cone copies the wave in the wire and pushes the air the same way.",
    meet: [["Large and small cones", "A large cone moves enough air for low notes. A small, light one can turn around fast enough for high ones, so many boxes hold both."], ["Earphones", "Most hold the same parts, a coil, a magnet and a flatter cone, in a space the size of a fingertip."], ["A loudspeaker as a microphone", "Shout at the cone and the coil moves in the magnet, which pushes current along the wire. Some door intercoms work both ways."], ["The first one", "Chester Rice and Edward Kellogg showed a cone loudspeaker of this kind in 1925."]],
    number: ["343 m", "How far sound gets in one second. A voice from a loudspeaker across the room reaches you after about a hundredth of a second."],
    about: { name: "Loudspeaker", wiki: "https://en.wikipedia.org/wiki/Loudspeaker" }, see: ["electricity/electromagnet", "devices/microphone", "devices/noise-canceling"],
  },
};
/** Keeps lettering upright when the scene is turned for a phone. */
function turnedBack(g) { const m = g.ctx.getTransform?.(); return m ? -Math.atan2(m.b, m.a) : 0; }
