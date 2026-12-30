import { add, clamp, lerp, perp, phase, rad, range, through, turn, unit } from "../../engine/math.mjs";
import { strands } from "./_knitting.mjs";
import { N, REST, TOP, cuff, rings, spot, woodenHand } from "./_rib.mjs";

// A cuff is a strip of cloth that folds. The strip keeps its length, so its width is a matter of how far the folds are open.
const GONE = -1700, TIP = [-51, TOP - 13], ghost = (() => { const r = rings(0, null); return range(N * 10 + 1, (i) => { const [x, y] = spot(r, i / 10, 0, 0); return [x, -y]; }); })();
const lean = (s, env) => (env.tall ? 0 : rad(s.lean));
/** The hand comes and goes only while we look from the side: it waits until the view has come down, and it is out before the view goes up. */
const arm = (s) => { const u = clamp((s.hand - GONE) / (-560 - GONE)), v = clamp((u - 0.4) / 0.6); return { hand: u < 1 ? lerp(GONE, -560, v * v * (3 - 2 * v) + 0.6 * (v ** 3 - v * v)) : s.hand, pitch: lerp(s.pitch, 16, phase(u, 0, 0.5)) }; };
const wide = (s) => (Math.max(...rings(s.pull, s.hand > GONE ? s.hand : null).map((r) => r.f.wide)) / REST).toFixed(1);
export default {
  ask: "Why does a cuff stretch over your hand, then close around your wrist?",
  opening: { pull: 0, pitch: 16, hand: GONE, far: 0, lean: 0, ghost: 0, names: 0, curl: 0 },
  frame: [-330, -330, 660, 660], tall: [-300, -330, 600, 760],
  title: { set: { hand: -110, lean: -44 }, frame: [-626, -690, 1050, 960], tall: [-330, -830, 660, 1130], room: [0.12, 0.02, 0.94, 0.96] },
  beats: [
    { say: "Push your hand in and the cuff opens wide. Once the thumb is through, it closes again.", at: "r", set: { hand: -520 }, frame: [-400, -430, 800, 830], tall: [-330, -470, 660, 900] },
    { say: "The yarn hardly stretches at all. To see what gives, take the hand away and look down into the cuff.", at: "l", set: { pitch: 56, far: 0.5 }, frame: [-190, -220, 380, 420], tall: [-180, -230, 360, 480] },
    { say: "Seen from above,\nthe cuff is a star\nof eight folds.", at: "l", size: "l", set: { pitch: 90, far: 1 }, frame: [-160, -162, 320, 324], tall: [-150, -176, 300, 352] },
    { say: "Pull, and the folds open flat. It is the same cloth with the same stitches, and the ring is about twice as wide.", at: "r", set: { pitch: 90, far: 1, pull: 1, ghost: 1 }, frame: [-275, -270, 550, 540], tall: [-222, -272, 444, 560] },
    { say: "In the light columns, called knit, the loops come toward you. In the dark ones, called purl, they go away from you.", at: "r", set: { pitch: 6, pull: 0.92, names: 1 }, frame: [16, 76, 242, 190], tall: [-60, 66, 220, 300], room: [0, 0, 0.625, 1] },
    { say: "Yarn that is bent pushes to straighten. That push curls a knit column one way and a purl column the other way.", at: "br", set: { pitch: 90, far: 0.6, pull: 0.5, curl: 1 }, frame: [-96, 66, 306, 166], tall: [-72, 62, 160, 150] },
    { say: "Side by side, the two curls fold the cloth. Your hand forced the folds open. At the wrist nothing does, so they close.", at: "l", set: { hand: -110 }, frame: [-330, -330, 660, 800], tall: [-300, -520, 600, 960] },
  ],
  play: { say: "Slide the hand through the cuff, and find the place where the folds open widest.", at: "bl", set: { hand: -250, lean: -76 }, frame: [-900, -440, 1520, 830], tall: [-330, -860, 660, 1330] },
  handles: [
    { key: "pull", min: 0, max: 1, label: "How far the cuff is pulled open", from: 4, to: 4, value: (s) => `The cuff is ${wide(s)} times as wide as when nothing pulls it`, at: (s) => { const [x, y] = spot(rings(s.pull, null), 1, 0, 0); return [x, -y + 12]; } },
    { key: "hand", min: -560, max: -60, label: "How far the hand is through the cuff", from: 8, value: (s) => `The widest part of the cuff is open to ${wide(s)} times its resting width`, at: (s, env) => turn([TIP[0], -(TIP[1] + s.hand) * Math.cos(rad(s.pitch)) + 24], lean(s, env)) },
  ],
  draw(g, s, env) {
    const { look } = env, a = lean(s, env), { hand, pitch: P } = arm(s), pitch = rad(P), on = hand > GONE + 1, R3 = rings(s.pull, on ? hand : null), { back, front } = cuff(look, R3, pitch, s.names);
    const c = [[env.view[0], env.view[1]], [env.view[2], env.view[1]], [env.view[2], env.view[3]], [env.view[0], env.view[3]]].map((p) => turn(p, -a)), X = c.map((p) => p[0]), Y = c.map((p) => p[1]);
    const o = { view: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], turn: a, soft: false, eye: s.far > 0.01 ? [0, 0, 900 / s.far] : undefined, step: g.px > 0.7 ? 9 : 5, quick: env.moving ? (env.weak ? 2 : 1) : 0 }; if (o.quick > 1) o.step *= 3; // hundreds of stitches move at once: on the move in longer pieces, and on a slow machine without the finest marks. At rest everything is there
    g.with({ rot: a }, () => { if (s.names < 1) g.with({ alpha: 1 - s.names }, () => strands(g, look, back, o)); if (on) woodenHand(g, look, hand, pitch); strands(g, look, front, o); });
    if (s.ghost > 0) g.line(ghost, { stroke: look.ink, width: 1.6, dash: [5, 6], alpha: s.ghost });
    const arcs = s.curl * phase(P, 70, 90); if (arcs > 0) for (const [u, k, name] of [[1, 1, "Knit"], [3, -1, "Purl"], [-1, -1, env.tall ? "" : "Purl"]]) { // the bend of the cloth itself, drawn a little way off
      const at = (v, d) => { const q = spot(R3, v, 0, 0), e = spot(R3, v + 0.02, 0, 0), n = perp(unit([e[0] - q[0], -(e[1] - q[1])])); return add([q[0], -q[1]], n, d * k); }, l = through(range(9, (i) => at(u + lerp(-0.86, 0.86, i / 8) * (0.4 + 0.6 * arcs), 17)), 8);
      g.line(l.slice(6, -6), { stroke: look.madder, thick: 1.8, alpha: arcs, cap: "butt" }).arrow(l[7], l[0], { stroke: look.madder, thick: 1.8, alpha: arcs }).arrow(l.at(-8), l.at(-1), { stroke: look.madder, thick: 1.8, alpha: arcs }).label(name, k > 0 ? at(u + 0.6, 30) : at(u, -26), { size: 17, bold: true, alpha: arcs });
    }
  },
  notes: {
    answer: "A ribbed cuff is folded. Its columns of knit and purl stitches, together called rib stitch, curl in opposite directions, so the cloth pleats like a fan and this ring is about half as wide as it could be. Your hand opens the folds. At the wrist nothing holds them open, and the bent yarn closes them.",
    meet: [["Socks and hats", "The top of a sock and the brim of a knitted hat are ribbed for the same reason. They have to pass something wide and then hold something narrow."], ["T-shirts", "Look closely at the neck band. It is a tiny rib, knitted by machine, and it opens for your head and closes again."], ["A cut T-shirt", "Cut a T-shirt across and the edge rolls up by itself. That is the curl of plain knitting with no purl columns to answer it."]],
    number: ["1/2", "About how wide this cuff is at rest, measured against the same stitches pulled flat."],
    wrong: ["A cuff stretches because its yarn is stretchy.", "Wool gives a little, but most of the stretch is folds opening and loops changing shape. A rib knitted in stiff cotton still opens and closes."],
    about: { name: "Ribbing (knitting)", wiki: "https://en.wikipedia.org/wiki/Ribbing_(knitting)" }, see: ["textiles/knit-stitch", "textiles/purl-stitch", "mechanics/spring"],
  },
};
