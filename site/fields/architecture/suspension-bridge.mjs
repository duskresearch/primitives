// A road hung between two towers, and what the cables are tied to at the far ends.
// The bridge and its numbers are in _suspension-bridge.mjs. Here 40 units are 1 meter, and force lines are drawn a twentieth of the field's usual width.
import { add, clamp, lerp, part, perp, phase, range, solve, sub, unit, upto } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { cable, force, near, person, shove, weight, yard } from "./parts.mjs";
import { BACK, BED, BLOCK, HEAD, OWN, ROD, SHORE, SPAN, WATER, block, eyes, houses, knee, lane, lifted, pier, place, rail, road, roadAt, rope, saddle, section, sleeve, stay, strand, tipped, tower, under } from "./_suspension-bridge.mjs";

const THIN = 0.05, CUT = 9250, TRAIN = 1000, SLIP = 2500; // SLIP: how far the block can be dragged. The road is in the water from about 1700
const X = ([x, z]) => [x, -z];
/** What the grip has done, for somebody who can't see the drawing: how far the block has come, and how high the middle of the road hangs. */
const told = (slip) => { const R = rope({ inward: 0, head: HEAD, loads: range(25, () => OWN + ROD), slack: stay(0) - stay(slip) }), dry = (R.z[12] - 240 - WATER) / 40; return `${slip < 20 ? "The block is where it was built" : `The block is ${Math.round(slip / 40)} m closer to the water`}. The middle of the road is ${Math.round(Math.abs(dry))} m ${dry < 0 ? "under" : "above"} the water`; };

export default {
  ask: "What holds up a suspension bridge?",
  live: true, still: 2,
  // tower, rope: how much of them is there. back: the cable goes on to the shore. deck: road hung so far. snap: a road with nothing to hold it
  // pull, push: the forces. fat: how wide they are drawn. cut: the cable cut open. hold: the weight of the block. slip: how far the block has been dragged
  opening: { tower: 1, rope: 1, back: 1, deck: 1, snap: 0, lean: 0, pull: 0, push: 0, fat: 1, both: 0, cut: 0, hold: 0, slip: 0, walk: 0 },
  frame: [-8700, -2750, 17400, 5200], tall: [3900, -2900, 4000, 6600],
  title: { at: "tl", frame: [-400, -3100, 8600, 5375], tall: [3700, -2800, 4600, 5400], room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 0.95] },
  beats: [
    { say: "A road laid straight across would have to carry all its own weight by bending. Long before it got this far, it would snap.", at: "tl", room: [0, 0.25, 1, 1], tallRoom: [0, 0.14, 1, 0.94], set: { tower: 0, rope: 0, back: 0, snap: 1 }, frame: [-4700, -500, 9400, 2900], tall: [-3400, -900, 4000, 3600] },
    { say: "So hang it from a steel cable between two towers. Then the road hardly has to bend. But a tight cable pulls at both its ends, and it drags the towers in.", at: "tc", room: [0, 0.22, 1, 1], tallRoom: [0, 0.2, 1, 0.9], set: { back: 0, lean: 7, pull: 1, both: 0.5 }, frame: [-7300, -2600, 14600, 5000], tall: [1700, -2750, 5200, 5200] },
    { say: "Start again. Carry the cable over the top and on down to a block of concrete buried in the shore. Now each tower is pulled both ways at once, and it stands straight.", at: "tr", room: [0, 0.1, 1, 1], tallRoom: [0, 0.14, 1, 0.92], set: { deck: 0, both: 1 }, frame: [3700, -2700, 8200, 4300], tall: [4450, -2700, 7200, 4500] },
    { say: "The road goes up a piece at a time, here from the middle out. The cable finds a new curve for every piece, and pulls a little harder.", at: "tc", room: [0, 0.16, 1, 1], tallRoom: [0, 0.14, 1, 0.92], set: { deck: 0.46, pull: 1 }, frame: [-3700, -1300, 7400, 2700], tall: [-600, -1500, 4300, 3100] },
    { say: "At the top of a tower the two pulls add up to one push, straight down. Stone is good at being pushed.", at: "tl", room: [0.354, 0.02, 1, 1], tallRoom: [0, 0.16, 1, 1], set: { pull: 1, push: 1 }, frame: [3600, -2980, 5200, 5160], tall: [4500, -2750, 3000, 4900] },
    { say: "Walk out to the middle. Your weight and the weight of the road go up the rods and into the cable, and the cable can only pull.", at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { pull: 1, fat: 0.08, walk: 1 }, frame: [195, -396.5, 655, 409], tall: [427.5, -337, 255, 492] },
    { say: "The block weighs twice what the cables pull, so it stays.", at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { pull: 1, hold: 1 }, frame: [7160, -1479, 4500, 2812], tall: [9140, -2380, 2420, 4800] },
    { say: "Cut the cable open:\n2,600 wires, each thinner than a pencil, each holding a small car.", size: "l", at: "r", room: [0, 0, 1, 1], set: { cut: 1, fat: 0.08 }, frame: [9241.6, -145.7, 31, 19.4], tall: [9240.5, -147.3, 19, 26] },
    { say: "The road hangs from the cables. The towers hold the cables up, and the blocks in the shore hold them tight. Let go of any one, and the road comes down.", at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { pull: 1, push: 1, hold: 1 }, frame: [3134, -4003, 9932, 6206], tall: [5309, -3146, 6342, 5000] },
  ],
  play: { say: "Drag the buried block toward the water until the road goes under. Or roll a thousand tons across.", at: "tl", room: [0, 0.26, 1, 1], tallRoom: [0, 0.2, 1, 0.92], set: { pull: 1, push: 1 }, frame: [-7100, -2700, 18700, 5300], tall: [500, -2750, 11200, 5200] },
  handles: [{ key: "slip", min: 0, max: SLIP, label: "How far the block has been dragged toward the water", from: 10, value: (s) => told(s.slip), at: (s) => [BLOCK.x - s.slip, -BLOCK.z], drag: (p) => BLOCK.x - p[0] }],
  buttons: [{ name: "train", label: "Roll the weight", from: 10, lasts: 12, says: "The road dips under the weight and rises again behind it" }],
  thumb: 5, strip: [2, 4, 7, 8],
  draw(g, s, env) {
    const { look, t } = env, W = THIN * s.fat, up = phase(s.tower, 0, 0.45), run = part(s.rope, 0.35, 0.8), rods = phase(s.rope, 0.8, 1), lean = s.lean * phase(s.rope, 0.75, 1), broke = phase(s.snap, 0.5, 1), pale = (c, k = 0.55) => mix(c, look.ground, k);
    const roll = clamp((env.since.train ?? Infinity) / 11.6), cart = lerp(-7600, 12000, env.tall ? 1 - roll : roll), rolling = roll > 0 && roll < 1; // off one side of the page and out at the other. A phone shows the right half of the bridge, so there it comes from the right

    // ---- the numbers: tons on each rod, the shape the cable takes, and its pull
    const top = tipped([SPAN, HEAD], 1, lean), lift = range(25, (i) => lifted(s.deck, i - 12)), loads = lift.map((q) => OWN + ROD * phase(q, 0, 0.25));
    if (rolling && Math.abs(cart) < SPAN) { const q = (cart / SPAN) * 12 + 12, i = Math.floor(q); loads[i] += (TRAIN / 2) * (i + 1 - q); loads[i + 1] += (TRAIN / 2) * (q - i); }
    const R = rope({ inward: SPAN - top[0], head: top[1], loads, slack: stay(0) - stay(s.slip) }), flat = roadAt(R), node = (i) => [R.x[i], R.z[i]];
    const deck = flat.map((z, i) => (i % 24 ? lerp(WATER + 160, z, phase(lift[i], 0.05, 1)) : z));
    const kneeAt = (k) => { const [x, z] = knee(k > 0 ? s.slip : 0); return [k * x, z]; }, steep = (k) => (HEAD - kneeAt(k)[1]) / (Math.abs(kneeAt(k)[0]) - SPAN), backTons = (k) => R.H * Math.hypot(1, steep(k));
    const half = (k) => { const i = (j) => 12 + k * j; return s.back > 0 ? [...range(12, (j) => node(i(j))), ...saddle(k, node(i(11)), HEAD, kneeAt(k))] : range(13, (j) => node(i(j))); }, L = half(-1), Q = half(1);

    // ---- water, shore, and what is buried in it
    const low = s.slip / SLIP; place(g, look, t, lerp(2300 - 1500 * phase(1 - s.deck, 0, 0.5) - 3400 * phase(s.snap, 0, 0.5) + 1500 * (s.lean / 7), 5210, low), lerp(420, 50, low)); g.with({ alpha: (env.view[3] - env.view[1]) / g.px < 480 ? 1 - s.hold * (1 - s.push) : 1 }, () => houses(g, look)); /* on a phone held sideways they would stand in the words */
    for (const k of [-1, 1]) if (k > 0 || near(env, -11700, 0, -9000, 1300)) g.with(k > 0 ? {} : { scale: [-1, 1] }, () => block(g, look, s.back, k > 0 ? s.slip : 0));
    for (const k of [-1, 1]) if (up > 0 && near(env, k * SPAN - 900, -2700, k * SPAN + 900, 2300)) { pier(g, look, k); }

    // ---- the far side
    const main = [...L.slice(0, 12).reverse(), ...Q.slice(1, 12)], span = (off) => [...(s.back > 0 ? [] : [node(0)]), ...main, ...(s.back > 0 ? [] : [node(24)])].map((p) => add(X(p), off)), whole = (off) => [kneeAt(-1), ...L.slice().reverse(), ...Q.slice(1), kneeAt(1)].map((p) => add(X(p), off));
    const line = (off, put) => { if (run <= 0) return; if (s.back <= 0 || run < 1) return put(upto(span(off), run)); if (s.back >= 1) return put(whole(off)); for (const [k, h] of [[-1, L], [1, Q]]) put(upto([...h, kneeAt(k)].map((p) => add(X(p), off)), 0.56 + 0.44 * s.back)); };
    line(BACK, (p) => g.line(p, { stroke: pale(look.iron, 0.4), thick: Math.max(18, 1.8 * g.px), cap: "butt" }));
    if (g.px < 0.8 && s.back >= 1) sleeve(g, look, add([CUT, -HEAD + (CUT - SPAN) * steep(1)], BACK), unit([1, steep(1)]), -2400, 1700, 0.24, 0.4 * phase(18 / g.px, 23, 60));
    const inside = range(23, (i) => i + 1).filter((i) => lift[i] > 0 && near(env, R.x[i] - 40, -2400, R.x[i] + 180, 1300));
    if (rods > 0) for (const list of [inside.filter((i) => i !== 12), inside.filter((i) => i === 12)]) g.line(list.map((i) => [add(X([R.x[i], R.z[i]]), BACK), add([R.x[i], -deck[i]], BACK)]), { stroke: pale(look.iron, 0.45), thick: Math.max(4.5, 1 * g.px), alpha: rods * (list[0] === 12 ? 1 - s.walk : 1), cap: "butt" }); // on a wide screen the middle one would stand in the words
    for (const k of [-1, 1]) if (near(env, k * SPAN - 1200, -2700, k * SPAN + 1200, 1200)) tower(g, look, k, "far", { lean, up });

    // ---- the road
    const barge = Math.min(11, s.deck * 12.5), b = (Math.floor(barge) + phase(barge % 1, 0.8, 1)) * 500; if (s.deck > 0 && s.deck < 0.95) for (const k of [-1, 1]) g.poly([[k * b - 340, -WATER - 74], [k * b + 340, -WATER - 74], [k * b + 290, -WATER + 36], [k * b - 290, -WATER + 36]], { fill: look.iron, stroke: look.edge, width: 1.1, alpha: phase(s.deck, 0, 0.05) * (1 - phase(s.deck, 0.9, 0.95)) });
    lane(g, look); const near0 = [-SHORE, 0], far0 = [SHORE, 0], on = { cap: false };
    if (broke > 0) {
      const bend = part(broke, 0, 0.35), fall = part(broke, 0.35, 1) ** 2, tip = lerp(-500 * bend, -2190, fall), curl = lerp(1, -0.75, fall), reach = SHORE * (1 - 0.05 * fall);
      const arm = (k) => range(21, (i) => { const u = i / 20; return [k * (SHORE - reach * u), tip * (u + curl * u * (1 - u))]; }), wet = solve((u) => tip * (u + curl * u * (1 - u)) - WATER, 0, 1);
      road(g, look, arm(-1)); road(g, look, arm(1).reverse(), on);
      if (fall > 0) for (const k of [-1, 1]) { const [e, d] = [arm(k)[20], arm(k)[19]], u = unit(sub(X(e), X(d))); g.poly([X(e), ...range(6, (i) => add(add(X(e), [0, 7 + i * 14]), u, i % 2 ? 34 : 210 - Math.abs(i - 2) * 30)), add(X(e), [0, 84])], { fill: mix(look.timber, look.linen, 0.35), stroke: look.edge, width: 1 }); }
      if (fall > 0.6) for (const [x, y, r, l] of [[-820, 6, 0.05, 330], [310, 10, -0.12, 240], [900, 4, 0.03, 400], [-260, 8, 0.2, 190]]) g.with({ at: [x + 14 * Math.sin(t * 0.4 + x), -WATER + y + 5 * Math.sin(t * 0.8 + x)], rot: r + 0.02 * Math.sin(t * 0.6 + x), alpha: phase(fall, 0.6, 1) }, () => g.poly([[-l / 2, -16], [l / 2 - 20, -18], [l / 2, 4], [l / 2 - 40, 16], [-l / 2 + 24, 15]], { fill: look.timber, stroke: look.edge, width: 1 }));
      if (tip < WATER) under(g, look, t, [-7400, 7400], part(tip, WATER, WATER - 160), [-1, 1].map((k) => k * (SHORE - reach * wet) + 60));
    } else if (s.deck >= 1) road(g, look, [near0, ...range(25, (i) => [R.x[i], deck[i]]), far0], on);
    else {
      road(g, look, [near0, [-SPAN + 250, 0]]);
      for (let i = 1; i < 24; i++) if (lift[i] > 0) { const e = (j) => { const x = (R.x[i] + R.x[j]) / 2, on = Math.min(lift[i], lift[j]); return [x, lerp(deck[i], (deck[i] + deck[j]) / 2, part(on, 0.9, 1))]; }; road(g, look, [e(i - 1), [R.x[i], deck[i]], e(i + 1)]); }
      road(g, look, [[SPAN - 250, 0], far0], on);
    }
    const top0 = range(25, (i) => [R.x[i], deck[i]]); if (s.deck >= 1 && !broke) rail(g, look, -5800, 5800, top0, BACK, 0.7 * rods);
    if (s.walk > 0) { person(g, look, [lerp(700, 560, s.walk) + 30, -26], { h: 70, face: -1, step: 0.13 + s.walk, alpha: phase(s.walk, 0.2, 0.6) }); person(g, look, [lerp(900, 706, s.walk) + 42, -58], { h: 67, face: -1, step: 0.55 + s.walk, coat: look.brick, alpha: phase(s.walk, 0.2, 0.6) }); }
    if (s.deck >= 1 && !broke) rail(g, look, -5800, 5800, top0, [0, 0], rods);

    // ---- the near side
    for (const k of [-1, 1]) if (near(env, k * SPAN - 1200, -2700, k * SPAN + 1200, 1200)) tower(g, look, k, "near", { lean, up });
    const c = [CUT, -lerp(HEAD, kneeAt(1)[1], (CUT - SPAN) / (kneeAt(1)[0] - SPAN))], fall = unit([kneeAt(1)[0] - SPAN, HEAD - kneeAt(1)[1]]), out = [-fall[1], fall[0]], gap = 60 * phase(s.cut, 0.45, 0.85), open = lerp(0, 0.86, phase(s.cut, 0.5, 0.97)), close = s.back >= 1 ? phase(18 / g.px, 23, 60) : 0, hole = [[0, -40], [gap, -40], [gap, 40], [0, 40]].map(([a, b]) => add(add(c, fall, a), out, b));
    { if (rods > 0) { const q = inside.map((i) => [[R.x[i], -R.z[i]], [R.x[i], -deck[i]]]); g.line(q, { stroke: look.edge, thick: 5 + 1.6 * g.px, alpha: rods * 0.9, cap: "butt" }).line(q, { stroke: look.iron, thick: 5, alpha: rods, cap: "butt" }); } g.with(gap > 0 ? { clip: [[[-20000, -9000], [20000, -9000], [20000, 9000], [-20000, 9000]], hole], rule: "evenodd" } : {}, () => line([0, 0], (p) => cable(g, look, p, Math.max(18, 1.6 * g.px), { twist: 0 }))); if (gap > 0) { sleeve(g, look, c, fall, gap, 1700, lerp(0.24, 1, open), close); sleeve(g, look, c, fall, -2400, 0, lerp(0.24, 1, open), close); } else sleeve(g, look, c, fall, -2400, 1700, 0.24, close); }

    // ---- the pull: up the rods, along the cable, over the towers and down to the blocks
    if (s.pull > 0 && rods > 0) {
      const rise = part(s.pull, 0, 0.4), flow = part(s.pull, 0.25, 0.95), o = { pull: true, scale: W, t: t * 6, alpha: rods, marks: s.both < 0.05 };
      for (const i of inside) if (lift[i] > 0.3) force(g, look, [[R.x[i], -deck[i] - 2], [R.x[i], -R.z[i]]], { ...o, tons: loads[i], to: rise, min: Math.max(1.4, 5 / g.px), tip: false });
      for (const [k, h] of [[-1, L], [1, Q]]) {
        const pts = s.back > 0 ? [...h, kneeAt(k)] : h, seg = (j) => R.tons[k > 0 ? Math.min(23, 12 + j) : Math.max(0, 11 - j)], tons = pts.map((_, j) => (j < 12 ? seg(j) : s.back > 0 ? lerp(seg(11), backTons(k), clamp((j - 12) / 12)) : seg(11)));
        force(g, look, pts.map(X), { ...o, tons, to: flow });
        if (s.back > 0) for (const i of range(5)) force(g, look, strand(k, i, k > 0 ? s.slip : 0).map(X), { ...o, tons: backTons(k) / 5, to: phase(s.pull, 0.9, 1), tip: false });
      }
    }
    if (s.back > 0) for (const k of [-1, 1]) if (near(env, k * BLOCK.x - 900, 0, k * BLOCK.x + 900, 1300)) for (const e of eyes(k > 0 ? s.slip : 0)) g.rect(k * e[0] - 26, -e[1] - 27, 52, 54, { fill: look.iron, stroke: look.edge, width: 1.1, r: 6, alpha: s.back }).circle([k * e[0], -e[1]], 11, { fill: look.edge, alpha: s.back });
    for (const k of [-1, 1]) {
      const head = [k * top[0], top[1]], inner = node(k > 0 ? 23 : 1), d = [unit(sub(X(inner), X(head))), unit(sub(X(kneeAt(k)), X(head)))];
      if (s.push > 0) force(g, look, [[k * SPAN, -HEAD + 60], [k * SPAN, -BED + 50]], { tons: R.down[k > 0 ? 1 : 0] + R.H * steep(k), scale: W, to: s.push, t: t * 6 });
      if (s.both > 0 && rods >= 1) { const m = perp(d[0]), off = (m[1] < 0 ? 1 : -1) * 350 * s.pull; shove(g, look, add(add(X(head), d[0], 200), m, off), d[0], 60, /* beside the blue line when there is one */ { pull: true, k: 1500 / 60 * clamp(s.both * 2) }); if (s.both > 0.5) shove(g, look, add(X(head), d[1], 200), d[1], 60, { pull: true, k: 1500 / 60 * clamp(s.both * 2 - 1) }); }
      if (s.hold > 0) for (const i of range(5)) { const x = k * (BLOCK.x - s.slip) + (i - 2) * 200; force(g, look, [[x, -BLOCK.z + BLOCK.h / 2 - 4], [x, -BLOCK.z + BLOCK.h / 2 + 330]], { tons: 8820 / 2 / 5, scale: W, to: 0.9 * s.hold, t: t * 6 }); }
    }
    const sunk = R.z[12] - 240 - 84 - WATER; if (sunk < 0 && s.deck >= 1 && !broke) { const x = 6000 * Math.sqrt(clamp(sunk / (sunk + WATER + 84))) || 0; under(g, look, t, [-5420, 5560], part(-sunk, 0, 120), x > 300 ? [-x + 60, x + 60] : [60]); }
    // ---- the weight that rolls across, in front of the force lines so it can be followed
    if (rolling) { const x = clamp(cart, -SPAN, SPAN), i = clamp(Math.floor((x / SPAN) * 12 + 12), 0, 23), z = Math.abs(cart) > SPAN ? 0 : lerp(deck[i], deck[i + 1], (x - R.x[i]) / (R.x[i + 1] - R.x[i])), w = yard(g); force(g, look, [[cart + 40, -z + 60], [cart + 40, -z + 760]], { tons: TRAIN, scale: W, to: 0.9, t: t * 6, alpha: 1 - phase(Math.abs(cart), 6900, 7600) }); w.box({ at: [cart, 280, z + 34], size: [300, 230, 26], color: look.iron, depth: 9 }); weight(w, look, { at: [cart, 280, z + 60], tons: 64, mark: "1000", shadow: 0 }); w.done(); for (const d of [-100, 100]) g.circle([cart + d + 40, -z - 46], 30, { fill: look.iron, stroke: look.edge, width: 1.1 }).circle([cart + d + 40, -z - 46], 8, { fill: look.edge }); }
    // ---- one cut through the cable
    if (gap > 0) g.with({ alpha: phase(s.cut, 0.45, 0.5) }, () => section(g, look, c, fall, open, phase(s.cut, 0.7, 1)));
  },
  notes: {
    answer: "The road hangs from the cables, and the cables pull. The two towers only prop them up in the air. At each end the cable runs over a tower and down to a heavy block or solid rock in the shore. These anchors keep the cables tight, and tight cables are what hold the road up.",
    meet: [
      ["The Golden Gate Bridge, San Francisco", "Each of its two main cables is a bundle of 27,572 wires."],
      ["The Brooklyn Bridge, New York", "At each shore the cables end inside a block of stone that weighs 54,000 tons. The rooms in the block stay cool all year, and they were once rented out to store wine."],
      ["Q'eswachaka, Peru", "A footbridge of twisted grass hangs across a gorge of the Apurimac River. Families from the villages nearby get together each June and make it again."],
      ["A washing line", "Hang one wet coat in the middle and both posts lean in. Tie each post back to a peg in the ground and they stand up straight."],
    ],
    number: ["2,023 m", "The longest stretch between two towers so far, on the 1915 Çanakkale Bridge in Turkey. It opened in 2022."],
    wrong: ["The towers do all the holding.", "A tower can only push up. The cable also pulls sideways, here with about 1,800 tons, and that pull has to end in something that will not move. That is the job of the blocks in the shore."],
    about: { name: "Suspension bridge", wiki: "https://en.wikipedia.org/wiki/Suspension_bridge" }, see: ["architecture/catenary", "architecture/cantilever", "mechanics/pulley"],
  },
};
