// A roof of cloth, held by four masts. The model and its numbers are in _tension-roof.mjs. 100 units are 1 meter.
// Red and blue are drawn at the field's width on the masts and cables. Threads and wind, which are measured by the meter, are drawn eight times as wide.
import { add, clamp, lerp, part, phase, range } from "../../engine/math.mjs";
import { alpha } from "../../engine/color.mjs";
import { force, shove } from "./parts.mjs";
import { MID, PULL, R, RISE, base, cloth, corner, eye, gives, height, mast, papers, people, rain, rim, thread, weave } from "./_tension-roof.mjs";

const GUST = 0.05, WIDE = 8;                       // tons of wind on a square meter: a storm of 100 kilometers an hour
const from = (s, env) => (env?.tall ? eye(s.yaw + s.turn, s.pitch + s.tilt) : eye(s.yaw, s.pitch)); // on a tall screen you stand nearer to a corner, and higher

export default {
  ask: "How can a roof made of cloth stand up to a storm?",
  live: true, still: 3,
  // yaw, pitch: where you stand, and turn, tilt: how much further round and higher on a tall screen. h: how far two corners are up and the other two down. load: the storm, down (+) or up (-). gale: how much it comes and goes
  // ghost: the cloth fades to leave its threads. hang, arch: the pull in the two sets of threads. hold: the pull and push in cables and masts
  // one, two: a single thread, and the two that cross in the middle. air: the rain
  opening: { yaw: 32, pitch: 24, turn: 8, tilt: 14, h: RISE, load: 0, gale: 0, flap: 0, ghost: 0, hang: 0, arch: 0, press: 0, hold: 0, one: 0, two: 0, weave: 0, air: 0 },
  frame: [-1300, -900, 2600, 1500], tall: [-900, -900, 1800, 1500],
  title: { at: "tl", set: { load: -1, gale: 1, flap: 0.5, air: 1 }, frame: [-1120, -790, 2240, 1280], tall: [-600, -800, 1200, 1300], room: [0.26, 0.2, 1.02, 1], tallRoom: [0, 0.24, 1, 1] },
  beats: [
    { say: "Pull a cloth flat between four masts, as tight as it will go. A storm still gets under it, and it heaves and flaps.", at: "tl", room: [0, 0.14, 1, 1], tallRoom: [0, 0.22, 1, 0.96], set: { yaw: 14, pitch: 19, turn: 26, h: 0, flap: 1, load: -1.8, gale: 0.6, air: 1 }, frame: [-1280, -760, 2560, 1230], tall: [-590, -650, 1180, 1200] },
    { say: "Look at one thread. While it is straight it can only pull sideways. It cannot hold anything up until it has sagged.", at: "tl", room: [0, 0.2, 1, 1], tallRoom: [0, 0.22, 1, 0.96], set: { yaw: 9, pitch: 3, turn: 31, tilt: 8, h: 0, load: 2, ghost: 1, one: 1, press: 1 }, frame: [-800, -700, 1600, 800], tall: [-580, -620, 1160, 900] },
    { say: "So raise two corners and pull the other two down. The cloth takes the shape of a saddle, and no part of it is flat.", at: "tl", room: [0, 0.16, 1, 1], tallRoom: [0, 0.22, 1, 0.98], set: { yaw: 24, pitch: 31, turn: 16, tilt: 15 }, frame: [-1240, -746, 2480, 1464], tall: [-590, -700, 1180, 1550] },
    { say: "The threads between the two high corners hang like the cables of a bridge. When a gust presses on the roof, they hold it up.", at: "tl", room: [0, 0.2, 1, 1], tallRoom: [0, 0.22, 1, 0.98], set: { yaw: 9, pitch: 9, turn: 11, tilt: 19, hang: 1, load: 2, press: 1 }, frame: [-860, -760, 1720, 960], tall: [-690, -660, 1380, 1000] },
    { say: "The threads that cross them bend the other way. When a gust lifts the roof, they hold it down.", at: "tr", room: [0, 0.13, 1, 1], tallRoom: [0, 0.22, 1, 0.98], set: { yaw: 99, pitch: 4, turn: 21, tilt: 4, arch: 1, load: -2, press: 1 }, frame: [-860, -800, 1720, 980], tall: [-645, -660, 1290, 1050] },
    { say: "Where two threads cross, one pulls up and the other pulls down. Each keeps the other tight.", at: "tl", room: [0.1, 0.12, 1, 1], tallRoom: [0, 0.16, 1, 0.98], set: { yaw: 34, pitch: 28, turn: 0, tilt: 0, ghost: 1, two: 1 }, frame: [-620, -690, 1180, 640], tall: [-500, -720, 1000, 800] },
    { say: "You can't move one thread without stretching another.", size: "l", at: "bl", room: [0, 0, 1, 1], set: { yaw: 34, pitch: 52, turn: 0, tilt: 0, two: 1, weave: 1 }, frame: [-105, -315, 210, 131], tall: [-52, -338, 104, 146] },
    { say: "The pull runs out along the edges to the four corners. There the masts push up, and cables tie them to the ground.", at: "tl", room: [0, 0.1, 1, 1], tallRoom: [0, 0.22, 1, 0.96], set: { yaw: 40, pitch: 8, turn: 10, tilt: 22, hold: 1 }, frame: [-1130, -780, 2260, 1000], tall: [-740, -690, 1480, 1000] },
    { say: "The cloth is curved two ways at once. Push it down or lift it up, and half of its threads are already pulling back.", at: "tr", room: [0, 0.13, 1, 1], tallRoom: [0, 0.22, 1, 0.98], set: { yaw: 116, turn: 18, pitch: 20, load: -1.8, gale: 1, flap: 0.4, hang: 1, arch: 1, press: 1, air: 1 }, frame: [-970, -850, 2320, 1330], tall: [-620, -700, 1240, 1300] },
  ],
  play: { say: "This cloth is almost flat. Let it blow, then drag the corner up until the storm hardly shakes the roof.", at: "tl", room: [0, 0.16, 1, 1], tallRoom: [0, 0.2, 1, 0.88], set: { yaw: 24, pitch: 24, turn: 16, h: 30, load: 0, gale: 0, flap: 1, hang: 0, arch: 0, press: 0, air: 0 }, frame: [-1240, -789, 2480, 1400], tall: [-640, -600, 1280, 1300] },
  handles: [{ key: "h", min: 0, max: RISE, label: "How high two of the corners are, and how low the other two", from: 10, value: (s) => `Two corners are ${(s.h / 100).toFixed(1)} m up and two are ${(s.h / 100).toFixed(1)} m down. The storm moves the middle of the cloth ${Math.round(Math.abs(gives(s.h, 1.1 * GUST).w))} cm`, keeps: true, at: (s, env) => from(s, env).at([R, 0, MID + s.h]), drag: (p, s, env) => { const V = from(s, env); return (V.at([R, 0, MID])[1] - p[1]) / V.cp; } }],
  buttons: [{ name: "gust", label: "Let it blow", from: 10, lasts: 14 }],
  thumb: 0, strip: [1, 3, 7, 8],
  draw(g, s, env) {
    const { look, t } = env, blow = env.since.gust ?? Infinity, storm = blow < 14 ? phase(blow, 0, 0.7) * (1 - phase(blow, 12, 14)) : 0, V = from(s, env);
    const swing = Math.sin((t - 3) * 1.9 + 2.2), beat = Math.sign(swing) * Math.abs(swing) ** 0.6, peak = Math.abs(s.load) + storm * 1.1, load = s.load * lerp(1, beat, s.gale) - (storm ? storm * 1.1 * Math.cos(blow * 2.6) : 0), G = gives(s.h, load * GUST), o = { h: s.h, w: G.w, flap: s.flap * Math.abs(gives(s.h, peak * GUST).w) * 0.45, t, ghost: s.ghost, hang: Math.max(s.hang, storm), arch: Math.max(s.arch, storm), tons: [G.hang, G.arch], wide: WIDE, shade: (1 - s.ghost * 0.7) * (1 - 0.45 * Math.max(s.air, storm)) };
    const ks = range(4).sort((a, b) => V.back(corner(b, 0).top) - V.back(corner(a, 0).top)), far = ks.filter((k) => V.back(corner(k, 0).top) > 0), nigh = ks.filter((k) => !far.includes(k)), across = Math.max(env.view[2] - env.view[0], env.view[3] - env.view[1]), close = phase(s.weave, 0.55, 0.8) * (1 - phase(across, 300, 430)), air = Math.max(s.air, storm);
    const post = (k) => { mast(g, look, V, k, s.h); if (s.hold <= 0) return; const c = corner(k, s.h), top = V.at(c.top); force(g, look, [top, V.at(c.tie)], { tons: c.pull, pull: true, t, to: part(s.hold, 0.4, 0.9) }); force(g, look, [top, V.at(c.foot)], { tons: c.push, t, to: part(s.hold, 0.45, 1) }); };
    if (close < 1) {
      base(g, look, V, o); rain(g, look, t, air, false); for (const k of far) post(k);
      people(g, look, V, [[-60, -230, look.brick, 1], [300, -60, look.slate, -1], [-260, 250, look.timber, 1]], 9 * air);
      if (s.ghost < 1 || s.one + s.two > 0) cloth(g, look, V, o);
      for (const k of nigh) post(k);
      if (s.hold > 0) for (const k of range(4)) { const c = corner(k, s.h), q = rim(k, o).map(V.at), m = q.length >> 1; for (const h of [q.slice(0, m + 1).reverse(), q.slice(m)]) force(g, look, h, { tons: c.along, pull: true, t, to: part(s.hold, 0, 0.45) }); }
      papers(g, look, V, [300, -60], t, air); rain(g, look, t, air, true);
    }
    // ---- one thread, or the two that cross in the middle, and what they do there
    const line = (axis, tons, to) => { const q = thread(axis, 0, o, 40).map(V.at), m = q.length >> 1; for (const h of [q.slice(0, m + 1).reverse(), q.slice(m)]) force(g, look, h, { tons: tons * WIDE, pull: true, t, to }); }, mid = V.at([0, 0, MID]);
    if (s.one > 0) line("x", G.hang * 1.4, phase(s.one, 0.3, 1));
    if (s.two > 0 && close < 1) { line("y", PULL * 1.6, phase(s.two, 0.3, 1)); line("x", PULL * 1.6, phase(s.two, 0.3, 1)); }
    if (s.weave > 0) weave(g, look, V, o, close);
    if (close > 0 && !env.tall) { const [, a, , b] = env.view, y = (q) => lerp(a, b, q); g.flood(g.linear([0, y(0.6)], [0, y(0.76)], [[0, alpha(look.ground, 0)], [1, look.ground]]), { alpha: close }); } // plain ground for the words
    if (s.two > 0) { const k = clamp(env.px / (env.tall ? 1.6 : 0.82)), a = phase(s.two, 0.6, 1); for (const d of [-1, 1]) g.with({ at: add(mid, [0, d * 9 * k]), scale: k }, () => shove(g, look, [0, 0], [0, d], 9, { pull: true, k: 15 * a })); }
    // ---- snow and wind, as pushes on the cloth
    if (s.press > 0.4) { const d = Math.sign(load) || 1, tons = Math.abs(load) * 4.5 * phase(s.press, 0.4, 1); for (const i of range(5)) { const c = (i - 2) * 235, both = s.gale > 0.3, q = d > 0 && !both ? [c, 0] : [0, c]; shove(g, look, add(V.at([...q, height(q, o)]), [0, both ? -9 : -d * 9]), [0, d], tons, { k: 17, into: d > 0 || !both }); } }
  },
  notes: {
    answer: "The cloth is pulled tight into the shape of a saddle, so it curves one way along and the other way across. When wind presses on the roof, the threads that hang hold it up. When wind lifts it, the threads that bow upward hold it down. Masts and cables keep them all tight.",
    meet: [
      ["The Olympic Stadium, Munich", "The sweeping roofs put up for the games of 1972 are sheets of clear plastic, held in place by steel cables."],
      ["The airport in Denver, Colorado", "The white peaks over the main hall are glass-fiber cloth with a coat of Teflon. In 2003 the snow of a single blizzard tore a hole in the roof."],
      ["The Hajj Terminal, Jeddah", "Pilgrims on their way to Mecca wait in the shade of white tents. Together the tents cover about 400,000 square meters, more than 50 soccer fields."],
      ["A potato chip from a tube", "Those chips are saddles too. Each one curves up along its length and down across its width. They stack so neatly because every chip has the same shape."],
    ],
    number: ["5 times", "In the same gust, the flat cloth on this page moves about five times as far as the saddle. The cloth, the masts and the pull are the same. Only the shape is different."],
    wrong: ["The poles do all the work in a tent.", "They push up, but the cloth between them is as limp as a shirt. It keeps its shape because every thread is being pulled, and pulled into a curve. Let go of one corner and the whole roof goes slack."],
    about: { name: "Tensile structure", wiki: "https://en.wikipedia.org/wiki/Tensile_structure" }, see: ["architecture/suspension-bridge", "architecture/catenary", "architecture/arch"],
  },
};
