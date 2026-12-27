import { TAU, clamp, hash, lerp, mod, phase, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import paper from "./look.mjs";
import { KINDS, figure } from "./_herd-immunity.mjs";
import { germ, near, wax } from "./parts.mjs";

// One ill person meets four others, each of those meets four more, and so on: 1, 4, 16, 64, 256. That is a branching chain with R = 4.
// In every group of four the order of protection is one person per quarter, so at 3 in 4 each ill person finds exactly one more: 1 - 1/R.
const HALF = 0.76, DIST = [0, 330, 760, 1330, 1960], FAR = 2330, D = 650, KID = 0.99;
export const CROWD = []; // front to back
for (let gen = 0; gen < 5; gen++) for (let i = 0; i < 4 ** gen; i++) {
  const th = lerp(-HALF, HALF, (i + 0.5) / 4 ** gen), fam = gen * 1000 + (i >> 2), turnBy = Math.floor(hash(fam, 6) * 4), bin = (((i & 3) * (hash(fam, 7) > 0.5 ? 1 : 3) + turnBy) & 3);
  let u = (bin + 0.22 + 0.5 * hash(gen * 1000 + i, 9)) / 4; if (bin === 3 && gen === 1) u = 0.84; if (bin === 3 && gen > 1 && hash(gen * 1000 + i, 10) > 0.72) u = KID;
  const back = gen === 4 ? ((i & 1) ? 190 : 0) : gen > 1 ? 34 * spread(gen * 1000 + i, 11) : 0, r = DIST[gen] + back, a = gen === 4 ? lerp(-HALF, HALF, ((i >> 1) + 0.5 + ((i & 1) ? 0.32 : 0)) / 128) : th;
  CROWD.push({ gen, i, th, u, at: [Math.sin(a) * r, Math.cos(a) * r], tall: 1 + 0.07 * spread(gen * 1000 + i, 12), id: gen * 1000 + i });
}
const START = [0, 1, 5, 21, 85], parentOf = (c) => (c.gen ? CROWD[START[c.gen - 1] + (c.i >> 2)] : null), ONE = START[1] + 1;
CROWD.forEach((c, k) => { c.k = k; c.pa = parentOf(c); });
// one baby in the third row, in the arms of a parent, behind somebody who is protected. The last screen of the story looks at her
const CHILD = CROWD.find((c) => c.gen === 2 && c.i >= 9 && c.i % 4 !== 0 && c.i % 4 !== 3); CROWD.filter((c) => c.pa === CHILD.pa && c !== CHILD).forEach((c, j) => (c.u = 0.12 + 0.25 * j)); CHILD.u = KID;
CROWD.forEach((c) => { c.kind = c === CHILD ? KINDS.pair : c.u === KID ? KINDS.child + (hash(c.id, 21) > 0.5 ? 1 : 0) : c.gen === 0 ? 0 : c.gen === 1 ? [5, 1, 2, 4][c.i] : c.gen === 2 ? (c.i * 5 + 2) % 6 : Math.floor(hash(c.id, 21) * KINDS.adults); c.flip = c !== CHILD && c.gen > 1 && hash(c.id, 22) > 0.5; c.size = c.tall * (c.kind === 6 || c.kind === 7 ? 0.62 : 1); });

/** Who is protected and who is ill, all as numbers from 0 to 1. */
export function outbreak(share, one, wave) {
  const prot = [], ill = [], come = [];
  for (const c of CROWD) {
    prot[c.k] = c.gen ? Math.max(smooth(clamp((share - c.u) / 0.04 + 0.5)), c.k === ONE ? one : 0) : 0;
    come[c.k] = c.gen ? ill[c.pa.k] * phase(wave, c.gen - 1 + 0.25 * hash(c.id, 14), c.gen - 0.25 + 0.25 * hash(c.id, 14)) : 1; // how far the germ has traveled toward this person
    ill[c.k] = (1 - prot[c.k]) * smooth(clamp((come[c.k] - 0.7) / 0.3));
  }
  return { prot, ill, come, sick: Math.round(ill.reduce((a, b) => a + b, 0)) };
}
// how high above the floor our eye is. A phone is tall, so there it climbs higher and the rows stand farther apart
const eye = (s, env) => (env.tall ? s.eyeT : s.eye);
const walkX = (share) => lerp(-262, 262, share / 0.95), WALK = -150;
const SHADE = shade(paper.guard, -0.56), LIT = mix(paper.body, paper.muscle, 0.24), FLOOR = mix(LIT, paper.ground, 0.5); // the floor behind a protected person, and the floor under everyone
const BABY = [CHILD.at[0] * (D / (D + CHILD.at[1])), D / (D + CHILD.at[1])]; // where she is on the page: x, and y for each unit of eye height

export default {
  ask: "How can a vaccine protect someone who never had it?",
  live: true, still: 0.7,
  opening: { share: 0, one: 0, wave: 4, eye: 600, eyeT: 1480, walk: 0, air: 1 },
  frame: [-470, 130, 940, 500], tall: [-440, 180, 880, 860],
  title: { set: { share: 0.75, eye: 385, eyeT: 860 }, frame: [-330, 66, 660, 330], tall: [-230, 165, 460, 712], at: "bl", room: [0.24, 0.09, 1, 0.84] },
  beats: [
    { say: "One person is ill, and passes the germ to four others.", at: "tl", room: [0, 0.28, 1, 1], set: { wave: 1, eye: 195, eyeT: 584 }, frame: [-165, 14, 330, 196], tall: [-138, 108, 276, 490] },
    { say: "Those four pass it to four each, and so on. After four rounds 341 people have been ill.", at: "bl", room: [0, 0.1, 1, 0.9], set: {}, frame: [-470, 140, 940, 480], tall: [-356, 312, 712, 1190] },
    { say: "Now protect one of the first four. Here the vaccine works perfectly: the germ gets to her and goes no farther.", at: "bl", on: FLOOR, set: { one: 1, eye: 239, eyeT: 420 }, frame: [-150, 74, 220, 128], tall: [-110, 172, 150, 246] },
    { say: "Behind her stand 84 people. Not one of them is protected, and not one of them falls ill.", at: "br", room: [0, 0.1, 1, 0.92], set: { one: 1, eye: 502, eyeT: 1048 }, frame: [-250, 106, 640, 400], tall: [-300, 212, 520, 850] },
    { say: "Protect half the crowd, here and there. Each ill person still finds two to infect, so the chain keeps growing.", at: "bl", room: [0, 0.1, 1, 0.9], set: { share: 0.5 }, frame: [-470, 140, 940, 480], tall: [-356, 312, 712, 1190] },
    { say: "Protect three in four. Now each finds only one, and the chain stops growing.", at: "br", room: [0, 0.1, 1, 0.9], set: { share: 0.75 } },
    { say: "A few more, and it finds nobody. The chain breaks.", at: "tl", size: "l", room: [0, 0.36, 1, 1], set: { share: 0.9, eye: 195, eyeT: 584 }, frame: [-165, 14, 330, 196], tall: [-138, 108, 276, 490] },
    { say: "This baby is too young for the vaccine. This germ can only get to her through other people, and here their vaccine stops it.", at: "bl", on: SHADE, room: [0, 0, 1, 1], set: { share: 0.9, eyeT: 450 }, frame: [BABY[0] - 72, 600 * BABY[1] - 69, 144, 92], tall: [BABY[0] - 33, 450 * BABY[1] - 106, 66, 112] },
  ],
  play: { say: "Walk along the front with the vaccine, and people all over the crowd get protected. Stop the germ before the back row, with as few as you can.", at: "bl", room: [0, 0.09, 1, 0.8], set: { share: 0.6, walk: 1, eye: 420, eyeT: 1000 }, frame: [-460, 34, 920, 552], tall: [-370, 120, 740, 1225] },
  handles: [{ key: "share", min: 0, max: 0.95, label: "Share of people protected", from: 9, value: (s) => { const { sick } = outbreak(s.share, 0, 4); return `${Math.round(s.share * 100)} percent are protected, and ${sick === 1 ? "only 1 person falls" : `${sick} people fall`} ill`; }, at: (s, env) => { const f = D / (D + WALK); return [walkX(s.share) * f, eye(s, env) * f - 66 * f]; } }],
  buttons: [{ name: "go", label: "Start the germ again", from: 9, lasts: 5 }],
  strip: [0, 2, 4, 6],
  draw(g, s, env) {
    const { look, t } = env, H = eye(s, env), wave = Number.isFinite(env.since?.go) ? Math.min(4, env.since.go * 0.85) : s.wave;
    const P = ([X, Z]) => { const f = D / (D + Z); return [X * f, H * f]; }, scaleAt = (Z) => D / (D + Z), pol = (th, r) => P([Math.sin(th) * r, Math.cos(th) * r]);
    const { prot, ill, come, sick } = outbreak(s.share, s.one, wave), sector = (a, b, r0, r1, n = 16) => [...range(n + 1, (i) => pol(lerp(a, b, i / n), r1)), ...range(n + 1, (i) => pol(lerp(b, a, i / n), r0))];
    const well = mix(look.muscle, look.bone, 0.2), sickC = shade(look.germ, 0.14), shadeC = shade(look.guard, -0.56), seam = shade(look.guard, -0.66);
    // the floor they stand on
    const ring = [...range(121, (i) => { const a = lerp(-2.62, 2.62, i / 120); return P([Math.sin(a) * 1640, 1400 + Math.cos(a) * 1640]); }), [2600, H * 2.2], [2600, H * 4], [-2600, H * 4], [-2600, H * 2.2]];
    g.poly(ring, { fill: g.radial([-60, H * 0.5], 900, [[0, LIT], [0.5, FLOOR], [1, look.ground]]) });
    // toward our feet the floor sinks into the dark of the page
    const low = env.tall ? 0.15 : 0, near0 = H * (0.88 + low + 0.24 * s.walk), near1 = H * (1.1 + low + 0.26 * s.walk); g.with({ clip: ring }, () => g.poly([[-2600, near0], [2600, near0], [2600, H * 4], [-2600, H * 4]], { fill: g.linear([0, near0], [0, near1], [[0, alpha(look.ground, 0)], [0.5, alpha(look.ground, 0.6)], [1, look.ground]]) }));
    g.line(ring.slice(0, 121), { stroke: mix(look.body, look.muscle, 0.5), width: 1.2, alpha: 0.7 });
    g.with({ clip: ring }, () => {
      // everyone behind a protected person stands in that person's shade
      for (const c of CROWD) { const k = prot[c.k] * smooth(clamp((come[c.k] - 0.55) / 0.45)); if (c.gen && c.gen < 4 && k > 0.004) { const w = HALF / 4 ** c.gen, r0 = Math.hypot(...c.at) + 26; g.poly(sector(c.th - w, c.th + w, r0, lerp(r0, FAR, k)), { fill: shadeC, stroke: seam, width: 1, alpha: Math.min(1, k * 4) }); } }
      if (s.walk > 0) g.with({ alpha: s.walk }, () => range(40, (i) => { const x = lerp(-300, 262, i / 39), on = clamp((walkX(s.share) - 16 - x) / 10); if (on > 0) { const [a, b] = P([x, WALK + (i % 2 ? 9 : -5)]); g.ellipse([a, b], 5, 1.7 + H * 0.0012, { fill: look.guard, alpha: 0.5 * on }).ellipse([a - 6.4, b], 2, 1.4 + H * 0.0009, { fill: look.guard, alpha: 0.5 * on }); } }));
      // who meets whom, and how far the germ got
      const strip = (a, b, u, w) => { const e = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], A = P(a), E = P(e), fa = w * scaleAt(a[1]), fe = w * scaleAt(e[1]); return [[A[0] - fa, A[1]], [E[0] - fe, E[1]], [E[0] + fe, E[1]], [A[0] + fa, A[1]]]; };
      for (const c of CROWD) if (c.gen) g.line([P(c.pa.at), P(c.at)], { stroke: look.muscle, width: c.gen > 3 ? 0.6 : 0.9, alpha: c.gen > 3 ? 0.3 : 0.5 });
      for (const c of CROWD) if (c.gen && come[c.k] > 0.003) g.poly(strip(c.pa.at, c.at, come[c.k], c.gen > 3 ? 2.6 : 4.2), { fill: sickC, alpha: 0.95 });
    });
    // the crowd, back to front
    const show = [...CROWD].sort((a, b) => b.at[1] - a.at[1]);
    const walker = () => { const f = scaleAt(WALK), x = walkX(s.share) * f, y = H * f - 3 * Math.abs(Math.sin(s.share * 48)), h = 108 * f; g.with({ alpha: s.walk }, () => { figure(g, look, { at: [x, y], h, color: look.guard, kind: 3, flip: true }); g.with({ at: [x + 15.5 * f, y - 36 * f], scale: f }, () => { g.arc([0, -9], 5, Math.PI, TAU, { stroke: look.edge, thick: 2.6 }).arc([0, -9], 5, Math.PI, TAU, { stroke: look.bone, thick: 1.3 }); wax(g, [[-13, -8], [13, -8], [13, 11], [-13, 11]], look.bone, { depth: 2.5 }); g.rect(-1.8, -4.6, 3.6, 12, { fill: shade(look.guard, -0.5) }).rect(-6, -0.4, 12, 3.6, { fill: shade(look.guard, -0.5) }); }); g.label(`${Math.round(s.share * 100)}% protected`, [x, H * f + 27 * g.px], { size: 15, bold: true, anchor: "middle" }); }); };
    for (const c of show) {
      const f = scaleAt(c.at[1]), p = P(c.at), h = 100 * f * c.size; if (!near(env, p[0] - 20 * f, p[1] - h - 4, p[0] + 20 * f, p[1] + 10)) continue;
      const state = mix(mix(well, sickC, ill[c.k]), look.guard, prot[c.k]); figure(g, look, { at: p, h, far: c.gen > 3, kind: c.kind, flip: c.flip, color: c === CHILD ? mix(state, look.guard, smooth(clamp((s.share - 0.35) / 0.04))) : state, baby: state });
      // droplets on their way from a cough to the next faces
      if (c.gen < 3) for (let q = 0; q < 4; q++) { const kid = CROWD[START[c.gen + 1] + c.i * 4 + q]; if (!kid) continue; const live = ill[c.k] * phase(wave, c.gen, c.gen + 0.2) * s.air; if (live < 0.01) continue;
        const fk = scaleAt(kid.at[1]), A = [p[0], p[1] - 89 * f * c.size], pk = P(kid.at), B = [pk[0], pk[1] - 84 * fk * kid.size], held = prot[kid.k];
        for (let m = 0; m < 4; m++) {
          const u = mod(t * 0.3 + m / 4 + hash(kid.id * 9 + m, 15) * 0.16, 1), e = 0.1 + Math.min(u, 0.74) * lerp(1.12, 1.05, held), end = clamp((u - 0.74) / 0.26), r = 1.7 * lerp(f, fk, e) * Math.min(1, u * 7, (1 - u) * 6), x = lerp(A[0], B[0], e) + held * end * 7 * fk * spread(kid.id + m, 17);
          // somebody protected is a dead end: there the droplets drop to the floor
          const y = lerp(A[1], B[1], e) - 9 * f * Math.sin(e * Math.PI) + 4 * f * spread(kid.id * 7 + m, 16) * e + held * end * end * 74 * fk, inFront = Math.min(1, ...range(4, (o) => { const O = CROWD[START[c.gen + 1] + c.i * 4 + o], fo = scaleAt(O.at[1]), [ox, oy] = P(O.at); return o === q || y < oy - 104 * fo ? 1 : clamp((Math.abs(x - ox) / fo - 15) / 8); })), a = live * inFront;
          if (a > 0.01 && r / g.px > 0.8 && r / g.px < 3.2) g.circle([x, y], r, { fill: shade(sickC, 0.25), alpha: a }); else if (a > 0.01 && r / g.px >= 3.2) germ(g, look, { at: [x, y], r, rot: m + u * 3, long: 0, knobs: 8, tails: 0, color: sickC, alpha: a });
        }
      }
    }
    if (s.walk > 0) walker();
    if (s.walk > 0) { g.label(sick === 1 ? "1 person ill" : `${sick} people ill`, [0, H * 0.176 - 12], { size: 17, bold: true, anchor: "middle", color: shade(look.germ, 0.45), alpha: s.walk }); }
  },
  notes: {
    answer: "A germ that passes from person to person lives by finding the next person. Many vaccines make a person less likely to pass the germ on, and then everyone behind them is safer too. When enough people are protected, each case reaches fewer than one new person on average, and the chain dies out before it reaches the rest. This shared protection is called herd immunity.",
    meet: [["Newborns", "The first measles shot usually comes at 9 to 15 months, depending on the country. The antibodies from its mother fade within months. After that, a baby is kept safe mostly by the people around it."], ["Rabies", "Vaccinating about 70 percent of a town's dogs is enough to stop rabies passing between them, and that protects the people too."], ["Tetanus", "Here the crowd is no help. Tetanus gets into a cut from soil, never from another person, so other people's shots can't keep it from you."], ["Counting contacts", "In this drawing each case passes the germ to four people. For measles it is more like 12 to 18."]],
    number: ["95%", "The share of people who need protection to keep measles from passing through a town. It is one of the most catching diseases known."],
    wrong: ["Everyone around me is protected, so it makes no difference what I do.", "Each unprotected person is a door to everyone behind them. A few open doors close together are enough for an outbreak."],
    about: { name: "Herd immunity", wiki: "https://en.wikipedia.org/wiki/Herd_immunity" }, see: ["body/vaccine"],
  },
};
