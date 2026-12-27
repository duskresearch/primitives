import { TAU, clamp, lerp, mod, phase, rad, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { KNIFE, VIEW, coil, electron, fieldAt, knife, route, slab, wire } from "./parts.mjs";
import { BAR, FOOT, R, TRAY, TURNS, WOUND, face, filings, nails, nailShadows, nearest, slice } from "./_electromagnet.mjs";

const CV = Math.cos(rad(VIEW.pitch)), stub = { look: { ink: "#000", edge: "#000" } }, stand = (g, at, more) => space(g ?? stub, { ...VIEW, at, ...more });
const SW = [-740, 0], CARD = [-360, -1180], TOP = [-R, -(FOOT + WOUND) * CV], END = [-R, -FOOT * CV], UP = 640; // UP: how far the bar can be drawn out of the coil
const DOWN = route([[CARD[0], -3400], [CARD[0], TOP[1]], TOP], 44), TALL = [-4, 304], tL = stand(null, TALL).p(KNIFE.left), tR = stand(null, TALL).p(KNIFE.right);
/** On a wide screen the switch stands to the left, on a phone below the tray. to: from the coil to the switch. out: from there to the battery. */
const wide = (away) => { const sw = [SW[0] - 700 * away, SW[1]], w = stand(null, sw), l = w.p(KNIFE.left), r = w.p(KNIFE.right); return { sw, flow: -1, rx: 262, to: route([END, [r[0] + 60, END[1]], [r[0] + 60, r[1]], r], 44), out: [l, [-4000, l[1]]] }; };
const PHONE = { sw: TALL, flow: 1, rx: 186, to: route([END, [-232, END[1]], [-232, tL[1]], tL], 44), out: [tR, [4000, tR[1]]] };
const plan = (env, away = 0) => (env?.tall ? PHONE : wide(away)), LAP = (u, rx) => [rx * Math.cos(u * TAU), -455 + 300 * Math.sin(u * TAU)];
/** The magnetism at a point beside the bar: a south end on top, a north end below, and a little of the Earth's. */
const dip = (p, amp) => fieldAt(p, [{ at: [0, -BAR.z0 * CV], q: 6e5 * amp }, { at: [0, -BAR.z1 * CV], q: -6e5 * amp }], [-1, 0]);
const RING = range(12, (i) => ((i + 0.38) / 12) * TAU);
/** Everything the hand can change follows from the blade and from the moment it left or met its jaws. */
function now(s, env) {
  if (s.hand < 0.99) return { amp: s.amp, fall: s.fall };
  const on = s.open < 0.06, dt = s.flip > 0 && env.t - s.flip * 1e5 > 1e-6 ? env.t - s.flip * 1e5 : 99;
  return on ? { amp: phase(dt, 0, 0.12), fall: 1 - phase(dt, 0.04, 0.42) } : { amp: 1 - phase(dt, 0, 0.12), fall: clamp(dt / 0.55) };
}

export default {
  ask: "No magnet sticks to copper. So how does a coil of copper wire pick up a bunch of nails?",
  live: true, still: 2.1,
  opening: { amp: 1, open: 0, fall: 0, card: 0, lift: 0, carry: 0, lap: 0.87, away: 0, hand: 0, flip: 0 },
  frame: [-200, -640, 400, 640], tall: [-185, -620, 370, 640],
  title: { set: { away: 1 }, frame: [-150, -492, 300, 412], tall: [-165, -600, 330, 560], room: [0.53, 0, 1, 1] },
  beats: [
    { say: "Open the switch, and every nail drops. Close it, and they leap back up to the iron bar.", set: { amp: 0, open: 1, fall: 1 }, frame: [-960, -650, 1160, 700], tall: [-262, -640, 500, 1000], at: "tl", room: [0.02, 0.05, 0.99, 0.95], tallRoom: [0, 0.16, 1, 0.97] },
    { say: "Follow the wire up to a card with twelve compasses on it. No charge flows along it yet, and every needle points north.", set: { amp: 0, open: 1, fall: 1 }, frame: [-590, -1360, 460, 360], tall: [-590, -1450, 460, 560], at: "l" },
    { say: "Send charge down the wire and the needles swing into a ring. Moving charge makes magnetism, and it circles the wire.", frame: [-590, -1360, 460, 360], tall: [-590, -1450, 460, 560], at: "l" },
    { say: "Wind the wire into a coil, cut in half here on a card of iron dust. Inside it the circles from every turn run the same way, so they add up.", set: { fall: 1, card: 1, lift: 1 }, frame: [-205, -672, 410, 400], tall: [-194, -760, 388, 575], at: "r" },
    { say: "The iron bar still hangs above. Iron is full of tiny magnets. They point every way, so they cancel, and the bar picks up nothing.", set: { amp: 0, open: 1, fall: 1, card: 1, lift: 1 }, frame: [-66, -1136, 132, 104], tall: [-56, -1164, 112, 160], at: "r" },
    { say: "Lower it into the coil, and the coil lines them up. Now they all pull the same way, many times harder than the coil could alone.", set: { card: 1 }, frame: [-202, -655, 404, 350], tall: [-150, -680, 300, 420], at: "r" },
    { say: "Each nail turns\ninto a magnet and\nholds the next.", size: "l", set: { away: 1 }, frame: [-150, -352, 300, 235], tall: [-140, -400, 280, 330], room: [0.034, 0.07, 0.64, 0.945], at: "tr" },
    { say: "Stop the charge, and most of the tiny magnets in the iron turn every way again. Their pulls cancel, and the nails fall.", set: { amp: 0, open: 0.8, fall: 0.62 }, frame: [-270, -440, 500, 490], tall: [-240, -470, 480, 850], at: "r" },
  ],
  play: { say: "Swing the switch open and shut. Then carry the compass once around the coil and count how often its needle turns.", set: { hand: 1, carry: 1, open: 0, fall: 0, amp: 1 }, frame: [-1070, -830, 1400, 880], tall: [-262, -850, 510, 1210], at: "tl", room: [0.02, 0.03, 0.99, 0.96], tallRoom: [0, 0.16, 1, 0.98] },
  handles: [
    { key: "open", min: 0, max: 1, label: "Switch, from shut to open", from: 9, value: (s) => (s.open < 0.06 ? "Shut, the iron is a magnet and the nails hang from it" : `${Math.round(s.open * 62)} degrees open, the nails lie on the tray`), keeps: true, at: (s, env) => { const w = stand(null, plan(env).sw); return w.p(KNIFE.tip(s.open)); },
      drag: (p, s, env) => { const a = stand(null, plan(env).sw).p([-78, 0, 52]), v = clamp(Math.atan2((a[1] - p[1]) / CV, p[0] - a[0]) / rad(62)); return v < 0.06 !== s.open < 0.06 ? { open: v, flip: env.t / 1e5 } : { open: v }; } },
    { key: "lap", min: 0, max: 1, label: "Compass, around the coil", from: 9, value: (s, env) => { const p = LAP(s.lap, plan(env).rx), f = dip(p, now(s, env).amp); return `${["Right of", "Below", "Left of", "Above"][Math.round(s.lap * 4) % 4]} the coil, the red end points ${["right", "down", "left", "up"][Math.round(mod(Math.atan2(f[1], f[0]) / TAU, 1) * 4) % 4]}`; }, keeps: true, at: (s, env) => LAP(s.lap, plan(env).rx), drag: (p, s, env) => mod(Math.atan2((p[1] + 455) / 300, p[0] / plan(env).rx) / TAU, 1) },
  ],
  draw(g, s, env) {
    const { look: K, t, view: v } = env, { amp, fall } = now(s, env), run = (mod(t * 5 + 0.5, 1) - 0.5) * clamp((amp - 0.35) * 5), { sw, flow, rx, to: back, out } = plan(env, s.away);
    const see = (x0, y0, x1, y1) => v[2] > x0 && v[0] < x1 && v[3] > y0 && v[1] < y1, inView = (p, m = 14) => p[0] > v[0] - m && p[0] < v[2] + m && p[1] > v[1] - m && p[1] < v[3] + m;
    const w = stand(g, [0, 0]), P = (x, z) => [x, -z * CV], edge = lerp(Math.max(v[2], 300) + 60, -200, phase(s.card, 0.32, 1)), low = 760 * phase(s.away, 0.45, 1), bar = BAR.z0 + UP * s.lift;

    // ---- the card with twelve compasses, and the wire that runs down through it
    wire(g, K, out, { run }); wire(g, K, DOWN, { run });
    if (see(-590, -1400, -130, -960)) {
      const c = space(g, { yaw: 0, pitch: 46, at: CARD }); c.shadow([0, 0, -60], 215, 200, 0.4);
      c.cylinder({ at: [0, 0, -9], r: 214, h: 9, color: K.porcelain, n: 96, rim: 0.03 }).done();
      for (const a of [...RING].sort((p, q) => Math.sin(q) - Math.sin(p))) {
        const x = 146 * Math.cos(a), y = 146 * Math.sin(a), e = 0.17, f = [-Math.sin(a), Math.cos(a) + e], north = -Math.PI / 2, ring = Math.atan2(-f[1], f[0]), k = amp + 0.13 * Math.sin(amp * Math.PI) * (1 - amp);
        g.ellipse(c.p([x + 5, y - 5, 0]), 35, 26, { fill: K.shadow, alpha: 0.4 }); c.cylinder({ at: [x, y, 0], r: 33, h: 10, color: K.brass, n: 40 }).done();
        c.decal([x, y, 10], [1, 0, 0], [0, -1, 0], (h) => face(h, K, 33, north + nearest(north, ring) * k)); c.done();
      }
      g.ellipse(CARD, 13, 9.5, { fill: shade(K.porcelain, -0.75), stroke: K.edge, width: 1 });
      g.with({ clip: [[CARD[0] - 40, -3400], [CARD[0] + 40, -3400], [CARD[0] + 40, CARD[1] + 3], [CARD[0] - 40, CARD[1] + 3]] }, () => wire(g, K, DOWN, { run }));
    }

    // ---- switch, tray, nails and coil
    wire(g, K, back, { run });
    const blade = () => { if (!see(sw[0] - 190, sw[1] - 330, sw[0] + 200, sw[1] + 60)) return; const q = stand(g, sw); q.shadow([6, -6, 0], 200, 66, 0.5); knife(q, K, { open: s.open, run: flow * run }); q.done(); };
    const cord = (z) => { const e = P(0, z + 356); g.cord([[0, -3400], [0, e[1] - 12]], 9, shade(K.porcelain, -0.25), { twist: 9 }); g.circle(e, 15, { stroke: K.edge, thick: 8.5 }).circle(e, 15, { stroke: K.brass, thick: 6.5 }).arc(e, 15, 3.4, 4.6, { stroke: shade(K.brass, 0.5), width: 1.4 }); };
    if (edge > -190 && see(-230, -3400, 230, 90)) {
      const all = () => {
        if (see(-230, -500, 230, 90)) { const q = stand(g, [0, low]); q.shadow([8, -8, 0], 232, 118, 0.55); slab(q, { size: [380, 200, TRAY], r: 26, color: K.porcelain }); q.done(); nailShadows(g, K, w, fall); nails(g, K, w, fall, true); }
        cord(bar); const c = stand(g, [0, 0]), over = 21.1, rod = (a, b) => b > a && c.cylinder({ at: [0, 0, a], r: BAR.r, h: b - a, color: K.iron, rim: 0.06 });
        rod(bar, Math.min(bar + 340, FOOT - over)); rod(Math.max(bar, FOOT + WOUND + over), bar + 340); coil(c, K, { at: [0, 0, FOOT], run, core: null }); c.done();
        nails(g, K, w, fall, false);
      };
      s.card > 0.001 ? g.with({ clip: [[v[0] - 9, v[1] - 9], [edge, v[1] - 9], [edge, v[3] + 9], [v[0] - 9, v[3] + 9]] }, all) : all();
    }

    // ---- to the right of the card's edge everything is cut in half
    if (s.card > 0.001) {
      const y0 = -712, y1 = 220, x1 = edge + 400;
      g.rect(edge + 7, y0 + 10, 400, y1 - y0, { fill: K.shadow, alpha: 0.5 }).rect(edge, y0, 400, y1 - y0, { fill: K.porcelain, stroke: K.edge, width: 1.4 });
      const cut = (c) => { if (!inView(c)) return; g.circle([c[0] + 1.5, c[1] + 2], 8, { fill: K.shadow, alpha: 0.4 }).circle(c, 7.6, { fill: shade(K.copper, -0.05), stroke: K.edge, width: 1.3 }).arc(c, 5.9, 2.9, 5, { stroke: shade(K.copper, 0.55), width: 1.2 }); electron(g, K, c, 3.8, { glow: 0.4 * amp }); };
      g.with({ clip: [[edge, y0 - 3000], [v[2] + 90, y0 - 3000], [v[2] + 90, y1], [edge, y1]] }, () => {
        g.with({ clip: [[edge, y0], [x1, y0], [x1, y1], [edge, y1]] }, () => {
          filings(g, K, P, amp, 1 - smooth(clamp(s.lift * 1.6)), inView);
          const by = [[-1, TURNS + 1, 0], [1, TURNS, 0.5]];
          for (const [side, n, o] of by) for (let k = 0; k < n; k++) cut(P(side * R, FOOT + WOUND * (1 - (k + o) / TURNS)));
        });
        cord(bar); slice(g, K, P, bar, amp * (1 - smooth(clamp(s.lift * 1.5))), inView);
      });
      wire(g, K, DOWN, { run }); wire(g, K, back, { run }); if (edge < -R - 9) { cut(TOP); cut(END); } // the sliced end of each lead
    }
    blade();
    // ---- the reader's compass
    if (s.carry > 0) {
      const p = LAP(s.lap, rx), q = [p[0] + (1 - smooth(s.carry)) * (v[2] - p[0] + 80), p[1]], f = dip(p, amp);
      g.circle([q[0] + 5, q[1] + 8], 49, { fill: K.shadow, alpha: 0.5 }); g.with({ at: q }, () => face(g, K, 48, Math.atan2(f[1], f[0])));
    }
  },
  notes: {
    answer: "Charge moving through a wire makes magnetism that circles the wire. In a coil, the circles from every turn run the same way through the middle and add up. That turns the tiny magnets inside an iron bar until they all point one way, and the iron pulls hard. Stop the charge and the pull stops.",
    meet: [
      ["Scrapyard cranes", "A flat electromagnet lifts a whole car body. The driver lets go of it by switching off the current."],
      ["Doorbells", "In a mechanical doorbell, the button sends charge through a coil, and the coil throws an iron rod against the chime."],
      ["MRI scanners", "The tunnel is lined with coils kept near −269 °C. At that temperature their wire has no resistance, so the current keeps going without a push."],
      ["Loudspeakers", "A coil on the paper cone sits next to a fixed magnet, which pushes and pulls it as the current in the coil runs back and forth. The cone shakes, and you hear it."],
    ],
    number: ["20×", "In the 1820s William Sturgeon showed one of the first electromagnets, a bent iron bar with 18 turns of wire. It weighed about 200 grams and lifted about 4 kilograms, 20 times its own weight."],
    wrong: ["The electricity goes into the iron and makes it magnetic.", "The charge stays in the copper. Only its magnetism reaches the iron, and that is enough to line up the tiny magnets already in there."],
    about: { name: "Electromagnet", wiki: "https://en.wikipedia.org/wiki/Electromagnet" }, see: ["electricity/relay", "objects/toaster", "electricity/motor"],
  },
};
