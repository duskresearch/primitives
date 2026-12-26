// The Devices page: one hello, followed in a straight line from a mouth through two phones to an ear.
// Everything stands in one space, seen from one side (VIEW). The line runs along +y at x = 30, which is up to the right on the page.
import { space } from "../../engine/solid.mjs";
import { TAU, add, along, clamp, dist, lerp, polar, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { HEAD, PHONE, VIEW, bit, boxes, capsule, electron, finger, fork, head, hello, loops, loud, number, oven, phone, pins, ripple, sheet, speaker, thread, waveLine } from "./parts.mjs";

// ---- Where things stand. A phone held upright sees the same room from a little farther around, so that the line climbs more steeply.
const TX = PHONE.track, GAP = 640, WAVE = 125, FAR = 304 + GAP, K1 = 1.4, AIR = 190, FINGER = [-14, -52]; // the second phone lies the other way round, so that its antenna faces the first
function room(yaw, oven, ear, lips) {
  const ca = Math.cos(rad(yaw)), sa = Math.sin(rad(yaw)), se = Math.sin(rad(VIEW.pitch)), ce = Math.cos(rad(VIEW.pitch));
  const on = ([x, y, z = 0]) => [x * ca - y * sa, -((x * sa + y * ca) * se + z * ce)]; // where a point in space lies on the page
  const CONE = on([-PHONE.speaker[0], FAR - PHONE.speaker[1], 14]), EAR = add(CONE, ear), LIPS = on([TX, lips, 8]), HOLE = on([TX, -152, 8]);
  return { yaw, on, B: on([0, FAR, 0]), LIPS, HOLE, skin: dist(LIPS, HOLE) / AIR, OVEN: on(oven), CONE, EAR, LIPS2: add(EAR, [K1 * HEAD.ear[0], -K1 * HEAD.ear[1]]) };
}
const WIDE = room(VIEW.yaw, [425, 372, 0], [212, -176], -372), TALL = room(-24, [390, 300, 0], [170, -200], -436);
/** A frame of w by h with a point of the tall room at (u, v) in it, 0 to 1 from the left and from the top. */
const see = (p, w, h, u = 0.5, v = 0.5) => { const c = p.length === 3 ? TALL.on(p) : p; return [c[0] - u * w, c[1] - v * h, w, h]; };

// ---- The message. One hello every five seconds, and each stretch of the path is a stretch of the same wave.
const RATE = 0.2, BOARD = 110, SPEED = BOARD * RATE, STEP = 2.4, EVERY = STEP / SPEED;
const LATE = 0.2; // the loudspeaker is this much of a hello behind the mouth
const voice = (t, d = 0) => loud(RATE * t - d);
const said = (t, d) => hello(RATE * t - d); // d: how many hellos behind the mouth
const onBoard = (G, y) => G.skin + (y + 128) / BOARD, GATE = PHONE.gate[1];
const ROWS = 18, kept = range(ROWS, (i) => hello(0.37 - i / 54)), stream = kept.flatMap((v) => range(8, (c) => bit(number(v), c))); // three swings of the hello, as they stay in the boxes

export default {
  flow: true, live: true, still: 0.9, cover: 0, thumb: 0, strip: [2, 4, 7, 11],
  ask: "Say hello into a phone and your voice turns into electricity. Follow it until it is a voice again.",
  opening: { gate: 146, lid: 90, grid: 0.35, touch: 0, door: 0, near: 0, far: 0, oven: 0, out: 0, slide: 0, reach: 0 },
  frame: [-336, -213, 580, 362], tall: see([0, 0, 40], 292, 420, 0.5, 0.42),
  title: { frame: [-180, -204, 350, 345], tall: see([0, 0, 40], 292, 420, 0.5, 0.42), at: "tl", room: [0.17, 0, 1, 1], tallRoom: [0, 0.2, 1, 1] },
  stops: [
    { say: "A hello leaves the mouth as a ripple: air squeezed, then thinned, over and over. It goes in through a hole no wider than a pinhead.", set: { near: 1 }, frame: [-400, -30, 410, 360], tall: see(TALL.LIPS, 330, 450, 0.5, 0.68), at: "r" },
    { stop: "Feeling", say: "Behind the hole hangs a skin thinner than a hair, drawn far too large here. The ripple shakes it, and the skin pushes charge up and down a wire.", go: 0, set: { near: 1, door: 0.8 }, frame: [-93.5, 66, 48, 47], tall: see([TX, -148, 14], 46, 58, 0.56, 0.42), at: "l" },
    { say: "Touch works on charge too. A finger draws some of it out of a grid hidden in the glass, and the phone knows where you are.", set: { grid: 1, touch: 1 }, frame: [-172, -190, 322, 262], tall: see([0, -6, 40], 226, 330, 0.5, 0.52), at: "r" },
    { stop: "Keeping", say: "A sliver of quartz swings to and fro and keeps time. A chip counts the swings, and at even steps the phone measures the wave and writes down a number.", go: 1, set: { gate: GATE, lid: 1000 }, frame: [-43, 38.5, 72, 60], tall: see([TX, -78, 10], 66, 82, 0.44, 0.42), at: "r" },
    { say: "Record it, and each number is kept as electrons, shut in boxes with no door. They stay there when the power is off.", set: { gate: GATE, lid: 1000 }, frame: [2, -8, 70, 62], tall: see([48, -4, 5], 68, 86, 0.5, 0.46), at: "r" },
    { stop: "Crossing a gap", say: "At the end of the phone, charge rushes to and fro in a strip of metal. Every swing throws off a wave nobody can see, and the hello rides on it.", go: 2, set: { gate: GATE, lid: 1000, reach: 460 }, frame: [-30, -350, 540, 338], tall: see([0, 152, 8], 320, 400, 0.36, 0.72), at: "br", room: [0, 0, 1, 1] },
    { say: "It passes a kitchen, where an oven is full of waves of almost the same length, strong enough to heat soup. (Phones drawn at twice their size.)", set: { gate: GATE, lid: 1000, reach: 700, oven: 1 }, frame: [60, -480, 800, 650], tall: see(TALL.OVEN, 500, 640, 0.52, 0.66), at: "r" },
    { stop: "Giving back", say: "Towers pass the wave on (they are left out here), and it drives the charge in the next phone the same way. Out of the numbers comes the old shape, and the screen draws it in light.", go: 3, set: { gate: GATE, lid: 1000, reach: 700 }, frame: [WIDE.B[0] - 160, WIDE.B[1] - 165, 320, 300], tall: see([0, FAR, 30], 290, 380, 0.5, 0.46), at: "r" },
    { say: "The same wave runs through a coil hung inside a ring magnet. The magnet shoves the coil out and in, and a cone goes with it.", set: { gate: GATE, lid: 1000, reach: 700, out: 1, slide: 1 }, frame: [WIDE.CONE[0] - 46, WIDE.CONE[1] - 50, 84, 78], tall: see(TALL.CONE, 76, 94, 0.52, 0.52), at: "r" },
    { say: "Somebody hears you say hello.", set: { gate: GATE, lid: 1000, reach: 700, far: 1, slide: 1 }, frame: [WIDE.B[0] + 10, WIDE.B[1] - 395, 430, 400], tall: see(TALL.EAR, 330, 420, 0.62, 0.42), at: "l" },
    { say: "The air at this ear moves the way the air at that mouth did.", size: "l", set: { lid: 1000, reach: 700, near: 1, far: 1, oven: 1, slide: 1 }, frame: [-850, -985, 2100, 1325], tall: [-318, -1080, 1050, 1480], at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.18, 1, 1] },
  ],
  draw(g, s, env) {
    const { look: K, t, view } = env, G = env.tall ? TALL : WIDE, { on, LIPS, HOLE, B, CONE, EAR, LIPS2 } = G, D0 = dist(LIPS, HOLE), has = (x0, y0, x1, y1) => view[2] > x0 && view[0] < x1 && view[3] > y0 && view[1] < y1;
    const stand = (o, f) => { const w = space(g, { ...VIEW, yaw: G.yaw, ...o }); f(w); w.done(); };
    const phase = (TAU * t) / 1.6, sway = said(t, G.skin);

    // ---- the mouth and the ripple in the air
    const off = 1 - s.near; if (off < 1) head(g, K, { at: add(LIPS, [-430 * off, 390 * off]), k: K1, open: 3 + 10 * voice(t), lit: 0.4 + 0.6 * voice(t) });
    if (has(-260, 40, 0, 300)) ripple(g, K, LIPS, { dir: Math.atan2(HOLE[1] - LIPS[1], HOLE[0] - LIPS[0]), spread: lerp(0.7, env.tall ? 0.7 : -0.04, s.door), r0: lerp(70, 12, s.near), r1: D0 - 20 * s.door, gap: lerp(2.6, 1.2, s.door), value: (r) => said(t, r / AIR) * 1.4, k: 1 - (env.tall ? 0.75 : 0.7) * s.door });

    // ---- the radio wave lies flat on the ground, under everything that stands there
    if (s.reach > 1 && has(-300, -900, 900, 200)) stand({}, (w) => {
      const a = w.p([-360, 0, 0]), b = w.p([360, 0, 0]), m = (q) => alpha(K.voice, q);
      w.paint([0, 400, 0], () => { for (const l of loops({ wave: WAVE, phase, from: 10, to: Math.min(s.reach, GAP) })) {
        const k = clamp((s.reach - l.r) / 90) * clamp((GAP + 10 - l.r) / 120) * (0.45 + 0.55 * clamp(Math.abs(said(t, l.r / 260)) * 1.6)) * (l.level < 0.3 ? 0.6 : 1); if (k < 0.01) continue;
        const pts = l.pts.map(([x, y]) => w.p([x, 150 + y, 8])), c = w.p([0, 150 + l.r, 8]), at = (x) => add(c, [(b[0] - a[0]) / 720, (b[1] - a[1]) / 720], x);
        g.line(pts, { stroke: g.linear(at(-300), at(270), [[0, m(0)], [0.34, m(0.9 * k)], [0.62, m(0.9 * k)], [1, m(0)]]), thick: Math.max(1.3 * g.px, 1.5) }).line(pts, { stroke: g.linear(at(-280), at(250), [[0, m(0)], [0.35, m(0.16 * k)], [0.62, m(0.16 * k)], [1, m(0)]]), thick: 7 });
      } }, { layer: 0 });
    });

    // ---- the first phone
    if (has(-190, -420, 190, 160)) this.first(g, s, env, { stand, phase, sway, G });
    // ---- the kitchen
    const away = 1 - s.oven, o = add(G.OVEN, [620 * away, 420 * away]); if (away < 1 && has(o[0] - 330, o[1] - 420, o[0] + 330, o[1] + 220)) {
      g.shadow(add(o, [10, 20]), 330, 190, 0.6);
      stand({ yaw: G.yaw + 10, at: o }, (w) => oven(w, K, { swing: 0.35 + 0.65 * Math.abs(Math.sin(phase / 2)), turn: t * 24 }));
    }
    // ---- the listener, then the second phone in front of them
    const gone = 1 - s.far; if (gone < 1) head(g, K, { at: add(LIPS2, [420 * gone, -420 * gone]), k: K1, flip: -1, color: shade(K.skin, -0.2), hair: mix(K.graphite, K.coral, 0.16), bun: 1 });
    if (has(B[0] - 190, B[1] - 200, B[0] + 190, B[1] + 190)) this.second(g, s, env, { stand, phase, G });
    if (s.out + s.far > 0.01 && has(640, -960, 1000, -560)) ripple(g, K, add(CONE, [0, -18 * s.out]), { dir: Math.atan2(EAR[1] - CONE[1], EAR[0] - CONE[0]), spread: lerp(0.62, 0.3, s.far), r0: 22, r1: dist(CONE, EAR) - 6, gap: 2.8, value: (r) => said(t, LATE + r / AIR) * 1.35, k: Math.max(s.far, s.out) });
    if (s.far > 0) g.glow(EAR, 26, K.voice, 0.7 * s.far * voice(t, LATE + dist(CONE, EAR) / AIR));
  },
  /** The numbers on their way along the track, as flashes of light: from y0 to y1, on is how brightly each place shows. */
  flashes(w, K, t, y0, y1, on = () => 1) {
    const { g } = w, gap = 2.2, run = (t * SPEED) / gap, n = Math.floor(run), L = Math.abs(y1 - y0) / gap, d = Math.sign(y1 - y0) * gap;
    w.paint([TX, (y0 + y1) / 2, 5], () => { for (let i = 0; i <= L; i++) { const u = i + run - n, y = y0 + u * d; if (u > L || !stream[(((n - i) % 144) + 144) % 144]) continue; const k = clamp(u / 2) * clamp((L - u) / 2) * on(y); if (k <= 0) continue; const a = w.p([TX, y - 0.8, 6]), b = w.p([TX, y + 0.8, 6]); g.line([a, b], { stroke: K.voice, thick: 5, alpha: 0.2 * k, blend: "screen", cap: "butt" }).line([a, b], { stroke: mix(K.voice, K.ink, 0.35), thick: 1.7, alpha: k, cap: "butt" }); } }, { layer: 1 });
  },
  /** Light that the message throws on what lies under it. */
  spill(g, K, pts, k = 1) { const L = pts.slice(1).reduce((n, p, i) => n + dist(p, pts[i]), 0), n = Math.max(1, Math.round(L / 7)); for (let i = 0; i <= n; i++) g.glow(along(pts, i / n).p, 17, K.voice, 0.15 * k); },

  first(g, s, env, { stand, phase, sway, G }) {
    const { look: K, t } = env, A = PHONE;
    stand({}, (w) => {
      phone(w, K, { door: s.door, mic: false, fork: false, boxes: false });
      const up = 6 * s.door, m = [TX, A.mic[1] + 1 - 10 * s.door, 8 + up]; capsule(w, K, { at: m, r: 7, gap: 5, sway, wire: 26 + 10 * s.door, layer: 1 + 2 * smooth(clamp(s.door * 8)) });
      if (s.door > 0) w.paint([TX, -160, 8], () => { const h = w.p([TX, -152 - 26 * s.door, 8]), q = w.p([m[0], m[1], m[2]]); ripple(g, K, h, { dir: Math.atan2(q[1] - h[1], q[0] - h[0]), spread: 0.85, r0: 2, r1: dist(h, q) - 1.5, gap: 0.9, value: (r) => said(t, G.skin + (r - 30) / 60) * 1.3, k: s.door }); }, { layer: 2.1 });
      fork(w, K, { at: A.fork, bend: Math.sin((TAU * t) / EVERY), layer: 1 });
      boxes(w, K, { at: A.boxes, rows: ROWS, pitch: [3.4, 4], size: [2.7, 3.1, 2], fill: (r, c) => 1 - bit(number(kept[r]), c), layer: 1 });
    });
    stand({}, (w) => {
      // the wave on the wire, up to the gate
      const top = 17, y0 = -119 + 7 * s.door, high = 9.5, wave = (d) => said(t, onBoard(G, y0 + d)) * smooth(clamp(d / 6)); 
      if (s.gate > y0 + 1) { const pts = waveLine(w, [TX, y0, top], [TX, s.gate, top], high, wave); this.spill(g, K, [w.p([TX, y0, 5]), w.p([TX, s.gate, 5])]); thread(g, K, pts, { thick: Math.max(0.9, 2.6 * g.px), glow: 2.2 }); }
      // the gate, then the numbers
      const shown = clamp((60 - s.gate) / 100);
      if (s.gate < 140) {
        const now = Math.floor(t / EVERY), list = range(18, (i) => { const n = now - i, y = GATE + SPEED * (t - n * EVERY); return { y, v: said(n * EVERY, onBoard(G, GATE)), k: clamp((A.boxes[1] - 1 - y) / 4) * clamp((y - s.gate) / 1.5 + (s.gate <= GATE + 0.01 ? 1 : 0)) }; }).filter((q) => q.k > 0);
        pins(w, K, { x: TX, z: 5, list, base: 12, high, figures: shown, size: 1.9, r: 0.62, layer: 1 });
        pins(w, K, { x: TX, z: 5, list: kept.map((v, i) => ({ y: A.boxes[1] + 1.5 + 4 * i, v, k: clamp((A.boxes[1] + 4 * i - s.gate) / 6) })), base: 12, high, figures: shown, size: 2.3, r: 0.7, layer: 1 });
        this.flashes(w, K, t, 34, 146, (y) => clamp((y - s.gate) / 6)); // read out again, one box after another
      }
      // the strip that sends it off
      w.paint([0, 150, 16], () => {
        const k = clamp(s.reach / 200), a = w.p([-48, 149.5, 16]), b = w.p([48, 149.5, 16]); if (k > 0) g.beam([a, b], K.voice, { thick: 2.2, glow: 1.4, alpha: 0.75 * k });
        if (k > 0) for (let i = 0; i < 15; i++) { const x = -42 + 6 * i; electron(g, K, w.p([x + 11 * Math.sin(phase) * Math.cos((x / 96) * Math.PI), 149.5, 16.4]), 1.7, { k, glow: 0.4 }); }
      }, { layer: 2 });
    });
    if (s.lid < 999) stand({}, (w) => sheet(w, K, { at: [0, 0, 14 + s.lid], grid: s.grid, touch: [[FINGER[0], FINGER[1], s.touch]] }));
    if (s.touch > 0) {
      const at = G.on([FINGER[0], FINGER[1], 17 + s.lid]), away = 1 - s.touch, tip = add(at, [-520 * away, -330 * away]);
      g.with({ alpha: s.touch }, () => g.shadow(add(at, [-8, 8]), 26, 13, 0.55)); finger(g, K, { tip: add(tip, polar(9, 0.55)), angle: Math.PI + 0.55, k: 1.9, press: s.touch });
    }
  },

  second(g, s, env, { stand, phase, G }) {
    const { look: K, t } = env, A = PHONE, view = { yaw: G.yaw + 180, at: G.B }, lift = 24 * s.out, push = said(t, LATE), k = clamp((s.reach - GAP) / 60);
    stand(view, (w) => {
      phone(w, K, { speaker: false }); speaker(w, K, { at: A.speaker, r: 13.5, lift, push: push * (0.4 + 0.6 * s.out), run: 0.5 * push, layer: 1 + 2 * smooth(clamp(s.out * 8)) });
      w.paint([0, 150, 16], () => { // the strip that catches the wave
        if (k <= 0) return; g.beam([w.p([-48, 149.5, 16]), w.p([48, 149.5, 16])], K.voice, { thick: 2.2, glow: 1.2, alpha: 0.6 * k });
        for (let i = 0; i < 15; i++) { const x = -42 + 6 * i; electron(g, K, w.p([x - 11 * Math.sin(phase - (TAU * GAP) / WAVE) * Math.cos((x / 96) * Math.PI), 149.5, 16.4]), 1.7, { k, glow: 0.4 }); }
      }, { layer: 2.6 });
      if (k > 0) this.flashes(w, K, t, 146, 40, () => k);
    });
    stand(view, (w) => { // out from under the screen, around the corner and up to the coil
      const v = (d) => said(t, LATE - (120 - d) / BOARD), z = 15, a = [TX, -40, z], b = [TX, -106, z], c = [-20, -118, z];
      this.spill(g, K, [w.p([TX, -40, 5]), w.p([TX, -106, 5]), w.p([-20, -118, 5])], k);
      thread(g, K, [...waveLine(w, a, b, 7, v), ...waveLine(w, b, c, 7, (d) => v(66 + d) * smooth(clamp((51 - d) / 8)))], { thick: Math.max(0.9, 2.6 * g.px), glow: 2.2, k });
    });
    stand(view, (w) => sheet(w, K, { at: [0, 84 * s.slide, 14 + lerp(58, 20, s.slide)], lit: 1, draw: (g) => {
      g.line([[0, -118], [0, 128]], { stroke: K.voice, width: 1, alpha: 0.35 * k });
      thread(g, K, range(260, (i) => { const u = i / 259; return [46 * said(t, u * 1.25) * smooth(clamp(Math.min(u, 1 - u) * 14)), lerp(-118, 128, u)]; }), { thick: 2.4, glow: 1.6, k });
    } }));
  },
};
